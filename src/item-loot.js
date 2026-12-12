import { compareGearPath, renderGearTooltip } from './item-gear.js';
import { itemPath, items as itemGuides } from './items-data.js';
import { modelsEmbedPath, modelsPath } from './library-paths.js';

const shardCount = 32;
export const itemLootNamesPath = '/src/item-loot/names.json';

export function itemLootDataPath(id) {
  return `/src/item-loot/${id % shardCount}.json`;
}

export function parseLootItemId(value) {
  const input = String(value ?? '').trim();
  return /^[1-9][0-9]{0,9}$/.test(input) ? Number(input) : null;
}

function textElement(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

export const normalizeLootName = name => name.toLowerCase().replace(/[’‘]/g, "'");

export function matchingLootNames(names, query) {
  const words = normalizeLootName(query).trim().split(/\s+/);
  const exactName = words.join(' ');
  if (words.join('').length < 2) return [];
  const prefix = [];
  const partial = [];
  for (const entry of names) {
    const name = normalizeLootName(entry[1]);
    if (name === exactName) prefix.unshift(entry);
    else if (name.startsWith(exactName)) prefix.push(entry);
    else if (words.every(word => name.includes(word))) partial.push(entry);
  }
  return [...prefix, ...partial];
}

async function searchItemNames(page, query) {
  const status = page.querySelector('[data-loot-status]');
  if (query.replace(/\s/g, '').length < 2) {
    status.textContent = 'Enter at least two characters to search item names.';
    return;
  }

  status.textContent = 'Searching item names…';
  try {
    const response = await fetch(itemLootNamesPath);
    if (!response.ok) throw new Error('Item names unavailable');
    const names = await response.json();
    const matches = matchingLootNames(names, query);
    status.textContent = matches.length > 30 ? `Showing 30 of ${matches.length} items`
      : matches.length === 1 ? '1 item found' : `${matches.length} items found`;
    if (!matches.length) return;
    const results = page.querySelector('[data-loot-results]');
    results.querySelector('h2').textContent = 'Matching items';
    results.hidden = false;
    const list = results.querySelector('ul');
    for (const [id, name] of matches.slice(0, 30)) {
      const row = document.createElement('li');
      const link = textElement('a', name);
      link.href = `?id=${id}`;
      row.append(link, textElement('span', `Item ${id}`));
      list.append(row);
    }
  } catch {
    status.textContent = 'Item search is unavailable. Try again in a moment.';
  }
}

async function lookupItem(page) {
  const params = new URLSearchParams(location.search);
  const query = (params.get('q') ?? params.get('id'))?.trim();
  if (!query) return;

  const input = page.querySelector('#loot-item-id');
  const status = page.querySelector('[data-loot-status]');
  const itemId = parseLootItemId(query);
  if (!itemId) {
    input.value = query.slice(0, 100);
    if (!params.has('q') || /^\d+$/.test(query)) status.textContent = 'Enter a valid numeric item ID.';
    else await searchItemNames(page, input.value);
    return;
  }

  input.value = String(itemId);
  status.textContent = 'Looking up item…';

  const guide = itemGuides.find(entry => entry.id === itemId && entry.editions.includes('retail'));
  let encounters = [];
  let item;
  try {
    const response = await fetch(itemLootDataPath(itemId));
    if (!response.ok) throw new Error('Item lookup unavailable');
    const shard = await response.json();
    encounters = shard.encounters;
    item = shard.items[itemId];
  } catch {
    if (!guide) {
      status.textContent = 'Item lookup is unavailable. Try again in a moment.';
      return;
    }
  }

  if (!item && !guide) {
    status.textContent = `No Retail encounter loot found for item ${itemId}.`;
    return;
  }

  const [storedName, sourceIds, record] = item ?? [guide.name, []];
  const name = guide?.name || storedName || `Item ${itemId}`;
  const card = page.querySelector('[data-loot-item]');
  const summary = card.querySelector('[data-loot-summary]');
  const guideLink = card.querySelector('[data-loot-guide]');
  const results = page.querySelector('[data-loot-results]');
  const list = results.querySelector('ul');

  document.title = `${name} · Retail loot · WoWCosmos`;
  page.querySelector('h1').textContent = name;
  page.querySelector('[data-loot-intro]').hidden = true;
  card.hidden = false;
  const firstSource = encounters[sourceIds[0]];
  summary.textContent = guide?.summary || (sourceIds.length === 1
    ? `Drops from ${firstSource[1]} in ${firstSource[0]}.`
    : `Retail encounter loot · Item ${itemId}`);
  if (record) {
    const stats = card.querySelector('[data-loot-gear]');
    stats.innerHTML = renderGearTooltip(name, record, { showName: false });
    stats.hidden = false;
    const compare = card.querySelector('[data-loot-compare]');
    compare.href = compareGearPath(itemId);
    compare.hidden = false;
  }
  if (guide) {
    guideLink.href = itemPath(guide);
    guideLink.textContent = `Read the ${name} guide`;
    guideLink.hidden = false;
  }
  results.querySelector('h2').textContent = 'Where it drops';
  results.hidden = sourceIds.length === 0;
  status.textContent = sourceIds.length || guide ? '' : 'No dungeon or raid drop is listed for this item.';
  for (const index of sourceIds) {
    const [instance, encounter, floor, href, model] = encounters[index];
    const row = document.createElement('li');
    const map = textElement('a', `Open ${instance} map`);
    map.href = href;
    const links = document.createElement('div');
    links.className = 'item-loot-links';
    links.append(map);
    row.append(textElement('h3', encounter), textElement('span', floor ? `${instance} · ${floor}` : instance), links);
    if (guide?.encounter?.title === encounter) {
      row.append(textElement('p', guide.encounter.description));
    }
    if (model) {
      const slug = encodeURIComponent(model);
      const view = textElement('a', 'Open model viewer');
      view.href = `${modelsPath}${slug}/`;
      links.append(view);
      const preview = document.createElement('details');
      preview.append(textElement('summary', `Inspect ${encounter} in 3D`));
      preview.addEventListener('toggle', () => {
        if (!preview.open || preview.querySelector('iframe')) return;
        const frame = document.createElement('iframe');
        frame.title = `${encounter} in 3D`;
        frame.src = `${modelsEmbedPath}?model=${slug}&controls=minimal`;
        frame.allowFullscreen = true;
        preview.append(frame);
      });
      row.append(preview);
    }
    list.append(row);
  }
}

if (typeof document !== 'undefined') {
  const page = document.querySelector('[data-item-loot]');
  if (page) lookupItem(page);
}
