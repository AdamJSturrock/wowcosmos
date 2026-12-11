// Standalone World of Warcraft Achievement Unlocked toast banner + Web Audio fanfare.
// Works automatically across /space/, /play/, /boss-quiz/, /streetview/, and the main Atlas
// with self-injected scoped CSS, popover="manual" top-layer support (renders above <dialog>),
// multi-toast queueing, and persistent cross-game progress via wowcosmos-achievements-v1.

import { createAchievementsProgress } from './achievements.js';
import { achLabel } from './achievements-i18n.js';
import { getLocale } from './i18n.js';

const STYLE_ID = 'wowcosmos-ach-toast-styles';
const VALID_ICONS = new Set([
  'compass', 'portal', 'frost', 'maelstrom', 'leaf',
  'star', 'anchor', 'sun', 'veil', 'wing',
  'crystal', 'crown', 'cosmos', 'hourglass', 'shield',
  'medal', 'book', 'scroll', 'headphones', 'starship',
  'dungeon', 'raid',
]);

let sharedBrowserProgress = null;
let sharedAudioCtx = null;
let toastQueue = [];
let activeToastEl = null;
let activeDismissTimer = null;

export function setGameAchievementProgress(progress) {
  sharedBrowserProgress = progress;
}

export function presentAchievementToast(toast) {
  if (typeof toast.showPopover === 'function') {
    try {
      toast.setAttribute('popover', 'manual');
      toast.showPopover();
      return;
    } catch {
      toast.removeAttribute('popover');
    }
  }
  toast.classList.add(':popover-open');
}

function assetUrl(fileName) {
  try {
    return new URL(`./${fileName}`, import.meta.url).href;
  } catch {
    return `/src/${fileName}`;
  }
}

function iconUrlFor(icon) {
  const key = VALID_ICONS.has(icon) ? icon : 'shield';
  return assetUrl(`ach-icon-${key}.webp`);
}

function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getDefaultStorage() {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function getProgressInstance(storage) {
  if (storage) {
    return createAchievementsProgress({ storage });
  }
  const defaultStorage = getDefaultStorage();
  if (!sharedBrowserProgress) {
    sharedBrowserProgress = createAchievementsProgress({ storage: defaultStorage });
  }
  return sharedBrowserProgress;
}

function playAchievementFanfare(isMeta = false) {
  if (typeof window === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive === false) return;
  try {
    if (getDefaultStorage()?.getItem('wowcosmos-sightings-sound') === 'off') return;
  } catch { /* Continue if the sound preference is unavailable. */ }
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();

    const scheduleNotes = () => {
      if (!sharedAudioCtx || sharedAudioCtx.state !== 'running') return;
      try {
        const now = sharedAudioCtx.currentTime;
        const notes = isMeta
          ? [
              { freq: 392.0, start: 0.0, dur: 0.28, gain: 0.09, type: 'triangle' },
              { freq: 493.88, start: 0.09, dur: 0.30, gain: 0.09, type: 'triangle' },
              { freq: 587.33, start: 0.18, dur: 0.34, gain: 0.10, type: 'triangle' },
              { freq: 783.99, start: 0.28, dur: 0.65, gain: 0.12, type: 'triangle' },
              { freq: 987.77, start: 0.34, dur: 0.62, gain: 0.07, type: 'sine' },
              { freq: 1174.66, start: 0.42, dur: 0.72, gain: 0.06, type: 'sine' },
            ]
          : [
              { freq: 392.0, start: 0.0, dur: 0.22, gain: 0.08, type: 'triangle' },
              { freq: 493.88, start: 0.08, dur: 0.24, gain: 0.08, type: 'triangle' },
              { freq: 587.33, start: 0.17, dur: 0.28, gain: 0.09, type: 'triangle' },
              { freq: 783.99, start: 0.27, dur: 0.56, gain: 0.10, type: 'sine' },
            ];

        for (const n of notes) {
          const osc = sharedAudioCtx.createOscillator();
          const g = sharedAudioCtx.createGain();
          osc.type = n.type;
          osc.frequency.setValueAtTime(n.freq, now + n.start);
          g.gain.setValueAtTime(0.0001, now + n.start);
          g.gain.linearRampToValueAtTime(n.gain, now + n.start + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
          osc.connect(g);
          g.connect(sharedAudioCtx.destination);
          osc.start(now + n.start);
          osc.stop(now + n.start + n.dur + 0.03);
        }
      } catch {
        // Gracefully stay silent if audio playback is blocked or unsupported.
      }
    };

    if (sharedAudioCtx.state === 'suspended' || sharedAudioCtx.state === 'interrupted') {
      const resumeResult = sharedAudioCtx.resume?.();
      if (resumeResult && typeof resumeResult.then === 'function') {
        resumeResult.then(scheduleNotes).catch(() => {});
        return;
      }
    }
    scheduleNotes();
  } catch {
    // Gracefully stay silent if audio playback is blocked or unsupported.
  }
}

function ensureToastStyles() {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .wow-ach-toast {
      position: fixed;
      inset: auto auto 24px 50%;
      margin: 0;
      padding: 12px 16px;
      width: min(472px, calc(100vw - 24px));
      height: auto;
      display: grid;
      grid-template-columns: 56px 1fr auto;
      align-items: center;
      gap: 14px;
      color: #f6ebd4;
      font-family: Georgia, "Times New Roman", serif;
      background:
        radial-gradient(ellipse at 50% 0%, rgba(245, 198, 92, 0.22), transparent 68%),
        linear-gradient(180deg, rgba(31, 23, 16, 0.97) 0%, rgba(16, 12, 10, 0.98) 100%);
      border: 2px solid #c99a3e;
      border-radius: 12px;
      box-shadow:
        0 18px 46px rgba(0, 0, 0, 0.78),
        0 0 0 1px rgba(255, 224, 148, 0.28) inset,
        0 0 26px rgba(236, 178, 66, 0.34);
      transform: translate3d(-50%, 18px, 0) scale(0.96);
      opacity: 0;
      overflow: hidden;
      cursor: pointer;
      -webkit-user-select: none;
      user-select: none;
      z-index: 2147483640;
      transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease;
    }
    .wow-ach-toast[popover] {
      inset: auto auto 24px 50%;
      margin: 0;
      height: auto;
    }
    .wow-ach-toast.is-visible {
      transform: translate3d(-50%, 0, 0) scale(1);
      opacity: 1;
    }
    .wow-ach-toast.is-closing {
      transform: translate3d(-50%, 14px, 0) scale(0.97);
      opacity: 0;
      transition: transform 240ms ease, opacity 220ms ease;
    }
    .wow-ach-toast--meta {
      border-color: #f2c96b;
      background:
        radial-gradient(ellipse at 50% 0%, rgba(188, 124, 255, 0.28), transparent 68%),
        linear-gradient(180deg, rgba(36, 22, 46, 0.98) 0%, rgba(16, 11, 22, 0.99) 100%);
      box-shadow:
        0 20px 52px rgba(0, 0, 0, 0.84),
        0 0 0 1px rgba(255, 232, 168, 0.4) inset,
        0 0 34px rgba(242, 198, 94, 0.45);
    }
    .wow-ach-toast::before {
      content: "";
      position: absolute;
      inset: 4px;
      border: 1px solid rgba(242, 204, 122, 0.3);
      border-radius: 8px;
      pointer-events: none;
    }
    .wow-ach-toast-sheen {
      position: absolute;
      inset: 0;
      background: linear-gradient(112deg, transparent 22%, rgba(255, 232, 165, 0.26) 48%, transparent 72%);
      transform: translateX(-110%);
      pointer-events: none;
      animation: wowAchSheen 1.2s ease-out 180ms 1 forwards;
    }
    @keyframes wowAchSheen {
      to { transform: translateX(125%); }
    }
    .wow-ach-toast-icon {
      position: relative;
      width: 56px;
      height: 56px;
      border-radius: 10px;
      padding: 2px;
      background: linear-gradient(180deg, #ffe39b 0%, #b57e22 55%, #5b3b0e 100%);
      box-shadow: 0 0 18px rgba(245, 194, 78, 0.42);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .wow-ach-toast-icon img {
      width: 50px;
      height: 50px;
      border-radius: 8px;
      object-fit: cover;
      display: block;
      background: #14100d;
    }
    .wow-ach-toast-copy {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
      text-align: left;
    }
    .wow-ach-toast-kicker {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #f3c865;
      line-height: 1.2;
    }
    .wow-ach-toast-title {
      font-size: 16.5px;
      font-weight: 700;
      color: #fff6df;
      line-height: 1.2;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .wow-ach-toast-desc {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 12px;
      color: #d6cab4;
      line-height: 1.32;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .wow-ach-toast-reward {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 11px;
      font-weight: 600;
      color: #f9d878;
      margin-top: 2px;
    }
    .wow-ach-toast-medallion {
      position: relative;
      width: 54px;
      height: 58px;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .wow-ach-toast-medallion img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
      filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.7));
    }
    .wow-ach-toast-pts {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      line-height: 1;
      color: #fff8e1;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.95);
      transform: translateY(-2px);
    }
    .wow-ach-toast-pts strong {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 15px;
      font-weight: 800;
    }
    .wow-ach-toast-pts small {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 8.5px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #f6d57a;
    }
    @media (max-width: 520px) {
      .wow-ach-toast {
        bottom: 16px;
        padding: 10px 12px;
        gap: 10px;
        grid-template-columns: 46px 1fr auto;
      }
      .wow-ach-toast-icon { width: 46px; height: 46px; }
      .wow-ach-toast-icon img { width: 40px; height: 40px; }
      .wow-ach-toast-title { font-size: 14.5px; }
      .wow-ach-toast-medallion { width: 46px; height: 50px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .wow-ach-toast,
      .wow-ach-toast.is-closing { transition: none; }
      .wow-ach-toast-sheen { animation: none; display: none; }
    }
  `;
  document.head.appendChild(style);
}

function flushToastQueue() {
  if (typeof document === 'undefined' || !document.body) return;
  if (activeToastEl || !toastQueue.length) return;

  ensureToastStyles();
  const next = toastQueue.shift();
  const { item, muteAudio, durationMs } = next;

  const locale = getLocale();
  const L = text => achLabel(text, locale);
  const title = L(item.title || 'Achievement');
  const desc = L(item.description || '');
  const kicker = L('Achievement Earned');
  const ptsUnit = L('pts');
  const points = Number.isFinite(item.points) ? item.points : 10;
  const rewardLine = item.rewardTitle
    ? `<span class="wow-ach-toast-reward">★ ${escapeHtml(L('Reward Title'))}: ${escapeHtml(L(item.rewardTitle))}</span>`
    : '';

  const toast = document.createElement('aside');
  toast.className = `wow-ach-toast${item.meta ? ' wow-ach-toast--meta' : ''}`;

  toast.innerHTML = `
    <span class="wow-ach-toast-sheen" aria-hidden="true"></span>
    <div class="wow-ach-toast-icon" aria-hidden="true">
      <img src="${escapeHtml(iconUrlFor(item.icon))}" alt="" width="50" height="50" decoding="async">
    </div>
    <div class="wow-ach-toast-copy">
      <span class="wow-ach-toast-kicker">✦ ${escapeHtml(kicker)} ✦</span>
      <strong class="wow-ach-toast-title">${escapeHtml(title)}</strong>
      ${desc ? `<span class="wow-ach-toast-desc">${escapeHtml(desc)}</span>` : ''}
      ${rewardLine}
    </div>
    <div class="wow-ach-toast-medallion" aria-label="+${points} ${escapeHtml(ptsUnit)}">
      <img src="${escapeHtml(assetUrl('ach-points-shield.webp'))}" alt="" width="54" height="58" decoding="async">
      <span class="wow-ach-toast-pts"><strong>+${points}</strong><small>${escapeHtml(ptsUnit)}</small></span>
    </div>
  `;

  let closing = false;
  const dismiss = () => {
    if (closing) return;
    closing = true;
    clearTimeout(activeDismissTimer);
    toast.classList.remove('is-visible');
    toast.classList.add('is-closing');
    setTimeout(() => {
      toast.remove();
      if (activeToastEl === toast) activeToastEl = null;
      if (toastQueue.length) {
        setTimeout(flushToastQueue, 240);
      }
    }, 260);
  };

  const scheduleDismiss = (ms = durationMs) => {
    clearTimeout(activeDismissTimer);
    activeDismissTimer = setTimeout(() => {
      if (toast.matches?.(':hover, :focus-within')) {
        scheduleDismiss(1600);
        return;
      }
      dismiss();
    }, ms);
  };

  toast.addEventListener('click', dismiss);
  toast.addEventListener('pointerleave', () => scheduleDismiss(1800));

  document.body.appendChild(toast);
  activeToastEl = toast;
  presentAchievementToast(toast);
  announceAchievement(`${kicker}. ${title}. ${points} ${ptsUnit}.`);

  requestAnimationFrame(() => {
    toast.classList.add('is-visible');
  });

  if (!muteAudio) {
    playAchievementFanfare(Boolean(item.meta));
  }
  scheduleDismiss(durationMs);
}

/**
 * Render one or more WoW-styled Achievement Unlocked floating toast banners at bottom-center
 * with an optional Web Audio fanfare. Safe to call in SSR / Node environments (no-ops cleanly).
 */
export function showAchievementToast(achievementList, { silent = false, muteAudio = false, durationMs = 4800 } = {}) {
  if (silent || typeof document === 'undefined') return;
  const items = Array.isArray(achievementList) ? achievementList : (achievementList ? [achievementList] : []);
  const valid = items.filter(item => item && typeof item === 'object');
  if (!valid.length) return;
  for (const item of valid) {
    toastQueue.push({ item, muteAudio: Boolean(muteAudio), durationMs });
  }
  flushToastQueue();
}

function announceAchievement(message) {
  // A modal makes live regions outside it inert.
  const host = [...document.querySelectorAll('dialog[open]')].at(-1) || document.body;
  let region = host.querySelector(':scope > .wow-ach-toast-live');
  if (!region) {
    region = document.createElement('p');
    region.className = 'wow-ach-toast-live';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-atomic', 'true');
    region.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0;';
    host.append(region);
  }
  region.textContent = '';
  requestAnimationFrame(() => requestAnimationFrame(() => { region.textContent = message; }));
}

/**
 * Record one or more cross-game achievement events (and optional metrics) into shared
 * wowcosmos-achievements-v1 storage, displaying the WoW Achievement Unlocked toast banner
 * for every newly unlocked achievement.
 */
export function unlockGameAchievement(eventOrEvents, { storage, silent = false, muteAudio = false, metrics } = {}) {
  const progress = getProgressInstance(storage);
  const newlyUnlockedMap = new Map();

  const collect = list => {
    for (const item of list || []) {
      if (item?.id && !newlyUnlockedMap.has(item.id)) {
        newlyUnlockedMap.set(item.id, item);
      }
    }
  };

  let events = [];
  let metricEntries = metrics && typeof metrics === 'object' ? { ...metrics } : {};

  if (typeof eventOrEvents === 'string') {
    events = [eventOrEvents];
  } else if (Array.isArray(eventOrEvents)) {
    events = eventOrEvents;
  } else if (eventOrEvents && typeof eventOrEvents === 'object') {
    if (Array.isArray(eventOrEvents.events)) events = eventOrEvents.events;
    else if (typeof eventOrEvents.event === 'string') events = [eventOrEvents.event];
    if (eventOrEvents.metrics && typeof eventOrEvents.metrics === 'object') {
      metricEntries = { ...eventOrEvents.metrics, ...metricEntries };
    }
  }

  if (events.length) {
    collect(progress.recordGameEvent(events));
  }

  for (const [metricId, spec] of Object.entries(metricEntries)) {
    if (typeof spec === 'number') {
      collect(progress.recordGameMetric(metricId, spec));
    } else if (spec && typeof spec === 'object' && Number.isFinite(Number(spec.value))) {
      collect(progress.recordGameMetric(metricId, Number(spec.value), { mode: spec.mode || 'max' }));
    }
  }

  const newlyUnlocked = [...newlyUnlockedMap.values()];
  if (newlyUnlocked.length) {
    if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('wowcosmos:achievement-unlocked', {
          detail: { achievements: newlyUnlocked },
        }));
      } catch {
        /* ignore */
      }
    }
    if (!silent) {
      showAchievementToast(newlyUnlocked, { muteAudio });
    }
  }

  return newlyUnlocked;
}
