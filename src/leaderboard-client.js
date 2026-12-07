// Shared Global Leaderboard & Native Share Client for WoWCosmos Games
// Used by Who's That Raid Boss?! (/boss-quiz/) and WoWGuesser (/play/)

const CLIENT_ID_KEY = 'wowcosmos-lb-client-id-v1';
const CALLSIGN_KEY = 'wowcosmos-lb-callsign-v1';
const BOSS_QUIZ_STORAGE_KEY = 'wowcosmos-boss-quiz-v1';
const DEFAULT_ENDPOINT = '/api/leaderboard';
const DEFAULT_TIMEOUT_MS = 4000;

let memoryClientId = '';

function generateClientUuid() {
  try {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
  } catch {
    // Fall back to deterministic-length pseudo-random ID
  }
  const rand = () => Math.random().toString(36).slice(2, 10);
  return `wc-${Date.now().toString(36)}-${rand()}-${rand()}`;
}

/**
 * Returns a persistent anonymous UUID stored in localStorage so a player's
 * best score updates cleanly per bucket without duplicating rows.
 */
export function getOrCreateClientId() {
  if (memoryClientId) return memoryClientId;
  try {
    const storage = globalThis.localStorage;
    if (storage) {
      const existing = storage.getItem(CLIENT_ID_KEY);
      if (existing && existing.trim().length >= 8) {
        memoryClientId = existing.trim();
        return memoryClientId;
      }
      const created = generateClientUuid();
      storage.setItem(CLIENT_ID_KEY, created);
      memoryClientId = created;
      return memoryClientId;
    }
  } catch {
    // Private browsing or non-browser environment
  }
  memoryClientId = generateClientUuid();
  return memoryClientId;
}

/**
 * Reads the player's preferred global leaderboard callsign (shared across games).
 */
export function getSavedCallsign(fallback = '') {
  try {
    const storage = globalThis.localStorage;
    if (!storage) return fallback;
    const direct = storage.getItem(CALLSIGN_KEY);
    if (direct && direct.trim()) return direct.trim().slice(0, 24);
    const bossQuizRaw = storage.getItem(BOSS_QUIZ_STORAGE_KEY);
    if (bossQuizRaw) {
      const parsed = JSON.parse(bossQuizRaw);
      if (parsed?.callsign && typeof parsed.callsign === 'string' && parsed.callsign.trim()) {
        return parsed.callsign.trim().slice(0, 24);
      }
    }
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

/**
 * Persists the player's preferred global leaderboard callsign.
 */
export function saveCallsign(raw) {
  const cleaned = String(raw ?? '').trim().slice(0, 24);
  if (!cleaned) return '';
  try {
    globalThis.localStorage?.setItem(CALLSIGN_KEY, cleaned);
  } catch {
    // Ignore storage errors
  }
  return cleaned;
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

/**
 * Fetches global leaderboard entries from `/api/leaderboard` with a 4s timeout.
 * Never throws; returns `{ ok, entries, total, scope, offline }`.
 */
export async function fetchGlobalLeaderboard({
  game,
  variant = 'all',
  mode = 'all',
  difficulty = 'all',
  dateKey = 'all',
  limit = 25,
  clientId,
  endpoint = DEFAULT_ENDPOINT,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  if (!game || typeof fetch !== 'function') {
    return { ok: false, offline: true, entries: [], total: 0, scope: '' };
  }

  try {
    const params = new URLSearchParams();
    params.set('game', String(game));
    if (variant) params.set('variant', String(variant));
    if (mode) params.set('mode', String(mode));
    if (difficulty) params.set('difficulty', String(difficulty));
    if (dateKey) params.set('dateKey', String(dateKey));
    if (Number.isFinite(Number(limit)) && Number(limit) > 0) {
      params.set('limit', String(Math.floor(Number(limit))));
    }
    const cid = clientId || getOrCreateClientId();
    if (cid) params.set('clientId', cid);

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
      return {
        ok: false,
        offline: !res || res.status === 429 || res.status === 503 || res.status === 404,
        entries: [],
        total: 0,
        scope: '',
      };
    }

    const data = await res.json();
    return {
      ok: Boolean(data?.ok),
      offline: Boolean(data?.offline),
      entries: Array.isArray(data?.entries) ? data.entries : [],
      total: Number(data?.total) || 0,
      scope: typeof data?.scope === 'string' ? data.scope : '',
    };
  } catch {
    return { ok: false, offline: true, entries: [], total: 0, scope: '' };
  }
}

/**
 * Submits a player's score to `/api/leaderboard` with persistent `clientId`.
 * Never throws; returns `{ ok, rank, entries, entry, improved, total, scope, offline }`.
 */
export async function submitGlobalScore(
  payload = {},
  { endpoint = DEFAULT_ENDPOINT, timeoutMs = DEFAULT_TIMEOUT_MS } = {},
) {
  if (!payload || !payload.game || typeof fetch !== 'function') {
    return { ok: false, offline: true, rank: null, entries: [], entry: null, improved: false, total: 0, scope: '' };
  }

  try {
    const body = {
      ...payload,
      clientId: payload.clientId || getOrCreateClientId(),
    };

    const res = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
      },
      timeoutMs,
    );

    if (!res || !res.ok) {
      let errMsg = '';
      try {
        const errData = await res.json();
        errMsg = errData?.error || '';
      } catch {
        // Ignore parse failures on error responses
      }
      return {
        ok: false,
        offline: !res || res.status === 429 || res.status === 503 || res.status === 404,
        rank: null,
        entries: [],
        entry: null,
        improved: false,
        total: 0,
        scope: '',
        error: errMsg,
      };
    }

    const data = await res.json();
    return {
      ok: Boolean(data?.ok),
      offline: Boolean(data?.offline),
      rank: Number.isFinite(data?.rank) ? data.rank : null,
      entries: Array.isArray(data?.entries) ? data.entries : [],
      entry: data?.entry || null,
      improved: Boolean(data?.improved),
      total: Number(data?.total) || 0,
      scope: typeof data?.scope === 'string' ? data.scope : '',
      error: typeof data?.error === 'string' ? data.error : '',
    };
  } catch {
    return { ok: false, offline: true, rank: null, entries: [], entry: null, improved: false, total: 0, scope: '' };
  }
}

function legacyExecCopy(text) {
  if (typeof document === 'undefined' || !document.body) return false;
  const previousFocus = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0;pointer-events:none';
  document.body.append(field);
  field.focus({ preventScroll: true });
  field.select();
  try {
    return Boolean(document.execCommand('copy'));
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus?.({ preventScroll: true });
  }
}

async function copyString(text) {
  if (!text) return false;
  try {
    if (globalThis.navigator?.clipboard?.writeText) {
      await globalThis.navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy copy
  }
  return legacyExecCopy(text);
}

function shouldPreferNativeShare() {
  const nav = globalThis.navigator;
  if (!nav || typeof nav.share !== 'function') return false;
  if (typeof window === 'undefined') return true;
  if (nav.userAgentData?.mobile) return true;
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent || '')) return true;
  if (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) {
    return true;
  }
  return false;
}

/**
 * Shares score/challenge text using `navigator.share` on supported mobile devices,
 * falling back cleanly to `navigator.clipboard.writeText` and legacy textarea copy.
 * Returns `'shared' | 'copied' | 'failed'`.
 */
export async function shareScoreText({ title = '', text = '', url = '', preferNativeShare } = {}) {
  const cleanTitle = String(title || '').trim();
  const cleanText = String(text || '').trim();
  const cleanUrl = String(url || '').trim();

  const useShare = preferNativeShare !== undefined
    ? Boolean(preferNativeShare && typeof globalThis.navigator?.share === 'function')
    : shouldPreferNativeShare();

  if (useShare && typeof globalThis.navigator?.share === 'function') {
    const shareData = {};
    if (cleanTitle) shareData.title = cleanTitle;
    if (cleanText) shareData.text = cleanText;
    if (cleanUrl && (!cleanText || !cleanText.includes(cleanUrl))) {
      shareData.url = cleanUrl;
    }
    const canShare = typeof globalThis.navigator.canShare === 'function'
      ? (() => { try { return globalThis.navigator.canShare(shareData); } catch { return true; } })()
      : true;

    if (canShare && Object.keys(shareData).length > 0) {
      try {
        await globalThis.navigator.share(shareData);
        return 'shared';
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return 'failed';
        }
        // Fall through to clipboard copy if share failed for non-cancellation reason
      }
    }
  }

  let clipboardPayload = cleanText;
  if (cleanUrl) {
    if (!clipboardPayload) clipboardPayload = cleanUrl;
    else if (!clipboardPayload.includes(cleanUrl)) clipboardPayload = `${clipboardPayload}\n${cleanUrl}`;
  } else if (!clipboardPayload) {
    clipboardPayload = cleanTitle;
  }

  const copied = await copyString(clipboardPayload);
  return copied ? 'copied' : 'failed';
}

export const shareOrCopyScore = shareScoreText;
