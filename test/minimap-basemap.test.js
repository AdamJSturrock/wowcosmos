import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { calibrateCascRegionRect, CASC_REGION_ART_SUBRECTS } from '../src/terrain-3d.js';

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('terrain renderer registers zone overlays and calibrated minimap basemap independently of 3D tilt', () => {
  const src = read('src/terrain-3d.js');
  for (const name of ['uRegionalMap', 'uLocalMap', 'uUpperMap', 'uNativeMap', 'uCityMap', 'uMinimapMap', 'uMinimapMix', 'uMinimapRect']) {
    assert.match(src, new RegExp(`uniform (sampler2D|float|vec4) ${name}`), `${name} declared in shader`);
    assert.ok(src.includes(`'${name}'`), `${name} location is looked up`);
  }
  // Minimap samples via independent vMinimapUv (calibrated continent rect or world composite).
  assert.match(src, /texture2D\(uMinimapMap, clamp\(vMinimapUv/);
  // CASC region rects are calibrated to exact Blizzard UiMapAssignment artwork scale.
  assert.match(src, /calibrateCascRegionRect/);
  const ekCal = calibrateCascRegionRect('eastern-kingdoms', [0.8, 0.3, 0.16, 0.48]);
  assert.ok(ekCal[2] < 0.16 && ekCal[2] > 0.08, 'Eastern Kingdoms minimap width is calibrated inside 3:2 chart');
  assert.ok(CASC_REGION_ART_SUBRECTS.kalimdor && CASC_REGION_ART_SUBRECTS['khaz-algar']);
});

test('basemap toggle works independently of 3D mode across controls, app, globe, and surface', () => {
  assert.match(read('src/map-earth-controls.js'), /onToggleBasemap/);
  const app = read('src/app.js');
  assert.match(app, /onToggleBasemap/);
  assert.doesNotMatch(app, /if \(wantMinimap.*toggle3D/, 'toggling minimap must not force 3D mode on');
  const globe = read('src/globe.js');
  assert.match(globe, /function setBasemap/);
  assert.match(globe, /basemap === 'minimap'/);
  assert.match(read('src/sphere-surface.js'), /earth3d\.basemap === 'minimap'/);
});

test('minimap extractor aligns to DEM tile bounds and feathers ocean edges', () => {
  const src = read('scripts/extract-minimap-tiles.mjs');
  assert.match(src, /entry\.tileBounds/);
  assert.match(src, /world\\\/minimaps/);
  assert.match(src, /featherMinimapOcean/);
});
