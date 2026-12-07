import { DEM_MANIFEST_URL, ELEVATION_CDN_BASE } from './terrain-3d.js';

const SQRT2 = Math.SQRT2;
const MAX_DEM_DIM = 256;
const DEFAULT_ZONE_GRID_SIZE = 60;
const MAX_ZONE_CACHE_PER_REGION = 64;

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
// CASC DEM Loading & In-Memory Cache
// ---------------------------------------------------------------------------

let manifestPromise = null;
let manifestData = null;

/** @type {Map<string, { width: number, height: number, elev: Float32Array, water: Uint8Array, waterLevel: number, minZ: number | null, maxZ: number | null }>} */
const regionGridCache = new Map();

/** @type {Map<string, Set<Function>>} */
const pendingListeners = new Map();

/** @type {Set<string>} */
const failedRegions = new Set();

/** @type {WeakMap<object, Map<string, { width: number, height: number, elev: Float32Array, water: Uint8Array, waterLevel: number }>>} */
const zoneGridCache = new WeakMap();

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
 * elevation (`Float32Array` in [0..1]) and water mask (`Uint8Array` of 0/1).
 *
 * Channel layout (matching `scripts/extract-terrain-dem.mjs` and `src/terrain-3d.js`):
 *   R = heightHigh (`floor(norm * 255)`)
 *   G = heightLow  (`floor(((norm * 255) % 1) * 255)`)
 *   B = waterMask  (`0..255`, from Blizzard MH2O/MCLQ water chunks)
 *   A = landMask   (`0..255`, `0` = ocean / void outside ADT tiles)
 */
function decodeDemRgba(rgba, width, height, meta = {}) {
  const count = width * height;
  const elev = new Float32Array(count);
  const water = new Uint8Array(count);

  const minZ = Number.isFinite(meta.minZ) ? meta.minZ : null;
  const maxZ = Number.isFinite(meta.maxZ) ? meta.maxZ : null;
  const zRange = minZ !== null && maxZ !== null && maxZ > minZ ? maxZ - minZ : 0;
  const hasExplicitWaterZ = Number.isFinite(meta.waterZ) && zRange > 0;

  let waterLevel = 0;
  if (hasExplicitWaterZ) {
    waterLevel = clamp((meta.waterZ - minZ) / zRange, 0, 1);
  } else if (zRange > 0 && minZ < 0 && maxZ > 0) {
    waterLevel = clamp((0 - minZ) / zRange, 0, 1);
  }

  for (let i = 0; i < count; i++) {
    const p = i * 4;
    const r = rgba[p];
    const g = rgba[p + 1];
    const b = rgba[p + 2];
    const a = rgba[p + 3];

    const h = a === 0 ? 0 : clamp((r + g / 255) / 255, 0, 1);
    elev[i] = h;
    water[i] = a < 128 || b >= 96 || (hasExplicitWaterZ && h <= waterLevel) ? 1 : 0;
  }

  return { width, height, elev, water, waterLevel, minZ, maxZ };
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
    // Nearest-neighbor downscale preserves exact RG16 high/low byte pairs and crisp B/A masks.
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
 *
 * @param {string} regionId
 * @returns {{ width: number, height: number, elev: Float32Array, water: Uint8Array, waterLevel: number } | null}
 */
export function getCachedTerrainGrid(regionId) {
  if (!regionId) return null;
  return regionGridCache.get(regionId) || null;
}

/**
 * Lazily fetches `DEM_MANIFEST_URL`, downloads and decodes the region's CASC DEM
 * into a compact (<=256px) `Float32Array` heightmap + `Uint8Array` water mask, and
 * invokes `onReady(regionId)` once ready so the globe can redraw ground-routed loops.
 *
 * Safe in Node/SSR (returns `null` when `document` or `Image` is unavailable).
 *
 * @param {string} regionId
 * @param {(regionId: string, grid?: object) => void} [onReady]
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
// Local Zone Grid Extraction (Cached)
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
  return top * (1 - ty) + bot * ty >= 0.5 ? 1 : 0;
}

/**
 * Samples a continent-level `regionGrid` across `zoneBoundsOnCasc = [u0, v0, u1, v1]`
 * (in CASC region [0..1] UV space) into a fast local `gridSize x gridSize` grid,
 * cached per `(regionGrid, bounds, gridSize)`.
 *
 * @param {{ width: number, height: number, elev: Float32Array, water: Uint8Array, waterLevel?: number }} regionGrid
 * @param {[number, number, number, number]} zoneBoundsOnCasc `[u0, v0, u1, v1]`
 * @param {number} [gridSize=60]
 * @returns {{ width: number, height: number, elev: Float32Array, water: Uint8Array, waterLevel: number } | null}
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

  const zoneGrid = {
    width: size,
    height: size,
    elev,
    water,
    waterLevel: regionGrid.waterLevel ?? 0,
  };

  if (perRegion.size >= MAX_ZONE_CACHE_PER_REGION) {
    const oldest = perRegion.keys().next().value;
    if (oldest !== undefined) perRegion.delete(oldest);
  }
  perRegion.set(key, zoneGrid);
  return zoneGrid;
}

// ---------------------------------------------------------------------------
// Fast 8-Neighbor A* Terrain Pathfinder + Path Smoothing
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

function isShoreAdjacent(water, w, h, x, y) {
  if (x > 0 && water[y * w + (x - 1)]) return true;
  if (x + 1 < w && water[y * w + (x + 1)]) return true;
  if (y > 0 && water[(y - 1) * w + x]) return true;
  if (y + 1 < h && water[(y + 1) * w + x]) return true;
  return false;
}

function hasTerrainLineOfSight(grid, ax, ay, bx, by, slopeCliff, preferShore) {
  const { width: w, height: h, elev, water } = grid;
  const startIdx = ay * w + ax;
  const endIdx = by * w + bx;
  const startWater = water[startIdx] === 1;
  const endWater = water[endIdx] === 1;
  const allowWater = startWater && endWater;

  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  if (dist <= 1.05) return true;
  if (preferShore && dist > 6) return false;

  const steps = Math.max(2, Math.ceil(dist * 2));
  const e0 = elev[startIdx];
  const e1 = elev[endIdx];
  const maxStepDz = slopeCliff * 0.72;
  const maxDevDz = slopeCliff * 0.9;

  let prevX = ax;
  let prevY = ay;
  let prevElev = e0;

  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    const cx = clampInt(Math.round(ax + dx * t), 0, w - 1);
    const cy = clampInt(Math.round(ay + dy * t), 0, h - 1);
    if (cx === prevX && cy === prevY) continue;

    const idx = cy * w + cx;
    const isW = water[idx] === 1;
    if (isW && !allowWater) return false;

    const e = elev[idx];
    if (Math.abs(e - prevElev) > maxStepDz) return false;
    const expected = e0 + (e1 - e0) * t;
    if (Math.abs(e - expected) > maxDevDz) return false;

    prevX = cx;
    prevY = cy;
    prevElev = e;
  }

  return Math.abs(e1 - prevElev) <= maxStepDz;
}

function smoothGridCells(grid, cells, slopeCliff, preferShore) {
  if (cells.length <= 2) return cells;
  const out = [cells[0]];
  let anchor = 0;

  while (anchor < cells.length - 1) {
    let furthest = anchor + 1;
    // Scan from furthest reachable point backwards so we pull strings cleanly around corners
    for (let j = cells.length - 1; j > anchor + 1; j--) {
      if (hasTerrainLineOfSight(grid, cells[anchor][0], cells[anchor][1], cells[j][0], cells[j][1], slopeCliff, preferShore)) {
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
 *
 * @param {{ width: number, height: number, elev: Float32Array, water: Uint8Array }} grid
 * @param {[number, number]} start
 * @param {[number, number]} end
 * @param {{ preferShore?: boolean, slopePenalty?: number, waterPenalty?: number, slopeCliff?: number, slopeGentle?: number, simplifyEpsilon?: number }} [options]
 * @returns {Array<[number, number]>}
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

  const preferShore = Boolean(options.preferShore);
  const slopeCliff = Number.isFinite(options.slopeCliff) ? Math.max(0.005, options.slopeCliff) : 0.065;
  const slopeGentle = Number.isFinite(options.slopeGentle) ? clamp(options.slopeGentle, 0, slopeCliff * 0.9) : 0.025;
  const slopePenalty = Number.isFinite(options.slopePenalty) ? Math.max(0, options.slopePenalty) : 35;
  const waterPenalty = Number.isFinite(options.waterPenalty)
    ? Math.max(0, options.waterPenalty)
    : (preferShore ? 4 : 18);
  const simplifyEpsilon = Number.isFinite(options.simplifyEpsilon) ? Math.max(0, options.simplifyEpsilon) : 0.004;

  const { elev, water } = grid;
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
    const curElev = elev[cur];

    for (let k = 0; k < 8; k++) {
      const nb = NEIGHBORS[k];
      const nx = cx + nb[0];
      const ny = cy + nb[1];
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;

      const nIdx = ny * w + nx;
      if (closed[nIdx]) continue;

      const nextElev = elev[nIdx];
      let dz = Math.abs(nextElev - curElev);
      let isWater = water[nIdx] === 1;

      // Prevent diagonal hops from cutting across 1-cell-thin ridges or rivers.
      if (nb[0] !== 0 && nb[1] !== 0) {
        const c1 = cy * w + nx;
        const c2 = ny * w + cx;
        const dz1 = Math.max(Math.abs(elev[c1] - curElev), Math.abs(nextElev - elev[c1]));
        const dz2 = Math.max(Math.abs(elev[c2] - curElev), Math.abs(nextElev - elev[c2]));
        const cornerDz = dz1 < dz2 ? dz1 : dz2;
        if (cornerDz > dz) dz = cornerDz;
        if (!isWater && water[c1] === 1 && water[c2] === 1) isWater = true;
      }

      let stepCost = nb[2];

      if (dz > slopeCliff) {
        stepCost += slopePenalty * (dz / slopeCliff);
      } else if (dz > slopeGentle) {
        const t = (dz - slopeGentle) / (slopeCliff - slopeGentle);
        stepCost += t * t * (slopePenalty * 0.12);
      } else {
        stepCost += dz * 0.5;
      }

      if (isWater) {
        stepCost += waterPenalty;
      } else if (preferShore && !isShoreAdjacent(water, w, h, nx, ny)) {
        // Gentle inland surcharge nudges fishing routes along coastlines while keeping heuristic admissible.
        stepCost += 0.35;
      }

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

  // Reconstruct raw grid cell path from end -> start.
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

  // Terrain-safe line-of-sight smoothing removes 8-direction zig-zag staircases.
  const smoothedCells = smoothGridCells(grid, rawCells, slopeCliff, preferShore);

  // Convert intermediate cells to normalized [0..1, 0..1], preserving exact start & end.
  const normPts = new Array(smoothedCells.length);
  normPts[0] = startUV;
  for (let i = 1; i < smoothedCells.length - 1; i++) {
    normPts[i] = [smoothedCells[i][0] * invW, smoothedCells[i][1] * invH];
  }
  normPts[normPts.length - 1] = endUV;

  return simplifyEpsilon > 0 ? douglasPeucker(normPts, simplifyEpsilon) : normPts;
}

// ---------------------------------------------------------------------------
// High-Level Era & Terrain-Aware Resource Farming Loop Router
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
 *   instant point-to-point legs (`terrainAware: false`).
 * - In `'ground'` mode with a cached DEM, routes each leg `(i -> (i+1)%n)` through
 *   valleys, passes, and dry land via cached `60x60` A* (`terrainAware: true`).
 *
 * @param {Array<{ x: number, y: number } | [number, number]>} loopStops
 * @param {{ mode?: 'ground' | 'flying', regionId?: string, zoneBoundsOnCasc?: [number, number, number, number], isFishing?: boolean, gridSize?: number, regionGrid?: object }} [opts]
 * @returns {{ polyline: Array<[number, number]>, mode: 'ground' | 'flying', terrainAware: boolean, segments?: number }}
 */
export function computeTerrainAwareLoop(loopStops, opts = {}) {
  const {
    mode = 'flying',
    regionId,
    zoneBoundsOnCasc,
    isFishing = false,
    gridSize = DEFAULT_ZONE_GRID_SIZE,
    regionGrid: explicitGrid = null,
  } = opts || {};

  const safeMode = mode === 'ground' ? 'ground' : 'flying';
  if (!Array.isArray(loopStops) || loopStops.length === 0) {
    return { polyline: [], mode: safeMode, terrainAware: false };
  }

  const pts = loopStops.map(stopToPoint);
  if (pts.length < 2 || safeMode !== 'ground') {
    return { polyline: pts, mode: safeMode, terrainAware: false };
  }

  const regionGrid = explicitGrid || getCachedTerrainGrid(regionId);
  if (!regionGrid || !Array.isArray(zoneBoundsOnCasc) || zoneBoundsOnCasc.length !== 4) {
    return { polyline: pts, mode: safeMode, terrainAware: false };
  }

  const zoneGrid = extractZoneTerrainGrid(regionGrid, zoneBoundsOnCasc, gridSize);
  if (!zoneGrid) {
    return { polyline: pts, mode: safeMode, terrainAware: false };
  }

  const n = pts.length;
  const polyline = [];
  const astarOpts = { preferShore: Boolean(isFishing) };

  for (let i = 0; i < n; i++) {
    const from = pts[i];
    const to = pts[(i + 1) % n];
    const leg = astarZoneGrid(zoneGrid, from, to, astarOpts);
    if (i === 0) {
      for (let j = 0; j < leg.length; j++) polyline.push(leg[j]);
    } else {
      for (let j = 1; j < leg.length; j++) polyline.push(leg[j]);
    }
  }

  return {
    polyline,
    mode: 'ground',
    terrainAware: true,
    segments: n,
  };
}
