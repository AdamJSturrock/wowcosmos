import assert from 'node:assert/strict';
import test from 'node:test';
import { coversNativeViewport, loadNativeDetail, nativeCoverage, nativeDetailDensity, nativePatchDensity, nativeViewport } from '../src/retail-native-detail.js';
import { centeredView } from '../src/sphere.js';

test('the native map needs a sharper patch when close zoom still fits inside broad coverage', () => {
  const broad = [500, 300, 220, 180];
  const close = [583, 371, 23, 18];
  assert.equal(coversNativeViewport(nativeCoverage(broad), close), true);
  assert.equal(nativeDetailDensity(broad, 1200, 1000, 2), 20);
  assert.equal(nativeDetailDensity(close, 1200, 1000), 64);
  assert.equal(nativeDetailDensity(close, 1200, 1000, 2), 128);
  assert.equal(nativeDetailDensity(close, 1200, 1000, 3), 128);
});

test('nativePatchDensity reflects the 4096px texture cap so zooming in triggers a sharper patch', () => {
  const broadCoverage = [400, 200, 320, 240];
  const closeCoverage = [540, 320, 80, 60];
  const broadActual = nativePatchDensity(broadCoverage, 32);
  const closeActual = nativePatchDensity(closeCoverage, 32);
  assert.equal(broadActual, 4096 / 320);
  assert.equal(closeActual, 32);
  assert.ok(broadActual < closeActual, 'broad coverage density is clamped below close zoom target');
});

test('nativeViewport clamps off-sphere corners on ultrawide screens instead of failing to load', () => {
  const width = 2560;
  const height = 900;
  const center = [width * 0.5, height * 0.49];
  const radius = Math.min(width * 0.49, height * 0.463) * 3.15;
  const view = centeredView(600, 416, 3.15);
  const vp = nativeViewport(width, height, center, radius, view);
  assert.ok(vp, 'ultrawide viewport should still resolve a valid bounding rect');
  assert.ok(vp[2] > 0 && vp[3] > 0);
  assert.equal(nativeViewport(0, 0, [0, 0], 1, view), null);
});

test('the native detail cache does not promote the Khaz Algar overview to a close-up', async () => {
  const rect = [250, 700, 200, 120];
  const atlas = { regions: [], base: { surfaceInlays: [{ cutaway: true, rect }] } };
  assert.equal(await loadNativeDetail(atlas, rect, { cities: [] }), null);
});
