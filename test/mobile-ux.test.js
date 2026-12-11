import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createMobileUx } from '../src/mobile-ux.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the atlas exposes the mobile viewport, stylesheet, and HUD controls', () => {
  const html = read('index.html');
  assert.match(html, /<meta\b(?=[^>]*\bname="viewport")[^>]*\bcontent="[^"]*viewport-fit=cover[^"]*"/);
  assert.match(html, /<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref="\/src\/mobile-ux\.css"/);

  for (const id of ['mobile-layers-toggle', 'map-tools-panel', 'mobile-hud-restore', 'mobile-era-toggle']) {
    assert.match(html, new RegExp(`\\bid="${id}"`), id);
  }
  for (const attribute of ['data-mobile-sheet-toggle', 'data-toggle-mobile-clean']) {
    assert.match(html, new RegExp(`\\s${attribute}(?=[\\s=>])`), attribute);
  }
  assert.match(html, /\bclass="(?:[^"]*\s)?mobile-era-bar(?:\s[^"]*)?"/);
});

test('the mobile controller manages all four HUD states and feature-detects popovers', () => {
  const js = read('src/mobile-ux.js');
  assert.match(js, /\bexport\s+function\s+createMobileUx\b/);

  const states = {
    'data-mobile-sheet': 'mobileSheet',
    'data-mobile-layers': 'mobileLayers',
    'data-mobile-era': 'mobileEra',
    'data-mobile-clean': 'mobileClean',
  };
  for (const [attribute, property] of Object.entries(states)) {
    assert.match(js, new RegExp(`(?:\\bdataset\\.${property}\\s*=|\\bsetAttribute\\(\\s*['"]${attribute}['"])`), attribute);
  }

  assert.match(js, /typeof atlasOverflow\.showPopover/);
  assert.match(js, /installPopoverFallback\(trigger, atlasOverflow\)/);
  assert.doesNotMatch(js, /unpkg\.com/);
});

test('rotating an atlas restores the same layout controls and clears open mobile state', t => {
  const original = { window: globalThis.window, document: globalThis.document };
  t.after(() => Object.assign(globalThis, original));
  const element = () => Object.assign(new EventTarget(), {
    dataset: {}, querySelector: () => null,
    setAttribute(name, value) { this[name] = value; },
    append(child) { child.parentElement = this; },
    insertBefore(child, sibling) { assert.equal(sibling, child.nextSibling); this.append(child); },
  });
  const media = Object.assign(new EventTarget(), { matches: true });
  const workspace = element();
  const mapShell = element();
  const panel = Object.assign(element(), { parentElement: mapShell, nextSibling: element() });
  const sidebar = element();
  const sheet = element();
  const layers = element();
  const clean = element();
  const selectors = {
    '#map-tools-panel': panel,
    '#sidebar-layers-box .sidebar-layers-body': sidebar,
    '[data-mobile-sheet-toggle]': sheet,
    '#mobile-layers-toggle': layers,
    '[data-toggle-mobile-clean]': clean,
  };
  globalThis.window = Object.assign(new EventTarget(), { matchMedia: () => media });
  globalThis.document = Object.assign(new EventTarget(), { querySelector: selector => selectors[selector] });
  const controls = createMobileUx({ mapShell, workspace, onOpenResourcesTab() {} });
  const rotate = mobile => {
    media.matches = mobile;
    media.dispatchEvent(new Event('change'));
  };
  assert.equal(panel.parentElement, sidebar);
  for (const [open, button, attribute] of [
    [controls.setLayers, layers, 'aria-expanded'],
    [controls.setSheet, sheet, 'aria-expanded'],
    [controls.setCleanMode, clean, 'aria-pressed'],
  ]) {
    open(true);
    assert.equal(button[attribute], 'true');
    rotate(false);
    assert.equal(button[attribute], 'false');
    assert.equal(panel.parentElement, mapShell);
    rotate(true);
    assert.equal(panel.parentElement, sidebar);
    assert.equal(mapShell.dataset.mobileSheet, 'collapsed');
    assert.equal(mapShell.dataset.mobileLayers, 'closed');
  }
});

test('mobile overlays use their responsive breakpoints and safe-area insets', () => {
  const overlays = [
    ['place-lore', 780, /#place-lore\s*\{[^}]*env\(safe-area-inset-bottom/],
    ['instances', 780, /\.instance-hub-popover\s*\{[^}]*bottom:\s*max\(12px,\s*env\(safe-area-inset-bottom/],
    ['finder', 780, /#atlas-finder\s*\{[^}]*env\(safe-area-inset-bottom/],
    ['cinematic-mode', 780, /\.tour-dock\s*\{[^}]*env\(safe-area-inset-bottom/],
    ['boss-viewer-3d', 720, /\.boss-3d-dock-wrap\s*\{[^}]*env\(safe-area-inset-bottom/],
    ['audio-tours', 780, /#audio-tours-panel\s*\{[^}]*env\(safe-area-inset-top/],
  ];

  for (const [file, width, safeAreaRule] of overlays) {
    const css = read(`src/${file}.css`);
    const breakpoint = new RegExp(String.raw`^@media \(max-width: ${width}px\) \{([\s\S]*?)^\}`, 'gm');
    const mobileRules = [...css.matchAll(breakpoint)].map((match) => match[1]);
    assert.ok(mobileRules.length, `${file} has a ${width}px breakpoint`);
    assert.ok(mobileRules.some((rules) => safeAreaRule.test(rules)), `${file} has a mobile safe-area rule`);
  }
});

test('mobile polishing preserves the desktop instance offset and immersive overlay rules', () => {
  const instances = read('src/instances.css');
  assert.match(instances.match(/\.instances-filter\s*\{[^}]*\}/)?.[0] ?? '', /\btop:\s*66px\s*;/);

  const cinematic = read('src/cinematic-mode.css');
  assert.match(cinematic, /\.workspace\[data-cinematic\]\s+:is\([^{}]*\.legion-invasions[^{}]*\.instances-filter[^{}]*\)\s*\{[^{}]*display:\s*none/);

  const audio = read('src/audio-tours.css');
  assert.match(audio, /#audio-tours-panel\s*\{[^}]*overflow-y:\s*auto/);
  assert.doesNotMatch(audio.match(/#audio-tours-panel\[data-mode="minified"\]\s*\{[^}]*\}/)?.[0] ?? '', /overflow(?:-y)?\s*:\s*visible/);
  assert.match(audio, /\.workspace\[data-audio-tour-immersive\]\s+#audio-tours-panel\s*\{[^}]*top:\s*auto[^}]*bottom:\s*max\(10px,\s*env\(safe-area-inset-bottom/);
});

test('mobile worlds controls (Reset view, 3D Cosmos, Labels) stay tappable and respect hidden state', () => {
  const mobileJs = read('src/mobile-ux.js');
  const mobileCss = read('src/mobile-ux.css');

  // Canvas pointerdown must not collapse the layers drawer when tapping inside .worlds-tools
  assert.match(mobileJs, /CANVAS_UI_SELECTOR\s*=.*\.worlds-tools/);
  assert.match(mobileJs, /onCanvasPointerDown[\s\S]*closest\(CANVAS_UI_SELECTOR\)/);
  assert.match(mobileJs, /#worlds-depth-toggle/);

  // Mobile CSS exposes both Reset view and 3D Cosmos pills, respects [hidden], and keeps >= 44px drawer buttons
  assert.match(mobileCss, /button:not\(\.worlds-camera-reset,\s*\.worlds-depth-toggle\)/);
  assert.match(mobileCss, /\.worlds-tools\s*>\s*button\[hidden\]\s*\{\s*display:\s*none;\s*\}/);
  assert.match(mobileCss, /button:not\(\.worlds-tools-more,\s*\[data-unavailable\],\s*\[hidden\]\)\s*\{[^}]*min-height:\s*44px/);
});
