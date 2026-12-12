// Who's That Raid Boss?! — Live Jackbox-Style Multiplayer Party Client
// Supports up to 500 concurrent raiders over Cloudflare Durable Object WebSockets
// with seamless automatic HTTP polling fallback, live 3D WebGL silhouettes,
// Borderlands comic reveals, synced timers, WHO'S IN THE LEAD banners,
// Olympic Gold/Silver/Bronze podiums, and Mario Party Glory & Shame awards.

import {
  BOSS_QUIZ_DIFFICULTIES,
  EXPANSION_LABELS,
  QUIZ_VARIANTS,
} from './boss-quiz-logic.js';
import {
  createBoss3DStage,
  loadCatalogShard,
  resolveBoss3DModel,
  resolveShowcase3DModel,
} from './boss-viewer-3d.js';
import { CATALOG_SHARDS_BASE_URL } from './catalog-shards-manifest.js';
import {
  ensureSplashFonts,
  renderSplashBackdropToCanvas,
  resolveSplashPresentation,
} from './splash-themes.js';
import {
  generateWarcraftCallsign,
  getOrCreateCallsign,
  saveCallsign,
} from './leaderboard-client.js';

const API_PREFIX = '/api/boss-quiz-party';
const SESSION_KEY = 'wowcosmos-boss-quiz-party-session-v1';
const JOIN_ATTEMPT_STORAGE_KEY = 'wowcosmos-boss-quiz-party-join-attempt-v1';
const HOST_ATTEMPT_STORAGE_KEY = 'wowcosmos-boss-quiz-party-host-attempt-v1';
const PARTY_SESSION_TTL_MS = 30 * 60 * 1000;
const SESSION_REFRESH_MS = 60 * 1000;
const HIDE_CODE_KEY = 'wowcosmos-boss-quiz-party-hide-code-v1';
const SFX_STORAGE_KEY = 'wowcosmos-boss-quiz-party-sfx';

const VARIANT_LABELS = Object.freeze({
  'raid-boss': 'Raid Boss',
  'world-boss': 'World Boss',
  hero: 'Hero',
  'battle-pet': 'Battle Pet',
  mixed: 'Mixed Chaos',
});

const DIFFICULTY_LABELS = Object.freeze({
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  insane: 'Insane',
});

const localTime = () => performance.timeOrigin + performance.now();

export function createPartyClock(readTime = localTime) {
  let offset = null;
  let bestRtt = Infinity;
  let lastMeasuredAt = 0;
  return {
    now: () => readTime() + (offset ?? 0),
    observe(serverTime, { sentAt, receivedAt = readTime() } = {}) {
      if (!Number.isFinite(serverTime)) return;
      if (Number.isFinite(sentAt) && sentAt <= receivedAt) {
        const rtt = receivedAt - sentAt;
        if (rtt <= bestRtt || receivedAt - lastMeasuredAt >= SESSION_REFRESH_MS) {
          bestRtt = rtt;
          lastMeasuredAt = receivedAt;
          offset = serverTime - (sentAt + rtt / 2);
        }
      } else if (offset == null) {
        offset = serverTime - receivedAt;
      }
    },
  };
}

export async function fetchPartyResponse(path, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const sentAt = localTime();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_PREFIX}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    });
    let data;
    try {
      data = await res.json();
    } catch (error) {
      if (controller.signal.aborted) throw error;
      data = { ok: false, error: `Server error (${res.status}).` };
    }
    return { status: res.status, ok: res.ok && data?.ok !== false, data, timing: { sentAt, receivedAt: localTime() } };
  } finally {
    clearTimeout(timer);
  }
}

// ── Synthesized Game-Show Web Audio SFX ─────────────────────────────────────

function createPartySfx() {
  let ctx = null;
  let enabled = true;
  try {
    const saved = window.localStorage.getItem(SFX_STORAGE_KEY);
    if (saved === '0') enabled = false;
  } catch { /* ignore */ }

  const ensureCtx = () => {
    if (!enabled || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
    return ctx;
  };

  const tone = (freq, startOffset, duration, { type = 'triangle', gain = 0.12, freqEnd = null } = {}) => {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + startOffset;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd != null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  };

  return {
    isEnabled: () => enabled,
    setEnabled(val) {
      enabled = Boolean(val);
      try {
        window.localStorage.setItem(SFX_STORAGE_KEY, enabled ? '1' : '0');
      } catch { /* ignore */ }
    },
    playJoinChime() {
      tone(523.25, 0.0, 0.12, { type: 'sine', gain: 0.1 });
      tone(659.25, 0.08, 0.18, { type: 'triangle', gain: 0.11 });
    },
    playRoundStart() {
      tone(330, 0.0, 0.12, { type: 'sawtooth', gain: 0.055 });
      tone(392, 0.09, 0.12, { type: 'sawtooth', gain: 0.055 });
      tone(494, 0.18, 0.18, { type: 'sawtooth', gain: 0.065 });
      tone(587.33, 0.28, 0.26, { type: 'triangle', gain: 0.085 });
    },
    playLockIn() {
      tone(587.33, 0.0, 0.07, { type: 'triangle', gain: 0.11 });
      tone(880, 0.05, 0.11, { type: 'sine', gain: 0.1 });
    },
    playTick(urgent = false) {
      tone(urgent ? 880 : 620, 0, 0.055, { type: 'square', gain: urgent ? 0.06 : 0.028 });
    },
    playRevealCorrect(streak = 1) {
      const boost = 1 + Math.min(Math.max(0, streak - 1), 6) * 0.04;
      tone(523.25 * boost, 0.0, 0.13, { type: 'triangle', gain: 0.13 });
      tone(659.25 * boost, 0.09, 0.15, { type: 'triangle', gain: 0.13 });
      tone(783.99 * boost, 0.18, 0.22, { type: 'sawtooth', gain: 0.09 });
      tone(1046.5 * boost, 0.27, 0.4, { type: 'triangle', gain: 0.15 });
    },
    playRevealWrong() {
      tone(240, 0.0, 0.2, { type: 'sawtooth', gain: 0.1, freqEnd: 170 });
      tone(165, 0.16, 0.32, { type: 'sawtooth', gain: 0.11, freqEnd: 105 });
    },
    playLeadChange() {
      tone(440, 0.0, 0.1, { type: 'sawtooth', gain: 0.08 });
      tone(554.37, 0.08, 0.1, { type: 'sawtooth', gain: 0.08 });
      tone(659.25, 0.16, 0.14, { type: 'sawtooth', gain: 0.09 });
      tone(880, 0.26, 0.32, { type: 'triangle', gain: 0.13 });
    },
    playPodiumVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      const times = [0, 0.11, 0.22, 0.34, 0.5, 0.62, 0.78];
      notes.forEach((n, idx) => {
        tone(n, times[idx], idx === notes.length - 1 ? 0.6 : 0.16, {
          type: idx % 2 === 0 ? 'triangle' : 'sawtooth',
          gain: idx === notes.length - 1 ? 0.15 : 0.1,
        });
      });
    },
  };
}

// ── Pure Helpers ────────────────────────────────────────────────────────────

function normalizeCode(raw) {
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = String(v);
    else if (k === 'dataset' && typeof v === 'object') {
      for (const [dk, dv] of Object.entries(v)) {
        if (dv != null) node.dataset[dk] = String(dv);
      }
    } else if (v === true) node.setAttribute(k, '');
    else node.setAttribute(k, String(v));
  }
  for (const child of children) {
    if (child == null) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function copyText(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none;left:-9999px';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

function storedSessionKey(code) {
  return `${SESSION_KEY}:${code}`;
}

function parseSession(raw, code = '') {
  const session = JSON.parse(raw || 'null');
  return session?.code && session.playerId && session.token && (!code || code === session.code)
    ? session : null;
}

export function savePartySession(session, previous = null, now = Date.now()) {
  try {
    if (session) window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.sessionStorage.removeItem(SESSION_KEY);
  } catch { /* Storage can be blocked. The live session still works. */ }

  try {
    const storage = window.localStorage;
    if (session) {
      const key = storedSessionKey(session.code);
      const record = JSON.parse(storage.getItem(key) || 'null');
      if (record?.session?.token !== session.token || now - record.updatedAt >= SESSION_REFRESH_MS) {
        for (let i = storage.length - 1; i >= 0; i -= 1) {
          const oldKey = storage.key(i);
          if (!oldKey?.startsWith(SESSION_KEY + ':')) continue;
          try {
            const old = JSON.parse(storage.getItem(oldKey) || 'null');
            if (!(now - old?.updatedAt <= PARTY_SESSION_TTL_MS)) storage.removeItem(oldKey);
          } catch {
            storage.removeItem(oldKey);
          }
        }
        storage.setItem(key, JSON.stringify({ session, updatedAt: now }));
      }
    } else if (previous) {
      const key = storedSessionKey(previous.code);
      const record = JSON.parse(storage.getItem(key) || 'null');
      if (record?.session?.token === previous.token) storage.removeItem(key);
    }
  } catch { /* Storage can be blocked. */ }
}

export function loadPartySession(code = '', now = Date.now()) {
  try {
    const current = parseSession(window.sessionStorage.getItem(SESSION_KEY), code);
    if (current) return current;
  } catch { /* Fall back to room-specific recovery storage. */ }

  // A fresh tab only resumes a session if its URL names the same room.
  if (!code) return null;
  try {
    const storage = window.localStorage;
    const key = storedSessionKey(code);
    const saved = JSON.parse(storage.getItem(key) || 'null');
    if (saved?.session?.code === code && saved.session.playerId && saved.session.token
        && now - saved.updatedAt <= PARTY_SESSION_TTL_MS) return saved.session;
    storage.removeItem(key);
  } catch { /* Storage can be blocked. */ }
  return null;
}

function readRoomAttempt(key) {
  try {
    const attempt = JSON.parse(window.sessionStorage.getItem(key) || 'null');
    if (attempt?.id && Date.now() - attempt.updatedAt <= PARTY_SESSION_TTL_MS) return attempt;
  } catch { /* Use the in-memory attempt when storage is blocked. */ }
  return null;
}

function storeRoomAttempt(key, attempt) {
  try {
    if (attempt) window.sessionStorage.setItem(key, JSON.stringify(attempt));
    else window.sessionStorage.removeItem(key);
  } catch { /* Same-tab retries still share the attempt ID in memory. */ }
}

function loadHideCodePref() {
  try {
    return window.sessionStorage.getItem(HIDE_CODE_KEY) === '1';
  } catch {
    return false;
  }
}

function saveHideCodePref(hidden) {
  try {
    window.sessionStorage.setItem(HIDE_CODE_KEY, hidden ? '1' : '0');
  } catch { /* ignore */ }
}

function formatVariantLabel(variantId) {
  return VARIANT_LABELS[variantId] || 'Raid Boss';
}

function formatDifficultyLabel(diffId) {
  return DIFFICULTY_LABELS[diffId] || 'Medium';
}

function formatRoomStatus(room) {
  if (room.status === 'lobby') {
    if (room.locked) return { text: 'Locked', cls: 'bqp-status-pill--locked' };
    if (room.playerCount >= room.maxPlayers) return { text: 'Full', cls: 'bqp-status-pill--locked' };
    return { text: 'Open Lobby', cls: 'bqp-status-pill--open' };
  }
  if (room.status === 'question' || room.status === 'reveal') {
    return { text: 'In Progress', cls: 'bqp-status-pill--live' };
  }
  if (room.status === 'podium') {
    return { text: 'Podium', cls: 'bqp-status-pill--live' };
  }
  return { text: 'Closed', cls: 'bqp-status-pill--locked' };
}

function buildPartyRecapText(room, shareUrl) {
  const podium = room?.podium;
  if (!podium) return '';
  const lines = [
    `🏆 ${room.settings?.roomName || "Who's That Raid Boss?! Party"}`,
    `⚔️ ${formatVariantLabel(room.settings?.variant)} · ${formatDifficultyLabel(room.settings?.difficulty)} · ${podium.totalRounds} Rounds · ${podium.totalPlayers} Raiders`,
    '',
  ];
  const medals = ['🥇', '🥈', '🥉'];
  podium.topThree.forEach((p, idx) => {
    const acc = Math.round(((p.correctCount || 0) / Math.max(1, podium.totalRounds)) * 100);
    lines.push(`${medals[idx] || `#${idx + 1}`} ${p.name} — ${p.score.toLocaleString('en-US')} pts (${acc}%)`);
  });
  if (podium.awards?.length) {
    lines.push('');
    lines.push('🎖️ Party Awards:');
    for (const a of podium.awards.slice(0, 6)) {
      lines.push(`${a.emoji} ${a.title}: ${a.playerName} (${a.stat})`);
    }
  }
  if (podium.shameLastPlace) {
    lines.push(`💩 Shame Last Place: ${podium.shameLastPlace.name} (#${podium.shameLastPlace.rank}, ${podium.shameLastPlace.accuracy}% accuracy)`);
  }
  if (shareUrl) {
    lines.push('');
    lines.push(`Play Party Mode: ${shareUrl}`);
  }
  return lines.join('\n');
}

// ── Main Controller ─────────────────────────────────────────────────────────

function initBossQuizParty() {
  const shell = document.querySelector('[data-bqp-shell]');
  if (!shell) return;

  const qs = (sel) => shell.querySelector(sel);
  const qsa = (sel) => [...shell.querySelectorAll(sel)];
  const partyHref = shell.dataset.partyHref || '/boss-quiz/party/';
  const sfx = createPartySfx();

  const els = {
    announcer: qs('[data-bqp-announcer]'),
    connPill: qs('[data-conn-pill]'),
    connText: qs('[data-conn-text]'),

    hubScreen: qs('[data-bqp-screen="hub"]'),
    lobbyScreen: qs('[data-bqp-screen="lobby"]'),
    playScreen: qs('[data-bqp-screen="play"]'),
    podiumScreen: qs('[data-bqp-screen="podium"]'),

    hubHeading: qs('[data-hub-heading]'),
    arenaHeading: qs('[data-arena-heading]'),

    hubAlert: qs('[data-hub-alert]'),
    hubAlertText: qs('[data-hub-alert-text]'),
    hubAlertClose: qs('[data-hub-alert-close]'),
    hubTablist: qs('[data-hub-tablist]'),
    hubTabs: qsa('[data-hub-tab]'),
    hubPanels: qsa('[data-hub-panel]'),

    invitePreview: qs('[data-invite-preview]'),
    inviteStatusPill: qs('[data-invite-status-pill]'),
    inviteRoomName: qs('[data-invite-room-name]'),
    inviteMeta: qs('[data-invite-meta]'),
    inviteSafeNote: qs('[data-invite-safe-note]'),

    joinForm: qs('[data-join-form]'),
    joinCodeInput: qs('[data-join-code-input]'),
    joinNameField: qs('[data-join-name-field]'),
    joinNameInput: qs('[data-join-name-input]'),
    joinSubmitBtn: qs('[data-join-submit]'),
    joinStatus: qs('[data-join-status]'),

    browserForm: qs('[data-browser-form]'),
    browserQ: qs('[data-browser-q]'),
    browserVariant: qs('[data-browser-variant]'),
    browserDifficulty: qs('[data-browser-difficulty]'),
    browserRefreshBtn: qs('[data-browser-refresh]'),
    browserMeta: qs('[data-browser-meta]'),
    browserGrid: qs('[data-browser-grid]'),

    hostForm: qs('[data-host-form]'),
    hostNameInput: qs('[data-host-name-input]'),
    roomNameInput: qs('[data-room-name-input]'),
    hostSubmitBtn: qs('[data-host-submit]'),
    hostStatus: qs('[data-host-status]'),

    lobbyStatusPill: qs('[data-lobby-status-pill]'),
    lobbyVisBadge: qs('[data-lobby-vis-badge]'),
    lobbySafeBadge: qs('[data-lobby-safe-badge]'),
    lobbyRoomName: qs('[data-lobby-room-name]'),
    lobbyHostLine: qs('[data-lobby-host-line]'),
    lobbySettingsStrip: qs('[data-lobby-settings-strip]'),
    lobbyCode: qs('[data-lobby-code]'),
    copyInviteBtn: qs('[data-copy-invite]'),
    hideCodeBtns: qsa('[data-toggle-hide-code]'),
    lobbyCopyStatus: qs('[data-lobby-copy-status]'),
    lobbyHostControls: qs('[data-lobby-host-controls]'),
    toggleLockBtn: qs('[data-toggle-lock]'),
    lockLabel: qs('[data-lock-label]'),
    toggleLobbySettingsBtn: qs('[data-toggle-lobby-settings]'),
    lobbySettingsForm: qs('[data-lobby-settings-form]'),
    lobbySettingsSubmitBtn: qs('[data-lobby-settings-submit]'),
    lobbyRosterHeading: qs('[data-lobby-roster-heading]'),
    lobbyRosterSub: qs('[data-lobby-roster-sub]'),
    lobbyRoster: qs('[data-lobby-roster]'),
    lobbyOverflow: qs('[data-lobby-overflow]'),
    playerLeaveBtn: qs('[data-player-leave-btn]'),
    lobbyHostStart: qs('[data-lobby-host-start]'),
    startMatchBtn: qs('[data-start-match]'),
    startNote: qs('[data-start-note]'),
    lobbyWaiting: qs('[data-lobby-waiting]'),
    lobbyWaitingText: qs('[data-lobby-waiting-text]'),
    lobbyActionStatus: qs('[data-lobby-action-status]'),

    arenaLeaveBtn: qs('[data-arena-leave-btn]'),
    hudCode: qs('[data-hud-code]'),
    hudVariant: qs('[data-hud-variant]'),
    hudDiff: qs('[data-hud-diff]'),
    hudRound: qs('[data-hud-round]'),
    hudSpectator: qs('[data-hud-spectator]'),
    hudRank: qs('[data-hud-rank]'),
    hudStreak: qs('[data-hud-streak]'),
    hudScore: qs('[data-hud-score]'),
    progressStrip: qs('[data-progress-strip]'),
    lockedText: qs('[data-locked-text]'),
    lockedYou: qs('[data-locked-you]'),
    lockedBarWrap: qs('[data-locked-bar-wrap]'),
    lockedFill: qs('[data-locked-fill]'),

    stage: qs('[data-bqp-stage]'),
    splashCanvas: qs('[data-splash-canvas]'),
    impactFlash: qs('[data-impact-flash]'),
    shockwave: qs('[data-shockwave]'),
    modelHost: qs('[data-model-host]'),
    webglFallback: qs('[data-webgl-fallback]'),
    webglFallbackText: qs('[data-webgl-fallback-text]'),
    modelLoader: qs('[data-model-loader]'),
    loaderText: qs('[data-loader-text]'),
    stageTools: qs('[data-stage-tools]'),
    toggleComicBtn: qs('[data-toggle-comic]'),
    replayRoarBtn: qs('[data-replay-roar]'),
    mysteryLockup: qs('[data-mystery-lockup]'),
    stageLogo: qs('[data-stage-logo]'),
    eraHint: qs('[data-era-hint]'),
    twistBadge: qs('[data-twist-badge]'),
    stageLockin: qs('[data-stage-lockin]'),
    arenaStatus: qs('[data-arena-status]'),
    revealLockup: qs('[data-reveal-lockup]'),
    resultStamp: qs('[data-result-stamp]'),
    revealName: qs('[data-reveal-name]'),
    revealRaid: qs('[data-reveal-raid]'),
    revealExp: qs('[data-reveal-exp]'),
    revealStats: qs('[data-reveal-stats]'),
    stageTimerDock: qs('[data-stage-timer-dock]'),
    timerWrap: qs('[data-timer-wrap]'),
    timerSec: qs('[data-timer-sec]'),
    timerBarWrap: qs('[data-timer-bar-wrap]'),
    timerFill: qs('[data-timer-fill]'),

    choices: qs('[data-choices]'),
    hostPlayBar: qs('[data-host-play-bar]'),
    autoAdvanceNote: qs('[data-auto-advance-note]'),
    hostNextBtn: qs('[data-host-next]'),
    hostNextLabel: qs('[data-host-next-label]'),

    revealPanel: qs('[data-reveal-panel]'),
    leaderBanner: qs('[data-leader-banner]'),
    leadChangeBadge: qs('[data-lead-change-badge]'),
    leaderHeadline: qs('[data-leader-headline]'),
    leaderMargin: qs('[data-leader-margin]'),
    revealCountdown: qs('[data-reveal-countdown]'),
    yourDeltaPill: qs('[data-your-delta-pill]'),
    top5List: qs('[data-top5-list]'),
    yourStandingRow: qs('[data-your-standing-row]'),

    podiumMeta: qs('[data-podium-meta]'),
    podiumHeading: qs('[data-podium-heading]'),
    olympicPodium: qs('[data-olympic-podium]'),
    yourFinish: qs('[data-your-finish]'),
    rematchBtn: qs('[data-rematch-btn]'),
    copyRecapBtn: qs('[data-copy-recap-btn]'),
    backHubBtn: qs('[data-back-hub-btn]'),
    backHubLabel: qs('[data-back-hub-label]'),
    podiumStatus: qs('[data-podium-status]'),
    awardsSection: qs('[data-awards-section]'),
    podiumAwards: qs('[data-podium-awards]'),
    podiumLbNote: qs('[data-podium-lb-note]'),
    podiumLbBody: qs('[data-podium-lb-body]'),
    shameCallout: qs('[data-shame-callout]'),
    shameHeadline: qs('[data-shame-headline]'),
    shameFlavor: qs('[data-shame-flavor]'),
  };

  // ── Runtime State ───────────────────────────────────────────────────────

  let stage3D = null;
  let stage3DLoading = null;
  let stage3DFailed = false;

  const state = {
    view: 'hub', // 'hub' | 'lobby' | 'play' | 'podium'
    activeHubTab: 'join',
    wsEnabled: null, // null = unknown (try WS), true = WS preferred, false = HTTP polling
    hasEverOpenedWs: false,
    wsInitFailures: 0,
    joinAttempt: readRoomAttempt(JOIN_ATTEMPT_STORAGE_KEY),
    hostAttempt: readRoomAttempt(HOST_ATTEMPT_STORAGE_KEY),
    session: null, // { code, playerId, token, hostToken, role, assignedName }
    room: null,
    invitePreview: null,
    previewSeq: 0,
    hideCode: loadHideCodePref(),
    comicStyleOn: true,

    // In-flight guards
    inFlight: {
      join: false,
      host: false,
      start: false,
      lock: false,
      settings: false,
      next: false,
      rematch: false,
      kicks: new Set(),
    },

    // Sync & transport
    clock: createPartyClock(),
    lastSessionSaveAt: 0,
    ws: null,
    wsConnected: false,
    wsPingTimer: 0,
    wsTimeout: 0,
    wsReconnectTimer: 0,
    wsReconnectAttempt: 0,
    pollTimer: 0,
    pollingSession: null,
    browserTimer: 0,
    timerRaf: 0,
    lastUrgentSec: -1,
    expirySyncSentForKey: '',

    // Round & DOM diff guards
    loadedRoundKey: '',
    loadedModelRoundKey: '',
    isLoadingModel: false,
    pendingRevealRoundKey: '',
    revealedRoundKey: '',
    podiumPlayedKey: '',
    loadSeq: 0,
    currentPres: null,
    currentTarget: null,
    optimisticChoiceId: null,
    optimisticRoundKey: '',
    lastPlayerCount: 0,
    lastRosterSig: '',
  };

  function announce(msg) {
    if (!els.announcer || !msg) return;
    els.announcer.textContent = '';
    requestAnimationFrame(() => {
      els.announcer.textContent = msg;
    });
  }

  function showStatus(node, msg, isError = false) {
    if (!node) return;
    node.textContent = msg || '';
    node.classList.toggle('is-error', Boolean(isError));
  }

  function showHubAlert(msg) {
    if (!els.hubAlert || !els.hubAlertText) return;
    els.hubAlertText.textContent = msg;
    els.hubAlert.hidden = false;
    announce(msg);
  }

  function clearHubAlert() {
    if (els.hubAlert) els.hubAlert.hidden = true;
  }

  function syncSfxButtons() {
    const on = sfx.isEnabled();
    qsa('[data-sfx-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(on));
      btn.classList.toggle('is-muted', !on);
      const icon = btn.querySelector('[data-sfx-icon]');
      const label = btn.querySelector('[data-sfx-label]');
      if (icon) icon.textContent = on ? '🔊' : '🔇';
      if (label) label.textContent = on ? 'Audio On' : 'Muted';
    });
  }

  function syncHideCodeUI() {
    const hidden = Boolean(state.hideCode);
    if (state.room?.code) {
      if (els.lobbyCode) {
        els.lobbyCode.textContent = hidden ? '•••••' : state.room.code;
        els.lobbyCode.classList.toggle('is-masked', hidden);
      }
      if (els.hudCode) {
        els.hudCode.textContent = hidden ? '•••••' : state.room.code;
      }
      if (els.podiumLbNote && state.room.podium) {
        els.podiumLbNote.textContent = `Showing top ${state.room.podium.fullLeaderboard?.length || 0} of ${state.room.podium.totalPlayers} raiders in Room ${hidden ? '•••••' : state.room.code}.`;
      }
      updateBrowserUrlCode(hidden ? '' : state.room.code);
    }
    for (const btn of els.hideCodeBtns) {
      btn.setAttribute('aria-pressed', String(hidden));
      const label = btn.querySelector('[data-hide-code-label]');
      if (label) {
        label.textContent = hidden ? 'Show Code' : 'Hide Code';
      } else {
        btn.setAttribute('aria-label', hidden ? 'Show room code' : 'Hide room code');
        btn.textContent = hidden ? '🙈' : '👁️';
      }
    }
  }

  function setConnIndicator(visible, label = 'Live Sync', reconnecting = false) {
    if (!els.connPill) return;
    els.connPill.hidden = !visible;
    els.connPill.classList.toggle('is-reconnecting', reconnecting);
    if (els.connText) els.connText.textContent = label;
  }

  function serverNow() {
    return state.clock.now();
  }

  function inviteUrlForCode(code) {
    const clean = normalizeCode(code);
    const url = new URL(partyHref, window.location.origin);
    if (clean) url.searchParams.set('code', clean);
    return url.href;
  }

  function updateBrowserUrlCode(code) {
    try {
      const url = new URL(window.location.href);
      if (code) {
        url.searchParams.set('code', code);
        url.searchParams.delete('party');
      } else {
        url.searchParams.delete('code');
        url.searchParams.delete('party');
      }
      window.history.replaceState({}, '', url.pathname + url.search);
    } catch { /* ignore */ }
  }

  // ── View Switching ──────────────────────────────────────────────────────

  function switchView(nextView) {
    const prevView = state.view;
    state.view = nextView;
    shell.dataset.view = nextView;
    document.body.dataset.bqView = nextView;

    if (els.hubScreen) els.hubScreen.hidden = nextView !== 'hub';
    if (els.lobbyScreen) els.lobbyScreen.hidden = nextView !== 'lobby';
    if (els.playScreen) els.playScreen.hidden = nextView !== 'play';
    if (els.podiumScreen) els.podiumScreen.hidden = nextView !== 'podium';

    if (nextView !== 'play') {
      stopCountdownRaf();
      stage3D?.setSuspended(true);
    } else {
      stage3D?.setSuspended(false);
      requestAnimationFrame(() => stage3D?.resize());
    }

    if (nextView === 'hub') {
      setConnIndicator(false);
      startBrowserAutoRefresh();
    } else {
      stopBrowserAutoRefresh();
    }

    if (prevView !== nextView) {
      window.scrollTo(0, 0);
      const focusTarget = nextView === 'hub'
        ? els.hubHeading
        : nextView === 'lobby'
          ? els.lobbyRoomName
          : nextView === 'play'
            ? els.arenaHeading
            : els.podiumHeading;
      if (focusTarget) {
        requestAnimationFrame(() => focusTarget.focus({ preventScroll: true }));
      }
    }
  }

  // ── Hub Tabs (Accessible Roving Keyboard + Selection Follows Focus) ─────

  function selectHubTab(tabId, { focus = false } = {}) {
    state.activeHubTab = tabId;
    for (const tab of els.hubTabs) {
      const selected = tab.dataset.hubTab === tabId;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focus) tab.focus();
    }
    for (const panel of els.hubPanels) {
      panel.hidden = panel.dataset.hubPanel !== tabId;
    }
    if (tabId === 'join') {
      refreshPublicRooms();
    }
  }

  // ── API Helpers ─────────────────────────────────────────────────────────

  // ── Dual Transport: WebSocket + Automatic HTTP Polling Fallback ─────────

  function closeTransport() {
    if (state.wsPingTimer) {
      clearInterval(state.wsPingTimer);
      state.wsPingTimer = 0;
    }
    clearTimeout(state.wsTimeout);
    state.wsTimeout = 0;
    if (state.wsReconnectTimer) {
      clearTimeout(state.wsReconnectTimer);
      state.wsReconnectTimer = 0;
    }
    if (state.pollTimer) {
      clearTimeout(state.pollTimer);
      state.pollTimer = 0;
    }
    if (state.ws) {
      const sock = state.ws;
      state.ws = null;
      state.wsConnected = false;
      sock.onopen = null;
      sock.onmessage = null;
      sock.onclose = null;
      sock.onerror = null;
      try { sock.close(1000, 'Leaving'); } catch { /* ignore */ }
    }
  }

  function startSessionTransport() {
    closeTransport();
    if (!state.session) return;

    if (state.wsEnabled !== false && typeof WebSocket === 'function') {
      connectWebSocket();
    } else {
      setConnIndicator(true, 'Live Sync', false);
      scheduleHttpPoll(900);
    }
  }

  function connectWebSocket() {
    if (!state.session) return;
    if (state.ws && (state.ws.readyState === WebSocket.OPEN || state.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    if (state.wsReconnectTimer) {
      clearTimeout(state.wsReconnectTimer);
      state.wsReconnectTimer = 0;
    }

    const { code, playerId, token } = state.session;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}${API_PREFIX}/rooms/${encodeURIComponent(code)}/ws?playerId=${encodeURIComponent(playerId)}&token=${encodeURIComponent(token)}`;

    let opened = false;
    let pingSentAt = null;
    let sock;
    try {
      sock = new WebSocket(wsUrl);
    } catch {
      state.wsEnabled = false;
      setConnIndicator(true, 'Live Sync', false);
      scheduleHttpPoll(900);
      return;
    }

    state.ws = sock;
    setConnIndicator(true, 'Connecting...', true);
    // A proxy can leave a WebSocket handshake pending for an entire round.
    if (!state.pollTimer) scheduleHttpPoll(1200);

    const loseUnresponsiveSocket = () => {
      handleClose(0);
      try { sock.close(); } catch { /* ignore */ }
    };
    state.wsTimeout = window.setTimeout(loseUnresponsiveSocket, 12000);

    sock.onopen = () => {
      if (state.ws !== sock) return;
      opened = true;
      state.wsConnected = true;
      state.wsEnabled = true;
      state.hasEverOpenedWs = true;
      state.wsInitFailures = 0;
      state.wsReconnectAttempt = 0;
      if (state.pollTimer) {
        clearTimeout(state.pollTimer);
        state.pollTimer = 0;
      }
      setConnIndicator(true, 'Live WebSocket', false);
      const ping = () => {
        if (state.ws !== sock || sock.readyState !== WebSocket.OPEN) return;
        clearTimeout(state.wsTimeout);
        state.wsTimeout = window.setTimeout(loseUnresponsiveSocket, 10000);
        try {
          pingSentAt = localTime();
          sock.send(JSON.stringify({ type: 'ping' }));
        } catch {
          loseUnresponsiveSocket();
        }
      };
      ping();
      if (state.ws === sock) state.wsPingTimer = window.setInterval(ping, 25000);
    };

    sock.onmessage = (event) => {
      if (state.ws !== sock) return;
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'pong') {
        clearTimeout(state.wsTimeout);
        state.wsTimeout = 0;
        state.clock.observe(msg.serverTime, { sentAt: pingSentAt });
        pingSentAt = null;
        return;
      }
      if (msg.type === 'progress') {
        if (state.room?.status === 'question' && msg.matchNumber === state.room.matchNumber
            && msg.roundIndex === state.room.round?.index
            && msg.serverTime >= state.room.serverTime) {
          state.room.round.answeredCount = msg.answeredCount;
          state.room.round.activePlayerCount = msg.activePlayerCount;
          updateLockedInMeter(msg.answeredCount, msg.activePlayerCount);
        }
        return;
      }
      if (msg.type === 'answer-ack') {
        if (state.room?.status === 'question' && msg.roundIndex === state.room.round?.index
            && (msg.matchNumber == null || msg.matchNumber === state.room.matchNumber)) {
          state.room.round.hasAnswered = true;
          state.room.round.yourChoiceId = String(msg.choiceId ?? state.optimisticChoiceId ?? '');
          state.room.round.answeredCount = msg.answeredCount;
          state.room.round.activePlayerCount = msg.activePlayerCount;
          showStatus(els.arenaStatus, '');
          updateLockedInMeter(msg.answeredCount, msg.activePlayerCount);
        }
        return;
      }
      if (msg.type === 'kicked') {
        handleRemovedFromRoom(msg.error || 'You were removed from the party by the host.');
        return;
      }
      if (msg.type === 'error') {
        const answerError = msg.action === 'answer' || msg.roundIndex != null;
        if (answerError) {
          if (state.room?.status !== 'question' || state.room.round?.hasAnswered
              || msg.roundIndex !== state.room.round?.index
              || (msg.matchNumber != null && msg.matchNumber !== state.room.matchNumber)) return;
          rollbackOptimisticAnswer(msg.error || 'Could not submit answer.');
        } else {
          const target = state.view === 'play' ? els.arenaStatus
            : state.view === 'lobby' ? els.lobbyActionStatus : els.podiumStatus;
          showStatus(target, msg.error || 'Action failed.', true);
        }
        return;
      }
      if (msg.type === 'state' && msg.room) {
        applyRoomSnapshot(msg.room, msg.event || 'state');
      }
    };

    sock.onerror = () => {
      // Handled in onclose
    };

    function handleClose(code, reason = '') {
      if (state.ws !== sock) return;
      clearTimeout(state.wsTimeout);
      state.wsTimeout = 0;
      state.ws = null;
      state.wsConnected = false;
      if (state.wsPingTimer) {
        clearInterval(state.wsPingTimer);
        state.wsPingTimer = 0;
      }
      if (!state.session) return;

      if (code === 1000 && reason === 'Room closed') {
        handleRemovedFromRoom('This party room has closed.');
        return;
      }
      if (code === 4003) {
        handleRemovedFromRoom('You were removed from the party by the host.');
        return;
      }
      if (code === 4001) {
        // Another tab took over this session. Reconnecting would evict it in turn.
        state.wsEnabled = false;
        setConnIndicator(true, 'Live Sync', false);
        scheduleHttpPoll(800);
        return;
      }

      // If WS has never successfully opened (local serve.js or restrictive proxy), cleanly downgrade to Live Sync HTTP polling
      if (!opened && !state.hasEverOpenedWs) {
        state.wsInitFailures += 1;
        if (state.wsInitFailures >= 2) {
          state.wsEnabled = false;
          setConnIndicator(true, 'Live Sync', false);
          scheduleHttpPoll(800);
          return;
        }
      }

      setConnIndicator(true, 'Reconnecting...', true);
      scheduleHttpPoll(1000);
      const delay = Math.min(12000, 1200 * (2 ** Math.min(state.wsReconnectAttempt, 4)));
      state.wsReconnectAttempt += 1;
      state.wsReconnectTimer = window.setTimeout(() => {
        if (state.session && !state.wsConnected && state.wsEnabled !== false) {
          connectWebSocket();
        }
      }, delay);
    }
    sock.onclose = (event) => handleClose(event.code, event.reason);
  }

  function pollDelayForStatus(status) {
    if (document.hidden) return 6000;
    if (status === 'question') return 1100;
    if (status === 'reveal') return 1300;
    if (status === 'lobby') return 2200;
    return 4000;
  }

  function scheduleHttpPoll(delayOverride = null) {
    if (state.pollTimer) {
      clearTimeout(state.pollTimer);
      state.pollTimer = 0;
    }
    if (!state.session || state.wsConnected) return;
    const delay = delayOverride ?? pollDelayForStatus(state.room?.status || 'lobby');
    state.pollTimer = window.setTimeout(() => {
      state.pollTimer = 0;
      syncRoomStateHttp();
    }, delay);
  }

  async function syncRoomStateHttp() {
    const session = state.session;
    if (!session || state.pollingSession === session) return;
    state.pollingSession = session;
    const { code, playerId, token } = session;
    try {
      const { status, ok, data, timing } = await fetchPartyResponse(
        `/rooms/${encodeURIComponent(code)}/state?playerId=${encodeURIComponent(playerId)}&token=${encodeURIComponent(token)}`,
        {},
        5000,
      );
      if (state.session !== session) return;
      if (status === 403 || status === 404) {
        handleRemovedFromRoom(data?.error || 'This party room has closed or your session expired.');
        return;
      }
      if (ok && data?.room) {
        if (!state.wsConnected) setConnIndicator(true, 'Live Sync', false);
        applyRoomSnapshot(data.room, 'poll', timing);
      } else if (!state.wsConnected) {
        setConnIndicator(true, 'Reconnecting...', true);
      }
    } catch {
      if (state.session === session && !state.wsConnected) setConnIndicator(true, 'Reconnecting...', true);
    } finally {
      if (state.pollingSession === session) state.pollingSession = null;
      if (state.session === session && !state.wsConnected) {
        scheduleHttpPoll();
      }
    }
  }

  async function sendPartyAction(payload) {
    const session = state.session;
    if (!session) return { ok: false, data: { error: 'Not connected to a party.' } };
    const body = {
      ...payload,
      playerId: session.playerId,
      token: session.token,
      ...(session.hostToken ? { hostToken: session.hostToken } : {}),
    };

    // send() only queues a frame. Retry once over HTTP if the server never
    // confirms this answer. The room accepts only the first vote per player.
    if (state.wsConnected && state.ws && state.ws.readyState === WebSocket.OPEN && payload.action === 'answer') {
      try {
        state.ws.send(JSON.stringify(body));
        await new Promise((resolve) => window.setTimeout(resolve, 1200));
        if (state.session !== session || state.room?.status !== 'question' || state.room.round?.hasAnswered
            || state.optimisticRoundKey !== `${session.code}:${payload.matchNumber}:${payload.roundIndex}`) {
          return { ok: true };
        }
      } catch { /* fallback to HTTP */ }
    }

    const res = await fetchPartyResponse(`/rooms/${encodeURIComponent(session.code)}/action`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (state.session === session && res.ok && res.data?.room) {
      applyRoomSnapshot(res.data.room, `action:${payload.action}`, res.timing);
    }
    return res;
  }

  function handleRemovedFromRoom(message) {
    const session = state.session;
    closeTransport();
    showStatus(els.lobbyCopyStatus, '');
    state.session = null;
    state.room = null;
    state.loadedRoundKey = '';
    state.loadedModelRoundKey = '';
    state.isLoadingModel = false;
    state.pendingRevealRoundKey = '';
    state.revealedRoundKey = '';
    state.podiumPlayedKey = '';
    state.lastRosterSig = '';
    state.expirySyncSentForKey = '';
    state.hasEverOpenedWs = false;
    state.wsInitFailures = 0;
    state.wsReconnectAttempt = 0;
    state.wsEnabled = null;
    state.clock = createPartyClock();
    state.lastSessionSaveAt = 0;
    state.inFlight.start = false;
    savePartySession(null, session);
    updateBrowserUrlCode('');
    switchView('hub');
    selectHubTab('join');
    if (message) showHubAlert(message);
  }

  // ── Public Lobbies Browser & Invite Preview ─────────────────────────────

  function stopBrowserAutoRefresh() {
    if (state.browserTimer) {
      clearInterval(state.browserTimer);
      state.browserTimer = 0;
    }
  }

  function startBrowserAutoRefresh() {
    stopBrowserAutoRefresh();
    state.browserTimer = window.setInterval(() => {
      if (state.view === 'hub' && state.activeHubTab === 'join' && !document.hidden) {
        refreshPublicRooms({ silent: true });
      }
    }, 12000);
  }

  async function refreshPublicRooms({ silent = false } = {}) {
    if (!els.browserGrid) return;
    const q = els.browserQ?.value.trim() || '';
    const variant = els.browserVariant?.value || '';
    const difficulty = els.browserDifficulty?.value || '';
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (variant) params.set('variant', variant);
    if (difficulty) params.set('difficulty', difficulty);

    if (!silent && els.browserMeta) {
      els.browserMeta.textContent = 'Scanning live Azeroth party rooms...';
    }

    try {
      const { ok, data } = await fetchPartyResponse(`/rooms${params.toString() ? `?${params.toString()}` : ''}`);
      if (ok && data) {
        if (typeof data.wsEnabled === 'boolean' && state.wsEnabled !== false) {
          state.wsEnabled = data.wsEnabled;
        }
        renderPublicRooms(Array.isArray(data.rooms) ? data.rooms : []);
      } else if (!silent) {
        renderPublicRooms([]);
      }
    } catch {
      if (!silent && els.browserMeta) {
        els.browserMeta.textContent = 'Could not reach the party browser. Try refreshing.';
      }
    }
  }

  function renderPublicRooms(rooms) {
    if (!els.browserGrid) return;
    els.browserGrid.replaceChildren();

    if (els.browserMeta) {
      els.browserMeta.textContent = rooms.length > 0
        ? `${rooms.length} live public ${rooms.length === 1 ? 'lobby' : 'lobbies'} active right now.`
        : 'No public lobbies match right now — host one and invite Azeroth!';
    }

    if (!rooms.length) {
      const hostBtn = el('button', {
        type: 'button',
        className: 'bq-btn bq-btn--comic-gold bqp-btn-sm',
        text: '👑 Host a Public Party',
      });
      hostBtn.addEventListener('click', () => {
        selectHubTab('host', { focus: true });
        const pubRadio = els.hostForm?.querySelector('input[name="visibility"][value="public"]');
        if (pubRadio) pubRadio.checked = true;
      });

      const empty = el('div', { className: 'bqp-empty-browser' }, [
        el('strong', { text: 'No public party rooms open yet' }),
        el('span', { text: 'Be the raid leader! Create a public room for friends, guildies, or chat.' }),
        hostBtn,
      ]);
      els.browserGrid.append(empty);
      return;
    }

    for (const room of rooms) {
      const st = formatRoomStatus(room);
      const canJoinPlayer = room.status === 'lobby' && !room.locked && room.playerCount < room.maxPlayers;
      const canSpectate = !canJoinPlayer && room.allowLateSpectators;

      const tags = [
        el('span', { className: `bqp-status-pill ${st.cls}`, text: st.text }),
        el('span', { className: 'bq-tag bq-tag--gold', text: formatVariantLabel(room.variant) }),
        el('span', { className: 'bq-tag bq-tag--cyan', text: formatDifficultyLabel(room.difficulty) }),
        el('span', { className: 'bq-tag', text: `${room.totalRounds} Rounds` }),
      ];
      if (room.streamerSafeNames) {
        tags.push(el('span', { className: 'bq-tag', text: '🛡️ Safe Names' }));
      }

      const joinBtn = el('button', {
        type: 'button',
        className: canJoinPlayer ? 'bq-btn bq-btn--comic-gold bqp-btn-sm' : 'bq-btn bq-btn--secondary bqp-btn-sm',
        disabled: !canJoinPlayer && !canSpectate,
        text: canJoinPlayer ? 'Join →' : (canSpectate ? 'Spectate →' : 'Closed'),
      });
      joinBtn.addEventListener('click', () => {
        if (state.inFlight.join || state.inFlight.host) return;
        if (els.joinCodeInput) els.joinCodeInput.value = room.code;
        fetchInvitePreview(room.code);
        const currentName = els.joinNameInput?.value.trim() || '';
        if (room.streamerSafeNames || currentName.length >= 2) {
          submitJoinRoom(room.code, currentName, joinBtn);
        } else if (els.joinNameInput) {
          els.joinNameInput.focus();
          showStatus(els.joinStatus, `Enter your Display Name to join ${room.roomName}!`, false);
        }
      });

      const card = el('article', { className: 'bqp-room-card' }, [
        el('div', { className: 'bqp-room-card-top' }, [
          el('div', {}, [
            el('h3', { className: 'bqp-room-card-name', text: room.roomName || 'Raid Party' }),
            el('p', { className: 'bqp-room-card-host', text: `Hosted by ${room.hostName || 'Host'}` }),
          ]),
          el('span', { className: 'bqp-room-code-chip', text: room.code }),
        ]),
        el('div', { className: 'bqp-room-tags' }, tags),
        el('div', { className: 'bqp-room-card-foot' }, [
          el('span', {
            className: 'bqp-room-players',
            text: `👥 ${room.playerCount} / ${room.maxPlayers}${room.spectatorCount ? ` · 👀 ${room.spectatorCount}` : ''}`,
          }),
          joinBtn,
        ]),
      ]);

      els.browserGrid.append(card);
    }
  }

  function clearInvitePreview() {
    state.invitePreview = null;
    if (els.invitePreview) els.invitePreview.hidden = true;
    updateJoinNameRequirement(false);
  }

  async function fetchInvitePreview(rawCode, { autoFocus = false } = {}) {
    const seq = ++state.previewSeq;
    const code = normalizeCode(rawCode);
    clearInvitePreview();
    if (!code || code.length < 4) return null;

    try {
      const { ok, data } = await fetchPartyResponse(`/rooms/${encodeURIComponent(code)}`);
      if (seq !== state.previewSeq) return null;
      if (!ok || !data) return null;

      state.invitePreview = data;
      const st = formatRoomStatus(data);
      if (els.inviteStatusPill) {
        els.inviteStatusPill.textContent = st.text;
        els.inviteStatusPill.className = `bqp-status-pill ${st.cls}`;
      }
      if (els.inviteRoomName) els.inviteRoomName.textContent = data.roomName || `Party ${data.code}`;
      if (els.inviteMeta) {
        els.inviteMeta.textContent = `Host: ${data.hostName} · ${formatVariantLabel(data.variant)} · ${formatDifficultyLabel(data.difficulty)} · ${data.totalRounds} Rounds · ${data.playerCount}/${data.maxPlayers} Raiders`;
      }
      if (els.inviteSafeNote) els.inviteSafeNote.hidden = !data.streamerSafeNames;
      if (els.invitePreview) els.invitePreview.hidden = false;
      updateJoinNameRequirement(Boolean(data.streamerSafeNames));

      if (autoFocus) {
        if (data.streamerSafeNames) {
          els.joinSubmitBtn?.focus();
        } else {
          els.joinNameInput?.focus();
        }
      }
      return data;
    } catch {
      return null;
    }
  }

  function updateJoinNameRequirement(streamerSafe) {
    if (els.joinNameField) {
      els.joinNameField.hidden = Boolean(streamerSafe);
    }
    if (els.joinNameInput) {
      els.joinNameInput.required = !streamerSafe;
      if (streamerSafe) els.joinNameInput.removeAttribute('aria-invalid');
    }
  }

  // ── Join & Host Actions ─────────────────────────────────────────────────

  async function submitJoinRoom(rawCode, rawName, triggerBtn = null) {
    if (state.inFlight.join || state.inFlight.host) return;
    clearHubAlert();
    const code = normalizeCode(rawCode);
    const name = String(rawName ?? '').trim();
    const safeMode = Boolean(state.invitePreview?.code === code && state.invitePreview?.streamerSafeNames);

    if (!code || code.length < 4) {
      els.joinCodeInput?.setAttribute('aria-invalid', 'true');
      showStatus(els.joinStatus, 'Please enter a valid 4–8 character room code.', true);
      els.joinCodeInput?.focus();
      return;
    }
    els.joinCodeInput?.removeAttribute('aria-invalid');

    if (!safeMode && name.length < 2) {
      els.joinNameInput?.setAttribute('aria-invalid', 'true');
      showStatus(els.joinStatus, 'Please enter a display name (at least 2 characters).', true);
      els.joinNameInput?.focus();
      return;
    }
    els.joinNameInput?.removeAttribute('aria-invalid');

    state.inFlight.join = true;
    if (els.joinSubmitBtn) els.joinSubmitBtn.disabled = true;
    if (triggerBtn) triggerBtn.disabled = true;
    showStatus(els.joinStatus, `Joining party ${code}...`, false);

    try {
      if (state.joinAttempt?.code !== code || Date.now() - state.joinAttempt.updatedAt > PARTY_SESSION_TTL_MS) {
        state.joinAttempt = { code, id: globalThis.crypto?.randomUUID?.(), updatedAt: Date.now() };
      }
      storeRoomAttempt(JOIN_ATTEMPT_STORAGE_KEY, state.joinAttempt);
      const { ok, status, data, timing } = await fetchPartyResponse(`/rooms/${encodeURIComponent(code)}/join`, {
        method: 'POST',
        body: JSON.stringify({ name, joinRequestId: state.joinAttempt.id }),
      });

      if (ok || (status >= 400 && status < 500 && status !== 408 && status !== 429)) {
        state.joinAttempt = null;
        storeRoomAttempt(JOIN_ATTEMPT_STORAGE_KEY, null);
      }
      if (!ok || !data?.room) {
        showStatus(els.joinStatus, data?.error || 'Could not join party room.', true);
        return;
      }

      if (name.length >= 2 && !data.room.settings?.streamerSafeNames) {
        saveCallsign(name);
      }

      state.room = null;
      state.clock = createPartyClock();
      state.lastSessionSaveAt = 0;
      state.session = {
        code: data.code,
        playerId: data.playerId,
        token: data.token,
        hostToken: data.hostToken || '',
        role: data.role,
        assignedName: data.assignedName,
      };
      updateBrowserUrlCode(state.hideCode ? '' : data.code);
      showStatus(els.joinStatus, '');
      sfx.playJoinChime();
      applyRoomSnapshot(data.room, 'joined', timing);
      startSessionTransport();
    } catch {
      showStatus(els.joinStatus, 'Network error while joining party. Please try again.', true);
    } finally {
      state.inFlight.join = false;
      if (els.joinSubmitBtn) els.joinSubmitBtn.disabled = false;
      if (triggerBtn) triggerBtn.disabled = false;
    }
  }

  async function submitHostRoom() {
    if (state.inFlight.host || state.inFlight.join || !els.hostForm) return;
    clearHubAlert();
    const fd = new FormData(els.hostForm);
    const hostName = String(fd.get('hostName') || '').trim();

    if (hostName.length < 2) {
      els.hostNameInput?.setAttribute('aria-invalid', 'true');
      showStatus(els.hostStatus, 'Please enter a host name (at least 2 characters).', true);
      els.hostNameInput?.focus();
      return;
    }
    els.hostNameInput?.removeAttribute('aria-invalid');

    const payload = {
      hostName,
      roomName: String(fd.get('roomName') || '').trim(),
      visibility: String(fd.get('visibility') || 'private'),
      variant: String(fd.get('variant') || 'raid-boss'),
      difficulty: String(fd.get('difficulty') || 'medium'),
      totalRounds: Number(fd.get('totalRounds') || 10),
      maxPlayers: Number(fd.get('maxPlayers') || 100),
      autoAdvanceSec: Number(fd.get('autoAdvanceSec') ?? 8),
      hostPlays: fd.get('hostPlays') !== null,
      streamerSafeNames: fd.get('streamerSafeNames') !== null,
      allowLateSpectators: fd.get('allowLateSpectators') !== null,
    };

    state.inFlight.host = true;
    if (els.hostSubmitBtn) els.hostSubmitBtn.disabled = true;
    showStatus(els.hostStatus, 'Summoning your party lobby...', false);

    try {
      if (!state.hostAttempt || Date.now() - state.hostAttempt.updatedAt > PARTY_SESSION_TTL_MS) {
        state.hostAttempt = { id: globalThis.crypto?.randomUUID?.(), updatedAt: Date.now() };
      }
      storeRoomAttempt(HOST_ATTEMPT_STORAGE_KEY, state.hostAttempt);
      const { ok, status, data, timing } = await fetchPartyResponse('/rooms', {
        method: 'POST',
        body: JSON.stringify({ ...payload, createRequestId: state.hostAttempt.id }),
      });

      if (ok || (status >= 400 && status < 500 && status !== 408 && status !== 429)) {
        state.hostAttempt = null;
        storeRoomAttempt(HOST_ATTEMPT_STORAGE_KEY, null);
      }
      if (!ok || !data?.room) {
        showStatus(els.hostStatus, data?.error || 'Could not create party room.', true);
        return;
      }

      saveCallsign(hostName);
      state.room = null;
      state.clock = createPartyClock();
      state.lastSessionSaveAt = 0;
      state.session = {
        code: data.code,
        playerId: data.playerId,
        token: data.token,
        hostToken: data.hostToken || data.token,
        role: data.role,
        assignedName: data.assignedName,
      };
      updateBrowserUrlCode(state.hideCode ? '' : data.code);
      showStatus(els.hostStatus, '');
      sfx.playJoinChime();
      applyRoomSnapshot(data.room, 'created', timing);
      startSessionTransport();
    } catch {
      showStatus(els.hostStatus, 'Network error creating party. Please try again.', true);
    } finally {
      state.inFlight.host = false;
      if (els.hostSubmitBtn) els.hostSubmitBtn.disabled = false;
    }
  }

  // ── Room Snapshot Dispatcher ────────────────────────────────────────────

  function applyRoomSnapshot(room, eventName = 'state', timing) {
    if (!room || room.code !== state.session?.code) return;
    if (room.status === 'closed') {
      handleRemovedFromRoom('The host closed this party room.');
      return;
    }
    // A slow catalog lookup can timestamp a new match before the last lobby poll.
    if (state.room?.code === room.code && (room.matchNumber < state.room.matchNumber
        || (room.matchNumber === state.room.matchNumber && room.serverTime < state.room.serverTime))) return;

    state.clock.observe(room.serverTime, timing);
    const now = Date.now();
    if (now - state.lastSessionSaveAt >= SESSION_REFRESH_MS) {
      savePartySession(state.session, null, now);
      state.lastSessionSaveAt = now;
    }
    const prevPlayerCount = state.lastPlayerCount;
    state.room = room;
    state.lastPlayerCount = room.playerCount || 0;

    if (room.status === 'lobby') {
      if (state.view === 'lobby' && eventName === 'player-joined' && room.playerCount > prevPlayerCount) {
        sfx.playJoinChime();
      }
      state.loadedRoundKey = '';
      state.loadedModelRoundKey = '';
      state.pendingRevealRoundKey = '';
      state.revealedRoundKey = '';
      state.optimisticChoiceId = null;
      state.optimisticRoundKey = '';
      switchView('lobby');
      renderLobbyScreen(room);
      return;
    }

    if (room.status === 'question' || room.status === 'reveal') {
      switchView('play');
      renderPlayScreen(room);
      return;
    }

    if (room.status === 'podium') {
      switchView('podium');
      renderPodiumScreen(room);
    }
  }

  // ── SCREEN 2: LOBBY RENDERING ───────────────────────────────────────────

  function renderLobbyScreen(room) {
    const isHost = Boolean(room.you?.isHost);
    const s = room.settings || {};

    if (els.lobbyRoomName) els.lobbyRoomName.textContent = s.roomName || 'Party';
    if (els.lobbyHostLine) {
      const roleNote = room.you?.role === 'spectator' ? ' · You are Spectating' : '';
      els.lobbyHostLine.textContent = `Hosted by ${room.hostName}${roleNote}`;
    }

    const st = formatRoomStatus(room);
    if (els.lobbyStatusPill) {
      els.lobbyStatusPill.textContent = st.text;
      els.lobbyStatusPill.className = `bqp-status-pill ${st.cls}`;
    }
    if (els.lobbyVisBadge) {
      els.lobbyVisBadge.textContent = s.visibility === 'public' ? '🌍 PUBLIC' : '🔒 PRIVATE';
    }
    if (els.lobbySafeBadge) {
      els.lobbySafeBadge.hidden = !s.streamerSafeNames;
    }

    syncHideCodeUI();

    if (els.lobbySettingsStrip) {
      const chips = [
        `⚔️ ${formatVariantLabel(s.variant)}`,
        `🎯 ${formatDifficultyLabel(s.difficulty)}`,
        `🔁 ${s.totalRounds || 10} Rounds`,
        `👥 Max ${s.maxPlayers || 100}`,
        s.autoAdvanceSec > 0 ? `⏱ ${s.autoAdvanceSec}s Reveal` : '🎮 Manual Reveal',
      ];
      els.lobbySettingsStrip.replaceChildren(...chips.map((txt) => el('span', { className: 'bq-tag bq-tag--gold', text: txt })));
    }

    if (els.lobbyHostControls) els.lobbyHostControls.hidden = !isHost;
    if (els.playerLeaveBtn) els.playerLeaveBtn.hidden = isHost;
    if (els.lobbyHostStart) els.lobbyHostStart.hidden = !isHost;
    if (els.lobbyWaiting) els.lobbyWaiting.hidden = isHost;

    if (isHost) {
      if (els.toggleLockBtn) {
        els.toggleLockBtn.setAttribute('aria-pressed', String(Boolean(room.locked)));
        els.toggleLockBtn.disabled = state.inFlight.lock;
      }
      if (els.lockLabel) els.lockLabel.textContent = room.locked ? '🔒 Unlock Lobby' : '🔓 Lock Lobby';
      const hasPlayers = (room.playerCount || 0) >= 1;
      if (els.startMatchBtn) {
        els.startMatchBtn.disabled = state.inFlight.start || !hasPlayers;
      }
      if (els.startNote) {
        els.startNote.textContent = hasPlayers
          ? 'Starting locks the lobby to new players and launches Round 1 for everyone simultaneously.'
          : 'Waiting for at least 1 active player to join before starting (you are in Spectator Host mode).';
      }

      if (els.lobbySettingsForm && els.lobbySettingsForm.hidden) {
        const setVal = (name, val) => {
          const ctrl = els.lobbySettingsForm.elements.namedItem(name);
          if (ctrl) ctrl.value = String(val);
        };
        setVal('variant', s.variant || 'raid-boss');
        setVal('difficulty', s.difficulty || 'medium');
        setVal('totalRounds', s.totalRounds || 10);
        setVal('autoAdvanceSec', s.autoAdvanceSec ?? 8);
      }
    } else if (els.lobbyWaitingText) {
      els.lobbyWaitingText.textContent = `Waiting for ${room.hostName} to start the party match... (You are ${room.you?.name || 'Ready'})`;
    }

    // Roster (skip DOM rebuild if signature unchanged to preserve focus on Kick buttons)
    if (els.lobbyRosterHeading) {
      els.lobbyRosterHeading.textContent = `Raiders Ready (${room.playerCount} / ${s.maxPlayers || 100})`;
    }
    if (els.lobbyRosterSub) {
      els.lobbyRosterSub.textContent = room.spectatorCount > 0
        ? `${room.spectatorCount} spectator${room.spectatorCount === 1 ? '' : 's'} watching`
        : 'Share the room code or invite link above to bring in your squad.';
    }

    const roster = Array.isArray(room.rosterPreview) ? room.rosterPreview : [];
    const rosterSig = `${isHost ? 'H' : 'P'}|${room.you?.id || ''}|${roster.map((p) => `${p.id}:${p.name}:${p.isHost ? 1 : 0}`).join(',')}`;
    if (els.lobbyRoster && state.lastRosterSig !== rosterSig) {
      state.lastRosterSig = rosterSig;
      if (!roster.length) {
        els.lobbyRoster.replaceChildren(
          el('li', { className: 'bqp-roster-pill', text: 'Waiting for raiders to join...' }),
        );
      } else {
        const items = roster.map((p) => {
          const isYou = p.id === room.you?.id;
          const classes = ['bqp-roster-pill'];
          if (isYou) classes.push('is-you');
          if (p.isHost) classes.push('is-host');

          const children = [];
          if (p.isHost) children.push(el('span', { 'aria-hidden': 'true', text: '👑' }));
          children.push(el('span', { text: isYou ? `${p.name} (You)` : p.name }));

          if (isHost && !p.isHost) {
            const kickBtn = el('button', {
              type: 'button',
              className: 'bqp-kick-btn',
              'aria-label': `Remove ${p.name} from party`,
              title: `Kick ${p.name}`,
              text: '✕',
            });
            kickBtn.addEventListener('click', () => handleKickPlayer(p.id, p.name, kickBtn));
            children.push(kickBtn);
          }

          return el('li', { className: classes.join(' ') }, children);
        });
        els.lobbyRoster.replaceChildren(...items);
      }
    }

    if (els.lobbyOverflow) {
      const ov = Number(room.rosterOverflow) || 0;
      els.lobbyOverflow.hidden = ov <= 0;
      if (ov > 0) els.lobbyOverflow.textContent = `+${ov.toLocaleString('en-US')} more raiders ready in the lobby`;
    }
  }

  async function handleKickPlayer(targetId, targetName, btn = null) {
    if (state.inFlight.kicks.has(targetId)) return;
    state.inFlight.kicks.add(targetId);
    if (btn) btn.disabled = true;
    showStatus(els.lobbyActionStatus, `Removing ${targetName}...`);
    try {
      const res = await sendPartyAction({ action: 'kick', targetPlayerId: targetId });
      if (!res.ok) {
        showStatus(els.lobbyActionStatus, res.data?.error || 'Could not remove player.', true);
      } else {
        showStatus(els.lobbyActionStatus, `Removed ${targetName} from lobby.`);
      }
    } catch {
      showStatus(els.lobbyActionStatus, 'Network error while removing player.', true);
    } finally {
      state.inFlight.kicks.delete(targetId);
      if (btn) btn.disabled = false;
    }
  }

  // ── 3D WebGL Silhouette Stage ───────────────────────────────────────────

  function ensure3DStage() {
    if (stage3D || stage3DFailed || !els.modelHost) return Promise.resolve(stage3D);
    if (stage3DLoading) return stage3DLoading;

    stage3DLoading = (async () => {
      try {
        stage3D = await createBoss3DStage(els.modelHost, {
          transparent: true,
          pedestal: false,
          plinthMode: 'none',
          turntable: false,
          lighting: 'gold',
          styleMode: 'classic',
          silhouette: true,
        });
        stage3D.setTransparent(true);
        stage3D.setPedestalVisible(false);
        stage3D.setParticlesEnabled(false);
        stage3D.setSuspended(state.view !== 'play');
      } catch {
        stage3DFailed = true;
        stage3D = null;
      }
      return stage3D;
    })().finally(() => { stage3DLoading = null; });
    return stage3DLoading;
  }

  async function resolvePartyTarget3D(target) {
    if (!target) return null;
    if (target.variant === 'raid-boss' || (/^\d+$/.test(String(target.id || '')) && !target.shardId)) {
      const bossRes = await resolveBoss3DModel(target.id).catch(() => null);
      if (bossRes?.url) return bossRes;
    }
    if (target.slug) {
      const showRes = await resolveShowcase3DModel(target.slug).catch(() => null);
      if (showRes?.url) return showRes;
    }
    if (target.shardId) {
      const shard = await loadCatalogShard(target.shardId).catch(() => null);
      const entry = shard?.entries?.[target.slug] || shard?.entries?.[String(target.slug || '').toLowerCase()];
      if (entry && (entry.url || entry.file)) {
        const base = (shard.baseUrl || CATALOG_SHARDS_BASE_URL || 'https://models.wowcosmos.com').replace(/\/$/, '');
        return {
          ...entry,
          slug: target.slug,
          url: entry.url || `${base}/${entry.file.replace(/^\//, '')}`,
        };
      }
    }
    if (target.glbFile) {
      const base = String(CATALOG_SHARDS_BASE_URL || 'https://models.wowcosmos.com').replace(/\/$/, '');
      return {
        slug: target.slug,
        file: target.glbFile,
        url: target.glbFile.startsWith('http') ? target.glbFile : `${base}/${target.glbFile.replace(/^\//, '')}`,
      };
    }
    return null;
  }

  function applyPartyCameraFraming(phase = 'mystery') {
    if (!stage3D || !state.currentTarget) return;
    const isCompact = window.matchMedia('(max-width: 820px)').matches;
    const framing = state.currentPres?.framing || {};
    const twist = phase === 'mystery' ? (Number(state.currentTarget.yawTwist) || 0) : 0;

    if (isCompact) {
      stage3D.setViewOffset?.(0, 0);
    } else {
      stage3D.setViewOffset?.(phase === 'reveal' ? 0.195 : 0.215, 0);
    }

    stage3D.resize();

    const baseDistScale = Number.isFinite(framing.distScale)
      ? Math.max(0.75, Math.min(1.25, framing.distScale))
      : 1;
    const fillScale = isCompact
      ? (phase === 'reveal' ? 0.84 : 0.86)
      : (phase === 'reveal' ? 0.80 : 0.82);

    stage3D.setCameraAngle({
      yaw: (framing.yaw || 0) + twist,
      pitch: framing.pitch ?? 0.08,
      distScale: baseDistScale * fillScale,
      targetYOffset: framing.targetYOffset || 0,
      refit: true,
      viewportFracX: isCompact ? 0.90 : 0.56,
      viewportFracY: 0.88,
    });
  }

  function applyRevealVisualsToStage(vMeta) {
    if (els.splashCanvas && state.currentPres) {
      try {
        renderSplashBackdropToCanvas(els.splashCanvas, state.currentPres, { maxWidth: 1280, maxHeight: 720 });
      } catch { /* ignore */ }
    }
    if (els.revealLockup && state.currentPres) {
      els.revealLockup.style.setProperty('--bq-splash-font', state.currentPres.font?.cssFamily || 'var(--bq-font-comic)');
      els.revealLockup.style.setProperty('--bq-splash-accent', state.currentPres.theme?.accent || vMeta?.accent || '#ffd836');
    }
    if (stage3D) {
      if (els.stageTools) els.stageTools.hidden = false;
      void els.stage?.offsetHeight;
      applyPartyCameraFraming('reveal');
      stage3D.applyStyleMode(state.comicStyleOn ? 'comic' : 'classic');
      stage3D.setSilhouette(false, { animate: true, duration: 0.34 });
      stage3D.setParticlesEnabled(true);
      stage3D.setPaused(false);
      stage3D.setTurntable(true);
      try { stage3D.playEntranceThenIdle(); } catch { stage3D.playClip('Roar'); }
      requestAnimationFrame(() => {
        if (state.view === 'play' && state.room?.status === 'reveal') {
          applyPartyCameraFraming('reveal');
        }
      });
    }
  }

  async function loadRound3DModel(round, roundKey, phase) {
    const seq = ++state.loadSeq;
    const target = round.target;
    state.currentTarget = target;
    state.currentPres = null;
    state.isLoadingModel = true;
    state.loadedModelRoundKey = '';

    // Hide previous boss canvas immediately so it never ghosts behind the loader
    els.modelHost?.classList.add('is-loading');
    if (els.modelLoader) els.modelLoader.hidden = false;
    if (els.webglFallback) els.webglFallback.hidden = true;
    if (els.stageTools) els.stageTools.hidden = true;

    ensureSplashFonts().catch(() => {});

    const [resolved, stage] = await Promise.all([
      resolvePartyTarget3D(target).catch(() => null),
      ensure3DStage(),
    ]);
    if (seq !== state.loadSeq || state.view !== 'play') return;

    const categoryKey = target.variant === 'battle-pet'
      ? 'pet'
      : target.variant === 'world-boss'
        ? 'world-boss'
        : target.variant === 'hero'
          ? 'hero'
          : 'raid-boss';

    state.currentPres = resolveSplashPresentation(
      {
        bossId: target.variant === 'raid-boss' ? target.id : undefined,
        slug: target.slug,
        name: state.room?.round?.reveal?.answerName || target.slug || 'Warcraft Champion',
        expansion: target.expansion,
        category: categoryKey,
      },
      resolved,
    );

    let loaded3D = false;
    if (stage && resolved?.url) {
      try {
        const isRevealNow = state.room?.status === 'reveal' || state.pendingRevealRoundKey === roundKey;
        stage.setTransparent(true);
        stage.setPedestalVisible(false);
        stage.setParticlesEnabled(isRevealNow);
        stage.setTurntable(isRevealNow);
        stage.applyStyleMode(isRevealNow && state.comicStyleOn ? 'comic' : 'classic');
        stage.setSilhouette(!isRevealNow, { animate: false });

        await stage.loadModel(resolved, {
          triggerSplash: false,
          lighting: state.currentPres?.lighting || 'gold',
        });
        if (seq !== state.loadSeq || state.view !== 'play') return;

        const clip = resolved.splashClip || 'Roar';
        stage.playClip(clip);
        stage.scrubTo(Number.isFinite(resolved.splashTime) ? resolved.splashTime : 0.4);
        stage.setPaused(!isRevealNow);

        const activePhase = (state.room?.status === 'reveal' || state.pendingRevealRoundKey === roundKey) ? 'reveal' : phase;
        applyPartyCameraFraming(activePhase);
        requestAnimationFrame(() => {
          if (seq === state.loadSeq && state.view === 'play') {
            applyPartyCameraFraming(state.room?.status === 'reveal' ? 'reveal' : 'mystery');
          }
        });
        loaded3D = true;
      } catch {
        loaded3D = false;
      }
    }

    if (seq !== state.loadSeq || state.view !== 'play') return;
    state.isLoadingModel = false;
    state.loadedModelRoundKey = roundKey;
    els.modelHost?.classList.remove('is-loading');
    if (els.modelLoader) els.modelLoader.hidden = true;

    if (!loaded3D && els.webglFallback) {
      els.webglFallback.hidden = false;
      if (els.webglFallbackText) {
        els.webglFallbackText.textContent = state.room?.status === 'reveal'
          ? (state.room.round?.reveal?.answerName || 'Revealed!')
          : 'Live Silhouette Stage';
      }
    }

    // If reveal fired while GLB was still loading, immediately apply splash + full-color reveal!
    if (state.room?.status === 'reveal' || state.pendingRevealRoundKey === roundKey) {
      state.pendingRevealRoundKey = '';
      const vMeta = QUIZ_VARIANTS[target.variant || state.room?.settings?.variant || 'raid-boss'] || QUIZ_VARIANTS['raid-boss'];
      applyRevealVisualsToStage(vMeta);
    }
  }

  // ── SCREEN 3: LIVE GAMEPLAY RENDERING ───────────────────────────────────

  function updateLockedInMeter(answeredCount, activePlayerCount) {
    const answered = Math.max(0, Number(answeredCount) || 0);
    const total = Math.max(0, Number(activePlayerCount) || 0);
    const pct = total > 0 ? Math.min(100, Math.round((answered / total) * 100)) : 0;

    if (els.lockedText) {
      els.lockedText.textContent = `${answered.toLocaleString('en-US')} / ${total.toLocaleString('en-US')} raiders locked in`;
    }
    if (els.lockedFill) els.lockedFill.style.width = `${pct}%`;
    if (els.lockedBarWrap) els.lockedBarWrap.setAttribute('aria-valuenow', String(pct));
  }

  function renderPlayScreen(room) {
    const round = room.round;
    if (!round) return;

    const s = room.settings || {};
    const you = room.you;
    const isHost = Boolean(you?.isHost);
    const isSpectator = you?.role !== 'player';
    const isReveal = room.status === 'reveal';
    const roundKey = `${room.code}:${room.matchNumber}:${round.index}`;

    // HUD
    if (els.arenaLeaveBtn) {
      els.arenaLeaveBtn.textContent = isHost ? '✕ End Party' : '← Leave';
      els.arenaLeaveBtn.setAttribute('aria-label', isHost ? 'End party for all players' : 'Leave party');
    }
    syncHideCodeUI();

    const targetVariant = round.target?.variant || s.variant || 'raid-boss';
    const vMeta = QUIZ_VARIANTS[targetVariant] || QUIZ_VARIANTS['raid-boss'];
    if (els.hudVariant) {
      els.hudVariant.textContent = formatVariantLabel(s.variant).toUpperCase();
      els.hudVariant.style.background = vMeta.accent;
    }
    const diffCfg = BOSS_QUIZ_DIFFICULTIES[s.difficulty] || BOSS_QUIZ_DIFFICULTIES.medium;
    if (els.hudDiff) {
      els.hudDiff.textContent = diffCfg.label.toUpperCase();
      els.hudDiff.style.color = diffCfg.accent;
    }
    if (els.hudRound) els.hudRound.textContent = `ROUND ${round.number} / ${round.total}`;
    if (els.hudSpectator) els.hudSpectator.hidden = !isSpectator;
    if (els.hudRank) {
      els.hudRank.hidden = isSpectator || !you?.rank;
      if (you?.rank) els.hudRank.textContent = `#${you.rank}`;
    }
    if (els.hudStreak) {
      const streak = you?.streak || 0;
      els.hudStreak.hidden = isSpectator || streak < 2;
      els.hudStreak.textContent = `🔥 ${streak}x`;
    }
    if (els.hudScore) els.hudScore.textContent = Math.round(you?.score || 0).toLocaleString('en-US');

    // Hide progress strip during reveal so WHO'S IN THE LEAD fits above the fold
    if (els.progressStrip) els.progressStrip.hidden = isReveal;
    updateLockedInMeter(round.answeredCount, round.activePlayerCount);

    const effectiveChoiceId = round.yourChoiceId || (state.optimisticRoundKey === roundKey ? state.optimisticChoiceId : null);
    const hasAnswered = Boolean(round.hasAnswered || effectiveChoiceId);
    if (els.lockedYou) {
      els.lockedYou.hidden = isSpectator || !hasAnswered || isReveal;
    }

    // Load fresh 3D silhouette if new round
    if (state.loadedRoundKey !== roundKey) {
      state.loadedRoundKey = roundKey;
      state.optimisticChoiceId = null;
      state.optimisticRoundKey = '';
      state.expirySyncSentForKey = '';
      state.lastUrgentSec = -1;
      showStatus(els.arenaStatus, '');

      if (els.stageLogo) {
        els.stageLogo.src = vMeta.logoSrc;
        els.stageLogo.alt = vMeta.logoAlt;
      }
      if (els.loaderText) {
        els.loaderText.textContent = `Summoning ${vMeta.nounSingular}...`;
      }

      if (!isReveal) {
        sfx.playRoundStart();
        announce(`Round ${round.number} of ${round.total}. ${vMeta.title}`);
      }
      loadRound3DModel(round, roundKey, isReveal ? 'reveal' : 'mystery');
    }

    // Stage phase & lockups
    if (els.stage) els.stage.dataset.phase = isReveal ? 'reveal' : 'mystery';
    if (els.mysteryLockup) els.mysteryLockup.hidden = isReveal;
    if (els.stageTimerDock) els.stageTimerDock.hidden = isReveal;
    if (els.revealLockup) els.revealLockup.hidden = !isReveal;
    if (els.leaderBanner) els.leaderBanner.hidden = !isReveal;
    if (els.revealPanel) els.revealPanel.hidden = !isReveal;

    if (!isReveal) {
      if (els.eraHint) {
        const showHint = Boolean(round.target?.showExpansionHint);
        els.eraHint.hidden = !showHint;
        if (showHint) {
          els.eraHint.textContent = round.target.variant === 'battle-pet' && round.target.groupName
            ? `FAMILY HINT: ${round.target.groupName}`
            : `ERA HINT: ${round.target.expansionLabel}`;
        }
      }
      if (els.twistBadge) {
        els.twistBadge.hidden = !(Math.abs(Number(round.target?.yawTwist) || 0) > 0.01);
      }
      if (els.stageLockin) {
        els.stageLockin.hidden = isSpectator || !hasAnswered;
      }
    } else {
      if (els.stageLockin) els.stageLockin.hidden = true;
      showStatus(els.arenaStatus, '');
      triggerRevealEffectsOnce(roundKey, room, vMeta);
    }

    // Choices (in-place DOM patch so focus & vote-bar animations stay smooth!)
    renderPartyChoices(round, roundKey, { isReveal, isSpectator, effectiveChoiceId });

    // Host controls bar
    if (els.hostPlayBar) {
      els.hostPlayBar.hidden = !isHost;
      if (isHost) {
        const isLastRound = round.number >= round.total;
        if (els.hostNextLabel) {
          els.hostNextLabel.textContent = isReveal
            ? (isLastRound ? 'Show Final Podium' : 'Next Round')
            : 'Force Reveal';
        }
        if (els.autoAdvanceNote) {
          if (isReveal) {
            els.autoAdvanceNote.textContent = s.autoAdvanceSec > 0
              ? `Auto-advancing in ${s.autoAdvanceSec}s — or click to skip ahead`
              : 'Manual host control — advance when ready';
          } else {
            els.autoAdvanceNote.textContent = 'Host override: end timer & reveal answer now';
          }
        }
      }
    }

    startCountdownRaf(room);
  }

  function triggerRevealEffectsOnce(roundKey, room, vMeta) {
    const round = room.round;
    const rev = round?.reveal;
    if (!rev) return;

    const isSpectator = room.you?.role !== 'player';
    const isFirstTrigger = state.revealedRoundKey !== roundKey;

    if (els.resultStamp) {
      if (isSpectator) {
        els.resultStamp.className = 'bq-result-stamp bq-result-stamp--correct';
        els.resultStamp.textContent = 'ROUND REVEALED!';
      } else if (rev.yourCorrect) {
        els.resultStamp.className = 'bq-result-stamp bq-result-stamp--correct';
        els.resultStamp.textContent = `IT'S A HIT! +${Number(rev.yourPoints || 0).toLocaleString('en-US')} PTS`;
      } else {
        els.resultStamp.className = 'bq-result-stamp bq-result-stamp--wrong';
        els.resultStamp.textContent = round.hasAnswered ? 'NOT QUITE! +0 PTS' : "TIME'S UP! +0 PTS";
      }
    }
    if (els.revealName) els.revealName.textContent = rev.answerName || 'Unknown';
    if (els.revealRaid) els.revealRaid.textContent = rev.groupName || vMeta.nounSingular;
    if (els.revealExp) els.revealExp.textContent = rev.expansionLabel || EXPANSION_LABELS[rev.expansion] || 'Azeroth';

    if (els.revealStats) {
      const totalActive = Math.max(1, Number(round.activePlayerCount) || 1);
      const correctPct = Math.round(((Number(rev.correctTotal) || 0) / totalActive) * 100);
      const chips = [
        `✅ ${rev.correctTotal}/${round.activePlayerCount} Raiders Right (${correctPct}%)`,
        !isSpectator && (room.you?.streak || 0) >= 2 ? `🔥 ${room.you.streak}x Streak` : null,
      ].filter(Boolean);
      els.revealStats.replaceChildren(...chips.map((txt) => el('span', { className: 'bq-stat-chip', text: txt })));
    }

    // WHO'S IN THE LEAD banner
    const lb = rev.leaderBanner;
    if (els.leaderBanner && lb) {
      els.leaderBanner.classList.toggle('is-lead-change', Boolean(lb.leadChanged));
      if (els.leadChangeBadge) {
        els.leadChangeBadge.hidden = !lb.leadChanged;
        if (lb.leadChanged) {
          els.leadChangeBadge.textContent = lb.previousLeaderName
            ? `⚡ STOLE #1 FROM ${lb.previousLeaderName.toUpperCase()}!`
            : '⚡ NEW #1 LEADER!';
        }
      }
      if (els.leaderHeadline) els.leaderHeadline.textContent = lb.headline || '';
      if (els.leaderMargin) {
        if (lb.leaderName) {
          const streakBit = lb.leaderStreak >= 2 ? ` · 🔥 ${lb.leaderStreak}x streak` : '';
          let marginBit = '';
          if (lb.runnerUpName) {
            marginBit = lb.marginPts === 0
              ? ` · Tied with ${lb.runnerUpName}`
              : ` · +${lb.marginPts.toLocaleString('en-US')} pts ahead of ${lb.runnerUpName}`;
          }
          els.leaderMargin.textContent = `${lb.leaderScore.toLocaleString('en-US')} pts${marginBit}${streakBit}`;
        } else {
          els.leaderMargin.textContent = 'Next round is up for grabs!';
        }
      }
    }

    // Live Top 5 Standings Strip
    renderTop5Standings(room);

    if (!isFirstTrigger) return;
    state.revealedRoundKey = roundKey;

    if (isSpectator || rev.yourCorrect) {
      sfx.playRevealCorrect(room.you?.streak || 1);
    } else {
      sfx.playRevealWrong();
    }
    if (lb?.leadChanged) {
      window.setTimeout(() => sfx.playLeadChange(), 360);
    }

    if (els.impactFlash) {
      els.impactFlash.classList.remove('is-flashing');
      void els.impactFlash.offsetWidth;
      els.impactFlash.classList.add('is-flashing');
    }
    if (els.shockwave) {
      els.shockwave.classList.remove('is-bursting');
      void els.shockwave.offsetWidth;
      els.shockwave.classList.add('is-bursting');
    }

    // If GLB is still loading, defer reveal visuals so loadRound3DModel applies them on completion
    if (state.isLoadingModel || state.loadedModelRoundKey !== roundKey) {
      state.pendingRevealRoundKey = roundKey;
    } else {
      applyRevealVisualsToStage(vMeta);
    }

    if (!stage3D && els.webglFallbackText) {
      els.webglFallbackText.textContent = rev.answerName || 'Revealed!';
    }

    announce(`It's ${rev.answerName}! ${lb?.headline || ''}`);
  }

  function renderTop5Standings(room) {
    if (!els.top5List) return;
    const board = Array.isArray(room.leaderboard) ? room.leaderboard : [];
    const top5 = board.slice(0, 5);
    const youId = room.you?.id;
    const rev = room.round?.reveal;

    if (els.yourDeltaPill) {
      if (room.you?.role === 'player' && rev) {
        els.yourDeltaPill.hidden = false;
        const pts = Number(rev.yourPoints) || 0;
        els.yourDeltaPill.textContent = room.you.rank
          ? `Your Rank: #${room.you.rank} · ${pts > 0 ? `+${pts.toLocaleString('en-US')} pts` : '+0 pts'}`
          : `${pts > 0 ? `+${pts.toLocaleString('en-US')} pts` : '+0 pts'}`;
      } else {
        els.yourDeltaPill.hidden = true;
      }
    }

    const nodes = top5.map((row) => {
      const isYou = row.id === youId;
      const cls = ['bqp-top5-item'];
      if (row.rank === 1) cls.push('is-first');
      if (isYou) cls.push('is-you');

      const deltaPts = Number(row.lastRoundPoints) || 0;
      return el('li', { className: cls.join(' ') }, [
        el('div', { className: 'bqp-top5-row' }, [
          el('span', { className: 'bqp-top5-rank', text: row.rank === 1 ? '👑 #1' : `#${row.rank}` }),
          el('span', { className: `bqp-top5-delta${deltaPts > 0 ? '' : ' is-zero'}`, text: deltaPts > 0 ? `+${deltaPts.toLocaleString('en-US')}` : '+0' }),
        ]),
        el('span', { className: 'bqp-top5-name', text: isYou ? `${row.name} (You)` : row.name }),
        el('div', { className: 'bqp-top5-row' }, [
          el('span', { className: 'bqp-top5-score', text: `${row.score.toLocaleString('en-US')} pts` }),
          row.streak >= 2 ? el('span', { className: 'bq-tag bq-tag--crimson', text: `🔥 ${row.streak}x` }) : null,
        ]),
      ]);
    });
    els.top5List.replaceChildren(...nodes);

    if (els.yourStandingRow) {
      const inTop5 = top5.some((r) => r.id === youId);
      if (!inTop5 && room.you?.role === 'player' && room.you?.rank) {
        els.yourStandingRow.hidden = false;
        const pts = Number(rev?.yourPoints) || 0;
        els.yourStandingRow.replaceChildren(
          el('span', { text: `Your Standing: #${room.you.rank} ${room.you.name}` }),
          el('span', { text: `${room.you.score.toLocaleString('en-US')} pts (${pts > 0 ? `+${pts}` : '+0'} this round)` }),
        );
      } else {
        els.yourStandingRow.hidden = true;
      }
    }
  }

  function renderPartyChoices(round, roundKey, { isReveal, isSpectator, effectiveChoiceId }) {
    if (!els.choices) return;
    const choices = Array.isArray(round.choices) ? round.choices : [];
    const rev = round.reveal || null;
    const counts = rev?.choiceCounts || {};
    const totalVotes = isReveal
      ? Math.max(1, Object.values(counts).reduce((a, b) => a + (Number(b) || 0), 0))
      : 0;

    const letters = ['A', 'B', 'C', 'D'];
    const existingBtns = [...els.choices.querySelectorAll('.bqp-choice-btn')];
    const needsRebuild = els.choices.dataset.roundKey !== roundKey || existingBtns.length !== choices.length;

    if (needsRebuild) {
      els.choices.dataset.roundKey = roundKey;
      const buttons = choices.map((choice, idx) => {
        const cid = String(choice.id ?? choice.bossId ?? '');
        const letter = choice.letter || letters[idx] || String(idx + 1);
        const subText = [choice.groupName, choice.expansionLabel].filter(Boolean).join(' · ');

        const btn = el('button', {
          type: 'button',
          className: 'bq-choice-btn bqp-choice-btn',
          dataset: { choiceId: cid, choiceLetter: letter },
        }, [
          el('span', { className: 'bqp-vote-bg', 'aria-hidden': 'true', dataset: { voteBg: '1' } }),
          el('span', { className: 'bq-choice-letter', 'aria-hidden': 'true', text: letter }),
          el('span', { className: 'bq-choice-copy' }, [
            el('span', { className: 'bq-choice-name', text: choice.name }),
            el('span', { className: 'bq-choice-sub', text: subText, hidden: true, dataset: { choiceSub: '1' } }),
          ]),
          el('span', { className: 'bq-choice-mark', hidden: true, dataset: { choiceMark: '1' } }),
          el('span', { className: 'bqp-vote-pct', hidden: true, dataset: { votePct: '1' } }),
        ]);

        btn.addEventListener('click', () => handleSubmitAnswer(cid));
        return btn;
      });
      els.choices.replaceChildren(...buttons);
    }

    // Patch buttons in-place so focus & CSS width animations on vote bars remain smooth across polls
    const buttons = [...els.choices.querySelectorAll('.bqp-choice-btn')];
    buttons.forEach((btn, idx) => {
      const choice = choices[idx];
      if (!choice) return;
      const cid = String(choice.id ?? choice.bossId ?? '');
      const isSelected = effectiveChoiceId != null && String(effectiveChoiceId) === cid;
      const isCorrect = isReveal && String(rev?.correctChoiceId) === cid;
      const isWrongPick = isReveal && isSelected && !isCorrect;
      const disabled = isReveal || isSpectator || Boolean(effectiveChoiceId);

      btn.disabled = disabled;
      btn.classList.toggle('is-selected', !isReveal && isSelected);
      btn.classList.toggle('is-correct', isReveal && isCorrect);
      btn.classList.toggle('is-wrong', isReveal && isWrongPick);
      btn.classList.toggle('is-dimmed', isReveal && !isCorrect && !isWrongPick);

      const subEl = btn.querySelector('[data-choice-sub]');
      if (subEl) subEl.hidden = !isReveal || !subEl.textContent;

      const markEl = btn.querySelector('[data-choice-mark]');
      if (markEl) {
        markEl.hidden = isReveal || !isSelected;
        markEl.textContent = (!isReveal && isSelected) ? '🔒' : '';
      }

      const voteBg = btn.querySelector('[data-vote-bg]');
      const votePct = btn.querySelector('[data-vote-pct]');
      if (isReveal) {
        const votes = Number(counts[cid]) || 0;
        const pct = Math.round((votes / totalVotes) * 100);
        if (voteBg) voteBg.style.width = `${pct}%`;
        if (votePct) {
          votePct.hidden = false;
          votePct.textContent = `${pct}% · ${votes}`;
        }
      } else {
        if (voteBg) voteBg.style.width = '0%';
        if (votePct) votePct.hidden = true;
      }
    });
  }

  function rollbackOptimisticAnswer(errorMsg) {
    const room = state.room;
    state.optimisticChoiceId = null;
    state.optimisticRoundKey = '';
    if (els.stageLockin) els.stageLockin.hidden = true;
    if (els.lockedYou) els.lockedYou.hidden = true;
    if (room?.round && room.status === 'question') {
      const roundKey = `${room.code}:${room.matchNumber}:${room.round.index}`;
      renderPartyChoices(room.round, roundKey, {
        isReveal: false,
        isSpectator: room.you?.role !== 'player',
        effectiveChoiceId: room.round.yourChoiceId || null,
      });
    }
    showStatus(els.arenaStatus, errorMsg || 'Answer failed to send — tap again!', true);
    announce(errorMsg || 'Answer failed to send. Please try again.');
  }

  async function handleSubmitAnswer(choiceId) {
    const room = state.room;
    const session = state.session;
    if (!room || room.status !== 'question' || !room.round) return;
    if (room.you?.role !== 'player') return;
    const roundKey = `${room.code}:${room.matchNumber}:${room.round.index}`;
    if (room.round.hasAnswered || state.optimisticRoundKey === roundKey) return;

    state.optimisticChoiceId = choiceId;
    state.optimisticRoundKey = roundKey;
    showStatus(els.arenaStatus, '');
    sfx.playLockIn();
    renderPartyChoices(room.round, roundKey, { isReveal: false, isSpectator: false, effectiveChoiceId: choiceId });
    if (els.stageLockin) els.stageLockin.hidden = false;
    if (els.lockedYou) els.lockedYou.hidden = false;
    announce('Answer locked in!');

    const isPending = () => state.session === session && state.room?.status === 'question'
      && state.optimisticRoundKey === roundKey && !state.room.round?.hasAnswered;
    try {
      const res = await sendPartyAction({
        action: 'answer',
        matchNumber: room.matchNumber,
        roundIndex: room.round.index,
        choiceId,
      });
      if (!res?.ok && isPending()) {
        rollbackOptimisticAnswer(res?.data?.error || 'Could not submit answer — tap again!');
      }
    } catch {
      if (isPending()) rollbackOptimisticAnswer('Connection hiccup — tap your choice again!');
    }
  }

  // ── Synced Countdown Animation Loop ─────────────────────────────────────

  function stopCountdownRaf() {
    if (state.timerRaf) {
      cancelAnimationFrame(state.timerRaf);
      state.timerRaf = 0;
    }
  }

  function startCountdownRaf(room) {
    stopCountdownRaf();
    if (!room?.round || state.view !== 'play') return;

    const step = () => {
      const cur = state.room;
      if (!cur || !cur.round || state.view !== 'play') return;
      const now = serverNow();

      if (cur.status === 'question' && cur.round.endsAt > 0) {
        const totalMs = Math.max(1000, (cur.round.timerSec || 20) * 1000);
        const remMs = Math.max(0, cur.round.endsAt - now);
        const remSec = remMs / 1000;
        const pct = Math.max(0, Math.min(100, (remMs / totalMs) * 100));

        if (els.timerSec) els.timerSec.textContent = `${remSec.toFixed(1)}s`;
        if (els.timerFill) els.timerFill.style.width = `${pct.toFixed(1)}%`;
        if (els.timerBarWrap) els.timerBarWrap.setAttribute('aria-valuenow', String(Math.round(pct)));

        const isUrgent = remSec <= 5 && remSec > 0;
        els.timerWrap?.classList.toggle('is-urgent', isUrgent);
        if (isUrgent && !cur.round.hasAnswered && state.optimisticRoundKey !== `${cur.code}:${cur.matchNumber}:${cur.round.index}` && cur.you?.role === 'player') {
          const whole = Math.ceil(remSec);
          if (whole !== state.lastUrgentSec) {
            state.lastUrgentSec = whole;
            sfx.playTick(true);
          }
        }

        if (remMs <= 0) {
          const expKey = `q:${cur.code}:${cur.matchNumber}:${cur.round.index}`;
          if (state.expirySyncSentForKey !== expKey) {
            state.expirySyncSentForKey = expKey;
            window.setTimeout(() => {
              if (state.expirySyncSentForKey === expKey && state.view === 'play') syncRoomStateHttp();
            }, 350);
          }
        }
      } else if (cur.status === 'reveal') {
        const revEndsAt = cur.round.revealEndsAt || 0;
        if (revEndsAt > 0) {
          const remSec = Math.max(0, Math.ceil((revEndsAt - now) / 1000));
          if (els.revealCountdown) {
            els.revealCountdown.hidden = false;
            els.revealCountdown.textContent = remSec > 0
              ? (cur.round.number >= cur.round.total ? `Podium in ${remSec}s` : `Next in ${remSec}s`)
              : 'Advancing...';
          }
          if (els.autoAdvanceNote && cur.you?.isHost) {
            els.autoAdvanceNote.textContent = remSec > 0
              ? `Auto-advancing in ${remSec}s — or click to skip ahead`
              : 'Advancing to next round...';
          }
          if (revEndsAt - now <= 0) {
            const expKey = `r:${cur.code}:${cur.matchNumber}:${cur.round.index}`;
            if (state.expirySyncSentForKey !== expKey) {
              state.expirySyncSentForKey = expKey;
              window.setTimeout(() => {
                if (state.expirySyncSentForKey === expKey && state.view === 'play') syncRoomStateHttp();
              }, 350);
            }
          }
        } else if (els.revealCountdown) {
          els.revealCountdown.hidden = true;
        }
      }

      state.timerRaf = requestAnimationFrame(step);
    };

    state.timerRaf = requestAnimationFrame(step);
  }

  // ── SCREEN 4: PODIUM & MARIO PARTY AWARDS ───────────────────────────────

  function renderPodiumScreen(room) {
    const podium = room.podium;
    if (!podium) return;
    const s = room.settings || {};
    const isHost = Boolean(room.you?.isHost);
    const podiumKey = `${room.code}:${room.matchNumber}`;

    if (state.podiumPlayedKey !== podiumKey) {
      state.podiumPlayedKey = podiumKey;
      sfx.playPodiumVictory();
      announce('Match complete! Final party podium and awards are live.');
    }

    if (els.podiumMeta) {
      els.podiumMeta.textContent = `${s.roomName || 'PARTY'} · ${formatVariantLabel(s.variant).toUpperCase()} · ${formatDifficultyLabel(s.difficulty).toUpperCase()} · ${podium.totalRounds} ROUNDS`;
    }

    // Olympic Gold / Silver / Bronze Podium
    if (els.olympicPodium) {
      const medals = ['🥇', '🥈', '🥉'];
      const placeLabels = ['1ST', '2ND', '3RD'];
      const topThree = podium.topThree || [];
      els.olympicPodium.dataset.count = String(topThree.length);
      const slots = topThree.map((winner, idx) => {
        const place = idx + 1;
        const acc = Math.round(((winner.correctCount || 0) / Math.max(1, podium.totalRounds)) * 100);
        return el('div', { className: `bqp-podium-slot bqp-podium-slot--${place}` }, [
          el('span', { className: 'bqp-podium-medal', 'aria-hidden': 'true', text: medals[idx] || '🏅' }),
          el('strong', { className: 'bqp-podium-name', text: winner.name }),
          el('span', { className: 'bqp-podium-stats', text: `${acc}% · 🔥 ${winner.bestStreak || 0}x` }),
          el('div', { className: 'bqp-podium-block' }, [
            el('span', { className: 'bqp-podium-place', text: placeLabels[idx] || `#${place}` }),
            el('span', { className: 'bqp-podium-score', text: `${winner.score.toLocaleString('en-US')} pts` }),
          ]),
        ]);
      });
      els.olympicPodium.replaceChildren(...slots);
    }

    if (els.yourFinish) {
      const yp = podium.yourPlacement;
      if (yp) {
        els.yourFinish.hidden = false;
        const tierLabel = yp.rankTier?.title ? ` · ${yp.rankTier.badge || '🏆'} ${yp.rankTier.title}` : '';
        els.yourFinish.textContent = `You finished #${yp.rank} of ${podium.totalPlayers} with ${yp.score.toLocaleString('en-US')} pts (${yp.accuracy}% accuracy)${tierLabel}`;
      } else {
        els.yourFinish.hidden = true;
      }
    }

    if (els.rematchBtn) els.rematchBtn.hidden = !isHost;
    if (els.backHubLabel) els.backHubLabel.textContent = isHost ? 'End Party & Return' : 'Back to Party Hub';
    syncHideCodeUI();

    const awards = Array.isArray(podium.awards) ? podium.awards : [];
    if (els.awardsSection) els.awardsSection.hidden = awards.length === 0;
    if (els.podiumAwards) {
      const cards = awards.map((award) => {
        const cat = award.category === 'shame' || award.category === 'funny' ? award.category : 'glory';
        return el('article', { className: `bqp-award-card bqp-award-card--${cat}` }, [
          el('div', { className: 'bqp-award-head' }, [
            el('span', { className: 'bqp-award-emoji', 'aria-hidden': 'true', text: award.emoji || '🏆' }),
            el('div', { className: 'bqp-award-titles' }, [
              el('h4', { className: 'bqp-award-title', text: award.title }),
              el('span', { className: 'bqp-award-sub', text: award.subtitle }),
            ]),
          ]),
          el('strong', { className: 'bqp-award-winner', text: award.playerName }),
          el('span', { className: 'bqp-award-stat', text: award.stat }),
          el('p', { className: 'bqp-award-quip', text: `"${award.quip}"` }),
        ]);
      });
      els.podiumAwards.replaceChildren(...cards);
    }

    if (els.podiumLbBody) {
      const youId = room.you?.id;
      const shameId = podium.shameLastPlace?.id || null;
      const rows = (podium.fullLeaderboard || []).map((row) => {
        const isYou = row.id === youId;
        const isShame = shameId && row.id === shameId;
        const trClasses = [];
        if (row.rank === 1) trClasses.push('bqp-lb-row--gold');
        else if (row.rank === 2) trClasses.push('bqp-lb-row--silver');
        else if (row.rank === 3) trClasses.push('bqp-lb-row--bronze');
        if (isYou) trClasses.push('bq-lb-row--player');
        if (isShame) trClasses.push('bqp-lb-row--shame');

        const rankText = row.rank === 1 ? '🥇 1' : row.rank === 2 ? '🥈 2' : row.rank === 3 ? '🥉 3' : (isShame ? `💩 ${row.rank}` : String(row.rank));
        const acc = Math.round(((row.correctCount || 0) / Math.max(1, podium.totalRounds)) * 100);
        const nameLabel = `${row.name}${isYou ? ' (You)' : ''}${isShame ? ' 💩' : ''}`;

        return el('tr', { className: trClasses.join(' ') }, [
          el('td', { className: 'bq-lb-rank', text: rankText }),
          el('td', { text: nameLabel }),
          el('td', { text: `${acc}% (${row.correctCount}/${podium.totalRounds})` }),
          el('td', { text: row.avgSpeedSec > 0 ? `${row.avgSpeedSec.toFixed(1)}s` : '—' }),
          el('td', { text: `🔥 ${row.bestStreak || 0}x` }),
          el('td', { className: 'bq-lb-score', text: row.score.toLocaleString('en-US') }),
        ]);
      });
      els.podiumLbBody.replaceChildren(...rows);
    }

    if (els.shameCallout) {
      const shame = podium.shameLastPlace;
      els.shameCallout.hidden = !shame;
      if (shame) {
        if (els.shameHeadline) {
          els.shameHeadline.textContent = `${shame.name} claimed #${shame.rank} (${shame.score.toLocaleString('en-US')} pts · ${shame.accuracy}% accuracy)`;
        }
        if (els.shameFlavor) {
          els.shameFlavor.textContent = `Missed ${shame.wrongCount} of ${podium.totalRounds} silhouettes. Even the Spirit Healer gave up — repair bill incoming!`;
        }
      }
    }
  }

  async function confirmAndLeaveOrClose() {
    const session = state.session;
    const isHost = Boolean(state.room?.you?.isHost);
    if (isHost) {
      const ok = window.confirm('End this party room for all raiders? Everyone currently in the room will be disconnected.');
      if (!ok) return;
    }
    const action = isHost ? 'close' : 'leave';
    const result = await sendPartyAction({ action }).catch(() => null);
    if (state.session !== session) return;
    if (!result?.ok && result?.status !== 404 && result?.status !== 403) {
      const status = state.view === 'lobby' ? els.lobbyActionStatus : state.view === 'play' ? els.arenaStatus : els.podiumStatus;
      showStatus(status, isHost
        ? 'Could not confirm that the party ended. Check your connection and try again.'
        : 'Could not confirm that you left the party. Check your connection and try again.', true);
      return;
    }
    handleRemovedFromRoom('');
  }

  // ── Event Binding ───────────────────────────────────────────────────────

  function bindEvents() {
    // Audio toggle
    qsa('[data-sfx-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.setEnabled(!sfx.isEnabled());
        syncSfxButtons();
        announce(sfx.isEnabled() ? 'Party audio enabled.' : 'Party audio muted.');
      });
    });

    // Alert dismiss
    els.hubAlertClose?.addEventListener('click', clearHubAlert);

    // Hub tabs: click + arrow keys (selection follows focus)
    for (const tab of els.hubTabs) {
      tab.addEventListener('click', () => selectHubTab(tab.dataset.hubTab));
      tab.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        const idx = els.hubTabs.indexOf(tab);
        let nextIdx = idx;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % els.hubTabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + els.hubTabs.length) % els.hubTabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = els.hubTabs.length - 1;
        selectHubTab(els.hubTabs[nextIdx].dataset.hubTab, { focus: true });
      });
    }

    // Reroll Warcraft callsign dice buttons
    qsa('[data-reroll-name]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = generateWarcraftCallsign();
        const target = btn.dataset.rerollName === 'host' ? els.hostNameInput : els.joinNameInput;
        if (target) {
          target.value = tag;
          target.removeAttribute('aria-invalid');
          target.focus();
        }
        saveCallsign(tag);
      });
    });

    // Room code input auto-uppercase & preview lookup
    let previewDebounce = 0;
    els.joinCodeInput?.addEventListener('input', () => {
      const cleaned = normalizeCode(els.joinCodeInput.value);
      if (els.joinCodeInput.value !== cleaned) {
        els.joinCodeInput.value = cleaned;
      }
      els.joinCodeInput.removeAttribute('aria-invalid');
      clearTimeout(previewDebounce);
      state.previewSeq += 1;
      clearInvitePreview();
      if (cleaned.length >= 4) {
        previewDebounce = window.setTimeout(() => fetchInvitePreview(cleaned), 260);
      }
    });

    els.joinNameInput?.addEventListener('input', () => {
      els.joinNameInput.removeAttribute('aria-invalid');
    });

    els.hostNameInput?.addEventListener('input', () => {
      els.hostNameInput.removeAttribute('aria-invalid');
    });

    // IME-safe Enter handling on Join & Search inputs
    for (const input of [els.joinCodeInput, els.joinNameInput]) {
      input?.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          if (event.isComposing || event.keyCode === 229) return;
          els.joinForm?.requestSubmit();
        }
      });
    }

    els.browserQ?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        if (event.isComposing || event.keyCode === 229) return;
        refreshPublicRooms();
      }
    });

    // Forms submit
    els.joinForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      submitJoinRoom(els.joinCodeInput?.value || '', els.joinNameInput?.value || '');
    });

    els.hostForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      submitHostRoom();
    });

    els.browserForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      refreshPublicRooms();
    });
    els.browserVariant?.addEventListener('change', () => refreshPublicRooms());
    els.browserDifficulty?.addEventListener('change', () => refreshPublicRooms());
    els.browserRefreshBtn?.addEventListener('click', () => refreshPublicRooms());

    // Lobby Copy Invite (never leak code in status if Hide Code is active!)
    els.copyInviteBtn?.addEventListener('click', async () => {
      if (!state.room?.code) return;
      const session = state.session;
      const url = inviteUrlForCode(state.room.code);
      const ok = await copyText(url);
      if (session !== state.session) return;
      if (ok) {
        showStatus(els.lobbyCopyStatus, 'Invite link copied!', false);
      } else {
        showStatus(
          els.lobbyCopyStatus,
          state.hideCode ? 'Copy blocked — reveal code to copy manually.' : url,
          true,
        );
      }
    });

    // Streamer Hide/Show Code toggle across Lobby, Arena, and Podium
    for (const btn of els.hideCodeBtns) {
      btn.addEventListener('click', () => {
        state.hideCode = !state.hideCode;
        saveHideCodePref(state.hideCode);
        showStatus(els.lobbyCopyStatus, '');
        syncHideCodeUI();
        announce(state.hideCode ? 'Room code hidden for stream safety.' : 'Room code visible.');
      });
    }

    els.toggleLockBtn?.addEventListener('click', async () => {
      if (!state.room || state.inFlight.lock) return;
      state.inFlight.lock = true;
      els.toggleLockBtn.disabled = true;
      try {
        const res = await sendPartyAction({ action: 'lock', locked: !state.room.locked });
        if (!res.ok) showStatus(els.lobbyActionStatus, res.data?.error || 'Could not update lock.', true);
      } catch {
        showStatus(els.lobbyActionStatus, 'Network error updating lobby lock.', true);
      } finally {
        state.inFlight.lock = false;
        els.toggleLockBtn.disabled = false;
      }
    });

    els.toggleLobbySettingsBtn?.addEventListener('click', () => {
      if (!els.lobbySettingsForm) return;
      const nextHidden = !els.lobbySettingsForm.hidden;
      els.lobbySettingsForm.hidden = nextHidden;
      els.toggleLobbySettingsBtn.setAttribute('aria-expanded', String(!nextHidden));
    });

    els.lobbySettingsForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (state.inFlight.settings) return;
      state.inFlight.settings = true;
      if (els.lobbySettingsSubmitBtn) els.lobbySettingsSubmitBtn.disabled = true;
      try {
        const fd = new FormData(els.lobbySettingsForm);
        const res = await sendPartyAction({
          action: 'updateSettings',
          variant: String(fd.get('variant') || 'raid-boss'),
          difficulty: String(fd.get('difficulty') || 'medium'),
          totalRounds: Number(fd.get('totalRounds') || 10),
          autoAdvanceSec: Number(fd.get('autoAdvanceSec') ?? 8),
        });
        if (res.ok) {
          els.lobbySettingsForm.hidden = true;
          els.toggleLobbySettingsBtn?.setAttribute('aria-expanded', 'false');
          showStatus(els.lobbyActionStatus, 'Settings updated for everyone!');
        } else {
          showStatus(els.lobbyActionStatus, res.data?.error || 'Could not update settings.', true);
        }
      } catch {
        showStatus(els.lobbyActionStatus, 'Network error updating settings.', true);
      } finally {
        state.inFlight.settings = false;
        if (els.lobbySettingsSubmitBtn) els.lobbySettingsSubmitBtn.disabled = false;
      }
    });

    els.startMatchBtn?.addEventListener('click', async () => {
      const session = state.session;
      if (!session || state.inFlight.start) return;
      state.inFlight.start = true;
      els.startMatchBtn.disabled = true;
      showStatus(els.lobbyActionStatus, 'Launching Round 1 for all raiders...');
      try {
        const res = await sendPartyAction({ action: 'start' });
        if (state.session !== session) return;
        if (!res.ok) {
          showStatus(els.lobbyActionStatus, res.data?.error || 'Could not start match.', true);
        } else {
          showStatus(els.lobbyActionStatus, '');
        }
      } catch {
        if (state.session === session) {
          showStatus(els.lobbyActionStatus, 'Network error starting match. Please try again.', true);
        }
      } finally {
        if (state.session === session) {
          state.inFlight.start = false;
          els.startMatchBtn.disabled = (state.room?.playerCount || 0) < 1;
        }
      }
    });

    // Leave / End Party buttons across Lobby & Arena
    qsa('[data-leave-room]').forEach((btn) => {
      btn.addEventListener('click', () => confirmAndLeaveOrClose());
    });

    // Gameplay stage tools & host Next/Force Reveal
    els.toggleComicBtn?.addEventListener('click', () => {
      state.comicStyleOn = !state.comicStyleOn;
      els.toggleComicBtn.setAttribute('aria-pressed', String(state.comicStyleOn));
      stage3D?.applyStyleMode(state.comicStyleOn ? 'comic' : 'classic');
    });

    els.replayRoarBtn?.addEventListener('click', () => {
      try { stage3D?.playEntranceThenIdle(); } catch { stage3D?.playClip('Roar'); }
    });

    els.hostNextBtn?.addEventListener('click', async () => {
      const room = state.room;
      if (state.inFlight.next || !room?.round) return;
      state.inFlight.next = true;
      els.hostNextBtn.disabled = true;
      try {
        const res = await sendPartyAction({
          action: 'next',
          expectedStatus: room.status,
          matchNumber: room.matchNumber,
          roundIndex: room.round.index,
        });
        if (!res.ok) {
          showStatus(els.arenaStatus, res.data?.error || 'Could not advance round.', true);
        }
      } catch {
        showStatus(els.arenaStatus, 'Network error advancing round.', true);
      } finally {
        state.inFlight.next = false;
        els.hostNextBtn.disabled = false;
      }
    });

    // Keyboard shortcuts 1-4 & A-D during active question
    document.addEventListener('keydown', (e) => {
      if (state.view !== 'play' || state.room?.status !== 'question') return;
      if (e.defaultPrevented || e.repeat || e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.target?.isContentEditable) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (state.room.you?.role !== 'player') return;

      const key = e.key.toUpperCase();
      const idxMap = { 1: 0, 2: 1, 3: 2, 4: 3, A: 0, B: 1, C: 2, D: 3 };
      if (!Object.hasOwn(idxMap, key)) return;

      const choice = state.room.round?.choices?.[idxMap[key]];
      if (choice) {
        e.preventDefault();
        handleSubmitAnswer(String(choice.id ?? choice.bossId ?? ''));
      }
    });

    // Podium actions
    els.rematchBtn?.addEventListener('click', async () => {
      const room = state.room;
      if (state.inFlight.rematch || room?.status !== 'podium') return;
      state.inFlight.rematch = true;
      els.rematchBtn.disabled = true;
      showStatus(els.podiumStatus, 'Resetting lobby with the same room code...');
      try {
        const res = await sendPartyAction({ action: 'rematch', expectedStatus: room.status, matchNumber: room.matchNumber });
        if (!res.ok) showStatus(els.podiumStatus, res.data?.error || 'Could not start rematch.', true);
        else showStatus(els.podiumStatus, '');
      } catch {
        showStatus(els.podiumStatus, 'Network error starting rematch.', true);
      } finally {
        state.inFlight.rematch = false;
        els.rematchBtn.disabled = false;
      }
    });

    els.copyRecapBtn?.addEventListener('click', async () => {
      if (!state.room?.podium) return;
      const shareUrl = state.hideCode ? new URL(partyHref, window.location.origin).href : inviteUrlForCode(state.room.code);
      const recap = buildPartyRecapText(state.room, shareUrl);
      const ok = await copyText(recap);
      showStatus(els.podiumStatus, ok ? 'Party recap copied to clipboard!' : 'Could not copy automatically.', !ok);
    });

    els.backHubBtn?.addEventListener('click', () => confirmAndLeaveOrClose());

    // Visibility recovery (guarded against duplicate CONNECTING sockets) & resize reframing
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.session) {
        syncRoomStateHttp();
        if (state.wsEnabled !== false && !state.wsConnected && state.ws?.readyState !== globalThis.WebSocket?.CONNECTING) {
          if (state.wsReconnectTimer) {
            clearTimeout(state.wsReconnectTimer);
            state.wsReconnectTimer = 0;
          }
          connectWebSocket();
        }
      }
    });

    window.addEventListener('resize', () => {
      if (state.view === 'play' && stage3D) {
        applyPartyCameraFraming(state.room?.status === 'reveal' ? 'reveal' : 'mystery');
      }
    });
  }

  // ── Bootstrap ───────────────────────────────────────────────────────────

  async function boot() {
    syncSfxButtons();
    bindEvents();

    // Seed display name inputs from shared WoWCosmos Raider Tag
    const initialTag = getOrCreateCallsign()?.callsign || generateWarcraftCallsign();
    if (els.joinNameInput && !els.joinNameInput.value) els.joinNameInput.value = initialTag;
    if (els.hostNameInput && !els.hostNameInput.value) els.hostNameInput.value = initialTag;

    const params = new URLSearchParams(window.location.search);
    const urlCode = normalizeCode(params.get('code') || params.get('party') || '');
    const saved = loadPartySession(urlCode);

    // Attempt clean reconnect if we have an active session (matching URL code if provided)
    if (saved && (!urlCode || urlCode === saved.code)) {
      state.session = saved;
      try {
        const { status, ok, data, timing } = await fetchPartyResponse(
          `/rooms/${encodeURIComponent(saved.code)}/state?playerId=${encodeURIComponent(saved.playerId)}&token=${encodeURIComponent(saved.token)}`,
        );

        if (state.session !== saved) return;
        if (ok && data?.room && data.room.status !== 'closed') {
          applyRoomSnapshot(data.room, 'reconnected', timing);
          startSessionTransport();
          return;
        }
        if (status === 403 || status === 404 || data?.room?.status === 'closed') {
          state.session = null;
          savePartySession(null, saved);
        } else {
          // Transient server error: keep session and let transport recover
          startSessionTransport();
          return;
        }
      } catch {
        if (state.session !== saved) return;
        // Transient network hiccup on reload: keep session & try polling/WS recovery
        setConnIndicator(true, 'Reconnecting...', true);
        startSessionTransport();
        return;
      }
    }

    // Hub landing + deep-link invite preview
    switchView('hub');
    selectHubTab('join');

    if (urlCode) {
      if (els.joinCodeInput) els.joinCodeInput.value = urlCode;
      await fetchInvitePreview(urlCode, { autoFocus: true });
    }
  }

  boot();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBossQuizParty, { once: true });
  } else {
    initBossQuizParty();
  }
}
