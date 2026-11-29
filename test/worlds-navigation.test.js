import assert from 'node:assert/strict';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { expansionById } from '../src/expansion-timeline.js';
import { portalDestination, portalLinksFor } from '../src/world-portals.js';
import { projectWorldLayout } from '../src/worlds-camera.js';

const home = { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0 };

test('the Worlds camera preserves home alignment and projects depth through an orbit', () => {
  const layout = { azeroth: [.5, .5, .3], argus: [.87, .16, .13], karesh: [.32, .71, .1] };
  const initial = projectWorldLayout(layout, home, 1.5);
  for (const [id, coordinates] of Object.entries(layout)) {
    assert.ok(coordinates.every((number, index) => Math.abs(number - initial[id][index]) < 1e-12));
  }
  const turned = projectWorldLayout(layout, { ...home, yaw: Math.PI, pitch: .1, zoom: 1.1 }, 1.5);
  assert.ok(turned.argus[0] < turned.azeroth[0]);
  assert.ok(turned.argus[3] > initial.argus[3]);
  assert.ok(turned.karesh[0] > turned.azeroth[0]);
  const panned = projectWorldLayout(layout, { ...home, panX: .1, panY: -.1 }, 1.5);
  assert.deepEqual(panned.azeroth.slice(0, 2), [.6, .4]);
});

const retailState = era => ({ edition: 'retail', catalog: editions.retail, expansion: expansionById.get(era) });
const entrance = (state, area) => portalLinksFor(state, area).map(link => portalDestination(state, link)).filter(Boolean);

test('the Dark Portal reaches the timeline-specific destination from both map routes', () => {
  for (const area of ['blasted-lands', 'eastern-kingdoms']) {
    assert.equal(entrance(retailState('burning-crusade'), area)[0].id, 'outland');
    assert.equal(entrance(retailState('warlords'), area)[0].id, 'draenor');
  }
});

test('Dornogal links to the canonical outdoor Tazavesh chart from The War Within onward', () => {
  assert.deepEqual(entrance(retailState('dragonflight'), 'dornogal'), []);
  const [market] = entrance(retailState('the-war-within'), 'dornogal');
  assert.deepEqual([market.kind, market.region, market.id], ['zone', 'karesh', 'tazavesh-the-veiled-market']);
  assert.equal(entrance(retailState('midnight'), market.id)[0].id, 'dornogal');
});

test('Legion and Midnight retain separate Val and Naigtal charts', () => {
  for (const destination of ['val', 'naigtal']) {
    assert.deepEqual(entrance(retailState('legion'), `invasion-${destination}`), []);
    assert.equal(entrance(retailState('midnight'), `invasion-${destination}`)[0].id, destination);
    assert.equal(entrance(retailState('midnight'), destination)[0].id, `invasion-${destination}`);
  }
});
