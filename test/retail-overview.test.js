import assert from 'node:assert/strict';
import test from 'node:test';
import { editions, focusFor, regionAnchor } from '../src/editions.js';
import { chartPoint, regionChart, worldChart } from '../src/map-projection.js';
import { editableRetailRegions, retailCoordinateExport, retailPlacementDefaults, withRetailPlacement } from '../src/retail-layout-editor.js';
import { retailDetailReveal } from '../src/retail-overview.js';
import { initialView, textureBounds, worldXNear, wrappedLayerLefts } from '../src/sphere.js';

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


test('Retail moves translate zone geometry, attached maps and exported coordinates together', () => {
  const { retail } = editions;
  const moved = withRetailPlacement(retail, { 'eastern-kingdoms': [18, -11], 'khaz-algar': [-12, 8] });
  const [before, after] = [retailCoordinateExport(retail), retailCoordinateExport(moved)];
  assert.ok(editableRetailRegions.every(id => after.regions.some(region => region.id === id)));
  for (const id of ['eastern-kingdoms', 'vashjir', 'quelthalas', 'khaz-algar']) {
    const entry = after.regions.find(region => region.id === id);
    const original = before.regions.find(region => region.id === id);
    const delta = id === 'khaz-algar' ? [-12, 8] : [18, -11];
    assert.deepEqual(entry.offset, delta);
    assert.ok(Math.abs(entry.chartBounds[0] - original.chartBounds[0] - delta[0]) < .00002);
    assert.ok(Math.abs(entry.chartBounds[1] - original.chartBounds[1] - delta[1]) < .00002);
  }
  for (const id of ['eastern-kingdoms', 'vashjir']) {
    const [x, y] = retail.targets.get(id)[0].paths[0][0];
    assert.deepEqual(moved.targets.get(id)[0].paths[0][0], [x + 18, y - 11]);
  }
  assert.deepEqual(regionChart(moved.regionById.get('khaz-algar')), regionChart(retail.regionById.get('khaz-algar')));
});


test('Cartographic and Lore defaults match the supplied coordinates and scales', () => {
  const { retail } = editions;
  const cartographic = withRetailPlacement(retail, retailPlacementDefaults('cartographic'), 'cartographic');
  const lore = withRetailPlacement(retail, retailPlacementDefaults('lore'), 'lore');
  const expected = retailCoordinateExport(cartographic).regions;
  assert.ok(expected.find(region => region.id === 'kalimdor').chartBounds.every((value, index) =>
    Math.abs(value - [-320.31941, 38.30691, 771.61889, 636.62083][index]) < .00002));
  assert.ok(Math.abs(expected.find(region => region.id === 'vashjir').longitude - 69.88986) < .00002);
  assert.equal(expected.find(region => region.id === 'vashjir').scale, 1.1);
  assert.equal(expected.find(region => region.id === 'broken-isles').scale, .8);
  const loreExport = retailCoordinateExport(lore);
  assert.equal(loreExport.layout, 'lore');
  const loreKalimdor = loreExport.regions.find(region => region.id === 'kalimdor');
  assert.ok(Math.abs(loreKalimdor.longitude + 84.55752) < .00002);
  assert.equal(loreKalimdor.scale, 1.03);
  assert.equal(loreExport.regions.find(region => region.id === 'vashjir').scale, 1.12);
  assert.equal(lore.placement.pandaria.scale, .47);
  const [originalX, originalY] = regionAnchor('retail', retail.regionById.get('eastern-kingdoms'));
  const parent = lore.regionById.get('eastern-kingdoms');
  const [movedX, movedY] = regionAnchor('retail', parent);
  const child = retail.targets.get('vashjir')[0].paths[0][0];
  const transformed = lore.targets.get('vashjir')[0].paths[0][0];
  assert.ok(Math.abs(transformed[0] - (movedX + (child[0] - originalX) * 1.12)) < .00001);
  assert.ok(Math.abs(transformed[1] - (movedY + (child[1] - originalY) * 1.12)) < .00001);
});

test('a continent crossing the texture seam paints and picks on both sides', () => {
  const [left, , span] = textureBounds;
  assert.deepEqual(wrappedLayerLefts(left - 40, 90, left, span), [left - 40, left + span - 40]);
  assert.deepEqual(wrappedLayerLefts(left + span + 10, 50, left, span), [left + span + 10 - span]);
  assert.equal(worldXNear(left + span - 7, left + 4), left + span - 7 - span);
});
