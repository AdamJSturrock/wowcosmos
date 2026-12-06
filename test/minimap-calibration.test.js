import test from 'node:test';
import assert from 'node:assert/strict';
import { editions } from '../src/editions.js';
import { regionChart } from '../src/map-projection.js';
import { CASC_REGION_ART_SUBRECTS, calibrateCascRegionRect } from '../src/terrain-3d.js';

// Pixel size of each published `elevation/<id>-minimap-v2.webp` (see models.wowcosmos.com/elevation/manifest.json).
// Update this table when a minimap is re-extracted.
const MINIMAP_SIZE = {
  'eastern-kingdoms': [2688, 3520], kalimdor: [1984, 3008], northrend: [2496, 1856], outland: [1728, 1408],
  pandaria: [1920, 1536], 'broken-isles': [1728, 1728], 'dragon-isles': [2752, 2432], 'khaz-algar': [1152, 1024],
  quelthalas: [832, 1088], 'kul-tiras': [1536, 1600], zandalar: [3072, 2880],
};
const GLOBE_CONTINENTS = ['eastern-kingdoms', 'kalimdor', 'northrend', 'pandaria', 'broken-isles', 'dragon-isles', 'kul-tiras', 'zandalar', 'quelthalas'];
const PLANAR = ['outland', 'khaz-algar'];

const aspectError = id => {
  const region = editions.retail.regionById.get(id);
  const [, , w, h] = calibrateCascRegionRect(id, regionChart(region));
  const [mw, mh] = MINIMAP_SIZE[id];
  return (w / h) / (mw / mh) - 1;
};

test('every calibrated region has a published minimap size', () => {
  for (const id of Object.keys(CASC_REGION_ART_SUBRECTS)) {
    if (id in MINIMAP_SIZE) assert.ok(editions.retail.regionById.has(id), `${id} exists in the retail catalog`);
  }
});

test('flat/planar charts keep the minimap at its true aspect ratio', () => {
  for (const id of PLANAR) assert.ok(Math.abs(aspectError(id)) < 0.02, `${id} aspect error ${aspectError(id)}`);
});

test('globe continents share one uniform horizontal squeeze, so zone outlines drift consistently, not per-continent', () => {
  const errors = GLOBE_CONTINENTS.map(aspectError);
  const mean = errors.reduce((a, b) => a + b, 0) / errors.length;
  for (const [index, error] of errors.entries()) {
    assert.ok(Math.abs(error - mean) < 0.01, `${GLOBE_CONTINENTS[index]} deviates from the shared squeeze (${error} vs ${mean})`);
  }
});
