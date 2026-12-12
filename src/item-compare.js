import { escape } from './cartography.js';
import { compareGearPath, gearType, renderGearComparison, renderGearTooltip } from './item-gear.js';
import { itemLootDataPath, itemLootNamesPath, matchingLootNames, normalizeLootName, parseLootItemId } from './item-loot.js';
import { itemPageForId, items } from './items-data.js';
import { itemLootPath } from './library-paths.js';

const root = document.querySelector('[data-gear-compare]');
const params = new URLSearchParams(location.search);
const indexPromise = fetch(itemLootNamesPath).then(response => {
  if (!response.ok) throw new Error('Item names unavailable');
  return response.json();
});
const shards = new Map();

function loadShard(id) {
  const path = itemLootDataPath(id);
  if (!shards.has(path)) {
    shards.set(path, fetch(path).then(response => {
      if (!response.ok) throw new Error('Item lookup unavailable');
      return response.json();
    }));
  }
  return shards.get(path);
}

async function loadItem(field, names) {
  const query = params.get(field)?.trim().slice(0, 100);
  if (!query) return null;
  const input = root.querySelector(`input[name="${field}"]`);
  const feedback = root.querySelector(`[data-compare-status="${field}"]`);
  input.value = query;
  const matches = parseLootItemId(query) ? [] : matchingLootNames(names, query);
  const exact = matches.filter(([, name]) => normalizeLootName(name) === normalizeLootName(query));
  const id = parseLootItemId(query) ?? (exact.length === 1 ? exact[0][0] : matches.length === 1 ? matches[0][0] : null);
  if (!id) {
    input.dispatchEvent(new Event('input'));
    feedback.textContent = matches.length ? 'Choose a match below or enter its item ID.' : 'No item found. Try a different name or item ID.';
    return null;
  }
  const shard = await loadShard(id);
  const entry = shard.items[id];
  const guidePath = itemPageForId(id, 'retail');
  const guide = guidePath && items.find(item => item.id === id);
  if (!entry && !guide) {
    feedback.textContent = `No Retail encounter loot or guide found for item ${id}.`;
    return null;
  }
  const [name, sourceIds, record] = entry ?? [guide.name, []];
  feedback.textContent = name || guide?.name || `Item ${id}`;
  return { id, name: feedback.textContent, href: guidePath || `${itemLootPath}?id=${id}`,
    source: shard.encounters[sourceIds[0]], record };
}

function enableSuggestions(form, names) {
  for (const input of form.querySelectorAll('input')) {
    const list = form.querySelector(`[data-suggestions="${input.name}"]`);
    const update = () => {
      const matches = matchingLootNames(names, input.value).slice(0, 6);
      list.replaceChildren();
      for (const [id, name, type] of matches) {
        const li = document.createElement('li');
        const button = document.createElement('button');
        const detail = document.createElement('span');
        button.type = 'button';
        button.textContent = name;
        detail.textContent = [type, id].filter(Boolean).join(' · ');
        button.append(detail);
        button.addEventListener('click', () => {
          input.value = id;
          form.querySelector(`[data-compare-status="${input.name}"]`).textContent = name;
          input.focus();
          list.replaceChildren();
        });
        li.append(button);
        list.append(li);
      }
    };
    input.addEventListener('input', () => {
      form.querySelector(`[data-compare-status="${input.name}"]`).textContent = '';
      update();
    });
    input.addEventListener('keydown', event => {
      if (event.key === 'Escape') list.replaceChildren();
    });
  }
}

function renderSelected(item) {
  if (!item) return '';
  const link = `<a href="${escape(item.href)}">View loot and item guide <span aria-hidden="true">→</span></a>`;
  const source = item.source
    ? `<p class="gear-drop">Drops from ${escape(item.source[1])} in <a href="${escape(item.source[3])}">${escape(item.source[0])}</a>.</p>`
    : '';
  return `<div class="gear-selected">${item.record ? renderGearTooltip(item.name, item.record)
    : `<section class="gear-tooltip"><h2>${escape(item.name)}</h2><p>Base stats aren’t available for this item.</p></section>`}${source}${link}</div>`;
}

async function init() {
  try {
    const names = await indexPromise;
    enableSuggestions(root.querySelector('form'), names);
    const [left, right] = await Promise.all(['a', 'b'].map(field => loadItem(field, names)));
    const result = root.querySelector('[data-compare-results]');
    if (!left && !right) return;
    const single = left && !right ? left : right && !left ? right : null;
    const type = gearType(single?.record);
    const suggested = single && type
      ? names.filter(([id, , itemType]) => id !== single.id && itemType === type)
        .sort((a, b) => {
          const [level, , , , , requires] = single.record;
          return Math.abs(a[4] - requires) - Math.abs(b[4] - requires)
            || Math.abs(a[3] - level) - Math.abs(b[3] - level);
        }).slice(0, 4)
      : [];
    result.innerHTML = `${left && right ? `${renderGearComparison(left, right)}
        <p class="gear-swap"><a href="${escape(compareGearPath(right.id, left.id))}">Swap items <span aria-hidden="true">⇄</span></a></p>
        ${left.record && right.record ? '<p class="gear-note">Base armor and attributes only. Dungeon difficulty, upgrades, gems, enchants and equip effects can change what you see in game.</p>' : ''}` : ''}
      <div class="gear-pair">${[left, right].map(renderSelected).join('')}</div>
      ${suggested.length ? `<nav class="gear-suggestions-nav" aria-label="Suggested items"><h2>Other ${escape(type)} gear</h2><ul>
        ${suggested.map(([id, name]) => `<li><a href="${escape(left ? compareGearPath(left.id, id) : compareGearPath(id, right.id))}">${escape(name)}</a></li>`).join('')}
      </ul></nav>` : ''}`;
  } catch {
    root.querySelector('[data-compare-error]').textContent = 'Gear lookup is unavailable. Try again in a moment.';
  }
}

init();
