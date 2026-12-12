import assert from 'node:assert/strict';
import test from 'node:test';
import { booksById } from '../scripts/library-catalog.js';
import { coverFallbackPath, renderCoverFallbackRedirects } from '../scripts/library-cover-sources.js';

test('cover variants that were not built use a local placeholder', () => {
  const fallback = booksById.get('day-of-the-dragon');
  const optimized = booksById.get('chronicle-volume-3');
  const lines = renderCoverFallbackRedirects([fallback, optimized], new Set([optimized.id])).trim().split('\n');
  assert.deepEqual(lines, [
    `/covers/day-of-the-dragon-256.webp ${coverFallbackPath} 302`,
    `/covers/day-of-the-dragon-512.webp ${coverFallbackPath} 302`,
  ]);
  assert.equal(renderCoverFallbackRedirects([{ id: 'no-cover' }], new Set()), '');
});
