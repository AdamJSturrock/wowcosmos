import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('app.js syncs mapShell.dataset.hubs and #hubs-toggle aria-pressed with state.hubs', () => {
  const appJs = read('src/app.js');

  assert.match(appJs, /const hubsToggle = document\.querySelector\('#hubs-toggle'\);/);

  const renderPageMatch = appJs.match(/function renderPage\([^)]*\)\s*\{[\s\S]*?return ready;\s*\}/);
  assert.ok(renderPageMatch, 'renderPage() exists in src/app.js');
  const renderPageBody = renderPageMatch[0];

  assert.match(renderPageBody, /renderLabels\(\);\s*mapShell\.dataset\.hubs = state\.hubs \? 'on' : 'off';/);
  assert.match(renderPageBody, /hubsToggle\?\.setAttribute\('aria-pressed', String\(state\.hubs\)\);/);

  const toggleLoopMatch = appJs.match(/for \(const key of \['faction', 'hubs', 'capitals', 'routes', 'flights'\]\)\s*\{[\s\S]*?\n\}/);
  assert.ok(toggleLoopMatch, 'layer toggle loop exists in src/app.js');
  assert.match(toggleLoopMatch[0], /control\.setAttribute\('aria-pressed', String\(state\[property\]\)\);/);
  assert.match(toggleLoopMatch[0], /if \(key === 'hubs'\) mapShell\.dataset\.hubs = state\.hubs \? 'on' : 'off';/);
});

test('atlas.css hides globe place dots when data-hubs="off" and overrides data-labels="off"', () => {
  const css = read('src/atlas.css');

  const labelsOffPinRule = '[data-labels="off"] .globe-overlay :is(.region-label-pin, .region-pin-hit)';
  const labelsOffIndex = css.indexOf(labelsOffPinRule);
  assert.ok(labelsOffIndex !== -1, 'existing [data-labels="off"] region pin rule exists');

  const hubsOffRuleMatch = css.match(/(\[data-hubs="off"\][^{]*\{[^}]*\})/);
  assert.ok(hubsOffRuleMatch, '[data-hubs="off"] rule exists in src/atlas.css');

  const hubsOffRule = hubsOffRuleMatch[1];
  const hubsOffIndex = css.indexOf(hubsOffRule);
  assert.ok(
    hubsOffIndex > labelsOffIndex,
    '[data-hubs="off"] rule appears after [data-labels="off"] .globe-overlay :is(.region-label-pin, .region-pin-hit)',
  );

  const [selectorPart, bodyPart] = hubsOffRule.split('{');
  const selectors = selectorPart.split(',').map((s) => s.trim());

  assert.ok(
    selectors.includes('[data-hubs="off"] .globe-overlay .region-label-pin'),
    'hides .globe-overlay .region-label-pin with >= (0,3,0) specificity',
  );
  assert.ok(
    selectors.includes('[data-hubs="off"] .globe-overlay .zone-dot'),
    'hides .globe-overlay .zone-dot',
  );
  assert.ok(
    selectors.includes('[data-hubs="off"] .globe-overlay .sea-island-marker:not(.layout-handle) [data-island-pin]'),
    'hides sea island pin diamonds while preserving [data-island-art] and .layout-handle',
  );

  assert.match(bodyPart, /visibility:\s*hidden\s*;/);
  assert.match(bodyPart, /pointer-events:\s*none\s*;/);

  for (const preserved of ['.region-pin-hit', '.zone-hit', '.zone-target-dot', '.instance-pin', '.boss-pin', '.world-landmark']) {
    assert.ok(
      !selectorPart.includes(preserved),
      `[data-hubs="off"] rule must not hide ${preserved}`,
    );
  }
});
