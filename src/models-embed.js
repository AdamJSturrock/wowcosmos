import {
  createBoss3DStage,
  createChamberBackdropLayer,
  loadBoss3DManifest,
  loadChamberBackdrops,
  loadShowcase3DManifest,
  resolveBoss3DModel,
  resolveShowcase3DModel,
} from './boss-viewer-3d.js';
import { instanceById } from './instances-data.js';
import { SIMPLE_FINISH_BY_ID, THEMED_PLINTH_BY_ID } from './plinths-manifest.js';

const VALID_STYLES = new Set(['classic', 'comic', 'wireframe']);
const VALID_LIGHTINGS = new Set(['neutral', 'gold', 'celestial', 'frost', 'fel', 'ember', 'void']);
const VALID_CONTROLS = new Set(['1', '0', 'minimal']);
export const VALID_CAMERA_PRESETS = ['full', 'hero', 'portrait', 'closeup', 'distant', 'low', 'side', 'back'];
const VALID_CAMERAS = new Set(VALID_CAMERA_PRESETS);
const SPECIAL_BG_MODES = new Set(['auto', 'studio', 'transparent', 'obsidian', 'slate', 'parchment']);
const CHAMBER_ID_RE = /^[a-z0-9][a-z0-9-]{1,48}$/;

export const SUPPORTED_POSTMESSAGE_ACTIONS = [
  'playClip',
  'setAnimation',
  'setPaused',
  'play',
  'pause',
  'setStyleMode',
  'setStyle',
  'setLighting',
  'setBackdrop',
  'bg',
  'setCamera',
  'camera',
  'setCameraView',
  'getCamera',
  'setTurntable',
  'setPedestalVisible',
  'setPedestal',
  'setPlinth',
  'setParticlesEnabled',
  'setParticles',
  'setSpeed',
  'resetCamera',
  'loadModel',
  'setModel',
];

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

export function parseBackdropParam(rawValue) {
  const rawBg = String(rawValue || 'obsidian').trim().toLowerCase();
  if (!rawBg || rawBg === 'obsidian') {
    return { bg: 'obsidian', bgMode: 'obsidian', bgChamberId: 'obsidian', bgHex: null, transparent: false };
  }
  if (rawBg === 'auto') {
    return { bg: 'auto', bgMode: 'auto', bgChamberId: null, bgHex: null, transparent: false };
  }
  if (SPECIAL_BG_MODES.has(rawBg)) {
    return {
      bg: rawBg,
      bgMode: rawBg,
      bgChamberId: (rawBg === 'obsidian' || rawBg === 'slate' || rawBg === 'parchment' || rawBg === 'transparent')
        ? rawBg
        : null,
      bgHex: null,
      transparent: rawBg === 'transparent',
    };
  }
  const hex = normalizeHexColor(rawBg);
  if (hex) {
    return { bg: hex, bgMode: 'custom', bgChamberId: null, bgHex: hex, transparent: false };
  }
  if (CHAMBER_ID_RE.test(rawBg)) {
    return { bg: rawBg, bgMode: 'chamber', bgChamberId: rawBg, bgHex: null, transparent: false };
  }
  return { bg: 'obsidian', bgMode: 'obsidian', bgChamberId: 'obsidian', bgHex: null, transparent: false };
}

function parseOptionalClampedFloat(raw, min, max, decimals = 2) {
  if (raw == null || raw === '') return null;
  const num = Number.parseFloat(String(raw).trim());
  if (!Number.isFinite(num)) return null;
  const clamped = Math.max(min, Math.min(max, num));
  const factor = Math.pow(10, decimals);
  return Math.round(clamped * factor) / factor;
}

export function normalizeCameraViewPayload(source = {}) {
  if (!source || typeof source !== 'object') return null;
  const yaw = parseOptionalClampedFloat(source.yaw, -180, 180, 1);
  const pitch = parseOptionalClampedFloat(source.pitch, -75, 75, 1);
  const zoom = parseOptionalClampedFloat(source.zoom, 0.2, 3.0, 2);
  const panX = parseOptionalClampedFloat(source.panX, -1.5, 1.5, 2);
  const panY = parseOptionalClampedFloat(source.panY, -1.5, 1.5, 2);
  if (yaw == null && pitch == null && zoom == null && panX == null && panY == null) {
    return null;
  }
  return { yaw, pitch, zoom, panX, panY };
}

export function parsePlinthParam(rawValue, fallbackPedestal = true) {
  const raw = String(rawValue || '').trim().toLowerCase();
  if (!raw) {
    return fallbackPedestal
      ? { mode: 'themed', explicit: false, simpleFinish: 'lighting', theme: 'auto' }
      : { mode: 'none', explicit: true, simpleFinish: 'lighting', theme: 'auto' };
  }
  if (raw === 'none' || raw === 'off' || raw === '0' || raw === 'false') {
    return { mode: 'none', explicit: true, simpleFinish: 'lighting', theme: 'auto' };
  }
  if (raw === 'simple' || raw.startsWith('simple:')) {
    const fin = raw.includes(':') ? raw.split(':')[1] : 'lighting';
    return {
      mode: 'simple',
      explicit: true,
      simpleFinish: SIMPLE_FINISH_BY_ID.has(fin) ? fin : 'lighting',
      theme: 'auto',
    };
  }
  if (raw === 'auto' || raw === 'themed' || raw === '1' || raw === 'true') {
    return { mode: 'themed', explicit: raw === 'themed', simpleFinish: 'lighting', theme: 'auto' };
  }
  if (THEMED_PLINTH_BY_ID.has(raw)) {
    return { mode: 'themed', explicit: true, simpleFinish: 'lighting', theme: raw };
  }
  return { mode: 'themed', explicit: false, simpleFinish: 'lighting', theme: 'auto' };
}

export function parseEmbedParams(search = '') {
  const params = search instanceof URLSearchParams ? search : new URLSearchParams(search);
  const rawModel = (params.get('model') || params.get('boss') || 'arthas-menethil').trim();
  const model = rawModel || 'arthas-menethil';
  const variant = Math.max(0, Number.parseInt(params.get('variant') || '0', 10) || 0);
  const tint = Math.max(0, Number.parseInt(params.get('tint') || '0', 10) || 0);
  const rawWield = (params.get('wield') || '').trim().toLowerCase();
  const wield = ['dual', 'single', 'main', 'offhand', 'form'].includes(rawWield) ? rawWield : null;

  const bgInfo = parseBackdropParam(params.get('bg') || 'obsidian');

  const rawStyle = (params.get('style') || 'classic').trim().toLowerCase();
  const style = VALID_STYLES.has(rawStyle) ? rawStyle : 'classic';

  const lightingExplicit = params.has('lighting');
  const rawLighting = (params.get('lighting') || 'gold').trim().toLowerCase();
  const normLighting = rawLighting === 'off' || rawLighting === 'none' ? 'neutral' : rawLighting;
  const lighting = VALID_LIGHTINGS.has(normLighting) ? normLighting : 'gold';

  const rawCamera = (params.get('camera') || 'full').trim().toLowerCase();
  const camera = VALID_CAMERAS.has(rawCamera) ? rawCamera : 'full';

  const yaw = parseOptionalClampedFloat(params.get('yaw'), -180, 180, 1);
  const pitch = parseOptionalClampedFloat(params.get('pitch'), -75, 75, 1);
  const zoom = parseOptionalClampedFloat(params.get('zoom'), 0.2, 3.0, 2);
  const panX = parseOptionalClampedFloat(params.get('panX') ?? params.get('panx'), -1.5, 1.5, 2);
  const panY = parseOptionalClampedFloat(params.get('panY') ?? params.get('pany'), -1.5, 1.5, 2);
  const hasCustomCamera = yaw != null || pitch != null || zoom != null || panX != null || panY != null;

  const anim = (params.get('anim') || 'Ready').trim() || 'Ready';
  const autoplay = parseBoolParam(params.get('autoplay'), true);

  const turntableRaw = params.has('turntable') ? params.get('turntable') : params.get('spin');
  const turntable = parseBoolParam(turntableRaw, true);

  const defaultPedestal = bgInfo.bgMode !== 'transparent';
  const legacyPedestal = parseBoolParam(params.get('pedestal'), defaultPedestal);
  const plinth = parsePlinthParam(params.get('plinth'), legacyPedestal);
  const pedestal = plinth.mode !== 'none';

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
    tint,
    wield,
    bg: bgInfo.bg,
    bgMode: bgInfo.bgMode,
    bgChamberId: bgInfo.bgChamberId,
    bgHex: bgInfo.bgHex,
    transparent: bgInfo.transparent,
    style,
    lighting,
    lightingExplicit,
    camera,
    yaw,
    pitch,
    zoom,
    panX,
    panY,
    hasCustomCamera,
    anim,
    autoplay,
    turntable,
    pedestal,
    plinth,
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
  tint = 0,
  wield = null,
  style = 'classic',
  lighting = 'gold',
  bg = '',
  camera = '',
  yaw = null,
  pitch = null,
  zoom = null,
  panX = null,
  panY = null,
} = {}) {
  const url = new URL(modelsPath, origin);
  url.searchParams.set('model', model || 'arthas-menethil');
  if (variant > 0) url.searchParams.set('variant', String(variant));
  if (tint > 0) url.searchParams.set('tint', String(tint));
  if (wield) url.searchParams.set('wield', wield);
  if (bg && bg !== 'obsidian' && bg !== 'studio') {
    url.searchParams.set('bg', bg);
  }
  if (style && VALID_STYLES.has(style) && style !== 'classic') {
    url.searchParams.set('style', style);
  }
  if (lighting && VALID_LIGHTINGS.has(lighting)) {
    url.searchParams.set('lighting', lighting);
  }
  const custom = normalizeCameraViewPayload({ yaw, pitch, zoom, panX, panY });
  if (custom) {
    if (custom.yaw != null) url.searchParams.set('yaw', String(custom.yaw));
    if (custom.pitch != null) url.searchParams.set('pitch', String(custom.pitch));
    if (custom.zoom != null) url.searchParams.set('zoom', String(custom.zoom));
    if (custom.panX != null) url.searchParams.set('panX', String(custom.panX));
    if (custom.panY != null) url.searchParams.set('panY', String(custom.panY));
  } else if (camera && VALID_CAMERAS.has(camera) && camera !== 'full') {
    url.searchParams.set('camera', camera);
  }
  return url.href;
}

async function resolveEmbedTarget(rawInput, variant = 0, { tint = 0, wield = null } = {}) {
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
  const safeTint = Math.max(0, Number.parseInt(String(tint || 0), 10) || 0);
  const resolvedShowcase = await resolveShowcase3DModel(canonicalSlug, safeVariant, {
    tintIndex: safeTint,
    wieldMode: wield,
  });
  if (resolvedShowcase) {
    return {
      param: canonicalSlug,
      variant: resolvedShowcase.activeModelIndex || 0,
      category: resolvedShowcase.category || 'hero',
      resolved: resolvedShowcase,
    };
  }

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

  return null;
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
  const mobileBar = root.querySelector('[data-embed-mobile-bar]');
  const controlsToggleBtn = root.querySelector('[data-embed-controls-toggle]');
  const controlsCloseBtn = root.querySelector('[data-embed-controls-close]');
  const playBtns = [...root.querySelectorAll('[data-embed-play], [data-embed-min-play], [data-embed-mobile-play]')];
  const animWrap = root.querySelector('[data-embed-anim-wrap]');
  const animSelect = root.querySelector('[data-embed-anim]');
  const styleButtons = [...root.querySelectorAll('[data-embed-style]')];
  const lightingButtons = [...root.querySelectorAll('[data-embed-lighting]')];
  const spinBtns = [...root.querySelectorAll('[data-embed-spin], [data-embed-min-spin]')];
  const plinthBtn = root.querySelector('[data-embed-plinth]');
  const fxBtn = root.querySelector('[data-embed-fx]');
  const resetBtns = [...root.querySelectorAll('[data-embed-reset], [data-embed-min-reset]')];
  const fsBtn = root.querySelector('[data-embed-fs]');

  const backdropLayer = createChamberBackdropLayer(root, { className: 'embed-chamber-backdrop' });
  const chamberApiPromise = loadChamberBackdrops();

  const state = {
    model: config.model,
    variant: config.variant,
    tint: config.tint,
    wield: config.wield,
    name: 'Arthas Menethil (The Lich King)',
    resolvedEntry: null,
    bg: config.bg,
    bgMode: config.bgMode,
    bgChamberId: config.bgChamberId,
    bgHex: config.bgHex,
    transparent: config.transparent,
    style: config.style,
    lighting: config.lighting,
    lightingExplicit: config.lightingExplicit,
    camera: config.camera,
    yaw: config.yaw,
    pitch: config.pitch,
    zoom: config.zoom,
    panX: config.panX,
    panY: config.panY,
    hasCustomCamera: config.hasCustomCamera,
    anim: config.anim,
    autoplay: config.autoplay,
    paused: !config.autoplay,
    turntable: config.turntable,
    pedestal: config.pedestal,
    plinth: config.plinth,
    particles: config.particles,
    speed: config.speed,
    stage: null,
    loadSeq: 0,
  };

  function applyBackgroundVisuals(chamberApi) {
    root.dataset.bg = state.bgMode;
    root.dataset.lighting = state.lighting;
    document.documentElement.dataset.bg = state.bgMode;
    document.body.dataset.bg = state.bgMode;

    if (state.bgMode === 'custom' && state.bgHex) {
      root.style.background = state.bgHex;
      document.documentElement.style.background = state.bgHex;
      document.body.style.background = state.bgHex;
      backdropLayer.clear();
      state.stage?.setTransparent(false);
      state.stage?.setBackdropTheme?.(null);
      return;
    }

    root.style.background = '';
    document.documentElement.style.background = '';
    document.body.style.background = '';

    if (state.bgMode === 'transparent') {
      backdropLayer.clear();
      state.stage?.setTransparent(true);
      state.stage?.setBackdropTheme?.(null);
      return;
    }

    state.stage?.setTransparent(false);

    if (state.bgMode === 'studio') {
      backdropLayer.clear();
      state.stage?.setBackdropTheme?.(null);
      return;
    }

    if (!chamberApi) return;

    let backdrop = null;
    if (state.bgMode === 'auto') {
      backdrop = chamberApi.resolveChamberBackdrop(state.resolvedEntry || { slug: state.model });
    } else {
      const lookupId = state.bgChamberId || state.bg;
      backdrop = chamberApi.getChamberBackdropById(lookupId)
        || (lookupId === 'void' ? chamberApi.getChamberBackdropById('nyalotha') : null)
        || chamberApi.resolveChamberBackdrop(state.resolvedEntry || { slug: state.model });
    }

    if (backdrop) {
      backdropLayer.apply(backdrop);
      state.stage?.setBackdropTheme?.(backdrop);
    } else {
      backdropLayer.clear();
      state.stage?.setBackdropTheme?.(null);
    }
  }

  async function setBackdrop(rawValue) {
    const parsed = parseBackdropParam(rawValue);
    state.bg = parsed.bg;
    state.bgMode = parsed.bgMode;
    state.bgChamberId = parsed.bgChamberId;
    state.bgHex = parsed.bgHex;
    state.transparent = parsed.transparent;
    const chamberApi = await chamberApiPromise;
    applyBackgroundVisuals(chamberApi);
    updateBrandBadge();
  }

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
  if (mobileBar) mobileBar.hidden = config.controls !== '1';
  if (minBar) minBar.hidden = config.controls !== 'minimal';
  root.dataset.embedMobileControls = 'closed';

  function categoryLabel(cat) {
    if (cat === 'hero') return d.labelHero || 'Hero';
    if (cat === 'weapon') return d.labelWeapon || 'Weapon';
    if (cat === 'artifact') return d.labelArtifact || 'Legion Artifact';
    if (cat === 'mount') return d.labelMount || 'Mount';
    if (cat === 'pet') return d.labelPet || 'Battle Pet';
    if (cat === 'world-boss') return d.labelWorldBoss || 'World Boss';
    if (cat === 'rare') return d.labelRare || 'Rare Mob';
    if (cat === 'starship') return d.labelStarship || 'Vehicle';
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
      tint: state.tint,
      wield: state.wield,
      style: state.style,
      lighting: state.lighting,
      bg: state.bg,
      camera: state.camera,
      yaw: state.hasCustomCamera ? state.yaw : null,
      pitch: state.hasCustomCamera ? state.pitch : null,
      zoom: state.hasCustomCamera ? state.zoom : null,
      panX: state.hasCustomCamera ? state.panX : null,
      panY: state.hasCustomCamera ? state.panY : null,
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
    const pausedKey = state.paused ? '1' : '0';
    for (const btn of playBtns) {
      if (btn.dataset.pausedState !== pausedKey) {
        btn.dataset.pausedState = pausedKey;
        btn.innerHTML = state.paused ? PLAY_ICON : PAUSE_ICON;
        btn.setAttribute('aria-label', state.paused ? (d.labelPlay || 'Play animation') : (d.labelPause || 'Pause animation'));
      }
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

    if (plinthBtn && stageState.plinthEffectiveMode) {
      const m = stageState.plinthEffectiveMode;
      plinthBtn.setAttribute('aria-pressed', m !== 'none' ? 'true' : 'false');
      plinthBtn.textContent = m === 'none' ? 'Plinth: Off' : (m === 'simple' ? 'Plinth: Simple' : 'Plinth: Themed');
    }

    updateBrandBadge();
  }

  function postCameraView(view) {
    if (!view || typeof view !== 'object') return;
    try {
      window.parent?.postMessage({
        type: 'wowcosmos-3d:camera',
        yaw: view.yaw,
        pitch: view.pitch,
        zoom: view.zoom,
        panX: view.panX,
        panY: view.panY,
      }, '*');
    } catch {}
  }

  async function ensureStage() {
    if (state.stage) return state.stage;
    state.stagePromise ??= createBoss3DStage(canvasHost, {
      turntable: state.turntable,
      lighting: state.lighting,
      styleMode: state.style,
      transparent: state.transparent,
      pedestal: state.pedestal,
      particles: state.particles,
      onStateChange: syncUi,
      onCameraChange: postCameraView,
    }).then(stage => {
      state.stage = stage;
      return stage;
    }).catch(error => {
      state.stagePromise = null;
      throw error;
    });
    return state.stagePromise;
  }

  function postReady(animations) {
    const camView = state.stage?.getCameraView?.() || null;
    try {
      window.parent?.postMessage({
        type: 'wowcosmos-3d:ready',
        model: state.model,
        variant: state.variant,
        name: state.name,
        bg: state.bg,
        camera: state.camera,
        cameraView: camView,
        animations: Array.isArray(animations) ? animations : [],
      }, '*');
    } catch {}
    if (camView) postCameraView(camView);
  }

  async function loadEmbedModel(modelInput, opts = {}) {
    const seq = ++state.loadSeq;
    state.lastRequest = { modelInput, opts };
    const requestedVariant = opts.variant ?? 0;
    const requestedTint = opts.tint ?? 0;
    const requestedWield = opts.wield ?? null;
    const requestedAnim = String(opts.anim || state.anim);
    const requestedAutoplay = opts.autoplay != null ? Boolean(opts.autoplay) : state.autoplay;
    if (opts.style && VALID_STYLES.has(opts.style)) state.style = opts.style;
    if (opts.lighting && VALID_LIGHTINGS.has(opts.lighting)) {
      state.lighting = opts.lighting;
      state.lightingExplicit = true;
    }
    const requestedLighting = state.lightingExplicit ? state.lighting : undefined;
    const requestedStyle = state.style;
    if (opts.camera && VALID_CAMERAS.has(opts.camera)) {
      state.camera = opts.camera;
      state.hasCustomCamera = false;
    }
    const optsCustomCam = normalizeCameraViewPayload(opts);
    if (optsCustomCam) {
      state.yaw = optsCustomCam.yaw;
      state.pitch = optsCustomCam.pitch;
      state.zoom = optsCustomCam.zoom;
      state.panX = optsCustomCam.panX;
      state.panY = optsCustomCam.panY;
      state.hasCustomCamera = true;
    }
    if (opts.bg != null) {
      const parsed = parseBackdropParam(opts.bg);
      state.bg = parsed.bg;
      state.bgMode = parsed.bgMode;
      state.bgChamberId = parsed.bgChamberId;
      state.bgHex = parsed.bgHex;
      state.transparent = parsed.transparent;
    }

    if (errorEl) errorEl.hidden = true;
    if (titlePill) titlePill.hidden = true;
    if (loadingEl) {
      loadingEl.hidden = false;
      if (loadingTextEl) loadingTextEl.textContent = d.labelLoading || 'Loading 3D model...';
    }

    try {
      const [stage, target, chamberApi] = await Promise.all([
        ensureStage(),
        resolveEmbedTarget(modelInput, requestedVariant, { tint: requestedTint, wield: requestedWield }),
        chamberApiPromise,
      ]);
      if (seq !== state.loadSeq) return;
      if (!target?.resolved) throw new Error('Model unavailable');

      state.model = target.param;
      state.variant = target.variant;
      state.tint = target.resolved.activeTintIndex ?? 0;
      state.wield = requestedWield ? target.resolved.activeWieldMode : null;
      state.anim = requestedAnim;
      state.autoplay = requestedAutoplay;
      state.name = target.resolved.name || target.param;
      state.resolvedEntry = target.resolved;
      if (catEl) catEl.textContent = categoryLabel(target.category);
      if (nameEl) nameEl.textContent = state.name;
      applyBackgroundVisuals(chamberApi);
      updateBrandBadge();

      const loaded = await stage.loadModel(target.resolved, {
        lighting: requestedLighting,
        triggerSplash: false,
      });
      if (seq !== state.loadSeq) return;

      stage.applyStyleMode(requestedStyle);
      if (requestedLighting) {
        stage.applyLighting(requestedLighting);
      } else if (target.resolved?.lighting) {
        state.lighting = target.resolved.lighting;
      }
      applyBackgroundVisuals(chamberApi);
      if (state.plinth?.explicit) {
        stage.setPlinth({
          mode: state.plinth.mode,
          simpleFinish: state.plinth.simpleFinish,
          theme: state.plinth.theme,
        });
      } else {
        stage.setPedestalVisible(state.pedestal);
      }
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
          if (typeof stage.scrubTo === 'function') {
            stage.scrubTo(0);
          } else {
            stage.setPaused(true);
          }
        }
      }

      if (state.hasCustomCamera) {
        stage.setCameraView({
          yaw: state.yaw,
          pitch: state.pitch,
          zoom: state.zoom,
          panX: state.panX,
          panY: state.panY,
        }, { animate: false });
      } else if (state.camera && state.camera !== 'full') {
        stage.setCameraPreset(state.camera, { animate: false });
      }

      if (loadingEl) loadingEl.hidden = true;
      if (titlePill) titlePill.hidden = !config.title;
      postReady(clips);
    } catch (err) {
      if (seq !== state.loadSeq) return;
      if (loadingEl) loadingEl.hidden = true;
      if (errorEl) errorEl.hidden = false;
      if (errorTextEl) errorTextEl.textContent = /WebGL unavailable/i.test(err?.message)
        ? d.labelWebglError || '3D viewing needs WebGL. Enable hardware acceleration or try another browser.'
        : d.labelError || 'Could not load this 3D model.';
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
    btn.addEventListener('click', () => state.stage?.applyStyleMode(btn.dataset.embedStyle, { animate: true }));
  }
  for (const btn of lightingButtons) {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.embedLighting;
      if (preset === 'neutral') {
        if (state.lighting === 'neutral') {
          state.stage?.toggleColorLighting?.();
        } else {
          state.stage?.applyLighting('neutral');
        }
      } else if (state.lighting === preset) {
        state.stage?.applyLighting('neutral');
      } else {
        state.stage?.applyLighting(preset);
      }
    });
  }
  for (const btn of spinBtns) {
    btn.addEventListener('click', () => state.stage?.setTurntable(!state.turntable));
  }
  plinthBtn?.addEventListener('click', () => {
    const cur = state.stage?.getPlinthState?.()?.effectiveMode || 'themed';
    const next = cur === 'themed' ? 'simple' : (cur === 'simple' ? 'none' : 'themed');
    state.plinth = { ...state.plinth, mode: next, explicit: true };
    state.pedestal = next !== 'none';
    state.stage?.setPlinth({ mode: next });
  });
  fxBtn?.addEventListener('click', () => state.stage?.setParticlesEnabled(!state.particles));
  function resetCamera() {
    state.camera = 'full';
    state.hasCustomCamera = false;
    state.stage?.resetCamera({ animate: true });
    updateBrandBadge();
  }
  for (const btn of resetBtns) btn.addEventListener('click', resetCamera);
  const mobileControlsMq = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(max-width: 600px)')
    : null;

  function isMobileControlsOpen() {
    return root.dataset.embedMobileControls === 'open';
  }

  function setMobileControlsOpen(open, { restoreFocus = false } = {}) {
    const next = Boolean(open) && config.controls === '1';
    root.dataset.embedMobileControls = next ? 'open' : 'closed';
    controlsToggleBtn?.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (next) {
      controlsCloseBtn?.focus?.({ preventScroll: true });
    } else if (restoreFocus) {
      controlsToggleBtn?.focus?.({ preventScroll: true });
    }
  }

  controlsToggleBtn?.addEventListener('click', () => {
    setMobileControlsOpen(!isMobileControlsOpen());
  });
  controlsCloseBtn?.addEventListener('click', () => {
    setMobileControlsOpen(false, { restoreFocus: true });
  });
  mobileControlsMq?.addEventListener?.('change', (e) => {
    if (!e.matches && isMobileControlsOpen()) {
      setMobileControlsOpen(false);
    }
  });

  retryBtn?.addEventListener('click', () => {
    const request = state.lastRequest;
    if (request) loadEmbedModel(request.modelInput, request.opts);
  });
  canvasHost?.addEventListener('pointerdown', () => {
    if (isMobileControlsOpen()) {
      setMobileControlsOpen(false, { restoreFocus: false });
    }
  });
  canvasHost?.addEventListener('dblclick', resetCamera);

  const getFullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const canRequestFullscreen = () => {
    if (typeof root.requestFullscreen === 'function' && document.fullscreenEnabled !== false) return true;
    if (typeof root.webkitRequestFullscreen === 'function' && document.webkitFullscreenEnabled !== false) return true;
    return false;
  };
  if (!canRequestFullscreen() && fsBtn) {
    fsBtn.hidden = true;
    fsBtn.disabled = true;
  }

  async function toggleFullscreen() {
    if (!canRequestFullscreen()) return;
    try {
      if (getFullscreenElement()) {
        if (typeof document.exitFullscreen === 'function') {
          await document.exitFullscreen();
        } else if (typeof document.webkitExitFullscreen === 'function') {
          await document.webkitExitFullscreen();
        }
      } else if (typeof root.requestFullscreen === 'function') {
        await root.requestFullscreen();
      } else if (typeof root.webkitRequestFullscreen === 'function') {
        await root.webkitRequestFullscreen();
      }
    } catch {}
  }

  const handleFullscreenChange = () => {
    const isFs = Boolean(getFullscreenElement());
    fsBtn?.setAttribute('aria-pressed', isFs ? 'true' : 'false');
    fsBtn?.setAttribute('aria-label', isFs ? (d.labelExitFs || 'Exit full screen') : (d.labelEnterFs || 'Enter full screen'));
    requestAnimationFrame(() => state.stage?.resize());
  };

  fsBtn?.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', handleFullscreenChange);
  document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

  // Keyboard shortcuts when embed iframe has focus
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isMobileControlsOpen()) {
      event.preventDefault();
      setMobileControlsOpen(false, { restoreFocus: true });
      return;
    }
    const tag = event.target?.tagName;
    if (event.defaultPrevented || event.isComposing || event.target?.isContentEditable
      || tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA' || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === ' ') {
      if (event.target?.closest?.('button, a, summary, [role="button"]')) return;
      event.preventDefault();
      state.stage?.setPaused(!state.paused);
    } else if (event.key === 'r' || event.key === 'R') {
      resetCamera();
    } else if (event.key === 'f' || event.key === 'F') {
      toggleFullscreen();
    }
  });

  // Full postMessage Control API
  window.addEventListener('message', (event) => {
    if (event.source !== window.parent) return;
    const msg = event.data;
    if (!msg || typeof msg !== 'object' || msg.type !== 'wowcosmos-3d') return;
    const { action, value } = msg;
    switch (action) {
      case 'playClip':
      case 'setAnimation':
        if (typeof value === 'string' && value.trim()) {
          state.anim = value.trim();
          state.stage?.playClip(state.anim, { fade: 0.2 });
        }
        break;
      case 'setPaused':
        state.stage?.setPaused(Boolean(value));
        break;
      case 'play':
        state.stage?.setPaused(false);
        break;
      case 'pause':
        state.stage?.setPaused(true);
        break;
      case 'setStyleMode':
      case 'setStyle': {
        const nextStyle = String(value || '').toLowerCase();
        if (VALID_STYLES.has(nextStyle)) {
          state.stage?.applyStyleMode(nextStyle);
        }
        break;
      }
      case 'setLighting': {
        const rawLight = String(value || '').trim().toLowerCase();
        const nextLight = rawLight === 'off' || rawLight === 'none' ? 'neutral' : rawLight;
        if (VALID_LIGHTINGS.has(nextLight)) {
          state.stage?.applyLighting(nextLight);
        }
        break;
      }
      case 'setBackdrop':
      case 'bg':
        if (typeof value === 'string' && value.trim()) {
          setBackdrop(value.trim());
        }
        break;
      case 'setCamera':
      case 'camera': {
        const preset = String(value || 'full').toLowerCase();
        if (VALID_CAMERAS.has(preset)) {
          state.camera = preset;
          state.hasCustomCamera = false;
          state.stage?.setCameraPreset(preset, { animate: true });
          updateBrandBadge();
        }
        break;
      }
      case 'setCameraView': {
        const camPayload = normalizeCameraViewPayload(
          value && typeof value === 'object' ? value : msg,
        );
        if (camPayload) {
          state.yaw = camPayload.yaw;
          state.pitch = camPayload.pitch;
          state.zoom = camPayload.zoom;
          state.panX = camPayload.panX;
          state.panY = camPayload.panY;
          state.hasCustomCamera = true;
          state.camera = 'custom';
          state.stage?.setCameraView(camPayload, { animate: Boolean(msg.animate) });
          updateBrandBadge();
        }
        break;
      }
      case 'getCamera': {
        const view = state.stage?.getCameraView?.();
        if (view) postCameraView(view);
        break;
      }
      case 'setTurntable':
        state.stage?.setTurntable(Boolean(value));
        break;
      case 'setPedestalVisible':
      case 'setPedestal':
        state.pedestal = Boolean(value);
        state.stage?.setPedestalVisible(state.pedestal);
        break;
      case 'setPlinth': {
        if (typeof value === 'string') {
          const parsed = parsePlinthParam(value, true);
          state.plinth = parsed;
          state.pedestal = parsed.mode !== 'none';
          state.stage?.setPlinth({
            mode: parsed.mode,
            simpleFinish: parsed.simpleFinish,
            theme: parsed.theme,
          });
        } else if (value && typeof value === 'object') {
          state.stage?.setPlinth(value);
        }
        break;
      }
      case 'setParticlesEnabled':
      case 'setParticles':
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
        resetCamera();
        break;
      case 'loadModel':
      case 'setModel':
        if (typeof value === 'string' && value.trim()) {
          loadEmbedModel(value.trim(), { variant: 0 });
        } else if (value && typeof value === 'object' && value.model) {
          loadEmbedModel(value.model, {
            variant: value.variant != null ? value.variant : 0,
            tint: value.tint,
            wield: value.wield,
            anim: value.anim,
            lighting: value.lighting,
            style: value.style,
            bg: value.bg,
            camera: value.camera,
            yaw: value.yaw,
            pitch: value.pitch,
            zoom: value.zoom,
            panX: value.panX,
            panY: value.panY,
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
    tint: config.tint,
    wield: config.wield,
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
