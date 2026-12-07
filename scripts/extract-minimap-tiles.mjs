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
  const o = { listfile: '/tmp/wow-minimaps/listfile.csv', out: '/tmp/wow-minimaps/out', tile: 64, continents: null, upload: false, featherExisting: false, concurrency: 12 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--listfile') o.listfile = argv[++i];
    else if (a === '--out') o.out = argv[++i];
    else if (a === '--tile') o.tile = Number(argv[++i]) || 64;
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
  const file = `${spec.regionId}-minimap-v2.webp`;
  const outPath = path.join(opts.out, file);
  const stitched = await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(composites).png().toBuffer();
  const feathered = await featherMinimapOcean(stitched, width, height, opts.demEntry);
  fs.writeFileSync(outPath, feathered);
  console.log(`[minimap] ${spec.regionId}: ${composites.length}/${spanX * spanY} tiles -> ${width}x${height} (${(fs.statSync(outPath).size / 1048576).toFixed(1)} MB)`);
  return { file: `elevation/${file}`, url: `${BASE}/${file}`, width, height, tiles: composites.length, tileSize: T, waterFeathered: true };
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
      const feathered = await featherMinimapOcean(rawBuf, meta.width, meta.height, entry);
      const file = `${spec.regionId}-minimap-v2.webp`;
      const outPath = path.join(opts.out, file);
      fs.writeFileSync(outPath, feathered);
      entry.minimap = {
        ...(entry.minimap || {}),
        file: `elevation/${file}`,
        url: `${BASE}/${file}`,
        width: meta.width,
        height: meta.height,
        waterFeathered: true,
      };
      console.log(`[minimap:feather] ${spec.regionId}: ${meta.width}x${meta.height} (${(feathered.byteLength / 1048576).toFixed(2)} MB)`);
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
