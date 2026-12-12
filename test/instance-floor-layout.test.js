import assert from 'node:assert/strict';
import test from 'node:test';
import { cutawaySlabDepth, cutawayWallHeight, floorStackLayout } from '../src/instance-floor-layout.js';

const planeWidth = 410;
const planeHeight = 390;
const floorCount = 6;
const dimensions = { planeWidth, planeHeight, floorCount };
const elevation = cutawayWallHeight + cutawaySlabDepth;
const radians = degrees => degrees * Math.PI / 180;

test('compact stack retains one geometry scale as pitch and spacing change', () => {
  const stage = { ...dimensions, width: 940, height: 720 };
  const shallow = floorStackLayout({ ...stage, pitch: radians(17), spacing: .85 });
  const steep = floorStackLayout({ ...stage, pitch: radians(77), spacing: .85 });
  const close = floorStackLayout({ ...stage, pitch: radians(17), spacing: .35 });
  assert.equal(shallow.scale, steep.scale);
  assert.equal(shallow.scale, close.scale);
  assert.equal(shallow.xStep, 0);
  assert.ok(shallow.yStep > steep.yStep);
  assert.ok(shallow.yStep > close.yStep);
});

test('exploded silhouettes remain separate through orbit on desktop and mobile', () => {
  for (const viewport of [{ width: 940, height: 720 }, { width: 366, height: 426 }]) {
    const { scale, xStep, yStep } = floorStackLayout({ ...dimensions, ...viewport, exploded: true, spacing: .35, pitch: radians(39) });
    const gap = Math.hypot(xStep, yStep);
    const axisX = xStep / gap;
    const axisY = -yStep / gap;
    assert.equal(xStep === 0, viewport.width < 520);

    for (let yaw = 0; yaw < 360; yaw += 10) {
      for (const pitch of [17, 39, 57, 77]) {
        const azimuth = radians(yaw);
        const angle = radians(pitch);
        const projectedWidth = planeWidth * Math.abs(axisX * Math.cos(azimuth) + axisY * Math.sin(azimuth) * Math.sin(angle));
        const projectedHeight = planeHeight * Math.abs(-axisX * Math.sin(azimuth) + axisY * Math.cos(azimuth) * Math.sin(angle));
        const wallDepth = elevation * Math.abs(axisY) * Math.cos(angle);
        assert.ok(gap > scale * (projectedWidth + projectedHeight + wallDepth), `${viewport.width}, ${yaw}, ${pitch}`);
      }
    }
  }
});

test('exploded spacing remains on stage for the largest instances', () => {
  const stack = { ...dimensions, floorCount: 17, width: 965, height: 730, exploded: true, pitch: radians(39) };
  const separated = floorStackLayout({ ...stack, spacing: 1 });
  const close = floorStackLayout({ ...stack, spacing: .35 });
  const diagonal = Math.hypot(planeWidth, planeHeight);
  assert.equal(separated.scale, close.scale);
  assert.ok(separated.xStep * 16 + separated.scale * diagonal < stack.width);
  assert.ok(separated.yStep * 16 + separated.scale * Math.hypot(diagonal, elevation) < stack.height);
  assert.ok(separated.xStep > close.xStep);
});
