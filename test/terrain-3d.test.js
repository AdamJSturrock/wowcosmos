import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { centeredView, projectSphere, unprojectSphere } from '../src/sphere.js';
import {
  buildProceduralDemCanvas,
  computeElevationScale,
  createTerrain3DRenderer,
  DEFAULT_3D_TILT_RAD,
  DEM_MANIFEST_URL,
  ELEVATION_CDN_BASE,
  MAX_TILT_RAD,
  projectTiltedPoint,
  unprojectTiltedPoint,
} from '../src/terrain-3d.js';
import { createEarthControls, createStatusAnnouncer } from '../src/map-earth-controls.js';

const DEG = Math.PI / 180;
const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

// ── Minimal deterministic DOM mock for unit testing map-earth-controls in Node ──
function createMockDom() {
  class MockElement {
    constructor(tagName, ownerDocument) {
      this.tagName = tagName.toUpperCase();
      this.ownerDocument = ownerDocument;
      this.children = [];
      this.parentNode = null;
      this.attributes = new Map();
      this.listeners = new Map();
      this.hidden = false;
      this.tabIndex = 0;
      this.textContent = '';
      this._innerHTML = '';
      this._focused = false;
      this.style = {
        _props: new Map(),
        transform: '',
        setProperty(k, v) { this._props.set(k, v); },
        getPropertyValue(k) { return this._props.get(k) || ''; },
      };
    }

    get className() { return this.attributes.get('class') || ''; }
    set className(v) { this.attributes.set('class', String(v)); }

    get id() { return this.attributes.get('id') || ''; }
    set id(v) { this.attributes.set('id', String(v)); }

    get innerHTML() { return this._innerHTML; }
    set innerHTML(html) {
      this._innerHTML = String(html);
      // Extract compass needle child if present in SVG markup so querySelector works.
      if (this._innerHTML.includes('earth-compass-needle')) {
        const needle = new MockElement('g', this.ownerDocument);
        needle.className = 'earth-compass-needle';
        this.children.push(needle);
        needle.parentNode = this;
      }
    }

    setAttribute(name, value) {
      this.attributes.set(name, String(value));
    }

    getAttribute(name) {
      return this.attributes.has(name) ? this.attributes.get(name) : null;
    }

    hasAttribute(name) {
      return this.attributes.has(name);
    }

    removeAttribute(name) {
      this.attributes.delete(name);
    }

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
        target: this,
        currentTarget: this,
        defaultPrevented: false,
        preventDefault() { this.defaultPrevented = true; },
        ...event,
      };
      let node = this;
      while (node) {
        evt.currentTarget = node;
        for (const fn of node.listeners.get(evt.type) || []) {
          fn(evt);
        }
        node = evt.bubbles === false ? null : node.parentNode;
      }
      return evt;
    }

    click() {
      return this.dispatchEvent({ type: 'click', bubbles: true });
    }

    focus() {
      this.ownerDocument.activeElement = this;
      this.dispatchEvent({ type: 'focusin', bubbles: true });
    }

    querySelector(selector) {
      const cls = selector.startsWith('.') ? selector.slice(1) : null;
      for (const child of this.children) {
        if (cls && child.className.split(/\s+/).includes(cls)) return child;
        const found = child.querySelector(selector);
        if (found) return found;
      }
      return null;
    }
  }

  const doc = {
    activeElement: null,
    body: null,
    createElement(tag) { return new MockElement(tag, doc); },
    createElementNS(_ns, tag) { return new MockElement(tag, doc); },
  };
  doc.body = new MockElement('body', doc);
  return { doc, MockElement };
}

// ── Minimal WebGL1 state-tracking mock ──────────────────────────────────
function createMockGl() {
  let activeProgram = { id: 'sphere-program' };
  let activeTexture = 0x84C0;
  let arrayBuffer = { id: 'sphere-quad' };
  let elementBuffer = null;
  let viewport = new Int32Array([0, 0, 1280, 720]);
  let depthMask = true;
  const enabled = new Set();
  const boundTextures = new Map([[0x84C0, { id: 'sphere-atlas' }]]);
  const calls = {
    drawElements: [],
    deletedBuffers: [],
    deletedPrograms: [],
    deletedTextures: [],
  };

  const gl = {
    VERTEX_SHADER: 0x8B31,
    FRAGMENT_SHADER: 0x8B30,
    COMPILE_STATUS: 0x8B81,
    LINK_STATUS: 0x8B82,
    ARRAY_BUFFER: 0x8892,
    ELEMENT_ARRAY_BUFFER: 0x8893,
    STATIC_DRAW: 0x88E4,
    FLOAT: 0x1406,
    UNSIGNED_SHORT: 0x1403,
    UNSIGNED_BYTE: 0x1401,
    TRIANGLES: 0x0004,
    TEXTURE0: 0x84C0,
    TEXTURE_2D: 0x0DE1,
    RGBA: 0x1908,
    LINEAR: 0x2601,
    CLAMP_TO_EDGE: 0x812F,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    UNPACK_PREMULTIPLY_ALPHA_WEBGL: 0x9241,
    DEPTH_TEST: 0x0B71,
    CULL_FACE: 0x0B44,
    BLEND: 0x0BE2,
    LESS: 0x0201,
    SRC_ALPHA: 0x0302,
    ONE_MINUS_SRC_ALPHA: 0x0303,
    ONE: 0x0001,
    COLOR_BUFFER_BIT: 0x4000,
    DEPTH_BUFFER_BIT: 0x0100,
    CURRENT_PROGRAM: 0x8B8D,
    ACTIVE_TEXTURE: 0x84E0,
    ARRAY_BUFFER_BINDING: 0x8894,
    ELEMENT_ARRAY_BUFFER_BINDING: 0x8895,
    VIEWPORT: 0x0BA2,
    DEPTH_WRITEMASK: 0x0B72,
    TEXTURE_BINDING_2D: 0x8069,
    MAX_VERTEX_TEXTURE_IMAGE_UNITS: 0x8B4C,

    createShader: type => ({ type }),
    shaderSource: () => {},
    compileShader: () => {},
    getShaderParameter: () => true,
    deleteShader: () => {},
    createProgram: () => ({ id: 'terrain-program' }),
    attachShader: () => {},
    linkProgram: () => {},
    getProgramParameter: () => true,
    deleteProgram: p => calls.deletedPrograms.push(p),
    useProgram: p => { activeProgram = p; },
    getAttribLocation: () => 1,
    getUniformLocation: (_p, name) => name,
    createBuffer: () => ({ id: `buf-${Math.random()}` }),
    deleteBuffer: b => calls.deletedBuffers.push(b),
    bindBuffer: (target, buf) => {
      if (target === gl.ARRAY_BUFFER) arrayBuffer = buf;
      if (target === gl.ELEMENT_ARRAY_BUFFER) elementBuffer = buf;
    },
    bufferData: () => {},
    enableVertexAttribArray: () => {},
    disableVertexAttribArray: () => {},
    vertexAttribPointer: () => {},
    createTexture: () => ({ id: `tex-${Math.random()}` }),
    deleteTexture: t => calls.deletedTextures.push(t),
    activeTexture: unit => { activeTexture = unit; },
    bindTexture: (_target, tex) => { boundTextures.set(activeTexture, tex); },
    texParameteri: () => {},
    pixelStorei: () => {},
    texImage2D: () => {},
    uniform1i: () => {},
    uniform1f: () => {},
    uniform2f: () => {},
    uniform3f: () => {},
    uniform3fv: () => {},
    uniform4f: () => {},
    viewport: (x, y, w, h) => { viewport = new Int32Array([x, y, w, h]); },
    clearColor: () => {},
    clear: () => {},
    enable: cap => enabled.add(cap),
    disable: cap => enabled.delete(cap),
    isEnabled: cap => enabled.has(cap),
    depthFunc: () => {},
    depthMask: m => { depthMask = m; },
    blendFuncSeparate: () => {},
    drawElements: (mode, count, type, offset) => {
      calls.drawElements.push({ mode, count, type, offset });
    },
    isContextLost: () => false,
    getParameter: pname => {
      if (pname === gl.CURRENT_PROGRAM) return activeProgram;
      if (pname === gl.ACTIVE_TEXTURE) return activeTexture;
      if (pname === gl.ARRAY_BUFFER_BINDING) return arrayBuffer;
      if (pname === gl.ELEMENT_ARRAY_BUFFER_BINDING) return elementBuffer;
      if (pname === gl.VIEWPORT) return new Int32Array(viewport);
      if (pname === gl.DEPTH_WRITEMASK) return depthMask;
      if (pname === gl.TEXTURE_BINDING_2D) return boundTextures.get(activeTexture) ?? null;
      if (pname === gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) return 16;
      return null;
    },
    _state: () => ({ activeProgram, activeTexture, arrayBuffer, elementBuffer, viewport, depthMask, enabled: [...enabled], boundTextures }),
    _calls: calls,
  };
  return gl;
}

// ── 1. Terrain-3D Constants & Projection Tests ──────────────────────────
test('terrain-3d exports required constants and CDN URLs', () => {
  assert.equal(ELEVATION_CDN_BASE, 'https://models.wowcosmos.com/elevation');
  assert.equal(DEM_MANIFEST_URL, 'https://models.wowcosmos.com/elevation/manifest.json');
  assert.equal(MAX_TILT_RAD, 0.96);
  assert.equal(DEFAULT_3D_TILT_RAD, 0.84);
  assert.ok(computeElevationScale(1, DEFAULT_3D_TILT_RAD) > 0);
  assert.equal(computeElevationScale(1, 0), 0);
});

test('projectTiltedPoint and unprojectTiltedPoint degrade cleanly to sphere orthographic math at tilt=0, bearing=0', () => {
  const view = centeredView(740, 360, 2.2);
  const params = {
    width: 1280,
    height: 720,
    center: [640, 360],
    radius: 680,
    view,
    tilt: 0,
    bearing: 0,
    elevationScale: 0,
  };

  for (const [wx, wy] of [[740, 360], [820, 310], [650, 440], [700, 280]]) {
    const [sx, sy, depth] = projectTiltedPoint(wx, wy, 0, params);
    const [px, py, pz] = projectSphere(wx, wy, view);
    assert.ok(Math.abs(sx - (params.center[0] + px * params.radius)) < 1e-9);
    assert.ok(Math.abs(sy - (params.center[1] - py * params.radius)) < 1e-9);
    assert.ok(Math.abs(depth - pz) < 1e-9);

    const roundTrip = unprojectTiltedPoint(sx, sy, params);
    const ortho = unprojectSphere((sx - params.center[0]) / params.radius, (params.center[1] - sy) / params.radius, view);
    assert.ok(roundTrip && ortho);
    assert.ok(Math.abs(roundTrip[0] - wx) < 1e-6);
    assert.ok(Math.abs(roundTrip[1] - wy) < 1e-6);
    assert.ok(Math.abs(roundTrip[0] - ortho[0]) < 1e-6);
    assert.ok(Math.abs(roundTrip[1] - ortho[1]) < 1e-6);
  }
});

test('projectTiltedPoint / unprojectTiltedPoint round-trip accurately across tilt=0, 0.84 and bearings ±45°, 180°', () => {
  const view = centeredView(680, 390, 3.0);
  const testPoints = [
    [680, 390],
    [760, 350],
    [610, 430],
    [720, 445],
    [640, 330],
  ];

  const configs = [
    { tilt: 0, bearing: 0 },
    { tilt: DEFAULT_3D_TILT_RAD, bearing: 0 },
    { tilt: DEFAULT_3D_TILT_RAD, bearing: 45 * DEG },
    { tilt: DEFAULT_3D_TILT_RAD, bearing: -45 * DEG },
    { tilt: DEFAULT_3D_TILT_RAD, bearing: 180 * DEG },
    { tilt: 0, bearing: 45 * DEG },
    { tilt: 0, bearing: -45 * DEG },
    { tilt: 0, bearing: 180 * DEG },
  ];

  for (const { tilt, bearing } of configs) {
    const params = {
      width: 1440,
      height: 900,
      center: [720, 450],
      radius: 900,
      view,
      tilt,
      bearing,
      elevationScale: 0.03,
    };

    for (const [wx, wy] of testPoints) {
      const [sx, sy, depth] = projectTiltedPoint(wx, wy, 0, params);
      assert.ok(Number.isFinite(sx) && Number.isFinite(sy), 'projected coords finite');
      assert.ok(depth > 0, `expected visible depth > 0 for (${wx},${wy}) at tilt=${tilt} bearing=${bearing}`);

      const inv = unprojectTiltedPoint(sx, sy, params);
      assert.ok(inv, `expected non-null unproject at tilt=${tilt} bearing=${bearing}`);
      assert.ok(Math.abs(inv[0] - wx) < 1e-5, `wx mismatch: ${inv[0]} vs ${wx} (tilt=${tilt}, bearing=${bearing})`);
      assert.ok(Math.abs(inv[1] - wy) < 1e-5, `wy mismatch: ${inv[1]} vs ${wy} (tilt=${tilt}, bearing=${bearing})`);
    }
  }
});

test('bearing rotation preserves center point and rotates North vector accurately', () => {
  const centerWorld = [600, 416];
  const northWorld = [600, 366]; // smaller wy = further North on Azeroth chart
  const view = centeredView(centerWorld[0], centerWorld[1], 2.5);
  const baseParams = {
    width: 1200,
    height: 800,
    center: [600, 400],
    radius: 720,
    view,
    tilt: 0,
    elevationScale: 0,
  };

  for (const bearingDeg of [0, 45, -45, 90, 180]) {
    const params = { ...baseParams, bearing: bearingDeg * DEG };

    // Center point must stay pinned at screen center for every bearing.
    const [cx, cy] = projectTiltedPoint(centerWorld[0], centerWorld[1], 0, params);
    assert.ok(Math.abs(cx - 600) < 1e-6, `center X drifted at bearing ${bearingDeg}°: ${cx}`);
    assert.ok(Math.abs(cy - 400) < 1e-6, `center Y drifted at bearing ${bearingDeg}°: ${cy}`);

    // North vector angle relative to screen-up (0, -1), measured clockwise in degrees,
    // must equal -bearingDeg (matching compass needle transform: rotate(-bearingDeg)).
    const [nx, ny] = projectTiltedPoint(northWorld[0], northWorld[1], 0, params);
    const dx = nx - cx;
    const dy = ny - cy;
    const actualClockwiseFromUp = Math.atan2(dx, -dy) * (180 / Math.PI);
    const expected = (((-bearingDeg) % 360) + 540) % 360 - 180;
    let diff = Math.abs(actualClockwiseFromUp - expected);
    if (diff > 180) diff = 360 - diff;
    assert.ok(diff < 0.25, `North rotated by ${actualClockwiseFromUp.toFixed(2)}° instead of ${expected}° at bearing ${bearingDeg}°`);
  }

  // Elevation lifts a peak upward (smaller screen Y) when tilted.
  const tiltedParams = { ...baseParams, tilt: DEFAULT_3D_TILT_RAD, bearing: 0, elevationScale: 0.04 };
  const [, seaY] = projectTiltedPoint(centerWorld[0], centerWorld[1], 0, tiltedParams);
  const [, peakY] = projectTiltedPoint(centerWorld[0], centerWorld[1], 1, tiltedParams);
  assert.ok(peakY < seaY - 10, `expected elevated peak (${peakY}) above sea level (${seaY})`);
});

test('buildProceduralDemCanvas distinguishes ocean from mountainous landmass and encodes RG16', () => {
  const w = 64;
  const h = 32;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const inIsland = x >= 20 && x <= 44 && y >= 8 && y <= 24;
      const isPeak = x >= 29 && x <= 35 && y >= 13 && y <= 19;
      if (isPeak) {
        // Snow-capped highland peak (bright neutral)
        rgba[i] = 238; rgba[i + 1] = 236; rgba[i + 2] = 230; rgba[i + 3] = 255;
      } else if (inIsland) {
        // Warm green/ochre landmass
        rgba[i] = 142; rgba[i + 1] = 128; rgba[i + 2] = 74; rgba[i + 3] = 255;
      } else {
        // Deep Azeroth ocean blue-teal
        rgba[i] = 22; rgba[i + 1] = 66; rgba[i + 2] = 112; rgba[i + 3] = 255;
      }
    }
  }

  const dem = buildProceduralDemCanvas({ data: rgba, width: w, height: h }, w, h);
  assert.equal(dem.width, w);
  assert.equal(dem.height, h);
  assert.ok(dem.demData instanceof Float32Array);

  const oceanIdx = 2 * w + 2;
  const peakIdx = 16 * w + 32;
  const oceanH = dem.data[oceanIdx * 4] / 255 + (dem.data[oceanIdx * 4 + 1] / 255) / 255;
  const peakH = dem.data[peakIdx * 4] / 255 + (dem.data[peakIdx * 4 + 1] / 255) / 255;

  assert.ok(oceanH < 0.04, `expected ocean elevation < 0.04, got ${oceanH}`);
  assert.ok(peakH > 0.35, `expected mountain peak elevation > 0.35, got ${peakH}`);
  assert.ok(peakH > oceanH * 10);
});

test('createTerrain3DRenderer shares WebGL1 context, uses 144x144/88x88 grids, preserves GL state, and disposes cleanly', () => {
  const gl = createMockGl();
  const desktop = createTerrain3DRenderer(gl, { mobile: false });
  assert.deepEqual(desktop.gridSize, { cols: 144, rows: 144 });

  // Verify initial state was restored after init.
  assert.equal(gl._state().activeProgram.id, 'sphere-program');
  assert.equal(gl._state().arrayBuffer.id, 'sphere-quad');

  // Prime procedural DEM and verify CPU sampleElevation works.
  const rgba = new Uint8ClampedArray(16 * 8 * 4);
  for (let i = 0; i < 16 * 8; i++) {
    rgba[i * 4] = 220; rgba[i * 4 + 1] = 210; rgba[i * 4 + 2] = 180; rgba[i * 4 + 3] = 255;
  }
  desktop.setProceduralDem({ data: rgba, width: 16, height: 8 }, 'kalimdor');
  assert.equal(desktop.hasDem('kalimdor'), true);
  assert.ok(desktop.sampleElevation('kalimdor', 0.5, 0.5) > 0.1);

  const ok = desktop.draw({
    width: 1280,
    height: 720,
    center: [640, 360],
    radius: 520,
    view: centeredView(600, 416, 2),
    tilt: DEFAULT_3D_TILT_RAD,
    bearing: 0.3,
    regionId: 'kalimdor',
    pixelRatio: 1,
  });
  assert.equal(ok, true);
  assert.equal(gl._calls.drawElements.length, 1);
  assert.equal(gl._calls.drawElements[0].count, 144 * 144 * 6);
  assert.equal(gl._calls.drawElements[0].type, gl.UNSIGNED_SHORT);

  // Confirm GL state was restored back to sphere-surface.js bindings.
  const after = gl._state();
  assert.equal(after.activeProgram.id, 'sphere-program');
  assert.equal(after.activeTexture, gl.TEXTURE0);
  assert.equal(after.arrayBuffer.id, 'sphere-quad');
  assert.equal(after.enabled.includes(gl.DEPTH_TEST), false);
  assert.equal(after.boundTextures.get(gl.TEXTURE0).id, 'sphere-atlas');

  desktop.dispose();
  assert.ok(gl._calls.deletedBuffers.length >= 2);
  assert.equal(gl._calls.deletedPrograms.length, 1);
  assert.ok(gl._calls.deletedTextures.length >= 2);

  // Mobile grid uses 88x88 cells.
  const mobile = createTerrain3DRenderer(gl, { mobile: true });
  assert.deepEqual(mobile.gridSize, { cols: 88, rows: 88 });
  mobile.dispose();
});

// ── 2. Google Earth Observatory Control Dock Tests ──────────────────────
test('map-earth-controls builds accessible toolbar with proper ARIA roles, focusgroup, and aria-pressed only on toggles', () => {
  const { doc } = createMockDom();
  const container = doc.createElement('div');
  const statusEl = doc.createElement('p');
  const prevHtmlEl = globalThis.HTMLElement;
  // Simulate browser without native focusGroup to verify roving-tabindex fallback installs.
  globalThis.HTMLElement = { prototype: {} };

  const events = [];
  let controls;
  try {
    controls = createEarthControls({
      container,
      statusEl,
      onPegmanToggle: active => events.push(['pegman', active]),
      onRecenter: () => events.push(['recenter']),
      onToggle3D: active => events.push(['3d', active]),
      onResetNorth: opts => events.push(['north', opts]),
      onOrbitBearing: info => events.push(['orbit', info]),
      onZoomIn: () => events.push(['zoom-in']),
      onZoomOut: () => events.push(['zoom-out']),
      onPlayGuesser: () => events.push(['guesser']),
    });

    const bar = controls.element;
    assert.equal(bar.getAttribute('role'), 'toolbar');
    assert.equal(bar.getAttribute('aria-label'), 'Map navigation');
    assert.match(bar.getAttribute('focusgroup') || '', /^toolbar wrap\b/);

    // Zoom pill wrapped in role="group" aria-label="Zoom".
    const zoomGroup = controls.buttons.zoomIn.parentNode;
    assert.equal(zoomGroup.getAttribute('role'), 'group');
    assert.equal(zoomGroup.getAttribute('aria-label'), 'Zoom');

    // All buttons are native <button type="button"> with accessible names.
    for (const [name, btn] of Object.entries(controls.buttons)) {
      assert.equal(btn.tagName, 'BUTTON', `${name} is a native button`);
      assert.equal(btn.getAttribute('type'), 'button', `${name} has type="button"`);
      assert.ok(btn.getAttribute('aria-label'), `${name} has aria-label`);
    }

    // aria-pressed ONLY on toggles (pegman, toggle3D) and NOT on action buttons.
    assert.equal(controls.buttons.pegman.getAttribute('aria-pressed'), 'false');
    assert.equal(controls.buttons.toggle3D.getAttribute('aria-pressed'), 'false');
    for (const actionKey of ['recenter', 'compass', 'zoomIn', 'zoomOut', 'guesser']) {
      assert.equal(
        controls.buttons[actionKey].hasAttribute('aria-pressed'),
        false,
        `action button ${actionKey} must NOT have aria-pressed`,
      );
    }

    // Roving tabindex fallback: exactly one button has tabIndex === 0.
    const tabbable = Object.values(controls.buttons).filter(b => b.tabIndex === 0);
    assert.equal(tabbable.length, 1);

    // ArrowDown moves focus within the vertical toolbar and wraps around; Tab is NOT prevented.
    const firstBtn = tabbable[0];
    firstBtn.focus();
    const downEvt = firstBtn.dispatchEvent({ type: 'keydown', key: 'ArrowDown', bubbles: true });
    assert.equal(downEvt.defaultPrevented, true);
    assert.notEqual(doc.activeElement, firstBtn);
    assert.equal(doc.activeElement.tabIndex, 0);
    assert.equal(firstBtn.tabIndex, -1);

    const tabEvt = doc.activeElement.dispatchEvent({ type: 'keydown', key: 'Tab', bubbles: true });
    assert.equal(tabEvt.defaultPrevented, false);

    // State transitions & callbacks.
    controls.buttons.pegman.click();
    assert.equal(controls.buttons.pegman.getAttribute('aria-pressed'), 'true');
    assert.equal(statusEl.textContent, 'Street View active');

    controls.buttons.toggle3D.click();
    assert.equal(controls.buttons.toggle3D.getAttribute('aria-pressed'), 'true');
    assert.equal(controls.buttons.toggle3D.getAttribute('data-mode'), '3d');
    assert.equal(statusEl.textContent, '3D terrain view enabled');

    // External update syncs compass rotation and active halo when |bearing| > 1 deg.
    controls.update({ bearing: 45 * DEG, is3D: false, canZoomIn: false });
    assert.equal(controls.buttons.toggle3D.getAttribute('aria-pressed'), 'false');
    assert.equal(controls.buttons.compass.getAttribute('data-rotated'), 'true');
    const needle = controls.buttons.compass.querySelector('.earth-compass-needle');
    assert.equal(needle.style.transform, 'rotate(-45.00deg)');

    // Disabled zoom button uses aria-disabled="true" and ignores clicks.
    assert.equal(controls.buttons.zoomIn.getAttribute('aria-disabled'), 'true');
    const zoomCountBefore = events.filter(e => e[0] === 'zoom-in').length;
    controls.buttons.zoomIn.click();
    assert.equal(events.filter(e => e[0] === 'zoom-in').length, zoomCountBefore);

    // Compass horizontal pointer drag orbits bearing without triggering click reset.
    controls.buttons.compass.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 1, clientX: 100 });
    controls.buttons.compass.dispatchEvent({ type: 'pointermove', pointerId: 1, clientX: 120 });
    controls.buttons.compass.dispatchEvent({ type: 'pointerup', pointerId: 1, clientX: 120 });
    assert.ok(events.some(e => e[0] === 'orbit'), 'compass drag emitted onOrbitBearing');
    const northBefore = events.filter(e => e[0] === 'north').length;
    controls.buttons.compass.click(); // suppressed right after drag
    assert.equal(events.filter(e => e[0] === 'north').length, northBefore);

    // Next normal click resets North; dblclick resets North + tilt.
    controls.buttons.compass.click();
    assert.deepEqual(events.at(-1), ['north', { resetTilt: false }]);
    assert.equal(controls.buttons.compass.getAttribute('data-rotated'), 'false');

    controls.buttons.compass.dispatchEvent({ type: 'dblclick', bubbles: true });
    assert.deepEqual(events.at(-1), ['north', { resetTilt: true }]);

    controls.dispose();
    assert.equal(container.children.length, 0);
  } finally {
    globalThis.HTMLElement = prevHtmlEl;
  }
});

test('map-earth-controls skips roving-tabindex fallback when native focusGroup is supported', () => {
  const { doc } = createMockDom();
  const container = doc.createElement('div');
  const prevHtmlEl = globalThis.HTMLElement;
  globalThis.HTMLElement = { prototype: { focusGroup: '' } };

  try {
    const controls = createEarthControls({ container });
    // None of the buttons should have tabIndex forced to -1 by JS fallback.
    for (const btn of Object.values(controls.buttons)) {
      assert.equal(btn.tabIndex, 0);
    }
    controls.dispose();
  } finally {
    globalThis.HTMLElement = prevHtmlEl;
  }
});

test('createStatusAnnouncer sets role="status" outside toolbar and updates status text', () => {
  const { doc } = createMockDom();
  const statusEl = doc.createElement('p');
  const announcer = createStatusAnnouncer(statusEl);
  assert.equal(statusEl.getAttribute('role'), 'status');
  announcer.announce('Compass reset to North');
  assert.equal(statusEl.textContent, 'Compass reset to North');
  announcer.dispose();
});

test('map-earth-controls.css enforces WoWCosmos tokens, accessible target sizing, reduced motion, and mobile UX harmony', () => {
  const css = read('src/map-earth-controls.css');
  assert.match(css, /#181524eb/);
  assert.match(css, /#79678f/);
  assert.match(css, /#7042a0/);
  assert.match(css, /#c9a6ff/);
  assert.match(css, /min-inline-size:\s*var\(--earth-size\)/);
  assert.match(css, /min-block-size:\s*var\(--earth-size\)/);
  assert.match(css, /@media\s*\(pointer:\s*coarse\)[\s\S]*--earth-size:\s*44px/);
  assert.match(css, /:focus-visible\s*\{[^}]*outline-offset:/);
  assert.match(css, /@media\s*\(hover:\s*hover\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*no-preference\)/);
  assert.match(css, /@media\s*\(forced-colors:\s*active\)/);
  assert.match(css, /\[aria-pressed="true"\]/);
  assert.match(css, /@media\s*\(max-width:\s*780px\)/);
  assert.match(css, /#region-soundtrack:not\(\[hidden\]\)/);
  assert.match(css, /data-mobile-sheet="expanded"/);
  assert.match(css, /data-mobile-layers="open"/);
  assert.match(css, /data-mobile-era="expanded"/);
  assert.match(css, /data-mobile-clean="true"/);
});
