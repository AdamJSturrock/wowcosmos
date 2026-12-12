import { catalogueSearchText, syncCatalogueFilters } from './catalogue-filters.js';

const catalogue = document.querySelector('[data-archive-catalogue]');
const form = catalogue?.querySelector('form');

if (form) {
  const search = form.elements.q;
  const kind = form.elements.kind;
  const origin = form.elements.origin;
  const clear = form.querySelector('[data-archive-clear]');
  const status = catalogue.querySelector('[data-archive-status]');
  const empty = catalogue.querySelector('[data-archive-empty]');
  const items = Array.from(catalogue.querySelectorAll('[data-archive-item]'), element => ({
    element,
    text: catalogueSearchText(element.dataset.search),
    kind: element.dataset.kind,
    origin: element.dataset.origin,
  }));

  function restoreFilters() {
    const params = new URLSearchParams(location.search);
    search.value = params.get('q') || '';
    if (kind) kind.value = params.get('kind') || '';
    if (origin) origin.value = params.get('origin') || '';
  }

  function filterCatalogue({ sync = true } = {}) {
    const query = catalogueSearchText(search.value);
    const format = kind?.value || '';
    const type = origin?.value || '';
    const words = query ? query.split(/\s+/) : [];
    let count = 0;
    for (const item of items) {
      const matches = (!format || item.kind === format) && (!type || item.origin === type)
        && words.every(word => item.text.includes(word));
      item.element.hidden = !matches;
      if (matches) count += 1;
    }
    const result = (count === 1 ? status.dataset.matchOne : status.dataset.matchMany)
      .replace('{count}', new Intl.NumberFormat(status.lang).format(count));
    if (status.textContent !== result) status.textContent = result;
    empty.hidden = count > 0;
    clear.hidden = !query && !format && !type;
    if (sync) syncCatalogueFilters({ q: search.value.trim(), kind: format, origin: type });
  }

  restoreFilters();
  filterCatalogue({ sync: false });
  form.hidden = false;
  status.hidden = false;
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
