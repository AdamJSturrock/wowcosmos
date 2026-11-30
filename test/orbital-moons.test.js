import assert from 'node:assert/strict';
import test from 'node:test';
import { moonOrbits, projectMoonOrbit } from '../src/orbital-moons.js';

test('the two systems preserve the moon counts and Nathreza has a separate sun', () => {
  const fanlin = moonOrbits('fanlindeskor', 4);
  const nathreza = moonOrbits('nathreza', 26);
  assert.equal(fanlin.filter(body => !body.sun).length, 4);
  assert.equal(nathreza.filter(body => !body.sun).length, 25);
  assert.equal(nathreza.filter(body => body.sun).length, 1);
  assert.ok(fanlin.every(orbit => {
    const { x, y, z } = projectMoonOrbit(orbit, 0);
    return z >= 0 || Math.hypot(x, y) > 1 + orbit.size;
  }));
});

test('the moonlets move through foreground and background on closed orbits', () => {
  for (const orbit of moonOrbits('nathreza', 26)) {
    const start = projectMoonOrbit(orbit, 0);
    const halfway = projectMoonOrbit(orbit, orbit.speed / 2);
    const complete = projectMoonOrbit(orbit, orbit.speed);
    for (const axis of ['x', 'y', 'z']) {
      assert.ok(Math.abs(start[axis] + halfway[axis]) < 1e-10);
      assert.ok(Math.abs(start[axis] - complete[axis]) < 1e-10);
    }
  }
});
