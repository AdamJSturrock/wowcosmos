#!/usr/bin/env node
// Builds compact, edition-accurate gathering node shards in src/gathering/:
//   - catalog.json   (shared node metadata: name, category, skill min, rare flag, expansion)
//   - forever.json   (WoW: Forever — official Forever herbs/mines + Classic Azeroth fishing/treasures)
//   - classic.json   (Classic Era — pre-Cataclysm EK/Kalimdor herbs, mines, fishing, treasures)
//   - tbc-wrath.json (TBC & Wrath of the Lich King — pre-Cata EK/Kalimdor + Outland + Northrend + Gas)
//   - retail.json    (Cataclysm through Midnight — all Retail zones & realms)
//
// Data sources (open community GatherMate2 / GatherMate2_Data Lua tables):
//   - https://github.com/Nevcairiel/GatherMate2 (Constants.lua)
//   - https://github.com/Nevcairiel/GatherMate2_Data (forever/ & retail/)
//   - https://github.com/Thurdi/GatherMate2_Data_Classic (Classic Era)

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { editions } from '../src/editions.js';

const OUT_DIR = new URL('../src/gathering/', import.meta.url);

const URLS = {
  constants: 'https://raw.githubusercontent.com/Nevcairiel/GatherMate2/master/Constants.lua',
  foreverHerb: 'https://raw.githubusercontent.com/Nevcairiel/GatherMate2_Data/master/forever/HerbalismData.lua',
  foreverMine: 'https://raw.githubusercontent.com/Nevcairiel/GatherMate2_Data/master/forever/MiningData.lua',
  classicHerb: 'https://raw.githubusercontent.com/Thurdi/GatherMate2_Data_Classic/master/GatherMate2_Data/HerbalismData.lua',
  classicMine: 'https://raw.githubusercontent.com/Thurdi/GatherMate2_Data_Classic/master/GatherMate2_Data/MiningData.lua',
  classicFish: 'https://raw.githubusercontent.com/Thurdi/GatherMate2_Data_Classic/master/GatherMate2_Data/FishData.lua',
  classicTreasure: 'https://raw.githubusercontent.com/Thurdi/GatherMate2_Data_Classic/master/GatherMate2_Data/TreasureData.lua',
  retailHerb: 'https://raw.githubusercontent.com/Nevcairiel/GatherMate2_Data/master/retail/HerbalismData.lua',
  retailMine: 'https://raw.githubusercontent.com/Nevcairiel/GatherMate2_Data/master/retail/MiningData.lua',
  retailFish: 'https://raw.githubusercontent.com/Nevcairiel/GatherMate2_Data/master/retail/FishData.lua',
  retailTreasure: 'https://raw.githubusercontent.com/Nevcairiel/GatherMate2_Data/master/retail/TreasureData.lua',
  retailGas: 'https://raw.githubusercontent.com/Nevcairiel/GatherMate2_Data/master/retail/GasData.lua',
};

const EXPANSION_MAP = {
  LE_EXPANSION_CLASSIC: 'classic',
  LE_EXPANSION_BURNING_CRUSADE: 'burning-crusade',
  LE_EXPANSION_WRATH_OF_THE_LICH_KING: 'wrath',
  LE_EXPANSION_CATACLYSM: 'cataclysm',
  LE_EXPANSION_MISTS_OF_PANDARIA: 'mists',
  LE_EXPANSION_WARLORDS_OF_DRAENOR: 'warlords',
  LE_EXPANSION_LEGION: 'legion',
  LE_EXPANSION_BATTLE_FOR_AZEROTH: 'battle-for-azeroth',
  LE_EXPANSION_SHADOWLANDS: 'shadowlands',
  LE_EXPANSION_DRAGONFLIGHT: 'dragonflight',
  LE_EXPANSION_WAR_WITHIN: 'the-war-within',
  LE_EXPANSION_MIDNIGHT: 'midnight',
};

// Classic / TBC / Wrath / Cata skill thresholds (min skill to gather)
const SKILL_BY_NAME = {
  // Herbalism — Classic / Forever
  'Peacebloom': 1,
  'Silverleaf': 1,
  'Earthroot': 15,
  'Mageroyal': 50,
  'Briarthorn': 70,
  'Stranglekelp': 85,
  'Bruiseweed': 100,
  'Wild Steelbloom': 115,
  'Grave Moss': 120,
  'Kingsblood': 125,
  'Liferoot': 150,
  'Fadeleaf': 160,
  'Goldthorn': 170,
  "Khadgar's Whisker": 185,
  'Wintersbite': 195,
  'Dragon\'s Teeth': 195,
  'Firebloom': 205,
  'Purple Lotus': 210,
  "Arthas' Tears": 220,
  'Sungrass': 230,
  'Blindweed': 235,
  'Ghost Mushroom': 245,
  'Gromsblood': 250,
  'Golden Sansam': 260,
  'Dreamfoil': 270,
  'Mountain Silversage': 280,
  'Demonsage': 285,
  'Plaguebloom': 285,
  'Sorrowmoss': 285,
  'Icecap': 290,
  'Black Lotus': 300,
  'Bloodthistle': 1,
  // Herbalism — TBC
  'Felweed': 300,
  'Dreaming Glory': 315,
  'Ragveil': 325,
  'Flame Cap': 335,
  'Terocone': 325,
  'Ancient Lichen': 340,
  'Netherbloom': 350,
  'Nightmare Vine': 365,
  'Mana Thistle': 375,
  // Herbalism — Wrath
  'Goldclover': 350,
  'Tiger Lily': 375,
  'Talandra\'s Rose': 385,
  'Adder\'s Tongue': 400,
  'Lichbloom': 425,
  'Icethorn': 435,
  'Frost Lotus': 450,
  'Firethorn': 360,
  'Deadnettle': 375,
  // Herbalism — Cataclysm
  'Cinderbloom': 425,
  'Stormvine': 425,
  'Azshara\'s Veil': 425,
  'Heartblossom': 475,
  'Whiptail': 500,
  'Twilight Jasmine': 525,
  // Mining — Classic / Forever
  'Copper Vein': 1,
  'Tin Vein': 65,
  'Incendicite Mineral Vein': 65,
  'Silver Vein': 75,
  'Ooze Covered Silver Vein': 75,
  'Iron Deposit': 125,
  'Indurium Mineral Vein': 150,
  'Gold Vein': 155,
  'Ooze Covered Gold Vein': 155,
  'Lesser Bloodstone Deposit': 75,
  'Mithril Deposit': 175,
  'Ooze Covered Mithril Deposit': 175,
  'Truesilver Deposit': 230,
  'Ooze Covered Truesilver Deposit': 230,
  'Dark Iron Deposit': 230,
  'Small Thorium Vein': 245,
  'Heavy Thorium Vein': 275,
  'Ooze Covered Thorium Vein': 245,
  'Rich Thorium Vein': 275,
  'Ooze Covered Rich Thorium Vein': 275,
  'Hakkari Thorium Vein': 275,
  'Small Obsidian Chunk': 305,
  'Large Obsidian Chunk': 305,
  // Mining — TBC
  'Fel Iron Deposit': 300,
  'Adamantite Deposit': 325,
  'Rich Adamantite Deposit': 350,
  'Khorium Vein': 375,
  'Nethercite Deposit': 350,
  // Mining — Wrath
  'Cobalt Deposit': 350,
  'Rich Cobalt Deposit': 375,
  'Saronite Deposit': 400,
  'Rich Saronite Deposit': 425,
  'Pure Saronite Deposit': 450,
  'Titanium Vein': 450,
  // Mining — Cataclysm
  'Obsidium Deposit': 425,
  'Rich Obsidium Deposit': 450,
  'Elementium Vein': 475,
  'Rich Elementium Vein': 500,
  'Pyrite Deposit': 525,
  'Rich Pyrite Deposit': 525,
  // Fishing pools — Classic / Forever
  'Floating Debris': 1,
  'Floating Wreckage': 1,
  'Sagefish School': 1,
  'Oily Blackmouth School': 1,
  'School of Deviate Fish': 1,
  'Firefin Snapper School': 75,
  'Greater Sagefish School': 150,
  'Stonescale Eel Swarm': 205,
  'School of Tastyfish': 1,
  'Schooner Wreckage': 75,
  'Waterlogged Wreckage Pool': 150,
  'Bloodsail Wreckage Pool': 150,
  'Floating Wreckage Pool': 205,
};

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'WoWCosmos-GatheringExtractor/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

function parseConstants(lua) {
  const catMap = {
    'Fishing': 'fish',
    'Mining': 'mine',
    'Herb Gathering': 'herb',
    'Treasure': 'treasure',
    'Extract Gas': 'gas',
  };
  const nodes = new Map();

  // 1. Parse node_ids (lines between local node_ids = { and GatherMate.nodeIDs)
  const idStart = lua.indexOf('local node_ids = {');
  const idEnd = lua.indexOf('GatherMate.nodeIDs', idStart);
  const idBlock = lua.slice(idStart, idEnd);

  let currentCat = null;
  let currentNestedName = null;
  let depth = 0;
  for (const rawLine of idBlock.split(/\r?\n/)) {
    const line = rawLine.replace(/--.*$/, '').trim();
    if (!line) continue;
    const catMatch = line.match(/^\["([^"]+)"\]\s*=\s*\{/);
    if (catMatch && depth === 1) {
      currentCat = catMap[catMatch[1]] || null;
      depth++;
      continue;
    }
    const openCount = (line.match(/\{/g) || []).length;
    const closeCount = (line.match(/\}/g) || []).length;
    if (currentCat && depth === 2) {
      const simple = line.match(/^\["([^"]+)"\]\s*=\s*(\d+)/);
      if (simple) {
        const [, name, numStr] = simple;
        const id = Number(numStr);
        if (!nodes.has(id)) nodes.set(id, { name, cat: currentCat });
      } else {
        const nested = line.match(/^\["([^"]+)"\]\s*=\s*\{?$/);
        if (nested) currentNestedName = nested[1];
      }
    } else if (currentCat && currentNestedName && depth >= 3) {
      const idLine = line.match(/^id\s*=\s*(\d+)/);
      if (idLine) {
        const id = Number(idLine[1]);
        if (!nodes.has(id)) nodes.set(id, { name: currentNestedName, cat: currentCat });
      }
      const oldIds = line.match(/^old_ids\s*=\s*\{([^}]+)\}/);
      if (oldIds) {
        for (const num of oldIds[1].matchAll(/\d+/g)) {
          const oid = Number(num[0]);
          if (!nodes.has(oid)) nodes.set(oid, { name: currentNestedName, cat: currentCat });
        }
      }
    }
    depth += openCount - closeCount;
    if (closeCount > 0 && depth <= 2) currentNestedName = null;
    if (closeCount > 0 && depth <= 1) currentCat = null;
  }

  // 2. Parse rare_spawns
  const rareStart = lua.indexOf('local rare_spawns = {');
  const rareEnd = lua.indexOf('GatherMate.rareNodes', rareStart);
  if (rareStart !== -1 && rareEnd !== -1) {
    const rareBlock = lua.slice(rareStart, rareEnd);
    for (const m of rareBlock.matchAll(/\[(\d+)\]\s*=\s*\{/g)) {
      const id = Number(m[1]);
      if (nodes.has(id)) nodes.get(id).rare = true;
    }
  }

  // 3. Parse node_expansion
  const expStart = lua.indexOf('local node_expansion = {');
  const expEnd = lua.indexOf('GatherMate.nodeExpansion', expStart);
  if (expStart !== -1 && expEnd !== -1) {
    const expBlock = lua.slice(expStart, expEnd);
    for (const m of expBlock.matchAll(/\[(\d+)\]\s*=\s*(LE_EXPANSION_[A-Z_]+)/g)) {
      const id = Number(m[1]);
      const exp = EXPANSION_MAP[m[2]];
      if (nodes.has(id) && exp) nodes.get(id).exp = exp;
    }
  }

  // Attach skills + mark classic rare nodes
  for (const [, meta] of nodes) {
    if (SKILL_BY_NAME[meta.name] != null) meta.skill = SKILL_BY_NAME[meta.name];
    if (meta.name === 'Black Lotus' || meta.name === 'Rich Thorium Vein' || meta.name === 'Silver Vein' || meta.name === 'Gold Vein' || meta.name === 'Truesilver Deposit' || meta.name === 'Khorium Vein' || meta.name === 'Titanium Vein') {
      meta.rare = true;
    }
  }

  // Classic fishing pool IDs (commented out in Retail Constants.lua but used in Classic Era DBs)
  const classicFishFallback = {
    102: { name: 'Patch of Elemental Water', cat: 'fish', exp: 'classic', skill: 205 },
    104: { name: 'Oil Spill', cat: 'fish', exp: 'classic', skill: 1 },
    111: { name: 'Muddy Churning Water', cat: 'fish', exp: 'classic', skill: 300 },
    136: { name: 'Lesser Sagefish School', cat: 'fish', exp: 'classic', skill: 1 },
    137: { name: 'Lesser Oily Blackmouth School', cat: 'fish', exp: 'classic', skill: 1 },
    138: { name: 'Sparse Oily Blackmouth School', cat: 'fish', exp: 'classic', skill: 1 },
    139: { name: 'Abundant Oily Blackmouth School', cat: 'fish', exp: 'classic', skill: 1 },
    140: { name: 'Teeming Oily Blackmouth School', cat: 'fish', exp: 'classic', skill: 1 },
    141: { name: 'Lesser Firefin Snapper School', cat: 'fish', exp: 'classic', skill: 75 },
    142: { name: 'Sparse Firefin Snapper School', cat: 'fish', exp: 'classic', skill: 75 },
    143: { name: 'Abundant Firefin Snapper School', cat: 'fish', exp: 'classic', skill: 75 },
    144: { name: 'Teeming Firefin Snapper School', cat: 'fish', exp: 'classic', skill: 75 },
    145: { name: 'Lesser Floating Debris', cat: 'fish', exp: 'classic', skill: 1 },
    146: { name: 'Sparse Schooner Wreckage', cat: 'fish', exp: 'classic', skill: 75 },
    147: { name: 'Abundant Bloodsail Wreckage', cat: 'fish', exp: 'classic', skill: 150 },
    148: { name: 'Teeming Floating Wreckage', cat: 'fish', exp: 'classic', skill: 150 },
    511: { name: "Un'Goro Dirt Pile", cat: 'treasure', exp: 'classic' },
    513: { name: 'Blood of Heroes', cat: 'treasure', exp: 'classic', rare: true },
  };
  for (const [idStr, meta] of Object.entries(classicFishFallback)) {
    const id = Number(idStr);
    if (!nodes.has(id)) nodes.set(id, meta);
  }

  return nodes;
}

/**
 * Parses a GatherMate2_Data Lua table of the form:
 *   GatherMateData2HerbDB = {
 *     [zoneId] = {
 *       [coordInt] = nodeId,
 *     }
 *   }
 * Handles both same-line `[zoneId] = {` and next-line `[zoneId] =\n {` styles.
 * Returns Map<number, Array<[nodeId, x1000, y1000]>>
 */
function parseDataLua(lua) {
  const byMap = new Map();
  let currentMap = null;
  for (const rawLine of lua.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const mapMatch = line.match(/^\[(\d+)\]\s*=\s*\{?$/);
    if (mapMatch) {
      currentMap = Number(mapMatch[1]);
      if (!byMap.has(currentMap)) byMap.set(currentMap, []);
      continue;
    }
    if (line === '{') continue;
    if (line === '},' || line === '}') {
      currentMap = null;
      continue;
    }
    if (currentMap != null) {
      const nodeMatch = line.match(/^\[(\d+)\]\s*=\s*(\d+)/);
      if (nodeMatch) {
        const coord = Number(nodeMatch[1]);
        const nodeId = Number(nodeMatch[2]);
        // GatherMate2 format: XXXXYYYYLL (10 digits; leading zeros stripped in Lua numbers!)
        // floor(coord / 1e6) is X in 0..10000; floor((coord % 1e6) / 100) is Y in 0..10000
        const x10000 = Math.floor(coord / 1000000);
        const y10000 = Math.floor((coord % 1000000) / 100);
        const x1000 = Math.max(0, Math.min(1000, Math.round(x10000 / 10)));
        const y1000 = Math.max(0, Math.min(1000, Math.round(y10000 / 10)));
        if (x1000 === 0 && y1000 === 0) continue;
        byMap.get(currentMap).push([nodeId, x1000, y1000]);
      }
    }
  }
  return byMap;
}

/**
 * Deduplicate very close nodes of the SAME nodeId within a grid cell (e.g., 4/1000 = 0.4% of zone)
 * so huge WoWHead dumps stay lightweight and crisp without losing any spawn cluster.
 */
function dedupeZoneNodes(entries, cellSize = 4) {
  const seen = new Set();
  const out = [];
  for (const [nodeId, x, y] of entries) {
    const gx = Math.round(x / cellSize);
    const gy = Math.round(y / cellSize);
    const key = `${nodeId}:${gx}:${gy}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(nodeId, x, y);
  }
  return out;
}

function buildZoneIdLookups(mapIndexLua) {
  const extractMapId = z => {
    const art = z.art || '';
    const img = z.image || '';
    const m = art.match(/\/zones\/(\d+)\//) || art.match(/-(\d+)$/) || img.match(/\/(\d+)(?:-explored)?\.(?:webp|jpg)$/);
    return m ? Number(m[1]) : null;
  };

  const foreverByMapId = new Map();
  for (const z of editions.forever.zones) {
    if (z.kind === 'capital') continue;
    const id = extractMapId(z);
    if (id) foreverByMapId.set(id, z.id);
  }

  const classicByMapId = new Map();
  for (const z of editions.classic.zones) {
    if (z.kind === 'capital') continue;
    const id = extractMapId(z);
    if (id) classicByMapId.set(id, z.id);
  }

  // Retail mapId -> placeId (zone OR standalone region!)
  const retailValidPlaces = new Set([
    ...editions.retail.zones.map(z => z.id),
    ...editions.retail.regions.map(r => r.id),
  ]);
  const retailByMapId = new Map();
  for (const m of mapIndexLua.matchAll(/MapIdToPlace\[(\d+)\]="([^"]+)"/g)) {
    const id = Number(m[1]);
    const place = m[2];
    if (retailValidPlaces.has(place)) retailByMapId.set(id, place);
  }
  // Explicit overrides for special Retail / Midnight / Cata / BfA / Argus / Vashj'ir map IDs
  const retailOverrides = {
    201: 'kelpthar-forest',
    207: 'deepholm',
    882: 'eredath-macaree',
    1355: 'nazjatar',
    1462: 'mechagon-island',
    1527: 'uldum',
    1530: 'vale-of-eternal-blossoms',
    2200: 'emerald-dream',
    2256: 'azj-kahet',
    2371: 'karesh',
    2393: 'silvermoon-city',
    2395: 'eversong-woods',
    2405: 'predacea',
    2413: 'harandar',
    2437: 'zulaman',
  };
  for (const [id, place] of Object.entries(retailOverrides)) {
    if (retailValidPlaces.has(place)) retailByMapId.set(Number(id), place);
  }

  return { foreverByMapId, classicByMapId, retailByMapId };
}

function mergeSources(sources, mapIdToPlace, catalog, cellSize = 4, filterMapIds = null) {
  const byPlace = new Map();
  const mapIdByPlace = new Map();
  const usedNodeIds = new Set();

  for (const { data, fallbackCat } of sources) {
    for (const [mapId, entries] of data) {
      if (filterMapIds && !filterMapIds(mapId)) continue;
      const placeId = mapIdToPlace.get(mapId);
      if (!placeId) continue;
      if (!byPlace.has(placeId)) {
        byPlace.set(placeId, []);
        mapIdByPlace.set(placeId, mapId);
      }
      const list = byPlace.get(placeId);
      for (const entry of entries) {
        const nodeId = entry[0];
        if (!catalog.has(nodeId)) {
          // Ensure unknown IDs still get a clean fallback label if ever encountered
          catalog.set(nodeId, { name: `Node #${nodeId}`, cat: fallbackCat });
        }
        usedNodeIds.add(nodeId);
        list.push(entry);
      }
    }
  }

  const zones = {};
  let totalNodes = 0;
  for (const [placeId, entries] of [...byPlace.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const packed = dedupeZoneNodes(entries, cellSize);
    if (packed.length === 0) continue;
    zones[placeId] = {
      mapId: mapIdByPlace.get(placeId),
      nodes: packed,
    };
    totalNodes += packed.length / 3;
  }

  return { zones, totalNodes, zoneCount: Object.keys(zones).length, usedNodeIds };
}

async function main() {
  console.log('Fetching GatherMate2 constants & datasets...');
  const [
    constantsLua,
    mapIndexLua,
    foreverHerbLua,
    foreverMineLua,
    classicHerbLua,
    classicMineLua,
    classicFishLua,
    classicTreasureLua,
    retailHerbLua,
    retailMineLua,
    retailFishLua,
    retailTreasureLua,
    retailGasLua,
  ] = await Promise.all([
    fetchText(URLS.constants),
    readFile(new URL('../addon/WoWCosmos/Data/MapIndex.lua', import.meta.url), 'utf8'),
    fetchText(URLS.foreverHerb),
    fetchText(URLS.foreverMine),
    fetchText(URLS.classicHerb),
    fetchText(URLS.classicMine),
    fetchText(URLS.classicFish),
    fetchText(URLS.classicTreasure),
    fetchText(URLS.retailHerb),
    fetchText(URLS.retailMine),
    fetchText(URLS.retailFish),
    fetchText(URLS.retailTreasure),
    fetchText(URLS.retailGas),
  ]);

  const catalog = parseConstants(constantsLua);
  console.log(`Parsed ${catalog.size} node types from GatherMate2 Constants.lua`);

  const foreverHerb = parseDataLua(foreverHerbLua);
  const foreverMine = parseDataLua(foreverMineLua);
  const classicHerb = parseDataLua(classicHerbLua);
  const classicMine = parseDataLua(classicMineLua);
  const classicFish = parseDataLua(classicFishLua);
  const classicTreasure = parseDataLua(classicTreasureLua);
  const retailHerb = parseDataLua(retailHerbLua);
  const retailMine = parseDataLua(retailMineLua);
  const retailFish = parseDataLua(retailFishLua);
  const retailTreasure = parseDataLua(retailTreasureLua);
  const retailGas = parseDataLua(retailGasLua);

  const { foreverByMapId, classicByMapId, retailByMapId } = buildZoneIdLookups(mapIndexLua);

  // 1. WoW: Forever shard (official Forever herbs + mines, plus Classic Azeroth fishing pools & treasures)
  const foreverShard = mergeSources([
    { data: foreverHerb, fallbackCat: 'herb' },
    { data: foreverMine, fallbackCat: 'mine' },
    { data: classicFish, fallbackCat: 'fish' },
    { data: classicTreasure, fallbackCat: 'treasure' },
  ], foreverByMapId, catalog, 4);

  // 2. Classic Era shard (pre-Cataclysm EK/Kalimdor)
  const classicShard = mergeSources([
    { data: classicHerb, fallbackCat: 'herb' },
    { data: classicMine, fallbackCat: 'mine' },
    { data: classicFish, fallbackCat: 'fish' },
    { data: classicTreasure, fallbackCat: 'treasure' },
  ], classicByMapId, catalog, 4);

  // 3. TBC & Wrath Era shard:
  //    Pre-Cataclysm EK/Kalimdor from Classic + Outland (100-109), Eversong/Ghostlands/Azuremyst/Bloodmyst/Quel'Danas (94,95,97,106,122),
  //    and Northrend (114-121, 123, 127) from Retail!
  const tbcWrathRetailIds = new Set([
    94, 95, 97, 100, 102, 104, 105, 106, 107, 108, 109, 122,
    114, 115, 116, 117, 118, 119, 120, 121, 123, 127,
  ]);
  const tbcWrathLookup = new Map([...classicByMapId]);
  for (const id of tbcWrathRetailIds) {
    if (retailByMapId.has(id)) tbcWrathLookup.set(id, retailByMapId.get(id));
  }
  const tbcWrathShard = mergeSources([
    { data: classicHerb, fallbackCat: 'herb' },
    { data: classicMine, fallbackCat: 'mine' },
    { data: classicFish, fallbackCat: 'fish' },
    { data: classicTreasure, fallbackCat: 'treasure' },
    { data: retailHerb, fallbackCat: 'herb' },
    { data: retailMine, fallbackCat: 'mine' },
    { data: retailFish, fallbackCat: 'fish' },
    { data: retailTreasure, fallbackCat: 'treasure' },
    { data: retailGas, fallbackCat: 'gas' },
  ], tbcWrathLookup, catalog, 5, mapId => classicByMapId.has(mapId) || tbcWrathRetailIds.has(mapId));

  // 4. Retail (Cataclysm -> Midnight) shard — 1.0% cell dedupe keeps the 200k+ dataset crisp & fast
  const retailShard = mergeSources([
    { data: retailHerb, fallbackCat: 'herb' },
    { data: retailMine, fallbackCat: 'mine' },
    { data: retailFish, fallbackCat: 'fish' },
    { data: retailTreasure, fallbackCat: 'treasure' },
    { data: retailGas, fallbackCat: 'gas' },
  ], retailByMapId, catalog, 10);

  // Build compact catalog containing only referenced node IDs
  const allUsed = new Set([
    ...foreverShard.usedNodeIds,
    ...classicShard.usedNodeIds,
    ...tbcWrathShard.usedNodeIds,
    ...retailShard.usedNodeIds,
  ]);
  const catalogNodes = {};
  for (const id of [...allUsed].sort((a, b) => a - b)) {
    const meta = catalog.get(id);
    if (!meta) continue;
    catalogNodes[id] = {
      name: meta.name,
      cat: meta.cat,
      ...(meta.skill != null ? { skill: meta.skill } : {}),
      ...(meta.rare ? { rare: true } : {}),
      ...(meta.exp ? { exp: meta.exp } : {}),
    };
  }

  const catalogJson = {
    generatedAt: new Date().toISOString(),
    attribution: 'Community gathering coordinates derived from GatherMate2_Data (WoW Forever, Classic Era, and Retail).',
    categories: {
      herb: { label: 'Herbalism', short: 'Herbs', color: '#58df7c' },
      mine: { label: 'Mining', short: 'Mining', color: '#f2b84b' },
      fish: { label: 'Fishing', short: 'Fishing', color: '#56c7f7' },
      treasure: { label: 'Treasures', short: 'Treasures', color: '#df94f7' },
      gas: { label: 'Gas Clouds', short: 'Gas', color: '#6ee7d4' },
    },
    nodes: catalogNodes,
  };

  await mkdir(OUT_DIR, { recursive: true });
  const writes = [
    ['catalog.json', catalogJson],
    ['forever.json', { shard: 'forever', zones: foreverShard.zones }],
    ['classic.json', { shard: 'classic', zones: classicShard.zones }],
    ['tbc-wrath.json', { shard: 'tbc-wrath', zones: tbcWrathShard.zones }],
    ['retail.json', { shard: 'retail', zones: retailShard.zones }],
  ];

  for (const [file, payload] of writes) {
    const str = JSON.stringify(payload);
    await writeFile(new URL(file, OUT_DIR), str);
    console.log(`Wrote src/gathering/${file} (${(str.length / 1024).toFixed(1)} KB)`);
  }

  console.log('Summary:');
  console.log(`  catalog:   ${Object.keys(catalogNodes).length} unique node types`);
  console.log(`  forever:   ${foreverShard.zoneCount} zones, ${foreverShard.totalNodes} nodes`);
  console.log(`  classic:   ${classicShard.zoneCount} zones, ${classicShard.totalNodes} nodes`);
  console.log(`  tbc-wrath: ${tbcWrathShard.zoneCount} zones, ${tbcWrathShard.totalNodes} nodes`);
  console.log(`  retail:    ${retailShard.zoneCount} zones, ${retailShard.totalNodes} nodes`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
