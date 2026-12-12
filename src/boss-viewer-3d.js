// Lazy-loaded In-Browser 3D Boss Model Viewer (Three.js + GLTFLoader + MeshoptDecoder).
// Supports studio-backdrop inspection, transparent-canvas Borderlands-style boss splash intros,
// live M2 bone-attached particle emitter replay, multi-creature council switching, curated framing,
// frame-accurate pose freezing, skeletal animation scrubbing, lighting presets, AAA Blizzard plinths, and PNG snapshot export.

import { createPlinthController } from './plinth-renderer.js';
import {
  SPLASH_THEMES,
  resolveSplashFraming,
  resolveSplashThemeId,
  defaultLightingForSplashEntry,
} from './splash-themes.js';
import {
  PLINTH_GROUPS,
  PLINTH_MODES,
  SIMPLE_FINISH_BY_ID,
  SIMPLE_PLINTH_FINISHES,
  THEMED_PLINTH_BY_ID,
  THEMED_PLINTHS,
  getThemedPlinth,
  resolveDefaultPlinth,
} from './plinths-manifest.js';

export {
  PLINTH_GROUPS,
  PLINTH_MODES,
  SIMPLE_PLINTH_FINISHES,
  THEMED_PLINTHS,
  getThemedPlinth,
  resolveDefaultPlinth,
};

let enginePromise = null;
let manifestPromise = null;
let showcaseManifestPromise = null;
let remoteManifestPromise = null;
let chamberBackdropsPromise = null;

const DEFAULT_MODEL_BASE_URL = 'https://models.wowcosmos.com';

const FALLBACK_BACKDROP_GROUPS = [
  { id: 'studio', label: 'Studio Modes' },
  { id: 'classic', label: 'Iconic Warcraft Chambers' },
];

const FALLBACK_BACKDROPS = [
  {
    id: 'obsidian',
    label: 'Obsidian Void',
    shortLabel: 'Obsidian',
    group: 'studio',
    expansion: 'studio',
    imageUrl: '',
    cssGradient: 'radial-gradient(circle at 50% 42%, #1d172e 0%, #0d0a17 58%, #07050d 100%)',
    keyColor: '#fffaf0',
    rimColor: '#efc98e',
    ambientColor: '#3a3748',
    pedestalGlow: '#efc98e',
    vignette: 'radial-gradient(ellipse 75% 75% at 50% 45%, transparent 40%, rgba(5, 3, 12, 0.72) 100%)',
    isStudio: true,
    isLight: false,
    isTransparent: false,
  },
  {
    id: 'slate',
    label: 'Stormwind Slate',
    shortLabel: 'Slate',
    group: 'studio',
    expansion: 'studio',
    imageUrl: '',
    cssGradient: 'radial-gradient(circle at 50% 42%, #2b3242 0%, #191e2a 58%, #0f131b 100%)',
    keyColor: '#f5f8ff',
    rimColor: '#93c5fd',
    ambientColor: '#3c4558',
    pedestalGlow: '#93c5fd',
    vignette: 'radial-gradient(ellipse 75% 75% at 50% 45%, transparent 45%, rgba(8, 10, 18, 0.65) 100%)',
    isStudio: true,
    isLight: false,
    isTransparent: false,
  },
  {
    id: 'parchment',
    label: 'Chronicle Parchment',
    shortLabel: 'Parchment',
    group: 'studio',
    expansion: 'studio',
    imageUrl: '',
    cssGradient: 'radial-gradient(circle at 50% 40%, #efe5cf 0%, #d8c8a9 60%, #b8a37f 100%)',
    keyColor: '#fffcf5',
    rimColor: '#c9974c',
    ambientColor: '#8f7d63',
    pedestalGlow: '#d9a44e',
    vignette: 'radial-gradient(ellipse 76% 76% at 50% 45%, transparent 48%, rgba(52, 36, 18, 0.36) 100%)',
    isStudio: true,
    isLight: true,
    isTransparent: false,
  },
  {
    id: 'transparent',
    label: 'Transparent Alpha',
    shortLabel: 'Transparent',
    group: 'studio',
    expansion: 'studio',
    imageUrl: '',
    cssGradient: 'transparent',
    keyColor: '#fffaf0',
    rimColor: '#efc98e',
    ambientColor: '#40424c',
    pedestalGlow: '#efc98e',
    vignette: 'none',
    isStudio: true,
    isLight: false,
    isTransparent: true,
  },
  {
    id: 'icecrown',
    label: 'Icecrown Citadel',
    shortLabel: 'Icecrown',
    group: 'classic',
    expansion: 'wrath',
    imageUrl: 'https://models.wowcosmos.com/backdrops/icecrown.webp',
    cssGradient: 'radial-gradient(circle at 50% 38%, #16304c 0%, #0d1629 58%, #060a14 100%)',
    keyColor: '#eef7ff',
    rimColor: '#7dd3fc',
    ambientColor: '#2c425c',
    pedestalGlow: '#38bdf8',
    vignette: 'radial-gradient(ellipse 72% 74% at 50% 44%, transparent 32%, rgba(5, 10, 22, 0.78) 100%)',
    isStudio: false,
    isLight: false,
    isTransparent: false,
  },
  {
    id: 'black-temple',
    label: 'Black Temple',
    shortLabel: 'Black Temple',
    group: 'classic',
    expansion: 'burning-crusade',
    imageUrl: 'https://models.wowcosmos.com/backdrops/black-temple.webp',
    cssGradient: 'radial-gradient(circle at 50% 40%, #143223 0%, #0c1816 58%, #060b0c 100%)',
    keyColor: '#f3fff6',
    rimColor: '#4ade80',
    ambientColor: '#264435',
    pedestalGlow: '#22c55e',
    vignette: 'radial-gradient(ellipse 72% 74% at 50% 44%, transparent 32%, rgba(4, 12, 9, 0.78) 100%)',
    isStudio: false,
    isLight: false,
    isTransparent: false,
  },
  {
    id: 'firelands',
    label: 'Firelands',
    shortLabel: 'Firelands',
    group: 'classic',
    expansion: 'cataclysm',
    imageUrl: 'https://models.wowcosmos.com/backdrops/firelands.webp',
    cssGradient: 'radial-gradient(circle at 50% 42%, #421d12 0%, #1d0e11 58%, #0b060a 100%)',
    keyColor: '#fff5eb',
    rimColor: '#fb923c',
    ambientColor: '#4e2b20',
    pedestalGlow: '#f97316',
    vignette: 'radial-gradient(ellipse 72% 74% at 50% 44%, transparent 32%, rgba(18, 6, 4, 0.78) 100%)',
    isStudio: false,
    isLight: false,
    isTransparent: false,
  },
  {
    id: 'ulduar',
    label: 'Ulduar Celestial Planetarium',
    shortLabel: 'Ulduar',
    group: 'classic',
    expansion: 'wrath',
    imageUrl: 'https://models.wowcosmos.com/backdrops/ulduar.webp',
    cssGradient: 'radial-gradient(circle at 50% 38%, #1d2a4e 0%, #10152b 58%, #070915 100%)',
    keyColor: '#f5f8ff',
    rimColor: '#93c5fd',
    ambientColor: '#304068',
    pedestalGlow: '#60a5fa',
    vignette: 'radial-gradient(ellipse 72% 74% at 50% 44%, transparent 32%, rgba(6, 8, 22, 0.78) 100%)',
    isStudio: false,
    isLight: false,
    isTransparent: false,
  },
  {
    id: 'karazhan',
    label: 'Karazhan Spire',
    shortLabel: 'Karazhan',
    group: 'classic',
    expansion: 'burning-crusade',
    imageUrl: 'https://models.wowcosmos.com/backdrops/karazhan.webp',
    cssGradient: 'radial-gradient(circle at 50% 40%, #2c1b47 0%, #140e24 58%, #090612 100%)',
    keyColor: '#faf5ff',
    rimColor: '#c084fc',
    ambientColor: '#3f2c5c',
    pedestalGlow: '#a855f7',
    vignette: 'radial-gradient(ellipse 72% 74% at 50% 44%, transparent 32%, rgba(9, 5, 20, 0.78) 100%)',
    isStudio: false,
    isLight: false,
    isTransparent: false,
  },
  {
    id: 'nyalotha',
    label: "Ny'alotha, the Waking City",
    shortLabel: "Ny'alotha",
    group: 'classic',
    expansion: 'battle-for-azeroth',
    imageUrl: 'https://models.wowcosmos.com/backdrops/nyalotha.webp',
    cssGradient: 'radial-gradient(circle at 50% 40%, #2d1440 0%, #140a21 58%, #080410 100%)',
    keyColor: '#fdf5ff',
    rimColor: '#d946ef',
    ambientColor: '#432158',
    pedestalGlow: '#c084fc',
    vignette: 'radial-gradient(ellipse 72% 74% at 50% 44%, transparent 32%, rgba(10, 3, 18, 0.8) 100%)',
    isStudio: false,
    isLight: false,
    isTransparent: false,
  },
  {
    id: 'hallowfall',
    label: 'Hallowfall Sacred Crystal',
    shortLabel: 'Hallowfall',
    group: 'classic',
    expansion: 'the-war-within',
    imageUrl: 'https://models.wowcosmos.com/backdrops/hallowfall.webp',
    cssGradient: 'radial-gradient(circle at 50% 36%, #3f2e1c 0%, #1c1622 58%, #0b0912 100%)',
    keyColor: '#fffbf0',
    rimColor: '#fcd34d',
    ambientColor: '#54422a',
    pedestalGlow: '#fbbf24',
    vignette: 'radial-gradient(ellipse 72% 74% at 50% 44%, transparent 32%, rgba(14, 10, 6, 0.74) 100%)',
    isStudio: false,
    isLight: false,
    isTransparent: false,
  },
];

export async function loadChamberBackdrops() {
  if (!chamberBackdropsPromise) {
    chamberBackdropsPromise = (async () => {
      try {
        const modPath = './chamber-backdrops.js';
        const mod = await import(modPath);
        if (Array.isArray(mod?.CHAMBER_BACKDROPS) && mod.CHAMBER_BACKDROPS.length > 0) {
          return mod;
        }
      } catch {
        /* Fallback while chamber-backdrops.js is unavailable. */
      }
      const byId = new Map(FALLBACK_BACKDROPS.map(b => [b.id, b]));
      return {
        CHAMBER_BACKDROP_BASE: `${DEFAULT_MODEL_BASE_URL}/backdrops/`,
        CHAMBER_BACKDROP_GROUPS: FALLBACK_BACKDROP_GROUPS,
        CHAMBER_BACKDROPS: FALLBACK_BACKDROPS,
        getChamberBackdropById(id) {
          if (!id) return null;
          return byId.get(String(id).trim().toLowerCase()) || null;
        },
        resolveChamberBackdrop(entry) {
          const text = `${entry?.slug || ''} ${entry?.name || ''} ${entry?.instanceId || ''} ${entry?.expansion || ''}`.toLowerCase();
          if (/lich|arthas|icecrown|frostmourne|invincible|wrath|northrend/.test(text)) return byId.get('icecrown');
          if (/illidan|black-temple|fel|legion|warglaive|guldan/.test(text)) return byId.get('black-temple');
          if (/ragnaros|firelands|molten|deathwing|cataclysm/.test(text)) return byId.get('firelands');
          if (/ulduar|algalon|titan|vindicaar|exodar|tempest/.test(text)) return byId.get('ulduar');
          if (/karazhan|medivh|dalaran|jaina|khadgar/.test(text)) return byId.get('karazhan');
          if (/void|azshara|xalatath|nzoth|nyalotha|sylvanas/.test(text)) return byId.get('nyalotha');
          return byId.get('hallowfall') || byId.get('obsidian');
        },
      };
    })();
  }
  return chamberBackdropsPromise;
}

/**
 * Creates a smooth crossfading Warcraft Chamber Backdrop layer behind a transparent WebGL stage.
 * Renders the backdrop's cssGradient immediately, preloads backdrop.imageUrl with CORS anonymous
 * (so 360° canvas video export stays untainted), crossfades between dual image slots, and overlays
 * a Blizzard-calibrated studio depth vignette.
 */
export function createChamberBackdropLayer(stageEl, { className = 'chamber-backdrop-layer' } = {}) {
  if (!stageEl || typeof document === 'undefined') {
    return {
      apply() {},
      clear() {},
      getState: () => ({ backdrop: null, image: null }),
      dispose() {},
    };
  }

  let wrap = stageEl.querySelector(`.${className}`);
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.className = className;
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.cssText = 'position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;transition:opacity 0.4s ease;';

    const baseLayer = document.createElement('div');
    baseLayer.className = 'chamber-backdrop-gradient';
    baseLayer.style.cssText = 'position:absolute;inset:0;transition:background 0.45s ease;';

    const slotA = document.createElement('div');
    slotA.className = 'chamber-backdrop-img';
    slotA.style.cssText = 'position:absolute;inset:0;background-size:cover;background-position:center;opacity:0;transform:scale(1.03);transition:opacity 0.52s ease,transform 0.7s ease;';

    const slotB = document.createElement('div');
    slotB.className = 'chamber-backdrop-img';
    slotB.style.cssText = 'position:absolute;inset:0;background-size:cover;background-position:center;opacity:0;transform:scale(1.03);transition:opacity 0.52s ease,transform 0.7s ease;';

    const vignetteLayer = document.createElement('div');
    vignetteLayer.className = 'chamber-backdrop-vignette';
    vignetteLayer.style.cssText = 'position:absolute;inset:0;transition:background 0.45s ease,opacity 0.45s ease;';

    wrap.append(baseLayer, slotA, slotB, vignetteLayer);
    stageEl.prepend(wrap);
  }

  const baseLayer = wrap.querySelector('.chamber-backdrop-gradient');
  const imgSlots = [...wrap.querySelectorAll('.chamber-backdrop-img')];
  const vignetteLayer = wrap.querySelector('.chamber-backdrop-vignette');

  let activeSlot = 0;
  let seq = 0;
  let currentBackdrop = null;
  let loadedImage = null;

  function apply(backdrop) {
    const token = ++seq;
    currentBackdrop = backdrop || null;

    if (!backdrop || backdrop.isTransparent) {
      loadedImage = null;
      wrap.style.opacity = '0';
      for (const slot of imgSlots) slot.style.opacity = '0';
      if (stageEl.dataset) {
        delete stageEl.dataset.lightBackdrop;
        stageEl.dataset.chamberId = backdrop?.id || 'transparent';
      }
      return;
    }

    wrap.style.opacity = '1';
    if (stageEl.dataset) {
      stageEl.dataset.chamberId = backdrop.id || 'custom';
      if (backdrop.isLight) stageEl.dataset.lightBackdrop = 'true';
      else delete stageEl.dataset.lightBackdrop;
    }

    if (baseLayer) {
      baseLayer.style.background = backdrop.cssGradient || '#0c0a14';
    }
    if (vignetteLayer) {
      if (typeof backdrop.vignette === 'number') {
        const alpha = clamp(backdrop.vignette, 0, 0.92);
        if (alpha <= 0.005) {
          vignetteLayer.style.background = 'none';
          vignetteLayer.style.opacity = '0';
        } else {
          const rgb = backdrop.isLight ? '52, 36, 18' : '6, 4, 14';
          vignetteLayer.style.background = `radial-gradient(ellipse 72% 74% at 50% 45%, transparent 32%, rgba(${rgb}, ${alpha.toFixed(2)}) 100%)`;
          vignetteLayer.style.opacity = '1';
        }
      } else if (backdrop.vignette === 'none') {
        vignetteLayer.style.background = 'none';
        vignetteLayer.style.opacity = '0';
      } else {
        const vig = backdrop.vignette
          || 'radial-gradient(ellipse 74% 74% at 50% 45%, transparent 34%, rgba(6, 4, 14, 0.74) 100%)';
        vignetteLayer.style.background = vig;
        vignetteLayer.style.opacity = '1';
      }
    }

    const imageUrl = backdrop.imageUrl || '';
    if (!imageUrl) {
      loadedImage = null;
      for (const slot of imgSlots) {
        slot.style.opacity = '0';
      }
      return;
    }

    if (typeof Image === 'undefined') return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (token !== seq) return;
      loadedImage = img;
      const nextIdx = activeSlot === 0 ? 1 : 0;
      const prevSlot = imgSlots[activeSlot];
      const nextSlot = imgSlots[nextIdx];
      if (nextSlot) {
        nextSlot.style.backgroundImage = `url("${imageUrl.replace(/"/g, '\\"')}")`;
        nextSlot.style.opacity = '1';
        nextSlot.style.transform = 'scale(1)';
      }
      if (prevSlot) {
        prevSlot.style.opacity = '0';
        prevSlot.style.transform = 'scale(1.03)';
      }
      activeSlot = nextIdx;
    };
    img.onerror = () => {
      if (token !== seq) return;
      loadedImage = null;
      for (const slot of imgSlots) slot.style.opacity = '0';
    };
    img.src = imageUrl;
  }

  function clear() {
    apply(null);
  }

  function getState() {
    return { backdrop: currentBackdrop, image: loadedImage };
  }

  function dispose() {
    ++seq;
    loadedImage = null;
    currentBackdrop = null;
  }

  return { apply, clear, getState, dispose };
}

export function load3DEngine() {
  if (!enginePromise) {
    enginePromise = import('./vendor/boss-3d-engine.min.js');
  }
  return enginePromise;
}

function fetchRemoteManifest(baseUrl) {
  const cleanBase = (baseUrl || '').replace(/\/$/, '');
  if (!cleanBase || typeof fetch !== 'function') return Promise.resolve(null);
  if (!remoteManifestPromise) {
    remoteManifestPromise = (async () => {
      try {
        const res = await fetch(`${cleanBase}/manifest.json`, { mode: 'cors' });
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null;
      }
    })();
  }
  return remoteManifestPromise;
}

export function mergeRemoteManifestEntries(localEntries, remoteEntries) {
  if (!localEntries || !remoteEntries || typeof remoteEntries !== 'object') return;
  for (const [key, remoteEntry] of Object.entries(remoteEntries)) {
    if (!remoteEntry || typeof remoteEntry !== 'object') continue;
    const localEntry = localEntries[key];
    if (!localEntry) {
      localEntries[key] = remoteEntry;
      continue;
    }
    const localHv = Number(localEntry.hv) || 0;
    const remoteHv = Number(remoteEntry.hv) || 0;
    const localRv = Number(localEntry.rv) || 0;
    const remoteRv = Number(remoteEntry.rv) || 0;
    if (remoteHv >= localHv && remoteRv >= localRv) {
      localEntries[key] = remoteEntry;
    } else if (remoteHv >= localHv) {
      localEntries[key] = { ...remoteEntry, rv: localRv };
    } else {
      // Preserve calibrated local dimensions when remote manifest predates height calibration
      const merged = {
        ...remoteEntry,
        height: localEntry.height,
        radius: localEntry.radius,
        hv: localEntry.hv,
      };
      if (Array.isArray(localEntry.models) && Array.isArray(remoteEntry.models)) {
        const localSubByIdx = new Map(localEntry.models.map(m => [m.index, m]));
        merged.models = remoteEntry.models.map(rm => {
          const lm = localSubByIdx.get(rm.index);
          return lm ? { ...rm, height: lm.height, radius: lm.radius } : rm;
        });
      }
      localEntries[key] = merged;
    }
  }
}

export async function loadBoss3DManifest() {
  if (!manifestPromise) {
    manifestPromise = (async () => {
      let base = '';
      let entries = {};
      try {
        const mod = await import('./boss-3d-manifest.js');
        base = mod.BOSS_3D_BASE_URL || '';
        entries = { ...(mod.boss3DManifest || {}) };
      } catch {
        return { baseUrl: '', entries: {} };
      }
      const result = { baseUrl: base.replace(/\/$/, ''), entries };
      // If bundled manifest is already populated, return immediately (0 ms network stall)
      // and refresh from R2 silently in the background.
      if (Object.keys(entries).length > 0) {
        fetchRemoteManifest(base).then(remote => {
          const remoteEntries = remote?.bosses || remote?.entries || (remote && !remote.showcase ? remote : null);
          if (remoteEntries && typeof remoteEntries === 'object') {
            mergeRemoteManifestEntries(result.entries, remoteEntries);
          }
        }).catch(() => {});
        return result;
      }
      const remote = await fetchRemoteManifest(base);
      const remoteEntries = remote?.bosses || remote?.entries || (remote && !remote.showcase ? remote : null);
      if (remoteEntries && typeof remoteEntries === 'object') {
        mergeRemoteManifestEntries(result.entries, remoteEntries);
      }
      return result;
    })();
  }
  return manifestPromise;
}

export async function loadShowcase3DManifest() {
  if (!showcaseManifestPromise) {
    showcaseManifestPromise = (async () => {
      let base = '';
      let entries = {};
      let aliases = {};
      try {
        const modPath = './showcase-3d-manifest.js';
        const mod = await import(modPath);
        base = mod.SHOWCASE_3D_BASE_URL || mod.BOSS_3D_BASE_URL || '';
        entries = { ...(mod.showcase3DManifest || mod.default || {}) };
        aliases = { ...(mod.showcase3DAliases || {}) };
      } catch {
        /* showcase-3d-manifest.js is optional before extraction; fall back to live R2 manifest. */
      }
      if (!base) {
        try {
          const bossManifest = await loadBoss3DManifest();
          base = bossManifest.baseUrl || DEFAULT_MODEL_BASE_URL;
        } catch {
          base = DEFAULT_MODEL_BASE_URL;
        }
      }
      const result = { baseUrl: base.replace(/\/$/, ''), entries, aliases };
      // Return bundled showcase manifest immediately when populated; refresh R2 in background.
      if (Object.keys(entries).length > 0) {
        fetchRemoteManifest(base).then(remote => {
          if (remote?.showcase && typeof remote.showcase === 'object') {
            mergeRemoteManifestEntries(result.entries, remote.showcase);
          }
          if (remote?.showcaseAliases && typeof remote.showcaseAliases === 'object') {
            Object.assign(result.aliases, remote.showcaseAliases);
          }
        }).catch(() => {});
        return result;
      }
      const remote = await fetchRemoteManifest(base);
      if (remote?.showcase && typeof remote.showcase === 'object') {
        mergeRemoteManifestEntries(result.entries, remote.showcase);
      }
      if (remote?.showcaseAliases && typeof remote.showcaseAliases === 'object') {
        Object.assign(result.aliases, remote.showcaseAliases);
      }
      return result;
    })();
  }
  return showcaseManifestPromise;
}

function resolveModelUrl(baseUrl, entry) {
  if (!entry) return null;
  if (entry.url) return entry.url;
  if (entry.file && baseUrl) return `${baseUrl}/${entry.file.replace(/^\//, '')}`;
  return null;
}

function cacheBustedModelUrl(entry) {
  const url = entry?.url || '';
  if (!url) return url;
  if (url.includes('?') || url.startsWith('blob:') || url.startsWith('data:')) return url;
  const ver = entry?.sizeBytes;
  const rev = entry?.rv;
  if (Number.isFinite(ver) && ver > 0) {
    return rev ? `${url}?v=${ver}-r${rev}` : `${url}?v=${ver}`;
  }
  return rev ? `${url}?v=r${rev}` : url;
}

export async function resolveBoss3DModel(bossId, modelIndex = 0) {
  if (bossId == null) return null;
  const manifest = await loadBoss3DManifest();
  const entry = manifest.entries[String(bossId)] || manifest.entries[Number(bossId)];
  if (!entry) return null;

  const rawModels = Array.isArray(entry.models) ? entry.models : [];
  const hasPrimaryInModels = rawModels.some(m => m.index === 0 || m.file === entry.file);
  const models = rawModels.length && !hasPrimaryInModels
    ? [
      {
        index: 0,
        name: entry.name,
        file: entry.file,
        sizeBytes: entry.sizeBytes,
        animations: entry.animations,
        splashClip: entry.splashClip,
        splashTime: entry.splashTime,
        height: entry.height,
        radius: entry.radius,
        yOffset: entry.yOffset,
      },
      ...rawModels,
    ]
    : rawModels;

  const requestedIndex = Number.isInteger(modelIndex) && modelIndex >= 0 ? modelIndex : 0;
  const sub = models[requestedIndex];
  const subUrl = sub ? resolveModelUrl(manifest.baseUrl, sub) : null;

  if (sub && subUrl) {
    return {
      ...entry,
      ...sub,
      id: Number(bossId),
      bossName: entry.name,
      name: sub.name || entry.name,
      models,
      activeModelIndex: requestedIndex,
      url: subUrl,
    };
  }

  const primaryUrl = resolveModelUrl(manifest.baseUrl, entry);
  if (!primaryUrl) return null;
  return {
    ...entry,
    id: Number(bossId),
    bossName: entry.name,
    models,
    activeModelIndex: 0,
    url: primaryUrl,
  };
}

const catalogShardPromises = new Map();
let catalogShardsIndexPromise = null;

export async function loadCatalogShardsIndex() {
  if (!catalogShardsIndexPromise) {
    catalogShardsIndexPromise = (async () => {
      try {
        const [mod, { itemModelShards, itemModelUniqueAppearances }] = await Promise.all([
          import('./catalog-shards-manifest.js'),
          import('./item-model-shards.js'),
        ]);
        const shards = { ...mod.catalogShardsManifest, ...itemModelShards };
        const itemShards = Object.values(itemModelShards);
        return {
          baseUrl: (mod.CATALOG_SHARDS_BASE_URL || DEFAULT_MODEL_BASE_URL).replace(/\/$/, ''),
          shards,
          totalEntries: (mod.CATALOG_SHARD_TOTAL_ENTRIES || 0) + itemShards.reduce((sum, shard) => sum + shard.count, 0),
          uniqueGlbs: (mod.CATALOG_SHARD_UNIQUE_GLBS || 0) + Number(itemModelUniqueAppearances),
          shardIdForModelSlug(slug) {
            const low = String(slug || '').trim().toLowerCase();
            const itemId = /^item-(?:armor|weapons|other)-([1-9]\d{0,9})$/.exec(low)?.[1];
            const itemShard = itemId && itemShards.find(shard =>
              low.startsWith(shard.prefix) && Number(itemId) % shard.partitions === shard.partition);
            return itemShard?.id || mod.shardIdForModelSlug(low);
          },
          shardIdsForCategory(category) {
            return Object.values(shards).filter(shard => !category || category === 'all' || shard.category === category)
              .map(shard => shard.id);
          },
        };
      } catch {
        return {
          baseUrl: DEFAULT_MODEL_BASE_URL,
          shards: {},
          totalEntries: 0,
          uniqueGlbs: 0,
          shardIdForModelSlug: () => null,
          shardIdsForCategory: () => [],
        };
      }
    })();
  }
  return catalogShardsIndexPromise;
}

export async function loadCatalogShard(shardId) {
  if (!shardId) return { shardId: '', baseUrl: DEFAULT_MODEL_BASE_URL, entries: {} };
  if (!catalogShardPromises.has(shardId)) {
    const request = (async () => {
      const idx = await loadCatalogShardsIndex();
      const meta = idx.shards[shardId];
      if (!meta || !meta.file || typeof fetch !== 'function') {
        return { shardId, baseUrl: idx.baseUrl, entries: {} };
      }
      const ver = meta.generatedAt ? `?v=${encodeURIComponent(meta.generatedAt)}` : '';
      const url = `${idx.baseUrl}/${meta.file.replace(/^\//, '')}${ver}`;
      const controller = new AbortController();
      let timer;
      const deadline = new Promise(resolve => {
        timer = setTimeout(() => {
          controller.abort();
          resolve(null);
        }, meta.partitions ? 20000 : 8000);
      });
      try {
        const json = await Promise.race([deadline, (async () => {
          const res = await fetch(url, { mode: 'cors', signal: controller.signal });
          return res.ok ? res.json() : null;
        })()]);
        const rawEntries = json?.entries;
        if (!rawEntries || typeof rawEntries !== 'object' || Array.isArray(rawEntries)) {
          return { shardId, baseUrl: idx.baseUrl, entries: {} };
        }
        const pairs = Object.entries(rawEntries);
        const entries = pairs.filter(([, entry]) => entry && typeof entry.name === 'string'
          && entry.name.trim() && !Array.isArray(entry)
          && (entry.file == null || typeof entry.file === 'string')
          && (entry.url == null || typeof entry.url === 'string')
          && (!Array.isArray(entry.models) || entry.models.every(model => model && typeof model === 'object')));
        const baseUrl = typeof json.baseUrl === 'string' && json.baseUrl.trim() || idx.baseUrl;
        return {
          shardId,
          baseUrl: baseUrl.replace(/\/$/, ''),
          entries: Object.fromEntries(entries),
          incomplete: entries.length !== pairs.length,
        };
      } catch {
        return { shardId, baseUrl: idx.baseUrl, entries: {} };
      } finally {
        clearTimeout(timer);
      }
    })();
    catalogShardPromises.set(shardId, request);
    // Share in-flight requests, but let a later selection retry after an outage.
    request.then(({ entries, incomplete }) => {
      if (incomplete || !Object.keys(entries).length) catalogShardPromises.delete(shardId);
    });
  }
  return catalogShardPromises.get(shardId);
}

export async function loadAllCatalogShards() {
  const idx = await loadCatalogShardsIndex();
  const ids = Object.keys(idx.shards);
  return Promise.all(ids.map((id) => loadCatalogShard(id)));
}

const SHOWCASE_WIELD_DEFAULTS = {
  'warglaives-of-azzinoth': {
    wieldType: 'dual-mirror',
    wieldLayout: 'glaives',
    mainLabel: 'Main Hand',
    offhandLabel: 'Off-Hand',
  },
  'fangs-of-the-father': {
    wieldType: 'dual-mirror',
    wieldLayout: 'daggers',
    mainLabel: 'Golad',
    offhandLabel: 'Tiriosh',
  },
};

// Per-M2 roll corrections (radians around local +X shield face normal before facing +Z) for Legion
// artifact shield GLBs where M2->glTF uprightWeapon flipped kite shields whose tapered bottom tip
// extended farther from the forearm grip than the top crest (180°), or skipped near-square winged
// shields authored horizontally along the forearm (-90°).
export const ARTIFACT_SHIELD_ROLL_RAD = Object.freeze({
  1139450: Math.PI, // Scale of the Earth-Warder (Classic)
  1244491: Math.PI, // Deathguard's Gaze
  1246514: Math.PI, // Last Breath of the Worldbreaker
  1272528: Math.PI, // Truthguard (Classic)
  1277283: Math.PI, // Light of the Titans
  1279549: Math.PI, // Dark Keeper's Ward
  1279253: -Math.PI * 0.5, // Crest of Holy Fire (horizontal wing-heavy kite shield)
  1280613: Math.PI, // Vindicator's Bulwark
});

export function resolveArtifactShieldRollRad(fileOrUrl) {
  const match = String(fileOrUrl || '').match(/w-(\d+)-/);
  if (!match) return 0;
  return ARTIFACT_SHIELD_ROLL_RAD[match[1]] || 0;
}

function isSoloShieldEntry(entry) {
  return Boolean(
    entry
    && entry.activeWieldMode === 'offhand'
    && (entry.wieldType === 'weapon-shield' || entry.wieldLayout === 'shield-pair')
  );
}

export function validWieldModesForEntry(entry) {
  const wt = entry?.wieldType || '';
  if (wt === 'dual-mirror') return ['dual', 'single'];
  if (wt === 'dual-pair' || wt === 'weapon-shield' || wt === 'weapon-offhand') {
    return ['dual', 'main', 'offhand'];
  }
  if (wt === 'shapeshift-dual') return ['form', 'dual', 'single'];
  return [];
}

export function defaultWieldModeForEntry(entry) {
  const wt = entry?.wieldType || '';
  if (wt === 'dual-mirror' || wt === 'dual-pair' || wt === 'weapon-shield' || wt === 'weapon-offhand') {
    return 'dual';
  }
  if (wt === 'shapeshift-dual') return 'form';
  return null;
}

export function normalizeWieldMode(entry, requestedMode) {
  const valid = validWieldModesForEntry(entry);
  if (!valid.length) return null;
  const clean = String(requestedMode || '').trim().toLowerCase();
  if (clean && valid.includes(clean)) return clean;
  if (clean === 'paired' && valid.includes('dual')) return 'dual';
  if (clean === 'weapons' && valid.includes('dual')) return 'dual';
  return defaultWieldModeForEntry(entry);
}

export async function resolveShowcase3DModel(slug, modelIndex = 0, options = {}) {
  if (!slug) return null;
  const manifest = await loadShowcase3DManifest();
  const key = String(slug).trim();
  const lower = key.toLowerCase();
  const resolvedSlug = manifest.entries[key]
    ? key
    : (manifest.entries[lower] ? lower : (manifest.aliases?.[lower] || lower));
  let entry = manifest.entries[resolvedSlug]
    || Object.entries(manifest.entries).find(([k]) => k.toLowerCase() === resolvedSlug)?.[1];
  let baseUrl = manifest.baseUrl;

  if (!entry) {
    const idx = await loadCatalogShardsIndex();
    const shardId = idx.shardIdForModelSlug(lower);
    if (shardId) {
      const shard = await loadCatalogShard(shardId);
      entry = shard.entries[key] || shard.entries[lower] || null;
      if (entry) baseUrl = shard.baseUrl || idx.baseUrl;
    }
  }
  if (!entry) return null;

  const wieldDefaults = SHOWCASE_WIELD_DEFAULTS[resolvedSlug] || null;
  const enrichedEntry = wieldDefaults ? { ...wieldDefaults, ...entry } : entry;

  const models = Array.isArray(enrichedEntry.models) ? enrichedEntry.models : [];
  const requestedIndex = Number.isInteger(modelIndex) && modelIndex >= 0 && modelIndex < models.length ? modelIndex : 0;
  const sub = models[requestedIndex] || null;
  const activeWieldMode = normalizeWieldMode(enrichedEntry, options?.wieldMode);

  // Select active tint palette (Druid shapeshift artifacts swap between Bear/Cat form tints and Dual Weapon tints)
  const useDruidWeaponTints = enrichedEntry.wieldType === 'shapeshift-dual'
    && (activeWieldMode === 'dual' || activeWieldMode === 'single');
  const rawTints = useDruidWeaponTints
    ? (Array.isArray(sub?.weaponTints) && sub.weaponTints.length ? sub.weaponTints : (Array.isArray(sub?.tints) ? sub.tints : []))
    : (Array.isArray(sub?.tints) ? sub.tints : []);
  const requestedTint = Number.isInteger(options?.tintIndex) && options.tintIndex >= 0 ? options.tintIndex : 0;
  const activeTintIndex = rawTints.length > 0 ? Math.min(requestedTint, rawTints.length - 1) : 0;
  const activeTint = rawTints[activeTintIndex] || null;

  const mergedTarget = activeTint || sub || enrichedEntry;
  const activeOffhand = activeTint?.offhand || sub?.offhand || enrichedEntry.offhand || null;
  const offhandUrl = activeOffhand ? resolveModelUrl(baseUrl, activeOffhand) : null;

  let primarySource = mergedTarget;
  let primaryUrl = resolveModelUrl(baseUrl, mergedTarget)
    || (sub ? resolveModelUrl(baseUrl, sub) : null)
    || resolveModelUrl(baseUrl, enrichedEntry);
  let dualPresentation = null;

  if (activeWieldMode === 'offhand' && activeOffhand && offhandUrl) {
    primarySource = activeOffhand;
    primaryUrl = offhandUrl;
  } else if (activeWieldMode === 'dual') {
    if (enrichedEntry.wieldType === 'dual-mirror' || enrichedEntry.wieldType === 'shapeshift-dual') {
      dualPresentation = {
        mode: 'mirror',
        layout: enrichedEntry.wieldLayout || 'blades',
      };
    } else if (activeOffhand && offhandUrl) {
      dualPresentation = {
        mode: 'pair',
        layout: enrichedEntry.wieldLayout || 'offhand-pair',
        offhandUrl,
        offhandEntry: activeOffhand,
      };
    }
  }

  if (!primaryUrl) return null;

  return {
    ...enrichedEntry,
    ...(sub || {}),
    ...primarySource,
    slug: key,
    canonicalSlug: resolvedSlug,
    name: sub?.name || enrichedEntry.name,
    baseName: enrichedEntry.name,
    variantName: sub?.name || null,
    tier: sub?.tier || null,
    models,
    tints: rawTints,
    activeModelIndex: sub ? requestedIndex : 0,
    activeTintIndex,
    activeWieldMode,
    dualPresentation,
    offhand: activeOffhand,
    url: primaryUrl,
  };
}

export const LIGHTING_PRESETS = {
  neutral: {
    label: 'Neutral (Off)',
    neutral: true,
    ambient: 0x52545c,
    ambientIntensity: 1.15,
    hemiSky: 0xffffff,
    hemiGround: 0x383a42,
    hemiIntensity: 1.0,
    keyColor: 0xffffff,
    keyIntensity: 2.25,
    fillColor: 0xf4f6fa,
    fillIntensity: 0.95,
    rimColor: 0xffffff,
    rimIntensity: 0.45,
    pedestalColor: 0xcbd5e1,
  },
  gold: {
    label: 'Azeroth Gold',
    ambient: 0x40424c,
    ambientIntensity: 1.05,
    hemiSky: 0xf4f6fb,
    hemiGround: 0x22202b,
    hemiIntensity: 0.95,
    keyColor: 0xfffaf0,
    keyIntensity: 2.3,
    fillColor: 0xdbe6ff,
    fillIntensity: 0.95,
    rimColor: 0xffe2b0,
    rimIntensity: 0.85,
    pedestalColor: 0xefc98e,
  },
  celestial: {
    label: 'Celestial Starlight',
    ambient: 0x3b4254,
    ambientIntensity: 1.05,
    hemiSky: 0xf0f5ff,
    hemiGround: 0x1b2033,
    hemiIntensity: 0.95,
    keyColor: 0xf8fbff,
    keyIntensity: 2.3,
    fillColor: 0xa5c8ff,
    fillIntensity: 0.88,
    rimColor: 0x93c5fd,
    rimIntensity: 1.15,
    pedestalColor: 0x60a5fa,
  },
  frost: {
    label: 'Icecrown Frost',
    ambient: 0x383e4a,
    ambientIntensity: 1.0,
    hemiSky: 0xeef5fc,
    hemiGround: 0x1b2230,
    hemiIntensity: 0.9,
    keyColor: 0xf7fbff,
    keyIntensity: 2.25,
    fillColor: 0x9ad8f5,
    fillIntensity: 0.75,
    rimColor: 0x7dd3fc,
    rimIntensity: 1.15,
    pedestalColor: 0x38bdf8,
  },
  fel: {
    label: 'Fel Emerald',
    ambient: 0x38423d,
    ambientIntensity: 1.0,
    hemiSky: 0xf0faf3,
    hemiGround: 0x1b241f,
    hemiIntensity: 0.9,
    keyColor: 0xf7fff9,
    keyIntensity: 2.2,
    fillColor: 0x7ee0a0,
    fillIntensity: 0.7,
    rimColor: 0x4ade80,
    rimIntensity: 1.15,
    pedestalColor: 0x4ade80,
  },
  ember: {
    label: 'Firelands Ember',
    ambient: 0x443b38,
    ambientIntensity: 1.0,
    hemiSky: 0xfbf4ee,
    hemiGround: 0x251c19,
    hemiIntensity: 0.9,
    keyColor: 0xfffaf5,
    keyIntensity: 2.25,
    fillColor: 0xf5b182,
    fillIntensity: 0.75,
    rimColor: 0xfb923c,
    rimIntensity: 1.15,
    pedestalColor: 0xf97316,
  },
  void: {
    label: 'Void Amethyst',
    ambient: 0x3d3848,
    ambientIntensity: 1.0,
    hemiSky: 0xf5f1fc,
    hemiGround: 0x1f1a29,
    hemiIntensity: 0.9,
    keyColor: 0xfbf8ff,
    keyIntensity: 2.2,
    fillColor: 0xc4a4f5,
    fillIntensity: 0.75,
    rimColor: 0xc084fc,
    rimIntensity: 1.15,
    pedestalColor: 0xc084fc,
  },
};

export const CAMERA_PRESETS = ['full', 'hero', 'portrait', 'closeup', 'distant', 'low', 'side', 'back'];

export function defaultLightingForExpansion(_expansion, _kind, entry = null) {
  return entry ? defaultLightingForSplashEntry(entry) : 'gold';
}

function toRadians(val, fallback) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.abs(val) > Math.PI * 2 ? (val * Math.PI) / 180 : val;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function srgbChannelToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function normalizeRGB(arr, fallbackHex, THREE) {
  if (Array.isArray(arr) && arr.length >= 3) {
    const r = Number(arr[0]);
    const g = Number(arr[1]);
    const b = Number(arr[2]);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      const scale = Math.max(r, g, b) > 1.01 ? 1 / 255 : 1;
      return [
        srgbChannelToLinear(clamp(r * scale, 0, 1)),
        srgbChannelToLinear(clamp(g * scale, 0, 1)),
        srgbChannelToLinear(clamp(b * scale, 0, 1)),
      ];
    }
  }
  const c = new THREE.Color(fallbackHex || 0xf5b851);
  return [c.r, c.g, c.b];
}

function createSoftGlowSpriteTexture(THREE) {
  if (!THREE.CanvasTexture || typeof document === 'undefined') return null;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return null;
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.24)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// Full-fidelity WoW M2 particle system:
// - Dynamic quad-batch meshes grouped by (texture, blendMode) so particles never hit gl_PointSize caps
// - Real embedded M2 BLP sprite-sheet textures with animated flipbook UVs (rows x cols)
// - Camera-facing billboards + XYQUAD horizontal vortex rings (flags & 0x1000, e.g. Marrowgar base rings)
// - DONOTTRAIL bone-locked flames (flags & 0x0010) + stationary speed=0 hugging glows + gravity/drag/spin
// - Per-clip enabledIn filtering + automatic legacy-GLB bone-local coordinate repair via boneInverses!
function createBossParticleSystem(THREE, {
  model,
  gltfParser = null,
  normScale,
  normBox,
  normSize,
  normCenter,
  rawEmitters = [],
  hasAdditiveMaterials = false,
  preset,
  initialClipName = 'Ready',
}) {
  const validRaw = Array.isArray(rawEmitters) ? rawEmitters.slice(0, 56) : [];
  if (!validRaw.length && !hasAdditiveMaterials) return null;

  // Build lookup of skeleton bones, named attachment nodes, and inverseBindMatrices
  const boneByName = new Map();
  const boneByIndex = new Map();
  const boneInverseByIndex = new Map();
  model.traverse(node => {
    if (node.name) {
      boneByName.set(node.name, node);
      boneByName.set(node.name.toLowerCase(), node);
      const m = /^bone_(\d+)$/i.exec(node.name);
      if (m) boneByIndex.set(Number(m[1]), node);
    }
    if (node.isSkinnedMesh && node.skeleton?.bones) {
      const invs = node.skeleton.boneInverses || [];
      node.skeleton.bones.forEach((b, idx) => {
        if (!boneByIndex.has(idx)) boneByIndex.set(idx, b);
        if (invs[idx] && !boneInverseByIndex.has(idx)) boneInverseByIndex.set(idx, invs[idx]);
        if (b.name && !boneByName.has(b.name)) {
          boneByName.set(b.name, b);
          boneByName.set(b.name.toLowerCase(), b);
        }
      });
    }
  });

  const rimFallback = preset?.rimColor || 0xf5b851;
  const fillFallback = preset?.fillColor || 0x7aa2f7;

  const emitters = [];
  for (const desc of validRaw) {
    if (!desc || typeof desc !== 'object') continue;
    const isV2 = Number(desc.v) >= 2;
    const boneIdx = typeof desc.boneIndex === 'number' ? desc.boneIndex : Number(desc.boneIndex);
    const hasBoneIdx = Number.isInteger(boneIdx) && boneIdx >= 0;
    const boneNode = (desc.boneName && (boneByName.get(desc.boneName) || boneByName.get(String(desc.boneName).toLowerCase())))
      || (hasBoneIdx && (boneByName.get(`bone_${boneIdx}`) || boneByIndex.get(boneIdx)))
      || model;

    const rawPos = Array.isArray(desc.pos) && desc.pos.length >= 3 ? desc.pos : [0, 0, 0];
    let lx = Number(rawPos[0]) || 0;
    let ly = Number(rawPos[1]) || 0;
    let lz = Number(rawPos[2]) || 0;
    // Legacy v1 GLBs stored model-space pos (em.pos + groundOffset); add IBM translation (-pivot - groundOffset)
    // to recover exact bone-local offset and prevent double-translation!
    if (!isV2 && hasBoneIdx && boneInverseByIndex.has(boneIdx)) {
      const ibmE = boneInverseByIndex.get(boneIdx).elements;
      lx += ibmE[12];
      ly += ibmE[13];
      lz += ibmE[14];
    }

    const color = normalizeRGB(desc.color, rimFallback, THREE);
    const midColor = desc.midColor ? normalizeRGB(desc.midColor, fillFallback, THREE) : color;
    const endColor = desc.endColor ? normalizeRGB(desc.endColor, midColor, THREE) : midColor;

    const lifespan = clamp(Number(desc.lifespan) || 1.15, 0.25, 4.5);
    const rate = clamp(Number(desc.rate) || 8, 1, 32);

    // Respect speed === 0 (hugging bone/eye flames and spinning waist vortex rings)!
    const rawSpeed = Number(desc.speed);
    const worldSpeed = Number.isFinite(rawSpeed)
      ? clamp(rawSpeed * normScale, -3.2, 3.2)
      : (isV2 ? 0 : 0.28);
    const rawSpeedVary = Number(desc.speedVary);
    const worldSpeedVary = Number.isFinite(rawSpeedVary) ? clamp(Math.abs(rawSpeedVary) * normScale, 0, 1.5) : 0;

    const rawGravity = Number(desc.gravity);
    const worldGravity = Number.isFinite(rawGravity) ? clamp(rawGravity * normScale, -6.0, 6.0) : 0;

    const rawScales = Array.isArray(desc.scales) && desc.scales.length >= 3
      ? desc.scales.map(Number)
      : [Number(desc.scale) || 0.15, Number(desc.scale) || 0.15, Number(desc.scale) || 0.15];
    const clampWorldScale = (v) => {
      const s = Number.isFinite(v) ? Math.abs(v) * normScale : 0.12;
      return clamp(s, 0.025, 1.45);
    };
    const scales = rawScales.map(clampWorldScale);

    const rawArea = Array.isArray(desc.area) && desc.area.length >= 2
      ? [clamp((Number(desc.area[0]) || 0) * normScale, 0, 1.8), clamp((Number(desc.area[1]) || 0) * normScale, 0, 1.8)]
      : [0, 0];

    const flags = Number(desc.flags) || 0;
    const isXYQuad = Boolean(flags & 0x1000);
    const isBoneLocked = Boolean(flags & 0x0010);
    const blendNum = typeof desc.blendType === 'number' ? desc.blendType : 4;
    const isAlphaBlend = blendNum === 1 || blendNum === 2;
    const alphas = Array.isArray(desc.alphas) && desc.alphas.length >= 3
      ? desc.alphas.map(a => clamp(Number(a) || 0, 0, 1))
      : [0, 0.85, 0];

    const texIndex = typeof desc.texIndex === 'number' && Number.isInteger(desc.texIndex) && desc.texIndex >= 0
      ? desc.texIndex
      : -1;
    const rows = clamp(Math.round(Number(desc.rows) || 1), 1, 16);
    const cols = clamp(Math.round(Number(desc.cols) || 1), 1, 16);
    const clips = Array.isArray(desc.clips) && desc.clips.length
      ? new Set(desc.clips.map(c => String(c).toLowerCase()))
      : null;

    emitters.push({
      boneNode,
      localPos: new THREE.Vector3(lx, ly, lz),
      color,
      midColor,
      endColor,
      alphas,
      lifespan,
      rate,
      speed: worldSpeed,
      speedVary: worldSpeedVary,
      vRange: clamp(Number(desc.vRange) || 0, 0, Math.PI * 2),
      hRange: clamp(Number(desc.hRange) || Math.PI * 2, 0, Math.PI * 2),
      gravity: worldGravity,
      area: rawArea,
      scales,
      drag: clamp(Number(desc.drag) || 0, 0, 12),
      baseSpin: clamp(Number(desc.baseSpin) || 0, -12, 12),
      spin: clamp(Number(desc.spin) || 0, -12, 12),
      emitterType: Number(desc.emitterType) || 2,
      isXYQuad,
      isBoneLocked,
      isAlphaBlend,
      pureAdd: Boolean(desc.pureAdd) || (!isAlphaBlend && alphas[0] === 0 && alphas[2] === 0),
      texIndex,
      rows,
      cols,
      clips,
      accumulator: 0,
      isAura: false,
    });
  }

  // Only synthesize subtle atmospheric aura embers when no authentic M2 particle emitters exist
  if (emitters.length === 0 && hasAdditiveMaterials) {
    const rimRgb = normalizeRGB(null, rimFallback, THREE);
    const fillRgb = normalizeRGB(null, fillFallback, THREE);
    const spreadX = Math.max(0.35, normSize.x * 0.44);
    const spreadZ = Math.max(0.35, normSize.z * 0.44);
    const baseY = normBox.min.y + normSize.y * 0.16;
    const spanY = Math.max(0.4, normSize.y * 0.72);
    emitters.push({
      boneNode: null,
      localPos: new THREE.Vector3(normCenter.x, baseY, normCenter.z),
      spread: [spreadX, spanY, spreadZ],
      color: rimRgb,
      midColor: fillRgb,
      endColor: fillRgb,
      alphas: [0, 0.52, 0],
      lifespan: 2.2,
      rate: 12,
      speed: 0.32,
      speedVary: 0.12,
      vRange: 0.4,
      hRange: Math.PI * 2,
      gravity: 0,
      area: [0, 0],
      scales: [0.06, 0.095, 0.04],
      drag: 0.5,
      baseSpin: 0,
      spin: 0,
      emitterType: 2,
      isXYQuad: false,
      isBoneLocked: false,
      isAlphaBlend: false,
      pureAdd: true,
      texIndex: -1,
      rows: 1,
      cols: 1,
      clips: null,
      accumulator: 0,
      isAura: true,
    });
  }

  const BufferGeometryCtor = THREE.BufferGeometry || Object.getPrototypeOf(THREE.CircleGeometry);
  const probeGeom = new THREE.CircleGeometry(0.1, 3);
  const BufferAttributeCtor = THREE.BufferAttribute || probeGeom.attributes.position.constructor;
  probeGeom.dispose();

  const fallbackTexture = createSoftGlowSpriteTexture(THREE);
  const group = new THREE.Group();
  group.name = 'wowcosmos_m2_particles';

  // Group emitters into GPU quad-batch buckets by (texIndex, isAlphaBlend)
  const bucketMap = new Map();
  for (const em of emitters) {
    const key = `${em.texIndex}:${em.isAlphaBlend ? 'alpha' : 'add'}`;
    let b = bucketMap.get(key);
    if (!b) {
      b = { key, texIndex: em.texIndex, isAlphaBlend: em.isAlphaBlend, emitters: [] };
      bucketMap.set(key, b);
    }
    b.emitters.push(em);
  }

  const totalRateWeight = emitters.reduce((s, e) => s + Math.max(2, e.rate * e.lifespan), 0);
  const TOTAL_CAP = Math.min(720, Math.max(128, Math.round(totalRateWeight * 1.4)));
  const buckets = [];
  const loadedTextures = [];
  let disposed = false;

  for (const bInfo of bucketMap.values()) {
    const bWeight = bInfo.emitters.reduce((s, e) => s + Math.max(2, e.rate * e.lifespan), 0);
    const maxP = Math.max(32, Math.min(420, Math.round((bWeight / Math.max(1, totalRateWeight)) * TOTAL_CAP)));
    const positions = new Float32Array(maxP * 4 * 3);
    const uvs = new Float32Array(maxP * 4 * 2);
    const colors = new Float32Array(maxP * 4 * 4);
    const indices = new Uint16Array(maxP * 6);
    for (let i = 0; i < maxP; i++) {
      const v = i * 4;
      const t = i * 6;
      indices[t + 0] = v + 0;
      indices[t + 1] = v + 1;
      indices[t + 2] = v + 2;
      indices[t + 3] = v + 0;
      indices[t + 4] = v + 2;
      indices[t + 5] = v + 3;
    }

    const geometry = new BufferGeometryCtor();
    const posAttr = new BufferAttributeCtor(positions, 3);
    const uvAttr = new BufferAttributeCtor(uvs, 2);
    const colAttr = new BufferAttributeCtor(colors, 4);
    geometry.setAttribute('position', posAttr);
    geometry.setAttribute('uv', uvAttr);
    geometry.setAttribute('aColor', colAttr);
    geometry.setIndex(new BufferAttributeCtor(indices, 1));

    const uniforms = {
      uMap: { value: fallbackTexture },
      uHasMap: { value: fallbackTexture ? 1.0 : 0.0 },
      uIsAlpha: { value: bInfo.isAlphaBlend ? 1.0 : 0.0 },
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        attribute vec4 aColor;
        varying vec2 vUv;
        varying vec4 vColor;
        void main() {
          vUv = uv;
          vColor = aColor;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uHasMap;
        uniform float uIsAlpha;
        varying vec2 vUv;
        varying vec4 vColor;
        void main() {
          if (vColor.a <= 0.003) discard;
          vec4 tex = vec4(1.0);
          if (uHasMap > 0.5) {
            tex = texture2D(uMap, vUv);
          } else {
            float d = length(vUv - vec2(0.5)) * 2.0;
            if (d > 1.0) discard;
            tex.a = pow(max(0.0, 1.0 - d), 1.8);
          }
          float alpha = tex.a * vColor.a;
          if (alpha < 0.004) discard;
          // Boost additive WoW VFX gently into HDR range so selective bloom creates an authentic soft halo
          float hdrBoost = uIsAlpha > 0.5 ? 1.0 : 1.24;
          vec3 col = tex.rgb * vColor.rgb * hdrBoost;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: bInfo.isAlphaBlend && THREE.OneMinusSrcAlphaFactor
        ? THREE.OneMinusSrcAlphaFactor
        : THREE.OneFactor,
      blendSrcAlpha: bInfo.isAlphaBlend ? THREE.OneFactor : THREE.ZeroFactor,
      blendDstAlpha: bInfo.isAlphaBlend && THREE.OneMinusSrcAlphaFactor
        ? THREE.OneMinusSrcAlphaFactor
        : THREE.OneFactor,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = bInfo.isAlphaBlend ? 9 : 11;
    group.add(mesh);

    const pool = new Array(maxP);
    for (let i = 0; i < maxP; i++) {
      pool[i] = {
        active: false,
        em: null,
        age: 0,
        life: 1,
        px: 0, py: 0, pz: 0,
        ox: 0, oy: 0, oz: 0,
        vx: 0, vy: 0, vz: 0,
        angle: 0,
        spin: 0,
        scaleJitter: 1,
        swayPhase: Math.random() * Math.PI * 2,
        tileOffset: 0,
      };
    }

    const bucket = {
      ...bInfo,
      maxP,
      pool,
      nextSlot: 0,
      positions,
      uvs,
      colors,
      posAttr,
      uvAttr,
      colAttr,
      geometry,
      material,
      uniforms,
      mesh,
    };
    buckets.push(bucket);

    // Asynchronously load the authentic embedded WoW BLP WebP sprite sheet from the GLB
    if (bInfo.texIndex >= 0 && gltfParser && typeof gltfParser.getDependency === 'function') {
      gltfParser.getDependency('texture', bInfo.texIndex).then(tex => {
        if (disposed || !tex) return;
        tex.flipY = false;
        if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        uniforms.uMap.value = tex;
        uniforms.uHasMap.value = 1.0;
        loadedTextures.push(tex);
      }).catch(() => {});
    }
  }

  const tmpPos = new THREE.Vector3();
  const camRight = new THREE.Vector3(1, 0, 0);
  const camUp = new THREE.Vector3(0, 1, 0);
  const tmpAxisA = new THREE.Vector3();
  const tmpAxisB = new THREE.Vector3();
  let worldScaleFactor = 1;
  let worldOffsetX = 0;

  function setWorldTransform(scaleFactor = 1, offsetX = 0) {
    const nextScale = Number.isFinite(scaleFactor) && scaleFactor > 1e-4 ? scaleFactor : 1;
    const nextOffX = Number.isFinite(offsetX) ? offsetX : 0;
    if (Math.abs(nextScale - worldScaleFactor) < 1e-4 && Math.abs(nextOffX - worldOffsetX) < 1e-4) {
      return;
    }
    worldScaleFactor = nextScale;
    worldOffsetX = nextOffX;
    for (const bucket of buckets) {
      for (const p of bucket.pool) p.active = false;
    }
  }

  function spawnInBucket(bucket, em) {
    const { pool, maxP } = bucket;
    let slot = null;
    for (let k = 0; k < maxP; k++) {
      const idx = (bucket.nextSlot + k) % maxP;
      if (!pool[idx].active) {
        slot = pool[idx];
        bucket.nextSlot = (idx + 1) % maxP;
        break;
      }
    }
    if (!slot) {
      slot = pool[bucket.nextSlot];
      bucket.nextSlot = (bucket.nextSlot + 1) % maxP;
    }

    slot.em = em;
    slot.active = true;
    slot.age = 0;
    slot.life = em.lifespan * (0.8 + Math.random() * 0.4);
    slot.angle = Math.random() * Math.PI * 2;
    slot.spin = em.spin !== 0 ? em.spin * (0.82 + Math.random() * 0.36) : em.baseSpin;
    slot.scaleJitter = 0.84 + Math.random() * 0.32;
    slot.swayPhase = Math.random() * Math.PI * 2;
    slot.tileOffset = Math.floor(Math.random() * (em.rows * em.cols));
    const sf = worldScaleFactor;

    if (em.isAura) {
      const theta = Math.random() * Math.PI * 2;
      const rad = 0.45 + Math.random() * 0.65;
      slot.px = em.localPos.x * sf + worldOffsetX + Math.cos(theta) * em.spread[0] * sf * rad;
      slot.py = em.localPos.y * sf + Math.random() * em.spread[1] * sf;
      slot.pz = em.localPos.z * sf + Math.sin(theta) * em.spread[2] * sf * rad;
      slot.ox = 0; slot.oy = 0; slot.oz = 0;
      slot.vx = (Math.random() - 0.5) * 0.1 * sf;
      slot.vy = em.speed * sf * (0.65 + Math.random() * 0.7);
      slot.vz = (Math.random() - 0.5) * 0.1 * sf;
      return;
    }

    // Compute spawn world anchor at boneNode * localPos
    tmpPos.copy(em.localPos);
    if (em.boneNode?.matrixWorld) {
      tmpPos.applyMatrix4(em.boneNode.matrixWorld);
    }

    // Spawn offset inside WoW emitter area (Plane or Sphere)
    let jx = 0;
    let jy = 0;
    let jz = 0;
    const areaX = em.area[0] * 0.5 * sf;
    const areaZ = em.area[1] * 0.5 * sf;
    if (em.emitterType === 1 && (areaX > 0 || areaZ > 0)) {
      // Plane emitter (XZ in glTF = WoW XY)
      jx = (Math.random() * 2 - 1) * areaX;
      jz = (Math.random() * 2 - 1) * areaZ;
      jy = (Math.random() - 0.5) * Math.min(areaX, areaZ) * 0.15;
    } else if (areaX > 0 || areaZ > 0) {
      // Sphere emitter
      const r = Math.max(areaX, areaZ) * Math.cbrt(Math.random());
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      jx = r * Math.sin(ph) * Math.cos(th);
      jy = r * Math.cos(ph);
      jz = r * Math.sin(ph) * Math.sin(th);
    } else if (!em.isXYQuad) {
      const tiny = em.scales[0] * 0.14 * sf;
      jx = (Math.random() - 0.5) * tiny;
      jy = (Math.random() - 0.5) * tiny;
      jz = (Math.random() - 0.5) * tiny;
    }

    slot.ox = jx;
    slot.oy = jy;
    slot.oz = jz;
    slot.px = tmpPos.x + jx;
    slot.py = tmpPos.y + jy;
    slot.pz = tmpPos.z + jz;

    // Velocity: respect zero-speed hugging flames & spinning XYQUAD rings!
    const spd = (em.speed + (Math.random() - 0.5) * 2 * em.speedVary) * sf;
    if (Math.abs(spd) < 0.015 * sf) {
      slot.vx = 0;
      slot.vy = em.isXYQuad ? 0 : (em.scales[0] * sf * 0.18 * (0.4 + Math.random() * 0.6));
      slot.vz = 0;
    } else {
      const az = (Math.random() - 0.5) * (em.hRange || Math.PI * 2);
      const polar = Math.random() * Math.min(Math.PI, em.vRange || Math.PI * 0.5);
      const sinP = Math.sin(polar);
      slot.vx = Math.cos(az) * sinP * spd;
      slot.vy = Math.cos(polar) * spd;
      slot.vz = Math.sin(az) * sinP * spd;
    }
  }

  function writeQuadGeometry(camera) {
    if (camera?.matrixWorld) {
      const e = camera.matrixWorld.elements;
      camRight.set(e[0], e[1], e[2]).normalize();
      camUp.set(e[4], e[5], e[6]).normalize();
    } else {
      camRight.set(1, 0, 0);
      camUp.set(0, 1, 0);
    }

    for (const bucket of buckets) {
      const { pool, maxP, positions, uvs, colors, posAttr, uvAttr, colAttr } = bucket;
      for (let i = 0; i < maxP; i++) {
        const p = pool[i];
        const v4 = i * 4;
        const pOff = v4 * 3;
        const cOff = v4 * 4;

        if (!p.active || !p.em) {
          for (let k = 0; k < 12; k++) positions[pOff + k] = 0;
          for (let k = 0; k < 16; k++) colors[cOff + k] = 0;
          continue;
        }

        const em = p.em;
        const t = clamp(p.age / Math.max(0.01, p.life), 0, 1);

        // 3-stop color interpolation (start -> mid -> end)
        let r; let g; let b;
        if (t < 0.5) {
          const u = t * 2;
          r = em.color[0] + (em.midColor[0] - em.color[0]) * u;
          g = em.color[1] + (em.midColor[1] - em.color[1]) * u;
          b = em.color[2] + (em.midColor[2] - em.color[2]) * u;
        } else {
          const u = (t - 0.5) * 2;
          r = em.midColor[0] + (em.endColor[0] - em.midColor[0]) * u;
          g = em.midColor[1] + (em.endColor[1] - em.midColor[1]) * u;
          b = em.midColor[2] + (em.endColor[2] - em.midColor[2]) * u;
        }

        // 3-stop alpha + smooth spawn/death fade
        let a;
        if (t < 0.5) a = em.alphas[0] + (em.alphas[1] - em.alphas[0]) * (t * 2);
        else a = em.alphas[1] + (em.alphas[2] - em.alphas[1]) * ((t - 0.5) * 2);
        const envFade = Math.min(1, t * 5.5) * Math.min(1, (1 - t) * 3.5);
        const densityScale = emitters.length > 16 ? 0.62 : 1.0;
        const peak = em.isAura ? 0.5 : (em.isXYQuad ? 0.34 : 0.72 * densityScale);
        const alpha = clamp(a * envFade * peak, 0, 1);

        // 3-stop scale
        let sz;
        if (t < 0.5) sz = em.scales[0] + (em.scales[1] - em.scales[0]) * (t * 2);
        else sz = em.scales[1] + (em.scales[2] - em.scales[1]) * ((t - 0.5) * 2);
        const half = sz * worldScaleFactor * p.scaleJitter * 0.5;

        // Quad basis axes: horizontal XZ ring for XYQUAD, camera billboard otherwise
        const cosA = Math.cos(p.angle);
        const sinA = Math.sin(p.angle);
        if (em.isXYQuad) {
          tmpAxisA.set(cosA * half, 0, -sinA * half);
          tmpAxisB.set(sinA * half, 0, cosA * half);
        } else {
          tmpAxisA.set(
            (camRight.x * cosA + camUp.x * sinA) * half,
            (camRight.y * cosA + camUp.y * sinA) * half,
            (camRight.z * cosA + camUp.z * sinA) * half,
          );
          tmpAxisB.set(
            (-camRight.x * sinA + camUp.x * cosA) * half,
            (-camRight.y * sinA + camUp.y * cosA) * half,
            (-camRight.z * sinA + camUp.z * cosA) * half,
          );
        }

        const ax = tmpAxisA.x; const ay = tmpAxisA.y; const az = tmpAxisA.z;
        const bx = tmpAxisB.x; const by = tmpAxisB.y; const bz = tmpAxisB.z;
        positions[pOff + 0] = p.px - ax - bx; positions[pOff + 1] = p.py - ay - by; positions[pOff + 2] = p.pz - az - bz;
        positions[pOff + 3] = p.px + ax - bx; positions[pOff + 4] = p.py + ay - by; positions[pOff + 5] = p.pz + az - bz;
        positions[pOff + 6] = p.px + ax + bx; positions[pOff + 7] = p.py + ay + by; positions[pOff + 8] = p.pz + az + bz;
        positions[pOff + 9] = p.px - ax + bx; positions[pOff + 10] = p.py - ay + by; positions[pOff + 11] = p.pz - az + bz;

        // Flipbook sprite-sheet UVs (rows x cols)
        const totalTiles = em.rows * em.cols;
        const tile = totalTiles > 1
          ? (Math.floor(t * totalTiles) + p.tileOffset) % totalTiles
          : 0;
        const colIdx = tile % em.cols;
        const rowIdx = Math.floor(tile / em.cols);
        const du = 1 / em.cols;
        const dv = 1 / em.rows;
        const u0 = colIdx * du;
        const u1 = u0 + du;
        const v0 = rowIdx * dv;
        const v1 = v0 + dv;
        const uvOff = v4 * 2;
        uvs[uvOff + 0] = u0; uvs[uvOff + 1] = v1;
        uvs[uvOff + 2] = u1; uvs[uvOff + 3] = v1;
        uvs[uvOff + 4] = u1; uvs[uvOff + 5] = v0;
        uvs[uvOff + 6] = u0; uvs[uvOff + 7] = v0;

        for (let c = 0; c < 4; c++) {
          const ci = cOff + c * 4;
          colors[ci + 0] = r;
          colors[ci + 1] = g;
          colors[ci + 2] = b;
          colors[ci + 3] = alpha;
        }
      }

      posAttr.needsUpdate = true;
      uvAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    }
  }

  function update(dt, camera = null, activeClipName = '') {
    const step = Math.min(Math.max(dt, 0), 0.05);
    const clipLower = String(activeClipName || '').toLowerCase();

    if (step > 0) {
      for (const bucket of buckets) {
        for (const em of bucket.emitters) {
          if (em.clips && clipLower && !em.clips.has(clipLower)) continue;
          em.accumulator += em.rate * step;
          const count = Math.min(5, Math.floor(em.accumulator));
          if (count > 0) {
            em.accumulator -= count;
            for (let k = 0; k < count; k++) spawnInBucket(bucket, em);
          }
        }

        const { pool, maxP } = bucket;
        for (let i = 0; i < maxP; i++) {
          const p = pool[i];
          if (!p.active || !p.em) continue;
          p.age += step;
          if (p.age >= p.life) {
            p.active = false;
            continue;
          }
          const em = p.em;
          p.angle += p.spin * step;
          if (em.gravity !== 0) {
            p.vy -= em.gravity * worldScaleFactor * step;
          }
          if (em.drag > 0) {
            const damp = Math.exp(-em.drag * step);
            p.vx *= damp;
            p.vy *= damp;
            p.vz *= damp;
          }
          if (em.isBoneLocked && em.boneNode?.matrixWorld) {
            // DONOTTRAIL: stay anchored to moving bone + integrate local drift
            p.ox += p.vx * step;
            p.oy += p.vy * step;
            p.oz += p.vz * step;
            tmpPos.copy(em.localPos).applyMatrix4(em.boneNode.matrixWorld);
            p.px = tmpPos.x + p.ox;
            p.py = tmpPos.y + p.oy;
            p.pz = tmpPos.z + p.oz;
          } else {
            const sway = em.isXYQuad ? 0 : Math.sin(p.age * 3.1 + p.swayPhase) * 0.03 * worldScaleFactor * step;
            p.px += p.vx * step + sway;
            p.py += p.vy * step;
            p.pz += p.vz * step - sway * 0.6;
          }
        }
      }
    }

    writeQuadGeometry(camera);
  }

  function setAuraColor(rimHex, fillHex) {
    const rimRgb = normalizeRGB(null, rimHex, THREE);
    const fillRgb = normalizeRGB(null, fillHex, THREE);
    for (const em of emitters) {
      if (em.isAura) {
        em.color = rimRgb;
        em.midColor = fillRgb;
        em.endColor = fillRgb;
      }
    }
  }

  function setPixelRatio() {
    // 3D quad-batch particles scale naturally with perspective projection (independent of DPR)
  }

  function dispose() {
    disposed = true;
    for (const b of buckets) {
      b.geometry.dispose();
      b.material.dispose();
    }
    for (const t of loadedTextures) t?.dispose?.();
    fallbackTexture?.dispose?.();
  }

  // Pre-warm so particles & vortex rings glow immediately on frame 1 (including Splash Freeze Pose)
  for (let s = 0; s < 22; s++) {
    update(0.05, null, initialClipName);
  }

  return {
    points: group,
    emitterCount: emitters.length,
    m2EmitterCount: validRaw.length,
    update,
    setAuraColor,
    setWorldTransform,
    setPixelRatio,
    dispose,
  };
}

// M2 Billboard Bone Controller: keeps spherical-billboard bones (flags & 0x08, e.g. glow flare planes)
// facing the active camera every frame without compounding rotations across frames.
function createBillboardBoneController(THREE, { model, rawBillboardBones = [] }) {
  if (!Array.isArray(rawBillboardBones) || !rawBillboardBones.length || !THREE.Quaternion) return null;

  const boneByName = new Map();
  model.traverse(node => {
    if (node.name) boneByName.set(node.name, node);
  });

  const targets = [];
  for (const desc of rawBillboardBones) {
    if (!desc || !(desc.flags & 0x78)) continue; // spherical (0x08) & cylindrical (0x10/0x20/0x40) billboard glow planes
    const node = boneByName.get(desc.boneName) || boneByName.get(`bone_${desc.boneIndex}`);
    if (!node) continue;
    targets.push({
      node,
      flags: desc.flags,
      bindQuat: node.quaternion.clone(),
    });
  }
  if (!targets.length) return null;

  const boneWorldPos = new THREE.Vector3();
  const camWorldPos = new THREE.Vector3();
  const aimPos = new THREE.Vector3();
  const lookMat = new THREE.Matrix4();
  const targetWorldQuat = new THREE.Quaternion();
  const parentWorldQuat = new THREE.Quaternion();
  const worldUp = new THREE.Vector3(0, 1, 0);

  function resetBeforeMixer() {
    for (const t of targets) {
      t.node.quaternion.copy(t.bindQuat);
    }
  }

  function update(camera) {
    if (!camera) return;
    camera.getWorldPosition(camWorldPos);
    for (const t of targets) {
      const node = t.node;
      node.updateWorldMatrix(true, false);
      node.getWorldPosition(boneWorldPos);
      aimPos.copy(camWorldPos);
      if (!(t.flags & 0x08)) {
        aimPos.y = boneWorldPos.y;
        if (aimPos.distanceToSquared(boneWorldPos) < 1e-6) continue;
      }
      lookMat.lookAt(aimPos, boneWorldPos, worldUp);
      targetWorldQuat.setFromRotationMatrix(lookMat);
      if (node.parent) {
        node.parent.getWorldQuaternion(parentWorldQuat);
        parentWorldQuat.invert();
        node.quaternion.copy(parentWorldQuat).multiply(targetWorldQuat);
      } else {
        node.quaternion.copy(targetWorldQuat);
      }
      node.updateMatrixWorld(true);
    }
  }

  return { count: targets.length, resetBeforeMixer, update };
}

// Real-Time WoW M2 PHYS Gravity & Cloth/Hair/Cloak/Chain Spring-Bone Solver
// Reads authentic Blizzard PFDC / .phys chains & body capsule colliders from gltf.extras.m2Physics
// so hair, cloaks, tabards, robes, and chains hang naturally under gravity and drape around body capsules.
function createM2PhysicsSystem(THREE, { model, normScale = 1, rawPhysics = null }) {
  if (!rawPhysics || !Array.isArray(rawPhysics.bones) || !rawPhysics.bones.length || !THREE.Quaternion) {
    return null;
  }

  const boneByName = new Map();
  model.traverse(node => {
    if (node.name) boneByName.set(node.name, node);
  });

  const nodes = [];
  for (const desc of rawPhysics.bones) {
    const boneNode = boneByName.get(desc.boneName) || boneByName.get(`bone_${desc.boneIndex}`);
    if (!boneNode) continue;
    const rd = Array.isArray(desc.restDir) && desc.restDir.length >= 3 ? desc.restDir : [0, -1, 0];
    const restLocalDir = new THREE.Vector3(Number(rd[0]) || 0, Number(rd[1]) || -1, Number(rd[2]) || 0);
    if (restLocalDir.lengthSq() < 1e-6) restLocalDir.set(0, -1, 0);
    else restLocalDir.normalize();

    const rawLen = Number(desc.boneLength);
    const rawGrav = Number(desc.gravityScale);
    const rawDamp = Number(desc.damping);
    const rawStiff = Number(desc.stiffness);
    const rawWind = Number(desc.windScale);
    const rawMaxDeg = Number(desc.maxAngleDeg);

    nodes.push({
      boneNode,
      boneIndex: desc.boneIndex,
      parentBoneIndex: desc.parentBoneIndex,
      bindLocalQuat: boneNode.quaternion.clone(),
      animLocalQuat: boneNode.quaternion.clone(),
      solvedLocalQuat: boneNode.quaternion.clone(),
      hasSolved: false,
      restLocalDir,
      rawLength: Math.max(0.05, Number.isFinite(rawLen) && rawLen > 0 ? rawLen : 0.18),
      gravityScale: Number.isFinite(rawGrav) ? clamp(rawGrav, -2, 4) : 1.0,
      damping: clamp(Number.isFinite(rawDamp) ? rawDamp : 7.0, 2.5, 18.0),
      stiffness: Number.isFinite(rawStiff) ? clamp(rawStiff, 0, 0.65) : 0.0,
      windScale: clamp(Number.isFinite(rawWind) ? rawWind : 0.04, 0, 1.5),
      maxAngleRad: (clamp(Number.isFinite(rawMaxDeg) ? rawMaxDeg : 48, 0, 175) * Math.PI) / 180,
      currTip: new THREE.Vector3(),
      prevTip: new THREE.Vector3(),
      initialized: false,
    });
  }
  if (!nodes.length) return null;

  const colliders = [];
  if (Array.isArray(rawPhysics.colliders)) {
    for (const c of rawPhysics.colliders) {
      const boneNode = boneByName.get(c.boneName) || boneByName.get(`bone_${c.boneIndex}`);
      if (!boneNode || !Array.isArray(c.p1) || c.p1.length < 3) continue;
      colliders.push({
        boneNode,
        boneIndex: c.boneIndex,
        kind: c.kind === 'sphere' ? 'sphere' : 'capsule',
        localP1: new THREE.Vector3(Number(c.p1[0]) || 0, Number(c.p1[1]) || 0, Number(c.p1[2]) || 0),
        localP2: Array.isArray(c.p2) && c.p2.length >= 3
          ? new THREE.Vector3(Number(c.p2[0]) || 0, Number(c.p2[1]) || 0, Number(c.p2[2]) || 0)
          : new THREE.Vector3(Number(c.p1[0]) || 0, Number(c.p1[1]) || 0, Number(c.p1[2]) || 0),
        rawRadius: Math.max(0.01, Number(c.radius) || 0.05),
        worldP1: new THREE.Vector3(),
        worldP2: new THREE.Vector3(),
        worldRadius: 0.05,
      });
    }
  }

  let enabled = true;
  let simTime = 0;
  let needsAnimCapture = true;

  const headPos = new THREE.Vector3();
  const parentWorldQuat = new THREE.Quaternion();
  const animWorldQuat = new THREE.Quaternion();
  const animRestDirWorld = new THREE.Vector3();
  const restTipWorld = new THREE.Vector3();
  const nextTip = new THREE.Vector3();
  const vel = new THREE.Vector3();
  const solvedDir = new THREE.Vector3();
  const deltaQuat = new THREE.Quaternion();
  const targetWorldQuat = new THREE.Quaternion();
  const rotAxis = new THREE.Vector3();
  const segAB = new THREE.Vector3();
  const segAP = new THREE.Vector3();
  const closestPt = new THREE.Vector3();
  const pushVec = new THREE.Vector3();
  const worldScaleVec = new THREE.Vector3();
  const midPt = new THREE.Vector3();

  function getWorldScale() {
    model.getWorldScale(worldScaleVec);
    const s = (Math.abs(worldScaleVec.x) + Math.abs(worldScaleVec.y) + Math.abs(worldScaleVec.z)) / 3;
    return s > 1e-4 ? s : normScale;
  }

  function updateColliders(wScale) {
    for (const c of colliders) {
      c.boneNode.updateWorldMatrix(true, false);
      c.worldP1.copy(c.localP1).applyMatrix4(c.boneNode.matrixWorld);
      if (c.kind === 'capsule') {
        c.worldP2.copy(c.localP2).applyMatrix4(c.boneNode.matrixWorld);
      } else {
        c.worldP2.copy(c.worldP1);
      }
      c.worldRadius = c.rawRadius * wScale;
    }
  }

  function pushOutOfColliders(pt, margin, skipBoneIndex) {
    let pushed = false;
    for (const c of colliders) {
      if (c.boneIndex === skipBoneIndex) continue;
      if (c.kind === 'capsule') {
        segAB.subVectors(c.worldP2, c.worldP1);
        const abLenSq = segAB.lengthSq();
        let proj = 0;
        if (abLenSq > 1e-8) {
          segAP.subVectors(pt, c.worldP1);
          proj = clamp(segAP.dot(segAB) / abLenSq, 0, 1);
        }
        closestPt.copy(c.worldP1).addScaledVector(segAB, proj);
      } else {
        closestPt.copy(c.worldP1);
      }
      pushVec.subVectors(pt, closestPt);
      const distSq = pushVec.lengthSq();
      const minDist = c.worldRadius + margin;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist > 1e-5) {
          pushVec.multiplyScalar(minDist / dist);
        } else {
          pushVec.set(0, 0, minDist);
        }
        pt.copy(closestPt).add(pushVec);
        pushed = true;
      }
    }
    return pushed;
  }

  const gravSeedDir = new THREE.Vector3();
  const modelBackWorld = new THREE.Vector3();
  const modelWorldQuat = new THREE.Quaternion();

  function clampDirToCone(dir, axis, maxAngleRad) {
    if (maxAngleRad <= 1e-4) {
      dir.copy(axis);
      return;
    }
    const cosAng = clamp(axis.dot(dir), -1, 1);
    const ang = Math.acos(cosAng);
    if (ang > maxAngleRad && ang > 1e-4) {
      rotAxis.crossVectors(axis, dir);
      if (rotAxis.lengthSq() <= 1e-8) {
        // Anti-parallel singularity (e.g. straight-up bind hair vs downward gravity):
        // bend backward along model -Z (away from face) using a deterministic perpendicular axis.
        model.getWorldQuaternion(modelWorldQuat);
        modelBackWorld.set(0, 0, -1).applyQuaternion(modelWorldQuat);
        rotAxis.crossVectors(axis, modelBackWorld);
        if (rotAxis.lengthSq() <= 1e-8) {
          rotAxis.set(1, 0, 0).cross(axis);
        }
      }
      if (rotAxis.lengthSq() > 1e-8) {
        rotAxis.normalize();
        deltaQuat.setFromAxisAngle(rotAxis, maxAngleRad);
        dir.copy(axis).applyQuaternion(deltaQuat).normalize();
      }
    }
  }

  function resetBeforeMixer() {
    for (const n of nodes) {
      n.boneNode.quaternion.copy(n.bindLocalQuat);
    }
    needsAnimCapture = true;
  }

  function captureAnimPose() {
    for (const n of nodes) {
      n.animLocalQuat.copy(n.boneNode.quaternion);
    }
    needsAnimCapture = false;
  }

  function applyLastSolved() {
    if (!enabled) return;
    for (const n of nodes) {
      if (!n.hasSolved) continue;
      n.boneNode.quaternion.copy(n.solvedLocalQuat);
      n.boneNode.updateMatrixWorld(true);
    }
  }

  function stepOnce(dt, allowWind) {
    simTime += dt;
    const wScale = getWorldScale();
    updateColliders(wScale);

    // Subtle atmospheric breeze so cloaks & hair stay alive even during calm idle breathing
    const windX = allowWind ? (Math.sin(simTime * 1.45) * 0.45 + Math.sin(simTime * 3.1) * 0.2) : 0;
    const windZ = allowWind ? (Math.cos(simTime * 1.15) * 0.35 + Math.sin(simTime * 2.4) * 0.15) : 0;
    const dt2 = dt * dt;

    for (const n of nodes) {
      const bone = n.boneNode;
      bone.updateWorldMatrix(true, false);
      bone.getWorldPosition(headPos);
      if (bone.parent) {
        bone.parent.getWorldQuaternion(parentWorldQuat);
      } else {
        parentWorldQuat.identity();
      }
      // Always measure rest direction from the captured animation pose (never from the previous physics solve)
      animWorldQuat.copy(parentWorldQuat).multiply(n.animLocalQuat);
      animRestDirWorld.copy(n.restLocalDir).applyQuaternion(animWorldQuat).normalize();

      const segLen = n.rawLength * wScale;
      restTipWorld.copy(headPos).addScaledVector(animRestDirWorld, segLen);

      if (!n.initialized) {
        if (n.gravityScale > 0 && n.stiffness < 0.08 && n.maxAngleRad > 1e-4) {
          // Seed free-hanging hair/cloaks directly into their gravity-draped equilibrium direction
          // (breaks inverted-pendulum singularity for upward-modeled bind poses like Lor'themar's ponytail)
          gravSeedDir.set(0, -1, 0);
          clampDirToCone(gravSeedDir, animRestDirWorld, n.maxAngleRad);
          nextTip.copy(headPos).addScaledVector(gravSeedDir, segLen);
          pushOutOfColliders(nextTip, 0.018 * wScale, n.parentBoneIndex);
          gravSeedDir.subVectors(nextTip, headPos);
          if (gravSeedDir.lengthSq() > 1e-8) gravSeedDir.normalize();
          else gravSeedDir.copy(animRestDirWorld);
          clampDirToCone(gravSeedDir, animRestDirWorld, n.maxAngleRad);
          nextTip.copy(headPos).addScaledVector(gravSeedDir, segLen);
          n.currTip.copy(nextTip);
          n.prevTip.copy(nextTip);
        } else {
          n.currTip.copy(restTipWorld);
          n.prevTip.copy(restTipWorld);
        }
        n.initialized = true;
      }

      // Verlet velocity with exponential damping
      const damp = Math.exp(-n.damping * dt);
      vel.subVectors(n.currTip, n.prevTip).multiplyScalar(damp);

      // Forces: Gravity (-Y) + optional spring-back (WLJ) + gentle wind
      const gravY = -9.8 * n.gravityScale * wScale;
      const springK = n.stiffness * 28.0;
      const windAmp = (0.14 + n.windScale * 1.1) * wScale;

      nextTip.copy(n.currTip).add(vel);
      nextTip.x += ((restTipWorld.x - n.currTip.x) * springK + windX * windAmp) * dt2;
      nextTip.y += ((restTipWorld.y - n.currTip.y) * springK + gravY) * dt2;
      nextTip.z += ((restTipWorld.z - n.currTip.z) * springK + windZ * windAmp) * dt2;

      // Length constraint
      solvedDir.subVectors(nextTip, headPos);
      if (solvedDir.lengthSq() < 1e-8) solvedDir.copy(animRestDirWorld);
      else solvedDir.normalize();

      // Angular cone constraint around animated rest direction (from SHJ2/SHOJ/REV2/WLJ3)
      clampDirToCone(solvedDir, animRestDirWorld, n.maxAngleRad);

      // Push tip & midpoint outside kinematic body capsule colliders (thighs, pelvis, torso, arms)
      nextTip.copy(headPos).addScaledVector(solvedDir, segLen);
      const tipMargin = 0.018 * wScale;
      let collided = pushOutOfColliders(nextTip, tipMargin, n.parentBoneIndex);
      midPt.copy(headPos).addScaledVector(solvedDir, segLen * 0.55);
      if (pushOutOfColliders(midPt, tipMargin * 0.85, n.parentBoneIndex)) {
        solvedDir.subVectors(midPt, headPos).normalize();
        nextTip.copy(headPos).addScaledVector(solvedDir, segLen);
        pushOutOfColliders(nextTip, tipMargin, n.parentBoneIndex);
        collided = true;
      }
      if (collided) {
        solvedDir.subVectors(nextTip, headPos);
        if (solvedDir.lengthSq() > 1e-8) solvedDir.normalize();
        else solvedDir.copy(animRestDirWorld);
        nextTip.copy(headPos).addScaledVector(solvedDir, segLen);
      }

      // Solve minimal rotation from animRestDirWorld -> solvedDir and write bone local quaternion
      deltaQuat.setFromUnitVectors(animRestDirWorld, solvedDir);
      targetWorldQuat.copy(deltaQuat).multiply(animWorldQuat);
      bone.quaternion.copy(parentWorldQuat).invert().multiply(targetWorldQuat);
      bone.updateMatrixWorld(true);

      n.solvedLocalQuat.copy(bone.quaternion);
      n.hasSolved = true;
      n.prevTip.copy(n.currTip);
      n.currTip.copy(nextTip);
    }
  }

  function update(dt, { wind = true } = {}) {
    if (!enabled) return;
    const clamped = Math.min(Math.max(dt, 0), 0.05);
    if (clamped <= 0) {
      // Frozen / paused / reduced-motion pose: re-apply last gravity-settled orientation cleanly
      applyLastSolved();
      return;
    }
    if (needsAnimCapture) captureAnimPose();
    // Fixed-step sub-stepping keeps cloth/hair rock-solid at any frame rate
    const subSteps = clamped > 0.024 ? 2 : 1;
    const subDt = clamped / subSteps;
    for (let s = 0; s < subSteps; s++) {
      stepOnce(subDt, wind);
    }
  }

  function settle(steps = 48) {
    if (!enabled) return;
    if (needsAnimCapture) captureAnimPose();
    for (const n of nodes) n.initialized = false;
    for (let i = 0; i < steps; i++) {
      stepOnce(1 / 60, false);
    }
    // Zero residual settle velocity so the first live frame starts smoothly at rest
    for (const n of nodes) {
      n.prevTip.copy(n.currTip);
    }
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
    if (!enabled) resetBeforeMixer();
  }

  return {
    boneCount: nodes.length,
    colliderCount: colliders.length,
    resetBeforeMixer,
    applyLastSolved,
    update,
    settle,
    setEnabled,
  };
}

// Transparent-alpha-preserving selective HDR Bloom compositor.
// Renders scene into a HalfFloat offscreen target, extracts bright HDR emissive/additive VFX
// (glowing eyes, runes, boneguardglow.blp, additive particles), applies a dual separable 9-tap
// Gaussian blur, and composites back onto the transparent WebGL canvas with ACES Filmic tone mapping.
function createTransparentBloomRenderer(THREE, renderer) {
  if (
    !THREE.WebGLRenderTarget
    || !THREE.OrthographicCamera
    || !THREE.PlaneGeometry
    || !renderer?.capabilities?.isWebGL2
  ) {
    return null;
  }
  const hasHalfFloatColorBuffer = Boolean(
    renderer.extensions?.has?.('EXT_color_buffer_float')
    || renderer.extensions?.has?.('EXT_color_buffer_half_float')
    || renderer.getContext?.()?.getExtension?.('EXT_color_buffer_float')
    || renderer.getContext?.()?.getExtension?.('EXT_color_buffer_half_float'),
  );
  if (!hasHalfFloatColorBuffer) return null;

  let width = 1;
  let height = 1;
  let bloomStrength = 0.28;
  let threshold = 0.96;
  let enabled = true;
  let silhouette = 0;

  const rtOpts = {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    stencilBuffer: false,
  };
  const maxSamples = Math.min(4, Math.max(0, Number(renderer.capabilities.maxSamples) || 0));
  const sceneRT = new THREE.WebGLRenderTarget(2, 2, { ...rtOpts, samples: maxSamples });
  const bloomRTA = new THREE.WebGLRenderTarget(2, 2, { ...rtOpts, depthBuffer: false });
  const bloomRTB = new THREE.WebGLRenderTarget(2, 2, { ...rtOpts, depthBuffer: false });

  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const quadScene = new THREE.Scene();

  const vertShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  // 1. Bright-pass extraction (soft knee so HDR emissive/additive pixels bloom smoothly)
  const brightMat = new THREE.ShaderMaterial({
    uniforms: {
      tScene: { value: sceneRT.texture },
      uThreshold: { value: threshold },
    },
    vertexShader: vertShader,
    fragmentShader: `
      uniform sampler2D tScene;
      uniform float uThreshold;
      varying vec2 vUv;
      void main() {
        vec4 s = texture2D(tScene, vUv);
        float peak = max(s.r, max(s.g, s.b));
        float knee = 0.25;
        float soft = clamp(peak - uThreshold + knee, 0.0, 2.0 * knee);
        soft = (soft * soft) / (4.0 * knee + 0.0001);
        float contrib = max(soft, peak - uThreshold) / max(peak, 0.0001);
        vec3 bright = s.rgb * clamp(contrib, 0.0, 4.0);
        // Preserve silhouette coverage in .a so the Gaussian blur produces a crisp WebGL halo
        float silAlpha = clamp(max(s.a, smoothstep(0.04, 0.26, peak)), 0.0, 1.0);
        gl_FragColor = vec4(bright, silAlpha);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  // 2. Separable 9-tap Gaussian blur (blurs HDR bloom in .rgb and silhouette halo in .a)
  const blurMat = new THREE.ShaderMaterial({
    uniforms: {
      tInput: { value: null },
      uDir: { value: new THREE.Vector3(1, 0, 0) },
    },
    vertexShader: vertShader,
    fragmentShader: `
      uniform sampler2D tInput;
      uniform vec3 uDir;
      varying vec2 vUv;
      void main() {
        vec2 stepUv = uDir.xy;
        vec4 sum = texture2D(tInput, vUv) * 0.227027;
        sum += texture2D(tInput, vUv + stepUv * 1.384615) * 0.316216;
        sum += texture2D(tInput, vUv - stepUv * 1.384615) * 0.316216;
        sum += texture2D(tInput, vUv + stepUv * 3.230769) * 0.070270;
        sum += texture2D(tInput, vUv - stepUv * 3.230769) * 0.070270;
        gl_FragColor = sum;
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  // 3. Final transparent-alpha-preserving ACES Filmic + sRGB composite pass
  const compositeMat = new THREE.ShaderMaterial({
    uniforms: {
      tScene: { value: sceneRT.texture },
      tBloom: { value: bloomRTA.texture },
      uBloomStrength: { value: bloomStrength },
      uExposure: { value: renderer.toneMappingExposure || 1.12 },
      uSilhouette: { value: 0.0 },
    },
    vertexShader: vertShader,
    fragmentShader: `
      uniform sampler2D tScene;
      uniform sampler2D tBloom;
      uniform float uBloomStrength;
      uniform float uExposure;
      uniform float uSilhouette;
      varying vec2 vUv;

      vec3 acesFilm(vec3 x) {
        const float a = 2.51;
        const float b = 0.03;
        const float c = 2.43;
        const float d = 0.59;
        const float e = 0.14;
        return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
      }

      vec3 linearToSrgb(vec3 c) {
        return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
      }

      void main() {
        vec4 sc = texture2D(tScene, vUv);
        vec4 blSample = texture2D(tBloom, vUv);
        vec3 bl = blSample.rgb * uBloomStrength;
        float a = clamp(sc.a, 0.0, 1.0);
        // Cap premultiplied surface recovery proportional to alpha so additive VFX overlapping
        // translucent meshes or MSAA silhouette edges (a << 1) never explodes via sc.rgb / a.
        vec3 surfPremul = a > 0.995 ? sc.rgb : min(sc.rgb, vec3(a * 1.8));
        vec3 excessAdd = max(sc.rgb - surfPremul, vec3(0.0));
        vec3 baseRgb = a > 0.004 ? (surfPremul / a) : vec3(0.0);
        vec3 baseBloom = bl * a;
        // Suppress tiny 1-3/255 DXT/WebP black-corner noise on additive flare quads over empty canvas
        vec3 rawAdd = excessAdd + bl * (1.0 - a);
        vec3 addRgb = max(rawAdd - vec3(0.014), vec3(0.0));
        vec3 mappedBase = linearToSrgb(acesFilm((baseRgb + baseBloom) * uExposure)) * a;
        vec3 mappedAdd = linearToSrgb(acesFilm(addRgb * uExposure));
        vec3 outRgb = clamp(mappedBase + mappedAdd * (1.0 - mappedBase * 0.35), 0.0, 1.0);
        // Guarantee valid premultiplied alpha (outAlpha >= max(outRgb)) for canvas & PNG export
        float rgbPeak = max(outRgb.r, max(outRgb.g, outRgb.b));
        float outAlpha = clamp(max(a, rgbPeak), 0.0, 1.0);
        if (uSilhouette > 0.001) {
          // Pure pitch-black silhouette + white/cyan halo rendered directly in WebGL
          // (cross-browser reliable: avoids Safari/WebKit ignoring CSS filter on WebGL canvases)
          float silBodyA = smoothstep(0.02, 0.16, outAlpha);
          float haloMask = clamp(blSample.a, 0.0, 1.0);
          float outerGlow = smoothstep(0.02, 0.68, haloMask);
          float innerRim = smoothstep(0.32, 0.86, haloMask);
          vec3 haloCol = mix(vec3(0.18, 0.784, 1.0), vec3(1.0), innerRim);
          float haloA = clamp(outerGlow * 0.92, 0.0, 1.0);
          vec3 silRgb = haloCol * haloA * (1.0 - silBodyA);
          float silAlpha = clamp(silBodyA + haloA * (1.0 - silBodyA), 0.0, 1.0);
          outRgb = mix(outRgb, silRgb, uSilhouette);
          outAlpha = mix(outAlpha, silAlpha, uSilhouette);
        }
        gl_FragColor = vec4(outRgb, outAlpha);
      }
    `,
    transparent: false,
    depthTest: false,
    depthWrite: false,
  });

  const quadMesh = new THREE.Mesh(quadGeo, brightMat);
  quadMesh.frustumCulled = false;
  quadScene.add(quadMesh);

  function setSize(w, h, pr = 1) {
    const pw = Math.max(2, Math.round(w * pr));
    const ph = Math.max(2, Math.round(h * pr));
    if (pw === width && ph === height) return;
    width = pw;
    height = ph;
    sceneRT.setSize(pw, ph);
    const bw = Math.max(2, Math.round(pw * 0.35));
    const bh = Math.max(2, Math.round(ph * 0.35));
    bloomRTA.setSize(bw, bh);
    bloomRTB.setSize(bw, bh);
  }

  function render(scene, camera) {
    if (!enabled || width < 4 || height < 4) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return;
    }
    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = true;

    // 1. Render full HDR scene into multisampled offscreen RT
    renderer.setRenderTarget(sceneRT);
    renderer.clear(true, true, true);
    renderer.render(scene, camera);

    // 2. Bright-pass extract into bloomRTA
    quadMesh.material = brightMat;
    brightMat.uniforms.uThreshold.value = threshold;
    renderer.setRenderTarget(bloomRTA);
    renderer.render(quadScene, quadCam);

    // 3. Dual separable Gaussian blur (wide + soft WoW glow halo)
    const invW = 1 / Math.max(1, bloomRTA.width);
    const invH = 1 / Math.max(1, bloomRTA.height);
    quadMesh.material = blurMat;
    for (let pass = 0; pass < 2; pass++) {
      const spread = silhouette > 0.001
        ? (pass === 0 ? 1.05 : 2.35)
        : (pass === 0 ? 1.15 : 2.1);
      blurMat.uniforms.tInput.value = bloomRTA.texture;
      blurMat.uniforms.uDir.value.set(invW * spread, 0, 0);
      renderer.setRenderTarget(bloomRTB);
      renderer.render(quadScene, quadCam);

      blurMat.uniforms.tInput.value = bloomRTB.texture;
      blurMat.uniforms.uDir.value.set(0, invH * spread, 0);
      renderer.setRenderTarget(bloomRTA);
      renderer.render(quadScene, quadCam);
    }

    // 4. Composite HDR scene + bloom onto transparent canvas with ACES tone mapping
    quadMesh.material = compositeMat;
    compositeMat.uniforms.uBloomStrength.value = bloomStrength;
    compositeMat.uniforms.uExposure.value = renderer.toneMappingExposure || 1.12;
    compositeMat.uniforms.uSilhouette.value = silhouette;
    renderer.setRenderTarget(null);
    renderer.clear(true, true, true);
    renderer.render(quadScene, quadCam);

    renderer.autoClear = prevAutoClear;
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
  }

  function setSilhouette(factor) {
    silhouette = Math.max(0, Math.min(1, Number(factor) || 0));
  }

  function dispose() {
    sceneRT.dispose();
    bloomRTA.dispose();
    bloomRTB.dispose();
    quadGeo.dispose();
    brightMat.dispose();
    blurMat.dispose();
    compositeMat.dispose();
  }

  return { setSize, render, setEnabled, setSilhouette, dispose };
}

function createOutlineMaterial(THREE, thickness = 0.012, { map = null, alphaTest = 0, uvChannel = 0 } = {}) {
  const useAlphaMask = Boolean(map && alphaTest > 0);
  const useUv1 = useAlphaMask && uvChannel === 1;
  const uniforms = {
    uThickness: { value: thickness },
    uColor: { value: new THREE.Color(0x09070f) },
    uOpacity: { value: 1.0 },
  };
  if (useAlphaMask) {
    uniforms.uMap = { value: map };
    uniforms.uAlphaCutoff = { value: Math.max(0.55, alphaTest) };
  }
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      uniform float uThickness;
      varying float vFrontFacingNormal;
      ${useUv1 ? '#ifndef USE_UV1\n  attribute vec2 uv1;\n#endif' : ''}
      ${useAlphaMask ? 'varying vec2 vUv;' : ''}
      void main() {
        ${useAlphaMask ? `vUv = ${useUv1 ? 'uv1' : 'uv'};` : ''}
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        // Extrude in view space so attached/bone-scaled sub-meshes (e.g. weapons) keep consistent ink width.
        // Track unclamped normal-vs-view alignment so inverted-normal back-facing sheets (dragon wings/hair cards) discard cleanly.
        float skinScale = clamp(length(objectNormal), 0.0, 1.0);
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
        vec3 transformedNormal = normalMatrix * objectNormal;
        float nLen = length(transformedNormal);
        vec3 viewNormal = nLen > 1e-5 ? transformedNormal / nLen : vec3(0.0);
        vec3 viewDir = normalize(-mvPosition.xyz);
        vFrontFacingNormal = nLen > 1e-5 ? dot(viewNormal, viewDir) : 0.0;
        if (nLen > 1e-5) {
          viewNormal.z = min(viewNormal.z, -0.15);
          viewNormal = normalize(viewNormal);
        }
        mvPosition.xyz += viewNormal * (uThickness * skinScale);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: useAlphaMask
      ? `
        uniform sampler2D uMap;
        uniform float uAlphaCutoff;
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying float vFrontFacingNormal;
        void main() {
          if (vFrontFacingNormal > 0.12) discard;
          if (texture2D(uMap, vUv).a < uAlphaCutoff) discard;
          gl_FragColor = vec4(uColor, uOpacity);
        }
      `
      : `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vFrontFacingNormal;
        void main() {
          if (vFrontFacingNormal > 0.12) discard;
          gl_FragColor = vec4(uColor, uOpacity);
        }
      `,
    side: THREE.BackSide,
    transparent: false,
    depthWrite: true,
  });
  mat.userData._baseThickness = thickness;
  return mat;
}

function isOutlineSkippedMaterial(mat, node, normalBlending) {
  if (!mat) return true;
  if (mat.transparent === true) return true;
  if (mat.blending !== undefined && mat.blending !== normalBlending) return true;
  if (mat.userData?.m2Blend === 'add' || node?.userData?.m2Blend === 'add') return true;
  if (typeof mat.opacity === 'number' && mat.opacity < 0.98) return true;
  if (mat.depthWrite === false) return true;
  return false;
}

function sortedPercentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * p)));
  return sorted[idx];
}

function computeModelPlacement(root, THREE) {
  root.updateMatrixWorld(true);
  const fullBox = new THREE.Box3();
  const solidBox = new THREE.Box3();
  const opaqueBox = new THREE.Box3();
  const solidPts = [];
  const skinnedPts = [];
  const v = new THREE.Vector3();

  root.traverse(node => {
    if (!node.isMesh || !node.visible || node.userData?._isOutline) return;
    const geom = node.geometry;
    const pos = geom?.attributes?.position;
    if (!pos || pos.count === 0) return;

    const mats = Array.isArray(node.material) ? node.material : [node.material];
    const isFxOnly = mats.length > 0 && mats.every(m =>
      !m
      || m.userData?.m2Blend === 'add'
      || node.userData?.m2Blend === 'add'
      || (m.transparent && m.depthWrite === false),
    );
    const hasOpaque = mats.some(m => m && !m.transparent && !(m.alphaTest > 0));

    if (node.isSkinnedMesh && node.skeleton) {
      node.skeleton.update();
    }
    const useSkinned = Boolean(node.isSkinnedMesh && typeof node.getVertexPosition === 'function');
    const idx = geom.index;
    const count = idx && idx.count > 0 ? idx.count : pos.count;
    const stride = Math.max(1, Math.floor(count / 2500));

    for (let i = 0; i < count; i += stride) {
      const vi = idx && idx.count > 0 ? idx.getX(i) : i;
      if (useSkinned) node.getVertexPosition(vi, v);
      else v.fromBufferAttribute(pos, vi);
      v.applyMatrix4(node.matrixWorld);
      if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z)) continue;
      fullBox.expandByPoint(v);
      if (!isFxOnly) {
        solidBox.expandByPoint(v);
        if (hasOpaque) opaqueBox.expandByPoint(v);
        const pt = [v.x, v.y, v.z];
        solidPts.push(pt);
        if (node.isSkinnedMesh) skinnedPts.push(pt);
      }
    }
  });

  const box = !solidBox.isEmpty()
    ? solidBox
    : (!fullBox.isEmpty() ? fullBox : new THREE.Box3().setFromObject(root));
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const height = Math.max(size.y, 0.001);

  // Prefer opaque lowest Y when an alpha-cutout cloak/fringe hangs slightly below solid boots (<= 5% height)
  let groundY = Number.isFinite(box.min.y) ? box.min.y : 0;
  if (!opaqueBox.isEmpty() && Number.isFinite(opaqueBox.min.y)) {
    const oDiff = opaqueBox.min.y - groundY;
    if (oDiff > 0 && oDiff <= height * 0.05) {
      groundY = opaqueBox.min.y;
    }
  }

  // Compute horizontal stance center so outstretched weapons (Frostmourne, staves) or sweeping wings
  // never shove a character's boots off the center of the turntable.
  let stanceX = center.x;
  let stanceZ = center.z;
  let footSpanX = size.x;
  let footSpanZ = size.z;
  const stancePool = skinnedPts.length >= 40 ? skinnedPts : (solidPts.length >= 40 ? solidPts : null);
  if (stancePool) {
    let sMinY = Infinity;
    let sMaxY = -Infinity;
    const sXs = [];
    const sZs = [];
    for (let i = 0; i < stancePool.length; i++) {
      const p = stancePool[i];
      if (p[1] < sMinY) sMinY = p[1];
      if (p[1] > sMaxY) sMaxY = p[1];
      sXs.push(p[0]);
      sZs.push(p[2]);
    }
    const sH = Math.max(sMaxY - sMinY, 0.001);
    const footCut1 = Math.max(groundY, sMinY) + sH * 0.14;
    let footPts = stancePool.filter(p => p[1] <= footCut1);
    if (footPts.length < 16) {
      footPts = stancePool.filter(p => p[1] <= Math.max(groundY, sMinY) + sH * 0.28);
    }
    sXs.sort((a, b) => a - b);
    sZs.sort((a, b) => a - b);
    const bodyMedX = sortedPercentile(sXs, 0.5);
    const bodyMedZ = sortedPercentile(sZs, 0.5);

    if (footPts.length >= 8) {
      const fXs = footPts.map(p => p[0]).sort((a, b) => a - b);
      const fZs = footPts.map(p => p[2]).sort((a, b) => a - b);
      const fX10 = sortedPercentile(fXs, 0.1);
      const fX90 = sortedPercentile(fXs, 0.9);
      const fZ10 = sortedPercentile(fZs, 0.1);
      const fZ90 = sortedPercentile(fZs, 0.9);
      footSpanX = Math.max(0.25, fX90 - fX10);
      footSpanZ = Math.max(0.25, fZ90 - fZ10);
      const footX = (fX10 + fX90) * 0.5;
      const footZ = (fZ10 + fZ90) * 0.5;
      const maxSpan = Math.max(size.x, size.y, size.z, 0.001);
      const footToBody = Math.hypot(footX - bodyMedX, footZ - bodyMedZ) / maxSpan;
      // If lowest vertices are far from body mass (e.g. flying mount's trailing tail feathers), center on body median
      if (skinnedPts.length >= 40) {
        if (footToBody <= 0.24) {
          stanceX = footX;
          stanceZ = footZ;
        } else {
          stanceX = bodyMedX;
          stanceZ = bodyMedZ;
        }
      }
    } else if (skinnedPts.length >= 40) {
      stanceX = bodyMedX;
      stanceZ = bodyMedZ;
    }
  }

  const fullMaxY = !fullBox.isEmpty() && Number.isFinite(fullBox.max.y) ? fullBox.max.y : box.max.y;
  return { box, groundY, stanceX, stanceZ, footSpanX, footSpanZ, fullMaxY };
}

function computeSkinnedBounds(root, THREE) {
  return computeModelPlacement(root, THREE).box;
}

/**
 * Measures tight camera-plane bounds of a frozen posed model for a specific
 * (yawRad, pitchRad, focus) Borderlands splash composition.
 * Evaluates actual skinned mesh vertices in world space so raised arms, wings,
 * staves, and leaning bodies never clip off-screen.
 */
function measurePosedSplashBounds(root, THREE, yawRad, pitchRad, focus = 'full-action') {
  root.updateMatrixWorld(true);
  const fullPlacement = computeModelPlacement(root, THREE);
  const fullBox = fullPlacement.box;
  const fullSize = new THREE.Vector3();
  fullBox.getSize(fullSize);
  const totalH = Math.max(fullSize.y, 0.001);

  let sliceMinY = fullBox.min.y;
  if (focus === 'portrait') {
    sliceMinY = fullBox.min.y + totalH * 0.46;
  } else if (focus === 'hero-upper') {
    sliceMinY = fullBox.min.y + totalH * 0.30;
  } else if (focus === 'colossal') {
    sliceMinY = fullBox.min.y + totalH * 0.08;
  }

  // Camera basis vectors for the candidate orbit (yaw, pitch)
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);
  const sinY = Math.sin(yawRad);
  const cosY = Math.cos(yawRad);
  // Vector from target toward camera
  const toCam = new THREE.Vector3(sinY * cosP, sinP, cosY * cosP).normalize();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const camRight = new THREE.Vector3().crossVectors(worldUp, toCam);
  if (camRight.lengthSq() < 1e-6) camRight.set(1, 0, 0);
  else camRight.normalize();
  const camUp = new THREE.Vector3().crossVectors(toCam, camRight).normalize();

  let minR = Infinity;
  let maxR = -Infinity;
  let minU = Infinity;
  let maxU = -Infinity;
  let minD = Infinity;
  let maxD = -Infinity;
  let countPts = 0;

  const v = new THREE.Vector3();
  const accumulate = (pt) => {
    const r = pt.dot(camRight);
    const u = pt.dot(camUp);
    const d = pt.dot(toCam);
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (d < minD) minD = d;
    if (d > maxD) maxD = d;
    countPts++;
  };

  root.traverse(node => {
    if (!node.isMesh || !node.visible || node.userData?._isOutline) return;
    const geom = node.geometry;
    const pos = geom?.attributes?.position;
    if (!pos || pos.count === 0) return;

    const mats = Array.isArray(node.material) ? node.material : [node.material];
    const isFxOnly = mats.length > 0 && mats.every(m =>
      !m
      || m.userData?.m2Blend === 'add'
      || node.userData?.m2Blend === 'add'
      || (m.transparent && m.depthWrite === false),
    );
    if (isFxOnly) return;

    if (node.isSkinnedMesh && node.skeleton) {
      node.skeleton.update();
    }
    const useSkinned = Boolean(node.isSkinnedMesh && typeof node.getVertexPosition === 'function');
    const idx = geom.index;
    const count = idx && idx.count > 0 ? idx.count : pos.count;
    const stride = Math.max(1, Math.floor(count / 1800));

    for (let i = 0; i < count; i += stride) {
      const vi = idx && idx.count > 0 ? idx.getX(i) : i;
      if (useSkinned) node.getVertexPosition(vi, v);
      else v.fromBufferAttribute(pos, vi);
      v.applyMatrix4(node.matrixWorld);
      if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z)) continue;
      if (v.y < sliceMinY) continue;
      accumulate(v);
    }
  });

  // Fallback to full AABB corners if slice had too few vertices
  if (countPts < 12) {
    const xs = [fullBox.min.x, fullBox.max.x];
    const ys = [Math.max(fullBox.min.y, sliceMinY), fullBox.max.y];
    const zs = [fullBox.min.z, fullBox.max.z];
    for (const x of xs) {
      for (const y of ys) {
        for (const z of zs) {
          accumulate(v.set(x, y, z));
        }
      }
    }
  }

  return {
    fullBox,
    fullSize,
    camRight,
    camUp,
    toCam,
    minR,
    maxR,
    minU,
    maxU,
    minD,
    maxD,
    spanR: Math.max(0.15, maxR - minR),
    spanU: Math.max(0.15, maxU - minU),
    spanD: Math.max(0.1, maxD - minD),
  };
}

/**
 * Projects all solid skinned mesh vertices through the live camera to report
 * exact normalized screen bounds ([0..1] in X and Y, where 0=left/top, 1=right/bottom)
 * and head/edge clipping metrics for automated visual auditing.
 */
function projectModelScreenBounds(root, camera, THREE) {
  if (!root || !camera) return null;
  root.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let clippedTop = 0;
  let clippedBottom = 0;
  let clippedLeft = 0;
  let clippedRight = 0;
  let total = 0;
  let upperMinY = Infinity;

  const fullBox = computeModelPlacement(root, THREE).box;
  const upperCutY = fullBox.min.y + (fullBox.max.y - fullBox.min.y) * 0.72;

  root.traverse(node => {
    if (!node.isMesh || !node.visible || node.userData?._isOutline) return;
    const geom = node.geometry;
    const pos = geom?.attributes?.position;
    if (!pos || pos.count === 0) return;
    const mats = Array.isArray(node.material) ? node.material : [node.material];
    const isFxOnly = mats.length > 0 && mats.every(m =>
      !m || m.userData?.m2Blend === 'add' || node.userData?.m2Blend === 'add'
      || (m.transparent && m.depthWrite === false),
    );
    if (isFxOnly) return;

    if (node.isSkinnedMesh && node.skeleton) node.skeleton.update();
    const useSkinned = Boolean(node.isSkinnedMesh && typeof node.getVertexPosition === 'function');
    const idx = geom.index;
    const count = idx && idx.count > 0 ? idx.count : pos.count;
    const stride = Math.max(1, Math.floor(count / 1200));

    for (let i = 0; i < count; i += stride) {
      const vi = idx && idx.count > 0 ? idx.getX(i) : i;
      if (useSkinned) node.getVertexPosition(vi, v);
      else v.fromBufferAttribute(pos, vi);
      v.applyMatrix4(node.matrixWorld);
      const isUpper = v.y >= upperCutY;
      v.project(camera);
      if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || v.z > 1) continue;
      const sx = (v.x + 1) * 0.5;
      const sy = (1 - v.y) * 0.5;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
      if (isUpper && sy < upperMinY) upperMinY = sy;
      if (sy < 0.04) clippedTop++;
      if (sy > 0.98) clippedBottom++;
      if (sx < 0.02) clippedLeft++;
      if (sx > 0.98) clippedRight++;
      total++;
    }
  });

  if (!total) return null;
  return {
    minX: Number(minX.toFixed(3)),
    maxX: Number(maxX.toFixed(3)),
    minY: Number(minY.toFixed(3)),
    maxY: Number(maxY.toFixed(3)),
    upperMinY: Number((Number.isFinite(upperMinY) ? upperMinY : minY).toFixed(3)),
    widthFrac: Number((Math.min(1, maxX) - Math.max(0, minX)).toFixed(3)),
    heightFrac: Number((Math.min(1, maxY) - Math.max(0, minY)).toFixed(3)),
    centerX: Number(((minX + maxX) * 0.5).toFixed(3)),
    clippedTopFrac: Number((clippedTop / total).toFixed(4)),
    clippedLeftFrac: Number((clippedLeft / total).toFixed(4)),
    clippedRightFrac: Number((clippedRight / total).toFixed(4)),
    clippedBottomFrac: Number((clippedBottom / total).toFixed(4)),
    totalSampled: total,
  };
}

// Procedural 3D frustum/bevel cylinder side-wall using exported BufferGeometry (zero extra bundle weight).
function createBeveledSkirtGeometry(THREE, topRadius, bottomRadius, topY, bottomY, segments = 64) {
  const BufferGeometryCtor = THREE.BufferGeometry || Object.getPrototypeOf(THREE.CircleGeometry);
  const probeGeom = new THREE.CircleGeometry(0.1, 3);
  const BufferAttributeCtor = THREE.BufferAttribute || probeGeom.attributes.position.constructor;
  probeGeom.dispose();

  const vertCount = (segments + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  const dr = bottomRadius - topRadius;
  const dy = topY - bottomY;
  const slopeLen = Math.hypot(dr, dy) || 1;
  const ny = dr / slopeLen;
  const nr = dy / slopeLen;

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const theta = u * Math.PI * 2;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);

    const topIdx = i * 2;
    positions[topIdx * 3] = cos * topRadius;
    positions[topIdx * 3 + 1] = topY;
    positions[topIdx * 3 + 2] = sin * topRadius;
    normals[topIdx * 3] = cos * nr;
    normals[topIdx * 3 + 1] = ny;
    normals[topIdx * 3 + 2] = sin * nr;
    uvs[topIdx * 2] = u * 8;
    uvs[topIdx * 2 + 1] = 1;

    const botIdx = topIdx + 1;
    positions[botIdx * 3] = cos * bottomRadius;
    positions[botIdx * 3 + 1] = bottomY;
    positions[botIdx * 3 + 2] = sin * bottomRadius;
    normals[botIdx * 3] = cos * nr;
    normals[botIdx * 3 + 1] = ny;
    normals[botIdx * 3 + 2] = sin * nr;
    uvs[botIdx * 2] = u * 8;
    uvs[botIdx * 2 + 1] = 0;

    if (i < segments) {
      const a = topIdx;
      const b = botIdx;
      const c = topIdx + 2;
      const d = botIdx + 2;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geom = new BufferGeometryCtor();
  geom.setAttribute('position', new BufferAttributeCtor(positions, 3));
  geom.setAttribute('normal', new BufferAttributeCtor(normals, 3));
  geom.setAttribute('uv', new BufferAttributeCtor(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

// Draws an angular Warcraft/Titan glyph centered at (0, 0) in a ±size box.
function strokeTitanRune(ctx, variant, size) {
  const s = size;
  ctx.beginPath();
  switch (variant % 8) {
    case 0: // Diamond eye
      ctx.moveTo(0, -s); ctx.lineTo(s * 0.72, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.72, 0); ctx.closePath();
      ctx.moveTo(0, -s * 0.48); ctx.lineTo(0, s * 0.48);
      break;
    case 1: // Twin chevron spear
      ctx.moveTo(0, -s); ctx.lineTo(0, s);
      ctx.moveTo(-s * 0.68, -s * 0.25); ctx.lineTo(0, -s * 0.9); ctx.lineTo(s * 0.68, -s * 0.25);
      ctx.moveTo(-s * 0.52, s * 0.42); ctx.lineTo(0, -s * 0.12); ctx.lineTo(s * 0.52, s * 0.42);
      break;
    case 2: // Titan hourglass
      ctx.moveTo(-s * 0.65, -s * 0.85); ctx.lineTo(s * 0.65, -s * 0.85);
      ctx.lineTo(-s * 0.65, s * 0.85); ctx.lineTo(s * 0.65, s * 0.85); ctx.closePath();
      ctx.moveTo(-s * 0.45, 0); ctx.lineTo(s * 0.45, 0);
      break;
    case 3: // Runic trident
      ctx.moveTo(0, -s); ctx.lineTo(0, s);
      ctx.moveTo(-s * 0.65, -s * 0.65); ctx.lineTo(-s * 0.65, 0); ctx.lineTo(s * 0.65, 0); ctx.lineTo(s * 0.65, -s * 0.65);
      ctx.moveTo(-s * 0.42, s * 0.62); ctx.lineTo(s * 0.42, s * 0.62);
      break;
    case 4: // Hexagonal seal
      ctx.moveTo(0, -s * 0.92); ctx.lineTo(s * 0.7, -s * 0.42); ctx.lineTo(s * 0.7, s * 0.42);
      ctx.lineTo(0, s * 0.92); ctx.lineTo(-s * 0.7, s * 0.42); ctx.lineTo(-s * 0.7, -s * 0.42); ctx.closePath();
      ctx.moveTo(-s * 0.36, -s * 0.2); ctx.lineTo(s * 0.36, s * 0.2);
      break;
    case 5: // Arcane branch
      ctx.moveTo(-s * 0.5, -s * 0.92); ctx.lineTo(-s * 0.5, s * 0.92);
      ctx.moveTo(-s * 0.5, -s * 0.5); ctx.lineTo(s * 0.62, -s * 0.85);
      ctx.moveTo(-s * 0.5, 0.0); ctx.lineTo(s * 0.62, -s * 0.25);
      ctx.moveTo(-s * 0.5, s * 0.38); ctx.lineTo(s * 0.52, s * 0.82);
      break;
    case 6: // Astral compass
      ctx.moveTo(0, -s); ctx.lineTo(0, s);
      ctx.moveTo(-s * 0.75, 0); ctx.lineTo(s * 0.75, 0);
      ctx.moveTo(-s * 0.46, -s * 0.46); ctx.lineTo(s * 0.46, s * 0.46);
      ctx.moveTo(s * 0.46, -s * 0.46); ctx.lineTo(-s * 0.46, s * 0.46);
      break;
    default: // Split obelisk
      ctx.moveTo(-s * 0.45, -s * 0.9); ctx.lineTo(s * 0.45, -s * 0.9);
      ctx.moveTo(0, -s * 0.9); ctx.lineTo(0, -s * 0.15);
      ctx.moveTo(-s * 0.68, s * 0.2); ctx.lineTo(0, -s * 0.15); ctx.lineTo(s * 0.68, s * 0.2);
      ctx.moveTo(-s * 0.45, s * 0.88); ctx.lineTo(0, s * 0.35); ctx.lineTo(s * 0.45, s * 0.88);
      break;
  }
  ctx.stroke();
}

function createSanctuaryDaisTextures(THREE) {
  if (!THREE.CanvasTexture || typeof document === 'undefined') return { stoneTex: null, runeTex: null };

  const size = 1024;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const maxR = size * 0.492;

  // Deterministic PRNG for chiseled stone grain
  let seed = 0x51a7c9e3;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  // 1) Stone & antique-bronze inlaid dais surface texture
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = size;
  stoneCanvas.height = size;
  const ctx = stoneCanvas.getContext?.('2d');
  if (!ctx) return { stoneTex: null, runeTex: null };

  // Base obsidian-slate stone disc
  const baseGrad = ctx.createRadialGradient(cx, cy, 24, cx, cy, maxR);
  baseGrad.addColorStop(0.0, '#2e2d3b');
  baseGrad.addColorStop(0.38, '#242432');
  baseGrad.addColorStop(0.76, '#1c1d28');
  baseGrad.addColorStop(0.94, '#14151e');
  baseGrad.addColorStop(1.0, '#0e0f17');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Radial flagstone blocks with subtle tonal variation & beveled mortar seams
  const ringRadii = [0.22, 0.44, 0.66, 0.85, 0.93];
  const spokeCounts = [8, 12, 16, 16];
  for (let rIdx = 0; rIdx < spokeCounts.length; rIdx++) {
    const r0 = ringRadii[rIdx] * maxR;
    const r1 = ringRadii[rIdx + 1] * maxR;
    const spokes = spokeCounts[rIdx];
    const phase = (rIdx % 2) * (Math.PI / spokes);
    for (let s = 0; s < spokes; s++) {
      const a0 = phase + (s / spokes) * Math.PI * 2;
      const a1 = phase + ((s + 1) / spokes) * Math.PI * 2;
      const shade = Math.round((rand() - 0.5) * 14);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r1, a0, a1);
      ctx.arc(cx, cy, r0, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = shade >= 0
        ? `rgba(210, 218, 245, ${0.014 + shade * 0.0022})`
        : `rgba(8, 9, 16, ${0.05 + (-shade) * 0.004})`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(7, 8, 14, 0.72)';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(195, 206, 238, 0.08)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Fine chiseled stone speckle grain
  for (let i = 0; i < 6500; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * maxR * 0.94;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    const sz = 1 + rand() * 2.2;
    const light = rand() > 0.5;
    ctx.fillStyle = light
      ? `rgba(215, 222, 242, ${0.025 + rand() * 0.035})`
      : `rgba(6, 7, 12, ${0.06 + rand() * 0.09})`;
    ctx.fillRect(x, y, sz, sz);
  }

  // Carved inner medallion & antique-gold/bronze inlaid border rings
  const drawMetallicRing = (radiusRatio, width, outerCol, innerCol) => {
    const r = radiusRatio * maxR;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(6, 7, 12, 0.85)';
    ctx.lineWidth = width + 5;
    ctx.stroke();

    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0.0, outerCol);
    grad.addColorStop(0.32, innerCol);
    grad.addColorStop(0.55, '#8c6936');
    grad.addColorStop(0.8, innerCol);
    grad.addColorStop(1.0, outerCol);
    ctx.strokeStyle = grad;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.restore();
  };

  drawMetallicRing(0.955, 24, '#7d5f32', '#d7b06b');
  drawMetallicRing(0.912, 5, '#6d5027', '#c79f59');
  drawMetallicRing(0.848, 7, '#6f532a', '#d2ab64');
  drawMetallicRing(0.658, 6, '#5c4524', '#b8914f');
  drawMetallicRing(0.44, 4, '#4e3c22', '#9d7c45');
  drawMetallicRing(0.22, 3.5, '#544024', '#a88449');

  // Subtle geometric Titan compass lines in the bronze inlay
  ctx.save();
  ctx.strokeStyle = 'rgba(206, 168, 102, 0.24)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rStart = (i % 2 === 0 ? 0.22 : 0.44) * maxR;
    const rEnd = 0.848 * maxR;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rStart, cy + Math.sin(a) * rStart);
    ctx.lineTo(cx + Math.cos(a) * rEnd, cy + Math.sin(a) * rEnd);
    ctx.stroke();
  }
  ctx.restore();

  // Embossed bronze rivets & 8 cardinal compass notches along the outer bronze rim
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const isCardinal = i % 3 === 0;
    const rr = 0.955 * maxR;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    if (isCardinal) {
      // Warcraft compass diamond bracket
      ctx.fillStyle = '#302313';
      ctx.beginPath();
      ctx.moveTo(15, 0); ctx.lineTo(0, 11); ctx.lineTo(-15, 0); ctx.lineTo(0, -11); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e7c686';
      ctx.beginPath();
      ctx.moveTo(11, 0); ctx.lineTo(0, 7.5); ctx.lineTo(-11, 0); ctx.lineTo(0, -7.5); ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#2b2012';
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d4ae68';
      ctx.beginPath();
      ctx.arc(-1, -1, 4.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Engraved recessed rune channel & dark carved glyph grooves
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2;
    const rr = 0.752 * maxR;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    ctx.rotate(a + Math.PI / 2);
    ctx.strokeStyle = 'rgba(8, 9, 15, 0.85)';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    strokeTitanRune(ctx, i, 22);
    ctx.strokeStyle = 'rgba(218, 184, 118, 0.42)';
    ctx.lineWidth = 2.0;
    strokeTitanRune(ctx, i, 22);
    ctx.restore();
  }
  ctx.restore();

  // Soft grounded ambient occlusion shadow right in the center beneath the character's feet
  const aoGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, maxR * 0.52);
  aoGrad.addColorStop(0.0, 'rgba(4, 5, 10, 0.66)');
  aoGrad.addColorStop(0.36, 'rgba(5, 6, 12, 0.42)');
  aoGrad.addColorStop(0.72, 'rgba(6, 7, 14, 0.14)');
  aoGrad.addColorStop(1.0, 'rgba(6, 7, 14, 0.0)');
  ctx.fillStyle = aoGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.52, 0, Math.PI * 2);
  ctx.fill();

  const stoneTex = new THREE.CanvasTexture(stoneCanvas);
  stoneTex.colorSpace = THREE.SRGBColorSpace;
  stoneTex.anisotropy = 4;
  stoneTex.needsUpdate = true;

  // 2) Tinted glowing Titan rune overlay texture (drawn in crisp white so material.color tints per preset)
  const runeCanvas = document.createElement('canvas');
  runeCanvas.width = size;
  runeCanvas.height = size;
  const rctx = runeCanvas.getContext?.('2d');
  if (!rctx) return { stoneTex, runeTex: null };

  // Delicate luminous arcane perimeter rings
  rctx.save();
  rctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  rctx.lineWidth = 2.2;
  rctx.beginPath();
  rctx.arc(cx, cy, 0.848 * maxR, 0, Math.PI * 2);
  rctx.stroke();

  rctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  rctx.lineWidth = 1.8;
  rctx.beginPath();
  rctx.arc(cx, cy, 0.658 * maxR, 0, Math.PI * 2);
  rctx.stroke();

  rctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  rctx.lineWidth = 1.5;
  rctx.beginPath();
  rctx.arc(cx, cy, 0.44 * maxR, 0, Math.PI * 2);
  rctx.stroke();

  // Glowing Titan glyphs with soft radial aura
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2;
    const rr = 0.752 * maxR;
    const gx = cx + Math.cos(a) * rr;
    const gy = cy + Math.sin(a) * rr;

    const glow = rctx.createRadialGradient(gx, gy, 2, gx, gy, 34);
    glow.addColorStop(0.0, 'rgba(255, 255, 255, 0.32)');
    glow.addColorStop(0.5, 'rgba(255, 255, 255, 0.10)');
    glow.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    rctx.fillStyle = glow;
    rctx.beginPath();
    rctx.arc(gx, gy, 34, 0, Math.PI * 2);
    rctx.fill();

    rctx.save();
    rctx.translate(gx, gy);
    rctx.rotate(a + Math.PI / 2);
    rctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    rctx.lineWidth = 2.8;
    rctx.lineCap = 'round';
    rctx.lineJoin = 'round';
    strokeTitanRune(rctx, i, 22);
    rctx.restore();
  }

  // Subtle glowing cardinal pips on the outer compass markers
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = 0.955 * maxR;
    const gx = cx + Math.cos(a) * rr;
    const gy = cy + Math.sin(a) * rr;
    const pip = rctx.createRadialGradient(gx, gy, 1, gx, gy, 14);
    pip.addColorStop(0.0, 'rgba(255, 255, 255, 0.9)');
    pip.addColorStop(0.45, 'rgba(255, 255, 255, 0.25)');
    pip.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    rctx.fillStyle = pip;
    rctx.beginPath();
    rctx.arc(gx, gy, 14, 0, Math.PI * 2);
    rctx.fill();
  }
  rctx.restore();

  const runeTex = new THREE.CanvasTexture(runeCanvas);
  runeTex.colorSpace = THREE.SRGBColorSpace;
  runeTex.anisotropy = 4;
  runeTex.needsUpdate = true;

  return { stoneTex, runeTex };
}

function createSanctuaryPedestal(THREE, initialColor = 0xefc98e) {
  const group = new THREE.Group();
  group.name = 'wowcosmos_sanctuary_pedestal';
  const disposables = { geometries: [], materials: [], textures: [] };

  const { stoneTex, runeTex } = createSanctuaryDaisTextures(THREE);
  if (stoneTex) disposables.textures.push(stoneTex);
  if (runeTex) disposables.textures.push(runeTex);

  // Top carved stone & inlaid bronze dais surface (flush at y = 0)
  const topDiscGeom = new THREE.CircleGeometry(1.24, 72);
  const topDiscMat = stoneTex
    ? new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.74,
      metalness: 0.24,
    })
    : new THREE.MeshStandardMaterial({
      color: 0x20202e,
      roughness: 0.78,
      metalness: 0.2,
    });
  const topDisc = new THREE.Mesh(topDiscGeom, topDiscMat);
  topDisc.rotation.x = -Math.PI / 2;
  topDisc.position.y = -0.001;
  group.add(topDisc);
  disposables.geometries.push(topDiscGeom);
  disposables.materials.push(topDiscMat);

  // Tier 1 beveled obsidian-slate stone skirt
  const upperSkirtGeom = createBeveledSkirtGeometry(THREE, 1.24, 1.32, -0.001, -0.105, 64);
  const upperSkirtMat = new THREE.MeshStandardMaterial({
    color: 0x1e202c,
    roughness: 0.76,
    metalness: 0.22,
  });
  const upperSkirt = new THREE.Mesh(upperSkirtGeom, upperSkirtMat);
  group.add(upperSkirt);
  disposables.geometries.push(upperSkirtGeom);
  disposables.materials.push(upperSkirtMat);

  // Antique-gold/bronze chamfered collar rim around the upper lip
  const bronzeRimGeom = createBeveledSkirtGeometry(THREE, 1.245, 1.262, 0.002, -0.022, 64);
  const bronzeRimMat = new THREE.MeshStandardMaterial({
    color: 0xb99252,
    roughness: 0.42,
    metalness: 0.68,
  });
  const bronzeRim = new THREE.Mesh(bronzeRimGeom, bronzeRimMat);
  group.add(bronzeRim);
  disposables.geometries.push(bronzeRimGeom);
  disposables.materials.push(bronzeRimMat);

  // Tier 2 lower stepped stone foundation ledge + beveled base
  const stepLedgeGeom = new THREE.RingGeometry(1.31, 1.40, 64);
  const stepLedgeMat = new THREE.MeshStandardMaterial({
    color: 0x181924,
    roughness: 0.82,
    metalness: 0.18,
  });
  const stepLedge = new THREE.Mesh(stepLedgeGeom, stepLedgeMat);
  stepLedge.rotation.x = -Math.PI / 2;
  stepLedge.position.y = -0.104;
  group.add(stepLedge);
  disposables.geometries.push(stepLedgeGeom);
  disposables.materials.push(stepLedgeMat);

  const lowerSkirtGeom = createBeveledSkirtGeometry(THREE, 1.40, 1.48, -0.104, -0.185, 64);
  const lowerSkirtMat = new THREE.MeshStandardMaterial({
    color: 0x14151f,
    roughness: 0.84,
    metalness: 0.16,
  });
  const lowerSkirt = new THREE.Mesh(lowerSkirtGeom, lowerSkirtMat);
  group.add(lowerSkirt);
  disposables.geometries.push(lowerSkirtGeom);
  disposables.materials.push(lowerSkirtMat);

  // Thin bronze trim accent on the lower tier step
  const lowerTrimGeom = new THREE.RingGeometry(1.375, 1.402, 64);
  const lowerTrimMat = new THREE.MeshStandardMaterial({
    color: 0x997740,
    roughness: 0.46,
    metalness: 0.62,
  });
  const lowerTrim = new THREE.Mesh(lowerTrimGeom, lowerTrimMat);
  lowerTrim.rotation.x = -Math.PI / 2;
  lowerTrim.position.y = -0.102;
  group.add(lowerTrim);
  disposables.geometries.push(lowerTrimGeom);
  disposables.materials.push(lowerTrimMat);

  // Glowing Titan rune overlay on the top face (dynamically tinted by active lighting preset)
  const runeGlowMats = [];
  if (runeTex) {
    const runeDiscGeom = new THREE.CircleGeometry(1.235, 72);
    const runeDiscMat = new THREE.MeshBasicMaterial({
      map: runeTex,
      color: initialColor,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    });
    const runeDisc = new THREE.Mesh(runeDiscGeom, runeDiscMat);
    runeDisc.rotation.x = -Math.PI / 2;
    runeDisc.position.y = 0.0025;
    group.add(runeDisc);
    disposables.geometries.push(runeDiscGeom);
    disposables.materials.push(runeDiscMat);
    runeGlowMats.push(runeDiscMat);
  }

  // Subtle hovering concentric arcane rune halo floating slightly above the stone rim
  const haloGroup = new THREE.Group();
  haloGroup.position.y = 0.026;
  const outerHaloGeom = new THREE.RingGeometry(1.19, 1.225, 72);
  const outerHaloMat = new THREE.MeshBasicMaterial({
    color: initialColor,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const outerHalo = new THREE.Mesh(outerHaloGeom, outerHaloMat);
  outerHalo.rotation.x = -Math.PI / 2;
  haloGroup.add(outerHalo);
  disposables.geometries.push(outerHaloGeom);
  disposables.materials.push(outerHaloMat);
  runeGlowMats.push(outerHaloMat);

  const innerHaloGeom = new THREE.RingGeometry(0.84, 0.858, 64);
  const innerHaloMat = new THREE.MeshBasicMaterial({
    color: initialColor,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const innerHalo = new THREE.Mesh(innerHaloGeom, innerHaloMat);
  innerHalo.rotation.x = -Math.PI / 2;
  innerHalo.position.y = -0.012;
  haloGroup.add(innerHalo);
  disposables.geometries.push(innerHaloGeom);
  disposables.materials.push(innerHaloMat);
  runeGlowMats.push(innerHaloMat);

  group.add(haloGroup);

  function setAccentColor(color) {
    for (const mat of runeGlowMats) {
      if (typeof color === 'number') mat.color.setHex(color);
      else mat.color.set(color);
    }
  }

  function update(dt) {
    haloGroup.rotation.y += dt * 0.14;
  }

  function dispose() {
    for (const g of disposables.geometries) g.dispose();
    for (const m of disposables.materials) m.dispose();
    for (const t of disposables.textures) t.dispose();
  }

  return { group, setAccentColor, update, dispose };
}

async function resolveM2Tex2Materials(gltf, model, THREE) {
  if (!gltf?.parser || !model) return;
  const texIndices = new Set();
  const matsWithTex2 = [];
  model.traverse(node => {
    if (!node.isMesh) return;
    const mats = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of mats) {
      const m2Tex2 = mat?.userData?.m2Tex2;
      if (m2Tex2 && Number.isInteger(m2Tex2.index) && m2Tex2.index >= 0) {
        texIndices.add(m2Tex2.index);
        matsWithTex2.push(mat);
      }
    }
  });
  if (!texIndices.size) return;
  const texByIdx = new Map();
  await Promise.all([...texIndices].map(async idx => {
    try {
      const tex = await gltf.parser.getDependency('texture', idx);
      if (tex) {
        if ('colorSpace' in tex && THREE.SRGBColorSpace) {
          tex.colorSpace = THREE.SRGBColorSpace;
        }
        tex.needsUpdate = true;
        texByIdx.set(idx, tex);
      }
    } catch {
      // Non-fatal: fall back to base texture if secondary texture fails to decode
    }
  }));
  for (const mat of matsWithTex2) {
    const tex = texByIdx.get(mat.userData.m2Tex2.index);
    if (tex) {
      mat.userData._m2Tex2Map = tex;
    }
  }
}

function applyRimShader(mat, THREE, rimHex, { includeRim = true } = {}) {
  if (!mat || mat.userData._wowRimInjected || !(mat instanceof THREE.MeshStandardMaterial)) return;
  const m2Tex2Info = mat.userData?.m2Tex2;
  const m2Tex2Map = mat.userData?._m2Tex2Map || null;
  const hasTex2 = Boolean(m2Tex2Info && m2Tex2Map);
  if (!includeRim && !hasTex2) return;

  mat.userData._wowRimInjected = true;
  const uniforms = {
    uRimStrength: { value: 0.0 },
    uRimColor: { value: new THREE.Color(rimHex || 0xf5c14a) },
    uCelStrength: { value: 0.0 },
    uSplashFactor: { value: 0.0 },
  };
  if (includeRim) {
    mat.userData._wowRimUniforms = uniforms;
  }
  const tex2Coord = hasTex2 && m2Tex2Info.texCoord === 1 ? 1 : 0;
  const tex2Scale = hasTex2 ? (Number(m2Tex2Info.scale) || 1.0) : 1.0;
  const tex2Alpha = hasTex2 && m2Tex2Info.alpha === false ? 0.0 : 1.0;
  const cacheTag = `wow_${includeRim ? 'rim' : 'norim'}_${hasTex2 ? `t2uv${tex2Coord}` : 'not2'}`;
  mat.customProgramCacheKey = () => cacheTag;

  mat.onBeforeCompile = shader => {
    if (includeRim) {
      shader.uniforms.uRimStrength = uniforms.uRimStrength;
      shader.uniforms.uRimColor = uniforms.uRimColor;
      shader.uniforms.uCelStrength = uniforms.uCelStrength;
      shader.uniforms.uSplashFactor = uniforms.uSplashFactor;
    }
    if (hasTex2) {
      shader.uniforms.uM2Tex2 = { value: m2Tex2Map };
      shader.uniforms.uM2Tex2Scale = { value: tex2Scale };
      shader.uniforms.uM2Tex2Alpha = { value: tex2Alpha };
      const uv1Decl = tex2Coord === 1
        ? '#ifndef USE_UV1\n  attribute vec2 uv1;\n#endif\n'
        : '';
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>\n${uv1Decl}varying vec2 vM2Uv2;`,
        )
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>\nvM2Uv2 = ${tex2Coord === 1 ? 'uv1' : 'uv'};`,
        );
    }

    let frag = shader.fragmentShader;
    const commonDecls = [];
    if (includeRim) {
      commonDecls.push(
        'uniform float uRimStrength;',
        'uniform vec3 uRimColor;',
        'uniform float uCelStrength;',
        'uniform float uSplashFactor;',
      );
    }
    if (hasTex2) {
      commonDecls.push(
        'uniform sampler2D uM2Tex2;',
        'uniform float uM2Tex2Scale;',
        'uniform float uM2Tex2Alpha;',
        'varying vec2 vM2Uv2;',
      );
    }
    frag = frag.replace('#include <common>', `#include <common>\n${commonDecls.join('\n')}`);

    if (hasTex2) {
      frag = frag
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          vec4 m2T2Sample = texture2D(uM2Tex2, vM2Uv2);
          vec3 m2T2Rgb = min(m2T2Sample.rgb * uM2Tex2Scale, vec3(1.5));
          diffuseColor.rgb *= m2T2Rgb;
          if (uM2Tex2Alpha > 0.5) {
            diffuseColor.a *= clamp(m2T2Sample.a * uM2Tex2Scale, 0.0, 1.0);
          }`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          totalEmissiveRadiance *= m2T2Rgb;`,
        );
    }

    if (includeRim) {
      frag = frag.replace(
        '#include <dithering_fragment>',
        `if (uCelStrength > 0.01) {
          float lum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
          float stepped = floor(lum * 4.5 + 0.25) / 4.5;
          // Preserve deep dark metal/armor contrast instead of lifting dark steel to washed-out pastel
          float celWeight = uCelStrength * 0.38 * smoothstep(0.02, 0.14, lum);
          float boost = lum > 0.001 ? mix(1.0, clamp(stepped / lum, 0.72, 1.24), celWeight) : 1.0;
          gl_FragColor.rgb *= boost;
        }
        if (uSplashFactor > 0.01) {
          // Borderlands Graphic-Novel Comic Treatment: lifted midtone readability, vivid color pop,
          // crisp shadow pen crosshatching, and subtle interior grazing ink crease
          float sLum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
          vec3 lifted = mix(gl_FragColor.rgb, pow(max(gl_FragColor.rgb, vec3(0.0001)), vec3(0.84)) * 1.16, 0.62 * uSplashFactor);
          float lLum = dot(lifted, vec3(0.299, 0.587, 0.114));
          // Graphic-novel saturation punch
          vec3 comicRgb = mix(vec3(lLum), lifted, 1.0 + 0.24 * uSplashFactor);
          // Subtle diagonal hand-inked crosshatch lines strictly in deep shadows
          float shadowMask = (1.0 - smoothstep(0.07, 0.25, sLum)) * smoothstep(0.015, 0.05, sLum);
          float h1 = sin((gl_FragCoord.x + gl_FragCoord.y) * 1.25);
          float h2 = sin((gl_FragCoord.x - gl_FragCoord.y * 0.85) * 1.15);
          float hatch = smoothstep(0.45, 0.88, h1) * 0.65 + smoothstep(0.62, 0.94, h2) * 0.35;
          comicRgb *= 1.0 - (shadowMask * hatch * 0.28 * uSplashFactor);
          // Subtle interior hand-inked grazing crease (gives facial features & armor seams Borderlands pen weight)
          vec3 sNrm = normalize(normal);
          vec3 sView = normalize(vViewPosition);
          float ndv = clamp(abs(dot(sNrm, sView)), 0.0, 1.0);
          float innerInk = smoothstep(0.14, 0.24, ndv) * (1.0 - smoothstep(0.24, 0.34, ndv));
          comicRgb *= 1.0 - (innerInk * 0.22 * uSplashFactor);
          gl_FragColor.rgb = comicRgb;
        }
        if (uRimStrength > 0.01) {
          vec3 nrm = normalize(normal);
          vec3 viewDir = normalize(vViewPosition);
          float rimPow = mix(2.8, 2.2, uSplashFactor);
          float fresnel = pow(1.0 - clamp(abs(dot(nrm, viewDir)), 0.0, 1.0), rimPow);
          gl_FragColor.rgb += uRimColor * fresnel * uRimStrength * gl_FragColor.a;
        }
        #include <dithering_fragment>`,
      );
    }
    shader.fragmentShader = frag;
  };
  mat.needsUpdate = true;
}

function findMatchingClip(clips, preferredNames) {
  if (!clips?.length) return null;
  for (const name of preferredNames) {
    if (!name) continue;
    const low = String(name).toLowerCase();
    const exact = clips.find(c => c.name.toLowerCase() === low);
    if (exact) return exact;
    const partial = clips.find(c => c.name.toLowerCase().includes(low));
    if (partial) return partial;
  }
  return null;
}

function pickPreferredClip(clips, preferredNames) {
  if (!clips?.length) return null;
  return findMatchingClip(clips, preferredNames) || clips[0];
}

export const DEFAULT_TURNTABLE_CLIPS = ['ready', 'stand', 'idle'];

export function pickDefaultTurntableClip(clips) {
  return pickPreferredClip(clips, DEFAULT_TURNTABLE_CLIPS);
}

function formatRulerMeters(m) {
  if (!Number.isFinite(m) || m <= 0) return '0m';
  if (m >= 1000) return `${(m / 1000).toFixed(m >= 10000 ? 0 : 1)}km`;
  if (m >= 100) return `${Math.round(m)}m`;
  if (m >= 10) return `${Number(m.toFixed(1))}m`;
  return `${Number(m.toFixed(m < 1 ? 2 : 1))}m`;
}

function pickRulerStep(maxMeters) {
  const candidates = [0.25, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000];
  for (const step of candidates) {
    const count = maxMeters / step;
    if (count >= 2.5 && count <= 6.5) return step;
  }
  return Math.max(1, Math.pow(10, Math.floor(Math.log10(Math.max(1, maxMeters))) - 1) * 2);
}

// 3D Studio Height Ruler Backdrop rendered behind side-by-side Compare Mode models
function createCompareHeightRuler(THREE) {
  if (typeof document === 'undefined' || !THREE.CanvasTexture || !THREE.PlaneGeometry) {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const geometry = new THREE.PlaneGeometry(1, 1);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'CompareHeightRuler';
  mesh.renderOrder = -2;
  mesh.frustumCulled = false;

  const group = new THREE.Group();
  group.name = 'CompareHeightRulerGroup';
  group.visible = false;
  group.add(mesh);

  function update({
    totalW = 3.2,
    maxWorldY = 2.35,
    maxMeters = 2.5,
    primaryWorldY = 2.0,
    compareWorldY = 2.0,
    primaryMeters = 2.0,
    compareMeters = 2.0,
    zBack = -1.2,
    isCapped = false,
  } = {}) {
    const planeW = Math.max(2.6, totalW * 1.18);
    const padTopWorld = maxWorldY * 0.12;
    const planeH = Math.max(0.8, maxWorldY + padTopWorld);
    mesh.scale.set(planeW, planeH, 1);
    mesh.position.set(0, planeH * 0.5, zBack);

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle studio backdrop vignette so horizontal meter ticks read clearly on any chamber
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, 'rgba(12, 10, 24, 0.0)');
    bgGrad.addColorStop(0.15, 'rgba(12, 10, 24, 0.16)');
    bgGrad.addColorStop(0.92, 'rgba(12, 10, 24, 0.22)');
    bgGrad.addColorStop(1, 'rgba(12, 10, 24, 0.0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(48, 0, w - 96, h);

    const worldYToCanvasY = (wy) => h - 10 - (wy / planeH) * (h - 20);
    const metersPerWorld = maxMeters / Math.max(0.05, maxWorldY);
    const maxTickMeters = maxMeters * 1.06;
    const step = pickRulerStep(maxTickMeters);

    // Ground 0m baseline
    const baseY = worldYToCanvasY(0);
    ctx.strokeStyle = 'rgba(245, 200, 105, 0.42)';
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(64, baseY);
    ctx.lineTo(w - 64, baseY);
    ctx.stroke();

    // Horizontal metric grid ticks
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    for (let m = step; m <= maxTickMeters + 1e-6; m += step) {
      const wy = m / metersPerWorld;
      const cy = worldYToCanvasY(wy);
      if (cy < 20 || cy > h - 18) continue;
      ctx.strokeStyle = 'rgba(226, 214, 245, 0.18)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(96, cy);
      ctx.lineTo(w - 96, cy);
      ctx.stroke();

      const label = formatRulerMeters(m);
      ctx.fillStyle = 'rgba(232, 224, 248, 0.65)';
      ctx.textAlign = 'right';
      ctx.fillText(label, 86, cy);
      ctx.textAlign = 'left';
      ctx.fillText(label, w - 86, cy);
    }

    // Primary model (left, gold) & Compare model (right, ice-blue) top callout markers
    const drawMarker = (wy, meters, color, side) => {
      const cy = clamp(worldYToCanvasY(wy), 22, h - 18);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(96, cy);
        ctx.lineTo(w * 0.48, cy);
      } else {
        ctx.moveTo(w * 0.52, cy);
        ctx.lineTo(w - 96, cy);
      }
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.font = '700 20px system-ui, -apple-system, sans-serif';
      const tag = formatRulerMeters(meters);
      if (side === 'left') {
        ctx.textAlign = 'left';
        ctx.fillText(tag, 102, Math.max(24, cy - 14));
      } else {
        ctx.textAlign = 'right';
        ctx.fillText(tag, w - 102, Math.max(24, cy - 14));
      }
    };

    if (!isCapped) {
      drawMarker(primaryWorldY, primaryMeters, 'rgba(245, 198, 92, 0.88)', 'left');
      drawMarker(compareWorldY, compareMeters, 'rgba(104, 211, 255, 0.88)', 'right');
    } else {
      // When fitted-capped, still mark each model's visual crown cleanly with its true height label
      drawMarker(primaryWorldY, primaryMeters, 'rgba(245, 198, 92, 0.85)', 'left');
      drawMarker(compareWorldY, compareMeters, 'rgba(104, 211, 255, 0.85)', 'right');
      ctx.fillStyle = 'rgba(245, 198, 92, 0.72)';
      ctx.font = '600 16px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FITTED VISUAL RATIO (NOT 1:1)', w * 0.5, 22);
    }

    texture.needsUpdate = true;
  }

  function setVisible(flag) {
    group.visible = Boolean(flag);
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
    texture.dispose();
  }

  return { group, update, setVisible, dispose };
}

export async function createBoss3DStage(container, options = {}) {
  const THREE = await load3DEngine();
  const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 250);
  camera.position.set(0, 1.4, 4.2);
  let viewOffsetX = 0;
  let viewOffsetY = 0;

  function applyCameraViewOffset(w, h) {
    const safeW = Math.max(1, Math.round(w));
    const safeH = Math.max(1, Math.round(h));
    if (Math.abs(viewOffsetX) > 1e-4 || Math.abs(viewOffsetY) > 1e-4) {
      camera.setViewOffset(
        safeW,
        safeH,
        Math.round(viewOffsetX * safeW),
        Math.round(viewOffsetY * safeH),
        safeW,
        safeH,
      );
    } else {
      camera.clearViewOffset();
    }
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    throw new Error(`WebGL unavailable: ${error?.message || error}`);
  }
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const bloomRenderer = createTransparentBloomRenderer(THREE, renderer);

  const canvas = renderer.domElement;
  canvas.className = 'boss-3d-canvas';
  let contextLost = false;
  const handleContextLost = event => {
    event.preventDefault();
    if (disposed || contextLost) return;
    contextLost = true;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    options.onContextChange?.(true);
  };
  const handleContextRestored = () => {
    if (disposed || !contextLost) return;
    contextLost = false;
    if (!suspended && !rafId) {
      clock.getDelta();
      tick();
    } else {
      renderFrame();
    }
    options.onContextChange?.(false);
  };
  canvas.addEventListener('webglcontextlost', handleContextLost, false);
  canvas.addEventListener('webglcontextrestored', handleContextRestored, false);
  container.innerHTML = '';
  container.appendChild(canvas);

  const controls = new THREE.OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.enablePan = true;
  controls.minDistance = 0.8;
  controls.maxDistance = 14;
  controls.maxPolarAngle = Math.PI * 0.92;
  controls.autoRotate = Boolean(options.turntable) && !reducedMotion;
  controls.autoRotateSpeed = 1.35;

  function normalizeLightingKey(key) {
    const clean = String(key || '').trim().toLowerCase();
    if (clean === 'off' || clean === 'none' || clean === 'neutral') return 'neutral';
    return LIGHTING_PRESETS[clean] ? clean : null;
  }

  // Neutral studio lighting rig (defaults to Azeroth Gold neutral white key)
  const initialLightingKey = normalizeLightingKey(options.lighting) || 'gold';
  const initialPreset = LIGHTING_PRESETS[initialLightingKey] || LIGHTING_PRESETS.gold;
  const ambient = new THREE.AmbientLight(initialPreset.ambient, initialPreset.ambientIntensity);
  const hemi = new THREE.HemisphereLight(initialPreset.hemiSky, initialPreset.hemiGround, initialPreset.hemiIntensity);
  const keyLight = new THREE.DirectionalLight(initialPreset.keyColor, initialPreset.keyIntensity);
  keyLight.position.set(3.8, 6.2, 5.4);
  const fillLight = new THREE.DirectionalLight(initialPreset.fillColor, initialPreset.fillIntensity);
  fillLight.position.set(-4.5, 2.8, 3.2);
  const rimLight = new THREE.DirectionalLight(initialPreset.rimColor, initialPreset.rimIntensity);
  rimLight.position.set(-2.2, 4.4, -5.2);
  scene.add(ambient, hemi, keyLight, fillLight, rimLight);

  const loader = new THREE.GLTFLoader();
  if (THREE.MeshoptDecoder) {
    loader.setMeshoptDecoder(THREE.MeshoptDecoder);
  }

  // AAA 3D Plinth System ('none' | 'simple' with 9 finishes | 'themed' with 29 Blizzard M2s + 3 GLSL shaders)
  const initialPlinthMode = options.pedestal === false
    ? 'none'
    : (['none', 'simple', 'themed'].includes(options.plinthMode) ? options.plinthMode : 'themed');
  const initialSimpleFinish = SIMPLE_FINISH_BY_ID.has(options.plinthSimpleFinish)
    ? options.plinthSimpleFinish
    : 'lighting';
  const initialPlinthTheme = options.plinthTheme && options.plinthTheme !== 'auto' && THEMED_PLINTH_BY_ID.has(options.plinthTheme)
    ? options.plinthTheme
    : 'auto';

  let plinthMode = initialPlinthMode;
  let plinthModeExplicit = Boolean(options.plinthMode) || options.pedestal === false;
  let plinthSimpleFinish = initialSimpleFinish;
  let plinthThemeSelection = initialPlinthTheme;
  let resolvedAutoPlinth = { mode: 'themed', plinthId: 'titan-sanctuary' };
  let activeThemedPlinthId = initialPlinthTheme === 'auto' ? 'titan-sanctuary' : initialPlinthTheme;
  let plinthAllowedInTransparent = Boolean(options.plinthInTransparent);

  const pedestal = createPlinthController(THREE, {
    loader,
    initialMode: plinthMode,
    initialSimpleFinish: plinthSimpleFinish,
    initialThemedId: activeThemedPlinthId,
    initialAccentColor: initialPreset.pedestalColor,
    enableUplight: true,
  });
  if (initialLightingKey === 'neutral') {
    pedestal.setUplightEnabled(false);
  }
  const pedestalGroup = pedestal.group;
  let pedestalEnabled = options.pedestal !== false;
  pedestalGroup.visible = pedestalEnabled && plinthMode !== 'none' && (!options.transparent || plinthAllowedInTransparent);
  scene.add(pedestalGroup);

  let comparePedestal = null;

  let disposed = false;
  let suspended = false;
  let rafId = 0;
  let rootGroup = null;
  let mixer = null;
  let mixerFinishedHandler = null;
  let clips = [];
  let activeAction = null;
  let activeClipName = '';
  let paused = false;
  let timeScale = 1;
  let styleMode = options.styleMode || 'classic'; // 'classic' | 'comic' | 'wireframe'
  let lightingKey = initialLightingKey;
  let lastColoredLighting = initialLightingKey !== 'neutral' ? initialLightingKey : 'gold';
  let activeBackdropTheme = null;
  let userExplicitLighting = initialLightingKey === 'neutral';
  let userExplicitNeutral = initialLightingKey === 'neutral';
  let transparentMode = Boolean(options.transparent);
  let particlesEnabled = options.particles !== false;
  let particleSystem = null;
  let billboardController = null;
  let physicsSystem = null;
  let companionMixer = null;
  let companionAction = null;
  let companionParticleSystem = null;
  let companionBillboardController = null;
  let outlineMeshes = [];
  let rimMaterials = [];
  let baseMaterials = [];

  // Compare-mode secondary model state
  let compareGroup = null;
  let compareMixer = null;
  let compareAction = null;
  let compareClips = [];
  let compareEntry = null;
  let compareParticleSystem = null;
  let compareBillboardController = null;
  let comparePhysicsSystem = null;
  let compareOutlineMeshes = [];
  let compareRimMaterials = [];
  let compareBaseMaterials = [];
  let compareRawHeight = 2.0;
  let compareMeshHeight = 2.0;
  let compareNormSize = new THREE.Vector3(1.2, 2.15, 1.2);
  let compareNormCenter = new THREE.Vector3(0, 1.05, 0);
  let compareFootSpan = 1.0;
  let compareScaleMode = 'auto'; // 'auto' | 'true' | 'fitted'
  let compareHeightSource = 'encounter'; // 'encounter' | 'natural'
  let compareRulerVisible = true;
  const compareHeightRuler = createCompareHeightRuler(THREE);
  if (compareHeightRuler) {
    scene.add(compareHeightRuler.group);
  }

  function renderFrame() {
    if (disposed || contextLost) return;
    let appliedRoll = 0;
    if (Math.abs(currentSplashRoll) > 0.0004) {
      appliedRoll = currentSplashRoll;
      camera.rotateZ(appliedRoll);
      camera.updateMatrixWorld(true);
    }
    if (bloomRenderer) {
      bloomRenderer.setEnabled(styleMode !== 'wireframe' || currentSilhouetteFactor > 0.001);
      bloomRenderer.render(scene, camera);
    } else {
      renderer.render(scene, camera);
    }
    if (appliedRoll !== 0) {
      camera.rotateZ(-appliedRoll);
      camera.updateMatrixWorld(true);
    }
  }
  let compareLoadToken = 0;
  let primaryRawHeight = 2.0;
  let primaryMeshHeight = 2.0;
  let primaryFootSpan = 1.0;
  let primaryNormSize = new THREE.Vector3(1.2, 2.15, 1.2);
  let primaryNormCenter = new THREE.Vector3(0, 1.05, 0);
  let primaryPedestalScale = new THREE.Vector3(1, 1, 1);

  let defaultCamPos = new THREE.Vector3(0, 1.4, 4.0);
  let defaultTarget = new THREE.Vector3(0, 0.95, 0);
  let defaultYaw = 0.14;
  let defaultPitch = 0.08;
  let defaultDist = 4.0;
  let activeCameraPreset = 'full';
  let cameraTween = null;

  // Smooth lighting color interpolation targets for backdrop theme transitions
  const lightTargets = {
    ambient: new THREE.Color(initialPreset.ambient),
    hemiSky: new THREE.Color(initialPreset.hemiSky),
    key: new THREE.Color(initialPreset.keyColor),
    rim: new THREE.Color(initialPreset.rimColor),
    pedestal: new THREE.Color(initialPreset.pedestalColor),
    pedestalCurrent: new THREE.Color(initialPreset.pedestalColor),
    lerping: false,
  };
  const tmpColor = new THREE.Color();

  let splashTimer = 0;
  let splashActive = false;
  let splashAutoIntro = false;
  let splashReturnStyle = styleMode || 'classic';
  let splashReturnTurntable = controls.autoRotate;
  let splashEndCallback = null;
  let splashInteractCleanup = null;
  let splashRollTarget = 0;
  let currentSplashRoll = 0;
  let splashUserMoved = false;
  let splashPoseOverride = null;
  let activeSplashFraming = null;
  let lastSplashSettledBounds = null;
  let styleTween = null;
  let currentComicFactor = styleMode === 'comic' ? 1 : 0;
  let currentRimStrength = styleMode === 'comic' ? 0.28 : (styleMode === 'wireframe' ? 0.0 : 0.16);
  let silhouetteActive = Boolean(options.silhouette);
  let currentSilhouetteFactor = silhouetteActive ? 1 : 0;
  let silhouetteTween = null;
  if (bloomRenderer && currentSilhouetteFactor > 0) {
    bloomRenderer.setSilhouette(currentSilhouetteFactor);
  }
  let clipGroundTimer = 0;
  let currentEntry = null;
  let loadToken = 0;
  const clock = new THREE.Clock();

  const onStateChange = typeof options.onStateChange === 'function' ? options.onStateChange : null;

  function emitState() {
    if (!onStateChange || disposed) return;
    const duration = activeAction?.getClip()?.duration || 0;
    const time = activeAction ? (activeAction.time % Math.max(duration, 0.0001)) : 0;
    onStateChange({
      clips: clips.map(c => ({ name: c.name, duration: c.duration })),
      activeClip: activeClipName,
      paused,
      time,
      duration,
      timeScale,
      styleMode,
      silhouette: silhouetteActive,
      lighting: lightingKey,
      colorLighting: lightingKey !== 'neutral',
      transparent: transparentMode,
      turntable: controls.autoRotate,
      particlesEnabled,
      emitterCount: (particleSystem?.emitterCount || 0) + (companionParticleSystem?.emitterCount || 0) + (compareParticleSystem?.emitterCount || 0),
      cameraPreset: activeCameraPreset,
      comparing: Boolean(compareGroup),
      splashing: splashActive,
      splashBounds: splashActive ? lastSplashSettledBounds : null,
      plinthMode,
      plinthEffectiveMode: getEffectivePlinthMode(),
      plinthSimpleFinish,
      plinthTheme: plinthThemeSelection,
      plinthActiveThemedId: activeThemedPlinthId,
      plinthAutoMatch: resolvedAutoPlinth,
    });
  }

  function parseThemeColor(val) {
    if (val == null || val === '') return null;
    try {
      const c = new THREE.Color();
      if (typeof val === 'number') c.setHex(val);
      else c.set(String(val));
      return c;
    } catch {
      return null;
    }
  }

  function computeCombinedLightTargets({ snap = false } = {}) {
    const preset = LIGHTING_PRESETS[lightingKey] || LIGHTING_PRESETS.gold;
    const isNeutral = lightingKey === 'neutral' || Boolean(preset.neutral);
    const theme = !isNeutral && activeBackdropTheme && !activeBackdropTheme.isTransparent ? activeBackdropTheme : null;

    const targetAmbient = new THREE.Color(preset.ambient);
    const targetHemiSky = new THREE.Color(preset.hemiSky);
    const targetKey = new THREE.Color(preset.keyColor);
    const targetRim = new THREE.Color(preset.rimColor);
    const targetPedestal = new THREE.Color(preset.pedestalColor);

    if (theme) {
      // Blend conservatively (25-35%) with clean neutral/preset lighting so models stay crisp & accurate
      const keyBlend = userExplicitLighting ? 0.2 : 0.28;
      const rimBlend = userExplicitLighting ? 0.24 : 0.35;
      const ambBlend = userExplicitLighting ? 0.2 : 0.28;

      const themeKey = parseThemeColor(theme.keyColor);
      if (themeKey) targetKey.lerp(themeKey, keyBlend);

      const themeRim = parseThemeColor(theme.rimColor);
      if (themeRim) targetRim.lerp(themeRim, rimBlend);

      const themeAmbient = parseThemeColor(theme.ambientColor);
      if (themeAmbient) {
        targetAmbient.lerp(themeAmbient, ambBlend);
        targetHemiSky.lerp(themeAmbient, ambBlend * 0.45);
      }

      const themeGlow = parseThemeColor(theme.pedestalGlow);
      if (themeGlow) {
        if (userExplicitLighting) {
          targetPedestal.lerp(themeGlow, 0.55);
        } else {
          targetPedestal.copy(themeGlow);
        }
      }
    }

    ambient.intensity = theme?.isLight ? preset.ambientIntensity * 1.06 : preset.ambientIntensity;
    hemi.groundColor.setHex(preset.hemiGround);
    hemi.intensity = preset.hemiIntensity;
    keyLight.intensity = preset.keyIntensity;
    fillLight.color.setHex(preset.fillColor);
    fillLight.intensity = preset.fillIntensity;
    rimLight.intensity = preset.rimIntensity;

    // Disable colored plinth bounce uplight when colour lighting is turned off
    pedestal.setUplightEnabled(!isNeutral);
    comparePedestal?.setUplightEnabled(false);

    lightTargets.ambient.copy(targetAmbient);
    lightTargets.hemiSky.copy(targetHemiSky);
    lightTargets.key.copy(targetKey);
    lightTargets.rim.copy(targetRim);
    lightTargets.pedestal.copy(targetPedestal);

    if (snap || reducedMotion) {
      ambient.color.copy(targetAmbient);
      hemi.color.copy(targetHemiSky);
      keyLight.color.copy(targetKey);
      rimLight.color.copy(targetRim);
      lightTargets.pedestalCurrent.copy(targetPedestal);
      pedestal.setAccentColor(targetPedestal);
      comparePedestal?.setAccentColor(targetPedestal);
      lightTargets.lerping = false;
    } else {
      lightTargets.lerping = true;
    }

    const effectiveRimStrength = isNeutral ? (styleMode === 'comic' ? currentRimStrength * 0.45 : 0) : currentRimStrength;
    const rimHex = targetRim.getHex();
    for (const mat of rimMaterials) {
      if (mat.userData._wowRimUniforms) {
        mat.userData._wowRimUniforms.uRimColor.value.copy(targetRim);
        mat.userData._wowRimUniforms.uRimStrength.value = effectiveRimStrength;
      }
    }
    for (const mat of compareRimMaterials) {
      if (mat.userData._wowRimUniforms) {
        mat.userData._wowRimUniforms.uRimColor.value.copy(targetRim);
        mat.userData._wowRimUniforms.uRimStrength.value = effectiveRimStrength;
      }
    }
    particleSystem?.setAuraColor(rimHex, preset.fillColor);
    companionParticleSystem?.setAuraColor(rimHex, preset.fillColor);
    compareParticleSystem?.setAuraColor(rimHex, preset.fillColor);
    if (!bloomRenderer && currentSilhouetteFactor > 0.001) {
      applySilhouetteVisuals(currentSilhouetteFactor);
    }
  }

  function applyLighting(key, { fromModelLoad = false } = {}) {
    const resolved = normalizeLightingKey(key) || 'gold';
    lightingKey = resolved;
    if (resolved !== 'neutral') {
      lastColoredLighting = resolved;
    }
    if (!fromModelLoad) {
      userExplicitLighting = true;
      userExplicitNeutral = resolved === 'neutral';
    }
    computeCombinedLightTargets({ snap: fromModelLoad });
    emitState();
  }

  function setColorLighting(enabled) {
    if (enabled) {
      applyLighting(lastColoredLighting || 'gold');
    } else {
      applyLighting('neutral');
    }
  }

  function toggleColorLighting() {
    setColorLighting(lightingKey === 'neutral');
  }

  function setBackdropTheme(backdrop, { snap = false } = {}) {
    activeBackdropTheme = backdrop && typeof backdrop === 'object' ? backdrop : null;
    computeCombinedLightTargets({ snap });
  }

  function applyStyleVisuals(comicFactor, rimStrength) {
    currentComicFactor = clamp(comicFactor, 0, 1);
    currentRimStrength = Math.max(0, rimStrength);
    const showOutline = currentComicFactor > 0.008;
    for (const outline of outlineMeshes) {
      outline.visible = showOutline;
      const mat = outline.material;
      if (mat?.uniforms?.uThickness) {
        const base = mat.userData?._baseThickness ?? 0.012;
        mat.uniforms.uThickness.value = base * currentComicFactor;
      }
    }
    for (const outline of compareOutlineMeshes) {
      outline.visible = showOutline;
      const mat = outline.material;
      if (mat?.uniforms?.uThickness) {
        const base = mat.userData?._baseThickness ?? 0.012;
        mat.uniforms.uThickness.value = base * currentComicFactor;
      }
    }
    const isNeutralLight = lightingKey === 'neutral';
    const baseRimStrength = isNeutralLight ? (styleMode === 'comic' ? currentRimStrength * 0.45 : 0) : currentRimStrength;
    const effectiveRimStrength = splashActive
      ? Math.max(baseRimStrength, 0.46 * currentComicFactor)
      : baseRimStrength;
    const splashFactorVal = splashActive ? currentComicFactor : 0;
    for (const mat of rimMaterials) {
      const u = mat.userData._wowRimUniforms;
      if (u) {
        u.uRimStrength.value = effectiveRimStrength;
        u.uCelStrength.value = currentComicFactor;
        if (u.uSplashFactor) u.uSplashFactor.value = splashFactorVal;
      }
    }
    for (const mat of compareRimMaterials) {
      const u = mat.userData._wowRimUniforms;
      if (u) {
        u.uRimStrength.value = baseRimStrength;
        u.uCelStrength.value = currentComicFactor;
        if (u.uSplashFactor) u.uSplashFactor.value = 0;
      }
    }
  }

  function applyStyleMode(mode, { animate = false, duration = 0.56, fromSplash = false } = {}) {
    styleMode = ['classic', 'comic', 'wireframe'].includes(mode) ? mode : 'classic';
    if (splashActive && !fromSplash) {
      splashReturnStyle = styleMode;
    }
    const isComic = styleMode === 'comic';
    const isWire = styleMode === 'wireframe';
    for (const mat of baseMaterials) {
      if ('wireframe' in mat) mat.wireframe = isWire;
    }
    for (const mat of compareBaseMaterials) {
      if ('wireframe' in mat) mat.wireframe = isWire;
    }
    const targetComic = isComic ? 1 : 0;
    const targetRim = isComic ? 0.28 : (isWire ? 0.0 : 0.16);
    if (
      animate
      && !reducedMotion
      && duration > 0
      && (Math.abs(currentComicFactor - targetComic) > 0.005 || Math.abs(currentRimStrength - targetRim) > 0.005)
    ) {
      styleTween = {
        elapsed: 0,
        duration,
        startComic: currentComicFactor,
        endComic: targetComic,
        startRim: currentRimStrength,
        endRim: targetRim,
      };
    } else {
      styleTween = null;
      applyStyleVisuals(targetComic, targetRim);
    }
    emitState();
  }

  function applySilhouetteVisuals(factor) {
    currentSilhouetteFactor = clamp(factor, 0, 1);
    if (bloomRenderer) {
      bloomRenderer.setSilhouette(currentSilhouetteFactor);
      return;
    }
    // Fallback when HalfFloat bloom FBO is unavailable (WebGL1 / legacy GPUs):
    // scale lights, emissives, rim, and unlit colors so the model still renders pitch black.
    const keep = 1 - currentSilhouetteFactor;
    const preset = LIGHTING_PRESETS[lightingKey] || LIGHTING_PRESETS.gold;
    const isLight = activeBackdropTheme?.isLight;
    ambient.intensity = (isLight ? preset.ambientIntensity * 1.06 : preset.ambientIntensity) * keep;
    hemi.intensity = preset.hemiIntensity * keep;
    keyLight.intensity = preset.keyIntensity * keep;
    fillLight.intensity = preset.fillIntensity * keep;
    rimLight.intensity = preset.rimIntensity * keep;
    for (const mat of baseMaterials) {
      if (typeof mat.emissiveIntensity === 'number') {
        if (mat.userData._silBaseEmissive === undefined) {
          mat.userData._silBaseEmissive = mat.emissiveIntensity;
        }
        mat.emissiveIntensity = mat.userData._silBaseEmissive * keep;
      }
      if (mat.isMeshBasicMaterial && mat.color) {
        if (!mat.userData._silBaseColor) {
          mat.userData._silBaseColor = mat.color.clone();
        }
        mat.color.copy(mat.userData._silBaseColor).multiplyScalar(keep);
      }
    }
    for (const mat of rimMaterials) {
      if (mat.userData._wowRimUniforms) {
        const baseRim = lightingKey === 'neutral'
          ? (styleMode === 'comic' ? currentRimStrength * 0.45 : 0)
          : currentRimStrength;
        mat.userData._wowRimUniforms.uRimStrength.value = baseRim * keep;
      }
    }
  }

  function setSilhouette(enabled, { animate = false, duration = 0.34 } = {}) {
    silhouetteActive = Boolean(enabled);
    const target = silhouetteActive ? 1 : 0;
    if (
      animate
      && !reducedMotion
      && duration > 0
      && Math.abs(currentSilhouetteFactor - target) > 0.005
    ) {
      silhouetteTween = {
        elapsed: 0,
        duration,
        start: currentSilhouetteFactor,
        end: target,
      };
    } else {
      silhouetteTween = null;
      applySilhouetteVisuals(target);
    }
    emitState();
  }

  function getEffectivePlinthMode() {
    if (!pedestalEnabled) return 'none';
    if (plinthModeExplicit) return plinthMode;
    return resolvedAutoPlinth?.mode || plinthMode || 'themed';
  }

  function syncPedestalVisibility() {
    const effMode = getEffectivePlinthMode();
    const show = pedestalEnabled && effMode !== 'none' && !splashActive && (!transparentMode || plinthAllowedInTransparent);
    pedestalGroup.visible = show;
    if (comparePedestal) {
      comparePedestal.group.visible = show && Boolean(compareGroup);
    }
  }

  function applyActivePlinthConfig() {
    const effMode = getEffectivePlinthMode();
    const targetThemedId = plinthThemeSelection === 'auto'
      ? (resolvedAutoPlinth?.plinthId || 'titan-sanctuary')
      : plinthThemeSelection;
    activeThemedPlinthId = targetThemedId;
    pedestal.setConfig({
      mode: effMode,
      simpleFinish: plinthSimpleFinish,
      themedId: targetThemedId,
    });
    if (comparePedestal) {
      const compareAuto = compareEntry ? resolveDefaultPlinth(compareEntry) : resolvedAutoPlinth;
      const compareThemedId = plinthThemeSelection === 'auto'
        ? (compareAuto?.plinthId || targetThemedId)
        : targetThemedId;
      comparePedestal.setConfig({
        mode: effMode,
        simpleFinish: plinthSimpleFinish,
        themedId: compareThemedId,
      });
    }
    syncPedestalVisibility();
  }

  function setPlinth({ mode, simpleFinish, theme, allowInTransparent } = {}) {
    if (mode && ['none', 'simple', 'themed'].includes(mode)) {
      plinthMode = mode;
      plinthModeExplicit = true;
      pedestalEnabled = mode !== 'none';
      if (mode !== 'none' && transparentMode && allowInTransparent !== false) {
        plinthAllowedInTransparent = true;
      }
    }
    if (simpleFinish && SIMPLE_FINISH_BY_ID.has(simpleFinish)) {
      plinthSimpleFinish = simpleFinish;
      if (!mode) {
        plinthMode = 'simple';
        plinthModeExplicit = true;
        pedestalEnabled = true;
        if (transparentMode && allowInTransparent !== false) plinthAllowedInTransparent = true;
      }
    }
    if (theme != null) {
      if (theme === 'auto') {
        plinthThemeSelection = 'auto';
        if (!mode) {
          plinthMode = 'themed';
          plinthModeExplicit = false;
          pedestalEnabled = true;
        }
      } else if (THEMED_PLINTH_BY_ID.has(theme)) {
        plinthThemeSelection = theme;
        if (!mode) {
          plinthMode = 'themed';
          plinthModeExplicit = true;
          pedestalEnabled = true;
          if (transparentMode && allowInTransparent !== false) plinthAllowedInTransparent = true;
        }
      }
    }
    applyActivePlinthConfig();
    emitState();
  }

  function setPlinthMode(mode) {
    setPlinth({ mode });
  }

  function setPlinthSimpleFinish(finishId) {
    setPlinth({ simpleFinish: finishId });
  }

  function setPlinthTheme(themeId) {
    setPlinth({ theme: themeId });
  }

  function getPlinthState() {
    return {
      mode: plinthMode,
      effectiveMode: getEffectivePlinthMode(),
      simpleFinish: plinthSimpleFinish,
      theme: plinthThemeSelection,
      activeThemedId: activeThemedPlinthId,
      autoMatch: resolvedAutoPlinth,
    };
  }

  function setTransparent(flag) {
    transparentMode = Boolean(flag);
    if (transparentMode) {
      plinthAllowedInTransparent = false;
    }
    syncPedestalVisibility();
    emitState();
  }

  function setPedestalVisible(flag) {
    pedestalEnabled = Boolean(flag);
    if (!pedestalEnabled) {
      plinthMode = 'none';
      plinthModeExplicit = true;
    } else if (plinthMode === 'none') {
      plinthMode = 'themed';
      plinthModeExplicit = false;
    }
    applyActivePlinthConfig();
    emitState();
  }

  function setTurntable(flag) {
    const next = Boolean(flag) && !reducedMotion;
    controls.autoRotate = next;
    if (splashActive) {
      splashReturnTurntable = next;
    }
    emitState();
  }

  function setParticlesEnabled(flag) {
    particlesEnabled = Boolean(flag);
    if (particleSystem?.points) {
      particleSystem.points.visible = particlesEnabled;
    }
    if (companionParticleSystem?.points) {
      companionParticleSystem.points.visible = particlesEnabled;
    }
    if (compareParticleSystem?.points) {
      compareParticleSystem.points.visible = particlesEnabled;
    }
    emitState();
  }

  function setSpeed(speed) {
    const val = Number(speed);
    if (!Number.isFinite(val) || val <= 0) return;
    timeScale = val;
    if (mixer) mixer.timeScale = timeScale;
    if (companionMixer) companionMixer.timeScale = timeScale;
    if (compareMixer) compareMixer.timeScale = timeScale;
    emitState();
  }

  function setPaused(flag) {
    paused = Boolean(flag);
    if (!paused && !activeAction && clips.length) {
      const idleClip = pickDefaultTurntableClip(clips);
      if (idleClip) {
        playClip(idleClip.name, { fade: 0 });
        return;
      }
    }
    if (activeAction) {
      if (!paused && activeAction.clampWhenFinished) {
        const dur = activeAction.getClip()?.duration || 0;
        if (dur > 0 && activeAction.time >= dur - 0.01) {
          activeAction.reset().play();
        }
      }
      activeAction.paused = paused;
    }
    if (compareAction) compareAction.paused = paused;
    emitState();
  }

  function syncCompareClip(primaryClipName, { fade = 0.28, freezeAt = null, loopOnce = false, primaryDuration = 0 } = {}) {
    if (!compareMixer || !compareClips.length) return;
    const lower = String(primaryClipName || '').toLowerCase();
    const target = compareClips.find(c => c.name === primaryClipName)
      || compareClips.find(c => c.name.toLowerCase() === lower)
      || findMatchingClip(compareClips, [lower, ...DEFAULT_TURNTABLE_CLIPS])
      || compareClips[0];
    if (!target) return;
    const nextAction = compareMixer.clipAction(target);
    nextAction.reset();
    if (loopOnce) {
      nextAction.setLoop(THREE.LoopOnce, 1);
      nextAction.clampWhenFinished = true;
    } else {
      nextAction.setLoop(THREE.LoopRepeat, Infinity);
      nextAction.clampWhenFinished = false;
    }
    const cDur = target.duration || 0;
    if (freezeAt != null && primaryDuration > 0 && cDur > 0) {
      const frac = clamp(freezeAt / primaryDuration, 0, 1);
      nextAction.time = Math.max(0, Math.min(frac * cDur, Math.max(0, cDur - 0.001)));
    }
    nextAction.play();
    if (compareAction && compareAction !== nextAction && fade > 0) {
      compareAction.crossFadeTo(nextAction, fade, true);
    } else if (compareAction && compareAction !== nextAction) {
      compareAction.stop();
    }
    compareAction = nextAction;
    if (freezeAt != null) {
      compareAction.paused = true;
      comparePhysicsSystem?.resetBeforeMixer();
      compareBillboardController?.resetBeforeMixer();
      compareMixer.update(0);
      compareGroup?.updateMatrixWorld(true);
      comparePhysicsSystem?.settle(48);
      compareBillboardController?.update(camera);
    } else {
      compareAction.paused = paused;
      if (fade <= 0) {
        comparePhysicsSystem?.resetBeforeMixer();
        compareBillboardController?.resetBeforeMixer();
        compareMixer.update(0);
        compareGroup?.updateMatrixWorld(true);
        comparePhysicsSystem?.settle(48);
        compareBillboardController?.update(camera);
      }
    }
  }

  function scrubTo(seconds) {
    if (!activeAction || !mixer) return;
    const clip = activeAction.getClip();
    const dur = clip?.duration || 0;
    const clamped = Math.max(0, Math.min(Number(seconds) || 0, Math.max(0, dur - 0.001)));
    paused = true;
    activeAction.paused = true;
    activeAction.time = clamped;
    physicsSystem?.resetBeforeMixer();
    billboardController?.resetBeforeMixer();
    mixer.update(0);
    rootGroup?.updateMatrixWorld(true);
    physicsSystem?.settle(48);
    billboardController?.update(camera);
    particleSystem?.update(0, camera, activeClipName);
    if (compareAction && compareMixer) {
      const cDur = compareAction.getClip()?.duration || 0;
      const frac = dur > 0 ? clamp(clamped / dur, 0, 1) : 0;
      compareAction.paused = true;
      compareAction.time = cDur > 0 ? Math.max(0, Math.min(frac * cDur, Math.max(0, cDur - 0.001))) : 0;
      comparePhysicsSystem?.resetBeforeMixer();
      compareBillboardController?.resetBeforeMixer();
      compareMixer.update(0);
      compareGroup?.updateMatrixWorld(true);
      comparePhysicsSystem?.settle(48);
      compareBillboardController?.update(camera);
      compareParticleSystem?.update(0, camera, compareAction.getClip()?.name || '');
    }
    emitState();
  }

  function clearMixerFinished() {
    if (mixer && mixerFinishedHandler) {
      mixer.removeEventListener('finished', mixerFinishedHandler);
      mixerFinishedHandler = null;
    }
  }

  function regroundActivePose() {
    if (!rootGroup) return;
    rootGroup.position.y = 0;
    const { groundY } = computeModelPlacement(rootGroup, THREE);
    if (Number.isFinite(groundY) && Math.abs(groundY) > 0.025) {
      rootGroup.position.y = -groundY;
      rootGroup.updateMatrixWorld(true);
    }
  }

  function playClip(name, { fade = 0.28, startTime = 0, freezeAt = null, loopOnce = false, onFinished = null } = {}) {
    if (!mixer || !clips.length) return;
    clearMixerFinished();
    clipGroundTimer = 0;
    const target = clips.find(c => c.name === name)
      || clips.find(c => c.name.toLowerCase() === String(name || '').toLowerCase())
      || clips[0];
    if (!target) return;
    const nextAction = mixer.clipAction(target);
    nextAction.reset();
    if (loopOnce) {
      nextAction.setLoop(THREE.LoopOnce, 1);
      nextAction.clampWhenFinished = true;
    } else {
      nextAction.setLoop(THREE.LoopRepeat, Infinity);
      nextAction.clampWhenFinished = false;
    }
    nextAction.time = Math.max(0, Math.min(startTime, Math.max(0, target.duration - 0.001)));
    nextAction.play();

    if (activeAction && activeAction !== nextAction && fade > 0) {
      activeAction.crossFadeTo(nextAction, fade, true);
    } else if (activeAction && activeAction !== nextAction) {
      activeAction.stop();
    }

    activeAction = nextAction;
    activeClipName = target.name;
    if (freezeAt != null) {
      paused = true;
      activeAction.paused = true;
      activeAction.time = Math.max(0, Math.min(freezeAt, Math.max(0, target.duration - 0.001)));
      physicsSystem?.resetBeforeMixer();
      billboardController?.resetBeforeMixer();
      mixer.update(0);
      rootGroup?.updateMatrixWorld(true);
      physicsSystem?.settle(48);
      billboardController?.update(camera);
      if (!compareGroup) regroundActivePose();
    } else {
      paused = false;
      activeAction.paused = false;
      if (fade > 0) {
        clipGroundTimer = fade + 0.05;
      } else {
        physicsSystem?.resetBeforeMixer();
        billboardController?.resetBeforeMixer();
        mixer.update(0);
        rootGroup?.updateMatrixWorld(true);
        physicsSystem?.settle(48);
        billboardController?.update(camera);
        if (!compareGroup) regroundActivePose();
      }
      if (loopOnce && typeof onFinished === 'function') {
        mixerFinishedHandler = e => {
          if (e.action !== nextAction) return;
          clearMixerFinished();
          onFinished();
        };
        mixer.addEventListener('finished', mixerFinishedHandler);
      }
    }
    if (compareGroup && compareMixer) {
      syncCompareClip(target.name, { fade, freezeAt, loopOnce, primaryDuration: target.duration || 0 });
    }
    emitState();
  }

  function playEntranceThenIdle(entranceName = 'Roar', idleName = 'Ready', { fade = 0.38 } = {}) {
    if (!mixer || !clips.length) return;
    const idleClip = pickPreferredClip(clips, [String(idleName || 'ready').toLowerCase(), ...DEFAULT_TURNTABLE_CLIPS]);
    if (reducedMotion) {
      if (idleClip) playClip(idleClip.name, { fade: 0, freezeAt: 0 });
      return;
    }
    const entranceClip = entranceName ? findMatchingClip(clips, [entranceName]) : null;
    if (entranceClip && idleClip && entranceClip !== idleClip) {
      playClip(entranceClip.name, {
        fade: 0.14,
        loopOnce: true,
        onFinished: () => {
          if (disposed || activeAction?.getClip() !== entranceClip) return;
          playClip(idleClip.name, { fade });
        },
      });
    } else if (idleClip) {
      playClip(idleClip.name, { fade: 0.2 });
    }
  }

  function computeCameraPosition(yaw, pitch, dist, out, target = defaultTarget) {
    const cosPitch = Math.cos(pitch);
    out.set(
      target.x + Math.sin(yaw) * cosPitch * dist,
      target.y + Math.sin(pitch) * dist,
      target.z + Math.cos(yaw) * cosPitch * dist,
    );
    return out;
  }

  function cancelCameraTween() {
    cameraTween = null;
    if (splashActive) {
      splashUserMoved = true;
      splashRollTarget = 0;
    }
  }

  canvas.addEventListener('pointerdown', cancelCameraTween, { passive: true });
  canvas.addEventListener('wheel', cancelCameraTween, { passive: true });

  function animateCameraTo(targetPos, targetLookAt, targetFov = 36, { animate = true, duration = 0.42 } = {}) {
    if (!animate || reducedMotion || duration <= 0) {
      cameraTween = null;
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
      camera.position.copy(targetPos);
      controls.target.copy(targetLookAt);
      controls.update();
      return;
    }
    cameraTween = {
      elapsed: 0,
      duration,
      startPos: camera.position.clone(),
      endPos: targetPos.clone(),
      startTarget: controls.target.clone(),
      endTarget: targetLookAt.clone(),
      startFov: camera.fov,
      endFov: targetFov,
    };
  }

  const onCameraChange = typeof options.onCameraChange === 'function' ? options.onCameraChange : null;

  function emitCameraView() {
    if (!onCameraChange || disposed) return;
    onCameraChange(getCameraView());
  }

  const interactionPosition = new THREE.Vector3();
  const interactionTarget = new THREE.Vector3();
  let interacting = false;

  function handleControlsStart() {
    cancelCameraTween();
    interactionPosition.copy(camera.position);
    interactionTarget.copy(controls.target);
    interacting = true;
  }

  function handleControlsEnd() {
    const moved = interacting && (interactionPosition.distanceToSquared(camera.position) > 1e-7
      || interactionTarget.distanceToSquared(controls.target) > 1e-7);
    interacting = false;
    if (cameraTween) return;
    if (moved && activeCameraPreset !== 'custom') {
      activeCameraPreset = 'custom';
      emitState();
    }
    emitCameraView();
  }

  controls.addEventListener?.('start', handleControlsStart);
  controls.addEventListener?.('end', handleControlsEnd);

  function getModelSpanY() {
    return Math.max(0.35, primaryNormSize.y * (rootGroup?.scale?.y || 1));
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  function resetCamera({ animate = false, duration = 0.42 } = {}) {
    activeCameraPreset = 'full';
    animateCameraTo(defaultCamPos, defaultTarget, 36, { animate, duration });
    emitState();
    emitCameraView();
  }

  function setCameraPreset(preset = 'full', { animate = true } = {}) {
    const lower = String(preset || '').toLowerCase();
    const key = CAMERA_PRESETS.includes(lower) ? lower : 'full';
    activeCameraPreset = key;

    const baseTarget = defaultTarget.clone();
    const spanY = getModelSpanY();
    let yaw = defaultYaw;
    let pitch = defaultPitch;
    let dist = defaultDist;
    let fov = 36;

    if (key === 'hero') {
      yaw = defaultYaw + 0.42;
      pitch = clamp(defaultPitch - 0.1, -0.32, 0.55);
      dist = Math.max(0.75, defaultDist * 0.88);
      baseTarget.y = defaultTarget.y * 1.02;
      fov = 34;
    } else if (key === 'portrait') {
      yaw = defaultYaw + (compareGroup ? 0.04 : 0.1);
      pitch = 0.04;
      dist = Math.max(compareGroup ? 0.75 : 0.55, defaultDist * (compareGroup ? 0.66 : 0.48));
      baseTarget.y = Math.max(0.35, spanY * (compareGroup ? 0.68 : 0.76));
      fov = 30;
    } else if (key === 'closeup') {
      yaw = defaultYaw + (compareGroup ? 0.03 : 0.06);
      pitch = 0.02;
      dist = Math.max(compareGroup ? 0.45 : 0.28, defaultDist * (compareGroup ? 0.44 : 0.28));
      baseTarget.y = Math.max(0.38, spanY * (compareGroup ? 0.74 : 0.83));
      fov = 28;
    } else if (key === 'distant') {
      yaw = defaultYaw + 0.18;
      pitch = clamp(defaultPitch + 0.08, -0.3, 0.6);
      dist = Math.max(1.8, defaultDist * 1.65);
      baseTarget.y = defaultTarget.y * 0.96;
      fov = 40;
    } else if (key === 'low') {
      yaw = defaultYaw + 0.24;
      pitch = -0.22;
      dist = Math.max(0.75, defaultDist * 0.86);
      baseTarget.y = Math.max(0.3, spanY * 0.58);
      fov = 33;
    } else if (key === 'side') {
      // In Compare Mode, use an oblique 3/4 side angle so one model doesn't eclipse the other
      yaw = defaultYaw + Math.PI * (compareGroup ? 0.36 : 0.5);
      pitch = defaultPitch;
      dist = Math.max(0.9, defaultDist * 0.98);
      fov = 36;
    } else if (key === 'back') {
      yaw = defaultYaw + Math.PI;
      pitch = clamp(defaultPitch + 0.06, -0.5, 0.8);
      dist = Math.max(0.9, defaultDist * 0.96);
      fov = 36;
    }

    const pos = computeCameraPosition(yaw, pitch, dist, new THREE.Vector3(), baseTarget);
    pos.y = Math.max(key === 'low' ? 0.1 : 0.18, pos.y);
    animateCameraTo(pos, baseTarget, fov, { animate });
    emitState();
    emitCameraView();
  }

  function getCameraView() {
    const offset = camera.position.clone().sub(controls.target);
    const dist = Math.max(0.15, offset.length());
    const pitchRad = Math.asin(clamp(offset.y / dist, -0.99, 0.99));
    const yawRad = Math.atan2(offset.x, offset.z);
    const spanY = getModelSpanY();
    const zoom = defaultDist > 0 ? clamp(dist / defaultDist, 0.2, 3.0) : 1;
    const panX = clamp((controls.target.x - defaultTarget.x) / spanY, -1.5, 1.5);
    const panY = clamp((controls.target.y - defaultTarget.y) / spanY, -1.5, 1.5);
    const yawDeg = clamp((yawRad * 180) / Math.PI, -180, 180);
    const pitchDeg = clamp((pitchRad * 180) / Math.PI, -75, 75);
    return {
      yaw: round1(yawDeg),
      pitch: round1(pitchDeg),
      zoom: round2(zoom),
      panX: round2(panX),
      panY: round2(panY),
    };
  }

  function setCameraView({ yaw, pitch, zoom, panX, panY, fov } = {}, { animate = false } = {}) {
    const current = getCameraView();
    // URL parsers use null for omitted fields. Number(null) would reset the
    // other axes and push a partial view straight into the minimum zoom.
    const yawNum = Number(yaw ?? current.yaw);
    const pitchNum = Number(pitch ?? current.pitch);
    const zoomNum = Number(zoom ?? current.zoom);
    const panXNum = Number(panX ?? current.panX);
    const panYNum = Number(panY ?? current.panY);

    const safeYawDeg = Number.isFinite(yawNum) ? clamp(yawNum, -180, 180) : current.yaw;
    const safePitchDeg = Number.isFinite(pitchNum) ? clamp(pitchNum, -75, 75) : current.pitch;
    const safeZoom = Number.isFinite(zoomNum) ? clamp(zoomNum, 0.2, 3.0) : current.zoom;
    const safePanX = Number.isFinite(panXNum) ? clamp(panXNum, -1.5, 1.5) : current.panX;
    const safePanY = Number.isFinite(panYNum) ? clamp(panYNum, -1.5, 1.5) : current.panY;

    const spanY = getModelSpanY();
    const target = new THREE.Vector3(
      defaultTarget.x + safePanX * spanY,
      defaultTarget.y + safePanY * spanY,
      defaultTarget.z,
    );
    const yawRad = (safeYawDeg * Math.PI) / 180;
    const pitchRad = (safePitchDeg * Math.PI) / 180;
    const dist = Math.max(0.22, defaultDist * safeZoom);
    const pos = computeCameraPosition(yawRad, pitchRad, dist, new THREE.Vector3(), target);

    const fieldOfView = Number(fov ?? 36);
    activeCameraPreset = 'custom';
    animateCameraTo(pos, target, Number.isFinite(fieldOfView) ? clamp(fieldOfView, 18, 80) : 36, { animate });
    if (!animate) {
      billboardController?.update(camera);
      compareBillboardController?.update(camera);
      particleSystem?.update(0, camera, activeClipName);
      compareParticleSystem?.update(0, camera, '');
      renderFrame();
    }
    emitState();
    emitCameraView();
  }

  function getCameraState() {
    const offset = camera.position.clone().sub(controls.target);
    const dist = Math.max(0.2, offset.length());
    const pitch = Math.asin(clamp(offset.y / dist, -0.99, 0.99));
    const yaw = Math.atan2(offset.x, offset.z);
    return {
      yaw,
      pitch,
      dist,
      distScale: defaultDist > 0 ? dist / defaultDist : 1,
      targetXOffset: controls.target.x - defaultTarget.x,
      targetYOffset: controls.target.y - defaultTarget.y,
      targetZOffset: controls.target.z - defaultTarget.z,
      position: camera.position.toArray(),
      target: controls.target.toArray(),
      fov: camera.fov,
      preset: activeCameraPreset,
      view: getCameraView(),
    };
  }

  function getCanvas() {
    return canvas;
  }

  function setViewOffset(offsetX = 0, offsetY = 0) {
    viewOffsetX = clamp(Number(offsetX) || 0, -0.42, 0.42);
    viewOffsetY = clamp(Number(offsetY) || 0, -0.42, 0.42);
    const rect = container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    camera.aspect = w / h;
    applyCameraViewOffset(w, h);
    camera.updateProjectionMatrix();
    renderFrame();
  }

  function setCameraAngle({
    yaw = defaultYaw,
    pitch = defaultPitch,
    distScale = 1,
    targetXOffset = 0,
    targetYOffset = 0,
    targetZOffset = 0,
    fov = 36,
    refit = false,
    viewportFracX = 1,
    viewportFracY = 1,
  } = {}) {
    cameraTween = null;
    const rect = container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w > 1 && h > 1) {
      camera.aspect = w / h;
      applyCameraViewOffset(w, h);
    }
    camera.fov = fov;
    camera.updateProjectionMatrix();

    let baseDist = defaultDist;
    if (refit && primaryNormSize && primaryNormSize.lengthSq() > 1e-5) {
      const aspect = clamp(camera.aspect || 1.25, 0.42, 2.8);
      const halfTanV = Math.tan(((fov * Math.PI) / 180) * 0.5);
      const fracX = clamp(Number(viewportFracX) || 1, 0.35, 1.0);
      const fracY = clamp(Number(viewportFracY) || 1, 0.35, 1.0);
      const effHalfTanV = halfTanV * fracY;
      const effHalfTanH = halfTanV * aspect * fracX;

      const cY = Math.abs(Math.cos(yaw));
      const sY = Math.abs(Math.sin(yaw));
      const projW = primaryNormSize.x * cY + primaryNormSize.z * sY;
      const projD = primaryNormSize.x * sY + primaryNormSize.z * cY;
      const cP = Math.abs(Math.cos(pitch));
      const sP = Math.abs(Math.sin(pitch));
      const projH = primaryNormSize.y * cP + projD * sP;

      const pad = 1.14;
      const distV = ((projH * 0.5) * pad) / effHalfTanV + projD * 0.36;
      const distH = ((projW * 0.5) * pad) / effHalfTanH + projD * 0.36;
      baseDist = Math.max(1.15, distV, distH);
      defaultDist = baseDist;
      controls.minDistance = Math.max(0.22, baseDist * 0.16);
      controls.maxDistance = Math.max(9, baseDist * 3.4);
    }

    const targetX = defaultTarget.x + targetXOffset;
    const targetY = defaultTarget.y + targetYOffset;
    const targetZ = defaultTarget.z + targetZOffset;
    const dist = Math.max(0.55, baseDist * distScale);
    const cosPitch = Math.cos(pitch);
    controls.target.set(targetX, targetY, targetZ);
    camera.position.set(
      targetX + Math.sin(yaw) * cosPitch * dist,
      targetY + Math.sin(pitch) * dist,
      targetZ + Math.cos(yaw) * cosPitch * dist,
    );
    controls.update();
    billboardController?.update(camera);
    compareBillboardController?.update(camera);
    particleSystem?.update(0, camera, activeClipName);
    compareParticleSystem?.update(0, camera, '');
    renderFrame();
  }

  function restoreCameraState(view) {
    cameraTween = null;
    activeCameraPreset = view.preset;
    camera.position.fromArray(view.position);
    controls.target.fromArray(view.target);
    camera.fov = view.fov;
    camera.updateProjectionMatrix();
    controls.update();
    renderFrame();
    emitCameraView();
  }

  function clearSplashPending() {
    clearTimeout(splashTimer);
    splashTimer = 0;
    if (splashInteractCleanup) {
      splashInteractCleanup();
      splashInteractCleanup = null;
    }
  }

  function computeSplashCameraShot(framing) {
    const yawRad = framing.yawRad;
    const pitchRad = framing.pitchRad;
    const focus = framing.focus || 'full-action';
    const zoom = clamp(Number(framing.zoom) || 1.0, 0.65, 1.55);
    const yBias = clamp(Number(framing.yBias) || 0, -0.35, 0.35);
    const aspect = Math.max(0.45, camera.aspect || 1.6);
    const isPortrait = aspect < 1.12;
    const fovDeg = focus === 'portrait' ? 30 : (focus === 'hero-upper' ? 33 : 35);
    const tanHalfV = Math.tan((fovDeg * Math.PI) / 360);
    const tanHalfH = tanHalfV * aspect;

    const m = measurePosedSplashBounds(rootGroup, THREE, yawRad, pitchRad, focus);
    const midR = (m.minR + m.maxR) * 0.5;
    const midU = (m.minU + m.maxU) * 0.5;
    const midD = (m.minD + m.maxD) * 0.5;
    const frontHalfD = Math.max(0.05, m.maxD - midD);

    // Bold heroic Borderlands fill targets while keeping a guaranteed clear text lane beside wide wingspans
    const isUpperCrop = focus === 'hero-upper' || focus === 'portrait';
    const safeHFrac = isPortrait ? 0.84 : (focus === 'wide-profile' ? 0.54 : 0.52);
    const safeVFrac = isPortrait ? 0.58 : (isUpperCrop ? 0.90 : 0.84);

    const halfR = m.spanR * 0.5;
    const halfU = m.spanU * 0.5;
    const distH = (halfR / (safeHFrac * tanHalfH)) + frontHalfD * 0.62;
    const distV = (halfU / (safeVFrac * tanHalfV)) + frontHalfD * 0.62;
    const baseDist = Math.max(0.72, Math.max(distH, distV));
    const dist = Math.max(0.58, baseDist / zoom);

    // Lock character firmly on its rule-of-thirds side so wide wings/weapons stay out of the title lane
    let targetShiftR = 0;
    let targetShiftU = 0;
    const effDist = Math.max(0.4, dist - frontHalfD * 0.45);
    const visHalfH = effDist * tanHalfH;
    const visHalfV = effDist * tanHalfV;

    if (!isPortrait) {
      const desiredNdcX = aspect >= 1.45 ? 0.34 : 0.31;
      const subjHalfNdcX = halfR / Math.max(0.05, visHalfH);
      const maxSafeOffset = Math.max(0.10, 0.95 - subjHalfNdcX);
      const clampedNdcX = Math.min(desiredNdcX, maxSafeOffset);
      // Shifting target LEFT (-camRight) moves subject RIGHT (+ndcX) on screen
      const sideSign = framing.side === 'right' ? -1 : 1;
      targetShiftR = sideSign * clampedNdcX * visHalfH;

      // Vertical headroom & grounded upper-crop positioning
      const baseVerticalNdc = isUpperCrop ? -0.05 : 0.0;
      targetShiftU = (-baseVerticalNdc - yBias * 0.45) * visHalfV;

      // Allow tall weapons/horns/helms to break dramatically OVER the top ink bar (top bar renders behind canvas)
      // while guaranteeing zero viewport cropping (NDC y <= 0.87)
      const topLimitNdc = 0.87;
      const topOffsetU = m.maxU - (midU + targetShiftU);
      const topNdc = topOffsetU / Math.max(0.05, visHalfV);
      if (topNdc > topLimitNdc) {
        targetShiftU += (topNdc - topLimitNdc) * visHalfV;
      }
      // For full-action / wide-profile / colossal, also keep bottom above the bottom ink bar
      if (!isUpperCrop) {
        const botLimitNdc = -0.80;
        const botOffsetU = m.minU - (midU + targetShiftU);
        const botNdc = botOffsetU / Math.max(0.05, visHalfV);
        if (botNdc < botLimitNdc) {
          const slackTop = (topLimitNdc - (m.maxU - (midU + targetShiftU)) / Math.max(0.05, visHalfV)) * visHalfV;
          const needed = (botLimitNdc - botNdc) * visHalfV;
          targetShiftU -= Math.min(Math.max(0, slackTop), needed);
        }
      }
    } else {
      // Mobile / portrait composition: character centered in upper ~62%, title below
      targetShiftR = 0;
      targetShiftU = -0.17 * visHalfV - yBias * 0.25 * visHalfV;
      const topLimitNdc = 0.86;
      const topNdc = (m.maxU - (midU + targetShiftU)) / Math.max(0.05, visHalfV);
      if (topNdc > topLimitNdc) {
        targetShiftU += (topNdc - topLimitNdc) * visHalfV;
      }
    }

    // Reconstruct world-space target & camera position from camera basis coordinates
    const target = new THREE.Vector3()
      .addScaledVector(m.camRight, midR + targetShiftR)
      .addScaledVector(m.camUp, midU + targetShiftU)
      .addScaledVector(m.toCam, midD);

    const pos = target.clone().addScaledVector(m.toCam, dist);
    return { pos, target, fov: fovDeg, dist, bounds: m };
  }

  function computeShotScreenBounds(shot, rollRad = 0) {
    if (!rootGroup || !shot) return null;
    const tmpCam = new THREE.PerspectiveCamera(shot.fov, Math.max(0.45, camera.aspect || 1.6), camera.near, camera.far);
    tmpCam.position.copy(shot.pos);
    tmpCam.lookAt(shot.target);
    if (Math.abs(rollRad) > 0.0004) {
      tmpCam.rotateZ(rollRad);
    }
    tmpCam.updateMatrixWorld(true);
    tmpCam.updateProjectionMatrix();
    return projectModelScreenBounds(rootGroup, tmpCam, THREE);
  }

  let savedSplashLightIntensities = null;
  let activeSplashRimThemeId = null;

  function applySplashRimTint(enable, themeIdOverride = null) {
    if (themeIdOverride && SPLASH_THEMES[themeIdOverride]) {
      activeSplashRimThemeId = themeIdOverride;
    } else if (!enable) {
      activeSplashRimThemeId = null;
    }
    if (enable) {
      if (!savedSplashLightIntensities) {
        savedSplashLightIntensities = {
          key: keyLight.intensity,
          hemi: hemi.intensity,
          ambient: ambient.intensity,
        };
      }
      // Sculpted comic-book key/fill lighting lift so dark skins & armor read vividly
      keyLight.intensity = savedSplashLightIntensities.key * 1.24;
      hemi.intensity = savedSplashLightIntensities.hemi * 1.22;
      ambient.intensity = savedSplashLightIntensities.ambient * 1.15;
    } else if (savedSplashLightIntensities) {
      keyLight.intensity = savedSplashLightIntensities.key;
      hemi.intensity = savedSplashLightIntensities.hemi;
      ambient.intensity = savedSplashLightIntensities.ambient;
      savedSplashLightIntensities = null;
    }

    if (!rimMaterials.length) return;
    if (enable && currentEntry) {
      const themeId = (activeSplashRimThemeId && SPLASH_THEMES[activeSplashRimThemeId])
        ? activeSplashRimThemeId
        : resolveSplashThemeId(currentEntry, currentEntry);
      const theme = SPLASH_THEMES[themeId];
      if (theme?.rimHex != null) {
        tmpColor.setHex(theme.rimHex);
        for (const mat of rimMaterials) {
          const u = mat.userData?._wowRimUniforms;
          if (u?.uRimColor) u.uRimColor.value.copy(tmpColor);
          if (u?.uSplashFactor) u.uSplashFactor.value = 1.0;
          if (u?.uRimStrength) u.uRimStrength.value = Math.max(u.uRimStrength.value, 0.46);
        }
        return;
      }
    }
    const preset = LIGHTING_PRESETS[lightingKey] || LIGHTING_PRESETS.gold;
    tmpColor.setHex(preset.rimColor);
    for (const mat of rimMaterials) {
      const u = mat.userData?._wowRimUniforms;
      if (u?.uRimColor) u.uRimColor.value.copy(tmpColor);
      if (u?.uSplashFactor) u.uSplashFactor.value = 0.0;
    }
  }

  function setSplashRimTheme(themeId) {
    if (!themeId || !SPLASH_THEMES[themeId]) return;
    activeSplashRimThemeId = themeId;
    if (splashActive) {
      applySplashRimTint(true, themeId);
    }
  }

  function exitSplash({ animate = true, animateCamera = true } = {}) {
    clearSplashPending();
    if (disposed || !splashActive) return;
    splashActive = false;
    splashAutoIntro = false;
    splashUserMoved = false;
    splashRollTarget = 0;
    activeSplashFraming = null;
    lastSplashSettledBounds = null;
    if (!animate || reducedMotion) {
      currentSplashRoll = 0;
    }

    syncPedestalVisibility();
    applySplashRimTint(false);

    const targetStyle = ['classic', 'comic', 'wireframe'].includes(splashReturnStyle)
      ? splashReturnStyle
      : 'classic';
    applyStyleMode(targetStyle, { animate, duration: 0.62, fromSplash: true });

    if (animateCamera) {
      resetCamera({ animate, duration: 0.72 });
    }
    controls.autoRotate = Boolean(splashReturnTurntable) && !reducedMotion;

    const idleClip = pickDefaultTurntableClip(clips);
    if (idleClip && !reducedMotion) {
      paused = false;
      if (activeAction) activeAction.paused = false;
      playClip(idleClip.name, { fade: 0.48 });
    } else if (idleClip && reducedMotion) {
      playClip(idleClip.name, { fade: 0, freezeAt: 0 });
    }

    const endCb = splashEndCallback;
    splashEndCallback = null;
    endCb?.();
    emitState();
  }

  function enterSplash({
    autoExit = false,
    holdMs = 1850,
    returnStyle,
    animateEnter = true,
    framingOverride = null,
    onSplashStart,
    onSplashEnd,
  } = {}) {
    clearSplashPending();
    if (!rootGroup || disposed) return;

    const validReturn = returnStyle && ['classic', 'comic', 'wireframe'].includes(returnStyle)
      ? returnStyle
      : null;
    if (!splashActive) {
      splashReturnStyle = validReturn || styleMode || 'classic';
      splashReturnTurntable = controls.autoRotate;
    } else if (validReturn) {
      splashReturnStyle = validReturn;
    }

    splashActive = true;
    splashAutoIntro = Boolean(autoExit);
    splashUserMoved = false;
    if (typeof onSplashEnd === 'function') {
      splashEndCallback = onSplashEnd;
    }

    syncPedestalVisibility();
    applyStyleMode('comic', { animate: animateEnter, duration: 0.36, fromSplash: true });
    applySplashRimTint(true);
    controls.autoRotate = false;

    const baseFraming = resolveSplashFraming(currentEntry || {});
    const ov = framingOverride || splashPoseOverride || null;
    const framing = ov ? {
      ...baseFraming,
      ...ov,
      yawRad: typeof ov.yaw === 'number' ? (ov.yaw * Math.PI) / 180 : baseFraming.yawRad,
      pitchRad: typeof ov.pitch === 'number' ? (ov.pitch * Math.PI) / 180 : baseFraming.pitchRad,
      rollRad: typeof ov.roll === 'number' ? (ov.roll * Math.PI) / 180 : baseFraming.rollRad,
    } : baseFraming;
    activeSplashFraming = framing;

    // Step 1: Freeze the exact curated splash pose FIRST so skinned bounds match the posed silhouette!
    const preferredClipNames = [
      framing.clip ? String(framing.clip).toLowerCase() : null,
      currentEntry?.splashClip ? String(currentEntry.splashClip).toLowerCase() : null,
      'roar', 'battleroar', 'attack', 'cast', 'ready', 'stand',
    ].filter(Boolean);
    const splashClip = pickPreferredClip(clips, preferredClipNames);
    if (splashClip) {
      const rawTime = typeof framing.time === 'number' && Number.isFinite(framing.time)
        ? framing.time
        : Math.min(splashClip.duration * 0.42, 0.52);
      const targetTime = clamp(rawTime, 0, Math.max(0, splashClip.duration * 0.96));
      playClip(splashClip.name, { fade: 0, freezeAt: targetTime });
    }
    if (mixer) mixer.update(0);
    rootGroup.updateMatrixWorld(true);

    // Step 2: Compute frustum-exact Borderlands framing from the ACTUAL frozen posed vertices!
    const shot = computeSplashCameraShot(framing);
    splashRollTarget = reducedMotion ? 0 : clamp(framing.rollRad || 0, -0.08, 0.08);
    lastSplashSettledBounds = computeShotScreenBounds(shot, splashRollTarget);
    if (!animateEnter || reducedMotion) {
      currentSplashRoll = splashRollTarget;
    }

    // Cinematic Borderlands punch-in when animated: start wider, whip-slam into hero crop!
    if (animateEnter && !reducedMotion) {
      const punchStart = shot.target.clone().addScaledVector(
        shot.pos.clone().sub(shot.target),
        1.22,
      );
      camera.position.copy(punchStart);
      controls.target.copy(shot.target);
      camera.fov = shot.fov + 5;
      camera.updateProjectionMatrix();
      controls.update();
      animateCameraTo(shot.pos, shot.target, shot.fov, { animate: true, duration: 0.48 });
    } else {
      animateCameraTo(shot.pos, shot.target, shot.fov, { animate: false, duration: 0 });
    }

    billboardController?.update(camera);
    particleSystem?.update(0, camera, activeClipName);
    renderFrame();

    onSplashStart?.();
    emitState();

    if (autoExit) {
      const onUserInteract = () => {
        if (!splashAutoIntro) return;
        exitSplash({ animate: true, animateCamera: false });
      };
      canvas.addEventListener('pointerdown', onUserInteract, { once: true });
      splashInteractCleanup = () => canvas.removeEventListener('pointerdown', onUserInteract);
      splashTimer = setTimeout(() => {
        if (!splashAutoIntro) return;
        exitSplash({ animate: true, animateCamera: true });
      }, reducedMotion ? 950 : holdMs);
    }
  }

  function replaySplash(opts = {}) {
    if (!rootGroup || disposed) return;
    enterSplash({
      autoExit: false,
      animateEnter: true,
      ...opts,
    });
  }

  function setSplashPoseOverride(override = null, { reframe = true } = {}) {
    splashPoseOverride = override && typeof override === 'object' ? { ...override } : null;
    if (splashActive && reframe && rootGroup) {
      enterSplash({ autoExit: false, animateEnter: false });
    }
  }

  function getSplashBoundsReport({ settled = false } = {}) {
    if (settled && lastSplashSettledBounds) return lastSplashSettledBounds;
    if (!rootGroup) return null;
    let appliedRoll = 0;
    if (Math.abs(currentSplashRoll) > 0.0004) {
      appliedRoll = currentSplashRoll;
      camera.rotateZ(appliedRoll);
      camera.updateMatrixWorld(true);
    }
    const report = projectModelScreenBounds(rootGroup, camera, THREE);
    if (appliedRoll !== 0) {
      camera.rotateZ(-appliedRoll);
      camera.updateMatrixWorld(true);
    }
    return report;
  }

  function setSplash(flag, opts = {}) {
    if (flag) {
      enterSplash({ autoExit: false, animateEnter: true, ...opts });
    } else {
      exitSplash({ animate: true, animateCamera: true, ...opts });
    }
  }

  function playBorderlandsSplash({
    holdMs = 1650,
    autoExit = true,
    returnStyle = 'classic',
    animateEnter = false,
    onSplashStart,
    onSplashEnd,
  } = {}) {
    enterSplash({ autoExit, holdMs, returnStyle, animateEnter, onSplashStart, onSplashEnd });
  }

  function renderCaptureFrame() {
    if (disposed || contextLost || !rootGroup) return false;
    billboardController?.update(camera);
    compareBillboardController?.update(camera);
    particleSystem?.update(0, camera, activeClipName);
    compareParticleSystem?.update(0, camera, '');
    renderFrame();
    return true;
  }

  function captureDataURL(mimeType = 'image/png') {
    return renderCaptureFrame() ? canvas.toDataURL(mimeType) : null;
  }

  function snapshotPNG(filename = 'wowcosmos-boss.png') {
    const dataUrl = captureDataURL('image/png');
    if (!dataUrl) return null;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return dataUrl;
  }

  function disposeModelHierarchy(group) {
    if (!group) return;
    scene.remove(group);
    group.traverse(obj => {
      obj.skeleton?.dispose?.();
      if (obj.geometry) obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
      for (const m of mats) {
        for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap']) {
          if (m[key]?.dispose) m[key].dispose();
        }
        if (m.userData?._m2Tex2Map?.dispose) m.userData._m2Tex2Map.dispose();
        m.dispose?.();
      }
    });
  }

  function frameCameraForBounds(boxSize, boxCenter, entry = null, { animate = false } = {}) {
    const fovRad = (36 * Math.PI) / 180;
    const aspect = clamp(Number(camera?.aspect) || 1.25, 0.5, 2.4);
    const halfTanV = Math.tan(fovRad / 2);
    const halfTanH = halfTanV * aspect;

    const zoomScale = typeof entry?.zoomScale === 'number' && Number.isFinite(entry.zoomScale) && entry.zoomScale > 0
      ? clamp(entry.zoomScale, 0.4, 2.5)
      : 1;

    // Auto-pick heroic default yaw when manifest doesn't override:
    // - Paired dual-wield / off-hand artifacts are composed side-by-side along X facing +Z -> gentle 7 deg hero angle.
    // - WoW weapons are authored edge-on along YZ -> rotate ~76 deg to display full broad blade face.
    // - Long quadrupeds, mounts, and dragons (Z > X) -> rotate ~33 deg into a dramatic 3/4 silhouette.
    const isPairedArtifact = Boolean(entry?.dualPresentation?.mode);
    let autoYaw = 0.14;
    const isWeaponShape = !isPairedArtifact && (
      entry?.category === 'weapon'
      || (boxSize.y > Math.max(boxSize.x, boxSize.z) * 1.65 && boxSize.z > boxSize.x * 1.3)
    );
    const isLongCreature = !isPairedArtifact && !isWeaponShape && (
      entry?.category === 'mount'
      || boxSize.z > Math.max(boxSize.x, 0.1) * 1.22
    );
    if (isPairedArtifact) {
      autoYaw = 0.12;
    } else if (isWeaponShape && boxSize.z > boxSize.x * 1.12) {
      autoYaw = Math.PI * 0.42;
    } else if (isLongCreature) {
      autoYaw = 0.58;
    }
    defaultYaw = toRadians(entry?.cameraYaw, autoYaw);

    // Estimate projected horizontal/vertical extents at (defaultYaw, pitch) so low-slung dragons/mounts
    // fill the frame generously while tall/wide rigs respect viewport aspect without clipping edges.
    const cY = Math.abs(Math.cos(defaultYaw));
    const sY = Math.abs(Math.sin(defaultYaw));
    const projW = boxSize.x * cY + boxSize.z * sY;
    const projD = boxSize.x * sY + boxSize.z * cY;
    const estDist = Math.max(2.4, (Math.max(boxSize.y, projW) * 0.5) / halfTanV);
    const fallbackPitch = Math.atan2(boxSize.y * 0.14 + boxCenter.y * 0.08, estDist);
    defaultPitch = clamp(toRadians(entry?.cameraPitch, fallbackPitch), -1.05, 1.05);

    const cP = Math.abs(Math.cos(defaultPitch));
    const sP = Math.abs(Math.sin(defaultPitch));
    const projH = boxSize.y * cP + projD * sP;

    // Give paired weapons extra horizontal/vertical breathing room so both weapons sit centered
    // between the title overlay, bottom toolbar, and desktop Artifact Forge inspector without edge clipping.
    const padV = isPairedArtifact ? (aspect >= 1.0 ? 1.58 : 1.44) : 1.26;
    const padH = isPairedArtifact ? (aspect >= 1.0 ? 1.76 : 1.32) : 1.22;
    const distV = ((projH * 0.5) * padV) / halfTanV + projD * 0.48;
    const distH = ((projW * 0.5) * padH) / halfTanH + projD * 0.48;
    const baseDist = Math.max(2.25, distV, distH);
    defaultDist = Math.max(1.4, baseDist / zoomScale);
    const targetYFactor = isPairedArtifact && aspect >= 1.0 ? 1.04 : 0.94;
    defaultTarget.set(boxCenter.x * 0.45, boxCenter.y * targetYFactor, boxCenter.z * 0.45);
    computeCameraPosition(defaultYaw, defaultPitch, defaultDist, defaultCamPos);
    controls.minDistance = Math.max(0.22, defaultDist * 0.16);
    controls.maxDistance = Math.max(9, defaultDist * 3.4);
    resetCamera({ animate });
  }

  function clearCompareModel({ restoreCamera = true } = {}) {
    ++compareLoadToken;
    if (compareMixer) {
      compareMixer.stopAllAction();
      compareMixer = null;
    }
    compareAction = null;
    compareClips = [];
    if (compareParticleSystem) {
      scene.remove(compareParticleSystem.points);
      compareParticleSystem.dispose();
      compareParticleSystem = null;
    }
    compareBillboardController = null;
    comparePhysicsSystem = null;
    compareOutlineMeshes = [];
    compareRimMaterials = [];
    compareBaseMaterials = [];
    if (compareGroup) {
      disposeModelHierarchy(compareGroup);
      compareGroup = null;
    }
    compareEntry = null;
    if (comparePedestal) {
      comparePedestal.group.visible = false;
    }
    compareHeightRuler?.setVisible(false);
    if (rootGroup) {
      rootGroup.position.set(0, 0, 0);
      rootGroup.scale.set(1, 1, 1);
      rootGroup.updateMatrixWorld(true);
      physicsSystem?.settle(48);
      particleSystem?.setWorldTransform(1, 0);
      companionParticleSystem?.setWorldTransform(1, 0);
      pedestalGroup.position.set(0, 0, 0);
      pedestalGroup.scale.copy(primaryPedestalScale);
      const baseOutline = 2.15 * 0.0055;
      for (const outline of outlineMeshes) {
        const m = outline.material;
        if (m?.uniforms?.uThickness) {
          m.userData._baseThickness = baseOutline;
          m.uniforms.uThickness.value = baseOutline * currentComicFactor;
        }
      }
      if (restoreCamera) {
        frameCameraForBounds(primaryNormSize, primaryNormCenter, currentEntry, { animate: true });
      }
    }
    syncPedestalVisibility();
    emitState();
  }

  function isComparing() {
    return Boolean(compareGroup);
  }

  function clearCurrentModel() {
    clearSplashPending();
    styleTween = null;
    splashRollTarget = 0;
    currentSplashRoll = 0;
    splashUserMoved = false;
    splashPoseOverride = null;
    activeSplashFraming = null;
    if (splashActive) {
      splashActive = false;
      splashAutoIntro = false;
      styleMode = splashReturnStyle;
      applySplashRimTint(false);
      controls.autoRotate = Boolean(splashReturnTurntable) && !reducedMotion;
    }
    splashEndCallback = null;
    clipGroundTimer = 0;
    clearMixerFinished();
    clearCompareModel({ restoreCamera: false });
    if (mixer) {
      mixer.stopAllAction();
      mixer = null;
    }
    if (companionMixer) {
      companionMixer.stopAllAction();
      companionMixer = null;
    }
    companionAction = null;
    if (particleSystem) {
      scene.remove(particleSystem.points);
      particleSystem.dispose();
      particleSystem = null;
    }
    if (companionParticleSystem) {
      scene.remove(companionParticleSystem.points);
      companionParticleSystem.dispose();
      companionParticleSystem = null;
    }
    billboardController = null;
    companionBillboardController = null;
    physicsSystem = null;
    activeAction = null;
    activeClipName = '';
    clips = [];
    outlineMeshes = [];
    rimMaterials = [];
    baseMaterials = [];
    if (rootGroup) {
      disposeModelHierarchy(rootGroup);
      rootGroup = null;
    }
  }

  function loadGltfUrl(url) {
    return new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });
  }

  async function loadGltfPair(primary, companion, allowMissingCompanion = false) {
    const [a, b] = await Promise.allSettled([primary, companion]);
    if (a.status === 'rejected' || (b.status === 'rejected' && !allowMissingCompanion)) {
      disposeModelHierarchy(a.value?.scene);
      disposeModelHierarchy(b.value?.scene);
      throw a.reason ?? b.reason;
    }
    return [a.value, b.value || null];
  }

  async function loadMirrorGltfPair(url) {
    if (typeof fetch === 'function' && typeof loader.parse === 'function') {
      try {
        const res = await fetch(url, { mode: 'cors' });
        if (res.ok) {
          const buf = await res.arrayBuffer();
          const parseOnce = (ab) => new Promise((resolve, reject) => {
            loader.parse(ab, '', resolve, reject);
          });
          return await loadGltfPair(parseOnce(buf.slice(0)), parseOnce(buf.slice(0)));
        }
      } catch {
        /* Fallback to standard loader.load below */
      }
    }
    return loadGltfPair(loadGltfUrl(url), loadGltfUrl(url));
  }

  function tetherFloatingClipOrbit(clip, { maxDrift = 0.25, damp = 0.04 } = {}) {
    if (!clip || typeof clip.clone !== 'function') return clip;
    const cloned = clip.clone();
    for (const track of cloned.tracks || []) {
      if (!track?.name?.endsWith('.position') || !track.values || track.values.length < 6) continue;
      const vals = track.values;
      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (let i = 0; i < vals.length; i += 3) {
        const x = vals[i];
        const z = vals[i + 2];
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      if ((maxX - minX) > maxDrift || (maxZ - minZ) > maxDrift) {
        const baseX = vals[0];
        const baseZ = vals[2];
        for (let i = 0; i < vals.length; i += 3) {
          vals[i] = baseX + (vals[i] - baseX) * damp;
          vals[i + 2] = baseZ + (vals[i + 2] - baseZ) * damp;
        }
      }
    }
    return cloned;
  }

  function orientArtifactShieldScene(shieldScene, fileOrUrl) {
    if (!shieldScene) return;
    shieldScene.updateMatrixWorld(true);
    const rawBox = computeSkinnedBounds(shieldScene, THREE);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    const rollRad = resolveArtifactShieldRollRad(fileOrUrl);
    const shouldFaceCamera = rawSize.z > rawSize.x * 1.25 || rollRad !== 0;
    if (!shouldFaceCamera) return;
    // WoW shield M2s are authored on the forearm normal (ornate front crest along +X, straps along -X).
    // Euler 'YXZ' rolls the shield upright in its own YZ face plane first, then turns -90° Y so +X faces +Z.
    shieldScene.rotation.order = 'YXZ';
    shieldScene.rotation.set(rollRad, -Math.PI * 0.5, 0);
    shieldScene.updateMatrixWorld(true);
  }

  function composeDualWeaponPair(primaryScene, companionScene, dualPresentation) {
    const pairGroup = new THREE.Group();
    const pivotA = new THREE.Group();
    const pivotB = new THREE.Group();

    const layout = dualPresentation?.layout || 'blades';
    const isMirror = dualPresentation?.mode === 'mirror';

    // Orient shields upright and facing the camera (+Z) BEFORE measuring paired bounds & heights.
    if (layout === 'shield-pair') {
      orientArtifactShieldScene(
        companionScene,
        dualPresentation?.offhandEntry?.file || dualPresentation?.offhandUrl,
      );
    }

    // Use tight posed solid-geometry bounds (ignoring additive/transparent VFX aura quads like
    // wide flame halos on Claws of Ursoc or smoke planes on Spine of Thal'kiel).
    primaryScene.updateMatrixWorld(true);
    companionScene.updateMatrixWorld(true);
    const boxA = computeSkinnedBounds(primaryScene, THREE);
    const boxB = computeSkinnedBounds(companionScene, THREE);
    const sizeA = new THREE.Vector3();
    const centerA = new THREE.Vector3();
    const sizeB = new THREE.Vector3();
    const centerB = new THREE.Vector3();
    boxA.getSize(sizeA);
    boxA.getCenter(centerA);
    boxB.getSize(sizeB);
    boxB.getCenter(centerB);

    const hA = Math.max(0.25, sizeA.y);
    const hB = Math.max(0.25, sizeB.y);
    const spanA = Math.max(sizeA.x, sizeA.z, 0.2);
    const spanB = Math.max(sizeB.x, sizeB.z, 0.2);
    const maxH = Math.max(hA, hB);

    // Center each weapon horizontally and ground its bottom on y = 0 inside its pivot
    primaryScene.position.set(-centerA.x, -boxA.min.y, -centerA.z);
    companionScene.position.set(-centerB.x, -boxB.min.y, -centerB.z);
    pivotA.add(primaryScene);
    pivotB.add(companionScene);

    let liftA = 0;
    let liftB = 0;
    let zA = 0;
    let zB = 0;
    let gap = Math.max(0.07, maxH * 0.09);

    if (layout === 'glaives') {
      pivotA.rotation.set(0, 0.22, 0.13);
      pivotB.rotation.set(0, Math.PI - 0.22, -0.13);
      gap = Math.max(0.02, maxH * 0.025);
    } else if (layout === 'daggers') {
      pivotA.rotation.set(0, 0.16, 0.17);
      pivotB.rotation.set(0, Math.PI - 0.16, -0.17);
      gap = Math.max(0.05, maxH * 0.07);
    } else if (layout === 'fists') {
      pivotA.rotation.set(0, 0.26, 0.08);
      pivotB.rotation.set(0, Math.PI - 0.26, -0.08);
      gap = Math.max(0.07, maxH * 0.14);
    } else if (layout === 'shield-pair') {
      liftA = hA < hB * 0.88 ? (hB - hA) * 0.24 : 0;
      liftB = hB < hA * 0.88 ? (hA - hB) * 0.24 : 0;
      zA = 0.06;
      zB = -0.04;
      pivotA.rotation.set(0, 0.20, 0.10);
      pivotB.rotation.set(0, -0.18, -0.03);
      gap = Math.max(0.05, maxH * 0.055);
    } else if (layout === 'floating-offhand') {
      liftB = Math.max(0.14, hA * 0.42 - hB * 0.24);
      zB = 0.06;
      pivotA.rotation.set(0, 0.48, 0.10);
      pivotB.rotation.set(0, -0.18, 0);
      gap = Math.max(0.07, maxH * 0.09);
    } else if (layout === 'quiver-pair') {
      liftB = Math.max(0.06, (hA - hB) * 0.34);
      zA = 0.04;
      zB = -0.06;
      pivotA.rotation.set(0, 0.12, 0.04);
      pivotB.rotation.set(0, -0.24, -0.14);
      gap = Math.max(0.05, maxH * 0.06);
    } else if (layout === 'offhand-pair') {
      liftB = hB < hA * 0.72 ? Math.max(0.10, hA * 0.40 - hB * 0.40) : 0;
      zB = 0.05;
      pivotA.rotation.set(0, 0.14, 0.08);
      pivotB.rotation.set(0, -0.18, -0.04);
      gap = Math.max(0.05, maxH * 0.07);
    } else {
      // 'blades' (twin swords / twin hammers / Doomhammer + Fury of the Stonemother)
      liftA = hA < hB * 0.88 ? (hB - hA) * 0.16 : 0;
      liftB = hB < hA * 0.88 ? (hA - hB) * 0.16 : 0;
      pivotA.rotation.set(0, 0.16, 0.11);
      pivotB.rotation.set(0, isMirror ? Math.PI - 0.16 : -0.16, -0.11);
      gap = Math.max(0.07, maxH * 0.09);
    }

    // Measure post-rotation solid bounds of each pivot so side-by-side weapons keep an exact,
    // tight edge-to-edge gap with zero overlap and zero oversized VFX-inflated chasm.
    pivotA.position.set(0, liftA, zA);
    pivotB.position.set(0, liftB, zB);
    pivotA.updateMatrixWorld(true);
    pivotB.updateMatrixWorld(true);
    const rotBoxA = computeSkinnedBounds(pivotA, THREE);
    const rotBoxB = computeSkinnedBounds(pivotB, THREE);
    if (Number.isFinite(rotBoxA.max.x) && Number.isFinite(rotBoxB.min.x)) {
      pivotA.position.x = -gap * 0.5 - rotBoxA.max.x;
      pivotB.position.x = gap * 0.5 - rotBoxB.min.x;
    } else {
      const fallbackSep = Math.max(spanA, spanB, 0.25) * 0.65;
      pivotA.position.x = -fallbackSep;
      pivotB.position.x = fallbackSep;
    }

    pairGroup.add(pivotA, pivotB);
    pairGroup.updateMatrixWorld(true);
    return pairGroup;
  }

  async function loadModel(entry, {
    triggerSplash = false,
    splashAutoExit = true,
    splashAnimateEnter = true,
    splashHoldMs = 2350,
    splashReturnStyle: requestedReturnStyle,
    lighting,
    keepPreviousWhileLoading = false,
    preserveCamera = false,
    onSplashStart,
    onSplashEnd,
  } = {}) {
    const token = ++loadToken;
    const savedCamState = (preserveCamera && rootGroup && !splashActive)
      ? {
          pos: camera.position.clone(),
          target: controls.target.clone(),
          fov: camera.fov,
          preset: activeCameraPreset,
        }
      : null;
    if (!keepPreviousWhileLoading || !entry?.url) {
      clearCurrentModel();
      currentEntry = entry;
    }
    if (!entry?.url) throw new Error('Missing 3D model URL');

    const dualPres = entry.dualPresentation || null;
    let gltf = null;
    let companionGltf = null;
    const primaryUrl = cacheBustedModelUrl(entry);

    if (dualPres?.mode === 'mirror') {
      [gltf, companionGltf] = await loadMirrorGltfPair(primaryUrl);
    } else if (dualPres?.mode === 'pair' && dualPres.offhandUrl) {
      const offUrl = cacheBustedModelUrl({ ...(dualPres.offhandEntry || {}), url: dualPres.offhandUrl });
      [gltf, companionGltf] = await loadGltfPair(loadGltfUrl(primaryUrl), loadGltfUrl(offUrl), true);
    } else {
      gltf = await loadGltfUrl(primaryUrl);
    }
    if (disposed || token !== loadToken) {
      disposeModelHierarchy(gltf?.scene);
      disposeModelHierarchy(companionGltf?.scene);
      return null;
    }
    if (keepPreviousWhileLoading) {
      clearCurrentModel();
      currentEntry = entry;
    }

    // Honor curated lighting from explicit option or manifest entry (preserving user's colour-lighting-off choice)
    const explicitLight = normalizeLightingKey(lighting);
    const entryLight = normalizeLightingKey(entry.lighting)
      || normalizeLightingKey(defaultLightingForSplashEntry(entry));
    if (entryLight && entryLight !== 'neutral') {
      lastColoredLighting = entryLight;
    }
    if (explicitLight) {
      lightingKey = explicitLight;
      if (explicitLight !== 'neutral') lastColoredLighting = explicitLight;
    } else if (userExplicitNeutral) {
      lightingKey = 'neutral';
    } else if (entryLight) {
      lightingKey = entryLight;
    }

    const primaryModel = gltf.scene;
    const companionModel = companionGltf?.scene || null;

    // Setup AnimationMixer & evaluate the live default turntable pose (Ready, falling back to Stand/Idle) + PHYS gravity BEFORE measuring bounds,
    // so skinned/animated models (like Queen Azshara's coiled tail) and gravity-draped hair/cloth
    // (like Lor'themar's ponytail) are grounded & framed accurately on y = 0.
    const rawPhysics = gltf.userData?.m2Physics
      || gltf.parser?.json?.extras?.m2Physics
      || gltf.parser?.json?.asset?.extras?.m2Physics
      || null;
    // Create physics system BEFORE mixer runs so bindLocalQuat preserves the true glTF bind pose
    physicsSystem = createM2PhysicsSystem(THREE, {
      model: primaryModel,
      normScale: 1,
      rawPhysics,
    });
    const isSoloFloatingOffhand = entry?.category === 'artifact'
      && entry?.wieldLayout === 'floating-offhand'
      && entry?.activeWieldMode === 'offhand';
    clips = (gltf.animations || []).map(c => (isSoloFloatingOffhand ? tetherFloatingClipOrbit(c) : c));
    const idleClip = clips.length ? pickDefaultTurntableClip(clips) : null;
    if (clips.length) {
      mixer = new THREE.AnimationMixer(primaryModel);
      mixer.timeScale = timeScale;
      if (idleClip) {
        const probeAction = mixer.clipAction(idleClip);
        probeAction.reset();
        probeAction.setLoop(THREE.LoopRepeat, Infinity);
        probeAction.play();
        mixer.update(0.05);
      }
    }
    const rawCompanionClips = companionGltf?.animations || [];
    const companionClips = dualPres?.layout === 'floating-offhand'
      ? rawCompanionClips.map(c => tetherFloatingClipOrbit(c))
      : rawCompanionClips;
    const companionIdleClip = companionClips.length ? pickDefaultTurntableClip(companionClips) : null;
    if (companionModel && companionClips.length) {
      companionMixer = new THREE.AnimationMixer(companionModel);
      companionMixer.timeScale = timeScale;
      if (companionIdleClip) {
        companionAction = companionMixer.clipAction(companionIdleClip);
        companionAction.reset();
        companionAction.setLoop(THREE.LoopRepeat, Infinity);
        companionAction.play();
        companionMixer.update(0.05);
      }
    }
    if (physicsSystem) {
      primaryModel.updateMatrixWorld(true);
      physicsSystem.settle(48);
      primaryModel.updateMatrixWorld(true);
    }

    if (!companionModel && isSoloShieldEntry(entry)) {
      orientArtifactShieldScene(primaryModel, entry.file || entry.url);
    }

    const model = companionModel
      ? composeDualWeaponPair(primaryModel, companionModel, dualPres)
      : primaryModel;
    const wrapper = new THREE.Group();
    wrapper.add(model);

    // Normalize true animated bounding box to a clean ~2.15-unit hero height, centered by stance footprint & resting squarely on y = 0.
    // For paired dual-wield weapons, center horizontally on the true geometric pair center so elevated/asymmetric off-hands never shift off-plinth!
    const rawPlacement = computeModelPlacement(model, THREE);
    const rawBox = rawPlacement.box;
    const rawSize = new THREE.Vector3();
    const rawGeoCenter = new THREE.Vector3();
    rawBox.getSize(rawSize);
    rawBox.getCenter(rawGeoCenter);
    const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
    const targetSpan = 2.15;
    const normScale = targetSpan / maxDim;

    const anchorX = companionModel ? rawGeoCenter.x : rawPlacement.stanceX;
    const anchorZ = companionModel ? rawGeoCenter.z : rawPlacement.stanceZ;
    const anchorY = companionModel ? rawBox.min.y : rawPlacement.groundY;

    model.scale.setScalar(normScale);
    model.position.set(
      -anchorX * normScale,
      -anchorY * normScale,
      -anchorZ * normScale,
    );
    wrapper.updateMatrixWorld(true);

    let normPlacement = computeModelPlacement(wrapper, THREE);
    if (companionModel) {
      const pairNormBox = normPlacement.box;
      const pairNormCenter = new THREE.Vector3();
      pairNormBox.getCenter(pairNormCenter);
      if (Math.abs(pairNormBox.min.y) > 0.001) model.position.y -= pairNormBox.min.y;
      if (Math.abs(pairNormCenter.x) > 0.005) model.position.x -= pairNormCenter.x;
      if (Math.abs(pairNormCenter.z) > 0.005) model.position.z -= pairNormCenter.z;
      wrapper.updateMatrixWorld(true);
      normPlacement = computeModelPlacement(wrapper, THREE);
    } else if (
      (Number.isFinite(normPlacement.groundY) && Math.abs(normPlacement.groundY) > 0.001)
      || (Number.isFinite(normPlacement.stanceX) && Math.abs(normPlacement.stanceX) > 0.005)
      || (Number.isFinite(normPlacement.stanceZ) && Math.abs(normPlacement.stanceZ) > 0.005)
    ) {
      if (Number.isFinite(normPlacement.groundY)) model.position.y -= normPlacement.groundY;
      if (Number.isFinite(normPlacement.stanceX)) model.position.x -= normPlacement.stanceX;
      if (Number.isFinite(normPlacement.stanceZ)) model.position.z -= normPlacement.stanceZ;
      wrapper.updateMatrixWorld(true);
      normPlacement = computeModelPlacement(wrapper, THREE);
    }
    const normBox = normPlacement.box;
    const normSize = new THREE.Vector3();
    const normCenter = new THREE.Vector3();
    normBox.getSize(normSize);
    normBox.getCenter(normCenter);

    const preset = LIGHTING_PRESETS[lightingKey] || LIGHTING_PRESETS.gold;
    const normalBlending = THREE.NormalBlending ?? 1;
    // View-space outline thickness in normalized world units (invariant to raw model scale & scaled bone attachments)
    const outlineThickness = targetSpan * 0.0055;
    const opaqueOutlineMat = createOutlineMaterial(THREE, outlineThickness);
    const alphaOutlineMats = new Map();
    const toAttachOutlines = [];
    let hasAdditiveMaterials = false;

    await resolveM2Tex2Materials(gltf, primaryModel, THREE);
    if (companionGltf && companionModel) {
      await resolveM2Tex2Materials(companionGltf, companionModel, THREE);
    }
    if (disposed || token !== loadToken) {
      opaqueOutlineMat.dispose();
      disposeModelHierarchy(wrapper);
      return null;
    }

    model.traverse(node => {
      if (!node.isMesh) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      let skipOutline = false;
      let alphaMaskMat = null;
      for (const mat of mats) {
        if (!mat) {
          skipOutline = true;
          continue;
        }
        baseMaterials.push(mat);
        if (mat.userData?.m2Blend === 'add' || node.userData?.m2Blend === 'add') {
          skipOutline = true;
          hasAdditiveMaterials = true;
          mat.transparent = true;
          mat.depthWrite = false;
          // Additive WoW materials are unlit pure emission (avoid double-brightening via diffuse lights)
          if (mat.emissiveMap && mat.color) mat.color.setRGB(0, 0, 0);
          if ('emissiveIntensity' in mat) mat.emissiveIntensity = 0.92;
          mat.blending = THREE.CustomBlending;
          mat.blendEquation = THREE.AddEquation;
          mat.blendSrc = THREE.SrcAlphaFactor;
          mat.blendDst = THREE.OneFactor;
          mat.blendSrcAlpha = THREE.ZeroFactor;
          mat.blendDstAlpha = THREE.OneFactor;
          applyRimShader(mat, THREE, preset.rimColor, { includeRim: false });
          mat.needsUpdate = true;
        } else {
          const nativeDoubleSided = mat.side === THREE.DoubleSide;
          const isUnlit = mat.userData?.m2Emissive === 'unlit';
          if (mat.userData?.m2Emissive === 'glowMap' && 'emissiveIntensity' in mat) {
            mat.emissiveIntensity = 1.35;
          } else if (isUnlit && mat.emissiveMap) {
            // WoW unlit materials should not stack full PBR diffuse lighting + 0.65 emissive into blown-out white
            if (mat.color) mat.color.multiplyScalar(0.38);
            if ('emissiveIntensity' in mat) mat.emissiveIntensity = 0.85;
          } else if (mat.emissiveMap && !isUnlit && 'emissiveIntensity' in mat) {
            mat.emissiveIntensity = 1.18;
          }
          if (mat.alphaTest > 0) mat.side = THREE.DoubleSide;
          const includeRim = !mat.transparent && !isUnlit;
          applyRimShader(mat, THREE, preset.rimColor, { includeRim });
          if (includeRim) rimMaterials.push(mat);
          if (isOutlineSkippedMaterial(mat, node, normalBlending) || (nativeDoubleSided && !(mat.alphaTest > 0))) {
            skipOutline = true;
          } else if (mat.alphaTest > 0) {
            const uvChannel = mat.map?.channel === 1 ? 1 : 0;
            const hasUvAttr = uvChannel === 1 ? Boolean(node.geometry?.attributes?.uv1) : Boolean(node.geometry?.attributes?.uv);
            if (mat.map && hasUvAttr && !mat.userData?.m2Tex2) {
              alphaMaskMat = mat;
            } else {
              skipOutline = true;
            }
          }
        }
      }
      if (!skipOutline) {
        toAttachOutlines.push({ node, alphaMaskMat });
      }
    });

    // Inverted-hull skinned ink outlines sharing the live skeleton for Borderlands Comic look
    // Strictly skips transparent gradients / additive FX / thin double-sided cards and alpha-discards MASK cutouts along true silhouette.
    let usedOpaqueOutline = false;
    for (const { node: mesh, alphaMaskMat } of toAttachOutlines) {
      let chosenOutlineMat = opaqueOutlineMat;
      if (alphaMaskMat) {
        const uvChannel = alphaMaskMat.map?.channel === 1 ? 1 : 0;
        const key = `${alphaMaskMat.map.uuid}:${uvChannel}`;
        chosenOutlineMat = alphaOutlineMats.get(key);
        if (!chosenOutlineMat) {
          chosenOutlineMat = createOutlineMaterial(THREE, outlineThickness, {
            map: alphaMaskMat.map,
            alphaTest: alphaMaskMat.alphaTest,
            uvChannel,
          });
          alphaOutlineMats.set(key, chosenOutlineMat);
        }
      } else {
        usedOpaqueOutline = true;
      }

      let outline;
      if (mesh.isSkinnedMesh && mesh.skeleton) {
        outline = new THREE.SkinnedMesh(mesh.geometry, chosenOutlineMat);
        outline.bind(mesh.skeleton, mesh.bindMatrix);
        outline.position.copy(mesh.position);
        outline.quaternion.copy(mesh.quaternion);
        outline.scale.copy(mesh.scale);
        mesh.parent?.add(outline);
      } else {
        outline = new THREE.Mesh(mesh.geometry, chosenOutlineMat);
        mesh.add(outline);
      }
      outline.name = `${mesh.name || 'mesh'}__outline`;
      outline.userData._isOutline = true;
      outline.frustumCulled = false;
      outline.visible = styleMode === 'comic';
      outlineMeshes.push(outline);
    }
    if (!usedOpaqueOutline) {
      opaqueOutlineMat.dispose();
    }

    rootGroup = wrapper;
    scene.add(wrapper);

    // Save primary normalized bounds, settled M2 mesh height & DB2 encounter height for camera presets and Compare Mode
    primaryMeshHeight = Math.max(0.25, rawSize.y);
    primaryRawHeight = Number(entry.height) > 0 ? Number(entry.height) : primaryMeshHeight;
    primaryNormSize.copy(normSize);
    primaryNormCenter.copy(normCenter);
    primaryFootSpan = Math.max(normPlacement.footSpanX || normSize.x, normPlacement.footSpanZ || normSize.z, 0.25);

    // Phase 3: Live M2 bone-attached particle emitter replay, billboard glow bones, & real-time PHYS gravity
    const rawEmitters = gltf.userData?.m2Emitters
      || gltf.scene?.userData?.m2Emitters
      || gltf.parser?.json?.extras?.m2Emitters
      || gltf.parser?.json?.asset?.extras?.m2Emitters
      || [];
    const rawBillboardBones = gltf.userData?.m2BillboardBones
      || gltf.parser?.json?.extras?.m2BillboardBones
      || gltf.parser?.json?.asset?.extras?.m2BillboardBones
      || [];
    billboardController = createBillboardBoneController(THREE, {
      model: primaryModel,
      rawBillboardBones,
    });
    if (companionGltf && companionModel) {
      const compBillboardBones = companionGltf.userData?.m2BillboardBones
        || companionGltf.parser?.json?.extras?.m2BillboardBones
        || companionGltf.parser?.json?.asset?.extras?.m2BillboardBones
        || [];
      companionBillboardController = createBillboardBoneController(THREE, {
        model: companionModel,
        rawBillboardBones: compBillboardBones,
      });
    }
    if (physicsSystem) {
      wrapper.updateMatrixWorld(true);
      physicsSystem.settle(48);
    }

    particleSystem = createBossParticleSystem(THREE, {
      model: primaryModel,
      gltfParser: gltf.parser,
      normScale,
      normBox,
      normSize,
      normCenter,
      rawEmitters,
      hasAdditiveMaterials,
      preset,
      initialClipName: idleClip?.name || 'Ready',
    });
    if (particleSystem) {
      particleSystem.points.visible = particlesEnabled;
      scene.add(particleSystem.points);
    }
    if (companionGltf && companionModel) {
      const compEmitters = companionGltf.userData?.m2Emitters
        || companionGltf.scene?.userData?.m2Emitters
        || companionGltf.parser?.json?.extras?.m2Emitters
        || companionGltf.parser?.json?.asset?.extras?.m2Emitters
        || [];
      if (compEmitters.length) {
        companionParticleSystem = createBossParticleSystem(THREE, {
          model: companionModel,
          gltfParser: companionGltf.parser,
          normScale,
          normBox,
          normSize,
          normCenter,
          rawEmitters: compEmitters,
          hasAdditiveMaterials,
          preset,
          initialClipName: companionIdleClip?.name || 'Ready',
        });
        if (companionParticleSystem) {
          companionParticleSystem.points.visible = particlesEnabled;
          scene.add(companionParticleSystem.points);
        }
      }
    }

    // Frame camera generously around the centered turntable axis + optional curated framing overrides.
    // Include tall FX/orb/flame plumes above solidBox (capped at +22%) so heads/flames never clip top edge.
    const extraTop = Math.min(normSize.y * 0.22, Math.max(0, (normPlacement.fullMaxY ?? normBox.max.y) - normBox.max.y));
    const frameSize = new THREE.Vector3(normSize.x, normSize.y + extraTop, normSize.z);
    const frameCenter = new THREE.Vector3(normCenter.x, normCenter.y + extraTop * 0.5, normCenter.z);
    frameCameraForBounds(frameSize, frameCenter, entry, { animate: false });
    if (savedCamState && !triggerSplash) {
      camera.position.copy(savedCamState.pos);
      controls.target.copy(savedCamState.target);
      camera.fov = savedCamState.fov;
      camera.updateProjectionMatrix();
      controls.update();
      activeCameraPreset = savedCamState.preset;
    }

    // Scale studio plinth to grounded stance footprint (not full wingspan!) so dragons, mounts,
    // world bosses, and wide-weapon heroes sit cleanly on proportioned plinths without edge clipping.
    const groundedSpan = Math.max(normPlacement.footSpanX || normSize.x, normPlacement.footSpanZ || normSize.z);
    const bodySpan = Math.max(normSize.x, normSize.z);
    const blendedFoot = groundedSpan * 0.72 + Math.min(bodySpan, 1.85) * 0.28;
    const footRadius = clamp(blendedFoot * 0.56, 0.78, 1.16);
    pedestalGroup.position.set(0, 0, 0);
    pedestalGroup.scale.set(footRadius, clamp(footRadius, 0.82, 1.05), footRadius);
    primaryPedestalScale.copy(pedestalGroup.scale);
    pedestal.setContactRadius(clamp(blendedFoot * 0.48 / footRadius, 0.52, 1.02));

    resolvedAutoPlinth = resolveDefaultPlinth(entry);
    applyActivePlinthConfig();

    userExplicitLighting = userExplicitNeutral;
    applyLighting(lightingKey, { fromModelLoad: true });
    applyStyleMode(styleMode, { animate: false });
    if (silhouetteActive || currentSilhouetteFactor > 0.001) {
      silhouetteTween = null;
      applySilhouetteVisuals(silhouetteActive ? 1 : 0);
    }

    if (mixer) {
      mixer.stopAllAction();
    }
    if (triggerSplash) {
      enterSplash({
        autoExit: splashAutoExit,
        holdMs: splashHoldMs,
        returnStyle: requestedReturnStyle || styleMode || 'classic',
        animateEnter: splashAnimateEnter,
        onSplashStart,
        onSplashEnd,
      });
    } else if (idleClip) {
      playClip(idleClip.name, { fade: 0, startTime: reducedMotion ? 0 : 0.05, freezeAt: reducedMotion ? 0 : null });
    } else {
      physicsSystem?.settle(36);
      billboardController?.update(camera);
      emitState();
    }

    return {
      clips: clips.map(c => c.name),
      size: normSize,
      emitterCount: (particleSystem?.emitterCount || 0) + (companionParticleSystem?.emitterCount || 0),
      physicsBoneCount: physicsSystem?.boneCount || 0,
      billboardBoneCount: (billboardController?.count || 0) + (companionBillboardController?.count || 0),
    };
  }

  async function loadCompareModel(entry) {
    if (!entry?.url || !rootGroup) throw new Error('Missing comparison 3D model URL');
    const token = ++compareLoadToken;

    // Clean any previous compare model without snapping primary camera yet
    if (compareMixer) {
      compareMixer.stopAllAction();
      compareMixer = null;
    }
    compareAction = null;
    if (compareParticleSystem) {
      scene.remove(compareParticleSystem.points);
      compareParticleSystem.dispose();
      compareParticleSystem = null;
    }
    compareBillboardController = null;
    comparePhysicsSystem = null;
    compareOutlineMeshes = [];
    compareRimMaterials = [];
    compareBaseMaterials = [];
    if (compareGroup) {
      disposeModelHierarchy(compareGroup);
      compareGroup = null;
    }

    const gltf = await new Promise((resolve, reject) => {
      loader.load(cacheBustedModelUrl(entry), resolve, undefined, reject);
    });
    if (disposed || token !== compareLoadToken || !rootGroup) {
      disposeModelHierarchy(gltf?.scene);
      return null;
    }

    compareEntry = entry;
    const model = gltf.scene;
    const wrapper = new THREE.Group();
    wrapper.add(model);

    const compareRawPhysics = gltf.userData?.m2Physics
      || gltf.parser?.json?.extras?.m2Physics
      || gltf.parser?.json?.asset?.extras?.m2Physics
      || null;
    comparePhysicsSystem = createM2PhysicsSystem(THREE, {
      model,
      normScale: 1,
      rawPhysics: compareRawPhysics,
    });

    compareClips = gltf.animations || [];
    const idleClip = compareClips.length ? pickDefaultTurntableClip(compareClips) : null;
    if (compareClips.length) {
      compareMixer = new THREE.AnimationMixer(model);
      compareMixer.timeScale = timeScale;
      if (idleClip) {
        compareAction = compareMixer.clipAction(idleClip);
        compareAction.reset();
        compareAction.setLoop(THREE.LoopRepeat, Infinity);
        compareAction.play();
        compareAction.paused = paused;
        compareMixer.update(0.05);
      }
    }
    if (comparePhysicsSystem) {
      model.updateMatrixWorld(true);
      comparePhysicsSystem.settle(48);
      model.updateMatrixWorld(true);
    }
    if (isSoloShieldEntry(entry)) {
      orientArtifactShieldScene(model, entry.file || entry.url);
    }

    const rawPlacement = computeModelPlacement(model, THREE);
    const rawBox = rawPlacement.box;
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
    const baseSpan = 2.15;
    const normScale = baseSpan / maxDim;

    model.scale.setScalar(normScale);
    model.position.set(
      -rawPlacement.stanceX * normScale,
      -rawPlacement.groundY * normScale,
      -rawPlacement.stanceZ * normScale,
    );
    wrapper.updateMatrixWorld(true);

    let normPlacement = computeModelPlacement(wrapper, THREE);
    if (
      (Number.isFinite(normPlacement.groundY) && Math.abs(normPlacement.groundY) > 0.001)
      || (Number.isFinite(normPlacement.stanceX) && Math.abs(normPlacement.stanceX) > 0.005)
      || (Number.isFinite(normPlacement.stanceZ) && Math.abs(normPlacement.stanceZ) > 0.005)
    ) {
      if (Number.isFinite(normPlacement.groundY)) model.position.y -= normPlacement.groundY;
      if (Number.isFinite(normPlacement.stanceX)) model.position.x -= normPlacement.stanceX;
      if (Number.isFinite(normPlacement.stanceZ)) model.position.z -= normPlacement.stanceZ;
      wrapper.updateMatrixWorld(true);
      normPlacement = computeModelPlacement(wrapper, THREE);
    }
    const normBox = normPlacement.box;
    const normSize = new THREE.Vector3();
    const normCenter = new THREE.Vector3();
    normBox.getSize(normSize);
    normBox.getCenter(normCenter);

    const preset = LIGHTING_PRESETS[lightingKey] || LIGHTING_PRESETS.gold;
    const normalBlending = THREE.NormalBlending ?? 1;
    // View-space outline thickness in normalized world units (invariant to raw model scale & scaled bone attachments)
    const outlineThickness = baseSpan * 0.0055;
    const opaqueOutlineMat = createOutlineMaterial(THREE, outlineThickness);
    const alphaOutlineMats = new Map();
    const toAttachOutlines = [];
    let hasAdditiveMaterials = false;

    await resolveM2Tex2Materials(gltf, model, THREE);
    if (disposed || token !== compareLoadToken) {
      opaqueOutlineMat.dispose();
      disposeModelHierarchy(wrapper);
      return null;
    }

    model.traverse(node => {
      if (!node.isMesh) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      let skipOutline = false;
      let alphaMaskMat = null;
      for (const mat of mats) {
        if (!mat) {
          skipOutline = true;
          continue;
        }
        compareBaseMaterials.push(mat);
        if (mat.userData?.m2Blend === 'add' || node.userData?.m2Blend === 'add') {
          skipOutline = true;
          hasAdditiveMaterials = true;
          mat.transparent = true;
          mat.depthWrite = false;
          // Additive WoW materials are unlit pure emission (avoid double-brightening via diffuse lights)
          if (mat.emissiveMap && mat.color) mat.color.setRGB(0, 0, 0);
          if ('emissiveIntensity' in mat) mat.emissiveIntensity = 0.92;
          mat.blending = THREE.CustomBlending;
          mat.blendEquation = THREE.AddEquation;
          mat.blendSrc = THREE.SrcAlphaFactor;
          mat.blendDst = THREE.OneFactor;
          mat.blendSrcAlpha = THREE.ZeroFactor;
          mat.blendDstAlpha = THREE.OneFactor;
          applyRimShader(mat, THREE, lightTargets.rim.getHex(), { includeRim: false });
          mat.needsUpdate = true;
        } else {
          const nativeDoubleSided = mat.side === THREE.DoubleSide;
          const isUnlit = mat.userData?.m2Emissive === 'unlit';
          if (mat.userData?.m2Emissive === 'glowMap' && 'emissiveIntensity' in mat) {
            mat.emissiveIntensity = 1.35;
          } else if (isUnlit && mat.emissiveMap) {
            if (mat.color) mat.color.multiplyScalar(0.38);
            if ('emissiveIntensity' in mat) mat.emissiveIntensity = 0.85;
          } else if (mat.emissiveMap && !isUnlit && 'emissiveIntensity' in mat) {
            mat.emissiveIntensity = 1.18;
          }
          if (mat.alphaTest > 0) mat.side = THREE.DoubleSide;
          const includeRim = !mat.transparent && !isUnlit;
          applyRimShader(mat, THREE, lightTargets.rim.getHex(), { includeRim });
          if (includeRim) compareRimMaterials.push(mat);
          if (isOutlineSkippedMaterial(mat, node, normalBlending) || (nativeDoubleSided && !(mat.alphaTest > 0))) {
            skipOutline = true;
          } else if (mat.alphaTest > 0) {
            const uvChannel = mat.map?.channel === 1 ? 1 : 0;
            const hasUvAttr = uvChannel === 1 ? Boolean(node.geometry?.attributes?.uv1) : Boolean(node.geometry?.attributes?.uv);
            if (mat.map && hasUvAttr && !mat.userData?.m2Tex2) {
              alphaMaskMat = mat;
            } else {
              skipOutline = true;
            }
          }
        }
      }
      if (!skipOutline) {
        toAttachOutlines.push({ node, alphaMaskMat });
      }
    });

    let usedOpaqueOutline = false;
    for (const { node: mesh, alphaMaskMat } of toAttachOutlines) {
      let chosenOutlineMat = opaqueOutlineMat;
      if (alphaMaskMat) {
        const uvChannel = alphaMaskMat.map?.channel === 1 ? 1 : 0;
        const key = `${alphaMaskMat.map.uuid}:${uvChannel}`;
        chosenOutlineMat = alphaOutlineMats.get(key);
        if (!chosenOutlineMat) {
          chosenOutlineMat = createOutlineMaterial(THREE, outlineThickness, {
            map: alphaMaskMat.map,
            alphaTest: alphaMaskMat.alphaTest,
            uvChannel,
          });
          alphaOutlineMats.set(key, chosenOutlineMat);
        }
      } else {
        usedOpaqueOutline = true;
      }
      let outline;
      if (mesh.isSkinnedMesh && mesh.skeleton) {
        outline = new THREE.SkinnedMesh(mesh.geometry, chosenOutlineMat);
        outline.bind(mesh.skeleton, mesh.bindMatrix);
        outline.position.copy(mesh.position);
        outline.quaternion.copy(mesh.quaternion);
        outline.scale.copy(mesh.scale);
        mesh.parent?.add(outline);
      } else {
        outline = new THREE.Mesh(mesh.geometry, chosenOutlineMat);
        mesh.add(outline);
      }
      outline.name = `${mesh.name || 'mesh'}__outline`;
      outline.userData._isOutline = true;
      outline.frustumCulled = false;
      outline.visible = styleMode === 'comic';
      compareOutlineMeshes.push(outline);
    }
    if (!usedOpaqueOutline) opaqueOutlineMat.dispose();

    compareMeshHeight = Math.max(0.25, rawSize.y);
    compareRawHeight = Number(entry.height) > 0 ? Math.max(0.25, Number(entry.height)) : compareMeshHeight;
    compareNormSize.copy(normSize);
    compareNormCenter.copy(normCenter);
    compareFootSpan = Math.max(normPlacement.footSpanX || normSize.x, normPlacement.footSpanZ || normSize.z, 0.25);

    compareGroup = wrapper;
    scene.add(wrapper);

    if (!comparePedestal) {
      comparePedestal = createPlinthController(THREE, {
        loader,
        initialMode: getEffectivePlinthMode(),
        initialSimpleFinish: plinthSimpleFinish,
        initialThemedId: activeThemedPlinthId,
        initialAccentColor: lightTargets.pedestalCurrent.getHex(),
        enableUplight: false,
      });
      scene.add(comparePedestal.group);
    }
    comparePedestal.setAccentColor(lightTargets.pedestalCurrent);

    // Optional M2 particles, billboards & gravity physics for compare model
    const rawEmitters = gltf.userData?.m2Emitters
      || gltf.scene?.userData?.m2Emitters
      || gltf.parser?.json?.extras?.m2Emitters
      || gltf.parser?.json?.asset?.extras?.m2Emitters
      || [];
    const rawBillboardBones = gltf.userData?.m2BillboardBones
      || gltf.parser?.json?.extras?.m2BillboardBones
      || gltf.parser?.json?.asset?.extras?.m2BillboardBones
      || [];
    compareBillboardController = createBillboardBoneController(THREE, {
      model,
      rawBillboardBones,
    });

    compareParticleSystem = createBossParticleSystem(THREE, {
      model,
      gltfParser: gltf.parser,
      normScale,
      normBox,
      normSize,
      normCenter,
      rawEmitters,
      hasAdditiveMaterials,
      preset,
      initialClipName: idleClip?.name || 'Ready',
    });
    if (compareParticleSystem) {
      compareParticleSystem.points.visible = particlesEnabled;
      scene.add(compareParticleSystem.points);
    }

    const layoutInfo = applyCompareLayout({ animateCamera: true });
    if (activeClipName && compareMixer && compareClips.length) {
      syncCompareClip(activeClipName, { fade: 0 });
    }
    applyStyleMode(styleMode);
    computeCombinedLightTargets({ snap: false });
    emitState();

    return layoutInfo;
  }

  function computeCompareMetrics() {
    const h1 = compareHeightSource === 'natural'
      ? Math.max(0.25, primaryMeshHeight)
      : Math.max(0.25, primaryRawHeight);
    const h2 = compareHeightSource === 'natural'
      ? Math.max(0.25, compareMeshHeight)
      : Math.max(0.25, compareRawHeight);
    const trueRatio = Math.max(h1, h2) / Math.min(h1, h2);
    let visualRatio = trueRatio;
    let isCapped = false;
    let effectiveScaleMode = 'true';
    if (compareScaleMode === 'fitted') {
      visualRatio = clamp(trueRatio, 1, 6);
      isCapped = trueRatio > 6.01;
      effectiveScaleMode = 'fitted';
    } else if (compareScaleMode === 'true') {
      visualRatio = clamp(trueRatio, 1, 120);
      isCapped = trueRatio > 120;
      effectiveScaleMode = 'true';
    } else if (trueRatio > 12) {
      // 'auto': true 1:1 up to 12:1, gracefully fitted above 12:1 with explicit UI pill to toggle True 1:1
      visualRatio = 6;
      isCapped = true;
      effectiveScaleMode = 'fitted';
    }
    return { h1, h2, trueRatio, visualRatio, isCapped, effectiveScaleMode };
  }

  function applyCompareLayout({ animateCamera = true } = {}) {
    if (!rootGroup || !compareGroup) return null;
    const { h1, h2, trueRatio, visualRatio, isCapped, effectiveScaleMode } = computeCompareMetrics();
    const primaryY = Math.max(0.2, primaryNormSize.y);
    const compareY = Math.max(0.2, compareNormSize.y);
    const maxHeroHeight = 2.35;
    let pScale = 1;
    let cScale = 1;
    if (h1 >= h2) {
      pScale = maxHeroHeight / primaryY;
      cScale = (maxHeroHeight / visualRatio) / compareY;
    } else {
      cScale = maxHeroHeight / compareY;
      pScale = (maxHeroHeight / visualRatio) / primaryY;
    }

    rootGroup.scale.setScalar(pScale);
    compareGroup.scale.setScalar(cScale);

    // Scale Compare Mode comic outline thickness smoothly with each hero's scale
    const baseOutline = 2.15 * 0.0055;
    const pOutlineScale = clamp(pScale, 0.28, 1.18);
    const cOutlineScale = clamp(cScale, 0.28, 1.18);
    for (const outline of compareOutlineMeshes) {
      const m = outline.material;
      if (m?.uniforms?.uThickness) {
        m.userData._baseThickness = baseOutline * cOutlineScale;
        m.uniforms.uThickness.value = m.userData._baseThickness * currentComicFactor;
      }
    }
    for (const outline of outlineMeshes) {
      const m = outline.material;
      if (m?.uniforms?.uThickness) {
        m.userData._baseThickness = baseOutline * pOutlineScale;
        m.uniforms.uThickness.value = m.userData._baseThickness * currentComicFactor;
      }
    }

    // Symmetric plinth sizing using identical footSpan formula & proportional pedestal thickness
    const pFoot = clamp(primaryFootSpan * pScale * 0.54, 0.22, 1.24);
    const cFoot = clamp(compareFootSpan * cScale * 0.54, 0.22, 1.24);
    const pWidth = Math.max(0.45, primaryNormSize.x * pScale, pFoot * 2.1);
    const cWidth = Math.max(0.45, compareNormSize.x * cScale, cFoot * 2.1);
    const gap = clamp((pWidth + cWidth) * 0.14, 0.36, 0.95);
    const totalW = pWidth + cWidth + gap;
    const x1 = -totalW * 0.5 + pWidth * 0.5;
    const x2 = totalW * 0.5 - cWidth * 0.5;

    rootGroup.position.set(x1, 0, 0);
    compareGroup.position.set(x2, 0, 0);
    rootGroup.updateMatrixWorld(true);
    compareGroup.updateMatrixWorld(true);

    pedestalGroup.position.set(x1, 0, 0);
    pedestalGroup.scale.set(pFoot, clamp(pFoot * 0.85, 0.22, 1.0), pFoot);
    if (comparePedestal) {
      comparePedestal.group.position.set(x2, 0, 0);
      comparePedestal.group.scale.set(cFoot, clamp(cFoot * 0.85, 0.22, 1.0), cFoot);
    }
    applyActivePlinthConfig();

    // Re-settle BOTH physics systems & rescale BOTH particle systems after world scale/position update
    if (physicsSystem) {
      physicsSystem.settle(48);
    }
    if (comparePhysicsSystem) {
      comparePhysicsSystem.settle(48);
    }
    particleSystem?.setWorldTransform(pScale, x1);
    companionParticleSystem?.setWorldTransform(pScale, x1);
    compareParticleSystem?.setWorldTransform(cScale, x2);

    // Update 3D studio metric height ruler backdrop behind the two models
    const primaryWorldY = primaryY * pScale;
    const compareWorldY = compareY * cScale;
    const maxWorldY = Math.max(primaryWorldY, compareWorldY);
    const maxMeters = Math.max(h1, h2);
    const maxDepth = Math.max(primaryNormSize.z * pScale, compareNormSize.z * cScale);
    if (compareHeightRuler) {
      compareHeightRuler.update({
        totalW,
        maxWorldY,
        maxMeters,
        primaryWorldY,
        compareWorldY,
        primaryMeters: h1,
        compareMeters: h2,
        zBack: -maxDepth * 0.55 - 0.38,
        isCapped,
      });
      compareHeightRuler.setVisible(compareRulerVisible);
    }

    // Re-frame camera cleanly to fit BOTH models + 3D height ruler side-by-side with generous studio headroom
    const combinedBox = new THREE.Box3();
    combinedBox.expandByObject(rootGroup);
    combinedBox.expandByObject(compareGroup);
    const combSize = new THREE.Vector3();
    const combCenter = new THREE.Vector3();
    combinedBox.getSize(combSize);
    combinedBox.getCenter(combCenter);
    frameCameraForBounds(combSize, combCenter, { cameraYaw: 0.06, zoomScale: 1.16 }, { animate: animateCamera });

    return {
      primaryHeight: h1,
      compareHeight: h2,
      primaryMeshHeight,
      compareMeshHeight,
      primaryEncounterHeight: primaryRawHeight,
      compareEncounterHeight: compareRawHeight,
      ratio: trueRatio,
      visualRatio,
      isCapped,
      scaleMode: compareScaleMode,
      effectiveScaleMode,
      heightSource: compareHeightSource,
      rulerVisible: compareRulerVisible,
      taller: h2 >= h1 ? 'compare' : 'primary',
      clips: compareClips.map(c => c.name),
    };
  }

  function setCompareScaleMode(mode = 'auto') {
    const clean = ['auto', 'true', 'fitted'].includes(mode) ? mode : 'auto';
    compareScaleMode = clean;
    if (!compareGroup) return null;
    const info = applyCompareLayout({ animateCamera: true });
    emitState();
    return info;
  }

  function setCompareHeightSource(source = 'encounter') {
    const clean = source === 'natural' ? 'natural' : 'encounter';
    compareHeightSource = clean;
    if (!compareGroup) return null;
    const info = applyCompareLayout({ animateCamera: true });
    emitState();
    return info;
  }

  function setCompareRulerVisible(flag) {
    compareRulerVisible = Boolean(flag);
    if (compareHeightRuler) {
      compareHeightRuler.setVisible(compareRulerVisible && Boolean(compareGroup));
    }
    emitState();
    return compareRulerVisible;
  }

  function getCompareInfo() {
    if (!compareGroup) return null;
    const { h1, h2, trueRatio, visualRatio, isCapped, effectiveScaleMode } = computeCompareMetrics();
    return {
      primaryHeight: h1,
      compareHeight: h2,
      primaryMeshHeight,
      compareMeshHeight,
      primaryEncounterHeight: primaryRawHeight,
      compareEncounterHeight: compareRawHeight,
      ratio: trueRatio,
      visualRatio,
      isCapped,
      scaleMode: compareScaleMode,
      effectiveScaleMode,
      heightSource: compareHeightSource,
      rulerVisible: compareRulerVisible,
      taller: h2 >= h1 ? 'compare' : 'primary',
      clips: compareClips.map(c => c.name),
    };
  }

  function resize() {
    if (disposed) return;
    const rect = container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    camera.aspect = w / h;
    applyCameraViewOffset(w, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    bloomRenderer?.setSize(w, h, pr);
    particleSystem?.setPixelRatio(pr);
    companionParticleSystem?.setPixelRatio(pr);
    compareParticleSystem?.setPixelRatio(pr);
    if (splashActive && !splashUserMoved && rootGroup && activeSplashFraming) {
      const shot = computeSplashCameraShot(activeSplashFraming);
      animateCameraTo(shot.pos, shot.target, shot.fov, { animate: false, duration: 0 });
      lastSplashSettledBounds = computeShotScreenBounds(shot, splashRollTarget);
      emitState();
    }
  }

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(container);
  resize();

  let frameCounter = 0;
  function tick() {
    if (disposed || suspended || contextLost) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);

    // Smoothly interpolate backdrop-tinted lighting & plinth glow
    if (lightTargets.lerping) {
      const alpha = Math.min(1, dt * 7.5);
      ambient.color.lerp(lightTargets.ambient, alpha);
      hemi.color.lerp(lightTargets.hemiSky, alpha);
      keyLight.color.lerp(lightTargets.key, alpha);
      rimLight.color.lerp(lightTargets.rim, alpha);
      lightTargets.pedestalCurrent.lerp(lightTargets.pedestal, alpha);
      pedestal.setAccentColor(lightTargets.pedestalCurrent);
      comparePedestal?.setAccentColor(lightTargets.pedestalCurrent);
      const diff =
        Math.abs(keyLight.color.r - lightTargets.key.r)
        + Math.abs(rimLight.color.r - lightTargets.rim.r)
        + Math.abs(lightTargets.pedestalCurrent.r - lightTargets.pedestal.r)
        + Math.abs(lightTargets.pedestalCurrent.g - lightTargets.pedestal.g)
        + Math.abs(lightTargets.pedestalCurrent.b - lightTargets.pedestal.b);
      if (diff < 0.002) {
        ambient.color.copy(lightTargets.ambient);
        hemi.color.copy(lightTargets.hemiSky);
        keyLight.color.copy(lightTargets.key);
        rimLight.color.copy(lightTargets.rim);
        lightTargets.pedestalCurrent.copy(lightTargets.pedestal);
        pedestal.setAccentColor(lightTargets.pedestalCurrent);
        comparePedestal?.setAccentColor(lightTargets.pedestalCurrent);
        lightTargets.lerping = false;
      }
    }

    // Smooth eased comic <-> classic style transition (outline thickness + cel shading + rim)
    if (styleTween) {
      styleTween.elapsed += dt;
      const rawT = Math.min(1, styleTween.elapsed / Math.max(0.01, styleTween.duration));
      const ease = 1 - Math.pow(1 - rawT, 3);
      applyStyleVisuals(
        styleTween.startComic + (styleTween.endComic - styleTween.startComic) * ease,
        styleTween.startRim + (styleTween.endRim - styleTween.startRim) * ease,
      );
      if (rawT >= 1) styleTween = null;
    }

    // Smooth eased silhouette <-> full-color reveal transition (WebGL-native for Safari)
    if (silhouetteTween) {
      silhouetteTween.elapsed += dt;
      const rawT = Math.min(1, silhouetteTween.elapsed / Math.max(0.01, silhouetteTween.duration));
      const ease = 1 - Math.pow(1 - rawT, 3);
      applySilhouetteVisuals(
        silhouetteTween.start + (silhouetteTween.end - silhouetteTween.start) * ease,
      );
      if (rawT >= 1) silhouetteTween = null;
    }

    // Smooth eased splash Dutch-angle roll interpolation
    if (Math.abs(currentSplashRoll - splashRollTarget) > 0.0003) {
      currentSplashRoll += (splashRollTarget - currentSplashRoll) * Math.min(1, dt * 8.5);
      if (Math.abs(currentSplashRoll - splashRollTarget) <= 0.0003) {
        currentSplashRoll = splashRollTarget;
      }
    }

    // Smooth eased camera preset transition
    if (cameraTween) {
      cameraTween.elapsed += dt;
      const rawT = Math.min(1, cameraTween.elapsed / Math.max(0.01, cameraTween.duration));
      const ease = 1 - Math.pow(1 - rawT, 3);
      camera.position.lerpVectors(cameraTween.startPos, cameraTween.endPos, ease);
      controls.target.lerpVectors(cameraTween.startTarget, cameraTween.endTarget, ease);
      const nextFov = cameraTween.startFov + (cameraTween.endFov - cameraTween.startFov) * ease;
      if (Math.abs(camera.fov - nextFov) > 0.01) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
      if (rawT >= 1) cameraTween = null;
    }

    if (mixer && !paused) {
      physicsSystem?.resetBeforeMixer();
      billboardController?.resetBeforeMixer();
      mixer.update(dt);
      if (clipGroundTimer > 0) {
        clipGroundTimer -= dt;
        if (clipGroundTimer <= 0) {
          clipGroundTimer = 0;
          if (!compareGroup) regroundActivePose();
        }
      }
    }
    if (companionMixer && !paused) {
      companionBillboardController?.resetBeforeMixer();
      companionMixer.update(dt);
    }
    if (compareMixer && !paused) {
      comparePhysicsSystem?.resetBeforeMixer();
      compareBillboardController?.resetBeforeMixer();
      compareMixer.update(dt);
    }
    if (!paused && !reducedMotion && pedestalGroup.visible) {
      pedestal.update(dt);
      if (comparePedestal?.group.visible) comparePedestal.update(dt);
    }

    // Update controls first so billboard bones and particle quads align with current frame's camera
    controls.update();

    if (rootGroup) {
      if (paused) {
        billboardController?.resetBeforeMixer();
        companionBillboardController?.resetBeforeMixer();
        if (mixer) mixer.update(0);
        if (companionMixer) companionMixer.update(0);
        rootGroup.updateMatrixWorld(true);
        physicsSystem?.applyLastSolved();
      } else {
        rootGroup.updateMatrixWorld(true);
        physicsSystem?.update(reducedMotion ? 0 : dt, { wind: !reducedMotion });
      }
      billboardController?.update(camera);
      companionBillboardController?.update(camera);
    }
    if (compareGroup) {
      if (paused) {
        compareBillboardController?.resetBeforeMixer();
        if (compareMixer) compareMixer.update(0);
        compareGroup.updateMatrixWorld(true);
        comparePhysicsSystem?.applyLastSolved();
      } else {
        compareGroup.updateMatrixWorld(true);
        comparePhysicsSystem?.update(reducedMotion ? 0 : dt, { wind: !reducedMotion });
      }
      compareBillboardController?.update(camera);
    }
    if (particleSystem) {
      particleSystem.points.visible = particlesEnabled;
      if (particlesEnabled) {
        particleSystem.update(!paused && !reducedMotion ? dt : 0, camera, activeClipName);
      }
    }
    if (companionParticleSystem) {
      companionParticleSystem.points.visible = particlesEnabled;
      if (particlesEnabled) {
        companionParticleSystem.update(!paused && !reducedMotion ? dt : 0, camera, '');
      }
    }
    if (compareParticleSystem) {
      compareParticleSystem.points.visible = particlesEnabled;
      if (particlesEnabled) {
        compareParticleSystem.update(!paused && !reducedMotion ? dt : 0, camera, '');
      }
    }
    renderFrame();
    if (++frameCounter % 4 === 0 && activeAction && !paused) {
      emitState();
    }
  }

  function setSuspended(flag) {
    const next = Boolean(flag);
    if (suspended === next) return;
    suspended = next;
    if (suspended) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else if (!disposed && !contextLost && !rafId) {
      clock.getDelta();
      tick();
    }
  }

  tick();

  function dispose() {
    if (disposed) return;
    disposed = true;
    suspended = true;
    clearSplashPending();
    styleTween = null;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    canvas.removeEventListener('pointerdown', cancelCameraTween);
    canvas.removeEventListener('wheel', cancelCameraTween);
    canvas.removeEventListener('webglcontextlost', handleContextLost, false);
    canvas.removeEventListener('webglcontextrestored', handleContextRestored, false);
    controls.removeEventListener?.('start', handleControlsStart);
    controls.removeEventListener?.('end', handleControlsEnd);
    ro?.disconnect();
    clearCurrentModel();
    controls.dispose();
    pedestal.dispose();
    comparePedestal?.dispose();
    compareHeightRuler?.dispose();
    bloomRenderer?.dispose();
    renderer.dispose();
    try {
      renderer.forceContextLoss?.();
    } catch {
      /* ignore */
    }
    canvas.width = 0;
    canvas.height = 0;
    canvas.remove();
  }

  return {
    loadModel,
    loadCompareModel,
    clearCompareModel,
    isComparing,
    setCompareScaleMode,
    setCompareHeightSource,
    setCompareRulerVisible,
    getCompareInfo,
    playClip,
    playEntranceThenIdle,
    setPaused,
    setSuspended,
    setParticlesEnabled,
    scrubTo,
    setSpeed,
    applyStyleMode,
    setSilhouette,
    applyLighting,
    setColorLighting,
    toggleColorLighting,
    setBackdropTheme,
    setTransparent,
    setPedestalVisible,
    setPlinth,
    setPlinthMode,
    setPlinthSimpleFinish,
    setPlinthTheme,
    getPlinthState,
    setTurntable,
    resetCamera,
    setCameraAngle,
    setViewOffset,
    setCameraPreset,
    getCameraView,
    setCameraView,
    getCameraState,
    restoreCameraState,
    getCanvas,
    canCapture: () => Boolean(rootGroup && !contextLost && !disposed),
    enterSplash,
    exitSplash,
    setSplash,
    replaySplash,
    setSplashPoseOverride,
    setSplashRimTheme,
    getSplashBoundsReport,
    isSplashing: () => splashActive,
    playBorderlandsSplash,
    renderCaptureFrame,
    captureDataURL,
    snapshotPNG,
    resize,
    dispose,
  };
}
