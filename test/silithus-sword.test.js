import assert from 'node:assert/strict';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { expansionById } from '../src/expansion-timeline.js';
import { localZoneChart } from '../src/map-projection.js';
import { paintSwordPixels, projectSilithusSword, silithusSwordSite } from '../src/silithus-sword.js';
import { centeredView, initialView } from '../src/sphere.js';

const retail = editions.retail;
const midnight = expansionById.get('midnight');

test('the sword follows the registered Wound chart and respects the timeline and phase', () => {
  const [x, y, w, h] = localZoneChart(retail.regionById.get('kalimdor'), retail.zoneById.get('silithus'));
  const site = silithusSwordSite(retail, midnight, 'silithus');
  assert.deepEqual(site, [x + .509 * w, y + .464 * h]);
  assert.deepEqual(silithusSwordSite(retail, expansionById.get('legion')), site);
  assert.equal(silithusSwordSite(retail, expansionById.get('warlords')), undefined);
  assert.equal(silithusSwordSite(retail, midnight, 'silithus-before-the-wound'), undefined);
  assert.equal(silithusSwordSite(editions.forever, midnight), undefined);
});

test('sword geometry protrudes beyond Azeroth’s limb and recedes behind the globe', () => {
  const site = silithusSwordSite(retail, midnight);
  const frame = { width: 248, height: 248, data: new Uint8ClampedArray(248 * 248 * 4) };
  const radius = 99;
  const center = [124, 124];
  const sun = [-.48, .62, .76];
  paintSwordPixels(frame, projectSilithusSword(site, initialView, sun), center, radius);
  assert.ok(frame.data.some((alpha, index) => {
    if (index % 4 !== 3 || !alpha) return false;
    const pixel = (index - 3) / 4;
    return Math.hypot(pixel % frame.width - center[0], Math.floor(pixel / frame.width) - center[1]) > radius;
  }));

  const headOn = centeredView(...site, 1);
  const farSide = { ...headOn, yaw: headOn.yaw + Math.PI, pitch: -headOn.pitch };
  assert.deepEqual(projectSilithusSword(site, farSide, sun), []);
});

test('software depth testing hides metal buried inside the ground', () => {
  const frame = { width: 100, height: 100, data: new Uint8ClampedArray(100 * 100 * 4) };
  const triangle = z => ({ points: [[-.1, -.1, z], [.1, -.1, z], [0, .1, z]], color: [240, 10, 10] });
  paintSwordPixels(frame, [triangle(.95)], [50, 50], 40);
  assert.ok(frame.data.every(value => value === 0));
  paintSwordPixels(frame, [triangle(1.05)], [50, 50], 40);
  assert.equal(frame.data[(50 * 100 + 50) * 4 + 3], 255);
});
