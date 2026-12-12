import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import journal from '../src/instance-journal-data.js';
import { instanceCatalog } from '../src/instances-data.js';
import { splitChartForInstanceFloor } from '../src/instances.js';
import { bossIdToSlug } from '../src/model-slugs.js';
import { gearType } from '../src/item-gear.js';
import itemGear from './item-gear-data.js';
import { itemLootDataPath, itemLootNamesPath } from '../src/item-loot.js';
import { items as itemGuides } from '../src/items-data.js';
import { itemComparePath, itemLootPath, itemsPath } from '../src/library-paths.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import { renderCataloguePage } from './catalogue-page.js';

let cachedShards;

export function itemLootShards() {
  if (cachedShards) return cachedShards;

  const maps = new Map(canonicalSocialEntries()
    .filter(entry => entry.edition === 'retail' && entry.mapSubject === entry.placeId)
    .map(entry => [entry.placeId, socialPath(entry)]));
  const encounters = [];
  const encounterIndex = new Map();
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
        encounters.push([instance.name, boss.name, floor || '', href, bossIdToSlug.get(String(boss.id)) || '']);
      }
      const index = encounterIndex.get(encounterKey);
      for (const itemId of itemIds) items.get(itemId)?.[1].add(index);
    }
  }

  const buckets = new Map();
  for (const [id, [name, sourceIds]] of items) {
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
    const gear = itemGear[id];
    bucket.items[id] = gear ? [name, indices, gear] : [name, indices];
  }

  cachedShards = new Map([...buckets].map(([path, { encounters, items }]) =>
    [path, JSON.stringify({ encounters, items })]));
  const names = new Map([...items].map(([id, [name]]) => [id, name]));
  for (const guide of itemGuides) {
    if (guide.editions.includes('retail')) names.set(guide.id, guide.name);
  }
  cachedShards.set(itemLootNamesPath, JSON.stringify(
    [...names].map(([id, name]) => {
      const gear = itemGear[id];
      return gear ? [id, name, gearType(gear), gear[0], gear[5]] : [id, name];
    }).sort((a, b) => a[1].localeCompare(b[1], 'en')),
  ));
  return cachedShards;
}

export function renderItemLootPage(origin) {
  return renderCataloguePage({
    page: 'Items',
    basePath: itemLootPath,
    localized: false,
    head: `<title>Retail loot lookup · WoWCosmos</title>
  <meta name="robots" content="noindex, follow">
  <link rel="canonical" href="${escape(new URL(itemLootPath, origin).href)}">`,
    assets: `<link rel="stylesheet" href="/src/items.css">
  <link rel="stylesheet" href="/src/item-loot.css">
  <link rel="stylesheet" href="/src/item-gear.css">
  <script type="module" src="/src/item-loot.js"></script>`,
    body: `<section class="item-loot items-explorer library-content" data-item-loot aria-labelledby="item-loot-title">
      <nav class="items-breadcrumbs" aria-label="Breadcrumb"><ol>
        <li><a href="/">WoWCosmos</a></li><li><a href="${itemsPath}">Items &amp; mounts</a></li>
        <li><span aria-current="page">Retail loot lookup</span></li>
      </ol></nav>
      <header class="item-loot-header">
        <h1 id="item-loot-title">Retail loot lookup</h1>
        <p data-loot-intro>Find dungeon and raid drops, or look up an item from the acquisition guides.</p>
        <form class="items-search" action="${itemLootPath}" method="get" role="search" aria-label="Search items and Retail loot">
          <label for="loot-item-id">Search items and Retail loot</label>
          <div class="items-search-controls">
            ${brandIcon('search', { size: 21 })}
            <input id="loot-item-id" name="q" type="search" placeholder="Item name or ID" maxlength="100" required>
            <button class="library-button" type="submit">Search <span aria-hidden="true">→</span></button>
          </div>
        </form>
      </header>
      <div data-loot-item hidden>
        <p data-loot-summary></p>
        <div data-loot-gear hidden></div>
        <div class="gear-summary-links">
          <a data-loot-compare hidden>Compare gear <span aria-hidden="true">→</span></a>
          <a data-loot-guide hidden></a>
        </div>
      </div>
      <p data-loot-status role="status"></p>
      <section data-loot-results aria-labelledby="item-loot-result-name" hidden>
        <h2 id="item-loot-result-name"></h2>
        <ul></ul>
      </section>
      <noscript><p>Enable JavaScript to look up an item.</p></noscript>
      <p class="item-loot-note"><a href="${itemComparePath}">Compare Retail armor</a></p>
      <p class="item-loot-note">Loot can vary by difficulty and patch. Seasonal and faction-only loot is excluded.</p>
    </section>`,
  });
}
