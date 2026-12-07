/**
 * Great Dark Beyond — Daily Cosmic Sortie, Orbital Descent & Leaderboard Client
 * Dependency-free ES module powering deterministic daily sorties, arcade scoring,
 * verified 1-to-1 WoWCosmos Atlas Orbital Descent routes, and Cloudflare KV
 * leaderboard sync with graceful localStorage offline fallback.
 */

import { STAR_SYSTEMS, PLAYABLE_SHIPS } from './cosmos-data.js';

const CLIENT_ID_STORAGE_KEY = 'wowcosmos-lb-client-id-v1';
const CALLSIGN_STORAGE_KEY = 'wowcosmos-lb-callsign-v1';
const LOCAL_SCORES_STORAGE_KEY = 'wowcosmos-space-sortie-scores-v1';
const DEFAULT_LEADERBOARD_ENDPOINT = '/api/leaderboard';
const DEFAULT_TIMEOUT_MS = 4000;
const MAX_LOCAL_ENTRIES = 50;
const SORTIE_EPOCH_UTC_MS = Date.UTC(2026, 0, 1);
const MS_PER_DAY = 86400000;
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_RE = /^[a-z0-9-]+$/;

let memoryClientId = '';
let memoryCallsign = '';
let memoryLocalScores = [];

// ── Verified 1-to-1 Canonical Atlas Routes for All 61 Celestial Bodies ──
export const CORE_ATLAS_FLIGHT_WORLDS = new Set([
  'azeroth',
  'outland',
  'draenor',
  'mardum',
  'argus',
]);

// Every planetary body, moon, shattered realm, and citadel in STAR_SYSTEMS supports
// seamless No Man's Sky-style Orbital Descent <-> Atmospheric Flight <-> Orbital Ascent!
export const ATMOSPHERIC_FLIGHT_WORLDS = new Set(
  STAR_SYSTEMS.flatMap(sys => (sys.bodies || []).map(body => body.id)),
);

export const ORBITAL_DESCENT_ROUTES = Object.freeze({
  // 1. Azeroth System
  azeroth: '/midnight/',
  'white-lady': '/midnight/worlds/moons/',
  'blue-child': '/midnight/worlds/moons/',
  'dalaran-spire': '/legion/broken-isles/',
  'vindicaar-beacon': '/legion/argus/',

  // 2. Outland & Twisting Nether
  outland: '/burning-crusade/outland/',
  'tempest-keep-citadel': '/burning-crusade/outland/',
  'netherlight-temple': '/legion/netherlight-temple/',
  xandros: '/warlords-of-draenor/xandros/',
  'kruul-domain': '/midnight/worlds/unnamed-kruul-domain/',

  // 3. Argus Sector
  argus: '/legion/argus/',
  'invasion-aurinor': '/legion/invasion-aurinor/',
  'invasion-cengar': '/legion/invasion-cengar/',
  'invasion-bonich': '/legion/invasion-bonich/',
  'invasion-naigtal': '/legion/invasion-naigtal/',
  'invasion-sangua': '/legion/invasion-sangua/',
  'invasion-val': '/legion/invasion-val/',

  // 4. Seat of the Pantheon
  'seat-of-the-pantheon': '/legion/seat-of-the-pantheon/',
  pantheon: '/legion/seat-of-the-pantheon/',
  elunaria: '/legion/elunaria/',
  'elarian-sanctuary': '/midnight/worlds/elarian-sanctuary/',
  nihilam: '/midnight/worlds/nihilam/',

  // 5. Draenor System
  draenor: '/warlords-of-draenor/draenor/',
  'pale-lady': '/midnight/worlds/pale-lady/',
  'draenor-dark-moon': '/midnight/worlds/draenor-small-moon/',
  shargel: '/midnight/worlds/shargel/',

  // 6. Mardum Warfront
  mardum: '/legion/mardum/',
  'fel-hammer-citadel': '/legion/mardum/',
  niskara: '/legion/niskara/',
  'dreadscar-rift': '/legion/dreadscar-rift/',
  tarratus: '/midnight/worlds/tarratus/',

  // 7. Nathreza & Demon Realms
  nathreza: '/midnight/worlds/nathreza/',
  xoroth: '/midnight/worlds/xoroth/',
  xerrath: '/midnight/worlds/xerrath/',
  rancora: '/midnight/worlds/rancora/',
  'shadowgore-citadel': '/midnight/worlds/shadowgore-citadel/',

  // 8. K'aresh & Void Horizon
  karesh: '/midnight/karesh/',
  'telogrus-rift': '/legion/telogrus-rift/',
  predacea: '/midnight/predacea/',
  'void-prison-world': '/midnight/worlds/unnamed-legion-prison-world/',

  // 9. Sargeras's Cleaved Expanse
  'cleaved-world': '/midnight/worlds/unnamed-corrupted-world/',
  frachtorn: '/midnight/worlds/frachtorn/',
  'aldrachi-world': '/midnight/worlds/unnamed-aldrachi-world/',
  'first-legion-world': '/midnight/worlds/unnamed-first-legion-world/',

  // 10. Graveyard of Fallen Worlds
  'illidan-red-ocean': '/midnight/worlds/illidan-red-ocean-world/',
  centralis: '/midnight/worlds/centralis/',
  'murmur-world': '/midnight/worlds/unnamed-murmur-world/',
  'goremaw-world': '/midnight/worlds/unnamed-goremaw-world/',
  'illidan-cemetery': '/midnight/worlds/illidan-cemetery-world/',
  'illidan-buried-towers': '/midnight/worlds/illidan-buried-towers-world/',

  // 11. Elune's Distant Worlds
  fyzandi: '/midnight/worlds/fyzandi/',
  karkora: '/midnight/worlds/karkora/',
  'aliothe-world': '/midnight/worlds/unnamed-aliothe-world/',
  'khaliiq-world': '/midnight/worlds/unnamed-khaliiq-world/',
  'iriktu-world': '/midnight/worlds/unnamed-iriktu-world/',

  // 12. Consortium Trade Frontier
  fanlindeskor: '/midnight/worlds/fanlindeskor/',
  nashabor: '/midnight/worlds/nashabor/',
  navane: '/midnight/worlds/navane/',
  kerxan: '/midnight/worlds/kerxan/',
  absolarn: '/midnight/worlds/absolarn/',
  ruvaraad: '/midnight/worlds/ruvaraad/',
  kareth: '/midnight/worlds/kareth/',
});

// ── Featured Warfront Rotation Pool (mapped to canonical cosmos-data.js IDs) ──
const WARFRONT_SORTIE_POOL = [
  {
    systemId: 'argus-system',
    primaryBodyId: 'argus',
    titles: [
      'Argus Orbital Siege',
      'Antoran Vanguard Strike',
      'Burning Throne Interdiction',
    ],
    ships: ['the-vindicaar', 'the-xenedar', 'micronax'],
  },
  {
    systemId: 'void-reach',
    primaryBodyId: 'karesh',
    titles: [
      "K'aresh Void Collapse",
      'Void Horizon Containment',
      'Shattered Ethereal Gauntlet',
    ],
    ships: ['the-exodar', 'tempest-keep', 'the-genedar'],
  },
  {
    systemId: 'mardum-front',
    primaryBodyId: 'mardum',
    titles: [
      'Mardum Fel Interception',
      'Shattered Abyss Assault',
      'Illidari Vanguard Sweep',
    ],
    ships: ['the-fel-hammer', 'immortal-squadron-fighter', 'the-vindicaar'],
  },
  {
    systemId: 'azeroth-system',
    primaryBodyId: 'azeroth',
    titles: [
      'Azeroth Orbital Defense',
      'Prime World-Soul Perimeter',
      'Twin Moons Interception',
    ],
    ships: ['the-vindicaar', 'the-genedar', 'micronax'],
  },
  {
    systemId: 'outland-nether',
    primaryBodyId: 'outland',
    titles: [
      'Outland Nether Gauntlet',
      'Netherstorm Vortex Run',
      'Tempest Keep Counterstrike',
    ],
    ships: ['tempest-keep', 'the-exodar', 'immortal-squadron-fighter'],
  },
  {
    systemId: 'draenor-system',
    primaryBodyId: 'draenor',
    titles: [
      'Draenor Iron Blockade',
      "Oshu'gun Orbital Recon",
      'Savage Frontier Sortie',
    ],
    ships: ['the-genedar', 'the-fel-hammer', 'the-xenedar'],
  },
];

// ── Deterministic PRNG (FNV-1a 32-bit + Mulberry32) ─────────────────────
function fnv1a32(str) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(val, min, max) {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function sanitizeCallsignLocal(raw) {
  let str = String(raw ?? '');
  str = str.replace(/<[^>]*>/g, '');
  str = str.replace(/[<>]/g, '');
  str = str.replace(/[\u0000-\u001F\u007F-\u009F]/g, '');
  str = str.replace(/\s+/g, ' ').trim();
  if (str.length > 24) str = str.slice(0, 24).trim();
  return str;
}

function normalizeShipSlug(shipId) {
  const clean = String(shipId ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '');
  if (!clean || clean.length > 32 || !SLUG_RE.test(clean)) return 'all';
  return clean;
}

function formatDurationClock(sec) {
  const total = Math.max(0, Math.round(Number(sec) || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function getSafeStorage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function generateClientUuid() {
  try {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
  } catch {
    // Fall back to pseudo-random ID
  }
  const rand = () => Math.random().toString(36).slice(2, 10);
  return `wc-${Date.now().toString(36)}-${rand()}-${rand()}`;
}

// ── Date & Daily Sortie Generator ───────────────────────────────────────

/**
 * Returns the canonical UTC date key `'YYYY-MM-DD'`.
 */
export function getUtcDateKey(date = new Date()) {
  if (typeof date === 'string' && DATE_KEY_RE.test(date.trim())) {
    return date.trim();
  }
  const d = date instanceof Date ? date : new Date(date);
  const valid = Number.isFinite(d.getTime()) ? d : new Date();
  const y = valid.getUTCFullYear();
  const m = String(valid.getUTCMonth() + 1).padStart(2, '0');
  const day = String(valid.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function computeSortieNumber(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utcMs = Date.UTC(y, (m || 1) - 1, d || 1);
  const deltaDays = Math.floor((utcMs - SORTIE_EPOCH_UTC_MS) / MS_PER_DAY);
  return Math.max(1, deltaDays + 1);
}

/**
 * Deterministically generates the Daily Cosmic Sortie for a given UTC date.
 */
export function getDailySortie(date = new Date()) {
  const dateKey = getUtcDateKey(date);
  const sortieNumber = computeSortieNumber(dateKey);
  const seed = fnv1a32(`wowcosmos-daily-sortie:${dateKey}`);
  const rng = mulberry32(seed);

  const systemMap = new Map(STAR_SYSTEMS.map((s) => [s.id, s]));
  const shipMap = new Map(PLAYABLE_SHIPS.map((s) => [s.id, s]));

  const availablePool = WARFRONT_SORTIE_POOL.filter((entry) => systemMap.has(entry.systemId));
  const pool = availablePool.length > 0 ? availablePool : WARFRONT_SORTIE_POOL;

  // Clean daily rotation through the 6 warfronts without back-to-back repeats
  const warfrontIdx = ((sortieNumber - 1) % pool.length + pool.length) % pool.length;
  const warfront = pool[warfrontIdx];

  const system = systemMap.get(warfront.systemId) || STAR_SYSTEMS[0];
  const targetBody =
    system.bodies.find((b) => b.id === warfront.primaryBodyId) ||
    system.bodies[0] || { id: warfront.primaryBodyId, name: system.name };

  const title = warfront.titles[Math.floor(rng() * warfront.titles.length)] || warfront.titles[0];

  const validShips = warfront.ships.map((id) => shipMap.get(id)).filter(Boolean);
  const shipPool = validShips.length > 0 ? validShips : PLAYABLE_SHIPS;
  const recommendedShip = shipPool[Math.floor(rng() * shipPool.length)] || PLAYABLE_SHIPS[0];

  // Clean 5-second increments between 120s and 165s inclusive (10 steps: 120..165)
  const parTimeSec = 120 + Math.floor(rng() * 10) * 5;
  const relicTarget = 2;
  const killTarget = 6;
  const bossRequired = true;

  const subtitle = `Scan ${targetBody.name}, recover ${relicTarget} Cosmic Relics, and defeat the Sector Capital Boss or clear ${killTarget} hostiles.`;

  const objectives = [
    {
      id: 'scan',
      label: `Scan ${targetBody.name}`,
      scanTargetBodyId: targetBody.id,
      scanTargetName: targetBody.name,
      target: 1,
    },
    {
      id: 'relics',
      label: `Recover ${relicTarget} Cosmic Relics`,
      target: relicTarget,
    },
    {
      id: 'combat',
      label: `Defeat Sector Capital Boss or clear ${killTarget} hostiles`,
      bossRequired,
      killTarget,
    },
  ];

  return {
    dateKey,
    sortieNumber,
    title,
    subtitle,
    systemId: system.id,
    systemName: system.name,
    targetBodyId: targetBody.id,
    targetBodyName: targetBody.name,
    scanTargetBodyId: targetBody.id,
    scanTargetName: targetBody.name,
    recommendedShipId: recommendedShip.id,
    recommendedShipName: recommendedShip.name,
    parTimeSec,
    relicTarget,
    killTarget,
    bossRequired,
    objectives,
  };
}

// ── Arcade Sortie Scoring ───────────────────────────────────────────────

/**
 * Calculates a transparent arcade score breakdown and scaling rank title.
 */
export function calculateSortieScore({
  elapsedSec = 0,
  parTimeSec = 135,
  kills = 0,
  bossDefeated = false,
  scanned = 0,
  relics = 0,
  hullPct = 1,
  bonusPoints = 0,
} = {}) {
  const safeKills = Math.max(0, Math.round(Number(kills) || 0));
  const safeScanned = Math.max(0, Math.round(Number(scanned) || 0));
  const safeRelics = Math.max(0, Math.round(Number(relics) || 0));
  const safeHullPct = clamp(hullPct, 0, 1);
  const safePar = Math.max(0, Number(parTimeSec) || 0);
  const safeElapsed = Math.max(0, Number(elapsedSec) || 0);
  const safeBonus = Math.max(0, Math.round(Number(bonusPoints) || 0));

  const breakdown = {
    kills: safeKills * 150,
    boss: bossDefeated ? 2500 : 0,
    scans: safeScanned * 350,
    relics: safeRelics * 400,
    hull: Math.round(safeHullPct * 1200),
    speed: Math.max(0, Math.round((safePar - safeElapsed) * 25)),
    bonus: safeBonus,
  };

  const total =
    breakdown.kills +
    breakdown.boss +
    breakdown.scans +
    breakdown.relics +
    breakdown.hull +
    breakdown.speed +
    breakdown.bonus;

  let rankTitle = 'Astral Scout';
  if (total >= 7500) {
    rankTitle = 'Titanforged Ace';
  } else if (total >= 5500) {
    rankTitle = 'Grand Artificer';
  } else if (total >= 3500) {
    rankTitle = 'Starlight Vanguard';
  } else if (total >= 1800) {
    rankTitle = 'Void Navigator';
  }

  return {
    total,
    rankTitle,
    breakdown,
  };
}

// ── Local Player Identity Helpers ───────────────────────────────────────

/**
 * Returns a persistent anonymous UUID stored in localStorage.
 */
export function getOrCreateClientId() {
  if (memoryClientId) return memoryClientId;
  const storage = getSafeStorage();
  if (storage) {
    try {
      const existing = storage.getItem(CLIENT_ID_STORAGE_KEY);
      if (existing && existing.trim().length >= 8) {
        memoryClientId = existing.trim();
        return memoryClientId;
      }
      const created = generateClientUuid();
      storage.setItem(CLIENT_ID_STORAGE_KEY, created);
      memoryClientId = created;
      return memoryClientId;
    } catch {
      // Ignore storage errors
    }
  }
  memoryClientId = generateClientUuid();
  return memoryClientId;
}

/**
 * Reads the player's saved callsign safely from localStorage.
 */
export function getPlayerCallsign(fallback = '') {
  const storage = getSafeStorage();
  if (storage) {
    try {
      const stored = storage.getItem(CALLSIGN_STORAGE_KEY);
      const cleaned = sanitizeCallsignLocal(stored);
      if (cleaned) {
        memoryCallsign = cleaned;
        return cleaned;
      }
    } catch {
      // Ignore storage errors
    }
  }
  return memoryCallsign || fallback;
}

/**
 * Persists the player's sanitized callsign safely in localStorage.
 */
export function setPlayerCallsign(name) {
  const cleaned = sanitizeCallsignLocal(name);
  if (!cleaned) return '';
  memoryCallsign = cleaned;
  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.setItem(CALLSIGN_STORAGE_KEY, cleaned);
    } catch {
      // Ignore storage errors
    }
  }
  return cleaned;
}

// ── Local Offline Leaderboard Cache ─────────────────────────────────────

function readLocalScores() {
  const storage = getSafeStorage();
  if (storage) {
    try {
      const raw = storage.getItem(LOCAL_SCORES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          memoryLocalScores = parsed;
          return parsed;
        }
      }
    } catch {
      // Fall back to in-memory cache
    }
  }
  return [...memoryLocalScores];
}

function writeLocalScores(entries) {
  const trimmed = [...entries]
    .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0))
    .slice(0, MAX_LOCAL_ENTRIES);
  memoryLocalScores = trimmed;
  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.setItem(LOCAL_SCORES_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore quota / privacy errors
    }
  }
  return trimmed;
}

function localEntryKey(entry) {
  return `${entry.mode || 'daily'}|${entry.dateKey || 'all'}|${entry.variant || 'all'}|${entry.difficulty || 'standard'}`;
}

function upsertLocalScore(newEntry) {
  const current = readLocalScores();
  const key = localEntryKey(newEntry);
  const idx = current.findIndex((item) => localEntryKey(item) === key);
  let improved = true;
  let winning = newEntry;

  if (idx >= 0) {
    const existing = current[idx];
    if ((Number(newEntry.score) || 0) >= (Number(existing.score) || 0)) {
      current[idx] = newEntry;
    } else {
      improved = false;
      winning = existing;
      if (newEntry.callsign && newEntry.callsign !== existing.callsign) {
        existing.callsign = newEntry.callsign;
        current[idx] = existing;
      }
    }
  } else {
    current.push(newEntry);
  }

  const saved = writeLocalScores(current);
  return { entries: saved, winning, improved };
}

function filterAndSortEntries(entries, { mode, dateKey, variant, difficulty, limit }) {
  const filtered = entries.filter((entry) => {
    if (variant && variant !== 'all' && entry.variant !== variant) return false;
    if (mode && mode !== 'all' && entry.mode !== mode) return false;
    if (difficulty && difficulty !== 'all' && entry.difficulty !== difficulty) return false;
    if (mode === 'daily' && dateKey && dateKey !== 'all' && entry.dateKey !== dateKey) return false;
    return true;
  });

  filtered.sort((a, b) => {
    const scoreDiff = (Number(b.score) || 0) - (Number(a.score) || 0);
    if (scoreDiff !== 0) return scoreDiff;
    const accDiff = (Number(b.accuracy) || 0) - (Number(a.accuracy) || 0);
    if (accDiff !== 0) return accDiff;
    const streakDiff = (Number(b.bestStreak) || 0) - (Number(a.bestStreak) || 0);
    if (streakDiff !== 0) return streakDiff;
    return String(a.submittedAt || '').localeCompare(String(b.submittedAt || ''));
  });

  return {
    total: filtered.length,
    entries: filtered.slice(0, Math.max(1, Math.floor(Number(limit) || 15))),
  };
}

function mergeRemoteAndLocal(remoteEntries, localEntries, filterOpts) {
  const merged = [...remoteEntries];
  const localFiltered = filterAndSortEntries(localEntries, {
    ...filterOpts,
    limit: MAX_LOCAL_ENTRIES,
  }).entries;

  for (const local of localFiltered) {
    const alreadyPresent = merged.some(
      (r) =>
        (r.isSelf && r.mode === local.mode && r.variant === local.variant && (r.dateKey === local.dateKey || filterOpts.mode !== 'daily')) ||
        (r.callsign === local.callsign && Number(r.score) === Number(local.score) && r.variant === local.variant),
    );
    if (!alreadyPresent) {
      merged.push(local);
    }
  }

  return filterAndSortEntries(merged, filterOpts);
}

async function fetchWithTimeout(url, init, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timerId = 0;
  if (controller && timeoutMs > 0) {
    timerId = setTimeout(() => controller.abort(), timeoutMs);
  }
  try {
    return await fetch(url, {
      ...init,
      signal: controller ? controller.signal : undefined,
    });
  } finally {
    if (timerId) clearTimeout(timerId);
  }
}

// ── Space Sim Global Leaderboard Client ─────────────────────────────────

/**
 * Fetches space-sim leaderboard from `/api/leaderboard` and merges/falls back
 * cleanly to local cached scores if offline. Never throws.
 */
export async function fetchSpaceLeaderboard({
  mode = 'daily',
  dateKey,
  limit = 15,
  variant = 'all',
  difficulty = 'all',
  endpoint = DEFAULT_LEADERBOARD_ENDPOINT,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const resolvedMode = mode || 'daily';
  const resolvedDateKey =
    dateKey || (resolvedMode === 'daily' ? getUtcDateKey() : 'all');
  const resolvedLimit = Math.max(1, Math.min(50, Math.floor(Number(limit) || 15)));
  const localScores = readLocalScores();
  const filterOpts = {
    mode: resolvedMode,
    dateKey: resolvedDateKey,
    variant,
    difficulty,
    limit: resolvedLimit,
  };

  if (typeof fetch !== 'function') {
    const localResult = filterAndSortEntries(localScores, filterOpts);
    return {
      ok: false,
      offline: true,
      entries: localResult.entries,
      total: localResult.total,
      scope: 'local',
      mode: resolvedMode,
      dateKey: resolvedDateKey,
    };
  }

  try {
    const params = new URLSearchParams();
    params.set('game', 'space-sim');
    params.set('mode', resolvedMode);
    params.set('dateKey', resolvedDateKey);
    if (variant) params.set('variant', variant);
    if (difficulty) params.set('difficulty', difficulty);
    params.set('limit', String(resolvedLimit));
    const clientId = getOrCreateClientId();
    if (clientId) params.set('clientId', clientId);

    const res = await fetchWithTimeout(
      `${endpoint}?${params.toString()}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      },
      timeoutMs,
    );

    if (!res || !res.ok) {
      const localResult = filterAndSortEntries(localScores, filterOpts);
      return {
        ok: false,
        offline: true,
        entries: localResult.entries,
        total: localResult.total,
        scope: 'local',
        mode: resolvedMode,
        dateKey: resolvedDateKey,
      };
    }

    const data = await res.json();
    if (!data?.ok || data?.offline) {
      const localResult = filterAndSortEntries(localScores, filterOpts);
      return {
        ok: false,
        offline: true,
        entries: localResult.entries,
        total: localResult.total,
        scope: 'local',
        mode: resolvedMode,
        dateKey: resolvedDateKey,
      };
    }

    const remoteEntries = Array.isArray(data.entries) ? data.entries : [];
    const merged = mergeRemoteAndLocal(remoteEntries, localScores, filterOpts);

    return {
      ok: true,
      offline: false,
      entries: merged.entries,
      total: Math.max(Number(data.total) || 0, merged.total),
      scope: typeof data.scope === 'string' ? data.scope : '',
      mode: resolvedMode,
      dateKey: resolvedDateKey,
    };
  } catch {
    const localResult = filterAndSortEntries(localScores, filterOpts);
    return {
      ok: false,
      offline: true,
      entries: localResult.entries,
      total: localResult.total,
      scope: 'local',
      mode: resolvedMode,
      dateKey: resolvedDateKey,
    };
  }
}

/**
 * Submits a Space Sim sortie/combat score to `/api/leaderboard` and caches
 * local personal bests in localStorage. Never throws.
 */
export async function submitSpaceScore({
  callsign,
  shipId = 'the-vindicaar',
  score = 0,
  elapsedSec = 0,
  kills = 0,
  rankTitle = '',
  mode = 'daily',
  dateKey,
  difficulty = 'standard',
  maxScore,
  accuracy,
  endpoint = DEFAULT_LEADERBOARD_ENDPOINT,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const resolvedMode = mode || 'daily';
  const resolvedDateKey = getUtcDateKey(dateKey || new Date());
  const cleanCallsign =
    sanitizeCallsignLocal(callsign) ||
    getPlayerCallsign('Starlight Pilot');
  if (sanitizeCallsignLocal(callsign)) {
    setPlayerCallsign(cleanCallsign);
  }

  const shipSlug = normalizeShipSlug(shipId);
  const cleanScore = Math.max(0, Math.min(150000, Math.round(Number(score) || 0)));
  const cleanKills = Math.max(0, Math.min(500, Math.round(Number(kills) || 0)));
  const cleanElapsed = Math.max(0, Math.round(Number(elapsedSec) || 0));
  const cleanRankTitle = sanitizeCallsignLocal(rankTitle) || String(rankTitle || '').trim().slice(0, 48);
  const clientId = getOrCreateClientId();
  const submittedAt = new Date().toISOString();

  const localEntry = {
    id: `local-${resolvedMode}-${resolvedDateKey}-${shipSlug}`,
    game: 'space-sim',
    callsign: cleanCallsign,
    variant: shipSlug,
    shipId: shipSlug,
    mode: resolvedMode,
    difficulty,
    score: cleanScore,
    maxScore: Number.isFinite(Number(maxScore)) ? Math.max(0, Math.round(Number(maxScore))) : 0,
    accuracy: Number.isFinite(Number(accuracy)) ? clamp(accuracy, 0, 100) : 0,
    bestStreak: cleanKills,
    kills: cleanKills,
    elapsedSec: cleanElapsed,
    rankTitle: cleanRankTitle,
    dateKey: resolvedDateKey,
    submittedAt,
    isSelf: true,
  };

  const localSaved = upsertLocalScore(localEntry);
  const localView = filterAndSortEntries(localSaved.entries, {
    mode: resolvedMode,
    dateKey: resolvedDateKey,
    variant: 'all',
    difficulty: 'all',
    limit: 15,
  });
  const localRankIdx = localView.entries.findIndex(
    (e) => localEntryKey(e) === localEntryKey(localEntry),
  );
  const localRank = localRankIdx >= 0 ? localRankIdx + 1 : null;

  if (typeof fetch !== 'function') {
    return {
      ok: false,
      offline: true,
      rank: localRank,
      entries: localView.entries,
      entry: localSaved.winning,
      improved: localSaved.improved,
      total: localView.total,
      scope: 'local',
      localBest: localSaved.winning,
    };
  }

  try {
    const payload = {
      game: 'space-sim',
      callsign: cleanCallsign,
      variant: shipSlug,
      mode: resolvedMode,
      difficulty,
      score: cleanScore,
      bestStreak: cleanKills,
      rankTitle: cleanRankTitle,
      dateKey: resolvedDateKey,
      clientId,
    };
    if (Number.isFinite(Number(maxScore))) {
      payload.maxScore = Math.max(0, Math.round(Number(maxScore)));
    }
    if (Number.isFinite(Number(accuracy))) {
      payload.accuracy = clamp(accuracy, 0, 100);
    }

    const res = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      },
      timeoutMs,
    );

    if (!res || !res.ok) {
      let errorMsg = '';
      try {
        const errData = await res.json();
        errorMsg = errData?.error || '';
      } catch {
        // Ignore parse failure
      }
      return {
        ok: false,
        offline: !res || res.status === 503 || res.status === 404,
        rank: localRank,
        entries: localView.entries,
        entry: localSaved.winning,
        improved: localSaved.improved,
        total: localView.total,
        scope: 'local',
        localBest: localSaved.winning,
        error: errorMsg,
      };
    }

    const data = await res.json();
    if (!data?.ok || data?.offline) {
      return {
        ok: false,
        offline: true,
        rank: localRank,
        entries: localView.entries,
        entry: localSaved.winning,
        improved: localSaved.improved,
        total: localView.total,
        scope: 'local',
        localBest: localSaved.winning,
      };
    }

    return {
      ok: true,
      offline: false,
      rank: Number.isFinite(data.rank) ? data.rank : localRank,
      entries: Array.isArray(data.entries) ? data.entries : localView.entries,
      entry: data.entry || localSaved.winning,
      improved: Boolean(data.improved),
      total: Number(data.total) || localView.total,
      scope: typeof data.scope === 'string' ? data.scope : '',
      localBest: localSaved.winning,
    };
  } catch {
    return {
      ok: false,
      offline: true,
      rank: localRank,
      entries: localView.entries,
      entry: localSaved.winning,
      improved: localSaved.improved,
      total: localView.total,
      scope: 'local',
      localBest: localSaved.winning,
    };
  }
}

// ── Shareable Sortie Card Formatter ─────────────────────────────────────

/**
 * Formats a clean, compact shareable text card for X / Discord clipboard copy.
 */
export function formatSortieShareText(sortie = {}, result = {}) {
  const num = sortie.sortieNumber ? `#${sortie.sortieNumber}` : '';
  const dateTag = sortie.dateKey ? ` (${sortie.dateKey})` : '';
  const title = sortie.title || 'Cosmic Sortie';
  const sector = sortie.systemName || 'Great Dark Beyond';

  const scoreVal = Number.isFinite(Number(result.total))
    ? Math.round(Number(result.total))
    : Math.round(Number(result.score) || 0);
  const rankTitle = result.rankTitle || calculateSortieScore(result).rankTitle;

  const stats = [];
  if (Number.isFinite(Number(result.elapsedSec))) {
    const clock = formatDurationClock(result.elapsedSec);
    const par = sortie.parTimeSec ? ` (Par ${formatDurationClock(sortie.parTimeSec)})` : '';
    stats.push(`Time: ${clock}${par}`);
  }
  if (Number.isFinite(Number(result.kills))) {
    stats.push(`Kills: ${Math.max(0, Math.round(Number(result.kills)))}`);
  }
  if (Number.isFinite(Number(result.relics))) {
    const relicGoal = sortie.relicTarget || 2;
    stats.push(`Relics: ${Math.max(0, Math.round(Number(result.relics)))}/${relicGoal}`);
  }
  if (result.bossDefeated) {
    stats.push('Capital Boss: Defeated');
  }

  const lines = [
    `Great Dark Beyond — Daily Sortie ${num}${dateTag}`.replace(/\s+/g, ' ').trim(),
    `${title} · ${sector}`,
    `Score: ${scoreVal.toLocaleString('en-US')} pts · ${rankTitle}`,
  ];

  if (stats.length > 0) {
    lines.push(stats.join(' · '));
  }

  if (result.shipName) {
    const rankStr = Number.isFinite(Number(result.rank)) && result.rank > 0
      ? ` · Global Rank #${result.rank}`
      : '';
    lines.push(`Vessel: ${result.shipName}${rankStr}`);
  } else if (Number.isFinite(Number(result.rank)) && result.rank > 0) {
    lines.push(`Global Rank: #${result.rank}`);
  }

  lines.push('https://wowcosmos.com/space/');
  return lines.join('\n');
}

// ── Orbital Descent & Exact Canonical Atlas Deep-Link Resolver ──────────

function normalizeLocalePrefix(locale) {
  const clean = String(locale || '').trim().toLowerCase();
  if (!clean || clean === 'en') return '';
  if (/^[a-z]{2}(?:-[a-z0-9]{2,4})?$/.test(clean)) {
    return `/${clean}`;
  }
  return '';
}

function applyLocalePrefix(path, localePrefix) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (!localePrefix) return normalized;
  if (normalized === localePrefix || normalized.startsWith(`${localePrefix}/`)) {
    return normalized;
  }
  return `${localePrefix}${normalized}`;
}

/**
 * Maps any celestial body (`{ id, name, systemId, atlasHref }` or bodyId string)
 * to its exact canonical WoWCosmos Atlas route and optional atmospheric flight URL.
 */
export function getOrbitalDescentRoute(body, locale = 'en', { shipId = '', systemId = '', cameraMode = '' } = {}) {
  const localePrefix = normalizeLocalePrefix(locale);
  const bodyObj = typeof body === 'string' ? { id: body } : (body || {});
  const id = String(bodyObj.id || '').trim().toLowerCase();
  const displayName = String(bodyObj.name || '').trim();

  const mappedPath = id ? ORBITAL_DESCENT_ROUTES[id] || '' : '';
  const customHref =
    typeof bodyObj.atlasHref === 'string' && bodyObj.atlasHref.trim().startsWith('/')
      ? bodyObj.atlasHref.trim()
      : '';

  const basePath = mappedPath || customHref || '/midnight/worlds/';
  const atlasUrl = applyLocalePrefix(basePath, localePrefix);
  const isCoreAtlasWorld = CORE_ATLAS_FLIGHT_WORLDS.has(id);
  const supportsAtmosphericFlight = Boolean(id && (ATMOSPHERIC_FLIGHT_WORLDS.has(id) || mappedPath || customHref));
  const canDescend = Boolean(supportsAtmosphericFlight || mappedPath || customHref);

  const cleanShipId = String(shipId || '').trim();
  const cleanSystemId = String(systemId || bodyObj.systemId || '').trim();
  const cleanCam = String(cameraMode || '').trim().toLowerCase();
  let flightUrl = null;
  if (supportsAtmosphericFlight) {
    // Core Atlas worlds boot directly on their canonical CASC globe/crust route;
    // all other cosmic worlds/moons/citadels boot cleanly on the lightweight Atlas host
    // so Flight Mode opens immediately into true-3D planetary flight with zero Worlds-UI overhead.
    const flightHostUrl = isCoreAtlasWorld
      ? atlasUrl
      : applyLocalePrefix('/midnight/', localePrefix);
    let query = `flight=1&entry=orbital&body=${encodeURIComponent(id)}`;
    if (cleanShipId) query += `&ship=${encodeURIComponent(cleanShipId)}`;
    if (cleanSystemId) query += `&system=${encodeURIComponent(cleanSystemId)}`;
    if (cleanCam === 'first' || cleanCam === 'third') query += `&cam=${encodeURIComponent(cleanCam)}`;
    flightUrl = `${flightHostUrl}?${query}`;
  }

  let label = 'Explore Great Dark Beyond Atlas';
  if (supportsAtmosphericFlight) {
    label = displayName ? `Descend to ${displayName}` : 'Orbital Descent';
  } else if (canDescend) {
    label = displayName ? `Explore ${displayName} in Atlas` : 'Explore in Atlas';
  }

  return {
    atlasUrl,
    flightUrl,
    label,
    canDescend,
    supportsAtmosphericFlight,
  };
}
