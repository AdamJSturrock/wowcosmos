import { createFinderIndex, findAtlasEntries, finderCategories } from './finder-index.js';
import { loreReferences, renderLoreReferences } from './lore-media.js';

export function createFinder(dialog, { getExpansion, getSceneEntries, onSelect, shortcutEnabled }) {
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

  for (const [id, name] of finderCategories) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.dataset.category = id;
    button.addEventListener('click', () => {
      category = id;
      update();
    });
    filters.append(button);
  }

  function showRecord(record, trigger) {
    returnTo = trigger;
    browse.hidden = true;
    detail.hidden = false;
    heading.textContent = record.name;
    detail.querySelector('.finder-record-category').textContent = record.category;
    detail.querySelector('p').textContent = record.description;
    renderLoreReferences(detail.querySelector('.lore-references'), loreReferences(record.sources));
    heading.focus({ preventScroll: true });
  }

  function render() {
    const current = getExpansion();
    const entries = findAtlasEntries(index, search.value, category, current);
    for (const filter of filters.children) filter.setAttribute('aria-pressed', String(filter.dataset.category === category));
    status.textContent = entries.length ? (category === 'all' && !search.value.trim() ? 'Explore the atlas' :
      entries.length + (entries.length === 1 ? ' result' : ' results')) : 'No matches found.';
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
  window.addEventListener('hashchange', () => { if (dialog.open) dialog.close(); });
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
