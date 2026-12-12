import { itemRecordPath } from './library-paths.js';
import { itemAppearanceDescription, itemIconStyle } from './item-appearance.js';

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
    for (const [id, name, gearType, level, , appearance] of matches.slice(0, 30)) {
      const [icon, quality, type] = appearance ?? [];
      const row = document.createElement('li');
      row.dataset.lootItemResult = '';
      const iconStyle = itemIconStyle(icon);
      if (iconStyle) {
        const image = document.createElement('span');
        image.className = `item-icon item-quality-${quality}`;
        image.setAttribute('aria-hidden', 'true');
        image.style.cssText = iconStyle;
        row.append(image);
      }
      const link = textElement('a', name);
      link.href = itemRecordPath(id);
      const metadata = itemAppearanceDescription(type || gearType, quality, level);
      const description = [metadata, `#${id}`].filter(Boolean).join(' · ');
      const identity = document.createElement('div');
      identity.append(link, textElement('small', description));
      row.append(identity);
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

  location.replace(itemRecordPath(itemId));
}

if (typeof document !== 'undefined') {
  const page = document.querySelector('[data-item-loot]');
  if (page) lookupItem(page);
}
