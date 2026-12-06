import assert from 'node:assert/strict';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { catalogForExpansion } from '../src/era-maps.js';
import { expansionById } from '../src/expansion-timeline.js';
import { localZoneChart } from '../src/map-projection.js';
import { nativeCoastOptions } from '../src/retail-native-coasts.js';
import { historicalTeldrassilId, teldrassilFireSite } from '../src/retail-teldrassil.js';
import { textureBounds } from '../src/sphere.js';

const retail = editions.retail;
const midnight = expansionById.get('midnight');
const bfa = expansionById.get('battle-for-azeroth');
const legion = expansionById.get('legion');

test('Teldrassil switches to burned art with Zidormi time-travel phase from Battle for Azeroth onward', () => {
  const bfaCatalog = catalogForExpansion(retail, bfa);
  const midnightCatalog = catalogForExpansion(retail, midnight);
  const legionCatalog = catalogForExpansion(retail, legion);

  for (const catalog of [bfaCatalog, midnightCatalog]) {
    const burned = catalog.zoneById.get('teldrassil');
    const restored = catalog.zoneById.get(historicalTeldrassilId);
    assert.ok(burned?.image?.endsWith('src/teldrassil-burned.webp'), 'burned Teldrassil uses charred map art');
    assert.equal(burned.chartLabel, 'The Burning');
    assert.deepEqual(burned.chartLinks, ['teldrassil', historicalTeldrassilId]);
    assert.ok(restored, 'Zidormi phase exists in BfA+ catalogs');
    assert.equal(restored.chartLabel, 'Before the Burning (Zidormi)');
    assert.equal(restored.chartParent, 'teldrassil');
    assert.match(restored.image, /141\.jpg$/);
  }

  const legionTeldrassil = legionCatalog.zoneById.get('teldrassil');
  assert.match(legionTeldrassil.image, /141\.jpg$/);
  assert.equal(legionTeldrassil.chartLabel, undefined);
  assert.equal(legionTeldrassil.chartLinks, undefined);
  assert.equal(legionCatalog.zoneById.get(historicalTeldrassilId), undefined);
});

test('teldrassilFireSite tracks Teldrassil UV bounds and respects era, edition, Zidormi phase, and Darnassus', () => {
  const [x, y, w, h] = localZoneChart(retail.regionById.get('kalimdor'), retail.zoneById.get('teldrassil'));
  const [left, top, spanW, spanH] = textureBounds;
  const site = teldrassilFireSite(retail, midnight, 'teldrassil');
  assert.ok(site);
  assert.ok(site.u > (x - left) / spanW && site.u < (x + w - left) / spanW);
  assert.ok(site.v > (y - top) / spanH && site.v < (y + h - top) / spanH);
  assert.ok(site.rx > 0 && site.ry > 0);
  assert.equal(teldrassilFireSite(retail, bfa).intensity, 1);
  assert.ok(site.intensity > 0 && site.intensity < 1);

  assert.equal(teldrassilFireSite(retail, legion), undefined);
  assert.equal(teldrassilFireSite(retail, midnight, historicalTeldrassilId), undefined);
  assert.equal(teldrassilFireSite(retail, midnight, 'teldrassil', 'darnassus'), undefined);
  assert.equal(teldrassilFireSite(editions.classic, midnight), undefined);
  assert.equal(teldrassilFireSite(editions.forever, midnight), undefined);
});

test('Zidormi Teldrassil shares the exact native coastline silhouette', () => {
  const burnedCoast = nativeCoastOptions('teldrassil', 'retail');
  const restoredCoast = nativeCoastOptions(historicalTeldrassilId, 'retail');
  assert.ok(restoredCoast?.exactAtAllZooms);
  assert.deepEqual(restoredCoast.polygons, burnedCoast.polygons);
});
