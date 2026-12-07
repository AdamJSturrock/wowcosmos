import { createFinderIndex, findAtlasEntries, finderCategories } from './finder-index.js';
import { getLocale, localizePath, tr } from './i18n.js';
import { loreReferences, renderLoreReferences } from './lore-media.js';

const finderUi = {
  fr: {
    All: 'Tout',
    Sky: 'Ciel',
    result: n => (n === 1 ? '1 résultat' : `${n} résultats`),
  },
  es: {
    All: 'Todo',
    Sky: 'Cielo',
    result: n => (n === 1 ? '1 resultado' : `${n} resultados`),
  },
  de: {
    All: 'Alle',
    Sky: 'Himmel',
    result: n => (n === 1 ? '1 Ergebnis' : `${n} Ergebnisse`),
  },
  it: {
    All: 'Tutto',
    Sky: 'Cielo',
    result: n => (n === 1 ? '1 risultato' : `${n} risultati`),
  },
};

function label(text, locale = getLocale()) {
  if (!text || !locale || locale === 'en') return text;
  const translated = tr(text, locale);
  if (translated !== text) return translated;
  return finderUi[locale]?.[text] || text;
}

export function createFinder(dialog, { getExpansion, getSceneEntries, onSelect, shortcutEnabled, searchDiscovery, onOpenDiscovery }) {
  const launchers = [...document.querySelectorAll('[data-open-finder]')];
  const search = dialog.querySelector('input');
  const filters = dialog.querySelector('.finder-filters');
  const list = dialog.querySelector('.finder-results');
  const status = dialog.querySelector('.finder-status');
  const more = dialog.querySelector('.finder-more');
  const browse = dialog.querySelector('.finder-browse');
  const detail = dialog.querySelector('.finder-record');
  const heading = detail.querySelector('h3');
  const back = detail.querySelector('button');
  const pageSize = 40;
  let index;
  let opener;
  let returnTo;
  let category = 'all';
  let limit = pageSize;

  const allCategories = searchDiscovery
    ? [...finderCategories, ['discover', 'Resources & NPCs']]
    : finderCategories;
  for (const [id, name] of allCategories) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label(name);
    button.dataset.category = id;
    button.addEventListener('click', () => {
      category = id;
      update();
    });
    filters.append(button);
  }

  function showRecord(record, trigger) {
    const locale = getLocale();
    returnTo = trigger;
    browse.hidden = true;
    detail.hidden = false;
    heading.textContent = tr(record.name, locale);
    detail.querySelector('.finder-record-category').textContent = tr(record.category, locale);
    detail.querySelector('p').textContent = tr(record.description, locale);
    const refContainer = detail.querySelector('.lore-references');
    const refs = loreReferences(record.sources);
    renderLoreReferences(refContainer, refs);
    if (locale !== 'en') {
      const links = [...refContainer.querySelectorAll('a')];
      links.forEach((link, i) => {
        const href = link.getAttribute('href') || '';
        if (href.startsWith('/library/')) link.setAttribute('href', localizePath(href, locale));
        const textNode = [...link.childNodes].find(node => node.nodeType === 3);
        if (textNode && refs[i]) textNode.textContent = tr(refs[i].label, locale);
      });
    }
    heading.focus({ preventScroll: true });
  }

  function render() {
    const locale = getLocale();
    const current = getExpansion();
    const rawQuery = search.value;
    const baseEntries = category === 'discover' ? [] : findAtlasEntries(index, rawQuery, category, current);
    const liveDiscovery = searchDiscovery && (category === 'all' || category === 'discover') && rawQuery.trim().length >= 2
      ? searchDiscovery(rawQuery)
      : [];
    const entries = category === 'discover'
      ? liveDiscovery
      : liveDiscovery.length
        ? [...baseEntries.slice(0, 14), ...liveDiscovery, ...baseEntries.slice(14)]
        : baseEntries;
    for (const filter of filters.children) filter.setAttribute('aria-pressed', String(filter.dataset.category === category));
    if (!entries.length) {
      status.textContent = category === 'discover' && rawQuery.trim().length < 2
        ? 'Type at least 2 letters to search herbs, ores, quests, NPCs, trainers & items…'
        : tr('No matches found.', locale);
    }
    else if (category === 'all' && !rawQuery.trim()) status.textContent = tr('Explore the atlas', locale);
    else if (locale === 'en') status.textContent = entries.length + (entries.length === 1 ? ' result' : ' results');
    else status.textContent = finderUi[locale]?.result(entries.length) || `${entries.length}`;
    more.hidden = entries.length <= limit;
    list.replaceChildren(...entries.slice(0, limit).map(entry => {
      const row = document.createElement('li');
      const button = document.createElement('button');
      const name = document.createElement('strong');
      const subtitle = document.createElement('small');
      const arrow = document.createElement('span');
      button.type = 'button';
      name.textContent = entry.name;
      subtitle.textContent = [entry.subtitle, entry.expansion !== current && entry.eraLabel].filter(Boolean).join(' · ');
      arrow.textContent = '›';
      arrow.setAttribute('aria-hidden', 'true');
      button.append(name, subtitle, arrow);
      button.addEventListener('click', () => {
        if (entry.record) showRecord(entry.record, button);
        else {
          dialog.close();
          onSelect(entry, opener);
        }
      });
      row.append(button);
      return row;
    }));
  }

  function update() {
    limit = pageSize;
    render();
    list.parentElement.scrollTop = 0;
  }

  function open(trigger = document.activeElement) {
    if (dialog.open) return;
    opener = trigger;
    index ??= createFinderIndex(getSceneEntries());
    category = 'all';
    search.value = '';
    browse.hidden = false;
    detail.hidden = true;
    returnTo = undefined;
    onOpenDiscovery?.()?.then?.(() => {
      if (dialog.open && search.value.trim().length >= 2) render();
    });
    update();
    dialog.showModal();
    search.focus();
  }

  for (const launcher of launchers) launcher.addEventListener('click', () => open(launcher));
  search.addEventListener('input', update);
  search.addEventListener('keydown', event => {
    if (event.isComposing || !['ArrowDown', 'Enter'].includes(event.key)) return;
    const first = list.querySelector('button');
    if (!first) return;
    event.preventDefault();
    if (event.key === 'Enter') first.click();
    else first.focus();
  });
  list.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    const row = event.target.closest('li');
    if (!row) return;
    event.preventDefault();
    if (event.key === 'ArrowDown') (row.nextElementSibling?.firstElementChild || (more.hidden ? null : more))?.focus();
    else (row.previousElementSibling?.firstElementChild || search).focus();
  });
  more.addEventListener('click', () => {
    const previousLimit = limit;
    limit += pageSize;
    render();
    list.children[previousLimit]?.firstElementChild.focus();
  });
  back.addEventListener('click', () => {
    detail.hidden = true;
    browse.hidden = false;
    (returnTo || search).focus();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  window.addEventListener('popstate', () => { if (dialog.open) dialog.close(); });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || !shortcutEnabled() || document.querySelector('dialog[open]')) return;
    const key = event.key.toLowerCase();
    const editable = event.target.closest('input, textarea, select, [contenteditable]');
    if ((key === 'k' && (event.metaKey || event.ctrlKey)) || (key === '/' && !editable)) {
      event.preventDefault();
      open();
    }
  });

  return {
    openRecord(record) {
      if (!record) return;
      open();
      showRecord(record);
    },
  };
}
