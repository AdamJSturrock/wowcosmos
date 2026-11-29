import assert from 'node:assert/strict';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { chartPoint, localZoneChart, regionChart, zoneAt } from '../src/map-projection.js';
import { nativeCoastRings } from '../src/retail-native-coasts.js';

const { retail } = editions;
const isles = retail.regionById.get('broken-isles');
const targets = retail.targets.get(isles.id);

test('Thunder Totem opens from Highmountain without covering the shared atlas', () => {
  const mountain = retail.zoneById.get('highmountain');
  const city = retail.zoneById.get('thunder-totem');
  assert.equal(city.chartParent, mountain.id);
  assert.equal(city.chartInset, true);
  assert.ok(mountain.chartLinks.includes(city.id));
  assert.ok(!targets.some(({ zone }) => zone.id === city.id));
  const platform = chartPoint(localZoneChart(isles, mountain), 469 / 1009, 409 / 673);
  const cityPlatform = chartPoint(localZoneChart(isles, city), 462 / 1009, 347 / 673);
  assert.ok(Math.hypot(platform[0] - cityPlatform[0], platform[1] - cityPlatform[1]) < 1e-8);
  assert.equal(zoneAt(targets, ...chartPoint(regionChart(isles), ...city.anchor))?.id, mountain.id);
  const ratio = localZoneChart(isles, city)[2] / localZoneChart(isles, mountain)[2];
  assert.ok(Math.abs(ratio - 26 / 230) < 1e-8);
});

test('Broken Isles hover rings and native tile masks share the same registration', () => {
  assert.ok(targets.length >= 7);
  for (const { zone, paths, registered } of targets) {
    const native = nativeCoastRings(zone.id, localZoneChart(isles, zone));
    assert.ok(registered && native, zone.id);
    assert.equal(native.length, paths.length, zone.id);
    native.forEach((ring, j) => ring.forEach(([x, y], i) => {
      const [expectedX, expectedY] = paths[j][i];
      assert.ok(Math.hypot(x - expectedX, y - expectedY) < 1e-8, zone.id);
    }));
  }
});
