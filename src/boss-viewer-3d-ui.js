// UI Controller for the Full-Viewport Borderlands Transparent 3D Boss Overlay Dialog (#boss-3d-overlay),
// inline 3D Spotlight toggle inside #location-lore, and reusable Ambient 3D Stage for Audio Tours,
// Cinematic Mode, and Starship Sightings.
// Keeps initial page load strictly 0 KB by dynamically importing ./boss-viewer-3d.js on demand.

import { brandIcon } from './brand-icons.js';
import { getLocale, tr } from './i18n.js';

let viewerModulePromise = null;
let splashThemesPromise = null;

function loadViewerModule() {
  if (!viewerModulePromise) {
    viewerModulePromise = import('./boss-viewer-3d.js');
  }
  return viewerModulePromise;
}

function loadSplashThemesModule() {
  if (!splashThemesPromise) {
    splashThemesPromise = import('./splash-themes.js');
  }
  return splashThemesPromise;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function L(text) {
  return tr(text, getLocale());
}

export async function getBoss3DManifestMap() {
  const mod = await loadViewerModule();
  return mod.loadBoss3DManifest();
}

export async function getBoss3DEntry(bossId, modelIndex = 0) {
  const mod = await loadViewerModule();
  return mod.resolveBoss3DModel(bossId, modelIndex);
}

export async function getShowcase3DManifestMap() {
  const mod = await loadViewerModule();
  return mod.loadShowcase3DManifest();
}

export async function getShowcase3DEntry(slug, modelIndex = 0) {
  const mod = await loadViewerModule();
  return mod.resolveShowcase3DModel(slug, modelIndex);
}

const SPEEDS = [0.25, 0.5, 1, 1.5];

const LIGHT_LABEL_KEYS = {
  neutral: 'Colour Lighting Off (Neutral)',
  gold: 'Azeroth Gold',
  celestial: 'Celestial Starlight',
  frost: 'Icecrown Frost',
  fel: 'Fel Emerald',
  ember: 'Firelands Ember',
  void: 'Void Amethyst',
};

export function createBoss3DOverlayController(overlayDialog, { installEnhancements, closeDialog } = {}) {
  if (!overlayDialog) return null;

  const stageHost = overlayDialog.querySelector('.boss-3d-overlay-stage');
  const dockEl = overlayDialog.querySelector('.boss-3d-dock');
  const loadingEl = overlayDialog.querySelector('.boss-3d-loading');
  const loadingTextEl = loadingEl?.querySelector('span:last-child') || null;
  const kickerEl = overlayDialog.querySelector('.boss-3d-kicker');
  const titleEl = overlayDialog.querySelector('.boss-3d-title');
  const splashBanner = overlayDialog.querySelector('.boss-splash-banner');
  const splashTag = overlayDialog.querySelector('.boss-splash-tag');
  const splashName = overlayDialog.querySelector('.boss-splash-name');
  const splashTagline = overlayDialog.querySelector('.boss-splash-tagline');
  const splashSub = overlayDialog.querySelector('.boss-splash-sub');
  const splashBgCanvas = overlayDialog.querySelector('.boss-splash-bg-canvas');
  const clipSelect = overlayDialog.querySelector('.boss-3d-select');
  const pauseBtn = overlayDialog.querySelector('[data-3d-action="toggle-pause"]');
  const scrubber = overlayDialog.querySelector('.boss-3d-scrubber');
  const timeEl = overlayDialog.querySelector('.boss-3d-time');
  const speedBtn = overlayDialog.querySelector('[data-3d-action="speed"]');
  const backdropBtn = overlayDialog.querySelector('[data-3d-action="backdrop"]');
  const splashBtn = overlayDialog.querySelector('[data-3d-action="splash"]');
  const splashBtnLabel = splashBtn?.querySelector('.boss-3d-btn-label') || null;
  const turntableBtn = overlayDialog.querySelector('[data-3d-action="turntable"]');
  const resetBtn = overlayDialog.querySelector('[data-3d-action="reset"]');
  const hintEl = overlayDialog.querySelector('.boss-3d-hint');
  const mobileToggleControlsBtn = overlayDialog.querySelector('[data-3d-action="toggle-controls"]');
  const mobileControlsLabelEl = mobileToggleControlsBtn?.querySelector('.boss-3d-mobile-controls-label') || null;
  const mobileCloseControlsBtn = overlayDialog.querySelector('.boss-3d-dock-mobile-close');
  const mobileDockTitleEl = overlayDialog.querySelector('.boss-3d-dock-mobile-title');
  const mobilePauseBtn = overlayDialog.querySelector('[data-3d-action="toggle-pause-mobile"]');
  const mobileTurntableBtn = overlayDialog.querySelector('[data-3d-action="turntable-mobile"]');
  const mobileBackdropBtn = overlayDialog.querySelector('[data-3d-action="backdrop-mobile"]');
  const styleBtns = [...overlayDialog.querySelectorAll('[data-3d-style]')];
  const lightBtns = [...overlayDialog.querySelectorAll('[data-light]')];
  const plinthModeBtns = [...overlayDialog.querySelectorAll('[data-3d-plinth-mode]')];
  const plinthSelect = overlayDialog.querySelector('[data-3d-plinth-select]');
  const prevBtn = overlayDialog.querySelector('[data-3d-action="prev"]');
  const nextBtn = overlayDialog.querySelector('[data-3d-action="next"]');

  let isSplashing = false;
  let lastEscapeClosedControlsAt = 0;

  function isMobileControlsOpen() {
    return overlayDialog.dataset.mobileControls === 'open';
  }

  function setMobileControlsOpen(nextOpen, { restoreFocus = false, focusSheet = false } = {}) {
    const openState = Boolean(nextOpen);
    overlayDialog.dataset.mobileControls = openState ? 'open' : 'closed';
    if (mobileToggleControlsBtn) {
      mobileToggleControlsBtn.setAttribute('aria-expanded', openState ? 'true' : 'false');
    }
    if (openState) {
      if (focusSheet) mobileCloseControlsBtn?.focus?.({ preventScroll: true });
    } else if (!isSplashing) {
      const focusInsideDock = typeof document !== 'undefined' && Boolean(dockEl?.contains(document.activeElement));
      if (restoreFocus || focusInsideDock) {
        mobileToggleControlsBtn?.focus?.({ preventScroll: true });
      }
    }
  }

  setMobileControlsOpen(false);

  // Intercept Escape / back-gesture cancel BEFORE installEnhancements so the mobile Controls Sheet closes first
  overlayDialog.addEventListener('cancel', event => {
    if (isMobileControlsOpen()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      setMobileControlsOpen(false, { restoreFocus: true });
      return;
    }
    if (lastEscapeClosedControlsAt && (Date.now() - lastEscapeClosedControlsAt) < 120) {
      event.preventDefault();
      event.stopImmediatePropagation();
      lastEscapeClosedControlsAt = 0;
    }
  });

  installEnhancements?.(overlayDialog);

  // Council / multi-model switcher bar: query if present in static HTML, or inject above .boss-3d-dock
  let modelsBar = overlayDialog.querySelector('.boss-3d-models-bar');
  if (!modelsBar && typeof document !== 'undefined') {
    const dockWrap = overlayDialog.querySelector('.boss-3d-dock-wrap');
    const dock = overlayDialog.querySelector('.boss-3d-dock');
    if (dockWrap && dock) {
      modelsBar = document.createElement('div');
      modelsBar.className = 'boss-3d-models-bar';
      modelsBar.setAttribute('role', 'group');
      modelsBar.hidden = true;
      dockWrap.insertBefore(modelsBar, dock);
    }
  }

  // Particle FX toggle button: query if present, or inject into the turntable/reset control group
  let fxBtn = overlayDialog.querySelector('[data-3d-action="fx"]');
  if (!fxBtn && typeof document !== 'undefined' && turntableBtn?.parentElement) {
    fxBtn = document.createElement('button');
    fxBtn.type = 'button';
    fxBtn.className = 'boss-3d-btn';
    fxBtn.setAttribute('data-3d-action', 'fx');
    fxBtn.setAttribute('aria-pressed', 'true');
    fxBtn.hidden = true;
    fxBtn.innerHTML = `${brandIcon('sparkle', { size: 14 })} FX`;
    turntableBtn.parentElement.appendChild(fxBtn);
  }

  let stage = null;
  let viewerMod = null;
  let splashMod = null;
  let splashIdle = null;
  let activeSplashPresentation = null;
  let backdropLayer = null;
  let chamberApi = null;
  let activeModelEntry = null;
  let activeChamberBackdrop = null;
  let bossList = [];
  let activeIndex = 0;
  let activeModelIndex = 0;
  let currentMeta = null;
  let isPaused = false;
  let isTurntable = false;
  let splashSticky = false;
  let currentSpeed = 1;
  let backdropMode = 'obsidian';
  let currentStyle = 'classic';
  let currentLighting = 'gold';
  let currentPlinthMode = 'themed';
  let currentPlinthSimpleFinish = 'lighting';
  let currentPlinthTheme = 'auto';
  let particlesEnabled = true;
  let isScrubbing = false;

  function formatSec(s) {
    const val = Math.max(0, Number(s) || 0);
    return `${val.toFixed(2)}s`;
  }

  function backdropButtonLabel() {
    if (backdropMode === 'transparent') return L('Backdrop: Off');
    if (backdropMode === 'studio' || backdropMode === 'obsidian') return L('Chamber: Obsidian');
    if (activeChamberBackdrop?.shortLabel) {
      return `${L('Chamber')}: ${activeChamberBackdrop.shortLabel}`;
    }
    return L('Chamber: Obsidian');
  }

  function syncBackdropButtons() {
    const isTransparent = backdropMode === 'transparent';
    const label = backdropButtonLabel();
    for (const btn of [backdropBtn, mobileBackdropBtn]) {
      if (!btn) continue;
      btn.setAttribute('aria-pressed', !isTransparent ? 'true' : 'false');
      btn.textContent = label;
    }
  }

  function syncMobilePauseButton() {
    if (!mobilePauseBtn) return;
    const label = isPaused ? L('Resume') : L('Freeze Pose');
    const nextPausedKey = `${getLocale()}|${isPaused}`;
    if (mobilePauseBtn.dataset.pausedState !== nextPausedKey) {
      mobilePauseBtn.dataset.pausedState = nextPausedKey;
      mobilePauseBtn.setAttribute('aria-pressed', isPaused ? 'true' : 'false');
      mobilePauseBtn.setAttribute('aria-label', label);
      mobilePauseBtn.title = label;
      const iconSpan = mobilePauseBtn.querySelector('span');
      const pauseSvg = brandIcon(isPaused ? 'play' : 'pause', { size: 14 });
      if (iconSpan) iconSpan.innerHTML = pauseSvg;
      else mobilePauseBtn.innerHTML = pauseSvg;
    }
  }

  function syncMobileTurntableButton(turntableOn) {
    if (!mobileTurntableBtn) return;
    const label = L('Spin');
    mobileTurntableBtn.setAttribute('aria-pressed', turntableOn ? 'true' : 'false');
    mobileTurntableBtn.setAttribute('aria-label', label);
    mobileTurntableBtn.title = label;
  }

  function localizeOverlayChrome() {
    if (loadingTextEl) loadingTextEl.textContent = L('Loading 3D Model…');
    syncBackdropButtons();
    if (splashBtn) {
      const splashLabel = L('Splash');
      if (splashBtnLabel) splashBtnLabel.textContent = splashLabel;
      else splashBtn.innerHTML = `${brandIcon('bolt', { size: 14 })} ${escapeHtml(splashLabel)}`;
      splashBtn.setAttribute('aria-label', splashLabel);
    }
    if (pauseBtn) {
      pauseBtn.innerHTML = isPaused
        ? `${brandIcon('play', { size: 14 })} ${escapeHtml(L('Resume'))}`
        : `${brandIcon('pause', { size: 14 })} ${escapeHtml(L('Freeze Pose'))}`;
    }
    syncMobilePauseButton();
    if (turntableBtn) turntableBtn.textContent = `↻ ${L('Spin')}`;
    syncMobileTurntableButton(isTurntable);
    if (mobileControlsLabelEl) mobileControlsLabelEl.textContent = L('Controls');
    if (mobileDockTitleEl) mobileDockTitleEl.textContent = L('3D Controls');
    if (mobileCloseControlsBtn) mobileCloseControlsBtn.setAttribute('aria-label', L('Close 3D controls'));
    if (resetBtn) resetBtn.textContent = `⌖ ${L('Reset')}`;
    if (fxBtn) {
      fxBtn.innerHTML = `${brandIcon('sparkle', { size: 14 })} ${escapeHtml(L('FX'))}`;
      const pLabel = L('Particles');
      fxBtn.title = pLabel;
      fxBtn.setAttribute('aria-label', pLabel);
    }
    if (hintEl) hintEl.textContent = L('Drag to orbit · Scroll to zoom · Space to freeze');
    if (modelsBar) modelsBar.setAttribute('aria-label', L('3D Models'));

    for (const btn of styleBtns) {
      const style = btn.getAttribute('data-3d-style');
      if (style === 'comic') btn.textContent = L('Comic Outline');
      else if (style === 'classic') btn.textContent = L('Classic');
      else if (style === 'wireframe') btn.textContent = L('Wireframe');
    }
    for (const btn of lightBtns) {
      const labelKey = LIGHT_LABEL_KEYS[btn.dataset.light];
      if (labelKey) {
        const localized = L(labelKey);
        btn.setAttribute('aria-label', localized);
        btn.title = localized;
      }
    }
  }

  let overlaySplashIntroTimer = 0;

  function clearOverlaySplashIntro() {
    clearTimeout(overlaySplashIntroTimer);
    overlaySplashIntroTimer = 0;
    delete overlayDialog.dataset.splashIntro;
    delete overlayDialog.dataset.splashSlam;
    splashMod?.cancelSplashBackdropAnimation?.(splashBgCanvas);
  }

  function triggerOverlaySplashIntro() {
    splashMod?.preloadSplashBrandLogo?.();
    clearTimeout(overlaySplashIntroTimer);
    delete overlayDialog.dataset.splashIntro;
    delete overlayDialog.dataset.splashSlam;
    void overlayDialog.offsetWidth;
    overlayDialog.dataset.splashIntro = 'true';
    overlayDialog.dataset.splashSlam = 'true';
    overlaySplashIntroTimer = setTimeout(() => {
      overlaySplashIntroTimer = 0;
      delete overlayDialog.dataset.splashIntro;
      delete overlayDialog.dataset.splashSlam;
    }, 1080);
    if (splashBgCanvas && activeSplashPresentation) {
      if (splashMod?.animateSplashBackdropToCanvas) {
        splashMod.animateSplashBackdropToCanvas(splashBgCanvas, activeSplashPresentation, { durationMs: 960 });
      } else {
        splashMod?.renderSplashBackdropToCanvas?.(splashBgCanvas, activeSplashPresentation);
      }
    }
  }

  function syncControls(state) {
    if (!state) return;
    const wasSplashing = isSplashing;
    isPaused = Boolean(state.paused);
    isTurntable = Boolean(state.turntable);
    isSplashing = Boolean(state.splashing);
    currentSpeed = state.timeScale || 1;
    currentStyle = state.styleMode || 'classic';
    particlesEnabled = state.particlesEnabled !== false;

    if (splashBtn) {
      splashBtn.setAttribute('aria-pressed', isSplashing ? 'true' : 'false');
    }
    if (isSplashing) {
      overlayDialog.dataset.splashing = 'true';
      if (isMobileControlsOpen()) setMobileControlsOpen(false);
    } else {
      delete overlayDialog.dataset.splashing;
      clearOverlaySplashIntro();
    }
    if (wasSplashing !== isSplashing) {
      splashIdle?.setSplashActive(isSplashing, {
        immediateHideMs: splashSticky ? 1450 : 140,
      });
    }
    if (isSplashing && activeSplashPresentation && splashBanner && splashMod?.fitSplashBannerToLane) {
      refitSplashBanner(state.splashBounds || null);
    }

    if (pauseBtn) {
      const nextPausedKey = `${getLocale()}|${isPaused}`;
      if (pauseBtn.dataset.pausedState !== nextPausedKey) {
        pauseBtn.dataset.pausedState = nextPausedKey;
        pauseBtn.setAttribute('aria-pressed', isPaused ? 'true' : 'false');
        pauseBtn.innerHTML = isPaused
          ? `${brandIcon('play', { size: 14 })} ${escapeHtml(L('Resume'))}`
          : `${brandIcon('pause', { size: 14 })} ${escapeHtml(L('Freeze Pose'))}`;
      }
    }
    syncMobilePauseButton();
    if (speedBtn) {
      speedBtn.textContent = `${currentSpeed}×`;
    }
    if (turntableBtn) {
      turntableBtn.setAttribute('aria-pressed', isTurntable ? 'true' : 'false');
    }
    syncMobileTurntableButton(isTurntable);
    if (fxBtn) {
      const hasEmitters = (state.emitterCount || 0) > 0;
      fxBtn.hidden = !hasEmitters;
      fxBtn.setAttribute('aria-pressed', particlesEnabled ? 'true' : 'false');
      fxBtn.innerHTML = `${brandIcon('sparkle', { size: 14 })} ${escapeHtml(L('FX'))}`;
      const pLabel = L('Particles');
      fxBtn.title = pLabel;
      fxBtn.setAttribute('aria-label', pLabel);
    }
    syncBackdropButtons();
    for (const btn of styleBtns) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-3d-style') === currentStyle ? 'true' : 'false');
    }
    currentLighting = state.lighting || currentLighting;
    for (const btn of lightBtns) {
      btn.setAttribute('aria-pressed', btn.dataset.light === currentLighting ? 'true' : 'false');
    }
    if (state.plinthEffectiveMode) {
      currentPlinthMode = state.plinthEffectiveMode;
      currentPlinthSimpleFinish = state.plinthSimpleFinish || currentPlinthSimpleFinish;
      currentPlinthTheme = state.plinthTheme || currentPlinthTheme;
      syncPlinthOverlayControls(state.plinthAutoMatch);
    }
    if (clipSelect && Array.isArray(state.clips)) {
      const key = `${getLocale()}|${state.clips.map(c => c.name).join('|')}`;
      if (clipSelect.dataset.clipsKey !== key) {
        clipSelect.dataset.clipsKey = key;
        clipSelect.innerHTML = state.clips.length
          ? state.clips.map(c => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`).join('')
          : `<option value="">${escapeHtml(L('Static Pose'))}</option>`;
        clipSelect.disabled = state.clips.length <= 1;
      }
      if (state.activeClip && clipSelect.value !== state.activeClip) {
        clipSelect.value = state.activeClip;
      }
    }
    if (scrubber && !isScrubbing) {
      const dur = state.duration || 0;
      scrubber.max = String(Math.max(dur, 0.01));
      scrubber.value = String(Math.min(state.time || 0, Math.max(dur, 0.01)));
      scrubber.disabled = dur <= 0.01;
    }
    if (timeEl) {
      timeEl.textContent = state.duration > 0.01
        ? `${formatSec(state.time)} / ${formatSec(state.duration)}`
        : L('Static');
    }
  }

  function applyChamberVisuals() {
    if (!chamberApi) return;
    const isTransparent = backdropMode === 'transparent';
    let resolved = null;
    if (isTransparent) {
      resolved = chamberApi.getChamberBackdropById('transparent');
    } else if (backdropMode === 'studio') {
      resolved = chamberApi.getChamberBackdropById('obsidian');
    } else if (backdropMode === 'auto') {
      resolved = chamberApi.resolveChamberBackdrop(activeModelEntry || currentMeta || {});
    } else {
      resolved = chamberApi.getChamberBackdropById(backdropMode)
        || chamberApi.resolveChamberBackdrop(activeModelEntry || currentMeta || {});
    }
    activeChamberBackdrop = resolved;
    backdropLayer?.apply(isTransparent ? null : resolved);
    stage?.setBackdropTheme?.(isTransparent ? null : resolved);
    syncBackdropButtons();
  }

  function applyBackdrop(mode) {
    const clean = String(mode || 'obsidian').trim().toLowerCase();
    backdropMode = clean || 'obsidian';
    const isTransparent = backdropMode === 'transparent';
    overlayDialog.dataset.backdrop = isTransparent ? 'transparent' : 'studio';
    if (stageHost) stageHost.dataset.backdrop = isTransparent ? 'transparent' : 'studio';
    stage?.setTransparent(isTransparent);
    applyChamberVisuals();
    syncBackdropButtons();
  }

  function renderCouncilBar(item, modelEntry) {
    if (!modelsBar) return;
    const subModels = Array.isArray(modelEntry?.models) ? modelEntry.models : [];
    if (subModels.length <= 1) {
      modelsBar.hidden = true;
      modelsBar.innerHTML = '';
      return;
    }
    modelsBar.hidden = false;
    modelsBar.setAttribute('aria-label', L('3D Models'));
    const idx = modelEntry.activeModelIndex ?? activeModelIndex;
    modelsBar.innerHTML = subModels.map((m, i) => {
      const label = m.name || item.boss?.models?.[i]?.name || `${item.boss?.name || ''} ${i + 1}`.trim();
      return `<button type="button" class="boss-3d-model-chip" data-3d-model-index="${i}" aria-pressed="${i === idx ? 'true' : 'false'}">${escapeHtml(label)}</button>`;
    }).join('');
  }

  function formatJoined(...parts) {
    const seen = new Set();
    const out = [];
    for (const part of parts) {
      const clean = String(part || '').trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(clean);
    }
    return out.join(' · ');
  }

  function syncPlinthOverlayControls(autoMatch) {
    for (const btn of plinthModeBtns) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-3d-plinth-mode') === currentPlinthMode ? 'true' : 'false');
    }
    if (!plinthSelect || !viewerMod) return;
    if (currentPlinthMode === 'none') {
      plinthSelect.hidden = true;
      return;
    }
    plinthSelect.hidden = false;
    const modeKey = `${currentPlinthMode}|${autoMatch?.plinthId || ''}`;
    if (plinthSelect.dataset.plinthKey !== modeKey) {
      plinthSelect.dataset.plinthKey = modeKey;
      if (currentPlinthMode === 'simple') {
        const finishes = viewerMod.SIMPLE_PLINTH_FINISHES || [];
        plinthSelect.innerHTML = finishes
          .map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.label)}</option>`)
          .join('');
      } else {
        const autoSpec = viewerMod.getThemedPlinth?.(autoMatch?.plinthId);
        const groups = viewerMod.PLINTH_GROUPS || [];
        const themed = viewerMod.THEMED_PLINTHS || [];
        const autoLabel = autoSpec ? `Auto (${autoSpec.name})` : 'Auto (Lore Match)';
        plinthSelect.innerHTML = `<option value="auto">${escapeHtml(autoLabel)}</option>` + groups.map(grp => {
          const items = themed.filter(p => p.group === grp.id);
          if (!items.length) return '';
          return `<optgroup label="${escapeHtml(grp.label)}">${items.map(p =>
            `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`,
          ).join('')}</optgroup>`;
        }).join('');
      }
    }
    const targetVal = currentPlinthMode === 'simple' ? currentPlinthSimpleFinish : currentPlinthTheme;
    if (plinthSelect.value !== targetVal) {
      plinthSelect.value = targetVal;
    }
  }

  let splashRefitRaf = 0;

  function refitSplashBanner(boundsOverride = null) {
    if (!isSplashing || !activeSplashPresentation || !splashBanner || !splashMod?.fitSplashBannerToLane) return;
    const bounds = boundsOverride || stage?.getSplashBoundsReport?.({ settled: true }) || null;
    splashMod.fitSplashBannerToLane(overlayDialog, splashBanner, {
      nameEl: splashName,
      taglineEl: splashTagline,
      pres: activeSplashPresentation,
      bounds,
    });
  }

  if (typeof ResizeObserver !== 'undefined') {
    const splashResizeObserver = new ResizeObserver(() => {
      if (!isSplashing) return;
      if (splashRefitRaf) cancelAnimationFrame(splashRefitRaf);
      splashRefitRaf = requestAnimationFrame(() => {
        splashRefitRaf = 0;
        refitSplashBanner();
      });
    });
    splashResizeObserver.observe(overlayDialog);
  }

  async function mountCurrentBoss({ triggerSplash = false, splashAutoExit = true, modelIndex } = {}) {
    const item = bossList[activeIndex];
    if (!item) return;
    const [mod, sMod] = await Promise.all([loadViewerModule(), loadSplashThemesModule()]);
    viewerMod = mod;
    splashMod = sMod;
    sMod.ensureSplashFonts?.();
    if (!splashIdle && sMod?.createSplashIdleController) {
      splashIdle = sMod.createSplashIdleController(overlayDialog, {
        idleMs: 1750,
        isSplashing: () => isSplashing,
        isHoveringControls: () => Boolean(
          overlayDialog.querySelector('.boss-3d-top-actions:hover, .boss-3d-dock:hover, .boss-3d-models-bar:hover'),
        ),
        enableParallax: true,
      });
    }
    const targetModelIndex = Number.isInteger(modelIndex) && modelIndex >= 0 ? modelIndex : activeModelIndex;

    let modelEntry = null;
    if (item.isShowcase) {
      if (item.showcaseSlug && targetModelIndex !== (item.model3d?.activeModelIndex ?? 0)) {
        modelEntry = await mod.resolveShowcase3DModel(item.showcaseSlug, targetModelIndex);
      }
      if (!modelEntry) modelEntry = item.model3d;
    } else if (item.boss?.id != null) {
      if (item.model3d && (item.model3d.activeModelIndex ?? 0) === targetModelIndex) {
        modelEntry = item.model3d;
      } else {
        modelEntry = await mod.resolveBoss3DModel(item.boss.id, targetModelIndex);
      }
    } else {
      modelEntry = item.model3d;
    }
    if (!modelEntry) return;

    activeModelIndex = modelEntry.activeModelIndex ?? 0;
    const subModels = Array.isArray(modelEntry.models) ? modelEntry.models : [];
    const activeSub = subModels[activeModelIndex];
    const displayName = (subModels.length > 1 && activeSub?.name)
      ? activeSub.name
      : (item.boss?.name || modelEntry.name || '');

    if (kickerEl) {
      kickerEl.textContent = formatJoined(currentMeta?.title, item.boss?.floorBadge);
    }
    if (titleEl) titleEl.textContent = displayName;
    if (splashMod) {
      const pres = splashMod.resolveSplashPresentation(
        {
          name: displayName,
          slug: item.showcaseSlug || modelEntry.slug,
          bossId: item.boss?.id ?? modelEntry.id,
          category: item.isShowcase ? (modelEntry.category || 'hero') : 'raid-boss',
          instanceId: modelEntry.instanceId,
          instanceName: currentMeta?.title || '',
          subtitle: modelEntry.subtitle || '',
          zone: modelEntry.zone || '',
          backdrop: modelEntry.backdrop || '',
          expansion: currentMeta?.expansion || modelEntry.expansion,
          expansionName: currentMeta?.subtitle || '',
          lighting: item.lighting || modelEntry.lighting,
        },
        modelEntry,
        {
          displayNameOverride: displayName,
          categoryLabelText: formatJoined(currentMeta?.kindLabel || L('3D Stage'), item.boss?.floorBadge),
          heightLabel: splashMod.formatHeightLabel
            ? splashMod.formatHeightLabel(modelEntry.height, item.isShowcase ? (modelEntry.category || 'hero') : 'raid-boss')
            : (modelEntry.height > 0 ? `${Number(modelEntry.height).toFixed(1)}m tall` : ''),
        },
      );
      activeSplashPresentation = pres;
      splashMod.applySplashPresentationToElement(overlayDialog, pres);
      stage?.setSplashRimTheme?.(pres.themeId);
      splashMod.preloadSplashBrandLogo?.();
      if (splashBgCanvas && splashMod.renderSplashBackdropToCanvas) {
        splashMod.renderSplashBackdropToCanvas(splashBgCanvas, pres);
      }
      if (splashTag) {
        splashTag.textContent = pres.kicker;
        splashTag.hidden = !pres.kicker;
      }
      if (splashName) {
        splashName.textContent = pres.title;
        splashName.dataset.text = pres.title;
      }
      if (splashTagline) splashTagline.textContent = pres.tagline;
      if (splashSub) {
        splashSub.textContent = pres.stamp || '';
        splashSub.hidden = !pres.stamp;
      }
      splashMod.waitForSplashFont?.(pres).then(() => {
        if (isSplashing && activeSplashPresentation === pres) {
          refitSplashBanner();
        }
      });
    } else {
      if (splashTag) {
        splashTag.textContent = formatJoined(currentMeta?.kindLabel || L('3D Stage'), item.boss?.floorBadge);
      }
      if (splashName) {
        splashName.textContent = displayName;
        splashName.dataset.text = displayName;
      }
      if (splashSub) {
        splashSub.textContent = subModels.length > 1 && item.boss?.name && displayName !== item.boss.name
          ? formatJoined(item.boss.name, currentMeta?.title)
          : (currentMeta?.subtitle || currentMeta?.title || '');
      }
    }
    if (prevBtn) prevBtn.hidden = bossList.length <= 1;
    if (nextBtn) nextBtn.hidden = bossList.length <= 1;
    renderCouncilBar(item, modelEntry);

    if (loadingEl) loadingEl.hidden = false;
    activeModelEntry = modelEntry;
    if (!chamberApi) {
      chamberApi = await mod.loadChamberBackdrops();
    }
    if (!backdropLayer && overlayDialog) {
      backdropLayer = mod.createChamberBackdropLayer(overlayDialog, { className: 'boss-3d-chamber-backdrop' });
    }
    const defaultLight = (item.lighting && mod.LIGHTING_PRESETS[item.lighting])
      ? item.lighting
      : mod.defaultLightingForExpansion(item.expansion, item.kind, item);

    if (!stage) {
      stage = await mod.createBoss3DStage(stageHost, {
        transparent: backdropMode === 'transparent',
        styleMode: 'classic',
        lighting: defaultLight,
        onStateChange: syncControls,
      });
    } else {
      stage.applyLighting(defaultLight);
    }

    applyChamberVisuals();

    try {
      const shouldSplash = Boolean(triggerSplash || splashSticky);
      await stage.loadModel(modelEntry, {
        triggerSplash: shouldSplash,
        splashAutoExit: splashSticky ? false : splashAutoExit,
        splashAnimateEnter: shouldSplash,
        splashReturnStyle: 'classic',
        lighting: defaultLight,
        onSplashStart: () => {
          isSplashing = true;
          overlayDialog.dataset.splashing = 'true';
          splashBtn?.setAttribute('aria-pressed', 'true');
          setMobileControlsOpen(false);
          stage?.setSplashRimTheme?.(activeSplashPresentation?.themeId);
          refitSplashBanner();
          triggerOverlaySplashIntro();
        },
        onSplashEnd: () => {
          isSplashing = false;
          delete overlayDialog.dataset.splashing;
          clearOverlaySplashIntro();
          splashBtn?.setAttribute('aria-pressed', 'false');
        },
      });
      applyChamberVisuals();
    } finally {
      if (loadingEl) loadingEl.hidden = true;
    }
  }

  async function open({
    boss,
    modelIndex = 0,
    all3DBosses = [],
    meta = {},
    initialBackdrop = 'auto',
    triggerSplash = false,
  } = {}) {
    currentMeta = meta;
    bossList = all3DBosses.length ? all3DBosses : (boss ? [{ boss }] : []);
    activeIndex = Math.max(0, bossList.findIndex(item => String(item.boss?.id) === String(boss?.id)));
    activeModelIndex = Number.isInteger(modelIndex) && modelIndex >= 0 ? modelIndex : 0;
    splashSticky = false;
    isSplashing = false;
    setMobileControlsOpen(false);
    applyBackdrop(initialBackdrop);
    localizeOverlayChrome();
    if (!overlayDialog.open) overlayDialog.showModal();
    await mountCurrentBoss({ triggerSplash, splashAutoExit: true, modelIndex: activeModelIndex });
  }

  async function openShowcase(slugOrEntry, {
    title,
    subtitle,
    kicker,
    lighting,
    initialBackdrop = 'auto',
    triggerSplash = false,
  } = {}) {
    const mod = await loadViewerModule();
    let modelEntry = null;
    let showcaseSlug = null;
    if (typeof slugOrEntry === 'string') {
      showcaseSlug = slugOrEntry;
      modelEntry = await mod.resolveShowcase3DModel(slugOrEntry);
    } else if (slugOrEntry && typeof slugOrEntry === 'object') {
      showcaseSlug = slugOrEntry.slug || null;
      modelEntry = slugOrEntry.url
        ? slugOrEntry
        : (showcaseSlug ? await mod.resolveShowcase3DModel(showcaseSlug) : null);
    }
    if (!modelEntry) return false;

    currentMeta = {
      title: subtitle || kicker || '',
      subtitle: subtitle || '',
      kindLabel: kicker || L('3D Stage'),
      expansion: modelEntry.expansion,
    };
    bossList = [{
      boss: {
        id: null,
        name: title || modelEntry.name || '',
        floorBadge: '',
      },
      model3d: modelEntry,
      showcaseSlug,
      lighting,
      isShowcase: true,
    }];
    activeIndex = 0;
    activeModelIndex = modelEntry.activeModelIndex || 0;
    splashSticky = false;
    isSplashing = false;
    setMobileControlsOpen(false);
    applyBackdrop(initialBackdrop);
    localizeOverlayChrome();
    if (!overlayDialog.open) overlayDialog.showModal();
    await mountCurrentBoss({ triggerSplash, splashAutoExit: true, modelIndex: activeModelIndex });
    return true;
  }

  overlayDialog.addEventListener('close', () => {
    isSplashing = false;
    splashSticky = false;
    delete overlayDialog.dataset.splashing;
    clearOverlaySplashIntro();
    splashBtn?.setAttribute('aria-pressed', 'false');
    setMobileControlsOpen(false);
    backdropLayer?.clear();
    if (stage) {
      stage.dispose();
      stage = null;
    }
  });

  stageHost?.addEventListener('pointerdown', () => {
    if (isMobileControlsOpen()) {
      setMobileControlsOpen(false);
    }
  });

  overlayDialog.addEventListener('click', event => {
    const modelChip = event.target.closest('[data-3d-model-index]');
    if (modelChip) {
      const idx = Number(modelChip.getAttribute('data-3d-model-index'));
      if (Number.isInteger(idx) && idx >= 0 && idx !== activeModelIndex) {
        activeModelIndex = idx;
        mountCurrentBoss({ triggerSplash: false, modelIndex: idx });
      }
      return;
    }

    const actionEl = event.target.closest('[data-3d-action]');
    if (actionEl) {
      const act = actionEl.getAttribute('data-3d-action');
      if (act === 'toggle-controls') {
        const nextOpen = !isMobileControlsOpen();
        setMobileControlsOpen(nextOpen, { focusSheet: nextOpen, restoreFocus: !nextOpen });
      } else if (act === 'close-controls') {
        setMobileControlsOpen(false, { restoreFocus: true });
      } else if (act === 'toggle-pause' || act === 'toggle-pause-mobile') {
        stage?.setPaused(!isPaused);
      } else if (act === 'speed') {
        const nextIdx = (SPEEDS.indexOf(currentSpeed) + 1) % SPEEDS.length;
        stage?.setSpeed(SPEEDS[nextIdx]);
      } else if (act === 'backdrop' || act === 'backdrop-mobile') {
        const nextBackdrop = backdropMode === 'obsidian'
          ? 'auto'
          : (backdropMode === 'auto' ? 'transparent' : 'obsidian');
        applyBackdrop(nextBackdrop);
      } else if (act === 'turntable' || act === 'turntable-mobile') {
        const pressed = turntableBtn?.getAttribute('aria-pressed') === 'true';
        stage?.setTurntable(!pressed);
      } else if (act === 'fx') {
        stage?.setParticlesEnabled(!particlesEnabled);
      } else if (act === 'reset') {
        stage?.resetCamera({ animate: true });
      } else if (act === 'splash') {
        if (isSplashing) {
          splashSticky = false;
          stage?.exitSplash({ animate: true, animateCamera: true });
        } else {
          splashSticky = true;
          setMobileControlsOpen(false);
          stage?.enterSplash({
            autoExit: false,
            animateEnter: true,
            onSplashStart: () => {
              isSplashing = true;
              overlayDialog.dataset.splashing = 'true';
              splashBtn?.setAttribute('aria-pressed', 'true');
              setMobileControlsOpen(false);
              stage?.setSplashRimTheme?.(activeSplashPresentation?.themeId);
              if (activeSplashPresentation?.themeConfidence === 'fallback' && splashMod?.inferSplashThemeFromPixels) {
                const snapPres = activeSplashPresentation;
                requestAnimationFrame(() => {
                  if (!isSplashing || activeSplashPresentation !== snapPres) return;
                  const webglCanvas = stage?.getCanvas?.();
                  if (!webglCanvas) return;
                  stage?.captureDataURL?.('image/png');
                  const b = stage?.getSplashBoundsReport?.({ settled: true }) || null;
                  const inferred = splashMod.inferSplashThemeFromPixels(webglCanvas, b);
                  if (!inferred || inferred === snapPres.themeId) return;
                  const refined = splashMod.withSplashThemeOverride(snapPres, inferred, 'pixel-sample');
                  activeSplashPresentation = refined;
                  splashMod.applySplashPresentationToElement(overlayDialog, refined);
                  stage?.setSplashRimTheme?.(refined.themeId);
                  if (splashBgCanvas) {
                    if (overlayDialog.dataset.splashIntro === 'true' && splashMod?.animateSplashBackdropToCanvas) {
                      splashMod.animateSplashBackdropToCanvas(splashBgCanvas, refined, { durationMs: 760 });
                    } else {
                      splashMod.renderSplashBackdropToCanvas(splashBgCanvas, refined);
                    }
                  }
                });
              }
              refitSplashBanner();
              const snapFontPres = activeSplashPresentation;
              splashMod?.waitForSplashFont?.(snapFontPres).then(() => {
                if (isSplashing && activeSplashPresentation === snapFontPres) {
                  refitSplashBanner();
                }
              });
              triggerOverlaySplashIntro();
            },
            onSplashEnd: () => {
              isSplashing = false;
              delete overlayDialog.dataset.splashing;
              clearOverlaySplashIntro();
              splashBtn?.setAttribute('aria-pressed', 'false');
            },
          });
        }
      } else if (act === 'snapshot') {
        const item = bossList[activeIndex];
        const slug = (titleEl?.textContent || item?.boss?.name || 'boss').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        if (isSplashing && (splashMod?.renderSplashPosterDataURLAsync || splashMod?.renderSplashPosterDataURL) && activeSplashPresentation && stage?.getCanvas) {
          stage.captureDataURL?.('image/png');
          const subjectBounds = stage.getSplashBoundsReport?.({ settled: true }) || null;
          const renderFn = splashMod.renderSplashPosterDataURLAsync || splashMod.renderSplashPosterDataURL;
          Promise.resolve(renderFn(stage.getCanvas(), activeSplashPresentation, { width: 1920, height: 1080, subjectBounds })).then(url => {
            if (!url) {
              stage?.snapshotPNG(`wowcosmos-${slug}.png`);
              return;
            }
            const a = document.createElement('a');
            a.href = url;
            a.download = `wowcosmos-${slug}-splash.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
          });
          return;
        }
        stage?.snapshotPNG(`wowcosmos-${slug}.png`);
      } else if (act === 'prev' && bossList.length > 1) {
        activeIndex = (activeIndex - 1 + bossList.length) % bossList.length;
        activeModelIndex = 0;
        mountCurrentBoss({ triggerSplash: false, modelIndex: 0 });
      } else if (act === 'next' && bossList.length > 1) {
        activeIndex = (activeIndex + 1) % bossList.length;
        activeModelIndex = 0;
        mountCurrentBoss({ triggerSplash: false, modelIndex: 0 });
      } else if (act === 'close') {
        if (closeDialog) closeDialog(overlayDialog);
        else overlayDialog.close();
      }
      return;
    }

    const styleEl = event.target.closest('[data-3d-style]');
    if (styleEl) {
      stage?.applyStyleMode(styleEl.getAttribute('data-3d-style'), { animate: true });
      return;
    }

    const plinthModeEl = event.target.closest('[data-3d-plinth-mode]');
    if (plinthModeEl) {
      const nextMode = plinthModeEl.getAttribute('data-3d-plinth-mode');
      if (nextMode) {
        stage?.setPlinth({ mode: nextMode, allowInTransparent: true });
      }
      return;
    }

    const lightEl = event.target.closest('[data-light]');
    if (lightEl) {
      const preset = lightEl.dataset.light;
      if (preset === 'neutral') {
        if (currentLighting === 'neutral') {
          stage?.toggleColorLighting?.();
        } else {
          stage?.applyLighting('neutral');
        }
      } else if (currentLighting === preset) {
        stage?.applyLighting('neutral');
      } else {
        stage?.applyLighting(preset);
      }
    }
  });

  clipSelect?.addEventListener('change', () => {
    if (clipSelect.value) stage?.playClip(clipSelect.value);
  });

  plinthSelect?.addEventListener('change', () => {
    const val = plinthSelect.value;
    if (!val) return;
    if (currentPlinthMode === 'simple') {
      stage?.setPlinth({ mode: 'simple', simpleFinish: val, allowInTransparent: true });
    } else {
      stage?.setPlinth({ mode: 'themed', theme: val, allowInTransparent: true });
    }
  });

  scrubber?.addEventListener('pointerdown', () => { isScrubbing = true; });
  scrubber?.addEventListener('pointerup', () => { isScrubbing = false; });
  scrubber?.addEventListener('input', () => {
    stage?.scrubTo(Number(scrubber.value));
  });

  overlayDialog.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isMobileControlsOpen()) {
      event.preventDefault();
      event.stopPropagation();
      lastEscapeClosedControlsAt = Date.now();
      setMobileControlsOpen(false, { restoreFocus: true });
      return;
    }
    if (event.key === ' ') {
      event.preventDefault();
      stage?.setPaused(!isPaused);
    } else if (event.key === 'ArrowLeft' && bossList.length > 1) {
      event.preventDefault();
      activeIndex = (activeIndex - 1 + bossList.length) % bossList.length;
      activeModelIndex = 0;
      mountCurrentBoss({ triggerSplash: false, modelIndex: 0 });
    } else if (event.key === 'ArrowRight' && bossList.length > 1) {
      event.preventDefault();
      activeIndex = (activeIndex + 1) % bossList.length;
      activeModelIndex = 0;
      mountCurrentBoss({ triggerSplash: false, modelIndex: 0 });
    }
  });

  return { open, openShowcase };
}

export async function mountInlineBoss3D(host, entry, options = {}) {
  const mod = await loadViewerModule();
  const lighting = (options.lighting && mod.LIGHTING_PRESETS[options.lighting])
    ? options.lighting
    : (entry?.lighting && mod.LIGHTING_PRESETS[entry.lighting])
      ? entry.lighting
      : mod.defaultLightingForExpansion(options.expansion, options.kind, entry);
  const stage = await mod.createBoss3DStage(host, {
    transparent: Boolean(options.transparent),
    styleMode: options.styleMode || 'classic',
    lighting,
    turntable: options.turntable !== false,
    pedestal: options.pedestal,
    plinthMode: options.plinthMode,
    plinthTheme: options.plinthTheme,
    onStateChange: options.onStateChange,
  });
  await stage.loadModel(entry, { triggerSplash: false, lighting });
  return stage;
}

/**
 * Reusable Lightweight Ambient 3D Stage for Audio Tours, Cinematic Mode, and Starship Sightings.
 * Keeps initial page load strictly 0 KB (lazy-imports ./boss-viewer-3d.js on first show())
 * and reuses ONE WebGL context across models to prevent context churn.
 */
export function createAmbient3DController(hostContainer, {
  onInspect3D,
  styleMode: defaultStyleMode = 'classic',
  turntable: defaultTurntable = false,
} = {}) {
  let stage = null;
  let stageMount = null;
  let isActive = false;
  let currentModelEntry = null;
  let disposed = false;
  let requestToken = 0;

  function ensureStageMount() {
    if (!hostContainer) return null;
    if (stageMount && stageMount.parentElement === hostContainer) return stageMount;
    if (typeof document === 'undefined') return hostContainer;
    stageMount = hostContainer.querySelector('.ambient-3d-stage-mount');
    if (!stageMount) {
      stageMount = document.createElement('div');
      stageMount.className = 'ambient-3d-stage-mount';
      hostContainer.prepend(stageMount);
    }
    return stageMount;
  }

  function handleHostClick(event) {
    if (!onInspect3D || !isActive || !currentModelEntry) return;
    if (event.target?.closest?.('[data-ambient-inspect]')) {
      onInspect3D(currentModelEntry);
    }
  }
  hostContainer?.addEventListener?.('click', handleHostClick);

  async function resolveDescriptor(mod, descriptor) {
    if (!descriptor) return null;
    if (typeof descriptor === 'string') {
      return mod.resolveShowcase3DModel(descriptor);
    }
    if (descriptor.url) {
      return descriptor;
    }
    if (descriptor.bossId != null) {
      return mod.resolveBoss3DModel(descriptor.bossId, descriptor.modelIndex || 0);
    }
    if (descriptor.showcaseSlug) {
      return mod.resolveShowcase3DModel(descriptor.showcaseSlug, descriptor.modelIndex || 0);
    }
    return null;
  }

  function hide() {
    ++requestToken;
    isActive = false;
    currentModelEntry = null;
    if (hostContainer) {
      hostContainer.hidden = true;
      if (hostContainer.dataset) delete hostContainer.dataset.ambientState;
    }
    if (stage) {
      stage.setPaused(true);
      stage.setSuspended(true);
    }
  }

  async function show(descriptor, {
    lighting,
    entranceClip = 'Ready',
    idleClip = 'Ready',
    styleMode = defaultStyleMode,
    turntable = defaultTurntable,
    splash = false,
  } = {}) {
    if (disposed || !hostContainer) return false;
    const token = ++requestToken;

    let mod;
    let modelEntry;
    try {
      mod = await loadViewerModule();
      if (disposed || token !== requestToken) return false;
      modelEntry = await resolveDescriptor(mod, descriptor);
    } catch {
      if (token === requestToken) hide();
      return false;
    }
    if (disposed || token !== requestToken) return false;
    if (!modelEntry?.url) {
      hide();
      return false;
    }

    const mountEl = ensureStageMount();
    hostContainer.hidden = false;
    if (hostContainer.dataset) hostContainer.dataset.ambientState = 'loading';

    const resolvedLighting = (lighting && mod.LIGHTING_PRESETS[lighting])
      ? lighting
      : (modelEntry.lighting && mod.LIGHTING_PRESETS[modelEntry.lighting])
        ? modelEntry.lighting
        : mod.defaultLightingForExpansion(modelEntry.expansion, modelEntry.kind, modelEntry);

    try {
      if (!stage) {
        stage = await mod.createBoss3DStage(mountEl, {
          transparent: true,
          styleMode,
          lighting: resolvedLighting,
          turntable,
        });
      } else {
        stage.setTransparent(true);
        stage.applyStyleMode(styleMode);
        stage.applyLighting(resolvedLighting);
        stage.setTurntable(turntable);
        stage.setSuspended(false);
        stage.resize();
      }
      if (disposed || token !== requestToken) return false;

      const loaded = await stage.loadModel(modelEntry, {
        triggerSplash: Boolean(splash),
        lighting: resolvedLighting,
        keepPreviousWhileLoading: true,
      });
      if (!loaded || disposed || token !== requestToken) return false;

      if (!splash) {
        if (entranceClip) {
          stage.playEntranceThenIdle(entranceClip, idleClip);
        } else if (idleClip) {
          stage.playClip(idleClip, { fade: 0.2 });
        }
      }

      isActive = true;
      currentModelEntry = modelEntry;
      if (hostContainer.dataset) hostContainer.dataset.ambientState = 'ready';
      stage.setSuspended(false);
      stage.resize();
      return true;
    } catch {
      if (token === requestToken) hide();
      return false;
    }
  }

  function setPaused(flag) {
    stage?.setPaused(Boolean(flag));
  }

  function resize() {
    stage?.resize?.();
  }

  function inspect() {
    if (isActive && currentModelEntry && typeof onInspect3D === 'function') {
      onInspect3D(currentModelEntry);
    }
  }

  function dispose() {
    disposed = true;
    ++requestToken;
    isActive = false;
    currentModelEntry = null;
    hostContainer?.removeEventListener?.('click', handleHostClick);
    if (stage) {
      stage.dispose();
      stage = null;
    }
    stageMount = null;
    if (hostContainer) {
      hostContainer.hidden = true;
      if (hostContainer.dataset) delete hostContainer.dataset.ambientState;
    }
  }

  return {
    show,
    setPaused,
    resize,
    hide,
    dispose,
    inspect,
    get active() {
      return isActive;
    },
    get currentModel() {
      return currentModelEntry;
    },
  };
}
