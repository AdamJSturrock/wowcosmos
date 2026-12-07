import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  PLAYABLE_SHIPS,
  STAR_SYSTEMS,
  MISSIONS,
  ENEMY_SHIP_MODELS,
  getShipById,
  getSystemById,
  getAllBodies,
} from '../src/space-sim/cosmos-data.js';
import { createFlightController, computeLeadPosition } from '../src/space-sim/flight-physics.js';
import { SYSTEM_MUSIC_TRACKS } from '../src/space-sim/audio.js';
import { renderSpacePage } from '../scripts/space-page.js';
import * as THREE from '../src/vendor/space-3d-engine.min.js';

test('Space Sim catalog defines 8 playable ships, 7+ star systems, 35+ worlds, and valid local assets', () => {
  assert.ok(PLAYABLE_SHIPS.length >= 8);
  assert.ok(STAR_SYSTEMS.length >= 7, `Expected 7+ star systems, got ${STAR_SYSTEMS.length}`);
  const bodies = getAllBodies();
  assert.ok(bodies.length >= 35, `Expected 35+ celestial bodies, got ${bodies.length}`);
  assert.ok(MISSIONS.length >= 6);

  // Required signature ships & exact Xenedar forward-axis alignment (+PI/2 maps +X prow -> -Z forward)
  assert.ok(getShipById('the-vindicaar'));
  assert.ok(getShipById('the-fel-hammer'));
  assert.ok(getShipById('immortal-squadron-fighter'));
  assert.ok(getShipById('micronax'));
  const xenedar = getShipById('the-xenedar');
  assert.ok(xenedar);
  assert.ok(Math.abs(xenedar.modelRotationY - Math.PI / 2) < 1e-9, 'The Xenedar must rotate by +PI/2 so its +X prow faces -Z forward');

  // Azeroth + twin moons exist in starting system
  const az = getSystemById('azeroth-system');
  assert.ok(az);
  const azBodyIds = new Set(az.bodies.map((b) => b.id));
  assert.ok(azBodyIds.has('azeroth'));
  assert.ok(azBodyIds.has('white-lady'));
  assert.ok(azBodyIds.has('blue-child'));

  // Verify every local GLB, WebP texture, and MP3 music file referenced exists on disk
  for (const url of [ENEMY_SHIP_MODELS.fighter, ENEMY_SHIP_MODELS.destroyer, ENEMY_SHIP_MODELS.holoMapProp]) {
    if (url.startsWith('/src/')) {
      assert.ok(fs.existsSync(url.slice(1)), `Missing local model: ${url}`);
    }
  }
  for (const sys of STAR_SYSTEMS) {
    assert.ok(fs.existsSync(sys.musicTrack.slice(1)), `Missing music track: ${sys.musicTrack}`);
    assert.ok(SYSTEM_MUSIC_TRACKS[sys.id], `Audio map missing system: ${sys.id}`);
    for (const body of sys.bodies) {
      if (body.texture && body.texture.startsWith('/src/')) {
        assert.ok(fs.existsSync(body.texture.slice(1)), `Missing planet texture: ${body.texture}`);
      }
    }
  }
});

test('6DOF quaternion flight controller accelerates, boosts, rolls, and computes exact lead intercept', () => {
  const ship = getShipById('the-vindicaar');
  const ctrl = createFlightController(THREE, ship);
  ctrl.reset(new THREE.Vector3(0, 0, 0));

  for (let i = 0; i < 60; i++) {
    ctrl.update(1 / 60, { throttleUp: true, boost: true, rollRight: true });
  }
  assert.ok(ctrl.state.speed > 50, `Expected forward speed > 50, got ${ctrl.state.speed}`);
  assert.ok(ctrl.state.position.length() > 10, 'Ship should have moved forward');
  assert.ok(ctrl.state.boostEnergy < 100, 'Boost should consume energy');

  const lead = computeLeadPosition(
    new THREE.Vector3(0, 0, 0),
    100,
    new THREE.Vector3(0, 0, -100),
    new THREE.Vector3(20, 0, 0),
  );
  assert.ok(lead.x > 18 && lead.x < 24, `Lead intercept X expected ~20.4, got ${lead.x}`);
});

test('renderSpacePage produces valid HTML referencing painted logo and space-sim entry', () => {
  const html = renderSpacePage('https://wowcosmos.com', 'en');
  assert.match(html, /\/src\/space-sim-logo\.webp/);
  assert.match(html, /\/src\/space-sim\/main\.js/);
  assert.match(html, /\/src\/space-sim\/space-sim\.css/);
  assert.match(html, /viewport-fit=cover/);
});
