const filters = document.querySelector('.items-filters');
const cards = [...document.querySelectorAll('[data-items-grid] [data-item-category]')];
const status = document.querySelector('[data-items-status]');
const buttons = [...filters.querySelectorAll('button')];

filters.addEventListener('click', event => {
  const button = event.target.closest('button[data-item-filter]');
  if (!button) return;

  const category = button.dataset.itemFilter;
  let visible = 0;
  for (const card of cards) {
    card.hidden = category !== 'all' && card.dataset.itemCategory !== category;
    if (!card.hidden) visible++;
  }
  for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
  status.textContent = `${visible} ${visible === 1 ? 'guide' : 'guides'} shown`;
});

filters.hidden = false;
