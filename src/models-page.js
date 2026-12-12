import { canRecordModelVideo, recordModelVideo } from './models-recording.js';
import { brandIcon } from './brand-icons.js';
import {
  CAMERA_PRESETS,
  createBoss3DStage,
  createChamberBackdropLayer,
  defaultLightingForExpansion,
  defaultWieldModeForEntry,
  loadBoss3DManifest,
  loadCatalogShard,
  loadCatalogShardsIndex,
  loadChamberBackdrops,
  loadShowcase3DManifest,
  resolveBoss3DModel,
  resolveShowcase3DModel,
  validWieldModesForEntry,
} from './boss-viewer-3d.js';
import { instanceById } from './instances-data.js';
import { expansionById } from './expansion-timeline.js';
import { audioTourById } from './audio-tours-data.js';
import { itemRecordPath, modelAtlasPath, tourPath } from './library-paths.js';
import { itemPageForModel } from './items-data.js';
import { canonicalSlugForModelParam, modelVariantFromSelection, resolveModelPathSlug } from './model-slugs.js';
import { createModelGraphicsNotice, modelAppearance, readCompareAppearance, writeComparison } from './models-view-state.js';
import { bossRowKey, showcaseRowKey, visibleShardCount } from './model-catalog-counts.js';
import { applyPreviewFrameSize, buildEmbedUrl, buildIframeSnippet, copyModelText, createPreviewCameraCapture, wireCopyButton } from './models-embed-docs.js';
import {
  PLINTH_GROUPS,
  SIMPLE_FINISH_BY_ID,
  SIMPLE_PLINTH_FINISHES,
  THEMED_PLINTH_BY_ID,
  THEMED_PLINTHS,
  getThemedPlinth,
  resolveDefaultPlinth,
} from './plinths-manifest.js';
import {
  animateSplashBackdropToCanvas,
  applySplashPresentationToElement,
  cancelSplashBackdropAnimation,
  createSplashIdleController,
  ensureSplashFonts,
  fitSplashBannerToLane,
  formatHeightLabel,
  inferSplashThemeFromPixels,
  preloadSplashBrandLogo,
  renderSplashBackdropToCanvas,
  renderSplashPosterDataURLAsync,
  resolveSplashPresentation,
  waitForSplashFont,
  withSplashThemeOverride,
} from './splash-themes.js';

export const SHOWCASE_ROUTES = {
  'arthas-menethil': '#retail/northrend/icecrown',
  'arthas-lich-king': '#retail/northrend/icecrown',
  'arthas-death-knight': '#retail/northrend/dragonblight',
  'arthas-paladin': '#retail/eastern-kingdoms/tirisfal-glades',
  'illidan-stormrage': '#retail/outland/shadowmoon-valley',
  'illidan-tbc': '#retail/outland/shadowmoon-valley',
  'illidan-legion': '#retail/broken-isles/broken-shore',
  'illidan-kaldorei': '#retail/kalimdor/mount-hyjal',
  'sylvanas-windrunner': '#retail/eastern-kingdoms/tirisfal-glades',
  'sylvanas-banshee-queen': '#retail/eastern-kingdoms/tirisfal-glades',
  'sylvanas-ranger-general': '#retail/quelthalas/eversong-woods',
  'xalatath': '#retail/quelthalas/eversong-woods',
  'deathwing-earth-warder': '#retail/deepholm',
  'alexstrasza': '#retail/dragon-isles/the-waking-shores',
  'alexstrasza-dragon': '#retail/dragon-isles/the-waking-shores',
  'anduin-wrynn': '#retail/eastern-kingdoms/elwynn-forest/stormwind-city',
  'anduin-high-king': '#retail/eastern-kingdoms/elwynn-forest/stormwind-city',
  'anduin-tww': '#retail/khaz-algar/hallowfall',
  'garrosh-hellscream': '#retail/kalimdor/durotar/orgrimmar',
  'guldan': '#retail/broken-isles/broken-shore',
  'jaina-proudmoore': '#retail/kul-tiras/tiragarde-sound',
  'kaelthas-sunstrider': '#retail/outland/netherstorm',
  'khadgar': '#retail/broken-isles/dalaran-broken-isles',
  'magni-bronzebeard': '#retail/eastern-kingdoms/dun-morogh/ironforge',
  'malfurion': '#retail/broken-isles/valsharah',
  'medivh': '#retail/eastern-kingdoms/deadwind-pass',
  'queen-azshara': '#retail/nazjatar',
  'thrall': '#retail/kalimdor/durotar',
  'tyrande': '#retail/kalimdor/teldrassil',
  'varian': '#retail/eastern-kingdoms/elwynn-forest/stormwind-city',
  'frostmourne': '#retail/northrend/icecrown',
  'invincible': '#retail/northrend/icecrown',
  'the-vindicaar': '#retail/argus',
  'the-xenedar': '#retail/argus/krokuun',
  'the-exodar': '#retail/kalimdor/azuremyst-isle',
  'the-genedar': '#retail/outland/nagrand',
  'tempest-keep': '#retail/outland/netherstorm',
  'the-fel-hammer': '#retail/mardum',
  'dalaran': '#retail/broken-isles/dalaran-broken-isles',
  'dark-portal': '#retail/eastern-kingdoms/blasted-lands',
};

export const SHOWCASE_EXPANSIONS = {
  'arthas-menethil': 'wrath',
  'arthas-lich-king': 'wrath',
  'arthas-death-knight': 'wrath',
  'arthas-paladin': 'classic',
  'illidan-stormrage': 'burning-crusade',
  'illidan-tbc': 'burning-crusade',
  'illidan-legion': 'legion',
  'sylvanas-windrunner': 'shadowlands',
  'sylvanas-banshee-queen': 'wrath',
  'sylvanas-ranger-general': 'classic',
  'xalatath': 'midnight',
  'deathwing-earth-warder': 'cataclysm',
  'alexstrasza': 'dragonflight',
  'alexstrasza-dragon': 'dragonflight',
  'anduin-wrynn': 'the-war-within',
  'anduin-high-king': 'battle-for-azeroth',
  'anduin-tww': 'the-war-within',
  'garrosh-hellscream': 'mists',
  'guldan': 'legion',
  'jaina-proudmoore': 'battle-for-azeroth',
  'kaelthas-sunstrider': 'burning-crusade',
  'khadgar': 'legion',
  'magni-bronzebeard': 'the-war-within',
  'malfurion': 'legion',
  'medivh': 'burning-crusade',
  'queen-azshara': 'battle-for-azeroth',
  'thrall': 'cataclysm',
  'tyrande': 'shadowlands',
  'varian': 'legion',
  'frostmourne': 'wrath',
  'invincible': 'wrath',
  'the-vindicaar': 'legion',
  'the-xenedar': 'legion',
  'the-exodar': 'burning-crusade',
  'the-genedar': 'burning-crusade',
  'tempest-keep': 'burning-crusade',
  'the-fel-hammer': 'legion',
  'orgrims-hammer': 'wrath',
  'the-skybreaker': 'wrath',
  'horde-zeppelin': 'wrath',
  'dark-iron-steam-tank': 'warlords',
  'dalaran': 'wrath',
  'dark-portal': 'burning-crusade',
};

const FEATURED_SLUGS = [
  'arthas-menethil',
  'illidan-stormrage',
  'sylvanas-windrunner',
  'xalatath',
  'frostmourne',
  'invincible',
  'deathwing-earth-warder',
  'alexstrasza-dragon',
  'queen-azshara',
  'the-vindicaar',
  'tempest-keep',
  'the-fel-hammer',
  'the-exodar',
  'the-genedar',
  'the-xenedar',
  'dark-portal',
  'dalaran',
];

// Multi-era character evolution timelines displayed right beneath the model title
const CHARACTER_ERA_FAMILIES = [
  {
    id: 'arthas',
    label: 'Arthas Menethil',
    eras: [
      { label: 'Prince', slugs: ['arthas-paladin'] },
      { label: 'Death Knight', slugs: ['arthas-death-knight'] },
      { label: 'Lich King', slugs: ['arthas-lich-king', 'arthas-menethil', 'boss-1636'] },
    ],
  },
  {
    id: 'anduin',
    label: 'Anduin Wrynn',
    eras: [
      { label: 'Boy King', slugs: ['anduin-boy-king'] },
      { label: 'Stormwind King', slugs: ['anduin-high-king'] },
      { label: 'Domination', slugs: ['anduin-domination', 'anduin-wrynn', 'boss-2469'] },
      { label: 'TWW', slugs: ['anduin-tww'] },
    ],
  },
  {
    id: 'sylvanas',
    label: 'Sylvanas Windrunner',
    eras: [
      { label: 'Ranger-General', slugs: ['sylvanas-ranger-general'] },
      { label: 'Banshee Queen', slugs: ['sylvanas-banshee-queen'] },
      { label: 'Warchief', slugs: ['sylvanas-warchief', 'boss-323'] },
      { label: 'Shadowlands', slugs: ['sylvanas-mawsworn', 'sylvanas-windrunner', 'boss-2441'] },
      { label: 'Restored', slugs: ['sylvanas-restored'] },
    ],
  },
  {
    id: 'jaina',
    label: 'Jaina Proudmoore',
    eras: [
      { label: 'Dalaran', slugs: ['jaina-young', 'boss-285'] },
      { label: 'Archmage', slugs: ['jaina-archmage'] },
      { label: 'Lord Admiral', slugs: ['jaina-lord-admiral', 'jaina-proudmoore', 'boss-2343'] },
    ],
  },
  {
    id: 'thrall',
    label: 'Thrall',
    eras: [
      { label: 'Warchief', slugs: ['thrall-warchief'] },
      { label: 'World Shaman', slugs: ['thrall-world-shaman'] },
      { label: 'Elder', slugs: ['thrall-modern', 'thrall'] },
    ],
  },
  {
    id: 'illidan',
    label: 'Illidan Stormrage',
    eras: [
      { label: 'Night Elf', slugs: ['illidan-kaldorei'] },
      { label: 'Black Temple', slugs: ['illidan-tbc'] },
      { label: 'Betrayer', slugs: ['illidan-legion', 'illidan-stormrage', 'boss-1590'] },
    ],
  },
  {
    id: 'medivh',
    label: 'Medivh',
    eras: [
      { label: 'Classic', slugs: ['medivh-classic'] },
      { label: 'Karazhan', slugs: ['medivh-legion', 'medivh'] },
      { label: 'Prophet Raven', slugs: ['medivh-raven'] },
    ],
  },
  {
    id: 'kaelthas',
    label: "Kael'thas Sunstrider",
    eras: [
      { label: 'Tempest Keep', slugs: ['kaelthas-tempest-keep', 'kaelthas-sunstrider', 'boss-1576'] },
      { label: 'Fel-Touched', slugs: ['kaelthas-fel', 'boss-533'] },
      { label: 'Revendreth', slugs: ['kaelthas-revendreth'] },
    ],
  },
  {
    id: 'azshara',
    label: 'Queen Azshara',
    eras: [
      { label: 'Highborne', slugs: ['azshara-highborne', 'boss-291'] },
      { label: 'Empress of Nazjatar', slugs: ['azshara-naga', 'queen-azshara', 'boss-2361'] },
    ],
  },
  {
    id: 'deathwing',
    label: 'Deathwing',
    eras: [
      { label: 'Neltharion', slugs: ['deathwing-neltharion', 'boss-2523'] },
      { label: 'Worldbreaker', slugs: ['deathwing-cataclysm', 'boss-318'] },
      { label: 'Madness', slugs: ['deathwing-madness', 'deathwing-earth-warder', 'boss-333'] },
    ],
  },
  {
    id: 'magni',
    label: 'Magni Bronzebeard',
    eras: [
      { label: 'King of Ironforge', slugs: ['magni-king'] },
      { label: 'Speaker of Azeroth', slugs: ['magni-diamond', 'magni-bronzebeard'] },
    ],
  },
  {
    id: 'xalatath',
    label: "Xal'atath",
    eras: [
      { label: 'Black Empire Blade', slugs: ['xalatath-blade'] },
      { label: 'Harbinger', slugs: ['xalatath-harbinger', 'xalatath'] },
    ],
  },
  {
    id: 'alexstrasza',
    label: 'Alexstrasza',
    eras: [
      { label: 'Visage', slugs: ['alexstrasza'] },
      { label: 'Aspect Dragon', slugs: ['alexstrasza-dragon'] },
    ],
  },
  {
    id: 'uther',
    label: 'Uther the Lightbringer',
    eras: [
      { label: 'Paladin', slugs: ['uther-paladin', 'uther'] },
      { label: 'Ascended Kyrian', slugs: ['uther-kyrian'] },
      { label: 'Forsworn', slugs: ['uther-forsworn'] },
    ],
  },
  {
    id: 'nozdormu',
    label: 'Nozdormu',
    eras: [
      { label: 'Visage', slugs: ['nozdormu', 'nozdormu-visage'] },
      { label: 'Aspect Dragon', slugs: ['nozdormu-dragon'] },
      { label: 'Murozond', slugs: ['murozond', 'boss-289'] },
    ],
  },
  {
    id: 'ysera',
    label: 'Ysera',
    eras: [
      { label: 'Visage', slugs: ['ysera', 'ysera-visage'] },
      { label: 'Aspect Dragon', slugs: ['ysera-dragon'] },
      { label: 'Nightmare', slugs: ['ysera-nightmare'] },
      { label: 'Ardenweald', slugs: ['ysera-ardenweald'] },
    ],
  },
  {
    id: 'kalecgos',
    label: 'Kalecgos',
    eras: [
      { label: 'Visage', slugs: ['kalecgos'] },
      { label: 'Aspect Dragon', slugs: ['kalecgos-dragon'] },
    ],
  },
  {
    id: 'arbiter',
    label: 'The Arbiter',
    eras: [
      { label: 'Original Arbiter', slugs: ['the-arbiter'] },
      { label: 'Pelagos', slugs: ['pelagos-arbiter'] },
    ],
  },
];

// Character Saga Audio Tour slug/prefix mapping
const CHARACTER_TOUR_RULES = [
  { pattern: /^(arthas|frostmourne|invincible|boss-1636)/, tourId: 'arthas-menethil' },
  { pattern: /^(illidan|warglaive|boss-1590)/, tourId: 'illidan-stormrage' },
  { pattern: /^(sylvanas|boss-2441|boss-323)/, tourId: 'sylvanas-windrunner' },
  { pattern: /^(anduin|shalamayne|boss-2469)/, tourId: 'anduin-wrynn' },
  { pattern: /^(thrall|doomhammer)/, tourId: 'thrall-son-of-frostwolf' },
  { pattern: /^(jaina|boss-2343|boss-285)/, tourId: 'jaina-proudmoore' },
  { pattern: /^medivh/, tourId: 'medivh-last-guardian' },
  { pattern: /^(azshara|queen-azshara|boss-2361|boss-291)/, tourId: 'queen-azshara' },
  { pattern: /^(deathwing|boss-318|boss-333|boss-2523)/, tourId: 'deathwing-earth-warder' },
  { pattern: /^(kaelthas|ashes-of-alar|boss-1576|boss-533)/, tourId: 'kaelthas-sunstrider' },
  { pattern: /^xalatath/, tourId: 'xalatath-harbinger' },
  { pattern: /^(magni|muradin|brann|boss-606|boss-1627)/, tourId: 'bronzebeard-legacy' },
];

const VALID_LIGHTINGS = new Set(['neutral', 'off', 'gold', 'celestial', 'frost', 'fel', 'ember', 'void']);
const VALID_CAMERAS = new Set(CAMERA_PRESETS);
const PLAY_ICON = '<svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M5.5 3.8v12.4L16 10 5.5 3.8Z"/></svg>';
const PAUSE_ICON = '<svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M5 4h3.5v12H5V4Zm6.5 0H15v12h-3.5V4Z"/></svg>';
const SPEED_STEPS = [1, 0.5, 0.25, 1.5];
const PAGE_SIZE = 120;

function supportsNativePopover() {
  return typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');
}

function hidePopoverSafe(el) {
  if (!el) return;
  try {
    if (supportsNativePopover() && el.matches(':popover-open')) {
      el.hidePopover();
    } else {
      el.classList.remove('is-popover-open');
    }
  } catch {
    el.classList.remove('is-popover-open');
  }
}

function wirePopoverFallback(triggerBtn, popoverEl) {
  if (!triggerBtn || !popoverEl || supportsNativePopover()) return;
  triggerBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    for (const other of document.querySelectorAll('.models-popover.is-popover-open')) {
      if (other !== popoverEl) hidePopoverSafe(other);
    }
    popoverEl.classList.toggle('is-popover-open');
  });
  document.addEventListener('click', (event) => {
    if (!popoverEl.contains(event.target) && !triggerBtn.contains(event.target)) {
      popoverEl.classList.remove('is-popover-open');
    }
  });
}

function formatHeightMeters(val) {
  const h = Number(val);
  if (!Number.isFinite(h) || h <= 0) return '2.0m';
  return h >= 100 ? `${Math.round(h)}m` : `${h.toFixed(1)}m`;
}

function formatDossierHeight(val) {
  const h = Number(val);
  if (!Number.isFinite(h) || h <= 0) return '';
  const mStr = h >= 100 ? `${Math.round(h)}m` : `${h.toFixed(1)}m`;
  const ftVal = h * 3.28084;
  const ftStr = ftVal < 1 ? `${ftVal.toFixed(1)} ft` : `${Math.round(ftVal)} ft`;
  return `${mStr} (${ftStr})`;
}

function defaultWikiSlug(name) {
  return String(name || '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .trim()
    .replace(/\s+/g, '_');
}

let modelDossiersPromise = null;
function loadModelDossiers() {
  if (!modelDossiersPromise) {
    modelDossiersPromise = fetch('/models-dossier.json')
      .then((res) => {
        if (res.ok) return res.json();
        return fetch('/src/models-dossier.json').then(r => (r.ok ? r.json() : {}));
      })
      .catch(() => ({}));
  }
  return modelDossiersPromise;
}

async function initModelsStudio(root) {
  const stageEl = root.querySelector('[data-models-stage]');
  const canvasHost = root.querySelector('[data-models-canvas]');
  const loadingEl = root.querySelector('[data-models-loading]');
  const loadingTextEl = root.querySelector('[data-models-loading-text]');
  const errorEl = root.querySelector('[data-models-error]');
  const errorTextEl = root.querySelector('[data-models-error-text]');
  const retryBtn = root.querySelector('[data-models-retry]');

  const catalogEl = root.querySelector('[data-models-catalog]');
  const backdropEl = root.querySelector('[data-models-backdrop]');
  const listEl = root.querySelector('[data-models-list]');
  const countEl = root.querySelector('[data-catalog-count]');
  const searchInput = root.querySelector('[data-models-search]');
  const catButtons = [...root.querySelectorAll('[data-cat-filter]')];
  const expansionSelect = root.querySelector('[data-expansion-filter]');

  const titleEl = root.querySelector('[data-model-title]');
  const titleMirrorEl = root.querySelector('[data-model-title-mirror]');
  const subtitleEl = root.querySelector('[data-model-subtitle]');
  const badgeEl = root.querySelector('[data-model-badge]');
  const expEl = root.querySelector('[data-model-exp]');
  const erasEl = root.querySelector('[data-model-eras]');
  const variantsEl = root.querySelector('[data-model-variants]');
  const atlasLinkEl = root.querySelector('[data-model-atlas-link]');
  const loreJumpLink = root.querySelector('[data-model-lore-jump]');
  const tourLinkEl = root.querySelector('[data-model-tour-link]');
  const shareBtn = root.querySelector('[data-model-share]');
  const sharePopover = root.querySelector('[data-share-popover]');
  const sharePopoverClose = sharePopover?.querySelector('[data-share-popover-close]');
  const shareModelNameEl = sharePopover?.querySelector('[data-share-model-name]');
  const shareUrlInput = sharePopover?.querySelector('[data-share-url]');
  const shareIncludeViewCheck = sharePopover?.querySelector('[data-share-include-view]');
  const sharePlatformLinks = [...(sharePopover?.querySelectorAll('[data-share-platform]') || [])];
  const shareDiscordBtn = sharePopover?.querySelector('[data-share-discord]');
  const shareNativeBtn = sharePopover?.querySelector('[data-share-native]');
  const shareStatusEl = sharePopover?.querySelector('[data-share-status]');
  const copyBtn = root.querySelector('[data-model-copy]');
  const embedBtn = root.querySelector('[data-model-embed]');
  const randomBtns = [...root.querySelectorAll('[data-model-random]')];

  // Desktop HUD collapse / expand toggle (− / + in top-right corner of top-left card)
  const hudIdentityEl = root.querySelector('[data-hud-identity]');
  const hudCollapseBtn = root.querySelector('[data-hud-collapse]');
  const hudCollapseGlyph = root.querySelector('[data-hud-collapse-glyph]');

  // Below-the-fold Lore & Model Dossier section (sibling after </main>)
  const dossierEl = document.querySelector('[data-model-dossier]');
  const dossierEyebrowEl = dossierEl?.querySelector('[data-dossier-eyebrow]');
  const dossierTitleEl = dossierEl?.querySelector('[data-dossier-title]');
  const dossierEpithetEl = dossierEl?.querySelector('[data-dossier-epithet]');
  const dossierTaglineEl = dossierEl?.querySelector('[data-dossier-tagline]');
  const dossierLoreEl = dossierEl?.querySelector('[data-dossier-lore]');
  const dossierLinksEl = dossierEl?.querySelector('[data-dossier-links]');
  const dossierFactsEl = dossierEl?.querySelector('[data-dossier-facts]');
  const dossierRelatedEl = dossierEl?.querySelector('[data-dossier-related]');

  // Mobile HUD & bottom-sheet controls
  const hudTitlebar = root.querySelector('.models-hud-titlebar');
  const mobileInfoToggle = root.querySelector('[data-mobile-info-toggle]');
  const mobileInfoClose = root.querySelector('[data-mobile-info-close]');
  const controlsBackdropEl = root.querySelector('[data-controls-backdrop]');
  const mobilePlayBtn = root.querySelector('[data-mobile-play]');
  const mobileControlsToggle = root.querySelector('[data-mobile-controls-toggle]');
  const mobileControlsClose = root.querySelector('[data-mobile-controls-close]');
  const mobileSpinBtn = root.querySelector('[data-mobile-spin]');
  const mobileProxyCompareBtn = root.querySelector('[data-mobile-proxy="compare"]');
  const mobileProxyResetBtn = root.querySelector('[data-mobile-proxy="reset"]');
  const mobileProxySnapshotBtn = root.querySelector('[data-mobile-proxy="snapshot"]');
  const mobileProxyRecordBtn = root.querySelector('[data-mobile-proxy="record"]');
  const mobileProxyRecordLabel = mobileProxyRecordBtn?.querySelector('[data-mobile-record-label]');
  const mobileProxyFullscreenBtn = root.querySelector('[data-mobile-proxy="fullscreen"]');
  const mobileProxyFullscreenLabel = mobileProxyFullscreenBtn?.querySelector('[data-mobile-fullscreen-label]');

  // Artifact Forge (Dual-Wield / Off-Hand, 6 Upgrade Styles & Color Tint Swatches)
  const forgePanelEl = root.querySelector('[data-artifact-forge]');
  const forgeKickerEl = root.querySelector('[data-forge-kicker]');
  const forgeActiveTitleEl = root.querySelector('[data-forge-active-title]');
  const forgeCollapseBtn = root.querySelector('[data-forge-collapse]');
  const forgeMobileCloseBtn = root.querySelector('[data-mobile-forge-close]');
  const forgeWieldSection = root.querySelector('[data-forge-wield-section]');
  const forgeWieldMetaEl = root.querySelector('[data-forge-wield-meta]');
  const forgeWieldBarEl = root.querySelector('[data-forge-wield-bar]');
  const forgeTintsSection = root.querySelector('[data-forge-tints-section]');
  const forgeTintMetaEl = root.querySelector('[data-forge-tint-meta]');
  const forgeSwatchesEl = root.querySelector('[data-forge-swatches]');
  const forgeStylesSection = root.querySelector('[data-forge-styles-section]');
  const forgeStyleMetaEl = root.querySelector('[data-forge-style-meta]');
  const forgeStylesEl = root.querySelector('[data-forge-styles]');
  const forgeStatusEl = root.querySelector('[data-forge-status]');
  const forgeQuickbarEl = root.querySelector('[data-forge-quickbar]');
  const forgeQuickWieldEl = root.querySelector('[data-forge-quick-wield]');
  const forgeQuickSepEl = root.querySelector('[data-forge-quick-sep]');
  const forgeQuickSwatchesEl = root.querySelector('[data-forge-quick-swatches]');
  const mobileForgeToggleBtn = root.querySelector('[data-mobile-forge-toggle]');
  const forgeQuickDotEl = root.querySelector('[data-forge-quick-dot]');
  const forgeQuickLabelEl = root.querySelector('[data-forge-quick-label]');

  // Compare mode UI
  const compareToggleBtn = root.querySelector('[data-compare-toggle]');
  const comparePopover = root.querySelector('[data-compare-popover]');
  const comparePopoverClose = root.querySelector('[data-compare-popover-close]');
  const compareSearchInput = root.querySelector('[data-compare-search]');
  const compareResultsEl = root.querySelector('[data-compare-results]');
  const compareQuickBtns = [...root.querySelectorAll('[data-compare-quick]')];
  const compareRulerEl = root.querySelector('[data-compare-ruler]');
  const compareLabelEl = root.querySelector('[data-compare-label]');
  const compareBadgeEl = root.querySelector('[data-compare-badge]');
  const compareBarsEl = root.querySelector('[data-compare-bars]');
  const compareToolbarEl = root.querySelector('[data-compare-toolbar]');
  const compareScaleBtns = [...root.querySelectorAll('[data-compare-scale]')];
  const compareHsrcBtns = [...root.querySelectorAll('[data-compare-hsrc]')];
  const compareRulerToggleBtn = root.querySelector('[data-compare-ruler-toggle]');
  const compareSwapBtn = root.querySelector('[data-compare-swap]');
  const compareExitBtn = root.querySelector('[data-compare-exit]');

  // Chamber backdrop picker UI
  const chamberTriggerBtn = root.querySelector('[data-chamber-trigger]');
  const chamberTriggerLabel = root.querySelector('[data-chamber-trigger-label]');
  const chamberPopover = root.querySelector('[data-chamber-popover]');
  const chamberPopoverClose = root.querySelector('[data-chamber-popover-close]');
  const chamberAutoBtn = root.querySelector('[data-chamber-pick="auto"]');
  const chamberAutoPreview = root.querySelector('[data-chamber-auto-preview]');
  const chamberAutoName = root.querySelector('[data-chamber-auto-name]');
  const chamberGroupsEl = root.querySelector('[data-chamber-groups]');

  // AAA Plinth picker UI
  const plinthTriggerBtn = root.querySelector('[data-plinth-trigger]');
  const plinthTriggerLabel = root.querySelector('[data-plinth-trigger-label]');
  const plinthPopover = root.querySelector('[data-plinth-popover]');
  const plinthPopoverClose = root.querySelector('[data-plinth-popover-close]');
  const plinthModeBtns = [...root.querySelectorAll('[data-plinth-mode]')];
  const plinthSimplePanel = root.querySelector('[data-plinth-simple-panel]');
  const plinthFinishesEl = root.querySelector('[data-plinth-finishes]');
  const plinthThemedPanel = root.querySelector('[data-plinth-themed-panel]');
  const plinthAutoBtn = root.querySelector('[data-plinth-pick="auto"]');
  const plinthAutoPreview = root.querySelector('[data-plinth-auto-preview]');
  const plinthAutoName = root.querySelector('[data-plinth-auto-name]');
  const plinthGroupsEl = root.querySelector('[data-plinth-groups]');

  // 360° Turntable Video Export button
  const record360Btn = root.querySelector('[data-record-360]');
  const recordLabelEl = root.querySelector('[data-record-label]');

  // Embed modal
  const embedDialog = root.querySelector('#models-embed-dialog');
  const embedModalName = embedDialog?.querySelector('[data-embed-modal-name]');
  const embedPreviewShell = embedDialog?.querySelector('[data-embed-preview-shell]');
  const embedSizeBadge = embedDialog?.querySelector('[data-embed-size-badge]');
  const embedPreview = embedDialog?.querySelector('[data-embed-preview]');
  const embedCodeEl = embedDialog?.querySelector('[data-embed-code]');
  const embedCopyCodeBtn = embedDialog?.querySelector('[data-embed-copy-code]');
  const embedCopyUrlBtn = embedDialog?.querySelector('[data-embed-copy-url]');
  const embedSizeBtns = [...(embedDialog?.querySelectorAll('[data-embed-size]') || [])];
  const embedBgBtns = [...(embedDialog?.querySelectorAll('[data-embed-bg]') || [])];
  const embedBgSelect = embedDialog?.querySelector('[data-embed-bg-select]');
  const embedHexInput = embedDialog?.querySelector('[data-embed-hex]');
  const embedCameraBtns = [...(embedDialog?.querySelectorAll('[data-embed-opt-camera]') || [])];
  const embedCaptureCamBtn = embedDialog?.querySelector('[data-embed-capture-camera]');
  const embedResetCamBtn = embedDialog?.querySelector('[data-embed-reset-camera]');
  const embedCamYaw = embedDialog?.querySelector('[data-embed-cam-yaw]');
  const embedCamPitch = embedDialog?.querySelector('[data-embed-cam-pitch]');
  const embedCamZoom = embedDialog?.querySelector('[data-embed-cam-zoom]');
  const embedCamPanX = embedDialog?.querySelector('[data-embed-cam-panx]');
  const embedCamPanY = embedDialog?.querySelector('[data-embed-cam-pany]');
  const embedCamValEls = {
    yaw: embedDialog?.querySelector('[data-embed-cam-val="yaw"]'),
    pitch: embedDialog?.querySelector('[data-embed-cam-val="pitch"]'),
    zoom: embedDialog?.querySelector('[data-embed-cam-val="zoom"]'),
    panX: embedDialog?.querySelector('[data-embed-cam-val="panX"]'),
    panY: embedDialog?.querySelector('[data-embed-cam-val="panY"]'),
  };
  const embedStyleBtns = [...(embedDialog?.querySelectorAll('[data-embed-opt-style]') || [])];
  const embedLightingBtns = [...(embedDialog?.querySelectorAll('[data-embed-opt-lighting]') || [])];
  const embedAnimSelect = embedDialog?.querySelector('[data-embed-opt-anim]');
  const embedControlBtns = [...(embedDialog?.querySelectorAll('[data-embed-opt-controls]') || [])];
  const embedTurntableCheck = embedDialog?.querySelector('[data-embed-opt-turntable]');
  const embedPedestalCheck = embedDialog?.querySelector('[data-embed-opt-pedestal]');
  const embedPlinthSelect = embedDialog?.querySelector('[data-embed-plinth-select]');
  const embedPlinthModeBtns = [...(embedDialog?.querySelectorAll('[data-embed-plinth-mode]') || [])];
  const embedParticlesCheck = embedDialog?.querySelector('[data-embed-opt-particles]');
  const embedTitleCheck = embedDialog?.querySelector('[data-embed-opt-title]');
  const embedAutoplayCheck = embedDialog?.querySelector('[data-embed-opt-autoplay]');

  const catalogToggleBtn = root.querySelector('[data-catalog-toggle]');
  const catalogCloseBtn = root.querySelector('[data-catalog-close]');
  const splashToggleBtn = root.querySelector('[data-splash-toggle]');
  const splashTagEl = root.querySelector('[data-splash-tag]');
  const splashNameEl = root.querySelector('[data-splash-name]');
  const splashTaglineEl = root.querySelector('[data-splash-tagline]');
  const splashSubEl = root.querySelector('[data-splash-sub]');
  const splashBannerEl = root.querySelector('.models-splash-banner');
  const splashLockupEl = root.querySelector('.models-splash-lockup');
  const splashBgCanvasEl = root.querySelector('[data-splash-bg-canvas]');
  const splashPrevBtn = root.querySelector('[data-splash-prev]');
  const splashNextBtn = root.querySelector('[data-splash-next]');
  const splashReplayBtn = root.querySelector('[data-splash-replay]');
  const splashPosterBtn = root.querySelector('[data-splash-poster]');
  const splashExitBtn = root.querySelector('[data-splash-exit]');
  const cameraResetBtn = root.querySelector('[data-camera-reset]');
  const snapshotBtn = root.querySelector('[data-snapshot-btn]');
  const fullscreenBtn = root.querySelector('[data-fullscreen-toggle]');
  const fullscreenLabelEl = root.querySelector('[data-fullscreen-label]');

  const animRow = root.querySelector('[data-anim-row]');
  const playBtn = root.querySelector('[data-anim-play]');
  const animSelect = root.querySelector('[data-anim-select]');
  const scrubber = root.querySelector('[data-anim-scrubber]');
  const timeEl = root.querySelector('[data-anim-time]');
  const speedBtn = root.querySelector('[data-anim-speed]');
  const introBtn = root.querySelector('[data-anim-intro]');
  const cameraPresetButtons = [...root.querySelectorAll('[data-camera-preset]')];
  const styleButtons = [...root.querySelectorAll('[data-style-mode]')];
  const lightingButtons = [...root.querySelectorAll('[data-lighting-preset]')];
  const turntableBtn = root.querySelector('[data-toggle-turntable]');
  const particlesBtn = root.querySelector('[data-toggle-particles]');
  const transparentBtn = root.querySelector('[data-toggle-transparent]');

  const d = root.dataset;
  const locale = d.locale || 'en';
  const atlasHref = d.atlasHref || '/atlas/';
  const modelsBasePath = d.modelsPath || '/models/';
  const normModelsBase = modelsBasePath.endsWith('/') ? modelsBasePath : `${modelsBasePath}/`;
  const embedBasePath = d.embedPath || '/models/embed/';
  const prodEmbedBase = `${(d.productionOrigin || 'https://wowcosmos.com').replace(/\/$/, '')}/models/embed/`;
  const mobileQuery = matchMedia('(max-width: 960px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const chamberBackdropLayer = createChamberBackdropLayer(stageEl, { className: 'models-chamber-backdrop' });

  wirePopoverFallback(shareBtn, sharePopover);
  wirePopoverFallback(chamberTriggerBtn, chamberPopover);
  wirePopoverFallback(plinthTriggerBtn, plinthPopover);
  wirePopoverFallback(compareToggleBtn, comparePopover);
  wirePopoverFallback(mobileProxyCompareBtn, comparePopover);
  sharePopoverClose?.addEventListener('click', () => hidePopoverSafe(sharePopover));
  chamberPopoverClose?.addEventListener('click', () => hidePopoverSafe(chamberPopover));
  plinthPopoverClose?.addEventListener('click', () => hidePopoverSafe(plinthPopover));
  comparePopoverClose?.addEventListener('click', () => hidePopoverSafe(comparePopover));

  const state = {
    catalog: [],
    filtered: [],
    renderedLimit: PAGE_SIZE,
    category: 'all',
    expansion: 'all',
    query: '',
    hudCollapsed: false,
    activeItem: null,
    activeResolved: null,
    activeVariantIndex: 0,
    activeTintIndex: 0,
    activeWieldMode: null,
    forgeCollapsed: false,
    compareItem: null,
    compareResolved: null,
    compareSeq: 0,
    backdropMode: 'obsidian', // 'obsidian' | 'auto' | 'transparent' | chamber/studio backdrop id
    activeBackdrop: null,
    chamberApi: null,
    plinthMode: 'themed', // 'none' | 'simple' | 'themed'
    plinthModeExplicit: false,
    plinthSimpleFinish: 'lighting',
    plinthTheme: 'auto', // 'auto' | themed plinth id
    plinthAutoMatch: { mode: 'themed', plinthId: 'titan-sanctuary' },
    cameraPreset: 'full',
    customCameraView: null,
    userMovedCamera: false,
    speedIndex: 0,
    paused: false,
    splashing: false,
    splashSticky: false,
    turntable: !reducedMotion,
    particles: true,
    transparent: false,
    styleMode: 'classic',
    lighting: 'gold',
    duration: 0,
    scrubbing: false,
    recording: false,
    cancelRecording: null,
    contextLost: false,
    stage: null,
    loadSeq: 0,
  };

  function categoryLabel(cat) {
    if (cat === 'hero') return d.labelHero || 'Hero';
    if (cat === 'weapon') return d.labelWeapon || 'Weapon';
    if (cat === 'armor') return d.labelArmor || 'Armor';
    if (cat === 'item') return d.labelItem || 'Item';
    if (cat === 'artifact') return d.labelArtifact || 'Legion Artifact';
    if (cat === 'mount') return d.labelMount || 'Mount';
    if (cat === 'pet') return d.labelPet || 'Battle Pet';
    if (cat === 'world-boss') return d.labelWorldBoss || 'World Boss';
    if (cat === 'rare') return d.labelRare || 'Rare Mob';
    if (cat === 'starship') return d.labelStarship || 'Vehicle';
    if (cat === 'monument') return d.labelMonument || 'Monument';
    if (cat === 'raid') return d.labelRaid || 'Raid Boss';
    return d.labelDungeon || 'Dungeon Boss';
  }

  function isMobileControlsOpen() {
    return mobileQuery.matches && stageEl?.dataset.mobileControls === 'open';
  }

  function isMobileInfoOpen() {
    return mobileQuery.matches && stageEl?.dataset.mobileInfo === 'open';
  }

  function isMobileForgeOpen() {
    return mobileQuery.matches && stageEl?.dataset.mobileForge === 'open';
  }

  function syncMobileBackdrop() {
    if (!controlsBackdropEl) return;
    const open = mobileQuery.matches && (isMobileControlsOpen() || isMobileInfoOpen() || isMobileForgeOpen());
    controlsBackdropEl.hidden = !open;
  }

  function setMobileControlsOpen(open, { restoreFocus = false } = {}) {
    if (!stageEl) return;
    const shouldOpen = Boolean(open) && mobileQuery.matches;
    if (shouldOpen) {
      if (isMobileInfoOpen()) setMobileInfoOpen(false);
      if (isMobileForgeOpen()) setMobileForgeOpen(false);
      if (isCatalogOpen()) setDrawerOpen(false);
    }
    stageEl.dataset.mobileControls = shouldOpen ? 'open' : 'closed';
    mobileControlsToggle?.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    syncMobileBackdrop();
    if (shouldOpen) {
      mobileControlsClose?.focus({ preventScroll: true });
    } else if (restoreFocus) {
      mobileControlsToggle?.focus();
    }
  }

  function setMobileInfoOpen(open, { restoreFocus = false } = {}) {
    if (!stageEl) return;
    const shouldOpen = Boolean(open) && mobileQuery.matches;
    if (shouldOpen) {
      if (isMobileControlsOpen()) setMobileControlsOpen(false);
      if (isMobileForgeOpen()) setMobileForgeOpen(false);
      if (isCatalogOpen()) setDrawerOpen(false);
    }
    stageEl.dataset.mobileInfo = shouldOpen ? 'open' : 'closed';
    mobileInfoToggle?.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    syncMobileBackdrop();
    if (shouldOpen) {
      mobileInfoClose?.focus({ preventScroll: true });
    } else if (restoreFocus) {
      mobileInfoToggle?.focus();
    }
  }

  function setMobileForgeOpen(open, { restoreFocus = false } = {}) {
    if (!stageEl) return;
    const shouldOpen = Boolean(open) && mobileQuery.matches && Boolean(forgePanelEl) && !forgePanelEl.hidden;
    if (shouldOpen) {
      if (isMobileControlsOpen()) setMobileControlsOpen(false);
      if (isMobileInfoOpen()) setMobileInfoOpen(false);
      if (isCatalogOpen()) setDrawerOpen(false);
    }
    stageEl.dataset.mobileForge = shouldOpen ? 'open' : 'closed';
    mobileForgeToggleBtn?.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    syncMobileBackdrop();
    if (shouldOpen) {
      forgeMobileCloseBtn?.focus({ preventScroll: true });
    } else if (restoreFocus) {
      mobileForgeToggleBtn?.focus();
    }
  }

  function setDrawerOpen(open, { restoreFocus = false } = {}) {
    if (catalogEl) catalogEl.inert = !open;
    if (mobileQuery.matches) {
      if (open) {
        if (isMobileControlsOpen()) setMobileControlsOpen(false);
        if (isMobileInfoOpen()) setMobileInfoOpen(false);
        if (isMobileForgeOpen()) setMobileForgeOpen(false);
      }
      root.dataset.mobileDrawer = open ? 'open' : 'closed';
      if (backdropEl) backdropEl.hidden = !open;
      catalogToggleBtn?.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        catalogCloseBtn?.focus({ preventScroll: true });
      } else if (restoreFocus) {
        catalogToggleBtn?.focus();
      }
    } else {
      root.dataset.catalogCollapsed = open ? 'false' : 'true';
      catalogToggleBtn?.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open && restoreFocus) catalogToggleBtn?.focus();
      requestAnimationFrame(() => state.stage?.resize());
    }
  }

  function isCatalogOpen() {
    if (mobileQuery.matches) return root.dataset.mobileDrawer === 'open';
    return root.dataset.catalogCollapsed !== 'true';
  }

  function syncViewportMode() {
    if (catalogEl) catalogEl.inert = mobileQuery.matches || root.dataset.catalogCollapsed === 'true';
    if (mobileQuery.matches) {
      root.dataset.mobileDrawer = 'closed';
      if (backdropEl) backdropEl.hidden = true;
      if (stageEl) {
        stageEl.dataset.mobileControls = 'closed';
        stageEl.dataset.mobileInfo = 'closed';
        stageEl.dataset.mobileForge = 'closed';
      }
      catalogToggleBtn?.setAttribute('aria-expanded', 'false');
      mobileControlsToggle?.setAttribute('aria-expanded', 'false');
      mobileInfoToggle?.setAttribute('aria-expanded', 'false');
      mobileForgeToggleBtn?.setAttribute('aria-expanded', 'false');
      syncMobileBackdrop();
    } else {
      root.dataset.mobileDrawer = 'closed';
      if (backdropEl) backdropEl.hidden = true;
      if (stageEl) {
        stageEl.dataset.mobileControls = 'closed';
        stageEl.dataset.mobileInfo = 'closed';
        stageEl.dataset.mobileForge = 'closed';
      }
      catalogToggleBtn?.setAttribute('aria-expanded', root.dataset.catalogCollapsed !== 'true' ? 'true' : 'false');
      mobileControlsToggle?.setAttribute('aria-expanded', 'false');
      mobileInfoToggle?.setAttribute('aria-expanded', 'false');
      mobileForgeToggleBtn?.setAttribute('aria-expanded', 'false');
      syncMobileBackdrop();
    }
    requestAnimationFrame(() => state.stage?.resize());
  }

  syncViewportMode();
  mobileQuery.addEventListener('change', syncViewportMode);

  catalogToggleBtn?.addEventListener('click', () => setDrawerOpen(!isCatalogOpen()));
  catalogCloseBtn?.addEventListener('click', () => setDrawerOpen(false, { restoreFocus: true }));
  backdropEl?.addEventListener('click', () => setDrawerOpen(false, { restoreFocus: true }));

  function setHudCollapsed(collapsed) {
    state.hudCollapsed = Boolean(collapsed);
    if (hudIdentityEl) {
      hudIdentityEl.dataset.hudCollapsed = state.hudCollapsed ? 'true' : 'false';
    }
    if (hudCollapseBtn) {
      const label = state.hudCollapsed
        ? (d.labelExpandInfo || 'Expand model info')
        : (d.labelMinimizeInfo || 'Minimize model info');
      hudCollapseBtn.setAttribute('aria-expanded', state.hudCollapsed ? 'false' : 'true');
      hudCollapseBtn.setAttribute('aria-label', label);
      hudCollapseBtn.title = label;
    }
    if (hudCollapseGlyph) {
      hudCollapseGlyph.textContent = state.hudCollapsed ? '+' : '−';
    }
    if (state.hudCollapsed) hidePopoverSafe(sharePopover);
  }

  hudCollapseBtn?.addEventListener('click', (event) => {
    event.stopPropagation();
    setHudCollapsed(!state.hudCollapsed);
  });

  mobileInfoToggle?.addEventListener('click', (event) => {
    event.stopPropagation();
    setMobileInfoOpen(!isMobileInfoOpen(), { restoreFocus: isMobileInfoOpen() });
  });
  hudTitlebar?.addEventListener('click', (event) => {
    if (mobileQuery.matches) {
      if (event.target?.closest?.('[data-mobile-info-toggle]')) return;
      setMobileInfoOpen(!isMobileInfoOpen());
      return;
    }
    if (state.hudCollapsed) {
      setHudCollapsed(false);
    }
  });
  mobileInfoClose?.addEventListener('click', () => setMobileInfoOpen(false, { restoreFocus: true }));

  mobileControlsToggle?.addEventListener('click', () => setMobileControlsOpen(!isMobileControlsOpen()));
  mobileControlsClose?.addEventListener('click', () => setMobileControlsOpen(false, { restoreFocus: true }));
  mobileForgeToggleBtn?.addEventListener('click', () => setMobileForgeOpen(!isMobileForgeOpen()));
  forgeMobileCloseBtn?.addEventListener('click', () => setMobileForgeOpen(false, { restoreFocus: true }));
  forgeCollapseBtn?.addEventListener('click', () => {
    state.forgeCollapsed = !state.forgeCollapsed;
    if (forgePanelEl) {
      forgePanelEl.dataset.forgeCollapsed = state.forgeCollapsed ? 'true' : 'false';
    }
    forgeCollapseBtn.setAttribute('aria-expanded', state.forgeCollapsed ? 'false' : 'true');
  });
  controlsBackdropEl?.addEventListener('click', () => {
    if (isMobileControlsOpen()) setMobileControlsOpen(false, { restoreFocus: true });
    if (isMobileInfoOpen()) setMobileInfoOpen(false, { restoreFocus: true });
    if (isMobileForgeOpen()) setMobileForgeOpen(false, { restoreFocus: true });
  });
  canvasHost?.addEventListener('pointerdown', () => {
    if (isMobileControlsOpen()) setMobileControlsOpen(false);
    if (isMobileInfoOpen()) setMobileInfoOpen(false);
    if (isMobileForgeOpen()) setMobileForgeOpen(false);
  });

  const graphicsNotice = createModelGraphicsNotice(errorEl, retryBtn, retryGraphics);
  // Give a directly linked item time to load its catalogue shard before WebGL starts.
  const linkedModel = new URLSearchParams(location.search).get('model')?.trim().toLowerCase();
  if (!linkedModel?.startsWith('item-')) void ensureStage().catch(() => null);
  const [showcaseManifest, bossManifest, chamberApi, shardsIndex] = await Promise.all([
    loadShowcase3DManifest(),
    loadBoss3DManifest(),
    loadChamberBackdrops(),
    loadCatalogShardsIndex(),
  ]);
  state.chamberApi = chamberApi;

  const featuredOrder = new Map(FEATURED_SLUGS.map((slug, idx) => [slug, idx]));
  const items = [];
  const itemByParam = new Map();

  for (const [slug, entry] of Object.entries(showcaseManifest.entries || {})) {
    const expId = entry.expansion || SHOWCASE_EXPANSIONS[slug] || 'midnight';
    const exp = expansionById.get(expId);
    const cat = entry.category || 'hero';
    const showcaseItem = {
      key: `showcase:${slug}`,
      param: slug,
      kind: 'showcase',
      slug,
      name: entry.name || slug,
      category: cat,
      expansion: expId,
      expansionName: exp?.name || '',
      instanceId: entry.instanceId || '',
      instanceName: entry.zone || entry.subtitle || '',
      subtitle: entry.subtitle || '',
      zone: entry.zone || '',
      backdrop: entry.backdrop || '',
      height: Number(entry.height) || 0,
      atlasRoute: entry.atlasRoute || SHOWCASE_ROUTES[slug] || '',
      lighting: entry.lighting || defaultLightingForExpansion(expId, 'raid', { slug, name: entry.name, bossId: entry.bossId, category: cat, instanceId: entry.instanceId, expansion: expId }),
      animations: entry.animations || [],
      emitterCount: entry.m2Emitters || 0,
      modelCount: Array.isArray(entry.models) ? entry.models.length : 1,
      featuredRank: featuredOrder.has(slug) ? featuredOrder.get(slug) : 99,
      searchText: `${entry.name || ''} ${slug} ${cat} ${exp?.name || ''} ${entry.zone || ''} ${entry.faction || ''} ${entry.subtitle || ''} ${entry.description || ''}`.toLowerCase(),
    };
    items.push(showcaseItem);
    itemByParam.set(slug.toLowerCase(), showcaseItem);
  }

  const bossEntriesSorted = Object.entries(bossManifest.entries || {})
    .sort((a, b) => Number(a[0]) - Number(b[0]));
  const seenBossSignature = new Set();
  const bossItemsById = new Map();

  for (const [bossId, entry] of bossEntriesSorted) {
    const inst = instanceById.get(entry.instanceId);
    const expId = entry.expansion || inst?.expansion || 'classic';
    const exp = expansionById.get(expId);
    const cat = inst?.kind === 'raid' ? 'raid' : 'dungeon';
    const bossItem = {
      key: `boss:${bossId}`,
      param: `boss-${bossId}`,
      kind: 'boss',
      bossId: Number(bossId),
      name: entry.name || `Boss #${bossId}`,
      category: cat,
      expansion: expId,
      expansionName: exp?.name || '',
      instanceId: entry.instanceId || '',
      instanceName: inst?.name || entry.instanceId || '',
      height: Number(entry.height) || 0,
      atlasRoute: entry.instanceId ? `#retail/${entry.instanceId}` : '',
      lighting: entry.lighting || defaultLightingForExpansion(expId, cat, { bossId: Number(bossId), name: entry.name, instanceId: entry.instanceId, category: cat, expansion: expId }),
      animations: entry.animations || [],
      emitterCount: entry.m2Emitters || 0,
      modelCount: Array.isArray(entry.models) ? entry.models.length : 1,
      featuredRank: 1000,
      searchText: `${entry.name || ''} ${inst?.name || ''} ${entry.instanceId || ''} ${exp?.name || ''} ${cat} ${bossId}`.toLowerCase(),
    };
    bossItemsById.set(String(bossId), bossItem);
    itemByParam.set(`boss-${bossId}`, bossItem);

    const sig = bossRowKey(entry, bossId);
    if (seenBossSignature.has(sig)) continue;
    seenBossSignature.add(sig);
    items.push(bossItem);
  }

  items.sort((a, b) => {
    if (a.featuredRank !== b.featuredRank) return a.featuredRank - b.featuredRank;
    if (a.kind !== b.kind) return a.kind === 'showcase' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  state.catalog = items;

  // ── On-Demand R2 Catalog Shards (World Bosses, Legion Artifacts, Mounts, Pets, Rares) ──
  const loadedShardIds = new Set();
  const failedShardIds = new Set();
  const partialShardIds = new Set();
  const loadingShardPromises = new Map();
  const showcaseCatNameKeys = new Set(
    items
      .filter(it => it.kind === 'showcase')
      .map(showcaseRowKey),
  );

  function syncCategoryBadges() {
    const catCounts = new Map([['all', state.catalog.length]]);
    for (const item of state.catalog) {
      catCounts.set(item.category, (catCounts.get(item.category) || 0) + 1);
    }
    // Include unloaded R2 shard counts so category pills show true totals immediately
    for (const shard of Object.values(shardsIndex?.shards || {})) {
      if (loadedShardIds.has(shard.id) || partialShardIds.has(shard.id)) continue;
      const n = visibleShardCount(shard);
      if (n <= 0) continue;
      catCounts.set(shard.category, (catCounts.get(shard.category) || 0) + n);
      catCounts.set('all', (catCounts.get('all') || 0) + n);
    }
    for (const badge of root.querySelectorAll('[data-cat-count]')) {
      const key = badge.dataset.catCount;
      if (key) badge.textContent = String(catCounts.get(key) ?? 0);
    }
  }

  function mergeShardData(shardId, shardData) {
    if (loadedShardIds.has(shardId)) return 0;
    const entries = shardData?.entries || {};
    let added = 0;
    for (const [slug, entry] of Object.entries(entries)) {
      const lowerSlug = slug.toLowerCase();
      if (itemByParam.has(lowerSlug)) continue;
      const cat = entry.category || 'hero';
      const normKey = showcaseRowKey(entry);
      // Duplicate display names still have distinct shareable model IDs.
      const expId = entry.expansion || 'classic';
      const exp = expansionById.get(expId);
      const shardItem = {
        key: `showcase:${slug}`,
        param: slug,
        kind: 'showcase',
        slug,
        shardId,
        itemId: entry.itemId,
        name: entry.name || slug,
        category: cat,
        expansion: expId,
        expansionName: exp?.name || '',
        instanceId: entry.instanceId || '',
        instanceName: entry.zone || entry.subtitle || '',
        subtitle: entry.subtitle || '',
        zone: entry.zone || '',
        backdrop: entry.backdrop || '',
        height: Number(entry.height) || 0,
        atlasRoute: entry.atlasRoute || '',
        lighting: entry.lighting || defaultLightingForExpansion(expId, 'raid', { slug, name: entry.name, bossId: entry.bossId, category: cat, instanceId: entry.instanceId, expansion: expId }),
        animations: entry.animations || [],
        emitterCount: entry.m2Emitters || 0,
        modelCount: Array.isArray(entry.models) ? entry.models.length : 1,
        featuredRank: 1500,
        searchText: `${entry.name || ''} ${slug} ${cat} ${exp?.name || ''} ${entry.zone || ''} ${entry.subtitle || ''} ${entry.itemId || ''}`.toLowerCase(),
      };
      if (!showcaseCatNameKeys.has(normKey)) state.catalog.push(shardItem);
      itemByParam.set(lowerSlug, shardItem);
      added++;
    }
    if (added > 0) {
      state.catalog.sort((a, b) => {
        if (a.featuredRank !== b.featuredRank) return a.featuredRank - b.featuredRank;
        if (a.kind !== b.kind) return a.kind === 'showcase' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
    }
    syncCategoryBadges();
    return added;
  }

  async function ensureCatalogShardLoaded(shardId) {
    if (!shardId || loadedShardIds.has(shardId) || !shardsIndex?.shards?.[shardId]) return false;
    if (!loadingShardPromises.has(shardId)) {
      failedShardIds.delete(shardId);
      loadingShardPromises.set(
        shardId,
        loadCatalogShard(shardId)
          .then((data) => {
            if (!Object.keys(data?.entries || {}).length) {
              failedShardIds.add(shardId);
              return false;
            }
            mergeShardData(shardId, data);
            if (data.incomplete) {
              partialShardIds.add(shardId);
              failedShardIds.add(shardId);
            } else {
              partialShardIds.delete(shardId);
              loadedShardIds.add(shardId);
            }
            syncCategoryBadges();
            return true;
          })
          .catch(() => {
            failedShardIds.add(shardId);
            return false;
          })
          .finally(() => loadingShardPromises.delete(shardId)),
      );
    }
    return loadingShardPromises.get(shardId);
  }

  async function ensureShardsForCategory(category) {
    const needed = (shardsIndex?.shardIdsForCategory?.(category) || [])
      .filter(id => !loadedShardIds.has(id));
    if (!needed.length) return false;
    await Promise.all(needed.map(id => ensureCatalogShardLoaded(id)));
    return true;
  }

  function refreshCatalog(category = state.category) {
    ensureShardsForCategory(category).then((requested) => {
      if (!requested) return;
      applyFilters({ keepPage: true });
      if (compareSearchInput?.value) renderCompareSearchResults(compareSearchInput.value);
    });
  }

  syncCategoryBadges();

  // ── Grouped Chamber Backdrop Picker ──────────────────────────────────────
  function buildChamberPicker() {
    if (!chamberGroupsEl || !state.chamberApi) return;
    const { CHAMBER_BACKDROP_GROUPS = [], CHAMBER_BACKDROPS = [] } = state.chamberApi;
    const byGroup = new Map();
    for (const b of CHAMBER_BACKDROPS) {
      if (!b || b.id === 'auto') continue;
      const g = b.group || 'classic';
      if (!byGroup.has(g)) byGroup.set(g, []);
      byGroup.get(g).push(b);
    }

    const frag = document.createDocumentFragment();
    for (const grp of CHAMBER_BACKDROP_GROUPS) {
      const list = byGroup.get(grp.id) || [];
      if (!list.length) continue;
      const section = document.createElement('div');
      section.className = 'models-chamber-group';

      const heading = document.createElement('div');
      heading.className = 'models-chamber-group-title';
      heading.textContent = grp.label;
      section.appendChild(heading);

      const grid = document.createElement('div');
      grid.className = 'models-chamber-grid';

      for (const b of list) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'models-chamber-swatch';
        btn.dataset.chamberPick = b.id;
        btn.setAttribute('aria-pressed', 'false');
        btn.title = b.label || b.shortLabel || b.id;

        const thumb = document.createElement('span');
        thumb.className = 'models-chamber-thumb';
        if (b.isTransparent) {
          thumb.classList.add('is-transparent');
        } else {
          thumb.style.background = b.cssGradient || '#141022';
          if (b.imageUrl) {
            thumb.style.backgroundImage = `url("${b.imageUrl}"), ${b.cssGradient || 'linear-gradient(#141022,#0a0812)'}`;
            thumb.style.backgroundSize = 'cover';
            thumb.style.backgroundPosition = 'center';
          }
        }

        const label = document.createElement('span');
        label.className = 'models-chamber-label';
        label.textContent = b.shortLabel || b.label || b.id;

        btn.append(thumb, label);
        btn.addEventListener('click', () => {
          setStudioBackdrop(b.id);
          hidePopoverSafe(chamberPopover);
        });
        grid.appendChild(btn);
      }

      section.appendChild(grid);
      frag.appendChild(section);
    }

    chamberGroupsEl.replaceChildren(frag);
  }

  chamberAutoBtn?.addEventListener('click', () => {
    setStudioBackdrop('auto');
    hidePopoverSafe(chamberPopover);
  });

  function applyChamberBackdropForActive({ updateUrlParam = false } = {}) {
    const api = state.chamberApi;
    if (!api) return;

    const entryForMatch = state.activeResolved || state.activeItem || {};
    const autoMatched = api.resolveChamberBackdrop(entryForMatch);

    if (chamberAutoName && autoMatched) {
      chamberAutoName.textContent = autoMatched.label || autoMatched.shortLabel || 'Studio';
    }
    if (chamberAutoPreview && autoMatched) {
      chamberAutoPreview.style.background = autoMatched.cssGradient || '#141022';
      if (autoMatched.imageUrl) {
        chamberAutoPreview.style.backgroundImage = `url("${autoMatched.imageUrl}"), ${autoMatched.cssGradient || 'none'}`;
        chamberAutoPreview.style.backgroundSize = 'cover';
        chamberAutoPreview.style.backgroundPosition = 'center';
      } else {
        chamberAutoPreview.style.backgroundImage = '';
      }
    }

    let chosen = null;
    if (state.backdropMode === 'transparent') {
      chosen = api.getChamberBackdropById('transparent') || { id: 'transparent', shortLabel: 'Transparent', isTransparent: true };
    } else if (state.backdropMode === 'auto') {
      chosen = autoMatched;
    } else {
      chosen = api.getChamberBackdropById(state.backdropMode) || autoMatched;
    }

    state.activeBackdrop = chosen;
    const isTrans = Boolean(chosen?.isTransparent || state.backdropMode === 'transparent');
    state.transparent = isTrans;

    if (stageEl) {
      stageEl.dataset.backdropMode = state.backdropMode;
      stageEl.dataset.transparent = isTrans ? 'true' : 'false';
    }
    transparentBtn?.setAttribute('aria-pressed', isTrans ? 'true' : 'false');

    if (isTrans) {
      chamberBackdropLayer.clear();
      state.stage?.setTransparent(true);
      state.stage?.setBackdropTheme?.(null);
    } else {
      chamberBackdropLayer.apply(chosen);
      state.stage?.setTransparent(false);
      state.stage?.setBackdropTheme?.(chosen);
    }

    if (chamberTriggerLabel) {
      if (state.backdropMode === 'auto') {
        const autoShort = autoMatched?.shortLabel || autoMatched?.label || 'Auto';
        chamberTriggerLabel.textContent = `Chamber: Auto (${autoShort})`;
      } else {
        chamberTriggerLabel.textContent = `Chamber: ${chosen?.shortLabel || chosen?.label || state.backdropMode}`;
      }
    }

    for (const btn of root.querySelectorAll('[data-chamber-pick]')) {
      btn.setAttribute('aria-pressed', btn.dataset.chamberPick === state.backdropMode ? 'true' : 'false');
    }

    if (updateUrlParam && state.activeItem) {
      updateUrl(state.activeItem, state.activeVariantIndex);
    }
  }

  function setStudioBackdrop(mode, { updateUrlParam = true } = {}) {
    state.backdropMode = String(mode || 'obsidian').trim().toLowerCase() || 'obsidian';
    applyChamberBackdropForActive({ updateUrlParam });
  }

  buildChamberPicker();

  // ── AAA Plinth Style & Theme Picker ──────────────────────────────────────
  function serializePlinthParam() {
    const effMode = state.plinthModeExplicit ? state.plinthMode : (state.plinthAutoMatch?.mode || 'themed');
    if (!state.plinthModeExplicit && state.plinthTheme === 'auto') return null;
    if (effMode === 'none') return 'none';
    if (effMode === 'simple') {
      return state.plinthSimpleFinish && state.plinthSimpleFinish !== 'lighting'
        ? `simple:${state.plinthSimpleFinish}`
        : 'simple';
    }
    return state.plinthTheme === 'auto' ? 'themed' : state.plinthTheme;
  }

  function applyPlinthThumbBg(el, spec) {
    if (!el || !spec) return;
    if (spec.thumbUrl) {
      el.style.background = `radial-gradient(circle at 50% 62%, ${spec.accent || '#efc98e'}28 0%, #100d1c 74%)`;
      el.style.backgroundImage = `url("${spec.thumbUrl}"), radial-gradient(circle at 50% 62%, ${spec.accent || '#efc98e'}28 0%, #100d1c 74%)`;
      el.style.backgroundSize = 'contain, cover';
      el.style.backgroundRepeat = 'no-repeat';
      el.style.backgroundPosition = 'center';
    } else {
      el.style.backgroundImage = '';
      el.style.background = spec.previewGradient || '#18142a';
    }
  }

  function syncPlinthUI() {
    const autoMatch = state.plinthAutoMatch || { mode: 'themed', plinthId: 'titan-sanctuary' };
    const effMode = state.plinthModeExplicit ? state.plinthMode : (autoMatch.mode || 'themed');
    const autoSpec = getThemedPlinth(autoMatch.plinthId);
    const activeSpec = state.plinthTheme === 'auto' ? autoSpec : getThemedPlinth(state.plinthTheme);

    for (const btn of plinthModeBtns) {
      btn.setAttribute('aria-pressed', btn.dataset.plinthMode === effMode ? 'true' : 'false');
    }
    if (plinthSimplePanel) plinthSimplePanel.hidden = effMode !== 'simple';
    if (plinthThemedPanel) plinthThemedPanel.hidden = effMode !== 'themed';

    if (plinthAutoName) {
      plinthAutoName.textContent = autoMatch.mode === 'none'
        ? `None (Floating) · ${autoSpec.name}`
        : autoSpec.name;
    }
    applyPlinthThumbBg(plinthAutoPreview, autoSpec);
    if (plinthAutoBtn) {
      plinthAutoBtn.setAttribute('aria-pressed', effMode === 'themed' && state.plinthTheme === 'auto' ? 'true' : 'false');
    }

    for (const btn of root.querySelectorAll('[data-plinth-finish]')) {
      btn.setAttribute('aria-pressed', btn.dataset.plinthFinish === state.plinthSimpleFinish ? 'true' : 'false');
    }
    for (const btn of root.querySelectorAll('[data-plinth-pick]')) {
      if (btn.dataset.plinthPick === 'auto') continue;
      btn.setAttribute('aria-pressed', effMode === 'themed' && btn.dataset.plinthPick === state.plinthTheme ? 'true' : 'false');
    }

    if (plinthTriggerLabel) {
      if (effMode === 'none') {
        plinthTriggerLabel.textContent = 'Plinth: None';
      } else if (effMode === 'simple') {
        const fin = SIMPLE_FINISH_BY_ID.get(state.plinthSimpleFinish);
        plinthTriggerLabel.textContent = `Plinth: Simple (${fin?.label || 'Circle'})`;
      } else if (state.plinthTheme === 'auto') {
        plinthTriggerLabel.textContent = `Plinth: Auto (${activeSpec.name})`;
      } else {
        plinthTriggerLabel.textContent = `Plinth: ${activeSpec.name}`;
      }
    }
  }

  function buildPlinthPicker() {
    if (plinthFinishesEl) {
      const finFrag = document.createDocumentFragment();
      for (const fin of SIMPLE_PLINTH_FINISHES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'models-plinth-finish-btn';
        btn.dataset.plinthFinish = fin.id;
        btn.setAttribute('aria-pressed', fin.id === state.plinthSimpleFinish ? 'true' : 'false');
        btn.title = fin.label;

        const dot = document.createElement('span');
        dot.className = 'models-plinth-finish-dot';
        dot.style.background = fin.swatch;
        dot.setAttribute('aria-hidden', 'true');

        const label = document.createElement('span');
        label.textContent = fin.label;

        btn.append(dot, label);
        btn.addEventListener('click', () => {
          state.plinthMode = 'simple';
          state.plinthModeExplicit = true;
          state.plinthSimpleFinish = fin.id;
          state.stage?.setPlinth({ mode: 'simple', simpleFinish: fin.id });
          syncPlinthUI();
          if (state.activeItem) updateUrl(state.activeItem, state.activeVariantIndex);
        });
        finFrag.appendChild(btn);
      }
      plinthFinishesEl.replaceChildren(finFrag);
    }

    if (plinthGroupsEl) {
      const frag = document.createDocumentFragment();
      for (const grp of PLINTH_GROUPS) {
        const list = THEMED_PLINTHS.filter(p => p.group === grp.id);
        if (!list.length) continue;

        const section = document.createElement('div');
        section.className = 'models-chamber-group';

        const heading = document.createElement('div');
        heading.className = 'models-chamber-group-title';
        heading.textContent = grp.label;
        section.appendChild(heading);

        const grid = document.createElement('div');
        grid.className = 'models-plinth-grid';

        for (const p of list) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'models-plinth-card';
          btn.dataset.plinthPick = p.id;
          btn.setAttribute('aria-pressed', 'false');
          btn.title = p.name;
          btn.style.setProperty('--plinth-accent', p.accent || '#efc98e');

          const thumb = document.createElement('span');
          thumb.className = 'models-plinth-thumb';
          applyPlinthThumbBg(thumb, p);

          const label = document.createElement('span');
          label.className = 'models-plinth-label';
          label.textContent = p.name;

          btn.append(thumb, label);
          btn.addEventListener('click', () => {
            state.plinthMode = 'themed';
            state.plinthModeExplicit = true;
            state.plinthTheme = p.id;
            state.stage?.setPlinth({ mode: 'themed', theme: p.id });
            syncPlinthUI();
            if (state.activeItem) updateUrl(state.activeItem, state.activeVariantIndex);
            hidePopoverSafe(plinthPopover);
          });
          grid.appendChild(btn);
        }

        section.appendChild(grid);
        frag.appendChild(section);
      }
      plinthGroupsEl.replaceChildren(frag);
    }
  }

  for (const btn of plinthModeBtns) {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.plinthMode;
      if (!mode) return;
      state.plinthMode = mode;
      state.plinthModeExplicit = true;
      state.stage?.setPlinth({
        mode,
        simpleFinish: state.plinthSimpleFinish,
        theme: state.plinthTheme,
      });
      syncPlinthUI();
      if (state.activeItem) updateUrl(state.activeItem, state.activeVariantIndex);
      if (mode === 'none') hidePopoverSafe(plinthPopover);
    });
  }

  plinthAutoBtn?.addEventListener('click', () => {
    state.plinthTheme = 'auto';
    state.plinthMode = 'themed';
    state.plinthModeExplicit = false;
    state.stage?.setPlinth({ theme: 'auto' });
    syncPlinthUI();
    if (state.activeItem) updateUrl(state.activeItem, state.activeVariantIndex);
    hidePopoverSafe(plinthPopover);
  });

  buildPlinthPicker();
  syncPlinthUI();

  // ── Character Era Evolution Switcher ─────────────────────────────────────
  function resolveEraCatalogItem(slugs) {
    for (const slug of slugs) {
      const found = itemByParam.get(slug.toLowerCase());
      if (found) return found;
    }
    return null;
  }

  function renderEraSwitcher(activeItem) {
    if (!erasEl) return;
    if (!activeItem) {
      erasEl.hidden = true;
      erasEl.replaceChildren();
      return;
    }
    const activeParam = activeItem.param.toLowerCase();
    const family = CHARACTER_ERA_FAMILIES.find(fam =>
      fam.eras.some(era => era.slugs.some(s => s.toLowerCase() === activeParam)),
    );
    if (!family) {
      erasEl.hidden = true;
      erasEl.replaceChildren();
      return;
    }

    const resolvedEras = [];
    const seenKeys = new Set();
    for (const era of family.eras) {
      const targetItem = resolveEraCatalogItem(era.slugs);
      if (!targetItem || seenKeys.has(targetItem.key)) continue;
      seenKeys.add(targetItem.key);
      const isActive = targetItem.key === activeItem.key
        || era.slugs.some(s => s.toLowerCase() === activeParam);
      resolvedEras.push({ label: era.label, item: targetItem, isActive });
    }

    if (resolvedEras.length < 2) {
      erasEl.hidden = true;
      erasEl.replaceChildren();
      return;
    }

    erasEl.hidden = false;
    const frag = document.createDocumentFragment();
    resolvedEras.forEach((era, idx) => {
      if (idx > 0) {
        const arrow = document.createElement('span');
        arrow.className = 'models-era-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = '→';
        frag.appendChild(arrow);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'models-era-pill';
      btn.textContent = era.label;
      btn.setAttribute('aria-pressed', era.isActive ? 'true' : 'false');
      btn.addEventListener('click', () => {
        if (era.item.key !== state.activeItem?.key) {
          selectItem(era.item, 0);
        }
      });
      frag.appendChild(btn);
    });

    erasEl.replaceChildren(frag);
  }

  // ── "Hear Their Story" Audio Tour Deep Link ──────────────────────────────
  function resolveAudioTourForItem(item) {
    if (!item) return null;
    const param = String(item.param || '').toLowerCase();
    for (const rule of CHARACTER_TOUR_RULES) {
      if (rule.pattern.test(param)) {
        const tour = audioTourById.get(rule.tourId);
        if (tour) return tour;
      }
    }
    if (item.instanceId) {
      const raidTour = audioTourById.get(`raid-${item.instanceId}`);
      if (raidTour) return raidTour;
    }
    return null;
  }

  function updateAudioTourLink(item) {
    if (!tourLinkEl) return;
    const tour = resolveAudioTourForItem(item);
    if (!tour) {
      tourLinkEl.hidden = true;
      return;
    }
    tourLinkEl.hidden = false;
    tourLinkEl.href = tourPath(tour.id, locale);
    tourLinkEl.title = `${d.labelHearStory || 'Hear Their Story'}: ${tour.title}`;
  }

  // ── Catalog Filtering & Rendering ────────────────────────────────────────
  function pendingShardsForCurrentCategory() {
    const needed = shardsIndex?.shardIdsForCategory?.(state.category) || [];
    return needed.filter(id => !loadedShardIds.has(id));
  }

  function applyFilters({ keepPage = false } = {}) {
    const q = state.query.trim().toLowerCase();
    state.filtered = state.catalog.filter(item => {
      if (state.category !== 'all' && item.category !== state.category) return false;
      if (state.expansion !== 'all' && item.expansion !== state.expansion) return false;
      if (q && !item.searchText.includes(q)) return false;
      return true;
    });
    if (!keepPage) state.renderedLimit = PAGE_SIZE;
    if (countEl) {
      let displayCount = state.filtered.length;
      if (!q && state.expansion === 'all') {
        for (const id of pendingShardsForCurrentCategory()) {
          if (!partialShardIds.has(id)) displayCount += visibleShardCount(shardsIndex?.shards?.[id]);
        }
      }
      countEl.textContent = String(displayCount);
    }
    renderList();
  }

  function renderList() {
    if (!listEl) return;
    const pending = pendingShardsForCurrentCategory();
    const failed = pending.some(id => failedShardIds.has(id));
    const frag = document.createDocumentFragment();
    if (failed) {
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'models-load-more';
      retry.dataset.retryCatalog = '';
      retry.textContent = d.labelRetryCatalog || 'Some models could not load. Retry';
      retry.addEventListener('click', () => {
        refreshCatalog();
        renderList();
      });
      frag.append(retry);
    }
    if (!state.filtered.length && !failed) {
      const empty = document.createElement('p');
      empty.className = 'models-list-empty';
      empty.textContent = pending.length
        ? `Loading ${categoryLabel(state.category)} catalog…`
        : (d.labelNoResults || 'No matching 3D models found.');
      listEl.replaceChildren(empty);
      return;
    }

    const slice = state.filtered.slice(0, state.renderedLimit);
    for (const item of slice) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'models-list-item';
      const active = state.activeItem?.key === item.key;
      if (active) btn.classList.add('is-active');
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.dataset.modelKey = item.key;
      btn.dataset.category = item.category;

      const nameSpan = document.createElement('span');
      nameSpan.className = 'models-list-name';
      nameSpan.textContent = item.name;

      const metaSpan = document.createElement('span');
      metaSpan.className = 'models-list-meta';
      const parts = [item.instanceName || categoryLabel(item.category)];
      if (item.expansionName) parts.push(item.expansionName);
      if (item.modelCount > 1) parts.push(`${item.modelCount} ${d.labelModels || 'models'}`);
      metaSpan.textContent = parts.join(' · ');

      btn.append(nameSpan, metaSpan);
      btn.addEventListener('click', () => {
        selectItem(item, 0);
        if (mobileQuery.matches) setDrawerOpen(false, { restoreFocus: true });
      });
      frag.append(btn);
    }

    if (state.filtered.length > state.renderedLimit || (pending.length && !failed && state.filtered.length)) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'models-load-more';
      const remaining = state.filtered.length - state.renderedLimit;
      moreBtn.textContent = d.labelLoadMore || 'Show More Models';
      if (!pending.length) moreBtn.textContent += ` (+${remaining})`;
      moreBtn.addEventListener('click', () => {
        state.renderedLimit += PAGE_SIZE;
        if (pending.length) refreshCatalog();
        renderList();
      });
      frag.append(moreBtn);
    }

    listEl.replaceChildren(frag);
  }

  function syncListHighlight() {
    if (!listEl) return;
    for (const el of listEl.querySelectorAll('.models-list-item')) {
      const active = el.dataset.modelKey === state.activeItem?.key;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-selected', active ? 'true' : 'false');
    }
  }

  function syncDockState(stageState) {
    if (!stageState) return;
    const hasClips = Array.isArray(stageState.clips) && stageState.clips.length > 0;
    if (animRow) animRow.hidden = !hasClips;

    if (hasClips && animSelect) {
      const existing = [...animSelect.options].map(opt => opt.value).join('|');
      const incoming = stageState.clips.map(c => c.name).join('|');
      if (existing !== incoming) {
        animSelect.replaceChildren(
          ...stageState.clips.map(clip => {
            const opt = document.createElement('option');
            opt.value = clip.name;
            opt.textContent = clip.name;
            return opt;
          }),
        );
      }
      if (stageState.activeClip && animSelect.value !== stageState.activeClip) {
        animSelect.value = stageState.activeClip;
      }
    }

    state.paused = Boolean(stageState.paused);
    const pausedKey = state.paused ? '1' : '0';
    if (playBtn && playBtn.dataset.pausedState !== pausedKey) {
      playBtn.dataset.pausedState = pausedKey;
      playBtn.innerHTML = state.paused ? PLAY_ICON : PAUSE_ICON;
      playBtn.setAttribute('aria-label', state.paused ? (d.labelPlay || 'Play animation') : (d.labelPause || 'Pause animation'));
    }
    if (mobilePlayBtn) {
      mobilePlayBtn.hidden = !hasClips;
      if (mobilePlayBtn.dataset.pausedState !== pausedKey) {
        mobilePlayBtn.dataset.pausedState = pausedKey;
        mobilePlayBtn.innerHTML = state.paused ? PLAY_ICON : PAUSE_ICON;
        mobilePlayBtn.setAttribute('aria-label', state.paused ? (d.labelPlay || 'Play animation') : (d.labelPause || 'Pause animation'));
      }
    }

    const wasSplashing = state.splashing;
    state.splashing = Boolean(stageState.splashing);
    if (stageEl) {
      if (state.splashing) {
        stageEl.dataset.splashing = 'true';
        if (isMobileControlsOpen()) setMobileControlsOpen(false);
        if (isMobileInfoOpen()) setMobileInfoOpen(false);
        if (isMobileForgeOpen()) setMobileForgeOpen(false);
      } else {
        delete stageEl.dataset.splashing;
        delete stageEl.dataset.splashIntro;
        delete stageEl.dataset.splashSlam;
        cancelSplashBackdropAnimation(splashBgCanvasEl);
        clearTimeout(splashSlamTimer);
      }
    }
    splashToggleBtn?.setAttribute('aria-pressed', state.splashing ? 'true' : 'false');
    if (wasSplashing !== state.splashing) {
      splashIdle?.setSplashActive(state.splashing, {
        immediateHideMs: state.splashSticky ? 1450 : 140,
      });
    }
    if (state.splashing && state.activeSplashPresentation && splashBannerEl) {
      const bounds = stageState.splashBounds || state.stage?.getSplashBoundsReport?.({ settled: true }) || null;
      fitSplashBannerToLane(stageEl, splashBannerEl, {
        nameEl: splashNameEl,
        taglineEl: splashTaglineEl,
        pres: state.activeSplashPresentation,
        bounds,
      });
    }

    state.duration = stageState.duration || 0;
    if (scrubber && !state.scrubbing && state.duration > 0) {
      scrubber.value = String(Math.min(1, Math.max(0, stageState.time / state.duration)));
    }
    if (timeEl) {
      timeEl.textContent = `${(stageState.time || 0).toFixed(1)}s`;
    }

    state.styleMode = stageState.styleMode || state.styleMode;
    for (const btn of styleButtons) {
      btn.setAttribute('aria-pressed', btn.dataset.styleMode === state.styleMode ? 'true' : 'false');
    }

    state.lighting = stageState.lighting || state.lighting;
    if (stageEl) stageEl.dataset.lighting = state.lighting;
    for (const btn of lightingButtons) {
      btn.setAttribute('aria-pressed', btn.dataset.lightingPreset === state.lighting ? 'true' : 'false');
    }

    if (stageState.cameraPreset) {
      state.cameraPreset = stageState.cameraPreset;
      for (const btn of cameraPresetButtons) {
        btn.setAttribute('aria-pressed', btn.dataset.cameraPreset === state.cameraPreset ? 'true' : 'false');
      }
    }

    state.turntable = Boolean(stageState.turntable);
    turntableBtn?.setAttribute('aria-pressed', state.turntable ? 'true' : 'false');
    mobileSpinBtn?.setAttribute('aria-pressed', state.turntable ? 'true' : 'false');

    state.particles = Boolean(stageState.particlesEnabled);
    particlesBtn?.setAttribute('aria-pressed', state.particles ? 'true' : 'false');

    state.transparent = Boolean(stageState.transparent);
    if (stageEl) stageEl.dataset.transparent = state.transparent ? 'true' : 'false';
    transparentBtn?.setAttribute('aria-pressed', state.transparent ? 'true' : 'false');

    if (stageState.plinthAutoMatch) {
      state.plinthAutoMatch = stageState.plinthAutoMatch;
    }
    if (stageState.plinthMode) {
      state.plinthMode = stageState.plinthMode;
    }
    if (stageState.plinthSimpleFinish) {
      state.plinthSimpleFinish = stageState.plinthSimpleFinish;
    }
    if (stageState.plinthTheme) {
      state.plinthTheme = stageState.plinthTheme;
    }
    syncPlinthUI();
  }

  function setGraphicsLost(lost) {
    state.contextLost = lost;
    if (graphicsNotice) graphicsNotice.hidden = !lost;
    if (lost) state.cancelRecording?.();
  }

  async function retryGraphics() {
    if (!state.contextLost) return;
    const stage = state.stage;
    const camera = stage?.getCameraState();
    const compare = state.compareItem;
    const compareAppearance = modelAppearance(state.compareResolved);
    state.stage = null;
    state.stagePromise = null;
    stage?.dispose();
    setGraphicsLost(false);
    if (!state.activeItem) {
      location.reload();
      return;
    }
    const reload = retryActiveModel();
    const seq = state.loadSeq;
    if (!(await reload) || seq !== state.loadSeq) return;
    if (compare) await startCompareWith(compare, { ...compareAppearance, updateHistory: false });
    if (camera && seq === state.loadSeq) state.stage?.setCameraView({ ...camera.view, fov: camera.fov });
  }

  async function ensureStage() {
    if (state.stage) return state.stage;
    if (!state.stagePromise) {
      state.stagePromise = createBoss3DStage(canvasHost, {
        turntable: state.turntable,
        lighting: state.lighting,
        styleMode: state.styleMode,
        transparent: state.transparent,
        particles: state.particles,
        onStateChange: syncDockState,
        onContextChange: setGraphicsLost,
        onCameraChange: (view) => {
          state.customCameraView = view;
          if (state.cameraPreset === 'custom') {
            state.userMovedCamera = true;
          }
        },
      }).then(stage => {
        state.stage = stage;
        stage.setSuspended(document.hidden);
        return stage;
      }).catch(err => {
        state.stagePromise = null;
        throw err;
      });
    }
    return state.stagePromise;
  }

  function updateUrl(item, variantIndex, tintIndex = state.activeTintIndex, wieldMode = state.activeWieldMode) {
    try {
      const url = new URL(location.href);
      const canonSlug = canonicalSlugForModelParam(item.param);
      let targetPath = normModelsBase;
      if (canonSlug) {
        targetPath = `${normModelsBase}${canonSlug}/`;
        url.searchParams.delete('model');
        url.searchParams.delete('boss');
      } else {
        url.searchParams.set('model', item.param);
        url.searchParams.delete('boss');
      }
      if (variantIndex > 0) url.searchParams.set('variant', String(variantIndex));
      else url.searchParams.delete('variant');
      if (tintIndex > 0) url.searchParams.set('tint', String(tintIndex));
      else url.searchParams.delete('tint');
      const defWield = state.activeResolved ? defaultWieldModeForEntry(state.activeResolved) : null;
      if (wieldMode && defWield && wieldMode !== defWield) url.searchParams.set('wield', String(wieldMode));
      else url.searchParams.delete('wield');
      if (state.backdropMode && state.backdropMode !== 'obsidian') url.searchParams.set('bg', state.backdropMode);
      else url.searchParams.delete('bg');
      const plinthParam = serializePlinthParam();
      if (plinthParam) url.searchParams.set('plinth', plinthParam);
      else url.searchParams.delete('plinth');
      if (state.styleMode && state.styleMode !== 'classic') url.searchParams.set('style', state.styleMode);
      else url.searchParams.delete('style');
      if (state.lighting && state.lighting !== 'gold') url.searchParams.set('lighting', state.lighting);
      else url.searchParams.delete('lighting');
      url.searchParams.delete('yaw');
      url.searchParams.delete('pitch');
      url.searchParams.delete('zoom');
      url.searchParams.delete('fov');
      url.searchParams.delete('panX');
      url.searchParams.delete('panY');
      if (state.cameraPreset && state.cameraPreset !== 'full' && VALID_CAMERAS.has(state.cameraPreset)) {
        url.searchParams.set('camera', state.cameraPreset);
      } else {
        url.searchParams.delete('camera');
      }
      writeComparison(url.searchParams, state);
      history.replaceState(null, '', `${targetPath}${url.search}`);
      document.title = `${item.name} · Interactive 3D Model & Lore · WoWCosmos`;
    } catch {}
  }

  function findCatalogItemBySlugOrParam(rawValue) {
    const clean = String(rawValue || '').trim().toLowerCase();
    if (!clean) return null;
    const direct = itemByParam.get(clean);
    if (direct) return direct;

    const resolvedSlug = resolveModelPathSlug(clean);
    if (resolvedSlug) {
      if (resolvedSlug.kind === 'boss' && resolvedSlug.bossId) {
        return state.catalog.find(i => i.kind === 'boss' && String(i.bossId) === String(resolvedSlug.bossId))
          || bossItemsById.get(String(resolvedSlug.bossId))
          || null;
      }
      if (resolvedSlug.kind === 'showcase') {
        return itemByParam.get(resolvedSlug.requestedSlug)
          || itemByParam.get(resolvedSlug.slug)
          || state.catalog.find(i => i.kind === 'showcase' && (i.slug === resolvedSlug.requestedSlug || i.slug === resolvedSlug.slug))
          || null;
      }
    }

    const aliasTarget = showcaseManifest.aliases?.[clean];
    if (aliasTarget) {
      const aliasedItem = itemByParam.get(aliasTarget)
        || state.catalog.find(i => i.kind === 'showcase' && i.slug === aliasTarget);
      if (aliasedItem) return aliasedItem;
    }

    const bossMatch = /^(?:boss-)?(\d+)$/.exec(clean);
    if (bossMatch) {
      return state.catalog.find(i => i.kind === 'boss' && String(i.bossId) === bossMatch[1])
        || bossItemsById.get(bossMatch[1])
        || null;
    }
    return null;
  }

  // ── Below-the-Fold Lore & Model Dossier Renderer ─────────────────────────
  function renderModelDossier(item, dossier, resolved = null, loaded = null) {
    if (!dossierEl || !item) return;
    dossierEl.hidden = false;

    const catText = categoryLabel(item.category);
    const eraText = dossier?.era || item.expansionName || '';
    const eyebrowText = [catText, eraText].filter(Boolean).join(' · ');
    const epithetText = dossier?.title || (item.instanceName ? `${catText} of ${item.instanceName}` : '');
    const taglineText = dossier?.tagline || '';
    const originText = dossier?.origin || item.instanceName || '';
    const factionText = dossier?.faction || (item.kind === 'boss' ? item.instanceName : '') || '';
    const loreText = item.itemId ? '' : dossier?.lore || `${item.name} is a ${catText.toLowerCase()} from World of Warcraft${eraText ? ` (${eraText})` : ''}${item.instanceName ? `, encountered in ${item.instanceName}` : ''}. Inspect this interactive 3D model from every angle, compare its true Warcraft scale, or preview its animations above.`;

    if (dossierEyebrowEl) dossierEyebrowEl.textContent = eyebrowText;
    if (dossierTitleEl) dossierTitleEl.textContent = item.name;
    if (dossierEpithetEl) {
      dossierEpithetEl.textContent = epithetText;
      dossierEpithetEl.hidden = !epithetText;
    }
    if (dossierTaglineEl) {
      dossierTaglineEl.textContent = taglineText ? `“${taglineText}”` : '';
      dossierTaglineEl.hidden = !taglineText;
    }
    if (dossierLoreEl) {
      dossierLoreEl.textContent = loreText;
    }

    if (dossierLinksEl) {
      const linksFrag = document.createDocumentFragment();
      const atlasLink = document.createElement('a');
      atlasLink.className = 'model-dossier-action model-dossier-action--primary';
      atlasLink.href = modelAtlasPath(dossier, locale, item.atlasRoute);
      const atlasText = document.createElement('span');
      atlasText.textContent = d.labelViewAtlas || 'View in Atlas';
      const atlasArrow = document.createElement('span');
      atlasArrow.setAttribute('aria-hidden', 'true');
      atlasArrow.textContent = '→';
      atlasLink.append(atlasText, atlasArrow);
      if (!item.itemId) linksFrag.appendChild(atlasLink);

      const itemGuide = item.itemId ? itemRecordPath(item.itemId) : locale === 'en' && itemPageForModel(item.slug);
      if (itemGuide) {
        const guideLink = document.createElement('a');
        guideLink.className = 'model-dossier-action';
        guideLink.href = itemGuide;
        guideLink.textContent = item.itemId ? 'View item' : 'How to get it';
        linksFrag.appendChild(guideLink);
      }

      const tourId = dossier?.tourId || resolveAudioTourForItem(item)?.id || '';
      if (tourId) {
        const tourA = document.createElement('a');
        tourA.className = 'model-dossier-action model-dossier-action--tour';
        tourA.href = tourPath(tourId, locale);
        tourA.innerHTML = brandIcon('headphones', { size: 15 });
        const tourSpan = document.createElement('span');
        tourSpan.textContent = 'Hear Audio Tour';
        tourA.appendChild(tourSpan);
        linksFrag.appendChild(tourA);
      }

      const wikiSlug = dossier?.wiki || defaultWikiSlug(item.name);
      if (wikiSlug) {
        const wikiA = document.createElement('a');
        wikiA.className = 'model-dossier-action';
        wikiA.href = `https://warcraft.wiki.gg/wiki/${encodeURIComponent(wikiSlug)}`;
        wikiA.target = '_blank';
        wikiA.rel = 'noopener noreferrer';
        const wikiSpan = document.createElement('span');
        wikiSpan.textContent = 'Read on Warcraft Wiki';
        const wikiExt = document.createElement('span');
        wikiExt.setAttribute('aria-hidden', 'true');
        wikiExt.textContent = '↗';
        wikiA.append(wikiSpan, wikiExt);
        linksFrag.appendChild(wikiA);
      }

      const embedAction = document.createElement('button');
      embedAction.type = 'button';
      embedAction.className = 'model-dossier-action model-dossier-action--embed';
      embedAction.dataset.dossierEmbed = '';
      const codeGlyph = document.createElement('span');
      codeGlyph.className = 'models-code-glyph';
      codeGlyph.setAttribute('aria-hidden', 'true');
      codeGlyph.textContent = '</>';
      const embedText = document.createElement('span');
      embedText.textContent = 'Copy Embed Code';
      embedAction.append(codeGlyph, embedText);
      linksFrag.appendChild(embedAction);

      dossierLinksEl.replaceChildren(linksFrag);
    }

    if (dossierFactsEl) {
      const factsFrag = document.createDocumentFragment();
      const addFact = (label, valueNodeOrText, ddClass = '') => {
        const wrap = document.createElement('div');
        wrap.className = 'model-dossier-fact';
        const dt = document.createElement('dt');
        dt.textContent = label;
        const dd = document.createElement('dd');
        if (ddClass) dd.className = ddClass;
        if (typeof valueNodeOrText === 'string') {
          dd.textContent = valueNodeOrText;
        } else {
          dd.appendChild(valueNodeOrText);
        }
        wrap.append(dt, dd);
        factsFrag.appendChild(wrap);
      };

      addFact('Category', catText);
      if (eraText) addFact('Expansion Era', eraText);
      if (originText) addFact('Origin / Location', originText);
      if (factionText) addFact('Faction / Raid', factionText);

      const heightVal = Number(resolved?.height || dossier?.height || item.height) || 0;
      const heightFormatted = formatDossierHeight(heightVal);
      if (heightFormatted) {
        const heightFrag = document.createDocumentFragment();
        const heightSpan = document.createElement('span');
        heightSpan.textContent = heightFormatted;
        const isHumanTarget = item.param.toLowerCase() === 'anduin-high-king';
        const cmpBtn = document.createElement('button');
        cmpBtn.type = 'button';
        cmpBtn.className = 'model-dossier-compare-btn';
        cmpBtn.dataset.dossierCompare = isHumanTarget ? 'arthas-lich-king' : 'anduin-high-king';
        cmpBtn.textContent = isHumanTarget ? 'Compare vs Lich King' : 'Compare vs Human';
        heightFrag.append(heightSpan, cmpBtn);
        addFact('In-game model height', heightFrag, 'model-dossier-fact-height');
      }

      const liveClips = Array.isArray(loaded?.clips) && loaded.clips.length
        ? loaded.clips.map(c => c.name).filter(Boolean)
        : null;
      const animList = liveClips
        || (Array.isArray(dossier?.anims) && dossier.anims.length ? dossier.anims : null)
        || (Array.isArray(item.animations) && item.animations.length ? item.animations : []);

      const pillsFrag = document.createDocumentFragment();
      if (animList.length) {
        for (const animName of animList) {
          const pill = document.createElement('span');
          pill.className = 'model-dossier-pill';
          pill.textContent = animName;
          pillsFrag.appendChild(pill);
        }
      } else {
        const staticPill = document.createElement('span');
        staticPill.className = 'model-dossier-pill model-dossier-pill--muted';
        staticPill.textContent = d.labelStatic || 'Static model';
        pillsFrag.appendChild(staticPill);
      }
      addFact('Animations', pillsFrag, 'model-dossier-pills');

      const emitterCount = loaded?.emitterCount != null
        ? Number(loaded.emitterCount)
        : Number(dossier?.emitters ?? item.emitterCount ?? 0);
      const emitterLabel = emitterCount > 0
        ? `${emitterCount} ${emitterCount === 1 ? 'emitter' : 'emitters'}`
        : 'None';
      addFact('Particle Emitters', emitterLabel);

      dossierFactsEl.replaceChildren(factsFrag);
    }

    if (dossierRelatedEl) {
      let relatedList = Array.isArray(dossier?.related) ? dossier.related : [];
      if (!relatedList.length) {
        const canonSelf = canonicalSlugForModelParam(item.param);
        const fallbackPeers = [];
        const seenSlugs = new Set(canonSelf ? [canonSelf] : []);
        for (const cand of state.catalog) {
          if (cand.key === item.key || cand.category !== item.category) continue;
          const relSlug = canonicalSlugForModelParam(cand.param);
          if (!relSlug || seenSlugs.has(relSlug)) continue;
          seenSlugs.add(relSlug);
          fallbackPeers.push({ s: relSlug, n: cand.name, c: cand.category });
          if (fallbackPeers.length >= 6) break;
        }
        relatedList = fallbackPeers;
      }

      if (!relatedList.length) {
        dossierRelatedEl.hidden = true;
      } else {
        dossierRelatedEl.hidden = false;
        let heading = dossierRelatedEl.querySelector('.model-dossier-related-heading');
        if (!heading) {
          heading = document.createElement('h3');
          heading.className = 'model-dossier-related-heading';
          heading.textContent = 'Related 3D Models';
          dossierRelatedEl.prepend(heading);
        }
        let grid = dossierRelatedEl.querySelector('.model-dossier-related-grid');
        if (!grid) {
          grid = document.createElement('div');
          grid.className = 'model-dossier-related-grid';
          dossierRelatedEl.appendChild(grid);
        }
        const relFrag = document.createDocumentFragment();
        for (const rel of relatedList) {
          const card = document.createElement('a');
          card.className = 'model-dossier-rel-card';
          card.href = `${normModelsBase}${rel.s}/`;
          card.dataset.dossierRelSlug = rel.s;

          const nameSpan = document.createElement('span');
          nameSpan.className = 'model-dossier-rel-name';
          nameSpan.textContent = rel.n;

          const catSpan = document.createElement('span');
          catSpan.className = 'model-dossier-rel-cat';
          catSpan.textContent = categoryLabel(rel.c);

          card.append(nameSpan, catSpan);
          relFrag.appendChild(card);
        }
        grid.replaceChildren(relFrag);
      }
    }
  }

  function updateModelDossierForItem(item, seq, resolved = null, loaded = null) {
    if (!dossierEl || !item) return;
    const canonSlug = canonicalSlugForModelParam(item.param);
    loadModelDossiers().then((dossiers) => {
      if (seq !== state.loadSeq) return;
      const entry = (canonSlug && dossiers && Object.hasOwn(dossiers, canonSlug))
        ? dossiers[canonSlug]
        : null;
      if (atlasLinkEl) atlasLinkEl.href = modelAtlasPath(entry, locale, item.atlasRoute);
      renderModelDossier(item, entry, resolved, loaded);
    });
  }

  loreJumpLink?.addEventListener('click', (event) => {
    if (!dossierEl) return;
    event.preventDefault();
    if (isMobileInfoOpen()) setMobileInfoOpen(false);
    dossierEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    const heading = dossierEl.querySelector('#dossier-heading');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  });

  dossierEl?.addEventListener('click', (event) => {
    const relCard = event.target?.closest?.('[data-dossier-rel-slug]');
    if (relCard && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
      const slug = relCard.dataset.dossierRelSlug;
      const targetItem = findCatalogItemBySlugOrParam(slug);
      if (targetItem) {
        event.preventDefault();
        selectItem(targetItem, 0);
        root.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        return;
      }
    }

    const cmpBtn = event.target?.closest?.('[data-dossier-compare]');
    if (cmpBtn) {
      const targetParam = cmpBtn.dataset.dossierCompare || 'anduin-high-king';
      const targetItem = findCatalogItemBySlugOrParam(targetParam);
      if (targetItem) {
        root.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        startCompareWith(targetItem);
        return;
      }
    }

    const embBtn = event.target?.closest?.('[data-dossier-embed]');
    if (embBtn) {
      openEmbedModal();
    }
  });

  function announceForgeStatus(message) {
    if (!forgeStatusEl || !message) return;
    forgeStatusEl.textContent = '';
    requestAnimationFrame(() => {
      if (forgeStatusEl) forgeStatusEl.textContent = message;
    });
  }

  function wireFocusgroupToolbarFallback(toolbarEl) {
    if (!toolbarEl || typeof HTMLElement === 'undefined') return;
    if ('focusGroup' in HTMLElement.prototype) return;
    const getItems = () => [...toolbarEl.querySelectorAll('button:not([hidden])')].filter(b => !b.closest('[hidden]'));
    const syncTabs = (activeEl = null) => {
      const items = getItems();
      if (!items.length) return;
      const target = (activeEl && items.includes(activeEl))
        ? activeEl
        : (items.find(b => b.getAttribute('aria-pressed') === 'true') || items[0]);
      for (const b of items) b.tabIndex = b === target ? 0 : -1;
    };
    syncTabs();
    if (toolbarEl.dataset.fgFallbackWired === '1') return;
    toolbarEl.dataset.fgFallbackWired = '1';
    toolbarEl.addEventListener('focusin', (event) => {
      const btn = event.target?.closest?.('button');
      if (btn) syncTabs(btn);
    });
    toolbarEl.addEventListener('keydown', (event) => {
      const items = getItems();
      if (!items.length) return;
      const cur = document.activeElement?.closest?.('button');
      const idx = items.indexOf(cur);
      if (idx < 0) return;
      const vertical = toolbarEl.getAttribute('aria-orientation') === 'vertical';
      const rtl = getComputedStyle(toolbarEl).direction === 'rtl';
      let nextIdx = -1;
      if (event.key === 'Home') nextIdx = 0;
      else if (event.key === 'End') nextIdx = items.length - 1;
      else if (vertical) {
        if (event.key === 'ArrowDown') nextIdx = (idx + 1) % items.length;
        else if (event.key === 'ArrowUp') nextIdx = (idx - 1 + items.length) % items.length;
      } else {
        if (event.key === 'ArrowRight') nextIdx = (idx + (rtl ? -1 : 1) + items.length) % items.length;
        else if (event.key === 'ArrowLeft') nextIdx = (idx + (rtl ? 1 : -1) + items.length) % items.length;
      }
      if (nextIdx >= 0) {
        event.preventDefault();
        syncTabs(items[nextIdx]);
        items[nextIdx].focus();
      }
    });
  }

  function wieldOptionMeta(resolved, mode) {
    const wt = resolved?.wieldType || '';
    const mainName = resolved?.mainLabel || 'Main Hand';
    const offName = resolved?.offhandLabel || 'Off-Hand';
    const formName = resolved?.formLabel || 'Shapeshift';
    const weaponName = resolved?.weaponLabel || 'Dual Weapons';
    if (wt === 'dual-mirror') {
      if (mode === 'dual') return { label: 'Dual Wield', shortLabel: 'Dual', icon: '⚔' };
      return { label: 'Single', shortLabel: 'Single', icon: '🗡' };
    }
    if (wt === 'dual-pair') {
      if (mode === 'dual') return { label: 'Dual Wield', shortLabel: 'Dual', icon: '⚔' };
      if (mode === 'main') return { label: mainName, shortLabel: 'Main', icon: '🔨' };
      return { label: offName, shortLabel: 'Off-Hand', icon: '🔥' };
    }
    if (wt === 'weapon-shield') {
      if (mode === 'dual') return { label: 'Weapon + Shield', shortLabel: 'Paired', icon: '⚔' };
      if (mode === 'main') return { label: mainName, shortLabel: 'Weapon', icon: '🗡' };
      return { label: offName, shortLabel: 'Shield', icon: '🛡' };
    }
    if (wt === 'weapon-offhand') {
      if (mode === 'dual') return { label: 'Paired Set', shortLabel: 'Paired', icon: '⚔' };
      if (mode === 'main') return { label: mainName, shortLabel: 'Main', icon: '🗡' };
      return { label: offName, shortLabel: 'Off-Hand', icon: '✦' };
    }
    if (wt === 'shapeshift-dual') {
      if (mode === 'form') return { label: formName, shortLabel: formName, icon: '🐾' };
      if (mode === 'dual') return { label: `Dual ${weaponName}`, shortLabel: 'Dual Weapons', icon: '⚔' };
      return { label: 'Single Weapon', shortLabel: 'Single', icon: '🗡' };
    }
    return { label: mode, shortLabel: mode, icon: '' };
  }

  function createTintSwatchButton(tint, idx, total, activeIdx, onSelect, { compact = false } = {}) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = compact ? 'models-forge-qswatch' : 'models-forge-swatch';
    const isActive = idx === activeIdx;
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    const hex = tint?.swatch || '#efc98e';
    btn.setAttribute('aria-label', `Color tint ${idx + 1} of ${total}`);
    btn.title = `Color tint ${idx + 1} of ${total}`;

    const dot = document.createElement('span');
    dot.className = 'models-forge-swatch-dot';
    dot.style.setProperty('--swatch-color', hex);
    dot.setAttribute('aria-hidden', 'true');
    if (isActive) {
      dot.innerHTML = '<svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.2 6.3 4.8 9l5-5.6"/></svg>';
    }
    btn.append(dot);
    btn.addEventListener('click', () => onSelect(idx));
    return btn;
  }

  function renderArtifactForge(resolved, item) {
    const models = Array.isArray(resolved?.models) ? resolved.models : [];
    const tints = Array.isArray(resolved?.tints) ? resolved.tints : [];
    const wieldModes = validWieldModesForEntry(resolved);
    const hasRichTints = models.some(m => Array.isArray(m.tints) && m.tints.length > 0);
    const hasForgeControls = wieldModes.length > 0 || hasRichTints;

    if (!forgePanelEl || !hasForgeControls) {
      if (forgePanelEl) forgePanelEl.hidden = true;
      if (forgeQuickbarEl) forgeQuickbarEl.hidden = true;
      if (stageEl) delete stageEl.dataset.hasForge;
      if (isMobileForgeOpen()) setMobileForgeOpen(false);
      return false;
    }

    forgePanelEl.hidden = false;
    if (stageEl) stageEl.dataset.hasForge = 'true';

    const activeStyle = models[state.activeVariantIndex] || null;
    const activeTier = activeStyle?.tier || '';
    const activeStyleName = activeStyle?.name || resolved?.baseName || item.name;
    const activeWield = resolved?.activeWieldMode || defaultWieldModeForEntry(resolved);
    const activeSwatch = tints[state.activeTintIndex]?.swatch || '#efc98e';

    if (forgeKickerEl) {
      forgeKickerEl.textContent = hasRichTints ? 'Artifact Forge' : 'Weapon Display';
    }
    if (forgeActiveTitleEl) {
      forgeActiveTitleEl.textContent = activeTier
        ? `${activeTier} · ${activeStyleName}`
        : activeStyleName;
    }

    // 1. Wield Mode Segmented Bar (Dual Wield / Single / Paired / Main / Off-Hand / Druid Form)
    if (forgeWieldSection && forgeWieldBarEl) {
      if (wieldModes.length > 1) {
        forgeWieldSection.hidden = false;
        const activeMeta = wieldOptionMeta(resolved, activeWield);
        if (forgeWieldMetaEl) forgeWieldMetaEl.textContent = activeMeta.label;
        forgeWieldBarEl.replaceChildren(
          ...wieldModes.map((mode) => {
            const meta = wieldOptionMeta(resolved, mode);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'models-forge-seg';
            btn.setAttribute('aria-pressed', mode === activeWield ? 'true' : 'false');
            btn.dataset.wieldOption = mode;
            const iconSpan = document.createElement('span');
            iconSpan.className = 'models-forge-seg-icon';
            iconSpan.setAttribute('aria-hidden', 'true');
            iconSpan.textContent = meta.icon;
            const textSpan = document.createElement('span');
            textSpan.textContent = meta.label;
            btn.append(iconSpan, textSpan);
            btn.addEventListener('click', () => {
              if (mode === state.activeWieldMode) return;
              announceForgeStatus(`${item.name}: ${meta.label}`);
              selectItem(item, state.activeVariantIndex, {
                tintIndex: state.activeTintIndex,
                wieldMode: mode,
                keepPreviousWhileLoading: true,
              });
            });
            return btn;
          }),
        );
        wireFocusgroupToolbarFallback(forgeWieldBarEl);
      } else {
        forgeWieldSection.hidden = true;
        forgeWieldBarEl.replaceChildren();
      }
    }

    // 2. Color Tint Swatches (4-7 authentic WoW Artifact Forge swatches)
    if (forgeTintsSection && forgeSwatchesEl) {
      if (tints.length > 1) {
        forgeTintsSection.hidden = false;
        if (forgeTintMetaEl) {
          forgeTintMetaEl.textContent = `Tint ${state.activeTintIndex + 1} of ${tints.length}`;
        }
        forgeSwatchesEl.replaceChildren(
          ...tints.map((tint, idx) =>
            createTintSwatchButton(tint, idx, tints.length, state.activeTintIndex, (nextTint) => {
              if (nextTint === state.activeTintIndex) return;
              announceForgeStatus(`${activeStyleName}, tint ${nextTint + 1} of ${tints.length}`);
              selectItem(item, state.activeVariantIndex, {
                tintIndex: nextTint,
                wieldMode: state.activeWieldMode,
                keepPreviousWhileLoading: true,
                preserveCamera: true,
              });
            }),
          ),
        );
        wireFocusgroupToolbarFallback(forgeSwatchesEl);
      } else {
        forgeTintsSection.hidden = true;
        forgeSwatchesEl.replaceChildren();
      }
    }

    // 3. Upgraded Appearance Styles (6 Legion Forge Tiers: Classic, Upgraded, Valorous, War-Torn, Challenging, Hidden)
    if (forgeStylesSection && forgeStylesEl) {
      if (models.length > 1) {
        forgeStylesSection.hidden = false;
        if (forgeStyleMetaEl) {
          forgeStyleMetaEl.textContent = `${state.activeVariantIndex + 1} / ${models.length}`;
        }
        forgeStylesEl.replaceChildren(
          ...models.map((sub, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'models-forge-style-card';
            const isActive = idx === state.activeVariantIndex;
            btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');

            const head = document.createElement('span');
            head.className = 'models-forge-style-head';
            const tierSpan = document.createElement('span');
            tierSpan.className = 'models-forge-tier';
            tierSpan.dataset.tier = String(sub.tier || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
            tierSpan.textContent = sub.tier || `Style ${idx + 1}`;
            head.append(tierSpan);

            const previewTints = (resolved?.wieldType === 'shapeshift-dual' && (activeWield === 'dual' || activeWield === 'single'))
              ? (Array.isArray(sub.weaponTints) && sub.weaponTints.length ? sub.weaponTints : sub.tints)
              : sub.tints;
            if (Array.isArray(previewTints) && previewTints.length > 0) {
              const dots = document.createElement('span');
              dots.className = 'models-forge-mini-dots';
              dots.setAttribute('aria-hidden', 'true');
              for (const pt of previewTints.slice(0, 4)) {
                const dSpan = document.createElement('span');
                dSpan.className = 'models-forge-mini-dot';
                dSpan.style.setProperty('--swatch-color', pt.swatch || '#efc98e');
                dots.append(dSpan);
              }
              head.append(dots);
            }

            const nameSpan = document.createElement('span');
            nameSpan.className = 'models-forge-style-name';
            nameSpan.textContent = sub.name || `${item.name} #${idx + 1}`;

            btn.append(head, nameSpan);
            btn.addEventListener('click', () => {
              if (idx === state.activeVariantIndex) return;
              announceForgeStatus(`Appearance: ${sub.name || item.name}`);
              selectItem(item, idx, {
                tintIndex: 0,
                wieldMode: state.activeWieldMode,
                keepPreviousWhileLoading: true,
              });
            });
            return btn;
          }),
        );
      } else {
        forgeStylesSection.hidden = true;
        forgeStylesEl.replaceChildren();
      }
    }

    // 4. Mobile Floating Quick-Bar (instant thumb access to Wield toggle, Tint Swatches & Styles Sheet!)
    if (forgeQuickbarEl) {
      forgeQuickbarEl.hidden = false;
      if (forgeQuickWieldEl) {
        if (wieldModes.length > 1) {
          forgeQuickWieldEl.hidden = false;
          const activeMeta = wieldOptionMeta(resolved, activeWield);
          const nextMode = wieldModes[(wieldModes.indexOf(activeWield) + 1) % wieldModes.length];
          const nextMeta = wieldOptionMeta(resolved, nextMode);
          const qBtn = document.createElement('button');
          qBtn.type = 'button';
          qBtn.className = 'models-forge-quick-pill';
          qBtn.setAttribute('aria-pressed', activeWield === 'dual' ? 'true' : 'false');
          qBtn.setAttribute('aria-label', `${activeMeta.label}. Tap to switch to ${nextMeta.label}`);
          qBtn.title = `Switch to ${nextMeta.label}`;
          const iconSpan = document.createElement('span');
          iconSpan.setAttribute('aria-hidden', 'true');
          iconSpan.textContent = activeMeta.icon;
          const lblSpan = document.createElement('span');
          lblSpan.textContent = activeMeta.shortLabel;
          qBtn.append(iconSpan, lblSpan);
          qBtn.addEventListener('click', () => {
            announceForgeStatus(`${item.name}: ${nextMeta.label}`);
            selectItem(item, state.activeVariantIndex, {
              tintIndex: state.activeTintIndex,
              wieldMode: nextMode,
              keepPreviousWhileLoading: true,
            });
          });
          forgeQuickWieldEl.replaceChildren(qBtn);
        } else {
          forgeQuickWieldEl.hidden = true;
          forgeQuickWieldEl.replaceChildren();
        }
      }

      if (forgeQuickSwatchesEl) {
        if (tints.length > 1) {
          forgeQuickSwatchesEl.hidden = false;
          forgeQuickSwatchesEl.replaceChildren(
            ...tints.slice(0, 4).map((tint, idx) =>
              createTintSwatchButton(tint, idx, tints.length, state.activeTintIndex, (nextTint) => {
                if (nextTint === state.activeTintIndex) return;
                announceForgeStatus(`${activeStyleName}, tint ${nextTint + 1} of ${tints.length}`);
                selectItem(item, state.activeVariantIndex, {
                  tintIndex: nextTint,
                  wieldMode: state.activeWieldMode,
                  keepPreviousWhileLoading: true,
                  preserveCamera: true,
                });
              }, { compact: true }),
            ),
          );
        } else {
          forgeQuickSwatchesEl.hidden = true;
          forgeQuickSwatchesEl.replaceChildren();
        }
      }

      if (forgeQuickSepEl) {
        forgeQuickSepEl.hidden = !(wieldModes.length > 1 && tints.length > 1);
      }

      if (mobileForgeToggleBtn) {
        const showMoreBtn = models.length > 1 || tints.length > 4 || wieldModes.length > 2;
        mobileForgeToggleBtn.hidden = !showMoreBtn;
        if (forgeQuickDotEl) {
          forgeQuickDotEl.style.setProperty('--swatch-color', activeSwatch);
        }
        if (forgeQuickLabelEl) {
          forgeQuickLabelEl.textContent = models.length > 1
            ? `${activeTier || 'Styles'} (${models.length})`
            : 'Options';
        }
      }
      wireFocusgroupToolbarFallback(forgeQuickbarEl);
    }

    return true;
  }

  function renderVariantButtons(resolved, item) {
    const handledByForge = renderArtifactForge(resolved, item);
    if (!variantsEl) return;
    const models = Array.isArray(resolved?.models) ? resolved.models : [];
    if (handledByForge || models.length <= 1) {
      variantsEl.hidden = true;
      variantsEl.replaceChildren();
      return;
    }
    variantsEl.hidden = false;
    variantsEl.replaceChildren(
      ...models.map((sub, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'models-dock-pill';
        btn.textContent = sub.name || `${item.name} #${idx + 1}`;
        btn.setAttribute('aria-pressed', idx === state.activeVariantIndex ? 'true' : 'false');
        btn.addEventListener('click', () => selectItem(item, idx));
        return btn;
      }),
    );
  }

  // ── True-Scale Side-by-Side Comparison Mode ──────────────────────────────
  function exitCompareMode({ updateHistory = true } = {}) {
    state.cancelRecording?.();
    ++state.compareSeq;
    state.loadingCompare = false;
    if (!state.loadingModel && loadingEl) loadingEl.hidden = true;
    state.compareItem = null;
    state.compareResolved = null;
    state.stage?.clearCompareModel?.();
    if (compareRulerEl) compareRulerEl.hidden = true;
    compareToggleBtn?.setAttribute('aria-pressed', 'false');
    mobileProxyCompareBtn?.setAttribute('aria-pressed', 'false');
    if (updateHistory && state.activeItem) {
      updateUrl(state.activeItem, state.activeVariantIndex);
    }
  }

  function syncCompareToolbarButtons(info) {
    const effectiveMode = info?.effectiveScaleMode || (state.compareScaleMode === 'fitted' ? 'fitted' : 'true');
    const hSrc = info?.heightSource || state.compareHeightSource || 'encounter';
    const rulerOn = info?.rulerVisible ?? (state.compareRulerVisible !== false);
    for (const btn of compareScaleBtns) {
      btn.setAttribute('aria-pressed', btn.dataset.compareScale === effectiveMode ? 'true' : 'false');
    }
    for (const btn of compareHsrcBtns) {
      btn.setAttribute('aria-pressed', btn.dataset.compareHsrc === hSrc ? 'true' : 'false');
    }
    compareRulerToggleBtn?.setAttribute('aria-pressed', rulerOn ? 'true' : 'false');
  }

  function updateCompareRuler(info) {
    if (!compareRulerEl || !state.activeItem || !state.compareItem) return;
    const h1 = info?.primaryHeight || state.activeResolved?.height || state.activeItem.height || 2.0;
    const h2 = info?.compareHeight || state.compareResolved?.height || state.compareItem.height || 2.0;
    const ratio = info?.ratio || (Math.max(h1, h2) / Math.max(0.05, Math.min(h1, h2)));
    const tallerLabel = ratio < 1.06
      ? 'same height'
      : `${ratio.toFixed(1)}× taller`;

    if (compareLabelEl) {
      compareLabelEl.textContent = `${state.activeItem.name} (${formatHeightMeters(h1)}) vs ${state.compareItem.name} (${formatHeightMeters(h2)}) · ${tallerLabel}`;
    }
    if (compareBadgeEl) {
      if (info?.isCapped) {
        compareBadgeEl.textContent = `Visual 1:${Math.round(info.visualRatio || 6)} (click True 1:1)`;
        compareBadgeEl.hidden = false;
      } else if (info?.heightSource === 'natural') {
        compareBadgeEl.textContent = '1:1 Natural Mesh';
        compareBadgeEl.hidden = false;
      } else {
        compareBadgeEl.textContent = '1:1 True Scale';
        compareBadgeEl.hidden = false;
      }
    }
    if (compareBarsEl) {
      const maxH = Math.max(h1, h2, 0.1);
      const pct1 = Math.max(4, Math.round((h1 / maxH) * 100));
      const pct2 = Math.max(4, Math.round((h2 / maxH) * 100));
      compareBarsEl.innerHTML = `<span class="compare-bar-track"><span class="compare-bar compare-bar--a" style="inline-size:${pct1}%"></span></span><span class="compare-bar-track"><span class="compare-bar compare-bar--b" style="inline-size:${pct2}%"></span></span>`;
    }
    syncCompareToolbarButtons(info);
    compareRulerEl.hidden = false;
    compareToggleBtn?.setAttribute('aria-pressed', 'true');
    mobileProxyCompareBtn?.setAttribute('aria-pressed', 'true');
  }

  async function startCompareWith(item, { updateHistory = true, variantIndex = 0, tintIndex = 0, wieldMode = null } = {}) {
    if (!item || !state.stage || !state.activeResolved || state.loadingModel || state.contextLost) return;
    state.cancelRecording?.();
    const seq = ++state.compareSeq;
    state.loadingCompare = true;
    if (state.splashing) {
      state.splashSticky = false;
      state.stage.exitSplash?.({ animate: false, animateCamera: false });
    }
    if (isMobileControlsOpen()) setMobileControlsOpen(false);
    hidePopoverSafe(comparePopover);
    if (loadingEl) {
      loadingEl.hidden = false;
      if (loadingTextEl) loadingTextEl.textContent = `Loading ${item.name} for scale compare...`;
    }
    try {
      const resolved = item.kind === 'showcase'
        ? await resolveShowcase3DModel(item.slug, variantIndex, { tintIndex, wieldMode })
        : await resolveBoss3DModel(item.bossId, variantIndex);
      if (seq !== state.compareSeq) return;
      if (!resolved) throw new Error('Compare model unavailable');
      if (state.compareScaleMode) state.stage.setCompareScaleMode?.(state.compareScaleMode);
      if (state.compareHeightSource) state.stage.setCompareHeightSource?.(state.compareHeightSource);
      const info = await state.stage.loadCompareModel(resolved);
      if (seq !== state.compareSeq) return;
      if (!info) throw new Error('Compare model unavailable');
      state.compareItem = item;
      state.compareResolved = resolved;
      updateCompareRuler(info);
      if (updateHistory && state.activeItem) {
        updateUrl(state.activeItem, state.activeVariantIndex);
      }
    } catch {
      if (seq !== state.compareSeq) return;
      if (loadingEl) loadingEl.hidden = true;
      exitCompareMode({ updateHistory });
    } finally {
      if (seq === state.compareSeq) {
        state.loadingCompare = false;
        if (loadingEl) loadingEl.hidden = true;
      }
    }
  }

  function renderCompareSearchResults(queryText = '') {
    if (!compareResultsEl) return;
    const q = queryText.trim().toLowerCase();
    const matches = (q
      ? state.catalog.filter(item => item.searchText.includes(q))
      : state.catalog
    ).filter(item => item.key !== state.activeItem?.key).slice(0, 28);

    const frag = document.createDocumentFragment();
    for (const item of matches) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'models-compare-result-item';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'models-compare-result-name';
      nameSpan.textContent = item.name;
      const metaSpan = document.createElement('span');
      metaSpan.className = 'models-compare-result-meta';
      metaSpan.textContent = [categoryLabel(item.category), item.height > 0 ? formatHeightMeters(item.height) : ''].filter(Boolean).join(' · ');
      btn.append(nameSpan, metaSpan);
      btn.addEventListener('click', () => startCompareWith(item));
      frag.appendChild(btn);
    }
    if (!matches.length) {
      const p = document.createElement('p');
      p.className = 'models-list-empty';
      p.textContent = d.labelNoResults || 'No matching 3D models found.';
      frag.appendChild(p);
    }
    compareResultsEl.replaceChildren(frag);
  }

  compareSearchInput?.addEventListener('input', () => {
    if (compareSearchInput.value.trim()) refreshCatalog('all');
    renderCompareSearchResults(compareSearchInput.value);
  });
  compareToggleBtn?.addEventListener('click', () => renderCompareSearchResults(compareSearchInput?.value || ''));
  mobileProxyCompareBtn?.addEventListener('click', () => renderCompareSearchResults(compareSearchInput?.value || ''));

  for (const btn of compareQuickBtns) {
    btn.addEventListener('click', () => {
      const targetParam = (btn.dataset.compareQuick || '').toLowerCase();
      const target = itemByParam.get(targetParam)
        || state.catalog.find(i => i.param.toLowerCase() === targetParam);
      if (target) startCompareWith(target);
    });
  }

  compareExitBtn?.addEventListener('click', () => exitCompareMode());
  compareSwapBtn?.addEventListener('click', async () => {
    if (!state.activeItem || !state.compareItem) return;
    const prevPrimary = state.activeItem;
    const prevCompare = state.compareItem;
    const primaryAppearance = modelAppearance(state.activeResolved);
    const compareAppearance = modelAppearance(state.compareResolved);
    if (await selectItem(prevCompare, compareAppearance.variantIndex, compareAppearance)) {
      await startCompareWith(prevPrimary, primaryAppearance);
    }
  });

  for (const btn of compareScaleBtns) {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.compareScale === 'fitted' ? 'fitted' : 'true';
      state.compareScaleMode = mode;
      const info = state.stage?.setCompareScaleMode?.(mode);
      if (info) updateCompareRuler(info);
      if (state.activeItem) updateUrl(state.activeItem, state.activeVariantIndex);
    });
  }

  for (const btn of compareHsrcBtns) {
    btn.addEventListener('click', () => {
      const src = btn.dataset.compareHsrc === 'natural' ? 'natural' : 'encounter';
      state.compareHeightSource = src;
      const info = state.stage?.setCompareHeightSource?.(src);
      if (info) updateCompareRuler(info);
      if (state.activeItem) updateUrl(state.activeItem, state.activeVariantIndex);
    });
  }

  compareRulerToggleBtn?.addEventListener('click', () => {
    const next = !(state.compareRulerVisible !== false);
    state.compareRulerVisible = next;
    state.stage?.setCompareRulerVisible?.(next);
    compareRulerToggleBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
  });

  // Roving-tabindex keyboard fallback for compare toolbar only where native focusgroup is unsupported
  if (compareToolbarEl && !('focusGroup' in HTMLElement.prototype)) {
    const toolbarItems = [...compareToolbarEl.querySelectorAll('button')];
    toolbarItems.forEach((b, i) => { b.tabIndex = i === 0 ? 0 : -1; });
    compareToolbarEl.addEventListener('focusin', ({ target }) => {
      if (toolbarItems.includes(target)) {
        toolbarItems.forEach(b => { b.tabIndex = b === target ? 0 : -1; });
      }
    });
    compareToolbarEl.addEventListener('keydown', (event) => {
      const idx = toolbarItems.indexOf(document.activeElement);
      if (idx < 0) return;
      const rtl = getComputedStyle(compareToolbarEl).direction === 'rtl';
      const step = event.key === 'ArrowRight'
        ? (rtl ? -1 : 1)
        : (event.key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0);
      let nextIdx = -1;
      if (step !== 0) nextIdx = (idx + step + toolbarItems.length) % toolbarItems.length;
      else if (event.key === 'Home') nextIdx = 0;
      else if (event.key === 'End') nextIdx = toolbarItems.length - 1;
      if (nextIdx >= 0) {
        event.preventDefault();
        toolbarItems[nextIdx].focus();
      }
    });
  }

  let splashRefitRaf = 0;

  function refitModelsSplashBanner(boundsOverride = null) {
    if (!state.splashing || !state.activeSplashPresentation || !splashBannerEl) return;
    const bounds = boundsOverride || state.stage?.getSplashBoundsReport?.({ settled: true }) || null;
    fitSplashBannerToLane(stageEl, splashBannerEl, {
      nameEl: splashNameEl,
      taglineEl: splashTaglineEl,
      pres: state.activeSplashPresentation,
      bounds,
    });
  }

  if (stageEl && typeof ResizeObserver !== 'undefined') {
    const splashStageResizeObserver = new ResizeObserver(() => {
      if (!state.splashing) return;
      if (splashRefitRaf) cancelAnimationFrame(splashRefitRaf);
      splashRefitRaf = requestAnimationFrame(() => {
        splashRefitRaf = 0;
        refitModelsSplashBanner();
      });
    });
    splashStageResizeObserver.observe(stageEl);
  }

  function updateSplashBanner(item, resolved) {
    if (!item) return;
    ensureSplashFonts();
    const subModels = Array.isArray(resolved?.models) ? resolved.models : [];
    const activeSub = subModels[state.activeVariantIndex];
    const displayName = (subModels.length > 1 && activeSub?.name)
      ? activeSub.name
      : item.name;
    const heightLabel = formatHeightLabel(resolved?.height, item.category);
    const pres = resolveSplashPresentation(item, resolved, {
      displayNameOverride: displayName,
      categoryLabelText: categoryLabel(item.category),
      heightLabel,
    });
    state.activeSplashPresentation = pres;
    applySplashPresentationToElement(stageEl, pres);
    state.stage?.setSplashRimTheme?.(pres.themeId);
    if (splashBgCanvasEl && stageEl?.dataset.splashIntro !== 'true') {
      renderSplashBackdropToCanvas(splashBgCanvasEl, pres);
    }

    if (splashTagEl) {
      splashTagEl.textContent = pres.kicker;
      splashTagEl.hidden = !pres.kicker;
    }
    if (splashNameEl) {
      splashNameEl.textContent = pres.title;
      splashNameEl.dataset.text = pres.title;
    }
    if (splashTaglineEl) {
      splashTaglineEl.textContent = pres.tagline;
    }
    if (splashSubEl) {
      splashSubEl.textContent = pres.stamp || '';
      splashSubEl.hidden = !pres.stamp;
    }
    if (splashBannerEl) {
      const bounds = state.stage?.getSplashBoundsReport?.({ settled: true }) || null;
      fitSplashBannerToLane(stageEl, splashBannerEl, {
        nameEl: splashNameEl,
        taglineEl: splashTaglineEl,
        pres,
        bounds,
      });
      waitForSplashFont(pres).then(() => {
        if (state.splashing && state.activeSplashPresentation === pres) {
          refitModelsSplashBanner(state.stage?.getSplashBoundsReport?.({ settled: true }) || bounds);
        }
      });
    }
  }

  let splashSlamTimer = 0;

  function scheduleFallbackSplashColorRefinement() {
    const pres = state.activeSplashPresentation;
    if (!pres || pres.themeConfidence !== 'fallback') return;
    const targetSeq = state.loadSeq;
    requestAnimationFrame(() => {
      if (targetSeq !== state.loadSeq || !state.splashing || state.activeSplashPresentation !== pres) return;
      const canvas = state.stage?.getCanvas?.();
      if (!canvas) return;
      // Render a fresh frame before sampling so the live WebGL backbuffer has the posed 3D pixels
      state.stage?.captureDataURL?.('image/png');
      const bounds = state.stage?.getSplashBoundsReport?.({ settled: true }) || null;
      const inferred = inferSplashThemeFromPixels(canvas, bounds);
      if (!inferred || inferred === pres.themeId) return;
      const refined = withSplashThemeOverride(pres, inferred, 'pixel-sample');
      state.activeSplashPresentation = refined;
      applySplashPresentationToElement(stageEl, refined);
      state.stage?.setSplashRimTheme?.(refined.themeId);
      if (splashBgCanvasEl) {
        if (stageEl?.dataset.splashIntro === 'true') {
          animateSplashBackdropToCanvas(splashBgCanvasEl, refined, { durationMs: 760 });
        } else {
          renderSplashBackdropToCanvas(splashBgCanvasEl, refined);
        }
      }
    });
  }

  function triggerSplashLockupAnimation() {
    preloadSplashBrandLogo();
    if (stageEl) {
      clearTimeout(splashSlamTimer);
      delete stageEl.dataset.splashIntro;
      delete stageEl.dataset.splashSlam;
      void stageEl.offsetWidth;
      stageEl.dataset.splashIntro = 'true';
      stageEl.dataset.splashSlam = 'true';
      splashSlamTimer = setTimeout(() => {
        delete stageEl.dataset.splashIntro;
        delete stageEl.dataset.splashSlam;
      }, 1080);
    }
    if (splashBgCanvasEl && state.activeSplashPresentation) {
      animateSplashBackdropToCanvas(splashBgCanvasEl, state.activeSplashPresentation, { durationMs: 960 });
    }
  }

  const mediaStatus = document.createElement('p');
  mediaStatus.className = 'models-media-status';
  mediaStatus.setAttribute('role', 'status');
  mediaStatus.hidden = true;
  stageEl?.append(mediaStatus);
  let mediaStatusTimer;

  function announceMediaStatus(message) {
    clearTimeout(mediaStatusTimer);
    mediaStatus.textContent = message;
    mediaStatus.hidden = false;
    mediaStatusTimer = setTimeout(() => { mediaStatus.hidden = true; }, 3000);
  }

  function downloadModelImage(url, filename) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    try { link.click(); } finally { link.remove(); }
  }

  async function downloadSplashPoster() {
    const stage = state.stage;
    if (!stage?.canCapture() || !state.activeResolved || state.loadingModel || state.loadingCompare) {
      announceMediaStatus('Wait for the model to load');
      return;
    }
    const canvas = stage.getCanvas();
    const pres = state.activeSplashPresentation;
    const slug = state.activeItem?.param || 'wowcosmos-3d';
    try {
      if (!pres) {
        if (!stage.snapshotPNG(`wowcosmos-${slug}.png`)) throw new Error('PNG unavailable');
        return;
      }
      // The font and logo can finish loading after the selected model has changed.
      stage.renderCaptureFrame();
      const frame = document.createElement('canvas');
      frame.width = canvas.width;
      frame.height = canvas.height;
      frame.getContext('2d').drawImage(canvas, 0, 0);
      const subjectBounds = stage.getSplashBoundsReport({ settled: true }) || null;
      const dataUrl = await renderSplashPosterDataURLAsync(frame, pres, { width: 1920, height: 1080, subjectBounds });
      if (!dataUrl) throw new Error('Poster unavailable');
      downloadModelImage(dataUrl, `wowcosmos-${slug}-splash.png`);
    } catch {
      announceMediaStatus('Poster could not be saved. Try again.');
    }
  }

  const splashIdle = createSplashIdleController(stageEl, {
    idleMs: 1750,
    isSplashing: () => state.splashing,
    isHoveringControls: () => Boolean(
      stageEl?.querySelector('.models-stage-tools:hover, .models-splash-quickbar:hover, .models-dock:hover'),
    ),
    isPopoverOpen: () => {
      if (supportsNativePopover()) {
        try {
          return Boolean(root.querySelector('.models-popover:popover-open'));
        } catch {}
      }
      return Boolean(root.querySelector('.models-popover.is-popover-open'));
    },
    enableParallax: true,
  });

  // ── Model Selection ──────────────────────────────────────────────────────
  async function selectItem(item, variantIndex = 0, {
    tintIndex = 0,
    wieldMode = null,
    updateHistory = true,
    triggerSplash = false,
    splashAutoExit = true,
    splashReturnStyle,
    keepPreviousWhileLoading = false,
    preserveCamera = false,
  } = {}) {
    if (!item) return;
    const isSameItem = state.activeItem?.key === item.key;
    const seq = ++state.loadSeq;
    exitCompareMode({ updateHistory: false });
    state.loadingModel = true;
    state.activeResolved = null;
    state.activeItem = item;
    state.activeVariantIndex = Math.max(0, Number(variantIndex) || 0);
    state.activeTintIndex = Math.max(0, Number(tintIndex) || 0);
    state.activeWieldMode = wieldMode || (isSameItem ? state.activeWieldMode : null);
    syncListHighlight();

    if (titleEl) titleEl.textContent = item.name;
    if (titleMirrorEl) titleMirrorEl.textContent = item.name;
    if (badgeEl) {
      badgeEl.textContent = categoryLabel(item.category);
      badgeEl.dataset.category = item.category;
    }
    if (expEl) {
      expEl.textContent = item.expansionName || '';
      expEl.hidden = !item.expansionName;
    }
    if (atlasLinkEl && !isSameItem) {
      atlasLinkEl.href = item.atlasRoute ? `${atlasHref}${item.atlasRoute}` : atlasHref;
    }
    renderEraSwitcher(item);
    updateAudioTourLink(item);
    updateSplashBanner(item, null);
    if (!isSameItem) {
      renderVariantButtons(null, item);
      if (subtitleEl) subtitleEl.textContent = '';
      updateModelDossierForItem(item, seq);
    }

    if (errorEl) errorEl.hidden = true;
    if (loadingEl && !keepPreviousWhileLoading) {
      loadingEl.hidden = false;
      if (loadingTextEl) loadingTextEl.textContent = d.labelLoading || 'Loading 3D model...';
    }

    try {
      const [stage, resolved] = await Promise.all([
        ensureStage(),
        item.kind === 'showcase'
          ? resolveShowcase3DModel(item.slug, state.activeVariantIndex, {
              tintIndex: state.activeTintIndex,
              wieldMode: state.activeWieldMode,
            })
          : resolveBoss3DModel(item.bossId, state.activeVariantIndex),
      ]);
      if (seq !== state.loadSeq) return;
      if (!resolved) throw new Error('Model unavailable');

      state.activeResolved = resolved;
      state.activeVariantIndex = Number.isInteger(resolved.activeModelIndex) ? resolved.activeModelIndex : state.activeVariantIndex;
      state.activeTintIndex = Number.isInteger(resolved.activeTintIndex) ? resolved.activeTintIndex : 0;
      state.activeWieldMode = resolved.activeWieldMode || null;
      if (updateHistory) {
        updateUrl(item, state.activeVariantIndex, state.activeTintIndex, state.activeWieldMode);
      }

      renderVariantButtons(resolved, item);
      updateSplashBanner(item, resolved);
      applyChamberBackdropForActive({ updateUrlParam: false });

      const shouldSplash = Boolean(triggerSplash || state.splashSticky);
      const loaded = await stage.loadModel(resolved, {
        lighting: item.lighting || state.lighting,
        triggerSplash: shouldSplash,
        splashAutoExit: state.splashSticky ? false : splashAutoExit,
        splashAnimateEnter: shouldSplash,
        splashReturnStyle: splashReturnStyle || state.styleMode || 'classic',
        keepPreviousWhileLoading,
        preserveCamera,
        onSplashStart: () => {
          if (seq !== state.loadSeq) return;
          if (stageEl) stageEl.dataset.splashing = 'true';
          state.splashing = true;
          refitModelsSplashBanner();
          triggerSplashLockupAnimation();
        },
      });
      if (seq !== state.loadSeq) return;

      // Re-apply chamber theme lighting & plinth glow on top of newly loaded model
      applyChamberBackdropForActive({ updateUrlParam: false });
      if (shouldSplash) {
        stage.setSplashRimTheme?.(state.activeSplashPresentation?.themeId);
        scheduleFallbackSplashColorRefinement();
      }

      const metaParts = [];
      if (resolved.variantName && resolved.variantName !== item.name) {
        metaParts.push(resolved.tier ? `${resolved.tier}: ${resolved.variantName}` : resolved.variantName);
      } else if (item.instanceName) {
        metaParts.push(item.instanceName);
      }
      if (resolved.dualPresentation) {
        metaParts.push(resolved.wieldType === 'weapon-shield' ? 'Weapon + Shield' : 'Dual Wield');
      }
      const heightDesc = formatHeightLabel(resolved.height, item.category);
      if (heightDesc) metaParts.push(heightDesc);
      if (loaded?.clips?.length) {
        metaParts.push(`${loaded.clips.length} ${d.labelAnimations || 'animations'}`);
      } else {
        metaParts.push(d.labelStatic || 'Static model');
      }
      if (loaded?.emitterCount > 0) {
        metaParts.push(`${loaded.emitterCount} ${d.labelEmitters || 'particle emitters'}`);
      }
      if (subtitleEl) subtitleEl.textContent = metaParts.join(' · ');
      updateModelDossierForItem(item, seq, resolved, loaded);
      if (loadingEl) loadingEl.hidden = true;
      return true;
    } catch (err) {
      if (seq !== state.loadSeq) return;
      state.activeResolved = null;
      if (updateHistory) updateUrl(item, state.activeVariantIndex);
      if (loadingEl) loadingEl.hidden = true;
      if (errorEl) errorEl.hidden = false;
      if (errorTextEl) errorTextEl.textContent = /WebGL unavailable/i.test(err?.message)
        ? d.labelWebglError || '3D viewing needs WebGL. Enable hardware acceleration or try another browser.'
        : d.labelError || 'Could not load 3D model.';
      return false;
    } finally {
      if (seq === state.loadSeq) state.loadingModel = false;
    }
  }

  function pickRandomItem() {
    const pool = state.filtered.length ? state.filtered : state.catalog;
    if (!pool.length) return;
    let pick = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && pick.key === state.activeItem?.key) {
      pick = pool[(pool.indexOf(pick) + 1) % pool.length];
    }
    selectItem(pick, 0);
  }

  function stepItem(delta) {
    const pool = state.filtered.length ? state.filtered : state.catalog;
    if (!pool.length) return;
    let idx = pool.findIndex(item => item.key === state.activeItem?.key);
    if (idx < 0 && delta < 0) idx = 0;
    const next = pool[(idx + delta + pool.length) % pool.length];
    selectItem(next, 0);
  }

  const recordButtons = [record360Btn, mobileProxyRecordBtn].filter(Boolean);
  const recordLabels = [recordLabelEl, mobileProxyRecordLabel].filter(Boolean);
  const initialRecordLabels = recordLabels.map(label => label.textContent);
  let recordStatusTimer;

  function restoreRecordLabels() {
    recordLabels.forEach((label, index) => { label.textContent = initialRecordLabels[index]; });
  }

  function showRecordStatus(message) {
    clearTimeout(recordStatusTimer);
    for (const label of recordLabels) label.textContent = message;
    recordStatusTimer = setTimeout(restoreRecordLabels, 2200);
    announceMediaStatus(message);
  }

  async function record360TurntableVideo() {
    if (state.recording) {
      state.cancelRecording?.();
      return;
    }
    const stage = state.stage;
    const webglCanvas = stage?.getCanvas();
    if (!stage?.canCapture() || !state.activeResolved || state.loadingModel || state.loadingCompare) {
      showRecordStatus('Wait for the model to load');
      return;
    }

    const rect = webglCanvas.getBoundingClientRect();
    const aspect = Math.max(0.5, Math.min(2.4, (rect.width || 1280) / Math.max(1, rect.height || 720)));
    const outW = Math.round(Math.min(1280, Math.max(640, rect.width || 1280)) / 2) * 2;
    const outH = Math.round((outW / aspect) / 2) * 2;

    const compCanvas = document.createElement('canvas');
    compCanvas.width = outW;
    compCanvas.height = outH;
    const ctx = compCanvas.getContext('2d');
    if (!ctx || !canRecordModelVideo(compCanvas)) {
      showRecordStatus('Recording unavailable');
      return;
    }

    const controller = new AbortController();
    const camStart = stage.getCameraState();
    const prevTurntable = state.turntable;
    const loadSeq = state.loadSeq;
    const compareSeq = state.compareSeq;
    const { backdrop, image: bgImage } = chamberBackdropLayer.getState();
    const isTransparent = state.transparent;
    const modelLabel = state.activeItem?.name || 'WoWCosmos 3D';
    const fileSlug = (state.activeItem?.param || 'wowcosmos-3d').replace(/[^a-z0-9-_]+/gi, '-');

    clearTimeout(recordStatusTimer);
    state.recording = true;
    state.cancelRecording = () => controller.abort();
    for (const btn of recordButtons) btn.setAttribute('aria-pressed', 'true');
    let feedback = '';

    const drawCompositedFrame = () => {
      ctx.clearRect(0, 0, outW, outH);

      // 1. Background gradient + chamber image (object-fit: cover)
      const bgGrad = ctx.createRadialGradient(outW * 0.5, outH * 0.42, outW * 0.05, outW * 0.5, outH * 0.45, outW * 0.72);
      if (backdrop?.isLight) {
        bgGrad.addColorStop(0, '#efe5cf');
        bgGrad.addColorStop(1, '#b8a37f');
      } else {
        bgGrad.addColorStop(0, '#1f1836');
        bgGrad.addColorStop(1, '#090710');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, outW, outH);

      if (bgImage && bgImage.complete && bgImage.naturalWidth > 0 && !isTransparent) {
        const imgAspect = bgImage.naturalWidth / bgImage.naturalHeight;
        let dw = outW;
        let dh = outH;
        let dx = 0;
        let dy = 0;
        if (imgAspect > aspect) {
          dh = outH;
          dw = outH * imgAspect;
          dx = (outW - dw) * 0.5;
        } else {
          dw = outW;
          dh = outW / imgAspect;
          dy = (outH - dh) * 0.5;
        }
        try {
          ctx.drawImage(bgImage, dx, dy, dw, dh);
        } catch {}

        // Studio radial depth vignette
        const vig = ctx.createRadialGradient(outW * 0.5, outH * 0.46, outW * 0.16, outW * 0.5, outH * 0.46, outW * 0.68);
        vig.addColorStop(0, 'rgba(6, 4, 14, 0)');
        vig.addColorStop(1, 'rgba(6, 4, 14, 0.72)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, outW, outH);
      }

      // 2. Live WebGL 3D canvas
      const sourceWidth = webglCanvas.width;
      const sourceHeight = webglCanvas.height;
      if (!sourceWidth || !sourceHeight) throw new Error('Model frame unavailable');
      const scale = Math.min(outW / sourceWidth, outH / sourceHeight);
      const width = sourceWidth * scale;
      const height = sourceHeight * scale;
      ctx.drawImage(webglCanvas, (outW - width) / 2, (outH - height) / 2, width, height);

      // 3. Subtle WoWCosmos corner stamp
      ctx.save();
      ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
      const stampText = `${modelLabel} · WoWCosmos.com`;
      const textW = ctx.measureText(stampText).width;
      const padX = 14;
      const boxW = textW + padX * 2;
      const boxH = 30;
      const bx = outW - boxW - 18;
      const by = outH - boxH - 16;
      ctx.fillStyle = 'rgba(12, 9, 22, 0.72)';
      ctx.strokeStyle = 'rgba(239, 201, 142, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, by, boxW, boxH, 999);
      else ctx.rect(bx, by, boxW, boxH);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8e6c1';
      ctx.textBaseline = 'middle';
      ctx.fillText(stampText, bx + padX, by + boxH * 0.5 + 0.5);
      ctx.restore();
    };

    try {
      stage.setTurntable(false);
      const result = await recordModelVideo(compCanvas, {
        signal: controller.signal,
        draw(progress) {
          if (!stage.canCapture()) throw new Error('Model frame unavailable');
          const label = `Recording… ${Math.round(progress * 100)}%`;
          for (const el of recordLabels) el.textContent = label;
          stage.setCameraAngle({ ...camStart, yaw: camStart.yaw + progress * Math.PI * 2 });
          drawCompositedFrame();
        },
      });
      if (!controller.signal.aborted) {
        const url = URL.createObjectURL(result.blob);
        try {
          downloadModelImage(url, `${fileSlug}-360.${result.extension}`);
        } finally {
          setTimeout(() => URL.revokeObjectURL(url), 5000);
        }
      }
    } catch {
      feedback = controller.signal.aborted ? 'Recording cancelled' : 'Recording failed. Try again.';
    } finally {
      state.recording = false;
      state.cancelRecording = null;
      for (const btn of recordButtons) btn.setAttribute('aria-pressed', 'false');
      restoreRecordLabels();
      if (state.stage === stage) {
        stage.setTurntable(prevTurntable);
        if (loadSeq === state.loadSeq && compareSeq === state.compareSeq) stage.restoreCameraState(camStart);
      }
      if (feedback) showRecordStatus(feedback);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) state.cancelRecording?.();
    state.stage?.setSuspended(document.hidden);
  });
  window.addEventListener('pagehide', event => {
    state.cancelRecording?.();
    if (!event.persisted) {
      state.stage?.dispose();
      state.stage = null;
    }
  });
  window.addEventListener('pageshow', () => state.stage?.setSuspended(document.hidden));

  record360Btn?.addEventListener('click', record360TurntableVideo);

  // Wire catalog filters
  searchInput?.addEventListener('input', () => {
    state.query = searchInput.value;
    if (state.query.trim()) refreshCatalog();
    applyFilters();
  });

  for (const btn of catButtons) {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.catFilter || 'all';
      state.category = cat;
      for (const other of catButtons) {
        other.setAttribute('aria-pressed', other === btn ? 'true' : 'false');
      }
      refreshCatalog();
      applyFilters();
    });
  }

  expansionSelect?.addEventListener('change', () => {
    state.expansion = expansionSelect.value || 'all';
    refreshCatalog();
    applyFilters();
  });

  for (const btn of randomBtns) {
    btn.addEventListener('click', pickRandomItem);
  }

  function retryActiveModel() {
    if (!state.activeItem) {
      location.reload();
      return;
    }
    return selectItem(state.activeItem, state.activeVariantIndex, {
      updateHistory: false,
      tintIndex: state.activeTintIndex,
      wieldMode: state.activeWieldMode,
    });
  }
  retryBtn?.addEventListener('click', retryActiveModel);

  function buildCurrentShareUrl({ includeView = true } = {}) {
    const canonSlug = state.activeItem ? canonicalSlugForModelParam(state.activeItem.param) : null;
    const shareUrl = canonSlug
      ? new URL(`${normModelsBase}${canonSlug}/`, location.origin)
      : new URL(normModelsBase, location.origin);
    if (!canonSlug && state.activeItem) {
      shareUrl.searchParams.set('model', state.activeItem.param);
    }
    if (state.activeVariantIndex > 0) shareUrl.searchParams.set('variant', String(state.activeVariantIndex));
    if (state.activeTintIndex > 0) shareUrl.searchParams.set('tint', String(state.activeTintIndex));
    const defShareWield = state.activeResolved ? defaultWieldModeForEntry(state.activeResolved) : null;
    if (state.activeWieldMode && defShareWield && state.activeWieldMode !== defShareWield) {
      shareUrl.searchParams.set('wield', state.activeWieldMode);
    }
    writeComparison(shareUrl.searchParams, state);
    if (includeView) {
      if (state.styleMode && state.styleMode !== 'classic') shareUrl.searchParams.set('style', state.styleMode);
      if (state.lighting) shareUrl.searchParams.set('lighting', state.lighting);
      if (state.backdropMode && state.backdropMode !== 'obsidian') shareUrl.searchParams.set('bg', state.backdropMode);
      const plinthParam = serializePlinthParam();
      if (plinthParam) shareUrl.searchParams.set('plinth', plinthParam);
      const liveCamera = state.stage?.getCameraState();
      const liveView = liveCamera?.view;
      if (state.cameraPreset && state.cameraPreset !== 'full' && VALID_CAMERAS.has(state.cameraPreset)) {
        shareUrl.searchParams.set('camera', state.cameraPreset);
      } else if (liveView) {
        shareUrl.searchParams.delete('camera');
        shareUrl.searchParams.set('yaw', String(liveView.yaw));
        shareUrl.searchParams.set('pitch', String(liveView.pitch));
        shareUrl.searchParams.set('zoom', String(liveView.zoom));
        if (liveCamera.fov !== 36) shareUrl.searchParams.set('fov', String(liveCamera.fov));
        if (liveView.panX !== 0) shareUrl.searchParams.set('panX', String(liveView.panX));
        if (liveView.panY !== 0) shareUrl.searchParams.set('panY', String(liveView.panY));
      }
    }
    return shareUrl.href;
  }

  function buildSharePayload() {
    const includeView = shareIncludeViewCheck ? shareIncludeViewCheck.checked : true;
    const url = buildCurrentShareUrl({ includeView });
    const name = state.activeItem?.name || titleEl?.textContent?.trim() || 'Warcraft 3D Model';
    const compareName = state.compareItem?.name || '';
    const title = compareName
      ? `${name} vs ${compareName} — 3D Scale Comparison | WoWCosmos`
      : `${name} — Interactive 3D Warcraft Model | WoWCosmos`;
    const text = compareName
      ? `Compare ${name} vs ${compareName} at true Warcraft scale in 3D on WoWCosmos`
      : `Inspect ${name} in interactive 3D on WoWCosmos`;
    return { name, compareName, title, text, url };
  }

  let shareStatusTimer = 0;
  function flashShareStatus(msg) {
    if (!shareStatusEl) return;
    shareStatusEl.textContent = msg;
    clearTimeout(shareStatusTimer);
    shareStatusTimer = setTimeout(() => {
      if (shareStatusEl.textContent === msg) shareStatusEl.textContent = '';
    }, 2200);
  }

  function selectShareLink(url) {
    if (shareUrlInput) {
      shareUrlInput.value = url;
      shareUrlInput.focus();
      shareUrlInput.select();
    }
    flashShareStatus(d.labelManualCopy || 'Link selected. Use your device’s copy command.');
  }

  function syncSharePopover() {
    if (!sharePopover) return;
    const { name, compareName, title, text, url } = buildSharePayload();
    if (shareModelNameEl) {
      shareModelNameEl.textContent = compareName ? `${name} vs ${compareName}` : name;
    }
    if (shareUrlInput) {
      shareUrlInput.value = url;
    }
    const encUrl = encodeURIComponent(url);
    const encText = encodeURIComponent(text);
    const encTitle = encodeURIComponent(title);
    const encCombined = encodeURIComponent(`${text}\n${url}`);
    for (const link of sharePlatformLinks) {
      const p = link.dataset.sharePlatform;
      if (p === 'x') {
        link.href = `https://x.com/intent/tweet?text=${encText}&url=${encUrl}`;
      } else if (p === 'reddit') {
        link.href = `https://www.reddit.com/submit?url=${encUrl}&title=${encTitle}`;
      } else if (p === 'bluesky') {
        link.href = `https://bsky.app/intent/compose?text=${encCombined}`;
      } else if (p === 'facebook') {
        link.href = `https://www.facebook.com/sharer/sharer.php?u=${encUrl}`;
      } else if (p === 'whatsapp') {
        link.href = `https://wa.me/?text=${encCombined}`;
      } else if (p === 'telegram') {
        link.href = `https://t.me/share/url?url=${encUrl}&text=${encText}`;
      } else if (p === 'email') {
        link.href = `mailto:?subject=${encTitle}&body=${encCombined}`;
      }
    }
    if (shareNativeBtn) {
      shareNativeBtn.hidden = typeof navigator.share !== 'function';
    }
  }

  sharePopover?.addEventListener('toggle', (event) => {
    if (event.newState === 'open') {
      syncSharePopover();
    }
  });
  shareBtn?.addEventListener('click', () => {
    syncSharePopover();
  });
  shareIncludeViewCheck?.addEventListener('change', () => {
    syncSharePopover();
  });
  shareUrlInput?.addEventListener('focus', () => {
    shareUrlInput.select();
  });
  shareUrlInput?.addEventListener('click', () => {
    shareUrlInput.select();
  });

  copyBtn?.addEventListener('click', async () => {
    const { url } = buildSharePayload();
    if (!(await copyModelText(url, copyBtn))) return selectShareLink(url);
    copyBtn.textContent = d.labelCopied || 'Link Copied';
    flashShareStatus(d.labelCopied || 'Link Copied');
    setTimeout(() => {
      copyBtn.textContent = d.labelCopy || 'Copy Link';
    }, 1800);
  });

  shareDiscordBtn?.addEventListener('click', async () => {
    const { name, compareName, url } = buildSharePayload();
    const heading = compareName ? `**${name} vs ${compareName}** (3D Scale Comparison)` : `**${name}** — Interactive 3D Model`;
    if (!(await copyModelText(`${heading}\n${url}`, shareDiscordBtn))) return selectShareLink(url);
    flashShareStatus(d.labelDiscordCopied || 'Copied for Discord!');
  });

  shareNativeBtn?.addEventListener('click', async () => {
    if (typeof navigator.share !== 'function') return;
    const { title, text, url } = buildSharePayload();
    try {
      await navigator.share({ title, text, url });
      hidePopoverSafe(sharePopover);
    } catch (error) {
      if (error?.name !== 'AbortError') selectShareLink(url);
    }
  });

  // ── Interactive </> Embed Builder Modal ──────────────────────────────────
  const embedState = {
    model: 'arthas-menethil',
    name: 'Arthas Menethil (The Lich King)',
    variant: 0,
    tint: 0,
    wield: null,
    size: 'standard',
    bg: 'obsidian',
    bgHex: '#1a1628',
    camera: 'full',
    useCustomCamera: false,
    yaw: null,
    pitch: null,
    zoom: null,
    panX: null,
    panY: null,
    style: 'classic',
    lighting: 'gold',
    anim: 'Ready',
    controls: '1',
    turntable: true,
    pedestal: true,
    plinth: 'auto',
    particles: true,
    title: true,
    autoplay: true,
  };
  let embedFrameTimer = 0;
  let embedLatestCamera = { yaw: 8, pitch: 5, zoom: 1, panX: 0, panY: 0 };
  const embedCapture = createPreviewCameraCapture(embedPreview, embedCaptureCamBtn, new URL(embedBasePath, location.href).origin);

  function syncEmbedButtons(buttons, dataKey, activeValue) {
    for (const btn of buttons) {
      btn.setAttribute('aria-pressed', btn.dataset[dataKey] === activeValue ? 'true' : 'false');
    }
  }

  function syncEmbedCameraSliders(view) {
    const yaw = view?.yaw ?? 8;
    const pitch = view?.pitch ?? 5;
    const zoom = view?.zoom ?? 1;
    const panX = view?.panX ?? 0;
    const panY = view?.panY ?? 0;
    if (embedCamYaw) embedCamYaw.value = String(yaw);
    if (embedCamPitch) embedCamPitch.value = String(pitch);
    if (embedCamZoom) embedCamZoom.value = String(zoom);
    if (embedCamPanX) embedCamPanX.value = String(panX);
    if (embedCamPanY) embedCamPanY.value = String(panY);
    if (embedCamValEls.yaw) embedCamValEls.yaw.textContent = `${yaw}°`;
    if (embedCamValEls.pitch) embedCamValEls.pitch.textContent = `${pitch}°`;
    if (embedCamValEls.zoom) embedCamValEls.zoom.textContent = `${Number(zoom).toFixed(2)}×`;
    if (embedCamValEls.panX) embedCamValEls.panX.textContent = Number(panX).toFixed(2);
    if (embedCamValEls.panY) embedCamValEls.panY.textContent = Number(panY).toFixed(2);
  }

  function updateEmbedBuilder({ immediateFrame = false, skipIframeReload = false } = {}) {
    if (!embedDialog) return;
    const snippet = buildIframeSnippet(embedState, {
      base: prodEmbedBase,
      title: `${embedState.name || embedState.model} 3D Model on WoWCosmos`,
    });
    if (embedCodeEl) embedCodeEl.textContent = snippet;
    if (embedPreviewShell) {
      embedPreviewShell.dataset.transparentPreview = embedState.bg === 'transparent' ? 'true' : 'false';
      applyPreviewFrameSize(embedPreviewShell, embedState.size, embedSizeBadge);
    }

    if (skipIframeReload) return;
    clearTimeout(embedFrameTimer);
    if (!embedDialog.open || !embedPreview) return;

    const localPreviewUrl = buildEmbedUrl(embedState, embedBasePath);
    const applySrc = () => {
      if (embedDialog.open && embedPreview.getAttribute('src') !== localPreviewUrl) {
        embedCapture.cancel();
        embedPreview.setAttribute('src', localPreviewUrl);
      }
    };
    if (immediateFrame) applySrc();
    else embedFrameTimer = setTimeout(applySrc, 180);
  }

  function populateEmbedAnimOptions() {
    if (!embedAnimSelect) return;
    const liveClips = animSelect
      ? [...animSelect.options].map(opt => opt.value).filter(Boolean)
      : [];
    const fallbackClips = Array.isArray(state.activeItem?.animations) && state.activeItem.animations.length
      ? state.activeItem.animations
      : ['Ready'];
    const clips = liveClips.length ? liveClips : fallbackClips;
    embedAnimSelect.replaceChildren(
      ...clips.map(name => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        return opt;
      }),
    );
    const activeAnim = animSelect?.value || clips[0] || 'Ready';
    embedState.anim = clips.includes(activeAnim) ? activeAnim : clips[0];
    embedAnimSelect.value = embedState.anim;
  }

  function populateEmbedBackdropSelect() {
    if (!embedBgSelect || !state.chamberApi) return;
    const { CHAMBER_BACKDROP_GROUPS = [], CHAMBER_BACKDROPS = [] } = state.chamberApi;
    if (!CHAMBER_BACKDROPS.length) return;
    const frag = document.createDocumentFragment();
    const autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.textContent = 'Auto (Location Match)';
    frag.appendChild(autoOpt);

    const byGroup = new Map();
    for (const b of CHAMBER_BACKDROPS) {
      if (!b || b.id === 'auto') continue;
      const g = b.group || 'classic';
      if (!byGroup.has(g)) byGroup.set(g, []);
      byGroup.get(g).push(b);
    }
    for (const grp of CHAMBER_BACKDROP_GROUPS) {
      const list = byGroup.get(grp.id) || [];
      if (!list.length) continue;
      const og = document.createElement('optgroup');
      og.label = grp.label;
      for (const b of list) {
        const opt = document.createElement('option');
        opt.value = b.id;
        opt.textContent = b.label || b.shortLabel || b.id;
        og.appendChild(opt);
      }
      frag.appendChild(og);
    }
    embedBgSelect.replaceChildren(frag);
  }
  populateEmbedBackdropSelect();

  function openEmbedModal() {
    if (!embedDialog || typeof embedDialog.showModal !== 'function') return;
    if (isMobileInfoOpen()) setMobileInfoOpen(false);
    if (isMobileControlsOpen()) setMobileControlsOpen(false);
    if (isMobileForgeOpen()) setMobileForgeOpen(false);
    embedState.model = state.activeItem?.param || 'arthas-menethil';
    embedState.name = state.activeItem?.name || embedState.model;
    embedState.variant = state.activeVariantIndex || 0;
    embedState.tint = state.activeTintIndex || 0;
    const defEmbedWield = state.activeResolved ? defaultWieldModeForEntry(state.activeResolved) : null;
    embedState.wield = (state.activeWieldMode && defEmbedWield && state.activeWieldMode !== defEmbedWield)
      ? state.activeWieldMode
      : null;
    embedState.style = state.styleMode || 'classic';
    embedState.lighting = state.lighting || 'gold';
    const liveStudioCam = state.stage?.getCameraView?.() || null;
    embedState.camera = VALID_CAMERAS.has(state.cameraPreset) ? state.cameraPreset : 'full';
    embedState.useCustomCamera = false;
    embedState.yaw = null;
    embedState.pitch = null;
    embedState.zoom = null;
    embedState.panX = null;
    embedState.panY = null;
    if (liveStudioCam) {
      embedLatestCamera = liveStudioCam;
      syncEmbedCameraSliders(liveStudioCam);
    }
    embedState.bg = state.transparent ? 'transparent' : (state.backdropMode || 'obsidian');
    embedState.turntable = state.turntable;
    embedState.pedestal = !state.transparent;
    embedState.plinth = state.transparent ? 'none' : (serializePlinthParam() || 'auto');
    embedState.particles = state.particles;
    embedState.autoplay = !state.paused;

    if (embedModalName) embedModalName.textContent = embedState.name;
    populateEmbedAnimOptions();

    const syncEmbedPlinthControls = () => {
      const val = String(embedState.plinth || 'auto');
      const mode = val === 'none' ? 'none' : (val.startsWith('simple') ? 'simple' : 'themed');
      syncEmbedButtons(embedPlinthModeBtns, 'embedPlinthMode', mode);
      if (embedPlinthSelect) {
        const target = val === 'themed' ? 'auto' : (val === 'simple' ? 'simple:lighting' : val);
        if ([...embedPlinthSelect.options].some(o => o.value === target)) {
          embedPlinthSelect.value = target;
        }
      }
      embedState.pedestal = mode !== 'none';
      if (embedPedestalCheck) embedPedestalCheck.checked = embedState.pedestal;
    };

    syncEmbedButtons(embedSizeBtns, 'embedSize', embedState.size);
    syncEmbedButtons(embedBgBtns, 'embedBg', embedState.bg);
    if (embedBgSelect) {
      const hasVal = [...embedBgSelect.options].some(o => o.value === embedState.bg);
      embedBgSelect.value = hasVal ? embedState.bg : 'obsidian';
    }
    syncEmbedButtons(embedCameraBtns, 'embedOptCamera', embedState.camera);
    syncEmbedButtons(embedStyleBtns, 'embedOptStyle', embedState.style);
    syncEmbedButtons(embedLightingBtns, 'embedOptLighting', embedState.lighting);
    syncEmbedButtons(embedControlBtns, 'embedOptControls', embedState.controls);
    syncEmbedPlinthControls();
    if (embedTurntableCheck) embedTurntableCheck.checked = embedState.turntable;
    if (embedParticlesCheck) embedParticlesCheck.checked = embedState.particles;
    if (embedTitleCheck) embedTitleCheck.checked = embedState.title;
    if (embedAutoplayCheck) embedAutoplayCheck.checked = embedState.autoplay;

    embedDialog.showModal();
    updateEmbedBuilder({ immediateFrame: true });
  }

  embedBtn?.addEventListener('click', openEmbedModal);

  if (embedDialog) {
    embedDialog.addEventListener('close', () => {
      embedDialog.returnValue = '';
      clearTimeout(embedFrameTimer);
      embedCapture.cancel();
      if (embedPreview) embedPreview.setAttribute('src', 'about:blank');
    });

    // Safari fallback for <dialog closedby="any"> light-dismiss
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      embedDialog.addEventListener('click', (event) => {
        if (event.target !== embedDialog) return;
        const rect = embedDialog.getBoundingClientRect();
        const isInside = (
          rect.top <= event.clientY && event.clientY <= rect.top + rect.height
          && rect.left <= event.clientX && event.clientX <= rect.left + rect.width
        );
        if (!isInside) embedDialog.close();
      });
    }

    for (const btn of embedSizeBtns) {
      btn.addEventListener('click', () => {
        embedState.size = btn.dataset.embedSize || 'standard';
        syncEmbedButtons(embedSizeBtns, 'embedSize', embedState.size);
        updateEmbedBuilder({ skipIframeReload: true });
      });
    }

    const applyEmbedBg = (bgId) => {
      embedState.bg = bgId || 'obsidian';
      syncEmbedButtons(embedBgBtns, 'embedBg', embedState.bg);
      if (embedBgSelect) {
        const hasVal = [...embedBgSelect.options].some(o => o.value === embedState.bg);
        if (hasVal) embedBgSelect.value = embedState.bg;
      }
      if (embedState.bg === 'transparent') {
        embedState.pedestal = false;
        embedState.plinth = 'none';
        if (embedPedestalCheck) embedPedestalCheck.checked = false;
        syncEmbedButtons(embedPlinthModeBtns, 'embedPlinthMode', 'none');
        if (embedPlinthSelect) embedPlinthSelect.value = 'none';
      }
      updateEmbedBuilder();
    };

    for (const btn of embedBgBtns) {
      btn.addEventListener('click', () => applyEmbedBg(btn.dataset.embedBg || 'auto'));
    }

    embedBgSelect?.addEventListener('change', () => applyEmbedBg(embedBgSelect.value || 'auto'));

    embedHexInput?.addEventListener('input', () => {
      embedState.bgHex = embedHexInput.value || '#1a1628';
      embedState.bg = 'custom';
      syncEmbedButtons(embedBgBtns, 'embedBg', 'custom');
      updateEmbedBuilder();
    });

    for (const btn of embedCameraBtns) {
      btn.addEventListener('click', () => {
        embedState.camera = btn.dataset.embedOptCamera || 'full';
        embedState.useCustomCamera = false;
        embedState.yaw = null;
        embedState.pitch = null;
        embedState.zoom = null;
        embedState.panX = null;
        embedState.panY = null;
        syncEmbedButtons(embedCameraBtns, 'embedOptCamera', embedState.camera);
        if (embedPreview?.contentWindow && embedDialog.open) {
          embedPreview.contentWindow.postMessage({ type: 'wowcosmos-3d', action: 'setCamera', value: embedState.camera }, '*');
          updateEmbedBuilder({ skipIframeReload: true });
        } else {
          updateEmbedBuilder();
        }
      });
    }

    const applyCapturedEmbedCamera = (view) => {
      if (!view) return;
      embedState.useCustomCamera = true;
      embedState.camera = 'custom';
      embedState.yaw = view.yaw;
      embedState.pitch = view.pitch;
      embedState.zoom = view.zoom;
      embedState.panX = view.panX;
      embedState.panY = view.panY;
      syncEmbedButtons(embedCameraBtns, 'embedOptCamera', '');
      syncEmbedCameraSliders(view);
      updateEmbedBuilder({ skipIframeReload: true });
    };

    embedCaptureCamBtn?.addEventListener('click', embedCapture.request);

    embedResetCamBtn?.addEventListener('click', () => {
      embedState.camera = 'full';
      embedState.useCustomCamera = false;
      embedState.yaw = null;
      embedState.pitch = null;
      embedState.zoom = null;
      embedState.panX = null;
      embedState.panY = null;
      syncEmbedButtons(embedCameraBtns, 'embedOptCamera', 'full');
      syncEmbedCameraSliders({ yaw: 8, pitch: 5, zoom: 1, panX: 0, panY: 0 });
      embedPreview?.contentWindow?.postMessage({ type: 'wowcosmos-3d', action: 'resetCamera' }, '*');
      updateEmbedBuilder({ skipIframeReload: true });
    });

    const handleEmbedCameraSlider = () => {
      embedState.useCustomCamera = true;
      embedState.camera = 'custom';
      embedState.yaw = Number(embedCamYaw?.value ?? 0);
      embedState.pitch = Number(embedCamPitch?.value ?? 0);
      embedState.zoom = Number(embedCamZoom?.value ?? 1);
      embedState.panX = Number(embedCamPanX?.value ?? 0);
      embedState.panY = Number(embedCamPanY?.value ?? 0);
      syncEmbedButtons(embedCameraBtns, 'embedOptCamera', '');
      syncEmbedCameraSliders(embedState);
      embedPreview?.contentWindow?.postMessage({
        type: 'wowcosmos-3d',
        action: 'setCameraView',
        yaw: embedState.yaw,
        pitch: embedState.pitch,
        zoom: embedState.zoom,
        panX: embedState.panX,
        panY: embedState.panY,
      }, '*');
      updateEmbedBuilder({ skipIframeReload: true });
    };

    for (const inp of [embedCamYaw, embedCamPitch, embedCamZoom, embedCamPanX, embedCamPanY]) {
      inp?.addEventListener('input', handleEmbedCameraSlider);
    }

    window.addEventListener('message', (event) => {
      if (!embedDialog.open || !embedCapture.matches(event)) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'wowcosmos-3d:camera') {
        embedLatestCamera = {
          yaw: Number(data.yaw) || 0,
          pitch: Number(data.pitch) || 0,
          zoom: Number(data.zoom) || 1,
          panX: Number(data.panX) || 0,
          panY: Number(data.panY) || 0,
        };
        if (embedCapture.accept(data)) {
          applyCapturedEmbedCamera(embedLatestCamera);
        } else if (!embedState.useCustomCamera) {
          syncEmbedCameraSliders(embedLatestCamera);
        }
      } else if (data.type === 'wowcosmos-3d:ready' && data.cameraView) {
        embedLatestCamera = data.cameraView;
        if (!embedState.useCustomCamera) syncEmbedCameraSliders(data.cameraView);
      }
    });

    for (const btn of embedStyleBtns) {
      btn.addEventListener('click', () => {
        embedState.style = btn.dataset.embedOptStyle || 'classic';
        syncEmbedButtons(embedStyleBtns, 'embedOptStyle', embedState.style);
        updateEmbedBuilder();
      });
    }

    for (const btn of embedLightingBtns) {
      btn.addEventListener('click', () => {
        embedState.lighting = btn.dataset.embedOptLighting || 'gold';
        syncEmbedButtons(embedLightingBtns, 'embedOptLighting', embedState.lighting);
        updateEmbedBuilder();
      });
    }

    embedAnimSelect?.addEventListener('change', () => {
      embedState.anim = embedAnimSelect.value || 'Ready';
      updateEmbedBuilder();
    });

    for (const btn of embedControlBtns) {
      btn.addEventListener('click', () => {
        embedState.controls = btn.dataset.embedOptControls || '1';
        syncEmbedButtons(embedControlBtns, 'embedOptControls', embedState.controls);
        updateEmbedBuilder();
      });
    }

    embedTurntableCheck?.addEventListener('change', () => {
      embedState.turntable = embedTurntableCheck.checked;
      updateEmbedBuilder();
    });
    embedPedestalCheck?.addEventListener('change', () => {
      embedState.pedestal = embedPedestalCheck.checked;
      embedState.plinth = embedState.pedestal ? 'auto' : 'none';
      updateEmbedBuilder();
    });
    for (const btn of embedPlinthModeBtns) {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.embedPlinthMode || 'themed';
        if (mode === 'none') {
          embedState.plinth = 'none';
          embedState.pedestal = false;
        } else if (mode === 'simple') {
          embedState.plinth = embedState.plinth?.startsWith('simple:') ? embedState.plinth : 'simple:lighting';
          embedState.pedestal = true;
        } else {
          embedState.plinth = (embedState.plinth && embedState.plinth !== 'none' && !embedState.plinth.startsWith('simple'))
            ? embedState.plinth
            : 'auto';
          embedState.pedestal = true;
        }
        syncEmbedButtons(embedPlinthModeBtns, 'embedPlinthMode', mode);
        if (embedPlinthSelect && [...embedPlinthSelect.options].some(o => o.value === embedState.plinth)) {
          embedPlinthSelect.value = embedState.plinth;
        }
        updateEmbedBuilder();
      });
    }
    embedPlinthSelect?.addEventListener('change', () => {
      const val = embedPlinthSelect.value || 'auto';
      embedState.plinth = val;
      embedState.pedestal = val !== 'none';
      const mode = val === 'none' ? 'none' : (val.startsWith('simple') ? 'simple' : 'themed');
      syncEmbedButtons(embedPlinthModeBtns, 'embedPlinthMode', mode);
      updateEmbedBuilder();
    });
    embedParticlesCheck?.addEventListener('change', () => {
      embedState.particles = embedParticlesCheck.checked;
      updateEmbedBuilder();
    });
    embedTitleCheck?.addEventListener('change', () => {
      embedState.title = embedTitleCheck.checked;
      updateEmbedBuilder();
    });
    embedAutoplayCheck?.addEventListener('change', () => {
      embedState.autoplay = embedAutoplayCheck.checked;
      updateEmbedBuilder();
    });

    wireCopyButton(embedCopyCodeBtn, () => embedCodeEl?.textContent || '');
    wireCopyButton(embedCopyUrlBtn, () => buildEmbedUrl(embedState, prodEmbedBase));
  }

  function toggleSplashMode() {
    if (!state.stage || state.contextLost) return;
    state.cancelRecording?.();
    if (state.splashing) {
      state.splashSticky = false;
      state.stage.exitSplash?.({ animate: true, animateCamera: true });
    } else {
      if (state.compareItem) exitCompareMode();
      if (isMobileControlsOpen()) setMobileControlsOpen(false);
      if (isMobileInfoOpen()) setMobileInfoOpen(false);
      state.splashSticky = true;
      updateSplashBanner(state.activeItem, state.activeResolved);
      state.stage.enterSplash?.({
        autoExit: false,
        animateEnter: true,
        onSplashStart: () => {
          if (stageEl) stageEl.dataset.splashing = 'true';
          state.splashing = true;
          refitModelsSplashBanner();
          triggerSplashLockupAnimation();
        },
      });
      state.stage.setSplashRimTheme?.(state.activeSplashPresentation?.themeId);
      scheduleFallbackSplashColorRefinement();
    }
  }

  function replaySplashSlam() {
    if (!state.stage || state.contextLost) return;
    state.cancelRecording?.();
    if (state.compareItem) exitCompareMode();
    state.splashSticky = true;
    updateSplashBanner(state.activeItem, state.activeResolved);
    state.stage.replaySplash?.({
      onSplashStart: () => {
        if (stageEl) stageEl.dataset.splashing = 'true';
        state.splashing = true;
        refitModelsSplashBanner();
        triggerSplashLockupAnimation();
      },
    });
    splashIdle?.setSplashActive(true, { immediateHideMs: 1450 });
  }

  // Wire studio viewport toolbar
  splashToggleBtn?.addEventListener('click', toggleSplashMode);
  splashPrevBtn?.addEventListener('click', () => stepItem(-1));
  splashNextBtn?.addEventListener('click', () => stepItem(1));
  splashReplayBtn?.addEventListener('click', replaySplashSlam);
  splashPosterBtn?.addEventListener('click', downloadSplashPoster);
  splashExitBtn?.addEventListener('click', () => {
    if (state.splashing) toggleSplashMode();
  });
  cameraResetBtn?.addEventListener('click', () => state.stage?.resetCamera({ animate: true }));
  snapshotBtn?.addEventListener('click', () => {
    if (state.splashing) {
      downloadSplashPoster();
      return;
    }
    if (!state.stage?.canCapture() || !state.activeResolved || state.loadingModel || state.loadingCompare) {
      announceMediaStatus('Wait for the model to load');
      return;
    }
    const slug = state.activeItem?.param || 'wowcosmos-3d';
    try {
      if (!state.stage.snapshotPNG(`wowcosmos-${slug}.png`)) throw new Error('PNG unavailable');
    } catch {
      announceMediaStatus('Snapshot could not be saved. Try again.');
    }
  });

  const getFullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const canRequestFullscreen = () => {
    if (typeof root.requestFullscreen === 'function' && document.fullscreenEnabled !== false) return true;
    if (typeof root.webkitRequestFullscreen === 'function' && document.webkitFullscreenEnabled !== false) return true;
    return false;
  };
  if (!canRequestFullscreen()) {
    if (fullscreenBtn) {
      fullscreenBtn.hidden = true;
      fullscreenBtn.disabled = true;
    }
    if (mobileProxyFullscreenBtn) {
      mobileProxyFullscreenBtn.hidden = true;
      mobileProxyFullscreenBtn.disabled = true;
    }
  }

  async function toggleFullscreen() {
    if (!canRequestFullscreen()) return;
    try {
      if (getFullscreenElement()) {
        if (typeof document.exitFullscreen === 'function') {
          await document.exitFullscreen();
        } else if (typeof document.webkitExitFullscreen === 'function') {
          await document.webkitExitFullscreen();
        }
      } else if (typeof root.requestFullscreen === 'function') {
        await root.requestFullscreen();
      } else if (typeof root.webkitRequestFullscreen === 'function') {
        await root.webkitRequestFullscreen();
      }
    } catch {}
  }

  const handleFullscreenChange = () => {
    const isFs = Boolean(getFullscreenElement());
    const fsLabel = isFs ? (d.labelExitFs || 'Exit Full Screen') : (d.labelEnterFs || 'Full Screen');
    fullscreenBtn?.setAttribute('aria-pressed', isFs ? 'true' : 'false');
    fullscreenBtn?.setAttribute('aria-label', isFs ? (d.labelExitFs || 'Exit full screen') : (d.labelEnterFs || 'Enter full screen'));
    if (fullscreenLabelEl) {
      fullscreenLabelEl.textContent = fsLabel;
    }
    mobileProxyFullscreenBtn?.setAttribute('aria-pressed', isFs ? 'true' : 'false');
    if (mobileProxyFullscreenLabel) {
      mobileProxyFullscreenLabel.textContent = fsLabel;
    }
    requestAnimationFrame(() => state.stage?.resize());
  };

  fullscreenBtn?.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', handleFullscreenChange);
  document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

  // Wire mobile quick bar & controls sheet proxy tools
  mobilePlayBtn?.addEventListener('click', () => state.stage?.setPaused(!state.paused));
  mobileSpinBtn?.addEventListener('click', () => state.stage?.setTurntable(!state.turntable));
  mobileProxyResetBtn?.addEventListener('click', () => cameraResetBtn?.click());
  mobileProxySnapshotBtn?.addEventListener('click', () => snapshotBtn?.click());
  mobileProxyRecordBtn?.addEventListener('click', () => {
    if (!state.recording && isMobileControlsOpen()) setMobileControlsOpen(false);
    record360Btn?.click();
  });
  mobileProxyFullscreenBtn?.addEventListener('click', () => fullscreenBtn?.click());

  // Wire bottom studio controls dock
  playBtn?.addEventListener('click', () => state.stage?.setPaused(!state.paused));
  animSelect?.addEventListener('change', () => {
    if (animSelect.value) state.stage?.playClip(animSelect.value, { fade: 0.2 });
  });
  scrubber?.addEventListener('pointerdown', () => { state.scrubbing = true; });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    scrubber?.addEventListener(end, () => { state.scrubbing = false; });
  }
  scrubber?.addEventListener('input', () => {
    state.stage?.setPaused(true);
    const ratio = Number(scrubber.value);
    const seconds = state.duration > 0 ? ratio * state.duration : ratio;
    state.stage?.scrubTo(seconds);
  });
  speedBtn?.addEventListener('click', () => {
    state.speedIndex = (state.speedIndex + 1) % SPEED_STEPS.length;
    const rate = SPEED_STEPS[state.speedIndex];
    speedBtn.textContent = `${rate}×`;
    state.stage?.setSpeed(rate);
  });
  introBtn?.addEventListener('click', () => state.stage?.playEntranceThenIdle());

  for (const btn of cameraPresetButtons) {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.cameraPreset || 'full';
      state.cameraPreset = preset;
      state.stage?.setCameraPreset(preset, { animate: true });
      if (state.activeItem) updateUrl(state.activeItem, state.activeVariantIndex);
    });
  }

  for (const btn of styleButtons) {
    btn.addEventListener('click', () => {
      state.stage?.applyStyleMode(btn.dataset.styleMode, { animate: true });
    });
  }

  for (const btn of lightingButtons) {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.lightingPreset;
      if (preset === 'neutral') {
        if (state.lighting === 'neutral') {
          state.stage?.toggleColorLighting?.();
        } else {
          state.stage?.applyLighting('neutral');
        }
      } else if (state.lighting === preset) {
        state.stage?.applyLighting('neutral');
      } else {
        state.stage?.applyLighting(preset);
      }
    });
  }

  turntableBtn?.addEventListener('click', () => state.stage?.setTurntable(!state.turntable));
  particlesBtn?.addEventListener('click', () => state.stage?.setParticlesEnabled(!state.particles));
  transparentBtn?.addEventListener('click', () => {
    setStudioBackdrop(state.transparent ? 'obsidian' : 'transparent');
  });

  // Double-click canvas to reset camera
  canvasHost?.addEventListener('dblclick', () => state.stage?.resetCamera({ animate: true }));

  // Keyboard shortcuts
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.isComposing || document.querySelector('dialog[open]')) return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.target?.isContentEditable) return;
    const tag = event.target?.tagName;
    const isTextInput = (tag === 'INPUT' && event.target?.type !== 'range') || tag === 'TEXTAREA';
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (event.key === 'Escape' && event.target === searchInput && !searchInput.value && mobileQuery.matches && isCatalogOpen()) {
      event.preventDefault();
      setDrawerOpen(false, { restoreFocus: true });
      return;
    }
    if (event.key === 'Escape' && !isTextInput) {
      let hasOpenPopover = false;
      if (supportsNativePopover()) {
        try {
          hasOpenPopover = Boolean(root.querySelector('.models-popover:popover-open'));
        } catch {}
      } else {
        const fallback = root.querySelector('.models-popover.is-popover-open');
        if (fallback) {
          hidePopoverSafe(fallback);
          return;
        }
      }
      if (hasOpenPopover) return;
      if (state.splashing) {
        toggleSplashMode();
        return;
      }
      if (isMobileControlsOpen()) {
        setMobileControlsOpen(false, { restoreFocus: true });
        return;
      }
      if (isMobileForgeOpen()) {
        setMobileForgeOpen(false, { restoreFocus: true });
        return;
      }
      if (isMobileInfoOpen()) {
        setMobileInfoOpen(false, { restoreFocus: true });
        return;
      }
      if (mobileQuery.matches && isCatalogOpen()) {
        setDrawerOpen(false, { restoreFocus: true });
        return;
      }
    }
    if (event.key === '/' && !isTyping) {
      event.preventDefault();
      if (!isCatalogOpen()) setDrawerOpen(true);
      searchInput?.focus();
      return;
    }
    if (isTyping) return;
    if (event.key === ' ') {
      if (event.target?.closest?.('button, a, summary, [role="button"]')) return;
      event.preventDefault();
      if (state.splashing) replaySplashSlam();
      else state.stage?.setPaused(!state.paused);
    } else if (event.key === 'b' || event.key === 'B') {
      toggleSplashMode();
    } else if (event.key === 'f' || event.key === 'F') {
      toggleFullscreen();
    } else if (event.key === 'r' || event.key === 'R') {
      if (state.splashing) replaySplashSlam();
      else state.stage?.resetCamera({ animate: true });
    } else if (event.key === 'ArrowRight' || event.key === ']') {
      stepItem(1);
    } else if (event.key === 'ArrowLeft' || event.key === '[') {
      stepItem(-1);
    }
  });

  // Resolve initial model, backdrop, lighting, style, and camera from SSR attributes, URL path, or query
  const params = new URLSearchParams(location.search);
  const ssrInitialModel = (d.initialModel || '').trim().toLowerCase();
  const ssrInitialSlug = (d.initialSlug || '').trim().toLowerCase();

  let pathResolved = null;
  if (location.pathname.startsWith(normModelsBase)) {
    const remainder = location.pathname.slice(normModelsBase.length).replace(/^\/+|\/+$/g, '');
    if (remainder && !remainder.includes('/')) {
      try {
        pathResolved = resolveModelPathSlug(decodeURIComponent(remainder));
      } catch {
        pathResolved = resolveModelPathSlug(remainder);
      }
    }
  }

  const queryModel = (params.get('model') || '').trim().toLowerCase();
  const rawBoss = (params.get('boss') || '').trim();
  const rawModel = ssrInitialModel
    || (ssrInitialSlug ? (resolveModelPathSlug(ssrInitialSlug)?.param || ssrInitialSlug) : '')
    || (pathResolved?.param || '')
    || queryModel;
  const initialVariant = modelVariantFromSelection(rawModel || rawBoss, params.get('variant'));
  const initialTint = Math.max(0, Number.parseInt(params.get('tint') || '0', 10) || 0);
  const initialWield = (params.get('wield') || '').trim().toLowerCase() || null;

  // If URL deep-links a sharded model (mount-*, pet-*, artifact-*, wb-*, rare-*), load its shard first
  const initialShardId = rawModel ? shardsIndex?.shardIdForModelSlug?.(rawModel) : null;
  if (initialShardId) {
    await ensureCatalogShardLoaded(initialShardId);
    if (state.loadSeq) return;
  }
  applyFilters();

  let initialItem = null;
  if (rawModel) {
    initialItem = findCatalogItemBySlugOrParam(rawModel);
  } else if (rawBoss) {
    initialItem = findCatalogItemBySlugOrParam(`boss-${rawBoss}`)
      || state.catalog.find(item => item.kind === 'boss' && String(item.bossId) === rawBoss)
      || bossItemsById.get(rawBoss)
      || null;
  }
  if (!initialItem && !rawModel && !rawBoss) {
    initialItem = itemByParam.get('arthas-lich-king')
      || state.catalog.find(item => item.slug === 'arthas-lich-king')
      || state.catalog.find(item => item.slug === 'arthas-menethil')
      || state.catalog[0];
  }
  if (!initialItem) {
    // Keep an unavailable deep link intact so Retry can request it again.
    if (loadingEl) loadingEl.hidden = true;
    if (errorEl) errorEl.hidden = false;
    if (titleEl) titleEl.textContent = rawModel || rawBoss;
    if (titleMirrorEl) titleMirrorEl.textContent = rawModel || rawBoss;
    if (dossierEl) dossierEl.hidden = true;
    return;
  }

  const initialBg = (params.get('bg') || 'obsidian').trim().toLowerCase();
  if (initialBg) {
    state.backdropMode = initialBg;
  }

  const initialStyle = params.get('style');
  const initialLighting = params.get('lighting');
  const initialCamera = (params.get('camera') || 'full').trim().toLowerCase();
  const parseOptNum = (k) => {
    const raw = params.get(k);
    if (raw == null || raw === '') return null;
    const n = Number.parseFloat(raw);
    return Number.isFinite(n) ? n : null;
  };
  const initialCamView = {
    yaw: parseOptNum('yaw'),
    pitch: parseOptNum('pitch'),
    zoom: parseOptNum('zoom'),
    fov: parseOptNum('fov'),
    panX: parseOptNum('panX') ?? parseOptNum('panx'),
    panY: parseOptNum('panY') ?? parseOptNum('pany'),
  };
  const hasInitialCustomCam = initialCamView.yaw != null
    || initialCamView.pitch != null
    || initialCamView.zoom != null
    || initialCamView.fov != null
    || initialCamView.panX != null
    || initialCamView.panY != null;

  const rawCompareParam = (params.get('compare') || '').trim().toLowerCase();
  const rawCompareScale = (params.get('cscale') || '').trim().toLowerCase();
  const rawCompareHsrc = (params.get('chsrc') || '').trim().toLowerCase();
  if (rawCompareScale === 'true' || rawCompareScale === 'fitted') {
    state.compareScaleMode = rawCompareScale;
  }
  if (rawCompareHsrc === 'natural' || rawCompareHsrc === 'encounter') {
    state.compareHeightSource = rawCompareHsrc;
  }

  const rawSplashParam = (params.get('splash') || '').trim().toLowerCase();
  const skipIntroSplash = reducedMotion || rawSplashParam === '0' || rawSplashParam === 'false' || rawSplashParam === 'off'
    || Boolean(rawCompareParam)
    || hasInitialCustomCam
    || (initialCamera && VALID_CAMERAS.has(initialCamera) && initialCamera !== 'full');
  const targetStyle = (initialStyle && ['classic', 'comic', 'wireframe'].includes(initialStyle))
    ? initialStyle
    : 'classic';
  state.styleMode = targetStyle;
  if (initialLighting && VALID_LIGHTINGS.has(initialLighting)) {
    state.lighting = initialLighting;
  }

  const initialLoaded = await selectItem(initialItem, initialVariant, {
    tintIndex: initialTint,
    wieldMode: initialWield,
    updateHistory: false,
    triggerSplash: !skipIntroSplash,
    splashAutoExit: true,
    splashReturnStyle: targetStyle,
  });
  if (!initialLoaded) return;
  const initialSeq = state.loadSeq;
  if (skipIntroSplash && initialStyle && ['classic', 'comic', 'wireframe'].includes(initialStyle)) {
    state.stage?.applyStyleMode(initialStyle, { animate: false });
  }
  if (initialLighting && VALID_LIGHTINGS.has(initialLighting)) {
    state.stage?.applyLighting(initialLighting);
  }
  // Apply optional ?plinth= URL param (none | simple | simple:<finish> | themed | auto | <themed-id>)
  const rawPlinthParam = (params.get('plinth') || '').trim().toLowerCase();
  if (rawPlinthParam) {
    if (rawPlinthParam === 'none' || rawPlinthParam === 'off' || rawPlinthParam === '0') {
      state.plinthMode = 'none';
      state.plinthModeExplicit = true;
      state.stage?.setPlinth({ mode: 'none' });
    } else if (rawPlinthParam === 'simple' || rawPlinthParam.startsWith('simple:')) {
      const fin = rawPlinthParam.includes(':') ? rawPlinthParam.split(':')[1] : 'lighting';
      state.plinthMode = 'simple';
      state.plinthModeExplicit = true;
      state.plinthSimpleFinish = SIMPLE_FINISH_BY_ID.has(fin) ? fin : 'lighting';
      state.stage?.setPlinth({ mode: 'simple', simpleFinish: state.plinthSimpleFinish });
    } else if (rawPlinthParam === 'themed' || rawPlinthParam === 'auto') {
      state.plinthMode = 'themed';
      state.plinthModeExplicit = rawPlinthParam === 'themed';
      state.plinthTheme = 'auto';
      state.stage?.setPlinth({ mode: 'themed', theme: 'auto' });
    } else if (THEMED_PLINTH_BY_ID.has(rawPlinthParam)) {
      state.plinthMode = 'themed';
      state.plinthModeExplicit = true;
      state.plinthTheme = rawPlinthParam;
      state.stage?.setPlinth({ mode: 'themed', theme: rawPlinthParam });
    }
    syncPlinthUI();
  }

  // Deep-link side-by-side comparison (?compare=<slug|boss-ID>&cscale=true|fitted&chsrc=natural)
  if (rawCompareParam) {
    const compareShardId = shardsIndex?.shardIdForModelSlug?.(rawCompareParam) || null;
    if (compareShardId) {
      await ensureCatalogShardLoaded(compareShardId);
      if (state.loadSeq !== initialSeq) return;
      applyFilters();
    }
    const compareTarget = findCatalogItemBySlugOrParam(rawCompareParam);
    if (compareTarget && compareTarget.key !== state.activeItem?.key) {
      const appearance = readCompareAppearance(params);
      appearance.variantIndex = modelVariantFromSelection(rawCompareParam, params.get('cvariant'));
      await startCompareWith(compareTarget, { ...appearance, updateHistory: false });
    }
  }

  // Comparison layout reframes the scene, so apply the shared camera after it loads.
  if (state.loadSeq === initialSeq) {
    if (hasInitialCustomCam) {
      state.stage?.setCameraView(initialCamView, { animate: false });
    } else if (initialCamera && VALID_CAMERAS.has(initialCamera) && initialCamera !== 'full') {
      state.stage?.setCameraPreset(initialCamera, { animate: false });
    }
  }
}

const shell = globalThis.document?.querySelector('[data-models-shell]');
if (shell) {
  initModelsStudio(shell);
}
