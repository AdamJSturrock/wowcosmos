#!/usr/bin/env node
/**
 * Blizzard CASC minimap tile stitcher -> per-continent WebP, aligned 1:1 with the terrain DEMs.
 *
 * The in-game minimap squares (world/minimaps/<mapDir>/map<tx>_<ty>.blp) are stitched over exactly
 * the same tileBounds recorded in the elevation manifest, so a minimap texture and its DEM share one
 * rect and line up perfectly. Missing tiles stay transparent (the shader falls back to the artwork).
 *
 * Usage:
 *   node scripts/extract-minimap-tiles.mjs --listfile /tmp/wow-minimaps/listfile.csv \
 *        [--continents eastern-kingdoms,kalimdor] [--tile 64] [--upload]
 *
 * The listfile is https://github.com/wowdev/wow-listfile (community-listfile.csv, "fdid;path").
 * Writes <out>/<regionId>-minimap.webp plus <out>/manifest.json (live manifest + `minimap` entries).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { initCASC, fetchCASC } from './blizzard-casc-cdn.mjs';
import { decodeBLP2 } from './wow-m2-to-glb.mjs';
import { CONTINENTS, uploadToR2 } from './extract-terrain-dem.mjs';

const BASE = 'https://models.wowcosmos.com/elevation';
const BUCKET = 'wowcosmos-models';

function parseArgs(argv) {
  const o = { listfile: '/tmp/wow-minimaps/listfile.csv', out: '/tmp/wow-minimaps/out', tile: 64, version: 'v2', continents: null, upload: false, featherExisting: false, concurrency: 12 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--listfile') o.listfile = argv[++i];
    else if (a === '--out') o.out = argv[++i];
    else if (a === '--tile') o.tile = Number(argv[++i]) || 64;
    else if (a === '--version') o.version = String(argv[++i] || 'v2');
    else if (a === '--continents') o.continents = argv[++i].split(',');
    else if (a === '--concurrency') o.concurrency = Number(argv[++i]) || 12;
    else if (a === '--feather-existing') o.featherExisting = true;
    else if (a === '--upload') o.upload = true;
  }
  return o;
}

/**
 * Smoothly feathers outer open-ocean minimap tiles into transparency so coastlines
 * blend seamlessly into the atlas water with zero rectangular tile seams, while
 * keeping all landmasses, islands, rivers, and inland lakes 100% opaque.
 */
async function featherMinimapOcean(inputBuf, width, height, demEntry) {
  const scale = 4;
  const maskW = Math.max(64, Math.round(width / scale));
  const maskH = Math.max(64, Math.round(height / scale));

  const miniSmall = await sharp(inputBuf)
    .resize(maskW, maskH, { fit: 'fill', kernel: 'linear' })
    .ensureAlpha()
    .raw()
    .toBuffer();

  // Fetch matching CASC DEM (shares identical tileBounds) to distinguish sea-level ocean vs dry land
  let demSmall = null;
  const minZ = Number(demEntry?.minZ ?? -500);
  const maxZ = Number(demEntry?.maxZ ?? 1500);
  const demUrl = demEntry?.url || (demEntry?.file ? `${BASE}/${String(demEntry.file).replace(/^elevation\//, '')}` : null);
  if (demUrl) {
    try {
      const res = await fetch(demUrl);
      if (res.ok) {
        const demBuf = Buffer.from(await res.arrayBuffer());
        demSmall = await sharp(demBuf)
          .resize(maskW, maskH, { fit: 'fill', kernel: 'linear' })
          .ensureAlpha()
          .raw()
          .toBuffer();
      }
    } catch { /* fallback to color-only water detection */ }
  }

  const count = maskW * maskH;
  const isWaterLike = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const p = i * 4;
    const r = miniSmall[p];
    const g = miniSmall[p + 1];
    const b = miniSmall[p + 2];
    const a = miniSmall[p + 3];
    if (a < 18) {
      isWaterLike[i] = 1;
      continue;
    }
    // Deep open ocean minimap color: uniform dark cool teal/navy, near-black void (Outland),
    // or flat neutral-grey untextured WDT dev/placeholder tiles (e.g. Zandalar exterior strips).
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const darkVoid = maxC < 20;
    const flatDevGrey = (maxC - minC) <= 6 && r >= 88 && r <= 168;
    const darkOceanColor = (b >= r + 6 && g >= r + 3 && r < 42 && g < 74 && b < 96)
      || (b >= r + 14 && r < 52 && g < 86 && b < 116);
    if (demSmall) {
      const normH = (demSmall[p] + demSmall[p + 1] / 255) / 255;
      const z = minZ + normH * (maxZ - minZ);
      const waterMask = demSmall[p + 2];
      const landTileMask = demSmall[p + 3];
      const demOcean = (landTileMask < 24) || (waterMask > 150 && z <= 4.0);
      if (demOcean || darkVoid || (flatDevGrey && z <= 4.0) || (darkOceanColor && z <= 6.0)) {
        isWaterLike[i] = 1;
      }
    } else if (darkVoid || flatDevGrey || darkOceanColor) {
      isWaterLike[i] = 1;
    }
  }

  // BFS flood-fill from image border & transparent exterior through open ocean only.
  // Inland lakes, rivers, and canals enclosed by dry land are never touched!
  const outerOcean = new Uint8Array(count);
  const queue = new Int32Array(count);
  let qHead = 0;
  let qTail = 0;
  const enqueue = idx => {
    if (outerOcean[idx] || !isWaterLike[idx]) return;
    outerOcean[idx] = 1;
    queue[qTail++] = idx;
  };
  for (let x = 0; x < maskW; x++) {
    enqueue(x);
    enqueue((maskH - 1) * maskW + x);
  }
  for (let y = 0; y < maskH; y++) {
    enqueue(y * maskW);
    enqueue(y * maskW + (maskW - 1));
  }
  for (let i = 0; i < count; i++) {
    if (miniSmall[i * 4 + 3] < 18) enqueue(i);
  }
  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % maskW;
    const y = (idx - x) / maskW;
    if (x > 0) enqueue(idx - 1);
    if (x + 1 < maskW) enqueue(idx + 1);
    if (y > 0) enqueue(idx - maskW);
    if (y + 1 < maskH) enqueue(idx + maskW);
  }

  // Compute exact 2-pass Chamfer distance from nearest land/inland pixel
  const INF = 1e6;
  const dist = new Float32Array(count);
  for (let i = 0; i < count; i++) dist[i] = outerOcean[i] ? INF : 0;
  for (let y = 0; y < maskH; y++) {
    for (let x = 0; x < maskW; x++) {
      const i = y * maskW + x;
      let d = dist[i];
      if (x > 0) d = Math.min(d, dist[i - 1] + 1);
      if (y > 0) d = Math.min(d, dist[i - maskW] + 1);
      if (x > 0 && y > 0) d = Math.min(d, dist[i - maskW - 1] + 1.414);
      if (x + 1 < maskW && y > 0) d = Math.min(d, dist[i - maskW + 1] + 1.414);
      dist[i] = d;
    }
  }
  for (let y = maskH - 1; y >= 0; y--) {
    for (let x = maskW - 1; x >= 0; x--) {
      const i = y * maskW + x;
      let d = dist[i];
      if (x + 1 < maskW) d = Math.min(d, dist[i + 1] + 1);
      if (y + 1 < maskH) d = Math.min(d, dist[i + maskW] + 1);
      if (x + 1 < maskW && y + 1 < maskH) d = Math.min(d, dist[i + maskW + 1] + 1.414);
      if (x > 0 && y + 1 < maskH) d = Math.min(d, dist[i + maskW - 1] + 1.414);
      dist[i] = d;
    }
  }

  // Also fade smoothly away from the raw minimap tile-existence border so no hard square edge ever shows
  const edgeDist = new Float32Array(count);
  for (let i = 0; i < count; i++) edgeDist[i] = miniSmall[i * 4 + 3] < 18 ? 0 : INF;
  for (let y = 0; y < maskH; y++) {
    for (let x = 0; x < maskW; x++) {
      const i = y * maskW + x;
      if (x === 0 || y === 0 || x === maskW - 1 || y === maskH - 1) edgeDist[i] = 0;
      let d = edgeDist[i];
      if (x > 0) d = Math.min(d, edgeDist[i - 1] + 1);
      if (y > 0) d = Math.min(d, edgeDist[i - maskW] + 1);
      if (x > 0 && y > 0) d = Math.min(d, edgeDist[i - maskW - 1] + 1.414);
      if (x + 1 < maskW && y > 0) d = Math.min(d, edgeDist[i - maskW + 1] + 1.414);
      edgeDist[i] = d;
    }
  }
  for (let y = maskH - 1; y >= 0; y--) {
    for (let x = maskW - 1; x >= 0; x--) {
      const i = y * maskW + x;
      let d = edgeDist[i];
      if (x + 1 < maskW) d = Math.min(d, edgeDist[i + 1] + 1);
      if (y + 1 < maskH) d = Math.min(d, edgeDist[i + maskW] + 1);
      if (x + 1 < maskW && y + 1 < maskH) d = Math.min(d, edgeDist[i + maskW + 1] + 1.414);
      if (x > 0 && y + 1 < maskH) d = Math.min(d, edgeDist[i + maskW - 1] + 1.414);
      edgeDist[i] = d;
    }
  }

  // Softly fade coastal water over ~0.65 tiles offshore, preserving shallow shoreline reefs
  const pixelsPerTile = (maskW / Math.max(1, (demEntry?.tileBounds?.maxX - demEntry?.tileBounds?.minX + 1) || 24));
  const coastalHold = Math.max(1.2, pixelsPerTile * 0.16);
  const fadeSpan = Math.max(4.0, pixelsPerTile * 0.65);
  const borderFade = Math.max(3.0, pixelsPerTile * 0.45);
  const alphaMask = Buffer.alloc(count);
  for (let i = 0; i < count; i++) {
    const origA = miniSmall[i * 4 + 3] / 255;
    if (origA < 0.05) {
      alphaMask[i] = 0;
      continue;
    }
    let keep = 1;
    const d = dist[i];
    if (d > coastalHold) {
      if (d >= coastalHold + fadeSpan) keep = 0;
      else {
        const t = (d - coastalHold) / fadeSpan;
        keep = 1 - t * t * (3 - 2 * t);
      }
    }
    if (outerOcean[i] && edgeDist[i] < borderFade) {
      const te = edgeDist[i] / borderFade;
      keep *= te * te * (3 - 2 * te);
    }
    alphaMask[i] = Math.round(origA * keep * 255);
  }

  // Smooth the 1-channel alpha mask and upscale 1:1 with fit:'fill'
  const { data: fullAlpha, info: alphaInfo } = await sharp(alphaMask, { raw: { width: maskW, height: maskH, channels: 1 } })
    .blur(1.6)
    .resize(width, height, { fit: 'fill', kernel: 'linear' })
    .toColourspace('b-w')
    .raw()
    .toBuffer({ resolveWithObject: true });

  const alphaStride = alphaInfo.channels || 1;
  const fullRgba = await sharp(inputBuf).ensureAlpha().raw().toBuffer();
  for (let i = 0; i < width * height; i++) {
    const p = i * 4;
    const orig = fullRgba[p + 3];
    const mask = fullAlpha[i * alphaStride];
    fullRgba[p + 3] = Math.min(orig, Math.round((orig * mask) / 255));
  }

  return sharp(fullRgba, { raw: { width, height, channels: 4 } })
    .webp({ quality: 84, alphaQuality: 92, effort: 4 })
    .toBuffer();
}

/**
 * Specialized subterranean cavern enhancement for Deepholm:
 * 1. Strips untextured Blizzard exterior grey/brown/black void strips & disconnected dev islands
 *    (keeping only the playable central cavern component) with organic noise-perturbed rim feathering.
 * 2. Applies multidirectional CASC DEM hillshading matched to Deepholm's floating 3D stones.
 * 3. Lifts dark muddy cavern shadows into crisp mineral slate tones while preserving & blooming
 *    emissive landmarks (Temple of Earth magma, Deathwing's Fall, Crimson Expanse, Therazane's Throne).
 */
async function enhanceDeepholmCavern(inputBuf, width, height, demEntry) {
  const clampByte = v => (v < 0 ? 0 : v > 255 ? 255 : v);
  const { data: rgba } = await sharp(inputBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

  // 1. Build exterior void / dev-island mask at 640x640
  const maskW = 640;
  const maskH = 640;
  const count = maskW * maskH;
  const small = await sharp(inputBuf)
    .resize(maskW, maskH, { fit: 'fill', kernel: 'linear' })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const isVoidLike = new Uint8Array(count);
  for (let y = 0; y < maskH; y++) {
    for (let x = 0; x < maskW; x++) {
      const i = y * maskW + x;
      const p = i * 4;
      const r = small[p], g = small[p + 1], b = small[p + 2], a = small[p + 3];
      if (a < 20) { isVoidLike[i] = 1; continue; }
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      if (maxC < 18) { isVoidLike[i] = 1; continue; }
      let maxDiff = 0;
      const y0 = Math.max(0, y - 2), y1 = Math.min(maskH - 1, y + 2);
      const x0 = Math.max(0, x - 2), x1 = Math.min(maskW - 1, x + 2);
      for (let ny = y0; ny <= y1; ny++) {
        for (let nx = x0; nx <= x1; nx++) {
          const np = (ny * maskW + nx) * 4;
          const d = Math.abs(small[np] - r) + Math.abs(small[np + 1] - g) + Math.abs(small[np + 2] - b);
          if (d > maxDiff) maxDiff = d;
        }
      }
      // Flat untextured grey/slate void, olive-grey border void, or flat dark-brown/ochre exterior tiles
      const isFlatGrey = maxDiff <= 16 && (maxC - minC) <= 24 && r >= 30 && r <= 185;
      const isFlatBrown = maxDiff <= 18 && r >= 36 && r <= 115 && g >= 16 && g <= 75 && b <= 32 && (r - b) >= 22;
      if (isFlatGrey || isFlatBrown) isVoidLike[i] = 1;
    }
  }

  // Flood-fill exterior void from all 4 image edges
  const outerVoid = new Uint8Array(count);
  const queue = new Int32Array(count);
  let qHead = 0, qTail = 0;
  const enqueueVoid = idx => {
    if (outerVoid[idx] || !isVoidLike[idx]) return;
    outerVoid[idx] = 1;
    queue[qTail++] = idx;
  };
  for (let x = 0; x < maskW; x++) {
    enqueueVoid(x);
    enqueueVoid((maskH - 1) * maskW + x);
  }
  for (let y = 0; y < maskH; y++) {
    enqueueVoid(y * maskW);
    enqueueVoid(y * maskW + (maskW - 1));
  }
  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % maskW, y = (idx - x) / maskW;
    if (x > 0) enqueueVoid(idx - 1);
    if (x + 1 < maskW) enqueueVoid(idx + 1);
    if (y > 0) enqueueVoid(idx - maskW);
    if (y + 1 < maskH) enqueueVoid(idx + maskW);
  }

  // Keep ONLY the connected playable cavern anchored at the Temple of Earth center
  const keepCavern = new Uint8Array(count);
  qHead = 0;
  qTail = 0;
  const startIdx = Math.round(maskH * 0.49) * maskW + Math.round(maskW * 0.50);
  keepCavern[startIdx] = 1;
  queue[qTail++] = startIdx;
  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % maskW, y = (idx - x) / maskW;
    if (x > 0 && !keepCavern[idx - 1] && !outerVoid[idx - 1]) { keepCavern[idx - 1] = 1; queue[qTail++] = idx - 1; }
    if (x + 1 < maskW && !keepCavern[idx + 1] && !outerVoid[idx + 1]) { keepCavern[idx + 1] = 1; queue[qTail++] = idx + 1; }
    if (y > 0 && !keepCavern[idx - maskW] && !outerVoid[idx - maskW]) { keepCavern[idx - maskW] = 1; queue[qTail++] = idx - maskW; }
    if (y + 1 < maskH && !keepCavern[idx + maskW] && !outerVoid[idx + maskW]) { keepCavern[idx + maskW] = 1; queue[qTail++] = idx + maskW; }
  }

  // Compute inward distance from cavern boundary so blocky ADT corners dissolve smoothly
  const INF = 1e6;
  const distIn = new Float32Array(count);
  for (let i = 0; i < count; i++) distIn[i] = keepCavern[i] ? INF : 0;
  for (let y = 0; y < maskH; y++) {
    for (let x = 0; x < maskW; x++) {
      const i = y * maskW + x;
      if (x === 0 || y === 0 || x === maskW - 1 || y === maskH - 1) distIn[i] = 0;
      let d = distIn[i];
      if (x > 0) d = Math.min(d, distIn[i - 1] + 1);
      if (y > 0) d = Math.min(d, distIn[i - maskW] + 1);
      if (x > 0 && y > 0) d = Math.min(d, distIn[i - maskW - 1] + 1.414);
      if (x + 1 < maskW && y > 0) d = Math.min(d, distIn[i - maskW + 1] + 1.414);
      distIn[i] = d;
    }
  }
  for (let y = maskH - 1; y >= 0; y--) {
    for (let x = maskW - 1; x >= 0; x--) {
      const i = y * maskW + x;
      let d = distIn[i];
      if (x + 1 < maskW) d = Math.min(d, distIn[i + 1] + 1);
      if (y + 1 < maskH) d = Math.min(d, distIn[i + maskW] + 1);
      if (x + 1 < maskW && y + 1 < maskH) d = Math.min(d, distIn[i + maskW + 1] + 1.414);
      if (x > 0 && y + 1 < maskH) d = Math.min(d, distIn[i + maskW - 1] + 1.414);
      distIn[i] = d;
    }
  }

  // Organic multi-frequency wobble along the rim feather so straight ADT edges never show
  const alphaSmall = Buffer.alloc(count);
  const erodePx = 2.4;
  const featherSpan = 12.5;
  for (let y = 0; y < maskH; y++) {
    for (let x = 0; x < maskW; x++) {
      const i = y * maskW + x;
      const wobble = 1.8 * Math.sin(x * 0.09 + y * 0.07) + 1.1 * Math.cos(x * 0.17 - y * 0.13);
      const d = distIn[i] + wobble;
      if (d <= erodePx) {
        alphaSmall[i] = 0;
      } else if (d >= erodePx + featherSpan) {
        alphaSmall[i] = 255;
      } else {
        const t = (d - erodePx) / featherSpan;
        alphaSmall[i] = Math.round(t * t * (3 - 2 * t) * 255);
      }
    }
  }

  const { data: fullAlpha, info: alphaInfo } = await sharp(alphaSmall, { raw: { width: maskW, height: maskH, channels: 1 } })
    .blur(2.4)
    .resize(width, height, { fit: 'fill', kernel: 'linear' })
    .toColourspace('b-w')
    .raw()
    .toBuffer({ resolveWithObject: true });

  // 2. Fetch 1024x1024 CASC DEM for multidirectional topographic hillshading
  let elev = null;
  const demUrl = demEntry?.url || (demEntry?.file ? `${BASE}/${String(demEntry.file).replace(/^elevation\//, '')}` : null);
  if (demUrl) {
    try {
      const res = await fetch(demUrl);
      if (res.ok) {
        const demBuf = Buffer.from(await res.arrayBuffer());
        const demResized = await sharp(demBuf)
          .resize(width, height, { fit: 'fill', kernel: 'cubic' })
          .ensureAlpha()
          .raw()
          .toBuffer();
        elev = new Float32Array(width * height);
        for (let i = 0; i < width * height; i++) {
          const p = i * 4;
          elev[i] = (demResized[p] + demResized[p + 1] / 255) / 255;
        }
      }
    } catch { /* proceed with tone grading even if DEM fetch fails */ }
  }

  // Light vectors matched to the floating 3D stones in elemental-preview-effects.js (drawFormation)
  const stride = Math.max(1, Math.round(width / 850));
  const zExag = 32.0;
  const l1Len = Math.hypot(0.48, -0.66, 0.57);
  const L1 = [0.48 / l1Len, -0.66 / l1Len, 0.57 / l1Len];
  const l2Len = Math.hypot(-0.62, -0.35, 0.70);
  const L2 = [-0.62 / l2Len, -0.35 / l2Len, 0.70 / l2Len];

  // 3. Apply DEM hillshading, cavern shadow lift, mineral slate harmony & emissive extraction
  const graded = Buffer.alloc(width * height * 4);
  const emissive = Buffer.alloc(width * height * 4);
  const alphaStride = alphaInfo.channels || 1;

  for (let y = 0; y < height; y++) {
    const ym = Math.max(0, y - stride);
    const yp = Math.min(height - 1, y + stride);
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const p = i * 4;
      const a = fullAlpha[i * alphaStride];
      if (a === 0) {
        graded[p + 3] = 0;
        continue;
      }

      let shade = 1.0;
      let ndl1 = 0.6;
      if (elev) {
        const xm = Math.max(0, x - stride);
        const xp = Math.min(width - 1, x + stride);
        const dzdx = (elev[y * width + xp] - elev[y * width + xm]) * zExag;
        const dzdy = (elev[yp * width + x] - elev[ym * width + x]) * zExag;
        const invN = 1 / Math.hypot(-dzdx, -dzdy, 1);
        const nx = -dzdx * invN;
        const ny = -dzdy * invN;
        const nz = invN;
        ndl1 = Math.max(0, nx * L1[0] + ny * L1[1] + nz * L1[2]);
        const ndl2 = Math.max(0, nx * L2[0] + ny * L2[1] + nz * L2[2]);
        const slope = 1 - nz;
        const h = elev[i];
        const keyShade = 0.65 + 0.67 * ndl1 + 0.18 * ndl2;
        const ridgeBoost = 0.94 + 0.17 * Math.min(1, h * 1.4) - 0.14 * slope * (1 - ndl1);
        shade = keyShade * ridgeBoost;
      }

      let r = rgba[p] / 255;
      let g = rgba[p + 1] / 255;
      let b = rgba[p + 2] / 255;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0.001 ? (maxC - minC) / maxC : 0;
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      const isEmissive = sat > 0.34 && maxC > 0.36;
      const emissiveWeight = isEmissive
        ? Math.min(1, ((sat - 0.34) / 0.35) * ((maxC - 0.36) / 0.35))
        : 0;

      // Lift dark crushed cavern shadows into legible rocky detail
      r = Math.pow(r, 0.80);
      g = Math.pow(g, 0.79);
      b = Math.pow(b, 0.78);

      // Subtle mineral slate cavern harmony on neutral rock (without washing out stone warmth)
      const stoneMask = (1 - emissiveWeight) * (1 - Math.min(1, sat * 1.6));
      r = r * (1.03 - 0.04 * stoneMask) + 0.015 * stoneMask;
      g = g * (1.04 + 0.00 * stoneMask) + 0.022 * stoneMask;
      b = b * (1.05 + 0.05 * stoneMask) + 0.036 * stoneMask;

      const effectiveShade = shade * (1 - emissiveWeight * 0.65) + 1.12 * (emissiveWeight * 0.65);
      const sunHighlight = Math.max(0, ndl1 - 0.68) * 0.25 * (1 - emissiveWeight);
      const shadowCool = Math.max(0, 0.55 - ndl1) * 0.055 * (1 - emissiveWeight);

      r = r * effectiveShade + sunHighlight * 1.06 - shadowCool * 0.35;
      g = g * effectiveShade + sunHighlight * 0.97 + shadowCool * 0.10;
      b = b * effectiveShade + sunHighlight * 0.84 + shadowCool * 0.85;

      const newLuma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const vib = 1.15 + 0.12 * emissiveWeight;
      r = newLuma + (r - newLuma) * vib;
      g = newLuma + (g - newLuma) * vib;
      b = newLuma + (b - newLuma) * vib;

      graded[p] = clampByte(Math.round(r * 255));
      graded[p + 1] = clampByte(Math.round(g * 255));
      graded[p + 2] = clampByte(Math.round(b * 255));
      graded[p + 3] = a;

      if (emissiveWeight > 0.18 && luma > 0.24) {
        const em = Math.min(1, (emissiveWeight - 0.18) * 1.35);
        emissive[p] = clampByte(Math.round(r * 255 * em));
        emissive[p + 1] = clampByte(Math.round(g * 255 * em));
        emissive[p + 2] = clampByte(Math.round(b * 255 * em));
        emissive[p + 3] = clampByte(Math.round(a * em));
      }
    }
  }

  // 4. Gentle micro-detail sharpen + soft screen-blended emissive bloom
  const sharpened = await sharp(graded, { raw: { width, height, channels: 4 } })
    .sharpen({ sigma: 0.85, m1: 0.7, m2: 1.15 })
    .raw()
    .toBuffer();

  const bloomSmall = await sharp(emissive, { raw: { width, height, channels: 4 } })
    .resize(640, 640, { kernel: 'linear' })
    .blur(9.0)
    .resize(width, height, { kernel: 'linear' })
    .raw()
    .toBuffer();

  for (let i = 0; i < width * height; i++) {
    const p = i * 4;
    if (sharpened[p + 3] === 0) continue;
    for (let c = 0; c < 3; c++) {
      const base = sharpened[p + c] / 255;
      const glow = (bloomSmall[p + c] / 255) * 0.42;
      sharpened[p + c] = clampByte(Math.round((1 - (1 - base) * (1 - glow)) * 255));
    }
  }

  return sharp(sharpened, { raw: { width, height, channels: 4 } })
    .webp({ quality: 86, alphaQuality: 94, effort: 4 })
    .toBuffer();
}

/** mapDir (lowercase) -> Map("tx_ty" -> fileDataId) */
function loadMinimapIndex(listfile, mapDirs) {
  const want = new Set(mapDirs.map(d => d.toLowerCase()));
  const index = new Map([...want].map(d => [d, new Map()]));
  const re = /^(\d+);world\/minimaps\/([^/]+)\/map(\d+)_(\d+)\.blp\s*$/i;
  for (const line of fs.readFileSync(listfile, 'utf8').split('\n')) {
    if (!line.includes('world/minimaps/')) continue;
    const m = re.exec(line);
    if (!m) continue;
    const dir = m[2].toLowerCase();
    if (want.has(dir)) index.get(dir).set(`${m[3]}_${m[4]}`, Number(m[1]));
  }
  return index;
}

async function buildRegion(spec, bounds, tiles, opts) {
  const { minX, maxX, minY, maxY } = bounds;
  const spanX = maxX - minX + 1;
  const spanY = maxY - minY + 1;
  const T = opts.tile;
  const width = spanX * T;
  const height = spanY * T;
  const composites = [];
  const jobs = [];
  for (let ty = minY; ty <= maxY; ty++) for (let tx = minX; tx <= maxX; tx++) {
    const fid = tiles.get(`${tx}_${ty}`);
    if (fid) jobs.push({ tx, ty, fid });
  }
  let done = 0;
  const queue = [...jobs];
  await Promise.all(Array.from({ length: opts.concurrency }, async () => {
    while (queue.length) {
      const { tx, ty, fid } = queue.shift();
      try {
        const buf = await fetchCASC(fid, { allowWagoFallback: false });
        const { width: w, height: h, rgba } = decodeBLP2(buf);
        const png = await sharp(Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength), { raw: { width: w, height: h, channels: 4 } })
          .resize(T, T, { kernel: 'lanczos3' }).png().toBuffer();
        composites.push({ input: png, left: (tx - minX) * T, top: (ty - minY) * T });
      } catch { /* leave transparent */ }
      if (++done % 200 === 0) console.log(`[minimap] ${spec.regionId}: ${done}/${jobs.length}`);
    }
  }));
  if (!composites.length) throw new Error(`No minimap tiles decoded for ${spec.regionId}`);
  const file = `${spec.regionId}-minimap-${opts.version}.webp`;
  const outPath = path.join(opts.out, file);
  const stitched = await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(composites).png().toBuffer();
  const processed = spec.regionId === 'deepholm'
    ? await enhanceDeepholmCavern(stitched, width, height, opts.demEntry)
    : await featherMinimapOcean(stitched, width, height, opts.demEntry);
  fs.writeFileSync(outPath, processed);
  console.log(`[minimap] ${spec.regionId}: ${composites.length}/${spanX * spanY} tiles -> ${width}x${height} (${(fs.statSync(outPath).size / 1048576).toFixed(2)} MB)`);
  return {
    file: `elevation/${file}`,
    url: `${BASE}/${file}`,
    width,
    height,
    tiles: composites.length,
    tileSize: T,
    waterFeathered: true,
    ...(spec.regionId === 'deepholm' ? { hillshaded: true } : {}),
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  fs.mkdirSync(opts.out, { recursive: true });
  const live = await (await fetch(`${BASE}/manifest.json`)).json();
  fs.writeFileSync(path.join(opts.out, 'manifest.backup.json'), JSON.stringify(live, null, 2));
  const specs = CONTINENTS.filter(c => live.regions[c.regionId] && (!opts.continents || opts.continents.includes(c.regionId)));
  if (opts.featherExisting) {
    for (const spec of specs) {
      const entry = live.regions[spec.regionId];
      const srcPath = path.join(opts.out, `${spec.regionId}-minimap.webp`);
      if (!fs.existsSync(srcPath)) { console.warn(`[minimap] missing ${srcPath}`); continue; }
      const rawBuf = fs.readFileSync(srcPath);
      const meta = await sharp(rawBuf).metadata();
      const processed = spec.regionId === 'deepholm'
        ? await enhanceDeepholmCavern(rawBuf, meta.width, meta.height, entry)
        : await featherMinimapOcean(rawBuf, meta.width, meta.height, entry);
      const file = `${spec.regionId}-minimap-${opts.version}.webp`;
      const outPath = path.join(opts.out, file);
      fs.writeFileSync(outPath, processed);
      entry.minimap = {
        ...(entry.minimap || {}),
        file: `elevation/${file}`,
        url: `${BASE}/${file}`,
        width: meta.width,
        height: meta.height,
        waterFeathered: true,
        ...(spec.regionId === 'deepholm' ? { hillshaded: true } : {}),
      };
      console.log(`[minimap:feather] ${spec.regionId}: ${meta.width}x${meta.height} (${(processed.byteLength / 1048576).toFixed(2)} MB)`);
    }
  } else {
    const index = loadMinimapIndex(opts.listfile, specs.map(s => s.mapDir));
    await initCASC();
    for (const spec of specs) {
      const entry = live.regions[spec.regionId];
      const tiles = index.get(spec.mapDir.toLowerCase());
      if (!tiles?.size) { console.warn(`[minimap] no listfile tiles for ${spec.mapDir}`); continue; }
      try {
        entry.minimap = await buildRegion(spec, entry.tileBounds, tiles, { ...opts, demEntry: entry });
      } catch (e) { console.warn(`[minimap] ${spec.regionId} failed: ${e.message}`); }
    }
  }
  live.generatedAt = new Date().toISOString();
  const manifestPath = path.join(opts.out, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(live, null, 2));
  if (opts.upload) {
    for (const spec of specs) {
      const m = live.regions[spec.regionId].minimap;
      if (m) await uploadToR2(BUCKET, m.file, path.join(opts.out, path.basename(m.file)), 'image/webp', 'public, max-age=31536000, immutable');
    }
    await uploadToR2(BUCKET, 'elevation/manifest.json', manifestPath, 'application/json', 'public, max-age=300');
    console.log('[minimap] uploaded to R2');
  }
  process.exit(0);
}

main().catch(e => { console.error('[fatal]', e); process.exit(1); });
