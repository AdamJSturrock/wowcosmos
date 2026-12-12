import { localizePath } from './i18n.js';

const editions = ['retail', 'classic', 'tbc-wrath', 'forever'];
const types = ['all', 'quests', 'chains', 'guides'];
const pageSize = 12;
const queryKeys = ['q', 'edition', 'type', 'zone'];
const pendingCatalogs = new Map();

function normalize(text = '') {
  return String(text).normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
    .replace(/['’]/g, '').replace(/[^\p{Letter}\p{Number}]+/gu, ' ').trim();
}

function containsTerms(text, terms) {
  return terms.every(term => text.includes(term));
}

function parseSelection(read) {
  const edition = read('edition');
  const type = read('type');
  const zone = read('zone') || '';
  return {
    q: (read('q') || '').trim().slice(0, 120),
    edition: editions.includes(edition) ? edition : 'all',
    type: types.includes(type) ? type : 'all',
    zone: /^[a-z0-9-]{1,90}$/.test(zone) ? zone : '',
  };
}

function prepareCatalog({ zones, names, rows }) {
  const places = zones.map(([id, title, path, hash]) => ({
    id, title, path, hash, search: normalize(`${title} ${id}`),
  }));
  const searchNames = names.map(normalize);
  return {
    zones: places,
    quests: rows.map(([id, name, zone, start, end, , objectives = [], giverZone = zone]) => ({
      id, name, nameSearch: normalize(name), zone: places[zone], giverZone: places[giverZone],
      npc: names[start], npcSearch: [start, end, ...objectives].map(index => searchNames[index]).join(' '),
    })),
  };
}

function loadCatalog(edition) {
  if (!pendingCatalogs.has(edition)) {
    const request = fetch(`/quest-catalog/${edition}.json`)
      .then(response => {
        if (!response.ok) throw new Error(`Quest search: HTTP ${response.status}`);
        return response.json();
      })
      .then(prepareCatalog)
      .catch(error => {
        pendingCatalogs.delete(edition);
        throw error;
      });
    pendingCatalogs.set(edition, request);
  }
  return pendingCatalogs.get(edition);
}

function scoreQuest(quest, search, terms, numericId) {
  if (numericId !== null) return quest.id === numericId ? 5 : -1;
  if (quest.nameSearch === search) return 5;
  if (quest.nameSearch.startsWith(search)) return 4;
  if (containsTerms(quest.nameSearch, terms)) return 3;
  if (containsTerms(quest.zone.search, terms) || containsTerms(quest.giverZone.search, terms)) return 2;
  if (containsTerms(quest.npcSearch, terms)) return 2;
  return containsTerms(`${quest.nameSearch} ${quest.zone.search} ${quest.giverZone.search} ${quest.npcSearch}`, terms) ? 1 : -1;
}

function findQuests(catalogs, selection, compare) {
  const search = normalize(selection.q);
  const terms = search ? search.split(' ') : [];
  const numericId = /^\d+$/.test(search) ? Number(search) : null;
  const results = [];
  if (selection.q && !search) return results;
  for (const [edition, { quests }] of catalogs) {
    for (const quest of quests) {
      if (selection.zone && selection.zone !== quest.zone.id) continue;
      const score = search ? scoreQuest(quest, search, terms, numericId) : 0;
      if (score >= 0) results.push({ quest, edition, score });
    }
  }
  return results.sort((a, b) => b.score - a.score || compare(a.quest.name, b.quest.name) || a.quest.id - b.quest.id);
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text) element.textContent = text;
  return element;
}

function renderQuest({ quest, edition }, locale, editionLabels) {
  const result = createElement('li', 'quest-result');
  const link = createElement('a', 'quest-result__link');
  const icon = createElement('span', 'quest-result__icon', '!');
  const arrow = createElement('span', 'quest-result__arrow', '↗');
  const body = createElement('span', 'quest-result__body');
  const context = [quest.giverZone.title, quest.npc, `#${quest.id}`].filter(Boolean).join(' · ');
  const label = createElement('span', 'quest-result__edition', editionLabels.get(edition));
  const path = localizePath(quest.giverZone.path, locale);
  link.href = `${path}?quest=${quest.id}${quest.giverZone.hash}`;
  const name = createElement('span', 'quest-result__name', quest.name);
  name.lang = 'en';
  body.append(name, createElement('span', 'quest-result__context', context));
  icon.setAttribute('aria-hidden', 'true');
  arrow.setAttribute('aria-hidden', 'true');
  link.append(icon, body, label, arrow);
  result.append(link);
  return result;
}

function updateEditorial(sections, selection, active) {
  let count = 0;
  const terms = normalize(selection.q).split(' ').filter(Boolean);
  for (const section of sections) {
    const type = section.dataset.questEditorial;
    const areaAllowed = !active || selection.type === 'all' || selection.type === type;
    let visible = 0;
    for (const card of section.querySelectorAll('[data-quest-editorial-card]')) {
      const editions = card.dataset.questEditions?.split(/\s+/) || [];
      const allowed = areaAllowed && (!active || (
        (selection.edition === 'all' || editions.includes(selection.edition)) &&
        (!selection.zone || card.dataset.questZones?.split(/\s+/).includes(selection.zone)) &&
        (!selection.q || terms.length && containsTerms(card.dataset.questSearch, terms))
      ));
      card.hidden = !allowed;
      if (allowed) visible += 1;
    }
    section.hidden = !visible;
    count += visible;
  }
  return count;
}

function initialize(root) {
  const form = root.querySelector('[data-quest-search]');
  const results = root.querySelector('[data-quest-results]');
  const status = root.querySelector('[data-quest-status]');
  const more = root.querySelector('[data-quest-more]');
  const retry = root.querySelector('[data-quest-retry]');
  const reset = root.querySelector('[data-quest-reset]');
  if (!form || !results || !status || !more) return;

  const locale = document.documentElement.lang.split('-')[0] || 'en';
  const { compare } = new Intl.Collator(locale, { sensitivity: 'base' });
  const number = new Intl.NumberFormat(locale);
  const defaults = root.querySelectorAll('[data-quest-default]');
  const sections = root.querySelectorAll('[data-quest-editorial]');
  const defaultStatus = status.textContent;
  const queryField = form.elements.namedItem('q');
  const zone = form.elements.namedItem('zone');
  const editionOptions = form.elements.namedItem('edition')?.options || [];
  const editionLabels = new Map([...editionOptions].map(option => [option.value, option.textContent.trim()]));
  const texts = {
    loading: root.dataset.loading || 'Searching quests…',
    empty: root.dataset.noResults || 'No matching quests. Try a different name, zone, NPC, or quest ID.',
    error: root.dataset.error || 'The quest list couldn’t load. Try again.',
    partial: root.dataset.partial || 'Some quest results couldn’t load.',
    matches: root.dataset.matchCount || '{count} matching quests',
    matchOne: root.dataset.matchOne || (locale === 'en' ? '{count} quest' : null),
    showing: root.dataset.resultCount || '{shown} of {count} matching quests',
    editorialMatches: root.dataset.editorialCount || '{count} matching guides and chains',
  };

  for (const card of root.querySelectorAll('[data-quest-editorial-card]')) {
    card.dataset.questSearch = normalize(`${card.textContent} ${card.dataset.questTerms || ''}`);
  }

  let selection;
  let matches = [];
  let shown = 0;
  let hasErrors = false;
  let updateId = 0;
  let timer;

  function displayNext(focus = false) {
    const visible = matches.slice(shown, shown + pageSize);
    const cards = visible.map(match => renderQuest(match, locale, editionLabels));
    results.append(...cards);
    shown += cards.length;
    more.hidden = shown >= matches.length;
    if (focus) cards[0]?.firstElementChild?.focus();
  }

  function setStatus(text, count = 0) {
    status.textContent = text.replace('{count}', number.format(count)).replace('{shown}', number.format(shown));
  }

  function showMatchStatus() {
    const totalText = matches.length === 1 && texts.matchOne ? texts.matchOne : texts.matches;
    const text = shown === matches.length ? totalText : texts.showing;
    setStatus(hasErrors ? `${text}. ${texts.partial}` : text, matches.length);
  }

  function fillZones(catalogs) {
    if (!zone || zone.tagName !== 'SELECT') return;
    const titles = new Map(catalogs.flatMap(([, catalog]) => catalog.zones.map(place => [place.id, place.title])));
    if (selection.zone && !titles.has(selection.zone)) titles.set(selection.zone, selection.zone.replaceAll('-', ' '));
    const options = [...titles].sort(([, a], [, b]) => compare(a, b));
    zone.replaceChildren(zone.options[0], ...options.map(([id, title]) => new Option(title, id)));
    zone.value = selection.zone;
  }

  async function update() {
    const id = ++updateId;
    const active = Boolean(selection.q || selection.zone || selection.type !== 'all' || selection.edition !== 'all');
    const showQuests = active && (selection.type === 'all' || selection.type === 'quests');
    root.dataset.questView = selection.type;
    for (const element of defaults) element.hidden = active;
    if (reset) reset.hidden = !active;
    const editorialCount = updateEditorial(sections, selection, active);
    results.replaceChildren();
    results.removeAttribute('aria-busy');
    results.hidden = true;
    more.hidden = true;
    if (retry) retry.hidden = true;
    matches = [];
    shown = 0;
    if (!showQuests) {
      if (active) {
        setStatus(editorialCount ? texts.editorialMatches : texts.empty, editorialCount);
      } else {
        setStatus(defaultStatus);
      }
      return;
    }

    setStatus(texts.loading);
    results.setAttribute('aria-busy', 'true');
    const requested = selection.edition === 'all' ? editions : [selection.edition];
    const responses = await Promise.allSettled(requested.map(loadCatalog));
    if (id !== updateId) return;
    results.removeAttribute('aria-busy');
    const catalogs = responses.flatMap((response, index) =>
      response.status === 'fulfilled' ? [[requested[index], response.value]] : []
    );
    hasErrors = catalogs.length !== requested.length;
    if (retry) retry.hidden = !hasErrors;
    if (!catalogs.length) {
      setStatus(texts.error);
      return;
    }

    fillZones(catalogs);
    matches = findQuests(catalogs, selection, compare);
    results.hidden = !matches.length;
    displayNext();
    if (matches.length) {
      showMatchStatus();
    } else if (hasErrors) {
      setStatus(texts.partial);
    } else {
      setStatus(editorialCount ? texts.editorialMatches : texts.empty, editorialCount);
    }
  }

  function setFormValue(key, value) {
    const field = form.elements.namedItem(key);
    if (!field) return;
    if (key === 'zone' && value && field.tagName === 'SELECT' && ![...field.options].some(option => option.value === value)) {
      field.add(new Option(value.replaceAll('-', ' '), value));
    }
    if (field.value !== value) field.value = value;
  }

  function readLocation() {
    clearTimeout(timer);
    const params = new URLSearchParams(location.search);
    selection = parseSelection(key => params.get(key));
    for (const key of queryKeys) setFormValue(key, selection[key]);
    update();
  }

  function submitSelection() {
    clearTimeout(timer);
    const fields = new FormData(form);
    selection = parseSelection(key => fields.get(key));
    const url = new URL(location.href);
    for (const key of queryKeys) {
      const defaultListOption = (key === 'type' || key === 'edition') && selection[key] === 'all';
      if (selection[key] && !defaultListOption) url.searchParams.set(key, selection[key]);
      else url.searchParams.delete(key);
    }
    history.replaceState(history.state, '', url);
    update();
  }

  root.addEventListener('input', event => {
    if (event.target.form !== form || event.target.name !== 'q') return;
    clearTimeout(timer);
    timer = setTimeout(submitSelection, 170);
  });
  root.addEventListener('change', event => {
    if (event.target.form === form && event.target.name !== 'q') submitSelection();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    submitSelection();
    root.querySelector('#browse')?.scrollIntoView();
  });
  more.addEventListener('click', () => {
    displayNext(true);
    showMatchStatus();
  });
  retry?.addEventListener('click', update);
  reset?.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setFormValue('q', '');
    setFormValue('edition', 'all');
    setFormValue('type', 'all');
    setFormValue('zone', '');
    submitSelection();
    queryField?.focus();
  });
  queryField?.setAttribute('aria-keyshortcuts', '/');
  document.addEventListener('keydown', event => {
    if (event.key !== '/' || event.defaultPrevented || event.isComposing ||
        event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
        event.target.closest?.('input, textarea, select, [contenteditable], [role="textbox"]') ||
        document.querySelector('dialog[open]') || !queryField) return;
    event.preventDefault();
    queryField.focus();
  });
  window.addEventListener('popstate', readLocation);
  readLocation();
}

if (typeof document !== 'undefined') {
  const catalog = document.querySelector('[data-quest-catalog]');
  if (catalog) initialize(catalog);
}
