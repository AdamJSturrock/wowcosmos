import { FALLBACK_STREETVIEW_CATALOG, loadStreetViewCatalog, buildProceduralPanoramaCanvas } from './streetview-data.js';
import { createStandalonePanoStage } from './streetview-viewer.js';
import { resolveNodeCascMeta } from './streetview-world-coords.js';
import { retailRegions, retailWorldImage, retailZones } from './retail-maps.js';
import {
  fetchGlobalLeaderboard,
  getOrCreateCallsign,
  getSavedCallsign,
  saveCallsign,
  shareScoreText,
  submitGlobalScore,
} from './leaderboard-client.js';
import {
  buildSocialShareLinks,
  createStatusReporter,
} from './game-social-share.js';
import { unlockGameAchievement } from './achievement-toast.js';
import {
  BULLSEYE_RADIUS_YARDS,
  DEFAULT_BASE_POINTS,
  DIFFICULTIES,
  LORE_RIVALS,
  REGION_POOLS,
  calculateRoundScore,
  dailyNumberForDate,
  dailySeedForDate,
  decodeChallengeParams,
  encodeChallengeUrl,
  formatShareCard,
  hashSeed,
  isCapitalOrLandmark,
  msUntilNextUtcMidnight,
  roundToHundredth,
  selectMatchNodes,
  simulateLoreRivals,
  utcDateKey,
} from './wowguesser-scoring.js';

const STATS_STORAGE_KEY = 'wowcosmos-guesser-stats-v1';
const TIMER_CIRCUMFERENCE = 2 * Math.PI * 18; // matches r="18" SVG ring

// ── Continent Map Registry ──────────────────────────────────────────────────

const CONTINENT_META = {
  'eastern-kingdoms': { shortName: 'Eastern Kingdoms', spanYards: 15500, worldAnchor: [0.88, 0.56], worldBounds: [0.797, 0.302, 0.96, 0.788] },
  kalimdor: { shortName: 'Kalimdor', spanYards: 16000, worldAnchor: [0.18, 0.56], worldBounds: [0.05, 0.302, 0.292, 0.813] },
  northrend: { shortName: 'Northrend', spanYards: 11500, worldAnchor: [0.50, 0.15], worldBounds: [0.374, 0.03, 0.616, 0.285] },
  pandaria: { shortName: 'Pandaria', spanYards: 9500, worldAnchor: [0.48, 0.82], worldBounds: [0.381, 0.676, 0.585, 0.944] },
  'broken-isles': { shortName: 'Broken Isles', spanYards: 8500, worldAnchor: [0.59, 0.41], worldBounds: [0.518, 0.297, 0.654, 0.527] },
  'kul-tiras': { shortName: 'Kul Tiras', spanYards: 7500, worldAnchor: [0.71, 0.48], worldBounds: [0.646, 0.387, 0.773, 0.576] },
  zandalar: { shortName: 'Zandalar', spanYards: 7500, worldAnchor: [0.54, 0.63], worldBounds: [0.488, 0.539, 0.594, 0.717] },
  'dragon-isles': { shortName: 'Dragon Isles', spanYards: 10500, worldAnchor: [0.76, 0.23], worldBounds: [0.67, 0.08, 0.837, 0.328] },
  'khaz-algar': { shortName: 'Khaz Algar', spanYards: 8500, worldAnchor: [0.30, 0.85], worldBounds: [0.181, 0.76, 0.374, 0.93] },
  quelthalas: { shortName: "Quel'Thalas", spanYards: 6800, worldAnchor: [0.91, 0.34], worldBounds: [0.862, 0.303, 0.943, 0.467] },
  outland: { shortName: 'Outland', spanYards: 10500, worldAnchor: [0.10, 0.14], worldBounds: [0.02, 0.04, 0.20, 0.24] },
  draenor: { shortName: 'Draenor', spanYards: 11000, worldAnchor: [0.89, 0.86], worldBounds: [0.78, 0.76, 0.98, 0.96] },
  argus: { shortName: 'Argus', spanYards: 7200, worldAnchor: [0.22, 0.13], worldBounds: [0.16, 0.05, 0.30, 0.22] },
};

const CONTINENT_ORDER = [
  'eastern-kingdoms',
  'kalimdor',
  'outland',
  'northrend',
  'pandaria',
  'draenor',
  'broken-isles',
  'kul-tiras',
  'zandalar',
  'dragon-isles',
  'khaz-algar',
  'quelthalas',
];

const regionById = new Map(retailRegions.map(r => [r.id, r]));
const zonesByRegion = new Map();
const zoneById = new Map();

for (const z of retailZones) {
  if (!zonesByRegion.has(z.region)) zonesByRegion.set(z.region, []);
  zonesByRegion.get(z.region).push(z);
  zoneById.set(z.id, z);
}

function getContinentConfig(regionId) {
  const base = regionById.get(regionId);
  const meta = CONTINENT_META[regionId] || {
    shortName: base?.name || regionId,
    spanYards: 11000,
    worldAnchor: [0.5, 0.5],
    worldBounds: [0.35, 0.35, 0.65, 0.65],
  };
  return {
    id: regionId,
    name: base?.name || meta.shortName,
    shortName: meta.shortName,
    image: base?.image || retailWorldImage,
    spanYards: meta.spanYards,
    worldAnchor: base?.anchor || meta.worldAnchor,
    worldBounds: base?.bounds || meta.worldBounds,
    zones: zonesByRegion.get(regionId) || [],
  };
}

// Curated fallback nodes across all continents in case catalog is unavailable.
const FALLBACK_NODES = [
  { id: 'stormwind-gates', name: 'Gates of Stormwind', zoneId: 'elwynn-forest', zoneName: 'Elwynn Forest', region: 'eastern-kingdoms', kind: 'capital', mapPos: [0.438, 0.758], lore: 'Colossal statues of the Sons of Lothar flank the Bridge of Heroes leading into Stormwind City.', basePoints: 150 },
  { id: 'ironforge-gates', name: 'Gates of Ironforge', zoneId: 'dun-morogh', zoneName: 'Dun Morogh', region: 'eastern-kingdoms', kind: 'capital', mapPos: [0.481, 0.620], lore: 'Carved directly into the snowy peak of Khaz Modan, Ironforge shelters the dwarven clans.', basePoints: 150 },
  { id: 'blackrock-spire', name: 'Blackrock Mountain', zoneId: 'burning-steppes', zoneName: 'Burning Steppes', region: 'eastern-kingdoms', kind: 'landmark', mapPos: [0.495, 0.715], lore: 'A volcanic caldera forged when Emperor Thaurissan summoned Ragnaros the Firelord.', basePoints: 165 },
  { id: 'orgrimmar-valley', name: 'Valley of Strength', zoneId: 'durotar', zoneName: 'Durotar', region: 'kalimdor', kind: 'capital', mapPos: [0.582, 0.422], lore: 'Iron-plated ramparts rise above the red canyons of Durotar at the heart of the Horde.', basePoints: 150 },
  { id: 'thunder-bluff-rise', name: 'Thunder Bluff Mesas', zoneId: 'mulgore', zoneName: 'Mulgore', region: 'kalimdor', kind: 'capital', mapPos: [0.464, 0.550], lore: 'Wind-swept mesas linked by rope bridges tower over the emerald grasslands of Mulgore.', basePoints: 150 },
  { id: 'silithus-wound', name: 'The Sword of Sargeras', zoneId: 'silithus', zoneName: 'Silithus', region: 'kalimdor', kind: 'landmark', mapPos: [0.438, 0.796], lore: 'The fallen Dark Titan drove Gorribal deep into Azeroth\'s crust before his imprisonment.', basePoints: 160 },
  { id: 'dark-portal-outland', name: 'Stair of Destiny', zoneId: 'hellfire-peninsula', zoneName: 'Hellfire Peninsula', region: 'outland', kind: 'landmark', mapPos: [0.680, 0.518], lore: 'Crimson skies arch over the Outland threshold of the Dark Portal.', basePoints: 155 },
  { id: 'shattrath-terrace', name: 'Terrace of Light', zoneId: 'terokkar-forest', zoneName: 'Terokkar Forest', region: 'outland', kind: 'capital', mapPos: [0.430, 0.664], lore: 'A\'dal shines above the shattered domes of Shattrath, sanctuary to refugees across Outland.', basePoints: 160 },
  { id: 'icecrown-citadel', name: 'Icecrown Citadel Approach', zoneId: 'icecrown', zoneName: 'Icecrown', region: 'northrend', kind: 'landmark', mapPos: [0.405, 0.340], lore: 'Saronite spires pierce the freezing storm surrounding the Frozen Throne.', basePoints: 165 },
  { id: 'dalaran-krasus', name: "Krasus' Landing", zoneId: 'crystalsong-forest', zoneName: 'Crystalsong Forest', region: 'northrend', kind: 'capital', mapPos: [0.484, 0.423], lore: 'The violet spires of the Kirin Tor float high above the crystalline canopy of Northrend.', basePoints: 155 },
  { id: 'jade-serpent-statue', name: 'Temple of the Jade Serpent', zoneId: 'the-jade-forest', zoneName: 'The Jade Forest', region: 'pandaria', kind: 'landmark', mapPos: [0.700, 0.520], lore: 'Yu\'lon\'s emerald pagoda overlooks mist-veiled karst peaks along Pandaria\'s eastern shore.', basePoints: 160 },
  { id: 'vale-shrine', name: 'Vale of Eternal Blossoms', zoneId: 'vale-of-eternal-blossoms', zoneName: 'Vale of Eternal Blossoms', region: 'pandaria', kind: 'capital', mapPos: [0.502, 0.525], lore: 'Golden trees and mogu statues frame the sacred heart of the Pandaren empire.', basePoints: 165 },
  { id: 'karabor-draenor', name: 'Temple of Karabor', zoneId: 'shadowmoon-valley-draenor', zoneName: 'Shadowmoon Valley', region: 'draenor', kind: 'landmark', mapPos: [0.640, 0.685], lore: 'Beneath an eternal starry night, the draenei temple gleams beside the waters of Shadowmoon.', basePoints: 170 },
  { id: 'suramar-citadel', name: 'Suramar City Plaza', zoneId: 'suramar', zoneName: 'Suramar', region: 'broken-isles', kind: 'capital', mapPos: [0.495, 0.460], lore: 'Arcane canals and nightborne marble bridges wind beneath the spires of the Nighthold.', basePoints: 165 },
  { id: 'boralus-harbor', name: 'Boralus Harbor', zoneId: 'tiragarde-sound', zoneName: 'Tiragarde Sound', region: 'kul-tiras', kind: 'capital', mapPos: [0.586, 0.542], lore: 'Kul Tiran galleons anchor beneath stone sea walls and lantern-lit trade markets.', basePoints: 160 },
  { id: 'dazaralor-seal', name: 'The Great Seal of Dazar\'alor', zoneId: 'zuldazar', zoneName: 'Zuldazar', region: 'zandalar', kind: 'capital', mapPos: [0.580, 0.629], lore: 'The gilded ziggurat of the Zandalari kings rises above prehistoric jungles.', basePoints: 160 },
  { id: 'valdrakken-seat', name: 'Seat of the Aspects', zoneId: 'thaldraszus', zoneName: 'Thaldraszus', region: 'dragon-isles', kind: 'capital', mapPos: [0.560, 0.487], lore: 'Towering bronze and obsidian terraces unite all five dragonflights atop Thaldraszus.', basePoints: 165 },
  { id: 'dornogal-coreway', name: 'Dornogal Foundation Hall', zoneId: 'isle-of-dorn', zoneName: 'Isle of Dorn', region: 'khaz-algar', kind: 'capital', mapPos: [0.674, 0.187], lore: 'Earthen masonry crowns the Isle of Dorn above the subterranean Coreway.', basePoints: 170 },
  { id: 'silvermoon-spire', name: 'Sunfury Spire', zoneId: 'eversong-woods', zoneName: 'Eversong Woods', region: 'quelthalas', kind: 'capital', mapPos: [0.278, 0.354], lore: 'Crimson banners and gilded floating crystals shimmer across eternal autumn in Silvermoon.', basePoints: 165 },
];

// ── Utilities & Audio Synth ────────────────────────────────────────────────

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replaceAll("'", '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatCountdown(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function createSoundEngine() {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, duration = 0.12, type = 'sine', gainVal = 0.08, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    get enabled() { return enabled; },
    setEnabled(val) { enabled = Boolean(val); },
    pin() { tone(520, 0.08, 'triangle', 0.06); tone(780, 0.07, 'sine', 0.04, 0.03); },
    lock() { tone(440, 0.1, 'sine', 0.06); tone(660, 0.14, 'triangle', 0.06, 0.05); },
    tick() { tone(310, 0.05, 'sine', 0.045); },
    bullseye() {
      tone(523.25, 0.22, 'triangle', 0.08, 0);
      tone(659.25, 0.24, 'triangle', 0.08, 0.07);
      tone(783.99, 0.28, 'triangle', 0.08, 0.14);
      tone(1046.5, 0.42, 'sine', 0.09, 0.21);
    },
    good() {
      tone(440, 0.18, 'triangle', 0.07, 0);
      tone(554.37, 0.24, 'sine', 0.07, 0.08);
    },
    miss() {
      tone(220, 0.2, 'sawtooth', 0.04, 0);
      tone(165, 0.28, 'sine', 0.05, 0.1);
    },
  };
}

// ── Local Persistence ──────────────────────────────────────────────────────

function defaultStats() {
  return {
    matchesPlayed: 0,
    totalScoreSum: 0,
    bestScore: 0,
    bullseyes: 0,
    bestStreak: 0,
    dailyStreak: 0,
    lastDailyDate: '',
    dailyCompletions: {},
    soundEnabled: true,
  };
}

function loadStats() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(STATS_STORAGE_KEY));
    if (!raw || typeof raw !== 'object') return defaultStats();
    return {
      ...defaultStats(),
      ...raw,
      dailyCompletions: raw.dailyCompletions && typeof raw.dailyCompletions === 'object' ? raw.dailyCompletions : {},
    };
  } catch {
    return defaultStats();
  }
}

function saveStats(stats) {
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Keep session playable in private browsing.
  }
}

// ── Catalog Normalization ──────────────────────────────────────────────────

function normalizeMapPair(pair) {
  if (!pair) return null;
  let u;
  let v;
  if (Array.isArray(pair) && pair.length >= 2) {
    u = Number(pair[0]);
    v = Number(pair[1]);
  } else if (typeof pair === 'object') {
    u = Number(pair.u ?? pair.x ?? pair.mapX);
    v = Number(pair.v ?? pair.y ?? pair.mapY);
  }
  if (!Number.isFinite(u) || !Number.isFinite(v)) return null;
  // Normalize 0..100 percentages to 0..1
  if (u > 1 || v > 1) {
    u /= 100;
    v /= 100;
  }
  return [clamp(u, 0.02, 0.98), clamp(v, 0.02, 0.98)];
}

function continentUvFromWorldUv(regionId, worldUv) {
  if (!Array.isArray(worldUv) || worldUv.length < 2) return null;
  const continent = getContinentConfig(regionId);
  const bounds = continent.worldBounds;
  if (!bounds || bounds.length !== 4) return null;
  const [l, t, r, b] = bounds;
  const w = r - l;
  const h = b - t;
  if (Math.abs(w) < 1e-4 || Math.abs(h) < 1e-4) return null;
  return [
    clamp((Number(worldUv[0]) - l) / w, 0.02, 0.98),
    clamp((Number(worldUv[1]) - t) / h, 0.02, 0.98),
  ];
}

function normalizeNode(raw, index) {
  const id = String(raw.id || raw.slug || `sv-node-${index}`);
  const zoneId = raw.zoneId || slugify(raw.zone || raw.zoneName || '');
  const matchedZone = zoneById.get(zoneId)
    || retailZones.find(z => slugify(z.name) === zoneId);
  const region = raw.region || raw.regionId || raw.continent || matchedZone?.region || 'eastern-kingdoms';
  const continent = getContinentConfig(region);

  let mapPos = normalizeMapPair(raw.continentUv || raw.mapPos || raw.continentPos || raw.uv);
  if (!mapPos && Array.isArray(raw.worldUv)) {
    mapPos = continentUvFromWorldUv(region, raw.worldUv);
  }
  if (!mapPos && Number.isFinite(raw.u) && Number.isFinite(raw.v)) {
    mapPos = normalizeMapPair([raw.u, raw.v]);
  }
  if (!mapPos && matchedZone?.anchor) {
    // Deterministic subtle offset within zone bounds if multiple panoramas share a zone
    const h = hashSeed(id);
    const jx = ((h & 255) / 255 - 0.5) * 0.024;
    const jy = (((h >> 8) & 255) / 255 - 0.5) * 0.024;
    mapPos = [
      clamp(matchedZone.anchor[0] + jx, 0.05, 0.95),
      clamp(matchedZone.anchor[1] + jy, 0.05, 0.95),
    ];
  }
  if (!mapPos) mapPos = [0.5, 0.5];

  const aspectY = 683 / 1024;
  const worldPos = {
    x: roundToHundredth(mapPos[0] * continent.spanYards),
    y: roundToHundredth(mapPos[1] * continent.spanYards * aspectY),
  };

  const weightPoints = Number(raw.basePoints ?? raw.difficultyWeight);
  const basePoints = Number.isFinite(weightPoints) && weightPoints >= 50 && weightPoints <= 500
    ? weightPoints
    : DEFAULT_BASE_POINTS;

  return {
    ...raw,
    id,
    name: raw.name || raw.title || raw.placeName || matchedZone?.name || 'Charted Vista',
    zoneId: matchedZone?.id || zoneId || region,
    zoneName: raw.zoneName || raw.zone || matchedZone?.name || continent.name,
    region,
    regionId: region,
    continentName: continent.name,
    lore: raw.loreSnippet || raw.lore || raw.description || raw.snippet || raw.summary || raw.caption
      || `An iconic vantage across ${matchedZone?.name || continent.name}.`,
    panorama: raw.panorama || raw.panoUrl || raw.equirectUrl || raw.assets?.full || raw.assets?.mid || raw.imageUrl || raw.image || raw.src || '',
    hasLivePano: Boolean(raw.hasLivePano),
    kind: raw.kind || raw.category || matchedZone?.kind || 'vista',
    isCapital: Boolean(
      raw.isCapital
      || raw.kind === 'capital'
      || matchedZone?.kind === 'capital'
      || (Array.isArray(raw.tags) && raw.tags.some(t => ['capital', 'city', 'landmark', 'iconic'].includes(String(t).toLowerCase()))),
    ),
    mapPos,
    worldPos,
    basePoints,
    initialYaw: Number.isFinite(Number(raw.defaultYawDeg ?? raw.initialYaw ?? raw.heading))
      ? Number(raw.defaultYawDeg ?? raw.initialYaw ?? raw.heading)
      : 0,
  };
}

function isGuessInSameZone(regionId, mapPos, trueNode) {
  if (!mapPos || !trueNode || regionId !== trueNode.region) return false;
  const zone = zoneById.get(trueNode.zoneId);
  if (zone?.bounds && zone.bounds.length === 4) {
    const [left, top, right, bottom] = zone.bounds;
    if (mapPos[0] >= left && mapPos[0] <= right && mapPos[1] >= top && mapPos[1] <= bottom) {
      return true;
    }
  }
  const dx = mapPos[0] - trueNode.mapPos[0];
  const dy = mapPos[1] - trueNode.mapPos[1];
  return Math.hypot(dx, dy) <= 0.055;
}

function mapPosToWorldYards(regionId, mapPos) {
  if (!mapPos) return null;
  const continent = getContinentConfig(regionId);
  const aspectY = 683 / 1024;
  return {
    x: roundToHundredth(mapPos[0] * continent.spanYards),
    y: roundToHundredth(mapPos[1] * continent.spanYards * aspectY),
  };
}

function continentMapPosToWorldOverview(regionId, mapPos) {
  const continent = getContinentConfig(regionId);
  const b = continent.worldBounds || [0.35, 0.35, 0.65, 0.65];
  return [
    b[0] + (b[2] - b[0]) * mapPos[0],
    b[1] + (b[3] - b[1]) * mapPos[1],
  ];
}

// ── Image & Mythic Silhouette Cache ────────────────────────────────────────

const imageCache = new Map();
const mythicSilhouetteCache = new Map();

function loadImage(src) {
  if (!src) return Promise.resolve(null);
  if (imageCache.has(src)) return imageCache.get(src);
  const promise = new Promise((resolve) => {
    const img = new Image();
    // Same-origin assets load cleanly; try anonymous CORS for cross-origin maps
    if (/^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => {
      // Retry without crossOrigin if CORS header is absent
      if (img.crossOrigin) {
        const retry = new Image();
        retry.onload = () => resolve(retry);
        retry.onerror = () => resolve(null);
        retry.src = src;
      } else {
        resolve(null);
      }
    };
    img.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

function buildMythicCanvas(regionId, img) {
  if (mythicSilhouetteCache.has(regionId)) return mythicSilhouetteCache.get(regionId);

  const w = 1024;
  const h = 683;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Deep obsidian ocean backdrop
  ctx.fillStyle = '#0e0c18';
  ctx.fillRect(0, 0, w, h);

  // Subtle astrolabe coordinate gridlines
  ctx.strokeStyle = 'rgba(121, 103, 143, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 128; x < w; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 114; y < h; y += 114) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  let silhouetteRendered = false;
  if (img && img.naturalWidth > 0) {
    try {
      const sampleW = 512;
      const sampleH = 342;
      const tmp = document.createElement('canvas');
      tmp.width = sampleW;
      tmp.height = sampleH;
      const tctx = tmp.getContext('2d');
      tctx.drawImage(img, 0, 0, sampleW, sampleH);
      const data = tctx.getImageData(0, 0, sampleW, sampleH);
      const px = data.data;

      // Sample corner color as ocean/parchment background reference
      const bgR = px[0];
      const bgG = px[1];
      const bgB = px[2];
      const mask = new Uint8Array(sampleW * sampleH);

      for (let i = 0; i < sampleW * sampleH; i += 1) {
        const idx = i * 4;
        const r = px[idx];
        const g = px[idx + 1];
        const b = px[idx + 2];
        const a = px[idx + 3];
        if (a < 30) continue;
        // Distinguish warm/terrestrial landmass from ocean blues/background
        const distBg = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
        const isBlueOcean = b > r + 14 && b > g + 4 && r < 110;
        const isDarkFrame = r < 24 && g < 22 && b < 32;
        if (!isBlueOcean && !isDarkFrame && distBg > 36) {
          mask[i] = 1;
        }
      }

      const out = tctx.createImageData(sampleW, sampleH);
      const opx = out.data;
      for (let y = 0; y < sampleH; y += 1) {
        for (let x = 0; x < sampleW; x += 1) {
          const i = y * sampleW + x;
          const idx = i * 4;
          if (!mask[i]) {
            opx[idx + 3] = 0;
            continue;
          }
          const isEdge = x === 0 || y === 0 || x === sampleW - 1 || y === sampleH - 1
            || !mask[i - 1] || !mask[i + 1] || !mask[i - sampleW] || !mask[i + sampleW];
          if (isEdge) {
            // Crisp silver-violet coastal outline
            opx[idx] = 168;
            opx[idx + 1] = 148;
            opx[idx + 2] = 198;
            opx[idx + 3] = 235;
          } else {
            // Stark dark-parchment landmass fill
            opx[idx] = 38;
            opx[idx + 1] = 33;
            opx[idx + 2] = 52;
            opx[idx + 3] = 240;
          }
        }
      }
      tctx.putImageData(out, 0, 0);
      ctx.drawImage(tmp, 0, 0, w, h);
      silhouetteRendered = true;
    } catch {
      // Cross-origin image tainted canvas; fall back to zone silhouette hulls below.
    }
  }

  if (!silhouetteRendered) {
    const zones = zonesByRegion.get(regionId) || [];
    ctx.fillStyle = '#262135';
    ctx.strokeStyle = '#9d88bc';
    ctx.lineWidth = 2.2;
    for (const z of zones) {
      if (!z.bounds || z.kind === 'capital') continue;
      const [l, t, r, b] = z.bounds;
      const cx = ((l + r) / 2) * w;
      const cy = ((t + b) / 2) * h;
      const rx = Math.max(18, ((r - l) / 2) * w * 0.9);
      const ry = Math.max(18, ((b - t) / 2) * h * 0.9);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  mythicSilhouetteCache.set(regionId, canvas);
  return canvas;
}

// ── Interactive Map Canvas Engine (Guess, Reveal, Summary) ─────────────────

function findZoneAtMapPos(regionId, mapPos) {
  if (!mapPos) return null;
  const zones = zonesByRegion.get(regionId) || [];
  let best = null;
  let bestArea = Infinity;
  for (const z of zones) {
    if (!z.bounds || z.bounds.length !== 4) continue;
    const [l, t, r, b] = z.bounds;
    if (mapPos[0] >= l && mapPos[0] <= r && mapPos[1] >= t && mapPos[1] <= b) {
      const area = (r - l) * (b - t);
      if (area < bestArea) {
        bestArea = area;
        best = z;
      }
    }
  }
  if (best) return best;
  // Nearest zone anchor fallback within modest radius
  let nearest = null;
  let nearestDist = 0.085;
  for (const z of zones) {
    if (!z.anchor) continue;
    const d = Math.hypot(mapPos[0] - z.anchor[0], mapPos[1] - z.anchor[1]);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = z;
    }
  }
  return nearest;
}

export class InteractiveMapCanvas {
  constructor(canvas, { interactive = true, onPinPlaced = null, onHoverZone = null } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.interactive = interactive;
    this.onPinPlaced = onPinPlaced;
    this.onHoverZone = onHoverZone;

    this.regionId = 'eastern-kingdoms';
    this.isWorldOverview = false;
    this.difficulty = DIFFICULTIES.normal;
    this.image = null;
    this.mythicCanvas = null;
    this.regionRequest = 0;
    this.regionLoading = false;

    this.zoom = 1;
    this.panX = 0; // normalized offset in canvas space
    this.panY = 0;

    this.playerPin = null; // [u, v]
    this.truthPin = null; // [u, v]
    this.truthBullseye = false;
    this.rivalPins = []; // [{ mapPos, monogram, accent, shortName }]
    this.summaryArcs = []; // [{ roundIndex, playerPos, truthPos, bullseye, score }]
    this.arcProgress = 1;
    this.animRaf = 0;

    this.pointers = new Map();
    this.dragOrigin = null;
    this.didDrag = false;
    this.pinchStartDist = 0;
    this.pinchStartZoom = 1;

    this._bindEvents();
    this.resize();
  }

  _bindEvents() {
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.canvas);
      if (this.canvas.parentElement) {
        this._ro.observe(this.canvas.parentElement);
      }
    }

    if (!this.interactive) return;

    this.canvas.addEventListener('wheel', (e) => {
      if (!e.deltaY) return;
      e.preventDefault();
      const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 160 : 1;
      const dy = clamp(e.deltaY * scale, -160, 160);
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const factor = Math.exp(-dy * 0.002);
      this.zoomAt(px, py, factor);
    }, { passive: false });

    const preventGesture = (e) => e.preventDefault();
    this.canvas.addEventListener('gesturestart', preventGesture, { passive: false });
    this.canvas.addEventListener('gesturechange', preventGesture, { passive: false });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.regionLoading || e.button !== 0) return;
      try { this.canvas.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) {
        this.dragOrigin = { x: e.clientX, y: e.clientY, panX: this.panX, panY: this.panY };
        this.didDrag = false;
      } else if (this.pointers.size === 2) {
        const pts = [...this.pointers.values()];
        this.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        this.pinchStartZoom = this.zoom;
        this.didDrag = true;
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) {
        if (this.onHoverZone && !this.isWorldOverview && this.difficulty.showLabels) {
          const rect = this.canvas.getBoundingClientRect();
          const uv = this.screenToMap(e.clientX - rect.left, e.clientY - rect.top);
          const hovered = uv ? findZoneAtMapPos(this.regionId, uv) : null;
          this.onHoverZone(hovered);
        }
        return;
      }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.pointers.size === 2) {
        const pts = [...this.pointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const rect = this.canvas.getBoundingClientRect();
        const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
        const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
        const targetZoom = clamp(this.pinchStartZoom * (dist / this.pinchStartDist), 1, 7.5);
        this.zoomAt(midX, midY, targetZoom / this.zoom);
        return;
      }

      if (this.dragOrigin) {
        const dx = e.clientX - this.dragOrigin.x;
        const dy = e.clientY - this.dragOrigin.y;
        if (Math.hypot(dx, dy) > 6) this.didDrag = true;
        if (this.didDrag) {
          this.panX = this.dragOrigin.panX + dx;
          this.panY = this.dragOrigin.panY + dy;
          this._clampPan();
          this.render();
        }
      }
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.onHoverZone?.(null);
    });

    const endPointer = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      const wasSingleTap = e.type === 'pointerup' && this.pointers.size === 1 && !this.didDrag && this.dragOrigin;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size === 0) {
        if (wasSingleTap && this.onPinPlaced) {
          const rect = this.canvas.getBoundingClientRect();
          const uv = this.screenToMap(e.clientX - rect.left, e.clientY - rect.top);
          if (uv) {
            this.playerPin = uv;
            this.render();
            this.onPinPlaced(this.regionId, uv);
          }
        }
        this.dragOrigin = null;
      }
    };

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);
    this.canvas.addEventListener('lostpointercapture', endPointer);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.cssWidth = rect.width || 360;
    this.cssHeight = rect.height || 240;
    this.dpr = dpr;
    this._clampPan();
    this.render();
  }

  async setRegion(regionId, { worldOverview = false, difficulty = DIFFICULTIES.normal, keepView = false } = {}) {
    const request = ++this.regionRequest;
    this.regionLoading = true;
    this.pointers.clear();
    this.dragOrigin = null;
    this.onHoverZone?.(null);
    this.regionId = regionId;
    this.isWorldOverview = worldOverview;
    this.difficulty = difficulty;
    if (!keepView) {
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
    }
    const src = worldOverview ? retailWorldImage : getContinentConfig(regionId).image;
    this.render();
    const image = await loadImage(src);
    if (request !== this.regionRequest) return false;
    this.regionLoading = false;
    this.image = image;
    if (!worldOverview && !difficulty.showTerrain) {
      this.mythicCanvas = buildMythicCanvas(regionId, this.image);
    } else {
      this.mythicCanvas = null;
    }
    this.render();
    return true;
  }

  _getBaseRect() {
    const w = this.cssWidth || 360;
    const h = this.cssHeight || 240;
    const imgW = this.image?.naturalWidth || 1024;
    const imgH = this.image?.naturalHeight || 683;
    const imgRatio = imgW / imgH;
    const viewRatio = w / h;
    let baseW;
    let baseH;
    if (viewRatio > imgRatio) {
      baseH = h;
      baseW = h * imgRatio;
    } else {
      baseW = w;
      baseH = w / imgRatio;
    }
    const drawW = baseW * this.zoom;
    const drawH = baseH * this.zoom;
    const ox = (w - drawW) / 2 + this.panX;
    const oy = (h - drawH) / 2 + this.panY;
    return { ox, oy, drawW, drawH, baseW, baseH };
  }

  _clampPan() {
    const w = this.cssWidth || 360;
    const h = this.cssHeight || 240;
    const imgW = this.image?.naturalWidth || 1024;
    const imgH = this.image?.naturalHeight || 683;
    const imgRatio = imgW / imgH;
    const viewRatio = w / h;
    const baseW = viewRatio > imgRatio ? h * imgRatio : w;
    const baseH = viewRatio > imgRatio ? h : w / imgRatio;
    const maxPanX = Math.max(0, (baseW * this.zoom - w) / 2 + 40);
    const maxPanY = Math.max(0, (baseH * this.zoom - h) / 2 + 40);
    this.panX = clamp(this.panX, -maxPanX, maxPanX);
    this.panY = clamp(this.panY, -maxPanY, maxPanY);
  }

  mapToScreen(u, v) {
    const { ox, oy, drawW, drawH } = this._getBaseRect();
    return [ox + u * drawW, oy + v * drawH];
  }

  screenToMap(px, py) {
    const { ox, oy, drawW, drawH } = this._getBaseRect();
    const u = (px - ox) / drawW;
    const v = (py - oy) / drawH;
    if (u < -0.02 || u > 1.02 || v < -0.02 || v > 1.02) return null;
    return [clamp(u, 0.005, 0.995), clamp(v, 0.005, 0.995)];
  }

  zoomAt(px, py, factor) {
    const prevZoom = this.zoom;
    const nextZoom = clamp(prevZoom * factor, 1, 7.5);
    if (Math.abs(nextZoom - prevZoom) < 0.001) return;
    const uv = this.screenToMap(px, py);
    this.zoom = nextZoom;
    if (uv) {
      const { ox, oy, drawW, drawH } = this._getBaseRect();
      const nx = ox + uv[0] * drawW;
      const ny = oy + uv[1] * drawH;
      this.panX += px - nx;
      this.panY += py - ny;
    }
    this._clampPan();
    this.render();
  }

  zoomBy(factor) {
    this.zoomAt((this.cssWidth || 360) / 2, (this.cssHeight || 240) / 2, factor);
  }

  resetView() {
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.render();
  }

  fitPoints(points) {
    const valid = points.filter(p => Array.isArray(p) && p.length === 2);
    if (!valid.length) {
      this.resetView();
      return;
    }
    let minU = 1;
    let maxU = 0;
    let minV = 1;
    let maxV = 0;
    for (const [u, v] of valid) {
      minU = Math.min(minU, u);
      maxU = Math.max(maxU, u);
      minV = Math.min(minV, v);
      maxV = Math.max(maxV, v);
    }
    const spanU = Math.max(0.14, maxU - minU);
    const spanV = Math.max(0.14, maxV - minV);
    const targetZoom = clamp(Math.min(0.68 / spanU, 0.68 / spanV), 1, 3.6);
    this.zoom = targetZoom;
    const centerU = (minU + maxU) / 2;
    const centerV = (minV + maxV) / 2;
    const { drawW, drawH } = this._getBaseRect();
    this.panX = (0.5 - centerU) * drawW;
    this.panY = (0.5 - centerV) * drawH;
    this._clampPan();
    this.render();
  }

  animateArc(durationMs = 720) {
    cancelAnimationFrame(this.animRaf);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      this.arcProgress = 1;
      this.render();
      return;
    }
    const start = performance.now();
    this.arcProgress = 0;
    const tick = (now) => {
      const t = clamp((now - start) / durationMs, 0, 1);
      // Cubic ease-out
      this.arcProgress = 1 - Math.pow(1 - t, 3);
      this.render();
      if (t < 1) this.animRaf = requestAnimationFrame(tick);
    };
    this.animRaf = requestAnimationFrame(tick);
  }

  render() {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.cssWidth || 360;
    const h = this.cssHeight || 240;
    const dpr = this.dpr || 1;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#0c0a15';
    ctx.fillRect(0, 0, w, h);
    if (this.regionLoading) {
      ctx.fillStyle = '#eee8f7';
      ctx.font = '14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Loading map…', w / 2, h / 2);
      ctx.restore();
      return;
    }

    const { ox, oy, drawW, drawH } = this._getBaseRect();

    // 1. Base continent / world chart or Mythic dark-parchment silhouette
    if (!this.isWorldOverview && !this.difficulty.showTerrain && this.mythicCanvas) {
      ctx.drawImage(this.mythicCanvas, ox, oy, drawW, drawH);
    } else if (this.image) {
      ctx.drawImage(this.image, ox, oy, drawW, drawH);
      // Subtle observatory atmospheric tint for crisp pin readability
      ctx.fillStyle = 'rgba(12, 10, 22, 0.14)';
      ctx.fillRect(ox, oy, drawW, drawH);
    }

    // 2. Normal mode zone labels with screen-space collision culling (zero overlap)
    if (!this.isWorldOverview && this.difficulty.showLabels && !this.truthPin && this.summaryArcs.length === 0) {
      const zones = zonesByRegion.get(this.regionId) || [];
      const fontSize = clamp(Math.round(9.5 + Math.min(this.zoom, 3.5) * 0.9), 9.5, 13);
      ctx.font = `600 ${fontSize}px "DM Sans", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Prioritize capitals (when zoomed >= 1.2x) and larger regions first
      const sorted = [...zones].sort((a, b) => {
        const aCap = a.kind === 'capital' ? 1 : 0;
        const bCap = b.kind === 'capital' ? 1 : 0;
        if (this.zoom >= 1.25 && aCap !== bCap) return bCap - aCap;
        const areaA = a.bounds ? (a.bounds[2] - a.bounds[0]) * (a.bounds[3] - a.bounds[1]) : 0;
        const areaB = b.bounds ? (b.bounds[2] - b.bounds[0]) * (b.bounds[3] - b.bounds[1]) : 0;
        return areaB - areaA;
      });

      const placedBoxes = [];
      const padX = this.zoom < 1.3 ? 10 : 6;
      const padY = this.zoom < 1.3 ? 6 : 4;
      const labelH = fontSize + 4;

      for (const z of sorted) {
        if (!z.anchor) continue;
        if (z.kind === 'capital' && this.zoom < 1.25) continue;
        const [sx, sy] = this.mapToScreen(z.anchor[0], z.anchor[1]);
        if (sx < 14 || sx > w - 14 || sy < 12 || sy > h - 12) continue;

        const textW = ctx.measureText(z.name).width;
        const box = [
          sx - textW / 2 - padX,
          sy - labelH / 2 - padY,
          sx + textW / 2 + padX,
          sy + labelH / 2 + padY,
        ];
        let collides = false;
        for (const p of placedBoxes) {
          if (box[0] < p[2] && box[2] > p[0] && box[1] < p[3] && box[3] > p[1]) {
            collides = true;
            break;
          }
        }
        if (collides) continue;
        placedBoxes.push(box);

        ctx.lineWidth = 3.2;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(10, 8, 18, 0.92)';
        ctx.strokeText(z.name, sx, sy);
        ctx.fillStyle = z.kind === 'capital' ? '#ffe5b8' : '#eee8f7';
        ctx.fillText(z.name, sx, sy);
      }
    }

    // 3. Summary multi-round geodesic arcs
    for (const arc of this.summaryArcs) {
      if (arc.playerPos && arc.truthPos) {
        this._drawGeodesicArc(arc.playerPos, arc.truthPos, this.arcProgress, '#c9a6ff', '#efc98e');
        this._drawPlayerPin(arc.playerPos, String(arc.roundIndex + 1));
      }
      if (arc.truthPos) {
        this._drawTruthFlag(arc.truthPos, arc.bullseye, String(arc.roundIndex + 1));
      }
    }

    // 4. Reveal rival pins & connecting dotted lines
    for (const rival of this.rivalPins) {
      if (!rival.mapPos) continue;
      if (this.truthPin) {
        this._drawRivalLine(rival.mapPos, this.truthPin, rival.accent);
      }
      this._drawRivalPin(rival.mapPos, rival.monogram, rival.accent);
    }

    // 5. Reveal geodesic arc from player pin to true site
    if (this.playerPin && this.truthPin) {
      this._drawGeodesicArc(this.playerPin, this.truthPin, this.arcProgress, '#c9a6ff', '#efc98e');
    }

    // 6. Player Pin & True Location Flag
    if (this.playerPin) {
      this._drawPlayerPin(this.playerPin);
    }
    if (this.truthPin) {
      this._drawTruthFlag(this.truthPin, this.truthBullseye);
    }

    ctx.restore();
  }

  _drawGeodesicArc(fromUV, toUV, progress, startColor, endColor) {
    const ctx = this.ctx;
    const [x1, y1] = this.mapToScreen(fromUV[0], fromUV[1]);
    const [x2, y2] = this.mapToScreen(toUV[0], toUV[1]);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 2) return;

    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    const lift = Math.min(72, dist * 0.24);
    const nx = -dy / dist;
    const ny = dx / dist;
    const cx = midX + nx * lift * (ny < 0 ? 1 : -1);
    const cy = midY - Math.abs(ny) * lift * 0.4 - lift * 0.65;

    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, startColor);
    grad.addColorStop(1, endColor);

    const steps = 40;
    const limit = Math.max(1, Math.round(steps * progress));

    // Outer glow
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= limit; i += 1) {
      const t = i / steps;
      const omt = 1 - t;
      const px = omt * omt * x1 + 2 * omt * t * cx + t * t * x2;
      const py = omt * omt * y1 + 2 * omt * t * cy + t * t * y2;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(201, 166, 255, 0.35)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.restore();
  }

  _drawRivalLine(fromUV, toUV, accent) {
    const ctx = this.ctx;
    const [x1, y1] = this.mapToScreen(fromUV[0], fromUV[1]);
    const [x2, y2] = this.mapToScreen(toUV[0], toUV[1]);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 4]);
    ctx.stroke();
    ctx.restore();
  }

  _drawPlayerPin(uv, badge = '') {
    const ctx = this.ctx;
    const [x, y] = this.mapToScreen(uv[0], uv[1]);
    ctx.save();
    // Violet observatory halo
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(201, 166, 255, 0.28)';
    ctx.fill();

    // Teardrop beacon
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x - 9, y - 9, x - 9, y - 22, x, y - 22);
    ctx.bezierCurveTo(x + 9, y - 22, x + 9, y - 9, x, y);
    ctx.fillStyle = '#7042a0';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#eee8f7';
    ctx.stroke();

    // Inner dot or round number
    if (badge) {
      ctx.font = '700 10px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(badge, x, y - 14);
    } else {
      ctx.beginPath();
      ctx.arc(x, y - 14, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#f6eeff';
      ctx.fill();
    }
    ctx.restore();
  }

  _drawTruthFlag(uv, isBullseye = false, badge = '') {
    const ctx = this.ctx;
    const [x, y] = this.mapToScreen(uv[0], uv[1]);
    ctx.save();

    // Target concentric rings
    ctx.beginPath();
    ctx.arc(x, y, isBullseye ? 20 : 12, 0, Math.PI * 2);
    ctx.fillStyle = isBullseye ? 'rgba(239, 201, 142, 0.28)' : 'rgba(239, 201, 142, 0.18)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#efc98e';
    ctx.stroke();

    // Flag pole
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 24);
    ctx.strokeStyle = '#ffe5b8';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Pennant
    ctx.beginPath();
    ctx.moveTo(x, y - 24);
    ctx.lineTo(x + 15, y - 19);
    ctx.lineTo(x, y - 13);
    ctx.closePath();
    ctx.fillStyle = '#efc98e';
    ctx.fill();

    // Ground anchor jewel
    ctx.beginPath();
    ctx.arc(x, y, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe5b8';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#10101a';
    ctx.stroke();

    if (badge) {
      ctx.font = '700 10px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#10101a';
      ctx.fillText(badge, x + 5, y - 18.5);
    }
    ctx.restore();
  }

  _drawRivalPin(uv, monogram, accent) {
    const ctx = this.ctx;
    const [x, y] = this.mapToScreen(uv[0], uv[1]);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#181524';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = accent;
    ctx.stroke();

    ctx.font = '700 8.5px "Cinzel", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#eee8f7';
    ctx.fillText(monogram, x, y + 0.5);
    ctx.restore();
  }

  destroy() {
    cancelAnimationFrame(this.animRaf);
    this._ro?.disconnect();
  }
}

// ── Fallback 2D Equirectangular Stage (if WebGL/Three.js unavailable) ──────

function createFallbackPanoStage(host, { allowZoom = true, onHeadingChange } = {}) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;';
  host.replaceChildren(canvas);
  const ctx = canvas.getContext('2d');

  let sourceCanvas = null;
  let yaw = 0; // degrees 0..360
  let pitch = 0; // -45..45
  let fov = 75;
  let zoomAllowed = allowZoom;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  function render() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.fillStyle = '#0c0a18';
    ctx.fillRect(0, 0, w, h);

    if (sourceCanvas) {
      const sw = sourceCanvas.width || sourceCanvas.naturalWidth || 1024;
      const sh = sourceCanvas.height || sourceCanvas.naturalHeight || 512;
      const scale = (h / sh) * (90 / fov) * 1.45;
      const drawW = sw * scale;
      const drawH = sh * scale;
      const normYaw = ((yaw % 360) + 360) % 360;
      const offsetX = -(normYaw / 360) * drawW;
      const offsetY = (h - drawH) / 2 + (pitch / 90) * drawH * 0.45;
      for (let x = offsetX - drawW; x < w + drawW; x += drawW) {
        ctx.drawImage(sourceCanvas, x, offsetY, drawW, drawH);
      }
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    try { canvas.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    yaw = ((yaw - dx * 0.26) % 360 + 360) % 360;
    pitch = clamp(pitch + dy * 0.22, -45, 45);
    onHeadingChange?.(yaw);
    render();
  });

  const endDrag = () => { dragging = false; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('wheel', (e) => {
    if (!zoomAllowed || !e.deltaY) return;
    e.preventDefault();
    const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 160 : 1;
    const dy = clamp(e.deltaY * scale, -140, 140);
    fov = clamp(fov + dy * 0.045, 36, 95);
    render();
  }, { passive: false });
  const preventGesture = (e) => e.preventDefault();
  canvas.addEventListener('gesturestart', preventGesture, { passive: false });
  canvas.addEventListener('gesturechange', preventGesture, { passive: false });

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(render) : null;
  ro?.observe(canvas);

  return {
    async loadNode(node) {
      yaw = ((node?.initialYaw || 0) % 360 + 360) % 360;
      pitch = 0;
      fov = 75;
      onHeadingChange?.(yaw);
      if (node?.panorama) {
        const img = await loadImage(node.panorama);
        if (img) {
          sourceCanvas = img;
          render();
          return;
        }
      }
      sourceCanvas = typeof buildProceduralPanoramaCanvas === 'function'
        ? buildProceduralPanoramaCanvas(node)
        : null;
      render();
    },
    setAllowZoom(val) { zoomAllowed = Boolean(val); },
    getHeading() { return yaw; },
    resize: render,
    destroy() { ro?.disconnect(); host.replaceChildren(); },
  };
}

// ── VoiceOver Announcement Dedup ──────────────────────────────────────────

let lastLiveAnnouncement = '';

// ── Main WoWGuesser Controller ─────────────────────────────────────────────

function initWoWGuesser() {
  const shell = document.querySelector('[data-play-shell]');
  if (!shell) return;

  const qs = (sel) => shell.querySelector(sel);
  const qsa = (sel) => [...shell.querySelectorAll(sel)];

  const sound = createSoundEngine();
  let stats = loadStats();
  sound.setEnabled(stats.soundEnabled !== false);

  const origin = window.location.origin || shell.dataset.productionOrigin || 'https://wowcosmos.com';
  const playPath = shell.dataset.playPath || '/wowguesser/';

  // Elements
  const screens = {
    lobby: qs('[data-play-screen="lobby"]'),
    play: qs('[data-play-screen="play"]'),
    reveal: qs('[data-play-screen="reveal"]'),
    summary: qs('[data-play-screen="summary"]'),
  };

  const els = {
    challengeBanner: qs('[data-challenge-banner]'),
    challengeHeadline: qs('[data-challenge-headline]'),
    challengeMeta: qs('[data-challenge-meta]'),
    challengeAccept: qs('[data-challenge-accept]'),
    challengeDismiss: qs('[data-challenge-dismiss]'),
    catalogPill: qs('[data-catalog-pill]'),
    dailyNumber: qs('[data-daily-number]'),
    dailyCountdown: qs('[data-daily-countdown]'),
    dailyStreak: qs('[data-daily-streak]'),
    dailyStatus: qs('[data-daily-status]'),
    streakBest: qs('[data-streak-best]'),
    rivalsPreview: qs('[data-rivals-preview]'),
    poolSection: qs('[data-pool-section]'),
    poolNote: qs('[data-pool-note]'),
    startBtns: qsa('[data-start-game]'),
    startCtaLabels: qsa('[data-start-cta-label]'),
    statBest: qs('[data-stat-best]'),
    statAvg: qs('[data-stat-avg]'),
    statStreak: qs('[data-stat-streak]'),
    statBullseyes: qs('[data-stat-bullseyes]'),

    panoHost: qs('[data-pano-canvas-host]'),
    panoLoading: qs('[data-pano-loading]'),
    panoHint: qs('[data-pano-hint]'),
    compassStrip: qs('[data-compass-strip]'),
    compassDeg: qs('[data-compass-deg]'),
    hudRound: qs('[data-hud-round]'),
    hudDifficulty: qs('[data-hud-difficulty]'),
    hudMode: qs('[data-hud-mode]'),
    hudScore: qs('[data-hud-score]'),
    timerRing: qs('[data-timer-ring]'),
    timerArc: qs('[data-timer-progress]'),
    timerText: qs('[data-timer-text]'),
    gyroToggle: qs('[data-gyro-toggle]'),
    soundToggle: qs('[data-sound-toggle]'),
    quitBtn: qs('[data-quit-game]'),

    mobileMapOpen: qs('[data-mobile-map-open]'),
    mobileMapLabel: qs('[data-mobile-map-label]'),
    mobilePinBadge: qs('[data-mobile-pin-badge]'),
    sheetBackdrop: qs('[data-map-sheet-backdrop]'),
    mapPanel: qs('[data-guess-map-panel]'),
    mobileMapClose: qs('[data-mobile-map-close]'),
    continentPills: qs('[data-continent-pills]'),
    mapZoomIn: qs('[data-map-zoom-in]'),
    mapZoomOut: qs('[data-map-zoom-out]'),
    mapZoomReset: qs('[data-map-zoom-reset]'),
    mapPinToggle: qs('[data-map-pin-toggle]'),
    guessMapCanvas: qs('[data-guess-map-canvas]'),
    mapDifficultyHint: qs('[data-map-difficulty-hint]'),
    mapHoverZone: qs('[data-map-hover-zone]'),
    guessStatus: qs('[data-guess-status]'),
    submitBtn: qs('[data-submit-guess]'),
    submitLabel: qs('[data-submit-label]'),

    revealMapCanvas: qs('[data-reveal-map-canvas]'),
    revealRoundTag: qs('[data-reveal-round-tag]'),
    revealTierBadge: qs('[data-reveal-tier-badge]'),
    revealDistance: qs('[data-reveal-distance]'),
    revealScore: qs('[data-reveal-score]'),
    revealMax: qs('[data-reveal-max]'),
    revealBar: qs('[data-reveal-bar]'),
    revealZone: qs('[data-reveal-zone]'),
    revealPlace: qs('[data-reveal-place]'),
    revealLore: qs('[data-reveal-lore]'),
    revealRivalsWrap: qs('[data-reveal-rivals]'),
    revealRivalsList: qs('[data-reveal-rivals-list]'),
    legendRivals: qs('[data-legend-rivals]'),
    revealSvLink: qs('[data-reveal-sv-link]'),
    nextRoundBtn: qs('[data-next-round]'),
    nextRoundLabel: qs('[data-next-round-label]'),

    summaryMeta: qs('[data-summary-meta]'),
    summaryRank: qs('[data-summary-rank]'),
    summaryScore: qs('[data-summary-score]'),
    summaryMax: qs('[data-summary-max]'),
    summaryVerdict: qs('[data-summary-challenge-verdict]'),
    summaryContinentPills: qs('[data-summary-continent-pills]'),
    summaryMapCanvas: qs('[data-summary-map-canvas]'),
    summaryRounds: qs('[data-summary-rounds]'),
    summaryLeaderboard: qs('[data-summary-leaderboard]'),
    summaryLeaderboardList: qs('[data-summary-leaderboard-list]'),
    copyResultsBtn: qs('[data-copy-results]'),
    copyResultsStatus: qs('[data-copy-results-status]'),
    copyChallengeBtn: qs('[data-copy-challenge]'),
    copyChallengeStatus: qs('[data-copy-challenge-status]'),
    socialSharePlatformLinks: qsa('[data-social-share] [data-share-platform]'),
    socialShareDiscordBtn: qs('[data-social-share] [data-share-discord]'),
    socialShareNativeBtn: qs('[data-social-share] [data-share-native]'),
    socialShareStatus: qs('[data-social-share-status]'),
    playAgainBtn: qs('[data-play-again]'),

    quitDialog: qs('[data-quit-dialog]'),
    quitCancel: qs('[data-quit-cancel]'),
    quitConfirm: qs('[data-quit-confirm]'),

    toast: qs('[data-play-toast]'),
    toastText: qs('[data-play-toast-text]'),
    announcer: qs('[data-play-announcer]'),
  };

  // State
  const initialCatalog = (Array.isArray(FALLBACK_STREETVIEW_CATALOG) && FALLBACK_STREETVIEW_CATALOG.length > 0
    ? FALLBACK_STREETVIEW_CATALOG
    : FALLBACK_NODES).map(normalizeNode);
  const state = {
    view: 'lobby',
    catalog: initialCatalog,
    catalogLoaded: false,
    mode: 'classic', // 'classic' | 'daily' | 'streak'
    opponents: 'rivals', // 'rivals' | 'solo'
    difficulty: 'normal',
    pool: 'all',
    incomingChallenge: null,

    // Active Match State
    matchSeed: 1,
    dailyNum: null,
    dailyDateKey: null,
    matchChallenge: null,
    matchCatalog: [],
    matchNodes: [],
    roundSequence: 0,
    roundReady: false,
    roundIndex: 0,
    rounds: [],
    runningScore: 0,
    runningMax: 0,
    activeRegion: 'eastern-kingdoms',
    currentPin: null, // { region, mapPos }
    timeRemaining: 45,
    timerInterval: 0,
    lastTickSec: -1,
    gyroEnabled: false,
    headingDeg: 0,
    headingRaf: 0,
    scoreCounterRaf: 0,
    lbTab: 'rivals', // 'rivals' | 'daily' | 'alltime'
    lastSummaryContext: null,
  };

  let panoStage = null;
  let panoStageAllowZoom = null;
  let panoStageKind = null;
  let live3dModPromise = null;
  let toastTimer = 0;

  function disposePanoStage() {
    if (!panoStage) return;
    try {
      panoStage.dispose?.();
      panoStage.destroy?.();
    } catch {
      // Ignore cleanup errors
    }
    panoStage = null;
    panoStageAllowZoom = null;
    panoStageKind = null;
    state.gyroEnabled = false;
    els.gyroToggle?.setAttribute('aria-pressed', 'false');
  }

  // Initialize Map Canvas Controllers
  const guessMap = new InteractiveMapCanvas(els.guessMapCanvas, {
    interactive: true,
    onPinPlaced: (regionId, mapPos) => {
      state.currentPin = { region: regionId, mapPos };
      sound.pin();
      updateGuessActionState();
    },
    onHoverZone: (zone) => {
      if (!els.mapHoverZone) return;
      if (zone && (DIFFICULTIES[state.difficulty]?.showLabels ?? true)) {
        els.mapHoverZone.textContent = zone.name;
        els.mapHoverZone.hidden = false;
      } else {
        els.mapHoverZone.hidden = true;
      }
    },
  });

  const revealMap = new InteractiveMapCanvas(els.revealMapCanvas, { interactive: true });
  const summaryMap = new InteractiveMapCanvas(els.summaryMapCanvas, { interactive: true });

  // ── Notifications & Live Announcements ───────────────────────────────────

  function announce(message) {
    let msg = String(message || '').trim();
    if (!msg) return;
    if (typeof document.ariaNotify === 'function') {
      try {
        document.ariaNotify(msg);
        return;
      } catch {
        // Fall back to live region
      }
    }
    if (msg === lastLiveAnnouncement) msg += '\u00A0';
    lastLiveAnnouncement = msg;
    if (els.announcer) {
      els.announcer.textContent = '';
      requestAnimationFrame(() => {
        els.announcer.textContent = msg;
      });
    }
  }

  function showToast(message, durationMs = 3400) {
    if (!els.toast || !els.toastText) return;
    clearTimeout(toastTimer);
    els.toastText.textContent = message;
    announce(message);

    try {
      if (typeof els.toast.showPopover === 'function') {
        if (!els.toast.matches(':popover-open')) els.toast.showPopover();
      } else {
        els.toast.classList.add(':popover-open');
      }
    } catch {
      els.toast.classList.add(':popover-open');
    }

    const scheduleHide = () => {
      clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        // Pause auto-dismiss if user focus is inside the toast
        if (els.toast.contains(document.activeElement)) {
          scheduleHide();
          return;
        }
        try {
          if (typeof els.toast.hidePopover === 'function' && els.toast.matches(':popover-open')) {
            els.toast.hidePopover();
          } else {
            els.toast.classList.remove(':popover-open');
          }
        } catch {
          els.toast.classList.remove(':popover-open');
        }
      }, durationMs);
    };
    scheduleHide();
  }

  // ── Compass Rendering ────────────────────────────────────────────────────

  const COMPASS_LABELS = [
    'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW',
    'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW',
    'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW',
  ];

  function initCompassStrip() {
    if (!els.compassStrip) return;
    els.compassStrip.innerHTML = COMPASS_LABELS.map((label) => {
      const isCard = label.length === 1;
      return `<span class="play-compass-tick${isCard ? ' play-compass-tick--cardinal' : ''}">${label}</span>`;
    }).join('');
    updateCompass(0);
  }

  function cardinalFromDeg(deg) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return dirs[Math.round(deg / 45) % 8];
  }

  function updateCompass(rawDeg) {
    const deg = ((Number(rawDeg) || 0) % 360 + 360) % 360;
    state.headingDeg = deg;
    // 8 ticks per 360deg, 40px each = 320px per revolution. Center on middle revolution (index 8 = 320px).
    const pxPerDeg = 320 / 360;
    const offset = -(320 + deg * pxPerDeg) - 20;
    if (els.compassStrip) {
      els.compassStrip.style.transform = `translateX(${offset.toFixed(1)}px)`;
    }
    if (els.compassDeg) {
      els.compassDeg.textContent = `${Math.round(deg)}° ${cardinalFromDeg(deg)}`;
    }
  }

  // ── View Switching ───────────────────────────────────────────────────────

  function setView(nextView) {
    state.view = nextView;
    if (nextView !== 'summary') state.lastSummaryContext = null;
    shell.dataset.view = nextView;
    document.body.dataset.playLocked = (nextView === 'play' || nextView === 'reveal') ? 'true' : 'false';
    for (const [name, node] of Object.entries(screens)) {
      if (node) node.hidden = name !== nextView;
    }
    if (nextView === 'lobby' || nextView === 'summary') {
      disposePanoStage();
    }
    if (nextView === 'play') {
      requestAnimationFrame(() => {
        guessMap.resize();
        panoStage?.resize?.();
      });
    } else if (nextView === 'reveal') {
      requestAnimationFrame(() => revealMap.resize());
    } else if (nextView === 'summary') {
      requestAnimationFrame(() => summaryMap.resize());
    }
  }

  // ── Lobby UI & Stats Sync ────────────────────────────────────────────────

  function renderLobbyStats() {
    const avg = stats.matchesPlayed > 0 ? stats.totalScoreSum / stats.matchesPlayed : 0;
    if (els.statBest) els.statBest.textContent = roundToHundredth(stats.bestScore).toFixed(2);
    if (els.statAvg) els.statAvg.textContent = roundToHundredth(avg).toFixed(2);
    if (els.statStreak) els.statStreak.textContent = String(stats.dailyStreak || 0);
    if (els.statBullseyes) els.statBullseyes.textContent = String(stats.bullseyes || 0);
    if (els.streakBest) els.streakBest.textContent = `Best: ${stats.bestStreak || 0}`;

    const todayKey = utcDateKey(new Date());
    const dailyNum = dailyNumberForDate(new Date());
    if (els.dailyNumber) els.dailyNumber.textContent = `#${dailyNum}`;
    if (els.dailyStreak) els.dailyStreak.textContent = `${stats.dailyStreak || 0}d streak`;
    const todayRecord = stats.dailyCompletions?.[todayKey];
    if (els.dailyStatus) {
      if (todayRecord) {
        els.dailyStatus.hidden = false;
        els.dailyStatus.textContent = `Completed · ${Number(todayRecord.score).toFixed(2)}`;
      } else {
        els.dailyStatus.hidden = true;
      }
    }
  }

  function syncLobbyControls() {
    qsa('[data-mode-select]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.modeSelect === state.mode ? 'true' : 'false');
    });
    qsa('[data-opponent-select]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.opponentSelect === state.opponents ? 'true' : 'false');
    });
    if (els.rivalsPreview) {
      els.rivalsPreview.dataset.dimmed = state.opponents === 'solo' ? 'true' : 'false';
    }
    qsa('[data-difficulty-select]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.difficultySelect === state.difficulty ? 'true' : 'false');
    });

    const lockPool = state.mode === 'daily';
    if (els.poolSection) els.poolSection.dataset.locked = lockPool ? 'true' : 'false';
    if (els.poolNote) {
      els.poolNote.textContent = lockPool
        ? 'Daily Azeroth always draws from All of Azeroth for a global shared seed'
        : 'Choose all realms or focus on a specific expansion era';
    }
    qsa('[data-pool-select]').forEach((btn) => {
      const effectivePool = lockPool ? 'all' : state.pool;
      btn.setAttribute('aria-pressed', btn.dataset.poolSelect === effectivePool ? 'true' : 'false');
      btn.disabled = lockPool;
    });

    if (els.startCtaLabels.length > 0) {
      const ctaText = state.mode === 'daily'
        ? `Start Daily #${dailyNumberForDate(new Date())}`
        : state.mode === 'streak'
          ? 'Start Endless Streak'
          : 'Start Expedition';
      els.startCtaLabels.forEach((labelEl) => {
        labelEl.textContent = ctaText;
      });
    }

    if (els.soundToggle) {
      els.soundToggle.setAttribute('aria-pressed', sound.enabled ? 'true' : 'false');
      els.soundToggle.setAttribute('aria-label', sound.enabled ? 'Mute sound effects' : 'Unmute sound effects');
    }
  }

  function updateDailyCountdown() {
    if (els.dailyCountdown) {
      els.dailyCountdown.textContent = `Resets in ${formatCountdown(msUntilNextUtcMidnight(new Date()))}`;
    }
  }

  function checkIncomingChallenge() {
    const parsed = decodeChallengeParams(window.location.search);
    if (!parsed) return;
    state.incomingChallenge = parsed;
    if (!els.challengeBanner) return;

    const diffLabel = DIFFICULTIES[parsed.difficulty]?.label || 'Normal';
    const poolLabel = REGION_POOLS[parsed.pool]?.label || 'All of Azeroth';
    const challenger = parsed.rivalName || 'A fellow explorer';

    if (els.challengeHeadline) {
      els.challengeHeadline.textContent = Number.isFinite(parsed.rivalScore)
        ? `${challenger} scored ${parsed.rivalScore.toFixed(2)}${parsed.rivalMax ? ` / ${parsed.rivalMax.toFixed(2)}` : ''}. Can you beat them?`
        : `${challenger} sent you a WoWGuesser challenge.`;
    }
    if (els.challengeMeta) {
      els.challengeMeta.textContent = `${diffLabel} · ${poolLabel} · Seed #${parsed.seed}`;
    }
    els.challengeBanner.hidden = false;
  }

  // ── Panorama Stage Mounting ──────────────────────────────────────────────

  function createFlatPanoStage(allowZoom) {
    disposePanoStage();
    panoStageAllowZoom = allowZoom;
    panoStageKind = 'flat';
    panoStage = createFallbackPanoStage(els.panoHost, {
      allowZoom,
      onHeadingChange: (deg) => updateCompass(deg),
    });
    return panoStage;
  }

  function ensurePanoStage(allowZoom) {
    if (panoStage && (panoStageKind === 'pano' || panoStageKind === 'flat') && panoStageAllowZoom === allowZoom) return panoStage;
    if (panoStage) disposePanoStage();
    panoStageAllowZoom = allowZoom;
    panoStageKind = 'pano';
    try {
      const stage = createStandalonePanoStage(els.panoHost, {
        interactive: true,
        allowZoom,
        onYawChange: (deg) => updateCompass(deg),
        onHeadingChange: (deg) => updateCompass(deg),
      });
      if (stage && typeof stage === 'object') {
        panoStage = stage;
      } else {
        return createFlatPanoStage(allowZoom);
      }
    } catch {
      return createFlatPanoStage(allowZoom);
    }
    return panoStage;
  }

  async function ensureLive3DGuesserStage(allowZoom, isCurrent) {
    if (panoStage && panoStageKind === 'live3d') {
      panoStage.setAllowZoom?.(allowZoom);
      return panoStage;
    }
    if (panoStage) disposePanoStage();
    live3dModPromise ??= import('./streetview-3d-world.js');
    const mod = await live3dModPromise;
    if (!isCurrent()) return null;
    panoStageAllowZoom = allowZoom;
    panoStageKind = 'live3d';
    panoStage = mod.createLive3DWorldStage(els.panoHost, {
      allowMovement: false,
      allowZoom,
      onYawChange: (deg) => updateCompass(deg),
    });
    return panoStage;
  }

  function startHeadingSync() {
    cancelAnimationFrame(state.headingRaf);
    const sync = () => {
      if (state.view !== 'play') return;
      if (panoStage) {
        const ori = typeof panoStage.getOrientation === 'function' ? panoStage.getOrientation() : null;
        const deg = Number.isFinite(ori?.yawDeg)
          ? ori.yawDeg
          : typeof panoStage.getHeading === 'function'
            ? panoStage.getHeading()
            : null;
        if (Number.isFinite(deg)) updateCompass(deg);
      }
      state.headingRaf = requestAnimationFrame(sync);
    };
    state.headingRaf = requestAnimationFrame(sync);
  }

  async function loadPanoramaForNode(node, diff, isCurrent) {
    if (els.panoLoading) els.panoLoading.hidden = false;

    // For viewpoints without a pre-baked R2 panorama, stream real Blizzard CASC Live 3D
    // (stationary 360° look-around) instead of falling back to 2D procedural paintings!
    if (!node?.hasLivePano) {
      try {
        const liveStage = await ensureLive3DGuesserStage(diff.allowZoom, isCurrent);
        if (!liveStage || !isCurrent()) return;
        if (els.panoHint) {
          els.panoHint.textContent = diff.allowZoom
            ? 'Live 3D · Drag to look 360° · Scroll to zoom'
            : 'Live 3D · Drag to look 360° · Zoom locked (Mythic)';
        }
        const meta = resolveNodeCascMeta(node);
        if (meta) {
          if (Number.isFinite(node.initialYaw)) meta.headingDeg = node.initialYaw;
          const loaded = await liveStage.loadLocation(meta);
          if (!isCurrent()) return;
          if (loaded) {
            liveStage.resize?.();
            if (els.panoLoading) els.panoLoading.hidden = true;
            return;
          }
        }
      } catch {
        // Fall through to standard panorama stage if Live 3D fails
      }
    }

    if (!isCurrent()) return;
    const stage = ensurePanoStage(diff.allowZoom);

    stage.setAllowZoom?.(diff.allowZoom);
    stage.setZoomEnabled?.(diff.allowZoom);

    if (els.panoHint) {
      els.panoHint.textContent = diff.allowZoom
        ? 'Drag to look 360° · Scroll to zoom'
        : 'Drag to look 360° · Zoom locked (Mythic)';
    }

    try {
      if (typeof stage.loadNode === 'function') {
        const initPitch = Number.isFinite(Number(node.pitch)) ? Number(node.pitch) : -6;
        await stage.loadNode(node, { initialYawDeg: node.initialYaw, initialPitchDeg: initPitch });
      } else if (typeof stage.setNode === 'function') {
        await stage.setNode(node, { allowZoom: diff.allowZoom });
      } else if (typeof stage.loadPanorama === 'function') {
        const src = node.panorama || (typeof buildProceduralPanoramaCanvas === 'function' ? buildProceduralPanoramaCanvas(node) : null);
        await stage.loadPanorama(src, { allowZoom: diff.allowZoom, initialYaw: node.initialYaw });
      } else if (typeof stage.setTexture === 'function' && typeof buildProceduralPanoramaCanvas === 'function') {
        stage.setTexture(buildProceduralPanoramaCanvas(node));
      }
      if (isCurrent()) stage.resize?.();
    } catch {
      if (!isCurrent()) return;
      try {
        await createFlatPanoStage(diff.allowZoom).loadNode(node);
      } catch {
        showToast('Couldn’t load this panorama.');
      }
    } finally {
      if (isCurrent() && els.panoLoading) els.panoLoading.hidden = true;
    }
  }

  // ── Guessing Map Continent Selector & Controls ───────────────────────────

  function getActiveContinentsForPool() {
    const available = new Set([...state.matchCatalog, ...state.matchNodes].map(n => n.region));
    return [...new Set([...CONTINENT_ORDER, ...available])].filter(id => available.has(id));
  }

  function renderContinentPills() {
    const continents = getActiveContinentsForPool();
    if (!continents.includes(state.activeRegion)) {
      state.activeRegion = continents[0] || 'eastern-kingdoms';
    }
    if (!els.continentPills) return;
    els.continentPills.innerHTML = continents.map((id) => {
      const cfg = getContinentConfig(id);
      const selected = id === state.activeRegion;
      return `<button type="button" class="play-continent-pill" role="tab" aria-selected="${selected ? 'true' : 'false'}" data-continent-tab="${escapeHtml(id)}">${escapeHtml(cfg.shortName)}</button>`;
    }).join('');
  }

  async function selectGuessContinent(regionId) {
    state.activeRegion = regionId;
    qsa('[data-continent-tab]').forEach((btn) => {
      btn.setAttribute('aria-selected', btn.dataset.continentTab === regionId ? 'true' : 'false');
    });
    const diff = DIFFICULTIES[state.difficulty] || DIFFICULTIES.normal;
    // Show pin only if placed on this continent
    guessMap.playerPin = state.currentPin?.region === regionId ? state.currentPin.mapPos : null;
    guessMap.truthPin = null;
    guessMap.rivalPins = [];
    guessMap.summaryArcs = [];
    await guessMap.setRegion(regionId, { difficulty: diff });
  }

  function updateGuessActionState() {
    const hasPin = Boolean(state.currentPin);
    const showLabels = DIFFICULTIES[state.difficulty]?.showLabels ?? true;
    const pinnedZone = hasPin && showLabels
      ? findZoneAtMapPos(state.currentPin.region, state.currentPin.mapPos)
      : null;
    if (els.submitBtn) els.submitBtn.disabled = !hasPin || !state.roundReady;
    if (els.mobilePinBadge) els.mobilePinBadge.hidden = !hasPin;
    if (els.mobileMapLabel) {
      els.mobileMapLabel.textContent = hasPin
        ? `Pin: ${pinnedZone ? pinnedZone.name : getContinentConfig(state.currentPin.region).shortName} · Edit / Submit`
        : 'Open Map to Guess';
    }
    if (els.guessStatus) {
      if (hasPin) {
        const regionLabel = getContinentConfig(state.currentPin.region).shortName;
        els.guessStatus.textContent = pinnedZone
          ? `Pin: ${pinnedZone.name} · ${regionLabel}`
          : `Pin placed on ${getContinentConfig(state.currentPin.region).name}`;
      } else {
        els.guessStatus.textContent = 'Click anywhere on the map to drop your pin';
      }
    }
  }

  function setMobileSheetOpen(open) {
    const isOpen = Boolean(open);
    if (els.mapPanel) els.mapPanel.dataset.mobileOpen = isOpen ? 'true' : 'false';
    if (els.sheetBackdrop) els.sheetBackdrop.hidden = !isOpen;
    if (els.mobileMapOpen) els.mobileMapOpen.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (isOpen) {
      requestAnimationFrame(() => guessMap.resize());
    }
  }

  // ── Round Timer ──────────────────────────────────────────────────────────

  function stopRoundTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = 0;
    }
  }

  function updateTimerVisual(remaining, total) {
    const clamped = Math.max(0, remaining);
    const ratio = total > 0 ? clamped / total : 0;
    const offset = TIMER_CIRCUMFERENCE * (1 - ratio);
    if (els.timerArc) {
      els.timerArc.style.strokeDasharray = String(TIMER_CIRCUMFERENCE);
      els.timerArc.style.strokeDashoffset = String(offset);
    }
    const secCeil = Math.ceil(clamped);
    if (els.timerText) els.timerText.textContent = String(secCeil);
    if (els.timerRing) {
      els.timerRing.dataset.timerState = clamped <= 5 ? 'danger' : clamped <= 10 ? 'warn' : 'normal';
    }
    if (secCeil > 0 && secCeil <= 5 && secCeil !== state.lastTickSec) {
      state.lastTickSec = secCeil;
      sound.tick();
    }
  }

  function startRoundTimer(durationSec) {
    stopRoundTimer();
    const startMs = performance.now();
    const totalMs = durationSec * 1000;
    state.timeRemaining = durationSec;
    state.lastTickSec = -1;
    updateTimerVisual(durationSec, durationSec);

    state.timerInterval = window.setInterval(() => {
      const elapsed = performance.now() - startMs;
      const remSec = Math.max(0, (totalMs - elapsed) / 1000);
      state.timeRemaining = remSec;
      updateTimerVisual(remSec, durationSec);
      if (remSec <= 0) {
        stopRoundTimer();
        submitRoundGuess({ timedOut: true });
      }
    }, 80);
  }

  // ── Match Lifecycle ──────────────────────────────────────────────────────

  function getPlayableCatalogForPool(poolId, catalog) {
    const poolDef = REGION_POOLS[poolId] || REGION_POOLS.all;
    const eligible = poolDef.capitalsOnly ? catalog.filter(isCapitalOrLandmark)
      : poolDef.regions ? catalog.filter(node => poolDef.regions.includes(node.region)) : catalog;
    const liveNodes = eligible.filter(node => node.hasLivePano);
    return liveNodes.length >= Math.min(5, eligible.length) ? liveNodes : eligible;
  }

  let catalogReadyPromise = Promise.resolve();
  let startingMatch = false;

  async function startMatch({ challengeOverride = null } = {}) {
    if (startingMatch || (state.view !== 'lobby' && state.view !== 'summary')) return;
    startingMatch = true;
    els.startBtns.forEach(btn => { btn.disabled = true; });
    if (els.challengeAccept) els.challengeAccept.disabled = true;
    try {
      const mode = challengeOverride
        ? challengeOverride.mode === 'streak' ? 'streak' : 'classic'
        : state.mode;
      const pool = challengeOverride?.pool || (mode === 'daily' ? 'all' : state.pool);
      const difficulty = challengeOverride?.difficulty || state.difficulty;
      const now = new Date();
      const seed = challengeOverride?.seed ?? (mode === 'daily'
        ? dailySeedForDate(now) : hashSeed(`${now.getTime()}:${Math.random()}`));

      // Keep the roster and coordinates stable for a Daily or a seeded replay.
      // The manifest can still supply a better panorama for an existing node.
      const savedRounds = challengeOverride?.nodeIds;
      const stable = mode === 'daily' || mode === 'streak' || Boolean(challengeOverride && !savedRounds);
      if (!stable && !state.catalogLoaded) {
        await Promise.race([
          catalogReadyPromise,
          new Promise(resolve => setTimeout(resolve, savedRounds ? 4000 : 350)),
        ]);
      }
      if (challengeOverride && challengeOverride !== state.incomingChallenge) return;
      const catalog = stable ? initialCatalog : state.catalog;
      const playable = getPlayableCatalogForPool(pool, catalog);
      const roundCount = mode === 'streak' ? playable.length : Math.min(5, playable.length);
      const matchNodes = savedRounds
        ? savedRounds.map(id => {
          const bundled = initialCatalog.find(node => node.id === id);
          const current = state.catalog.find(node => node.id === id);
          return challengeOverride.mode === 'daily' ? bundled || current : current || bundled;
        })
        : selectMatchNodes(playable, { seed, count: roundCount, pool });
      if (!matchNodes.length || matchNodes.some(node => !node)) {
        showToast(savedRounds ? 'Couldn’t load this challenge’s locations. Try again.' : 'No locations are available for this pool.');
        return;
      }

      state.mode = mode;
      state.pool = pool;
      state.difficulty = difficulty;
      state.matchSeed = seed;
      state.dailyNum = mode === 'daily' ? dailyNumberForDate(now) : null;
      state.dailyDateKey = mode === 'daily' ? utcDateKey(now) : null;
      state.matchChallenge = challengeOverride;
      state.matchCatalog = playable;
      state.matchNodes = matchNodes;
      state.roundIndex = 0;
      state.rounds = [];
      state.runningScore = 0;
      state.runningMax = 0;

      renderContinentPills();
      startRound(0);
    } finally {
      startingMatch = false;
      els.startBtns.forEach(btn => { btn.disabled = false; });
      if (els.challengeAccept) els.challengeAccept.disabled = false;
    }
  }

  async function startRound(index) {
    stopRoundTimer();
    cancelAnimationFrame(state.headingRaf);
    const sequence = ++state.roundSequence;
    // For Endless Streak, generate extra nodes if player survives past initial pool
    if (state.mode === 'streak' && index >= state.matchNodes.length) {
      const extra = selectMatchNodes(state.matchCatalog, {
        seed: hashSeed(`${state.matchSeed}:ext:${index}`),
        count: 10,
        pool: state.pool,
      });
      state.matchNodes.push(...extra);
    }

    const node = state.matchNodes[index];
    if (!node) {
      showMatchSummary();
      return;
    }

    state.roundIndex = index;
    state.roundReady = false;
    state.currentPin = null;
    setMobileSheetOpen(false);

    const diff = DIFFICULTIES[state.difficulty] || DIFFICULTIES.normal;
    const poolDef = REGION_POOLS[state.pool] || REGION_POOLS.all;
    updateTimerVisual(diff.timerSec, diff.timerSec);

    if (els.hudRound) {
      els.hudRound.textContent = state.mode === 'streak'
        ? `Streak #${index + 1}`
        : `${index + 1} / ${state.matchNodes.length}`;
    }
    if (els.hudDifficulty) els.hudDifficulty.textContent = diff.label;
    if (els.hudMode) {
      els.hudMode.textContent = state.mode === 'daily'
        ? `Daily #${state.dailyNum}`
        : poolDef.shortLabel;
    }
    if (els.hudScore) els.hudScore.textContent = state.runningScore.toFixed(2);

    if (els.mapDifficultyHint) {
      if (diff.id === 'mythic') {
        els.mapDifficultyHint.hidden = false;
        els.mapDifficultyHint.textContent = 'Mythic · Bare Outlines';
      } else if (diff.id === 'heroic') {
        els.mapDifficultyHint.hidden = false;
        els.mapDifficultyHint.textContent = 'Heroic · No Labels';
      } else {
        els.mapDifficultyHint.hidden = true;
      }
    }

    updateGuessActionState();
    setView('play');

    // Reset map view on current continent
    const isCurrent = () => sequence === state.roundSequence && state.view === 'play';
    const panoNode = state.catalog.find(item => item.id === node.id && item.hasLivePano) || node;
    await Promise.all([selectGuessContinent(state.activeRegion), loadPanoramaForNode(panoNode, diff, isCurrent)]);
    if (!isCurrent()) return;
    state.roundReady = true;
    updateGuessActionState();
    startHeadingSync();
    startRoundTimer(diff.timerSec);
    announce(`Round ${index + 1} started. ${diff.timerSec} seconds remaining.`);
  }

  function animateScoreCounter(el, targetScore) {
    cancelAnimationFrame(state.scoreCounterRaf);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || targetScore <= 0) {
      el.textContent = `+${targetScore.toFixed(2)}`;
      return;
    }
    const start = performance.now();
    const duration = 640;
    const tick = (now) => {
      const t = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = `+${(targetScore * eased).toFixed(2)}`;
      if (t < 1) {
        state.scoreCounterRaf = requestAnimationFrame(tick);
      } else {
        el.textContent = `+${targetScore.toFixed(2)}`;
      }
    };
    state.scoreCounterRaf = requestAnimationFrame(tick);
  }

  async function submitRoundGuess({ timedOut = false } = {}) {
    if (state.view !== 'play' || !state.roundReady) return;
    state.roundReady = false;
    stopRoundTimer();
    cancelAnimationFrame(state.headingRaf);
    setMobileSheetOpen(false);

    const node = state.matchNodes[state.roundIndex];
    const continent = getContinentConfig(node.region);
    const guessPin = state.currentPin;
    const sameRegion = Boolean(guessPin && guessPin.region === node.region);
    const sameZone = sameRegion && isGuessInSameZone(guessPin.region, guessPin.mapPos, node);
    const guessWorldPos = sameRegion ? mapPosToWorldYards(guessPin.region, guessPin.mapPos) : null;

    const result = calculateRoundScore({
      guessWorldPos,
      trueWorldPos: node.worldPos,
      sameRegion,
      sameZone,
      basePoints: node.basePoints,
      continentSpanYards: continent.spanYards,
    });

    const rivals = state.opponents === 'rivals'
      ? simulateLoreRivals(node, {
          seed: state.matchSeed,
          difficulty: state.difficulty,
          roundIndex: state.roundIndex,
          basePoints: node.basePoints,
          continentSpanYards: continent.spanYards,
          availableRegions: getActiveContinentsForPool(),
        })
      : [];

    const roundRecord = {
      roundIndex: state.roundIndex,
      node,
      guessPin,
      timedOut,
      sameRegion,
      sameZone,
      ...result,
      rivals,
    };
    state.rounds.push(roundRecord);
    state.runningScore = roundToHundredth(state.runningScore + result.score);
    state.runningMax = roundToHundredth(state.runningMax + result.maxScore);

    if (result.bullseye) {
      sound.bullseye();
      unlockGameAchievement('guesser-bullseye', { muteAudio: !sound.enabled });
    } else if (result.score > 0) sound.good();
    else sound.miss();

    await showRoundReveal(roundRecord);
  }

  async function showRoundReveal(record) {
    setView('reveal');
    const { node, guessPin, sameRegion, score, maxScore, distanceYards, bullseye, tier, rivals, timedOut } = record;
    const isStreakBroken = state.mode === 'streak' && !sameRegion;
    const isFinalRound = state.mode === 'streak'
      ? isStreakBroken
      : state.roundIndex >= state.matchNodes.length - 1;

    if (els.revealRoundTag) {
      els.revealRoundTag.textContent = state.mode === 'streak'
        ? `Streak Round #${state.roundIndex + 1}`
        : `Round ${state.roundIndex + 1} / ${state.matchNodes.length}`;
    }

    const tierLabels = {
      bullseye: 'BULLSEYE',
      excellent: 'EXCELLENT',
      great: 'GREAT',
      good: 'ON TARGET',
      far: 'DISTANT',
      miss: timedOut && !guessPin ? 'TIME EXPIRED' : 'WRONG CONTINENT',
    };
    if (els.revealTierBadge) {
      els.revealTierBadge.textContent = tierLabels[tier] || 'RESULT';
      els.revealTierBadge.dataset.tier = tier;
    }

    if (els.revealDistance) {
      if (bullseye) {
        els.revealDistance.textContent = `${Math.round(distanceYards)} yards · BULLSEYE!`;
      } else if (Number.isFinite(distanceYards)) {
        els.revealDistance.textContent = `${Math.round(distanceYards).toLocaleString('en-US')} yards away`;
      } else if (timedOut && !guessPin) {
        els.revealDistance.textContent = `No pin placed · True realm: ${node.continentName}`;
      } else {
        const guessedName = guessPin ? getContinentConfig(guessPin.region).name : 'Unknown';
        els.revealDistance.textContent = `Guessed ${guessedName} · True realm: ${node.continentName}`;
      }
    }

    if (els.revealScore) animateScoreCounter(els.revealScore, score);
    if (els.revealMax) els.revealMax.textContent = `/ ${maxScore.toFixed(2)}`;
    if (els.revealBar) {
      els.revealBar.style.inlineSize = '0%';
      requestAnimationFrame(() => {
        const pct = maxScore > 0 ? clamp((score / maxScore) * 100, 0, 100) : 0;
        els.revealBar.style.inlineSize = `${pct.toFixed(1)}%`;
      });
    }

    if (els.revealZone) els.revealZone.textContent = `${node.continentName} · ${node.zoneName}`;
    if (els.revealPlace) els.revealPlace.textContent = node.name;
    if (els.revealLore) els.revealLore.textContent = node.lore;

    if (els.revealSvLink) {
      const localeMatch = window.location.pathname.match(/^\/(fr|es|de|it)(?:\/|$)/i);
      const atlasBase = localeMatch ? `/${localeMatch[1].toLowerCase()}/atlas/` : '/atlas/';
      const svUrl = new URL(atlasBase, origin);
      svUrl.searchParams.set('sv', node.id);
      els.revealSvLink.href = `${svUrl.pathname}${svUrl.search}#retail/world`;
    }

    if (els.nextRoundLabel) {
      els.nextRoundLabel.textContent = isStreakBroken
        ? 'Streak Ended · View Summary'
        : isFinalRound
          ? 'View Expedition Summary'
          : 'Next Round';
    }

    // Lore Rivals round panel
    const showRivals = state.opponents === 'rivals' && rivals.length > 0;
    if (els.revealRivalsWrap) els.revealRivalsWrap.hidden = !showRivals;
    if (els.legendRivals) els.legendRivals.hidden = !showRivals;
    if (showRivals && els.revealRivalsList) {
      const sorted = [...rivals].sort((a, b) => b.score - a.score);
      els.revealRivalsList.innerHTML = sorted.map((r) => {
        const distText = r.bullseye
          ? `${Math.round(r.distanceYards)} yd · Bullseye`
          : Number.isFinite(r.distanceYards)
            ? `${Math.round(r.distanceYards).toLocaleString('en-US')} yd`
            : 'Wrong realm';
        return `<li class="play-rival-row">
          <span class="play-rival-monogram" style="--rival-accent:${escapeHtml(r.accent)}" aria-hidden="true">${escapeHtml(r.monogram)}</span>
          <div class="play-rival-row-meta">
            <strong>${escapeHtml(r.name)}${r.isSpecialty ? ' · Specialist' : ''}</strong>
            <small>${escapeHtml(r.quip)}</small>
          </div>
          <div class="play-rival-row-score">
            <strong>+${r.score.toFixed(2)}</strong>
            <small>${escapeHtml(distText)}</small>
          </div>
        </li>`;
      }).join('');
    }

    // Render Reveal Map zoomed cleanly onto pins
    revealMap.summaryArcs = [];
    revealMap.truthPin = node.mapPos;
    revealMap.truthBullseye = bullseye;
    revealMap.playerPin = sameRegion && guessPin ? guessPin.mapPos : null;
    revealMap.rivalPins = showRivals
      ? rivals.filter(r => r.sameRegion && r.guessMapPos).map(r => ({
          mapPos: r.guessMapPos,
          monogram: r.monogram,
          accent: r.accent,
          shortName: r.shortName,
        }))
      : [];

    if (!await revealMap.setRegion(node.region, { difficulty: DIFFICULTIES.normal })) return;
    const framePts = [node.mapPos];
    if (revealMap.playerPin) framePts.push(revealMap.playerPin);
    for (const rp of revealMap.rivalPins) framePts.push(rp.mapPos);
    revealMap.fitPoints(framePts);
    revealMap.animateArc(750);

    announce(`${node.name} in ${node.zoneName}. You scored ${score.toFixed(2)} out of ${maxScore.toFixed(2)}.`);
  }

  function advanceAfterReveal() {
    const last = state.rounds[state.rounds.length - 1];
    const isStreakBroken = state.mode === 'streak' && last && !last.sameRegion;
    const isFinished = state.mode === 'streak'
      ? isStreakBroken
      : state.roundIndex >= state.matchNodes.length - 1;

    if (isFinished) {
      showMatchSummary();
    } else {
      startRound(state.roundIndex + 1);
    }
  }

  // ── Match Summary, Stats Persistence & Achievement Event ─────────────────

  function rankForAccuracy(ratio) {
    if (ratio >= 0.92) return 'Grand Astrolabe Cartographer';
    if (ratio >= 0.8) return 'Loremaster of Azeroth';
    if (ratio >= 0.65) return 'Seasoned Wayfarer';
    if (ratio >= 0.45) return 'Azeroth Scout';
    return 'Apprentice Explorer';
  }

  function persistMatchStats(totalScore, maxTotal, bullseyes) {
    stats.matchesPlayed += 1;
    stats.totalScoreSum = roundToHundredth((stats.totalScoreSum || 0) + totalScore);
    if (totalScore > (stats.bestScore || 0)) stats.bestScore = totalScore;
    stats.bullseyes = (stats.bullseyes || 0) + bullseyes;

    if (state.mode === 'streak') {
      const survived = state.rounds.filter(r => r.sameRegion).length;
      if (survived > (stats.bestStreak || 0)) stats.bestStreak = survived;
    }

    if (state.mode === 'daily') {
      const todayKey = state.dailyDateKey;
      const prevKey = stats.lastDailyDate;
      if (!stats.dailyCompletions[todayKey]) {
        // Check if yesterday was completed to increment consecutive daily streak
        const yesterday = new Date(Date.parse(todayKey + 'T00:00:00Z') - 86400000);
        const yKey = utcDateKey(yesterday);
        stats.dailyStreak = prevKey === yKey ? (stats.dailyStreak || 0) + 1 : 1;
        stats.lastDailyDate = todayKey;
      }
      stats.dailyCompletions[todayKey] = {
        score: totalScore,
        maxScore: maxTotal,
        difficulty: state.difficulty,
        dailyNum: state.dailyNum,
      };
    }

    saveStats(stats);
    renderLobbyStats();
  }

  function buildLeaderboardRows(totalScore) {
    const entries = [
      {
        id: 'player',
        name: 'You',
        title: 'Expedition Explorer',
        monogram: 'YOU',
        accent: '#c9a6ff',
        score: totalScore,
        isPlayer: true,
      },
    ];

    if (state.opponents === 'rivals') {
      for (const rival of LORE_RIVALS) {
        const sum = state.rounds.reduce((acc, r) => {
          const entry = r.rivals?.find(rv => rv.rivalId === rival.id);
          return acc + (entry?.score || 0);
        }, 0);
        entries.push({
          id: rival.id,
          name: rival.name,
          title: rival.title,
          monogram: rival.monogram,
          accent: rival.accent,
          score: roundToHundredth(sum),
          isPlayer: false,
        });
      }
    }

    if (state.matchChallenge && Number.isFinite(state.matchChallenge.rivalScore)) {
      entries.push({
        id: 'friend-challenge',
        name: state.matchChallenge.rivalName || 'Challenger',
        title: 'Friend Challenge Target',
        monogram: 'VS',
        accent: '#efc98e',
        score: state.matchChallenge.rivalScore,
        isPlayer: false,
      });
    }

    entries.sort((a, b) => b.score - a.score);
    return entries;
  }

  async function renderSummaryMapView(viewId) {
    qsa('[data-summary-view]').forEach((btn) => {
      btn.setAttribute('aria-selected', btn.dataset.summaryView === viewId ? 'true' : 'false');
    });

    summaryMap.playerPin = null;
    summaryMap.truthPin = null;
    summaryMap.rivalPins = [];

    if (viewId === 'world') {
      summaryMap.summaryArcs = state.rounds.map((r) => ({
        roundIndex: r.roundIndex,
        truthPos: continentMapPosToWorldOverview(r.node.region, r.node.mapPos),
        playerPos: r.guessPin ? continentMapPosToWorldOverview(r.guessPin.region, r.guessPin.mapPos) : null,
        bullseye: r.bullseye,
        score: r.score,
      }));
      if (!await summaryMap.setRegion('eastern-kingdoms', { worldOverview: true, difficulty: DIFFICULTIES.normal })) return;
      summaryMap.resetView();
      summaryMap.animateArc(820);
    } else {
      const matching = state.rounds.filter(r => r.node.region === viewId);
      summaryMap.summaryArcs = matching.map((r) => ({
        roundIndex: r.roundIndex,
        truthPos: r.node.mapPos,
        playerPos: r.sameRegion && r.guessPin ? r.guessPin.mapPos : null,
        bullseye: r.bullseye,
        score: r.score,
      }));
      if (!await summaryMap.setRegion(viewId, { worldOverview: false, difficulty: DIFFICULTIES.normal })) return;
      const pts = [];
      for (const a of summaryMap.summaryArcs) {
        if (a.truthPos) pts.push(a.truthPos);
        if (a.playerPos) pts.push(a.playerPos);
      }
      summaryMap.fitPoints(pts);
      summaryMap.animateArc(700);
    }
  }

  function monogramFromCallsign(name) {
    const clean = String(name || 'AE').replace(/[^a-zA-Z0-9\s]/g, '').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return (clean.slice(0, 2) || 'AE').toUpperCase();
  }

  function ensureSummaryLeaderboardControls() {
    if (!els.summaryLeaderboard || !els.summaryLeaderboardList) return null;
    let controls = els.summaryLeaderboard.querySelector('[data-global-lb-controls]');
    if (!controls) {
      controls = document.createElement('div');
      controls.setAttribute('data-global-lb-controls', '');
      controls.style.cssText = 'display:grid;gap:8px;margin-block-end:10px;';
      controls.innerHTML = `
        <div class="play-continent-pills" data-lb-tabs role="tablist" aria-label="Leaderboard scope"></div>
        <form data-global-callsign-form style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <input
            type="text"
            maxlength="24"
            autocomplete="nickname"
            data-global-callsign-input
            aria-label="Explorer callsign for global leaderboard"
            placeholder="Explorer Callsign"
            style="flex:1 1 130px;min-inline-size:0;min-block-size:32px;padding:4px 10px;border:1px solid var(--wg-edge-soft);border-radius:8px;background:rgb(16 14 28 / 0.85);color:var(--wg-text);font:600 12.5px/1.2 var(--wg-font-body);"
          >
          <button type="submit" class="play-continent-pill" data-global-submit-btn style="min-block-size:32px;padding:4px 12px;border-color:var(--wg-focus);color:var(--wg-lavender);">Post Score</button>
          <span data-global-rank-status role="status" style="font-size:11.5px;color:var(--wg-muted);margin-inline-start:auto;"></span>
        </form>
      `;
      els.summaryLeaderboard.insertBefore(controls, els.summaryLeaderboardList);

      const input = controls.querySelector('[data-global-callsign-input]');
      if (input) input.value = getOrCreateCallsign().callsign;

      controls.querySelector('[data-lb-tabs]')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-lb-tab]');
        if (!btn) return;
        const tab = btn.dataset.lbTab;
        if (!tab || tab === state.lbTab) return;
        state.lbTab = tab;
        renderSummaryLeaderboard();
        if (tab === 'daily' || tab === 'alltime') {
          const board = state.lastSummaryContext?.boards[tab];
          if (board?.status === 'unavailable') refreshGlobalTab(tab);
        }
      });

      controls.querySelector('[data-global-callsign-form]')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const ctx = state.lastSummaryContext;
        if (!ctx || ctx.posting) return;
        const nameInput = controls.querySelector('[data-global-callsign-input]');
        const typed = String(nameInput?.value || '').trim();
        const saved = saveCallsign(typed) || getOrCreateCallsign().callsign;
        if (nameInput) nameInput.value = saved;
        await submitSummaryToGlobal(ctx, saved, { announceRank: true });
      });
    }
    return {
      controls,
      tabs: controls.querySelector('[data-lb-tabs]'),
      input: controls.querySelector('[data-global-callsign-input]'),
      submit: controls.querySelector('[data-global-submit-btn]'),
      status: controls.querySelector('[data-global-rank-status]'),
    };
  }

  function renderSummaryLeaderboard() {
    if (!els.summaryLeaderboard || !els.summaryLeaderboardList || !state.lastSummaryContext) return;
    const ui = ensureSummaryLeaderboardControls();
    const ctx = state.lastSummaryContext;
    const { rivalRows, hasRivals, mode, dailyNum } = ctx;

    if (!hasRivals && state.lbTab === 'rivals') {
      state.lbTab = mode === 'daily' ? 'daily' : 'alltime';
    }

    if (ui?.tabs) {
      const tabDefs = [];
      if (hasRivals) tabDefs.push({ id: 'rivals', label: 'Match Rivals' });
      tabDefs.push({ id: 'daily', label: dailyNum ? `Daily #${dailyNum} Global` : 'Daily Global' });
      tabDefs.push({ id: 'alltime', label: 'All-Time Global' });
      ui.tabs.innerHTML = tabDefs.map(t => (
        `<button type="button" class="play-continent-pill" role="tab" aria-selected="${state.lbTab === t.id ? 'true' : 'false'}" data-lb-tab="${escapeHtml(t.id)}">${escapeHtml(t.label)}</button>`
      )).join('');
    }

    if (ui?.submit) ui.submit.disabled = ctx.posting;
    if (ui?.status) {
      if (ctx.posting) {
        ui.status.textContent = 'Posting score…';
      } else if (ctx.postError) {
        ui.status.textContent = ctx.postError;
      } else if (Number.isFinite(ctx.rank)) {
        const { difficulty, pool } = ctx;
        const modeLabel = mode === 'daily' ? 'Daily' : mode === 'streak' ? 'Streak' : 'Classic';
        ui.status.textContent = `#${ctx.rank} · ${modeLabel}, ${DIFFICULTIES[difficulty]?.label || difficulty}, ${REGION_POOLS[pool].shortLabel}`;
      } else {
        ui.status.textContent = '';
      }
    }

    if (state.lbTab === 'rivals') {
      els.summaryLeaderboardList.innerHTML = rivalRows.map((row, idx) => `
        <li class="play-lb-row${row.isPlayer ? ' play-lb-row--player' : ''}">
          <span class="play-lb-rank">#${idx + 1}</span>
          <span class="play-rival-monogram" style="--rival-accent:${escapeHtml(row.accent)}" aria-hidden="true">${escapeHtml(row.monogram)}</span>
          <div class="play-lb-name">
            <strong>${escapeHtml(row.name)}</strong>
            <small>${escapeHtml(row.title)}</small>
          </div>
          <strong class="play-lb-score">${row.score.toFixed(2)}</strong>
        </li>`).join('');
      return;
    }

    const board = ctx.boards[state.lbTab];
    const entries = board.entries;
    if (board.status === 'loading' && entries.length === 0) {
      els.summaryLeaderboardList.innerHTML = `<li class="play-lb-row"><span class="play-lb-rank">·</span><span class="play-rival-monogram" aria-hidden="true">…</span><div class="play-lb-name"><strong>Loading Global Leaderboard</strong><small>Fetching top explorers across Azeroth...</small></div><strong class="play-lb-score"></strong></li>`;
      return;
    }

    if (!entries.length) {
      const offline = board.status === 'unavailable';
      const emptyCopy = offline
        ? 'The global board could not be loaded. Try again later.'
        : 'Be the first explorer on this global board!';
      els.summaryLeaderboardList.innerHTML = `<li class="play-lb-row"><span class="play-lb-rank">·</span><span class="play-rival-monogram" aria-hidden="true">WC</span><div class="play-lb-name"><strong>${offline ? 'Global leaderboard unavailable' : 'No global entries yet'}</strong><small>${escapeHtml(emptyCopy)}</small></div><strong class="play-lb-score"></strong></li>`;
      return;
    }

    els.summaryLeaderboardList.innerHTML = entries.slice(0, 15).map((entry, idx) => {
      const diffLabel = DIFFICULTIES[entry.difficulty]?.label || entry.difficulty || 'Normal';
      const modeLabel = entry.mode === 'daily' ? 'Daily' : entry.mode === 'streak' ? 'Streak' : 'Classic';
      const subtitle = entry.rankTitle
        ? `${entry.rankTitle} · ${diffLabel}`
        : `${modeLabel} · ${diffLabel}`;
      const isSelf = Boolean(entry.isSelf);
      const accent = isSelf ? '#c9a6ff' : '#efc98e';
      return `
        <li class="play-lb-row${isSelf ? ' play-lb-row--player' : ''}">
          <span class="play-lb-rank">#${idx + 1}</span>
          <span class="play-rival-monogram" style="--rival-accent:${accent}" aria-hidden="true">${escapeHtml(monogramFromCallsign(entry.callsign))}</span>
          <div class="play-lb-name">
            <strong>${escapeHtml(entry.callsign)}${isSelf ? ' (You)' : ''}</strong>
            <small>${escapeHtml(subtitle)}</small>
          </div>
          <strong class="play-lb-score">${Number(entry.score || 0).toFixed(2)}</strong>
        </li>`;
    }).join('');
  }

  async function refreshGlobalTab(tab, ctx = state.lastSummaryContext) {
    if (!ctx) return;
    const board = ctx.boards[tab];
    const request = {};
    board.request = request;
    board.status = 'loading';
    renderSummaryLeaderboard();
    const res = await fetchGlobalLeaderboard({
      game: 'wowguesser',
      mode: tab === 'daily' ? 'daily' : 'all',
      dateKey: tab === 'daily' ? ctx.dateKey : 'all',
      limit: 25,
    });
    if (ctx !== state.lastSummaryContext || board.request !== request) return;
    board.status = res.ok ? 'ready' : 'unavailable';
    board.entries = res.ok ? res.entries : [];
    renderSummaryLeaderboard();
  }

  async function submitSummaryToGlobal(ctx, callsign, { announceRank = false } = {}) {
    if (ctx.posting) return;
    ctx.posting = true;
    renderSummaryLeaderboard();
    const res = await submitGlobalScore({
      game: 'wowguesser',
      callsign,
      variant: ctx.pool,
      mode: ctx.mode,
      difficulty: ctx.difficulty,
      score: ctx.totalScore,
      maxScore: ctx.maxTotal,
      accuracy: ctx.accuracyPct,
      bestStreak: ctx.bestStreak,
      rankTitle: ctx.rankTitle,
      dateKey: ctx.dateKey,
    });
    if (ctx !== state.lastSummaryContext) return;
    ctx.posting = false;
    ctx.postError = res.ok ? '' : (res.offline ? 'Global score could not be posted. Try again later.' : 'Could not post score');
    ctx.rank = res.ok ? res.rank : null;
    renderSummaryLeaderboard();
    if (res.ok) {
      refreshGlobalTab(ctx.mode === 'daily' ? 'daily' : 'alltime', ctx);
      if (announceRank) {
        const msg = Number.isFinite(res.rank)
          ? `Score posted as ${callsign} · Global #${res.rank} for this category!`
          : 'This score was outside the top 50 for this category.';
        showToast(msg);
      }
    } else if (announceRank) {
      showToast(res.offline ? 'Global leaderboard unavailable' : 'Could not post score right now');
    }
  }

  const reportSocialStatus = createStatusReporter(els.socialShareStatus, 3200);
  let lastSocialShare = null;

  function buildWowGuesserSocialShare(rankTitle = '') {
    const pool = REGION_POOLS[state.pool] || REGION_POOLS.all;
    const diff = DIFFICULTIES[state.difficulty] || DIFFICULTIES.normal;
    const challengeUrl = currentChallengeUrl();
    const scoreStr = roundToHundredth(state.runningScore).toFixed(2);
    const maxStr = roundToHundredth(state.runningMax).toFixed(2);
    const modeText = state.mode === 'daily'
      ? `Daily Azeroth #${state.dailyNum}`
      : state.mode === 'streak'
        ? `Endless Streak (${state.rounds.filter(r => r.sameRegion).length} Survived)`
        : `${state.matchNodes.length}-Round Classic`;
    const card = formatShareCard({
      mode: state.mode,
      dailyNum: state.dailyNum,
      difficulty: state.difficulty,
      poolLabel: pool.label,
      rounds: state.rounds,
      totalScore: state.runningScore,
      maxTotal: state.runningMax,
      challengeUrl,
    });
    const stars = state.rounds.map((r) => (r.bullseye ? '🎯' : r.sameRegion ? '🟩' : '🟥')).join('');
    const shortText = [
      `◈ WoWGuesser · ${modeText} (${diff.label})`,
      `${rankTitle ? `${rankTitle} · ` : ''}${scoreStr} / ${maxStr} ${stars}`.trim(),
      'Can you beat my Azeroth 360° expedition?',
    ].join('\n');
    const title = `I scored ${scoreStr} / ${maxStr}${rankTitle ? ` (${rankTitle})` : ''} in WoWGuesser ${modeText} (${diff.label}) — Can you beat my score?`;
    const discordText = `**◈ WoWGuesser · ${modeText} (${diff.label})**\n${card}`;
    const links = buildSocialShareLinks({
      title,
      text: card,
      shortText,
      url: challengeUrl,
      hashtags: ['WorldOfWarcraft', 'WoW', 'WoWGuesser', 'WoWCosmos'],
      discordText,
    });
    return { card, title, challengeUrl, links };
  }

  function syncSocialShareLinks(rankTitle = '') {
    const bundle = buildWowGuesserSocialShare(rankTitle);
    lastSocialShare = bundle;
    for (const link of els.socialSharePlatformLinks || []) {
      const platform = link.dataset.sharePlatform;
      if (platform && bundle.links[platform]) {
        link.href = bundle.links[platform];
      }
    }
    if (els.socialShareNativeBtn) {
      els.socialShareNativeBtn.hidden = typeof navigator.share !== 'function';
    }
  }

  async function showMatchSummary() {
    setView('summary');
    const totalScore = roundToHundredth(state.runningScore);
    const maxTotal = roundToHundredth(state.runningMax);
    const ratio = maxTotal > 0 ? totalScore / maxTotal : 0;
    const bullseyes = state.rounds.filter(r => r.bullseye).length;
    const diff = DIFFICULTIES[state.difficulty] || DIFFICULTIES.normal;
    const pool = REGION_POOLS[state.pool] || REGION_POOLS.all;

    persistMatchStats(totalScore, maxTotal, bullseyes);

    if (els.summaryMeta) {
      const modeText = state.mode === 'daily'
        ? `Daily Azeroth #${state.dailyNum}`
        : state.mode === 'streak'
          ? `Endless Streak (${state.rounds.filter(r => r.sameRegion).length} Survived)`
          : `${state.matchNodes.length}-Round Classic`;
      els.summaryMeta.textContent = `${modeText} · ${diff.label} · ${pool.label}`;
    }
    const rankTitle = rankForAccuracy(ratio);
    if (els.summaryRank) els.summaryRank.textContent = rankTitle;
    if (els.summaryScore) els.summaryScore.textContent = totalScore.toFixed(2);
    if (els.summaryMax) els.summaryMax.textContent = `/ ${maxTotal.toFixed(2)}`;
    syncSocialShareLinks(rankTitle);

    // Friend challenge verdict
    if (els.summaryVerdict) {
      if (state.matchChallenge && Number.isFinite(state.matchChallenge.rivalScore)) {
        const diffPts = roundToHundredth(totalScore - state.matchChallenge.rivalScore);
        const name = state.matchChallenge.rivalName || 'your challenger';
        els.summaryVerdict.hidden = false;
        els.summaryVerdict.textContent = diffPts > 0
          ? `Victory! You beat ${name} by +${diffPts.toFixed(2)} points!`
          : diffPts === 0
            ? `Exact tie with ${name} at ${totalScore.toFixed(2)} points!`
            : `${name} held the lead by ${Math.abs(diffPts).toFixed(2)} points. Rematch?`;
      } else {
        els.summaryVerdict.hidden = true;
      }
    }

    // Round breakdown list
    if (els.summaryRounds) {
      els.summaryRounds.innerHTML = state.rounds.map((r) => {
        const dist = r.bullseye
          ? `${Math.round(r.distanceYards)} yd · BULLSEYE`
          : Number.isFinite(r.distanceYards)
            ? `${Math.round(r.distanceYards).toLocaleString('en-US')} yd away`
            : 'Wrong Continent';
        return `<li class="play-summary-round-item" data-focus-region="${escapeHtml(r.node.region)}">
          <span class="play-round-num">R${r.roundIndex + 1}</span>
          <div class="play-round-copy">
            <strong>${escapeHtml(r.node.name)}</strong>
            <small>${escapeHtml(r.node.continentName)} · ${escapeHtml(r.node.zoneName)}</small>
          </div>
          <div class="play-round-score">
            <strong>${r.score.toFixed(2)}</strong>
            <small>${escapeHtml(dist)}</small>
          </div>
        </li>`;
      }).join('');
    }

    // Leaderboard (Lore Rivals + Global Daily & All-Time)
    const rows = buildLeaderboardRows(totalScore);
    const beatAllRivals = rows[0]?.isPlayer === true;
    const hasRivals = rows.length > 1;
    const todayKey = utcDateKey(new Date());
    const survivedStreak = state.mode === 'streak'
      ? state.rounds.filter(r => r.sameRegion).length
      : bullseyes;

    const ctx = {
      rivalRows: rows,
      hasRivals,
      mode: state.mode,
      dailyNum: state.dailyNum,
      difficulty: state.difficulty,
      pool: state.pool,
      totalScore,
      maxTotal,
      accuracyPct: roundToHundredth(ratio * 100),
      bestStreak: survivedStreak,
      rankTitle,
      dateKey: state.dailyDateKey || todayKey,
      boards: {
        daily: { status: 'loading', entries: [] },
        alltime: { status: 'loading', entries: [] },
      },
      posting: false,
      postError: '',
      rank: null,
    };
    state.lastSummaryContext = ctx;
    state.lbTab = hasRivals ? 'rivals' : (state.mode === 'daily' ? 'daily' : 'alltime');
    if (els.summaryLeaderboard) els.summaryLeaderboard.hidden = false;
    renderSummaryLeaderboard();

    refreshGlobalTab('daily', ctx);
    refreshGlobalTab('alltime', ctx);
    submitSummaryToGlobal(ctx, getOrCreateCallsign().callsign);

    // Summary Map tabs: All Rounds (World) + each unique continent visited
    const visitedRegions = [...new Set(state.rounds.map(r => r.node.region))];
    if (els.summaryContinentPills) {
      const tabs = [
        `<button type="button" class="play-continent-pill" role="tab" aria-selected="true" data-summary-view="world">All Rounds</button>`,
        ...visitedRegions.map((id) => {
          const cfg = getContinentConfig(id);
          return `<button type="button" class="play-continent-pill" role="tab" aria-selected="false" data-summary-view="${escapeHtml(id)}">${escapeHtml(cfg.shortName)}</button>`;
        }),
      ];
      els.summaryContinentPills.innerHTML = tabs.join('');
    }
    renderSummaryMapView(visitedRegions.length === 1 ? visitedRegions[0] : 'world');

    // Emit custom event for WoWCosmos Achievements integration
    const guesserAchEvents = [];
    if (state.rounds.length >= 5) guesserAchEvents.push('guesser-first-match');
    if (bullseyes > 0) guesserAchEvents.push('guesser-bullseye');
    const normalizedScore = totalScore >= 20000
      ? Math.round(totalScore)
      : (maxTotal > 0 && state.rounds.length >= 5 ? Math.round(ratio * 25000) : Math.round(totalScore));
    if (totalScore >= 20000 || (maxTotal > 0 && ratio >= 0.8 && state.rounds.length >= 5)) {
      guesserAchEvents.push('guesser-high-score');
    }
    unlockGameAchievement(guesserAchEvents, {
      metrics: { 'guesser-best-score': normalizedScore },
      muteAudio: !sound.enabled,
    });

    window.dispatchEvent(new CustomEvent('wowcosmos:guesser-complete', {
      detail: {
        mode: state.mode,
        difficulty: state.difficulty,
        pool: state.pool,
        seed: state.matchSeed,
        dailyNum: state.dailyNum,
        totalScore,
        maxTotal,
        accuracyRatio: roundToHundredth(ratio),
        bullseyes,
        roundsCount: state.rounds.length,
        beatRivals: state.opponents === 'rivals' && beatAllRivals,
      },
    }));

    announce(`Expedition complete! Final score ${totalScore.toFixed(2)} out of ${maxTotal.toFixed(2)}.`);
  }

  // ── Copy Actions with Inline Status & Toast ──────────────────────────────

  const copyTipTimers = new WeakMap();

  function reportCopyTip(wrap, tipEl, ok, okText, failText) {
    if (!wrap || !tipEl) return;
    clearTimeout(copyTipTimers.get(wrap));
    wrap.removeAttribute('data-copied');
    wrap.removeAttribute('data-failed');
    const msg = ok ? okText : failText;
    tipEl.textContent = '';
    void wrap.offsetWidth;
    wrap.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    requestAnimationFrame(() => { tipEl.textContent = msg; });
    showToast(msg);
    copyTipTimers.set(wrap, window.setTimeout(() => {
      wrap.removeAttribute('data-copied');
      wrap.removeAttribute('data-failed');
      tipEl.textContent = '';
    }, 2400));
  }

  function currentChallengeUrl() {
    const savedCallsign = getSavedCallsign('');
    return encodeChallengeUrl(origin, {
      seed: state.matchSeed,
      difficulty: state.difficulty,
      pool: state.pool,
      rivalScore: state.runningScore,
      rivalMax: state.runningMax,
      rivalName: savedCallsign || undefined,
      mode: state.mode,
      nodeIds: state.mode === 'streak' ? undefined : state.matchNodes.map(node => node.id),
      path: playPath,
    });
  }

  // ── Gyroscope Support (Optional Mobile Look) ─────────────────────────────

  function setupGyroCapability() {
    if (!els.gyroToggle) return;
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const hasOrientation = typeof window.DeviceOrientationEvent !== 'undefined';
    if (isCoarse && hasOrientation) {
      els.gyroToggle.hidden = false;
    }
  }

  async function toggleGyroscope() {
    const next = !state.gyroEnabled;
    if (typeof panoStage?.setGyroEnabled === 'function') {
      const enabled = await panoStage.setGyroEnabled(next);
      state.gyroEnabled = Boolean(enabled);
      els.gyroToggle?.setAttribute('aria-pressed', state.gyroEnabled ? 'true' : 'false');
      showToast(state.gyroEnabled ? 'Gyroscope look enabled' : 'Gyroscope look disabled');
      return;
    }
    state.gyroEnabled = next;
    els.gyroToggle?.setAttribute('aria-pressed', state.gyroEnabled ? 'true' : 'false');
    showToast(state.gyroEnabled ? 'Gyroscope look enabled' : 'Gyroscope look disabled');
  }

  // ── Event Wiring ─────────────────────────────────────────────────────────

  function bindEvents() {
    // Lobby Mode / Opponent / Difficulty / Pool selectors
    qsa('[data-mode-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.modeSelect;
        syncLobbyControls();
      });
    });

    qsa('[data-opponent-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.opponents = btn.dataset.opponentSelect;
        syncLobbyControls();
      });
    });

    qsa('[data-difficulty-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.difficulty = btn.dataset.difficultySelect;
        syncLobbyControls();
      });
    });

    qsa('[data-pool-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pool = btn.dataset.poolSelect;
        syncLobbyControls();
      });
    });

    els.startBtns.forEach((btn) => {
      btn.addEventListener('click', () => startMatch());
    });

    els.challengeAccept?.addEventListener('click', () => {
      if (state.incomingChallenge) {
        startMatch({ challengeOverride: state.incomingChallenge });
      }
    });

    els.challengeDismiss?.addEventListener('click', () => {
      state.incomingChallenge = null;
      if (els.challengeBanner) els.challengeBanner.hidden = true;
      try {
        const clean = new URL(window.location.href);
        clean.searchParams.delete('challenge');
        window.history.replaceState({}, '', clean.pathname + clean.search);
      } catch {
        // Ignore history restrictions
      }
    });

    // Active round HUD controls
    els.soundToggle?.addEventListener('click', () => {
      sound.setEnabled(!sound.enabled);
      stats.soundEnabled = sound.enabled;
      saveStats(stats);
      syncLobbyControls();
    });

    els.gyroToggle?.addEventListener('click', () => toggleGyroscope());

    els.quitBtn?.addEventListener('click', () => {
      if (els.quitDialog && typeof els.quitDialog.showModal === 'function') {
        els.quitDialog.showModal();
      } else {
        stopRoundTimer();
        cancelAnimationFrame(state.headingRaf);
        setView('lobby');
      }
    });

    els.quitCancel?.addEventListener('click', () => els.quitDialog?.close());
    els.quitConfirm?.addEventListener('click', () => {
      els.quitDialog?.close();
      stopRoundTimer();
      cancelAnimationFrame(state.headingRaf);
      setMobileSheetOpen(false);
      setView('lobby');
    });

    // Continent tabs inside guessing map
    els.continentPills?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-continent-tab]');
      if (!btn) return;
      selectGuessContinent(btn.dataset.continentTab);
    });

    els.mapZoomIn?.addEventListener('click', () => guessMap.zoomBy(1.32));
    els.mapZoomOut?.addEventListener('click', () => guessMap.zoomBy(1 / 1.32));
    els.mapZoomReset?.addEventListener('click', () => guessMap.resetView());

    els.mapPinToggle?.addEventListener('click', () => {
      const pinned = els.mapPanel?.dataset.pinned === 'true';
      const next = !pinned;
      if (els.mapPanel) els.mapPanel.dataset.pinned = next ? 'true' : 'false';
      els.mapPinToggle.setAttribute('aria-pressed', next ? 'true' : 'false');
      setTimeout(() => guessMap.resize(), 230);
    });

    els.mapPanel?.addEventListener('transitionend', (e) => {
      if (e.target === els.mapPanel && (e.propertyName === 'inline-size' || e.propertyName === 'block-size' || e.propertyName === 'width' || e.propertyName === 'height' || e.propertyName === 'transform')) {
        guessMap.resize();
      }
    });

    // Mobile bottom sheet controls
    els.mobileMapOpen?.addEventListener('click', () => setMobileSheetOpen(true));
    els.mobileMapClose?.addEventListener('click', () => setMobileSheetOpen(false));
    els.sheetBackdrop?.addEventListener('click', () => setMobileSheetOpen(false));

    // Submit guess
    els.submitBtn?.addEventListener('click', () => {
      if (state.currentPin) {
        sound.lock();
        submitRoundGuess({ timedOut: false });
      }
    });

    // Reveal next round
    els.nextRoundBtn?.addEventListener('click', () => advanceAfterReveal());

    // Summary controls
    els.summaryContinentPills?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-summary-view]');
      if (!btn) return;
      renderSummaryMapView(btn.dataset.summaryView);
    });

    els.summaryRounds?.addEventListener('click', (e) => {
      const row = e.target.closest('[data-focus-region]');
      if (!row) return;
      renderSummaryMapView(row.dataset.focusRegion);
    });

    els.socialShareDiscordBtn?.addEventListener('click', async () => {
      const bundle = lastSocialShare || buildWowGuesserSocialShare();
      const outcome = await shareScoreText({
        title: bundle.title,
        text: bundle.links.discord,
        preferNativeShare: false,
      });
      reportSocialStatus(outcome === 'copied'
        ? '✓ Discord scorecard copied! Paste straight into Discord.'
        : 'Could not copy to clipboard.');
    });

    els.socialShareNativeBtn?.addEventListener('click', async () => {
      const bundle = lastSocialShare || buildWowGuesserSocialShare();
      if (typeof navigator.share !== 'function') return;
      try {
        await navigator.share(bundle.links.native);
        reportSocialStatus('✓ Shared!');
      } catch (err) {
        if (err?.name !== 'AbortError') {
          reportSocialStatus('Could not open device share sheet.');
        }
      }
    });

    els.copyResultsBtn?.addEventListener('click', async () => {
      const pool = REGION_POOLS[state.pool] || REGION_POOLS.all;
      const challengeUrl = currentChallengeUrl();
      const card = formatShareCard({
        mode: state.mode,
        dailyNum: state.dailyNum,
        difficulty: state.difficulty,
        poolLabel: pool.label,
        rounds: state.rounds,
        totalScore: state.runningScore,
        maxTotal: state.runningMax,
        challengeUrl,
      });
      const outcome = await shareScoreText({
        title: state.mode === 'daily'
          ? `WoWGuesser Daily #${state.dailyNum} · ${state.runningScore.toFixed(2)}`
          : `WoWGuesser · ${state.runningScore.toFixed(2)} / ${state.runningMax.toFixed(2)}`,
        text: card,
        url: challengeUrl,
      });
      if (outcome === 'cancelled') return;
      reportCopyTip(
        els.copyResultsBtn.closest('.play-copy-wrap'),
        els.copyResultsStatus,
        outcome !== 'failed',
        outcome === 'shared' ? 'Results shared!' : 'Results copied to clipboard',
        'Copy failed',
      );
    });

    els.copyChallengeBtn?.addEventListener('click', async () => {
      const url = currentChallengeUrl();
      const outcome = await shareScoreText({
        title: `Beat my WoWGuesser score (${state.runningScore.toFixed(2)}) · WoWCosmos`,
        text: '',
        url,
      });
      if (outcome === 'cancelled') return;
      reportCopyTip(
        els.copyChallengeBtn.closest('.play-copy-wrap'),
        els.copyChallengeStatus,
        outcome !== 'failed',
        outcome === 'shared' ? 'Challenge shared!' : 'Challenge link copied!',
        'Copy failed',
      );
    });

    els.playAgainBtn?.addEventListener('click', () => {
      state.incomingChallenge = null;
      if (state.mode === 'daily') {
        setView('lobby');
      } else {
        startMatch();
      }
    });

    // Keyboard shortcuts (Space to lock in / advance, Enter on reveal, M to toggle map pin, Esc to close mobile sheet)
    document.addEventListener('keydown', (e) => {
      if (els.quitDialog?.open) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (state.view === 'play') {
        if (e.code === 'Space' && state.currentPin && tag !== 'BUTTON' && tag !== 'A') {
          e.preventDefault();
          sound.lock();
          submitRoundGuess({ timedOut: false });
        } else if ((e.key === 'm' || e.key === 'M') && !e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          if (window.innerWidth <= 780) {
            setMobileSheetOpen(els.mapPanel?.dataset.mobileOpen !== 'true');
          } else {
            els.mapPinToggle?.click();
          }
        } else if (e.key === 'Escape' && els.mapPanel?.dataset.mobileOpen === 'true') {
          setMobileSheetOpen(false);
        }
      } else if (state.view === 'reveal') {
        if ((e.code === 'Space' || e.key === 'Enter') && tag !== 'A' && tag !== 'BUTTON') {
          e.preventDefault();
          advanceAfterReveal();
        }
      }
    });
  }

  // ── Boot Catalog & Start ─────────────────────────────────────────────────

  async function bootCatalog() {
    try {
      const raw = await loadStreetViewCatalog();
      const list = Array.isArray(raw)
        ? raw
        : (raw?.nodes || raw?.panoramas || raw?.items || []);
      if (list.length > 0) {
        state.catalog = list.map(normalizeNode);
        state.catalogLoaded = true;
      }
    } catch {
      // Fall back cleanly to built-in curated Warcraft landmarks
    }

    if (els.catalogPill) {
      const liveNodes = state.catalog.filter(n => n.hasLivePano);
      const sourceList = liveNodes.length > 0 ? liveNodes : state.catalog;
      const regionsCount = new Set(sourceList.map(n => n.region)).size;
      els.catalogPill.textContent = liveNodes.length > 0
        ? `${liveNodes.length} Live 360° Panoramas · ${regionsCount} Continents`
        : `${state.catalog.length} Panoramas · ${regionsCount} Continents`;
    }
  }

  initCompassStrip();
  renderLobbyStats();
  syncLobbyControls();
  updateDailyCountdown();
  setInterval(updateDailyCountdown, 1000);
  checkIncomingChallenge();
  setupGyroCapability();
  bindEvents();
  catalogReadyPromise = bootCatalog();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWoWGuesser, { once: true });
  } else {
    initWoWGuesser();
  }
}
