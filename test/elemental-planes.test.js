import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { elementalPlaneCharts } from '../src/elemental-planes.js';
import { editions } from '../src/editions.js';
import { cosmicMapIds } from '../src/cosmic-relations.js';
import { availableAtExpansion, expansionById } from '../src/expansion-timeline.js';

test('elemental instance charts open from Cataclysm with distinct packaged client map plates', () => {
  assert.equal(new Set(elementalPlaneCharts.map(chart => chart.art)).size, 8);
  for (const chart of elementalPlaneCharts) {
    assert.ok(cosmicMapIds.includes(chart.id));
    assert.equal(editions.retail.regionById.get(chart.id).image, chart.image);
    assert.equal(availableAtExpansion(expansionById.get('wrath'), chart.id), false);
    assert.equal(availableAtExpansion(expansionById.get('cataclysm'), chart.id), true);
    assert.equal(editions.forever.regionById.has(chart.id), false);
    assert.equal(readFileSync(new URL(chart.image)).toString('ascii', 8, 12), 'WEBP');
  }
});
