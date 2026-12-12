import assert from 'node:assert/strict';
import test from 'node:test';
import { instanceMinimapContours, traceInstanceMinimapAlpha } from '../src/instance-minimap-contours.js';

function alphaFrame(width, height, alphaAt) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) data[(y * width + x) * 4 + 3] = alphaAt(x, y);
  }
  return { data, width, height };
}

function ringPixels(rings, width, height) {
  return rings.map(ring => ring.map(([u, v]) => [Math.round(u * width), Math.round(v * height)]));
}

test('minimap alpha traces a floor and courtyard, preserving another room touching a corner', () => {
  const frame = alphaFrame(24, 24, (x, y) => {
    if (x >= 5 && x < 9 && y >= 5 && y < 9) return 0;
    if ((x >= 2 && x < 14 && y >= 2 && y < 14) || (x >= 14 && x < 21 && y >= 14 && y < 21)) return 255;
    return 0;
  });
  const rings = traceInstanceMinimapAlpha(frame);
  assert.deepEqual(ringPixels(rings, frame.width, frame.height), [
    [[2, 2], [14, 2], [14, 14], [2, 14]],
    [[5, 5], [5, 9], [9, 9], [9, 5]],
    [[14, 14], [21, 14], [21, 21], [14, 21]],
  ]);
});

test('minimap alpha keeps a real corridor and skips faint or tiny texture noise', () => {
  const frame = alphaFrame(28, 20, (x, y) => {
    if (x < 2 || y < 2) return 120;
    if (x >= 3 && x < 23 && y >= 3 && y < 8) return 255;
    if (x >= 15 && x < 23 && y >= 8 && y < 17) return 255;
    if (x === 26 && y === 18) return 255;
    return 0;
  });
  assert.deepEqual(ringPixels(traceInstanceMinimapAlpha(frame), frame.width, frame.height), [
    [[3, 3], [23, 3], [23, 17], [15, 17], [15, 8], [3, 8]],
  ]);
});

test('minimap alpha returns null for empty, opaque and unshaped rectangular art', () => {
  assert.equal(traceInstanceMinimapAlpha(alphaFrame(24, 24, () => 0)), null);
  assert.equal(traceInstanceMinimapAlpha(alphaFrame(24, 24, () => 255)), null);
  assert.equal(traceInstanceMinimapAlpha(alphaFrame(24, 24, (x, y) => x >= 4 && x < 20 && y >= 3 && y < 21 ? 255 : 0)), null);
  assert.equal(instanceMinimapContours({ complete: false, width: 24, height: 24 }), null);
});
