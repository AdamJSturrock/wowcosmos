import assert from 'node:assert/strict';
import test from 'node:test';
import { itemLootShards, renderItemLootPage } from '../scripts/item-loot-page.js';
import { renderItemsPage } from '../scripts/items-page.js';
import { itemLootDataPath } from '../src/item-loot.js';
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
