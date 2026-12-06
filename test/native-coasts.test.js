import assert from 'node:assert/strict';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { catalogForExpansion } from '../src/era-maps.js';
import { classicNativeCoasts } from '../src/classic-native-coasts.js';
import {
  coastAtEveryZoom,
  coastProfileFor,
  nativeCoastOptions,
  nativeCoastRings,
  retailNativeCoasts,
} from '../src/retail-native-coasts.js';

function assertValidCoastTable(table, label) {
  const entries = Object.entries(table);
  assert.ok(entries.length > 0, `${label} should not be empty`);
  for (const [id, entry] of entries) {
    assert.ok(Array.isArray(entry.size) && entry.size.length === 2, `${label}.${id} size`);
    const [w, h] = entry.size;
    assert.ok(w > 0 && h > 0, `${label}.${id} positive size`);
    assert.ok(Array.isArray(entry.rings) && entry.rings.length > 0, `${label}.${id} rings`);
    for (const key of ['rings', 'coast', 'water']) {
      if (!entry[key]) continue;
      assert.ok(Array.isArray(entry[key]) && entry[key].length > 0, `${label}.${id}.${key}`);
      for (const ring of entry[key]) {
        const pairs = ring.trim().split(/\s+/);
        assert.ok(pairs.length >= 3, `${label}.${id}.${key} ring has >=3 vertices`);
        for (const pair of pairs) {
          const [x, y] = pair.split(',').map(Number);
          assert.ok(Number.isFinite(x) && Number.isFinite(y), `${label}.${id}.${key} finite coord ${pair}`);
          if (key !== 'water') {
            assert.ok(x >= -1 && x <= w + 1 && y >= -1 && y <= h + 1, `${label}.${id}.${key} in bounds: ${pair} vs ${w}x${h}`);
          }
        }
      }
    }
  }
}

test('every Retail and Classic native coast profile has valid geometry and in-bounds coordinates', () => {
  assertValidCoastTable(retailNativeCoasts, 'retailNativeCoasts');
  assertValidCoastTable(classicNativeCoasts, 'classicNativeCoasts');
  assert.ok(Object.keys(retailNativeCoasts).length >= 117, 'expected >= 117 Retail coast profiles');
  assert.ok(Object.keys(classicNativeCoasts).length >= 44, 'expected >= 44 Classic/TBC/Wrath coast profiles');
});

test('all major Retail continents and Draenor/Outland zones resolve exact native coast profiles', () => {
  const { retail } = editions;
  const continents = [
    'kalimdor', 'eastern-kingdoms', 'northrend', 'pandaria',
    'broken-isles', 'kul-tiras', 'zandalar', 'dragon-isles',
    'quelthalas', 'outland', 'draenor',
  ];
  const customSurfaceHandled = new Set([
    'ahnqiraj-the-fallen-kingdom',
    'zaralek-cavern',
    'thunder-totem',
  ]);
  for (const regionId of continents) {
    const region = retail.regionById.get(regionId);
    assert.ok(region, `missing region ${regionId}`);
    const zones = retail.zones.filter(zone =>
      zone.region === regionId && zone.kind !== 'capital' && zone.kind !== 'portal'
      && zone.id !== regionId && zone.bounds && zone.image && !customSurfaceHandled.has(zone.id));
    assert.ok(zones.length > 0, `${regionId} has surface zones`);
    for (const zone of zones) {
      const profile = coastProfileFor(zone, region, 'retail');
      assert.equal(profile, 'retail', `${regionId}/${zone.id} profile`);
      const id = zone.coastId || zone.id;
      assert.ok(coastAtEveryZoom(id, profile), `${regionId}/${zone.id} exactAtAllZooms`);
      const rings = nativeCoastRings(id, [0, 0, 100, 100], 'rings', profile);
      assert.ok(rings?.length > 0, `${regionId}/${zone.id} rings`);
    }
  }
});

test('Classic, TBC, Wrath, and Cataclysm-TWW timelines resolve the right coast profiles without touching Forever', () => {
  const { retail, classic, forever } = editions;
  assert.equal(coastProfileFor({ id: 'durotar' }, forever.regionById.get('kalimdor'), 'forever'), 'none');
  assert.equal(nativeCoastOptions('durotar', 'none'), undefined);
  assert.equal(coastAtEveryZoom('durotar', 'none'), false);

  for (const regionId of ['kalimdor', 'eastern-kingdoms']) {
    const region = classic.regionById.get(regionId);
    const zones = classic.zones.filter(zone => zone.region === regionId && zone.kind !== 'capital' && zone.bounds && zone.image);
    assert.ok(zones.length > 0, `classic ${regionId} zones`);
    for (const zone of zones) {
      const profile = coastProfileFor(zone, region, 'classic');
      assert.equal(profile, 'classic');
      assert.ok(coastAtEveryZoom(zone.id, profile), `classic ${zone.id} exactAtAllZooms`);
    }
  }

  const tbc = catalogForExpansion(retail, { id: 'burning-crusade', year: 2007 });
  const tbcKal = tbc.regionById.get('kalimdor');
  assert.equal(coastProfileFor(tbc.zoneById.get('durotar'), tbcKal, 'retail'), 'classic');
  assert.ok(nativeCoastOptions('azuremyst-isle', 'classic'), 'TBC Azuremyst shares Retail coast');
  assert.ok(nativeCoastOptions('bloodmyst-isle', 'classic'), 'TBC Bloodmyst shares Retail coast');

  const wrath = catalogForExpansion(retail, { id: 'wrath', year: 2008 });
  const wrathEpl = wrath.zoneById.get('eastern-plaguelands');
  assert.equal(wrathEpl.coastId, 'eastern-plaguelands-wrath');
  assert.notEqual(
    nativeCoastOptions(wrathEpl.coastId, 'classic'),
    nativeCoastOptions('eastern-plaguelands', 'classic'),
    'Wrath Eastern Plaguelands uses its own shifted coast mask',
  );

  const cata = catalogForExpansion(retail, { id: 'cataclysm', year: 2010 });
  const cataEk = cata.regionById.get('eastern-kingdoms');
  for (const id of ['eversong-woods', 'ghostlands', 'isle-of-queldanas']) {
    const zone = cata.zoneById.get(id);
    assert.equal(coastProfileFor(zone, cataEk, 'retail'), 'classic', `Cataclysm ${id} uses TBC/Classic coast`);
    assert.ok(coastAtEveryZoom(id, 'classic'), `Cataclysm ${id} exactAtAllZooms`);
  }
  assert.equal(coastProfileFor(cata.zoneById.get('elwynn-forest'), cataEk, 'retail'), 'retail');

  const midnightQt = retail.regionById.get('quelthalas');
  assert.equal(coastProfileFor(retail.zoneById.get('eversong-woods'), midnightQt, 'retail'), 'retail');
  assert.notEqual(
    nativeCoastOptions('eversong-woods', 'retail'),
    nativeCoastOptions('eversong-woods', 'classic'),
    'Midnight and TBC Eversong Woods use distinct coast profiles',
  );
  assert.ok(nativeCoastOptions('silithus-before-the-wound', 'retail')?.exactAtAllZooms);
});

test('Wintergrasp native cutout trims outer border mountains so neighboring Northrend landmarks stay unobstructed', () => {
  const wg = nativeCoastOptions('wintergrasp', 'retail');
  assert.ok(wg?.rings?.length === 1);
  const pts = wg.rings[0].trim().split(/\s+/).map(pair => pair.split(',').map(Number));
  const xs = pts.map(([x]) => x);
  const ys = pts.map(([, y]) => y);
  assert.ok(Math.min(...xs) >= 150, 'western edge should stay inside playable Wintergrasp basin');
  assert.ok(Math.max(...xs) <= 840, 'eastern edge should not bleed over Dragonblight mountains');
  assert.ok(Math.min(...ys) >= 80, 'northern edge should stay south of Icecrown Citadel ridge');
  assert.ok(Math.max(...ys) <= 550, 'southern edge should stay north of Temple City of En\'kilah and Icemist Village');
  const southeast = pts.filter(([x]) => x >= 650);
  assert.ok(southeast.every(([, y]) => y <= 470), 'southeastern edge should not cover Dragonblight\'s Icemist Village');
});
