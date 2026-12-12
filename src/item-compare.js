import { escape } from './cartography.js';
import { compareGearPath, gearItemId, gearPrimaryOptions, gearPrimaryStat, gearType, itemEncounterPath, renderGearComparison, renderGearTooltip } from './item-gear.js';
import { itemLootDataPath, itemLootNamesPath, matchingLootNames, normalizeLootName } from './item-loot.js';
import { itemRecordPath } from './library-paths.js';

const root = document.querySelector('[data-gear-compare]');
const params = new URLSearchParams(location.search);
const primaryStat = gearPrimaryStat(params.get('stat'));
const shards = new Map();
let indexPromise;

function loadNames() {
  if (!indexPromise) {
    indexPromise = fetch(itemLootNamesPath).then(response => {
      if (!response.ok) throw new Error('Item names unavailable');
      return response.json();
    }).catch(error => {
      indexPromise = undefined;
      throw error;
    });
  }
  return indexPromise;
}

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

async function loadItem(field) {
  const input = root.querySelector(`input[name="${field}"]`);
  const query = params.get(field)?.trim().slice(0, input.maxLength);
  if (!query) return null;
  const feedback = root.querySelector(`[data-compare-status="${field}"]`);
  const pastedId = gearItemId(query);
  input.value = pastedId ?? query;
  const matches = pastedId ? [] : matchingLootNames(await loadNames(), query);
  const exact = matches.filter(([, name]) => normalizeLootName(name) === normalizeLootName(query));
  const id = pastedId ?? (exact.length === 1 ? exact[0][0] : matches.length === 1 ? matches[0][0] : null);
  if (!id) {
    input.dispatchEvent(new Event('input'));
    feedback.textContent = matches.length ? 'Choose a match below or enter its item ID.' : 'No item found. Try a different name or item ID.';
    return null;
  }
  const shard = await loadShard(id);
  const entry = shard.items[id];
  if (!entry) {
    feedback.textContent = `No Retail encounter loot or guide found for item ${id}.`;
    return null;
  }
  const [name, sourceIds, record] = entry;
  feedback.textContent = name;
  return { id, name: feedback.textContent, href: itemRecordPath(id),
    source: shard.encounters[sourceIds[0]], record };
}

function enableSuggestions(form) {
  for (const input of form.querySelectorAll('input')) {
    const list = form.querySelector(`[data-suggestions="${input.name}"]`);
    let revision = 0;
    const update = async () => {
      const current = ++revision;
      list.replaceChildren();
      const query = input.value.trim();
      if (query.length < 2 || gearItemId(query)) return;
      const names = await loadNames().catch(() => []);
      if (current !== revision) return;
      const matches = matchingLootNames(names, query).slice(0, 6);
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
      if (event.key === 'Escape') {
        revision += 1;
        list.replaceChildren();
      }
    });
  }
}

function renderSelected(item) {
  if (!item) return '';
  const link = `<a href="${escape(item.href)}">View item <span aria-hidden="true">→</span></a>`;
  const source = item.source
    ? `<p class="gear-drop">Drops from ${escape(item.source[1])} in <a href="${escape(itemEncounterPath(item.source[3], item.source[6]))}">${escape(item.source[0])}</a>.</p>`
    : '';
  return `<div class="gear-selected">${item.record ? renderGearTooltip(item.name, item.record)
    : `<section class="gear-tooltip"><h2>${escape(item.name)}</h2><p>Base stats aren’t available for this item.</p></section>`}${source}${link}</div>`;
}

async function init() {
  try {
    const form = root.querySelector('form');
    form.elements.stat.value = primaryStat;
    enableSuggestions(form);
    const [left, right] = await Promise.all(['a', 'b'].map(loadItem));
    const result = root.querySelector('[data-compare-results]');
    if (!left && !right) return;
    const single = left && !right ? left : right && !left ? right : null;
    const type = gearType(single?.record);
    const suggested = single && type
      ? (await loadNames().catch(() => [])).filter(([id, , itemType]) => id !== single.id && itemType === type)
        .sort((a, b) => {
          const [level, , , , , requires] = single.record;
          return Math.abs(a[4] - requires) - Math.abs(b[4] - requires)
            || Math.abs(a[3] - level) - Math.abs(b[3] - level);
        }).slice(0, 4)
      : [];
    result.innerHTML = `${left && right ? `${renderGearComparison(left, right, primaryStat)}
        <p class="gear-swap"><a href="${escape(compareGearPath(right.id, left.id, primaryStat))}">Swap items <span aria-hidden="true">⇄</span></a></p>
        ${primaryStat && left.record && right.record ? `<p class="gear-note">Hybrid primary stats are shown as ${gearPrimaryOptions[primaryStat]} where they apply.</p>` : ''}
        ${left.record && right.record ? '<p class="gear-note">Base armor and attributes only. Dungeon difficulty, upgrades, gems, enchants and equip effects can change what you see in game.</p>' : ''}` : ''}
      <div class="gear-pair">${[left, right].map(renderSelected).join('')}</div>
      ${suggested.length ? `<nav class="gear-suggestions-nav" aria-label="Suggested items"><h2>Other ${escape(type)} gear</h2><ul>
        ${suggested.map(([id, name]) => `<li><a href="${escape(left ? compareGearPath(left.id, id, primaryStat) : compareGearPath(id, right.id, primaryStat))}">${escape(name)}</a></li>`).join('')}
      </ul></nav>` : ''}`;
  } catch {
    root.querySelector('[data-compare-error]').textContent = 'Gear lookup is unavailable. Try again in a moment.';
  }
}

init();
