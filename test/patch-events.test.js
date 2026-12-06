import assert from 'node:assert/strict';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { LAUNCH_EVENT_BY_ID, PATCH_EVENTS, anyLaunchEventById, evaluateLaunchEvent, resolveEventLocation } from '../src/launch-events.js';

test('patch events have unique ids and patch numbers, and resolve through anyLaunchEventById', () => {
  assert.ok(PATCH_EVENTS.length >= 26);
  const ids = new Set();
  const patches = new Set();
  for (const ev of PATCH_EVENTS) {
    assert.ok(!ids.has(ev.id) && !LAUNCH_EVENT_BY_ID.has(ev.id), `${ev.id} unique`);
    assert.ok(!patches.has(ev.patch), `patch ${ev.patch} unique`);
    ids.add(ev.id);
    patches.add(ev.patch);
    assert.equal(anyLaunchEventById(ev.id), ev);
    assert.ok(ev.title && ev.subtitle && ev.accent && ev.year);
    assert.equal(ev.phases[0].tStart, 0);
    assert.equal(ev.phases.at(-1).tEnd, 1);
  }
});

test('every patch event camera focus targets a real region/zone and resolves to a map point', () => {
  for (const ev of PATCH_EVENTS) {
    const catalog = ev.expansionId === 'classic' ? editions.classic : editions.retail;
    for (const ph of ev.phases) {
      const f = ph.cameraFocus;
      assert.ok(f.region || f.zone, `${ev.id}/${ph.id} has a target`);
      if (f.zone && ev.expansionId !== 'classic') assert.ok(catalog.zoneById.has(f.zone), `${ev.id}: zone ${f.zone} exists`);
      if (f.region && ev.expansionId !== 'classic') assert.ok(catalog.regionById.has(f.region), `${ev.id}: region ${f.region} exists`);
      assert.ok(resolveEventLocation(catalog, f), `${ev.id}/${ph.id} resolves`);
    }
    const state = evaluateLaunchEvent(ev, catalog, 0.25, 0);
    assert.equal(state.phaseIndex, 0);
    assert.equal(evaluateLaunchEvent(ev, catalog, 0.9, 0).phaseIndex, 1);
  }
});
