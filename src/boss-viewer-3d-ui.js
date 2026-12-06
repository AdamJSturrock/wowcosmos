// UI Controller for the Full-Viewport Borderlands Transparent 3D Boss Overlay Dialog (#boss-3d-overlay)
// and inline 3D Spotlight toggle inside #location-lore.
// Keeps initial page load strictly 0 KB by dynamically importing ./boss-viewer-3d.js on demand.

let viewerModulePromise = null;
function loadViewerModule() {
  if (!viewerModulePromise) {
    viewerModulePromise = import('./boss-viewer-3d.js');
  }
  return viewerModulePromise;
}

export async function getBoss3DManifestMap() {
  const mod = await loadViewerModule();
  return mod.loadBoss3DManifest();
}

export async function getBoss3DEntry(bossId) {
  const mod = await loadViewerModule();
  return mod.resolveBoss3DModel(bossId);
}

const SPEEDS = [0.25, 0.5, 1, 1.5];

export function createBoss3DOverlayController(overlayDialog, { installEnhancements, closeDialog } = {}) {
  if (!overlayDialog) return null;
  installEnhancements?.(overlayDialog);

  const stageHost = overlayDialog.querySelector('.boss-3d-overlay-stage');
  const loadingEl = overlayDialog.querySelector('.boss-3d-loading');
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
  const turntableBtn = overlayDialog.querySelector('[data-3d-action="turntable"]');
  const styleBtns = [...overlayDialog.querySelectorAll('[data-3d-style]')];
  const lightBtns = [...overlayDialog.querySelectorAll('[data-light]')];
  const prevBtn = overlayDialog.querySelector('[data-3d-action="prev"]');
  const nextBtn = overlayDialog.querySelector('[data-3d-action="next"]');

  let stage = null;
  let bossList = [];
  let activeIndex = 0;
  let currentMeta = null;
  let isPaused = false;
  let currentSpeed = 1;
  let backdropMode = 'transparent';
  let currentStyle = 'comic';
  let isScrubbing = false;

  function formatSec(s) {
    const val = Math.max(0, Number(s) || 0);
    return `${val.toFixed(2)}s`;
  }

  function syncControls(state) {
    if (!state) return;
    isPaused = Boolean(state.paused);
    currentSpeed = state.timeScale || 1;
    currentStyle = state.styleMode || 'classic';

    if (pauseBtn) {
      pauseBtn.setAttribute('aria-pressed', isPaused ? 'true' : 'false');
      pauseBtn.textContent = isPaused ? '▶ Resume' : '⏸ Freeze Pose';
    }
    if (speedBtn) {
      speedBtn.textContent = `${currentSpeed}×`;
    }
    if (turntableBtn) {
      turntableBtn.setAttribute('aria-pressed', state.turntable ? 'true' : 'false');
    }
    if (backdropBtn) {
      backdropBtn.setAttribute('aria-pressed', backdropMode === 'transparent' ? 'true' : 'false');
      backdropBtn.textContent = backdropMode === 'transparent' ? 'Backdrop: Off' : 'Backdrop: Studio';
    }
    for (const btn of styleBtns) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-3d-style') === currentStyle ? 'true' : 'false');
    }
    for (const btn of lightBtns) {
      btn.setAttribute('aria-pressed', btn.dataset.light === state.lighting ? 'true' : 'false');
    }
    if (clipSelect && Array.isArray(state.clips)) {
      const key = state.clips.map(c => c.name).join('|');
      if (clipSelect.dataset.clipsKey !== key) {
        clipSelect.dataset.clipsKey = key;
        clipSelect.innerHTML = state.clips.length
          ? state.clips.map(c => `<option value="${c.name.replace(/"/g, '&quot;')}">${c.name}</option>`).join('')
          : '<option value="">Static Pose</option>';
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
        : 'Static';
    }
  }

  function applyBackdrop(mode) {
    backdropMode = mode === 'studio' ? 'studio' : 'transparent';
    overlayDialog.dataset.backdrop = backdropMode;
    if (stageHost) stageHost.dataset.backdrop = backdropMode;
    stage?.setTransparent(backdropMode === 'transparent');
    if (backdropBtn) {
      backdropBtn.setAttribute('aria-pressed', backdropMode === 'transparent' ? 'true' : 'false');
      backdropBtn.textContent = backdropMode === 'transparent' ? 'Backdrop: Off' : 'Backdrop: Studio';
    }
  }

  async function mountCurrentBoss({ triggerSplash = true } = {}) {
    const item = bossList[activeIndex];
    if (!item) return;
    const mod = await loadViewerModule();
    const modelEntry = item.model3d || await mod.resolveBoss3DModel(item.boss.id);
    if (!modelEntry) return;

    if (kickerEl) kickerEl.textContent = `${currentMeta?.title || ''} · ${item.boss.floorBadge || ''}`;
    if (titleEl) titleEl.textContent = item.boss.name || '';
    if (splashTag) splashTag.textContent = `${currentMeta?.kindLabel || 'Encounter'} · ${item.boss.floorBadge || ''}`;
    if (splashName) splashName.textContent = item.boss.name || '';
    if (splashSub) splashSub.textContent = currentMeta?.title || '';
    if (prevBtn) prevBtn.hidden = bossList.length <= 1;
    if (nextBtn) nextBtn.hidden = bossList.length <= 1;

    if (loadingEl) loadingEl.hidden = false;
    const defaultLight = mod.defaultLightingForExpansion(currentMeta?.expansion, currentMeta?.kind);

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

  async function open({ boss, all3DBosses = [], meta = {}, initialBackdrop = 'transparent', triggerSplash = true } = {}) {
    currentMeta = meta;
    bossList = all3DBosses.length ? all3DBosses : (boss ? [{ boss }] : []);
    activeIndex = Math.max(0, bossList.findIndex(item => String(item.boss.id) === String(boss?.id)));
    applyBackdrop(initialBackdrop);
    if (!overlayDialog.open) overlayDialog.showModal();
    await mountCurrentBoss({ triggerSplash });
  }

  overlayDialog.addEventListener('close', () => {
    delete overlayDialog.dataset.splashing;
    if (stage) {
      stage.dispose();
      stage = null;
    }
  });

  overlayDialog.addEventListener('click', event => {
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
      } else if (act === 'reset') {
        stage?.resetCamera();
      } else if (act === 'splash') {
        stage?.playBorderlandsSplash({
          onSplashStart: () => { overlayDialog.dataset.splashing = 'true'; },
          onSplashEnd: () => { delete overlayDialog.dataset.splashing; },
        });
      } else if (act === 'snapshot') {
        const item = bossList[activeIndex];
        const slug = (item?.boss?.name || 'boss').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        stage?.snapshotPNG(`wowcosmos-${slug}.png`);
      } else if (act === 'prev' && bossList.length > 1) {
        activeIndex = (activeIndex - 1 + bossList.length) % bossList.length;
        mountCurrentBoss({ triggerSplash: true });
      } else if (act === 'next' && bossList.length > 1) {
        activeIndex = (activeIndex + 1) % bossList.length;
        mountCurrentBoss({ triggerSplash: true });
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
      mountCurrentBoss({ triggerSplash: true });
    } else if (event.key === 'ArrowRight' && bossList.length > 1) {
      event.preventDefault();
      activeIndex = (activeIndex + 1) % bossList.length;
      mountCurrentBoss({ triggerSplash: true });
    }
  });

  return { open };
}

export async function mountInlineBoss3D(host, entry, options = {}) {
  const mod = await loadViewerModule();
  const stage = await mod.createBoss3DStage(host, {
    transparent: false,
    styleMode: 'classic',
    lighting: mod.defaultLightingForExpansion(options.expansion, options.kind),
    turntable: true,
    onStateChange: options.onStateChange,
  });
  await stage.loadModel(entry, { triggerSplash: false });
  return stage;
}
