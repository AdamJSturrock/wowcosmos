import { createFinderIndex, findAtlasEntries, finderCategories } from './finder-index.js';
import { getLocale, localizePath, tr } from './i18n.js';
import { loreReferences, renderLoreReferences } from './lore-media.js';

const finderUi = {
  fr: {
    All: 'Tout',
    Sky: 'Ciel',
    'Resources & NPCs': 'Ressources et PNJ',
    'Enter at least 2 characters.': 'Saisissez au moins 2 caractères.',
    'Searching resources…': 'Recherche de ressources…',
    'Some resources could not load.': 'Certaines ressources sont indisponibles.',
    'Retry resources': 'Réessayer',
    result: n => (n === 1 ? '1 résultat' : `${n} résultats`),
  },
  es: {
    All: 'Todo',
    Sky: 'Cielo',
    'Resources & NPCs': 'Recursos y PNJ',
    'Enter at least 2 characters.': 'Escribe al menos 2 caracteres.',
    'Searching resources…': 'Buscando recursos…',
    'Some resources could not load.': 'No se pudieron cargar algunos recursos.',
    'Retry resources': 'Reintentar',
    result: n => (n === 1 ? '1 resultado' : `${n} resultados`),
  },
  de: {
    All: 'Alle',
    Sky: 'Himmel',
    'Resources & NPCs': 'Ressourcen & NSCs',
    'Enter at least 2 characters.': 'Gib mindestens 2 Zeichen ein.',
    'Searching resources…': 'Ressourcen werden gesucht…',
    'Some resources could not load.': 'Einige Ressourcen konnten nicht geladen werden.',
    'Retry resources': 'Erneut versuchen',
    result: n => (n === 1 ? '1 Ergebnis' : `${n} Ergebnisse`),
  },
  it: {
    All: 'Tutto',
    Sky: 'Cielo',
    'Resources & NPCs': 'Risorse e PNG',
    'Enter at least 2 characters.': 'Inserisci almeno 2 caratteri.',
    'Searching resources…': 'Ricerca delle risorse…',
    'Some resources could not load.': 'Alcune risorse non sono disponibili.',
    'Retry resources': 'Riprova',
    result: n => (n === 1 ? '1 risultato' : `${n} risultati`),
  },
};

function label(text, locale = getLocale()) {
  if (!text || !locale || locale === 'en') return text;
  const translated = tr(text, locale);
  if (translated !== text) return translated;
  return finderUi[locale]?.[text] || text;
}

export function createFinder(dialog, { getExpansion, getSceneEntries, onSelect, shortcutEnabled, searchDiscovery, onOpenDiscovery }) {
  const launchers = [...document.querySelectorAll('[data-open-finder]')];
  const search = dialog.querySelector('input');
  const filters = dialog.querySelector('.finder-filters');
  const list = dialog.querySelector('.finder-results');
  const status = dialog.querySelector('.finder-status');
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'finder-retry';
  retry.hidden = true;
  status.after(retry);
  const more = dialog.querySelector('.finder-more');
  const browse = dialog.querySelector('.finder-browse');
  const detail = dialog.querySelector('.finder-record');
  const heading = detail.querySelector('h3');
  const back = detail.querySelector('button');
  const pageSize = 40;
  let index;
  let opener;
  let returnTo;
  let category = 'all';
  let limit = pageSize;
  let session = 0;
  let discoveryState = 'idle';

  const allCategories = searchDiscovery
    ? [...finderCategories, ['discover', 'Resources & NPCs']]
    : finderCategories;
  for (const [id, name] of allCategories) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label(name);
    button.dataset.category = id;
    button.addEventListener('click', () => {
      category = id;
      update();
    });
    filters.append(button);
  }

  function showRecord(record, trigger) {
    const locale = getLocale();
    returnTo = trigger?.dataset.resultKey;
    browse.hidden = true;
    detail.hidden = false;
    heading.textContent = tr(record.name, locale);
    detail.querySelector('.finder-record-category').textContent = tr(record.category, locale);
    detail.querySelector('p').textContent = tr(record.description, locale);
    const refContainer = detail.querySelector('.lore-references');
    const refs = loreReferences(record.sources);
    renderLoreReferences(refContainer, refs);
    if (locale !== 'en') {
      const links = [...refContainer.querySelectorAll('a')];
      links.forEach((link, i) => {
        const href = link.getAttribute('href') || '';
        if (href.startsWith('/library/')) link.setAttribute('href', localizePath(href, locale));
        const textNode = [...link.childNodes].find(node => node.nodeType === 3);
        if (textNode && refs[i]) textNode.textContent = tr(refs[i].label, locale);
      });
    }
    detail.scrollTop = 0;
    heading.focus({ preventScroll: true });
  }

  function needsDiscovery() {
    return searchDiscovery && (category === 'all' || category === 'discover') && search.value.trim().length >= 2;
  }

  function loadDiscovery() {
    if (!onOpenDiscovery || discoveryState !== 'idle') return;
    const started = session;
    discoveryState = 'loading';
    const finish = data => {
      if (session !== started || !dialog.open) return;
      discoveryState = !data || data.shard === null || data.poiShard === null || data.questShard === null ? 'failed' : 'ready';
      if (needsDiscovery()) render();
    };
    Promise.resolve().then(onOpenDiscovery).then(finish, () => finish(null));
  }

  const resultButton = key => key && [...list.querySelectorAll('button')].find(button => button.dataset.resultKey === key);

  function render() {
    const locale = getLocale();
    const current = getExpansion();
    const rawQuery = search.value;
    const baseEntries = category === 'discover' ? [] : findAtlasEntries(index, rawQuery, category, current);
    const includeDiscovery = needsDiscovery();
    if (includeDiscovery) loadDiscovery();
    const liveDiscovery = includeDiscovery ? searchDiscovery(rawQuery) : [];
    const entries = category === 'discover'
      ? liveDiscovery
      : liveDiscovery.length
        ? [...baseEntries.slice(0, 14), ...liveDiscovery, ...baseEntries.slice(14)]
        : baseEntries;
    for (const filter of filters.children) filter.setAttribute('aria-pressed', String(filter.dataset.category === category));
    const discoveryMessage = includeDiscovery && discoveryState === 'loading'
      ? label('Searching resources…', locale)
      : includeDiscovery && discoveryState === 'failed'
        ? label('Some resources could not load.', locale)
        : '';
    let resultMessage = '';
    if (!entries.length) {
      if (category === 'discover' && rawQuery.trim().length < 2) resultMessage = label('Enter at least 2 characters.', locale);
      else if (!discoveryMessage) resultMessage = tr('No matches found.', locale);
    }
    else if (category === 'all' && !rawQuery.trim()) resultMessage = tr('Explore the atlas', locale);
    else if (locale === 'en') resultMessage = entries.length + (entries.length === 1 ? ' result' : ' results');
    else resultMessage = finderUi[locale]?.result(entries.length) || `${entries.length}`;
    status.textContent = [resultMessage, discoveryMessage].filter(Boolean).join(' · ');
    retry.textContent = label('Retry resources', locale);
    retry.hidden = !includeDiscovery || discoveryState !== 'failed';
    // A slow resource search can insert rows before a focused result, even
    // while its lore record is open. Keep that result on the current page.
    const focused = list.contains(document.activeElement) ? document.activeElement.dataset.resultKey : null;
    const keep = focused || (browse.hidden && returnTo);
    if (keep) limit = Math.max(limit, entries.findIndex(entry => (entry.key ?? entry.id) === keep) + 1);
    more.hidden = entries.length <= limit;
    list.replaceChildren(...entries.slice(0, limit).map(entry => {
      const row = document.createElement('li');
      const button = document.createElement('button');
      const name = document.createElement('strong');
      const subtitle = document.createElement('small');
      const arrow = document.createElement('span');
      button.type = 'button';
      button.dataset.resultKey = entry.key ?? entry.id;
      name.textContent = entry.name;
      subtitle.textContent = [entry.subtitle, entry.expansion !== current && entry.eraLabel].filter(Boolean).join(' · ');
      arrow.textContent = '›';
      arrow.setAttribute('aria-hidden', 'true');
      button.append(name, subtitle, arrow);
      button.addEventListener('click', () => {
        if (entry.record) showRecord(entry.record, button);
        else {
          dialog.close();
          onSelect(entry, opener);
        }
      });
      row.append(button);
      return row;
    }));
    if (focused) (resultButton(focused) || search).focus();
  }

  function update() {
    limit = pageSize;
    render();
    list.parentElement.scrollTop = 0;
  }

  function open(trigger = document.activeElement) {
    if (dialog.open) return;
    opener = trigger;
    index ??= createFinderIndex(getSceneEntries());
    category = 'all';
    search.value = '';
    session++;
    discoveryState = 'idle';
    browse.hidden = false;
    filters.scrollLeft = 0;
    browse.scrollTop = 0;
    detail.hidden = true;
    returnTo = undefined;
    update();
    fitViewport();
    dialog.showModal();
    window.visualViewport?.addEventListener('resize', fitViewport);
    window.visualViewport?.addEventListener('scroll', fitViewport);
    search.focus();
  }

  function fitViewport() {
    // On-screen keyboards can shrink the visual viewport while 100dvh still
    // measures the page behind the keyboard.
    const viewport = window.visualViewport;
    if (!viewport || viewport.scale !== 1) {
      dialog.style.removeProperty('--finder-height');
      dialog.style.removeProperty('--finder-offset');
      return;
    }
    dialog.style.setProperty('--finder-height', `${viewport.height}px`);
    dialog.style.setProperty('--finder-offset', `${viewport.offsetTop}px`);
  }

  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    window.visualViewport?.removeEventListener('resize', fitViewport);
    window.visualViewport?.removeEventListener('scroll', fitViewport);
  });

  for (const launcher of launchers) launcher.addEventListener('click', () => open(launcher));
  search.addEventListener('input', update);
  retry.addEventListener('click', () => {
    if (!needsDiscovery() || discoveryState !== 'failed') return;
    discoveryState = 'idle';
    // Moving focus away before render keeps it clear of the hidden button.
    search.focus();
    render();
  });
  search.addEventListener('keydown', event => {
    if (event.isComposing || !['ArrowDown', 'Enter'].includes(event.key)) return;
    const first = list.querySelector('button');
    if (!first) return;
    event.preventDefault();
    if (event.key === 'Enter') first.click();
    else first.focus();
  });
  list.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    const row = event.target.closest('li');
    if (!row) return;
    event.preventDefault();
    if (event.key === 'ArrowDown') (row.nextElementSibling?.firstElementChild || (more.hidden ? null : more))?.focus();
    else (row.previousElementSibling?.firstElementChild || search).focus();
  });
  more.addEventListener('keydown', event => {
    if (event.key !== 'ArrowUp') return;
    event.preventDefault();
    (list.lastElementChild?.firstElementChild || search).focus();
  });
  more.addEventListener('click', () => {
    const previousLimit = limit;
    limit += pageSize;
    render();
    list.children[previousLimit]?.firstElementChild.focus();
  });
  back.addEventListener('click', () => {
    detail.hidden = true;
    browse.hidden = false;
    (resultButton(returnTo) || search).focus();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  window.addEventListener('popstate', () => { if (dialog.open) dialog.close(); });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || !shortcutEnabled() || document.querySelector('dialog[open]')) return;
    const key = event.key.toLowerCase();
    if (event.altKey || event.target.closest?.('input, textarea, select, [contenteditable]')) return;
    const modified = event.metaKey || event.ctrlKey;
    if ((key === 'k' && modified && !event.shiftKey) || (key === '/' && !modified)) {
      event.preventDefault();
      open();
    }
  });

  return {
    openRecord(record) {
      if (!record) return;
      open();
      showRecord(record);
    },
  };
}
