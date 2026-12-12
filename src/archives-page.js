import { catalogueSearchText, syncCatalogueFilters } from './catalogue-filters.js';

const catalogue = document.querySelector('[data-archive-catalogue]');
const form = document.querySelector('[data-archive-search-form]');

if (form && catalogue) {
  const pageSize = 9;
  const search = form.elements.namedItem('q');
  const kind = form.elements.namedItem('kind');
  const origin = form.elements.namedItem('origin');
  const clear = form.querySelector('[data-archive-clear]');
  const options = form.querySelector('details');
  const status = catalogue.querySelector('[data-archive-status]');
  const empty = catalogue.querySelector('[data-archive-empty]');
  const more = catalogue.querySelector('[data-archive-more]');
  const heading = catalogue.querySelector('h2');
  const editorial = document.querySelector('[data-archive-editorial]');
  const number = new Intl.NumberFormat(status.lang);
  const items = Array.from(catalogue.querySelectorAll('[data-archive-item]'), element => ({
    element,
    text: catalogueSearchText(element.dataset.search),
    kind: element.dataset.kind,
    origin: element.dataset.origin,
  }));
  let page = 1;

  function restoreFilters() {
    const params = new URLSearchParams(location.search);
    search.value = params.get('q') || '';
    if (kind) kind.value = params.get('kind') || '';
    if (origin) origin.value = params.get('origin') || '';
    const requested = Number(params.get('page'));
    page = Number.isSafeInteger(requested) && requested > 0 ? requested : 1;
  }

  function filterCatalogue({ sync = true } = {}) {
    const query = catalogueSearchText(search.value);
    const format = kind?.value || '';
    const type = origin?.value || '';
    const words = query ? query.split(/\s+/) : [];
    const hasFilters = Boolean(query || format || type);
    const matches = items.filter(item => (!format || item.kind === format) && (!type || item.origin === type)
      && words.every(word => item.text.includes(word)));
    page = Math.min(page, Math.max(1, Math.ceil(matches.length / pageSize)));
    const visible = matches.slice(0, page * pageSize);
    const visibleItems = new Set(visible);
    for (const item of items) item.element.hidden = !visibleItems.has(item);
    const count = matches.length;
    const statusTemplate = visible.length < count ? status.dataset.batch
      : count === 1 ? status.dataset.matchOne : status.dataset.matchMany;
    const result = statusTemplate.replace('{count}', number.format(count))
      .replace('{visible}', number.format(visible.length));
    if (status.textContent !== result) status.textContent = result;
    empty.hidden = count > 0;
    more.hidden = visible.length >= count;
    clear.hidden = !hasFilters;
    form.toggleAttribute('data-archive-search-active', hasFilters);
    if (editorial) editorial.hidden = hasFilters;
    if (sync) syncCatalogueFilters({ q: search.value.trim(), kind: format, origin: type, page: page > 1 ? page : '' });
    return visible;
  }

  restoreFilters();
  filterCatalogue({ sync: false });
  form.hidden = false;
  status.hidden = false;
  form.addEventListener('submit', event => {
    event.preventDefault();
    filterCatalogue();
    if (options) options.open = false;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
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
  more.addEventListener('click', () => {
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
