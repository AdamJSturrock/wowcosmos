import assert from 'node:assert/strict';
import test from 'node:test';
import { editions, focusFor } from '../src/editions.js';
import { retailDetailReveal } from '../src/retail-overview.js';
import { initialView } from '../src/sphere.js';

test('Retail continent selections complete the shared world artwork transition', () => {
  assert.ok(initialView.scale < retailDetailReveal[0]);
  for (const id of ['northrend', 'pandaria', 'dragon-isles']) {
    const region = editions.retail.regionById.get(id);
    assert.ok(focusFor(region).scale >= retailDetailReveal[1], id);
  }
});
