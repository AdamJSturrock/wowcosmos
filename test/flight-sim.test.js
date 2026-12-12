import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { createEarthControls } from '../src/map-earth-controls.js';
import { FLIGHT_MODELS_MANIFEST } from '../src/flight-models-manifest.js';
import { monumentFrameOnFlight } from '../src/world-landmark-gl.js';
import { textureBounds } from '../src/sphere.js';
import {
  FLIGHT_STARSHIPS,
  FLIGHT_HERO_MOUNTS,
  FLIGHT_START_LOCATIONS,
  FLIGHT_CLOUD_LAYERS,
  FLIGHT_PLANET_RADIUS,
  CURATED_FLYING_MOUNTS_FALLBACK,
  MIN_ALTITUDE_FT,
  MAX_ALTITUDE_FT,
  normalizeHeadingDeg,
  altitudeToGlobeScale,
  altitudeToGlobeTilt,
  altitudeToWorldHeight,
  createAzerothFlightSim,
  createFlightPhysicsState,
  stepFlightPhysics,
  selectFlightAnimationClip,
  computeAnimationTimeScale,
  resolveVehicleModelUrls,
  filterFlyingCatalogMounts,
  getThrusterAnchorOffsets,
  getVehicleWorldScaleSpec,
  computeFlightCameraGlobePose,
  formatFlightLocationLine,
  shapeFlightMouseAxis,
  wrapCloudCoord,
  worldToHeadingFrame,
  getVehicleAgilityRating,
} from '../src/flight-sim.js';

const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

// ── Minimal DOM Mock for Dock Control Tests ─────────────────────────────
function createMockDom() {
  let activeElement = null;
  class MockElement {
    constructor(tagName) {
      this.tagName = tagName.toUpperCase();
      this.attributes = new Map();
      this.dataset = {};
      this.children = [];
      this.parentNode = null;
      this.listeners = new Map();
      this.style = {
        setProperty: (k, v) => { this.style[k] = v; },
        removeProperty: k => { delete this.style[k]; },
      };
      this.hidden = false;
      this.tabIndex = 0;
      this._textContent = '';
      this._innerHTML = '';
    }
    set className(v) { this.attributes.set('class', String(v)); }
    get className() { return this.attributes.get('class') || ''; }
    set textContent(v) { this._textContent = String(v); }
    get textContent() { return this._textContent; }
    set innerHTML(v) { this._innerHTML = String(v); }
    get innerHTML() { return this._innerHTML; }
    setAttribute(k, v) { this.attributes.set(k, String(v)); }
    getAttribute(k) { return this.attributes.has(k) ? this.attributes.get(k) : null; }
    hasAttribute(k) { return this.attributes.has(k); }
    removeAttribute(k) { this.attributes.delete(k); }
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    remove() {
      if (!this.parentNode) return;
      const idx = this.parentNode.children.indexOf(this);
      if (idx >= 0) this.parentNode.children.splice(idx, 1);
      this.parentNode = null;
    }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, new Set());
      this.listeners.get(type).add(fn);
    }
    removeEventListener(type, fn) {
      this.listeners.get(type)?.delete(fn);
    }
    dispatchEvent(event) {
      const evt = {
        defaultPrevented: false,
        preventDefault() { this.defaultPrevented = true; },
        target: this,
        currentTarget: this,
        ...event,
      };
      let node = this;
      while (node) {
        for (const fn of [...(node.listeners.get(evt.type) || [])]) {
          fn(evt);
        }
        node = evt.bubbles ? node.parentNode : null;
      }
      return evt;
    }
    click() {
      this.dispatchEvent({ type: 'click', bubbles: true });
    }
    focus() {
      activeElement = this;
      this.dispatchEvent({ type: 'focusin', bubbles: true });
    }
    querySelector(selector) {
      return selector === '[data-touch-knob]' ? new MockElement('div') : null;
    }
    querySelectorAll() { return []; }
  }

  const doc = {
    body: null,
    addEventListener() {},
    removeEventListener() {},
    createElement: tag => {
      const el = new MockElement(tag);
      el.ownerDocument = doc;
      return el;
    },
    createElementNS: (_ns, tag) => {
      const el = new MockElement(tag);
      el.ownerDocument = doc;
      return el;
    },
    get activeElement() { return activeElement; },
  };
  doc.body = doc.createElement('body');
  return { doc };
}

// ── 1. Flight Physics Math Tests ────────────────────────────────────────
test('normalizeHeadingDeg wraps arbitrary angles cleanly into [0, 360)', () => {
  assert.equal(normalizeHeadingDeg(0), 0);
  assert.equal(normalizeHeadingDeg(360), 0);
  assert.equal(normalizeHeadingDeg(-90), 270);
  assert.equal(normalizeHeadingDeg(450), 90);
  assert.equal(normalizeHeadingDeg(-360), 0);
});

test('altitudeToGlobeScale and altitudeToGlobeTilt vary monotonically across 120–18,000 FT', () => {
  assert.equal(MIN_ALTITUDE_FT, 120);
  assert.equal(MAX_ALTITUDE_FT, 18000);
  const lowScale = altitudeToGlobeScale(120);
  const midScale = altitudeToGlobeScale(2400);
  const highScale = altitudeToGlobeScale(18000);
  assert.ok(lowScale > midScale && midScale > highScale, 'scale zooms out as altitude rises');
  assert.ok(lowScale >= 42 && lowScale <= 46, `low-altitude zoom reaches ~45x, got ${lowScale}`);
  assert.ok(highScale >= 1.4 && highScale <= 2.0, `orbital altitude zooms out cleanly, got ${highScale}`);

  const lowTilt = altitudeToGlobeTilt(120);
  const highTilt = altitudeToGlobeTilt(18000);
  assert.ok(lowTilt > highTilt, 'horizon tilt flattens gently at orbital altitude');
  assert.ok(lowTilt <= 0.96 && highTilt >= 0.6);
});

test('getThrusterAnchorOffsets anchors single/twin stern nozzles for ships and zero jets for flying mounts', () => {
  const sampleBounds = { minX: -0.6, maxX: 0.6, minY: -0.25, maxY: 0.25, minZ: -0.65, maxZ: 0.65 };
  const felHammer = FLIGHT_STARSHIPS.find(s => s.id === 'the-fel-hammer');
  const vindicaar = FLIGHT_STARSHIPS.find(s => s.id === 'the-vindicaar');
  const gryphon = FLIGHT_HERO_MOUNTS.find(m => m.id === 'golden-gryphon');

  const single = getThrusterAnchorOffsets(felHammer, sampleBounds);
  assert.equal(single.length, 1, 'Fel Hammer uses a single central stern thruster');
  assert.equal(single[0][0], 0);
  assert.ok(single[0][2] > 0.55 && single[0][2] <= sampleBounds.maxZ);

  const twin = getThrusterAnchorOffsets(vindicaar, sampleBounds);
  assert.equal(twin.length, 2, 'Vindicaar uses twin stern nacelles');
  assert.ok(twin[0][0] < 0 && twin[1][0] > 0 && Math.abs(twin[0][0] + twin[1][0]) < 1e-9);

  const mountNozzles = getThrusterAnchorOffsets(gryphon, sampleBounds);
  assert.deepEqual(mountNozzles, [], 'flying mounts must have zero jet cones or floating glow orbs');
});

test('formatFlightLocationLine displays accurate offworld names without mislabeling as Azeroth', () => {
  assert.equal(formatFlightLocationLine({ zone: 'Elwynn Forest', region: 'Eastern Kingdoms', world: 'Azeroth' }), 'Elwynn Forest · Eastern Kingdoms');
  assert.equal(formatFlightLocationLine({ zone: 'Shattered Abyss', region: 'Mardum', world: 'Mardum' }), 'Shattered Abyss · Mardum');
  assert.equal(formatFlightLocationLine({ zone: '', region: 'Mardum', world: 'Mardum' }), 'Mardum');
  assert.equal(formatFlightLocationLine({ zone: 'Krokuun', region: 'Argus', world: 'Argus' }), 'Krokuun · Argus');
  assert.equal(formatFlightLocationLine({ zone: '', region: 'The Great Sea', world: 'Azeroth' }), 'The Great Sea · Azeroth');
});

test('stepFlightPhysics advances North (+pitch) at heading 0 and East (+yaw) at heading 90', () => {
  const northState = createFlightPhysicsState({ yaw: 0, pitch: 0, headingDeg: 0, throttle: 0.8, speedKts: 300 });
  const startPitch = northState.pitch;
  const startYaw = northState.yaw;
  for (let i = 0; i < 30; i++) {
    stepFlightPhysics(northState, {}, 1 / 60, FLIGHT_STARSHIPS[0]);
  }
  assert.ok(northState.pitch > startPitch + 0.01, 'heading 0 moves North (+pitch)');
  assert.ok(Math.abs(northState.yaw - startYaw) < 1e-6, 'heading 0 holds longitude');

  const eastState = createFlightPhysicsState({ yaw: 0, pitch: 0, headingDeg: 90, throttle: 0.8, speedKts: 300 });
  for (let i = 0; i < 30; i++) {
    stepFlightPhysics(eastState, {}, 1 / 60, FLIGHT_STARSHIPS[0]);
  }
  assert.ok(eastState.yaw > 0.01, 'heading 90 moves East (+yaw)');
  assert.ok(Math.abs(eastState.pitch) < 1e-6, 'heading 90 holds latitude');
});

test('stepFlightPhysics banks right, dives faster, climbs higher, and manages surge boost fuel', () => {
  const state = createFlightPhysicsState({ yaw: 0, pitch: 0, headingDeg: 0, throttle: 0.6, altitudeFt: 2400 });
  for (let i = 0; i < 30; i++) {
    stepFlightPhysics(state, { steerRight: 1, climb: 1, boost: true }, 1 / 60, FLIGHT_STARSHIPS[0]);
  }
  assert.ok(state.headingDeg > 8 && state.headingDeg < 90, 'steering right turns clockwise via bank-to-turn');
  assert.ok(state.rollDeg > 15, 'steering right banks positively');
  assert.ok(state.pitchDeg > 10, 'climb pitches nose up');
  assert.ok(state.altitudeFt > 2450, 'climb increases altitude');
  assert.equal(state.boosting, true);
  assert.ok(state.boostFuel < 1, 'boost consumes surge fuel');

  const speedBeforeDive = state.speedKts;
  const altBeforeDive = state.altitudeFt;
  for (let i = 0; i < 40; i++) {
    stepFlightPhysics(state, { descend: 1, boost: false }, 1 / 60, FLIGHT_STARSHIPS[0]);
  }
  assert.equal(state.boosting, false);
  assert.ok(state.pitchDeg < -12, 'descend pitches nose down');
  assert.ok(state.altitudeFt < altBeforeDive, 'dive reduces altitude');
  assert.ok(state.speedKts > 200 && Number.isFinite(speedBeforeDive));
});

// ── 2. Mount Animation Clip Selection & TimeScale Modulation Tests ──────
test('selectFlightAnimationClip prioritizes FlyStand / FlyForward / FlyFast and falls back cleanly', () => {
  const trueFlightClips = ['Stand', 'Attack', 'Death', 'FlyStand', 'FlyForward', 'FlyFast', 'Run'];

  assert.equal(
    selectFlightAnimationClip(trueFlightClips, { speedRatio: 0.05, isHovering: true }),
    'FlyStand',
  );
  assert.equal(
    selectFlightAnimationClip(trueFlightClips, { speedRatio: 0.9, isHovering: false, isBoosting: false }),
    'FlyForward',
  );
  assert.equal(
    selectFlightAnimationClip(trueFlightClips, { speedRatio: 1.5, isHovering: false, isBoosting: true }),
    'FlyFast',
  );

  // Fallback for catalog mounts without dedicated Fly* clips
  const catalogClips = ['Stand', 'Ready', 'Attack', 'Cast', 'Roar', 'Death'];
  assert.equal(
    selectFlightAnimationClip(catalogClips, { speedRatio: 0.02, isHovering: true }),
    'Stand',
  );
  assert.equal(
    selectFlightAnimationClip(catalogClips, { speedRatio: 1.0, isHovering: false }),
    'Ready',
  );

  // Minimal clip set — Shift boost MUST NEVER trigger Attack/combat/death clips!
  assert.equal(
    selectFlightAnimationClip(['Stand', 'Attack'], { speedRatio: 0.8, isHovering: false }),
    'Stand',
  );
  assert.equal(
    selectFlightAnimationClip(['Stand', 'Attack'], { speedRatio: 1.5, isHovering: false, isBoosting: true }),
    'Stand',
    'Shift boost must stay on smooth Stand/Fly clip and NEVER trigger Attack',
  );
  assert.equal(
    selectFlightAnimationClip(['Stand', 'Attack', 'Cast', 'Roar', 'Death'], { speedRatio: 1.6, isHovering: false, isBoosting: true }),
    'Stand',
    'Shift boost must never trigger Attack/Cast/Roar/Death on starships or catalog mounts',
  );
  assert.equal(
    selectFlightAnimationClip(['Attack', 'Death'], { speedRatio: 1.4, isHovering: false, isBoosting: true }),
    null,
    'Combat-only clip sets must return null rather than triggering Attack on Shift boost',
  );
  assert.equal(selectFlightAnimationClip([], { speedRatio: 1 }), null);
});

test('The Xenedar faces dead forward (+PI/2 yaw offset) and all vehicles use realistic world-space scale hierarchy', () => {
  const xenedar = FLIGHT_STARSHIPS.find(s => s.id === 'the-xenedar');
  const vindicaar = FLIGHT_STARSHIPS.find(s => s.id === 'the-vindicaar');
  const fighter = FLIGHT_STARSHIPS.find(s => s.id === 'immortal-squadron-fighter');
  const gunship = FLIGHT_STARSHIPS.find(s => s.id === 'the-skybreaker');
  const gryphon = FLIGHT_HERO_MOUNTS.find(m => m.id === 'golden-gryphon');

  assert.ok(xenedar && Math.abs(xenedar.modelYawOffset - Math.PI / 2) < 1e-9, 'The Xenedar GLB prow (+X) must rotate by +PI/2 to face -Z forward');
  assert.ok(vindicaar && Math.abs(vindicaar.modelYawOffset - Math.PI) < 1e-9, 'The Vindicaar GLB prow (+Z) rotates by PI to face -Z forward');

  const mountSpec = getVehicleWorldScaleSpec(gryphon);
  const fighterSpec = getVehicleWorldScaleSpec(fighter);
  const airshipSpec = getVehicleWorldScaleSpec(gunship);
  const capitalSpec = getVehicleWorldScaleSpec(xenedar);

  assert.ok(mountSpec.worldSpan < fighterSpec.worldSpan, 'mounts are smaller than fighters');
  assert.ok(fighterSpec.worldSpan < airshipSpec.worldSpan, 'fighters are smaller than airships/gunships');
  assert.ok(airshipSpec.worldSpan < capitalSpec.worldSpan, 'airships are smaller than capital dimensional starships');
  assert.ok(capitalSpec.worldSpan <= 0.85, `capital ships stay sleek vs Azeroth continents, got ${capitalSpec.worldSpan}`);
  assert.ok(mountSpec.fov >= 55 && mountSpec.fov <= 62, `wide cinematic FOV expected in [55, 62], got ${mountSpec.fov}`);
});

test('computeFlightCameraGlobePose couples globe bearing & tilt 1:1 with camera orbit without altering ship heading', () => {
  const centered = computeFlightCameraGlobePose({ heading: 0, globeTilt: 0.92, camYaw: 0, orbitPitch: 0, mode: 'chase' });
  assert.ok(Math.abs(centered.bearing) < 1e-9);
  assert.ok(Math.abs(centered.tilt - 0.92) < 1e-9);

  // Orbiting camera +90 deg starboard rotates globe bearing -90 deg so ground & ship stay world-locked
  const starboard = computeFlightCameraGlobePose({ heading: 0, globeTilt: 0.92, camYaw: Math.PI / 2, orbitPitch: 0.4, mode: 'chase' });
  assert.ok(Math.abs(starboard.bearing - (-Math.PI / 2)) < 1e-6);
  assert.ok(starboard.tilt < 0.92 && starboard.tilt >= 0.12, 'pitching camera higher tilts globe smoothly toward top-down');

  // Nose/cockpit mode stays locked to forward heading
  const nose = computeFlightCameraGlobePose({ heading: 1.0, globeTilt: 0.9, camYaw: 1.2, orbitPitch: 0.5, mode: 'nose' });
  assert.ok(Math.abs(nose.bearing - 1.0) < 1e-6);
});

test('FLIGHT_CLOUD_LAYERS defines multi-altitude atmospheric cloud banks (low mist, mid cumulus, high cirrus)', () => {
  assert.ok(FLIGHT_CLOUD_LAYERS.length >= 3, 'at least 3 altitude cloud bands');
  const [low, mid, high] = FLIGHT_CLOUD_LAYERS;
  assert.ok(low.minAltFt >= 800 && low.maxAltFt < mid.minAltFt, 'low mist sits below mid cumulus deck');
  assert.ok(mid.maxAltFt < high.minAltFt, 'mid cumulus deck sits below high cirrus veil');
  assert.ok(high.maxAltFt <= MAX_ALTITUDE_FT, 'high cirrus stays below orbital ceiling');
  const js = read('src/flight-sim.js');
  assert.match(js, /createCloudPuffTexture/);
  assert.match(js, /buildSkyClouds/);
  assert.match(js, /updateSkyClouds/);
});

test('computeAnimationTimeScale modulates hover (1.0x), cruise (~1.35x), boost (1.85x), and dive glide (0.25x)', () => {
  assert.equal(computeAnimationTimeScale({ speedRatio: 0.05, isHovering: true }), 1.0);
  const cruise = computeAnimationTimeScale({ speedRatio: 1.0, pitchDeg: 0, isHovering: false, isBoosting: false });
  assert.ok(cruise >= 1.30 && cruise <= 1.40, `expected cruise timeScale ~1.35, got ${cruise}`);
  assert.equal(computeAnimationTimeScale({ speedRatio: 1.4, isBoosting: true }), 1.85);
  assert.equal(computeAnimationTimeScale({ speedRatio: 1.2, pitchDeg: -22, isBoosting: false, isDiving: true }), 0.25);

  const climb = computeAnimationTimeScale({ speedRatio: 1.0, pitchDeg: 25, isHovering: false, isBoosting: false });
  assert.ok(climb > cruise, 'climbing beats wings faster than level cruise');
});

// ── 3. Fleet Catalogs, Local Manifest Resolution & Search Filtering ─────
test('FLIGHT_STARSHIPS, FLIGHT_HERO_MOUNTS, and FLIGHT_START_LOCATIONS contain all required entries', () => {
  const shipIds = new Set(FLIGHT_STARSHIPS.map(s => s.id));
  for (const required of [
    'the-fel-hammer', 'the-vindicaar', 'the-xenedar', 'the-exodar',
    'immortal-squadron-fighter', 'micronax', 'the-skybreaker',
    'orgrims-hammer', 'horde-zeppelin', 'tempest-keep',
  ]) {
    assert.ok(shipIds.has(required), `missing starship ${required}`);
  }

  const mountIds = new Set(FLIGHT_HERO_MOUNTS.map(m => m.id));
  for (const required of [
    'golden-gryphon', 'tawny-wind-rider', 'ashes-of-alar', 'onyx-netherwing-drake',
    'time-lost-proto-drake', 'invincible', 'highland-drake', 'mimirons-head',
  ]) {
    assert.ok(mountIds.has(required), `missing hero mount ${required}`);
  }

  // Every hero mount resolves its self-hosted true-animated GLB FIRST from FLIGHT_MODELS_MANIFEST
  for (const mount of FLIGHT_HERO_MOUNTS) {
    const urls = resolveVehicleModelUrls(mount, FLIGHT_MODELS_MANIFEST);
    assert.ok(urls.length >= 2, `${mount.id} has local + R2 fallback URLs`);
    assert.match(urls[0], /^\/src\/models\/mount-.*\.glb$/, `${mount.id} prefers local flight-animated GLB`);
    assert.match(urls[urls.length - 1], /^https:\/\/models\.wowcosmos\.com\//, `${mount.id} keeps R2 fallback`);
  }

  const locIds = new Set(FLIGHT_START_LOCATIONS.map(l => l.id));
  for (const required of [
    'stormwind', 'orgrimmar', 'icecrown', 'hyjal', 'dalaran', 'dragon-isles', 'silithus', 'current',
    'outland', 'draenor', 'mardum', 'argus',
  ]) {
    assert.ok(locIds.has(required), `missing departure location ${required}`);
  }
});

test('stepFlightPhysics clamps smoothly on planar (Outland/Mardum) and Argus projections', () => {
  const planeState = createFlightPhysicsState({ yaw: 0.9, pitch: 0.9, headingDeg: 45, throttle: 1, speedKts: 500 });
  planeState.worldProjection = 'plane';
  for (let i = 0; i < 60; i++) {
    stepFlightPhysics(planeState, {}, 1 / 60, FLIGHT_STARSHIPS[0]);
  }
  assert.ok(planeState.yaw <= 0.95 && planeState.pitch <= 0.95, 'planar flight stays within realm bounds');

  const argusState = createFlightPhysicsState({ yaw: 0.75, pitch: 0.65, headingDeg: 45, throttle: 1, speedKts: 500 });
  argusState.worldProjection = 'argus';
  for (let i = 0; i < 60; i++) {
    stepFlightPhysics(argusState, {}, 1 / 60, FLIGHT_STARSHIPS[0]);
  }
  assert.ok(argusState.yaw <= 0.80 && argusState.pitch <= 0.70, 'Argus flight stays within visible crust bounds');
});

test('filterFlyingCatalogMounts finds matching mounts and prioritizes flying mounts', () => {
  const drakes = filterFlyingCatalogMounts(CURATED_FLYING_MOUNTS_FALLBACK, 'drake');
  assert.ok(drakes.length >= 3);
  assert.ok(drakes.every(m => /drake/i.test(m.name)));
  assert.ok(drakes[0].urls[0].startsWith('https://models.wowcosmos.com/'));

  const defaultFlying = filterFlyingCatalogMounts(CURATED_FLYING_MOUNTS_FALLBACK, '');
  assert.ok(defaultFlying.length >= 10);
});

// ── 4. Bottom-Right Dock Flight Simulator Button Tests ──────────────────
test('createEarthControls renders optional Flight Simulator button next to Pegman with proper ARIA & state sync', () => {
  const { doc } = createMockDom();
  const container = doc.createElement('div');
  const statusEl = doc.createElement('p');
  const prevHtmlEl = globalThis.HTMLElement;
  globalThis.HTMLElement = { prototype: {} };

  const events = [];
  try {
    // Without onFlightSim: omitted cleanly
    const withoutFlight = createEarthControls({ container });
    assert.equal(withoutFlight.buttons.flightSim, undefined);
    withoutFlight.dispose();

    // With onFlightSim: placed right next to pegman
    const controls = createEarthControls({
      container,
      statusEl,
      onFlightSim: active => events.push(['flight-sim', active]),
      onPegmanToggle: active => events.push(['pegman', active]),
    });

    const btn = controls.buttons.flightSim;
    assert.ok(btn, 'flightSim button exists');
    assert.equal(btn.getAttribute('data-earth-control'), 'flight-sim');
    assert.equal(btn.getAttribute('aria-label'), 'Flight Simulator');
    assert.equal(btn.getAttribute('aria-pressed'), 'false');
    assert.equal(btn.getAttribute('title'), 'Flight Simulator (F)');

    // Verify it is adjacent to pegman inside the toolbar
    const children = controls.element.children;
    const flightIdx = children.indexOf(btn);
    const pegmanIdx = children.indexOf(controls.buttons.pegman);
    assert.equal(Math.abs(flightIdx - pegmanIdx), 1, 'flightSim button sits right next to pegman');

    // Click toggles and announces
    btn.click();
    assert.equal(btn.getAttribute('aria-pressed'), 'true');
    assert.deepEqual(events.at(-1), ['flight-sim', true]);

    // External update syncs aria-pressed
    controls.update({ flightSimActive: false });
    assert.equal(btn.getAttribute('aria-pressed'), 'false');

    controls.dispose();
  } finally {
    globalThis.HTMLElement = prevHtmlEl;
  }
});

test('instance dock hides Flight Simulator and switches Pegman to an interior action', () => {
  const { doc } = createMockDom();
  const events = [];
  const controls = createEarthControls({
    container: doc.createElement('div'),
    onFlightSim: () => events.push('flight'),
    onPegmanPointerDown: () => events.push('drag'),
    onPegmanToggle: () => events.push('coverage'),
    onPegmanOpen: () => events.push('open instance'),
  });
  const { flightSim, pegman } = controls.buttons;
  try {
    controls.update({ flightSimHidden: true, pegmanOpensDialog: true });
    assert.equal(flightSim.hidden, true);
    assert.equal(pegman.getAttribute('aria-pressed'), null);
    assert.equal(pegman.getAttribute('aria-haspopup'), 'dialog');
    assert.equal(pegman.getAttribute('aria-controls'), 'streetview-dialog');
    assert.equal(pegman.getAttribute('title'), 'Open instance Street View');
    flightSim.click();
    pegman.dispatchEvent({ type: 'pointerdown', button: 0 });
    pegman.click();
    assert.deepEqual(events, ['open instance']);

    controls.update({ pegmanHidden: true, pegmanOpensDialog: false });
    pegman.dispatchEvent({ type: 'pointerdown', button: 0 });
    pegman.click();
    assert.deepEqual(events, ['open instance']);

    controls.update({ flightSimHidden: false, pegmanHidden: false });
    assert.equal(pegman.getAttribute('aria-haspopup'), null);
    pegman.dispatchEvent({ type: 'pointerdown', button: 0 });
    pegman.click();
    flightSim.click();
    assert.deepEqual(events, ['open instance', 'drag', 'coverage', 'flight']);
  } finally {
    controls.dispose();
  }
});

test('stopping during world selection cancels takeoff and a failed retry leaves the atlas usable', async t => {
  const { doc } = createMockDom();
  const status = doc.createElement('p');
  status.hidden = true;
  doc.getElementById = id => id === 'map-status' ? status : null;
  const previousWindow = globalThis.window;
  globalThis.window = doc.createElement('window');
  t.after(() => {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  });
  const log = t.mock.method(console, 'error', () => {});
  const changes = [];
  let complete;
  const sim = createAzerothFlightSim({
    hostElement: doc.body,
    onActiveChange: active => changes.push(active),
    onSelectWorld: () => new Promise((resolve, reject) => { complete = { resolve, reject }; }),
  });
  const pending = sim.startFlight({ startLocationId: 'outland' });
  sim.stop();
  complete.resolve();
  await pending;
  assert.deepEqual(changes, []);
  assert.equal(status.hidden, true);
  assert.equal(log.mock.callCount(), 0);
  const retry = sim.startFlight({ startLocationId: 'draenor' });
  const cause = new Error('Could not load world');
  complete.reject(cause);
  await retry;
  assert.deepEqual(changes, [false]);
  assert.equal(log.mock.calls[0].arguments[1], cause);
  assert.equal(sim.isActive(), false);
  assert.equal(status.hidden, false);
  assert.match(status.textContent, /Flight couldn’t start/);
  sim.dispose();
});

// ── 5. Modern Web Guidance, Brand & Integration Invariants ──────────────
test('flight-sim UI follows modern-web-guidance dialog/tabs rules, brand assets, and lazy-load wiring', () => {
  const js = read('src/flight-sim.js');
  const css = read('src/flight-sim.css');
  const html = read('index.html');
  const appJs = read('src/app.js');

  // Native <dialog closedby="any"> without redundant role="dialog" / aria-modal
  assert.match(js, /setAttribute\('closedby',\s*'any'\)/);
  assert.doesNotMatch(js, /role="dialog"/);
  assert.doesNotMatch(js, /aria-modal/);
  assert.match(js, /'closedBy' in HTMLDialogElement\.prototype/);
  assert.match(js, /dialog\.returnValue\s*=\s*''/);
  assert.match(js, /focusgroup="tablist nomemory"/);
  assert.match(js, /hidden="until-found"/);
  assert.match(js, /\/src\/flight-sim-emblem\.webp/);
  assert.match(js, /\/src\/space-sim-logo\.webp/);
  assert.match(js, /\/src\/vendor\/space-3d-engine\.min\.js/);

  // Mandatory dialog scroll containment & scoped [open] display
  assert.match(css, /dialog\.flight-hangar-dialog:modal\s*\{[^}]*overscroll-behavior:\s*contain/);
  assert.match(css, /dialog\.flight-hangar-dialog::backdrop\s*\{[^}]*overflow:\s*hidden[\s\S]*overscroll-behavior:\s*contain/);
  assert.match(css, /dialog\.flight-hangar-dialog\[open\]\s*\{[^}]*display:\s*flex/);
  assert.match(css, /@media\s*\(pointer:\s*coarse\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*no-preference\)/);
  assert.match(css, /@media\s*\(forced-colors:\s*active\)/);

  // Atlas integration: CSS linked in index.html, gilded crest emblem in dock, multi-world support, and lazy-load wiring
  assert.match(html, /<link rel="stylesheet" href="\/src\/flight-sim\.css">/);
  assert.match(appJs, /import\('\.\/flight-sim\.js'\)/);
  assert.doesNotMatch(appJs, /^import .* from '\.\/flight-sim\.js'/m);
  assert.match(appJs, /earth-icon--flight-emblem[\s\S]*\/src\/flight-sim-emblem\.webp/);
  assert.match(appJs, /FLIGHT_SIM_WORLDS\s*=\s*new Set\(\['azeroth',\s*'outland',\s*'draenor',\s*'mardum',\s*'argus'\]\)/);
  assert.match(appJs, /onSelectWorld:/);
  // Round 3 polish invariants: soft circular exhaust texture, boost-only speed streaks, atmospheric horizon, explicit VS units, clean Deep Space copy, FLY badge
  assert.match(js, /createSoftExhaustTexture/);
  assert.match(js, /alphaTest:\s*0\.01/);
  assert.match(js, /highSpeedRatio > 0\.82/);
  assert.match(js, /VS \+\$\{vsi\} FT\/M/);
  assert.doesNotMatch(js, /Explore the Great Dark \(\/space\/\)/);
  assert.match(js, /Launch Great Dark Beyond/);
  assert.match(css, /\.flight-atmo-glow/);
  assert.match(css, /\.flight-hangar-scroll-fade/);
  assert.match(css, /\.flight-card-medallion/);
  const earthCss = read('src/map-earth-controls.css');
  assert.match(earthCss, /\.earth-btn--flight-sim::after[\s\S]*content:\s*"FLY"/);

  // Panoramic 3D Hangar Bay, branded select, world-locked horizon clouds, and Space-Sim mouse-aim controls
  assert.match(js, /\/src\/flight-hangar-bay\.webp/);
  assert.match(js, /data-hangar-canvas/);
  assert.match(js, /worldRight = normalize\(cross\(vec3\(0\.0, 1\.0, 0\.0\), viewHoriz\)\)/);
  assert.match(js, /data-flight-aim-reticle/);
  assert.match(js, /data-flight-steer-mode/);
  assert.match(css, /appearance:\s*base-select/);
  assert.match(css, /\.flight-depart-select::picker\(select\)/);
  assert.match(css, /\.flight-hangar-split/);
  assert.match(css, /\.flight-bay-stage/);
});

test('world-space clouds, Space-Sim mouse-aim shaping, look-up pitch pose, and Hangar agility ratings work accurately', () => {
  // Deadzone + smooth curve for Space-Sim mouse aim
  assert.equal(shapeFlightMouseAxis(0.03), 0, 'small jitter inside deadzone returns 0');
  assert.equal(shapeFlightMouseAxis(-0.04), 0);
  const half = shapeFlightMouseAxis(0.5);
  const full = shapeFlightMouseAxis(1.0);
  assert.ok(half > 0 && half < 0.6 && Math.abs(full - 1) < 1e-9, 'mouse aim ramps non-linearly from deadzone to 1.0');
  assert.ok(shapeFlightMouseAxis(-0.8) < -0.5, 'negative axis preserves sign');

  // Toroidal cloud coordinate wrapping
  assert.equal(wrapCloudCoord(0, 50), 0);
  assert.equal(wrapCloudCoord(60, 50), -40);
  assert.equal(wrapCloudCoord(-60, 50), 40);

  // World-space -> ship heading frame (exact rotation, zero camera roll coupling!)
  const aheadNorth = worldToHeadingFrame(0, -10, 0);
  assert.ok(Math.abs(aheadNorth.x) < 1e-9 && Math.abs(aheadNorth.z + 10) < 1e-9, 'North cloud sits ahead (-Z) at heading 0');
  const aheadEast = worldToHeadingFrame(10, 0, Math.PI / 2);
  assert.ok(Math.abs(aheadEast.x) < 1e-9 && Math.abs(aheadEast.z + 10) < 1e-9, 'East cloud sits ahead (-Z) at heading 90 deg');
  const northWhileHeadingEast = worldToHeadingFrame(0, -10, Math.PI / 2);
  assert.ok(Math.abs(northWhileHeadingEast.x + 10) < 1e-9 && Math.abs(northWhileHeadingEast.z) < 1e-9, 'North cloud sits port (-X) when flying East');

  // Looking up & climbing opens the sky dome (lookUpRatio > 0)
  const levelPose = computeFlightCameraGlobePose({ heading: 0, globeTilt: 0.92, camYaw: 0, orbitPitch: 0, pitchDeg: 0 });
  const lookUpPose = computeFlightCameraGlobePose({ heading: 0, globeTilt: 0.92, camYaw: 0, orbitPitch: -0.6, pitchDeg: 28 });
  assert.equal(levelPose.lookUpRatio, 0);
  assert.ok(lookUpPose.lookUpRatio > 0.7, `looking up + climbing raises lookUpRatio, got ${lookUpPose.lookUpRatio}`);

  // Hangar telemetry agility tiers
  assert.equal(getVehicleAgilityRating(1.65).label, 'Interceptor');
  assert.equal(getVehicleAgilityRating(1.4).label, 'Agile');
  assert.equal(getVehicleAgilityRating(1.05).label, 'Balanced');
  assert.equal(getVehicleAgilityRating(0.82).label, 'Capital');
});

test('releasing descend holds low altitude rock-solid with honest 1:1 VSI and boundary cushions', () => {
  const ship = FLIGHT_STARSHIPS[0];
  const state = createFlightPhysicsState({ yaw: 0, pitch: 0, headingDeg: 0, throttle: 0.6, altitudeFt: 2400 });

  // Dive for 1 second (60 ticks)
  for (let i = 0; i < 60; i++) {
    stepFlightPhysics(state, { descend: 1 }, 1 / 60, ship);
  }
  const altAfterDive = state.altitudeFt;
  assert.ok(altAfterDive < 2360 && altAfterDive > MIN_ALTITUDE_FT, `expected controlled descent, got ${altAfterDive}`);

  // Release all inputs for 3 seconds (180 ticks) — craft must level cleanly and HOLD altitude (never climb back to orbit!)
  let altAtOneSec = 0;
  for (let i = 0; i < 180; i++) {
    stepFlightPhysics(state, {}, 1 / 60, ship);
    if (i === 59) altAtOneSec = state.altitudeFt;
  }
  assert.ok(Math.abs(state.pitchDeg) < 0.2, `pitch levels cleanly to 0, got ${state.pitchDeg}`);
  assert.ok(Math.abs(state.verticalSpeedFpm) < 5, `VSI settles to 0 FT/M, got ${state.verticalSpeedFpm}`);
  assert.ok(Math.abs(state.altitudeFt - altAtOneSec) < 1.0, `altitude holds steady after settling (${altAtOneSec} -> ${state.altitudeFt})`);
  assert.ok(state.altitudeFt <= altAfterDive + 1, 'releasing descend must never climb back toward orbit');

  // Verify honest 1:1 VSI integration (no hidden time-warp multiplier)
  const climbState = createFlightPhysicsState({ yaw: 0, pitch: 0, headingDeg: 0, throttle: 0.7, altitudeFt: 3000 });
  let integratedDelta = 0;
  for (let i = 0; i < 60; i++) {
    stepFlightPhysics(climbState, { climb: 1 }, 1 / 60, ship);
    integratedDelta += (climbState.verticalSpeedFpm / 60) * (1 / 60);
  }
  assert.ok(
    Math.abs((climbState.altitudeFt - 3000) - integratedDelta) < 0.1,
    `altitude delta (${climbState.altitudeFt - 3000}) must match 1:1 integrated VSI (${integratedDelta})`,
  );

  // Ground proximity & orbital ceiling cushions clamp safely
  const floorState = createFlightPhysicsState({ yaw: 0, pitch: 0, headingDeg: 0, throttle: 0.6, altitudeFt: 180 });
  for (let i = 0; i < 180; i++) stepFlightPhysics(floorState, { descend: 1 }, 1 / 60, ship);
  assert.ok(floorState.altitudeFt >= MIN_ALTITUDE_FT, 'never dips below MIN_ALTITUDE_FT');

  const ceilState = createFlightPhysicsState({ yaw: 0, pitch: 0, headingDeg: 0, throttle: 1.0, altitudeFt: 17800 });
  for (let i = 0; i < 180; i++) stepFlightPhysics(ceilState, { climb: 1, boost: true }, 1 / 60, ship);
  assert.ok(ceilState.altitudeFt <= MAX_ALTITUDE_FT, 'never exceeds MAX_ALTITUDE_FT');
});

test('unified 3D flight camera shares planet height curve, cloud clearance, monument frame, and opt-in mouse aim', () => {
  assert.equal(FLIGHT_PLANET_RADIUS, 240);
  const lowH = altitudeToWorldHeight(MIN_ALTITUDE_FT);
  const midH = altitudeToWorldHeight(3600);
  const orbitH = altitudeToWorldHeight(MAX_ALTITUDE_FT);
  assert.ok(lowH >= 2.2 && lowH <= 2.6, `120 FT maps to ~2.4 world units, got ${lowH}`);
  assert.ok(midH > lowH * 4 && orbitH > midH * 4, 'world height scales smoothly from skimming to true orbit');
  assert.ok(orbitH >= 170 && orbitH <= 190, `18,000 FT maps to ~180 world units over R=240, got ${orbitH}`);

  // Every cloud layer stays strictly above the curved planet surface at every altitude
  for (const layer of FLIGHT_CLOUD_LAYERS) {
    const cloudH = altitudeToWorldHeight(layer.minAltFt);
    assert.ok(cloudH > 4.0, `${layer.id} floats >4 world units above sea level (got ${cloudH})`);
  }

  // Monument directly beneath the ship at (yaw=0, pitch=0) lands at exact [0, -H, 0] with upright +Y axis
  const centerSite = [textureBounds[0] + textureBounds[2] * 0.5, textureBounds[1] + textureBounds[3] * 0.5];
  const identityMat4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const monFrame = monumentFrameOnFlight(centerSite, { yaw: 0, pitch: 0, scale: 6 }, {
    viewProj: identityMat4,
    cameraPos: [0, 0.4, 2.2],
    planetRadius: FLIGHT_PLANET_RADIUS,
    altitudeWorld: 12,
    heading: 0.7,
    elevation: 0,
    elevationScale: 0,
  }, { baseHeight: 0.05 }, 0);
  assert.ok(monFrame, 'sub-ship monument projects in unified flight space');
  assert.ok(Math.abs(monFrame.origin[0]) < 1e-4);
  assert.ok(Math.abs(monFrame.origin[1] + 12) < 0.25, `sub-ship monument sits at y ≈ -H (-12), got ${monFrame.origin[1]}`);
  assert.ok(Math.abs(monFrame.origin[2]) < 1e-4);
  assert.ok(monFrame.up[1] > 0.999, `upright monument stands along +Y in ship space, got ${monFrame.up}`);

  // Source wiring invariants: opt-in Mouse Aim default, unified 3D viewProj + syncRender, and terrain 3D sky pass
  const flightJs = read('src/flight-sim.js');
  const terrainJs = read('src/terrain-3d.js');
  assert.match(flightJs, /const mouseAim = \{\s*enabled:\s*false,/);
  assert.match(flightJs, /flightCamera:\s*unifiedFlightCamera/);
  assert.match(flightJs, /syncRender:\s*true/);
  assert.match(terrainJs, /uniform mat4 uFlightViewProj;/);
  assert.match(terrainJs, /FLIGHT_SKY_FS/);
});
