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
    sunColor: '#fff0c8',
    ambientSky: '#9ec4e8',
    ambientGround: '#a0603e',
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
    fogColor: '#4a6b8a',
    fogDensity: 0.00095,
    sunDir: [-0.45, 0.26, -0.85],
    sunColor: '#cfe8ff',
    ambientSky: '#7ea8cc',
    ambientGround: '#435d78',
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
    ambientSky: '#9b7ec4',
    ambientGround: '#6b3c32',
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
    sunColor: '#e8e4ff',
    ambientSky: '#98a6f0',
    ambientGround: '#59527a',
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

export const TIME_OF_DAY_PRESETS = {
  day: {
    id: 'day',
    label: 'Noon',
    shortLabel: 'Day',
    sunElevation: 0.48,
    sunIntensity: 1.0,
    ambientIntensity: 1.0,
    exposure: 1.0,
  },
  sunset: {
    id: 'sunset',
    label: 'Golden Hour',
    shortLabel: 'Sunset',
    sunElevation: 0.17,
    sunIntensity: 1.08,
    ambientIntensity: 0.86,
    exposure: 0.94,
  },
  night: {
    id: 'night',
    label: 'Midnight',
    shortLabel: 'Night',
    sunElevation: 0.56,
    sunIntensity: 0.48,
    ambientIntensity: 0.56,
    exposure: 0.74,
  },
  dawn: {
    id: 'dawn',
    label: 'Dawn',
    shortLabel: 'Dawn',
    sunElevation: 0.19,
    sunIntensity: 0.96,
    ambientIntensity: 0.88,
    exposure: 0.92,
  },
};

function parseHexRgb(hex) {
  if (typeof hex !== 'string') return [128, 128, 128];
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  } else if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  return [128, 128, 128];
}

function lerpHexColor(hexA, hexB, t) {
  const f = Math.max(0, Math.min(1, Number(t) || 0));
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * f);
  const g = Math.round(g1 + (g2 - g1) * f);
  const b = Math.round(b1 + (b2 - b1) * f);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/**
 * Blend a biome atmosphere preset from `ATMOSPHERE_PRESETS` with a time-of-day lighting mood
 * (`'day' | 'sunset' | 'night' | 'dawn'`) while preserving native biome character
 * (e.g. Fel, Void, and Volcanic skies retain ~30–40% of their original hue).
 */
export function applyTimeOfDayToAtmosphere(baseAtmo, timeOfDay = 'day') {
  const base = typeof baseAtmo === 'string'
    ? (ATMOSPHERE_PRESETS[baseAtmo] || ATMOSPHERE_PRESETS.elwynn)
    : (baseAtmo || ATMOSPHERE_PRESETS.elwynn);

  const mode = String(timeOfDay || 'day').toLowerCase();
  if (mode === 'day' || !TIME_OF_DAY_PRESETS[mode]) {
    return { ...base };
  }

  // Detect exotic / strongly tinted biomes (Fel, Void, Volcanic, Outland, Suramar)
  // so they preserve ~35–40% of their signature native palette across times of day.
  const [rMid, gMid, bMid] = parseHexRgb(base.skyMid);
  const isExoticBiome = (base.stars || 0) >= 0.3 || (rMid > bMid + 24) || (gMid > bMid + 14);

  if (mode === 'sunset') {
    const tSky = isExoticBiome ? 0.60 : 0.72;
    const tFog = isExoticBiome ? 0.58 : 0.68;
    const tLight = isExoticBiome ? 0.62 : 0.74;
    const tGround = isExoticBiome ? 0.50 : 0.60;
    const tCloud = isExoticBiome ? 0.62 : 0.74;
    return {
      ...base,
      sunDir: [-0.82, 0.17, -0.54],
      skyZenith: lerpHexColor(base.skyZenith, '#1b214a', tSky),
      skyMid: lerpHexColor(base.skyMid, '#a84b4e', tSky),
      skyHorizon: lerpHexColor(base.skyHorizon, '#f09a59', tSky),
      fogColor: lerpHexColor(base.fogColor, '#f09a59', tFog),
      sunColor: lerpHexColor(base.sunColor, '#ffae57', tLight),
      ambientSky: lerpHexColor(base.ambientSky, '#c97a63', tLight),
      ambientGround: lerpHexColor(base.ambientGround, '#4a3126', tGround),
      cloudTint: lerpHexColor(base.cloudTint, '#ffc085', tCloud),
      stars: Math.max(base.stars || 0, 0.22),
    };
  }

  if (mode === 'night') {
    const tSky = isExoticBiome ? 0.68 : 0.84;
    const tFog = isExoticBiome ? 0.66 : 0.82;
    const tLight = isExoticBiome ? 0.68 : 0.82;
    const tGround = isExoticBiome ? 0.62 : 0.76;
    const tWater = isExoticBiome ? 0.58 : 0.74;
    const tCloud = isExoticBiome ? 0.68 : 0.82;
    return {
      ...base,
      sunDir: [-0.36, 0.56, 0.75],
      skyZenith: lerpHexColor(base.skyZenith, '#050a18', tSky),
      skyMid: lerpHexColor(base.skyMid, '#0f1d38', tSky),
      skyHorizon: lerpHexColor(base.skyHorizon, '#1e3152', tSky),
      fogColor: lerpHexColor(base.fogColor, '#15243d', tFog),
      sunColor: lerpHexColor(base.sunColor, '#8cb8f0', tLight),
      ambientSky: lerpHexColor(base.ambientSky, '#2b446e', tLight),
      ambientGround: lerpHexColor(base.ambientGround, '#182233', tGround),
      waterDeep: lerpHexColor(base.waterDeep, '#061124', tWater),
      waterShallow: lerpHexColor(base.waterShallow, '#15304d', tWater),
      cloudTint: lerpHexColor(base.cloudTint, '#3a5073', tCloud),
      stars: Math.max(base.stars || 0, 0.92),
    };
  }

  // 'dawn' (Rose Dawn)
  const tSky = isExoticBiome ? 0.60 : 0.72;
  const tFog = isExoticBiome ? 0.58 : 0.68;
  const tLight = isExoticBiome ? 0.62 : 0.74;
  const tGround = isExoticBiome ? 0.50 : 0.60;
  const tCloud = isExoticBiome ? 0.62 : 0.74;
  return {
    ...base,
    sunDir: [0.84, 0.19, -0.51],
    skyZenith: lerpHexColor(base.skyZenith, '#213469', tSky),
    skyMid: lerpHexColor(base.skyMid, '#8a6e9e', tSky),
    skyHorizon: lerpHexColor(base.skyHorizon, '#f2b8a2', tSky),
    fogColor: lerpHexColor(base.fogColor, '#f2b8a2', tFog),
    sunColor: lerpHexColor(base.sunColor, '#ffd099', tLight),
    ambientSky: lerpHexColor(base.ambientSky, '#b592b8', tLight),
    ambientGround: lerpHexColor(base.ambientGround, '#4c4347', tGround),
    cloudTint: lerpHexColor(base.cloudTint, '#ffd9c4', tCloud),
    stars: Math.max(base.stars || 0, 0.18),
  };
}

export const WEATHER_PRESETS = {
  auto: { id: 'auto', label: 'Auto' },
  clear: { id: 'clear', label: 'Clear' },
  snow: { id: 'snow', label: 'Snow' },
  rain: { id: 'rain', label: 'Rain' },
  embers: { id: 'embers', label: 'Embers' },
  arcane: { id: 'arcane', label: 'Arcane' },
};

export function inferWeatherForBiome(atmoKey = 'elwynn', zoneId = '') {
  const atmo = String(atmoKey || 'elwynn').trim().toLowerCase();
  const z = String(zoneId || '').trim().toLowerCase();

  if (/dun-morogh|winterspring|icecrown|storm-peaks|dragonblight|borean|boreal|howling-fjord|azure-span|frostfire/i.test(z)) {
    return 'snow';
  }
  if (/ironforge|blackrock|burning-steppes|searing-gorge|blasted-lands|hellfire|shadowmoon|firelands|tanaan|krokuun|antoran/i.test(z)) {
    return 'embers';
  }
  if (/dalaran|suramar|silvermoon|eversong|valdrakken|karesh|voidstorm|ardenweald|bastion|emerald-dream/i.test(z)) {
    return 'arcane';
  }
  if (/duskwood|swamp|gilneas|stranglethorn|booty-bay|nazjatar|zangarmarsh|drustvar|tirisfal|plaguelands|wetlands/i.test(z)) {
    return 'rain';
  }

  if (atmo === 'dunmorogh' || atmo === 'northrend' || atmo === 'icecrown') return 'snow';
  if (atmo === 'volcanic' || atmo === 'fel' || atmo === 'outland') return 'embers';
  if (atmo === 'suramar' || atmo === 'void' || atmo === 'eversong' || atmo === 'dragonisles') return 'arcane';
  if (atmo === 'tirisfal' || atmo === 'maritime') return 'rain';
  return 'clear';
}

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

    let spawnHintZ = null;
    if (reg.regionId === 'eastern-kingdoms') {
      if (worldX >= -5120 && worldX <= -4550 && worldY >= -1450 && worldY <= -750) {
        spawnHintZ = 507; // Ironforge Commons interior street height
      } else if (worldX >= 1200 && worldX <= 2050 && worldY >= -200 && worldY <= 650) {
        spawnHintZ = -41; // Undercity subterranean interior
      }
    }

    matches.push({
      regionId: reg.regionId,
      name: reg.name,
      world: reg.world,
      mapDir: reg.mapDir,
      wdtFid: reg.wdtFid,
      worldX,
      worldY,
      ...(spawnHintZ !== null ? { spawnHintZ } : {}),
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
 * Inverse of `cascWorldToContinentUv`: convert normalized continent UV `[0..1, 0..1]`
 * back into exact Blizzard CASC `(worldX, worldY)` coordinates for interactive mini-map clicks.
 */
export function continentUvToCascWorld(regionId, cu, cv) {
  const reg = CASC_WORLD_REGIONS[regionId];
  if (!reg?.worldBounds) return { worldX: 0, worldY: 0 };
  const { northX, southX, westY, eastY } = reg.worldBounds;
  const cuNum = cu == null || cu === '' ? NaN : Number(cu);
  const cvNum = cv == null || cv === '' ? NaN : Number(cv);
  const clampedCu = Math.max(0, Math.min(1, Number.isFinite(cuNum) ? cuNum : 0.5));
  const clampedCv = Math.max(0, Math.min(1, Number.isFinite(cvNum) ? cvNum : 0.5));
  return {
    worldX: northX + clampedCv * (southX - northX),
    worldY: westY + clampedCu * (eastY - westY),
  };
}

function toFiniteOrNull(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

/**
 * Resolve any Street View catalog node (curated, instance, Raven's View preset, or arbitrary drop)
 * into full CASC streaming metadata.
 */
export function resolveNodeCascMeta(node) {
  if (!node) return null;
  const regionId = node.regionId || 'eastern-kingdoms';
  const reg = CASC_WORLD_REGIONS[regionId] || CASC_WORLD_REGIONS['eastern-kingdoms'];
  const isWmoOnly = Boolean(node.isWmoOnly);
  const wmoFid = (() => {
    const n = toFiniteOrNull(node.wmoFid);
    return n !== null && n > 0 ? n : null;
  })();
  const isInstance = Boolean(
    node.isInstance
    || isWmoOnly
    || wmoFid !== null
    || node.category === 'raid'
    || node.category === 'dungeon'
    || node.category === 'cave',
  );
  const isRavensView = Boolean(
    node.isRavensView
    || (typeof node.id === 'string' && node.id.startsWith('raven-'))
    || toFiniteOrNull(node.altitudeOffset) !== null,
  );

  const pos = Array.isArray(node.worldPos) && node.worldPos.length >= 2
    ? node.worldPos
    : [Number(node.worldX || 0), Number(node.worldY || 0), Number(node.eyeZ || 0)];

  let worldX = Number(pos[0]);
  let worldY = Number(pos[1]);
  // If a curated outdoor fallback node lacks valid worldPos, derive it from continentUv/worldBounds
  if (!Number.isFinite(worldX) || !Number.isFinite(worldY) || (!isInstance && worldX === 0 && worldY === 0)) {
    const cu = Number(node.continentUv?.[0] ?? 0.5);
    const cv = Number(node.continentUv?.[1] ?? 0.5);
    const { northX, southX, westY, eastY } = reg.worldBounds;
    worldX = northX + cv * (southX - northX);
    worldY = westY + cu * (eastY - westY);
  }

  const explicitFixedEyeZ = toFiniteOrNull(node.fixedEyeZ);
  const explicitWorldPosZ = Array.isArray(node.worldPos) && node.worldPos.length >= 3
    ? toFiniteOrNull(node.worldPos[2])
    : null;
  const hasExplicitWorldPosZ = explicitWorldPosZ !== null
    && !(node.isLive3dDrop && explicitWorldPosZ === 0 && explicitFixedEyeZ === null);
  const explicitSpawnHintZ = toFiniteOrNull(node.spawnHintZ);
  const groundZ = toFiniteOrNull(node.groundZ);
  const altitudeOffset = toFiniteOrNull(node.altitudeOffset);

  const fixedEyeZ = explicitFixedEyeZ !== null
    ? explicitFixedEyeZ
    : (isRavensView
      ? (hasExplicitWorldPosZ
        ? explicitWorldPosZ
        : (groundZ !== null && altitudeOffset !== null ? groundZ + altitudeOffset : null))
      : null);

  const spawnHintZ = explicitSpawnHintZ !== null
    ? explicitSpawnHintZ
    : (isRavensView && groundZ !== null
      ? groundZ
      : (hasExplicitWorldPosZ ? explicitWorldPosZ : null));

  // Handle Quel'Thalas nodes: mapId 530 (Outland/TBC Quel'Thalas), regionId 'quelthalas',
  // or legacy expansion01 Quel'Thalas coords (>6500, <-5000) where Retail EK WDT 775971 is empty ocean.
  // Also route Khaz Algar subterranean zones (Hallowfall, Ringing Deeps, Azj-Kahet / mapId 2601)
  // to WDT 4914790 instead of surface Isle of Dorn WDT 4540695.
  let mapDir = node.mapDir || reg.mapDir;
  let wdtFid = toFiniteOrNull(node.wdtFid) || reg.wdtFid;
  if (!node.wdtFid) {
    const zoneKey = String(node.zoneId || '').toLowerCase();
    if (
      regionId === 'quelthalas'
      || Number(node.mapId) === 530
      || (regionId === 'eastern-kingdoms' && !node.mapDir && worldX > 6500 && worldY < -5000)
    ) {
      mapDir = 'expansion01';
      wdtFid = 828395;
    } else if (
      Number(node.mapId) === 2601
      || (regionId === 'khaz-algar' && !node.mapDir && (zoneKey === 'hallowfall' || zoneKey === 'the-ringing-deeps' || zoneKey === 'azj-kahet'))
    ) {
      mapDir = '2601';
      wdtFid = 4914790;
    }
  }

  const defaultPitchDeg = toFiniteOrNull(node.defaultPitchDeg);
  const pitchDeg = toFiniteOrNull(node.pitchDeg)
    ?? defaultPitchDeg
    ?? toFiniteOrNull(node.pitch)
    ?? (isRavensView ? -33 : 0);

  const weather = typeof node.weather === 'string' && node.weather.trim()
    ? node.weather.trim().toLowerCase()
    : null;

  return {
    id: node.id || '',
    regionId,
    name: node.name || reg.name,
    subzone: node.subzone || '',
    zoneId: node.zoneId || '',
    category: node.category || null,
    mapId: toFiniteOrNull(node.mapId),
    mapDir,
    wdtFid,
    wmoFid,
    isWmoOnly,
    isInstance,
    isRavensView,
    worldX,
    worldY,
    spawnHintZ,
    fixedEyeZ,
    groundZ,
    altitudeOffset,
    headingDeg: toFiniteOrNull(node.defaultYawDeg) ?? toFiniteOrNull(node.heading) ?? 0,
    pitchDeg,
    defaultPitchDeg: defaultPitchDeg ?? pitchDeg,
    fov: toFiniteOrNull(node.fov),
    navMode: node.navMode === 'fly' || node.navMode === 'walk'
      ? node.navMode
      : (isRavensView ? 'fly' : null),
    atmosphere: node.atmosphere || inferAtmosphereForPoint(regionId, worldX, worldY, node.zoneId),
    weather,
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

// Curated WoW world-yard bounding boxes per continent (WoW +X = North, +Y = West).
// Overlapping boxes (e.g. capitals inside parent zones) resolve to the smallest-area enclosing box.
const WORLD_ZONE_BOXES = {
  'eastern-kingdoms': [
    { zoneId: 'stormwind-city', zoneName: 'Stormwind City', minX: -9180, maxX: -7950, minY: 250, maxY: 1550, atmosphere: 'elwynn' },
    { zoneId: 'elwynn-forest', zoneName: 'Elwynn Forest', minX: -10200, maxX: -8200, minY: -1650, maxY: 1400, atmosphere: 'elwynn' },
    { zoneId: 'westfall', zoneName: 'Westfall', minX: -11600, maxX: -9300, minY: 600, maxY: 2800, atmosphere: 'elwynn' },
    { zoneId: 'duskwood', zoneName: 'Duskwood', minX: -11600, maxX: -10100, minY: -1700, maxY: 800, atmosphere: 'tirisfal' },
    { zoneId: 'redridge-mountains', zoneName: 'Redridge Mountains', minX: -10200, maxX: -8600, minY: -3600, maxY: -1550, atmosphere: 'elwynn' },
    { zoneId: 'deadwind-pass', zoneName: 'Deadwind Pass', minX: -11500, maxX: -10100, minY: -2450, maxY: -1650, atmosphere: 'tirisfal' },
    { zoneId: 'swamp-of-sorrows', zoneName: 'Swamp of Sorrows', minX: -11200, maxX: -9600, minY: -4700, maxY: -2400, atmosphere: 'tirisfal' },
    { zoneId: 'blasted-lands', zoneName: 'Blasted Lands', minX: -13400, maxX: -10800, minY: -4500, maxY: -2000, atmosphere: 'volcanic' },
    { zoneId: 'stranglethorn-vale', zoneName: 'Stranglethorn Vale', minX: -15200, maxX: -11400, minY: -1500, maxY: 1800, atmosphere: 'tropical' },
    { zoneId: 'ironforge', zoneName: 'Ironforge', minX: -5120, maxX: -4550, minY: -1450, maxY: -750, atmosphere: 'dunmorogh' },
    { zoneId: 'dun-morogh', zoneName: 'Dun Morogh', minX: -6600, maxX: -4200, minY: -2400, maxY: 1200, atmosphere: 'dunmorogh' },
    { zoneId: 'loch-modan', zoneName: 'Loch Modan', minX: -6400, maxX: -4300, minY: -4500, maxY: -2300, atmosphere: 'elwynn' },
    { zoneId: 'searing-gorge', zoneName: 'Searing Gorge', minX: -7450, maxX: -6300, minY: -2300, maxY: -400, atmosphere: 'volcanic' },
    { zoneId: 'burning-steppes', zoneName: 'Burning Steppes', minX: -8800, maxX: -7350, minY: -3400, maxY: -600, atmosphere: 'volcanic' },
    { zoneId: 'badlands', zoneName: 'Badlands', minX: -7600, maxX: -6200, minY: -4500, maxY: -2200, atmosphere: 'volcanic' },
    { zoneId: 'wetlands', zoneName: 'Wetlands', minX: -4300, maxX: -2400, minY: -4400, maxY: -1200, atmosphere: 'maritime' },
    { zoneId: 'arathi-highlands', zoneName: 'Arathi Highlands', minX: -2600, maxX: -900, minY: -4400, maxY: -1700, atmosphere: 'elwynn' },
    { zoneId: 'hillsbrad-foothills', zoneName: 'Hillsbrad Foothills', minX: -1600, maxX: 800, minY: -2400, maxY: 100, atmosphere: 'elwynn' },
    { zoneId: 'the-hinterlands', zoneName: 'The Hinterlands', minX: -1200, maxX: 900, minY: -5600, maxY: -2300, atmosphere: 'elwynn' },
    { zoneId: 'undercity', zoneName: 'Undercity', minX: 1200, maxX: 2050, minY: -200, maxY: 650, atmosphere: 'tirisfal' },
    { zoneId: 'tirisfal-glades', zoneName: 'Tirisfal Glades', minX: 1000, maxX: 3600, minY: -1300, maxY: 2000, atmosphere: 'tirisfal' },
    { zoneId: 'silverpine-forest', zoneName: 'Silverpine Forest', minX: -1600, maxX: 1100, minY: 0, maxY: 2400, atmosphere: 'tirisfal' },
    { zoneId: 'gilneas', zoneName: 'Gilneas', minX: -2800, maxX: -1000, minY: 1200, maxY: 3200, atmosphere: 'maritime' },
    { zoneId: 'western-plaguelands', zoneName: 'Western Plaguelands', minX: 700, maxX: 3600, minY: -3300, maxY: -1000, atmosphere: 'tirisfal' },
    { zoneId: 'eastern-plaguelands', zoneName: 'Eastern Plaguelands', minX: 800, maxX: 4400, minY: -6200, maxY: -3200, atmosphere: 'tirisfal' },
    { zoneId: 'ghostlands', zoneName: 'Ghostlands', minX: 5400, maxX: 7800, minY: -8600, maxY: -5400, atmosphere: 'tirisfal' },
    { zoneId: 'silvermoon-city', zoneName: 'Silvermoon City', minX: 9200, maxX: 10300, minY: -7700, maxY: -6500, atmosphere: 'eversong' },
    { zoneId: 'eversong-woods', zoneName: 'Eversong Woods', minX: 7800, maxX: 11200, minY: -8600, maxY: -5400, atmosphere: 'eversong' },
    { zoneId: 'isle-of-queldanas', zoneName: "Isle of Quel'Danas", minX: 12000, maxX: 13600, minY: -7800, maxY: -6000, atmosphere: 'eversong' },
  ],
  quelthalas: [
    { zoneId: 'silvermoon-city', zoneName: 'Silvermoon City', minX: 9200, maxX: 10300, minY: -7700, maxY: -6500, atmosphere: 'eversong' },
    { zoneId: 'eversong-woods', zoneName: 'Eversong Woods', minX: 7800, maxX: 11200, minY: -8600, maxY: -5400, atmosphere: 'eversong' },
    { zoneId: 'ghostlands', zoneName: 'Ghostlands', minX: 5400, maxX: 7800, minY: -8600, maxY: -5400, atmosphere: 'tirisfal' },
    { zoneId: 'isle-of-queldanas', zoneName: "Isle of Quel'Danas", minX: 12000, maxX: 13600, minY: -7800, maxY: -6000, atmosphere: 'eversong' },
  ],
  kalimdor: [
    { zoneId: 'orgrimmar', zoneName: 'Orgrimmar', minX: 1180, maxX: 2350, minY: -5100, maxY: -3950, atmosphere: 'durotar' },
    { zoneId: 'durotar', zoneName: 'Durotar', minX: -1900, maxX: 2200, minY: -5600, maxY: -3600, atmosphere: 'durotar' },
    { zoneId: 'the-barrens', zoneName: 'The Barrens', minX: -5000, maxX: 1300, minY: -3700, maxY: -800, atmosphere: 'durotar' },
    { zoneId: 'thunder-bluff', zoneName: 'Thunder Bluff', minX: -1650, maxX: -800, minY: -300, maxY: 650, atmosphere: 'elwynn' },
    { zoneId: 'mulgore', zoneName: 'Mulgore', minX: -3600, maxX: -400, minY: -1300, maxY: 1400, atmosphere: 'elwynn' },
    { zoneId: 'ashenvale', zoneName: 'Ashenvale', minX: 1000, maxX: 4200, minY: -4300, maxY: 1600, atmosphere: 'elwynn' },
    { zoneId: 'azshara', zoneName: 'Azshara', minX: 2000, maxX: 4800, minY: -7800, maxY: -4200, atmosphere: 'eversong' },
    { zoneId: 'teldrassil', zoneName: 'Teldrassil', minX: 8300, maxX: 11600, minY: 400, maxY: 3600, atmosphere: 'elwynn' },
    { zoneId: 'darkshore', zoneName: 'Darkshore', minX: 4000, maxX: 8300, minY: -600, maxY: 2200, atmosphere: 'maritime' },
    { zoneId: 'felwood', zoneName: 'Felwood', minX: 3600, maxX: 7200, minY: -2200, maxY: -400, atmosphere: 'tirisfal' },
    { zoneId: 'mount-hyjal', zoneName: 'Mount Hyjal', minX: 3800, maxX: 6400, minY: -4800, maxY: -2000, atmosphere: 'elwynn' },
    { zoneId: 'winterspring', zoneName: 'Winterspring', minX: 4800, maxX: 8800, minY: -5800, maxY: -2100, atmosphere: 'dunmorogh' },
    { zoneId: 'stonetalon-mountains', zoneName: 'Stonetalon Mountains', minX: -800, maxX: 2200, minY: -600, maxY: 2200, atmosphere: 'durotar' },
    { zoneId: 'desolace', zoneName: 'Desolace', minX: -2600, maxX: 400, minY: 1300, maxY: 3600, atmosphere: 'tirisfal' },
    { zoneId: 'feralas', zoneName: 'Feralas', minX: -5800, maxX: -2500, minY: 400, maxY: 4400, atmosphere: 'elwynn' },
    { zoneId: 'dustwallow-marsh', zoneName: 'Dustwallow Marsh', minX: -5000, maxX: -2300, minY: -5200, maxY: -2800, atmosphere: 'maritime' },
    { zoneId: 'thousand-needles', zoneName: 'Thousand Needles', minX: -6600, maxX: -4600, minY: -4800, maxY: -1200, atmosphere: 'durotar' },
    { zoneId: 'tanaris', zoneName: 'Tanaris', minX: -10800, maxX: -6400, minY: -5800, maxY: -2200, atmosphere: 'tropical' },
    { zoneId: 'ungoro-crater', zoneName: "Un'Goro Crater", minX: -8600, maxX: -5900, minY: -2400, maxY: -100, atmosphere: 'tropical' },
    { zoneId: 'silithus', zoneName: 'Silithus', minX: -11200, maxX: -5800, minY: -200, maxY: 3600, atmosphere: 'volcanic' },
    { zoneId: 'uldum', zoneName: 'Uldum', minX: -12000, maxX: -8500, minY: -2600, maxY: 1200, atmosphere: 'durotar' },
  ],
  northrend: [
    { zoneId: 'dalaran-northrend', zoneName: 'Dalaran', minX: 5550, maxX: 6150, minY: 300, maxY: 1000, atmosphere: 'suramar' },
    { zoneId: 'crystalsong-forest', zoneName: 'Crystalsong Forest', minX: 4600, maxX: 6400, minY: -1400, maxY: 1600, atmosphere: 'suramar' },
    { zoneId: 'icecrown', zoneName: 'Icecrown', minX: 5600, maxX: 9800, minY: 400, maxY: 4800, atmosphere: 'icecrown' },
    { zoneId: 'the-storm-peaks', zoneName: 'The Storm Peaks', minX: 6200, maxX: 10800, minY: -4400, maxY: 500, atmosphere: 'icecrown' },
    { zoneId: 'zuldrak', zoneName: "Zul'Drak", minX: 4200, maxX: 7400, minY: -5400, maxY: -1400, atmosphere: 'northrend' },
    { zoneId: 'sholazar-basin', zoneName: 'Sholazar Basin', minX: 4200, maxX: 7200, minY: 3800, maxY: 7200, atmosphere: 'tropical' },
    { zoneId: 'wintergrasp', zoneName: 'Wintergrasp', minX: 4200, maxX: 5800, minY: 1600, maxY: 4000, atmosphere: 'northrend' },
    { zoneId: 'dragonblight', zoneName: 'Dragonblight', minX: 1800, maxX: 4800, minY: -2200, maxY: 3200, atmosphere: 'northrend' },
    { zoneId: 'grizzly-hills', zoneName: 'Grizzly Hills', minX: 2200, maxX: 4800, minY: -5600, maxY: -1800, atmosphere: 'northrend' },
    { zoneId: 'howling-fjord', zoneName: 'Howling Fjord', minX: -800, maxX: 2800, minY: -6800, maxY: -2200, atmosphere: 'northrend' },
    { zoneId: 'borean-tundra', zoneName: 'Borean Tundra', minX: 1400, maxX: 4800, minY: 3200, maxY: 8200, atmosphere: 'northrend' },
  ],
  outland: [
    { zoneId: 'hellfire-peninsula', zoneName: 'Hellfire Peninsula', minX: -1500, maxX: 1500, minY: -400, maxY: 4800, atmosphere: 'outland' },
    { zoneId: 'shattrath-city', zoneName: 'Shattrath City', minX: -2300, maxX: -1400, minY: 4950, maxY: 5900, atmosphere: 'outland' },
    { zoneId: 'terokkar-forest', zoneName: 'Terokkar Forest', minX: -4600, maxX: -1200, minY: 2800, maxY: 6400, atmosphere: 'outland' },
    { zoneId: 'nagrand', zoneName: 'Nagrand', minX: -3800, maxX: -800, minY: 6000, maxY: 10000, atmosphere: 'outland' },
    { zoneId: 'zangarmarsh', zoneName: 'Zangarmarsh', minX: -1200, maxX: 1600, minY: 4600, maxY: 9600, atmosphere: 'maritime' },
    { zoneId: 'blades-edge-mountains', zoneName: "Blade's Edge Mountains", minX: 1400, maxX: 4600, minY: 4200, maxY: 8600, atmosphere: 'outland' },
    { zoneId: 'shadowmoon-valley', zoneName: 'Shadowmoon Valley', minX: -5200, maxX: -2200, minY: -1200, maxY: 3200, atmosphere: 'fel' },
    { zoneId: 'netherstorm', zoneName: 'Netherstorm', minX: 1800, maxX: 5600, minY: -1000, maxY: 4600, atmosphere: 'void' },
  ],
  'dragon-isles': [
    { zoneId: 'valdrakken', zoneName: 'Valdrakken', minX: -450, maxX: 650, minY: -1550, maxY: -250, atmosphere: 'dragonisles' },
    { zoneId: 'thaldraszus', zoneName: 'Thaldraszus', minX: -1800, maxX: 1800, minY: -3600, maxY: 800, atmosphere: 'dragonisles' },
    { zoneId: 'the-waking-shores', zoneName: 'The Waking Shores', minX: 1600, maxX: 5400, minY: -6400, maxY: -1200, atmosphere: 'dragonisles' },
    { zoneId: 'ohnahran-plains', zoneName: "Ohn'ahran Plains", minX: -1800, maxX: 2600, minY: 400, maxY: 5200, atmosphere: 'elwynn' },
    { zoneId: 'the-azure-span', zoneName: 'The Azure Span', minX: -5600, maxX: -1400, minY: -4400, maxY: 2800, atmosphere: 'northrend' },
    { zoneId: 'the-forbidden-reach', zoneName: 'The Forbidden Reach', minX: 5200, maxX: 8400, minY: -4400, maxY: -400, atmosphere: 'dragonisles' },
  ],
  'khaz-algar': [
    { zoneId: 'dornogal', zoneName: 'Dornogal', minX: 2100, maxX: 3100, minY: -3100, maxY: -2000, atmosphere: 'khazalgar' },
    { zoneId: 'isle-of-dorn', zoneName: 'Isle of Dorn', minX: 1200, maxX: 4600, minY: -5400, maxY: -800, atmosphere: 'khazalgar' },
    { zoneId: 'the-ringing-deeps', zoneName: 'The Ringing Deeps', minX: -1200, maxX: 1600, minY: -5400, maxY: -2200, atmosphere: 'volcanic' },
    { zoneId: 'hallowfall', zoneName: 'Hallowfall', minX: -2100, maxX: 1200, minY: -2400, maxY: 1600, atmosphere: 'eversong' },
    { zoneId: 'azj-kahet', zoneName: 'Azj-Kahet', minX: -2200, maxX: -800, minY: -4800, maxY: -2000, atmosphere: 'void' },
  ],
  pandaria: [
    { zoneId: 'the-jade-forest', zoneName: 'The Jade Forest', minX: -2200, maxX: 3000, minY: -3800, maxY: -400, atmosphere: 'pandaria' },
    { zoneId: 'valley-of-the-four-winds', zoneName: 'Valley of the Four Winds', minX: -1200, maxX: 400, minY: -600, maxY: 2400, atmosphere: 'pandaria' },
    { zoneId: 'krasarang-wilds', zoneName: 'Krasarang Wilds', minX: -3200, maxX: -1100, minY: -1200, maxY: 2400, atmosphere: 'tropical' },
    { zoneId: 'vale-of-eternal-blossoms', zoneName: 'Vale of Eternal Blossoms', minX: 300, maxX: 2100, minY: -600, maxY: 2200, atmosphere: 'eversong' },
    { zoneId: 'kun-lai-summit', zoneName: 'Kun-Lai Summit', minX: 2000, maxX: 5600, minY: -1200, maxY: 3200, atmosphere: 'dunmorogh' },
    { zoneId: 'townlong-steppes', zoneName: 'Townlong Steppes', minX: 1200, maxX: 4400, minY: 2800, maxY: 5600, atmosphere: 'tirisfal' },
    { zoneId: 'dread-wastes', zoneName: 'Dread Wastes', minX: -2400, maxX: 1400, minY: 2400, maxY: 6200, atmosphere: 'tirisfal' },
    { zoneId: 'timeless-isle', zoneName: 'Timeless Isle', minX: -1600, maxX: 400, minY: -6200, maxY: -4000, atmosphere: 'eversong' },
  ],
  'broken-isles': [
    { zoneId: 'suramar', zoneName: 'Suramar', minX: 400, maxX: 2800, minY: 2200, maxY: 5400, atmosphere: 'suramar' },
    { zoneId: 'highmountain', zoneName: 'Highmountain', minX: 2700, maxX: 6000, minY: 2800, maxY: 6200, atmosphere: 'northrend' },
    { zoneId: 'valsharah', zoneName: "Val'sharah", minX: 1200, maxX: 4400, minY: 5400, maxY: 8800, atmosphere: 'elwynn' },
    { zoneId: 'azsuna', zoneName: 'Azsuna', minX: -1200, maxX: 1600, minY: 4800, maxY: 8600, atmosphere: 'maritime' },
    { zoneId: 'stormheim', zoneName: 'Stormheim', minX: 1200, maxX: 4800, minY: -400, maxY: 2900, atmosphere: 'maritime' },
    { zoneId: 'broken-shore', zoneName: 'Broken Shore', minX: -2400, maxX: 400, minY: 1000, maxY: 4000, atmosphere: 'fel' },
  ],
  'kul-tiras': [
    { zoneId: 'boralus', zoneName: 'Boralus', minX: 400, maxX: 1800, minY: -2200, maxY: -600, atmosphere: 'maritime' },
    { zoneId: 'tiragarde-sound', zoneName: 'Tiragarde Sound', minX: -1600, maxX: 2600, minY: -3400, maxY: 600, atmosphere: 'maritime' },
    { zoneId: 'drustvar', zoneName: 'Drustvar', minX: -2600, maxX: 1200, minY: 600, maxY: 4600, atmosphere: 'tirisfal' },
    { zoneId: 'stormsong-valley', zoneName: 'Stormsong Valley', minX: 2400, maxX: 5600, minY: -2800, maxY: 1800, atmosphere: 'elwynn' },
  ],
  zandalar: [
    { zoneId: 'dazaralor', zoneName: "Dazar'alor", minX: -1800, maxX: -400, minY: 100, maxY: 1500, atmosphere: 'tropical' },
    { zoneId: 'zuldazar', zoneName: 'Zuldazar', minX: -3200, maxX: 600, minY: -1400, maxY: 2600, atmosphere: 'tropical' },
    { zoneId: 'nazmir', zoneName: 'Nazmir', minX: 600, maxX: 3800, minY: -1600, maxY: 2000, atmosphere: 'tirisfal' },
    { zoneId: 'voldun', zoneName: "Vol'dun", minX: 1600, maxX: 5400, minY: 1600, maxY: 5400, atmosphere: 'durotar' },
  ],
  draenor: [
    { zoneId: 'shadowmoon-valley-draenor', zoneName: 'Shadowmoon Valley', minX: -2400, maxX: 1600, minY: -3200, maxY: 1400, atmosphere: 'suramar' },
    { zoneId: 'frostfire-ridge', zoneName: 'Frostfire Ridge', minX: 4200, maxX: 8400, minY: 2400, maxY: 8200, atmosphere: 'dunmorogh' },
    { zoneId: 'gorgrond', zoneName: 'Gorgrond', minX: 4600, maxX: 8800, minY: -1800, maxY: 2600, atmosphere: 'durotar' },
    { zoneId: 'talador', zoneName: 'Talador', minX: 600, maxX: 4400, minY: 1000, maxY: 4600, atmosphere: 'eversong' },
    { zoneId: 'spires-of-arak', zoneName: 'Spires of Arak', minX: -2600, maxX: 800, minY: 800, maxY: 4400, atmosphere: 'tirisfal' },
    { zoneId: 'nagrand-draenor', zoneName: 'Nagrand', minX: 1200, maxX: 4600, minY: 4600, maxY: 9200, atmosphere: 'elwynn' },
    { zoneId: 'tanaan-jungle', zoneName: 'Tanaan Jungle', minX: 2400, maxX: 5400, minY: -4600, maxY: 800, atmosphere: 'fel' },
  ],
};

const ZONE_DISPLAY_NAME_MAP = (() => {
  const map = new Map([
    ['ungoro-crater', "Un'Goro Crater"],
    ['valsharah', "Val'sharah"],
    ['voldun', "Vol'dun"],
    ['dazaralor', "Dazar'alor"],
    ['dalaran-northrend', 'Dalaran'],
    ['shadowmoon-valley-draenor', 'Shadowmoon Valley'],
    ['nagrand-draenor', 'Nagrand'],
    ['the-cape-of-stranglethorn', 'Stranglethorn Vale'],
    ['northern-stranglethorn', 'Stranglethorn Vale'],
    ['northern-barrens', 'Northern Barrens'],
    ['southern-barrens', 'Southern Barrens'],
    ['ohnahran-plains', "Ohn'ahran Plains"],
    ['azj-kahet', 'Azj-Kahet'],
    ['kun-lai-summit', 'Kun-Lai Summit'],
    ['zuldrak', "Zul'Drak"],
    ['quel-danas', "Isle of Quel'Danas"],
    ['isle-of-queldanas', "Isle of Quel'Danas"],
    ['blades-edge-mountains', "Blade's Edge Mountains"],
    ['darnassus', 'Darnassus'],
  ]);
  for (const boxes of Object.values(WORLD_ZONE_BOXES)) {
    for (const box of boxes) {
      if (box.zoneId && box.zoneName && !map.has(box.zoneId)) {
        map.set(box.zoneId, box.zoneName);
      }
    }
  }
  return map;
})();

const MINOR_TITLE_WORDS = new Set(['of', 'the', 'in', 'on', 'at', 'to', 'and', 'for']);

function formatZoneNameFromId(zoneId) {
  if (!zoneId) return '';
  const key = String(zoneId).trim().toLowerCase();
  if (ZONE_DISPLAY_NAME_MAP.has(key)) return ZONE_DISPLAY_NAME_MAP.get(key);
  return key
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word, idx) => (idx > 0 && MINOR_TITLE_WORDS.has(word)
      ? word
      : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

function findEnclosingZoneBox(regionId, worldX, worldY) {
  const boxes = WORLD_ZONE_BOXES[regionId];
  if (!Array.isArray(boxes) || !boxes.length) return null;
  let best = null;
  let bestArea = Infinity;
  for (const box of boxes) {
    if (worldX >= box.minX && worldX <= box.maxX && worldY >= box.minY && worldY <= box.maxY) {
      const area = (box.maxX - box.minX) * (box.maxY - box.minY);
      if (area < bestArea) {
        bestArea = area;
        best = box;
      }
    }
  }
  return best;
}

/**
 * Resolve the player's current live zone, subzone, nearest curated landmark, and biome atmosphere
 * as they walk or fly across Azeroth and other Warcraft worlds.
 */
export function resolveLiveZoneInfo(regionId, worldX, worldY, nodes = []) {
  const reg = CASC_WORLD_REGIONS[regionId] || null;
  const regionName = reg?.name || 'Azeroth';
  const wx = Number(worldX);
  const wy = Number(worldY);
  const validPos = Number.isFinite(wx) && Number.isFinite(wy);

  const isEkQuelThalas = regionId === 'eastern-kingdoms' && validPos && wx > 6500 && wy < -5000;
  const isQuelThalasRegion = regionId === 'quelthalas';

  let nearestNode = null;
  let minDist = Infinity;

  if (validPos && Array.isArray(nodes) && nodes.length) {
    for (const node of nodes) {
      if (!node) continue;
      const nReg = node.regionId || '';
      const nodePos = Array.isArray(node.worldPos) && node.worldPos.length >= 2
        ? node.worldPos
        : [Number(node.worldX), Number(node.worldY)];
      const nx = Number(nodePos[0]);
      const ny = Number(nodePos[1]);
      if (!Number.isFinite(nx) || !Number.isFinite(ny)) continue;

      const isMatchingRegion = nReg === regionId
        || (isEkQuelThalas && (nReg === 'quelthalas' || node.mapDir === 'expansion01' || Number(node.mapId) === 530))
        || (isQuelThalasRegion && nReg === 'eastern-kingdoms' && nx > 6500 && ny < -5000);
      if (!isMatchingRegion) continue;

      const d = Math.hypot(nx - wx, ny - wy);
      if (d < minDist) {
        minDist = d;
        nearestNode = node;
      }
    }
  }

  const matchedBox = validPos ? findEnclosingZoneBox(regionId, wx, wy) : null;
  const distYards = nearestNode && Number.isFinite(minDist) ? Math.round(minDist) : null;

  let zoneId = regionId || '';
  let zoneName = regionName;
  let subzoneName = '';
  let atmosphere = inferAtmosphereForPoint(regionId, validPos ? wx : 0, validPos ? wy : 0, '');

  if (nearestNode && minDist <= 240) {
    zoneId = nearestNode.zoneId || matchedBox?.zoneId || regionId || '';
    zoneName = nearestNode.zoneId
      ? formatZoneNameFromId(nearestNode.zoneId)
      : (matchedBox?.zoneName || regionName);
    subzoneName = nearestNode.subzone || nearestNode.name || '';
    atmosphere = nearestNode.atmosphere
      || matchedBox?.atmosphere
      || inferAtmosphereForPoint(regionId, wx, wy, zoneId);
  } else if (matchedBox) {
    zoneId = matchedBox.zoneId;
    zoneName = matchedBox.zoneName;
    subzoneName = '';
    atmosphere = matchedBox.atmosphere || inferAtmosphereForPoint(regionId, wx, wy, zoneId);
  } else if (nearestNode && minDist <= 1400) {
    zoneId = nearestNode.zoneId || regionId || '';
    zoneName = nearestNode.zoneId ? formatZoneNameFromId(nearestNode.zoneId) : regionName;
    subzoneName = '';
    atmosphere = nearestNode.atmosphere || inferAtmosphereForPoint(regionId, wx, wy, zoneId);
  } else {
    zoneId = regionId || '';
    zoneName = regionName;
    subzoneName = '';
    atmosphere = inferAtmosphereForPoint(regionId, validPos ? wx : 0, validPos ? wy : 0, zoneId);
  }

  return {
    zoneId,
    zoneName,
    subzoneName,
    nearestNode,
    distYards,
    regionName,
    atmosphere,
  };
}
