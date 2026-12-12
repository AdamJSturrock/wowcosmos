import { catalogueSearchText, syncCatalogueFilters } from './catalogue-filters.js';

const form = document.querySelector('[data-instance-filters]');
const count = document.querySelector('[data-instance-count]');
const empty = document.querySelector('[data-instance-empty]');
const query = form.elements.namedItem('q');
const kind = form.elements.namedItem('kind');
const era = form.elements.namedItem('era');
const searchableName = value => catalogueSearchText(value).replace(/['’]/g, '');
const cards = Array.from(document.querySelectorAll('[data-instance-card]'), element => ({
  element,
  name: searchableName(element.querySelector('[data-instance-name]').textContent),
  kind: element.dataset.kind,
  era: element.dataset.era,
}));

function updateDirectory(updateUrl = true) {
  const terms = searchableName(query.value).split(/\s+/).filter(Boolean);
  let matched = 0;
  for (const card of cards) {
    const show = (!kind.value || card.kind === kind.value) && (!era.value || card.era === era.value)
      && terms.every(term => card.name.includes(term));
    card.element.hidden = !show;
    if (show) matched++;
  }
  count.textContent = `${matched} ${matched === 1 ? 'instance' : 'instances'}`;
  empty.hidden = matched !== 0;
  if (updateUrl) syncCatalogueFilters({ q: query.value.trim(), kind: kind.value, era: era.value });
}

function restoreFilters() {
  const params = new URLSearchParams(location.search);
  query.value = params.get('q') ?? '';
  kind.value = params.get('kind') ?? '';
  era.value = params.get('era') ?? '';
  updateDirectory(false);
}

form.addEventListener('input', () => updateDirectory());
form.addEventListener('submit', event => {
  event.preventDefault();
  updateDirectory();
});
document.querySelector('[data-instance-clear]').addEventListener('click', () => {
  form.reset();
  updateDirectory();
  query.focus();
});
window.addEventListener('popstate', restoreFilters);
restoreFilters();
form.hidden = false;
