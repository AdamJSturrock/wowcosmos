import { searchCopy, searchEditionLabel, searchFormat, searchTypeLabel } from './search-copy.js';

const MIN_SUGGESTION_LENGTH = 3;
const MAX_SUGGESTIONS = 6;
const SUGGESTION_DELAY = 130;

const icons = {
  result: '<path d="M5 3.5h7.5l2.5 2.5v10.5H5z"/><path d="M12 3.75v3h2.75M7.75 10h4.5m-4.5 2.75h4.5"/>',
  arrow: '<path d="m8 5 5 5-5 5"/>',
};

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.6');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = icons[name];
  return svg;
}

function element(tag, className) {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

function internalPath(value) {
  return typeof value === 'string' && /^\/(?![\/\\])[^\\\s]*$/u.test(value);
}

function appendHighlightedTitle(node, title, query, locale) {
  const start = title.toLocaleLowerCase(locale).indexOf(query.toLocaleLowerCase(locale));
  if (start === -1) {
    node.textContent = title;
    return;
  }
  const end = start + query.length;
  const match = document.createElement('mark');
  match.textContent = title.slice(start, end);
  node.append(title.slice(0, start), match, title.slice(end));
}

function suggestionLink(result, index, query, locale) {
  const link = element('a', 'site-search-suggestion');
  link.id = `site-search-suggestion-${index}`;
  link.href = result.url;
  link.tabIndex = -1;
  link.setAttribute('role', 'option');
  link.setAttribute('aria-selected', 'false');

  const media = element('span', 'site-search-suggestion-media');
  media.setAttribute('aria-hidden', 'true');
  media.append(icon('result'));
  if (internalPath(result.image)) {
    const image = document.createElement('img');
    image.alt = '';
    image.width = 48;
    image.height = 40;
    image.decoding = 'async';
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = result.image;
    media.append(image);
  }

  const details = element('span', 'site-search-suggestion-details');
  const title = element('span', 'site-search-suggestion-title');
  if (result.lang) title.lang = result.lang;
  appendHighlightedTitle(title, result.title, query, locale);
  const metadata = element('span', 'site-search-suggestion-meta');
  const typeLabel = searchTypeLabel(result.type, locale);
  const editions = (result.editions ?? [result.edition]).map(searchEditionLabel).filter(Boolean);
  metadata.textContent = [typeLabel, ...editions].join(' · ');
  if (result.context && result.context.toLocaleLowerCase(locale) !== typeLabel.toLocaleLowerCase(locale)) {
    const context = document.createElement('span');
    context.textContent = result.context;
    if (result.lang) context.lang = result.lang;
    metadata.append(' · ', context);
  }
  details.append(title, metadata);
  link.append(media, details, icon('arrow'));
  return link;
}

function installQuickSearch(dialog) {
  const form = dialog.querySelector('form[role="search"]');
  const input = form.elements.q;
  const body = dialog.querySelector('.site-search-dialog-body');
  const list = dialog.querySelector('#site-search-suggestions');
  const announcement = dialog.querySelector('[data-search-announcement]');
  const status = dialog.querySelector('[data-search-status]');
  const explore = dialog.querySelector('[data-search-explore]');
  const footer = dialog.querySelector('[data-search-bottom]');
  const triggers = [...document.querySelectorAll('a[data-site-search]')];
  const viewport = window.visualViewport;
  const locale = dialog.dataset.searchLocale;
  const copy = searchCopy(locale);
  let returnFocus;
  let searchModule;
  let options = [];
  let active = -1;
  let version = 0;
  let queryTimer;
  let loadingTimer;

  function loadSearch() {
    searchModule ??= import('./site-search.js').catch((error) => {
      searchModule = undefined;
      throw error;
    });
    return searchModule;
  }

  function syncViewport() {
    if (!viewport || !dialog.open) return;
    dialog.style.setProperty('--site-search-view-height', `${viewport.height}px`);
    dialog.style.setProperty('--site-search-view-top', `${viewport.offsetTop}px`);
  }

  function setStatus(message = '', visible = true) {
    announcement.textContent = message;
    status.textContent = visible ? message : '';
    status.hidden = !visible || !message;
  }

  function setActive(index) {
    options[active]?.setAttribute('aria-selected', 'false');
    active = index;
    const option = options[active];
    if (!option) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    option.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', option.id);
    const bounds = option.getBoundingClientRect();
    const scrollport = body.getBoundingClientRect();
    if (bounds.bottom > scrollport.bottom) body.scrollTop += bounds.bottom - scrollport.bottom;
    if (bounds.top < scrollport.top) body.scrollTop -= scrollport.top - bounds.top;
  }

  function resetSuggestions() {
    clearTimeout(queryTimer);
    clearTimeout(loadingTimer);
    version += 1;
    setActive(-1);
    options = [];
    list.replaceChildren();
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    setStatus();
  }

  function updateSuggestions() {
    resetSuggestions();
    const query = input.value.trim();
    const hasQuery = [...query].length >= MIN_SUGGESTION_LENGTH;
    explore.hidden = hasQuery;
    footer.hidden = true;
    if (!hasQuery) return;

    const current = version;
    const canPaint = () => dialog.open && current === version && query === input.value.trim();
    const pending = loadSearch();
    // Keep very fast queries quiet and show feedback only when the index takes time to load.
    loadingTimer = setTimeout(() => {
      if (canPaint()) setStatus(dialog.dataset.searchLoading);
    }, 240);
    void pending.catch(() => {});
    queryTimer = setTimeout(async () => {
      try {
        const { groupSearchResults, preferredSearchEdition, searchResultEditions, searchSite } = await pending;
        if (!canPaint()) return;
        const { results, correction } = await searchSite(query, locale);
        if (!canPaint()) return;
        clearTimeout(loadingTimer);
        const edition = preferredSearchEdition();
        const preferred = edition ? results.filter(entry => searchResultEditions(entry).includes(edition)) : [];
        const scoped = new Set(preferred);
        const visible = [...preferred, ...results.filter(entry => !scoped.has(entry))];
        options = groupSearchResults(visible.filter(({ url }) => internalPath(url)), edition).slice(0, MAX_SUGGESTIONS)
          .map(({ entry }, position) => suggestionLink(entry, position, query, locale));
        list.replaceChildren(...options);
        list.hidden = options.length === 0;
        input.setAttribute('aria-expanded', String(!list.hidden));
        if (options.length) {
          const count = searchFormat(options.length === 1 ? copy.oneResult : copy.results, { count: options.length, query });
          const note = correction ? searchFormat(copy.corrected, { title: correction }) : '';
          setStatus(note);
          announcement.textContent = note ? `${note} ${count}` : count;
        } else setStatus(dialog.dataset.searchNoMatches);
        footer.hidden = false;
      } catch {
        if (!canPaint()) return;
        clearTimeout(loadingTimer);
        setStatus(dialog.dataset.searchUnavailable);
        footer.hidden = false;
      }
    }, SUGGESTION_DELAY);
  }

  function open(source) {
    if (dialog.open || document.querySelector('dialog:modal')) return false;
    returnFocus = source;
    const samePage = new URL(form.action).pathname === location.pathname;
    if (samePage) input.value = (new URL(location.href).searchParams.get('q') || '').slice(0, input.maxLength);
    dialog.showModal();
    input.focus({ preventScroll: true });
    input.select();
    syncViewport();
    updateSuggestions();
    return true;
  }

  const platform = navigator.userAgentData?.platform ?? navigator.platform;
  for (const trigger of triggers) {
    const shortcut = trigger.querySelector('[data-search-shortcut]');
    if (shortcut) shortcut.textContent = /mac/i.test(platform) ? '⌘ K' : 'Ctrl K';
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', dialog.id);
    trigger.setAttribute('aria-keyshortcuts', 'Control+K Meta+K');
    trigger.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (open(trigger)) event.preventDefault();
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.shiftKey ||
        !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    if (open(document.activeElement instanceof HTMLElement && document.activeElement !== document.body
      ? document.activeElement : triggers[0])) event.preventDefault();
  });

  form.addEventListener('submit', (event) => {
    input.value = input.value.trim();
    if (input.value) return;
    event.preventDefault();
    input.focus();
  });

  input.addEventListener('input', (event) => {
    if (!event.isComposing) updateSuggestions();
  });
  input.addEventListener('compositionstart', resetSuggestions);
  input.addEventListener('compositionend', updateSuggestions);
  input.addEventListener('keydown', (event) => {
    if (event.isComposing || event.keyCode === 229 || !options.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (event.key === 'ArrowDown') setActive((active + 1) % options.length);
      else setActive(active <= 0 ? options.length - 1 : active - 1);
    } else if (event.key === 'Enter' && !event.metaKey && !event.ctrlKey && !event.altKey && options[active]) {
      event.preventDefault();
      options[active].click();
    }
  });
  input.addEventListener('blur', () => setActive(-1));

  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.isComposing || event.keyCode === 229) return;
    // A focused search input can otherwise consume Escape to clear its value.
    event.preventDefault();
    event.stopPropagation();
    dialog.close();
  });
  dialog.querySelector('[data-search-dismiss]').addEventListener('click', () => dialog.close());
  let outsidePointer = false;
  function isBackdropEvent(event) {
    if (event.target !== dialog) return false;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
  }
  dialog.addEventListener('pointerdown', (event) => { outsidePointer = isBackdropEvent(event); });
  dialog.addEventListener('click', (event) => {
    if (outsidePointer && isBackdropEvent(event)) dialog.close();
    outsidePointer = false;
  });
  dialog.addEventListener('close', () => {
    resetSuggestions();
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  });
  list.addEventListener('click', (event) => {
    if (!event.target.closest('a') || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    dialog.close();
  });
  viewport?.addEventListener('resize', syncViewport);
  viewport?.addEventListener('scroll', syncViewport);
}

const dialog = document.getElementById('site-search-dialog');
if (typeof dialog?.showModal === 'function') installQuickSearch(dialog);
