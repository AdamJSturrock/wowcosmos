#!/usr/bin/env node
// Builds compact, edition-isolated World Discovery POI & Farmable Item Drop shards in src/gathering/:
//   - pois-forever.json   (WoW: Forever — Classic baseline + Forever delta-base, traces, fixes & exclusive zones)
//   - pois-classic.json   (Classic Era — pre-Cataclysm EK/Kalimdor & capitals)
//   - pois-tbc-wrath.json (TBC & Wrath of the Lich King — pre-Cata EK/Kalimdor + Outland + Northrend)
//   - pois-retail.json    (Cataclysm & Mists of Pandaria+ — Cata EK/Kalimdor + Outland + Northrend + Pandaria)
//
// Data source: Questie/QuestieDB open-source Lua tables (GPL-3.0).
// Optional env: QUESTIE_CACHE_DIR=/path/to/cache to reuse downloaded raw Lua files across runs.

import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { editions } from '../src/editions.js';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DAliases, showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { bossIdToSlug, SHOWCASE_CANONICAL_OVERRIDES } from '../src/model-slugs.js';

const OUT_DIR = new URL('../src/gathering/', import.meta.url);
const DOSSIER_URL = new URL('../src/models-dossier.json', import.meta.url);
const RAW_BASE = 'https://raw.githubusercontent.com/Questie/QuestieDB/master';
const CACHE_DIR = process.env.QUESTIE_CACHE_DIR || null;

// ============================================================================
// 3D Model Dossier Cross-Reference (1,266 canonical models -> m3d slug)
// ============================================================================

const VALID_3D_SHOWCASE_CATS = new Set(['hero', 'world-boss', 'creature']);
const BLOCKED_3D_NAMES = new Set(['beauty', 'cookie', 'mother']);
const PREFERRED_3D_SLUGS = new Set([
  'thrall', 'sylvanas-banshee-queen', 'jaina-proudmoore', 'arthas-lich-king',
  'illidan-tbc', 'anduin-boy-king', 'magni-king', 'medivh', 'kaelthas-sunstrider',
  'deathwing-cataclysm', 'queen-azshara', 'alexstrasza', 'kalecgos',
  'nozdormu-visage', 'ysera-visage', 'uther-paladin', 'khadgar',
  'bolvar-lich-king', 'lord-kazzak', 'azuregos', 'doomwalker', 'fel-reaver',
  'oondasta', 'nalak', 'sha-of-anger', 'ysondre', 'ragnaros-firelands',
]);
const HONORIFIC_PREFIX_RE = /^(?:highlord|high overlord|high exarch|high chieftain|high king|high priestess|high priest|arch druid|archdruid|archmage|king|queen regent|queen|prince|princess|lady|lord|warchief|prophet|supreme lord|doom lord|overlord|chieftain|trade prince|emperor|baroness|baron|commander|general|marshal|grand master|master|warlord)\s+/;

function normalizeModelLookupName(raw) {
  return String(raw || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['\u2018\u2019"`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function buildModel3DMatcher(dossier) {
  const exactMap = new Map(); // normalized name -> { slug, priority, isHero }

  const add = (rawName, slug, priority = 1, isHero = false) => {
    if (!rawName || !slug || !dossier[slug]) return;
    const k = normalizeModelLookupName(rawName);
    if (!k || k.length < 3 || BLOCKED_3D_NAMES.has(k)) return;
    const prev = exactMap.get(k);
    if (!prev || priority > prev.priority) {
      exactMap.set(k, { slug, priority, isHero });
    }
  };

  // 1. Raid/dungeon bosses from boss3DManifest (priority 1)
  for (const [bossId, entry] of Object.entries(boss3DManifest)) {
    const slug = bossIdToSlug.get(bossId);
    if (!slug || !dossier[slug]) continue;
    const prio = PREFERRED_3D_SLUGS.has(slug) ? 2 : 1;
    add(entry.name, slug, prio, false);
    if (entry.name && entry.name.includes('"')) {
      add(entry.name.replace(/"/g, ''), slug, prio, false);
    }
  }

  // 2. Showcase heroes & world-bosses (priority 2-3, overriding dungeon variants)
  for (const [rawSlug, entry] of Object.entries(showcase3DManifest)) {
    if (!VALID_3D_SHOWCASE_CATS.has(entry.category)) continue;
    const canon = SHOWCASE_CANONICAL_OVERRIDES[rawSlug] || rawSlug;
    if (!dossier[canon]) continue;
    const prio = PREFERRED_3D_SLUGS.has(canon) ? 3 : 2;
    add(entry.name, canon, prio, true);
    if (dossier[canon].wiki) {
      add(dossier[canon].wiki.replace(/_/g, ' '), canon, prio, true);
    }
    const stripped = String(entry.name || '')
      .replace(/\s*\([^)]*\)\s*/g, ' ')
      .replace(/,.*$/, '')
      .trim();
    if (stripped && stripped.length >= 4) {
      add(stripped, canon, prio, true);
    }
  }

  // 3. Showcase aliases for heroes & world-bosses
  for (const [alias, target] of Object.entries(showcase3DAliases || {})) {
    const entry = showcase3DManifest[target];
    if (!entry || !VALID_3D_SHOWCASE_CATS.has(entry.category)) continue;
    const canon = SHOWCASE_CANONICAL_OVERRIDES[target] || target;
    if (!dossier[canon]) continue;
    add(alias.replace(/-/g, ' '), canon, 2, true);
  }

  // 4. Explicit in-game NPC name aliases that differ from dossier display names
  const EXPLICIT_ALIASES = [
    ['high overlord saurfang', 'varok-saurfang'],
    ['overlord saurfang', 'varok-saurfang'],
    ['lord kazzak', 'lord-kazzak'],
    ['doom lord kazzak', 'lord-kazzak'],
    ['highlord bolvar fordragon', 'bolvar-lich-king'],
    ['bolvar fordragon', 'bolvar-lich-king'],
    ['high priestess tyrande whisperwind', 'tyrande'],
    ['moira bronzebeard', 'moira-thaurissan'],
    ['princess moira bronzebeard', 'moira-thaurissan'],
    ['garrosh', 'garrosh-hellscream'],
    ['warchief thrall', 'thrall'],
    ['archmage khadgar', 'khadgar'],
    ['khadgar', 'khadgar'],
    ['king varian wrynn', 'varian'],
    ['prince anduin wrynn', 'anduin-boy-king'],
    ['lady jaina proudmoore', 'jaina-proudmoore'],
    ['lady sylvanas windrunner', 'sylvanas-banshee-queen'],
    ['king magni bronzebeard', 'magni-king'],
    ['highlord tirion fordring', 'tirion-fordring'],
    ['tirion fordring', 'tirion-fordring'],
    ['highlord darion mograine', 'darion-mograine'],
    ['the lich king', 'arthas-lich-king'],
    ['lich king', 'arthas-lich-king'],
  ];
  for (const [alias, slug] of EXPLICIT_ALIASES) {
    add(alias, slug, 4, true);
  }

  return function matchModel3D(npcName) {
    const k = normalizeModelLookupName(npcName);
    if (!k || k.length < 3 || BLOCKED_3D_NAMES.has(k)) return null;
    const exact = exactMap.get(k);
    if (exact) return exact.slug;

    // Try stripping a single WoW honorific prefix (only for multi-word names or showcase heroes)
    const stripped = k.replace(HONORIFIC_PREFIX_RE, '');
    if (stripped !== k && stripped.length >= 4 && !BLOCKED_3D_NAMES.has(stripped)) {
      const m = exactMap.get(stripped);
      if (m && (stripped.includes(' ') || m.isHero)) return m.slug;
    }
    return null;
  };
}

// MaNGOS / QuestieDB npcFlags bitmasks differ between Classic/Forever and TBC+!
const NPC_FLAGS = {
  classic: {
    GOSSIP: 1,
    QUEST_GIVER: 2,
    VENDOR: 4,
    FLIGHT_MASTER: 8,
    TRAINER: 16,
    SPIRIT_HEALER: 32,
    SPIRIT_GUIDE: 64,
    INNKEEPER: 128,
    BANKER: 256,
    PETITIONER: 512,
    TABARD_DESIGNER: 1024,
    BATTLEMASTER: 2048,
    AUCTIONEER: 4096,
    STABLEMASTER: 8192,
    REPAIR: 16384,
    BARBER: 33554432,
    TRANSMOGRIFIER: 536870912,
  },
  tbcPlus: {
    GOSSIP: 1,
    QUEST_GIVER: 2,
    TRAINER: 16,
    VENDOR: 128,
    REPAIR: 4096,
    FLIGHT_MASTER: 8192,
    SPIRIT_HEALER: 16384,
    SPIRIT_GUIDE: 32768,
    INNKEEPER: 65536,
    BANKER: 131072,
    PETITIONER: 262144,
    TABARD_DESIGNER: 524288,
    BATTLEMASTER: 1048576,
    AUCTIONEER: 2097152,
    STABLEMASTER: 4194304,
    BARBER: 33554432,
    ARCANE_REFORGER: 134217728,
    TRANSMOGRIFIER: 268435456,
  },
};

const NPC_RANKS = {
  NORMAL: 0,
  ELITE: 1,
  RARE_ELITE: 2,
  BOSS: 3,
  RARE: 4,
};

const NPC_KEYS = {
  name: 1,
  minLevelHealth: 2,
  maxLevelHealth: 3,
  minLevel: 4,
  maxLevel: 5,
  rank: 6,
  spawns: 7,
  waypoints: 8,
  zoneID: 9,
  questStarts: 10,
  questEnds: 11,
  factionID: 12,
  friendlyToFaction: 13,
  subName: 14,
  npcFlags: 15,
};

const QUEST_KEYS = {
  name: 1,
  startedBy: 2,
  finishedBy: 3,
  requiredLevel: 4,
  questLevel: 5,
  requiredRaces: 6,
  requiredClasses: 7,
  objectivesText: 8,
  triggerEnd: 9,
  objectives: 10,
  sourceItemId: 11,
  preQuestGroup: 12,
  preQuestSingle: 13,
  childQuests: 14,
  inGroupWith: 15,
  exclusiveTo: 16,
  zoneOrSort: 17,
};

const OBJECT_KEYS = {
  name: 1,
  questStarts: 2,
  questEnds: 3,
  spawns: 4,
  zoneID: 5,
  factionID: 6,
  waypoints: 7,
};

// Classic TBC/Wotlk client uiMapIDs (1941-1957) -> [WoWCosmos placeId, standard Retail uiMapID]
const TBC_UIMAP_TO_PLACE = {
  1941: ['eversong-woods', 94],
  1942: ['ghostlands', 95],
  1943: ['azuremyst-isle', 97],
  1944: ['hellfire-peninsula', 100],
  1946: ['zangarmarsh', 102],
  1947: ['the-exodar', 103],
  1948: ['shadowmoon-valley', 104],
  1949: ['blades-edge-mountains', 105],
  1950: ['bloodmyst-isle', 106],
  1951: ['nagrand', 107],
  1952: ['terokkar-forest', 108],
  1953: ['netherstorm', 109],
  1954: ['silvermoon-city', 110],
  1955: ['shattrath-city', 111],
  1957: ['isle-of-queldanas', 122],
};

const NORTHREND_UIMAP_TO_PLACE = {
  114: ['borean-tundra', 114],
  115: ['dragonblight', 115],
  116: ['grizzly-hills', 116],
  117: ['howling-fjord', 117],
  118: ['icecrown', 118],
  119: ['sholazar-basin', 119],
  120: ['the-storm-peaks', 120],
  121: ['zuldrak', 121],
  123: ['wintergrasp', 123],
  125: ['dalaran-northrend', 125],
  127: ['crystalsong-forest', 127],
  170: ['hrothgars-landing', 170],
};

// ============================================================================
// Network / Cache Helper
// ============================================================================

async function fetchQuestieFile(relPath) {
  if (CACHE_DIR) {
    const localPath = join(CACHE_DIR, relPath);
    try {
      await stat(localPath);
      return await readFile(localPath, 'utf8');
    } catch {
      // Fall through to fetch and populate cache
    }
  }
  const url = `${RAW_BASE}/${relPath}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'WoWCosmos-PoiExtractor/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const text = await res.text();
  if (CACHE_DIR) {
    const localPath = join(CACHE_DIR, relPath);
    await mkdir(join(localPath, '..'), { recursive: true });
    await writeFile(localPath, text);
  }
  return text;
}

// ============================================================================
// Fast Recursive-Descent Lua Table Literal Parser
// ============================================================================

function createLuaParser(src, startIdx = 0, env = null) {
  let i = startIdx;
  const len = src.length;

  function skipWs() {
    while (i < len) {
      const c = src.charCodeAt(i);
      if (c === 32 || c === 9 || c === 10 || c === 13) {
        i++;
      } else if (c === 45 && src.charCodeAt(i + 1) === 45) {
        // Lua comment: --[[ ... ]] or -- ... \n
        i += 2;
        if (src.charCodeAt(i) === 91 && src.charCodeAt(i + 1) === 91) {
          i += 2;
          const end = src.indexOf(']]', i);
          i = end === -1 ? len : end + 2;
        } else {
          while (i < len && src.charCodeAt(i) !== 10) i++;
        }
      } else {
        break;
      }
    }
  }

  function parseString() {
    const quote = src.charCodeAt(i++);
    let out = '';
    let start = i;
    while (i < len) {
      const c = src.charCodeAt(i);
      if (c === quote) {
        out += src.slice(start, i);
        i++;
        return out;
      }
      if (c === 92) { // backslash
        out += src.slice(start, i);
        i++;
        if (i >= len) break;
        const esc = src.charCodeAt(i++);
        if (esc === 110) out += '\n';
        else if (esc === 114) out += '\r';
        else if (esc === 116) out += '\t';
        else if (esc === 92) out += '\\';
        else if (esc === 39) out += "'";
        else if (esc === 34) out += '"';
        else out += String.fromCharCode(esc);
        start = i;
      } else {
        i++;
      }
    }
    return out + src.slice(start, i);
  }

  function parseLongString() {
    // [[ ... ]] or [=[ ... ]=]
    i++; // skip first '['
    let eqs = 0;
    while (i < len && src.charCodeAt(i) === 61) { eqs++; i++; }
    if (src.charCodeAt(i) === 91) i++;
    const closer = ']' + '='.repeat(eqs) + ']';
    const end = src.indexOf(closer, i);
    if (end === -1) {
      const s = src.slice(i);
      i = len;
      return s;
    }
    const s = src.slice(i, end);
    i = end + closer.length;
    return s;
  }

  function parseNumber() {
    const start = i;
    if (src.charCodeAt(i) === 45) i++;
    if (src.charCodeAt(i) === 48 && (src.charCodeAt(i + 1) === 120 || src.charCodeAt(i + 1) === 88)) {
      i += 2;
      while (i < len && /[0-9a-fA-F]/.test(src[i])) i++;
      return parseInt(src.slice(start, i), 16);
    }
    while (i < len) {
      const c = src.charCodeAt(i);
      if ((c >= 48 && c <= 57) || c === 46) i++;
      else if ((c === 101 || c === 69) && i > start) {
        i++;
        if (src.charCodeAt(i) === 43 || src.charCodeAt(i) === 45) i++;
      } else break;
    }
    return Number(src.slice(start, i));
  }

  function parseIdentOrCall() {
    const start = i;
    while (i < len) {
      const c = src.charCodeAt(i);
      if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || (c >= 48 && c <= 57) || c === 95 || c === 46) {
        i++;
      } else break;
    }
    const ident = src.slice(start, i);
    if (ident === 'nil') return null;
    if (ident === 'true') return true;
    if (ident === 'false') return false;

    skipWs();
    if (src.charCodeAt(i) === 40) {
      // Function call, e.g., bit.bor(a, b) or L("...")
      i++;
      const args = [];
      skipWs();
      while (i < len && src.charCodeAt(i) !== 41) {
        args.push(parseExpr());
        skipWs();
        if (src.charCodeAt(i) === 44) { i++; skipWs(); }
        else break;
      }
      if (src.charCodeAt(i) === 41) i++;
      if (ident === 'bit.bor') return args.reduce((acc, v) => (acc | (Number(v) || 0)), 0);
      if (ident === 'bit.band') return args.reduce((acc, v) => (acc & (Number(v) || 0)), args[0] || 0);
      return args[0] ?? null;
    }

    if (env && ident in env) return env[ident];
    if (env && ident.includes('.')) {
      const [ns, prop] = ident.split('.');
      if (env[ns] && prop in env[ns]) return env[ns][prop];
    }
    return ident;
  }

  function parseAtom() {
    skipWs();
    if (i >= len) return null;
    const c = src.charCodeAt(i);
    if (c === 123) return parseTable();
    if (c === 34 || c === 39) return parseString();
    if (c === 91 && (src.charCodeAt(i + 1) === 91 || src.charCodeAt(i + 1) === 61)) return parseLongString();
    if ((c >= 48 && c <= 57) || (c === 45 && src.charCodeAt(i + 1) >= 48 && src.charCodeAt(i + 1) <= 57)) {
      return parseNumber();
    }
    if (c === 45) {
      // Unary minus before expression
      i++;
      const v = parseAtom();
      return typeof v === 'number' ? -v : 0;
    }
    if (c === 40) {
      i++;
      const v = parseExpr();
      skipWs();
      if (src.charCodeAt(i) === 41) i++;
      return v;
    }
    return parseIdentOrCall();
  }

  function parseExpr() {
    let left = parseAtom();
    while (true) {
      skipWs();
      const c = src.charCodeAt(i);
      if (c === 43 || (c === 45 && src.charCodeAt(i + 1) !== 45)) { // + or - (not --)
        const op = c;
        i++;
        const right = parseAtom();
        const a = typeof left === 'number' ? left : 0;
        const b = typeof right === 'number' ? right : 0;
        left = op === 43 ? a + b : a - b;
      } else if (c === 46 && src.charCodeAt(i + 1) === 46) { // .. string concat
        i += 2;
        const right = parseAtom();
        left = String(left ?? '') + String(right ?? '');
      } else {
        break;
      }
    }
    return left;
  }

  function parseTable() {
    i++; // skip '{'
    const arr = [];
    let obj = null;
    let isKeyed = false;

    while (i < len) {
      skipWs();
      if (i >= len) break;
      const c = src.charCodeAt(i);
      if (c === 125) { i++; break; } // '}'
      if (c === 44 || c === 59) { i++; continue; } // ',' or ';'

      if (c === 91 && src.charCodeAt(i + 1) !== 91 && src.charCodeAt(i + 1) !== 61) {
        // Keyed entry: [key] = value
        i++; // skip '['
        const key = parseExpr();
        skipWs();
        if (src.charCodeAt(i) === 93) i++; // ']'
        skipWs();
        if (src.charCodeAt(i) === 61) i++; // '='
        const val = parseExpr();
        if (!isKeyed) {
          isKeyed = true;
          obj = {};
          for (let k = 0; k < arr.length; k++) obj[k + 1] = arr[k];
        }
        if (key != null) obj[key] = val;
      } else {
        // Check for bare identifier = value
        const save = i;
        let isBareKey = false;
        if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95) {
          while (i < len) {
            const cc = src.charCodeAt(i);
            if ((cc >= 65 && cc <= 90) || (cc >= 97 && cc <= 122) || (cc >= 48 && cc <= 57) || cc === 95) i++;
            else break;
          }
          const keyName = src.slice(save, i);
          skipWs();
          if (src.charCodeAt(i) === 61 && src.charCodeAt(i + 1) !== 61) {
            isBareKey = true;
            i++; // '='
            const val = parseExpr();
            if (!isKeyed) {
              isKeyed = true;
              obj = {};
              for (let k = 0; k < arr.length; k++) obj[k + 1] = arr[k];
            }
            obj[keyName] = val;
          } else {
            i = save;
          }
        }
        if (!isBareKey) {
          const val = parseExpr();
          if (isKeyed) {
            // Rare mixed table; append next numeric index
            let idx = 1;
            while (idx in obj) idx++;
            obj[idx] = val;
          } else {
            arr.push(val);
          }
        }
      }
    }

    return isKeyed ? obj : arr;
  }

  return { parseExpr, parseTable, skipWs, getPos: () => i };
}

/**
 * Parses a QuestieDB data file (`[[return { [id] = {...}, ... }]]`) into Map<number, Array>.
 */
function parseQuestieDbLua(luaText) {
  const marker = luaText.indexOf('[[return {');
  const start = marker !== -1 ? marker + 9 : luaText.indexOf('return {') + 7;
  if (start < 7) throw new Error('Could not locate return table in QuestieDB Lua file');
  const parser = createLuaParser(luaText, start);
  const raw = parser.parseTable();
  const map = new Map();
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [k, v] of Object.entries(raw)) {
      const id = Number(k);
      if (Number.isFinite(id) && Array.isArray(v)) map.set(id, v);
    }
  }
  return map;
}

/**
 * Parses a QuestieDB areaIdToUiMapId Lua file into Map<number, number>.
 */
function parseAreaMapLua(luaText) {
  const map = new Map();
  for (const m of luaText.matchAll(/^\s*\[(\d+)\]\s*=\s*(\d+)/gm)) {
    map.set(Number(m[1]), Number(m[2]));
  }
  return map;
}

/**
 * Parses QuestieDB src/corrections/enum/zones.lua into { SYMBOL: areaId }.
 */
function parseZonesEnumLua(luaText) {
  const zones = {};
  for (const m of luaText.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(\d+)\s*,/gm)) {
    zones[m[1]] = Number(m[2]);
  }
  return zones;
}

/**
 * Builds key lookup objects supporting base keys + `_add` / `_remove` suffix tokens.
 */
function makePatchKeyTable(baseKeys) {
  const out = {};
  for (const [name, idx] of Object.entries(baseKeys)) {
    out[name] = idx;
    out[`${name}_add`] = `${idx}_add`;
    out[`${name}_remove`] = `${idx}_remove`;
  }
  return out;
}

/**
 * Parses a Forever correction/trace Lua file and merges patches into target DB Map<id, Array>.
 * Supports both new entities and field-level updates, including `*_add` and `*_remove`.
 */
function applyPatchLua(luaText, targetMap, baseKeys, env, mode = 'replace') {
  // Locate the main `return {` inside the `:Load()` function
  const loadIdx = luaText.indexOf(':Load()');
  const searchFrom = loadIdx !== -1 ? loadIdx : 0;
  const retIdx = luaText.indexOf('return {', searchFrom);
  if (retIdx === -1) return 0;

  const parser = createLuaParser(luaText, retIdx + 7, env);
  const patches = parser.parseTable();
  if (!patches || typeof patches !== 'object') return 0;

  const fieldCount = Math.max(...Object.values(baseKeys));
  let applied = 0;

  for (const [idStr, patch] of Object.entries(patches)) {
    const id = Number(idStr);
    if (!Number.isFinite(id) || !patch || typeof patch !== 'object') continue;

    let row = targetMap.get(id);
    if (!row) {
      row = new Array(fieldCount).fill(null);
      targetMap.set(id, row);
    }
    applied++;

    for (const [k, v] of Object.entries(patch)) {
      if (k.endsWith('_add')) {
        const idx = Number(k.slice(0, -4)) - 1;
        if (!Number.isFinite(idx) || idx < 0) continue;
        if (Array.isArray(v)) {
          if (baseKeys === QUEST_KEYS && (idx === 1 || idx === 2)) {
            if (!Array.isArray(row[idx])) row[idx] = [];
            for (let slot = 0; slot < v.length; slot++) {
              if (!Array.isArray(v[slot])) continue;
              if (!Array.isArray(row[idx][slot])) row[idx][slot] = [];
              const existing = new Set(row[idx][slot]);
              for (const item of v[slot]) {
                if (item != null && !existing.has(item)) {
                  row[idx][slot].push(item);
                  existing.add(item);
                }
              }
            }
          } else {
            if (!Array.isArray(row[idx])) row[idx] = [];
            const existing = new Set(row[idx]);
            for (const item of v) {
              if (item != null && !existing.has(item)) {
                row[idx].push(item);
                existing.add(item);
              }
            }
          }
        }
      } else if (k.endsWith('_remove')) {
        const idx = Number(k.slice(0, -7)) - 1;
        if (!Number.isFinite(idx) || idx < 0) continue;
        if (Array.isArray(v) && Array.isArray(row[idx])) {
          if (baseKeys === QUEST_KEYS && (idx === 1 || idx === 2)) {
            for (let slot = 0; slot < v.length; slot++) {
              if (!Array.isArray(v[slot]) || !Array.isArray(row[idx][slot])) continue;
              const toRemove = new Set(v[slot]);
              row[idx][slot] = row[idx][slot].filter(x => !toRemove.has(x));
            }
          } else {
            const toRemove = new Set(v);
            row[idx] = row[idx].filter(x => !toRemove.has(x));
          }
        }
      } else {
        const idx = Number(k) - 1;
        if (!Number.isFinite(idx) || idx < 0) continue;
        // For trace patches on spawns (npc idx 6, object idx 3), merge new areas cleanly
        if (mode === 'merge-spawns' && ((baseKeys === NPC_KEYS && idx === 6) || (baseKeys === OBJECT_KEYS && idx === 3))) {
          if (v && typeof v === 'object' && !Array.isArray(v)) {
            if (!row[idx] || typeof row[idx] !== 'object' || Array.isArray(row[idx])) {
              row[idx] = { ...v };
            } else {
              for (const [areaKey, coords] of Object.entries(v)) {
                if (Array.isArray(coords) && coords.length > 0) {
                  row[idx][areaKey] = coords;
                }
              }
            }
          }
        } else if (v !== undefined) {
          row[idx] = v;
        }
      }
    }
  }
  return applied;
}

// ============================================================================
// WoWCosmos Zone & uiMapID Lookups (including capitals & Forever exclusives!)
// ============================================================================

function extractZoneMapId(z) {
  const art = z.art || '';
  const img = z.image || '';
  const m = art.match(/\/zones\/(\d+)\//) || art.match(/-(\d+)$/) || img.match(/\/(\d+)(?:-explored)?\.(?:webp|jpg)$/);
  return m ? Number(m[1]) : null;
}

function buildPlaceLookups(mapIndexLua) {
  // 1. WoW: Forever (44 outdoor zones + 6 capitals, including Mount Hyjal, Riverglades, Zephras Isle, Shen'dralas)
  const foreverByUiMap = new Map();
  for (const z of editions.forever.zones) {
    const id = extractZoneMapId(z);
    if (id) foreverByUiMap.set(id, [z.id, id]);
  }

  // 2. Classic Era (40 outdoor zones + 6 capitals)
  const classicByUiMap = new Map();
  for (const z of editions.classic.zones) {
    const id = extractZoneMapId(z);
    if (id) classicByUiMap.set(id, [z.id, id]);
  }

  // 3. TBC & Wrath (Pre-Cata EK/Kalimdor + Classic-TBC Outland/Starter 1941-1957 + Northrend 114-127, 170)
  const tbcWrathByUiMap = new Map([...classicByUiMap]);
  for (const [uiId, pair] of Object.entries(TBC_UIMAP_TO_PLACE)) {
    tbcWrathByUiMap.set(Number(uiId), pair);
  }
  for (const [uiId, pair] of Object.entries(NORTHREND_UIMAP_TO_PLACE)) {
    tbcWrathByUiMap.set(Number(uiId), pair);
  }

  // 4. Retail (Cataclysm -> Pandaria+ from MapIndex.lua + editions.retail)
  const retailValidPlaces = new Set([
    ...editions.retail.zones.map(z => z.id),
    ...editions.retail.regions.map(r => r.id),
    'ghostlands', // Active in Cata/MoP/WoD/Legion/BfA/SL/DF/TWW eras!
  ]);
  const retailByUiMap = new Map();
  for (const m of mapIndexLua.matchAll(/MapIdToPlace\[(\d+)\]="([^"]+)"/g)) {
    const id = Number(m[1]);
    const place = m[2];
    if (retailValidPlaces.has(place)) retailByUiMap.set(id, [place, id]);
  }
  const retailOverrides = {
    95: ['ghostlands', 95],
    125: ['dalaran-northrend', 125],
    170: ['hrothgars-landing', 170],
    179: ['ruins-of-gilneas', 217],
    201: ['kelpthar-forest', 201],
    202: ['gilneas-city', 202],
    207: ['deepholm', 207],
    218: ['gilneas-city', 218],
    338: ['molten-front', 338],
    378: ['the-wandering-isle', 378],
    391: ['shrine-of-two-moons', 391],
    392: ['shrine-of-two-moons', 391],
    407: ['darkmoon-island', 407],
    516: ['isle-of-thunder', 504],
    998: ['undercity', 90],
  };
  for (const [uiId, pair] of Object.entries(retailOverrides)) {
    if (retailValidPlaces.has(pair[0])) retailByUiMap.set(Number(uiId), pair);
  }

  return { foreverByUiMap, classicByUiMap, tbcWrathByUiMap, retailByUiMap };
}

// ============================================================================
// Entity Classification & Coordinate Filtering
// ============================================================================

const JUNK_NAME_RE = /^(?:\[DND\]|\[PH\]|\[DEPRECATED\]|<UNUSED>|Unknown$|TEST\b|REUSE\b|Trigger\b|Invisible\b|Doodad\b|World Trigger|Quest Credit)/i;
const JUNK_QUEST_RE = /(?:\[DEPRECATED\]|\[PH\]|<UNUSED>|<NYI>|REUSE|TEST QUEST|DEBUG)/i;

const FLIGHTMASTER_SUB_RE = /\b(?:Flight Master|Gryphon Master|Wind Rider Master|Hippogryph Master|Bat Handler|Dragonhawk Master|Kite Master|Wargryphon Master)\b/i;

const CLASS_TRAINER_PATTERNS = [
  ['death-knight', /\bDeath Knight Trainer\b/i],
  ['druid', /\bDruid Trainer\b/i],
  ['hunter', /\bHunter Trainer\b/i],
  ['mage', /\b(?:Mage Trainer|Master Mage|Portal Trainer)\b/i],
  ['monk', /\bMonk Trainer\b/i],
  ['paladin', /\b(?:Paladin Trainer|Master Paladin)\b/i],
  ['priest', /\b(?:Priest Trainer|High Priest)\b/i],
  ['rogue', /\b(?:Rogue Trainer|Grand Master Rogue)\b/i],
  ['shaman', /\bShaman Trainer\b/i],
  ['warlock', /\bWarlock Trainer\b/i],
  ['warrior', /\bWarrior Trainer\b/i],
];

// Explicit "... Trainer" matches work even without npcFlags (e.g. Forever base data),
// while rank-titled subNames ("Journeyman Alchemist", "Herbalist") require the TRAINER flag.
const PROF_TRAINER_EXPLICIT = [
  ['alchemy', /\b(?:Alchemy Trainer|Master Alchemist|(?:Apprentice|Journeyman|Expert|Artisan) Alchemist)\b/i],
  ['blacksmithing', /\b(?:Blacksmithing Trainer|Blacksmith Trainer|Master Blacksmith|(?:Apprentice|Journeyman|Expert|Artisan) Blacksmith|Master (?:Armorsmith|Weaponsmith|Axesmith|Hammersmith|Swordsmith))\b/i],
  ['cooking', /\b(?:Cooking Trainer|Master of the (?:Grill|Wok|Pot|Steamer|Oven|Brew)|Master of Noodles)\b/i],
  ['enchanting', /\b(?:Enchanting Trainer|Master Enchanter|(?:Apprentice|Journeyman|Expert|Artisan) Enchanter)\b/i],
  ['engineering', /\b(?:Engineering Trainer|Gnomish Engineering Trainer|Goblin Engineering Trainer|Master (?:Gnome |Goblin )?Engineer|(?:Apprentice|Journeyman|Expert|Artisan) Engineer)\b/i],
  ['first-aid', /\b(?:First Aid Trainer|Bandage Trainer)\b/i],
  ['fishing', /\b(?:Fishing Trainer|Master of Fishing)\b/i],
  ['herbalism', /\b(?:Herbalism Trainer|(?:Apprentice|Journeyman|Expert|Artisan|Superior) Herbalist)\b/i],
  ['leatherworking', /\b(?:Leatherworking Trainer|Tribal Leatherworking Trainer|Master (?:Dragonscale |Elemental |Tribal )?Leatherworker|(?:Apprentice|Journeyman|Expert|Artisan) Leatherworker)\b/i],
  ['mining', /\bMining Trainer\b/i],
  ['skinning', /\bSkinning Trainer\b/i],
  ['tailoring', /\b(?:Tailoring Trainer|Master (?:Shadoweave )?Tailor|(?:Apprentice|Journeyman|Expert|Artisan) Tailor)\b/i],
  ['jewelcrafting', /\b(?:Jewelcrafting Trainer|(?:Grand )?Master Jewelcrafter)\b/i],
  ['inscription', /\b(?:Inscription Trainer|(?:Grand )?Master Scribe)\b/i],
  ['archaeology', /\bArchaeology Trainer\b/i],
  ['riding', /\b(?:Riding Trainer|Flying Trainer|Cold Weather Flying Trainer|(?:Horse|Kodo|Wolf|Ram|Raptor|Nightsaber|Undead Horse|Mechanostrider) Riding (?:Instructor|Trainer))\b/i],
];

const PROF_TRAINER_FLAGGED = [
  ['blacksmithing', /\b(?:Armor Crafter|Weapon Crafter)\b/i],
  ['cooking', /\b(?:Cook|Superior Cook|Superior Butcher)\b/i],
  ['first-aid', /\b(?:Trauma Surgeon|Physician|First Aid)\b/i],
  ['fishing', /\b(?:Fisherman|Superior Fisherman)\b/i],
  ['herbalism', /\bHerbalist\b/i],
  ['mining', /\bMiner\b/i],
  ['skinning', /\bSkinner\b/i],
];

function matchClassTrainer(subName, hasTrainerFlag) {
  if (!subName) return null;
  for (const [sub, re] of CLASS_TRAINER_PATTERNS) {
    if (re.test(subName)) {
      // High Priest / Master Mage / Master Paladin / Portal Trainer require Trainer flag unless explicitly "Trainer"
      if (!/Trainer/i.test(subName) && !hasTrainerFlag) continue;
      return sub;
    }
  }
  return null;
}

function matchProfTrainer(subName, hasTrainerFlag) {
  if (!subName) return null;
  for (const [sub, re] of PROF_TRAINER_EXPLICIT) {
    if (re.test(subName)) return sub;
  }
  if (hasTrainerFlag) {
    for (const [sub, re] of PROF_TRAINER_FLAGGED) {
      if (re.test(subName)) return sub;
    }
  }
  return null;
}

function resolveStartedQuests(questIds, questMap) {
  if (!Array.isArray(questIds) || questIds.length === 0) return null;
  const seenNames = new Set();
  const list = [];
  for (const qid of questIds) {
    const numId = Number(qid);
    if (!Number.isFinite(numId)) continue;
    const q = questMap.get(numId);
    if (!q) continue;
    const qName = typeof q[0] === 'string' ? q[0].trim() : '';
    if (!qName || JUNK_QUEST_RE.test(qName) || seenNames.has(qName)) continue;
    seenNames.add(qName);
    const reqLvl = Number(q[3]) || 0;
    const qLvl = Number(q[4]) || 0;
    const displayLvl = qLvl > 0 ? qLvl : reqLvl;
    list.push([qName, displayLvl, numId]);
  }
  if (list.length === 0) return null;
  list.sort((a, b) => (a[1] - b[1]) || a[0].localeCompare(b[0]) || (a[2] - b[2]));
  return list.slice(0, 8);
}

function normalizeFaction(friendlyToFaction) {
  if (friendlyToFaction === 'A') return 'A';
  if (friendlyToFaction === 'H') return 'H';
  if (friendlyToFaction === 'AH' || friendlyToFaction === 'HA') return 'N';
  return null;
}

function classifyNpc(npc, flagsSpec, questMap) {
  const name = typeof npc[0] === 'string' ? npc[0].trim() : '';
  if (!name || JUNK_NAME_RE.test(name)) return null;

  const minLvl = Number(npc[3]) || 0;
  const maxLvl = Number(npc[4]) || minLvl;
  const rank = Number(npc[5]) || 0;
  const faction = normalizeFaction(npc[12]);
  const subName = typeof npc[13] === 'string' ? npc[13].trim() : '';
  const flags = Number(npc[14]) || 0;
  const hasTrainerFlag = (flags & flagsSpec.TRAINER) !== 0;

  const quests = resolveStartedQuests(npc[9], questMap);

  // 1. High-priority townsfolk & services
  if ((flags & flagsSpec.FLIGHT_MASTER) !== 0 || FLIGHTMASTER_SUB_RE.test(subName)) {
    return { t: 'flightmaster', n: name, f: faction, q: quests };
  }
  if ((flags & flagsSpec.INNKEEPER) !== 0 || /\bInnkeeper\b/i.test(subName)) {
    return { t: 'innkeeper', n: name, f: faction, q: quests };
  }
  if ((flags & flagsSpec.BANKER) !== 0 || /\bBanker\b/i.test(subName)) {
    return { t: 'banker', n: name, f: faction, q: quests };
  }
  if ((flags & flagsSpec.AUCTIONEER) !== 0 || /\bAuctioneer\b/i.test(subName)) {
    return { t: 'auctioneer', n: name, f: faction, q: quests };
  }
  if ((flags & flagsSpec.STABLEMASTER) !== 0 || /\bStable Master\b/i.test(subName)) {
    return { t: 'stablemaster', n: name, f: faction, q: quests };
  }
  if ((flags & flagsSpec.SPIRIT_HEALER) !== 0 || name === 'Spirit Healer') {
    return { t: 'spirit-healer', n: name, f: 'N', multi: true };
  }

  // 2. Class & Profession Trainers
  const classSub = matchClassTrainer(subName, hasTrainerFlag);
  if (classSub) {
    return { t: 'class-trainer', s: classSub, n: name, f: faction, q: quests };
  }
  const profSub = matchProfTrainer(subName, hasTrainerFlag);
  if (profSub) {
    return { t: 'prof-trainer', s: profSub, n: name, f: faction, q: quests };
  }

  // 3. Rare, Rare Elite & outdoor World Boss mobs (rank 2 = Rare Elite, rank 3 = Boss, rank 4 = Rare)
  if ((rank === NPC_RANKS.RARE || rank === NPC_RANKS.RARE_ELITE || (rank === NPC_RANKS.BOSS && !/(?:Punching Bag|Training Dummy|Target Dummy|Machine Gun)/i.test(name))) && faction !== 'A' && faction !== 'H' && faction !== 'N') {
    const lvlStr = minLvl > 0
      ? (maxLvl > minLvl ? `${minLvl}-${maxLvl}` : String(minLvl))
      : '?';
    const l = rank === NPC_RANKS.BOSS ? '??' : (rank === NPC_RANKS.RARE_ELITE ? `${lvlStr}+` : lvlStr);
    return { t: 'rare', n: name, l, rare: true };
  }

  // 4. Repair vendors (preserving quests if they also start any)
  if ((flags & flagsSpec.REPAIR) !== 0) {
    return { t: 'repair', n: name, f: faction, q: quests };
  }

  // 5. Quest givers (any NPC starting 1+ quests!)
  if (quests) {
    return { t: 'quest', n: name, f: faction, q: quests };
  }

  // 6. Vendors (non-repair, non-quest)
  if ((flags & flagsSpec.VENDOR) !== 0 && faction) {
    return { t: 'vendor', n: name, f: faction };
  }

  return null;
}

const MAILBOX_RE = /^Mailbox$/i;
const FORGE_RE = /^(?:The\s+)?(?:Great\s+|Black\s+|Burning\s+|Heated\s+|Stone\s+|Foundry\s+|Thunder Bluff\s+|Soul\s+|Rune|Moon|Sun)?(?:Forge|Anvil)$/i;
const BOOK_RE = /(?:\b(?:Book|Tome|Scroll|Journal|Tablet|Plaque|Chronicle|Codex|Treatise|Wanted(?:\s+Poster|\s+Board)?)\b|Ordering of Azeroth|Awakening of the Dwarves|War of the Three Hammers|The Last Guardian|Sargeras and the Betrayal|Arathor and the Troll Wars|Lethargy of the Orcs|Icecrown and the Frozen Throne|Civil War in the Plaguelands|Scourge of Lordaeron|Empires' Fall|The Twin Empires|The Wrath of Soulflayer|The Old Gods|Feralas: A History)/i;
const BOOK_EXCLUDE_RE = /\b(?:Dealer|Strongbox|Chest|Crate|Barrel|Corpse|Pile|Fragment|Stolen|Destroyed|Ruined|Summoning|Page)\b/i;

function classifyObject(obj, questMap) {
  const name = typeof obj[0] === 'string' ? obj[0].trim() : '';
  if (!name || JUNK_NAME_RE.test(name)) return null;

  if (MAILBOX_RE.test(name)) {
    return { t: 'mailbox', n: 'Mailbox', multi: true };
  }
  if (FORGE_RE.test(name)) {
    return { t: 'forge', n: name, multi: true };
  }

  const quests = resolveStartedQuests(obj[1], questMap);
  if (quests) {
    return { t: 'quest', n: name, q: quests };
  }

  if (BOOK_RE.test(name) && !BOOK_EXCLUDE_RE.test(name)) {
    return { t: 'book', n: name, multi: true };
  }

  return null;
}

function extractValidCoords(rawPairs) {
  if (!Array.isArray(rawPairs)) return [];
  const out = [];
  for (const p of rawPairs) {
    if (!Array.isArray(p) || p.length < 2) continue;
    const rx = Number(p[0]);
    const ry = Number(p[1]);
    if (!Number.isFinite(rx) || !Number.isFinite(ry)) continue;
    if (rx < 0.1 || rx > 99.9 || ry < 0.1 || ry > 99.9) continue;
    const x = Math.max(1, Math.min(999, Math.round(rx * 10)));
    const y = Math.max(1, Math.min(999, Math.round(ry * 10)));
    out.push([x, y]);
  }
  return out;
}

/**
 * Picks 1 primary coordinate (closest to coordinate median) for stationary town/quest NPCs.
 */
function pickPrimaryCoord(coords) {
  if (coords.length <= 1) return coords;
  const xs = coords.map(c => c[0]).sort((a, b) => a - b);
  const ys = coords.map(c => c[1]).sort((a, b) => a - b);
  const mx = xs[Math.floor(xs.length / 2)];
  const my = ys[Math.floor(ys.length / 2)];
  let best = coords[0];
  let bestDist = Infinity;
  for (const c of coords) {
    const d = (c[0] - mx) ** 2 + (c[1] - my) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return [best];
}

/**
 * Deduplicates coordinates within `minDist` (in 0..1000 units), keeping up to `maxCount`
 * spatially representative points (farthest-point selection when capped).
 */
function dedupeCoords(coords, minDist = 30, maxCount = 12) {
  if (coords.length === 0) return [];
  const minDistSq = minDist * minDist;
  const kept = [];
  for (const c of coords) {
    let close = false;
    for (const k of kept) {
      if ((c[0] - k[0]) ** 2 + (c[1] - k[1]) ** 2 < minDistSq) {
        close = true;
        break;
      }
    }
    if (!close) kept.push(c);
  }
  if (kept.length <= maxCount) return kept;

  // Farthest-point sampling to preserve full patrol/zone coverage
  const chosen = [kept[0]];
  while (chosen.length < maxCount) {
    let bestIdx = -1;
    let bestMinD = -1;
    for (let i = 0; i < kept.length; i++) {
      const c = kept[i];
      let minD = Infinity;
      for (const ch of chosen) {
        const d = (c[0] - ch[0]) ** 2 + (c[1] - ch[1]) ** 2;
        if (d < minD) minD = d;
      }
      if (minD > bestMinD) {
        bestMinD = minD;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) break;
    chosen.push(kept[bestIdx]);
  }
  return chosen;
}

// ============================================================================
// Top Farmable Items & Drop Sources (~250 high-interest items per shard)
// ============================================================================

// Curated high-interest farmable items: [itemId, category]
// Includes Classic/Forever, TBC, Wrath, Cata, and MoP essentials!
const CURATED_ITEMS = [
  // Cloths & Spider Silks
  [2589, 'cloth'],   // Linen Cloth
  [2592, 'cloth'],   // Wool Cloth
  [4306, 'cloth'],   // Silk Cloth
  [4338, 'cloth'],   // Mageweave Cloth
  [14047, 'cloth'],  // Runecloth
  [14256, 'cloth'],  // Felcloth
  [3182, 'cloth'],   // Spider's Silk
  [4337, 'cloth'],   // Thick Spider's Silk
  [10285, 'cloth'],  // Shadow Silk
  [14227, 'cloth'],  // Ironweb Spider Silk
  [21877, 'cloth'],  // Netherweave Cloth (TBC)
  [21881, 'cloth'],  // Netherweb Spider Silk (TBC)
  [33470, 'cloth'],  // Frostweave Cloth (Wrath)
  [42253, 'cloth'],  // Iceweb Spider Silk (Wrath)
  [53010, 'cloth'],  // Embersilk Cloth (Cata)
  [72988, 'cloth'],  // Windwool Cloth (MoP)

  // Leathers, Hides & Scales (with skinning beast fallbacks for Classic/TBC/Wrath/Cata/MoP)
  [2934, 'leather'],  // Ruined Leather Scraps
  [2318, 'leather'],  // Light Leather
  [2319, 'leather'],  // Medium Leather
  [4234, 'leather'],  // Heavy Leather
  [4304, 'leather'],  // Thick Leather
  [8170, 'leather'],  // Rugged Leather
  [15417, 'leather'], // Devilsaur Leather
  [15416, 'leather'], // Black Dragonscale
  [15415, 'leather'], // Blue Dragonscale
  [15412, 'leather'], // Green Dragonscale
  [15414, 'leather'], // Red Dragonscale
  [8165, 'leather'],  // Worn Dragonscale
  [8154, 'leather'],  // Scorpid Scale
  [8167, 'leather'],  // Turtle Scale
  [15408, 'leather'], // Heavy Scorpid Scale
  [15419, 'leather'], // Warbear Leather
  [21887, 'leather'], // Knothide Leather (TBC)
  [25707, 'leather'], // Fel Scales (TBC)
  [25708, 'leather'], // Thick Clefthoof Leather (TBC)
  [29539, 'leather'], // Cobra Scales (TBC)
  [29547, 'leather'], // Wind Scales (TBC)
  [33568, 'leather'], // Borean Leather (Wrath)
  [38557, 'leather'], // Icy Dragonscale (Wrath)
  [38558, 'leather'], // Nerubian Chitin (Wrath)
  [38561, 'leather'], // Jormungar Scale (Wrath)
  [44128, 'leather'], // Arctic Fur (Wrath)
  [52976, 'leather'], // Savage Leather (Cata)
  [52980, 'leather'], // Pristine Hide (Cata)
  [52979, 'leather'], // Blackened Dragonscale (Cata)
  [72120, 'leather'], // Exotic Leather (MoP)
  [72163, 'leather'], // Magnificent Hide (MoP)
  [79101, 'leather'], // Prismatic Scale (MoP)

  // Elementals, Essences, Motes, Crystallized, Volatiles & High-Value Mats
  [7067, 'elemental'],  // Elemental Earth
  [7068, 'elemental'],  // Elemental Fire
  [7069, 'elemental'],  // Elemental Air
  [7070, 'elemental'],  // Elemental Water
  [7075, 'elemental'],  // Core of Earth
  [7076, 'elemental'],  // Essence of Earth
  [7077, 'elemental'],  // Heart of Fire
  [7078, 'elemental'],  // Essence of Fire
  [7079, 'elemental'],  // Globe of Water
  [7080, 'elemental'],  // Essence of Water
  [7081, 'elemental'],  // Breath of Wind
  [7082, 'elemental'],  // Essence of Air
  [12803, 'elemental'], // Living Essence
  [12808, 'elemental'], // Essence of Undeath
  [18512, 'elemental'], // Larval Acid
  [12811, 'elemental'], // Righteous Orb
  [12662, 'elemental'], // Demonic Rune
  [20520, 'elemental'], // Dark Rune
  [12809, 'elemental'], // Guardian Stone
  [10286, 'elemental'], // Heart of the Wild
  [7972, 'elemental'],  // Ichor of Undeath
  [12804, 'elemental'], // Powerful Mojo
  [8151, 'elemental'],  // Flask of Mojo
  [8152, 'elemental'],  // Flask of Big Mojo
  [12820, 'elemental'], // Winterfall Firewater
  [12431, 'elemental'], // Winterfall E'ko
  [12436, 'elemental'], // Frostmaul E'ko
  [12434, 'elemental'], // Chillwind E'ko
  [22572, 'elemental'], // Mote of Air (TBC)
  [22573, 'elemental'], // Mote of Earth (TBC)
  [22574, 'elemental'], // Mote of Fire (TBC)
  [22575, 'elemental'], // Mote of Life (TBC)
  [22576, 'elemental'], // Mote of Mana (TBC)
  [22577, 'elemental'], // Mote of Shadow (TBC)
  [22578, 'elemental'], // Mote of Water (TBC)
  [37700, 'elemental'], // Crystallized Air (Wrath)
  [37701, 'elemental'], // Crystallized Earth (Wrath)
  [37702, 'elemental'], // Crystallized Fire (Wrath)
  [37703, 'elemental'], // Crystallized Shadow (Wrath)
  [37704, 'elemental'], // Crystallized Life (Wrath)
  [37705, 'elemental'], // Crystallized Water (Wrath)
  [52325, 'elemental'], // Volatile Fire (Cata)
  [52326, 'elemental'], // Volatile Water (Cata)
  [52327, 'elemental'], // Volatile Earth (Cata)
  [52328, 'elemental'], // Volatile Air (Cata)
  [52329, 'elemental'], // Volatile Life (Cata)
  [89112, 'elemental'], // Mote of Harmony (MoP)

  // Reagents, Cooking & Rep Farm Drops
  [4402, 'reagent'],  // Small Flame Sac
  [1288, 'reagent'],  // Large Venom Sac
  [1475, 'reagent'],  // Small Venom Sac
  [19441, 'reagent'], // Huge Venom Sac
  [6889, 'reagent'],  // Small Egg
  [12207, 'reagent'], // Giant Egg
  [12208, 'reagent'], // Tender Wolf Meat
  [20424, 'reagent'], // Sandworm Meat
  [12203, 'reagent'], // Red Wolf Meat
  [12184, 'reagent'], // Raptor Flesh
  [2251, 'reagent'],  // Gooey Spider Leg
  [5498, 'reagent'],  // Small Lustrous Pearl
  [5500, 'reagent'],  // Iridescent Pearl
  [7971, 'reagent'],  // Black Pearl
  [13926, 'reagent'], // Golden Pearl
  [8150, 'reagent'],  // Deeprock Salt
  [5637, 'reagent'],  // Large Fang
  [5635, 'reagent'],  // Sharp Claw
  [12840, 'reagent'], // Minion's Scourgestone
  [12841, 'reagent'], // Invader's Scourgestone
  [21377, 'reagent'], // Deadwood Headdress Feather
  [21383, 'reagent'], // Winterfall Spirit Beads
  [20406, 'reagent'], // Twilight Cultist Mantle
  [20407, 'reagent'], // Twilight Cultist Robe
  [20408, 'reagent'], // Twilight Cultist Cowl
  [25433, 'reagent'], // Obsidian Warbeads (TBC)
  [29425, 'reagent'], // Mark of Kil'jaeden (TBC)
  [30809, 'reagent'], // Mark of Sargeras (TBC)
  [29426, 'reagent'], // Firewing Signet (TBC)
  [30810, 'reagent'], // Sunfury Signet (TBC)
  [29740, 'reagent'], // Fel Armament (TBC)
  [29739, 'reagent'], // Arcane Tome (TBC)
  [24291, 'reagent'], // Bog Lord Tendril (TBC)
  [24246, 'reagent'], // Sanguine Hibiscus (TBC)
  [42780, 'reagent'], // Relic of Ulduar (Wrath)
  [43013, 'reagent'], // Chilled Meat (Wrath)
  [43012, 'reagent'], // Rhino Meat (Wrath)
  [43010, 'reagent'], // Worm Meat (Wrath)
  [86547, 'reagent'], // Skyshard (MoP)
  [94288, 'reagent'], // Giant Dinosaur Bone (MoP)

  // Iconic World-Drop Recipes, Formulas, Patterns, Plans & Schematics
  [16252, 'recipe'], // Formula: Enchant Weapon - Crusader
  [16248, 'recipe'], // Formula: Enchant Weapon - Unholy
  [16254, 'recipe'], // Formula: Enchant Weapon - Lifestealing
  [16253, 'recipe'], // Formula: Enchant Chest - Greater Stats
  [16250, 'recipe'], // Formula: Enchant Weapon - Superior Striking
  [16249, 'recipe'], // Formula: Enchant 2H Weapon - Major Intellect
  [16247, 'recipe'], // Formula: Enchant 2H Weapon - Superior Impact
  [16245, 'recipe'], // Formula: Enchant Boots - Greater Agility
  [16242, 'recipe'], // Formula: Enchant Chest - Major Mana
  [16224, 'recipe'], // Formula: Enchant Cloak - Superior Defense
  [16216, 'recipe'], // Formula: Enchant Cloak - Greater Resistance
  [11223, 'recipe'], // Formula: Enchant Bracer - Dodge
  [6661, 'recipe'],  // Recipe: Savory Deviate Delight
  [13494, 'recipe'], // Recipe: Greater Fire Protection Potion
  [13495, 'recipe'], // Recipe: Greater Frost Protection Potion
  [13496, 'recipe'], // Recipe: Greater Nature Protection Potion
  [13497, 'recipe'], // Recipe: Greater Arcane Protection Potion
  [13499, 'recipe'], // Recipe: Greater Shadow Protection Potion
  [13493, 'recipe'], // Recipe: Elixir of the Mongoose
  [13492, 'recipe'], // Recipe: Purification Potion
  [13491, 'recipe'], // Recipe: Elixir of the Sages
  [13490, 'recipe'], // Recipe: Greater Stoneshield Potion
  [13485, 'recipe'], // Recipe: Transmute Water to Air
  [13484, 'recipe'], // Recipe: Transmute Earth to Water
  [13483, 'recipe'], // Recipe: Transmute Fire to Earth
  [13482, 'recipe'], // Recipe: Transmute Air to Fire
  [13478, 'recipe'], // Recipe: Elixir of Superior Defense
  [13477, 'recipe'], // Recipe: Superior Mana Potion
  [13479, 'recipe'], // Recipe: Gift of Arthas
  [13480, 'recipe'], // Recipe: Major Healing Potion
  [13501, 'recipe'], // Recipe: Major Mana Potion
  [13517, 'recipe'], // Recipe: Alchemist's Stone
  [18257, 'recipe'], // Recipe: Major Rejuvenation Potion
  [5643, 'recipe'],  // Recipe: Great Rage Potion
  [9298, 'recipe'],  // Recipe: Elixir of Giants
  [9300, 'recipe'],  // Recipe: Elixir of Demonslaying
  [9302, 'recipe'],  // Recipe: Ghost Dye
  [14483, 'recipe'], // Pattern: Felcloth Pants
  [14488, 'recipe'], // Pattern: Runecloth Boots
  [14492, 'recipe'], // Pattern: Felcloth Boots
  [14494, 'recipe'], // Pattern: Brightcloth Pants
  [14496, 'recipe'], // Pattern: Felcloth Hood
  [14497, 'recipe'], // Pattern: Mooncloth Leggings
  [14498, 'recipe'], // Pattern: Runecloth Headband
  [14499, 'recipe'], // Pattern: Mooncloth Bag
  [14500, 'recipe'], // Pattern: Wizardweave Robe
  [14501, 'recipe'], // Pattern: Mooncloth Vest
  [14506, 'recipe'], // Pattern: Felcloth Robe
  [14508, 'recipe'], // Pattern: Felcloth Shoulders
  [14509, 'recipe'], // Pattern: Mooncloth Circlet
  [14510, 'recipe'], // Pattern: Bottomless Bag
  [14512, 'recipe'], // Pattern: Truefaith Vestments
  [14513, 'recipe'], // Pattern: Robe of the Archmage
  [14514, 'recipe'], // Pattern: Robe of the Void
  [15751, 'recipe'], // Pattern: Blue Dragonscale Breastplate
  [15752, 'recipe'], // Pattern: Living Leggings
  [15756, 'recipe'], // Pattern: Runic Leather Headband
  [15758, 'recipe'], // Pattern: Devilsaur Gauntlets
  [15772, 'recipe'], // Pattern: Devilsaur Leggings
  [15759, 'recipe'], // Pattern: Black Dragonscale Breastplate
  [15763, 'recipe'], // Pattern: Blue Dragonscale Shoulders
  [15770, 'recipe'], // Pattern: Black Dragonscale Shoulders
  [15777, 'recipe'], // Pattern: Runic Leather Shoulders
  [12699, 'recipe'], // Plans: Fiery Plate Gauntlets
  [12700, 'recipe'], // Plans: Imperial Plate Helm
  [12705, 'recipe'], // Plans: Imperial Plate Chest
  [12711, 'recipe'], // Plans: Whitesoul Helm
  [12713, 'recipe'], // Plans: Radiant Leggings
  [12714, 'recipe'], // Plans: Runic Plate Helm
  [12716, 'recipe'], // Plans: Helm of the Great Chief
  [12717, 'recipe'], // Plans: Lionheart Helm
  [12725, 'recipe'], // Plans: Enchanted Thorium Helm
  [12727, 'recipe'], // Plans: Enchanted Thorium Breastplate
  [12728, 'recipe'], // Plans: Enchanted Thorium Leggings
  [12824, 'recipe'], // Plans: Enchanted Battlehammer
  [12825, 'recipe'], // Plans: Blazing Rapier
  [12827, 'recipe'], // Plans: Serenity
  [12830, 'recipe'], // Plans: Corruption
  [12833, 'recipe'], // Plans: Hammer of the Titans
  [12834, 'recipe'], // Plans: Arcanite Champion
  [12835, 'recipe'], // Plans: Annihilator
  [12836, 'recipe'], // Plans: Frostguard
  [12837, 'recipe'], // Plans: Masterwork Stormhammer
  [12838, 'recipe'], // Plans: Arcanite Reaper
  [12839, 'recipe'], // Plans: Heartseeker
  [22388, 'recipe'], // Plans: Titanic Leggings
  [22389, 'recipe'], // Plans: Sageblade
  [22390, 'recipe'], // Plans: Persuader
  [16046, 'recipe'], // Schematic: Dark Iron Rifle
  [16047, 'recipe'], // Schematic: Thorium Tube
  [16048, 'recipe'], // Schematic: Dark Iron Rifle
  [16049, 'recipe'], // Schematic: Dark Iron Bomb
  [16050, 'recipe'], // Schematic: Delicate Arcanite Converter
  [16051, 'recipe'], // Schematic: Thorium Shells
  [16052, 'recipe'], // Schematic: Voice Amplification Modulator
  [16053, 'recipe'], // Schematic: Master Engineer's Goggles
  [16054, 'recipe'], // Schematic: Arcanite Dragonling
  [16055, 'recipe'], // Schematic: Arcane Bomb
  [16056, 'recipe'], // Schematic: Flawless Arcanite Rifle
  [18652, 'recipe'], // Schematic: Gyrofreeze Ice Reflector
  [18653, 'recipe'], // Schematic: Goblin Jumper Cables XL
  [18655, 'recipe'], // Schematic: Major Recombobulator
  [18656, 'recipe'], // Schematic: Powerful Seaforium Charge
  [18657, 'recipe'], // Schematic: Hyper-Radiant Flame Reflector
  [18658, 'recipe'], // Schematic: Ultra-Flash Shadow Reflector
  [18661, 'recipe'], // Schematic: World Enlarger
  [22905, 'recipe'], // Recipe: Elixir of Major Agility (TBC)
  [22911, 'recipe'], // Recipe: Major Dreamless Sleep Potion (TBC)
  [22922, 'recipe'], // Recipe: Major Nature Protection Potion (TBC)
  [22535, 'recipe'], // Formula: Enchant Ring - Striking (TBC)
  [22547, 'recipe'], // Formula: Enchant Chest - Exceptional Stats (TBC)
  [22552, 'recipe'], // Formula: Enchant Weapon - Major Intellect (TBC)
  [22555, 'recipe'], // Formula: Enchant Weapon - Mongoose (TBC)
  [22559, 'recipe'], // Formula: Enchant Weapon - Executioner (TBC)
  [24174, 'recipe'], // Design: Pendant of Frozen Flame (TBC)
  [24178, 'recipe'], // Design: Pendant of the Null Rune (TBC)
  [44922, 'recipe'], // Formula: Enchant Weapon - Berserking (Wrath)

  // Iconic Rare Drops, Companion Pets, Mounts & World BoEs
  [8499, 'rare-drop'],  // Tiny Crimson Whelpling
  [8498, 'rare-drop'],  // Tiny Emerald Whelpling
  [10822, 'rare-drop'], // Dark Whelpling
  [34535, 'rare-drop'], // Azure Whelpling
  [8491, 'rare-drop'],  // Cat Carrier (Black Tabby)
  [8490, 'rare-drop'],  // Cat Carrier (Siamese)
  [8494, 'rare-drop'],  // Parrot Cage (Hyacinth Macaw)
  [8492, 'rare-drop'],  // Parrot Cage (Green Wing Macaw)
  [20769, 'rare-drop'], // Disgusting Oozeling
  [29960, 'rare-drop'], // Captured Firefly (TBC)
  [48112, 'rare-drop'], // Darting Hatchling (Wrath/Cata)
  [48114, 'rare-drop'], // Deviate Hatchling
  [48116, 'rare-drop'], // Gundrak Hatchling (Wrath)
  [48120, 'rare-drop'], // Obsidian Hatchling
  [48124, 'rare-drop'], // Razormaw Hatchling
  [48126, 'rare-drop'], // Razzashi Hatchling
  [64403, 'rare-drop'], // Fox Kit (Cata)
  [64494, 'rare-drop'], // Tiny Shale Spider (Cata)
  [44168, 'rare-drop'], // Reins of the Time-Lost Proto-Drake (Wrath)
  [63042, 'rare-drop'], // Reins of the Phosphorescent Stone Drake (Cata)
  [63046, 'rare-drop'], // Reins of the Grey Riding Camel (Cata)
  [67151, 'rare-drop'], // Reins of Poseidus (Cata)
  [90655, 'rare-drop'], // Reins of the Thundering Ruby Cloud Serpent (MoP)
  [94228, 'rare-drop'], // Reins of the Cobalt Primordial Direhorn (MoP)
  [94229, 'rare-drop'], // Reins of the Slate Primordial Direhorn (MoP)
  [94230, 'rare-drop'], // Reins of the Amber Primordial Direhorn (MoP)
  [94231, 'rare-drop'], // Reins of the Jade Primordial Direhorn (MoP)
  [95057, 'rare-drop'], // Reins of the Thundering Onyx Cloud Serpent (MoP)
  [14551, 'rare-drop'], // Edgemaster's Handguards
  [2244, 'rare-drop'],  // Krol Blade
  [873, 'rare-drop'],   // Staff of Jordan
  [943, 'rare-drop'],   // Warden Staff
  [1168, 'rare-drop'],  // Skullflame Shield
  [14555, 'rare-drop'], // Alcor's Sunrazor
  [14554, 'rare-drop'], // Cloudkeeper Legplates
  [14553, 'rare-drop'], // Sash of Mercy
  [14552, 'rare-drop'], // Stockade Pauldrons
  [942, 'rare-drop'],   // Freezing Band
  [2246, 'rare-drop'],  // Myrmidon's Signet
  [647, 'rare-drop'],   // Destiny
  [870, 'rare-drop'],   // Fiery War Axe
  [1982, 'rare-drop'],  // Nightblade
  [1482, 'rare-drop'],  // Shadowfang
  [1935, 'rare-drop'],  // Assassin's Blade
  [4446, 'rare-drop'],  // Blackvenom Blade
  [1315, 'rare-drop'],  // Lei of Lilies
  [19019, 'rare-drop'], // Thunderfury? (skip non-drop)
  [1728, 'rare-drop'],  // Teebu's Blazing Longsword
  [2164, 'rare-drop'],  // Gut Ripper
  [2099, 'rare-drop'],  // Dwarven Hand Cannon
  [2801, 'rare-drop'],  // Blade of Hanna
  [2824, 'rare-drop'],  // Hurricane
  [2825, 'rare-drop'],  // Bow of Searing Arrows
  [3475, 'rare-drop'],  // Cloak of Flames
  [2915, 'rare-drop'],  // Taran Icebreaker
  [13065, 'rare-drop'], // Wand of All Eternal
  [2245, 'rare-drop'],  // Helm of Narv
  [14549, 'rare-drop'], // Boots of Avoidance
];

// Skinning is stored separately from creature_loot_template in MaNGOS, so QuestieDB's
// `npcDrops` is empty for skinnable leathers. These curated beast/dragonkin NPC name
// patterns + level brackets resolve exact outdoor skinning spots cleanly from npcDB!
const SKINNING_FALLBACK_RULES = {
  2318:  { minLvl: 5,  maxLvl: 16, nameRe: /\b(?:Wolf|Coyote|Boar|Bear|Prowler|Stalker|Plainstrider|Raptor|Saber|Nightsaber|Hyena|Lion|Panther|Tiger|Yeti)\b/i }, // Light Leather
  2319:  { minLvl: 17, maxLvl: 26, nameRe: /\b(?:Wolf|Bear|Raptor|Prowler|Stalker|Lion|Panther|Tiger|Hyena|Kodo|Yeti|Snapjaw|Turtle|Crocolisk)\b/i }, // Medium Leather
  4234:  { minLvl: 27, maxLvl: 36, nameRe: /\b(?:Wolf|Bear|Raptor|Panther|Tiger|Gorilla|Yeti|Turtle|Crocolisk|Lion|Worg|Basilisk)\b/i }, // Heavy Leather
  4304:  { minLvl: 37, maxLvl: 48, nameRe: /\b(?:Wolf|Bear|Raptor|Gorilla|Yeti|Worg|Turtle|Kodo|Basilisk|Scorpid|Hyena|Prowler)\b/i }, // Thick Leather
  8170:  { minLvl: 49, maxLvl: 60, nameRe: /\b(?:Yeti|Worg|Bear|Wolf|Raptor|Gorilla|Chimaera|Owlbeast|Saber|Frostsaber|Shardtooth|Devilsaur|Bat|Plaguehound)\b/i }, // Rugged Leather
  15417: { minLvl: 53, maxLvl: 58, nameRe: /\bDevilsaur\b/i }, // Devilsaur Leather
  15416: { minLvl: 50, maxLvl: 60, nameRe: /\bBlack (?:Drake|Wyrmkin|Dragonspawn|Whelp|Broodling)|Scalding Whelp|Flamescale\b/i }, // Black Dragonscale
  15415: { minLvl: 48, maxLvl: 60, nameRe: /\b(?:Cobalt|Blue) (?:Drake|Wyrmkin|Scalebane|Mageweaver|Spellbinder)\b/i }, // Blue Dragonscale
  15412: { minLvl: 42, maxLvl: 55, nameRe: /\b(?:Dreaming|Green|Noxious) (?:Whelp|Drake|Wyrmkin|Scalebane)\b/i }, // Green Dragonscale
  15414: { minLvl: 48, maxLvl: 60, nameRe: /\b(?:Red|Crimson|Wyrmkin) (?:Whelp|Drake|Scalebane)\b/i }, // Red Dragonscale
  21887: { minLvl: 60, maxLvl: 70, nameRe: /\b(?:Clefthoof|Talbuk|Ravager|Boar|Wolf|Worg|Raptor|Windroc|Basilisk|Warp Stalker)\b/i }, // Knothide Leather
  25708: { minLvl: 64, maxLvl: 69, nameRe: /\bClefthoof\b/i }, // Thick Clefthoof Leather
  33568: { minLvl: 68, maxLvl: 80, nameRe: /\b(?:Rhino|Mammoth|Worg|Wolf|Bear|Yeti|Shoveltusk|Raptor|Proto-Drake|Jormungar)\b/i }, // Borean Leather
  52976: { minLvl: 80, maxLvl: 85, nameRe: /\b(?:Crocolisk|Basilisk|Hyena|Wolf|Bear|Drake|Worg|Raptor|Stag|Lion|Serpent)\b/i }, // Savage Leather
  72120: { minLvl: 85, maxLvl: 90, nameRe: /\b(?:Mushan|Yak|Tiger|Turtle|Goat|Porcupine|Wolf|Crane|Stag|Direhorn|Devilsaur)\b/i }, // Exotic Leather
};

function buildItemsIndex(itemMap, npcPrimarySpawns, npcMap, targetCount = 250) {
  // Pre-build a quick lookup of outdoor hostile/neutral beasts for skinning fallback
  const outdoorBeasts = [];
  for (const [npcId, zoneCoords] of npcPrimarySpawns) {
    const npc = npcMap.get(npcId);
    if (!npc) continue;
    const faction = normalizeFaction(npc[12]);
    if (faction === 'A' || faction === 'H' || faction === 'N') continue;
    const name = typeof npc[0] === 'string' ? npc[0].trim() : '';
    const minLvl = Number(npc[3]) || 0;
    const maxLvl = Number(npc[4]) || minLvl;
    if (!name || minLvl <= 0) continue;
    outdoorBeasts.push({ npcId, name, minLvl, maxLvl, zoneCoords });
  }

  function resolveItemZones(itemId, maxZones = 6, maxPerZone = 4) {
    const item = itemMap.get(itemId);
    if (!item) return null;
    const name = typeof item[0] === 'string' ? item[0].trim() : '';
    if (!name || JUNK_NAME_RE.test(name)) return null;

    let npcIds = Array.isArray(item[1]) ? item[1] : [];

    // Use skinning fallback if DB has < 3 outdoor dropping NPCs for a leather/scale item
    const byZone = new Map(); // zoneId -> Map<npcName, [x, y, npcName]>
    const addNpc = (npcId, npcName, zoneCoords) => {
      for (const [zoneId, [x, y]] of zoneCoords) {
        if (!byZone.has(zoneId)) byZone.set(zoneId, new Map());
        const zMap = byZone.get(zoneId);
        if (!zMap.has(npcName)) zMap.set(npcName, [x, y, npcName]);
      }
    };

    for (const npcId of npcIds) {
      const zc = npcPrimarySpawns.get(npcId);
      if (!zc) continue;
      const npc = npcMap.get(npcId);
      const npcName = npc && typeof npc[0] === 'string' ? npc[0].trim() : '';
      if (!npcName || JUNK_NAME_RE.test(npcName)) continue;
      addNpc(npcId, npcName, zc);
    }

    const skinRule = SKINNING_FALLBACK_RULES[itemId];
    if (skinRule && byZone.size < 2) {
      for (const b of outdoorBeasts) {
        if (b.maxLvl >= skinRule.minLvl && b.minLvl <= skinRule.maxLvl && skinRule.nameRe.test(b.name)) {
          addNpc(b.npcId, b.name, b.zoneCoords);
        }
      }
    }

    if (byZone.size === 0) return null;

    // Sort zones by number of distinct dropping NPCs descending
    const sortedZones = [...byZone.entries()].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]));
    const zOut = {};
    for (const [zoneId, mobMap] of sortedZones.slice(0, maxZones)) {
      // Spread representative mob spawns across the zone
      const entries = [...mobMap.values()];
      const chosen = [];
      for (const e of entries) {
        if (chosen.length >= maxPerZone) break;
        const tooClose = chosen.some(c => (c[0] - e[0]) ** 2 + (c[1] - e[1]) ** 2 < 400);
        if (!tooClose || entries.length <= maxPerZone) chosen.push(e);
      }
      if (chosen.length === 0) chosen.push(entries[0]);
      zOut[zoneId] = chosen;
    }

    return { id: itemId, n: name, z: zOut, totalMobs: sortedZones.reduce((s, [, m]) => s + m.size, 0) };
  }

  const out = [];
  const usedIds = new Set();

  // 1. Add all curated high-interest items present in this shard
  for (const [itemId, cat] of CURATED_ITEMS) {
    if (usedIds.has(itemId)) continue;
    const maxZones = cat === 'cloth' || cat === 'elemental' ? 7 : 5;
    const resolved = resolveItemZones(itemId, maxZones, 4);
    if (!resolved) continue;
    usedIds.add(itemId);
    out.push({ id: resolved.id, n: resolved.n, c: cat, z: resolved.z });
  }

  // 2. Fill up to targetCount with high-interest auto-discovered world-drop recipes & reagents/trade goods
  if (out.length < targetCount) {
    const candidates = [];
    for (const [itemId, item] of itemMap) {
      if (usedIds.has(itemId)) continue;
      const npcDrops = item[1];
      if (!Array.isArray(npcDrops) || npcDrops.length === 0) continue;
      const name = typeof item[0] === 'string' ? item[0].trim() : '';
      if (!name || JUNK_NAME_RE.test(name)) continue;
      const itemLevel = Number(item[8]) || 0;
      const itemClass = Number(item[11]);

      let cat = null;
      let score = 0;
      if (itemClass === 9 && /^(?:Formula:|Pattern:|Plans:|Recipe:|Schematic:|Design:|Technique:)/.test(name)) {
        cat = 'recipe';
        score = itemLevel * 3 + Math.min(npcDrops.length, 40);
      } else if (itemClass === 7 && itemLevel >= 20 && !/^Bolt of /i.test(name)) {
        cat = /Cloth|Silk/i.test(name) ? 'cloth'
          : /Leather|Hide|Scale|Chitin/i.test(name) ? 'leather'
          : /Essence|Elemental|Mote|Crystallized|Volatile|Eternal|Primal|Fire|Water|Earth|Air|Shadow|Mana|Life|Orb|Acid/i.test(name) ? 'elemental'
          : 'reagent';
        score = itemLevel * 2 + Math.min(npcDrops.length, 80);
      } else if (itemClass === 15 && /Whelpling|Hatchling|Cat Carrier|Parrot Cage|Firefly|Oozeling|Reins of|Companion|Sprite Darter|Hyacinth Macaw|Direhorn|Cloud Serpent|Proto-Drake|Stone Drake|Shale Spider|Fox Kit/i.test(name)) {
        cat = 'rare-drop';
        score = 500 + itemLevel;
      }

      if (!cat) continue;
      // Quick outdoor drop check before full resolve
      let outdoorHits = 0;
      for (const nid of npcDrops) {
        if (npcPrimarySpawns.has(nid)) {
          outdoorHits++;
          if (outdoorHits >= 12) break;
        }
      }
      if (outdoorHits === 0) continue;
      candidates.push({ itemId, cat, score: score + outdoorHits * 2 });
    }

    candidates.sort((a, b) => b.score - a.score || a.itemId - b.itemId);
    for (const cand of candidates) {
      if (out.length >= targetCount) break;
      const resolved = resolveItemZones(cand.itemId, 5, 3);
      if (!resolved) continue;
      usedIds.add(cand.itemId);
      out.push({ id: resolved.id, n: resolved.n, c: cand.cat, z: resolved.z });
    }
  }

  return out;
}

// ============================================================================
// Shard Builder
// ============================================================================

function buildShard({
  shardId,
  npcMap,
  questMap,
  objectMap,
  itemMap,
  areaToUiMap,
  uiMapToPlace,
  flagsSpec,
  matchModel3D,
  maxVendorsPerZone = 60,
  vendorGrid = 22,
  targetItems = 250,
}) {
  const zonePois = new Map(); // placeId -> { mapId, pois: [] }
  const npcPrimarySpawns = new Map(); // npcId -> Map<placeId, [x, y]> (used for item drops!)

  function ensureZone(placeId, mapId) {
    let z = zonePois.get(placeId);
    if (!z) {
      z = { mapId, pois: [] };
      zonePois.set(placeId, z);
    }
    return z;
  }

  function mapAreaToPlace(areaId) {
    const uiMapId = areaToUiMap.get(Number(areaId));
    if (!uiMapId) return null;
    return uiMapToPlace.get(uiMapId) || null;
  }

  // Track spatial dedupe grids for multi-object types (mailboxes, forges, books, vendors) per zone
  const zoneSpatialSeen = new Map(); // `${placeId}:${type}` -> Array<[x, y, name]>
  function isSpatiallyRedundant(placeId, type, x, y, minDist, matchName = null) {
    const key = `${placeId}:${type}`;
    let list = zoneSpatialSeen.get(key);
    if (!list) {
      list = [];
      zoneSpatialSeen.set(key, list);
    }
    const dSq = minDist * minDist;
    for (const [ex, ey, en] of list) {
      if (matchName && en !== matchName) continue;
      if ((x - ex) ** 2 + (y - ey) ** 2 < dSq) return true;
    }
    list.push([x, y, matchName]);
    return false;
  }

  // 1. Process all NPCs
  for (const [npcId, npc] of npcMap) {
    const spawns = npc[6];
    if (!spawns || typeof spawns !== 'object' || Array.isArray(spawns)) continue;

    // Group valid coords by WoWCosmos placeId
    const coordsByPlace = new Map(); // placeId -> { mapId, coords: [] }
    for (const [areaStr, rawPairs] of Object.entries(spawns)) {
      const mapped = mapAreaToPlace(areaStr);
      if (!mapped) continue;
      const [placeId, normMapId] = mapped;
      const valid = extractValidCoords(rawPairs);
      if (valid.length === 0) continue;
      let entry = coordsByPlace.get(placeId);
      if (!entry) {
        entry = { mapId: normMapId, coords: [] };
        coordsByPlace.set(placeId, entry);
      }
      for (const c of valid) entry.coords.push(c);
    }

    if (coordsByPlace.size === 0) continue;

    // Record primary spawn per zone for item drop lookup
    const primMap = new Map();
    for (const [placeId, { coords }] of coordsByPlace) {
      primMap.set(placeId, pickPrimaryCoord(coords)[0]);
    }
    npcPrimarySpawns.set(npcId, primMap);

    // Classify as POI
    const info = classifyNpc(npc, flagsSpec, questMap);
    if (!info) continue;

    for (const [placeId, { mapId, coords }] of coordsByPlace) {
      const z = ensureZone(placeId, mapId);
      let chosen;
      if (info.multi) {
        chosen = dedupeCoords(coords, 30, 14);
      } else if (info.rare) {
        chosen = dedupeCoords(coords, 45, 4);
      } else {
        chosen = pickPrimaryCoord(coords);
      }

      for (const [x, y] of chosen) {
        if (info.t === 'spirit-healer') {
          if (isSpatiallyRedundant(placeId, 'spirit-healer', x, y, 30)) continue;
        } else if (info.t === 'vendor') {
          if (isSpatiallyRedundant(placeId, 'vendor', x, y, vendorGrid)) continue;
        } else if (!info.rare) {
          // Avoid duplicate identical NPC names at nearly the same coord (e.g. phased/duplicate IDs)
          if (isSpatiallyRedundant(placeId, `npc:${info.t}`, x, y, 25, info.n)) continue;
        } else {
          if (isSpatiallyRedundant(placeId, 'rare', x, y, 30, info.n)) continue;
        }

        const poi = { t: info.t, n: info.n, x, y };
        if (info.s) poi.s = info.s;
        if (info.f) poi.f = info.f;
        if (info.l) poi.l = info.l;
        if (info.q) poi.q = info.q;
        if (info.t !== 'spirit-healer' && matchModel3D) {
          const m3d = matchModel3D(info.n);
          if (m3d) poi.m3d = m3d;
        }
        z.pois.push(poi);
      }
    }
  }

  // 2. Process all Objects (mailboxes, forges, quest objects, lore books)
  for (const [, obj] of objectMap) {
    const spawns = obj[3];
    if (!spawns || typeof spawns !== 'object' || Array.isArray(spawns)) continue;
    const info = classifyObject(obj, questMap);
    if (!info) continue;

    const coordsByPlace = new Map();
    for (const [areaStr, rawPairs] of Object.entries(spawns)) {
      const mapped = mapAreaToPlace(areaStr);
      if (!mapped) continue;
      const [placeId, normMapId] = mapped;
      const valid = extractValidCoords(rawPairs);
      if (valid.length === 0) continue;
      let entry = coordsByPlace.get(placeId);
      if (!entry) {
        entry = { mapId: normMapId, coords: [] };
        coordsByPlace.set(placeId, entry);
      }
      for (const c of valid) entry.coords.push(c);
    }

    for (const [placeId, { mapId, coords }] of coordsByPlace) {
      const z = ensureZone(placeId, mapId);
      const chosen = info.t === 'mailbox'
        ? dedupeCoords(coords, 45, 10)
        : info.t === 'book'
          ? pickPrimaryCoord(coords)
          : info.multi
            ? dedupeCoords(coords, 30, 10)
            : pickPrimaryCoord(coords);
      for (const [x, y] of chosen) {
        if (info.t === 'mailbox') {
          if (isSpatiallyRedundant(placeId, 'mailbox', x, y, 45)) continue;
        } else if (info.t === 'forge') {
          if (isSpatiallyRedundant(placeId, 'forge', x, y, 35)) continue;
        } else if (info.t === 'book') {
          if (isSpatiallyRedundant(placeId, 'book', x, y, 200, info.n)) continue;
        } else if (info.t === 'quest') {
          if (isSpatiallyRedundant(placeId, 'obj-quest', x, y, 25, info.n)) continue;
        }

        const poi = { t: info.t, n: info.n, x, y };
        if (info.q) poi.q = info.q;
        z.pois.push(poi);
      }
    }
  }

  // 3. Enforce per-zone vendor cap, deterministic sort, and compute category counts
  const TYPE_ORDER = [
    'flightmaster', 'innkeeper', 'banker', 'auctioneer', 'stablemaster',
    'class-trainer', 'prof-trainer', 'quest', 'rare', 'repair', 'vendor',
    'spirit-healer', 'mailbox', 'forge', 'book',
  ];
  const orderIndex = new Map(TYPE_ORDER.map((t, i) => [t, i]));

  const counts = {};
  for (const t of TYPE_ORDER) counts[t] = 0;

  const zones = {};
  for (const [placeId, z] of [...zonePois.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    // Cap pure vendors in mega-hubs if needed
    let vendorCount = 0;
    const filtered = [];
    for (const p of z.pois) {
      if (p.t === 'vendor') {
        vendorCount++;
        if (vendorCount > maxVendorsPerZone) continue;
      }
      filtered.push(p);
    }
    if (filtered.length === 0) continue;

    filtered.sort((a, b) =>
      (orderIndex.get(a.t) ?? 99) - (orderIndex.get(b.t) ?? 99)
      || a.n.localeCompare(b.n)
      || a.x - b.x
      || a.y - b.y
    );

    for (const p of filtered) {
      counts[p.t] = (counts[p.t] || 0) + 1;
    }

    zones[placeId] = {
      mapId: z.mapId,
      pois: filtered,
    };
  }

  // 4. Build top ~250 farmable items index
  const items = buildItemsIndex(itemMap, npcPrimarySpawns, npcMap, targetItems);

  return {
    shard: shardId,
    counts,
    zones,
    items,
  };
}

// ============================================================================
// Main Pipeline
// ============================================================================

async function main() {
  console.log('Fetching QuestieDB datasets & zone mappings...');
  const t0 = Date.now();

  const [
    mapIndexLua,
    zonesEnumLua,
    foreverAreaLua,
    classicAreaLua,
    mopAreaLua,
    // Forever DB + Forever delta-base / traces / fixes
    foreverNpcLua,
    foreverQuestLua,
    foreverObjectLua,
    foreverItemLua,
    foreverBaseNpcLua,
    foreverBaseQuestLua,
    foreverBaseObjectLua,
    foreverNpcTracesLua,
    foreverQuestTracesLua,
    foreverObjectTracesLua,
    foreverNpcFixesLua,
    foreverQuestFixesLua,
    foreverObjectFixesLua,
    // Classic Era DB
    classicNpcLua,
    classicQuestLua,
    classicObjectLua,
    classicItemLua,
    // Wotlk DB (superset of TBC + Pre-Cata EK/Kalimdor + Outland + Northrend)
    wotlkNpcLua,
    wotlkQuestLua,
    wotlkObjectLua,
    wotlkItemLua,
    // MoP DB (superset of Cata EK/Kalimdor + Outland + Northrend + Pandaria)
    mopNpcLua,
    mopQuestLua,
    mopObjectLua,
    mopItemLua,
  ] = await Promise.all([
    readFile(new URL('../addon/WoWCosmos/Data/MapIndex.lua', import.meta.url), 'utf8'),
    fetchQuestieFile('src/corrections/enum/zones.lua'),
    fetchQuestieFile('support/Forever/Zones/areaIdToUiMapId.lua'),
    fetchQuestieFile('support/Zones/areaIdToUiMapId.lua'),
    fetchQuestieFile('support/Zones/MoP/areaIdToUiMapId.lua'),
    // Forever
    fetchQuestieFile('data/Forever/foreverNpcDB.lua'),
    fetchQuestieFile('data/Forever/foreverQuestDB.lua'),
    fetchQuestieFile('data/Forever/foreverObjectDB.lua'),
    fetchQuestieFile('data/Forever/foreverItemDB.lua'),
    fetchQuestieFile('src/corrections/Forever/generated/foreverBaseNpc.lua'),
    fetchQuestieFile('src/corrections/Forever/generated/foreverBaseQuest.lua'),
    fetchQuestieFile('src/corrections/Forever/generated/foreverBaseObject.lua'),
    fetchQuestieFile('src/corrections/Forever/traces/foreverNpcTraces.lua'),
    fetchQuestieFile('src/corrections/Forever/traces/foreverQuestTraces.lua'),
    fetchQuestieFile('src/corrections/Forever/traces/foreverObjectTraces.lua'),
    fetchQuestieFile('src/corrections/Forever/foreverNPCFixes.lua'),
    fetchQuestieFile('src/corrections/Forever/foreverQuestFixes.lua'),
    fetchQuestieFile('src/corrections/Forever/foreverObjectFixes.lua'),
    // Classic
    fetchQuestieFile('data/Classic/classicNpcDB.lua'),
    fetchQuestieFile('data/Classic/classicQuestDB.lua'),
    fetchQuestieFile('data/Classic/classicObjectDB.lua'),
    fetchQuestieFile('data/Classic/classicItemDB.lua'),
    // Wotlk
    fetchQuestieFile('data/Wotlk/wotlkNpcDB.lua'),
    fetchQuestieFile('data/Wotlk/wotlkQuestDB.lua'),
    fetchQuestieFile('data/Wotlk/wotlkObjectDB.lua'),
    fetchQuestieFile('data/Wotlk/wotlkItemDB.lua'),
    // MoP
    fetchQuestieFile('data/MoP/mopNpcDB.lua'),
    fetchQuestieFile('data/MoP/mopQuestDB.lua'),
    fetchQuestieFile('data/MoP/mopObjectDB.lua'),
    fetchQuestieFile('data/MoP/mopItemDB.lua'),
  ]);

  console.log(`Loaded all source files in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  const modelsDossier = JSON.parse(await readFile(DOSSIER_URL, 'utf8'));
  const matchModel3D = buildModel3DMatcher(modelsDossier);
  console.log(`Loaded 3D model dossier (${Object.keys(modelsDossier).length} canonical models)`);

  const zoneIDs = parseZonesEnumLua(zonesEnumLua);
  const foreverAreaMap = parseAreaMapLua(foreverAreaLua);
  const classicAreaMap = parseAreaMapLua(classicAreaLua);
  const mopAreaMap = parseAreaMapLua(mopAreaLua);
  const { foreverByUiMap, classicByUiMap, tbcWrathByUiMap, retailByUiMap } = buildPlaceLookups(mapIndexLua);

  const patchEnv = {
    npcKeys: makePatchKeyTable(NPC_KEYS),
    questKeys: makePatchKeyTable(QUEST_KEYS),
    objectKeys: makePatchKeyTable(OBJECT_KEYS),
    zoneIDs,
    npcRanks: NPC_RANKS,
    npcFlags: NPC_FLAGS.classic,
    raceIDs: {},
    classIDs: {},
    sortKeys: {},
    phases: {},
    waypointPresets: {},
  };

  // --- 1. WoW: Forever ---
  console.log('Parsing WoW: Forever DB + Forever delta-base, traces, and fixes...');
  const foreverNpcs = parseQuestieDbLua(foreverNpcLua);
  const foreverQuests = parseQuestieDbLua(foreverQuestLua);
  const foreverObjects = parseQuestieDbLua(foreverObjectLua);
  const foreverItems = parseQuestieDbLua(foreverItemLua);

  const fBaseNpcN = applyPatchLua(foreverBaseNpcLua, foreverNpcs, NPC_KEYS, patchEnv, 'merge-spawns');
  const fTraceNpcN = applyPatchLua(foreverNpcTracesLua, foreverNpcs, NPC_KEYS, patchEnv, 'merge-spawns');
  const fFixNpcN = applyPatchLua(foreverNpcFixesLua, foreverNpcs, NPC_KEYS, patchEnv, 'replace');

  const fBaseQuestN = applyPatchLua(foreverBaseQuestLua, foreverQuests, QUEST_KEYS, patchEnv, 'replace');
  const fTraceQuestN = applyPatchLua(foreverQuestTracesLua, foreverQuests, QUEST_KEYS, patchEnv, 'replace');
  const fFixQuestN = applyPatchLua(foreverQuestFixesLua, foreverQuests, QUEST_KEYS, patchEnv, 'replace');

  const fBaseObjN = applyPatchLua(foreverBaseObjectLua, foreverObjects, OBJECT_KEYS, patchEnv, 'merge-spawns');
  const fTraceObjN = applyPatchLua(foreverObjectTracesLua, foreverObjects, OBJECT_KEYS, patchEnv, 'merge-spawns');
  const fFixObjN = applyPatchLua(foreverObjectFixesLua, foreverObjects, OBJECT_KEYS, patchEnv, 'replace');

  console.log(`  Forever patches applied: NPCs(+${fBaseNpcN}/${fTraceNpcN}/${fFixNpcN}), Quests(+${fBaseQuestN}/${fTraceQuestN}/${fFixQuestN}), Objects(+${fBaseObjN}/${fTraceObjN}/${fFixObjN})`);

  const foreverShard = buildShard({
    shardId: 'forever',
    npcMap: foreverNpcs,
    questMap: foreverQuests,
    objectMap: foreverObjects,
    itemMap: foreverItems,
    areaToUiMap: foreverAreaMap,
    uiMapToPlace: foreverByUiMap,
    flagsSpec: NPC_FLAGS.classic,
    matchModel3D,
    maxVendorsPerZone: 40,
    vendorGrid: 25,
    targetItems: 250,
  });

  // --- 2. Classic Era ---
  console.log('Parsing Classic Era DB...');
  const classicShard = buildShard({
    shardId: 'classic',
    npcMap: parseQuestieDbLua(classicNpcLua),
    questMap: parseQuestieDbLua(classicQuestLua),
    objectMap: parseQuestieDbLua(classicObjectLua),
    itemMap: parseQuestieDbLua(classicItemLua),
    areaToUiMap: classicAreaMap,
    uiMapToPlace: classicByUiMap,
    flagsSpec: NPC_FLAGS.classic,
    matchModel3D,
    maxVendorsPerZone: 40,
    vendorGrid: 25,
    targetItems: 250,
  });

  // --- 3. TBC & Wrath of the Lich King ---
  console.log('Parsing TBC & Wrath DB...');
  const tbcWrathShard = buildShard({
    shardId: 'tbc-wrath',
    npcMap: parseQuestieDbLua(wotlkNpcLua),
    questMap: parseQuestieDbLua(wotlkQuestLua),
    objectMap: parseQuestieDbLua(wotlkObjectLua),
    itemMap: parseQuestieDbLua(wotlkItemLua),
    areaToUiMap: classicAreaMap,
    uiMapToPlace: tbcWrathByUiMap,
    flagsSpec: NPC_FLAGS.tbcPlus,
    matchModel3D,
    maxVendorsPerZone: 25,
    vendorGrid: 35,
    targetItems: 250,
  });

  // --- 4. Retail (Cataclysm & Pandaria+) ---
  console.log('Parsing Retail (Cata + MoP) DB...');
  const retailShard = buildShard({
    shardId: 'retail',
    npcMap: parseQuestieDbLua(mopNpcLua),
    questMap: parseQuestieDbLua(mopQuestLua),
    objectMap: parseQuestieDbLua(mopObjectLua),
    itemMap: parseQuestieDbLua(mopItemLua),
    areaToUiMap: mopAreaMap,
    uiMapToPlace: retailByUiMap,
    flagsSpec: NPC_FLAGS.tbcPlus,
    matchModel3D,
    maxVendorsPerZone: 15,
    vendorGrid: 45,
    targetItems: 250,
  });

  await mkdir(OUT_DIR, { recursive: true });
  const outputs = [
    ['pois-forever.json', foreverShard],
    ['pois-classic.json', classicShard],
    ['pois-tbc-wrath.json', tbcWrathShard],
    ['pois-retail.json', retailShard],
  ];

  console.log('\n=== Output Summary ===');
  for (const [file, payload] of outputs) {
    const json = JSON.stringify(payload);
    const gz = gzipSync(json);
    await writeFile(new URL(file, OUT_DIR), json);
    const zoneCount = Object.keys(payload.zones).length;
    const totalPois = Object.values(payload.counts).reduce((a, b) => a + b, 0);
    let m3dCount = 0;
    const m3dSlugs = new Set();
    for (const zd of Object.values(payload.zones)) {
      for (const p of zd.pois) {
        if (p.m3d) {
          m3dCount++;
          m3dSlugs.add(p.m3d);
        }
      }
    }
    console.log(
      `Wrote src/gathering/${file.padEnd(20)} ${(json.length / 1024).toFixed(1).padStart(7)} KB raw | ` +
      `${(gz.length / 1024).toFixed(1).padStart(6)} KB gz | ${String(zoneCount).padStart(3)} zones | ` +
      `${String(totalPois).padStart(5)} POIs | ${payload.items.length} items | ${m3dCount} m3d (${m3dSlugs.size} unique)`
    );
    console.log(`  counts: ${JSON.stringify(payload.counts)}`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
