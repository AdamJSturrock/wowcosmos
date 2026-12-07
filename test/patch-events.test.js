import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

test('same-zone patch events merge into one primary hotspot without overlapping tags', () => {
  const ulduar = anyLaunchEventById('patch-3-1');
  assert.equal(ulduar.zones.length, 1);
  assert.equal(ulduar.zones[0].label, 'Ulduar · Patch 3.1');
  assert.equal(ulduar.zones[0].primary, true);

  for (const ev of PATCH_EVENTS) {
    const keys = new Set();
    for (const z of ev.zones) {
      const key = `${z.region || ''}:${z.zone || ''}`;
      assert.ok(!keys.has(key), `${ev.id} should not stack duplicate hotspots on ${key}`);
      keys.add(key);
    }
  }
});

test('atlas.css keeps event tag and tooltip SVG text visible when map labels are off', () => {
  const css = readFileSync(new URL('../src/atlas.css', import.meta.url), 'utf8');
  const ruleMatch = css.match(/\[data-labels="off"\][\s\S]*?\{[\s\S]*?visibility:\s*hidden;/);
  assert.ok(ruleMatch, 'expected [data-labels="off"] visibility rule in src/atlas.css');
  for (const exempt of ['.capital-pin text', '.le-tag text', '.world-landmark-tip text', '.journey-chapter-badge text']) {
    assert.ok(ruleMatch[0].includes(exempt), `expected ${exempt} to be excluded from [data-labels="off"] text hiding`);
  }
});
