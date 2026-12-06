#!/usr/bin/env node
/**
 * Headless WoW Boss 3D Extraction, Optimization & Cloudflare R2 Upload Pipeline.
 *
 * Fetches official WoW DB2 tables + raw CASC .m2/.skin/.blp/.anim files via wago.tools
 * (with polite concurrency & local disk cache), converts each boss to a web-ready
 * animated glTF 2.0 (.glb) with WebP textures, validates every GLB, optionally uploads
 * to Cloudflare R2 (`wowcosmos-models`), and writes `src/boss-3d-manifest.js`.
 *
 * Usage:
 *   node scripts/extract-boss-models.mjs [--bosses 1636,1624] [--upload] [--write-manifest] [--base-url https://models.wowcosmos.com]
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { instanceCatalog } from '../src/instances-data.js';
import { convertBossM2ToGlb } from './wow-m2-to-glb.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

const CACHE_DIR = process.env.WOW_CASC_CACHE || '/tmp/wow-casc-cache';
const DB2_DIR = path.join(CACHE_DIR, 'db2');
const FILES_DIR = path.join(CACHE_DIR, 'files');

const DB2_TABLES = [
  'JournalEncounterCreature',
  'CreatureDisplayInfo',
  'CreatureModelData',
  'CreatureDisplayInfoGeosetData',
  'AnimationData',
];

// Phase 0 Flagship Showcase — 24 iconic raid & dungeon bosses across Classic through TWW
export const PHASE0_FLAGSHIP_BOSS_IDS = [
  // Icecrown Citadel (Wrath)
  1624, // Lord Marrowgar
  1625, // Lady Deathwhisper
  1629, // Festergut
  1630, // Rotface
  1631, // Professor Putricide
  1633, // Blood-Queen Lana'thel
  1635, // Sindragosa
  1636, // The Lich King

  // Classic Raids
  1528, // Ragnaros (Molten Core)
  1520, // Magmadar
  1524, // Baron Geddon
  1651, // Onyxia
  1536, // Nefarian
  1535, // Chromaggus
  1551, // C'Thun

  // Burning Crusade Raids
  1590, // Illidan Stormrage
  1596, // Kil'jaeden

  // Wrath & Cataclysm Raids
  1649, // Yogg-Saron
  1650, // Algalon the Observer
  198,  // Ragnaros (Firelands)

  // Modern Flagship Raids (Legion / Dragonflight / TWW)
  2031, // Argus the Unmaker
  2519, // Fyrakk the Blazing
  2602, // Queen Ansurek

  // Iconic Classic Dungeons
  368,  // Ghamoo-Ra (Blackfathom Deeps)
  444,  // Aku'mai (Blackfathom Deeps)
  91,   // Foe Reaper 5000 (Deadmines)
];

// ---------------------------------------------------------------------------
// Polite Concurrency Queue + Disk Cache
// ---------------------------------------------------------------------------

class ConcurrencyLimiter {
  constructor(limit = 3) {
    this.limit = limit;
    this.active = 0;
    this.queue = [];
  }

  run(fn) {
    return new Promise((resolve, reject) => {
      const task = async () => {
        this.active++;
        try {
          resolve(await fn());
        } catch (err) {
          reject(err);
        } finally {
          this.active--;
          if (this.queue.length > 0) this.queue.shift()();
        }
      };
      if (this.active < this.limit) task();
      else this.queue.push(task);
    });
  }
}

const cascLimiter = new ConcurrencyLimiter(2);
const inflightCASC = new Map();
let lastFetchAt = 0;

async function fetchWithRetry(url, retries = 6) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const now = Date.now();
      const waitGap = Math.max(0, 350 - (now - lastFetchAt));
      if (waitGap > 0) await new Promise((r) => setTimeout(r, waitGap));
      lastFetchAt = Date.now();

      const res = await fetch(url, {
        headers: { 'User-Agent': 'WoWCosmos-Atlas-AssetPipeline/1.0' },
      });
      if (res.status === 404) return null;
      if (res.status === 429) {
        const retryAfter = Number(res.headers.get('retry-after'));
        const delayMs = Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : Math.min(30000, 2500 * Math.pow(1.8, attempt - 1));
        if (attempt === retries) throw new Error('HTTP 429 Too Many Requests');
        console.log(`[casc] 429 rate-limited, pausing ${(delayMs / 1000).toFixed(1)}s (attempt ${attempt}/${retries})...`);
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
  return null;
}

export async function fetchCASC(fileDataId) {
  const fid = Number(fileDataId);
  if (!Number.isFinite(fid) || fid <= 0) return null;
  const cachePath = path.join(FILES_DIR, `${fid}.bin`);
  if (fs.existsSync(cachePath)) {
    const stat = fs.statSync(cachePath);
    if (stat.size > 0) return fs.readFileSync(cachePath);
  }
  if (inflightCASC.has(fid)) return inflightCASC.get(fid);

  const p = cascLimiter.run(async () => {
    const buf = await fetchWithRetry(`https://wago.tools/api/casc/${fid}?download`);
    if (buf && buf.length > 0) {
      fs.writeFileSync(cachePath, buf);
    }
    return buf;
  }).finally(() => inflightCASC.delete(fid));

  inflightCASC.set(fid, p);
  return p;
}

// ---------------------------------------------------------------------------
// DB2 CSV Loader
// ---------------------------------------------------------------------------

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') {
      field += c;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const headers = rows[0] || [];
  const out = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r.length < headers.length) continue;
    const obj = {};
    for (let j = 0; j < headers.length; j++) obj[headers[j]] = r[j];
    out.push(obj);
  }
  return out;
}

async function loadDB2Tables() {
  fs.mkdirSync(DB2_DIR, { recursive: true });
  fs.mkdirSync(FILES_DIR, { recursive: true });

  const tables = {};
  for (const name of DB2_TABLES) {
    const filePath = path.join(DB2_DIR, `${name}.csv`);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).size === 0) {
      console.log(`[db2] Downloading ${name}.csv...`);
      const buf = await fetchWithRetry(`https://wago.tools/db2/${name}/csv`);
      if (!buf) throw new Error(`Failed to download DB2 table ${name}`);
      fs.writeFileSync(filePath, buf);
    }
    tables[name] = parseCSV(fs.readFileSync(filePath, 'utf8'));
  }
  return tables;
}

// ---------------------------------------------------------------------------
// GLB Structural Integrity Verification
// ---------------------------------------------------------------------------

function verifyGlbBuffer(buf) {
  if (!buf || buf.length < 28) throw new Error('GLB buffer too small');
  const magic = buf.readUInt32LE(0);
  const version = buf.readUInt32LE(4);
  const totalLen = buf.readUInt32LE(8);
  if (magic !== 0x46546c67 || version !== 2 || totalLen !== buf.length) {
    throw new Error(`Invalid GLB header (magic=0x${magic.toString(16)}, ver=${version}, len=${totalLen}/${buf.length})`);
  }
  const jsonLen = buf.readUInt32LE(12);
  const jsonType = buf.readUInt32LE(16);
  if (jsonType !== 0x4e4f534a) throw new Error('Missing JSON chunk in GLB');
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));

  const binStart = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binStart);
  const binType = buf.readUInt32LE(binStart + 4);
  if (binType !== 0x004e4942) throw new Error('Missing BIN chunk in GLB');
  if (binStart + 8 + binLen !== buf.length) {
    throw new Error('GLB BIN chunk size mismatch');
  }
  if (!gltf.meshes || gltf.meshes.length === 0 || !gltf.meshes[0].primitives?.length) {
    throw new Error('GLB contains no mesh primitives');
  }
  for (const bv of gltf.bufferViews || []) {
    if (bv.byteOffset + bv.byteLength > binLen) {
      throw new Error(`GLB bufferView out of range (${bv.byteOffset}+${bv.byteLength} > ${binLen})`);
    }
  }
  return gltf;
}

// ---------------------------------------------------------------------------
// Cloudflare R2 Upload via Wrangler
// ---------------------------------------------------------------------------

function resolveWranglerCommand() {
  const candidates = [
    '/tmp/npm-cache-fix/_npx/d77349f55c2be1c0/node_modules/.bin/wrangler',
    '/tmp/npm-cache-fix/_npx/342fab060b92676f/node_modules/.bin/wrangler',
    '/tmp/npm-cache-fix/_npx/32026684e21afda6/node_modules/.bin/wrangler',
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return { bin: c, prefixArgs: [] };
  }
  return { bin: 'npx', prefixArgs: ['-y', 'wrangler'] };
}

async function uploadToR2(bucket, objectKey, localPath, contentType, cacheControl) {
  const { bin, prefixArgs } = resolveWranglerCommand();
  const args = [
    ...prefixArgs,
    'r2', 'object', 'put',
    `${bucket}/${objectKey}`,
    '--file', localPath,
    '--content-type', contentType,
    '--cache-control', cacheControl,
    '--remote',
  ];
  await execFileAsync(bin, args, { maxBuffer: 8 * 1024 * 1024 });
}

// ---------------------------------------------------------------------------
// Write `src/boss-3d-manifest.js`
// ---------------------------------------------------------------------------

function generateManifestModule(baseUrl, manifestEntries) {
  const sortedKeys = Object.keys(manifestEntries).sort((a, b) => Number(a) - Number(b));
  const ordered = {};
  for (const k of sortedKeys) ordered[k] = manifestEntries[k];

  return `// Auto-generated by scripts/extract-boss-models.mjs
// Live 3D boss GLB catalog hosted on Cloudflare R2 (${baseUrl}).

export const BOSS_3D_BASE_URL = ${JSON.stringify(baseUrl)};

export const BOSS_3D_MANIFEST_URL = \`\${BOSS_3D_BASE_URL}/manifest.json\`;

export const boss3DManifest = ${JSON.stringify(ordered, null, 2)};

/**
 * Resolve the 3D model metadata & full GLB URL for a journal encounter boss ID.
 * Returns null if this boss does not yet have an extracted 3D GLB model.
 *
 * @param {number|string} bossId
 */
export function getBoss3DEntry(bossId) {
  const key = String(bossId ?? '');
  const entry = boss3DManifest[key];
  if (!entry) return null;
  return {
    ...entry,
    bossId: Number(key),
    url: \`\${BOSS_3D_BASE_URL}/\${entry.file}\`,
  };
}

export function hasBoss3DModel(bossId) {
  return Boolean(boss3DManifest[String(bossId ?? '')]);
}
`;
}

// ---------------------------------------------------------------------------
// Main Pipeline
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = {
    bossIds: [...PHASE0_FLAGSHIP_BOSS_IDS],
    outDir: '/tmp/wow-boss-glbs',
    bucket: 'wowcosmos-models',
    baseUrl: 'https://models.wowcosmos.com',
    upload: false,
    writeManifest: false,
    maxTextureSize: 1024,
    webpQuality: 84,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--bosses' && argv[i + 1]) {
      opts.bossIds = argv[++i].split(',').map((s) => Number(s.trim())).filter(Number.isFinite);
    } else if (a === '--out' && argv[i + 1]) {
      opts.outDir = argv[++i];
    } else if (a === '--bucket' && argv[i + 1]) {
      opts.bucket = argv[++i];
    } else if (a === '--base-url' && argv[i + 1]) {
      opts.baseUrl = argv[++i].replace(/\/+$/, '');
    } else if (a === '--upload') {
      opts.upload = true;
    } else if (a === '--write-manifest') {
      opts.writeManifest = true;
    } else if (a === '--max-tex' && argv[i + 1]) {
      opts.maxTextureSize = Number(argv[++i]) || 1024;
    }
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  fs.mkdirSync(path.join(opts.outDir, 'bosses'), { recursive: true });

  console.log(`[pipeline] Loading DB2 tables from ${DB2_DIR}...`);
  const db2 = await loadDB2Tables();

  const jecByEncounter = new Map();
  for (const row of db2.JournalEncounterCreature) {
    const eid = Number(row.JournalEncounterID);
    if (!jecByEncounter.has(eid)) jecByEncounter.set(eid, []);
    jecByEncounter.get(eid).push(row);
  }
  const cdiMap = new Map(db2.CreatureDisplayInfo.map((r) => [Number(r.ID), r]));
  const cmdMap = new Map(db2.CreatureModelData.map((r) => [Number(r.ID), r]));
  const geosetByCdi = new Map();
  for (const row of db2.CreatureDisplayInfoGeosetData) {
    const cdiId = Number(row.CreatureDisplayInfoID);
    if (!geosetByCdi.has(cdiId)) geosetByCdi.set(cdiId, new Map());
    // CreatureDisplayInfoGeosetData.GeosetIndex is 0-indexed -> group = GeosetIndex + 1
    geosetByCdi.get(cdiId).set(Number(row.GeosetIndex) + 1, Number(row.GeosetValue));
  }

  // Look up boss display names & instances from src/instances-data.js
  const bossCatalogMeta = new Map();
  for (const inst of instanceCatalog) {
    for (const b of inst.bosses) {
      if (!bossCatalogMeta.has(b.id)) {
        bossCatalogMeta.set(b.id, {
          name: b.name,
          instanceId: inst.id,
          instanceName: inst.name,
          expansion: inst.expansion,
        });
      }
    }
  }

  const manifestEntries = {};
  const summaryRows = [];
  const failures = [];

  for (const bossId of opts.bossIds) {
    const meta = bossCatalogMeta.get(bossId);
    const creatures = (jecByEncounter.get(bossId) || [])
      .sort((a, b) => Number(a.OrderIndex) - Number(b.OrderIndex));
    const c0 = creatures[0];
    if (!c0) {
      failures.push({ bossId, reason: 'No JournalEncounterCreature entry' });
      continue;
    }

    const cdiId = Number(c0.CreatureDisplayInfoID);
    const cdi = cdiMap.get(cdiId);
    if (!cdi) {
      failures.push({ bossId, reason: `Missing CreatureDisplayInfo ${cdiId}` });
      continue;
    }
    const modelId = Number(cdi.ModelID);
    const cmd = cmdMap.get(modelId);
    if (!cmd || !Number(cmd.FileDataID)) {
      failures.push({ bossId, reason: `Missing CreatureModelData ${modelId}` });
      continue;
    }

    const bossName = meta?.name || c0.Name_lang || `Boss ${bossId}`;
    const m2FileDataId = Number(cmd.FileDataID);
    const textureVariations = [
      Number(cdi.TextureVariationFileDataID_0) || 0,
      Number(cdi.TextureVariationFileDataID_1) || 0,
      Number(cdi.TextureVariationFileDataID_2) || 0,
      Number(cdi.TextureVariationFileDataID_3) || 0,
    ];
    const geosetOverrides = geosetByCdi.get(cdiId) || new Map();

    try {
      const t0 = Date.now();
      const { glbBuffer, stats } = await convertBossM2ToGlb({
        bossId,
        bossName,
        m2FileDataId,
        textureVariations,
        geosetOverrides,
        fetchCASC,
        maxTextureSize: opts.maxTextureSize,
        webpQuality: opts.webpQuality,
      });

      verifyGlbBuffer(glbBuffer);

      const relFile = `bosses/${bossId}.glb`;
      const outPath = path.join(opts.outDir, relFile);
      fs.writeFileSync(outPath, glbBuffer);

      manifestEntries[String(bossId)] = {
        file: relFile,
        name: bossName,
        instanceId: meta?.instanceId || null,
        expansion: meta?.expansion || null,
        sizeBytes: stats.sizeBytes,
        animations: stats.animations,
        splashClip: stats.splashClip,
        splashTime: stats.splashTime,
        height: stats.height,
        radius: stats.radius,
        yOffset: stats.yOffset,
      };

      const elapsedMs = Date.now() - t0;
      const kb = (stats.sizeBytes / 1024).toFixed(1);
      console.log(
        `[ok] ${String(bossId).padStart(4)} | ${bossName.padEnd(26)} | ${kb.padStart(7)} KB | ` +
        `v=${String(stats.vertices).padStart(5)} t=${String(stats.triangles).padStart(5)} | ` +
        `tex=${stats.textures} addMat=${stats.additiveMaterials} | ` +
        `anims(${stats.animations.length})=[${stats.animations.join(',')}] | ` +
        `splash=${stats.splashClip}@${stats.splashTime}s (${elapsedMs}ms)`,
      );
      summaryRows.push(stats);
    } catch (err) {
      console.error(`[err] ${bossId} (${bossName}): ${err.message}`);
      failures.push({ bossId, bossName, reason: err.message });
    }
  }

  // Write manifest.json
  const manifestJson = {
    version: 1,
    generatedAt: new Date().toISOString(),
    baseUrl: opts.baseUrl,
    count: Object.keys(manifestEntries).length,
    bosses: manifestEntries,
  };
  const manifestJsonPath = path.join(opts.outDir, 'manifest.json');
  fs.writeFileSync(manifestJsonPath, JSON.stringify(manifestJson, null, 2));

  if (opts.writeManifest) {
    const jsPath = path.join(REPO_ROOT, 'src', 'boss-3d-manifest.js');
    fs.writeFileSync(jsPath, generateManifestModule(opts.baseUrl, manifestEntries));
    console.log(`[manifest] Wrote ${jsPath} (${manifestJson.count} bosses)`);
  }

  if (opts.upload) {
    console.log(`\n[r2] Uploading ${manifestJson.count} GLB models + manifest.json to R2 bucket '${opts.bucket}'...`);
    const uploadLimiter = new ConcurrencyLimiter(4);
    const keys = Object.keys(manifestEntries);
    await Promise.all(
      keys.map((bossId) => uploadLimiter.run(async () => {
        const entry = manifestEntries[bossId];
        const localFile = path.join(opts.outDir, entry.file);
        await uploadToR2(
          opts.bucket,
          entry.file,
          localFile,
          'model/gltf-binary',
          'public, max-age=31536000, immutable',
        );
        console.log(`[r2] Uploaded ${entry.file} (${(entry.sizeBytes / 1024).toFixed(1)} KB)`);
      })),
    );
    await uploadToR2(
      opts.bucket,
      'manifest.json',
      manifestJsonPath,
      'application/json',
      'public, max-age=300',
    );
    console.log('[r2] Uploaded manifest.json');
  }

  const totalKb = summaryRows.reduce((acc, r) => acc + r.sizeBytes, 0) / 1024;
  console.log(`\n[done] Extracted ${summaryRows.length}/${opts.bossIds.length} bosses (total ${(totalKb / 1024).toFixed(2)} MB), failures=${failures.length}`);
  if (failures.length) {
    console.log('[failures]', failures);
  }
}

main().catch((err) => {
  console.error('[fatal]', err);
  process.exit(1);
});
