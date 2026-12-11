import { isSupportedLocale, loadLocale, localeFromPath, localeMeta, setLocale, t, tr } from './i18n.js';
import { syncCatalogueFilters } from './catalogue-filters.js';

const libraryUi = {
  fr: {
    Shelf: 'Étagère',
    'All shelves': 'Toutes les étagères',
    'Standalone books': 'Livres indépendants',
    'Author unlisted': 'Auteur non précisé',
    'Date unlisted': 'Date non précisée',
    'Other books': 'Autres livres',
  },
  es: {
    Shelf: 'Estante',
    'All shelves': 'Todos los estantes',
    'Standalone books': 'Libros independientes',
    'Author unlisted': 'Autor no indicado',
    'Date unlisted': 'Fecha no indicada',
    'Other books': 'Otros libros',
  },
  de: {
    Shelf: 'Regal',
    'All shelves': 'Alle Regale',
    'Standalone books': 'Einzelbände',
    'Author unlisted': 'Autor nicht angegeben',
    'Date unlisted': 'Datum nicht angegeben',
    'Other books': 'Weitere Bücher',
  },
  it: {
    Shelf: 'Scaffale',
    'All shelves': 'Tutti gli scaffali',
    'Standalone books': 'Libri autonomi',
    'Author unlisted': 'Autore non indicato',
    'Date unlisted': 'Data non indicata',
    'Other books': 'Altri libri',
  },
};

function uiLabel(text, locale) {
  if (!text || !locale || locale === 'en') return text;
  const translated = tr(text, locale);
  if (translated !== text) return translated;
  return libraryUi[locale]?.[text] || text;
}

function formatCount(key, fallback, vars, locale) {
  const result = locale && locale !== 'en' ? t(key, vars, locale) : key;
  const template = result !== key ? result : fallback;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) => (
    Object.hasOwn(vars, name) && vars[name] != null ? String(vars[name]) : match
  ));
}

const controls = globalThis.document?.querySelector('.library-controls');

const eras = [
  'Ancient Azeroth', 'War of the Ancients', 'Rise of the Horde', 'First War', 'Second War', 'After the Second War', 'Third War',
  'World of Warcraft', 'The Burning Crusade', 'Wrath of the Lich King', 'Cataclysm', 'Mists of Pandaria',
  'Warlords of Draenor', 'Legion', 'Battle for Azeroth', 'Shadowlands', 'Dragonflight', 'The War Within',
  'Midnight', 'The Last Titan', 'Warcraft film continuity', 'Tabletop setting',
];
const readLabels = value => value ? JSON.parse(value) : [];
const labelsOr = (labels, fallback) => labels.length ? labels : [fallback];

export function getShelves(books, group, locale = 'en') {
  const grouped = new Map();
  const other = uiLabel('Other books', locale);
  for (const book of books) {
    // Grouping must not filter out books without a documented topic.
    for (const name of new Set(labelsOr(book.facets[group], other))) {
      if (!grouped.has(name)) grouped.set(name, []);
      grouped.get(name).push(book);
    }
  }
  return grouped;
}

function setChoice(select, requested, fallback) {
  select.value = [...select.options].some(option => option.value === requested) ? requested : fallback;
}

if (controls) {
  const pathLocale = localeFromPath(location.pathname);
  const docLocale = document.documentElement.lang;
  const locale = pathLocale !== 'en' ? pathLocale : (isSupportedLocale(docLocale) ? docLocale : 'en');
  setLocale(locale);
  if (locale !== 'en') await loadLocale(locale, ['core', 'catalogue']);

  const bcp47 = localeMeta(locale).bcp47;
  const comparison = new Intl.Collator(bcp47, { numeric: true, sensitivity: 'base' });
  const alphabetically = comparison.compare;
  const eraOrder = new Map(eras.map((name, index) => [name, index]));
  const normalize = value => value.toLocaleLowerCase(bcp47).normalize('NFD').replace(/\p{M}/gu, '').replace(/[’']/g, '').replace(/(\d)[-\u2010-\u2015](?=[0-9x])/g, '$1');
  const dateUnlisted = 'Date unlisted';
  const standaloneLabel = 'Standalone books';
  const authorUnlisted = 'Author unlisted';
  const shelfLabel = value => uiLabel(value, locale);

  function readBook(tile, category, categoryLabel) {
    const { title, published, series, search, authors, collection, character, faction, era } = tile.dataset;
    const bookTitle = tr(title, locale);
    const facets = {
      category: [categoryLabel],
      series: [series && series !== 'undefined' ? series : standaloneLabel],
      author: labelsOr(readLabels(authors), authorUnlisted),
      collection: readLabels(collection),
      year: [published ? published.slice(0, 4) : dateUnlisted],
      character: readLabels(character),
      faction: readLabels(faction),
      era: readLabels(era),
    };
    return {
      tile, category, title: bookTitle, published, facets,
      searchable: normalize([search, bookTitle, ...Object.values(facets).flat().flatMap(value => [value, shelfLabel(value)])].join(' ')),
    };
  }

  function sortByDate(a, b, newestFirst) {
    if (!a.published || !b.published) return Number(Boolean(b.published)) - Number(Boolean(a.published));
    return (newestFirst ? -1 : 1) * a.published.localeCompare(b.published);
  }

  function booksByOrder(order) {
    return (a, b) => (order !== 'title' && sortByDate(a, b, order === 'newest')) || alphabetically(a.title, b.title);
  }

  function shelfOrder(group, order, categoryOrder) {
    if (group === 'category') return (a, b) => categoryOrder.indexOf(a) - categoryOrder.indexOf(b);
    if (group === 'era') return (a, b) => (eraOrder.get(a) ?? eras.length) - (eraOrder.get(b) ?? eras.length) || alphabetically(a, b);
    if (group === 'year') {
      return (a, b) => (a === dateUnlisted) - (b === dateUnlisted) ||
        (order === 'oldest' ? 1 : -1) * alphabetically(a, b);
    }
    return (a, b) => alphabetically(shelfLabel(a), shelfLabel(b));
  }

  function renderShelves(destination, groups) {
    const used = new Set();
    const fragment = document.createDocumentFragment();
    groups.forEach(([name, books], index) => {
      const shelf = document.createElement('section');
      const heading = document.createElement('h2');
      const list = document.createElement('ul');
      shelf.className = 'library-shelf';
      heading.id = `shelf-${index}`;
      heading.textContent = shelfLabel(name);
      shelf.setAttribute('aria-labelledby', heading.id);
      shelf.dataset.category = books[0].category;
      list.append(...books.map(({ tile }) => {
        if (used.has(tile)) return tile.cloneNode(true);
        used.add(tile);
        return tile;
      }));
      shelf.append(heading, list);
      fragment.append(shelf);
    });
    destination.replaceChildren(fragment);
  }

  const search = controls.querySelector('#library-search');
  const group = controls.querySelector('#library-group');
  const sort = controls.querySelector('#library-sort');
  const filters = [...controls.querySelectorAll('[data-filter]')];
  const status = controls.querySelector('[role="status"]');
  const shelves = document.querySelector('.library-shelves');
  const initialShelves = [...shelves.querySelectorAll('.library-shelf')];
  const categoryOrder = initialShelves.map(shelf => shelf.querySelector('h2').textContent);
  const books = initialShelves.flatMap((shelf, i) => [...shelf.querySelectorAll('[data-book]')]
    .map(tile => readBook(tile, shelf.dataset.category, categoryOrder[i])));
  const empty = document.querySelector('.library-empty');

  const shelfControl = document.createElement('label');
  const shelfChoice = document.createElement('select');
  shelfControl.className = 'library-select';
  shelfControl.append(uiLabel('Shelf', locale), shelfChoice);
  controls.querySelector('.library-selects').append(shelfControl);

  let category = 'all';
  let selectedShelf = '';
  let lastShelfGroup;
  let lastShelfOptions = [];

  function syncUrl() {
    syncCatalogueFilters({
      q: search.value.trim(),
      category: category === 'all' ? '' : category,
      group: group.value === 'category' ? '' : group.value,
      sort: sort.value === 'title' ? '' : sort.value,
      shelf: selectedShelf,
    });
  }

  function refreshShelfChoice(names) {
    const unchanged = group.value === lastShelfGroup && names.length === lastShelfOptions.length &&
      names.every((name, i) => name === lastShelfOptions[i]);
    if (!unchanged) {
      shelfChoice.replaceChildren(new Option(uiLabel('All shelves', locale), ''), ...names.map(name => new Option(shelfLabel(name), name)));
      lastShelfGroup = group.value;
      lastShelfOptions = names;
    }
    shelfControl.hidden = group.value === 'category' || names.length < 2;
    // Older links stored the translated label instead of the shared shelf key.
    const oldKey = names.find(name => shelfLabel(name) === selectedShelf);
    setChoice(shelfChoice, names.includes(selectedShelf) ? selectedShelf : oldKey, '');
    selectedShelf = shelfChoice.value;
  }

  function update() {
    const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    const candidates = books.filter(book => (category === 'all' || book.category === category));
    const grouped = getShelves(candidates, group.value);
    const names = [...grouped.keys()].sort(shelfOrder(group.value, sort.value, categoryOrder));
    refreshShelfChoice(names);

    const matching = new Set();
    const sortBooks = booksByOrder(sort.value);
    const groups = names.filter(name => !selectedShelf || name === selectedShelf).flatMap(name => {
      const groupBooks = grouped.get(name).filter(book => terms.every(term => book.searchable.includes(term))).sort(sortBooks);
      for (const book of groupBooks) matching.add(book);
      return groupBooks.length ? [[name, groupBooks]] : [];
    });
    renderShelves(shelves, groups);
    status.textContent = locale === 'en'
      ? `${matching.size} ${matching.size === 1 ? 'book' : 'books'}`
      : (matching.size === books.length
        ? formatCount('library.countAll', '{total} books', { total: books.length }, locale)
        : formatCount('library.count', 'Showing {shown} of {total} books', { shown: matching.size, total: books.length }, locale));
    empty.hidden = matching.size !== 0;

    for (const filter of filters) filter.setAttribute('aria-pressed', String(filter.dataset.filter === category));
  }

  function readUrl() {
    const params = new URLSearchParams(location.search);
    const requestedCategory = params.get('category');
    search.value = params.get('q') || '';
    category = filters.some(button => button.dataset.filter === requestedCategory) ? requestedCategory : 'all';
    setChoice(group, params.get('group'), 'category');
    setChoice(sort, params.get('sort'), 'title');
    selectedShelf = group.value === 'category' ? '' : params.get('shelf') || '';
    update();
  }

  function applyFilters() {
    update();
    syncUrl();
  }

  for (const button of filters) button.addEventListener('click', () => {
    category = button.dataset.filter;
    applyFilters();
  });
  group.addEventListener('change', () => {
    selectedShelf = '';
    applyFilters();
  });
  sort.addEventListener('change', applyFilters);
  search.addEventListener('input', applyFilters);
  shelfChoice.addEventListener('change', () => {
    selectedShelf = shelfChoice.value;
    applyFilters();
  });
  window.addEventListener('popstate', readUrl);
  controls.hidden = false;
  readUrl();
}
