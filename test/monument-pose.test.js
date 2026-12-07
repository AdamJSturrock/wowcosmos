import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { monumentFrameOnPose, monumentFrameOnSphere, monumentFrameOnSlab, projectMonumentHit } from '../src/world-landmark-gl.js';
import { projectSphere, textureBounds } from '../src/sphere.js';
import { SWORD_PLACEMENT } from '../src/silithus-sword.js';

const CENTER_SITE = [textureBounds[0] + textureBounds[2] * 0.5, textureBounds[1] + textureBounds[3] * 0.5];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = v => Math.hypot(v[0], v[1], v[2]);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

function rotPose(v, bearing, tilt) {
  const cb = Math.cos(bearing);
  const sb = Math.sin(bearing);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const bx = v[0] * cb - v[1] * sb;
  const by = v[0] * sb + v[1] * cb;
  return [bx, by * ct + v[2] * st, -by * st + v[2] * ct];
}

test('upright monuments stand strictly perpendicular to the globe in 3D and Flight Sim across all bearings', () => {
  const site = CENTER_SITE;
  const view = { yaw: 0, pitch: 0, scale: 12.5 };
  const darkPortalPlacement = { baseHeight: 0.062, tiltNorth: 0.72, tiltEast: 0, yaw: 0.18, sink: 0.08 };
  const radial = projectSphere(site[0], site[1], view);

  for (const tilt of [0.62, 0.84, 0.96]) {
    for (const bearing of [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5, 2.53]) {
      const frame = monumentFrameOnPose(site, view, {
        tilt,
        bearing,
        radius: 4750,
        height: 900,
        elevation: 0.25,
        elevationScale: 0.0028,
      }, darkPortalPlacement, 0);

      assert.ok(frame, `expected valid frame for tilt=${tilt}, bearing=${bearing}`);
      const expectedNormal = rotPose(radial, bearing, tilt);
      const alignment = dot(frame.up, expectedNormal);
      assert.ok(
        alignment > 0.9999,
        `expected upright monument to align with tilted globe normal (got dot=${alignment} at tilt=${tilt}, bearing=${bearing})`,
      );

      // Verify right-handed orthonormal basis
      assert.ok(Math.abs(len(frame.right) - 1) < 1e-6);
      assert.ok(Math.abs(len(frame.up) - 1) < 1e-6);
      assert.ok(Math.abs(len(frame.forward) - 1) < 1e-6);
      assert.ok(Math.abs(dot(frame.right, frame.up)) < 1e-6);
      assert.ok(Math.abs(dot(frame.right, frame.forward)) < 1e-6);
      assert.ok(Math.abs(dot(frame.up, frame.forward)) < 1e-6);
      const c = cross(frame.right, frame.up);
      assert.ok(dot(c, frame.forward) > 0.9999, 'basis must be right-handed');
      assert.ok(frame.perspK > 0, 'tilted pose must supply positive perspK for GPU perspective projection');
    }
  }
});

test('preserveTilt monuments (Sword of Sargeras) retain their physical diagonal stab angle in 3D/Flight Sim', () => {
  const site = CENTER_SITE;
  const view = { yaw: 0, pitch: 0, scale: 8 };
  const radial = projectSphere(site[0], site[1], view);

  for (const bearing of [0, Math.PI * 0.5, Math.PI]) {
    const frame = monumentFrameOnPose(site, view, {
      tilt: 0.96,
      bearing,
      radius: 3000,
      height: 900,
      elevation: 0,
      elevationScale: 0,
    }, SWORD_PLACEMENT, 0);

    assert.ok(frame);
    const surfaceNormal = rotPose(radial, bearing, 0.96);
    const alignment = dot(frame.up, surfaceNormal);
    // Expected cos(atan(hypot(0.34, 0.38))) ≈ 0.891
    assert.ok(alignment > 0.85 && alignment < 0.93, `expected physical diagonal stab angle, got dot=${alignment}`);
  }
});

test('2D flat Satellite view (tilt=0) preserves readability lean and rotates it to screen-up with compass bearing', () => {
  const site = CENTER_SITE;
  const view = { yaw: 0, pitch: 0, scale: 2 };
  const placement = { baseHeight: 0.06, tiltNorth: 0.72, tiltEast: 0 };

  const frameNorth = monumentFrameOnPose(site, view, { tilt: 0, bearing: 0, radius: 760, height: 900 }, placement, 0);
  assert.ok(frameNorth.up[1] > 0.5, 'at tilt=0 bearing=0, monument leans toward screen-up');
  assert.ok(Math.abs(frameNorth.up[0]) < 1e-5);
  assert.equal(frameNorth.perspK, 0);

  const frameEast = monumentFrameOnPose(site, view, { tilt: 0, bearing: Math.PI * 0.5, radius: 760, height: 900 }, placement, 0);
  assert.ok(frameEast.up[1] > 0.5, 'at tilt=0 bearing=90deg, readability lean stays screen-up instead of sideways');
  assert.ok(Math.abs(frameEast.up[0]) < 1e-5, `expected zero sideways lean, got x=${frameEast.up[0]}`);
});

test('projectMonumentHit keeps monuments ahead of the camera clickable when origin.z < -0.15 in 3D perspective', () => {
  const view = { yaw: 0, pitch: 0, scale: 4 };
  // Point north of camera center so q.z is negative (ahead toward horizon)
  const site = [CENTER_SITE[0], CENTER_SITE[1] - 110];
  const frame = monumentFrameOnPose(site, view, {
    tilt: 0.92,
    bearing: 0,
    radius: 1520,
    height: 900,
    elevation: 0,
    elevationScale: 0,
  }, { baseHeight: 0.07, tiltNorth: 0.6 }, 0);

  assert.ok(frame);
  assert.ok(frame.origin[2] < -0.15, `expected monument ahead of center with q.z < -0.15, got ${frame.origin[2]}`);
  const hit = projectMonumentHit(frame, [720, 450], 1520, 1440, 900, 0.72);
  assert.ok(hit?.visible, 'monument ahead of center on visible horizon must remain clickable');
});

test('3D terrain monument pass uses zScale=0.45 matching TERRAIN_VS_BASE depth formula', () => {
  const terrainSrc = readFileSync(new URL('../src/terrain-3d.js', import.meta.url), 'utf8');
  const surfaceSrc = readFileSync(new URL('../src/sphere-surface.js', import.meta.url), 'utf8');
  const landmarkSrc = readFileSync(new URL('../src/world-landmark-gl.js', import.meta.url), 'utf8');

  assert.match(terrainSrc, /float ndcZ = clamp\(-tz \* 0\.45, -0\.98, 0\.98\);/);
  assert.match(surfaceSrc, /monumentPass3d \?\?= createMonumentPass\(gl, compile, \{ sphereClip: false, zScale: 0\.45, premultiplied: false \}\);/);
  assert.match(landmarkSrc, /uniform float uPerspK;/);
  assert.match(landmarkSrc, /float w = 1\.0 - worldPos\.z \* uPerspK;/);
});

test('monumentFrameOnSlab stands upright on deeply tilted Outland slab (Flight Sim)', () => {
  const pitch = -1.02;
  const yaw = 0.25;
  const rotation = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
  const frame = monumentFrameOnSlab([0.1, 0.1, 0], rotation, 3.5, { baseHeight: 0.08, tiltNorth: 0.72 }, 0);
  assert.ok(frame);
  assert.ok(dot(frame.up, frame.radial) > 0.9999, 'tilted Outland slab monument must stand perpendicular to the crust');
});
