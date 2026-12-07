import assert from 'node:assert/strict';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { LAUNCH_EVENT_BY_ID } from '../src/launch-events-data.js';
import { evaluateLaunchEvent } from '../src/launch-events.js';
import { computeLaunchEventVfxSites } from '../src/launch-event-vfx.js';
import { monumentFrameOnSphere } from '../src/world-landmark-gl.js';
import { centeredView, projectSphere } from '../src/sphere.js';

const retail = editions.retail;
const cataclysm = LAUNCH_EVENT_BY_ID.get('launch-cataclysm');
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(n => n / l); };

function deathwingAt(p) {
  const state = evaluateLaunchEvent(cataclysm, retail, p, 0);
  return state.movingMonuments.find(m => m.id === 'le-cata-deathwing');
}

test('Deathwing faces his direction of travel as projected on the globe, at every point of the flight', () => {
  for (const p of [0.5, 0.58, 0.66, 0.74, 0.82, 0.92]) {
    const dw = deathwingAt(p);
    assert.ok(dw?.placement.headingAhead && dw.placement.headingBehind, `heading points at ${p}`);
    const view = centeredView(dw.site[0], dw.site[1], 1.3);
    const frame = monumentFrameOnSphere(dw.site, view, dw.placement, 0);
    assert.ok(frame, `visible at ${p}`);
    const a = projectSphere(...dw.placement.headingAhead, view);
    const b = projectSphere(...dw.placement.headingBehind, view);
    const travel = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    // Remove the radial component so we compare tangent directions only.
    const radial = norm(frame.radial);
    const tangent = norm(travel.map((n, i) => n - dot(travel, radial) * radial[i]));
    const forward = norm(frame.forward.map((n, i) => n - dot(frame.forward, radial) * radial[i]));
    assert.ok(dot(forward, tangent) > 0.9, `model +Z follows travel at ${p} (dot ${dot(forward, tangent).toFixed(3)})`);
  }
});

test('the map routes and Deathwing pass the cinematic landmarks in the same order before Grim Batol', () => {
  const kalimdor = cataclysm.routes.find(r => r.id === 'cata-deathwing-kal-flight');
  const easternKingdoms = cataclysm.routes.find(r => r.id === 'cata-deathwing-ek-flight');
  assert.deepEqual(kalimdor.to, easternKingdoms.from);
  const stops = [kalimdor.from, ...kalimdor.waypoints, kalimdor.to, ...easternKingdoms.waypoints, easternKingdoms.to];
  assert.deepEqual(cataclysm.movingMonuments[0].waypoints.map(({ t, ...location }) => location), stops);
  assert.deepEqual(stops.map(s => s.zone).filter(Boolean), [
    'northern-barrens', 'thousand-needles', 'darkshore', 'loch-modan', 'stormwind-city', 'twilight-highlands',
  ]);
});

test('Deathwing flaps: wing parameters animate over time and are absent for static monuments', () => {
  const dw = deathwingAt(0.6);
  const view = centeredView(dw.site[0], dw.site[1], 1.3);
  const f1 = monumentFrameOnSphere(dw.site, view, dw.placement, 0);
  const f2 = monumentFrameOnSphere(dw.site, view, dw.placement, 250);
  assert.equal(f1.flap.length, 4);
  assert.ok(f1.flap[0] > 0.3, 'flap amplitude');
  assert.notEqual(f1.flap[1], f2.flap[1], 'flap phase advances with time');
  const still = monumentFrameOnSphere(dw.site, view, { ...dw.placement, flap: undefined }, 0);
  assert.equal(still.flap, null);
});

test('Deathwing’s smoke wake is blown backwards, opposite to his flight direction', () => {
  for (const p of [0.55, 0.65, 0.78]) {
    const dw = deathwingAt(p);
    const sites = computeLaunchEventVfxSites(retail, cataclysm, p, 4000).filter(s => s.kind === 'deathwing-wake');
    assert.ok(sites.length >= 2, `wake pockets at ${p}`);
    const travel = [dw.placement.headingAhead[0] - dw.placement.headingBehind[0], dw.placement.headingAhead[1] - dw.placement.headingBehind[1]];
    for (const s of sites) {
      assert.ok(s.wind, 'wind set');
      // Wind is in elliptical site space; convert back to chart space before comparing with travel.
      const windChart = [s.wind[0] * s.rx, s.wind[1] * s.ry];
      const along = windChart[0] * travel[0] / 1 + windChart[1] * travel[1] / 1;
      assert.ok(along < 0, `smoke blows against travel at ${p}`);
    }
  }
});
