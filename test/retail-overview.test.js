import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { editions, focusFor, regionAnchor } from '../src/editions.js';
import { azerothOrbitalCloudMix, orbitalCloudFadeRange, retailFogBand, retailFogVisible } from '../src/sphere-surface.js';
import { chartPoint, localZoneChart, regionChart, worldChart, zoneAt } from '../src/map-projection.js';
import { editableRetailPlaces, editableRetailRegions, placementFrame, readRetailPlacement, retailCoordinateExport, retailPlacementDefaults, retailPlacementPlace, saveRetailPlacement, withRetailPlacement } from '../src/retail-layout-editor.js';
import { nativeDetailReveal } from '../src/retail-native-detail.js';
import { retailDetailReveal } from '../src/retail-overview.js';
import { indexSeaLand, seaLabelFits } from '../src/sea-illustrations.js';
import { dornCutawayReveal, khazDepthZones } from '../src/retail-dorn-surface.js';
import { dragonIslesSurface, zaralekCavern, zaralekCutawayReveal } from '../src/dragon-isles-layout.js';
import { nativeCoastRings } from '../src/retail-native-coasts.js';
import { telAbim, wanderingIsleRoute } from '../src/azeroth-islands.js';
import { centeredView, chartAxisRatio, initialView, projectSphere, textureBounds, unprojectSphere, worldXNear, wrappedLayerLefts } from '../src/sphere.js';

test('Retail continent selections complete the shared world artwork transition', () => {
  assert.ok(initialView.scale < retailDetailReveal[0]);
  for (const id of ['northrend', 'pandaria', 'dragon-isles']) {
    const region = editions.retail.regionById.get(id);
    assert.ok(focusFor(region).scale >= retailDetailReveal[1], id);
  }
});

test('Eversong Woods opens beyond the native artwork blend in both Retail layouts', () => {
  for (const layout of ['lore', 'cartographic']) {
    const catalog = withRetailPlacement(editions.retail, retailPlacementDefaults(layout), layout);
    const zone = catalog.zoneById.get('eversong-woods');
    const region = catalog.regionById.get(zone.region);
    assert.ok(focusFor(region, zone).scale > nativeDetailReveal[1], layout);
  }
});

test('the Khaz Algar cutaway is attached south of the Isle of Dorn on Azeroth', () => {
  const { retail } = editions;
  const khazAlgar = retail.regionById.get('khaz-algar');
  const kalimdor = retail.regionById.get('kalimdor');
  const pandaria = retail.regionById.get('pandaria');
  assert.equal(khazAlgar.surface.name, 'Isle of Dorn');
  assert.deepEqual(regionAnchor('retail', khazAlgar), chartPoint(worldChart, ...khazAlgar.surface.anchor));
  const [, north] = chartPoint(worldChart, ...khazAlgar.surface.bounds.slice(0, 2));
  assert.ok(north > chartPoint(regionChart(kalimdor), .5, 1)[1]);
  assert.ok(regionAnchor('retail', khazAlgar)[0] < regionAnchor('retail', pandaria)[0]);
  assert.equal(khazAlgar.projection, undefined);
  const coastSouth = chartPoint(worldChart, ...khazAlgar.surface.bounds.slice(2))[1];
  assert.ok(chartPoint(regionChart(khazAlgar), .435, .25)[1] > coastSouth);
  assert.ok(focusFor(khazAlgar).scale >= 2.65);
  assert.equal(retail.zoneById.get('hallowfall').region, 'khaz-algar');
});

test('Khaz Algar depth charts keep the overview targets and mask the detailed chart paper', () => {
  const { retail } = editions;
  const region = retail.regionById.get('khaz-algar');
  const targets = retail.targets.get(region.id);
  for (const id of ['the-ringing-deeps', 'hallowfall', 'azj-kahet', 'undermine']) {
    const target = targets.find(({ zone }) => zone.id === id);
    const frame = localZoneChart(region, target.zone);
    assert.equal(zoneAt(targets, ...chartPoint(regionChart(region), ...target.anchor))?.id, id);
    assert.equal(zoneAt(targets, ...chartPoint(frame, .5, .5), khazDepthZones)?.id, id);
    assert.equal(zoneAt([target], ...chartPoint(frame, .97, .03), khazDepthZones), undefined, id);
    assert.ok(focusFor(region, target.zone).scale > focusFor(region).scale, id);
  }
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
  const [x, y, width, height] = regionChart(retail.regionById.get('khaz-algar'));
  assert.deepEqual(regionChart(moved.regionById.get('khaz-algar')), [x - 12, y + 8, width, height]);
});


test('Cartographic and Lore defaults match the supplied coordinates and scales', () => {
  const { retail } = editions;
  const cartographic = withRetailPlacement(retail, retailPlacementDefaults('cartographic'), 'cartographic');
  const lore = withRetailPlacement(retail, retailPlacementDefaults('lore'), 'lore');
  const expected = retailCoordinateExport(cartographic).regions;
  assert.ok(expected.find(region => region.id === 'kalimdor').chartBounds.every((value, index) =>
    Math.abs(value - [-319.51687, 38.30691, 770.04528, 636.62083][index]) < .00002));
  assert.ok(Math.abs(expected.find(region => region.id === 'vashjir').longitude - 69.93013) < .00002);
  assert.equal(expected.find(region => region.id === 'vashjir').scale, 1.1);
  assert.equal(expected.find(region => region.id === 'broken-isles').scale, .8);
  const loreExport = retailCoordinateExport(lore);
  assert.equal(loreExport.layout, 'lore');
  const loreKalimdor = loreExport.regions.find(region => region.id === 'kalimdor');
  assert.equal(loreKalimdor.latitude, .72539);
  assert.equal(loreKalimdor.longitude, -84.60426);
  assert.equal(loreKalimdor.scale, 1.03);
  const loreNorthrend = loreExport.regions.find(region => region.id === 'northrend');
  assert.equal(loreNorthrend.latitude, 55.43047);
  assert.equal(loreNorthrend.longitude, -7.36885);
  assert.deepEqual(loreNorthrend.chartBounds, [342.00808, -139.47109, 416.35497, 343.86405]);
  assert.equal(loreNorthrend.scale, 1.01);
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

test('sea lettering avoids a painted island under the end of the name, including across the seam', () => {
  const [left, top, span] = textureBounds;
  const width = 40, height = 20;
  const data = new Uint8ClampedArray(width * height * 4);
  data[4 * (8 * width + 2) + 3] = 255;
  const image = { width, height, getContext: () => ({ getImageData: () => ({ data }) }) };
  const land = indexSeaLand(image, [left, top, 80, 40]);
  const chartAt = (x, y) => [x < 0 ? left + span + x : left + x, top + y];
  assert.equal(land(left + span - 10, top + 15, 16, 4), true);
  assert.equal(seaLabelFits([-32, 15, 6, 18], chartAt, land), false);
  assert.equal(seaLabelFits([-32, 32, 6, 35], chartAt, land), true);
});

test('high-latitude chart positions round trip and retain the local artwork aspect ratio', () => {
  const [left, top, , height] = textureBounds;
  for (const y of [top + 15, 416, top + height - 15]) {
    const x = left + 1;
    const view = centeredView(x, y, 1);
    const [east] = projectSphere(x + .01, y, view);
    const [, south] = projectSphere(x, y + .01, view);
    assert.ok(Math.abs(east / -south - chartAxisRatio) < .0001);
    const projected = projectSphere(x + 16, y + 20, view);
    const roundTrip = unprojectSphere(projected[0], projected[1], view);
    assert.ok(Math.abs(worldXNear(roundTrip[0], x) - x - 16) < .00001);
    assert.ok(Math.abs(roundTrip[1] - y - 20) < .00001);
  }
});


test('island placement keeps the atlas handle, chart selection and click geometry registered', () => {
  const { retail } = editions;
  const cartographic = withRetailPlacement(retail, retailPlacementDefaults('cartographic'), 'cartographic');
  const delta = [18, -11];
  const moved = withRetailPlacement(retail, {
    ...retailPlacementDefaults('cartographic'),
    'darkmoon-island': { offset: delta, scale: 1.15 },
    kezan: { offset: delta, scale: 1 },
    'tel-abim': { offset: delta, scale: 1 },
  }, 'cartographic');
  const near = (actual, expected) => actual.forEach((value, index) => assert.ok(Math.abs(value - expected[index]) < 1e-8));
  const before = focusFor(cartographic.regionById.get('darkmoon-island')).point;
  near(focusFor(moved.regionById.get('darkmoon-island')).point, [before[0] + delta[0], before[1] + delta[1]]);
  const originalKezan = placementFrame(retailPlacementPlace(cartographic, 'kezan'));
  near(placementFrame(retailPlacementPlace(moved, 'kezan')),
    [originalKezan[0] + delta[0], originalKezan[1] + delta[1], ...originalKezan.slice(2)]);
  const target = catalog => catalog.targets.get('the-maelstrom').find(entry => entry.zone.id === 'kezan').paths[0][0];
  near(target(moved), target(cartographic).map((value, index) => value + delta[index]));
  assert.deepEqual(retailCoordinateExport(moved).regions.find(region => region.id === 'tel-abim').offset, delta);
  assert.ok(!editableRetailPlaces.includes('uncharted-island'));
  assert.ok(editableRetailPlaces.includes('the-wandering-isle'));
});

test('Siren Isle sits in open sea clear of Khaz Algar depths, nearby landmasses, and the Wandering Isle circuit', () => {
  const rectGap = (a, b) => {
    const dx = Math.max(b[0] - (a[0] + a[2]), a[0] - (b[0] + b[2]), 0);
    const dy = Math.max(b[1] - (a[1] + a[3]), a[1] - (b[1] + b[3]), 0);
    return Math.hypot(dx, dy);
  };
  for (const layout of ['lore', 'cartographic']) {
    const catalog = withRetailPlacement(editions.retail, retailPlacementDefaults(layout), layout);
    const khaz = catalog.regionById.get('khaz-algar');
    const siren = catalog.zoneById.get('siren-isle');
    const frame = localZoneChart(khaz, siren);
    const focus = focusFor(khaz, siren);
    assert.ok(focus.scale > nativeDetailReveal[1], `${layout}: focus scale`);
    assert.ok(Math.abs(focus.point[0] - (frame[0] + frame[2] / 2)) < 1e-6);
    assert.ok(Math.abs(focus.point[1] - (frame[1] + frame[3] / 2)) < 1e-6);
    const sirenView = centeredView(focus.point[0], focus.point[1], focus.scale);
    const sirenScreenW = Math.abs(projectSphere(frame[0] + frame[2], focus.point[1], sirenView)[0] - projectSphere(frame[0], focus.point[1], sirenView)[0]);
    const sirenScreenH = Math.abs(projectSphere(focus.point[0], frame[1] + frame[3], sirenView)[1] - projectSphere(focus.point[0], frame[1], sirenView)[1]);
    const sirenAspect = sirenScreenW / sirenScreenH;
    assert.ok(Math.abs(sirenAspect - 672 / 572) < 0.06, `${layout}: Siren Isle projected aspect ${sirenAspect.toFixed(3)} matches 672/572`);
    for (const zone of catalog.zones.filter(z => z.region === 'khaz-algar' && z.id !== 'siren-isle')) {
      assert.ok(rectGap(frame, localZoneChart(khaz, zone)) > 20, `${layout}: gap to ${zone.id}`);
    }
    const kalimdor = catalog.regionById.get('kalimdor');
    for (const id of ['uldum', 'tanaris', 'silithus']) {
      assert.ok(rectGap(frame, localZoneChart(kalimdor, catalog.zoneById.get(id))) > 20, `${layout}: gap to ${id}`);
    }
    assert.ok(rectGap(frame, regionChart(catalog.regionById.get('pandaria'))) > 100, `${layout}: gap to pandaria`);
    const route = wanderingIsleRoute(layout).map(point => chartPoint(worldChart, ...point));
    const minLoopGap = Math.min(...route.map(([x, y]) => rectGap(frame, [x, y, 0, 0])));
    assert.ok(minLoopGap > 80, `${layout}: gap to Wandering Isle loop (${minLoopGap.toFixed(1)})`);
    const telAbimPoint = chartPoint(worldChart, ...(layout === 'cartographic' ? telAbim.cartographicAnchor : telAbim.anchor));
    assert.ok(rectGap(frame, [telAbimPoint[0], telAbimPoint[1], 0, 0]) > 80, `${layout}: gap to Tel'Abim`);
  }
});

test('Zaralek Cavern cutaway sits SE of Dragon Isles and W of Eversong Woods with true aspect and zoom reveal', () => {
  const minPolyDist = (ptsA, ptsB) => {
    let best = Infinity;
    for (const [ax, ay] of ptsA) for (const [bx, by] of ptsB) {
      const d = Math.hypot(ax - bx, ay - by);
      if (d < best) best = d;
    }
    return best;
  };
  assert.match(zaralekCavern.image, /zaralek-cavern\.webp$/);
  assert.deepEqual(zaralekCutawayReveal, dornCutawayReveal);
  assert.ok(initialView.scale < zaralekCutawayReveal[0], 'hidden at Azeroth overview');
  for (const layout of ['lore', 'cartographic']) {
    const catalog = withRetailPlacement(editions.retail, retailPlacementDefaults(layout), layout);
    const di = catalog.regionById.get('dragon-isles');
    const zaralek = catalog.zoneById.get('zaralek-cavern');
    assert.match(zaralek.image, /zaralek-cavern\.webp$/);
    assert.ok(focusFor(di).scale > zaralekCutawayReveal[0], `${layout}: Dragon Isles focus starts cutaway reveal`);
    const frame = localZoneChart(di, zaralek);
    const focus = focusFor(di, zaralek);
    assert.ok(focus.scale > nativeDetailReveal[1], `${layout}: Zaralek focus exceeds native detail threshold`);
    assert.ok(Math.abs(focus.point[0] - (frame[0] + frame[2] / 2)) < 1e-6);
    assert.ok(Math.abs(focus.point[1] - (frame[1] + frame[3] / 2)) < 1e-6);
    const zView = centeredView(focus.point[0], focus.point[1], focus.scale);
    const screenW = Math.abs(projectSphere(frame[0] + frame[2], focus.point[1], zView)[0] - projectSphere(frame[0], focus.point[1], zView)[0]);
    const screenH = Math.abs(projectSphere(focus.point[0], frame[1] + frame[3], zView)[1] - projectSphere(focus.point[0], frame[1], zView)[1]);
    const aspect = screenW / screenH;
    assert.ok(Math.abs(aspect - 552 / 630) < 0.04, `${layout}: Zaralek projected aspect ${aspect.toFixed(3)} matches 552/630`);
    const rings = nativeCoastRings('zaralek-cavern', frame);
    assert.equal(rings?.length, 1, `${layout}: exact clipped silhouette ring`);
    assert.equal(zoneAt([{ zone: zaralek, paths: rings }], ...focus.point)?.id, 'zaralek-cavern', `${layout}: center hits silhouette`);
    assert.equal(zoneAt([{ zone: zaralek, paths: rings }], frame[0] + 1, frame[1] + 1), undefined, `${layout}: parchment NW corner excluded`);
    assert.equal(zoneAt([{ zone: zaralek, paths: rings }], frame[0] + frame[2] - 1, frame[1] + frame[3] - 1), undefined, `${layout}: inset SE corner excluded`);
    const zPts = rings.flat();
    const diRect = regionChart(di);
    const diPts = dragonIslesSurface.flat().map(([u, v]) => chartPoint(diRect, u, v));
    const ewPts = catalog.targets.get('quelthalas').find(t => t.zone.id === 'eversong-woods').paths.flat();
    const qdPts = catalog.targets.get('quelthalas').find(t => t.zone.id === 'isle-of-queldanas').paths.flat();
    const tgPts = catalog.targets.get('eastern-kingdoms').find(t => t.zone.id === 'tirisfal-glades').paths.flat();
    const ktRect = regionChart(catalog.regionById.get('kul-tiras'));
    const ktPts = [[ktRect[0], ktRect[1]], [ktRect[0] + ktRect[2], ktRect[1]], [ktRect[0] + ktRect[2], ktRect[1] + ktRect[3]], [ktRect[0], ktRect[1] + ktRect[3]]];
    assert.ok(focus.point[0] > chartPoint(diRect, .5, .5)[0] && focus.point[1] > chartPoint(diRect, .5, .5)[1], `${layout}: SE of Dragon Isles`);
    assert.ok(focus.point[0] < Math.min(...ewPts.map(([x]) => x)), `${layout}: W of Eversong Woods`);
    assert.ok(minPolyDist(zPts, diPts) > 8, `${layout}: clear of Dragon Isles`);
    assert.ok(minPolyDist(zPts, ewPts) > 8, `${layout}: clear of Eversong Woods`);
    assert.ok(minPolyDist(zPts, qdPts) > 40, `${layout}: clear of Isle of Quel'Danas`);
    assert.ok(minPolyDist(zPts, tgPts) > 12, `${layout}: clear of Tirisfal Glades`);
    assert.ok(minPolyDist(zPts, ktPts) > 40, `${layout}: clear of Kul Tiras`);
  }
});

test('Azeroth orbital clouds fade cleanly on zoom and Veiled/Forbidding Sea fog shader stays WebGL1-safe', () => {
  assert.equal(azerothOrbitalCloudMix(initialView.scale), 1);
  assert.equal(azerothOrbitalCloudMix(orbitalCloudFadeRange[0]), 1);
  const mid = (orbitalCloudFadeRange[0] + orbitalCloudFadeRange[1]) / 2;
  assert.ok(azerothOrbitalCloudMix(mid) > 0.4 && azerothOrbitalCloudMix(mid) < 0.6);
  assert.equal(azerothOrbitalCloudMix(orbitalCloudFadeRange[1]), 0);
  assert.equal(azerothOrbitalCloudMix(2.5), 0);

  const band = retailFogBand(1299, -280, 447);
  assert.ok(band[1] > 0.05);
  assert.equal(retailFogVisible(Math.PI, band), true);

  const shaderSource = readFileSync(new URL('../src/sphere-surface.js', import.meta.url), 'utf8');
  assert.doesNotMatch(shaderSource, /\bfloat\s+(?:distance|cross)\s*=/, 'GLSL locals must not shadow built-in distance()/cross()');
  assert.match(shaderSource, /uniform\s+vec2\s+orbitalClouds;/);

  const worldsSource = readFileSync(new URL('../src/worlds-scene.js', import.meta.url), 'utf8');
  assert.match(worldsSource, /renderAzeroth\?\.\(globe,\s*edition,\s*yaw,\s*light,\s*time(?:,\s*pitch)?\)/);
});

test('layout edits from two tabs preserve changes to different regions', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const store = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => store.get(key), setItem: (key, value) => store.set(key, value) },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  const kalimdor = { offset: [10, 20], scale: 1.1 };
  const pandaria = { offset: [70, 80], scale: 1.2 };
  const staleDraft = readRetailPlacement('lore');
  saveRetailPlacement('lore', { kalimdor }, { merge: true });
  saveRetailPlacement('lore', { ...staleDraft, pandaria }, { merge: true });
  assert.deepEqual(readRetailPlacement('lore'), { kalimdor, pandaria });
  assert.deepEqual(readRetailPlacement('cartographic'), {});
  saveRetailPlacement('lore', {});
  assert.deepEqual(readRetailPlacement('lore'), {});
});

test('pending placement edits survive denied writes and merge with later saved changes', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const store = new Map();
  let writable = false;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => store.get(key),
      setItem(key, value) {
        if (!writable) throw new Error('Storage unavailable');
        store.set(key, value);
      },
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  const kalimdor = { offset: [10, 20], scale: 1.1 };
  const pandaria = { offset: [70, 80], scale: 1.2 };
  const northrend = { offset: [40, 60], scale: 1 };
  saveRetailPlacement('lore', { kalimdor }, { merge: true });
  assert.deepEqual(readRetailPlacement('lore'), { kalimdor });
  store.set('azeroth-atlas-retail-placement/lore', JSON.stringify({ pandaria }));
  assert.deepEqual(readRetailPlacement('lore'), { kalimdor, pandaria });
  writable = true;
  saveRetailPlacement('lore', { northrend }, { merge: true });
  assert.deepEqual(JSON.parse(store.get('azeroth-atlas-retail-placement/lore')), { kalimdor, pandaria, northrend });
});
