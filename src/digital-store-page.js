import { G2A_STORES, g2aAwinUrl, g2aCtaLabel } from './library-paths.js';

const controls = document.querySelector('.digital-controls');
if (controls) {
  const search = controls.querySelector('#digital-search');
  const g2aStoreSelect = controls.querySelector('#digital-g2a-store');
  const regionSelect = controls.querySelector('#digital-region');
  const status = controls.querySelector('#digital-status');
  const empty = document.querySelector('#digital-empty');
  const jumps = document.querySelector('.digital-hero nav');
  const jumpLinks = jumps?.querySelectorAll('a[href^="#"]') || [];
  const categoryButtons = [...controls.querySelectorAll('[data-digital-category]')];
  const sections = [...document.querySelectorAll('[data-digital-section]')];
  const pageLang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  const G2A_STORAGE_KEY = 'wowcosmos-g2a-store';

  const cards = [...document.querySelectorAll('[data-digital-card]')].map(node => ({
    node,
    category: node.dataset.category || '',
    regions: (node.dataset.region || '').toLowerCase().split(/[^a-z]+/),
    g2aQuery: node.dataset.g2aQuery || '',
    search: (node.dataset.search || '').toLowerCase(),
    g2aLinks: [...node.querySelectorAll('[data-g2a-link]')],
    g2aCta: node.querySelector('[data-g2a-cta]'),
  }));

  let activeCategory = 'all';

  function detectInitialG2aStore() {
    const fallback = controls.dataset.defaultG2aStore || 'uk';
    try {
      const saved = localStorage.getItem(G2A_STORAGE_KEY);
      if (saved && Object.hasOwn(G2A_STORES, saved)) return saved;
    } catch { /* ignore storage errors */ }
    if (fallback === 'uk') {
      const lang = (navigator.language || '').toLowerCase();
      if (lang.startsWith('pl')) return 'pl';
      if (lang.startsWith('de')) return 'de';
      if (lang.startsWith('es')) return 'es';
    }
    return G2A_STORES[fallback] ? fallback : 'uk';
  }

  function applyG2aStore(storeCode) {
    const code = G2A_STORES[storeCode] ? storeCode : 'uk';
    const ctaText = g2aCtaLabel(code, pageLang);
    for (const card of cards) {
      if (!card.g2aQuery) continue;
      const url = g2aAwinUrl(card.g2aQuery, code);
      for (const link of card.g2aLinks) {
        link.href = url;
      }
      if (card.g2aCta) {
        card.g2aCta.innerHTML = `${ctaText} <span aria-hidden="true">↗</span>`;
      }
    }
  }

  const regionAliases = {
    eu: ['eu', 'de', 'europe', 'global', 'worldwide'],
    us: ['us', 'americas', 'global', 'worldwide'],
  };

  function render() {
    const terms = (search?.value || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    const allowedRegions = regionAliases[regionSelect?.value];
    let visible = 0;
    const visibleShelves = new Set();

    for (const card of cards) {
      const okCat = activeCategory === 'all' || card.category === activeCategory;
      const okReg = !allowedRegions || allowedRegions.some(region => card.regions.includes(region));
      const okSearch = terms.every(term => card.search.includes(term));
      const show = okCat && okReg && okSearch;
      card.node.hidden = !show;
      if (show) {
        visible++;
        visibleShelves.add(card.category);
      }
    }

    for (const section of sections) section.hidden = !visibleShelves.has(section.id);
    if (jumps) {
      for (const link of jumpLinks) link.hidden = !visibleShelves.has(link.hash.slice(1));
      jumps.hidden = visible === 0;
    }

    if (status) {
      const labels = {
        de: ['digitales Produkt', 'digitale Produkte'], es: ['producto digital', 'productos digitales'],
        fr: ['produit numérique', 'produits numériques'], it: ['articolo digitale', 'articoli digitali'],
      }[pageLang] || ['digital item', 'digital items'];
      status.textContent = `${visible} ${labels[visible === 1 ? 0 : 1]}`;
    }
    if (empty) empty.hidden = visible > 0;

    for (const btn of categoryButtons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.digitalCategory === activeCategory));
    }
  }

  const initialStore = detectInitialG2aStore();
  if (g2aStoreSelect) {
    g2aStoreSelect.value = initialStore;
    g2aStoreSelect.addEventListener('change', () => {
      const selected = g2aStoreSelect.value;
      try { localStorage.setItem(G2A_STORAGE_KEY, selected); } catch { /* ignore storage errors */ }
      applyG2aStore(selected);
    });
  }
  applyG2aStore(initialStore);

  for (const btn of categoryButtons) {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.digitalCategory;
      render();
    });
  }
  regionSelect?.addEventListener('change', render);
  search?.addEventListener('input', render);
  render();
}
