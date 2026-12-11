// WoWCosmos Wayfarer Pegman Controller:
// Supports desktop Drag-and-Drop, desktop Click-to-Pick-Up (Pegman dangling under the grabbing
// cursor with velocity-driven spring pendulum swing & glowing dotted landing reticle),
// mobile Tap-to-Drop coverage mode + long-press drag (-52px thumb offset), and observatory
// hovercard / bottom touch sheet previews.

import {
  STREETVIEW_REGIONS,
  buildProceduralThumbDataUrl,
  filterNodesByEra,
  findNearestNode,
  projectStreetViewNode,
} from './streetview-data.js';

const SNAP_RADIUS_DESKTOP = 48;
const SNAP_RADIUS_TOUCH = 54;
const TOUCH_DRAG_Y_OFFSET = -52;
const DRAG_MOVE_THRESHOLD = 7;

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatEraLabel(eraId) {
  if (!eraId || eraId === 'all' || eraId === 'retail') return 'Retail';
  return String(eraId)
    .split('-')
    .map(w => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

function regionDisplayName(regionId) {
  return STREETVIEW_REGIONS[regionId]?.name || regionId || 'Azeroth';
}

/**
 * Custom multi-tone SVG WoWCosmos Wayfarer Pegman (44×58px).
 * Obsidian outline (#10101a), warm golden-amber explorer body (#f0c05a / #d99a32),
 * violet Warcraft scarf/cloak tabard (#7042a0 / #c9a6ff), one raised arm reaching
 * up to the grabbing cursor in dangling pose, and a tiny astrolabe chest clasp.
 */
export function createWayfarerPegmanSvg({ dangling = true, emptyDock = false } = {}) {
  if (emptyDock) {
    return `
      <svg class="sv-pegman-svg sv-pegman-svg--empty" viewBox="0 0 44 58" width="22" height="29" fill="none" aria-hidden="true">
        <circle cx="22" cy="14" r="6.2" stroke="currentColor" stroke-width="1.8" stroke-dasharray="2.5 2.5" opacity="0.55"/>
        <path d="M13 28c0-4.4 4-7.5 9-7.5s9 3.1 9 7.5v10.5c0 2-1.4 3.4-3.3 3.4h-1.2V51c0 1.9-1.5 3.3-3.3 3.3h-2.4c-1.8 0-3.3-1.4-3.3-3.3v-9.1h-1.2c-1.9 0-3.3-1.4-3.3-3.4V28z"
          stroke="currentColor" stroke-width="1.8" stroke-dasharray="2.8 2.5" opacity="0.5"/>
      </svg>
    `.trim();
  }

  if (dangling) {
    return `
      <svg class="sv-pegman-svg sv-pegman-svg--dangling" viewBox="0 0 44 58" width="44" height="58" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="svPegBody" x1="12" y1="8" x2="32" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffe18d"/>
            <stop offset="38%" stop-color="#f0c05a"/>
            <stop offset="100%" stop-color="#c98524"/>
          </linearGradient>
          <linearGradient id="svPegScarf" x1="14" y1="22" x2="31" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#c9a6ff"/>
            <stop offset="42%" stop-color="#7042a0"/>
            <stop offset="100%" stop-color="#45216e"/>
          </linearGradient>
        </defs>
        <!-- Raised arm reaching straight up to the grabbing cursor -->
        <path d="M25.5 23.2c1.8-4.5 2.6-10.2 1.8-15.6-.4-2.4-2.1-3.6-4.1-3.3-2 .3-3.2 2-2.8 4.4.6 4.2-.2 8.7-1.6 12.2"
          fill="url(#svPegBody)" stroke="#10101a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Flowing violet Warcraft cloak cape behind torso -->
        <path d="M15.5 24.5c-4.5 4.2-6.8 11.4-5.4 17.8 3.6-1.2 6.8-.6 9.8.6l1.5-15.2-5.9-3.2z"
          fill="#552c82" stroke="#10101a" stroke-width="2.1" stroke-linejoin="round"/>
        <!-- Explorer head with subtle bevel highlight -->
        <circle cx="19.5" cy="16.2" r="6.4" fill="url(#svPegBody)" stroke="#10101a" stroke-width="2.4"/>
        <path d="M16.2 13.4a3.6 3.6 0 0 1 4.6-1.4" stroke="#fff6d6" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>
        <!-- Torso & dangling explorer legs -->
        <path d="M14.2 26.2c.6-2.8 3-4.6 6.4-4.6h3.2c3.4 0 5.9 2.2 6.2 5.4l.8 9.2c.2 1.9-1 3.4-2.8 3.6l-.5 9.8c-.1 2.2-1.8 3.8-3.8 3.7-1.9-.1-3.3-1.6-3.3-3.6v-7.5h-1.8l-1.4 8.2c-.3 2-2.1 3.3-4.1 2.9-1.9-.4-3.1-2.2-2.7-4.1l2.1-10.2c-1.5-.8-2.3-2.5-1.9-4.4l1.1-8.4z"
          fill="url(#svPegBody)" stroke="#10101a" stroke-width="2.4" stroke-linejoin="round"/>
        <!-- Lower trailing arm -->
        <path d="M15 26.2c-3.1 2.2-5.1 5.8-5.4 9.5-.2 1.8 1.1 3.2 2.8 3.3 1.7.1 3-1.1 3.2-2.9.2-2.2 1-4.1 2.2-5.6"
          fill="url(#svPegBody)" stroke="#10101a" stroke-width="2.2" stroke-linecap="round"/>
        <!-- Violet Warcraft scarf & tabard panel -->
        <path d="M15.6 22.8c2.6 1.5 6.8 1.7 10.6.4l1.2 4.1c-1.2.8-2.2 1.2-3.4 1.4l.7 11.1-4.2 2.8-4.1-2.8.8-11.2c-1.2-.4-2.1-.9-2.8-1.6l1.2-4.2z"
          fill="url(#svPegScarf)" stroke="#10101a" stroke-width="2" stroke-linejoin="round"/>
        <!-- Tiny golden astrolabe clasp -->
        <circle cx="20.6" cy="27.2" r="2.2" fill="#ffe89c" stroke="#10101a" stroke-width="1.3"/>
        <circle cx="20.6" cy="27.2" r="0.7" fill="#38bdf8"/>
      </svg>
    `.trim();
  }

  // Standing docked Wayfarer Pegman icon
  return `
    <svg class="sv-pegman-svg sv-pegman-svg--docked" viewBox="0 0 44 58" width="22" height="29" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="svPegDockBody" x1="12" y1="8" x2="32" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ffe18d"/>
          <stop offset="40%" stop-color="#f0c05a"/>
          <stop offset="100%" stop-color="#c98524"/>
        </linearGradient>
      </defs>
      <circle cx="22" cy="13.5" r="6.3" fill="url(#svPegDockBody)" stroke="#10101a" stroke-width="2.4"/>
      <path d="M12.5 27.2c0-4.3 4.1-7.4 9.5-7.4s9.5 3.1 9.5 7.4v10.2c0 2-1.4 3.4-3.4 3.4h-1.2v9.6c0 2-1.5 3.5-3.4 3.5h-3c-1.9 0-3.4-1.5-3.4-3.5v-9.6h-1.2c-2 0-3.4-1.4-3.4-3.4V27.2z"
        fill="url(#svPegDockBody)" stroke="#10101a" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M16.5 21.6c3.4 1.4 7.6 1.4 11 0l-.8 17.2-4.7 3.1-4.7-3.1-.8-17.2z"
        fill="#7042a0" stroke="#10101a" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="22" cy="26.5" r="2.1" fill="#ffe89c" stroke="#10101a" stroke-width="1.2"/>
    </svg>
  `.trim();
}

export function createPegmanController({
  globeElement,
  coverageLayer,
  getNodes,
  getRoads,
  getLandShapes = null,
  getProjector,
  getViewport,
  getActiveEra,
  resolveAnywhereDrop = null,
  buttonElement = null,
  onEnterStreetView,
  onModeChange,
} = {}) {
  let mode = 'idle'; // 'idle' | 'dragging' | 'carry' | 'coverage'
  let activeButtonEl = buttonElement || null;
  let hoveredNodeId = null;
  let snappedNode = null;
  let snappedScreen = null; // { x, y } relative to globeElement
  let selectedTouchNode = null;
  let rafId = null;
  let disposed = false;

  // Pointer / carry / drag state
  let activePointerId = null;
  let pointerType = 'mouse';
  let dragStartClient = { x: 0, y: 0 };
  let dragOriginRect = null;
  let didMovePastThreshold = false;
  let lastButtonGestureAt = 0;
  let cursorClient = { x: 0, y: 0 };
  let lastCursorX = 0;
  let lastFrameTime = 0;

  // Pendulum physics state
  let swingAngle = 0;
  let swingVelocity = 0;

  // Globe tap vs pan tracking
  let globeDownPos = null;
  let globeDownTime = 0;
  let globeDownPointerType = 'mouse';
  let suppressNextGlobeClick = false;

  // DOM overlay elements (created lazily on browser)
  let ghostEl = null;
  let ghostBodyEl = null;
  let landingPadEl = null;
  let hovercardEl = null;
  let statusPillEl = null;
  let touchSheetEl = null;

  function resolveOverlayHost() {
    if (typeof document === 'undefined') return null;
    return globeElement?.parentElement || document.body;
  }

  function resolveButtonEl(fallbackEvent) {
    if (typeof HTMLElement !== 'undefined' && fallbackEvent?.currentTarget instanceof HTMLElement) {
      activeButtonEl = fallbackEvent.currentTarget;
    } else if (!activeButtonEl && typeof document !== 'undefined') {
      activeButtonEl = document.querySelector('[data-streetview-pegman], #streetview-pegman-btn, #streetview-toggle');
    }
    return activeButtonEl;
  }

  function syncDockButtonState(pickedUp, active) {
    const btn = resolveButtonEl();
    if (!btn) return;
    btn.dataset.pegmanPickedUp = pickedUp ? 'true' : 'false';
    btn.classList.toggle('is-pegman-picked-up', Boolean(pickedUp));
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  }

  function isMobileViewport() {
    return typeof window !== 'undefined' && window.innerWidth <= 780;
  }

  function getVisibleNodes() {
    const raw = typeof getNodes === 'function' ? (getNodes() || []) : [];
    const era = typeof getActiveEra === 'function' ? getActiveEra() : null;
    return filterNodesByEra(raw, era);
  }

  function getActiveRoads() {
    return typeof getRoads === 'function' ? getRoads() : null;
  }

  function getGlobeMetrics() {
    const rect = globeElement?.getBoundingClientRect?.() || { left: 0, top: 0, width: 0, height: 0 };
    const vp = typeof getViewport === 'function' ? (getViewport() || {}) : {};
    return {
      rect,
      width: vp.width || rect.width || globeElement?.clientWidth || 0,
      height: vp.height || rect.height || globeElement?.clientHeight || 0,
      scale: vp.scale || 1,
    };
  }

  function clientToLocal(clientX, clientY) {
    const { rect } = getGlobeMetrics();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
      rect,
    };
  }

  function ensureOverlayDom() {
    if (typeof document === 'undefined') return;

    if (!landingPadEl) {
      landingPadEl = document.createElement('div');
      landingPadEl.className = 'sv-pegman-landing-pad';
      landingPadEl.setAttribute('aria-hidden', 'true');
      landingPadEl.hidden = true;
      document.body.appendChild(landingPadEl);
    }

    if (!ghostEl) {
      ghostEl = document.createElement('div');
      ghostEl.className = 'sv-pegman-ghost';
      ghostEl.setAttribute('aria-hidden', 'true');
      ghostEl.hidden = true;
      ghostEl.innerHTML = `<div class="sv-pegman-ghost-swing">${createWayfarerPegmanSvg({ dangling: true })}</div>`;
      ghostBodyEl = ghostEl.querySelector('.sv-pegman-ghost-swing');
      document.body.appendChild(ghostEl);
    }

    if (!hovercardEl) {
      hovercardEl = document.createElement('div');
      hovercardEl.className = 'sv-pegman-hovercard';
      hovercardEl.setAttribute('role', 'status');
      hovercardEl.hidden = true;
      document.body.appendChild(hovercardEl);
    }

    const host = resolveOverlayHost();
    if (host && !statusPillEl) {
      statusPillEl = document.createElement('div');
      statusPillEl.className = 'sv-coverage-pill';
      statusPillEl.hidden = true;
      statusPillEl.innerHTML = `
        <span class="sv-coverage-pill-dot" aria-hidden="true"></span>
        <span class="sv-coverage-pill-text">Street View · Click any blue road or dot</span>
        <button type="button" class="sv-coverage-pill-exit" aria-label="Exit Street View mode">Exit</button>
      `;
      statusPillEl.querySelector('.sv-coverage-pill-exit')?.addEventListener('click', e => {
        e.stopPropagation();
        exitAllModes({ animateReturn: true });
      });
      host.appendChild(statusPillEl);
    }

    if (host && !touchSheetEl) {
      touchSheetEl = document.createElement('div');
      touchSheetEl.className = 'sv-touch-sheet';
      touchSheetEl.hidden = true;
      host.appendChild(touchSheetEl);
    }
  }

  function updateStatusPill() {
    if (!statusPillEl) return;
    if (mode === 'idle') {
      statusPillEl.hidden = true;
      return;
    }
    const textEl = statusPillEl.querySelector('.sv-coverage-pill-text');
    if (textEl) {
      const hasAnywhere = typeof resolveAnywhereDrop === 'function';
      if (mode === 'coverage' || pointerType === 'touch' || isMobileViewport()) {
        textEl.textContent = hasAnywhere
          ? 'Live 3D Street View · Tap anywhere on land or a blue dot'
          : 'Street View · Tap any blue road or dot';
      } else if (mode === 'carry') {
        textEl.textContent = hasAnywhere
          ? 'Live 3D Street View · Drop Pegman anywhere on land or a blue dot'
          : 'Street View · Drop Pegman on any blue road or dot';
      } else {
        textEl.textContent = hasAnywhere
          ? 'Live 3D Street View · Release anywhere on land or a blue dot'
          : 'Street View · Release over a blue road or dot';
      }
    }
    statusPillEl.hidden = false;
  }

  function showHovercard(node, anchorClientX, anchorClientY) {
    if (!hovercardEl || !node) {
      if (hovercardEl) hovercardEl.hidden = true;
      return;
    }
    const fallbackThumb = buildProceduralThumbDataUrl(node);
    const thumbSrc = node.assets?.thumb || fallbackThumb;
    const activeEra = typeof getActiveEra === 'function' ? getActiveEra() : null;
    const eraText = node.isLive3dDrop ? 'Live 3D CASC' : formatEraLabel(activeEra || node.eraMask?.[0]);
    const subLine = [node.subzone, regionDisplayName(node.regionId)].filter(Boolean).join(' · ');
    const actionHint = node.isLive3dDrop
      ? (mode === 'dragging' ? 'Release to drop into Live 3D' : 'Click to drop into Live 3D')
      : (mode === 'dragging' ? 'Release to enter Live 3D / 360°' : 'Click to enter Live 3D / 360°');

    if (hovercardEl.dataset.nodeId !== node.id) {
      hovercardEl.dataset.nodeId = node.id;
      hovercardEl.innerHTML = `
        <div class="sv-pegman-hovercard-media">
          <img class="sv-pegman-hovercard-img" alt="" loading="eager" decoding="async" />
          <span class="sv-pegman-hovercard-era">${escapeHtml(eraText)}</span>
        </div>
        <div class="sv-pegman-hovercard-body">
          <strong>${escapeHtml(node.name)}</strong>
          <span>${escapeHtml(subLine)}</span>
          <small>${escapeHtml(actionHint)}</small>
        </div>
      `;
      const img = hovercardEl.querySelector('.sv-pegman-hovercard-img');
      if (img) {
        if (fallbackThumb) img.src = fallbackThumb;
        if (thumbSrc && thumbSrc !== fallbackThumb) {
          const probe = new Image();
          probe.crossOrigin = 'anonymous';
          probe.onload = () => {
            if (hovercardEl.dataset.nodeId === node.id) img.src = thumbSrc;
          };
          probe.src = thumbSrc;
        }
      }
    }

    hovercardEl.hidden = false;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const cardW = 228;
    const cardH = 164;
    const left = clamp(anchorClientX - cardW / 2, 12, Math.max(12, vw - cardW - 12));
    const top = Math.max(12, anchorClientY - cardH - 28);
    hovercardEl.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
  }

  function hideHovercard() {
    if (hovercardEl) {
      hovercardEl.hidden = true;
      delete hovercardEl.dataset.nodeId;
    }
  }

  function showTouchSheet(node) {
    ensureOverlayDom();
    if (!touchSheetEl) return;
    if (!node) {
      touchSheetEl.hidden = true;
      selectedTouchNode = null;
      return;
    }
    selectedTouchNode = node;
    const fallbackThumb = buildProceduralThumbDataUrl(node);
    const thumbSrc = node.assets?.thumb || fallbackThumb;
    const subLine = [node.subzone, regionDisplayName(node.regionId)].filter(Boolean).join(' · ');

    touchSheetEl.innerHTML = `
      <img class="sv-touch-sheet-thumb" alt="" />
      <div class="sv-touch-sheet-info">
        <strong>${escapeHtml(node.name)}</strong>
        <span>${escapeHtml(subLine)}</span>
      </div>
      <button type="button" class="sv-touch-sheet-enter">Enter 360° View</button>
      <button type="button" class="sv-touch-sheet-close" aria-label="Dismiss preview">×</button>
    `;

    const img = touchSheetEl.querySelector('.sv-touch-sheet-thumb');
    if (img) {
      if (fallbackThumb) img.src = fallbackThumb;
      if (thumbSrc && thumbSrc !== fallbackThumb) {
        const probe = new Image();
        probe.crossOrigin = 'anonymous';
        probe.onload = () => {
          if (selectedTouchNode?.id === node.id) img.src = thumbSrc;
        };
        probe.src = thumbSrc;
      }
    }

    touchSheetEl.querySelector('.sv-touch-sheet-enter')?.addEventListener('click', e => {
      e.stopPropagation();
      enterNode(node, { dive: true });
    });
    touchSheetEl.querySelector('.sv-touch-sheet-close')?.addEventListener('click', e => {
      e.stopPropagation();
      showTouchSheet(null);
      renderCoverage();
    });

    touchSheetEl.hidden = false;
  }

  function renderCoverage(now = typeof performance !== 'undefined' ? performance.now() : Date.now()) {
    if (disposed || !coverageLayer?.render) return;
    if (mode === 'idle' && !coverageLayer.isVisible?.()) return;
    const project = typeof getProjector === 'function' ? getProjector() : null;
    if (typeof project !== 'function') return;
    const { width, height, scale } = getGlobeMetrics();
    const landShapes = typeof getLandShapes === 'function' ? getLandShapes() : null;
    coverageLayer.render({
      nodes: getVisibleNodes(),
      roads: getActiveRoads(),
      landShapes,
      project,
      width,
      height,
      scale,
      hoveredNodeId: hoveredNodeId || selectedTouchNode?.id || null,
      snappedNodeId: snappedNode?.id || null,
      activeNodeId: null,
      time: now,
    });
  }

  function updateSnapAt(clientX, clientY, isTouch = false) {
    const project = typeof getProjector === 'function' ? getProjector() : null;
    if (typeof project !== 'function') {
      snappedNode = null;
      snappedScreen = null;
      return null;
    }
    const dropClientX = clientX;
    const dropClientY = isTouch ? clientY + TOUCH_DRAG_Y_OFFSET : clientY + 46;
    const local = clientToLocal(dropClientX, dropClientY);
    const radius = isTouch ? SNAP_RADIUS_TOUCH : SNAP_RADIUS_DESKTOP;
    const hit = findNearestNode(getVisibleNodes(), project, local.x, local.y, radius);
    if (hit) {
      snappedNode = hit.node;
      snappedScreen = { x: hit.x, y: hit.y, clientX: local.rect.left + hit.x, clientY: local.rect.top + hit.y };
      return hit;
    }
    if (typeof resolveAnywhereDrop === 'function') {
      const dropNode = resolveAnywhereDrop(dropClientX, dropClientY);
      if (dropNode) {
        snappedNode = dropNode;
        snappedScreen = { x: local.x, y: local.y, clientX: dropClientX, clientY: dropClientY, isAnywhere: true };
        return { node: dropNode, x: local.x, y: local.y, dist: 0, isAnywhere: true };
      }
    }
    snappedNode = null;
    snappedScreen = null;
    return null;
  }

  function positionPegmanAndPad(now) {
    const isCarrying = mode === 'dragging' || mode === 'carry';
    if (!ghostEl || !landingPadEl) return;

    if (!isCarrying) {
      ghostEl.hidden = true;
      landingPadEl.hidden = true;
      return;
    }

    const dt = lastFrameTime ? Math.min(0.05, Math.max(0.004, (now - lastFrameTime) / 1000)) : 0.016;
    lastFrameTime = now;

    // Velocity-driven spring pendulum swing
    const vx = (cursorClient.x - lastCursorX) / dt;
    lastCursorX = cursorClient.x;
    const targetAngle = clamp(-vx * 0.022, -32, 32);
    const stiffness = 150;
    const damping = 13.5;
    const accel = (targetAngle - swingAngle) * stiffness - swingVelocity * damping;
    swingVelocity += accel * dt;
    swingAngle = clamp(swingAngle + swingVelocity * dt, -36, 36);

    const isTouch = pointerType === 'touch';
    const pegAnchorX = cursorClient.x;
    const pegAnchorY = isTouch ? cursorClient.y + TOUCH_DRAG_Y_OFFSET - 46 : cursorClient.y - 6;
    const footClientX = pegAnchorX;
    const footClientY = pegAnchorY + 54;

    // Keep snap updated even as globe rotates or animates
    updateSnapAt(cursorClient.x, cursorClient.y, isTouch);

    ghostEl.hidden = false;
    ghostEl.classList.remove('sv-pegman-returning', 'sv-pegman-diving');
    ghostEl.dataset.snapped = snappedNode ? 'true' : 'false';
    ghostEl.style.transform = `translate3d(${Math.round(pegAnchorX - 22)}px, ${Math.round(pegAnchorY)}px, 0)`;
    if (ghostBodyEl) {
      ghostBodyEl.style.transform = `rotate(${swingAngle.toFixed(2)}deg)`;
    }

    // Glowing dotted circular landing pad under Pegman's feet (locks magnetically when snapped!)
    const padX = snappedScreen ? snappedScreen.clientX : footClientX;
    const padY = snappedScreen ? snappedScreen.clientY : footClientY;
    landingPadEl.hidden = false;
    landingPadEl.dataset.snapped = snappedNode ? 'true' : 'false';
    landingPadEl.style.transform = `translate3d(${Math.round(padX)}px, ${Math.round(padY)}px, 0)`;

    if (snappedNode && snappedScreen) {
      showHovercard(snappedNode, snappedScreen.clientX, snappedScreen.clientY - 46);
    } else {
      hideHovercard();
    }
  }

  function startLoop() {
    if (rafId !== null || typeof requestAnimationFrame !== 'function') return;
    lastFrameTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const tick = now => {
      if (disposed || mode === 'idle') {
        rafId = null;
        return;
      }
      if (mode === 'dragging' || mode === 'carry') {
        positionPegmanAndPad(now);
      }
      renderCoverage(now);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    rafId = null;
  }

  function setMode(nextMode) {
    if (mode === nextMode) return;
    mode = nextMode;
    const active = mode !== 'idle';
    const pickedUp = mode === 'dragging' || mode === 'carry';

    if (typeof document !== 'undefined') {
      document.body.classList.toggle('sv-pegman-carrying', pickedUp);
      document.body.classList.toggle('sv-coverage-active', active);
    }
    syncDockButtonState(pickedUp, active);
    coverageLayer?.setVisible?.(active);
    updateStatusPill();

    if (active) {
      startLoop();
      renderCoverage();
    } else {
      activePointerId = null;
      globeDownPos = null;
      if (globeElement?.style) globeElement.style.cursor = '';
      stopLoop();
      hideHovercard();
      showTouchSheet(null);
      if (ghostEl) ghostEl.hidden = true;
      if (landingPadEl) landingPadEl.hidden = true;
      hoveredNodeId = null;
      snappedNode = null;
      snappedScreen = null;
      coverageLayer?.clear?.();
    }

    onModeChange?.({ active, mode, pickedUp });
  }

  function animateReturnToDock() {
    if (!ghostEl || ghostEl.hidden) return;
    const btn = resolveButtonEl();
    const rect = dragOriginRect || btn?.getBoundingClientRect?.();
    if (!rect || !rect.width) {
      ghostEl.hidden = true;
      return;
    }
    const targetX = rect.left + rect.width / 2 - 22;
    const targetY = rect.top + rect.height / 2 - 28;
    ghostEl.classList.add('sv-pegman-returning');
    ghostEl.style.transform = `translate3d(${Math.round(targetX)}px, ${Math.round(targetY)}px, 0) scale(0.55)`;
    if (ghostBodyEl) ghostBodyEl.style.transform = 'rotate(0deg)';
    if (landingPadEl) landingPadEl.hidden = true;
    const el = ghostEl;
    setTimeout(() => {
      if (mode === 'idle') {
        el.hidden = true;
        el.classList.remove('sv-pegman-returning');
      }
    }, 230);
  }

  function enterNode(node, { dive = true } = {}) {
    if (!node) return;
    if (dive && ghostEl && !ghostEl.hidden) {
      ghostEl.classList.add('sv-pegman-diving');
      const el = ghostEl;
      setTimeout(() => {
        if (mode === 'idle') el.hidden = true;
        el.classList.remove('sv-pegman-diving');
      }, 210);
    }
    detachWindowDragListeners();
    setMode('idle');
    onEnterStreetView?.(node, { dive });
  }

  function exitAllModes({ animateReturn = false } = {}) {
    detachWindowDragListeners();
    const shouldReturn = animateReturn && (mode === 'dragging' || mode === 'carry');
    if (shouldReturn) {
      animateReturnToDock();
    }
    setMode('idle');
  }

  // -------------------------------------------------------------------------
  // Window Listeners while Dragging or Carrying Pegman on Desktop
  // -------------------------------------------------------------------------
  function onWindowPointerMove(event) {
    if (mode === 'dragging' && activePointerId !== null && event.pointerId !== activePointerId) return;
    cursorClient = { x: event.clientX, y: event.clientY };
    if (mode === 'dragging') {
      const moved = Math.hypot(event.clientX - dragStartClient.x, event.clientY - dragStartClient.y);
      if (moved > DRAG_MOVE_THRESHOLD) {
        didMovePastThreshold = true;
      }
    }
  }

  function onWindowPointerUp(event) {
    if (mode !== 'dragging') return;
    if (activePointerId !== null && event.pointerId !== activePointerId) return;
    activePointerId = null;

    cursorClient = { x: event.clientX, y: event.clientY };
    const isTouch = event.pointerType === 'touch';

    // Quick click on the Pegman button (no drag distance) → toggle Click-to-Pick-Up on desktop,
    // or clean Tap-to-Drop coverage mode on mobile/touch!
    if (!didMovePastThreshold && Math.hypot(event.clientX - dragStartClient.x, event.clientY - dragStartClient.y) <= DRAG_MOVE_THRESHOLD) {
      lastButtonGestureAt = Date.now();
      if (isTouch || isMobileViewport()) {
        if (ghostEl) ghostEl.hidden = true;
        if (landingPadEl) landingPadEl.hidden = true;
        setMode('coverage');
      } else {
        // Stay picked up in Click-to-Pick-Up carry mode!
        setMode('carry');
      }
      return;
    }

    // Genuine drag release: check magnetic snap
    const hit = updateSnapAt(event.clientX, event.clientY, isTouch);
    if (hit?.node) {
      enterNode(hit.node, { dive: true });
    } else {
      exitAllModes({ animateReturn: true });
    }
  }

  function onWindowPointerCancel(event) {
    if (mode === 'dragging' && (activePointerId === null || activePointerId === event.pointerId)) {
      exitAllModes({ animateReturn: true });
    }
  }

  function onWindowBlur() {
    globeDownPos = null;
    if (mode === 'dragging' || mode === 'carry') exitAllModes();
  }

  function onWindowKeyDown(event) {
    if (event.key === 'Escape' && mode !== 'idle') {
      event.preventDefault();
      event.stopPropagation();
      exitAllModes({ animateReturn: true });
    }
  }

  function onWindowContextMenu(event) {
    if (mode === 'carry' || mode === 'dragging') {
      event.preventDefault();
      exitAllModes({ animateReturn: true });
    }
  }

  let windowListenersAttached = false;

  function attachWindowDragListeners() {
    if (windowListenersAttached || typeof window === 'undefined') return;
    windowListenersAttached = true;
    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('keydown', onWindowKeyDown, true);
    window.addEventListener('contextmenu', onWindowContextMenu);
  }

  function detachWindowDragListeners() {
    if (!windowListenersAttached || typeof window === 'undefined') return;
    windowListenersAttached = false;
    window.removeEventListener('pointermove', onWindowPointerMove);
    window.removeEventListener('pointerup', onWindowPointerUp);
    window.removeEventListener('pointercancel', onWindowPointerCancel);
    window.removeEventListener('blur', onWindowBlur);
    window.removeEventListener('keydown', onWindowKeyDown, true);
    window.removeEventListener('contextmenu', onWindowContextMenu);
  }

  // -------------------------------------------------------------------------
  // Globe Interaction Listeners (Hover, Carry Drop, Tap-to-Drop, Suppress Click)
  // -------------------------------------------------------------------------
  function onGlobePointerDown(event) {
    if (mode === 'idle' || mode === 'dragging') return;
    if (globeDownPos || event.isPrimary === false || event.button > 0) {
      globeDownPos = null;
      return;
    }
    globeDownPos = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    globeDownTime = Date.now();
    globeDownPointerType = event.pointerType || 'mouse';
  }

  function onGlobePointerMove(event) {
    if (globeDownPos && globeDownPos.pointerId === event.pointerId
        && Math.hypot(event.clientX - globeDownPos.x, event.clientY - globeDownPos.y) > DRAG_MOVE_THRESHOLD) {
      globeDownPos = null;
    }
    if (mode !== 'coverage') return;
    if (event.pointerType === 'touch') return;
    const project = typeof getProjector === 'function' ? getProjector() : null;
    if (typeof project !== 'function') return;
    const local = clientToLocal(event.clientX, event.clientY);
    const hit = findNearestNode(getVisibleNodes(), project, local.x, local.y, 38);
    hoveredNodeId = hit?.node?.id || null;
    if (hit?.node) {
      showHovercard(hit.node, local.rect.left + hit.x, local.rect.top + hit.y);
      if (globeElement) globeElement.style.cursor = 'pointer';
    } else {
      hideHovercard();
      if (globeElement) globeElement.style.cursor = '';
    }
  }

  function onGlobePointerUp(event) {
    if (mode !== 'carry' && mode !== 'coverage') return;
    if (!globeDownPos || globeDownPos.pointerId !== event.pointerId) return;
    const moved = Math.hypot(event.clientX - globeDownPos.x, event.clientY - globeDownPos.y);
    const elapsed = Date.now() - globeDownTime;
    const pType = event.pointerType || globeDownPointerType;
    globeDownPos = null;

    // If user panned or dragged the globe (> 7px), let normal globe pan finish untouched!
    if (moved > DRAG_MOVE_THRESHOLD || elapsed > 650) return;

    // Suppress normal globe zone-select click after a Street View tap/click
    suppressNextGlobeClick = true;
    setTimeout(() => { suppressNextGlobeClick = false; }, 120);

    const project = typeof getProjector === 'function' ? getProjector() : null;
    if (typeof project !== 'function') return;

    if (mode === 'carry') {
      const hit = updateSnapAt(event.clientX, event.clientY, false);
      if (hit?.node) {
        enterNode(hit.node, { dive: true });
      }
      return;
    }

    // Coverage drop mode (desktop click or mobile tap)
    const local = clientToLocal(event.clientX, event.clientY);
    const radius = pType === 'touch' ? SNAP_RADIUS_TOUCH : 42;
    let hit = findNearestNode(getVisibleNodes(), project, local.x, local.y, radius);
    if (!hit?.node && typeof resolveAnywhereDrop === 'function') {
      const anywhere = resolveAnywhereDrop(event.clientX, event.clientY);
      if (anywhere) hit = { node: anywhere, x: local.x, y: local.y, dist: 0, isAnywhere: true };
    }
    if (!hit?.node) {
      if (pType === 'touch') showTouchSheet(null);
      return;
    }

    if (pType === 'touch') {
      if (selectedTouchNode?.id === hit.node.id) {
        enterNode(hit.node, { dive: true });
      } else {
        showTouchSheet(hit.node);
        renderCoverage();
      }
    } else {
      enterNode(hit.node, { dive: true });
    }
  }

  function onGlobeClickCapture(event) {
    if (mode !== 'idle' || suppressNextGlobeClick) {
      if (suppressNextGlobeClick) {
        event.stopImmediatePropagation();
        event.preventDefault();
        suppressNextGlobeClick = false;
      }
    }
  }

  function onGlobePointerLeave() {
    globeDownPos = null;
    if (mode === 'coverage') {
      hoveredNodeId = null;
      hideHovercard();
      if (globeElement) globeElement.style.cursor = '';
    }
  }

  if (globeElement && typeof globeElement.addEventListener === 'function') {
    globeElement.addEventListener('pointerdown', onGlobePointerDown, true);
    globeElement.addEventListener('pointermove', onGlobePointerMove, { passive: true });
    globeElement.addEventListener('pointerup', onGlobePointerUp, true);
    globeElement.addEventListener('pointercancel', onGlobePointerLeave, true);
    globeElement.addEventListener('click', onGlobeClickCapture, true);
    globeElement.addEventListener('pointerleave', onGlobePointerLeave);
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  /**
   * Begin dragging Pegman directly from the toolbar button (supports both
   * desktop drag-and-drop AND click-to-pick-up, plus mobile long-press drag).
   */
  function startDragFromButton(pointerEvent) {
    if (disposed || mode === 'dragging' || pointerEvent?.isPrimary === false) return;
    if (pointerEvent?.button && pointerEvent.button !== 0) return;

    const btn = resolveButtonEl(pointerEvent);
    // If Pegman is already picked up in carry mode, clicking the dock button puts him back!
    if (mode === 'carry' || mode === 'coverage') {
      lastButtonGestureAt = Date.now();
      exitAllModes({ animateReturn: true });
      return;
    }

    ensureOverlayDom();
    pointerType = pointerEvent?.pointerType || 'mouse';
    activePointerId = pointerEvent?.pointerId ?? null;
    dragOriginRect = btn?.getBoundingClientRect?.() || null;

    const startX = pointerEvent?.clientX ?? (dragOriginRect ? dragOriginRect.left + dragOriginRect.width / 2 : 0);
    const startY = pointerEvent?.clientY ?? (dragOriginRect ? dragOriginRect.top + dragOriginRect.height / 2 : 0);
    dragStartClient = { x: startX, y: startY };
    cursorClient = { x: startX, y: startY };
    lastCursorX = startX;
    didMovePastThreshold = false;
    swingAngle = 0;
    swingVelocity = 0;

    attachWindowDragListeners();
    setMode('dragging');
    positionPegmanAndPad(typeof performance !== 'undefined' ? performance.now() : Date.now());
  }

  /**
   * Toggle Street View coverage / pick-up mode.
   * On desktop: picks Pegman up onto cursor (Click-to-Pick-Up) when enabled.
   * On touch / mobile (<= 780px): enables Tap-to-Drop coverage mode.
   */
  function toggleCoverageMode(force, opts = {}) {
    if (disposed) return false;
    // Ignore duplicate synthetic click fired immediately after startDragFromButton pointerup
    if (typeof force !== 'boolean' && (Date.now() - lastButtonGestureAt) < 180) {
      syncDockButtonState(mode === 'carry' || mode === 'dragging', mode !== 'idle');
      return mode !== 'idle';
    }
    const shouldEnable = typeof force === 'boolean' ? force : mode === 'idle';
    if (!shouldEnable) {
      exitAllModes({ animateReturn: true });
      return false;
    }

    ensureOverlayDom();
    if (opts.buttonElement) activeButtonEl = opts.buttonElement;
    pointerType = opts.pointerType || opts.pointerEvent?.pointerType || (isMobileViewport() ? 'touch' : 'mouse');

    const wantCarry = opts.mode === 'carry' || (opts.mode !== 'coverage' && pointerType !== 'touch' && !isMobileViewport());
    if (wantCarry) {
      const btn = resolveButtonEl(opts.pointerEvent);
      dragOriginRect = btn?.getBoundingClientRect?.() || null;
      const startX = opts.pointerEvent?.clientX ?? (dragOriginRect ? dragOriginRect.left + dragOriginRect.width / 2 : window.innerWidth / 2);
      const startY = opts.pointerEvent?.clientY ?? (dragOriginRect ? dragOriginRect.top + dragOriginRect.height / 2 : window.innerHeight / 2);
      cursorClient = { x: startX, y: startY };
      lastCursorX = startX;
      swingAngle = 0;
      swingVelocity = 0;
      attachWindowDragListeners();
      setMode('carry');
      positionPegmanAndPad(typeof performance !== 'undefined' ? performance.now() : Date.now());
    } else {
      attachWindowDragListeners();
      setMode('coverage');
    }
    return true;
  }

  function isActive() {
    return mode !== 'idle' && !disposed;
  }

  function getMode() {
    return mode;
  }

  function dispose() {
    if (disposed) return;
    exitAllModes({ animateReturn: false });
    disposed = true;
    if (globeElement && typeof globeElement.removeEventListener === 'function') {
      globeElement.removeEventListener('pointerdown', onGlobePointerDown, true);
      globeElement.removeEventListener('pointermove', onGlobePointerMove);
      globeElement.removeEventListener('pointerup', onGlobePointerUp, true);
      globeElement.removeEventListener('pointercancel', onGlobePointerLeave, true);
      globeElement.removeEventListener('click', onGlobeClickCapture, true);
      globeElement.removeEventListener('pointerleave', onGlobePointerLeave);
    }
    ghostEl?.remove?.();
    landingPadEl?.remove?.();
    hovercardEl?.remove?.();
    statusPillEl?.remove?.();
    touchSheetEl?.remove?.();
  }

  return {
    startDragFromButton,
    toggleCoverageMode,
    exitAllModes,
    renderCoverage,
    isActive,
    getMode,
    dispose,
    destroy: dispose,
  };
}
