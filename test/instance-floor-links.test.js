import assert from 'node:assert/strict';
import test from 'node:test';

import { instanceFloorLinks } from '../src/instance-floor-links.js';
import { instanceById } from '../src/instances.js';

test('Lower Blackrock Spire has sourced passages across all six published floor charts', () => {
  const id = 'lower-blackrock-spire';
  const links = instanceFloorLinks(id, instanceById.get(id).floors);
  assert.equal(links.length, 8);
  const endpoints = links.flatMap(({ from, to }) => [from, to]);
  assert.deepEqual([...new Set(endpoints.map(({ floor }) => floor))].sort(), [1, 2, 3, 4, 5, 6]);
  assert.ok(endpoints.every(({ pos }) => pos.length === 2 && pos.every(value => 0 <= value && value <= 1)));
  assert.ok(links.every(({ from, to }) => from.floor !== to.floor));

  const skitterwebEntrances = links.filter(({ from, to }) => [from.floor, to.floor].sort().join('-') === '1-2');
  assert.equal(skitterwebEntrances.length, 2);
  assert.notDeepEqual(skitterwebEntrances[0].from.pos, skitterwebEntrances[1].from.pos);
});

test('floor links are absent where matching map art is unavailable or uncalibrated', () => {
  const id = 'blackwing-lair';
  const raid = instanceById.get(id);
  const classicFirstFloor = { ...raid.floors[0], image: raid.classicImage };
  const exact = instanceFloorLinks(id, raid.floors);
  assert.equal(exact.length, 3);
  assert.deepEqual(instanceFloorLinks(id, [classicFirstFloor, ...raid.floors.slice(1)]), exact.slice(1));
  assert.deepEqual(instanceFloorLinks(id, raid.floors.slice(0, 1)), []);
  assert.deepEqual(instanceFloorLinks('scholomance', instanceById.get('scholomance').floors), []);
});
