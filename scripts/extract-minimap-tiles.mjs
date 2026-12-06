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
  const o = { listfile: '/tmp/wow-minimaps/listfile.csv', out: '/tmp/wow-minimaps/out', tile: 64, continents: null, upload: false, concurrency: 12 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--listfile') o.listfile = argv[++i];
    else if (a === '--out') o.out = argv[++i];
    else if (a === '--tile') o.tile = Number(argv[++i]) || 64;
    else if (a === '--continents') o.continents = argv[++i].split(',');
    else if (a === '--concurrency') o.concurrency = Number(argv[++i]) || 12;
    else if (a === '--upload') o.upload = true;
  }
  return o;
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
  const file = `${spec.regionId}-minimap.webp`;
  const outPath = path.join(opts.out, file);
  await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(composites).webp({ quality: 82, alphaQuality: 90, effort: 4 }).toFile(outPath);
  console.log(`[minimap] ${spec.regionId}: ${composites.length}/${spanX * spanY} tiles -> ${width}x${height} (${(fs.statSync(outPath).size / 1048576).toFixed(1)} MB)`);
  return { file: `elevation/${file}`, url: `${BASE}/${file}`, width, height, tiles: composites.length, tileSize: T };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  fs.mkdirSync(opts.out, { recursive: true });
  const live = await (await fetch(`${BASE}/manifest.json`)).json();
  fs.writeFileSync(path.join(opts.out, 'manifest.backup.json'), JSON.stringify(live, null, 2));
  const specs = CONTINENTS.filter(c => live.regions[c.regionId] && (!opts.continents || opts.continents.includes(c.regionId)));
  const index = loadMinimapIndex(opts.listfile, specs.map(s => s.mapDir));
  await initCASC();
  for (const spec of specs) {
    const entry = live.regions[spec.regionId];
    const tiles = index.get(spec.mapDir.toLowerCase());
    if (!tiles?.size) { console.warn(`[minimap] no listfile tiles for ${spec.mapDir}`); continue; }
    try {
      entry.minimap = await buildRegion(spec, entry.tileBounds, tiles, opts);
    } catch (e) { console.warn(`[minimap] ${spec.regionId} failed: ${e.message}`); }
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
