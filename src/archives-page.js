import { readArchiveSeriesChapter } from './archive-series-progress.js';
import { compareMachinima, machinimaSortLabels } from './archives-machinima-order.js';
import { catalogueSearchText, syncCatalogueFilters } from './catalogue-filters.js';

for (const image of document.querySelectorAll('[data-archive-card-image] img')) {
  if (image.complete && !image.naturalWidth) image.remove();
  else image.addEventListener('error', () => image.remove(), { once: true });
}

const series = document.querySelector('[data-archive-series]');
if (series) {
  const chapters = [...series.querySelectorAll('[data-archive-chapter]')];
  const resume = series.querySelector('[data-archive-resume]');
  const prelude = series.querySelector('[data-archive-prelude]');
  function updateResume() {
    const last = readArchiveSeriesChapter(series.dataset.archiveSeries);
    const chapter = chapters.find(link => link.dataset.archiveChapter === last);
    for (const link of chapters) link.querySelector('[data-archive-last-opened]').hidden = link !== chapter;
    const continuing = chapter && chapter.href !== prelude.href;
    resume.hidden = !continuing;
    prelude.classList.toggle('archive-button-primary', !continuing);
    if (continuing) {
      resume.href = chapter.href;
      resume.querySelector('span').textContent = resume.dataset.archiveResume.replace('{chapter}', chapter.querySelector('strong').textContent);
    }
  }
  updateResume();
  window.addEventListener('pageshow', event => { if (event.persisted) updateResume(); });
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
  const pagination = catalogue.querySelector('[data-archive-pagination]');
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
    thumbnail: element.querySelector('[data-archive-card-image] img'),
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

  function renderPagination(pageCount) {
    if (!pagination) return;
    pagination.hidden = pageCount < 2;
    if (pagination.hidden) return;

    function pageLink(target, text, label) {
      const link = document.createElement('a');
      const url = new URL(location.href);
      if (target > 1) url.searchParams.set('page', target);
      else url.searchParams.delete('page');
      url.hash = catalogue.id;
      link.href = url.href;
      link.dataset.archivePage = target;
      link.textContent = text;
      link.setAttribute('aria-label', label);
      if (target === page) link.setAttribute('aria-current', 'page');
      return link;
    }

    const links = [];
    if (page > 1) links.push(pageLink(page - 1, '←', pagination.dataset.previous));
    const first = Math.max(1, Math.min(page - 2, pageCount - 4));
    for (let i = first; i <= Math.min(first + 4, pageCount); i += 1) {
      const label = number.format(i);
      links.push(pageLink(i, label, pagination.dataset.pageLabel.replace('{page}', label)));
    }
    if (page < pageCount) links.push(pageLink(page + 1, '→', pagination.dataset.next));
    pagination.replaceChildren(...links);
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
    const count = matches.length;
    const pageCount = Math.max(1, Math.ceil(count / pageSize));
    page = Math.min(page, pageCount);
    const start = pagination ? (page - 1) * pageSize : 0;
    const visible = pagination ? matches.slice(start, start + pageSize) : matches;
    const visibleItems = new Set(visible);
    for (const item of items) item.element.hidden = !visibleItems.has(item);
    if (page > 1 || sort) {
      for (const item of visible.filter(item => item.thumbnail?.isConnected).slice(0, 3)) item.thumbnail.loading = 'eager';
    }

    const statusTemplate = (pagination && pageCount > 1 && status.dataset.range)
      || (count === 1 ? status.dataset.matchOne : status.dataset.matchMany);
    const result = statusTemplate.replace('{count}', number.format(count))
      .replace('{first}', number.format(start + 1))
      .replace('{last}', number.format(start + visible.length));
    if (status.textContent !== result) status.textContent = result;
    empty.hidden = count > 0;
    clear.hidden = !hasFilters;
    form.toggleAttribute('data-archive-search-active', hasFilters);
    if (editorial) editorial.hidden = hasFilters;
    if (quickQuery) quickQuery.value = search.value;
    if (sync) syncCatalogueFilters({
      q: search.value.trim(), kind: format, origin: type, page: pagination && page > 1 ? page : '',
      ...(creator && { creator: author }),
      ...(sort && { sort: order === 'newest' ? '' : order }),
    }, { hash });
    renderPagination(pageCount);
  }

  function focusResults() {
    heading?.focus({ preventScroll: true });
    (heading || catalogue).scrollIntoView({ block: 'start' });
  }

  restoreFilters();
  filterCatalogue({ sync: false });
  form.hidden = false;
  status.hidden = false;
  if (pagination && new URLSearchParams(location.search).has('page')) {
    syncCatalogueFilters({ page: page > 1 ? page : '' });
    if (page > 1 && (!location.hash || location.hash === `#${catalogue.id}`)
      && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') focusResults();
  }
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
  pagination?.addEventListener('click', event => {
    const link = event.target.closest('a[data-archive-page]');
    if (!link || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = Number(link.dataset.archivePage);
    if (target !== page) {
      try {
        history.pushState(null, '', link.href);
      } catch (error) {
        if (error.name !== 'SecurityError') throw error;
        return;
      }
      page = target;
      filterCatalogue({ sync: false });
    }
    event.preventDefault();
    focusResults();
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
