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

async function searchItemNames(page, query) {
  const status = page.querySelector('[data-loot-status]');
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.join('').length < 2) {
    status.textContent = 'Enter at least two characters to search item names.';
    return;
  }

  status.textContent = 'Searching item names…';
  try {
    const response = await fetch(itemLootNamesPath);
    if (!response.ok) throw new Error('Item names unavailable');
    const names = await response.json();
    const matches = names.filter(([, name]) => {
      const lowerName = name.toLowerCase();
      return words.every(word => lowerName.includes(word));
    });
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
    if (params.has('id') || /^\d+$/.test(query)) status.textContent = 'Enter a valid numeric item ID.';
    else await searchItemNames(page, input.value);
    return;
  }

  input.value = String(itemId);
  status.textContent = 'Looking up item…';

  try {
    const response = await fetch(itemLootDataPath(itemId));
    if (!response.ok) throw new Error('Item lookup unavailable');
    const { encounters, items } = await response.json();
    const item = items[itemId];
    if (!item) {
      status.textContent = `No Retail encounter loot found for item ${itemId}.`;
      return;
    }

    const [name, sourceIds] = item;
    const results = page.querySelector('[data-loot-results]');
    results.querySelector('h2').textContent = name || `Item ${itemId}`;
    results.hidden = false;
    status.textContent = sourceIds.length
      ? `${sourceIds.length} mapped ${sourceIds.length === 1 ? 'encounter' : 'encounters'}`
      : 'No linked encounter is available for this item.';
    const list = results.querySelector('ul');
    for (const index of sourceIds) {
      const [instance, encounter, floor, href] = encounters[index];
      const row = document.createElement('li');
      const link = textElement('a', instance);
      link.href = href;
      const context = textElement('span', floor ? `${encounter} · ${floor}` : encounter);
      row.append(link, context);
      list.append(row);
    }
  } catch {
    status.textContent = 'Item lookup is unavailable. Try again in a moment.';
  }
}

if (typeof document !== 'undefined') {
  const page = document.querySelector('[data-item-loot]');
  if (page) lookupItem(page);
}
