import { searchCopy, searchEditionLabel, searchFormat, searchTypeLabel } from './search-copy.js';
import {
  cleanQuery, foldSearchText, groupSearchResults, orderResults, pageSize, preferredSearchEdition,
  readSearchState, rememberSearchEdition, searchHref, searchResultEditions, searchSite, searchTypes,
} from './site-search.js';

const locale = document.documentElement.lang;
const copy = searchCopy(locale);
const formatNumber = new Intl.NumberFormat(locale);
const form = document.querySelector('.search-form');
const input = form.elements.q;
const clear = form.querySelector('.search-clear');
const browse = document.querySelector('.search-browse');
const suggestions = document.querySelector('.search-suggestions');
const hero = document.querySelector('.search-hero');
const resultsSection = document.querySelector('.search-results');
const heading = document.querySelector('#search-results-title');
const correction = document.querySelector('.search-correction');
const controls = document.querySelector('.search-controls');
const typeSelect = controls.querySelector('[name=type]');
const sortSelect = controls.querySelector('[name=sort]');
const editionSelect = controls.querySelector('[name=edition]');
const facets = document.querySelector('.search-facets');
const facetOptions = facets.querySelector('.search-facet-options');
const list = document.querySelector('.search-result-list');
const message = document.querySelector('.search-message');
const recovery = document.querySelector('.search-recovery');
const recoveryLinks = [...recovery.querySelectorAll('a')].map(link => ({
  link, href: link.getAttribute('href'), type: link.dataset.searchRecovery,
}));
const pagination = document.querySelector('.search-pagination');
const path = new URL(form.action).pathname;

const icons = {
  atlas: 'M12 2v4m0 12v4M2 12h4m12 0h4m-3-4-7 3-3 7 7-3 3-7Z',
  guide: 'M4 5h5l3 2 3-2h5v13h-5l-3 2-3-2H4V5Zm8 2v13',
  quest: 'M7 4h11v13l-6 3-6-3V5a1 1 0 0 1 1-1Zm5 4v4m0 3h.01',
  achievement: 'M7 3h10v4h3v2a3 3 0 0 1-4 3m-8 0a3 3 0 0 1-4-3V7h3m0-4v7a5 5 0 0 0 10 0V3m-5 12v5m-4 0h8',
  model: 'm12 3 8 4.5v9L12 21l-8-4.5v-9L12 3ZM4 7.5l8 4.5 8-4.5M12 12v9',
  gallery: 'M3 5h18v14H3V5Zm0 12 5-5 3 3 4-5 6 6M8 9h.01',
  video: 'M4 5h16v14H4V5Zm6 3.5 5.5 3.5-5.5 3.5v-7Z',
  tour: 'M4 14v-3a8 8 0 0 1 16 0v3M4 13h4v5H4v-5Zm12 0h4v5h-4v-5Z',
  library: 'M4 5h4v14H4V5Zm6 0h4v14h-4V5Zm6 2 3-1 3 12-3 1-3-12Z',
  archive: 'M4 8h16v11H4V8ZM3 4h18v4H3V4Zm6 8h6',
  item: 'm12 3 3 6h6l-4.5 4.5 1.5 6.5-6-3.5L6 20l1.5-6.5L3 9h6l3-6Z',
  news: 'M5 4h14v16H5V4Zm3 4h8m-8 4h8m-8 4h5',
  site: 'M5 4h14v16H5V4Zm0 4h14m-11 4h8m-8 4h5',
};

function element(name, className, text) {
  const node = document.createElement(name);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function motif(type) {
  const namespace = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(namespace, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  const outline = document.createElementNS(namespace, 'path');
  outline.setAttribute('d', icons[type]);
  icon.append(outline);
  return icon;
}

function resultRow({ entry, variants }) {
  const item = element('li', 'search-result');
  const link = element('a', 'search-result-link');
  link.href = entry.url;
  const art = element('span', 'search-result-art');
  art.dataset.type = entry.type;
  art.append(motif(entry.type));
  if (/^\/(?![\/\\])[^\\\s]*$/u.test(entry.image ?? '')) {
    const image = element('img');
    image.src = entry.image;
    image.alt = '';
    image.width = 112;
    image.height = 80;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.addEventListener('error', () => image.remove(), { once: true });
    art.append(image);
  }

  const detail = element('span', 'search-result-detail');
  const meta = element('span', 'search-result-meta');
  const typeLabel = searchTypeLabel(entry.type, locale);
  meta.append(element('span', 'search-result-type', typeLabel));
  for (const edition of searchResultEditions(entry)) {
    meta.append(element('span', 'search-result-edition', searchEditionLabel(edition)));
  }
  if (entry.context && entry.context !== entry.title &&
      entry.context.toLocaleLowerCase(locale) !== typeLabel.toLocaleLowerCase(locale)) {
    const context = element('span', 'search-result-context', entry.context);
    if (entry.lang) context.lang = entry.lang;
    meta.append(context);
  }
  if (entry.lang === 'en' && locale !== 'en') meta.append(element('span', 'search-result-language', copy.english));

  const title = element('span', 'search-result-title', entry.title);
  if (entry.lang) title.lang = entry.lang;
  detail.append(meta, title);
  if (entry.description && entry.description !== entry.title) {
    const summary = element('span', 'search-result-summary', entry.description);
    if (entry.lang) summary.lang = entry.lang;
    detail.append(summary);
  }
  const arrow = element('span', 'search-result-arrow', '›');
  arrow.setAttribute('aria-hidden', 'true');
  link.append(art, detail, arrow);
  item.append(link);
  if (variants.length) {
    const alternatives = element('div', 'search-variants');
    alternatives.append(element('span', '', copy.otherEras));
    for (const variant of variants) {
      const era = variant.context || searchEditionLabel(variant.edition);
      const eraLink = element('a', 'search-variant-link', era);
      eraLink.href = variant.url;
      eraLink.setAttribute('aria-label', `${variant.title} (${era})`);
      alternatives.append(eraLink);
    }
    item.append(alternatives);
  }
  return item;
}

let state = readSearchState(new URLSearchParams(location.search), preferredSearchEdition());
if (state.query && state.edition && !new URLSearchParams(location.search).has('edition')) {
  history.replaceState(null, '', searchHref(path, state));
}
let lastSearch = { query: '', results: [], correction: '' };
let sequence = 0;
const filterButtons = new Map();
const filterOptions = new Map([['', typeSelect.options[0]]]);

for (const type of ['', ...searchTypes]) {
  const label = type ? searchTypeLabel(type, locale) : copy.all;
  const button = element('button', 'search-facet', label);
  button.type = 'button';
  const name = element('span', '', label);
  const count = element('span', 'search-facet-count');
  button.replaceChildren(name, count);
  button.addEventListener('click', () => navigate({ type, page: 1 }));
  filterButtons.set(type, { button, count });
  facetOptions.append(button);

  if (type) {
    const option = element('option', '', label);
    option.value = type;
    typeSelect.append(option);
    filterOptions.set(type, option);
  }
}

function syncInput() {
  clear.hidden = !input.value;
}

function changeState(next, method) {
  state = next;
  const href = searchHref(path, state);
  if (href !== location.pathname + location.search) history[method](null, '', href);
}

function navigate(changes, focusResults = false) {
  changeState({ ...state, ...changes }, 'pushState');
  input.value = state.query;
  syncInput();
  void render(focusResults);
}

function renderMessage(body, actionLabel, action) {
  const note = element('p', '', body);
  message.replaceChildren(note);
  if (actionLabel) {
    const button = element('button', 'search-text-button', actionLabel);
    button.type = 'button';
    button.addEventListener('click', action);
    message.append(button);
  }
  message.hidden = false;
}

function renderRecovery(query) {
  const achievementQuery = /^(?:aotc|ahead of the curve)(?: |$)/u.test(foldSearchText(query));
  for (const { link, href, type } of recoveryLinks) {
    const queryPath = link.dataset.queryPath;
    link.href = achievementQuery && type === 'achievement' ? `${href}category/dungeons-raids/`
      : queryPath ? `${queryPath}?${new URLSearchParams({ q: query })}` : href;
    if (achievementQuery && type === 'achievement') recovery.prepend(link);
    else recovery.append(link);
  }
  recovery.hidden = false;
}

function renderFilters(available, matches) {
  const groups = groupSearchResults(available);
  const counts = new Map();
  for (const { entry } of groups) counts.set(entry.type, (counts.get(entry.type) ?? 0) + 1);
  for (const [type, { button, count }] of filterButtons) {
    const quantity = type ? counts.get(type) ?? 0 : groups.length;
    const visible = !type || quantity > 0 || type === state.type;
    count.textContent = formatNumber.format(quantity);
    button.hidden = !visible;
    button.setAttribute('aria-pressed', String(type === state.type));
    const option = filterOptions.get(type);
    option.hidden = !visible;
  }
  typeSelect.value = state.type;
  const editions = new Set(matches.flatMap(searchResultEditions));
  editionSelect.parentElement.hidden = !editions.size && !state.edition;
  for (const option of editionSelect.options) {
    option.disabled = Boolean(option.value && !editions.has(option.value) && option.value !== state.edition);
  }
  editionSelect.value = state.edition ?? '';
  sortSelect.value = state.sort;
}

function renderPagination(current, total) {
  pagination.replaceChildren();
  pagination.hidden = total < 2;
  if (total < 2) return;

  function pageButton(label, target) {
    const button = element('button', 'search-page-button', label);
    button.type = 'button';
    button.disabled = target < 1 || target > total;
    button.addEventListener('click', () => navigate({ page: target }, true));
    return button;
  }

  const pageLabel = target => searchFormat(copy.page, {
    page: formatNumber.format(target), total: formatNumber.format(total),
  });
  const numbers = element('div', 'search-page-numbers');
  const start = Math.max(1, Math.min(current - 2, total - 4));
  const end = Math.min(total, start + 4);
  for (let target = start; target <= end; target++) {
    const number = pageButton(formatNumber.format(target), target);
    number.setAttribute('aria-label', pageLabel(target));
    if (target === current) number.setAttribute('aria-current', 'page');
    numbers.append(number);
  }
  pagination.append(pageButton(copy.previous, current - 1), numbers,
    element('span', 'search-page-count', pageLabel(current)), pageButton(copy.next, current + 1));
}

async function render(focusResults = false) {
  const request = ++sequence;
  const query = state.query;
  browse.hidden = Boolean(query);
  suggestions.hidden = Boolean(query);
  hero.classList.toggle('search-hero--submitted', Boolean(query));
  resultsSection.hidden = !query;
  if (!query) return;

  correction.hidden = true;
  message.hidden = true;
  recovery.hidden = true;
  pagination.hidden = true;
  list.replaceChildren();

  if (foldSearchText(query).length < 2) {
    controls.hidden = true;
    facets.hidden = true;
    heading.textContent = copy.short;
    if (focusResults) heading.focus();
    return;
  }

  if (lastSearch.query !== query) {
    controls.hidden = true;
    facets.hidden = true;
    heading.textContent = copy.searching;
    try {
      const matches = await searchSite(query, locale);
      if (request !== sequence) return;
      lastSearch = { query, ...matches };
    } catch {
      if (request !== sequence) return;
      heading.textContent = copy.unavailable;
      renderMessage('', copy.retry, () => void render(true));
      renderRecovery(query);
      if (focusResults) heading.focus();
      return;
    }
  }

  const { results } = lastSearch;
  if (lastSearch.correction) {
    correction.textContent = searchFormat(copy.corrected, { title: lastSearch.correction });
    correction.hidden = false;
  }

  const available = state.edition ? results.filter(entry => searchResultEditions(entry).includes(state.edition)) : results;
  const filtered = state.type ? available.filter(entry => entry.type === state.type) : available;
  controls.hidden = !results.length;
  facets.hidden = !available.length;
  if (results.length) renderFilters(available, results);

  if (!filtered.length) {
    heading.textContent = searchFormat(copy.noResults, { query });
    if (state.type && available.length) {
      renderMessage('', copy.clearFilter, () => navigate({ type: '', page: 1 }, true));
    } else if (state.edition && results.length) {
      renderMessage('', copy.clearEdition, () => {
        rememberSearchEdition('');
        navigate({ edition: '', page: 1 }, true);
      });
    } else {
      renderMessage(copy.noResultsHelp);
    }
    renderRecovery(query);
    if (focusResults) heading.focus();
    return;
  }

  const groups = groupSearchResults(orderResults(filtered, state.sort, locale));
  heading.textContent = searchFormat(groups.length === 1 ? copy.oneResult : copy.results, {
    count: formatNumber.format(groups.length), query,
  });
  const totalPages = Math.ceil(groups.length / pageSize);
  const currentPage = Math.min(state.page, totalPages);
  if (currentPage !== state.page) changeState({ ...state, page: currentPage }, 'replaceState');
  const start = (currentPage - 1) * pageSize;
  list.replaceChildren(...groups.slice(start, start + pageSize).map(resultRow));
  renderPagination(currentPage, totalPages);
  if (focusResults) heading.focus();
}

input.value = state.query;
syncInput();
input.addEventListener('input', syncInput);
form.addEventListener('reset', event => {
  event.preventDefault();
  navigate({ query: '', type: '', sort: 'relevance', page: 1 });
  input.focus();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  navigate({ query: cleanQuery(input.value), type: '', page: 1 }, true);
});
typeSelect.addEventListener('change', () => navigate({ type: typeSelect.value, page: 1 }));
editionSelect.addEventListener('change', () => {
  rememberSearchEdition(editionSelect.value);
  navigate({ edition: editionSelect.value, type: '', page: 1 });
});
sortSelect.addEventListener('change', () => navigate({ sort: sortSelect.value, page: 1 }));
document.querySelectorAll('[data-search-example]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate({ query: new URL(link.href).searchParams.get('q'), type: '', page: 1 }, true);
  });
});
window.addEventListener('popstate', () => {
  state = readSearchState(new URLSearchParams(location.search));
  input.value = state.query;
  syncInput();
  void render();
});
void render();
