/**
 * Who's That Raid Boss?! — Live Jackbox-Style Party Mode Server
 *
 * Architecture (zero external npm dependencies, 0 LEADERBOARD KV reads/writes):
 *   1. Cloudflare Workers SQLite Durable Objects (`BossQuizPartyRoom` + `BossQuizPartyDirectory`)
 *      with Hibernatable WebSockets (`ctx.acceptWebSocket`), SQLite hibernation persistence,
 *      DO `alarm()` round timers, and O(N log N) hoisted broadcasts for 100–500 concurrent players.
 *   2. Local / Test In-Memory Engine (`handleBossQuizPartyRequest`) running the exact same
 *      authoritative `PartyRoomEngine` and `PartyDirectoryEngine` over HTTP JSON so `node serve.js`
 *      and `node --test` work out-of-the-box without requiring Wrangler.
 */

import {
  ALL_HEROES,
  ALL_RAID_BOSSES,
  BOSS_QUIZ_DIFFICULTIES,
  EXPANSION_LABELS,
  SHOWCASE_WORLD_BOSSES,
  buildBattlePetPool,
  buildQuestionChoices,
  buildWorldBossPool,
  computeRankTier,
  maxPossibleScore,
  scoreBossAnswer,
  selectRoundBosses,
  silhouetteYawTwist,
} from '../src/boss-quiz-logic.js';
import {
  CATALOG_SHARDS_BASE_URL,
  catalogShardsManifest,
} from '../src/catalog-shards-manifest.js';

export const PARTY_API_PREFIX = '/api/boss-quiz-party';

export const PARTY_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const PARTY_CODE_LENGTH = 5;
export const PARTY_MAX_PLAYERS_HARD_CAP = 500;
export const PARTY_MAX_TOTAL_CONNECTIONS = 600;
export const PARTY_DEFAULT_MAX_PLAYERS = 100;
export const PARTY_ALLOWED_MAX_PLAYERS = Object.freeze([16, 40, 100, 250, 500]);
export const PARTY_ALLOWED_ROUNDS = Object.freeze([5, 10, 15, 20]);
export const PARTY_ALLOWED_VARIANTS = Object.freeze(['raid-boss', 'world-boss', 'hero', 'battle-pet', 'mixed']);
export const PARTY_ALLOWED_DIFFICULTIES = Object.freeze(['easy', 'medium', 'hard', 'insane']);
export const PARTY_ALLOWED_AUTO_ADVANCE = Object.freeze([0, 6, 8, 12]);

const MAX_BODY_BYTES = 16 * 1024;
const CATALOG_FETCH_TIMEOUT_MS = 6500;
const ROOM_IDLE_TTL_MS = 30 * 60 * 1000;
const LOBBY_ROSTER_PREVIEW_LIMIT = 60;
const LEADERBOARD_TOP_LIMIT = 15;
const MAX_LOCAL_ROOMS = 128;
const MAX_DIRECTORY_ROOMS = 500;
const LOBBY_BROADCAST_THROTTLE_MS = 450;
const DIRECTORY_SYNC_THROTTLE_MS = 3000;

const STREAMER_SAFE_PREFIXES = [
  'Murloc', 'Frost', 'Shadow', 'Fel', 'Arcane', 'Bronze', 'Runic', 'Storm',
  'Cinder', 'Lunar', 'Titan', 'Void', 'Astral', 'Emerald', 'Searing', 'Silver',
  'Crimson', 'Valiant', 'Dusk', 'Dawn', 'Iron', 'Golden', 'Blight', 'Nether',
];
const STREAMER_SAFE_NOUNS = [
  'Raider', 'Mage', 'Paladin', 'Warden', 'Drifter', 'Hunter', 'Shaman', 'Knight',
  'Druid', 'Rogue', 'Warlock', 'Monk', 'Evoker', 'Priest', 'Warrior', 'Scout',
  'Vanguard', 'Keeper', 'Oracle', 'Slayer', 'Seeker', 'Champion', 'Stalker', 'Herald',
];

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders },
  });
}

// ── STRICT INPUT SANITIZATION & TOKEN HELPERS ──────────────────────────────

export function sanitizePartyText(raw, { maxLen = 28, fallback = '' } = {}) {
  let str = String(raw ?? '');
  str = str.replace(/<script\b[\s\S]*?<\/script>/gi, ' ');
  str = str.replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
  str = str.replace(/<[^>]*>/g, '');
  str = str.replace(/[<>]/g, '');
  str = str.replace(/[\u0000-\u001F\u007F-\u009F\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '');
  str = str.replace(/\s+/g, ' ').trim();
  if (str.length > maxLen) str = Array.from(str).slice(0, maxLen).join('').trim();
  return str || fallback;
}

export function sanitizePlayerName(raw) {
  return sanitizePartyText(raw, { maxLen: 22, fallback: '' });
}

export function sanitizeRoomName(raw, hostName = 'Host') {
  const cleaned = sanitizePartyText(raw, { maxLen: 40, fallback: '' });
  return cleaned || `${hostName}'s Raid Party`;
}

export function normalizePartyCode(raw) {
  const cleaned = String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
  return cleaned.length >= 4 && cleaned.length <= 8 ? cleaned : '';
}

export function generatePartyCode() {
  const bytes = new Uint8Array(PARTY_CODE_LENGTH);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let code = '';
  for (let i = 0; i < PARTY_CODE_LENGTH; i += 1) {
    code += PARTY_CODE_ALPHABET[bytes[i] % PARTY_CODE_ALPHABET.length];
  }
  return code;
}

function validRequestId(value) {
  return typeof value === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
    ? value.toLowerCase()
    : null;
}

async function roomCodeForRequest(requestId) {
  // Every retry targets the same room object, while the full ID remains
  // private to the creating browser and is required to recover host access.
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(requestId));
  return Array.from(new Uint8Array(digest, 0, PARTY_CODE_LENGTH),
    (byte) => PARTY_CODE_ALPHABET[byte % PARTY_CODE_ALPHABET.length]).join('');
}

function generateSecretToken(prefix = 't') {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return `${prefix}_${hex}`;
}

export function generateStreamerSafeName(existingNames = new Set()) {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const p = STREAMER_SAFE_PREFIXES[Math.floor(Math.random() * STREAMER_SAFE_PREFIXES.length)];
    const n = STREAMER_SAFE_NOUNS[Math.floor(Math.random() * STREAMER_SAFE_NOUNS.length)];
    const num = 10 + Math.floor(Math.random() * 89);
    const candidate = `${p}${n}#${num}`;
    if (!existingNames.has(candidate.toLowerCase())) return candidate;
  }
  return `Raider#${1000 + Math.floor(Math.random() * 8999)}`;
}

function clampChoice(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

function normalizeSettings(raw = {}, hostName = 'Host') {
  const variant = clampChoice(String(raw.variant || 'raid-boss').toLowerCase(), PARTY_ALLOWED_VARIANTS, 'raid-boss');
  const difficulty = clampChoice(String(raw.difficulty || 'medium').toLowerCase(), PARTY_ALLOWED_DIFFICULTIES, 'medium');
  const totalRounds = clampChoice(Number(raw.totalRounds), PARTY_ALLOWED_ROUNDS, 10);
  const requestedMax = Number(raw.maxPlayers);
  const maxPlayers = PARTY_ALLOWED_MAX_PLAYERS.includes(requestedMax)
    ? requestedMax
    : Math.max(2, Math.min(PARTY_MAX_PLAYERS_HARD_CAP, Number.isFinite(requestedMax) && requestedMax > 0 ? Math.floor(requestedMax) : PARTY_DEFAULT_MAX_PLAYERS));
  const visibility = raw.visibility === 'public' ? 'public' : 'private';
  const autoAdvanceSec = clampChoice(Number(raw.autoAdvanceSec), PARTY_ALLOWED_AUTO_ADVANCE, 8);
  const hostPlays = raw.hostPlays !== false;
  const streamerSafeNames = raw.streamerSafeNames === true;
  const allowLateSpectators = raw.allowLateSpectators !== false;
  const roomName = sanitizeRoomName(raw.roomName, hostName);
  return {
    roomName,
    visibility,
    variant,
    difficulty,
    totalRounds,
    maxPlayers,
    hostPlays,
    streamerSafeNames,
    allowLateSpectators,
    autoAdvanceSec,
  };
}

// ── CATALOG SHARD POOL LOADER (CACHED IN ISOLATE MEMORY, 0 KV CALLS) ───────

const shardPoolCache = new Map();

async function fetchCatalogShardEntries(shardId, customLoader) {
  if (!shardId) return null;
  if (shardPoolCache.has(shardId)) return shardPoolCache.get(shardId);

  if (typeof customLoader === 'function') {
    const loaded = await customLoader(shardId);
    if (loaded && Object.keys(loaded).length) {
      shardPoolCache.set(shardId, loaded);
      return loaded;
    }
  }

  const meta = catalogShardsManifest?.[shardId];
  if (!meta?.file || typeof fetch !== 'function') return null;

  const baseUrl = String(CATALOG_SHARDS_BASE_URL || 'https://models.wowcosmos.com').replace(/\/$/, '');
  const ver = meta.generatedAt ? `?v=${encodeURIComponent(meta.generatedAt)}` : '';
  const url = `${baseUrl}/${meta.file.replace(/^\//, '')}${ver}`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(CATALOG_FETCH_TIMEOUT_MS) });
    if (!res.ok) return null;
    const json = await res.json();
    const entries = json?.entries || null;
    if (entries && Object.keys(entries).length) shardPoolCache.set(shardId, entries);
    return entries;
  } catch {
    return null;
  }
}

export async function resolveVariantPool(variant, { shardLoader } = {}) {
  if (variant === 'raid-boss') return ALL_RAID_BOSSES;
  if (variant === 'hero') return ALL_HEROES;
  if (variant === 'world-boss') {
    const entries = await fetchCatalogShardEntries('world-bosses', shardLoader);
    return entries ? buildWorldBossPool(entries) : SHOWCASE_WORLD_BOSSES;
  }
  if (variant === 'battle-pet') {
    const entries = await fetchCatalogShardEntries('pets', shardLoader);
    return buildBattlePetPool(entries);
  }
  if (variant === 'mixed') {
    const wbEntries = await fetchCatalogShardEntries('world-bosses', shardLoader);
    const wbPool = wbEntries ? buildWorldBossPool(wbEntries) : SHOWCASE_WORLD_BOSSES;
    return [...ALL_RAID_BOSSES, ...ALL_HEROES, ...wbPool];
  }
  return ALL_RAID_BOSSES;
}

function serializeRoundTargetForClient(item, variantId, difficultyId, roundIndex, seed) {
  const diff = BOSS_QUIZ_DIFFICULTIES[difficultyId] || BOSS_QUIZ_DIFFICULTIES.medium;
  const yawTwist = silhouetteYawTwist(difficultyId, item.id ?? roundIndex, seed);
  const payload = {
    id: item.id,
    slug: item.slug || '',
    variant: item.variant || (variantId === 'mixed' ? 'raid-boss' : variantId),
    sizeClass: item.sizeClass || 'large',
    humanoid: Boolean(item.humanoid),
    glbFile: item.glbFile || '',
    shardId: item.shardId || null,
    showExpansionHint: Boolean(diff.showExpansionHint),
    yawTwist,
  };
  // Only expose expansion hint during question phase on Easy (where hints are intended)
  if (diff.showExpansionHint) {
    payload.expansion = item.expansion || 'classic';
    payload.expansionLabel = EXPANSION_LABELS[item.expansion] || item.expansion || 'Azeroth';
  }
  return payload;
}

// ── MARIO PARTY-STYLE SUPERLATIVE & SHAME AWARDS ───────────────────────────

export function computePartyAwards(ranked = [], totalRounds = 1) {
  if (!Array.isArray(ranked) || ranked.length === 0) return [];
  const rounds = Math.max(1, Number(totalRounds) || 1);
  const awards = [];
  let speedDemonId = null;
  let galaxySnailId = null;

  const accPct = (p) => Math.round(((p.correctCount || 0) / rounds) * 100);

  // 1. Speed Demon — Fastest & Most Accurate
  const accurateCandidates = ranked.filter(
    (p) => (p.correctCount || 0) >= Math.max(1, Math.ceil(rounds * 0.4)) && p.avgCorrectSpeedSec != null,
  );
  if (accurateCandidates.length) {
    const speedDemon = [...accurateCandidates].sort((a, b) => {
      const aAcc = (a.correctCount || 0) / rounds;
      const bAcc = (b.correctCount || 0) / rounds;
      const aScore = aAcc * 100 - (a.avgCorrectSpeedSec || 99) * 4.5;
      const bScore = bAcc * 100 - (b.avgCorrectSpeedSec || 99) * 4.5;
      return bScore - aScore;
    })[0];
    speedDemonId = speedDemon.id;
    awards.push({
      id: 'speed-demon',
      category: 'glory',
      emoji: '⚡',
      title: 'Speed Demon',
      subtitle: 'Fastest & Most Accurate',
      playerId: speedDemon.id,
      playerName: speedDemon.name,
      stat: `${accPct(speedDemon)}% right · ${speedDemon.avgCorrectSpeedSec.toFixed(1)}s avg`,
      quip: 'Locked in before the silhouette even finished loading!',
    });
  }

  // 2. Galaxy Brain Snail — Slowest & Most Accurate (only with 2+ accurate players so solo doesn't win both!)
  if (accurateCandidates.length >= 2) {
    const remaining = accurateCandidates.filter((p) => p.id !== speedDemonId);
    const maxAcc = Math.max(...remaining.map((p) => (p.correctCount || 0) / rounds));
    const topBand = remaining.filter((p) => ((p.correctCount || 0) / rounds) >= maxAcc - 0.25);
    const snail = [...topBand].sort((a, b) => (b.avgCorrectSpeedSec || 0) - (a.avgCorrectSpeedSec || 0))[0];
    if (snail) {
      galaxySnailId = snail.id;
      awards.push({
        id: 'galaxy-snail',
        category: 'funny',
        emoji: '🐢',
        title: 'Galaxy Brain Snail',
        subtitle: 'Slowest & Most Accurate',
        playerId: snail.id,
        playerName: snail.name,
        stat: `${accPct(snail)}% right · ${snail.avgCorrectSpeedSec.toFixed(1)}s avg`,
        quip: 'Took their sweet time inspecting every pixel — still nailed it!',
      });
    }
  }

  // 3. Bloodlust Active — Longest Correct Streak (when >= 3)
  const streakCandidates = ranked.filter((p) => (p.bestStreak || 0) >= 3);
  if (streakCandidates.length) {
    const streaker = [...streakCandidates].sort((a, b) => (b.bestStreak - a.bestStreak) || (b.score - a.score))[0];
    awards.push({
      id: 'hot-streak',
      category: 'glory',
      emoji: '🔥',
      title: 'Bloodlust Active',
      subtitle: 'Longest Correct Streak',
      playerId: streaker.id,
      playerName: streaker.name,
      stat: `x${streaker.bestStreak} streak · ${streaker.score.toLocaleString('en-US')} pts`,
      quip: 'Pure Cutting Edge lore mastery on full display!',
    });
  }

  // 4. Leeroy Jenkins Award (Shame) — Fastest & Most Wrong
  const wrongClickers = ranked.filter((p) => (p.wrongAnsweredCount || 0) >= 1 && p.avgWrongSpeedSec != null);
  if (wrongClickers.length) {
    const leeroy = [...wrongClickers].sort((a, b) => {
      const aScore = (a.wrongAnsweredCount || 0) * 18 - (a.avgWrongSpeedSec || 25) * 3.5;
      const bScore = (b.wrongAnsweredCount || 0) * 18 - (b.avgWrongSpeedSec || 25) * 3.5;
      return bScore - aScore;
    })[0];
    awards.push({
      id: 'leeroy-jenkins',
      category: 'shame',
      emoji: '💩',
      title: 'Leeroy Jenkins Award',
      subtitle: 'Fastest & Most Wrong',
      playerId: leeroy.id,
      playerName: leeroy.name,
      stat: `${leeroy.wrongAnsweredCount} wrong in ${leeroy.avgWrongSpeedSec.toFixed(1)}s avg`,
      quip: 'Clicked first, thought never — at least they have chicken!',
    });
  }

  // 5. AFK at the Summoning Stone (Shame) — Slowest Responder / Most Timeouts
  const slowPool = ranked.filter(
    (p) => ((p.timedOutCount || 0) > 0) || ((p.answeredCount || 0) > 0 && (p.avgSpeedSec || 0) >= 6 && p.id !== galaxySnailId),
  );
  if (slowPool.length >= 1 && ranked.length >= 2) {
    const slowest = [...slowPool].sort((a, b) => {
      const aMetric = (a.timedOutCount || 0) * 30 + (a.avgSpeedSec || 0);
      const bMetric = (b.timedOutCount || 0) * 30 + (b.avgSpeedSec || 0);
      return bMetric - aMetric;
    })[0];
    if (slowest) {
      let statText;
      if ((slowest.timedOutCount || 0) > 0 && (slowest.answeredCount || 0) === 0) {
        statText = `${slowest.timedOutCount} timeout${slowest.timedOutCount === 1 ? '' : 's'} · AFK all match`;
      } else if ((slowest.timedOutCount || 0) > 0) {
        statText = `${slowest.timedOutCount} timeout${slowest.timedOutCount === 1 ? '' : 's'} · ${slowest.avgSpeedSec.toFixed(1)}s avg`;
      } else {
        statText = `${slowest.avgSpeedSec.toFixed(1)}s avg speed`;
      }
      awards.push({
        id: 'afk-summon',
        category: 'shame',
        emoji: '🐌',
        title: 'AFK at Summoning Stone',
        subtitle: 'Slowest Responder',
        playerId: slowest.id,
        playerName: slowest.name,
        stat: statText,
        quip: 'Still waiting on a warlock closet while the boss pulled!',
      });
    }
  }

  // 6. Standing in Fire (Shame Last Place) — Most Wrong / Bottom of Leaderboard
  const bottomPlayer = ranked[ranked.length - 1];
  const mostWrong = [...ranked].sort((a, b) => ((b.wrongCount || 0) - (a.wrongCount || 0)) || (a.score - b.score))[0];
  const shameTarget = (bottomPlayer && (bottomPlayer.wrongCount || 0) > 0) ? bottomPlayer : mostWrong;
  if (shameTarget && (shameTarget.wrongCount || 0) > 0) {
    awards.push({
      id: 'standing-in-fire',
      category: 'shame',
      emoji: '💩',
      title: 'Standing in Fire',
      subtitle: ranked.length >= 2 ? 'Shame Last Place · Most Wrong' : 'Most Missed Bosses',
      playerId: shameTarget.id,
      playerName: shameTarget.name,
      stat: `${shameTarget.wrongCount}/${rounds} missed · #${shameTarget.rank} place`,
      quip: 'Even the healers gave up trying to save this raid run!',
    });
  }

  return awards;
}

// ── AUTHORITATIVE PARTY ROOM ENGINE ────────────────────────────────────────

export class PartyRoomEngine {
  constructor(code, { onBroadcast, onScheduleAlarm, onDirectorySync, shardLoader } = {}) {
    this.code = code;
    this.onBroadcast = onBroadcast || (() => {});
    this.onScheduleAlarm = onScheduleAlarm || (() => {});
    this.onDirectorySync = onDirectorySync || (() => {});
    this.shardLoader = shardLoader || null;

    this.createdAt = 0;
    this.createRequestId = null;
    this.lastActivityAt = 0;
    this.status = 'empty'; // 'empty' | 'lobby' | 'question' | 'reveal' | 'podium' | 'closed'
    this.locked = false;

    this.hostPlayerId = '';
    this.hostToken = '';
    this.hostName = '';
    this.settings = null;

    /** @type {Map<string, object>} */
    this.players = new Map();
    /** @type {Set<string>} */
    this.kickedIds = new Set();

    // Active match state
    this.matchNumber = 0;
    this.seed = 0;
    this.rounds = [];
    this.roundIndex = -1;
    this.roundStartedAt = 0;
    this.roundEndsAt = 0;
    this.revealEndsAt = 0;
    this.previousLeaderId = '';
    this.previousLeaderName = '';
    this.lastLeaderBanner = null;
    this.roundAnswers = new Map();
    this.lastProgressBroadcastAt = 0;
    this.lastLobbyBroadcastAt = 0;
    this.lastDirectorySyncAt = 0;
    this.directoryVersion = 0;
    this.pendingAlarmAt = 0;
    this.pendingStart = null;
  }

  serialize() {
    return {
      code: this.code,
      createdAt: this.createdAt,
      createRequestId: this.createRequestId,
      lastActivityAt: this.lastActivityAt,
      directoryVersion: this.directoryVersion,
      status: this.status,
      locked: this.locked,
      hostPlayerId: this.hostPlayerId,
      hostToken: this.hostToken,
      hostName: this.hostName,
      settings: this.settings,
      players: Array.from(this.players.values()),
      kickedIds: Array.from(this.kickedIds),
      matchNumber: this.matchNumber,
      seed: this.seed,
      rounds: this.rounds.map((r) => ({
        targetMeta: {
          name: r.target.name,
          groupName: r.target.groupName || '',
          expansion: r.target.expansion || 'classic',
        },
        targetClient: r.targetClient,
        correctChoiceId: r.correctChoiceId,
        choices: r.choices,
        timerSec: r.timerSec,
      })),
      roundIndex: this.roundIndex,
      roundStartedAt: this.roundStartedAt,
      roundEndsAt: this.roundEndsAt,
      revealEndsAt: this.revealEndsAt,
      previousLeaderId: this.previousLeaderId,
      previousLeaderName: this.previousLeaderName,
      lastLeaderBanner: this.lastLeaderBanner,
      roundAnswers: Array.from(this.roundAnswers.entries()),
    };
  }

  hydrate(data) {
    if (!data || typeof data !== 'object') return false;
    this.code = data.code || this.code;
    this.createdAt = Number(data.createdAt) || 0;
    this.createRequestId = validRequestId(data.createRequestId);
    this.lastActivityAt = Number(data.lastActivityAt) || 0;
    this.directoryVersion = Number(data.directoryVersion) || 0;
    this.status = data.status || 'empty';
    this.locked = Boolean(data.locked);
    this.hostPlayerId = data.hostPlayerId || '';
    this.hostToken = data.hostToken || '';
    this.hostName = data.hostName || '';
    this.settings = data.settings || null;
    this.players = new Map();
    if (Array.isArray(data.players)) {
      for (const p of data.players) {
        if (p?.id) this.players.set(p.id, p);
      }
    }
    this.kickedIds = new Set(Array.isArray(data.kickedIds) ? data.kickedIds : []);
    this.matchNumber = Number(data.matchNumber) || 0;
    this.seed = Number(data.seed) || 0;
    this.rounds = Array.isArray(data.rounds)
      ? data.rounds.map((r) => ({
          target: r.targetMeta || r.target || { name: '', groupName: '', expansion: 'classic' },
          targetClient: r.targetClient,
          correctChoiceId: r.correctChoiceId,
          choices: r.choices || [],
          timerSec: Number(r.timerSec) || 20,
        }))
      : [];
    this.roundIndex = typeof data.roundIndex === 'number' ? data.roundIndex : -1;
    this.roundStartedAt = Number(data.roundStartedAt) || 0;
    this.roundEndsAt = Number(data.roundEndsAt) || 0;
    this.revealEndsAt = Number(data.revealEndsAt) || 0;
    this.previousLeaderId = data.previousLeaderId || '';
    this.previousLeaderName = data.previousLeaderName || '';
    this.lastLeaderBanner = data.lastLeaderBanner || null;
    this.roundAnswers = new Map(Array.isArray(data.roundAnswers) ? data.roundAnswers : []);
    return true;
  }

  isActive() {
    return this.status !== 'empty' && this.status !== 'closed';
  }

  touch(now = Date.now()) {
    this.lastActivityAt = now;
  }

  ensureUniqueName(desiredName, excludePlayerId = null) {
    const used = new Set();
    for (const p of this.players.values()) {
      if (p.id !== excludePlayerId) used.add(p.name.toLowerCase());
    }
    if (!used.has(desiredName.toLowerCase())) return desiredName;
    for (let i = 2; i < 999; i += 1) {
      const suffix = ` #${i}`;
      const candidate = `${Array.from(desiredName).slice(0, 22 - suffix.length).join('')}${suffix}`;
      if (!used.has(candidate.toLowerCase())) return candidate;
    }
    return generateStreamerSafeName(used);
  }

  createRoom(body = {}, now = Date.now()) {
    const createRequestId = validRequestId(body.createRequestId);
    if (this.isActive()) {
      if (createRequestId && this.createRequestId === createRequestId) {
        const host = this.players.get(this.hostPlayerId);
        if (host) {
          this.touch(now);
          return this.sessionResult(host, now);
        }
      }
      return { ok: false, status: 409, error: 'Room code collision; please retry.' };
    }
    const rawHostName = sanitizePlayerName(body.hostName) || 'Raid Host';
    const settings = normalizeSettings(body, rawHostName);

    this.createdAt = now;
    this.createRequestId = createRequestId;
    this.lastActivityAt = now;
    this.status = 'lobby';
    this.locked = false;
    this.settings = settings;
    this.hostName = rawHostName;
    this.hostPlayerId = generateSecretToken('host');
    this.hostToken = generateSecretToken('htok');
    this.players.clear();
    this.kickedIds.clear();
    this.matchNumber = 0;
    this.seed = 0;
    this.rounds = [];
    this.roundIndex = -1;
    this.roundStartedAt = 0;
    this.roundEndsAt = 0;
    this.revealEndsAt = 0;
    this.previousLeaderId = '';
    this.previousLeaderName = '';
    this.lastLeaderBanner = null;
    this.roundAnswers.clear();
    this.lastProgressBroadcastAt = 0;
    this.lastLobbyBroadcastAt = 0;
    this.lastDirectorySyncAt = 0;
    this.pendingStart = null;

    const hostRole = settings.hostPlays ? 'player' : 'spectator';
    this.players.set(this.hostPlayerId, {
      id: this.hostPlayerId,
      token: this.hostToken,
      name: rawHostName,
      isHost: true,
      role: hostRole,
      score: 0,
      streak: 0,
      bestStreak: 0,
      correctCount: 0,
      wrongCount: 0,
      timedOutCount: 0,
      answeredCount: 0,
      totalSpeedMs: 0,
      correctSpeedMs: 0,
      wrongSpeedMs: 0,
      wrongAnsweredCount: 0,
      lastRoundPoints: 0,
      lastRoundCorrect: null,
      joinedAt: now,
      connected: true,
    });

    this.scheduleNextAlarm(now);
    this.syncDirectory(now, { force: true });

    return this.sessionResult(this.players.get(this.hostPlayerId), now);
  }

  sessionResult(player, now) {
    return {
      ok: true,
      code: this.code,
      playerId: player.id,
      token: player.token,
      hostToken: player.isHost ? this.hostToken : undefined,
      role: player.role,
      assignedName: player.name,
      room: this.buildSnapshotFor(player.id, now),
    };
  }

  getActivePlayers() {
    const list = [];
    for (const p of this.players.values()) {
      if (p.role === 'player') list.push(p);
    }
    return list;
  }

  getSpectators() {
    const list = [];
    for (const p of this.players.values()) {
      if (p.role === 'spectator') list.push(p);
    }
    return list;
  }

  getDirectorySummary() {
    if (!this.isActive() || !this.settings || this.settings.visibility !== 'public') return null;
    const activePlayers = this.getActivePlayers();
    return {
      code: this.code,
      roomName: this.settings.roomName,
      hostName: this.hostName,
      variant: this.settings.variant,
      difficulty: this.settings.difficulty,
      totalRounds: this.settings.totalRounds,
      playerCount: activePlayers.length,
      spectatorCount: this.players.size - activePlayers.length,
      maxPlayers: this.settings.maxPlayers,
      status: this.status,
      locked: this.locked || this.status !== 'lobby',
      allowLateSpectators: this.settings.allowLateSpectators,
      streamerSafeNames: this.settings.streamerSafeNames,
      createdAt: this.createdAt,
      updatedAt: this.lastActivityAt,
    };
  }

  getPublicPreview(now = Date.now()) {
    this.checkTimers(now);
    if (!this.isActive() || !this.settings) return null;
    const activePlayers = this.getActivePlayers();
    return {
      ok: true,
      code: this.code,
      roomName: this.settings.roomName,
      hostName: this.hostName,
      visibility: this.settings.visibility,
      variant: this.settings.variant,
      difficulty: this.settings.difficulty,
      totalRounds: this.settings.totalRounds,
      playerCount: activePlayers.length,
      spectatorCount: this.players.size - activePlayers.length,
      maxPlayers: this.settings.maxPlayers,
      status: this.status,
      locked: this.locked || this.status !== 'lobby',
      allowLateSpectators: this.settings.allowLateSpectators,
      streamerSafeNames: this.settings.streamerSafeNames,
      canJoinAsPlayer: this.status === 'lobby' && !this.locked && activePlayers.length < this.settings.maxPlayers,
      canJoinAsSpectator: this.settings.allowLateSpectators
        && this.players.size < PARTY_MAX_TOTAL_CONNECTIONS
        && (this.status !== 'lobby' || this.locked || activePlayers.length >= this.settings.maxPlayers),
    };
  }

  joinRoom(body = {}, now = Date.now()) {
    this.checkTimers(now);
    if (!this.isActive() || !this.settings) {
      return { ok: false, status: 404, error: 'Party room not found or has closed.' };
    }

    // Block kicked players from re-joining using their kicked session ID
    if (body.playerId && this.kickedIds.has(String(body.playerId))) {
      return { ok: false, status: 403, error: 'You were removed from this party by the host.' };
    }

    // A retry after the connection dropped must return the original seat.
    const joinRequestId = validRequestId(body.joinRequestId);
    const reconnecting = this.verifyPlayer(body.playerId, body.token);
    const existing = reconnecting || (joinRequestId
      ? [...this.players.values()].find(player => player.joinRequestId === joinRequestId)
      : null);
    if (existing) {
      existing.connected = true;
      this.touch(now);
      return this.sessionResult(existing, now);
    }

    if (this.players.size >= PARTY_MAX_TOTAL_CONNECTIONS) {
      return { ok: false, status: 409, error: 'This party room is at maximum capacity.' };
    }

    const activePlayers = this.getActivePlayers();
    const isLobbyOpen = this.status === 'lobby' && !this.locked;
    let role = 'player';

    if (!isLobbyOpen) {
      if (this.settings.allowLateSpectators) {
        role = 'spectator';
      } else {
        return {
          ok: false,
          status: 403,
          error: this.status === 'lobby'
            ? 'This party lobby is locked by the host.'
            : 'This match is already in progress and the lobby is closed.',
        };
      }
    } else if (activePlayers.length >= this.settings.maxPlayers) {
      if (this.settings.allowLateSpectators) {
        role = 'spectator';
      } else {
        return {
          ok: false,
          status: 409,
          error: `Party is full (${this.settings.maxPlayers}/${this.settings.maxPlayers} players).`,
        };
      }
    }

    const usedNames = new Set(Array.from(this.players.values(), (p) => p.name.toLowerCase()));
    let assignedName;
    if (this.settings.streamerSafeNames) {
      assignedName = generateStreamerSafeName(usedNames);
    } else {
      const rawName = sanitizePlayerName(body.name);
      if (!rawName || rawName.length < 2) {
        return { ok: false, status: 400, error: 'Please enter a display name (at least 2 characters) to join.' };
      }
      assignedName = this.ensureUniqueName(rawName);
    }

    const playerId = generateSecretToken('p');
    const token = generateSecretToken('tok');

    this.players.set(playerId, {
      id: playerId,
      token,
      joinRequestId,
      name: assignedName,
      isHost: false,
      role,
      score: 0,
      streak: 0,
      bestStreak: 0,
      correctCount: 0,
      wrongCount: 0,
      timedOutCount: 0,
      answeredCount: 0,
      totalSpeedMs: 0,
      correctSpeedMs: 0,
      wrongSpeedMs: 0,
      wrongAnsweredCount: 0,
      lastRoundPoints: 0,
      lastRoundCorrect: null,
      joinedAt: now,
      connected: true,
    });

    this.touch(now);
    this.syncDirectory(now);
    if (this.players.size <= 20 || now - this.lastLobbyBroadcastAt >= LOBBY_BROADCAST_THROTTLE_MS) {
      this.lastLobbyBroadcastAt = now;
      this.broadcastState(now, 'player-joined');
    }

    return {
      ok: true,
      code: this.code,
      playerId,
      token,
      role,
      assignedName,
      room: this.buildSnapshotFor(playerId, now),
    };
  }

  verifyHost(hostToken) {
    return Boolean(hostToken && this.hostToken && String(hostToken) === this.hostToken);
  }

  verifyPlayer(playerId, token) {
    const p = this.players.get(String(playerId || ''));
    if (!p || !token || p.token !== String(token)) return null;
    return p;
  }

  handleAction(body = {}, now = Date.now(), { includeSnapshot = true, onMatchStarted } = {}) {
    const timerChanged = this.checkTimers(now);
    if (!this.isActive() || !this.settings) {
      return { ok: false, status: 404, error: 'Party room is no longer active.' };
    }

    const action = String(body.action || '');
    this.touch(now);

    if (action === 'start') {
      if (!this.verifyHost(body.hostToken)) {
        return { ok: false, status: 403, error: 'Only the host can start the party game.' };
      }
      if (this.status !== 'lobby') {
        return { ok: false, status: 409, error: 'Match has already started.' };
      }
      const activePlayers = this.getActivePlayers();
      if (activePlayers.length < 1) {
        return { ok: false, status: 400, error: 'At least 1 active player must be in the lobby to start.' };
      }
      return this.startMatch(now, { includeSnapshot, onMatchStarted });
    }

    if (action === 'next') {
      if (!this.verifyHost(body.hostToken)) {
        return { ok: false, status: 403, error: 'Only the host can advance rounds.' };
      }
      // Advance only the phase the host saw. The countdown or last vote may
      // have advanced already while this request was in flight.
      if (timerChanged || this.phaseChanged(body)) {
        return { ok: true, room: includeSnapshot ? this.buildSnapshotFor(this.hostPlayerId, now) : undefined };
      }
      if (this.status === 'question') {
        this.finishRoundReveal(now);
      } else if (this.status === 'reveal') {
        this.advanceAfterReveal(now);
      }
      return { ok: true, room: includeSnapshot ? this.buildSnapshotFor(this.hostPlayerId, now) : undefined };
    }

    if (action === 'lock') {
      if (!this.verifyHost(body.hostToken)) {
        return { ok: false, status: 403, error: 'Only the host can lock or unlock the lobby.' };
      }
      this.locked = Boolean(body.locked);
      this.syncDirectory(now, { force: true });
      this.broadcastState(now, 'lobby-updated');
      return { ok: true, locked: this.locked, room: includeSnapshot ? this.buildSnapshotFor(this.hostPlayerId, now) : undefined };
    }

    if (action === 'updateSettings') {
      if (!this.verifyHost(body.hostToken)) {
        return { ok: false, status: 403, error: 'Only the host can update party settings.' };
      }
      if (this.status !== 'lobby') {
        return { ok: false, status: 409, error: 'Settings can only be changed while in the lobby.' };
      }
      if (this.pendingStart) {
        return { ok: false, status: 409, error: 'Wait for the match to finish loading before changing settings.' };
      }
      const next = normalizeSettings({ ...this.settings, ...body }, this.hostName);
      this.settings = next;
      const host = this.players.get(this.hostPlayerId);
      if (host) {
        host.role = next.hostPlays ? 'player' : 'spectator';
      }
      this.syncDirectory(now, { force: true });
      this.broadcastState(now, 'settings-updated');
      return { ok: true, room: includeSnapshot ? this.buildSnapshotFor(this.hostPlayerId, now) : undefined };
    }

    if (action === 'kick') {
      if (!this.verifyHost(body.hostToken)) {
        return { ok: false, status: 403, error: 'Only the host can remove players.' };
      }
      const targetId = String(body.targetPlayerId || '');
      if (!targetId || targetId === this.hostPlayerId) {
        return { ok: false, status: 400, error: 'Cannot kick the host.' };
      }
      if (this.players.delete(targetId)) {
        this.kickedIds.add(targetId);
        this.roundAnswers.delete(targetId);
        this.syncDirectory(now, { force: true });
        this.broadcastState(now, 'player-kicked', { kickedPlayerId: targetId });
        this.maybeCompleteRoundEarly(now);
      }
      return { ok: true, room: includeSnapshot ? this.buildSnapshotFor(this.hostPlayerId, now) : undefined };
    }

    if (action === 'rematch') {
      if (!this.verifyHost(body.hostToken)) {
        return { ok: false, status: 403, error: 'Only the host can start a rematch.' };
      }
      if (this.phaseChanged(body)) {
        return { ok: true, room: includeSnapshot ? this.buildSnapshotFor(this.hostPlayerId, now) : undefined };
      }
      this.pendingStart = null;
      this.status = 'lobby';
      this.locked = false;
      this.rounds = [];
      this.roundIndex = -1;
      this.roundAnswers.clear();
      this.roundStartedAt = 0;
      this.roundEndsAt = 0;
      this.revealEndsAt = 0;
      this.previousLeaderId = '';
      this.previousLeaderName = '';
      this.lastLeaderBanner = null;

      let activeCount = 0;
      for (const p of this.players.values()) {
        p.score = 0;
        p.streak = 0;
        p.bestStreak = 0;
        p.correctCount = 0;
        p.wrongCount = 0;
        p.timedOutCount = 0;
        p.answeredCount = 0;
        p.totalSpeedMs = 0;
        p.correctSpeedMs = 0;
        p.wrongSpeedMs = 0;
        p.wrongAnsweredCount = 0;
        p.lastRoundPoints = 0;
        p.lastRoundCorrect = null;
        if (p.isHost) {
          p.role = this.settings.hostPlays ? 'player' : 'spectator';
          if (p.role === 'player') activeCount += 1;
        }
      }
      for (const p of this.players.values()) {
        if (!p.isHost) {
          if (activeCount < this.settings.maxPlayers) {
            p.role = 'player';
            activeCount += 1;
          } else {
            p.role = 'spectator';
          }
        }
      }

      this.scheduleNextAlarm(now);
      this.syncDirectory(now, { force: true });
      this.broadcastState(now, 'rematch-lobby');
      return { ok: true, room: includeSnapshot ? this.buildSnapshotFor(this.hostPlayerId, now) : undefined };
    }

    if (action === 'close') {
      if (!this.verifyHost(body.hostToken)) {
        return { ok: false, status: 403, error: 'Only the host can close the room.' };
      }
      this.status = 'closed';
      this.syncDirectory(now, { force: true });
      this.broadcastState(now, 'room-closed');
      return { ok: true, closed: true };
    }

    if (action === 'answer') {
      const player = this.verifyPlayer(body.playerId, body.token);
      if (!player) {
        return { ok: false, status: 403, error: 'Invalid player session.' };
      }
      if (player.role !== 'player') {
        return { ok: false, status: 403, error: 'Spectators cannot submit answers.' };
      }
      if (this.status !== 'question') {
        return { ok: false, status: 409, error: 'Round is not accepting answers right now.' };
      }
      if (body.matchNumber != null && body.matchNumber !== this.matchNumber) {
        return { ok: false, status: 409, error: 'This answer was for a previous match.' };
      }
      const roundIdx = Number(body.roundIndex);
      if (roundIdx !== this.roundIndex) {
        return { ok: false, status: 409, error: 'Stale round index.' };
      }
      if (this.roundAnswers.has(player.id)) {
        return {
          ok: true,
          alreadyAnswered: true,
          roundIndex: this.roundIndex,
          choiceId: this.roundAnswers.get(player.id).choiceId,
          answeredCount: this.roundAnswers.size,
          activePlayerCount: this.getActivePlayers().length,
          room: includeSnapshot ? this.buildSnapshotFor(player.id, now) : undefined,
        };
      }

      const round = this.rounds[this.roundIndex];
      const choiceId = String(body.choiceId || '');
      const validChoice = round.choices.some((c) => c.id === choiceId);
      if (!validChoice) {
        return { ok: false, status: 400, error: 'Invalid answer choice.' };
      }

      const elapsedMs = Math.max(0, Math.min(round.timerSec * 1000, now - this.roundStartedAt));
      const remainingSec = Math.max(0, round.timerSec - elapsedMs / 1000);
      const correct = choiceId === round.correctChoiceId;
      const scored = scoreBossAnswer({
        correct,
        difficultyId: this.settings.difficulty,
        timeRemainingSec: remainingSec,
        streakAfter: correct ? player.streak + 1 : 0,
        usedFiftyFifty: false,
      });

      this.roundAnswers.set(player.id, {
        choiceId,
        elapsedMs,
        correct,
        points: scored.points,
      });

      const activePlayers = this.getActivePlayers();
      if (this.roundAnswers.size >= activePlayers.length && activePlayers.length > 0) {
        this.finishRoundReveal(now);
      } else if (now - this.lastProgressBroadcastAt >= 320 || activePlayers.length <= 20) {
        this.lastProgressBroadcastAt = now;
        this.onBroadcast({
          type: 'progress',
          matchNumber: this.matchNumber,
          roundIndex: this.roundIndex,
          answeredCount: this.roundAnswers.size,
          activePlayerCount: activePlayers.length,
          serverTime: now,
        });
      }

      return {
        ok: true,
        accepted: true,
        roundIndex: this.roundIndex,
        choiceId,
        answeredCount: this.roundAnswers.size,
        activePlayerCount: activePlayers.length,
        room: includeSnapshot ? this.buildSnapshotFor(player.id, now) : undefined,
      };
    }

    if (action === 'leave') {
      const player = this.verifyPlayer(body.playerId, body.token);
      if (!player) return { ok: true, left: true };
      if (player.isHost) {
        this.status = 'closed';
        this.syncDirectory(now, { force: true });
        this.broadcastState(now, 'room-closed');
      } else {
        this.players.delete(player.id);
        this.roundAnswers.delete(player.id);
        this.syncDirectory(now);
        if (this.players.size <= 20 || now - this.lastLobbyBroadcastAt >= LOBBY_BROADCAST_THROTTLE_MS) {
          this.lastLobbyBroadcastAt = now;
          this.broadcastState(now, 'player-left');
        }
        this.maybeCompleteRoundEarly(now);
      }
      return { ok: true, left: true };
    }

    return { ok: false, status: 400, error: `Unknown party action "${action}".` };
  }

  phaseChanged({ expectedStatus, matchNumber, roundIndex }) {
    return (expectedStatus != null && expectedStatus !== this.status)
      || (matchNumber != null && matchNumber !== this.matchNumber)
      || (roundIndex != null && roundIndex !== this.roundIndex);
  }

  maybeCompleteRoundEarly(now = Date.now()) {
    if (this.status !== 'question') return;
    const activePlayers = this.getActivePlayers();
    if (activePlayers.length > 0 && this.roundAnswers.size >= activePlayers.length) {
      this.finishRoundReveal(now);
    }
  }

  async startMatch(now = Date.now(), { includeSnapshot = true, onMatchStarted } = {}) {
    if (this.pendingStart) {
      return { ok: false, status: 409, error: 'This match is already loading.' };
    }

    const request = {};
    const requestedAt = performance.now();
    this.pendingStart = request;
    let pool;
    try {
      pool = await resolveVariantPool(this.settings.variant, { shardLoader: this.shardLoader });
    } catch {
      pool = [];
    }
    if (request !== this.pendingStart) {
      return { ok: false, status: 409, error: 'Match launch was cancelled.' };
    }
    this.pendingStart = null;
    if (this.status !== 'lobby' || !this.getActivePlayers().length) {
      return { ok: false, status: 409, error: 'The lobby changed before the match could start.' };
    }
    if (!pool.length) {
      return { ok: false, status: 503, error: 'Could not load this quiz. Try again or choose another category.' };
    }
    this.seed = Math.floor(Math.random() * 2147483000) + 1;
    const diff = BOSS_QUIZ_DIFFICULTIES[this.settings.difficulty] || BOSS_QUIZ_DIFFICULTIES.medium;
    const picked = selectRoundBosses(this.settings.difficulty, this.seed, this.settings.totalRounds, new Set(), pool);

    if (!picked.length) {
      return { ok: false, status: 500, error: 'Could not build quiz roster for this variant.' };
    }

    this.rounds = picked.map((target, idx) => {
      const rawChoices = buildQuestionChoices(target, this.settings.difficulty, this.seed + idx * 131, pool);
      // Use opaque per-round choice IDs (`c0`..`c3`) so `target.id` never leaks the answer!
      let correctChoiceId = 'c0';
      const choices = rawChoices.map((c, cIdx) => {
        const opaqueId = `c${cIdx}`;
        if (c.isCorrect || String(c.bossId ?? c.id ?? '') === String(target.id)) {
          correctChoiceId = opaqueId;
        }
        return {
          id: opaqueId,
          letter: c.letter || ['A', 'B', 'C', 'D'][cIdx],
          name: c.name,
        };
      });
      return {
        target,
        targetClient: serializeRoundTargetForClient(target, this.settings.variant, this.settings.difficulty, idx, this.seed),
        correctChoiceId,
        choices,
        timerSec: diff.timerSec,
      };
    });

    this.previousLeaderId = '';
    this.previousLeaderName = '';
    this.lastLeaderBanner = null;
    for (const p of this.players.values()) {
      p.score = 0;
      p.streak = 0;
      p.bestStreak = 0;
      p.correctCount = 0;
      p.wrongCount = 0;
      p.timedOutCount = 0;
      p.answeredCount = 0;
      p.totalSpeedMs = 0;
      p.correctSpeedMs = 0;
      p.wrongSpeedMs = 0;
      p.wrongAnsweredCount = 0;
      p.lastRoundPoints = 0;
      p.lastRoundCorrect = null;
    }

    this.matchNumber += 1;
    this.locked = true;
    const roundStartedAt = now + Math.max(0, Math.floor(performance.now() - requestedAt));
    this.touch(Math.max(roundStartedAt, this.lastActivityAt));
    this.startRound(0, roundStartedAt);
    this.syncDirectory(roundStartedAt, { force: true });
    const result = { ok: true, room: includeSnapshot ? this.buildSnapshotFor(this.hostPlayerId, roundStartedAt) : undefined };
    await onMatchStarted?.();
    return result;
  }

  startRound(index, now = Date.now()) {
    const round = this.rounds[index];
    if (!round) {
      this.enterPodium(now);
      return;
    }
    this.roundIndex = index;
    this.status = 'question';
    this.roundAnswers.clear();
    this.roundStartedAt = now;
    this.roundEndsAt = now + round.timerSec * 1000;
    this.revealEndsAt = 0;
    this.lastProgressBroadcastAt = 0;
    this.scheduleNextAlarm(now);
    this.broadcastState(now, 'round-start');
  }

  finishRoundReveal(now = Date.now()) {
    if (this.status !== 'question') return;
    const round = this.rounds[this.roundIndex];
    if (!round) return;

    for (const p of this.players.values()) {
      if (p.role !== 'player') continue;
      const ans = this.roundAnswers.get(p.id);
      if (ans) {
        p.answeredCount += 1;
        p.totalSpeedMs += ans.elapsedMs;
        if (ans.correct) {
          p.score += ans.points;
          p.streak += 1;
          if (p.streak > p.bestStreak) p.bestStreak = p.streak;
          p.correctCount += 1;
          p.correctSpeedMs += ans.elapsedMs;
          p.lastRoundPoints = ans.points;
          p.lastRoundCorrect = true;
        } else {
          p.streak = 0;
          p.wrongCount += 1;
          p.wrongAnsweredCount += 1;
          p.wrongSpeedMs += ans.elapsedMs;
          p.lastRoundPoints = 0;
          p.lastRoundCorrect = false;
        }
      } else {
        p.streak = 0;
        p.wrongCount += 1;
        p.timedOutCount += 1;
        p.lastRoundPoints = 0;
        p.lastRoundCorrect = false;
      }
    }

    const ranked = this.buildRankedLeaderboard();
    const leader = ranked[0] || null;
    const runnerUp = ranked[1] || null;
    if (leader && leader.score > 0) {
      const leadChanged = Boolean(this.previousLeaderId && this.previousLeaderId !== leader.id);
      const marginPts = runnerUp ? Math.max(0, leader.score - runnerUp.score) : leader.score;
      const headline = leadChanged
        ? `👑 ${leader.name} steals the lead!`
        : (!this.previousLeaderId
            ? `👑 ${leader.name} takes the lead!`
            : `🔥 ${leader.name} holds #1!`);
      this.lastLeaderBanner = {
        leaderName: leader.name,
        leaderId: leader.id,
        leaderScore: leader.score,
        leaderStreak: leader.streak,
        runnerUpName: runnerUp?.name || null,
        marginPts,
        leadChanged,
        previousLeaderName: leadChanged ? this.previousLeaderName : null,
        headline,
      };
      this.previousLeaderId = leader.id;
      this.previousLeaderName = leader.name;
    } else {
      this.lastLeaderBanner = {
        leaderName: null,
        leaderId: null,
        leaderScore: 0,
        leaderStreak: 0,
        runnerUpName: null,
        marginPts: 0,
        leadChanged: false,
        previousLeaderName: null,
        headline: '⚔️ Wide open! Nobody on the board yet!',
      };
    }

    this.status = 'reveal';
    const autoSec = this.settings.autoAdvanceSec || 0;
    this.revealEndsAt = autoSec > 0 ? now + autoSec * 1000 : 0;
    this.scheduleNextAlarm(now);
    this.broadcastState(now, 'round-reveal', {}, ranked);
  }

  advanceAfterReveal(now = Date.now()) {
    if (this.status !== 'reveal') return;
    const nextIdx = this.roundIndex + 1;
    if (nextIdx >= this.rounds.length) {
      this.enterPodium(now);
    } else {
      this.startRound(nextIdx, now);
    }
  }

  enterPodium(now = Date.now()) {
    this.status = 'podium';
    this.roundEndsAt = 0;
    this.revealEndsAt = 0;
    this.scheduleNextAlarm(now);
    this.syncDirectory(now, { force: true });
    this.broadcastState(now, 'match-podium');
  }

  checkTimers(now = Date.now()) {
    if (!this.isActive()) return false;
    if (now - this.lastActivityAt > ROOM_IDLE_TTL_MS) {
      this.status = 'closed';
      this.syncDirectory(now, { force: true });
      this.broadcastState(now, 'room-closed');
      return true;
    }
    if (this.status === 'question' && this.roundEndsAt > 0 && now >= this.roundEndsAt) {
      this.finishRoundReveal(now);
      return true;
    }
    if (this.status === 'reveal' && this.revealEndsAt > 0 && now >= this.revealEndsAt) {
      this.advanceAfterReveal(now);
      return true;
    }
    return false;
  }

  scheduleNextAlarm(now = Date.now()) {
    if (!this.isActive()) return;
    let nextAt = this.lastActivityAt + ROOM_IDLE_TTL_MS;
    if (this.status === 'question' && this.roundEndsAt > 0) {
      nextAt = Math.min(nextAt, this.roundEndsAt + 50);
    } else if (this.status === 'reveal' && this.revealEndsAt > 0) {
      nextAt = Math.min(nextAt, this.revealEndsAt + 50);
    }
    this.pendingAlarmAt = Math.max(now + 200, nextAt);
    this.onScheduleAlarm(this.pendingAlarmAt);
  }

  syncDirectory(now = Date.now(), { force = false } = {}) {
    if (!force && now - this.lastDirectorySyncAt < DIRECTORY_SYNC_THROTTLE_MS) return;
    this.lastDirectorySyncAt = now;
    this.directoryVersion = Math.max(now, this.directoryVersion + 1);
    this.onDirectorySync(this.code, this.getDirectorySummary(), this.directoryVersion);
  }

  buildRankedLeaderboard() {
    const active = this.getActivePlayers();
    active.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
      if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
      // Active participants rank above 100%-AFK players on 0-score ties
      if ((b.answeredCount || 0) !== (a.answeredCount || 0)) {
        return (b.answeredCount || 0) - (a.answeredCount || 0);
      }
      const aSpeed = (a.answeredCount || 0) > 0 ? a.totalSpeedMs : Number.POSITIVE_INFINITY;
      const bSpeed = (b.answeredCount || 0) > 0 ? b.totalSpeedMs : Number.POSITIVE_INFINITY;
      return aSpeed - bSpeed;
    });
    return active.map((p, idx) => ({
      rank: idx + 1,
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      score: p.score,
      streak: p.streak,
      bestStreak: p.bestStreak,
      correctCount: p.correctCount,
      wrongCount: p.wrongCount || 0,
      timedOutCount: p.timedOutCount || 0,
      answeredCount: p.answeredCount || 0,
      lastRoundPoints: p.lastRoundPoints,
      lastRoundCorrect: p.lastRoundCorrect,
      avgSpeedSec: p.answeredCount > 0 ? Number((p.totalSpeedMs / p.answeredCount / 1000).toFixed(2)) : 0,
      avgCorrectSpeedSec: p.correctCount > 0 ? Number(((p.correctSpeedMs || 0) / p.correctCount / 1000).toFixed(2)) : null,
      avgWrongSpeedSec: (p.wrongAnsweredCount || 0) > 0 ? Number(((p.wrongSpeedMs || 0) / p.wrongAnsweredCount / 1000).toFixed(2)) : null,
      wrongAnsweredCount: p.wrongAnsweredCount || 0,
    }));
  }

  buildChoiceDistribution(round) {
    const counts = {};
    for (const c of round.choices) counts[c.id] = 0;
    for (const ans of this.roundAnswers.values()) {
      if (Object.hasOwn(counts, ans.choiceId)) counts[ans.choiceId] += 1;
    }
    return counts;
  }

  /**
   * Computes all shared broadcast data ONCE (O(N log N)), so broadcasting to 500
   * sockets is O(N) total instead of O(N² log N).
   */
  buildBroadcastContext(now = Date.now(), precomputedRanked = null) {
    const ranked = precomputedRanked || this.buildRankedLeaderboard();
    const rankById = new Map();
    for (const entry of ranked) rankById.set(entry.id, entry);

    const activePlayers = this.getActivePlayers();
    const spectatorsCount = this.players.size - activePlayers.length;
    const rosterPreview = activePlayers.slice(0, LOBBY_ROSTER_PREVIEW_LIMIT).map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      connected: p.connected,
      score: p.score,
    }));

    const currentRound = this.roundIndex >= 0 && this.rounds[this.roundIndex] ? this.rounds[this.roundIndex] : null;
    let roundBase = null;
    let revealBase = null;
    if (currentRound && (this.status === 'question' || this.status === 'reveal')) {
      roundBase = {
        index: this.roundIndex,
        number: this.roundIndex + 1,
        total: this.rounds.length,
        timerSec: currentRound.timerSec,
        startedAt: this.roundStartedAt,
        endsAt: this.roundEndsAt,
        revealEndsAt: this.revealEndsAt,
        remainingMs: this.status === 'question' ? Math.max(0, this.roundEndsAt - now) : 0,
        answeredCount: this.roundAnswers.size,
        activePlayerCount: activePlayers.length,
        target: currentRound.targetClient,
        choices: currentRound.choices,
      };
      if (this.status === 'reveal') {
        let correctTotal = 0;
        for (const a of this.roundAnswers.values()) {
          if (a.correct) correctTotal += 1;
        }
        revealBase = {
          correctChoiceId: currentRound.correctChoiceId,
          answerName: currentRound.target.name,
          groupName: currentRound.target.groupName || '',
          expansion: currentRound.target.expansion || 'classic',
          expansionLabel: EXPANSION_LABELS[currentRound.target.expansion] || currentRound.target.expansion || 'Azeroth',
          choiceCounts: this.buildChoiceDistribution(currentRound),
          correctTotal,
          leaderBanner: this.lastLeaderBanner,
        };
      }
    }

    let podiumBase = null;
    let totalRounds = Math.max(1, this.rounds.length);
    let maxScorePossible = this.settings ? maxPossibleScore(totalRounds, this.settings.difficulty) : 1;
    if (this.status === 'podium') {
      const awards = computePartyAwards(ranked, totalRounds);
      const lastPlace = ranked.length >= 2 ? ranked[ranked.length - 1] : null;
      podiumBase = {
        totalRounds,
        totalPlayers: activePlayers.length,
        topThree: ranked.slice(0, 3),
        topLeaderboard: ranked.slice(0, LEADERBOARD_TOP_LIMIT),
        fullLeaderboard: ranked.slice(0, 50),
        shameLastPlace: lastPlace && lastPlace.wrongCount > 0
          ? { ...lastPlace, accuracy: Math.round((lastPlace.correctCount / totalRounds) * 100) }
          : null,
        awards,
      };
    }

    return {
      now,
      ranked,
      rankById,
      activeCount: activePlayers.length,
      spectatorsCount,
      rosterPreview,
      rosterOverflow: Math.max(0, activePlayers.length - rosterPreview.length),
      topLeaderboard: ranked.slice(0, LEADERBOARD_TOP_LIMIT),
      roundBase,
      revealBase,
      podiumBase,
      totalRounds,
      maxScorePossible,
    };
  }

  buildSnapshotFromContext(ctx, viewerPlayerId, extra = {}) {
    const viewer = this.players.get(viewerPlayerId) || null;
    const viewerRankEntry = viewer ? ctx.rankById.get(viewer.id) || null : null;

    let roundPayload = null;
    if (ctx.roundBase) {
      const viewerAnswer = viewer ? this.roundAnswers.get(viewer.id) || null : null;
      roundPayload = {
        ...ctx.roundBase,
        yourChoiceId: viewerAnswer?.choiceId || null,
        hasAnswered: Boolean(viewerAnswer),
      };
      if (ctx.revealBase) {
        roundPayload.reveal = {
          ...ctx.revealBase,
          yourCorrect: viewerAnswer ? viewerAnswer.correct : false,
          yourPoints: viewerAnswer ? viewerAnswer.points : 0,
        };
      }
    }

    let podium = null;
    if (ctx.podiumBase) {
      let yourPlacement = null;
      if (viewerRankEntry) {
        const accuracy = Math.round((viewerRankEntry.correctCount / ctx.totalRounds) * 100);
        yourPlacement = {
          ...viewerRankEntry,
          accuracy,
          rankTier: computeRankTier({
            accuracy,
            totalScore: viewerRankEntry.score,
            maxScore: ctx.maxScorePossible,
            difficultyId: this.settings?.difficulty || 'medium',
          }),
        };
      }
      podium = {
        ...ctx.podiumBase,
        yourPlacement,
      };
    }

    return {
      code: this.code,
      status: this.status,
      locked: this.locked,
      serverTime: ctx.now,
      matchNumber: this.matchNumber,
      hostName: this.hostName,
      settings: this.settings,
      playerCount: ctx.activeCount,
      spectatorCount: ctx.spectatorsCount,
      rosterPreview: ctx.rosterPreview,
      rosterOverflow: ctx.rosterOverflow,
      leaderboard: ctx.topLeaderboard,
      round: roundPayload,
      podium,
      you: viewer
        ? {
            id: viewer.id,
            name: viewer.name,
            isHost: viewer.isHost,
            role: viewer.role,
            score: viewer.score,
            streak: viewer.streak,
            bestStreak: viewer.bestStreak,
            correctCount: viewer.correctCount,
            rank: viewerRankEntry?.rank || null,
          }
        : null,
      ...extra,
    };
  }

  buildSnapshotFor(viewerPlayerId, now = Date.now(), extra = {}) {
    const ctx = this.buildBroadcastContext(now);
    return this.buildSnapshotFromContext(ctx, viewerPlayerId, extra);
  }

  broadcastState(now = Date.now(), event = 'state', extra = {}, precomputedRanked = null) {
    this.onBroadcast({
      type: 'room-update',
      event,
      now,
      extra,
      precomputedRanked,
    });
  }
}

// ── PUBLIC LOBBY DIRECTORY ENGINE ──────────────────────────────────────────

export class PartyDirectoryEngine {
  constructor() {
    /** @type {Map<string, object>} */
    this.rooms = new Map();
    this.versions = new Map();
  }

  upsert(code, summary, updatedAt = Date.now(), now = updatedAt) {
    const normalized = normalizePartyCode(code);
    if (!normalized || now - updatedAt > ROOM_IDLE_TTL_MS) return false;
    const previousAt = this.versions.get(normalized);
    if (previousAt != null && (updatedAt < previousAt || (updatedAt === previousAt && !this.rooms.has(normalized)))) {
      return false;
    }
    this.versions.set(normalized, updatedAt);
    if (summary) {
      this.rooms.set(normalized, { ...summary, code: normalized, updatedAt });
    } else {
      this.rooms.delete(normalized);
    }
    this.prune(now);
    if (this.rooms.size > MAX_DIRECTORY_ROOMS) {
      const oldest = Array.from(this.rooms.entries()).sort((a, b) => (a[1].updatedAt || 0) - (b[1].updatedAt || 0));
      while (this.rooms.size > MAX_DIRECTORY_ROOMS && oldest.length) {
        this.rooms.delete(oldest.shift()[0]);
      }
    }
    return true;
  }

  prune(now = Date.now()) {
    for (const [code, updatedAt] of this.versions) {
      if (now - updatedAt > ROOM_IDLE_TTL_MS) {
        this.rooms.delete(code);
        this.versions.delete(code);
      }
    }
  }

  list({ query = '', variant = '', difficulty = '', status = '' } = {}, now = Date.now()) {
    this.prune(now);
    const q = String(query || '').trim().toLowerCase();
    const v = String(variant || '').trim().toLowerCase();
    const d = String(difficulty || '').trim().toLowerCase();
    const s = String(status || '').trim().toLowerCase();

    const out = [];
    for (const room of this.rooms.values()) {
      if (v && v !== 'all' && room.variant !== v) continue;
      if (d && d !== 'all' && room.difficulty !== d) continue;
      if (s === 'open' && (room.status !== 'lobby' || room.locked)) continue;
      if (s === 'live' && room.status === 'lobby') continue;
      if (q) {
        const hay = `${room.code} ${room.roomName} ${room.hostName}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      out.push(room);
    }

    out.sort((a, b) => {
      const aOpen = a.status === 'lobby' && !a.locked ? 1 : 0;
      const bOpen = b.status === 'lobby' && !b.locked ? 1 : 0;
      if (bOpen !== aOpen) return bOpen - aOpen;
      if (b.playerCount !== a.playerCount) return b.playerCount - a.playerCount;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });

    return out.slice(0, 60);
  }
}

// ── CLOUDFLARE DURABLE OBJECT: PUBLIC DIRECTORY (SQLITE-BACKED) ────────────

export class BossQuizPartyDirectory {
  constructor(state) {
    this.state = state;
    this.directory = new PartyDirectoryEngine();
    this.loaded = false;
  }

  ensureLoaded() {
    if (this.loaded) return;
    this.loaded = true;
    const sql = this.state?.storage?.sql;
    if (!sql) return;
    try {
      sql.exec('CREATE TABLE IF NOT EXISTS dir_rooms (code TEXT PRIMARY KEY, updated_at INTEGER NOT NULL, payload TEXT NOT NULL)');
      const cursor = sql.exec('SELECT code, updated_at, payload FROM dir_rooms');
      for (const row of cursor) {
        try {
          const parsed = JSON.parse(row.payload);
          if (row.code) this.directory.upsert(row.code, parsed, Number(row.updated_at) || Date.now(), Date.now());
        } catch { /* ignore malformed row */ }
      }
    } catch { /* non-fatal fallback to in-memory */ }
  }

  persistUpsert(code, summary, updatedAt, now) {
    const sql = this.state?.storage?.sql;
    if (!sql) return;
    const normalized = normalizePartyCode(code);
    if (!normalized) return;
    try {
      // Keep a versioned tombstone long enough to reject delayed public updates.
      sql.exec(
        'INSERT OR REPLACE INTO dir_rooms (code, updated_at, payload) VALUES (?, ?, ?)',
        normalized,
        updatedAt,
        JSON.stringify(summary),
      );
      sql.exec('DELETE FROM dir_rooms WHERE updated_at < ?', now - ROOM_IDLE_TTL_MS);
    } catch { /* non-fatal */ }
  }

  async fetch(request) {
    this.ensureLoaded();
    const url = new URL(request.url);
    const now = Date.now();

    if (request.method === 'POST' && url.pathname.endsWith('/sync')) {
      const parsed = await readJsonBody(request);
      if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
      const { code, summary = null } = parsed.data;
      const updatedAt = Number.isFinite(parsed.data.updatedAt) ? parsed.data.updatedAt : now;
      if (this.directory.upsert(code, summary, updatedAt, now)) {
        this.persistUpsert(code, summary, updatedAt, now);
      }
      return jsonResponse({ ok: true });
    }

    if (request.method === 'GET') {
      const rooms = this.directory.list({
        query: url.searchParams.get('q') || '',
        variant: url.searchParams.get('variant') || '',
        difficulty: url.searchParams.get('difficulty') || '',
        status: url.searchParams.get('status') || '',
      }, now);
      return jsonResponse({
        ok: true,
        wsEnabled: true,
        serverTime: now,
        rooms,
      }, 200, { 'Cache-Control': 'no-store' });
    }

    return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
  }
}

// ── CLOUDFLARE DURABLE OBJECT: PARTY ROOM (SQLITE + HIBERNATABLE WS) ───────

export class BossQuizPartyRoom {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.engine = null;
    this.hydrated = false;
    this.savedSnapshot = null;
    this.pendingAlarm = 0;
    this.pendingDirectorySync = null;
    this.pendingBroadcasts = [];
  }

  createEngineInstance(code = '') {
    return new PartyRoomEngine(code, {
      onBroadcast: (msg) => this.pendingBroadcasts.push(msg),
      onScheduleAlarm: (atMs) => { this.pendingAlarm = atMs; },
      onDirectorySync: (roomCode, summary, updatedAt) => {
        this.pendingDirectorySync = { code: roomCode, summary, updatedAt };
      },
    });
  }

  ensureHydrated(fallbackCode = '') {
    if (this.hydrated && this.engine) {
      if (fallbackCode && !this.engine.code) this.engine.code = fallbackCode;
      return this.engine;
    }

    const engine = this.createEngineInstance(fallbackCode);
    const sql = this.state?.storage?.sql;
    if (sql) {
      sql.exec('CREATE TABLE IF NOT EXISTS room_kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
      const row = sql.exec('SELECT v FROM room_kv WHERE k = ?', 'snapshot').toArray()[0];
      if (row) {
        if (!engine.hydrate(JSON.parse(row.v))) throw new Error('Invalid party room snapshot');
        this.savedSnapshot = row.v;
      }
    }
    this.engine = engine;
    this.hydrated = true;
    return engine;
  }

  async flushPersistence({ retryOnAlarmError = false } = {}) {
    const engine = this.engine;
    if (!engine) return;
    const active = engine.isActive();
    const sql = this.state?.storage?.sql;
    if (sql) {
      try {
        // Commit the state before telling any clients or the public directory about it.
        if (active) {
          const snapshot = JSON.stringify(engine.serialize());
          sql.exec('INSERT OR REPLACE INTO room_kv (k, v) VALUES (?, ?)', 'snapshot', snapshot);
          this.savedSnapshot = snapshot;
        } else {
          sql.exec('DELETE FROM room_kv');
          this.savedSnapshot = null;
        }
      } catch (error) {
        if (this.savedSnapshot) {
          engine.hydrate(JSON.parse(this.savedSnapshot));
          engine.lastDirectorySyncAt = 0;
          engine.lastProgressBroadcastAt = 0;
          engine.lastLobbyBroadcastAt = 0;
        } else {
          engine.pendingStart = null;
          this.engine = null;
          this.hydrated = false;
        }
        this.pendingBroadcasts.length = 0;
        this.pendingDirectorySync = null;
        this.pendingAlarm = 0;
        throw error;
      }
    }

    const broadcast = this.pendingBroadcasts.splice(0);
    const directoryUpdate = this.pendingDirectorySync;
    const alarm = this.pendingAlarm;
    this.pendingDirectorySync = null;
    this.pendingAlarm = 0;
    if (directoryUpdate) this.sendDirectoryUpdate(directoryUpdate);
    for (const msg of broadcast) this.dispatchBroadcast(msg);

    if (!active) {
      for (const ws of this.state?.getWebSockets?.() || []) {
        try { ws.close(1000, 'Room closed'); } catch { /* closed already */ }
      }
      await this.state?.storage?.deleteAlarm?.().catch(() => {});
    } else if (alarm) {
      try {
        await this.state?.storage?.setAlarm?.(alarm);
      } catch (error) {
        // Reattempt on the next room event unless a newer deadline took precedence.
        if (this.engine === engine && engine.pendingAlarmAt === alarm && !this.pendingAlarm) {
          this.pendingAlarm = alarm;
        }
        if (retryOnAlarmError) throw error;
      }
    }
  }

  sendDirectoryUpdate(update) {
    const directory = this.env?.PARTY_DIRECTORY;
    if (!directory) return;
    try {
      const stub = directory.get(directory.idFromName('global'));
      const pending = stub.fetch('https://party-directory/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(update),
      }).catch(() => {});
      this.state?.waitUntil?.(pending);
    } catch { /* The room remains playable if the directory is unavailable. */ }
  }

  dispatchBroadcast(msg) {
    if (!this.engine || !this.state?.getWebSockets) return;
    const sockets = this.state.getWebSockets();
    if (!sockets || sockets.length === 0) return;

    if (msg.type === 'progress') {
      const payload = JSON.stringify(msg);
      for (const ws of sockets) {
        try { ws.send(payload); } catch { /* ignore closed socket */ }
      }
      return;
    }

    const now = msg.now || Date.now();
    // Hoist shared ranking, roster preview, vote distribution, and awards ONCE per broadcast!
    const ctx = this.engine.buildBroadcastContext(now, msg.precomputedRanked || null);
    for (const ws of sockets) {
      try {
        const meta = typeof ws.deserializeAttachment === 'function' ? ws.deserializeAttachment() : null;
        const viewerId = meta?.playerId || '';
        if (msg.extra?.kickedPlayerId && viewerId === msg.extra.kickedPlayerId) {
          ws.send(JSON.stringify({ type: 'kicked', error: 'You were removed from the party by the host.' }));
          ws.close(4003, 'Kicked by host');
          continue;
        }
        const snap = this.engine.buildSnapshotFromContext(ctx, viewerId);
        ws.send(JSON.stringify({ type: 'state', event: msg.event || 'state', room: snap }));
      } catch {
        // Ignore broken socket
      }
    }
  }

  async alarm() {
    const engine = this.ensureHydrated();
    const now = Date.now();
    engine.checkTimers(now);
    if (engine.isActive()) {
      engine.scheduleNextAlarm(now);
    }
    await this.flushPersistence({ retryOnAlarmError: true });
  }

  async applyAction(engine, body, { includeSnapshot = true } = {}) {
    const result = engine.handleAction(body, Date.now(), {
      includeSnapshot,
      onMatchStarted: () => this.flushPersistence(),
    });
    // Starting may await a catalog fetch. Its commit starts synchronously when
    // the match is ready. Other actions commit before yielding to another event.
    if (result instanceof Promise) return result;
    await this.flushPersistence();
    return result;
  }

  async webSocketMessage(ws, message) {
    const byteLen = typeof message === 'string' ? message.length : (message?.byteLength || 0);
    if (byteLen > MAX_BODY_BYTES) {
      try { ws.close(1009, 'Message too large'); } catch { /* ignore */ }
      return;
    }

    const meta = typeof ws.deserializeAttachment === 'function' ? ws.deserializeAttachment() : null;
    if (!meta?.playerId || !meta?.token) return;

    let data;
    try {
      data = JSON.parse(typeof message === 'string' ? message : new TextDecoder().decode(message));
    } catch {
      return;
    }
    if (!data || typeof data !== 'object') return;

    if (data.type === 'ping') {
      try { ws.send(JSON.stringify({ type: 'pong', serverTime: Date.now() })); } catch { /* ignore */ }
      return;
    }

    try {
      const engine = this.ensureHydrated(meta.code || '');
      if (!engine.isActive()) {
        try { ws.send(JSON.stringify({ type: 'state', event: 'room-closed', room: { code: engine.code, status: 'closed' } })); } catch { /* ignore */ }
        return;
      }

      const res = await this.applyAction(engine, {
        ...data,
        playerId: meta.playerId,
        token: meta.token,
        hostToken: data.hostToken || (meta.isHost ? meta.token : undefined),
      }, { includeSnapshot: false });

      if (!res.ok) {
        try {
          ws.send(JSON.stringify({ type: 'error', action: data.action, error: res.error, matchNumber: data.matchNumber, roundIndex: data.roundIndex }));
        } catch { /* ignore */ }
      } else if (data.action === 'answer' && engine.status === 'question') {
        try {
          ws.send(JSON.stringify({
            type: 'answer-ack',
            matchNumber: data.matchNumber ?? engine.matchNumber,
            roundIndex: res.roundIndex,
            choiceId: res.choiceId,
            answeredCount: res.answeredCount,
            activePlayerCount: res.activePlayerCount,
          }));
        } catch { /* ignore */ }
      }
    } catch {
      try {
        ws.send(JSON.stringify({ type: 'error', action: data.action, error: 'Party storage is temporarily unavailable. Please try again.', matchNumber: data.matchNumber, roundIndex: data.roundIndex }));
      } catch { /* socket closed while recovering */ }
    }
  }

  async webSocketClose(ws) {
    const meta = typeof ws.deserializeAttachment === 'function' ? ws.deserializeAttachment() : null;
    if (!meta?.playerId) return;
    const engine = this.ensureHydrated(meta.code || '');
    const remaining = this.state?.getWebSockets ? this.state.getWebSockets(meta.playerId) : [];
    const stillOpen = remaining.some((sock) => sock !== ws);
    if (!stillOpen) {
      const p = engine.players.get(meta.playerId);
      if (p) {
        p.connected = false;
        await this.flushPersistence();
      }
    }
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }

  async fetch(request) {
    try {
      return await this.handleRequest(request);
    } catch {
      return jsonResponse({ ok: false, error: 'Party storage is temporarily unavailable. Please try again.' }, 503);
    }
  }

  async handleRequest(request) {
    const url = new URL(request.url);
    const code = normalizePartyCode(url.searchParams.get('code') || url.pathname.split('/').filter(Boolean)[0]);
    if (!code) return jsonResponse({ ok: false, error: 'Invalid room code.' }, 400);

    const engine = this.ensureHydrated(code);
    const now = Date.now();
    if (engine.checkTimers(now)) await this.flushPersistence();

    if (url.pathname.endsWith('/ws')) {
      const upgrade = request.headers.get('Upgrade') || '';
      if (upgrade.toLowerCase() !== 'websocket') {
        return jsonResponse({ ok: false, error: 'Expected WebSocket upgrade.' }, 426);
      }
      const playerId = String(url.searchParams.get('playerId') || '');
      const token = String(url.searchParams.get('token') || '');
      const player = engine.verifyPlayer(playerId, token);
      if (!engine.isActive()) return jsonResponse({ ok: false, error: 'Party room has closed.' }, 404);
      if (!player) return jsonResponse({ ok: false, error: 'Unauthorized WebSocket session.' }, 403);

      player.connected = true;
      await this.flushPersistence();
      if (!engine.isActive() || !engine.verifyPlayer(playerId, token)) {
        return jsonResponse({ ok: false, error: 'Party session is no longer available.' }, 404);
      }

      // Close stale duplicate sockets for this player so reconnecting never leaks sockets
      if (this.state?.getWebSockets) {
        for (const oldWs of this.state.getWebSockets(player.id)) {
          try { oldWs.close(4001, 'Superseded by reconnect'); } catch { /* ignore */ }
        }
      }

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.state.acceptWebSocket(server, [player.id]);
      if (typeof server.serializeAttachment === 'function') {
        server.serializeAttachment({ code, playerId: player.id, token: player.token, isHost: player.isHost });
      }
      try {
        server.send(JSON.stringify({ type: 'state', event: 'connected', room: engine.buildSnapshotFor(player.id, Date.now()) }));
      } catch { /* ignore */ }
      return new Response(null, { status: 101, webSocket: client });
    }

    if (request.method === 'POST' && url.pathname.endsWith('/create')) {
      const parsed = await readJsonBody(request);
      if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
      const resumed = engine.isActive();
      const result = engine.createRoom(parsed.data, Date.now());
      if (result.ok) await this.flushPersistence();
      return jsonResponse(result, result.ok ? (resumed ? 200 : 201) : result.status);
    }

    if (request.method === 'GET' && url.pathname.endsWith('/preview')) {
      const preview = engine.getPublicPreview(now);
      if (!preview) return jsonResponse({ ok: false, error: 'Party room not found.' }, 404);
      return jsonResponse(preview, 200);
    }

    if (request.method === 'POST' && url.pathname.endsWith('/join')) {
      const parsed = await readJsonBody(request);
      if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
      const result = engine.joinRoom(parsed.data, Date.now());
      await this.flushPersistence();
      return jsonResponse(result, result.ok ? 200 : (result.status || 400));
    }

    if (request.method === 'GET' && url.pathname.endsWith('/state')) {
      if (!engine.isActive()) return jsonResponse({ ok: false, error: 'Party room has closed.' }, 404);
      const playerId = String(url.searchParams.get('playerId') || '');
      const token = String(url.searchParams.get('token') || '');
      const player = engine.verifyPlayer(playerId, token);
      if (!player) return jsonResponse({ ok: false, error: 'Unauthorized session.' }, 403);
      return jsonResponse({ ok: true, room: engine.buildSnapshotFor(player.id, Date.now()) }, 200);
    }

    if (request.method === 'POST' && url.pathname.endsWith('/action')) {
      const parsed = await readJsonBody(request);
      if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
      const result = await this.applyAction(engine, parsed.data);
      return jsonResponse(result, result.ok ? 200 : (result.status || 400));
    }

    return jsonResponse({ ok: false, error: 'Not found' }, 404);
  }
}

// ── LOCAL / IN-MEMORY STORE FOR `serve.js` & UNIT TESTS ────────────────────

const localDirectory = new PartyDirectoryEngine();
/** @type {Map<string, PartyRoomEngine>} */
const localRooms = new Map();

export function resetLocalPartyState() {
  localDirectory.rooms.clear();
  localDirectory.versions.clear();
  localRooms.clear();
}

function pruneLocalRooms(now = Date.now()) {
  for (const [code, room] of localRooms.entries()) {
    room.checkTimers(now);
    if (!room.isActive()) {
      localRooms.delete(code);
      localDirectory.upsert(code, null, now);
    }
  }
  if (localRooms.size > MAX_LOCAL_ROOMS) {
    const oldest = Array.from(localRooms.entries()).sort((a, b) => a[1].lastActivityAt - b[1].lastActivityAt);
    while (localRooms.size > MAX_LOCAL_ROOMS && oldest.length) {
      const [code] = oldest.shift();
      localRooms.delete(code);
      localDirectory.upsert(code, null, now);
    }
  }
}

async function readJsonBody(request) {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return { error: 'Payload too large.', status: 413 };
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return { error: 'Payload too large.', status: 413 };
  }
  if (!text.trim()) {
    return { data: {} };
  }
  try {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { error: 'JSON body must be an object.', status: 400 };
    }
    return { data };
  } catch {
    return { error: 'Malformed JSON body.', status: 400 };
  }
}

function hasDurableObjects(env) {
  return Boolean(
    env?.PARTY_ROOMS
    && typeof env.PARTY_ROOMS.idFromName === 'function'
    && env?.PARTY_DIRECTORY
    && typeof env.PARTY_DIRECTORY.idFromName === 'function',
  );
}

/**
 * Main Worker / local dev router for `/api/boss-quiz-party/*`.
 * NEVER reads or writes `env.LEADERBOARD` KV.
 */
export async function handleBossQuizPartyRequest(request, env = {}, options = {}) {
  const url = new URL(request.url);
  const now = options.now instanceof Date ? options.now.getTime() : (typeof options.now === 'number' ? options.now : Date.now());

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  const subPath = url.pathname.slice(PARTY_API_PREFIX.length).replace(/\/+$/, '') || '/';
  const useDo = hasDurableObjects(env);

  // 1. GET /api/boss-quiz-party/rooms — Browse public lobbies
  if (subPath === '/rooms' && request.method === 'GET') {
    const hasFilter = Boolean(url.searchParams.get('q') || url.searchParams.get('variant') || url.searchParams.get('difficulty') || url.searchParams.get('status'));
    if (useDo) {
      const edgeCache = !hasFilter && typeof caches !== 'undefined' ? caches.default : null;
      const cacheKey = edgeCache ? new Request(`${url.origin}${PARTY_API_PREFIX}/rooms`, { method: 'GET' }) : null;
      if (edgeCache && cacheKey) {
        const cached = await edgeCache.match(cacheKey);
        if (cached) return cached;
      }
      const dirStub = env.PARTY_DIRECTORY.get(env.PARTY_DIRECTORY.idFromName('global'));
      const res = await dirStub.fetch(new Request(`https://party-directory/list${url.search}`, { method: 'GET' }));
      if (edgeCache && cacheKey && res.ok) {
        const headers = new Headers(res.headers);
        headers.set('Cache-Control', 'public, max-age=3');
        const cacheable = new Response(res.body, { status: res.status, headers });
        options?.ctx?.waitUntil?.(edgeCache.put(cacheKey, cacheable.clone()));
        return cacheable;
      }
      return res;
    }
    pruneLocalRooms(now);
    const rooms = localDirectory.list({
      query: url.searchParams.get('q') || '',
      variant: url.searchParams.get('variant') || '',
      difficulty: url.searchParams.get('difficulty') || '',
      status: url.searchParams.get('status') || '',
    }, now);
    return jsonResponse({
      ok: true,
      wsEnabled: false,
      serverTime: now,
      rooms,
    }, 200, { 'Cache-Control': hasFilter ? 'no-store' : 'public, max-age=3' });
  }

  // 2. POST /api/boss-quiz-party/rooms — Create a new party room
  if (subPath === '/rooms' && request.method === 'POST') {
    const parsed = await readJsonBody(request);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

    const createRequestId = validRequestId(parsed.data.createRequestId);
    const fixedCode = createRequestId ? await roomCodeForRequest(createRequestId) : null;
    if (useDo) {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const code = fixedCode ?? generatePartyCode();
        const stub = env.PARTY_ROOMS.get(env.PARTY_ROOMS.idFromName(code));
        const res = await stub.fetch(new Request(`https://party-room/${code}/create?code=${code}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed.data),
        }));
        if (fixedCode || res.status !== 409) return res;
      }
      return jsonResponse({ ok: false, error: 'Could not allocate room code. Please try again.' }, 503);
    }

    pruneLocalRooms(now);
    let code = fixedCode ?? generatePartyCode();
    if (fixedCode && localRooms.has(code)) {
      const result = localRooms.get(code).createRoom(parsed.data, now);
      return jsonResponse(result, result.ok ? 200 : result.status);
    }
    for (let attempt = 0; attempt < 10 && localRooms.has(code); attempt += 1) {
      code = generatePartyCode();
    }
    if (localRooms.has(code)) {
      return jsonResponse({ ok: false, error: 'Could not allocate room code. Please try again.' }, 503);
    }
    const engine = new PartyRoomEngine(code, {
      onDirectorySync: (roomCode, summary, ts) => localDirectory.upsert(roomCode, summary, ts),
      shardLoader: options.shardLoader,
    });
    const result = engine.createRoom(parsed.data, now);
    localRooms.set(code, engine);
    return jsonResponse(result, 201);
  }

  // 3. Room-scoped endpoints: /rooms/:code[/(join|state|action|ws)]
  const roomMatch = /^\/rooms\/([a-zA-Z0-9]+)(?:\/(join|state|action|ws))?$/.exec(subPath);
  if (!roomMatch) {
    return jsonResponse({ ok: false, error: 'Unknown party API endpoint.' }, 404);
  }

  const code = normalizePartyCode(roomMatch[1]);
  const actionPath = roomMatch[2] || 'preview';
  if (!code) {
    return jsonResponse({ ok: false, error: 'Invalid room code format.' }, 400);
  }

  if (useDo) {
    const stub = env.PARTY_ROOMS.get(env.PARTY_ROOMS.idFromName(code));
    const targetUrl = new URL(`https://party-room/${code}/${actionPath}`);
    targetUrl.search = url.search;
    targetUrl.searchParams.set('code', code);

    if (actionPath === 'ws') {
      return stub.fetch(new Request(targetUrl.toString(), request));
    }
    return stub.fetch(new Request(targetUrl.toString(), {
      method: request.method,
      headers: request.headers,
      body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
    }));
  }

  // Local / in-memory execution
  pruneLocalRooms(now);
  const engine = localRooms.get(code);
  if (!engine || !engine.isActive()) {
    return jsonResponse({ ok: false, error: 'Party room not found or has ended.' }, 404);
  }

  if (actionPath === 'preview' && request.method === 'GET') {
    const preview = engine.getPublicPreview(now);
    if (!preview) return jsonResponse({ ok: false, error: 'Party room not found.' }, 404);
    return jsonResponse(preview, 200);
  }

  if (actionPath === 'join' && request.method === 'POST') {
    const parsed = await readJsonBody(request);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
    const result = engine.joinRoom(parsed.data, now);
    return jsonResponse(result, result.ok ? 200 : (result.status || 400));
  }

  if (actionPath === 'state' && request.method === 'GET') {
    const playerId = String(url.searchParams.get('playerId') || '');
    const token = String(url.searchParams.get('token') || '');
    const player = engine.verifyPlayer(playerId, token);
    if (!player) return jsonResponse({ ok: false, error: 'Unauthorized session.' }, 403);
    return jsonResponse({ ok: true, room: engine.buildSnapshotFor(player.id, now) }, 200);
  }

  if (actionPath === 'action' && request.method === 'POST') {
    const parsed = await readJsonBody(request);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
    const result = await engine.handleAction(parsed.data, now);
    if (!engine.isActive()) {
      localRooms.delete(code);
      localDirectory.upsert(code, null, now);
    }
    return jsonResponse(result, result.ok ? 200 : (result.status || 400));
  }

  if (actionPath === 'ws') {
    return jsonResponse({ ok: false, error: 'WebSockets require Cloudflare Durable Objects; use HTTP polling in local mode.' }, 426);
  }

  return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
}
