function searchText(text) {
  return text.toLowerCase().normalize('NFKD')
    .replace(/\p{Mark}/gu, '')
    .replace(/['’]/g, '')
    .replace(/\+/g, ' plus ')
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim();
}

const controls = document.querySelector('[data-guide-search]');
if (controls) {
  const query = controls.querySelector('#guide-query');
  const filter = controls.querySelector('#guide-filter');
  const status = document.querySelector('[data-guide-status]');
  const empty = document.querySelector('[data-guide-empty]');
  const editionCards = document.querySelector('[data-guide-edition-cards]');
  const groups = [...document.querySelectorAll('[data-guide-edition]')].map(group => ({
    group,
    topics: [...group.querySelectorAll('[data-guide-topic]')].map(topic => ({
      topic,
      text: searchText(`${topic.textContent} ${topic.dataset.keywords}`),
    })),
  }));

  function update() {
    const terms = searchText(query.value).split(' ').filter(Boolean);
    const edition = filter?.value;
    const filtering = Boolean(terms.length || edition);
    let matches = 0;
    for (const { group, topics } of groups) {
      const editionMatches = !edition || group.dataset.guideEdition === edition;
      let groupMatches = 0;
      for (const { topic, text } of topics) {
        const visible = editionMatches && terms.every(term => text.includes(term));
        topic.hidden = !visible;
        if (visible) groupMatches++;
      }
      group.hidden = groupMatches === 0;
      matches += groupMatches;
    }
    if (editionCards) editionCards.hidden = filtering;
    empty.hidden = matches > 0;
    status.hidden = !filtering;
    status.textContent = matches === 1 ? '1 guide found' : `${matches} guides found`;
  }

  function writeFilters() {
    const url = new URL(location.href);
    for (const [key, value] of [['q', query.value.trim()], ['edition', filter?.value]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(history.state, '', url);
    update();
  }

  function readFilters() {
    const params = new URLSearchParams(location.search);
    query.value = params.get('q') ?? '';
    if (filter) {
      const edition = params.get('edition');
      filter.value = [...filter.options].some(option => option.value === edition) ? edition : '';
    }
    update();
  }

  query.addEventListener('input', writeFilters);
  filter?.addEventListener('change', writeFilters);
  window.addEventListener('popstate', readFilters);
  controls.addEventListener('submit', event => {
    event.preventDefault();
    writeFilters();
    document.querySelector('#guide-topics').focus();
  });
  empty.querySelector('[data-guide-reset]').addEventListener('click', () => {
    query.value = '';
    if (filter) filter.value = '';
    writeFilters();
    query.focus();
  });
  document.querySelector('[data-guide-browse]')?.setAttribute('hidden', '');
  controls.hidden = false;
  readFilters();
}

const outline = document.querySelector('[data-guide-outline]');
if (outline && matchMedia('(max-width: 760px)').matches && !location.hash) outline.open = false;

const checklist = document.querySelector('[data-guide-checklist]');
if (checklist) {
  const steps = [...checklist.querySelectorAll('[data-guide-step]')];
  const progress = checklist.querySelector('[data-guide-progress]');
  const reset = checklist.querySelector('[data-guide-reset-checklist]');
  const storageKey = `wowcosmos:guide:${location.pathname}`;
  const stepText = step => step.nextElementSibling.textContent;
  let stored = [];
  try {
    const value = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(value)) stored = value;
  } catch {}

  for (const step of steps) {
    step.hidden = false;
    step.checked = stored.includes(stepText(step));
  }

  function updateChecklist() {
    const completed = steps.filter(step => step.checked).map(stepText);
    progress.textContent = `${completed.length} of ${steps.length} complete`;
    reset.disabled = completed.length === 0;
    try {
      if (completed.length) localStorage.setItem(storageKey, JSON.stringify(completed));
      else localStorage.removeItem(storageKey);
    } catch {}
  }

  checklist.addEventListener('change', updateChecklist);
  reset.addEventListener('click', () => {
    for (const step of steps) step.checked = false;
    steps[0].focus();
    updateChecklist();
  });
  progress.hidden = false;
  reset.hidden = false;
  updateChecklist();
}
