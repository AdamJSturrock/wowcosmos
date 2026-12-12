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
  const edition = controls.querySelector('#guide-filter');
  const category = controls.querySelector('#guide-category');
  const selects = [edition, category].filter(Boolean);
  const status = document.querySelector('[data-guide-status]');
  const empty = document.querySelector('[data-guide-empty]');
  const groups = [...document.querySelectorAll('[data-guide-edition]')].map(group => ({
    group,
    list: group.querySelector('.guide-topic-list'),
    topics: [...group.querySelectorAll('[data-guide-topic]')].map(topic => ({
      topic,
      title: searchText(topic.querySelector('h4').textContent),
      text: searchText(`${topic.textContent} ${topic.dataset.keywords} ${group.querySelector('h3').textContent}`),
    })),
  }));
  const optionLabels = new Map(selects.flatMap(select => [...select.options].map(option => [option, option.textContent])));

  function update() {
    const terms = searchText(query.value).split(' ').filter(Boolean);
    const filtering = Boolean(terms.length || edition?.value || category.value);
    const editionCounts = new Map();
    const categoryCounts = new Map();
    let matches = 0;
    for (const { group, topics, list } of groups) {
      const editionId = group.dataset.guideEdition;
      const editionMatches = !edition?.value || editionId === edition.value;
      let groupMatches = 0;
      for (const { topic, text } of topics) {
        const categoryId = topic.dataset.category;
        const categoryMatches = !category.value || categoryId === category.value;
        const queryMatches = terms.every(term => text.includes(term));
        if (queryMatches && categoryMatches) editionCounts.set(editionId, (editionCounts.get(editionId) ?? 0) + 1);
        if (queryMatches && editionMatches) categoryCounts.set(categoryId, (categoryCounts.get(categoryId) ?? 0) + 1);
        const visible = queryMatches && editionMatches && categoryMatches;
        topic.hidden = !visible;
        if (visible) groupMatches++;
      }
      if (groupMatches) {
        const rank = ({ title }) => terms.filter(term => title.includes(term)).length;
        const ordered = terms.length ? topics.toSorted((left, right) => rank(right) - rank(left)) : topics;
        ordered.forEach(({ topic }, index) => {
          if (list.children[index] !== topic) list.insertBefore(topic, list.children[index]);
        });
      }
      group.hidden = !groupMatches;
      matches += groupMatches;
    }
    for (const select of selects) {
      const counts = select === edition ? editionCounts : categoryCounts;
      for (const option of select.options) {
        if (!option.value) continue;
        const count = counts.get(option.value) ?? 0;
        option.disabled = count === 0 && option.value !== select.value;
        option.textContent = filtering ? `${optionLabels.get(option)} (${count})` : optionLabels.get(option);
      }
    }
    empty.hidden = matches > 0;
    status.hidden = !filtering;
    status.textContent = matches === 1 ? '1 guide found' : `${matches} guides found`;
  }

  function writeFilters() {
    const url = new URL(location.href);
    for (const input of [query, ...selects]) {
      const value = input.value.trim();
      if (value) url.searchParams.set(input.name, value);
      else url.searchParams.delete(input.name);
    }
    history.replaceState(history.state, '', url);
    update();
  }

  function readFilters() {
    const params = new URLSearchParams(location.search);
    query.value = (params.get(query.name) ?? '').slice(0, query.maxLength);
    for (const select of selects) {
      const value = params.get(select.name);
      select.value = [...select.options].some(option => option.value === value) ? value : '';
    }
    update();
  }

  query.addEventListener('input', writeFilters);
  for (const select of selects) select.addEventListener('change', writeFilters);
  window.addEventListener('popstate', readFilters);
  controls.addEventListener('submit', event => {
    event.preventDefault();
    writeFilters();
    const firstResult = document.querySelector('[data-guide-edition]:not([hidden]) [data-guide-topic]:not([hidden]) a');
    (firstResult ?? empty.querySelector('button')).focus();
  });
  empty.querySelector('[data-guide-reset]').addEventListener('click', () => {
    query.value = '';
    for (const select of selects) select.value = '';
    writeFilters();
    query.focus();
  });
  controls.hidden = false;
  readFilters();
  if (location.search && !location.hash && (query.value || selects.some(select => select.value))) {
    document.getElementById('topics').scrollIntoView();
  }
}

const outline = document.querySelector('[data-guide-outline]');
if (outline) {
  const mobile = matchMedia('(max-width: 760px)');
  outline.open = !mobile.matches;
  const headings = [...outline.querySelectorAll('a')].map(link => ({
    link, target: document.getElementById(link.hash.slice(1)),
  })).filter(({ target }) => target);
  let current;
  let frame;
  function updateOutline() {
    frame = undefined;
    const position = Math.min(168, innerHeight * 0.28);
    const active = headings.findLast(({ target }) => target.getBoundingClientRect().top <= position)?.link;
    if (active === current) return;
    current?.removeAttribute('aria-current');
    active?.setAttribute('aria-current', 'location');
    current = active;
  }
  function scheduleOutline() {
    frame ??= requestAnimationFrame(updateOutline);
  }
  for (const { link, target } of headings) {
    link.addEventListener('click', () => {
      if (mobile.matches) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        outline.open = false;
      }
    });
  }
  mobile.addEventListener('change', () => { outline.open = !mobile.matches; });
  window.addEventListener('scroll', scheduleOutline, { passive: true });
  window.addEventListener('hashchange', scheduleOutline);
  updateOutline();
}

const tables = [...document.querySelectorAll('[data-guide-table]')];
if (tables.length) {
  const resize = new ResizeObserver(entries => {
    for (const { target } of entries) {
      if (target.scrollWidth > target.clientWidth) {
        target.tabIndex = 0;
        target.setAttribute('role', 'region');
        target.dataset.guideOverflow = 'true';
      } else {
        target.removeAttribute('tabindex');
        target.removeAttribute('role');
        delete target.dataset.guideOverflow;
      }
    }
  });
  for (const table of tables) resize.observe(table);
}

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
