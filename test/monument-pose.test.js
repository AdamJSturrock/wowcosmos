import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { monumentFrameOnPose, monumentFrameOnSphere, monumentFrameOnSlab, projectMonumentHit } from '../src/world-landmark-gl.js';
import { centeredView, projectSphere, textureBounds } from '../src/sphere.js';
import { computeTerrainCapAngle, rankCameraRegions, unprojectTiltedPoint } from '../src/terrain-3d.js';
import { SWORD_PLACEMENT } from '../src/silithus-sword.js';
import { editions } from '../src/editions.js';
import { getActiveLandmarks, landmarkChartPoint } from '../src/world-landmarks.js';
import { regionChart } from '../src/map-projection.js';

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

test('computeTerrainCapAngle covers every visible pixel even when center is offset (monument heroPos & satellite mode)', () => {
  const view = { yaw: 0, pitch: 0.895, scale: 6.4 };
  const cases = [
    ['desktop-hero', 1440, 900, [1440 * 0.35, 900 * 0.63]],
    ['ultrawide-hero', 2560, 1080, [2560 * 0.35, 1080 * 0.63]],
    ['mobile-hero', 390, 844, [390 * 0.5, 844 * 0.42]],
    ['far-offset', 1440, 900, [1440 * 0.35, 900 * 0.63 + 1800]],
  ];
  for (const [label, width, height, center] of cases) {
    for (const scale of [1, 3.4, 6.4, 12]) {
      const radius = Math.min(width, height) * 0.43 * scale;
      for (const tilt of [0, 0.5, 0.94]) {
        const capAngle = computeTerrainCapAngle(width, height, center, radius, tilt);
        let maxNeededTheta = 0;
        for (let gx = 0; gx <= 8; gx++) {
          for (let gy = 0; gy <= 8; gy++) {
            const sx = (gx / 8) * width;
            const sy = (gy / 8) * height;
            const pt = unprojectTiltedPoint(sx, sy, { width, height, center, radius, view: { ...view, scale }, tilt, bearing: 0 });
            if (!pt) continue;
            const [, , pz] = projectSphere(pt[0], pt[1], { ...view, scale });
            const theta = Math.acos(Math.max(-1, Math.min(1, pz)));
            if (theta > maxNeededTheta) maxNeededTheta = theta;
          }
        }
        assert.ok(
          capAngle >= maxNeededTheta,
          `${label} scale=${scale} tilt=${tilt}: capAngle=${capAngle.toFixed(3)} must cover maxNeededTheta=${maxNeededTheta.toFixed(3)}`,
        );
      }
    }
  }
});

test('monument focus centers camera directly on the monument with real 3D tilt so its own continent ranks first across all modes', () => {
  const retail = editions.retail;
  const toAtlasRect = region => {
    const [x, y, w, h] = regionChart(region);
    return [
      (x - textureBounds[0]) / textureBounds[2],
      (y - textureBounds[1]) / textureBounds[3],
      w / textureBounds[2],
      h / textureBounds[3],
    ];
  };
  const candidates = retail.regions
    .filter(r => r.world === 'azeroth' && !r.diagram && !r.standaloneChart && r.id !== 'quelthalas')
    .map(r => ({ regionId: r.id, rect: toAtlasRect(r) }));

  for (const era of ['wrath', 'midnight']) {
    for (const lm of getActiveLandmarks(era, { world: 'azeroth', edition: 'retail' })) {
      const site = landmarkChartPoint(retail, lm, { scale: lm.inspectCamera.scale, activeRegion: lm.region, activeZone: lm.zone });
      const focusedView = centeredView(site[0], site[1], lm.inspectCamera.scale);
      const ranked = rankCameraRegions(focusedView, candidates);
      const hit = ranked.find(r => r.regionId === lm.region);
      assert.ok(
        hit && hit.dist < 0.02,
        `${lm.id} (${era}) focused at (base.yaw, base.pitch) must sit on ${lm.region} (dist=${hit?.dist})`,
      );
      if (lm.id !== 'acherus' || lm.region !== 'broken-isles') {
        assert.equal(
          ranked[0]?.regionId,
          lm.region,
          `${lm.id} (${era}) focused at (base.yaw, base.pitch) must rank ${lm.region} first for satellite minimap & DEM (got ${ranked[0]?.regionId})`,
        );
      }
    }
  }

  const globeSrc = readFileSync(new URL('../src/globe.js', import.meta.url), 'utf8');
  const focusFn = globeSrc.slice(globeSrc.indexOf('function focusMonument('), globeSrc.indexOf('function clearMonumentFocus('));
  assert.match(focusFn, /const targetYaw = base\.yaw;/);
  assert.match(focusFn, /const targetPitch = base\.pitch;/);
  assert.match(focusFn, /tilt: targetTilt, bearing: targetBearing/);
  assert.match(focusFn, /regionId: entry\.region \|\| null/);
  assert.match(globeSrc, /monumentRegionEntry/);
  assert.doesNotMatch(focusFn, /base\.pitch - tiltRad/, 'focusMonument must use real 3D camera tilt instead of shifting pitch off the monument');
});
