#!/usr/bin/env node
/**
 * Authentic Blizzard Warcraft Chamber Backdrops Pipeline.
 *
 * Extracts Blizzard's official Encounter Journal chamber paintings
 * (`interface/encounterjournal/ui-ej-background-*.blp`) and clean widescreen
 * environment paintings (`interface/glues/loadingscreens/*.blp`) directly from
 * Blizzard CASC CDN, auto-crops power-of-2 padding / letterboxing, grades them
 * with subtle depth-of-field softness + radial vignette at 1280x720 WebP, and
 * uploads them to Cloudflare R2 (`wowcosmos-models/backdrops/*.webp`).
 *
 * Usage:
 *   node scripts/extract-chamber-backdrops.mjs --upload
 *   node scripts/extract-chamber-backdrops.mjs --force --upload
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { initCASC, fetchCASC, getCASCStats } from './blizzard-casc-cdn.mjs';
import { decodeBLP2 } from './wow-m2-to-glb.mjs';

const execFileAsync = promisify(execFile);

const TARGET_WIDTH = 1280;
const TARGET_HEIGHT = 720;
const WEBP_QUALITY = 84;
const DEFAULT_OUT_DIR = '/tmp/wow-chamber-backdrops';
const DEFAULT_BUCKET = 'wowcosmos-models';
const DEFAULT_BASE_URL = 'https://models.wowcosmos.com/backdrops';
const CACHED_WRANGLER_BIN = '/tmp/npm-cache-fix/_npx/32026684e21afda6/node_modules/wrangler/bin/wrangler.js';

/**
 * Curated 36 Blizzard Warcraft Chamber Backdrops (verified logo-free, character-free CASC BLPs).
 */
export const BACKDROP_SOURCES = [
  // Classic & Burning Crusade
  { id: 'molten-core', fid: 1396460, sourcePath: 'interface/encounterjournal/ui-ej-background-moltencore.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },
  { id: 'blackwing-lair', fid: 1396454, sourcePath: 'interface/encounterjournal/ui-ej-background-blackwinglair.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.06 },
  { id: 'ahnqiraj', fid: 1396467, sourcePath: 'interface/encounterjournal/ui-ej-background-templeofahnqiraj.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },
  { id: 'naxxramas', fid: 1396461, sourcePath: 'interface/encounterjournal/ui-ej-background-naxxramas.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },
  { id: 'karazhan', fid: 1537279, sourcePath: 'interface/encounterjournal/ui-ej-background-returntokarazhan.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.06 },
  { id: 'black-temple', fid: 1396453, sourcePath: 'interface/encounterjournal/ui-ej-background-blacktemple.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },
  { id: 'tempest-keep', fid: 608179, sourcePath: 'interface/encounterjournal/ui-ej-background-tempestkeep.blp', kind: 'ej', blur: 1.3, brightness: 0.82, saturation: 1.06 },
  { id: 'sunwell', fid: 1396466, sourcePath: 'interface/encounterjournal/ui-ej-background-sunwellplateau.blp', kind: 'ej', blur: 1.3, brightness: 0.84, saturation: 1.08 },
  { id: 'dark-portal', fid: 6213071, sourcePath: 'interface/glues/loadingscreens/loadscreen_classic_tainted_scar.blp', kind: 'ls', blur: 1.2, brightness: 0.88, saturation: 1.08, cropTop: 56, cropBottom: 12 },

  // Wrath & Cataclysm
  { id: 'ulduar', fid: 1396469, sourcePath: 'interface/encounterjournal/ui-ej-background-ulduar.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.06 },
  { id: 'icecrown', fid: 1396457, sourcePath: 'interface/encounterjournal/ui-ej-background-icecrowncitadel.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },
  { id: 'firelands', fid: 522337, sourcePath: 'interface/encounterjournal/ui-ej-background-firelands1.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },
  { id: 'dragon-soul', fid: 571738, sourcePath: 'interface/encounterjournal/ui-ej-background-dragonsoul.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },

  // Pandaria & Draenor
  { id: 'pandaria', fid: 828450, sourcePath: 'interface/encounterjournal/ui-ej-background-thunderkingraid.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.06 },
  { id: 'hellfire-citadel', fid: 1135117, sourcePath: 'interface/encounterjournal/ui-ej-background-hellfireraid.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },

  // Legion & Battle for Azeroth
  { id: 'nighthold', fid: 1450571, sourcePath: 'interface/encounterjournal/ui-ej-background-thenighthold.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },
  { id: 'tomb-of-sargeras', fid: 1616104, sourcePath: 'interface/encounterjournal/ui-ej-background-tombofsargeras.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },
  { id: 'argus', fid: 1718200, sourcePath: 'interface/encounterjournal/ui-ej-background-antorus.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },
  { id: 'zuldazar', fid: 2482731, sourcePath: 'interface/encounterjournal/ui-ej-background-battleofdazaralor.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.06 },
  { id: 'nazjatar', fid: 3025318, sourcePath: 'interface/encounterjournal/ui-ej-background-eternalpalace.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },
  { id: 'nyalotha', fid: 3221462, sourcePath: 'interface/encounterjournal/ui-ej-background-nyalotha.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },

  // Shadowlands & Dragonflight
  { id: 'castle-nathria', fid: 3759896, sourcePath: 'interface/encounterjournal/ui-ej-background-castlenathria.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },
  { id: 'maw', fid: 4182018, sourcePath: 'interface/encounterjournal/ui-ej-background-sanctumofdomination.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },
  { id: 'sepulcher', fid: 4423751, sourcePath: 'interface/encounterjournal/ui-ej-background-sepulcherofthefirstones.blp', kind: 'ej', blur: 1.3, brightness: 0.84, saturation: 1.06 },
  { id: 'dragon-isles', fid: 4742828, sourcePath: 'interface/encounterjournal/ui-ej-background-vaultoftheincarnates.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.06 },
  { id: 'emerald-dream', fid: 5409260, sourcePath: 'interface/encounterjournal/ui-ej-background-emeralddream.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },

  // The War Within & Midnight
  { id: 'nerubar', fid: 5912532, sourcePath: 'interface/encounterjournal/ui-ej-background-nerubarpalace.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },
  { id: 'hallowfall', fid: 5779652, sourcePath: 'interface/glues/loadingscreens/expansion10/main/loadscreen_thedawnbreakerdungeon.blp', kind: 'ls', blur: 1.15, brightness: 0.86, saturation: 1.06 },
  { id: 'undermine', fid: 6392587, sourcePath: 'interface/glues/loadingscreens/expansion10/main/loadscreen_zone_undermine.blp', kind: 'ls', blur: 1.15, brightness: 0.88, saturation: 1.08 },
  { id: 'voidstorm', fid: 7507132, sourcePath: 'interface/encounterjournal/ui-ej-background-voidspire.blp', kind: 'ej', blur: 1.3, brightness: 0.86, saturation: 1.08 },

  // Capitals & Cosmic
  { id: 'stormwind', fid: 7377860, sourcePath: 'interface/glues/loadingscreens/expansion10/main/loadscreen_housing_elwynnforest.blp', kind: 'ls', blur: 1.15, brightness: 0.84, saturation: 1.04 },
  { id: 'orgrimmar', fid: 7490877, sourcePath: 'interface/glues/loadingscreens/expansion10/main/loadscreen_housing_ogrimmar.blp', kind: 'ls', blur: 1.15, brightness: 0.86, saturation: 1.06, cropTop: 270, cropBottom: 270 },
  { id: 'dalaran', fid: 7963775, sourcePath: 'interface/glues/loadingscreens/camelot160/main/loadscreen_camelot_dalaran.blp', kind: 'ls', blur: 1.15, brightness: 0.86, saturation: 1.08 },
  { id: 'silvermoon', fid: 7478452, sourcePath: 'interface/encounterjournal/ui-ej-background-magistersterrace-midnight.blp', kind: 'ej', blur: 1.3, brightness: 0.84, saturation: 1.06 },
  { id: 'silithus', fid: 8572851, sourcePath: 'interface/glues/loadingscreens/expansion11/main/loadscreen_theworldcore_8572851.blp', kind: 'ls', blur: 1.15, brightness: 0.86, saturation: 1.08 },
  { id: 'twisting-nether', fid: 6918681, sourcePath: 'interface/glues/loadingscreens/expansion10/main/loadscreen_zone_karesh.blp', kind: 'ls', blur: 1.15, brightness: 0.88, saturation: 1.08 },
];

/**
 * Auto-detect non-black / non-transparent painted artwork bounds so power-of-2
 * EJ padding and letterboxed loading screens are cropped cleanly.
 */
function findContentBounds(width, height, rgba, spec) {
  const rowMean = (y) => {
    let sum = 0;
    const rowBase = y * width * 4;
    for (let x = 0; x < width; x++) {
      const o = rowBase + x * 4;
      const a = rgba[o + 3] / 255;
      sum += ((rgba[o] + rgba[o + 1] + rgba[o + 2]) / 3) * a;
    }
    return sum / width;
  };

  const colMean = (x, y0, y1) => {
    let sum = 0;
    const n = Math.max(1, y1 - y0 + 1);
    for (let y = y0; y <= y1; y++) {
      const o = (y * width + x) * 4;
      const a = rgba[o + 3] / 255;
      sum += ((rgba[o] + rgba[o + 1] + rgba[o + 2]) / 3) * a;
    }
    return sum / n;
  };

  // Threshold slightly higher for EJ backgrounds to trim dark soft border fade
  const threshold = spec.kind === 'ej' ? 12 : 10;
  let minY = 0;
  while (minY < height - 1 && rowMean(minY) < threshold) minY++;
  let maxY = height - 1;
  while (maxY > minY && rowMean(maxY) < threshold) maxY--;
  let minX = 0;
  while (minX < width - 1 && colMean(minX, minY, maxY) < threshold) minX++;
  let maxX = width - 1;
  while (maxX > minX && colMean(maxX, minY, maxY) < threshold) maxX--;

  // Apply explicit safety trims for EJ vignette margins or framed loading screens
  const padX = spec.kind === 'ej' ? 10 : 4;
  const padY = spec.kind === 'ej' ? 10 : 4;
  minX = Math.min(maxX - 16, minX + padX + (spec.cropLeft || 0));
  maxX = Math.max(minX + 16, maxX - padX - (spec.cropRight || 0));
  minY = Math.min(maxY - 16, minY + padY + (spec.cropTop || 0));
  maxY = Math.max(minY + 16, maxY - padY - (spec.cropBottom || 0));

  return {
    left: Math.max(0, minX),
    top: Math.max(0, minY),
    width: Math.max(1, Math.min(width - Math.max(0, minX), maxX - minX + 1)),
    height: Math.max(1, Math.min(height - Math.max(0, minY), maxY - minY + 1)),
  };
}

/**
 * Create a smooth radial edge vignette + subtle bottom floor grounding gradient
 * so 3D models pop forward cleanly against authentic Warcraft paintings.
 */
function buildAtmosphereOverlaySvg(width, height) {
  return Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="vig" cx="50%" cy="46%" r="68%" fx="50%" fy="46%">
          <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
          <stop offset="58%" stop-color="#05070c" stop-opacity="0.16"/>
          <stop offset="86%" stop-color="#05070c" stop-opacity="0.48"/>
          <stop offset="100%" stop-color="#04050a" stop-opacity="0.72"/>
        </radialGradient>
        <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#04060b" stop-opacity="0.22"/>
          <stop offset="22%" stop-color="#04060b" stop-opacity="0"/>
          <stop offset="72%" stop-color="#04060b" stop-opacity="0"/>
          <stop offset="100%" stop-color="#04060b" stop-opacity="0.46"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#vig)"/>
      <rect width="100%" height="100%" fill="url(#floor)"/>
    </svg>`,
  );
}

const VIGNETTE_SVG = buildAtmosphereOverlaySvg(TARGET_WIDTH, TARGET_HEIGHT);

async function processBackdrop(spec, outDir, force = false) {
  const outPath = path.join(outDir, `${spec.id}.webp`);
  if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 4096) {
    return {
      id: spec.id,
      fid: spec.fid,
      sourcePath: spec.sourcePath,
      outPath,
      sizeBytes: fs.statSync(outPath).size,
      cached: true,
    };
  }

  const blpBuf = await fetchCASC(spec.fid);
  if (!blpBuf) {
    throw new Error(`Failed to fetch BLP FileDataID ${spec.fid} (${spec.sourcePath})`);
  }

  const { width, height, rgba } = decodeBLP2(blpBuf);
  const bounds = findContentBounds(width, height, rgba, spec);

  const webpBuf = await sharp(Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength), {
    raw: { width, height, channels: 4 },
  })
    .extract(bounds)
    .resize(TARGET_WIDTH, TARGET_HEIGHT, {
      fit: 'cover',
      position: 'center',
      kernel: sharp.kernel.lanczos3,
    })
    .blur(spec.blur ?? 1.2)
    .modulate({
      brightness: spec.brightness ?? 0.86,
      saturation: spec.saturation ?? 1.06,
    })
    .composite([{ input: VIGNETTE_SVG, blend: 'over' }])
    .webp({ quality: WEBP_QUALITY, effort: 5 })
    .toBuffer();

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, webpBuf);

  return {
    id: spec.id,
    fid: spec.fid,
    sourcePath: spec.sourcePath,
    rawSize: `${width}x${height}`,
    cropSize: `${bounds.width}x${bounds.height}`,
    outPath,
    sizeBytes: webpBuf.byteLength,
    cached: false,
  };
}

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

async function uploadToR2(bucket, objectKey, localPath, contentType, cacheControl, retries = 4) {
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

function parseArgs(argv) {
  const opts = {
    outDir: DEFAULT_OUT_DIR,
    bucket: DEFAULT_BUCKET,
    baseUrl: DEFAULT_BASE_URL,
    upload: false,
    force: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--upload') opts.upload = true;
    else if (a === '--force') opts.force = true;
    else if (a === '--out' && argv[i + 1]) opts.outDir = argv[++i];
    else if (a === '--bucket' && argv[i + 1]) opts.bucket = argv[++i];
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  fs.mkdirSync(opts.outDir, { recursive: true });

  console.log(`[backdrops] Initializing Blizzard CASC CDN for ${BACKDROP_SOURCES.length} Warcraft chamber backdrops...`);
  await initCASC();

  const results = [];
  const failures = [];
  for (const spec of BACKDROP_SOURCES) {
    try {
      const t0 = Date.now();
      const res = await processBackdrop(spec, opts.outDir, opts.force);
      results.push(res);
      console.log(
        `[backdrop:ok] ${spec.id.padEnd(20)} fid=${String(spec.fid).padStart(7)} ` +
        `${(res.sizeBytes / 1024).toFixed(1).padStart(6)} KB ` +
        `${res.rawSize ? `${res.rawSize} -> ${res.cropSize}` : '(cached)'} (${Date.now() - t0}ms)`,
      );
    } catch (err) {
      failures.push({ id: spec.id, fid: spec.fid, reason: err.message });
      console.error(`[backdrop:err] ${spec.id}: ${err.message}`);
    }
  }

  const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    baseUrl: `${opts.baseUrl}/`,
    dimensions: { width: TARGET_WIDTH, height: TARGET_HEIGHT },
    count: results.length,
    backdrops: Object.fromEntries(
      results.map((r) => [
        r.id,
        {
          file: `backdrops/${r.id}.webp`,
          url: `${opts.baseUrl}/${r.id}.webp`,
          fileDataId: r.fid,
          sourcePath: r.sourcePath,
          sizeBytes: r.sizeBytes,
          width: TARGET_WIDTH,
          height: TARGET_HEIGHT,
        },
      ]),
    ),
  };

  const manifestPath = path.join(opts.outDir, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`[backdrops] Wrote ${manifestPath} (${results.length} backdrops, failures=${failures.length})`);

  if (opts.upload && results.length > 0) {
    console.log(`[r2] Uploading ${results.length} WebP backdrops + backdrops/manifest.json to ${opts.bucket}...`);
    let uploaded = 0;
    const queue = [...results];
    const workers = Array.from({ length: 8 }, async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        await uploadToR2(
          opts.bucket,
          `backdrops/${item.id}.webp`,
          item.outPath,
          'image/webp',
          'public, max-age=31536000, immutable',
        );
        uploaded++;
      }
    });
    await Promise.all(workers);
    await uploadToR2(opts.bucket, 'backdrops/manifest.json', manifestPath, 'application/json', 'public, max-age=300');
    console.log(`[r2] Uploaded ${uploaded} WebP backdrops + backdrops/manifest.json`);
  }

  console.log('[casc-stats]', getCASCStats());
  if (failures.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error('[fatal]', err);
  process.exit(1);
});
