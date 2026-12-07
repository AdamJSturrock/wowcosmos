#!/usr/bin/env node
// Builds compact, edition-isolated Quest Objectives & Dossier shards in src/gathering/:
//   - quests-forever.json   (WoW: Forever — Classic baseline + Forever delta-base, traces, fixes & exclusive zones)
//   - quests-classic.json   (Classic Era — pre-Cataclysm EK/Kalimdor & capitals)
//   - quests-tbc-wrath.json (TBC & Wrath of the Lich King — pre-Cata EK/Kalimdor + Outland + Northrend)
//   - quests-retail.json    (Cataclysm & Mists of Pandaria+ — Cata EK/Kalimdor + Outland + Northrend + Pandaria)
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
// QuestieDB Key Tables & Race Bitmasks
// ============================================================================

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
  requiredSkill: 18,
  requiredMinRep: 19,
  requiredMaxRep: 20,
  requiredSourceItems: 21,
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

const ITEM_KEYS = {
  name: 1,
  npcDrops: 2,
  objectDrops: 3,
  itemDrops: 4,
  startQuest: 5,
  questRewards: 6,
  flags: 7,
  foodType: 8,
  itemLevel: 9,
  requiredLevel: 10,
  ammoType: 11,
  class: 12,
  subClass: 13,
  vendors: 14,
  relatedQuests: 15,
};

const NPC_RANKS = {
  NORMAL: 0,
  ELITE: 1,
  RARE_ELITE: 2,
  BOSS: 3,
  RARE: 4,
};

const NPC_FLAGS_CLASSIC = {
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
};

const RACE_IDS = {
  NONE: 0,
  HUMAN: 1,
  ORC: 2,
  DWARF: 4,
  NIGHT_ELF: 8,
  UNDEAD: 16,
  TAUREN: 32,
  GNOME: 64,
  TROLL: 128,
  GOBLIN: 256,
  BLOOD_ELF: 512,
  DRAENEI: 1024,
  WORGEN: 2097152,
  PANDAREN_NEUTRAL: 8388608,
  PANDAREN_ALLIANCE: 16777216,
  PANDAREN_HORDE: 33554432,
  SKYBORNE_ALLIANCE: 4294967296, // 2^32 (WoW: Forever)
  SKYBORNE_HORDE: 8589934592,    // 2^33 (WoW: Forever)
  ALL_ALLIANCE: 1 + 4 + 8 + 64 + 4294967296,
  ALL_HORDE: 2 + 16 + 32 + 128 + 8589934592,
};

const ALLIANCE_RACE_MASK = 1n | 4n | 8n | 64n | 1024n | 2097152n | 16777216n | 4294967296n;
const HORDE_RACE_MASK = 2n | 16n | 32n | 128n | 256n | 512n | 33554432n | 8589934592n;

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
  const exactMap = new Map();

  const add = (rawName, slug, priority = 1, isHero = false) => {
    if (!rawName || !slug || !dossier[slug]) return;
    const k = normalizeModelLookupName(rawName);
    if (!k || k.length < 3 || BLOCKED_3D_NAMES.has(k)) return;
    const prev = exactMap.get(k);
    if (!prev || priority > prev.priority) {
      exactMap.set(k, { slug, priority, isHero });
    }
  };

  for (const [bossId, entry] of Object.entries(boss3DManifest)) {
    const slug = bossIdToSlug.get(bossId);
    if (!slug || !dossier[slug]) continue;
    const prio = PREFERRED_3D_SLUGS.has(slug) ? 2 : 1;
    add(entry.name, slug, prio, false);
    if (entry.name && entry.name.includes('"')) {
      add(entry.name.replace(/"/g, ''), slug, prio, false);
    }
  }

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

  for (const [alias, target] of Object.entries(showcase3DAliases || {})) {
    const entry = showcase3DManifest[target];
    if (!entry || !VALID_3D_SHOWCASE_CATS.has(entry.category)) continue;
    const canon = SHOWCASE_CANONICAL_OVERRIDES[target] || target;
    if (!dossier[canon]) continue;
    add(alias.replace(/-/g, ' '), canon, 2, true);
  }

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
    const stripped = k.replace(HONORIFIC_PREFIX_RE, '');
    if (stripped !== k && stripped.length >= 4 && !BLOCKED_3D_NAMES.has(stripped)) {
      const m = exactMap.get(stripped);
      if (m && (stripped.includes(' ') || m.isHero)) return m.slug;
    }
    return null;
  };
}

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
  const res = await fetch(url, { headers: { 'User-Agent': 'WoWCosmos-QuestExtractor/1.0' } });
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
      if (c === 92) {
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
    i++;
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
      if (c === 43 || (c === 45 && src.charCodeAt(i + 1) !== 45)) {
        const op = c;
        i++;
        const right = parseAtom();
        const a = typeof left === 'number' ? left : 0;
        const b = typeof right === 'number' ? right : 0;
        left = op === 43 ? a + b : a - b;
      } else if (c === 46 && src.charCodeAt(i + 1) === 46) {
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
    i++;
    const arr = [];
    let obj = null;
    let isKeyed = false;

    while (i < len) {
      skipWs();
      if (i >= len) break;
      const c = src.charCodeAt(i);
      if (c === 125) { i++; break; }
      if (c === 44 || c === 59) { i++; continue; }

      if (c === 91 && src.charCodeAt(i + 1) !== 91 && src.charCodeAt(i + 1) !== 61) {
        i++;
        const key = parseExpr();
        skipWs();
        if (src.charCodeAt(i) === 93) i++;
        skipWs();
        if (src.charCodeAt(i) === 61) i++;
        const val = parseExpr();
        if (!isKeyed) {
          isKeyed = true;
          obj = {};
          for (let k = 0; k < arr.length; k++) obj[k + 1] = arr[k];
        }
        if (key != null) obj[key] = val;
      } else {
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
            i++;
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

function parseAreaMapLua(luaText) {
  const map = new Map();
  for (const m of luaText.matchAll(/^\s*\[(\d+)\]\s*=\s*(\d+)/gm)) {
    map.set(Number(m[1]), Number(m[2]));
  }
  return map;
}

function parseZonesEnumLua(luaText) {
  const zones = {};
  for (const m of luaText.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(\d+)\s*,/gm)) {
    zones[m[1]] = Number(m[2]);
  }
  return zones;
}

function makePatchKeyTable(baseKeys) {
  const out = {};
  for (const [name, idx] of Object.entries(baseKeys)) {
    out[name] = idx;
    out[`${name}_add`] = `${idx}_add`;
    out[`${name}_remove`] = `${idx}_remove`;
  }
  return out;
}

function applyPatchLua(luaText, targetMap, baseKeys, env, mode = 'replace') {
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
// WoWCosmos Zone & uiMapID Lookups (matching extract-world-pois.mjs)
// ============================================================================

function extractZoneMapId(z) {
  const art = z.art || '';
  const img = z.image || '';
  const m = art.match(/\/zones\/(\d+)\//) || art.match(/-(\d+)$/) || img.match(/\/(\d+)(?:-explored)?\.(?:webp|jpg)$/);
  return m ? Number(m[1]) : null;
}

function buildPlaceLookups(mapIndexLua) {
  const foreverByUiMap = new Map();
  for (const z of editions.forever.zones) {
    const id = extractZoneMapId(z);
    if (id) foreverByUiMap.set(id, [z.id, id]);
  }

  const classicByUiMap = new Map();
  for (const z of editions.classic.zones) {
    const id = extractZoneMapId(z);
    if (id) classicByUiMap.set(id, [z.id, id]);
  }

  const tbcWrathByUiMap = new Map([...classicByUiMap]);
  for (const [uiId, pair] of Object.entries(TBC_UIMAP_TO_PLACE)) {
    tbcWrathByUiMap.set(Number(uiId), pair);
  }
  for (const [uiId, pair] of Object.entries(NORTHREND_UIMAP_TO_PLACE)) {
    tbcWrathByUiMap.set(Number(uiId), pair);
  }

  const retailValidPlaces = new Set([
    ...editions.retail.zones.map(z => z.id),
    ...editions.retail.regions.map(r => r.id),
    'ghostlands',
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
// Coordinate Thinning, Text Cleanup & Faction Resolution
// ============================================================================

const JUNK_NAME_RE = /^(?:\[DND\]|\[PH\]|\[DEPRECATED\]|<UNUSED>|Unknown$|TEST\b|REUSE\b|Trigger\b|Invisible\b|Doodad\b|World Trigger|Quest Credit)/i;
const JUNK_QUEST_RE = /(?:\[DEPRECATED\]|\[PH\]|<UNUSED>|<NYI>|REUSE|TEST QUEST|DEBUG)/i;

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

function pickPrimaryCoord(coords) {
  if (coords.length <= 1) return coords[0] || null;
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
  return best;
}

function dedupeCoords(coords, minDist = 40, maxCount = 10) {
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

  // Farthest-point sampling to preserve full spatial coverage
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

function packFlatCoords(coords, minDist = 40, maxCount = 10) {
  const thinned = dedupeCoords(coords, minDist, maxCount);
  const flat = [];
  for (const [x, y] of thinned) {
    flat.push(x, y);
  }
  return flat;
}

function cleanObjectivesText(raw, maxLen = 200) {
  if (!raw) return '';
  const parts = Array.isArray(raw) ? raw : [raw];
  let text = parts
    .filter(s => typeof s === 'string' && s.trim().length > 0)
    .map(s => s.trim())
    .join(' ');
  if (!text) return '';
  // Clean WoW quest markup tokens ($B line break, $Gmale:female;, $N/$C/$R)
  text = text
    .replace(/\$[bB]/g, ' ')
    .replace(/\$[gG]([^:;]+):[^;]+;/g, '$1')
    .replace(/\$[nN]/g, 'hero')
    .replace(/\$[cC]/g, 'adventurer')
    .replace(/\$[rR]/g, 'traveler')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxLen) return text;
  const cut = text.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  const trimmed = lastSpace > maxLen * 0.65 ? cut.slice(0, lastSpace) : cut;
  return trimmed.replace(/[,;:\-\s]+$/, '') + '…';
}

function cleanShortLabel(raw, maxLen = 80) {
  if (typeof raw !== 'string') return '';
  let text = raw
    .replace(/\$[bB]/g, ' ')
    .replace(/\$[gG]([^:;]+):[^;]+;/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen - 1).trimEnd() + '…';
}

function normalizeNpcFaction(friendlyToFaction) {
  if (friendlyToFaction === 'A') return 'A';
  if (friendlyToFaction === 'H') return 'H';
  if (friendlyToFaction === 'AH' || friendlyToFaction === 'HA') return 'N';
  return null;
}

function resolveQuestFaction(requiredRaces, starterFaction) {
  const num = Number(requiredRaces);
  if (Number.isFinite(num) && num > 0) {
    const bits = BigInt(Math.trunc(num));
    const hasA = (bits & ALLIANCE_RACE_MASK) !== 0n;
    const hasH = (bits & HORDE_RACE_MASK) !== 0n;
    if (hasA && !hasH) return 'A';
    if (hasH && !hasA) return 'H';
    if (hasA && hasH) return 'N';
  }
  if (starterFaction === 'A' || starterFaction === 'H') return starterFaction;
  return 'N';
}

// ============================================================================
// Quest Shard Builder
// ============================================================================

function buildQuestShard({
  shardId,
  npcMap,
  questMap,
  objectMap,
  itemMap,
  areaToUiMap,
  uiMapToPlace,
  matchModel3D,
  maxObjectives = 6,
  maxObjPoints = 10,
  objMinDist = 40,
  maxDescLen = 200,
}) {
  function mapAreaToPlace(areaId) {
    const uiMapId = areaToUiMap.get(Number(areaId));
    if (!uiMapId) return null;
    return uiMapToPlace.get(uiMapId) || null;
  }

  // Build placeId -> primary mapId lookup
  const placeToMapId = new Map();
  for (const [, [placeId, normMapId]] of uiMapToPlace) {
    if (!placeToMapId.has(placeId)) placeToMapId.set(placeId, normMapId);
  }

  // Pre-index outdoor spawns by zone for all NPCs & Objects + reverse quest-starter/finisher maps
  const npcSpawnsByZone = new Map(); // npcId -> Map<placeId, { mapId, coords }>
  const npcStartsByQuest = new Map(); // questId -> Array<npcId>
  const npcEndsByQuest = new Map(); // questId -> Array<npcId>
  for (const [npcId, npc] of npcMap) {
    const spawns = npc[6];
    if (!spawns || typeof spawns !== 'object' || Array.isArray(spawns)) continue;
    let byPlace = null;
    for (const [areaStr, rawPairs] of Object.entries(spawns)) {
      const mapped = mapAreaToPlace(areaStr);
      if (!mapped) continue;
      const [placeId, normMapId] = mapped;
      const valid = extractValidCoords(rawPairs);
      if (valid.length === 0) continue;
      if (!byPlace) byPlace = new Map();
      let entry = byPlace.get(placeId);
      if (!entry) {
        entry = { mapId: normMapId, coords: [] };
        byPlace.set(placeId, entry);
      }
      for (const c of valid) entry.coords.push(c);
    }
    if (byPlace) {
      npcSpawnsByZone.set(npcId, byPlace);
      if (Array.isArray(npc[9])) {
        for (const qid of npc[9]) {
          const id = Number(qid);
          if (!Number.isFinite(id)) continue;
          let arr = npcStartsByQuest.get(id);
          if (!arr) { arr = []; npcStartsByQuest.set(id, arr); }
          arr.push(npcId);
        }
      }
      if (Array.isArray(npc[10])) {
        for (const qid of npc[10]) {
          const id = Number(qid);
          if (!Number.isFinite(id)) continue;
          let arr = npcEndsByQuest.get(id);
          if (!arr) { arr = []; npcEndsByQuest.set(id, arr); }
          arr.push(npcId);
        }
      }
    }
  }

  const objSpawnsByZone = new Map(); // objId -> Map<placeId, { mapId, coords }>
  const objStartsByQuest = new Map(); // questId -> Array<objId>
  const objEndsByQuest = new Map(); // questId -> Array<objId>
  for (const [objId, obj] of objectMap) {
    const spawns = obj[3];
    if (!spawns || typeof spawns !== 'object' || Array.isArray(spawns)) continue;
    let byPlace = null;
    for (const [areaStr, rawPairs] of Object.entries(spawns)) {
      const mapped = mapAreaToPlace(areaStr);
      if (!mapped) continue;
      const [placeId, normMapId] = mapped;
      const valid = extractValidCoords(rawPairs);
      if (valid.length === 0) continue;
      if (!byPlace) byPlace = new Map();
      let entry = byPlace.get(placeId);
      if (!entry) {
        entry = { mapId: normMapId, coords: [] };
        byPlace.set(placeId, entry);
      }
      for (const c of valid) entry.coords.push(c);
    }
    if (byPlace) {
      objSpawnsByZone.set(objId, byPlace);
      if (Array.isArray(obj[1])) {
        for (const qid of obj[1]) {
          const id = Number(qid);
          if (!Number.isFinite(id)) continue;
          let arr = objStartsByQuest.get(id);
          if (!arr) { arr = []; objStartsByQuest.set(id, arr); }
          arr.push(objId);
        }
      }
      if (Array.isArray(obj[2])) {
        for (const qid of obj[2]) {
          const id = Number(qid);
          if (!Number.isFinite(id)) continue;
          let arr = objEndsByQuest.get(id);
          if (!arr) { arr = []; objEndsByQuest.set(id, arr); }
          arr.push(objId);
        }
      }
    }
  }

  function pickPreferredZone(byPlace, preferredZones) {
    if (!byPlace || byPlace.size === 0) return null;
    for (const pz of preferredZones) {
      if (pz && byPlace.has(pz)) return pz;
    }
    let bestZone = null;
    let bestCount = -1;
    for (const [placeId, entry] of byPlace) {
      const cnt = entry.coords.length;
      if (cnt > bestCount || (cnt === bestCount && bestZone && placeId < bestZone)) {
        bestCount = cnt;
        bestZone = placeId;
      }
    }
    return bestZone;
  }

  function resolveItemDropSpawns(itemId, depth = 0) {
    // Returns Map<placeId, { coords: Array<[x, y]>, sources: Map<name, { count, isNpc }> }>
    const item = itemMap.get(Number(itemId));
    if (!item) return null;
    const byPlace = new Map();

    const addSourceSpawns = (spawnsMap, srcName, isNpc) => {
      if (!spawnsMap || !srcName || JUNK_NAME_RE.test(srcName)) return;
      for (const [placeId, { coords }] of spawnsMap) {
        let entry = byPlace.get(placeId);
        if (!entry) {
          entry = { coords: [], sources: new Map() };
          byPlace.set(placeId, entry);
        }
        for (const c of coords) entry.coords.push(c);
        const prev = entry.sources.get(srcName);
        if (prev) prev.count += coords.length;
        else entry.sources.set(srcName, { count: coords.length, isNpc });
      }
    };

    const npcDrops = Array.isArray(item[1]) ? item[1] : [];
    for (const nid of npcDrops) {
      const sp = npcSpawnsByZone.get(Number(nid));
      if (!sp) continue;
      const npc = npcMap.get(Number(nid));
      const name = npc && typeof npc[0] === 'string' ? npc[0].trim() : '';
      addSourceSpawns(sp, name, true);
    }

    const objDrops = Array.isArray(item[2]) ? item[2] : [];
    for (const oid of objDrops) {
      const sp = objSpawnsByZone.get(Number(oid));
      if (!sp) continue;
      const obj = objectMap.get(Number(oid));
      const name = obj && typeof obj[0] === 'string' ? obj[0].trim() : '';
      addSourceSpawns(sp, name, false);
    }

    // 1-level container drop fallback (itemDrops)
    if (byPlace.size === 0 && depth === 0 && Array.isArray(item[3])) {
      for (const containerId of item[3]) {
        const sub = resolveItemDropSpawns(containerId, 1);
        if (!sub) continue;
        for (const [placeId, data] of sub) {
          let entry = byPlace.get(placeId);
          if (!entry) {
            entry = { coords: [], sources: new Map() };
            byPlace.set(placeId, entry);
          }
          for (const c of data.coords) entry.coords.push(c);
          for (const [sn, sv] of data.sources) {
            const prev = entry.sources.get(sn);
            if (prev) prev.count += sv.count;
            else entry.sources.set(sn, { ...sv });
          }
        }
      }
    }

    // Vendor fallback (only if no mob/object drops exist)
    if (byPlace.size === 0 && Array.isArray(item[13])) {
      for (const vid of item[13]) {
        const sp = npcSpawnsByZone.get(Number(vid));
        if (!sp) continue;
        const npc = npcMap.get(Number(vid));
        const name = npc && typeof npc[0] === 'string' ? npc[0].trim() : '';
        addSourceSpawns(sp, name, true);
      }
    }

    return byPlace.size > 0 ? byPlace : null;
  }

  function resolveEndpoint(endpoint, preferredZones) {
    if (!Array.isArray(endpoint)) return null;
    const creatureIds = Array.isArray(endpoint[0]) ? endpoint[0] : [];
    const objectIds = Array.isArray(endpoint[1]) ? endpoint[1] : [];
    const itemIds = Array.isArray(endpoint[2]) ? endpoint[2] : [];

    // 1. Creature starter/finisher
    let bestNpc = null;
    for (const rawId of creatureIds) {
      const nid = Number(rawId);
      const npc = npcMap.get(nid);
      if (!npc) continue;
      const name = typeof npc[0] === 'string' ? npc[0].trim() : '';
      if (!name || JUNK_NAME_RE.test(name)) continue;
      const byPlace = npcSpawnsByZone.get(nid);
      if (!byPlace || byPlace.size === 0) continue;
      const zoneId = pickPreferredZone(byPlace, preferredZones);
      if (!zoneId) continue;
      const inPreferred = preferredZones.includes(zoneId);
      const entry = byPlace.get(zoneId);
      const coord = pickPrimaryCoord(entry.coords);
      if (!coord) continue;
      const m3d = matchModel3D ? matchModel3D(name) : null;
      const tuple = m3d ? [name, zoneId, coord[0], coord[1], m3d] : [name, zoneId, coord[0], coord[1]];
      const cand = { tuple, zoneId, mapId: entry.mapId, faction: normalizeNpcFaction(npc[12]), inPreferred };
      if (!bestNpc || (cand.inPreferred && !bestNpc.inPreferred)) {
        bestNpc = cand;
        if (cand.inPreferred) break;
      }
    }
    if (bestNpc) return bestNpc;

    // 2. Object starter/finisher
    let bestObj = null;
    for (const rawId of objectIds) {
      const oid = Number(rawId);
      const obj = objectMap.get(oid);
      if (!obj) continue;
      const name = typeof obj[0] === 'string' ? obj[0].trim() : '';
      if (!name || JUNK_NAME_RE.test(name)) continue;
      const byPlace = objSpawnsByZone.get(oid);
      if (!byPlace || byPlace.size === 0) continue;
      const zoneId = pickPreferredZone(byPlace, preferredZones);
      if (!zoneId) continue;
      const inPreferred = preferredZones.includes(zoneId);
      const entry = byPlace.get(zoneId);
      const coord = pickPrimaryCoord(entry.coords);
      if (!coord) continue;
      const tuple = [name, zoneId, coord[0], coord[1]];
      const cand = { tuple, zoneId, mapId: entry.mapId, faction: null, inPreferred };
      if (!bestObj || (cand.inPreferred && !bestObj.inPreferred)) {
        bestObj = cand;
        if (cand.inPreferred) break;
      }
    }
    if (bestObj) return bestObj;

    // 3. Item-started quest fallback
    for (const rawId of itemIds) {
      const iid = Number(rawId);
      const item = itemMap.get(iid);
      if (!item) continue;
      const name = typeof item[0] === 'string' ? item[0].trim() : '';
      if (!name || JUNK_NAME_RE.test(name)) continue;
      const byPlace = resolveItemDropSpawns(iid);
      if (!byPlace) continue;
      const zoneId = pickPreferredZone(byPlace, preferredZones);
      if (!zoneId) continue;
      const entry = byPlace.get(zoneId);
      const coord = pickPrimaryCoord(entry.coords);
      if (!coord) continue;
      const mapId = placeToMapId.get(zoneId) || null;
      return { tuple: [name, zoneId, coord[0], coord[1]], zoneId, mapId, faction: null };
    }

    return null;
  }

  function resolveObjectives(q, preferredZones) {
    const out = [];
    const seenKeys = new Set();

    const pushObj = (obj) => {
      if (out.length >= maxObjectives) return;
      if (!obj || !obj.n || !obj.z || !Array.isArray(obj.p) || obj.p.length < 2) return;
      const key = `${obj.k}|${obj.n}|${obj.z}`;
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      out.push(obj);
    };

    const objectives = Array.isArray(q[9]) ? q[9] : null;
    if (objectives) {
      // 1. creatureObjective: {{creatureId, text, iconFile}, ...}
      const creatures = Array.isArray(objectives[0]) ? objectives[0] : [];
      for (const entry of creatures) {
        if (out.length >= maxObjectives) break;
        if (!Array.isArray(entry)) continue;
        const cid = Number(entry[0]);
        const npc = npcMap.get(cid);
        const byPlace = npcSpawnsByZone.get(cid);
        if (!byPlace || byPlace.size === 0) continue;
        const zoneId = pickPreferredZone(byPlace, preferredZones);
        if (!zoneId) continue;
        const rawName = (npc && typeof npc[0] === 'string' && npc[0].trim())
          || (typeof entry[1] === 'string' ? entry[1].trim() : '');
        if (!rawName || JUNK_NAME_RE.test(rawName)) continue;
        const p = packFlatCoords(byPlace.get(zoneId).coords, objMinDist, maxObjPoints);
        if (p.length < 2) continue;
        const m3d = matchModel3D ? matchModel3D(rawName) : null;
        const rec = { k: 'kill', n: cleanShortLabel(rawName, 70), z: zoneId, p };
        if (m3d) rec.m3d = m3d;
        pushObj(rec);
      }

      // 2. killCreditObjective: {{{creatureId,...}, baseCreatureId, baseText, icon}, ...}
      const killCredits = Array.isArray(objectives[4]) ? objectives[4] : [];
      for (const entry of killCredits) {
        if (out.length >= maxObjectives) break;
        if (!Array.isArray(entry)) continue;
        const idList = Array.isArray(entry[0]) ? entry[0] : [];
        const baseId = Number(entry[1]);
        const baseText = typeof entry[2] === 'string' ? entry[2].trim() : '';
        const allIds = new Set(idList.map(Number).filter(Number.isFinite));
        if (Number.isFinite(baseId) && baseId > 0) allIds.add(baseId);

        const mergedByPlace = new Map();
        let fallbackName = '';
        for (const cid of allIds) {
          const npc = npcMap.get(cid);
          if (!fallbackName && npc && typeof npc[0] === 'string' && npc[0].trim() && !JUNK_NAME_RE.test(npc[0])) {
            fallbackName = npc[0].trim();
          }
          const sp = npcSpawnsByZone.get(cid);
          if (!sp) continue;
          for (const [placeId, { coords }] of sp) {
            let e = mergedByPlace.get(placeId);
            if (!e) {
              e = { coords: [] };
              mergedByPlace.set(placeId, e);
            }
            for (const c of coords) e.coords.push(c);
          }
        }
        if (mergedByPlace.size === 0) continue;
        const zoneId = pickPreferredZone(mergedByPlace, preferredZones);
        if (!zoneId) continue;
        const baseNpc = Number.isFinite(baseId) ? npcMap.get(baseId) : null;
        const baseNpcName = baseNpc && typeof baseNpc[0] === 'string' ? baseNpc[0].trim() : '';
        const name = baseText || baseNpcName || fallbackName;
        if (!name || JUNK_NAME_RE.test(name)) continue;
        const p = packFlatCoords(mergedByPlace.get(zoneId).coords, objMinDist, maxObjPoints);
        if (p.length < 2) continue;
        const m3d = matchModel3D ? (matchModel3D(name) || matchModel3D(baseNpcName) || matchModel3D(fallbackName)) : null;
        const rec = { k: 'kill', n: cleanShortLabel(name, 70), z: zoneId, p };
        if (m3d) rec.m3d = m3d;
        pushObj(rec);
      }

      // 3. objectObjective: {{objectId, text, icon}, ...}
      const objects = Array.isArray(objectives[1]) ? objectives[1] : [];
      for (const entry of objects) {
        if (out.length >= maxObjectives) break;
        if (!Array.isArray(entry)) continue;
        const oid = Number(entry[0]);
        const obj = objectMap.get(oid);
        const byPlace = objSpawnsByZone.get(oid);
        if (!byPlace || byPlace.size === 0) continue;
        const zoneId = pickPreferredZone(byPlace, preferredZones);
        if (!zoneId) continue;
        const rawName = (obj && typeof obj[0] === 'string' && obj[0].trim())
          || (typeof entry[1] === 'string' ? entry[1].trim() : '');
        if (!rawName || JUNK_NAME_RE.test(rawName)) continue;
        const p = packFlatCoords(byPlace.get(zoneId).coords, objMinDist, maxObjPoints);
        if (p.length < 2) continue;
        pushObj({ k: 'obj', n: cleanShortLabel(rawName, 70), z: zoneId, p });
      }

      // 4. itemObjective: {{itemId, text, icon}, ...}
      const items = Array.isArray(objectives[2]) ? objectives[2] : [];
      for (const entry of items) {
        if (out.length >= maxObjectives) break;
        if (!Array.isArray(entry)) continue;
        const iid = Number(entry[0]);
        const item = itemMap.get(iid);
        const byPlace = resolveItemDropSpawns(iid);
        if (!byPlace || byPlace.size === 0) continue;
        const zoneId = pickPreferredZone(byPlace, preferredZones);
        if (!zoneId) continue;
        const rawName = (item && typeof item[0] === 'string' && item[0].trim())
          || (typeof entry[1] === 'string' ? entry[1].trim() : '');
        if (!rawName || JUNK_NAME_RE.test(rawName)) continue;
        const zData = byPlace.get(zoneId);
        const p = packFlatCoords(zData.coords, objMinDist, maxObjPoints);
        if (p.length < 2) continue;

        // Top dropping mob/object in this zone
        let topSrc = null;
        let topCount = -1;
        let topIsNpc = false;
        for (const [sn, sv] of zData.sources) {
          if (sv.count > topCount || (sv.count === topCount && topSrc && sn < topSrc)) {
            topCount = sv.count;
            topSrc = sn;
            topIsNpc = sv.isNpc;
          }
        }
        const rec = { k: 'item', n: cleanShortLabel(rawName, 70), z: zoneId, p };
        if (topSrc && topSrc !== rawName) rec.src = cleanShortLabel(topSrc, 60);
        if (topIsNpc && topSrc && matchModel3D) {
          const m3d = matchModel3D(topSrc);
          if (m3d) rec.m3d = m3d;
        }
        pushObj(rec);
      }
    }

    // 5. triggerEnd: {text, {[areaId] = {coordPair, ...}}}
    const triggerEnd = Array.isArray(q[8]) ? q[8] : null;
    if (triggerEnd && out.length < maxObjectives) {
      const trigText = typeof triggerEnd[0] === 'string' ? triggerEnd[0].trim() : '';
      const areaCoords = triggerEnd[1];
      if (areaCoords && typeof areaCoords === 'object' && !Array.isArray(areaCoords)) {
        const byPlace = new Map();
        for (const [areaStr, rawPairs] of Object.entries(areaCoords)) {
          const mapped = mapAreaToPlace(areaStr);
          if (!mapped) continue;
          const [placeId] = mapped;
          const valid = extractValidCoords(rawPairs);
          if (valid.length === 0) continue;
          let e = byPlace.get(placeId);
          if (!e) {
            e = { coords: [] };
            byPlace.set(placeId, e);
          }
          for (const c of valid) e.coords.push(c);
        }
        if (byPlace.size > 0) {
          const zoneId = pickPreferredZone(byPlace, preferredZones);
          if (zoneId) {
            const p = packFlatCoords(byPlace.get(zoneId).coords, objMinDist, maxObjPoints);
            if (p.length >= 2) {
              pushObj({ k: 'area', n: cleanShortLabel(trigText || 'Explore area', 75), z: zoneId, p });
            }
          }
        }
      }
    }

    // 6. Fallback: requiredSourceItems if quest has no other objectives yet
    if (out.length === 0 && Array.isArray(q[20])) {
      for (const rawId of q[20]) {
        if (out.length >= maxObjectives) break;
        const iid = Number(rawId);
        const item = itemMap.get(iid);
        const byPlace = resolveItemDropSpawns(iid);
        if (!byPlace) continue;
        const zoneId = pickPreferredZone(byPlace, preferredZones);
        if (!zoneId) continue;
        const rawName = item && typeof item[0] === 'string' ? item[0].trim() : '';
        if (!rawName || JUNK_NAME_RE.test(rawName)) continue;
        const zData = byPlace.get(zoneId);
        const p = packFlatCoords(zData.coords, objMinDist, maxObjPoints);
        if (p.length < 2) continue;
        let topSrc = null;
        let topCount = -1;
        let topIsNpc = false;
        for (const [sn, sv] of zData.sources) {
          if (sv.count > topCount) {
            topCount = sv.count;
            topSrc = sn;
            topIsNpc = sv.isNpc;
          }
        }
        const rec = { k: 'item', n: cleanShortLabel(rawName, 70), z: zoneId, p };
        if (topSrc && topSrc !== rawName) rec.src = cleanShortLabel(topSrc, 60);
        if (topIsNpc && topSrc && matchModel3D) {
          const m3d = matchModel3D(topSrc);
          if (m3d) rec.m3d = m3d;
        }
        pushObj(rec);
      }
    }

    return out;
  }

  // Process all quests deterministically by numeric questId
  const quests = {};
  const sortedIds = [...questMap.keys()].sort((a, b) => a - b);

  let withObjectives = 0;
  let totalObjectives = 0;
  const objKindCounts = { kill: 0, obj: 0, item: 0, area: 0 };
  let m3dMatches = 0;
  const m3dSlugs = new Set();
  const zoneQuestCounts = new Map();

  for (const qid of sortedIds) {
    const q = questMap.get(qid);
    if (!q) continue;
    const name = typeof q[0] === 'string' ? q[0].trim() : '';
    if (!name || JUNK_QUEST_RE.test(name)) continue;

    // 1. Determine candidate primary zone from zoneOrSort (if > 0 and outdoor)
    const zoneOrSort = Number(q[16]) || 0;
    const mappedSort = zoneOrSort > 0 ? mapAreaToPlace(zoneOrSort) : null;
    const sortZone = mappedSort ? mappedSort[0] : null;
    const sortMapId = mappedSort ? mappedSort[1] : null;

    // 2. Resolve starter & finisher (with reverse NPC/Object questStarts/questEnds fallback)
    const startPrefs = sortZone ? [sortZone] : [];
    const starter = resolveEndpoint(q[1], startPrefs)
      || resolveEndpoint([npcStartsByQuest.get(qid) || null, objStartsByQuest.get(qid) || null], startPrefs);
    if (!starter) continue; // Exclude removed / unobtainable / instance-only-start quests

    const finisherPrefs = [sortZone, starter.zoneId].filter(Boolean);
    const finisher = resolveEndpoint(q[2], finisherPrefs)
      || resolveEndpoint([npcEndsByQuest.get(qid) || null, objEndsByQuest.get(qid) || null], finisherPrefs);

    // 3. Resolve objectives
    const objPrefs = [sortZone, starter.zoneId, finisher?.zoneId].filter(Boolean);
    const objs = resolveObjectives(q, objPrefs);

    // 4. Determine final primary zoneId & mapId
    const primaryZone = sortZone || starter.zoneId || finisher?.zoneId || objs[0]?.z || null;
    if (!primaryZone) continue;
    const primaryMapId = (primaryZone === sortZone && sortMapId)
      || (primaryZone === starter.zoneId && starter.mapId)
      || (primaryZone === finisher?.zoneId && finisher?.mapId)
      || placeToMapId.get(primaryZone)
      || null;
    if (!primaryMapId) continue;

    const reqLvl = Math.max(0, Number(q[3]) || 0);
    const rawQLvl = Number(q[4]) || 0;
    const qLvl = rawQLvl > 0 ? rawQLvl : reqLvl;
    const faction = resolveQuestFaction(q[5], starter?.faction || finisher?.faction || null);
    const desc = cleanObjectivesText(q[7], maxDescLen);

    const record = {
      n: name,
      l: qLvl,
    };
    if (reqLvl > 0 && reqLvl !== qLvl) record.r = reqLvl;
    record.f = faction;
    record.z = primaryZone;
    record.m = primaryMapId;
    if (desc) record.d = desc;
    if (starter) record.s = starter.tuple;
    if (finisher) {
      const sameAsStarter = starter
        && starter.tuple.length === finisher.tuple.length
        && starter.tuple.every((v, idx) => v === finisher.tuple[idx]);
      if (!sameAsStarter) record.e = finisher.tuple;
    }
    if (objs.length > 0) {
      record.o = objs;
      withObjectives++;
      totalObjectives += objs.length;
      for (const o of objs) {
        objKindCounts[o.k] = (objKindCounts[o.k] || 0) + 1;
        if (o.m3d) {
          m3dMatches++;
          m3dSlugs.add(o.m3d);
        }
      }
    }
    if (record.s && record.s[4]) {
      m3dMatches++;
      m3dSlugs.add(record.s[4]);
    }
    if (record.e && record.e[4]) {
      m3dMatches++;
      m3dSlugs.add(record.e[4]);
    }

    quests[String(qid)] = record;
    zoneQuestCounts.set(primaryZone, (zoneQuestCounts.get(primaryZone) || 0) + 1);
  }

  const count = Object.keys(quests).length;
  return {
    payload: {
      shard: shardId,
      count,
      quests,
    },
    stats: {
      count,
      withObjectives,
      objCoveragePct: count > 0 ? ((withObjectives / count) * 100).toFixed(1) : '0.0',
      totalObjectives,
      objKindCounts,
      m3dMatches,
      uniqueM3dSlugs: m3dSlugs.size,
      zoneCount: zoneQuestCounts.size,
      zoneQuestCounts,
    },
  };
}

// ============================================================================
// Main Pipeline
// ============================================================================

async function main() {
  console.log('Fetching QuestieDB datasets & zone mappings for Quest Dossiers...');
  const t0 = Date.now();

  const [
    mapIndexLua,
    zonesEnumLua,
    foreverAreaLua,
    classicAreaLua,
    mopAreaLua,
    // Forever DB + Forever delta-base / traces / fixes (including Item patches!)
    foreverNpcLua,
    foreverQuestLua,
    foreverObjectLua,
    foreverItemLua,
    foreverBaseNpcLua,
    foreverBaseQuestLua,
    foreverBaseObjectLua,
    foreverBaseItemLua,
    foreverNpcTracesLua,
    foreverQuestTracesLua,
    foreverObjectTracesLua,
    foreverItemTracesLua,
    foreverNpcFixesLua,
    foreverQuestFixesLua,
    foreverObjectFixesLua,
    foreverItemFixesLua,
    // Classic Era DB
    classicNpcLua,
    classicQuestLua,
    classicObjectLua,
    classicItemLua,
    // Wotlk DB (TBC + Wrath)
    wotlkNpcLua,
    wotlkQuestLua,
    wotlkObjectLua,
    wotlkItemLua,
    // MoP DB (Cata + MoP / Retail)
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
    fetchQuestieFile('src/corrections/Forever/generated/foreverBaseItem.lua'),
    fetchQuestieFile('src/corrections/Forever/traces/foreverNpcTraces.lua'),
    fetchQuestieFile('src/corrections/Forever/traces/foreverQuestTraces.lua'),
    fetchQuestieFile('src/corrections/Forever/traces/foreverObjectTraces.lua'),
    fetchQuestieFile('src/corrections/Forever/traces/foreverItemTraces.lua'),
    fetchQuestieFile('src/corrections/Forever/foreverNPCFixes.lua'),
    fetchQuestieFile('src/corrections/Forever/foreverQuestFixes.lua'),
    fetchQuestieFile('src/corrections/Forever/foreverObjectFixes.lua'),
    fetchQuestieFile('src/corrections/Forever/foreverItemFixes.lua'),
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
    itemKeys: makePatchKeyTable(ITEM_KEYS),
    zoneIDs,
    npcRanks: NPC_RANKS,
    npcFlags: NPC_FLAGS_CLASSIC,
    raceIDs: RACE_IDS,
    classIDs: {},
    itemClasses: {},
    sortKeys: {},
    phases: {},
    waypointPresets: {},
  };

  // --- 1. WoW: Forever ---
  console.log('Building WoW: Forever Quest Dossiers...');
  const foreverNpcs = parseQuestieDbLua(foreverNpcLua);
  const foreverQuests = parseQuestieDbLua(foreverQuestLua);
  const foreverObjects = parseQuestieDbLua(foreverObjectLua);
  const foreverItems = parseQuestieDbLua(foreverItemLua);

  applyPatchLua(foreverBaseNpcLua, foreverNpcs, NPC_KEYS, patchEnv, 'merge-spawns');
  applyPatchLua(foreverNpcTracesLua, foreverNpcs, NPC_KEYS, patchEnv, 'merge-spawns');
  applyPatchLua(foreverNpcFixesLua, foreverNpcs, NPC_KEYS, patchEnv, 'replace');

  applyPatchLua(foreverBaseQuestLua, foreverQuests, QUEST_KEYS, patchEnv, 'replace');
  applyPatchLua(foreverQuestTracesLua, foreverQuests, QUEST_KEYS, patchEnv, 'replace');
  applyPatchLua(foreverQuestFixesLua, foreverQuests, QUEST_KEYS, patchEnv, 'replace');

  applyPatchLua(foreverBaseObjectLua, foreverObjects, OBJECT_KEYS, patchEnv, 'merge-spawns');
  applyPatchLua(foreverObjectTracesLua, foreverObjects, OBJECT_KEYS, patchEnv, 'merge-spawns');
  applyPatchLua(foreverObjectFixesLua, foreverObjects, OBJECT_KEYS, patchEnv, 'replace');

  applyPatchLua(foreverBaseItemLua, foreverItems, ITEM_KEYS, patchEnv, 'replace');
  applyPatchLua(foreverItemTracesLua, foreverItems, ITEM_KEYS, patchEnv, 'replace');
  applyPatchLua(foreverItemFixesLua, foreverItems, ITEM_KEYS, patchEnv, 'replace');

  const foreverRes = buildQuestShard({
    shardId: 'forever',
    npcMap: foreverNpcs,
    questMap: foreverQuests,
    objectMap: foreverObjects,
    itemMap: foreverItems,
    areaToUiMap: foreverAreaMap,
    uiMapToPlace: foreverByUiMap,
    matchModel3D,
  });

  // --- 2. Classic Era ---
  console.log('Building Classic Era Quest Dossiers...');
  const classicRes = buildQuestShard({
    shardId: 'classic',
    npcMap: parseQuestieDbLua(classicNpcLua),
    questMap: parseQuestieDbLua(classicQuestLua),
    objectMap: parseQuestieDbLua(classicObjectLua),
    itemMap: parseQuestieDbLua(classicItemLua),
    areaToUiMap: classicAreaMap,
    uiMapToPlace: classicByUiMap,
    matchModel3D,
  });

  // --- 3. TBC & Wrath of the Lich King ---
  console.log('Building TBC & Wrath Quest Dossiers...');
  const tbcWrathRes = buildQuestShard({
    shardId: 'tbc-wrath',
    npcMap: parseQuestieDbLua(wotlkNpcLua),
    questMap: parseQuestieDbLua(wotlkQuestLua),
    objectMap: parseQuestieDbLua(wotlkObjectLua),
    itemMap: parseQuestieDbLua(wotlkItemLua),
    areaToUiMap: classicAreaMap,
    uiMapToPlace: tbcWrathByUiMap,
    matchModel3D,
  });

  // --- 4. Retail (Cataclysm & Pandaria+) ---
  console.log('Building Retail (Cata + MoP) Quest Dossiers...');
  const retailRes = buildQuestShard({
    shardId: 'retail',
    npcMap: parseQuestieDbLua(mopNpcLua),
    questMap: parseQuestieDbLua(mopQuestLua),
    objectMap: parseQuestieDbLua(mopObjectLua),
    itemMap: parseQuestieDbLua(mopItemLua),
    areaToUiMap: mopAreaMap,
    uiMapToPlace: retailByUiMap,
    matchModel3D,
  });

  await mkdir(OUT_DIR, { recursive: true });
  const outputs = [
    ['quests-forever.json', foreverRes],
    ['quests-classic.json', classicRes],
    ['quests-tbc-wrath.json', tbcWrathRes],
    ['quests-retail.json', retailRes],
  ];

  console.log('\n=== Quest Dossier Output Summary ===');
  for (const [file, { payload, stats }] of outputs) {
    const json = JSON.stringify(payload);
    const gz = gzipSync(json);
    await writeFile(new URL(file, OUT_DIR), json);
    console.log(
      `Wrote src/gathering/${file.padEnd(22)} ${(json.length / 1024).toFixed(1).padStart(7)} KB raw | ` +
      `${(gz.length / 1024).toFixed(1).padStart(6)} KB gz | ${String(stats.count).padStart(5)} quests | ` +
      `${String(stats.zoneCount).padStart(3)} zones | obj: ${stats.withObjectives} (${stats.objCoveragePct}%) | ` +
      `m3d: ${stats.m3dMatches} (${stats.uniqueM3dSlugs} unique)`
    );
    console.log(`  objective kinds: ${JSON.stringify(stats.objKindCounts)}`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
