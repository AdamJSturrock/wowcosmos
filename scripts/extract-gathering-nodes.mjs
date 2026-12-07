#!/usr/bin/env node
// Builds compact, edition-accurate gathering node shards in src/gathering/:
//   - catalog.json   (shared node metadata: name, category, skill min, rare flag, expansion)
//   - forever.json   (WoW: Forever — official Forever herbs/mines/treasures/pools/waters across all zones & capitals)
//   - classic.json   (Classic Era — pre-Cataclysm EK/Kalimdor herbs, mines, cleaned fishing pools/waters, treasures)
//   - tbc-wrath.json (TBC & Wrath of the Lich King — pre-Cata EK/Kalimdor + Outland + Northrend + Gas Clouds)
//   - retail.json    (Cataclysm through Midnight — all Retail zones, realms, & Gas Clouds)
//
// Data sources (open community Lua databases):
//   - https://github.com/Nevcairiel/GatherMate2 (Constants.lua)
//   - https://github.com/Nevcairiel/GatherMate2_Data (forever/ & retail/)
//   - https://github.com/Thurdi/GatherMate2_Data_Classic (Classic Era)
//   - https://github.com/Wuild/GatherLite (WoW: Forever objects, pools, & open-water fishing spots)
//   - https://github.com/Questie/QuestieDB (WoW: Forever fishing pool objects & area map)

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { editions } from '../src/editions.js';

const OUT_DIR = new URL('../src/gathering/', import.meta.url);

const URLS = {
  constants: 'https://raw.githubusercontent.com/Nevcairiel/GatherMate2/master/Constants.lua',
  foreverHerb: 'https://raw.githubusercontent.com/Nevcairiel/GatherMate2_Data/master/forever/HerbalismData.lua',
  foreverMine: 'https://raw.githubusercontent.com/Nevcairiel/GatherMate2_Data/master/forever/MiningData.lua',
  gatherLiteForeverDb: 'https://raw.githubusercontent.com/Wuild/GatherLite/master/plugins/database/data/forever.lua',
  gatherLiteForeverFish: 'https://raw.githubusercontent.com/Wuild/GatherLite/master/plugins/fishing/data.lua',
  questieForeverObjects: 'https://raw.githubusercontent.com/Questie/QuestieDB/master/data/Forever/foreverObjectDB.lua',
  questieForeverAreaMap: 'https://raw.githubusercontent.com/Questie/QuestieDB/master/support/Forever/Zones/areaIdToUiMapId.lua',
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

// Supports both LE_EXPANSION_* and GatherMate2 Constants.lua local short aliases (CLASSIC, BC, WRATH, ...)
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
  CLASSIC: 'classic',
  BC: 'burning-crusade',
  WRATH: 'wrath',
  CATA: 'cataclysm',
  MOP: 'mists',
  WOD: 'warlords',
  LEGION: 'legion',
  BFA: 'battle-for-azeroth',
  SL: 'shadowlands',
  DF: 'dragonflight',
  TWW: 'the-war-within',
  MN: 'midnight',
};

const EXPANSION_ORDER = [
  'classic',
  'burning-crusade',
  'wrath',
  'cataclysm',
  'mists',
  'warlords',
  'legion',
  'battle-for-azeroth',
  'shadowlands',
  'dragonflight',
  'the-war-within',
  'midnight',
];

// Explicit expansion tags for fishing pools & treasures (GatherMate2 node_expansion omits Fishing/Treasure)
const CLASSIC_FISH_IDS = new Set([
  101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 120,
  133, 134, 135, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148,
]);
const TBC_FISH_IDS = new Set([112, 113, 114, 115, 116, 117, 118, 119]);
const WRATH_FISH_IDS = new Set([121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132]);
const CATA_PLUS_FISH_IDS = new Set([136]);

const CLASSIC_TREASURE_IDS = new Set([
  501, 502, 503, 504, 505, 506, 507, 508, 509, 510,
  511, 512, 513, 514, 515, 516, 517, 518, 519, 520,
]);
const TBC_TREASURE_IDS = new Set([521, 522, 523, 524, 525, 526, 527, 528, 529, 530, 531, 533, 537]);
const WRATH_TREASURE_IDS = new Set([532, 534, 535, 536, 538, 539, 540]);

// GasData.lua in GatherMate2_Data/retail/ still uses legacy pre-8.0 WorldMapArea IDs
const LEGACY_GAS_MAP_ID_TO_UIMAP = {
  467: 102, // Zangarmarsh (Swamp Gas)
  473: 104, // Shadowmoon Valley (Felmist)
  477: 107, // Nagrand (Windy Cloud)
  479: 109, // Netherstorm (Arcane Vortex)
  486: 114, // Borean Tundra (Steam Cloud)
  488: 115, // Dragonblight (Cinder Cloud)
  493: 119, // Sholazar Basin (Cinder Cloud / Steam Cloud)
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
  "Dragon's Teeth": 195,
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
  'Demonsage': 300,
  'Plaguebloom': 285,
  'Sorrowmoss': 285,
  'Icecap': 290,
  'Black Lotus': 300,
  'Bloodthistle': 1,
  // Forever-exclusive herbs
  'Hyjal Silphium': 1,
  'Tomb Weed': 1,
  'Nightmare Moss': 125,
  'Dreamroot': 205,
  'Star Lotus': 250,
  'Moonroot': 250,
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
  "Talandra's Rose": 385,
  "Adder's Tongue": 400,
  'Lichbloom': 425,
  'Icethorn': 435,
  'Frost Lotus': 450,
  'Firethorn': 360,
  'Deadnettle': 375,
  // Herbalism — Cataclysm
  'Cinderbloom': 425,
  'Stormvine': 425,
  "Azshara's Veil": 425,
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
  // Forever-exclusive veins
  'Cold Iron Deposit': 125,
  "Fool's Gold Vein": 175,
  'Starsilver Vein': 245,
  'Greater Moonstone Formation': 245,
  'Chunk of Amber': 1,
  'Large Chunk of Amber': 1,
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
  // Gas Clouds — TBC / Wrath
  'Windy Cloud': 305,
  'Swamp Gas': 305,
  'Arcane Vortex': 305,
  'Felmist': 305,
  'Steam Cloud': 380,
  'Cinder Cloud': 380,
  'Arctic Cloud': 380,
};

// Map WoW objectIDs (from GatherLite forever.lua & QuestieDB foreverObjectDB.lua) -> canonical catalog nodeId
const FOREVER_OBJECT_TO_NODE_ID = {
  // Herbs
  1617: 402,   // Silverleaf
  1618: 401,   // Peacebloom
  1619: 403,   // Earthroot
  1620: 404,   // Mageroyal
  1621: 405,   // Briarthorn
  1622: 408,   // Bruiseweed
  1623: 409,   // Wild Steelbloom
  1624: 411,   // Kingsblood
  1628: 410,   // Grave Moss
  2041: 412,   // Liferoot
  2042: 413,   // Fadeleaf
  2043: 415,   // Khadgar's Whisker
  2044: 416,   // Wintersbite
  2045: 407,   // Stranglekelp
  2046: 414,   // Goldthorn
  2866: 417,   // Firebloom
  142140: 418, // Purple Lotus
  142141: 420, // Arthas' Tears
  142142: 421, // Sungrass
  142143: 422, // Blindweed
  142144: 423, // Ghost Mushroom
  142145: 424, // Gromsblood
  176583: 425, // Golden Sansam
  176584: 426, // Dreamfoil
  176586: 427, // Mountain Silversage
  176587: 428, // Plaguebloom
  176588: 429, // Icecap
  176589: 431, // Black Lotus
  566786: 4401, // Demonsage (Forever)
  654624: 4402, // Hyjal Silphium (Forever)
  694732: 4403, // Tomb Weed (Forever)
  439557: 4404, // Nightmare Moss (Forever)
  439627: 4405, // Dreamroot (Forever)
  439762: 4406, // Star Lotus (Forever)
  439810: 4407, // Moonroot (Forever)
  // Mines
  1731: 201,   // Copper Vein
  1732: 202,   // Tin Vein
  1610: 219,   // Incendicite Mineral Vein
  1733: 204,   // Silver Vein
  1734: 205,   // Gold Vein
  1735: 203,   // Iron Deposit
  2040: 206,   // Mithril Deposit
  2047: 208,   // Truesilver Deposit
  2653: 218,   // Lesser Bloodstone Deposit
  165658: 217, // Dark Iron Deposit
  324: 214,    // Small Thorium Vein
  175404: 215, // Rich Thorium Vein
  181068: 225, // Small Obsidian Chunk
  181069: 226, // Large Obsidian Chunk
  566779: 4201, // Heavy Thorium Vein (Forever)
  439558: 4202, // Cold Iron Deposit (Forever)
  439628: 4203, // Fool's Gold Vein (Forever)
  439778: 4204, // Starsilver Vein (Forever)
  439815: 4205, // Greater Moonstone Formation (Forever)
  656332: 4206, // Chunk of Amber (Forever)
  656333: 4207, // Large Chunk of Amber (Forever)
  // Treasures
  2744: 501,   // Giant Clam
  106319: 502, // Battered Chest
  2850: 504,   // Solid Chest
  74448: 506,  // Large Solid Chest
  123330: 508, // Buccaneer's Strongbox
  153468: 509, // Large Mithril Bound Chest
  157936: 511, // Un'Goro Dirt Pile
  178244: 514, // Practice Lockbox
  179486: 515, // Battered Footlocker
  179487: 516, // Waterlogged Footlocker
  179492: 517, // Dented Footlocker
  179493: 518, // Mossy Footlocker
  179498: 519, // Scarlet Footlocker
  3714: 4502,  // Alliance Strongbox
  626718: 4501, // Dented Chest (Zephras Isle / Forever)
  // Official Fishing Pools
  180248: 120, // School of Tastyfish
  180582: 107, // Oily Blackmouth School
  180655: 103, // Floating Debris
  180656: 108, // Sagefish School
  180657: 105, // Firefin Snapper School
  180658: 109, // School of Deviate Fish
  180661: 104, // Oil Spill
  180662: 101, // Floating Wreckage
  180663: 108, // Sagefish School
  180664: 107, // Oily Blackmouth School
  180682: 107, // Oily Blackmouth School
  180683: 105, // Firefin Snapper School
  180684: 106, // Greater Sagefish School
  180685: 101, // Floating Wreckage
  180712: 110, // Stonescale Eel Swarm
  180750: 107, // Oily Blackmouth School
  180751: 101, // Floating Wreckage
  180752: 105, // Firefin Snapper School
  180753: 102, // Patch of Elemental Water
  180900: 107, // Oily Blackmouth School
  180901: 101, // Floating Wreckage
  180902: 105, // Firefin Snapper School
};

// Official WoW: Forever / Classic open-water fish catch spots (GatherLite plugins/fishing/data.lua)
const FOREVER_FISH_ITEM_CATALOG = {
  6291:  { id: 4101, name: 'Raw Brilliant Smallfish', cat: 'fish', exp: 'classic', skill: 1 },
  6317:  { id: 4102, name: 'Raw Loch Frenzy', cat: 'fish', exp: 'classic', skill: 1 },
  6358:  { id: 4103, name: 'Oily Blackmouth (Waters)', cat: 'fish', exp: 'classic', skill: 55 },
  6359:  { id: 4104, name: 'Firefin Snapper (Waters)', cat: 'fish', exp: 'classic', skill: 130 },
  6361:  { id: 4105, name: 'Raw Rainbow Fin Albacore', cat: 'fish', exp: 'classic', skill: 55 },
  6522:  { id: 4106, name: 'Deviate Fish (Waters)', cat: 'fish', exp: 'classic', skill: 1 },
  8365:  { id: 4107, name: 'Raw Mithril Head Trout', cat: 'fish', exp: 'classic', skill: 130 },
  13422: { id: 4108, name: 'Stonescale Eel (Waters)', cat: 'fish', exp: 'classic', skill: 205, rare: true },
  13754: { id: 4109, name: 'Raw Glossy Mightfish', cat: 'fish', exp: 'classic', skill: 205 },
  13755: { id: 4110, name: 'Raw Winter Squid', cat: 'fish', exp: 'classic', skill: 205, rare: true },
  13756: { id: 4111, name: 'Raw Summer Bass', cat: 'fish', exp: 'classic', skill: 205 },
  13757: { id: 4112, name: 'Lightning Eel', cat: 'fish', exp: 'classic', skill: 205 },
  13758: { id: 4113, name: 'Raw Redgill', cat: 'fish', exp: 'classic', skill: 205 },
  13759: { id: 4114, name: 'Raw Nightfin Snapper', cat: 'fish', exp: 'classic', skill: 205, rare: true },
  13760: { id: 4115, name: 'Raw Sunscale Salmon', cat: 'fish', exp: 'classic', skill: 205 },
  13888: { id: 4116, name: 'Darkclaw Lobster', cat: 'fish', exp: 'classic', skill: 300, rare: true },
  13889: { id: 4117, name: 'Raw Whitescale Salmon', cat: 'fish', exp: 'classic', skill: 205 },
  13893: { id: 4118, name: 'Large Raw Mightfish', cat: 'fish', exp: 'classic', skill: 300, rare: true },
  21071: { id: 4119, name: 'Raw Sagefish', cat: 'fish', exp: 'classic', skill: 55 },
  21153: { id: 4120, name: 'Raw Greater Sagefish', cat: 'fish', exp: 'classic', skill: 150, rare: true },
};

const FOREVER_CUSTOM_CATALOG = {
  4401: { name: 'Demonsage', cat: 'herb', exp: 'classic', skill: 300, rare: true },
  4402: { name: 'Hyjal Silphium', cat: 'herb', exp: 'classic', skill: 1 },
  4403: { name: 'Tomb Weed', cat: 'herb', exp: 'classic', skill: 1 },
  4404: { name: 'Nightmare Moss', cat: 'herb', exp: 'classic', skill: 125 },
  4405: { name: 'Dreamroot', cat: 'herb', exp: 'classic', skill: 205 },
  4406: { name: 'Star Lotus', cat: 'herb', exp: 'classic', skill: 250, rare: true },
  4407: { name: 'Moonroot', cat: 'herb', exp: 'classic', skill: 250 },
  4201: { name: 'Heavy Thorium Vein', cat: 'mine', exp: 'classic', skill: 275, rare: true },
  4202: { name: 'Cold Iron Deposit', cat: 'mine', exp: 'classic', skill: 125 },
  4203: { name: "Fool's Gold Vein", cat: 'mine', exp: 'classic', skill: 175 },
  4204: { name: 'Starsilver Vein', cat: 'mine', exp: 'classic', skill: 245, rare: true },
  4205: { name: 'Greater Moonstone Formation', cat: 'mine', exp: 'classic', skill: 245, rare: true },
  4206: { name: 'Chunk of Amber', cat: 'mine', exp: 'classic', skill: 1 },
  4207: { name: 'Large Chunk of Amber', cat: 'mine', exp: 'classic', skill: 1 },
  4501: { name: 'Dented Chest', cat: 'treasure', exp: 'classic' },
  4502: { name: 'Alliance Strongbox', cat: 'treasure', exp: 'classic' },
  225:  { name: 'Small Obsidian Chunk', cat: 'mine', exp: 'classic', skill: 305 },
  226:  { name: 'Large Obsidian Chunk', cat: 'mine', exp: 'classic', skill: 305, rare: true },
};

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'WoWCosmos-GatheringExtractor/2.0' } });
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

  // 3. Parse node_expansion (handles both LE_EXPANSION_* and local CLASSIC/BC/WRATH/... aliases)
  const expStart = lua.indexOf('local node_expansion = {');
  const expEnd = lua.indexOf('GatherMate.nodeExpansion', expStart);
  if (expStart !== -1 && expEnd !== -1) {
    const expBlock = lua.slice(expStart, expEnd);
    for (const rawLine of expBlock.split(/\r?\n/)) {
      const line = rawLine.replace(/--.*$/, '').trim();
      const m = line.match(/^\[(\d+)\]\s*=\s*([A-Z_]+)\b/);
      if (!m) continue;
      const id = Number(m[1]);
      const exp = EXPANSION_MAP[m[2]];
      if (nodes.has(id) && exp) nodes.get(id).exp = exp;
    }
  }

  // Classic fishing pool & treasure IDs (commented out in Retail Constants.lua but used in Classic/Forever DBs)
  const classicFishFallback = {
    102: { name: 'Patch of Elemental Water', cat: 'fish', exp: 'classic', skill: 205 },
    104: { name: 'Oil Spill', cat: 'fish', exp: 'classic', skill: 1 },
    111: { name: 'Muddy Churning Water', cat: 'fish', exp: 'classic', skill: 300 },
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
    if (!nodes.has(id)) nodes.set(id, { ...meta });
  }

  // Register Forever custom herbs/mines/treasures and Forever open-water fish catch spots
  for (const [idStr, meta] of Object.entries(FOREVER_CUSTOM_CATALOG)) {
    const id = Number(idStr);
    nodes.set(id, { ...nodes.get(id), ...meta });
  }
  for (const meta of Object.values(FOREVER_FISH_ITEM_CATALOG)) {
    nodes.set(meta.id, {
      name: meta.name,
      cat: meta.cat,
      exp: meta.exp,
      skill: meta.skill,
      ...(meta.rare ? { rare: true } : {}),
    });
  }

  // Assign accurate expansion metadata for fishing pools & treasures + attach skills + rare flags
  for (const [id, meta] of nodes) {
    if (!meta.exp) {
      if (CLASSIC_FISH_IDS.has(id) || CLASSIC_TREASURE_IDS.has(id)) meta.exp = 'classic';
      else if (TBC_FISH_IDS.has(id) || TBC_TREASURE_IDS.has(id)) meta.exp = 'burning-crusade';
      else if (WRATH_FISH_IDS.has(id) || WRATH_TREASURE_IDS.has(id)) meta.exp = 'wrath';
      else if (CATA_PLUS_FISH_IDS.has(id)) meta.exp = 'cataclysm';
    }
    if (SKILL_BY_NAME[meta.name] != null) meta.skill = SKILL_BY_NAME[meta.name];
    if (
      meta.name === 'Black Lotus' ||
      meta.name === 'Rich Thorium Vein' ||
      meta.name === 'Heavy Thorium Vein' ||
      meta.name === 'Silver Vein' ||
      meta.name === 'Gold Vein' ||
      meta.name === 'Truesilver Deposit' ||
      meta.name === 'Khorium Vein' ||
      meta.name === 'Titanium Vein' ||
      meta.name === 'Demonsage' ||
      meta.name === 'Star Lotus' ||
      meta.name === 'Starsilver Vein' ||
      meta.name === 'Greater Moonstone Formation'
    ) {
      meta.rare = true;
    }
  }

  return nodes;
}

/**
 * Parses a GatherMate2_Data Lua table of the form:
 *   GatherMateData2HerbDB = { [zoneId] = { [coordInt] = nodeId } }
 * Returns Map<number, Array<[nodeId, x1000, y1000]>>
 */
function parseDataLua(lua, mapIdRemap = null) {
  const byMap = new Map();
  let currentMap = null;
  for (const rawLine of lua.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const mapMatch = line.match(/^\[(\d+)\]\s*=\s*\{?$/);
    if (mapMatch) {
      const rawId = Number(mapMatch[1]);
      currentMap = mapIdRemap ? (mapIdRemap[rawId] ?? rawId) : rawId;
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
 * Parses Wuild/GatherLite `plugins/database/data/forever.lua`:
 *   addon.predefined = { [objectID] = { [uiMapID] = { x, y, ... } } }
 * Splits into category maps so Forever herbs/mines/treasures/pools can be merged cleanly.
 */
function parseGatherLiteForeverDb(lua, catalog) {
  const byCat = {
    herb: new Map(),
    mine: new Map(),
    fish: new Map(),
    treasure: new Map(),
  };

  const blocks = lua.split(/\n    \[(?=\d+\] = \{)/).slice(1);
  for (const blk of blocks) {
    const oidMatch = blk.match(/^(\d+)\]\s*=\s*\{/);
    if (!oidMatch) continue;
    const oid = Number(oidMatch[1]);
    const nodeId = FOREVER_OBJECT_TO_NODE_ID[oid];
    if (!nodeId) continue;
    const meta = catalog.get(nodeId);
    if (!meta || !byCat[meta.cat]) continue;
    const targetMap = byCat[meta.cat];

    for (const m of blk.matchAll(/\[(\d+)\]\s*=\s*\{([\s\S]*?)\}/g)) {
      const mapId = Number(m[1]);
      const nums = (m[2].match(/\d+\.\d+|\d+/g) || []).map(Number);
      if (nums.length < 2) continue;
      if (!targetMap.has(mapId)) targetMap.set(mapId, []);
      const list = targetMap.get(mapId);
      for (let i = 0; i + 1 < nums.length; i += 2) {
        const x1000 = Math.max(0, Math.min(1000, Math.round(nums[i] * 1000)));
        const y1000 = Math.max(0, Math.min(1000, Math.round(nums[i + 1] * 1000)));
        if (x1000 === 0 && y1000 === 0) continue;
        list.push([nodeId, x1000, y1000]);
      }
    }
  }
  return byCat;
}

/**
 * Parses Wuild/GatherLite `plugins/fishing/data.lua` (reported WoW: Forever Wowhead fish catch spots).
 * Returns Map<uiMapId, Array<[nodeId, x1000, y1000]>>
 */
function parseGatherLiteForeverFish(lua) {
  const byMap = new Map();
  for (const m of lua.matchAll(/\{itemID=(\d+),[\s\S]*?maps=\{([\s\S]*?)\}\}/g)) {
    const itemId = Number(m[1]);
    const fishMeta = FOREVER_FISH_ITEM_CATALOG[itemId];
    if (!fishMeta) continue;
    const body = m[2];
    for (const mm of body.matchAll(/\[(\d+)\]=\{([^}]+)\}/g)) {
      const mapId = Number(mm[1]);
      const nums = mm[2].split(',').map(Number);
      if (nums.length < 2) continue;
      if (!byMap.has(mapId)) byMap.set(mapId, []);
      const list = byMap.get(mapId);
      for (let i = 0; i + 1 < nums.length; i += 2) {
        if (!Number.isFinite(nums[i]) || !Number.isFinite(nums[i + 1])) continue;
        const x1000 = Math.max(0, Math.min(1000, Math.round(nums[i] * 1000)));
        const y1000 = Math.max(0, Math.min(1000, Math.round(nums[i + 1] * 1000)));
        if (x1000 === 0 && y1000 === 0) continue;
        list.push([fishMeta.id, x1000, y1000]);
      }
    }
  }
  return byMap;
}

/**
 * Parses QuestieDB `foreverObjectDB.lua` for official WoW: Forever fishing pool spawns
 * (School of Tastyfish, School of Deviate Fish, Patch of Elemental Water, Sagefish School, etc.)
 * mapped from MaNGOS areaId -> uiMapId via `areaIdToUiMapId.lua`.
 */
function parseQuestieForeverFishingPools(objectLua, areaMapLua) {
  const areaToUiMap = new Map();
  for (const m of areaMapLua.matchAll(/\[(\d+)\]\s*=\s*(\d+)/g)) {
    areaToUiMap.set(Number(m[1]), Number(m[2]));
  }

  const byMap = new Map();
  for (const rawLine of objectLua.split(/\r?\n/)) {
    const idMatch = rawLine.match(/^\s*\[(\d+)\]\s*=\s*\{/);
    if (!idMatch) continue;
    const oid = Number(idMatch[1]);
    const nodeId = FOREVER_OBJECT_TO_NODE_ID[oid];
    if (!nodeId || !CLASSIC_FISH_IDS.has(nodeId)) continue;

    // Extract spawns table: {[areaId]={{x,y},{x,y},...}, ...}
    for (const am of rawLine.matchAll(/\[(\d+)\]=\{(\{[\d.,\-\s{}]+\})\}/g)) {
      const areaId = Number(am[1]);
      const mapId = areaToUiMap.get(areaId);
      if (!mapId) continue;
      if (!byMap.has(mapId)) byMap.set(mapId, []);
      const list = byMap.get(mapId);
      for (const pm of am[2].matchAll(/\{(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)\}/g)) {
        const x1000 = Math.max(0, Math.min(1000, Math.round(Number(pm[1]) * 10)));
        const y1000 = Math.max(0, Math.min(1000, Math.round(Number(pm[2]) * 10)));
        if (x1000 === 0 && y1000 === 0) continue;
        list.push([nodeId, x1000, y1000]);
      }
    }
  }
  return byMap;
}

/**
 * Reprojects coordinates between Classic Era and WoW: Forever when a zone's UiMapAssignment
 * bounds changed (Mulgore, Eastern Plaguelands, Redridge Mountains) so coordinates align with 0 drift.
 */
function buildFrameReprojector(fromEdition, toEdition) {
  const extractMapId = z => {
    const art = z.art || '';
    const m = art.match(/\/zones\/(\d+)\//) || art.match(/-(\d+)$/);
    return m ? Number(m[1]) : null;
  };
  const transforms = new Map();
  for (const fz of fromEdition.zones) {
    if (fz.kind === 'capital' || !fz.bounds) continue;
    const tz = toEdition.zoneById.get(fz.id);
    if (!tz?.bounds) continue;
    const maxDiff = Math.max(...fz.bounds.map((v, i) => Math.abs(v - tz.bounds[i])));
    if (maxDiff < 0.001) continue;
    const mapId = extractMapId(fz) || extractMapId(tz);
    if (!mapId) continue;
    const [fl, ft, fr, fb] = fz.bounds;
    const [tl, tt, tr, tb] = tz.bounds;
    transforms.set(mapId, { fl, ft, fw: fr - fl, fh: fb - ft, tl, tt, tw: tr - tl, th: tb - tt });
  }
  return function reprojectMapData(dataMap) {
    const out = new Map();
    for (const [mapId, entries] of dataMap) {
      const tr = transforms.get(mapId);
      if (!tr) {
        out.set(mapId, entries);
        continue;
      }
      const mapped = [];
      for (const [nodeId, x1000, y1000] of entries) {
        const gx = tr.fl + (x1000 / 1000) * tr.fw;
        const gy = tr.ft + (y1000 / 1000) * tr.fh;
        const nx = (gx - tr.tl) / tr.tw;
        const ny = (gy - tr.tt) / tr.th;
        if (nx < 0 || nx > 1 || ny < 0 || ny > 1) continue;
        mapped.push([nodeId, Math.round(nx * 1000), Math.round(ny * 1000)]);
      }
      out.set(mapId, mapped);
    }
    return out;
  };
}

/**
 * Deduplicate very close nodes of the SAME nodeId within a grid cell (e.g., 4/1000 = 0.4% of zone)
 * so huge WoWHead dumps stay lightweight and crisp without losing any spawn cluster.
 */
function dedupeZoneNodes(entries, defaultCellSize = 4) {
  const seen = new Set();
  const out = [];
  for (const [nodeId, x, y, customCell] of entries) {
    const cellSize = customCell || defaultCellSize;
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

  // Include both outdoor zones AND capitals (so Stormwind, Orgrimmar, Darnassus, Thunder Bluff, Undercity get canal/pond fishing!)
  const foreverByMapId = new Map();
  for (const z of editions.forever.zones) {
    const id = extractMapId(z);
    if (id) foreverByMapId.set(id, z.id);
  }

  const classicByMapId = new Map();
  for (const z of editions.classic.zones) {
    const id = extractMapId(z);
    if (id) classicByMapId.set(id, z.id);
  }

  // Retail mapId -> placeId (zone OR standalone region!)
  // Exclude Classic Era mapIds (1411-1458) and pre-Midnight TBC Quel'Thalas mapIds (94, 110)
  // so Midnight Eversong Woods (2395) and Silvermoon City (2393) are never polluted by legacy 2007 frames!
  const retailExcludedMapIds = new Set([94, 110]);
  for (let id = 1411; id <= 1458; id++) retailExcludedMapIds.add(id);

  const retailValidPlaces = new Set([
    ...editions.retail.zones.map(z => z.id),
    ...editions.retail.regions.map(r => r.id),
  ]);
  const retailByMapId = new Map();
  for (const m of mapIndexLua.matchAll(/MapIdToPlace\[(\d+)\]="([^"]+)"/g)) {
    const id = Number(m[1]);
    const place = m[2];
    if (retailExcludedMapIds.has(id)) continue;
    if (retailValidPlaces.has(place)) retailByMapId.set(id, place);
  }

  // Explicit overrides for special Retail / Midnight / TWW / Legion / Wrath / Cata / BfA / Argus / Vashj'ir map IDs
  const retailOverrides = {
    170: 'hrothgars-landing',
    201: 'kelpthar-forest',
    202: 'gilneas-city',
    207: 'deepholm',
    750: 'thunder-totem',
    882: 'eredath-macaree',
    1355: 'nazjatar',
    1462: 'mechagon-island',
    1527: 'uldum',
    1530: 'vale-of-eternal-blossoms',
    2200: 'emerald-dream',
    2213: 'hub',
    2216: 'hub',
    2256: 'azj-kahet',
    2371: 'karesh',
    2393: 'silvermoon-city',
    2395: 'eversong-woods',
    2405: 'predacea',
    2413: 'harandar',
    2437: 'zulaman',
    2512: 'the-coiled-isle',
  };
  for (const [id, place] of Object.entries(retailOverrides)) {
    if (retailValidPlaces.has(place)) retailByMapId.set(Number(id), place);
  }

  // Separate TBC/Wrath lookup that preserves pre-Midnight Eversong Woods (94) & Hrothgar's Landing (170)
  const tbcWrathRetailIds = new Set([
    94, 95, 97, 100, 102, 104, 105, 106, 107, 108, 109, 122,
    114, 115, 116, 117, 118, 119, 120, 121, 123, 127, 170,
  ]);
  const tbcWrathLookup = new Map([...classicByMapId]);
  for (const id of tbcWrathRetailIds) {
    if (id === 94 && retailValidPlaces.has('eversong-woods')) {
      tbcWrathLookup.set(94, 'eversong-woods');
    } else if (retailByMapId.has(id)) {
      tbcWrathLookup.set(id, retailByMapId.get(id));
    }
  }

  // Canonical primary mapId when multiple compatible mapIds merge into one Retail zone
  const canonicalRetailMapId = {
    uldum: 249,
    'vale-of-eternal-blossoms': 390,
    'azj-kahet': 2255,
    hub: 2213,
  };

  return { foreverByMapId, classicByMapId, retailByMapId, tbcWrathLookup, tbcWrathRetailIds, canonicalRetailMapId };
}

function expAllowed(meta, maxExp) {
  if (!maxExp || !meta?.exp) return true;
  const idx = EXPANSION_ORDER.indexOf(meta.exp);
  const cap = EXPANSION_ORDER.indexOf(maxExp);
  if (idx === -1 || cap === -1) return true;
  return idx <= cap;
}

// Exact Blizzard UiMapAssignment world-yard reprojection for Redridge Mountains (Lake Everstill did not move in Cataclysm):
// maps Retail mapId 49 Sagefish School (108) & Floating Debris (103) cleanly onto Forever mapId 1433.
const REDRIDGE_RETAIL_49 = { southX: -10227.099609375, eastY: -4047.919921875, northX: -8514.580078125, westY: -1479.1700439453 };
const REDRIDGE_FOREVER_1433 = { southX: -10022.916015625, eastY: -3852.083984375, northX: -8575, westY: -1681.25 };

function extractRedridgeLakeEverstillPools(retailFishMap) {
  const src = retailFishMap.get(49);
  const out = new Map();
  if (!src?.length) return out;
  const pts = [];
  for (const [nodeId, x1000, y1000] of src) {
    if (nodeId !== 103 && nodeId !== 108) continue;
    const worldY = REDRIDGE_RETAIL_49.westY - (x1000 / 1000) * (REDRIDGE_RETAIL_49.westY - REDRIDGE_RETAIL_49.eastY);
    const worldX = REDRIDGE_RETAIL_49.northX - (y1000 / 1000) * (REDRIDGE_RETAIL_49.northX - REDRIDGE_RETAIL_49.southX);
    const nx = (REDRIDGE_FOREVER_1433.westY - worldY) / (REDRIDGE_FOREVER_1433.westY - REDRIDGE_FOREVER_1433.eastY);
    const ny = (REDRIDGE_FOREVER_1433.northX - worldX) / (REDRIDGE_FOREVER_1433.northX - REDRIDGE_FOREVER_1433.southX);
    if (nx < 0.02 || nx > 0.98 || ny < 0.02 || ny > 0.98) continue;
    pts.push([nodeId, Math.round(nx * 1000), Math.round(ny * 1000)]);
  }
  if (pts.length) out.set(1433, pts);
  return out;
}

function mergeSources(sources, mapIdToPlace, catalog, defaultCellSize = 4, opts = {}) {
  const { filterMapIds = null, maxExp = null, canonicalMapIds = null, capitalPlaces = null } = opts;
  const byPlace = new Map();
  const mapIdByPlace = new Map();
  const usedNodeIds = new Set();
  let filteredOut = 0;

  for (const { data, fallbackCat, cellSize = null, mapFilter = null, sourceMaxExp = null } of sources) {
    for (const [mapId, entries] of data) {
      if (filterMapIds && !filterMapIds(mapId)) continue;
      if (mapFilter && !mapFilter(mapId)) continue;
      const placeId = mapIdToPlace.get(mapId);
      if (!placeId) continue;
      const isCapital = Boolean(capitalPlaces?.has(placeId));
      if (!byPlace.has(placeId)) {
        byPlace.set(placeId, []);
        mapIdByPlace.set(placeId, canonicalMapIds?.[placeId] ?? mapId);
      }
      const list = byPlace.get(placeId);
      const effectiveMaxExp = sourceMaxExp || maxExp;
      for (const entry of entries) {
        const nodeId = entry[0];
        if (!catalog.has(nodeId)) {
          catalog.set(nodeId, { name: `Node #${nodeId}`, cat: fallbackCat });
        }
        const meta = catalog.get(nodeId);
        // Capitals only allow fishing waters (ignore outdoor herbs/mines leaked across city gate borders)
        if (isCapital && meta.cat !== 'fish') {
          filteredOut++;
          continue;
        }
        if (!expAllowed(meta, effectiveMaxExp)) {
          filteredOut++;
          continue;
        }
        usedNodeIds.add(nodeId);
        list.push(cellSize ? [nodeId, entry[1], entry[2], cellSize] : entry);
      }
    }
  }

  const zones = {};
  let totalNodes = 0;
  for (const [placeId, entries] of [...byPlace.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const packed = dedupeZoneNodes(entries, defaultCellSize);
    if (packed.length === 0) continue;
    zones[placeId] = {
      mapId: mapIdByPlace.get(placeId),
      nodes: packed,
    };
    totalNodes += packed.length / 3;
  }

  return { zones, totalNodes, zoneCount: Object.keys(zones).length, usedNodeIds, filteredOut };
}

async function main() {
  console.log('Fetching GatherMate2, GatherLite (WoW: Forever), and QuestieDB datasets...');
  const [
    constantsLua,
    mapIndexLua,
    foreverHerbLua,
    foreverMineLua,
    glForeverDbLua,
    glForeverFishLua,
    questieForeverObjLua,
    questieForeverAreaLua,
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
    fetchText(URLS.gatherLiteForeverDb),
    fetchText(URLS.gatherLiteForeverFish),
    fetchText(URLS.questieForeverObjects),
    fetchText(URLS.questieForeverAreaMap),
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
  console.log(`Parsed ${catalog.size} node types (with expansion tags & Forever exclusives)`);

  const foreverHerb = parseDataLua(foreverHerbLua);
  const foreverMine = parseDataLua(foreverMineLua);
  const glForever = parseGatherLiteForeverDb(glForeverDbLua, catalog);
  const glForeverFishWaters = parseGatherLiteForeverFish(glForeverFishLua);
  const questieForeverPools = parseQuestieForeverFishingPools(questieForeverObjLua, questieForeverAreaLua);

  const classicHerb = parseDataLua(classicHerbLua);
  const classicMine = parseDataLua(classicMineLua);
  const classicFish = parseDataLua(classicFishLua);
  const classicTreasure = parseDataLua(classicTreasureLua);

  const retailHerb = parseDataLua(retailHerbLua);
  const retailMine = parseDataLua(retailMineLua);
  const retailFish = parseDataLua(retailFishLua);
  const retailTreasure = parseDataLua(retailTreasureLua);
  const retailGas = parseDataLua(retailGasLua, LEGACY_GAS_MAP_ID_TO_UIMAP);

  const reprojectClassicToForever = buildFrameReprojector(editions.classic, editions.forever);
  const reprojectForeverToClassic = buildFrameReprojector(editions.forever, editions.classic);

  const {
    foreverByMapId,
    classicByMapId,
    retailByMapId,
    tbcWrathLookup,
    tbcWrathRetailIds,
    canonicalRetailMapId,
  } = buildZoneIdLookups(mapIndexLua);

  const redridgeLakeEverstill = extractRedridgeLakeEverstillPools(retailFish);
  const foreverCapitals = new Set(editions.forever.zones.filter(z => z.kind === 'capital').map(z => z.id));
  const classicCapitals = new Set(editions.classic.zones.filter(z => z.kind === 'capital').map(z => z.id));

  // 1. WoW: Forever shard — official Forever herbs, mines, treasures, fishing pools, & Forever fishing waters
  //    Strictly filtered to Classic/Forever era (strips corrupted Northrend/Retail fish from Classic dump)
  const foreverShard = mergeSources([
    { data: foreverHerb, fallbackCat: 'herb' },
    { data: glForever.herb, fallbackCat: 'herb' },
    { data: foreverMine, fallbackCat: 'mine' },
    { data: glForever.mine, fallbackCat: 'mine' },
    { data: glForever.fish, fallbackCat: 'fish' },
    { data: questieForeverPools, fallbackCat: 'fish' },
    { data: redridgeLakeEverstill, fallbackCat: 'fish' },
    { data: reprojectClassicToForever(classicFish), fallbackCat: 'fish', sourceMaxExp: 'classic' },
    { data: glForeverFishWaters, fallbackCat: 'fish', cellSize: 18 },
    { data: glForever.treasure, fallbackCat: 'treasure' },
    { data: reprojectClassicToForever(classicTreasure), fallbackCat: 'treasure', sourceMaxExp: 'classic' },
  ], foreverByMapId, catalog, 4, { maxExp: 'classic', capitalPlaces: foreverCapitals });

  // 2. Classic Era shard — pre-Cataclysm EK/Kalimdor + cleaned/enriched fishing pools & waters (no Forever-only zones!)
  const classicShard = mergeSources([
    { data: classicHerb, fallbackCat: 'herb' },
    { data: classicMine, fallbackCat: 'mine' },
    { data: reprojectForeverToClassic(glForever.fish), fallbackCat: 'fish' },
    { data: reprojectForeverToClassic(questieForeverPools), fallbackCat: 'fish' },
    { data: reprojectForeverToClassic(redridgeLakeEverstill), fallbackCat: 'fish' },
    { data: classicFish, fallbackCat: 'fish', sourceMaxExp: 'classic' },
    { data: reprojectForeverToClassic(glForeverFishWaters), fallbackCat: 'fish', cellSize: 18 },
    { data: classicTreasure, fallbackCat: 'treasure' },
  ], classicByMapId, catalog, 4, { maxExp: 'classic', capitalPlaces: classicCapitals });

  // 3. TBC & Wrath Era shard:
  //    Cleaned Pre-Cataclysm EK/Kalimdor + Outland (100-109), Eversong/Azuremyst/Bloodmyst/Quel'Danas (94,97,106,122),
  //    Northrend (114-121, 123, 127, 170), AND remapped Gas Clouds!
  const tbcWrathShard = mergeSources([
    { data: classicHerb, fallbackCat: 'herb', mapFilter: id => classicByMapId.has(id), sourceMaxExp: 'classic' },
    { data: classicMine, fallbackCat: 'mine', mapFilter: id => classicByMapId.has(id), sourceMaxExp: 'classic' },
    { data: reprojectForeverToClassic(glForever.fish), fallbackCat: 'fish', mapFilter: id => classicByMapId.has(id), sourceMaxExp: 'classic' },
    { data: reprojectForeverToClassic(questieForeverPools), fallbackCat: 'fish', mapFilter: id => classicByMapId.has(id), sourceMaxExp: 'classic' },
    { data: reprojectForeverToClassic(redridgeLakeEverstill), fallbackCat: 'fish', mapFilter: id => classicByMapId.has(id), sourceMaxExp: 'classic' },
    { data: classicFish, fallbackCat: 'fish', mapFilter: id => classicByMapId.has(id), sourceMaxExp: 'classic' },
    { data: reprojectForeverToClassic(glForeverFishWaters), fallbackCat: 'fish', cellSize: 18, mapFilter: id => classicByMapId.has(id), sourceMaxExp: 'classic' },
    { data: classicTreasure, fallbackCat: 'treasure', mapFilter: id => classicByMapId.has(id), sourceMaxExp: 'classic' },
    { data: retailHerb, fallbackCat: 'herb', mapFilter: id => tbcWrathRetailIds.has(id) },
    { data: retailMine, fallbackCat: 'mine', mapFilter: id => tbcWrathRetailIds.has(id) },
    { data: retailFish, fallbackCat: 'fish', mapFilter: id => tbcWrathRetailIds.has(id) },
    { data: retailTreasure, fallbackCat: 'treasure', mapFilter: id => tbcWrathRetailIds.has(id) },
    { data: retailGas, fallbackCat: 'gas', mapFilter: id => tbcWrathRetailIds.has(id) },
  ], tbcWrathLookup, catalog, 5, {
    filterMapIds: mapId => classicByMapId.has(mapId) || tbcWrathRetailIds.has(mapId),
    maxExp: 'wrath',
    capitalPlaces: classicCapitals,
  });

  // 4. Retail (Cataclysm -> Midnight) shard — includes Gas Clouds & restored Midnight/TWW/Legion/Wrath zones
  const retailShard = mergeSources([
    { data: retailHerb, fallbackCat: 'herb' },
    { data: retailMine, fallbackCat: 'mine' },
    { data: retailFish, fallbackCat: 'fish' },
    { data: retailTreasure, fallbackCat: 'treasure' },
    { data: retailGas, fallbackCat: 'gas' },
  ], retailByMapId, catalog, 10, { canonicalMapIds: canonicalRetailMapId });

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
    attribution: 'Community gathering coordinates derived from GatherMate2_Data, GatherLite (WoW: Forever), and QuestieDB.',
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
  console.log(`  forever:   ${foreverShard.zoneCount} zones, ${foreverShard.totalNodes} nodes (filtered ${foreverShard.filteredOut} off-era)`);
  console.log(`  classic:   ${classicShard.zoneCount} zones, ${classicShard.totalNodes} nodes (filtered ${classicShard.filteredOut} off-era)`);
  console.log(`  tbc-wrath: ${tbcWrathShard.zoneCount} zones, ${tbcWrathShard.totalNodes} nodes (filtered ${tbcWrathShard.filteredOut} off-era)`);
  console.log(`  retail:    ${retailShard.zoneCount} zones, ${retailShard.totalNodes} nodes`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
