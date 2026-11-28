import assert from 'node:assert/strict';
import test from 'node:test';
import { editions, focusFor } from '../src/editions.js';
import { chartPoint, regionChart, zoneAt } from '../src/map-projection.js';

test('edition catalogs keep Azeroth regions and offworld destinations distinct', () => {
  assert.deepEqual(editions.forever.worlds, ['azeroth']);
  assert.deepEqual(editions.classic.worlds, ['azeroth']);
  assert.deepEqual(editions.retail.worlds, ['azeroth', 'outland', 'draenor', 'argus']);
  for (const edition of Object.values(editions)) {
    assert.equal(edition.zoneById.size, edition.zones.length);
    for (const zone of edition.zones) {
      assert.ok(edition.regionById.has(zone.region), zone.name);
      assert.ok(zone.image, zone.name);
    }
    for (const region of edition.regions) {
      assert.ok(region.image, region.name);
      const [x, y, width, height] = regionChart(region);
      assert.ok([x, y, width, height].every(Number.isFinite) && width > 0 && height > 0, region.name);
    }
  }
  assert.notEqual(editions.forever.zoneById.get('durotar').image, editions.classic.zoneById.get('durotar').image);
  assert.equal(editions.classic.regionById.has('zephras-isle'), false);
});

test('a point at a registered zone center selects a zone and focuses the same globe', () => {
  for (const edition of Object.values(editions)) {
    const region = edition.regionById.get('kalimdor');
    const target = edition.targets.get(region.id).find(({ zone }) => zone.id === 'durotar');
    const center = chartPoint(regionChart(region), ...target.zone.anchor);
    assert.equal(zoneAt(edition.targets.get(region.id), ...center)?.id, 'durotar', edition.id);
    const zoom = focusFor(region, target.zone);
    assert.ok(Math.hypot(zoom.point[0] - center[0], zoom.point[1] - center[1]) < 1e-8);
    assert.ok(zoom.scale > focusFor(region).scale);
  }
});
