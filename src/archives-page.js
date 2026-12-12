import { compareMachinima, machinimaSortLabels } from './archives-machinima-order.js';
import { catalogueSearchText, syncCatalogueFilters } from './catalogue-filters.js';

for (const cover of document.querySelectorAll('.archive-comic-cover img')) {
  if (cover.complete && !cover.naturalWidth) cover.remove();
  else cover.addEventListener('error', () => cover.remove(), { once: true });
}

const catalogue = document.querySelector('[data-archive-catalogue]');
const form = document.querySelector('[data-archive-search-form]') || catalogue?.querySelector('form');

if (form && catalogue) {
  const pageSize = 9;
  const search = form.elements.namedItem('q');
  const kind = form.elements.namedItem('kind');
  const origin = form.elements.namedItem('origin');
  const creator = form.elements.namedItem('creator');
  const sort = form.elements.namedItem('sort');
  const results = catalogue.querySelector('[data-archive-results]') || catalogue.querySelector('.archive-work-grid');
  const quickSearch = document.querySelector('[data-archive-quick-search]');
  const quickQuery = quickSearch?.elements.namedItem('q');
  const clear = form.querySelector('[data-archive-clear]');
  const options = form.querySelector('details');
  const status = catalogue.querySelector('[data-archive-status]');
  const empty = catalogue.querySelector('[data-archive-empty]');
  const more = catalogue.querySelector('[data-archive-more]');
  const heading = catalogue.querySelector('h2');
  const editorial = document.querySelector('[data-archive-editorial]');
  const number = new Intl.NumberFormat(status.lang);
  const collator = new Intl.Collator(status.lang);
  const items = Array.from(catalogue.querySelectorAll('[data-archive-item]'), element => ({
    element,
    text: catalogueSearchText(element.dataset.search),
    kind: element.dataset.kind,
    origin: element.dataset.origin,
    creator: element.dataset.creator,
    title: element.dataset.title || element.querySelector('.archive-work-title')?.textContent || '',
    published: element.dataset.published,
    viewCount: element.dataset.views,
    thumbnail: sort ? element.querySelector('img') : null,
  }));
  let page = 1;
  let currentSort;

  function restoreFilters() {
    const params = new URLSearchParams(location.search);
    search.value = params.get('q') || '';
    if (kind) kind.value = params.get('kind') || '';
    if (origin) origin.value = params.get('origin') || '';
    if (creator) creator.value = params.get('creator') || '';
    if (sort) {
      const value = params.get('sort');
      sort.value = Object.hasOwn(machinimaSortLabels, value) ? value : 'newest';
    }
    const requested = Number(params.get('page'));
    page = Number.isSafeInteger(requested) && requested > 0 ? requested : 1;
  }

  function filterCatalogue({ sync = true, hash } = {}) {
    const query = catalogueSearchText(search.value);
    const format = kind?.value || '';
    const type = origin?.value || '';
    const author = creator?.value || '';
    const order = sort?.value || 'newest';
    if (sort && results && order !== currentSort) {
      currentSort = order;
      items.sort((left, right) => compareMachinima(left, right, order, collator));
      results.append(...items.map(item => item.element));
    }
    const words = query ? query.split(/\s+/) : [];
    const hasFilters = Boolean(query || format || type || author || order !== 'newest');
    const matches = items.filter(item => (!format || item.kind === format) && (!type || item.origin === type)
      && (!author || item.creator === author) && words.every(word => item.text.includes(word)));
    page = Math.min(page, Math.max(1, Math.ceil(matches.length / pageSize)));
    const visible = more ? matches.slice(0, page * pageSize) : matches;
    const visibleItems = new Set(visible);
    for (const item of items) item.element.hidden = !visibleItems.has(item);
    for (const item of visible.filter(item => item.thumbnail).slice(0, 3)) item.thumbnail.loading = 'eager';

    const count = matches.length;
    const statusTemplate = (visible.length < count && status.dataset.batch)
      || (count === 1 ? status.dataset.matchOne : status.dataset.matchMany);
    const result = statusTemplate.replace('{count}', number.format(count))
      .replace('{visible}', number.format(visible.length));
    if (status.textContent !== result) status.textContent = result;
    empty.hidden = count > 0;
    if (more) more.hidden = visible.length >= count;
    clear.hidden = !hasFilters;
    form.toggleAttribute('data-archive-search-active', hasFilters);
    if (editorial) editorial.hidden = hasFilters;
    if (quickQuery) quickQuery.value = search.value;
    if (sync) syncCatalogueFilters({
      q: search.value.trim(), kind: format, origin: type, page: more && page > 1 ? page : '',
      ...(creator && { creator: author }),
      ...(sort && { sort: order === 'newest' ? '' : order }),
    }, { hash });
    return visible;
  }

  function focusResults() {
    heading?.focus({ preventScroll: true });
    (heading || catalogue).scrollIntoView({ block: 'start' });
  }

  restoreFilters();
  filterCatalogue({ sync: false });
  form.hidden = false;
  status.hidden = false;
  if (quickQuery) {
    quickSearch.hidden = false;
    quickSearch.addEventListener('submit', event => {
      event.preventDefault();
      page = 1;
      form.reset();
      search.value = quickQuery.value;
      filterCatalogue({ hash: catalogue.id });
      focusResults();
    });
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    filterCatalogue();
    if (options) options.open = false;
    focusResults();
  });
  form.addEventListener('input', () => {
    page = 1;
    filterCatalogue();
  });
  clear.addEventListener('click', () => {
    page = 1;
    form.reset();
    if (options) options.open = false;
    filterCatalogue();
    search.focus();
  });
  more?.addEventListener('click', () => {
    const nextIndex = page * pageSize;
    page += 1;
    const visible = filterCatalogue();
    visible[nextIndex]?.element.querySelector('a')?.focus();
  });
  window.addEventListener('popstate', () => {
    restoreFilters();
    filterCatalogue({ sync: false });
  });
}

const player = document.querySelector('[data-archive-player]');
const playButton = player?.querySelector('[data-video-id]');
const playerScreen = player?.querySelector('[data-archive-player-screen]');

if (playerScreen && /^[A-Za-z0-9_-]{11}$/.test(playButton?.dataset.videoId ?? '')) {
  playButton.hidden = false;
  playButton.addEventListener('click', () => {
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${playButton.dataset.videoId}?autoplay=1`;
    iframe.title = playButton.dataset.videoTitle;
    iframe.tabIndex = 0;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    playerScreen.hidden = false;
    playerScreen.append(iframe);
    playButton.hidden = true;
    iframe.focus();
  }, { once: true });
}
