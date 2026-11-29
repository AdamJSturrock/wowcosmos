import assert from 'node:assert/strict';
import test from 'node:test';
import { editions, focusFor, regionAnchor } from '../src/editions.js';
import { chartPoint, regionChart, worldChart } from '../src/map-projection.js';
import { retailDetailReveal } from '../src/retail-overview.js';
import { initialView } from '../src/sphere.js';

test('Retail continent selections complete the shared world artwork transition', () => {
  assert.ok(initialView.scale < retailDetailReveal[0]);
  for (const id of ['northrend', 'pandaria', 'dragon-isles']) {
    const region = editions.retail.regionById.get(id);
    assert.ok(focusFor(region).scale >= retailDetailReveal[1], id);
  }
});

test('the Isle of Dorn has a surface placement separate from the Khaz Algar diagram', () => {
  const { retail } = editions;
  const khazAlgar = retail.regionById.get('khaz-algar');
  const kalimdor = retail.regionById.get('kalimdor');
  const pandaria = retail.regionById.get('pandaria');
  assert.equal(khazAlgar.surface.name, 'Isle of Dorn');
  assert.deepEqual(regionAnchor('retail', khazAlgar), chartPoint(worldChart, ...khazAlgar.surface.anchor));
  const [, north] = chartPoint(worldChart, ...khazAlgar.surface.bounds.slice(0, 2));
  assert.ok(north > chartPoint(regionChart(kalimdor), .5, 1)[1]);
  assert.ok(regionAnchor('retail', khazAlgar)[0] < regionAnchor('retail', pandaria)[0]);
  assert.ok(khazAlgar.diagram);
  assert.equal(retail.zoneById.get('hallowfall').region, 'khaz-algar');
});
