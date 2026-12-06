import { normalizeYaw, projectSphere, textureBounds } from './sphere.js';

export const ELEVATION_CDN_BASE = 'https://models.wowcosmos.com/elevation';
export const DEM_MANIFEST_URL = `${ELEVATION_CDN_BASE}/manifest.json`;
export const MAX_TILT_RAD = 0.96;
export const DEFAULT_3D_TILT_RAD = 0.84;

// Exact Blizzard UiMapAssignment (Retail 12.1.x) sub-rectangles [u0, v0, du, dv]
// mapping each continent's CASC ADT worldBounds onto [0..1, 0..1] of its painted
// 3:2 in-game continent chart so satellite minimaps & 3D DEMs scale 1:1 with zone art.
export const CASC_REGION_ART_SUBRECTS = {
  'eastern-kingdoms': [0.2630, -0.0346, 0.5383, 1.0574],
  kalimdor: [0.2754, 0.0017, 0.4493, 1.0217],
  northrend: [-0.0763, -0.0924, 1.1041, 1.2314],
  outland: [0.1334, -0.0039, 0.8245, 1.0079],
  pandaria: [0.0141, -0.0761, 1.0312, 1.2375],
  'broken-isles': [0.1009, -0.0588, 0.7644, 1.1466],
  'kul-tiras': [0.0448, -0.2890, 0.9766, 1.5260],
  zandalar: [0.0143, -1.3756, 1.8729, 2.6337],
  'dragon-isles': [0.0002, -0.1314, 0.9002, 1.1933],
  'khaz-algar': [0.4753, -0.0885, 0.5033, 0.6679],
  quelthalas: [0.2478, -0.1348, 0.4492, 0.8811],
  draenor: [0.0225, -0.0708, 0.8679, 1.1610],
  'emerald-dream': [-0.0412, -0.7904, 2.2826, 2.3542],
  karesh: [-0.3988, -0.6742, 1.9347, 2.4176],
  harandar: [-0.0908, -0.4503, 1.1972, 2.0074],
  predacea: [0.0004, -0.1097, 0.8388, 1.2584],
};

let sharedManifestPromise = null;
let sharedManifestData = null;
const sharedMinimapImages = new Map();

function loadSharedElevationManifest() {
  if (sharedManifestData) return Promise.resolve(sharedManifestData);
  if (sharedManifestPromise) return sharedManifestPromise;
  if (typeof fetch !== 'function') return Promise.resolve(null);
  sharedManifestPromise = fetch(DEM_MANIFEST_URL)
    .then(res => (res.ok ? res.json() : null))
    .then(data => {
      sharedManifestData = data || null;
      return sharedManifestData;
    })
    .catch(() => null);
  return sharedManifestPromise;
}

/**
 * Loads and caches a region's ocean-feathered CASC minimap HTMLImageElement for
 * planar/crust worlds (Outland, K'aresh, Harandar, Voidstorm/Predacea) as well as globe worlds.
 */
export function loadRegionMinimapImage(regionId, onReady) {
  if (!regionId || typeof Image === 'undefined') return null;
  const cached = sharedMinimapImages.get(regionId);
  if (cached && typeof cached === 'object') return cached;
  if (cached === 'pending' || cached === 'failed') return null;
  sharedMinimapImages.set(regionId, 'pending');
  loadSharedElevationManifest().then(data => {
    const mini = data?.regions?.[regionId]?.minimap;
    if (!mini) {
      sharedMinimapImages.set(regionId, 'failed');
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      sharedMinimapImages.set(regionId, img);
      onReady?.(regionId, img);
    };
    img.onerror = () => sharedMinimapImages.set(regionId, 'failed');
    img.src = /^https?:\/\//i.test(mini.url || '')
      ? mini.url
      : `${ELEVATION_CDN_BASE}/${String(mini.file || '').replace(/^elevation\//, '')}`;
  });
  return null;
}

/**
 * Calibrates a continent's atlas chart rect [x, y, w, h] to the exact CASC ADT
 * worldBounds sub-rect from Blizzard UiMapAssignment so minimap & DEM match artwork scale.
 */
export function calibrateCascRegionRect(regionId, regionRect) {
  if (!Array.isArray(regionRect) || regionRect.length !== 4) return regionRect || null;
  const sub = CASC_REGION_ART_SUBRECTS[regionId];
  if (!sub) return regionRect;
  return [
    regionRect[0] + sub[0] * regionRect[2],
    regionRect[1] + sub[1] * regionRect[3],
    sub[2] * regionRect[2],
    sub[3] * regionRect[3],
  ];
}

const TAU = Math.PI * 2;
const LONGITUDE_SCALE = TAU / textureBounds[2];
const LATITUDE_SCALE = Math.PI / textureBounds[3];
const ORIGIN_X = textureBounds[0] + textureBounds[2] * 0.5;
const ORIGIN_Y = textureBounds[1] + textureBounds[3] * 0.5;

const PERSPECTIVE_FOCAL_FACTOR = 1.35;
const DEFAULT_ELEVATION_SCALE = 0.025;
const DEFAULT_SUN = [-0.48, 0.62, 0.76];
const COLOR_TEX_UNIT = 0;
const DEM_TEX_UNIT = 7;
const MINIMAP_TEX_UNIT = 6;
const WORLD_MINIMAP_TEX_UNIT = 8; // all-continent composite; used only when the GPU exposes >= 9 texture units

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Inverse perspective camera distance in inverse CSS-pixel units.
 * Equals 0 at tilt === 0 so perspective degrades smoothly to exact orthographic projection.
 */
export function perspectiveInvDistance(height, tilt) {
  const absTilt = Math.abs(tilt);
  if (absTilt === 0) return 0;
  return Math.sin(absTilt) / (PERSPECTIVE_FOCAL_FACTOR * Math.max(height || 1, 1));
}

/**
 * Zoom-adaptive relief exaggeration so mountains stay dramatic from orbital view down to capital zoom.
 */
export function computeElevationScale(scale = 1, tilt = DEFAULT_3D_TILT_RAD) {
  const safeTilt = clamp(Math.abs(Number(tilt) || 0), 0, MAX_TILT_RAD);
  if (safeTilt === 0) return 0;
  const tiltRamp = smoothstep(0, 0.35, safeTilt);
  const s = Math.max(0.6, Number(scale) || 1);
  return (0.032 / Math.pow(s, 0.72)) * tiltRamp;
}

/**
 * Pure deterministic 3D perspective camera projection matching the GPU vertex shader bit-for-bit.
 * Degrades cleanly to standard orthographic `projectSphere` when `tilt === 0 && bearing === 0`.
 *
 * @param {number} wx World chart X coordinate
 * @param {number} wy World chart Y coordinate
 * @param {number} [elevation=0] Normalized elevation in [0, 1]
 * @param {object} params `{ width, height, center, radius, view: { yaw, pitch, scale }, tilt, bearing, elevationScale }`
 * @returns {[number, number, number]} `[screenX, screenY, depth]`
 */
export function projectTiltedPoint(wx, wy, elevation = 0, params = {}) {
  const {
    height = 1,
    center = [0, 0],
    radius = 1,
    view = { yaw: 0, pitch: 0, scale: 1 },
    tilt = 0,
    bearing = 0,
    elevationScale,
  } = params;

  const safeTilt = clamp(Number(tilt) || 0, 0, MAX_TILT_RAD);
  const safeBearing = Number(bearing) || 0;
  const scaleFactor = elevationScale !== undefined ? (Number(elevationScale) || 0) : DEFAULT_ELEVATION_SCALE;
  const h = (Number(elevation) || 0) * scaleFactor;

  const [px, py, pz] = projectSphere(wx, wy, view);
  if (safeTilt === 0 && safeBearing === 0 && h === 0) {
    return [center[0] + px * radius, center[1] - py * radius, pz];
  }

  const radial = 1 + h;
  const lx = px * radial;
  const ly = py * radial;
  const lz = pz * radial - 1;

  const cb = Math.cos(safeBearing);
  const sb = Math.sin(safeBearing);
  const bx = lx * cb - ly * sb;
  const by = lx * sb + ly * cb;
  const bz = lz;

  const ct = Math.cos(safeTilt);
  const st = Math.sin(safeTilt);
  const tx = bx;
  const ty = by * ct + bz * st;
  const tz = -by * st + bz * ct;

  const k = radius * perspectiveInvDistance(height, safeTilt);
  const denom = 1 - tz * k;
  if (denom <= 0.05) {
    return [center[0] + (tx * radius) / 0.05, center[1] - (ty * radius) / 0.05, -1];
  }

  const sx = center[0] + (tx * radius) / denom;
  const sy = center[1] - (ty * radius) / denom;

  // Outward unit normal in tilted view space dotted with camera view ray for horizon culling.
  const nbx = px * cb - py * sb;
  const nby = px * sb + py * cb;
  const ntx = nbx;
  const nty = nby * ct + pz * st;
  const ntz = -nby * st + pz * ct;

  const vx = -k * tx;
  const vy = -k * ty;
  const vz = denom;
  const vLen = Math.hypot(vx, vy, vz) || 1;
  const depth = (ntx * vx + nty * vy + ntz * vz) / vLen;

  return [sx, sy, depth];
}

/**
 * Exact analytical inverse of `projectTiltedPoint` on the sea-level sphere.
 * Degrades cleanly to standard orthographic `unprojectSphere` when `tilt === 0 && bearing === 0`.
 *
 * @param {number} sx Screen X coordinate in CSS pixels
 * @param {number} sy Screen Y coordinate in CSS pixels
 * @param {object} params `{ width, height, center, radius, view: { yaw, pitch, scale }, tilt, bearing }`
 * @returns {[number, number] | null} `[wx, wy]` world chart coordinates or `null` if off-globe
 */
export function unprojectTiltedPoint(sx, sy, params = {}) {
  const {
    height = 1,
    center = [0, 0],
    radius = 1,
    view = { yaw: 0, pitch: 0, scale: 1 },
    tilt = 0,
    bearing = 0,
  } = params;

  if (!radius) return null;
  const safeTilt = clamp(Number(tilt) || 0, 0, MAX_TILT_RAD);
  const safeBearing = Number(bearing) || 0;

  const u = (sx - center[0]) / radius;
  const v = (center[1] - sy) / radius;

  const ct = Math.cos(safeTilt);
  const st = Math.sin(safeTilt);
  const k = radius * perspectiveInvDistance(height, safeTilt);

  // Intersect perspective ray with tilted unit sphere: tx^2 + (ty + st)^2 + (tz + ct)^2 = 1.
  const u2v2 = u * u + v * v;
  const a = 1 + k * k * u2v2;
  const hb = ct - k * (u2v2 + v * st);
  const c = u2v2 + 2 * v * st;
  const disc = hb * hb - a * c;
  if (disc < 0) return null;

  const tz = (-hb + Math.sqrt(disc)) / a;
  const denom = 1 - k * tz;
  if (denom <= 0.05) return null;

  const tx = u * denom;
  const ty = v * denom;

  // Inverse tilt rotation around X.
  const bx = tx;
  const by = ty * ct - tz * st;
  const bz = ty * st + tz * ct;

  // Inverse bearing rotation around Z.
  const cb = Math.cos(safeBearing);
  const sb = Math.sin(safeBearing);
  const lx = bx * cb + by * sb;
  const ly = -bx * sb + by * cb;
  const lz = bz;

  let px = lx;
  let py = ly;
  let pz = lz + 1;
  const len = Math.hypot(px, py, pz) || 1;
  px /= len;
  py /= len;
  pz /= len;

  const cosP = Math.cos(view.pitch);
  const sinP = Math.sin(view.pitch);
  const north = clamp(py * cosP + pz * sinP, -0.9999999, 0.9999999);
  const lon = normalizeYaw(Math.atan2(px, pz * cosP - py * sinP) + view.yaw);
  return [ORIGIN_X + lon / LONGITUDE_SCALE, ORIGIN_Y - Math.atanh(north) / LATITUDE_SCALE];
}

function blurSeparable(src, width, height, radius = 1) {
  const tmp = new Float32Array(width * height);
  const dst = new Float32Array(width * height);
  const windowSize = radius * 2 + 1;
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        const sx = clamp(x + k, 0, width - 1);
        sum += src[row + sx];
      }
      tmp[row + x] = sum / windowSize;
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        const sy = clamp(y + k, 0, height - 1);
        sum += tmp[sy * width + x];
      }
      dst[y * width + x] = sum / windowSize;
    }
  }
  return dst;
}

function smoothGaussian3x3(src, width, height) {
  const dst = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    const y0 = y > 0 ? y - 1 : 0;
    const y2 = y + 1 < height ? y + 1 : height - 1;
    for (let x = 0; x < width; x++) {
      const x0 = x > 0 ? x - 1 : 0;
      const x2 = x + 1 < width ? x + 1 : width - 1;
      dst[y * width + x] = (
        src[y0 * width + x0] + 2 * src[y0 * width + x] + src[y0 * width + x2] +
        2 * src[y * width + x0] + 4 * src[y * width + x] + 2 * src[y * width + x2] +
        src[y2 * width + x0] + 2 * src[y2 * width + x] + src[y2 * width + x2]
      ) / 16;
    }
  }
  return dst;
}

/**
 * Computes a smooth procedural elevation field in [0, 1] from raw RGBA pixels.
 * Detects oceans vs landmass, extracts mountain ridges via Sobel luminance gradients
 * and snow/rock highland contrast, and applies multi-pass smoothing.
 */
function buildProceduralHeightsFromRgba(rgba, width, height) {
  const count = width * height;
  const luma = new Float32Array(count);
  const land = new Float32Array(count);
  const peakBonus = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const p = i * 4;
    const r = rgba[p] / 255;
    const g = rgba[p + 1] / 255;
    const b = rgba[p + 2] / 255;
    const a = rgba[p + 3] / 255;

    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    luma[i] = l;

    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0.001 ? (maxC - minC) / maxC : 0;

    // Detect ocean/sea hues: cool cyan/blue dominance or transparent exterior.
    const blueLead = b - r;
    const seaSignal = (b + g * 0.45) - r * 1.38;
    const deepWater = smoothstep(0.03, 0.20, seaSignal) * smoothstep(0.02, 0.15, blueLead + 0.04);
    const darkSea = (1 - smoothstep(0.18, 0.42, l)) * smoothstep(-0.01, 0.09, blueLead);
    const waterProb = clamp(Math.max(deepWater, darkSea), 0, 1);
    const isLand = clamp((1 - waterProb) * smoothstep(0.15, 0.65, a), 0, 1);
    land[i] = isLand;

    // Snow-capped peaks (bright, low saturation) & rocky highlands (mid-high contrast neutral).
    const snowPeak = smoothstep(0.64, 0.92, l) * (1 - smoothstep(0.16, 0.48, sat));
    const rockyRidge = smoothstep(0.36, 0.68, l) * (1 - smoothstep(0.12, 0.42, sat)) * 0.45;
    peakBonus[i] = Math.max(snowPeak, rockyRidge) * isLand;
  }

  // Smooth land mask to estimate inland continental shelf rise.
  const smoothLand = blurSeparable(land, width, height, Math.max(1, Math.round(Math.min(width, height) / 48)));
  const interior = blurSeparable(smoothLand, width, height, Math.max(2, Math.round(Math.min(width, height) / 22)));

  // Sobel gradient magnitude on luminance for mountain ridges and crag silhouettes.
  const ridge = new Float32Array(count);
  for (let y = 0; y < height; y++) {
    const y0 = y > 0 ? y - 1 : 0;
    const y2 = y + 1 < height ? y + 1 : height - 1;
    for (let x = 0; x < width; x++) {
      const x0 = x > 0 ? x - 1 : 0;
      const x2 = x + 1 < width ? x + 1 : width - 1;
      const tl = luma[y0 * width + x0];
      const tc = luma[y0 * width + x];
      const tr = luma[y0 * width + x2];
      const ml = luma[y * width + x0];
      const mr = luma[y * width + x2];
      const bl = luma[y2 * width + x0];
      const bc = luma[y2 * width + x];
      const br = luma[y2 * width + x2];
      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const mag = Math.hypot(gx, gy);
      ridge[y * width + x] = clamp(mag * 0.95, 0, 1) * smoothLand[y * width + x];
    }
  }

  const smoothRidge = smoothGaussian3x3(ridge, width, height);
  const raw = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const coastMask = smoothstep(0.14, 0.56, smoothLand[i]);
    const baseShelf = 0.10 + 0.36 * interior[i];
    const h = coastMask * (baseShelf + 0.38 * smoothRidge[i] + 0.34 * peakBonus[i]);
    raw[i] = clamp(h, 0, 1);
  }

  // Two passes of 3x3 Gaussian smoothing remove stair-stepping while preserving ridges.
  const pass1 = smoothGaussian3x3(raw, width, height);
  const heights = smoothGaussian3x3(pass1, width, height);
  for (let i = 0; i < count; i++) {
    if (smoothLand[i] < 0.08) heights[i] *= smoothLand[i] / 0.08;
    heights[i] = clamp(heights[i], 0, 1);
  }
  return { heights, land: smoothLand };
}

/**
 * Generates a smooth RG16 elevation map directly from any continent/zone map artwork
 * as an instant zero-latency fallback whenever an R2 CASC DEM isn't loaded yet.
 *
 * Encodes height `h ∈ [0, 1]` into RG16 (`height = r + g / 255.0`) and land mask in B.
 *
 * @param {HTMLImageElement | HTMLCanvasElement | ImageData | { data: Uint8ClampedArray, width: number, height: number } | null} sourceImage
 * @param {number} [width=256]
 * @param {number} [height=128]
 * @returns {HTMLCanvasElement | { width: number, height: number, data: Uint8ClampedArray, demData: Float32Array }}
 */
export function buildProceduralDemCanvas(sourceImage, width = 256, height = 128) {
  const w = Math.max(4, Math.round(width));
  const h = Math.max(4, Math.round(height));

  let rgba = null;
  let canvas = null;
  let ctx = null;

  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    ctx = canvas.getContext?.('2d', { willReadFrequently: true }) || null;
  }

  if (sourceImage && sourceImage.data && sourceImage.width && sourceImage.height) {
    // Direct pixel buffer input (useful for headless testing or ImageData).
    if (sourceImage.width === w && sourceImage.height === h) {
      rgba = sourceImage.data;
    } else {
      rgba = new Uint8ClampedArray(w * h * 4);
      const sw = sourceImage.width;
      const sh = sourceImage.height;
      const src = sourceImage.data;
      for (let y = 0; y < h; y++) {
        const sy = Math.min(sh - 1, Math.floor((y / h) * sh));
        for (let x = 0; x < w; x++) {
          const sx = Math.min(sw - 1, Math.floor((x / w) * sw));
          const si = (sy * sw + sx) * 4;
          const di = (y * w + x) * 4;
          rgba[di] = src[si];
          rgba[di + 1] = src[si + 1];
          rgba[di + 2] = src[si + 2];
          rgba[di + 3] = src[si + 3];
        }
      }
    }
  } else if (ctx && sourceImage) {
    try {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(sourceImage, 0, 0, w, h);
      rgba = ctx.getImageData(0, 0, w, h).data;
    } catch {
      rgba = new Uint8ClampedArray(w * h * 4);
    }
  } else {
    rgba = new Uint8ClampedArray(w * h * 4);
  }

  const { heights, land } = buildProceduralHeightsFromRgba(rgba, w, h);
  const outBytes = new Uint8ClampedArray(w * h * 4);

  for (let i = 0; i < heights.length; i++) {
    const scaled = clamp(heights[i], 0, 1) * 255;
    const hi = Math.min(255, Math.floor(scaled));
    const lo = Math.min(255, Math.round((scaled - hi) * 255));
    const p = i * 4;
    outBytes[p] = hi;
    outBytes[p + 1] = lo;
    outBytes[p + 2] = Math.round(clamp(land[i], 0, 1) * 255);
    outBytes[p + 3] = 255;
  }

  if (canvas && ctx) {
    const imgData = typeof ctx.createImageData === 'function'
      ? ctx.createImageData(w, h)
      : { data: outBytes, width: w, height: h };
    if (imgData.data !== outBytes) imgData.data.set(outBytes);
    ctx.putImageData?.(imgData, 0, 0);
    canvas.demData = heights;
    return canvas;
  }

  return { width: w, height: h, data: outBytes, demData: heights };
}

function decodeRg16Grid(rgba, width, height) {
  const out = new Float32Array(width * height);
  for (let i = 0; i < out.length; i++) {
    const p = i * 4;
    out[i] = clamp(rgba[p] / 255 + (rgba[p + 1] / 255) / 255, 0, 1);
  }
  return out;
}

function bilinearSample(grid, width, height, u, v) {
  if (!grid || !width || !height) return 0;
  const cx = clamp(u, 0, 1) * (width - 1);
  const cy = clamp(v, 0, 1) * (height - 1);
  const x0 = Math.floor(cx);
  const y0 = Math.floor(cy);
  const x1 = Math.min(width - 1, x0 + 1);
  const y1 = Math.min(height - 1, y0 + 1);
  const fx = cx - x0;
  const fy = cy - y0;
  const h00 = grid[y0 * width + x0];
  const h10 = grid[y0 * width + x1];
  const h01 = grid[y1 * width + x0];
  const h11 = grid[y1 * width + x1];
  const top = h00 + (h10 - h00) * fx;
  const bottom = h01 + (h11 - h01) * fx;
  return top + (bottom - top) * fy;
}

const TERRAIN_VS_BASE = `
  precision highp float;
  attribute vec2 aGrid;

  uniform sampler2D uDemMap;
  uniform float uUseVertexDem;
  uniform vec4 uDemRect;
  uniform vec4 uMinimapRect;
  uniform vec2 uViewport;
  uniform vec2 uCenter;
  uniform float uRadius;
  uniform float uCapRadius;
  uniform float uYaw;
  uniform vec2 uPitch;
  uniform vec2 uBearingTrig;
  uniform vec2 uTiltTrig;
  uniform float uPerspK;
  uniform float uElevationScale;

  varying vec2 vAtlasUv;
  varying float vNorth;
  varying vec2 vDemUv;
  varying float vDemMask;
  varying vec2 vMinimapUv;
  varying float vMinimapMask;
  varying float vHeight;
  varying vec3 vNormalView;
  varying float vViewDepth;
  varying float vHorizon;

  float sampleDemHeight(vec2 uv) {
    vec2 rg = texture2D(uDemMap, clamp(uv, 0.0, 1.0)).rg;
    return clamp(rg.r + rg.g / 255.0, 0.0, 1.0);
  }

  void main() {
    // Map unit square [-1, 1]^2 smoothly onto a circular cap around (view.yaw, view.pitch).
    vec2 disc = vec2(
      aGrid.x * sqrt(max(0.0, 1.0 - 0.5 * aGrid.y * aGrid.y)),
      aGrid.y * sqrt(max(0.0, 1.0 - 0.5 * aGrid.x * aGrid.x))
    );
    vec2 bPlane = disc * uCapRadius;
    float r2 = dot(bPlane, bPlane);
    float pz0 = sqrt(max(0.0, 1.0 - min(1.0, r2)));

    // Rotate from bearing-aligned cap space back to camera sphere space (inverse bearing).
    float cb = uBearingTrig.x;
    float sb = uBearingTrig.y;
    float lx0 = bPlane.x * cb + bPlane.y * sb;
    float ly0 = -bPlane.x * sb + bPlane.y * cb;

    // Exact inverse Mercator chart UV matching sphere-surface.js.
    float sourceY = ly0 * uPitch.x + pz0 * uPitch.y;
    float sourceZ = pz0 * uPitch.x - ly0 * uPitch.y;
    float north = clamp(sourceY, -0.9999999, 0.9999999);
    float chartY = 0.5 - 0.5 * log((1.0 + north) / (1.0 - north)) / 3.14159265;
    vec2 atlasUv = vec2(
      fract(atan(lx0, sourceZ) / 6.2831853 + uYaw / 6.2831853 + 0.5),
      chartY
    );
    vAtlasUv = atlasUv;
    vNorth = north;

    // Map atlas UV into active DEM rect (handles longitude seam wrap cleanly).
    float localU = atlasUv.x + floor(uDemRect.x + uDemRect.z * 0.5 - atlasUv.x + 0.5);
    vec2 demUv = (vec2(localU, atlasUv.y) - uDemRect.xy) / max(uDemRect.zw, vec2(0.0001));
    vDemUv = demUv;

    vec2 border = min(demUv, 1.0 - demUv);
    float demMask = smoothstep(0.0, 0.03, min(border.x, border.y));
    vDemMask = demMask;

    // Independent minimap UV mapping (supports both per-continent calibrated rects & world composite).
    float miniLocalU = atlasUv.x + floor(uMinimapRect.x + uMinimapRect.z * 0.5 - atlasUv.x + 0.5);
    vec2 miniUv = (vec2(miniLocalU, atlasUv.y) - uMinimapRect.xy) / max(uMinimapRect.zw, vec2(0.0001));
    vMinimapUv = miniUv;
    vec2 miniBorder = min(miniUv, 1.0 - miniUv);
    vMinimapMask = smoothstep(0.0, 0.02, min(miniBorder.x, miniBorder.y));

    float h = 0.0;
    if (uUseVertexDem > 0.5 && demMask > 0.001) {
      h = sampleDemHeight(demUv) * demMask;
    }
    vHeight = h;

    // Radial elevation displacement in bearing-aligned tangent space (matches projectTiltedPoint).
    float radial = 1.0 + h * uElevationScale;
    vec3 bPos = vec3(bPlane.x * radial, bPlane.y * radial, pz0 * radial - 1.0);

    // Tilt rotation around X axis (matches projectTiltedPoint).
    float ct = uTiltTrig.x;
    float st = uTiltTrig.y;
    float tx = bPos.x;
    float ty = bPos.y * ct + bPos.z * st;
    float tz = -bPos.y * st + bPos.z * ct;

    // Perspective projection (matches projectTiltedPoint bit-for-bit).
    float denom = max(0.05, 1.0 - tz * uPerspK);
    float sx = uCenter.x + (tx * uRadius) / denom;
    float sy = uCenter.y - (ty * uRadius) / denom;

    float ndcX = (2.0 * sx) / max(uViewport.x, 1.0) - 1.0;
    float ndcY = 1.0 - (2.0 * sy) / max(uViewport.y, 1.0);
    float ndcZ = clamp(-tz * 0.45, -0.98, 0.98);
    gl_Position = vec4(ndcX, ndcY, ndcZ, 1.0);

    // Outward unit normal in tilted view space for lighting and horizon culling.
    vec3 nTilted = normalize(vec3(bPlane.x, bPlane.y * ct + pz0 * st, -bPlane.y * st + pz0 * ct));
    vNormalView = nTilted;

    vec3 viewVec = normalize(vec3(-uPerspK * tx, -uPerspK * ty, denom));
    vViewDepth = dot(nTilted, viewVec);
    vHorizon = clamp((bPlane.y / max(uCapRadius, 0.001)) * 0.5 + 0.5, 0.0, 1.0);
  }
`;

const TERRAIN_FS = `
  precision highp float;
  uniform sampler2D uColorMap;
  uniform sampler2D uDemMap;
  uniform vec2 uDemTexel;
  uniform vec3 uSunDirection;
  uniform float uNormalStrength;
  uniform float uTiltFactor;
  uniform vec3 uSkyColor;
  uniform sampler2D uRegionalMap;
  uniform sampler2D uLocalMap;
  uniform sampler2D uUpperMap;
  uniform sampler2D uNativeMap;
  uniform sampler2D uCityMap;
  uniform sampler2D uMinimapMap;
  uniform sampler2D uWorldMinimapMap;
  uniform float uMinimapMix;
  uniform float uRegionMix;
  uniform float uWorldMix;
  uniform vec4 uRegionalRect;
  uniform vec4 uLocalRect;
  uniform vec4 uUpperRect;
  uniform vec4 uNativeRect;
  uniform vec4 uCityRect;
  uniform vec3 uLayers;
  uniform vec3 uTrimmed;
  uniform float uNativeMix;
  uniform float uCityMix;

  varying vec2 vAtlasUv;
  varying float vNorth;
  varying vec2 vDemUv;
  varying float vDemMask;
  varying vec2 vMinimapUv;
  varying float vMinimapMask;
  varying float vHeight;
  varying vec3 vNormalView;
  varying float vViewDepth;
  varying float vHorizon;

  // Zone / region artwork inlays, mirroring the flat globe shader so zone maps show in 3D.
  vec3 inlayArt(vec3 base, sampler2D map, vec4 rect, vec2 uv, float blend, float mask) {
    if (blend <= 0.0) return base;
    vec2 point = (uv - rect.xy) / max(rect.zw, vec2(0.0001));
    vec2 border = min(point, 1.0 - point);
    if (min(border.x, border.y) < 0.0) return base;
    vec4 artwork = texture2D(map, point);
    float edge = mix(smoothstep(0.01, 0.15, min(border.x, border.y)), 1.0, mask);
    return mix(base, artwork.rgb, blend * edge * artwork.a);
  }

  vec3 wrappedInlay(vec3 base, sampler2D map, vec4 rect, vec2 uv, float mixAmount) {
    if (mixAmount <= 0.0) return base;
    float localX = uv.x + floor(rect.x + rect.z * 0.5 - uv.x + 0.5);
    vec2 point = (vec2(localX, uv.y) - rect.xy) / max(rect.zw, vec2(0.0001));
    vec2 border = min(point, 1.0 - point);
    if (min(border.x, border.y) < 0.0) return base;
    vec4 detail = texture2D(map, point);
    return base * (1.0 - detail.a * mixAmount) + detail.rgb * mixAmount;
  }

  float readHeight(vec2 uv) {
    vec2 rg = texture2D(uDemMap, clamp(uv, 0.0, 1.0)).rg;
    return clamp(rg.r + rg.g / 255.0, 0.0, 1.0);
  }

  void main() {
    if (vViewDepth < -0.04) discard;

    vec4 baseSample = texture2D(uColorMap, vAtlasUv);
    vec3 art = baseSample.rgb;
    // Mirror sphere-surface.js: past the painted Mercator chart (~66.5 deg) blend to the atlas pole tone.
    float polarAbs = abs(vNorth);
    if (polarAbs > 0.887) {
      vec3 cap = texture2D(uColorMap, vec2(0.5, step(vNorth, 0.0))).rgb;
      art = mix(art, cap, smoothstep(0.887, 0.911, polarAbs));
    }
    art = inlayArt(art, uRegionalMap, uRegionalRect, vAtlasUv, uLayers.x, uTrimmed.x);
    art = inlayArt(art, uLocalMap, uLocalRect, vAtlasUv, uLayers.y, uTrimmed.y);
    art = inlayArt(art, uUpperMap, uUpperRect, vAtlasUv, uLayers.z, uTrimmed.z);
    art = wrappedInlay(art, uNativeMap, uNativeRect, vAtlasUv, uNativeMix);
    art = wrappedInlay(art, uCityMap, uCityRect, vAtlasUv, uCityMix);
    if (uMinimapMix > 0.0) {
      // Satellite basemap: the all-continent composite is the base layer; the full-resolution minimap of
      // the focused continent is laid over it so every continent/zone switches together.
      vec4 mini = vec4(0.0);
      float uvY = clamp(vAtlasUv.y, 0.0, 1.0);
      if (uWorldMix > 0.0) mini = texture2D(uWorldMinimapMap, vec2(vAtlasUv.x, uvY));
      float regionWeight = 0.0;
      if (uRegionMix > 0.0 && vMinimapMask > 0.001) {
        // Ocean-feathered CASC minimap squares align 1:1 to UiMapAssignment continent & zone charts.
        vec4 regional = texture2D(uMinimapMap, clamp(vMinimapUv, 0.0, 1.0));
        regionWeight = smoothstep(0.02, 0.96, regional.a) * vMinimapMask;
        mini = vec4(mix(mini.rgb, regional.rgb, regionWeight), max(mini.a, regionWeight));
      }
      float miniWeight = smoothstep(0.02, 0.96, mini.a) * uMinimapMix;

      // Replace the stylized painted parchment world/continent base with a clean deep Azeroth ocean
      // + coastal turquoise shallows hugging every real CASC shoreline (zero parchment ghosting).
      if ((uWorldMix > 0.0 || uRegionMix > 0.0) && miniWeight < 0.999) {
        float near = 0.0;
        float far = 0.0;
        if (uWorldMix > 0.0) {
          for (int i = 0; i < 8; i++) {
            float a = float(i) * 0.7853982;
            vec2 dir = vec2(cos(a), sin(a));
            near += texture2D(uWorldMinimapMap, vec2(vAtlasUv.x + dir.x * 0.007, clamp(uvY + dir.y * 0.014, 0.0, 1.0))).a;
            far += texture2D(uWorldMinimapMap, vec2(vAtlasUv.x + dir.x * 0.026, clamp(uvY + dir.y * 0.052, 0.0, 1.0))).a;
          }
        }
        float shore = clamp(near * 0.08 + far * 0.045 + mini.a * 0.35, 0.0, 1.0);
        vec3 deepWater = vec3(0.042, 0.132, 0.210);
        vec3 midWater = vec3(0.078, 0.255, 0.335);
        vec3 lightWater = vec3(0.145, 0.415, 0.468);
        vec3 water = mix(deepWater, midWater, smoothstep(0.0, 0.55, shore));
        water = mix(water, lightWater, smoothstep(0.58, 1.0, shore));
        float wave1 = sin(vAtlasUv.x * 88.0 + vAtlasUv.y * 39.0) * cos(vAtlasUv.x * 54.0 - vAtlasUv.y * 67.0);
        float wave2 = sin(vAtlasUv.x * 196.0 - vAtlasUv.y * 152.0) * 0.5;
        float swell = 1.0 + (wave1 * 0.075 + wave2 * 0.035);
        water *= swell;
        art = mix(art, water, uMinimapMix * (1.0 - miniWeight));
      }
      art = mix(art, mini.rgb, miniWeight);
    }

    float h = vDemMask > 0.001 ? readHeight(vDemUv) * vDemMask : vHeight;
    float reliefMix = smoothstep(0.0, 0.14, uTiltFactor);

    // Finite-difference surface normals from the 16-bit RG DEM (active when tilted in 3D).
    vec3 surfaceNormal = normalize(vNormalView);
    if (reliefMix > 0.001 && vDemMask > 0.001) {
      float hL = readHeight(vDemUv - vec2(uDemTexel.x, 0.0));
      float hR = readHeight(vDemUv + vec2(uDemTexel.x, 0.0));
      float hD = readHeight(vDemUv - vec2(0.0, uDemTexel.y));
      float hU = readHeight(vDemUv + vec2(0.0, uDemTexel.y));

      vec3 slope = normalize(vec3(
        (hL - hR) * uNormalStrength * vDemMask * reliefMix,
        (hU - hD) * uNormalStrength * vDemMask * reliefMix,
        1.0
      ));
      vec3 upHint = abs(surfaceNormal.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
      vec3 tangentX = normalize(cross(upHint, surfaceNormal));
      vec3 tangentY = cross(surfaceNormal, tangentX);
      surfaceNormal = normalize(tangentX * slope.x + tangentY * slope.y + surfaceNormal * slope.z);
    }

    vec3 sunDir = normalize(uSunDirection);
    float ndotl = max(0.0, dot(surfaceNormal, sunDir));
    float macroLight = max(0.0, dot(normalize(vNormalView), sunDir));

    // Flat 2D globe lighting matches sphere-surface.js cleanly when 3D relief is off.
    vec3 flatLit = art * (0.49 + 0.62 * macroLight);

    // Directional golden-hour hillshade + cool obsidian ambient fill when 3D relief is active.
    vec3 warmKey = vec3(1.08, 0.99, 0.88) * ndotl * 0.66;
    vec3 coolFill = vec3(0.45, 0.47, 0.58) * (0.62 + 0.38 * macroLight);
    float ridgeAo = mix(0.90, 1.08, smoothstep(0.02, 0.72, h));
    vec3 reliefLit = art * (coolFill + warmKey) * ridgeAo;

    // Subtle water specular sheen at sea level when tilted in 3D.
    float waterMask = (1.0 - smoothstep(0.015, 0.04, h)) * reliefMix;
    if (waterMask > 0.001) {
      vec3 viewDir = vec3(0.0, 0.0, 1.0);
      vec3 halfVec = normalize(sunDir + viewDir);
      float spec = pow(max(0.0, dot(normalize(vNormalView), halfVec)), 40.0);
      reliefLit += vec3(0.74, 0.88, 0.98) * spec * waterMask * 0.28;
    }

    vec3 lit = mix(flatLit, reliefLit, reliefMix);

    // Subtle spherical rim matching flat globe in 2D, expanding to atmospheric horizon glow in 3D.
    float limb = pow(1.0 - clamp(vViewDepth, 0.0, 1.0), mix(3.0, 2.4, reliefMix));
    float distHaze = smoothstep(0.56, 1.0, vHorizon) * uTiltFactor * 0.42;
    float atmoMix = clamp(limb * mix(0.58, 0.68, reliefMix) + distHaze, 0.0, 0.82);
    vec3 flatRim = mix(vec3(0.10, 0.23, 0.28), vec3(0.39, 0.66, 0.65), macroLight);
    vec3 skyGlow = mix(flatRim, mix(uSkyColor * 0.55, uSkyColor * 1.18, macroLight), reliefMix);
    vec3 finalColor = mix(lit, skyGlow, atmoMix);

    float edgeAlpha = smoothstep(-0.04, 0.03, vViewDepth);
    gl_FragColor = vec4(finalColor, edgeAlpha);
  }
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog?.(shader) || 'Terrain shader compilation failed';
    gl.deleteShader?.(shader);
    throw new Error(info);
  }
  return shader;
}

function buildGridGeometry(cols, rows) {
  const vertCount = (cols + 1) * (rows + 1);
  const vertices = new Float32Array(vertCount * 2);
  let vi = 0;
  for (let r = 0; r <= rows; r++) {
    const gy = (r / rows) * 2 - 1;
    for (let c = 0; c <= cols; c++) {
      const gx = (c / cols) * 2 - 1;
      vertices[vi++] = gx;
      vertices[vi++] = gy;
    }
  }
  const indices = new Uint16Array(cols * rows * 6);
  let ii = 0;
  const stride = cols + 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;
      indices[ii++] = i00;
      indices[ii++] = i10;
      indices[ii++] = i11;
      indices[ii++] = i00;
      indices[ii++] = i11;
      indices[ii++] = i01;
    }
  }
  return { vertices, indices };
}

function detectMobileGrid() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(pointer: coarse)')?.matches) return true;
  if (typeof window.innerWidth === 'number' && window.innerWidth <= 780) return true;
  return false;
}

function createFlatTexture(gl, rgbaBytes) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rgbaBytes));
  return tex;
}

/**
 * WebGL1 3D Displaced Relief & Tilted Terrain Renderer.
 * Shares the exact same WebGL1 `gl` context as `sphere-surface.js` and cleanly
 * saves/restores GL state around every draw pass.
 *
 * @param {WebGLRenderingContext} gl Existing WebGL1 context from `sphere-surface.js`
 * @param {{ onDemReady?: (regionId: string) => void, mobile?: boolean }} [options]
 */
export function createTerrain3DRenderer(gl, { onDemReady, mobile } = {}) {
  if (!gl) throw new Error('createTerrain3DRenderer requires an existing WebGL1 context');

  const useMobile = mobile ?? detectMobileGrid();
  const cols = useMobile ? 88 : 144;
  const rows = useMobile ? 88 : 144;

  const maxVertexTexUnits = typeof gl.getParameter === 'function'
    ? (gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) ?? 1)
    : 1;
  const supportsVertexDem = maxVertexTexUnits > 0;

  // Save initial bindings before creating GPU resources.
  const initProgram = gl.getParameter?.(gl.CURRENT_PROGRAM) ?? null;
  const initActiveTex = gl.getParameter?.(gl.ACTIVE_TEXTURE) ?? gl.TEXTURE0;
  const initArrayBuf = gl.getParameter?.(gl.ARRAY_BUFFER_BINDING) ?? null;
  const initElemBuf = gl.getParameter?.(gl.ELEMENT_ARRAY_BUFFER_BINDING) ?? null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, TERRAIN_VS_BASE);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, TERRAIN_FS);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog?.(program) || 'Terrain shader program failed to link';
    gl.deleteShader?.(vs);
    gl.deleteShader?.(fs);
    gl.deleteProgram?.(program);
    throw new Error(info);
  }
  gl.deleteShader?.(vs);
  gl.deleteShader?.(fs);

  const aGrid = gl.getAttribLocation(program, 'aGrid');
  const u = Object.fromEntries([
    'uDemMap', 'uColorMap', 'uUseVertexDem', 'uDemRect', 'uMinimapRect',
    'uViewport', 'uCenter', 'uRadius', 'uCapRadius',
    'uYaw', 'uPitch', 'uBearingTrig', 'uTiltTrig',
    'uPerspK', 'uElevationScale', 'uDemTexel',
    'uSunDirection', 'uNormalStrength', 'uTiltFactor', 'uSkyColor',
    'uRegionalMap', 'uLocalMap', 'uUpperMap', 'uNativeMap', 'uCityMap',
    'uRegionalRect', 'uLocalRect', 'uUpperRect', 'uNativeRect', 'uCityRect',
    'uLayers', 'uTrimmed', 'uNativeMix', 'uCityMix', 'uMinimapMap', 'uMinimapMix',
    'uWorldMinimapMap', 'uRegionMix', 'uWorldMix',
  ].map(name => [name, gl.getUniformLocation(program, name)]));

  const { vertices, indices } = buildGridGeometry(cols, rows);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  gl.activeTexture(gl.TEXTURE0 + DEM_TEX_UNIT);
  const prevInitDemTex = gl.getParameter?.(gl.TEXTURE_BINDING_2D) ?? null;
  const flatDemTex = createFlatTexture(gl, [0, 0, 0, 255]);
  const fallbackColorTex = createFlatTexture(gl, [28, 52, 68, 255]);
  gl.bindTexture(gl.TEXTURE_2D, prevInitDemTex);

  // Restore caller's GL state after initialization.
  gl.bindBuffer(gl.ARRAY_BUFFER, initArrayBuf);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, initElemBuf);
  gl.activeTexture(initActiveTex);
  if (initProgram !== null) gl.useProgram(initProgram);

  // Caches for color image uploads, procedural DEMs, and lazy R2 CASC DEMs.
  let uploadedColorImage = null;
  const demCache = new Map(); // key -> { tex, grid, width, height, rect, source }
  const inflightDem = new Map();
  const minimapCache = new Map(); // regionId -> { tex, img, width, height } | 'pending' | 'failed'
  const manifestMeta = new Map();
  const hasWorldMinimapUnit = (gl.getParameter?.(gl.MAX_TEXTURE_IMAGE_UNITS) ?? 8) > WORLD_MINIMAP_TEX_UNIT;
  let worldMinimapTex = null;
  let worldMinimapSig = '';
  let manifestPromise = null;
  let manifestData = null;
  let disposed = false;

  function uploadTexture2D(tex, image) {
    if (disposed || gl.isContextLost?.()) return;
    const prevActive = gl.getParameter?.(gl.ACTIVE_TEXTURE) ?? gl.TEXTURE0;
    gl.activeTexture(gl.TEXTURE0 + DEM_TEX_UNIT);
    const prevBound = gl.getParameter?.(gl.TEXTURE_BINDING_2D) ?? null;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.bindTexture(gl.TEXTURE_2D, prevBound);
    gl.activeTexture(prevActive);
  }

  function extractDemCpuGrid(image) {
    if (image?.demData instanceof Float32Array) {
      return { grid: image.demData, width: image.width, height: image.height };
    }
    if (image?.data && image.width && image.height) {
      return { grid: decodeRg16Grid(image.data, image.width, image.height), width: image.width, height: image.height };
    }
    if (typeof document === 'undefined' || !image) return null;
    const w = image.naturalWidth || image.width || 0;
    const h = image.naturalHeight || image.height || 0;
    if (!w || !h) return null;
    try {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      return { grid: decodeRg16Grid(data, w, h), width: w, height: h };
    } catch {
      return null;
    }
  }

  function storeDemEntry(key, image, rect = [0, 0, 1, 1], source = 'casc') {
    if (disposed || gl.isContextLost?.()) return null;
    const prev = demCache.get(key);
    const tex = prev?.tex || gl.createTexture();
    uploadTexture2D(tex, image);
    const cpu = extractDemCpuGrid(image);
    const entry = {
      tex,
      grid: cpu?.grid || null,
      width: cpu?.width || image.naturalWidth || image.width || 256,
      height: cpu?.height || image.naturalHeight || image.height || 128,
      rect,
      source,
    };
    demCache.set(key, entry);
    return entry;
  }

  function loadManifest() {
    if (manifestData) return Promise.resolve(manifestData);
    if (manifestPromise) return manifestPromise;
    if (typeof fetch !== 'function') return Promise.resolve(null);
    manifestPromise = fetch(DEM_MANIFEST_URL, { mode: 'cors' })
      .then(res => (res.ok ? res.json() : null))
      .then(json => {
        manifestData = json || null;
        if (manifestData?.regions && typeof manifestData.regions === 'object') {
          for (const [id, meta] of Object.entries(manifestData.regions)) {
            if (meta) manifestMeta.set(id, meta);
          }
        }
        return manifestData;
      })
      .catch(() => null);
    return manifestPromise;
  }

  function requestDem(regionId) {
    if (!regionId || disposed) return null;
    const cached = demCache.get(regionId);
    if (cached && cached.source === 'casc') return cached;
    if (inflightDem.has(regionId)) return cached || null;

    const task = loadManifest()
      .then(manifest => {
        if (disposed) return null;
        const meta = manifest?.regions?.[regionId] || manifest?.[regionId] || null;
        if (manifest && !meta) return null;
        if (meta) manifestMeta.set(regionId, meta);
        const file = meta?.url || meta?.file || `${encodeURIComponent(regionId)}.webp`;
        const url = /^https?:\/\//i.test(file) ? file : `${ELEVATION_CDN_BASE}/${file}`;
        const rect = Array.isArray(meta?.rect) && meta.rect.length === 4 ? meta.rect : [0, 0, 1, 1];
        if (typeof Image === 'undefined') return null;
        return new Promise(resolve => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.decoding = 'async';
          img.onload = () => {
            if (!disposed) {
              storeDemEntry(regionId, img, rect, 'casc');
              if (Array.isArray(meta?.rect) && demCache.get(regionId)) demCache.get(regionId).hasOwnRect = true;
              onDemReady?.(regionId);
            }
            resolve(demCache.get(regionId) || null);
          };
          img.onerror = () => resolve(null);
          img.src = url;
        });
      })
      .finally(() => {
        inflightDem.delete(regionId);
      });

    inflightDem.set(regionId, task);
    return cached || null;
  }

  function setColorImage(image) {
    if (!image || image === uploadedColorImage || disposed || gl.isContextLost?.()) return;
    uploadTexture2D(fallbackColorTex, image);
    uploadedColorImage = image;
  }

  function setProceduralDem(sourceImage, key = '__procedural__', rect = [0, 0, 1, 1]) {
    if (!sourceImage || disposed) return null;
    const demCanvas = buildProceduralDemCanvas(sourceImage);
    return storeDemEntry(key, demCanvas, rect, 'procedural');
  }

  function sampleElevation(regionId, uCoord, vCoord) {
    const entry = (regionId && demCache.get(regionId)) || demCache.get('__procedural__') || null;
    if (!entry?.grid) return 0;
    const [rx, ry, rw, rh] = entry.rect || [0, 0, 1, 1];
    const localU = uCoord + Math.floor(rx + rw * 0.5 - uCoord + 0.5);
    const du = (localU - rx) / (rw || 1);
    const dv = (vCoord - ry) / (rh || 1);
    if (du < 0 || du > 1 || dv < 0 || dv > 1) return 0;
    return bilinearSample(entry.grid, entry.width, entry.height, du, dv);
  }

  function ensureMinimap(regionId) {
    if (!regionId || disposed) return null;
    const cached = minimapCache.get(regionId);
    if (cached && typeof cached === 'object') return cached;
    if (cached) return null;
    const meta = manifestMeta.get(regionId) || manifestData?.regions?.[regionId] || null;
    if (!meta) {
      if (!manifestData) {
        loadManifest().then(() => {
          if (!disposed) onDemReady?.(regionId);
        });
      }
      return null;
    }
    const mini = meta?.minimap;
    if (!mini || typeof Image === 'undefined') return null;
    const maxSize = gl.getParameter?.(gl.MAX_TEXTURE_SIZE) ?? 4096;
    if (Math.max(mini.width, mini.height) > maxSize) {
      minimapCache.set(regionId, 'failed');
      return null;
    }
    minimapCache.set(regionId, 'pending');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (disposed || gl.isContextLost?.()) return;
      const tex = gl.createTexture();
      const prevActive = gl.getParameter?.(gl.ACTIVE_TEXTURE) ?? gl.TEXTURE0;
      gl.activeTexture(gl.TEXTURE0 + MINIMAP_TEX_UNIT);
      const prevBound = gl.getParameter?.(gl.TEXTURE_BINDING_2D) ?? null;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.bindTexture(gl.TEXTURE_2D, prevBound);
      gl.activeTexture(prevActive);
      minimapCache.set(regionId, { tex, img, width: img.naturalWidth, height: img.naturalHeight });
      worldMinimapSig = '';
      onDemReady?.(regionId);
    };
    img.onerror = () => minimapCache.set(regionId, 'failed');
    img.src = /^https?:\/\//i.test(mini.url || '') ? mini.url : `${ELEVATION_CDN_BASE}/${String(mini.file || '').replace(/^elevation\//, '')}`;
    return null;
  }

  function ensureWorldMinimap(worldMinimapRegions) {
    if (!Array.isArray(worldMinimapRegions) || !worldMinimapRegions.length || disposed || typeof document === 'undefined') {
      return null;
    }
    if (!manifestData) {
      loadManifest().then(() => {
        if (!disposed) onDemReady?.('__world__');
      });
      return null;
    }
    const ready = [];
    for (const item of worldMinimapRegions) {
      if (!item?.regionId || !Array.isArray(item.rect)) continue;
      const entry = ensureMinimap(item.regionId);
      if (entry?.img) ready.push({ regionId: item.regionId, rect: item.rect, img: entry.img });
    }
    if (!ready.length) return null;
    const sig = ready.map(r => `${r.regionId}:${r.rect.map(n => n.toFixed(4)).join(',')}`).join('|');
    if (worldMinimapTex && sig === worldMinimapSig) return worldMinimapTex;

    const cw = 2048;
    const ch = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, cw, ch);
    for (const item of ready) {
      const cal = calibrateCascRegionRect(item.regionId, item.rect);
      if (!cal) continue;
      // Clip to the continent's atlas rect so distant WDT instance/dev tiles never spill onto neighbors.
      ctx.save();
      ctx.beginPath();
      ctx.rect(
        Math.max(0, (item.rect[0] - 0.008) * cw),
        Math.max(0, (item.rect[1] - 0.008) * ch),
        (item.rect[2] + 0.016) * cw,
        (item.rect[3] + 0.016) * ch,
      );
      ctx.clip();
      ctx.drawImage(item.img, cal[0] * cw, cal[1] * ch, cal[2] * cw, cal[3] * ch);
      ctx.restore();
    }
    if (!worldMinimapTex) worldMinimapTex = gl.createTexture();
    const prevActive = gl.getParameter?.(gl.ACTIVE_TEXTURE) ?? gl.TEXTURE0;
    gl.activeTexture(gl.TEXTURE0 + MINIMAP_TEX_UNIT);
    const prevBound = gl.getParameter?.(gl.TEXTURE_BINDING_2D) ?? null;
    gl.bindTexture(gl.TEXTURE_2D, worldMinimapTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.bindTexture(gl.TEXTURE_2D, prevBound);
    gl.activeTexture(prevActive);
    worldMinimapSig = sig;
    return worldMinimapTex;
  }

  function draw(options = {}) {
    if (disposed || gl.isContextLost?.()) return false;
    const {
      width = 1,
      height = 1,
      center = [width * 0.5, height * 0.5],
      radius = Math.min(width, height) * 0.45,
      view = { yaw: 0, pitch: 0, scale: 1 },
      tilt = 0,
      bearing = 0,
      elevationScale,
      regionId = null,
      regionRect = null,
      worldMinimapRegions = null,
      colorTexture = null,
      colorImage = null,
      demTexture = null,
      demRect = null,
      sun = DEFAULT_SUN,
      skyColor = [0.27, 0.45, 0.62],
      clearColor = false,
      pixelRatio,
      overlays = null,
      basemap = 'artwork',
    } = options;

    if (colorImage) {
      setColorImage(colorImage);
      if (!demTexture && (!regionId || !demCache.has(regionId)) && !demCache.has('__procedural__')) {
        setProceduralDem(colorImage, '__procedural__');
      }
    }

    let activeDem = null;
    if (regionId) {
      activeDem = requestDem(regionId);
    }
    if (!activeDem) activeDem = demCache.get('__procedural__') || null;

    const safeTilt = clamp(Number(tilt) || 0, 0, MAX_TILT_RAD);
    const safeBearing = Number(bearing) || 0;
    const dpr = pixelRatio ?? (typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1);
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(height * dpr));

    // Save GL state cleanly so sphere-surface.js and world-landmark-gl.js coexist without conflict.
    const prevProgram = gl.getParameter?.(gl.CURRENT_PROGRAM) ?? null;
    const prevActiveTex = gl.getParameter?.(gl.ACTIVE_TEXTURE) ?? gl.TEXTURE0;
    const prevArrayBuf = gl.getParameter?.(gl.ARRAY_BUFFER_BINDING) ?? null;
    const prevElemBuf = gl.getParameter?.(gl.ELEMENT_ARRAY_BUFFER_BINDING) ?? null;
    const prevViewport = gl.getParameter?.(gl.VIEWPORT) ?? null;
    const prevDepthTest = gl.isEnabled?.(gl.DEPTH_TEST) ?? false;
    const prevCullFace = gl.isEnabled?.(gl.CULL_FACE) ?? false;
    const prevBlend = gl.isEnabled?.(gl.BLEND) ?? false;
    const prevDepthMask = gl.getParameter?.(gl.DEPTH_WRITEMASK) ?? true;

    gl.activeTexture(gl.TEXTURE0 + COLOR_TEX_UNIT);
    const prevColorTex = gl.getParameter?.(gl.TEXTURE_BINDING_2D) ?? null;
    gl.activeTexture(gl.TEXTURE0 + DEM_TEX_UNIT);
    const prevDemTex = gl.getParameter?.(gl.TEXTURE_BINDING_2D) ?? null;
    gl.activeTexture(gl.TEXTURE0 + MINIMAP_TEX_UNIT);
    const prevMiniTex = gl.getParameter?.(gl.TEXTURE_BINDING_2D) ?? null;
    let prevWorldMiniTex = null;
    if (hasWorldMinimapUnit) {
      gl.activeTexture(gl.TEXTURE0 + WORLD_MINIMAP_TEX_UNIT);
      prevWorldMiniTex = gl.getParameter?.(gl.TEXTURE_BINDING_2D) ?? null;
    }

    gl.viewport(0, 0, pixelWidth, pixelHeight);
    if (clearColor) {
      gl.clearColor?.(0, 0, 0, 0);
      gl.clear?.(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    } else {
      gl.clear?.(gl.DEPTH_BUFFER_BIT);
    }

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc?.(gl.LESS);
    gl.depthMask?.(true);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate?.(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(program);

    // Bind color texture (either caller's existing atlas WebGLTexture or our cached upload).
    gl.activeTexture(gl.TEXTURE0 + COLOR_TEX_UNIT);
    if (colorTexture) {
      gl.bindTexture(gl.TEXTURE_2D, colorTexture);
    } else if (colorImage || !prevColorTex) {
      gl.bindTexture(gl.TEXTURE_2D, fallbackColorTex);
    } else {
      // Reuse whatever atlas texture sphere-surface.js already bound on TEXTURE0.
      gl.bindTexture(gl.TEXTURE_2D, prevColorTex);
    }
    gl.uniform1i(u.uColorMap, COLOR_TEX_UNIT);

    // Bind DEM texture on unit 7.
    const chosenDemTex = demTexture || activeDem?.tex || flatDemTex;
    gl.activeTexture(gl.TEXTURE0 + DEM_TEX_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, chosenDemTex);
    gl.uniform1i(u.uDemMap, DEM_TEX_UNIT);

    // Real CASC elevation & minimaps share exact Blizzard UiMapAssignment calibration inside regionRect.
    const calibratedRegionRect = regionId && regionRect ? calibrateCascRegionRect(regionId, regionRect) : regionRect;
    const rect = demRect || (activeDem?.source === 'casc' && calibratedRegionRect && !activeDem.hasOwnRect ? calibratedRegionRect : activeDem?.rect) || [0, 0, 1, 1];
    const demW = activeDem?.width || 256;
    const demH = activeDem?.height || 128;
    const elevScale = elevationScale !== undefined
      ? (Number(elevationScale) || 0)
      : computeElevationScale(view.scale, safeTilt);

    const sinT = Math.sin(safeTilt);
    const cosT = Math.cos(safeTilt);
    const capRadius = clamp(
      (Math.max(width, height) * (0.80 + 0.58 * sinT)) / Math.max(radius, 1),
      0.015,
      0.996,
    );
    const perspK = radius * perspectiveInvDistance(height, safeTilt);
    const normalStrength = 2.4 + 2.6 * smoothstep(0.1, MAX_TILT_RAD, safeTilt);

    gl.uniform1f(u.uUseVertexDem, supportsVertexDem ? 1.0 : 0.0);
    gl.uniform4f(u.uDemRect, rect[0], rect[1], rect[2], rect[3]);
    gl.uniform2f(u.uViewport, width, height);
    gl.uniform2f(u.uCenter, center[0], center[1]);
    gl.uniform1f(u.uRadius, radius);
    gl.uniform1f(u.uCapRadius, capRadius);
    gl.uniform1f(u.uYaw, view.yaw || 0);
    gl.uniform2f(u.uPitch, Math.cos(view.pitch || 0), Math.sin(view.pitch || 0));
    gl.uniform2f(u.uBearingTrig, Math.cos(safeBearing), Math.sin(safeBearing));
    gl.uniform2f(u.uTiltTrig, cosT, sinT);
    gl.uniform1f(u.uPerspK, perspK);
    gl.uniform1f(u.uElevationScale, elevScale);
    gl.uniform2f(u.uDemTexel, 1 / demW, 1 / demH);
    gl.uniform3fv(u.uSunDirection, sun || DEFAULT_SUN);
    gl.uniform1f(u.uNormalStrength, normalStrength);
    gl.uniform1f(u.uTiltFactor, safeTilt / MAX_TILT_RAD);
    gl.uniform3fv(u.uSkyColor, skyColor);

    // Overlay samplers reuse the caller's texture units 1-5 (regional, local, upper, native, city),
    // which sphere-surface.js has already populated; no rebinding is needed here.
    const ov = overlays || {};
    const rects = ov.rects || [];
    gl.uniform1i(u.uRegionalMap, 1);
    gl.uniform1i(u.uLocalMap, 2);
    gl.uniform1i(u.uUpperMap, 3);
    gl.uniform1i(u.uNativeMap, 4);
    gl.uniform1i(u.uCityMap, 5);
    gl.uniform4f(u.uRegionalRect, ...(rects[0] || [0, 0, 1, 1]));
    gl.uniform4f(u.uLocalRect, ...(rects[1] || [0, 0, 1, 1]));
    gl.uniform4f(u.uUpperRect, ...(rects[2] || [0, 0, 1, 1]));
    gl.uniform4f(u.uNativeRect, ...(ov.nativeRect || [0, 0, 1, 1]));
    gl.uniform4f(u.uCityRect, ...(ov.cityRect || [0, 0, 1, 1]));
    gl.uniform3f(u.uLayers, ...(ov.layers || [0, 0, 0]));
    gl.uniform3f(u.uTrimmed, ...(ov.trimmed || [0, 0, 0]));
    gl.uniform1f(u.uNativeMix, ov.nativeMix || 0);
    gl.uniform1f(u.uCityMix, ov.cityMix || 0);

    // Minimap basemap works independently of 3D tilt/DEM — both on individual continents/zones
    // (full-res per-continent WebP) and on Azeroth World view (composite across all continents).
    let minimapMix = 0;
    let regionMix = 0;
    let worldMix = 0;
    let miniRect = calibratedRegionRect || rect;
    if (basemap === 'minimap') {
      const worldTex = (Array.isArray(worldMinimapRegions) && worldMinimapRegions.length)
        ? ensureWorldMinimap(worldMinimapRegions)
        : null;
      if (hasWorldMinimapUnit) {
        // Composite of every continent is always the base layer, whichever continent has focus.
        if (worldTex) {
          gl.activeTexture(gl.TEXTURE0 + WORLD_MINIMAP_TEX_UNIT);
          gl.bindTexture(gl.TEXTURE_2D, worldTex);
          worldMix = 1;
          minimapMix = 1;
        }
        if (regionId) {
          const mini = ensureMinimap(regionId);
          if (mini?.tex) {
            gl.activeTexture(gl.TEXTURE0 + MINIMAP_TEX_UNIT);
            gl.bindTexture(gl.TEXTURE_2D, mini.tex);
            regionMix = 1;
            minimapMix = 1;
          }
        }
      } else if (regionId) {
        const mini = ensureMinimap(regionId);
        if (mini?.tex) {
          gl.activeTexture(gl.TEXTURE0 + MINIMAP_TEX_UNIT);
          gl.bindTexture(gl.TEXTURE_2D, mini.tex);
          regionMix = 1;
          minimapMix = 1;
        }
      } else if (worldTex) {
        gl.activeTexture(gl.TEXTURE0 + MINIMAP_TEX_UNIT);
        gl.bindTexture(gl.TEXTURE_2D, worldTex);
        miniRect = [0, 0, 1, 1];
        regionMix = 1;
        minimapMix = 1;
      }
    }
    gl.uniform4f(u.uMinimapRect, miniRect[0], miniRect[1], miniRect[2], miniRect[3]);
    gl.uniform1i(u.uMinimapMap, MINIMAP_TEX_UNIT);
    gl.uniform1f(u.uMinimapMix, minimapMix);
    gl.uniform1f(u.uRegionMix, regionMix);
    gl.uniform1f(u.uWorldMix, worldMix);
    gl.uniform1i(u.uWorldMinimapMap, hasWorldMinimapUnit ? WORLD_MINIMAP_TEX_UNIT : MINIMAP_TEX_UNIT);

    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.enableVertexAttribArray(aGrid);
    gl.vertexAttribPointer(aGrid, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

    // Restore GL state cleanly.
    gl.disableVertexAttribArray(aGrid);
    if (hasWorldMinimapUnit) {
      gl.activeTexture(gl.TEXTURE0 + WORLD_MINIMAP_TEX_UNIT);
      gl.bindTexture(gl.TEXTURE_2D, prevWorldMiniTex);
    }
    gl.activeTexture(gl.TEXTURE0 + MINIMAP_TEX_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, prevMiniTex);
    gl.activeTexture(gl.TEXTURE0 + DEM_TEX_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, prevDemTex);
    gl.activeTexture(gl.TEXTURE0 + COLOR_TEX_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, prevColorTex);
    gl.activeTexture(prevActiveTex);

    gl.bindBuffer(gl.ARRAY_BUFFER, prevArrayBuf);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, prevElemBuf);
    if (prevViewport && prevViewport.length === 4) {
      gl.viewport(prevViewport[0], prevViewport[1], prevViewport[2], prevViewport[3]);
    }
    gl.depthMask?.(prevDepthMask);
    if (prevDepthTest) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST);
    if (prevCullFace) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE);
    if (prevBlend) gl.enable(gl.BLEND); else gl.disable(gl.BLEND);
    gl.useProgram(prevProgram);

    return true;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try {
      if (!gl.isContextLost?.()) {
        gl.deleteBuffer?.(vbo);
        gl.deleteBuffer?.(ibo);
        gl.deleteProgram?.(program);
        gl.deleteTexture?.(flatDemTex);
        gl.deleteTexture?.(fallbackColorTex);
        for (const entry of demCache.values()) {
          if (entry?.tex) gl.deleteTexture?.(entry.tex);
        }
      }
    } catch {
      /* ignore cleanup errors on lost context */
    }
    for (const entry of minimapCache.values()) {
      if (entry?.tex) { try { gl.deleteTexture?.(entry.tex); } catch { /* ignore */ } }
    }
    if (worldMinimapTex) {
      try { gl.deleteTexture?.(worldMinimapTex); } catch { /* ignore */ }
      worldMinimapTex = null;
    }
    minimapCache.clear();
    demCache.clear();
    inflightDem.clear();
    uploadedColorImage = null;
  }

  return {
    draw,
    render: draw,
    setColorImage,
    setProceduralDem,
    loadManifest,
    requestDem,
    sampleElevation,
    hasMinimap: regionId => Boolean(regionId && manifestMeta.get(regionId)?.minimap),
    hasDem: regionId => Boolean(regionId && demCache.has(regionId)),
    gridSize: { cols, rows },
    dispose,
  };
}
