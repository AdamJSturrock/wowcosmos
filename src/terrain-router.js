import { DEM_MANIFEST_URL, ELEVATION_CDN_BASE } from './terrain-3d.js';

const SQRT2 = Math.SQRT2;
const ADT_TILE_YARDS = 533.3333333333334;
const MAX_DEM_DIM = 1024;
const DEFAULT_ZONE_GRID_SIZE = 96;
const ORDERING_GRID_SIZE = 44;
const MAX_ZONE_CACHE_PER_REGION = 48;
const MAX_LOOP_CACHE_PER_REGION = 64;

// Real World of Warcraft ground mount physical slope grades (tan(theta) = vertYards / horizYards):
//   <= 0.18 (~10 deg): flat roads / gentle meadows (free)
//   0.18..0.42 (~10-23 deg): hills & passes (moderate climbing cost so mounts hug valleys/roads)
//   0.42..0.72 (~23-36 deg): steep mountainside (heavy detour preference)
//   > 0.72 (~36+ deg averaged across a ~30-45yd cell -> sheer 45-60 deg cliff wall in-game)
const PHYS_GRADE_GENTLE = 0.18;
const PHYS_GRADE_STEEP = 0.42;
const PHYS_GRADE_CLIFF = 0.72;

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const clampInt = (v, min, max) => (v < min ? min : v > max ? max : v);

/**
 * Canonical zones and regions where flying is disabled even in Retail WoW.
 */
export const GROUND_ONLY_ZONES = new Set([
  'argus',
  'krokuun',
  'eredath-macaree',
  'antoran-wastes',
  'the-maw',
  'korthia',
  'timeless-isle',
  'isle-of-thunder',
  'isle-of-giants',
  'telogrus-rift',
  'zephras-isle',
  'isle-of-queldanas',
  'isle-of-quel-danas',
  'tol-barad',
  'tol-barad-peninsula',
]);

/**
 * Returns the era-authentic default travel mode (`'ground'` or `'flying'`) for a
 * given WoW edition, expansion, continent/region, and zone.
 *
 * @param {string} edition   e.g. `'forever'`, `'classic'`, `'retail'`
 * @param {string} expansion e.g. `'classic'`, `'burning-crusade'`, `'wrath'`, `'cataclysm'`, `'midnight'`
 * @param {string} regionId  e.g. `'eastern-kingdoms'`, `'outland'`, `'northrend'`, `'argus'`
 * @param {string} zoneId    e.g. `'dun-morogh'`, `'krokuun'`, `'the-maw'`
 * @returns {'ground' | 'flying'}
 */
export function defaultTravelMode(edition, expansion, regionId, zoneId) {
  const ed = String(edition || '').toLowerCase().trim();
  const expId = String(expansion || '').toLowerCase().trim();
  const reg = String(regionId || '').toLowerCase().trim();
  const zone = String(zoneId || '').toLowerCase().trim();

  if (ed === 'forever' || ed === 'classic') return 'ground';
  if (GROUND_ONLY_ZONES.has(zone) || GROUND_ONLY_ZONES.has(reg)) return 'ground';
  if (expId === 'classic' || expId === 'vanilla' || expId === 'forever') return 'ground';

  if (expId === 'burning-crusade' || expId === 'tbc') {
    return reg === 'outland' ? 'flying' : 'ground';
  }
  if (expId === 'wrath' || expId === 'wotlk') {
    return reg === 'outland' || reg === 'northrend' ? 'flying' : 'ground';
  }

  // Cataclysm and all subsequent expansions allow flying (except GROUND_ONLY_ZONES above).
  return 'flying';
}

// ---------------------------------------------------------------------------
// CASC DEM Loading & In-Memory Cache (Full 1024px Native Resolution)
// ---------------------------------------------------------------------------

let manifestPromise = null;
let manifestData = null;

/** @type {Map<string, object>} */
const regionGridCache = new Map();

/** @type {Map<string, Set<Function>>} */
const pendingListeners = new Map();

/** @type {Set<string>} */
const failedRegions = new Set();

/** @type {WeakMap<object, Map<string, object>>} */
const zoneGridCache = new WeakMap();

/** @type {WeakMap<object, Map<string, object>>} */
const loopResultCache = new WeakMap();

function loadElevationManifest() {
  if (manifestData) return Promise.resolve(manifestData);
  if (manifestPromise) return manifestPromise;
  if (typeof fetch !== 'function') return Promise.resolve(null);

  manifestPromise = fetch(DEM_MANIFEST_URL, { mode: 'cors' })
    .then(res => (res.ok ? res.json() : null))
    .then(json => {
      manifestData = json || null;
      return manifestData;
    })
    .catch(() => null);
  return manifestPromise;
}

/**
 * Decodes RGBA pixels from a CASC RG16 lossless WebP/PNG DEM into normalized
 * elevation (`Float32Array` in [0..1]), crisp water mask (`Uint8Array` of 0/1),
 * and true physical dimensions (`zRange`, `widthYards`, `heightYards`).
 *
 * Channel layout (matching `scripts/extract-terrain-dem.mjs` and `src/terrain-3d.js`):
 *   R = heightHigh (`floor(norm * 255)`)
 *   G = heightLow  (`floor(((norm * 255) % 1) * 255)`)
 *   B = waterMask  (`0..255`, from Blizzard MH2O/MCLQ water chunks)
 *   A = landMask   (`0..255`, `0` = ocean / void outside ADT tiles)
 */
export function decodeDemRgba(rgba, width, height, meta = {}) {
  const count = width * height;
  const elev = new Float32Array(count);
  const water = new Uint8Array(count);

  const minZ = Number.isFinite(meta.minZ) ? meta.minZ : null;
  const maxZ = Number.isFinite(meta.maxZ) ? meta.maxZ : null;
  const zRange = minZ !== null && maxZ !== null && maxZ > minZ ? maxZ - minZ : null;
  const hasExplicitWaterZ = Number.isFinite(meta.waterZ) && zRange > 0;

  let waterLevel = 0;
  if (hasExplicitWaterZ) {
    waterLevel = clamp((meta.waterZ - minZ) / zRange, 0, 1);
  } else if (zRange > 0 && minZ < 0 && maxZ > 0) {
    waterLevel = clamp((0 - minZ) / zRange, 0, 1);
  }

  let widthYards = Number.isFinite(meta.widthYards) && meta.widthYards > 0 ? meta.widthYards : null;
  let heightYards = Number.isFinite(meta.heightYards) && meta.heightYards > 0 ? meta.heightYards : null;
  const tb = meta.tileBounds;
  if ((!widthYards || !heightYards) && tb && Number.isFinite(tb.minX) && Number.isFinite(tb.maxX) && Number.isFinite(tb.minY) && Number.isFinite(tb.maxY)) {
    widthYards = (tb.maxX - tb.minX + 1) * ADT_TILE_YARDS;
    heightYards = (tb.maxY - tb.minY + 1) * ADT_TILE_YARDS;
  }

  for (let i = 0; i < count; i++) {
    const p = i * 4;
    const r = rgba[p];
    const g = rgba[p + 1];
    const b = rgba[p + 2];
    const a = rgba[p + 3];

    const h = a === 0 ? 0 : clamp((r + g / 255) / 255, 0, 1);
    elev[i] = h;
    // B >= 32 catches narrow rivers, streams, and shallow lakes cleanly without bleeding onto dry hills
    water[i] = a < 128 || b >= 32 || (hasExplicitWaterZ && h <= waterLevel) ? 1 : 0;
  }

  return { width, height, elev, water, waterLevel, minZ, maxZ, zRange, widthYards, heightYards };
}

function decodeDemImageToGrid(img, meta) {
  if (typeof document === 'undefined' || !img) return null;
  const natW = img.naturalWidth || img.width || 0;
  const natH = img.naturalHeight || img.height || 0;
  if (!natW || !natH) return null;

  const scale = Math.min(1, MAX_DEM_DIM / Math.max(natW, natH));
  const w = Math.max(2, Math.round(natW * scale));
  const h = Math.max(2, Math.round(natH * scale));

  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    // Nearest-neighbor preserves exact RG16 high/low byte pairs and crisp B/A masks.
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    return decodeDemRgba(data, w, h, meta);
  } catch {
    return null;
  }
}

/**
 * Returns the cached decoded CASC terrain grid for `regionId`, or `null` if not loaded yet.
 */
export function getCachedTerrainGrid(regionId) {
  if (!regionId) return null;
  return regionGridCache.get(regionId) || null;
}

/**
 * Lazily fetches `DEM_MANIFEST_URL`, downloads and decodes the region's full-resolution
 * CASC DEM into a `Float32Array` heightmap + `Uint8Array` water mask + physical yard scale,
 * and invokes `onReady(regionId)` once ready so the globe can redraw ground-routed loops.
 *
 * Safe in Node/SSR (returns `null` when `document` or `Image` is unavailable).
 */
export function loadRegionTerrainGrid(regionId, onReady) {
  if (!regionId) return null;

  const cached = regionGridCache.get(regionId);
  if (cached) return cached;

  if (typeof document === 'undefined' || typeof Image === 'undefined' || typeof fetch !== 'function') {
    return null;
  }
  if (failedRegions.has(regionId)) return null;

  if (pendingListeners.has(regionId)) {
    if (typeof onReady === 'function') pendingListeners.get(regionId).add(onReady);
    return null;
  }

  const listeners = new Set();
  if (typeof onReady === 'function') listeners.add(onReady);
  pendingListeners.set(regionId, listeners);

  loadElevationManifest().then(manifest => {
    const regionEntry = manifest?.regions?.[regionId] || manifest?.[regionId] || null;
    if (!regionEntry) {
      failedRegions.add(regionId);
      pendingListeners.delete(regionId);
      return;
    }

    const demMeta = regionEntry.dem && typeof regionEntry.dem === 'object' ? regionEntry.dem : regionEntry;
    const rawFile = demMeta.url || demMeta.file || regionEntry.url || regionEntry.file || `${encodeURIComponent(regionId)}.webp`;
    const url = /^https?:\/\//i.test(rawFile)
      ? rawFile
      : `${ELEVATION_CDN_BASE}/${String(rawFile).replace(/^elevation\//, '')}`;

    const meta = {
      minZ: Number.isFinite(demMeta.minZ) ? demMeta.minZ : (Number.isFinite(regionEntry.minZ) ? regionEntry.minZ : null),
      maxZ: Number.isFinite(demMeta.maxZ) ? demMeta.maxZ : (Number.isFinite(regionEntry.maxZ) ? regionEntry.maxZ : null),
      waterZ: Number.isFinite(demMeta.waterZ) ? demMeta.waterZ : (Number.isFinite(regionEntry.waterZ) ? regionEntry.waterZ : null),
      tileBounds: demMeta.tileBounds || regionEntry.tileBounds || null,
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      const grid = decodeDemImageToGrid(img, meta);
      const cbs = pendingListeners.get(regionId);
      pendingListeners.delete(regionId);
      if (!grid) {
        failedRegions.add(regionId);
        return;
      }
      regionGridCache.set(regionId, grid);
      if (cbs) {
        for (const cb of cbs) {
          try {
            cb(regionId, grid);
          } catch {
            // Isolate caller errors
          }
        }
      }
    };
    img.onerror = () => {
      failedRegions.add(regionId);
      pendingListeners.delete(regionId);
    };
    img.src = url;
  });

  return null;
}

// ---------------------------------------------------------------------------
// Local Zone Grid Extraction (with Deep-Water & Local Peak-Cliff Preservation)
// ---------------------------------------------------------------------------

function sampleBilinearElev(grid, u, v) {
  const { width, height, elev } = grid;
  const fx = clamp(u, 0, 1) * (width - 1);
  const fy = clamp(v, 0, 1) * (height - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(width - 1, x0 + 1);
  const y1 = Math.min(height - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;

  const r0 = y0 * width;
  const r1 = y1 * width;
  const top = elev[r0 + x0] * (1 - tx) + elev[r0 + x1] * tx;
  const bot = elev[r1 + x0] * (1 - tx) + elev[r1 + x1] * tx;
  return top * (1 - ty) + bot * ty;
}

function sampleWaterMask(grid, u, v) {
  const { width, height, water } = grid;
  const fx = clamp(u, 0, 1) * (width - 1);
  const fy = clamp(v, 0, 1) * (height - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(width - 1, x0 + 1);
  const y1 = Math.min(height - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;

  const r0 = y0 * width;
  const r1 = y1 * width;
  const top = water[r0 + x0] * (1 - tx) + water[r0 + x1] * tx;
  const bot = water[r1 + x0] * (1 - tx) + water[r1 + x1] * tx;
  // Use >= 0.35 so narrow 1-2px CASC rivers stay unbroken across the zone grid
  return top * (1 - ty) + bot * ty >= 0.35 ? 1 : 0;
}

/**
 * Classifies water cells into:
 *   0 = dry land
 *   1 = shallow / shore-adjacent water (riverbanks, fords, beaches)
 *   2 = deep water (open ocean, lake centers, wide bays — strongly avoided by ground mounts)
 * Also computes `shoreMask` (1 if dry land is within 1-2 cells of water, for shoreline fishing routes)
 * and `localSlope` (local maximum normalized terrain gradient at each cell).
 */
function buildTerrainDerivedMasks(elev, water, w, h, zRange, cellW, cellH) {
  const count = w * h;
  const waterDepth = new Uint8Array(count);
  const shoreNear = new Uint8Array(count);
  const hasPhys = Number.isFinite(zRange) && zRange > 0 && Number.isFinite(cellW) && cellW > 0 && Number.isFinite(cellH) && cellH > 0;

  // Step 1: Distinguish shallow/ford (1), mid-water (2), and deep open ocean/lake center (3)
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const idx = row + x;
      if (!water[idx]) continue;
      const allWater =
        (x === 0 || water[idx - 1]) &&
        (x === w - 1 || water[idx + 1]) &&
        (y === 0 || water[idx - w]) &&
        (y === h - 1 || water[idx + w]);
      waterDepth[idx] = allWater ? 2 : 1;
    }
  }
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = row + x;
      if (waterDepth[idx] === 2 &&
          waterDepth[idx - 1] >= 2 && waterDepth[idx + 1] >= 2 &&
          waterDepth[idx - w] >= 2 && waterDepth[idx + w] >= 2) {
        waterDepth[idx] = 3;
      }
    }
  }

  // Step 2: Mark dry cells within 2 cells of water (for fishing shoreline hugging)
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const idx = row + x;
      if (water[idx]) continue;
      let near = 0;
      for (let dy = -2; dy <= 2 && !near; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        const nrow = ny * w;
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          if (water[nrow + nx]) {
            near = Math.abs(dx) <= 1 && Math.abs(dy) <= 1 ? 2 : 1;
            break;
          }
        }
      }
      shoreNear[idx] = near;
    }
  }

  // Step 3: Local peak gradient (helps detect sharp ridges/cliffs that single-step diffs underestimate)
  const localGrade = new Float32Array(count);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const idx = row + x;
      const e = elev[idx];
      let maxG = 0;
      if (x + 1 < w) {
        const dz = Math.abs(elev[idx + 1] - e);
        const g = hasPhys ? (dz * zRange) / cellW : dz;
        if (g > maxG) maxG = g;
      }
      if (x > 0) {
        const dz = Math.abs(elev[idx - 1] - e);
        const g = hasPhys ? (dz * zRange) / cellW : dz;
        if (g > maxG) maxG = g;
      }
      if (y + 1 < h) {
        const dz = Math.abs(elev[idx + w] - e);
        const g = hasPhys ? (dz * zRange) / cellH : dz;
        if (g > maxG) maxG = g;
      }
      if (y > 0) {
        const dz = Math.abs(elev[idx - w] - e);
        const g = hasPhys ? (dz * zRange) / cellH : dz;
        if (g > maxG) maxG = g;
      }
      localGrade[idx] = maxG;
    }
  }

  return { waterDepth, shoreNear, localGrade };
}

/**
 * Samples a continent-level `regionGrid` across `zoneBoundsOnCasc = [u0, v0, u1, v1]`
 * (in CASC region [0..1] UV space) into a cached local `gridSize x gridSize` grid
 * preserving true physical yards (`zRange`, `cellWidthYards`, `cellHeightYards`).
 */
export function extractZoneTerrainGrid(regionGrid, zoneBoundsOnCasc, gridSize = DEFAULT_ZONE_GRID_SIZE) {
  if (!regionGrid || !regionGrid.elev || !regionGrid.water || !regionGrid.width || !regionGrid.height) {
    return null;
  }
  if (!Array.isArray(zoneBoundsOnCasc) || zoneBoundsOnCasc.length !== 4) return null;

  const size = clampInt(Math.round(Number(gridSize) || DEFAULT_ZONE_GRID_SIZE), 8, 256);
  let [u0, v0, u1, v1] = zoneBoundsOnCasc.map(Number);
  if (![u0, v0, u1, v1].every(Number.isFinite)) return null;
  if (u1 < u0) [u0, u1] = [u1, u0];
  if (v1 < v0) [v0, v1] = [v1, v0];

  let perRegion = zoneGridCache.get(regionGrid);
  if (!perRegion) {
    perRegion = new Map();
    zoneGridCache.set(regionGrid, perRegion);
  }

  const key = `${u0.toFixed(5)},${v0.toFixed(5)},${u1.toFixed(5)},${v1.toFixed(5)}:${size}`;
  const hit = perRegion.get(key);
  if (hit) return hit;

  const elev = new Float32Array(size * size);
  const water = new Uint8Array(size * size);
  const du = u1 - u0;
  const dv = v1 - v0;
  const inv = size > 1 ? 1 / (size - 1) : 0;

  for (let y = 0; y < size; y++) {
    const v = v0 + y * inv * dv;
    const rowOff = y * size;
    const vOut = v < 0 || v > 1;
    for (let x = 0; x < size; x++) {
      const u = u0 + x * inv * du;
      const idx = rowOff + x;
      if (vOut || u < 0 || u > 1) {
        elev[idx] = 0;
        water[idx] = 1;
      } else {
        elev[idx] = sampleBilinearElev(regionGrid, u, v);
        water[idx] = sampleWaterMask(regionGrid, u, v);
      }
    }
  }

  const zRange = Number.isFinite(regionGrid.zRange) && regionGrid.zRange > 0
    ? regionGrid.zRange
    : (Number.isFinite(regionGrid.minZ) && Number.isFinite(regionGrid.maxZ) && regionGrid.maxZ > regionGrid.minZ
      ? regionGrid.maxZ - regionGrid.minZ
      : null);
  const cellWidthYards = Number.isFinite(regionGrid.widthYards) && regionGrid.widthYards > 0 && du > 0
    ? (du * regionGrid.widthYards) / Math.max(1, size - 1)
    : null;
  const cellHeightYards = Number.isFinite(regionGrid.heightYards) && regionGrid.heightYards > 0 && dv > 0
    ? (dv * regionGrid.heightYards) / Math.max(1, size - 1)
    : null;

  const { waterDepth, shoreNear, localGrade } = buildTerrainDerivedMasks(
    elev,
    water,
    size,
    size,
    zRange,
    cellWidthYards,
    cellHeightYards,
  );

  const zoneGrid = {
    width: size,
    height: size,
    elev,
    water,
    waterDepth,
    shoreNear,
    localGrade,
    waterLevel: regionGrid.waterLevel ?? 0,
    zRange,
    cellWidthYards,
    cellHeightYards,
  };

  if (perRegion.size >= MAX_ZONE_CACHE_PER_REGION) {
    const oldest = perRegion.keys().next().value;
    if (oldest !== undefined) perRegion.delete(oldest);
  }
  perRegion.set(key, zoneGrid);
  return zoneGrid;
}

// ---------------------------------------------------------------------------
// Fast 8-Neighbor A* Terrain Pathfinder + Physical Slope Model + Smoothing
// ---------------------------------------------------------------------------

// 8-neighbor offsets: [dx, dy, baseStepDist]
const NEIGHBORS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, SQRT2],
  [1, -1, SQRT2],
  [-1, 1, SQRT2],
  [-1, -1, SQRT2],
];

class MinHeap {
  constructor(capacity) {
    this.nodes = new Int32Array(capacity);
    this.scores = new Float32Array(capacity);
    this.size = 0;
  }

  push(node, score) {
    if (this.size >= this.nodes.length) {
      const nextCap = this.nodes.length * 2;
      const nextNodes = new Int32Array(nextCap);
      const nextScores = new Float32Array(nextCap);
      nextNodes.set(this.nodes);
      nextScores.set(this.scores);
      this.nodes = nextNodes;
      this.scores = nextScores;
    }
    let i = this.size++;
    this.nodes[i] = node;
    this.scores[i] = score;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.scores[parent] <= score) break;
      this.nodes[i] = this.nodes[parent];
      this.scores[i] = this.scores[parent];
      i = parent;
    }
    this.nodes[i] = node;
    this.scores[i] = score;
  }

  pop() {
    const top = this.nodes[0];
    const lastIdx = --this.size;
    if (lastIdx > 0) {
      const node = this.nodes[lastIdx];
      const score = this.scores[lastIdx];
      let i = 0;
      const half = lastIdx >> 1;
      while (i < half) {
        let child = (i << 1) + 1;
        const right = child + 1;
        if (right < lastIdx && this.scores[right] < this.scores[child]) {
          child = right;
        }
        if (score <= this.scores[child]) break;
        this.nodes[i] = this.nodes[child];
        this.scores[i] = this.scores[child];
        i = child;
      }
      this.nodes[i] = node;
      this.scores[i] = score;
    }
    return top;
  }
}

function octileHeuristic(x, y, ex, ey) {
  const dx = Math.abs(x - ex);
  const dy = Math.abs(y - ey);
  return dx + dy + (SQRT2 - 2) * (dx < dy ? dx : dy);
}

/**
 * Resolves unified terrain cost parameters for either a real physical CASC DEM
 * (using true yards & slope grades) or a synthetic normalized unit grid (for tests).
 */
function resolveCostModel(grid, options = {}) {
  const preferShore = Boolean(options.preferShore);
  const usePhysical =
    !Number.isFinite(options.slopeCliff) &&
    Number.isFinite(grid.zRange) && grid.zRange > 0 &&
    Number.isFinite(grid.cellWidthYards) && grid.cellWidthYards > 0 &&
    Number.isFinite(grid.cellHeightYards) && grid.cellHeightYards > 0;

  if (usePhysical) {
    const zRange = grid.zRange;
    const cw = grid.cellWidthYards;
    const ch = grid.cellHeightYards;
    const cDiag = Math.hypot(cw, ch);
    return {
      usePhysical: true,
      preferShore,
      zRange,
      cw,
      ch,
      cDiag,
      gradeGentle: PHYS_GRADE_GENTLE,
      gradeSteep: PHYS_GRADE_STEEP,
      gradeCliff: PHYS_GRADE_CLIFF,
      openSeaPenalty: preferShore ? 72 : 95,
      deepWaterPenalty: preferShore ? 38 : 56,
      shallowWaterPenalty: preferShore ? 5.5 : 18,
      inlandFishingPenalty: preferShore ? 1.25 : 0,
      simplifyEpsilon: Number.isFinite(options.simplifyEpsilon) ? Math.max(0, options.simplifyEpsilon) : 0.0022,
    };
  }

  const slopeCliff = Number.isFinite(options.slopeCliff) ? Math.max(0.005, options.slopeCliff) : 0.065;
  const slopeGentle = Number.isFinite(options.slopeGentle) ? clamp(options.slopeGentle, 0, slopeCliff * 0.9) : 0.025;
  const slopePenalty = Number.isFinite(options.slopePenalty) ? Math.max(0, options.slopePenalty) : 35;
  const waterPenalty = Number.isFinite(options.waterPenalty)
    ? Math.max(0, options.waterPenalty)
    : (preferShore ? 6 : 24);

  return {
    usePhysical: false,
    preferShore,
    slopeCliff,
    slopeGentle,
    slopePenalty,
    openSeaPenalty: waterPenalty * 2.4,
    deepWaterPenalty: waterPenalty * 1.8,
    shallowWaterPenalty: waterPenalty,
    inlandFishingPenalty: preferShore ? 0.65 : 0,
    simplifyEpsilon: Number.isFinite(options.simplifyEpsilon) ? Math.max(0, options.simplifyEpsilon) : 0.003,
  };
}

function stepTerrainCost(grid, model, cx, cy, nx, ny, baseDist) {
  const { width: w, elev, water, waterDepth, shoreNear, localGrade } = grid;
  const curIdx = cy * w + cx;
  const nIdx = ny * w + nx;
  const curElev = elev[curIdx];
  const nextElev = elev[nIdx];
  const dx = nx - cx;
  const dy = ny - cy;

  let dz = Math.abs(nextElev - curElev);
  let wDepth = waterDepth ? waterDepth[nIdx] : (water[nIdx] ? 2 : 0);

  // Prevent diagonal hops from cutting across 1-cell-thin cliffs, ridges, or rivers
  if (dx !== 0 && dy !== 0) {
    const c1 = cy * w + nx;
    const c2 = ny * w + cx;
    const dz1 = Math.max(Math.abs(elev[c1] - curElev), Math.abs(nextElev - elev[c1]));
    const dz2 = Math.max(Math.abs(elev[c2] - curElev), Math.abs(nextElev - elev[c2]));
    const cornerDz = dz1 < dz2 ? dz1 : dz2;
    if (cornerDz > dz) dz = cornerDz;
    if (wDepth === 0 && water[c1] === 1 && water[c2] === 1) {
      wDepth = 1;
    }
  }

  let cost = baseDist;

  if (model.usePhysical) {
    const horizYards = dx === 0 ? model.ch : dy === 0 ? model.cw : model.cDiag;
    const stepGrade = (dz * model.zRange) / horizYards;
    const peakGrade = localGrade ? Math.max(stepGrade, localGrade[nIdx] * 0.72) : stepGrade;

    if (peakGrade > model.gradeCliff) {
      // Impassable cliff wall — huge escalating cost forces route through real valleys & passes
      const ratio = peakGrade / model.gradeCliff;
      cost += 55 * ratio * ratio;
    } else if (peakGrade > model.gradeSteep) {
      // Steep mountainside — strong preference for flatter valley roads/passes
      const t = (peakGrade - model.gradeSteep) / (model.gradeCliff - model.gradeSteep);
      cost += 4.5 + t * t * 28;
    } else if (peakGrade > model.gradeGentle) {
      // Moderate hill — noticeable climbing surcharge so ground paths bend around hills naturally
      const t = (peakGrade - model.gradeGentle) / (model.gradeSteep - model.gradeGentle);
      cost += t * t * 4.5;
    } else {
      cost += stepGrade * 1.2;
    }
  } else {
    if (dz > model.slopeCliff) {
      cost += model.slopePenalty * (dz / model.slopeCliff);
    } else if (dz > model.slopeGentle) {
      const t = (dz - model.slopeGentle) / (model.slopeCliff - model.slopeGentle);
      cost += t * t * (model.slopePenalty * 0.18);
    } else {
      cost += dz * 0.5;
    }
  }

  if (wDepth >= 3) {
    cost += model.openSeaPenalty;
  } else if (wDepth === 2) {
    cost += model.deepWaterPenalty;
  } else if (wDepth === 1) {
    cost += model.shallowWaterPenalty;
  } else if (model.preferShore) {
    // Dry land during a fishing route: strongly prefer shoreline/riverbank cells over inland shortcuts
    const near = shoreNear ? shoreNear[nIdx] : 0;
    if (near === 0) cost += model.inlandFishingPenalty;
    else if (near === 1) cost += model.inlandFishingPenalty * 0.35;
  }

  return cost;
}

function hasTerrainLineOfSight(grid, ax, ay, bx, by, model) {
  const { width: w, height: h, elev, water, waterDepth, shoreNear, localGrade } = grid;
  const startIdx = ay * w + ax;
  const endIdx = by * w + bx;
  const startWater = water[startIdx] === 1;
  const endWater = water[endIdx] === 1;
  const allowShallowWater = startWater && endWater;

  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  if (dist <= 1.05) return true;
  if (model.preferShore && dist > 4.5) return false;

  const steps = Math.max(2, Math.ceil(dist * 2.2));
  const e0 = elev[startIdx];
  const e1 = elev[endIdx];

  // Tight physical thresholds so smoothing NEVER cuts straight across a real hill, ridge, or lake
  const maxStepGrade = model.usePhysical ? model.gradeSteep * 0.92 : model.slopeCliff * 0.65;
  const maxDevYards = model.usePhysical ? 14 : null;
  const maxDevNorm = model.usePhysical ? null : model.slopeCliff * 0.75;

  let prevX = ax;
  let prevY = ay;
  let prevElev = e0;

  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    const cx = clampInt(Math.round(ax + dx * t), 0, w - 1);
    const cy = clampInt(Math.round(ay + dy * t), 0, h - 1);
    if (cx === prevX && cy === prevY) continue;

    const idx = cy * w + cx;
    const wDepth = waterDepth ? waterDepth[idx] : (water[idx] ? 2 : 0);
    if (wDepth >= 2) return false; // Never pull a ground line straight across deep water
    if (wDepth === 1 && !allowShallowWater) return false;

    if (model.preferShore && !water[idx] && shoreNear && shoreNear[idx] === 0) {
      return false; // Keep fishing routes hugging the shoreline
    }

    const e = elev[idx];
    if (model.usePhysical) {
      const stepYards = Math.hypot((cx - prevX) * model.cw, (cy - prevY) * model.ch) || model.cw;
      const stepGrade = (Math.abs(e - prevElev) * model.zRange) / stepYards;
      const peakG = localGrade ? Math.max(stepGrade, localGrade[idx] * 0.78) : stepGrade;
      if (peakG > maxStepGrade) return false;
      const expected = e0 + (e1 - e0) * t;
      if (Math.abs(e - expected) * model.zRange > maxDevYards) return false;
    } else {
      if (Math.abs(e - prevElev) > maxStepGrade) return false;
      const expected = e0 + (e1 - e0) * t;
      if (Math.abs(e - expected) > maxDevNorm) return false;
    }

    prevX = cx;
    prevY = cy;
    prevElev = e;
  }

  if (model.usePhysical) {
    const finalYards = Math.hypot((bx - prevX) * model.cw, (by - prevY) * model.ch) || model.cw;
    return ((Math.abs(e1 - prevElev) * model.zRange) / finalYards) <= maxStepGrade;
  }
  return Math.abs(e1 - prevElev) <= maxStepGrade;
}

function smoothGridCells(grid, cells, model) {
  if (cells.length <= 2) return cells;
  const out = [cells[0]];
  let anchor = 0;

  while (anchor < cells.length - 1) {
    let furthest = anchor + 1;
    // Scan backwards from furthest reachable cell to eliminate 8-dir staircases while respecting hills & water
    const maxLookahead = model.preferShore ? Math.min(cells.length - 1, anchor + 8) : cells.length - 1;
    for (let j = maxLookahead; j > anchor + 1; j--) {
      if (hasTerrainLineOfSight(grid, cells[anchor][0], cells[anchor][1], cells[j][0], cells[j][1], model)) {
        furthest = j;
        break;
      }
    }
    out.push(cells[furthest]);
    anchor = furthest;
  }

  return out;
}

function pointSegmentDistSq(p, a, b) {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const wx = p[0] - a[0];
  const wy = p[1] - a[1];
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 1e-12) return wx * wx + wy * wy;
  const t = clamp((wx * vx + wy * vy) / lenSq, 0, 1);
  const dx = wx - t * vx;
  const dy = wy - t * vy;
  return dx * dx + dy * dy;
}

function douglasPeucker(pts, epsilon) {
  if (pts.length <= 2) return pts;
  const epsSq = epsilon * epsilon;
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;

  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop();
    let maxDistSq = -1;
    let split = -1;
    const a = pts[first];
    const b = pts[last];

    for (let i = first + 1; i < last; i++) {
      const dSq = pointSegmentDistSq(pts[i], a, b);
      if (dSq > maxDistSq) {
        maxDistSq = dSq;
        split = i;
      }
    }

    if (maxDistSq > epsSq && split !== -1) {
      keep[split] = 1;
      stack.push([first, split], [split, last]);
    }
  }

  const out = [];
  for (let i = 0; i < pts.length; i++) {
    if (keep[i]) out.push(pts[i]);
  }
  return out;
}

/**
 * Pure, fast 8-neighbor A* terrain pathfinder on a 2D elevation + water grid.
 *
 * Accepts `start` and `end` as either normalized `[u, v]` in `[0..1, 0..1]` or grid
 * cell coordinates `[gx, gy]` in `[0..width-1, 0..height-1]` (auto-detected when any
 * coordinate exceeds `1`). Always returns smoothed normalized `[u, v]` points in
 * `[0..1, 0..1]` starting at exact `start` and ending at exact `end`.
 */
export function astarZoneGrid(grid, start, end, options = {}) {
  if (!grid || !grid.elev || !grid.water || !grid.width || !grid.height) {
    return [start, end].filter(Boolean);
  }

  const w = grid.width;
  const h = grid.height;
  const invW = w > 1 ? 1 / (w - 1) : 0;
  const invH = h > 1 ? 1 / (h - 1) : 0;

  const isGridSpace = Math.max(start[0], start[1], end[0], end[1]) > 1;
  const startUV = isGridSpace
    ? [clamp(start[0] * invW, 0, 1), clamp(start[1] * invH, 0, 1)]
    : [clamp(start[0], 0, 1), clamp(start[1], 0, 1)];
  const endUV = isGridSpace
    ? [clamp(end[0] * invW, 0, 1), clamp(end[1] * invH, 0, 1)]
    : [clamp(end[0], 0, 1), clamp(end[1], 0, 1)];

  const sx = isGridSpace ? clampInt(Math.round(start[0]), 0, w - 1) : clampInt(Math.round(startUV[0] * (w - 1)), 0, w - 1);
  const sy = isGridSpace ? clampInt(Math.round(start[1]), 0, h - 1) : clampInt(Math.round(startUV[1] * (h - 1)), 0, h - 1);
  const ex = isGridSpace ? clampInt(Math.round(end[0]), 0, w - 1) : clampInt(Math.round(endUV[0] * (w - 1)), 0, w - 1);
  const ey = isGridSpace ? clampInt(Math.round(end[1]), 0, h - 1) : clampInt(Math.round(endUV[1] * (h - 1)), 0, h - 1);

  const startIdx = sy * w + sx;
  const endIdx = ey * w + ex;
  if (startIdx === endIdx) {
    return [startUV, endUV];
  }

  const model = resolveCostModel(grid, options);
  const total = w * h;
  const gScore = new Float32Array(total);
  gScore.fill(Infinity);
  const cameFrom = new Int32Array(total);
  cameFrom.fill(-1);
  const closed = new Uint8Array(total);

  const open = new MinHeap(Math.max(64, (w + h) * 4));
  gScore[startIdx] = 0;
  open.push(startIdx, octileHeuristic(sx, sy, ex, ey));

  let found = false;

  while (open.size > 0) {
    const cur = open.pop();
    if (closed[cur]) continue;
    if (cur === endIdx) {
      found = true;
      break;
    }
    closed[cur] = 1;

    const cx = cur % w;
    const cy = (cur - cx) / w;
    const curG = gScore[cur];

    for (let k = 0; k < 8; k++) {
      const nb = NEIGHBORS[k];
      const nx = cx + nb[0];
      const ny = cy + nb[1];
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;

      const nIdx = ny * w + nx;
      if (closed[nIdx]) continue;

      const stepCost = stepTerrainCost(grid, model, cx, cy, nx, ny, nb[2]);
      const tentativeG = curG + stepCost;
      if (tentativeG < gScore[nIdx]) {
        gScore[nIdx] = tentativeG;
        cameFrom[nIdx] = cur;
        open.push(nIdx, tentativeG + octileHeuristic(nx, ny, ex, ey));
      }
    }
  }

  if (!found) {
    return [startUV, endUV];
  }

  const rawCells = [];
  let trace = endIdx;
  while (trace !== -1) {
    const tx = trace % w;
    const ty = (trace - tx) / w;
    rawCells.push([tx, ty]);
    if (trace === startIdx) break;
    trace = cameFrom[trace];
  }
  rawCells.reverse();

  const smoothedCells = smoothGridCells(grid, rawCells, model);

  const normPts = new Array(smoothedCells.length);
  normPts[0] = startUV;
  for (let i = 1; i < smoothedCells.length - 1; i++) {
    normPts[i] = [smoothedCells[i][0] * invW, smoothedCells[i][1] * invH];
  }
  normPts[normPts.length - 1] = endUV;

  const simplified = model.simplifyEpsilon > 0 ? douglasPeucker(normPts, model.simplifyEpsilon) : normPts;
  return roundTrailCorners(grid, simplified);
}

/**
 * Applies one subtle terrain-safe Chaikin corner-rounding pass on intermediate trail vertices
 * (keeping exact start & end stops pinned) so 8-direction grid corners become organic trails.
 */
function roundTrailCorners(grid, pts) {
  if (pts.length <= 2) return pts;
  const { width: w, height: h, waterDepth } = grid;
  const isDeep = (u, v) => {
    if (!waterDepth) return false;
    const gx = clampInt(Math.round(clamp(u, 0, 1) * (w - 1)), 0, w - 1);
    const gy = clampInt(Math.round(clamp(v, 0, 1) * (h - 1)), 0, h - 1);
    return waterDepth[gy * w + gx] >= 2;
  };

  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const cur = pts[i];
    const next = pts[i + 1];
    const d1 = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
    const d2 = Math.hypot(next[0] - cur[0], next[1] - cur[1]);
    // Only round corners with meaningful segment lengths so tight turns stay crisp
    if (d1 < 0.008 || d2 < 0.008) {
      out.push(cur);
      continue;
    }
    const r = Math.min(0.26, 0.018 / Math.max(d1, d2));
    const q = [cur[0] + (prev[0] - cur[0]) * r, cur[1] + (prev[1] - cur[1]) * r];
    const p = [cur[0] + (next[0] - cur[0]) * r, cur[1] + (next[1] - cur[1]) * r];
    if (!isDeep(cur[0], cur[1]) && (isDeep(q[0], q[1]) || isDeep(p[0], p[1]))) {
      out.push(cur);
    } else {
      out.push(q, p);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// ---------------------------------------------------------------------------
// Terrain-Aware Ground Stop Ordering (All-Pairs Coarse Dijkstra + 2-Opt)
// ---------------------------------------------------------------------------

/**
 * Computes an N x N pairwise ground-mount travel cost matrix on a fast coarse terrain grid
 * (`44x44` = 1,936 cells) via N single-source Dijkstras (~4-6ms total for 22 stops), then
 * runs nearest-neighbor + 2-opt so Ground loops follow rideable valleys & shorelines instead
 * of ping-ponging back and forth across mountain ranges, cliffs, or bays.
 */
function orderStopsByTerrainCost(coarseGrid, pts, isFishing) {
  const n = pts.length;
  if (n <= 3 || !coarseGrid) return pts.map((_, i) => i);

  const w = coarseGrid.width;
  const h = coarseGrid.height;
  const total = w * h;
  const model = resolveCostModel(coarseGrid, { preferShore: Boolean(isFishing) });

  const stopCells = pts.map(([u, v]) => {
    const gx = clampInt(Math.round(clamp(u, 0, 1) * (w - 1)), 0, w - 1);
    const gy = clampInt(Math.round(clamp(v, 0, 1) * (h - 1)), 0, h - 1);
    return gy * w + gx;
  });

  // Compute asymmetric/symmetrized terrain travel distance matrix
  const distMat = new Float32Array(n * n);
  const gScore = new Float32Array(total);
  const closed = new Uint8Array(total);
  const open = new MinHeap(total);

  for (let i = 0; i < n; i++) {
    const src = stopCells[i];
    gScore.fill(Infinity);
    closed.fill(0);
    open.size = 0;
    gScore[src] = 0;
    open.push(src, 0);

    while (open.size > 0) {
      const cur = open.pop();
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % w;
      const cy = (cur - cx) / w;
      const curG = gScore[cur];

      for (let k = 0; k < 8; k++) {
        const nb = NEIGHBORS[k];
        const nx = cx + nb[0];
        const ny = cy + nb[1];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nIdx = ny * w + nx;
        if (closed[nIdx]) continue;
        const tentativeG = curG + stepTerrainCost(coarseGrid, model, cx, cy, nx, ny, nb[2]);
        if (tentativeG < gScore[nIdx]) {
          gScore[nIdx] = tentativeG;
          open.push(nIdx, tentativeG);
        }
      }
    }

    const row = i * n;
    for (let j = 0; j < n; j++) {
      distMat[row + j] = gScore[stopCells[j]];
    }
  }

  // Symmetrize costs for clean closed-loop 2-opt
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const avg = 0.5 * (distMat[i * n + j] + distMat[j * n + i]);
      distMat[i * n + j] = avg;
      distMat[j * n + i] = avg;
    }
  }

  const d = (a, b) => distMat[a * n + b];

  // Nearest-neighbor starting from northernmost stop (index 0 in buildFarmingLoop)
  let bestOrder = null;
  let bestTotal = Infinity;
  // Try a few well-spaced starts so disconnected bays/peninsulas don't trap greedy NN
  const startCandidates = [0, Math.floor(n / 3), Math.floor((2 * n) / 3)].filter((v, idx, arr) => v < n && arr.indexOf(v) === idx);

  for (const startIdx of startCandidates) {
    const used = new Uint8Array(n);
    const order = [startIdx];
    used[startIdx] = 1;

    while (order.length < n) {
      const cur = order[order.length - 1];
      let nextBest = -1;
      let nextCost = Infinity;
      for (let j = 0; j < n; j++) {
        if (used[j]) continue;
        const c = d(cur, j);
        if (c < nextCost) {
          nextCost = c;
          nextBest = j;
        }
      }
      if (nextBest === -1) break;
      used[nextBest] = 1;
      order.push(nextBest);
    }

    // 2-opt terrain cost refinement (closed loop)
    let improved = true;
    let guard = 0;
    while (improved && guard++ < 30) {
      improved = false;
      for (let i = 0; i < n - 1; i++) {
        for (let j = i + 2; j < n; j++) {
          if (i === 0 && j === n - 1) continue;
          const a = order[i];
          const b = order[i + 1];
          const c = order[j];
          const e = order[(j + 1) % n];
          if (d(a, c) + d(b, e) + 1e-4 < d(a, b) + d(c, e)) {
            const seg = order.slice(i + 1, j + 1).reverse();
            order.splice(i + 1, j - i, ...seg);
            improved = true;
          }
        }
      }
    }

    let costSum = 0;
    for (let i = 0; i < n; i++) costSum += d(order[i], order[(i + 1) % n]);
    if (costSum < bestTotal) {
      bestTotal = costSum;
      bestOrder = order;
    }
  }

  // Rotate best closed loop so the northernmost stop stays Stop #1 for visual clarity
  let northPos = 0;
  for (let i = 1; i < bestOrder.length; i++) {
    const pi = pts[bestOrder[i]];
    const pb = pts[bestOrder[northPos]];
    if (pi[1] < pb[1] || (pi[1] === pb[1] && pi[0] < pb[0])) {
      northPos = i;
    }
  }
  return bestOrder.slice(northPos).concat(bestOrder.slice(0, northPos));
}

// ---------------------------------------------------------------------------
// High-Level Era & Terrain-Aware Resource Farming Loop Router (Memoized)
// ---------------------------------------------------------------------------

function stopToPoint(stop) {
  if (Array.isArray(stop)) return [Number(stop[0]) || 0, Number(stop[1]) || 0];
  return [Number(stop?.x) || 0, Number(stop?.y) || 0];
}

/**
 * Computes a closed farming loop polyline for `loopStops` that adapts to both
 * travel mode (`'ground'` vs `'flying'`) and CASC 3D elevation + water terrain.
 *
 * - In `'flying'` mode (or before the region DEM has finished loading), returns
 *   instant direct aerial legs (`terrainAware: false`).
 * - In `'ground'` mode with a cached DEM, re-orders stops by true terrain travel
 *   cost (avoiding ping-ponging across mountains/lakes) and routes every leg on a
 *   `96x96` physical-slope + water-mask A* grid (`terrainAware: true`), memoized
 *   for 60 FPS pan/zoom/hover performance.
 */
export function computeTerrainAwareLoop(loopStops, opts = {}) {
  const {
    mode = 'flying',
    regionId,
    zoneBoundsOnCasc,
    isFishing = false,
    gridSize = DEFAULT_ZONE_GRID_SIZE,
    regionGrid: explicitGrid = null,
    reorderStops = true,
  } = opts || {};

  const safeMode = mode === 'ground' ? 'ground' : 'flying';
  if (!Array.isArray(loopStops) || loopStops.length === 0) {
    return { polyline: [], orderedStops: [], mode: safeMode, terrainAware: false };
  }

  const pts = loopStops.map(stopToPoint);
  if (pts.length < 2 || safeMode !== 'ground') {
    return { polyline: pts, orderedStops: loopStops, mode: safeMode, terrainAware: false };
  }

  const regionGrid = explicitGrid || getCachedTerrainGrid(regionId);
  if (!regionGrid || !Array.isArray(zoneBoundsOnCasc) || zoneBoundsOnCasc.length !== 4) {
    return { polyline: pts, orderedStops: loopStops, mode: safeMode, terrainAware: false };
  }

  // Memoize by (regionGrid, zoneBounds, gridSize, isFishing, reorderStops, exact stop coords)
  let perRegionCache = loopResultCache.get(regionGrid);
  if (!perRegionCache) {
    perRegionCache = new Map();
    loopResultCache.set(regionGrid, perRegionCache);
  }
  const cacheKey = `${zoneBoundsOnCasc.map(v => Number(v).toFixed(4)).join(',')}|${gridSize}|${isFishing ? 1 : 0}|${reorderStops ? 1 : 0}|${pts.map(p => `${Math.round(p[0] * 1000)}:${Math.round(p[1] * 1000)}`).join(';')}`;
  const cachedRes = perRegionCache.get(cacheKey);
  if (cachedRes) return cachedRes;

  const zoneGrid = extractZoneTerrainGrid(regionGrid, zoneBoundsOnCasc, gridSize);
  if (!zoneGrid) {
    return { polyline: pts, orderedStops: loopStops, mode: safeMode, terrainAware: false };
  }

  // Order stops by actual terrain cost on a fast coarse grid when >= 4 stops
  let orderedIdx = pts.map((_, i) => i);
  if (reorderStops && pts.length >= 4) {
    const coarseSize = Math.min(ORDERING_GRID_SIZE, zoneGrid.width);
    const coarseGrid = coarseSize === zoneGrid.width
      ? zoneGrid
      : extractZoneTerrainGrid(regionGrid, zoneBoundsOnCasc, coarseSize);
    orderedIdx = orderStopsByTerrainCost(coarseGrid, pts, isFishing);
  }

  const orderedStops = orderedIdx.map(i => loopStops[i]);
  const orderedPts = orderedIdx.map(i => pts[i]);

  const n = orderedPts.length;
  const polyline = [];
  const astarOpts = { preferShore: Boolean(isFishing) };

  for (let i = 0; i < n; i++) {
    const from = orderedPts[i];
    const to = orderedPts[(i + 1) % n];
    const leg = astarZoneGrid(zoneGrid, from, to, astarOpts);
    if (i === 0) {
      for (let j = 0; j < leg.length; j++) polyline.push(leg[j]);
    } else {
      for (let j = 1; j < leg.length; j++) polyline.push(leg[j]);
    }
  }

  const result = {
    polyline,
    orderedStops,
    mode: 'ground',
    terrainAware: true,
    segments: n,
  };

  if (perRegionCache.size >= MAX_LOOP_CACHE_PER_REGION) {
    const oldest = perRegionCache.keys().next().value;
    if (oldest !== undefined) perRegionCache.delete(oldest);
  }
  perRegionCache.set(cacheKey, result);
  return result;
}
