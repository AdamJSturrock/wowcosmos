// Azeroth Street View Catalog, Spatial Utilities & Procedural 360° Vista Renderer.
// Zero external dependencies. Supports live R2 CASC-baked panoramas with seamless
// fallback to 65 hand-curated iconic Warcraft viewpoints across all major continents.

import {
  STREETVIEW_INSTANCES,
  RAVENS_VIEW_PRESETS,
  getStreetViewInstance,
  getRavensViewPreset,
} from './streetview-instances.js';

export const STREETVIEW_CDN_BASE = 'https://models.wowcosmos.com/streetview';

export const STREETVIEW_ERA_ORDER = [
  'classic',
  'burning-crusade',
  'wrath',
  'cataclysm',
  'mists',
  'warlords',
  'legion',
  'battle-for-azeroth',
  'shadowlands',
  'dragonflight',
  'the-war-within',
  'midnight',
  'forever',
];

const ERA_ALL = [...STREETVIEW_ERA_ORDER];
const ERA_POST_TBC = STREETVIEW_ERA_ORDER.filter(e => e !== 'classic' && e !== 'forever');
const ERA_POST_WRATH = ERA_POST_TBC.slice(1);
const ERA_POST_MISTS = ERA_POST_TBC.slice(3);
const ERA_POST_WOD = ERA_POST_TBC.slice(4);
const ERA_POST_LEGION = ERA_POST_TBC.slice(5);
const ERA_POST_BFA = ERA_POST_TBC.slice(6);
const ERA_POST_DF = ERA_POST_TBC.slice(8);
const ERA_POST_TWW = ERA_POST_TBC.slice(9);
const ERA_PRE_BURNING = ['classic', 'burning-crusade', 'wrath', 'cataclysm', 'mists', 'warlords', 'legion', 'forever'];

export const STREETVIEW_REGIONS = {
  'eastern-kingdoms': { id: 'eastern-kingdoms', name: 'Eastern Kingdoms', world: 'azeroth', bounds: [0.797, 0.302, 0.960, 0.788] },
  kalimdor: { id: 'kalimdor', name: 'Kalimdor', world: 'azeroth', bounds: [0.050, 0.302, 0.292, 0.813] },
  outland: { id: 'outland', name: 'Outland', world: 'outland', bounds: [0.08, 0.10, 0.92, 0.90] },
  northrend: { id: 'northrend', name: 'Northrend', world: 'azeroth', bounds: [0.374, 0.030, 0.616, 0.285] },
  pandaria: { id: 'pandaria', name: 'Pandaria', world: 'azeroth', bounds: [0.381, 0.676, 0.585, 0.944] },
  draenor: { id: 'draenor', name: 'Draenor', world: 'draenor', bounds: [0.08, 0.10, 0.92, 0.90] },
  'broken-isles': { id: 'broken-isles', name: 'Broken Isles', world: 'azeroth', bounds: [0.518, 0.297, 0.654, 0.527] },
  'kul-tiras': { id: 'kul-tiras', name: 'Kul Tiras', world: 'azeroth', bounds: [0.646, 0.387, 0.773, 0.576] },
  zandalar: { id: 'zandalar', name: 'Zandalar', world: 'azeroth', bounds: [0.488, 0.539, 0.594, 0.717] },
  'dragon-isles': { id: 'dragon-isles', name: 'Dragon Isles', world: 'azeroth', bounds: [0.670, 0.080, 0.837, 0.328] },
  'khaz-algar': { id: 'khaz-algar', name: 'Khaz Algar', world: 'azeroth', bounds: [0.181, 0.760, 0.374, 0.930] },
  quelthalas: { id: 'quelthalas', name: "Quel'Thalas", world: 'azeroth', bounds: [0.862, 0.303, 0.943, 0.467] },
};

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

function continentToWorldUv(regionId, cu, cv) {
  const region = STREETVIEW_REGIONS[regionId];
  if (!region) return [round4(cu), round4(cv)];
  const [l, t, r, b] = region.bounds;
  return [round4(l + (r - l) * cu), round4(t + (b - t) * cv)];
}

/**
 * Exact 2D WoW yard distance between two [x, y, z] world positions.
 */
export function wowYardsBetween(posA, posB) {
  if (!Array.isArray(posA) || !Array.isArray(posB)) return 0;
  const dx = Number(posA[0] || 0) - Number(posB[0] || 0);
  const dy = Number(posA[1] || 0) - Number(posB[1] || 0);
  return Math.hypot(dx, dy);
}

/**
 * Compute compass bearing in degrees [0..360) from posA to posB in WoW coords
 * (WoW +X is North, -Y is East).
 */
export function wowBearingBetween(posA, posB) {
  const dNorth = Number(posB[0] || 0) - Number(posA[0] || 0);
  const dEast = -(Number(posB[1] || 0) - Number(posA[1] || 0));
  const deg = (Math.atan2(dEast, dNorth) * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

// Maps live CASC baker panorama IDs (models.wowcosmos.com/streetview/manifest.json)
// onto matching curated atlas viewpoints so real Blizzard CASC renders bind seamlessly.
const CASC_PANO_ALIASES = {
  'stormwind-gates': 'ek-stormwind-gates',
  'goldshire-inn': 'ek-goldshire-crossroads',
  'elwynn-crystal-lake': 'ek-elwynn-crystal-lake',
  'ironforge-gates': 'ek-ironforge-gates',
  'blackrock-mountain': 'ek-blackrock-mountain-pass',
  'dark-portal-blasted-lands': 'ek-dark-portal-blasted-lands',
  'stranglethorn-booty-bay': 'ek-booty-bay-harbor',
  'tirisfal-undercity': 'ek-undercity-courtyard',
  'orgrimmar-gates': 'kal-orgrimmar-gate',
  'durotar-valley-of-trials': 'kal-razor-hill-crossroads',
  'barrens-crossroads': 'kal-the-crossroads-barrens',
  'thunder-bluff-mesas': 'kal-thunder-bluff-high-rise',
  'mount-hyjal-nordrassil': 'kal-mount-hyjal-nordrassil',
  'ungoro-crater-rim': 'kal-ungoro-crater-rim',
  'icecrown-glacier': 'nor-icecrown-citadel-gates',
  'crystalsong-dalaran': 'nor-dalaran-krasus',
  'howling-fjord-cliffs': 'nor-valgarde-harbor',
  'nagrand-rolling-hills': 'out-nagrand-oshugun',
  'shattrath-terokkar': 'out-shattrath-terrace',
  'eversong-silvermoon': 'qt-eversong-sunwell-overlook',
  'jade-forest-overlook': 'pan-dawns-blossom',
  'suramar-overlook': 'bi-suramar-promenade',
  'valdrakken-overlook': 'di-valdrakken-aspects',
  'dornogal-isle-of-dorn': 'ka-dornogal-foundation',
};

const CANONICAL_TO_CASC_PANO_ID = new Map(
  Object.entries(CASC_PANO_ALIASES).map(([cascId, canonicalId]) => [canonicalId, cascId])
);

// Curated heading overrides where a baked manifest heading faces the signature Warcraft landmark vista.
const CASC_YAW_OVERRIDES = {
  'stormwind-gates': 325,
  'goldshire-inn': 145,
  'ironforge-gates': 40,
  'blackrock-mountain': 350,
  'dark-portal-blasted-lands': 180,
  'stranglethorn-booty-bay': 145,
  'thunder-bluff-mesas': 25,
  'icecrown-glacier': 155,
  'shattrath-terokkar': 63,
  'nagrand-rolling-hills': 40,
  'suramar-overlook': 45,
  'valdrakken-overlook': 135,
};

// Recalibrated world positions that take precedence over legacy R2 manifest coordinates.
const CASC_SPAWN_POS_OVERRIDES = {
  'goldshire-inn': [-9442, 66, 56.5],
  'blackrock-mountain': [-7940, -1200, 130.0],
  'stranglethorn-booty-bay': [-14295, 540, 10],
  'thunder-bluff-mesas': [-1232, 114, 134.5],
  'icecrown-glacier': [5925, 2125, 642],
  'shattrath-terokkar': [-1920, 5540, -7.0],
  'nagrand-rolling-hills': [-2770, 8480, -31.8],
  'suramar-overlook': [1290, 3595, 25.4],
};

function makeAssets(id, base = STREETVIEW_CDN_BASE, isCasc = false) {
  const cleanBase = String(base || STREETVIEW_CDN_BASE).replace(/\/$/, '');
  return {
    thumb: isCasc ? `${cleanBase}/panos-v2/${id}-thumb.webp` : `${cleanBase}/thumbs/${id}.webp`,
    mid: isCasc ? `${cleanBase}/panos-v2/${id}-mid.webp` : `${cleanBase}/panos/${id}-mid.webp`,
    full: isCasc ? `${cleanBase}/panos-v2/${id}-full.webp` : `${cleanBase}/panos/${id}-full.webp`,
  };
}

function createNode(spec) {
  const worldUv = spec.worldUv || continentToWorldUv(spec.regionId, spec.continentUv[0], spec.continentUv[1]);
  const cascPanoId = CANONICAL_TO_CASC_PANO_ID.get(spec.id) || null;
  const hasLivePano = Boolean(cascPanoId);
  return {
    id: spec.id,
    cascPanoId,
    hasLivePano,
    provider: spec.provider || (hasLivePano ? 'wowcosmos-casc' : 'wowcosmos-curated'),
    name: spec.name,
    subzone: spec.subzone,
    zoneId: spec.zoneId,
    regionId: spec.regionId,
    eraMask: spec.eraMask || ERA_ALL,
    mapId: spec.mapId,
    ...(spec.mapDir ? { mapDir: spec.mapDir } : {}),
    ...(Number.isFinite(spec.wdtFid) ? { wdtFid: spec.wdtFid } : {}),
    ...(Number.isFinite(spec.spawnHintZ) ? { spawnHintZ: spec.spawnHintZ } : {}),
    ...(spec.atmosphere ? { atmosphere: spec.atmosphere } : {}),
    ...(spec.weather ? { weather: spec.weather } : {}),
    worldPos: spec.worldPos,
    zoneUv: spec.zoneUv,
    continentUv: spec.continentUv,
    worldUv,
    northYawDeg: spec.northYawDeg ?? 0,
    defaultYawDeg: Number.isFinite(CASC_YAW_OVERRIDES[cascPanoId])
      ? CASC_YAW_OVERRIDES[cascPanoId]
      : (spec.defaultYawDeg ?? 0),
    difficultyWeight: spec.difficultyWeight,
    loreSnippet: spec.loreSnippet,
    palette: spec.palette,
    tags: spec.tags,
    assets: spec.assets || (cascPanoId ? makeAssets(cascPanoId, STREETVIEW_CDN_BASE, true) : makeAssets(spec.id)),
    links: [],
  };
}

// Raw 65 iconic Warcraft viewpoints (15 Eastern Kingdoms, 12 Kalimdor, 6 Outland,
// 8 Northrend, 5 Pandaria, 4 Draenor, 5 Broken Isles, 4 Kul Tiras & Zandalar,
// 6 Dragon Isles / Khaz Algar / Quel'Thalas).
const RAW_NODES = [
  // =========================================================================
  // EASTERN KINGDOMS (15 nodes — 4 connected chains + iconic landmarks)
  // =========================================================================
  {
    id: 'ek-stormwind-gates',
    name: 'Stormwind Gates',
    subzone: 'Valley of Heroes',
    zoneId: 'stormwind-city',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [-9045, 442, 93],
    zoneUv: [0.7372, 0.9058],
    continentUv: [0.4447, 0.7720],
    northYawDeg: 0,
    defaultYawDeg: 325,
    difficultyWeight: 198,
    loreSnippet: 'Colossal statues of the Sons of Lothar line the stone bridge welcoming travelers into the jewel of the Alliance.',
    palette: ['#2e5f9e', '#a9d0ee', '#7d7a6f', '#e8b959'],
    tags: ['capital', 'alliance', 'city', 'iconic', 'classic', 'bridge'],
  },
  {
    id: 'ek-stormwind-trade',
    name: 'Stormwind Trade District',
    subzone: 'Trade District',
    zoneId: 'stormwind-city',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [-8832, 624, 94],
    zoneUv: [0.61, 0.72],
    continentUv: [0.435, 0.758],
    northYawDeg: 0,
    defaultYawDeg: 40,
    difficultyWeight: 200,
    loreSnippet: 'Cobblestone boulevards, cerulean rooftops, and the gilded lion banners of the bustling Trade District.',
    palette: ['#2d5f9e', '#b6d8f2', '#6f6b63', '#efb84f'],
    tags: ['capital', 'alliance', 'city', 'iconic', 'classic'],
  },
  {
    id: 'ek-stormwind-cathedral',
    name: 'Stormwind Cathedral Square',
    subzone: 'Cathedral Square',
    zoneId: 'stormwind-city',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [-8625, 788, 97],
    zoneUv: [0.51, 0.54],
    continentUv: [0.429, 0.748],
    northYawDeg: 0,
    defaultYawDeg: 28,
    difficultyWeight: 194,
    loreSnippet: 'Sunbeams pierce the soaring white spires of the Cathedral of Light overlooking the tranquil marble plaza.',
    palette: ['#3265a8', '#c8e1f5', '#878379', '#f5d27b'],
    tags: ['capital', 'alliance', 'city', 'temple', 'iconic', 'classic'],
  },
  {
    id: 'ek-goldshire-crossroads',
    name: 'Goldshire Crossroads',
    subzone: 'Goldshire',
    zoneId: 'elwynn-forest',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [-9442, 66, 56.5],
    zoneUv: [0.42, 0.65],
    continentUv: [0.453, 0.786],
    northYawDeg: 0,
    defaultYawDeg: 145,
    difficultyWeight: 196,
    loreSnippet: 'Lantern light spills from Lion’s Pride Inn onto the dirt crossroads shaded by golden Elwynn oaks.',
    palette: ['#3d70a6', '#c9dfbe', '#4f6838', '#f0b857'],
    tags: ['alliance', 'forest', 'town', 'iconic', 'classic'],
  },
  {
    id: 'ek-elwynn-crystal-lake',
    name: 'Crystal Lake Shore',
    subzone: 'Crystal Lake',
    zoneId: 'elwynn-forest',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [-9560, -120, 72],
    zoneUv: [0.54, 0.69],
    continentUv: [0.464, 0.789],
    northYawDeg: 0,
    defaultYawDeg: 45,
    difficultyWeight: 186,
    loreSnippet: 'Still azure waters of Crystal Lake framed by timbered hills just east of Goldshire.',
    palette: ['#3c72a8', '#bcd8cc', '#466a3c', '#e6c26d'],
    tags: ['alliance', 'forest', 'lake', 'iconic', 'classic'],
  },
  {
    id: 'ek-northshire-abbey',
    name: 'Northshire Abbey',
    subzone: 'Northshire Valley',
    zoneId: 'elwynn-forest',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [-8914, -138, 82],
    zoneUv: [0.49, 0.42],
    continentUv: [0.462, 0.768],
    northYawDeg: 0,
    defaultYawDeg: 95,
    difficultyWeight: 192,
    loreSnippet: 'Where countless human heroes first lifted sword and staff beneath the belltower of the Clerics of Northshire.',
    palette: ['#3a6da3', '#c8e2c9', '#4c6d39', '#e8be66'],
    tags: ['alliance', 'forest', 'temple', 'iconic', 'classic'],
  },
  {
    id: 'ek-ironforge-gates',
    name: 'Ironforge Gates',
    subzone: 'Gates of Ironforge',
    zoneId: 'dun-morogh',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [-5042, -812, 495],
    zoneUv: [0.53, 0.35],
    continentUv: [0.478, 0.628],
    northYawDeg: 0,
    defaultYawDeg: 40,
    difficultyWeight: 195,
    loreSnippet: 'Massive bronze braziers blaze against Dun Morogh blizzards along the steep ramp to the mountain gates.',
    palette: ['#344a6b', '#bdd0e3', '#cfd9e3', '#f59e3d'],
    tags: ['capital', 'alliance', 'snow', 'mountain', 'iconic', 'classic'],
  },
  {
    id: 'ek-ironforge-commons',
    name: 'Ironforge Commons',
    subzone: 'The Commons',
    zoneId: 'ironforge',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [-4918, -942, 502],
    zoneUv: [0.31, 0.63],
    continentUv: [0.482, 0.619],
    northYawDeg: 0,
    defaultYawDeg: 52,
    difficultyWeight: 197,
    loreSnippet: 'Carved from the living heart of Khaz Modan, glowing forge embers warm the echoing dwarven stone halls.',
    palette: ['#241918', '#7d4425', '#4c4644', '#ff9933'],
    tags: ['capital', 'alliance', 'underground', 'city', 'iconic', 'classic'],
  },
  {
    id: 'ek-undercity-courtyard',
    name: 'Ruins of Lordaeron Courtyard',
    subzone: 'Ruins of Lordaeron',
    zoneId: 'undercity',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [1822, 238, 60],
    zoneUv: [0.62, 0.68],
    continentUv: [0.445, 0.389],
    northYawDeg: 0,
    defaultYawDeg: 185,
    difficultyWeight: 188,
    loreSnippet: 'Moss-draped arches and shattered bells stand silent above the subterranean crypts of the Forsaken.',
    palette: ['#1e2b27', '#5d7362', '#3a4239', '#67e87b'],
    tags: ['capital', 'horde', 'ruins', 'plaguelands', 'iconic', 'classic'],
  },
  {
    id: 'ek-booty-bay-harbor',
    name: 'Booty Bay Harbor',
    subzone: 'Booty Bay',
    zoneId: 'the-cape-of-stranglethorn',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [-14295, 540, 10],
    zoneUv: [0.4418, 0.6702],
    continentUv: [0.4465, 0.9608],
    northYawDeg: 0,
    defaultYawDeg: 145,
    difficultyWeight: 190,
    loreSnippet: 'Tiered goblin boardwalks hug the tropical cove beneath the colossal copper statue of Baron Revilgaz.',
    palette: ['#1c6c94', '#9ed9d1', '#8f724e', '#f5b041'],
    tags: ['neutral', 'harbor', 'coast', 'town', 'iconic', 'classic'],
  },
  {
    id: 'ek-blackrock-mountain-pass',
    name: 'Blackrock Mountain Pass',
    subzone: 'Blackrock Pass',
    zoneId: 'burning-steppes',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [-7940, -1200, 130.0],
    spawnHintZ: 130.0,
    zoneUv: [0.28, 0.36],
    continentUv: [0.488, 0.722],
    northYawDeg: 0,
    defaultYawDeg: 350,
    difficultyWeight: 184,
    loreSnippet: 'Ash-choked crags and iron chains frame the jagged volcanic spire hiding Molten Core and Blackwing Lair.',
    palette: ['#291314', '#963b22', '#3b2c29', '#ff6b2b'],
    tags: ['contested', 'volcanic', 'mountain', 'iconic', 'classic'],
  },
  {
    id: 'ek-karazhan-deadwind-pass',
    name: 'Karazhan Deadwind Pass',
    subzone: 'Karazhan',
    zoneId: 'deadwind-pass',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [-11118, -2008, 49],
    zoneUv: [0.47, 0.74],
    continentUv: [0.503, 0.846],
    northYawDeg: 0,
    defaultYawDeg: 140,
    difficultyWeight: 186,
    loreSnippet: 'Medivh’s crooked ivory spire pierces the perpetual violet twilight of Deadwind Pass.',
    palette: ['#1a1730', '#4d466e', '#34323b', '#b59cff'],
    tags: ['contested', 'arcane', 'ruins', 'citadel', 'iconic'],
  },
  {
    id: 'ek-dark-portal-blasted-lands',
    name: 'The Dark Portal',
    subzone: 'The Dark Portal',
    zoneId: 'blasted-lands',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [-11885, -3205, -20],
    zoneUv: [0.5491, 0.5126],
    continentUv: [0.5323, 0.8726],
    northYawDeg: 0,
    defaultYawDeg: 180,
    difficultyWeight: 199,
    loreSnippet: 'Hooded stone titans flank the roaring gateway that bound Azeroth’s destiny to Draenor.',
    palette: ['#2a1414', '#7a3520', '#5c2e21', '#49f27a'],
    tags: ['contested', 'portal', 'fel', 'desert', 'iconic', 'classic'],
  },
  {
    id: 'ek-lights-hope-chapel',
    name: "Light's Hope Chapel",
    subzone: "Light's Hope Chapel",
    zoneId: 'eastern-plaguelands',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_ALL,
    mapId: 0,
    worldPos: [2282, -5318, 86],
    zoneUv: [0.75, 0.53],
    continentUv: [0.583, 0.364],
    northYawDeg: 0,
    defaultYawDeg: 265,
    difficultyWeight: 176,
    loreSnippet: 'A lone golden bastion of the Argent Dawn standing defiant amid the blighted mists of the Eastern Plaguelands.',
    palette: ['#3d382d', '#8f7d56', '#4a4736', '#ffd26b'],
    tags: ['neutral', 'plaguelands', 'temple', 'classic'],
  },
  {
    id: 'ek-silvermoon-bazaar',
    name: 'Silvermoon Bazaar',
    subzone: 'The Bazaar',
    zoneId: 'silvermoon-city',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_POST_TBC,
    mapId: 530,
    worldPos: [9664, -7189, 14],
    zoneUv: [0.55, 0.62],
    continentUv: [0.558, 0.145],
    northYawDeg: 0,
    defaultYawDeg: 15,
    difficultyWeight: 185,
    loreSnippet: 'Crimson silk canopies and floating golden crystals illuminate the alabaster promenade of Silvermoon.',
    palette: ['#3d234a', '#e6a66c', '#a88c72', '#f7c95c'],
    tags: ['capital', 'horde', 'city', 'arcane', 'iconic'],
  },
  {
    id: 'ek-sunfury-spire',
    name: 'Sunfury Spire',
    subzone: 'Sunfury Spire',
    zoneId: 'silvermoon-city',
    regionId: 'eastern-kingdoms',
    eraMask: ERA_POST_TBC,
    mapId: 530,
    worldPos: [9936, -7122, 53.1],
    zoneUv: [0.54, 0.24],
    continentUv: [0.562, 0.132],
    northYawDeg: 0,
    defaultYawDeg: 315,
    difficultyWeight: 181,
    loreSnippet: 'The radiant royal court of Quel’Thalas rises in sweeping gilded arches above Eversong’s autumn canopy.',
    palette: ['#402247', '#f0b875', '#b08b6e', '#ffcf66'],
    tags: ['capital', 'horde', 'arcane', 'citadel', 'iconic'],
  },

  // =========================================================================
  // KALIMDOR (12 nodes — 3 connected chains + iconic landmarks)
  // =========================================================================
  {
    id: 'kal-orgrimmar-gate',
    name: 'Orgrimmar Front Gate',
    subzone: 'Gates of Orgrimmar',
    zoneId: 'orgrimmar',
    regionId: 'kalimdor',
    eraMask: ERA_ALL,
    mapId: 1,
    worldPos: [1372, -4374, 26],
    zoneUv: [0.46, 0.91],
    continentUv: [0.581, 0.443],
    northYawDeg: 0,
    defaultYawDeg: 355,
    difficultyWeight: 199,
    loreSnippet: 'Iron-spiked bastions and thunderous war drums guard the canyon entrance to the Horde’s mighty capital.',
    palette: ['#8a3e24', '#e8a25d', '#9e4d2c', '#ff6433'],
    tags: ['capital', 'horde', 'canyon', 'city', 'iconic', 'classic'],
  },
  {
    id: 'kal-orgrimmar-strength',
    name: 'Valley of Strength',
    subzone: 'Valley of Strength',
    zoneId: 'orgrimmar',
    regionId: 'kalimdor',
    eraMask: ERA_ALL,
    mapId: 1,
    worldPos: [1626, -4402, 18],
    zoneUv: [0.50, 0.72],
    continentUv: [0.583, 0.431],
    northYawDeg: 0,
    defaultYawDeg: 20,
    difficultyWeight: 200,
    loreSnippet: 'Beneath red-rock mesas and fluttering Horde banners stands Grommash Hold at the beating heart of Orgrimmar.',
    palette: ['#7d3620', '#e39954', '#8f4426', '#ff5b2e'],
    tags: ['capital', 'horde', 'canyon', 'city', 'iconic', 'classic'],
  },
  {
    id: 'kal-razor-hill-crossroads',
    name: 'Valley of Trials, Durotar',
    subzone: 'Valley of Trials',
    zoneId: 'durotar',
    regionId: 'kalimdor',
    eraMask: ERA_ALL,
    mapId: 1,
    worldPos: [-610, -4255, 46],
    zoneUv: [0.4336, 0.6861],
    continentUv: [0.5794, 0.5266],
    northYawDeg: 0,
    defaultYawDeg: 300,
    difficultyWeight: 184,
    loreSnippet: 'Sun-baked ochre mesas and desert trails wind past the orcish outposts of the Valley of Trials in Durotar.',
    palette: ['#5e759c', '#e6b177', '#a85a32', '#f28c38'],
    tags: ['horde', 'desert', 'canyon', 'town', 'classic'],
  },
  {
    id: 'kal-the-crossroads-barrens',
    name: 'The Crossroads',
    subzone: 'The Crossroads',
    zoneId: 'northern-barrens',
    regionId: 'kalimdor',
    eraMask: ERA_ALL,
    mapId: 1,
    worldPos: [-446, -2648, 96],
    zoneUv: [0.49, 0.59],
    continentUv: [0.535, 0.520],
    northYawDeg: 0,
    defaultYawDeg: 275,
    difficultyWeight: 193,
    loreSnippet: 'Sun-bleached acacia trees and savanna winds sweep past the legendary Horde hub of the Barrens.',
    palette: ['#4b7fa8', '#edd093', '#a88c4b', '#f2b84b'],
    tags: ['horde', 'plains', 'town', 'iconic', 'classic'],
  },
  {
    id: 'kal-thunder-bluff-high-rise',
    name: 'Thunder Bluff High Rise',
    subzone: 'High Rise',
    zoneId: 'thunder-bluff',
    regionId: 'kalimdor',
    eraMask: ERA_ALL,
    mapId: 1,
    worldPos: [-1232, 114, 134.5],
    zoneUv: [0.54, 0.51],
    continentUv: [0.464, 0.550],
    northYawDeg: 0,
    defaultYawDeg: 25,
    difficultyWeight: 192,
    loreSnippet: 'Rope bridges and carved wooden totems soar high above the emerald grasslands of Mulgore.',
    palette: ['#2c6ca3', '#b8def2', '#648543', '#e8b954'],
    tags: ['capital', 'horde', 'plains', 'mountain', 'iconic', 'classic'],
  },
  {
    id: 'kal-mulgore-bloodhoof',
    name: 'Bloodhoof Village',
    subzone: 'Bloodhoof Village',
    zoneId: 'mulgore',
    regionId: 'kalimdor',
    eraMask: ERA_ALL,
    mapId: 1,
    worldPos: [-2328, -366, -9],
    zoneUv: [0.47, 0.60],
    continentUv: [0.473, 0.597],
    northYawDeg: 0,
    defaultYawDeg: 345,
    difficultyWeight: 178,
    loreSnippet: 'Peaceful tauren tents ring a glassy alpine lake with the sheer mesas of Thunder Bluff on the northern horizon.',
    palette: ['#3272ab', '#c4e3f2', '#5b823f', '#e0a94d'],
    tags: ['horde', 'plains', 'town', 'classic'],
  },
  {
    id: 'kal-darnassus-temple-gardens',
    name: 'Darnassus Temple Gardens',
    subzone: 'Temple Gardens',
    zoneId: 'darnassus',
    regionId: 'kalimdor',
    eraMask: ERA_PRE_BURNING,
    mapId: 1,
    worldPos: [9948, 2504, 1317],
    zoneUv: [0.42, 0.72],
    continentUv: [0.395, 0.105],
    northYawDeg: 0,
    defaultYawDeg: 180,
    difficultyWeight: 191,
    loreSnippet: 'Silver moonwells and lilac boughs reflect the marble dome of the Temple of the Moon atop Teldrassil.',
    palette: ['#262352', '#8271b5', '#3d4f59', '#b8d8ff'],
    tags: ['capital', 'alliance', 'forest', 'temple', 'arcane', 'iconic', 'classic'],
  },
  {
    id: 'kal-astranaar-ashenvale',
    name: 'Astranaar',
    subzone: 'Astranaar',
    zoneId: 'ashenvale',
    regionId: 'kalimdor',
    eraMask: ERA_ALL,
    mapId: 1,
    worldPos: [2754, -372, 108],
    zoneUv: [0.36, 0.50],
    continentUv: [0.474, 0.390],
    northYawDeg: 0,
    defaultYawDeg: 90,
    difficultyWeight: 174,
    loreSnippet: 'Starlit bridges span clear forest pools beneath the towering violet-green canopy of ancient Ashenvale.',
    palette: ['#1b2a4a', '#507294', '#2c4f43', '#9be2ff'],
    tags: ['alliance', 'forest', 'town', 'classic'],
  },
  {
    id: 'kal-mount-hyjal-nordrassil',
    name: 'Mount Hyjal Nordrassil',
    subzone: 'Nordrassil',
    zoneId: 'mount-hyjal',
    regionId: 'kalimdor',
    eraMask: ERA_ALL,
    mapId: 1,
    worldPos: [5522, -3634, 1570],
    zoneUv: [0.62, 0.24],
    continentUv: [0.560, 0.277],
    northYawDeg: 0,
    defaultYawDeg: 10,
    difficultyWeight: 189,
    loreSnippet: 'The immense World Tree towers over the shimmering Well of Eternity atop Kalimdor’s sacred peak.',
    palette: ['#214a6b', '#87c4cc', '#3e6144', '#7df5c3'],
    tags: ['neutral', 'forest', 'mountain', 'arcane', 'iconic'],
  },
  {
    id: 'kal-gadgetzan',
    name: 'Gadgetzan',
    subzone: 'Gadgetzan',
    zoneId: 'tanaris',
    regionId: 'kalimdor',
    eraMask: ERA_ALL,
    mapId: 1,
    worldPos: [-7168, -3786, 8],
    zoneUv: [0.51, 0.28],
    continentUv: [0.565, 0.792],
    northYawDeg: 0,
    defaultYawDeg: 130,
    difficultyWeight: 185,
    loreSnippet: 'Rattling goblin windmills and sheet-metal domes shimmer in the relentless heat of the Tanaris dunes.',
    palette: ['#2e6ea8', '#f0cf8b', '#c79f59', '#ffad42'],
    tags: ['neutral', 'desert', 'town', 'iconic', 'classic'],
  },
  {
    id: 'kal-caverns-of-time',
    name: 'Caverns of Time Entrance',
    subzone: 'Caverns of Time',
    zoneId: 'tanaris',
    regionId: 'kalimdor',
    eraMask: ERA_ALL,
    mapId: 1,
    worldPos: [-8186, -4704, 18],
    zoneUv: [0.64, 0.49],
    continentUv: [0.591, 0.833],
    northYawDeg: 0,
    defaultYawDeg: 295,
    difficultyWeight: 182,
    loreSnippet: 'Floating hourglass sands spiral around the bronze dragonflight sanctum carved into eastern Tanaris.',
    palette: ['#3d5c8c', '#e6c88a', '#b38b4d', '#f5d471'],
    tags: ['neutral', 'desert', 'arcane', 'portal', 'iconic'],
  },
  {
    id: 'kal-silithus-sword-crater',
    name: 'Silithus Sword Crater',
    subzone: 'The Wound',
    zoneId: 'silithus',
    regionId: 'kalimdor',
    eraMask: ERA_POST_LEGION,
    mapId: 1,
    mapDir: 'silithusphase01',
    wdtFid: 1711065,
    worldPos: [-7480, 1400, -20.7],
    spawnHintZ: -20.7,
    zoneUv: [0.43, 0.46],
    continentUv: [0.430, 0.792],
    northYawDeg: 0,
    defaultYawDeg: 53,
    difficultyWeight: 196,
    loreSnippet: 'The titan-forged blade of Sargeras plunges miles into the shattered scarlet sands of Silithus.',
    palette: ['#2e1726', '#b8563a', '#8c5b3e', '#ff5938'],
    tags: ['contested', 'desert', 'volcanic', 'iconic'],
  },
  {
    id: 'kal-ungoro-crater-rim',
    name: "Un'Goro Crater Floor",
    subzone: "Un'Goro Crater",
    zoneId: 'ungoro-crater',
    regionId: 'kalimdor',
    eraMask: ERA_ALL,
    mapId: 1,
    worldPos: [-7180, -1120, -251],
    zoneUv: [0.48, 0.56],
    continentUv: [0.495, 0.788],
    northYawDeg: 0,
    defaultYawDeg: 180,
    difficultyWeight: 184,
    loreSnippet: 'Primordial sunken jungle caldera encircled by sheer volcanic cliffs and steaming tar pits.',
    palette: ['#2c6c5a', '#95c98e', '#3d5e37', '#e3b35c'],
    tags: ['contested', 'jungle', 'volcanic', 'iconic', 'classic'],
  },

  // =========================================================================
  // OUTLAND (6 nodes — Hellfire–Shattrath–Nagrand chain + 3 landmarks)
  // =========================================================================
  {
    id: 'out-stair-of-destiny',
    name: 'Stair of Destiny',
    subzone: 'The Dark Portal',
    zoneId: 'hellfire-peninsula',
    regionId: 'outland',
    eraMask: ERA_POST_TBC,
    mapId: 530,
    worldPos: [-250, 1125, 42],
    zoneUv: [0.89, 0.50],
    continentUv: [0.690, 0.521],
    northYawDeg: 0,
    defaultYawDeg: 90,
    difficultyWeight: 197,
    loreSnippet: 'Shattered cosmic skies and drifting nebula clouds open dramatically beyond Outland’s side of the Dark Portal.',
    palette: ['#180f29', '#8f3926', '#6e2d20', '#4cf27d'],
    tags: ['contested', 'portal', 'fel', 'desert', 'iconic'],
  },
  {
    id: 'out-shattrath-terrace',
    name: 'Shattrath Terrace of Light',
    subzone: 'Terrace of Light',
    zoneId: 'shattrath-city',
    regionId: 'outland',
    eraMask: ERA_POST_TBC,
    mapId: 530,
    worldPos: [-1920, 5540, -7.0],
    zoneUv: [0.51, 0.48],
    continentUv: [0.431, 0.662],
    northYawDeg: 0,
    defaultYawDeg: 63,
    difficultyWeight: 194,
    loreSnippet: 'A’dal’s crystalline chimes resonate across the radiant sanctuary dome shared by Aldor and Scryers alike.',
    palette: ['#232652', '#8e9ce0', '#635c69', '#ffe89c'],
    tags: ['capital', 'neutral', 'arcane', 'temple', 'city', 'iconic'],
  },
  {
    id: 'out-nagrand-oshugun',
    name: "Nagrand Oshu'gun",
    subzone: "Oshu'gun",
    zoneId: 'nagrand',
    regionId: 'outland',
    eraMask: ERA_POST_TBC,
    mapId: 530,
    worldPos: [-2770, 8480, -31.8],
    zoneUv: [0.35, 0.66],
    continentUv: [0.265, 0.705],
    northYawDeg: 0,
    defaultYawDeg: 40,
    difficultyWeight: 191,
    loreSnippet: 'Floating waterfalls drift over emerald savannas toward the crystalline Mountain of Spirits.',
    palette: ['#1c5d8f', '#89d4e8', '#4f8a42', '#9be8ff'],
    tags: ['contested', 'plains', 'arcane', 'iconic'],
  },
  {
    id: 'out-zangarmarsh-sporeggar',
    name: 'Zangarmarsh Sporeggar',
    subzone: 'Sporeggar',
    zoneId: 'zangarmarsh',
    regionId: 'outland',
    eraMask: ERA_POST_TBC,
    mapId: 530,
    worldPos: [212, 8516, 24],
    zoneUv: [0.19, 0.51],
    continentUv: [0.256, 0.481],
    northYawDeg: 0,
    defaultYawDeg: 70,
    difficultyWeight: 173,
    loreSnippet: 'Bioluminescent giant mushrooms canopy the misty cobalt pools of the sporelings’ marshland home.',
    palette: ['#0f2547', '#356b8c', '#1f454f', '#5cf2d6'],
    tags: ['contested', 'swamp', 'forest', 'arcane'],
  },
  {
    id: 'out-black-temple-courtyard',
    name: 'Black Temple Courtyard',
    subzone: 'The Black Temple',
    zoneId: 'shadowmoon-valley',
    regionId: 'outland',
    eraMask: ERA_POST_TBC,
    mapId: 530,
    worldPos: [-3565, 310, 38.3],
    spawnHintZ: 38.3,
    zoneUv: [0.71, 0.46],
    continentUv: [0.726, 0.812],
    northYawDeg: 0,
    defaultYawDeg: 89,
    difficultyWeight: 193,
    loreSnippet: 'Fel-scorched obsidian walls rise toward the pinnacle where Illidan Stormrage awaited his challengers.',
    palette: ['#0e1a17', '#2f5c3e', '#242926', '#4ef778'],
    tags: ['contested', 'fel', 'citadel', 'ruins', 'iconic'],
  },
  {
    id: 'out-tempest-keep-bridge',
    name: 'Tempest Keep Bridge',
    subzone: 'Tempest Keep',
    zoneId: 'netherstorm',
    regionId: 'outland',
    eraMask: ERA_POST_TBC,
    mapId: 530,
    worldPos: [3098, 1528, 190],
    zoneUv: [0.73, 0.64],
    continentUv: [0.663, 0.236],
    northYawDeg: 0,
    defaultYawDeg: 110,
    difficultyWeight: 183,
    loreSnippet: 'Amethyst crystal spires hover above the crackling Twisting Nether abyss of Netherstorm.',
    palette: ['#1c0f38', '#7d3ca3', '#3d284f', '#ff7ae5'],
    tags: ['contested', 'arcane', 'void', 'citadel', 'iconic'],
  },

  // =========================================================================
  // NORTHREND (8 nodes — 3 connected chains + landmarks)
  // =========================================================================
  {
    id: 'nor-dalaran-krasus',
    name: 'Crystalsong & Floating Dalaran',
    subzone: 'Crystalsong Forest',
    zoneId: 'crystalsong-forest',
    regionId: 'northrend',
    eraMask: ERA_POST_WRATH,
    mapId: 571,
    worldPos: [5680, 640, 156],
    zoneUv: [0.4898, 0.7865],
    continentUv: [0.4842, 0.4320],
    northYawDeg: 0,
    defaultYawDeg: 320,
    difficultyWeight: 196,
    loreSnippet: 'Iridescent violet-gold woodland and mirror-bright rivers beneath the floating spires of Dalaran.',
    palette: ['#242c5c', '#98a6de', '#6e6d82', '#c8a6ff'],
    tags: ['capital', 'neutral', 'arcane', 'city', 'iconic'],
  },
  {
    id: 'nor-dalaran-runeweaver',
    name: 'Dalaran Runeweaver Square',
    subzone: 'Runeweaver Square',
    zoneId: 'dalaran-northrend',
    regionId: 'northrend',
    eraMask: ERA_POST_WRATH,
    mapId: 571,
    worldPos: [5795, 622, 653],
    zoneUv: [0.49, 0.48],
    continentUv: [0.484, 0.422],
    northYawDeg: 0,
    defaultYawDeg: 305,
    difficultyWeight: 198,
    loreSnippet: 'Violet-tiled roofs and glowing Kirin Tor streetlamps encircle the sculpted fountain at Dalaran’s center.',
    palette: ['#262a59', '#a5afe3', '#75728a', '#d2b2ff'],
    tags: ['capital', 'neutral', 'arcane', 'city', 'iconic'],
  },
  {
    id: 'nor-icecrown-citadel-gates',
    name: 'Icecrown Citadel Gates',
    subzone: 'Icecrown Citadel',
    zoneId: 'icecrown',
    regionId: 'northrend',
    eraMask: ERA_POST_WRATH,
    mapId: 571,
    worldPos: [5925, 2125, 642],
    zoneUv: [0.5300, 0.8005],
    continentUv: [0.4057, 0.4002],
    northYawDeg: 0,
    defaultYawDeg: 155,
    difficultyWeight: 199,
    loreSnippet: 'Jagged saronite towers claw the frozen sky above the glacier fortress of the Lich King.',
    palette: ['#0f1c33', '#496d8c', '#455466', '#70e0ff'],
    tags: ['contested', 'snow', 'citadel', 'iconic'],
  },
  {
    id: 'nor-wyrmrest-temple',
    name: 'Wyrmrest Temple',
    subzone: 'Wyrmrest Temple',
    zoneId: 'dragonblight',
    regionId: 'northrend',
    eraMask: ERA_POST_WRATH,
    mapId: 571,
    worldPos: [3546, 274, 46],
    zoneUv: [0.60, 0.54],
    continentUv: [0.504, 0.601],
    northYawDeg: 0,
    defaultYawDeg: 10,
    difficultyWeight: 191,
    loreSnippet: 'Five dragonflights’ ancient white tower rises above the wind-scoured snowfields of Dragonblight.',
    palette: ['#1e3859', '#a8cbe0', '#cfdbe6', '#ffd27a'],
    tags: ['neutral', 'snow', 'temple', 'iconic'],
  },
  {
    id: 'nor-valgarde-harbor',
    name: 'Valgarde Harbor',
    subzone: 'Valgarde',
    zoneId: 'howling-fjord',
    regionId: 'northrend',
    eraMask: ERA_POST_WRATH,
    mapId: 571,
    worldPos: [586, -5096, 5],
    zoneUv: [0.60, 0.62],
    continentUv: [0.785, 0.835],
    northYawDeg: 0,
    defaultYawDeg: 325,
    difficultyWeight: 186,
    loreSnippet: 'Towering emerald cliffs and burning vrykul braziers frame the dramatic fjord entry to Northrend.',
    palette: ['#244669', '#9bc2d4', '#4d6352', '#f0b965'],
    tags: ['alliance', 'harbor', 'coast', 'mountain', 'iconic'],
  },
  {
    id: 'nor-grizzly-hills-amberpine',
    name: 'Grizzly Hills Amberpine',
    subzone: 'Amberpine Lodge',
    zoneId: 'grizzly-hills',
    regionId: 'northrend',
    eraMask: ERA_POST_WRATH,
    mapId: 571,
    worldPos: [3388, -2872, 198],
    zoneUv: [0.32, 0.59],
    continentUv: [0.666, 0.609],
    northYawDeg: 0,
    defaultYawDeg: 45,
    difficultyWeight: 189,
    loreSnippet: 'Towering redwoods, golden autumn needles, and timber lodges nestle below the splintered stump of Vordrassil.',
    palette: ['#2c5170', '#c7ba97', '#4a5e39', '#e3a24b'],
    tags: ['alliance', 'forest', 'mountain', 'town', 'iconic'],
  },
  {
    id: 'nor-ulduar-terrace',
    name: 'Ulduar Terrace',
    subzone: 'Ulduar',
    zoneId: 'the-storm-peaks',
    regionId: 'northrend',
    eraMask: ERA_POST_WRATH,
    mapId: 571,
    worldPos: [9222, -1112, 1216],
    zoneUv: [0.42, 0.27],
    continentUv: [0.579, 0.174],
    northYawDeg: 0,
    defaultYawDeg: 5,
    difficultyWeight: 188,
    loreSnippet: 'Colossal titan statues and star-etched stone halls crown the aurora-lit summits of the Storm Peaks.',
    palette: ['#132445', '#5e88b0', '#708294', '#7ce8ff'],
    tags: ['neutral', 'snow', 'mountain', 'citadel', 'arcane', 'iconic'],
  },
  {
    id: 'nor-sholazar-pillar',
    name: 'Sholazar Basin Pillar',
    subzone: 'The Glimmering Pillar',
    zoneId: 'sholazar-basin',
    regionId: 'northrend',
    eraMask: ERA_POST_WRATH,
    mapId: 571,
    worldPos: [6230, 4800, 222.5],
    spawnHintZ: 222.5,
    zoneUv: [0.50, 0.37],
    continentUv: [0.266, 0.390],
    northYawDeg: 0,
    defaultYawDeg: 129,
    difficultyWeight: 168,
    loreSnippet: 'Steaming jungle waterfalls flourish beneath titan pylons carved into Northrend’s frozen rim.',
    palette: ['#1e6685', '#9ee0cf', '#3c7a45', '#82ffe1'],
    tags: ['neutral', 'forest', 'arcane'],
  },

  // =========================================================================
  // PANDARIA (5 nodes — Dawn's Blossom–Halfhill–Shrine chain + 2 landmarks)
  // =========================================================================
  {
    id: 'pan-dawns-blossom',
    name: 'Jade Forest Valley',
    subzone: 'The Jade Forest',
    zoneId: 'the-jade-forest',
    regionId: 'pandaria',
    eraMask: ERA_POST_MISTS,
    mapId: 870,
    worldPos: [-600, -1520, 10],
    zoneUv: [0.4256, 0.9136],
    continentUv: [0.6621, 0.7037],
    northYawDeg: 0,
    defaultYawDeg: 60,
    difficultyWeight: 188,
    loreSnippet: 'Jade-tiled pagodas and drifting cherry petals overlook the mist-veiled karst spires of the Jade Forest.',
    palette: ['#296f8f', '#b3e3d8', '#467d53', '#ff9ec4'],
    tags: ['neutral', 'forest', 'temple', 'town', 'pandaria', 'iconic'],
  },
  {
    id: 'pan-halfhill',
    name: 'Valley of the Four Winds Halfhill',
    subzone: 'Halfhill Market',
    zoneId: 'valley-of-the-four-winds',
    regionId: 'pandaria',
    eraMask: ERA_POST_MISTS,
    mapId: 870,
    worldPos: [-238, 608, 168],
    zoneUv: [0.53, 0.51],
    continentUv: [0.526, 0.669],
    northYawDeg: 0,
    defaultYawDeg: 115,
    difficultyWeight: 182,
    loreSnippet: 'Golden terraced farmland and bustling Tillers market stalls perfume the warm valley breeze.',
    palette: ['#3278a8', '#c6e8cf', '#6f9442', '#f2bd52'],
    tags: ['neutral', 'plains', 'town', 'pandaria', 'iconic'],
  },
  {
    id: 'pan-shrine-seven-stars',
    name: 'Shrine of Seven Stars',
    subzone: 'Shrine of Seven Stars',
    zoneId: 'vale-of-eternal-blossoms',
    regionId: 'pandaria',
    eraMask: ERA_POST_MISTS,
    mapId: 870,
    worldPos: [950, 370, 451.6],
    spawnHintZ: 451.6,
    zoneUv: [0.85, 0.62],
    continentUv: [0.543, 0.559],
    northYawDeg: 0,
    defaultYawDeg: 131,
    difficultyWeight: 190,
    loreSnippet: 'Gilded roofs and vermilion pillars gaze across the golden trees of the Vale of Eternal Blossoms.',
    palette: ['#2e5d96', '#f2cf8d', '#a88443', '#ffd466'],
    tags: ['capital', 'alliance', 'temple', 'pandaria', 'iconic'],
  },
  {
    id: 'pan-white-tiger-temple',
    name: 'Temple of the White Tiger',
    subzone: 'Temple of the White Tiger',
    zoneId: 'kun-lai-summit',
    regionId: 'pandaria',
    eraMask: ERA_POST_MISTS,
    mapId: 870,
    worldPos: [3600, 530, 616.8],
    spawnHintZ: 616.8,
    zoneUv: [0.69, 0.49],
    continentUv: [0.531, 0.300],
    northYawDeg: 0,
    defaultYawDeg: 359,
    difficultyWeight: 179,
    loreSnippet: 'Crisp mountain air sweeps Xuen’s marble courtyard high among the snow-dusted peaks of Kun-Lai.',
    palette: ['#224e7d', '#bfd9ed', '#8ea3b5', '#78dcff'],
    tags: ['neutral', 'snow', 'mountain', 'temple', 'pandaria'],
  },
  {
    id: 'pan-timeless-celestial-court',
    name: 'Timeless Isle Celestial Court',
    subzone: 'The Celestial Court',
    zoneId: 'timeless-isle',
    regionId: 'pandaria',
    eraMask: ERA_POST_MISTS,
    mapId: 870,
    worldPos: [-652, -5022, 2],
    zoneUv: [0.39, 0.55],
    continentUv: [0.888, 0.708],
    northYawDeg: 0,
    defaultYawDeg: 75,
    difficultyWeight: 177,
    loreSnippet: 'Amber autumn sun lingers forever above the stone tournament arena of the August Celestials.',
    palette: ['#3d6596', '#f5c782', '#8f7d4d', '#ffbe55'],
    tags: ['neutral', 'temple', 'coast', 'pandaria'],
  },

  // =========================================================================
  // DRAENOR (4 nodes — Karabor–Talador–Tanaan chain + Frostwall)
  // =========================================================================
  {
    id: 'dra-karabor',
    name: 'Shadowmoon Valley Karabor',
    subzone: 'Temple of Karabor',
    zoneId: 'shadowmoon-valley-draenor',
    regionId: 'draenor',
    eraMask: ERA_POST_WOD,
    mapId: 1116,
    worldPos: [-688, -1122, 32],
    zoneUv: [0.71, 0.45],
    continentUv: [0.648, 0.695],
    northYawDeg: 0,
    defaultYawDeg: 100,
    difficultyWeight: 188,
    loreSnippet: 'Starlight mirrors across pristine pools before the towering uncorrupted spires of the Temple of Karabor.',
    palette: ['#13183d', '#5d5ba6', '#33425c', '#a9c7ff'],
    tags: ['alliance', 'temple', 'arcane', 'iconic'],
  },
  {
    id: 'dra-frostwall',
    name: 'Frostfire Ridge Frostwall',
    subzone: 'Frostwall',
    zoneId: 'frostfire-ridge',
    regionId: 'draenor',
    eraMask: ERA_POST_WOD,
    mapId: 1116,
    worldPos: [5592, 4564, 134],
    zoneUv: [0.49, 0.66],
    continentUv: [0.340, 0.370],
    northYawDeg: 0,
    defaultYawDeg: 330,
    difficultyWeight: 176,
    loreSnippet: 'Steaming basalt lava vents cut through driving snowdrifts beneath the iron banners of Frostwall.',
    palette: ['#242f47', '#8aa3bd', '#8b99ab', '#ff7b3b'],
    tags: ['horde', 'snow', 'volcanic', 'mountain'],
  },
  {
    id: 'dra-auchindoun',
    name: 'Talador Auchindoun',
    subzone: 'Auchindoun',
    zoneId: 'talador',
    regionId: 'draenor',
    eraMask: ERA_POST_WOD,
    mapId: 1116,
    worldPos: [1238, 2899, 125.3],
    spawnHintZ: 125.3,
    zoneUv: [0.46, 0.74],
    continentUv: [0.402, 0.640],
    northYawDeg: 0,
    defaultYawDeg: 0,
    difficultyWeight: 180,
    loreSnippet: 'Golden autumn leaves drift around the floating crystalline mausoleum of the draenei.',
    palette: ['#3d2a4a', '#de9f68', '#8a5937', '#c8a6ff'],
    tags: ['neutral', 'temple', 'arcane', 'forest'],
  },
  {
    id: 'dra-tanaan-dark-portal',
    name: 'Tanaan Jungle Dark Portal',
    subzone: 'The Dark Portal',
    zoneId: 'tanaan-jungle',
    regionId: 'draenor',
    eraMask: ERA_POST_WOD,
    mapId: 1116,
    worldPos: [4065, -2150, 42.2],
    spawnHintZ: 42.2,
    zoneUv: [0.73, 0.49],
    continentUv: [0.632, 0.460],
    northYawDeg: 0,
    defaultYawDeg: 90,
    difficultyWeight: 185,
    loreSnippet: 'Iron Horde siegeworks and choking jungle vines surround the towering gateway of Tanaan.',
    palette: ['#212e1d', '#738246', '#4a3d29', '#ff6b2e'],
    tags: ['contested', 'portal', 'fel', 'forest', 'iconic'],
  },

  // =========================================================================
  // BROKEN ISLES (5 nodes — Suramar–Highmountain–Val'sharah chain + 2 landmarks)
  // =========================================================================
  {
    id: 'bi-suramar-promenade',
    name: 'Suramar City Promenade',
    subzone: 'Grand Promenade',
    zoneId: 'suramar',
    regionId: 'broken-isles',
    eraMask: ERA_POST_LEGION,
    mapId: 1220,
    worldPos: [1290, 3595, 25.4],
    zoneUv: [0.5454, 0.5499],
    continentUv: [0.5027, 0.4660],
    northYawDeg: 0,
    defaultYawDeg: 45,
    difficultyWeight: 196,
    loreSnippet: 'Starlit canals, silver bridges, and arcwine terraces curve beneath the shimmering Nighthold spire.',
    palette: ['#151b45', '#5260b8', '#424766', '#94b8ff'],
    tags: ['neutral', 'arcane', 'city', 'iconic'],
  },
  {
    id: 'bi-thunder-totem',
    name: 'Highmountain Thunder Totem',
    subzone: 'Thunder Totem',
    zoneId: 'highmountain',
    regionId: 'broken-isles',
    eraMask: ERA_POST_LEGION,
    mapId: 1220,
    worldPos: [4096, 4398, 672],
    zoneUv: [0.51, 0.62],
    continentUv: [0.479, 0.256],
    northYawDeg: 0,
    defaultYawDeg: 350,
    difficultyWeight: 187,
    loreSnippet: 'Carved wooden lifts ascend inside the hollowed mountain cavern beneath Highmountain’s snowy crown.',
    palette: ['#264c73', '#a7cce0', '#5e6b58', '#f0b85c'],
    tags: ['neutral', 'mountain', 'snow', 'town', 'iconic'],
  },
  {
    id: 'bi-valsharah-bradensbrook',
    name: "Val'sharah Bradensbrook",
    subzone: 'Bradensbrook',
    zoneId: 'valsharah',
    regionId: 'broken-isles',
    eraMask: ERA_POST_LEGION,
    mapId: 1220,
    worldPos: [2746.0, 7288.0, 21.3],
    spawnHintZ: 21.3,
    zoneUv: [0.42, 0.58],
    continentUv: [0.308, 0.352],
    northYawDeg: 0,
    defaultYawDeg: 20,
    difficultyWeight: 171,
    loreSnippet: 'Gilnean slate cottages glow warmly beside the ancient druid boughs of Val’sharah.',
    palette: ['#21384f', '#89a89d', '#3f5742', '#f2bd6b'],
    tags: ['neutral', 'forest', 'town'],
  },
  {
    id: 'bi-stormheim-valdisdall',
    name: 'Stormheim Valdisdall',
    subzone: 'Valdisdall',
    zoneId: 'stormheim',
    regionId: 'broken-isles',
    eraMask: ERA_POST_LEGION,
    mapId: 1220,
    worldPos: [3198, 1528, 182],
    zoneUv: [0.60, 0.51],
    continentUv: [0.613, 0.323],
    northYawDeg: 0,
    defaultYawDeg: 215,
    difficultyWeight: 174,
    loreSnippet: 'Colossal vrykul statues tower over misty highlands echoing with distant thunder from the Halls of Valor.',
    palette: ['#213a4f', '#8fa8a8', '#4d5c4e', '#ffd478'],
    tags: ['neutral', 'mountain', 'ruins'],
  },
  {
    id: 'bi-broken-shore-tomb',
    name: 'Broken Shore Tomb Approach',
    subzone: 'Tomb of Sargeras',
    zoneId: 'broken-shore',
    regionId: 'broken-isles',
    eraMask: ERA_POST_LEGION,
    mapId: 1220,
    worldPos: [-680, 2550, 82.4],
    spawnHintZ: 82.4,
    zoneUv: [0.64, 0.22],
    continentUv: [0.565, 0.624],
    northYawDeg: 0,
    defaultYawDeg: 45,
    difficultyWeight: 185,
    loreSnippet: 'An emerald column of fel fire blasts skyward from the shattered Temple of Elune on the Broken Shore.',
    palette: ['#0f1c18', '#336143', '#2e332f', '#4ff77e'],
    tags: ['contested', 'fel', 'ruins', 'citadel', 'iconic'],
  },

  // =========================================================================
  // KUL TIRAS & ZANDALAR (4 nodes — 2 connected pairs)
  // =========================================================================
  {
    id: 'kt-boralus-tradewinds',
    name: 'Boralus Tradewinds Market',
    subzone: 'Tradewinds Market',
    zoneId: 'boralus',
    regionId: 'kul-tiras',
    eraMask: ERA_POST_BFA,
    mapId: 1643,
    worldPos: [1020, -420, 5.2],
    spawnHintZ: 5.2,
    zoneUv: [0.71, 0.19],
    continentUv: [0.615, 0.500],
    northYawDeg: 0,
    defaultYawDeg: 214,
    difficultyWeight: 194,
    loreSnippet: 'Weathered timber wharves, brass harbor lanterns, and Kul Tiran galleons bustle along the cobblestone quay.',
    palette: ['#244a6b', '#9dbcd1', '#545b61', '#f0b85c'],
    tags: ['capital', 'alliance', 'harbor', 'city', 'coast', 'iconic'],
  },
  {
    id: 'kt-drustvar-waycrest',
    name: 'Drustvar Waycrest Overlook',
    subzone: 'Waycrest Manor',
    zoneId: 'drustvar',
    regionId: 'kul-tiras',
    eraMask: ERA_POST_BFA,
    mapId: 1643,
    worldPos: [730, 3371, 214.2],
    spawnHintZ: 214.2,
    zoneUv: [0.33, 0.13],
    continentUv: [0.314, 0.539],
    northYawDeg: 0,
    defaultYawDeg: 0,
    difficultyWeight: 179,
    loreSnippet: 'Twisted wicker effigies and crimson autumn fog gather below the brooding gothic spires of Waycrest Manor.',
    palette: ['#1d2130', '#696675', '#423935', '#d98a4e'],
    tags: ['alliance', 'forest', 'ruins', 'mountain'],
  },
  {
    id: 'zan-dazaralor-great-seal',
    name: "Dazar'alor Great Seal",
    subzone: 'The Great Seal',
    zoneId: 'dazaralor',
    regionId: 'zandalar',
    eraMask: ERA_POST_BFA,
    mapId: 1642,
    worldPos: [-1108, 804, 496],
    zoneUv: [0.50, 0.44],
    continentUv: [0.580, 0.617],
    northYawDeg: 0,
    defaultYawDeg: 180,
    difficultyWeight: 193,
    loreSnippet: 'Gilded terraced steps plunge from the sky-high Zandalari pyramid toward the emerald jungles and golden port below.',
    palette: ['#1d5e85', '#9ee0cc', '#708242', '#ffd15c'],
    tags: ['capital', 'horde', 'temple', 'city', 'iconic'],
  },
  {
    id: 'zan-voldun-sethraliss',
    name: "Vol'dun Temple of Sethraliss",
    subzone: 'Temple of Sethraliss',
    zoneId: 'voldun',
    regionId: 'zandalar',
    eraMask: ERA_POST_BFA,
    mapId: 1642,
    worldPos: [3050, 3152, 110.5],
    spawnHintZ: 110.5,
    zoneUv: [0.52, 0.24],
    continentUv: [0.408, 0.141],
    northYawDeg: 0,
    defaultYawDeg: 0,
    difficultyWeight: 170,
    loreSnippet: 'Lightning crackles around the giant carved serpent head rising from the golden dunes of Vol’dun.',
    palette: ['#24568a', '#e8c487', '#b88e4d', '#7ae6ff'],
    tags: ['horde', 'desert', 'temple'],
  },

  // =========================================================================
  // DRAGON ISLES, KHAZ ALGAR & QUEL'THALAS (6 nodes)
  // =========================================================================
  {
    id: 'di-valdrakken-aspects',
    name: 'Valdrakken Seat of the Aspects',
    subzone: 'The Seat of the Aspects',
    zoneId: 'valdrakken',
    regionId: 'dragon-isles',
    eraMask: ERA_POST_DF,
    mapId: 2444,
    worldPos: [95, -890, 837],
    zoneUv: [0.50, 0.52],
    continentUv: [0.5707, 0.5250],
    northYawDeg: 0,
    defaultYawDeg: 135,
    difficultyWeight: 196,
    loreSnippet: 'Soaring titan-dragon towers and shimmering bronze fountains overlook the sweeping sky-riding plaza of Valdrakken.',
    palette: ['#245a9e', '#b5dcf5', '#878b91', '#f7cf6a'],
    tags: ['capital', 'neutral', 'city', 'arcane', 'mountain', 'iconic'],
  },
  {
    id: 'di-waking-shores-ruby',
    name: 'Waking Shores Ruby Life Pools',
    subzone: 'Ruby Life Pools',
    zoneId: 'the-waking-shores',
    regionId: 'dragon-isles',
    eraMask: ERA_POST_DF,
    mapId: 2444,
    worldPos: [1705, -65, 313.2],
    spawnHintZ: 313.2,
    zoneUv: [0.59, 0.67],
    continentUv: [0.526, 0.390],
    northYawDeg: 0,
    defaultYawDeg: 309,
    difficultyWeight: 186,
    loreSnippet: 'Steaming azure hot springs cascade past crimson dragonflight banners in the lush caldera of the Waking Shores.',
    palette: ['#246299', '#a9def0', '#4f7a49', '#ff7066'],
    tags: ['neutral', 'mountain', 'temple', 'forest', 'iconic'],
  },
  {
    id: 'di-azure-span-iskaara',
    name: 'Azure Span Iskaara',
    subzone: 'Iskaara',
    zoneId: 'the-azure-span',
    regionId: 'dragon-isles',
    eraMask: ERA_POST_DF,
    mapId: 2444,
    worldPos: [-2342, -1482, 4],
    zoneUv: [0.13, 0.49],
    continentUv: [0.364, 0.761],
    northYawDeg: 0,
    defaultYawDeg: 65,
    difficultyWeight: 180,
    loreSnippet: 'Warm soup cauldrons steam beside tuskarr boats moored along the glacial pines of the Azure Span.',
    palette: ['#244d75', '#b8d7e8', '#b9c9d4', '#ffae52'],
    tags: ['neutral', 'snow', 'harbor', 'coast', 'town'],
  },
  {
    id: 'ka-dornogal-foundation',
    name: 'Dornogal Foundation Hall',
    subzone: 'Foundation Hall',
    zoneId: 'dornogal',
    regionId: 'khaz-algar',
    eraMask: ERA_POST_TWW,
    mapId: 2552,
    worldPos: [2560, -2520, 200],
    zoneUv: [0.4698, 0.5286],
    continentUv: [0.5207, 0.4726],
    northYawDeg: 0,
    defaultYawDeg: 90,
    difficultyWeight: 192,
    loreSnippet: 'Earthen sandstone monoliths and geometric bronze reliefs rise along the sunlit terraces of Dornogal.',
    palette: ['#265c96', '#b8daf0', '#96886f', '#f2bd5c'],
    tags: ['capital', 'neutral', 'city', 'mountain', 'iconic'],
  },
  {
    id: 'ka-hallowfall-mereldar',
    name: 'Hallowfall Mereldar',
    subzone: 'Mereldar',
    zoneId: 'hallowfall',
    regionId: 'khaz-algar',
    eraMask: ERA_POST_TWW,
    mapId: 2601,
    mapDir: '2601',
    wdtFid: 4914790,
    worldPos: [1915, 895, 127.0],
    spawnHintZ: 127.0,
    atmosphere: 'eversong',
    zoneUv: [0.43, 0.53],
    continentUv: [0.355, 0.539],
    northYawDeg: 0,
    defaultYawDeg: 321,
    difficultyWeight: 194,
    loreSnippet: 'Arathi airships drift beneath Beledar’s colossal radiant crystal embedded in the subterranean sky of Hallowfall.',
    palette: ['#3d2e1e', '#f7cf86', '#5c7046', '#ffe38a'],
    tags: ['neutral', 'underground', 'temple', 'town', 'iconic'],
  },
  {
    id: 'qt-eversong-sunwell-overlook',
    name: 'Silvermoon City Gates',
    subzone: 'Eversong Woods',
    zoneId: 'eversong-woods',
    regionId: 'quelthalas',
    eraMask: ERA_POST_TBC,
    mapId: 530,
    worldPos: [9380, -7275, 14],
    zoneUv: [0.5660, 0.5061],
    continentUv: [0.5660, 0.5061],
    northYawDeg: 0,
    defaultYawDeg: 20,
    difficultyWeight: 195,
    loreSnippet: 'Eternal autumn golden woodlands frame the white marble plaza and crimson banners before Silvermoon City.',
    palette: ['#2e2454', '#f2be74', '#a88761', '#ffe078'],
    tags: ['horde', 'capital', 'arcane', 'city', 'iconic'],
  },
];

// 14+ connected walkable road/city chains across all major continents.
// Each pair creates bidirectional links with exact bearingDeg & distYards.
const ROAD_CHAINS = [
  // 1. Stormwind City Chain + Elwynn Road
  ['ek-stormwind-gates', 'ek-stormwind-trade'],
  ['ek-stormwind-trade', 'ek-stormwind-cathedral'],
  ['ek-stormwind-gates', 'ek-goldshire-crossroads'],
  // 2. Elwynn Forest Chain
  ['ek-goldshire-crossroads', 'ek-northshire-abbey'],
  // 3. Ironforge Chain
  ['ek-ironforge-gates', 'ek-ironforge-commons'],
  // 4. Silvermoon & Quel'Thalas Chain
  ['ek-silvermoon-bazaar', 'ek-sunfury-spire'],
  ['ek-sunfury-spire', 'qt-eversong-sunwell-overlook'],
  // 5. Southern Eastern Kingdoms Road
  ['ek-goldshire-crossroads', 'ek-elwynn-crystal-lake'],
  ['ek-blackrock-mountain-pass', 'ek-karazhan-deadwind-pass'],
  ['ek-karazhan-deadwind-pass', 'ek-dark-portal-blasted-lands'],
  // 6. Orgrimmar City & Durotar Chain
  ['kal-orgrimmar-gate', 'kal-orgrimmar-strength'],
  ['kal-orgrimmar-gate', 'kal-razor-hill-crossroads'],
  // 7. Durotar–Barrens–Mulgore Highway
  ['kal-razor-hill-crossroads', 'kal-the-crossroads-barrens'],
  ['kal-the-crossroads-barrens', 'kal-thunder-bluff-high-rise'],
  ['kal-thunder-bluff-high-rise', 'kal-mulgore-bloodhoof'],
  // 8. Southern Kalimdor Desert Chain
  ['kal-gadgetzan', 'kal-caverns-of-time'],
  // 9. Outland Chain
  ['out-stair-of-destiny', 'out-shattrath-terrace'],
  ['out-shattrath-terrace', 'out-nagrand-oshugun'],
  ['out-shattrath-terrace', 'out-black-temple-courtyard'],
  // 10. Northrend Dalaran & Icecrown Chains
  ['nor-dalaran-krasus', 'nor-dalaran-runeweaver'],
  ['nor-dalaran-krasus', 'nor-wyrmrest-temple'],
  ['nor-wyrmrest-temple', 'nor-icecrown-citadel-gates'],
  // 11. Eastern Northrend Fjord–Grizzly Road
  ['nor-valgarde-harbor', 'nor-grizzly-hills-amberpine'],
  // 12. Pandaria Heartland Chain
  ['pan-dawns-blossom', 'pan-halfhill'],
  ['pan-halfhill', 'pan-shrine-seven-stars'],
  ['pan-shrine-seven-stars', 'pan-white-tiger-temple'],
  // 13. Draenor & Broken Isles Chains
  ['dra-karabor', 'dra-auchindoun'],
  ['dra-auchindoun', 'dra-tanaan-dark-portal'],
  ['bi-suramar-promenade', 'bi-thunder-totem'],
  ['bi-thunder-totem', 'bi-valsharah-bradensbrook'],
  ['bi-suramar-promenade', 'bi-stormheim-valdisdall'],
  // 14. Kul Tiras, Zandalar, Dragon Isles & Khaz Algar Chains
  ['kt-boralus-tradewinds', 'kt-drustvar-waycrest'],
  ['zan-dazaralor-great-seal', 'zan-voldun-sethraliss'],
  ['di-valdrakken-aspects', 'di-waking-shores-ruby'],
  ['di-valdrakken-aspects', 'di-azure-span-iskaara'],
  ['ka-dornogal-foundation', 'ka-hallowfall-mereldar'],
];

function buildFallbackCatalog() {
  const nodes = RAW_NODES.map(createNode);
  const byId = new Map(nodes.map(n => [n.id, n]));

  for (const [idA, idB] of ROAD_CHAINS) {
    const a = byId.get(idA);
    const b = byId.get(idB);
    if (!a || !b) continue;
    const dist = Math.max(40, Math.round(wowYardsBetween(a.worldPos, b.worldPos)));
    const bearingAB = Math.round(wowBearingBetween(a.worldPos, b.worldPos));
    const bearingBA = Math.round(wowBearingBetween(b.worldPos, a.worldPos));
    if (!a.links.some(l => l.to === b.id)) {
      a.links.push({ to: b.id, bearingDeg: bearingAB, distYards: dist });
    }
    if (!b.links.some(l => l.to === a.id)) {
      b.links.push({ to: a.id, bearingDeg: bearingBA, distYards: dist });
    }
  }
  return nodes;
}

export const FALLBACK_STREETVIEW_CATALOG = buildFallbackCatalog();

/**
 * Derive deduplicated undirected road segments from a list of Street View nodes.
 */
export function deriveStreetViewRoads(nodes = []) {
  const byId = new Map(nodes.map(n => [n.id, n]));
  const seen = new Set();
  const roads = [];
  for (const node of nodes) {
    if (!Array.isArray(node.links)) continue;
    for (const link of node.links) {
      const target = byId.get(link.to);
      if (!target) continue;
      const key = node.id < target.id ? `${node.id}::${target.id}` : `${target.id}::${node.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      roads.push({
        id: key,
        from: node.id,
        to: target.id,
        regionId: node.regionId,
        distYards: link.distYards,
      });
    }
  }
  return roads;
}

function resolveAssetUrl(val, cdnBase = STREETVIEW_CDN_BASE) {
  if (!val || typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  const cleanBase = String(cdnBase || STREETVIEW_CDN_BASE).replace(/\/$/, '');
  return `${cleanBase}/${trimmed.replace(/^\//, '')}`;
}

function isV3AssetSet(assets) {
  return Boolean(
    assets && (
      String(assets.full || '').includes('/panos-v3/')
      || String(assets.mid || '').includes('/panos-v3/')
    ),
  );
}

function normalizeNode(raw, cdnBase = STREETVIEW_CDN_BASE, existing = null) {
  if (!raw || !raw.id) return null;
  const rawId = String(raw.id);
  const canonicalId = CASC_PANO_ALIASES[rawId] || rawId;
  const fallback = existing || FALLBACK_STREETVIEW_CATALOG.find(n => n.id === canonicalId);
  const aliasId = CANONICAL_TO_CASC_PANO_ID.get(canonicalId) || null;
  const regionId = raw.regionId || fallback?.regionId || 'eastern-kingdoms';
  const rawFull = resolveAssetUrl(raw.assets?.full || raw.full || raw.url, cdnBase);
  const rawMid = resolveAssetUrl(raw.assets?.mid || raw.mid || raw.midUrl, cdnBase);
  const rawThumb = resolveAssetUrl(raw.assets?.thumb || raw.thumb || raw.thumbUrl, cdnBase);
  const hasRemoteAssets = Boolean(rawMid || rawFull);
  const primaryRemote = rawMid || rawFull;
  const derivedThumb = primaryRemote
    ? primaryRemote.replace(/-(?:mid|full)(\.[a-z0-9]+)$/i, '-thumb$1')
    : '';
  const remoteAssets = hasRemoteAssets
    ? {
        thumb: rawThumb || (derivedThumb && derivedThumb !== primaryRemote ? derivedThumb : makeAssets(rawId, cdnBase, true).thumb),
        mid: rawMid || rawFull,
        full: rawFull || rawMid,
      }
    : null;
  const keepExistingV3 = Boolean(existing && isV3AssetSet(existing.assets) && remoteAssets && !isV3AssetSet(remoteAssets));
  const assets = keepExistingV3
    ? existing.assets
    : (remoteAssets || fallback?.assets || makeAssets(canonicalId, cdnBase));

  const spawnOverride = CASC_SPAWN_POS_OVERRIDES[rawId] || (aliasId ? CASC_SPAWN_POS_OVERRIDES[aliasId] : null);
  const yawOverride = Number.isFinite(CASC_YAW_OVERRIDES[rawId])
    ? CASC_YAW_OVERRIDES[rawId]
    : (aliasId && Number.isFinite(CASC_YAW_OVERRIDES[aliasId]) ? CASC_YAW_OVERRIDES[aliasId] : null);
  const worldPos = spawnOverride
    ? [...spawnOverride]
    : Array.isArray(raw.worldPos) && raw.worldPos.length >= 2
      ? raw.worldPos
      : (Number.isFinite(raw.worldX) && Number.isFinite(raw.worldY))
        ? [raw.worldX, raw.worldY, Number.isFinite(raw.eyeZ) ? raw.eyeZ : (fallback?.worldPos?.[2] ?? 0)]
        : (fallback?.worldPos || [0, 0, 0]);

  const normalizedLinks = Array.isArray(raw.links) && raw.links.length
    ? (fallback?.links?.length ? fallback.links : raw.links.map(l => ({
        to: CASC_PANO_ALIASES[l.to || l.id] || String(l.to || l.id || ''),
        bearingDeg: Number(l.bearingDeg ?? l.bearing ?? 0),
        distYards: Number(l.distYards ?? l.distanceYards ?? 120),
      })).filter(l => l.to))
    : (fallback?.links || []);

  return {
    ...(fallback || {}),
    ...raw,
    id: canonicalId,
    cascPanoId: rawId,
    hasLivePano: Boolean(hasRemoteAssets || fallback?.hasLivePano),
    provider: raw.provider || (hasRemoteAssets ? 'wowcosmos-casc' : (fallback?.provider || 'wowcosmos-casc')),
    name: raw.name || fallback?.name || canonicalId,
    subzone: raw.subzone || fallback?.subzone || raw.zone || '',
    zoneId: raw.zoneId || fallback?.zoneId || '',
    regionId,
    eraMask: Array.isArray(raw.eraMask) && raw.eraMask.length ? raw.eraMask : (fallback?.eraMask || ERA_ALL),
    mapId: Number.isFinite(raw.mapId) ? raw.mapId : (fallback?.mapId ?? 0),
    worldPos,
    ...(spawnOverride ? { worldX: spawnOverride[0], worldY: spawnOverride[1], eyeZ: spawnOverride[2] } : {}),
    zoneUv: Array.isArray(raw.zoneUv) && raw.zoneUv.length >= 2 ? raw.zoneUv : (fallback?.zoneUv || [0.5, 0.5]),
    continentUv: Array.isArray(raw.continentUv) && raw.continentUv.length >= 2 ? raw.continentUv : fallback?.continentUv,
    worldUv: Array.isArray(raw.worldUv) && raw.worldUv.length >= 2 ? raw.worldUv : (fallback?.worldUv || [0.5, 0.5]),
    northYawDeg: Number.isFinite(raw.northYawDeg) ? raw.northYawDeg : (fallback?.northYawDeg ?? 0),
    defaultYawDeg: yawOverride !== null
      ? yawOverride
      : (Number.isFinite(raw.defaultYawDeg)
        ? raw.defaultYawDeg
        : (Number.isFinite(raw.heading) ? raw.heading : (fallback?.defaultYawDeg ?? 0))),
    difficultyWeight: Math.min(200, Math.max(100, Number(raw.difficultyWeight ?? fallback?.difficultyWeight ?? 150))),
    loreSnippet: raw.loreSnippet || raw.description || fallback?.loreSnippet || '',
    palette: Array.isArray(raw.palette) && raw.palette.length >= 4
      ? raw.palette
      : (fallback?.palette || ['#244c7a', '#9fc4e0', '#5a6b54', '#efc98e']),
    tags: Array.isArray(raw.tags) && raw.tags.length ? raw.tags : (fallback?.tags || ['iconic']),
    assets,
    links: normalizedLinks,
  };
}

function extractManifestRemoteAssets(raw, cdnBase = STREETVIEW_CDN_BASE) {
  if (!raw) return null;
  const rawId = String(raw.id || '');
  const rawFull = resolveAssetUrl(raw.assets?.full || raw.full || raw.url, cdnBase);
  const rawMid = resolveAssetUrl(raw.assets?.mid || raw.mid || raw.midUrl, cdnBase);
  const rawThumb = resolveAssetUrl(raw.assets?.thumb || raw.thumb || raw.thumbUrl, cdnBase);
  if (!rawMid && !rawFull) return null;
  const primaryRemote = rawMid || rawFull;
  const derivedThumb = primaryRemote.replace(/-(?:mid|full)(\.[a-z0-9]+)$/i, '-thumb$1');
  return {
    thumb: rawThumb || (derivedThumb && derivedThumb !== primaryRemote ? derivedThumb : makeAssets(rawId, cdnBase, true).thumb),
    mid: rawMid || rawFull,
    full: rawFull || rawMid,
  };
}

function buildInstanceCatalogEntry(inst, manifestRaw = null, cdnBase = STREETVIEW_CDN_BASE, existing = null) {
  if (!inst) return null;
  const remoteAssets = extractManifestRemoteAssets(manifestRaw, cdnBase);
  const keepExistingV3 = Boolean(existing && isV3AssetSet(existing.assets) && remoteAssets && !isV3AssetSet(remoteAssets));
  const assets = keepExistingV3
    ? existing.assets
    : (remoteAssets || existing?.assets || inst.assets || null);
  const hasLivePano = Boolean(remoteAssets || existing?.hasLivePano || inst.hasLivePano);
  const catSub = inst.category === 'raid'
    ? 'Raid Instance'
    : (inst.category === 'cave' ? 'Subterranean Cave' : 'Dungeon Instance');
  return {
    ...(existing || {}),
    ...inst,
    isInstance: true,
    hasLivePano,
    provider: hasLivePano ? 'wowcosmos-casc' : 'wowcosmos-instance',
    subzone: inst.subzone || catSub,
    zoneId: inst.zoneId || inst.id,
    eraMask: Array.isArray(inst.eraMask) && inst.eraMask.length
      ? inst.eraMask
      : (inst.expansion ? [inst.expansion] : ERA_ALL),
    northYawDeg: Number.isFinite(inst.northYawDeg) ? inst.northYawDeg : 0,
    defaultYawDeg: Number.isFinite(manifestRaw?.defaultYawDeg)
      ? manifestRaw.defaultYawDeg
      : (Number.isFinite(inst.defaultYawDeg) ? inst.defaultYawDeg : 0),
    palette: inst.palette || ['#241928', '#7a4864', '#382c36', '#f2b866'],
    worldUv: inst.worldUv || continentToWorldUv(inst.regionId, 0.5, 0.5),
    assets,
    links: [],
  };
}

function buildRavensViewCatalogEntry(preset, manifestRaw = null, cdnBase = STREETVIEW_CDN_BASE, existing = null) {
  if (!preset) return null;
  const remoteAssets = extractManifestRemoteAssets(manifestRaw, cdnBase);
  const keepExistingV3 = Boolean(existing && isV3AssetSet(existing.assets) && remoteAssets && !isV3AssetSet(remoteAssets));
  const assets = keepExistingV3
    ? existing.assets
    : (remoteAssets || existing?.assets || preset.assets || null);
  const hasLivePano = Boolean(remoteAssets || existing?.hasLivePano || preset.hasLivePano);
  const fixedEyeZ = Number.isFinite(preset.fixedEyeZ)
    ? preset.fixedEyeZ
    : (Array.isArray(preset.worldPos) && Number.isFinite(Number(preset.worldPos[2]))
      ? Number(preset.worldPos[2])
      : (Number.isFinite(preset.groundZ) && Number.isFinite(preset.altitudeOffset)
        ? preset.groundZ + preset.altitudeOffset
        : null));
  const defaultPitchDeg = Number.isFinite(preset.defaultPitchDeg) ? preset.defaultPitchDeg : -33;
  return {
    ...(existing || {}),
    ...preset,
    isRavensView: true,
    hasLivePano,
    provider: hasLivePano ? 'wowcosmos-casc' : 'wowcosmos-ravens-view',
    fixedEyeZ,
    pitchDeg: defaultPitchDeg,
    defaultPitchDeg,
    navMode: 'fly',
    eraMask: Array.isArray(preset.eraMask) && preset.eraMask.length ? preset.eraMask : ERA_ALL,
    northYawDeg: Number.isFinite(preset.northYawDeg) ? preset.northYawDeg : 0,
    defaultYawDeg: Number.isFinite(manifestRaw?.defaultYawDeg)
      ? manifestRaw.defaultYawDeg
      : (Number.isFinite(preset.defaultYawDeg) ? preset.defaultYawDeg : 0),
    palette: preset.palette || ['#1e497a', '#9fc7e8', '#4d6149', '#f2c97d'],
    tags: Array.isArray(preset.tags) && preset.tags.length ? preset.tags : ['aerial', 'ravens-view', 'iconic'],
    worldUv: preset.worldUv || continentToWorldUv(preset.regionId, 0.5, 0.5),
    assets,
    links: [],
  };
}

const mergedSpecialEntriesById = new Map();

/**
 * Return all 26 Dungeons, Raids & Caves normalized for Street View, upgraded with any
 * manifest-merged 4K panos-v3 assets.
 */
export function getMergedStreetViewInstances() {
  return STREETVIEW_INSTANCES.map(inst =>
    mergedSpecialEntriesById.get(inst.id) || buildInstanceCatalogEntry(inst),
  );
}

// The scenes use Retail CASC maps. Keep historical encounters and other entrances
// separate even when they share a name, journal ID, or floor artwork.
const retailInstanceStreetView = new Map([
  ['algethar-academy', 'algethar-academy'],
  ['blackrock-depths', 'blackrock-depths'],
  ['deadmines-dungeon', 'deadmines'],
  ['freehold', 'freehold'],
  ['scarlet-monastery-dungeon', 'scarlet-monastery'],
  ['shadowfang-keep-dungeon', 'shadowfang-keep'],
  ['stratholme-main-gate', 'stratholme'],
  ['wailing-caverns', 'wailing-caverns'],
  ['zulfarrak', 'zul-farrak'],
  ['zulgurub', 'zul-gurub'],
  ['black-temple', 'black-temple'],
  ['blackwing-lair', 'blackwing-lair'],
  ['castle-nathria', 'castle-nathria'],
  ['firelands', 'firelands'],
  ['icecrown-citadel', 'icecrown-citadel'],
  ['karazhan', 'karazhan'],
  ['molten-core', 'molten-core'],
  ['naxxramas', 'naxxramas'],
  ['onyxias-lair', 'onyxias-lair'],
  ['sunwell-plateau', 'sunwell-plateau'],
  ['temple-of-ahnqiraj', 'temple-of-ahnqiraj'],
  ['ulduar', 'ulduar'],
]);

export function resolveInstanceStreetViewEntry(chart, { edition, expansion } = {}) {
  if (edition !== 'retail' || !chart) return null;
  const sceneId = retailInstanceStreetView.get(chart.instanceParentId || chart.id);
  const scene = sceneId ? getStreetViewInstance(sceneId) : null;
  if (!scene || scene.category !== (chart.instanceKind || chart.instanceBossKind)) return null;

  const eraId = expansion?.id ?? expansion;
  const currentEra = STREETVIEW_ERA_ORDER.indexOf(eraId);
  const firstEra = scene.id === 'stratholme' ? 'cataclysm' : chart.expansion || scene.expansion;
  const availableFrom = STREETVIEW_ERA_ORDER.indexOf(firstEra);
  if (currentEra < availableFrom || availableFrom === -1 || eraId === 'forever') {
    return null;
  }

  return mergedSpecialEntriesById.get(scene.id) || buildInstanceCatalogEntry(scene);
}

/**
 * Return all 25 Raven's View aerial presets normalized for Street View, upgraded with any
 * manifest-merged 4K panos-v3 assets.
 */
export function getMergedRavensViewPresets() {
  return RAVENS_VIEW_PRESETS.map(preset =>
    mergedSpecialEntriesById.get(preset.id) || buildRavensViewCatalogEntry(preset),
  );
}

/**
 * Look up any Street View entry ID across outdoor catalog nodes, Dungeons/Raids/Caves
 * (`STREETVIEW_INSTANCES`), and Raven's View aerial presets (`RAVENS_VIEW_PRESETS`)
 * so `?sv=<instance-id>` and `?sv=<ravens-id>` URL deep-links open cleanly.
 */
export function resolveAnyStreetViewEntry(id, catalogNodes = null) {
  const rawId = String(id || '').trim();
  if (!rawId) return null;
  const lowerId = rawId.toLowerCase();
  const canonicalId = CASC_PANO_ALIASES[rawId] || CASC_PANO_ALIASES[lowerId] || rawId;

  if (catalogNodes) {
    if (catalogNodes instanceof Map) {
      const hit = catalogNodes.get(rawId) || catalogNodes.get(canonicalId) || catalogNodes.get(lowerId);
      if (hit) return hit;
    } else if (Array.isArray(catalogNodes)) {
      const hit = catalogNodes.find(n =>
        n && (n.id === rawId || n.id === canonicalId || n.id === lowerId || n.cascPanoId === rawId || n.cascPanoId === lowerId),
      );
      if (hit) return hit;
    } else if (typeof catalogNodes === 'object') {
      const mapHit = catalogNodes.nodeById?.get?.(rawId)
        || catalogNodes.nodeById?.get?.(canonicalId)
        || catalogNodes.nodeById?.get?.(lowerId);
      if (mapHit) return mapHit;
      for (const list of [catalogNodes.nodes, catalogNodes.instances, catalogNodes.ravensPresets]) {
        if (!Array.isArray(list)) continue;
        const hit = list.find(n =>
          n && (n.id === rawId || n.id === canonicalId || n.id === lowerId || n.cascPanoId === rawId),
        );
        if (hit) return hit;
      }
    }
  }

  const specialHit = mergedSpecialEntriesById.get(rawId) || mergedSpecialEntriesById.get(lowerId);
  if (specialHit) return specialHit;

  const fallbackHit = FALLBACK_STREETVIEW_CATALOG.find(n =>
    n.id === rawId || n.id === canonicalId || n.id === lowerId || n.cascPanoId === rawId || n.cascPanoId === lowerId,
  );
  if (fallbackHit) return fallbackHit;

  const inst = getStreetViewInstance(rawId) || getStreetViewInstance(lowerId);
  if (inst) return buildInstanceCatalogEntry(inst);

  const raven = getRavensViewPreset(rawId) || getRavensViewPreset(lowerId);
  if (raven) return buildRavensViewCatalogEntry(raven);

  return null;
}

/**
 * Merges manifest inline nodes onto a base catalog (preserving curated overrides
 * and upgrading any outdoor node, Dungeon/Raid/Cave instance, or Raven's View preset
 * with live R2 panos-v2 / 4K panos-v3 assets).
 */
export function mergeCatalogWithManifest(baseNodes, manifest, cdnBase = STREETVIEW_CDN_BASE) {
  const cleanBase = String(cdnBase || STREETVIEW_CDN_BASE).replace(/\/$/, '');
  const mergedMap = new Map(
    (baseNodes || FALLBACK_STREETVIEW_CATALOG).map(node => [
      node.id,
      { ...node, links: Array.isArray(node.links) ? node.links.map(l => ({ ...l })) : [] },
    ]),
  );
  const inlineNodes = Array.isArray(manifest?.nodes)
    ? manifest.nodes
    : Array.isArray(manifest?.panoramas)
      ? manifest.panoramas
      : [];
  for (const raw of inlineNodes) {
    if (!raw || !raw.id) continue;
    const rawId = String(raw.id);
    const canonicalId = CASC_PANO_ALIASES[rawId] || rawId;
    const existing = mergedMap.get(canonicalId) || null;
    if (existing) {
      const norm = normalizeNode(raw, cleanBase, existing);
      if (norm) mergedMap.set(norm.id, norm);
      continue;
    }

    const inst = getStreetViewInstance(canonicalId);
    if (inst) {
      const normInst = buildInstanceCatalogEntry(inst, raw, cleanBase, mergedSpecialEntriesById.get(inst.id) || null);
      if (normInst) mergedMap.set(normInst.id, normInst);
      continue;
    }

    const raven = getRavensViewPreset(canonicalId);
    if (raven) {
      const normRaven = buildRavensViewCatalogEntry(raven, raw, cleanBase, mergedSpecialEntriesById.get(raven.id) || null);
      if (normRaven) mergedMap.set(normRaven.id, normRaven);
      continue;
    }

    const norm = normalizeNode(raw, cleanBase, null);
    if (norm && Array.isArray(raw.worldUv) && raw.worldUv.length >= 2) {
      mergedMap.set(norm.id, norm);
    }
  }
  return mergedMap;
}

let cachedCatalogPromise = null;

async function fetchCatalogJson(url) {
  const request = new AbortController();
  const timer = setTimeout(() => request.abort(), 12000);
  try {
    const response = await fetch(url, { signal: request.signal, cache: 'default' });
    return response.ok ? await response.json() : null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches `${STREETVIEW_CDN_BASE}/manifest.json` and merges live R2 region shards
 * with FALLBACK_STREETVIEW_CATALOG, STREETVIEW_INSTANCES, and RAVENS_VIEW_PRESETS
 * so live CASC-baked panoramas take priority while keeping all curated viewpoints
 * playable immediately.
 */
export async function loadStreetViewCatalog({ forceRefresh = false, cdnBase = STREETVIEW_CDN_BASE } = {}) {
  if (cachedCatalogPromise && !forceRefresh && cdnBase === STREETVIEW_CDN_BASE) {
    return cachedCatalogPromise;
  }

  const cleanBase = String(cdnBase || STREETVIEW_CDN_BASE).replace(/\/$/, '');

  const loader = (async () => {
    let mergedMap = mergeCatalogWithManifest(FALLBACK_STREETVIEW_CATALOG, null, cleanBase);
    let source = 'fallback';
    let manifest = null;
    let incomplete = true;

    if (typeof fetch === 'function') {
      try {
        manifest = await fetchCatalogJson(`${cleanBase}/manifest.json`);
        if (manifest && typeof manifest === 'object') {
          source = 'merged';
          mergedMap = mergeCatalogWithManifest(FALLBACK_STREETVIEW_CATALOG, manifest, cleanBase);
          incomplete = false;

          // Load any R2 region shards referenced by manifest.regions / manifest.shards
          const shardUrls = [];
          if (Array.isArray(manifest?.shards)) {
            for (const entry of manifest.shards) {
              if (typeof entry === 'string') {
                shardUrls.push(entry.startsWith('http') ? entry : `${cleanBase}/${entry.replace(/^\//, '')}`);
              } else if (entry?.url) {
                shardUrls.push(entry.url);
              } else if (entry?.path) {
                shardUrls.push(`${cleanBase}/${entry.path.replace(/^\//, '')}`);
              }
            }
          } else if (manifest?.regions && typeof manifest.regions === 'object') {
            for (const val of Object.values(manifest.regions)) {
              if (typeof val === 'string') shardUrls.push(val.startsWith('http') ? val : `${cleanBase}/${val.replace(/^\//, '')}`);
              else if (val?.shard) shardUrls.push(val.shard.startsWith('http') ? val.shard : `${cleanBase}/${val.shard.replace(/^\//, '')}`);
            }
          }

          if (shardUrls.length) {
            const shardResults = await Promise.allSettled(shardUrls.map(fetchCatalogJson));
            for (const result of shardResults) {
              const data = result.status === 'fulfilled' ? result.value : null;
              const shardNodes = Array.isArray(data) ? data : data?.nodes;
              if (!Array.isArray(shardNodes)) {
                incomplete = true;
                continue;
              }
              for (const raw of shardNodes) {
                if (!raw || !raw.id) continue;
                const canonicalId = CASC_PANO_ALIASES[String(raw.id)] || String(raw.id);
                const existing = mergedMap.get(canonicalId) || null;
                const inst = !existing ? getStreetViewInstance(canonicalId) : null;
                const raven = !existing && !inst ? getRavensViewPreset(canonicalId) : null;
                const norm = inst
                  ? buildInstanceCatalogEntry(inst, raw, cleanBase)
                  : (raven
                    ? buildRavensViewCatalogEntry(raven, raw, cleanBase)
                    : normalizeNode(raw, cleanBase, existing));
                if (norm) mergedMap.set(norm.id, norm);
              }
            }
          }
        }
      } catch {
        // Offline or manifest not uploaded yet — seamlessly serve curated baseline.
        incomplete = true;
      }
    }

    // Separate outdoor world nodes from manifest-upgraded instances & Raven's View presets
    const nodes = [];
    for (const entry of mergedMap.values()) {
      if (entry.isInstance || entry.isRavensView) {
        mergedSpecialEntriesById.set(entry.id, entry);
      } else {
        nodes.push(entry);
      }
    }

    const instances = STREETVIEW_INSTANCES.map(inst => {
      const upgraded = mergedMap.get(inst.id) || mergedSpecialEntriesById.get(inst.id) || buildInstanceCatalogEntry(inst);
      mergedSpecialEntriesById.set(inst.id, upgraded);
      return upgraded;
    });

    const ravensPresets = RAVENS_VIEW_PRESETS.map(preset => {
      const upgraded = mergedMap.get(preset.id) || mergedSpecialEntriesById.get(preset.id) || buildRavensViewCatalogEntry(preset);
      mergedSpecialEntriesById.set(preset.id, upgraded);
      return upgraded;
    });

    const roads = deriveStreetViewRoads(nodes);
    const nodeById = new Map(nodes.map(n => [n.id, n]));
    for (const inst of instances) nodeById.set(inst.id, inst);
    for (const preset of ravensPresets) nodeById.set(preset.id, preset);

    return {
      nodes,
      instances,
      ravensPresets,
      roads,
      nodeById,
      regions: STREETVIEW_REGIONS,
      source,
      manifest,
      incomplete,
    };
  })();

  if (cdnBase === STREETVIEW_CDN_BASE) {
    cachedCatalogPromise = loader;
    const reset = () => {
      if (cachedCatalogPromise === loader) cachedCatalogPromise = null;
    };
    loader.then(catalog => { if (catalog.incomplete) reset(); }, reset);
  }
  return loader;
}

/**
 * Filter Street View nodes by expansion/era ID.
 */
export function filterNodesByEra(nodes, eraId) {
  if (!Array.isArray(nodes)) return [];
  if (!eraId || eraId === 'all' || eraId === 'retail') return nodes;
  const normalized = String(eraId).trim().toLowerCase();
  return nodes.filter(node => {
    if (!Array.isArray(node.eraMask) || !node.eraMask.length) return true;
    return node.eraMask.includes(normalized);
  });
}

/**
 * Filter Street View nodes by continent/region ID (or array of region IDs).
 */
export function filterNodesByRegion(nodes, regionId) {
  if (!Array.isArray(nodes)) return [];
  if (!regionId || regionId === 'all' || regionId === 'azeroth') {
    if (regionId === 'azeroth') {
      return nodes.filter(n => STREETVIEW_REGIONS[n.regionId]?.world === 'azeroth');
    }
    return nodes;
  }
  if (Array.isArray(regionId)) {
    const allowed = new Set(regionId.map(r => String(r).toLowerCase()));
    return nodes.filter(n => allowed.has(String(n.regionId).toLowerCase()));
  }
  const target = String(regionId).trim().toLowerCase();
  return nodes.filter(n => String(n.regionId).toLowerCase() === target);
}

/**
 * Filter Street View nodes by WoWGuesser / discovery pool preset.
 */
export function filterNodesByPool(nodes, pool) {
  if (!Array.isArray(nodes)) return [];
  if (!pool || pool === 'all') return nodes;
  if (Array.isArray(pool)) {
    const set = new Set(pool.map(v => String(v).toLowerCase()));
    return nodes.filter(n => set.has(n.id.toLowerCase()) || set.has(n.regionId.toLowerCase()));
  }
  const key = String(pool).trim().toLowerCase();
  if (key === 'iconic' || key === 'easy') {
    return nodes.filter(n => n.difficultyWeight >= 184 || n.tags?.includes('iconic'));
  }
  if (key === 'capitals') {
    return nodes.filter(n => n.tags?.includes('capital'));
  }
  if (key === 'explorer' || key === 'hard') {
    return nodes.filter(n => n.difficultyWeight <= 185);
  }
  if (key === 'classic') {
    return filterNodesByEra(nodes, 'classic');
  }
  if (key === 'azeroth') {
    return filterNodesByRegion(nodes, 'azeroth');
  }
  if (key === 'offworld' || key === 'outland-draenor') {
    return nodes.filter(n => n.regionId === 'outland' || n.regionId === 'draenor');
  }
  if (STREETVIEW_REGIONS[key]) {
    return filterNodesByRegion(nodes, key);
  }
  const byTag = nodes.filter(n => Array.isArray(n.tags) && n.tags.includes(key));
  return byTag.length ? byTag : nodes;
}

/**
 * Normalize projection output from projectFn (accepts project(node) or project(u, v, node)).
 */
export function projectStreetViewNode(projectFn, node) {
  if (typeof projectFn !== 'function' || !node) return null;
  let raw;
  if (projectFn.length >= 2) {
    raw = projectFn(node.worldUv[0], node.worldUv[1], node);
  } else {
    raw = projectFn(node);
  }
  if (!raw) return null;
  if (Array.isArray(raw)) {
    const [x, y, depth = 1] = raw;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x, y, depth: Number.isFinite(depth) ? depth : 1 };
  }
  if (typeof raw === 'object' && Number.isFinite(raw.x) && Number.isFinite(raw.y)) {
    return { x: raw.x, y: raw.y, depth: Number.isFinite(raw.depth) ? raw.depth : 1 };
  }
  return null;
}

/**
 * Finds the nearest front-facing Street View node to (clientX, clientY) within maxPx.
 * Returns { node, x, y, depth, distance } or null.
 */
export function findNearestNode(nodes, projectFn, clientX, clientY, maxPx = 44) {
  if (!Array.isArray(nodes) || !nodes.length || typeof projectFn !== 'function') return null;
  let best = null;
  let bestDist = maxPx;

  for (const node of nodes) {
    const pt = projectStreetViewNode(projectFn, node);
    if (!pt || pt.depth < 0.08) continue;
    const dist = Math.hypot(pt.x - clientX, pt.y - clientY);
    if (dist <= bestDist) {
      bestDist = dist;
      best = { node, x: pt.x, y: pt.y, depth: pt.depth, distance: dist };
    }
  }
  return best;
}

// ============================================================================
// Procedural 360° Equirectangular Warcraft Vista Painter (Zero-Black-Screen Fallback)
// ============================================================================

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const clean = String(hex || '#446688').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (!Number.isFinite(num)) return [68, 102, 136];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixHex(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

function rgbaHex(hex, alpha) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

function bearingToX(bearingDeg, northYawDeg, width) {
  const rel = (((bearingDeg - (northYawDeg || 0)) % 360) + 360) % 360;
  return (rel / 360) * width;
}

function paintWrapped(ctx, width, drawFn) {
  drawFn(0);
  drawFn(-width);
  drawFn(width);
}

/**
 * Renders a seamless, biome-accurate 360° equirectangular Warcraft vista canvas
 * as a zero-broken-screen fallback when R2 panoramas are not uploaded yet.
 */
export function buildProceduralPanoramaCanvas(node, width = 2048, height = 1024) {
  const canvas = typeof document !== 'undefined'
    ? document.createElement('canvas')
    : { width, height, getContext: () => null };
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return canvas;

  const [skyTop, skyHorizon, groundBase, accent] = node?.palette || ['#244c7a', '#9fc4e0', '#5a6b54', '#efc98e'];
  const tags = new Set(node?.tags || []);
  const rng = createRng(hashSeed(node?.id || 'azeroth'));
  const horizonY = height * 0.51;
  const isNight = tags.has('fel') || tags.has('void') || tags.has('arcane') || tags.has('plaguelands')
    || node?.regionId === 'outland' || node?.id?.includes('karazhan') || node?.id?.includes('suramar')
    || node?.id?.includes('darnassus') || node?.id?.includes('icecrown') || node?.id?.includes('karabor');
  const isSnow = tags.has('snow');
  const isDesert = tags.has('desert') || tags.has('canyon');
  const isVolcanic = tags.has('volcanic');
  const isHarbor = tags.has('harbor') || tags.has('coast');
  const isUnderground = tags.has('underground');
  const isCity = tags.has('city') || tags.has('capital');
  const isPandaria = tags.has('pandaria');

  // 1. Sky Dome
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + height * 0.04);
  skyGrad.addColorStop(0, skyTop);
  skyGrad.addColorStop(0.55, mixHex(skyTop, skyHorizon, 0.48));
  skyGrad.addColorStop(0.92, skyHorizon);
  skyGrad.addColorStop(1, mixHex(skyHorizon, accent, 0.2));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, horizonY + height * 0.05);

  // 2. Stars / Cosmic Nebula / Aurora
  if (isNight || node?.regionId === 'outland' || node?.regionId === 'northrend') {
    const starCount = Math.round(width * 0.16);
    for (let i = 0; i < starCount; i++) {
      const sx = rng() * width;
      const sy = Math.pow(rng(), 1.45) * (horizonY * 0.88);
      const sr = 0.6 + rng() * 1.6;
      const sa = 0.25 + rng() * 0.72;
      ctx.fillStyle = i % 7 === 0 ? rgbaHex(accent, sa) : `rgba(235,244,255,${sa})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Aurora ribbons for Northrend / Outland / Shadowmoon / Suramar
  if (node?.regionId === 'northrend' || node?.regionId === 'outland' || tags.has('arcane')) {
    ctx.save();
    for (let band = 0; band < 3; band++) {
      const baseY = horizonY * (0.24 + band * 0.14);
      const amp = height * (0.04 + band * 0.015);
      const phase = rng() * Math.PI * 2;
      const grad = ctx.createLinearGradient(0, baseY - amp * 2, 0, baseY + amp * 2);
      grad.addColorStop(0, rgbaHex(accent, 0));
      grad.addColorStop(0.5, rgbaHex(accent, 0.16 - band * 0.03));
      grad.addColorStop(1, rgbaHex(accent, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      const steps = 72;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = t * Math.PI * 2;
        const y = baseY + Math.sin(a * 2 + phase) * amp + Math.cos(a * 3 - phase) * (amp * 0.45);
        ctx.lineTo(t * width, y);
      }
      ctx.lineTo(width, baseY + amp * 2.2);
      ctx.lineTo(0, baseY + amp * 2.2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Sun / Twin Moons / Beledar Crystal Sun / Outland Shattered Planet
  const sunX = bearingToX((node?.defaultYawDeg || 45) + 32, node?.northYawDeg || 0, width);
  const sunY = isUnderground ? horizonY * 0.38 : horizonY * (isNight ? 0.34 : 0.44);
  const sunRadius = height * (isUnderground ? 0.095 : 0.042);

  paintWrapped(ctx, width, offsetX => {
    const cx = sunX + offsetX;
    const halo = ctx.createRadialGradient(cx, sunY, sunRadius * 0.2, cx, sunY, sunRadius * 6.5);
    halo.addColorStop(0, rgbaHex(accent, 0.85));
    halo.addColorStop(0.25, rgbaHex(accent, 0.34));
    halo.addColorStop(0.65, rgbaHex(skyHorizon, 0.12));
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, sunY, sunRadius * 6.5, 0, Math.PI * 2);
    ctx.fill();

    if (node?.id === 'ka-hallowfall-mereldar') {
      // Beledar radiant crystal embedded in cavern ceiling
      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.moveTo(cx, sunY + sunRadius * 1.8);
      ctx.lineTo(cx - sunRadius * 0.85, sunY - sunRadius * 0.3);
      ctx.lineTo(cx, sunY - sunRadius * 1.4);
      ctx.lineTo(cx + sunRadius * 0.85, sunY - sunRadius * 0.3);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = isNight ? '#eef6ff' : '#fff7dc';
      ctx.beginPath();
      ctx.arc(cx, sunY, sunRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Secondary Blue Child moon on Azeroth night skies
    if (isNight && !isUnderground) {
      const m2x = cx + width * 0.12;
      const m2y = sunY - height * 0.06;
      ctx.fillStyle = 'rgba(148, 205, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(m2x, m2y, sunRadius * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 4. Seamless Painted Cloud Banks (or Cavern Vault Ribs for Underground)
  if (isUnderground) {
    ctx.save();
    for (let rib = 0; rib < 10; rib++) {
      const rx = (rib / 10) * width;
      ctx.strokeStyle = rgbaHex(skyTop, 0.55);
      ctx.lineWidth = width * 0.018;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.quadraticCurveTo(rx + width * 0.03, horizonY * 0.55, rx - width * 0.01, horizonY);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    for (let layer = 0; layer < 2; layer++) {
      const cloudY = horizonY * (0.48 + layer * 0.24);
      const count = 14 + layer * 6;
      for (let i = 0; i < count; i++) {
        const cx = rng() * width;
        const cy = cloudY + (rng() - 0.5) * height * 0.11;
        const rx = width * (0.045 + rng() * 0.075);
        const ry = height * (0.015 + rng() * 0.025);
        const alpha = (isNight ? 0.14 : 0.24) - layer * 0.04;
        paintWrapped(ctx, width, ox => {
          const cg = ctx.createRadialGradient(cx + ox, cy, rx * 0.1, cx + ox, cy, rx);
          cg.addColorStop(0, rgbaHex(mixHex(skyHorizon, '#ffffff', 0.5), alpha));
          cg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = cg;
          ctx.save();
          ctx.translate(cx + ox, cy);
          ctx.scale(1, ry / rx);
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }
    }
  }

  // 5. Three Seamless Periodic Mountain / Karst / Mesa Horizon Layers
  const ridgeConfigs = [
    { amp: height * 0.11, base: horizonY + 4, freq: [2, 5, 9], color: mixHex(skyHorizon, skyTop, 0.42), alpha: 0.78 },
    { amp: height * 0.085, base: horizonY + 8, freq: [3, 7, 13], color: mixHex(groundBase, skyTop, 0.45), alpha: 0.9 },
    { amp: height * 0.058, base: horizonY + 12, freq: [4, 11, 19], color: mixHex(groundBase, '#101418', 0.32), alpha: 0.98 },
  ];

  const ridgeScale = tags.has('mountain') || isPandaria || tags.has('canyon') ? 1.42 : (tags.has('plains') || isHarbor ? 0.58 : 1.0);
  for (const cfg of ridgeConfigs) {
    const p1 = rng() * Math.PI * 2;
    const p2 = rng() * Math.PI * 2;
    const p3 = rng() * Math.PI * 2;
    ctx.fillStyle = cfg.color;
    ctx.globalAlpha = cfg.alpha;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + height * 0.1);
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const a = u * Math.PI * 2;
      let h = (Math.sin(a * cfg.freq[0] + p1) * 0.5 + 0.5) * 0.55
        + (Math.sin(a * cfg.freq[1] + p2) * 0.5 + 0.5) * 0.3
        + (Math.cos(a * cfg.freq[2] + p3) * 0.5 + 0.5) * 0.15;
      if (isPandaria) h = Math.pow(h, 0.72); // Dramatic karst pillars
      if (tags.has('canyon')) h = Math.min(0.85, Math.floor(h * 5) / 5 + h * 0.25); // Stepped mesas
      const y = cfg.base - h * cfg.amp * ridgeScale;
      ctx.lineTo(u * width, y);
    }
    ctx.lineTo(width, horizonY + height * 0.12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 6. Iconic Biome Landmarks & Silhouettes around the 360° Horizon
  const mainLandmarkX = bearingToX(node?.defaultYawDeg || 0, node?.northYawDeg || 0, width);

  paintWrapped(ctx, width, ox => {
    const lx = mainLandmarkX + ox;
    if (tags.has('portal')) {
      // Dark Portal twin monolithic pillars + swirling energy core
      const pw = width * 0.055;
      const ph = height * 0.22;
      const pGrad = ctx.createRadialGradient(lx, horizonY - ph * 0.42, ph * 0.04, lx, horizonY - ph * 0.42, pw * 0.85);
      pGrad.addColorStop(0, '#ffffff');
      pGrad.addColorStop(0.25, accent);
      pGrad.addColorStop(0.7, rgbaHex(accent, 0.35));
      pGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.ellipse(lx, horizonY - ph * 0.42, pw * 0.6, ph * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1b1719';
      ctx.fillRect(lx - pw * 0.62, horizonY - ph, pw * 0.28, ph);
      ctx.fillRect(lx + pw * 0.34, horizonY - ph, pw * 0.28, ph);
      ctx.fillRect(lx - pw * 0.74, horizonY - ph * 1.06, pw * 1.48, ph * 0.14);
    } else if (node?.id === 'kal-silithus-sword-crater') {
      // Colossal Sargeras Sword plunging at an angle
      ctx.save();
      ctx.translate(lx, horizonY);
      ctx.rotate(-0.16);
      ctx.fillStyle = '#24181c';
      ctx.beginPath();
      ctx.moveTo(-width * 0.016, 12);
      ctx.lineTo(-width * 0.022, -height * 0.34);
      ctx.lineTo(width * 0.022, -height * 0.34);
      ctx.lineTo(width * 0.016, 12);
      ctx.closePath();
      ctx.fill();
      // Crossguard
      ctx.fillRect(-width * 0.072, -height * 0.35, width * 0.144, height * 0.028);
      ctx.fillRect(-width * 0.012, -height * 0.43, width * 0.024, height * 0.09);
      // Molten edge glow
      ctx.strokeStyle = rgbaHex(accent, 0.85);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -height * 0.33);
      ctx.stroke();
      ctx.restore();
    } else if (tags.has('citadel') || tags.has('arcane') || isCity) {
      // Cluster of Warcraft spires, cathedral towers, or Icecrown saronite peaks
      const spireCount = isCity ? 7 : 5;
      for (let i = 0; i < spireCount; i++) {
        const offset = (i - (spireCount - 1) / 2) * (width * 0.026);
        const hFactor = 1 - Math.abs(i - (spireCount - 1) / 2) / (spireCount * 0.75);
        const sw = width * (0.014 + hFactor * 0.014);
        const sh = height * (0.09 + hFactor * 0.14);
        const sx = lx + offset;
        ctx.fillStyle = mixHex(skyTop, '#12151f', 0.62);
        ctx.fillRect(sx - sw / 2, horizonY - sh * 0.68, sw, sh * 0.72);
        // Pointed turret roof
        ctx.fillStyle = tags.has('alliance') ? '#264f8a' : (tags.has('horde') ? '#7d2820' : mixHex(accent, '#242236', 0.55));
        ctx.beginPath();
        ctx.moveTo(sx - sw * 0.64, horizonY - sh * 0.68);
        ctx.lineTo(sx, horizonY - sh);
        ctx.lineTo(sx + sw * 0.64, horizonY - sh * 0.68);
        ctx.closePath();
        ctx.fill();
        // Glowing warm windows
        ctx.fillStyle = rgbaHex(accent, 0.88);
        ctx.fillRect(sx - sw * 0.14, horizonY - sh * 0.5, sw * 0.28, sh * 0.12);
      }
    } else if (isPandaria || tags.has('temple')) {
      // Sweeping tiered temple/pagoda silhouette
      for (let tier = 0; tier < 3; tier++) {
        const tw = width * (0.08 - tier * 0.018);
        const ty = horizonY - height * (0.045 + tier * 0.045);
        ctx.fillStyle = '#1c2429';
        ctx.fillRect(lx - tw * 0.36, ty, tw * 0.72, height * 0.048);
        ctx.fillStyle = isPandaria ? '#24665c' : '#3a4152';
        ctx.beginPath();
        ctx.moveTo(lx - tw * 0.62, ty + 4);
        ctx.quadraticCurveTo(lx, ty - height * 0.028, lx + tw * 0.62, ty + 4);
        ctx.lineTo(lx + tw * 0.42, ty + height * 0.012);
        ctx.lineTo(lx - tw * 0.42, ty + height * 0.012);
        ctx.closePath();
        ctx.fill();
      }
    }
  });

  // 7. Ground Plane (or Shimmering Harbor Water + Stone Quay)
  const groundGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  groundGrad.addColorStop(0, mixHex(skyHorizon, groundBase, 0.55));
  groundGrad.addColorStop(0.18, groundBase);
  groundGrad.addColorStop(0.65, mixHex(groundBase, '#14181e', 0.42));
  groundGrad.addColorStop(1, mixHex(groundBase, '#0a0d12', 0.72));
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  // Subtle horizontal atmospheric mist band right across the horizon
  const mistGrad = ctx.createLinearGradient(0, horizonY - height * 0.06, 0, horizonY + height * 0.08);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(0.5, rgbaHex(skyHorizon, 0.38));
  mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, horizonY - height * 0.06, width, height * 0.14);

  // Harbor water shimmer band on one hemisphere
  if (isHarbor) {
    const waterGrad = ctx.createLinearGradient(0, horizonY, 0, horizonY + height * 0.18);
    waterGrad.addColorStop(0, rgbaHex(mixHex(skyHorizon, '#1d6c8f', 0.6), 0.86));
    waterGrad.addColorStop(1, rgbaHex('#0d2d45', 0.85));
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, horizonY, width, height * 0.16);

    // Sun shimmer ripples
    paintWrapped(ctx, width, ox => {
      for (let r = 0; r < 18; r++) {
        const ry = horizonY + 6 + r * (height * 0.0085);
        const rw = width * (0.012 + r * 0.0025);
        ctx.fillStyle = rgbaHex(accent, 0.34 - r * 0.014);
        ctx.fillRect(sunX + ox - rw / 2, ry, rw, 2);
      }
    });
  }

  // 8. Biome Foliage / Spires / Rocks ringing the midground
  const propCount = tags.has('forest') ? 46 : (isDesert ? 16 : 26);
  for (let i = 0; i < propCount; i++) {
    const px = rng() * width;
    const scale = 0.6 + rng() * 0.9;
    const py = horizonY + height * (0.01 + rng() * 0.025);
    ctx.fillStyle = mixHex(groundBase, '#0c1114', 0.56);
    if (tags.has('forest') || isSnow || tags.has('plains')) {
      // Layered pine / oak silhouettes
      const th = height * 0.068 * scale;
      const tw = width * 0.011 * scale;
      paintWrapped(ctx, width, ox => {
        ctx.beginPath();
        ctx.moveTo(px + ox, py - th);
        ctx.lineTo(px + ox - tw, py);
        ctx.lineTo(px + ox + tw, py);
        ctx.closePath();
        ctx.fill();
      });
    } else if (tags.has('swamp')) {
      // Giant Zangarmarsh glowing mushroom cap
      const mh = height * 0.07 * scale;
      const mr = width * 0.016 * scale;
      paintWrapped(ctx, width, ox => {
        ctx.fillRect(px + ox - mr * 0.14, py - mh, mr * 0.28, mh);
        ctx.fillStyle = rgbaHex(accent, 0.45);
        ctx.beginPath();
        ctx.ellipse(px + ox, py - mh, mr, mh * 0.28, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      });
    } else if (isVolcanic || tags.has('canyon')) {
      // Obsidian crag
      const ch = height * 0.055 * scale;
      const cw = width * 0.018 * scale;
      paintWrapped(ctx, width, ox => {
        ctx.beginPath();
        ctx.moveTo(px + ox - cw, py);
        ctx.lineTo(px + ox - cw * 0.3, py - ch);
        ctx.lineTo(px + ox + cw * 0.4, py - ch * 0.72);
        ctx.lineTo(px + ox + cw, py);
        ctx.closePath();
        ctx.fill();
      });
    }
  }

  // 9. Receding Walkable Roads aligned to EVERY link.bearingDeg!
  const links = Array.isArray(node?.links) ? node.links : [];
  for (const link of links) {
    const rx = bearingToX(link.bearingDeg, node?.northYawDeg || 0, width);
    paintWrapped(ctx, width, ox => {
      const roadGrad = ctx.createLinearGradient(0, horizonY, 0, height * 0.92);
      roadGrad.addColorStop(0, rgbaHex(mixHex(skyHorizon, '#d9cdb8', 0.45), 0.42));
      roadGrad.addColorStop(0.35, rgbaHex(isCity ? '#9e978a' : '#b89f78', 0.56));
      roadGrad.addColorStop(1, rgbaHex(isCity ? '#524e48' : '#5e4e38', 0.68));
      ctx.fillStyle = roadGrad;
      ctx.beginPath();
      ctx.moveTo(rx + ox - width * 0.004, horizonY + 2);
      ctx.lineTo(rx + ox + width * 0.004, horizonY + 2);
      ctx.lineTo(rx + ox + width * 0.075, height * 0.96);
      ctx.lineTo(rx + ox - width * 0.075, height * 0.96);
      ctx.closePath();
      ctx.fill();

      // Subtle glowing road guide lanterns along the road verge
      for (let d = 1; d <= 3; d++) {
        const t = d / 4;
        const ly = horizonY + (height * 0.38) * (t * t);
        const spread = width * (0.007 + t * t * 0.038);
        for (const side of [-1, 1]) {
          const gx = rx + ox + side * spread;
          const lGrad = ctx.createRadialGradient(gx, ly, 0.5, gx, ly, 8 * t + 3);
          lGrad.addColorStop(0, rgbaHex(accent, 0.75));
          lGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = lGrad;
          ctx.beginPath();
          ctx.arc(gx, ly, 8 * t + 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  }

  // 10. Ground Cobblestone / Earth Micro-texture & Floating Embers / Snowflakes / Motes
  const moteCount = Math.round(width * 0.08);
  for (let i = 0; i < moteCount; i++) {
    const mx = rng() * width;
    const my = horizonY * 0.45 + rng() * (height * 0.45);
    const mr = 0.8 + rng() * 1.8;
    const color = isSnow ? 'rgba(240,248,255,0.45)' : rgbaHex(accent, 0.28 + rng() * 0.25);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas;
}

const thumbCache = new Map();

/**
 * Fast 180×96 biome preview thumbnail data URL fallback for Pegman hovercard.
 */
export function buildProceduralThumbDataUrl(node) {
  if (!node?.id) return '';
  if (thumbCache.has(node.id)) return thumbCache.get(node.id);
  if (typeof document === 'undefined') return '';

  // Render a compact 360° strip and crop the front-facing 180×96 slice
  const pano = buildProceduralPanoramaCanvas(node, 512, 256);
  const thumb = document.createElement('canvas');
  thumb.width = 180;
  thumb.height = 96;
  const ctx = thumb.getContext?.('2d');
  if (!ctx) return '';

  const centerX = bearingToX(node.defaultYawDeg || 0, node.northYawDeg || 0, pano.width);
  const sliceW = 196;
  const srcY = Math.round(pano.height * 0.22);
  const srcH = Math.round(pano.height * 0.56);
  const startX = Math.round(centerX - sliceW / 2);

  if (startX >= 0 && startX + sliceW <= pano.width) {
    ctx.drawImage(pano, startX, srcY, sliceW, srcH, 0, 0, 180, 96);
  } else {
    const wrappedStart = ((startX % pano.width) + pano.width) % pano.width;
    const firstPart = pano.width - wrappedStart;
    const firstDestW = Math.round((firstPart / sliceW) * 180);
    ctx.drawImage(pano, wrappedStart, srcY, firstPart, srcH, 0, 0, firstDestW, 96);
    ctx.drawImage(pano, 0, srcY, sliceW - firstPart, srcH, firstDestW, 0, 180 - firstDestW, 96);
  }

  let dataUrl = '';
  try {
    dataUrl = thumb.toDataURL('image/webp', 0.82);
    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      dataUrl = thumb.toDataURL('image/png');
    }
  } catch {
    dataUrl = '';
  }
  thumbCache.set(node.id, dataUrl);
  return dataUrl;
}
