const controls = document.querySelector('.digital-controls');
if (controls) {
  const search = controls.querySelector('#digital-search');
  const regionSelect = controls.querySelector('#digital-region');
  const status = controls.querySelector('#digital-status');
  const empty = document.querySelector('#digital-empty');
  const categoryButtons = [...controls.querySelectorAll('[data-digital-category]')];
  const sections = [...document.querySelectorAll('[data-digital-section]')];
  const cards = [...document.querySelectorAll('[data-digital-card]')].map(node => ({
    node,
    category: node.dataset.category || '',
    region: node.dataset.region || '',
    search: (node.dataset.search || '').toLowerCase(),
  }));

  let activeCategory = 'all';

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
      const isDe = document.documentElement.lang === 'de';
      status.textContent = isDe
        ? `${visible} ${visible === 1 ? 'digitales Produkt' : 'digitale Produkte'}`
        : `${visible} ${visible === 1 ? 'digital item' : 'digital items'}`;
    }
    if (empty) empty.hidden = visible > 0;

    for (const btn of categoryButtons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.digitalCategory === activeCategory));
    }
  }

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
