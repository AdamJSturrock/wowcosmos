import assert from 'node:assert/strict';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { LAUNCH_EVENTS, PATCH_EVENTS, resolveEventLocation } from '../src/launch-events.js';
import { chartPoint, worldChart } from '../src/map-projection.js';

const SURFACE_ISLANDS = new Set(['isle-of-dorn', 'siren-isle', 'zaralek-cavern']);

function inside(path, x, y) {
  let hit = false;
  for (let i = 0, j = path.length - 1; i < path.length; j = i++) {
    const [ax, ay] = path[i];
    const [bx, by] = path[j];
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) hit = !hit;
  }
  return hit;
}

function refs(ev) {
  const out = [];
  ev.phases.forEach((p, i) => { out.push([`phase${i}`, p.cameraFocus]); });
  for (const z of ev.zones || []) out.push([`zone:${z.id}`, z]);
  for (const r of ev.routes || []) {
    out.push([`${r.id}.from`, r.from], [`${r.id}.to`, r.to]);
    (r.waypoints || []).forEach((w, i) => out.push([`${r.id}.w${i}`, w]));
  }
  for (const m of ev.movingMonuments || []) (m.waypoints || []).forEach((w, i) => out.push([`${m.id}.w${i}`, w]));
  return out;
}

test('launch event camera focuses use real map regions and zoom in on their targets', () => {
  for (const ev of LAUNCH_EVENTS) {
    const catalog = ev.expansionId === 'classic' ? editions.classic : editions.retail;
    for (const phase of ev.phases) {
      const focus = phase.cameraFocus;
      const where = `${ev.id} ${phase.id}`;
      assert.ok(catalog.regionById.has(focus?.region), `${where} camera region exists`);
      if (focus.region !== 'the-maelstrom') {
        assert.equal(catalog.zoneById.get(focus.zone)?.region, focus.region, `${where} camera zone belongs to its region`);
        assert.ok(focus.scale >= 1.35, `${where} camera zooms in on the zone`);
      }
      assert.ok(resolveEventLocation(catalog, focus)?.every(Number.isFinite), `${where} camera resolves to a map point`);
    }
  }
});

test('every launch/patch event zone reference lands inside the zone shape the atlas actually draws', () => {
  for (const ev of [...LAUNCH_EVENTS, ...PATCH_EVENTS]) {
    const catalog = ev.expansionId === 'classic' ? editions.classic : editions.retail;
    for (const [where, loc] of refs(ev)) {
      if (!loc?.zone || SURFACE_ISLANDS.has(loc.zone)) continue;
      const zone = catalog.zoneById.get(loc.zone);
      if (!zone) continue;
      const target = catalog.targets?.get(zone.region)?.find(entry => entry.zone.id === zone.id);
      if (!target) continue;
      const point = resolveEventLocation(catalog, loc);
      assert.ok(target.paths.some(path => inside(path, point[0], point[1])), `${ev.id} ${where} (${loc.zone}) is outside its drawn zone`);
    }
  }
});

test('surface-island zones resolve onto their own island, not the underground cutaway', () => {
  const retail = editions.retail;
  const khaz = retail.regionById.get('khaz-algar');
  const dorn = resolveEventLocation(retail, { region: 'khaz-algar', zone: 'isle-of-dorn' });
  const expected = chartPoint(worldChart, ...khaz.surface.anchor);
  assert.ok(Math.hypot(dorn[0] - expected[0], dorn[1] - expected[1]) < 1, 'Isle of Dorn matches the world-map marker');
});
