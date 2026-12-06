#!/usr/bin/env node
// Cuts out the #181818 studio backdrop from all Raid Lore Audio Tour boss portraits
// (src/audio-tours/art/boss-*.webp), preserves dark interior armor/eyes via border-seeded
// flood fill, smoothly dissolves exterior studio smoke/shadow & flame fringes with a
// 1.5px Gaussian-feathered edge alpha mask + #181818 color decontamination, removes stray
// isolated specks, and tightly crops each model around its natural aspect ratio with a
// uniform transparent breathing margin so heads/weapons are never clipped or detached.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ART_DIR = path.join(ROOT, 'src', 'audio-tours', 'art');

const MAX_CONTENT_SIZE = 576;
const MAX_UPSCALE = 2.6;
const CROP_PAD = 16;

const T_LOW = 4.2;             // Tight hard exterior background distance (preserves dark armor)
const T_LOW_CHROMA = 3;        // Max RGB spread for pure neutral #181818 studio backdrop
const T_EDGE_HIGH = 20;        // Universal 1-2px anti-aliased edge ramp upper bound
const T_SMOKE_LOW = 6;         // Neutral exterior smoke/shadow smoothstep start
const T_SMOKE_HIGH = 28;       // Neutral exterior smoke/shadow smoothstep end (chroma <= 10)
const T_SMOKE_SEED_MAX = 12;   // Gradual fade requirement: smoke must start softly near #181818
const SMOKE_MAX_CHROMA = 10;   // Max chroma for neutral studio smoke/shadow gradients
const SMOKE_MAX_GRAD = 8.5;    // Gradient barrier: stops smoke BFS at crisp solid robe/armor edges
const T_FLAME_LOW = 6;         // Colored flame/magic aura smoothstep start
const T_FLAME_HIGH = 42;       // Colored flame/magic aura smoothstep end on max(dist, chroma)
const DARK_SOLID_THRESHOLD = 19; // Pixels with min(R,G,B) < 19 indicate solid dark armor/claws/fur
const DARK_BODY_GUARD_RADIUS = 10; // Never run multi-px smoke/flame erosion within 10px of dark solid pixels
const MAX_AA_EDGE_DEPTH = 2;   // Strictly 1-2px AA boundary for dark/high-contrast edges
const MAX_FLAME_DEPTH = 14;    // Reach for colored flame/magic fringe wisps
const ALPHA_BBOX_MIN = 16;     // Minimum alpha counted toward visible subject bounding box
const ALPHA_DECONTAM_FLOOR = 0.08;

const QA_BOSSES = [
  'boss-magmadar.webp',
  'boss-baron-geddon.webp',
  'boss-blood-queen-lanathel.webp',
  'boss-lady-deathwhisper.webp',
  'boss-chromaggus.webp',
  'boss-dark-animus.webp',
  'boss-aggramar.webp',
  'boss-alysrazor.webp',
  'boss-anubrekhan.webp',
  'boss-auriaya.webp',
  'boss-deathbringer-saurfang.webp',
  'boss-broodtwister-ovinax.webp',
];

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function rgbDist(r, g, b, bgR, bgG, bgB) {
  const dr = r - bgR;
  const dg = g - bgG;
  const db = b - bgB;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function median(arr) {
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function sampleBackgroundColor(rgba, w, h) {
  const coords = [
    [0, 0], [1, 0], [0, 1],
    [w - 1, 0], [w - 2, 0], [w - 1, 1],
    [0, h - 1], [1, h - 1], [0, h - 2],
    [w - 1, h - 1], [w - 2, h - 1], [w - 1, h - 2],
  ];
  const samples = coords.map(([x, y]) => {
    const i = (y * w + x) * 4;
    return [rgba[i], rgba[i + 1], rgba[i + 2]];
  });
  const studioSamples = samples.filter(([r, g, b]) => rgbDist(r, g, b, 24, 24, 24) <= 14);
  const pool = studioSamples.length >= 3 ? studioSamples : samples;
  return [
    median(pool.map(s => s[0])),
    median(pool.map(s => s[1])),
    median(pool.map(s => s[2])),
  ];
}

function cornersAreTransparent(rgba, w, h) {
  const corners = [
    (0 * w + 0) * 4 + 3,
    (0 * w + (w - 1)) * 4 + 3,
    ((h - 1) * w + 0) * 4 + 3,
    ((h - 1) * w + (w - 1)) * 4 + 3,
  ];
  return corners.every(idx => rgba[idx] === 0);
}

/**
 * Separable 1.5px Gaussian blur (sigma = 1.5, radius = 4) over a Float32 alpha mask [0..1].
 */
function gaussianBlurAlpha(src, w, h, sigma = 1.5) {
  const radius = Math.ceil(sigma * 2.5); // 4px
  const kernel = new Float32Array(radius * 2 + 1);
  let kSum = 0;
  for (let i = -radius; i <= radius; i++) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel[i + radius] = v;
    kSum += v;
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= kSum;

  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const sx = clamp(x + k, 0, w - 1);
        acc += src[row + sx] * kernel[k + radius];
      }
      tmp[row + x] = acc;
    }
  }
  // Vertical pass
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const sy = clamp(y + k, 0, h - 1);
        acc += tmp[sy * w + x] * kernel[k + radius];
      }
      dst[row + x] = acc;
    }
  }
  return dst;
}

/**
 * Cuts out the studio background from an RGBA buffer and returns a standardized
 * 640x640 transparent RGBA WebP buffer plus diagnostic stats.
 */
export async function cutoutBossBuffer(inputBuffer, { force = false } = {}) {
  const meta = await sharp(inputBuffer).metadata();
  const { data, info } = await sharp(inputBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const total = w * h;

  if (!force && meta.hasAlpha && cornersAreTransparent(data, w, h)) {
    return { skipped: true, width: w, height: h };
  }

  const [bgR, bgG, bgB] = sampleBackgroundColor(data, w, h);
  const rgba = new Uint8ClampedArray(data);
  const dists = new Float32Array(total);
  const chromas = new Uint8Array(total);
  const localGrads = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    dists[i] = rgbDist(r, g, b, bgR, bgG, bgB);
    chromas[i] = Math.max(r, g, b) - Math.min(r, g, b);
  }

  // Compute dark-solid proximity mask (dilated by DARK_BODY_GUARD_RADIUS via separable box pass):
  // Translucent studio mist/glow over #181818 stays >= rgb(20,20,20), whereas solid dark armor,
  // obsidian legs, and dark claws contain dark creases (< 19). Protecting pixels within 6px of any
  // dark crease keeps Saurfang, Aggramar, Chromaggus, and Anub'rekhan 100% solid while letting
  // exterior studio smoke/mist and flame fringes dissolve seamlessly.
  const isDarkSolid = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (Math.min(rgba[o], rgba[o + 1], rgba[o + 2]) < DARK_SOLID_THRESHOLD) {
      isDarkSolid[i] = 1;
    }
  }
  const darkHoriz = new Uint8Array(total);
  const darkNearby = new Uint8Array(total);
  const R = DARK_BODY_GUARD_RADIUS;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let count = 0;
    for (let x = 0; x <= Math.min(R, w - 1); x++) count += isDarkSolid[row + x];
    for (let x = 0; x < w; x++) {
      if (count > 0) darkHoriz[row + x] = 1;
      const addX = x + R + 1;
      const remX = x - R;
      if (addX < w) count += isDarkSolid[row + addX];
      if (remX >= 0) count -= isDarkSolid[row + remX];
    }
  }
  for (let x = 0; x < w; x++) {
    let count = 0;
    for (let y = 0; y <= Math.min(R, h - 1); y++) count += darkHoriz[y * w + x];
    for (let y = 0; y < h; y++) {
      if (count > 0) darkNearby[y * w + x] = 1;
      const addY = y + R + 1;
      const remY = y - R;
      if (addY < h) count += darkHoriz[addY * w + x];
      if (remY >= 0) count -= darkHoriz[remY * w + x];
    }
  }

  // Compute local color gradient magnitude to distinguish smooth studio fog from crisp armor edges.
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(w - 1, x + 1);
      const oL = (y * w + x0) * 4;
      const oR = (y * w + x1) * 4;
      const oU = (y0 * w + x) * 4;
      const oD = (y1 * w + x) * 4;
      const gx = rgbDist(rgba[oR], rgba[oR + 1], rgba[oR + 2], rgba[oL], rgba[oL + 1], rgba[oL + 2]) * 0.5;
      const gy = rgbDist(rgba[oD], rgba[oD + 1], rgba[oD + 2], rgba[oU], rgba[oU + 1], rgba[oU + 2]) * 0.5;
      localGrads[y * w + x] = Math.hypot(gx, gy);
    }
  }

  const isHardBgPixel = idx => dists[idx] <= T_LOW && chromas[idx] <= T_LOW_CHROMA;

  // state:
  //   0 = solid foreground
  //   1 = hard exterior background (alpha = 0)
  //   2 = neutral smooth smoke/shadow exterior gradient (smoothstep 6..30 on dist)
  //   3 = colored flame/magic aura exterior fringe (smoothstep 6..42 on max(dist, chroma))
  //   4 = universal 1-2px anti-aliased edge rim
  const state = new Uint8Array(total);
  const bfsQueue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const enqueueBg = idx => {
    if (state[idx] !== 0) return;
    state[idx] = 1;
    bfsQueue[qTail++] = idx;
  };

  // 1. Seed 8-connected hard-background BFS from all 4 outer borders.
  for (let x = 0; x < w; x++) {
    const top = x;
    const bot = (h - 1) * w + x;
    if (isHardBgPixel(top)) enqueueBg(top);
    if (isHardBgPixel(bot)) enqueueBg(bot);
  }
  for (let y = 1; y < h - 1; y++) {
    const left = y * w;
    const right = y * w + (w - 1);
    if (isHardBgPixel(left)) enqueueBg(left);
    if (isHardBgPixel(right)) enqueueBg(right);
  }

  const runHardBfs = () => {
    while (qHead < qTail) {
      const idx = bfsQueue[qHead++];
      const x = idx % w;
      const y = (idx - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const nIdx = ny * w + nx;
          if (state[nIdx] === 0 && isHardBgPixel(nIdx)) {
            state[nIdx] = 1;
            bfsQueue[qTail++] = nIdx;
          }
        }
      }
    }
  };

  runHardBfs();

  // Check if atmospheric mist fills the outer borders (e.g. Reliquary of Souls).
  let borderNonBg = 0;
  const borderTotal = 2 * w + 2 * (h - 2);
  for (let x = 0; x < w; x++) {
    if (state[x] !== 1) borderNonBg++;
    if (state[(h - 1) * w + x] !== 1) borderNonBg++;
  }
  for (let y = 1; y < h - 1; y++) {
    if (state[y * w] !== 1) borderNonBg++;
    if (state[y * w + (w - 1)] !== 1) borderNonBg++;
  }
  const hasFullBorderMist = (qTail / total) < 0.18 && (borderNonBg / borderTotal) > 0.5;

  // 2. Detect verified flat studio-background enclosed pockets (inside chains, arm/torso openings)
  // without touching textured dark armor or eyes.
  const pocketSeen = new Uint8Array(total);
  const compBuf = new Int32Array(total);
  let pocketsRemoved = 0;

  if (!hasFullBorderMist) {
    for (let i = 0; i < total; i++) {
      if (state[i] !== 0 || pocketSeen[i] || dists[i] > 2.2 || chromas[i] > 2) continue;
      let cHead = 0;
      let cTail = 0;
      compBuf[cTail++] = i;
      pocketSeen[i] = 1;
      let exactCount = 0;
      let distSum = 0;

      while (cHead < cTail) {
        const cur = compBuf[cHead++];
        const d = dists[cur];
        distSum += d;
        if (d <= 0.5) exactCount++;
        const x = cur % w;
        const y = (cur - x) / w;
        if (x > 0) {
          const n = cur - 1;
          if (state[n] === 0 && !pocketSeen[n] && dists[n] <= 2.2 && chromas[n] <= 2) { pocketSeen[n] = 1; compBuf[cTail++] = n; }
        }
        if (x < w - 1) {
          const n = cur + 1;
          if (state[n] === 0 && !pocketSeen[n] && dists[n] <= 2.2 && chromas[n] <= 2) { pocketSeen[n] = 1; compBuf[cTail++] = n; }
        }
        if (y > 0) {
          const n = cur - w;
          if (state[n] === 0 && !pocketSeen[n] && dists[n] <= 2.2 && chromas[n] <= 2) { pocketSeen[n] = 1; compBuf[cTail++] = n; }
        }
        if (y < h - 1) {
          const n = cur + w;
          if (state[n] === 0 && !pocketSeen[n] && dists[n] <= 2.2 && chromas[n] <= 2) { pocketSeen[n] = 1; compBuf[cTail++] = n; }
        }
      }

      const size = cTail;
      if (size >= 64 && exactCount / size >= 0.25 && distSum / size <= 1.2) {
        pocketsRemoved++;
        for (let k = 0; k < size; k++) enqueueBg(compBuf[k]);
      }
    }

    if (pocketsRemoved > 0) runHardBfs();
  }

  // 3. Exterior soft-feather passes (strictly connected from the exterior background):
  const fQueue = new Int32Array(total);
  const fDepth = new Uint8Array(total);
  let fHead = 0;
  let fTail = 0;

  if (hasFullBorderMist) {
    const MIST_DIST_MAX = 96;
    const seedMist = idx => {
      if (state[idx] !== 0 || dists[idx] > MIST_DIST_MAX) return;
      state[idx] = 2;
      fQueue[fTail++] = idx;
    };
    for (let x = 0; x < w; x++) {
      seedMist(x);
      seedMist((h - 1) * w + x);
    }
    for (let y = 1; y < h - 1; y++) {
      seedMist(y * w);
      seedMist(y * w + (w - 1));
    }
    while (fHead < fTail) {
      const idx = fQueue[fHead++];
      const x = idx % w;
      const y = (idx - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          seedMist(ny * w + nx);
        }
      }
    }
  } else {
    // Pass 3a: Smooth neutral exterior smoke/shadow gradient (e.g. Lady Deathwhisper's skirt mist).
    // Strictly requires pixels brighter than #181818, low local gradient, AND outside dark-solid armor guard.
    const isNeutralSmoke = idx => {
      if (state[idx] !== 0 || darkNearby[idx]) return false;
      if (chromas[idx] > SMOKE_MAX_CHROMA || dists[idx] > T_SMOKE_HIGH) return false;
      if (localGrads[idx] > SMOKE_MAX_GRAD) return false;
      const o = idx * 4;
      return rgba[o] >= bgR - 2 && rgba[o + 1] >= bgG - 2 && rgba[o + 2] >= bgB - 2;
    };

    for (let idx = 0; idx < total; idx++) {
      if (state[idx] !== 1) continue;
      const x = idx % w;
      const y = (idx - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const nIdx = ny * w + nx;
          if (isNeutralSmoke(nIdx) && dists[nIdx] <= T_SMOKE_SEED_MAX) {
            state[nIdx] = 2;
            fQueue[fTail++] = nIdx;
          }
        }
      }
    }
    while (fHead < fTail) {
      const idx = fQueue[fHead++];
      const x = idx % w;
      const y = (idx - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const nIdx = ny * w + nx;
          if (isNeutralSmoke(nIdx)) {
            state[nIdx] = 2;
            fQueue[fTail++] = nIdx;
          }
        }
      }
    }

    // Pass 3b: Colored flame/magic glow exterior fringe (e.g. Magmadar orange fire, Lana'thel green fire).
    // Walks up to MAX_FLAME_DEPTH px from hard-bg or neutral smoke through additive colored glow pixels
    // outside dark-solid armor regions.
    fHead = 0;
    fTail = 0;
    const isColoredFlameFringe = idx => {
      if (state[idx] !== 0 || darkNearby[idx]) return false;
      const d = dists[idx];
      const c = chromas[idx];
      const metric = d > c ? d : c;
      if (metric > T_FLAME_HIGH) return false;
      const o = idx * 4;
      const r = rgba[o];
      const g = rgba[o + 1];
      const b = rgba[o + 2];
      const maxCh = Math.max(r, g, b);
      const minCh = Math.min(r, g, b);
      // Must be genuine colored additive glow/fire above studio bg (never neutral grey armor)
      if (maxCh < Math.max(bgR, bgG, bgB) + 5 || minCh < 19) return false;
      return c >= 10 || (d <= 20 && r >= g + 3 && g >= b + 2);
    };

    for (let idx = 0; idx < total; idx++) {
      if (state[idx] !== 1 && state[idx] !== 2) continue;
      const x = idx % w;
      const y = (idx - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const nIdx = ny * w + nx;
          if (isColoredFlameFringe(nIdx)) {
            state[nIdx] = 3;
            fDepth[nIdx] = 1;
            fQueue[fTail++] = nIdx;
          }
        }
      }
    }
    while (fHead < fTail) {
      const idx = fQueue[fHead++];
      const nextD = fDepth[idx] + 1;
      if (nextD > MAX_FLAME_DEPTH) continue;
      const x = idx % w;
      const y = (idx - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const nIdx = ny * w + nx;
          if (isColoredFlameFringe(nIdx)) {
            state[nIdx] = 3;
            fDepth[nIdx] = nextD;
            fQueue[fTail++] = nIdx;
          }
        }
      }
    }

    // Pass 3c: Universal 1-2px anti-aliased edge rim around all exterior bg / smoke / flame zones.
    fHead = 0;
    fTail = 0;
    for (let idx = 0; idx < total; idx++) {
      if (state[idx] !== 1 && state[idx] !== 2) continue;
      const x = idx % w;
      const y = (idx - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const nIdx = ny * w + nx;
          if (state[nIdx] === 0 && dists[nIdx] <= T_EDGE_HIGH) {
            state[nIdx] = 4;
            fDepth[nIdx] = 1;
            fQueue[fTail++] = nIdx;
          }
        }
      }
    }
    while (fHead < fTail) {
      const idx = fQueue[fHead++];
      const nextD = fDepth[idx] + 1;
      if (nextD > MAX_AA_EDGE_DEPTH) continue;
      const x = idx % w;
      const y = (idx - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const nIdx = ny * w + nx;
          if (state[nIdx] === 0 && dists[nIdx] <= T_EDGE_HIGH) {
            state[nIdx] = 4;
            fDepth[nIdx] = nextD;
            fQueue[fTail++] = nIdx;
          }
        }
      }
    }
  }

  // 4. Compute raw float alpha mask [0..1]
  const rawAlpha = new Float32Array(total);
  let bgPixels = 0;
  let featherPixels = 0;

  for (let idx = 0; idx < total; idx++) {
    const st = state[idx];
    if (st === 0) {
      rawAlpha[idx] = 1;
    } else if (st === 1) {
      rawAlpha[idx] = 0;
      bgPixels++;
    } else if (st === 2) {
      featherPixels++;
      if (hasFullBorderMist) {
        const x = idx % w;
        const y = (idx - x) / w;
        const nx = (x - w * 0.5) / (w * 0.48);
        const ny = (y - h * 0.5) / (h * 0.48);
        const radial = Math.sqrt(nx * nx + ny * ny);
        const smoothRad = smoothstep(0, 0.36, 1.0 - radial);
        rawAlpha[idx] = smoothstep(18, 96, dists[idx]) * smoothRad;
      } else {
        // Neutral exterior studio smoke/shadow ramp (smoothstep 6..30 on dist)
        // Mild exponent softens faint dark-grey haze completely on pure white backgrounds.
        const s = smoothstep(T_SMOKE_LOW, T_SMOKE_HIGH, dists[idx]);
        rawAlpha[idx] = s * s;
      }
    } else if (st === 3) {
      featherPixels++;
      // Colored flame/magic aura ramp on max(dist, chroma) across 6..42
      const metric = Math.max(dists[idx], chromas[idx]);
      rawAlpha[idx] = smoothstep(T_FLAME_LOW, T_FLAME_HIGH, metric);
    } else {
      featherPixels++;
      // Universal 1-2px anti-aliased edge rim
      rawAlpha[idx] = smoothstep(T_LOW, T_EDGE_HIGH, dists[idx]);
    }
  }

  // 5. Apply 1.5px Gaussian blur to the exterior edge alpha mask while clamping so:
  //    - Solid interior pixels (> 1px away from any non-solid pixel) remain strictly alpha = 1.0
  //    - Hard exterior background (state === 1) remains strictly alpha = 0.0
  //    - Smoke/flame/edge zones get silky-smooth anti-aliased transitions with zero stair-stepping!
  const blurredAlpha = gaussianBlurAlpha(rawAlpha, w, h, 1.5);
  const nearEdge = new Uint8Array(total);
  for (let idx = 0; idx < total; idx++) {
    if (state[idx] !== 0) {
      nearEdge[idx] = 1;
      continue;
    }
    const x = idx % w;
    const y = (idx - x) / w;
    // Mark solid pixels directly adjacent (1px) to bg/smoke/flame/edge
    outer:
    for (let dy = -1; dy <= 1; dy++) {
      const ny = y + dy;
      if (ny < 0 || ny >= h) continue;
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        if (nx < 0 || nx >= w) continue;
        if (state[ny * w + nx] !== 0) {
          nearEdge[idx] = 1;
          break outer;
        }
      }
    }
  }

  // 6. Apply final smoothed alpha + un-premultiply #181818 background bleed on all partial-alpha pixels.
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let idx = 0; idx < total; idx++) {
    const o = idx * 4;
    const st = state[idx];

    if (st === 1) {
      rgba[o] = 0;
      rgba[o + 1] = 0;
      rgba[o + 2] = 0;
      rgba[o + 3] = 0;
      continue;
    }

    let alpha;
    if (st === 0) {
      // Keep deep interior pixels strictly opaque (1.0); gently smooth only the 1px outer silhouette rim.
      alpha = nearEdge[idx] ? Math.min(1, Math.max(0.25, blurredAlpha[idx])) : 1;
    } else {
      // Soft exterior smoke, flame fringe, or AA edge -> use smoothed Gaussian edge alpha
      alpha = clamp(blurredAlpha[idx], 0, 1);
      if (alpha < 0.015) alpha = 0;
    }

    if (alpha === 0) {
      rgba[o] = 0;
      rgba[o + 1] = 0;
      rgba[o + 2] = 0;
      rgba[o + 3] = 0;
      continue;
    }

    if (alpha < 0.995) {
      // Un-premultiply #181818 studio bleed cleanly so flames glow bright and grey halos vanish.
      const denom = Math.max(alpha, ALPHA_DECONTAM_FLOOR);
      rgba[o] = clamp(Math.round((rgba[o] - (1 - alpha) * bgR) / denom), 0, 255);
      rgba[o + 1] = clamp(Math.round((rgba[o + 1] - (1 - alpha) * bgG) / denom), 0, 255);
      rgba[o + 2] = clamp(Math.round((rgba[o + 2] - (1 - alpha) * bgB) / denom), 0, 255);
    }
    rgba[o + 3] = clamp(Math.round(alpha * 255), 0, 255);

    if (rgba[o + 3] > ALPHA_BBOX_MIN) {
      const x = idx % w;
      const y = (idx - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  // 6b. Remove tiny isolated stray speck islands (<= 24px and < 0.3% of subject area)
  // so stray 1-2px render artifacts never bloat the tight crop bounding box.
  const speckSeen = new Uint8Array(total);
  const speckBuf = new Int32Array(total);
  let totalVisible = 0;
  for (let i = 0; i < total; i++) {
    if (rgba[i * 4 + 3] > ALPHA_BBOX_MIN) totalVisible++;
  }
  const maxSpeckSize = Math.min(28, Math.max(8, Math.floor(totalVisible * 0.0025)));
  for (let i = 0; i < total; i++) {
    if (speckSeen[i] || rgba[i * 4 + 3] <= ALPHA_BBOX_MIN) continue;
    let sHead = 0;
    let sTail = 0;
    speckBuf[sTail++] = i;
    speckSeen[i] = 1;
    while (sHead < sTail) {
      const cur = speckBuf[sHead++];
      const x = cur % w;
      const y = (cur - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const nIdx = ny * w + nx;
          if (!speckSeen[nIdx] && rgba[nIdx * 4 + 3] > ALPHA_BBOX_MIN) {
            speckSeen[nIdx] = 1;
            speckBuf[sTail++] = nIdx;
          }
        }
      }
    }
    if (sTail <= maxSpeckSize) {
      for (let k = 0; k < sTail; k++) {
        const o = speckBuf[k] * 4;
        rgba[o] = 0;
        rgba[o + 1] = 0;
        rgba[o + 2] = 0;
        rgba[o + 3] = 0;
      }
    }
  }

  // Recompute tight visible bounding box after speck cleanup.
  minX = w;
  minY = h;
  maxX = -1;
  maxY = -1;
  for (let idx = 0; idx < total; idx++) {
    if (rgba[idx * 4 + 3] > ALPHA_BBOX_MIN) {
      const x = idx % w;
      const y = (idx - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (maxX < minX || maxY < minY) {
    minX = 0; minY = 0; maxX = w - 1; maxY = h - 1;
  }

  // Keep a 3px safety margin around the visible bbox so soft edge pixels are never clipped.
  const cropLeft = Math.max(0, minX - 3);
  const cropTop = Math.max(0, minY - 3);
  const cropRight = Math.min(w - 1, maxX + 3);
  const cropBottom = Math.min(h - 1, maxY + 3);
  const cropW = cropRight - cropLeft + 1;
  const cropH = cropBottom - cropTop + 1;

  const scale = Math.min(MAX_CONTENT_SIZE / cropW, MAX_CONTENT_SIZE / cropH, MAX_UPSCALE);
  const targetW = Math.max(1, Math.round(cropW * scale));
  const targetH = Math.max(1, Math.round(cropH * scale));

  const croppedResized = await sharp(Buffer.from(rgba.buffer), {
    raw: { width: w, height: h, channels: 4 },
  })
    .extract({ left: cropLeft, top: cropTop, width: cropW, height: cropH })
    .resize(targetW, targetH, { kernel: sharp.kernel.lanczos3, fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const outW = croppedResized.info.width + CROP_PAD * 2;
  const outH = croppedResized.info.height + CROP_PAD * 2;
  const left = CROP_PAD;
  const top = CROP_PAD;

  const outBuffer = await sharp({
    create: {
      width: outW,
      height: outH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{
      input: croppedResized.data,
      raw: {
        width: croppedResized.info.width,
        height: croppedResized.info.height,
        channels: 4,
      },
      left,
      top,
    }])
    .webp({ quality: 90, alphaQuality: 96, effort: 5 })
    .toBuffer();

  return {
    skipped: false,
    buffer: outBuffer,
    bg: [bgR, bgG, bgB],
    crop: { w: cropW, h: cropH },
    resized: { w: outW, h: outH },
    scale: Number(scale.toFixed(2)),
    offset: { left, top },
    bgPct: Math.round((bgPixels / total) * 100),
    featherPixels,
    pocketsRemoved,
  };
}

/**
 * Builds a 4x3 split-backdrop QA contact sheet PNG showing 12 diverse bosses:
 * Left half of each cell = PURE WHITE (#ffffff) (harsh test revealing any faint grey haze or stair-stepping)
 * Right half of each cell = dark cosmic raid-map backdrop (matches real atlas stage)
 */
async function buildQaContactSheet(outPath, { fromMemoryPreview = false } = {}) {
  const cols = 4;
  const rows = 3;
  const cellW = 360;
  const cellH = 384;
  const sheetW = cols * cellW;
  const sheetH = rows * cellH;

  const bgSvg = `
    <svg width="${cellW}" height="360" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="darkmap" cx="55%" cy="48%" r="70%">
          <stop offset="0%" stop-color="#2a223a"/>
          <stop offset="55%" stop-color="#171324"/>
          <stop offset="100%" stop-color="#0d0a16"/>
        </radialGradient>
        <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(239,201,142,0.08)" stroke-width="1"/>
        </pattern>
      </defs>
      <rect x="0" y="0" width="${cellW / 2}" height="360" fill="#ffffff"/>
      <rect x="${cellW / 2}" y="0" width="${cellW / 2}" height="360" fill="url(#darkmap)"/>
      <rect x="${cellW / 2}" y="0" width="${cellW / 2}" height="360" fill="url(#grid)"/>
      <line x1="${cellW / 2}" y1="0" x2="${cellW / 2}" y2="360" stroke="rgba(128,128,128,0.35)" stroke-dasharray="4 4" stroke-width="1"/>
      <rect x="0" y="0" width="${cellW}" height="360" fill="none" stroke="#3a3150" stroke-width="1"/>
    </svg>`;
  const bgTile = await sharp(Buffer.from(bgSvg)).png().toBuffer();

  const composites = [];
  for (let i = 0; i < QA_BOSSES.length; i++) {
    const file = QA_BOSSES[i];
    const fp = path.join(ART_DIR, file);
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * cellW;
    const y = row * cellH;

    let bossBuf = fs.readFileSync(fp);
    let statsLabel = '';
    if (fromMemoryPreview) {
      const res = await cutoutBossBuffer(bossBuf, { force: true });
      bossBuf = res.buffer;
      statsLabel = ` (${res.crop.w}x${res.crop.h} → ${res.scale}x)`;
    }

    const resizedBoss = await sharp(bossBuf)
      .resize(344, 344, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();

    const label = file.replace(/^boss-/, '').replace(/\.webp$/, '') + statsLabel;
    const labelSvg = `
      <svg width="${cellW}" height="24" xmlns="http://www.w3.org/2000/svg">
        <rect width="${cellW}" height="24" fill="#120e1c"/>
        <text x="10" y="16" fill="#f6e4c1" font-family="system-ui, sans-serif" font-size="12" font-weight="700">${label}</text>
      </svg>`;

    composites.push(
      { input: bgTile, left: x, top: y },
      { input: resizedBoss, left: x + 8, top: y + 8 },
      { input: Buffer.from(labelSvg), left: x, top: y + 360 },
    );
  }

  await sharp({
    create: { width: sheetW, height: sheetH, channels: 4, background: { r: 14, g: 10, b: 22, alpha: 1 } },
  })
    .composite(composites)
    .png({ compressionLevel: 7 })
    .toFile(outPath);

  console.log(`QA contact sheet written to ${outPath} (${sheetW}x${sheetH})`);
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const force = args.has('--force');
  const fromHead = args.has('--from-head');
  const qaPreview = args.has('--qa-preview');
  const qaOnly = args.has('--qa-only');
  const qaOut = '/tmp/raid_cutouts_qa.png';

  if (qaPreview) {
    await buildQaContactSheet(qaOut, { fromMemoryPreview: true });
    return;
  }
  if (qaOnly) {
    await buildQaContactSheet(qaOut, { fromMemoryPreview: false });
    return;
  }

  const files = fs.readdirSync(ART_DIR)
    .filter(f => /^boss-[a-z0-9-]+\.webp$/i.test(f))
    .sort();

  let processed = 0;
  let skipped = 0;
  let totalBytesBefore = 0;
  let totalBytesAfter = 0;
  let totalPockets = 0;

  for (const file of files) {
    const fp = path.join(ART_DIR, file);
    const before = fromHead
      ? execFileSync('git', ['show', `HEAD:src/audio-tours/art/${file}`], { cwd: ROOT, maxBuffer: 10 * 1024 * 1024 })
      : fs.readFileSync(fp);
    totalBytesBefore += before.length;

    const result = await cutoutBossBuffer(before, { force: force || fromHead });
    if (result.skipped) {
      skipped++;
      totalBytesAfter += before.length;
      continue;
    }

    fs.writeFileSync(fp, result.buffer);
    processed++;
    totalBytesAfter += result.buffer.length;
    totalPockets += result.pocketsRemoved;
  }

  const mbBefore = (totalBytesBefore / (1024 * 1024)).toFixed(2);
  const mbAfter = (totalBytesAfter / (1024 * 1024)).toFixed(2);
  console.log(`Cutout complete: ${processed} processed, ${skipped} skipped (already transparent), ${files.length} total.`);
  console.log(`Total pockets cleanly opened: ${totalPockets}`);
  console.log(`Size: ${mbBefore} MB -> ${mbAfter} MB`);

  if (args.has('--qa')) {
    await buildQaContactSheet(qaOut, { fromMemoryPreview: false });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
