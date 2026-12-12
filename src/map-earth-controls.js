const SVG_NS = 'http://www.w3.org/2000/svg';
const RAD_TO_DEG = 180 / Math.PI;
const COMPASS_DRAG_THRESHOLD_PX = 4;
const COMPASS_RAD_PER_PX = 0.012;

let hintIdCounter = 0;

function normalizeDegrees(deg) {
  let d = ((Number(deg) || 0) % 360 + 540) % 360 - 180;
  if (Object.is(d, -0) || Math.abs(d) < 1e-6) d = 0;
  return d;
}

function createEl(doc, tag, attrs = {}) {
  const el = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'className') el.className = v;
    else if (k === 'textContent') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  return el;
}

function createSvg(doc, viewBox, width, height, childrenMarkup, extraClass = '') {
  const svg = doc.createElementNS
    ? doc.createElementNS(SVG_NS, 'svg')
    : doc.createElement('svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  if (extraClass) svg.setAttribute('class', extraClass);
  svg.innerHTML = childrenMarkup;
  return svg;
}

function isAriaDisabled(btn) {
  return btn?.getAttribute('aria-disabled') === 'true';
}

function setAriaDisabled(btn, disabled) {
  if (!btn) return;
  if (disabled) btn.setAttribute('aria-disabled', 'true');
  else btn.removeAttribute('aria-disabled');
}

function buildIcons(doc) {
  return {
    guesser: () => createSvg(
      doc,
      '0 0 24 24',
      19,
      19,
      '<path d="M12 2.75a7.25 7.25 0 0 0-7.25 7.25c0 5.1 7.25 11.25 7.25 11.25s7.25-6.15 7.25-11.25A7.25 7.25 0 0 0 12 2.75Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>' +
      '<path d="M12 6.8l.95 2.1 2.25.25-1.7 1.5.48 2.2-1.98-1.15-1.98 1.15.48-2.2-1.7-1.5 2.25-.25L12 6.8Z" fill="currentColor"/>',
      'earth-icon earth-icon--guesser',
    ),
    flightSim: () => createSvg(
      doc,
      '0 0 28 28',
      24,
      24,
      '<circle cx="14" cy="14" r="10.2" fill="none" stroke="currentColor" stroke-opacity="0.34" stroke-width="1.15" stroke-dasharray="2.4 2.2"/>' +
      '<path d="M2.6 11.4c3.4-.3 6.2.8 8.3 2.7l-1.3 2.3c-2.6-.5-5-.3-7 .8 1.5-2.1 1.7-4 0-5.8Zm22.8 0c-3.4-.3-6.2.8-8.3 2.7l1.3 2.3c2.6-.5 5-.3 7 .8-1.5-2.1-1.7-4 0-5.8Z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>' +
      '<path d="M14 4.2 16.4 12.2 14 23.4 11.6 12.2 14 4.2Z" fill="currentColor" fill-opacity="0.38" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<circle cx="14" cy="12.8" r="1.8" fill="currentColor"/>',
      'earth-icon earth-icon--flight-sim',
    ),
    pegman: () => createSvg(
      doc,
      '0 0 24 24',
      20,
      20,
      '<circle cx="12" cy="5.2" r="2.55" fill="currentColor"/>' +
      '<path d="M8.4 9.5c0-.95.75-1.65 1.7-1.65h3.8c.95 0 1.7.7 1.7 1.65v4.1a1.1 1.1 0 0 1-2.2 0v-2.6h-.3v9.15a1.15 1.15 0 0 1-2.3 0V15h-.6v5.15a1.15 1.15 0 0 1-2.3 0V11h-.3v2.6a1.1 1.1 0 0 1-2.2 0V9.5h3Z" fill="currentColor"/>',
      'earth-icon earth-icon--pegman',
    ),
    recenter: () => createSvg(
      doc,
      '0 0 24 24',
      19,
      19,
      '<circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" stroke-width="1.65"/>' +
      '<circle cx="12" cy="12" r="2.1" fill="currentColor"/>' +
      '<path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/>',
      'earth-icon earth-icon--recenter',
    ),
    compass: () => createSvg(
      doc,
      '0 0 28 28',
      24,
      24,
      '<circle cx="14" cy="14" r="11.5" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.15"/>' +
      '<path d="M14 2.5v1.8M14 23.7v1.8M2.5 14h1.8M23.7 14h1.8" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.15" stroke-linecap="round"/>' +
      '<g class="earth-compass-needle" style="transform-origin:14px 14px">' +
      '<polygon class="earth-compass-north" points="14,4.2 17.1,14 10.9,14" fill="#e85d6a"/>' +
      '<polygon class="earth-compass-south" points="14,23.8 17.1,14 10.9,14" fill="#d8cfe6"/>' +
      '<circle cx="14" cy="14" r="1.75" fill="#181524" stroke="#eee8f7" stroke-width="1.1"/>' +
      '</g>',
      'earth-icon earth-icon--compass',
    ),
    zoomIn: () => createSvg(
      doc,
      '0 0 20 20',
      17,
      17,
      '<path d="M10 4.25v11.5M4.25 10h11.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
      'earth-icon earth-icon--zoom-in',
    ),
    zoomOut: () => createSvg(
      doc,
      '0 0 20 20',
      17,
      17,
      '<path d="M4.25 10h11.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
      'earth-icon earth-icon--zoom-out',
    ),
    // 2D flat layers icon (shown when 3D terrain relief is OFF)
    terrainOff: () => createSvg(
      doc,
      '0 0 24 24',
      20,
      20,
      '<path d="M12 5.2 3.5 9.8 12 14.4 20.5 9.8 12 5.2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>'
      + '<path d="M4.5 14.4 12 18.4 19.5 14.4" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>',
      'earth-icon earth-icon--state-off earth-icon--terrain-off',
    ),
    // 3D mountain peaks relief icon (shown when 3D terrain relief is ON)
    terrainOn: () => createSvg(
      doc,
      '0 0 24 24',
      20,
      20,
      '<path d="M2.8 17.5 8.9 7.6 13.4 14.2 16.4 10.3 21.2 17.5Z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>'
      + '<path d="M6.8 11 8.9 7.6 11.1 10.8 9.6 10.1 8.4 11.2Z" fill="currentColor"/>'
      + '<path d="M2.8 17.5h18.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
      'earth-icon earth-icon--state-on earth-icon--terrain-on',
    ),
    // Folded painted map icon (shown when Painted Artwork basemap is active / Satellite OFF)
    mapArtwork: () => createSvg(
      doc,
      '0 0 24 24',
      19,
      19,
      '<path d="M3.5 6.4 9 4.4 15 6.8 20.5 4.8V17.6L15 19.6 9 17.2 3.5 19.2Z" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/>'
      + '<path d="M9 4.4v12.8M15 6.8v12.8" stroke="currentColor" stroke-width="1.45" opacity="0.78"/>',
      'earth-icon earth-icon--state-off earth-icon--map-artwork',
    ),
    // Orbital satellite icon (shown when In-Game Satellite minimap basemap is ON)
    mapSatellite: () => createSvg(
      doc,
      '0 0 24 24',
      20,
      20,
      '<rect x="9.6" y="9.6" width="4.8" height="4.8" rx="1" transform="rotate(-45 12 12)" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.6"/>'
      + '<path d="M4.2 7.2 7.2 4.2 10.4 7.4 7.4 10.4Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'
      + '<path d="M13.6 16.6 16.6 13.6 19.8 16.8 16.8 19.8Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'
      + '<path d="M14.8 9.2A4.6 4.6 0 0 1 19 4.8M14.4 12.2A7.5 7.5 0 0 1 20.4 6.2" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" opacity="0.88"/>',
      'earth-icon earth-icon--state-on earth-icon--map-satellite',
    ),
  };
}

/**
 * Creates a compact accessible status announcement helper that writes to a live region
 * outside the toolbar without interrupting focus.
 *
 * @param {HTMLElement | null | undefined} statusEl
 */
export function createStatusAnnouncer(statusEl) {
  let lastMessage = '';
  let clearTimer = null;

  if (statusEl && !statusEl.getAttribute('role') && !statusEl.getAttribute('aria-live')) {
    statusEl.setAttribute('role', 'status');
  }

  function announce(message) {
    if (!statusEl || !message) return;
    const text = String(message).trim();
    if (!text) return;
    if (clearTimer) {
      clearTimeout(clearTimer);
      clearTimer = null;
    }
    if (text === lastMessage && statusEl.textContent === text) {
      statusEl.textContent = '';
      clearTimer = setTimeout(() => {
        clearTimer = null;
        statusEl.textContent = text;
      }, 20);
    } else {
      statusEl.textContent = text;
    }
    lastMessage = text;
  }

  function dispose() {
    if (clearTimer) {
      clearTimeout(clearTimer);
      clearTimer = null;
    }
  }

  return { announce, dispose };
}

/**
 * Builds the WoWCosmos Google Earth Observatory Bottom-Right Control Dock.
 *
 * Follows modern-web-guidance `toolbar`, `accessibility`, `form-factor-adaptation`, and `motion`:
 * - Uses `role="toolbar"`, `aria-orientation="vertical"`, `focusgroup="toolbar wrap block"`, `aria-label="Map navigation"`.
 * - Installs JS roving-tabindex fallback ONLY when `!('focusGroup' in HTMLElement.prototype)`.
 * - Wraps zoom actions in `<div role="group" aria-label="Zoom">`.
 * - Uses native `<button type="button">` elements with `aria-pressed` ONLY on toggle buttons (Pegman, 3D).
 * - Uses `aria-disabled="true"` rather than `disabled` so keyboard arrow navigation never skips disabled items.
 */
export function createEarthControls({
  container,
  statusEl = null,
  onFlightSim,
  onPegmanToggle,
  onPegmanPointerDown,
  onPegmanOpen,
  onRecenter,
  onToggle3D,
  onToggleBasemap,
  onResetNorth,
  onOrbitBearing,
  onZoomIn,
  onZoomOut,
  onPlayGuesser,
} = {}) {
  if (!container) throw new Error('createEarthControls requires a container element');
  const doc = container.ownerDocument || document;
  const icons = buildIcons(doc);
  const announcer = createStatusAnnouncer(statusEl);
  const cleanups = [];
  const createdHints = [];
  let pegmanHint = null;

  const listen = (target, type, handler, options) => {
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  };

  const state = {
    flightSimActive: false,
    pegmanActive: false,
    pegmanOpensDialog: false,
    is3D: false,
    basemap: 'artwork',
    bearingRad: 0,
    bearingDeg: 0,
    tiltRad: 0,
  };

  const toolbar = createEl(doc, 'div', {
    className: 'earth-controls',
    role: 'toolbar',
    'aria-orientation': 'vertical',
    focusgroup: 'toolbar wrap block',
    'aria-label': 'Map navigation',
  });

  // Optional WoWGuesser button (shown when callback is provided).
  let guesserBtn = null;
  if (typeof onPlayGuesser === 'function') {
    guesserBtn = createEl(doc, 'button', {
      type: 'button',
      className: 'earth-btn earth-btn--circle earth-btn--guesser',
      'data-earth-control': 'guesser',
      'aria-label': 'Play WoWGuesser',
      title: 'Play WoWGuesser',
    });
    guesserBtn.appendChild(icons.guesser());
    toolbar.appendChild(guesserBtn);
  }

  // Optional Azeroth Flight Simulator toggle button (placed right next to Pegman).
  let flightSimBtn = null;
  if (typeof onFlightSim === 'function') {
    flightSimBtn = createEl(doc, 'button', {
      type: 'button',
      className: 'earth-btn earth-btn--circle earth-btn--flight-sim',
      'data-earth-control': 'flight-sim',
      'aria-label': 'Flight Simulator',
      'aria-pressed': 'false',
      title: 'Flight Simulator (F)',
    });
    flightSimBtn.appendChild(icons.flightSim());
    toolbar.appendChild(flightSimBtn);
  }

  // 1. Pegman Street View toggle circle.
  const pegmanWorldTitle = 'Street View — click or drag onto map';
  const pegmanBtn = createEl(doc, 'button', {
    type: 'button',
    className: 'earth-btn earth-btn--circle earth-btn--pegman',
    'data-earth-control': 'pegman',
    'aria-label': 'Street View',
    'aria-pressed': 'false',
    title: pegmanWorldTitle,
  });
  pegmanBtn.appendChild(icons.pegman());
  toolbar.appendChild(pegmanBtn);

  // 2. Reset / Recenter action circle (NO aria-pressed).
  const recenterBtn = createEl(doc, 'button', {
    type: 'button',
    className: 'earth-btn earth-btn--circle earth-btn--recenter',
    'data-earth-control': 'recenter',
    'aria-label': 'Reset view',
    title: 'Reset view',
  });
  recenterBtn.appendChild(icons.recenter());
  toolbar.appendChild(recenterBtn);

  // 3. 3D / 2D Relief toggle circle (flat layers icon when OFF, 3D mountain peaks icon when ON).
  const toggle3DBtn = createEl(doc, 'button', {
    type: 'button',
    className: 'earth-btn earth-btn--circle earth-btn--3d',
    'data-earth-control': 'toggle-3d',
    'aria-label': '3D terrain view',
    'aria-pressed': 'false',
    'data-mode': '2d',
    title: 'Toggle 3D terrain relief',
  });
  toggle3DBtn.appendChild(icons.terrainOff());
  toggle3DBtn.appendChild(icons.terrainOn());
  toolbar.appendChild(toggle3DBtn);

  // 3b. Basemap switch (folded map icon when Artwork, orbital satellite icon when Satellite minimap).
  let basemapBtn = null;
  if (typeof onToggleBasemap === 'function') {
    basemapBtn = createEl(doc, 'button', {
      type: 'button',
      className: 'earth-btn earth-btn--circle earth-btn--basemap',
      'data-earth-control': 'toggle-basemap',
      'aria-label': 'Minimap basemap',
      'aria-pressed': 'false',
      'data-basemap': 'artwork',
      title: 'Switch between painted artwork and in-game satellite minimap (works in 2D and 3D)',
    });
    basemapBtn.appendChild(icons.mapArtwork());
    basemapBtn.appendChild(icons.mapSatellite());
    toolbar.appendChild(basemapBtn);
  }

  // 4. Live-rotating North Compass action circle (NO aria-pressed).
  const compassBtn = createEl(doc, 'button', {
    type: 'button',
    className: 'earth-btn earth-btn--circle earth-btn--compass',
    'data-earth-control': 'compass',
    'aria-label': 'Reset north',
    'data-rotated': 'false',
    title: 'Reset north (drag to rotate, double-click to reset tilt). Map: right-drag or Ctrl/Shift-drag to rotate and tilt, Q/E to rotate',
  });
  const compassSvg = icons.compass();
  compassBtn.appendChild(compassSvg);
  toolbar.appendChild(compassBtn);

  const compassNeedle = compassSvg.querySelector?.('.earth-compass-needle') || null;

  // 5. Joined Zoom pill wrapped in role="group".
  const zoomGroup = createEl(doc, 'div', {
    className: 'earth-zoom-group',
    role: 'group',
    'aria-label': 'Zoom',
  });

  const zoomInBtn = createEl(doc, 'button', {
    type: 'button',
    className: 'earth-btn earth-btn--zoom earth-btn--zoom-in',
    'data-earth-control': 'zoom-in',
    'aria-label': 'Zoom in',
    title: 'Zoom in',
  });
  zoomInBtn.appendChild(icons.zoomIn());

  const zoomDivider = createEl(doc, 'span', {
    className: 'earth-zoom-divider',
    'aria-hidden': 'true',
  });

  const zoomOutBtn = createEl(doc, 'button', {
    type: 'button',
    className: 'earth-btn earth-btn--zoom earth-btn--zoom-out',
    'data-earth-control': 'zoom-out',
    'aria-label': 'Zoom out',
    title: 'Zoom out',
  });
  zoomOutBtn.appendChild(icons.zoomOut());

  zoomGroup.appendChild(zoomInBtn);
  zoomGroup.appendChild(zoomDivider);
  zoomGroup.appendChild(zoomOutBtn);
  toolbar.appendChild(zoomGroup);

  const buttons = {
    ...(guesserBtn ? { guesser: guesserBtn } : {}),
    ...(flightSimBtn ? { flightSim: flightSimBtn } : {}),
    pegman: pegmanBtn,
    recenter: recenterBtn,
    toggle3D: toggle3DBtn,
    ...(basemapBtn ? { basemap: basemapBtn } : {}),
    compass: compassBtn,
    zoomIn: zoomInBtn,
    zoomOut: zoomOutBtn,
  };

  const allButtons = Object.values(buttons);

  // ── Compass rendering helper ────────────────────────────────────────
  function applyCompassAngle(deg) {
    const normalized = normalizeDegrees(deg);
    state.bearingDeg = normalized;
    state.bearingRad = normalized / RAD_TO_DEG;
    const rotated = Math.abs(normalized) > 1;
    compassBtn.setAttribute('data-rotated', rotated ? 'true' : 'false');
    if (compassNeedle) {
      compassNeedle.style.transform = `rotate(${(-normalized).toFixed(2)}deg)`;
    } else {
      compassBtn.style.setProperty('--earth-compass-rot', `${(-normalized).toFixed(2)}deg`);
    }
  }

  // ── Button event wiring ─────────────────────────────────────────────
  if (guesserBtn) {
    listen(guesserBtn, 'click', () => {
      if (isAriaDisabled(guesserBtn)) return;
      onPlayGuesser();
      announcer.announce('WoWGuesser opened');
    });
  }

  if (flightSimBtn) {
    listen(flightSimBtn, 'click', () => {
      if (flightSimBtn.hidden || isAriaDisabled(flightSimBtn)) return;
      const next = !state.flightSimActive;
      state.flightSimActive = next;
      flightSimBtn.setAttribute('aria-pressed', String(next));
      onFlightSim(next);
      announcer.announce(next ? 'Flight Simulator active' : 'Flight Simulator closed');
    });
  }

  // Pegman supports both click toggle and drag-to-drop pointerdown.
  let pegmanDragged = false;
  let pegmanDownX = 0;
  let pegmanDownY = 0;
  listen(pegmanBtn, 'pointerdown', event => {
    if (pegmanBtn.hidden || isAriaDisabled(pegmanBtn) || state.pegmanOpensDialog) return;
    if (event.button !== undefined && event.button !== 0) return;
    pegmanDragged = false;
    pegmanDownX = event.clientX ?? 0;
    pegmanDownY = event.clientY ?? 0;
    onPegmanPointerDown?.(event);
  });
  listen(pegmanBtn, 'pointermove', event => {
    if (event.buttons === 0 || state.pegmanOpensDialog) return;
    const dist = Math.hypot((event.clientX ?? 0) - pegmanDownX, (event.clientY ?? 0) - pegmanDownY);
    if (dist >= 6) pegmanDragged = true;
  });
  listen(pegmanBtn, 'click', () => {
    if (pegmanBtn.hidden || isAriaDisabled(pegmanBtn)) return;
    if (state.pegmanOpensDialog) {
      onPegmanOpen?.();
      return;
    }
    if (pegmanDragged) {
      pegmanDragged = false;
      return;
    }
    const next = !state.pegmanActive;
    state.pegmanActive = next;
    pegmanBtn.setAttribute('aria-pressed', String(next));
    onPegmanToggle?.(next);
    announcer.announce(next ? 'Street View active' : 'Street View off');
  });

  listen(recenterBtn, 'click', () => {
    if (isAriaDisabled(recenterBtn)) return;
    onRecenter?.();
    announcer.announce('View reset');
  });

  listen(toggle3DBtn, 'click', () => {
    if (isAriaDisabled(toggle3DBtn)) return;
    const next = !state.is3D;
    state.is3D = next;
    toggle3DBtn.setAttribute('aria-pressed', String(next));
    toggle3DBtn.setAttribute('data-mode', next ? '3d' : '2d');
    onToggle3D?.(next);
    announcer.announce(next ? '3D terrain view enabled' : '2D view enabled');
  });

  const applyBasemap = mode => {
    state.basemap = mode === 'minimap' ? 'minimap' : 'artwork';
    if (!basemapBtn) return;
    basemapBtn.setAttribute('aria-pressed', String(state.basemap === 'minimap'));
    basemapBtn.setAttribute('data-basemap', state.basemap);
  };
  if (basemapBtn) {
    listen(basemapBtn, 'click', () => {
      if (isAriaDisabled(basemapBtn)) return;
      const next = state.basemap === 'minimap' ? 'artwork' : 'minimap';
      applyBasemap(next);
      onToggleBasemap?.(next);
      announcer.announce(next === 'minimap' ? 'Minimap basemap enabled' : 'Artwork basemap enabled');
    });
  }

  // Compass: horizontal pointer drag orbits bearing; click resets North; dblclick resets North + tilt.
  let compassPointerId = null;
  let compassStartX = 0;
  let compassLastX = 0;
  let compassDragging = false;
  let suppressCompassClick = false;

  listen(compassBtn, 'pointerdown', event => {
    if (isAriaDisabled(compassBtn)) return;
    if (event.button !== undefined && event.button !== 0) return;
    compassPointerId = event.pointerId ?? 1;
    compassStartX = event.clientX ?? 0;
    compassLastX = compassStartX;
    compassDragging = false;
    suppressCompassClick = false;
    try { compassBtn.setPointerCapture?.(compassPointerId); } catch { /* ignore */ }
  });

  listen(compassBtn, 'pointermove', event => {
    if (compassPointerId === null) return;
    if (event.pointerId !== undefined && event.pointerId !== compassPointerId) return;
    const x = event.clientX ?? compassLastX;
    if (!compassDragging && Math.abs(x - compassStartX) >= COMPASS_DRAG_THRESHOLD_PX) {
      compassDragging = true;
      compassBtn.setAttribute('data-orbiting', 'true');
    }
    if (!compassDragging) return;
    const deltaPx = x - compassLastX;
    compassLastX = x;
    if (deltaPx === 0) return;
    const deltaRad = deltaPx * COMPASS_RAD_PER_PX;
    const nextRad = state.bearingRad + deltaRad;
    applyCompassAngle(nextRad * RAD_TO_DEG);
    onOrbitBearing?.({
      deltaRad,
      bearing: state.bearingRad,
      bearingDeg: state.bearingDeg,
    });
  });

  const finishCompassDrag = event => {
    if (compassPointerId === null) return;
    if (event.pointerId !== undefined && event.pointerId !== compassPointerId) return;
    try { compassBtn.releasePointerCapture?.(compassPointerId); } catch { /* ignore */ }
    if (compassDragging) {
      suppressCompassClick = true;
      compassBtn.removeAttribute('data-orbiting');
    }
    compassPointerId = null;
    compassDragging = false;
  };
  listen(compassBtn, 'pointerup', finishCompassDrag);
  listen(compassBtn, 'pointercancel', finishCompassDrag);

  listen(compassBtn, 'click', () => {
    if (isAriaDisabled(compassBtn)) return;
    if (suppressCompassClick) {
      suppressCompassClick = false;
      return;
    }
    applyCompassAngle(0);
    onResetNorth?.({ resetTilt: false });
    announcer.announce('Compass reset to North');
  });

  listen(compassBtn, 'dblclick', () => {
    if (isAriaDisabled(compassBtn)) return;
    applyCompassAngle(0);
    onResetNorth?.({ resetTilt: true });
    announcer.announce('Compass and tilt reset');
  });

  listen(zoomInBtn, 'click', () => {
    if (isAriaDisabled(zoomInBtn)) return;
    onZoomIn?.();
    announcer.announce('Zoomed in');
  });

  listen(zoomOutBtn, 'click', () => {
    if (isAriaDisabled(zoomOutBtn)) return;
    onZoomOut?.();
    announcer.announce('Zoomed out');
  });

  // ── Native `focusgroup` fallback ONLY when unsupported ──────────────
  const hasNativeFocusGroup = typeof HTMLElement !== 'undefined' && 'focusGroup' in HTMLElement.prototype;
  let ensureTabStop = null;
  if (!hasNativeFocusGroup) {
    const getVisibleItems = () => allButtons.filter(btn => !btn.hidden);
    const setActiveItem = target => {
      for (const btn of allButtons) {
        btn.tabIndex = btn === target ? 0 : -1;
      }
    };
    ensureTabStop = () => {
      const visible = getVisibleItems();
      if (!visible.length) return;
      if (!visible.some(btn => btn.tabIndex === 0)) {
        setActiveItem(visible[0]);
      }
    };
    setActiveItem(getVisibleItems()[0] || allButtons[0]);

    listen(toolbar, 'focusin', event => {
      if (allButtons.includes(event.target)) {
        setActiveItem(event.target);
      }
    });

    listen(toolbar, 'keydown', event => {
      const items = getVisibleItems();
      if (!items.length) return;
      const currentIndex = items.indexOf(event.target);
      if (currentIndex === -1) return;

      const vertical = toolbar.getAttribute('aria-orientation') === 'vertical';
      const rtl = typeof getComputedStyle === 'function'
        ? getComputedStyle(toolbar).direction === 'rtl'
        : false;
      const steps = vertical
        ? { ArrowDown: 1, ArrowUp: -1 }
        : { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 };

      let nextIndex = -1;
      if (event.key in steps) {
        nextIndex = (currentIndex + steps[event.key] + items.length) % items.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = items.length - 1;
      }

      if (nextIndex === -1) return;
      event.preventDefault();
      const target = items[nextIndex];
      setActiveItem(target);
      target.focus?.();
    });
  }

  // ── Progressive enhancement: native interest invoker hint tooltips ──
  const supportsHintTooltips =
    typeof HTMLButtonElement !== 'undefined' &&
    'interestForElement' in HTMLButtonElement.prototype &&
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('position-area', 'inline-start') &&
    Boolean(doc.body);

  if (supportsHintTooltips) {
    for (const btn of allButtons) {
      const titleText = btn.getAttribute('title');
      if (!titleText) continue;
      const id = `earth-ctrl-tip-${++hintIdCounter}`;
      const tip = createEl(doc, 'div', {
        id,
        className: 'earth-control-hint',
        popover: 'hint',
        textContent: titleText,
      });
      const labelText = (btn.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
      const normalizedTip = titleText.trim().replace(/\s+/g, ' ');
      if (normalizedTip !== labelText) {
        tip.setAttribute('role', 'tooltip');
        if (!btn.hasAttribute('aria-describedby')) {
          btn.setAttribute('aria-describedby', id);
        }
      }
      btn.setAttribute('interestfor', id);
      btn.removeAttribute('title');
      doc.body.appendChild(tip);
      createdHints.push(tip);
      if (btn === pegmanBtn) pegmanHint = tip;
    }
  }

  container.appendChild(toolbar);

  /**
   * Synchronizes the control dock UI and ARIA states with live camera/map state.
   */
  function update(next = {}) {
    if (!next || typeof next !== 'object') return;

    if (typeof next.flightSimActive === 'boolean' && flightSimBtn) {
      state.flightSimActive = next.flightSimActive;
      flightSimBtn.setAttribute('aria-pressed', String(next.flightSimActive));
    }
    if (typeof next.flightSimAvailable === 'boolean' && flightSimBtn) {
      setAriaDisabled(flightSimBtn, !next.flightSimAvailable);
    }
    if (typeof next.flightSimHidden === 'boolean' && flightSimBtn) {
      flightSimBtn.hidden = next.flightSimHidden;
      ensureTabStop?.();
    }

    if (typeof next.pegmanActive === 'boolean') {
      state.pegmanActive = next.pegmanActive;
      if (!state.pegmanOpensDialog) pegmanBtn.setAttribute('aria-pressed', String(next.pegmanActive));
    }
    if (typeof next.pegmanOpensDialog === 'boolean' && state.pegmanOpensDialog !== next.pegmanOpensDialog) {
      state.pegmanOpensDialog = next.pegmanOpensDialog;
      pegmanDragged = false;
      if (state.pegmanOpensDialog) {
        pegmanBtn.removeAttribute('aria-pressed');
        pegmanBtn.setAttribute('aria-haspopup', 'dialog');
        pegmanBtn.setAttribute('aria-controls', 'streetview-dialog');
      } else {
        pegmanBtn.setAttribute('aria-pressed', String(state.pegmanActive));
        pegmanBtn.removeAttribute('aria-haspopup');
        pegmanBtn.removeAttribute('aria-controls');
      }
      const title = state.pegmanOpensDialog ? 'Open instance Street View' : pegmanWorldTitle;
      if (pegmanHint) pegmanHint.textContent = title;
      else pegmanBtn.setAttribute('title', title);
    }
    if (typeof next.pegmanAvailable === 'boolean') {
      setAriaDisabled(pegmanBtn, !next.pegmanAvailable);
    }
    if (typeof next.pegmanHidden === 'boolean') {
      pegmanBtn.hidden = next.pegmanHidden;
      ensureTabStop?.();
    }

    if (typeof next.is3D === 'boolean') {
      state.is3D = next.is3D;
      toggle3DBtn.setAttribute('aria-pressed', String(next.is3D));
      toggle3DBtn.setAttribute('data-mode', next.is3D ? '3d' : '2d');
    }
    if (typeof next.supports3D === 'boolean') {
      setAriaDisabled(toggle3DBtn, !next.supports3D);
      setAriaDisabled(compassBtn, !next.supports3D);
      if (basemapBtn && typeof next.supportsBasemap !== 'boolean') {
        setAriaDisabled(basemapBtn, !next.supports3D);
      }
    }
    if (typeof next.supportsBasemap === 'boolean' && basemapBtn) {
      setAriaDisabled(basemapBtn, !next.supportsBasemap);
    }
    if (typeof next.basemap === 'string') applyBasemap(next.basemap);

    if (typeof next.bearingDeg === 'number' && Number.isFinite(next.bearingDeg)) {
      applyCompassAngle(next.bearingDeg);
    } else if (typeof next.bearing === 'number' && Number.isFinite(next.bearing)) {
      applyCompassAngle(next.bearing * RAD_TO_DEG);
    }

    if (typeof next.tilt === 'number' && Number.isFinite(next.tilt)) {
      state.tiltRad = next.tilt;
      toolbar.setAttribute('data-tilted', Math.abs(next.tilt) > 0.02 ? 'true' : 'false');
    }

    if (typeof next.canZoomIn === 'boolean') {
      setAriaDisabled(zoomInBtn, !next.canZoomIn);
    }
    if (typeof next.canZoomOut === 'boolean') {
      setAriaDisabled(zoomOutBtn, !next.canZoomOut);
    }
    if (typeof next.canRecenter === 'boolean') {
      setAriaDisabled(recenterBtn, !next.canRecenter);
    }
    if (typeof next.hidden === 'boolean') {
      toolbar.hidden = next.hidden;
    }
  }

  function dispose() {
    while (cleanups.length) {
      const fn = cleanups.pop();
      fn();
    }
    announcer.dispose();
    for (const tip of createdHints) {
      tip.remove?.();
    }
    createdHints.length = 0;
    toolbar.remove?.();
  }

  return {
    update,
    announce: announcer.announce,
    element: toolbar,
    buttons,
    dispose,
  };
}
