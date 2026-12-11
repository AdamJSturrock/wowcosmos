#!/usr/bin/env node
/**
 * Sharded 3D Catalog Extraction & Cloudflare R2 Pipeline
 *
 * Scales the WoWCosmos 3D Model Viewer from ~1,200 models to 6,500+ models by
 * extracting Blizzard's complete DB2 catalogs into CDI-deduplicated GLBs and
 * lazy-loaded per-category R2 JSON shards:
 *
 *   - world-bosses : All Retail Journal World Bosses & Delve Nemeses + Classic/TBC outdoor bosses
 *   - artifacts    : All 36 Legion Artifact Weapons + all ~216 Appearance Sets (including Mage Tower & Druid Forms)
 *   - mounts       : All Collectible Mounts (Mount.csv + MountXDisplay.csv)
 *   - pets         : All Battle Pets & Companions (BattlePetSpecies.csv + Creature.csv)
 *   - rares        : All Client-DB2 Rare & Rare-Elite Mobs (Creature.csv Classification 2 & 4)
 *
 * Usage:
 *   node scripts/extract-catalog-shards.mjs --shards world-bosses,artifacts --upload
 *   node scripts/extract-catalog-shards.mjs --shards mounts --upload --concurrency 8
 *   node scripts/extract-catalog-shards.mjs --shards pets --upload --concurrency 8
 *   node scripts/extract-catalog-shards.mjs --shards rares --upload --concurrency 8
 *   node scripts/extract-catalog-shards.mjs --shards all --upload --concurrency 8
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { initCASC, fetchCASC, getCASCStats } from './blizzard-casc-cdn.mjs';
import { convertBossM2ToGlb } from './wow-m2-to-glb.mjs';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { showcaseRowKey } from '../src/model-catalog-counts.js';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

const CACHE_DIR = process.env.WOW_CASC_CACHE || '/tmp/wow-casc-cache';
const DB2_DIR = path.join(CACHE_DIR, 'db2');
const SHARD_DATA_DIR = path.join(REPO_ROOT, 'data', 'catalog-shards');

const REQUIRED_DB2_TABLES = [
  'JournalEncounter',
  'JournalInstance',
  'JournalEncounterCreature',
  'Creature',
  'CreatureDisplayInfo',
  'CreatureModelData',
  'CreatureDisplayInfoGeosetData',
  'CreatureDisplayInfoExtra',
  'CreatureDisplayInfoOption',
  'ChrCustomizationOption',
  'ChrCustomizationElement',
  'ChrCustomizationGeoset',
  'ChrCustomizationMaterial',
  'ChrModel',
  'ChrRaceXChrModel',
  'ChrModelTextureLayer',
  'NpcModelItemSlotDisplayInfo',
  'ItemDisplayInfo',
  'ItemDisplayInfoMaterialRes',
  'ModelFileData',
  'ComponentModelFileData',
  'HelmetGeosetData',
  'TextureFileData',
  'Mount',
  'MountXDisplay',
  'BattlePetSpecies',
  'Artifact',
  'ArtifactAppearanceSet',
  'ArtifactAppearance',
  'ChrSpecialization',
  'Item',
  'ItemSearchName',
  'ItemModifiedAppearance',
  'ItemAppearance',
];

const WORLD_BOSS_JOURNAL_INSTANCES = {
  322:  { expansion: 'mists', zone: 'Pandaria', lighting: 'gold', backdrop: 'pandaria' },
  557:  { expansion: 'warlords', zone: 'Draenor', lighting: 'ember', backdrop: 'hellfire-citadel' },
  822:  { expansion: 'legion', zone: 'Broken Isles', lighting: 'fel', backdrop: 'tomb-of-sargeras' },
  959:  { expansion: 'legion', zone: 'Argus Invasion Points', lighting: 'fel', backdrop: 'argus' },
  1028: { expansion: 'battle-for-azeroth', zone: 'Kul Tiras & Zandalar', lighting: 'void', backdrop: 'zuldazar' },
  1192: { expansion: 'shadowlands', zone: 'Shadowlands', lighting: 'frost', backdrop: 'maw' },
  1205: { expansion: 'dragonflight', zone: 'Dragon Isles', lighting: 'ember', backdrop: 'dragon-isles' },
  1278: { expansion: 'the-war-within', zone: 'Khaz Algar', lighting: 'void', backdrop: 'hallowfall' },
  1310: { expansion: 'the-war-within', zone: "Zekvir's Lair (Delve Nemesis)", lighting: 'void', backdrop: 'nerubar' },
  1312: { expansion: 'midnight', zone: "Quel'Thalas (Midnight)", lighting: 'void', backdrop: 'voidstorm' },
};

// Classic / TBC / TWW outdoor world bosses & delve nemeses not covered by JournalInstance
const EXTRA_WORLD_BOSSES = [
  { slug: 'wb-classic-emeriss', name: 'Emeriss (Dragon of Nightmare)', cdiId: 19260, expansion: 'classic', zone: 'Duskwood / Emerald Dream', lighting: 'fel', backdrop: 'emerald-dream' },
  { slug: 'wb-classic-lethon', name: 'Lethon (Dragon of Nightmare)', cdiId: 21006, expansion: 'classic', zone: 'Hinterlands / Emerald Dream', lighting: 'fel', backdrop: 'emerald-dream' },
  { slug: 'wb-classic-taerar', name: 'Taerar (Dragon of Nightmare)', cdiId: 23746, expansion: 'classic', zone: 'Ashenvale / Emerald Dream', lighting: 'fel', backdrop: 'emerald-dream' },
  { slug: 'wb-tbc-kruul', name: 'Highlord Kruul', cdiId: 73968, expansion: 'burning-crusade', zone: 'Blasted Lands / Broken Shore', lighting: 'fel', backdrop: 'dark-portal' },
  { slug: 'wb-tww-underpin', name: 'The Underpin (Delve Nemesis)', cdiId: 127300, expansion: 'the-war-within', zone: 'Demolition Dome (Undermine)', lighting: 'gold', backdrop: 'undermine' },
];

const PET_FAMILY_NAMES = [
  'Humanoid', 'Dragonkin', 'Flying', 'Undead', 'Critter',
  'Magic', 'Elemental', 'Beast', 'Aquatic', 'Mechanical',
];

const MOUNT_SOURCE_LABELS = {
  0: 'Drop',
  1: 'Quest',
  2: 'Vendor',
  3: 'Profession',
  4: 'Pet / Companion',
  5: 'Achievement',
  6: 'World Event',
  7: 'Promotion',
  8: 'Trading Card Game',
  9: 'Shop / Store',
  10: 'Discovery',
  11: 'Trading Post',
};

const CLASS_NAMES = {
  1: 'Warrior',
  2: 'Paladin',
  3: 'Hunter',
  4: 'Rogue',
  5: 'Priest',
  6: 'Death Knight',
  7: 'Shaman',
  8: 'Mage',
  9: 'Warlock',
  10: 'Monk',
  11: 'Druid',
  12: 'Demon Hunter',
  13: 'Evoker',
};

const JUNK_NAME_RE = /\b(PH|DNT|NYI|UNUSED|TEST|TEMPLATE|DEPRECATED|DEBUG|PLACEHOLDER)\b|\[PH\]|\[DNT\]|\(PH\)|\(DNT\)|\(Test\)|^\s*$/i;

// ---------------------------------------------------------------------------
// Concurrency Limiter & CSV Loader
// ---------------------------------------------------------------------------

class ConcurrencyLimiter {
  constructor(limit = 6) {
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

async function fetchDb2WithRetry(url, retries = 5) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'WoWCosmos-Atlas-AssetPipeline/2.0' } });
      if (res.status === 404) return null;
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 2000 * attempt));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  return null;
}

async function loadDB2Tables() {
  fs.mkdirSync(DB2_DIR, { recursive: true });
  const tables = {};
  for (const name of REQUIRED_DB2_TABLES) {
    const filePath = path.join(DB2_DIR, `${name}.csv`);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).size === 0) {
      console.log(`[db2] Downloading ${name}.csv...`);
      const buf = await fetchDb2WithRetry(`https://wago.tools/db2/${name}/csv`);
      if (!buf) throw new Error(`Failed to download ${name}`);
      fs.writeFileSync(filePath, buf);
      await new Promise((r) => setTimeout(r, 200));
    }
    tables[name] = parseCSV(fs.readFileSync(filePath, 'utf8'));
  }
  return tables;
}

// ---------------------------------------------------------------------------
// Fast Cloudflare R2 Direct REST Uploader
// ---------------------------------------------------------------------------

const r2Auth = { token: null, accountId: null, expiresAt: 0, ready: false };
const CACHED_WRANGLER_BIN = '/tmp/npm-cache-fix/_npx/32026684e21afda6/node_modules/wrangler/bin/wrangler.js';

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
    if (tok) return { token: tok, expiresAt: exp ? Date.parse(exp) : Date.now() + 1800_000 };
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
  if (!forceRefresh && r2Auth.ready && r2Auth.token && Date.now() < r2Auth.expiresAt - 120_000) return true;
  let creds = readWranglerOAuthToken();
  if (!creds || Date.now() >= creds.expiresAt - 120_000 || forceRefresh) {
    try {
      await runWranglerCli(['whoami']);
      creds = readWranglerOAuthToken();
    } catch { /* keep existing */ }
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

async function uploadToR2(bucket, objectKey, localPath, contentType, cacheControl, retries = 7) {
  const body = fs.readFileSync(localPath);
  const canRest = await ensureR2Auth();
  if (!canRest) throw new Error('R2 auth unavailable');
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
      if (res.status === 401 && attempt <= 2) {
        await ensureR2Auth(true);
        continue;
      }
      if (res.ok) return;
      const txt = await res.text().catch(() => '');
      if (res.status === 429 || res.status >= 500) {
        const retryAfter = Number(res.headers.get('retry-after')) || 0;
        const waitMs = Math.max(retryAfter * 1000, Math.min(20_000, 1200 * Math.pow(1.8, attempt - 1)));
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
      }
      if (attempt === retries) throw new Error(`R2 PUT ${objectKey} HTTP ${res.status}: ${txt.slice(0, 140)}`);
    } catch (err) {
      if (attempt === retries) throw err;
    }
    await new Promise((r) => setTimeout(r, 600 * attempt));
  }
}

function queueR2GlbUpload(ctx, relFile, outPath, sizeBytes) {
  if (!ctx.opts.upload || ctx.uploadedCache[relFile] === sizeBytes || ctx.queuedUploadKeys.has(relFile)) {
    return;
  }
  ctx.queuedUploadKeys.add(relFile);
  const p = ctx.uploadLimiter.run(async () => {
    await uploadToR2(ctx.opts.bucket, relFile, outPath, 'model/gltf-binary', 'public, max-age=31536000, immutable');
    ctx.uploadedCache[relFile] = sizeBytes;
  }).catch((err) => {
    ctx.queuedUploadKeys.delete(relFile);
    ctx.uploadErrors.push({ key: relFile, reason: err?.message || String(err) });
  });
  ctx.pendingUploads.push(p);
}

// ---------------------------------------------------------------------------
// DB2 Indexing & Humanoid Equipment Resolver (matches extract-boss-models.mjs)
// ---------------------------------------------------------------------------

function buildDb2Indexes(db2) {
  const jecByEncounter = new Map();
  for (const r of db2.JournalEncounterCreature) {
    const eid = Number(r.JournalEncounterID);
    if (!jecByEncounter.has(eid)) jecByEncounter.set(eid, []);
    jecByEncounter.get(eid).push(r);
  }

  const cdiMap = new Map(db2.CreatureDisplayInfo.map((r) => [Number(r.ID), r]));
  const cmdMap = new Map(db2.CreatureModelData.map((r) => [Number(r.ID), r]));
  const cmdByFid = new Map();
  for (const r of db2.CreatureModelData) {
    const fid = Number(r.FileDataID);
    if (fid && !cmdByFid.has(fid)) cmdByFid.set(fid, r);
  }
  const cdieMap = new Map(db2.CreatureDisplayInfoExtra.map((r) => [Number(r.ID), r]));
  const idiMap = new Map(db2.ItemDisplayInfo.map((r) => [Number(r.ID), r]));
  const creatureMap = new Map(db2.Creature.map((r) => [Number(r.ID), r]));
  const itemMap = new Map(db2.Item.map((r) => [Number(r.ID), r]));
  const iaMap = new Map(db2.ItemAppearance.map((r) => [Number(r.ID), r]));
  const specMap = new Map(db2.ChrSpecialization.map((r) => [Number(r.ID), r]));

  const geosetByCdi = new Map();
  for (const r of db2.CreatureDisplayInfoGeosetData) {
    const cdiId = Number(r.CreatureDisplayInfoID);
    if (!geosetByCdi.has(cdiId)) geosetByCdi.set(cdiId, new Map());
    geosetByCdi.get(cdiId).set(Number(r.GeosetIndex) + 1, Number(r.GeosetValue));
  }

  const npcItemsByModel = new Map();
  for (const r of db2.NpcModelItemSlotDisplayInfo) {
    const mid = Number(r.NpcModelID);
    if (!npcItemsByModel.has(mid)) npcItemsByModel.set(mid, []);
    npcItemsByModel.get(mid).push(r);
  }

  const tfdByMat = new Map();
  for (const r of db2.TextureFileData) {
    const matId = Number(r.MaterialResourcesID);
    const fid = Number(r.FileDataID);
    const usage = Number(r.UsageType);
    if (!matId || !fid) continue;
    const ex = tfdByMat.get(matId);
    if (!ex || (usage === 0 && ex.usage !== 0)) tfdByMat.set(matId, { fid, usage });
  }

  const mfdByRes = new Map();
  for (const r of db2.ModelFileData) {
    const resId = Number(r.ModelResourcesID);
    const fid = Number(r.FileDataID);
    if (!resId || !fid) continue;
    if (!mfdByRes.has(resId)) mfdByRes.set(resId, []);
    mfdByRes.get(resId).push(fid);
  }

  const cmfdMap = new Map();
  for (const r of db2.ComponentModelFileData || []) {
    const fid = Number(r.ID);
    if (!fid) continue;
    cmfdMap.set(fid, {
      raceId: Number(r.RaceID) || 0,
      genderIndex: Number(r.GenderIndex),
      classId: Number(r.ClassID) || 0,
      positionIndex: Number(r.PositionIndex),
    });
  }

  const helmetHideByVis = new Map();
  for (const r of db2.HelmetGeosetData || []) {
    const visId = Number(r.HelmetGeosetVisDataID);
    const hideGroup = Number(r.HideGeosetGroup);
    if (!visId || Number.isNaN(hideGroup)) continue;
    if (!helmetHideByVis.has(visId)) helmetHideByVis.set(visId, []);
    helmetHideByVis.get(visId).push({ raceId: Number(r.RaceID) || 0, hideGroup });
  }

  const cdioByExt = new Map();
  for (const r of db2.CreatureDisplayInfoOption || []) {
    const extId = Number(r.CreatureDisplayInfoExtraID);
    if (!extId) continue;
    if (!cdioByExt.has(extId)) cdioByExt.set(extId, []);
    cdioByExt.get(extId).push({
      optionId: Number(r.ChrCustomizationOptionID) || 0,
      choiceId: Number(r.ChrCustomizationChoiceID) || 0,
    });
  }

  const custOptModel = new Map();
  for (const r of db2.ChrCustomizationOption || []) {
    const id = Number(r.ID);
    if (id) custOptModel.set(id, Number(r.ChrModelID) || 0);
  }

  const elemByChoice = new Map();
  for (const r of db2.ChrCustomizationElement || []) {
    const cid = Number(r.ChrCustomizationChoiceID);
    if (!cid) continue;
    if (!elemByChoice.has(cid)) elemByChoice.set(cid, []);
    elemByChoice.get(cid).push({
      relatedChoiceId: Number(r.RelatedChrCustomizationChoiceID) || 0,
      geosetId: Number(r.ChrCustomizationGeosetID) || 0,
      materialId: Number(r.ChrCustomizationMaterialID) || 0,
    });
  }

  const custGeoMap = new Map();
  for (const r of db2.ChrCustomizationGeoset || []) {
    const id = Number(r.ID);
    if (id) custGeoMap.set(id, { group: Number(r.GeosetType), value: Number(r.GeosetID) });
  }

  const custMatMap = new Map();
  for (const r of db2.ChrCustomizationMaterial || []) {
    const id = Number(r.ID);
    if (id) custMatMap.set(id, { targetId: Number(r.ChrModelTextureTargetID) || 0, matResId: Number(r.MaterialResourcesID) || 0 });
  }

  const chrModelMap = new Map();
  for (const r of db2.ChrModel || []) {
    const id = Number(r.ID);
    if (!id) continue;
    const displayId = Number(r.DisplayID) || 0;
    const cdiRow = displayId ? cdiMap.get(displayId) : null;
    const cmdRow = cdiRow ? cmdMap.get(Number(cdiRow.ModelID)) : null;
    chrModelMap.set(id, {
      id,
      sex: Number(r.Sex) || 0,
      displayId,
      m2Fid: cmdRow ? Number(cmdRow.FileDataID) || 0 : 0,
      layoutId: Number(r.CharComponentTextureLayoutID) || 0,
    });
  }

  const chrModelsByRaceSex = new Map();
  for (const r of db2.ChrRaceXChrModel || []) {
    const cm = chrModelMap.get(Number(r.ChrModelID));
    if (!cm) continue;
    const key = `${Number(r.ChrRacesID)}:${cm.sex}`;
    if (!chrModelsByRaceSex.has(key)) chrModelsByRaceSex.set(key, []);
    chrModelsByRaceSex.get(key).push(cm);
  }

  const imaByItem = new Map();
  for (const r of db2.ItemModifiedAppearance) {
    const itemId = Number(r.ItemID);
    if (!imaByItem.has(itemId)) imaByItem.set(itemId, new Map());
    imaByItem.get(itemId).set(Number(r.ItemAppearanceModifierID), Number(r.ItemAppearanceID));
  }

  const mountDisplays = new Map();
  for (const r of db2.MountXDisplay) {
    const mid = Number(r.MountID);
    const cdiId = Number(r.CreatureDisplayInfoID);
    if (!mid || !cdiId) continue;
    if (!mountDisplays.has(mid)) mountDisplays.set(mid, []);
    mountDisplays.get(mid).push(cdiId);
  }

  return {
    jecByEncounter,
    cdiMap,
    cmdMap,
    cmdByFid,
    cdieMap,
    idiMap,
    creatureMap,
    itemMap,
    iaMap,
    specMap,
    geosetByCdi,
    npcItemsByModel,
    tfdByMat,
    mfdByRes,
    cmfdMap,
    helmetHideByVis,
    cdioByExt,
    custOptModel,
    elemByChoice,
    custGeoMap,
    custMatMap,
    chrModelMap,
    chrModelsByRaceSex,
    imaByItem,
    mountDisplays,
  };
}

function pickComponentModelFid(fids, raceId, genderIndex, cmfdMap, posIndex = null) {
  if (!fids || !fids.length) return 0;
  if (fids.length === 1) return fids[0];
  let best = fids[0];
  let bestScore = -1;
  for (const fid of fids) {
    const meta = cmfdMap.get(fid);
    if (!meta) continue;
    let score = 0;
    if (posIndex !== null && meta.positionIndex === posIndex) score += 100;
    if (meta.raceId === raceId) score += 40;
    else if (meta.raceId === 1) score += 5;
    if (meta.genderIndex === genderIndex) score += 20;
    if (score > bestScore) {
      bestScore = score;
      best = fid;
    }
  }
  return best;
}

function resolveHumanoidInfo(cdi, idx, m2FileDataId = 0) {
  const extId = Number(cdi.ExtendedDisplayInfoID) || 0;
  if (!extId) return null;
  const cdie = idx.cdieMap.get(extId);
  if (!cdie) return null;

  const raceId = Number(cdie.DisplayRaceID) || 1;
  const gender = Number(cdie.DisplaySexID) || 0;
  const bakedSkinFid = Number(cdie.HDBakeMaterialResourcesID) || Number(cdie.BakeMaterialResourcesID) || 0;

  const equipmentGeosets = new Map();
  const customizationGeosets = new Map();
  const attachments = [];
  let capeTextureFid = 0;
  let hairTextureFid = 0;
  let skinTextureFid = 0;
  let faceTextureFid = 0;

  const rawOpts = idx.cdioByExt.get(extId) || [];
  if (rawOpts.length > 0) {
    let targetChrModelId = 0;
    const candidates = idx.chrModelsByRaceSex.get(`${raceId}:${gender}`) || [];
    if (m2FileDataId) {
      const exact = candidates.find((c) => c.m2Fid === m2FileDataId);
      if (exact) targetChrModelId = exact.id;
    }
    if (!targetChrModelId && candidates.length) targetChrModelId = candidates[0].id;

    const chosenIds = new Set();
    for (const o of rawOpts) {
      const optModel = idx.custOptModel.get(o.optionId) || 0;
      if (targetChrModelId && optModel && optModel !== targetChrModelId) continue;
      if (o.choiceId) chosenIds.add(o.choiceId);
    }

    for (const cid of chosenIds) {
      for (const el of idx.elemByChoice.get(cid) || []) {
        if (el.relatedChoiceId && !chosenIds.has(el.relatedChoiceId)) continue;
        if (el.geosetId) {
          const g = idx.custGeoMap.get(el.geosetId);
          if (g && g.group >= 0) customizationGeosets.set(g.group, g.value);
        }
        if (el.materialId) {
          const m = idx.custMatMap.get(el.materialId);
          const fid = m ? (idx.tfdByMat.get(m.matResId)?.fid || 0) : 0;
          if (fid) {
            if (m.targetId === 1 && !skinTextureFid) skinTextureFid = fid;
            else if (m.targetId === 2 && !faceTextureFid) faceTextureFid = fid;
            else if (m.targetId === 6 && !hairTextureFid) hairTextureFid = fid;
          }
        }
      }
    }
  }

  const slotItems = idx.npcItemsByModel.get(extId) || [];
  for (const si of slotItems) {
    const slot = Number(si.ItemSlot);
    const idi = idx.idiMap.get(Number(si.ItemDisplayInfoID));
    if (!idi) continue;
    const g0 = Number(idi.GeosetGroup_0) || 0;
    const g1 = Number(idi.GeosetGroup_1) || 0;
    const g2 = Number(idi.GeosetGroup_2) || 0;

    if (slot === 0) {
      const mRes = Number(idi.ModelResourcesID_0) || 0;
      const matRes = Number(idi.ModelMaterialResourcesID_0) || 0;
      const mFid = pickComponentModelFid(idx.mfdByRes.get(mRes), raceId, gender, idx.cmfdMap);
      const tFid = idx.tfdByMat.get(matRes)?.fid || 0;
      if (mFid) attachments.push({ attachmentId: 11, modelFid: mFid, textureFid: tFid, label: 'Helm' });
      const visId = gender === 1 ? Number(idi.HelmetGeosetVis_1) : Number(idi.HelmetGeosetVis_0);
      if (visId) {
        for (const h of idx.helmetHideByVis.get(visId) || []) {
          if (h.raceId === 0 || h.raceId === raceId) equipmentGeosets.set(h.hideGroup, 0);
        }
      }
    } else if (slot === 1) {
      const m0 = pickComponentModelFid(idx.mfdByRes.get(Number(idi.ModelResourcesID_0) || 0), raceId, gender, idx.cmfdMap, 0);
      const m1 = pickComponentModelFid(idx.mfdByRes.get(Number(idi.ModelResourcesID_1) || 0), raceId, gender, idx.cmfdMap, 1);
      const t0 = idx.tfdByMat.get(Number(idi.ModelMaterialResourcesID_0) || 0)?.fid || 0;
      const t1 = idx.tfdByMat.get(Number(idi.ModelMaterialResourcesID_1) || 0)?.fid || t0;
      if (m0) attachments.push({ attachmentId: 6, modelFid: m0, textureFid: t0, label: 'ShoulderL' });
      if (m1) attachments.push({ attachmentId: 5, modelFid: m1, textureFid: t1, label: 'ShoulderR' });
    } else if (slot === 3) {
      if (g0) equipmentGeosets.set(8, g0 + 1);
      if (g1) equipmentGeosets.set(10, g1 + 1);
      if (g2) equipmentGeosets.set(13, g2 + 1);
    } else if (slot === 4) {
      if (g0) equipmentGeosets.set(18, g0 + 1);
    } else if (slot === 5) {
      if (g0) equipmentGeosets.set(11, g0 + 1);
      if (g1) equipmentGeosets.set(9, g1 + 1);
      if (g2) equipmentGeosets.set(13, g2 + 1);
    } else if (slot === 6) {
      if (g0) equipmentGeosets.set(5, g0 + 1);
      if (g1) equipmentGeosets.set(20, g1 + 1);
    } else if (slot === 8) {
      if (g0) equipmentGeosets.set(4, g0 + 1);
    } else if (slot === 10) {
      if (g0) equipmentGeosets.set(15, g0 + 1);
      const t0 = idx.tfdByMat.get(Number(idi.ModelMaterialResourcesID_0) || 0)?.fid || 0;
      if (t0) capeTextureFid = t0;
    } else if (slot === 11 || slot === 12) {
      const mFid = (idx.mfdByRes.get(Number(idi.ModelResourcesID_0) || 0) || [])[0] || 0;
      const tFid = idx.tfdByMat.get(Number(idi.ModelMaterialResourcesID_0) || 0)?.fid || 0;
      if (mFid) {
        attachments.push({
          attachmentId: slot === 11 ? 1 : 2,
          modelFid: mFid,
          textureFid: tFid,
          label: slot === 11 ? 'MainHand' : 'OffHand',
        });
      }
    }
  }

  return {
    extId,
    bakedSkinFid,
    capeTextureFid,
    hairTextureFid,
    skinTextureFid,
    faceTextureFid,
    equipmentGeosets,
    customizationGeosets,
    attachments,
  };
}

function verifyGlbBuffer(buf) {
  if (!buf || buf.length < 24 || buf.readUInt32LE(0) !== 0x46546c67) {
    throw new Error('Invalid GLB header');
  }
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const totalPrims = (gltf.meshes || []).reduce((s, m) => s + (m.primitives?.length || 0), 0);
  if (totalPrims === 0) throw new Error('Empty GLB (0 primitives)');
  return gltf;
}

function calibrateDimensions(rawHeight, rawRadius, cdiId, m2Fid, idx) {
  const cdi = cdiId ? idx.cdiMap.get(Number(cdiId)) : null;
  const cmd = cdi
    ? idx.cmdMap.get(Number(cdi.ModelID))
    : (m2Fid ? idx.cmdByFid.get(Number(m2Fid)) : null);
  const s1 = Number(cdi?.CreatureModelScale) > 0 ? Number(cdi.CreatureModelScale) : 1;
  const s2 = Number(cmd?.ModelScale) > 0 ? Number(cmd.ModelScale) : 1;
  const scale = Math.min(12, Math.max(0.1, s1 * s2));
  const baseH = Number(rawHeight) > 0 ? Number(rawHeight) : 1.0;
  const baseR = Number(rawRadius) > 0 ? Number(rawRadius) : baseH * 0.6;
  return {
    height: Number((baseH * scale).toFixed(3)),
    radius: Number((baseR * scale).toFixed(3)),
  };
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

// ---------------------------------------------------------------------------
// Deduplicated CDI & Item M2 Extractors with Persistent Cache
// ---------------------------------------------------------------------------

function loadJsonSafe(fp, fallback = {}) {
  if (!fs.existsSync(fp)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(fp, 'utf8'));
  } catch {
    return fallback;
  }
}

function saveJsonSafe(fp, data) {
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  fs.writeFileSync(fp, JSON.stringify(data));
}

async function extractCdiToGlb({
  cdiId,
  labelName,
  idx,
  ctx,
  maxTextureSize,
}) {
  const { outDir, cdiMetaCache, opts } = ctx;
  const key = String(cdiId);
  const relFile = `catalog/cdi/${cdiId}.glb`;
  const outPath = path.join(outDir, relFile);

  const cached = cdiMetaCache[key];
  if (cached && !opts.force && fs.existsSync(outPath) && fs.statSync(outPath).size === cached.sizeBytes) {
    queueR2GlbUpload(ctx, relFile, outPath, cached.sizeBytes);
    return { ...cached, file: relFile, reused: true };
  }

  const cdi = idx.cdiMap.get(Number(cdiId));
  if (!cdi) throw new Error(`Missing CDI ${cdiId}`);
  const cmd = idx.cmdMap.get(Number(cdi.ModelID));
  const m2FileDataId = Number(cmd?.FileDataID) || 0;
  if (!m2FileDataId) throw new Error(`Missing CMD M2 for CDI ${cdiId}`);

  const textureVariations = [
    Number(cdi.TextureVariationFileDataID_0) || 0,
    Number(cdi.TextureVariationFileDataID_1) || 0,
    Number(cdi.TextureVariationFileDataID_2) || 0,
    Number(cdi.TextureVariationFileDataID_3) || 0,
  ];
  const geosetOverrides = idx.geosetByCdi.get(Number(cdiId)) || new Map();
  const humanoidInfo = resolveHumanoidInfo(cdi, idx, m2FileDataId);

  const { glbBuffer, stats } = await convertBossM2ToGlb({
    bossId: cdiId,
    bossName: labelName,
    m2FileDataId,
    textureVariations,
    geosetOverrides,
    humanoidInfo,
    fetchCASC,
    maxTextureSize: maxTextureSize || opts.maxTextureSize,
    webpQuality: opts.webpQuality,
  });

  verifyGlbBuffer(glbBuffer);
  if ((stats.triangles || 0) < 4) throw new Error(`Degenerate mesh (${stats.triangles} tris)`);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, glbBuffer);

  const cal = calibrateDimensions(stats.height, stats.radius, cdiId, m2FileDataId, idx);
  const meta = {
    sizeBytes: glbBuffer.length,
    animations: stats.animations || [],
    splashClip: stats.splashClip || 'Stand',
    splashTime: stats.splashTime ?? 0.5,
    height: cal.height,
    radius: cal.radius,
    yOffset: 0,
    cdiId: Number(cdiId),
    m2FileDataId,
  };
  if ((stats.m2Emitters || 0) > 0) meta.m2Emitters = stats.m2Emitters;

  cdiMetaCache[key] = meta;
  queueR2GlbUpload(ctx, relFile, outPath, meta.sizeBytes);

  return { ...meta, file: relFile, reused: false };
}

async function extractWeaponM2ToGlb({
  relFile,
  labelName,
  m2FileDataId,
  textureFid,
  ctx,
}) {
  if (!ctx.weaponInFlight) ctx.weaponInFlight = new Map();
  if (ctx.weaponInFlight.has(relFile)) {
    return ctx.weaponInFlight.get(relFile);
  }
  const promise = (async () => {
    const { outDir, weaponMetaCache, opts } = ctx;
    const outPath = path.join(outDir, relFile);
    const cached = weaponMetaCache[relFile];
    if (cached && !opts.force && fs.existsSync(outPath) && fs.statSync(outPath).size === cached.sizeBytes) {
      queueR2GlbUpload(ctx, relFile, outPath, cached.sizeBytes);
      return { ...cached, file: relFile, reused: true };
    }

    const textureVariations = textureFid ? [textureFid, 0, 0, 0] : [];
    const { glbBuffer, stats } = await convertBossM2ToGlb({
      bossId: relFile,
      bossName: labelName,
      m2FileDataId,
      textureVariations,
      uprightWeapon: true,
      fetchCASC,
      maxTextureSize: 1024,
      webpQuality: 85,
    });

    verifyGlbBuffer(glbBuffer);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, glbBuffer);

    const meta = {
      sizeBytes: glbBuffer.length,
      animations: stats.animations || [],
      splashClip: stats.splashClip || 'Stand',
      splashTime: stats.splashTime ?? 0.5,
      height: Number((stats.height || 1.8).toFixed(3)),
      radius: Number((stats.radius || 1.0).toFixed(3)),
      yOffset: 0,
      m2FileDataId,
    };
    if ((stats.m2Emitters || 0) > 0) meta.m2Emitters = stats.m2Emitters;
    weaponMetaCache[relFile] = meta;
    queueR2GlbUpload(ctx, relFile, outPath, meta.sizeBytes);

    return { ...meta, file: relFile, reused: false };
  })();
  ctx.weaponInFlight.set(relFile, promise);
  return promise;
}

// ---------------------------------------------------------------------------
// Shard Builders
// ---------------------------------------------------------------------------

async function buildWorldBossesShard(db2, idx, ctx) {
  console.log('\n=== SHARD: world-bosses (100% Retail Journal World Bosses + Delve Nemeses + Classic/TBC) ===');
  const entries = {};
  const tasks = [];

  for (const enc of db2.JournalEncounter) {
    const instId = Number(enc.JournalInstanceID);
    const meta = WORLD_BOSS_JOURNAL_INSTANCES[instId];
    if (!meta) continue;
    const encId = Number(enc.ID);
    const name = (enc.Name_lang || '').trim();
    if (!name || JUNK_NAME_RE.test(name)) continue;
    const creatures = (idx.jecByEncounter.get(encId) || [])
      .sort((a, b) => Number(a.OrderIndex) - Number(b.OrderIndex));
    const validCdis = [];
    const seenCdi = new Set();
    for (const c of creatures) {
      const cdiId = Number(c.CreatureDisplayInfoID);
      if (cdiId && !seenCdi.has(cdiId) && idx.cdiMap.has(cdiId)) {
        seenCdi.add(cdiId);
        validCdis.push({ cdiId, name: (c.Name_lang || name).trim() });
      }
    }
    if (!validCdis.length) continue;
    tasks.push({
      slug: `wb-${encId}`,
      name,
      cdis: validCdis,
      expansion: meta.expansion,
      zone: meta.zone,
      lighting: meta.lighting,
      backdrop: meta.backdrop,
    });
  }

  for (const extra of EXTRA_WORLD_BOSSES) {
    tasks.push({
      slug: extra.slug,
      name: extra.name,
      cdis: [{ cdiId: extra.cdiId, name: extra.name }],
      expansion: extra.expansion,
      zone: extra.zone,
      lighting: extra.lighting,
      backdrop: extra.backdrop,
    });
  }

  console.log(`[world-bosses] Processing ${tasks.length} world bosses & nemeses...`);
  let ok = 0;
  let fail = 0;

  await Promise.all(tasks.map((t) => ctx.limiter.run(async () => {
    try {
      const primary = await extractCdiToGlb({
        cdiId: t.cdis[0].cdiId,
        labelName: t.name,
        idx,
        ctx,
        maxTextureSize: 1024,
      });

      const entry = {
        file: primary.file,
        name: t.name,
        category: 'world-boss',
        expansion: t.expansion,
        zone: t.zone,
        lighting: t.lighting,
        backdrop: t.backdrop,
        sizeBytes: primary.sizeBytes,
        animations: primary.animations,
        splashClip: primary.splashClip,
        splashTime: primary.splashTime,
        height: primary.height,
        radius: primary.radius,
        yOffset: 0,
        cdiId: primary.cdiId,
      };
      if (primary.m2Emitters) entry.m2Emitters = primary.m2Emitters;

      // Multi-creature world bosses (e.g. Soultakers, Zaqali Elders, Celestials)
      if (t.cdis.length > 1) {
        const models = [{
          index: 0,
          name: t.cdis[0].name,
          file: primary.file,
          sizeBytes: primary.sizeBytes,
          animations: primary.animations,
          splashClip: primary.splashClip,
          splashTime: primary.splashTime,
          height: primary.height,
          radius: primary.radius,
          yOffset: 0,
        }];
        for (let i = 1; i < Math.min(t.cdis.length, 4); i++) {
          try {
            const sub = await extractCdiToGlb({
              cdiId: t.cdis[i].cdiId,
              labelName: t.cdis[i].name,
              idx,
              ctx,
              maxTextureSize: 1024,
            });
            models.push({
              index: models.length,
              name: t.cdis[i].name,
              file: sub.file,
              sizeBytes: sub.sizeBytes,
              animations: sub.animations,
              splashClip: sub.splashClip,
              splashTime: sub.splashTime,
              height: sub.height,
              radius: sub.radius,
              yOffset: 0,
            });
          } catch { /* skip broken sub */ }
        }
        if (models.length > 1) entry.models = models;
      }

      entries[t.slug] = entry;
      ok++;
    } catch (err) {
      fail++;
      console.error(`[world-bosses:err] ${t.name}: ${err.message}`);
    }
  })));

  console.log(`[world-bosses] Done: ${ok} ok, ${fail} failed`);
  return entries;
}

const ARTIFACT_TIER_LABELS = ['Classic', 'Upgraded', 'Valorous', 'War-Torn', 'Challenging', 'Hidden'];

// Authoritative Legion Artifact loadout definitions (all 36 class/spec artifacts):
// - dual-mirror: Twin matched weapons rendered dual-wield (e.g. Twinblades, Warswords, Kingslayers)
// - dual-pair: Asymmetric dual-wield weapons (Doomhammer + Fury of the Stonemother)
// - weapon-shield: 1H weapon + Shield pair (Scaleshard + Scale of the Earth-Warder, etc.)
// - weapon-offhand: Main weapon + Off-hand tome/orb/skull/libram/quiver pair
// - shapeshift-dual: Druid Bear/Cat Shapeshift Forms + Dual-Wield Claw/Fang weapons
// - two-hand: Single 2H weapon / bow / gun / staff
const ARTIFACT_LOADOUT_CONFIG = {
  2:  { mainItem: 120978, wieldType: 'two-hand', layout: 'single' },
  3:  { mainItem: 127829, wieldType: 'dual-mirror', layout: 'glaives' },
  4:  { mainItem: 127857, wieldType: 'two-hand', layout: 'single' },
  11: { mainItem: 128288, offItem: 128289, wieldType: 'weapon-shield', layout: 'shield-pair', mainLabel: 'Scaleshard', offLabel: 'Scale of the Earth-Warder' },
  12: { mainItem: 128292, wieldType: 'dual-mirror', layout: 'blades', mainLabel: 'Icebringer', offLabel: 'Frostreaper' },
  13: { mainItem: 128306, wieldType: 'two-hand', layout: 'single' },
  15: { mainItem: 128402, wieldType: 'two-hand', layout: 'single' },
  16: { mainItem: 128403, wieldType: 'two-hand', layout: 'single' },
  17: { mainItem: 128476, wieldType: 'dual-mirror', layout: 'daggers' },
  34: { mainItem: 128808, wieldType: 'two-hand', layout: 'single' },
  35: { mainItem: 128908, wieldType: 'dual-mirror', layout: 'blades' },
  36: { mainItem: 128910, wieldType: 'two-hand', layout: 'single' },
  37: { mainItem: 137246, offItem: 128943, wieldType: 'weapon-offhand', layout: 'floating-offhand', mainLabel: "Spine of Thal'kiel", offLabel: "Skull of the Man'ari" },
  38: { mainItem: 128941, wieldType: 'two-hand', layout: 'single' },
  39: { mainItem: 128942, wieldType: 'two-hand', layout: 'single' },
  40: { mainItem: 128935, offItem: 128936, wieldType: 'weapon-shield', layout: 'shield-pair', mainLabel: 'The Fist of Ra-den', offLabel: "The Highkeeper's Ward" },
  41: { mainItem: 128819, offItem: 128873, wieldType: 'dual-pair', layout: 'blades', mainLabel: 'Doomhammer', offLabel: 'Fury of the Stonemother' },
  42: { mainItem: 128911, offItem: 128934, wieldType: 'weapon-shield', layout: 'shield-pair', mainLabel: "Sharas'dal", offLabel: 'Shield of the Sea Queen' },
  43: { mainItem: 128870, wieldType: 'dual-mirror', layout: 'daggers', mainLabel: 'Anguish', offLabel: 'Sorrow' },
  44: { mainItem: 128872, wieldType: 'dual-mirror', layout: 'blades', mainLabel: 'Fate', offLabel: 'Fortune' },
  45: { mainItem: 128825, wieldType: 'two-hand', layout: 'single' },
  46: { mainItem: 128868, wieldType: 'two-hand', layout: 'single' },
  47: { mainItem: 128827, offItem: 133958, wieldType: 'weapon-offhand', layout: 'offhand-pair', mainLabel: "Xal'atath", offLabel: 'Secrets of the Void' },
  48: { mainItem: 128823, offFromModel1: true, wieldType: 'weapon-offhand', layout: 'offhand-pair', mainLabel: 'The Silver Hand', offLabel: 'Tome of the Silver Hand' },
  49: { mainItem: 128867, offItem: 128866, wieldType: 'weapon-shield', layout: 'shield-pair', mainLabel: 'Oathseeker', offLabel: 'Truthguard' },
  50: { mainItem: 128940, wieldType: 'dual-mirror', layout: 'fists' },
  51: { mainItem: 128937, wieldType: 'two-hand', layout: 'single' },
  52: { mainItem: 128938, wieldType: 'two-hand', layout: 'single' },
  53: { mainItem: 128862, wieldType: 'two-hand', layout: 'single' },
  54: { mainItem: 128820, offItem: 133959, wieldType: 'weapon-offhand', layout: 'offhand-pair', mainLabel: "Felo'melorn", offLabel: 'Heart of the Phoenix' },
  55: { mainItem: 128826, offFromModel1: true, wieldType: 'weapon-offhand', layout: 'quiver-pair', mainLabel: "Thas'dorah", offLabel: 'Windrunner Quiver' },
  56: { mainItem: 128861, wieldType: 'two-hand', layout: 'single' },
  57: { mainItem: 128821, wieldType: 'shapeshift-dual', layout: 'fists', formLabel: 'Bear Form', weaponLabel: 'Claws of Ursoc' },
  58: { mainItem: 128860, wieldType: 'shapeshift-dual', layout: 'daggers', formLabel: 'Cat Form', weaponLabel: 'Fangs of Ashamane' },
  59: { mainItem: 128858, wieldType: 'two-hand', layout: 'single' },
  60: { mainItem: 128832, wieldType: 'dual-mirror', layout: 'glaives' },
};

function formatSwatchHex(rawVal) {
  const num = Number(rawVal);
  if (!Number.isFinite(num) || num === 0) return '#efc98e';
  return `#${(num >>> 0).toString(16).padStart(6, '0').slice(-6)}`;
}

function resolveArtifactItemModel(itemId, modId, idx, useModel1 = false) {
  const mods = idx.imaByItem.get(Number(itemId));
  if (!mods) return null;
  const appId = mods.get(Number(modId));
  if (!appId) return null;
  const iaRow = idx.iaMap.get(appId);
  const dispId = Number(iaRow?.ItemDisplayInfoID) || 0;
  const idiRow = idx.idiMap.get(dispId);
  if (!idiRow) return null;
  const mRes = Number(useModel1 ? idiRow.ModelResourcesID_1 : idiRow.ModelResourcesID_0) || 0;
  const mFid = (idx.mfdByRes.get(mRes) || [])[0] || 0;
  if (!mFid || mFid === 5569152) return null;
  const matRes = Number(useModel1 ? idiRow.ModelMaterialResourcesID_1 : idiRow.ModelMaterialResourcesID_0) || 0;
  const texFid = idx.tfdByMat.get(matRes)?.fid || 0;
  return { mFid, texFid };
}

function compactExtractedMeta(res) {
  const out = {
    file: res.file,
    sizeBytes: res.sizeBytes,
    animations: res.animations || [],
    splashClip: res.splashClip || 'Stand',
    splashTime: res.splashTime ?? 0.5,
    height: res.height,
    radius: res.radius,
    yOffset: 0,
  };
  if (res.m2Emitters) out.m2Emitters = res.m2Emitters;
  return out;
}

async function buildArtifactsShard(db2, idx, ctx) {
  console.log('\n=== SHARD: artifacts (All 36 Legion Artifacts: 6 Upgrade Tiers × 4+ Color Tints + Dual-Wield / Off-Hand Pairs) ===');
  const entries = {};

  const setsByArt = new Map();
  for (const s of db2.ArtifactAppearanceSet) {
    const aid = Number(s.ArtifactID);
    if (!setsByArt.has(aid)) setsByArt.set(aid, []);
    setsByArt.get(aid).push(s);
  }
  const appsBySet = new Map();
  for (const ap of db2.ArtifactAppearance) {
    const sid = Number(ap.ArtifactAppearanceSetID);
    if (!appsBySet.has(sid)) appsBySet.set(sid, []);
    appsBySet.get(sid).push(ap);
  }

  const specArtifacts = db2.Artifact.filter((a) =>
    Number(a.ChrSpecializationID) > 0 && !JUNK_NAME_RE.test(a.Name_lang || ''),
  );
  const seenSpec = new Set();
  const artifactTasks = [];
  for (const a of specArtifacts) {
    const specId = Number(a.ChrSpecializationID);
    if (seenSpec.has(specId)) continue;
    const aid = Number(a.ID);
    const aSets = (setsByArt.get(aid) || [])
      .sort((x, y) => Number(x.DisplayIndex) - Number(y.DisplayIndex));
    if (!aSets.length) continue;
    const loadout = ARTIFACT_LOADOUT_CONFIG[aid];
    if (!loadout) continue;
    seenSpec.add(specId);
    const specRow = idx.specMap.get(specId);
    const className = CLASS_NAMES[Number(specRow?.ClassID)] || '';
    const specName = specRow?.Name_lang || '';
    artifactTasks.push({
      artifactId: aid,
      name: a.Name_lang.trim(),
      subtitle: [specName, className].filter(Boolean).join(' '),
      sets: aSets,
      loadout,
    });
  }

  console.log(`[artifacts] Processing ${artifactTasks.length} Legion Artifacts (all tiers, color tints & paired off-hands)...`);
  let ok = 0;
  let totalTints = 0;
  let totalOffhands = 0;
  let fail = 0;

  await Promise.all(artifactTasks.map((t) => ctx.limiter.run(async () => {
    try {
      const models = [];
      const cfg = t.loadout;

      for (let setIdx = 0; setIdx < t.sets.length; setIdx++) {
        const s = t.sets[setIdx];
        const sApps = (appsBySet.get(Number(s.ID)) || [])
          .sort((x, y) => Number(x.DisplayIndex) - Number(y.DisplayIndex));
        if (!sApps.length) continue;

        const setName = (s.Name_lang || t.name).trim();
        const tierLabel = Number(s.Flags) === 1
          ? 'Hidden'
          : (ARTIFACT_TIER_LABELS[setIdx] || `Tier ${setIdx + 1}`);

        if (cfg.wieldType === 'shapeshift-dual') {
          // Druid Shapeshift Artifact: extract BOTH all Bear/Cat Form tints AND all Dual Weapon tints!
          const formTints = [];
          const weaponTints = [];
          const seenWeaponMods = new Set();

          for (const ap of sApps) {
            const swatch = formatSwatchHex(ap.UiSwatchColor);
            const shapeCdi = Number(ap.OverrideShapeshiftDisplayID) || 0;
            if (shapeCdi && idx.cdiMap.has(shapeCdi)) {
              try {
                const res = await extractCdiToGlb({
                  cdiId: shapeCdi,
                  labelName: `${t.name} — ${setName} (${cfg.formLabel})`,
                  idx,
                  ctx,
                  maxTextureSize: 1024,
                });
                formTints.push({
                  index: formTints.length,
                  swatch,
                  ...compactExtractedMeta(res),
                });
              } catch { /* skip broken shapeshift tint */ }
            }

            const modId = Number(ap.ItemAppearanceModifierID);
            if (!seenWeaponMods.has(modId)) {
              seenWeaponMods.add(modId);
              const mainRef = resolveArtifactItemModel(cfg.mainItem, modId, idx, false);
              if (mainRef) {
                try {
                  const relFile = `catalog/artifacts/w-${mainRef.mFid}-${mainRef.texFid || 0}.glb`;
                  const wRes = await extractWeaponM2ToGlb({
                    relFile,
                    labelName: `${t.name} — ${setName} (${cfg.weaponLabel})`,
                    m2FileDataId: mainRef.mFid,
                    textureFid: mainRef.texFid,
                    ctx,
                  });
                  weaponTints.push({
                    index: weaponTints.length,
                    swatch,
                    ...compactExtractedMeta(wRes),
                  });
                } catch { /* skip broken weapon tint */ }
              }
            }
          }

          const primaryTint = formTints[0] || weaponTints[0];
          if (!primaryTint) continue;
          models.push({
            index: models.length,
            setIndex: setIdx,
            tier: tierLabel,
            name: setName,
            ...compactExtractedMeta(primaryTint),
            tints: formTints,
            ...(weaponTints.length ? { weaponTints } : {}),
          });
          totalTints += formTints.length + weaponTints.length;
          continue;
        }

        // Standard / Dual-Wield / Weapon+Shield / Weapon+Off-Hand Artifact: extract ALL color tints + paired off-hand!
        const tints = [];
        for (const ap of sApps) {
          const modId = Number(ap.ItemAppearanceModifierID);
          const swatch = formatSwatchHex(ap.UiSwatchColor);
          const mainRef = resolveArtifactItemModel(cfg.mainItem, modId, idx, false);
          if (!mainRef) continue;

          try {
            const relFile = `catalog/artifacts/w-${mainRef.mFid}-${mainRef.texFid || 0}.glb`;
            const mainRes = await extractWeaponM2ToGlb({
              relFile,
              labelName: `${t.name} — ${setName}`,
              m2FileDataId: mainRef.mFid,
              textureFid: mainRef.texFid,
              ctx,
            });

            let offhandMeta = null;
            if (cfg.offItem || cfg.offFromModel1) {
              const offRef = cfg.offItem
                ? resolveArtifactItemModel(cfg.offItem, modId, idx, false)
                : resolveArtifactItemModel(cfg.mainItem, modId, idx, true);
              if (offRef) {
                try {
                  const offRel = `catalog/artifacts/w-${offRef.mFid}-${offRef.texFid || 0}.glb`;
                  const offRes = await extractWeaponM2ToGlb({
                    relFile: offRel,
                    labelName: `${t.name} — ${setName} (${cfg.offLabel || 'Off-Hand'})`,
                    m2FileDataId: offRef.mFid,
                    textureFid: offRef.texFid,
                    ctx,
                  });
                  offhandMeta = compactExtractedMeta(offRes);
                  totalOffhands++;
                } catch { /* fallback to single weapon if offhand fails */ }
              }
            }

            tints.push({
              index: tints.length,
              swatch,
              ...compactExtractedMeta(mainRes),
              ...(offhandMeta ? { offhand: offhandMeta } : {}),
            });
          } catch { /* skip broken tint */ }
        }

        if (!tints.length) continue;
        const primaryTint = tints[0];
        models.push({
          index: models.length,
          setIndex: setIdx,
          tier: tierLabel,
          name: setName,
          ...compactExtractedMeta(primaryTint),
          ...(primaryTint.offhand ? { offhand: primaryTint.offhand } : {}),
          tints,
        });
        totalTints += tints.length;
      }

      if (!models.length) {
        fail++;
        console.error(`[artifacts:err] ${t.name}: 0 appearances resolved`);
        return;
      }

      const primary = models[0];
      const slug = `artifact-${t.artifactId}`;
      const entry = {
        file: primary.file,
        name: t.name,
        category: 'artifact',
        expansion: 'legion',
        subtitle: `${t.subtitle} Artifact`,
        wieldType: cfg.wieldType,
        wieldLayout: cfg.layout,
        ...(cfg.mainLabel ? { mainLabel: cfg.mainLabel } : {}),
        ...(cfg.offLabel ? { offhandLabel: cfg.offLabel } : {}),
        ...(cfg.formLabel ? { formLabel: cfg.formLabel } : {}),
        ...(cfg.weaponLabel ? { weaponLabel: cfg.weaponLabel } : {}),
        lighting: 'gold',
        backdrop: 'tomb-of-sargeras',
        sizeBytes: primary.sizeBytes,
        animations: primary.animations,
        splashClip: primary.splashClip,
        splashTime: primary.splashTime,
        height: primary.height,
        radius: primary.radius,
        yOffset: 0,
        ...(primary.m2Emitters ? { m2Emitters: primary.m2Emitters } : {}),
        ...(primary.offhand ? { offhand: primary.offhand } : {}),
        ...(models.length > 0 ? { models } : {}),
      };
      entries[slug] = entry;
      ok++;
      console.log(`[artifacts] ${ok}/${artifactTasks.length} ${t.name} [${cfg.wieldType}] (${models.length} tiers, ${models.reduce((s, m) => s + (m.tints?.length || 1), 0)} tints)`);
    } catch (err) {
      fail++;
      console.error(`[artifacts:err] ${t.name}: ${err.message}`);
    }
  })));

  console.log(`[artifacts] Done: ${ok} artifacts (${totalTints} tint variants, ${totalOffhands} paired off-hand variants), ${fail} failed`);
  return entries;
}

function inferExpansionFromMountId(mountId) {
  if (mountId <= 145) return 'classic';
  if (mountId <= 240) return 'burning-crusade';
  if (mountId <= 380) return 'wrath';
  if (mountId <= 455) return 'cataclysm';
  if (mountId <= 605) return 'mists';
  if (mountId <= 775) return 'warlords';
  if (mountId <= 1045) return 'legion';
  if (mountId <= 1350) return 'battle-for-azeroth';
  if (mountId <= 1620) return 'shadowlands';
  if (mountId <= 2070) return 'dragonflight';
  if (mountId <= 2500) return 'the-war-within';
  return 'midnight';
}

async function buildMountsShard(db2, idx, ctx) {
  console.log('\n=== SHARD: mounts (All Collectible WoW Mounts) ===');
  const entries = {};
  const tasks = [];

  for (const m of db2.Mount) {
    const mountId = Number(m.ID);
    const name = (m.Name_lang || '').trim();
    if (!mountId || !name || JUNK_NAME_RE.test(name)) continue;
    const cdis = idx.mountDisplays.get(mountId) || [];
    const cdiId = cdis.find((id) => idx.cdiMap.has(id));
    if (!cdiId) continue;
    const srcLabel = MOUNT_SOURCE_LABELS[Number(m.SourceTypeEnum)] || 'Mount';
    tasks.push({
      slug: `mount-${mountId}`,
      mountId,
      name,
      cdiId,
      expansion: inferExpansionFromMountId(mountId),
      subtitle: `${srcLabel} Mount`,
    });
  }

  console.log(`[mounts] Processing ${tasks.length} collectible mounts (CDI-deduplicated)...`);
  let ok = 0;
  let reused = 0;
  let fail = 0;
  let done = 0;

  await Promise.all(tasks.map((t) => ctx.limiter.run(async () => {
    try {
      const res = await extractCdiToGlb({
        cdiId: t.cdiId,
        labelName: t.name,
        idx,
        ctx,
        maxTextureSize: ctx.opts.maxTextureSize,
      });
      if (res.reused) reused++;
      entries[t.slug] = {
        file: res.file,
        name: t.name,
        category: 'mount',
        expansion: t.expansion,
        subtitle: t.subtitle,
        sizeBytes: res.sizeBytes,
        animations: res.animations,
        splashClip: res.splashClip,
        splashTime: res.splashTime,
        height: res.height,
        radius: res.radius,
        yOffset: 0,
        cdiId: res.cdiId,
        ...(res.m2Emitters ? { m2Emitters: res.m2Emitters } : {}),
      };
      ok++;
    } catch {
      fail++;
    } finally {
      done++;
      if (done % 100 === 0 || done === tasks.length) {
        saveJsonSafe(ctx.cdiCachePath, ctx.cdiMetaCache);
        saveJsonSafe(ctx.uploadedCachePath, ctx.uploadedCache);
        console.log(`[mounts] Progress ${done}/${tasks.length} (ok=${ok}, reused=${reused}, skipped=${fail})`);
      }
    }
  })));

  console.log(`[mounts] Done: ${ok} mounts (${reused} reused CDI GLBs), ${fail} skipped`);
  return entries;
}

function inferExpansionFromPetSpeciesId(id) {
  if (id <= 165) return 'classic';
  if (id <= 230) return 'burning-crusade';
  if (id <= 345) return 'wrath';
  if (id <= 450) return 'cataclysm';
  if (id <= 1350) return 'mists';
  if (id <= 1690) return 'warlords';
  if (id <= 2160) return 'legion';
  if (id <= 2860) return 'battle-for-azeroth';
  if (id <= 3270) return 'shadowlands';
  if (id <= 4450) return 'dragonflight';
  if (id <= 4850) return 'the-war-within';
  return 'midnight';
}

async function buildPetsShard(db2, idx, ctx) {
  console.log('\n=== SHARD: pets (All Collectible WoW Battle Pets & Companions) ===');
  const entries = {};
  const tasks = [];
  const seenNames = new Set();

  for (const p of db2.BattlePetSpecies) {
    const speciesId = Number(p.ID);
    const creature = idx.creatureMap.get(Number(p.CreatureID));
    if (!creature) continue;
    const name = (creature.Name_lang || '').trim();
    if (!name || JUNK_NAME_RE.test(name)) continue;
    const cdiId = Number(creature.DisplayID_0) || Number(creature.DisplayID_1) || 0;
    if (!cdiId || !idx.cdiMap.has(cdiId)) continue;
    // Deduplicate identical name + displayId pairs
    const dedupKey = `${name.toLowerCase()}|${cdiId}`;
    if (seenNames.has(dedupKey)) continue;
    seenNames.add(dedupKey);
    const fam = PET_FAMILY_NAMES[Number(p.PetTypeEnum)] || 'Companion';
    tasks.push({
      slug: `pet-${speciesId}`,
      speciesId,
      name,
      cdiId,
      expansion: inferExpansionFromPetSpeciesId(speciesId),
      subtitle: `${fam} Pet`,
    });
  }

  console.log(`[pets] Processing ${tasks.length} battle pets (CDI-deduplicated)...`);
  let ok = 0;
  let reused = 0;
  let fail = 0;
  let done = 0;

  await Promise.all(tasks.map((t) => ctx.limiter.run(async () => {
    try {
      const res = await extractCdiToGlb({
        cdiId: t.cdiId,
        labelName: t.name,
        idx,
        ctx,
        maxTextureSize: ctx.opts.maxTextureSize,
      });
      if (res.reused) reused++;
      entries[t.slug] = {
        file: res.file,
        name: t.name,
        category: 'pet',
        expansion: t.expansion,
        subtitle: t.subtitle,
        sizeBytes: res.sizeBytes,
        animations: res.animations,
        splashClip: res.splashClip,
        splashTime: res.splashTime,
        height: res.height,
        radius: res.radius,
        yOffset: 0,
        cdiId: res.cdiId,
        ...(res.m2Emitters ? { m2Emitters: res.m2Emitters } : {}),
      };
      ok++;
    } catch {
      fail++;
    } finally {
      done++;
      if (done % 150 === 0 || done === tasks.length) {
        saveJsonSafe(ctx.cdiCachePath, ctx.cdiMetaCache);
        saveJsonSafe(ctx.uploadedCachePath, ctx.uploadedCache);
        console.log(`[pets] Progress ${done}/${tasks.length} (ok=${ok}, reused=${reused}, skipped=${fail})`);
      }
    }
  })));

  console.log(`[pets] Done: ${ok} battle pets (${reused} reused CDI GLBs), ${fail} skipped`);
  return entries;
}

function inferExpansionFromCreatureId(id) {
  if (id <= 16500) return 'classic';
  if (id <= 26000) return 'burning-crusade';
  if (id <= 39000) return 'wrath';
  if (id <= 55000) return 'cataclysm';
  if (id <= 74000) return 'mists';
  if (id <= 99000) return 'warlords';
  if (id <= 130000) return 'legion';
  if (id <= 165000) return 'battle-for-azeroth';
  if (id <= 186000) return 'shadowlands';
  if (id <= 216000) return 'dragonflight';
  if (id <= 240000) return 'the-war-within';
  return 'midnight';
}

async function buildRaresShard(db2, idx, ctx) {
  console.log('\n=== SHARD: rares (All Client-DB2 Rare & Rare-Elite Mobs) ===');
  const entries = {};
  const tasks = [];
  const seen = new Set();

  for (const c of db2.Creature) {
    const cls = Number(c.Classification);
    if (cls !== 2 && cls !== 4) continue;
    const cid = Number(c.ID);
    const name = (c.Name_lang || '').trim();
    if (!cid || !name || JUNK_NAME_RE.test(name)) continue;
    const cdiId = Number(c.DisplayID_0) || Number(c.DisplayID_1) || 0;
    if (!cdiId || !idx.cdiMap.has(cdiId)) continue;
    const key = `${name.toLowerCase()}|${cdiId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    tasks.push({
      slug: `rare-${cid}`,
      creatureId: cid,
      name,
      cdiId,
      expansion: inferExpansionFromCreatureId(cid),
      subtitle: cls === 2 ? 'Rare Elite' : 'Rare Mob',
    });
  }

  console.log(`[rares] Processing ${tasks.length} rare & rare-elite mobs (CDI-deduplicated)...`);
  let ok = 0;
  let reused = 0;
  let fail = 0;
  let done = 0;

  await Promise.all(tasks.map((t) => ctx.limiter.run(async () => {
    try {
      const res = await extractCdiToGlb({
        cdiId: t.cdiId,
        labelName: t.name,
        idx,
        ctx,
        maxTextureSize: ctx.opts.maxTextureSize,
      });
      if (res.reused) reused++;
      entries[t.slug] = {
        file: res.file,
        name: t.name,
        category: 'rare',
        expansion: t.expansion,
        subtitle: t.subtitle,
        sizeBytes: res.sizeBytes,
        animations: res.animations,
        splashClip: res.splashClip,
        splashTime: res.splashTime,
        height: res.height,
        radius: res.radius,
        yOffset: 0,
        cdiId: res.cdiId,
        ...(res.m2Emitters ? { m2Emitters: res.m2Emitters } : {}),
      };
      ok++;
    } catch {
      fail++;
    } finally {
      done++;
      if (done % 50 === 0 || done === tasks.length) {
        saveJsonSafe(ctx.cdiCachePath, ctx.cdiMetaCache);
        saveJsonSafe(ctx.uploadedCachePath, ctx.uploadedCache);
        console.log(`[rares] Progress ${done}/${tasks.length} (ok=${ok}, reused=${reused}, skipped=${fail})`);
      }
    }
  })));

  console.log(`[rares] Done: ${ok} rare mobs (${reused} reused CDI GLBs), ${fail} skipped`);
  return entries;
}

// ---------------------------------------------------------------------------
// Manifest Index Generator (`src/catalog-shards-manifest.js`)
// ---------------------------------------------------------------------------

const SHARD_DEFS = [
  { id: 'world-bosses', category: 'world-boss', prefix: 'wb-', label: 'World Bosses' },
  { id: 'artifacts', category: 'artifact', prefix: 'artifact-', label: 'Legion Artifacts' },
  { id: 'mounts', category: 'mount', prefix: 'mount-', label: 'Mounts' },
  { id: 'pets', category: 'pet', prefix: 'pet-', label: 'Battle Pets' },
  { id: 'rares', category: 'rare', prefix: 'rare-', label: 'Rare Mobs' },
];

function writeShardsIndexModule(baseUrl) {
  const shards = {};
  const showcaseKeys = new Set(Object.values(showcase3DManifest).map(showcaseRowKey));
  let totalEntries = 0;
  const uniqueFiles = new Set();

  for (const def of SHARD_DEFS) {
    const fp = path.join(SHARD_DATA_DIR, `${def.id}.json`);
    if (!fs.existsSync(fp)) continue;
    const json = JSON.parse(fs.readFileSync(fp, 'utf8'));
    const entryValues = Object.values(json.entries || {});
    const count = entryValues.length;
    let variantCount = 0;
    for (const e of entryValues) {
      if (e.file) uniqueFiles.add(e.file);
      if (e.offhand?.file) uniqueFiles.add(e.offhand.file);
      if (Array.isArray(e.models)) {
        for (const m of e.models) {
          if (m.file) uniqueFiles.add(m.file);
          if (m.offhand?.file) uniqueFiles.add(m.offhand.file);
          if (Array.isArray(m.tints) && m.tints.length > 0) {
            variantCount += m.tints.length;
            for (const t of m.tints) {
              if (t.file) uniqueFiles.add(t.file);
              if (t.offhand?.file) uniqueFiles.add(t.offhand.file);
            }
          } else {
            variantCount += 1;
          }
          if (Array.isArray(m.weaponTints)) {
            variantCount += m.weaponTints.length;
            for (const wt of m.weaponTints) {
              if (wt.file) uniqueFiles.add(wt.file);
            }
          }
        }
      } else {
        variantCount += 1;
      }
    }
    totalEntries += count;
    shards[def.id] = {
      id: def.id,
      category: def.category,
      prefix: def.prefix,
      label: def.label,
      file: `catalog/${def.id}.json`,
      count,
      catalogCount: entryValues.filter(entry => !showcaseKeys.has(showcaseRowKey(entry))).length,
      variantCount,
      generatedAt: json.generatedAt || new Date().toISOString(),
    };
  }

  const outJs = `// Auto-generated by scripts/extract-catalog-shards.mjs
// Lightweight index of on-demand R2 3D model catalog shards (${baseUrl}/catalog/<shard>.json).

export const CATALOG_SHARDS_BASE_URL = ${JSON.stringify(baseUrl)};

export const catalogShardsManifest = ${JSON.stringify(shards, null, 2)};

export const CATALOG_SHARD_TOTAL_ENTRIES = ${totalEntries};

export const CATALOG_SHARD_UNIQUE_GLBS = ${uniqueFiles.size};

/**
 * Infer which R2 catalog shard owns a given model slug/param (e.g. "mount-304" -> "mounts").
 * @param {string} slug
 * @returns {string|null}
 */
export function shardIdForModelSlug(slug) {
  const low = String(slug || '').trim().toLowerCase();
  if (!low) return null;
  for (const shard of Object.values(catalogShardsManifest)) {
    if (shard.prefix && low.startsWith(shard.prefix)) return shard.id;
  }
  return null;
}

/**
 * Find the shard ID(s) that populate a given UI category tab.
 * @param {string} category
 * @returns {string[]}
 */
export function shardIdsForCategory(category) {
  if (!category || category === 'all') return Object.keys(catalogShardsManifest);
  return Object.values(catalogShardsManifest)
    .filter((s) => s.category === category)
    .map((s) => s.id);
}
`;

  const jsPath = path.join(REPO_ROOT, 'src', 'catalog-shards-manifest.js');
  fs.writeFileSync(jsPath, outJs);
  console.log(`[index] Wrote src/catalog-shards-manifest.js (${Object.keys(shards).length} shards, ${totalEntries} entries, ${uniqueFiles.size} unique GLBs)`);
}

// ---------------------------------------------------------------------------
// CLI Runner
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = {
    shards: ['world-bosses', 'artifacts', 'rares', 'mounts', 'pets'],
    upload: false,
    force: false,
    concurrency: 8,
    uploadConcurrency: 12,
    maxTextureSize: 512,
    webpQuality: 78,
    bucket: 'wowcosmos-models',
    baseUrl: 'https://models.wowcosmos.com',
    outDir: '/tmp/wow-boss-models',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--shards' && argv[i + 1]) {
      const raw = argv[++i];
      opts.shards = raw === 'all'
        ? ['world-bosses', 'artifacts', 'rares', 'mounts', 'pets']
        : raw.split(',').map((s) => s.trim()).filter(Boolean);
    } else if (a === '--upload') opts.upload = true;
    else if (a === '--force') opts.force = true;
    else if (a === '--concurrency' && argv[i + 1]) opts.concurrency = Math.max(1, Number(argv[++i]) || 8);
    else if (a === '--upload-concurrency' && argv[i + 1]) opts.uploadConcurrency = Math.max(1, Number(argv[++i]) || 12);
    else if (a === '--max-texture-size' && argv[i + 1]) opts.maxTextureSize = Number(argv[++i]) || 512;
    else if (a === '--bucket' && argv[i + 1]) opts.bucket = argv[++i];
    else if (a === '--out' && argv[i + 1]) opts.outDir = argv[++i];
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const runStart = Date.now();
  fs.mkdirSync(opts.outDir, { recursive: true });
  fs.mkdirSync(SHARD_DATA_DIR, { recursive: true });

  console.log(`[shards] Initializing Blizzard CASC CDN + DB2 tables for shards: ${opts.shards.join(', ')}`);
  await initCASC();
  const db2 = await loadDB2Tables();
  const idx = buildDb2Indexes(db2);

  if (opts.upload) {
    const ok = await ensureR2Auth();
    if (!ok) throw new Error('Cloudflare R2 OAuth authentication failed');
    console.log(`[r2] Direct REST auth ready (bucket=${opts.bucket})`);
  }

  const cdiCachePath = path.join(opts.outDir, 'catalog', '.cdi-meta.json');
  const weaponCachePath = path.join(opts.outDir, 'catalog', '.weapon-meta.json');
  const uploadedCachePath = path.join(opts.outDir, 'catalog', '.uploaded.json');

  const ctx = {
    opts,
    outDir: opts.outDir,
    cdiCachePath,
    weaponCachePath,
    uploadedCachePath,
    cdiMetaCache: loadJsonSafe(cdiCachePath, {}),
    weaponMetaCache: loadJsonSafe(weaponCachePath, {}),
    uploadedCache: loadJsonSafe(uploadedCachePath, {}),
    limiter: new ConcurrencyLimiter(opts.concurrency),
    uploadLimiter: new ConcurrencyLimiter(opts.uploadConcurrency),
    pendingUploads: [],
    queuedUploadKeys: new Set(),
    uploadErrors: [],
  };

  const builders = {
    'world-bosses': buildWorldBossesShard,
    artifacts: buildArtifactsShard,
    rares: buildRaresShard,
    mounts: buildMountsShard,
    pets: buildPetsShard,
  };

  for (const shardId of opts.shards) {
    const builder = builders[shardId];
    if (!builder) {
      console.warn(`[shards] Unknown shard: ${shardId}`);
      continue;
    }
    const entries = await builder(db2, idx, ctx);

    if (ctx.pendingUploads.length > 0) {
      console.log(`[r2] Flushing ${ctx.pendingUploads.length} queued GLB uploads for ${shardId}...`);
      await Promise.allSettled(ctx.pendingUploads.splice(0));
      if (ctx.uploadErrors.length > 0) {
        const retryList = ctx.uploadErrors.splice(0);
        console.log(`[r2] Retrying ${retryList.length} rate-limited uploads sequentially...`);
        for (const errItem of retryList) {
          const localFp = path.join(ctx.outDir, errItem.key);
          if (!fs.existsSync(localFp)) continue;
          try {
            await new Promise((r) => setTimeout(r, 800));
            await uploadToR2(opts.bucket, errItem.key, localFp, 'model/gltf-binary', 'public, max-age=31536000, immutable', 8);
            ctx.uploadedCache[errItem.key] = fs.statSync(localFp).size;
          } catch (retryErr) {
            console.warn(`[r2] Permanent upload failure ${errItem.key}: ${retryErr.message}`);
          }
        }
      }
    }

    saveJsonSafe(cdiCachePath, ctx.cdiMetaCache);
    saveJsonSafe(weaponCachePath, ctx.weaponMetaCache);
    saveJsonSafe(uploadedCachePath, ctx.uploadedCache);

    const shardJson = {
      version: 1,
      shard: shardId,
      generatedAt: new Date().toISOString(),
      baseUrl: opts.baseUrl,
      count: Object.keys(entries).length,
      entries,
    };
    const shardLocalPath = path.join(SHARD_DATA_DIR, `${shardId}.json`);
    saveJsonSafe(shardLocalPath, shardJson);
    console.log(`[shard] Wrote ${shardLocalPath} (${shardJson.count} entries, ${(fs.statSync(shardLocalPath).size / 1024).toFixed(1)} KB)`);

    if (opts.upload) {
      await uploadToR2(opts.bucket, `catalog/${shardId}.json`, shardLocalPath, 'application/json', 'public, max-age=300');
      console.log(`[r2] Uploaded catalog/${shardId}.json`);
    }

    writeShardsIndexModule(opts.baseUrl);
  }

  console.log(`\n[done] Shards [${opts.shards.join(', ')}] finished in ${((Date.now() - runStart) / 1000).toFixed(1)}s`);
  console.log('[casc-stats]', getCASCStats());
}

main().catch((err) => {
  console.error('[fatal]', err);
  process.exit(1);
});
