const directory = document.querySelector('[data-wa-directory]');

if (directory) {
  const form = directory.querySelector('[data-wa-search-panel]');
  const input = directory.querySelector('[data-wa-query]');
  const clearButton = directory.querySelector('[data-wa-clear]');
  const clearResults = directory.querySelector('[data-wa-clear-results]');
  const sorter = directory.querySelector('[data-wa-sort]');
  const results = directory.querySelector('[data-wa-results]');
  const count = directory.querySelector('[data-wa-count]');
  const empty = directory.querySelector('[data-wa-empty]');
  const categoryLinks = [...directory.querySelectorAll('[data-wa-category]')];
  const records = [...results.querySelectorAll('[data-wa-record]')].map(element => ({
    element,
    search: normalize(element.dataset.waSearch),
    id: element.dataset.waId,
    points: Number(element.dataset.waPoints),
  }));
  let currentSort = 'name';

  function normalize(value) {
    return value.toLocaleLowerCase('en').normalize('NFD')
      .replace(/[\p{M}\p{Pd}’‘']/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }

  function syncFromUrl() {
    const url = new URL(window.location.href);
    input.value = (url.searchParams.get('q') || '').slice(0, input.maxLength);
    sorter.value = url.searchParams.get('sort') === 'points' ? 'points' : 'name';
    update();
  }

  function update({ writeUrl = false } = {}) {
    const query = input.value.trim();
    const normalized = normalize(query);
    const terms = normalized.split(/\s+/).filter(Boolean);
    const exactId = /^\d+$/.test(normalized) && records.some(record => record.id === normalized);
    const sort = sorter.value;
    if (sort !== currentSort) {
      const ordered = sort === 'points' ? records.toSorted((a, b) => b.points - a.points) : records;
      results.append(...ordered.map(record => record.element));
      currentSort = sort;
    }

    let visible = 0;
    for (const record of records) {
      const matches = exactId ? record.id === normalized : terms.every(term => record.search.includes(term));
      record.element.hidden = !matches;
      visible += Number(matches);
    }
    const summary = `${visible} ${visible === 1 ? 'achievement' : 'achievements'}`;
    if (count.textContent !== summary) count.textContent = summary;
    clearButton.hidden = !query;
    results.hidden = !visible;
    empty.hidden = Boolean(visible);

    for (const link of categoryLinks) {
      const url = new URL(link.href);
      setSearchParams(url, query, sort);
      link.href = url.href;
    }
    if (writeUrl) {
      const url = new URL(window.location.href);
      setSearchParams(url, query, sort);
      if (window.location.href !== url.href) window.history.replaceState(window.history.state, '', url);
    }
  }

  function setSearchParams(url, query, sort) {
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    if (sort === 'points') url.searchParams.set('sort', sort);
    else url.searchParams.delete('sort');
  }

  function clearSearch() {
    input.value = '';
    update({ writeUrl: true });
    input.focus();
  }

  form.hidden = false;
  directory.querySelector('[data-wa-sort-panel]').hidden = false;
  syncFromUrl();
  form.addEventListener('submit', event => {
    event.preventDefault();
    update({ writeUrl: true });
  });
  input.addEventListener('input', () => update({ writeUrl: true }));
  sorter.addEventListener('change', () => update({ writeUrl: true }));
  clearButton.addEventListener('click', clearSearch);
  clearResults.addEventListener('click', clearSearch);
  window.addEventListener('pageshow', event => {
    if (event.persisted) syncFromUrl();
  });
}

const checklist = document.querySelector('[data-wa-checklist]');
if (checklist) {
  const objectives = [...checklist.querySelectorAll('[data-wa-objective]')];
  const progress = checklist.querySelector('[data-wa-progress]');
  const status = checklist.querySelector('[data-wa-progress-status]');
  const reset = checklist.querySelector('[data-wa-reset-progress]');
  const storageKey = `wowcosmos:achievement:retail:${checklist.dataset.waChecklist}`;
  let sessionOnly = false;

  function updateProgress() {
    const completed = objectives.filter(objective => objective.checked).length;
    status.textContent = `${completed} of ${objectives.length} complete${sessionOnly ? ' for this visit' : ' on this device'}`;
    reset.hidden = completed === 0;
  }

  function loadProgress() {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || '[]');
      const completed = new Set(Array.isArray(value) ? value : []);
      for (const objective of objectives) objective.checked = completed.has(objective.dataset.waObjective);
    } catch {
      sessionOnly = true;
    }
    updateProgress();
  }

  function saveProgress() {
    try {
      const completed = objectives.filter(objective => objective.checked).map(objective => objective.dataset.waObjective);
      if (completed.length) localStorage.setItem(storageKey, JSON.stringify(completed));
      else localStorage.removeItem(storageKey);
      sessionOnly = false;
    } catch {
      sessionOnly = true;
    }
    updateProgress();
  }

  for (const objective of objectives) objective.closest('label').hidden = false;
  progress.hidden = false;
  loadProgress();
  checklist.addEventListener('change', event => {
    if (objectives.includes(event.target)) saveProgress();
  });
  reset.addEventListener('click', () => {
    for (const objective of objectives) objective.checked = false;
    saveProgress();
    objectives[0]?.focus();
  });
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) loadProgress();
  });
}

for (const waypoints of document.querySelectorAll('[data-wa-waypoints]')) {
  if (!navigator.clipboard?.writeText) break;
  const copy = waypoints.querySelector('[data-wa-copy]');
  const status = waypoints.querySelector('[data-wa-copy-status]');
  const commands = [...waypoints.querySelectorAll('code')].map(command => command.textContent).join('\n');
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(commands);
      status.textContent = 'Waypoints copied.';
    } catch {
      waypoints.querySelector('details').open = true;
      status.textContent = 'Select the commands below to copy them.';
    }
  });
}
