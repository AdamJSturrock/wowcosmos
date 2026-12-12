// Who's That Raid Boss?! + World Boss, Hero & Battle Pet Variants!
// Live 3D Silhouette + Borderlands Comic Reveal Game Engine.
// Powered by WoWCosmos 3D Boss Viewer (Three.js GLB), R2 Catalog Shards (2,982+ Battle Pets,
// 80+ World Bosses, 103 Heroes, 439 Raid Bosses), Borderlands Splash Art Engine,
// synthesized Web Audio game-show SFX, Daily UTC seeds, Ranked Leaderboards, and Lore Dossiers.

import {
  ALL_HEROES,
  ALL_RAID_BOSSES,
  BOSS_LORE_RIVALS,
  BOSS_QUIZ_DIFFICULTIES,
  BOSS_QUIZ_DIFFICULTY_LIST,
  BOSS_QUIZ_MODES,
  QUIZ_VARIANTS,
  SHOWCASE_WORLD_BOSSES,
  booksForRaidBoss,
  buildBattlePetPool,
  buildBossRoundGrid,
  buildQuestionChoices,
  buildWorldBossPool,
  computeRankTier,
  dailyNumberForDate,
  dailySeedForDate,
  decodeBossChallengeParams,
  encodeBossChallengeUrl,
  formatBossShareCard,
  formatBossSocialShare,
  getPoolForDifficulty,
  maxPossibleScore,
  msUntilNextUtcMidnight,
  quizTimeRemaining,
  scoreBossAnswer,
  selectRoundBosses,
  silhouetteYawTwist,
  simulateRivalsRound,
  utcDateKey,
} from './boss-quiz-logic.js';
import {
  canvasToPngBlob,
  renderBossScorecardCanvas,
} from './boss-quiz-scorecard.js';
import {
  copyImageBlobToClipboard,
  createStatusReporter,
  downloadBlobAsFile,
  shareImageFileNatively,
  supportsClipboardImageCopy,
  supportsNativeFileShare,
} from './game-social-share.js';
import {
  createBoss3DStage,
  loadCatalogShard,
  resolveBoss3DModel,
  resolveShowcase3DModel,
} from './boss-viewer-3d.js';
import {
  ensureSplashFonts,
  renderSplashBackdropToCanvas,
  resolveSplashPresentation,
} from './splash-themes.js';
import {
  fetchGlobalLeaderboard,
  generateWarcraftCallsign,
  getOrCreateCallsign,
  isGenericCallsign,
  saveCallsign,
  shareScoreText,
  submitGlobalScore,
} from './leaderboard-client.js';
import { unlockGameAchievement } from './achievement-toast.js';
import { createQuizVoiceAnnouncer } from './boss-quiz-audio.js';

const STORAGE_KEY = 'wowcosmos-boss-quiz-v1';
const DOSSIER_URL = '/models-dossier.json';

// ── Synthesized Game-Show Web Audio SFX ─────────────────────────────────────

function createQuizSfx() {
  let ctx = null;
  let enabled = true;

  const ensureCtx = () => {
    if (!enabled || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
    return ctx;
  };

  const tone = (freq, startOffset, duration, { type = 'triangle', gain = 0.14, freqEnd = null } = {}) => {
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
    getAudioContext: ensureCtx,
    setEnabled(val) {
      enabled = Boolean(val);
    },
    playQuestionSting() {
      tone(330, 0.0, 0.12, { type: 'sawtooth', gain: 0.055 });
      tone(392, 0.09, 0.12, { type: 'sawtooth', gain: 0.055 });
      tone(494, 0.18, 0.18, { type: 'sawtooth', gain: 0.065 });
      tone(587.33, 0.28, 0.26, { type: 'triangle', gain: 0.08 });
    },
    playTick(urgent = false) {
      tone(urgent ? 880 : 620, 0, 0.055, { type: 'square', gain: urgent ? 0.065 : 0.03 });
    },
    playCorrect(streak = 1) {
      const pitchBoost = 1 + Math.min(streak - 1, 6) * 0.04;
      tone(523.25 * pitchBoost, 0.0, 0.14, { type: 'triangle', gain: 0.14 });
      tone(659.25 * pitchBoost, 0.09, 0.16, { type: 'triangle', gain: 0.14 });
      tone(783.99 * pitchBoost, 0.18, 0.24, { type: 'sawtooth', gain: 0.1 });
      tone(1046.5 * pitchBoost, 0.28, 0.42, { type: 'triangle', gain: 0.16 });
    },
    playWrong() {
      tone(240, 0.0, 0.22, { type: 'sawtooth', gain: 0.11, freqEnd: 170 });
      tone(165, 0.18, 0.35, { type: 'sawtooth', gain: 0.12, freqEnd: 105 });
    },
    playLifeline() {
      tone(440, 0, 0.09, { type: 'sine', gain: 0.11 });
      tone(660, 0.08, 0.14, { type: 'sine', gain: 0.12 });
    },
    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const times = [0, 0.11, 0.22, 0.34, 0.5, 0.62];
      notes.forEach((n, idx) => {
        tone(n, times[idx], idx === notes.length - 1 ? 0.55 : 0.16, {
          type: idx % 2 === 0 ? 'triangle' : 'sawtooth',
          gain: idx === notes.length - 1 ? 0.16 : 0.1,
        });
      });
    },
  };
}

// ── Persistent Ranked Storage & Leaderboard Helpers ─────────────────────────

function defaultStore() {
  return {
    callsign: '',
    sfx: true,
    dailyStreak: 0,
    lastDailyDate: '',
    dailyCompleted: {},
    bestByDifficulty: {},
    bestEndless: {},
    leaderboard: [],
  };
}

function loadStore() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultStore();
    const parsed = JSON.parse(raw);
    return {
      ...defaultStore(),
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
      dailyCompleted: parsed?.dailyCompleted && typeof parsed.dailyCompleted === 'object' ? parsed.dailyCompleted : {},
      bestByDifficulty: parsed?.bestByDifficulty && typeof parsed.bestByDifficulty === 'object' ? parsed.bestByDifficulty : {},
      bestEndless: parsed?.bestEndless && typeof parsed.bestEndless === 'object' ? parsed.bestEndless : {},
      leaderboard: Array.isArray(parsed?.leaderboard) ? parsed.leaderboard : [],
    };
  } catch {
    return defaultStore();
  }
}

function saveStore(store) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* ignore */
  }
}

function buildBaselineRivalEntries() {
  return [
    { id: 'rival-khadgar-insane', callsign: 'Archmage Khadgar', isRival: true, monogram: 'KH', accent: '#c084fc', variant: 'raid-boss', mode: 'ranked', difficulty: 'insane', score: 15840, maxScore: 22000, accuracy: 80, bestStreak: 5, rankTitle: 'Hall of Fame Mythic', dateKey: 'Lore Rival' },
    { id: 'rival-chromie-hero', callsign: 'Chromie', isRival: true, monogram: 'CH', accent: '#38d9ff', variant: 'hero', mode: 'ranked', difficulty: 'hard', score: 13450, maxScore: 16500, accuracy: 90, bestStreak: 7, rankTitle: 'Cutting Edge Legend', dateKey: 'Lore Rival' },
    { id: 'rival-cho-pet', callsign: 'Lorewalker Cho', isRival: true, monogram: 'LC', accent: '#4ade80', variant: 'battle-pet', mode: 'ranked', difficulty: 'medium', score: 10920, maxScore: 13750, accuracy: 90, bestStreak: 6, rankTitle: 'Cutting Edge Legend', dateKey: 'Lore Rival' },
    { id: 'rival-brann-wb', callsign: 'Brann Bronzebeard', isRival: true, monogram: 'BB', accent: '#f5a623', variant: 'world-boss', mode: 'daily', difficulty: 'medium', score: 5180, maxScore: 6875, accuracy: 80, bestStreak: 4, rankTitle: 'Ahead of the Curve', dateKey: 'Daily Rival' },
    { id: 'rival-millhouse-easy', callsign: 'Millhouse Manastorm', isRival: true, monogram: 'MM', accent: '#fb7185', variant: 'raid-boss', mode: 'ranked', difficulty: 'easy', score: 6250, maxScore: 11000, accuracy: 60, bestStreak: 3, rankTitle: 'Heroic Champion', dateKey: 'Lore Rival' },
  ];
}

function formatCountdown(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function escHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// ── Main App Bootstrap ──────────────────────────────────────────────────────

export async function waitForQuizAsset(asset, timeoutMs = 8000) {
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new DOMException('Quiz asset timed out.', 'TimeoutError')), timeoutMs);
  });
  try {
    return await Promise.race([asset, deadline]);
  } finally {
    clearTimeout(timer);
  }
}

async function loadQuizPreview(img, url) {
  if (!img || !url) return false;
  img.src = url;
  try {
    if (typeof img.decode === 'function') await waitForQuizAsset(img.decode(), 3000);
    return img.complete && img.naturalWidth > 0;
  } catch {
    return false;
  }
}

export function isPracticeDailyChallenge(challenge, date = new Date()) {
  return challenge?.mode === 'daily'
    && ((challenge.dailyNum != null && challenge.dailyNum !== dailyNumberForDate(date))
      || challenge.seed !== dailySeedForDate(date, challenge.difficulty, challenge.variant));
}

function initBossQuiz() {
  const shell = document.querySelector('[data-bq-shell]');
  if (!shell) return;

  const qs = (sel) => shell.querySelector(sel);
  const qsa = (sel) => [...shell.querySelectorAll(sel)];

  const locale = shell.dataset.locale || 'en';
  const atlasHref = shell.dataset.atlasHref || '/atlas/';
  const modelsHref = shell.dataset.modelsHref || '/models/';
  const libraryHref = shell.dataset.libraryHref || '/library/';
  const toursHref = shell.dataset.toursHref || '/tours/';
  const quizPath = shell.dataset.quizPath || '/boss-quiz/';
  const productionOrigin = shell.dataset.productionOrigin || 'https://wowcosmos.com';

  const els = {
    announcer: qs('[data-bq-announcer]'),
    lobbyScreen: qs('[data-bq-screen="lobby"]'),
    playScreen: qs('[data-bq-screen="play"]'),
    summaryScreen: qs('[data-bq-screen="summary"]'),

    heroLogo: qs('[data-hero-logo]'),
    heroSrTitle: qs('[data-hero-sr-title]'),
    variantStatus: qs('[data-variant-status]'),
    callsignInputs: qsa('[data-callsign-input]'),
    rerollCallsignBtns: qsa('[data-reroll-callsign]'),
    claimTagForm: qs('[data-claim-tag-form]'),
    summaryCallsignInput: qs('[data-summary-callsign-input]'),
    claimTagSubmitBtn: qs('[data-claim-tag-submit]'),
    claimTagStatus: qs('[data-claim-tag-status]'),
    challengeBanner: qs('[data-challenge-banner]'),
    challengeHeadline: qs('[data-challenge-headline]'),
    challengeMeta: qs('[data-challenge-meta]'),
    challengeAccept: qs('[data-challenge-accept]'),
    challengeDismiss: qs('[data-challenge-dismiss]'),

    dailyNum: qs('[data-daily-num]'),
    dailyCountdown: qs('[data-daily-countdown]'),
    dailyStreak: qs('[data-daily-streak]'),
    dailyDone: qs('[data-daily-done]'),
    endlessBest: qs('[data-endless-best]'),
    startBtns: qsa('[data-start-game]'),
    startLabels: qsa('[data-start-label]'),
    lobbyLbBody: qs('[data-lobby-lb-body]'),

    quitBtn: qs('[data-quit-game]'),
    hudVariant: qs('[data-hud-variant]'),
    hudMode: qs('[data-hud-mode]'),
    hudDiff: qs('[data-hud-diff]'),
    hudRound: qs('[data-hud-round]'),
    hudLives: qs('[data-hud-lives]'),
    hudStreak: qs('[data-hud-streak]'),
    hudScore: qs('[data-hud-score]'),

    stage: qs('[data-bq-stage]'),
    splashCanvas: qs('[data-splash-canvas]'),
    impactFlash: qs('[data-impact-flash]'),
    shockwave: qs('[data-shockwave]'),
    modelHost: qs('[data-model-host]'),
    fallbackImg: qs('[data-fallback-img]'),
    modelLoader: qs('[data-model-loader]'),
    loaderText: qs('[data-loader-text]'),
    loaderRing: qs('[data-loader-ring]'),
    retryQuizLoad: qs('[data-retry-quiz-load]'),
    stageTools: qs('[data-stage-tools]'),
    toggleComicBtn: qs('[data-toggle-comic]'),
    replayRoarBtn: qs('[data-replay-roar]'),
    replayVoiceBtn: qs('[data-replay-voice]'),

    mysteryLockup: qs('[data-mystery-lockup]'),
    stageLogo: qs('[data-stage-logo]'),
    eraHint: qs('[data-era-hint]'),
    twistBadge: qs('[data-twist-badge]'),
    stageTimerDock: qs('[data-stage-timer-dock]'),
    timerWrap: qs('[data-timer-wrap]'),
    timerSec: qs('[data-timer-sec]'),
    timerBarWrap: qs('[data-timer-bar-wrap]'),
    timerFill: qs('[data-timer-fill]'),
    lifelineBtn: qs('[data-lifeline-5050]'),

    revealLockup: qs('[data-reveal-lockup]'),
    resultStamp: qs('[data-result-stamp]'),
    revealName: qs('[data-reveal-name]'),
    revealRaid: qs('[data-reveal-raid]'),
    revealExp: qs('[data-reveal-exp]'),
    revealTagline: qs('[data-reveal-tagline]'),
    revealStats: qs('[data-reveal-stats]'),

    choices: qs('[data-choices]'),
    revealDock: qs('[data-reveal-dock]'),
    dossierMeta: qs('[data-dossier-meta]'),
    dossierLore: qs('[data-dossier-lore]'),
    revealLinks: qs('[data-reveal-links]'),
    rivalsStrip: qs('[data-rivals-strip]'),
    rivalsPills: qs('[data-rivals-pills]'),
    revealBooks: qs('[data-reveal-books]'),
    nextBtn: qs('[data-next-round]'),
    nextLabel: qs('[data-next-label]'),

    summaryLogo: qs('[data-summary-logo]'),
    summaryMeta: qs('[data-summary-meta]'),
    summaryMedal: qs('[data-summary-medal]'),
    summaryRank: qs('[data-summary-rank]'),
    summaryScore: qs('[data-summary-score]'),
    summaryMax: qs('[data-summary-max]'),
    summaryAccuracy: qs('[data-summary-accuracy]'),
    summaryStreak: qs('[data-summary-streak]'),
    summarySpeed: qs('[data-summary-speed]'),
    summaryVerdict: qs('[data-summary-verdict]'),
    summaryPb: qs('[data-summary-pb]'),
    playAgainBtn: qs('[data-play-again]'),
    copyShareBtn: qs('[data-copy-share]'),
    copyChallengeBtn: qs('[data-copy-challenge]'),
    backLobbyBtn: qs('[data-back-lobby]'),
    copyStatus: qs('[data-copy-status]'),
    sharePanel: qs('[data-share-panel]'),
    shareStatus: qs('[data-share-status]'),
    scorecardCanvas: qs('[data-scorecard-canvas]'),
    downloadCardBtn: qs('[data-download-card]'),
    copyCardImgBtn: qs('[data-copy-card-image]'),
    shareCardImgBtn: qs('[data-share-card-image]'),
    sharePlatformLinks: qsa('[data-share-platform]'),
    shareDiscordBtn: qs('[data-share-discord]'),
    shareNativeBtn: qs('[data-share-native]'),
    summaryMatchLb: qs('[data-summary-match-lb]'),
    summaryHofLb: qs('[data-summary-hof-lb]'),
    summaryRounds: qs('[data-summary-rounds]'),
  };

  const sfx = createQuizSfx();
  const voice = createQuizVoiceAnnouncer({
    getAudioContext: sfx.getAudioContext,
    isEnabled: sfx.isEnabled,
  });
  const store = loadStore();
  if (!store.callsign || isGenericCallsign(store.callsign)) {
    const initial = getOrCreateCallsign();
    store.callsign = initial.callsign;
    saveStore(store);
  }
  sfx.setEnabled(store.sfx !== false);

  let dossierCache = null;
  let libraryIndexCache = null;
  let stage3D = null;
  let stage3DLoading = null;
  let stage3DFailed = false;
  let retryQuizLoad = null;
  let startPreparedQuestion = null;
  const globalLbByFilter = new Map();
  const globalLbRequests = new Map();

  // Dynamic variant pools (Raid Bosses & Heroes are instant; World Bosses & Battle Pets hydrate from R2 shards)
  const variantPools = {
    'raid-boss': ALL_RAID_BOSSES,
    hero: ALL_HEROES,
    'world-boss': SHOWCASE_WORLD_BOSSES,
    'battle-pet': [],
  };
  const variantShardPromises = new Map();
  const failedVariants = new Set();

  const urlParams = new URLSearchParams(window.location.search);
  const incomingChallenge = decodeBossChallengeParams(window.location.search);
  const requestedVariant = urlParams.get('variant');
  const initialVariant = incomingChallenge?.variant
    || (QUIZ_VARIANTS[requestedVariant] ? requestedVariant : 'raid-boss');

  const state = {
    view: 'lobby',
    variant: initialVariant,
    mode: 'daily',
    difficulty: 'medium',
    lbFilter: 'all',
    incomingChallenge,

    seed: 1,
    dailyNum: dailyNumberForDate(),
    practiceDaily: false,
    dateKey: utcDateKey(),
    items: [],
    usedIds: new Set(),
    roundIndex: 0,
    phase: 'mystery',
    currentItem: null,
    currentChoices: [],
    currentPres: null,
    currentResolved: null,
    hasRoundModel: false,
    score: 0,
    streak: 0,
    bestStreak: 0,
    lives: 3,
    lifelineUsedMatch: false,
    lifelineUsedRound: false,
    comicStyleOn: true,
    rivalStreaks: {},
    rounds: [],
    timerRaf: 0,
    roundStartedAt: 0,
    timeRemainingSec: 20,
    lastUrgentSec: -1,
    loadSequence: 0,
    prefetchedUrls: new Set(),
  };

  function announce(message) {
    if (!els.announcer) return;
    els.announcer.textContent = '';
    requestAnimationFrame(() => {
      els.announcer.textContent = message;
    });
  }

  async function ensureVariantPool(variantId) {
    const vMeta = QUIZ_VARIANTS[variantId] || QUIZ_VARIANTS['raid-boss'];
    if (!vMeta.shardId) {
      return variantPools[variantId] || ALL_RAID_BOSSES;
    }
    if (!variantShardPromises.has(variantId)) {
      variantShardPromises.set(variantId, (async () => {
        try {
          const shard = await loadCatalogShard(vMeta.shardId);
          const entries = shard?.entries || {};
          if (!Object.keys(entries).length) throw new Error('Empty quiz catalog');
          if (variantId === 'world-boss') {
            variantPools['world-boss'] = buildWorldBossPool(entries);
          } else if (variantId === 'battle-pet') {
            variantPools['battle-pet'] = buildBattlePetPool(entries);
          }
          failedVariants.delete(variantId);
        } catch {
          failedVariants.add(variantId);
          variantShardPromises.delete(variantId);
        }
        return variantPools[variantId];
      })());
    }
    return variantShardPromises.get(variantId);
  }

  async function ensureDossier() {
    if (dossierCache) return dossierCache;
    try {
      const res = await fetch(DOSSIER_URL);
      if (res.ok) dossierCache = await res.json();
    } catch {
      dossierCache = {};
    }
    return dossierCache || {};
  }

  async function ensureLibraryIndex() {
    if (libraryIndexCache) return libraryIndexCache;
    try {
      const mod = await import('./library-index.js');
      libraryIndexCache = mod?.default || {};
    } catch {
      libraryIndexCache = {};
    }
    return libraryIndexCache;
  }

  function localizedPrefix(path) {
    const clean = path.startsWith('/') ? path : `/${path}`;
    if (!locale || locale === 'en') return clean;
    if (clean.startsWith(`/${locale}/`)) return clean;
    return `/${locale}${clean}`;
  }

  function linksForItem(item, dossier) {
    const modelUrl = item.modelPath?.includes('?')
      ? localizedPrefix(item.modelPath)
      : localizedPrefix(item.modelPath || `${modelsHref}${item.slug}/`);
    const atlasUrl = `${atlasHref}${dossier?.atlas || item.atlasHash || '#retail/world'}`;
    const tourUrl = dossier?.tourId ? `${toursHref}${dossier.tourId}/` : '';
    const wikiUrl = dossier?.wiki
      ? `https://warcraft.wiki.gg/wiki/${encodeURIComponent(dossier.wiki)}`
      : `https://warcraft.wiki.gg/wiki/${encodeURIComponent(item.name.replaceAll(' ', '_'))}`;
    const books = booksForRaidBoss(item, libraryIndexCache, 3).map((b) => ({
      ...b,
      url: `${libraryHref}${b.id}/`,
      coverUrl: `/covers/${b.id}-256.webp`,
    }));
    return { modelUrl, atlasUrl, tourUrl, tourTitle: dossier?.tourTitle || '', wikiUrl, books };
  }

  async function resolveItem3D(item) {
    if (!item) return null;
    if (item.resolveKind === 'boss') {
      return resolveBoss3DModel(item.id);
    }
    return resolveShowcase3DModel(item.slug);
  }

  function syncSfxButtons() {
    const on = sfx.isEnabled();
    qsa('[data-sfx-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(on));
      btn.classList.toggle('is-muted', !on);
      const icon = btn.querySelector('[data-sfx-icon]');
      const label = btn.querySelector('[data-sfx-label]');
      if (icon) icon.textContent = on ? '🔊' : '🔇';
      if (label) label.textContent = on ? 'Audio On' : 'Audio Muted';
    });
  }

  function toggleAudioMuted() {
    const next = !sfx.isEnabled();
    sfx.setEnabled(next);
    if (!next) voice.stop();
    store.sfx = next;
    saveStore(store);
    syncSfxButtons();
    announce(next ? 'Quiz audio enabled.' : 'Quiz audio muted.');
  }

  function switchView(nextView) {
    state.view = nextView;
    shell.dataset.view = nextView;
    document.body.dataset.bqView = nextView;
    if (els.lobbyScreen) els.lobbyScreen.hidden = nextView !== 'lobby';
    if (els.playScreen) els.playScreen.hidden = nextView !== 'play';
    if (els.summaryScreen) els.summaryScreen.hidden = nextView !== 'summary';
    if (nextView === 'lobby') {
      voice.stop();
    }
    if (nextView !== 'play') {
      stopTimer();
      stage3D?.setSuspended(true);
    } else {
      stage3D?.setSuspended(false);
      requestAnimationFrame(() => stage3D?.resize());
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // ── Lobby Rendering & Ranked Leaderboard ────────────────────────────────

  function syncCallsignInputs(excludeEl = null) {
    const val = store.callsign || '';
    for (const input of els.callsignInputs) {
      if (input !== excludeEl && input.value !== val) {
        input.value = val;
      }
    }
    if (els.summaryCallsignInput && els.summaryCallsignInput !== excludeEl && els.summaryCallsignInput.value !== val) {
      els.summaryCallsignInput.value = val;
    }
  }

  function syncLobbyUI() {
    const vMeta = QUIZ_VARIANTS[state.variant] || QUIZ_VARIANTS['raid-boss'];
    shell.dataset.variant = vMeta.id;

    if (els.heroLogo) {
      els.heroLogo.src = vMeta.logoSrc;
      els.heroLogo.alt = vMeta.logoAlt;
    }
    if (els.heroSrTitle) els.heroSrTitle.textContent = vMeta.title;

    syncCallsignInputs();

    qsa('[data-variant-select]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.variantSelect === state.variant));
    });
    qsa('[data-mode-select]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.modeSelect === state.mode));
    });
    qsa('[data-diff-select]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.diffSelect === state.difficulty));
    });

    const activePool = variantPools[state.variant] || [];
    const displayTotal = activePool.length > 0 ? activePool.length : vMeta.estimatedTotal;
    if (els.variantStatus) {
      els.variantStatus.textContent = activePool.length > 0
        ? `Active Pool: ${displayTotal.toLocaleString('en-US')} ${vMeta.nounPlural} ready · ${vMeta.catchphrase}`
        : failedVariants.has(state.variant)
          ? `Couldn't load ${vMeta.nounPlural}. Try again or choose another quiz.`
          : `Loading ${vMeta.estimatedTotal.toLocaleString('en-US')} ${vMeta.nounPlural} 3D catalog...`;
    }

    const todayKey = utcDateKey();
    const dailyNo = dailyNumberForDate();
    if (els.dailyNum) els.dailyNum.textContent = `#${dailyNo}`;
    if (els.dailyStreak) els.dailyStreak.textContent = `${store.dailyStreak || 0}d streak`;
    const dailyKey = state.variant === 'raid-boss'
      ? `${todayKey}:${state.difficulty}`
      : `${todayKey}:${state.variant}:${state.difficulty}`;
    const dailyRecord = store.dailyCompleted[dailyKey];
    if (els.dailyDone) {
      els.dailyDone.hidden = !dailyRecord;
      if (dailyRecord) els.dailyDone.textContent = `Done · ${dailyRecord.score.toLocaleString('en-US')} pts`;
    }

    const endlessKey = `${state.variant}:${state.difficulty}`;
    const endlessBest = store.bestEndless[endlessKey] || store.bestEndless[state.difficulty] || 0;
    if (els.endlessBest) els.endlessBest.textContent = `Best Run: ${endlessBest}`;

    for (const diff of BOSS_QUIZ_DIFFICULTY_LIST) {
      const countEl = qs(`[data-diff-count="${diff.id}"]`);
      if (countEl) {
        if (activePool.length > 0) {
          const n = getPoolForDifficulty(diff.id, activePool).length;
          countEl.textContent = `${n.toLocaleString('en-US')} ${vMeta.nounPlural}`;
        } else {
          countEl.textContent = `${vMeta.nounPlural}`;
        }
      }
      const bestEl = qs(`[data-diff-best="${diff.id}"]`);
      const rec = store.bestByDifficulty[`${state.variant}:${diff.id}`]
        || (state.variant === 'raid-boss' ? store.bestByDifficulty[diff.id] : null);
      if (bestEl) {
        bestEl.textContent = rec
          ? `Best: ${rec.score.toLocaleString('en-US')} pts (${rec.accuracy}%)`
          : 'Best: —';
      }
    }

    const diffLabel = BOSS_QUIZ_DIFFICULTIES[state.difficulty]?.label.toUpperCase() || 'MEDIUM';
    if (els.startLabels.length) {
      const vShort = vMeta.shortLabel.toUpperCase();
      const fullLabel = state.mode === 'daily'
        ? `PLAY ${vShort} DAILY #${dailyNo} · ${diffLabel}`
        : state.mode === 'endless'
          ? `START ${vShort} ENDLESS · ${diffLabel}`
          : `START ${vShort} RANKED · ${diffLabel}`;
      const quickLabel = state.mode === 'daily'
        ? `QUICK PLAY · ${vShort} DAILY`
        : state.mode === 'endless'
          ? `QUICK PLAY · ${vShort} ENDLESS`
          : `QUICK PLAY · ${vShort} RANKED`;
      els.startLabels.forEach((labelEl) => {
        labelEl.textContent = labelEl.closest('[data-hero-quick-play]') ? quickLabel : fullLabel;
      });
    }

    if (els.challengeBanner) {
      const ch = state.incomingChallenge;
      els.challengeBanner.hidden = !ch;
      if (ch) {
        const dLabel = BOSS_QUIZ_DIFFICULTIES[ch.difficulty]?.label || ch.difficulty;
        const cvMeta = QUIZ_VARIANTS[ch.variant] || QUIZ_VARIANTS['raid-boss'];
        const mLabel = ch.mode === 'daily'
          ? isPracticeDailyChallenge(ch) ? 'Daily Practice Challenge' : 'Daily Challenge'
          : ch.mode === 'endless' ? 'Endless Challenge' : 'Ranked 10-Round';
        if (els.challengeHeadline) {
          els.challengeHeadline.textContent = ch.rivalName
            ? `${ch.rivalName} challenged you to ${cvMeta.title}`
            : `A rival challenged you to ${cvMeta.title}`;
        }
        if (els.challengeMeta) {
          const scorePart = Number.isFinite(ch.rivalScore)
            ? `Target: ${ch.rivalScore.toLocaleString('en-US')}${ch.rivalMax ? ` / ${ch.rivalMax.toLocaleString('en-US')}` : ''} pts · `
            : '';
          els.challengeMeta.textContent = `${scorePart}${mLabel} · ${dLabel} Difficulty`;
        }
      }
    }

    renderLobbyLeaderboard();
  }

  async function refreshGlobalLeaderboard(filter = state.lbFilter, { force = false } = {}) {
    if (globalLbRequests.has(filter) && !force) return;
    const request = Symbol(filter);
    globalLbRequests.set(filter, request);
    try {
      const isDaily = filter === 'daily';
      const variant = (filter === 'all' || isDaily) ? 'all' : filter;
      const res = await fetchGlobalLeaderboard({
        game: 'boss-quiz',
        variant,
        mode: isDaily ? 'daily' : 'all',
        difficulty: 'all',
        dateKey: isDaily ? utcDateKey() : 'all',
        limit: 25,
      });
      if (res?.ok && globalLbRequests.get(filter) === request) {
        globalLbByFilter.set(filter, res.entries);
        renderLobbyLeaderboard();
      }
    } finally {
      if (globalLbRequests.get(filter) === request) globalLbRequests.delete(filter);
    }
  }

  function refreshBoardsAfterScore(run) {
    const affected = ['all', run.variant];
    if (run.mode === 'daily') affected.push('daily');
    for (const filter of affected) {
      globalLbByFilter.delete(filter);
      globalLbRequests.delete(filter);
    }
    if (affected.includes(state.lbFilter)) refreshGlobalLeaderboard(state.lbFilter, { force: true });
  }

  function renderLobbyLeaderboard() {
    if (!els.lobbyLbBody) return;
    const filter = state.lbFilter;
    const globalEntries = globalLbByFilter.get(filter);
    const hasGlobal = Array.isArray(globalEntries) && globalEntries.length > 0;

    // Merge real global players (when available) with local runs & baseline Lore Rivals, deduped cleanly
    const rawCombined = hasGlobal
      ? [
          ...globalEntries.map((e) => ({
            ...e,
            variant: e.variant || 'raid-boss',
            isPlayer: Boolean(e.isSelf),
            isGlobal: true,
          })),
          ...buildBaselineRivalEntries(),
        ]
      : [
          ...store.leaderboard.map((e) => ({ ...e, variant: e.variant || 'raid-boss', isPlayer: true })),
          ...buildBaselineRivalEntries(),
        ];

    const combined = rawCombined.filter((entry) => {
      if (filter === 'all') return true;
      if (filter === 'daily') return entry.mode === 'daily';
      return (entry.variant || 'raid-boss') === filter;
    });

    combined.sort((a, b) => b.score - a.score);
    const top = combined.slice(0, 12);

    if (!top.length) {
      els.lobbyLbBody.innerHTML = '<tr><td colspan="6" class="bq-lb-empty">Play a match to claim #1 on the Global Leaderboard!</td></tr>';
      return;
    }

    els.lobbyLbBody.innerHTML = top.map((row, idx) => {
      const diff = BOSS_QUIZ_DIFFICULTIES[row.difficulty] || BOSS_QUIZ_DIFFICULTIES.medium;
      const vMeta = QUIZ_VARIANTS[row.variant] || QUIZ_VARIANTS['raid-boss'];
      const modeLabel = row.mode === 'daily'
        ? `Daily${row.dailyNum ? ` #${row.dailyNum}` : ''}`
        : row.mode === 'endless'
          ? 'Endless'
          : 'Ranked';
      const avatarBg = row.isPlayer
        ? '#ffd836'
        : row.isGlobal
          ? '#38d9ff'
          : (row.accent || '#a78bfa');
      const monogram = row.isPlayer || row.isGlobal
        ? (row.callsign || 'PL').slice(0, 2).toUpperCase()
        : (row.monogram || 'LR');
      const tagHtml = row.isPlayer
        ? ' <small style="color:var(--bq-gold)">(You)</small>'
        : row.isRival
          ? ' <small style="color:var(--bq-muted)">(Lore Rival)</small>'
          : '';

      return `<tr class="${row.isPlayer ? 'bq-lb-row--player' : ''}">
        <td class="bq-lb-rank">${idx + 1}</td>
        <td>
          <span class="bq-lb-name">
            <span class="bq-lb-avatar" style="background:${escHtml(avatarBg)}" aria-hidden="true">${escHtml(monogram)}</span>
            <span>${escHtml(row.callsign || 'Champion')}${tagHtml}</span>
          </span>
        </td>
        <td>
          <span style="color:${escHtml(vMeta.accent)};font-weight:800">${escHtml(vMeta.shortLabel)}</span>
          <span style="color:${escHtml(diff.accent)};font-weight:800"> · ${escHtml(diff.label)}</span>
          <span style="color:var(--bq-muted)"> · ${escHtml(modeLabel)}</span>
        </td>
        <td>${Math.round(row.accuracy ?? 0)}%</td>
        <td>🔥 ${row.bestStreak ?? 0}x</td>
        <td class="bq-lb-score">${Math.round(row.score).toLocaleString('en-US')}</td>
      </tr>`;
    }).join('');
  }

  function updateCountdown() {
    if (els.dailyCountdown) {
      els.dailyCountdown.textContent = formatCountdown(msUntilNextUtcMidnight());
    }
  }

  // ── 3D Stage Management ─────────────────────────────────────────────────

  function applyQuizCameraFraming(phase = state.phase) {
    if (!stage3D || !state.currentItem) return;
    const isCompact = window.matchMedia('(max-width: 820px)').matches;
    const framing = state.currentPres?.framing || {};
    const twist = phase === 'mystery'
      ? silhouetteYawTwist(state.difficulty, state.currentItem.id, state.seed + state.roundIndex)
      : 0;

    if (isCompact) {
      stage3D.setViewOffset?.(0, 0);
    } else {
      // Full-bleed desktop canvas: center boss cleanly in the left ~54% zone via frustum offset
      // so zooming in lets dragons/bosses sweep behind the Borderlands title with ZERO clipping!
      const desktopOffset = phase === 'reveal' ? 0.195 : 0.215;
      stage3D.setViewOffset?.(desktopOffset, 0);
    }

    stage3D.resize();

    const baseDistScale = Number.isFinite(framing.distScale)
      ? Math.max(0.75, Math.min(1.25, framing.distScale))
      : 1;
    const quizFillScale = isCompact
      ? (phase === 'reveal' ? 0.84 : 0.86)
      : (phase === 'reveal' ? 0.80 : 0.82);

    stage3D.setCameraAngle({
      yaw: (framing.yaw || 0) + twist,
      pitch: framing.pitch ?? 0.08,
      distScale: baseDistScale * quizFillScale,
      targetYOffset: framing.targetYOffset || 0,
      refit: true,
      viewportFracX: isCompact ? 0.90 : 0.56,
      viewportFracY: isCompact ? 0.88 : 0.88,
    });
  }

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

  function prefetchNextModel() {
    const nextItem = state.items[state.roundIndex + 1];
    if (!nextItem) return;
    voice.preloadName(nextItem.name);
    resolveItem3D(nextItem).then((resolved) => {
      if (!resolved?.url || state.prefetchedUrls.has(resolved.url)) return;
      state.prefetchedUrls.add(resolved.url);
      fetch(resolved.url, { mode: 'cors' }).catch(() => {});
    }).catch(() => {});
  }

  // ── Match Lifecycle ─────────────────────────────────────────────────────

  function showQuizLoading(text, retry = null) {
    startPreparedQuestion = null;
    retryQuizLoad = retry;
    if (els.modelLoader) els.modelLoader.hidden = false;
    if (els.loaderText) els.loaderText.textContent = text;
    if (els.loaderRing) els.loaderRing.hidden = Boolean(retry);
    if (els.retryQuizLoad) els.retryQuizLoad.hidden = !retry;
    if (retry) announce(text);
  }

  async function startMatch({
    variant = state.variant,
    mode = state.mode,
    difficulty = state.difficulty,
    challenge = null,
  } = {}) {
    state.variant = QUIZ_VARIANTS[variant] ? variant : 'raid-boss';
    state.mode = mode;
    state.difficulty = BOSS_QUIZ_DIFFICULTIES[difficulty] ? difficulty : 'medium';
    const startedAt = new Date();
    state.dateKey = utcDateKey(startedAt);
    state.practiceDaily = isPracticeDailyChallenge(challenge, startedAt);
    state.dailyNum = state.practiceDaily ? challenge.dailyNum ?? null : dailyNumberForDate(startedAt);

    const vMeta = QUIZ_VARIANTS[state.variant];
    const modeCfg = BOSS_QUIZ_MODES[state.mode] || BOSS_QUIZ_MODES.ranked;

    if (els.stageLogo) {
      els.stageLogo.src = vMeta.logoSrc;
      els.stageLogo.alt = vMeta.logoAlt;
    }
    if (els.summaryLogo) {
      els.summaryLogo.src = vMeta.logoSrc;
      els.summaryLogo.alt = vMeta.logoAlt;
    }
    const seq = ++state.loadSequence;
    state.phase = 'loading';
    switchView('play');
    showQuizLoading(`Summoning ${vMeta.nounSingular}...`);
    if (els.lifelineBtn) els.lifelineBtn.disabled = true;
    if (els.revealDock) els.revealDock.hidden = true;
    els.choices?.replaceChildren();

    // Ensure shard pool is loaded for World Bosses / Battle Pets
    const fullPool = await waitForQuizAsset(ensureVariantPool(state.variant)).catch(() => null);
    if (seq !== state.loadSequence || state.view !== 'play') return;
    if (!fullPool?.length) {
      showQuizLoading('Could not load the quiz catalog.', () => startMatch({ variant, mode, difficulty, challenge }));
      return;
    }

    if (challenge) {
      state.seed = challenge.seed;
    } else if (state.mode === 'daily') {
      state.seed = dailySeedForDate(startedAt, state.difficulty, state.variant);
    } else {
      state.seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    }

    const initialCount = state.mode === 'endless' ? 20 : modeCfg.rounds;
    state.items = selectRoundBosses(state.difficulty, state.seed, initialCount, new Set(), fullPool);
    state.usedIds = new Set(state.items.map((b) => b.id));
    state.roundIndex = 0;
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.lives = state.difficulty === 'insane' ? 1 : 3;
    state.lifelineUsedMatch = false;
    state.lifelineUsedRound = false;
    state.rivalStreaks = {};
    state.rounds = [];

    ensureSplashFonts().catch(() => {});
    ensureDossier().catch(() => {});
    ensureLibraryIndex().catch(() => {});
    voice.preloadShared(state.variant);
    if (state.items[0]?.name) voice.preloadName(state.items[0].name);

    updateHud();
    await loadCurrentRound();
  }

  function updateHud() {
    const vMeta = QUIZ_VARIANTS[state.variant] || QUIZ_VARIANTS['raid-boss'];
    const diff = BOSS_QUIZ_DIFFICULTIES[state.difficulty];
    const total = state.mode === 'endless' ? '∞' : state.items.length;

    if (els.hudVariant) {
      els.hudVariant.textContent = vMeta.shortLabel.toUpperCase();
      els.hudVariant.style.background = vMeta.accent;
    }
    if (els.hudMode) {
      els.hudMode.textContent = state.mode === 'daily'
        ? `DAILY #${state.dailyNum}`
        : state.mode === 'endless'
          ? 'ENDLESS'
          : 'RANKED 10';
    }
    if (els.hudDiff) {
      els.hudDiff.textContent = diff.label.toUpperCase();
      els.hudDiff.style.color = diff.accent;
    }
    if (els.hudRound) {
      els.hudRound.textContent = `ROUND ${state.roundIndex + 1} / ${total}`;
    }
    if (els.hudLives) {
      const showLives = state.mode === 'endless';
      els.hudLives.hidden = !showLives;
      if (showLives) {
        const maxLives = state.difficulty === 'insane' ? 1 : 3;
        els.hudLives.textContent = '❤️'.repeat(Math.max(0, state.lives)) + '🖤'.repeat(Math.max(0, maxLives - state.lives));
      }
    }
    if (els.hudStreak) {
      els.hudStreak.hidden = state.streak < 2;
      els.hudStreak.textContent = `🔥 ${state.streak}x STREAK`;
    }
    if (els.hudScore) {
      els.hudScore.textContent = Math.round(state.score).toLocaleString('en-US');
    }
  }

  function stopTimer() {
    if (state.timerRaf) {
      cancelAnimationFrame(state.timerRaf);
      state.timerRaf = 0;
    }
  }

  function startTimer() {
    stopTimer();
    const diff = BOSS_QUIZ_DIFFICULTIES[state.difficulty];
    const totalMs = diff.timerSec * 1000;
    state.roundStartedAt = performance.now();
    state.timeRemainingSec = diff.timerSec;
    state.lastUrgentSec = -1;
    els.timerWrap?.classList.remove('is-urgent');

    const step = (now) => {
      if (state.phase !== 'mystery' || state.view !== 'play') return;
      const remainingSec = quizTimeRemaining(diff.timerSec, state.roundStartedAt, now);
      const remainingMs = remainingSec * 1000;
      state.timeRemainingSec = remainingSec;

      const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));
      if (els.timerSec) els.timerSec.textContent = `${remainingSec.toFixed(1)}s`;
      if (els.timerFill) els.timerFill.style.width = `${pct.toFixed(1)}%`;
      if (els.timerBarWrap) els.timerBarWrap.setAttribute('aria-valuenow', String(Math.round(pct)));

      if (remainingSec <= 5 && remainingSec > 0) {
        els.timerWrap?.classList.add('is-urgent');
        const whole = Math.ceil(remainingSec);
        if (whole !== state.lastUrgentSec) {
          state.lastUrgentSec = whole;
          sfx.playTick(true);
        }
      }

      if (remainingMs <= 0) {
        handleAnswer(null, true);
        return;
      }
      state.timerRaf = requestAnimationFrame(step);
    };
    state.timerRaf = requestAnimationFrame(step);
  }

  async function loadCurrentRound() {
    stopTimer();
    voice.stop();
    const seq = ++state.loadSequence;
    const fullPool = variantPools[state.variant] || ALL_RAID_BOSSES;
    const vMeta = QUIZ_VARIANTS[state.variant] || QUIZ_VARIANTS['raid-boss'];

    if (state.mode === 'endless' && state.roundIndex >= state.items.length - 2) {
      const more = selectRoundBosses(state.difficulty, state.seed + state.roundIndex * 97, 15, state.usedIds, fullPool);
      if (more.length) {
        more.forEach((b) => state.usedIds.add(b.id));
        state.items.push(...more);
      } else {
        state.usedIds.clear();
        state.items.push(...selectRoundBosses(state.difficulty, state.seed + state.roundIndex * 131, 15, new Set(), fullPool));
      }
    }

    const item = state.items[state.roundIndex];
    if (!item) {
      finishMatch();
      return;
    }

    state.phase = 'loading';
    state.currentItem = item;
    state.hasRoundModel = false;
    state.lifelineUsedRound = false;
    state.currentChoices = buildQuestionChoices(item, state.difficulty, state.seed + state.roundIndex * 31, fullPool);
    voice.preloadName(item.name);
    const diff = BOSS_QUIZ_DIFFICULTIES[state.difficulty];

    if (els.stage) els.stage.dataset.phase = 'mystery';
    stage3D?.setSilhouette(true, { animate: false });
    if (els.mysteryLockup) els.mysteryLockup.hidden = false;
    if (els.stageTimerDock) els.stageTimerDock.hidden = false;
    if (els.revealLockup) els.revealLockup.hidden = true;
    if (els.revealDock) els.revealDock.hidden = true;
    if (els.stageTools) els.stageTools.hidden = true;
    showQuizLoading(`Summoning ${vMeta.nounSingular}...`);
    els.modelHost?.classList.remove('is-unavailable');
    if (els.fallbackImg) els.fallbackImg.hidden = true;
    requestAnimationFrame(() => stage3D?.resize());

    if (els.eraHint) {
      els.eraHint.hidden = !diff.showExpansionHint;
      if (diff.showExpansionHint) {
        els.eraHint.textContent = state.variant === 'battle-pet'
          ? `FAMILY HINT: ${item.groupName}`
          : `ERA HINT: ${item.expansionLabel}`;
      }
    }
    if (els.twistBadge) els.twistBadge.hidden = !diff.twistAngle;
    if (els.lifelineBtn) {
      els.lifelineBtn.hidden = !diff.allowFiftyFifty;
      els.lifelineBtn.disabled = true;
    }

    if (els.timerSec) els.timerSec.textContent = `${diff.timerSec.toFixed(1)}s`;
    if (els.timerFill) els.timerFill.style.width = '100%';
    els.timerWrap?.classList.remove('is-urgent');

    renderChoiceButtons();
    updateHud();
    announce(`Round ${state.roundIndex + 1}. ${vMeta.title}`);

    const assetDeadline = performance.now() + 8000;
    const [resolved, stage] = await waitForQuizAsset(Promise.all([
      resolveItem3D(item).catch(() => null),
      ensure3DStage(),
    ])).catch(() => [null, null]);
    if (seq !== state.loadSequence || state.view !== 'play') return;

    state.currentResolved = resolved;
    const categoryKey = state.variant === 'battle-pet'
      ? 'pet'
      : state.variant === 'world-boss'
        ? 'world-boss'
        : state.variant === 'hero'
          ? 'hero'
          : 'raid-boss';

    state.currentPres = resolveSplashPresentation(
      {
        bossId: item.resolveKind === 'boss' ? item.id : undefined,
        slug: item.slug,
        name: item.name,
        expansion: item.expansion,
        category: categoryKey,
      },
      resolved,
      { displayNameOverride: item.name },
    );

    let loaded3D = false;
    if (stage && resolved?.url) {
      try {
        stage.setTransparent(true);
        stage.setPedestalVisible(false);
        stage.setParticlesEnabled(false);
        stage.setTurntable(false);
        stage.applyStyleMode('classic');
        stage.setSilhouette(true, { animate: false });
        await waitForQuizAsset(stage.loadModel(resolved, {
          triggerSplash: false,
          lighting: state.currentPres?.lighting || 'gold',
        }), Math.max(1, assetDeadline - performance.now()));
        if (seq !== state.loadSequence || state.view !== 'play') return;

        const clip = resolved.splashClip || 'Roar';
        stage.playClip(clip);
        stage.scrubTo(Number.isFinite(resolved.splashTime) ? resolved.splashTime : 0.4);
        stage.setPaused(true);

        applyQuizCameraFraming('mystery');
        requestAnimationFrame(() => {
          if (seq === state.loadSequence && state.view === 'play' && state.phase === 'mystery') {
            applyQuizCameraFraming('mystery');
          }
        });
        loaded3D = true;
      } catch (error) {
        if (error?.name === 'TimeoutError' && seq === state.loadSequence && stage3D === stage) {
          stage3D = null;
          stage.dispose();
        }
      }
    }

    if (seq !== state.loadSequence || state.view !== 'play') return;
    state.hasRoundModel = loaded3D;
    if (!loaded3D) {
      els.modelHost?.classList.add('is-unavailable');
      const hasPreview = await loadQuizPreview(els.fallbackImg, item.renderUrl);
      if (seq !== state.loadSequence || state.view !== 'play') return;
      if (!hasPreview) {
        showQuizLoading('Could not load the silhouette.', loadCurrentRound);
        return;
      }
      els.fallbackImg.hidden = false;
    }

    if (els.modelLoader) els.modelLoader.hidden = true;
    const startQuestion = () => {
      if (seq !== state.loadSequence || state.view !== 'play') return;
      state.phase = 'mystery';
      if (els.lifelineBtn) els.lifelineBtn.disabled = !diff.allowFiftyFifty || state.lifelineUsedMatch;
      qsa('.bq-choice-btn').forEach((btn) => { btn.disabled = false; });
      sfx.playQuestionSting();
      voice.announceQuestion(state.variant);
      startTimer();
      prefetchNextModel();
    };
    // If the asset finished in a background tab, give the player the full
    // timer once the question can be seen. An already-started timer still runs.
    if (document.hidden) startPreparedQuestion = startQuestion;
    else startQuestion();
  }

  function renderChoiceButtons() {
    if (!els.choices) return;
    els.choices.innerHTML = state.currentChoices.map((choice) => `
      <button
        type="button"
        class="bq-choice-btn"
        data-choice-id="${escHtml(choice.bossId)}"
        data-choice-letter="${escHtml(choice.letter)}"
        disabled
      >
        <span class="bq-choice-letter" aria-hidden="true">${escHtml(choice.letter)}</span>
        <span class="bq-choice-copy">
          <span class="bq-choice-name">${escHtml(choice.name)}</span>
          <span class="bq-choice-sub" data-choice-sub hidden>${escHtml(choice.raidName)} · ${escHtml(choice.expansionLabel)}</span>
        </span>
        <span class="bq-choice-mark" data-choice-mark aria-hidden="true"></span>
      </button>
    `).join('');
  }

  function useFiftyFifty() {
    if (state.phase !== 'mystery' || state.lifelineUsedMatch || state.lifelineUsedRound) return;
    state.lifelineUsedMatch = true;
    state.lifelineUsedRound = true;
    if (els.lifelineBtn) els.lifelineBtn.disabled = true;

    const wrongBtns = qsa('.bq-choice-btn').filter((btn) => {
      const c = state.currentChoices.find((opt) => opt.bossId === btn.dataset.choiceId);
      return c && !c.isCorrect;
    });
    wrongBtns.slice(0, 2).forEach((btn) => {
      btn.disabled = true;
      btn.classList.add('is-eliminated');
    });
    sfx.playLifeline();
    announce('50/50 lifeline used. Two wrong answers eliminated.');
  }

  function handleAnswer(selectedId, timedOut = false) {
    if (state.phase !== 'mystery') return;
    stopTimer();
    state.phase = 'reveal';
    if (els.lifelineBtn) els.lifelineBtn.disabled = true;
    qsa('.bq-choice-btn').forEach((btn) => { btn.disabled = true; });

    const item = state.currentItem;
    const vMeta = QUIZ_VARIANTS[state.variant] || QUIZ_VARIANTS['raid-boss'];
    const diff = BOSS_QUIZ_DIFFICULTIES[state.difficulty];
    state.timeRemainingSec = quizTimeRemaining(diff.timerSec, state.roundStartedAt, performance.now());
    timedOut = timedOut || state.timeRemainingSec <= 0;
    const picked = timedOut ? null : state.currentChoices.find((c) => c.bossId === selectedId) || null;
    const correct = Boolean(picked?.isCorrect);
    const timeTakenSec = Math.max(0.1, Math.min(diff.timerSec, diff.timerSec - state.timeRemainingSec));

    if (correct) {
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      if (state.streak >= 5) {
        unlockGameAchievement('quiz-streak-5', {
          metrics: { 'quiz-best-streak': state.streak },
          muteAudio: !sfx.isEnabled(),
        });
      }
    } else {
      state.streak = 0;
      if (state.mode === 'endless') {
        state.lives = Math.max(0, state.lives - 1);
      }
    }

    const scored = scoreBossAnswer({
      correct,
      difficultyId: state.difficulty,
      timeRemainingSec: state.timeRemainingSec,
      streakAfter: state.streak,
      usedFiftyFifty: state.lifelineUsedRound,
    });
    state.score += scored.points;

    const rivals = simulateRivalsRound(item, state.difficulty, state.roundIndex, state.seed, state.rivalStreaks);
    rivals.forEach((rv) => {
      state.rivalStreaks[rv.rivalId] = rv.streakAfter;
    });

    // These extras warm up at match start. A slow request must never hold
    // the answer or the Next button hostage. Later rounds use the new data.
    const dossier = dossierCache?.[item.slug] || null;
    const links = linksForItem(item, dossier);

    const fallbackLore = state.variant === 'battle-pet'
      ? `${item.name} is a collectible ${item.groupName} from ${item.expansionLabel} in World of Warcraft's Pet Battles roster.`
      : state.variant === 'world-boss'
        ? `${item.name} roams ${item.groupName} (${item.expansionLabel}), challenging outdoor raid groups across Azeroth.`
        : state.variant === 'hero'
          ? `${item.name} (${item.groupName}) is a pivotal figure in Warcraft's ${item.expansionLabel} saga.`
          : `${item.name} is a raid boss encounter inside ${item.raidName} (${item.expansionLabel}).`;

    const roundRecord = {
      roundIndex: state.roundIndex,
      boss: item,
      correct,
      timedOut,
      pickedName: picked?.name || (timedOut ? "Time's Up" : '—'),
      timeTakenSec,
      points: scored.points,
      speedBonus: scored.speedBonus,
      streakBonus: scored.streakBonus,
      streakAfter: state.streak,
      usedFiftyFifty: state.lifelineUsedRound,
      rivals,
      lore: dossier?.lore || fallbackLore,
      tagline: dossier?.tagline || state.currentPres?.tagline || vMeta.catchphrase,
      links,
    };
    state.rounds.push(roundRecord);

    if (correct) sfx.playCorrect(state.streak);
    else sfx.playWrong();
    voice.announceReveal(item.name, { timedOut });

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

    const pres = state.currentPres;
    if (els.splashCanvas && pres) {
      try {
        renderSplashBackdropToCanvas(els.splashCanvas, pres, { maxWidth: 1280, maxHeight: 720 });
      } catch {
        /* ignore */
      }
    }

    if (els.stage) els.stage.dataset.phase = 'reveal';
    if (els.mysteryLockup) els.mysteryLockup.hidden = true;
    if (els.stageTimerDock) els.stageTimerDock.hidden = true;
    if (els.revealLockup) els.revealLockup.hidden = false;
    if (els.stageTools) els.stageTools.hidden = !state.hasRoundModel && !voice.hasNameAudio(item.name);
    if (els.replayRoarBtn) els.replayRoarBtn.hidden = !state.hasRoundModel;
    if (els.replayVoiceBtn) els.replayVoiceBtn.hidden = !voice.hasNameAudio(item.name);

    if (state.hasRoundModel && stage3D) {
      // Force layout flush so the Reveal stage's fresh aspect ratio is measured immediately
      void els.stage?.offsetHeight;
      applyQuizCameraFraming('reveal');
      stage3D.applyStyleMode(state.comicStyleOn ? 'comic' : 'classic');
      stage3D.setSilhouette(false, { animate: true, duration: 0.34 });
      stage3D.setParticlesEnabled(true);
      stage3D.setPaused(false);
      stage3D.setTurntable(true);
      try {
        stage3D.playEntranceThenIdle();
      } catch {
        stage3D.playClip('Roar');
      }
      requestAnimationFrame(() => {
        if (state.view === 'play' && state.phase === 'reveal') {
          applyQuizCameraFraming('reveal');
        }
      });
    }

    if (els.revealLockup && pres) {
      els.revealLockup.style.setProperty('--bq-splash-font', pres.font?.cssFamily || 'var(--bq-font-comic)');
      els.revealLockup.style.setProperty('--bq-splash-accent', pres.theme?.accent || vMeta.accent);
    }

    if (els.resultStamp) {
      els.resultStamp.className = `bq-result-stamp ${correct ? 'bq-result-stamp--correct' : 'bq-result-stamp--wrong'}`;
      els.resultStamp.textContent = correct
        ? `IT'S A HIT! +${scored.points.toLocaleString('en-US')} PTS`
        : timedOut
          ? "TIME'S UP! +0 PTS"
          : 'NOT QUITE! +0 PTS';
    }
    if (els.revealName) els.revealName.textContent = item.name;
    if (els.revealRaid) els.revealRaid.textContent = item.groupName || vMeta.nounSingular;
    if (els.revealExp) els.revealExp.textContent = item.expansionLabel;
    if (els.revealTagline) els.revealTagline.textContent = `"${roundRecord.tagline}"`;

    if (els.revealStats) {
      const chips = [
        `⏱ ${timeTakenSec.toFixed(1)}s`,
        correct && scored.speedBonus > 0 ? `⚡ +${scored.speedBonus} Speed` : null,
        correct && state.streak >= 2 ? `🔥 ${state.streak}x Streak` : null,
        correct && diff.multiplier > 1 ? `×${diff.multiplier} ${diff.label}` : null,
      ].filter(Boolean);
      els.revealStats.innerHTML = chips.map((t) => `<span class="bq-stat-chip">${escHtml(t)}</span>`).join('');
    }

    qsa('.bq-choice-btn').forEach((btn) => {
      btn.disabled = true;
      const cid = btn.dataset.choiceId;
      const sub = btn.querySelector('[data-choice-sub]');
      const mark = btn.querySelector('[data-choice-mark]');
      if (sub) sub.hidden = false;

      if (cid === item.id) {
        btn.classList.add('is-correct');
        if (mark) mark.textContent = '✓';
      } else if (cid === selectedId && !correct) {
        btn.classList.add('is-wrong');
        if (mark) mark.textContent = '✕';
      } else {
        btn.classList.add('is-dimmed');
      }
    });

    if (els.dossierMeta) els.dossierMeta.textContent = `${item.groupName} · ${item.expansionLabel}`;
    if (els.dossierLore) els.dossierLore.textContent = roundRecord.lore;

    if (els.revealLinks) {
      const loreLabel = state.variant === 'raid-boss' ? '🗺️ Raid Lore & Atlas ↗' : '🗺️ Explore in Atlas ↗';
      const linkButtons = [
        `<a class="bq-link-btn bq-link-btn--3d" href="${escHtml(links.modelUrl)}" target="_blank" rel="noopener noreferrer">🧊 Inspect 3D Model ↗</a>`,
        `<a class="bq-link-btn bq-link-btn--lore" href="${escHtml(links.atlasUrl)}" target="_blank" rel="noopener noreferrer">${loreLabel}</a>`,
        links.tourUrl
          ? `<a class="bq-link-btn bq-link-btn--tour" href="${escHtml(links.tourUrl)}" target="_blank" rel="noopener noreferrer">🎧 ${escHtml(links.tourTitle || 'Narrated Audio Tour')} ↗</a>`
          : '',
        `<a class="bq-link-btn" href="${escHtml(links.wikiUrl)}" target="_blank" rel="noopener noreferrer">📜 Warcraft Wiki ↗</a>`,
      ].filter(Boolean);
      els.revealLinks.innerHTML = linkButtons.join('');
    }

    if (els.rivalsStrip && els.rivalsPills) {
      els.rivalsStrip.hidden = state.mode === 'endless';
      if (state.mode !== 'endless') {
        els.rivalsPills.innerHTML = rivals.map((rv) => `
          <span class="bq-rival-chip ${rv.correct ? 'bq-rival-chip--hit' : 'bq-rival-chip--miss'}" title="${escHtml(rv.quip)}">
            <strong>${escHtml(rv.shortName)}</strong>
            <span>${rv.correct ? `+${rv.points}` : 'Missed'}</span>
          </span>
        `).join('');
      }
    }

    if (els.revealBooks) {
      els.revealBooks.innerHTML = links.books.map((book) => `
        <a class="bq-book-link" href="${escHtml(book.url)}" target="_blank" rel="noopener noreferrer">
          <img class="bq-book-cover" src="${escHtml(book.coverUrl)}" alt="" width="40" height="58" loading="lazy" decoding="async" onerror="this.style.display='none'">
          <span class="bq-book-info">
            <span class="bq-book-title">${escHtml(book.title)}</span>
            <span class="bq-book-cta">Read in WoWCosmos Library ↗</span>
          </span>
        </a>
      `).join('');
    }

    const isLastRound = state.mode === 'endless'
      ? state.lives <= 0
      : state.roundIndex >= state.items.length - 1;

    if (els.nextLabel) {
      els.nextLabel.textContent = isLastRound
        ? 'VIEW FINAL RESULTS & LEADERBOARD'
        : `NEXT ${vMeta.nounSingular.toUpperCase()}`;
    }
    if (els.revealDock) els.revealDock.hidden = false;

    updateHud();
    announce(`${correct ? 'Correct!' : timedOut ? "Time's up!" : 'Incorrect.'} It's ${item.name}. ${scored.points} points.`);
  }

  function advanceRound() {
    if (state.phase !== 'reveal') return;
    const isOver = state.mode === 'endless'
      ? state.lives <= 0
      : state.roundIndex >= state.items.length - 1;

    if (isOver) finishMatch();
    else {
      state.roundIndex += 1;
      loadCurrentRound();
    }
  }

  // ── Final Results & Persistent Ranked Leaderboard Recording ─────────────

  function finishMatch() {
    stopTimer();
    const vMeta = QUIZ_VARIANTS[state.variant] || QUIZ_VARIANTS['raid-boss'];
    const diff = BOSS_QUIZ_DIFFICULTIES[state.difficulty];
    const totalRounds = state.rounds.length || 1;
    const correctCount = state.rounds.filter((r) => r.correct).length;
    const accuracy = Math.round((correctCount / totalRounds) * 100);
    const avgSpeed = state.rounds.reduce((acc, r) => acc + (r.timeTakenSec || 0), 0) / totalRounds;
    const maxScore = state.mode === 'endless'
      ? Math.max(state.score, maxPossibleScore(totalRounds, state.difficulty))
      : maxPossibleScore(totalRounds, state.difficulty);
    const rank = computeRankTier({
      accuracy,
      totalScore: state.score,
      maxScore,
      difficultyId: state.difficulty,
    });

    const callsign = (store.callsign || '').trim() || getOrCreateCallsign().callsign;
    store.callsign = callsign;
    let isNewPb = false;

    const bestKey = `${state.variant}:${state.difficulty}`;
    const prevBest = store.bestByDifficulty[bestKey];
    if (!state.practiceDaily && (!prevBest || state.score > prevBest.score)) {
      store.bestByDifficulty[bestKey] = {
        score: state.score,
        accuracy,
        rankTitle: rank.title,
        dateKey: state.dateKey,
      };
      if (state.variant === 'raid-boss') {
        store.bestByDifficulty[state.difficulty] = store.bestByDifficulty[bestKey];
      }
      isNewPb = true;
    }

    if (state.mode === 'endless') {
      const eKey = `${state.variant}:${state.difficulty}`;
      if (correctCount > (store.bestEndless[eKey] || 0)) {
        store.bestEndless[eKey] = correctCount;
        isNewPb = true;
      }
    }

    if (state.mode === 'daily' && !state.practiceDaily) {
      const dKey = state.variant === 'raid-boss'
        ? `${state.dateKey}:${state.difficulty}`
        : `${state.dateKey}:${state.variant}:${state.difficulty}`;
      const existingDaily = store.dailyCompleted[dKey];
      if (!existingDaily || state.score > existingDaily.score) {
        store.dailyCompleted[dKey] = { score: state.score, maxScore, accuracy, rankTitle: rank.title };
      }
      if (store.lastDailyDate !== state.dateKey) {
        const yesterday = utcDateKey(new Date(Date.now() - 86400000));
        store.dailyStreak = store.lastDailyDate === yesterday ? (store.dailyStreak || 0) + 1 : 1;
        store.lastDailyDate = state.dateKey;
      }
    }

    const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    if (!state.practiceDaily) {
      store.leaderboard.push({
        id: runId,
        callsign,
        variant: state.variant,
        mode: state.mode,
        difficulty: state.difficulty,
        score: Math.round(state.score),
        maxScore: Math.round(maxScore),
        accuracy,
        bestStreak: state.bestStreak,
        rankTitle: rank.title,
        dateKey: state.dateKey,
        dailyNum: state.mode === 'daily' ? state.dailyNum : null,
      });
      store.leaderboard.sort((a, b) => b.score - a.score);
      store.leaderboard = store.leaderboard.slice(0, 60);
    }
    saveStore(store);

    const quizAchEvents = ['quiz-first-match', `quiz-variant:${state.variant}`];
    if (totalRounds > 0 && correctCount === totalRounds && accuracy === 100) {
      quizAchEvents.push('quiz-perfect-round');
    }
    unlockGameAchievement(quizAchEvents, {
      metrics: { 'quiz-best-streak': state.bestStreak },
      muteAudio: !sfx.isEnabled(),
    });

    const modeLabel = state.mode === 'daily'
      ? [state.dailyNum == null ? 'DAILY' : `DAILY #${state.dailyNum}`, state.practiceDaily ? 'PRACTICE' : ''].filter(Boolean).join(' · ')
      : state.mode === 'endless'
        ? `ENDLESS · ${correctCount} CORRECT`
        : 'RANKED 10-ROUND';

    if (els.summaryMeta) els.summaryMeta.textContent = `${vMeta.shortLabel.toUpperCase()} · ${modeLabel} · ${diff.label.toUpperCase()}`;
    if (els.summaryMedal) els.summaryMedal.textContent = rank.badge;
    if (els.summaryRank) {
      els.summaryRank.textContent = rank.title.toUpperCase();
      els.summaryRank.style.color = rank.color;
    }
    if (els.summaryScore) els.summaryScore.textContent = Math.round(state.score).toLocaleString('en-US');
    if (els.summaryMax) {
      els.summaryMax.textContent = state.mode === 'endless'
        ? 'PTS'
        : `/ ${Math.round(maxScore).toLocaleString('en-US')} PTS`;
    }
    if (els.summaryAccuracy) els.summaryAccuracy.textContent = `${accuracy}% (${correctCount}/${totalRounds})`;
    if (els.summaryStreak) els.summaryStreak.textContent = `🔥 ${state.bestStreak}x`;
    if (els.summarySpeed) els.summarySpeed.textContent = `${avgSpeed.toFixed(1)}s`;
    if (els.summaryPb) {
      els.summaryPb.hidden = !isNewPb;
      els.summaryPb.textContent = '★ NEW PERSONAL BEST';
    }

    if (els.summaryVerdict) {
      const ch = state.incomingChallenge;
      if (ch && Number.isFinite(ch.rivalScore)) {
        const beat = state.score > ch.rivalScore;
        const tied = state.score === ch.rivalScore;
        els.summaryVerdict.hidden = false;
        els.summaryVerdict.textContent = beat
          ? `⚔️ VICTORY! You beat ${ch.rivalName || 'your challenger'} (${ch.rivalScore.toLocaleString('en-US')} pts) by +${(state.score - ch.rivalScore).toLocaleString('en-US')} pts!`
          : tied
            ? `⚔️ DEAD HEAT! You tied ${ch.rivalName || 'your challenger'} at ${ch.rivalScore.toLocaleString('en-US')} pts!`
            : `⚔️ ${ch.rivalName || 'Your challenger'} held the crown at ${ch.rivalScore.toLocaleString('en-US')} pts — run it back!`;
      } else {
        els.summaryVerdict.hidden = true;
      }
    }

    const matchRows = [
      {
        name: callsign,
        sub: `${rank.title} · ${accuracy}% acc`,
        score: Math.round(state.score),
        isPlayer: true,
      },
    ];
    if (state.mode !== 'endless') {
      for (const rival of BOSS_LORE_RIVALS) {
        const sum = state.rounds.reduce((acc, r) => {
          const hit = r.rivals?.find((rv) => rv.rivalId === rival.id);
          return acc + (hit?.points || 0);
        }, 0);
        const hits = state.rounds.filter((r) => r.rivals?.find((rv) => rv.rivalId === rival.id)?.correct).length;
        matchRows.push({
          name: rival.name,
          sub: `${rival.title} · ${hits}/${totalRounds} correct`,
          score: Math.round(sum),
          isPlayer: false,
        });
      }
    }
    if (state.incomingChallenge && Number.isFinite(state.incomingChallenge.rivalScore)) {
      matchRows.push({
        name: state.incomingChallenge.rivalName || 'Friend Challenger',
        sub: 'Seeded Challenge Target',
        score: state.incomingChallenge.rivalScore,
        isPlayer: false,
      });
    }
    matchRows.sort((a, b) => b.score - a.score);

    const renderMatchRows = (activeCallsign) => {
      const playerRow = matchRows.find((r) => r.isPlayer);
      if (playerRow) playerRow.name = activeCallsign;
      if (els.summaryMatchLb) {
        els.summaryMatchLb.innerHTML = matchRows.map((row, idx) => `
          <li class="${row.isPlayer ? 'is-player' : ''}">
            <span class="bq-match-lb-left">
              <span class="bq-match-lb-pos">${idx + 1}</span>
              <span class="bq-match-lb-info">
                <strong>${escHtml(row.name)}${row.isPlayer ? ' (You)' : ''}</strong>
                <small>${escHtml(row.sub)}</small>
              </span>
            </span>
            <span class="bq-match-lb-score">${row.score.toLocaleString('en-US')}</span>
          </li>
        `).join('');
      }
    };
    renderMatchRows(callsign);

    const hofRows = store.leaderboard
      .filter((e) => (e.variant || 'raid-boss') === state.variant && e.difficulty === state.difficulty)
      .slice(0, 6);
    const renderSummaryHofRows = (rows, highlightSelf = false) => {
      if (!els.summaryHofLb) return;
      els.summaryHofLb.innerHTML = rows.slice(0, 8).map((row, idx) => {
        const isMe = highlightSelf ? Boolean(row.isSelf) : row.id === runId;
        return `
        <li class="${isMe ? 'is-player' : ''}">
          <span class="bq-match-lb-left">
            <span class="bq-match-lb-pos">${idx + 1}</span>
            <span class="bq-match-lb-info">
              <strong>${escHtml(row.callsign)}${isMe ? ' (You)' : ''} · ${escHtml(row.rankTitle || 'Champion')}</strong>
              <small>${escHtml(row.dateKey || '')} · ${Math.round(row.accuracy ?? 0)}% acc · 🔥 ${row.bestStreak ?? 0}x</small>
            </span>
          </span>
          <span class="bq-match-lb-score">${Math.round(row.score).toLocaleString('en-US')}</span>
        </li>`;
      }).join('');
    };
    renderSummaryHofRows(hofRows, false);

    lastCompletedRun = {
      runId,
      variant: state.variant,
      mode: state.mode,
      difficulty: state.difficulty,
      score: Math.round(state.score),
      maxScore: Math.round(maxScore),
      accuracy,
      bestStreak: state.bestStreak,
      rankTitle: rank.title,
      dateKey: state.dateKey,
      practiceDaily: state.practiceDaily,
      isNewPb,
      renderMatchRows,
      renderSummaryHofRows,
    };
    if (els.summaryCallsignInput) {
      els.summaryCallsignInput.value = callsign;
      els.summaryCallsignInput.removeAttribute('aria-invalid');
    }
    if (els.claimTagStatus) els.claimTagStatus.textContent = '';

    if (!state.practiceDaily) {
      // Submit the score without delaying the match summary.
      submitGlobalScore({
        game: 'boss-quiz',
        callsign,
        variant: state.variant,
        mode: state.mode,
        difficulty: state.difficulty,
        score: Math.round(state.score),
        maxScore: Math.round(maxScore),
        accuracy,
        bestStreak: state.bestStreak,
        rankTitle: rank.title,
        dateKey: state.dateKey,
      }).then((res) => {
        if (lastCompletedRun?.runId !== runId) return;
        if (res.ok) {
          refreshBoardsAfterScore(lastCompletedRun);
          if (res.entries.length) renderSummaryHofRows(res.entries, true);
        }
        if (!els.summaryPb) return;
        els.summaryPb.hidden = false;
        const prefix = isNewPb ? '★ NEW PERSONAL BEST · ' : '';
        const category = `${modeLabel}, ${diff.label}`;
        els.summaryPb.textContent = !res.ok
          ? prefix + (res.offline ? 'Global leaderboard unavailable' : 'Could not post score')
          : res.rank == null
            ? prefix + `Outside the top 50 for ${category}`
            : `${prefix}Global #${res.rank} · ${category}`;
      });
    }

    if (els.summaryRounds) {
      els.summaryRounds.innerHTML = state.rounds.map((r, idx) => {
        const b = r.boss;
        const links = r.links;
        const booksHtml = links.books.map((bk) =>
          `<a class="bq-link-btn" href="${escHtml(bk.url)}" target="_blank" rel="noopener noreferrer">📖 ${escHtml(bk.title)} ↗</a>`,
        ).join('');
        const thumbHtml = b.renderUrl
          ? `<img class="bq-breakdown-thumb" src="${escHtml(b.renderUrl)}" alt="${escHtml(b.name)}" width="88" height="88" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`
          : `<div class="bq-breakdown-thumb" aria-hidden="true" style="display:grid;place-items:center;font-family:var(--bq-font-comic);font-size:32px;color:var(--bq-gold)">?</div>`;

        return `<li class="bq-breakdown-card ${r.correct ? 'bq-breakdown-card--hit' : 'bq-breakdown-card--miss'}">
          ${thumbHtml}
          <div class="bq-breakdown-body">
            <div class="bq-breakdown-top">
              <div>
                <h4 class="bq-breakdown-title">#${idx + 1} ${escHtml(b.name)}</h4>
                <span class="bq-breakdown-raid">${escHtml(b.groupName)} · ${escHtml(b.expansionLabel)}</span>
              </div>
              <span class="bq-breakdown-pts ${r.correct ? 'bq-breakdown-pts--hit' : 'bq-breakdown-pts--miss'}">
                ${r.correct ? `✓ +${r.points.toLocaleString('en-US')} pts (${r.timeTakenSec.toFixed(1)}s)` : `✕ You picked: ${escHtml(r.pickedName)}`}
              </span>
            </div>
            <p class="bq-breakdown-lore">${escHtml(r.lore)}</p>
            <div class="bq-breakdown-links">
              <a class="bq-link-btn bq-link-btn--3d" href="${escHtml(links.modelUrl)}" target="_blank" rel="noopener noreferrer">🧊 3D Model ↗</a>
              <a class="bq-link-btn bq-link-btn--lore" href="${escHtml(links.atlasUrl)}" target="_blank" rel="noopener noreferrer">🗺️ Lore &amp; Atlas ↗</a>
              ${links.tourUrl ? `<a class="bq-link-btn bq-link-btn--tour" href="${escHtml(links.tourUrl)}" target="_blank" rel="noopener noreferrer">🎧 Audio Tour ↗</a>` : ''}
              <a class="bq-link-btn" href="${escHtml(links.wikiUrl)}" target="_blank" rel="noopener noreferrer">📜 Wiki ↗</a>
              ${booksHtml}
            </div>
          </div>
        </li>`;
      }).join('');
    }

    sfx.playVictory();
    voice.announceVictory({
      variantId: state.variant,
      accuracy,
      isNewBest: isNewPb,
    });
    switchView('summary');
    syncSummaryShareHub({
      variant: state.variant,
      mode: state.mode,
      difficulty: state.difficulty,
      dailyNum: state.dailyNum,
      rounds: state.rounds,
      score: state.score,
      maxScore,
      accuracy,
      bestStreak: state.bestStreak,
      avgSpeed,
      callsign,
      rankTitle: rank.title,
      rankBadge: rank.badge,
      rankColor: rank.color,
    });
    syncLobbyUI();
    els.summaryRank?.focus({ preventScroll: true });
    announce(`Game complete! ${rank.title} with ${Math.round(state.score)} points and ${accuracy}% accuracy.`);
  }

  const reportCopyStatus = createStatusReporter(els.copyStatus, 3400);
  const reportShareStatus = createStatusReporter(els.shareStatus, 3400);
  const reportClaimTagStatus = createStatusReporter(els.claimTagStatus, 4200);
  let lastShareBundle = null;
  let scorecardRenderPromise = null;
  let lastCompletedRun = null;

  function buildCurrentShareBundle() {
    const totalRounds = state.rounds.length || 5;
    const correctCount = state.rounds.filter((r) => r.correct).length;
    const accuracy = state.rounds.length ? Math.round((correctCount / state.rounds.length) * 100) : 0;
    const maxTotal = state.mode === 'endless'
      ? Math.max(1, state.score)
      : maxPossibleScore(totalRounds, state.difficulty);
    const rank = computeRankTier({
      accuracy,
      totalScore: state.score,
      maxScore: maxTotal,
      difficultyId: state.difficulty,
    });
    const avgSpeed = state.rounds.length
      ? state.rounds.reduce((sum, r) => sum + (r.timeTakenSec || 0), 0) / state.rounds.length
      : 0;
    const callsign = store.callsign || getOrCreateCallsign().callsign;
    const grid = buildBossRoundGrid(state.rounds, state.difficulty);

    const challengeUrl = encodeBossChallengeUrl(productionOrigin, {
      seed: state.seed,
      difficulty: state.difficulty,
      mode: state.mode,
      variant: state.variant,
      rivalScore: state.score,
      rivalMax: state.mode === 'endless' ? null : maxTotal,
      rivalName: callsign,
      rivalRank: rank.title,
      rivalAccuracy: accuracy,
      rivalStreak: state.bestStreak,
      rivalGrid: grid,
      dailyNum: state.mode === 'daily' ? state.dailyNum : null,
      path: quizPath,
    });

    const social = formatBossSocialShare({
      mode: state.mode,
      variant: state.variant,
      dailyNum: state.dailyNum,
      difficulty: state.difficulty,
      rounds: state.rounds,
      totalScore: state.score,
      maxTotal: state.mode === 'endless' ? 0 : maxTotal,
      bestStreak: state.bestStreak,
      rankTitle: rank.title,
      callsign,
      challengeUrl,
    });

    const vMeta = QUIZ_VARIANTS[state.variant] || QUIZ_VARIANTS['raid-boss'];
    const scorecardData = {
      variant: state.variant,
      mode: state.mode,
      difficulty: state.difficulty,
      dailyNum: state.dailyNum,
      rounds: state.rounds,
      score: state.score,
      maxScore: state.mode === 'endless' ? 0 : maxTotal,
      accuracy,
      bestStreak: state.bestStreak,
      avgSpeed,
      callsign,
      rankTitle: rank.title,
      rankBadge: rank.badge,
      rankColor: rank.color,
    };

    return {
      vMeta,
      rank,
      challengeUrl,
      social,
      scorecardData,
      filename: `wowcosmos-${state.variant}-${state.mode === 'daily' ? `daily-${state.dailyNum}` : state.difficulty}.png`,
    };
  }

  function syncSummaryShareHub(overrideData = null) {
    const bundle = buildCurrentShareBundle();
    lastShareBundle = bundle;

    for (const link of els.sharePlatformLinks) {
      const platform = link.dataset.sharePlatform;
      if (platform && bundle.social.links[platform]) {
        link.href = bundle.social.links[platform];
      }
    }

    if (els.copyCardImgBtn) {
      els.copyCardImgBtn.hidden = !supportsClipboardImageCopy();
    }
    if (els.shareCardImgBtn) {
      els.shareCardImgBtn.hidden = !supportsNativeFileShare('image/png');
    }
    if (els.shareNativeBtn) {
      els.shareNativeBtn.hidden = typeof navigator.share !== 'function';
    }

    if (els.scorecardCanvas) {
      const data = overrideData || bundle.scorecardData;
      scorecardRenderPromise = ensureSplashFonts()
        .catch(() => {})
        .then(() => renderBossScorecardCanvas(els.scorecardCanvas, data));
    }
  }

  async function ensureScorecardBlob() {
    if (!els.scorecardCanvas) return null;
    if (scorecardRenderPromise) {
      await scorecardRenderPromise;
    } else if (lastShareBundle?.scorecardData) {
      await renderBossScorecardCanvas(els.scorecardCanvas, lastShareBundle.scorecardData);
    }
    return canvasToPngBlob(els.scorecardCanvas);
  }

  async function copyText(text, okLabel, shareOpts = null, reporter = reportCopyStatus) {
    const outcome = await shareScoreText({
      title: shareOpts?.title || "Who's That Raid Boss?! — WoWCosmos",
      text,
      url: shareOpts?.url,
      preferNativeShare: shareOpts?.preferNativeShare,
    });
    if (outcome === 'cancelled') return;
    reporter(
      outcome === 'shared'
        ? '✓ Shared!'
        : outcome === 'copied'
          ? okLabel
          : 'Could not copy automatically — try selecting a social platform below.',
    );
  }

  // ── Event Wiring ────────────────────────────────────────────────────────

  document.addEventListener('visibilitychange', () => {
    if (document.hidden || state.view !== 'play') return;
    if (startPreparedQuestion) {
      const start = startPreparedQuestion;
      startPreparedQuestion = null;
      start();
      return;
    }
    if (state.phase !== 'mystery') return;
    const { timerSec } = BOSS_QUIZ_DIFFICULTIES[state.difficulty];
    if (quizTimeRemaining(timerSec, state.roundStartedAt, performance.now()) <= 0) {
      handleAnswer(null, true);
    }
  });


  const applyCallsignChange = (raw, { isCustom = true, sourceEl = null } = {}) => {
    const cleaned = saveCallsign(raw, { isCustom });
    if (!cleaned) return '';
    store.callsign = cleaned;
    saveStore(store);
    syncCallsignInputs(sourceEl);
    renderLobbyLeaderboard();
    return cleaned;
  };

  els.callsignInputs.forEach((input) => {
    input.addEventListener('input', () => {
      if (input.value.trim()) {
        applyCallsignChange(input.value, { isCustom: true, sourceEl: input });
      }
    });
    input.addEventListener('blur', () => {
      if (!input.value.trim()) {
        const next = store.callsign || getOrCreateCallsign().callsign;
        applyCallsignChange(next, { isCustom: false });
      }
    });
  });

  els.rerollCallsignBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      let next = generateWarcraftCallsign();
      if (next === store.callsign) next = generateWarcraftCallsign();
      applyCallsignChange(next, { isCustom: false });
      announce(`Raider Tag randomized to ${next}.`);
    });
  });

  els.summaryCallsignInput?.addEventListener('input', () => {
    els.summaryCallsignInput.removeAttribute('aria-invalid');
  });

  els.claimTagForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = els.summaryCallsignInput;
    const raw = input ? input.value.trim() : '';
    if (!raw) {
      input?.setAttribute('aria-invalid', 'true');
      input?.focus();
      reportClaimTagStatus('Enter a Raider Tag or click 🎲 to generate one.');
      return;
    }
    input?.removeAttribute('aria-invalid');
    const updated = applyCallsignChange(raw, { isCustom: true });
    if (!updated) return;

    if (els.claimTagSubmitBtn) els.claimTagSubmitBtn.disabled = true;
    try {
      const run = lastCompletedRun;
      if (run) {
        const localRow = store.leaderboard.find((e) => e.id === run.runId);
        if (localRow) {
          localRow.callsign = updated;
          saveStore(store);
        }
        run.renderMatchRows(updated);
        const hofLocal = store.leaderboard
          .filter((e) => (e.variant || 'raid-boss') === run.variant && e.difficulty === run.difficulty)
          .slice(0, 6);
        run.renderSummaryHofRows(hofLocal, false);
        syncSummaryShareHub();
        if (run.practiceDaily) {
          reportClaimTagStatus(`✓ Scorecard updated to "${updated}"!`);
          return;
        }

        const res = await submitGlobalScore({
          game: 'boss-quiz',
          callsign: updated,
          variant: run.variant,
          mode: run.mode,
          difficulty: run.difficulty,
          score: run.score,
          maxScore: run.maxScore,
          accuracy: run.accuracy,
          bestStreak: run.bestStreak,
          rankTitle: run.rankTitle,
          dateKey: run.dateKey,
        });
        if (lastCompletedRun !== run) return;
        if (!res.ok) {
          reportClaimTagStatus('Scorecard updated. Could not update the global leaderboard.');
          return;
        }
        refreshBoardsAfterScore(run);
        if (res.entries.length) run.renderSummaryHofRows(res.entries, true);
        if (res.rank == null) {
          reportClaimTagStatus('Scorecard updated. This score is outside the top 50 for this category.');
          return;
        }
        reportClaimTagStatus(`✓ Updated to "${updated}" on the leaderboard and scorecard!`);
      } else {
        syncSummaryShareHub();
        reportClaimTagStatus(`✓ Scorecard updated to "${updated}"!`);
      }
    } finally {
      if (els.claimTagSubmitBtn) els.claimTagSubmitBtn.disabled = false;
    }
  });

  qsa('[data-variant-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextVar = btn.dataset.variantSelect || 'raid-boss';
      state.variant = QUIZ_VARIANTS[nextVar] ? nextVar : 'raid-boss';
      syncLobbyUI();
      ensureVariantPool(state.variant).then(() => syncLobbyUI());
    });
  });

  qsa('[data-mode-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.modeSelect || 'daily';
      syncLobbyUI();
    });
  });

  qsa('[data-diff-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.difficulty = btn.dataset.diffSelect || 'medium';
      syncLobbyUI();
    });
  });

  qsa('[data-lb-filter]').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.lbFilter = tab.dataset.lbFilter || 'all';
      qsa('[data-lb-filter]').forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      renderLobbyLeaderboard();
      refreshGlobalLeaderboard(state.lbFilter);
    });
  });

  qsa('[data-sfx-toggle]').forEach((btn) => {
    btn.addEventListener('click', toggleAudioMuted);
  });

  els.startBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.incomingChallenge = null;
      startMatch({ variant: state.variant, mode: state.mode, difficulty: state.difficulty });
    });
  });

  els.challengeAccept?.addEventListener('click', () => {
    const ch = state.incomingChallenge;
    if (!ch) return;
    startMatch({ variant: ch.variant, mode: ch.mode, difficulty: ch.difficulty, challenge: ch });
  });

  els.challengeDismiss?.addEventListener('click', () => {
    state.incomingChallenge = null;
    syncLobbyUI();
  });

  els.retryQuizLoad?.addEventListener('click', () => {
    if (state.view === 'play') retryQuizLoad?.();
  });

  els.quitBtn?.addEventListener('click', () => {
    switchView('lobby');
    syncLobbyUI();
  });

  els.choices?.addEventListener('click', (event) => {
    const btn = event.target.closest('.bq-choice-btn');
    if (!btn || btn.disabled || state.phase !== 'mystery') return;
    handleAnswer(btn.dataset.choiceId, false);
  });

  els.lifelineBtn?.addEventListener('click', useFiftyFifty);
  els.nextBtn?.addEventListener('click', advanceRound);

  els.toggleComicBtn?.addEventListener('click', () => {
    state.comicStyleOn = !state.comicStyleOn;
    els.toggleComicBtn.setAttribute('aria-pressed', String(state.comicStyleOn));
    els.toggleComicBtn.textContent = state.comicStyleOn ? 'Comic Ink' : 'Classic 3D';
    stage3D?.applyStyleMode(state.comicStyleOn ? 'comic' : 'classic');
  });

  els.replayRoarBtn?.addEventListener('click', () => {
    stage3D?.playClip('Roar');
  });

  els.replayVoiceBtn?.addEventListener('click', () => {
    if (!state.currentItem) return;
    if (!sfx.isEnabled()) {
      announce('Quiz audio is muted. Toggle Audio On or press M to hear the announcer.');
      return;
    }
    voice.announceReveal(state.currentItem.name, { timedOut: false });
  });

  els.playAgainBtn?.addEventListener('click', () => {
    const ch = state.incomingChallenge;
    if (ch) {
      startMatch({ variant: ch.variant, mode: ch.mode, difficulty: ch.difficulty, challenge: ch });
      return;
    }
    startMatch({
      variant: state.variant,
      mode: state.mode === 'daily' ? 'ranked' : state.mode,
      difficulty: state.difficulty,
    });
  });

  els.backLobbyBtn?.addEventListener('click', () => {
    switchView('lobby');
    syncLobbyUI();
  });

  els.copyShareBtn?.addEventListener('click', () => {
    const bundle = lastShareBundle || buildCurrentShareBundle();
    copyText(bundle.social.card, '✓ Share card copied to clipboard!', {
      title: bundle.social.redditTitle,
      url: bundle.challengeUrl,
    });
  });

  els.copyChallengeBtn?.addEventListener('click', () => {
    const bundle = lastShareBundle || buildCurrentShareBundle();
    copyText(bundle.challengeUrl, '✓ Challenge link copied! Send it to a guildmate.', {
      title: bundle.social.redditTitle,
      url: bundle.challengeUrl,
    });
  });

  els.shareDiscordBtn?.addEventListener('click', () => {
    const bundle = lastShareBundle || buildCurrentShareBundle();
    copyText(bundle.social.discordText, '✓ Discord scorecard copied! Paste straight into Discord.', {
      title: bundle.social.redditTitle,
      preferNativeShare: false,
    }, reportShareStatus);
  });

  els.shareNativeBtn?.addEventListener('click', async () => {
    const bundle = lastShareBundle || buildCurrentShareBundle();
    if (typeof navigator.share !== 'function') {
      copyText(bundle.social.card, '✓ Share card copied to clipboard!', {
        title: bundle.social.redditTitle,
        preferNativeShare: false,
      }, reportShareStatus);
      return;
    }
    try {
      await navigator.share(bundle.social.links.native);
      reportShareStatus('✓ Shared!');
    } catch (err) {
      if (err?.name !== 'AbortError') {
        reportShareStatus('Could not open device share sheet — try a platform button above.');
      }
    }
  });

  els.downloadCardBtn?.addEventListener('click', async () => {
    const bundle = lastShareBundle || buildCurrentShareBundle();
    const blob = await ensureScorecardBlob();
    if (blob && downloadBlobAsFile(blob, bundle.filename)) {
      reportShareStatus('✓ Scorecard PNG downloaded!');
    } else {
      reportShareStatus('Could not generate PNG image.');
    }
  });

  els.copyCardImgBtn?.addEventListener('click', async () => {
    const ok = await copyImageBlobToClipboard(ensureScorecardBlob());
    reportShareStatus(ok
      ? '✓ Scorecard image copied! Paste directly into Discord, X, or Slack.'
      : 'Image copy blocked by browser — try Download Card PNG.');
  });

  els.shareCardImgBtn?.addEventListener('click', async () => {
    const bundle = lastShareBundle || buildCurrentShareBundle();
    const blob = await ensureScorecardBlob();
    if (!blob || typeof File !== 'function') {
      reportShareStatus('Could not prepare scorecard image.');
      return;
    }
    const file = new File([blob], bundle.filename, { type: 'image/png' });
    const outcome = await shareImageFileNatively({
      file,
      title: bundle.social.redditTitle,
      text: bundle.social.links.native.text,
      url: bundle.challengeUrl,
    });
    if (outcome === 'shared') {
      reportShareStatus('✓ Scorecard image shared!');
    } else if (outcome !== 'cancelled') {
      downloadBlobAsFile(blob, bundle.filename);
      reportShareStatus('✓ Scorecard PNG downloaded!');
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target?.isContentEditable || event.target?.matches('input, textarea, select')) return;

    const key = event.key.toLowerCase();
    if (key === 'm') {
      event.preventDefault();
      toggleAudioMuted();
      return;
    }

    if (state.view !== 'play') return;
    if (state.phase === 'mystery') {
      const idxMap = { a: 0, '1': 0, b: 1, '2': 1, c: 2, '3': 2, d: 3, '4': 3 };
      if (Object.hasOwn(idxMap, key)) {
        const btns = qsa('.bq-choice-btn');
        const targetBtn = btns[idxMap[key]];
        if (targetBtn && !targetBtn.disabled) {
          event.preventDefault();
          handleAnswer(targetBtn.dataset.choiceId, false);
        }
      } else if (key === '5' && els.lifelineBtn && !els.lifelineBtn.hidden && !els.lifelineBtn.disabled) {
        event.preventDefault();
        useFiftyFifty();
      }
    } else if (state.phase === 'reveal' && (key === 'enter' || key === ' ')) {
      if (event.target?.closest('a, button')) return;
      event.preventDefault();
      advanceRound();
    }
  });

  syncSfxButtons();
  syncLobbyUI();
  refreshGlobalLeaderboard(state.lbFilter);
  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    if (state.view !== 'play' || !stage3D) return;
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      applyQuizCameraFraming(state.phase);
    });
  });
  if (state.variant === 'world-boss' || state.variant === 'battle-pet') {
    ensureVariantPool(state.variant).then(() => syncLobbyUI());
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBossQuiz);
  } else {
    initBossQuiz();
  }
}
