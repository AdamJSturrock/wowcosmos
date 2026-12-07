#!/usr/bin/env node
/**
 * Extracts Spaceships & True-Animated Hero Flying Mounts from the local WoW CASC cache
 * (`/tmp/wow-casc-cache`) into `src/models/*.glb` with flight animation clips enabled,
 * and writes `src/flight-models-manifest.js`.
 *
 * Usage:
 *   node scripts/extract-flight-assets.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initCASC, fetchCASC } from './blizzard-casc-cdn.mjs';
import { convertBossM2ToGlb } from './wow-m2-to-glb.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const CACHE_DIR = process.env.WOW_CASC_CACHE || '/tmp/wow-casc-cache';
const DB2_DIR = path.join(CACHE_DIR, 'db2');
const OUT_DIR = path.join(REPO_ROOT, 'src', 'models');
const MANIFEST_PATH = path.join(REPO_ROOT, 'src', 'flight-models-manifest.js');

const MAX_TEXTURE_SIZE = 512;
const WEBP_QUALITY = 80;

const FLIGHT_ASSETS = [
  // Spaceships / Legion vessels (raw CASC M2 FileDataIDs)
  {
    id: 'immortal-squadron-fighter',
    filename: 'immortal-squadron-fighter.glb',
    name: 'Immortal Squadron Fighter',
    kind: 'vessel',
    m2FileDataId: 1623980,
    sourcePath: 'world/expansion06/doodads/legion/7lg_legion_scoutingship01.m2',
  },
  {
    id: 'legion-destroyer',
    filename: 'legion-destroyer.glb',
    name: 'Legion Command Destroyer',
    kind: 'vessel',
    m2FileDataId: 1303239,
    sourcePath: 'world/expansion06/doodads/legion/7lg_legion_commandcenter01_horizontal_doodad.m2',
  },
  {
    id: 'legion-hologram-map',
    filename: 'legion-hologram-map.glb',
    name: 'Legion Hologram Star Chart',
    kind: 'prop',
    m2FileDataId: 1310277,
    sourcePath: 'world/expansion06/doodads/legion/7lg_legion_hologramstarchart.m2',
    optional: true,
  },
  // True-animated Hero Flying Mounts (resolved via CreatureDisplayInfo + DB2)
  {
    id: 'mount-golden-gryphon',
    filename: 'mount-golden-gryphon.glb',
    name: 'Golden Gryphon',
    kind: 'mount',
    cdiId: 17697,
  },
  {
    id: 'mount-wind-rider',
    filename: 'mount-wind-rider.glb',
    name: 'Tawny Wind Rider',
    kind: 'mount',
    cdiId: 17699,
  },
  {
    id: 'mount-ashes-of-alar',
    filename: 'mount-ashes-of-alar.glb',
    name: "Ashes of Al'ar",
    kind: 'mount',
    cdiId: 17890,
  },
  {
    id: 'mount-netherwing-drake',
    filename: 'mount-netherwing-drake.glb',
    name: 'Onyx Netherwing Drake',
    kind: 'mount',
    cdiId: 21520,
  },
  {
    id: 'mount-proto-drake',
    filename: 'mount-proto-drake.glb',
    name: 'Time-Lost Proto-Drake',
    kind: 'mount',
    cdiId: 28045,
  },
  {
    id: 'mount-invincible',
    filename: 'mount-invincible.glb',
    name: 'Invincible',
    kind: 'mount',
    cdiId: 31007,
  },
  {
    id: 'mount-highland-drake',
    filename: 'mount-highland-drake.glb',
    name: 'Highland Drake',
    kind: 'mount',
    cdiId: 106003,
  },
  {
    id: 'mount-mimirons-head',
    filename: 'mount-mimirons-head.glb',
    name: "Mimiron's Head",
    kind: 'mount',
    cdiId: 28890,
  },
];

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function loadDb2Csv(tableName) {
  const fp = path.join(DB2_DIR, `${tableName}.csv`);
  if (!fs.existsSync(fp)) return [];
  const text = fs.readFileSync(fp, 'utf8');
  const lines = text.split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const vals = parseCsvLine(lines[i]);
    const row = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = vals[j] ?? '';
    }
    rows.push(row);
  }
  return rows;
}

function buildDb2Indexes() {
  const cdiMap = new Map(loadDb2Csv('CreatureDisplayInfo').map((r) => [Number(r.ID), r]));
  const cmdMap = new Map(loadDb2Csv('CreatureModelData').map((r) => [Number(r.ID), r]));
  const cdieMap = new Map(loadDb2Csv('CreatureDisplayInfoExtra').map((r) => [Number(r.ID), r]));

  const geosetByCdi = new Map();
  for (const r of loadDb2Csv('CreatureDisplayInfoGeosetData')) {
    const cdiId = Number(r.CreatureDisplayInfoID);
    if (!geosetByCdi.has(cdiId)) geosetByCdi.set(cdiId, new Map());
    geosetByCdi.get(cdiId).set(Number(r.GeosetIndex) + 1, Number(r.GeosetValue));
  }

  const tfdByMat = new Map();
  for (const r of loadDb2Csv('TextureFileData')) {
    const matId = Number(r.MaterialResourcesID);
    const fid = Number(r.FileDataID);
    const usage = Number(r.UsageType);
    if (!matId || !fid) continue;
    const ex = tfdByMat.get(matId);
    if (!ex || (usage === 0 && ex.usage !== 0)) tfdByMat.set(matId, { fid, usage });
  }

  const cdioByExt = new Map();
  for (const r of loadDb2Csv('CreatureDisplayInfoOption')) {
    const extId = Number(r.CreatureDisplayInfoExtraID);
    if (!extId) continue;
    if (!cdioByExt.has(extId)) cdioByExt.set(extId, []);
    cdioByExt.get(extId).push({
      optionId: Number(r.ChrCustomizationOptionID) || 0,
      choiceId: Number(r.ChrCustomizationChoiceID) || 0,
    });
  }

  const custOptModel = new Map();
  for (const r of loadDb2Csv('ChrCustomizationOption')) {
    const id = Number(r.ID);
    if (id) custOptModel.set(id, Number(r.ChrModelID) || 0);
  }

  const elemByChoice = new Map();
  for (const r of loadDb2Csv('ChrCustomizationElement')) {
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
  for (const r of loadDb2Csv('ChrCustomizationGeoset')) {
    const id = Number(r.ID);
    if (id) custGeoMap.set(id, { group: Number(r.GeosetType), value: Number(r.GeosetID) });
  }

  const custMatMap = new Map();
  for (const r of loadDb2Csv('ChrCustomizationMaterial')) {
    const id = Number(r.ID);
    if (id) custMatMap.set(id, { targetId: Number(r.ChrModelTextureTargetID) || 0, matResId: Number(r.MaterialResourcesID) || 0 });
  }

  const chrModelMap = new Map();
  for (const r of loadDb2Csv('ChrModel')) {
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
  for (const r of loadDb2Csv('ChrRaceXChrModel')) {
    const cm = chrModelMap.get(Number(r.ChrModelID));
    if (!cm) continue;
    const raceSexKey = `${Number(r.ChrRacesID)}:${Number(r.Sex)}`;
    if (!chrModelsByRaceSex.has(raceSexKey)) chrModelsByRaceSex.set(raceSexKey, []);
    chrModelsByRaceSex.get(raceSexKey).push(cm);
  }

  const targetTexTypeByLayout = new Map();
  for (const r of loadDb2Csv('ChrModelTextureLayer')) {
    const layoutId = Number(r.CharComponentTextureLayoutsID) || 0;
    const targetId = Number(r.ChrModelTextureTargetID_0) || 0;
    const tt = Number(r.TextureType) || 0;
    if (!layoutId || !targetId || !tt) continue;
    if (!targetTexTypeByLayout.has(layoutId)) targetTexTypeByLayout.set(layoutId, new Map());
    const map = targetTexTypeByLayout.get(layoutId);
    if (!map.has(targetId)) map.set(targetId, tt);
  }

  return {
    cdiMap,
    cmdMap,
    cdieMap,
    geosetByCdi,
    tfdByMat,
    cdioByExt,
    custOptModel,
    elemByChoice,
    custGeoMap,
    custMatMap,
    chrModelsByRaceSex,
    targetTexTypeByLayout,
  };
}

function resolveCustomizationInfo(cdi, idx, m2FileDataId) {
  const extId = Number(cdi.ExtendedDisplayInfoID) || 0;
  if (!extId) return null;
  const cdie = idx.cdieMap.get(extId);
  if (!cdie) return null;

  const raceId = Number(cdie.DisplayRaceID) || 1;
  const gender = Number(cdie.DisplaySexID) || 0;
  const hdBakeMat = Number(cdie.HDBakeMaterialResourcesID) || 0;
  const bakeMat = Number(cdie.BakeMaterialResourcesID) || 0;
  let bakedSkinFid = (hdBakeMat > 0 ? idx.tfdByMat.get(hdBakeMat)?.fid : 0)
    || (bakeMat > 0 ? idx.tfdByMat.get(bakeMat)?.fid : 0)
    || 0;

  const customGeosets = new Map();
  const customTextures = new Map();

  const candidates = idx.chrModelsByRaceSex.get(`${raceId}:${gender}`) || [];
  let matchedChrModel = null;
  if (candidates.length > 0) {
    matchedChrModel = candidates.find((c) => m2FileDataId > 0 && c.m2Fid === m2FileDataId) || candidates[0];
  }
  const targetTexMap = matchedChrModel ? idx.targetTexTypeByLayout.get(matchedChrModel.layoutId) : null;

  const rawOpts = idx.cdioByExt.get(extId) || [];
  if (rawOpts.length > 0) {
    const targetChrModelId = matchedChrModel?.id || 0;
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
          if (g && g.group >= 0) customGeosets.set(g.group, g.value);
        }
        if (el.materialId) {
          const m = idx.custMatMap.get(el.materialId);
          const fid = m ? (idx.tfdByMat.get(m.matResId)?.fid || 0) : 0;
          if (!fid) continue;
          const texType = targetTexMap?.get(m.targetId) || 0;
          if (texType === 1 && !bakedSkinFid) bakedSkinFid = fid;
          else if (texType > 1 && !customTextures.has(texType)) customTextures.set(texType, fid);
        }
      }
    }
  }

  return {
    extId,
    bakedSkinFid,
    capeTextureFid: 0,
    hairTextureFid: customTextures.get(6) || 0,
    customTextures,
    equipmentGeosets: customGeosets,
    customizationGeosets: customGeosets,
    attachments: [],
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

async function main() {
  console.log('Initializing Blizzard CASC cache & DB2 tables...');
  await initCASC({ quiet: false });
  const idx = buildDb2Indexes();
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const manifestEntries = {};

  for (const asset of FLIGHT_ASSETS) {
    try {
      let m2FileDataId = asset.m2FileDataId || 0;
      let textureVariations = [];
      let geosetOverrides = new Map();
      let humanoidInfo = null;

      if (asset.cdiId) {
        const cdi = idx.cdiMap.get(Number(asset.cdiId));
        if (!cdi) throw new Error(`Missing CDI ${asset.cdiId} in CreatureDisplayInfo.csv`);
        const cmd = idx.cmdMap.get(Number(cdi.ModelID));
        m2FileDataId = Number(cmd?.FileDataID) || 0;
        if (!m2FileDataId) throw new Error(`Missing CreatureModelData M2 for CDI ${asset.cdiId}`);
        textureVariations = [
          Number(cdi.TextureVariationFileDataID_0) || 0,
          Number(cdi.TextureVariationFileDataID_1) || 0,
          Number(cdi.TextureVariationFileDataID_2) || 0,
          Number(cdi.TextureVariationFileDataID_3) || 0,
        ];
        geosetOverrides = idx.geosetByCdi.get(Number(asset.cdiId)) || new Map();
        humanoidInfo = resolveCustomizationInfo(cdi, idx, m2FileDataId);
      }

      const { glbBuffer, stats } = await convertBossM2ToGlb({
        bossId: asset.cdiId || asset.id,
        bossName: asset.name,
        m2FileDataId,
        textureVariations,
        geosetOverrides,
        humanoidInfo,
        fetchCASC,
        maxTextureSize: MAX_TEXTURE_SIZE,
        webpQuality: WEBP_QUALITY,
        includeFlightAnims: true,
      });

      verifyGlbBuffer(glbBuffer);
      if ((stats.triangles || 0) < 4) {
        throw new Error(`Degenerate mesh (${stats.triangles || 0} triangles)`);
      }

      const outPath = path.join(OUT_DIR, asset.filename);
      fs.writeFileSync(outPath, glbBuffer);

      const entry = {
        id: asset.id,
        name: asset.name,
        kind: asset.kind,
        url: `/src/models/${asset.filename}`,
        sizeBytes: glbBuffer.byteLength,
        m2FileDataId,
        ...(asset.cdiId ? { cdiId: asset.cdiId } : {}),
        triangles: stats.triangles,
        textures: stats.textures,
        height: stats.height,
        radius: stats.radius,
        animations: stats.animations || [],
        ...(stats.m2Emitters ? { m2Emitters: stats.m2Emitters } : {}),
      };
      manifestEntries[asset.id] = entry;
      console.log(
        `✓ ${asset.filename} (${(glbBuffer.byteLength / 1024).toFixed(1)} KB, ${stats.triangles} tris, clips: [${(stats.animations || []).join(', ')}])`,
      );
    } catch (err) {
      if (asset.optional) {
        console.warn(`⚠ Skipping optional ${asset.filename}: ${err.message}`);
      } else {
        console.error(`✗ Failed ${asset.filename}: ${err.message}`);
        throw err;
      }
    }
  }

  const manifestJs = `// Auto-generated by scripts/extract-flight-assets.mjs
// Self-hosted spaceships & true-animated hero flying mounts for the 3D Space Explorer.

export const FLIGHT_MODELS_MANIFEST = ${JSON.stringify(manifestEntries, null, 2)};

export const flightModelsList = Object.values(FLIGHT_MODELS_MANIFEST);
`;

  fs.writeFileSync(MANIFEST_PATH, manifestJs, 'utf8');
  console.log(`\nWrote manifest: ${MANIFEST_PATH} (${Object.keys(manifestEntries).length} models)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
