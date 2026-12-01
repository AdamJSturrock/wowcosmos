import { STORE_REGIONS } from './library-paths.js';

const controls = document.querySelector('.merch-controls');
if (controls) {
  const search = controls.querySelector('#merch-search');
  const regionSelect = controls.querySelector('#merch-region');
  const status = controls.querySelector('#merch-status');
  const notice = document.querySelector('#merch-notice');
  const empty = document.querySelector('#merch-empty');
  const categoryButtons = [...controls.querySelectorAll('[data-merch-category]')];
  const brandButtons = [...controls.querySelectorAll('[data-merch-brand]')];
  const sections = [...document.querySelectorAll('[data-merch-section]')];
  const cards = [...document.querySelectorAll('[data-merch-card]')].map(node => ({
    node,
    category: node.dataset.category || '',
    brand: node.dataset.brand || '',
    search: (node.dataset.search || '').toLowerCase(),
    amazonQuery: node.dataset.amazonQuery || '',
    gearHandle: node.dataset.gearHandle || '',
    gearUs: node.dataset.gearUs === '1',
    gearEu: node.dataset.gearEu === '1',
    primaryLink: node.querySelector('[data-merch-primary-link]'),
    gearLink: node.querySelector('[data-gear-link]'),
    amazonLink: node.querySelector('[data-amazon-link]'),
  }));

  let activeCategory = 'all';
  let activeBrand = 'all';
  const STORAGE_KEY = 'wowcosmos-store-region';

  function detectInitialRegion() {
    const fallback = controls.dataset.defaultRegion || 'uk';
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && STORE_REGIONS[saved]) return saved;
    } catch { /* ignore storage errors */ }
    if (fallback === 'uk') {
      const lang = (navigator.language || '').toLowerCase();
      if (lang === 'en-us') return 'us';
      if (lang === 'en-ca' || lang === 'fr-ca') return 'ca';
    }
    return fallback;
  }

  function applyRegion(regionCode) {
    const region = STORE_REGIONS[regionCode] || STORE_REGIONS.uk;
    const wantsEu = region.gearHost === 'eu.gear.blizzard.com';

    for (const card of cards) {
      if (card.amazonLink && card.amazonQuery) {
        const amazonUrl = new URL(`https://${region.amazonHost}/s`);
        amazonUrl.searchParams.set('k', card.amazonQuery);
        card.amazonLink.href = amazonUrl.href;
        card.amazonLink.innerHTML = `Find on ${region.amazonName} <span aria-hidden="true">↗</span>`;
      }
      if (card.gearHandle) {
        const useEu = wantsEu ? card.gearEu : (!card.gearUs && card.gearEu);
        const host = useEu ? 'eu.gear.blizzard.com' : 'gear.blizzard.com';
        const label = useEu ? 'Blizzard Gear EU' : 'Blizzard Gear Store';
        const gearUrl = `https://${host}/products/${card.gearHandle}`;
        if (card.gearLink) {
          card.gearLink.href = gearUrl;
          card.gearLink.innerHTML = `${label} <span aria-hidden="true">↗</span>`;
        }
        if (card.primaryLink) card.primaryLink.href = gearUrl;
      }
    }

    if (notice) {
      notice.textContent = `Showing links for ${region.label}: ${region.gearName} and ${region.amazonName}. Check each retailer for live pricing and regional shipping.`;
    }
  }

  function render() {
    const terms = (search?.value || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    let visibleTotal = 0;

    for (const card of cards) {
      const okCat = activeCategory === 'all' || card.category === activeCategory;
      const okBrand = activeBrand === 'all' || card.brand === activeBrand;
      const okQuery = terms.every(term => card.search.includes(term));
      const show = okCat && okBrand && okQuery;
      card.node.hidden = !show;
      if (show) visibleTotal++;
    }

    for (const section of sections) {
      const hasVisible = [...section.querySelectorAll('[data-merch-card]')].some(el => !el.hidden);
      section.hidden = !hasVisible;
    }

    if (status) {
      status.textContent = `${visibleTotal} ${visibleTotal === 1 ? 'product' : 'products'}`;
    }
    if (empty) empty.hidden = visibleTotal > 0;

    for (const btn of categoryButtons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.merchCategory === activeCategory));
    }
    for (const btn of brandButtons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.merchBrand === activeBrand));
    }
  }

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

  for (const btn of categoryButtons) {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.merchCategory;
      render();
    });
  }
  for (const btn of brandButtons) {
    btn.addEventListener('click', () => {
      activeBrand = btn.dataset.merchBrand;
      render();
    });
  }
  search?.addEventListener('input', render);
  render();
}
