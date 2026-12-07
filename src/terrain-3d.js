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
  krokuun: [0.1542, -0.2204, 0.7179, 1.2918],
  'eredath-macaree': [-0.2212, -0.6337, 1.1458, 1.7181],
  'antoran-wastes': [-0.1336, -0.3189, 1.0980, 1.6471],
  mardum: [-0.4908, -0.4650, 1.5670, 2.1369],
  deepholm: [-0.0290, -0.2757, 1.0458, 1.5686],
  nazjatar: [0.1246, -0.7077, 0.8754, 2.0630],
  'darkmoon-island': [-0.6805, -0.9597, 2.0090, 3.0118],
  'the-wandering-isle': [-0.5320, -0.7951, 1.9969, 2.6979],
  bastion: [-0.0531, -0.0740, 1.0397, 1.1996],
  maldraxxus: [-0.0698, -0.1230, 1.1852, 1.2698],
  ardenweald: [-0.0674, -0.0193, 1.1205, 1.2324],
  revendreth: [-0.0326, -0.0916, 1.1374, 1.2793],
  'the-maw': [-0.0966, -0.0483, 1.2884, 1.3525],
  'zereth-mortis': [-0.0451, -0.9526, 1.6196, 2.7527],
};

export const MINIMAP_ARTIFACT_CUTOUTS = {
  // Strip untextured flat-grey Blizzard WDT dev/placeholder rectangles outside Zandalar's coastline
  // (left edge west of Vol'dun and upper-right edge east of Kul Tiras).
  zandalar: [
    [0.0, 0.54, 0.08, 0.25],
    [0.84, 0.18, 0.16, 0.15],
  ],
  // Strip Blizzard's exterior untextured void strips and disconnected dev terrain outside Deepholm's cavern rim.
  deepholm: [
    [0.0, 0.0, 0.16, 1.0],
    [0.84, 0.0, 0.16, 1.0],
    [0.0, 0.0, 1.0, 0.19],
    [0.0, 0.80, 1.0, 0.20],
  ],
};

/**
 * Strips known flat-grey CASC WDT placeholder/dev tile artifacts from a region's minimap image
 * before GPU upload or world-composite drawing, returning a clean canvas (or the original image
 * untouched when no cutouts apply).
 */
export function sanitizeMinimapImage(regionId, img) {
  const cutouts = MINIMAP_ARTIFACT_CUTOUTS[regionId];
  if (!cutouts?.length || !img || typeof document === 'undefined') return img;
  const w = img.naturalWidth || img.width || 0;
  const h = img.naturalHeight || img.height || 0;
  if (!w || !h) return img;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return img;
  ctx.drawImage(img, 0, 0, w, h);
  for (const [u, v, du, dv] of cutouts) {
    ctx.clearRect(
      Math.floor(u * w),
      Math.floor(v * h),
      Math.ceil(du * w),
      Math.ceil(dv * h),
    );
  }
  return canvas;
}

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
      const clean = sanitizeMinimapImage(regionId, img);
      sharedMinimapImages.set(regionId, clean);
      onReady?.(regionId, clean);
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

/**
 * Ranks world continent/region candidates by distance from the current camera center `(view.yaw, view.pitch)`,
 * placing containing regions first (smallest calibrated area first so sub-continents like Quel'Thalas win
 * over Eastern Kingdoms), followed by nearest non-containing regions.
 */
export function rankCameraRegions(view, candidates, hasAsset = id => Boolean(CASC_REGION_ART_SUBRECTS[id])) {
  if (!Array.isArray(candidates) || !candidates.length) return [];
  const yaw = Number(view?.yaw) || 0;
  const pitch = Number(view?.pitch) || 0;
  const camU = (((yaw / (Math.PI * 2) + 0.5) % 1) + 1) % 1;
  const north = Math.max(-0.9999999, Math.min(0.9999999, Math.sin(pitch)));
  const camV = 0.5 - Math.atanh(north) / Math.PI;

  const ranked = [];
  for (const item of candidates) {
    if (!item?.regionId || !Array.isArray(item.rect) || item.rect.length !== 4) continue;
    if (hasAsset && !hasAsset(item.regionId)) continue;
    const cal = calibrateCascRegionRect(item.regionId, item.rect);
    if (!Array.isArray(cal) || cal.length !== 4) continue;
    // Clamp CASC bounds to the continent's painted atlas rect (+0.008 margin, matching
    // ensureWorldMinimap) so regions with wide WDT padding (e.g. Zandalar) never hijack focus.
    const [ax, ay, aw, ah] = item.rect;
    const minX = Math.max(cal[0], ax - 0.008);
    const minY = Math.max(cal[1], ay - 0.008);
    const maxX = Math.min(cal[0] + cal[2], ax + aw + 0.008);
    const maxY = Math.min(cal[1] + cal[3], ay + ah + 0.008);
    const rx = maxX > minX ? minX : cal[0];
    const ry = maxY > minY ? minY : cal[1];
    const rw = maxX > minX ? maxX - minX : cal[2];
    const rh = maxY > minY ? maxY - minY : cal[3];
    if (!(rw > 0 && rh > 0)) continue;
    const localU = camU + Math.floor(rx + rw * 0.5 - camU + 0.5);
    const dx = Math.max(0, Math.abs(localU - (rx + rw * 0.5)) - rw * 0.5);
    const dy = Math.max(0, Math.abs(camV - (ry + rh * 0.5)) - rh * 0.5);
    const dist = Math.hypot(dx, dy);
    const area = rw * rh;
    ranked.push({ regionId: item.regionId, rect: item.rect, dist, area });
  }

  ranked.sort((a, b) => {
    const aIn = a.dist === 0 ? 0 : 1;
    const bIn = b.dist === 0 ? 0 : 1;
    if (aIn !== bIn) return aIn - bIn;
    if (a.dist !== b.dist) return a.dist - b.dist;
    return a.area - b.area;
  });
  return ranked;
}

const TAU = Math.PI * 2;
const LONGITUDE_SCALE = TAU / textureBounds[2];
const LATITUDE_SCALE = Math.PI / textureBounds[3];
const ORIGIN_X = textureBounds[0] + textureBounds[2] * 0.5;
const ORIGIN_Y = textureBounds[1] + textureBounds[3] * 0.5;

const PERSPECTIVE_FOCAL_FACTOR = 2.5;
const DEFAULT_ELEVATION_SCALE = 0.012;
const DEFAULT_SUN = [-0.48, 0.62, 0.76];
const COLOR_TEX_UNIT = 0;
const DEM_TEX_UNIT = 7;
const MINIMAP_TEX_UNIT = 6;
const WORLD_MINIMAP_TEX_UNIT = 8; // all-continent composite; used only when the GPU exposes >= 9 texture units
const MINIMAP2_TEX_UNIT = 9; // secondary high-res continent slot; used only when the GPU exposes >= 10 texture units

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Google-Earth-style orbital-to-surface tilt curve: keeps the whole planet centered and spherical
 * when pulled all the way out to space (scale <= 1.25), while ramping smoothly to full horizon
 * oblique tilt as you approach continental and zone zoom (scale >= 1.9).
 */
export function effectiveTiltForScale(tilt = 0, scale = 1) {
  const safeTilt = clamp(Number(tilt) || 0, 0, MAX_TILT_RAD);
  if (safeTilt === 0) return 0;
  const s = Math.max(0.5, Number(scale) || 1);
  const zoomFactor = 0.14 + 0.86 * smoothstep(1.15, 1.9, s);
  return safeTilt * zoomFactor;
}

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
 * Zoom-adaptive relief exaggeration: realistic grounded mountain relief without warping the globe.
 */
export function computeElevationScale(scale = 1, tilt = DEFAULT_3D_TILT_RAD) {
  const safeTilt = clamp(Math.abs(Number(tilt) || 0), 0, MAX_TILT_RAD);
  if (safeTilt === 0) return 0;
  const tiltRamp = smoothstep(0, 0.35, safeTilt);
  const s = Math.max(0.6, Number(scale) || 1);
  return (0.011 / Math.pow(s, 0.55)) * tiltRamp;
}

/**
 * Computes the geodesic spherical-cap half-angle needed so the 3D terrain mesh covers every
 * visible pixel of the viewport—even when `center` is offset from the screen midpoint (such as
 * during monument inspection or world-handoff framing) or tilted toward the horizon.
 */
export function computeTerrainCapAngle(width, height, center, radius, tilt = 0) {
  const safeTilt = clamp(Number(tilt) || 0, 0, MAX_TILT_RAD);
  const sinT = Math.sin(safeTilt);
  const cx = Number.isFinite(center?.[0]) ? center[0] : width * 0.5;
  const cy = Number.isFinite(center?.[1]) ? center[1] : height * 0.5;
  const maxDx = Math.max(Math.abs(cx), Math.abs(width - cx));
  const maxDy = Math.max(Math.abs(cy), Math.abs(height - cy));
  const reach = Math.hypot(maxDx, maxDy);
  const baseSpan = Math.max(Math.max(width, height) * 0.85, reach * 1.12);
  const rawSpan = (baseSpan * (1 + 0.65 * sinT)) / Math.max(radius, 1);
  return rawSpan >= 0.92
    ? Math.PI * 0.92
    : clamp(Math.asin(clamp(rawSpan, 0.015, 0.996)) + safeTilt * 0.85, 0.02, Math.PI * 0.92);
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
  uniform vec2 uViewport;
  uniform vec2 uCenter;
  uniform float uRadius;
  uniform float uCapAngle;
  uniform float uYaw;
  uniform vec2 uPitch;
  uniform vec2 uBearingTrig;
  uniform vec2 uTiltTrig;
  uniform float uPerspK;
  uniform float uElevationScale;
  uniform vec4 uWhirlpool;
  uniform vec4 uMaelstrom;
  uniform float uFlightMode;
  uniform mat4 uFlightViewProj;
  uniform vec2 uFlightPlanet;
  uniform vec3 uFlightCameraPos;

  varying vec3 vSourceSphere;
  varying vec3 vWorldPoint;
  varying float vHeight;
  varying vec3 vNormalView;
  varying float vViewDepth;
  varying float vHorizon;
  varying vec3 vViewDir;

  float sampleDemHeight(vec2 uv) {
    vec2 rg = texture2D(uDemMap, clamp(uv, 0.0, 1.0)).rg;
    return clamp(rg.r + rg.g / 255.0, 0.0, 1.0);
  }

  void main() {
    // Map unit square [-1, 1]^2 smoothly onto a geodesic spherical cap around (view.yaw, view.pitch)
    // covering past the equator when zoomed out so tilted orbital globes never clip their horizon.
    vec2 disc = vec2(
      aGrid.x * sqrt(max(0.0, 1.0 - 0.5 * aGrid.y * aGrid.y)),
      aGrid.y * sqrt(max(0.0, 1.0 - 0.5 * aGrid.x * aGrid.x))
    );
    float dLen = length(disc);
    float radialT = uFlightMode > 0.5 ? mix(dLen, dLen * dLen, 0.55) : dLen;
    float theta = radialT * uCapAngle;
    vec2 dir2 = dLen > 1e-5 ? (disc / dLen) : vec2(0.0);
    vec2 bPlane = dir2 * sin(theta);
    float pz0 = cos(theta);

    // Rotate from bearing-aligned cap space back to camera sphere space (inverse bearing).
    float cb = uBearingTrig.x;
    float sb = uBearingTrig.y;
    float lx0 = bPlane.x * cb + bPlane.y * sb;
    float ly0 = -bPlane.x * sb + bPlane.y * cb;

    // Exact sphere coordinates matching sphere-surface.js (UV computed per-pixel in FS to avoid seam).
    float sourceY = ly0 * uPitch.x + pz0 * uPitch.y;
    float sourceZ = pz0 * uPitch.x - ly0 * uPitch.y;
    vSourceSphere = vec3(lx0, sourceY, sourceZ);

    float cy = cos(uYaw);
    float syYaw = sin(uYaw);
    vWorldPoint = vec3(lx0 * cy + sourceZ * syYaw, sourceY, sourceZ * cy - lx0 * syYaw);

    float north = clamp(sourceY, -0.9999999, 0.9999999);
    float chartY = 0.5 - 0.5 * log((1.0 + north) / (1.0 - north)) / 3.14159265;
    vec2 atlasUv = vec2(
      fract(atan(lx0, sourceZ) / 6.2831853 + uYaw / 6.2831853 + 0.5),
      chartY
    );

    // Map atlas UV into active DEM rect (handles longitude seam wrap cleanly).
    float localU = atlasUv.x + floor(uDemRect.x + uDemRect.z * 0.5 - atlasUv.x + 0.5);
    vec2 demUv = (vec2(localU, atlasUv.y) - uDemRect.xy) / max(uDemRect.zw, vec2(0.0001));
    vec2 border = min(demUv, 1.0 - demUv);
    float demMask = smoothstep(0.0, 0.03, min(border.x, border.y));

    float h = 0.0;
    if (uUseVertexDem > 0.5 && demMask > 0.001) {
      h = sampleDemHeight(demUv) * demMask;
    }
    // Concave 3D whirlpool depression for the Satellite Maelstrom when tilted in 3D.
    if (uMaelstrom.x > 0.01 && uElevationScale > 0.0001) {
      float mdx = fract(atlasUv.x - uWhirlpool.x + 0.5) - 0.5;
      float mdy = atlasUv.y - uWhirlpool.y;
      vec2 mp = vec2(mdx / max(uWhirlpool.z, 0.001), mdy / max(uWhirlpool.w, 0.001));
      float mr = length(mp);
      if (mr < 1.02) {
        float b = 1.0 - smoothstep(0.04, 1.02, mr);
        float bowl = b * sqrt(max(0.0001, b)) * step(0.0001, b);
        h -= bowl * 0.48 * uMaelstrom.x;
      }
    }
    vHeight = h;

    if (uFlightMode > 0.5) {
      // Unified true-3D Flight Simulator projection sharing Three.js camera viewProj in ship-centered space:
      // ship = (0,0,0), sub-ship sea level = (0,-H,0), planet center = (0,-(R+H),0), +X starboard, +Y up, -Z forward.
      float sHalf = sin(theta * 0.5);
      float cosMinus1 = -2.0 * sHalf * sHalf;
      float planetR = max(uFlightPlanet.x, 1.0);
      float altH = uFlightPlanet.y;
      float elevWorld = h * uElevationScale * planetR;
      vec3 shipPos = vec3(
        bPlane.x * (planetR + elevWorld),
        planetR * cosMinus1 + elevWorld * pz0 - altH,
        -bPlane.y * (planetR + elevWorld)
      );
      gl_Position = uFlightViewProj * vec4(shipPos, 1.0);

      // Keep vNormalView in bearing-aligned tangent space so nadir is (0,0,1) (zero pole-singularity under ship).
      vNormalView = normalize(vec3(bPlane.x, bPlane.y, pz0));
      vec3 nShip = normalize(vec3(bPlane.x, pz0, -bPlane.y));
      vec3 toCam = uFlightCameraPos - shipPos;
      float distToCam = max(length(toCam), 0.001);
      vec3 viewDirShip = toCam / distToCam;
      vViewDepth = dot(nShip, viewDirShip);
      vViewDir = vec3(viewDirShip.x, -viewDirShip.z, viewDirShip.y);
      float horizonDist = sqrt(max(0.01, 2.0 * planetR * max(altH, 0.25) + altH * altH));
      vHorizon = clamp(distToCam / max(horizonDist, 0.01), 0.0, 1.0);
    } else {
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
      vViewDir = vec3(0.0, 0.0, 1.0);
      vHorizon = clamp((bPlane.y / max(sin(min(uCapAngle, 1.5707963)), 0.001)) * 0.5 + 0.5, 0.0, 1.0);
    }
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
  uniform float uYaw;
  uniform vec2 uBearingTrig;
  uniform vec4 uDemRect;
  uniform vec4 uMinimapRect;
  uniform vec4 uMinimapRect2;
  uniform sampler2D uRegionalMap;
  uniform sampler2D uLocalMap;
  uniform sampler2D uUpperMap;
  uniform sampler2D uNativeMap;
  uniform sampler2D uCityMap;
  uniform sampler2D uMinimapMap;
  uniform sampler2D uMinimapMap2;
  uniform sampler2D uWorldMinimapMap;
  uniform float uMinimapMix;
  uniform float uRegionMix;
  uniform float uRegion2Mix;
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
  uniform float uCloudMode;
  uniform float uCloudTime;
  uniform vec2 uFogBand;
  uniform vec2 uOrbitalClouds;
  uniform vec4 uWhirlpool;
  uniform float uWhirlpoolPhase;
  uniform vec4 uMaelstrom;
  uniform vec4 uTeldrassilFire;
  uniform vec2 uTeldrassilGlow;

  varying vec3 vSourceSphere;
  varying vec3 vWorldPoint;
  varying float vHeight;
  varying vec3 vNormalView;
  varying float vViewDepth;
  varying float vHorizon;
  varying vec3 vViewDir;

  float hashCell(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }

  float grain(vec3 p) {
    vec3 cell = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = mix(hashCell(cell), hashCell(cell + vec3(1.0, 0.0, 0.0)), f.x);
    float b = mix(hashCell(cell + vec3(0.0, 1.0, 0.0)), hashCell(cell + vec3(1.0, 1.0, 0.0)), f.x);
    float c = mix(hashCell(cell + vec3(0.0, 0.0, 1.0)), hashCell(cell + vec3(1.0, 0.0, 1.0)), f.x);
    float d = mix(hashCell(cell + vec3(0.0, 1.0, 1.0)), hashCell(cell + vec3(1.0, 1.0, 1.0)), f.x);
    return mix(mix(a, b, f.y), mix(c, d, f.y), f.z);
  }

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

    // Reconstruct exact Mercator atlas UV per-pixel from the unit sphere so there is zero antimeridian seam.
    vec3 sp = normalize(vSourceSphere);
    float north = clamp(sp.y, -0.9999999, 0.9999999);
    float chartY = 0.5 - 0.5 * log((1.0 + north) / (1.0 - north)) / 3.14159265;
    vec2 atlasUv = vec2(
      fract(atan(sp.x, sp.z) / 6.2831853 + uYaw / 6.2831853 + 0.5),
      chartY
    );

    float localU = atlasUv.x + floor(uDemRect.x + uDemRect.z * 0.5 - atlasUv.x + 0.5);
    vec2 demUv = (vec2(localU, atlasUv.y) - uDemRect.xy) / max(uDemRect.zw, vec2(0.0001));
    vec2 demBorder = min(demUv, 1.0 - demUv);
    float demMask = smoothstep(0.0, 0.03, min(demBorder.x, demBorder.y));

    float miniLocalU = atlasUv.x + floor(uMinimapRect.x + uMinimapRect.z * 0.5 - atlasUv.x + 0.5);
    vec2 miniUv = (vec2(miniLocalU, atlasUv.y) - uMinimapRect.xy) / max(uMinimapRect.zw, vec2(0.0001));
    vec2 miniBorder = min(miniUv, 1.0 - miniUv);
    float minimapMask = smoothstep(0.0, 0.02, min(miniBorder.x, miniBorder.y));

    float localU2 = atlasUv.x + floor(uMinimapRect2.x + uMinimapRect2.z * 0.5 - atlasUv.x + 0.5);
    vec2 miniUv2 = (vec2(localU2, atlasUv.y) - uMinimapRect2.xy) / max(uMinimapRect2.zw, vec2(0.0001));
    vec2 miniBorder2 = min(miniUv2, 1.0 - miniUv2);
    float minimapMask2 = smoothstep(0.0, 0.02, min(miniBorder2.x, miniBorder2.y));

    vec2 artUv = atlasUv;
    float artworkFoam = 0.0;
    if (uMinimapMix < 0.01 && uWhirlpoolPhase >= 0.0) {
      float adx = fract(atlasUv.x - uWhirlpool.x + 0.5) - 0.5;
      vec2 aOff = vec2(adx, atlasUv.y - uWhirlpool.y) / max(uWhirlpool.zw, vec2(0.001));
      float aDist = length(aOff);
      if (aDist < 1.0 && aDist > 0.0005) {
        float aAng = atan(aOff.y, aOff.x);
        float aFall = (1.0 - smoothstep(0.68, 1.0, aDist)) * smoothstep(0.0, 0.18, aDist);
        float aTurn = aAng * 3.0 + aDist * 15.0 - uWhirlpoolPhase;
        artUv += vec2(-aOff.y, aOff.x) * uWhirlpool.zw * (sin(aTurn) * 0.07 * aFall);
        float aWave = 0.5 + 0.5 * sin(aTurn);
        artworkFoam = (aWave * aWave * aWave - 0.24) * 0.13 * aFall;
      }
    }
    vec4 baseSample = texture2D(uColorMap, artUv);
    vec3 art = baseSample.rgb + vec3(0.8, 0.92, 0.96) * artworkFoam;
    // Mirror sphere-surface.js: past the painted Mercator chart (~66.5 deg) blend to the atlas pole tone.
    float polarAbs = abs(north);
    if (polarAbs > 0.887) {
      vec3 cap = texture2D(uColorMap, vec2(0.5, step(north, 0.0))).rgb;
      art = mix(art, cap, smoothstep(0.887, 0.911, polarAbs));
    }
    art = inlayArt(art, uRegionalMap, uRegionalRect, artUv, uLayers.x, uTrimmed.x);
    art = inlayArt(art, uLocalMap, uLocalRect, artUv, uLayers.y, uTrimmed.y);
    art = inlayArt(art, uUpperMap, uUpperRect, artUv, uLayers.z, uTrimmed.z);
    art = wrappedInlay(art, uNativeMap, uNativeRect, atlasUv, uNativeMix);
    art = wrappedInlay(art, uCityMap, uCityRect, atlasUv, uCityMix);
    float satLandAlpha = 0.0;
    if (uMinimapMix > 0.0) {
      // Satellite basemap: the all-continent composite is the base layer, overlaid by the secondary
      // and primary full-resolution camera-focused continent minimaps so panning stays razor-sharp.
      vec4 mini = vec4(0.0);
      float uvY = clamp(atlasUv.y, 0.0, 1.0);
      if (uWorldMix > 0.0) mini = texture2D(uWorldMinimapMap, vec2(atlasUv.x, uvY));
      if (uRegion2Mix > 0.0 && minimapMask2 > 0.001) {
        vec4 regional2 = texture2D(uMinimapMap2, clamp(miniUv2, 0.0, 1.0));
        float region2Weight = smoothstep(0.02, 0.96, regional2.a) * minimapMask2;
        mini = vec4(mix(mini.rgb, regional2.rgb, region2Weight), max(mini.a, region2Weight));
      }
      float regionWeight = 0.0;
      if (uRegionMix > 0.0 && minimapMask > 0.001) {
        // Ocean-feathered CASC minimap squares align 1:1 to UiMapAssignment continent & zone charts.
        vec4 regional = texture2D(uMinimapMap, clamp(miniUv, 0.0, 1.0));
        regionWeight = smoothstep(0.02, 0.96, regional.a) * minimapMask;
        mini = vec4(mix(mini.rgb, regional.rgb, regionWeight), max(mini.a, regionWeight));
      }
      satLandAlpha = mini.a;
      float miniWeight = smoothstep(0.02, 0.96, mini.a) * uMinimapMix;

      // Replace the stylized painted parchment world/continent base with a clean deep Azeroth ocean
      // + coastal turquoise shallows hugging every real CASC shoreline (zero parchment ghosting).
      if ((uWorldMix > 0.0 || uRegionMix > 0.0 || uRegion2Mix > 0.0) && miniWeight < 0.999) {
        float near = 0.0;
        float far = 0.0;
        if (uWorldMix > 0.0) {
          for (int i = 0; i < 8; i++) {
            float a = float(i) * 0.7853982;
            vec2 dir = vec2(cos(a), sin(a));
            near += texture2D(uWorldMinimapMap, vec2(fract(atlasUv.x + dir.x * 0.007), clamp(uvY + dir.y * 0.014, 0.0, 1.0))).a;
            far += texture2D(uWorldMinimapMap, vec2(fract(atlasUv.x + dir.x * 0.026), clamp(uvY + dir.y * 0.052, 0.0, 1.0))).a;
          }
        }
        float shore = clamp(near * 0.08 + far * 0.045 + mini.a * 0.35, 0.0, 1.0);
        vec3 deepWater = vec3(0.042, 0.132, 0.210);
        vec3 midWater = vec3(0.078, 0.255, 0.335);
        vec3 lightWater = vec3(0.145, 0.415, 0.468);
        vec3 water = mix(deepWater, midWater, smoothstep(0.0, 0.55, shore));
        water = mix(water, lightWater, smoothstep(0.58, 1.0, shore));
        float wave1 = sin(atlasUv.x * 6.2831853 * 14.0 + atlasUv.y * 39.0) * cos(atlasUv.x * 6.2831853 * 9.0 - atlasUv.y * 67.0);
        float wave2 = sin(atlasUv.x * 6.2831853 * 31.0 - atlasUv.y * 152.0) * 0.5;
        float swell = 1.0 + (wave1 * 0.075 + wave2 * 0.035);
        water *= swell;
        art = mix(art, water, uMinimapMix * (1.0 - miniWeight));
      }
      art = mix(art, mini.rgb, miniWeight);
    }

    // ── AAA Procedural Satellite Maelstrom Vortex, Abyssal Precipice Crags & Deepholm Rift VFX ──
    vec3 fireEmit = vec3(0.0);
    vec2 maelstromSlope = vec2(0.0);
    float maelstromWallSpec = 0.0;
    if (uMinimapMix > 0.0 && uMaelstrom.x > 0.001) {
      float mdx = fract(atlasUv.x - uWhirlpool.x + 0.5) - 0.5;
      float mdy = atlasUv.y - uWhirlpool.y;
      vec2 mp = vec2(mdx / max(uWhirlpool.z, 0.001), mdy / max(uWhirlpool.w, 0.001));
      float mr = length(mp);
      if (mr < 1.36) {
        float mStrength = uMaelstrom.x * uMinimapMix;
        float mt = uMaelstrom.y;
        float mRift = uMaelstrom.z;
        float mZoom = uMaelstrom.w;
        float mSafeR = max(mr, 0.0006);
        float mAng = mr > 0.0006 ? atan(mp.y, mp.x) : 0.0;
        vec2 mRadDir = mr > 0.0006 ? (mp / mSafeR) : vec2(1.0, 0.0);

        // Reuse already-sampled minimap alpha (zero extra texture fetch & works on 8-unit GPUs).
        float mLandClear = 1.0 - smoothstep(0.08, 0.65, satLandAlpha);

        if (mStrength * mLandClear > 0.001) {
          // 1. Seamless angle-periodic logarithmic spiral coordinates (zero +/-pi polar seam).
          //    Clockwise inward spiral matches official Azeroth map art & sphere-surface.js.
          float logR = log(mr + 0.075);
          float armA = mAng + 3.25 * logR - mt * 0.66;
          float armB = mAng * 2.0 + 6.10 * logR - mt * 1.08;
          float ringR = 1.32 + mr * 1.56;

          // Domain-warped fluid eddies pulling water parcels inward down the abyssal funnel.
          vec3 spWarp = vec3(cos(armA) * ringR, sin(armA) * ringR, logR * 2.40 + mt * 0.42);
          float warp1 = grain(spWarp * 1.35) - 0.5;
          float warp2 = grain(spWarp * 2.85 + vec3(3.7, -2.1, 1.4)) - 0.5;
          float wArm = armA + warp1 * 1.08 + warp2 * 0.48;
          float wArm2 = armB + warp1 * 1.48 - warp2 * 0.62;

          vec3 fCoord1 = vec3(cos(wArm) * ringR, sin(wArm) * ringR, logR * 3.15 + mt * 0.54);
          vec3 fCoord2 = vec3(cos(wArm2) * (1.65 + mr * 2.35), sin(wArm2) * (1.65 + mr * 2.35), logR * 5.60 + mt * 0.86);
          float n1 = grain(fCoord1);
          float n2 = grain(fCoord2);
          float n3 = grain(fCoord1 * 2.55 + vec3(4.2, 1.9, -2.7));
          float n4 = grain(fCoord2 * 2.65 - vec3(2.3, 4.1, 1.8));
          float turb = n1 * 0.40 + n2 * 0.30 + n3 * 0.18 + n4 * 0.12;

          // Macro logarithmic spiral arms + fine rapids that stay organic at both orbit & Rift zoom.
          float macroArm = 0.5 + 0.5 * sin(wArm * 4.0 + n1 * 1.85);
          float subArm = 0.5 + 0.5 * sin(wArm2 * 3.0 + n2 * 2.25);
          float spiralFlow = macroArm * 0.58 + subArm * 0.42;

          // Organic ragged spiral envelope so the vortex dissolves invisibly into the Great Sea (zero circular ring).
          float mrWarp = mr + (spiralFlow - 0.5) * 0.20 + (n1 - 0.5) * 0.15;
          float outerEnv = (1.0 - smoothstep(0.76, 1.30, mrWarp)) * mStrength * mLandClear;
          float bodyEnv = (1.0 - smoothstep(0.56, 1.06, mrWarp)) * mStrength * mLandClear;

          if (outerEnv > 0.001) {
            // 2. Concave abyssal bathymetry & bearing-accurate directional sunlit funnel wall shading.
            float abyssDepth = 1.0 - smoothstep(0.08, 0.36, mr + (n1 - 0.5) * 0.04);
            float wallBand = smoothstep(0.11, 0.30, mr) * (1.0 - smoothstep(0.66, 1.10, mrWarp));
            // Derive 2D geographic sun vector from uSunDirection rotated by inverse bearing (UV +y is South).
            vec2 rawSun2D = vec2(uSunDirection.x, -uSunDirection.y);
            vec2 sunGeo = vec2(
              rawSun2D.x * uBearingTrig.x - rawSun2D.y * uBearingTrig.y,
              rawSun2D.x * uBearingTrig.y + rawSun2D.y * uBearingTrig.x
            );
            float sun2Len = length(sunGeo);
            vec2 sun2D = sun2Len > 0.001 ? (sunGeo / sun2Len) : normalize(vec2(-0.62, -0.78));
            // Inside a concave bowl, the wall opposite the sun faces into the sunlight.
            float wallSun = clamp(dot(-mRadDir, sun2D) * 0.5 + 0.5, 0.0, 1.0);
            float wallLight = mix(0.60, 1.34, wallSun * wallBand + (1.0 - wallBand) * 0.48);

            // Deep photorealistic satellite oceanography palette matched to surrounding Great Sea water.
            vec3 abyssCol = vec3(0.004, 0.012, 0.026);
            vec3 troughCol = vec3(0.014, 0.058, 0.112);
            vec3 currentCol = vec3(0.030, 0.145, 0.228);
            vec3 tealSwellCol = vec3(0.072, 0.290, 0.368);
            vec3 aeratedCol = vec3(0.140, 0.425, 0.478);

            float swellBand = smoothstep(0.32, 0.80, spiralFlow * 0.56 + turb * 0.54);
            float crestBand = smoothstep(0.58, 0.90, spiralFlow * 0.52 + n2 * 0.54) * wallBand;
            float sunlitBand = smoothstep(0.68, 0.94, spiralFlow * 0.45 + n3 * 0.58) * wallBand * (0.45 + 0.55 * wallSun);

            vec3 vortexWater = mix(troughCol, currentCol, swellBand);
            vortexWater = mix(vortexWater, tealSwellCol, crestBand * 0.82);
            vortexWater = mix(vortexWater, aeratedCol, sunlitBand * 0.58);
            vortexWater *= wallLight;
            vortexWater = mix(vortexWater, abyssCol, abyssDepth * 0.95);

            // Seamless inflow currents blending smoothly into surrounding satellite ocean (no dark outer halo).
            float inflowTint = smoothstep(0.42, 0.86, spiralFlow * 0.7 + n2 * 0.35) * (1.0 - smoothstep(0.68, 1.28, mrWarp));
            vec3 outerCurrent = mix(art, mix(art, currentCol * 1.15, 0.36), inflowTint * 0.65);
            vec3 seaMerged = mix(outerCurrent, vortexWater, bodyEnv);
            art = mix(art, seaMerged, outerEnv);

            // 3. Crisp, lacy multi-scale breaking seafoam ribbons & inner abyssal waterfall collar.
            //    Pure multiplication chains (zero pow(0, y) / pow(neg, y) WebGL1 hazards).
            float ridgeA = max(0.0, 1.0 - abs(n2 * 2.0 - 1.0));
            float ridgeB = max(0.0, 1.0 - abs(n4 * 2.0 - 1.0));
            float ridgeC = max(0.0, 1.0 - abs(n3 * 2.0 - 1.0));
            float rA2 = ridgeA * ridgeA;
            float rA3 = rA2 * ridgeA;
            float rB2 = ridgeB * ridgeB;
            float rB4 = rB2 * rB2;
            float rC2 = ridgeC * ridgeC;
            float fineStreak = rA3 * 0.48 + rB4 * 0.34 + rC2 * ridgeC * 0.18;
            // Cellular lacy breakup keeps deep sapphire/turquoise ocean clearly visible between foam filaments.
            float laceBreak = smoothstep(0.28, 0.74, n3 * 0.55 + n4 * 0.45);

            float foamBand = smoothstep(0.15, 0.27, mr) * (1.0 - smoothstep(0.56, 1.04, mrWarp));
            float armCrest = smoothstep(0.54, 0.90, spiralFlow * 0.66 + fineStreak * 0.72);
            float foamMask = armCrest * (0.24 + 0.76 * fineStreak) * (0.48 + 0.52 * laceBreak) * foamBand;

            // Violent foaming waterfall cascade collar right at the plunging chasm precipice.
            float sd = (mr - 0.255) / 0.088;
            float sprayRing = exp(-sd * sd);
            float sprayNoise = n1 * 0.38 + n3 * 0.34 + ridgeA * 0.28;
            float sprayCollar = smoothstep(0.36, 0.78, sprayNoise + sprayRing * 0.24) * sprayRing * (0.56 + 0.22 * mZoom);

            // Delicate outer current foam wisps dissolving naturally into open sea.
            float rA4 = rA2 * rA2;
            float outerWisp = rA4 * smoothstep(0.62, 0.92, spiralFlow)
                            * smoothstep(0.56, 0.78, mrWarp) * (1.0 - smoothstep(0.84, 1.24, mrWarp)) * 0.36;

            float totalFoam = clamp((foamMask * (0.76 + 0.16 * mZoom) + sprayCollar + outerWisp) * outerEnv, 0.0, 0.88);
            vec3 foamShade = mix(vec3(0.42, 0.72, 0.80), vec3(0.92, 0.98, 1.00), clamp(wallSun * 0.58 + fineStreak * 0.52, 0.0, 1.0));
            art = mix(art, foamShade, totalFoam);

            // 4. Cataclysm+ Abyssal Throat Obsidian Rim & Plunging Waterfall Curtains.
            //    Jagged dark volcanic ledges recessed strictly inside the chasm drop (mr < 0.215) so the outer
            //    churning whitecap collar stays pure photorealistic ocean & spray (zero floating blobs, zero rocks in Classic).
            float throatObsidian = 0.0;
            if (mRift > 0.01 && mr > 0.09 && mr < 0.24) {
              float tAng = mAng + 1.45 * logR;
              vec3 tCoord = vec3(cos(tAng) * (2.2 + mr * 7.5), sin(tAng) * (2.2 + mr * 7.5), mr * 16.0);
              float tN1 = grain(tCoord * 1.8);
              float tN2 = grain(tCoord * 4.2 + vec3(2.7, -1.9, 3.1));
              float tRidge = max(0.0, 1.0 - abs(tN2 * 2.0 - 1.0));
              float ledgeBand = smoothstep(0.115, 0.155, mr + (tN1 - 0.5) * 0.025)
                              * (1.0 - smoothstep(0.175, 0.215, mr + (tN1 - 0.5) * 0.032));
              throatObsidian = smoothstep(0.36, 0.68, tN1 * 0.55 + tRidge * 0.45) * ledgeBand * mRift * bodyEnv * mix(0.28, 0.82, mZoom);
              if (throatObsidian > 0.01) {
                vec3 basaltCol = mix(vec3(0.016, 0.020, 0.026), vec3(0.095, 0.105, 0.115), tRidge * (0.45 + 0.55 * wallSun));
                art = mix(art, basaltCol, throatObsidian);
              }
            }

            // 5. Era-accurate Abyssal Eye: Cataclysm Deepholm Molten Rift vs Pre-Cataclysm Arcane Abyss.
            vec3 maelstromEmit = vec3(0.0);
            if (mr < 0.44) {
              if (mRift > 0.01) {
                // Deep ragged volcanic chasm throat (broken incandescent magma fissures, NOT a flat smooth spiral).
                float riftLogR = log(mr + 0.024);
                float riftAng = mAng + 4.40 * riftLogR - mt * 0.88;
                vec3 rCoord = vec3(cos(riftAng) * (1.45 + mr * 4.4), sin(riftAng) * (1.45 + mr * 4.4), riftLogR * 3.8 + mt * 0.65);
                float rn1 = grain(rCoord);
                float rn2 = grain(rCoord * 2.55 + vec3(2.9, -1.8, 0.7));
                float rn3 = grain(rCoord * 5.20 - vec3(1.4, 3.3, -2.1));
                float rRidge1 = max(0.0, 1.0 - abs(rn1 * 2.0 - 1.0));
                float rRidge2 = max(0.0, 1.0 - abs(rn2 * 2.0 - 1.0));
                float crackA = rRidge1 * rRidge1;
                float crackB = rRidge2 * rRidge2 * rRidge2;

                // Irregular fbm-warped chasm lip so the throat reads as a shattered elemental tear.
                float raggedR = mr + (rn1 - 0.5) * 0.055 + (rn2 - 0.5) * 0.026;
                float chasmCore = 1.0 - smoothstep(0.03, 0.205, raggedR);
                float deepPit = 1.0 - smoothstep(0.0, 0.145, raggedR);
                // Dark volcanic soot & obsidian chasm recess behind the incandescent vents.
                art = mix(art, vec3(0.018, 0.008, 0.006), deepPit * 0.86 * mRift * bodyEnv);

                // Fractured glowing magma fissures + churning central vent.
                float fissureField = crackA * 0.52 + crackB * 0.34 + rn3 * 0.14;
                float moltenVeins = smoothstep(0.28, 0.80, fissureField + deepPit * 0.38 - 0.08) * chasmCore;
                float hotHeart = smoothstep(0.56, 0.90, fissureField + (1.0 - smoothstep(0.0, 0.095, raggedR)) * 0.42) * chasmCore;

                // Translucent backlit sea-mist & fiery steam drifting OVER the recessed core for true vertical depth.
                float mistAng = mAng + 2.6 * logR - mt * 0.52;
                float mistDrift = grain(vec3(cos(mistAng) * (1.3 + mr * 3.2), sin(mistAng) * (1.3 + mr * 3.2), mt * 0.48 + 2.1));
                float coreVeil = smoothstep(0.42, 0.84, mistDrift) * (1.0 - smoothstep(0.04, 0.28, mr));
                float mistOcclude = 1.0 - clamp(sprayCollar * 0.36 + coreVeil * 0.34, 0.0, 0.62);

                float pulse = 0.88 + 0.12 * sin(mt * 1.35 + rn2 * 3.2);
                float orbitTighten = mix(0.76, 1.04, mZoom);
                vec3 riftCol = vec3(0.54, 0.07, 0.008) * chasmCore * 0.68
                             + vec3(1.00, 0.34, 0.025) * moltenVeins * 0.98
                             + vec3(1.00, 0.84, 0.44) * hotHeart * 0.82;
                maelstromEmit += riftCol * pulse * mistOcclude * orbitTighten * mRift * bodyEnv;

                // Warm amber-orange backlit steam & subsurface bounce on the inner cascading waterfalls.
                float rd = (mr - 0.22) / 0.115;
                float rimBounce = exp(-rd * rd) * (0.28 + 0.72 * clamp(sprayCollar + coreVeil * 0.6, 0.0, 1.0));
                maelstromEmit += vec3(0.90, 0.28, 0.04) * rimBounce * (1.0 - throatObsidian * 0.72) * 0.46 * orbitTighten * mRift * bodyEnv;
              } else {
                // Pre-Cataclysm (Classic / TBC / Wrath): haunting deep Well-of-Eternity arcane-aqua abyss.
                float wellEnv = 1.0 - smoothstep(0.02, 0.23, mr + (n1 - 0.5) * 0.03);
                float wellPulse = 0.84 + 0.16 * sin(mt * 1.12 + n1 * 3.4);
                float wellVeins = smoothstep(0.44, 0.86, spiralFlow * 0.52 + ridgeA * 0.54) * wellEnv;
                maelstromEmit += (vec3(0.03, 0.26, 0.40) * wellEnv * 0.42 + vec3(0.22, 0.76, 0.88) * wellVeins * 0.54)
                               * wellPulse * bodyEnv;
              }
            }

            // 6. Gossamer cyclonic storm wisps & restrained slow elemental lightning arcs around outer rim.
            if (mr > 0.34 && mr < 1.28) {
              float stormAng = mAng + 1.85 * log(mr + 0.16) - mt * 0.32;
              vec3 stCoord = vec3(cos(stormAng) * (1.2 + mr * 1.3), sin(stormAng) * (1.2 + mr * 1.3), logR * 1.8 + mt * 0.20);
              float st1 = grain(stCoord * 1.48);
              float st2 = grain(stCoord * 3.15 + vec3(1.9, -3.2, 2.1));
              float stField = st1 * 0.62 + st2 * 0.38;
              float stormRing = smoothstep(0.38, 0.68, mr) * (1.0 - smoothstep(0.82, 1.26, mrWarp));
              float stormAlpha = smoothstep(0.50, 0.84, stField) * stormRing * mix(0.42, 0.16, mZoom) * outerEnv;

              art *= (1.0 - stormAlpha * 0.22);
              if (stormAlpha > 0.004) {
                float stLit = clamp((stField - grain(stCoord * 1.48 + vec3(-0.18, 0.18, 0.06))) * 2.4 + 0.52, 0.0, 1.0);
                vec3 stormCol = mix(vec3(0.20, 0.28, 0.36), vec3(0.74, 0.82, 0.88), stLit);
                art = mix(art, stormCol, stormAlpha);
              }

              // Restrained, slow-drifting elemental lightning filaments (< 0.4 Hz, WCAG-safe, zero pow() UB).
              float ad = (mr - 0.44) / 0.14;
              float arcRing = exp(-ad * ad);
              if (arcRing > 0.05) {
                float arcPhase = mAng * 3.0 + logR * 5.0 - mt * 0.82;
                float arcN = grain(vec3(cos(arcPhase) * 2.4, sin(arcPhase) * 2.4, mt * 0.38));
                float aBase = max(0.0, 1.0 - abs(arcN * 2.0 - 1.0));
                float a2 = aBase * aBase;
                float a4 = a2 * a2;
                float a8 = a4 * a4;
                float arcBolt = a8 * a4 * a2;
                float arcGate = smoothstep(0.68, 0.96, sin(mt * 1.25 + mAng * 2.0) * 0.5 + 0.5);
                maelstromEmit += vec3(0.56, 0.88, 1.00) * arcBolt * arcGate * arcRing * 0.58 * bodyEnv;
              }
            }

            // Filmic rolloff keeps molten rift & lightning luminous without neon clipping.
            fireEmit += maelstromEmit / (vec3(1.0) + maelstromEmit * 0.62);

            // 7. Bearing-aligned concave funnel wall slope for 2D & 3D hillshade & water specular sheen.
            float slopeEnv = smoothstep(0.08, 0.25, mr) * (1.0 - smoothstep(0.58, 1.00, mrWarp)) * bodyEnv;
            vec2 geoSlope = -mRadDir * slopeEnv * (1.28 + 0.44 * spiralFlow);
            // Rotate geographic (East, South) slope into bearing-aligned view tangent space.
            maelstromSlope = vec2(
              geoSlope.x * uBearingTrig.x + geoSlope.y * uBearingTrig.y,
              -geoSlope.x * uBearingTrig.y + geoSlope.y * uBearingTrig.x
            );
            maelstromWallSpec = slopeEnv * (1.0 - totalFoam * 0.76);
          }
        }
      }
    }

    // World clouds, unexplored fog shroud & Emerald Dream mist (exact parity with sphere-surface.js).
    vec3 wPoint = normalize(vWorldPoint);
    bool dream = uCloudMode > 3.5;
    float unexploredMask = 0.0;
    if (dream) {
      float turn = uCloudTime * 6.2831853;
      vec3 drift = vec3(cos(turn), sin(turn), cos(turn + 1.5));
      vec3 wind = wPoint * 6.0 + sin(wPoint.yzx * 6.0 + drift) * 0.92;
      float mist = grain(wind + drift * 0.74) * 0.60
                 + grain(wind * 2.1 + drift * 1.2) * 0.27
                 + grain(wind * 4.1) * 0.13;
      art = mix(art, vec3(0.53, 0.96, 0.71), smoothstep(0.38, 0.76, mist) * 0.48);
    } else if (uCloudMode > 0.0) {
      float unexplored = 0.0;
      if (uCloudMode > 2.5) {
        float bandDist = abs(fract(atlasUv.x - uFogBand.x + 0.5) - 0.5);
        unexplored = (1.0 - smoothstep(uFogBand.y * 0.58, max(uFogBand.y, 0.000001), bandDist)) *
          step(0.000001, uFogBand.y) * (1.0 - smoothstep(0.83, 0.98, abs(wPoint.y)));
      } else if (uCloudMode > 1.5) {
        unexplored = max(smoothstep(0.78, 0.99, abs(wPoint.y)), smoothstep(-0.18, 0.64, -wPoint.z));
      } else {
        unexplored = smoothstep(0.67, 1.06,
          length((atlasUv - vec2(0.516, 0.485)) / vec2(0.232, 0.255)));
      }
      unexploredMask = unexplored;
      if (unexplored > 0.001) {
        float angle = uCloudTime * 6.2831853;
        vec3 drift = vec3(cos(angle), sin(angle), cos(angle + 1.1)) * 0.46;
        vec3 warp = vec3(
          grain(wPoint * 4.5 + drift * 0.7) - 0.5,
          grain(wPoint * 4.5 + drift * 0.7 + vec3(3.7, 1.9, 5.1)) - 0.5,
          grain(wPoint * 4.5 + drift * 0.7 + vec3(1.3, 6.2, 2.8)) - 0.5
        ) * 0.55;
        vec3 fogPos = wPoint * 8.5 + warp + drift;
        float f1 = grain(fogPos);
        float f2 = grain(fogPos * 2.25 + drift * 1.4);
        float f3 = grain(fogPos * 4.8 + drift * 2.4);
        float folds = f1 * 0.52 + f2 * 0.30 + f3 * 0.18;
        float fLit = grain(fogPos + vec3(-0.18, 0.20, 0.12)) * 0.62
                   + grain(fogPos * 2.25 + drift * 1.4 + vec3(-0.12, 0.14, 0.08)) * 0.38;
        float relief = clamp((folds - fLit) * 2.4 + 0.55, 0.0, 1.0);
        float shroud = (0.34 + 0.66 * smoothstep(0.24, 0.74, folds)) * unexplored;
        vec3 fogColor = mix(vec3(0.69, 0.74, 0.76), vec3(0.91, 0.91, 0.87), relief);
        art = mix(art, fogColor, shroud * 0.78);
      }
    }
    float orbitalCloudTransmit = 1.0;
    if (uOrbitalClouds.x > 0.001 && !dream && uCloudMode > 1.5) {
      float wind = -uOrbitalClouds.y * 0.022;
      float cw = cos(wind);
      float sw = sin(wind);
      vec3 cp = vec3(wPoint.x * cw - wPoint.z * sw, wPoint.y, wPoint.x * sw + wPoint.z * cw);
      float latTwist = sin(cp.y * 5.2) * 0.32;
      float ct = cos(latTwist);
      float st = sin(latTwist);
      vec3 bandPt = vec3(cp.x * ct - cp.z * st, cp.y * 1.38, cp.x * st + cp.z * ct);
      vec3 cWarp = vec3(
        grain(bandPt * 2.6 + vec3(1.7, 0.4, 2.9)) - 0.5,
        grain(bandPt * 2.6 + vec3(4.3, 2.1, 0.8)) - 0.5,
        grain(bandPt * 2.6 + vec3(0.9, 5.4, 3.6)) - 0.5
      ) * 0.72;
      vec3 cPos = bandPt * 4.4 + cWarp;
      float c1 = grain(cPos);
      float c2 = grain(cPos * 2.18 + vec3(2.4, -1.7, 1.3) + cWarp * 0.55);
      float c3 = grain(cPos * 4.65 - vec3(1.5, 2.8, -0.9));
      float cField = c1 * 0.53 + c2 * 0.31 + c3 * 0.16;
      if (cField > 0.38) {
        float fogDamp = 1.0 - unexploredMask * 0.42;
        float mask = fogDamp * uOrbitalClouds.x;
        vec3 shPos = cPos + vec3(0.14, -0.15, -0.06);
        float shField = grain(shPos) * 0.62
                      + grain(shPos * 2.18 + vec3(2.4, -1.7, 1.3) + cWarp * 0.55) * 0.38;
        float shWisp = smoothstep(0.51, 0.77, shField) * mask;
        art *= (1.0 - shWisp * 0.15);
        maelstromWallSpec *= (1.0 - shWisp * 0.25);
        float wisp = smoothstep(0.50, 0.76, cField) * mask;
        if (wisp > 0.002) {
          float cLit = grain(cPos + vec3(-0.16, 0.18, 0.09)) * 0.62
                     + grain(cPos * 2.18 + vec3(2.4, -1.7, 1.3) + cWarp * 0.55 + vec3(-0.11, 0.12, 0.06)) * 0.38;
          float cRelief = clamp((cField - cLit) * 2.6 + 0.56, 0.0, 1.0);
          vec3 cloudCol = mix(vec3(0.73, 0.80, 0.85), vec3(0.96, 0.97, 0.95), cRelief);
          float cloudAlpha = wisp * 0.58;
          art = mix(art, cloudCol, cloudAlpha);
          float cloudTransmit = 1.0 - cloudAlpha;
          orbitalCloudTransmit = cloudTransmit;
          fireEmit *= cloudTransmit;
          maelstromSlope *= cloudTransmit;
          maelstromWallSpec *= cloudTransmit;
        }
      }
    }

    // Teldrassil Burning conflagration, obsidian char, westward smoke plume & embers (2D/3D + Artwork/Satellite).
    if (uTeldrassilFire.z > 0.0 && uTeldrassilGlow.x > 0.0) {
      float dx = fract(atlasUv.x - uTeldrassilFire.x + 0.5) - 0.5;
      float dy = atlasUv.y - uTeldrassilFire.y;
      vec2 lp = vec2(dx / uTeldrassilFire.z, dy / uTeldrassilFire.w);
      if (lp.x > -9.6 && lp.x < 1.9 && lp.y > -4.2 && lp.y < 2.8) {
        float inten = uTeldrassilGlow.x;
        float ft = uTeldrassilGlow.y;
        float rCrown = length(lp);

        float barkNoise = grain(vec3(lp * 3.1, 1.3)) * 0.56 + grain(vec3(lp * 7.2, 4.1)) * 0.44;
        float crownMask = 1.0 - smoothstep(0.64, 1.15, rCrown + (barkNoise - 0.5) * 0.42);
        // In Satellite mode the CASC minimap is still green, so keep obsidian char full strength even when zoomed in.
        float charZoomKeep = mix(1.0 - uNativeMix * 0.88, 1.0, uMinimapMix);
        float overviewChar = crownMask * charZoomKeep * inten;
        if (overviewChar > 0.001) {
          float luma = dot(art, vec3(0.299, 0.587, 0.114));
          vec3 charred = vec3(0.072, 0.062, 0.058) * (0.42 + 0.90 * luma);
          art = mix(art, charred, overviewChar * 0.92);
        }

        if (rCrown < 1.38) {
          vec3 fPos = vec3(lp * 4.2 + vec2(ft * 0.34, ft * 0.08), ft * 0.54);
          float f1 = grain(fPos);
          float f2 = grain(fPos * 2.18 + vec3(3.1, -1.7, 0.9));
          float f3 = grain(fPos * 4.65 - vec3(1.4, 2.8, 1.6));
          float ridge1 = 1.0 - abs(f1 * 2.0 - 1.0);
          float ridge2 = 1.0 - abs(f2 * 2.0 - 1.0);
          float flameField = f1 * 0.34 + ridge1 * 0.30 + ridge2 * 0.22 + f3 * 0.14;

          float hDarn = smoothstep(0.64, 0.04, length(lp - vec2(-0.46, 0.06)));
          float hCore = smoothstep(0.72, 0.05, length(lp - vec2(0.05, -0.05)));
          float hGlen = smoothstep(0.54, 0.04, length(lp - vec2(0.26, -0.34)));
          float hSouth = smoothstep(0.50, 0.04, length(lp - vec2(-0.08, 0.36)));
          float spots = clamp(max(max(hDarn * 0.96, hCore * 0.84), max(hGlen * 0.72, hSouth * 0.66)), 0.0, 1.0);
          float fireMask = crownMask * (0.18 + 0.88 * spots);

          float emberBed = smoothstep(0.28, 0.72, flameField + fireMask * 0.34 - 0.18) * fireMask * inten;
          float activeFlame = smoothstep(0.48, 0.82, flameField + spots * 0.28 - 0.08) * fireMask * inten;
          float hotPeak = smoothstep(0.68, 0.92, flameField + spots * 0.24) * fireMask * inten;
          float zoomFire = mix(0.84, mix(0.25, 0.72, uMinimapMix), uNativeMix);
          vec3 flameColor = vec3(0.68, 0.08, 0.01) * emberBed * 0.78
                          + vec3(0.98, 0.36, 0.03) * activeFlame * 0.86
                          + vec3(1.00, 0.80, 0.30) * hotPeak * 0.58;
          fireEmit += flameColor * zoomFire;
        }

        float along = -lp.x;
        float tPlume = clamp((along + 0.55) / 8.8, 0.0, 1.0);
        float windDrift = -0.25 * min(along, 2.3) - 0.05 * max(0.0, along - 2.3)
                          + 0.16 * smoothstep(3.4, 8.6, along);
        float meander = sin(along * 0.66 - ft * 0.20) * 0.19 * smoothstep(0.15, 2.6, along)
                      + cos(along * 1.32 - ft * 0.32) * 0.08 * smoothstep(0.45, 3.2, along);
        float spineY = windDrift + meander;
        float plumeCross = lp.y - spineY;
        float halfW = 0.58 + 2.05 * pow(tPlume, 0.80);

        float shAlong = -(lp.x - 0.22);
        float shT = clamp((shAlong + 0.55) / 8.8, 0.0, 1.0);
        float shDrift = -0.25 * min(shAlong, 2.3) - 0.05 * max(0.0, shAlong - 2.3)
                        + 0.16 * smoothstep(3.4, 8.6, shAlong);
        float shMeander = sin(shAlong * 0.66 - ft * 0.20) * 0.19 * smoothstep(0.15, 2.6, shAlong);
        float shHalfW = 0.58 + 2.05 * pow(shT, 0.80);
        float shCross = (lp.y - 0.24) - (shDrift + shMeander);
        float shEnv = smoothstep(-0.65, 0.45, shAlong) * (1.0 - smoothstep(0.32, 0.96, shT))
                    * (1.0 - smoothstep(0.18, 1.05, abs(shCross) / shHalfW));
        if (shEnv > 0.002) {
          float shNoise = grain(vec3((shAlong - ft * 0.34) * 0.95, shCross * 1.15, ft * 0.08));
          float shAlpha = smoothstep(0.24, 0.72, shNoise * 0.7 + shEnv * 0.48) * shEnv * mix(0.34, 0.14, uNativeMix) * inten;
          art *= (1.0 - shAlpha);
        }

        if (along > -0.80 && along < 8.4 && abs(plumeCross) < halfW * 1.65) {
          float tailStretch = mix(1.18, 0.64, smoothstep(0.25, 0.92, tPlume));
          vec2 advect = vec2(along - ft * 0.34, plumeCross * 1.04);
          vec3 warpA = vec3(advect * vec2(0.78, 0.92), ft * 0.065);
          vec2 eddyA = vec2(grain(warpA) - 0.5, grain(warpA + vec3(5.2, 1.3, 2.7)) - 0.5) * (0.52 + 0.68 * tPlume);
          vec3 warpB = vec3((advect + eddyA * 0.65) * 1.85, ft * 0.11 + 3.4);
          vec2 eddyB = vec2(grain(warpB) - 0.5, grain(warpB + vec3(2.9, -4.1, 1.8)) - 0.5) * (0.24 + 0.28 * tPlume);
          vec3 sPos = vec3((advect + eddyA + eddyB) * vec2(tailStretch, 1.42), ft * 0.095 + tPlume * 0.36);
          float s1 = grain(sPos);
          float s2 = grain(sPos * 2.14 + vec3(4.3, -2.1, 1.4));
          float s3 = grain(sPos * 4.38 - vec3(1.9, 3.7, 2.2));
          float s4 = grain(sPos * 8.75 + vec3(2.5, 1.1, -3.3));
          float billow = s1 * 0.45 + s2 * 0.29 + s3 * 0.17 + s4 * 0.09;

          float sLit = grain(sPos + vec3(0.20, -0.22, 0.05)) * 0.60
                     + grain((sPos + vec3(0.13, -0.15, 0.0)) * 2.14 + vec3(4.3, -2.1, 1.4)) * 0.40;
          float relief = clamp((billow - sLit) * 2.85 + 0.50, 0.0, 1.0);

          float edgeWarp = (s1 - 0.5) * 0.62 * halfW + (s2 - 0.5) * 0.24 * halfW;
          float crossDist = abs(plumeCross + edgeWarp * 0.48) / halfW;
          float crossEnv = 1.0 - smoothstep(0.20, 1.12, crossDist);
          float upwindEnv = smoothstep(-0.74, 0.28, along);
          float downwindEnv = 1.0 - smoothstep(0.30, 1.0, tPlume);
          float env = upwindEnv * downwindEnv * crossEnv;
          float smokeAlpha = smoothstep(0.24, 0.72, billow * 0.94 + env * 0.44 - 0.10) * env;
          float zoomSmoke = mix(0.92, mix(0.38, 0.52, uMinimapMix), uNativeMix) * inten;
          smokeAlpha = clamp(smokeAlpha * zoomSmoke, 0.0, 0.90);

          if (smokeAlpha > 0.002) {
            vec3 sootColor = mix(vec3(0.085, 0.075, 0.072), vec3(0.32, 0.28, 0.25), relief);
            vec3 midSmoke = mix(vec3(0.24, 0.24, 0.25), vec3(0.68, 0.64, 0.59), relief);
            vec3 farHaze = mix(vec3(0.36, 0.41, 0.46), vec3(0.63, 0.66, 0.68), relief);
            vec3 smokeCol = mix(sootColor, midSmoke, smoothstep(0.03, 0.34, tPlume));
            smokeCol = mix(smokeCol, farHaze, smoothstep(0.42, 0.92, tPlume));

            fireEmit *= (1.0 - smokeAlpha * 0.42 * smoothstep(-0.2, 0.65, along));
            art = mix(art, smokeCol, smokeAlpha);

            float underGlow = (1.0 - smoothstep(0.0, 0.24, tPlume)) * (1.0 - smoothstep(0.0, 1.05, abs(plumeCross) / max(halfW, 0.1)));
            float glowPulse = 0.76 + 0.24 * grain(vec3(lp * 2.8 + vec2(ft * 0.45, 0.0), ft * 0.65));
            float belly = 1.0 - relief * 0.55;
            fireEmit += vec3(0.96, 0.30, 0.04) * smokeAlpha * underGlow * glowPulse * belly * 0.72 * mix(1.0, 0.48, uNativeMix);
          }
        }

        if (along > -0.45 && along < 2.6 && abs(plumeCross) < halfW * 0.78) {
          vec2 eUv = vec2(along - ft * 0.68, plumeCross + sin(along * 2.4 - ft * 0.9) * 0.10) * 16.0;
          vec2 eCell = floor(eUv);
          vec2 eLocal = fract(eUv);
          float hA = hashCell(vec3(eCell, 1.7));
          float hB = hashCell(vec3(eCell, 7.3));
          float hLife = hashCell(vec3(eCell, 13.1));
          vec2 dotCenter = vec2(0.18 + 0.64 * hA, 0.18 + 0.64 * hB);
          float sparkDot = smoothstep(0.11, 0.015, length(eLocal - dotCenter));
          float twinkle = 0.5 + 0.5 * sin(ft * (3.2 + 4.5 * hLife) + hA * 6.2831);
          float sparkActive = step(0.76, hLife) * sparkDot * twinkle;
          float sparkEnv = smoothstep(-0.45, 0.18, along) * (1.0 - smoothstep(0.0, 2.6, max(0.0, along)))
                         * (1.0 - smoothstep(0.18, 0.78, abs(plumeCross) / halfW));
          fireEmit += vec3(1.0, 0.64, 0.16) * sparkActive * sparkEnv * inten * mix(0.95, 0.75, uNativeMix);
        }
      }
    }

    float h = demMask > 0.001 ? readHeight(demUv) * demMask : vHeight;
    float reliefMix = smoothstep(0.0, 0.14, uTiltFactor);

    // Finite-difference surface normals from the 16-bit RG DEM (active when tilted in 3D).
    vec3 surfaceNormal = normalize(vNormalView);
    if (reliefMix > 0.001 && demMask > 0.001) {
      float hL = readHeight(demUv - vec2(uDemTexel.x, 0.0));
      float hR = readHeight(demUv + vec2(uDemTexel.x, 0.0));
      float hD = readHeight(demUv - vec2(0.0, uDemTexel.y));
      float hU = readHeight(demUv + vec2(0.0, uDemTexel.y));

      vec3 slope = normalize(vec3(
        (hL - hR) * uNormalStrength * demMask * reliefMix,
        (hU - hD) * uNormalStrength * demMask * reliefMix,
        1.0
      ));
      vec3 upHint = abs(surfaceNormal.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
      vec3 tangentX = normalize(cross(upHint, surfaceNormal));
      vec3 tangentY = cross(surfaceNormal, tangentX);
      surfaceNormal = normalize(tangentX * slope.x + tangentY * slope.y + surfaceNormal * slope.z);
    }
    if (dot(maelstromSlope, maelstromSlope) > 0.0001) {
      vec3 mUpHint = abs(surfaceNormal.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
      vec3 mTanX = normalize(cross(mUpHint, surfaceNormal));
      vec3 mTanY = cross(surfaceNormal, mTanX);
      float mTiltBoost = mix(0.28, 0.95, reliefMix);
      surfaceNormal = normalize(surfaceNormal + (mTanX * maelstromSlope.x - mTanY * maelstromSlope.y) * mTiltBoost);
    }

    vec3 sunDir = normalize(uSunDirection);
    float ndotl = max(0.0, dot(surfaceNormal, sunDir));
    float macroLight = max(0.0, dot(normalize(vNormalView), sunDir));

    // Flat 2D globe lighting matches sphere-surface.js cleanly when 3D relief is off,
    // while keeping subtle concave wall shading on the Satellite Maelstrom funnel.
    float flatShade = mix(macroLight, ndotl, clamp(maelstromWallSpec * 0.55, 0.0, 0.55));
    vec3 flatLit = art * (0.49 + 0.62 * flatShade);

    // Directional golden-hour hillshade + cool obsidian ambient fill when 3D relief is active.
    vec3 warmKey = vec3(1.08, 0.99, 0.88) * ndotl * 0.66;
    vec3 coolFill = vec3(0.45, 0.47, 0.58) * (0.62 + 0.38 * macroLight);
    float ridgeAo = mix(0.90, 1.08, smoothstep(0.02, 0.72, h));
    vec3 reliefLit = art * (coolFill + warmKey) * ridgeAo;

    vec3 lit = mix(flatLit, reliefLit, reliefMix);

    // Subtle water specular sheen at sea level when tilted in 3D, plus sunlit plunging Maelstrom walls in 2D & 3D.
    float waterMask = max((1.0 - smoothstep(0.015, 0.04, h)) * reliefMix * orbitalCloudTransmit, maelstromWallSpec * mix(0.32, 0.94, reliefMix));
    if (waterMask > 0.001) {
      vec3 viewDir = normalize(vViewDir);
      vec3 halfVec = normalize(sunDir + viewDir);
      vec3 specN = maelstromWallSpec > 0.01 ? surfaceNormal : normalize(vNormalView);
      float specDot = max(0.0, dot(specN, halfVec));
      float s2 = specDot * specDot;
      float s4 = s2 * s2;
      float s8 = s4 * s4;
      float s16 = s8 * s8;
      float spec = mix(s16 * s16 * s8, s16 * s8, clamp(maelstromWallSpec, 0.0, 1.0));
      lit += vec3(0.74, 0.90, 0.98) * spec * waterMask * 0.30;
    }

    lit += fireEmit;

    // Subtle spherical rim matching flat globe in 2D, expanding to atmospheric horizon glow in 3D.
    float limb = pow(1.0 - clamp(vViewDepth, 0.0, 1.0), mix(3.0, 2.4, reliefMix));
    float distHaze = smoothstep(0.56, 1.0, vHorizon) * uTiltFactor * 0.36;
    float atmoMix = clamp(limb * mix(0.58, 0.66, reliefMix) + distHaze, 0.0, 0.82);
    vec3 flatRim = mix(vec3(0.10, 0.23, 0.28), vec3(0.39, 0.66, 0.65), macroLight);
    vec3 skyGlow = mix(flatRim, mix(uSkyColor * 0.55, uSkyColor * 1.18, macroLight), reliefMix);
    vec3 finalColor = mix(lit, skyGlow, atmoMix);

    float edgeAlpha = smoothstep(-0.04, 0.03, vViewDepth);
    gl_FragColor = vec4(finalColor, edgeAlpha);
  }
`;

// Unified 3D Flight Simulator atmospheric sky dome & curved orbital limb halo (lazily compiled on first flight frame).
const FLIGHT_SKY_VS = `
  precision highp float;
  attribute vec2 aPos;
  varying vec2 vNdc;
  void main() {
    vNdc = aPos;
    gl_Position = vec4(aPos, 0.999, 1.0);
  }
`;

const FLIGHT_SKY_FS = `
  precision highp float;
  uniform mat4 uInvViewProj;
  uniform vec2 uFlightPlanet;
  uniform vec3 uCameraPos;
  uniform vec3 uSunDir;
  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform float uSpaceMix;
  varying vec2 vNdc;

  void main() {
    vec4 midP = uInvViewProj * vec4(vNdc, 0.5, 1.0);
    vec3 worldPt = midP.xyz / (abs(midP.w) > 1e-5 ? midP.w : 1.0);
    vec3 rayDir = normalize(worldPt - uCameraPos);

    float planetR = max(uFlightPlanet.x, 1.0);
    float altH = max(uFlightPlanet.y, 0.1);
    vec3 center = vec3(0.0, -(planetR + altH), 0.0);
    vec3 oc = uCameraPos - center;
    float camD = max(length(oc), planetR + 0.05);
    vec3 upLocal = oc / camD;

    float sinHoriz = clamp(planetR / camD, 0.0, 0.9999);
    float cosLimb = sqrt(max(0.0, 1.0 - sinHoriz * sinHoriz));
    float aboveHoriz = dot(rayDir, upLocal) + cosLimb;

    // Closest approach of camera ray to the curved sphere for physical orbital limb glow.
    float proj = dot(oc, rayDir);
    float dMin = proj < 0.0 ? length(oc - proj * rayDir) : camD;
    float hAbove = max(0.0, dMin - planetR);
    float forwardMask = smoothstep(-0.08, 0.22, -proj / camD);
    float limbHalo = exp(-hAbove / max(planetR * 0.052, 1.0)) * forwardMask;

    float atmo = clamp(1.0 - uSpaceMix, 0.0, 1.0);
    float elev = clamp(aboveHoriz / max(1.0 + cosLimb, 0.001), 0.0, 1.0);
    float horizBand = pow(1.0 - elev, 3.8);
    vec3 skyCol = mix(uZenithColor, uHorizonColor, horizBand);

    vec3 sunN = normalize(uSunDir);
    float sunDot = max(0.0, dot(rayDir, sunN));
    float sunGlow = pow(sunDot, 12.0) * 0.30 + pow(sunDot, 96.0) * 0.62;
    vec3 sunTint = vec3(1.0, 0.92, 0.76);
    skyCol += sunTint * sunGlow * mix(0.22, 1.0, atmo) * smoothstep(-0.08, 0.14, aboveHoriz);

    vec3 limbCol = mix(uHorizonColor * 1.16, vec3(0.42, 0.76, 1.0), 0.42);
    float spaceLimb = limbHalo * mix(0.32, 0.92, uSpaceMix);
    float skyAlpha = clamp(atmo * mix(0.84, 0.98, horizBand) + spaceLimb, 0.0, 0.98);
    vec3 finalCol = mix(skyCol, limbCol, clamp(spaceLimb * 0.80, 0.0, 0.80));
    gl_FragColor = vec4(finalCol, skyAlpha);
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
    'uDemMap', 'uColorMap', 'uUseVertexDem', 'uDemRect', 'uMinimapRect', 'uMinimapRect2',
    'uViewport', 'uCenter', 'uRadius', 'uCapAngle',
    'uYaw', 'uPitch', 'uBearingTrig', 'uTiltTrig',
    'uPerspK', 'uElevationScale', 'uDemTexel',
    'uSunDirection', 'uNormalStrength', 'uTiltFactor', 'uSkyColor',
    'uRegionalMap', 'uLocalMap', 'uUpperMap', 'uNativeMap', 'uCityMap',
    'uRegionalRect', 'uLocalRect', 'uUpperRect', 'uNativeRect', 'uCityRect',
    'uLayers', 'uTrimmed', 'uNativeMix', 'uCityMix', 'uMinimapMap', 'uMinimapMap2', 'uMinimapMix',
    'uWorldMinimapMap', 'uRegionMix', 'uRegion2Mix', 'uWorldMix',
    'uCloudMode', 'uCloudTime', 'uFogBand', 'uOrbitalClouds', 'uWhirlpool',
    'uWhirlpoolPhase', 'uMaelstrom',
    'uTeldrassilFire', 'uTeldrassilGlow',
    'uFlightMode', 'uFlightViewProj', 'uFlightPlanet', 'uFlightCameraPos',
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
  const maxTexUnits = gl.getParameter?.(gl.MAX_TEXTURE_IMAGE_UNITS) ?? 8;
  const hasWorldMinimapUnit = maxTexUnits > WORLD_MINIMAP_TEX_UNIT;
  const hasSecondMinimapUnit = maxTexUnits > MINIMAP2_TEX_UNIT;
  let worldMinimapTex = null;
  let worldMinimapSig = '';
  let manifestPromise = null;
  let flightSky = null;
  let flightSkyFailed = false;

  function ensureFlightSky() {
    if (flightSky || flightSkyFailed) return flightSky;
    if (typeof gl.uniformMatrix4fv !== 'function' || typeof gl.drawArrays !== 'function') {
      flightSkyFailed = true;
      return null;
    }
    try {
      const svs = compileShader(gl, gl.VERTEX_SHADER, FLIGHT_SKY_VS);
      const sfs = compileShader(gl, gl.FRAGMENT_SHADER, FLIGHT_SKY_FS);
      const prog = gl.createProgram();
      gl.attachShader(prog, svs);
      gl.attachShader(prog, sfs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteShader?.(svs);
        gl.deleteShader?.(sfs);
        gl.deleteProgram?.(prog);
        flightSkyFailed = true;
        return null;
      }
      gl.deleteShader?.(svs);
      gl.deleteShader?.(sfs);
      const quadVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      flightSky = {
        program: prog,
        vbo: quadVbo,
        aPos: gl.getAttribLocation(prog, 'aPos'),
        uInvViewProj: gl.getUniformLocation(prog, 'uInvViewProj'),
        uFlightPlanet: gl.getUniformLocation(prog, 'uFlightPlanet'),
        uCameraPos: gl.getUniformLocation(prog, 'uCameraPos'),
        uSunDir: gl.getUniformLocation(prog, 'uSunDir'),
        uZenithColor: gl.getUniformLocation(prog, 'uZenithColor'),
        uHorizonColor: gl.getUniformLocation(prog, 'uHorizonColor'),
        uSpaceMix: gl.getUniformLocation(prog, 'uSpaceMix'),
      };
      return flightSky;
    } catch {
      flightSkyFailed = true;
      return null;
    }
  }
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
      const cleanImg = sanitizeMinimapImage(regionId, img);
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
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cleanImg);
      gl.bindTexture(gl.TEXTURE_2D, prevBound);
      gl.activeTexture(prevActive);
      minimapCache.set(regionId, { tex, img: cleanImg, width: img.naturalWidth, height: img.naturalHeight });
      worldMinimapSig = '';
      onDemReady?.(regionId);
    };
    img.onerror = () => minimapCache.set(regionId, 'failed');
    img.src = /^https?:\/\//i.test(mini.url || '') ? mini.url : `${ELEVATION_CDN_BASE}/${String(mini.file || '').replace(/^elevation\//, '')}`;
    return null;
  }

  // Retail 12.1.x eastern-kingdoms (mapDir "azeroth") already includes rebuilt Midnight Quel'Thalas
  // (Silvermoon City, Eversong Woods, Isle of Quel'Danas, Zul'Aman). Skip the separate legacy TBC
  // "expansion01" quelthalas minimap whenever eastern-kingdoms is present so it never stamps over EK.
  function filterWorldMinimapRegions(regions) {
    if (!Array.isArray(regions) || !regions.length) return [];
    const hasEasternKingdoms = regions.some(item => item?.regionId === 'eastern-kingdoms');
    return hasEasternKingdoms ? regions.filter(item => item?.regionId !== 'quelthalas') : regions;
  }

  function ensureWorldMinimap(worldMinimapRegions) {
    const activeRegions = filterWorldMinimapRegions(worldMinimapRegions);
    if (!activeRegions.length || disposed || typeof document === 'undefined') {
      return null;
    }
    if (!manifestData) {
      loadManifest().then(() => {
        if (!disposed) onDemReady?.('__world__');
      });
      return null;
    }
    const ready = [];
    for (const item of activeRegions) {
      if (!item?.regionId || !Array.isArray(item.rect)) continue;
      const entry = ensureMinimap(item.regionId);
      if (entry?.img) ready.push({ regionId: item.regionId, rect: item.rect, img: entry.img });
    }
    if (!ready.length) return null;
    const sig = ready.map(r => `${r.regionId}:${r.rect.map(n => n.toFixed(4)).join(',')}`).join('|');
    if (worldMinimapTex && sig === worldMinimapSig) return worldMinimapTex;

    const maxSize = gl.getParameter?.(gl.MAX_TEXTURE_SIZE) ?? 2048;
    const cw = maxSize >= 4096 ? 4096 : 2048;
    const ch = cw >> 1;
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
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT || gl.CLAMP_TO_EDGE);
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
      cloudMode = 0,
      cloudTime = 0,
      fogBand = [0, 0],
      orbitalClouds = null,
      whirlpool = [0.5, 0.5, 0.04, 0.06],
      whirlpoolPhase = -1,
      maelstrom = null,
      fire = null,
      fireTime = 0,
      flightCamera = null,
    } = options;

    // Track the continent(s) currently under the camera viewport so panning in Satellite/3D mode
    // dynamically promotes the visible continent(s) to full-resolution minimap & DEM slots.
    const activeWorldRegions = filterWorldMinimapRegions(worldMinimapRegions);
    let effectiveRegionId = regionId;
    let effectiveRegionRect = regionRect;
    let secondaryRegion = null;
    if (activeWorldRegions.length > 1) {
      const ranked = rankCameraRegions(
        view,
        activeWorldRegions,
        id => Boolean(manifestMeta.get(id)?.minimap || CASC_REGION_ART_SUBRECTS[id]),
      );
      if (ranked[0]) {
        effectiveRegionId = ranked[0].regionId;
        effectiveRegionRect = ranked[0].rect;
      }
      if (ranked[1]) {
        secondaryRegion = ranked[1];
      }
    }

    if (colorImage) {
      setColorImage(colorImage);
      if (!demTexture && (!effectiveRegionId || !demCache.has(effectiveRegionId)) && !demCache.has('__procedural__')) {
        setProceduralDem(colorImage, '__procedural__');
      }
    }

    let activeDem = null;
    if (effectiveRegionId) {
      activeDem = requestDem(effectiveRegionId);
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
    let prevMini2Tex = null;
    if (hasSecondMinimapUnit) {
      gl.activeTexture(gl.TEXTURE0 + MINIMAP2_TEX_UNIT);
      prevMini2Tex = gl.getParameter?.(gl.TEXTURE_BINDING_2D) ?? null;
    }

    const useFlightCam = Boolean(
      flightCamera
      && flightCamera.viewProj
      && flightCamera.viewProj.length === 16
      && typeof gl.uniformMatrix4fv === 'function'
    );

    gl.viewport(0, 0, pixelWidth, pixelHeight);
    if (clearColor) {
      gl.clearColor?.(0, 0, 0, 0);
      gl.clear?.(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    } else {
      gl.clear?.(gl.DEPTH_BUFFER_BIT);
    }

    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate?.(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const flightPlanetR = useFlightCam ? Math.max(1, Number(flightCamera.planetRadius) || 240) : 240;
    const flightAltH = useFlightCam ? Math.max(0.2, Number(flightCamera.altitudeWorld) || 10) : 10;
    const flightCamPos = useFlightCam && Array.isArray(flightCamera.cameraPos) ? flightCamera.cameraPos : [0, 0.3, 2.0];
    const flightHeading = useFlightCam && Number.isFinite(flightCamera.heading) ? flightCamera.heading : safeBearing;
    const activeBearing = useFlightCam ? flightHeading : safeBearing;
    const baseSun = sun || DEFAULT_SUN;
    const activeCb = Math.cos(activeBearing);
    const activeSb = Math.sin(activeBearing);
    const activeSun = useFlightCam
      ? [
          baseSun[0] * activeCb - baseSun[1] * activeSb,
          baseSun[0] * activeSb + baseSun[1] * activeCb,
          baseSun[2],
        ]
      : baseSun;
    const flightSpaceMix = useFlightCam ? clamp(Number(flightCamera.spaceMix) || 0, 0, 1) : 0;
    const flightHorizonCol = useFlightCam && Array.isArray(flightCamera.horizonColor)
      ? flightCamera.horizonColor
      : [0.46, 0.66, 0.86];
    const flightZenithCol = useFlightCam && Array.isArray(flightCamera.zenithColor)
      ? flightCamera.zenithColor
      : [0.06, 0.14, 0.30];

    // Draw true 3D ray-cast atmospheric sky dome + orbital limb halo behind the planet in flight mode.
    if (useFlightCam && flightCamera.invViewProj && flightCamera.invViewProj.length === 16) {
      const skyPass = ensureFlightSky();
      if (skyPass) {
        gl.disable(gl.DEPTH_TEST);
        gl.depthMask?.(false);
        gl.disable(gl.BLEND);
        gl.useProgram(skyPass.program);
        gl.uniformMatrix4fv(skyPass.uInvViewProj, false, flightCamera.invViewProj);
        gl.uniform2f(skyPass.uFlightPlanet, flightPlanetR, flightAltH);
        gl.uniform3f(skyPass.uCameraPos, flightCamPos[0] || 0, flightCamPos[1] || 0, flightCamPos[2] || 0);
        gl.uniform3f(skyPass.uSunDir, activeSun[0], activeSun[2], -activeSun[1]);
        gl.uniform3fv(skyPass.uZenithColor, flightZenithCol);
        gl.uniform3fv(skyPass.uHorizonColor, flightHorizonCol);
        gl.uniform1f(skyPass.uSpaceMix, flightSpaceMix);
        gl.bindBuffer(gl.ARRAY_BUFFER, skyPass.vbo);
        gl.enableVertexAttribArray(skyPass.aPos);
        gl.vertexAttribPointer(skyPass.aPos, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disableVertexAttribArray(skyPass.aPos);
        gl.enable(gl.BLEND);
      }
    }

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc?.(gl.LESS);
    gl.depthMask?.(true);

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
    const calibratedRegionRect = effectiveRegionId && effectiveRegionRect
      ? calibrateCascRegionRect(effectiveRegionId, effectiveRegionRect)
      : effectiveRegionRect;
    const rect = demRect || (activeDem?.source === 'casc' && calibratedRegionRect && !activeDem.hasOwnRect ? calibratedRegionRect : activeDem?.rect) || [0, 0, 1, 1];
    const demW = activeDem?.width || 256;
    const demH = activeDem?.height || 128;
    const elevScale = useFlightCam
      ? (Number.isFinite(flightCamera.elevationScale) ? flightCamera.elevationScale : 0.0045)
      : (elevationScale !== undefined ? (Number(elevationScale) || 0) : computeElevationScale(view.scale, safeTilt));

    const sinT = Math.sin(safeTilt);
    const cosT = Math.cos(safeTilt);
    let capAngle;
    if (useFlightCam) {
      const camD = Math.hypot(
        flightCamPos[0] || 0,
        flightPlanetR + flightAltH + (flightCamPos[1] || 0),
        flightCamPos[2] || 0,
      );
      const thetaHor = Math.acos(clamp(flightPlanetR / Math.max(camD, flightPlanetR + 0.01), 0, 1));
      capAngle = clamp(thetaHor + 0.14, 0.18, Math.PI * 0.5 + 0.14);
    } else {
      capAngle = computeTerrainCapAngle(width, height, center, radius, safeTilt);
    }
    const perspK = radius * perspectiveInvDistance(height, safeTilt);
    const normalStrength = useFlightCam
      ? 4.0
      : 2.2 + 2.4 * smoothstep(0.1, MAX_TILT_RAD, safeTilt);
    const effectiveTiltFactor = useFlightCam
      ? clamp(1.0 - flightSpaceMix * 0.58, 0.38, 0.96)
      : safeTilt / MAX_TILT_RAD;
    const effectiveSkyColor = useFlightCam
      ? [
          flightHorizonCol[0] * (1 - flightSpaceMix * 0.38) + skyColor[0] * (flightSpaceMix * 0.38),
          flightHorizonCol[1] * (1 - flightSpaceMix * 0.38) + skyColor[1] * (flightSpaceMix * 0.38),
          flightHorizonCol[2] * (1 - flightSpaceMix * 0.38) + skyColor[2] * (flightSpaceMix * 0.38),
        ]
      : skyColor;

    gl.uniform1f(u.uUseVertexDem, supportsVertexDem ? 1.0 : 0.0);
    gl.uniform4f(u.uDemRect, rect[0], rect[1], rect[2], rect[3]);
    gl.uniform2f(u.uViewport, width, height);
    gl.uniform2f(u.uCenter, center[0], center[1]);
    gl.uniform1f(u.uRadius, radius);
    gl.uniform1f(u.uCapAngle, capAngle);
    gl.uniform1f(u.uYaw, view.yaw || 0);
    gl.uniform2f(u.uPitch, Math.cos(view.pitch || 0), Math.sin(view.pitch || 0));
    gl.uniform2f(u.uBearingTrig, activeCb, activeSb);
    gl.uniform2f(u.uTiltTrig, cosT, sinT);
    gl.uniform1f(u.uPerspK, perspK);
    gl.uniform1f(u.uElevationScale, elevScale);
    gl.uniform2f(u.uDemTexel, 1 / demW, 1 / demH);
    gl.uniform3fv(u.uSunDirection, activeSun);
    gl.uniform1f(u.uNormalStrength, normalStrength);
    gl.uniform1f(u.uTiltFactor, effectiveTiltFactor);
    gl.uniform3fv(u.uSkyColor, effectiveSkyColor);
    gl.uniform1f(u.uCloudMode, Number(cloudMode) || 0);
    gl.uniform1f(u.uCloudTime, Number(cloudTime) || 0);
    gl.uniform2f(u.uFogBand, fogBand?.[0] || 0, fogBand?.[1] || 0);
    gl.uniform2f(u.uOrbitalClouds, orbitalClouds ? orbitalClouds[0] : 0, orbitalClouds ? orbitalClouds[1] : 0);
    gl.uniform4f(u.uWhirlpool, whirlpool?.[0] ?? 0.5, whirlpool?.[1] ?? 0.5, whirlpool?.[2] ?? 0.04, whirlpool?.[3] ?? 0.06);
    gl.uniform1f(u.uWhirlpoolPhase, Number.isFinite(whirlpoolPhase) ? whirlpoolPhase : -1);
    gl.uniform4f(u.uTeldrassilFire, fire ? fire.u : 0, fire ? fire.v : 0, fire ? fire.rx : 0, fire ? fire.ry : 0);
    gl.uniform2f(u.uTeldrassilGlow, fire ? fire.intensity : 0, Number(fireTime) || 0);
    gl.uniform1f(u.uFlightMode, useFlightCam ? 1.0 : 0.0);
    if (useFlightCam) {
      gl.uniformMatrix4fv?.(u.uFlightViewProj, false, flightCamera.viewProj);
      gl.uniform2f(u.uFlightPlanet, flightPlanetR, flightAltH);
      gl.uniform3f(u.uFlightCameraPos, flightCamPos[0] || 0, flightCamPos[1] || 0, flightCamPos[2] || 0);
    }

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
    let region2Mix = 0;
    let worldMix = 0;
    let miniRect = calibratedRegionRect || rect;
    let miniRect2 = [0, 0, 1, 1];
    if (basemap === 'minimap') {
      const worldTex = (Array.isArray(worldMinimapRegions) && worldMinimapRegions.length)
        ? ensureWorldMinimap(worldMinimapRegions)
        : null;
      const viewScale = Number(view?.scale) || 1;
      if (hasWorldMinimapUnit) {
        // Composite of every continent is always the base layer, overlaid by the 2nd and 1st
        // closest camera-focused continents at full native resolution.
        if (worldTex) {
          gl.activeTexture(gl.TEXTURE0 + WORLD_MINIMAP_TEX_UNIT);
          gl.bindTexture(gl.TEXTURE_2D, worldTex);
          worldMix = 1;
          minimapMix = 1;
        }
        if (effectiveRegionId) {
          const mini = ensureMinimap(effectiveRegionId);
          if (mini?.tex) {
            gl.activeTexture(gl.TEXTURE0 + MINIMAP_TEX_UNIT);
            gl.bindTexture(gl.TEXTURE_2D, mini.tex);
            regionMix = 1;
            minimapMix = 1;
          }
        }
        if (hasSecondMinimapUnit && secondaryRegion?.regionId && secondaryRegion.regionId !== effectiveRegionId) {
          const mini2 = ensureMinimap(secondaryRegion.regionId);
          if (mini2?.tex) {
            gl.activeTexture(gl.TEXTURE0 + MINIMAP2_TEX_UNIT);
            gl.bindTexture(gl.TEXTURE_2D, mini2.tex);
            miniRect2 = calibrateCascRegionRect(secondaryRegion.regionId, secondaryRegion.rect) || secondaryRegion.rect;
            region2Mix = 1;
            minimapMix = 1;
          }
        }
      } else if (worldTex && viewScale < 1.35) {
        // On 8-texture-unit GPUs, keep all continents visible from orbit via the world composite.
        gl.activeTexture(gl.TEXTURE0 + MINIMAP_TEX_UNIT);
        gl.bindTexture(gl.TEXTURE_2D, worldTex);
        miniRect = [0, 0, 1, 1];
        regionMix = 1;
        minimapMix = 1;
      } else if (effectiveRegionId) {
        // When zoomed in on 8-texture-unit GPUs, promote the camera-focused continent to full-res.
        const mini = ensureMinimap(effectiveRegionId);
        if (mini?.tex) {
          gl.activeTexture(gl.TEXTURE0 + MINIMAP_TEX_UNIT);
          gl.bindTexture(gl.TEXTURE_2D, mini.tex);
          regionMix = 1;
          minimapMix = 1;
        } else if (worldTex) {
          gl.activeTexture(gl.TEXTURE0 + MINIMAP_TEX_UNIT);
          gl.bindTexture(gl.TEXTURE_2D, worldTex);
          miniRect = [0, 0, 1, 1];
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
    if (hasSecondMinimapUnit && region2Mix === 0) {
      gl.activeTexture(gl.TEXTURE0 + MINIMAP2_TEX_UNIT);
      gl.bindTexture(gl.TEXTURE_2D, flatDemTex);
    }
    gl.uniform4f(u.uMinimapRect, miniRect[0], miniRect[1], miniRect[2], miniRect[3]);
    gl.uniform4f(u.uMinimapRect2, miniRect2[0], miniRect2[1], miniRect2[2], miniRect2[3]);
    gl.uniform1i(u.uMinimapMap, MINIMAP_TEX_UNIT);
    gl.uniform1i(u.uMinimapMap2, hasSecondMinimapUnit ? MINIMAP2_TEX_UNIT : MINIMAP_TEX_UNIT);
    gl.uniform1f(u.uMinimapMix, minimapMix);
    gl.uniform1f(u.uRegionMix, regionMix);
    gl.uniform1f(u.uRegion2Mix, region2Mix);
    gl.uniform1f(u.uWorldMix, worldMix);
    gl.uniform1i(u.uWorldMinimapMap, hasWorldMinimapUnit ? WORLD_MINIMAP_TEX_UNIT : MINIMAP_TEX_UNIT);
    const maelActive = (maelstrom?.active && minimapMix > 0) ? 1.0 : 0.0;
    gl.uniform4f(
      u.uMaelstrom,
      maelActive,
      Number(maelstrom?.time) || 0,
      clamp(Number(maelstrom?.rift) || 0, 0, 1),
      clamp(Number(maelstrom?.zoom) || 0, 0, 1),
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.enableVertexAttribArray(aGrid);
    gl.vertexAttribPointer(aGrid, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

    // Restore GL state cleanly.
    gl.disableVertexAttribArray(aGrid);
    if (hasSecondMinimapUnit) {
      gl.activeTexture(gl.TEXTURE0 + MINIMAP2_TEX_UNIT);
      gl.bindTexture(gl.TEXTURE_2D, prevMini2Tex);
    }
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
        if (flightSky) {
          gl.deleteBuffer?.(flightSky.vbo);
          gl.deleteProgram?.(flightSky.program);
          flightSky = null;
        }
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
