// UI Controller for the Full-Viewport Borderlands Transparent 3D Boss Overlay Dialog (#boss-3d-overlay),
// inline 3D Spotlight toggle inside #location-lore, and reusable Ambient 3D Stage for Audio Tours,
// Cinematic Mode, and Starship Sightings.
// Keeps initial page load strictly 0 KB by dynamically importing ./boss-viewer-3d.js on demand.

import { getLocale, tr } from './i18n.js';

let viewerModulePromise = null;
function loadViewerModule() {
  if (!viewerModulePromise) {
    viewerModulePromise = import('./boss-viewer-3d.js');
  }
  return viewerModulePromise;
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
  gold: 'Azeroth Gold',
  frost: 'Icecrown Frost',
  fel: 'Fel Emerald',
  ember: 'Firelands Ember',
  void: 'Void Amethyst',
};

export function createBoss3DOverlayController(overlayDialog, { installEnhancements, closeDialog } = {}) {
  if (!overlayDialog) return null;
  installEnhancements?.(overlayDialog);

  const stageHost = overlayDialog.querySelector('.boss-3d-overlay-stage');
  const loadingEl = overlayDialog.querySelector('.boss-3d-loading');
  const loadingTextEl = loadingEl?.querySelector('span:last-child') || null;
  const kickerEl = overlayDialog.querySelector('.boss-3d-kicker');
  const titleEl = overlayDialog.querySelector('.boss-3d-title');
  const splashTag = overlayDialog.querySelector('.boss-splash-tag');
  const splashName = overlayDialog.querySelector('.boss-splash-name');
  const splashSub = overlayDialog.querySelector('.boss-splash-sub');
  const clipSelect = overlayDialog.querySelector('.boss-3d-select');
  const pauseBtn = overlayDialog.querySelector('[data-3d-action="toggle-pause"]');
  const scrubber = overlayDialog.querySelector('.boss-3d-scrubber');
  const timeEl = overlayDialog.querySelector('.boss-3d-time');
  const speedBtn = overlayDialog.querySelector('[data-3d-action="speed"]');
  const backdropBtn = overlayDialog.querySelector('[data-3d-action="backdrop"]');
  const splashBtn = overlayDialog.querySelector('[data-3d-action="splash"]');
  const turntableBtn = overlayDialog.querySelector('[data-3d-action="turntable"]');
  const resetBtn = overlayDialog.querySelector('[data-3d-action="reset"]');
  const hintEl = overlayDialog.querySelector('.boss-3d-hint');
  const styleBtns = [...overlayDialog.querySelectorAll('[data-3d-style]')];
  const lightBtns = [...overlayDialog.querySelectorAll('[data-light]')];
  const prevBtn = overlayDialog.querySelector('[data-3d-action="prev"]');
  const nextBtn = overlayDialog.querySelector('[data-3d-action="next"]');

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
    fxBtn.textContent = '✨ FX';
    turntableBtn.parentElement.appendChild(fxBtn);
  }

  let stage = null;
  let bossList = [];
  let activeIndex = 0;
  let activeModelIndex = 0;
  let currentMeta = null;
  let isPaused = false;
  let currentSpeed = 1;
  let backdropMode = 'transparent';
  let currentStyle = 'comic';
  let particlesEnabled = true;
  let isScrubbing = false;

  function formatSec(s) {
    const val = Math.max(0, Number(s) || 0);
    return `${val.toFixed(2)}s`;
  }

  function localizeOverlayChrome() {
    if (loadingTextEl) loadingTextEl.textContent = L('Loading 3D Model…');
    if (backdropBtn) {
      backdropBtn.textContent = backdropMode === 'transparent' ? L('Backdrop: Off') : L('Backdrop: Studio');
    }
    if (splashBtn) splashBtn.textContent = `⚡ ${L('Splash')}`;
    if (pauseBtn) {
      pauseBtn.textContent = isPaused ? `▶ ${L('Resume')}` : `⏸ ${L('Freeze Pose')}`;
    }
    if (turntableBtn) turntableBtn.textContent = `↻ ${L('Spin')}`;
    if (resetBtn) resetBtn.textContent = `⌖ ${L('Reset')}`;
    if (fxBtn) {
      fxBtn.textContent = `✨ ${L('FX')}`;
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

  function syncControls(state) {
    if (!state) return;
    isPaused = Boolean(state.paused);
    currentSpeed = state.timeScale || 1;
    currentStyle = state.styleMode || 'classic';
    particlesEnabled = state.particlesEnabled !== false;

    if (pauseBtn) {
      pauseBtn.setAttribute('aria-pressed', isPaused ? 'true' : 'false');
      pauseBtn.textContent = isPaused ? `▶ ${L('Resume')}` : `⏸ ${L('Freeze Pose')}`;
    }
    if (speedBtn) {
      speedBtn.textContent = `${currentSpeed}×`;
    }
    if (turntableBtn) {
      turntableBtn.setAttribute('aria-pressed', state.turntable ? 'true' : 'false');
    }
    if (fxBtn) {
      const hasEmitters = (state.emitterCount || 0) > 0;
      fxBtn.hidden = !hasEmitters;
      fxBtn.setAttribute('aria-pressed', particlesEnabled ? 'true' : 'false');
      fxBtn.textContent = `✨ ${L('FX')}`;
      const pLabel = L('Particles');
      fxBtn.title = pLabel;
      fxBtn.setAttribute('aria-label', pLabel);
    }
    if (backdropBtn) {
      backdropBtn.setAttribute('aria-pressed', backdropMode === 'transparent' ? 'true' : 'false');
      backdropBtn.textContent = backdropMode === 'transparent' ? L('Backdrop: Off') : L('Backdrop: Studio');
    }
    for (const btn of styleBtns) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-3d-style') === currentStyle ? 'true' : 'false');
    }
    for (const btn of lightBtns) {
      btn.setAttribute('aria-pressed', btn.dataset.light === state.lighting ? 'true' : 'false');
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

  function applyBackdrop(mode) {
    backdropMode = mode === 'studio' ? 'studio' : 'transparent';
    overlayDialog.dataset.backdrop = backdropMode;
    if (stageHost) stageHost.dataset.backdrop = backdropMode;
    stage?.setTransparent(backdropMode === 'transparent');
    if (backdropBtn) {
      backdropBtn.setAttribute('aria-pressed', backdropMode === 'transparent' ? 'true' : 'false');
      backdropBtn.textContent = backdropMode === 'transparent' ? L('Backdrop: Off') : L('Backdrop: Studio');
    }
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
    return parts.map(p => String(p || '').trim()).filter(Boolean).join(' · ');
  }

  async function mountCurrentBoss({ triggerSplash = true, modelIndex } = {}) {
    const item = bossList[activeIndex];
    if (!item) return;
    const mod = await loadViewerModule();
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
    if (splashTag) {
      splashTag.textContent = formatJoined(currentMeta?.kindLabel || L('3D Stage'), item.boss?.floorBadge);
    }
    if (splashName) splashName.textContent = displayName;
    if (splashSub) {
      splashSub.textContent = subModels.length > 1 && item.boss?.name && displayName !== item.boss.name
        ? formatJoined(item.boss.name, currentMeta?.title)
        : (currentMeta?.subtitle || currentMeta?.title || '');
    }
    if (prevBtn) prevBtn.hidden = bossList.length <= 1;
    if (nextBtn) nextBtn.hidden = bossList.length <= 1;
    renderCouncilBar(item, modelEntry);

    if (loadingEl) loadingEl.hidden = false;
    const curatedLight = item.lighting || modelEntry.lighting;
    const defaultLight = (curatedLight && mod.LIGHTING_PRESETS[curatedLight])
      ? curatedLight
      : mod.defaultLightingForExpansion(currentMeta?.expansion, currentMeta?.kind);

    if (!stage) {
      stage = await mod.createBoss3DStage(stageHost, {
        transparent: backdropMode === 'transparent',
        styleMode: 'comic',
        lighting: defaultLight,
        onStateChange: syncControls,
      });
    } else {
      stage.applyLighting(defaultLight);
    }

    try {
      await stage.loadModel(modelEntry, {
        triggerSplash,
        lighting: defaultLight,
        onSplashStart: () => {
          overlayDialog.dataset.splashing = 'true';
        },
        onSplashEnd: () => {
          delete overlayDialog.dataset.splashing;
        },
      });
    } finally {
      if (loadingEl) loadingEl.hidden = true;
    }
  }

  async function open({
    boss,
    modelIndex = 0,
    all3DBosses = [],
    meta = {},
    initialBackdrop = 'transparent',
    triggerSplash = true,
  } = {}) {
    currentMeta = meta;
    bossList = all3DBosses.length ? all3DBosses : (boss ? [{ boss }] : []);
    activeIndex = Math.max(0, bossList.findIndex(item => String(item.boss?.id) === String(boss?.id)));
    activeModelIndex = Number.isInteger(modelIndex) && modelIndex >= 0 ? modelIndex : 0;
    applyBackdrop(initialBackdrop);
    localizeOverlayChrome();
    if (!overlayDialog.open) overlayDialog.showModal();
    await mountCurrentBoss({ triggerSplash, modelIndex: activeModelIndex });
  }

  async function openShowcase(slugOrEntry, {
    title,
    subtitle,
    kicker,
    lighting,
    initialBackdrop = 'transparent',
    triggerSplash = true,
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
        floorBadge: kicker || '',
      },
      model3d: modelEntry,
      showcaseSlug,
      lighting,
      isShowcase: true,
    }];
    activeIndex = 0;
    activeModelIndex = modelEntry.activeModelIndex || 0;
    applyBackdrop(initialBackdrop);
    localizeOverlayChrome();
    if (!overlayDialog.open) overlayDialog.showModal();
    await mountCurrentBoss({ triggerSplash, modelIndex: activeModelIndex });
    return true;
  }

  overlayDialog.addEventListener('close', () => {
    delete overlayDialog.dataset.splashing;
    if (stage) {
      stage.dispose();
      stage = null;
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
      if (act === 'toggle-pause') {
        stage?.setPaused(!isPaused);
      } else if (act === 'speed') {
        const nextIdx = (SPEEDS.indexOf(currentSpeed) + 1) % SPEEDS.length;
        stage?.setSpeed(SPEEDS[nextIdx]);
      } else if (act === 'backdrop') {
        applyBackdrop(backdropMode === 'transparent' ? 'studio' : 'transparent');
      } else if (act === 'turntable') {
        const pressed = turntableBtn?.getAttribute('aria-pressed') === 'true';
        stage?.setTurntable(!pressed);
      } else if (act === 'fx') {
        stage?.setParticlesEnabled(!particlesEnabled);
      } else if (act === 'reset') {
        stage?.resetCamera();
      } else if (act === 'splash') {
        stage?.playBorderlandsSplash({
          onSplashStart: () => { overlayDialog.dataset.splashing = 'true'; },
          onSplashEnd: () => { delete overlayDialog.dataset.splashing; },
        });
      } else if (act === 'snapshot') {
        const item = bossList[activeIndex];
        const slug = (titleEl?.textContent || item?.boss?.name || 'boss').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        stage?.snapshotPNG(`wowcosmos-${slug}.png`);
      } else if (act === 'prev' && bossList.length > 1) {
        activeIndex = (activeIndex - 1 + bossList.length) % bossList.length;
        activeModelIndex = 0;
        mountCurrentBoss({ triggerSplash: true, modelIndex: 0 });
      } else if (act === 'next' && bossList.length > 1) {
        activeIndex = (activeIndex + 1) % bossList.length;
        activeModelIndex = 0;
        mountCurrentBoss({ triggerSplash: true, modelIndex: 0 });
      } else if (act === 'close') {
        if (closeDialog) closeDialog(overlayDialog);
        else overlayDialog.close();
      }
      return;
    }

    const styleEl = event.target.closest('[data-3d-style]');
    if (styleEl) {
      stage?.applyStyleMode(styleEl.getAttribute('data-3d-style'));
      return;
    }

    const lightEl = event.target.closest('[data-light]');
    if (lightEl) {
      stage?.applyLighting(lightEl.dataset.light);
    }
  });

  clipSelect?.addEventListener('change', () => {
    if (clipSelect.value) stage?.playClip(clipSelect.value);
  });

  scrubber?.addEventListener('pointerdown', () => { isScrubbing = true; });
  scrubber?.addEventListener('pointerup', () => { isScrubbing = false; });
  scrubber?.addEventListener('input', () => {
    stage?.scrubTo(Number(scrubber.value));
  });

  overlayDialog.addEventListener('keydown', event => {
    if (event.key === ' ') {
      event.preventDefault();
      stage?.setPaused(!isPaused);
    } else if (event.key === 'ArrowLeft' && bossList.length > 1) {
      event.preventDefault();
      activeIndex = (activeIndex - 1 + bossList.length) % bossList.length;
      activeModelIndex = 0;
      mountCurrentBoss({ triggerSplash: true, modelIndex: 0 });
    } else if (event.key === 'ArrowRight' && bossList.length > 1) {
      event.preventDefault();
      activeIndex = (activeIndex + 1) % bossList.length;
      activeModelIndex = 0;
      mountCurrentBoss({ triggerSplash: true, modelIndex: 0 });
    }
  });

  return { open, openShowcase };
}

export async function mountInlineBoss3D(host, entry, options = {}) {
  const mod = await loadViewerModule();
  const lighting = (entry?.lighting && mod.LIGHTING_PRESETS[entry.lighting])
    ? entry.lighting
    : mod.defaultLightingForExpansion(options.expansion, options.kind);
  const stage = await mod.createBoss3DStage(host, {
    transparent: false,
    styleMode: 'classic',
    lighting,
    turntable: true,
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
  styleMode: defaultStyleMode = 'comic',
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
    entranceClip = 'Roar',
    idleClip = 'Stand',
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
        : mod.defaultLightingForExpansion(modelEntry.expansion, modelEntry.kind);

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
