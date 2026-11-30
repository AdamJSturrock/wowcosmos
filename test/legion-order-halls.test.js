import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { editions, focusFor } from '../src/editions.js';
import { availableAtExpansion, expansionById, worldsForExpansion } from '../src/expansion-timeline.js';
import { portalDestination, portalLinksFor } from '../src/world-portals.js';

const catalog = editions.retail;
const legion = expansionById.get('legion');
const warlords = expansionById.get('warlords');
const state = { catalog, edition: 'retail', expansion: legion };
const linkedFrom = (id, context = state) => portalLinksFor(context, id)
  .map(link => portalDestination(context, link)?.id).filter(Boolean);

test('Legion has twelve distinct, zoomable class hall charts with a route back', () => {
  const halls = catalog.regions.filter(region => region.orderHallClass);
  assert.equal(halls.length, 12);
  assert.equal(new Set(halls.map(hall => hall.orderHallClass)).size, 12);
  for (const hall of halls) {
    assert.ok(hall.standaloneChart, hall.id);
    assert.ok(existsSync(new URL(hall.image)), hall.id);
    assert.equal(focusFor(hall).scale, 1, hall.id);
    assert.ok(linkedFrom(hall.id).length, hall.id);
    assert.ok(availableAtExpansion(legion, hall.id), hall.id);
    assert.equal(availableAtExpansion(warlords, hall.id), false, hall.id);
  }
});

test('Stormheim’s realms, the Maelstrom hall, and Dalaran’s branches stay connected', () => {
  assert.deepEqual(linkedFrom('stormheim'), ['skyhold', 'helheim']);
  assert.deepEqual(linkedFrom('skyhold'), ['stormheim', 'helheim']);
  assert.deepEqual(linkedFrom('helheim'), ['stormheim', 'skyhold']);
  assert.deepEqual(linkedFrom('the-maelstrom'), ['heart-of-azeroth']);
  assert.deepEqual(linkedFrom('heart-of-azeroth'), ['the-maelstrom']);
  assert.deepEqual(linkedFrom('the-maelstrom-rift'), ['deepholm', 'heart-of-azeroth']);
  assert.equal(linkedFrom('dalaran-broken-isles').length, 9);
  assert.deepEqual(linkedFrom('the-maelstrom', { ...state, expansion: warlords }), []);
  for (const id of ['skyhold', 'helheim']) {
    assert.ok(worldsForExpansion(catalog, legion).includes(id));
    assert.ok(!worldsForExpansion(catalog, warlords).includes(id));
  }
});
