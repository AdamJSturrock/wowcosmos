// Multi-player Global Leaderboard API for WoWCosmos Games
// Supports "Who's That Raid Boss?!" (boss-quiz), "WoWGuesser" (wowguesser),
// and "Great Dark Beyond" Space Sim (space-sim).
// Backed by Cloudflare Workers KV (`env.LEADERBOARD`) with graceful offline fallback.

export const LEADERBOARD_API_PATH = '/api/leaderboard';
export const MAX_BUCKET_ENTRIES = 50;
export const DEFAULT_LIMIT = 25;
export const MAX_BODY_BYTES = 16 * 1024;

const VALID_GAMES = new Set(['boss-quiz', 'wowguesser', 'space-sim']);
const BOSS_QUIZ_VARIANTS = new Set(['raid-boss', 'world-boss', 'hero', 'battle-pet']);
const BOSS_QUIZ_MODES = new Set(['daily', 'ranked', 'endless']);
const BOSS_QUIZ_DIFFICULTIES = new Set(['easy', 'medium', 'hard', 'insane']);

const WOWGUESSER_MODES = new Set(['daily', 'classic', 'streak', 'ranked', 'endless']);
const WOWGUESSER_DIFFICULTIES = new Set(['normal', 'heroic', 'mythic']);

const SPACE_SIM_MODES = new Set(['daily', 'sortie', 'combat']);
const SPACE_SIM_DIFFICULTIES = new Set(['standard', 'heroic', 'mythic']);

const QUERY_VARIANTS = new Set(['raid-boss', 'world-boss', 'hero', 'battle-pet', 'all']);
const QUERY_MODES = new Set(['daily', 'ranked', 'endless', 'classic', 'streak', 'sortie', 'combat', 'all']);
const QUERY_DIFFICULTIES = new Set(['easy', 'medium', 'hard', 'insane', 'normal', 'standard', 'heroic', 'mythic', 'all']);

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_RE = /^[a-z0-9-]+$/;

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

export function currentUtcDateKey(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function sanitizeText(raw, { maxLen = 24, fallback = '' } = {}) {
  let str = String(raw ?? '');
  // Strip script/style blocks and any HTML tags or raw angle brackets
  str = str.replace(/<script\b[\s\S]*?<\/script>/gi, ' ');
  str = str.replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
  str = str.replace(/<[^>]*>/g, '');
  str = str.replace(/[<>]/g, '');
  // Strip ASCII & C1 control characters
  str = str.replace(/[\u0000-\u001F\u007F-\u009F]/g, '');
  // Collapse whitespace
  str = str.replace(/\s+/g, ' ').trim();
  if (str.length > maxLen) {
    str = str.slice(0, maxLen).trim();
  }
  return str || fallback;
}

export function sanitizeCallsign(raw) {
  return sanitizeText(raw, { maxLen: 24, fallback: 'Azeroth Explorer' });
}

export function sanitizeClientId(raw) {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
  return cleaned.length >= 4 ? cleaned : '';
}

export function hashPlayerIdentity(raw) {
  const str = String(raw || '').trim();
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i += 1) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(36).padStart(7, '0')}${(h2 >>> 0).toString(36).padStart(7, '0')}`;
}

export function resolveScoreCap(game, mode) {
  if (game === 'boss-quiz') {
    return mode === 'endless' ? 100000 : 30000;
  }
  if (game === 'wowguesser') {
    return 50000;
  }
  if (game === 'space-sim') {
    return 150000;
  }
  return 0;
}

export function compareLeaderboardEntries(a, b) {
  const scoreDiff = (Number(b.score) || 0) - (Number(a.score) || 0);
  if (scoreDiff !== 0) return scoreDiff;
  const accDiff = (Number(b.accuracy) || 0) - (Number(a.accuracy) || 0);
  if (accDiff !== 0) return accDiff;
  const streakDiff = (Number(b.bestStreak) || 0) - (Number(a.bestStreak) || 0);
  if (streakDiff !== 0) return streakDiff;
  return String(a.submittedAt || '').localeCompare(String(b.submittedAt || ''));
}

export function sortLeaderboardEntries(entries) {
  return [...entries].sort(compareLeaderboardEntries);
}

export function buildGetBucketKey({ game, variant = 'all', mode = 'all', dateKey = 'all' }, now = new Date()) {
  const isDaily = mode === 'daily' && dateKey !== 'all';
  const resolvedDate = DATE_KEY_RE.test(dateKey) ? dateKey : currentUtcDateKey(now);

  if (game === 'boss-quiz') {
    if (isDaily) {
      const v = BOSS_QUIZ_VARIANTS.has(variant) ? variant : 'all';
      return `lb:boss-quiz:daily:${v}:${resolvedDate}`;
    }
    if (BOSS_QUIZ_VARIANTS.has(variant)) {
      return `lb:boss-quiz:alltime:${variant}`;
    }
    return 'lb:boss-quiz:alltime:all';
  }

  if (game === 'space-sim') {
    if (isDaily) {
      return `lb:space-sim:daily:${resolvedDate}`;
    }
    return 'lb:space-sim:alltime';
  }

  // wowguesser
  if (isDaily) {
    return `lb:wowguesser:daily:${resolvedDate}`;
  }
  return 'lb:wowguesser:alltime';
}

export function buildWriteBucketKeys({ game, variant, mode, dateKey }) {
  if (game === 'boss-quiz') {
    const keys = [
      `lb:boss-quiz:alltime:${variant}`,
      'lb:boss-quiz:alltime:all',
    ];
    if (mode === 'daily' && DATE_KEY_RE.test(dateKey)) {
      keys.unshift(`lb:boss-quiz:daily:${variant}:${dateKey}`);
      keys.push(`lb:boss-quiz:daily:all:${dateKey}`);
    }
    return {
      primary: mode === 'daily' && DATE_KEY_RE.test(dateKey)
        ? `lb:boss-quiz:daily:${variant}:${dateKey}`
        : `lb:boss-quiz:alltime:${variant}`,
      all: keys,
    };
  }

  if (game === 'space-sim') {
    const keys = ['lb:space-sim:alltime'];
    if (mode === 'daily' && DATE_KEY_RE.test(dateKey)) {
      keys.unshift(`lb:space-sim:daily:${dateKey}`);
    }
    return {
      primary: mode === 'daily' && DATE_KEY_RE.test(dateKey)
        ? `lb:space-sim:daily:${dateKey}`
        : 'lb:space-sim:alltime',
      all: keys,
    };
  }

  // wowguesser
  const keys = ['lb:wowguesser:alltime'];
  if (mode === 'daily' && DATE_KEY_RE.test(dateKey)) {
    keys.unshift(`lb:wowguesser:daily:${dateKey}`);
  }
  return {
    primary: mode === 'daily' && DATE_KEY_RE.test(dateKey)
      ? `lb:wowguesser:daily:${dateKey}`
      : 'lb:wowguesser:alltime',
    all: keys,
  };
}

function entryDedupeKey(entry) {
  if (entry._dedupeKey) return entry._dedupeKey;
  return `${entry.playerId}|${entry.mode}|${entry.difficulty}|${entry.variant}`;
}

function toPublicEntry(stored, requesterPlayerId = '') {
  const pub = {
    id: stored.id,
    playerId: stored.playerId,
    game: stored.game,
    callsign: stored.callsign,
    variant: stored.variant,
    mode: stored.mode,
    difficulty: stored.difficulty,
    score: stored.score,
    maxScore: stored.maxScore,
    accuracy: stored.accuracy,
    bestStreak: stored.bestStreak,
    rankTitle: stored.rankTitle,
    dateKey: stored.dateKey,
    submittedAt: stored.submittedAt,
  };
  if (requesterPlayerId) {
    pub.isSelf = stored.playerId === requesterPlayerId;
  }
  return pub;
}

const BUCKET_CACHE_TTL_MS = 30 * 1000;
const BUCKET_EDGE_CACHE_TTL_SEC = 30;
const DAILY_KEY_TTL_SEC = 14 * 86400; // Auto-expire old daily buckets after 14 days
const bucketReadCache = new WeakMap();

function getKvCacheMap(kv) {
  let map = bucketReadCache.get(kv);
  if (!map) {
    map = new Map();
    bucketReadCache.set(kv, map);
  }
  return map;
}

function getEdgeCache() {
  return typeof caches !== 'undefined' && caches?.default ? caches.default : null;
}

function edgeBucketCacheKey(key) {
  return new Request(`https://wowcosmos.com/_internal/lb-bucket/${encodeURIComponent(key)}`, {
    method: 'GET',
  });
}

function storeBucketInCaches(kv, key, entries, json, ctx) {
  const nowMs = Date.now();
  const map = getKvCacheMap(kv);
  if (map.size > 256) {
    map.clear();
  }
  map.set(key, { entries, json, expiresAt: nowMs + BUCKET_CACHE_TTL_MS });

  const edgeCache = getEdgeCache();
  if (edgeCache) {
    const res = new Response(json, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${BUCKET_EDGE_CACHE_TTL_SEC}`,
      },
    });
    const putPromise = edgeCache.put(edgeBucketCacheKey(key), res).catch(() => {});
    if (ctx?.waitUntil) {
      ctx.waitUntil(putPromise);
    }
  }
}

async function readBucket(kv, key, { useCache = false, ctx = null } = {}) {
  const nowMs = Date.now();
  if (useCache) {
    const cached = getKvCacheMap(kv).get(key);
    if (cached && cached.expiresAt > nowMs) {
      return cached.entries;
    }
    const edgeCache = getEdgeCache();
    if (edgeCache) {
      try {
        const edgeRes = await edgeCache.match(edgeBucketCacheKey(key));
        if (edgeRes) {
          const text = await edgeRes.text();
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed)) {
            getKvCacheMap(kv).set(key, {
              entries: parsed,
              json: text,
              expiresAt: nowMs + BUCKET_CACHE_TTL_MS,
            });
            return parsed;
          }
        }
      } catch {
        // Fall through to KV read
      }
    }
  }

  try {
    const raw = useCache ? await kv.get(key, { cacheTtl: 60 }) : await kv.get(key);
    if (!raw) {
      if (useCache) storeBucketInCaches(kv, key, [], '[]', ctx);
      return [];
    }
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const entries = Array.isArray(parsed) ? parsed : [];
    if (useCache) {
      const json = typeof raw === 'string' ? raw : JSON.stringify(entries);
      storeBucketInCaches(kv, key, entries, json, ctx);
    }
    return entries;
  } catch {
    return [];
  }
}

async function upsertIntoBucket(kv, key, newEntry, { ctx = null } = {}) {
  const current = await readBucket(kv, key, { useCache: false });
  const prevJson = JSON.stringify(current);
  const list = current.map(item => ({ ...item }));
  const targetKey = entryDedupeKey(newEntry);
  const existingIndex = list.findIndex(item => entryDedupeKey(item) === targetKey);

  let winningEntry = newEntry;
  let improved = true;

  if (existingIndex >= 0) {
    const existing = list[existingIndex];
    if (newEntry.score > existing.score) {
      list[existingIndex] = newEntry;
    } else if (newEntry.score === existing.score && compareLeaderboardEntries(newEntry, existing) < 0) {
      list[existingIndex] = newEntry;
    } else {
      // Keep the player's higher score, while allowing them to update their callsign
      if (newEntry.callsign && newEntry.callsign !== existing.callsign) {
        const updated = { ...existing, callsign: newEntry.callsign };
        list[existingIndex] = updated;
        winningEntry = updated;
      } else {
        winningEntry = existing;
      }
      improved = false;
    }
  } else {
    list.push(newEntry);
  }

  const sorted = sortLeaderboardEntries(list).slice(0, MAX_BUCKET_ENTRIES);
  const nextJson = JSON.stringify(sorted);

  // Skip no-op KV writes (e.g. score didn't make top 50, or player didn't improve/rename)
  // to stay comfortably inside Cloudflare KV Free tier (1,000 writes/day) even under viral load.
  let written = false;
  if (nextJson !== prevJson) {
    try {
      const putOpts = key.includes(':daily:') ? { expirationTtl: DAILY_KEY_TTL_SEC } : undefined;
      if (putOpts) {
        await kv.put(key, nextJson, putOpts);
      } else {
        await kv.put(key, nextJson);
      }
      written = true;
    } catch {
      // Graceful quota-safe fallback: never crash with 500 if daily KV write limit is reached
      written = false;
    }
  }

  storeBucketInCaches(kv, key, sorted, nextJson, ctx);

  const rankIndex = sorted.findIndex(item => entryDedupeKey(item) === targetKey);
  return {
    entries: sorted,
    winningEntry,
    improved,
    written,
    rank: rankIndex >= 0 ? rankIndex + 1 : null,
  };
}

function clampNumber(val, min, max, decimals = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  const clamped = Math.max(min, Math.min(max, n));
  if (decimals <= 0) return Math.round(clamped);
  const factor = 10 ** decimals;
  return Math.round(clamped * factor) / factor;
}

function validatePostPayload(body, now = new Date()) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object' };
  }

  const game = String(body.game || '').trim().toLowerCase();
  if (!VALID_GAMES.has(game)) {
    return { error: 'Invalid game. Expected "boss-quiz", "wowguesser", or "space-sim".' };
  }

  let variant = String(body.variant ?? '').trim().toLowerCase();
  let mode = String(body.mode ?? '').trim().toLowerCase();
  let difficulty = String(body.difficulty ?? '').trim().toLowerCase();

  if (game === 'boss-quiz') {
    if (!variant) variant = 'raid-boss';
    if (!BOSS_QUIZ_VARIANTS.has(variant)) {
      return { error: 'Invalid variant for boss-quiz.' };
    }
    if (!mode) mode = 'ranked';
    if (!BOSS_QUIZ_MODES.has(mode)) {
      return { error: 'Invalid mode for boss-quiz.' };
    }
    if (!difficulty) difficulty = 'medium';
    if (!BOSS_QUIZ_DIFFICULTIES.has(difficulty)) {
      return { error: 'Invalid difficulty for boss-quiz.' };
    }
  } else if (game === 'space-sim') {
    if (!variant || !SLUG_RE.test(variant) || variant.length > 32) {
      variant = 'all';
    }
    if (!mode) mode = 'daily';
    if (!SPACE_SIM_MODES.has(mode)) {
      return { error: 'Invalid mode for space-sim.' };
    }
    if (!difficulty) difficulty = 'standard';
    if (!SPACE_SIM_DIFFICULTIES.has(difficulty)) {
      return { error: 'Invalid difficulty for space-sim.' };
    }
  } else {
    if (!variant || !SLUG_RE.test(variant) || variant.length > 32) {
      variant = 'all';
    }
    if (!mode) mode = 'classic';
    if (!WOWGUESSER_MODES.has(mode)) {
      return { error: 'Invalid mode for wowguesser.' };
    }
    if (!difficulty) difficulty = 'normal';
    if (!WOWGUESSER_DIFFICULTIES.has(difficulty)) {
      return { error: 'Invalid difficulty for wowguesser.' };
    }
  }

  const scoreCap = resolveScoreCap(game, mode);
  if (body.score === undefined || body.score === null || body.score === '') {
    return { error: 'Score is required.' };
  }
  const rawScore = Number(body.score);
  if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > scoreCap) {
    return { error: `Score must be between 0 and ${scoreCap}.` };
  }

  const scoreDecimals = game === 'wowguesser' ? 2 : 0;
  const score = clampNumber(rawScore, 0, scoreCap, scoreDecimals);

  const rawMax = body.maxScore !== undefined && body.maxScore !== null && body.maxScore !== ''
    ? Number(body.maxScore)
    : 0;
  const maxScore = Number.isFinite(rawMax) && rawMax >= 0
    ? clampNumber(rawMax, 0, scoreCap, scoreDecimals)
    : 0;

  const accuracy = body.accuracy !== undefined && body.accuracy !== null && body.accuracy !== ''
    ? clampNumber(body.accuracy, 0, 100, 1)
    : (maxScore > 0 ? clampNumber((score / maxScore) * 100, 0, 100, 1) : 0);

  const bestStreak = clampNumber(body.bestStreak ?? 0, 0, 500, 0);
  const callsign = sanitizeCallsign(body.callsign);
  const rankTitle = sanitizeText(body.rankTitle, { maxLen: 48, fallback: '' });

  const rawDateKey = String(body.dateKey ?? '').trim();
  const dateKey = DATE_KEY_RE.test(rawDateKey) ? rawDateKey : currentUtcDateKey(now);

  const clientId = sanitizeClientId(body.clientId);
  const identitySeed = clientId ? `cid:${clientId}` : `cs:${callsign.toLowerCase()}`;
  const playerId = hashPlayerIdentity(identitySeed);
  const dedupeKey = `${playerId}|${mode}|${difficulty}|${variant}`;
  const submittedAt = now.toISOString();

  return {
    entry: {
      id: `${playerId}-${mode}-${difficulty}-${variant}`,
      playerId,
      _dedupeKey: dedupeKey,
      game,
      callsign,
      variant,
      mode,
      difficulty,
      score,
      maxScore,
      accuracy,
      bestStreak,
      rankTitle,
      dateKey,
      submittedAt,
    },
    playerId,
  };
}

export async function handleLeaderboardRequest(request, env, options = {}) {
  const now = typeof options.now === 'function' ? options.now() : (options.now instanceof Date ? options.now : new Date());
  const method = (request.method || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        Allow: 'GET, POST, OPTIONS',
        'Cache-Control': 'no-store',
      },
    });
  }

  if (method !== 'GET' && method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed' }, 405, {
      Allow: 'GET, POST, OPTIONS',
    });
  }

  const kv = env?.LEADERBOARD;
  if (!kv || typeof kv.get !== 'function' || typeof kv.put !== 'function') {
    return jsonResponse({ ok: false, offline: true, entries: [], total: 0, scope: 'offline' }, 200);
  }

  if (method === 'GET') {
    const url = new URL(request.url);
    const game = (url.searchParams.get('game') || '').trim().toLowerCase();
    if (!VALID_GAMES.has(game)) {
      return jsonResponse({ ok: false, error: 'Invalid or missing game parameter.' }, 400);
    }

    const rawVariant = (url.searchParams.get('variant') || 'all').trim().toLowerCase();
    const variant = game === 'boss-quiz'
      ? (QUERY_VARIANTS.has(rawVariant) ? rawVariant : 'all')
      : (SLUG_RE.test(rawVariant) && rawVariant.length <= 32 ? rawVariant : 'all');

    const rawMode = (url.searchParams.get('mode') || 'all').trim().toLowerCase();
    const mode = QUERY_MODES.has(rawMode) ? rawMode : 'all';

    const rawDifficulty = (url.searchParams.get('difficulty') || 'all').trim().toLowerCase();
    const difficulty = QUERY_DIFFICULTIES.has(rawDifficulty) ? rawDifficulty : 'all';

    const rawDateKey = (url.searchParams.get('dateKey') || (mode === 'daily' ? currentUtcDateKey(now) : 'all')).trim();
    const dateKey = rawDateKey === 'all' || DATE_KEY_RE.test(rawDateKey)
      ? rawDateKey
      : (mode === 'daily' ? currentUtcDateKey(now) : 'all');

    const limitParam = Number(url.searchParams.get('limit'));
    const limit = Number.isFinite(limitParam) && limitParam > 0
      ? Math.min(MAX_BUCKET_ENTRIES, Math.max(1, Math.floor(limitParam)))
      : DEFAULT_LIMIT;

    const clientId = sanitizeClientId(url.searchParams.get('clientId'));
    const requesterPlayerId = clientId ? hashPlayerIdentity(`cid:${clientId}`) : '';

    const scope = buildGetBucketKey({ game, variant, mode, dateKey }, now);
    const bucketEntries = await readBucket(kv, scope, { useCache: true, ctx: options.ctx || null });

    const filtered = bucketEntries.filter((entry) => {
      if (variant !== 'all' && entry.variant !== variant) return false;
      if (mode !== 'all' && entry.mode !== mode) return false;
      if (difficulty !== 'all' && entry.difficulty !== difficulty) return false;
      if (dateKey !== 'all' && mode === 'daily' && entry.dateKey !== dateKey) return false;
      return true;
    });

    const sorted = sortLeaderboardEntries(filtered);
    const sliced = sorted.slice(0, limit).map(e => toPublicEntry(e, requesterPlayerId));

    return jsonResponse({
      ok: true,
      entries: sliced,
      total: sorted.length,
      scope,
    }, 200);
  }

  // POST /api/leaderboard
  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse({ ok: false, error: 'Could not read request body.' }, 400);
  }
  if (rawBody.length > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: 'Payload too large.' }, 413);
  }

  let parsedBody;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400);
  }

  const validated = validatePostPayload(parsedBody, now);
  if (validated.error) {
    return jsonResponse({ ok: false, error: validated.error }, 400);
  }

  const { entry, playerId } = validated;
  const buckets = buildWriteBucketKeys(entry);

  let primaryResult = null;
  for (const bucketKey of buckets.all) {
    const res = await upsertIntoBucket(kv, bucketKey, entry, { ctx: options.ctx || null });
    if (bucketKey === buckets.primary) {
      primaryResult = res;
    }
  }

  const publicEntries = (primaryResult?.entries || [])
    .slice(0, DEFAULT_LIMIT)
    .map(e => toPublicEntry(e, playerId));

  return jsonResponse({
    ok: true,
    entry: toPublicEntry(primaryResult?.winningEntry || entry, playerId),
    improved: primaryResult?.improved ?? true,
    rank: primaryResult?.rank ?? null,
    entries: publicEntries,
    total: primaryResult?.entries?.length || 0,
    scope: buckets.primary,
  }, 200);
}

/**
 * In-memory KV mock compatible with Cloudflare KV's get/put API.
 * Used by local dev server (`serve.js`) and unit tests.
 */
export function createMemoryKv(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    async get(key, type) {
      if (!store.has(key)) return null;
      const val = store.get(key);
      if (type === 'json') {
        return typeof val === 'string' ? JSON.parse(val) : val;
      }
      return typeof val === 'string' ? val : JSON.stringify(val);
    },
    async put(key, value) {
      store.set(key, typeof value === 'string' ? value : JSON.stringify(value));
    },
    async delete(key) {
      store.delete(key);
    },
    _dump() {
      return Object.fromEntries(store.entries());
    },
  };
}
