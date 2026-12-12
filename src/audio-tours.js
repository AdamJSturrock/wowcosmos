import { audioTourCategories, audioTourCategoryLabel, audioTours, voiceForTour } from './audio-tours-data.js';
import { audioTourTimings } from './audio-tours-timings.js';
import { recommendedBooksForTour, resolveCompanionBook, resolveStageCue } from './audio-tour-stage.js';
import { escape } from './cartography.js';
import { getLocale, localeFlagSvg, localizePath, t, tr } from './i18n.js';
import { audibleListing, storeDigitalPath, tourPath, toursPath } from './library-paths.js';

function formatTpl(key, fallback, vars, locale = getLocale()) {
  const result = locale && locale !== 'en' ? t(key, vars, locale) : key;
  if (result !== key) return result;
  if (!vars) return fallback;
  return fallback.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) => (
    Object.hasOwn(vars, name) && vars[name] != null ? String(vars[name]) : match
  ));
}

const RESUME_KEY = 'wowcosmos-audio-resume-v1';
const MUSIC_KEY = 'wowcosmos-audio-music-v1';
const ART_KEY = 'wowcosmos-audio-art-v1';
const VOLUME_KEY = 'wowcosmos-audio-volume-v1';
const AUTO_NEXT_TOUR_KEY = 'wowcosmos-audio-auto-next-tour-v1';
const OVERVIEW_REGIONS = new Set([
  'argus', 'outland', 'draenor', 'northrend', 'pandaria', 'broken-isles',
  'kul-tiras', 'zandalar', 'shadowlands', 'dragon-isles', 'khaz-algar', 'quelthalas',
]);

function routeRegionId(route) {
  if (typeof route !== 'string') return '';
  const match = /^#(?:retail|classic|forever)\/(?:era\/[^/]+\/)?([^/]+)/.exec(route);
  return match ? match[1] : '';
}

function autoOverviewRoute(stop, prevStop) {
  if (stop?.overviewRoute) return stop.overviewRoute;
  const route = stop?.route || '';
  const match = /^(#(?:retail|classic|forever)\/([^/]+))\/.+/.exec(route);
  if (!match) return null;
  const [, parentRoute, regionId] = match;
  if (!OVERVIEW_REGIONS.has(regionId)) return null;
  const prevRegion = routeRegionId(prevStop?.route);
  if (prevRegion === regionId) return null;
  return parentRoute;
}
const SPEED_OPTIONS = [1, 1.25, 1.5];
const THEME_INTRO_VOL = 0.5;
const THEME_BED_VOL = 0.13;
const THEME_TRANSITION_VOL = 0.34;

function loadSavedVolume() {
  try {
    const raw = localStorage.getItem(VOLUME_KEY);
    if (raw == null || raw === '') return 1;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : 1;
  } catch {
    return 1;
  }
}

export function captionSegments(text, timingKey = null) {
  const sentences = text.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean) || [text];
  const exact = timingKey ? audioTourTimings[timingKey]?.ranges : null;
  if (Array.isArray(exact) && exact.length === sentences.length) {
    return sentences.map((sentence, idx) => ({
      text: sentence,
      start: exact[idx][0],
      end: exact[idx][1],
    }));
  }
  const total = sentences.reduce((sum, s) => sum + s.length, 0) || 1;
  let cursor = 0;
  return sentences.map(sentence => {
    const start = cursor / total;
    cursor += sentence.length;
    const end = cursor / total;
    return { text: sentence, start, end };
  });
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function loadResumeMap() {
  try {
    const raw = JSON.parse(localStorage.getItem(RESUME_KEY));
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter(([, index]) => Number.isInteger(index) && index >= 0));
  } catch {
    return {};
  }
}

function saveResumeChapter(map, tourId, index) {
  // Another atlas tab may have played a different tour since this player opened.
  Object.assign(map, loadResumeMap(), { [tourId]: index });
  try {
    localStorage.setItem(RESUME_KEY, JSON.stringify(map));
  } catch {
    /* Keep session playable without storage. */
  }
}

const CATEGORY_PLAYLIST_ORDER = {
  'expansion-story': 0,
  'character-saga': 1,
  'world-chronicle': 2,
};

const WORLD_CHRONICLE_ORDER = [
  'titan-pantheon-facilities',
  'elemental-lords-planes',
  'old-gods-black-empire',
  'cosmic-void',
  'sargeras-burning-crusade',
  'great-dark-beyond',
  'ancient-kalimdor',
  'war-of-the-three-hammers',
  'stormwind-first-war',
  'fall-of-lordaeron',
  'shattered-outland',
  'northrend-frozen-roof',
  'pandaria-mists',
  'broken-isles-legion',
  'great-sea-empires',
  'realms-of-death-and-elements',
  'dragon-isles-awakening',
  'khaz-algar-worldsoul',
];

export function cueTriggerRatio(cue, segs) {
  const seg = segs?.[cue?.sentence];
  if (!seg) return null;
  let trigger = seg.start;
  if (typeof cue.offset === 'number' && Number.isFinite(cue.offset)) {
    trigger = seg.start + (seg.end - seg.start) * Math.max(0, Math.min(1, cue.offset));
  } else if (typeof cue.match === 'string' && cue.match) {
    const pos = seg.text.toLowerCase().indexOf(cue.match.toLowerCase());
    if (pos > 0 && seg.text.length > 0) {
      trigger = seg.start + (seg.end - seg.start) * (pos / seg.text.length);
    }
  }
  return trigger;
}

export function resolveStopRouteCue(stop, segs, ratio) {
  const cues = stop?.routeCues;
  if (!Array.isArray(cues) || !cues.length || !Array.isArray(segs) || !segs.length) {
    return { route: stop?.route || '', placeName: stop?.placeName || '', cueIndex: -1 };
  }
  let matchedIndex = -1;
  for (let i = 0; i < cues.length; i++) {
    const trigger = cueTriggerRatio(cues[i], segs);
    if (trigger == null) continue;
    if (ratio >= trigger) {
      matchedIndex = i;
    }
  }
  if (matchedIndex >= 0) {
    const cue = cues[matchedIndex];
    return {
      route: cue.route,
      placeName: cue.placeName || stop.placeName || '',
      cueIndex: matchedIndex,
    };
  }
  return { route: stop.route, placeName: stop.placeName || '', cueIndex: -1 };
}

export function resolveStopBossCue(stop, segs, ratio) {
  const cues = stop?.bossCues;
  if (!Array.isArray(cues) || !cues.length || !Array.isArray(segs) || !segs.length) {
    return null;
  }
  let matchedIndex = 0;
  for (let i = 0; i < cues.length; i++) {
    const trigger = cueTriggerRatio(cues[i], segs);
    if (trigger == null) continue;
    if (ratio >= trigger) {
      matchedIndex = i;
    }
  }
  const cue = cues[matchedIndex];
  return {
    boss: cue.boss ?? null,
    floor: Number.isInteger(cue.floor) ? cue.floor : (stop.floor ?? null),
    route: cue.route || stop.route || '',
    art: cue.art || null,
    cueIndex: matchedIndex,
  };
}

export function orderedAudioTours(tours = audioTours) {
  const chronicleRank = new Map(WORLD_CHRONICLE_ORDER.map((id, idx) => [id, idx]));
  return tours
    .map((tour, idx) => ({ tour, idx }))
    .sort((a, b) => {
      const catA = CATEGORY_PLAYLIST_ORDER[a.tour.category] ?? 3;
      const catB = CATEGORY_PLAYLIST_ORDER[b.tour.category] ?? 3;
      if (catA !== catB) return catA - catB;
      if (a.tour.category === 'world-chronicle') {
        const rankA = chronicleRank.has(a.tour.id) ? chronicleRank.get(a.tour.id) : 1000 + a.idx;
        const rankB = chronicleRank.has(b.tour.id) ? chronicleRank.get(b.tour.id) : 1000 + b.idx;
        if (rankA !== rankB) return rankA - rankB;
      }
      return a.idx - b.idx;
    })
    .map(item => item.tour);
}

export function recommendNextTours(
  currentTourId,
  tours = audioTours,
  progressFor = () => ({ heard: 0, total: 1, complete: false }),
  playedTourIds = new Set(),
) {
  const playlist = orderedAudioTours(tours);
  const currentIdx = playlist.findIndex(item => item.id === currentTourId);
  const forwardQueue = currentIdx >= 0
    ? [...playlist.slice(currentIdx + 1), ...playlist.slice(0, currentIdx)]
    : playlist.filter(item => item.id !== currentTourId);

  if (!forwardQueue.length) return [];

  const played = playedTourIds instanceof Set ? playedTourIds : new Set(playedTourIds || []);
  const entries = forwardQueue.map((tour, queueIdx) => {
    const prog = progressFor(tour) || { heard: 0, total: tour.stops?.length || 1, complete: false };
    const inProgress = prog.heard > 0 && !prog.complete;
    const isPlayed = played.has(tour.id);
    return { tour, prog, inProgress, isPlayed, queueIdx };
  });

  const toPick = entry => ({
    kind: entry.inProgress ? 'continue' : 'next',
    tour: entry.tour,
    prog: entry.prog,
  });

  const first = entries.find(e => !e.isPlayed && !e.prog.complete)
    || entries.find(e => !e.isPlayed)
    || entries[0];

  const picks = [toPick(first)];

  const afterFirst = [
    ...entries.slice(first.queueIdx + 1),
    ...entries.slice(0, first.queueIdx),
  ];
  const second = afterFirst.find(e => !e.isPlayed && !e.prog.complete)
    || afterFirst.find(e => !e.isPlayed)
    || afterFirst[0];

  if (second) picks.push(toPick(second));
  return picks;
}

export function createAudioTours({ panel, openButtons = [], beacon, mapShell, stage, resolvePlaceArt, navigateStop, onPlayingChange, onStopHeard, isStopHeard, onTourStateChange, onStopProgress, onTourAnalytics }) {
  const audio = new Audio();
  audio.preload = 'metadata';
  const themeAudio = new Audio();
  themeAudio.loop = true;
  themeAudio.preload = 'metadata';
  // iOS/iPadOS Safari keeps HTMLMediaElement.volume read-only at 1.0.
  const volumeReadOnly = (() => {
    try {
      const prev = themeAudio.volume;
      themeAudio.volume = 0.5;
      const stuck = themeAudio.volume === 1;
      themeAudio.volume = prev;
      return stuck;
    } catch {
      return false;
    }
  })();
  if (volumeReadOnly && panel?.dataset) {
    panel.dataset.volumeReadonly = 'true';
  }
  let themeAudioCtx = null;
  let themeGainNode = null;
  let themeGainFailed = false;

  function ensureThemeGain() {
    if (!volumeReadOnly || themeGainFailed) return null;
    if (themeGainNode) {
      if (themeAudioCtx?.state === 'suspended' || themeAudioCtx?.state === 'interrupted') {
        themeAudioCtx.resume?.().catch(() => {});
      }
      return themeGainNode;
    }
    const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioCtx) {
      themeGainFailed = true;
      return null;
    }
    try {
      if (globalThis.navigator?.audioSession && 'type' in globalThis.navigator.audioSession) {
        globalThis.navigator.audioSession.type = 'playback';
      }
      themeAudioCtx = new AudioCtx();
      const source = themeAudioCtx.createMediaElementSource(themeAudio);
      themeGainNode = themeAudioCtx.createGain();
      source.connect(themeGainNode);
      themeGainNode.connect(themeAudioCtx.destination);
      if (themeAudioCtx.state === 'suspended' || themeAudioCtx.state === 'interrupted') {
        themeAudioCtx.resume?.().catch(() => {});
      }
      return themeGainNode;
    } catch {
      themeGainFailed = true;
      return null;
    }
  }

  let open = false;
  let opener = null;
  let activeCategory = 'all';
  let activeTour = null;
  let detailsExpanded = false;
  let controlsExpanded = false;
  let stopIndex = 0;
  let segments = [];
  let autoAdvance = true;
  let scrubbing = false;
  let speedIndex = 0;
  let statusMessage = '';
  let musicEnabled = (() => {
    try { return localStorage.getItem(MUSIC_KEY) !== 'off'; } catch { return true; }
  })();
  let artEnabled = (() => {
    try { return localStorage.getItem(ART_KEY) !== 'off'; } catch { return true; }
  })();
  let cachedStopArt = null;
  let cachedStopArtKey = '';
  let shownTourArtSrcs = new Set();
  let shownArtTourId = '';
  let currentStopArtCue = null;
  let currentStopArtKey = '';
  let lastStageRatio = -1;
  let lastStageEvalKey = '';
  let volume = loadSavedVolume();
  let lastNonZeroVolume = volume > 0 ? volume : 1;
  let themeBaseVolume = 0;
  let musicPhase = 'idle'; // 'idle' | 'intro' | 'bed' | 'transition' | 'outro'
  let phaseTimer = 0;
  let titleCardGuardTimer = 0;
  let stallGuardTimer = 0;
  let primingNarration = false;
  let playbackRequest = 0;
  let audioLoadFailed = false;
  let loadedChapter = null;
  let fadeRaf = 0;
  let autoNextTour = false;
  try { autoNextTour = localStorage.getItem(AUTO_NEXT_TOUR_KEY) === 'on'; } catch { /* ignore */ }
  let pendingZoneDive = null;
  let activeStopRoute = '';
  let activeRouteCueIndex = -1;
  let activeBossCueIndex = -1;
  let activeStopFloor = null;
  let activeStopBoss = undefined;
  let launchedFromDeepLink = false;
  let autoNextCountdownTimer = 0;
  const playedTourIds = new Set();
  const resumeMap = loadResumeMap();

  const pickerView = panel.querySelector('.audio-tours-picker');
  const playerView = panel.querySelector('.audio-tours-player');
  const tabsEl = panel.querySelector('.audio-tours-tabs');
  const tourList = panel.querySelector('.audio-tours-list');
  const voiceCredit = panel.querySelector('.audio-tours-voice');
  const titleEl = panel.querySelector('.audio-tour-title');
  const narratorEl = panel.querySelector('.audio-tour-narrator');
  const progressLabel = panel.querySelector('.audio-tour-progress');
  const stopEraEl = panel.querySelector('.audio-tour-stop-era');
  const stopTitleEl = panel.querySelector('.audio-tour-stop-title');
  const stopPlaceEl = panel.querySelector('.audio-tour-stop-place');
  const stopsStrip = panel.querySelector('.audio-tour-stops');
  const captionsEl = panel.querySelector('.audio-tour-captions');
  const backBtn = panel.querySelector('[data-audio-tour="back"]');
  const prevBtn = panel.querySelector('[data-audio-tour="prev"]');
  const playBtn = panel.querySelector('[data-audio-tour="play"]');
  const nextBtn = panel.querySelector('[data-audio-tour="next"]');
  const speedBtn = panel.querySelector('[data-audio-tour="speed"]');
  const musicBtn = panel.querySelector('[data-audio-tour="toggle-music"]');
  const autoBtn = panel.querySelector('[data-audio-tour="toggle-auto"]');
  const autoNextBtn = panel.querySelector('[data-audio-tour="toggle-auto-next"]');
  const muteBtn = panel.querySelector('[data-audio-tour="toggle-mute"]');
  const volumeSlider = panel.querySelector('.audio-tour-volume');
  const volumeValueEl = panel.querySelector('.audio-tour-volume-value');
  const expandBtn = panel.querySelector('[data-audio-tour="toggle-details"]');
  const detailsEl = panel.querySelector('.audio-tour-details');
  const controlsToggleBtn = panel.querySelector('[data-audio-tour="toggle-controls"]');
  const advancedControlsEl = panel.querySelector('.audio-tour-advanced');
  const upNextEl = panel.querySelector('.audio-tour-upnext');

  function setTooltip(trigger, label, shortcut = '') {
    if (!trigger) return;
    const tipId = trigger.getAttribute?.('interestfor');
    if (tipId && typeof document !== 'undefined' && document.getElementById) {
      const tip = document.getElementById(tipId);
      const body = tip?.querySelector?.('.audio-tour-tooltip-body') || tip;
      if (body) {
        body.innerHTML = shortcut
          ? `${escape(label)} <kbd>${escape(shortcut)}</kbd>`
          : escape(label);
      }
    }
  }

  function initPlayerTooltips() {
    if (typeof document === 'undefined' || typeof panel.querySelectorAll !== 'function') return;
    const triggers = [...panel.querySelectorAll('[interestfor]')];
    if (!triggers.length) return;

    const hasNativeInterest = typeof HTMLButtonElement !== 'undefined'
      && 'interestForElement' in HTMLButtonElement.prototype;
    const hasNativePopover = typeof HTMLElement !== 'undefined'
      && Object.hasOwn(HTMLElement.prototype, 'popover');
    const hasNativeHint = (() => {
      if (!hasNativePopover || !document.createElement) return false;
      const probe = document.createElement('div');
      probe.popover = 'hint';
      return probe.popover === 'hint';
    })();
    const hasAnchorPos = Boolean(globalThis.CSS?.supports?.('position-area: block-start'));

    // Wire upfront ARIA semantics per modern-web-guidance (skip redundant description if identical to name).
    for (const trigger of triggers) {
      const tipId = trigger.getAttribute('interestfor');
      const tip = tipId ? document.getElementById(tipId) : null;
      if (!tip || tip.getAttribute('popover') !== 'hint') continue;
      const tipText = (tip.textContent || '').replace(/\s+/g, ' ').trim();
      const triggerName = (trigger.getAttribute('aria-label') || trigger.textContent || '').replace(/\s+/g, ' ').trim();
      if (tipText && tipText !== triggerName) {
        if (!tip.hasAttribute('role')) tip.setAttribute('role', 'tooltip');
        if (!trigger.hasAttribute('aria-describedby') && !trigger.hasAttribute('aria-labelledby')) {
          trigger.setAttribute('aria-describedby', tipId);
        }
      }
      // When native popover="hint" is unavailable (e.g., Safari), avoid falling into stuck manual state on clicks.
      if (hasNativePopover && !hasNativeHint && !hasNativeInterest) {
        tip.setAttribute('popover', 'manual');
      }
    }

    if (hasNativeInterest && hasAnchorPos) return;

    // Lightweight, zero-dependency WCAG 1.4.13 fallback for Safari & Firefox (top-layer popover + hoverable + Esc-dismissible).
    let activeTip = null;
    let activeTrigger = null;
    let showTimer = 0;
    let hideTimer = 0;

    function positionTip(trigger, tip) {
      if (hasAnchorPos) return;
      const rect = trigger.getBoundingClientRect();
      tip.style.left = '0px';
      tip.style.top = '0px';
      const tipRect = tip.getBoundingClientRect();
      const vw = globalThis.innerWidth || 1024;
      const gap = 8;
      let top = rect.top - tipRect.height - gap;
      let flipped = false;
      if (top < 8) {
        top = rect.bottom + gap;
        flipped = true;
      }
      const centeredLeft = rect.left + (rect.width - tipRect.width) / 2;
      const clampedLeft = Math.max(8, Math.min(vw - tipRect.width - 8, centeredLeft));
      tip.style.left = `${Math.round(clampedLeft)}px`;
      tip.style.top = `${Math.round(top)}px`;
      tip.dataset.flipped = String(flipped);
    }

    function closeActiveTip() {
      if (showTimer) { clearTimeout(showTimer); showTimer = 0; }
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; }
      if (!activeTip) return;
      try {
        if (hasNativePopover && activeTip.matches?.(':popover-open')) activeTip.hidePopover();
      } catch { /* ignore */ }
      activeTip.classList.remove('is-open');
      activeTip = null;
      activeTrigger = null;
    }

    function openTip(trigger, tip, delay = 140) {
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; }
      if (activeTip === tip) return;
      if (showTimer) { clearTimeout(showTimer); showTimer = 0; }
      const effectiveDelay = activeTip ? 0 : delay;
      const reveal = () => {
        showTimer = 0;
        if (activeTip && activeTip !== tip) closeActiveTip();
        activeTip = tip;
        activeTrigger = trigger;
        try {
          if (hasNativePopover && !tip.matches?.(':popover-open')) tip.showPopover();
        } catch { /* ignore */ }
        tip.classList.add('is-open');
        positionTip(trigger, tip);
      };
      if (effectiveDelay <= 0) reveal();
      else showTimer = setTimeout(reveal, effectiveDelay);
    }

    function scheduleClose() {
      if (showTimer) { clearTimeout(showTimer); showTimer = 0; }
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(closeActiveTip, 120);
    }

    for (const trigger of triggers) {
      const tipId = trigger.getAttribute('interestfor');
      const tip = tipId ? document.getElementById(tipId) : null;
      if (!tip) continue;
      trigger.addEventListener('pointerenter', e => {
        if (e.pointerType === 'touch') return;
        openTip(trigger, tip, 160);
      });
      trigger.addEventListener('pointerleave', scheduleClose);
      trigger.addEventListener('focus', () => openTip(trigger, tip, 0));
      trigger.addEventListener('blur', scheduleClose);
      trigger.addEventListener('click', () => {
        // Re-sync position/text after click toggle without stranding stale tooltips
        if (activeTip === tip) requestAnimationFrame(() => positionTip(trigger, tip));
      });
      tip.addEventListener('pointerenter', () => {
        if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; }
      });
      tip.addEventListener('pointerleave', scheduleClose);
    }

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && activeTip) {
        event.stopPropagation();
        closeActiveTip();
      }
    }, true);
  }

  initPlayerTooltips();

  function setThemeBaseVolume(level) {
    themeBaseVolume = Math.max(0, Math.min(1, Number.isFinite(level) ? level : 0));
    const effective = Math.max(0, Math.min(1, themeBaseVolume * volume));
    if (volumeReadOnly && themeGainNode) {
      themeGainNode.gain.value = effective;
    }
    themeAudio.volume = effective;
  }

  function applyVolume(next, { persist = true } = {}) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(next) ? next : 1));
    volume = clamped;
    if (volume > 0) lastNonZeroVolume = volume;
    audio.volume = volume;
    audio.muted = primingNarration || volume === 0;
    const effectiveTheme = Math.max(0, Math.min(1, themeBaseVolume * volume));
    if (volumeReadOnly && themeGainNode) {
      themeGainNode.gain.value = effectiveTheme;
    }
    themeAudio.volume = effectiveTheme;
    themeAudio.muted = volume === 0;

    const pct = Math.round(volume * 100);
    const muted = pct === 0;
    const locale = getLocale();
    if (volumeSlider) {
      volumeSlider.value = String(pct);
      volumeSlider.setAttribute('aria-valuetext', muted ? tr('Muted', locale) : `${pct}%`);
      volumeSlider.style.setProperty('--attr-min', volumeSlider.min || '0');
      volumeSlider.style.setProperty('--attr-max', volumeSlider.max || '100');
      volumeSlider.style.setProperty('--control-value', String(pct));
    }
    if (volumeValueEl) volumeValueEl.textContent = `${pct}%`;
    if (muteBtn) {
      muteBtn.dataset.muted = String(muted);
      muteBtn.setAttribute('aria-pressed', String(muted));
      muteBtn.setAttribute('aria-label', tr(muted ? 'Unmute audio tour' : 'Mute audio tour', locale));
      setTooltip(muteBtn, tr(muted ? 'Unmute audio' : 'Mute audio', locale));
    }
    if (persist) {
      try { localStorage.setItem(VOLUME_KEY, String(volume)); } catch { /* ignore */ }
    }
  }

  function clearTitleCardGuard() {
    if (titleCardGuardTimer) {
      clearTimeout(titleCardGuardTimer);
      titleCardGuardTimer = 0;
    }
  }

  function clearStallGuard() {
    if (stallGuardTimer) {
      clearTimeout(stallGuardTimer);
      stallGuardTimer = 0;
    }
  }

  function clearAutoNextCountdown() {
    if (autoNextCountdownTimer) {
      clearTimeout(autoNextCountdownTimer);
      autoNextCountdownTimer = 0;
    }
  }

  function cancelMusicTimers() {
    if (phaseTimer) {
      clearTimeout(phaseTimer);
      phaseTimer = 0;
    }
    clearAutoNextCountdown();
    clearTitleCardGuard();
    clearStallGuard();
    if (fadeRaf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = 0;
    }
  }

  function fadeThemeVolume(target, durationMs, onDone) {
    if (fadeRaf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = 0;
    }
    const startVol = Number.isFinite(themeBaseVolume) ? themeBaseVolume : 0;
    const clampedTarget = Math.max(0, Math.min(1, target));
    if (durationMs <= 0 || Math.abs(clampedTarget - startVol) < 0.005 || typeof requestAnimationFrame !== 'function') {
      setThemeBaseVolume(clampedTarget);
      onDone?.();
      return;
    }
    const startAt = performance.now();
    const step = now => {
      const t = Math.min(1, (now - startAt) / durationMs);
      const eased = t * (2 - t);
      setThemeBaseVolume(startVol + (clampedTarget - startVol) * eased);
      if (t < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = 0;
        onDone?.();
      }
    };
    fadeRaf = requestAnimationFrame(step);
  }

  function stopTheme({ reset = false } = {}) {
    cancelMusicTimers();
    musicPhase = 'idle';
    themeAudio.pause();
    setThemeBaseVolume(0);
    if (reset && themeAudio.src) {
      try { themeAudio.currentTime = 0; } catch { /* ignore */ }
    }
  }

  function ensureThemeLoaded(tour) {
    const themeSrc = tour?.theme || '';
    if (!themeSrc) {
      stopTheme({ reset: true });
      themeAudio.removeAttribute('src');
      return false;
    }
    const resolved = new URL(themeSrc, globalThis.location?.href || 'https://wowcosmos.com/').href;
    if (themeAudio.src !== resolved) {
      themeAudio.pause();
      themeAudio.src = themeSrc;
      themeAudio.currentTime = 0;
      setThemeBaseVolume(0);
    }
    return true;
  }

  function updateMusicButton() {
    if (!musicBtn) return;
    const locale = getLocale();
    const hasTheme = Boolean(activeTour?.theme);
    musicBtn.hidden = !hasTheme;
    musicBtn.setAttribute('aria-pressed', String(musicEnabled));
    setTooltip(musicBtn, tr(musicEnabled ? 'Theme music: On' : 'Theme music: Off', locale), 'M');
  }

  function updateAutoButtons() {
    const locale = getLocale();
    if (autoBtn) {
      autoBtn.setAttribute('aria-pressed', String(autoAdvance));
      setTooltip(autoBtn, tr(autoAdvance ? 'Auto-advance chapters: On' : 'Auto-advance chapters: Off', locale));
    }
    if (autoNextBtn) {
      autoNextBtn.setAttribute('aria-pressed', String(autoNextTour));
      setTooltip(autoNextBtn, tr(autoNextTour ? 'Auto-play next tour: On' : 'Auto-play next tour: Off', locale));
    }
    if (backBtn) {
      setTooltip(backBtn, tr(launchedFromDeepLink ? 'Back to Audio Tours page' : 'Switch audio tour', locale));
    }
    if (speedBtn) {
      const rate = `${SPEED_OPTIONS[speedIndex]}×`;
      const template = tr('Narration speed: {rate} (click to cycle)', locale);
      setTooltip(speedBtn, template.replace('{rate}', rate));
    }
  }

  function syncStageVisual({ ratio = 0, sentence = '', bossCue = undefined, force = false } = {}) {
    if (!stage) return;
    const stop = currentStop();
    if (!open || !activeTour || !stop) {
      lastStageEvalKey = '';
      stage.hide();
      stage.hideTitleCard?.();
      stage.setBook?.(null);
      return;
    }
    const book = resolveCompanionBook({ tour: activeTour, stopIndex, sentence, locale: getLocale() });
    stage.setBook?.(book);
    if (musicPhase === 'intro') {
      lastStageEvalKey = '';
      stage.hide();
      return;
    }
    // Keep the opening title sequence visible through the spoken title sentence on Chapter 1, then fade cleanly to reveal the map.
    if (stopIndex === 0 && ratio > 0.085) {
      stage.hideTitleCard?.();
    } else if (stopIndex > 0) {
      stage.hideTitleCard?.();
    }
    if (!artEnabled || musicPhase === 'transition') {
      lastStageEvalKey = '';
      stage.hide();
      return;
    }
    if (audio.paused && musicPhase !== 'outro' && !force) {
      stage.setPaused?.(true);
      return;
    }
    stage.setPaused?.(audio.paused && musicPhase !== 'outro');
    // Keep the feathered concept art hidden while the full-screen Chapter 1 title sequence is up.
    if (stopIndex === 0 && ratio < 0.085 && !force) {
      lastStageEvalKey = '';
      stage.hide();
      return;
    }
    const artKey = `${activeTour.id}/${stop.id}`;
    if (activeTour.id !== shownArtTourId) {
      shownArtTourId = activeTour.id;
      shownTourArtSrcs = new Set();
      currentStopArtCue = null;
      currentStopArtKey = '';
      lastStageRatio = -1;
      lastStageEvalKey = '';
    }
    if (artKey !== cachedStopArtKey) {
      cachedStopArtKey = artKey;
      cachedStopArt = resolvePlaceArt?.(stop, activeTour) || null;
    }
    const scrubbedBack = lastStageRatio >= 0 && ratio + 0.04 < lastStageRatio;
    if (artKey !== currentStopArtKey || force || scrubbedBack) {
      currentStopArtKey = artKey;
      currentStopArtCue = null;
      lastStageEvalKey = '';
    }
    lastStageRatio = ratio;
    const isRaidChronicle = activeTour.category === 'raid-chronicle';
    const evalKey = isRaidChronicle ? '' : `${artKey}|${ratio < 0.22 ? 0 : 1}|${sentence}`;
    if (!force && evalKey && evalKey === lastStageEvalKey && currentStopArtCue) {
      return;
    }
    const resolvedBossCue = bossCue !== undefined
      ? bossCue
      : (stop.bossCues?.length ? resolveStopBossCue(stop, segments, ratio) : undefined);
    const cue = resolveStageCue({
      tour: activeTour,
      stop,
      stopIndex,
      sentence,
      ratio,
      placeMediaFrame: cachedStopArt,
      bossCue: resolvedBossCue,
      seenSrcs: shownTourArtSrcs,
      currentCue: currentStopArtCue,
    });
    if (cue?.src) {
      currentStopArtCue = cue;
      shownTourArtSrcs.add(cue.src);
      lastStageEvalKey = evalKey;
    }
    stage.show(cue, { force });
  }
  const scrubber = panel.querySelector('.audio-tour-scrubber');
  const currentTimeEl = panel.querySelector('.audio-tour-current');
  const durationEl = panel.querySelector('.audio-tour-duration');
  const autoAdvanceInput = panel.querySelector('.audio-tour-auto input');
  const autoNextTourInput = panel.querySelector('[data-audio-tour="auto-next-tour"]');
  if (autoNextTourInput) autoNextTourInput.checked = autoNextTour;
  const statusEl = panel.querySelector('.audio-tour-status');

  if (voiceCredit) {
    const locale = getLocale();
    voiceCredit.textContent = formatTpl(
      'audio.voiceCredit',
      '{count} narrated tours · Expansion Stories, Character Sagas & World Chronicles',
      { count: audioTours.length },
      locale,
    );
  }

  function tourProgress(tour) {
    const heard = tour.stops.reduce((sum, s) => sum + (isStopHeard?.(tour.id, s.id) ? 1 : 0), 0);
    return { heard, total: tour.stops.length, complete: heard >= tour.stops.length };
  }

  function renderTabs() {
    if (!tabsEl) return;
    tabsEl.setAttribute('role', 'group');
    const locale = getLocale();
    tabsEl.innerHTML = audioTourCategories.map(cat => {
      const count = cat.id === 'all'
        ? audioTours.length
        : audioTours.filter(item => item.category === cat.id).length;
      const selected = activeCategory === cat.id;
      return `
        <button type="button" class="audio-tours-tab"
          data-audio-category="${escape(cat.id)}"
          aria-pressed="${selected ? 'true' : 'false'}">
          ${escape(tr(cat.label, locale))} <span>${count}</span>
        </button>
      `;
    }).join('');
  }

  function renderPicker() {
    const locale = getLocale();
    Object.assign(resumeMap, loadResumeMap());
    renderTabs();
    const visible = activeCategory === 'all'
      ? audioTours
      : audioTours.filter(item => item.category === activeCategory);

    tourList.innerHTML = visible.map(tour => {
      const voice = voiceForTour(tour);
      const prog = tourProgress(tour);
      const savedIdx = Number.isInteger(resumeMap[tour.id]) ? resumeMap[tour.id] : 0;
      const isSaga = tour.category === 'character-saga';
      const isExpansion = tour.category === 'expansion-story';
      const isRaid = tour.category === 'raid-chronicle';
      const usesChapters = isSaga || isExpansion || isRaid;
      const categoryBadge = audioTourCategoryLabel(tour.category);
      const startVerb = isExpansion ? 'Start story' : isSaga ? 'Start saga' : 'Start tour';
      const ctaLabel = prog.complete
        ? tr('Replay tour', locale)
        : savedIdx > 0 && savedIdx < tour.stops.length
          ? formatTpl(usesChapters ? 'audio.resumeChapter' : 'audio.resumeStop', `Resume ${usesChapters ? 'ch.' : 'stop'} {n}`, { n: savedIdx + 1 }, locale)
          : tr(startVerb, locale);
      const progressText = prog.complete
        ? tr('✓ Complete', locale)
        : formatTpl('audio.heardProgress', '{heard} / {total} heard', { heard: prog.heard, total: prog.total }, locale);
      const scottishSuffix = voice.accent?.includes('Scottish') ? ` · ${tr('Scottish', locale)}` : '';

      return `
        <li class="audio-tour-card${prog.complete ? ' is-complete' : ''}">
          <div class="audio-tour-card-head">
            <span class="audio-tour-kind">${escape(tr(categoryBadge, locale))}</span>
            <span class="audio-tour-meta">${escape(tr(tour.durationLabel, locale))}</span>
          </div>
          <h3>${escape(tr(tour.title, locale))}</h3>
          <p class="audio-tour-card-region">${escape(tr(tour.regionLabel, locale))}</p>
          <p>${escape(tr(tour.summary, locale))}</p>
          <div class="audio-tour-card-foot">
            <button type="button" class="audio-tour-start" data-start-tour="${escape(tour.id)}">
              <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M4.5 2.75 13 8l-8.5 5.25Z"/></svg>
              ${escape(ctaLabel)}
            </button>
            <div class="audio-tour-card-badges">
              <span class="audio-tour-lang-pill" title="${escape(tr('English audio', locale))}">${localeFlagSvg('en')}<span>${escape(tr('English audio', locale))}</span></span>
              <span class="audio-tour-narrator-pill">${escape(voice.shortName)}${escape(scottishSuffix)}</span>
              <span class="audio-tour-progress-pill${prog.complete ? ' is-complete' : ''}">
                ${escape(progressText)}
              </span>
            </div>
          </div>
        </li>
      `;
    }).join('');
  }

  renderPicker();
  applyVolume(volume, { persist: false });

  function currentStop() {
    return activeTour?.stops?.[stopIndex] || null;
  }

  function syncMapTitleClearance() {
    if (!mapShell) return;
    const mapTitle = mapShell.querySelector('.map-title');
    if (!mapTitle) {
      mapShell.style.removeProperty('--map-title-clearance');
      return;
    }
    const shellRect = mapShell.getBoundingClientRect();
    const titleRect = mapTitle.getBoundingClientRect();
    if (shellRect.height > 0 && titleRect.height > 0) {
      const clearance = Math.max(68, Math.ceil(shellRect.bottom - titleRect.top));
      mapShell.style.setProperty('--map-title-clearance', `${clearance}px`);
    } else {
      mapShell.style.setProperty('--map-title-clearance', '68px');
    }
  }

  if (mapShell && typeof ResizeObserver !== 'undefined') {
    const mapTitle = mapShell.querySelector('.map-title');
    if (mapTitle) {
      const ro = new ResizeObserver(() => syncMapTitleClearance());
      ro.observe(mapTitle);
      ro.observe(mapShell);
    }
    syncMapTitleClearance();
  }

  function updateBeacon() {
    const stop = currentStop();
    const active = Boolean(open && stop);
    // Avoid duplicating the stop/place/title banner while the player panel is already visible.
    const visible = false;
    const locale = getLocale();
    if (beacon) {
      beacon.hidden = !visible;
      if (visible) {
        beacon.querySelector('.audio-tour-beacon-step').textContent = `${stopIndex + 1} / ${activeTour.stops.length}`;
        beacon.querySelector('.audio-tour-beacon-place').textContent = tr(stop.placeName, locale);
        beacon.querySelector('.audio-tour-beacon-title').textContent = tr(stop.title, locale);
        beacon.dataset.playing = String(!audio.paused && !audio.ended);
      }
    }
    if (mapShell) {
      if (active) mapShell.dataset.audioTour = audio.paused ? 'paused' : 'playing';
      else delete mapShell.dataset.audioTour;
    }
  }

  function updateDetailsState() {
    const locale = getLocale();
    if (!activeTour) {
      panel.dataset.mode = 'picker';
      stage?.setPanelExpanded?.(false);
      return;
    }
    panel.dataset.mode = detailsExpanded ? 'expanded' : 'minified';
    panel.dataset.controlsExpanded = String(controlsExpanded);
    stage?.setPanelExpanded?.(detailsExpanded);
    if (playerView) {
      playerView.dataset.expanded = String(detailsExpanded);
      playerView.dataset.controlsExpanded = String(controlsExpanded);
    }
    if (detailsEl) detailsEl.hidden = !detailsExpanded;
    if (advancedControlsEl) advancedControlsEl.hidden = !controlsExpanded;
    if (expandBtn) {
      const scriptLabel = tr(detailsExpanded ? 'Hide script & chapters' : 'Show script & chapters', locale);
      expandBtn.setAttribute('aria-expanded', String(detailsExpanded));
      expandBtn.setAttribute('aria-label', scriptLabel);
      setTooltip(expandBtn, scriptLabel, 'S');
    }
    if (controlsToggleBtn) {
      const controlsLabel = tr(controlsExpanded ? 'Hide player controls' : 'Show player controls', locale);
      controlsToggleBtn.setAttribute('aria-expanded', String(controlsExpanded));
      controlsToggleBtn.setAttribute('aria-label', controlsLabel);
      setTooltip(controlsToggleBtn, controlsLabel, 'C');
    }
  }

  function isActivelyPlaying() {
    return (!audio.paused && !audio.ended) || musicPhase === 'intro' || musicPhase === 'transition' || musicPhase === 'outro';
  }

  function updatePlayState() {
    const playing = isActivelyPlaying();
    const playLabel = tr(playing ? 'Pause' : 'Play', getLocale());
    playBtn.dataset.playing = String(playing);
    playBtn.setAttribute('aria-pressed', String(playing));
    playBtn.setAttribute('aria-label', playLabel);
    setTooltip(playBtn, playLabel, 'Space');
    for (const btn of openButtons) btn.setAttribute('aria-expanded', String(open));
    updateBeacon();
    updateMusicButton();
    updateAutoButtons();
    stage?.setPaused?.(!playing);
    onPlayingChange?.(playing);
  }

  function updateCaptionsAndScrubber({ fromSeek = false } = {}) {
    if (!open || !activeTour) return;
    const duration = audio.duration;
    const current = audio.currentTime;
    const ratio = Number.isFinite(duration) && duration > 0 ? Math.min(1, Math.max(0, current / duration)) : 0;

    if (!scrubbing) {
      scrubber.value = String(Math.round(ratio * 1000));
    }
    currentTimeEl.textContent = formatTime(current);
    durationEl.textContent = Number.isFinite(duration) ? formatTime(duration) : '0:00';

    const spans = captionsEl.querySelectorAll('[data-segment]');
    let activeSentence = '';
    spans.forEach((span, idx) => {
      const seg = segments[idx];
      if (!seg) return;
      const isCurrent = ratio >= seg.start && (ratio < seg.end || (idx === segments.length - 1 && ratio <= 1));
      const isSpoken = ratio >= seg.end && !isCurrent;
      if (isCurrent) activeSentence = seg.text;
      span.classList.toggle('is-active', isCurrent && (current > 0 || !audio.paused));
      span.classList.toggle('is-spoken', isSpoken);
    });
    const stop = currentStop();
    if (stop && activeTour) {
      onStopProgress?.({ tour: activeTour, stop, stopIndex, progress: ratio });
    }
    if (stop?.routeCues?.length && activeTour) {
      const resolved = resolveStopRouteCue(stop, segments, ratio);
      if (resolved.route && resolved.route !== activeStopRoute) {
        activeStopRoute = resolved.route;
        activeRouteCueIndex = resolved.cueIndex;
        if (stopPlaceEl && resolved.placeName) {
          stopPlaceEl.textContent = tr(resolved.placeName, getLocale());
        }
        navigateStop?.(
          { ...stop, route: resolved.route, placeName: resolved.placeName || stop.placeName },
          activeTour,
          { prevStop: null, prevIndex: stopIndex, stopIndex, animateJourney: false, routeCue: true },
        );
      }
    }
    let resolvedBossCue = undefined;
    let bossCueChanged = false;
    if (stop?.bossCues?.length && activeTour) {
      resolvedBossCue = resolveStopBossCue(stop, segments, ratio);
      if (resolvedBossCue && (
        resolvedBossCue.cueIndex !== activeBossCueIndex
        || resolvedBossCue.floor !== activeStopFloor
        || resolvedBossCue.boss !== activeStopBoss
        || (resolvedBossCue.route && resolvedBossCue.route !== activeStopRoute)
      )) {
        bossCueChanged = true;
        activeBossCueIndex = resolvedBossCue.cueIndex;
        activeStopFloor = resolvedBossCue.floor;
        activeStopBoss = resolvedBossCue.boss;
        if (resolvedBossCue.route) activeStopRoute = resolvedBossCue.route;
        const nextFocus = resolvedBossCue.boss ? [resolvedBossCue.boss] : [];
        navigateStop?.(
          {
            ...stop,
            route: resolvedBossCue.route || stop.route,
            floor: resolvedBossCue.floor ?? stop.floor,
            bossFocus: nextFocus,
          },
          activeTour,
          { prevStop: null, prevIndex: stopIndex, stopIndex, animateJourney: false, routeCue: true, bossCue: true },
        );
      }
    }
    if ((!audio.paused && !audio.ended) || fromSeek || bossCueChanged) {
      syncStageVisual({
        ratio,
        sentence: activeSentence,
        bossCue: resolvedBossCue,
        force: fromSeek || bossCueChanged,
      });
    }
  }

  function renderPlayer() {
    const stop = currentStop();
    pickerView.hidden = Boolean(activeTour);
    playerView.hidden = !activeTour;
    updateDetailsState();
    if (!activeTour || !stop) {
      renderPicker();
      updateBeacon();
      return;
    }

    const locale = getLocale();
    const voice = voiceForTour(activeTour);
    const usesChapters = activeTour.category === 'character-saga' || activeTour.category === 'expansion-story';
    titleEl.textContent = tr(activeTour.title, locale);
    if (narratorEl) {
      const baseNarrator = formatTpl(
        'audio.narratedBy',
        'Narrated by {name} · {accent}',
        { name: voice.shortName, accent: tr(voice.accent, locale) },
        locale,
      );
      narratorEl.textContent = locale !== 'en'
        ? `${baseNarrator} · ${tr('English audio', locale)}`
        : baseNarrator;
    }
    progressLabel.textContent = formatTpl(
      usesChapters ? 'audio.chapterOf' : 'audio.stopOf',
      `${usesChapters ? 'Chapter' : 'Stop'} {current} of {total}`,
      { current: stopIndex + 1, total: activeTour.stops.length },
      locale,
    );
    if (stopEraEl) {
      stopEraEl.textContent = stop.eraLabel ? tr(stop.eraLabel, locale) : '';
      stopEraEl.hidden = !stop.eraLabel;
    }
    const activeCuePlace = activeRouteCueIndex >= 0 ? stop.routeCues?.[activeRouteCueIndex]?.placeName : null;
    stopPlaceEl.textContent = tr(activeCuePlace || stop.placeName, locale);
    stopTitleEl.textContent = tr(stop.title, locale);
    prevBtn.disabled = stopIndex <= 0;
    nextBtn.disabled = stopIndex >= activeTour.stops.length - 1;
    if (speedBtn) speedBtn.textContent = `${SPEED_OPTIONS[speedIndex]}×`;

    stopsStrip.innerHTML = activeTour.stops.map((item, idx) => {
      const heard = Boolean(isStopHeard?.(activeTour.id, item.id));
      return `
      <button type="button" class="audio-tour-step${heard ? ' is-heard' : ''}" data-stop-index="${idx}"
        aria-current="${idx === stopIndex ? 'step' : 'false'}">
        <span>${heard ? '✓' : idx + 1}</span>
        <span>${escape(tr(item.placeName, locale))}</span>
      </button>
    `;
    }).join('');

    segments = captionSegments(stop.narration, `${activeTour.id}/${stop.id}`);
    captionsEl.innerHTML = segments.map((seg, idx) =>
      `<button type="button" class="audio-caption-segment" data-segment="${idx}">${escape(seg.text)}</button>`
    ).join(' ');

    statusEl.textContent = statusMessage;
    applyVolume(volume, { persist: false });
    updateCaptionsAndScrubber();
    updatePlayState();
  }

  let autoplayUnlockCleanup = null;

  function clearAutoplayUnlock() {
    autoplayUnlockCleanup?.();
    autoplayUnlockCleanup = null;
  }

  function pauseNarration() {
    playbackRequest++;
    primingNarration = false;
    clearStallGuard();
    if (!audioLoadFailed) statusEl.textContent = statusMessage = '';
    audio.pause();
  }

  function retryNarration() {
    if (!audioLoadFailed) return;
    audioLoadFailed = false;
    const position = audio.currentTime;
    audio.load?.();
    if (position > 0) audio.currentTime = position;
  }

  function showNarrationProblem(message) {
    statusMessage = tr(message, getLocale());
    statusEl.textContent = statusMessage;
    controlsExpanded = true;
    updateDetailsState();
    updatePlayState();
  }

  function armAutoplayUnlock() {
    clearAutoplayUnlock();
    if (typeof document === 'undefined' || !document.addEventListener) return;
    const onGesture = event => {
      clearAutoplayUnlock();
      if (!open || !activeTour) return;
      if (event?.target?.closest?.('[data-audio-tour="close"], [data-audio-tour="back"], [data-audio-tour="play"]')) return;
      retryNarration();
      playNarrationNow();
    };
    document.addEventListener('click', onGesture, { capture: true, once: true });
    document.addEventListener('touchend', onGesture, { capture: true, once: true });
    autoplayUnlockCleanup = () => {
      document.removeEventListener('click', onGesture, { capture: true });
      document.removeEventListener('touchend', onGesture, { capture: true });
    };
  }

  function primeNarrationAudio() {
    if (!audio.src) return;
    const request = ++playbackRequest;
    primingNarration = true;
    audio.muted = true;
    const finish = () => {
      if (request !== playbackRequest) return;
      primingNarration = false;
      audio.muted = volume === 0;
    };
    try {
      Promise.resolve(audio.play()).then(() => {
        if (request !== playbackRequest) return;
        audio.pause();
        audio.currentTime = 0;
      }).then(finish, finish);
    } catch {
      finish();
    }
  }

  function armStallGuard() {
    clearStallGuard();
    stallGuardTimer = setTimeout(() => {
      stallGuardTimer = 0;
      if (!open || !activeTour || audio.paused) return;
      audioLoadFailed = true;
      pauseNarration();
      stopTheme();
      stage?.hideTitleCard?.();
      showNarrationProblem('Audio is taking a while to load. Tap Play to retry.');
    }, 12000);
  }

  function playNarrationNow() {
    clearAutoplayUnlock();
    clearTitleCardGuard();
    const request = ++playbackRequest;
    primingNarration = false;
    audioLoadFailed = false;
    audio.muted = volume === 0;
    statusMessage = '';
    statusEl.textContent = '';
    audio.playbackRate = SPEED_OPTIONS[speedIndex];
    if (musicEnabled && activeTour?.theme && ensureThemeLoaded(activeTour)) {
      const canDuck = !volumeReadOnly || Boolean(ensureThemeGain());
      if (canDuck) {
        musicPhase = 'bed';
        if (themeAudio.paused) {
          setThemeBaseVolume(0);
          themeAudio.play().catch(() => {});
        }
        fadeThemeVolume(THEME_BED_VOL, 1200);
      } else {
        stopTheme();
      }
    } else {
      stopTheme();
    }
    // Safety net: never leave the full-screen title card stuck on screen if narration buffers slowly or duration is unavailable.
    titleCardGuardTimer = setTimeout(() => {
      titleCardGuardTimer = 0;
      stage?.hideTitleCard?.();
    }, 6500);
    armStallGuard();
    audio.play().then(() => {
      if (request !== playbackRequest || !open) return;
      const dur = audio.duration;
      const curRatio = Number.isFinite(dur) && dur > 0 ? Math.min(1, Math.max(0, audio.currentTime / dur)) : 0;
      const curSeg = segments.find((seg, idx) =>
        curRatio >= seg.start && (curRatio < seg.end || (idx === segments.length - 1 && curRatio <= 1))
      ) || segments[0];
      syncStageVisual({ ratio: curRatio, sentence: curSeg?.text || '', force: true });
    }).catch(error => {
      if (request !== playbackRequest || error?.name === 'AbortError') return;
      clearTitleCardGuard();
      clearStallGuard();
      stopTheme();
      stage?.hideTitleCard?.();
      stage?.hide();
      if (error?.name === 'NotAllowedError') {
        showNarrationProblem('Click Play to start narration.');
        armAutoplayUnlock();
      } else {
        audioLoadFailed = true;
        showNarrationProblem('Unable to load audio for this stop. Tap Play to retry.');
      }
    });
  }

  function hideUpNext() {
    if (!upNextEl) return;
    upNextEl.hidden = true;
    upNextEl.innerHTML = '';
  }

  function renderUpNext() {
    if (!upNextEl || !activeTour) return;
    const locale = getLocale();
    const picks = recommendNextTours(activeTour.id, audioTours, tourProgress, playedTourIds);
    if (!picks.length) {
      hideUpNext();
      return;
    }
    const items = picks.map(({ kind, tour, prog }) => {
      const nextLabel = tour.category === 'expansion-story'
        ? 'Next expansion'
        : tour.category === 'character-saga'
          ? 'Next saga'
          : 'Next chronicle';
      const badge = kind === 'continue'
        ? formatTpl('audio.heardProgress', 'Continue · {heard}/{total}', { heard: prog.heard, total: prog.total }, locale)
        : tr(nextLabel, locale);
      return `
        <button type="button" class="audio-upnext-card" data-start-tour="${escape(tour.id)}">
          <span class="audio-upnext-kicker">${escape(badge)}</span>
          <strong class="audio-upnext-title">${escape(tr(tour.title, locale))}</strong>
          <span class="audio-upnext-meta">${escape(tr(tour.durationLabel, locale))}</span>
        </button>
      `;
    }).join('');
    const books = recommendedBooksForTour(activeTour.id, locale);
    const bookItems = books.length ? `
      <div class="audio-upnext-books-head">${escape(tr('Read more in the Library', locale))}</div>
      <div class="audio-upnext-books">
        ${books.map(book => {
          const audible = audibleListing(book, locale);
          return `
          <div class="audio-upnext-book">
            <img src="${escape(book.cover)}" alt="" loading="lazy" width="38" height="54">
            <span>
              <strong>${escape(book.title)}</strong>
              <span class="audio-upnext-book-links">
                <a class="audio-upnext-library" href="${escape(book.href)}" target="_blank" rel="noopener">${escape(tr('View in Library', locale))} ↗</a>
                ${audible ? `<a class="audio-upnext-audible" href="${escape(audible.url)}" target="_blank" rel="sponsored noopener noreferrer">Audible ↗</a>` : ''}
              </span>
            </span>
          </div>`;
        }).join('')}
      </div>
    ` : '';
    const digitalFooter = activeTour.category === 'expansion-story'
      ? `<div class="audio-upnext-digital"><a href="${escape(localizePath(storeDigitalPath, locale))}">${escape(tr('Returning to Azeroth? Compare 60-Day Game Time →', locale))}</a></div>`
      : '';
    upNextEl.innerHTML = `
      <div class="audio-upnext-head">
        <span>${escape(tr('Tour complete · Keep listening', locale))}</span>
        <button type="button" class="audio-upnext-replay" data-audio-tour="replay">${escape(tr('Replay', locale))}</button>
      </div>
      <div class="audio-upnext-list">${items}</div>
      ${bookItems}
      ${digitalFooter}
    `;
    upNextEl.hidden = false;
  }

  function loadStop(index, { autoplay = true, withIntro = false, withTransition = false, animateJourney = false, isTourSwitch = false, resume = false } = {}) {
    if (!activeTour) return;
    hideUpNext();
    stage?.hideOutroCard?.();
    if (!withIntro) stage?.hideTitleCard?.();
    cancelMusicTimers();
    clearAutoplayUnlock();
    pauseNarration();
    if (!autoplay) stopTheme();
    const prevStop = isTourSwitch ? null : currentStop();
    const prevIndex = isTourSwitch ? -1 : stopIndex;
    stopIndex = Math.max(0, Math.min(activeTour.stops.length - 1, index));
    saveResumeChapter(resumeMap, activeTour.id, stopIndex);
    const stop = currentStop();
    statusMessage = '';
    pendingZoneDive = null;
    segments = captionSegments(stop.narration, `${activeTour.id}/${stop.id}`);
    const hasRouteCues = Boolean(stop.routeCues?.length);
    const initialRatio = resume && Number.isFinite(audio.duration) && audio.duration > 0
      ? audio.currentTime / audio.duration : 0;
    const initialCue = hasRouteCues ? resolveStopRouteCue(stop, segments, initialRatio) : null;
    const initialBossCue = stop.bossCues?.length ? resolveStopBossCue(stop, segments, initialRatio) : null;
    const shouldAnimate = animateJourney && prevStop && prevIndex !== stopIndex && activeTour.category === 'character-saga';
    const overviewRoute = !resume && !shouldAnimate && !hasRouteCues && !initialBossCue ? autoOverviewRoute(stop, prevStop) : null;
    onTourStateChange?.({
      tour: activeTour,
      stopIndex,
      fromStopIndex: shouldAnimate ? prevIndex : null,
      journeyProgress: shouldAnimate ? 0 : 1,
    });
    const initialRoute = overviewRoute || initialBossCue?.route || initialCue?.route || stop.route;
    const initialFloor = initialBossCue?.floor ?? stop.floor;
    const initialBossFocus = initialBossCue
      ? (initialBossCue.boss ? [initialBossCue.boss] : [])
      : stop.bossFocus;
    activeStopRoute = initialRoute;
    activeRouteCueIndex = initialCue ? initialCue.cueIndex : -1;
    activeBossCueIndex = initialBossCue ? initialBossCue.cueIndex : -1;
    activeStopFloor = initialFloor ?? null;
    activeStopBoss = initialBossCue ? initialBossCue.boss : undefined;
    const navStop = (initialRoute !== stop.route || initialFloor !== stop.floor || initialBossCue)
      ? {
        ...stop,
        route: initialRoute,
        placeName: initialCue?.placeName || stop.placeName,
        floor: initialFloor,
        bossFocus: initialBossFocus,
      }
      : stop;
    if (overviewRoute) {
      pendingZoneDive = { stop, tour: activeTour, triggered: false };
    }
    const travelDuration = Number(navigateStop?.(navStop, activeTour, { prevStop, prevIndex, stopIndex, animateJourney: shouldAnimate })) || 0;
    onTourAnalytics?.('audio_tour_stop', {
      tour_id: activeTour.id,
      stop_id: stop.id,
      stop_index: stopIndex + 1,
      place_id: stop.placeId,
    });
    audio.preload = 'auto';
    audio.defaultPlaybackRate = SPEED_OPTIONS[speedIndex];
    if (resume) {
      retryNarration();
    } else {
      audioLoadFailed = false;
      audio.src = stop.audio;
      audio.currentTime = 0;
    }
    loadedChapter = { tourId: activeTour.id, stopId: stop.id };
    audio.playbackRate = SPEED_OPTIONS[speedIndex];
    scrubber.value = '0';
    renderPlayer();
    stage?.setBook?.(resolveCompanionBook({ tour: activeTour, stopIndex, sentence: stop.narration, locale: getLocale() }));
    if (!autoplay) return;

    const canPlayTheme = musicEnabled && activeTour.theme && ensureThemeLoaded(activeTour);
    const skipIntroNow = () => {
      if (musicPhase !== 'intro') return;
      cancelMusicTimers();
      stage?.hideTitleCard?.();
      playNarrationNow();
    };
    if (withIntro) {
      const introDurationMs = canPlayTheme ? 4800 : 2400;
      if (canPlayTheme && volumeReadOnly) ensureThemeGain();
      musicPhase = 'intro';
      if (canPlayTheme) {
        themeAudio.currentTime = 0;
        setThemeBaseVolume(0);
      }
      statusMessage = '';
      statusEl.textContent = '';
      updatePlayState();
      stage?.hide();
      stage?.showTitleCard?.(activeTour, voiceForTour(activeTour), {
        durationMs: introDurationMs,
        onSkip: skipIntroNow,
      });
      // Unlock narration audio synchronously during the user's tap gesture so strict browsers (Tesla, iOS Safari)
      // allow narration to begin seamlessly after the opening title sequence.
      primeNarrationAudio();
      const request = playbackRequest;
      // Start the title sequence countdown immediately (never block on themeAudio.play() buffering).
      phaseTimer = setTimeout(() => {
        phaseTimer = 0;
        if (request !== playbackRequest || musicPhase !== 'intro') return;
        playNarrationNow();
      }, introDurationMs);
      if (canPlayTheme) {
        themeAudio.play().then(() => {
          if (request === playbackRequest && musicPhase === 'intro') fadeThemeVolume(THEME_INTRO_VOL, 1200);
        }).catch(() => {
          if (request !== playbackRequest || musicPhase !== 'intro') return;
          cancelMusicTimers();
          musicPhase = 'idle';
          stage?.hideTitleCard?.();
          playNarrationNow();
        });
      }
      return;
    }

    if (canPlayTheme && withTransition) {
      // Play narration immediately alongside the crimson journey trail & camera glide
      // so the red movement dots animate live with the storytelling rather than pausing in silence.
      if (themeAudio.paused) {
        setThemeBaseVolume(0);
        themeAudio.play().catch(() => {});
      }
      playNarrationNow();
      return;
    }

    if (travelDuration > 0) {
      playNarrationNow();
      return;
    }

    playNarrationNow();
  }

  function startTour(tourId, stopId = null, { autoplay = true, fromDeepLink = false, fromBeginning = false } = {}) {
    const tour = audioTours.find(item => item.id === tourId);
    if (!tour) return false;
    const switchingTour = activeTour?.id !== tour.id;
    if (fromDeepLink) launchedFromDeepLink = true;
    else if (!activeTour) launchedFromDeepLink = false;
    activeTour = tour;
    detailsExpanded = false;
    controlsExpanded = false;
    if (switchingTour) {
      stopTheme({ reset: true });
      stopIndex = 0;
      pendingZoneDive = null;
    }
    setOpen(true);
    Object.assign(resumeMap, loadResumeMap());
    let targetIndex = 0;
    if (stopId) {
      const found = tour.stops.findIndex(s => s.id === stopId);
      if (found >= 0) targetIndex = found;
    } else if (!fromDeepLink && !fromBeginning && Number.isInteger(resumeMap[tour.id]) && resumeMap[tour.id] < tour.stops.length) {
      const prog = tourProgress(tour);
      targetIndex = prog.complete ? 0 : resumeMap[tour.id];
    }
    onTourAnalytics?.('audio_tour_start', {
      tour_id: tour.id,
      tour_title: tour.title,
      tour_category: tour.category,
      stop_id: tour.stops[targetIndex]?.id || '',
      from_deep_link: Boolean(fromDeepLink),
    });
    const resume = !fromDeepLink && !fromBeginning && !stopId && !tourProgress(tour).complete &&
      loadedChapter?.tourId === tour.id && loadedChapter.stopId === tour.stops[targetIndex]?.id &&
      !audio.ended && audio.currentTime > 0;
    loadStop(targetIndex, { autoplay, withIntro: autoplay && !resume && targetIndex === 0 && !stopId, isTourSwitch: switchingTour, resume });
    globalThis.window?.wowcosmosTrack?.('audio_tour_start', {
      tour_id: tour.id,
      category: tour.category,
      stop_id: tour.stops[targetIndex]?.id,
    });
    return true;
  }

  function setOpen(next) {
    open = next;
    panel.hidden = !open;
    for (const btn of openButtons) btn.setAttribute('aria-expanded', String(open));
    if (!open) {
      clearAutoplayUnlock();
      pauseNarration();
      stopTheme();
      stage?.clear();
      onTourStateChange?.(null);
      updatePlayState();
    } else if (activeTour) {
      onTourStateChange?.({ tour: activeTour, stopIndex, journeyProgress: 1 });
    }
    updateBeacon();
  }

  function stop() {
    clearAutoplayUnlock();
    stopTheme({ reset: true });
    activeTour = null;
    stopIndex = 0;
    activeStopRoute = '';
    activeRouteCueIndex = -1;
    activeBossCueIndex = -1;
    activeStopFloor = null;
    activeStopBoss = undefined;
    onTourStateChange?.(null);
    setOpen(false);
  }

  function reopenPlayer() {
    setOpen(true);
    const stop = currentStop();
    if (stop) {
      navigateStop?.({
        ...stop,
        route: activeStopRoute || stop.route,
        placeName: stop.routeCues?.[activeRouteCueIndex]?.placeName || stop.placeName,
        floor: activeStopFloor ?? stop.floor,
        bossFocus: activeBossCueIndex < 0 ? stop.bossFocus : activeStopBoss ? [activeStopBoss] : [],
      }, activeTour, { stopIndex, animateJourney: false });
    }
    renderPlayer();
  }

  function dismissPanel() {
    setOpen(false);
    const trigger = opener?.getClientRects?.().length
      ? opener
      : openButtons.find(button => button.getClientRects?.().length);
    trigger?.focus?.({ preventScroll: true });
  }

  function focusPlayer() {
    const button = controlsExpanded ? playBtn : controlsToggleBtn || backBtn;
    button?.focus?.({ preventScroll: true });
  }

  function seekNarration(target, start = false) {
    const intro = musicPhase === 'intro';
    if (intro) {
      pauseNarration();
      stopTheme();
      stage?.hideTitleCard?.();
    }
    if (intro || start) retryNarration();
    audio.currentTime = target;
    updateCaptionsAndScrubber({ fromSeek: true });
    if (intro || (start && audio.paused)) playNarrationNow();
  }

  panel.addEventListener('click', event => {
    const tabBtn = event.target.closest('[data-audio-category]');
    if (tabBtn) {
      activeCategory = tabBtn.dataset.audioCategory;
      renderPicker();
      tabsEl?.querySelector(`[data-audio-category="${activeCategory}"]`)?.focus?.({ preventScroll: true });
      return;
    }
    const startBtn = event.target.closest('[data-start-tour]');
    if (startBtn) {
      if (startTour(startBtn.dataset.startTour)) focusPlayer();
      return;
    }
    const stepBtn = event.target.closest('[data-stop-index]');
    if (stepBtn) {
      loadStop(Number(stepBtn.dataset.stopIndex), { autoplay: true, animateJourney: true });
      stopsStrip.querySelector(`[data-stop-index="${stopIndex}"]`)?.focus?.({ preventScroll: true });
      return;
    }
    const segBtn = event.target.closest('[data-segment]');
    if (segBtn && Number.isFinite(audio.duration) && audio.duration > 0) {
      const seg = segments[Number(segBtn.dataset.segment)];
      if (seg) seekNarration(seg.start * audio.duration, true);
      return;
    }
    const action = event.target.closest('[data-audio-tour]')?.dataset.audioTour;
    if (action === 'close') dismissPanel();
    else if (action === 'replay' && activeTour) {
      stopTheme({ reset: true });
      stage?.hide();
      loadStop(0, { autoplay: true, withIntro: true, isTourSwitch: true });
    } else if (action === 'toggle-details') {
      detailsExpanded = !detailsExpanded;
      updateDetailsState();
    } else if (action === 'toggle-controls') {
      controlsExpanded = !controlsExpanded;
      updateDetailsState();
    } else if (action === 'back') {
      clearAutoplayUnlock();
      pauseNarration();
      stopTheme({ reset: true });
      stage?.clear();
      if (launchedFromDeepLink && typeof globalThis.location?.assign === 'function') {
        const dest = localizePath(toursPath, getLocale());
        globalThis.location.assign(dest);
        return;
      }
      activeTour = null;
      activeStopRoute = '';
      activeRouteCueIndex = -1;
      activeBossCueIndex = -1;
      activeStopFloor = null;
      activeStopBoss = undefined;
      onTourStateChange?.(null);
      renderPlayer();
      updatePlayState();
      tourList.querySelector('[data-start-tour]')?.focus?.({ preventScroll: true });
    } else if (action === 'prev' && stopIndex > 0) {
      loadStop(stopIndex - 1, { autoplay: true, animateJourney: true });
      if (prevBtn.disabled) playBtn.focus?.({ preventScroll: true });
    } else if (action === 'next' && activeTour && stopIndex < activeTour.stops.length - 1) {
      loadStop(stopIndex + 1, { autoplay: true, animateJourney: true });
      if (nextBtn.disabled) playBtn.focus?.({ preventScroll: true });
    } else if (action === 'speed') {
      speedIndex = (speedIndex + 1) % SPEED_OPTIONS.length;
      audio.defaultPlaybackRate = SPEED_OPTIONS[speedIndex];
      audio.playbackRate = SPEED_OPTIONS[speedIndex];
      if (speedBtn) speedBtn.textContent = `${SPEED_OPTIONS[speedIndex]}×`;
      updateAutoButtons();
    } else if (action === 'toggle-music') {
      musicEnabled = !musicEnabled;
      try { localStorage.setItem(MUSIC_KEY, musicEnabled ? 'on' : 'off'); } catch { /* ignore */ }
      if (!musicEnabled) {
        if (musicPhase === 'intro' || musicPhase === 'transition') {
          cancelMusicTimers();
          stopTheme();
          playNarrationNow();
        } else {
          stopTheme();
        }
      } else if (!audio.paused && !audio.ended && activeTour?.theme && ensureThemeLoaded(activeTour)) {
        const canDuck = !volumeReadOnly || Boolean(ensureThemeGain());
        if (canDuck) {
          musicPhase = 'bed';
          setThemeBaseVolume(0);
          themeAudio.play().catch(() => {});
          fadeThemeVolume(THEME_BED_VOL, 800);
        }
      }
      updateMusicButton();
    } else if (action === 'toggle-auto') {
      autoAdvance = !autoAdvance;
      updateAutoButtons();
    } else if (action === 'toggle-auto-next') {
      autoNextTour = !autoNextTour;
      try { localStorage.setItem(AUTO_NEXT_TOUR_KEY, autoNextTour ? 'on' : 'off'); } catch { /* ignore */ }
      updateAutoButtons();
    } else if (action === 'toggle-mute') {
      applyVolume(volume > 0 ? 0 : (lastNonZeroVolume > 0 ? lastNonZeroVolume : 1));
    } else if (action === 'play') {
      if (musicPhase === 'intro' || musicPhase === 'transition') {
        pause();
      } else if (musicPhase === 'outro') {
        stopTheme();
        updatePlayState();
      } else if (audio.paused || audio.ended || audioLoadFailed) {
        retryNarration();
        if (audio.ended) audio.currentTime = 0;
        playNarrationNow();
      } else {
        pauseNarration();
        stopTheme();
        stage?.hide();
      }
    }
  });

  scrubber.addEventListener('pointerdown', () => { scrubbing = true; });
  scrubber.addEventListener('pointerup', () => { scrubbing = false; });
  scrubber.addEventListener('pointercancel', () => { scrubbing = false; });
  scrubber.addEventListener('input', () => {
    scrubbing = true;
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      const targetTime = (Number(scrubber.value) / 1000) * audio.duration;
      currentTimeEl.textContent = formatTime(targetTime);
    }
  });
  scrubber.addEventListener('change', () => {
    scrubbing = false;
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      seekNarration((Number(scrubber.value) / 1000) * audio.duration);
    }
  });

  autoAdvanceInput?.addEventListener('change', () => {
    autoAdvance = autoAdvanceInput.checked;
  });

  autoNextTourInput?.addEventListener('change', () => {
    autoNextTour = autoNextTourInput.checked;
    try { localStorage.setItem(AUTO_NEXT_TOUR_KEY, autoNextTour ? 'on' : 'off'); } catch { /* ignore */ }
  });

  volumeSlider?.addEventListener('input', () => {
    applyVolume(Number(volumeSlider.value) / 100);
  });

  for (const eventName of ['play', 'pause']) {
    audio.addEventListener(eventName, () => {
      if (open && activeTour && !primingNarration) updatePlayState();
    });
  }
  audio.addEventListener('waiting', () => {
    if (!open || !activeTour || primingNarration || audio.paused) return;
    statusMessage = tr('Loading audio…', getLocale());
    statusEl.textContent = statusMessage;
    armStallGuard();
  });
  audio.addEventListener('playing', () => {
    if (!open || !activeTour || primingNarration) return;
    clearStallGuard();
    audioLoadFailed = false;
    if (statusMessage) {
      statusMessage = '';
      statusEl.textContent = '';
    }
    updatePlayState();
  });
  function markCurrentStopHeard() {
    const stop = currentStop();
    if (!open || primingNarration || !activeTour || !stop || !onStopHeard) return;
    if (isStopHeard?.(activeTour.id, stop.id)) return;
    if (stopIndex === activeTour.stops.length - 1 && !audio.ended) return;
    const duration = audio.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    const played = audio.played;
    let heard = 0;
    for (let i = 0; i < (played?.length ?? 0); i++) heard += played.end(i) - played.start(i);
    if (heard < Math.min(duration * 0.65, 25)) return;
    onStopHeard(activeTour.id, stop.id);
    const stepBtn = stopsStrip.querySelector(`[data-stop-index="${stopIndex}"]`);
    if (stepBtn) {
      stepBtn.classList.add('is-heard');
      const badge = stepBtn.querySelector('span');
      if (badge) badge.textContent = '✓';
    }
  }

  audio.addEventListener('loadedmetadata', updateCaptionsAndScrubber);
  audio.addEventListener('timeupdate', () => {
    if (!open || !activeTour || primingNarration) return;
    updateCaptionsAndScrubber();
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      const ratio = audio.currentTime / audio.duration;
      if (pendingZoneDive && !pendingZoneDive.triggered && ratio >= 0.22) {
        pendingZoneDive.triggered = true;
        activeStopRoute = pendingZoneDive.stop.route;
        navigateStop?.(pendingZoneDive.stop, pendingZoneDive.tour, {
          prevStop: null,
          prevIndex: stopIndex,
          stopIndex,
          animateJourney: false,
        });
      }
      markCurrentStopHeard();
    }
  });
  audio.addEventListener('ended', () => {
    if (!open || !activeTour || primingNarration || !audio.ended) return;
    markCurrentStopHeard();
    const isFinalStop = !activeTour || stopIndex >= activeTour.stops.length - 1;
    if (activeTour) {
      const stop = currentStop();
      globalThis.window?.wowcosmosTrack?.('audio_tour_chapter_complete', {
        tour_id: activeTour.id,
        stop_id: stop?.id,
        stop_index: stopIndex,
      });
      if (isFinalStop) {
        playedTourIds.add(activeTour.id);
        if (playedTourIds.size >= audioTours.length) {
          playedTourIds.clear();
          playedTourIds.add(activeTour.id);
        }
        globalThis.window?.wowcosmosTrack?.('audio_tour_complete', {
          tour_id: activeTour.id,
          category: activeTour.category,
          stop_count: activeTour.stops.length,
        });
      }
    }
    const launchRecommendedNextTour = () => {
      if (!autoNextTour || !activeTour) return false;
      const picks = recommendNextTours(activeTour.id, audioTours, tourProgress, playedTourIds);
      const next = picks[0]?.tour;
      if (!next) return false;
      startTour(next.id, null, { autoplay: true });
      return true;
    };
    const presentOutroCurtain = (autoNextMs = 0) => {
      if (!activeTour) return;
      const locale = getLocale();
      const picks = recommendNextTours(activeTour.id, audioTours, tourProgress, playedTourIds);
      const books = recommendedBooksForTour(activeTour.id, locale);
      const completedTour = activeTour;
      stage?.hide();
      stage?.showOutroCard?.(completedTour, voiceForTour(completedTour), {
        nextPicks: picks,
        books,
        autoNextMs: picks.length && autoNextTour ? autoNextMs : 0,
        allToursHref: localizePath(toursPath, locale),
        onReplay: () => {
          stopTheme({ reset: true });
          stage?.hideOutroCard?.();
          loadStop(0, { autoplay: true, withIntro: true, isTourSwitch: true });
        },
        onStartTour: nextTourId => {
          clearAutoNextCountdown();
          stage?.hideOutroCard?.();
          startTour(nextTourId, null, { autoplay: true });
        },
        onCancelAutoNext: () => {
          clearAutoNextCountdown();
          statusMessage = '';
          statusEl.textContent = '';
        },
        onExploreAtlas: () => {
          clearAutoNextCountdown();
          setOpen(false);
        },
        onShare: async btn => {
          const origin = globalThis.location?.origin || 'https://wowcosmos.com';
          const url = new URL(localizePath(tourPath(completedTour.id), locale), origin).href;
          const labelSpan = btn?.querySelector?.('span') || btn;
          const origLabel = labelSpan?.textContent || '';
          const copyFallback = () => {
            if (typeof document === 'undefined' || !document.body) return false;
            const textarea = document.createElement('textarea');
            textarea.value = url;
            textarea.setAttribute('readonly', '');
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            textarea.style.pointerEvents = 'none';
            document.body.append(textarea);
            textarea.focus();
            textarea.select();
            let ok = false;
            try {
              ok = Boolean(document.execCommand?.('copy'));
            } catch {
              ok = false;
            } finally {
              textarea.remove();
            }
            return ok;
          };
          let succeeded = false;
          try {
            if (typeof globalThis.navigator?.clipboard?.writeText === 'function') {
              await globalThis.navigator.clipboard.writeText(url);
              succeeded = true;
            } else if (typeof globalThis.navigator?.share === 'function') {
              await globalThis.navigator.share({ title: completedTour.title, url });
              succeeded = true;
            } else {
              succeeded = copyFallback();
            }
          } catch (err) {
            if (err?.name === 'AbortError') return;
            succeeded = copyFallback();
          }
          if (labelSpan) {
            labelSpan.textContent = succeeded ? tr('Link copied ✓', locale) : tr('Copy failed', locale);
            setTimeout(() => { if (labelSpan) labelSpan.textContent = origLabel; }, 2200);
          }
        },
      });
    };

    if (autoAdvance && !isFinalStop) {
      loadStop(stopIndex + 1, { autoplay: true, withTransition: true, animateJourney: true });
    } else if (!isFinalStop) {
      stopTheme();
      updateCaptionsAndScrubber();
      updatePlayState();
    } else if (musicEnabled && activeTour?.theme && !themeAudio.paused) {
      const outroDurationMs = 6400;
      renderUpNext();
      presentOutroCurtain(autoNextTour ? outroDurationMs : 0);
      musicPhase = 'outro';
      statusMessage = autoNextTour ? '♪ Up next: launching next tour…' : '♪ Closing theme…';
      statusEl.textContent = statusMessage;
      updateCaptionsAndScrubber();
      updatePlayState();
      fadeThemeVolume(THEME_INTRO_VOL, 1200);
      phaseTimer = setTimeout(() => {
        phaseTimer = 0;
        if (musicPhase !== 'outro') return;
        fadeThemeVolume(0, 1800, () => {
          stopTheme({ reset: true });
          statusMessage = '';
          statusEl.textContent = '';
          updatePlayState();
        });
      }, 4600);
      if (autoNextTour) {
        clearAutoNextCountdown();
        autoNextCountdownTimer = setTimeout(() => {
          autoNextCountdownTimer = 0;
          launchRecommendedNextTour();
        }, outroDurationMs);
      }
    } else {
      stopTheme();
      if (activeTour) {
        renderUpNext();
        const outroAutoMs = autoNextTour ? 5200 : 0;
        presentOutroCurtain(outroAutoMs);
        if (outroAutoMs > 0) {
          clearAutoNextCountdown();
          autoNextCountdownTimer = setTimeout(() => {
            autoNextCountdownTimer = 0;
            launchRecommendedNextTour();
          }, outroAutoMs);
        }
      }
      updateCaptionsAndScrubber();
      updatePlayState();
    }
  });
  audio.addEventListener('error', () => {
    if (!open || !activeTour || primingNarration) return;
    pauseNarration();
    audioLoadFailed = true;
    cancelMusicTimers();
    stopTheme();
    stage?.hideTitleCard?.();
    stage?.hide();
    showNarrationProblem('Unable to load audio for this stop. Tap Play to retry.');
  });

  for (const button of openButtons) {
    button.addEventListener('click', () => {
      if (open) dismissPanel();
      else {
        opener = button;
        reopenPlayer();
        if (activeTour) focusPlayer();
        else panel.querySelector('.audio-tours-picker [data-audio-tour="close"]')?.focus?.({ preventScroll: true });
      }
    });
  }

  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && open) {
      if (event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      dismissPanel();
    }
  });

  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('keydown', event => {
      if (!open || !activeTour || event.defaultPrevented) return;
      if (document.querySelector?.('dialog[open]')) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        dismissPanel();
      } else if (event.key === ' ' && tag !== 'BUTTON' && tag !== 'A') {
        event.preventDefault();
        playBtn?.click?.();
      } else if (event.key === 'ArrowLeft' && stopIndex > 0) {
        event.preventDefault();
        loadStop(stopIndex - 1, { autoplay: true, animateJourney: true });
      } else if (event.key === 'ArrowRight' && stopIndex < activeTour.stops.length - 1) {
        event.preventDefault();
        loadStop(stopIndex + 1, { autoplay: true, animateJourney: true });
      } else if (event.key === 'm' || event.key === 'M') {
        if (musicBtn && !musicBtn.hidden) {
          event.preventDefault();
          musicBtn.click?.();
        }
      } else if (event.key === 's' || event.key === 'S') {
        if (expandBtn) {
          event.preventDefault();
          expandBtn.click?.();
        }
      } else if (event.key === 'c' || event.key === 'C') {
        if (controlsToggleBtn) {
          event.preventDefault();
          controlsToggleBtn.click?.();
        }
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        stopTheme({ reset: true });
        stage?.hide();
        stage?.hideOutroCard?.();
        loadStop(0, { autoplay: true, withIntro: true, isTourSwitch: true });
      }
    });
  }

  function pause() {
    if (!open || !activeTour) return;
    if (musicPhase === 'intro' || musicPhase === 'transition') {
      cancelMusicTimers();
      musicPhase = 'idle';
      stage?.hideTitleCard?.();
    }
    pauseNarration();
    stopTheme();
    stage?.setPaused?.(true);
    updatePlayState();
  }

  return {
    open: reopenPlayer,
    close: () => setOpen(false),
    pause,
    stop,
    startTour,
    selectStop: index => {
      if (!activeTour) return;
      loadStop(index, { autoplay: true, animateJourney: true });
    },
    setVolume: next => applyVolume(Number(next)),
    get volume() { return volume; },
    get isOpen() { return open; },
    get isPlaying() { return isActivelyPlaying(); },
  };
}
