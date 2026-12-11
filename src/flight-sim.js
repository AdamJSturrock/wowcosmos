// Google Earth-Style 3D Flight Simulator over Azeroth.
// Lazy-loaded on first launch so initial WoWCosmos Atlas load stays 0 KB.
// Drives the live Azeroth 3D globe beneath a transparent high-DPI Three.js aircraft/mount layer.

import { SHOWCASE_3D_BASE_URL, showcase3DManifest } from './showcase-3d-manifest.js';
import { FLIGHT_MODELS_MANIFEST } from './flight-models-manifest.js';
import { getBodyById as getCosmosBodyById, getSystemById as getCosmosSystemById } from './space-sim/cosmos-data.js';

const TAU = Math.PI * 2;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const CATALOG_MOUNTS_URL = `${SHOWCASE_3D_BASE_URL}/catalog/mounts.json`;

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const lerp = (a, b, t) => a + (b - a) * t;
const expLerp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-Math.max(0, rate) * Math.max(0, dt)));
const normalizeYaw = rad => Math.atan2(Math.sin(rad), Math.cos(rad));

// ── Curated Fleet: Starships & Airships ─────────────────────────────────
export const FLIGHT_STARSHIPS = [
  {
    id: 'the-vindicaar',
    name: 'The Vindicaar',
    kind: 'starship',
    classLabel: 'Army of the Light Vessel',
    blurb: 'Crystal-forged dimensional flagship built by the Draenei for the Argus campaign.',
    showcaseSlug: 'the-vindicaar',
    urls: [`${SHOWCASE_3D_BASE_URL}/showcase/the-vindicaar.glb`],
    lighting: 'gold',
    accent: '#facc15',
    thrustColor: '#fde047',
    spaceCapable: true,
    cruiseSpeedKts: 310,
    maxSpeedKts: 560,
    turnRate: 1.05,
    scaleFactor: 1.08,
    modelYawOffset: Math.PI,
    engineOffsets: [[-0.55, -0.05, 1.05], [0.55, -0.05, 1.05]],
  },
  {
    id: 'the-fel-hammer',
    name: 'The Fel Hammer',
    kind: 'starship',
    classLabel: 'Illidari Legion Flagship',
    blurb: 'Seized Burning Legion command ship piloted by the Demon Hunters of Mardum.',
    showcaseSlug: 'the-fel-hammer',
    urls: [`${SHOWCASE_3D_BASE_URL}/showcase/the-fel-hammer.glb`],
    lighting: 'fel',
    accent: '#4ade80',
    thrustColor: '#22c55e',
    spaceCapable: true,
    cruiseSpeedKts: 320,
    maxSpeedKts: 580,
    turnRate: 1.0,
    scaleFactor: 1.1,
    modelYawOffset: Math.PI,
    engineOffsets: [[-0.6, 0.0, 1.1], [0.6, 0.0, 1.1]],
  },
  {
    id: 'the-xenedar',
    name: 'The Xenedar',
    kind: 'starship',
    classLabel: 'Prime Naaru Dimensional Ship',
    blurb: 'Golden vessel of the Army of the Light that crossed the Twisting Nether for millennia.',
    showcaseSlug: 'the-xenedar',
    urls: [`${SHOWCASE_3D_BASE_URL}/showcase/the-xenedar.glb`],
    lighting: 'gold',
    accent: '#fbbf24',
    thrustColor: '#fef08a',
    spaceCapable: true,
    cruiseSpeedKts: 295,
    maxSpeedKts: 530,
    turnRate: 0.92,
    scaleFactor: 1.12,
    // Raw GLB prow extends along +X (tall crystal spire aft at -X); +PI/2 maps +X -> -Z forward.
    modelYawOffset: Math.PI / 2,
    engineOffsets: [[0, -0.05, 1.15]],
  },
  {
    id: 'the-exodar',
    name: 'The Exodar',
    kind: 'starship',
    classLabel: 'Draenei Dimensional Fortress',
    blurb: 'Satellite wing of Tempest Keep that carried Prophet Velen and the Draenei to Azeroth.',
    showcaseSlug: 'the-exodar',
    urls: [`${SHOWCASE_3D_BASE_URL}/showcase/the-exodar.glb`],
    lighting: 'void',
    accent: '#c084fc',
    thrustColor: '#a855f7',
    spaceCapable: true,
    cruiseSpeedKts: 280,
    maxSpeedKts: 510,
    turnRate: 0.88,
    scaleFactor: 1.08,
    modelYawOffset: Math.PI,
    engineOffsets: [[-0.5, -0.08, 1.05], [0.5, -0.08, 1.05]],
  },
  {
    id: 'immortal-squadron-fighter',
    name: 'Immortal Squadron Interceptor',
    kind: 'starship',
    classLabel: 'Burning Legion Fel Strike Craft',
    blurb: 'Agile high-speed starfighter built for atmospheric swoops and orbital ascent.',
    flightManifestKey: 'immortal-squadron-fighter',
    localUrl: '/src/models/immortal-squadron-fighter.glb',
    urls: [
      '/src/models/immortal-squadron-fighter.glb',
      `${SHOWCASE_3D_BASE_URL}/showcase/the-fel-hammer.glb`,
      `${SHOWCASE_3D_BASE_URL}/showcase/the-vindicaar.glb`,
    ],
    lighting: 'fel',
    accent: '#56ff72',
    thrustColor: '#ff8a3d',
    spaceCapable: true,
    cruiseSpeedKts: 390,
    maxSpeedKts: 720,
    turnRate: 1.65,
    scaleFactor: 1.0,
    modelYawOffset: Math.PI,
    engineOffsets: [[-0.36, -0.04, 0.95], [0.36, -0.04, 0.95]],
  },
  {
    id: 'legion-destroyer',
    name: 'Legion Command Destroyer',
    kind: 'starship',
    classLabel: 'Burning Legion Dreadnought',
    blurb: 'Colossal fel-iron orbital warship armed with green annihilation batteries.',
    flightManifestKey: 'legion-destroyer',
    localUrl: '/src/models/legion-destroyer.glb',
    urls: [
      '/src/models/legion-destroyer.glb',
      `${SHOWCASE_3D_BASE_URL}/showcase/the-fel-hammer.glb`,
    ],
    lighting: 'fel',
    accent: '#4ade80',
    thrustColor: '#22c55e',
    spaceCapable: true,
    cruiseSpeedKts: 275,
    maxSpeedKts: 520,
    turnRate: 0.86,
    scaleFactor: 1.14,
    modelYawOffset: Math.PI,
    engineOffsets: [[-0.58, 0.0, 1.12], [0.58, 0.0, 1.12]],
  },
  {
    id: 'micronax',
    name: 'Micronax Recon Skiff',
    kind: 'starship',
    classLabel: 'Lightforged Micro-Recon Craft',
    blurb: 'Agile dimensional scout crafted by Lightforged artificers for orbital reconnaissance.',
    urls: [
      `${SHOWCASE_3D_BASE_URL}/catalog/cdi/78587.glb`,
      `${SHOWCASE_3D_BASE_URL}/showcase/the-vindicaar.glb`,
    ],
    lighting: 'gold',
    accent: '#78f2ff',
    thrustColor: '#ffe082',
    spaceCapable: true,
    cruiseSpeedKts: 350,
    maxSpeedKts: 640,
    turnRate: 1.48,
    scaleFactor: 1.0,
    modelYawOffset: Math.PI,
    engineOffsets: [[0, -0.04, 0.9]],
  },
  {
    id: 'the-skybreaker',
    name: 'The Skybreaker',
    kind: 'starship',
    classLabel: 'Alliance Flagship Sky-Gunship',
    blurb: 'Armored flagship of the Alliance air fleet reinforced with arcane plating for orbital flight.',
    showcaseSlug: 'the-skybreaker',
    urls: [`${SHOWCASE_3D_BASE_URL}/showcase/the-skybreaker.glb`],
    lighting: 'gold',
    accent: '#5cb2ff',
    thrustColor: '#f0c869',
    spaceCapable: true,
    cruiseSpeedKts: 265,
    maxSpeedKts: 495,
    turnRate: 0.92,
    scaleFactor: 1.15,
    modelYawOffset: Math.PI,
    engineOffsets: [[-0.65, 0.02, 1.1], [0.65, 0.02, 1.1]],
  },
  {
    id: 'orgrims-hammer',
    name: "Orgrim's Hammer",
    kind: 'starship',
    classLabel: 'Horde Dreadnought Sky-Gunship',
    blurb: 'Ironclad Horde dreadnought armed with heavy cannons and turbo-engines built for orbital raids.',
    showcaseSlug: 'orgrims-hammer',
    urls: [`${SHOWCASE_3D_BASE_URL}/showcase/orgrims-hammer.glb`],
    lighting: 'ember',
    accent: '#ff5c4a',
    thrustColor: '#f5b041',
    spaceCapable: true,
    cruiseSpeedKts: 272,
    maxSpeedKts: 510,
    turnRate: 0.92,
    scaleFactor: 1.15,
    modelYawOffset: Math.PI,
    engineOffsets: [[-0.65, 0.02, 1.1], [0.65, 0.02, 1.1]],
  },
  {
    id: 'horde-zeppelin',
    name: 'Horde War Zeppelin',
    kind: 'starship',
    classLabel: 'Goblin Dirigible',
    blurb: 'Iconic crimson-sailed airship ferrying champions between Orgrimmar, Stranglethorn, and Northrend.',
    showcaseSlug: 'horde-zeppelin',
    urls: [`${SHOWCASE_3D_BASE_URL}/showcase/horde-zeppelin.glb`],
    lighting: 'ember',
    accent: '#fb923c',
    thrustColor: '#f97316',
    spaceCapable: false,
    cruiseSpeedKts: 185,
    maxSpeedKts: 320,
    turnRate: 0.82,
    scaleFactor: 1.1,
    modelYawOffset: Math.PI,
    engineOffsets: [[-0.45, -0.15, 0.95], [0.45, -0.15, 0.95]],
  },
  {
    id: 'tempest-keep',
    name: 'Tempest Keep',
    kind: 'starship',
    classLabel: 'Naaru Dimensional Citadel',
    blurb: 'Crystalline violet-gold interdimensional fortress forged by the Naaru.',
    showcaseSlug: 'tempest-keep',
    urls: [`${SHOWCASE_3D_BASE_URL}/showcase/tempest-keep.glb`],
    lighting: 'void',
    accent: '#e879f9',
    thrustColor: '#d946ef',
    spaceCapable: true,
    cruiseSpeedKts: 265,
    maxSpeedKts: 490,
    turnRate: 0.78,
    scaleFactor: 1.15,
    modelYawOffset: Math.PI,
    engineOffsets: [[0, -0.1, 1.0]],
  },
  {
    id: 'the-genedar',
    name: 'The Genedar',
    kind: 'starship',
    classLabel: 'Ancient Exodus Vessel',
    blurb: 'Hallowed Naaru dimensional ship that carried Prophet Velen and the Draenei across the cosmos.',
    showcaseSlug: 'the-genedar',
    urls: [
      `${SHOWCASE_3D_BASE_URL}/showcase/the-genedar.glb`,
      `${SHOWCASE_3D_BASE_URL}/showcase/the-exodar.glb`,
    ],
    lighting: 'void',
    accent: '#c2a6ff',
    thrustColor: '#ffe296',
    spaceCapable: true,
    cruiseSpeedKts: 305,
    maxSpeedKts: 565,
    turnRate: 1.08,
    scaleFactor: 1.1,
    modelYawOffset: Math.PI,
    engineOffsets: [[-0.55, 0.0, 1.08], [0.55, 0.0, 1.08]],
  },
];

// ── Curated Hero Animated Flying Mounts ─────────────────────────────────
export const FLIGHT_HERO_MOUNTS = [
  {
    id: 'golden-gryphon',
    name: 'Golden Gryphon',
    kind: 'mount',
    classLabel: 'Alliance Aerial Steed',
    blurb: 'Stalwart Wildhammer gryphon bred in the Aerie Peaks and Stormwind Griffon Roost.',
    flightManifestKey: 'mount-golden-gryphon',
    trueFlightAnim: true,
    cdiId: 17697,
    urls: [`${SHOWCASE_3D_BASE_URL}/catalog/cdi/17697.glb`],
    lighting: 'gold',
    accent: '#fbbf24',
    thrustColor: '#fde68a',
    spaceCapable: false,
    cruiseSpeedKts: 245,
    maxSpeedKts: 440,
    turnRate: 1.55,
    scaleFactor: 1.0,
    modelYawOffset: Math.PI,
    wingtipOffsets: [[-1.05, 0.2, 0.05], [1.05, 0.2, 0.05]],
  },
  {
    id: 'tawny-wind-rider',
    name: 'Tawny Wind Rider',
    kind: 'mount',
    classLabel: 'Horde Wyvern',
    blurb: 'Fierce Kalimdor wyvern soaring from the spires of Orgrimmar and Thunder Bluff.',
    flightManifestKey: 'mount-wind-rider',
    trueFlightAnim: true,
    cdiId: 17699,
    urls: [`${SHOWCASE_3D_BASE_URL}/catalog/cdi/17699.glb`],
    lighting: 'ember',
    accent: '#fb923c',
    thrustColor: '#fdba74',
    spaceCapable: false,
    cruiseSpeedKts: 250,
    maxSpeedKts: 450,
    turnRate: 1.6,
    scaleFactor: 1.0,
    modelYawOffset: Math.PI,
    wingtipOffsets: [[-1.1, 0.18, 0.05], [1.1, 0.18, 0.05]],
  },
  {
    id: 'ashes-of-alar',
    name: "Ashes of Al'ar",
    kind: 'mount',
    classLabel: 'Phoenix of Tempest Keep',
    blurb: "Beloved flame-winged phoenix of Kael'thas Sunstrider, leaving trails of arcane fire.",
    flightManifestKey: 'mount-ashes-of-alar',
    trueFlightAnim: true,
    showcaseSlug: 'ashes-of-alar',
    cdiId: 17890,
    urls: [
      `${SHOWCASE_3D_BASE_URL}/showcase/ashes-of-alar.glb`,
      `${SHOWCASE_3D_BASE_URL}/catalog/cdi/17890.glb`,
    ],
    lighting: 'ember',
    accent: '#f472b6',
    thrustColor: '#fb7185',
    spaceCapable: false,
    cruiseSpeedKts: 295,
    maxSpeedKts: 520,
    turnRate: 1.72,
    scaleFactor: 1.05,
    modelYawOffset: Math.PI,
    wingtipOffsets: [[-1.2, 0.18, 0.1], [1.2, 0.18, 0.1]],
  },
  {
    id: 'onyx-netherwing-drake',
    name: 'Onyx Netherwing Drake',
    kind: 'mount',
    classLabel: 'Outland Nether Dragonflight',
    blurb: 'Crystalline-winged offspring of Neltharaku infused with the energies of the Twisting Nether.',
    flightManifestKey: 'mount-netherwing-drake',
    trueFlightAnim: true,
    cdiId: 21520,
    urls: [`${SHOWCASE_3D_BASE_URL}/catalog/cdi/21520.glb`],
    lighting: 'void',
    accent: '#a78bfa',
    thrustColor: '#c084fc',
    spaceCapable: false,
    cruiseSpeedKts: 280,
    maxSpeedKts: 500,
    turnRate: 1.48,
    scaleFactor: 1.05,
    modelYawOffset: Math.PI,
    wingtipOffsets: [[-1.25, 0.22, 0.0], [1.25, 0.22, 0.0]],
  },
  {
    id: 'time-lost-proto-drake',
    name: 'Time-Lost Proto-Drake',
    kind: 'mount',
    classLabel: 'Storm Peaks Legend',
    blurb: 'Elusive golden proto-dragon glimpsed circling the freezing peaks of Northrend.',
    flightManifestKey: 'mount-proto-drake',
    trueFlightAnim: true,
    showcaseSlug: 'time-lost-proto-drake',
    cdiId: 28045,
    urls: [
      `${SHOWCASE_3D_BASE_URL}/showcase/time-lost-proto-drake.glb`,
      `${SHOWCASE_3D_BASE_URL}/catalog/cdi/28045.glb`,
    ],
    lighting: 'gold',
    accent: '#facc15',
    thrustColor: '#fde047',
    spaceCapable: false,
    cruiseSpeedKts: 270,
    maxSpeedKts: 485,
    turnRate: 1.38,
    scaleFactor: 1.06,
    modelYawOffset: Math.PI,
    wingtipOffsets: [[-1.25, 0.24, 0.05], [1.25, 0.24, 0.05]],
  },
  {
    id: 'invincible',
    name: 'Invincible',
    kind: 'mount',
    classLabel: "The Lich King's Steed",
    blurb: 'Arthas Menethil’s faithful winged charger, raised in frost and shadow atop Icecrown.',
    flightManifestKey: 'mount-invincible',
    trueFlightAnim: true,
    showcaseSlug: 'invincible',
    cdiId: 31007,
    urls: [
      `${SHOWCASE_3D_BASE_URL}/showcase/invincible.glb`,
      `${SHOWCASE_3D_BASE_URL}/catalog/cdi/31007.glb`,
    ],
    lighting: 'frost',
    accent: '#7dd3fc',
    thrustColor: '#38bdf8',
    spaceCapable: false,
    cruiseSpeedKts: 275,
    maxSpeedKts: 495,
    turnRate: 1.52,
    scaleFactor: 1.02,
    modelYawOffset: Math.PI,
    wingtipOffsets: [[-1.0, 0.25, 0.05], [1.0, 0.25, 0.05]],
  },
  {
    id: 'highland-drake',
    name: 'Highland Drake',
    kind: 'mount',
    classLabel: 'Dragon Isles Skyrider',
    blurb: 'Swift skyriding drake built for diving surges across Thaldraszus and the Waking Shores.',
    flightManifestKey: 'mount-highland-drake',
    trueFlightAnim: true,
    cdiId: 106003,
    urls: [`${SHOWCASE_3D_BASE_URL}/catalog/cdi/106003.glb`],
    lighting: 'frost',
    accent: '#60a5fa',
    thrustColor: '#93c5fd',
    spaceCapable: false,
    cruiseSpeedKts: 315,
    maxSpeedKts: 580,
    turnRate: 1.62,
    scaleFactor: 1.06,
    modelYawOffset: Math.PI,
    wingtipOffsets: [[-1.3, 0.22, 0.0], [1.3, 0.22, 0.0]],
  },
  {
    id: 'mimirons-head',
    name: "Mimiron's Head",
    kind: 'mount',
    classLabel: 'Ulduar Aerial Contraption',
    blurb: 'Titan-forged V-07-TR-0N command module propelled by whistling arcane rotors.',
    flightManifestKey: 'mount-mimirons-head',
    trueFlightAnim: true,
    showcaseSlug: 'mimirons-head',
    cdiId: 28890,
    urls: [
      `${SHOWCASE_3D_BASE_URL}/showcase/mimirons-head.glb`,
      `${SHOWCASE_3D_BASE_URL}/catalog/cdi/28890.glb`,
    ],
    lighting: 'gold',
    accent: '#eab308',
    thrustColor: '#38bdf8',
    spaceCapable: false,
    cruiseSpeedKts: 265,
    maxSpeedKts: 475,
    turnRate: 1.58,
    scaleFactor: 0.96,
    modelYawOffset: Math.PI,
    wingtipOffsets: [[-0.6, 0.1, 0.5], [0.6, 0.1, 0.5]],
  },
];

// Fallback catalog for mount search when offline / remote mounts.json unavailable
export const CURATED_FLYING_MOUNTS_FALLBACK = [
  { id: 'mount-478', name: 'Astral Cloud Serpent', file: 'catalog/cdi/46087.glb', expansion: 'mists', subtitle: 'Drop Mount' },
  { id: 'mount-448', name: 'Jade Cloud Serpent', file: 'catalog/cdi/40590.glb', expansion: 'mists', subtitle: 'Reputation Mount' },
  { id: 'mount-475', name: 'Heavenly Golden Cloud Serpent', file: 'catalog/cdi/43693.glb', expansion: 'mists', subtitle: 'Vendor Mount' },
  { id: 'mount-364', name: 'Icebound Frostbrood Vanquisher', file: 'catalog/cdi/31154.glb', expansion: 'wrath', subtitle: 'Achievement Mount' },
  { id: 'mount-365', name: 'Bloodbathed Frostbrood Vanquisher', file: 'catalog/cdi/31156.glb', expansion: 'wrath', subtitle: 'Achievement Mount' },
  { id: 'mount-407', name: 'Sandstone Drake', file: 'catalog/cdi/35750.glb', expansion: 'cataclysm', subtitle: 'Profession Mount' },
  { id: 'mount-417', name: 'Corrupted Fire Hawk', file: 'catalog/cdi/38046.glb', expansion: 'cataclysm', subtitle: 'Achievement Mount' },
  { id: 'mount-522', name: 'Sky Golem', file: 'catalog/cdi/46686.glb', expansion: 'mists', subtitle: 'Profession Mount' },
  { id: 'mount-267', name: 'Violet Proto-Drake', file: 'catalog/cdi/28043.glb', expansion: 'wrath', subtitle: 'Achievement Mount' },
  { id: 'mount-664', name: 'Emerald Drake', file: 'catalog/cdi/25834.glb', expansion: 'warlords', subtitle: 'Achievement Mount' },
  { id: 'mount-1217', name: 'G.M.O.D.', file: 'catalog/cdi/90189.glb', expansion: 'battle-for-azeroth', subtitle: 'Drop Mount' },
  { id: 'mount-1266', name: 'Alabaster Stormtalon', file: 'catalog/cdi/92345.glb', expansion: 'battle-for-azeroth', subtitle: 'Promotion Mount' },
  { id: 'mount-132', name: 'Swift Blue Gryphon', file: 'catalog/cdi/17759.glb', expansion: 'burning-crusade', subtitle: 'Vendor Mount' },
  { id: 'mount-136', name: 'Swift Red Wind Rider', file: 'catalog/cdi/17719.glb', expansion: 'burning-crusade', subtitle: 'Vendor Mount' },
  { id: 'mount-169', name: 'Swift Nether Drake', file: 'catalog/cdi/20344.glb', expansion: 'burning-crusade', subtitle: 'Achievement Mount' },
  { id: 'mount-219', name: "Headless Horseman's Mount", file: 'catalog/cdi/25159.glb', expansion: 'burning-crusade', subtitle: 'Drop Mount' },
  { id: 'mount-993', name: 'Squawks', file: 'catalog/cdi/79916.glb', expansion: 'battle-for-azeroth', subtitle: 'Drop Mount' },
  { id: 'mount-2255', name: "Golden Ashes of Al'ar", file: 'catalog/cdi/121490.glb', expansion: 'the-war-within', subtitle: 'Heroic Mount' },
];

// ── Curated Multi-World Departure Points (Azeroth, Outland, Draenor, Mardum, Argus) ──
export const FLIGHT_START_LOCATIONS = [
  {
    id: 'current',
    name: 'Current Map Position',
    worldId: null,
    region: 'Current Realm',
    zone: '',
    yaw: null,
    pitch: null,
    headingDeg: 0,
    altitudeFt: 3800,
  },
  {
    id: 'stormwind',
    name: 'Stormwind / Elwynn Forest (Azeroth)',
    worldId: 'azeroth',
    region: 'Eastern Kingdoms',
    zone: 'Elwynn Forest',
    yaw: 1.1162,
    pitch: -0.4702,
    headingDeg: 350,
    altitudeFt: 3600,
  },
  {
    id: 'orgrimmar',
    name: 'Orgrimmar / Durotar (Azeroth)',
    worldId: 'azeroth',
    region: 'Kalimdor',
    zone: 'Durotar',
    yaw: -0.9279,
    pitch: -0.0623,
    headingDeg: 295,
    altitudeFt: 3600,
  },
  {
    id: 'icecrown',
    name: 'Icecrown Citadel (Azeroth)',
    worldId: 'azeroth',
    region: 'Northrend',
    zone: 'Icecrown',
    yaw: -0.2720,
    pitch: 0.9483,
    headingDeg: 180,
    altitudeFt: 4800,
  },
  {
    id: 'hyjal',
    name: 'Mount Hyjal / Nordrassil (Azeroth)',
    worldId: 'azeroth',
    region: 'Kalimdor',
    zone: 'Mount Hyjal',
    yaw: -1.0287,
    pitch: 0.2423,
    headingDeg: 145,
    altitudeFt: 4400,
  },
  {
    id: 'dalaran',
    name: 'Dalaran / Broken Isles (Azeroth)',
    worldId: 'azeroth',
    region: 'Broken Isles',
    zone: 'Dalaran',
    yaw: 0.1932,
    pitch: 0.0454,
    headingDeg: 35,
    altitudeFt: 4200,
  },
  {
    id: 'dragon-isles',
    name: 'Dragon Isles (Azeroth)',
    worldId: 'azeroth',
    region: 'Dragon Isles',
    zone: 'Thaldraszus',
    yaw: 0.9431,
    pitch: 0.4785,
    headingDeg: 25,
    altitudeFt: 5200,
  },
  {
    id: 'silithus',
    name: 'Silithus Sword (Azeroth)',
    worldId: 'azeroth',
    region: 'Kalimdor',
    zone: 'Silithus',
    yaw: -1.2886,
    pitch: -0.5104,
    headingDeg: 15,
    altitudeFt: 4600,
  },
  {
    id: 'outland',
    name: 'Outland (Hellfire / Tempest Keep)',
    worldId: 'outland',
    region: 'Outland',
    zone: 'Hellfire Peninsula',
    yaw: 0.30,
    pitch: -0.02,
    headingDeg: 0,
    altitudeFt: 4200,
  },
  {
    id: 'draenor',
    name: 'Draenor (Frostfire / Shadowmoon)',
    worldId: 'draenor',
    region: 'Draenor',
    zone: 'Frostfire Ridge',
    yaw: -0.3537,
    pitch: 0.2605,
    headingDeg: 135,
    altitudeFt: 4400,
  },
  {
    id: 'mardum',
    name: 'Mardum (Shattered Abyss)',
    worldId: 'mardum',
    region: 'Mardum',
    zone: 'Shattered Abyss',
    yaw: 0.0,
    pitch: -0.15,
    headingDeg: 0,
    altitudeFt: 4000,
  },
  {
    id: 'argus',
    name: 'Argus (Krokuun / Antorus)',
    worldId: 'argus',
    region: 'Argus',
    zone: 'Krokuun',
    yaw: 0.24,
    pitch: -0.16,
    headingDeg: 310,
    altitudeFt: 4600,
  },
];

export const FLIGHT_CAMERA_MODES = [
  { id: 'chase', label: 'Chase' },
  { id: 'low', label: 'Cinematic Low' },
  { id: 'hero', label: 'Hero 3/4' },
  { id: 'nose', label: 'Cockpit' },
];

const FLYING_NAME_PATTERN = /\b(drake|dragon|gryphon|griffon|wind rider|wyvern|phoenix|serpent|proto-drake|hawk|hippogryph|bat|owl|raven|crow|eagle|parrot|sky|wing|flight|cloud|al'ar|mimiron|invincible|golem|carpet|rocket|shredder|disc|saucer|pterrordax|moth|bee|wasp|wrym|wyrm|faerie|celestial|starlight|stormtalon|dreadwing|netherwing|feldrake|vortex|tempest|spellwing|archmage|ash'adar|raptor|charger|horseman)\b/i;

// ── Pure Math, Physics & Animation Helpers (exported for unit tests) ────

const SINGLE_STERN_SHIPS = new Set([
  'the-fel-hammer',
  'micronax',
  'immortal-squadron-fighter',
  'legion-destroyer',
  'the-exodar',
  'tempest-keep',
]);

const TWIN_STERN_SHIPS = new Set([
  'the-vindicaar',
  'the-xenedar',
  'the-genedar',
  'the-skybreaker',
  'orgrims-hammer',
  'horde-zeppelin',
]);

const LIGHT_FIGHTER_SHIPS = new Set([
  'immortal-squadron-fighter',
  'micronax',
]);

const AIRSHIP_GUNSHIPS = new Set([
  'horde-zeppelin',
  'the-skybreaker',
  'orgrims-hammer',
]);

/**
 * Realistic world-space scale hierarchy & tight wide-FOV chase camera framing so
 * continents, coastlines, cities, and 3D cloud banks feel genuinely massive beneath the craft:
 * - Mounts: tiny & nimble (0.42 base span)
 * - Fighters / Recon: agile (0.50 base span)
 * - Airships / Gunships: medium (0.60 base span)
 * - Capital Dimensional Starships: majestic yet realistic (0.68 base span)
 */
export function getVehicleWorldScaleSpec(vehicle = {}) {
  const sf = Number(vehicle?.scaleFactor) || 1.0;
  if (vehicle?.kind === 'mount') {
    return {
      tier: 'mount',
      worldSpan: Number((0.42 * sf).toFixed(4)),
      chaseDist: 1.48,
      chaseHeight: 0.22,
      fov: 58,
    };
  }
  if (LIGHT_FIGHTER_SHIPS.has(vehicle?.id)) {
    return {
      tier: 'fighter',
      worldSpan: Number((0.50 * sf).toFixed(4)),
      chaseDist: 1.68,
      chaseHeight: 0.25,
      fov: 58,
    };
  }
  if (AIRSHIP_GUNSHIPS.has(vehicle?.id)) {
    return {
      tier: 'airship',
      worldSpan: Number((0.60 * sf).toFixed(4)),
      chaseDist: 1.98,
      chaseHeight: 0.30,
      fov: 58,
    };
  }
  return {
    tier: 'capital',
    worldSpan: Number((0.68 * sf).toFixed(4)),
    chaseDist: 2.22,
    chaseHeight: 0.33,
    fov: 58,
  };
}

/**
 * Couples the underlying Azeroth globe's bearing and oblique tilt 1:1 with the 3D chase camera's
 * orbit yaw & pitch (plus climb/dive pitch) so dragging orbits the camera around a steadily flying
 * ship, and looking up or climbing opens the horizon into Azeroth's sky.
 */
export function computeFlightCameraGlobePose({
  heading = 0,
  globeTilt = 0.92,
  camYaw = 0,
  orbitPitch = 0,
  pitchDeg = 0,
  mode = 'chase',
} = {}) {
  const pitchLift = clamp(Number(pitchDeg) || 0, -45, 45) * 0.0045;
  const lookUpRatio = clamp((-orbitPitch * 0.85) + Math.max(0, Number(pitchDeg) || 0) * 0.015, 0, 1);
  if (mode === 'nose') {
    return {
      bearing: normalizeYaw(heading),
      tilt: clamp(globeTilt + pitchLift, 0.12, 0.96),
      lookUpRatio: clamp(Math.max(0, Number(pitchDeg) || 0) * 0.022, 0, 1),
    };
  }
  return {
    bearing: normalizeYaw(heading - camYaw),
    tilt: clamp(globeTilt + pitchLift - orbitPitch * 0.68, 0.12, 0.96),
    lookUpRatio,
  };
}

/**
 * Deadzone + non-linear precision curve for Space-Sim-style mouse-aim steering.
 */
export function shapeFlightMouseAxis(value, deadzone = 0.055, exponent = 1.5) {
  const v = Number(value) || 0;
  const abs = Math.abs(v);
  if (abs <= deadzone) return 0;
  const normalized = clamp((abs - deadzone) / (1 - deadzone), 0, 1);
  return Math.sign(v) * Math.pow(normalized, exponent);
}

/**
 * Cleanly wraps a world-space cloud coordinate into [-span, span] without boundary jitter.
 */
export function wrapCloudCoord(value, span) {
  const doubleSpan = span * 2;
  if (doubleSpan <= 0) return 0;
  let wrapped = ((value + span) % doubleSpan + doubleSpan) % doubleSpan - span;
  if (Object.is(wrapped, -0)) wrapped = 0;
  return wrapped;
}

/**
 * Transforms a world-space horizontal delta (dx East, dz South) into the aircraft's heading frame
 * where -Z is directly ahead of the nose and +X is starboard. Exact every frame with zero drift.
 */
export function worldToHeadingFrame(dx, dz, headingRad) {
  const cosH = Math.cos(headingRad);
  const sinH = Math.sin(headingRad);
  return {
    x: dx * cosH + dz * sinH,
    z: -dx * sinH + dz * cosH,
  };
}

/**
 * Human-readable agility classification & normalized percentage for Hangar telemetry displays.
 */
export function getVehicleAgilityRating(turnRate = 1.0) {
  const tr = Number(turnRate) || 1.0;
  const pct = Math.round(clamp(((tr - 0.65) / (1.8 - 0.65)) * 100, 18, 100));
  if (tr >= 1.55) return { label: 'Interceptor', pct };
  if (tr >= 1.25) return { label: 'Agile', pct };
  if (tr >= 0.96) return { label: 'Balanced', pct };
  return { label: 'Capital', pct };
}

export const FLIGHT_CLOUD_LAYERS = [
  { id: 'low-mist', minAltFt: 1100, maxAltFt: 2500, clusters: 14, puffsPerCluster: 3, baseSize: 2.8, sizeJitter: 1.5, opacity: 0.36 },
  { id: 'mid-cumulus', minAltFt: 3600, maxAltFt: 6400, clusters: 22, puffsPerCluster: 3, baseSize: 4.4, sizeJitter: 2.4, opacity: 0.56 },
  { id: 'high-cirrus', minAltFt: 8400, maxAltFt: 12400, clusters: 12, puffsPerCluster: 2, baseSize: 5.8, sizeJitter: 2.8, opacity: 0.28 },
];

/**
 * Computes exact stern thruster nozzle positions anchored inside the normalized rear (+Z)
 * bounding box of a starship/airship. Returns `[]` for flying mounts (no jet bars/orbs!).
 */
export function getThrusterAnchorOffsets(vehicle, bounds = null) {
  if (!vehicle || vehicle.kind !== 'starship') return [];
  const spanZ = (Number.isFinite(bounds?.minZ) && Number.isFinite(bounds?.maxZ))
    ? Math.max(0.05, bounds.maxZ - bounds.minZ)
    : 1.2;
  const insetZ = Math.min(0.04, spanZ * 0.04);
  const sternZ = Number.isFinite(bounds?.maxZ) ? bounds.maxZ - insetZ : 0.56;
  const midY = (Number.isFinite(bounds?.minY) && Number.isFinite(bounds?.maxY))
    ? (bounds.minY + bounds.maxY) * 0.5 - (bounds.maxY - bounds.minY) * 0.04
    : -0.02;
  const spanX = (Number.isFinite(bounds?.minX) && Number.isFinite(bounds?.maxX))
    ? (bounds.maxX - bounds.minX)
    : 1.0;

  if (TWIN_STERN_SHIPS.has(vehicle.id)) {
    const halfSpread = clamp(spanX * 0.16, Math.min(0.14, spanX * 0.14), 0.24);
    return [
      [-halfSpread, midY, sternZ],
      [halfSpread, midY, sternZ],
    ];
  }
  if (SINGLE_STERN_SHIPS.has(vehicle.id) || vehicle.kind === 'starship') {
    return [[0, midY, sternZ]];
  }
  return [];
}

/**
 * Formats the single top-center HUD location subtitle without mislabeling offworld realms as Azeroth.
 */
export function formatFlightLocationLine(loc = {}) {
  const zone = String(loc.zone || '').trim();
  const region = String(loc.region || '').trim();
  const world = String(loc.world || '').trim();
  if (zone && region && zone.toLowerCase() !== region.toLowerCase()) {
    return `${zone} · ${region}`;
  }
  if (zone && world && zone.toLowerCase() !== world.toLowerCase()) {
    return `${zone} · ${world}`;
  }
  if (region && world && region.toLowerCase() !== world.toLowerCase()) {
    return `${region} · ${world}`;
  }
  return zone || region || world || 'The Great Sea';
}

export const MIN_ALTITUDE_FT = 120;
export const MAX_ALTITUDE_FT = 18000;
export const FLIGHT_PLANET_RADIUS = 240;

/**
 * Maps aircraft altitude (FT AGL) monotonically into unified 3D ship-centered world units
 * above the curved planet sphere (`R = FLIGHT_PLANET_RADIUS = 240`):
 * - 120 FT -> 2.40 units (exhilarating coastal/treetop skimming with full camera clearance)
 * - 2,400 FT -> 12.1 units (atmospheric cruise below/among cumulus decks)
 * - 18,000 FT -> 180.0 units (true orbital curvature framing Azeroth below the starship)
 */
export function altitudeToWorldHeight(altitudeFt) {
  const alt = Math.max(0, Number(altitudeFt) || 0);
  if (alt < MIN_ALTITUDE_FT) {
    return 2.4 * (alt / MIN_ALTITUDE_FT);
  }
  const aboveFloor = alt - MIN_ALTITUDE_FT;
  const norm = clamp(aboveFloor / (MAX_ALTITUDE_FT - MIN_ALTITUDE_FT), 0, 1);
  return 2.4 + aboveFloor * 0.0042 + Math.pow(norm, 2.4) * 102.5;
}

export const ORBITAL_REENTRY_START_ALT_FT = 15800;
export const ORBITAL_REENTRY_CRUISE_ALT_FT = 4800;
export const ORBITAL_REENTRY_DURATION_SEC = 2.4;
export const ORBITAL_REENTRY_INITIAL_PITCH_DEG = -18;

export const ORBITAL_ASCENT_CEILING_FT = 16800;
export const ORBITAL_ASCENT_MIN_PITCH_DEG = 10;
export const ORBITAL_ASCENT_TARGET_PITCH_DEG = 32;
export const ORBITAL_ASCENT_DURATION_SEC = 1.4;

export const CORE_ATLAS_FLIGHT_WORLDS = new Set(['azeroth', 'outland', 'draenor', 'mardum', 'argus']);

export const FLIGHT_WORLD_TO_SPACE_SYSTEM = Object.freeze({
  azeroth: 'azeroth-system',
  outland: 'outland-nether',
  draenor: 'draenor-system',
  argus: 'argus-system',
  mardum: 'mardum-front',
});

export function resolveSpaceSystemForBody(bodyId) {
  const clean = String(bodyId || '').trim().toLowerCase();
  if (!clean) return 'azeroth-system';
  if (FLIGHT_WORLD_TO_SPACE_SYSTEM[clean]) return FLIGHT_WORLD_TO_SPACE_SYSTEM[clean];
  const body = getCosmosBodyById(clean);
  if (body?.systemId) return body.systemId;
  return 'azeroth-system';
}

const FLIGHT_SHIP_ID_ALIASES = Object.freeze({
  vindicaar: 'the-vindicaar',
  'fel-hammer': 'the-fel-hammer',
  xenedar: 'the-xenedar',
  exodar: 'the-exodar',
  genedar: 'the-genedar',
  skybreaker: 'the-skybreaker',
  'orgrim-hammer': 'orgrims-hammer',
  'orgrims-hammer-gunship': 'orgrims-hammer',
  'skybreaker-gunship': 'the-skybreaker',
  interceptor: 'immortal-squadron-fighter',
});

/**
 * Resolves a ship or mount by canonical ID (or common alias) for seamless
 * orbital re-entry handoff from `/space/`, falling back cleanly to the primary
 * orbital-capable starship when unknown.
 */
export function resolveFlightVehicleById(shipId, { preferSpaceCapable = true } = {}) {
  const raw = String(shipId || '').trim().toLowerCase();
  const normalized = FLIGHT_SHIP_ID_ALIASES[raw] || raw;
  if (normalized) {
    const starship = FLIGHT_STARSHIPS.find(s => s.id === normalized);
    if (starship) return starship;
    const mount = FLIGHT_HERO_MOUNTS.find(m => m.id === normalized);
    if (mount) return mount;
  }
  if (preferSpaceCapable) {
    return FLIGHT_STARSHIPS.find(s => s.spaceCapable) || FLIGHT_STARSHIPS[0];
  }
  return FLIGHT_STARSHIPS[0];
}

/**
 * Returns true when an orbital-capable starship crosses the upper stratosphere
 * Karman line pitching skyward under active thrust/boost.
 */
export function shouldTriggerOrbitalAscent(physicsState, vehicle) {
  if (!vehicle?.spaceCapable || !physicsState) return false;
  const altFt = Number(physicsState.altitudeFt) || 0;
  const pitchDeg = Number(physicsState.pitchDeg) || 0;
  const throttle = Number(physicsState.throttle) || 0;
  const boosting = Boolean(physicsState.boosting);
  return altFt >= ORBITAL_ASCENT_CEILING_FT && pitchDeg > ORBITAL_ASCENT_MIN_PITCH_DEG && (boosting || throttle >= 0.40);
}

export function normalizeHeadingDeg(deg) {
  let d = ((Number(deg) || 0) % 360 + 360) % 360;
  if (Math.abs(d - 360) < 1e-6 || Object.is(d, -0)) d = 0;
  return d;
}

export function altitudeToGlobeScale(altitudeFt) {
  const alt = clamp(Number(altitudeFt) || 1800, MIN_ALTITUDE_FT, MAX_ALTITUDE_FT);
  // Smooth log curve: 120ft -> 45.0 (rooftop/treetop skimming), 1600ft -> 12.5, 18000ft -> 1.45 (orbital curvature)
  const norm = Math.log(alt / MIN_ALTITUDE_FT) / Math.log(MAX_ALTITUDE_FT / MIN_ALTITUDE_FT);
  return clamp(45.0 * Math.pow(1.45 / 45.0, norm), 1.4, 46.0);
}

export function altitudeToGlobeTilt(altitudeFt) {
  const alt = clamp(Number(altitudeFt) || 1800, MIN_ALTITUDE_FT, MAX_ALTITUDE_FT);
  // Sweeping horizon oblique tilt at low/mid altitude (0.96 rad), flattening gently toward orbit (0.62 rad)
  if (alt <= 5500) return lerp(0.96, 0.92, (alt - MIN_ALTITUDE_FT) / (5500 - MIN_ALTITUDE_FT));
  return lerp(0.92, 0.62, (alt - 5500) / (MAX_ALTITUDE_FT - 5500));
}

export function createFlightPhysicsState(options = {}) {
  const headingDeg = normalizeHeadingDeg(options.headingDeg ?? 0);
  const throttle = clamp(options.throttle ?? 0.52, 0, 1);
  const maxSpeedKts = Number(options.maxSpeedKts) || 480;
  const cruiseSpeedKts = Number(options.cruiseSpeedKts) || 260;
  return {
    yaw: Number.isFinite(options.yaw) ? normalizeYaw(options.yaw) : 1.1162,
    pitch: Number.isFinite(options.pitch) ? clamp(options.pitch, -1.32, 1.32) : -0.4702,
    heading: headingDeg * DEG_TO_RAD,
    headingDeg,
    throttle,
    speedKts: options.speedKts ?? cruiseSpeedKts * throttle,
    altitudeFt: clamp(options.altitudeFt ?? 1800, MIN_ALTITUDE_FT, MAX_ALTITUDE_FT),
    pitchDeg: 0,
    rollDeg: 0,
    verticalSpeedFpm: 0,
    boostFuel: 1,
    boosting: false,
    boostIntensity: 0,
    flightTime: 0,
    wingPhase: 0,
    cloudWorldX: 0,
    cloudWorldZ: 0,
    maxSpeedKts,
    cruiseSpeedKts,
  };
}

/**
 * Steps aircraft/mount flight physics deterministically over `dt` seconds.
 * Features frame-rate-independent exponential damping, weight-differentiated bank-to-turn inertia,
 * honest 1:1 vertical speed with rock-solid level altitude hold, dive/climb energy management,
 * hover-turn authority, and ground/orbital boundary cushions.
 * Mutates and returns `state` so it can run allocation-free at 60fps.
 */
export function stepFlightPhysics(state, input = {}, dtRaw = 1 / 60, vehicle = {}) {
  const dt = clamp(Number(dtRaw) || 0, 0, 0.1);
  if (dt <= 0) return state;

  const cruiseKts = Number(vehicle.cruiseSpeedKts) || state.cruiseSpeedKts || 260;
  const maxKts = Number(vehicle.maxSpeedKts) || state.maxSpeedKts || 480;
  const baseTurnRate = Number(vehicle.turnRate) || 1.3;

  const throttleDelta = (Number(input.throttleUp) || 0) - (Number(input.throttleDown) || 0);
  if (typeof input.directThrottle === 'number' && Number.isFinite(input.directThrottle)) {
    state.throttle = clamp(input.directThrottle, 0, 1);
  } else if (throttleDelta !== 0) {
    state.throttle = clamp(state.throttle + throttleDelta * 0.56 * dt, 0, 1);
  }

  // Boost / Surge management with smooth ramp intensity for camera/plume/audio polish
  const wantsBoost = Boolean(input.boost) && state.throttle > 0.08;
  if (wantsBoost && state.boostFuel > 0.02) {
    state.boosting = true;
    state.boostFuel = clamp(state.boostFuel - 0.34 * dt, 0, 1);
  } else {
    state.boosting = false;
    state.boostFuel = clamp(state.boostFuel + 0.18 * dt, 0, 1);
  }
  state.boostIntensity = expLerp(state.boostIntensity || 0, state.boosting ? 1 : 0, 6.5, dt);

  // Climb / Dive pitch control (+-38 deg) with soft ground-proximity auto-flare & clean auto-level
  const climbInput = clamp((Number(input.climb) || 0) - (Number(input.descend) || 0), -1, 1);
  const floorFlare = climbInput < 0 && state.altitudeFt < 240
    ? clamp((state.altitudeFt - MIN_ALTITUDE_FT) / 120, 0.12, 1)
    : 1;
  const targetPitchDeg = climbInput * 38 * floorFlare;
  state.pitchDeg = expLerp(state.pitchDeg, targetPitchDeg, climbInput !== 0 ? 8.5 : 7.8, dt);
  if (climbInput === 0 && Math.abs(state.pitchDeg) < 0.06) state.pitchDeg = 0;

  // Weight-differentiated bank-to-turn inertia (+-38 deg capitals .. +-48 deg interceptors/mounts)
  const steerInput = clamp((Number(input.steerRight) || 0) - (Number(input.steerLeft) || 0), -1, 1);
  const maxBankDeg = vehicle.kind === 'mount'
    ? 46
    : baseTurnRate < 1.0
      ? 38
      : baseTurnRate >= 1.4
        ? 48
        : 45;
  const kRollIn = baseTurnRate < 1.0 ? 4.8 : baseTurnRate >= 1.4 ? 8.2 : 6.5;
  const kRollOut = baseTurnRate < 1.0 ? 3.8 : baseTurnRate >= 1.4 ? 6.4 : 5.0;
  const hoverFactor = clamp(1 - state.speedKts / 65, 0, 1);
  const speedBankScale = lerp(0.54 + 0.46 * clamp(state.speedKts / cruiseKts, 0.25, 1), 0.28, hoverFactor);
  const targetRollDeg = steerInput * maxBankDeg * speedBankScale;
  state.rollDeg = expLerp(state.rollDeg, targetRollDeg, steerInput !== 0 ? kRollIn : kRollOut, dt);
  if (steerInput === 0 && Math.abs(state.rollDeg) < 0.06) state.rollDeg = 0;

  // Energy management: dives build speed, climbs trade speed unless boosting, hard banks add induced drag,
  // and deceleration coasts more gently than acceleration so dive energy carries through pull-ups.
  const bankFactor = clamp(state.rollDeg / maxBankDeg, -1, 1);
  const diveBonusKts = state.pitchDeg < -3 ? (-state.pitchDeg - 3) * 5.2 : 0;
  const climbPenaltyKts = !state.boosting && state.pitchDeg > 4 ? (state.pitchDeg - 4) * 3.0 : 0;
  const turnDragKts = bankFactor * bankFactor * (cruiseKts * 0.12);
  const boostBonusKts = state.boosting ? (maxKts - cruiseKts) * 0.95 : 0;
  const targetSpeedKts = clamp(
    state.throttle * cruiseKts * 1.25 + boostBonusKts + diveBonusKts - climbPenaltyKts - turnDragKts,
    0,
    maxKts * 1.15,
  );
  const accelRate = state.boosting ? 4.8 : (targetSpeedKts > state.speedKts ? 2.4 : 1.5);
  state.speedKts = expLerp(state.speedKts, targetSpeedKts, accelRate, dt);

  // Coordinated bank-to-turn + hover-yaw turn authority at low/zero throttle
  const forwardTurnAuthority = 0.50 + 0.50 * clamp(state.speedKts / Math.max(120, cruiseKts), 0, 1.2);
  const bankTurnSpeed = bankFactor * baseTurnRate * forwardTurnAuthority * 1.16;
  const hoverYawSpeed = steerInput * baseTurnRate * 0.62 * hoverFactor;
  const turnSpeed = lerp(bankTurnSpeed, hoverYawSpeed, hoverFactor * 0.75);
  state.heading = normalizeYaw(state.heading + turnSpeed * dt);
  state.headingDeg = normalizeHeadingDeg(state.heading * RAD_TO_DEG);

  // Honest 1:1 vertical-speed integration (FT/M -> FT/s) with rock-solid level altitude hold
  // plus soft ground-proximity (120..420 FT) & orbital ceiling (16,500..18,000 FT) cushions.
  const isLevelHold = climbInput === 0 && Math.abs(state.pitchDeg) < 0.35;
  let targetVsi = isLevelHold
    ? 0
    : clamp(
        (state.pitchDeg / 34) * (2400 + state.speedKts * 12.5) + (state.boosting && climbInput > 0 ? 3600 : 0),
        -9500,
        state.boosting ? 11500 : 9500,
      );
  if (targetVsi < 0 && state.altitudeFt < 420) {
    targetVsi *= clamp((state.altitudeFt - MIN_ALTITUDE_FT) / 300, 0.08, 1);
  } else if (targetVsi > 0 && state.altitudeFt > 16500) {
    targetVsi *= clamp((MAX_ALTITUDE_FT - state.altitudeFt) / 1500, 0.08, 1);
  }
  state.verticalSpeedFpm = expLerp(state.verticalSpeedFpm || 0, targetVsi, isLevelHold ? 14.0 : 10.5, dt);
  if (isLevelHold && Math.abs(state.verticalSpeedFpm) < 4) state.verticalSpeedFpm = 0;
  state.altitudeFt = clamp(state.altitudeFt + (state.verticalSpeedFpm / 60) * dt, MIN_ALTITUDE_FT, MAX_ALTITUDE_FT);

  // Move across the active world in the direction of `state.heading`.
  // Low-altitude skimming feels swift and visceral; high orbital flight feels stately & majestic.
  const scale = altitudeToGlobeScale(state.altitudeFt);
  const projection = vehicle.worldProjection || state.worldProjection || 'sphere';
  const altNorm = Math.log(state.altitudeFt / MIN_ALTITUDE_FT) / Math.log(MAX_ALTITUDE_FT / MIN_ALTITUDE_FT);
  const orbitalT = clamp((altNorm - 0.55) / 0.45, 0, 1);
  const orbitalMajesty = lerp(1.0, 0.38, orbitalT * orbitalT * (3 - 2 * orbitalT));
  const groundAngularSpeed = (state.speedKts / 3400) * (1.42 / Math.pow(scale, 0.58)) * orbitalMajesty;
  const ds = groundAngularSpeed * dt;
  if (ds > 0) {
    if (projection === 'plane') {
      const planeStep = ds * 1.55;
      state.pitch = clamp(state.pitch + Math.cos(state.heading) * planeStep, -0.95, 0.95);
      state.yaw = clamp(state.yaw + Math.sin(state.heading) * planeStep, -0.95, 0.95);
    } else if (projection === 'argus') {
      const argusStep = ds * 1.2;
      state.pitch = clamp(state.pitch + Math.cos(state.heading) * argusStep, -0.70, 0.70);
      state.yaw = clamp(state.yaw + Math.sin(state.heading) * argusStep, -0.80, 0.80);
    } else {
      const dLat = Math.cos(state.heading) * ds;
      const cosLat = Math.max(0.24, Math.cos(state.pitch));
      const dLon = (Math.sin(state.heading) * ds) / cosLat;
      state.pitch = clamp(state.pitch + dLat, -1.30, 1.30);
      state.yaw = normalizeYaw(state.yaw + dLon);
    }
  }

  state.flightTime += dt;
  const speedRatio = clamp(state.speedKts / Math.max(100, cruiseKts), 0, 1.8);
  // Match cloud horizontal advection smoothly to true world speed over the planet sphere
  const worldSpeed = Math.max(0.35, groundAngularSpeed * FLIGHT_PLANET_RADIUS);
  const cloudTravel = worldSpeed * dt;
  state.cloudWorldX = (state.cloudWorldX || 0) + Math.sin(state.heading) * cloudTravel;
  state.cloudWorldZ = (state.cloudWorldZ || 0) - Math.cos(state.heading) * cloudTravel;
  const isHovering = speedRatio < 0.14;
  const isDiving = state.pitchDeg < -10 && !state.boosting;
  const timeScale = computeAnimationTimeScale({
    speedRatio,
    pitchDeg: state.pitchDeg,
    isHovering,
    isBoosting: state.boosting,
    isDiving,
  });
  state.wingPhase += dt * (isHovering ? 3.8 : 5.4) * timeScale;

  return state;
}

const DISALLOWED_FLIGHT_CLIP = /(attack|bite|claw|spell|cast|roar|death|die|dead|wound|hit|stun|emote)/i;

/**
 * Selects the best glTF AnimationClip name for a flying mount or vehicle given motion state.
 * Priority: FlyForward / FlyFast when moving, FlyStand when hovering, graceful fallback to Run / Ready / Stand.
 * Never selects combat/Attack/Death clips (even when Shift-boosting!).
 */
export function selectFlightAnimationClip(clipNames = [], motion = {}) {
  if (!Array.isArray(clipNames) || !clipNames.length) return null;
  const byLower = new Map();
  for (const name of clipNames) {
    if (typeof name === 'string' && name.trim()) {
      const trimmed = name.trim();
      const key = trimmed.toLowerCase();
      if (DISALLOWED_FLIGHT_CLIP.test(key)) continue;
      if (!byLower.has(key)) byLower.set(key, name);
    }
  }
  if (!byLower.size) return null;

  const isHovering = Boolean(motion.isHovering) || ((Number(motion.speedRatio) || 0) < 0.14 && !motion.isBoosting);
  const isBoosting = Boolean(motion.isBoosting);

  const priority = isHovering
    ? ['flystand', 'flyidle', 'flyhover', 'hover', 'flyforward', 'fly', 'stand', 'idle', 'ready']
    : isBoosting
      ? ['flyfast', 'flysprint', 'flyforward', 'flyrun', 'fly', 'flight', 'flystand', 'run', 'sprint', 'ready', 'stand', 'idle']
      : ['flyforward', 'fly', 'flight', 'flyfast', 'flyrun', 'flystand', 'flyidle', 'run', 'walk', 'ready', 'stand', 'idle'];

  for (const candidate of priority) {
    if (byLower.has(candidate)) return byLower.get(candidate);
  }
  // Substring match pass (e.g. "Mount_FlyForward_01" or "Fly_Stand")
  for (const candidate of priority) {
    for (const [lower, original] of byLower) {
      if (lower.includes(candidate)) return original;
    }
  }
  return byLower.values().next().value || null;
}

/**
 * Computes AnimationMixer playback speed (`timeScale`) from airspeed, climb pitch, boost, and dive glide.
 * Targets: 1.0x hover, ~1.35x cruise, 1.85x boost, 0.25x dive glide.
 */
export function computeAnimationTimeScale(motion = {}) {
  const speedRatio = clamp(Number(motion.speedRatio) || 0, 0, 2);
  const pitchDeg = Number(motion.pitchDeg) || 0;
  const isHovering = Boolean(motion.isHovering) || (speedRatio < 0.14 && !motion.isBoosting);
  const isBoosting = Boolean(motion.isBoosting);
  const isDiving = Boolean(motion.isDiving) || (pitchDeg < -10 && !isBoosting && !isHovering);

  if (isBoosting) return 1.85;
  if (isDiving) return 0.25;
  if (isHovering) return 1.0;

  // Cruise range: ~1.12 at slow forward up to 1.35 at standard cruise (speedRatio ~1.0), plus climb effort
  const cruiseBase = 1.05 + clamp(speedRatio, 0, 1.25) * 0.30;
  const climbEffort = pitchDeg > 6 ? clamp((pitchDeg - 6) / 26, 0, 1) * 0.24 : 0;
  return Number(clamp(cruiseBase + climbEffort, 0.25, 1.9).toFixed(3));
}

/**
 * Resolves ordered candidate GLB URLs for a vehicle, preferring any local flight-animated GLB
 * from `src/flight-models-manifest.js` when available, then falling back to R2 showcase/CDI GLBs.
 */
export function resolveVehicleModelUrls(vehicle, localManifest = FLIGHT_MODELS_MANIFEST) {
  const urls = [];
  const pushUnique = u => {
    if (typeof u === 'string' && u.trim() && !urls.includes(u.trim())) {
      urls.push(u.trim());
    }
  };

  if (vehicle?.localUrl) pushUnique(vehicle.localUrl);

  if (localManifest && vehicle) {
    const manifestEntries = localManifest.FLIGHT_MODELS_MANIFEST || localManifest.flightModels || localManifest.models || localManifest.default || localManifest;
    const key = vehicle.flightManifestKey || vehicle.id;
    const entry = manifestEntries?.[key] || manifestEntries?.[vehicle.id] || manifestEntries?.[`mount-${vehicle.id}`];
    if (typeof entry === 'string') {
      pushUnique(entry);
    } else if (entry && typeof entry === 'object') {
      if (entry.localUrl) pushUnique(entry.localUrl);
      if (entry.url) pushUnique(entry.url);
      if (entry.file) {
        pushUnique(entry.file.startsWith('/') || /^https?:\/\//i.test(entry.file) ? entry.file : `/src/models/${entry.file}`);
      }
    }
  }

  if (Array.isArray(vehicle?.urls)) {
    for (const u of vehicle.urls) pushUnique(u);
  }
  if (vehicle?.showcaseSlug && showcase3DManifest[vehicle.showcaseSlug]?.file) {
    pushUnique(`${SHOWCASE_3D_BASE_URL}/${showcase3DManifest[vehicle.showcaseSlug].file}`);
  }
  if (vehicle?.cdiId) {
    pushUnique(`${SHOWCASE_3D_BASE_URL}/catalog/cdi/${vehicle.cdiId}.glb`);
  }
  return urls;
}

/**
 * Filters and ranks catalog mounts for the Flight Hangar live search bar,
 * prioritizing winged / flying mounts when no query is entered.
 */
export function filterFlyingCatalogMounts(entries = [], query = '', limit = 36) {
  const list = Array.isArray(entries)
    ? entries
    : (entries && typeof entries === 'object' ? Object.entries(entries).map(([id, v]) => ({ id, ...v })) : []);
  const q = String(query || '').trim().toLowerCase();
  const seenNames = new Set();
  const matches = [];

  for (const item of list) {
    if (!item?.name || !item?.file) continue;
    const nameLower = item.name.toLowerCase();
    const isFlying = FLYING_NAME_PATTERN.test(item.name);
    if (!q && !isFlying) continue;
    if (q && !nameLower.includes(q) && !String(item.expansion || '').toLowerCase().includes(q) && !String(item.subtitle || '').toLowerCase().includes(q)) {
      continue;
    }
    if (seenNames.has(nameLower)) continue;
    seenNames.add(nameLower);
    const score = (q && nameLower.startsWith(q) ? 4 : 0) + (isFlying ? 2 : 0);
    matches.push({ item, score });
  }

  matches.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
  return matches.slice(0, limit).map(({ item }) => ({
    id: item.id || `mount-${item.cdiId || item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: item.name,
    kind: 'mount',
    classLabel: item.subtitle || 'Flying Mount',
    blurb: item.expansion ? `${item.expansion.replace(/-/g, ' ')} catalog mount` : 'Azeroth catalog mount',
    cdiId: item.cdiId,
    urls: [/^https?:\/\//i.test(item.file) ? item.file : `${SHOWCASE_3D_BASE_URL}/${String(item.file).replace(/^\/+/, '')}`],
    lighting: 'gold',
    accent: '#ddd0ff',
    thrustColor: '#c9a6ff',
    spaceCapable: false,
    cruiseSpeedKts: 265,
    maxSpeedKts: 480,
    turnRate: 1.5,
    scaleFactor: 1.0,
    modelYawOffset: Math.PI,
    wingtipOffsets: [[-1.0, 0.2, 0.0], [1.0, 0.2, 0.0]],
  }));
}

// ── Lazy Loaders (Three.js + Optional Local Flight Models Manifest + Mounts JSON) ──

let threePromise = null;
async function loadThreeEngine() {
  if (threePromise) return threePromise;
  threePromise = import('/src/vendor/space-3d-engine.min.js')
    .catch(() => import('/src/vendor/boss-3d-engine.min.js'))
    .catch(err => {
      threePromise = null;
      throw err;
    });
  return threePromise;
}

let flightManifestPromise = null;
async function loadLocalFlightManifest() {
  if (flightManifestPromise) return flightManifestPromise;
  const manifestPath = './flight-models-manifest.js';
  flightManifestPromise = import(manifestPath).catch(() => null);
  return flightManifestPromise;
}

let remoteMountsCatalogPromise = null;
async function loadRemoteMountsCatalog() {
  if (remoteMountsCatalogPromise) return remoteMountsCatalogPromise;
  if (typeof fetch !== 'function') return CURATED_FLYING_MOUNTS_FALLBACK;
  remoteMountsCatalogPromise = fetch(CATALOG_MOUNTS_URL, { mode: 'cors' })
    .then(res => (res.ok ? res.json() : null))
    .then(data => {
      if (data?.entries && typeof data.entries === 'object') {
        return Object.entries(data.entries).map(([id, v]) => ({ id, ...v }));
      }
      return CURATED_FLYING_MOUNTS_FALLBACK;
    })
    .catch(() => CURATED_FLYING_MOUNTS_FALLBACK);
  return remoteMountsCatalogPromise;
}

// ── Procedural Web Audio Flight Synthesizer ─────────────────────────────

function createFlightAudio() {
  let ctx = null;
  let masterGain = null;
  let windFilter = null;
  let windGain = null;
  let engineOsc = null;
  let engineSubOsc = null;
  let engineGain = null;
  let wingGain = null;
  let muted = false;
  let initialized = false;

  function init() {
    if (initialized || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.28;
      masterGain.connect(ctx.destination);

      // Filtered white noise for rushing high-altitude wind
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 0.85;

      windGain = ctx.createGain();
      windGain.gain.value = 0.04;
      whiteNoise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(masterGain);

      // Wingbeat low-pass filtered whoosh branch
      const wingFilter = ctx.createBiquadFilter();
      wingFilter.type = 'lowpass';
      wingFilter.frequency.value = 210;
      wingGain = ctx.createGain();
      wingGain.gain.value = 0.0;
      whiteNoise.connect(wingFilter);
      wingFilter.connect(wingGain);
      wingGain.connect(masterGain);

      // Starship engine harmonic hum
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'triangle';
      engineOsc.frequency.value = 78;
      engineSubOsc = ctx.createOscillator();
      engineSubOsc.type = 'sine';
      engineSubOsc.frequency.value = 39;

      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 240;

      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;

      engineOsc.connect(engineFilter);
      engineSubOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(masterGain);

      whiteNoise.start();
      engineOsc.start();
      engineSubOsc.start();
      initialized = true;
    } catch {
      ctx = null;
    }
  }

  function update({ speedRatio = 0, isMount = false, boosting = false, wingPhase = 0 }) {
    if (!initialized || !ctx || muted) return;
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') return;
    const now = ctx.currentTime;
    const spd = clamp(speedRatio, 0, 1.8);
    windFilter.frequency.setTargetAtTime(240 + spd * 640 + (boosting ? 420 : 0), now, 0.08);
    windGain.gain.setTargetAtTime(0.025 + spd * 0.14 + (boosting ? 0.09 : 0), now, 0.08);

    if (isMount) {
      engineGain.gain.setTargetAtTime(0.0, now, 0.12);
      const pulse = Math.max(0, Math.sin(wingPhase)) ** 2;
      wingGain.gain.setTargetAtTime(pulse * (0.12 + spd * 0.08), now, 0.04);
    } else {
      wingGain.gain.setTargetAtTime(0.0, now, 0.1);
      engineOsc.frequency.setTargetAtTime(68 + spd * 62 + (boosting ? 48 : 0), now, 0.09);
      engineSubOsc.frequency.setTargetAtTime(34 + spd * 31 + (boosting ? 24 : 0), now, 0.09);
      engineGain.gain.setTargetAtTime(0.06 + spd * 0.09 + (boosting ? 0.06 : 0), now, 0.08);
    }
  }

  function resume() {
    if (!initialized) init();
    if (ctx?.state === 'suspended' || ctx?.state === 'interrupted') {
      ctx.resume().catch(() => {});
    }
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.28, ctx.currentTime, 0.06);
    }
    if (!muted) resume();
  }

  function isMuted() {
    return muted;
  }

  function playReentry() {
    resume();
    if (!initialized || !ctx || !masterGain || muted) return;
    try {
      const now = ctx.currentTime;
      const dur = ORBITAL_REENTRY_DURATION_SEC;

      // Fiery thermal plasma roar: deep low-pass resonant rumble sweeping down
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + dur * 0.85);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + dur);
      filter.Q.value = 2.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.05);

      // High-altitude cloud-break rush (swept bandpass noise)
      const bufLen = Math.floor(ctx.sampleRate * dur);
      const nBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const ch = nBuf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) ch[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = nBuf;

      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(1350, now);
      nFilter.frequency.exponentialRampToValueAtTime(340, now + dur);
      nFilter.Q.value = 1.1;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.28, now + 0.18);
      nGain.gain.linearRampToValueAtTime(0.18, now + dur * 0.55);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(masterGain);
      noise.start(now);
      noise.stop(now + dur + 0.05);
    } catch { /* ignore Web Audio gesture restrictions */ }
  }

  function playOrbitalAscent() {
    resume();
    if (!initialized || !ctx || !masterGain || muted) return;
    try {
      const now = ctx.currentTime;
      const dur = ORBITAL_ASCENT_DURATION_SEC;

      // Distinct rising harmonic gravity-break thrust (dual crystal-harmonic sweep)
      const oscA = ctx.createOscillator();
      oscA.type = 'triangle';
      oscA.frequency.setValueAtTime(124, now);
      oscA.frequency.exponentialRampToValueAtTime(496, now + dur);

      const oscB = ctx.createOscillator();
      oscB.type = 'sine';
      oscB.frequency.setValueAtTime(186, now);
      oscB.frequency.exponentialRampToValueAtTime(744, now + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.22);
      gain.gain.linearRampToValueAtTime(0.28, now + dur * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.04);

      oscA.connect(gain);
      oscB.connect(gain);
      gain.connect(masterGain);
      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + dur + 0.06);
      oscB.stop(now + dur + 0.06);

      // Mach / Gravity-Break sonic ring chime at t + 0.30s
      const ringAt = now + 0.30;
      const ringOsc = ctx.createOscillator();
      ringOsc.type = 'sine';
      ringOsc.frequency.setValueAtTime(660, ringAt);
      ringOsc.frequency.exponentialRampToValueAtTime(1320, ringAt + 0.55);

      const ringGain = ctx.createGain();
      ringGain.gain.setValueAtTime(0.001, ringAt);
      ringGain.gain.linearRampToValueAtTime(0.18, ringAt + 0.06);
      ringGain.gain.exponentialRampToValueAtTime(0.001, ringAt + 0.78);

      ringOsc.connect(ringGain);
      ringGain.connect(masterGain);
      ringOsc.start(ringAt);
      ringOsc.stop(ringAt + 0.82);
    } catch { /* ignore Web Audio gesture restrictions */ }
  }

  function dispose() {
    if (ctx) {
      try {
        ctx.close();
      } catch { /* ignore */ }
    }
    ctx = null;
    initialized = false;
  }

  return { init, resume, update, setMuted, isMuted, playReentry, playOrbitalAscent, dispose };
}

// ── DOM Helper ──────────────────────────────────────────────────────────

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function cardinalLabel(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(normalizeHeadingDeg(deg) / 45) % 8];
}

// ── Main Azeroth Flight Simulator Factory ───────────────────────────────

export function createAzerothFlightSim({
  globe,
  hostElement,
  onSelectWorld,
  onLaunchSpaceSim,
  onActiveChange,
} = {}) {
  const doc = hostElement?.ownerDocument || document;
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  let active = false;
  let launchId = 0;
  let resetControls = () => {};
  let hangarOpen = false;
  let activeTab = 'starships';
  let shipFilter = 'all';
  let selectedVehicle = FLIGHT_STARSHIPS[0];
  let selectedStartId = 'current';
  let userPickedStart = false;
  let cameraModeIndex = 0;
  let savedGlobeView = null;
  let savedBasemap = null;
  let localFlightManifest = FLIGHT_MODELS_MANIFEST;
  let remoteCatalogEntries = null;
  let mountSearchQuery = '';
  let searchDebounce = null;
  const isTouchDevice = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);

  let physics = createFlightPhysicsState();
  const keys = new Set();
  const touchInput = { steerX: 0, climbY: 0, directThrottle: null, boost: false, climbBtn: false, descendBtn: false };
  const mouseAim = {
    enabled: false,
    x: 0,
    y: 0,
    active: false,
    keyboardLockUntil: 0,
    needsFreshMove: false,
    anchorX: 0,
    anchorY: 0,
  };
  const orbitOffset = {
    yaw: 0,
    pitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    dragging: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    idleTime: 0,
    recentering: false,
  };
  const chaseCam = {
    yawLag: 0,
    pitchLag: 0,
    rollLag: 0,
    lookUpRatio: 0,
    pos: null,
    look: null,
    up: null,
    snapped: false,
    unified3D: false,
  };
  const transitionFx = {
    mode: 'none', // 'none' | 'reentry' | 'ascent' | 'warp-handoff'
    elapsed: 0,
    duration: 0,
    startAltFt: 0,
    startPitchDeg: 0,
    startRollDeg: 0,
    startSpeedKts: 0,
    bodyId: '',
    systemId: '',
    navigated: false,
    karmanWarned: false,
  };

  // Three.js scene state
  let THREE = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let sunKeyLight = null;
  let flightViewProjMat = null;
  let flightInvViewProjMat = null;
  let lastViewportW = 0;
  let lastViewportH = 0;
  let vehiclePivot = null;
  let currentModelRoot = null;
  let currentModelBounds = null;
  let mixer = null;
  let clips = [];
  let activeAction = null;
  let activeClipName = null;
  let windParticles = null;
  let cloudField = null;
  let skyStars = null;
  let cloudPuffTexture = null;
  let contrailGroup = null;
  let thrusterGlows = [];
  let loadToken = 0;
  let rafId = null;
  let lastFrameTs = 0;
  let lastLocationPoll = 0;
  let currentLocation = { region: 'Eastern Kingdoms', zone: 'Elwynn Forest' };
  let activeCosmicBody = null;
  let cosmicWorldRig = null;
  let cosmicTexLoader = null;
  let cosmicLoadToken = 0;
  let bootVeilCleared = false;
  let resizeObserver = null;

  // Live 3D Hangar Bay preview turntable state
  const hangarPreview = {
    canvas: null,
    stageEl: null,
    loadingEl: null,
    renderer: null,
    scene: null,
    camera: null,
    pivot: null,
    modelRoot: null,
    thrusterGroup: null,
    accentLight: null,
    rimLight: null,
    mixer: null,
    rafId: null,
    lastTs: 0,
    loadToken: 0,
    loadedId: null,
    loadingId: null,
    yaw: 0.62,
    pitch: 0.14,
    targetYaw: 0.62,
    targetPitch: 0.14,
    dist: 3.1,
    targetDist: 3.1,
    autoSpin: !reducedMotion,
    dragging: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    resizeObserver: null,
  };

  const audio = createFlightAudio();

  // ── UI Elements (created lazily on first open) ────────────────────────
  let overlayRoot = null;
  let canvasEl = null;
  let hudEl = null;
  let hangarDialog = null;
  let statusBannerEl = null;
  let compassStripEl = null;
  let headingReadoutEl = null;
  let speedReadoutEl = null;
  let throttleFillEl = null;
  let throttleLabelEl = null;
  let boostFillEl = null;
  let altReadoutEl = null;
  let vsiReadoutEl = null;
  let pitchBarEl = null;
  let locationLineEl = null;
  let atmoGlowEl = null;
  let vehiclePillNameEl = null;
  let cameraBtnEl = null;
  let steerModeBtnEl = null;
  let soundBtnEl = null;
  let basemapBtnEl = null;
  let ascendBtnEl = null;
  let loadingPillEl = null;
  let controlsHintEl = null;
  let aimReticleEl = null;
  let aimTetherEl = null;
  let transitionFxEl = null;
  let transitionCalloutEl = null;
  let thrusterCones = [];
  let exhaustParticles = null;
  let softExhaustTexture = null;
  let cleanups = [];

  function listen(target, type, handler, options) {
    if (!target) return;
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  }

  // ── Live 3D Observatory Hangar Bay Turntable Stage ────────────────────
  function clearHangarPreviewModel() {
    if (hangarPreview.mixer) {
      hangarPreview.mixer.stopAllAction();
      hangarPreview.mixer = null;
    }
    if (hangarPreview.thrusterGroup && hangarPreview.pivot) {
      hangarPreview.pivot.remove(hangarPreview.thrusterGroup);
      hangarPreview.thrusterGroup.traverse?.(obj => {
        obj.geometry?.dispose?.();
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        mats.forEach(m => m.dispose?.());
      });
      hangarPreview.thrusterGroup = null;
    }
    if (hangarPreview.modelRoot && hangarPreview.pivot) {
      hangarPreview.pivot.remove(hangarPreview.modelRoot);
      hangarPreview.modelRoot.traverse?.(obj => {
        obj.geometry?.dispose?.();
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        mats.forEach(m => {
          m.map?.dispose?.();
          m.dispose?.();
        });
      });
      hangarPreview.modelRoot = null;
    }
  }

  function resizeHangarPreview() {
    if (!hangarPreview.renderer || !hangarPreview.camera || !hangarPreview.stageEl) return;
    const w = Math.max(1, hangarPreview.stageEl.clientWidth || 560);
    const h = Math.max(1, hangarPreview.stageEl.clientHeight || 420);
    hangarPreview.camera.aspect = w / h;
    hangarPreview.camera.updateProjectionMatrix();
    hangarPreview.renderer.setSize(w, h, false);
  }

  async function ensureHangarPreviewScene() {
    if (hangarPreview.renderer && hangarPreview.scene && hangarPreview.camera) return true;
    if (!hangarPreview.canvas || !hangarPreview.stageEl) return false;
    try {
      THREE = THREE || await loadThreeEngine();
    } catch {
      return false;
    }
    if (!THREE?.WebGLRenderer) return false;

    const pScene = new THREE.Scene();
    const pCam = new THREE.PerspectiveCamera(40, 1.35, 0.05, 80);
    pCam.position.set(1.6, 0.72, 2.35);

    const pRenderer = new THREE.WebGLRenderer({
      canvas: hangarPreview.canvas,
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });
    pRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    pRenderer.setClearColor(0x000000, 0);
    if ('outputColorSpace' in pRenderer && THREE.SRGBColorSpace) {
      pRenderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    if (THREE.ACESFilmicToneMapping !== undefined) {
      pRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      pRenderer.toneMappingExposure = 1.24;
    }

    // Studio-grade Observatory Hangar lighting rig (warm golden sun arch + cool twilight fill + dynamic vessel rim)
    pScene.add(new THREE.AmbientLight(0xdce4ff, 1.0));
    if (THREE.HemisphereLight) {
      pScene.add(new THREE.HemisphereLight(0xf6eeff, 0x261d38, 1.2));
    }
    const key = new THREE.DirectionalLight(0xfff1d0, 2.65);
    key.position.set(4.8, 6.2, 4.4);
    pScene.add(key);

    const fill = new THREE.DirectionalLight(0xa7c5ff, 1.15);
    fill.position.set(-4.6, 3.2, 3.8);
    pScene.add(fill);

    const rim = new THREE.DirectionalLight(0xfacc15, 2.1);
    rim.position.set(-1.5, 4.0, -5.2);
    pScene.add(rim);

    const underBounce = new THREE.PointLight(0xc9a6ff, 1.5, 8);
    underBounce.position.set(0, -1.25, 0.2);
    pScene.add(underBounce);

    const pivot = new THREE.Group();
    pScene.add(pivot);

    hangarPreview.scene = pScene;
    hangarPreview.camera = pCam;
    hangarPreview.renderer = pRenderer;
    hangarPreview.pivot = pivot;
    hangarPreview.rimLight = rim;
    hangarPreview.accentLight = underBounce;

    resizeHangarPreview();
    if (typeof ResizeObserver === 'function' && !hangarPreview.resizeObserver) {
      hangarPreview.resizeObserver = new ResizeObserver(() => resizeHangarPreview());
      hangarPreview.resizeObserver.observe(hangarPreview.stageEl);
    }
    return true;
  }

  function applyHangarPreviewLighting(vehicle) {
    if (!THREE || !hangarPreview.rimLight || !hangarPreview.accentLight) return;
    const tint = new THREE.Color(vehicle?.accent || '#c9a6ff');
    hangarPreview.rimLight.color.copy(tint);
    hangarPreview.accentLight.color.copy(tint);
  }

  function stepHangarPreview(now) {
    if (!hangarOpen || !hangarPreview.renderer) {
      hangarPreview.rafId = null;
      return;
    }
    hangarPreview.rafId = requestAnimationFrame(stepHangarPreview);
    const dt = hangarPreview.lastTs ? clamp((now - hangarPreview.lastTs) / 1000, 0.001, 0.06) : 1 / 60;
    hangarPreview.lastTs = now;

    if (hangarPreview.autoSpin && !hangarPreview.dragging) {
      hangarPreview.targetYaw = normalizeYaw(hangarPreview.targetYaw + dt * 0.34);
    }
    const k = clamp(dt * (hangarPreview.dragging ? 16 : 8.5), 0, 1);
    hangarPreview.yaw = normalizeYaw(hangarPreview.yaw + normalizeYaw(hangarPreview.targetYaw - hangarPreview.yaw) * k);
    hangarPreview.pitch = lerp(hangarPreview.pitch, hangarPreview.targetPitch, k);
    hangarPreview.dist = lerp(hangarPreview.dist, hangarPreview.targetDist, k);

    if (hangarPreview.mixer) {
      hangarPreview.mixer.update(dt);
    }

    if (hangarPreview.pivot) {
      const hoverY = reducedMotion ? -0.06 : -0.06 + Math.sin(now * 0.0019) * 0.04;
      hangarPreview.pivot.position.set(0, hoverY, 0);
      hangarPreview.pivot.rotation.y = hangarPreview.yaw;
      hangarPreview.pivot.rotation.z = reducedMotion ? 0 : Math.sin(now * 0.0012) * 0.022;
    }

    const p = hangarPreview.pitch;
    const d = hangarPreview.dist;
    hangarPreview.camera.position.set(
      0,
      Math.sin(p) * d + 0.14,
      Math.cos(p) * d,
    );
    hangarPreview.camera.lookAt(0, -0.02, 0);
    hangarPreview.renderer.render(hangarPreview.scene, hangarPreview.camera);
  }

  function startHangarPreviewLoop() {
    if (!hangarOpen || hangarPreview.rafId || !hangarPreview.renderer) return;
    hangarPreview.lastTs = 0;
    hangarPreview.rafId = requestAnimationFrame(stepHangarPreview);
  }

  function stopHangarPreviewLoop() {
    if (hangarPreview.rafId) {
      cancelAnimationFrame(hangarPreview.rafId);
      hangarPreview.rafId = null;
    }
  }

  async function loadHangarPreviewVehicle(vehicle) {
    if (!vehicle || !hangarOpen) return;
    if (hangarPreview.loadedId === vehicle.id && hangarPreview.modelRoot) {
      // Selecting A again while B is pending must invalidate B's late response.
      hangarPreview.loadToken++;
      hangarPreview.loadingId = null;
      if (hangarPreview.loadingEl) hangarPreview.loadingEl.hidden = true;
      applyHangarPreviewLighting(vehicle);
      startHangarPreviewLoop();
      return;
    }
    if (hangarPreview.loadingId === vehicle.id) return;
    hangarPreview.loadingId = vehicle.id;
    const token = ++hangarPreview.loadToken;
    if (hangarPreview.loadingEl) {
      hangarPreview.loadingEl.textContent = `Summoning ${vehicle.name}…`;
      hangarPreview.loadingEl.hidden = false;
    }
    const ok = await ensureHangarPreviewScene().catch(() => false);
    if (!ok || token !== hangarPreview.loadToken || !hangarOpen) {
      if (token === hangarPreview.loadToken) {
        hangarPreview.loadingId = null;
        if (hangarPreview.loadingEl) {
          hangarPreview.loadingEl.textContent = '3D preview unavailable';
          hangarPreview.loadingEl.hidden = !hangarOpen;
        }
      }
      return;
    }
    applyHangarPreviewLighting(vehicle);
    startHangarPreviewLoop();

    const urls = resolveVehicleModelUrls(vehicle, localFlightManifest);
    const loader = new THREE.GLTFLoader();
    loader.setCrossOrigin?.('anonymous');
    if (THREE.MeshoptDecoder && loader.setMeshoptDecoder) {
      if (THREE.MeshoptDecoder.ready) {
        try { await THREE.MeshoptDecoder.ready; } catch { /* ignore */ }
      }
      loader.setMeshoptDecoder(THREE.MeshoptDecoder);
    }

    let loadedGltf = null;
    for (const url of urls) {
      try {
        loadedGltf = await loader.loadAsync(url);
        if (loadedGltf?.scene) break;
      } catch {
        // Try next fallback URL
      }
    }
    if (token !== hangarPreview.loadToken || !hangarOpen) {
      if (token === hangarPreview.loadToken) {
        hangarPreview.loadingId = null;
        if (hangarPreview.loadingEl) hangarPreview.loadingEl.hidden = true;
      }
      return;
    }

    clearHangarPreviewModel();
    let rootObj;
    let modelBounds = null;
    if (loadedGltf?.scene) {
      const mScene = loadedGltf.scene;
      mScene.updateMatrixWorld(true);
      const box = new THREE.Box3();
      const meshBox = new THREE.Box3();
      let meshCount = 0;
      mScene.traverse(child => {
        if (!child.isMesh || !child.geometry) return;
        child.frustumCulled = false;
        child.geometry.computeBoundingBox?.();
        if (!child.geometry.boundingBox) return;
        meshBox.copy(child.geometry.boundingBox).applyMatrix4(child.matrixWorld);
        if (!meshBox.isEmpty()) {
          box.union(meshBox);
          meshCount++;
        }
      });
      if (meshCount === 0) box.setFromObject(mScene);

      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      const targetSpan = vehicle.kind === 'mount' ? 1.46 : 1.38;
      const normScale = targetSpan / maxDim;

      const wrapper = new THREE.Group();
      mScene.position.sub(center);
      wrapper.scale.setScalar(normScale);
      wrapper.rotation.y = vehicle.modelYawOffset ?? Math.PI;
      wrapper.add(mScene);
      wrapper.updateMatrixWorld(true);

      const finalBox = new THREE.Box3().setFromObject(wrapper);
      const finalCenter = finalBox.getCenter(new THREE.Vector3());
      wrapper.position.sub(finalCenter);
      wrapper.updateMatrixWorld(true);
      const centeredBox = new THREE.Box3().setFromObject(wrapper);
      modelBounds = {
        minX: centeredBox.min.x,
        maxX: centeredBox.max.x,
        minY: centeredBox.min.y,
        maxY: centeredBox.max.y,
        minZ: centeredBox.min.z,
        maxZ: centeredBox.max.z,
      };
      rootObj = wrapper;

      const anims = Array.isArray(loadedGltf.animations) ? loadedGltf.animations : [];
      if (anims.length && THREE.AnimationMixer) {
        const pMixer = new THREE.AnimationMixer(mScene);
        const clipName = selectFlightAnimationClip(anims.map(c => c.name), {
          speedRatio: vehicle.kind === 'mount' ? 0.45 : 0.05,
          isHovering: vehicle.kind !== 'mount',
        });
        const clip = anims.find(c => c.name === clipName) || anims[0];
        if (clip) {
          const action = pMixer.clipAction(clip);
          action.enabled = true;
          if (THREE.LoopRepeat !== undefined) action.setLoop(THREE.LoopRepeat, Infinity);
          action.timeScale = vehicle.kind === 'mount' ? 0.92 : 0.85;
          action.play();
          action.time = (clip.duration || 1) * 0.25;
          pMixer.update(0.016);
        }
        hangarPreview.mixer = pMixer;
      }
    } else {
      const fb = buildProceduralFallbackMesh(vehicle);
      fb.scale.setScalar(0.68);
      rootObj = fb;
    }

    hangarPreview.modelRoot = rootObj;
    hangarPreview.loadedId = vehicle.id;
    hangarPreview.loadingId = null;
    hangarPreview.pivot.add(rootObj);

    if (hangarPreview.loadingEl) hangarPreview.loadingEl.hidden = true;
  }

  function buildDepartureSelectOptions() {
    const quick = FLIGHT_START_LOCATIONS.filter(l => l.id === 'current');
    const azeroth = FLIGHT_START_LOCATIONS.filter(l => l.worldId === 'azeroth');
    const offworld = FLIGHT_START_LOCATIONS.filter(l => l.worldId && l.worldId !== 'azeroth');
    const optHtml = list => list.map(loc =>
      `<option value="${escapeHtml(loc.id)}"${loc.id === selectedStartId ? ' selected' : ''}>${escapeHtml(loc.name)}</option>`,
    ).join('');
    return `
      <optgroup label="Current Position">${optHtml(quick)}</optgroup>
      <optgroup label="Azeroth">${optHtml(azeroth)}</optgroup>
      <optgroup label="Offworld Realms">${optHtml(offworld)}</optgroup>
    `;
  }

  // ── Build Native <dialog closedby="any"> Vehicle Hangar ───────────────
  function ensureHangarDialog() {
    if (hangarDialog) return hangarDialog;

    const dialog = doc.createElement('dialog');
    dialog.className = 'flight-hangar-dialog';
    dialog.setAttribute('closedby', 'any');
    dialog.setAttribute('aria-labelledby', 'flight-hangar-title');

    dialog.innerHTML = `
      <div class="flight-hangar-shell">
        <header class="flight-hangar-header">
          <div class="flight-hangar-brand">
            <img class="flight-hangar-emblem" src="/src/flight-sim-emblem.webp" alt="" width="48" height="48" decoding="async">
            <div class="flight-hangar-heading">
              <p class="flight-hangar-kicker">Azeroth Observatory Aviation</p>
              <h1 id="flight-hangar-title">Azeroth Flight Simulator</h1>
            </div>
          </div>
          <div class="flight-hangar-header-actions">
            <button type="button" class="flight-space-cta" data-flight-space-cta>
              <img class="flight-space-cta-logo" src="/src/space-sim-logo.webp" alt="" width="28" height="28" decoding="async">
              <span class="flight-space-cta-copy">
                <strong>Deep Space Sim</strong>
                <small>Launch Great Dark Beyond — Full 3D Space Combat &amp; Star Map ↗</small>
              </span>
            </button>
            <form method="dialog">
              <button type="submit" value="cancel" class="flight-hangar-close" aria-label="Close Flight Simulator hangar">×</button>
            </form>
          </div>
        </header>

        <div class="flight-hangar-split">
          <!-- Left Pane: Fleet Manifest Sidebar -->
          <section class="flight-hangar-manifest" aria-label="Fleet manifest">
            <div class="flight-hangar-tabs" focusgroup="tablist nomemory" role="tablist" aria-label="Vehicle category">
              <button type="button" role="tab" id="flight-tab-starships" data-flight-tab="starships" aria-selected="true" focusgroupstart>
                <span>Starships &amp; Airships</span>
                <span class="flight-tab-count">${FLIGHT_STARSHIPS.length}</span>
              </button>
              <button type="button" role="tab" id="flight-tab-mounts" data-flight-tab="mounts" aria-selected="false">
                <span>Flying Mounts</span>
                <span class="flight-tab-count">1,700+</span>
              </button>
            </div>

            <div class="flight-hangar-body-wrap">
              <div class="flight-hangar-body">
                <div id="flight-panel-starships" role="tabpanel" aria-labelledby="flight-tab-starships">
                  <div class="flight-panel-inner">
                    <div class="flight-ship-filters" role="group" aria-label="Filter starships">
                      <button type="button" class="flight-filter-chip is-active" data-ship-filter="all" aria-pressed="true">All Craft (${FLIGHT_STARSHIPS.length})</button>
                      <button type="button" class="flight-filter-chip" data-ship-filter="orbital" aria-pressed="false">Orbital (${FLIGHT_STARSHIPS.filter(s => s.spaceCapable).length})</button>
                      <button type="button" class="flight-filter-chip" data-ship-filter="airship" aria-pressed="false">Airships (${FLIGHT_STARSHIPS.filter(s => !s.spaceCapable).length})</button>
                    </div>
                    <div class="flight-vehicle-grid" data-starships-grid></div>
                  </div>
                </div>

                <div id="flight-panel-mounts" role="tabpanel" aria-labelledby="flight-tab-mounts" hidden="until-found">
                  <div class="flight-panel-inner">
                    <div class="flight-mount-search-row">
                      <label class="visually-hidden" for="flight-mount-search">Search flying mounts</label>
                      <input id="flight-mount-search" class="flight-mount-search" type="search" placeholder="Search 1,700+ WoW mounts (Drake, Phoenix, Gryphon…)" autocomplete="off">
                      <span class="flight-mount-search-meta" data-mount-search-meta>Hero Flight Fleet</span>
                    </div>
                    <p class="flight-section-label">Hero Animated Fleet</p>
                    <div class="flight-vehicle-grid" data-hero-mounts-grid></div>
                    <p class="flight-section-label" data-catalog-mounts-heading hidden>Catalog Mounts</p>
                    <div class="flight-vehicle-grid" data-catalog-mounts-grid hidden></div>
                  </div>
                </div>
              </div>
              <div class="flight-hangar-scroll-fade" aria-hidden="true"></div>
            </div>
          </section>

          <!-- Right Pane: Panoramic 3D Observatory Hangar Bay Stage -->
          <section class="flight-hangar-bay" data-hangar-bay aria-label="Selected craft hangar preview">
            <div class="flight-bay-stage" data-hangar-stage>
              <img class="flight-bay-backdrop" src="/src/flight-hangar-bay.webp" alt="" decoding="async">
              <div class="flight-bay-atmosphere" aria-hidden="true"></div>
              <canvas class="flight-bay-canvas" data-hangar-canvas aria-label="Interactive 3D craft turntable preview. Drag to rotate, scroll to zoom."></canvas>

              <div class="flight-bay-dossier">
                <div class="flight-bay-badges" data-stage-badges></div>
                <h2 class="flight-bay-name" data-stage-name></h2>
                <p class="flight-bay-class" data-stage-class></p>
                <p class="flight-bay-blurb" data-stage-blurb></p>
              </div>

              <aside class="flight-bay-telemetry" aria-label="Flight specifications">
                <div class="flight-spec-row">
                  <div class="flight-spec-head">
                    <span class="flight-spec-label">Max Airspeed</span>
                    <strong class="flight-spec-val" data-spec-max>560 KTS</strong>
                  </div>
                  <div class="flight-spec-bar"><i data-spec-max-bar style="width:78%"></i></div>
                </div>
                <div class="flight-spec-row">
                  <div class="flight-spec-head">
                    <span class="flight-spec-label">Cruise Speed</span>
                    <strong class="flight-spec-val" data-spec-cruise>310 KTS</strong>
                  </div>
                  <div class="flight-spec-bar"><i data-spec-cruise-bar style="width:65%"></i></div>
                </div>
                <div class="flight-spec-row">
                  <div class="flight-spec-head">
                    <span class="flight-spec-label">Agility</span>
                    <strong class="flight-spec-val" data-spec-agility>Balanced</strong>
                  </div>
                  <div class="flight-spec-bar"><i data-spec-agility-bar style="width:60%"></i></div>
                </div>
                <div class="flight-spec-meta">
                  <span class="flight-spec-domain" data-spec-domain>Orbital &amp; Atmospheric</span>
                </div>
              </aside>

              <div class="flight-bay-loading" data-hangar-loading hidden>Summoning 3D vessel…</div>

              <div class="flight-bay-tools">
                <span class="flight-bay-hint" aria-hidden="true">Drag to inspect 360°</span>
                <button type="button" class="flight-bay-tool-btn" data-hangar-spin aria-pressed="${hangarPreview.autoSpin ? 'true' : 'false'}" title="Toggle turntable rotation">
                  ${hangarPreview.autoSpin ? 'Pause Spin' : 'Auto Spin'}
                </button>
                <button type="button" class="flight-bay-tool-btn" data-hangar-reset title="Reset camera angle">Reset View</button>
              </div>
            </div>

            <footer class="flight-hangar-footer">
              <div class="flight-hangar-depart">
                <label class="flight-depart-label" for="flight-start-select">Departure</label>
                <select id="flight-start-select" name="departure" class="flight-depart-select">
                  ${buildDepartureSelectOptions()}
                </select>
              </div>
              <div class="flight-hangar-footer-actions">
                <div class="flight-selected-summary" data-selected-summary hidden></div>
                <button type="button" class="flight-launch-btn" data-flight-launch autofocus>
                  <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M10 3l6.5 11.5-6.5-2.6-6.5 2.6L10 3z" fill="currentColor" fill-opacity="0.22"/>
                  </svg>
                  <span>Take Off</span>
                </button>
              </div>
            </footer>
          </section>
        </div>
      </div>
    `;

    doc.body.appendChild(dialog);
    hangarDialog = dialog;

    hangarPreview.stageEl = dialog.querySelector('[data-hangar-stage]');
    hangarPreview.canvas = dialog.querySelector('[data-hangar-canvas]');
    hangarPreview.loadingEl = dialog.querySelector('[data-hangar-loading]');

    // Interactive 360° drag-to-orbit & wheel zoom on the live Hangar Bay stage
    if (hangarPreview.canvas) {
      listen(hangarPreview.canvas, 'pointerdown', event => {
        if (event.button !== 0 && event.button !== 2 && event.pointerType !== 'touch') return;
        hangarPreview.dragging = true;
        hangarPreview.pointerId = event.pointerId;
        hangarPreview.lastX = event.clientX;
        hangarPreview.lastY = event.clientY;
        try { hangarPreview.canvas.setPointerCapture?.(event.pointerId); } catch { /* ignore */ }
      });
      listen(hangarPreview.canvas, 'pointermove', event => {
        if (!hangarPreview.dragging || event.pointerId !== hangarPreview.pointerId) return;
        const dx = event.clientX - hangarPreview.lastX;
        const dy = event.clientY - hangarPreview.lastY;
        hangarPreview.lastX = event.clientX;
        hangarPreview.lastY = event.clientY;
        hangarPreview.targetYaw = normalizeYaw(hangarPreview.targetYaw + dx * 0.0095);
        hangarPreview.targetPitch = clamp(hangarPreview.targetPitch + dy * 0.0065, -0.46, 0.72);
      });
      const endHangarDrag = event => {
        if (!hangarPreview.dragging || event.pointerId !== hangarPreview.pointerId) return;
        hangarPreview.dragging = false;
        hangarPreview.pointerId = null;
      };
      listen(hangarPreview.canvas, 'pointerup', endHangarDrag);
      listen(hangarPreview.canvas, 'pointercancel', endHangarDrag);
      listen(hangarPreview.canvas, 'wheel', event => {
        event.preventDefault();
        const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 160 : 1;
        const dy = clamp(event.deltaY * scale, -180, 180);
        hangarPreview.targetDist = clamp(hangarPreview.targetDist + dy * 0.0018, 1.85, 4.2);
      }, { passive: false });
      listen(hangarPreview.canvas, 'dblclick', () => {
        hangarPreview.targetYaw = 0.62;
        hangarPreview.targetPitch = 0.14;
        hangarPreview.targetDist = 3.1;
      });
    }

    const spinBtn = dialog.querySelector('[data-hangar-spin]');
    listen(spinBtn, 'click', () => {
      hangarPreview.autoSpin = !hangarPreview.autoSpin;
      spinBtn.setAttribute('aria-pressed', String(hangarPreview.autoSpin));
      spinBtn.textContent = hangarPreview.autoSpin ? 'Pause Spin' : 'Auto Spin';
    });
    const resetBtn = dialog.querySelector('[data-hangar-reset]');
    listen(resetBtn, 'click', () => {
      hangarPreview.targetYaw = 0.62;
      hangarPreview.targetPitch = 0.14;
      hangarPreview.targetDist = 3.1;
    });

    // Fallback light dismiss ONLY when native `closedby` is unsupported (e.g., Safari).
    // Uses bounding rect pointerdown + pointerup outside check per modern-web-guidance `dialog`.
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
      const outside = e => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      listen(dialog, 'pointerdown', e => { pressedOutside = outside(e); });
      listen(dialog, 'pointerup', e => {
        if (pressedOutside && outside(e)) dialog.close('dismiss');
        pressedOutside = false;
      });
    }

    listen(dialog, 'close', () => {
      hangarOpen = false;
      hangarPreview.loadToken++;
      hangarPreview.loadingId = null;
      stopHangarPreviewLoop();
      const rv = dialog.returnValue;
      dialog.returnValue = '';
      if (rv !== 'launch' && !active) {
        onActiveChange?.(false);
      }
    });

    // Tab switching + beforematch sync for hidden="until-found"
    const tablist = dialog.querySelector('.flight-hangar-tabs');
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const panels = {
      starships: dialog.querySelector('#flight-panel-starships'),
      mounts: dialog.querySelector('#flight-panel-mounts'),
    };
    const hasNativeFocusGroup = typeof HTMLElement !== 'undefined' && 'focusGroup' in HTMLElement.prototype;

    function selectTab(nextTab, { focus = false } = {}) {
      activeTab = nextTab === 'mounts' ? 'mounts' : 'starships';
      for (const tab of tabs) {
        const isSel = tab.dataset.flightTab === activeTab;
        tab.setAttribute('aria-selected', String(isSel));
        tab.toggleAttribute('focusgroupstart', isSel);
        if (!hasNativeFocusGroup) tab.tabIndex = isSel ? 0 : -1;
        if (isSel) {
          tab.scrollIntoView?.({ block: 'nearest', inline: 'nearest', container: 'nearest' });
          if (focus) tab.focus();
        }
      }
      for (const [key, panel] of Object.entries(panels)) {
        const isVis = key === activeTab;
        if (isVis) {
          panel.removeAttribute('hidden');
        } else {
          panel.setAttribute('hidden', 'until-found');
        }
      }
      if (activeTab === 'mounts' && !remoteCatalogEntries) {
        ensureRemoteMountsLoaded();
      }
    }

    for (const tab of tabs) {
      listen(tab, 'click', () => selectTab(tab.dataset.flightTab));
    }
    for (const [key, panel] of Object.entries(panels)) {
      listen(panel, 'beforematch', () => selectTab(key));
    }

    // Fallback arrow-key roving tabindex ONLY when native focusGroup is unsupported
    if (!hasNativeFocusGroup) {
      tabs.forEach((t, i) => { t.tabIndex = i === 0 ? 0 : -1; });
      listen(tablist, 'keydown', event => {
        const idx = tabs.indexOf(event.target);
        if (idx === -1) return;
        let next = -1;
        if (event.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        if (next === -1) return;
        event.preventDefault();
        selectTab(tabs[next].dataset.flightTab, { focus: true });
      });
    }

    // Starship sub-filter chips (All / Orbital / Airships)
    for (const chip of dialog.querySelectorAll('[data-ship-filter]')) {
      listen(chip, 'click', () => {
        shipFilter = chip.dataset.shipFilter || 'all';
        for (const c of dialog.querySelectorAll('[data-ship-filter]')) {
          const isAct = c === chip;
          c.classList.toggle('is-active', isAct);
          c.setAttribute('aria-pressed', String(isAct));
        }
        renderHangarCards();
      });
    }

    // Departure location select
    const startSelect = dialog.querySelector('#flight-start-select');
    listen(startSelect, 'change', () => {
      selectedStartId = startSelect.value;
      userPickedStart = true;
    });

    // Deep Space Sim CTA
    const spaceBtn = dialog.querySelector('[data-flight-space-cta]');
    listen(spaceBtn, 'click', () => {
      dialog.close('space');
      launchSpaceSim();
    });

    // Launch button
    const launchBtn = dialog.querySelector('[data-flight-launch]');
    listen(launchBtn, 'click', () => {
      dialog.close('launch');
      startFlight({ vehicle: selectedVehicle, startLocationId: selectedStartId });
    });

    // Mount search input
    const searchInput = dialog.querySelector('#flight-mount-search');
    listen(searchInput, 'input', () => {
      mountSearchQuery = searchInput.value;
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => renderCatalogMountResults(), 120);
    });

    renderHangarCards();
    return dialog;
  }

  function vehicleMedallionSvg(v) {
    if (v.kind === 'mount') {
      if (/mimiron/i.test(v.id || v.name)) {
        return '<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="11" r="4.5" fill="currentColor" fill-opacity="0.2"/><path d="M3 7h14M10 4v2.5M6 15.5l-1.5 1.5M14 15.5l1.5 1.5"/></svg>';
      }
      return '<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M10 15.5V7.5M10 9.5C7.6 7.4 4.8 6.4 2.2 6.8c1.2 1.8 1.5 3.6.6 5.2 2.2-.8 4.6-.5 7.2 1.2 2.6-1.7 5-2 7.2-1.2-.9-1.6-.6-3.4.6-5.2-2.6-.4-5.4.6-7.8 2.7Z" fill="currentColor" fill-opacity="0.24"/></svg>';
    }
    if (!v.spaceCapable) {
      return '<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><ellipse cx="10" cy="8.5" rx="6.8" ry="3.8" fill="currentColor" fill-opacity="0.22"/><path d="M6.8 12.2h6.4l-1.2 3.2H8l-1.2-3.2Z"/></svg>';
    }
    if (LIGHT_FIGHTER_SHIPS.has(v.id)) {
      return '<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.4 12.6 9l5 4.2-5.4-.4L10 17.6l-2.2-4.8-5.4.4 5-4.2L10 2.4Z" fill="currentColor" fill-opacity="0.24"/></svg>';
    }
    return '<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.5 14 10.6 17.4 13.8l-5 .6L10 17.5l-2.4-3.1-5-.6L6 10.6 10 2.5Z" fill="currentColor" fill-opacity="0.24"/></svg>';
  }

  function renderVehicleCardMarkup(v, isSelected) {
    // Scale consistently against 720 KTS fleet maximum so speed bars compare honestly across all craft
    const speedPct = Math.round(clamp((v.maxSpeedKts / 720) * 100, 12, 100));
    const badge = v.spaceCapable
      ? '<span class="flight-card-badge flight-card-badge--space">Orbital</span>'
      : v.trueFlightAnim
        ? '<span class="flight-card-badge flight-card-badge--anim">Animated</span>'
        : v.kind === 'mount'
          ? '<span class="flight-card-badge flight-card-badge--mount">Mount</span>'
          : '<span class="flight-card-badge">Airship</span>';
    return `
      <button type="button" class="flight-vehicle-card${isSelected ? ' is-selected' : ''}" data-vehicle-id="${escapeHtml(v.id)}" aria-pressed="${isSelected ? 'true' : 'false'}" style="--veh-accent:${escapeHtml(v.accent || '#ddd0ff')}">
        <div class="flight-card-head">
          <span class="flight-card-medallion" aria-hidden="true">${vehicleMedallionSvg(v)}</span>
          <div class="flight-card-titles">
            <span class="flight-card-name">${escapeHtml(v.name)}</span>
            <span class="flight-card-class">${escapeHtml(v.classLabel)}</span>
          </div>
          <div class="flight-card-right">
            ${badge}
            <span class="flight-card-active-pill" aria-hidden="true">Active</span>
          </div>
        </div>
        <span class="flight-card-stat">
          <span class="flight-card-speed-val">${Math.round(v.maxSpeedKts)} KTS</span>
          <span class="flight-card-bar"><i style="width:${speedPct}%"></i></span>
        </span>
      </button>
    `;
  }

  function bindGridClicks(grid, list) {
    const map = new Map(list.map(v => [v.id, v]));
    grid.onclick = event => {
      const card = event.target.closest('[data-vehicle-id]');
      if (!card) return;
      const v = map.get(card.dataset.vehicleId);
      if (!v) return;
      selectedVehicle = v;
      updateHangarSelectionUI();
    };
    grid.ondblclick = event => {
      const card = event.target.closest('[data-vehicle-id]');
      if (!card) return;
      const v = map.get(card.dataset.vehicleId);
      if (!v) return;
      selectedVehicle = v;
      hangarDialog?.close('launch');
      startFlight({ vehicle: selectedVehicle, startLocationId: selectedStartId });
    };
  }

  function updateHangarSelectionUI() {
    if (!hangarDialog) return;
    for (const card of hangarDialog.querySelectorAll('[data-vehicle-id]')) {
      const sel = card.dataset.vehicleId === selectedVehicle?.id;
      card.classList.toggle('is-selected', sel);
      card.setAttribute('aria-pressed', String(sel));
    }
    const v = selectedVehicle;
    if (!v) return;

    const bay = hangarDialog.querySelector('[data-hangar-bay]');
    if (bay) bay.style.setProperty('--stage-accent', v.accent || '#e9c983');

    const nameEl = hangarDialog.querySelector('[data-stage-name]');
    const classEl = hangarDialog.querySelector('[data-stage-class]');
    const blurbEl = hangarDialog.querySelector('[data-stage-blurb]');
    const badgesEl = hangarDialog.querySelector('[data-stage-badges]');
    if (nameEl) nameEl.textContent = v.name;
    if (classEl) classEl.textContent = v.classLabel || '';
    if (blurbEl) blurbEl.textContent = v.blurb || '';
    if (badgesEl) {
      const pills = [];
      if (v.spaceCapable) pills.push('<span class="flight-card-badge flight-card-badge--space">Orbital Capable</span>');
      else if (v.kind === 'starship') pills.push('<span class="flight-card-badge">Atmospheric Airship</span>');
      if (v.trueFlightAnim) pills.push('<span class="flight-card-badge flight-card-badge--anim">True Animated Flight</span>');
      else if (v.kind === 'mount') pills.push('<span class="flight-card-badge flight-card-badge--mount">Winged Mount</span>');
      badgesEl.innerHTML = pills.join('');
    }

    const maxPct = Math.round(clamp((v.maxSpeedKts / 720) * 100, 14, 100));
    const cruisePct = Math.round(clamp((v.cruiseSpeedKts / 420) * 100, 14, 100));
    const agility = getVehicleAgilityRating(v.turnRate);

    const specMax = hangarDialog.querySelector('[data-spec-max]');
    const specMaxBar = hangarDialog.querySelector('[data-spec-max-bar]');
    const specCruise = hangarDialog.querySelector('[data-spec-cruise]');
    const specCruiseBar = hangarDialog.querySelector('[data-spec-cruise-bar]');
    const specAgility = hangarDialog.querySelector('[data-spec-agility]');
    const specAgilityBar = hangarDialog.querySelector('[data-spec-agility-bar]');
    const specDomain = hangarDialog.querySelector('[data-spec-domain]');

    if (specMax) specMax.textContent = `${Math.round(v.maxSpeedKts)} KTS`;
    if (specMaxBar) specMaxBar.style.width = `${maxPct}%`;
    if (specCruise) specCruise.textContent = `${Math.round(v.cruiseSpeedKts)} KTS`;
    if (specCruiseBar) specCruiseBar.style.width = `${cruisePct}%`;
    if (specAgility) specAgility.textContent = agility.label;
    if (specAgilityBar) specAgilityBar.style.width = `${agility.pct}%`;
    if (specDomain) {
      specDomain.textContent = v.spaceCapable
        ? 'Orbital & Atmospheric'
        : v.kind === 'mount'
          ? 'Skyriding & Low Canopy'
          : 'Atmospheric Fleet';
    }

    const summary = hangarDialog.querySelector('[data-selected-summary]');
    if (summary) {
      summary.innerHTML = `<strong>${escapeHtml(v.name)}</strong> <span>· ${escapeHtml(v.classLabel)} · ${Math.round(v.cruiseSpeedKts)} KTS cruise</span>`;
    }

    if (hangarOpen) {
      loadHangarPreviewVehicle(v);
    }
  }

  function renderHangarCards() {
    if (!hangarDialog) return;
    const shipsGrid = hangarDialog.querySelector('[data-starships-grid]');
    const heroMountsGrid = hangarDialog.querySelector('[data-hero-mounts-grid]');
    if (shipsGrid) {
      const filteredShips = shipFilter === 'orbital'
        ? FLIGHT_STARSHIPS.filter(s => s.spaceCapable)
        : shipFilter === 'airship'
          ? FLIGHT_STARSHIPS.filter(s => !s.spaceCapable)
          : FLIGHT_STARSHIPS;
      shipsGrid.innerHTML = filteredShips.map(v => renderVehicleCardMarkup(v, v.id === selectedVehicle?.id)).join('');
      bindGridClicks(shipsGrid, filteredShips);
    }
    if (heroMountsGrid) {
      heroMountsGrid.innerHTML = FLIGHT_HERO_MOUNTS.map(v => renderVehicleCardMarkup(v, v.id === selectedVehicle?.id)).join('');
      bindGridClicks(heroMountsGrid, FLIGHT_HERO_MOUNTS);
    }
    updateHangarSelectionUI();
  }

  async function ensureRemoteMountsLoaded() {
    const metaEl = hangarDialog?.querySelector('[data-mount-search-meta]');
    if (metaEl) metaEl.textContent = 'Loading catalog…';
    const entries = await loadRemoteMountsCatalog();
    remoteCatalogEntries = entries;
    if (metaEl) metaEl.textContent = `${entries.length.toLocaleString()} mounts searchable`;
    renderCatalogMountResults();
  }

  function renderCatalogMountResults() {
    if (!hangarDialog) return;
    const catalogGrid = hangarDialog.querySelector('[data-catalog-mounts-grid]');
    const catalogHeading = hangarDialog.querySelector('[data-catalog-mounts-heading]');
    const metaEl = hangarDialog.querySelector('[data-mount-search-meta]');
    if (!catalogGrid || !catalogHeading) return;

    const source = remoteCatalogEntries || CURATED_FLYING_MOUNTS_FALLBACK;
    const q = mountSearchQuery.trim();
    const results = filterFlyingCatalogMounts(source, q, q ? 32 : 12);

    if (!results.length) {
      catalogHeading.hidden = false;
      catalogHeading.textContent = 'Catalog Mounts';
      catalogGrid.hidden = false;
      catalogGrid.innerHTML = '<p class="flight-empty-search">No mounts matched that search. Try “Drake”, “Phoenix”, “Serpent”, or “Gryphon”.</p>';
      if (metaEl) metaEl.textContent = '0 matches';
      return;
    }

    catalogHeading.hidden = false;
    catalogHeading.textContent = q ? `Search Results (${results.length})` : 'More Iconic Flying Mounts';
    catalogGrid.hidden = false;
    catalogGrid.innerHTML = results.map(v => renderVehicleCardMarkup(v, v.id === selectedVehicle?.id)).join('');
    bindGridClicks(catalogGrid, results);
    if (metaEl && q) metaEl.textContent = `${results.length} match${results.length === 1 ? '' : 'es'}`;
  }

  // ── Build Live 3D Overlay + Aviation HUD ──────────────────────────────
  function ensureOverlay() {
    if (overlayRoot) return overlayRoot;
    const parent = hostElement || doc.body;
    const root = doc.createElement('div');
    root.className = 'flight-sim-overlay';
    root.hidden = true;

    const canvas = doc.createElement('canvas');
    canvas.className = 'flight-sim-canvas';
    canvas.setAttribute('aria-label', '3D Azeroth Flight Simulator viewport. Drag to orbit camera.');
    root.appendChild(canvas);

    const hud = doc.createElement('div');
    hud.className = 'flight-hud flight-sim-hud';
    hud.innerHTML = `
      <div class="flight-atmo-glow" data-flight-atmo aria-hidden="true"></div>
      <svg class="flight-aim-tether" data-flight-aim-tether aria-hidden="true" hidden>
        <circle class="flight-aim-center" cx="50%" cy="50%" r="4"></circle>
        <line class="flight-aim-line" data-flight-aim-line x1="50%" y1="50%" x2="50%" y2="50%"></line>
      </svg>
      <div class="flight-aim-reticle" data-flight-aim-reticle aria-hidden="true" hidden></div>

      <div class="flight-hud-topbar">
        <div class="flight-vehicle-pill">
          <button type="button" class="flight-pill-btn flight-pill-btn--vehicle" data-flight-open-hangar title="Open Hangar (H)">
            <img class="flight-pill-emblem" src="/src/flight-sim-emblem.webp" alt="" width="22" height="22" decoding="async">
            <span class="flight-pill-name" data-flight-vehicle-name>The Vindicaar</span>
            <span class="flight-pill-sub">Hangar</span>
          </button>
        </div>

        <div class="flight-compass" aria-label="Compass heading">
          <div class="flight-compass-window">
            <div class="flight-compass-strip" data-flight-compass-strip></div>
            <div class="flight-compass-needle" aria-hidden="true"></div>
          </div>
          <div class="flight-compass-meta">
            <span class="flight-compass-readout" data-flight-heading>000° N</span>
            <span class="flight-compass-location" data-flight-location-line>ELWYNN FOREST · EASTERN KINGDOMS</span>
          </div>
        </div>

        <div class="flight-actions-pill" role="toolbar" aria-label="Flight controls">
          <button type="button" class="flight-pill-btn" data-flight-steer-mode aria-pressed="${mouseAim.enabled ? 'true' : 'false'}" title="Toggle Mouse Aim-Follow steering or Free Cam (Tab)">
            <span data-flight-steer-label>${mouseAim.enabled ? 'Mouse Aim' : 'Free Cam'}</span>
          </button>
          <button type="button" class="flight-pill-btn" data-flight-camera title="Cycle camera angle (V) · Double-click viewport to reset">
            <span data-flight-camera-label>Chase</span>
          </button>
          <button type="button" class="flight-pill-btn" data-flight-basemap aria-pressed="true" title="Toggle Satellite minimap or Artwork">
            <span>Sat</span>
          </button>
          <button type="button" class="flight-pill-btn" data-flight-sound aria-pressed="true" title="Toggle flight audio (M)">
            <span>Audio</span>
          </button>
          <button type="button" class="flight-pill-btn flight-pill-btn--space" data-flight-ascend-space title="Ascend to Orbit · Great Dark Beyond Deep Space Sim">
            <span data-flight-ascend-label>Space ↗</span>
          </button>
          <button type="button" class="flight-pill-btn flight-pill-btn--exit" data-flight-exit aria-label="Exit Flight Simulator" title="Exit Flight Simulator (Esc)">
            <span>✕ Exit</span>
          </button>
        </div>
      </div>

      <div class="flight-loading-pill" data-flight-loading hidden>Summoning 3D vessel…</div>
      <div class="flight-status-banner" role="status" aria-live="polite" data-flight-status></div>

      <aside class="flight-tape flight-tape--left" aria-label="Airspeed and throttle">
        <span class="flight-tape-label">SPEED</span>
        <strong class="flight-tape-value" data-flight-speed>240</strong>
        <span class="flight-tape-unit">KTS</span>
        <div class="flight-vtape-track" aria-hidden="true">
          <div class="flight-vtape-ticks"></div>
          <div class="flight-vtape-fill flight-vtape-fill--throttle" data-flight-throttle-fill></div>
        </div>
        <span class="flight-tape-sub" data-flight-throttle-label>52%</span>
        <div class="flight-boost-bar" aria-hidden="true">
          <div class="flight-boost-fill" data-flight-boost-fill></div>
        </div>
        <span class="flight-tape-micro">BOOST</span>
      </aside>

      <aside class="flight-tape flight-tape--right" aria-label="Altitude and climb rate">
        <span class="flight-tape-label">ALTITUDE</span>
        <strong class="flight-tape-value" data-flight-alt>1,800</strong>
        <span class="flight-tape-unit">FT AGL</span>
        <span class="flight-tape-vsi" data-flight-vsi>VS 0 FT/M</span>
        <div class="flight-pitch-mini" aria-hidden="true">
          <span class="flight-pitch-center"></span>
          <span class="flight-pitch-bar" data-flight-pitch-bar></span>
        </div>
        <span class="flight-tape-micro">PITCH</span>
      </aside>

      <div class="flight-controls-hint" data-flight-hint>
        <kbd>W</kbd>/<kbd>S</kbd> Throttle · <kbd>A</kbd>/<kbd>D</kbd> Bank · <kbd>Space</kbd>/<kbd>C</kbd> Climb/Dive · <kbd>X</kbd> Hover · Drag 360° Orbit · <kbd>Shift</kbd> Boost · <kbd>Tab</kbd> Mouse Aim · <kbd>V</kbd> Cam · <kbd>R</kbd> Center
      </div>

      <div class="flight-touch-controls" aria-label="Touch flight controls">
        <div class="flight-touch-pad" data-touch-pad role="application" aria-label="Steering and pitch pad">
          <div class="flight-touch-ring"></div>
          <div class="flight-touch-knob" data-touch-knob></div>
        </div>
        <div class="flight-touch-right">
          <div class="flight-touch-vertical">
            <button type="button" class="flight-touch-btn" data-touch-climb aria-label="Climb">▲</button>
            <button type="button" class="flight-touch-btn flight-touch-btn--boost" data-touch-boost aria-label="Surge Boost">⚡</button>
            <button type="button" class="flight-touch-btn" data-touch-descend aria-label="Descend">▼</button>
          </div>
          <label class="flight-touch-throttle-wrap">
            <span class="visually-hidden">Throttle</span>
            <input type="range" class="flight-touch-throttle" data-touch-throttle min="0" max="100" value="52" orient="vertical">
          </label>
        </div>
      </div>
    `;

    root.appendChild(hud);

    const fxOverlay = doc.createElement('div');
    fxOverlay.className = 'flight-transition-fx';
    fxOverlay.setAttribute('data-flight-transition-fx', '');
    fxOverlay.setAttribute('aria-hidden', 'true');
    fxOverlay.hidden = true;
    fxOverlay.innerHTML = `
      <div class="flight-fx-reentry-heat"></div>
      <div class="flight-fx-reentry-clouds"></div>
      <div class="flight-fx-ascent-void"></div>
      <div class="flight-fx-ascent-stars"></div>
      <div class="flight-fx-ascent-ring"></div>
      <div class="flight-fx-callout" data-flight-transition-callout></div>
    `;
    root.appendChild(fxOverlay);

    parent.appendChild(root);

    overlayRoot = root;
    canvasEl = canvas;
    hudEl = hud;
    transitionFxEl = fxOverlay;
    transitionCalloutEl = fxOverlay.querySelector('[data-flight-transition-callout]');
    atmoGlowEl = hud.querySelector('[data-flight-atmo]');
    aimReticleEl = hud.querySelector('[data-flight-aim-reticle]');
    aimTetherEl = hud.querySelector('[data-flight-aim-tether]');
    statusBannerEl = hud.querySelector('[data-flight-status]');
    compassStripEl = hud.querySelector('[data-flight-compass-strip]');
    headingReadoutEl = hud.querySelector('[data-flight-heading]');
    locationLineEl = hud.querySelector('[data-flight-location-line]');
    speedReadoutEl = hud.querySelector('[data-flight-speed]');
    throttleFillEl = hud.querySelector('[data-flight-throttle-fill]');
    throttleLabelEl = hud.querySelector('[data-flight-throttle-label]');
    boostFillEl = hud.querySelector('[data-flight-boost-fill]');
    altReadoutEl = hud.querySelector('[data-flight-alt]');
    vsiReadoutEl = hud.querySelector('[data-flight-vsi]');
    pitchBarEl = hud.querySelector('[data-flight-pitch-bar]');
    vehiclePillNameEl = hud.querySelector('[data-flight-vehicle-name]');
    cameraBtnEl = hud.querySelector('[data-flight-camera-label]');
    steerModeBtnEl = hud.querySelector('[data-flight-steer-mode]');
    soundBtnEl = hud.querySelector('[data-flight-sound]');
    basemapBtnEl = hud.querySelector('[data-flight-basemap]');
    ascendBtnEl = hud.querySelector('[data-flight-ascend-space]');
    loadingPillEl = hud.querySelector('[data-flight-loading]');
    controlsHintEl = hud.querySelector('[data-flight-hint]');

    buildCompassTapeMarkup();
    wireHudEvents();
    return overlayRoot;
  }

  function buildCompassTapeMarkup() {
    if (!compassStripEl) return;
    // Render -180..540 degrees in 15° increments (4px per degree => 60px per 15°) for seamless wrap
    const marks = [];
    for (let deg = -180; deg <= 540; deg += 15) {
      const norm = normalizeHeadingDeg(deg);
      const isCard = norm % 90 === 0;
      const isInter = norm % 45 === 0 && !isCard;
      const lbl = isCard ? cardinalLabel(norm) : isInter ? cardinalLabel(norm) : String(norm).padStart(3, '0');
      marks.push(`<span class="flight-compass-tick${isCard ? ' is-cardinal' : ''}" style="left:${(deg + 180) * 4}px">${lbl}</span>`);
    }
    compassStripEl.innerHTML = marks.join('');
  }

  function updateAimReticleVisual(nx = 0, ny = 0) {
    if (!aimReticleEl || !aimTetherEl) return;
    const show = active && !hangarOpen && mouseAim.enabled && mouseAim.active && !orbitOffset.dragging && !isTouchDevice;
    const dist = Math.hypot(nx, ny);
    if (!show || dist < 0.055) {
      aimReticleEl.hidden = true;
      aimTetherEl.hidden = true;
      return;
    }
    const px = 50 + nx * 50;
    const py = 50 + ny * 50;
    aimReticleEl.hidden = false;
    aimTetherEl.hidden = false;
    aimReticleEl.style.left = `${px.toFixed(2)}%`;
    aimReticleEl.style.top = `${py.toFixed(2)}%`;
    const line = aimTetherEl.querySelector('[data-flight-aim-line]');
    if (line) {
      line.setAttribute('x2', `${px.toFixed(2)}%`);
      line.setAttribute('y2', `${py.toFixed(2)}%`);
    }
  }

  function setMouseAimMode(enabled, announce = false) {
    mouseAim.enabled = Boolean(enabled);
    if (!mouseAim.enabled) {
      mouseAim.x = 0;
      mouseAim.y = 0;
      mouseAim.active = false;
    }
    if (steerModeBtnEl) {
      steerModeBtnEl.setAttribute('aria-pressed', String(mouseAim.enabled));
      const lbl = steerModeBtnEl.querySelector('[data-flight-steer-label]');
      if (lbl) lbl.textContent = mouseAim.enabled ? 'Mouse Aim' : 'Free Cam';
    }
    updateAimReticleVisual(mouseAim.x, mouseAim.y);
    if (announce) {
      announceStatus(mouseAim.enabled
        ? 'Mouse Aim engaged · Move cursor to pitch & bank, drag to orbit'
        : 'Free Cam mode · Drag to orbit, fly with WASD / Space / C');
    }
  }

  function wireHudEvents() {
    listen(hudEl.querySelector('[data-flight-open-hangar]'), 'click', () => openHangar());
    listen(steerModeBtnEl, 'click', () => setMouseAimMode(!mouseAim.enabled, true));
    listen(hudEl.querySelector('[data-flight-camera]'), 'click', () => cycleCameraMode());
    listen(basemapBtnEl, 'click', () => {
      if (!globe?.setBasemap || !globe?.getBasemap) return;
      const next = globe.getBasemap() === 'minimap' ? 'artwork' : 'minimap';
      const applied = globe.setBasemap(next);
      const isSat = applied === 'minimap';
      basemapBtnEl.setAttribute('aria-pressed', String(isSat));
      basemapBtnEl.querySelector('span').textContent = isSat ? 'Sat' : 'Art';
    });
    listen(soundBtnEl, 'click', () => toggleAudioMute());
    listen(ascendBtnEl, 'click', () => launchSpaceSim());
    listen(hudEl.querySelector('[data-flight-exit]'), 'click', () => stop());

    // Pointer orbit drag + Space-Sim-style Mouse Aim-Follow steering on the 3D canvas
    listen(canvasEl, 'contextmenu', event => {
      if (active) {
        event.preventDefault();
        event.stopPropagation();
      }
    });
    listen(canvasEl, 'pointerdown', event => {
      if (!active || hangarOpen) return;
      if (event.button !== 0 && event.button !== 2 && event.pointerType !== 'touch') return;
      event.stopPropagation();
      audio.resume();
      orbitOffset.dragging = true;
      orbitOffset.recentering = false;
      orbitOffset.pointerId = event.pointerId;
      orbitOffset.lastX = event.clientX;
      orbitOffset.lastY = event.clientY;
      orbitOffset.idleTime = 0;
      mouseAim.x = 0;
      mouseAim.y = 0;
      mouseAim.active = false;
      mouseAim.needsFreshMove = true;
      mouseAim.anchorX = event.clientX;
      mouseAim.anchorY = event.clientY;
      updateAimReticleVisual(0, 0);
      try { canvasEl.setPointerCapture?.(event.pointerId); } catch { /* ignore */ }
    });
    listen(canvasEl, 'pointermove', event => {
      if (!active || hangarOpen) return;
      if (orbitOffset.dragging && event.pointerId === orbitOffset.pointerId) {
        event.stopPropagation();
        const dx = event.clientX - orbitOffset.lastX;
        const dy = event.clientY - orbitOffset.lastY;
        orbitOffset.lastX = event.clientX;
        orbitOffset.lastY = event.clientY;
        orbitOffset.idleTime = 0;
        orbitOffset.targetYaw = normalizeYaw(orbitOffset.targetYaw - dx * 0.0085);
        // Full true-3D vertical orbit range (-1.08 rad looking steeply UP under ship -> +1.36 rad overhead)
        orbitOffset.targetPitch = clamp(orbitOffset.targetPitch + dy * 0.0068, -1.08, 1.36);
        return;
      }
      if (mouseAim.enabled && !isTouchDevice && event.pointerType !== 'touch') {
        if (performance.now() < mouseAim.keyboardLockUntil) return;
        if (mouseAim.needsFreshMove) {
          if (Math.hypot(event.clientX - mouseAim.anchorX, event.clientY - mouseAim.anchorY) < 6) return;
          mouseAim.needsFreshMove = false;
        }
        const rect = canvasEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          mouseAim.x = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
          mouseAim.y = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
          mouseAim.active = true;
          updateAimReticleVisual(mouseAim.x, mouseAim.y);
          if (controlsHintEl && !controlsHintEl.dataset.faded && Math.hypot(mouseAim.x, mouseAim.y) > 0.14) {
            controlsHintEl.dataset.faded = 'true';
          }
        }
      }
    });
    listen(canvasEl, 'pointerleave', () => {
      mouseAim.x = 0;
      mouseAim.y = 0;
      mouseAim.active = false;
      updateAimReticleVisual(0, 0);
    });
    const endOrbit = event => {
      if (!orbitOffset.dragging || event.pointerId !== orbitOffset.pointerId) return;
      event.stopPropagation();
      orbitOffset.dragging = false;
      orbitOffset.pointerId = null;
      mouseAim.x = 0;
      mouseAim.y = 0;
      mouseAim.active = false;
      mouseAim.needsFreshMove = true;
      mouseAim.anchorX = event.clientX;
      mouseAim.anchorY = event.clientY;
      updateAimReticleVisual(0, 0);
    };
    listen(canvasEl, 'pointerup', endOrbit);
    listen(canvasEl, 'pointercancel', endOrbit);
    listen(canvasEl, 'lostpointercapture', endOrbit);
    listen(canvasEl, 'dblclick', event => {
      if (!active) return;
      event.stopPropagation();
      orbitOffset.targetYaw = 0;
      orbitOffset.targetPitch = 0;
      orbitOffset.recentering = true;
      announceStatus('Camera centered behind ship');
    });

    // Wheel adjusts throttle smoothly
    listen(canvasEl, 'wheel', event => {
      if (!active) return;
      event.preventDefault();
      event.stopPropagation();
      const delta = -Math.sign(event.deltaY) * 0.06;
      physics.throttle = clamp(physics.throttle + delta, 0, 1);
      syncTouchThrottleSlider();
    }, { passive: false });

    // Mobile virtual steering thumbstick
    const pad = hudEl.querySelector('[data-touch-pad]');
    const knob = hudEl.querySelector('[data-touch-knob]');
    let padPointerId = null;
    const updatePad = (clientX, clientY) => {
      const rect = pad.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = Math.max(24, rect.width * 0.38);
      const dx = clamp((clientX - cx) / maxR, -1, 1);
      const dy = clamp((clientY - cy) / maxR, -1, 1);
      touchInput.steerX = dx;
      touchInput.climbY = -dy;
      knob.style.transform = `translate(${(dx * maxR).toFixed(1)}px, ${(dy * maxR).toFixed(1)}px)`;
    };
    listen(pad, 'pointerdown', event => {
      if (padPointerId !== null) return;
      audio.resume();
      padPointerId = event.pointerId;
      try { pad.setPointerCapture?.(event.pointerId); } catch { /* ignore */ }
      updatePad(event.clientX, event.clientY);
    });
    listen(pad, 'pointermove', event => {
      if (padPointerId === null || event.pointerId !== padPointerId) return;
      updatePad(event.clientX, event.clientY);
    });
    const resetPad = event => {
      if (padPointerId === null || event.pointerId !== padPointerId) return;
      padPointerId = null;
      touchInput.steerX = 0;
      touchInput.climbY = 0;
      knob.style.transform = 'translate(0px, 0px)';
    };
    listen(pad, 'pointerup', resetPad);
    listen(pad, 'pointercancel', resetPad);
    listen(pad, 'lostpointercapture', resetPad);

    // Touch throttle slider & action buttons
    const throttleRange = hudEl.querySelector('[data-touch-throttle]');
    listen(throttleRange, 'input', () => {
      touchInput.directThrottle = clamp(Number(throttleRange.value) / 100, 0, 1);
    });
    const bindHoldBtn = (selector, prop) => {
      const btn = hudEl.querySelector(selector);
      if (!btn) return;
      listen(btn, 'pointerdown', () => { audio.resume(); touchInput[prop] = true; btn.setAttribute('data-held', 'true'); });
      const release = () => { touchInput[prop] = false; btn.removeAttribute('data-held'); };
      listen(btn, 'pointerup', release);
      listen(btn, 'pointercancel', release);
      listen(btn, 'pointerleave', release);
    };
    bindHoldBtn('[data-touch-boost]', 'boost');
    bindHoldBtn('[data-touch-climb]', 'climbBtn');
    bindHoldBtn('[data-touch-descend]', 'descendBtn');

    // Keyboard controls while flying
    const STEER_OR_PITCH_KEYS = new Set(['KeyA', 'KeyD', 'KeyQ', 'KeyE', 'KeyC', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
    listen(window, 'keydown', event => {
      if (!active || hangarOpen || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'Escape') {
        event.preventDefault();
        stop();
        return;
      }
      if (event.target?.closest?.('input, textarea, select, [contenteditable]')) return;
      const code = event.code;
      if (event.repeat && !keys.has(code)) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyC', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(code)) {
        event.preventDefault();
        audio.resume();
        keys.add(code);
        touchInput.directThrottle = null;
        if (STEER_OR_PITCH_KEYS.has(code)) {
          // Keyboard always takes immediate priority over Mouse Aim so releasing C/Space never snaps back to cursor!
          mouseAim.x = 0;
          mouseAim.y = 0;
          mouseAim.active = false;
          mouseAim.keyboardLockUntil = performance.now() + 450;
          updateAimReticleVisual(0, 0);
        }
        if (controlsHintEl && !controlsHintEl.dataset.faded) {
          controlsHintEl.dataset.faded = 'true';
        }
        return;
      }
      if (code === 'KeyX') {
        event.preventDefault();
        physics.throttle = 0;
        touchInput.directThrottle = null;
        syncTouchThrottleSlider();
        announceStatus('Airbrake · Hover');
      } else if (code === 'Tab') {
        event.preventDefault();
        setMouseAimMode(!mouseAim.enabled, true);
      } else if (code === 'KeyV') {
        event.preventDefault();
        cycleCameraMode();
      } else if (code === 'KeyR') {
        event.preventDefault();
        orbitOffset.targetYaw = 0;
        orbitOffset.targetPitch = 0;
        orbitOffset.recentering = true;
        announceStatus('Camera centered behind ship');
      } else if (code === 'KeyM') {
        event.preventDefault();
        toggleAudioMute();
      } else if (code === 'KeyH') {
        event.preventDefault();
        openHangar();
      }
    });
    listen(window, 'keyup', event => {
      keys.delete(event.code);
    });
    resetControls = () => {
      keys.clear();
      padPointerId = null;
      knob.style.transform = 'translate(0px, 0px)';
      for (const button of hudEl.querySelectorAll('[data-held]')) button.removeAttribute('data-held');
      Object.assign(touchInput, { steerX: 0, climbY: 0, directThrottle: null, boost: false, climbBtn: false, descendBtn: false });
      orbitOffset.dragging = false;
      orbitOffset.pointerId = null;
      mouseAim.x = 0;
      mouseAim.y = 0;
      mouseAim.active = false;
      updateAimReticleVisual(0, 0);
    };
    listen(window, 'blur', resetControls);
    listen(doc, 'visibilitychange', () => {
      if (doc.hidden) resetControls();
    });
  }

  function syncTouchThrottleSlider() {
    const slider = hudEl?.querySelector('[data-touch-throttle]');
    if (slider) slider.value = String(Math.round(physics.throttle * 100));
  }

  function cycleCameraMode() {
    cameraModeIndex = (cameraModeIndex + 1) % FLIGHT_CAMERA_MODES.length;
    orbitOffset.targetYaw = 0;
    orbitOffset.targetPitch = 0;
    orbitOffset.yaw = 0;
    orbitOffset.pitch = 0;
    orbitOffset.recentering = false;
    chaseCam.snapped = false;
    const mode = FLIGHT_CAMERA_MODES[cameraModeIndex];
    if (cameraBtnEl) cameraBtnEl.textContent = mode.label;
    announceStatus(`Camera: ${mode.label}`);
  }

  function toggleAudioMute() {
    const nextMuted = !audio.isMuted();
    audio.setMuted(nextMuted);
    if (soundBtnEl) {
      soundBtnEl.setAttribute('aria-pressed', String(!nextMuted));
      soundBtnEl.querySelector('span').textContent = nextMuted ? 'Muted' : 'Audio';
    }
  }

  function announceStatus(msg) {
    if (!statusBannerEl) return;
    statusBannerEl.textContent = msg;
    statusBannerEl.classList.add('is-visible');
    clearTimeout(statusBannerEl._timer);
    statusBannerEl._timer = setTimeout(() => {
      statusBannerEl?.classList.remove('is-visible');
    }, 2200);
  }

  // ── Three.js Transparent Stage Setup ──────────────────────────────────
  async function ensureThreeScene() {
    if (renderer && scene && camera) return;
    THREE = await loadThreeEngine();

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(58, 1, 0.08, 2600);
    camera.position.set(0, 0.34, 2.2);
    flightViewProjMat = new THREE.Matrix4();
    flightInvViewProjMat = new THREE.Matrix4();
    chaseCam.pos = new THREE.Vector3(0, 0.34, 2.2);
    chaseCam.look = new THREE.Vector3(0, 0.02, -0.3);
    chaseCam.up = new THREE.Vector3(0, 1, 0);
    chaseCam.snapped = false;

    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    if (THREE.ACESFilmicToneMapping !== undefined) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.16;
    }

    // Heroic 4-point aviation lighting rig so dark feathered mounts & Legion hulls pop vividly against deep oceans
    const ambient = new THREE.AmbientLight(0xe4ecff, 1.05);
    scene.add(ambient);
    if (THREE.HemisphereLight) {
      const hemi = new THREE.HemisphereLight(0xf8f1ff, 0x403558, 1.18);
      scene.add(hemi);
    }
    sunKeyLight = new THREE.DirectionalLight(0xfff3d6, 2.48);
    sunKeyLight.position.set(-4.5, 7.6, 5.6);
    scene.add(sunKeyLight);

    const skyFill = new THREE.DirectionalLight(0xc8dcff, 1.12);
    skyFill.position.set(5.2, 4.0, 4.2);
    scene.add(skyFill);

    const rim = new THREE.DirectionalLight(0xffe9c2, 1.88);
    rim.position.set(2.2, 4.8, -5.8);
    scene.add(rim);

    vehiclePivot = new THREE.Group();
    scene.add(vehiclePivot);

    // Multi-layered world-locked 3D atmospheric sky clouds + upper zenith starfield
    buildSkyClouds();
    buildSkyStars();
    buildCosmicWorldRig();

    // Boost/high-speed-only radial speed lines radiating outward from the center vanishing point
    buildWindStreaks();
    resizeThree();

    if (typeof ResizeObserver === 'function' && !resizeObserver) {
      resizeObserver = new ResizeObserver(() => resizeThree());
      resizeObserver.observe(overlayRoot);
    }
  }

  function resizeThree() {
    if (!renderer || !camera || !overlayRoot) return;
    const w = Math.max(1, overlayRoot.clientWidth || window.innerWidth || 1);
    const h = Math.max(1, overlayRoot.clientHeight || window.innerHeight || 1);
    lastViewportW = w;
    lastViewportH = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function createSoftExhaustTexture() {
    if (softExhaustTexture || !THREE?.CanvasTexture) return softExhaustTexture;
    const c = doc.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext?.('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      grad.addColorStop(0.32, 'rgba(255, 255, 255, 0.58)');
      grad.addColorStop(0.68, 'rgba(255, 255, 255, 0.16)');
      grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    }
    softExhaustTexture = new THREE.CanvasTexture(c);
    return softExhaustTexture;
  }

  function createCloudPuffTexture() {
    if (cloudPuffTexture || !THREE?.CanvasTexture) return cloudPuffTexture;
    const size = 256;
    const c = doc.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext?.('2d');
    if (ctx) {
      ctx.clearRect(0, 0, size, size);
      // Soft multi-lobe volumetric cumulus cluster: warm sunlit crown + soft shadowed base, zero hard edges
      const lobes = [
        { x: 0.50, y: 0.44, r: 0.30, a: 0.62 },
        { x: 0.36, y: 0.52, r: 0.25, a: 0.52 },
        { x: 0.65, y: 0.51, r: 0.24, a: 0.52 },
        { x: 0.44, y: 0.36, r: 0.21, a: 0.48 },
        { x: 0.58, y: 0.38, r: 0.20, a: 0.44 },
        { x: 0.25, y: 0.58, r: 0.18, a: 0.34 },
        { x: 0.75, y: 0.57, r: 0.18, a: 0.34 },
        { x: 0.50, y: 0.58, r: 0.27, a: 0.42 },
      ];
      for (const l of lobes) {
        const cx = l.x * size;
        const cy = l.y * size;
        const r = l.r * size;
        const grad = ctx.createRadialGradient(cx, cy - r * 0.14, r * 0.04, cx, cy, r);
        grad.addColorStop(0.0, `rgba(255, 255, 255, ${l.a})`);
        grad.addColorStop(0.45, `rgba(248, 251, 255, ${(l.a * 0.64).toFixed(3)})`);
        grad.addColorStop(0.78, `rgba(235, 244, 255, ${(l.a * 0.18).toFixed(3)})`);
        grad.addColorStop(1.0, 'rgba(235, 244, 255, 0.0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, TAU);
        ctx.fill();
      }
    }
    cloudPuffTexture = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) cloudPuffTexture.colorSpace = THREE.SRGBColorSpace;
    return cloudPuffTexture;
  }

  function buildSkyClouds() {
    if (!THREE || !scene || !THREE.ShaderMaterial || !THREE.BufferGeometry || !THREE.Mesh) return;
    if (cloudField) return;

    const CLOUD_SPAN = 64.0;
    const puffs = [];

    // Deterministic pseudo-random generator so cloud banks are rich and evenly distributed every launch
    let seed = 42197;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (const layer of FLIGHT_CLOUD_LAYERS) {
      for (let c = 0; c < layer.clusters; c++) {
        const angle = (c / layer.clusters) * TAU + (rand() - 0.5) * 0.45;
        const dist = (0.16 + Math.sqrt(rand()) * 0.82) * CLOUD_SPAN;
        const cx = Math.cos(angle) * dist;
        const cz = Math.sin(angle) * dist;
        const altFt = lerp(layer.minAltFt, layer.maxAltFt, rand());
        const driftX = (rand() - 0.5) * 0.14;
        const driftZ = (rand() - 0.5) * 0.10;

        for (let p = 0; p < layer.puffsPerCluster; p++) {
          const spread = layer.baseSize * 0.65;
          const ox = (p === 0 ? 0 : (rand() - 0.5) * 2 * spread);
          const oz = (p === 0 ? 0 : (rand() - 0.5) * 2 * spread);
          const oyFt = (p === 0 ? 0 : (rand() - 0.42) * 320);
          puffs.push({
            wx: cx + ox,
            wz: cz + oz,
            driftOffsetX: 0,
            driftOffsetZ: 0,
            altFt: Math.max(900, altFt + oyFt),
            size: (layer.baseSize + rand() * layer.sizeJitter) * 1.25,
            opacity: layer.opacity * (0.78 + rand() * 0.36),
            rot: (rand() - 0.5) * 0.32,
            shade: 0.38 + rand() * 0.62,
            driftX,
            driftZ,
          });
        }
      }
    }

    const total = puffs.length;
    const positions = new Float32Array(total * 4 * 3);
    const corners = new Float32Array(total * 4 * 2);
    const uvs = new Float32Array(total * 4 * 2);
    const metas = new Float32Array(total * 4 * 4);
    const indices = new Uint16Array(total * 6);

    const quadCorners = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
    const quadUvs = [[0, 0], [1, 0], [1, 1], [0, 1]];

    const initShipAlt = altitudeToWorldHeight(2400);
    for (let i = 0; i < total; i++) {
      const pf = puffs[i];
      const vBase = i * 4;
      const initY = altitudeToWorldHeight(pf.altFt) - initShipAlt;
      for (let v = 0; v < 4; v++) {
        const vi = vBase + v;
        positions[vi * 3 + 0] = pf.wx;
        positions[vi * 3 + 1] = initY;
        positions[vi * 3 + 2] = pf.wz;

        corners[vi * 2 + 0] = quadCorners[v][0];
        corners[vi * 2 + 1] = quadCorners[v][1];

        uvs[vi * 2 + 0] = quadUvs[v][0];
        uvs[vi * 2 + 1] = quadUvs[v][1];

        metas[vi * 4 + 0] = pf.size;
        metas[vi * 4 + 1] = pf.opacity;
        metas[vi * 4 + 2] = pf.rot;
        metas[vi * 4 + 3] = pf.shade;
      }
      const idxBase = i * 6;
      indices[idxBase + 0] = vBase + 0;
      indices[idxBase + 1] = vBase + 1;
      indices[idxBase + 2] = vBase + 2;
      indices[idxBase + 3] = vBase + 0;
      indices[idxBase + 4] = vBase + 2;
      indices[idxBase + 5] = vBase + 3;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('aCorner', new THREE.BufferAttribute(corners, 2));
    geom.setAttribute('aUv', new THREE.BufferAttribute(uvs, 2));
    geom.setAttribute('aMeta', new THREE.BufferAttribute(metas, 4));
    geom.setIndex(new THREE.BufferAttribute(indices, 1));

    const tex = createCloudPuffTexture();
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: tex },
        uSpan: { value: CLOUD_SPAN },
        uAtmoFade: { value: 1.0 },
        uTopColor: { value: new THREE.Color('#fffaf0') },
        uBottomColor: { value: new THREE.Color('#9db7d8') },
      },
      vertexShader: `
        attribute vec2 aCorner;
        attribute vec2 aUv;
        attribute vec4 aMeta;
        uniform float uSpan;
        uniform float uAtmoFade;
        varying vec2 vUv;
        varying float vAlpha;
        varying float vShade;
        void main() {
          vUv = aUv;
          float sz = aMeta.x;
          float baseOp = aMeta.y;
          float ang = aMeta.z;
          vShade = aMeta.w;

          float c = cos(ang);
          float s = sin(ang);
          vec2 rotCorner = vec2(
            aCorner.x * c - aCorner.y * s,
            aCorner.x * s + aCorner.y * c
          );
          vec2 scaled = rotCorner * vec2(sz * 1.65, sz * 0.92);

          // Horizon-locked world-space cloud basis (NEVER tilts or rolls with camera angle!)
          vec3 toCam = cameraPosition - position;
          vec3 horizDir = vec3(toCam.x, 0.0, toCam.z);
          float hLen = length(horizDir);
          vec3 viewHoriz = hLen > 0.001 ? horizDir / hLen : vec3(0.0, 0.0, 1.0);
          vec3 worldRight = normalize(cross(vec3(0.0, 1.0, 0.0), viewHoriz));

          // Smoothly flatten into horizontal cloud strata when viewed steeply from above or below
          float camDist = max(length(toCam), 0.001);
          float elev = clamp(abs(toCam.y) / camDist, 0.0, 1.0);
          vec3 flatDepth = viewHoriz * (toCam.y >= 0.0 ? 1.0 : -1.0);
          vec3 cloudUp = normalize(mix(vec3(0.0, 1.0, 0.0), flatDepth, elev * 0.78));
          vec3 worldPos = position + worldRight * scaled.x + cloudUp * scaled.y;

          float nearFade = smoothstep(1.5, 5.2, camDist);
          float horizDist = length(position.xz);
          float farFade = 1.0 - smoothstep(uSpan * 0.56, uSpan * 0.96, horizDist);
          float vertFade = 1.0 - smoothstep(46.0, 96.0, abs(position.y));

          vAlpha = baseOp * nearFade * farFade * vertFade * uAtmoFade;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uTopColor;
        uniform vec3 uBottomColor;
        varying vec2 vUv;
        varying float vAlpha;
        varying float vShade;
        void main() {
          if (vAlpha < 0.004) discard;
          vec4 tex = texture2D(uMap, vUv);
          float a = tex.a * vAlpha;
          if (a < 0.004) discard;
          float sunGrad = clamp(vUv.y * 0.72 + vShade * 0.32, 0.0, 1.0);
          vec3 col = mix(uBottomColor, uTopColor, sunGrad);
          gl_FragColor = vec4(col, a);
        }
      `,
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    scene.add(mesh);
    cloudField = {
      mesh,
      puffs,
      span: CLOUD_SPAN,
      realmKey: '',
    };
  }

  function buildSkyStars() {
    if (!THREE || !scene || !THREE.Points || !THREE.PointsMaterial || skyStars) return;
    const count = 260;
    const pos = new Float32Array(count * 3);
    let seed = 918273;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      const theta = rand() * TAU;
      const phi = 0.08 + rand() * 1.12; // Upper hemisphere sky dome
      const r = 90 + rand() * 30;
      pos[i * 3 + 0] = Math.cos(theta) * Math.sin(phi) * r;
      pos[i * 3 + 1] = Math.cos(phi) * r;
      pos[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xf4edff,
      map: createSoftExhaustTexture() || null,
      alphaTest: 0.01,
      size: 0.95,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    skyStars = new THREE.Points(geom, mat);
    skyStars.frustumCulled = false;
    skyStars.renderOrder = 0;
    scene.add(skyStars);
  }

  // ── Universal 3D Cosmic World Renderer (All 56 Non-Core Planets, Moons & Realms) ──
  function deriveCosmicBiomeColors(body) {
    const atmo = new THREE.Color(body?.atmosphereColor || '#58c8ff');
    const type = String(body?.type || 'pristine').toLowerCase();
    const zenith = new THREE.Color('#050b1c').lerp(atmo, 0.16);
    const horizon = atmo.clone().multiplyScalar(0.68).lerp(new THREE.Color('#c8e4ff'), 0.24);
    const groundTint = atmo.clone().lerp(new THREE.Color('#5a6b80'), 0.54);
    let glowMode = 0.0; // 0 = pristine/ocean, 1 = fel/volcanic, 2 = void/arcane, 3 = lunar/barren
    if (type === 'legion-corrupted') {
      zenith.set('#050e0a').lerp(atmo, 0.14);
      horizon.copy(atmo).multiplyScalar(0.58).lerp(new THREE.Color('#e8b474'), 0.20);
      glowMode = 1.0;
    } else if (type === 'void-shattered') {
      zenith.set('#08051a').lerp(atmo, 0.18);
      horizon.copy(atmo).multiplyScalar(0.64).lerp(new THREE.Color('#d2b0ff'), 0.22);
      glowMode = 2.0;
    } else if (type === 'moon') {
      zenith.set('#03060e').lerp(atmo, 0.08);
      horizon.copy(atmo).multiplyScalar(0.45).lerp(new THREE.Color('#9ab2d4'), 0.22);
      glowMode = 3.0;
    } else if (type === 'titan' || type === 'station') {
      zenith.set('#0b0a1c').lerp(atmo, 0.16);
      horizon.copy(atmo).multiplyScalar(0.62).lerp(new THREE.Color('#f7e4b5'), 0.26);
      glowMode = 2.0;
    }
    return { atmo, zenith, horizon, groundTint, glowMode };
  }

  function buildCosmicWorldRig() {
    if (!THREE || !scene || cosmicWorldRig || !THREE.ShaderMaterial || !THREE.SphereGeometry) return;

    const group = new THREE.Group();
    group.visible = false;
    group.frustumCulled = false;

    // 1. Custom GLSL No Man's Sky Atmospheric Scattering Sky Dome (dissolves to starry cosmos with altitude)
    const skyGeo = new THREE.SphereGeometry(1400, 48, 32);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenithColor: { value: new THREE.Color('#0a1b3d') },
        uHorizonColor: { value: new THREE.Color('#74b8ec') },
        uAtmoColor: { value: new THREE.Color('#54c8ff') },
        uSpaceMix: { value: 0.0 },
        uSunDir: { value: new THREE.Vector3(-0.48, 0.62, -0.62).normalize() },
        uTime: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uAtmoColor;
        uniform float uSpaceMix;
        uniform vec3 uSunDir;
        uniform float uTime;
        varying vec3 vDir;

        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        vec3 hash33(vec3 p) {
          p = fract(p * vec3(0.1031, 0.1030, 0.0973));
          p += dot(p, p.yxz + 33.33);
          return fract((p.xxy + p.yxx) * p.zyx);
        }

        float starLayer(vec3 dir, float scale, float threshold, float radius, float timeScale) {
          vec3 p = dir * scale;
          vec3 cell = floor(p);
          vec3 f = fract(p) - 0.5;
          vec3 rnd = hash33(cell);
          float presence = smoothstep(threshold, 0.9995, rnd.x);
          vec3 jitter = (rnd - 0.5) * 0.55;
          float dist = length(f - jitter);
          float dotMask = smoothstep(radius, radius * 0.14, dist);
          float twinkle = 0.72 + 0.28 * sin(uTime * timeScale + rnd.y * 62.8318);
          return presence * dotMask * twinkle;
        }

        void main() {
          vec3 d = normalize(vDir);
          float up = clamp(d.y, -1.0, 1.0);
          float hBand = pow(clamp(1.0 - abs(up + 0.02), 0.0, 1.0), 5.2);
          float skyGrad = smoothstep(-0.04, 0.34, up);
          vec3 atmoSky = mix(uHorizonColor, uZenithColor, skyGrad);
          atmoSky += uAtmoColor * hBand * 0.26;

          // Deep cosmos crisp pinpoint starfield & subtle nebula glow emerging smoothly with altitude
          vec3 spaceCol = vec3(0.012, 0.018, 0.040) + uAtmoColor * 0.04 * pow(hBand, 2.2);
          float starBright = starLayer(d, 130.0, 0.968, 0.16, 1.9);
          float starFine = starLayer(d, 260.0, 0.976, 0.20, 2.6) * 0.62;
          float star = clamp(starBright + starFine, 0.0, 1.4);
          float starVis = smoothstep(0.08, 0.38, up) * (0.28 + uSpaceMix * 0.92);
          vec3 starCol = mix(vec3(0.86, 0.93, 1.0), vec3(1.0, 0.95, 0.88), hash31(floor(d * 130.0)));
          spaceCol += starCol * star * 1.35;

          // Sun disk & Mie corona glow
          float sunCos = max(0.0, dot(d, normalize(uSunDir)));
          float sunGlow = pow(sunCos, 28.0) * 0.36 + pow(sunCos, 280.0) * 1.05;
          vec3 col = mix(atmoSky, spaceCol, clamp(uSpaceMix, 0.0, 1.0));
          col += starCol * star * starVis * (1.0 - uSpaceMix);
          col += mix(uHorizonColor, vec3(1.0, 0.95, 0.85), 0.76) * sunGlow;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    skyMesh.frustumCulled = false;
    skyMesh.renderOrder = -3;
    group.add(skyMesh);

    // 2. Colossal Curved 3D Planetary Sphere (R = FLIGHT_PLANET_RADIUS = 240) with micro-relief & biome shading
    const planetPivot = new THREE.Group();
    planetPivot.position.set(0, -FLIGHT_PLANET_RADIUS - 12, 0);
    group.add(planetPivot);

    const planetGeo = new THREE.SphereGeometry(FLIGHT_PLANET_RADIUS, 96, 64);
    const planetMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: null },
        uHasMap: { value: 0.0 },
        uAtmoColor: { value: new THREE.Color('#54c8ff') },
        uGroundTint: { value: new THREE.Color('#4a6e82') },
        uSunDir: { value: new THREE.Vector3(-0.48, 0.68, -0.55).normalize() },
        uSpaceMix: { value: 0.0 },
        uGlowMode: { value: 0.0 },
        uTime: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vLocalPos;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vLocalPos = normalize(position);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uHasMap;
        uniform vec3 uAtmoColor;
        uniform vec3 uGroundTint;
        uniform vec3 uSunDir;
        uniform float uSpaceMix;
        uniform float uGlowMode;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vLocalPos;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;

        float pHash(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float pNoise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          float n000 = pHash(i);
          float n100 = pHash(i + vec3(1.0, 0.0, 0.0));
          float n010 = pHash(i + vec3(0.0, 1.0, 0.0));
          float n110 = pHash(i + vec3(1.0, 1.0, 0.0));
          float n001 = pHash(i + vec3(0.0, 0.0, 1.0));
          float n101 = pHash(i + vec3(1.0, 0.0, 1.0));
          float n011 = pHash(i + vec3(0.0, 1.0, 1.0));
          float n111 = pHash(i + vec3(1.0, 1.0, 1.0));
          return mix(
            mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
            mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
            f.z
          );
        }

        float fbm(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * pNoise(p);
            p = p * 2.15 + vec3(7.3, -4.1, 5.9);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);

          // Multi-scale procedural terrain detail so low-altitude flight looks sharp & geological
          float detailMacro = fbm(vLocalPos * 14.0);
          float detailMicro = fbm(vLocalPos * 62.0);
          float ridge = 1.0 - abs(detailMicro * 2.0 - 1.0);
          float relief = (detailMacro * 0.65 + ridge * 0.35);

          vec3 texCol = uHasMap > 0.5
            ? texture2D(uMap, vUv).rgb
            : mix(uGroundTint * 0.55, uGroundTint * 1.25, relief);

          // Crisp micro-contrast modulation from terrain ridges
          texCol *= (0.76 + relief * 0.48);

          // Biome-specific emissive veins (fel magma on Legion worlds, void rifts on Void worlds)
          vec3 emissive = vec3(0.0);
          if (uGlowMode > 0.5 && uGlowMode < 1.5) {
            float crack = smoothstep(0.76, 0.90, ridge) * (0.75 + 0.25 * sin(uTime * 2.4 + detailMacro * 9.0));
            emissive = uAtmoColor * crack * 0.52;
          } else if (uGlowMode >= 1.5 && uGlowMode < 2.5) {
            float rift = smoothstep(0.78, 0.92, ridge);
            emissive = uAtmoColor * rift * 0.42;
          }

          // Lambertian + subtle relief lighting + specular sheen
          float ndl = max(0.0, dot(N, L));
          float hemi = 0.34 + 0.66 * smoothstep(-0.35, 0.75, ndl);
          vec3 lit = texCol * (0.30 + hemi * 0.88) + emissive;

          // Aerial perspective & curved atmospheric Rayleigh/Mie rim glow
          float fresnel = pow(clamp(1.0 - max(0.0, dot(N, V)), 0.0, 1.0), 2.8);
          float distFade = clamp(length(cameraPosition - vWorldPos) / 360.0, 0.0, 1.0);
          float hazeAmt = clamp(fresnel * (0.68 - uSpaceMix * 0.14) + distFade * (0.28 * (1.0 - uSpaceMix * 0.65)), 0.0, 0.88);
          vec3 col = mix(lit, uAtmoColor * 1.15, hazeAmt);
          col += uAtmoColor * pow(fresnel, 4.2) * (0.55 + uSpaceMix * 0.45);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const planetMesh = new THREE.Mesh(planetGeo, planetMat);
    planetMesh.frustumCulled = false;
    planetMesh.renderOrder = -2;
    planetPivot.add(planetMesh);

    // 3. Outer Glowing Atmospheric Limb Halo Shell (makes climbing to orbit look just like No Man's Sky!)
    const haloGeo = new THREE.SphereGeometry(FLIGHT_PLANET_RADIUS * 1.018, 64, 48);
    const haloMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uAtmoColor: { value: new THREE.Color('#54c8ff') },
        uSpaceMix: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uAtmoColor;
        uniform float uSpaceMix;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = pow(clamp(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 0.0, 1.0), 4.0);
          float alpha = rim * (0.24 + uSpaceMix * 0.44);
          gl_FragColor = vec4(uAtmoColor * 1.15, alpha);
        }
      `,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.frustumCulled = false;
    haloMesh.renderOrder = -1;
    planetPivot.add(haloMesh);

    scene.add(group);
    cosmicWorldRig = {
      group,
      skyMesh,
      skyMat,
      planetPivot,
      planetMesh,
      planetMat,
      haloMesh,
      haloMat,
      texture: null,
      qHeading: new THREE.Quaternion(),
      qLat: new THREE.Quaternion(),
      qLon: new THREE.Quaternion(),
      axisX: new THREE.Vector3(1, 0, 0),
      axisY: new THREE.Vector3(0, 1, 0),
    };
  }

  function clearCosmicWorld() {
    activeCosmicBody = null;
    if (cosmicWorldRig) {
      cosmicWorldRig.group.visible = false;
    }
    if (hostElement) {
      delete hostElement.dataset.cosmicFlight;
    }
    if (overlayRoot) {
      delete overlayRoot.dataset.cosmicWorld;
    }
    if (basemapBtnEl) basemapBtnEl.hidden = false;
  }

  function configureCosmicWorld(bodyId, systemId = '') {
    const cleanId = String(bodyId || '').trim().toLowerCase();
    if (!cleanId || CORE_ATLAS_FLIGHT_WORLDS.has(cleanId)) {
      clearCosmicWorld();
      return null;
    }
    const body = getCosmosBodyById(cleanId);
    if (!body) {
      clearCosmicWorld();
      return null;
    }
    const resolvedSys = systemId || body.systemId || 'azeroth-system';
    const sysObj = getCosmosSystemById(resolvedSys);
    activeCosmicBody = {
      ...body,
      systemId: resolvedSys,
      systemName: sysObj?.name || body.systemName || 'Great Dark Beyond',
    };

    if (hostElement) hostElement.dataset.cosmicFlight = 'true';
    if (overlayRoot) overlayRoot.dataset.cosmicWorld = 'true';
    if (basemapBtnEl) basemapBtnEl.hidden = true;

    if (cosmicWorldRig) {
      const { atmo, zenith, horizon, groundTint, glowMode } = deriveCosmicBiomeColors(activeCosmicBody);
      cosmicWorldRig.group.visible = true;
      cosmicWorldRig.skyMat.uniforms.uZenithColor.value.copy(zenith);
      cosmicWorldRig.skyMat.uniforms.uHorizonColor.value.copy(horizon);
      cosmicWorldRig.skyMat.uniforms.uAtmoColor.value.copy(atmo);
      cosmicWorldRig.planetMat.uniforms.uAtmoColor.value.copy(atmo);
      cosmicWorldRig.planetMat.uniforms.uGroundTint.value.copy(groundTint);
      cosmicWorldRig.planetMat.uniforms.uGlowMode.value = glowMode;
      cosmicWorldRig.haloMat.uniforms.uAtmoColor.value.copy(atmo);

      if (activeCosmicBody.texture && THREE?.TextureLoader) {
        const tok = ++cosmicLoadToken;
        cosmicTexLoader = cosmicTexLoader || new THREE.TextureLoader();
        cosmicTexLoader.setCrossOrigin?.('anonymous');
        cosmicWorldRig.planetMat.uniforms.uHasMap.value = 0.0;
        cosmicTexLoader.load(
          activeCosmicBody.texture,
          (tex) => {
            if (tok !== cosmicLoadToken || !cosmicWorldRig) {
              tex.dispose?.();
              return;
            }
            if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.anisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 4);
            cosmicWorldRig.texture?.dispose?.();
            cosmicWorldRig.texture = tex;
            cosmicWorldRig.planetMat.uniforms.uMap.value = tex;
            cosmicWorldRig.planetMat.uniforms.uHasMap.value = 1.0;
          },
          undefined,
          () => {
            // Keep procedural biome surface cleanly if texture fails
          },
        );
      } else {
        cosmicWorldRig.planetMat.uniforms.uHasMap.value = 0.0;
      }
    }
    return activeCosmicBody;
  }

  function updateCosmicWorld(shipAltWorld) {
    if (!cosmicWorldRig || !activeCosmicBody) return;
    cosmicWorldRig.group.visible = true;
    const spaceMix = clamp((physics.altitudeFt - 7800) / (16200 - 7800), 0, 1);

    // Keep sky dome centered around camera; position curved planet directly beneath ship at exact world height!
    if (camera) {
      cosmicWorldRig.skyMesh.position.copy(camera.position);
    }
    cosmicWorldRig.planetPivot.position.set(0, -(FLIGHT_PLANET_RADIUS + shipAltWorld), 0);

    // 1:1 spherical globe orientation under the starship matching heading, latitude (pitch) & longitude (yaw)
    cosmicWorldRig.qHeading.setFromAxisAngle(cosmicWorldRig.axisY, physics.heading);
    cosmicWorldRig.qLat.setFromAxisAngle(cosmicWorldRig.axisX, physics.pitch - Math.PI / 2);
    cosmicWorldRig.qLon.setFromAxisAngle(cosmicWorldRig.axisY, -physics.yaw);
    cosmicWorldRig.planetMesh.quaternion
      .copy(cosmicWorldRig.qHeading)
      .multiply(cosmicWorldRig.qLat)
      .multiply(cosmicWorldRig.qLon);

    const ch = Math.cos(physics.heading);
    const sh = Math.sin(physics.heading);
    const sbx = -0.48 * ch - 0.62 * sh;
    const sby = -0.48 * sh + 0.62 * ch;
    cosmicWorldRig.skyMat.uniforms.uSunDir.value.set(sbx, 0.62, -sby).normalize();
    cosmicWorldRig.planetMat.uniforms.uSunDir.value.set(sbx, 0.72, -sby).normalize();

    cosmicWorldRig.skyMat.uniforms.uSpaceMix.value = spaceMix;
    cosmicWorldRig.skyMat.uniforms.uTime.value = physics.flightTime;
    cosmicWorldRig.planetMat.uniforms.uSpaceMix.value = spaceMix;
    cosmicWorldRig.planetMat.uniforms.uTime.value = physics.flightTime;
    cosmicWorldRig.haloMat.uniforms.uSpaceMix.value = spaceMix;
  }

  function updateSkyClouds(dt) {
    if (!cloudField) return;
    const { mesh, puffs, span } = cloudField;
    const uniforms = mesh.material?.uniforms;
    if (!uniforms) return;

    // Smoothly dissolve clouds into upper stratosphere above 13,200 FT -> 16,600 FT
    const atmoFade = clamp(1 - (physics.altitudeFt - 13200) / (16600 - 13200), 0, 1);
    uniforms.uAtmoFade.value = atmoFade;
    mesh.visible = atmoFade > 0.005;
    if (!mesh.visible) return;

    // Tint clouds subtly to match active Warcraft realm or cosmic planet atmosphere
    const worldKey = activeCosmicBody
      ? `cosmic:${activeCosmicBody.id}`
      : String(currentLocation?.world || 'azeroth').toLowerCase();
    if (cloudField.realmKey !== worldKey) {
      cloudField.realmKey = worldKey;
      if (activeCosmicBody) {
        const atmoCol = new THREE.Color(activeCosmicBody.atmosphereColor || '#88ccff');
        const topCol = atmoCol.clone().lerp(new THREE.Color('#ffffff'), 0.58);
        const botCol = atmoCol.clone().multiplyScalar(0.42);
        uniforms.uTopColor.value.copy(topCol);
        uniforms.uBottomColor.value.copy(botCol);
      } else if (worldKey === 'mardum') {
        uniforms.uTopColor.value.set('#b8f5c8');
        uniforms.uBottomColor.value.set('#224634');
      } else if (worldKey === 'outland' || worldKey === 'argus') {
        uniforms.uTopColor.value.set('#e5d4ff');
        uniforms.uBottomColor.value.set('#5a4084');
      } else {
        uniforms.uTopColor.value.set('#fffaf0');
        uniforms.uBottomColor.value.set('#9ab6d8');
      }
    }
    if (activeCosmicBody && (activeCosmicBody.type === 'moon' || activeCosmicBody.type === 'station')) {
      uniforms.uAtmoFade.value = atmoFade * 0.24;
    }

    // Exact world-space cloud positions on concentric spherical shells above the curved planet (NEVER clip underground!)
    const motionMul = reducedMotion ? 0.15 : 1.0;
    const worldX = physics.cloudWorldX || 0;
    const worldZ = physics.cloudWorldZ || 0;
    const heading = physics.heading || 0;
    const posAttr = mesh.geometry.getAttribute('position');
    const arr = posAttr.array;
    const shipAltWorld = altitudeToWorldHeight(physics.altitudeFt);
    const isSphericalWorld = (physics.worldProjection || 'sphere') === 'sphere';
    const planetCenterDist = FLIGHT_PLANET_RADIUS + shipAltWorld;

    for (let i = 0; i < puffs.length; i++) {
      const pf = puffs[i];
      pf.driftOffsetX += pf.driftX * dt * motionMul;
      pf.driftOffsetZ += pf.driftZ * dt * motionMul;

      const dx = wrapCloudCoord(pf.wx + pf.driftOffsetX - worldX, span);
      const dz = wrapCloudCoord(pf.wz + pf.driftOffsetZ - worldZ, span);
      const local = worldToHeadingFrame(dx, dz, heading);
      const puffAltWorld = altitudeToWorldHeight(pf.altFt);
      let y;
      if (isSphericalWorld) {
        const horizDist = Math.hypot(local.x, local.z);
        const theta = horizDist / FLIGHT_PLANET_RADIUS;
        y = (FLIGHT_PLANET_RADIUS + puffAltWorld) * Math.cos(theta) - planetCenterDist;
      } else {
        y = puffAltWorld - shipAltWorld;
      }

      const base = i * 12;
      arr[base + 0] = local.x; arr[base + 1] = y; arr[base + 2] = local.z;
      arr[base + 3] = local.x; arr[base + 4] = y; arr[base + 5] = local.z;
      arr[base + 6] = local.x; arr[base + 7] = y; arr[base + 8] = local.z;
      arr[base + 9] = local.x; arr[base + 10] = y; arr[base + 11] = local.z;
    }
    posAttr.needsUpdate = true;
  }

  function buildWindStreaks() {
    if (!THREE || !scene || reducedMotion || !THREE.LineSegments) return;
    const count = 64;
    const positions = new Float32Array(count * 6);
    const radialMeta = new Float32Array(count * 3); // angle, radius, phase
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TAU + (Math.random() - 0.5) * 0.25;
      const rad = 3.2 + Math.random() * 4.4;
      const phase = Math.random();
      radialMeta[i * 3 + 0] = angle;
      radialMeta[i * 3 + 1] = rad;
      radialMeta[i * 3 + 2] = phase;
      const z0 = -20 + phase * 26;
      const expand0 = 0.65 + phase * 0.65;
      const expand1 = expand0 + 0.14;
      positions[i * 6 + 0] = Math.cos(angle) * rad * expand0;
      positions[i * 6 + 1] = Math.sin(angle) * rad * 0.68 * expand0;
      positions[i * 6 + 2] = z0;
      positions[i * 6 + 3] = Math.cos(angle) * rad * expand1;
      positions[i * 6 + 4] = Math.sin(angle) * rad * 0.68 * expand1;
      positions[i * 6 + 5] = z0 + 1.4;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xf6eeff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    windParticles = new THREE.LineSegments(geom, mat);
    windParticles.userData = { radialMeta };
    scene.add(windParticles);
  }

  function buildVehicleEffects(vehicle, modelBounds = null) {
    if (contrailGroup) {
      contrailGroup.traverse?.(obj => {
        obj.geometry?.dispose?.();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach(m => m.dispose?.());
        }
      });
      vehiclePivot.remove(contrailGroup);
      contrailGroup = null;
      thrusterGlows = [];
      thrusterCones = [];
      exhaustParticles = null;
    }
    if (!THREE || !vehiclePivot) return;
    const softTex = createSoftExhaustTexture();

    // Flying mounts get ZERO jet cones and ZERO floating white glow orbs!
    // Only Ashes of Al'ar receives delicate circular phoenix ember sparkles tightly trailing its tail.
    const spanZ = (Number.isFinite(modelBounds?.minZ) && Number.isFinite(modelBounds?.maxZ))
      ? Math.max(0.18, modelBounds.maxZ - modelBounds.minZ)
      : 0.52;
    const fxScale = clamp(spanZ / 1.15, 0.28, 1.0);

    if (vehicle.kind === 'mount') {
      if (vehicle.id === 'ashes-of-alar' && THREE.Points && THREE.PointsMaterial) {
        contrailGroup = new THREE.Group();
        const sternZ = Number.isFinite(modelBounds?.maxZ) ? modelBounds.maxZ - 0.02 * fxScale : 0.22;
        const midY = Number.isFinite(modelBounds?.minY) && Number.isFinite(modelBounds?.maxY)
          ? (modelBounds.minY + modelBounds.maxY) * 0.5
          : 0.0;
        const count = 26;
        const pos = new Float32Array(count * 3);
        const seeds = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          seeds[i * 3 + 0] = (Math.random() - 0.5) * 0.14 * fxScale;
          seeds[i * 3 + 1] = (Math.random() - 0.5) * 0.12 * fxScale;
          seeds[i * 3 + 2] = Math.random();
          pos[i * 3 + 0] = seeds[i * 3 + 0];
          pos[i * 3 + 1] = midY + seeds[i * 3 + 1];
          pos[i * 3 + 2] = sternZ + seeds[i * 3 + 2] * 0.95 * fxScale;
        }
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.PointsMaterial({
          color: new THREE.Color('#fb7185'),
          map: softTex || null,
          alphaTest: 0.01,
          size: 0.10 * fxScale,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending ?? undefined,
          depthWrite: false,
        });
        const pts = new THREE.Points(geom, mat);
        pts.userData = { anchors: [[0, midY, sternZ]], seeds, maxLen: 0.95 * fxScale };
        contrailGroup.add(pts);
        exhaustParticles = pts;
        vehiclePivot.add(contrailGroup);
      }
      return;
    }

    // Starships & Airships: sleek tapered GLSL thruster plasma cones + smooth circular additive exhaust particles
    // anchored strictly behind the rear (+Z) exhaust nozzle(s) so the ship silhouette stays crisp!
    const anchors = getThrusterAnchorOffsets(vehicle, modelBounds);
    if (!anchors.length) return;
    contrailGroup = new THREE.Group();
    const thrustColor = new THREE.Color(vehicle.thrustColor || vehicle.accent || '#38bdf8');
    const isTwin = anchors.length > 1;
    const coneRadius = (isTwin ? 0.068 : 0.098) * fxScale;
    const coneLen = (isTwin ? 0.52 : 0.64) * fxScale;

    if (THREE.ConeGeometry && THREE.ShaderMaterial) {
      const coneGeom = new THREE.ConeGeometry(coneRadius, coneLen, 20, 1, true);
      // Orient cone so wide glowing nozzle base sits at z=0 (flush inside stern engine!) and tapers smoothly to a vanishing point at +Z
      coneGeom.rotateX(Math.PI / 2);
      coneGeom.translate(0, 0, coneLen * 0.5);

      for (const [ax, ay, az] of anchors) {
        const plumeMat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending ?? undefined,
          uniforms: {
            uColor: { value: thrustColor.clone() },
            uTime: { value: 0 },
            uPower: { value: 0.65 },
          },
          vertexShader: `
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewPos;
            void main() {
              vUv = uv;
              vNormal = normalize(normalMatrix * normal);
              vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
              vViewPos = -mvPos.xyz;
              gl_Position = projectionMatrix * mvPos;
            }
          `,
          fragmentShader: `
            uniform vec3 uColor;
            uniform float uTime;
            uniform float uPower;
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewPos;
            void main() {
              // vUv.y = 0 at wide nozzle base (z=0), 1 at sharp aft tip (z=+coneLen)
              float axial = clamp(1.0 - vUv.y, 0.0, 1.0);
              float core = pow(axial, 1.65);
              float fresnel = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 0.85);
              float flicker = 0.89 + 0.11 * sin(uTime * 34.0 + vUv.y * 16.0);
              vec3 col = mix(uColor, vec3(1.0, 0.98, 0.95), pow(axial, 3.2) * 0.78);
              float alpha = core * fresnel * flicker * clamp(uPower, 0.2, 1.3) * 0.86;
              gl_FragColor = vec4(col, alpha);
            }
          `,
        });
        const cone = new THREE.Mesh(coneGeom, plumeMat);
        cone.position.set(ax, ay, az - coneLen * 0.34);
        contrailGroup.add(cone);
        thrusterCones.push(cone);
      }
    }

    // Smooth radial circular soft-glow exhaust particles (NEVER blocky squares!)
    if (THREE.Points && THREE.PointsMaterial) {
      const perNozzle = 16;
      const total = anchors.length * perNozzle;
      const pos = new Float32Array(total * 3);
      const seeds = new Float32Array(total * 3);
      for (let i = 0; i < total; i++) {
        const [ax, ay, az] = anchors[i % anchors.length];
        seeds[i * 3 + 0] = (Math.random() - 0.5) * coneRadius * 0.75;
        seeds[i * 3 + 1] = (Math.random() - 0.5) * coneRadius * 0.75;
        seeds[i * 3 + 2] = Math.random();
        pos[i * 3 + 0] = ax + seeds[i * 3 + 0];
        pos[i * 3 + 1] = ay + seeds[i * 3 + 1];
        pos[i * 3 + 2] = az + 0.02 * fxScale + seeds[i * 3 + 2] * 0.85 * fxScale;
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        color: thrustColor,
        map: softTex || null,
        alphaTest: 0.01,
        size: (isTwin ? 0.11 : 0.15) * fxScale,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending ?? undefined,
        depthWrite: false,
      });
      const pts = new THREE.Points(geom, mat);
      pts.userData = { anchors, seeds, maxLen: (isTwin ? 0.88 : 1.08) * fxScale };
      contrailGroup.add(pts);
      exhaustParticles = pts;
    }

    vehiclePivot.add(contrailGroup);
  }

  function buildProceduralFallbackMesh(vehicle) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(vehicle.accent || '#ddd0ff'),
      metalness: 0.55,
      roughness: 0.28,
      emissive: new THREE.Color(vehicle.thrustColor || '#7042a0'),
      emissiveIntensity: 0.24,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x232033,
      metalness: 0.65,
      roughness: 0.32,
    });

    if (THREE.ConeGeometry && THREE.BoxGeometry) {
      const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.1, 6), bodyMat);
      fuselage.rotation.x = -Math.PI / 2;
      group.add(fuselage);

      const wings = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 0.65), wingMat);
      wings.position.set(0, 0, 0.15);
      group.add(wings);

      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.45), bodyMat);
      tail.position.set(0, 0.24, 0.72);
      group.add(tail);
    }
    return group;
  }

  function clearCurrentVehicleModel() {
    if (mixer) {
      mixer.stopAllAction();
      mixer = null;
    }
    clips = [];
    activeAction = null;
    activeClipName = null;
    if (currentModelRoot && vehiclePivot) {
      vehiclePivot.remove(currentModelRoot);
      currentModelRoot.traverse?.(obj => {
        if (obj.geometry) obj.geometry.dispose?.();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            m.map?.dispose?.();
            m.dispose?.();
          }
        }
      });
      currentModelRoot = null;
    }
  }

  async function loadVehicleModel(vehicle) {
    const token = ++loadToken;
    if (loadingPillEl) {
      loadingPillEl.textContent = `Summoning ${vehicle.name}…`;
      // Avoid crowding/overlapping the orbital transition callout banner during re-entry or ascent
      loadingPillEl.hidden = transitionFx.mode !== 'none';
    }
    await ensureThreeScene();
    if (token !== loadToken) return;

    if (localFlightManifest === null) {
      localFlightManifest = await loadLocalFlightManifest();
    }
    if (token !== loadToken) return;

    const urls = resolveVehicleModelUrls(vehicle, localFlightManifest);
    const loader = new THREE.GLTFLoader();
    if (loader.setCrossOrigin) {
      loader.setCrossOrigin('anonymous');
    }
    if (THREE.MeshoptDecoder && loader.setMeshoptDecoder) {
      if (THREE.MeshoptDecoder.ready) {
        try {
          await THREE.MeshoptDecoder.ready;
        } catch {
          // Proceed cleanly if decoder already ready or unavailable
        }
      }
      loader.setMeshoptDecoder(THREE.MeshoptDecoder);
    }

    let loadedGltf = null;
    for (const url of urls) {
      try {
        loadedGltf = await loader.loadAsync(url);
        if (loadedGltf?.scene) break;
      } catch {
        // Try next fallback URL
      }
    }
    if (token !== loadToken) return;

    clearCurrentVehicleModel();

    let modelScene;
    let modelBounds = null;
    if (loadedGltf?.scene) {
      modelScene = loadedGltf.scene;
      // Compute tight visual mesh bounds BEFORE parenting/rotating so M2 pivot offsets cancel cleanly!
      modelScene.updateMatrixWorld(true);
      const box = new THREE.Box3();
      const meshBox = new THREE.Box3();
      let meshCount = 0;
      modelScene.traverse((child) => {
        if (!child.isMesh || !child.geometry) return;
        child.frustumCulled = false;
        child.geometry.computeBoundingBox?.();
        if (!child.geometry.boundingBox) return;
        meshBox.copy(child.geometry.boundingBox).applyMatrix4(child.matrixWorld);
        if (!meshBox.isEmpty()) {
          box.union(meshBox);
          meshCount++;
        }
      });
      if (meshCount === 0) box.setFromObject(modelScene);

      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      // Epic realistic world-space scale hierarchy (~3x-4.7x sleeker against Azeroth & 3D cloud banks!)
      const scaleSpec = getVehicleWorldScaleSpec(vehicle);
      const targetSpan = scaleSpec.worldSpan;
      const normScale = targetSpan / maxDim;

      const wrapper = new THREE.Group();
      modelScene.position.sub(center);
      wrapper.scale.setScalar(normScale);
      wrapper.rotation.y = vehicle.modelYawOffset ?? Math.PI;
      wrapper.add(modelScene);
      wrapper.updateMatrixWorld(true);

      const finalBox = new THREE.Box3().setFromObject(wrapper);
      const finalCenter = finalBox.getCenter(new THREE.Vector3());
      wrapper.position.sub(finalCenter);
      wrapper.updateMatrixWorld(true);
      const centeredBox = new THREE.Box3().setFromObject(wrapper);
      modelBounds = {
        minX: centeredBox.min.x,
        maxX: centeredBox.max.x,
        minY: centeredBox.min.y,
        maxY: centeredBox.max.y,
        minZ: centeredBox.min.z,
        maxZ: centeredBox.max.z,
      };
      currentModelRoot = wrapper;

      // Setup skeletal AnimationMixer & start immediately at a natural mid-flap phase (never frozen on frame 0!)
      clips = Array.isArray(loadedGltf.animations) ? loadedGltf.animations : [];
      if (clips.length && THREE.AnimationMixer) {
        mixer = new THREE.AnimationMixer(modelScene);
        syncFlightAnimation(true);
        if (activeAction) {
          const clipDur = activeAction.getClip?.()?.duration || 1;
          activeAction.time = clipDur * 0.25;
          mixer.update(0.016);
        }
      }
    } else {
      const scaleSpec = getVehicleWorldScaleSpec(vehicle);
      const fallback = buildProceduralFallbackMesh(vehicle);
      fallback.scale.setScalar(scaleSpec.worldSpan * 0.36);
      fallback.updateMatrixWorld(true);
      const fbBox = new THREE.Box3().setFromObject(fallback);
      modelBounds = {
        minX: fbBox.min.x,
        maxX: fbBox.max.x,
        minY: fbBox.min.y,
        maxY: fbBox.max.y,
        minZ: fbBox.min.z,
        maxZ: fbBox.max.z,
      };
      currentModelRoot = fallback;
    }

    currentModelBounds = modelBounds;
    vehiclePivot.add(currentModelRoot);
    buildVehicleEffects(vehicle, modelBounds);

    if (loadingPillEl) loadingPillEl.hidden = true;
    if (transitionFx.mode === 'none') {
      announceStatus(`Airborne: ${vehicle.name}`);
    }
  }

  function syncFlightAnimation(immediate = false) {
    if (!mixer || !clips.length) return;
    const speedRatio = clamp(physics.speedKts / Math.max(100, selectedVehicle?.cruiseSpeedKts || 260), 0, 1.8);
    const isHovering = speedRatio < 0.14 && !physics.boosting;
    const isDiving = physics.pitchDeg < -10 && !physics.boosting && !isHovering;
    const motion = {
      speedRatio,
      pitchDeg: physics.pitchDeg,
      isHovering,
      isBoosting: physics.boosting,
      isDiving,
    };

    const desiredName = selectFlightAnimationClip(clips.map(c => c.name), motion);
    if (desiredName && desiredName !== activeClipName) {
      const clip = clips.find(c => c.name === desiredName);
      if (clip) {
        const nextAction = mixer.clipAction(clip);
        nextAction.reset();
        nextAction.enabled = true;
        if (THREE.LoopRepeat !== undefined) nextAction.setLoop(THREE.LoopRepeat, Infinity);
        nextAction.play();
        if (activeAction && !immediate) {
          activeAction.crossFadeTo(nextAction, 0.28, false);
        }
        activeAction = nextAction;
        activeClipName = desiredName;
      }
    }

    if (activeAction) {
      activeAction.timeScale = computeAnimationTimeScale(motion);
    }
  }

  function resolveCurrentWorldBodyId() {
    if (activeCosmicBody?.id) return activeCosmicBody.id;
    const poseWorld = String(globe?.getEarthPose?.()?.worldId || '').trim().toLowerCase();
    if (poseWorld && FLIGHT_WORLD_TO_SPACE_SYSTEM[poseWorld]) return poseWorld;
    const locWorld = String(currentLocation?.world || '').trim().toLowerCase();
    if (locWorld && FLIGHT_WORLD_TO_SPACE_SYSTEM[locWorld]) return locWorld;
    return 'azeroth';
  }

  function resolveCurrentSpaceSystemId(bodyId = '') {
    const id = bodyId || resolveCurrentWorldBodyId();
    if (activeCosmicBody?.id === id && activeCosmicBody.systemId) {
      return activeCosmicBody.systemId;
    }
    return resolveSpaceSystemForBody(id);
  }

  function clearFlightBootVeil() {
    if (bootVeilCleared || typeof document === 'undefined') return;
    bootVeilCleared = true;
    delete document.documentElement.dataset.flightLaunching;
    delete document.documentElement.dataset.flightEntry;
    document.documentElement.style.removeProperty('--flight-boot-color');
  }

  function resetTransitionFx() {
    transitionFx.mode = 'none';
    transitionFx.elapsed = 0;
    transitionFx.duration = 0;
    transitionFx.navigated = false;
    if (transitionFxEl) {
      transitionFxEl.hidden = true;
      transitionFxEl.setAttribute('data-flight-transition-fx', '');
      transitionFxEl.style.removeProperty('--fx-progress');
      transitionFxEl.style.removeProperty('--fx-heat');
      transitionFxEl.style.removeProperty('--fx-clouds');
      transitionFxEl.style.removeProperty('--fx-void');
      transitionFxEl.style.removeProperty('--fx-stars');
      transitionFxEl.style.removeProperty('--fx-ring');
    }
    if (transitionCalloutEl) transitionCalloutEl.textContent = '';
    if (windParticles?.material?.color) {
      windParticles.material.color.setHex(0xd9ecff);
    }
  }

  function beginOrbitalReentryFx(bodyId = '') {
    transitionFx.mode = 'reentry';
    transitionFx.elapsed = 0;
    transitionFx.duration = ORBITAL_REENTRY_DURATION_SEC;
    transitionFx.startAltFt = ORBITAL_REENTRY_START_ALT_FT;
    transitionFx.startPitchDeg = ORBITAL_REENTRY_INITIAL_PITCH_DEG;
    transitionFx.startRollDeg = 0;
    transitionFx.startSpeedKts = physics.speedKts;
    transitionFx.bodyId = bodyId || resolveCurrentWorldBodyId();
    transitionFx.systemId = resolveCurrentSpaceSystemId(transitionFx.bodyId);
    transitionFx.navigated = false;
    transitionFx.karmanWarned = false;

    const reentryBodyName = activeCosmicBody?.name
      || getCosmosBodyById(transitionFx.bodyId)?.name
      || transitionFx.bodyId.toUpperCase();

    if (loadingPillEl) {
      loadingPillEl.hidden = true;
    }
    if (statusBannerEl) {
      statusBannerEl.classList.remove('is-visible');
    }
    if (transitionFxEl) {
      transitionFxEl.hidden = false;
      transitionFxEl.setAttribute('data-flight-transition-fx', 'reentry');
      transitionFxEl.style.setProperty('--fx-progress', '0');
      transitionFxEl.style.setProperty('--fx-heat', '1');
      transitionFxEl.style.setProperty('--fx-clouds', '0');
      transitionFxEl.style.setProperty('--fx-void', '0');
      transitionFxEl.style.setProperty('--fx-stars', '0');
      transitionFxEl.style.setProperty('--fx-ring', '0');
    }
    if (transitionCalloutEl) {
      transitionCalloutEl.textContent = `ENTERING ${reentryBodyName.toUpperCase()} ATMOSPHERE · HEAT SHIELDS NOMINAL`;
    }
    if (windParticles?.material?.color) {
      windParticles.material.color.setHex(0xffe6b3);
    }
    audio.playReentry();
  }

  function completeSpaceSimNavigation(vehicle, context = {}) {
    const bodyId = context.bodyId || resolveCurrentWorldBodyId();
    const systemId = context.systemId || resolveCurrentSpaceSystemId(bodyId);
    const spaceCamMode = (FLIGHT_CAMERA_MODES[cameraModeIndex]?.id === 'nose') ? 'first' : 'third';
    const handoffColor = activeCosmicBody?.atmosphereColor
      || getCosmosBodyById(bodyId)?.atmosphereColor
      || '#68d4ff';
    try {
      sessionStorage.setItem('wowcosmos-orbital-handoff', JSON.stringify({
        direction: 'ascent',
        bodyId,
        systemId,
        shipId: vehicle?.kind === 'starship' ? vehicle.id : '',
        cameraMode: spaceCamMode,
        color: handoffColor,
        at: Date.now(),
      }));
    } catch { /* ignore storage errors */ }
    stop({ restoreView: false, keepOverlayForNavigation: true });
    if (typeof onLaunchSpaceSim === 'function') {
      onLaunchSpaceSim(vehicle, { bodyId, systemId, fromOrbit: true, cameraMode: spaceCamMode });
    } else if (typeof window !== 'undefined') {
      const params = new URLSearchParams();
      if (vehicle?.kind === 'starship' && vehicle?.id) {
        params.set('ship', vehicle.id);
      }
      params.set('fromOrbit', '1');
      params.set('body', bodyId);
      params.set('system', systemId);
      params.set('cam', spaceCamMode);
      window.location.href = `/space/?${params.toString()}`;
    }
  }

  function beginOrbitalAscent({ reason = 'hud', quickHandoff = false } = {}) {
    if (transitionFx.mode === 'ascent' || transitionFx.mode === 'warp-handoff') return;
    ensureOverlay();
    const bodyId = resolveCurrentWorldBodyId();
    const systemId = resolveCurrentSpaceSystemId(bodyId);

    transitionFx.mode = quickHandoff ? 'warp-handoff' : 'ascent';
    transitionFx.elapsed = 0;
    transitionFx.duration = quickHandoff ? 0.65 : ORBITAL_ASCENT_DURATION_SEC;
    transitionFx.startAltFt = physics.altitudeFt;
    transitionFx.startPitchDeg = physics.pitchDeg;
    transitionFx.startRollDeg = physics.rollDeg;
    transitionFx.startSpeedKts = physics.speedKts;
    transitionFx.bodyId = bodyId;
    transitionFx.systemId = systemId;
    transitionFx.navigated = false;

    if (loadingPillEl) {
      loadingPillEl.hidden = true;
    }
    if (statusBannerEl) {
      statusBannerEl.classList.remove('is-visible');
    }
    if (transitionFxEl) {
      transitionFxEl.hidden = false;
      transitionFxEl.setAttribute('data-flight-transition-fx', 'ascent');
      transitionFxEl.style.setProperty('--fx-progress', '0');
      transitionFxEl.style.setProperty('--fx-heat', '0');
      transitionFxEl.style.setProperty('--fx-clouds', '0');
      transitionFxEl.style.setProperty('--fx-void', '0');
      transitionFxEl.style.setProperty('--fx-stars', '0');
      transitionFxEl.style.setProperty('--fx-ring', '0');
    }
    if (transitionCalloutEl) {
      transitionCalloutEl.textContent = quickHandoff
        ? 'TRANSFERRING TO ORBITAL FLEET · GREAT DARK BEYOND'
        : 'ESCAPING GRAVITY WELL · ENTERING GREAT DARK BEYOND';
    }
    if (windParticles?.material?.color) {
      windParticles.material.color.setHex(0x9be7ff);
    }
    mouseAim.x = 0;
    mouseAim.y = 0;
    mouseAim.active = false;
    updateAimReticleVisual(0, 0);
    if (!quickHandoff) {
      audio.playOrbitalAscent();
    } else if (reason === 'hud') {
      announceStatus(`${selectedVehicle?.name || 'Craft'} is atmospheric-only · Launching orbital fleet…`);
    }
  }

  function advanceGroundDuringTransition(dt) {
    const scale = altitudeToGlobeScale(physics.altitudeFt);
    const projection = physics.worldProjection || 'sphere';
    const groundAngularSpeed = (physics.speedKts / 3400) * (1.35 / Math.pow(scale, 0.72));
    const ds = groundAngularSpeed * dt;
    if (ds > 0) {
      if (projection === 'plane') {
        const planeStep = ds * 1.55;
        physics.pitch = clamp(physics.pitch + Math.cos(physics.heading) * planeStep, -0.95, 0.95);
        physics.yaw = clamp(physics.yaw + Math.sin(physics.heading) * planeStep, -0.95, 0.95);
      } else if (projection === 'argus') {
        const argusStep = ds * 1.2;
        physics.pitch = clamp(physics.pitch + Math.cos(physics.heading) * argusStep, -0.70, 0.70);
        physics.yaw = clamp(physics.yaw + Math.sin(physics.heading) * argusStep, -0.80, 0.80);
      } else {
        const dLat = Math.cos(physics.heading) * ds;
        const cosLat = Math.max(0.24, Math.cos(physics.pitch));
        const dLon = (Math.sin(physics.heading) * ds) / cosLat;
        physics.pitch = clamp(physics.pitch + dLat, -1.30, 1.30);
        physics.yaw = normalizeYaw(physics.yaw + dLon);
      }
    }
    const speedRatio = clamp(physics.speedKts / Math.max(100, selectedVehicle?.cruiseSpeedKts || 260), 0, 1.8);
    const cloudTravel = (0.55 + speedRatio * 3.8 + (physics.boosting ? 2.6 : 0)) * dt;
    physics.cloudWorldX = (physics.cloudWorldX || 0) + Math.sin(physics.heading) * cloudTravel;
    physics.cloudWorldZ = (physics.cloudWorldZ || 0) - Math.cos(physics.heading) * cloudTravel;
    physics.flightTime += dt;
    physics.wingPhase += dt * 6.0;
  }

  // ── Main 60fps Simulation Loop ────────────────────────────────────────
  function frame(now) {
    if (!active) return;
    rafId = requestAnimationFrame(frame);
    const dt = lastFrameTs ? clamp((now - lastFrameTs) / 1000, 0.001, 0.08) : 1 / 60;
    lastFrameTs = now;

    if (overlayRoot && renderer && camera) {
      const vw = overlayRoot.clientWidth || 0;
      const vh = overlayRoot.clientHeight || 0;
      if (vw > 0 && vh > 0 && (vw !== lastViewportW || vh !== lastViewportH)) {
        resizeThree();
      }
    }

    // Collect combined keyboard + opt-in Mouse Aim + mobile touch input
    // W/S: throttle | A/D or Left/Right: bank-to-turn | Space/C or Up/Down: climb/dive | X: hover
    const inLockedTransition = transitionFx.mode === 'ascent' || transitionFx.mode === 'warp-handoff';
    const aimActive = !inLockedTransition
      && mouseAim.enabled
      && mouseAim.active
      && !orbitOffset.dragging
      && !hangarOpen
      && !isTouchDevice
      && now >= mouseAim.keyboardLockUntil;
    const mSteer = aimActive ? shapeFlightMouseAxis(mouseAim.x, 0.085, 1.5) : 0;
    const mClimb = aimActive ? -shapeFlightMouseAxis(mouseAim.y, 0.085, 1.5) : 0;

    const input = inLockedTransition
      ? { throttleUp: 0, throttleDown: 0, steerLeft: 0, steerRight: 0, climb: 0, descend: 0, boost: true, directThrottle: null }
      : {
          throttleUp: keys.has('KeyW') ? 1 : 0,
          throttleDown: keys.has('KeyS') ? 1 : 0,
          steerLeft: clamp((keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + (touchInput.steerX < -0.06 ? -touchInput.steerX : 0) + (mSteer < 0 ? -mSteer : 0), 0, 1),
          steerRight: clamp((keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) + (touchInput.steerX > 0.06 ? touchInput.steerX : 0) + (mSteer > 0 ? mSteer : 0), 0, 1),
          climb: clamp((keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyE') || touchInput.climbBtn ? 1 : 0) + (touchInput.climbY > 0.08 ? touchInput.climbY : 0) + (mClimb > 0 ? mClimb : 0), 0, 1),
          descend: clamp((keys.has('KeyC') || keys.has('ArrowDown') || keys.has('KeyQ') || touchInput.descendBtn ? 1 : 0) + (touchInput.climbY < -0.08 ? -touchInput.climbY : 0) + (mClimb < 0 ? -mClimb : 0), 0, 1),
          boost: keys.has('ShiftLeft') || keys.has('ShiftRight') || touchInput.boost,
          directThrottle: touchInput.directThrottle,
        };

    const poseNow = globe?.getEarthPose?.();
    if (poseNow?.projection) physics.worldProjection = poseNow.projection;

    let transitionFovBoost = 0;
    let transitionDistScale = 1;
    let transitionShakeAmp = 0;
    let transitionStarBoost = 0;
    let transitionPlumeBoost = 0;
    let transitionStreakOpacity = 0;

    if (transitionFx.mode === 'reentry') {
      transitionFx.elapsed += dt;
      const t = clamp(transitionFx.elapsed / Math.max(0.1, transitionFx.duration), 0, 1);
      const altEase = 1 - Math.pow(1 - t, 2.6);
      const pitchNorm = clamp((t - 0.22) / 0.78, 0, 1);
      const smoothPitch = pitchNorm * pitchNorm * (3 - 2 * pitchNorm);

      physics.altitudeFt = lerp(ORBITAL_REENTRY_START_ALT_FT, ORBITAL_REENTRY_CRUISE_ALT_FT, altEase);
      physics.pitchDeg = lerp(ORBITAL_REENTRY_INITIAL_PITCH_DEG, 0, smoothPitch);
      physics.verticalSpeedFpm = Math.round(-4400 * Math.pow(1 - t, 1.45));
      const cruiseTarget = (selectedVehicle?.cruiseSpeedKts || 300) * 1.06;
      physics.speedKts = lerp(transitionFx.startSpeedKts, cruiseTarget, altEase);
      physics.throttle = lerp(0.78, 0.60, t);
      physics.boosting = false;

      // Gentle lateral bank authority once punching out of cloud deck (t > 0.65)
      if (t > 0.65) {
        const steer = clamp((input.steerRight || 0) - (input.steerLeft || 0), -1, 1);
        physics.rollDeg = lerp(physics.rollDeg, steer * 26, clamp(dt * 4.5, 0, 1));
        physics.heading = normalizeYaw(physics.heading + (physics.rollDeg / 46) * (selectedVehicle?.turnRate || 1.1) * dt);
        physics.headingDeg = normalizeHeadingDeg(physics.heading * RAD_TO_DEG);
      } else {
        physics.rollDeg = lerp(physics.rollDeg, 0, clamp(dt * 6, 0, 1));
      }
      advanceGroundDuringTransition(dt);

      const heatIntensity = clamp(1 - Math.max(0, (t - 0.26) / 0.50), 0, 1);
      const cloudPhase = clamp((t - 0.34) / 0.62, 0, 1);
      const cloudBreakIntensity = Math.sin(cloudPhase * Math.PI);

      transitionFovBoost = 12 * Math.pow(1 - t, 1.8);
      transitionShakeAmp = reducedMotion ? 0 : heatIntensity * 0.015;
      transitionStreakOpacity = clamp(0.46 * (1 - t * 0.85), 0, 0.48);

      if (transitionFxEl) {
        transitionFxEl.style.setProperty('--fx-progress', t.toFixed(3));
        transitionFxEl.style.setProperty('--fx-heat', heatIntensity.toFixed(3));
        transitionFxEl.style.setProperty('--fx-clouds', cloudBreakIntensity.toFixed(3));
      }
      if (transitionCalloutEl && t >= 0.54) {
        transitionCalloutEl.textContent = 'CLOUD DECK BREACHED · ATMOSPHERIC FLIGHT ENGAGED';
      }

      if (t >= 1) {
        resetTransitionFx();
        syncTouchThrottleSlider();
        announceStatus(`Atmospheric flight stabilized · ${selectedVehicle?.name || 'Starship'}`);
      }
    } else if (transitionFx.mode === 'ascent' || transitionFx.mode === 'warp-handoff') {
      transitionFx.elapsed += dt;
      const t = clamp(transitionFx.elapsed / Math.max(0.1, transitionFx.duration), 0, 1);
      const isFullAscent = transitionFx.mode === 'ascent';
      const easeOutQuad = 1 - (1 - t) * (1 - t);
      const easeInOutCubic = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      if (isFullAscent) {
        physics.pitchDeg = lerp(transitionFx.startPitchDeg, ORBITAL_ASCENT_TARGET_PITCH_DEG, easeOutQuad);
        physics.rollDeg = lerp(transitionFx.startRollDeg, 0, easeOutQuad);
        physics.boosting = true;
        physics.throttle = 1;
        physics.speedKts = lerp(transitionFx.startSpeedKts, (selectedVehicle?.maxSpeedKts || 540) * 1.28, easeOutQuad);
        physics.altitudeFt = clamp(lerp(transitionFx.startAltFt, MAX_ALTITUDE_FT, easeOutQuad), MIN_ALTITUDE_FT, MAX_ALTITUDE_FT);
        physics.verticalSpeedFpm = Math.round(lerp(2800, 4600, easeOutQuad));
        advanceGroundDuringTransition(dt);

        orbitOffset.targetYaw = 0;
        orbitOffset.targetPitch = lerp(orbitOffset.targetPitch, -0.32, clamp(dt * 5.2, 0, 1));
        transitionFovBoost = 14 * easeInOutCubic;
        transitionDistScale = 1 + 0.24 * easeInOutCubic;
        transitionShakeAmp = reducedMotion ? 0 : Math.sin(t * Math.PI) * 0.011;
        transitionStarBoost = clamp(0.45 + t * 0.65, 0, 1);
        transitionPlumeBoost = 0.55 + t * 0.45;
        transitionStreakOpacity = clamp(0.28 + t * 0.34, 0, 0.56);
      } else {
        advanceGroundDuringTransition(dt);
        transitionStarBoost = t;
      }

      const voidFade = clamp(Math.pow(t, isFullAscent ? 1.32 : 1.0) * 1.06, 0, 1);
      const starStreakVis = isFullAscent ? clamp((t - 0.12) / 0.72, 0, 1) : t * 0.85;
      const ringPhase = isFullAscent ? clamp((t - 0.16) / 0.58, 0, 1) : 0;
      const sonicRing = isFullAscent ? Math.sin(ringPhase * Math.PI) : 0;

      if (transitionFxEl) {
        transitionFxEl.style.setProperty('--fx-progress', t.toFixed(3));
        transitionFxEl.style.setProperty('--fx-void', voidFade.toFixed(3));
        transitionFxEl.style.setProperty('--fx-stars', starStreakVis.toFixed(3));
        transitionFxEl.style.setProperty('--fx-ring', sonicRing.toFixed(3));
      }

      if (t >= 1 && !transitionFx.navigated) {
        transitionFx.navigated = true;
        completeSpaceSimNavigation(selectedVehicle, {
          bodyId: transitionFx.bodyId,
          systemId: transitionFx.systemId,
        });
        return;
      }
    } else {
      stepFlightPhysics(physics, input, dt, selectedVehicle);

      // Automatic Karman / Stratosphere orbital breakout for space-capable starships
      if (!hangarOpen && selectedVehicle?.spaceCapable) {
        if (shouldTriggerOrbitalAscent(physics, selectedVehicle)) {
          beginOrbitalAscent({ reason: 'ceiling' });
        } else if (physics.altitudeFt >= 14800 && physics.pitchDeg > 10 && !transitionFx.karmanWarned) {
          transitionFx.karmanWarned = true;
          announceStatus('Approaching Karman Line · Pitch up & boost to break orbit');
        } else if (physics.altitudeFt < 12000 && transitionFx.karmanWarned) {
          transitionFx.karmanWarned = false;
        }
      }
    }

    // Smooth spring-damped 360° camera orbit around the steadily flying ship (never fights user inspection!)
    const steerActive = Math.abs((input.steerRight || 0) - (input.steerLeft || 0)) > 0.14;
    const climbActive = Math.abs((input.climb || 0) - (input.descend || 0)) > 0.14;
    if (!orbitOffset.dragging) {
      orbitOffset.idleTime += dt;
      if (orbitOffset.recentering) {
        const recK = 1 - Math.exp(-6.5 * dt);
        orbitOffset.targetYaw = normalizeYaw(orbitOffset.targetYaw + normalizeYaw(-orbitOffset.targetYaw) * recK);
        orbitOffset.targetPitch = lerp(orbitOffset.targetPitch, 0, recK);
        if (Math.abs(orbitOffset.targetYaw) < 0.003 && Math.abs(orbitOffset.targetPitch) < 0.003) {
          orbitOffset.targetYaw = 0;
          orbitOffset.targetPitch = 0;
          orbitOffset.recentering = false;
        }
      } else if ((steerActive || climbActive) && orbitOffset.idleTime > 4.5) {
        // Gently ease camera back behind the tail only after 4.5s idle when actively maneuvering
        const retK = 1 - Math.exp(-1.4 * dt);
        orbitOffset.targetYaw = normalizeYaw(orbitOffset.targetYaw + normalizeYaw(-orbitOffset.targetYaw) * retK);
        orbitOffset.targetPitch = lerp(orbitOffset.targetPitch, 0, retK);
      }
    }
    const orbitLerp = 1 - Math.exp(-(orbitOffset.dragging ? 18 : 10.5) * dt);
    orbitOffset.yaw = normalizeYaw(orbitOffset.yaw + normalizeYaw(orbitOffset.targetYaw - orbitOffset.yaw) * orbitLerp);
    orbitOffset.pitch = lerp(orbitOffset.pitch, orbitOffset.targetPitch, orbitLerp);

    // Elastic Space-Sim-style chase camera lag so the ship visibly leads turns & climbs instead of feeling glued to the camera!
    const lagK = 1 - Math.exp(-5.4 * dt);
    chaseCam.yawLag = lerp(chaseCam.yawLag, physics.rollDeg * DEG_TO_RAD * 0.24, lagK);
    chaseCam.pitchLag = lerp(chaseCam.pitchLag, physics.pitchDeg * DEG_TO_RAD * 0.62, lagK);
    chaseCam.rollLag = lerp(chaseCam.rollLag, physics.rollDeg * DEG_TO_RAD, lagK);

    const mode = FLIGHT_CAMERA_MODES[cameraModeIndex]?.id || 'chase';
    const baseYaw = mode === 'hero' ? 2.42 : 0;
    const camYaw = mode === 'nose' ? 0 : normalizeYaw(baseYaw + orbitOffset.yaw);

    // Fallback globe pose (used on planar/Argus worlds and for HUD lookUpRatio/telemetry)
    const globeScale = altitudeToGlobeScale(physics.altitudeFt);
    const globeTilt = altitudeToGlobeTilt(physics.altitudeFt);
    const globeCameraPose = computeFlightCameraGlobePose({
      heading: physics.heading,
      globeTilt,
      camYaw,
      orbitPitch: orbitOffset.pitch,
      pitchDeg: physics.pitchDeg,
      mode,
    });
    chaseCam.lookUpRatio = expLerp(chaseCam.lookUpRatio, globeCameraPose.lookUpRatio || 0, 7.5, dt);

    // Update Three.js mount/starship procedural motion & animation
    if (mixer) {
      syncFlightAnimation(false);
      mixer.update(dt);
    }

    const speedRatio = clamp(physics.speedKts / Math.max(100, selectedVehicle?.cruiseSpeedKts || 260), 0, 1.8);
    const scaleSpec = getVehicleWorldScaleSpec(selectedVehicle);
    if (vehiclePivot) {
      const isMount = selectedVehicle?.kind === 'mount';
      const isDiving = physics.pitchDeg < -10 && !physics.boosting;
      const bobScale = clamp(scaleSpec.worldSpan / 1.4, 0.28, 0.85);
      const bobAmp = reducedMotion ? 0 : (isMount ? (isDiving ? 0.012 : 0.042) : 0.018) * bobScale;
      const bobY = Math.sin(physics.wingPhase) * bobAmp;
      // Dynamic aerodynamic lead inside the viewport so ship banks & pitches freely independent of camera!
      const orbitCenterFactor = clamp(1 - Math.abs(orbitOffset.yaw) * 0.85, 0, 1);
      const leadX = (physics.rollDeg / 46) * 0.14 * bobScale * orbitCenterFactor;
      const leadY = (physics.pitchDeg / 38) * 0.10 * bobScale * orbitCenterFactor;
      vehiclePivot.position.set(leadX, -0.04 * bobScale + bobY + leadY, 0);
      // Roll into turn (-rollDeg around Z since nose faces -Z), yaw lead slightly into turn, pitch nose up/down (+pitchDeg around X)
      vehiclePivot.rotation.set(
        physics.pitchDeg * DEG_TO_RAD * 0.94 + (physics.boostIntensity || 0) * 0.04,
        -physics.rollDeg * DEG_TO_RAD * 0.16,
        -physics.rollDeg * DEG_TO_RAD * 0.96,
      );
    }

    // Keep Three.js key sunlight world-locked to Azeroth's sun direction as the ship turns 360°
    if (sunKeyLight) {
      const ch = Math.cos(physics.heading);
      const sh = Math.sin(physics.heading);
      const sbx = -0.48 * ch - 0.62 * sh;
      const sby = -0.48 * sh + 0.62 * ch;
      sunKeyLight.position.set(sbx * 10, 0.76 * 10, -sby * 10);
    }

    // Update multi-layered world-locked 3D atmospheric sky clouds & zenith stars
    updateSkyClouds(dt);
    if (skyStars) {
      skyStars.rotation.y = physics.heading;
      const baseStarOp = clamp((chaseCam.lookUpRatio - 0.18) * 0.95 + Math.max(0, (physics.altitudeFt - 7800) / 8800) * 0.9, 0, 0.94);
      const starOp = clamp(Math.max(baseStarOp, transitionStarBoost), 0, 1);
      skyStars.material.opacity = starOp;
      skyStars.visible = starOp > 0.01;
    }

    // Update volumetric GLSL thruster plasma cones & tight stern exhaust particles
    const plumePower = clamp(0.3 + physics.throttle * 0.65 + (physics.boostIntensity || 0) * 0.48 + transitionPlumeBoost, 0.3, 2.0);
    for (const cone of thrusterCones) {
      cone.scale.set(
        0.78 + plumePower * 0.25,
        0.78 + plumePower * 0.25,
        plumePower,
      );
      if (cone.material?.uniforms) {
        cone.material.uniforms.uTime.value = physics.flightTime;
        cone.material.uniforms.uPower.value = plumePower;
      }
    }
    if (exhaustParticles) {
      const { anchors, seeds, maxLen } = exhaustParticles.userData;
      const posAttr = exhaustParticles.geometry.getAttribute('position');
      const arr = posAttr.array;
      const flowSpeed = (0.7 + speedRatio * 1.4 + (physics.boosting ? 1.5 : 0)) * dt;
      const activeLen = maxLen * clamp(0.45 + plumePower * 0.55, 0.35, 1.4);
      const total = seeds.length / 3;
      for (let i = 0; i < total; i++) {
        let phase = seeds[i * 3 + 2] + flowSpeed;
        if (phase > 1) phase -= Math.floor(phase);
        seeds[i * 3 + 2] = phase;
        const [ax, ay, az] = anchors[i % anchors.length];
        const spread = 1 + phase * 1.25;
        arr[i * 3 + 0] = ax + seeds[i * 3 + 0] * spread;
        arr[i * 3 + 1] = ay + seeds[i * 3 + 1] * spread;
        arr[i * 3 + 2] = az + phase * activeLen;
      }
      posAttr.needsUpdate = true;
      exhaustParticles.material.opacity = clamp(0.22 + plumePower * 0.42, 0.15, 0.85);
    }

    // Boost / high-speed-only radial speed lines radiating outward from the center vanishing point
    if (windParticles?.userData?.radialMeta) {
      const maxKts = Number(selectedVehicle?.maxSpeedKts) || 480;
      const highSpeedRatio = physics.speedKts / maxKts;
      const showStreaks = physics.boosting || highSpeedRatio > 0.82 || transitionStreakOpacity > 0.01;
      const normalOpacity = (physics.boosting || highSpeedRatio > 0.82)
        ? clamp((physics.boosting ? 0.34 : 0) + Math.max(0, (highSpeedRatio - 0.82) / 0.18) * 0.24, 0, 0.42)
        : 0;
      const targetOpacity = showStreaks ? Math.max(normalOpacity, transitionStreakOpacity) : 0;
      windParticles.material.opacity = expLerp(windParticles.material.opacity, targetOpacity, 8.0, dt);
      if (windParticles.material.opacity > 0.005) {
        const { radialMeta } = windParticles.userData;
        const posAttr = windParticles.geometry.getAttribute('position');
        const arr = posAttr.array;
        const count = radialMeta.length / 3;
        const advance = (physics.boosting || transitionStreakOpacity > 0.05 ? 2.55 : 1.55) * dt;
        for (let i = 0; i < count; i++) {
          const angle = radialMeta[i * 3 + 0];
          const rad = radialMeta[i * 3 + 1];
          let phase = radialMeta[i * 3 + 2] + advance;
          if (phase > 1) phase -= Math.floor(phase);
          radialMeta[i * 3 + 2] = phase;
          const z0 = -20 + phase * 26;
          const len = physics.boosting || transitionStreakOpacity > 0.05 ? 2.25 : 1.35;
          const expand0 = 0.58 + phase * 0.72;
          const expand1 = expand0 + (len / 26) * 0.72;
          const ca = Math.cos(angle);
          const sa = Math.sin(angle);
          arr[i * 6 + 0] = ca * rad * expand0;
          arr[i * 6 + 1] = sa * rad * 0.68 * expand0;
          arr[i * 6 + 2] = z0;
          arr[i * 6 + 3] = ca * rad * expand1;
          arr[i * 6 + 4] = sa * rad * 0.68 * expand1;
          arr[i * 6 + 5] = z0 + len;
        }
        posAttr.needsUpdate = true;
      }
    }

    // Update Three.js camera FIRST so the exact same 3D viewProj matrix drives Azeroth, its sky dome,
    // its 3D monuments, the clouds, and the aircraft in 0-frame-lag lockstep!
    const shipAltWorld = altitudeToWorldHeight(physics.altitudeFt);
    const localElevNorm = globe?.sampleFlightElevation?.(physics.yaw, physics.pitch) || 0;
    const localElevWorld = localElevNorm * 0.0045 * FLIGHT_PLANET_RADIUS;
    const minCamY = -shipAltWorld + localElevWorld + 0.38;

    if (camera) {
      const boostFactor = physics.boostIntensity || 0;
      const boostPullback = 1 + boostFactor * 0.14;
      let baseDist = scaleSpec.chaseDist * transitionDistScale * boostPullback;
      let baseHeight = scaleSpec.chaseHeight;
      let targetFov = scaleSpec.fov;
      let rollCoupling = 0.22;
      if (mode === 'low') {
        baseDist = scaleSpec.chaseDist * 0.80 * transitionDistScale * boostPullback;
        baseHeight = scaleSpec.chaseHeight * 0.28;
        targetFov = 62;
        rollCoupling = 0.30;
      } else if (mode === 'hero') {
        baseDist = scaleSpec.chaseDist * 0.96 * transitionDistScale;
        baseHeight = scaleSpec.chaseHeight * 0.65;
        targetFov = 53;
        rollCoupling = 0.0;
      } else if (mode === 'nose') {
        baseDist = 0.25;
        baseHeight = 0.10;
        targetFov = 66;
        rollCoupling = 0.80;
      }

      if (transitionFx.mode === 'none') {
        targetFov += boostFactor * 7.5 + clamp(speedRatio * 2.6, 0, 3.6);
      }
      targetFov = clamp(targetFov + transitionFovBoost, 50, 82);

      if (Math.abs(camera.fov - targetFov) > 0.04) {
        camera.fov = expLerp(camera.fov, targetFov, 5.8, dt);
        camera.updateProjectionMatrix();
      }

      // Proper camera-basis roll coupling (strictly level when freely orbiting; banks horizon in lockstep!)
      const orbitActiveFactor = clamp(1 - Math.abs(orbitOffset.yaw) * 0.9, 0, 1);
      const effectiveYaw = mode === 'nose' ? 0 : normalizeYaw(camYaw - chaseCam.yawLag * orbitActiveFactor);
      const camBankRad = -chaseCam.rollLag * rollCoupling * (mode === 'nose' ? 1 : orbitActiveFactor);
      const rightX = Math.cos(effectiveYaw);
      const rightZ = -Math.sin(effectiveYaw);
      const desiredUpX = Math.sin(camBankRad) * rightX;
      const desiredUpY = Math.cos(camBankRad);
      const desiredUpZ = Math.sin(camBankRad) * rightZ;

      const lowAltTurb = !reducedMotion && mode === 'low' && physics.altitudeFt < 1200
        ? clamp((1 - physics.altitudeFt / 1200) * speedRatio * 0.006, 0, 0.007)
        : 0;
      const totalShake = transitionShakeAmp + lowAltTurb;
      const shakeX = totalShake > 0 ? Math.sin(physics.flightTime * 62) * totalShake : 0;
      const shakeY = totalShake > 0 ? Math.cos(physics.flightTime * 79) * totalShake * 0.8 : 0;

      let targetPosX, targetPosY, targetPosZ;
      let targetLookX, targetLookY, targetLookZ;

      if (mode === 'nose') {
        const noseZ = (currentModelBounds?.minZ ?? -0.32) - 0.15;
        const gSwayX = -(physics.rollDeg / 46) * 0.014;
        targetPosX = gSwayX + shakeX;
        targetPosY = Math.max(minCamY, 0.09 + shakeY);
        targetPosZ = noseZ;
        targetLookX = (physics.rollDeg / 46) * 0.45;
        targetLookY = 0.04 + Math.sin(physics.pitchDeg * DEG_TO_RAD) * 7.5;
        targetLookZ = -14;
      } else {
        // True 3D spherical orbit around the ship: pitching/orbiting below looks cleanly skyward,
        // orbiting overhead looks straight down past the craft onto Azeroth's curved terrain!
        const camPitch = clamp(0.16 + orbitOffset.pitch - chaseCam.pitchLag * orbitActiveFactor, -1.08, 1.38);
        const lookUpBlend = clamp(-camPitch * 1.1, 0, 1);
        const cosP = Math.cos(camPitch);
        const sinP = Math.sin(camPitch);
        targetPosX = Math.sin(effectiveYaw) * cosP * baseDist + shakeX;
        targetPosY = Math.max(minCamY, baseHeight * (1 - lookUpBlend * 0.82) + sinP * baseDist + shakeY);
        targetPosZ = Math.cos(effectiveYaw) * cosP * baseDist;

        const lookLeadY = Math.sin(physics.pitchDeg * DEG_TO_RAD) * 0.52 * orbitActiveFactor + lookUpBlend * 0.28;
        const lookLeadX = (physics.rollDeg / 46) * 0.15 * orbitActiveFactor;
        targetLookX = lookLeadX;
        targetLookY = 0.02 + lookLeadY;
        targetLookZ = -scaleSpec.worldSpan * 0.42 * orbitActiveFactor;
      }

      if (chaseCam.pos && chaseCam.look && chaseCam.up) {
        if (!chaseCam.snapped || mode === 'nose') {
          chaseCam.pos.set(targetPosX, targetPosY, targetPosZ);
          chaseCam.look.set(targetLookX, targetLookY, targetLookZ);
          chaseCam.up.set(desiredUpX, desiredUpY, desiredUpZ).normalize();
          chaseCam.snapped = true;
        } else {
          const kPos = 1 - Math.exp(-(orbitOffset.dragging ? 20 : 11.5) * dt);
          const kLook = 1 - Math.exp(-14.5 * dt);
          const kUp = 1 - Math.exp(-8.5 * dt);
          chaseCam.pos.x = lerp(chaseCam.pos.x, targetPosX, kPos);
          chaseCam.pos.y = Math.max(minCamY, lerp(chaseCam.pos.y, targetPosY, kPos));
          chaseCam.pos.z = lerp(chaseCam.pos.z, targetPosZ, kPos);
          chaseCam.look.x = lerp(chaseCam.look.x, targetLookX, kLook);
          chaseCam.look.y = lerp(chaseCam.look.y, targetLookY, kLook);
          chaseCam.look.z = lerp(chaseCam.look.z, targetLookZ, kLook);
          chaseCam.up.x = lerp(chaseCam.up.x, desiredUpX, kUp);
          chaseCam.up.y = lerp(chaseCam.up.y, desiredUpY, kUp);
          chaseCam.up.z = lerp(chaseCam.up.z, desiredUpZ, kUp);
          chaseCam.up.normalize();
        }
        camera.up.copy(chaseCam.up);
        camera.position.copy(chaseCam.pos);
        camera.lookAt(chaseCam.look);
      } else {
        camera.up.set(desiredUpX, desiredUpY, desiredUpZ);
        camera.position.set(targetPosX, targetPosY, targetPosZ);
        camera.lookAt(targetLookX, targetLookY, targetLookZ);
      }
      camera.updateMatrixWorld(true);
    }

    // Build shared 4x4 unified 3D camera payload for spherical Atlas worlds (Azeroth, Draenor),
    // OR drive the dedicated 3D Cosmic World Sphere + Rayleigh/Mie Sky Dome for all other 56 worlds!
    let unifiedFlightCamera = null;
    if (activeCosmicBody) {
      chaseCam.unified3D = true;
      updateCosmicWorld(shipAltWorld);
    } else {
      if (camera && flightViewProjMat && flightInvViewProjMat && (physics.worldProjection || 'sphere') === 'sphere') {
        flightViewProjMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        flightInvViewProjMat.copy(flightViewProjMat).invert();
        const spaceMix = clamp((physics.altitudeFt - 8200) / (16200 - 8200), 0, 1);
        const worldKey = String(currentLocation?.world || 'azeroth').toLowerCase();
        const isDraenor = worldKey === 'draenor';
        unifiedFlightCamera = {
          viewProj: flightViewProjMat.elements,
          invViewProj: flightInvViewProjMat.elements,
          cameraPos: [camera.position.x, camera.position.y, camera.position.z],
          planetRadius: FLIGHT_PLANET_RADIUS,
          altitudeWorld: shipAltWorld,
          heading: physics.heading,
          elevationScale: 0.0045,
          spaceMix,
          zenithColor: isDraenor ? [0.10, 0.08, 0.24] : [0.05, 0.14, 0.34],
          horizonColor: isDraenor ? [0.64, 0.50, 0.72] : [0.54, 0.74, 0.92],
        };
      }
      chaseCam.unified3D = Boolean(unifiedFlightCamera);

      // Drive the live 3D planet, sky dome, and 3D landmarks synchronously in exact 0-frame-lag lockstep!
      globe?.setFlightPose?.({
        yaw: physics.yaw,
        pitch: physics.pitch,
        bearing: globeCameraPose.bearing,
        tilt: globeCameraPose.tilt,
        scale: globeScale,
        flightCamera: unifiedFlightCamera,
        syncRender: true,
      });
    }

    if (renderer && scene && camera) {
      renderer.render(scene, camera);
      clearFlightBootVeil();
    }

    // Update Web Audio wind / engine / wingbeat
    audio.update({
      speedRatio,
      isMount: selectedVehicle?.kind === 'mount',
      boosting: physics.boosting,
      wingPhase: physics.wingPhase,
    });

    // Update Aviation HUD readouts
    updateHudDom(now);
  }

  function updateHudDom(now) {
    if (!hudEl) return;
    const hdg = Math.round(physics.headingDeg) % 360;
    if (headingReadoutEl) {
      headingReadoutEl.textContent = `${String(hdg).padStart(3, '0')}° ${cardinalLabel(hdg)}`;
    }
    if (compassStripEl) {
      // Shift tape so current heading aligns with center needle
      const px = (physics.headingDeg + 180) * 4;
      compassStripEl.style.transform = `translateX(${(-px).toFixed(1)}px)`;
    }
    if (speedReadoutEl) speedReadoutEl.textContent = String(Math.round(physics.speedKts));
    if (throttleFillEl) throttleFillEl.style.height = `${Math.round(physics.throttle * 100)}%`;
    if (throttleLabelEl) {
      throttleLabelEl.textContent = physics.boosting
        ? 'MAX'
        : physics.throttle < 0.06
          ? 'HVR'
          : `${Math.round(physics.throttle * 100)}%`;
    }
    if (boostFillEl) {
      boostFillEl.style.width = `${Math.round(physics.boostFuel * 100)}%`;
      boostFillEl.classList.toggle('is-boosting', physics.boosting);
    }
    if (altReadoutEl) altReadoutEl.textContent = Math.round(physics.altitudeFt).toLocaleString();
    if (vsiReadoutEl) {
      const vsi = Math.round(physics.verticalSpeedFpm / 10) * 10;
      vsiReadoutEl.textContent = vsi > 20 ? `VS +${vsi} FT/M` : vsi < -20 ? `VS ${vsi} FT/M` : 'VS 0 FT/M';
    }
    if (atmoGlowEl) {
      if (chaseCam.unified3D) {
        // Unified true-3D ray-cast sky dome & orbital limb halo render in terrain-3d.js directly behind the planet.
        atmoGlowEl.style.opacity = '0';
      } else {
        // Planar/Argus realms retain the subtle atmospheric horizon veil.
        const lowAltAtmo = clamp(1 - (physics.altitudeFt - 3200) / (10500 - 3200), 0, 1);
        const skyUpBoost = clamp(chaseCam.lookUpRatio * 0.92, 0, 0.92);
        atmoGlowEl.style.opacity = clamp(Math.max(lowAltAtmo * 0.85, skyUpBoost), 0, 1).toFixed(3);
        atmoGlowEl.style.setProperty('--sky-lift', `${Math.round(chaseCam.lookUpRatio * 100)}%`);
        const worldKey = String(currentLocation?.world || 'azeroth').toLowerCase();
        if (atmoGlowEl.dataset.realm !== worldKey) atmoGlowEl.dataset.realm = worldKey;
      }
    }
    if (pitchBarEl) {
      pitchBarEl.style.transform = `translateY(${(-physics.pitchDeg * 0.52).toFixed(1)}px) rotate(${(-physics.rollDeg * 0.45).toFixed(1)}deg)`;
    }

    if (ascendBtnEl) {
      const highAltOrbital = Boolean(selectedVehicle?.spaceCapable) && physics.altitudeFt >= 13500;
      ascendBtnEl.classList.toggle('is-orbital-ready', highAltOrbital);
      const lbl = ascendBtnEl.querySelector('[data-flight-ascend-label]');
      if (lbl) {
        lbl.textContent = highAltOrbital ? 'Orbit ↗' : 'Space ↗';
      }
    }

    // Throttle live world/zone location lookup to ~4Hz (accurately shows all 61 worlds!)
    if (now - lastLocationPoll > 250) {
      lastLocationPoll = now;
      if (activeCosmicBody) {
        currentLocation = {
          zone: '',
          region: activeCosmicBody.systemName || 'Great Dark Beyond',
          world: activeCosmicBody.name,
        };
        if (locationLineEl) locationLineEl.textContent = formatFlightLocationLine(currentLocation).toUpperCase();
      } else {
        const loc = globe?.getFlightLocation?.();
        if (loc && (loc.zone || loc.region || loc.world)) {
          currentLocation = loc;
          if (locationLineEl) locationLineEl.textContent = formatFlightLocationLine(loc).toUpperCase();
        }
      }
    }
  }

  // ── Public Lifecycle Methods ──────────────────────────────────────────

  function openHangar() {
    if (transitionFx.mode === 'ascent' || transitionFx.mode === 'warp-handoff') return;
    resetControls();
    if (transitionFx.mode === 'reentry') resetTransitionFx();
    ensureHangarDialog();
    if (!userPickedStart) {
      const currentWorld = globe?.getEarthPose?.()?.worldId;
      selectedStartId = currentWorld && currentWorld !== 'azeroth' ? 'current' : 'current';
    }
    const startSelect = hangarDialog.querySelector('#flight-start-select');
    if (startSelect) startSelect.value = selectedStartId;
    if (!hangarDialog.open) {
      hangarOpen = true;
      hangarDialog.showModal();
    }
    resizeHangarPreview();
    renderHangarCards();
  }

  async function startFlight(options = {}) {
    const attempt = ++launchId;
    try {
      await enterFlight(options, attempt);
    } catch (error) {
      if (attempt !== launchId) return;
      console.error('Flight simulator startup failed', error);
      const wasActive = active;
      stop();
      if (!wasActive) onActiveChange?.(false);
      const status = doc.getElementById('map-status');
      if (status) {
        status.textContent = 'Flight couldn’t start. Check your connection and enable WebGL 2, then try again.';
        status.hidden = false;
      }
    }
  }

  async function enterFlight({ vehicle = selectedVehicle, startLocationId = selectedStartId, entryMode = 'standard', bodyId = '', systemId = '', cameraMode = '' }, attempt) {
    ++loadToken;
    selectedVehicle = vehicle || FLIGHT_STARSHIPS[0];
    selectedStartId = startLocationId || 'current';
    stopHangarPreviewLoop();
    ensureOverlay();
    resetControls();
    resetTransitionFx();

    if (cameraMode === 'first' || cameraMode === 'nose') {
      const noseIdx = FLIGHT_CAMERA_MODES.findIndex(m => m.id === 'nose');
      if (noseIdx >= 0) cameraModeIndex = noseIdx;
    } else if (cameraMode === 'third' || cameraMode === 'chase') {
      const chaseIdx = FLIGHT_CAMERA_MODES.findIndex(m => m.id === 'chase');
      if (chaseIdx >= 0) cameraModeIndex = chaseIdx;
    }
    if (cameraBtnEl) {
      cameraBtnEl.textContent = FLIGHT_CAMERA_MODES[cameraModeIndex]?.label || 'Chase';
    }

    if (!active) {
      savedGlobeView = globe?.captureView?.() || null;
      savedBasemap = globe?.getBasemap?.() || 'artwork';
    }

    // Resolve departure realm & coordinates (supports both 5 Core Atlas Worlds and all 56 Cosmic Worlds!)
    const normalizedBodyId = String(bodyId || '').trim().toLowerCase();
    const preset = FLIGHT_START_LOCATIONS.find(l => l.id === selectedStartId) || FLIGHT_START_LOCATIONS[0];
    const cosmicCandidate = !preset.worldId && normalizedBodyId && !CORE_ATLAS_FLIGHT_WORLDS.has(normalizedBodyId)
      ? getCosmosBodyById(normalizedBodyId)
      : null;

    if (!cosmicCandidate) {
      clearCosmicWorld();
      const beforePose = globe?.getEarthPose?.() || {};
      const targetWorldId = preset.worldId || (normalizedBodyId && normalizedBodyId !== 'azeroth' ? normalizedBodyId : null);
      if (targetWorldId && CORE_ATLAS_FLIGHT_WORLDS.has(targetWorldId) && targetWorldId !== beforePose.worldId) {
        await onSelectWorld?.(targetWorldId);
        if (attempt !== launchId) return;
      }
    }

    const currentPose = cosmicCandidate ? { yaw: 0, pitch: 0.14, projection: 'sphere', canBasemap: false } : (globe?.getEarthPose?.() || {});
    const startYaw = cosmicCandidate ? 0.45 : (preset.yaw !== null ? preset.yaw : (Number.isFinite(currentPose.yaw) ? currentPose.yaw : 0));
    const startPitch = cosmicCandidate ? 0.18 : (preset.pitch !== null ? preset.pitch : (Number.isFinite(currentPose.pitch) ? currentPose.pitch : 0));
    const isOrbitalReentry = entryMode === 'orbital';

    physics = createFlightPhysicsState({
      yaw: startYaw,
      pitch: startPitch,
      headingDeg: preset.headingDeg ?? 0,
      altitudeFt: isOrbitalReentry ? ORBITAL_REENTRY_START_ALT_FT : Math.min(preset.altitudeFt ?? 2600, 3400),
      throttle: isOrbitalReentry ? 0.78 : 0.52,
      speedKts: isOrbitalReentry ? Math.round((selectedVehicle.maxSpeedKts || 520) * 1.12) : undefined,
      cruiseSpeedKts: selectedVehicle.cruiseSpeedKts,
      maxSpeedKts: selectedVehicle.maxSpeedKts,
    });
    if (isOrbitalReentry) {
      physics.pitchDeg = ORBITAL_REENTRY_INITIAL_PITCH_DEG;
      physics.verticalSpeedFpm = -4200;
    }
    physics.worldProjection = cosmicCandidate
      ? 'sphere'
      : (currentPose.projection || (normalizedBodyId === 'outland' || normalizedBodyId === 'mardum' ? 'plane' : normalizedBodyId === 'argus' ? 'argus' : 'sphere'));
    orbitOffset.yaw = 0;
    orbitOffset.pitch = 0;
    orbitOffset.targetYaw = 0;
    orbitOffset.targetPitch = 0;
    orbitOffset.dragging = false;
    orbitOffset.pointerId = null;
    orbitOffset.idleTime = 0;
    orbitOffset.recentering = false;
    chaseCam.yawLag = 0;
    chaseCam.pitchLag = 0;
    chaseCam.rollLag = 0;
    chaseCam.lookUpRatio = 0;
    chaseCam.snapped = false;
    mouseAim.x = 0;
    mouseAim.y = 0;
    mouseAim.active = false;
    mouseAim.needsFreshMove = false;
    mouseAim.keyboardLockUntil = 0;
    updateAimReticleVisual(0, 0);
    syncTouchThrottleSlider();

    if (!cosmicCandidate) {
      // Automatically engage 3D tilted view + satellite minimap basemap when supported
      globe?.setTilt?.(0.96, false);
      if (globe?.setBasemap && currentPose.canBasemap !== false) {
        const applied = globe.setBasemap('minimap');
        if (basemapBtnEl) {
          const isSat = applied === 'minimap';
          basemapBtnEl.setAttribute('aria-pressed', String(isSat));
          basemapBtnEl.querySelector('span').textContent = isSat ? 'Sat' : 'Art';
        }
      }
      globe?.setFlightPose?.({
        yaw: physics.yaw,
        pitch: physics.pitch,
        bearing: physics.heading,
        tilt: altitudeToGlobeTilt(physics.altitudeFt),
        scale: altitudeToGlobeScale(physics.altitudeFt),
      });
    }

    if (vehiclePillNameEl) vehiclePillNameEl.textContent = selectedVehicle.name;
    if (ascendBtnEl) {
      ascendBtnEl.classList.toggle('is-starship', Boolean(selectedVehicle.spaceCapable));
      ascendBtnEl.classList.toggle('is-orbital-ready', Boolean(selectedVehicle.spaceCapable) && physics.altitudeFt >= 13500);
    }

    const wasActive = active;
    active = true;
    overlayRoot.hidden = false;
    if (!wasActive) onActiveChange?.(true, { vehicle: selectedVehicle, entryMode });

    audio.setMuted(soundBtnEl?.getAttribute('aria-pressed') === 'false');
    await ensureThreeScene();
    if (attempt !== launchId) return;

    if (cosmicCandidate) {
      const configured = configureCosmicWorld(normalizedBodyId, systemId);
      currentLocation = {
        zone: '',
        region: configured?.systemName || 'Great Dark Beyond',
        world: configured?.name || cosmicCandidate.name,
      };
    } else {
      clearCosmicWorld();
      if (basemapBtnEl) basemapBtnEl.hidden = currentPose.canBasemap === false;
      const locNow = globe?.getFlightLocation?.() || {};
      currentLocation = {
        zone: preset.zone || locNow.zone || '',
        region: preset.worldId ? preset.region : (locNow.region || ''),
        world: locNow.world || (preset.worldId ? preset.region : (normalizedBodyId || '')),
      };
    }
    if (locationLineEl) locationLineEl.textContent = formatFlightLocationLine(currentLocation).toUpperCase();

    if (isOrbitalReentry) beginOrbitalReentryFx(normalizedBodyId || currentPose.worldId || 'azeroth');
    if (!rafId && active) {
      lastFrameTs = 0;
      rafId = requestAnimationFrame(frame);
    }
    await loadVehicleModel(selectedVehicle);
  }

  function launchSpaceSim({ immediate = false } = {}) {
    const vehicle = selectedVehicle;
    if (immediate || !active || hangarOpen) {
      completeSpaceSimNavigation(vehicle);
      return;
    }
    if (vehicle?.spaceCapable) {
      beginOrbitalAscent({ reason: 'hud', quickHandoff: false });
    } else {
      beginOrbitalAscent({ reason: 'hud', quickHandoff: true });
    }
  }

  function stop({ restoreView = true, keepOverlayForNavigation = false } = {}) {
    ++launchId;
    ++loadToken;
    if (hangarDialog?.open) hangarDialog.close('stop');
    stopHangarPreviewLoop();
    const wasActive = active;
    active = false;
    resetControls();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (!keepOverlayForNavigation) {
      clearCosmicWorld();
      clearFlightBootVeil();
      resetTransitionFx();
      if (overlayRoot) overlayRoot.hidden = true;
    }
    audio.setMuted(true);

    if (wasActive && restoreView) {
      if (savedBasemap && globe?.setBasemap) {
        globe.setBasemap(savedBasemap);
      }
      if (savedGlobeView && globe?.restoreView) {
        globe.restoreView(savedGlobeView);
      }
      savedGlobeView = null;
      savedBasemap = null;
    } else if (wasActive) {
      globe?.setFlightPose?.({ flightCamera: null });
    }

    if (wasActive && !keepOverlayForNavigation) {
      onActiveChange?.(false);
    }
  }

  async function openDirect({ shipId = '', entryMode = 'orbital', bodyId = '', systemId = '', cameraMode = '' } = {}) {
    const vehicle = resolveFlightVehicleById(shipId, { preferSpaceCapable: true });
    const normalizedBody = String(bodyId || '').trim().toLowerCase();
    const poseWorld = String(globe?.getEarthPose?.()?.worldId || '').trim().toLowerCase();
    const isCoreWorld = !normalizedBody || CORE_ATLAS_FLIGHT_WORLDS.has(normalizedBody);
    const presetForBody = isCoreWorld && normalizedBody && normalizedBody !== poseWorld
      ? FLIGHT_START_LOCATIONS.find(l => l.worldId === normalizedBody)
      : null;
    const startLocationId = presetForBody ? presetForBody.id : 'current';
    if (hangarDialog?.open) hangarDialog.close('direct');
    await startFlight({
      vehicle,
      startLocationId,
      entryMode: entryMode || 'orbital',
      bodyId: normalizedBody || poseWorld || 'azeroth',
      systemId,
      cameraMode,
    });
  }

  function open(options = null) {
    if (options && typeof options === 'object' && options.autoStart) {
      return openDirect({
        shipId: options.shipId || '',
        entryMode: options.entryMode || 'orbital',
        bodyId: options.bodyId || '',
        systemId: options.systemId || '',
        cameraMode: options.cameraMode || '',
      });
    }
    openHangar();
  }

  function dispose() {
    stop({ restoreView: false });
    clearTimeout(searchDebounce);
    clearCurrentVehicleModel();
    clearHangarPreviewModel();
    hangarPreview.resizeObserver?.disconnect?.();
    hangarPreview.resizeObserver = null;
    if (hangarPreview.renderer) {
      hangarPreview.renderer.dispose?.();
      hangarPreview.renderer = null;
    }
    if (cloudField) {
      scene?.remove?.(cloudField.mesh);
      cloudField.mesh?.geometry?.dispose?.();
      cloudField.mesh?.material?.dispose?.();
      cloudField = null;
    }
    if (skyStars) {
      scene?.remove?.(skyStars);
      skyStars.geometry?.dispose?.();
      skyStars.material?.dispose?.();
      skyStars = null;
    }
    if (cloudPuffTexture) {
      cloudPuffTexture.dispose?.();
      cloudPuffTexture = null;
    }
    if (softExhaustTexture) {
      softExhaustTexture.dispose?.();
      softExhaustTexture = null;
    }
    if (windParticles) {
      scene?.remove?.(windParticles);
      windParticles.geometry?.dispose?.();
      windParticles.material?.dispose?.();
      windParticles = null;
    }
    if (cosmicWorldRig) {
      scene?.remove?.(cosmicWorldRig.group);
      cosmicWorldRig.skyMesh?.geometry?.dispose?.();
      cosmicWorldRig.skyMat?.dispose?.();
      cosmicWorldRig.planetMesh?.geometry?.dispose?.();
      cosmicWorldRig.planetMat?.dispose?.();
      cosmicWorldRig.haloMesh?.geometry?.dispose?.();
      cosmicWorldRig.haloMat?.dispose?.();
      cosmicWorldRig.texture?.dispose?.();
      cosmicWorldRig = null;
    }
    resizeObserver?.disconnect?.();
    resizeObserver = null;
    audio.dispose();
    if (renderer) {
      renderer.dispose?.();
      renderer = null;
    }
    while (cleanups.length) {
      const fn = cleanups.pop();
      fn();
    }
    overlayRoot?.remove?.();
    overlayRoot = null;
    hangarDialog?.remove?.();
    hangarDialog = null;
  }

  return {
    open,
    openDirect,
    openHangar,
    startFlight,
    launchSpaceSim,
    stop,
    isActive: () => active,
    getState: () => ({
      active,
      vehicle: selectedVehicle,
      physics: { ...physics },
      location: { ...currentLocation },
      bodyId: resolveCurrentWorldBodyId(),
      systemId: resolveCurrentSpaceSystemId(),
      cosmicBody: activeCosmicBody
        ? { id: activeCosmicBody.id, name: activeCosmicBody.name, systemId: activeCosmicBody.systemId }
        : null,
      cameraMode: FLIGHT_CAMERA_MODES[cameraModeIndex]?.id || 'chase',
      transitionMode: transitionFx.mode,
    }),
    dispose,
  };
}
