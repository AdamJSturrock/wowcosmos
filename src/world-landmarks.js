import { escape } from './cartography.js';
import { activeInstanceChart } from './instances.js';
import { chartPoint, localZoneChart, regionChart, worldChart } from './map-projection.js';
import { dornCutawayReveal } from './retail-dorn-surface.js';
import { SWORD_PLACEMENT } from './silithus-sword.js';

const ERA_ALIASES = {
  classic: 'classic',
  vanilla: 'classic',
  forever: 'forever',
  tbc: 'burning-crusade',
  bc: 'burning-crusade',
  'burning-crusade': 'burning-crusade',
  wotlk: 'wrath',
  wrath: 'wrath',
  cata: 'cataclysm',
  cataclysm: 'cataclysm',
  mop: 'mists',
  pandaria: 'mists',
  mists: 'mists',
  wod: 'warlords',
  warlords: 'warlords',
  legion: 'legion',
  bfa: 'battle-for-azeroth',
  'battle-for-azeroth': 'battle-for-azeroth',
  sl: 'shadowlands',
  shadowlands: 'shadowlands',
  df: 'dragonflight',
  dragonflight: 'dragonflight',
  tww: 'the-war-within',
  'the-war-within': 'the-war-within',
  midnight: 'midnight',
};

const ALL_ERAS = [
  'classic', 'forever', 'burning-crusade', 'wrath', 'cataclysm', 'mists',
  'warlords', 'legion', 'battle-for-azeroth', 'shadowlands', 'dragonflight',
  'the-war-within', 'midnight',
];

const TBC_ONWARD = [
  'burning-crusade', 'wrath', 'cataclysm', 'mists', 'warlords', 'legion',
  'battle-for-azeroth', 'shadowlands', 'dragonflight', 'the-war-within', 'midnight',
];

const WRATH_TO_WOD = ['wrath', 'cataclysm', 'mists', 'warlords'];

const WRATH_ONWARD = [
  'wrath', 'cataclysm', 'mists', 'warlords', 'legion',
  'battle-for-azeroth', 'shadowlands', 'dragonflight', 'the-war-within', 'midnight',
];

const LEGION_TO_DF = ['legion', 'battle-for-azeroth', 'shadowlands', 'dragonflight'];

const LEGION_ONWARD = [
  'legion', 'battle-for-azeroth', 'shadowlands', 'dragonflight', 'the-war-within', 'midnight',
];

const TWW_ONWARD = ['the-war-within', 'midnight'];

/**
 * Normalize an expansion object or era identifier/shorthand alias into a canonical expansion ID.
 */
export function normalizeEraId(expansionOrId) {
  const raw = typeof expansionOrId === 'string'
    ? expansionOrId
    : expansionOrId?.id || 'midnight';
  const key = String(raw).trim().toLowerCase();
  return ERA_ALIASES[key] || key;
}

/**
 * Era-phased iconic World Map landmarks & monuments, each wired to its matching
 * Blizzard CASC 3D monument showcase ID in showcase-3d-manifest.js / live R2.
 */
export const WORLD_LANDMARKS = [
  {
    id: 'dalaran',
    showcaseId: 'dalaran',
    name: 'Floating Dalaran',
    lighting: 'void',
    floating: true,
    accent: '#b88aff',
    mesh3d: {
      baseHeight: 0.062,
      zoomDamp: 0.30,
      hover: 0.028,
      bobAmp: 0.0028,
      bobSpeed: 0.0012,
      bobPhase: 3.1,
      tiltNorth: 0.62,
      tiltEast: 0.0,
      yaw: 0.25,
      spinSpeed: 0.00018,
      aspectX: 0.62,
      shadowRadius: 0.034,
      shadowOpacity: 0.38,
    },
    phases: [
      {
        eras: WRATH_TO_WOD,
        world: 'azeroth',
        region: 'northrend',
        zone: 'crystalsong-forest',
        zoneUv: [0.30, 0.39],
        regionAnchor: [0.48435, 0.42325],
        eraNote: 'Hovering above Crystalsong Forest',
        variant: 'northrend',
      },
      {
        eras: LEGION_TO_DF,
        world: 'azeroth',
        region: 'broken-isles',
        zone: 'dalaran-broken-isles',
        zoneUv: [0.5, 0.5],
        regionAnchor: [0.45855, 0.64655],
        eraNote: 'Floating above the Broken Isles',
        variant: 'broken-isles',
      },
    ],
  },
  {
    id: 'dark-portal',
    showcaseId: 'dark-portal',
    name: 'The Dark Portal',
    lighting: 'fel',
    floating: false,
    accent: '#42f27a',
    mesh3d: {
      baseHeight: 0.062,
      slabHeight: 0.11,
      zoomDamp: 0.30,
      sink: 0.04,
      tiltNorth: 0.72,
      tiltEast: 0.0,
      yaw: 0.18,
      aspectX: 1.05,
      shadowRadius: 0.036,
      shadowOpacity: 0.40,
    },
    phases: [
      {
        eras: ['warlords'],
        world: 'azeroth',
        region: 'eastern-kingdoms',
        zone: 'blasted-lands',
        zoneUv: [0.549, 0.50],
        eraNote: 'Blasted Lands · Iron Horde Red Portal',
        variant: 'iron-horde',
        lighting: 'ember',
        accent: '#ff6432',
        emissiveTint: [1.0, 0.28, 0.08, 0.94],
      },
      {
        eras: ALL_ERAS.filter(era => era !== 'warlords'),
        world: 'azeroth',
        region: 'eastern-kingdoms',
        zone: 'blasted-lands',
        zoneUv: [0.549, 0.50],
        eraNote: 'Blasted Lands · Eastern Kingdoms',
        variant: 'fel',
      },
      {
        eras: TBC_ONWARD,
        world: 'outland',
        region: 'outland',
        zone: 'hellfire-peninsula',
        zoneUv: [0.888, 0.495],
        eraNote: 'Hellfire Peninsula · Stair of Destiny',
        variant: 'fel',
      },
    ],
  },
  {
    id: 'naxxramas',
    showcaseId: 'naxxramas',
    name: 'Naxxramas',
    lighting: 'fel',
    floating: true,
    accent: '#6cf08c',
    mesh3d: {
      baseHeight: 0.068,
      zoomDamp: 0.30,
      hover: 0.028,
      bobAmp: 0.0028,
      bobSpeed: 0.0014,
      bobPhase: 0.4,
      tiltNorth: 0.66,
      tiltEast: -0.05,
      yaw: -0.50,
      aspectX: 1.08,
      shadowRadius: 0.040,
      shadowOpacity: 0.44,
    },
    phases: [
      {
        eras: ['classic', 'forever', 'burning-crusade'],
        world: 'azeroth',
        region: 'eastern-kingdoms',
        zone: 'eastern-plaguelands',
        zoneUv: [0.395, 0.258],
        eraNote: 'Floating over Eastern Plaguelands',
        variant: 'plaguelands',
      },
      {
        eras: WRATH_ONWARD,
        world: 'azeroth',
        region: 'northrend',
        zone: 'dragonblight',
        zoneUv: [0.87, 0.51],
        eraNote: 'Dread Citadel over Dragonblight',
        variant: 'dragonblight',
      },
    ],
  },
  {
    id: 'acherus',
    showcaseId: 'acherus',
    name: 'Acherus: The Ebon Hold',
    lighting: 'frost',
    floating: true,
    accent: '#68d8ff',
    mesh3d: {
      baseHeight: 0.058,
      zoomDamp: 0.30,
      hover: 0.026,
      bobAmp: 0.0026,
      bobSpeed: 0.0015,
      bobPhase: 1.9,
      tiltNorth: 0.66,
      tiltEast: 0.04,
      yaw: -0.40,
      aspectX: 0.72,
      shadowRadius: 0.032,
      shadowOpacity: 0.40,
    },
    phases: [
      {
        eras: WRATH_TO_WOD,
        world: 'azeroth',
        region: 'eastern-kingdoms',
        zone: 'eastern-plaguelands',
        zoneUv: [0.835, 0.495],
        eraNote: 'Hovering over Eastern Plaguelands',
        variant: 'plaguelands',
      },
      {
        eras: LEGION_ONWARD,
        world: 'azeroth',
        region: 'broken-isles',
        zone: 'broken-shore',
        zoneUv: [0.76, 0.56],
        eraNote: 'Hovering above the Broken Shore',
        variant: 'broken-shore',
      },
    ],
  },
  {
    id: 'frozen-throne',
    showcaseId: 'frozen-throne',
    name: 'The Frozen Throne',
    lighting: 'frost',
    floating: false,
    accent: '#82e2ff',
    mesh3d: {
      baseHeight: 0.062,
      zoomDamp: 0.30,
      sink: 0.03,
      tiltNorth: 0.70,
      tiltEast: 0.0,
      yaw: 0.34,
      aspectX: 0.58,
      shadowRadius: 0.030,
      shadowOpacity: 0.38,
    },
    phases: [
      {
        eras: WRATH_ONWARD,
        world: 'azeroth',
        region: 'northrend',
        zone: 'icecrown',
        zoneUv: [0.538, 0.871],
        eraNote: 'Icecrown Citadel · Northrend',
        variant: 'icecrown',
      },
    ],
  },
  {
    id: 'beledar',
    showcaseId: 'beledar',
    name: 'Beledar',
    lighting: 'gold',
    floating: true,
    accent: '#ffd86b',
    mesh3d: {
      baseHeight: 0.064,
      zoomDamp: 0.30,
      hover: 0.028,
      bobAmp: 0.0030,
      bobSpeed: 0.0013,
      bobPhase: 4.5,
      tiltNorth: 0.62,
      tiltEast: 0.0,
      yaw: 0.0,
      spinSpeed: 0.00028,
      aspectX: 0.55,
      shadowRadius: 0.030,
      shadowOpacity: 0.36,
    },
    phases: [
      {
        eras: TWW_ONWARD,
        world: 'azeroth',
        region: 'khaz-algar',
        zone: 'hallowfall',
        zoneUv: [0.53, 0.36],
        surfaceWorldAnchor: [0.214, 1.076],
        eraNote: 'Hallowfall · Shifting Crystal Star',
        variant: 'hallowfall',
      },
    ],
  },
  {
    id: 'sword-of-sargeras',
    showcaseId: 'sword-of-sargeras',
    name: 'The Sword of Sargeras',
    lighting: 'ember',
    floating: false,
    integrated3D: true,
    accent: '#ff7034',
    mesh3d: {
      ...SWORD_PLACEMENT,
      aspectX: 0.77,
    },
    phases: [
      {
        eras: LEGION_ONWARD,
        world: 'azeroth',
        region: 'kalimdor',
        zone: 'silithus',
        zoneUv: [0.509, 0.464],
        excludeZones: ['silithus-before-the-wound'],
        eraNote: 'The Wound · Silithus',
        variant: 'gorribal',
      },
    ],
  },
  {
    id: 'nordrassil',
    showcaseId: 'nordrassil',
    name: 'Nordrassil, The World Tree',
    lighting: 'gold',
    floating: false,
    accent: '#98e878',
    mesh3d: {
      baseHeight: 0.074,
      zoomDamp: 0.30,
      sink: 0.04,
      tiltNorth: 0.68,
      tiltEast: 0.0,
      yaw: 0.18,
      aspectX: 0.82,
      shadowRadius: 0.044,
      shadowOpacity: 0.42,
    },
    phases: [
      {
        eras: ALL_ERAS,
        world: 'azeroth',
        region: 'kalimdor',
        zone: 'mount-hyjal',
        zoneUv: [0.625, 0.24],
        regionAnchor: [0.556, 0.285],
        eraNote: 'Mount Hyjal · Kalimdor',
        variant: 'hyjal',
      },
    ],
  },
];

export const WORLD_LANDMARK_BY_ID = new Map(WORLD_LANDMARKS.map(item => [item.id, item]));

/**
 * Resolve all active landmark placements for a given expansion/era (and optional world/zone filter).
 */
export function getActiveLandmarks(expansionOrId, { world = null, zone = null, edition = null } = {}) {
  const era = normalizeEraId(expansionOrId);
  const resolved = [];
  for (const landmark of WORLD_LANDMARKS) {
    for (const phase of landmark.phases) {
      if (!phase.eras.includes(era)) continue;
      if (world && phase.world !== world) continue;
      if (zone && phase.excludeZones?.includes(zone)) continue;
      if (edition && edition !== 'retail' && landmark.id === 'sword-of-sargeras') continue;
      resolved.push({
        id: landmark.id,
        showcaseId: landmark.showcaseId,
        name: landmark.name,
        floating: landmark.floating,
        integrated3D: Boolean(landmark.integrated3D),
        lighting: phase.lighting || landmark.lighting,
        accent: phase.accent || landmark.accent,
        world: phase.world,
        region: phase.region,
        zone: phase.zone,
        zoneUv: phase.zoneUv,
        detailZoneUv: phase.detailZoneUv,
        regionAnchor: phase.regionAnchor,
        surfaceWorldAnchor: phase.surfaceWorldAnchor,
        eraNote: phase.eraNote,
        variant: phase.variant || 'default',
        emissiveTint: phase.emissiveTint || null,
        mesh3d: landmark.mesh3d || null,
        era,
      });
    }
  }
  return resolved;
}

/**
 * Resolve active 3D monument placements (with chart coordinates) to render directly in WebGL
 * above the 2D map artwork for the current world/expansion/zone.
 */
export function active3DLandmarksForState(state, { world = 'azeroth', scale = 1 } = {}) {
  if (!state?.catalog) return [];
  if (state.layoutEditing || state.city || activeInstanceChart(state)) return [];
  const active = getActiveLandmarks(state.expansion, {
    world,
    zone: state.zone,
    edition: state.edition,
  });
  const placements = [];
  for (const entry of active) {
    if (state.zone && entry.zone !== state.zone && entry.region !== state.region) continue;
    const site = landmarkChartPoint(state.catalog, entry, {
      scale,
      activeRegion: state.region,
      activeZone: state.zone,
    });
    if (!site) continue;
    placements.push({
      id: entry.id,
      showcaseId: entry.showcaseId,
      name: entry.name,
      floating: entry.floating,
      variant: entry.variant,
      emissiveTint: entry.emissiveTint,
      placement: entry.mesh3d || {},
      site,
    });
  }
  return placements;
}

/**
 * Look up a specific landmark's active metadata for the current expansion & world.
 */
export function resolveWorldLandmark(id, expansionOrId, { world = 'azeroth', zone = null } = {}) {
  const active = getActiveLandmarks(expansionOrId, { world, zone });
  return active.find(item => item.id === id)
    || getActiveLandmarks(expansionOrId, { zone }).find(item => item.id === id)
    || WORLD_LANDMARK_BY_ID.get(id)
    || null;
}

/**
 * Compute chart coordinates [x, y] for an active landmark placement inside the given catalog.
 */
export function landmarkChartPoint(catalog, entry, { scale = 1, activeRegion = null, activeZone = null } = {}) {
  if (!catalog || !entry) return null;
  if (entry.surfaceWorldAnchor && activeRegion !== entry.region && activeZone !== entry.zone && scale < dornCutawayReveal[0]) {
    return chartPoint(worldChart, ...entry.surfaceWorldAnchor);
  }
  const region = catalog.regionById.get(entry.region);
  if (!region) return null;
  const zone = entry.zone && catalog.zoneById.get(entry.zone);
  const useDetailOffset = Boolean(entry.detailZoneUv && (activeRegion === entry.region || activeZone === entry.zone));
  const uv = useDetailOffset ? entry.detailZoneUv : entry.zoneUv;
  if (zone && uv && zone.bounds) {
    return chartPoint(localZoneChart(region, zone), uv[0], uv[1]);
  }
  if (entry.regionAnchor) {
    return chartPoint(regionChart(region), entry.regionAnchor[0], entry.regionAnchor[1]);
  }
  if (zone?.anchor) {
    return chartPoint(regionChart(region), zone.anchor[0], zone.anchor[1]);
  }
  return null;
}

/**
 * Hand-crafted miniature architectural SVG emblems centered at (0, 0).
 */
export function landmarkEmblemSvg(id, variant = 'default') {
  switch (id) {
    case 'dalaran':
      return `
        <g class="wl-glyph wl-glyph--dalaran">
          <ellipse class="wl-shadow" cx="0" cy="11.5" rx="7.5" ry="2.4"/>
          <path d="M-7.2 3.2 L0 10.6 L7.2 3.2 Z" fill="#5e4e6e" stroke="#231932" stroke-width="1"/>
          <path d="M-4.6 3.2 L0 9.6 L4.6 3.2 Z" fill="#7c688f"/>
          <path d="M-8 3.2 Q0 -7.4 8 3.2 Z" fill="#8b5cf6" fill-opacity=".34" stroke="#d8b4fe" stroke-width="1"/>
          <path d="M-5.2 2.8 V-2.2 L-3.6 -5.4 L-2 -2.2 V2.8 Z" fill="#e9d8fd" stroke="#3b1d68" stroke-width=".75"/>
          <path d="M2 2.8 V-2.2 L3.6 -5.4 L5.2 -2.2 V2.8 Z" fill="#e9d8fd" stroke="#3b1d68" stroke-width=".75"/>
          <path d="M-2.4 3 V-4.2 L0 -9.4 L2.4 -4.2 V3 Z" fill="#f7eaff" stroke="#3b1d68" stroke-width=".85"/>
          <path d="M-1.5 -4.2 L0 -9.4 L1.5 -4.2 Z" fill="#a855f7"/>
          <circle cx="0" cy="-9.6" r="1.2" fill="#ffe28a"/>
          <circle cx="-6.6" cy="6.6" r="1.1" fill="#d8b4fe"/>
          <circle cx="6.4" cy="5.8" r=".95" fill="#c084fc"/>
        </g>`;

    case 'dark-portal': {
      const ironHorde = variant === 'iron-horde';
      const vortexOuter = ironHorde ? '#ff5422' : '#2ee86c';
      const vortexInner = ironHorde ? '#ffd26a' : '#b7ff9e';
      const rimGlow = ironHorde ? '#ff8b4c' : '#6bff99';
      return `
        <g class="wl-glyph wl-glyph--dark-portal${ironHorde ? ' is-iron-horde' : ''}">
          <ellipse cx="0" cy="1.2" rx="5.2" ry="7.4" fill="${vortexOuter}" fill-opacity=".86"/>
          <ellipse cx="0" cy="1.4" rx="2.9" ry="5.1" fill="${vortexInner}"/>
          <path d="M-9.2 9.4 V-5.2 L-6.2 -9.4 L-3.2 -5.8 V9.4 Z" fill="#464d56" stroke="#181c22" stroke-width=".95"/>
          <path d="M9.2 9.4 V-5.2 L6.2 -9.4 L3.2 -5.8 V9.4 Z" fill="#464d56" stroke="#181c22" stroke-width=".95"/>
          <path d="M-7.2 -5.2 Q0 -10.8 7.2 -5.2 L5.2 -3.4 Q0 -7.2 -5.2 -3.4 Z" fill="#5e6772" stroke="#181c22" stroke-width=".9"/>
          <path d="M-10.5 9.4 H10.5 V11.2 H-10.5 Z" fill="#32373e" stroke="#14171c" stroke-width=".8"/>
          <circle cx="0" cy="-6.8" r="1.3" fill="${rimGlow}"/>
        </g>`;
    }

    case 'naxxramas':
      return `
        <g class="wl-glyph wl-glyph--naxxramas">
          <ellipse class="wl-shadow" cx="0" cy="11.2" rx="8.2" ry="2.3"/>
          <path d="M-9.5 1.8 L0 9.6 L9.5 1.8 L0 -10.2 Z" fill="#2c353a" stroke="#121719" stroke-width=".95"/>
          <path d="M-6.4 1.4 L0 -7.6 L6.4 1.4 Z" fill="#445258"/>
          <path d="M-9.2 1.8 L-11 -3.6 L-6.4 -.6 Z" fill="#374348" stroke="#121719" stroke-width=".8"/>
          <path d="M9.2 1.8 L11 -3.6 L6.4 -.6 Z" fill="#374348" stroke="#121719" stroke-width=".8"/>
          <path d="M-3.4 2.4 L0 7.6 L3.4 2.4 L0 -3.2 Z" fill="#3be874" fill-opacity=".88"/>
          <path d="M-1.5 2.1 L0 5.0 L1.5 2.1 L0 -.9 Z" fill="#d8ffbe"/>
          <path d="M-6.8 1.8 H6.8" stroke="#68f596" stroke-width="1.05"/>
        </g>`;

    case 'acherus':
      return `
        <g class="wl-glyph wl-glyph--acherus">
          <ellipse class="wl-shadow" cx="0" cy="11.4" rx="7.6" ry="2.2"/>
          <path d="M-8.8 1.2 L-11.2 -4.2 L-4.8 -1.8 L0 -10.4 L4.8 -1.8 L11.2 -4.2 L8.8 1.2 L0 9.4 Z" fill="#232c3b" stroke="#0d131c" stroke-width=".95"/>
          <path d="M-4.6 -1.2 L0 -8.4 L4.6 -1.2 L0 6.2 Z" fill="#36465e"/>
          <path d="M-2.5 0 L0 -4.8 L2.5 0 L0 5.6 Z" fill="#49ccff"/>
          <path d="M-1.1 .2 L0 -2.6 L1.1 .2 L0 3.2 Z" fill="#e0f8ff"/>
          <circle cx="-6.8" cy="-1.2" r="1.05" fill="#6ce0ff"/>
          <circle cx="6.8" cy="-1.2" r="1.05" fill="#6ce0ff"/>
        </g>`;

    case 'frozen-throne':
      return `
        <g class="wl-glyph wl-glyph--frozen-throne">
          <path d="M-9.6 9.8 L-7.2 -3.6 L-4.6 1.2 L-2.4 -8.2 L0 -11.4 L2.4 -8.2 L4.6 1.2 L7.2 -3.6 L9.6 9.8 Z" fill="#2c3a4c" stroke="#101824" stroke-width=".95"/>
          <path d="M-5.2 9.8 L-2.6 -5.2 L0 -9.8 L2.6 -5.2 L5.2 9.8 Z" fill="#465e7a"/>
          <path d="M-2.2 9.8 L0 -6.4 L2.2 9.8 Z" fill="#7be0ff"/>
          <path d="M-.9 9.8 L0 -3.4 L.9 9.8 Z" fill="#e8fbff"/>
          <circle cx="0" cy="-10.4" r="1.4" fill="#9ae8ff"/>
          <path d="M-10.2 9.8 H10.2" stroke="#8ad8f8" stroke-width="1.2" stroke-linecap="round"/>
        </g>`;

    case 'beledar':
      return `
        <g class="wl-glyph wl-glyph--beledar">
          <circle cx="0" cy="0" r="9.4" fill="#ffd96b" fill-opacity=".20"/>
          <path d="M0 -11.2 L7.2 -1.2 L0 11.2 L-7.2 -1.2 Z" fill="#ffb838" stroke="#42220b" stroke-width=".9"/>
          <path d="M0 -11.2 L7.2 -1.2 L0 1.4 Z" fill="#fff0a6"/>
          <path d="M0 -11.2 L-7.2 -1.2 L0 1.4 Z" fill="#ffd464"/>
          <path d="M0 11.2 L7.2 -1.2 L0 1.4 Z" fill="#8b5cf6" fill-opacity=".75"/>
          <path d="M0 11.2 L-7.2 -1.2 L0 1.4 Z" fill="#e08e28"/>
          <path d="M0 -5.6 L3.0 -.4 L0 5.4 L-3.0 -.4 Z" fill="#fffbe0"/>
        </g>`;

    case 'sword-of-sargeras':
      return `
        <g class="wl-glyph wl-glyph--sword">
          <ellipse cx="0" cy="8.2" rx="7.8" ry="2.8" fill="#ff5b24" fill-opacity=".42" stroke="#ffb85c" stroke-width=".9"/>
          <path d="M-2.6 8.2 L-3.4 -1.6 L3.4 -1.6 L2.6 8.2 Z" fill="#2d2635" stroke="#d8a258" stroke-width=".85"/>
          <path d="M0 7.6 V-1.2" stroke="#ff7c30" stroke-width="1.4" stroke-linecap="round"/>
          <path d="M-9.6 -5.2 Q-4.5 -.6 0 -2.4 Q4.5 -.6 9.6 -5.2 Q5.4 1.6 0 0.2 Q-5.4 1.6 -9.6 -5.2 Z" fill="#c9934c" stroke="#2c1914" stroke-width=".85"/>
          <rect x="-1.3" y="-7.6" width="2.6" height="5.4" rx=".8" fill="#4b2928" stroke="#d8a258" stroke-width=".7"/>
          <path d="M-3.6 -9.8 Q0 -6.4 3.6 -9.8 L2 -7.4 L-2 -7.4 Z" fill="#e0ad62" stroke="#2c1914" stroke-width=".75"/>
          <circle cx="0" cy="-1.4" r="1.4" fill="#ffb84d"/>
        </g>`;

    case 'nordrassil':
      return `
        <g class="wl-glyph wl-glyph--nordrassil">
          <path d="M-6.4 9.8 Q-2.2 6.8 -2.2 1.8 H2.2 Q2.2 6.8 6.4 9.8 Q2.2 8.8 0 9.6 Q-2.2 8.8 -6.4 9.8 Z" fill="#a87c4f" stroke="#2b1e10" stroke-width=".9"/>
          <circle cx="-4.8" cy="-1.6" r="4.8" fill="#2e8b4e" stroke="#143a21" stroke-width=".85"/>
          <circle cx="4.8" cy="-1.6" r="4.8" fill="#2e8b4e" stroke="#143a21" stroke-width=".85"/>
          <circle cx="0" cy="-5.2" r="5.6" fill="#44b566" stroke="#143a21" stroke-width=".85"/>
          <circle cx="-1.4" cy="-6.2" r="2.6" fill="#9cf08e" fill-opacity=".65"/>
          <circle cx="2.6" cy="-3.2" r="1.2" fill="#ffe68a"/>
          <circle cx="-3.6" cy="-3.0" r="1.0" fill="#ffe68a"/>
          <circle cx="0" cy="-8.6" r="1.15" fill="#fff4b8"/>
        </g>`;

    default:
      return `<circle r="8" fill="#d9b166" stroke="#1b1424" stroke-width="1.2"/>`;
  }
}

function tooltipSvg(name, subtitle, x, y, width, height) {
  const titleText = escape(name);
  const subText = escape(subtitle);
  const maxChars = Math.max(name.length, subtitle.length);
  const boxW = Math.max(138, Math.min(268, Math.round(maxChars * 6.3 + 28)));
  const boxH = 38;
  const placeBelow = y < 74;
  const dy = placeBelow ? 24 : -(24 + boxH);
  const halfW = boxW / 2;
  let shiftX = 0;
  if (x - halfW < 10) shiftX = 10 - (x - halfW);
  else if (x + halfW > width - 10) shiftX = (width - 10) - (x + halfW);
  return `<g class="world-landmark-tip" transform="translate(${shiftX.toFixed(1)},${dy.toFixed(1)})" aria-hidden="true">
    <rect x="${(-halfW).toFixed(1)}" y="0" width="${boxW}" height="${boxH}" rx="7"/>
    <text class="world-landmark-tip-title" x="0" y="15">${titleText}</text>
    <text class="world-landmark-tip-sub" x="0" y="29.5">${subText}</text>
  </g>`;
}

/**
 * Render an invisible, immersion-preserving clickable hit region hugging the 3D Sword of Sargeras
 * directly on the Azeroth globe (no icon badges, no target circles, no intrusive tooltip boxes).
 */
function integratedSwordOverlay(entry, swordHit) {
  const { base, pommel } = swordHit;
  const bx = base[0], by = base[1];
  const px = pommel[0], py = pommel[1];
  const len = Math.max(24, Math.hypot(px - bx, py - by));
  const hitWidth = Math.max(26, Math.min(54, len * .42));
  const aria = escape(`${entry.name} — ${entry.eraNote} · Click to inspect in 3D`);
  return `<g class="map-target world-landmark world-landmark--3d world-landmark--sword-3d" data-action="world-landmark" data-id="${entry.id}"
      data-showcase="${entry.showcaseId}" role="button" tabindex="0" aria-label="${aria}" style="--wl-accent:${entry.accent}">
    <title>${aria}</title>
    <line class="wl-sword-hit" x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}"
      stroke-width="${hitWidth.toFixed(1)}"/>
  </g>`;
}

/**
 * Render transparent, immersion-preserving clickable hit targets tightly hugging each
 * live 3D monument floating or standing above the 2D artwork map.
 */
export function worldLandmarksOverlay(state, project, width, height, scale = 1, swordHit = null, landmarkHits = null) {
  if (!state || !state.catalog || !project) return '';
  if (state.cinematic || state.audioTour?.tour || state.layoutEditing || state.city) return '';
  if (activeInstanceChart(state)) return '';

  const selectedRegion = state.catalog.regionById.get(state.region);
  const currentWorld = selectedRegion?.world || 'azeroth';
  if (currentWorld !== 'azeroth' && currentWorld !== 'outland') return '';
  if (selectedRegion?.diagram || selectedRegion?.standaloneChart) return '';

  const active = getActiveLandmarks(state.expansion, {
    world: currentWorld,
    zone: state.zone,
    edition: state.edition,
  });
  if (!active.length) return '';

  const items = [];

  for (const entry of active) {
    // When zoomed into a specific zone, skip landmarks from unrelated regions so maps stay clean.
    if (state.zone && entry.zone !== state.zone && entry.region !== state.region) continue;

    // Integrate The Sword of Sargeras directly over the 3D blade when rendered on the globe.
    const hit3d = landmarkHits?.get?.(entry.id) || (entry.integrated3D ? swordHit : null);
    if (entry.integrated3D && hit3d?.visible) {
      items.push(integratedSwordOverlay(entry, hit3d));
      continue;
    }

    const aria = escape(`${entry.name} — ${entry.eraNote} · Click to inspect in 3D`);

    if (hit3d?.visible) {
      const rx = Math.max(16, Math.min(72, hit3d.rx * 1.05));
      const ry = Math.max(16, Math.min(72, hit3d.ry * 1.05));
      items.push(`<g class="map-target world-landmark world-landmark--3d world-landmark--${entry.id}" data-action="world-landmark"
          data-id="${entry.id}" data-showcase="${entry.showcaseId}" data-variant="${escape(entry.variant)}"
          role="button" tabindex="0" aria-label="${aria}" transform="translate(${hit3d.cx.toFixed(1)},${hit3d.cy.toFixed(1)})"
          style="--wl-accent:${entry.accent}">
        <title>${aria}</title>
        <ellipse class="world-landmark-hit" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}"/>
      </g>`);
      continue;
    }

    const chart = landmarkChartPoint(state.catalog, entry, {
      scale,
      activeRegion: state.region,
      activeZone: state.zone,
    });
    if (!chart) continue;

    const [x, y, depth] = project(chart[0], chart[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y) || depth < 0.16) continue;
    if (x < -28 || x > width + 28 || y < -28 || y > height + 28) continue;

    items.push(`<g class="map-target world-landmark world-landmark--3d world-landmark--${entry.id}" data-action="world-landmark"
        data-id="${entry.id}" data-showcase="${entry.showcaseId}" data-variant="${escape(entry.variant)}"
        role="button" tabindex="0" aria-label="${aria}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"
        style="--wl-accent:${entry.accent}">
      <title>${aria}</title>
      <circle class="world-landmark-hit" r="22"/>
    </g>`);
  }

  if (!items.length) return '';
  return `<g class="world-landmarks-layer" aria-label="World landmarks and monuments">${items.join('')}</g>`;
}

/**
 * Lazy-load the 3D overlay UI strictly on click (0 KB initial Atlas payload).
 */
export async function openWorldLandmark3D(idOrEntry, expansion, overlayEl) {
  const entry = typeof idOrEntry === 'string'
    ? resolveWorldLandmark(idOrEntry, expansion)
    : idOrEntry;
  if (!entry || !overlayEl) return false;
  const ui = await import('./boss-viewer-3d-ui.js');
  const controller = ui.createBoss3DOverlayController(overlayEl);
  if (!controller?.openShowcase) return false;
  return controller.openShowcase(entry.showcaseId, {
    title: entry.name,
    subtitle: entry.eraNote || '',
    kicker: 'World Monument · 3D',
    lighting: entry.lighting || 'gold',
    triggerSplash: true,
  });
}
