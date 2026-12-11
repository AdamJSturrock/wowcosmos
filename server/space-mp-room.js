/**
 * Great Dark Beyond — Online Space Dogfighting Multiplayer Server
 *
 * Dual-mode architecture (zero external npm dependencies):
 *   1. Cloudflare Workers Durable Object (`SpaceDogfightRoom`) with
 *      Hibernatable WebSocket API + standard WebSocketPair support.
 *   2. Zero-DO HTTP JSON Relay (`handleSpaceMpRequest`) backed by in-memory
 *      room state + free Cloudflare Edge Cache (`caches.default`) PoP sync,
 *      so both `node serve.js` and Free-tier Cloudflare Workers work at $0
 *      without consuming KV write quota.
 */

export const SPACE_MP_API_PREFIX = '/api/space-mp';

export const ARENA_SECTORS = [
  'azeroth-system',
  'argus-system',
  'void-reach',
  'mardum-front',
  'outland-nether',
  'draenor-system',
];

export const MAX_ROOM_PLAYERS = 16;
export const MAX_DAMAGE_PER_HIT = 450;
export const KILL_SCORE_AWARD = 250;
export const MAX_BODY_BYTES = 24 * 1024;

const WS_STALE_MS = 12000;
const RELAY_STALE_MS = 12000;
const BACKGROUND_STALE_MS = 90000;
const SNAPSHOT_THROTTLE_MS = 55; // ~18 Hz
const EVENT_TTL_MS = 10000;
const MAX_ROOM_EVENTS = 64;
const MAX_EVENTS_PER_SYNC = 16;
const EDGE_CACHE_TTL_SECONDS = 30;
const RETIRED_TTL_MS = BACKGROUND_STALE_MS + EDGE_CACHE_TTL_SECONDS * 1000;
const EDGE_CACHE_READ_MIN_MS = 400;
const EDGE_CACHE_WRITE_MIN_MS = 900;
const MAX_CUSTOM_RELAY_ROOMS = 64;
const POS_BOUND = 250000;
const VEL_BOUND = 4000;

const VALID_SHIP_IDS = new Set([
  'the-vindicaar',
  'immortal-squadron-fighter',
  'the-fel-hammer',
  'micronax',
  'the-xenedar',
  'the-exodar',
  'tempest-keep',
  'the-genedar',
]);

const VALID_TEAMS = new Set(['free', 'vanguard', 'raider']);
const VALID_FIRE_KINDS = new Set(['cannon', 'missile', 'ultimate']);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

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

// ── STRICT INPUT SANITIZATION ─────────────────────────────────────────────

export function sanitizeText(raw, { maxLen = 20, fallback = '' } = {}) {
  let str = String(raw ?? '');
  str = str.replace(/<script\b[\s\S]*?<\/script>/gi, ' ');
  str = str.replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
  str = str.replace(/<[^>]*>/g, '');
  str = str.replace(/[<>]/g, '');
  str = str.replace(/[\u0000-\u001F\u007F-\u009F]/g, '');
  str = str.replace(/\s+/g, ' ').trim();
  if (str.length > maxLen) {
    str = str.slice(0, maxLen).trim();
  }
  return str || fallback;
}

export function sanitizeCallsign(raw) {
  return sanitizeText(raw, { maxLen: 20, fallback: 'Azeroth Pilot' });
}

export function sanitizeEmote(raw) {
  return sanitizeText(raw, { maxLen: 48, fallback: '' });
}

export function sanitizeWeaponName(raw) {
  return sanitizeText(raw, { maxLen: 32, fallback: 'Plasma Cannon' });
}

export function sanitizeRoomSlug(raw) {
  const cleaned = String(raw ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || ARENA_SECTORS[0];
}

export function sanitizePlayerId(raw) {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 48);
  return cleaned.length >= 4 ? cleaned : '';
}

function generatePlayerId() {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36).slice(-5);
  return `p_${ts}${rand}`;
}

async function hashSessionKey(raw) {
  if (typeof raw !== 'string' || !/^[a-f0-9]{48}$/.test(raw)) return null;
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function allowedSession(player, sessionHash) {
  return !player?._sessionHash || player._sessionHash === sessionHash;
}

function playerIsStale(player, now, activeMs) {
  const limit = player.background ? BACKGROUND_STALE_MS : activeMs;
  return now - player.lastSeen > limit;
}

export function sanitizeShipId(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  return VALID_SHIP_IDS.has(s) ? s : 'the-vindicaar';
}

function sanitizeTeam(raw) {
  const t = String(raw ?? '').trim().toLowerCase();
  return VALID_TEAMS.has(t) ? t : 'free';
}

function sanitizeFireKind(raw) {
  const k = String(raw ?? '').trim().toLowerCase();
  return VALID_FIRE_KINDS.has(k) ? k : 'cannon';
}

function sanitizeColor(raw) {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (HEX_COLOR_RE.test(trimmed)) return trimmed.toLowerCase();
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const clamped = Math.max(0, Math.min(0xffffff, Math.floor(raw)));
    return `#${clamped.toString(16).padStart(6, '0')}`;
  }
  return '#ffdc7a';
}

function clampFinite(val, min, max, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeVec3(raw, bound = POS_BOUND, fallback = [0, 0, 0]) {
  if (!Array.isArray(raw) || raw.length < 3) return [...fallback];
  return [
    Math.round(clampFinite(raw[0], -bound, bound, fallback[0]) * 100) / 100,
    Math.round(clampFinite(raw[1], -bound, bound, fallback[1]) * 100) / 100,
    Math.round(clampFinite(raw[2], -bound, bound, fallback[2]) * 100) / 100,
  ];
}

function sanitizeDir3(raw) {
  if (!Array.isArray(raw) || raw.length < 3) return [0, 0, -1];
  const x = clampFinite(raw[0], -10, 10, 0);
  const y = clampFinite(raw[1], -10, 10, 0);
  const z = clampFinite(raw[2], -10, 10, -1);
  const len = Math.hypot(x, y, z);
  if (len < 1e-5) return [0, 0, -1];
  return [
    Math.round((x / len) * 10000) / 10000,
    Math.round((y / len) * 10000) / 10000,
    Math.round((z / len) * 10000) / 10000,
  ];
}

function sanitizeQuat(raw) {
  if (!Array.isArray(raw) || raw.length < 4) return [0, 0, 0, 1];
  const x = clampFinite(raw[0], -1, 1, 0);
  const y = clampFinite(raw[1], -1, 1, 0);
  const z = clampFinite(raw[2], -1, 1, 0);
  const w = clampFinite(raw[3], -1, 1, 1);
  const len = Math.hypot(x, y, z, w);
  if (len < 1e-5) return [0, 0, 0, 1];
  return [
    Math.round((x / len) * 10000) / 10000,
    Math.round((y / len) * 10000) / 10000,
    Math.round((z / len) * 10000) / 10000,
    Math.round((w / len) * 10000) / 10000,
  ];
}

function clampDamage(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.max(1, Math.min(MAX_DAMAGE_PER_HIT, Math.round(n)));
}

function resolveDefaultStatsForShip(shipId) {
  switch (shipId) {
    case 'immortal-squadron-fighter':
      return { maxHp: 820, maxShield: 680 };
    case 'the-fel-hammer':
      return { maxHp: 1550, maxShield: 950 };
    case 'micronax':
      return { maxHp: 720, maxShield: 860 };
    case 'the-xenedar':
      return { maxHp: 1750, maxShield: 1550 };
    case 'the-exodar':
      return { maxHp: 1650, maxShield: 1450 };
    case 'tempest-keep':
      return { maxHp: 1600, maxShield: 1500 };
    case 'the-genedar':
      return { maxHp: 1500, maxShield: 1350 };
    case 'the-vindicaar':
    default:
      return { maxHp: 1200, maxShield: 1000 };
  }
}

function createPlayerRecord({ id, callsign, shipId, team, maxHp, maxShield, now }) {
  const resolvedShip = sanitizeShipId(shipId);
  const defaults = resolveDefaultStatsForShip(resolvedShip);
  const clampedMaxHp = Math.round(clampFinite(maxHp, 300, 2600, defaults.maxHp));
  const clampedMaxShield = Math.round(clampFinite(maxShield, 200, 2600, defaults.maxShield));
  const angle = Math.random() * Math.PI * 2;
  const radius = 260 + Math.random() * 240;

  return {
    id,
    callsign: sanitizeCallsign(callsign),
    shipId: resolvedShip,
    team: sanitizeTeam(team),
    pos: [
      Math.round(Math.cos(angle) * radius * 100) / 100,
      Math.round(((Math.random() - 0.5) * 120) * 100) / 100,
      Math.round(Math.sin(angle) * radius * 100) / 100,
    ],
    quat: [0, 0, 0, 1],
    vel: [0, 0, 0],
    hp: clampedMaxHp,
    maxHp: clampedMaxHp,
    shield: clampedMaxShield,
    maxShield: clampedMaxShield,
    kills: 0,
    deaths: 0,
    score: 0,
    boosting: false,
    throttle: 0.4,
    lastSeen: now,
    lastHitAt: 0,
    respawnSeq: 0,
    _rate: {
      fireWindow: now,
      fireCount: 0,
      hitWindow: now,
      hitCount: 0,
      lastEmoteAt: 0,
    },
  };
}

function serializePlayer(p) {
  return {
    id: p.id,
    callsign: p.callsign,
    shipId: p.shipId,
    team: p.team,
    pos: p.pos,
    quat: p.quat,
    vel: p.vel,
    hp: Math.round(p.hp),
    maxHp: Math.round(p.maxHp),
    shield: Math.round(p.shield),
    maxShield: Math.round(p.maxShield),
    kills: p.kills,
    deaths: p.deaths,
    score: p.score,
    boosting: Boolean(p.boosting),
    throttle: Math.round((p.throttle || 0) * 100) / 100,
    lastSeen: p.lastSeen,
    respawnSeq: p.respawnSeq || 0,
  };
}

function buildScoreboard(playersMap) {
  const rows = [];
  for (const p of playersMap.values()) {
    rows.push({
      id: p.id,
      callsign: p.callsign,
      shipId: p.shipId,
      team: p.team,
      kills: p.kills,
      deaths: p.deaths,
      score: p.score,
    });
  }
  rows.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.kills !== a.kills) return b.kills - a.kills;
    if (a.deaths !== b.deaths) return a.deaths - b.deaths;
    return a.callsign.localeCompare(b.callsign);
  });
  return rows;
}

function applyStateUpdate(player, state, now) {
  if (!state || typeof state !== 'object') {
    player.lastSeen = now;
    return;
  }
  if (state.pos) player.pos = sanitizeVec3(state.pos, POS_BOUND, player.pos);
  if (state.quat) player.quat = sanitizeQuat(state.quat);
  if (state.vel) player.vel = sanitizeVec3(state.vel, VEL_BOUND, player.vel);
  if (typeof state.boosting === 'boolean') player.boosting = state.boosting;
  if (state.throttle !== undefined) {
    player.throttle = clampFinite(state.throttle, 0, 1, player.throttle);
  }
  if (state.maxHp !== undefined) {
    player.maxHp = Math.round(clampFinite(state.maxHp, 300, 2600, player.maxHp));
  }
  if (state.maxShield !== undefined) {
    player.maxShield = Math.round(clampFinite(state.maxShield, 200, 2600, player.maxShield));
  }
  // Protect server-authoritative PvP damage for 1.6s after a verified hit
  const recentlyHit = now - (player.lastHitAt || 0) < 1600;
  if (state.hp !== undefined) {
    const incomingHp = clampFinite(state.hp, 1, player.maxHp, player.hp);
    if (!recentlyHit || incomingHp < player.hp) {
      player.hp = Math.min(player.maxHp, incomingHp);
    }
  }
  if (state.shield !== undefined) {
    const incomingShield = clampFinite(state.shield, 0, player.maxShield, player.shield);
    if (!recentlyHit || incomingShield < player.shield) {
      player.shield = Math.min(player.maxShield, incomingShield);
    }
  }
  player.lastSeen = now;
}

function checkRateLimit(player, kind, now) {
  if (!player._rate) {
    player._rate = { fireWindow: now, fireCount: 0, hitWindow: now, hitCount: 0, lastEmoteAt: 0 };
  }
  const r = player._rate;
  if (kind === 'fire') {
    if (now - r.fireWindow > 1000) {
      r.fireWindow = now;
      r.fireCount = 0;
    }
    if (r.fireCount >= 18) return false;
    r.fireCount += 1;
    return true;
  }
  if (kind === 'hit') {
    if (now - r.hitWindow > 1000) {
      r.hitWindow = now;
      r.hitCount = 0;
    }
    if (r.hitCount >= 22) return false;
    r.hitCount += 1;
    return true;
  }
  if (kind === 'emote') {
    if (now - r.lastEmoteAt < 1200) return false;
    r.lastEmoteAt = now;
    return true;
  }
  return true;
}

function applyAuthoritativeHit({ attacker, target, damage, weapon, now }) {
  const dmg = clampDamage(damage);
  if (!target || dmg <= 0) return null;
  if (attacker && attacker.id === target.id) return null;

  let remaining = dmg;
  let shieldAbsorbed = 0;
  if (target.shield > 0) {
    shieldAbsorbed = Math.min(target.shield, remaining);
    target.shield = Math.max(0, target.shield - shieldAbsorbed);
    remaining -= shieldAbsorbed;
  }
  if (remaining > 0) {
    target.hp = Math.max(0, target.hp - remaining);
  }
  target.lastHitAt = now;

  const hitEvent = {
    type: 'hit',
    fromId: attacker ? attacker.id : 'unknown',
    fromName: attacker ? attacker.callsign : 'Hostile',
    targetId: target.id,
    targetName: target.callsign,
    damage: dmg,
    shieldAbsorbed: Math.round(shieldAbsorbed),
    weapon: sanitizeWeaponName(weapon),
    targetHp: Math.round(target.hp),
    targetShield: Math.round(target.shield),
    ts: now,
  };

  let killEvent = null;
  if (target.hp <= 0) {
    target.deaths += 1;
    if (attacker) {
      attacker.kills += 1;
      attacker.score += KILL_SCORE_AWARD;
    }

    // Authoritative respawn with full hull/shield & fresh offset
    target.hp = target.maxHp;
    target.shield = target.maxShield;
    target.respawnSeq = (target.respawnSeq || 0) + 1;
    const angle = Math.random() * Math.PI * 2;
    const r = 420 + Math.random() * 260;
    target.pos = [
      Math.round(Math.cos(angle) * r * 100) / 100,
      Math.round(((Math.random() - 0.5) * 180) * 100) / 100,
      Math.round(Math.sin(angle) * r * 100) / 100,
    ];
    target.vel = [0, 0, 0];

    killEvent = {
      type: 'kill',
      killerId: attacker ? attacker.id : 'unknown',
      killerName: attacker ? attacker.callsign : 'Hostile',
      victimId: target.id,
      victimName: target.callsign,
      weapon: sanitizeWeaponName(weapon),
      killerScore: attacker ? attacker.score : 0,
      respawnPos: target.pos,
      respawnSeq: target.respawnSeq,
      ts: now,
    };
  }

  return { hitEvent, killEvent };
}

// ── CLOUDFLARE DURABLE OBJECT: SPACE DOGFIGHT ROOM ────────────────────────

export class SpaceDogfightRoom {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.roomSlug = ARENA_SECTORS[0];
    this.players = new Map();
    this.sockets = new Map(); // WebSocket -> playerId
    this.playerSockets = new Map(); // playerId -> WebSocket
    this.lastSnapshotBroadcast = 0;
    this.events = [];
    this.nextEventSeq = 1;
    this.retiredPlayers = new Map();
    for (const ws of this.getActiveSockets()) {
      const attachment = ws.deserializeAttachment?.();
      const playerId = attachment?.player?.id || attachment?.playerId;
      if (!playerId) continue;
      const { player, roomSlug } = attachment;
      if (roomSlug) this.roomSlug = roomSlug;
      if (player) this.players.set(playerId, player);
      this.sockets.set(ws, playerId);
      this.playerSockets.set(playerId, ws);
    }
  }

  async fetch(request) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '');
    const roomParam = url.searchParams.get('room');
    if (roomParam) {
      this.roomSlug = sanitizeRoomSlug(roomParam);
    }

    if (pathname.endsWith('/sync') && request.method === 'POST') {
      const parsed = await readJsonBodyWithLimit(request);
      if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
      const now = Date.now();
      this.pruneStalePlayers(now);
      pruneRelayHistory(this, now);
      const sessionHash = await hashSessionKey(parsed.data.sessionKey);
      return processRelaySync(this, parsed.data, now, {
        sessionHash,
        authoritative: true,
        ownsSocket: id => this.playerSockets.has(id),
        onEvent: event => {
          this.broadcast(event);
        },
        persist: force => {
          if (force || now - this.lastSnapshotBroadcast >= SNAPSHOT_THROTTLE_MS) this.broadcastSnapshot(now);
          for (const ws of this.playerSockets.values()) this.saveSocketPlayer(ws);
        },
      });
    }

    if (pathname.endsWith('/stats')) {
      this.pruneStalePlayers(Date.now());
      return jsonResponse({
        ok: true,
        room: this.roomSlug,
        pilotCount: this.players.size,
        maxPlayers: MAX_ROOM_PLAYERS,
        scoreboard: buildScoreboard(this.players),
      });
    }

    const upgradeHeader = (request.headers.get('Upgrade') || '').toLowerCase();
    if (upgradeHeader !== 'websocket' || typeof WebSocketPair === 'undefined') {
      return jsonResponse({
        ok: false,
        fallback: 'http-relay',
        room: this.roomSlug,
        error: 'WebSocket upgrade required',
      }, 426);
    }

    this.pruneStalePlayers(Date.now());
    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];

    // Prefer Hibernatable WebSocket API when available on DurableObjectState
    if (this.state && typeof this.state.acceptWebSocket === 'function') {
      this.state.acceptWebSocket(server);
    } else if (typeof server.accept === 'function') {
      server.accept();
      server.addEventListener('message', (event) => {
        return this.webSocketMessage(server, event.data);
      });
      server.addEventListener('close', () => {
        this.webSocketClose(server);
      });
      server.addEventListener('error', () => {
        this.webSocketError(server);
      });
    }

    this.sockets.set(server, null);

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  webSocketMessage(ws, rawMessage) {
    const now = Date.now();
    if (typeof rawMessage !== 'string' || rawMessage.length > MAX_BODY_BYTES) {
      return;
    }

    let msg;
    try {
      msg = JSON.parse(rawMessage);
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    const type = String(msg.type || '');
    if (type === 'join') {
      return this.handleJoin(ws, msg, now);
    }

    const playerId = this.getSocketPlayerId(ws);
    if (!playerId || this.playerSockets.get(playerId) !== ws) return;
    const player = this.players.get(playerId);
    if (!player) {
      this.sendToSocket(ws, { type: 'rejoin' });
      return;
    }

    player.lastSeen = now;
    if (type === 'ping') {
      player.background = msg.background === true;
      this.saveSocketPlayer(ws);
      this.sendToSocket(ws, { type: 'pong', serverTime: now });
      return;
    }

    if (type === 'state') {
      applyStateUpdate(player, msg, now);
      this.pruneStalePlayers(now);
      if (now - this.lastSnapshotBroadcast >= SNAPSHOT_THROTTLE_MS) {
        this.broadcastSnapshot(now);
      }
      return;
    }

    if (type === 'fire') {
      if (!checkRateLimit(player, 'fire', now)) return;
      const fireMsg = {
        type: 'fire',
        fromId: player.id,
        callsign: player.callsign,
        kind: sanitizeFireKind(msg.kind),
        pos: sanitizeVec3(msg.pos, POS_BOUND, player.pos),
        dir: sanitizeDir3(msg.dir),
        color: sanitizeColor(msg.color),
        ts: now,
      };
      this.publish(fireMsg, ws);
      return;
    }

    if (type === 'hit') {
      if (!checkRateLimit(player, 'hit', now)) return;
      const targetId = sanitizePlayerId(msg.targetId);
      const target = targetId ? this.players.get(targetId) : null;
      if (!target) return;
      const result = applyAuthoritativeHit({
        attacker: player,
        target,
        damage: msg.damage,
        weapon: msg.weapon,
        now,
      });
      if (!result) return;
      this.publish(result.hitEvent);
      this.saveSocketPlayer(this.playerSockets.get(target.id));
      this.saveSocketPlayer(ws);
      if (result.killEvent) {
        this.publish(result.killEvent);
        this.broadcastSnapshot(now);
      }
      return;
    }

    if (type === 'chat' || type === 'emote') {
      if (!checkRateLimit(player, 'emote', now)) return;
      const text = sanitizeEmote(msg.text || msg.message);
      if (!text) return;
      this.publish({
        type: 'emote',
        fromId: player.id,
        callsign: player.callsign,
        text,
        ts: now,
      });
      return;
    }

    if (type === 'leave') {
      this.removeSocketPlayer(ws);
    }
  }

  webSocketClose(ws) {
    this.removeSocketPlayer(ws, { retain: true });
  }

  webSocketError(ws) {
    this.removeSocketPlayer(ws, { retain: true });
  }

  getSocketPlayerId(ws) {
    return this.sockets.get(ws) || null;
  }

  saveSocketPlayer(ws) {
    if (!ws) return;
    const playerId = this.getSocketPlayerId(ws);
    const player = this.players.get(playerId);
    if (!player || this.playerSockets.get(playerId) !== ws) return;
    try { ws.serializeAttachment?.({ playerId, roomSlug: this.roomSlug, player }); } catch { /* Join can be repeated after wake. */ }
  }

  publish(event, excludeWs) {
    const entry = pushRelayEvent(this, event);
    this.broadcast(entry, excludeWs);
  }

  async handleJoin(ws, msg, now) {
    const sessionHash = await hashSessionKey(msg.sessionKey);
    if (!this.sockets.has(ws)) return;
    this.pruneStalePlayers(now);

    const requestedId = sanitizePlayerId(msg.playerId);
    const existingId = this.getSocketPlayerId(ws);
    const previous = this.players.get(requestedId);
    const previousWs = this.playerSockets.get(requestedId);
    // A public player identifier is not a credential. Allow a live transfer
    // only when both connections present the same private membership key.
    const conflict = previous && (!allowedSession(previous, sessionHash)
      || (previousWs && previousWs !== ws && !sessionHash));
    const playerId = existingId || (!conflict && requestedId) || generatePlayerId();

    const isUpdate = this.players.has(playerId);
    if (!isUpdate && this.players.size >= MAX_ROOM_PLAYERS) {
      this.sendToSocket(ws, {
        type: 'error',
        code: 'room-full',
        message: 'Arena is full (16 pilots max).',
      });
      try {
        ws.close(1008, 'Room full');
      } catch {
        // Ignore close errors
      }
      return;
    }

    let player = this.players.get(playerId);
    if (!player) {
      player = createPlayerRecord({
        id: playerId,
        callsign: msg.callsign,
        shipId: msg.shipId,
        team: msg.team,
        maxHp: msg.maxHp,
        maxShield: msg.maxShield,
        now,
      });
      this.players.set(playerId, player);
    } else {
      player.callsign = sanitizeCallsign(msg.callsign || player.callsign);
      player.shipId = sanitizeShipId(msg.shipId || player.shipId);
      player.team = sanitizeTeam(msg.team || player.team);
      player.lastSeen = now;
    }
    if (sessionHash && !player._sessionHash) player._sessionHash = sessionHash;
    player.background = msg.background === true;

    if (msg.state) {
      applyStateUpdate(player, msg.state, now);
    }

    this.sockets.set(ws, playerId);
    this.playerSockets.set(playerId, ws);
    this.saveSocketPlayer(ws);
    if (requestedId === playerId && previousWs && previousWs !== ws && !conflict) {
      this.removeSocketPlayer(previousWs);
      try { previousWs.close(1000, 'Reconnected'); } catch { /* Already closed. */ }
    }

    const playersList = [];
    for (const p of this.players.values()) {
      playersList.push(serializePlayer(p));
    }

    this.sendToSocket(ws, {
      type: 'welcome',
      playerId,
      room: this.roomSlug,
      serverTime: now,
      self: serializePlayer(player),
      players: playersList,
      scoreboard: buildScoreboard(this.players),
    });

    this.broadcast({
      type: 'player-joined',
      player: serializePlayer(player),
      scoreboard: buildScoreboard(this.players),
      serverTime: now,
    }, ws);
  }

  removeSocketPlayer(ws, { retain = false } = {}) {
    const playerId = this.getSocketPlayerId(ws);
    this.sockets.delete(ws);
    if (!playerId) return;
    try { ws.serializeAttachment?.(null); } catch { /* Socket is already closed. */ }
    if (this.playerSockets.get(playerId) !== ws) return;
    this.playerSockets.delete(playerId);
    const removed = this.players.get(playerId);
    if (removed) {
      if (retain && removed._sessionHash) {
        removed.background = false;
        removed.lastSeen = Date.now();
        return;
      }
      this.players.delete(playerId);
      retireRelayPlayer(this, removed, Date.now());
      this.publish({
        type: 'player-left',
        playerId,
        callsign: removed.callsign,
        scoreboard: buildScoreboard(this.players),
        serverTime: Date.now(),
      });
    }
  }

  pruneStalePlayers(now) {
    let removedAny = false;
    for (const [id, player] of this.players.entries()) {
      if (playerIsStale(player, now, WS_STALE_MS)) {
        this.players.delete(id);
        const ws = this.playerSockets.get(id);
        if (ws) {
          this.playerSockets.delete(id);
          this.sockets.delete(ws);
          try { ws.serializeAttachment?.(null); } catch { /* Socket is already closed. */ }
          try {
            ws.close(1000, 'Inactive');
          } catch {
            // Ignore close error
          }
        }
        removedAny = true;
        this.publish({
          type: 'player-left',
          playerId: id,
          callsign: player.callsign,
          serverTime: now,
        });
      }
    }
    if (removedAny) {
      this.broadcastSnapshot(now);
    }
  }

  broadcastSnapshot(now) {
    this.lastSnapshotBroadcast = now;
    const playersList = [];
    for (const p of this.players.values()) {
      playersList.push(serializePlayer(p));
    }
    this.broadcast({
      type: 'snapshot',
      room: this.roomSlug,
      serverTime: now,
      players: playersList,
      scoreboard: buildScoreboard(this.players),
    });
  }

  getActiveSockets() {
    if (this.state && typeof this.state.getWebSockets === 'function') {
      const hibernated = this.state.getWebSockets();
      if (Array.isArray(hibernated) && hibernated.length > 0) {
        return hibernated;
      }
    }
    return Array.from(this.sockets.keys());
  }

  sendToSocket(ws, payload) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      this.removeSocketPlayer(ws, { retain: true });
    }
  }

  broadcast(payload, excludeWs = null) {
    const encoded = JSON.stringify(payload);
    for (const ws of this.getActiveSockets()) {
      if (ws === excludeWs) continue;
      if (!this.getSocketPlayerId(ws)) continue;
      try {
        ws.send(encoded);
      } catch {
        this.removeSocketPlayer(ws, { retain: true });
      }
    }
  }
}

// ── ZERO-DO HTTP JSON RELAY (WORKS IN NODE SERVE.JS & CLOUDFLARE WORKERS) ─

const relayRooms = new Map();
let relayEventOrigin;
let relayEventCounter = 0;

function getOrCreateRelayRoom(roomSlug) {
  let room = relayRooms.get(roomSlug);
  if (!room) {
    if (!ARENA_SECTORS.includes(roomSlug) && relayRooms.size >= MAX_CUSTOM_RELAY_ROOMS) {
      const now = Date.now();
      for (const [slug, candidate] of relayRooms.entries()) {
        if (ARENA_SECTORS.includes(slug)) continue;
        pruneRelayRoom(candidate, now);
        if (candidate.players.size === 0) relayRooms.delete(slug);
      }
      if (relayRooms.size - ARENA_SECTORS.filter(slug => relayRooms.has(slug)).length >= MAX_CUSTOM_RELAY_ROOMS) return null;
    }
    room = {
      roomSlug,
      players: new Map(),
      events: [],
      nextEventSeq: 1,
      retiredPlayers: new Map(),
      lastCacheReadAt: 0,
      lastCacheWriteAt: 0,
    };
    relayRooms.set(roomSlug, room);
  }
  return room;
}

function pruneRelayRoom(room, now) {
  for (const [id, player] of room.players.entries()) {
    if (playerIsStale(player, now, RELAY_STALE_MS)) {
      room.players.delete(id);
    }
  }
  pruneRelayHistory(room, now);
}

function pruneRelayHistory(room, now) {
  for (const [id, retiredAt] of room.retiredPlayers) {
    if (now - retiredAt > RETIRED_TTL_MS) room.retiredPlayers.delete(id);
  }
  if (room.events.length > 0) {
    room.events = room.events.filter((ev) => now - (ev.ts || 0) <= EVENT_TTL_MS);
    if (room.events.length > MAX_ROOM_EVENTS) {
      room.events = room.events.slice(-MAX_ROOM_EVENTS);
    }
  }
}

function retireRelayPlayer(room, player, now) {
  room.retiredPlayers.set(player.id, now);
  if (room.retiredPlayers.size > 128) room.retiredPlayers.delete(room.retiredPlayers.keys().next().value);
}

function pushRelayEvent(room, ev) {
  const seq = room.nextEventSeq++;
  // Workers only permit entropy APIs while handling a request.
  relayEventOrigin ||= globalThis.crypto?.randomUUID?.() || generatePlayerId();
  const entry = { ...ev, seq, eventId: `${relayEventOrigin}:${++relayEventCounter}` };
  room.events.push(entry);
  if (room.events.length > MAX_ROOM_EVENTS) {
    room.events.shift();
  }
  return entry;
}

function getEdgeCache() {
  return typeof caches !== 'undefined' && caches?.default ? caches.default : null;
}

function relayRoomCacheKey(roomSlug) {
  return new Request(`https://wowcosmos.com/_internal/space-mp-room/${encodeURIComponent(roomSlug)}`, {
    method: 'GET',
  });
}

async function mergeRelayRoomFromEdgeCache(room, now) {
  const edgeCache = getEdgeCache();
  if (!edgeCache) return;
  if (now - room.lastCacheReadAt < EDGE_CACHE_READ_MIN_MS && room.players.size > 0) return;

  try {
    const cached = await edgeCache.match(relayRoomCacheKey(room.roomSlug));
    room.lastCacheReadAt = now;
    if (!cached) return;
    const parsed = await cached.json();
    if (!parsed || typeof parsed !== 'object') return;

    if (Array.isArray(parsed.retiredPlayers)) {
      for (const [id, retiredAt] of parsed.retiredPlayers) {
        if (!Number.isFinite(retiredAt) || now - retiredAt > RETIRED_TTL_MS) continue;
        if (retiredAt > (room.retiredPlayers.get(id) || 0)) room.retiredPlayers.set(id, retiredAt);
        const local = room.players.get(id);
        if (local && local.lastSeen <= retiredAt) room.players.delete(id);
      }
    }
    if (Array.isArray(parsed.players)) {
      for (const p of parsed.players) {
        if (!p || !p.id) continue;
        if (playerIsStale(p, now, RELAY_STALE_MS) || (room.retiredPlayers.get(p.id) || 0) >= p.lastSeen) continue;
        const local = room.players.get(p.id);
        if (!local || (p.lastSeen || 0) > local.lastSeen) {
          room.players.set(p.id, {
            ...p,
            _rate: local?._rate || {
              fireWindow: now,
              fireCount: 0,
              hitWindow: now,
              hitCount: 0,
              lastEmoteAt: 0,
            },
          });
        }
      }
    }

    if (Array.isArray(parsed.events)) {
      const seenIds = new Set(room.events.map((e) => e.eventId || e.seq));
      for (const ev of parsed.events) {
        if (!ev || typeof ev.seq !== 'number') continue;
        if (now - (ev.ts || 0) > EVENT_TTL_MS) continue;
        const id = ev.eventId || ev.seq;
        if (!seenIds.has(id)) {
          room.events.push(ev);
          seenIds.add(id);
        }
      }
      room.events.sort((a, b) => a.ts - b.ts || a.seq - b.seq);
      if (room.events.length > MAX_ROOM_EVENTS) {
        room.events = room.events.slice(-MAX_ROOM_EVENTS);
      }
      if (typeof parsed.nextEventSeq === 'number' && parsed.nextEventSeq > room.nextEventSeq) {
        room.nextEventSeq = parsed.nextEventSeq;
      }
    }
  } catch {
    // Non-fatal: continue with in-memory room state
  }
}

function persistRelayRoomToEdgeCache(room, now, ctx, { force = false } = {}) {
  const edgeCache = getEdgeCache();
  if (!edgeCache) return;
  if (!force && now - room.lastCacheWriteAt < EDGE_CACHE_WRITE_MIN_MS) return;
  room.lastCacheWriteAt = now;

  const snapshot = {
    roomSlug: room.roomSlug,
    nextEventSeq: room.nextEventSeq,
    players: Array.from(room.players.values()).map(p => ({
      ...serializePlayer(p),
      background: p.background,
      _sessionHash: p._sessionHash,
    })),
    retiredPlayers: Array.from(room.retiredPlayers.entries()).slice(-128),
    events: room.events.slice(-MAX_ROOM_EVENTS),
  };
  const response = new Response(JSON.stringify(snapshot), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${EDGE_CACHE_TTL_SECONDS}`,
    },
  });
  const writePromise = edgeCache.put(relayRoomCacheKey(room.roomSlug), response).catch(() => {});
  if (ctx?.waitUntil) {
    ctx.waitUntil(writePromise);
  }
}

async function readJsonBodyWithLimit(request) {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return { error: 'Payload too large', status: 413 };
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return { error: 'Payload too large', status: 413 };
  }
  if (!text.trim()) {
    return { error: 'Empty request body', status: 400 };
  }
  try {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { error: 'JSON body must be an object', status: 400 };
    }
    return { data };
  } catch {
    return { error: 'Malformed JSON body', status: 400 };
  }
}

async function handleRoomsList(env) {
  const now = Date.now();

  const wsEnabled = Boolean(env?.SPACE_ROOMS && typeof env.SPACE_ROOMS.idFromName === 'function');
  const stats = new Map();
  if (wsEnabled) {
    await Promise.all(ARENA_SECTORS.map(async slug => {
      try {
        const stub = env.SPACE_ROOMS.get(env.SPACE_ROOMS.idFromName(slug));
        const result = await stub.fetch(new Request(`https://wowcosmos.com/api/space-mp/stats?room=${slug}`));
        if (result.ok) stats.set(slug, await result.json());
      } catch {
        // The list still works if a room object is restarting.
      }
    }));
  }
  // Refresh default sectors from Cloudflare Edge Cache (0 KV reads)
  if (!wsEnabled && getEdgeCache()) {
    await Promise.all(
      ARENA_SECTORS.map((slug) => mergeRelayRoomFromEdgeCache(getOrCreateRelayRoom(slug), now)),
    );
  }

  const allSlugs = new Set(ARENA_SECTORS);
  for (const slug of relayRooms.keys()) {
    allSlugs.add(slug);
  }

  const rooms = [];
  for (const slug of allSlugs) {
    const room = relayRooms.get(slug);
    if (room) pruneRelayRoom(room, now);
    const durableStats = stats.get(slug);
    const pilotCount = durableStats?.pilotCount ?? room?.players.size ?? 0;
    const board = durableStats?.scoreboard || (room ? buildScoreboard(room.players) : []);
    rooms.push({
      roomId: slug,
      sector: ARENA_SECTORS.includes(slug) ? slug : ARENA_SECTORS[0],
      pilotCount,
      maxPlayers: MAX_ROOM_PLAYERS,
      active: pilotCount > 0,
      topPilot: board[0] ? { callsign: board[0].callsign, score: board[0].score } : null,
    });
  }

  return jsonResponse({
    ok: true,
    serverTime: now,
    wsEnabled,
    sectors: ARENA_SECTORS,
    rooms,
  }, 200, { 'Cache-Control': 'public, max-age=5' });
}

async function handleRelaySync(request, env, options = {}) {
  const parsed = await readJsonBodyWithLimit(request);
  if (parsed.error) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status || 400);
  }

  const body = parsed.data;
  const now = Date.now();
  const roomSlug = sanitizeRoomSlug(body.room);
  const ctx = options?.ctx || null;
  if (env?.SPACE_ROOMS && typeof env.SPACE_ROOMS.idFromName === 'function') {
    try {
      const stub = env.SPACE_ROOMS.get(env.SPACE_ROOMS.idFromName(roomSlug));
      const url = new URL(request.url);
      url.searchParams.set('room', roomSlug);
      return await stub.fetch(new Request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }));
    } catch {
      return jsonResponse({ ok: false, error: 'Room temporarily unavailable' }, 503);
    }
  }
  const room = getOrCreateRelayRoom(roomSlug);
  if (!room) return jsonResponse({ ok: false, error: 'Too many active custom rooms' }, 503);

  await mergeRelayRoomFromEdgeCache(room, now);
  pruneRelayRoom(room, now);
  const sessionHash = await hashSessionKey(body.sessionKey);
  return processRelaySync(room, body, now, {
    sessionHash,
    persist: force => persistRelayRoomToEdgeCache(room, now, ctx, { force }),
  });
}

function processRelaySync(room, body, now, { persist, onEvent, ownsSocket, sessionHash, authoritative = false } = {}) {
  const { roomSlug } = room;
  const playerId = sanitizePlayerId(body.playerId) || generatePlayerId();
  if (!allowedSession(room.players.get(playerId), sessionHash)) {
    return jsonResponse({ ok: false, error: 'Player session does not match' }, 403);
  }
  const recordEvent = event => {
    const entry = pushRelayEvent(room, event);
    onEvent?.(entry);
  };
  const eventsIn = Array.isArray(body.events) ? body.events.slice(0, MAX_EVENTS_PER_SYNC) : [];

  // Handle explicit leave cleanly
  if (body.leave === true || eventsIn.some((e) => e && e.type === 'leave')) {
    const departing = room.players.get(playerId);
    if (ownsSocket?.(playerId)) {
      return jsonResponse({ ok: true, room: roomSlug, playerId, left: false, serverTime: now });
    }
    if (departing || sessionHash) {
      retireRelayPlayer(room, { id: playerId }, now);
    }
    if (departing) {
      room.players.delete(playerId);
      recordEvent({
        type: 'player-left',
        playerId,
        callsign: departing.callsign,
        ts: now,
      });
    }
    if (departing || sessionHash) persist?.(true);
    return jsonResponse({
      ok: true,
      room: roomSlug,
      playerId,
      left: true,
      serverTime: now,
      players: Array.from(room.players.values()).map(serializePlayer),
      events: [],
      eventSeq: room.nextEventSeq - 1,
      scoreboard: buildScoreboard(room.players),
    });
  }

  if (sessionHash && room.retiredPlayers.has(playerId)) {
    return jsonResponse({ ok: false, error: 'Player already left the room' }, 410);
  }

  let player = room.players.get(playerId);
  let roomMembershipChanged = false;
  if (!player) {
    if (room.players.size >= MAX_ROOM_PLAYERS) {
      return jsonResponse({
        ok: false,
        error: 'Room is at maximum capacity (16 pilots)',
        room: roomSlug,
        maxPlayers: MAX_ROOM_PLAYERS,
      }, 409);
    }
    player = createPlayerRecord({
      id: playerId,
      callsign: body.callsign,
      shipId: body.shipId,
      team: body.team,
      maxHp: body.state?.maxHp,
      maxShield: body.state?.maxShield,
      now,
    });
    room.players.set(playerId, player);
    roomMembershipChanged = true;
    recordEvent({
      type: 'player-joined',
      playerId: player.id,
      callsign: player.callsign,
      shipId: player.shipId,
      ts: now,
    });
  } else {
    if (body.callsign !== undefined) player.callsign = sanitizeCallsign(body.callsign);
    if (body.shipId !== undefined) player.shipId = sanitizeShipId(body.shipId);
    if (body.team !== undefined) player.team = sanitizeTeam(body.team);
  }

  if (sessionHash) player._sessionHash = sessionHash;
  player.background = body.background === true;
  applyStateUpdate(player, body.state, now);

  // Process incoming combat & radio events
  for (const ev of eventsIn) {
    if (!ev || typeof ev !== 'object') continue;
    const evType = String(ev.type || '');

    if (evType === 'fire') {
      if (!checkRateLimit(player, 'fire', now)) continue;
      recordEvent({
        type: 'fire',
        fromId: player.id,
        callsign: player.callsign,
        kind: sanitizeFireKind(ev.kind),
        pos: sanitizeVec3(ev.pos, POS_BOUND, player.pos),
        dir: sanitizeDir3(ev.dir),
        color: sanitizeColor(ev.color),
        ts: now,
      });
    } else if (evType === 'hit') {
      if (!checkRateLimit(player, 'hit', now)) continue;
      const targetId = sanitizePlayerId(ev.targetId);
      const target = targetId ? room.players.get(targetId) : null;
      if (!target) continue;
      const result = applyAuthoritativeHit({
        attacker: player,
        target,
        damage: ev.damage,
        weapon: ev.weapon,
        now,
      });
      if (!result) continue;
      recordEvent(result.hitEvent);
      if (result.killEvent) {
        recordEvent(result.killEvent);
      }
    } else if (evType === 'emote' || evType === 'chat') {
      if (!checkRateLimit(player, 'emote', now)) continue;
      const text = sanitizeEmote(ev.text || ev.message);
      if (!text) continue;
      recordEvent({
        type: 'emote',
        fromId: player.id,
        callsign: player.callsign,
        text,
        ts: now,
      });
    }
  }

  persist?.(roomMembershipChanged);

  const sinceSeq = Number.isFinite(Number(body.sinceEventSeq)) ? Number(body.sinceEventSeq) : 0;
  const sinceTime = Number.isFinite(body.eventSince) ? body.eventSince : null;
  const recentEvents = sinceTime !== null
    ? room.events.filter(ev => ev.ts >= Math.max(sinceTime, now - EVENT_TTL_MS))
    : sinceSeq > 0 ? room.events.filter(ev => ev.seq > sinceSeq) : [];

  const peers = [];
  for (const p of room.players.values()) {
    if (p.id === playerId) continue;
    peers.push(serializePlayer(p));
  }

  return jsonResponse({
    ok: true,
    authoritative,
    room: roomSlug,
    playerId,
    serverTime: now,
    self: serializePlayer(player),
    players: peers,
    events: recentEvents,
    eventSeq: room.nextEventSeq - 1,
    scoreboard: buildScoreboard(room.players),
  });
}

export async function handleSpaceMpRequest(request, env = {}, options = {}) {
  const url = new URL(request.url);
  const method = (request.method || 'GET').toUpperCase();
  const subpath = url.pathname.startsWith(SPACE_MP_API_PREFIX)
    ? url.pathname.slice(SPACE_MP_API_PREFIX.length).replace(/\/+$/, '')
    : '';

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  if (subpath === '/rooms' && method === 'GET') {
    return handleRoomsList(env);
  }

  if (subpath === '/ws' && method === 'GET') {
    const roomSlug = sanitizeRoomSlug(url.searchParams.get('room'));
    const upgradeHeader = (request.headers.get('Upgrade') || '').toLowerCase();
    if (env?.SPACE_ROOMS && typeof env.SPACE_ROOMS.idFromName === 'function' && upgradeHeader === 'websocket') {
      try {
        const id = env.SPACE_ROOMS.idFromName(roomSlug);
        const stub = env.SPACE_ROOMS.get(id);
        return await stub.fetch(request);
      } catch {
        // Fall through to graceful 426 HTTP relay fallback
      }
    }
    return jsonResponse({
      ok: false,
      fallback: 'http-relay',
      room: roomSlug,
    }, 426);
  }

  if (subpath === '/sync' && method === 'POST') {
    return handleRelaySync(request, env, options);
  }

  return jsonResponse({
    ok: false,
    error: 'Unknown space multiplayer endpoint',
    endpoints: [
      `${SPACE_MP_API_PREFIX}/rooms`,
      `${SPACE_MP_API_PREFIX}/ws?room=<slug>`,
      `${SPACE_MP_API_PREFIX}/sync`,
    ],
  }, 404);
}
