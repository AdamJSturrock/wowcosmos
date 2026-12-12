// Multi-player Global Leaderboard API for WoWCosmos Games
// Supports "Who's That Raid Boss?!" (boss-quiz), "WoWGuesser" (wowguesser),
// and "Great Dark Beyond" Space Sim (space-sim).
// Backed by a SQLite Durable Object with legacy KV seeding and a local KV fallback.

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
const PARTITIONED_VARIANTS = {
  'wowguesser': new Set(['all', 'classic', 'outland-draenor', 'northrend', 'pandaria', 'broken-isles', 'bfa', 'modern', 'capitals']),
  'space-sim': new Set([
    'all', 'the-vindicaar', 'immortal-squadron-fighter', 'the-fel-hammer', 'micronax', 'the-xenedar', 'the-exodar',
    'the-skybreaker', 'orgrims-hammer', 'the-genedar', 'tempest-keep', 'legion-destroyer',
  ]),
};

const QUERY_VARIANTS = new Set(['raid-boss', 'world-boss', 'hero', 'battle-pet', 'all']);
const QUERY_MODES = new Set(['daily', 'ranked', 'endless', 'classic', 'streak', 'sortie', 'combat', 'all']);
const QUERY_DIFFICULTIES = new Set(['easy', 'medium', 'hard', 'insane', 'normal', 'standard', 'heroic', 'mythic', 'all']);

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
function isDateKey(value) {
  if (!DATE_KEY_RE.test(value)) return false;
  const ms = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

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
  // Strip control characters including controls that change surrounding text direction.
  str = str.replace(/[\u0000-\u001F\u007F-\u009F\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '');
  // Collapse whitespace
  str = str.replace(/\s+/g, ' ').trim();
  if (str.length > maxLen) {
    str = Array.from(str).slice(0, maxLen).join('').trim();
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

export function buildGetBucketKey({ game, variant = 'all', mode = 'all', dateKey }, now = new Date()) {
  const isDaily = mode === 'daily' && dateKey !== 'all';
  const resolvedDate = isDateKey(dateKey) ? dateKey : currentUtcDateKey(now);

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

  const raw = useCache ? await kv.get(key, { cacheTtl: 60 }) : await kv.get(key);
  const entries = raw == null ? [] : (typeof raw === 'string' ? JSON.parse(raw) : raw);
  if (!Array.isArray(entries)) throw new Error('Invalid leaderboard bucket');
  if (useCache) storeBucketInCaches(kv, key, entries, JSON.stringify(entries), ctx);
  return entries;
}

function chooseScore(existing, entry) {
  if (!existing || compareLeaderboardEntries(entry, existing) < 0) {
    return { winningEntry: entry, improved: true };
  }
  if (entry.callsign && entry.callsign !== existing.callsign) {
    return { winningEntry: { ...existing, callsign: entry.callsign }, improved: false };
  }
  return { winningEntry: existing, improved: false };
}

function matchesCategory(entry, { variant, mode, difficulty }, exactVariant = false) {
  return (entry.variant === variant || (!exactVariant && variant === 'all'))
    && (mode === 'all' || entry.mode === mode)
    && (difficulty === 'all' || entry.difficulty === difficulty);
}

function variantPartition(entry) {
  return entry.game === 'boss-quiz' || PARTITIONED_VARIANTS[entry.game]?.has(entry.variant) ? entry.variant : '';
}

async function upsertIntoBucket(kv, key, newEntry, { ctx = null } = {}) {
  const current = await readBucket(kv, key);
  const prevJson = JSON.stringify(current);
  const targetKey = entryDedupeKey(newEntry);
  const existing = current.find(item => entryDedupeKey(item) === targetKey);
  const result = chooseScore(existing, newEntry);

  // Preserve insertion order for entries that fully tie.
  const partitionCounts = new Map();
  const sorted = sortLeaderboardEntries(current.map(item => item === existing ? result.winningEntry : item)
    .concat(existing ? [] : [result.winningEntry])).filter(item => {
    const partition = `${item.mode}|${item.difficulty}|${variantPartition(item)}`;
    const count = (partitionCounts.get(partition) || 0) + 1;
    partitionCounts.set(partition, count);
    return count <= MAX_BUCKET_ENTRIES;
  });
  const nextJson = JSON.stringify(sorted);
  if (nextJson !== prevJson) {
    if (key.includes(':daily:')) await kv.put(key, nextJson, { expirationTtl: DAILY_KEY_TTL_SEC });
    else await kv.put(key, nextJson);
  }

  storeBucketInCaches(kv, key, sorted, nextJson, ctx);
  return { entries: sorted.filter(item => matchesCategory(item, newEntry, true)), ...result };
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
  if (typeof body.score !== 'number' && (typeof body.score !== 'string' || !body.score.trim())) {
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
  const today = currentUtcDateKey(now);
  const yesterday = currentUtcDateKey(new Date(now.getTime() - 86400000));
  if (mode === 'daily' && rawDateKey && rawDateKey !== today && rawDateKey !== yesterday) {
    return { error: 'Daily scores must be from today or yesterday (UTC).' };
  }
  const dateKey = isDateKey(rawDateKey) ? rawDateKey : today;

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
  const store = env?.LEADERBOARD_STORE;
  if (!store && (!kv || typeof kv.get !== 'function' || typeof kv.put !== 'function')) {
    return offlineResponse();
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
    const dateKey = rawDateKey === 'all' || isDateKey(rawDateKey)
      ? rawDateKey
      : (mode === 'daily' ? currentUtcDateKey(now) : 'all');

    const limitParam = Number(url.searchParams.get('limit'));
    const limit = Number.isFinite(limitParam) && limitParam > 0
      ? Math.min(MAX_BUCKET_ENTRIES, Math.max(1, Math.floor(limitParam)))
      : DEFAULT_LIMIT;

    const clientId = sanitizeClientId(url.searchParams.get('clientId'));
    const requesterPlayerId = clientId ? hashPlayerIdentity(`cid:${clientId}`) : '';

    const scope = buildGetBucketKey({ game, variant, mode, dateKey }, now);
    const query = { variant, mode, difficulty };
    if (store) return forwardToStore(store, game, { scope, query, requesterPlayerId, limit, nowMs: now.getTime() });
    try {
      const bucketEntries = await readBucket(kv, scope, { useCache: true, ctx: options.ctx || null });
      const entries = bucketEntries.filter(entry => matchesCategory(entry, query)).slice(0, MAX_BUCKET_ENTRIES);
      return leaderboardResponse(scope, entries, requesterPlayerId, limit);
    } catch {
      return offlineResponse();
    }
  }

  // Read only up to the byte limit, including when Content-Length is unavailable.
  if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: 'Payload too large.' }, 413);
  }
  let rawBody;
  try {
    const reader = request.body?.getReader();
    if (!reader) return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400);
    const decoder = new TextDecoder();
    let length = 0;
    rawBody = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BODY_BYTES) {
        reader.cancel().catch(() => {});
        return jsonResponse({ ok: false, error: 'Payload too large.' }, 413);
      }
      rawBody += decoder.decode(value, { stream: true });
    }
    rawBody += decoder.decode();
  } catch {
    return jsonResponse({ ok: false, error: 'Could not read request body.' }, 400);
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

  const { entry } = validated;
  if (store) return forwardToStore(store, entry.game, { entry, nowMs: now.getTime() });

  const buckets = buildWriteBucketKeys(entry);
  try {
    return await serializeKvWrite(kv, async () => {
      let primaryResult;
      for (const scope of buckets.all) {
        const result = await upsertIntoBucket(kv, scope, entry, { ctx: options.ctx || null });
        if (scope === buckets.primary) primaryResult = result;
      }
      return submissionResponse(buckets.primary, entry, primaryResult);
    });
  } catch {
    return offlineResponse();
  }
}

function offlineResponse() {
  return jsonResponse({ ok: false, offline: true, entries: [], total: 0, scope: 'offline' });
}

function leaderboardResponse(scope, entries, playerId, limit) {
  return jsonResponse({
    ok: true,
    entries: entries.slice(0, limit).map(entry => toPublicEntry(entry, playerId)),
    total: entries.length,
    scope,
  });
}

function submissionResponse(scope, entry, { entries, winningEntry, improved }) {
  const rankIndex = entries.findIndex(item => entryDedupeKey(item) === entryDedupeKey(entry));
  return jsonResponse({
    ok: true,
    entry: toPublicEntry(winningEntry, entry.playerId),
    improved: improved && rankIndex >= 0,
    rank: rankIndex >= 0 ? rankIndex + 1 : null,
    entries: entries.slice(0, DEFAULT_LIMIT).map(item => toPublicEntry(item, entry.playerId)),
    total: entries.length,
    scope,
  });
}

const kvWriteQueue = new WeakMap();
async function serializeKvWrite(kv, task) {
  const pending = (kvWriteQueue.get(kv) || Promise.resolve()).then(task, task);
  kvWriteQueue.set(kv, pending);
  try {
    return await pending;
  } finally {
    if (kvWriteQueue.get(kv) === pending) kvWriteQueue.delete(kv);
  }
}

async function forwardToStore(store, game, input) {
  try {
    const response = await store.get(store.idFromName(game)).fetch('https://leaderboard.internal/', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return response.ok ? response : offlineResponse();
  } catch {
    return offlineResponse();
  }
}

const ENTRY_ORDER = 'score DESC, accuracy DESC, best_streak DESC, submitted_at ASC, rowid ASC';
const HOUR_MS = 3600000;

// One object per game serializes migration and scoring. All boards updated by a
// submission commit inside one SQLite transaction, including the combined board.
export class LeaderboardStore {
  constructor(state, env) {
    this.state = state;
    this.sql = state.storage.sql;
    this.kv = env.LEADERBOARD;
    this.tail = Promise.resolve();
    this.lastPurgeHour = -1;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS buckets (name TEXT PRIMARY KEY, expires_at INTEGER);
      CREATE TABLE IF NOT EXISTS applied_migrations (name TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS entries (
        bucket TEXT NOT NULL, id TEXT NOT NULL, mode TEXT NOT NULL, difficulty TEXT NOT NULL,
        variant TEXT NOT NULL, partition_variant TEXT NOT NULL,
        score REAL NOT NULL, accuracy REAL NOT NULL, best_streak INTEGER NOT NULL,
        submitted_at TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY (bucket, id)
      );
      CREATE INDEX IF NOT EXISTS entry_categories
        ON entries(bucket, mode, difficulty, partition_variant);
      CREATE INDEX IF NOT EXISTS entry_order
        ON entries(bucket, score DESC, accuracy DESC, best_streak DESC, submitted_at);
    `);
    this.partitionExistingEntries();
  }

  partitionExistingEntries() {
    const migration = 'categories-by-variant';
    if (this.sql.exec('SELECT 1 FROM applied_migrations WHERE name = ?', migration).toArray().length) return;
    this.state.storage.transactionSync(() => {
      for (const [game, variants] of Object.entries(PARTITIONED_VARIANTS)) {
        const slots = Array.from(variants, () => '?').join(', ');
        this.sql.exec(`
          UPDATE entries SET partition_variant = variant
          WHERE bucket LIKE ? AND variant IN (${slots})
        `, `lb:${game}:%`, ...variants);
      }
      this.sql.exec('INSERT INTO applied_migrations (name) VALUES (?)', migration);
    });
  }

  async fetch(request) {
    try {
      const input = await request.json();
      const run = this.tail.then(() => this.handle(input));
      this.tail = run.catch(() => {});
      return await run;
    } catch {
      return offlineResponse();
    }
  }

  async handle({ scope, query, requesterPlayerId, limit, entry, nowMs }) {
    const scopes = entry ? buildWriteBucketKeys(entry) : { all: [scope] };
    const hour = Math.floor(nowMs / HOUR_MS);
    if (hour !== this.lastPurgeHour) {
      this.state.storage.transactionSync(() => {
        this.sql.exec('DELETE FROM entries WHERE bucket IN (SELECT name FROM buckets WHERE expires_at <= ?)', nowMs);
        this.sql.exec('DELETE FROM buckets WHERE expires_at <= ?', nowMs);
      });
      this.lastPurgeHour = hour;
    }
    for (const key of scopes.all) await this.seedBucket(key, nowMs);
    if (!entry) {
      return leaderboardResponse(scope, this.readCategory(scope, query), requesterPlayerId, limit);
    }

    const result = this.state.storage.transactionSync(() => {
      let primary;
      for (const key of scopes.all) {
        const id = entryDedupeKey(entry);
        const row = this.sql.exec('SELECT payload FROM entries WHERE bucket = ? AND id = ?', key, id).toArray()[0];
        const existing = row ? JSON.parse(row.payload) : null;
        const chosen = chooseScore(existing, entry);
        if (chosen.winningEntry !== existing) this.putEntry(key, chosen.winningEntry);
        if (key === scopes.primary) primary = chosen;
      }
      return { ...primary, entries: this.readCategory(scopes.primary, entry, { exactVariant: true }) };
    });
    return submissionResponse(scopes.primary, entry, result);
  }

  async seedBucket(key, nowMs) {
    if (this.sql.exec('SELECT 1 FROM buckets WHERE name = ?', key).toArray().length) return;
    const date = key.includes(':daily:') ? key.slice(-10) : null;
    const start = date ? Date.parse(date + 'T00:00:00Z') : null;
    const expiresAt = start == null ? null : start + DAILY_KEY_TTL_SEC * 1000;
    if (start != null && (start > nowMs || expiresAt <= nowMs)) return;
    const legacy = this.kv ? await readBucket(this.kv, key) : [];
    this.state.storage.transactionSync(() => {
      this.sql.exec('INSERT INTO buckets (name, expires_at) VALUES (?, ?)', key, expiresAt);
      for (const entry of legacy) this.putEntry(key, entry);
    });
  }

  putEntry(bucket, entry) {
    // Keep a full board for each playable category. Other accepted legacy
    // slugs share one partition so category count stays bounded.
    const partitionVariant = variantPartition(entry);
    this.sql.exec(`
      INSERT INTO entries (bucket, id, mode, difficulty, variant, partition_variant,
        score, accuracy, best_streak, submitted_at, payload)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (bucket, id) DO UPDATE SET score = excluded.score, accuracy = excluded.accuracy,
        best_streak = excluded.best_streak, submitted_at = excluded.submitted_at, payload = excluded.payload
    `, bucket, entryDedupeKey(entry), entry.mode, entry.difficulty, entry.variant, partitionVariant,
    entry.score, entry.accuracy, entry.bestStreak, entry.submittedAt, JSON.stringify(entry));
    this.sql.exec(`
      DELETE FROM entries WHERE rowid IN (
        SELECT rowid FROM entries WHERE bucket = ? AND mode = ? AND difficulty = ? AND partition_variant = ?
        ORDER BY ${ENTRY_ORDER} LIMIT -1 OFFSET ?
      )
    `, bucket, entry.mode, entry.difficulty, partitionVariant, MAX_BUCKET_ENTRIES);
  }

  readCategory(bucket, query, { exactVariant = false } = {}) {
    const clauses = ['bucket = ?'];
    const values = [bucket];
    for (const column of ['variant', 'mode', 'difficulty']) {
      if (query[column] === 'all' && !(column === 'variant' && exactVariant)) continue;
      clauses.push(`${column} = ?`);
      values.push(query[column]);
    }
    return this.sql.exec(`
      SELECT payload FROM entries WHERE ${clauses.join(' AND ')}
      ORDER BY ${ENTRY_ORDER} LIMIT ?
    `, ...values, MAX_BUCKET_ENTRIES).toArray().map(row => JSON.parse(row.payload));
  }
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
