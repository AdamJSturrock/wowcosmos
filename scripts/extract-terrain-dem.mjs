#!/usr/bin/env node
/**
 * Blizzard CASC Terrain DEM Extractor -> 16-bit RG-encoded Lossless WebP + Cloudflare R2.
 *
 * Scans real Blizzard CASC WDT + ADT terrain chunks (MCVT elevation + MH2O/MCLQ water)
 * for major Warcraft continents and stitches each into a 1024x1024 lossless WebP DEM:
 *   - R = floor(norm * 255)
 *   - G = floor(((norm * 255) % 1) * 255)
 *   - B = waterMask (0..255)
 *   - A = landMask  (0..255)
 *
 * Usage:
 *   node scripts/extract-terrain-dem.mjs --continents eastern-kingdoms,kalimdor,northrend,outland --upload
 *   node scripts/extract-terrain-dem.mjs --continents all --upload
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { initCASC, fetchCASC, getCASCStats } from './blizzard-casc-cdn.mjs';
import {
  TILE_SIZE,
  MAP_HALF,
  resolveMapTiles,
  parseADTRoot,
} from './casc-terrain-parser.mjs';

const execFileAsync = promisify(execFile);

const DEFAULT_OUT_DIR = '/tmp/wow-elevation';
const DEFAULT_BUCKET = 'wowcosmos-models';
const DEFAULT_BASE_URL = 'https://models.wowcosmos.com/elevation';
const DEFAULT_SIZE = 1024;
const CACHED_WRANGLER_BIN = '/tmp/npm-cache-fix/_npx/32026684e21afda6/node_modules/wrangler/bin/wrangler.js';

/**
 * Continent registry mapping Atlas regionId -> Blizzard CASC mapDir, WDT FileDataID,
 * and optional tileCrop (e.g., Outland vs Quel'Thalas/Azuremyst on expansion01).
 */
export const CONTINENTS = [
  {
    regionId: 'eastern-kingdoms',
    aliases: ['azeroth', 'ek', 'eastern-kingdoms'],
    name: 'Eastern Kingdoms',
    mapDir: 'azeroth',
    wdtFid: 775971,
  },
  {
    regionId: 'kalimdor',
    aliases: ['kalimdor', 'kal'],
    name: 'Kalimdor',
    mapDir: 'kalimdor',
    wdtFid: 782779,
  },
  {
    regionId: 'northrend',
    aliases: ['northrend', 'nr'],
    name: 'Northrend',
    mapDir: 'northrend',
    wdtFid: 822688,
  },
  {
    regionId: 'outland',
    aliases: ['outland', 'expansion01'],
    name: 'Outland',
    mapDir: 'expansion01',
    wdtFid: 828395,
    // Isolate Outland mainland (exclude Eversong Woods & Azuremyst on the same WDT)
    tileCrop: { minX: 12, maxX: 38, minY: 21, maxY: 42 },
  },
  {
    regionId: 'pandaria',
    aliases: ['pandaria', 'hawaiimainland'],
    name: 'Pandaria',
    mapDir: 'hawaiimainland',
    wdtFid: 805681,
  },
  {
    regionId: 'broken-isles',
    aliases: ['broken-isles', 'troll raid', 'brokenisles'],
    name: 'Broken Isles',
    mapDir: 'troll raid',
    wdtFid: 957721,
  },
  {
    regionId: 'dragon-isles',
    aliases: ['dragon-isles', '2444', 'dragonisles'],
    name: 'Dragon Isles',
    mapDir: '2444',
    wdtFid: 3694921,
  },
  {
    regionId: 'khaz-algar',
    aliases: ['khaz-algar', '2552', 'khazalgar', '2601'],
    name: 'Khaz Algar',
    mapDir: '2552',
    wdtFid: 4540695,
  },
  {
    regionId: 'kul-tiras',
    aliases: ['kul-tiras', 'kultiras'],
    name: 'Kul Tiras',
    mapDir: 'kultiras',
    wdtFid: 1433921,
  },
  {
    regionId: 'zandalar',
    aliases: ['zandalar'],
    name: 'Zandalar',
    mapDir: 'zandalar',
    wdtFid: 1436413,
  },
  {
    regionId: 'draenor',
    aliases: ['draenor'],
    name: 'Draenor',
    mapDir: 'draenor',
    wdtFid: 842315,
  },
  {
    regionId: 'quelthalas',
    aliases: ['quelthalas', 'eversong', 'silvermoon'],
    name: "Quel'Thalas",
    mapDir: 'expansion01',
    wdtFid: 828395,
    tileCrop: { minX: 40, maxX: 53, minY: 6, maxY: 22 },
  },
  {
    regionId: 'emerald-dream',
    aliases: ['emerald-dream', '2548', 'emeralddream'],
    name: 'Emerald Dream',
    mapDir: '2548',
    wdtFid: 4540375,
  },
  {
    regionId: 'karesh',
    aliases: ['karesh', '2738'],
    name: "K'aresh",
    mapDir: '2738',
    wdtFid: 5665807,
  },
  {
    regionId: 'harandar',
    aliases: ['harandar', '2694'],
    name: 'Harandar',
    mapDir: '2694',
    wdtFid: 5413167,
  },
  {
    regionId: 'predacea',
    aliases: ['predacea', 'voidstorm', '2771'],
    name: 'Voidstorm (Predacea)',
    mapDir: '2771',
    wdtFid: 5803806,
  },
  {
    regionId: 'krokuun',
    aliases: ['krokuun', 'argus-krokuun'],
    name: 'Krokuun (Argus)',
    mapDir: 'argus 1',
    wdtFid: 1516755,
    tileCrop: { minX: 24, maxX: 30, minY: 26, maxY: 31 },
  },
  {
    regionId: 'eredath-macaree',
    aliases: ['eredath', 'macaree', 'eredath-macaree'],
    name: 'Eredath (Argus)',
    mapDir: 'argus 1',
    wdtFid: 1516755,
    tileCrop: { minX: 9, maxX: 15, minY: 17, maxY: 23 },
  },
  {
    regionId: 'antoran-wastes',
    aliases: ['antoran-wastes', 'antoran'],
    name: 'Antoran Wastes (Argus)',
    mapDir: 'argus 1',
    wdtFid: 1516755,
    tileCrop: { minX: 10, maxX: 16, minY: 34, maxY: 40 },
  },
  {
    regionId: 'mardum',
    aliases: ['mardum', 'mardumscenario'],
    name: 'Mardum',
    mapDir: 'mardumscenario',
    wdtFid: 1263825,
  },
  {
    regionId: 'deepholm',
    aliases: ['deepholm', 'deephome'],
    name: 'Deepholm',
    mapDir: 'deephome',
    wdtFid: 816934,
  },
  {
    regionId: 'nazjatar',
    aliases: ['nazjatar'],
    name: 'Nazjatar',
    mapDir: 'nazjatar',
    wdtFid: 1574136,
    tileCrop: { minX: 27, maxX: 36, minY: 23, maxY: 33 },
  },
  {
    regionId: 'darkmoon-island',
    aliases: ['darkmoon', 'darkmoon-island'],
    name: 'Darkmoon Island',
    mapDir: 'darkmoonfaire',
    wdtFid: 780357,
  },
  {
    regionId: 'the-wandering-isle',
    aliases: ['wandering-isle', 'the-wandering-isle'],
    name: 'The Wandering Isle',
    mapDir: '2794',
    wdtFid: 5974962,
  },
  {
    regionId: 'bastion',
    aliases: ['bastion'],
    name: 'Bastion (Shadowlands)',
    mapDir: '2222',
    wdtFid: 2852007,
    tileCrop: { minX: 34, maxX: 47, minY: 33, maxY: 42 },
  },
  {
    regionId: 'maldraxxus',
    aliases: ['maldraxxus'],
    name: 'Maldraxxus (Shadowlands)',
    mapDir: '2222',
    wdtFid: 2852007,
    tileCrop: { minX: 30, maxX: 43, minY: 22, maxY: 31 },
  },
  {
    regionId: 'ardenweald',
    aliases: ['ardenweald'],
    name: 'Ardenweald (Shadowlands)',
    mapDir: '2222',
    wdtFid: 2852007,
    tileCrop: { minX: 23, maxX: 37, minY: 40, maxY: 50 },
  },
  {
    regionId: 'revendreth',
    aliases: ['revendreth'],
    name: 'Revendreth (Shadowlands)',
    mapDir: '2222',
    wdtFid: 2852007,
    tileCrop: { minX: 14, maxX: 25, minY: 32, maxY: 40 },
  },
  {
    regionId: 'the-maw',
    aliases: ['the-maw', 'maw'],
    name: 'The Maw (Shadowlands)',
    mapDir: '2222',
    wdtFid: 2852007,
    tileCrop: { minX: 15, maxX: 24, minY: 21, maxY: 27 },
  },
  {
    regionId: 'zereth-mortis',
    aliases: ['zereth-mortis', '2374'],
    name: 'Zereth Mortis (Shadowlands)',
    mapDir: '2374',
    wdtFid: 3546386,
  },
];

// ---------------------------------------------------------------------------
// Fast Cloudflare R2 Direct REST Uploader (with Wrangler CLI fallback)
// ---------------------------------------------------------------------------

const r2Auth = { token: null, accountId: null, expiresAt: 0, ready: false };

function readWranglerOAuthToken() {
  const candidates = [
    path.join(os.homedir(), 'Library/Preferences/.wrangler/config/default.toml'),
    path.join(os.homedir(), '.config/.wrangler/config/default.toml'),
  ];
  for (const p of candidates) {
    if (!fs.existsSync(p)) continue;
    const txt = fs.readFileSync(p, 'utf8');
    const tok = txt.match(/oauth_token\s*=\s*"([^"]+)"/)?.[1];
    const exp = txt.match(/expiration_time\s*=\s*"([^"]+)"/)?.[1];
    if (tok) {
      return { token: tok, expiresAt: exp ? Date.parse(exp) : Date.now() + 1800_000 };
    }
  }
  return null;
}

async function runWranglerCli(args) {
  if (fs.existsSync(CACHED_WRANGLER_BIN)) {
    return execFileAsync(process.execPath, [CACHED_WRANGLER_BIN, ...args], { maxBuffer: 8 * 1024 * 1024 });
  }
  return execFileAsync('npx', ['-y', 'wrangler', ...args], { maxBuffer: 8 * 1024 * 1024 });
}

async function ensureR2Auth(forceRefresh = false) {
  if (!forceRefresh && r2Auth.ready && r2Auth.token && Date.now() < r2Auth.expiresAt - 120_000) {
    return true;
  }
  let creds = readWranglerOAuthToken();
  if (!creds || Date.now() >= creds.expiresAt - 120_000 || forceRefresh) {
    try {
      await runWranglerCli(['whoami']);
      creds = readWranglerOAuthToken();
    } catch { /* ignore */ }
  }
  if (!creds?.token) return false;
  r2Auth.token = creds.token;
  r2Auth.expiresAt = creds.expiresAt;
  if (!r2Auth.accountId) {
    const res = await fetch('https://api.cloudflare.com/client/v4/accounts', {
      headers: { Authorization: `Bearer ${r2Auth.token}` },
    });
    if (!res.ok) return false;
    const json = await res.json();
    r2Auth.accountId = json.result?.[0]?.id || null;
  }
  r2Auth.ready = Boolean(r2Auth.token && r2Auth.accountId);
  return r2Auth.ready;
}

export async function uploadToR2(bucket, objectKey, localPath, contentType, cacheControl, retries = 4) {
  const body = fs.readFileSync(localPath);
  const canRest = await ensureR2Auth();
  if (canRest) {
    const encodedKey = objectKey.split('/').map(encodeURIComponent).join('/');
    const url = `https://api.cloudflare.com/client/v4/accounts/${r2Auth.accountId}/r2/buckets/${encodeURIComponent(bucket)}/objects/${encodedKey}`;
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${r2Auth.token}`,
            'Content-Type': contentType,
            'Cache-Control': cacheControl,
          },
          body,
        });
        if (res.status === 401 && attempt === 1) {
          await ensureR2Auth(true);
          continue;
        }
        if (res.ok) return;
        const txt = await res.text().catch(() => '');
        if (attempt === retries) throw new Error(`R2 PUT ${objectKey} HTTP ${res.status}: ${txt.slice(0, 180)}`);
      } catch (err) {
        if (attempt === retries) throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
    return;
  }

  await runWranglerCli([
    'r2', 'object', 'put',
    `${bucket}/${objectKey}`,
    '--file', localPath,
    '--content-type', contentType,
    '--cache-control', cacheControl,
    '--remote',
  ]);
}

// ---------------------------------------------------------------------------
// Continent DEM Extraction
// ---------------------------------------------------------------------------

/**
 * Downsample each ADT's 129x129 grid into a compact 33x33 per-tile elevation & water
 * summary so memory stays tiny (~5 MB per continent) while keeping >1024x1024 effective
 * detail across 30-50 tile continents.
 */
const TILE_SAMPLE_RES = 33; // 32 cells + 1 edge (stride 4 over 129x129)

function compactTileGrid(parsedAdt) {
  const heights = new Float32Array(TILE_SAMPLE_RES * TILE_SAMPLE_RES);
  const water = new Uint8Array(TILE_SAMPLE_RES * TILE_SAMPLE_RES);
  const srcH = parsedAdt.heightGrid129;
  const srcW = parsedAdt.waterGrid129;

  for (let y = 0; y < TILE_SAMPLE_RES; y++) {
    const sy = Math.min(128, y * 4);
    for (let x = 0; x < TILE_SAMPLE_RES; x++) {
      const sx = Math.min(128, x * 4);
      const si = sy * 129 + sx;
      const di = y * TILE_SAMPLE_RES + x;
      heights[di] = srcH[si];
      water[di] = srcW[si];
    }
  }
  return { heights, water, minZ: parsedAdt.minZ, maxZ: parsedAdt.maxZ, hasWater: parsedAdt.hasWater };
}

function sampleCompactGrid(tileData, fx, fy) {
  const x = Math.max(0, Math.min(TILE_SAMPLE_RES - 1, fx * (TILE_SAMPLE_RES - 1)));
  const y = Math.max(0, Math.min(TILE_SAMPLE_RES - 1, fy * (TILE_SAMPLE_RES - 1)));
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(TILE_SAMPLE_RES - 1, x0 + 1);
  const y1 = Math.min(TILE_SAMPLE_RES - 1, y0 + 1);
  const tx = x - x0;
  const ty = y - y0;

  const h = tileData.heights;
  const i00 = y0 * TILE_SAMPLE_RES + x0;
  const i10 = y0 * TILE_SAMPLE_RES + x1;
  const i01 = y1 * TILE_SAMPLE_RES + x0;
  const i11 = y1 * TILE_SAMPLE_RES + x1;

  const h00 = h[i00];
  const h10 = h[i10];
  const h01 = h[i01];
  const h11 = h[i11];

  let height = NaN;
  if (Number.isFinite(h00) && Number.isFinite(h10) && Number.isFinite(h01) && Number.isFinite(h11)) {
    height = (h00 * (1 - tx) + h10 * tx) * (1 - ty) + (h01 * (1 - tx) + h11 * tx) * ty;
  } else {
    let sum = 0;
    let cnt = 0;
    if (Number.isFinite(h00)) { sum += h00; cnt++; }
    if (Number.isFinite(h10)) { sum += h10; cnt++; }
    if (Number.isFinite(h01)) { sum += h01; cnt++; }
    if (Number.isFinite(h11)) { sum += h11; cnt++; }
    if (cnt > 0) height = sum / cnt;
  }

  const w = tileData.water;
  const waterVal = (w[i00] * (1 - tx) + w[i10] * tx) * (1 - ty) + (w[i01] * (1 - tx) + w[i11] * tx) * ty;
  return { height, waterVal };
}

function withTimeout(promise, ms = 12000) {
  let timer;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise((resolve) => {
      timer = setTimeout(() => resolve(null), ms);
    }),
  ]);
}

async function extractContinentDEM(spec, opts) {
  const t0 = Date.now();
  const wdt = await resolveMapTiles(spec.mapDir, { wdtFid: spec.wdtFid, fetchCASC });
  let tiles = wdt.tileList;

  if (spec.tileCrop) {
    const c = spec.tileCrop;
    tiles = tiles.filter((t) => t.tx >= c.minX && t.tx <= c.maxX && t.ty >= c.minY && t.ty <= c.maxY);
  }

  if (tiles.length === 0) {
    throw new Error(`No ADT tiles found for ${spec.regionId} (${spec.mapDir})`);
  }

  console.log(`[dem] ${spec.regionId} (${spec.mapDir}): fetching ${tiles.length} ADT tiles (concurrency=${opts.concurrency})...`);

  const parsedTiles = new Map();
  let fetched = 0;
  let failed = 0;
  let waterTiles = 0;
  let rawMinZ = Infinity;
  let rawMaxZ = -Infinity;

  let minX = 64;
  let maxX = -1;
  let minY = 64;
  let maxY = -1;

  const queue = [...tiles];
  const workers = Array.from({ length: opts.concurrency }, async () => {
    while (queue.length > 0) {
      const tile = queue.shift();
      try {
        const buf = await withTimeout(fetchCASC(tile.rootADT, { allowWagoFallback: false }), 12000);
        if (!buf || buf.length < 32) {
          failed++;
          continue;
        }
        const parsed = parseADTRoot(buf);
        if (parsed.validChunks === 0) {
          failed++;
          continue;
        }
        const compact = compactTileGrid(parsed);
        parsedTiles.set(`${tile.tx}_${tile.ty}`, compact);
        if (compact.hasWater) waterTiles++;
        if (compact.minZ < rawMinZ) rawMinZ = compact.minZ;
        if (compact.maxZ > rawMaxZ) rawMaxZ = compact.maxZ;
        if (tile.tx < minX) minX = tile.tx;
        if (tile.tx > maxX) maxX = tile.tx;
        if (tile.ty < minY) minY = tile.ty;
        if (tile.ty > maxY) maxY = tile.ty;
        fetched++;
        if (fetched % 250 === 0) {
          console.log(`[dem]   ${spec.regionId}: ${fetched}/${tiles.length} ADTs (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
        }
      } catch {
        failed++;
      }
    }
  });
  await Promise.all(workers);

  if (parsedTiles.size === 0) {
    throw new Error(`Failed to parse any ADT tiles for ${spec.regionId}`);
  }

  const size = opts.size;
  const spanX = maxX - minX + 1;
  const spanY = maxY - minY + 1;

  // First pass: sample heights, water mask, and land mask across the 1024x1024 output grid
  const heightBuf = new Float32Array(size * size);
  const waterBuf = new Uint8Array(size * size);
  const landBuf = new Uint8Array(size * size);
  const validSamples = [];

  for (let py = 0; py < size; py++) {
    const tyFloat = minY + ((py + 0.5) / size) * spanY;
    const ty = Math.min(maxY, Math.floor(tyFloat));
    const fy = tyFloat - ty;

    for (let px = 0; px < size; px++) {
      const txFloat = minX + ((px + 0.5) / size) * spanX;
      const tx = Math.min(maxX, Math.floor(txFloat));
      const fx = txFloat - tx;

      const idx = py * size + px;
      const tileData = parsedTiles.get(`${tx}_${ty}`);
      if (!tileData) {
        heightBuf[idx] = NaN;
        continue;
      }

      const { height, waterVal } = sampleCompactGrid(tileData, fx, fy);
      if (!Number.isFinite(height)) {
        heightBuf[idx] = NaN;
        continue;
      }

      heightBuf[idx] = height;
      waterBuf[idx] = Math.max(0, Math.min(255, Math.round(waterVal)));
      landBuf[idx] = 255;
      if ((idx & 7) === 0) validSamples.push(height);
    }
  }

  // Compute robust elevation bounds (trim isolated -2000/+4000 underground/skybox artifacts)
  validSamples.sort((a, b) => a - b);
  const pLow = validSamples[Math.floor(validSamples.length * 0.001)] ?? rawMinZ;
  const pHigh = validSamples[Math.min(validSamples.length - 1, Math.floor(validSamples.length * 0.9995))] ?? rawMaxZ;
  const minZ = Math.max(-500, Math.min(rawMinZ < -500 ? pLow : rawMinZ, pLow));
  const maxZ = Math.max(minZ + 10, Math.min(3500, rawMaxZ > 3500 ? pHigh : rawMaxZ));
  const zRange = maxZ - minZ;

  // Encode 16-bit RG height + B waterMask + A landMask
  const rgba = Buffer.allocUnsafe(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const o = i * 4;
    if (landBuf[i] === 0) {
      rgba[o] = 0;
      rgba[o + 1] = 0;
      rgba[o + 2] = 0;
      rgba[o + 3] = 0;
      continue;
    }
    const norm = Math.max(0, Math.min(1, (heightBuf[i] - minZ) / zRange));
    const scaled = norm * 255;
    const r = Math.min(255, Math.floor(scaled));
    const g = Math.min(255, Math.floor((scaled - r) * 255));
    rgba[o] = r;
    rgba[o + 1] = g;
    rgba[o + 2] = waterBuf[i];
    rgba[o + 3] = landBuf[i];
  }

  fs.mkdirSync(opts.outDir, { recursive: true });
  const outPath = path.join(opts.outDir, `${spec.regionId}.webp`);
  const webpBuf = await sharp(rgba, { raw: { width: size, height: size, channels: 4 } })
    .webp({ lossless: true, effort: 4 })
    .toBuffer();
  fs.writeFileSync(outPath, webpBuf);

  const worldBounds = {
    northX: MAP_HALF - minY * TILE_SIZE,
    southX: MAP_HALF - (maxY + 1) * TILE_SIZE,
    westY: MAP_HALF - minX * TILE_SIZE,
    eastY: MAP_HALF - (maxX + 1) * TILE_SIZE,
  };

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(
    `[dem:ok] ${spec.regionId.padEnd(18)} tiles=${parsedTiles.size}/${tiles.length} ` +
    `bounds=(${minX}..${maxX}, ${minY}..${maxY}) Z=[${minZ.toFixed(1)}, ${maxZ.toFixed(1)}] ` +
    `${(webpBuf.byteLength / 1024).toFixed(1)} KB (${elapsed}s)`,
  );

  return {
    regionId: spec.regionId,
    name: spec.name,
    mapDir: spec.mapDir,
    wdtFid: wdt.wdtFid || spec.wdtFid,
    file: `elevation/${spec.regionId}.webp`,
    url: `${opts.baseUrl}/${spec.regionId}.webp`,
    outPath,
    width: size,
    height: size,
    minZ: Number(minZ.toFixed(2)),
    maxZ: Number(maxZ.toFixed(2)),
    rawMinZ: Number(rawMinZ.toFixed(2)),
    rawMaxZ: Number(rawMaxZ.toFixed(2)),
    tilesParsed: parsedTiles.size,
    tilesTotal: tiles.length,
    tilesFailed: failed,
    waterTiles,
    tileBounds: { minX, maxX, minY, maxY },
    worldBounds: {
      northX: Number(worldBounds.northX.toFixed(2)),
      southX: Number(worldBounds.southX.toFixed(2)),
      westY: Number(worldBounds.westY.toFixed(2)),
      eastY: Number(worldBounds.eastY.toFixed(2)),
    },
    sizeBytes: webpBuf.byteLength,
  };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = {
    continents: ['eastern-kingdoms', 'kalimdor', 'northrend', 'outland'],
    outDir: DEFAULT_OUT_DIR,
    bucket: DEFAULT_BUCKET,
    baseUrl: DEFAULT_BASE_URL,
    size: DEFAULT_SIZE,
    concurrency: 28,
    upload: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--upload') opts.upload = true;
    else if (a === '--continents' && argv[i + 1]) {
      const raw = argv[++i];
      if (raw === 'all') {
        opts.continents = CONTINENTS.map((c) => c.regionId);
      } else {
        opts.continents = raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      }
    } else if (a === '--out' && argv[i + 1]) opts.outDir = argv[++i];
    else if (a === '--bucket' && argv[i + 1]) opts.bucket = argv[++i];
    else if (a === '--size' && argv[i + 1]) opts.size = Math.max(256, Math.min(2048, Number(argv[++i]) || DEFAULT_SIZE));
    else if (a === '--concurrency' && argv[i + 1]) opts.concurrency = Math.max(4, Math.min(48, Number(argv[++i]) || 28));
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node scripts/extract-terrain-dem.mjs [--continents eastern-kingdoms,kalimdor,northrend,outland|all] [--size 1024] [--upload]');
      process.exit(0);
    }
  }
  return opts;
}

function resolveSelectedContinents(names) {
  const selected = [];
  const seen = new Set();
  for (const raw of names) {
    const match = CONTINENTS.find((c) => c.regionId === raw || c.aliases.includes(raw));
    if (!match) {
      console.warn(`[dem] Unknown continent "${raw}", skipping.`);
      continue;
    }
    if (!seen.has(match.regionId)) {
      seen.add(match.regionId);
      selected.push(match);
    }
  }
  return selected;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const specs = resolveSelectedContinents(opts.continents);
  if (specs.length === 0) {
    console.error('No valid continents selected.');
    process.exit(1);
  }

  fs.mkdirSync(opts.outDir, { recursive: true });
  await initCASC();

  // Merge with existing local manifest if present so incremental runs preserve prior continents
  const manifestPath = path.join(opts.outDir, 'manifest.json');
  let existingRegions = {};
  if (fs.existsSync(manifestPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      if (prev && typeof prev.regions === 'object') existingRegions = prev.regions;
    } catch { /* ignore */ }
  }

  const results = [];
  for (const spec of specs) {
    const res = await extractContinentDEM(spec, opts);
    results.push(res);
    const { outPath: _omit, ...entry } = res;
    existingRegions[res.regionId] = entry;
  }

  const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    baseUrl: `${opts.baseUrl}/`,
    encoding: {
      format: 'webp-lossless-rg16',
      width: opts.size,
      height: opts.size,
      channels: {
        r: 'heightHigh: floor(norm * 255)',
        g: 'heightLow: floor(((norm * 255) % 1) * 255)',
        b: 'waterMask: 0..255',
        a: 'landMask: 0..255',
      },
      decodeFormula: 'z = minZ + ((r + g / 255) / 255) * (maxZ - minZ)',
    },
    count: Object.keys(existingRegions).length,
    regions: existingRegions,
  };

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`[dem] Wrote ${manifestPath} (${manifest.count} continents)`);

  if (opts.upload && results.length > 0) {
    console.log(`[r2] Uploading ${results.length} DEM WebPs + elevation/manifest.json to ${opts.bucket}...`);
    for (const res of results) {
      await uploadToR2(
        opts.bucket,
        res.file,
        res.outPath,
        'image/webp',
        'public, max-age=31536000, immutable',
      );
      console.log(`[r2:ok] ${res.url}`);
    }
    await uploadToR2(
      opts.bucket,
      'elevation/manifest.json',
      manifestPath,
      'application/json',
      'public, max-age=300',
    );
    console.log(`[r2:ok] ${opts.baseUrl}/manifest.json`);
  }

  console.log('[casc-stats]', getCASCStats());
  process.exit(0);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error('[fatal]', err);
    process.exit(1);
  });
}
