import { g2aAwinUrl, g2aCtaLabel, g2aStoreForRegion, STORE_REGIONS } from './library-paths.js';
import { syncCatalogueFilters } from './catalogue-filters.js';

const catalog = document.querySelector('#store-catalog');
if (catalog) {
  const pageLang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  const isDe = pageLang === 'de';
  const STORAGE_KEY = 'wowcosmos-store-region';

  const disclosure = catalog.querySelector('.store-sidebar-disclosure');
  const searchInput = catalog.querySelector('#store-search');
  const deptRadios = [...catalog.querySelectorAll('input[name="store-dept"]')];
  const deptTabs = [...catalog.querySelectorAll('[data-dept-tab]')];
  const quickPickBtns = [...catalog.querySelectorAll('[data-quick-pick]')];
  const retailerChecks = [...catalog.querySelectorAll('input[name="store-retailer"]')];
  const subcatChecks = [...catalog.querySelectorAll('input[name="store-subcat"]')];
  const subcatGroups = [...catalog.querySelectorAll('[data-subcat-dept]')];
  const regionSelect = catalog.querySelector('#store-region');
  const sortSelect = catalog.querySelector('#store-sort');
  const statusEl = catalog.querySelector('#store-status');
  const countBadge = catalog.querySelector('[data-store-count-badge]');
  const chipsEl = catalog.querySelector('#store-active-chips');
  const grid = catalog.querySelector('#store-grid');
  const emptyEl = catalog.querySelector('#store-empty');
  const resetBtn = catalog.querySelector('#store-reset');
  const emptyResetBtn = catalog.querySelector('#store-empty-reset');

  const cards = [...catalog.querySelectorAll('[data-store-card]')].map(node => ({
    node,
    featuredIndex: Number(node.dataset.featuredIndex || 0),
    department: node.dataset.department || '',
    subcat: node.dataset.subcat || '',
    retailers: (node.dataset.retailers || '').split(/\s+/).filter(Boolean),
    collections: (node.dataset.collections || '').split(/\s+/).filter(Boolean),
    region: (node.dataset.region || '').toLowerCase(),
    title: node.dataset.title || '',
    published: node.dataset.published || '',
    search: (node.dataset.search || '').toLowerCase(),
    gearHandle: node.dataset.gearHandle || '',
    gearUs: node.dataset.gearUs === '1',
    gearEu: node.dataset.gearEu === '1',
    primaryLinks: [...node.querySelectorAll('[data-merch-primary-link]')],
    gearLink: node.querySelector('[data-gear-link]'),
    g2aQuery: node.dataset.g2aQuery || '',
    g2aLinks: [...node.querySelectorAll('[data-g2a-link]')],
    g2aCta: node.querySelector('[data-g2a-cta]'),
  }));

  const state = {
    dept: 'all',
    collection: 'all',
    query: '',
    retailers: new Set(),
    subcats: new Set(),
    sort: 'featured',
  };

  // The desktop layout hides the disclosure button, so the filters must be open.
  if (disclosure) {
    const narrow = window.matchMedia('(max-width: 960px)');
    let mobileOpen = false;
    disclosure.open = !narrow.matches;
    narrow.addEventListener('change', () => {
      if (!narrow.matches) mobileOpen = disclosure.open;
      disclosure.open = !narrow.matches || mobileOpen;
    });
  }

  function detectInitialRegion() {
    const fallback = catalog.dataset.defaultRegion || 'uk';
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && STORE_REGIONS[saved]) return saved;
    } catch { /* ignore storage errors */ }
    if (fallback === 'uk') {
      const lang = (navigator.language || '').toLowerCase();
      if (lang === 'en-us') return 'us';
      if (lang === 'en-ca' || lang === 'fr-ca') return 'ca';
      if (lang.startsWith('pl')) return 'pl';
    }
    return fallback;
  }

  function applyRegion(regionCode) {
    const region = STORE_REGIONS[regionCode] || STORE_REGIONS.uk;
    const wantsEu = region.gearHost === 'eu.gear.blizzard.com';
    const g2aStore = g2aStoreForRegion(region.code);
    const g2aLabel = g2aCtaLabel(g2aStore, pageLang);

    for (const card of cards) {
      if (card.gearHandle) {
        const useEu = wantsEu ? card.gearEu : (!card.gearUs && card.gearEu);
        const host = useEu ? 'eu.gear.blizzard.com' : 'gear.blizzard.com';
        const label = useEu ? 'Blizzard Gear EU' : 'Blizzard Gear Store';
        const gearUrl = `https://${host}/products/${card.gearHandle}`;
        if (card.gearLink) {
          card.gearLink.href = gearUrl;
          card.gearLink.innerHTML = `${label} <span aria-hidden="true">↗</span>`;
        }
        for (const link of card.primaryLinks) {
          link.href = gearUrl;
        }
      }
      if (card.g2aQuery) {
        const g2aUrl = g2aAwinUrl(card.g2aQuery, g2aStore);
        for (const link of card.g2aLinks) {
          link.href = g2aUrl;
        }
        if (card.g2aCta) {
          card.g2aCta.innerHTML = `${g2aLabel} <span aria-hidden="true">↗</span>`;
        }
      }
    }
  }

  function syncSubcatGroupVisibility() {
    for (const group of subcatGroups) {
      const groupDept = group.dataset.subcatDept;
      group.hidden = state.dept !== 'all' && groupDept !== state.dept;
    }
  }

  function syncControlsFromState() {
    for (const radio of deptRadios) {
      radio.checked = radio.value === state.dept;
    }
    for (const tab of deptTabs) {
      tab.setAttribute('aria-pressed', String(tab.dataset.deptTab === state.dept));
    }
    for (const btn of quickPickBtns) {
      btn.setAttribute('aria-pressed', String(btn.dataset.quickPick === state.collection));
    }
    for (const check of retailerChecks) {
      check.checked = state.retailers.has(check.value);
    }
    for (const check of subcatChecks) {
      check.checked = state.subcats.has(check.value);
    }
    if (searchInput && searchInput.value !== state.query) {
      searchInput.value = state.query;
    }
    if (sortSelect && sortSelect.value !== state.sort) {
      sortSelect.value = state.sort;
    }
    syncSubcatGroupVisibility();
  }

  function renderActiveChips() {
    if (!chipsEl) return;
    const chips = [];

    if (state.dept !== 'all') {
      const labels = {
        library: isDe ? 'Bücher & Bibliothek' : 'Books & Library',
        merchandise: 'Merchandise',
        digital: isDe ? 'Digital Keys' : 'Digital Keys',
      };
      chips.push({ type: 'dept', value: state.dept, label: labels[state.dept] || state.dept });
    }
    if (state.collection !== 'all') {
      const activeBtn = quickPickBtns.find(b => b.dataset.quickPick === state.collection);
      chips.push({ type: 'collection', value: state.collection, label: activeBtn?.textContent?.trim() || state.collection });
    }
    if (state.query.trim()) {
      chips.push({ type: 'query', value: state.query, label: `"${state.query.trim()}"` });
    }
    for (const r of state.retailers) {
      const check = retailerChecks.find(c => c.value === r);
      const label = check?.closest('label')?.querySelector('span')?.textContent || r;
      chips.push({ type: 'retailer', value: r, label });
    }
    for (const s of state.subcats) {
      const check = subcatChecks.find(c => c.value === s);
      const label = check?.closest('label')?.querySelector('span')?.textContent || s;
      chips.push({ type: 'subcat', value: s, label });
    }

    const hasFilters = chips.length > 0;
    if (resetBtn) resetBtn.hidden = !hasFilters;
    chipsEl.hidden = !hasFilters;
    chipsEl.innerHTML = '';

    for (const chip of chips) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'store-chip';
      btn.textContent = `${chip.label} ×`;
      btn.setAttribute('aria-label', `${isDe ? 'Filter entfernen:' : 'Remove filter:'} ${chip.label}`);
      btn.addEventListener('click', () => {
        if (chip.type === 'dept') state.dept = 'all';
        else if (chip.type === 'collection') state.collection = 'all';
        else if (chip.type === 'query') state.query = '';
        else if (chip.type === 'retailer') state.retailers.delete(chip.value);
        else if (chip.type === 'subcat') state.subcats.delete(chip.value);
        syncControlsFromState();
        render();
      });
      chipsEl.append(btn);
    }
  }

  const deptOrder = { library: 0, merchandise: 1, digital: 2 };

  function sortCards() {
    if (!grid) return;
    const sorted = [...cards].sort((a, b) => {
      if (state.sort === 'title-asc') return a.title.localeCompare(b.title);
      if (state.sort === 'title-desc') return b.title.localeCompare(a.title);
      if (state.sort === 'newest') return b.published.localeCompare(a.published) || a.title.localeCompare(b.title);
      if (state.sort === 'department') return (deptOrder[a.department] - deptOrder[b.department]) || a.title.localeCompare(b.title);
      return a.featuredIndex - b.featuredIndex;
    });
    const frag = document.createDocumentFragment();
    for (const card of sorted) frag.append(card.node);
    grid.append(frag);
  }

  function syncUrl() {
    syncCatalogueFilters({
      dept: state.dept === 'all' ? '' : state.dept,
      collection: state.collection === 'all' ? '' : state.collection,
      q: state.query.trim(),
      retailer: [...state.retailers].join(','),
      subcat: [...state.subcats].join(','),
      sort: state.sort === 'featured' ? '' : state.sort,
    });
  }

  function render({ sync = true } = {}) {
    const terms = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let visible = 0;

    for (const card of cards) {
      const okDept = state.dept === 'all' || card.department === state.dept;
      const okCollection = state.collection === 'all' || card.collections.includes(state.collection);
      const okRetailer = state.retailers.size === 0 || card.retailers.some(r => state.retailers.has(r));
      const okSubcat = state.subcats.size === 0 || state.subcats.has(card.subcat);
      const okQuery = terms.every(term => card.search.includes(term));
      const show = okDept && okCollection && okRetailer && okSubcat && okQuery;
      card.node.hidden = !show;
      if (show) visible++;
    }

    if (statusEl) {
      statusEl.textContent = isDe
        ? `${visible} von ${cards.length} Artikeln`
        : `Showing ${visible} of ${cards.length} items`;
    }
    if (countBadge) {
      countBadge.textContent = String(visible);
    }
    if (emptyEl) {
      emptyEl.hidden = visible > 0;
    }
    renderActiveChips();
    if (sync) syncUrl();
  }

  function resetAll() {
    state.dept = 'all';
    state.collection = 'all';
    state.query = '';
    state.retailers.clear();
    state.subcats.clear();
    syncControlsFromState();
    render();
  }

  function setDepartment(dept) {
    state.dept = dept;
    if (dept === 'all') return;
    for (const check of subcatChecks) {
      const group = check.closest('[data-subcat-dept]')?.dataset.subcatDept;
      if (group && group !== dept) state.subcats.delete(check.value);
    }
  }

  function readUrl() {
    const params = new URLSearchParams(location.search);
    const checkedValues = (name, checks) => new Set((params.get(name) || '').split(',')
      .filter(value => checks.some(check => check.value === value)));
    state.retailers = checkedValues('retailer', retailerChecks);
    state.subcats = checkedValues('subcat', subcatChecks);
    setDepartment(deptRadios.find(radio => radio.value === params.get('dept'))?.value || 'all');
    state.collection = quickPickBtns.find(btn => btn.dataset.quickPick === params.get('collection'))?.dataset.quickPick || 'all';
    state.query = params.get('q') || '';
    const sort = Array.from(sortSelect?.options || []).find(option => option.value === params.get('sort'))?.value || 'featured';
    if (state.sort !== sort) {
      state.sort = sort;
      sortCards();
    }
    syncControlsFromState();
    render({ sync: false });
  }

  // Bind events
  for (const radio of deptRadios) {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      setDepartment(radio.value);
      syncControlsFromState();
      render();
    });
  }

  for (const tab of deptTabs) {
    tab.addEventListener('click', () => {
      setDepartment(tab.dataset.deptTab || 'all');
      syncControlsFromState();
      render();
    });
  }

  for (const btn of quickPickBtns) {
    btn.addEventListener('click', () => {
      const next = btn.dataset.quickPick || 'all';
      state.collection = state.collection === next && next !== 'all' ? 'all' : next;
      syncControlsFromState();
      render();
    });
  }

  for (const check of retailerChecks) {
    check.addEventListener('change', () => {
      if (check.checked) state.retailers.add(check.value);
      else state.retailers.delete(check.value);
      render();
    });
  }

  for (const check of subcatChecks) {
    check.addEventListener('change', () => {
      if (check.checked) state.subcats.add(check.value);
      else state.subcats.delete(check.value);
      render();
    });
  }

  searchInput?.addEventListener('input', () => {
    state.query = searchInput.value;
    render();
  });

  sortSelect?.addEventListener('change', () => {
    state.sort = sortSelect.value;
    sortCards();
    syncUrl();
  });

  if (regionSelect) {
    const initial = detectInitialRegion();
    regionSelect.value = initial;
    applyRegion(initial);
    regionSelect.addEventListener('change', () => {
      const next = regionSelect.value;
      try { localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
      applyRegion(next);
    });
  }

  resetBtn?.addEventListener('click', resetAll);
  emptyResetBtn?.addEventListener('click', resetAll);

  window.addEventListener('popstate', readUrl);
  readUrl();
}
