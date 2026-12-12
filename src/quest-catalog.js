import { localizePath } from './i18n.js';
import {
  compareQuestAvailability, questAvailabilityCopy, questAvailabilityFilters, questAvailabilityFor, questAvailabilityNote,
} from './quest-availability.js';
import { compareQuestNames, mergeQuestEditions, questEditionLabels, questPageSize, questRecordPath } from './quest-record-links.js';

const editions = [...questEditionLabels.keys()];
const types = ['all', 'quests', 'chains', 'guides'];
const queryKeys = ['q', 'edition', 'type', 'zone', 'availability'];
const pendingCatalogs = new Map();

function normalize(text = '') {
  return String(text).normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
    .replace(/['’]/g, '').replace(/[^\p{Letter}\p{Number}]+/gu, ' ').trim();
}

function containsTerms(text, terms) {
  return terms.every(term => text.includes(term));
}

export function parseSelection(read) {
  const edition = read('edition');
  const type = read('type');
  const zone = read('zone') || '';
  const availability = read('availability');
  const page = read('page') || '';
  return {
    page: /^[1-9][0-9]{0,5}$/.test(page) ? Number(page) : 1,
    q: (read('q') || '').trim().slice(0, 120),
    edition: editions.includes(edition) ? edition : 'all',
    availability: questAvailabilityFilters.includes(availability) ? availability : 'all',
    type: types.includes(type) ? type : 'all',
    zone: /^[a-z0-9-]{1,90}$/.test(zone) ? zone : '',
  };
}

export function prepareCatalog({ zones, names, rows }, edition) {
  const places = zones.map(([id, title, path, hash]) => ({
    id, title, path, hash, search: normalize(`${title} ${id}`),
  }));
  const searchNames = names.map(normalize);
  return {
    zones: places,
    quests: rows.map(([id, name, zone, start, end, level, objectives = [], giverZone = zone, faction = '']) => ({
      id, name, nameSearch: normalize(name), zone: places[zone], giverZone: places[giverZone],
      npc: names[start], turnIn: names[end], level, faction, availability: questAvailabilityFor(edition, id),
      npcSearch: [start, end, ...objectives].map(index => searchNames[index]).join(' '),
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
      .then(data => prepareCatalog(data, edition))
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

export function findQuests(catalogs, selection, compare) {
  const search = normalize(selection.q);
  const terms = search ? search.split(' ') : [];
  const numericId = /^\d+$/.test(search) ? Number(search) : null;
  const results = [];
  if (selection.q && !search) return results;
  for (const [edition, { quests }] of catalogs) {
    for (const quest of quests) {
      if (selection.zone && selection.zone !== quest.zone.id) continue;
      if (selection.availability !== 'all' && selection.availability !== quest.availability.status) continue;
      const score = search ? scoreQuest(quest, search, terms, numericId) : 0;
      if (score >= 0) results.push({ quest, edition, score });
    }
  }
  results.sort((a, b) => b.score - a.score || compareQuestNames(a.quest, b.quest, compare)
    || compareQuestAvailability(a.quest.availability, b.quest.availability));
  return mergeQuestEditions(results);
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text) element.textContent = text;
  return element;
}

export function questResultDetails(quest, copy) {
  if (quest.availability.status === 'historic') return questAvailabilityNote(quest.availability, copy);
  return [
    quest.faction === 'A' ? copy.alliance : quest.faction === 'H' ? copy.horde : '',
    quest.level > 0 ? copy.level.replace('{level}', quest.level) : '',
    quest.npc ? `${copy.start} ${quest.npc}` : '',
    quest.turnIn && quest.turnIn !== quest.npc ? `${copy.turnIn} ${quest.turnIn}` : '',
  ].filter(Boolean).join(' · ');
}

function renderQuest({ quest, edition, editionCount }, editionLabels, locale, number, texts) {
  const result = createElement('li', 'quest-result');
  const link = createElement('a', 'quest-result__link');
  const icon = createElement('span', 'quest-result__icon', '!');
  const arrow = createElement('span', 'quest-result__arrow', '›');
  const body = createElement('span', 'quest-result__body');
  const copy = questAvailabilityCopy(locale);
  const context = [quest.giverZone.title, `#${quest.id}`].filter(Boolean).join(' · ');
  const details = questResultDetails(quest, copy);
  const label = createElement('span', 'quest-result__edition', editionCount > 1
    ? texts.editions.replace('{count}', number.format(editionCount)) : editionLabels.get(edition));
  label.append(createElement('span', `quest-result__availability is-${quest.availability.status}`,
    `${editionCount > 1 ? editionLabels.get(edition) + ' · ' : ''}${copy[quest.availability.status]}`));
  link.href = questRecordPath(quest.id, edition);
  link.hreflang = 'en';
  const name = createElement('span', 'quest-result__name', quest.name);
  name.lang = 'en';
  body.append(name, createElement('span', 'quest-result__context', context));
  if (details) body.append(createElement('span', 'quest-result__context', details));
  icon.setAttribute('aria-hidden', 'true');
  arrow.setAttribute('aria-hidden', 'true');
  link.append(icon, body, label, arrow);
  result.append(link);
  if (quest.availability.status !== 'historic') {
    const map = createElement('a', 'quest-result__map', texts.map);
    map.href = `${localizePath(quest.giverZone.path, locale)}?quest=${quest.id}${quest.giverZone.hash}`;
    map.setAttribute('aria-label', `${texts.map} · ${quest.name}`);
    result.append(map);
  }
  return result;
}

function updateEditorial(sections, selection, active) {
  let count = 0;
  const terms = normalize(selection.q).split(' ').filter(Boolean);
  for (const section of sections) {
    const type = section.dataset.questEditorial;
    const areaAllowed = !active || selection.availability === 'all' && (selection.type === 'all' || selection.type === type);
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
  const pagination = [...root.querySelectorAll('[data-quest-pagination]')].map(nav => ({
    nav,
    previous: nav.querySelector('[data-quest-page="previous"]'),
    next: nav.querySelector('[data-quest-page="next"]'),
    status: nav.querySelector('[data-quest-page-status]'),
  }));
  const retry = root.querySelector('[data-quest-retry]');
  const reset = root.querySelector('[data-quest-reset]');
  if (!form || !results || !status || !pagination.length) return;

  const locale = document.documentElement.lang.split('-')[0] || 'en';
  const { compare } = new Intl.Collator(locale, { sensitivity: 'base' });
  const number = new Intl.NumberFormat(locale);
  const defaults = root.querySelectorAll('[data-quest-default]');
  const sections = root.querySelectorAll('[data-quest-editorial]');
  const defaultStatus = status.textContent;
  const queryField = form.elements.namedItem('q');
  const editionOptions = form.elements.namedItem('edition')?.options || [];
  const editionLabels = new Map([...editionOptions].map(option => [option.value, option.textContent.trim()]));
  const texts = {
    map: root.dataset.mapLabel || 'Map',
    editions: root.dataset.editionCount || '{count} editions',
    loading: root.dataset.loading || 'Searching quests…',
    empty: root.dataset.noResults || 'No matching quests. Try a different name, zone, NPC, or quest ID.',
    error: root.dataset.error || 'The quest list couldn’t load. Try again.',
    partial: root.dataset.partial || 'Some quest results couldn’t load.',
    matches: root.dataset.matchCount || '{count} matching quests',
    matchOne: root.dataset.matchOne || (locale === 'en' ? '{count} quest' : null),
    showing: root.dataset.resultRange || '{first}–{last} of {count} quests',
    page: root.dataset.pageStatus || 'Page {page} of {pages}',
    editorialMatches: root.dataset.editorialCount || '{count} matching guides and chains',
  };

  for (const card of root.querySelectorAll('[data-quest-editorial-card]')) {
    card.dataset.questSearch = normalize(`${card.textContent} ${card.dataset.questTerms || ''}`);
  }

  let selection;
  let updateId = 0;
  let timer;

  function pageUrl(page) {
    const url = new URL(location.href);
    if (page > 1) url.searchParams.set('page', page);
    else url.searchParams.delete('page');
    url.hash = 'browse';
    return url;
  }

  function setPageLink(link, available, page, rel) {
    if (available) {
      link.href = pageUrl(page);
      link.rel = rel;
      link.removeAttribute('aria-disabled');
    } else {
      link.removeAttribute('href');
      link.removeAttribute('rel');
      link.setAttribute('aria-disabled', 'true');
    }
  }

  function setPagination(page, count) {
    const total = Math.ceil(count / questPageSize);
    for (const controls of pagination) {
      controls.nav.hidden = total <= 1;
      controls.status.textContent = texts.page.replace('{page}', number.format(page)).replace('{pages}', number.format(total));
      setPageLink(controls.previous, page > 1, page - 1, 'prev');
      setPageLink(controls.next, page < total, page + 1, 'next');
    }
  }

  function setStatus(text, count = 0) {
    status.textContent = text.replace('{count}', number.format(count));
  }

  async function update() {
    const id = ++updateId;
    const filtered = Boolean(selection.q || selection.zone || selection.type !== 'all' || selection.edition !== 'all' || selection.availability !== 'all');
    const firstPage = !filtered && selection.page === 1;
    root.dataset.questView = selection.type;
    for (const element of defaults) element.hidden = !firstPage;
    if (reset) reset.hidden = !filtered;
    const editorialCount = updateEditorial(sections, selection, filtered);
    results.replaceChildren();
    results.removeAttribute('aria-busy');
    results.hidden = true;
    if (retry) retry.hidden = true;
    if (firstPage) {
      setPagination(1, Number(root.dataset.questCount));
      setStatus(defaultStatus);
      return;
    }

    setPagination(1, 0);
    if (selection.type === 'chains' || selection.type === 'guides') {
      setStatus(editorialCount ? texts.editorialMatches : texts.empty, editorialCount);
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
    const hasErrors = catalogs.length !== requested.length;
    if (retry) retry.hidden = !hasErrors;
    if (!catalogs.length) {
      setStatus(texts.error);
      return;
    }

    const matches = findQuests(catalogs, selection, compare);
    if (!matches.length) {
      setStatus(hasErrors ? texts.partial : editorialCount ? texts.editorialMatches : texts.empty, editorialCount);
      return;
    }

    const page = Math.min(selection.page, Math.ceil(matches.length / questPageSize));
    const offset = (page - 1) * questPageSize;
    const visible = matches.slice(offset, offset + questPageSize);
    results.hidden = false;
    results.append(...visible.map(match => renderQuest(match, editionLabels, locale, number, texts)));
    setPagination(page, matches.length);
    const title = matches.length <= questPageSize
      ? (matches.length === 1 && texts.matchOne ? texts.matchOne : texts.matches)
      : texts.showing.replace('{first}', number.format(offset + 1)).replace('{last}', number.format(offset + visible.length));
    setStatus(hasErrors ? `${title}. ${texts.partial}` : title, matches.length);
  }

  function setFormValue(key, value) {
    const field = form.elements.namedItem(key);
    if (!field) return;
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
    url.searchParams.delete('page');
    for (const key of queryKeys) {
      const defaultListOption = (key === 'type' || key === 'edition' || key === 'availability') && selection[key] === 'all';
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
  root.addEventListener('click', event => {
    const link = event.target.closest('[data-quest-page][href]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(history.state, '', link.href);
    readLocation();
    root.querySelector('#quest-browse-title')?.focus();
    root.querySelector('#browse')?.scrollIntoView();
  });
  retry?.addEventListener('click', update);
  reset?.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setFormValue('q', '');
    setFormValue('edition', 'all');
    setFormValue('type', 'all');
    setFormValue('availability', 'all');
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
