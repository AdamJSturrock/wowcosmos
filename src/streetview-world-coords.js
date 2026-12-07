// Continent CASC WDT Registry, Biome Atmosphere Presets & Exact Globe-UV <-> WoW World-Yard Math.
// Enables dropping Wayfarer Pegman literally anywhere on Azeroth, Outland, Draenor, Argus,
// Shadowlands, or Midnight realms and streaming authentic Blizzard CASC terrain, WMOs, and M2s live.

import { calibrateCascRegionRect } from './terrain-3d.js';
import { worldToTile } from './streetview-casc-parser.js';

export const CASC_WORLD_REGIONS = {
  'eastern-kingdoms': {
    regionId: 'eastern-kingdoms',
    name: 'Eastern Kingdoms',
    world: 'azeroth',
    mapDir: 'azeroth',
    wdtFid: 775971,
    atmosphere: 'elwynn',
    worldBounds: { northX: 13333.33, southX: -16000, westY: 8000, eastY: -14400 },
    tileBounds: { minX: 17, maxX: 58, minY: 7, maxY: 61 },
  },
  kalimdor: {
    regionId: 'kalimdor',
    name: 'Kalimdor',
    world: 'azeroth',
    mapDir: 'kalimdor',
    wdtFid: 782779,
    atmosphere: 'durotar',
    worldBounds: { northX: 12266.67, southX: -12800, westY: 6933.33, eastY: -9600 },
    tileBounds: { minX: 19, maxX: 49, minY: 9, maxY: 55 },
  },
  northrend: {
    regionId: 'northrend',
    name: 'Northrend',
    world: 'azeroth',
    mapDir: 'northrend',
    wdtFid: 822688,
    atmosphere: 'northrend',
    worldBounds: { northX: 12266.67, southX: -3200, westY: 11200, eastY: -9600 },
    tileBounds: { minX: 11, maxX: 49, minY: 9, maxY: 37 },
  },
  outland: {
    regionId: 'outland',
    name: 'Outland',
    world: 'outland',
    mapDir: 'expansion01',
    wdtFid: 828395,
    atmosphere: 'outland',
    worldBounds: { northX: 5866.67, southX: -5866.67, westY: 10666.67, eastY: -3733.33 },
    tileBounds: { minX: 12, maxX: 38, minY: 21, maxY: 42 },
  },
  pandaria: {
    regionId: 'pandaria',
    name: 'Pandaria',
    world: 'azeroth',
    mapDir: 'hawaiimainland',
    wdtFid: 805681,
    atmosphere: 'pandaria',
    worldBounds: { northX: 7466.67, southX: -5333.33, westY: 8533.33, eastY: -7466.67 },
    tileBounds: { minX: 16, maxX: 45, minY: 18, maxY: 41 },
  },
  'broken-isles': {
    regionId: 'broken-isles',
    name: 'Broken Isles',
    world: 'azeroth',
    mapDir: 'troll raid',
    wdtFid: 957721,
    atmosphere: 'suramar',
    worldBounds: { northX: 8000, southX: -6400, westY: 11200, eastY: -3200 },
    tileBounds: { minX: 11, maxX: 37, minY: 17, maxY: 43 },
  },
  'dragon-isles': {
    regionId: 'dragon-isles',
    name: 'Dragon Isles',
    world: 'azeroth',
    mapDir: '2444',
    wdtFid: 3694921,
    atmosphere: 'dragonisles',
    worldBounds: { northX: 10666.67, southX: -9600, westY: 13333.33, eastY: -9600 },
    tileBounds: { minX: 7, maxX: 49, minY: 12, maxY: 49 },
  },
  'khaz-algar': {
    regionId: 'khaz-algar',
    name: 'Khaz Algar',
    world: 'azeroth',
    mapDir: '2552',
    wdtFid: 4540695,
    atmosphere: 'khazalgar',
    worldBounds: { northX: 6400, southX: -2133.33, westY: 2133.33, eastY: -7466.67 },
    tileBounds: { minX: 28, maxX: 45, minY: 20, maxY: 35 },
  },
  quelthalas: {
    regionId: 'quelthalas',
    name: "Quel'Thalas",
    world: 'azeroth',
    mapDir: 'expansion01',
    wdtFid: 828395,
    atmosphere: 'eversong',
    worldBounds: { northX: 13866.67, southX: 4800, westY: -4266.67, eastY: -11200 },
    tileBounds: { minX: 40, maxX: 52, minY: 6, maxY: 22 },
  },
  'kul-tiras': {
    regionId: 'kul-tiras',
    name: 'Kul Tiras',
    world: 'azeroth',
    mapDir: 'kultiras',
    wdtFid: 1433921,
    atmosphere: 'maritime',
    worldBounds: { northX: 8000, southX: -5333.33, westY: 6933.33, eastY: -5866.67 },
    tileBounds: { minX: 19, maxX: 42, minY: 17, maxY: 41 },
  },
  zandalar: {
    regionId: 'zandalar',
    name: 'Zandalar',
    world: 'azeroth',
    mapDir: 'zandalar',
    wdtFid: 1436413,
    atmosphere: 'tropical',
    worldBounds: { northX: 17066.67, southX: -6933.33, westY: 8533.33, eastY: -17066.67 },
    tileBounds: { minX: 16, maxX: 63, minY: 0, maxY: 44 },
  },
  draenor: {
    regionId: 'draenor',
    name: 'Draenor',
    world: 'draenor',
    mapDir: 'draenor',
    wdtFid: 842315,
    atmosphere: 'outland',
    worldBounds: { northX: 12266.67, southX: -5333.33, westY: 11733.33, eastY: -8000 },
    tileBounds: { minX: 10, maxX: 46, minY: 9, maxY: 41 },
  },
  'emerald-dream': {
    regionId: 'emerald-dream',
    name: 'Emerald Dream',
    world: 'azeroth',
    mapDir: '2548',
    wdtFid: 4540375,
    atmosphere: 'pandaria',
    worldBounds: { northX: 5333.33, southX: -6400, westY: 11200, eastY: -5866.67 },
    tileBounds: { minX: 11, maxX: 42, minY: 22, maxY: 43 },
  },
  karesh: {
    regionId: 'karesh',
    name: "K'aresh",
    world: 'karesh',
    mapDir: '2738',
    wdtFid: 5665807,
    atmosphere: 'void',
    worldBounds: { northX: 6933.33, southX: -6400, westY: 8533.33, eastY: -7466.67 },
    tileBounds: { minX: 16, maxX: 45, minY: 19, maxY: 43 },
  },
  harandar: {
    regionId: 'harandar',
    name: 'Harandar',
    world: 'azeroth',
    mapDir: '2694',
    wdtFid: 5413167,
    atmosphere: 'suramar',
    worldBounds: { northX: 4800, southX: -5333.33, westY: 4266.67, eastY: -4800 },
    tileBounds: { minX: 24, maxX: 40, minY: 23, maxY: 41 },
  },
  predacea: {
    regionId: 'predacea',
    name: 'Voidstorm',
    world: 'predacea',
    mapDir: '2771',
    wdtFid: 5803806,
    atmosphere: 'void',
    worldBounds: { northX: 6400, southX: -2133.33, westY: 4800, eastY: -3733.33 },
    tileBounds: { minX: 23, maxX: 38, minY: 20, maxY: 35 },
  },
  krokuun: {
    regionId: 'krokuun',
    name: 'Krokuun (Argus)',
    world: 'argus',
    mapDir: 'argus 1',
    wdtFid: 1516755,
    atmosphere: 'fel',
    worldBounds: { northX: 3200, southX: 0, westY: 3200, eastY: 533.33 },
    tileBounds: { minX: 26, maxX: 30, minY: 26, maxY: 31 },
  },
  'eredath-macaree': {
    regionId: 'eredath-macaree',
    name: 'Eredath (Argus)',
    world: 'argus',
    mapDir: 'argus 1',
    wdtFid: 1516755,
    atmosphere: 'suramar',
    worldBounds: { northX: 8000, southX: 4266.67, westY: 12266.67, eastY: 8533.33 },
    tileBounds: { minX: 9, maxX: 15, minY: 17, maxY: 23 },
  },
  'antoran-wastes': {
    regionId: 'antoran-wastes',
    name: 'Antoran Wastes (Argus)',
    world: 'argus',
    mapDir: 'argus 1',
    wdtFid: 1516755,
    atmosphere: 'fel',
    worldBounds: { northX: -1066.67, southX: -4800, westY: 11733.33, eastY: 8000 },
    tileBounds: { minX: 10, maxX: 16, minY: 34, maxY: 40 },
  },
  mardum: {
    regionId: 'mardum',
    name: 'Mardum',
    world: 'mardum',
    mapDir: 'mardumscenario',
    wdtFid: 1263825,
    atmosphere: 'fel',
    worldBounds: { northX: 3733.33, southX: -1600, westY: 5866.67, eastY: 0 },
    tileBounds: { minX: 21, maxX: 31, minY: 25, maxY: 34 },
  },
  deepholm: {
    regionId: 'deepholm',
    name: 'Deepholm',
    world: 'azeroth',
    mapDir: 'deephome',
    wdtFid: 816934,
    atmosphere: 'void',
    worldBounds: { northX: 3733.33, southX: -1600, westY: 3200, eastY: -2133.33 },
    tileBounds: { minX: 26, maxX: 35, minY: 25, maxY: 34 },
  },
  nazjatar: {
    regionId: 'nazjatar',
    name: 'Nazjatar',
    world: 'azeroth',
    mapDir: 'nazjatar',
    wdtFid: 1574136,
    atmosphere: 'maritime',
    worldBounds: { northX: 4800, southX: -1066.67, westY: 1066.67, eastY: -2666.67 },
    tileBounds: { minX: 30, maxX: 36, minY: 23, maxY: 33 },
  },
  'darkmoon-island': {
    regionId: 'darkmoon-island',
    name: 'Darkmoon Island',
    world: 'azeroth',
    mapDir: 'darkmoonfaire',
    wdtFid: 780357,
    atmosphere: 'tirisfal',
    worldBounds: { northX: -2133.33, southX: -5866.67, westY: 8533.33, eastY: 4800 },
    tileBounds: { minX: 16, maxX: 22, minY: 36, maxY: 42 },
  },
  'the-wandering-isle': {
    regionId: 'the-wandering-isle',
    name: 'The Wandering Isle',
    world: 'azeroth',
    mapDir: '2794',
    wdtFid: 5974962,
    atmosphere: 'pandaria',
    worldBounds: { northX: 3200, southX: -1600, westY: 6400, eastY: 1066.67 },
    tileBounds: { minX: 20, maxX: 29, minY: 26, maxY: 34 },
  },
  bastion: {
    regionId: 'bastion',
    name: 'Bastion',
    world: 'shadowlands',
    mapDir: '2222',
    wdtFid: 2852007,
    atmosphere: 'dragonisles',
    worldBounds: { northX: -533.33, southX: -5866.67, westY: -1066.67, eastY: -8000 },
    tileBounds: { minX: 34, maxX: 46, minY: 33, maxY: 42 },
  },
  maldraxxus: {
    regionId: 'maldraxxus',
    name: 'Maldraxxus',
    world: 'shadowlands',
    mapDir: '2222',
    wdtFid: 2852007,
    atmosphere: 'fel',
    worldBounds: { northX: 5333.33, southX: 0, westY: 1066.67, eastY: -6400 },
    tileBounds: { minX: 30, maxX: 43, minY: 22, maxY: 31 },
  },
  ardenweald: {
    regionId: 'ardenweald',
    name: 'Ardenweald',
    world: 'shadowlands',
    mapDir: '2222',
    wdtFid: 2852007,
    atmosphere: 'suramar',
    worldBounds: { northX: -4266.67, southX: -10133.33, westY: 4800, eastY: -3200 },
    tileBounds: { minX: 23, maxX: 37, minY: 40, maxY: 50 },
  },
  revendreth: {
    regionId: 'revendreth',
    name: 'Revendreth',
    world: 'shadowlands',
    mapDir: '2222',
    wdtFid: 2852007,
    atmosphere: 'volcanic',
    worldBounds: { northX: 0, southX: -4800, westY: 9600, eastY: 3200 },
    tileBounds: { minX: 14, maxX: 25, minY: 32, maxY: 40 },
  },
  'the-maw': {
    regionId: 'the-maw',
    name: 'The Maw',
    world: 'shadowlands',
    mapDir: '2222',
    wdtFid: 2852007,
    atmosphere: 'icecrown',
    worldBounds: { northX: 5866.67, southX: 2133.33, westY: 9066.67, eastY: 3733.33 },
    tileBounds: { minX: 15, maxX: 24, minY: 21, maxY: 27 },
  },
  'zereth-mortis': {
    regionId: 'zereth-mortis',
    name: 'Zereth Mortis',
    world: 'shadowlands',
    mapDir: '2374',
    wdtFid: 3546386,
    atmosphere: 'dragonisles',
    worldBounds: { northX: 1066.67, southX: -8000, westY: 2666.67, eastY: -5333.33 },
    tileBounds: { minX: 27, maxX: 41, minY: 30, maxY: 46 },
  },
};

export const ATMOSPHERE_PRESETS = {
  elwynn: {
    skyZenith: '#1a4f9c',
    skyMid: '#4f91d8',
    skyHorizon: '#d8e9df',
    fogColor: '#b9d4cd',
    fogDensity: 0.00078,
    sunDir: [0.58, 0.46, -0.67],
    sunColor: '#fff2cc',
    ambientSky: '#7ab4f0',
    ambientGround: '#4a5c35',
    waterDeep: '#0d364d',
    waterShallow: '#287d91',
    cloudTint: '#fffcf2',
    cloudDensity: 0.42,
    stars: 0.0,
  },
  dunmorogh: {
    skyZenith: '#26487a',
    skyMid: '#6893c4',
    skyHorizon: '#dae8f5',
    fogColor: '#c4d8e8',
    fogDensity: 0.00095,
    sunDir: [0.46, 0.36, -0.81],
    sunColor: '#f0f7ff',
    ambientSky: '#9dc6f0',
    ambientGround: '#8296ae',
    waterDeep: '#1b3e5c',
    waterShallow: '#5489a8',
    cloudTint: '#f2f7ff',
    cloudDensity: 0.5,
    stars: 0.0,
  },
  volcanic: {
    skyZenith: '#241214',
    skyMid: '#6b2a1d',
    skyHorizon: '#cc6f38',
    fogColor: '#8c4b30',
    fogDensity: 0.00105,
    sunDir: [-0.5, 0.32, -0.8],
    sunColor: '#ffaa55',
    ambientSky: '#a85a3b',
    ambientGround: '#3d211b',
    waterDeep: '#6b1c0b',
    waterShallow: '#d9531e',
    cloudTint: '#c97648',
    cloudDensity: 0.55,
    stars: 0.0,
  },
  durotar: {
    skyZenith: '#1d4c8c',
    skyMid: '#5c93c4',
    skyHorizon: '#edd2a4',
    fogColor: '#d9bc92',
    fogDensity: 0.00072,
    sunDir: [0.42, 0.62, -0.66],
    sunColor: '#ffe4a8',
    ambientSky: '#8bb8e0',
    ambientGround: '#8a5234',
    waterDeep: '#103e52',
    waterShallow: '#2a7887',
    cloudTint: '#fff3db',
    cloudDensity: 0.26,
    stars: 0.0,
  },
  tirisfal: {
    skyZenith: '#1b262a',
    skyMid: '#3a4f52',
    skyHorizon: '#8a9c91',
    fogColor: '#6d7f78',
    fogDensity: 0.0011,
    sunDir: [-0.35, 0.28, -0.89],
    sunColor: '#b5d6c5',
    ambientSky: '#637a76',
    ambientGround: '#313b35',
    waterDeep: '#162624',
    waterShallow: '#314f48',
    cloudTint: '#9db0a7',
    cloudDensity: 0.62,
    stars: 0.0,
  },
  tropical: {
    skyZenith: '#0f5e9c',
    skyMid: '#3ca3d4',
    skyHorizon: '#c8f0e8',
    fogColor: '#9dd6d4',
    fogDensity: 0.00072,
    sunDir: [0.35, 0.72, -0.59],
    sunColor: '#fff6d4',
    ambientSky: '#78c9e8',
    ambientGround: '#406934',
    waterDeep: '#094461',
    waterShallow: '#23a6a6',
    cloudTint: '#ffffff',
    cloudDensity: 0.36,
    stars: 0.0,
  },
  northrend: {
    skyZenith: '#1a3860',
    skyMid: '#4f7fa8',
    skyHorizon: '#c5dfef',
    fogColor: '#a6c6dd',
    fogDensity: 0.00088,
    sunDir: [0.42, 0.34, -0.84],
    sunColor: '#dff2ff',
    ambientSky: '#7eb2db',
    ambientGround: '#607a94',
    waterDeep: '#102b47',
    waterShallow: '#396f91',
    cloudTint: '#e3f3ff',
    cloudDensity: 0.46,
    stars: 0.05,
  },
  icecrown: {
    skyZenith: '#0e1d36',
    skyMid: '#24476e',
    skyHorizon: '#7ea6c4',
    fogColor: '#5d83a3',
    fogDensity: 0.00095,
    sunDir: [-0.45, 0.26, -0.85],
    sunColor: '#a8d8ff',
    ambientSky: '#5888b3',
    ambientGround: '#2f455e',
    waterDeep: '#0c2036',
    waterShallow: '#295778',
    cloudTint: '#8cb3d1',
    cloudDensity: 0.52,
    stars: 0.25,
  },
  outland: {
    skyZenith: '#130b2e',
    skyMid: '#4a236e',
    skyHorizon: '#b36b8c',
    fogColor: '#7e4d7a',
    fogDensity: 0.00084,
    sunDir: [0.48, 0.42, -0.77],
    sunColor: '#ffbe8a',
    ambientSky: '#8c5ba8',
    ambientGround: '#453540',
    waterDeep: '#1c1e4d',
    waterShallow: '#3f6c96',
    cloudTint: '#d699b8',
    cloudDensity: 0.4,
    stars: 0.72,
  },
  fel: {
    skyZenith: '#0b1c12',
    skyMid: '#1f4a2a',
    skyHorizon: '#6ea352',
    fogColor: '#486e3b',
    fogDensity: 0.001,
    sunDir: [0.3, 0.45, -0.84],
    sunColor: '#a9ff6e',
    ambientSky: '#558744',
    ambientGround: '#273022',
    waterDeep: '#102e16',
    waterShallow: '#489635',
    cloudTint: '#90bf73',
    cloudDensity: 0.5,
    stars: 0.35,
  },
  eversong: {
    skyZenith: '#214d8c',
    skyMid: '#689ad4',
    skyHorizon: '#f5d9a6',
    fogColor: '#dec69b',
    fogDensity: 0.00075,
    sunDir: [0.55, 0.44, -0.71],
    sunColor: '#ffe8ad',
    ambientSky: '#98bbe8',
    ambientGround: '#7a592d',
    waterDeep: '#154463',
    waterShallow: '#3b8c9e',
    cloudTint: '#fff3d6',
    cloudDensity: 0.34,
    stars: 0.0,
  },
  pandaria: {
    skyZenith: '#185c8c',
    skyMid: '#58a8c7',
    skyHorizon: '#d9f0dc',
    fogColor: '#b7dcc8',
    fogDensity: 0.00084,
    sunDir: [0.5, 0.52, -0.69],
    sunColor: '#fff5d1',
    ambientSky: '#84c9d6',
    ambientGround: '#486942',
    waterDeep: '#0d4757',
    waterShallow: '#319c8e',
    cloudTint: '#f7fff7',
    cloudDensity: 0.44,
    stars: 0.0,
  },
  suramar: {
    skyZenith: '#13163b',
    skyMid: '#373e7d',
    skyHorizon: '#9987c9',
    fogColor: '#6f659c',
    fogDensity: 0.00085,
    sunDir: [-0.4, 0.38, -0.83],
    sunColor: '#d9ccff',
    ambientSky: '#7575bd',
    ambientGround: '#3d395c',
    waterDeep: '#171d4d',
    waterShallow: '#42609e',
    cloudTint: '#beb4e3',
    cloudDensity: 0.38,
    stars: 0.52,
  },
  dragonisles: {
    skyZenith: '#194a91',
    skyMid: '#5c9ad9',
    skyHorizon: '#e8e5d3',
    fogColor: '#c9d7db',
    fogDensity: 0.00072,
    sunDir: [0.6, 0.48, -0.64],
    sunColor: '#fff0c4',
    ambientSky: '#88b9eb',
    ambientGround: '#59634c',
    waterDeep: '#123e5e',
    waterShallow: '#3689a3',
    cloudTint: '#fffdf5',
    cloudDensity: 0.4,
    stars: 0.0,
  },
  khazalgar: {
    skyZenith: '#1c4a7d',
    skyMid: '#548ec2',
    skyHorizon: '#dce5d8',
    fogColor: '#bacac4',
    fogDensity: 0.0008,
    sunDir: [0.5, 0.46, -0.73],
    sunColor: '#ffeec2',
    ambientSky: '#82b1db',
    ambientGround: '#4d5d44',
    waterDeep: '#103b54',
    waterShallow: '#307e8c',
    cloudTint: '#f7f9f2',
    cloudDensity: 0.44,
    stars: 0.0,
  },
  maritime: {
    skyZenith: '#1f446b',
    skyMid: '#5e88ad',
    skyHorizon: '#cfdde3',
    fogColor: '#aebfc9',
    fogDensity: 0.00088,
    sunDir: [0.46, 0.4, -0.79],
    sunColor: '#f5f0dc',
    ambientSky: '#84a8c7',
    ambientGround: '#48594f',
    waterDeep: '#0f2f45',
    waterShallow: '#2d687a',
    cloudTint: '#edf2f5',
    cloudDensity: 0.54,
    stars: 0.0,
  },
  void: {
    skyZenith: '#0a071a',
    skyMid: '#2a1554',
    skyHorizon: '#6e3ca6',
    fogColor: '#482873',
    fogDensity: 0.0009,
    sunDir: [-0.35, 0.42, -0.84],
    sunColor: '#d09cff',
    ambientSky: '#6a42a6',
    ambientGround: '#241838',
    waterDeep: '#140c30',
    waterShallow: '#482e80',
    cloudTint: '#9a70cc',
    cloudDensity: 0.45,
    stars: 0.85,
  },
};

export function inferAtmosphereForPoint(regionId, worldX = 0, worldY = 0, zoneId = '') {
  const z = String(zoneId || '').toLowerCase();
  if (/icecrown|storm-peaks|maw/.test(z)) return 'icecrown';
  if (/dun-morogh|ironforge|winterspring|alterac/.test(z)) return 'dunmorogh';
  if (/blackrock|burning-steppes|searing-gorge|blasted-lands|badlands/.test(z)) return 'volcanic';
  if (/tirisfal|undercity|plaguelands|silverpine|duskwood|deadwind/.test(z)) return 'tirisfal';
  if (/stranglethorn|booty-bay|zuldazar|nazmir|ungoro|tanaris/.test(z)) return 'tropical';
  if (/eversong|silvermoon|ghostlands|quel-danas/.test(z)) return 'eversong';
  if (/suramar|dalaran|crystalsong|valsharah|ardenweald/.test(z)) return 'suramar';
  if (/hellfire|shadowmoon|nagrand|shattrath|terokkar|netherstorm/.test(z)) return 'outland';

  if (regionId === 'eastern-kingdoms') {
    if (worldX > 5500) return 'eversong'; // Rebuilt Midnight Quel'Thalas in Retail EK
    if (worldX > 600 && worldX < 3800 && worldY > -2000) return 'tirisfal';
    if (worldX < -4200 && worldX > -6800 && worldY < 500) return 'dunmorogh';
    if (worldX < -6800 && worldX > -8500 && worldY < -800) return 'volcanic';
    if (worldX < -10800 && worldY < -1800) return 'volcanic'; // Blasted Lands
    if (worldX < -11200 && worldY > -1200) return 'tropical'; // Stranglethorn
    return 'elwynn';
  }
  if (regionId === 'kalimdor') {
    if (worldX > 5000 && worldY < -2000) return 'dunmorogh'; // Winterspring
    if (worldX > 3500) return 'elwynn'; // Hyjal / Ashenvale / Teldrassil
    if (worldX < -5500 && worldY < -1000) return 'tropical'; // Un'Goro / Tanaris
    return 'durotar';
  }
  if (regionId === 'northrend') {
    if (worldX > 5500 && worldY > 1000) return 'icecrown';
    if (worldX > 4500 && worldX < 6500 && worldY > -1500 && worldY < 1500) return 'suramar';
    return 'northrend';
  }

  return CASC_WORLD_REGIONS[regionId]?.atmosphere || 'elwynn';
}

/**
 * Resolve an arbitrary globe `(u, v)` drop point against active continent rectangles
 * to exact Blizzard CASC `(regionId, mapDir, wdtFid, worldX, worldY, tx, ty)`.
 */
export function resolveGlobeUvToCascWorld(worldUv, regionCandidates = [], activeWorld = 'azeroth') {
  if (!Array.isArray(worldUv) || worldUv.length < 2) return null;
  const [rawU, rawV] = worldUv;
  if (!Number.isFinite(rawU) || !Number.isFinite(rawV)) return null;

  // Prefer Eastern Kingdoms over legacy TBC Quel'Thalas on Retail Azeroth since Retail EK contains rebuilt Quel'Thalas
  const hasEK = regionCandidates.some(c => c?.regionId === 'eastern-kingdoms');
  const matches = [];

  for (const cand of regionCandidates) {
    if (!cand?.regionId || !Array.isArray(cand.rect) || cand.rect.length !== 4) continue;
    if (hasEK && cand.regionId === 'quelthalas') continue;
    const reg = CASC_WORLD_REGIONS[cand.regionId];
    if (!reg) continue;
    if (activeWorld && reg.world && reg.world !== activeWorld) continue;

    const cal = calibrateCascRegionRect(cand.regionId, cand.rect);
    if (!cal || !(cal[2] > 0 && cal[3] > 0)) continue;

    // Handle longitude wrap cleanly
    const centerU = cal[0] + cal[2] * 0.5;
    const u = rawU + Math.floor(centerU - rawU + 0.5);
    const v = rawV;

    // Check inside the painted region rect (+small coastline pad)
    const [ax, ay, aw, ah] = cand.rect;
    const pad = 0.012;
    const inArt = u >= ax - pad && u <= ax + aw + pad && v >= ay - pad && v <= ay + ah + pad;
    const cu = (u - cal[0]) / cal[2];
    const cv = (v - cal[1]) / cal[3];
    if (!inArt || cu < -0.02 || cu > 1.02 || cv < -0.02 || cv > 1.02) continue;

    const clampedCu = Math.max(0, Math.min(1, cu));
    const clampedCv = Math.max(0, Math.min(1, cv));
    const { northX, southX, westY, eastY } = reg.worldBounds;
    const worldX = Math.round((northX + clampedCv * (southX - northX)) * 10) / 10;
    const worldY = Math.round((westY + clampedCu * (eastY - westY)) * 10) / 10;
    const tile = worldToTile(worldX, worldY);

    matches.push({
      regionId: reg.regionId,
      name: reg.name,
      world: reg.world,
      mapDir: reg.mapDir,
      wdtFid: reg.wdtFid,
      worldX,
      worldY,
      tx: tile.tx,
      ty: tile.ty,
      worldUv: [rawU, rawV],
      continentUv: [clampedCu, clampedCv],
      atmosphere: inferAtmosphereForPoint(reg.regionId, worldX, worldY),
      area: aw * ah,
    });
  }

  if (!matches.length) return null;
  matches.sort((a, b) => a.area - b.area);
  return matches[0];
}

/**
 * Convert a WoW `(regionId, worldX, worldY)` back into normalized continent UV `[0..1, 0..1]`
 * for live mini-map tracking as the player walks or flies across Azeroth.
 */
export function cascWorldToContinentUv(regionId, worldX, worldY) {
  const reg = CASC_WORLD_REGIONS[regionId];
  if (!reg?.worldBounds) return [0.5, 0.5];
  const { northX, southX, westY, eastY } = reg.worldBounds;
  const cu = (worldY - westY) / (eastY - westY);
  const cv = (worldX - northX) / (southX - northX);
  return [
    Math.max(0, Math.min(1, cu)),
    Math.max(0, Math.min(1, cv)),
  ];
}

/**
 * Resolve any Street View catalog node (curated or arbitrary drop) into full CASC streaming metadata.
 */
export function resolveNodeCascMeta(node) {
  if (!node) return null;
  const regionId = node.regionId || 'eastern-kingdoms';
  const reg = CASC_WORLD_REGIONS[regionId] || CASC_WORLD_REGIONS['eastern-kingdoms'];
  const pos = Array.isArray(node.worldPos) && node.worldPos.length >= 2
    ? node.worldPos
    : [Number(node.worldX || 0), Number(node.worldY || 0), Number(node.eyeZ || 0)];

  let worldX = Number(pos[0]);
  let worldY = Number(pos[1]);
  // If a curated fallback node lacks valid worldPos, derive it from continentUv/worldBounds
  if (!Number.isFinite(worldX) || !Number.isFinite(worldY) || (worldX === 0 && worldY === 0)) {
    const cu = Number(node.continentUv?.[0] ?? 0.5);
    const cv = Number(node.continentUv?.[1] ?? 0.5);
    const { northX, southX, westY, eastY } = reg.worldBounds;
    worldX = northX + cv * (southX - northX);
    worldY = westY + cu * (eastY - westY);
  }

  const hasExplicitWorldPosZ = Array.isArray(node.worldPos)
    && node.worldPos.length >= 3
    && node.worldPos[2] != null
    && node.worldPos[2] !== ''
    && Number.isFinite(Number(node.worldPos[2]))
    && !(node.isLive3dDrop && Number(node.worldPos[2]) === 0 && !Number.isFinite(node.fixedEyeZ));
  const spawnHintZ = Number.isFinite(node.spawnHintZ)
    ? Number(node.spawnHintZ)
    : (hasExplicitWorldPosZ ? Number(node.worldPos[2]) : null);

  // Handle Quel'Thalas nodes: mapId 530 (Outland/TBC Quel'Thalas), regionId 'quelthalas',
  // or legacy expansion01 Quel'Thalas coords (>6500, <-5000) where Retail EK WDT 775971 is empty ocean.
  let mapDir = node.mapDir || reg.mapDir;
  let wdtFid = node.wdtFid || reg.wdtFid;
  if (
    !node.wdtFid && (
      regionId === 'quelthalas'
      || Number(node.mapId) === 530
      || (regionId === 'eastern-kingdoms' && !node.mapDir && worldX > 6500 && worldY < -5000)
    )
  ) {
    mapDir = 'expansion01';
    wdtFid = 828395;
  }

  return {
    regionId,
    name: node.name || reg.name,
    subzone: node.subzone || '',
    zoneId: node.zoneId || '',
    mapDir,
    wdtFid,
    worldX,
    worldY,
    spawnHintZ,
    fixedEyeZ: Number.isFinite(node.fixedEyeZ) ? node.fixedEyeZ : null,
    headingDeg: Number.isFinite(node.defaultYawDeg) ? node.defaultYawDeg : (Number.isFinite(node.heading) ? node.heading : 0),
    pitchDeg: Number.isFinite(node.pitchDeg) ? node.pitchDeg : (Number.isFinite(node.pitch) ? node.pitch : 0),
    fov: Number.isFinite(node.fov) ? node.fov : null,
    navMode: node.navMode === 'fly' || node.navMode === 'walk' ? node.navMode : null,
    atmosphere: node.atmosphere || inferAtmosphereForPoint(regionId, worldX, worldY, node.zoneId),
  };
}

function fmtCoord(n, digits = 1) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0';
  const rounded = Number(num.toFixed(digits));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

/**
 * Encode an exact Live 3D Street View spot + camera orientation into a compact URL parameter:
 * `<regionId>,<worldX>,<worldY>,<yawDeg>,<pitchDeg>,<worldZ>,<fov>,<navMode>`
 */
export function encodeStreetView3DParam({
  regionId,
  worldX,
  worldY,
  yawDeg = 0,
  pitchDeg = 0,
  worldZ = null,
  fov = 70,
  navMode = 'walk',
} = {}) {
  const regId = String(regionId || 'eastern-kingdoms').trim();
  const mode = navMode === 'fly' ? 'fly' : 'walk';
  const normYaw = (((Number(yawDeg) || 0) % 360) + 360) % 360;
  const clampedPitch = Math.max(-82, Math.min(82, Number(pitchDeg) || 0));
  const clampedFov = Math.max(32, Math.min(95, Number(fov) || 70));
  const zPart = Number.isFinite(worldZ) ? fmtCoord(worldZ, 1) : '';
  return [
    regId,
    fmtCoord(worldX, 1),
    fmtCoord(worldY, 1),
    fmtCoord(normYaw, 1),
    fmtCoord(clampedPitch, 1),
    zPart,
    fmtCoord(clampedFov, 0),
    mode,
  ].join(',');
}

/**
 * Decode `?sv3d=` URL parameter (supports both compact 4-part legacy links and full 8-part
 * exact spot + altitude + yaw + pitch + fov + walk/fly mode links).
 */
export function decodeStreetView3DParam(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const parts = raw.split(',');
  if (parts.length < 3) return null;
  const regionId = parts[0]?.trim();
  const reg = CASC_WORLD_REGIONS[regionId];
  const worldX = Number(parts[1]);
  const worldY = Number(parts[2]);
  if (!reg || !Number.isFinite(worldX) || !Number.isFinite(worldY)) return null;

  const yawNum = parts.length >= 4 && parts[3] !== '' ? Number(parts[3]) : 0;
  const pitchNum = parts.length >= 5 && parts[4] !== '' ? Number(parts[4]) : 0;
  const zNum = parts.length >= 6 && parts[5] !== '' ? Number(parts[5]) : null;
  const fovNum = parts.length >= 7 && parts[6] !== '' ? Number(parts[6]) : null;
  const rawMode = parts.length >= 8 ? parts[7]?.trim() : '';

  const resolvedReg = regionId === 'eastern-kingdoms' && worldX > 6500 && worldY < -5000
    ? { ...reg, mapDir: 'expansion01', wdtFid: 828395 }
    : reg;

  return {
    regionId,
    reg: resolvedReg,
    worldX,
    worldY,
    yawDeg: Number.isFinite(yawNum) ? (((yawNum % 360) + 360) % 360) : 0,
    pitchDeg: Number.isFinite(pitchNum) ? Math.max(-82, Math.min(82, pitchNum)) : 0,
    worldZ: zNum !== null && Number.isFinite(zNum) ? zNum : null,
    fov: fovNum !== null && Number.isFinite(fovNum) ? Math.max(32, Math.min(95, fovNum)) : null,
    navMode: rawMode === 'fly' ? 'fly' : (rawMode === 'walk' ? 'walk' : null),
  };
}
