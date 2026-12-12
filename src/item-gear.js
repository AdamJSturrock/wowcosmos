import { escape } from './cartography.js';
import { renderItemIcon } from './item-appearance.js';
import { parseLootItemId } from './item-loot.js';
import { itemComparePath } from './library-paths.js';

const slots = { 1: 'Head', 3: 'Shoulders', 5: 'Chest', 6: 'Waist', 7: 'Legs', 8: 'Feet', 9: 'Wrist', 10: 'Hands' };
const materials = { 1: 'Cloth', 2: 'Leather', 3: 'Mail', 4: 'Plate' };
const qualities = { 2: 'Uncommon', 3: 'Rare', 4: 'Epic', 5: 'Legendary' };
const binding = {
  1: 'Binds when picked up',
  2: 'Binds when equipped',
  3: 'Binds when used',
  4: 'Quest item',
  8: 'Warbound',
  9: 'Warbound until equipped',
};
const stats = [
  [3, 'Agility'], [4, 'Strength'], [5, 'Intellect'],
  [71, 'Strength, Agility or Intellect'], [72, 'Strength or Agility'],
  [73, 'Agility or Intellect'], [74, 'Strength or Intellect'],
  [7, 'Stamina'], [32, 'Critical Strike'], [36, 'Haste'], [49, 'Mastery'],
  [40, 'Versatility'], [61, 'Speed'], [62, 'Leech'], [63, 'Avoidance'], [64, 'Indestructible'],
];

const numberFormat = new Intl.NumberFormat('en');
const primaryAttributes = {
  strength: [4, 71, 72, 74],
  agility: [3, 71, 72, 73],
  intellect: [5, 71, 73, 74],
};
const selectableStats = new Set(Object.values(primaryAttributes).flat());
export const gearPrimaryOptions = Object.fromEntries(Object.entries(primaryAttributes).map(([key, [statId]]) => [
  key, stats.find(([stat]) => stat === statId)[1],
]));

export function gearPrimaryStat(value) {
  return Object.hasOwn(primaryAttributes, value) ? value : '';
}

export function gearItemId(value) {
  const query = String(value ?? '').trim();
  const id = parseLootItemId(query);
  if (id) return id;
  const link = /^(?:item:|(?:\|c[0-9a-f]{8})?\|Hitem:)([1-9]\d{0,9})(?=[:|]|$)/i.exec(query);
  return link ? Number(link[1]) : null;
}

export function unpackGear(record) {
  if (!record) return null;
  const [level, slot, material, quality, binds, requires, armor, attributes, icon] = record;
  return { level, slot, material, quality, binds, requires, armor, attributes, icon };
}

export function compareGearPath(first, second, stat) {
  const params = new URLSearchParams();
  if (first) params.set('a', first);
  if (second) params.set('b', second);
  if (gearPrimaryStat(stat)) params.set('stat', stat);
  return params.size ? `${itemComparePath}?${params}` : itemComparePath;
}

export function gearType(record) {
  const gear = unpackGear(record);
  return gear ? `${materials[gear.material]} ${slots[gear.slot].toLowerCase()}` : '';
}

export function itemEncounterPath(map, bossId) {
  if (typeof map !== 'string' || !/^\/(?![/\\])/u.test(map)
    || !/^(?:[1-9]\d*|[a-z][a-z0-9-]*)$/u.test(String(bossId ?? ''))) return map;
  const url = new URL(map, 'https://wowcosmos.com');
  url.searchParams.set('boss', bossId);
  return url.pathname + url.search + url.hash;
}

function gearIcon(gear) {
  return gear.icon
    ? `<img class="gear-icon" src="/src/item-icon-${escape(gear.icon)}.webp" alt="" width="56" height="56" decoding="async">`
    : '';
}

function gearLevel(gear) {
  return `<p class="gear-level">Item Level ${numberFormat.format(gear.level)}</p>
    <p class="gear-quality-name">${qualities[gear.quality]} <span aria-hidden="true">·</span> Retail base item</p>`;
}

export function renderGearIdentity(name, record, titleId, icon) {
  const gear = unpackGear(record);
  return `<div class="item-gear-identity gear-quality-${gear.quality}">
    ${renderItemIcon(icon) || gearIcon(gear)}
    <div>
      <h1 id="${titleId}">${escape(name)}</h1>
      ${gearLevel(gear)}
    </div>
  </div>`;
}

export function renderGearTooltip(name, record, { showIdentity = true } = {}) {
  const gear = unpackGear(record);
  if (!gear) return '';
  const rows = stats.filter(([stat]) => gear.attributes[stat]).map(([stat, label]) =>
    `<li${stat === 7 || stat < 7 || stat >= 71 ? '' : ' class="gear-secondary"'}>+${numberFormat.format(gear.attributes[stat])} ${label}</li>`);
  return `<section class="gear-tooltip gear-quality-${gear.quality}" aria-label="${escape(name)} base item stats">
    ${showIdentity ? `<div class="gear-tooltip-header">
      ${gearIcon(gear)}
      <div><h2>${escape(name)}</h2>${gearLevel(gear)}</div>
    </div>` : ''}
    <div class="gear-slot"><span>${slots[gear.slot]}</span><span>${materials[gear.material]}</span></div>
    <ul class="gear-attributes" aria-label="Armor and attributes">
      <li>${numberFormat.format(gear.armor)} Armor</li>${rows.join('')}
    </ul>
    <div class="gear-requirements">
      ${binding[gear.binds] ? `<p>${binding[gear.binds]}</p>` : ''}
      ${gear.requires > 0 ? `<p>Requires Level ${gear.requires}</p>` : ''}
    </div>
  </section>`;
}

export function gearComparison(leftRecord, rightRecord, primaryStat) {
  const left = unpackGear(leftRecord);
  const right = unpackGear(rightRecord);
  if (!left || !right) return null;
  const comparable = left.slot === right.slot && left.material === right.material;
  const selected = gearPrimaryStat(primaryStat);
  const sumPrimary = attributes => primaryAttributes[selected].reduce((sum, id) => sum + (attributes[id] ?? 0), 0);
  const rows = [
    ['Item level', left.level, right.level],
    ['Armor', left.armor, right.armor],
    ...(selected ? [[gearPrimaryOptions[selected], sumPrimary(left.attributes), sumPrimary(right.attributes)]] : []),
    ...stats.filter(([id]) => (!selected || !selectableStats.has(id)) && (left.attributes[id] || right.attributes[id]))
      .map(([id, label]) => [label, left.attributes[id] ?? 0, right.attributes[id] ?? 0]),
  ];
  return { comparable, rows };
}

export function renderGearComparison(left, right, primaryStat) {
  const result = gearComparison(left.record, right.record, primaryStat);
  if (!result) return '';
  const { comparable, rows } = result;
  return `<div class="gear-table-wrap">
    <table class="gear-table">
      <caption>${comparable ? 'Base stat changes when you equip the second item' : 'Base stats by item'}</caption>
      <thead><tr><th scope="col">Stat</th><th scope="col">${escape(left.name)}</th><th scope="col">${escape(right.name)}</th>${comparable ? '<th scope="col">Change</th>' : ''}</tr></thead>
      <tbody>${rows.map(([label, a, b]) => {
        const delta = b - a;
        const direction = delta > 0 ? 'gain' : delta < 0 ? 'loss' : 'same';
        const change = delta > 0 ? `+${numberFormat.format(delta)}` : delta < 0 ? `−${numberFormat.format(-delta)}` : '0';
        return `<tr><th scope="row">${label}</th><td>${numberFormat.format(a)}</td><td>${numberFormat.format(b)}</td>${comparable ? `<td class="gear-${direction}">${change}</td>` : ''}</tr>`;
      }).join('')}</tbody>
    </table>
    ${comparable ? '' : '<p>Pick two items for the same slot and armor type to see swap gains and losses.</p>'}
  </div>`;
}
