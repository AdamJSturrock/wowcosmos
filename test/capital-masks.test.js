import assert from 'node:assert/strict';
import test from 'node:test';
import { editions, focusFor } from '../src/editions.js';
import { catalogForExpansion } from '../src/era-maps.js';
import { expansionById } from '../src/expansion-timeline.js';
import { capitalMaskBounds, capitalMaskFor, capitalMaskKey, capitalMaskRings, capitalMasks } from '../src/capital-masks.js';
import { chartPoint, localZoneChart } from '../src/map-projection.js';
import { centeredView, projectSphere } from '../src/sphere.js';

test('every capital mask has valid geometry and in-bounds coordinates', () => {
  const entries = Object.entries(capitalMasks);
  assert.ok(entries.length >= 22, `expected >= 22 capital masks, got ${entries.length}`);
  for (const [id, entry] of entries) {
    assert.ok(Array.isArray(entry.size) && entry.size.length === 2, `${id} size`);
    const [w, h] = entry.size;
    assert.ok(w > 0 && h > 0, `${id} positive size`);
    assert.ok(entry.feather > 0 && entry.feather <= 12, `${id} feather`);
    assert.ok(Array.isArray(entry.rings) && entry.rings.length > 0, `${id} rings`);
    for (const ring of entry.rings) {
      const pairs = ring.trim().split(/\s+/);
      assert.ok(pairs.length >= 4, `${id} ring has >= 4 vertices`);
      for (const pair of pairs) {
        const [x, y] = pair.split(',').map(Number);
        assert.ok(Number.isFinite(x) && Number.isFinite(y), `${id} finite coord ${pair}`);
        assert.ok(x >= 0 && x <= w && y >= 0 && y <= h, `${id} in bounds: ${pair} vs ${w}x${h}`);
      }
    }
  }
});

test('every non-detached capital across Retail eras, Classic Era, and Forever resolves a cutout mask', () => {
  const catalogs = [
    ['retail', editions.retail],
    ['retail', catalogForExpansion(editions.retail, expansionById.get('burning-crusade'))],
    ['retail', catalogForExpansion(editions.retail, expansionById.get('wrath'))],
    ['retail', catalogForExpansion(editions.retail, expansionById.get('cataclysm'))],
    ['retail', catalogForExpansion(editions.retail, expansionById.get('legion'))],
    ['retail', catalogForExpansion(editions.retail, expansionById.get('battle-for-azeroth'))],
    ['classic', editions.classic],
    ['forever', editions.forever],
  ];
  for (const [editionId, catalog] of catalogs) {
    const capitals = catalog.zones.filter(zone => zone.kind === 'capital' && !zone.detachedCityChart);
    assert.ok(capitals.length > 0, `${editionId} has capitals`);
    for (const city of capitals) {
      const region = catalog.regionById.get(city.region);
      const mask = capitalMaskFor(city, region, editionId);
      assert.ok(mask, `missing mask for ${editionId}/${catalog.era || ''}/${city.id}`);
      const bounds = capitalMaskBounds(city, region, editionId);
      assert.ok(bounds && bounds[0] < bounds[2] && bounds[1] < bounds[3], `${city.id} mask bounds`);
      const rings = capitalMaskRings(city, region, localZoneChart(region, city), editionId);
      assert.ok(rings?.length > 0, `${city.id} projected mask rings`);
    }
  }
});

test('era-divergent capitals select the matching historical artwork mask', () => {
  const tbc = catalogForExpansion(editions.retail, expansionById.get('burning-crusade'));
  const wrath = catalogForExpansion(editions.retail, expansionById.get('wrath'));
  const cata = catalogForExpansion(editions.retail, expansionById.get('cataclysm'));

  assert.equal(capitalMaskKey(editions.classic.zoneById.get('stormwind-city'), editions.classic.regionById.get('eastern-kingdoms'), 'classic'), 'stormwind-classic');
  assert.equal(capitalMaskKey(tbc.zoneById.get('stormwind-city'), tbc.regionById.get('eastern-kingdoms'), 'retail'), 'stormwind-classic');
  assert.equal(capitalMaskKey(wrath.zoneById.get('stormwind-city'), wrath.regionById.get('eastern-kingdoms'), 'retail'), 'stormwind-wrath');
  assert.equal(capitalMaskKey(editions.forever.zoneById.get('stormwind'), editions.forever.regionById.get('eastern-kingdoms'), 'forever'), 'stormwind-wrath');
  assert.equal(capitalMaskKey(cata.zoneById.get('stormwind-city'), cata.regionById.get('eastern-kingdoms'), 'retail'), 'stormwind-retail');
  assert.equal(capitalMaskKey(editions.retail.zoneById.get('stormwind-city'), editions.retail.regionById.get('eastern-kingdoms'), 'retail'), 'stormwind-retail');

  assert.equal(capitalMaskKey(editions.classic.zoneById.get('orgrimmar'), editions.classic.regionById.get('kalimdor'), 'classic'), 'orgrimmar-classic');
  assert.equal(capitalMaskKey(tbc.zoneById.get('orgrimmar'), tbc.regionById.get('kalimdor'), 'retail'), 'orgrimmar-classic');
  assert.equal(capitalMaskKey(editions.retail.zoneById.get('orgrimmar'), editions.retail.regionById.get('kalimdor'), 'retail'), 'orgrimmar-retail');

  assert.equal(capitalMaskKey(editions.classic.zoneById.get('darnassus'), editions.classic.regionById.get('kalimdor'), 'classic'), 'darnassus-classic');
  assert.equal(capitalMaskKey(editions.retail.zoneById.get('darnassus'), editions.retail.regionById.get('kalimdor'), 'retail'), 'darnassus-retail');

  assert.equal(capitalMaskKey(tbc.zoneById.get('silvermoon-city'), tbc.regionById.get('eastern-kingdoms'), 'retail'), 'silvermoon-classic');
  assert.equal(capitalMaskKey(editions.retail.zoneById.get('silvermoon-city'), editions.retail.regionById.get('quelthalas'), 'retail'), 'silvermoon-midnight');
});

test('Stormshield and Warspear register inside Ashran at island scale', () => {
  const { retail } = editions;
  const draenor = retail.regionById.get('draenor');
  const ashran = retail.zoneById.get('ashran');
  const ashranFrame = localZoneChart(draenor, ashran);
  for (const id of ['stormshield', 'warspear']) {
    const city = retail.zoneById.get(id);
    assert.ok(city.bounds, `${id} has registered bounds`);
    const cityFrame = localZoneChart(draenor, city);
    const widthRatio = cityFrame[2] / ashranFrame[2];
    assert.ok(widthRatio > 0.18 && widthRatio < 0.26, `${id} width ratio ${widthRatio.toFixed(3)} fits Ashran island`);
    assert.ok(cityFrame[0] >= ashranFrame[0] && cityFrame[0] + cityFrame[2] <= ashranFrame[0] + ashranFrame[2], `${id} inside Ashran X`);
    assert.ok(focusFor(draenor, city).scale > 15, `${id} focus zooms tightly onto island`);
  }
});

test('Classic Era and Forever capitals preserve true UiMapAssignment scale and native 3:2 aspect', () => {
  for (const [editionId, cityId, parentId, minRatio, maxRatio] of [
    ['classic', 'stormwind-city', 'elwynn-forest', 0.36, 0.41],
    ['classic', 'undercity', 'tirisfal-glades', 0.20, 0.23],
    ['classic', 'orgrimmar', 'durotar', 0.25, 0.28],
    ['classic', 'thunder-bluff', 'mulgore', 0.19, 0.22],
    ['forever', 'stormwind', 'elwynn-forest', 0.47, 0.53],
    ['forever', 'undercity', 'tirisfal-glades', 0.20, 0.23],
  ]) {
    const catalog = editions[editionId];
    const city = catalog.zoneById.get(cityId);
    const parent = catalog.zoneById.get(parentId);
    const region = catalog.regionById.get(city.region);
    const cFrame = localZoneChart(region, city);
    const pFrame = localZoneChart(region, parent);
    const ratio = cFrame[2] / pFrame[2];
    assert.ok(ratio >= minRatio && ratio <= maxRatio, `${editionId}/${cityId} width ratio ${ratio.toFixed(3)} in [${minRatio}, ${maxRatio}]`);
    const pt = chartPoint(cFrame, .5, .5);
    const view = centeredView(...pt, 1);
    const [l] = projectSphere(...chartPoint(cFrame, 0, .5), view);
    const [r] = projectSphere(...chartPoint(cFrame, 1, .5), view);
    const [, t] = projectSphere(...chartPoint(cFrame, .5, 0), view);
    const [, b] = projectSphere(...chartPoint(cFrame, .5, 1), view);
    assert.ok(Math.abs((r - l) / (t - b) - 1.5) < 0.02, `${editionId}/${cityId} maintains 3:2 aspect`);
  }
});
