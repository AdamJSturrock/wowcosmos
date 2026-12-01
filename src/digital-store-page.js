import { G2A_STORES, g2aAwinUrl, g2aCtaLabel } from './library-paths.js';

const controls = document.querySelector('.digital-controls');
if (controls) {
  const search = controls.querySelector('#digital-search');
  const g2aStoreSelect = controls.querySelector('#digital-g2a-store');
  const regionSelect = controls.querySelector('#digital-region');
  const status = controls.querySelector('#digital-status');
  const empty = document.querySelector('#digital-empty');
  const categoryButtons = [...controls.querySelectorAll('[data-digital-category]')];
  const sections = [...document.querySelectorAll('[data-digital-section]')];
  const pageLang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  const G2A_STORAGE_KEY = 'wowcosmos-g2a-store';

  const cards = [...document.querySelectorAll('[data-digital-card]')].map(node => ({
    node,
    category: node.dataset.category || '',
    region: node.dataset.region || '',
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
      if (saved && G2A_STORES[saved]) return saved;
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

  function matchesRegion(cardRegion, selected) {
    if (selected === 'all') return true;
    if (selected === 'eu') return cardRegion.includes('eu') || cardRegion.includes('global') || cardRegion.includes('de');
    if (selected === 'us') return cardRegion.includes('us') || cardRegion.includes('global') || cardRegion.includes('americas');
    return true;
  }

  function render() {
    const terms = (search?.value || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    const region = regionSelect?.value || 'all';
    let visible = 0;

    for (const card of cards) {
      const okCat = activeCategory === 'all' || card.category === activeCategory;
      const okReg = matchesRegion(card.region, region);
      const okSearch = terms.every(term => card.search.includes(term));
      const show = okCat && okReg && okSearch;
      card.node.hidden = !show;
      if (show) visible++;
    }

    for (const section of sections) {
      const hasVisible = [...section.querySelectorAll('[data-digital-card]')].some(el => !el.hidden);
      section.hidden = !hasVisible;
    }

    if (status) {
      if (pageLang === 'de') {
        status.textContent = `${visible} ${visible === 1 ? 'digitales Produkt' : 'digitale Produkte'}`;
      } else if (pageLang === 'es') {
        status.textContent = `${visible} ${visible === 1 ? 'producto digital' : 'productos digitales'}`;
      } else {
        status.textContent = `${visible} ${visible === 1 ? 'digital item' : 'digital items'}`;
      }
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
