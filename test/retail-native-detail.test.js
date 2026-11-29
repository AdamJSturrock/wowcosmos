import assert from 'node:assert/strict';
import test from 'node:test';
import { coversNativeViewport, nativeCoverage, nativeDetailDensity } from '../src/retail-native-detail.js';

test('the native map needs a sharper patch when close zoom still fits inside broad coverage', () => {
  const broad = [500, 300, 220, 180];
  const close = [583, 371, 23, 18];
  assert.equal(coversNativeViewport(nativeCoverage(broad), close), true);
  assert.equal(nativeDetailDensity(broad, 1200, 1000, 2), 20);
  assert.equal(nativeDetailDensity(close, 1200, 1000), 64);
  assert.equal(nativeDetailDensity(close, 1200, 1000, 2), 128);
  assert.equal(nativeDetailDensity(close, 1200, 1000, 3), 128);
});
