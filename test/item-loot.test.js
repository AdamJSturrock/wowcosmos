import assert from 'node:assert/strict';
import test from 'node:test';
import { itemLootShards, renderItemLootPage } from '../scripts/item-loot-page.js';
import { itemPaths, renderItemsPage } from '../scripts/items-page.js';
import { itemLootDataPath, itemLootNamesPath, matchingLootNames } from '../src/item-loot.js';
import { itemPageForId } from '../src/items-data.js';

test('Arachnofrost Vest lookup leads to its encounter, map, and dedicated item guide', () => {
  const id = 221176;
  const origin = 'https://atlas.example';
  const path = itemPageForId(id, 'retail');
  assert.equal(path, '/items/arachnofrost-vest/');
  const shard = JSON.parse(itemLootShards().get(itemLootDataPath(id)));
  const [name, [encounterIndex]] = shard.items[id];
  const [instance, boss, , map, model] = shard.encounters[encounterIndex];
  assert.equal(name, 'Arachnofrost Vest');
  assert.equal(instance, 'City of Threads');
  assert.equal(boss, 'Fangs of the Queen');
  assert.match(map, /city-of-threads/);
  assert.equal(model, 'fangs-of-the-queen');
  const detail = renderItemsPage(path, origin);
  assert.ok(detail.includes('Twins Nx and Vx'));
  assert.ok(detail.includes('/models/embed/?model=fangs-of-the-queen&amp;controls=minimal'));
  assert.ok(detail.includes(`rel="canonical" href="${origin}${path}"`));
  assert.ok(renderItemLootPage(origin).includes('data-loot-guide'));
});

test('loot search includes curated guides with no indexed encounter and normalizes apostrophes', () => {
  const shards = itemLootShards();
  const names = JSON.parse(shards.get(itemLootNamesPath));
  assert.deepEqual(matchingLootNames(names, "Mimiron's Head")[0], [45693, 'Mimiron’s Head']);
  assert.deepEqual(matchingLootNames(names, 'Thunderfury')[0], [19019, 'Thunderfury, Blessed Blade of the Windseeker']);
  assert.deepEqual(matchingLootNames(names, 'Time-Lost Proto-Drake')[0], [44168, 'Reins of the Time-Lost Proto-Drake']);
  for (const id of [19019, 44168]) {
    assert.equal(JSON.parse(shards.get(itemLootDataPath(id))).items[id], undefined);
    assert.ok(itemPageForId(id, 'retail'));
  }
});

test('Items schema follows visible guide order and references real on-page images', () => {
  const origin = 'https://atlas.example';
  for (const path of itemPaths) {
    const html = renderItemsPage(path, origin);
    const { '@graph': graph } = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    const [page, breadcrumbs, image, entity] = graph;
    assert.equal(page.url, origin + path);
    assert.equal(page.primaryImageOfPage['@id'], image['@id']);
    assert.ok(html.includes(`src="${new URL(image.contentUrl).pathname}"`));
    assert.equal(breadcrumbs.itemListElement.at(-1).item, origin + path);
    assert.equal(page.mainEntity['@id'], entity['@id']);
    if (path === '/items/') {
      assert.equal(page['@type'], 'CollectionPage');
      const visibleGuides = Array.from(html.matchAll(/class="items-card-title" href="([^"]+)"/g), match => origin + match[1]);
      assert.deepEqual(entity.itemListElement.map(row => row.item['@id']), visibleGuides);
      assert.equal(entity.numberOfItems, itemPaths.length - 1);
    } else {
      assert.equal(page['@type'], 'ItemPage');
      assert.ok(html.includes(`<dd>${entity.identifier}</dd>`));
      assert.equal(Boolean(entity.image), path !== '/items/arachnofrost-vest/');
    }
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`));
  }
});
