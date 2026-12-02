import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { elementalPlaneCharts, firelandsRegion } from '../src/elemental-planes.js';
import { firelandsOverview, firelandsZones } from '../src/firelands-atlas.js';
import { editions } from '../src/editions.js';
import { cosmicMapIds } from '../src/cosmic-relations.js';
import { availableAtExpansion, expansionById } from '../src/expansion-timeline.js';

test('Firelands opens from Cataclysm as a multi-zone elemental plane with four packaged zone plates', () => {
  const { retail, forever } = editions;
  const region = retail.regionById.get('firelands');
  assert.equal(region.id, firelandsRegion.id);
  assert.equal(region.image, firelandsRegion.image);
  assert.equal(region.projection, 'plane');
  assert.equal(region.world, 'elemental-plane');
  assert.equal(region.element, 'Fire');
  assert.notEqual(region.standaloneChart, true);
  assert.ok(cosmicMapIds.includes('firelands'));
  assert.equal(availableAtExpansion(expansionById.get('wrath'), 'firelands'), false);
  assert.equal(availableAtExpansion(expansionById.get('cataclysm'), 'firelands'), true);
  assert.equal(forever.regionById.has('firelands'), false);
  assert.equal(readFileSync(new URL(region.image)).toString('ascii', 8, 12), 'WEBP');
  assert.equal(readFileSync(new URL(firelandsOverview)).toString('ascii', 8, 12), 'WEBP');

  const expectedIds = ['molten-front', 'firelands-raid', 'anvil-of-conflagration', 'sulfuron-keep'];
  assert.equal(firelandsZones.length, expectedIds.length);
  assert.deepEqual(new Set(firelandsZones.map(zone => zone.id)), new Set(expectedIds));
  assert.equal(new Set(firelandsZones.map(zone => zone.image)).size, 4);
  assert.equal(new Set(firelandsZones.map(zone => zone.art)).size, 4);

  const targets = retail.targets.get('firelands');
  assert.deepEqual(new Set(targets.map(({ zone }) => zone.id)), new Set(expectedIds));

  for (const zone of firelandsZones) {
    assert.equal(zone.region, 'firelands');
    const registered = retail.zoneById.get(zone.id);
    assert.equal(registered?.id, zone.id);
    assert.equal(registered?.image, zone.image);
    assert.equal(retail.regionById.has(zone.id), false);
    assert.equal(forever.zoneById.has(zone.id), false);
    assert.ok(cosmicMapIds.includes(zone.id));
    assert.ok(Array.isArray(zone.outline) && zone.outline.length > 0 && zone.outline[0].length >= 3, zone.id);
    assert.equal(readFileSync(new URL(zone.image)).toString('ascii', 8, 12), 'WEBP');
  }
});

test('Skywall and Abyssal Maw standalone charts open from Cataclysm with distinct packaged client map plates', () => {
  const standalone = elementalPlaneCharts.filter(chart => chart.standaloneChart);
  assert.deepEqual(
    standalone.map(chart => chart.id),
    ['vortex-pinnacle', 'throne-of-the-four-winds', 'throne-of-the-tides', 'throne-of-neptulon'],
  );
  assert.equal(new Set(standalone.map(chart => chart.art)).size, 4);
  for (const chart of standalone) {
    assert.ok(cosmicMapIds.includes(chart.id));
    assert.equal(editions.retail.regionById.get(chart.id).image, chart.image);
    assert.equal(availableAtExpansion(expansionById.get('wrath'), chart.id), false);
    assert.equal(availableAtExpansion(expansionById.get('cataclysm'), chart.id), true);
    assert.equal(editions.forever.regionById.has(chart.id), false);
    assert.equal(readFileSync(new URL(chart.image)).toString('ascii', 8, 12), 'WEBP');
  }
});
