import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('terrain renderer registers zone overlays and the minimap basemap against the DEM rect', () => {
  const src = read('src/terrain-3d.js');
  for (const name of ['uRegionalMap', 'uLocalMap', 'uUpperMap', 'uNativeMap', 'uCityMap', 'uMinimapMap', 'uMinimapMix']) {
    assert.match(src, new RegExp(`uniform (sampler2D|float) ${name}`), `${name} declared in shader`);
    assert.ok(src.includes(`'${name}'`), `${name} location is looked up`);
  }
  // Minimap shares vDemUv so it registers exactly with the elevation data.
  assert.match(src, /texture2D\(uMinimapMap, clamp\(vDemUv/);
  // Region art rect is applied to CASC DEMs that carry no rect of their own.
  assert.match(src, /activeDem\?\.source === 'casc' && regionRect/);
});

test('basemap toggle is wired from controls through globe to the terrain draw', () => {
  assert.match(read('src/map-earth-controls.js'), /onToggleBasemap/);
  assert.match(read('src/app.js'), /onToggleBasemap/);
  const globe = read('src/globe.js');
  assert.match(globe, /function setBasemap/);
  assert.match(globe, /basemap, onDemReady/);
  assert.match(read('src/sphere-surface.js'), /basemap: earth3d\.basemap/);
});

test('minimap extractor aligns to DEM tile bounds', () => {
  const src = read('scripts/extract-minimap-tiles.mjs');
  assert.match(src, /entry\.tileBounds/);
  assert.match(src, /world\\\/minimaps/);
});
