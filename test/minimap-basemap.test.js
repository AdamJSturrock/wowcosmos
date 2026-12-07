import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { calibrateCascRegionRect, CASC_REGION_ART_SUBRECTS, MINIMAP_ARTIFACT_CUTOUTS, sanitizeMinimapImage } from '../src/terrain-3d.js';
import { realmOutline } from '../src/realm-artwork.js';
import { createFlatMap } from '../src/flat-map.js';

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('terrain renderer registers zone overlays and calibrated minimap basemap independently of 3D tilt', () => {
  const src = read('src/terrain-3d.js');
  for (const name of ['uRegionalMap', 'uLocalMap', 'uUpperMap', 'uNativeMap', 'uCityMap', 'uMinimapMap', 'uMinimapMix', 'uMinimapRect']) {
    assert.match(src, new RegExp(`uniform (sampler2D|float|vec4) ${name}`), `${name} declared in shader`);
    assert.ok(src.includes(`'${name}'`), `${name} location is looked up`);
  }
  // Minimap samples via per-pixel seam-free UV reconstruction from vSourceSphere.
  assert.match(src, /varying vec3 vSourceSphere/);
  assert.match(src, /texture2D\(uMinimapMap, clamp\(miniUv/);
  // Teldrassil burning & orbital clouds render across both 3D relief and satellite basemap modes.
  assert.match(src, /uniform vec4 uTeldrassilFire/);
  assert.match(src, /uniform vec2 uOrbitalClouds/);
  // CASC region rects are calibrated to exact Blizzard UiMapAssignment artwork scale.
  assert.match(src, /calibrateCascRegionRect/);
  const ekCal = calibrateCascRegionRect('eastern-kingdoms', [0.8, 0.3, 0.16, 0.48]);
  assert.ok(ekCal[2] < 0.16 && ekCal[2] > 0.08, 'Eastern Kingdoms minimap width is calibrated inside 3:2 chart');
  assert.ok(CASC_REGION_ART_SUBRECTS.kalimdor && CASC_REGION_ART_SUBRECTS['khaz-algar']);
  assert.ok(CASC_REGION_ART_SUBRECTS.krokuun && CASC_REGION_ART_SUBRECTS['eredath-macaree'] && CASC_REGION_ART_SUBRECTS['antoran-wastes']);
  assert.ok(CASC_REGION_ART_SUBRECTS.bastion && CASC_REGION_ART_SUBRECTS.deepholm && CASC_REGION_ART_SUBRECTS.mardum);
});

test('basemap toggle works independently of 3D mode across controls, app, globe, and surface', () => {
  const controls = read('src/map-earth-controls.js');
  assert.match(controls, /onToggleBasemap/);
  assert.match(controls, /earth-icon--terrain-off/);
  assert.match(controls, /earth-icon--terrain-on/);
  assert.match(controls, /earth-icon--map-artwork/);
  assert.match(controls, /earth-icon--map-satellite/);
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
  assert.match(src, /enhanceDeepholmCavern/);
  assert.match(src, /--version/);
});

test('Deepholm satellite view clips to jagged realm outline, renders rim backdrop, and sanitizes exterior cutouts', () => {
  const deepholmPath = realmOutline('deepholm');
  assert.ok(typeof deepholmPath === 'string' && deepholmPath.startsWith('M154 362'), 'exports Deepholm SVG outline');
  assert.ok(typeof realmOutline('karesh') === 'string', 'exports K\'aresh SVG outline');
  assert.equal(realmOutline('nonexistent-realm'), null);

  // Verify globe.js forwards realmOutline + rimBackdrop into flat-map minimapOverlay
  const globe = read('src/globe.js');
  assert.match(globe, /realmOutline\(region\.id\)/);
  assert.match(globe, /region\.id === 'deepholm' \? \{ rimBackdrop: true \}/);

  // Verify sanitizeMinimapImage strips Deepholm exterior dev-tile cutouts cleanly
  assert.ok(Array.isArray(MINIMAP_ARTIFACT_CUTOUTS.deepholm));
  assert.equal(MINIMAP_ARTIFACT_CUTOUTS.deepholm.length, 4);
  const cleared = [];
  const origDoc = globalThis.document;
  const origWin = globalThis.window;
  const origPath2D = globalThis.Path2D;
  try {
    globalThis.document = {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({
          drawImage() {},
          fillRect() {},
          clearRect(x, y, w, h) { cleared.push([x, y, w, h]); },
        }),
      }),
    };
    const fakeMini = { naturalWidth: 1000, naturalHeight: 1000 };
    sanitizeMinimapImage('deepholm', fakeMini);
    assert.equal(cleared.length, 4, 'clears all 4 Deepholm exterior artifact strips');

    // Verify createFlatMap uses Path2D vector clip + rimBackdrop + bevel stroke for Deepholm satellite mode
    const ops = [];
    globalThis.window = { devicePixelRatio: 1 };
    globalThis.Path2D = class MockPath2D {
      constructor(d) { this.d = d; }
    };
    const mockCtx = {
      globalAlpha: 1,
      setTransform() {},
      clearRect() {},
      save() { ops.push('save'); },
      restore() { ops.push('restore'); },
      translate() {},
      scale() {},
      beginPath() {},
      rect() { ops.push('rect-clip'); },
      clip(path) { ops.push(path ? 'path-clip' : 'rect-clip'); },
      drawImage(img) { ops.push(img === fakeMini ? 'draw-minimap' : 'draw-rim'); },
      stroke(path) { ops.push(path ? 'stroke-bevel' : 'stroke'); },
    };
    const flat = createFlatMap({ width: 0, height: 0, getContext: () => mockCtx });
    flat.texture([{ image: { width: 1009, height: 673 }, rect: [0, 0, 100, 66] }]);
    flat.draw(800, 600, [400, 300], [50, 33], 5, 1, 0, {
      image: fakeMini,
      rect: [-3, -18, 104, 104],
      outline: deepholmPath,
      rimBackdrop: true,
    });
    assert.ok(ops.includes('path-clip'), 'clips satellite minimap to jagged realm Path2D outline');
    assert.ok(!ops.includes('rect-clip'), 'does not fall back to rectangular clip when outline is present');
    assert.ok(ops.indexOf('draw-rim') > -1 && ops.indexOf('draw-rim') < ops.indexOf('draw-minimap'), 'draws dark-slate cavern rim backdrop before satellite minimap');
    assert.ok(ops.includes('stroke-bevel'), 'strokes subtle carved stone inner-rim bevel');
  } finally {
    globalThis.document = origDoc;
    globalThis.window = origWin;
    globalThis.Path2D = origPath2D;
  }
});
