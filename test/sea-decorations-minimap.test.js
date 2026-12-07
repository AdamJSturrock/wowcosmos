import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { drawSeaIllustrations, placeSeaDecorations } from '../src/sea-illustrations.js';
import { textureBounds } from '../src/sphere.js';

const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

function createFlatSeaHarness(width = 1600, height = 900) {
  const [left, top, span, depth] = textureBounds;
  const project = (x, y) => [
    ((x - left) / span) * width,
    ((y - top) / depth) * height,
    0.9,
  ];
  const chartAt = (sx, sy) => [
    left + (sx / width) * span,
    top + (sy / height) * depth,
  ];
  const intersectsLand = () => false;
  const seas = {
    decorationPlacements: placeSeaDecorations('retail', intersectsLand),
    forbiddingBand: [0.18, 0.08],
    veiledBand: [0.82, 0.08],
  };
  return { project, chartAt, intersectsLand, seas, width, height };
}

test('drawSeaIllustrations emits turtle, compass, octopus decorations and sea labels by default and when showDecorations is true', () => {
  const { project, chartAt, intersectsLand, seas, width, height } = createFlatSeaHarness();

  const defaultSvg = drawSeaIllustrations(
    project, width, height, 1.5, 'retail', seas, null, chartAt, intersectsLand, 13,
  );
  const explicitTrueSvg = drawSeaIllustrations(
    project, width, height, 1.5, 'retail', seas, null, chartAt, intersectsLand, 13,
    { showDecorations: true },
  );

  assert.equal(defaultSvg, explicitTrueSvg);

  for (const id of ['turtle', 'compass', 'octopus']) {
    assert.match(
      explicitTrueSvg,
      new RegExp(`<image class="sea-chart-decoration" data-sea-decoration="${id}"`),
      `expected ${id} engraving in artwork mode`,
    );
  }
  assert.match(explicitTrueSvg, /THE GREAT SEA|The Great Sea/);
  assert.match(explicitTrueSvg, /THE FORBIDDING SEA/);
  assert.match(explicitTrueSvg, /THE VEILED SEA/);
  assert.match(explicitTrueSvg, /class="atlas-map-label sea-regional-name"/);
});

test('drawSeaIllustrations omits all sea-chart-decoration images when showDecorations is false while keeping sea labels', () => {
  const { project, chartAt, intersectsLand, seas, width, height } = createFlatSeaHarness();

  const svg = drawSeaIllustrations(
    project, width, height, 1.5, 'retail', seas, null, chartAt, intersectsLand, 13,
    { showDecorations: false },
  );

  assert.doesNotMatch(svg, /sea-chart-decoration/);
  assert.doesNotMatch(svg, /data-sea-decoration=/);
  assert.doesNotMatch(svg, /<image\b/);

  assert.match(svg, /THE GREAT SEA|The Great Sea/);
  assert.match(svg, /THE FORBIDDING SEA/);
  assert.match(svg, /THE VEILED SEA/);
  assert.match(svg, /class="atlas-map-label sea-regional-name"/);
});

test('globe.js suppresses sea decorations in minimap mode and wires camera-driven continent resolution', () => {
  const globeSrc = read('src/globe.js');

  // Part 1: Sea decorations hidden in minimap/satellite mode, Tel'Abim forwards satelliteMode
  assert.match(
    globeSrc,
    /drawSeaIllustrations\([^;]*\{\s*showDecorations:\s*basemap\s*!==\s*'minimap'\s*\}/s,
    'globe.js should pass { showDecorations: basemap !== \'minimap\' } to drawSeaIllustrations',
  );
  assert.match(
    globeSrc,
    /seaIslandMarker\(catalog\.telAbim\s*\|\|\s*telAbim,\s*project,\s*width,\s*height,\s*scale,\s*catalog\.layout,\s*undefined,\s*false,\s*satelliteMode\)/,
    'southSeasLandmark should forward satelliteMode to seaIslandMarker',
  );

  // Part 2: Camera-driven region resolution via rankCameraRegions for Azeroth globe minimap/DEM
  assert.match(
    globeSrc,
    /import\s*\{[^}]*\brankCameraRegions\b[^}]*\}\s*from\s*'\.\/terrain-3d\.js'/,
    'globe.js should import rankCameraRegions from ./terrain-3d.js',
  );
  assert.match(
    globeSrc,
    /rankCameraRegions\(textureView,\s*globeRegionEntries\)/,
    'globe.js should rank Azeroth globe regions against textureView',
  );
  assert.match(
    globeSrc,
    /const\s+worldMinimapRegions\s*=\s*\(basemap\s*===\s*'minimap'\s*&&\s*sharedAzerothGlobe\)\s*\?\s*globeRegionEntries\s*:\s*null/,
    'worldMinimapRegions should only be set on shared Azeroth globe in minimap mode',
  );
  assert.match(
    globeSrc,
    /regionId:\s*resolvedRegionId,\s*\n\s*regionRect:\s*resolvedRegionRect,/,
    'earth3d should receive camera-resolved regionId and regionRect',
  );
  assert.match(
    globeSrc,
    /surface\?\.sampleElevation\?\.\(\s*\n?\s*elevationRegionId\(/,
    '3D monument elevation sampling should use camera-resolved elevationRegionId',
  );

  // Shadowlands planar minimap branch must precede single activeZoneObj branch so all 5 hubs stay visible
  const slIndex = globeSrc.indexOf("else if (region.id === 'shadowlands')");
  const singleZoneIndex = globeSrc.indexOf('else if (activeZoneObj?.id && CASC_REGION_ART_SUBRECTS[activeZoneObj.id] && activeZoneObj.bounds)');
  assert.ok(slIndex > 0, 'Shadowlands planar minimap branch should exist');
  assert.ok(singleZoneIndex > slIndex, 'Shadowlands branch should run before single activeZoneObj branch so selecting one hub keeps all 5 hubs rendered');
});
