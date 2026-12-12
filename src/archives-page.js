import { compareMachinima, machinimaSortLabels } from './archives-machinima-order.js';
import { catalogueSearchText, syncCatalogueFilters } from './catalogue-filters.js';

const catalogue = document.querySelector('[data-archive-catalogue]');
const form = catalogue?.querySelector('form');

if (form) {
  const search = form.elements.q;
  const quickSearch = document.querySelector('[data-archive-quick-search]');
  const quickQuery = quickSearch?.elements.q;
  const kind = form.elements.kind;
  const origin = form.elements.origin;
  const creator = form.elements.creator;
  const sort = form.elements.sort;
  const results = catalogue.querySelector('[data-archive-results]');
  const clear = form.querySelector('[data-archive-clear]');
  const status = catalogue.querySelector('[data-archive-status]');
  const numberFormat = new Intl.NumberFormat(status.lang);
  const collator = new Intl.Collator(status.lang);
  let currentSort = 'newest';
  const empty = catalogue.querySelector('[data-archive-empty]');
  const items = Array.from(catalogue.querySelectorAll('[data-archive-item]'), element => ({
    element,
    text: catalogueSearchText(element.dataset.search),
    kind: element.dataset.kind,
    origin: element.dataset.origin,
    creator: element.dataset.creator,
    title: element.dataset.title,
    published: element.dataset.published,
    viewCount: element.dataset.views,
    thumbnail: sort ? element.querySelector('img') : null,
  }));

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
  }

  function filterCatalogue({ sync = true } = {}) {
    const query = catalogueSearchText(search.value);
    const format = kind?.value || '';
    const type = origin?.value || '';
    const author = creator?.value || '';
    const order = sort?.value || 'newest';
    if (order !== currentSort) {
      currentSort = order;
      items.sort((left, right) => compareMachinima(left, right, order, collator));
      results.append(...items.map(item => item.element));
    }
    const words = query ? query.split(/\s+/) : [];
    let count = 0;
    let thumbnailBudget = sort ? 3 : 0;
    for (const item of items) {
      const matches = (!format || item.kind === format) && (!type || item.origin === type)
        && (!author || item.creator === author) && words.every(word => item.text.includes(word));
      if (item.element.hidden === matches) item.element.hidden = !matches;
      if (!matches) continue;
      count += 1;
      if (thumbnailBudget && item.thumbnail) {
        item.thumbnail.loading = 'eager';
        thumbnailBudget -= 1;
      }
    }
    const result = (count === 1 ? status.dataset.matchOne : status.dataset.matchMany)
      .replace('{count}', numberFormat.format(count));
    if (status.textContent !== result) status.textContent = result;
    empty.hidden = count > 0;
    clear.hidden = !query && !format && !type && !author && order === 'newest';
    if (quickQuery) quickQuery.value = search.value;
    if (sync) syncCatalogueFilters({
      q: search.value.trim(), kind: format, origin: type,
      ...(creator && { creator: author }),
      ...(sort && { sort: order === 'newest' ? '' : order }),
    });
  }

  restoreFilters();
  filterCatalogue({ sync: false });
  form.hidden = false;
  status.hidden = false;
  if (quickSearch) {
    quickSearch.hidden = false;
    quickSearch.addEventListener('submit', event => {
      event.preventDefault();
      form.reset();
      search.value = quickQuery.value;
      filterCatalogue({ sync: false });
      syncCatalogueFilters({ q: search.value.trim(), kind: '', origin: '' }, { hash: catalogue.id });
      catalogue.querySelector('h2')?.focus({ preventScroll: true });
      catalogue.scrollIntoView();
    });
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    filterCatalogue();
  });
  form.addEventListener('input', () => filterCatalogue());
  clear.addEventListener('click', () => {
    form.reset();
    filterCatalogue();
    search.focus();
  });
  window.addEventListener('popstate', () => {
    restoreFilters();
    filterCatalogue({ sync: false });
  });
}

const player = document.querySelector('[data-archive-player]');
const playButton = player?.querySelector('button');

if (playButton && /^[A-Za-z0-9_-]{11}$/.test(playButton.dataset.videoId)) {
  playButton.hidden = false;
  player.hidden = false;
  playButton.addEventListener('click', () => {
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${playButton.dataset.videoId}?autoplay=1`;
    iframe.title = playButton.dataset.videoTitle;
    iframe.tabIndex = 0;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    player.replaceChildren(iframe);
    iframe.focus();
  }, { once: true });
}
