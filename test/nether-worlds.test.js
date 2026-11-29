import assert from 'node:assert/strict';
import test from 'node:test';
import { netherSkyBodies } from '../src/worlds-sky.js';

const roundedCenters = positions => positions.map(({ index, x, y }) => [index, Math.round(x), Math.round(y)]);

test('Nether sky hit targets retain the existing body positions on both Outland canvases', () => {
  assert.deepEqual(roundedCenters(netherSkyBodies(1100, 842)), [[0, 902, 228], [1, 167, 433], [2, 259, 646]]);
  assert.deepEqual(roundedCenters(netherSkyBodies(390, 680)), [[0, 300, 185], [1, 49, 350], [2, 81, 522]]);
  assert.deepEqual(roundedCenters(netherSkyBodies(450, 270, { overview: true })), [[0, 331, 177], [1, 104, 92], [2, 267, 192]]);
});

test('Nether sky hit targets follow yaw and pitch around the wrapped panorama', () => {
  const pose = { yaw: -.16, pitch: -.37 };
  const original = netherSkyBodies(1100, 842, pose);
  assert.deepEqual(netherSkyBodies(1100, 842, { yaw: pose.yaw + Math.PI * 2, pitch: pose.pitch - Math.PI * 2 }), original);
  const turned = netherSkyBodies(1100, 842, { yaw: pose.yaw + .30, pitch: pose.pitch + .12 });
  assert.deepEqual(turned.map(({ index }) => index), [0, 1, 2]);
  for (const [index, body] of original.entries()) {
    assert.ok(turned[index].x < body.x);
    assert.ok(turned[index].y < body.y);
  }
  assert.deepEqual(netherSkyBodies(1100, 842, { yaw: pose.yaw + Math.PI }), []);
});
