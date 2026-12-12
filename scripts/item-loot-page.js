import { escape } from '../src/cartography.js';
import journal from '../src/instance-journal-data.js';
import { instanceCatalog } from '../src/instances-data.js';
import { splitChartForInstanceFloor } from '../src/instances.js';
import { bossIdToSlug } from '../src/model-slugs.js';
import { gearType } from '../src/item-gear.js';
import itemGear from './item-gear-data.js';
import itemAppearances from './item-appearance-data.js';
import { itemLootDataPath, itemLootNamesPath, normalizeLootName } from '../src/item-loot.js';
import { items as itemGuides } from '../src/items-data.js';
import { itemBrowsePath, itemComparePath, itemLootPath, itemsPath } from '../src/library-paths.js';
import { itemSearchNamePaths } from '../src/site-search.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderItemSearchForm } from './item-search-form.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';

let cachedShards;
let cachedNames;
let cachedSearchNames;

export function itemLootShards() {
  if (cachedShards) return cachedShards;

  const maps = new Map(canonicalSocialEntries()
    .filter(entry => entry.edition === 'retail' && entry.mapSubject === entry.placeId)
    .map(entry => [entry.placeId, socialPath(entry)]));
  const encounters = [];
  const encounterIndex = new Map();
  const lootByEncounter = [];
  const items = new Map(Object.entries(journal.items).map(([id, name]) => [Number(id), [name, new Set()]]));

  for (const instance of instanceCatalog) {
    const map = maps.get(instance.id);
    if (!instance.journalId || !map) continue;
    for (const boss of instance.bosses || []) {
      const itemIds = journal.entries[`${instance.journalId}:${boss.id}`]?.[0];
      if (!itemIds?.length) continue;
      const encounterKey = `${instance.journalId}:${boss.floor}:${boss.name}`;
      if (!encounterIndex.has(encounterKey)) {
        const floor = instance.floors?.length > 1 ? instance.floors.find(entry => entry.floor === boss.floor)?.name : '';
        const splitChart = splitChartForInstanceFloor(instance.id, boss.floor);
        const href = maps.get(splitChart) || map;
        encounterIndex.set(encounterKey, encounters.length);
        encounters.push([instance.name, boss.name, floor || '', href, bossIdToSlug.get(String(boss.id)) || '', [], boss.id]);
        lootByEncounter.push(new Set());
      }
      const index = encounterIndex.get(encounterKey);
      for (const itemId of itemIds) {
        if (!items.has(itemId)) continue;
        items.get(itemId)[1].add(index);
        lootByEncounter[index].add(itemId);
      }
    }
  }

  for (const guide of itemGuides) {
    if (guide.editions.includes('retail')) items.set(guide.id, [guide.name, items.get(guide.id)?.[1] ?? new Set()]);
  }

  const directory = [...items].map(([id, [name]]) => [id, name])
    .sort((a, b) => a[1].localeCompare(b[1], 'en') || a[0] - b[0]);
  const itemsByName = new Map();
  for (const record of directory) {
    const key = normalizeLootName(record[1]);
    if (!itemsByName.has(key)) itemsByName.set(key, []);
    itemsByName.get(key).push(record[0]);
  }
  for (const [index, ids] of lootByEncounter.entries()) {
    const entries = [...ids].map(id => [id, items.get(id)[0]]);
    entries.sort((a, b) => a[1].localeCompare(b[1], 'en') || a[0] - b[0]);
    const names = new Set();
    const distinct = [];
    for (const entry of entries) {
      const key = normalizeLootName(entry[1]);
      if (names.has(key)) continue;
      names.add(key);
      distinct.push(entry);
      if (distinct.length === 7) break;
    }
    encounters[index][5] = distinct;
  }

  const buckets = new Map();
  for (const [position, [id, name]] of directory.entries()) {
    const [, sourceIds] = items.get(id);
    const path = itemLootDataPath(id);
    if (!buckets.has(path)) buckets.set(path, { encounters: [], indexBySource: new Map(), items: {} });
    const bucket = buckets.get(path);
    const indices = Array.from(sourceIds, sourceId => {
      if (!bucket.indexBySource.has(sourceId)) {
        bucket.indexBySource.set(sourceId, bucket.encounters.length);
        bucket.encounters.push(encounters[sourceId]);
      }
      return bucket.indexBySource.get(sourceId);
    });
    const sameName = itemsByName.get(normalizeLootName(name)).filter(otherId => id !== otherId);
    bucket.items[id] = [name, indices, itemGear[id] ?? null, {
      position,
      previous: directory[position - 1],
      next: directory[position + 1],
      sameName,
      appearance: itemAppearances[id],
    }];
  }

  cachedShards = new Map([...buckets].map(([path, { encounters, items }]) =>
    [path, JSON.stringify({ encounters, items })]));
  cachedNames = directory.map(([id, name]) => {
    const gear = itemGear[id];
    const appearance = itemAppearances[id];
    if (appearance) return [id, name, gearType(gear), gear?.[0] ?? 0, gear?.[5] ?? 0, appearance];
    return gear ? [id, name, gearType(gear), gear[0], gear[5]] : [id, name];
  });
  cachedShards.set(itemLootNamesPath, JSON.stringify(cachedNames));
  return cachedShards;
}

export function itemSearchNameShards() {
  if (cachedSearchNames) return cachedSearchNames;
  const searchNames = new Map();
  for (const [id, name] of itemLootNames()) {
    const row = [id, name];
    for (const path of itemSearchNamePaths(name)) {
      if (!searchNames.has(path)) searchNames.set(path, []);
      searchNames.get(path).push(row);
    }
  }
  cachedSearchNames = new Map([...searchNames].map(([path, rows]) => [path, JSON.stringify(rows)]));
  return cachedSearchNames;
}

export function itemLootNames() {
  if (!cachedNames) itemLootShards();
  return cachedNames;
}

export function renderItemLootPage(origin) {
  return renderCataloguePage({
    page: 'Items',
    basePath: itemLootPath,
    localized: false,
    head: renderEditorialHead({
      origin, path: itemLootPath, title: 'Retail WoW Loot Lookup · WoWCosmos',
      description: 'Look up World of Warcraft Retail loot by item name or ID and find the dungeons, raids and bosses that drop it.',
      image: pageSocialCard(itemLootPath), noindex: true, pageType: 'SearchResultsPage',
      keywords: ['Retail loot lookup', 'WoW raid drops', 'WoW item ID'],
      breadcrumbs: [
        { name: 'WoWCosmos', path: '/' },
        { name: 'Items & mounts', path: itemsPath },
        { name: 'Retail loot lookup', path: itemLootPath },
      ],
    }),
    assets: `<link rel="stylesheet" href="/src/items.css">
  <link rel="stylesheet" href="/src/item-loot.css">
  <link rel="stylesheet" href="/src/item-appearance.css">
  <link rel="stylesheet" href="/src/item-gear.css">
  <script type="module" src="/src/item-loot.js"></script>`,
    body: `<section class="item-loot items-explorer library-content" data-item-loot aria-labelledby="item-loot-title">
      <nav class="items-breadcrumbs" aria-label="Breadcrumb"><ol>
        <li><a href="/">WoWCosmos</a></li><li><a href="${itemsPath}">Items &amp; mounts</a></li>
        <li><span aria-current="page">Retail loot lookup</span></li>
      </ol></nav>
      <header class="item-loot-header">
        <h1 id="item-loot-title">Retail loot lookup</h1>
        ${renderItemSearchForm()}
        <a class="items-hero-jump" href="${itemBrowsePath}">Browse all items <span aria-hidden="true">→</span></a>
      </header>
      <p data-loot-status role="status"></p>
      <section data-loot-results aria-labelledby="item-loot-result-name" hidden>
        <h2 id="item-loot-result-name"></h2>
        <ul class="item-loot-list"></ul>
      </section>
      <noscript><p>Enable JavaScript to look up an item.</p></noscript>
      <p class="item-loot-note"><a href="${itemComparePath}">Compare Retail armor</a></p>
    </section>`,
  });
}
