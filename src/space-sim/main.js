// Great Dark Beyond — DOM Bootstrap, Hangar UI, HUD Renderer, Input Controller & Star Map Wiring

import { PLAYABLE_SHIPS, STAR_SYSTEMS } from './cosmos-data.js';
import { createSpaceSimEngine } from './engine.js';
import { createFlightAxes } from './controls.js';
import { createHoloStarMap } from './starmap.js';
import { TALENT_TREES, SHIP_UPGRADES } from './progression.js';
import {
  getDailySortie,
  getUtcDateKey,
  getOrbitalDescentRoute,
  getPlayerCallsign,
  setPlayerCallsign,
  fetchSpaceLeaderboard,
  submitSpaceScore,
  formatSortieShareText,
} from './sortie.js';
import { readCompletedSortie, saveCompletedSortie } from './session-state.js';
import { MP_ARENAS, MP_QUICK_COMMS } from './multiplayer.js';
import { unlockGameAchievement } from '../achievement-toast.js';

const SPEC_TREE_EMBLEMS = {
  gunnery: `<svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
    <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-width="1.3" opacity="0.45"/>
    <path d="M20 4l2.4 6.5L29 8.5l-3.4 6 6.4 2.5-6.4 2.5 3.4 6-6.6-2L20 30l-2.4-6.5-6.6 2 3.4-6L8 17l6.4-2.5-3.4-6 6.6 2L20 4Z" fill="currentColor" opacity="0.22"/>
    <path d="M13 27l5-14 2 1-3.2 13H13Zm14 0-5-14-2 1 3.2 13H27Z" fill="currentColor"/>
    <path d="M11 31h18l-2-3H13l-2 3Z" fill="currentColor" opacity="0.9"/>
    <circle cx="20" cy="11" r="2.6" fill="#fff5cc"/>
  </svg>`,
  astromancy: `<svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
    <circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="4 3" opacity="0.65"/>
    <ellipse cx="20" cy="20" rx="16.5" ry="6.5" transform="rotate(-28 20 20)" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.8"/>
    <path d="M20 4.5 23.2 16.8 35.5 20 23.2 23.2 20 35.5 16.8 23.2 4.5 20 16.8 16.8 20 4.5Z" fill="currentColor"/>
    <circle cx="20" cy="20" r="3" fill="#e8fbff"/>
  </svg>`,
  aegis: `<svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
    <path d="M20 4.5 32 9.5v9.8c0 7.6-5.2 13.4-12 16.2-6.8-2.8-12-8.6-12-16.2V9.5L20 4.5Z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M20 9.5 25.5 19.5 20 29.5 14.5 19.5 20 9.5Z" fill="currentColor"/>
    <path d="M9.5 14.5 14 19.5 9.5 24M30.5 14.5 26 19.5l4.5 4.5" fill="none" stroke="#fff4c4" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="20" cy="19.5" r="2.5" fill="#fff8dc"/>
  </svg>`,
};

const TALENT_ICONS = {
  plasma: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
    <path d="M21 4 9.5 19.5h7.6L14.5 32 26.5 16.2h-7.4L21 4Z" fill="currentColor"/>
    <circle cx="18" cy="18" r="13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="5 4" opacity="0.55"/>
  </svg>`,
  cryo: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
    <path d="M18 4v28M6 11l24 14M30 11 6 25" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <path d="M14.5 7.5 18 11l3.5-3.5M14.5 28.5 18 25l3.5 3.5M8 15.5l4.5-1L11 10M28 20.5l-4.5 1 1.5 4.5M28 15.5l-4.5-1L25 10M8 20.5l4.5 1-1.5 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="18" cy="18" r="3.2" fill="#e8fbff"/>
  </svg>`,
  missiles: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
    <path d="M18 5c2.2 3 3 6.5 3 10.5v7l-3 2-3-2v-7c0-4 .8-7.5 3-10.5Z" fill="currentColor"/>
    <path d="M8.5 11.5c1.7 2.2 2.2 4.8 2.2 7.8v5l-2.2 1.5-2.2-1.5v-5c0-3 .5-5.6 2.2-7.8Z" fill="currentColor" opacity="0.82"/>
    <path d="M27.5 11.5c1.7 2.2 2.2 4.8 2.2 7.8v5l-2.2 1.5-2.2-1.5v-5c0-3 .5-5.6 2.2-7.8Z" fill="currentColor" opacity="0.82"/>
    <path d="M18 26.5v5.5M8.5 27v4M27.5 27v4" stroke="#fff2bf" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`,
  judgment: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
    <path d="M18 3l3.2 6.8L28 8l-2.5 6.2 6.5 2.8-6.5 2.8L28 26l-6.8-1.8L18 31l-3.2-6.8L8 26l2.5-6.2L4 17l6.5-2.8L8 8l6.8 1.8L18 3Z" fill="currentColor" opacity="0.32"/>
    <path d="M15.2 5h5.6l1.4 25h-8.4L15.2 5Z" fill="currentColor"/>
    <path d="M9 14h18l-2 3.5H11L9 14Z" fill="#fff5cc"/>
    <circle cx="18" cy="11" r="2.6" fill="#fff9e0"/>
  </svg>`,
  thrusters: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
    <path d="M11 8h5l1.5 11h-8L11 8Zm9 0h5l1.5 11h-8L20 8Z" fill="currentColor"/>
    <path d="M10.5 21.5 13.5 31l3-9.5M19.5 21.5 22.5 31l3-9.5" fill="none" stroke="#c8f7ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6.5 13.5 18 5l11.5 8.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>
  </svg>`,
  gyros: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
    <circle cx="18" cy="18" r="12.5" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <ellipse cx="18" cy="18" rx="12.5" ry="5.5" transform="rotate(35 18 18)" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <ellipse cx="18" cy="18" rx="12.5" ry="5.5" transform="rotate(-35 18 18)" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.8"/>
    <circle cx="18" cy="18" r="3" fill="#e6fcff"/>
  </svg>`,
  capacitors: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
    <path d="M18 5 25 14v8l-7 9-7-9v-8l7-9Z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M19.5 9.5 13.5 18.5h4.5L16.5 26.5l6-9H18l1.5-8Z" fill="#e8fbff"/>
    <path d="M5 14h4M27 14h4M5 22h4M27 22h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`,
  blink: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
    <path d="M7 22 15 10l4 8 10-7-8 15-4-7-10 3Z" fill="currentColor"/>
    <path d="M5 14c4-5 9-7.5 14.5-7.5M31 22c-4 5-9 7.5-14.5 7.5" fill="none" stroke="#d8f9ff" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3 3"/>
  </svg>`,
  plating: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
    <polygon points="18,4 29,10.2 29,22.8 18,32 7,22.8 7,10.2" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
    <polygon points="18,9.5 24,13 24,20.5 18,25.8 12,20.5 12,13" fill="currentColor"/>
    <path d="M18 4v5.5M29 10.2l-5 2.8M7 10.2l5 2.8M18 25.8V32" stroke="#fff4c4" stroke-width="1.3"/>
  </svg>`,
  harmonic: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
    <path d="M18 7 22.5 18 18 29 13.5 18 18 7Z" fill="currentColor"/>
    <path d="M9.5 11.5a11 11 0 0 0 0 13M26.5 11.5a11 11 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <path d="M5.5 8.5a15.5 15.5 0 0 0 0 19M30.5 8.5a15.5 15.5 0 0 1 0 19" fill="none" stroke="#fff3bf" stroke-width="1.5" stroke-linecap="round" opacity="0.78"/>
  </svg>`,
  conduit: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
    <polygon points="18,5.5 30.5,27 5.5,27" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M18 5.5V19M30.5 27 18 19M5.5 27 18 19" stroke="currentColor" stroke-width="1.5"/>
    <circle cx="18" cy="19" r="3.4" fill="#fff6cc"/>
    <circle cx="18" cy="6.5" r="2.2" fill="currentColor"/>
    <circle cx="29.5" cy="26.5" r="2.2" fill="currentColor"/>
    <circle cx="6.5" cy="26.5" r="2.2" fill="currentColor"/>
  </svg>`,
  bastion: `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
    <path d="M3.5 12c4.5 0 7.8 2.2 9.5 5.5-3.2 0-6.2 1.2-8.2 3.4 0-3.2-.5-6.2-1.3-8.9Zm29 0c-4.5 0-7.8 2.2-9.5 5.5 3.2 0 6.2 1.2 8.2 3.4 0-3.2.5-6.2 1.3-8.9Z" fill="#fff2b8" opacity="0.9"/>
    <path d="M18 5.5 26.5 9.5v8c0 5.8-3.6 10.2-8.5 12.8-4.9-2.6-8.5-7-8.5-12.8v-8L18 5.5Z" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M18 10.5 21.5 17.5 18 24.5 14.5 17.5 18 10.5Z" fill="#fff7d6"/>
  </svg>`,
};

const UPGRADE_ICONS = {
  weapons: `<svg viewBox="0 0 28 28" width="20" height="20" aria-hidden="true">
    <path d="M16.5 3.5 7 15.5h6L11.5 24.5 21 12.5h-6l1.5-9Z" fill="currentColor"/>
  </svg>`,
  engines: `<svg viewBox="0 0 28 28" width="20" height="20" aria-hidden="true">
    <path d="M14 4c4.5 3.5 6 8 6 12.5l-6 4-6-4C8 12 9.5 7.5 14 4Z" fill="currentColor" opacity="0.88"/>
    <path d="M11 21.5 14 26l3-4.5" fill="none" stroke="#dffbff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  shields: `<svg viewBox="0 0 28 28" width="20" height="20" aria-hidden="true">
    <path d="M14 3.5 22.5 7v6.8c0 5.4-3.6 9.3-8.5 11.2-4.9-1.9-8.5-5.8-8.5-11.2V7L14 3.5Z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.8"/>
    <path d="M14 8.5 17.2 14 14 19.5 10.8 14 14 8.5Z" fill="currentColor"/>
  </svg>`,
  hull: `<svg viewBox="0 0 28 28" width="20" height="20" aria-hidden="true">
    <polygon points="14,3.5 23,8.5 23,19.5 14,24.5 5,19.5 5,8.5" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="14,8.5 18.5,11 18.5,17 14,19.5 9.5,17 9.5,11" fill="currentColor"/>
  </svg>`,
  ordnance: `<svg viewBox="0 0 28 28" width="20" height="20" aria-hidden="true">
    <path d="M14 3.5c2 2.5 2.5 5.4 2.5 8.5v5.5L14 19.5l-2.5-2V12c0-3.1.5-6 2.5-8.5Z" fill="currentColor"/>
    <path d="M7.5 10c1.4 2 1.8 4 1.8 6.5V20l-1.8 1.2-1.8-1.2v-3.5c0-2.5.4-4.5 1.8-6.5Zm13 0c1.4 2 1.8 4 1.8 6.5V20l-1.8 1.2-1.8-1.2v-3.5c0-2.5.4-4.5 1.8-6.5Z" fill="currentColor" opacity="0.78"/>
    <path d="M14 21v4" stroke="#ffecc4" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`,
};

const UPGRADE_SHORT_STATS = {
  weapons: '+10% DMG / Mk',
  engines: '+7% SPD · +10% BST',
  shields: '+14% SHD · +12% REG',
  hull: '+15% HULL / Mk',
  ordnance: '-10% CD · +12% MSL',
};

function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const ULTIMATE_DESCRIPTIONS = {
  'lights-judgment': 'Fires a blinding golden Lightforged orbital beam from the prow, vaporizing hostile formations along its path.',
  'fel-nova': 'Detonates an expanding emerald-gold chaos shockwave around your hull, incinerating nearby fighters and shredding shields.',
  'arcane-singularity': 'Launches a gravity-warping violet vortex that pulls enemy craft inward before imploding in an arcane blast.',
  'phase-barrage': 'Unleashes an 8-missile lock-on swarm fanning across multiple hostile vessels simultaneously.',
};

const ULTIMATE_SHORT_LABELS = {
  'lights-judgment': 'JUDGMENT',
  'fel-nova': 'NOVA',
  'arcane-singularity': 'VORTEX',
  'phase-barrage': 'BARRAGE',
};

const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function formatCompass(deg, compact = false) {
  const idx = Math.round(((deg % 360) / 45)) % 8;
  const cur = COMPASS_POINTS[idx];
  const padded = String(Math.round(deg)).padStart(3, '0');
  if (compact) return `${cur} · ${padded}°`;
  const prev = COMPASS_POINTS[(idx + 7) % 8];
  const next = COMPASS_POINTS[(idx + 1) % 8];
  return `${prev}  ·  ${cur} (${padded}°)  ·  ${next}`;
}

function formatDistance(meters) {
  if (!Number.isFinite(meters)) return '0m';
  if (meters >= 1000) {
    const au = meters / 12000;
    return au >= 10 ? `${au.toFixed(1)} AU` : `${Math.max(0.01, au).toFixed(2)} AU`;
  }
  return `${Math.round(meters)}m`;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function showLaunchFailure(error) {
  const root = document.querySelector('[data-space-root]');
  const loader = root?.querySelector('[data-space-loader]');
  if (!loader || root.dataset.phase === 'error') return;
  console.error('Space simulator startup failed', error);
  delete document.documentElement.dataset.orbitAscending;
  document.documentElement.style.removeProperty('--orbit-boot-color');
  root.dataset.phase = 'error';
  loader.hidden = false;
  loader.setAttribute('role', 'alert');
  loader.querySelector('[data-loader-bar]').hidden = true;
  loader.querySelector('[data-loader-status]').textContent = 'The 3D simulator couldn’t start.';
  loader.querySelector('[data-loader-tip]').textContent = 'Check that your browser supports WebGL 2 and hardware acceleration is on.';
  const retry = document.createElement('button');
  retry.className = 'space-btn space-btn--gold';
  retry.textContent = 'Retry';
  retry.addEventListener('click', () => window.location.reload());
  const back = root.querySelector('.space-menu-top-actions a').cloneNode(true);
  loader.querySelector('.space-loader-card').append(retry, back);
}

function initSpaceSim() {
  const root = document.querySelector('[data-space-root]');
  const viewport = document.querySelector('[data-space-viewport]');
  if (!root || !viewport) return;

  const fxLayer = root.querySelector('[data-space-fx]');
  const atmoFxLayer = root.querySelector('[data-atmo-fx]');
  const orbitalTransitionEl = root.querySelector('[data-orbital-transition]');
  const orbitalTransKicker = root.querySelector('[data-orbital-transition-kicker]');
  const orbitalTransTitle = root.querySelector('[data-orbital-transition-title]');
  const orbitalTransSub = root.querySelector('[data-orbital-transition-sub]');
  const loaderEl = root.querySelector('[data-space-loader]');
  const loaderBar = root.querySelector('[data-loader-bar]');
  const loaderFill = root.querySelector('[data-loader-fill]');
  const loaderStatus = root.querySelector('[data-loader-status]');

  const menuEl = root.querySelector('[data-space-menu]');
  const hangarCockpitBtn = root.querySelector('[data-hangar-cockpit-toggle]');
  const hangarCockpitLabel = root.querySelector('[data-hangar-cockpit-label]');
  const hangarStageHint = root.querySelector('[data-hangar-stage-hint]');
  const shipListEl = root.querySelector('[data-ship-list]');
  const atlasCountEl = root.querySelector('[data-atlas-count]');
  const elShipFaction = root.querySelector('[data-ship-faction]');
  const elShipName = root.querySelector('[data-ship-name]');
  const elShipClass = root.querySelector('[data-ship-class]');
  const elShipBadge = root.querySelector('[data-ship-atlas-badge]');
  const elShipLore = root.querySelector('[data-ship-lore]');
  const elStatSpeed = root.querySelector('[data-stat-speed]');
  const elStatAgility = root.querySelector('[data-stat-agility]');
  const elStatFirepower = root.querySelector('[data-stat-firepower]');
  const elStatShields = root.querySelector('[data-stat-shields]');
  const elUltName = root.querySelector('[data-ship-ultimate-name]');
  const elUltDesc = root.querySelector('[data-ship-ultimate-desc]');

  const cinematicEl = root.querySelector('[data-space-cinematic]');
  const cinematicKicker = root.querySelector('[data-cinematic-kicker]');
  const cinematicLine = root.querySelector('[data-cinematic-line]');

  const hudEl = root.querySelector('[data-space-hud]');
  const markersLayer = root.querySelector('[data-markers-layer]');
  const hitmarkerEl = root.querySelector('[data-hud-hitmarker]');
  const threatArcEl = root.querySelector('[data-hud-threat-arc]');
  const wingmanToastEl = root.querySelector('[data-wingman-toast]');
  const wingmanSpeakerEl = root.querySelector('[data-wingman-speaker]');
  const wingmanLineEl = root.querySelector('[data-wingman-line]');
  const flareBtn = root.querySelector('[data-flare-btn]');
  const flarePipsEl = root.querySelector('[data-flare-pips]');
  const fpsPill = root.querySelector('[data-fps-pill]');
  const hudSector = root.querySelector('[data-hud-sector]');
  const hudNearest = root.querySelector('[data-hud-nearest]');
  const hudCompass = root.querySelector('[data-hud-compass]');
  const cameraLabel = root.querySelector('[data-camera-label]');

  const missionTag = root.querySelector('[data-mission-tag]');
  const hudScore = root.querySelector('[data-hud-score]');
  const missionTitle = root.querySelector('[data-mission-title]');
  const missionObj = root.querySelector('[data-mission-obj]');
  const missionFill = root.querySelector('[data-mission-fill]');
  const missionStep = root.querySelector('[data-mission-step]');
  const hudExploration = root.querySelector('[data-hud-exploration]');

  const aimTetherLine = root.querySelector('[data-aim-tether-line]');
  const aimCursorEl = root.querySelector('[data-aim-cursor]');
  const steerToggleBtn = root.querySelector('[data-toggle-steer]');
  const steerLabelEl = root.querySelector('[data-steer-label]');

  const dossierVoiceBar = root.querySelector('[data-dossier-voice-bar]');
  const dossierVoiceBtn = root.querySelector('[data-dossier-voice-btn]');
  const dossierVoiceLabel = root.querySelector('[data-dossier-voice-label]');
  let activeDossierVoiceBodyId = null;

  const bannerEl = root.querySelector('[data-hud-banner]');
  const bannerKicker = root.querySelector('[data-banner-kicker]');
  const bannerTitle = root.querySelector('[data-banner-title]');
  let bannerTimeout = 0;

  const scanPromptBtn = root.querySelector('[data-scan-prompt]');
  const scanLabel = root.querySelector('[data-scan-label]');
  const descentPromptBtn = root.querySelector('[data-descent-prompt]');
  const descentLabel = root.querySelector('[data-descent-label]');
  const lowOrbitPill = root.querySelector('[data-low-orbit-pill]');
  const lowOrbitLabel = root.querySelector('[data-low-orbit-label]');
  const lowOrbitAlt = root.querySelector('[data-low-orbit-alt]');

  const bossBarEl = root.querySelector('[data-boss-bar]');
  const bossNameEl = root.querySelector('[data-boss-name]');
  const bossTitleEl = root.querySelector('[data-boss-title]');
  const bossPhaseEl = root.querySelector('[data-boss-phase]');
  const bossShieldFill = root.querySelector('[data-boss-shield-fill]');
  const bossHullFill = root.querySelector('[data-boss-hull-fill]');
  const bossSubsEl = root.querySelector('[data-boss-subsystems]');

  const hudLevelEl = root.querySelector('[data-hud-level]');
  const hudXpBarEl = root.querySelector('[data-hud-xp-bar]');
  const hudShardsEl = root.querySelector('[data-hud-shards]');
  const hudTpBadge = root.querySelector('[data-hud-tp-badge]');
  const hangarTpBadge = root.querySelector('[data-hangar-tp-badge]');
  const powerBtns = [...root.querySelectorAll('[data-power-mode]')];

  const mpKillfeedEl = root.querySelector('[data-mp-killfeed]');
  const mpPanelEl = root.querySelector('[data-mp-panel]');
  const mpRoomLabelEl = root.querySelector('[data-mp-room-label]');
  const mpTransportEl = root.querySelector('[data-mp-transport]');
  const mpBoardEl = root.querySelector('[data-mp-board]');
  const mpCommsEl = root.querySelector('[data-mp-comms]');

  const photoBarEl = root.querySelector('[data-photo-bar]');
  const photoToolbarEl = root.querySelector('[data-photo-toolbar]');
  const photoFovInput = root.querySelector('[data-photo-fov]');
  const photoRollInput = root.querySelector('[data-photo-roll]');
  const photoBloomInput = root.querySelector('[data-photo-bloom]');
  const toolbarStatusEl = root.querySelector('[data-toolbar-status]');

  const talentsDialog = root.querySelector('[data-talents-dialog]');
  const talentsRankEl = root.querySelector('[data-talents-rank]');
  const talentsPointsEl = root.querySelector('[data-talents-points]');
  const talentsShardsEl = root.querySelector('[data-talents-shards]');
  const talentsXpFill = root.querySelector('[data-talents-xp-fill]');
  const talentsXpLabel = root.querySelector('[data-talents-xp-label]');
  const talentTreesGrid = root.querySelector('[data-talent-trees-grid]');
  const upgradesGrid = root.querySelector('[data-upgrades-grid]');

  const arenaDialog = root.querySelector('[data-arena-dialog]');
  const firstFlightDialog = root.querySelector('[data-space-first-flight-dialog]');
  const mpCallsignInput = root.querySelector('[data-mp-callsign]');
  const mpRoomCodeInput = root.querySelector('[data-mp-room-code]');
  const mpFillBotsInput = root.querySelector('[data-mp-fill-bots]');
  const mpArenaListEl = root.querySelector('[data-mp-arena-list]');
  const sortieDateEl = root.querySelector('[data-sortie-date]');
  const sortieTitleEl = root.querySelector('[data-sortie-title]');
  const sortieSubEl = root.querySelector('[data-sortie-sub]');
  const sortieMetaEl = root.querySelector('[data-sortie-meta]');
  const sortieLaunchBtn = root.querySelector('[data-launch-sortie]');
  const sortieFreshBtn = root.querySelector('[data-launch-fresh-sortie]');
  const resultBoardBtn = root.querySelector('[data-lb-scope="result"]');
  const sortieResultEl = root.querySelector('[data-sortie-result]');
  const sortieResultTitleEl = root.querySelector('[data-sortie-result-title]');
  const sortieCallsignInput = root.querySelector('[data-sortie-callsign]');
  const lbListEl = root.querySelector('[data-lb-list]');
  const dossierDescentBtn = root.querySelector('[data-dossier-descent-btn]');

  let activeDossierBody = null;
  let lastSortieOutcome = readCompletedSortie();
  const sortieSubmitStatus = root.querySelector('[data-sortie-submit-status]');
  let activeLbScope = 'daily';
  let leaderboardRequest = 0;
  const locale = root.dataset.locale || 'en';

  const hudShieldVal = root.querySelector('[data-hud-shield-val]');
  const hudShieldBar = root.querySelector('[data-hud-shield-bar]');
  const hudHullVal = root.querySelector('[data-hud-hull-val]');
  const hudHullBar = root.querySelector('[data-hud-hull-bar]');
  const hudSpeed = root.querySelector('[data-hud-speed]');
  const hudSpeedUnit = root.querySelector('[data-hud-speed-unit]');
  const hudThrottleBar = root.querySelector('[data-hud-throttle-bar]');
  const hudBoostBar = root.querySelector('[data-hud-boost-bar]');
  const hudHeatBar = root.querySelector('[data-hud-heat-bar]');
  const hudMissileCd = root.querySelector('[data-hud-missile-cd]');
  const hudUltName = root.querySelector('[data-hud-ult-name]');
  const hudUltCd = root.querySelector('[data-hud-ult-cd]');
  const mobShield = root.querySelector('[data-mob-shield]');
  const mobShieldBar = root.querySelector('[data-mob-shield-bar]');
  const mobHull = root.querySelector('[data-mob-hull]');
  const mobHullBar = root.querySelector('[data-mob-hull-bar]');
  const mobSpeed = root.querySelector('[data-mob-speed]');
  const mobSpeedUnit = root.querySelector('[data-mob-speed-unit]');
  const touchMslCd = root.querySelector('[data-touch-msl-cd]');
  const touchUltCd = root.querySelector('[data-touch-ult-cd]');
  const throttleRail = root.querySelector('[data-touch-throttle]');
  const throttleFill = root.querySelector('[data-throttle-fill]');
  const throttleThumb = root.querySelector('[data-throttle-thumb]');

  const dossierEl = root.querySelector('[data-space-dossier]');
  const dossierType = root.querySelector('[data-dossier-type]');
  const dossierTitle = root.querySelector('[data-dossier-title]');
  const dossierSub = root.querySelector('[data-dossier-sub]');
  const dossierBody = root.querySelector('[data-dossier-body]');
  const dossierFacts = root.querySelector('[data-dossier-facts]');
  const dossierAtlasLink = root.querySelector('[data-dossier-atlas-link]');

  const starMapHost = root.querySelector('[data-space-starmap]');
  const settingsEl = root.querySelector('[data-space-settings]');
  const gameoverEl = root.querySelector('[data-space-gameover]');
  const touchHud = root.querySelector('[data-space-touch]');
  const audioBtn = root.querySelector('[data-toggle-audio]');

  const settingMouseSteer = root.querySelector('[data-setting-mouse-steer]');
  const settingBloom = root.querySelector('[data-setting-bloom]');
  const settingInvert = root.querySelector('[data-setting-invert]');
  const settingFps = root.querySelector('[data-setting-fps]');
  const settingQuality = root.querySelector('[data-setting-quality]');

  const isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches;
  const isCompactMobile = () => isTouchDevice || window.innerWidth <= 768;

  function showBanner(kicker, title, duration = 3200) {
    if (!bannerEl) return;
    bannerKicker.textContent = kicker;
    bannerTitle.textContent = title;
    bannerEl.hidden = false;
    clearTimeout(bannerTimeout);
    bannerTimeout = setTimeout(() => {
      bannerEl.hidden = true;
    }, duration);
  }

  function renderDossier(body, meta = {}) {
    if (!dossierEl || !body) return;
    dossierType.textContent = body.type === 'station' ? 'ORBITAL STATION SCAN' : body.type === 'moon' ? 'LUNAR TELEMETRY' : 'PLANETARY LORE SCAN';
    dossierTitle.textContent = body.loreTitle || body.name;
    dossierSub.textContent = body.subtitle || '';
    dossierBody.textContent = body.loreSummary || '';
    dossierFacts.innerHTML = '';
    const ul = document.createElement('ul');
    ul.style.margin = '0';
    ul.style.padding = '0';
    for (const fact of body.loreFacts || []) {
      const li = document.createElement('li');
      li.textContent = fact;
      ul.appendChild(li);
    }
    dossierFacts.appendChild(ul);
    activeDossierBody = body;
    const route = meta?.descentRoute || getOrbitalDescentRoute(body, locale);
    dossierAtlasLink.href = route.atlasUrl;
    dossierAtlasLink.textContent = `Explore ${body.name} in Atlas ↗`;
    if (dossierDescentBtn) {
      dossierDescentBtn.hidden = !route.canDescend;
      dossierDescentBtn.textContent = route.supportsAtmosphericFlight
        ? `Enter ${body.name} Atmosphere`
        : `Descend to ${body.name}`;
    }

    // Wire real Astral Chronicle Voice Narration bar when verified audio-tour clip exists!
    const voiceUrl = meta?.voiceUrl || engine.audio.getVoiceoverUrl?.(body.id) || null;
    activeDossierVoiceBodyId = voiceUrl ? body.id : null;
    if (dossierVoiceBar) {
      dossierVoiceBar.hidden = !voiceUrl;
      if (voiceUrl && dossierVoiceBtn && dossierVoiceLabel) {
        dossierVoiceBtn.setAttribute('aria-pressed', 'true');
        dossierVoiceLabel.textContent = 'Playing Astral Chronicle Narration';
      }
    }

    dossierEl.hidden = false;
  }

  let hitmarkerTimer = 0;
  let threatArcTimer = 0;
  let wingmanTimer = 0;
  let orbitalTransTimer = 0;
  let orbitalTransFadeTimer = 0;
  let hangarCockpitPreview = false;
  let lastHudKills = 0;
  let lastTransitionFxAt = 0;

  // Inspect URL query params for seamless planetary-flight -> orbital ascent (?fromOrbit=1&ship=...&system=...&body=...&cam=...)
  const pendingOrbitAscent = (() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromOrbit = params.get('fromOrbit');
      if (fromOrbit !== '1' && fromOrbit !== 'true') return null;
      const rawSystem = params.get('system') || params.get('systemId') || undefined;
      const systemId = rawSystem === 'mardum-rift' ? 'mardum-front' : rawSystem;
      const rawCam = (params.get('cam') || params.get('camera') || '').trim().toLowerCase();
      const cameraMode = rawCam === 'first' || rawCam === 'third' ? rawCam : undefined;
      return {
        shipId: params.get('ship') || params.get('shipId') || undefined,
        systemId,
        bodyId: params.get('body') || params.get('bodyId') || undefined,
        cameraMode,
      };
    } catch {
      return null;
    }
  })();
  let orbitAscentLaunched = false;

  function triggerHitmarker(ev = 'hull') {
    if (!hitmarkerEl) return;
    let type = 'hull';
    if (typeof ev === 'string') {
      type = ev;
    } else if (ev && typeof ev === 'object') {
      if (ev.kill || ev.isKill || ev.type === 'kill' || ev.kind === 'kill') type = 'kill';
      else if (ev.crit || ev.isCrit || ev.type === 'crit' || ev.kind === 'crit') type = 'crit';
      else if (ev.type === 'shield' || ev.kind === 'shield' || ev.shield) type = 'shield';
      else if (typeof ev.type === 'string') type = ev.type;
      else if (typeof ev.kind === 'string') type = ev.kind;
    }
    hitmarkerEl.dataset.hitType = type;
    hitmarkerEl.classList.remove('is-active');
    void hitmarkerEl.getBoundingClientRect();
    hitmarkerEl.classList.add('is-active');
    clearTimeout(hitmarkerTimer);
    hitmarkerTimer = setTimeout(() => {
      hitmarkerEl.classList.remove('is-active');
    }, type === 'kill' ? 380 : 210);
  }

  function triggerIncomingThreat(ev = 0) {
    if (!threatArcEl) return;
    const azimuthRad = typeof ev === 'number'
      ? ev
      : Number(ev?.azimuthRad ?? ev?.angleRad ?? ev?.angle ?? 0);
    const severity = (ev && typeof ev === 'object' && ev.severity) || 'normal';
    threatArcEl.style.setProperty('--threat-angle', `${Number.isFinite(azimuthRad) ? azimuthRad : 0}rad`);
    threatArcEl.dataset.severity = severity;
    threatArcEl.classList.remove('is-active');
    void threatArcEl.getBoundingClientRect();
    threatArcEl.classList.add('is-active');
    clearTimeout(threatArcTimer);
    threatArcTimer = setTimeout(() => {
      threatArcEl.classList.remove('is-active');
    }, 660);
  }

  function showWingmanChatter(ev) {
    if (!wingmanToastEl || !ev) return;
    const speaker = (typeof ev === 'object' ? (ev.speaker || ev.callsign || ev.name) : null) || 'EXARCH MALADAAR';
    const rawLine = typeof ev === 'string' ? ev : (ev.line || ev.message || ev.text || '');
    if (!rawLine) return;
    const formattedLine = /^["“].*["”]$/.test(rawLine.trim()) ? rawLine.trim() : `"${rawLine.trim()}"`;
    if (wingmanSpeakerEl) wingmanSpeakerEl.textContent = String(speaker).toUpperCase();
    if (wingmanLineEl) wingmanLineEl.textContent = formattedLine;
    wingmanToastEl.dataset.faction = (typeof ev === 'object' && ev.faction) ? String(ev.faction) : 'light';
    wingmanToastEl.hidden = false;
    wingmanToastEl.classList.remove('is-leaving');
    clearTimeout(wingmanTimer);
    const dur = (typeof ev === 'object' && Number(ev.duration)) || 3600;
    wingmanTimer = setTimeout(() => {
      wingmanToastEl.classList.add('is-leaving');
      setTimeout(() => {
        if (wingmanToastEl.classList.contains('is-leaving')) {
          wingmanToastEl.hidden = true;
          wingmanToastEl.classList.remove('is-leaving');
        }
      }, 260);
    }, dur);
  }

  function showOrbitalTransition(fx = {}) {
    if (!orbitalTransitionEl) return;
    const rawMode = fx?.mode || fx?.kind;
    const mode = (rawMode === 'ascent-arrive' || rawMode === 'ascent') ? 'ascent-arrive' : 'reentry';
    lastTransitionFxAt = performance.now();

    orbitalTransitionEl.dataset.mode = mode;
    if (fx?.color) {
      orbitalTransitionEl.style.setProperty('--trans-color', fx.color);
    } else {
      orbitalTransitionEl.style.setProperty('--trans-color', mode === 'reentry' ? '#ff7c2b' : '#58d6ff');
    }
    if (orbitalTransKicker) {
      orbitalTransKicker.textContent = fx?.kicker
        || (mode === 'reentry' ? 'ATMOSPHERIC RE-ENTRY' : 'ORBITAL INSERTION COMPLETE');
    }
    if (orbitalTransTitle) {
      orbitalTransTitle.textContent = fx?.title
        || (mode === 'reentry' ? 'HEAT SHIELDS NOMINAL' : 'GREAT DARK BEYOND');
    }
    if (orbitalTransSub) {
      orbitalTransSub.textContent = fx?.subtitle
        || (fx?.bodyName
          ? (mode === 'reentry'
            ? `${String(fx.bodyName).toUpperCase()} · ATMOSPHERIC DESCENT VECTOR`
            : `${String(fx.bodyName).toUpperCase()} · LOW ORBIT STABILIZED`)
          : '');
    }

    const hasProgress = typeof fx?.progress === 'number';
    const progress = hasProgress ? Math.max(0, Math.min(1, fx.progress)) : 0;
    orbitalTransitionEl.style.setProperty('--trans-progress', hasProgress ? String(progress) : (mode === 'reentry' ? '0.6' : '0'));
    orbitalTransitionEl.hidden = false;
    orbitalTransitionEl.classList.add('is-active');

    // Continuous progress updates from engine loop:
    // - 'ascent-arrive': smoothly fade out near completion so Space Sim opens cleanly
    // - 'reentry': stay luminous/opaque through p=1.0 so it bridges seamlessly into Flight Mode's frame-0 veil!
    if (hasProgress && progress > 0) {
      if (mode !== 'reentry' && progress >= 0.78) {
        orbitalTransitionEl.classList.add('is-fading');
      } else {
        orbitalTransitionEl.classList.remove('is-fading');
      }
      if (mode !== 'reentry' && progress >= 1) {
        clearTimeout(orbitalTransTimer);
        clearTimeout(orbitalTransFadeTimer);
        orbitalTransTimer = setTimeout(() => {
          orbitalTransitionEl.hidden = true;
          orbitalTransitionEl.classList.remove('is-active', 'is-fading');
        }, 280);
      }
      return;
    }

    clearTimeout(orbitalTransTimer);
    clearTimeout(orbitalTransFadeTimer);
    orbitalTransitionEl.classList.remove('is-fading');

    const totalMs = Number(fx?.duration) || (mode === 'reentry' ? 2400 : 1850);
    orbitalTransFadeTimer = setTimeout(() => {
      orbitalTransitionEl.classList.add('is-fading');
    }, Math.max(450, totalMs - 520));
    orbitalTransTimer = setTimeout(() => {
      orbitalTransitionEl.hidden = true;
      orbitalTransitionEl.classList.remove('is-active', 'is-fading');
    }, totalMs);
  }

  function setHangarCockpitPreviewState(next) {
    const enabled = Boolean(next);
    hangarCockpitPreview = enabled;
    engine?.setHangarCockpitPreview?.(enabled);
    menuEl?.classList.toggle('is-cockpit-preview', enabled);
    if (hangarCockpitBtn) {
      hangarCockpitBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    }
    if (hangarCockpitLabel) {
      hangarCockpitLabel.textContent = enabled ? 'Inspect Exterior Hull' : 'Inspect Bridge Interior';
    }
    if (hangarStageHint) {
      const span = hangarStageHint.querySelector('span');
      if (span) {
        span.textContent = enabled
          ? 'Bridge Interior Preview · Drag to look around'
          : 'Drag to inspect vessel · Scroll to zoom';
      }
    }
  }

  function isInFirstPersonCockpit() {
    const camMode = engine?.getCameraMode?.() ?? engine?.cockpit?.mode ?? root.dataset.camera;
    return camMode === 'first';
  }

  function unlockSpaceAchievement(eventId) {
    try {
      unlockGameAchievement(eventId);
    } catch {
      // Never block flight loop if storage/toast is unavailable
    }
  }

  function awardBossDefeatedAchievements(bossInfo = {}) {
    unlockSpaceAchievement('space-capital-slayer');
    const bossType = String(bossInfo?.bossType || bossInfo?.type || '').toLowerCase();
    const sysId = String(bossInfo?.systemId || engine?.currentSystem?.id || '').toLowerCase();
    const bossName = String(bossInfo?.bossName || bossInfo?.name || bossInfo?.title || '').toLowerCase();
    if (
      bossType === 'tempest-keep'
      || sysId === 'outland-nether'
      || bossName.includes('tempest keep')
      || bossName.includes('the eye')
    ) {
      unlockSpaceAchievement('space-tempest-keep');
    }
  }

  function triggerBarrelRollWithAchievements(dir) {
    const res = engine.triggerBarrelRoll?.(dir);
    if (isInFirstPersonCockpit()) {
      unlockSpaceAchievement('space-cockpit-ace');
    }
    return res;
  }

  function clearFromOrbitQueryParam() {
    try {
      const url = new URL(window.location.href);
      let mutated = false;
      for (const key of ['fromOrbit', 'cam', 'camera']) {
        if (url.searchParams.has(key)) {
          url.searchParams.delete(key);
          mutated = true;
        }
      }
      if (mutated) {
        window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {
      // Ignore history API restrictions
    }
  }

  async function performAutoAscentIfNeeded() {
    if (!pendingOrbitAscent || orbitAscentLaunched) return;
    orbitAscentLaunched = true;
    const { shipId, systemId, bodyId, cameraMode } = pendingOrbitAscent;
    const beforeFxAt = lastTransitionFxAt;
    if (typeof engine.launchFromOrbit === 'function') {
      await engine.launchFromOrbit({ shipId, systemId, bodyId, cameraMode });
      if (lastTransitionFxAt === beforeFxAt) {
        showOrbitalTransition({
          mode: 'ascent-arrive',
          bodyName: bodyId || systemId || '',
        });
      }
    } else {
      if (shipId) {
        await engine.selectShip(shipId);
      }
      if (systemId) {
        engine.loadSystem(systemId, { spawnEnemies: true });
      }
      engine.startImmediate();
      showOrbitalTransition({
        mode: 'ascent-arrive',
        bodyName: bodyId || systemId || '',
      });
    }
    clearFromOrbitQueryParam();
    requestAnimationFrame(() => {
      delete document.documentElement.dataset.orbitAscending;
      document.documentElement.style.removeProperty('--orbit-boot-color');
    });
  }

  function syncPhaseUi(phase) {
    if (root.dataset.phase === 'error') return;
    releaseControls();
    if (phase === 'menu' && orbitalTransitionEl) {
      clearTimeout(orbitalTransTimer);
      clearTimeout(orbitalTransFadeTimer);
      orbitalTransitionEl.hidden = true;
      orbitalTransitionEl.classList.remove('is-active', 'is-fading');
    }
    root.dataset.phase = phase;
    loaderEl.hidden = phase !== 'loading';
    menuEl.hidden = phase !== 'menu';
    cinematicEl.hidden = phase !== 'cinematic';
    hudEl.hidden = phase !== 'playing' && phase !== 'warping';
    gameoverEl.hidden = phase !== 'gameover';
    if (phase !== 'menu' && hangarCockpitPreview) {
      setHangarCockpitPreviewState(false);
    }
    if (touchHud) {
      touchHud.hidden = !isCompactMobile() || phase !== 'playing';
    }
    fxLayer?.classList.toggle('is-warping', phase === 'warping');
    if (phase === 'warping') {
      if (hudSpeed) hudSpeed.textContent = 'WARP ×8.4';
      if (hudSpeedUnit) hudSpeedUnit.textContent = 'SLIPSTREAM';
      if (mobSpeed) mobSpeed.textContent = 'WARP ×8.4';
      if (mobSpeedUnit) mobSpeedUnit.textContent = '';
    } else {
      if (hudSpeedUnit) hudSpeedUnit.textContent = 'M/S';
      if (mobSpeedUnit) mobSpeedUnit.textContent = 'M/S';
    }
    if (phase === 'menu' && pendingOrbitAscent && !orbitAscentLaunched) {
      performAutoAscentIfNeeded().catch(showLaunchFailure);
    }
  }

  // Boot Core 3D Engine
  const engine = createSpaceSimEngine({
    viewport,
    callbacks: {
      onLaunchFailure: showLaunchFailure,
      onLoadProgress(pct, label) {
        if (loaderFill) loaderFill.style.width = `${pct}%`;
        if (loaderBar) loaderBar.setAttribute('aria-valuenow', String(pct));
        if (loaderStatus) loaderStatus.textContent = label;
        if (pct >= 100 && pendingOrbitAscent && !orbitAscentLaunched) {
          setTimeout(() => performAutoAscentIfNeeded().catch(showLaunchFailure), 60);
        }
      },
      onPhaseChange: syncPhaseUi,
      onBeforeWarp() {
        closeStarMap();
        settingsEl.hidden = true;
        dossierEl.hidden = true;
      },
      onCameraChange(mode) {
        root.dataset.camera = mode;
        if (cameraLabel) {
          cameraLabel.textContent = mode === 'first' ? '3rd Person' : 'Cockpit';
        }
      },
      onShipChanged(ship, discovered) {
        updateShipDossier(ship, discovered);
        syncRosterSelection(ship.id);
      },
      onSystemChanged(sys) {
        if (hudSector) hudSector.textContent = sys.name.toUpperCase();
        starMap?.updateState({
          currentSystemId: sys.id,
          chartedSystems: engine.chartedSystems,
          discoveredBodies: engine.scannedBodies,
        });
      },
      onCinematicCaption(kicker, line) {
        if (cinematicKicker) cinematicKicker.textContent = kicker;
        if (cinematicLine) cinematicLine.textContent = line;
      },
      onBanner(kicker, title, duration) {
        showBanner(kicker, title, duration);
        if (String(kicker || '').toUpperCase().includes('CAPITAL BOSS DESTROYED')) {
          awardBossDefeatedAchievements({ bossName: title, systemId: engine?.currentSystem?.id });
        }
      },
      onLoreDossier(body, meta) {
        renderDossier(body, meta);
        unlockSpaceAchievement('space-first-flight');
      },
      onDamageFeedback() {
        fxLayer?.classList.add('is-damaged');
        setTimeout(() => fxLayer?.classList.remove('is-damaged'), 220);
      },
      onHitmarker(ev) {
        triggerHitmarker(ev);
      },
      onIncomingThreat(ev) {
        triggerIncomingThreat(ev);
      },
      onWingmanChatter(ev) {
        showWingmanChatter(ev);
      },
      onTransitionFx(fx) {
        showOrbitalTransition(fx);
      },
      onEnemyKilled() {
        if (isInFirstPersonCockpit()) {
          unlockSpaceAchievement('space-cockpit-ace');
        }
      },
      onBossDefeated(boss) {
        awardBossDefeatedAchievements(boss);
      },
      onFps(fps) {
        if (fpsPill) fpsPill.textContent = `${fps} FPS`;
      },
      onProgressionChange(pState) {
        syncProgressionUi(pState);
      },
      onPhotoModeChange(pm) {
        releaseControls();
        syncPhotoModeUi(pm);
      },
      onKillFeed(ev) {
        pushKillFeedItem(ev);
        if (ev?.isLocalKiller && isInFirstPersonCockpit()) {
          unlockSpaceAchievement('space-cockpit-ace');
        }
      },
      onSortieComplete(outcome) {
        lastSortieOutcome = outcome;
        saveCompletedSortie(outcome);
        if (sortieSubmitStatus) sortieSubmitStatus.textContent = '';
        openArenaDialog('sortie');
      },
      onHudUpdate(data) {
        if (typeof data.kills === 'number' && data.kills > lastHudKills) {
          if (data.cameraMode === 'first' || isInFirstPersonCockpit()) {
            unlockSpaceAchievement('space-cockpit-ace');
          }
        }
        lastHudKills = typeof data.kills === 'number' ? data.kills : lastHudKills;
        renderHudFrame(data);
      },
    },
  });

  // ── 3D HOLOGRAPHIC STAR MAP (EVE ONLINE x FEL HAMMER) ─────────────────
  let starMap = null;
  function createStarMap() {
    return createHoloStarMap({
      THREE: engine.THREE,
      container: starMapHost,
      systems: STAR_SYSTEMS,
      currentSystemId: engine.currentSystem.id,
      chartedSystems: engine.chartedSystems,
      discoveredBodies: engine.scannedBodies,
      audio: engine.audio,
      onSelectWarp(systemId) {
        closeStarMap();
        engine.triggerWarp(systemId);
      },
      onSelectBodyWarp(systemId, bodyId) {
        closeStarMap();
        engine.warpToBody(systemId, bodyId);
      },
      onClose() {
        closeStarMap();
      },
    });
  }

  function openStarMap() {
    if (!starMapHost) return;
    try {
      starMap ??= createStarMap();
    } catch {
      starMapHost.replaceChildren();
      showBanner('STAR MAP UNAVAILABLE', 'Close other 3D tabs and try again.');
      return;
    }
    if (engine.phase === 'menu' || engine.phase === 'cinematic') {
      engine.startImmediate();
    }
    releaseControls();
    starMapHost.hidden = false;
    engine.setPaused(true);
    starMap.open({
      currentSystemId: engine.currentSystem.id,
      chartedSystems: engine.chartedSystems,
      discoveredBodies: engine.scannedBodies,
    });
  }

  function closeStarMap() {
    if (!starMap) return;
    starMap.close();
    starMapHost.hidden = true;
    engine.setPaused(!settingsEl.hidden || talentsDialog?.open || arenaDialog?.open);
  }

  // ── HANGAR ROSTER & SHIP DOSSIER ──────────────────────────────────────
  function updateShipDossier(ship, discoveredFlag) {
    const discovered = typeof discoveredFlag === 'boolean'
      ? discoveredFlag
      : engine.atlasDiscoveries.has(ship.sightingId);
    elShipFaction.textContent = String(ship.faction || 'Lightforged').toUpperCase();
    elShipName.textContent = ship.name;
    elShipClass.textContent = `${ship.class || ship.title}`;
    elShipBadge.hidden = !discovered;
    elShipBadge.style.display = discovered ? '' : 'none';
    elShipLore.textContent = ship.lore || '';

    const speedPct = clamp((ship.boostSpeed / 750) * 100, 22, 100);
    const agilityPct = clamp((ship.turnRate / 2.9) * 100, 22, 100);
    const dps = (ship.primaryWeapon?.damage || 40) * (ship.primaryWeapon?.fireRate || 6);
    const firePct = clamp((dps / 320) * 100, 25, 100);
    const shieldPct = clamp(((ship.maxShield + ship.maxHull) / 3350) * 100, 25, 100);

    elStatSpeed.style.width = `${Math.round(speedPct)}%`;
    elStatAgility.style.width = `${Math.round(agilityPct)}%`;
    elStatFirepower.style.width = `${Math.round(firePct)}%`;
    elStatShields.style.width = `${Math.round(shieldPct)}%`;

    elUltName.textContent = ship.ultimateName || 'Signature Ultimate';
    elUltDesc.textContent = ULTIMATE_DESCRIPTIONS[ship.ultimate] || '';
  }

  function syncRosterSelection(activeId) {
    if (!shipListEl) return;
    for (const btn of shipListEl.querySelectorAll('[data-ship-id]')) {
      btn.setAttribute('aria-selected', btn.dataset.shipId === activeId ? 'true' : 'false');
    }
  }

  function buildHangarRoster() {
    if (!shipListEl) return;
    shipListEl.innerHTML = '';
    let discoveredCount = 0;

    for (const ship of PLAYABLE_SHIPS) {
      const discovered = engine.atlasDiscoveries.has(ship.sightingId);
      if (discovered) discoveredCount += 1;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'space-ship-card';
      btn.dataset.shipId = ship.id;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', ship.id === engine.selectedShip.id ? 'true' : 'false');
      btn.innerHTML = `
        <div class="space-ship-card-top">
          <strong>${ship.name}</strong>
          ${discovered ? '<span class="space-atlas-badge">Atlas</span>' : ''}
        </div>
        <small>${ship.class || ship.title}</small>
      `;
      btn.addEventListener('click', () => {
        engine.audio.unlock();
        engine.audio.playUiClick();
        engine.selectShip(ship.id);
      });
      shipListEl.appendChild(btn);
    }

    if (atlasCountEl) {
      atlasCountEl.textContent = `${discoveredCount} / ${PLAYABLE_SHIPS.length} Atlas Ships`;
    }
    updateShipDossier(engine.selectedShip, engine.atlasDiscoveries.has(engine.selectedShip.sightingId));
  }

  buildHangarRoster();

  // ── HUD RENDERING (PROJECTED TARGET BOXES, LEAD PIP, ARROWS, BARS) ────
  function renderHudFrame(d) {
    const compact = isCompactMobile();
    if (hudCompass) hudCompass.textContent = formatCompass(d.headingDeg, compact);
    if (hudNearest && d.nearestBody) {
      hudNearest.textContent = `Near ${d.nearestBody.name}`;
    }
    if (hudScore) hudScore.textContent = `${d.score.toLocaleString()} PTS`;

    if (d.mission) {
      missionTag.textContent = `DIRECTIVE ${d.mission.index} · ${d.mission.commander.toUpperCase()}`;
      missionTitle.textContent = d.mission.title;
      missionObj.textContent = d.mission.briefing;
      const pct = Math.min(100, Math.round((d.missionProgress / Math.max(1, d.mission.targetCount)) * 100));
      missionFill.style.width = `${pct}%`;
      if (missionStep) missionStep.textContent = `${d.missionProgress} / ${d.mission.targetCount}`;
    } else {
      missionTag.textContent = 'FREE EXPLORATION';
      missionTitle.textContent = 'Grand Admiral of the Cosmos';
      missionObj.textContent = 'All directives complete! Roam all 12 star sectors or engage Legion fleets at will.';
      missionFill.style.width = '100%';
      if (missionStep) missionStep.textContent = 'COMPLETE';
    }
    if (hudExploration) {
      hudExploration.textContent = `${d.scannedCount || 0} Scanned · ${d.relicCount || 0} Relics`;
    }

    const loreOpen = Boolean(dossierEl && !dossierEl.hidden);
    const inPhoto = Boolean(d.photoMode?.active);

    // Low-Atmosphere / Low-Orbit Visual Transition + Altitude Readout + Enter Atmosphere Action!
    const lowOrbit = d.lowOrbit;
    if (atmoFxLayer) {
      if (lowOrbit?.active && !inPhoto) {
        atmoFxLayer.style.setProperty('--atmo-color', lowOrbit.color || '#52d2ff');
        atmoFxLayer.style.setProperty('--atmo-alpha', String(clamp(lowOrbit.intensity * 0.78, 0.14, 0.78)));
        atmoFxLayer.classList.add('is-active');
      } else {
        atmoFxLayer.classList.remove('is-active');
      }
    }
    if (lowOrbitPill) {
      if (lowOrbit?.active && !inPhoto) {
        lowOrbitPill.hidden = false;
        lowOrbitPill.classList.toggle('is-solar', Boolean(lowOrbit.isSun));
        if (lowOrbitLabel) {
          lowOrbitLabel.textContent = lowOrbit.isSun
            ? `SOLAR CORONA · ${(lowOrbit.body?.name || 'STAR').toUpperCase()}`
            : `LOW ORBIT · ${(lowOrbit.body?.name || 'WORLD').toUpperCase()}`;
        }
        if (lowOrbitAlt) lowOrbitAlt.textContent = `ALT ${lowOrbit.altitudeKm} KM`;
      } else {
        lowOrbitPill.hidden = true;
      }
    }

    if (d.scannableBody && !loreOpen && !inPhoto) {
      scanPromptBtn.hidden = false;
      scanLabel.textContent = compact
        ? `SCAN ${d.scannableBody.name.toUpperCase()}`
        : `Press [F] to Scan ${d.scannableBody.name}`;
    } else {
      scanPromptBtn.hidden = true;
    }

    const descentTarget = lowOrbit?.active && !lowOrbit.isSun && lowOrbit.descentRoute?.canDescend
      ? lowOrbit.body
      : null;
    if (descentPromptBtn) {
      if (descentTarget && !loreOpen && !inPhoto) {
        descentPromptBtn.hidden = false;
        if (descentLabel) {
          descentLabel.textContent = compact
            ? `DESCEND · ${descentTarget.name.toUpperCase()}`
            : `Dive Into ${descentTarget.name} or Press [Enter]`;
        }
      } else {
        descentPromptBtn.hidden = true;
      }
    }

    // Capital Ship Boss Encounter Telemetry Bar
    if (bossBarEl) {
      const boss = d.boss;
      if (boss && !inPhoto && !compact) {
        bossBarEl.hidden = false;
        if (bossNameEl) bossNameEl.textContent = boss.name.toUpperCase();
        if (bossTitleEl) bossTitleEl.textContent = boss.title || 'Sector Capital Dreadnought';
        if (bossPhaseEl) bossPhaseEl.textContent = boss.phaseLabel || `PHASE ${boss.phase}`;
        if (bossShieldFill) bossShieldFill.style.width = `${Math.round(clamp(boss.shieldPct ?? 0, 0, 1) * 100)}%`;
        if (bossHullFill) bossHullFill.style.width = `${Math.round(clamp(boss.hpPct ?? 0, 0, 1) * 100)}%`;
        if (bossSubsEl && Array.isArray(boss.subsystems)) {
          bossSubsEl.innerHTML = boss.subsystems.map((sub) => {
            const pct = Math.round(clamp(sub.hpPct ?? 0, 0, 1) * 100);
            const cls = !sub.alive ? 'is-dead' : sub.isLocked ? 'is-locked' : '';
            return `<span class="space-boss-sub-chip ${cls}"><i></i>${sub.name} · ${sub.alive ? `${pct}%` : 'OFFLINE'}</span>`;
          }).join('');
        }
      } else {
        bossBarEl.hidden = true;
      }
    }

    // Interactive Reactor Power Triangle Buttons
    if (d.powerState?.mode) {
      for (const btn of powerBtns) {
        btn.setAttribute('aria-pressed', btn.dataset.powerMode === d.powerState.mode ? 'true' : 'false');
      }
    }

    // Countermeasure Flares Indicator ([C] FLARES + 3 glowing pips)
    if (flareBtn && flarePipsEl) {
      const flareInfo = d.flares && typeof d.flares === 'object' ? d.flares : null;
      const maxCharges = flareInfo?.maxCharges ?? d.maxFlareCharges ?? 3;
      const charges = clamp(
        Math.round(flareInfo?.charges ?? d.flareCharges ?? d.flares ?? maxCharges),
        0,
        maxCharges,
      );
      const flareCd = Number(flareInfo?.cooldown ?? d.flareCooldown ?? 0);
      const pips = flarePipsEl.children;
      for (let i = 0; i < pips.length; i += 1) {
        pips[i].classList.toggle('is-ready', i < charges);
      }
      flareBtn.classList.toggle('is-empty', charges <= 0);
      flareBtn.classList.toggle('is-cooling', flareCd > 0.05 && charges > 0);
      flareBtn.disabled = charges <= 0 && flareCd > 0.05;
    }

    // Compact Live Pilot Level & XP Strip
    if (d.progression) {
      if (hudLevelEl) hudLevelEl.textContent = `LV ${d.progression.level}`;
      if (hudXpBarEl) hudXpBarEl.style.width = `${Math.round(clamp(d.progression.xpPct || 0, 0, 1) * 100)}%`;
      if (hudShardsEl) hudShardsEl.textContent = `${d.progression.shards}✦`;
    }

    // Live Online Multiplayer Arena Scoreboard
    if (mpPanelEl) {
      const mp = d.multiplayer;
      if (mp?.active && !inPhoto) {
        mpPanelEl.hidden = false;
        if (mpKillfeedEl) mpKillfeedEl.hidden = false;
        if (mpRoomLabelEl) mpRoomLabelEl.textContent = `${mp.roomId.toUpperCase()} · ${mp.pilotCount} PILOTS`;
        if (mpTransportEl) {
          const status = {
            websocket: 'Online',
            'http-relay': mp.connected ? 'Online' : 'Connecting…',
            connecting: 'Connecting…',
            'offline-arena': 'Offline',
            full: 'Arena full',
          }[mp.transport] || '';
          if (mpTransportEl.textContent !== status) mpTransportEl.textContent = status;
        }
        if (mpBoardEl && Array.isArray(mp.scoreboard)) {
          mpBoardEl.innerHTML = mp.scoreboard.slice(0, 6).map((row) => `
            <li class="${row.isLocal ? 'is-self' : ''}">
              <span class="space-mp-name">${escapeHtml(row.callsign)}${row.isBot ? ' <small>ACE</small>' : ''}</span>
              <span class="space-mp-kd">${row.kills}K · ${row.score}</span>
            </li>
          `).join('');
        }
      } else {
        mpPanelEl.hidden = true;
      }
    }

    const sPct = Math.round(clamp(d.shieldPct, 0, 1) * 100);
    const hPct = Math.round(clamp(d.hullPct, 0, 1) * 100);
    hudShieldVal.textContent = `${sPct}%`;
    hudShieldBar.style.width = `${sPct}%`;
    hudHullVal.textContent = `${hPct}%`;
    hudHullBar.style.width = `${hPct}%`;
    hudSpeed.textContent = String(d.speed);
    if (mobShield) mobShield.textContent = `${sPct}%`;
    if (mobShieldBar) mobShieldBar.style.width = `${sPct}%`;
    if (mobHull) mobHull.textContent = `${hPct}%`;
    if (mobHullBar) mobHullBar.style.width = `${hPct}%`;
    if (mobSpeed) mobSpeed.textContent = String(d.speed);

    const thrPct = Math.round(clamp(d.throttle, 0, 1) * 100);
    hudThrottleBar.style.width = `${thrPct}%`;
    if (throttleFill) throttleFill.style.height = `${thrPct}%`;
    if (throttleThumb) throttleThumb.style.bottom = `calc(${thrPct}% - 10px)`;

    hudBoostBar.style.width = `${Math.round(clamp(d.boostPct, 0, 1) * 100)}%`;
    hudHeatBar.style.width = `${Math.round(clamp(d.weaponHeat, 0, 1) * 100)}%`;

    const mslReady = d.missileCooldown <= 0.05;
    const ultReady = d.ultCooldown <= 0.05;
    hudMissileCd.textContent = mslReady ? 'READY' : `${d.missileCooldown.toFixed(1)}S`;
    hudUltName.textContent = ULTIMATE_SHORT_LABELS[engine.selectedShip?.ultimate] || 'ULTIMATE';
    hudUltCd.textContent = ultReady ? 'READY' : `${Math.ceil(d.ultCooldown)}S`;
    if (touchMslCd) touchMslCd.textContent = mslReady ? 'RDY' : `${d.missileCooldown.toFixed(0)}s`;
    if (touchUltCd) touchUltCd.textContent = ultReady ? 'RDY' : `${Math.ceil(d.ultCooldown)}s`;

    // Projected 3D-to-2D Combat Markers & Planet Beacons with 2D collision separation
    if (markersLayer) {
      const frag = document.createDocumentFragment();
      const pad = 28;
      const cx = d.width * 0.5;
      const cy = d.height * 0.5;

      // Collect separable screen-space text tags & reserve fixed HUD panels so no label collides or peeks behind UI!
      const placedTags = [];
      // Reserve top-center compass bar
      placedTags.push({ x: cx, y: 46, w: compact ? 300 : 410, h: 86 });
      // Reserve top-right Mission Directive Card on desktop 3rd-person view
      const missionRect = (!compact && d.cameraMode !== 'first')
        ? { left: d.width - 344, right: d.width, top: 56, bottom: 268 }
        : null;
      if (missionRect) {
        placedTags.push({
          x: (missionRect.left + missionRect.right) * 0.5,
          y: (missionRect.top + missionRect.bottom) * 0.5,
          w: missionRect.right - missionRect.left + 12,
          h: missionRect.bottom - missionRect.top + 12,
        });
      }
      // Reserve left Lore Drawer when open
      const loreRect = loreOpen ? { left: 0, right: Math.min(416, d.width * 0.92), top: 64, bottom: d.height - 110 } : null;
      if (loreRect) {
        placedTags.push({
          x: (loreRect.left + loreRect.right) * 0.5,
          y: (loreRect.top + loreRect.bottom) * 0.5,
          w: loreRect.right - loreRect.left + 14,
          h: loreRect.bottom - loreRect.top + 14,
        });
      }
      // Reserve center player starship silhouette in 3rd-person view so floating tags never cover the ship!
      if (d.cameraMode !== 'first') {
        placedTags.push({ x: cx, y: cy + 20, w: 208, h: 158 });
      }

      const insideReservedPanel = (x, y, tagW, tagH) => {
        if (missionRect && x + tagW * 0.45 > missionRect.left && x - tagW * 0.45 < missionRect.right
          && y + tagH * 0.5 > missionRect.top && y - tagH * 0.5 < missionRect.bottom) {
          return true;
        }
        if (loreRect && x - tagW * 0.45 < loreRect.right && y + tagH * 0.5 > loreRect.top && y - tagH * 0.5 < loreRect.bottom) {
          return true;
        }
        return false;
      };

      const separateTag = (x, y, tagW, tagH) => {
        const minX = tagW * 0.5 + 14;
        const maxX = Math.max(minX, d.width - tagW * 0.5 - 14);
        const minY = 86;
        const maxY = Math.max(minY, d.height - (compact ? 170 : 138));
        let px = clamp(x, minX, maxX);
        let py = clamp(y, minY, maxY);
        for (let pass = 0; pass < 6; pass++) {
          for (const other of placedTags) {
            const dx = Math.abs(px - other.x);
            const dy = py - other.y;
            const needX = (tagW + other.w) * 0.52;
            const needY = (tagH + other.h) * 0.62;
            if (dx < needX && Math.abs(dy) < needY) {
              // If blocked by a tall side panel (Mission Card / Lore Drawer), push horizontally clear first
              if (other.h > 160 && other.w > 240) {
                if (other.x > cx) {
                  px = Math.min(px, other.x - other.w * 0.5 - tagW * 0.5 - 10);
                } else {
                  px = Math.max(px, other.x + other.w * 0.5 + tagW * 0.5 + 10);
                }
              } else {
                py += (dy >= 0 ? 1 : -1) * (needY - Math.abs(dy) + 5);
              }
            }
          }
          px = clamp(px, minX, maxX);
          py = clamp(py, minY, maxY);
        }
        placedTags.push({ x: px, y: py, w: tagW, h: tagH });
        return { x: px, y: py };
      };

      // Reserve locked target box position first so nothing overlaps the primary locked target!
      const lockedMarker = d.combatHud.markers.find(m => m.isLocked && m.screen.onScreen);
      if (lockedMarker) {
        placedTags.push({ x: lockedMarker.screen.x, y: lockedMarker.screen.y, w: 230, h: 120 });
      }

      // Primary Planet Beacons (up to 3 closest cleanly inside viewport)
      for (const b of d.projectedBodies.slice(0, 3)) {
        if (b.onScreen && b.x > 64 && b.x < d.width - 64 && b.y > 72 && b.y < d.height - 110) {
          const text = `${b.name} · ${formatDistance(b.dist)}`;
          const estW = clamp(text.length * 7.8 + 26, 128, 236);
          if (insideReservedPanel(b.x, b.y, estW * 0.5, 24)) continue;
          const pos = separateTag(b.x, b.y, estW, 28);
          const tag = document.createElement('div');
          tag.className = 'space-planet-tag';
          tag.style.left = `${pos.x.toFixed(1)}px`;
          tag.style.top = `${pos.y.toFixed(1)}px`;
          tag.textContent = text;
          frag.appendChild(tag);
        }
      }

      // Collectible Cosmic Anomalies / Exploration Relics (✦ beacons!)
      for (const an of (d.projectedAnomalies || []).slice(0, 3)) {
        if (an.onScreen && an.x > 74 && an.x < d.width - 74 && an.y > 76 && an.y < d.height - 116) {
          const text = `${an.name} · ${formatDistance(an.dist)}`;
          const estW = clamp(text.length * 7.8 + 38, 152, 256);
          if (insideReservedPanel(an.x, an.y, estW * 0.5, 24)) continue;
          const pos = separateTag(an.x, an.y, estW, 28);
          const tag = document.createElement('div');
          tag.className = 'space-anomaly-tag';
          tag.style.left = `${pos.x.toFixed(1)}px`;
          tag.style.top = `${pos.y.toFixed(1)}px`;
          tag.textContent = text;
          frag.appendChild(tag);
        }
      }

      // Enemy Target Boxes (full nameplate ONLY on locked target; clean minimal red diamond + separated distance on others!)
      const offscreenAngles = [];
      for (const m of d.combatHud.markers) {
        if (m.screen.onScreen) {
          if (m.isLocked) {
            if (insideReservedPanel(m.screen.x, m.screen.y, 80, 60)) continue;
            const box = document.createElement('div');
            box.className = 'space-target-box space-target-box--locked';
            box.style.left = `${m.screen.x.toFixed(1)}px`;
            box.style.top = `${m.screen.y.toFixed(1)}px`;
            const labelText = `${m.name} · ${formatDistance(m.dist)}`;
            const estLabelHalfW = Math.max(82, labelText.length * 4.0 + 18);
            let labelShiftPx = 0;
            if (missionRect && m.screen.y < missionRect.bottom + 14 && m.screen.x + estLabelHalfW > missionRect.left - 8) {
              labelShiftPx = Math.min(0, (missionRect.left - 8) - (m.screen.x + estLabelHalfW));
            } else if (loreRect && m.screen.y > loreRect.top - 14 && m.screen.y < loreRect.bottom + 14 && m.screen.x - estLabelHalfW < loreRect.right + 8) {
              labelShiftPx = Math.max(0, (loreRect.right + 8) - (m.screen.x - estLabelHalfW));
            }
            const labelStyle = labelShiftPx !== 0
              ? ` style="transform:translateX(calc(-50% + ${labelShiftPx.toFixed(0)}px))"`
              : '';
            box.innerHTML = `
              <span class="space-target-label"${labelStyle}>${labelText}</span>
              <span class="space-target-hp"><span style="width:${Math.round(m.hpPct * 100)}%"></span></span>
            `;
            frag.appendChild(box);

            if (m.lead && m.lead.onScreen) {
              const pip = document.createElement('div');
              pip.className = 'space-lead-pip';
              pip.style.left = `${m.lead.x.toFixed(1)}px`;
              pip.style.top = `${m.lead.y.toFixed(1)}px`;
              frag.appendChild(pip);
            }
          } else {
            if (insideReservedPanel(m.screen.x, m.screen.y, 44, 24)) continue;
            // Suppress redundant distance text if an unlocked fighter overlaps the locked target box!
            const nearLocked = lockedMarker
              && Math.abs(m.screen.x - lockedMarker.screen.x) < 102
              && Math.abs(m.screen.y - lockedMarker.screen.y) < 72;
            const pos = nearLocked ? { x: m.screen.x, y: m.screen.y } : separateTag(m.screen.x, m.screen.y, 64, 30);
            const diamond = document.createElement('div');
            diamond.className = 'space-target-diamond';
            diamond.style.left = `${pos.x.toFixed(1)}px`;
            diamond.style.top = `${pos.y.toFixed(1)}px`;
            if (!nearLocked) {
              diamond.innerHTML = `<span class="space-target-dist">${formatDistance(m.dist)}</span>`;
            }
            frag.appendChild(diamond);
          }
        } else {
          // Collect off-screen directions so nearby contacts cluster cleanly instead of stacking jagged triangles!
          let dx = m.screen.x - cx;
          let dy = m.screen.y - cy;
          if (!m.screen.inFront) {
            dx = -dx;
            dy = -dy;
          }
          offscreenAngles.push(Math.atan2(dy, dx));
        }
      }

      // Cluster off-screen arrows within 22° (~0.38 rad)
      const arrowClusters = [];
      for (const a of offscreenAngles) {
        const existing = arrowClusters.find((c) => {
          const diff = Math.abs(Math.atan2(Math.sin(a - c.angle), Math.cos(a - c.angle)));
          return diff < 0.38;
        });
        if (existing) {
          existing.count += 1;
        } else {
          arrowClusters.push({ angle: a, count: 1 });
        }
      }
      for (const c of arrowClusters) {
        const ex = clamp(cx + Math.cos(c.angle) * (cx - pad), pad, d.width - pad);
        const ey = clamp(cy + Math.sin(c.angle) * (cy - pad), pad + 42, d.height - pad - 42);
        const arrow = document.createElement('div');
        arrow.className = 'space-offscreen-arrow';
        arrow.style.left = `${ex.toFixed(1)}px`;
        arrow.style.top = `${ey.toFixed(1)}px`;
        arrow.innerHTML = `<span class="space-offscreen-tri" style="transform:rotate(${(c.angle + Math.PI / 2).toFixed(3)}rad)">▲</span>${c.count > 1 ? `<span class="space-offscreen-count">${c.count}</span>` : ''}`;
        frag.appendChild(arrow);
      }

      // Online Multiplayer Remote Pilot & Ace Bot 3D Markers
      if (d.multiplayer?.active && Array.isArray(d.multiplayer.remoteMarkers)) {
        for (const rm of d.multiplayer.remoteMarkers) {
          if (!rm.screen?.onScreen) continue;
          if (insideReservedPanel(rm.screen.x, rm.screen.y, 90, 48)) continue;
          const rbox = document.createElement('div');
          rbox.className = `space-target-box space-target-box--mp${rm.isBot ? ' is-bot' : ''}`;
          rbox.style.left = `${rm.screen.x.toFixed(1)}px`;
          rbox.style.top = `${rm.screen.y.toFixed(1)}px`;
          rbox.innerHTML = `
            <span class="space-target-label">${rm.callsign}${rm.isBot ? ' [ACE]' : ''} · ${formatDistance(rm.dist)}</span>
            <span class="space-target-hp"><span style="width:${Math.round(clamp(rm.hpPct ?? 1, 0, 1) * 100)}%"></span></span>
          `;
          frag.appendChild(rbox);
        }
      }

      markersLayer.replaceChildren(frag);
    }
  }

  // ── UI BUTTON WIRING ──────────────────────────────────────────────────
  function syncQualityControls() {
    for (const btn of root.querySelectorAll('[data-quality]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.quality === engine.quality));
    }
    if (settingQuality) settingQuality.value = engine.quality;
    if (settingBloom) settingBloom.checked = engine.quality !== 'mobile';
  }
  syncQualityControls();
  for (const btn of root.querySelectorAll('[data-quality]')) {
    btn.addEventListener('click', () => {
      engine.setQuality(btn.dataset.quality);
      syncQualityControls();
    });
  }

  hangarCockpitBtn?.addEventListener('click', () => {
    engine.audio.unlock();
    engine.audio.playUiClick();
    setHangarCockpitPreviewState(!hangarCockpitPreview);
  });

  const launchButton = root.querySelector('[data-launch-cosmos]');
  root.querySelector('[data-space-first-flight]')?.addEventListener('click', () => {
    firstFlightDialog?.showModal();
  });
  root.querySelector('[data-space-first-flight-launch]')?.addEventListener('click', () => {
    firstFlightDialog?.close();
    launchButton?.click();
  });

  launchButton?.addEventListener('click', () => {
    engine.audio.playUiClick();
    if (hangarCockpitPreview) setHangarCockpitPreviewState(false);
    engine.startCinematic();
  });

  root.querySelector('[data-cinematic-skip]')?.addEventListener('click', () => {
    engine.finishCinematic();
  });
  cinematicEl?.addEventListener('click', (e) => {
    if (e.target === cinematicEl) engine.finishCinematic();
  });

  root.querySelector('[data-open-hangar]')?.addEventListener('click', () => {
    engine.audio.playUiClick();
    closeStarMap();
    settingsEl.hidden = true;
    dossierEl.hidden = true;
    engine.setPhase('menu');
  });

  root.querySelector('[data-toggle-camera]')?.addEventListener('click', () => {
    engine.audio.playUiClick();
    engine.toggleCameraMode();
  });

  root.querySelector('[data-open-starmap]')?.addEventListener('click', () => {
    engine.audio.playUiClick();
    if (starMap?.isOpen()) closeStarMap();
    else openStarMap();
  });

  audioBtn?.addEventListener('click', () => {
    engine.audio.unlock();
    const muted = engine.audio.toggleMute();
    audioBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
    audioBtn.textContent = muted ? '🔇' : '🔊';
  });

  scanPromptBtn?.addEventListener('click', () => {
    engine.triggerOrbitalScan();
  });

  descentPromptBtn?.addEventListener('click', () => {
    engine.audio.unlock();
    engine.triggerOrbitalDescent();
  });

  dossierDescentBtn?.addEventListener('click', () => {
    if (!activeDossierBody) return;
    dossierEl.hidden = true;
    engine.audio.stopVoiceover?.();
    engine.triggerOrbitalDescent(activeDossierBody);
  });

  // Power Triangle HUD Buttons & Countermeasure Flares Pill
  for (const btn of powerBtns) {
    btn.addEventListener('click', () => {
      engine.audio.unlock();
      engine.setPowerMode(btn.dataset.powerMode);
    });
  }

  flareBtn?.addEventListener('click', () => {
    engine.audio.unlock();
    engine.triggerFlare?.();
  });

  // ── NATIVE <dialog closedby="any"> LIGHT-DISMISS FALLBACK (Safari) ────
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outsideDialog = (e, dlg) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dlg of root.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dlg.addEventListener('pointerdown', (e) => { pressedOutside = outsideDialog(e, dlg); });
      dlg.addEventListener('pointerup', (e) => { if (pressedOutside && outsideDialog(e, dlg)) dlg.close(); });
    }
  }

  // ── PHOTO MODE TOOLBAR + ROVING-TABINDEX FALLBACK WHEN focusgroup ABSENT
  function announceToolbar(msg) {
    if (toolbarStatusEl) toolbarStatusEl.textContent = msg;
  }

  if (photoToolbarEl && !('focusGroup' in HTMLElement.prototype)) {
    const items = [...photoToolbarEl.querySelectorAll('button')];
    items.forEach((b, i) => { b.tabIndex = i === 0 ? 0 : -1; });
    photoToolbarEl.addEventListener('focusin', ({ target }) => {
      if (items.includes(target)) {
        items.forEach((b) => { b.tabIndex = b === target ? 0 : -1; });
      }
    });
    photoToolbarEl.addEventListener('keydown', (e) => {
      const rtl = getComputedStyle(photoToolbarEl).direction === 'rtl';
      const step = e.key === 'ArrowRight' ? (rtl ? -1 : 1) : e.key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0;
      const idx = items.indexOf(document.activeElement);
      if (idx < 0) return;
      if (step !== 0) {
        e.preventDefault();
        const next = items[(idx + step + items.length) % items.length];
        next.focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0]?.focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1]?.focus();
      }
    });
  }

  function syncPhotoModeUi(pm) {
    const active = Boolean(pm?.active);
    root.dataset.photoMode = active ? 'true' : 'false';
    if (photoBarEl) photoBarEl.hidden = !active;
    if (active) {
      if (photoFovInput) photoFovInput.value = String(Math.round(pm.fov ?? 54));
      if (photoRollInput) photoRollInput.value = String(Math.round((pm.roll ?? 0) * 180 / Math.PI));
      if (photoBloomInput) photoBloomInput.value = String(Math.round((pm.bloomScale ?? 1) * 100));
    }
  }

  root.querySelector('[data-toggle-photo]')?.addEventListener('click', () => {
    engine.audio.playUiClick();
    engine.setPhotoMode(!engine.photoMode.active);
  });
  root.querySelector('[data-photo-exit]')?.addEventListener('click', () => {
    engine.audio.playUiClick();
    engine.setPhotoMode(false);
    announceToolbar('Exited photo mode');
  });
  root.querySelector('[data-photo-reset]')?.addEventListener('click', () => {
    engine.audio.playUiClick();
    const pm = engine.updatePhotoMode({ yaw: 0.55, pitch: 0.16, distance: 15.5, roll: 0, fov: 54, bloomScale: 1.0 });
    syncPhotoModeUi(pm);
    announceToolbar('Camera angle reset');
  });
  root.querySelector('[data-photo-capture]')?.addEventListener('click', () => {
    engine.audio.playDiscoveryChime();
    const dataUrl = engine.capturePhotoPoster();
    if (dataUrl) {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `wowcosmos-${engine.currentSystem.id}-${engine.selectedShip.id}.png`;
      a.click();
      showBanner('POSTER CAPTURED', `Saved ${engine.selectedShip.name} · ${engine.currentSystem.name}`, 2400);
      announceToolbar('Poster screenshot downloaded');
    } else {
      announceToolbar('Could not capture poster');
    }
  });
  photoFovInput?.addEventListener('input', () => engine.updatePhotoMode({ fov: Number(photoFovInput.value) }));
  photoRollInput?.addEventListener('input', () => engine.updatePhotoMode({ roll: (Number(photoRollInput.value) * Math.PI) / 180 }));
  photoBloomInput?.addEventListener('input', () => engine.updatePhotoMode({ bloomScale: Number(photoBloomInput.value) / 100 }));

  // ── PILOT PROGRESSION, TALENT TREES & UPGRADE FORGE DIALOG [K] ────────
  function syncProgressionUi(pState = engine.progression.getState()) {
    const tp = pState.talentPoints || 0;
    if (hudTpBadge) {
      hudTpBadge.hidden = tp <= 0;
      hudTpBadge.textContent = String(tp);
    }
    if (hangarTpBadge) {
      hangarTpBadge.hidden = tp <= 0;
      hangarTpBadge.textContent = String(tp);
    }
    if (hudLevelEl) hudLevelEl.textContent = `LV ${pState.level}`;
    if (hudXpBarEl) hudXpBarEl.style.width = `${Math.round(clamp(pState.xpPct || 0, 0, 1) * 100)}%`;
    if (hudShardsEl) hudShardsEl.textContent = `${pState.shards}✦`;
    if (talentsDialog?.open) renderTalentsDialog(pState);
  }

  function renderTalentsDialog(pState = engine.progression.getState()) {
    if (!talentsDialog) return;
    if (talentsRankEl) talentsRankEl.textContent = `${pState.rankTitle.toUpperCase()} · LEVEL ${pState.level}`;
    if (talentsPointsEl) talentsPointsEl.textContent = String(pState.talentPoints);
    if (talentsShardsEl) talentsShardsEl.textContent = String(pState.shards);
    if (talentsXpFill) talentsXpFill.style.width = `${Math.round(clamp(pState.xpPct || 0, 0, 1) * 100)}%`;
    if (talentsXpLabel) {
      talentsXpLabel.textContent = pState.xpToNext > 0
        ? `${pState.xp} / ${pState.xpToNext} XP to Level ${pState.level + 1}`
        : 'MAX LEVEL 60 · TITANFORGED ADMIRAL';
    }

    if (talentTreesGrid) {
      talentTreesGrid.innerHTML = '';
      for (const tree of Object.values(TALENT_TREES)) {
        const spent = engine.progression.getTreePoints(tree.id);
        const maxTreePts = tree.talents.reduce((sum, t) => sum + t.maxRank, 0);
        const tier1 = tree.talents.filter((t) => t.tier === 1);
        const tier2 = tree.talents.filter((t) => t.tier === 2);
        const tier3 = tree.talents.filter((t) => t.tier === 3);

        const col = document.createElement('section');
        col.className = `space-talent-tree space-talent-tree--${tree.id}`;
        col.style.setProperty('--tree-accent', tree.accentHex || '#f5cc6c');
        col.style.setProperty('--tree-secondary', tree.secondaryHex || '#ff8a2b');
        col.setAttribute('aria-label', `${tree.name} specialization tree`);

        const emblemSvg = SPEC_TREE_EMBLEMS[tree.id] || SPEC_TREE_EMBLEMS.gunnery;
        col.innerHTML = `
          <div class="space-tree-glow" aria-hidden="true"></div>
          <header class="space-tree-head">
            <div class="space-tree-emblem" aria-hidden="true">${emblemSvg}</div>
            <div class="space-tree-title-col">
              <h2>${escapeHtml(tree.name)}</h2>
              <p class="space-tree-sub">${escapeHtml(tree.subtitle)}</p>
            </div>
            <span class="space-tree-pts${spent > 0 ? ' has-points' : ''}" title="Points invested in ${escapeHtml(tree.name)}">
              <strong>${spent}</strong><small>/${maxTreePts}</small>
            </span>
          </header>
        `;

        const flow = document.createElement('div');
        flow.className = 'space-tree-flow';

        const createTalentNode = (t) => {
          const rank = pState.talents[t.id] || 0;
          const check = engine.progression.canUnlockTalent(t.id);
          const maxed = rank >= t.maxRank;
          const invested = rank > 0;
          const tierLocked = t.requiresPoints > 0 && spent < t.requiresPoints;
          const isCapstone = Boolean(t.isCapstone || t.tier === 3);
          const isHorizontal = t.tier >= 2;

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = [
            'space-talent-node',
            isHorizontal ? 'space-talent-node--wide' : 'space-talent-node--tile',
            isCapstone ? 'space-talent-node--capstone' : '',
            maxed ? 'is-maxed' : invested ? 'is-invested' : '',
            check.ok ? 'is-ready' : (!maxed ? 'is-locked' : ''),
            tierLocked ? 'is-tier-locked' : '',
          ].filter(Boolean).join(' ');
          btn.disabled = !check.ok;
          btn.dataset.talentId = t.id;
          btn.title = `${t.name} (${rank}/${t.maxRank}) — ${t.description}${t.flavor ? `\n“${t.flavor}”` : ''}`;

          let pipsHtml = '';
          for (let i = 0; i < t.maxRank; i += 1) {
            pipsHtml += `<i class="space-rank-pip${i < rank ? ' is-filled' : ''}"></i>`;
          }

          let statusPill = '';
          if (maxed) {
            statusPill = '<span class="space-talent-pill space-talent-pill--maxed">MAXED</span>';
          } else if (check.ok) {
            statusPill = '<span class="space-talent-pill space-talent-pill--learn">CLICK TO LEARN</span>';
          } else if (tierLocked) {
            statusPill = `<span class="space-talent-pill space-talent-pill--lock"><span aria-hidden="true">🔒</span> Requires ${t.requiresPoints} pts</span>`;
          } else {
            statusPill = '<span class="space-talent-pill space-talent-pill--needtp">Need Talent Pt</span>';
          }

          const iconSvg = TALENT_ICONS[t.icon] || TALENT_ICONS.plasma;

          btn.innerHTML = `
            <div class="space-talent-socket-col">
              <div class="space-talent-icon-socket">
                ${iconSvg}
              </div>
              <div class="space-rank-meta">
                <span class="space-rank-pips" aria-hidden="true">${pipsHtml}</span>
                <span class="space-talent-rank">${rank}/${t.maxRank}</span>
              </div>
            </div>
            <div class="space-talent-copy">
              <div class="space-talent-node-top">
                ${isCapstone ? '<span class="space-capstone-tag">KEYSTONE</span>' : ''}
                <strong>${escapeHtml(t.name)}</strong>
              </div>
              <small>${escapeHtml(t.description)}</small>
              <div class="space-talent-foot">${statusPill}</div>
            </div>
          `;

          btn.addEventListener('click', () => {
            const res = engine.progression.spendTalentPoint(t.id);
            if (res.ok) {
              engine.audio.playDiscoveryChime();
              renderTalentsDialog(res.state);
            }
          });
          return btn;
        };

        // Tier 1: Parallel 2-column pair
        const t1Row = document.createElement('div');
        t1Row.className = 'space-tree-tier space-tree-tier--1';
        for (const t of tier1) t1Row.appendChild(createTalentNode(t));
        flow.appendChild(t1Row);

        // Energy Conduit: Tier 1 -> Tier 2
        const t1LeftLit = (pState.talents[tier1[0]?.id] || 0) > 0;
        const t1RightLit = (pState.talents[tier1[1]?.id] || 0) > 0;
        const t2Unlocked = spent >= (tier2[0]?.requiresPoints ?? 2);
        const conduit12 = document.createElement('div');
        conduit12.className = `space-tree-conduit space-tree-conduit--branch${t2Unlocked ? ' is-lit' : (t1LeftLit || t1RightLit) ? ' is-charged' : ''}`;
        conduit12.setAttribute('aria-hidden', 'true');
        conduit12.innerHTML = `
          <svg viewBox="0 0 260 26" preserveAspectRatio="none">
            <path class="conduit-rail${t1LeftLit || t2Unlocked ? ' is-active' : ''}" d="M65 0 V10 Q65 14 73 14 H130 V22"/>
            <path class="conduit-rail${t1RightLit || t2Unlocked ? ' is-active' : ''}" d="M195 0 V10 Q195 14 187 14 H130 V22"/>
            <polygon class="conduit-arrow${t2Unlocked ? ' is-active' : ''}" points="130,26 124.5,18.5 135.5,18.5"/>
          </svg>
        `;
        flow.appendChild(conduit12);

        // Tier 2: Sculpted central node
        const t2Row = document.createElement('div');
        t2Row.className = 'space-tree-tier space-tree-tier--2';
        for (const t of tier2) t2Row.appendChild(createTalentNode(t));
        flow.appendChild(t2Row);

        // Energy Conduit: Tier 2 -> Tier 3 Capstone
        const t3Unlocked = spent >= (tier3[0]?.requiresPoints ?? 4);
        const t2Lit = tier2.some((t) => (pState.talents[t.id] || 0) > 0);
        const conduit23 = document.createElement('div');
        conduit23.className = `space-tree-conduit space-tree-conduit--stem${t3Unlocked ? ' is-lit' : t2Lit ? ' is-charged' : ''}`;
        conduit23.setAttribute('aria-hidden', 'true');
        conduit23.innerHTML = `
          <svg viewBox="0 0 120 26" preserveAspectRatio="none">
            <path class="conduit-rail${t3Unlocked || t2Lit ? ' is-active' : ''}" d="M60 0 V21"/>
            <polygon class="conduit-gem${t3Unlocked ? ' is-active' : ''}" points="60,7 64,11 60,15 56,11"/>
            <polygon class="conduit-arrow${t3Unlocked ? ' is-active' : ''}" points="60,26 54.5,18.5 65.5,18.5"/>
          </svg>
        `;
        flow.appendChild(conduit23);

        // Tier 3: Dramatic Keystone Capstone
        const t3Row = document.createElement('div');
        t3Row.className = 'space-tree-tier space-tree-tier--3';
        for (const t of tier3) t3Row.appendChild(createTalentNode(t));
        flow.appendChild(t3Row);

        col.appendChild(flow);
        talentTreesGrid.appendChild(col);
      }
    }

    if (upgradesGrid) {
      upgradesGrid.innerHTML = '';
      for (const upg of Object.values(SHIP_UPGRADES)) {
        const lv = pState.upgrades[upg.id] || 0;
        const cost = engine.progression.getUpgradeCost(upg.id);
        const mkLabel = upg.mkLabels?.[lv] || `Mk ${lv + 1}`;
        const nextMkLabel = upg.mkLabels?.[lv + 1] || `Mk ${lv + 2}`;
        const canAfford = cost !== null && pState.shards >= cost;
        const isMaxed = cost === null;
        const totalSegments = (upg.maxLevel || 4) + 1;

        let gemsHtml = '';
        for (let i = 0; i < totalSegments; i += 1) {
          const installed = i <= lv;
          const isNext = !isMaxed && i === lv + 1 && canAfford;
          gemsHtml += `<i class="space-mk-gem${installed ? ' is-installed' : ''}${isNext ? ' is-next' : ''}" title="${upg.mkLabels?.[i] || `Mk ${i + 1}`}"></i>`;
        }

        const upgIcon = UPGRADE_ICONS[upg.icon] || UPGRADE_ICONS.weapons;
        const shortStat = UPGRADE_SHORT_STATS[upg.id] || upg.description;

        const card = document.createElement('div');
        card.className = `space-upgrade-card${isMaxed ? ' is-maxed' : canAfford ? ' is-affordable' : ''}`;
        card.style.setProperty('--upg-accent', upg.accentHex || '#f5cc6c');
        card.title = `${upg.name} (${mkLabel}) — ${upg.description}`;
        card.innerHTML = `
          <div class="space-upgrade-top">
            <div class="space-upgrade-icon-socket" aria-hidden="true">${upgIcon}</div>
            <div class="space-upgrade-ident">
              <strong>${escapeHtml(upg.name)}</strong>
              <span class="space-upgrade-mk">${escapeHtml(mkLabel)}</span>
            </div>
          </div>
          <div class="space-mk-sockets" aria-label="Upgrade tier ${escapeHtml(mkLabel)} of Mk V">${gemsHtml}</div>
          <small class="space-upgrade-stat">${escapeHtml(shortStat)}</small>
          <button type="button" class="space-forge-btn${isMaxed ? ' is-maxed' : canAfford ? ' is-ready' : ''}" ${canAfford ? '' : 'disabled'}>
            ${isMaxed ? 'MAXED · MK V' : `FORGE ${escapeHtml(nextMkLabel.toUpperCase())} · ${cost} ✦`}
          </button>
        `;
        card.querySelector('button')?.addEventListener('click', () => {
          const res = engine.progression.buyUpgrade(upg.id);
          if (res.ok) {
            engine.audio.playDiscoveryChime();
            renderTalentsDialog(res.state);
          }
        });
        upgradesGrid.appendChild(card);
      }
    }
  }

  function openTalentsDialog() {
    if (!talentsDialog) return;
    releaseControls();
    engine.audio.unlock();
    engine.audio.playUiClick();
    if (engine.phase === 'playing') engine.setPaused(true);
    renderTalentsDialog();
    if (!talentsDialog.open) talentsDialog.showModal();
  }

  talentsDialog?.addEventListener('close', () => {
    talentsDialog.returnValue = '';
    if (engine.phase === 'playing' && !starMap?.isOpen() && settingsEl.hidden && !arenaDialog?.open) {
      engine.setPaused(false);
    }
  });

  for (const btn of root.querySelectorAll('[data-open-talents]')) {
    btn.addEventListener('click', () => openTalentsDialog());
  }
  root.querySelector('[data-talents-respec]')?.addEventListener('click', () => {
    engine.audio.playUiClick();
    const res = engine.progression.respecTalents();
    renderTalentsDialog(res.state);
    showBanner('TALENTS RESET', `Refunded ${res.refundedPoints} Talent Points`, 2200);
  });

  syncProgressionUi();

  // ── ONLINE DOGFIGHT ARENA & DAILY COSMIC SORTIE DIALOG [L] ────────────
  function pushKillFeedItem(ev) {
    if (!mpKillfeedEl || !ev) return;
    mpKillfeedEl.hidden = false;
    const item = document.createElement('div');
    item.className = `space-kf-item${ev.isLocalKiller ? ' is-local' : ev.type === 'emote' ? ' is-emote' : ''}`;
    item.textContent = ev.text || `${ev.killerName || 'Pilot'} eliminated ${ev.victimName || 'Hostile'}${ev.weapon ? ` [${ev.weapon}]` : ''}`;
    mpKillfeedEl.appendChild(item);
    while (mpKillfeedEl.children.length > 5) {
      mpKillfeedEl.removeChild(mpKillfeedEl.firstChild);
    }
    setTimeout(() => item.remove(), 6500);
  }

  if (mpCommsEl) {
    mpCommsEl.innerHTML = '';
    for (const msg of MP_QUICK_COMMS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'space-comm-btn';
      b.textContent = msg;
      b.addEventListener('click', () => {
        engine.audio.playUiClick();
        engine.sendMpEmote(msg);
      });
      mpCommsEl.appendChild(b);
    }
  }

  root.querySelector('[data-mp-leave]')?.addEventListener('click', () => {
    engine.audio.playUiClick();
    engine.leaveMultiplayer();
    if (mpPanelEl) mpPanelEl.hidden = true;
    if (mpKillfeedEl) mpKillfeedEl.hidden = true;
    showBanner('LEFT ARENA', 'Returned to Solo Campaign Patrol', 2400);
  });

  function setArenaTab(tabId) {
    for (const btn of root.querySelectorAll('[data-arena-tab]')) {
      btn.setAttribute('aria-selected', btn.dataset.arenaTab === tabId ? 'true' : 'false');
    }
    for (const pane of root.querySelectorAll('[data-arena-pane]')) {
      pane.hidden = pane.dataset.arenaPane !== tabId;
    }
  }

  async function renderLeaderboardList(scope = activeLbScope) {
    const today = getUtcDateKey();
    const outcomeDate = lastSortieOutcome?.sortie.dateKey;
    const earlierResult = outcomeDate && outcomeDate !== today;
    if (resultBoardBtn) {
      resultBoardBtn.hidden = !earlierResult;
      if (earlierResult) resultBoardBtn.textContent = outcomeDate;
    }
    if (scope === 'result' && !earlierResult) scope = 'daily';
    const request = ++leaderboardRequest;
    activeLbScope = scope;
    for (const b of root.querySelectorAll('[data-lb-scope]')) {
      b.setAttribute('aria-pressed', b.dataset.lbScope === scope ? 'true' : 'false');
    }
    if (!lbListEl) return;
    lbListEl.innerHTML = '<li class="space-lb-empty">Loading leaderboard…</li>';
    const data = await fetchSpaceLeaderboard({
      mode: scope === 'alltime' ? 'all' : 'daily',
      dateKey: scope === 'result' ? outcomeDate : undefined,
      limit: 12,
    });
    if (request !== leaderboardRequest) return;
    if (!data.entries || data.entries.length === 0) {
      lbListEl.innerHTML = data.offline
        ? '<li class="space-lb-empty">Global leaderboard unavailable.</li>'
        : '<li class="space-lb-empty">No scores yet.</li>';
      return;
    }
    const notice = data.offline ? '<li class="space-lb-empty">Global leaderboard unavailable. Showing your local scores.</li>' : '';
    lbListEl.innerHTML = notice + data.entries.map((e, i) => `
      <li class="space-lb-row${e.isSelf ? ' is-self' : ''}">
        <span class="space-lb-rank">#${i + 1}</span>
        <span class="space-lb-callsign">${escapeHtml(e.callsign)}${e.rankTitle ? ` <small>${escapeHtml(e.rankTitle)}</small>` : ''}</span>
        <span class="space-lb-score">${Number(e.score || 0).toLocaleString()} PTS</span>
      </li>
    `).join('');
  }

  async function renderArenaDialog() {
    if (!arenaDialog) return;
    const savedCallsign = getPlayerCallsign('Vindicaar Ace');
    if (mpCallsignInput && !mpCallsignInput.value) mpCallsignInput.value = savedCallsign;
    if (sortieCallsignInput && !sortieCallsignInput.value) sortieCallsignInput.value = savedCallsign;

    if (mpArenaListEl) {
      mpArenaListEl.innerHTML = '';
      const countLabels = new Map();
      for (const arena of MP_ARENAS) {
        const card = document.createElement('div');
        card.className = 'space-arena-card';
        card.style.setProperty('--arena-accent', arena.accent);
        card.innerHTML = `
          <div class="space-arena-card-head">
            <strong>${arena.name}</strong>
            <span class="space-arena-pilots">Open Arena</span>
          </div>
          <small>${arena.subtitle}</small>
          <button type="button" class="space-btn space-btn--cyan space-btn--sm">Deploy to Arena →</button>
        `;
        countLabels.set(arena.roomId, card.querySelector('.space-arena-pilots'));
        card.querySelector('button')?.addEventListener('click', () => {
          const callsign = setPlayerCallsign(mpCallsignInput?.value || savedCallsign);
          const customCode = (mpRoomCodeInput?.value || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
          const roomId = customCode || arena.roomId;
          const fillBots = mpFillBotsInput ? mpFillBotsInput.checked : true;
          arenaDialog.close();
          engine.audio.unlock();
          if (hangarCockpitPreview) setHangarCockpitPreviewState(false);
          engine.joinMultiplayer({ roomId, systemId: arena.systemId, callsign, fillBots });
          unlockSpaceAchievement('space-arena-pilot');
          showBanner(arena.name, `Room ${roomId.toUpperCase()}`, 3200);
        });
        mpArenaListEl.appendChild(card);
      }
      void engine.multiplayer.fetchRooms().then(rooms => {
        for (const room of rooms) {
          const label = countLabels.get(room.roomId);
          if (label?.isConnected && room.pilotCount > 0) label.textContent = `${room.pilotCount} Online`;
        }
      });
    }

    const savedSortie = engine.savedSortie();
    const today = getDailySortie();
    const daily = savedSortie || today;
    if (sortieFreshBtn) {
      sortieFreshBtn.hidden = !savedSortie;
      sortieFreshBtn.textContent = daily.dateKey === today.dateKey ? 'Restart Daily Sortie' : 'Start Today’s Sortie Instead';
    }
    if (sortieLaunchBtn) sortieLaunchBtn.textContent = savedSortie ? 'Resume Daily Sortie' : 'Launch Daily Sortie →';
    if (sortieDateEl) sortieDateEl.textContent = `DAILY COSMIC SORTIE #${daily.sortieNumber} · ${daily.dateKey}`;
    if (sortieTitleEl) sortieTitleEl.textContent = daily.title;
    if (sortieSubEl) sortieSubEl.textContent = daily.subtitle;
    if (sortieMetaEl) {
      sortieMetaEl.innerHTML = `
        <span>Sector: <strong>${daily.systemName}</strong></span>
        <span>Par Time: <strong>${daily.parTimeSec}s</strong></span>
        <span>Objectives: <strong>Scan ${daily.targetBodyName} · ${daily.relicTarget} Relics · Boss / ${daily.killTarget} Kills</strong></span>
      `;
    }

    if (sortieResultEl) {
      if (lastSortieOutcome) {
        sortieResultEl.hidden = false;
        if (sortieResultTitleEl) {
          sortieResultTitleEl.textContent = `Sortie #${lastSortieOutcome.sortie.sortieNumber} · ${lastSortieOutcome.result.total.toLocaleString()} PTS · ${lastSortieOutcome.result.rankTitle} (${Math.round(lastSortieOutcome.elapsedSec)}s)`;
        }
      } else {
        sortieResultEl.hidden = true;
      }
    }

    renderLeaderboardList(activeLbScope);
  }

  function openArenaDialog(defaultTab = 'mp') {
    if (!arenaDialog) return;
    releaseControls();
    engine.audio.unlock();
    engine.audio.playUiClick();
    if (engine.phase === 'playing') engine.setPaused(true);
    setArenaTab(defaultTab);
    renderArenaDialog();
    if (!arenaDialog.open) arenaDialog.showModal();
  }

  arenaDialog?.addEventListener('close', () => {
    arenaDialog.returnValue = '';
    if (engine.phase === 'playing' && !starMap?.isOpen() && settingsEl.hidden && !talentsDialog?.open) {
      engine.setPaused(false);
    }
  });

  for (const btn of root.querySelectorAll('[data-open-arena]')) {
    btn.addEventListener('click', () => openArenaDialog(btn.dataset.openArena || 'mp'));
  }
  for (const btn of root.querySelectorAll('[data-arena-tab]')) {
    btn.addEventListener('click', () => setArenaTab(btn.dataset.arenaTab));
  }
  for (const btn of root.querySelectorAll('[data-lb-scope]')) {
    btn.addEventListener('click', () => renderLeaderboardList(btn.dataset.lbScope));
  }
  function launchDailySortie(date) {
    arenaDialog?.close();
    if (hangarCockpitPreview) setHangarCockpitPreviewState(false);
    engine.startDailySortie(date);
    unlockSpaceAchievement('space-arena-pilot');
  }
  sortieLaunchBtn?.addEventListener('click', () => launchDailySortie());
  sortieFreshBtn?.addEventListener('click', () => launchDailySortie(new Date()));
  root.querySelector('[data-spawn-boss-now]')?.addEventListener('click', () => {
    arenaDialog?.close();
    if (engine.phase !== 'playing') engine.startImmediate();
    engine.spawnCapitalBoss();
  });
  root.querySelector('[data-sortie-submit]')?.addEventListener('click', async (event) => {
    if (!lastSortieOutcome) return;
    const button = event.currentTarget;
    const outcome = lastSortieOutcome;
    const callsign = setPlayerCallsign(sortieCallsignInput?.value || 'Vindicaar Ace');
    button.disabled = true;
    if (sortieSubmitStatus) sortieSubmitStatus.textContent = 'Submitting score…';
    try {
      const res = await submitSpaceScore({
        callsign,
        shipId: outcome.shipId,
        score: outcome.result.total,
        elapsedSec: outcome.elapsedSec,
        kills: outcome.kills,
        rankTitle: outcome.result.rankTitle,
        mode: 'daily',
        dateKey: outcome.sortie.dateKey,
      });
      if (outcome !== lastSortieOutcome || !sortieSubmitStatus) return;
      if (res.ok && !res.offline) {
        sortieSubmitStatus.textContent = res.rank ? `Daily rank #${res.rank}` : 'Score submitted.';
        if (activeLbScope !== 'alltime') {
          void renderLeaderboardList(outcome.sortie.dateKey === getUtcDateKey() ? 'daily' : 'result');
        }
      } else if (res.offline) {
        sortieSubmitStatus.textContent = 'Global leaderboard unavailable. Try again later.';
      } else {
        sortieSubmitStatus.textContent = 'The leaderboard couldn’t accept this score.';
      }
    } catch {
      if (outcome === lastSortieOutcome && sortieSubmitStatus) {
        sortieSubmitStatus.textContent = 'Couldn’t submit the score. Try again.';
      }
    } finally {
      button.disabled = false;
    }
  });
  root.querySelector('[data-sortie-share]')?.addEventListener('click', async () => {
    if (!lastSortieOutcome) return;
    const text = formatSortieShareText(lastSortieOutcome.sortie, lastSortieOutcome.result);
    try {
      await navigator.clipboard.writeText(text);
      showBanner('SHARE CARD COPIED', 'Ready to paste on X or Discord!', 2400);
    } catch {
      showBanner('COPY FAILED', 'Clipboard access was blocked by the browser.', 2400);
    }
  });

  for (const btn of root.querySelectorAll('[data-dossier-close]')) {
    btn.addEventListener('click', () => {
      dossierEl.hidden = true;
      engine.audio.stopVoiceover?.();
    });
  }

  dossierVoiceBtn?.addEventListener('click', () => {
    engine.audio.unlock();
    if (engine.audio.isVoiceoverPlaying?.()) {
      engine.audio.stopVoiceover?.();
      dossierVoiceBtn.setAttribute('aria-pressed', 'false');
      if (dossierVoiceLabel) dossierVoiceLabel.textContent = 'Replay Astral Chronicle Narration';
    } else if (activeDossierVoiceBodyId) {
      engine.audio.playVoiceover?.(activeDossierVoiceBodyId, {
        onEnd() {
          dossierVoiceBtn.setAttribute('aria-pressed', 'false');
          if (dossierVoiceLabel) dossierVoiceLabel.textContent = 'Replay Astral Chronicle Narration';
        },
      });
      dossierVoiceBtn.setAttribute('aria-pressed', 'true');
      if (dossierVoiceLabel) dossierVoiceLabel.textContent = 'Playing Astral Chronicle Narration';
    }
  });

  let primaryPulseTimer;
  function pulsePrimary(duration) {
    clearTimeout(primaryPulseTimer);
    axes.hold('pulse', true);
    primaryPulseTimer = setTimeout(() => axes.hold('pulse', false), duration);
  }

  // Clickable Bottom Painted Weapon Slots
  root.querySelector('[data-weapon-primary]')?.addEventListener('click', () => {
    engine.audio.unlock();
    pulsePrimary(180);
  });
  root.querySelector('[data-weapon-missile]')?.addEventListener('click', () => {
    engine.audio.unlock();
    engine.fireSecondaryMissile();
  });
  root.querySelector('[data-weapon-ult]')?.addEventListener('click', () => {
    engine.audio.unlock();
    engine.fireSignatureUltimate();
  });

  // Sync Mouse-Aim Steering Mode across HUD Pill, Settings & Aim Cursor Visual
  function updateAimCursorVisual(nx = 0, ny = 0) {
    if (!aimCursorEl || !aimTetherLine) return;
    const active = engine.input.mouseSteerEnabled && !isTouchDevice && engine.phase === 'playing' && !cameraDragActive;
    const dist = Math.hypot(nx, ny);
    if (!active || dist < 0.04) {
      aimCursorEl.hidden = true;
      aimTetherLine.setAttribute('x2', '50%');
      aimTetherLine.setAttribute('y2', '50%');
      return;
    }
    const px = 50 + nx * 50;
    const py = 50 + ny * 50;
    aimCursorEl.hidden = false;
    aimCursorEl.style.left = `${px.toFixed(2)}%`;
    aimCursorEl.style.top = `${py.toFixed(2)}%`;
    aimTetherLine.setAttribute('x2', `${px.toFixed(2)}%`);
    aimTetherLine.setAttribute('y2', `${py.toFixed(2)}%`);
  }

  function setMouseSteerMode(enabled) {
    engine.input.mouseSteerEnabled = Boolean(enabled);
    if (!engine.input.mouseSteerEnabled) {
      engine.input.mouseX = 0;
      engine.input.mouseY = 0;
    }
    if (settingMouseSteer) settingMouseSteer.checked = engine.input.mouseSteerEnabled;
    if (steerToggleBtn) steerToggleBtn.setAttribute('aria-pressed', engine.input.mouseSteerEnabled ? 'true' : 'false');
    if (steerLabelEl) steerLabelEl.textContent = engine.input.mouseSteerEnabled ? 'Mouse Aim' : 'Free Cam';
    updateAimCursorVisual(engine.input.mouseX, engine.input.mouseY);
  }

  setMouseSteerMode(engine.input.mouseSteerEnabled);

  steerToggleBtn?.addEventListener('click', () => {
    engine.audio.unlock();
    engine.audio.playUiClick();
    setMouseSteerMode(!engine.input.mouseSteerEnabled);
    showBanner(
      engine.input.mouseSteerEnabled ? 'MOUSE AIM-FOLLOW ENGAGED' : 'FREE-CAM FLIGHT MODE',
      engine.input.mouseSteerEnabled ? 'Move cursor to steer · Right-drag to orbit camera' : 'Drag anywhere to orbit · Use WASD / Arrows to fly',
      2200,
    );
  });

  // Settings Modal
  function toggleSettings(open) {
    const show = typeof open === 'boolean' ? open : settingsEl.hidden;
    releaseControls();
    settingsEl.hidden = !show;
    engine.setPaused(show || starMap?.isOpen() || talentsDialog?.open || arenaDialog?.open);
    if (show) settingsEl.querySelector('[data-close-settings]')?.focus();
    else root.querySelector('[data-open-settings]')?.focus();
  }

  root.querySelector('[data-open-settings]')?.addEventListener('click', () => toggleSettings(true));
  for (const btn of root.querySelectorAll('[data-close-settings]')) {
    btn.addEventListener('click', () => toggleSettings(false));
  }
  root.querySelector('[data-settings-hangar]')?.addEventListener('click', () => {
    toggleSettings(false);
    engine.setPhase('menu');
  });

  settingMouseSteer?.addEventListener('change', () => {
    setMouseSteerMode(settingMouseSteer.checked);
  });
  settingBloom?.addEventListener('change', () => engine.setBloom(settingBloom.checked));
  settingInvert?.addEventListener('change', () => engine.setInvertPitch(settingInvert.checked));
  settingFps?.addEventListener('change', () => {
    engine.setShowFps(settingFps.checked);
    if (fpsPill) fpsPill.hidden = !settingFps.checked;
  });
  settingQuality?.addEventListener('change', () => {
    engine.setQuality(settingQuality.value);
    syncQualityControls();
  });

  root.querySelector('[data-gameover-respawn]')?.addEventListener('click', () => engine.respawnPlayer());
  root.querySelector('[data-gameover-hangar]')?.addEventListener('click', () => engine.setPhase('menu'));

  // ── KEYBOARD & MOUSE CONTROLS (EVERSPACE 2 / FREELANCER FEEL!) ────────
  const axes = createFlightAxes(engine.input);
  const { keys } = axes;
  const lastRollTapAt = { KeyA: 0, KeyD: 0, KeyQ: 0, KeyE: 0 };
  const DOUBLE_TAP_WINDOW_MS = 260;

  let cameraDragActive = false;
  let cameraDragButton = 0;
  let cameraDragDist = 0;
  let hangarDragActive = false;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let viewportPointerId = null;
  let stickPtrId = null;
  let thrPtrId = null;
  const actionPointers = new Map();

  function releaseControls() {
    clearTimeout(primaryPulseTimer);
    axes.reset();
    if (hangarDragActive) engine.handleHangarDrag(0, 0, false);
    if (cameraDragActive) engine.cockpit.handleOrbitPointer(0, 0, false);
    cameraDragActive = hangarDragActive = false;
    stickPtrId = thrPtrId = viewportPointerId = null;
    actionPointers.clear();
    if (stickKnob) stickKnob.style.transform = 'translate(0, 0)';
    updateAimCursorVisual(0, 0);
  }

  window.addEventListener('blur', releaseControls);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseControls();
  });

  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!settingsEl.hidden) {
      if (e.code === 'Escape') toggleSettings(false);
      return;
    }
    if (e.target?.closest?.('input, select, textarea, [contenteditable]')) return;
    if (firstFlightDialog?.open) return;
    if (talentsDialog?.open || arenaDialog?.open) {
      if (e.code === 'KeyK' && !e.repeat && talentsDialog?.open) talentsDialog.close();
      if (e.code === 'KeyL' && !e.repeat && arenaDialog?.open) arenaDialog.close();
      return;
    }
    if (e.repeat && !keys.has(e.code)) return;
    if (engine.phase === 'cinematic' && (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter')) {
      e.preventDefault();
      engine.finishCinematic();
      return;
    }

    if (e.code === 'Tab' && engine.phase === 'playing' && !starMap?.isOpen() && !engine.photoMode.active && dossierEl.hidden) {
      e.preventDefault();
      engine.audio.playUiClick();
      setMouseSteerMode(!engine.input.mouseSteerEnabled);
      return;
    }

    if (e.code === 'KeyM') {
      if (starMap?.isOpen()) closeStarMap();
      else if (engine.phase === 'playing') openStarMap();
      return;
    }
    if (e.code === 'Escape') {
      if (engine.photoMode.active) {
        engine.setPhotoMode(false);
      } else if (starMap?.isOpen()) {
        closeStarMap();
      } else if (!dossierEl.hidden) {
        dossierEl.hidden = true;
        engine.audio.stopVoiceover?.();
      } else if (engine.phase === 'playing' && !talentsDialog?.open && !arenaDialog?.open) {
        toggleSettings();
      }
      return;
    }

    if (e.code === 'KeyK' && !starMap?.isOpen()) {
      openTalentsDialog();
      return;
    }
    if (e.code === 'KeyL' && !starMap?.isOpen()) {
      openArenaDialog('mp');
      return;
    }

    if (engine.phase === 'playing' && !starMap?.isOpen() && !talentsDialog?.open && !arenaDialog?.open) {
      if (e.code === 'KeyP') {
        engine.setPhotoMode(!engine.photoMode.active);
        return;
      }
      if (engine.photoMode.active) return;

      if (e.code === 'Digit1') {
        engine.setPowerMode('wep');
        return;
      }
      if (e.code === 'Digit2') {
        engine.setPowerMode('eng');
        return;
      }
      if (e.code === 'Digit3') {
        engine.setPowerMode('shd');
        return;
      }
      if (e.code === 'Digit4') {
        engine.setPowerMode('balanced');
        return;
      }
      if (e.code === 'Enter' && engine.lowOrbit?.active && !engine.lowOrbit?.isSun) {
        e.preventDefault();
        engine.triggerOrbitalDescent();
        return;
      }
      if (e.code === 'KeyV') {
        engine.toggleCameraMode();
        return;
      }
      if (e.code === 'KeyR') {
        engine.fireSecondaryMissile();
        return;
      }
      if (e.code === 'KeyX') {
        engine.fireSignatureUltimate();
        return;
      }
      if (e.code === 'KeyT') {
        engine.cycleTarget();
        return;
      }
      if (e.code === 'KeyF') {
        engine.triggerOrbitalScan();
        return;
      }
      if (e.code === 'KeyC' && !e.repeat) {
        engine.triggerFlare?.();
        return;
      }
      if (e.code === 'KeyB' && !e.repeat) {
        const dir = (keys.has('KeyA') || keys.has('KeyQ') || keys.has('ArrowLeft')) ? -1 : 1;
        triggerBarrelRollWithAchievements(dir);
        return;
      }
      if (!e.repeat && (e.code === 'KeyA' || e.code === 'KeyD' || e.code === 'KeyQ' || e.code === 'KeyE')) {
        const dir = (e.code === 'KeyA' || e.code === 'KeyQ') ? -1 : 1;
        const now = performance.now();
        const isShiftRoll = e.shiftKey && (e.code === 'KeyA' || e.code === 'KeyD');
        const isDoubleTap = now - lastRollTapAt[e.code] <= DOUBLE_TAP_WINDOW_MS;
        lastRollTapAt[e.code] = isDoubleTap ? 0 : now;
        if (isShiftRoll || isDoubleTap) {
          triggerBarrelRollWithAchievements(dir);
        }
      }
    }

    if (engine.phase !== 'playing' || starMap?.isOpen()) return;
    keys.add(e.code);
    axes.sync();
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    axes.sync();
  });

  viewport.addEventListener('contextmenu', (e) => e.preventDefault());

  viewport.addEventListener('pointerdown', (e) => {
    if (viewportPointerId !== null) return;
    viewportPointerId = e.pointerId;
    try { viewport.setPointerCapture(e.pointerId); } catch { /* Window listeners still handle release. */ }
    engine.audio.unlock();
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    if (engine.phase === 'menu') {
      hangarDragActive = true;
      return;
    }
    if (engine.phase === 'playing') {
      if (engine.photoMode.active) {
        cameraDragActive = true;
        cameraDragButton = e.button;
        cameraDragDist = 0;
        return;
      }
      if (engine.input.mouseSteerEnabled) {
        if (e.button === 0) {
          axes.setMouseDown(true);
        } else if (e.button === 2) {
          cameraDragActive = true;
          cameraDragButton = 2;
          cameraDragDist = 0;
          updateAimCursorVisual(0, 0);
        }
      } else {
        cameraDragActive = true;
        cameraDragButton = e.button;
        cameraDragDist = 0;
      }
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!settingsEl.hidden || starMap?.isOpen() || talentsDialog?.open || arenaDialog?.open) return;
    if (viewportPointerId !== null && e.pointerId !== viewportPointerId) return;
    const dx = e.clientX - lastPtrX;
    const dy = e.clientY - lastPtrY;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;

    if (engine.phase === 'menu' && hangarDragActive) {
      engine.handleHangarDrag(dx, dy, true);
      return;
    }

    if (engine.phase === 'playing') {
      if (engine.photoMode.active && cameraDragActive) {
        cameraDragDist += Math.abs(dx) + Math.abs(dy);
        engine.handlePhotoDrag(dx, dy);
        return;
      }
      if (cameraDragActive) {
        cameraDragDist += Math.abs(dx) + Math.abs(dy);
        engine.cockpit.handleOrbitPointer(dx, dy, true);
      } else if (engine.input.mouseSteerEnabled && !isTouchDevice && e.pointerType !== 'touch' && viewport.contains(e.target)) {
        const rect = viewport.getBoundingClientRect();
        engine.input.mouseX = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
        engine.input.mouseY = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
        updateAimCursorVisual(engine.input.mouseX, engine.input.mouseY);
      }
    }
  });

  viewport.addEventListener('pointerleave', () => {
    if (engine.input.mouseSteerEnabled && !isTouchDevice) {
      engine.input.mouseX = 0;
      engine.input.mouseY = 0;
      updateAimCursorVisual(0, 0);
    }
  });

  function endViewportDrag(e) {
    if (e.pointerId !== viewportPointerId) return;
    viewportPointerId = null;
    if (hangarDragActive) {
      hangarDragActive = false;
      engine.handleHangarDrag(0, 0, false);
    }
    axes.setMouseDown(false);
    if (cameraDragActive) {
      const wasClick = cameraDragDist <= 5;
      const btn = cameraDragButton;
      cameraDragActive = false;
      engine.cockpit.handleOrbitPointer(0, 0, false);
      if (e.type === 'pointerup' && wasClick && engine.phase === 'playing' && !engine.photoMode.active) {
        if (btn === 2) {
          engine.fireSecondaryMissile();
        } else if (btn === 0 && !engine.input.mouseSteerEnabled) {
          pulsePrimary(120);
        }
      }
    }
  }
  window.addEventListener('pointerup', endViewportDrag);
  window.addEventListener('pointercancel', endViewportDrag);
  viewport.addEventListener('lostpointercapture', endViewportDrag);

  viewport.addEventListener('wheel', (e) => {
    if (e.target instanceof Element && e.target.closest('dialog, .space-modal, .space-panel')) return;
    const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 160 : 1;
    const dy = e.deltaY * scale;
    if (!dy) return;
    const clampedDy = clamp(dy, -200, 200);
    if (engine.phase === 'menu') {
      e.preventDefault();
      engine.handleHangarZoom(clampedDy);
    } else if (engine.phase === 'playing') {
      e.preventDefault();
      if (engine.photoMode.active) {
        engine.updatePhotoMode({ distance: engine.photoMode.distance + clampedDy * 0.015 });
      } else if (engine.input.mouseSteerEnabled && !cameraDragActive) {
        // Mouse wheel adjusts smooth cruise throttle when flying!
        engine.flight.state.throttle = clamp(engine.flight.state.throttle - Math.sign(dy) * 0.08, -0.25, 1.0);
      } else {
        engine.cockpit.handleOrbitZoom(clampedDy);
      }
    }
  }, { passive: false });

  // ── MOBILE TOUCH VIRTUAL JOYSTICK & ACTION BUTTONS ────────────────────
  const stickZone = root.querySelector('[data-touch-stick="left"]');
  const stickKnob = root.querySelector('[data-stick-knob="left"]');
  if (stickZone && stickKnob) {
    const moveStick = (e) => {
      if (e.pointerId !== stickPtrId) return;
      const rect = stickKnob.parentElement.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = 40;
      const dx = clamp(e.clientX - cx, -maxR, maxR);
      const dy = clamp(e.clientY - cy, -maxR, maxR);
      stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      axes.steer(dx / maxR, dy / maxR);
    };
    stickZone.addEventListener('pointerdown', (e) => {
      if (stickPtrId !== null) return;
      e.preventDefault();
      engine.audio.unlock();
      stickPtrId = e.pointerId;
      try { stickZone.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
      moveStick(e);
    });
    stickZone.addEventListener('pointermove', moveStick);
    const releaseStick = (e) => {
      if (e.pointerId !== stickPtrId) return;
      stickPtrId = null;
      stickKnob.style.transform = 'translate(0, 0)';
      axes.steer(0, 0);
    };
    stickZone.addEventListener('pointerup', releaseStick);
    stickZone.addEventListener('pointercancel', releaseStick);
    stickZone.addEventListener('lostpointercapture', releaseStick);
  }

  // Vertical Touch Throttle Slider beside left STEER joystick
  if (throttleRail) {
    const applyThrottleTouch = (clientY) => {
      const track = throttleRail.querySelector('.space-throttle-track');
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const ratio = clamp(1 - (clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      engine.flight.state.throttle = ratio;
      if (throttleFill) throttleFill.style.height = `${Math.round(ratio * 100)}%`;
      if (throttleThumb) throttleThumb.style.bottom = `calc(${Math.round(ratio * 100)}% - 10px)`;
    };
    throttleRail.addEventListener('pointerdown', (e) => {
      if (thrPtrId !== null) return;
      e.preventDefault();
      engine.audio.unlock();
      thrPtrId = e.pointerId;
      try { throttleRail.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
      applyThrottleTouch(e.clientY);
    });
    throttleRail.addEventListener('pointermove', (e) => {
      if (e.pointerId !== thrPtrId) return;
      applyThrottleTouch(e.clientY);
    });
    const endThr = (e) => {
      if (e.pointerId !== thrPtrId) return;
      thrPtrId = null;
    };
    throttleRail.addEventListener('pointerup', endThr);
    throttleRail.addEventListener('pointercancel', endThr);
    throttleRail.addEventListener('lostpointercapture', endThr);
  }

  for (const btn of root.querySelectorAll('[data-touch-action]')) {
    const action = btn.dataset.touchAction;
    if (action === 'fire' || action === 'boost') {
      btn.addEventListener('pointerdown', (e) => {
        if (actionPointers.has(action)) return;
        e.preventDefault();
        engine.audio.unlock();
        actionPointers.set(action, e.pointerId);
        try { btn.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        axes.hold(action, true);
      });
      const release = (e) => {
        if (actionPointers.get(action) !== e.pointerId) return;
        actionPointers.delete(action);
        axes.hold(action, false);
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
    } else {
      btn.addEventListener('click', () => {
        engine.audio.unlock();
        if (action === 'missile') engine.fireSecondaryMissile();
        if (action === 'ult') engine.fireSignatureUltimate();
        if (action === 'camera') engine.toggleCameraMode();
      });
    }
  }

  window.addEventListener('resize', () => {
    if (touchHud) {
      touchHud.hidden = !isCompactMobile() || engine.phase !== 'playing';
    }
  });

  // ── DEBUG / REAL-GPU QA HOOK (`window.__SPACE_SIM__`) ─────────────────
  window.__SPACE_SIM__ = {
    getState: () => engine.getState(),
    setCameraMode: (mode) => engine.setCameraMode(mode),
    openStarMap: () => openStarMap(),
    closeStarMap: () => closeStarMap(),
    openTalents: () => openTalentsDialog(),
    openArena: (tab) => openArenaDialog(tab),
    triggerWarp: (systemId, bodyId) => engine.triggerWarp(systemId, bodyId),
    warpToBody: (systemId, bodyId) => engine.warpToBody(systemId, bodyId),
    loadSystem: (systemId, opts) => engine.loadSystem(systemId, opts),
    spawnWave: (opts) => engine.spawnWave(opts),
    spawnCapitalBoss: (opts) => engine.spawnCapitalBoss(opts),
    setPowerMode: (mode) => engine.setPowerMode(mode),
    setPhotoMode: (active) => engine.setPhotoMode(active),
    startDailySortie: () => engine.startDailySortie(),
    joinMultiplayer: (opts) => engine.joinMultiplayer(opts),
    leaveMultiplayer: () => engine.leaveMultiplayer(),
    startImmediate: () => engine.startImmediate(),
    startCinematic: () => engine.startCinematic(),
    finishCinematic: () => engine.finishCinematic(),
    selectShip: (id) => engine.selectShip(id),
    demoExplosion: (opts) => engine.demoExplosion(opts),
    triggerUltimate: () => engine.fireSignatureUltimate({ force: true }),
    triggerOrbitalScan: () => engine.triggerOrbitalScan(),
    triggerFlare: () => engine.triggerFlare?.(),
    triggerBarrelRoll: (dir = 1) => triggerBarrelRollWithAchievements(dir),
    setHangarCockpitPreview: (v) => setHangarCockpitPreviewState(v),
    showOrbitalTransition: (fx) => showOrbitalTransition(fx),
    triggerHitmarker: (ev) => triggerHitmarker(ev),
    triggerIncomingThreat: (ev) => triggerIncomingThreat(ev),
    showWingmanChatter: (ev) => showWingmanChatter(ev),
    engine,
  };
}

function launch() {
  try {
    initSpaceSim();
  } catch (error) {
    showLaunchFailure(error);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', launch, { once: true });
} else {
  launch();
}
