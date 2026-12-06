import {
  createBoss3DStage,
  loadBoss3DManifest,
  loadShowcase3DManifest,
  resolveBoss3DModel,
  resolveShowcase3DModel,
} from './boss-viewer-3d.js';
import { instanceById } from './instances-data.js';

const VALID_STYLES = new Set(['classic', 'comic', 'wireframe']);
const VALID_LIGHTINGS = new Set(['gold', 'frost', 'fel', 'ember', 'void']);
const VALID_CONTROLS = new Set(['1', '0', 'minimal']);
const PLAY_ICON = '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M5.5 3.8v12.4L16 10 5.5 3.8Z"/></svg>';
const PAUSE_ICON = '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M5 4h3.5v12H5V4Zm6.5 0H15v12h-3.5V4Z"/></svg>';

export function normalizeHexColor(value) {
  if (!value) return null;
  const raw = String(value).trim();
  const match = /^#?([0-9a-fA-F]{6})$/.exec(raw);
  return match ? `#${match[1].toLowerCase()}` : null;
}

function parseBoolParam(raw, fallback) {
  if (raw == null || raw === '') return fallback;
  const low = String(raw).trim().toLowerCase();
  if (low === '0' || low === 'false' || low === 'no' || low === 'off') return false;
  if (low === '1' || low === 'true' || low === 'yes' || low === 'on') return true;
  return fallback;
}

export function parseEmbedParams(search = '') {
  const params = search instanceof URLSearchParams ? search : new URLSearchParams(search);
  const rawModel = (params.get('model') || params.get('boss') || 'arthas-menethil').trim();
  const model = rawModel || 'arthas-menethil';
  const variant = Math.max(0, Number.parseInt(params.get('variant') || '0', 10) || 0);

  const rawBg = (params.get('bg') || 'studio').trim().toLowerCase();
  let bgMode = 'studio';
  let bgHex = null;
  if (rawBg === 'transparent' || rawBg === 'obsidian' || rawBg === 'studio') {
    bgMode = rawBg;
  } else {
    const hex = normalizeHexColor(rawBg);
    if (hex) {
      bgMode = 'custom';
      bgHex = hex;
    }
  }

  const rawStyle = (params.get('style') || 'classic').trim().toLowerCase();
  const style = VALID_STYLES.has(rawStyle) ? rawStyle : 'classic';

  const rawLighting = (params.get('lighting') || 'gold').trim().toLowerCase();
  const lighting = VALID_LIGHTINGS.has(rawLighting) ? rawLighting : 'gold';

  const anim = (params.get('anim') || 'Stand').trim() || 'Stand';
  const autoplay = parseBoolParam(params.get('autoplay'), true);

  const turntableRaw = params.has('turntable') ? params.get('turntable') : params.get('spin');
  const turntable = parseBoolParam(turntableRaw, true);

  const defaultPedestal = bgMode !== 'transparent';
  const pedestal = parseBoolParam(params.get('pedestal'), defaultPedestal);

  const particlesRaw = params.has('particles') ? params.get('particles') : params.get('fx');
  const particles = parseBoolParam(particlesRaw, true);

  const rawControls = (params.get('controls') || '1').trim().toLowerCase();
  const controls = VALID_CONTROLS.has(rawControls)
    ? rawControls
    : (rawControls === 'false' || rawControls === 'none' ? '0' : '1');

  const title = parseBoolParam(params.get('title'), true);

  const rawSpeed = Number.parseFloat(params.get('speed') || '1');
  const speed = Number.isFinite(rawSpeed) && rawSpeed > 0
    ? Math.min(3, Math.max(0.1, rawSpeed))
    : 1;

  return {
    model,
    variant,
    bgMode,
    bgHex,
    transparent: bgMode === 'transparent',
    style,
    lighting,
    anim,
    autoplay,
    turntable,
    pedestal,
    particles,
    controls,
    title,
    speed,
  };
}

export function buildWatchUrl({
  origin = 'https://wowcosmos.com',
  modelsPath = '/models/',
  model = 'arthas-menethil',
  variant = 0,
  style = 'classic',
  lighting = 'gold',
} = {}) {
  const url = new URL(modelsPath, origin);
  url.searchParams.set('model', model || 'arthas-menethil');
  if (variant > 0) url.searchParams.set('variant', String(variant));
  if (style && VALID_STYLES.has(style) && style !== 'classic') {
    url.searchParams.set('style', style);
  }
  if (lighting && VALID_LIGHTINGS.has(lighting)) {
    url.searchParams.set('lighting', lighting);
  }
  return url.href;
}

async function resolveEmbedTarget(rawInput, variant = 0) {
  const [showcaseManifest, bossManifest] = await Promise.all([
    loadShowcase3DManifest(),
    loadBoss3DManifest(),
  ]);

  const raw = String(rawInput || 'arthas-menethil').trim();
  const lower = raw.toLowerCase();
  const safeVariant = Math.max(0, Number.parseInt(String(variant || 0), 10) || 0);

  const bossPrefixMatch = /^boss-(\d+)$/.exec(lower);
  if (bossPrefixMatch) {
    const id = Number(bossPrefixMatch[1]);
    const resolved = await resolveBoss3DModel(id, safeVariant);
    if (resolved) {
      const inst = instanceById.get(resolved.instanceId);
      return {
        param: `boss-${id}`,
        variant: resolved.activeModelIndex || 0,
        category: inst?.kind === 'raid' ? 'raid' : 'dungeon',
        resolved,
      };
    }
  }

  if (/^\d+$/.test(lower)) {
    const id = Number(lower);
    const resolved = await resolveBoss3DModel(id, safeVariant);
    if (resolved) {
      const inst = instanceById.get(resolved.instanceId);
      return {
        param: `boss-${id}`,
        variant: resolved.activeModelIndex || 0,
        category: inst?.kind === 'raid' ? 'raid' : 'dungeon',
        resolved,
      };
    }
  }

  const canonicalSlug = showcaseManifest.entries?.[raw]
    ? raw
    : (showcaseManifest.entries?.[lower] ? lower : (showcaseManifest.aliases?.[lower] || lower));
  const resolvedShowcase = await resolveShowcase3DModel(canonicalSlug, safeVariant);
  if (resolvedShowcase) {
    return {
      param: canonicalSlug,
      variant: resolvedShowcase.activeModelIndex || 0,
      category: resolvedShowcase.category || 'hero',
      resolved: resolvedShowcase,
    };
  }

  // Fallback to boss manifest direct key if numeric-like or default to Arthas
  if (bossManifest.entries?.[raw]) {
    const id = Number(raw);
    const resolved = await resolveBoss3DModel(id, safeVariant);
    if (resolved) {
      const inst = instanceById.get(resolved.instanceId);
      return {
        param: `boss-${id}`,
        variant: resolved.activeModelIndex || 0,
        category: inst?.kind === 'raid' ? 'raid' : 'dungeon',
        resolved,
      };
    }
  }

  const fallback = await resolveShowcase3DModel('arthas-menethil', 0);
  return fallback
    ? {
      param: 'arthas-menethil',
      variant: 0,
      category: fallback.category || 'hero',
      resolved: fallback,
    }
    : null;
}

async function initEmbedPlayer(root) {
  const config = parseEmbedParams(window.location.search);
  const d = root.dataset;
  const modelsOrigin = d.modelsOrigin || 'https://wowcosmos.com';
  const modelsPath = d.modelsPath || '/models/';

  const canvasHost = root.querySelector('[data-embed-canvas]');
  const loadingEl = root.querySelector('[data-embed-loading]');
  const loadingTextEl = root.querySelector('[data-embed-loading-text]');
  const errorEl = root.querySelector('[data-embed-error]');
  const errorTextEl = root.querySelector('[data-embed-error-text]');
  const retryBtn = root.querySelector('[data-embed-retry]');

  const titlePill = root.querySelector('[data-embed-title-pill]');
  const catEl = root.querySelector('[data-embed-cat]');
  const nameEl = root.querySelector('[data-embed-name]');
  const brandLink = root.querySelector('[data-embed-brand]');

  const fullBar = root.querySelector('[data-embed-controls="full"]');
  const minBar = root.querySelector('[data-embed-controls="minimal"]');
  const playBtns = [...root.querySelectorAll('[data-embed-play], [data-embed-min-play]')];
  const animWrap = root.querySelector('[data-embed-anim-wrap]');
  const animSelect = root.querySelector('[data-embed-anim]');
  const styleButtons = [...root.querySelectorAll('[data-embed-style]')];
  const lightingButtons = [...root.querySelectorAll('[data-embed-lighting]')];
  const spinBtns = [...root.querySelectorAll('[data-embed-spin], [data-embed-min-spin]')];
  const fxBtn = root.querySelector('[data-embed-fx]');
  const resetBtns = [...root.querySelectorAll('[data-embed-reset], [data-embed-min-reset]')];
  const fsBtn = root.querySelector('[data-embed-fs]');

  const state = {
    model: config.model,
    variant: config.variant,
    name: 'Arthas Menethil (The Lich King)',
    style: config.style,
    lighting: config.lighting,
    anim: config.anim,
    autoplay: config.autoplay,
    paused: !config.autoplay,
    turntable: config.turntable,
    pedestal: config.pedestal,
    particles: config.particles,
    speed: config.speed,
    stage: null,
    loadSeq: 0,
  };

  // Apply background, title visibility, and controls mode immediately before WebGL loads
  root.dataset.bg = config.bgMode;
  root.dataset.lighting = config.lighting;
  root.dataset.controls = config.controls;
  root.dataset.title = config.title ? '1' : '0';
  document.documentElement.dataset.bg = config.bgMode;
  document.body.dataset.bg = config.bgMode;
  if (config.bgMode === 'custom' && config.bgHex) {
    root.style.background = config.bgHex;
    document.documentElement.style.background = config.bgHex;
    document.body.style.background = config.bgHex;
  }
  if (titlePill) titlePill.hidden = !config.title;
  if (fullBar) fullBar.hidden = config.controls !== '1';
  if (minBar) minBar.hidden = config.controls !== 'minimal';

  function categoryLabel(cat) {
    if (cat === 'hero') return d.labelHero || 'Hero';
    if (cat === 'starship') return d.labelStarship || 'Starship';
    if (cat === 'monument') return d.labelMonument || 'Monument';
    if (cat === 'raid') return d.labelRaid || 'Raid Boss';
    return d.labelDungeon || 'Dungeon Boss';
  }

  function updateBrandBadge() {
    if (!brandLink) return;
    brandLink.href = buildWatchUrl({
      origin: modelsOrigin,
      modelsPath,
      model: state.model,
      variant: state.variant,
      style: state.style,
      lighting: state.lighting,
    });
  }

  function syncUi(stageState) {
    if (!stageState) return;
    const hasClips = Array.isArray(stageState.clips) && stageState.clips.length > 0;
    if (animWrap) animWrap.hidden = !hasClips;
    for (const btn of playBtns) {
      btn.hidden = !hasClips;
    }

    if (hasClips && animSelect) {
      const existing = [...animSelect.options].map(o => o.value).join('|');
      const incoming = stageState.clips.map(c => c.name).join('|');
      if (existing !== incoming) {
        animSelect.replaceChildren(
          ...stageState.clips.map(clip => {
            const opt = document.createElement('option');
            opt.value = clip.name;
            opt.textContent = clip.name;
            return opt;
          }),
        );
      }
      if (stageState.activeClip && animSelect.value !== stageState.activeClip) {
        animSelect.value = stageState.activeClip;
      }
    }

    state.paused = Boolean(stageState.paused);
    for (const btn of playBtns) {
      btn.innerHTML = state.paused ? PLAY_ICON : PAUSE_ICON;
      btn.setAttribute('aria-label', state.paused ? (d.labelPlay || 'Play animation') : (d.labelPause || 'Pause animation'));
    }

    state.style = stageState.styleMode || state.style;
    for (const btn of styleButtons) {
      btn.setAttribute('aria-pressed', btn.dataset.embedStyle === state.style ? 'true' : 'false');
    }

    state.lighting = stageState.lighting || state.lighting;
    root.dataset.lighting = state.lighting;
    for (const btn of lightingButtons) {
      btn.setAttribute('aria-pressed', btn.dataset.embedLighting === state.lighting ? 'true' : 'false');
    }

    state.turntable = Boolean(stageState.turntable);
    for (const btn of spinBtns) {
      btn.setAttribute('aria-pressed', state.turntable ? 'true' : 'false');
    }

    state.particles = Boolean(stageState.particlesEnabled);
    fxBtn?.setAttribute('aria-pressed', state.particles ? 'true' : 'false');

    updateBrandBadge();
  }

  async function ensureStage() {
    if (state.stage) return state.stage;
    state.stage = await createBoss3DStage(canvasHost, {
      turntable: state.turntable,
      lighting: state.lighting,
      styleMode: state.style,
      transparent: config.transparent,
      pedestal: state.pedestal,
      particles: state.particles,
      onStateChange: syncUi,
    });
    return state.stage;
  }

  function postReady(animations) {
    try {
      window.parent?.postMessage({
        type: 'wowcosmos-3d:ready',
        model: state.model,
        variant: state.variant,
        name: state.name,
        animations: Array.isArray(animations) ? animations : [],
      }, '*');
    } catch {}
  }

  async function loadEmbedModel(modelInput, opts = {}) {
    const seq = ++state.loadSeq;
    const requestedVariant = opts.variant != null ? opts.variant : state.variant;
    const requestedAnim = opts.anim != null ? opts.anim : state.anim;
    const requestedAutoplay = opts.autoplay != null ? Boolean(opts.autoplay) : state.autoplay;
    if (opts.style && VALID_STYLES.has(opts.style)) state.style = opts.style;
    if (opts.lighting && VALID_LIGHTINGS.has(opts.lighting)) state.lighting = opts.lighting;

    if (errorEl) errorEl.hidden = true;
    if (loadingEl) {
      loadingEl.hidden = false;
      if (loadingTextEl) loadingTextEl.textContent = d.labelLoading || 'Loading 3D model...';
    }

    try {
      const [stage, target] = await Promise.all([
        ensureStage(),
        resolveEmbedTarget(modelInput, requestedVariant),
      ]);
      if (seq !== state.loadSeq) return;
      if (!target?.resolved) throw new Error('Model unavailable');

      state.model = target.param;
      state.variant = target.variant;
      state.name = target.resolved.name || target.param;
      if (catEl) catEl.textContent = categoryLabel(target.category);
      if (nameEl) nameEl.textContent = state.name;
      updateBrandBadge();

      const loaded = await stage.loadModel(target.resolved, {
        lighting: state.lighting,
        triggerSplash: false,
      });
      if (seq !== state.loadSeq) return;

      stage.applyStyleMode(state.style);
      stage.applyLighting(state.lighting);
      stage.setPedestalVisible(state.pedestal);
      stage.setParticlesEnabled(state.particles);
      stage.setTurntable(state.turntable);
      stage.setSpeed(state.speed);

      const clips = loaded?.clips || [];
      if (clips.length) {
        const match = clips.find(c => c.toLowerCase() === requestedAnim.toLowerCase())
          || clips.find(c => c.toLowerCase().includes(requestedAnim.toLowerCase()));
        if (match) {
          stage.playClip(match, {
            fade: 0,
            freezeAt: requestedAutoplay ? null : 0,
          });
        } else if (!requestedAutoplay) {
          stage.setPaused(true);
        }
      }

      if (loadingEl) loadingEl.hidden = true;
      postReady(clips);
    } catch (err) {
      if (seq !== state.loadSeq) return;
      if (loadingEl) loadingEl.hidden = true;
      if (errorEl) errorEl.hidden = false;
      if (errorTextEl) errorTextEl.textContent = d.labelError || err?.message || 'Could not load this 3D model.';
    }
  }

  // Wire controls
  for (const btn of playBtns) {
    btn.addEventListener('click', () => state.stage?.setPaused(!state.paused));
  }
  animSelect?.addEventListener('change', () => {
    if (animSelect.value) {
      state.anim = animSelect.value;
      state.stage?.playClip(animSelect.value, { fade: 0.2 });
    }
  });
  for (const btn of styleButtons) {
    btn.addEventListener('click', () => state.stage?.applyStyleMode(btn.dataset.embedStyle));
  }
  for (const btn of lightingButtons) {
    btn.addEventListener('click', () => state.stage?.applyLighting(btn.dataset.embedLighting));
  }
  for (const btn of spinBtns) {
    btn.addEventListener('click', () => state.stage?.setTurntable(!state.turntable));
  }
  fxBtn?.addEventListener('click', () => state.stage?.setParticlesEnabled(!state.particles));
  for (const btn of resetBtns) {
    btn.addEventListener('click', () => state.stage?.resetCamera());
  }
  retryBtn?.addEventListener('click', () => loadEmbedModel(state.model, { variant: state.variant }));
  canvasHost?.addEventListener('dblclick', () => state.stage?.resetCamera());

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (root.requestFullscreen) {
        await root.requestFullscreen();
      }
    } catch {}
  }

  fsBtn?.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => {
    const isFs = Boolean(document.fullscreenElement);
    fsBtn?.setAttribute('aria-pressed', isFs ? 'true' : 'false');
    fsBtn?.setAttribute('aria-label', isFs ? (d.labelExitFs || 'Exit full screen') : (d.labelEnterFs || 'Enter full screen'));
    requestAnimationFrame(() => state.stage?.resize());
  });

  // Keyboard shortcuts when embed iframe has focus
  document.addEventListener('keydown', (event) => {
    const tag = event.target?.tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === ' ') {
      event.preventDefault();
      state.stage?.setPaused(!state.paused);
    } else if (event.key === 'r' || event.key === 'R') {
      state.stage?.resetCamera();
    } else if (event.key === 'f' || event.key === 'F') {
      toggleFullscreen();
    }
  });

  // Lightweight postMessage Control API
  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || typeof msg !== 'object' || msg.type !== 'wowcosmos-3d') return;
    const { action, value } = msg;
    switch (action) {
      case 'playClip':
        if (typeof value === 'string' && value.trim()) {
          state.anim = value.trim();
          state.stage?.playClip(state.anim, { fade: 0.2 });
        }
        break;
      case 'setPaused':
        state.stage?.setPaused(Boolean(value));
        break;
      case 'setStyleMode':
        if (VALID_STYLES.has(String(value || '').toLowerCase())) {
          state.stage?.applyStyleMode(String(value).toLowerCase());
        }
        break;
      case 'setLighting':
        if (VALID_LIGHTINGS.has(String(value || '').toLowerCase())) {
          state.stage?.applyLighting(String(value).toLowerCase());
        }
        break;
      case 'setTurntable':
        state.stage?.setTurntable(Boolean(value));
        break;
      case 'setPedestalVisible':
        state.pedestal = Boolean(value);
        state.stage?.setPedestalVisible(state.pedestal);
        break;
      case 'setParticlesEnabled':
        state.stage?.setParticlesEnabled(Boolean(value));
        break;
      case 'setSpeed': {
        const rate = Number(value);
        if (Number.isFinite(rate) && rate > 0) {
          state.speed = Math.min(3, Math.max(0.1, rate));
          state.stage?.setSpeed(state.speed);
        }
        break;
      }
      case 'resetCamera':
        state.stage?.resetCamera();
        break;
      case 'loadModel':
        if (typeof value === 'string' && value.trim()) {
          loadEmbedModel(value.trim(), { variant: 0 });
        } else if (value && typeof value === 'object' && value.model) {
          loadEmbedModel(value.model, {
            variant: value.variant != null ? value.variant : 0,
            anim: value.anim,
            lighting: value.lighting,
            style: value.style,
            autoplay: value.autoplay,
          });
        }
        break;
      default:
        break;
    }
  });

  updateBrandBadge();
  await loadEmbedModel(config.model, {
    variant: config.variant,
    anim: config.anim,
    autoplay: config.autoplay,
  });
}

if (typeof document !== 'undefined') {
  const stage = document.querySelector('[data-embed-stage]');
  if (stage) {
    initEmbedPlayer(stage);
  }
}
