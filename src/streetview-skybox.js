// Authentic World of Warcraft Skybox, 6-Band Atmospheric Gradient & Lighting Engine
// for Azeroth Street View.
//
// Features:
//   - Genuine WoW `LightData`-style 6-band vertical sky gradient
//     (Zenith 90° -> Upper 30° -> Mid-Low 15° -> Low 5° -> Horizon Smog 0° -> Below-Horizon Fog)
//   - Sun disc + Mie atmospheric scattering corona
//   - Azeroth's iconic Twin Moons (White Lady & Blue Child) with procedural lunar maria
//     at Night, Dawn, and Sunset (automatically suppressed on Outland, Draenor, Argus, K'aresh, etc.)
//   - Twinkling multi-layer starfield, cosmic nebula ribbons, polar aurora curtains, & soft cloud decks
//   - Live streaming & rendering of REAL verified Blizzard CASC `LightSkybox` M2 domes
//     (with dynamic bounding-radius normalization, multi-layer celestial/aurora support,
//      Classic-client graceful fallbacks, slow yaw drift, UV cloud scrolling, & smooth cross-fading)
//   - Zero per-frame GC allocations; strictly compatible with `src/vendor/space-3d-engine.min.js`.

const VALID_TIMES = new Set(['day', 'sunset', 'night', 'dawn']);
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const DEFAULT_DOME_RADIUS = 4200;
const DEFAULT_M2_RADIUS = 1620;
const DEFAULT_FOG_START = 220;
const DEFAULT_FOG_END = 1650;

// ---------------------------------------------------------------------------
// Verified Live Blizzard CASC LightSkybox M2 FileDataIDs
// (Verified against live `LightSkybox.db2` + Wago CASC MD21/MD20 + SKIN + BLP2)
// ---------------------------------------------------------------------------

export const VERIFIED_SKYBOX_FIDS = Object.freeze({
  // Azeroth — Eastern Kingdoms & Kalimdor
  ELWYNN_12: 7355775,          // 12ELW Sky01 (20 subs, 2252 tris)
  STORMWIND_8XP: 1888477,      // 8XP Stormwind (1 sub, 696 tris)
  CLASSIC_STARS: 130629,       // Environments\Stars\Stars.mdx (Classic-universal additive stars)
  DUNMOROGH_WINTER: 1537289,   // arathibasin_wintersky01.mdx (5 subs, 428 tris)
  DUSKWOOD_WITCH: 1776063,     // 8DRU Witch Skybox (4 subs, 628 tris)
  DEATH_CLOUDS: 130495,        // Environments\Stars\DeathClouds.mdx (Classic-universal)
  COASTAL_ISLAND: 525142,      // costalislandskybox.mdx (3 subs, 2210 tris)
  EVERSONG_DAWNWELL: 7241239,  // 12ESW_Sky02_Dawnwell (7 subs, 1066 tris)
  EVERSONG_CLEAN: 6856016,     // 12ESW_Sky01_NoVoidStorm (7 subs, 1066 tris)
  FIRELANDS: 512948,           // firelandssky01.mdx (5 subs, 3638 tris)
  VOLCANIC_10CAN: 4505901,     // 10CAN Volcanic (5 subs, 1135 tris)
  DUROTAR_12: 7409758,         // 12DUR Sky01 (16 subs, 5684 tris)
  ASHENVALE_WSG: 2351480,      // 8WSG Sky Alliance Side (3 subs, 323 tris)
  ELUNE_MOON: 2322316,         // 8DRK EluneMoon Sky (6 subs, 342 tris)
  ULDUM_DESERT: 375466,        // uldum_sky01.mdx (2 subs, 1610 tris)
  VOLDUN_DESERT: 1513195,      // 8DES Desert Sky (8 subs, 264 tris)

  // Outland (TBC — Twisting Nether planets, nebulae & storm domes)
  OUTLAND_HELLFIRE: 130525,    // Environments\Stars\HellfireSkyBox.mdx (23 subs, 2070 tris)
  OUTLAND_NAGRAND: 130575,     // environments\stars\nagrandskybox.mdx (13 subs, 3574 tris)
  OUTLAND_NETHERSTORM: 130593, // Environments\Stars\NetherstormSkyBox.mdx (20 subs, 3012 tris)
  OUTLAND_SHADOWMOON: 130623,  // environments\stars\shadowmoonskybox.mdx (5 subs, 4276 tris)
  OUTLAND_BONEWASTES: 130481,  // Environments\Stars\BoneWastesSkyBox.mdx (5 subs, 3200 tris)
  ZANGAR_SPORES: 1085791,      // spiresofarrak_zangar_sky01.mdx (1 sub, 144 tris)

  // Northrend (WotLK)
  NORTHREND_COLDARRA: 130485,  // ENVIRONMENTS\Stars\ColdarraSky.mdx (8 subs, 5664 tris)
  NORTHREND_DALARAN: 235302,   // ENVIRONMENTS\Stars\DalaranSkyBox.mdx (11 subs, 3560 tris)
  ICECROWN_DARK: 235326,       // ENVIRONMENTS\Stars\IceCrownDarkSky.mdx (10 subs, 6220 tris)
  ICECROWN_CITADEL: 130551,    // ENVIRONMENTS\Stars\IceCrownCitadelSky.mdx (13 subs, 4134 tris)
  STORMPEAKS_A: 235357,        // ENVIRONMENTS\Stars\StormPeaks_SkyA.mdx (11 subs, 6288 tris)
  AURORA_CLASSIC: 130452,      // ENVIRONMENTS\Stars\Aurora.mdx (1 sub, 1804 tris, additive)
  AURORA_YELLOWGREEN: 235282,  // ENVIRONMENTS\Stars\AuroraYellowGreen.mdx (1 sub, 1148 tris, additive)

  // Pandaria (MoP)
  PANDARIA_JADE: 533473,       // environments\stars\jadeforestsky01.mdx (4 subs, 1130 tris)
  PANDARIA_VALLEY: 534551,     // environments\stars\valleyfourwindssky01.mdx (3 subs, 2210 tris)

  // Draenor (WoD)
  DRAENOR_NAGRAND: 960027,     // environments\stars\nagrand_sky01.mdx (14 subs, 5606 tris)
  DRAENOR_SHADOWMOON: 798530,  // environments\stars\shadowmoon_sky01.mdx (15 subs, 8282 tris)

  // Broken Isles, Suramar & Argus (Legion)
  BROKENISLES_AZSUNA: 1112994, // environments\stars\azsuna_sky01.mdx (4 subs, 1918 tris)
  SURAMAR_CITY: 1610323,       // Suramar_City_Sky01_Layer01.m2 (4 subs, 804 tris)
  SURAMAR_CELESTIAL: 1610322,  // Suramar_City_Sky01 Celestial Layer (1 sub, 240 tris)
  SURAMAR_SKY: 1138059,        // environments\stars\suramar_sky01.mdx (3 subs, 550 tris)
  ARGUS_SURFACE: 1518353,      // 7ARG NetherSky01 Surface (24 subs, 10442 tris)
  BROKENSHORE_FEL: 1243612,    // environments\stars\brokenshore_sky_fel01.mdx (9 subs, 6712 tris)

  // Kul Tiras & Zandalar (BfA)
  KULTIRAS_STORMSONG: 1999349, // 8RIV Stormsong Sky (5 subs, 415 tris)
  KULTIRAS_MAIN: 1720334,      // 8KUL Sky (1 sub, 96 tris)
  ZANDALAR_MAIN: 1721777,      // 8zul Zuldazar Main (2 subs, 160 tris)

  // Shadowlands, Dragon Isles, Khaz Algar, Deepholm, Void/K'aresh
  DEEPHOLM: 378272,            // environments\stars\deepholm_sky01.mdx (4 subs, 1640 tris)
  BASTION: 3087787,            // 9PLN Bastion Sky (14 subs, 2045 tris)
  ARDENWEALD: 3065764,         // 9ARD_MainSky (10 subs, 20882 tris)
  DRAGONISLES_MAIN: 4579925,   // 10DRG Sky (10 subs, 3084 tris)
  EMERALD_DREAM: 5333222,      // 10EMD Zone Skybox (9 subs, 5064 tris)
  KHAZALGAR_MAIN: 5412968,     // 11ETI Sky (15 subs, 1873 tris)
  VOID_KARESH: 5917746,        // 11KRS Main Skybox (17 subs, 6791 tris)
  VOID_VOIDSTORM: 6359753,     // 12VDL Sky (17 subs, 10781 tris)
});

// ---------------------------------------------------------------------------
// Color Helpers (Pure, Zero-Dep)
// ---------------------------------------------------------------------------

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

function rgbToHex(r, g, b) {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return `#${((1 << 24) | (cr << 16) | (cg << 8) | cb).toString(16).slice(1)}`;
}

function lerpHex(hexA, hexB, t) {
  const f = Math.max(0, Math.min(1, Number(t) || 0));
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  return rgbToHex(r1 + (r2 - r1) * f, g1 + (g2 - g1) * f, b1 + (b2 - b1) * f);
}

function normalizeDir3(dir, fallback = [0.5, 0.48, -0.72]) {
  const d = Array.isArray(dir) && dir.length >= 3 ? dir : fallback;
  const x = Number(d[0]) || 0;
  const y = Number(d[1]) || 0;
  const z = Number(d[2]) || 0;
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

// ---------------------------------------------------------------------------
// Curated Biome Skybox & 6-Band WoW LightData Catalog
// ---------------------------------------------------------------------------

export const BIOME_SKYBOX_CATALOG = {
  elwynn: {
    name: 'Elwynn Forest',
    isAzeroth: true,
    exoticFactor: 0.0,
    skyTop: '#164994',
    skyMiddle: '#3d82cf',
    skyBand1: '#7ab6e8',
    skyBand2: '#badbf0',
    skySmog: '#d9eadf',
    fogColor: '#b9d4cd',
    sunColor: '#fff2cc',
    sunHaloColor: '#ffe7a3',
    sunDir: [0.58, 0.46, -0.67],
    ambientColor: '#7cb5ef',
    diffuseColor: '#fff0c7',
    interiorAmbient: '#786652',
    ambientGround: '#4a5c35',
    cloudColor: '#fffdf5',
    cloudShadow: '#8ea8c7',
    waterShallow: '#287d91',
    waterDeep: '#0d364d',
    fogStart: 240,
    fogEnd: 1750,
    cloudDensity: 0.42,
    stars: 0.0,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.ELWYNN_12,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.STORMWIND_8XP],
      targetRadius: 1620,
      scale: 1.0,
      verticalOffset: -30,
      yawSpeed: 0.0028,
      uvScroll: [0.0022, 0.0],
      opacity: 0.84,
      tint: '#ffffff',
      blendMode: 'auto',
      horizonFade: 0.35,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.85,
      tint: '#cfe0ff',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  dunmorogh: {
    name: 'Dun Morogh',
    isAzeroth: true,
    exoticFactor: 0.05,
    skyTop: '#204275',
    skyMiddle: '#5382ba',
    skyBand1: '#8fb4dc',
    skyBand2: '#c5dcef',
    skySmog: '#dceaf5',
    fogColor: '#c4d8e8',
    sunColor: '#f0f7ff',
    sunHaloColor: '#d9ecff',
    sunDir: [0.46, 0.36, -0.81],
    ambientColor: '#9dc6f0',
    diffuseColor: '#eef6ff',
    interiorAmbient: '#806952',
    ambientGround: '#8296ae',
    cloudColor: '#f5f9ff',
    cloudShadow: '#93aec9',
    waterShallow: '#5489a8',
    waterDeep: '#1b3e5c',
    fogStart: 190,
    fogEnd: 1450,
    cloudDensity: 0.50,
    stars: 0.0,
    auroraStrength: 0.14,
    auroraColorA: '#48f0c8',
    auroraColorB: '#5ca8ff',
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.DUNMOROGH_WINTER,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.NORTHREND_COLDARRA],
      targetRadius: 1580,
      scale: 1.0,
      verticalOffset: -25,
      yawSpeed: 0.0032,
      uvScroll: [0.0026, 0.0],
      opacity: 0.85,
      tint: '#eef6ff',
      blendMode: 'auto',
      horizonFade: 0.38,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.88,
      tint: '#d9ebff',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  westfall: {
    name: 'Westfall',
    isAzeroth: true,
    exoticFactor: 0.05,
    skyTop: '#24528f',
    skyMiddle: '#5d91c7',
    skyBand1: '#a2bfdb',
    skyBand2: '#e0d2b4',
    skySmog: '#ebd9b5',
    fogColor: '#d9c6a3',
    sunColor: '#ffebc2',
    sunHaloColor: '#ffd485',
    sunDir: [0.64, 0.38, -0.66],
    ambientColor: '#9ebde0',
    diffuseColor: '#ffe7b3',
    interiorAmbient: '#7d6649',
    ambientGround: '#755f3b',
    cloudColor: '#fff5de',
    cloudShadow: '#a69c91',
    waterShallow: '#39808a',
    waterDeep: '#154154',
    fogStart: 230,
    fogEnd: 1700,
    cloudDensity: 0.38,
    stars: 0.0,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.PANDARIA_VALLEY,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.ELWYNN_12, VERIFIED_SKYBOX_FIDS.STORMWIND_8XP],
      targetRadius: 1620,
      scale: 1.0,
      verticalOffset: -30,
      yawSpeed: 0.0034,
      uvScroll: [0.0028, 0.0],
      opacity: 0.82,
      tint: '#fff1d4',
      blendMode: 'auto',
      horizonFade: 0.36,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.85,
      tint: '#d6e4ff',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  duskwood: {
    name: 'Duskwood',
    isAzeroth: true,
    exoticFactor: 0.38,
    skyTop: '#0b1224',
    skyMiddle: '#1b2b42',
    skyBand1: '#2e4659',
    skyBand2: '#4d6570',
    skySmog: '#5b7275',
    fogColor: '#3f545c',
    sunColor: '#a6c4db',
    sunHaloColor: '#7ea6c4',
    sunDir: [-0.42, 0.44, -0.79],
    ambientColor: '#4e6980',
    diffuseColor: '#9dbbd4',
    interiorAmbient: '#665242',
    ambientGround: '#242e2c',
    cloudColor: '#738c99',
    cloudShadow: '#2a3947',
    waterShallow: '#24454a',
    waterDeep: '#0d1e24',
    fogStart: 130,
    fogEnd: 980,
    cloudDensity: 0.66,
    stars: 0.48,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.DUSKWOOD_WITCH,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.DEATH_CLOUDS],
      targetRadius: 1580,
      scale: 1.0,
      verticalOffset: -35,
      yawSpeed: 0.0038,
      uvScroll: [0.0032, 0.0],
      opacity: 0.86,
      tint: '#99b8cc',
      blendMode: 'auto',
      horizonFade: 0.42,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0007,
      uvScroll: [0.0, 0.0],
      opacity: 0.90,
      tint: '#b8d4f0',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  tirisfal: {
    name: 'Tirisfal Glades',
    isAzeroth: true,
    exoticFactor: 0.32,
    skyTop: '#162124',
    skyMiddle: '#2c4042',
    skyBand1: '#49615e',
    skyBand2: '#6f857b',
    skySmog: '#8a9c91',
    fogColor: '#6d7f78',
    sunColor: '#b5d6c5',
    sunHaloColor: '#96bfa8',
    sunDir: [-0.35, 0.28, -0.89],
    ambientColor: '#637a76',
    diffuseColor: '#b5d6c5',
    interiorAmbient: '#525c52',
    ambientGround: '#313b35',
    cloudColor: '#9db0a7',
    cloudShadow: '#42524c',
    waterShallow: '#314f48',
    waterDeep: '#162624',
    fogStart: 150,
    fogEnd: 1120,
    cloudDensity: 0.64,
    stars: 0.12,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.DEATH_CLOUDS,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.DUSKWOOD_WITCH],
      targetRadius: 1560,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0042,
      uvScroll: [0.0036, 0.0],
      opacity: 0.80,
      tint: '#a8bfb4',
      blendMode: 'auto',
      horizonFade: 0.45,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.72,
      tint: '#b8d9c8',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  tropical: {
    name: 'Stranglethorn Vale',
    isAzeroth: true,
    exoticFactor: 0.0,
    skyTop: '#0d5694',
    skyMiddle: '#2c93cc',
    skyBand1: '#65c0e0',
    skyBand2: '#a8e3e6',
    skySmog: '#c8f0e8',
    fogColor: '#9dd6d4',
    sunColor: '#fff6d4',
    sunHaloColor: '#ffe9a8',
    sunDir: [0.35, 0.72, -0.59],
    ambientColor: '#78c9e8',
    diffuseColor: '#fff5d1',
    interiorAmbient: '#786b52',
    ambientGround: '#406934',
    cloudColor: '#ffffff',
    cloudShadow: '#7db5c4',
    waterShallow: '#23a6a6',
    waterDeep: '#094461',
    fogStart: 240,
    fogEnd: 1800,
    cloudDensity: 0.36,
    stars: 0.0,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.COASTAL_ISLAND,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.ZANDALAR_MAIN],
      targetRadius: 1620,
      scale: 1.0,
      verticalOffset: -30,
      yawSpeed: 0.0030,
      uvScroll: [0.0024, 0.0],
      opacity: 0.84,
      tint: '#f7ffff',
      blendMode: 'auto',
      horizonFade: 0.34,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.88,
      tint: '#d6f0ff',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  eversong: {
    name: 'Eversong Woods',
    isAzeroth: true,
    exoticFactor: 0.08,
    skyTop: '#1f4987',
    skyMiddle: '#5e90cf',
    skyBand1: '#a2bfdf',
    skyBand2: '#e8cfa6',
    skySmog: '#f5d9a6',
    fogColor: '#dec69b',
    sunColor: '#ffe8ad',
    sunHaloColor: '#ffd280',
    sunDir: [0.55, 0.44, -0.71],
    ambientColor: '#98bbe8',
    diffuseColor: '#ffe6a6',
    interiorAmbient: '#8c6f46',
    ambientGround: '#7a592d',
    cloudColor: '#fff3d6',
    cloudShadow: '#b09a86',
    waterShallow: '#3b8c9e',
    waterDeep: '#154463',
    fogStart: 250,
    fogEnd: 1850,
    cloudDensity: 0.34,
    stars: 0.0,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.EVERSONG_DAWNWELL,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.EVERSONG_CLEAN, VERIFIED_SKYBOX_FIDS.ELWYNN_12],
      targetRadius: 1620,
      scale: 1.0,
      verticalOffset: -25,
      yawSpeed: 0.0024,
      uvScroll: [0.0018, 0.0],
      opacity: 0.86,
      tint: '#fff0cf',
      blendMode: 'auto',
      horizonFade: 0.32,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.85,
      tint: '#ffe9c2',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  volcanic: {
    name: 'Blackrock & Volcanic',
    isAzeroth: true,
    exoticFactor: 0.55,
    skyTop: '#1f0e10',
    skyMiddle: '#592218',
    skyBand1: '#8f3c24',
    skyBand2: '#bd5a2c',
    skySmog: '#d17438',
    fogColor: '#8c4b30',
    sunColor: '#ffaa55',
    sunHaloColor: '#ff7033',
    sunDir: [-0.50, 0.32, -0.80],
    ambientColor: '#a85a3b',
    diffuseColor: '#ffa64d',
    interiorAmbient: '#753824',
    ambientGround: '#3d211b',
    cloudColor: '#d47c48',
    cloudShadow: '#421a14',
    waterShallow: '#d9531e',
    waterDeep: '#6b1c0b',
    fogStart: 160,
    fogEnd: 1220,
    cloudDensity: 0.58,
    stars: 0.0,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.FIRELANDS,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.VOLCANIC_10CAN, VERIFIED_SKYBOX_FIDS.DEATH_CLOUDS],
      targetRadius: 1600,
      scale: 1.0,
      verticalOffset: -45,
      yawSpeed: 0.0046,
      uvScroll: [0.004, 0.001],
      opacity: 0.88,
      tint: '#ffb480',
      blendMode: 'auto',
      horizonFade: 0.35,
    },
  },

  durotar: {
    name: 'Durotar',
    isAzeroth: true,
    exoticFactor: 0.04,
    skyTop: '#184482',
    skyMiddle: '#4c86bd',
    skyBand1: '#8fb8d4',
    skyBand2: '#d9c6a3',
    skySmog: '#edd2a4',
    fogColor: '#d9bc92',
    sunColor: '#fff0c8',
    sunHaloColor: '#ffd98a',
    sunDir: [0.42, 0.62, -0.66],
    ambientColor: '#9ec4e8',
    diffuseColor: '#ffefc2',
    interiorAmbient: '#825d40',
    ambientGround: '#a0603e',
    cloudColor: '#fff3db',
    cloudShadow: '#ad9480',
    waterShallow: '#2a7887',
    waterDeep: '#103e52',
    fogStart: 250,
    fogEnd: 1850,
    cloudDensity: 0.26,
    stars: 0.0,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.DUROTAR_12,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.ULDUM_DESERT],
      targetRadius: 1620,
      scale: 1.0,
      verticalOffset: -30,
      yawSpeed: 0.0026,
      uvScroll: [0.002, 0.0],
      opacity: 0.82,
      tint: '#fff3db',
      blendMode: 'auto',
      horizonFade: 0.35,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.90,
      tint: '#dceaff',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  mulgore: {
    name: 'Mulgore',
    isAzeroth: true,
    exoticFactor: 0.0,
    skyTop: '#155096',
    skyMiddle: '#4794d4',
    skyBand1: '#8ac5e8',
    skyBand2: '#cce4dc',
    skySmog: '#e6edd8',
    fogColor: '#c9d9c5',
    sunColor: '#fff5d4',
    sunHaloColor: '#ffe7a8',
    sunDir: [0.54, 0.56, -0.63],
    ambientColor: '#8cc2ed',
    diffuseColor: '#fff3cc',
    interiorAmbient: '#7a664b',
    ambientGround: '#596e39',
    cloudColor: '#fffef7',
    cloudShadow: '#93aec4',
    waterShallow: '#308a8f',
    waterDeep: '#104254',
    fogStart: 260,
    fogEnd: 1900,
    cloudDensity: 0.44,
    stars: 0.0,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.PANDARIA_VALLEY,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.ELWYNN_12],
      targetRadius: 1640,
      scale: 1.0,
      verticalOffset: -30,
      yawSpeed: 0.0028,
      uvScroll: [0.0022, 0.0],
      opacity: 0.84,
      tint: '#fffef5',
      blendMode: 'auto',
      horizonFade: 0.34,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.92,
      tint: '#d9ebff',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  ashenvale: {
    name: 'Ashenvale',
    isAzeroth: true,
    exoticFactor: 0.18,
    skyTop: '#142a63',
    skyMiddle: '#335a99',
    skyBand1: '#648ec2',
    skyBand2: '#98bdd6',
    skySmog: '#b3d4db',
    fogColor: '#8db3c4',
    sunColor: '#e6f0ff',
    sunHaloColor: '#c7deff',
    sunDir: [-0.46, 0.48, -0.75],
    ambientColor: '#7ca0d9',
    diffuseColor: '#e0eeff',
    interiorAmbient: '#5a5f7a',
    ambientGround: '#334d42',
    cloudColor: '#dcecff',
    cloudShadow: '#5a739c',
    waterShallow: '#2d7d94',
    waterDeep: '#11334d',
    fogStart: 200,
    fogEnd: 1550,
    cloudDensity: 0.40,
    stars: 0.22,
    auroraStrength: 0.08,
    auroraColorA: '#70a8ff',
    auroraColorB: '#a87dff',
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.ASHENVALE_WSG,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.ELWYNN_12],
      targetRadius: 1600,
      scale: 1.0,
      verticalOffset: -35,
      yawSpeed: 0.0022,
      uvScroll: [0.0018, 0.0],
      opacity: 0.84,
      tint: '#dceaff',
      blendMode: 'auto',
      horizonFade: 0.34,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.ELUNE_MOON,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.CLASSIC_STARS],
      targetRadius: 1720,
      scale: 1.0,
      verticalOffset: -15,
      yawSpeed: 0.0009,
      uvScroll: [0.0, 0.0],
      opacity: 0.90,
      tint: '#d9ecff',
      blendMode: 'auto',
      horizonFade: 0.22,
    },
  },

  desert: {
    name: 'Uldum & Tanaris',
    isAzeroth: true,
    exoticFactor: 0.08,
    skyTop: '#164d94',
    skyMiddle: '#4b8ac7',
    skyBand1: '#99c1db',
    skyBand2: '#e3d0a8',
    skySmog: '#f2dcb0',
    fogColor: '#e0c79b',
    sunColor: '#fff5d1',
    sunHaloColor: '#ffe094',
    sunDir: [0.36, 0.68, -0.64],
    ambientColor: '#a6cbe8',
    diffuseColor: '#fff2c4',
    interiorAmbient: '#8c724d',
    ambientGround: '#a88754',
    cloudColor: '#fff6e0',
    cloudShadow: '#bfa88a',
    waterShallow: '#2b8f94',
    waterDeep: '#0f4759',
    fogStart: 260,
    fogEnd: 1950,
    cloudDensity: 0.22,
    stars: 0.0,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.ULDUM_DESERT,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.VOLDUN_DESERT],
      targetRadius: 1640,
      scale: 1.0,
      verticalOffset: -35,
      yawSpeed: 0.0022,
      uvScroll: [0.0018, 0.0],
      opacity: 0.80,
      tint: '#fff4d9',
      blendMode: 'auto',
      horizonFade: 0.36,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.94,
      tint: '#e3efff',
      blendMode: 'additive',
      horizonFade: 0.22,
    },
  },

  outland: {
    name: 'Outland (Hellfire)',
    isAzeroth: false,
    exoticFactor: 0.68,
    skyTop: '#120826',
    skyMiddle: '#3d1c5e',
    skyBand1: '#753875',
    skyBand2: '#a85b7c',
    skySmog: '#bf7582',
    fogColor: '#87516e',
    sunColor: '#ffbe8a',
    sunHaloColor: '#ff8f70',
    sunDir: [0.48, 0.42, -0.77],
    ambientColor: '#9b7ec4',
    diffuseColor: '#ffbe8a',
    interiorAmbient: '#754d59',
    ambientGround: '#6b3c32',
    cloudColor: '#d99bb5',
    cloudShadow: '#4f2854',
    waterShallow: '#3f6c96',
    waterDeep: '#1c1e4d',
    fogStart: 220,
    fogEnd: 1650,
    cloudDensity: 0.34,
    stars: 0.78,
    nebulaStrength: 0.62,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.OUTLAND_HELLFIRE,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.OUTLAND_BONEWASTES],
      targetRadius: 1650,
      scale: 1.0,
      verticalOffset: 0,
      yawSpeed: 0.0014,
      uvScroll: [0.0, 0.0],
      opacity: 0.96,
      tint: '#ffffff',
      blendMode: 'auto',
      horizonFade: 0.08,
    },
  },

  zangarmarsh: {
    name: 'Zangarmarsh',
    isAzeroth: false,
    exoticFactor: 0.58,
    skyTop: '#0d1b3d',
    skyMiddle: '#1e426e',
    skyBand1: '#2e6b8a',
    skyBand2: '#4e919c',
    skySmog: '#6ba8ad',
    fogColor: '#487a8a',
    sunColor: '#9ce8ff',
    sunHaloColor: '#66d4f0',
    sunDir: [-0.38, 0.40, -0.83],
    ambientColor: '#5c9ec2',
    diffuseColor: '#9ee6fa',
    interiorAmbient: '#3b6175',
    ambientGround: '#243d4d',
    cloudColor: '#80c4d9',
    cloudShadow: '#264966',
    waterShallow: '#2aa6b8',
    waterDeep: '#0d364d',
    fogStart: 150,
    fogEnd: 1180,
    cloudDensity: 0.52,
    stars: 0.56,
    nebulaStrength: 0.42,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.ZANGAR_SPORES,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.OUTLAND_BONEWASTES],
      targetRadius: 1580,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0022,
      uvScroll: [0.002, 0.0],
      opacity: 0.86,
      tint: '#a8ebff',
      blendMode: 'auto',
      horizonFade: 0.30,
    },
    celestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.OUTLAND_BONEWASTES,
      targetRadius: 1720,
      scale: 1.0,
      verticalOffset: 0,
      yawSpeed: 0.0012,
      uvScroll: [0.0, 0.0],
      opacity: 0.72,
      tint: '#8cd4f5',
      blendMode: 'auto',
      horizonFade: 0.12,
    },
  },

  nagrand: {
    name: 'Outland Nagrand',
    isAzeroth: false,
    exoticFactor: 0.25,
    skyTop: '#0d4e7d',
    skyMiddle: '#2c88b8',
    skyBand1: '#68bad6',
    skyBand2: '#a6dde0',
    skySmog: '#ccece6',
    fogColor: '#9cd1d4',
    sunColor: '#fff5cf',
    sunHaloColor: '#ffe6a3',
    sunDir: [0.52, 0.54, -0.66],
    ambientColor: '#7cc7e6',
    diffuseColor: '#fff2c7',
    interiorAmbient: '#6b755c',
    ambientGround: '#4a7038',
    cloudColor: '#f7fffc',
    cloudShadow: '#6ba4ba',
    waterShallow: '#28a8ad',
    waterDeep: '#0c475c',
    fogStart: 250,
    fogEnd: 1850,
    cloudDensity: 0.44,
    stars: 0.32,
    nebulaStrength: 0.25,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.OUTLAND_NAGRAND,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.DRAENOR_NAGRAND],
      targetRadius: 1650,
      scale: 1.0,
      verticalOffset: 0,
      yawSpeed: 0.0016,
      uvScroll: [0.0, 0.0],
      opacity: 0.94,
      tint: '#ffffff',
      blendMode: 'auto',
      horizonFade: 0.10,
    },
  },

  shadowmoon: {
    name: 'Shadowmoon Valley (Outland)',
    isAzeroth: false,
    exoticFactor: 0.72,
    skyTop: '#091712',
    skyMiddle: '#193d29',
    skyBand1: '#2f633b',
    skyBand2: '#558c48',
    skySmog: '#6ea352',
    fogColor: '#486e3b',
    sunColor: '#a9ff6e',
    sunHaloColor: '#75e846',
    sunDir: [0.30, 0.45, -0.84],
    ambientColor: '#558744',
    diffuseColor: '#a9ff6e',
    interiorAmbient: '#394f34',
    ambientGround: '#273022',
    cloudColor: '#90bf73',
    cloudShadow: '#264227',
    waterShallow: '#489635',
    waterDeep: '#102e16',
    fogStart: 170,
    fogEnd: 1320,
    cloudDensity: 0.50,
    stars: 0.58,
    nebulaStrength: 0.48,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.OUTLAND_SHADOWMOON,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.BROKENSHORE_FEL],
      targetRadius: 1650,
      scale: 1.0,
      verticalOffset: 0,
      yawSpeed: 0.0020,
      uvScroll: [0.0, 0.0],
      opacity: 0.95,
      tint: '#d9ffc9',
      blendMode: 'auto',
      horizonFade: 0.10,
    },
  },

  netherstorm: {
    name: 'Netherstorm',
    isAzeroth: false,
    exoticFactor: 0.78,
    skyTop: '#0d0621',
    skyMiddle: '#331259',
    skyBand1: '#69248a',
    skyBand2: '#9c45a8',
    skySmog: '#bd6ec2',
    fogColor: '#753985',
    sunColor: '#e8a8ff',
    sunHaloColor: '#d470ff',
    sunDir: [-0.44, 0.46, -0.77],
    ambientColor: '#9a66cc',
    diffuseColor: '#e6a6ff',
    interiorAmbient: '#5c3c75',
    ambientGround: '#3d244f',
    cloudColor: '#d194e6',
    cloudShadow: '#421d59',
    waterShallow: '#6c42a6',
    waterDeep: '#221045',
    fogStart: 200,
    fogEnd: 1550,
    cloudDensity: 0.36,
    stars: 0.90,
    nebulaStrength: 0.78,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.OUTLAND_NETHERSTORM,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.OUTLAND_HELLFIRE],
      targetRadius: 1650,
      scale: 1.0,
      verticalOffset: 0,
      yawSpeed: 0.0018,
      uvScroll: [0.0, 0.0],
      opacity: 0.96,
      tint: '#f5deff',
      blendMode: 'auto',
      horizonFade: 0.08,
    },
  },

  northrend: {
    name: 'Northrend',
    isAzeroth: true,
    exoticFactor: 0.10,
    skyTop: '#163359',
    skyMiddle: '#3f709c',
    skyBand1: '#74a4c9',
    skyBand2: '#abcde3',
    skySmog: '#c5dfef',
    fogColor: '#a6c6dd',
    sunColor: '#dff2ff',
    sunHaloColor: '#bfe3ff',
    sunDir: [0.42, 0.34, -0.84],
    ambientColor: '#7eb2db',
    diffuseColor: '#dff2ff',
    interiorAmbient: '#667585',
    ambientGround: '#607a94',
    cloudColor: '#e8f5ff',
    cloudShadow: '#7395b3',
    waterShallow: '#396f91',
    waterDeep: '#102b47',
    fogStart: 200,
    fogEnd: 1550,
    cloudDensity: 0.46,
    stars: 0.10,
    auroraStrength: 0.38,
    auroraColorA: '#3cf2bd',
    auroraColorB: '#59a6ff',
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.NORTHREND_COLDARRA,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.NORTHREND_DALARAN],
      targetRadius: 1600,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0024,
      uvScroll: [0.002, 0.0],
      opacity: 0.86,
      tint: '#edf7ff',
      blendMode: 'auto',
      horizonFade: 0.32,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.AURORA_CLASSIC,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.CLASSIC_STARS],
      targetRadius: 1700,
      scale: 1.0,
      verticalOffset: 20,
      yawSpeed: 0.0020,
      uvScroll: [0.006, 0.0],
      opacity: 0.82,
      tint: '#9effe0',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  icecrown: {
    name: 'Icecrown Glacier',
    isAzeroth: true,
    exoticFactor: 0.48,
    skyTop: '#0a162b',
    skyMiddle: '#1a3657',
    skyBand1: '#2f577d',
    skyBand2: '#557fa3',
    skySmog: '#7ea6c4',
    fogColor: '#4a6b8a',
    sunColor: '#cfe8ff',
    sunHaloColor: '#8ec4f5',
    sunDir: [-0.45, 0.26, -0.85],
    ambientColor: '#7ea8cc',
    diffuseColor: '#c4e2ff',
    interiorAmbient: '#47617a',
    ambientGround: '#435d78',
    cloudColor: '#8cb3d1',
    cloudShadow: '#2b4561',
    waterShallow: '#295778',
    waterDeep: '#0c2036',
    fogStart: 165,
    fogEnd: 1280,
    cloudDensity: 0.56,
    stars: 0.32,
    auroraStrength: 0.26,
    auroraColorA: '#5ce6ff',
    auroraColorB: '#4c7dff',
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.ICECROWN_DARK,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.ICECROWN_CITADEL],
      targetRadius: 1600,
      scale: 1.0,
      verticalOffset: -10,
      yawSpeed: 0.0036,
      uvScroll: [0.003, 0.0],
      opacity: 0.92,
      tint: '#cde4ff',
      blendMode: 'auto',
      horizonFade: 0.24,
    },
    celestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.ICECROWN_CITADEL,
      targetRadius: 1720,
      scale: 1.0,
      verticalOffset: 0,
      yawSpeed: -0.0018,
      uvScroll: [0.002, 0.0],
      opacity: 0.52,
      tint: '#99ccf5',
      blendMode: 'auto',
      horizonFade: 0.28,
    },
  },

  stormpeaks: {
    name: 'The Storm Peaks',
    isAzeroth: true,
    exoticFactor: 0.20,
    skyTop: '#10264d',
    skyMiddle: '#2c5b8c',
    skyBand1: '#5d91bd',
    skyBand2: '#9cc4de',
    skySmog: '#c4e0f0',
    fogColor: '#96b9d4',
    sunColor: '#e6f5ff',
    sunHaloColor: '#b3e0ff',
    sunDir: [0.38, 0.32, -0.87],
    ambientColor: '#85b8e0',
    diffuseColor: '#e3f4ff',
    interiorAmbient: '#667b94',
    ambientGround: '#637d99',
    cloudColor: '#e6f4ff',
    cloudShadow: '#6485a6',
    waterShallow: '#3b7499',
    waterDeep: '#122f4d',
    fogStart: 210,
    fogEnd: 1650,
    cloudDensity: 0.44,
    stars: 0.24,
    auroraStrength: 0.72,
    auroraColorA: '#54ff9e',
    auroraColorB: '#48c8ff',
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.STORMPEAKS_A,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.NORTHREND_COLDARRA],
      targetRadius: 1600,
      scale: 1.0,
      verticalOffset: -15,
      yawSpeed: 0.0022,
      uvScroll: [0.002, 0.0],
      opacity: 0.88,
      tint: '#eaf6ff',
      blendMode: 'auto',
      horizonFade: 0.28,
    },
    celestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.AURORA_YELLOWGREEN,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.AURORA_CLASSIC],
      targetRadius: 1710,
      scale: 1.0,
      verticalOffset: 45,
      yawSpeed: 0.0024,
      uvScroll: [0.007, 0.0],
      opacity: 0.85,
      tint: '#b8ffcf',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  pandaria: {
    name: 'Pandaria',
    isAzeroth: true,
    exoticFactor: 0.04,
    skyTop: '#145585',
    skyMiddle: '#489bbd',
    skyBand1: '#86cad4',
    skyBand2: '#bce6d9',
    skySmog: '#d9f0dc',
    fogColor: '#b7dcc8',
    sunColor: '#fff5d1',
    sunHaloColor: '#ffe8a8',
    sunDir: [0.50, 0.52, -0.69],
    ambientColor: '#84c9d6',
    diffuseColor: '#fff4cc',
    interiorAmbient: '#786e56',
    ambientGround: '#486942',
    cloudColor: '#f7fff7',
    cloudShadow: '#85b0b5',
    waterShallow: '#319c8e',
    waterDeep: '#0d4757',
    fogStart: 220,
    fogEnd: 1720,
    cloudDensity: 0.44,
    stars: 0.0,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.PANDARIA_JADE,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.PANDARIA_VALLEY],
      targetRadius: 1620,
      scale: 1.0,
      verticalOffset: -30,
      yawSpeed: 0.0026,
      uvScroll: [0.002, 0.0],
      opacity: 0.86,
      tint: '#f7fff9',
      blendMode: 'auto',
      horizonFade: 0.34,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.88,
      tint: '#d9f5f0',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  draenor: {
    name: 'Draenor',
    isAzeroth: false,
    exoticFactor: 0.30,
    skyTop: '#1b346b',
    skyMiddle: '#4a6ea8',
    skyBand1: '#889ec9',
    skyBand2: '#c9b8cf',
    skySmog: '#e3c8cc',
    fogColor: '#bfa9bd',
    sunColor: '#ffebc2',
    sunHaloColor: '#ffd49e',
    sunDir: [0.54, 0.48, -0.69],
    ambientColor: '#92a8d9',
    diffuseColor: '#ffe7ba',
    interiorAmbient: '#735e59',
    ambientGround: '#594e3f',
    cloudColor: '#fff0e6',
    cloudShadow: '#7b7899',
    waterShallow: '#388596',
    waterDeep: '#143852',
    fogStart: 230,
    fogEnd: 1750,
    cloudDensity: 0.42,
    stars: 0.45,
    nebulaStrength: 0.38,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.DRAENOR_NAGRAND,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.OUTLAND_NAGRAND],
      targetRadius: 1640,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0018,
      uvScroll: [0.0014, 0.0],
      opacity: 0.92,
      tint: '#fff6f0',
      blendMode: 'auto',
      horizonFade: 0.22,
    },
    nightSkyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.DRAENOR_SHADOWMOON,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.OUTLAND_NETHERSTORM],
      targetRadius: 1650,
      scale: 1.0,
      verticalOffset: -15,
      yawSpeed: 0.0012,
      uvScroll: [0.0, 0.0],
      opacity: 0.95,
      tint: '#e0d6ff',
      blendMode: 'auto',
      horizonFade: 0.16,
    },
  },

  brokenisles: {
    name: 'Broken Isles',
    isAzeroth: true,
    exoticFactor: 0.10,
    skyTop: '#164682',
    skyMiddle: '#4381ba',
    skyBand1: '#80b3d9',
    skyBand2: '#bad6e3',
    skySmog: '#d8e6e8',
    fogColor: '#b0cbd6',
    sunColor: '#fff2cf',
    sunHaloColor: '#ffe2a3',
    sunDir: [0.48, 0.46, -0.75],
    ambientColor: '#82b5de',
    diffuseColor: '#ffefc7',
    interiorAmbient: '#73685c',
    ambientGround: '#4a5e47',
    cloudColor: '#f7fbff',
    cloudShadow: '#7b99b5',
    waterShallow: '#2b8294',
    waterDeep: '#0f3952',
    fogStart: 225,
    fogEnd: 1720,
    cloudDensity: 0.44,
    stars: 0.06,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.BROKENISLES_AZSUNA,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.NORTHREND_DALARAN],
      targetRadius: 1620,
      scale: 1.0,
      verticalOffset: -30,
      yawSpeed: 0.0024,
      uvScroll: [0.0018, 0.0],
      opacity: 0.86,
      tint: '#f5faff',
      blendMode: 'auto',
      horizonFade: 0.34,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.88,
      tint: '#d9e8ff',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  suramar: {
    name: 'Suramar & Dalaran',
    isAzeroth: true,
    exoticFactor: 0.46,
    skyTop: '#101336',
    skyMiddle: '#2c3370',
    skyBand1: '#535299',
    skyBand2: '#7e72ba',
    skySmog: '#9987c9',
    fogColor: '#6f659c',
    sunColor: '#e8e4ff',
    sunHaloColor: '#c2b5ff',
    sunDir: [-0.40, 0.38, -0.83],
    ambientColor: '#98a6f0',
    diffuseColor: '#e6e0ff',
    interiorAmbient: '#695c8c',
    ambientGround: '#59527a',
    cloudColor: '#c7bef0',
    cloudShadow: '#494378',
    waterShallow: '#42609e',
    waterDeep: '#171d4d',
    fogStart: 200,
    fogEnd: 1580,
    cloudDensity: 0.38,
    stars: 0.64,
    nebulaStrength: 0.42,
    auroraStrength: 0.16,
    auroraColorA: '#8c7dff',
    auroraColorB: '#59baff',
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.SURAMAR_CITY,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.SURAMAR_SKY, VERIFIED_SKYBOX_FIDS.NORTHREND_DALARAN],
      targetRadius: 1600,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0018,
      uvScroll: [0.0014, 0.0],
      opacity: 0.90,
      tint: '#e6deff',
      blendMode: 'auto',
      horizonFade: 0.30,
    },
    celestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.SURAMAR_CELESTIAL,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.CLASSIC_STARS],
      targetRadius: 1720,
      scale: 1.0,
      verticalOffset: 0,
      yawSpeed: 0.0010,
      uvScroll: [0.0, 0.0],
      opacity: 0.84,
      tint: '#d9ccff',
      blendMode: 'auto',
      horizonFade: 0.24,
    },
  },

  kultiras: {
    name: 'Kul Tiras',
    isAzeroth: true,
    exoticFactor: 0.06,
    skyTop: '#1b3d63',
    skyMiddle: '#4c779e',
    skyBand1: '#84a6bf',
    skyBand2: '#b3c9d4',
    skySmog: '#cfdde3',
    fogColor: '#aebfc9',
    sunColor: '#f5f0dc',
    sunHaloColor: '#e8dfc2',
    sunDir: [0.46, 0.40, -0.79],
    ambientColor: '#84a8c7',
    diffuseColor: '#f5efdb',
    interiorAmbient: '#6e655a',
    ambientGround: '#48594f',
    cloudColor: '#edf2f5',
    cloudShadow: '#73899c',
    waterShallow: '#2d687a',
    waterDeep: '#0f2f45',
    fogStart: 190,
    fogEnd: 1480,
    cloudDensity: 0.54,
    stars: 0.0,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.KULTIRAS_STORMSONG,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.KULTIRAS_MAIN, VERIFIED_SKYBOX_FIDS.COASTAL_ISLAND],
      targetRadius: 1620,
      scale: 1.0,
      verticalOffset: -30,
      yawSpeed: 0.0032,
      uvScroll: [0.0026, 0.0],
      opacity: 0.86,
      tint: '#f2f7fa',
      blendMode: 'auto',
      horizonFade: 0.36,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.82,
      tint: '#cfe2f5',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  zandalar: {
    name: 'Zandalar',
    isAzeroth: true,
    exoticFactor: 0.04,
    skyTop: '#0f5791',
    skyMiddle: '#3494c7',
    skyBand1: '#74c2db',
    skyBand2: '#bce3db',
    skySmog: '#def0df',
    fogColor: '#aed6cc',
    sunColor: '#fff4c7',
    sunHaloColor: '#ffe08f',
    sunDir: [0.38, 0.68, -0.62],
    ambientColor: '#7fc9e0',
    diffuseColor: '#fff2bf',
    interiorAmbient: '#826b46',
    ambientGround: '#4a6b36',
    cloudColor: '#fffcf0',
    cloudShadow: '#7ba8b3',
    waterShallow: '#249ea3',
    waterDeep: '#0a4159',
    fogStart: 240,
    fogEnd: 1800,
    cloudDensity: 0.38,
    stars: 0.0,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.ZANDALAR_MAIN,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.COASTAL_ISLAND],
      targetRadius: 1620,
      scale: 1.0,
      verticalOffset: -25,
      yawSpeed: 0.0028,
      uvScroll: [0.0022, 0.0],
      opacity: 0.85,
      tint: '#fffcf2',
      blendMode: 'auto',
      horizonFade: 0.35,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.88,
      tint: '#e0f2ff',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  dragonisles: {
    name: 'Dragon Isles',
    isAzeroth: true,
    exoticFactor: 0.0,
    skyTop: '#15468c',
    skyMiddle: '#4c8fd1',
    skyBand1: '#8dc1e8',
    skyBand2: '#cbe0e6',
    skySmog: '#e8e5d3',
    fogColor: '#c9d7db',
    sunColor: '#fff0c4',
    sunHaloColor: '#ffdf94',
    sunDir: [0.60, 0.48, -0.64],
    ambientColor: '#88b9eb',
    diffuseColor: '#ffefc2',
    interiorAmbient: '#7d6f58',
    ambientGround: '#59634c',
    cloudColor: '#fffdf5',
    cloudShadow: '#8eaac4',
    waterShallow: '#3689a3',
    waterDeep: '#123e5e',
    fogStart: 260,
    fogEnd: 1950,
    cloudDensity: 0.40,
    stars: 0.0,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.DRAGONISLES_MAIN,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.ELWYNN_12, VERIFIED_SKYBOX_FIDS.PANDARIA_VALLEY],
      targetRadius: 1640,
      scale: 1.0,
      verticalOffset: -25,
      yawSpeed: 0.0024,
      uvScroll: [0.0018, 0.0],
      opacity: 0.86,
      tint: '#fffdf7',
      blendMode: 'auto',
      horizonFade: 0.34,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.88,
      tint: '#dceaff',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  khazalgar: {
    name: 'Khaz Algar',
    isAzeroth: true,
    exoticFactor: 0.04,
    skyTop: '#184475',
    skyMiddle: '#4984b8',
    skyBand1: '#86b4d6',
    skyBand2: '#bfd6d9',
    skySmog: '#dce5d8',
    fogColor: '#bacac4',
    sunColor: '#ffeec2',
    sunHaloColor: '#ffdc91',
    sunDir: [0.50, 0.46, -0.73],
    ambientColor: '#82b1db',
    diffuseColor: '#ffedc0',
    interiorAmbient: '#786954',
    ambientGround: '#4d5d44',
    cloudColor: '#f7f9f2',
    cloudShadow: '#859eb3',
    waterShallow: '#307e8c',
    waterDeep: '#103b54',
    fogStart: 240,
    fogEnd: 1820,
    cloudDensity: 0.44,
    stars: 0.0,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.KHAZALGAR_MAIN,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.DRAGONISLES_MAIN, VERIFIED_SKYBOX_FIDS.ELWYNN_12],
      targetRadius: 1620,
      scale: 1.0,
      verticalOffset: -25,
      yawSpeed: 0.0026,
      uvScroll: [0.002, 0.0],
      opacity: 0.86,
      tint: '#fafcf7',
      blendMode: 'auto',
      horizonFade: 0.34,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.88,
      tint: '#dceaff',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },

  void: {
    name: "K'aresh & Voidstorm",
    isAzeroth: false,
    exoticFactor: 0.82,
    skyTop: '#070514',
    skyMiddle: '#211045',
    skyBand1: '#43217a',
    skyBand2: '#64349e',
    skySmog: '#7844b0',
    fogColor: '#482873',
    sunColor: '#d09cff',
    sunHaloColor: '#a864ff',
    sunDir: [-0.35, 0.42, -0.84],
    ambientColor: '#6a42a6',
    diffuseColor: '#cf9aff',
    interiorAmbient: '#4c2f78',
    ambientGround: '#241838',
    cloudColor: '#9a70cc',
    cloudShadow: '#2b154d',
    waterShallow: '#482e80',
    waterDeep: '#140c30',
    fogStart: 190,
    fogEnd: 1480,
    cloudDensity: 0.40,
    stars: 0.92,
    nebulaStrength: 0.84,
    auroraStrength: 0.20,
    auroraColorA: '#9f5eff',
    auroraColorB: '#4a88ff',
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.VOID_KARESH,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.VOID_VOIDSTORM, VERIFIED_SKYBOX_FIDS.OUTLAND_NETHERSTORM],
      targetRadius: 1660,
      scale: 1.0,
      verticalOffset: 0,
      yawSpeed: 0.0014,
      uvScroll: [0.0, 0.0],
      opacity: 0.96,
      tint: '#ede0ff',
      blendMode: 'auto',
      horizonFade: 0.06,
    },
  },

  // Additional realms/biomes referenced in `streetview-world-coords.js`
  fel: {
    name: 'Argus & Burning Legion',
    isAzeroth: false,
    exoticFactor: 0.78,
    skyTop: '#08140d',
    skyMiddle: '#183d23',
    skyBand1: '#316939',
    skyBand2: '#579148',
    skySmog: '#6ea352',
    fogColor: '#486e3b',
    sunColor: '#a9ff6e',
    sunHaloColor: '#75e846',
    sunDir: [0.30, 0.45, -0.84],
    ambientColor: '#558744',
    diffuseColor: '#a9ff6e',
    interiorAmbient: '#364d30',
    ambientGround: '#273022',
    cloudColor: '#90bf73',
    cloudShadow: '#203b22',
    waterShallow: '#489635',
    waterDeep: '#102e16',
    fogStart: 175,
    fogEnd: 1340,
    cloudDensity: 0.46,
    stars: 0.62,
    nebulaStrength: 0.56,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.ARGUS_SURFACE,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.BROKENSHORE_FEL, VERIFIED_SKYBOX_FIDS.OUTLAND_SHADOWMOON],
      targetRadius: 1660,
      scale: 1.0,
      verticalOffset: 0,
      yawSpeed: 0.0015,
      uvScroll: [0.0, 0.0],
      opacity: 0.96,
      tint: '#e6ffd9',
      blendMode: 'auto',
      horizonFade: 0.06,
    },
  },

  deepholm: {
    name: 'Deepholm',
    isAzeroth: false,
    exoticFactor: 0.72,
    skyTop: '#140c29',
    skyMiddle: '#2e1d54',
    skyBand1: '#4d3578',
    skyBand2: '#6b5294',
    skySmog: '#7e66a3',
    fogColor: '#574378',
    sunColor: '#c9a6ff',
    sunHaloColor: '#9e75ff',
    sunDir: [0.15, 0.78, -0.60],
    ambientColor: '#7a63a8',
    diffuseColor: '#c4a1ff',
    interiorAmbient: '#574575',
    ambientGround: '#322645',
    cloudColor: '#9d85c4',
    cloudShadow: '#372654',
    waterShallow: '#584491',
    waterDeep: '#1d143d',
    fogStart: 150,
    fogEnd: 1180,
    cloudDensity: 0.52,
    stars: 0.40,
    nebulaStrength: 0.48,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.DEEPHOLM,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.OUTLAND_NETHERSTORM],
      targetRadius: 1620,
      scale: 1.0,
      verticalOffset: 0,
      yawSpeed: 0.0016,
      uvScroll: [0.0015, 0.0],
      opacity: 0.94,
      tint: '#e3d4ff',
      blendMode: 'auto',
      horizonFade: 0.14,
    },
  },

  bastion: {
    name: 'Bastion',
    isAzeroth: false,
    exoticFactor: 0.24,
    skyTop: '#1f5394',
    skyMiddle: '#5e9dd6',
    skyBand1: '#a2cef0',
    skyBand2: '#dce9f2',
    skySmog: '#f2edd8',
    fogColor: '#d9e3eb',
    sunColor: '#fff6d6',
    sunHaloColor: '#ffe9a8',
    sunDir: [0.56, 0.52, -0.64],
    ambientColor: '#9dc9f0',
    diffuseColor: '#fff5d1',
    interiorAmbient: '#8a8270',
    ambientGround: '#787d68',
    cloudColor: '#ffffff',
    cloudShadow: '#9dbbd4',
    waterShallow: '#4da8c4',
    waterDeep: '#1c5c80',
    fogStart: 260,
    fogEnd: 1950,
    cloudDensity: 0.44,
    stars: 0.14,
    auroraStrength: 0.0,
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.BASTION,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.DRAGONISLES_MAIN],
      targetRadius: 1640,
      scale: 1.0,
      verticalOffset: -15,
      yawSpeed: 0.0020,
      uvScroll: [0.0015, 0.0],
      opacity: 0.90,
      tint: '#fffdf7',
      blendMode: 'auto',
      horizonFade: 0.26,
    },
  },

  ardenweald: {
    name: 'Ardenweald',
    isAzeroth: false,
    exoticFactor: 0.64,
    skyTop: '#07112e',
    skyMiddle: '#162f66',
    skyBand1: '#285291',
    skyBand2: '#467ab0',
    skySmog: '#6396c2',
    fogColor: '#365885',
    sunColor: '#9ee6ff',
    sunHaloColor: '#75b8ff',
    sunDir: [-0.36, 0.50, -0.79],
    ambientColor: '#5c8fd9',
    diffuseColor: '#a6e0ff',
    interiorAmbient: '#3e5682',
    ambientGround: '#243454',
    cloudColor: '#8abdf0',
    cloudShadow: '#233b6e',
    waterShallow: '#3885b8',
    waterDeep: '#0d2652',
    fogStart: 185,
    fogEnd: 1420,
    cloudDensity: 0.40,
    stars: 0.82,
    nebulaStrength: 0.65,
    auroraStrength: 0.35,
    auroraColorA: '#54f0d8',
    auroraColorB: '#7a8cff',
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.ARDENWEALD,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.SURAMAR_CITY, VERIFIED_SKYBOX_FIDS.CLASSIC_STARS],
      targetRadius: 1640,
      scale: 1.0,
      verticalOffset: 0,
      yawSpeed: 0.0014,
      uvScroll: [0.0, 0.0],
      opacity: 0.94,
      tint: '#d9f0ff',
      blendMode: 'auto',
      horizonFade: 0.14,
    },
  },

  emerald: {
    name: 'Emerald Dream',
    isAzeroth: true,
    exoticFactor: 0.24,
    skyTop: '#0d4a5e',
    skyMiddle: '#27828c',
    skyBand1: '#5cb5ad',
    skyBand2: '#9ed9c4',
    skySmog: '#c9edd4',
    fogColor: '#9fd4ba',
    sunColor: '#f5ffd4',
    sunHaloColor: '#d9ffa8',
    sunDir: [0.46, 0.54, -0.70],
    ambientColor: '#78cfbd',
    diffuseColor: '#f2ffcc',
    interiorAmbient: '#5c7a64',
    ambientGround: '#3d6945',
    cloudColor: '#f0fff4',
    cloudShadow: '#6ba89b',
    waterShallow: '#2eb39e',
    waterDeep: '#0d4d4d',
    fogStart: 220,
    fogEnd: 1700,
    cloudDensity: 0.42,
    stars: 0.18,
    auroraStrength: 0.22,
    auroraColorA: '#6bffa8',
    auroraColorB: '#59e0ff',
    skyboxM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.EMERALD_DREAM,
      fallbackFids: [VERIFIED_SKYBOX_FIDS.PANDARIA_JADE],
      targetRadius: 1620,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0020,
      uvScroll: [0.0016, 0.0],
      opacity: 0.90,
      tint: '#ebfff2',
      blendMode: 'auto',
      horizonFade: 0.28,
    },
    nightCelestialM2: {
      fileDataId: VERIFIED_SKYBOX_FIDS.CLASSIC_STARS,
      targetRadius: 1740,
      scale: 1.0,
      verticalOffset: -20,
      yawSpeed: 0.0008,
      uvScroll: [0.0, 0.0],
      opacity: 0.85,
      tint: '#c9ffe6',
      blendMode: 'additive',
      horizonFade: 0.25,
    },
  },
};

// Biome aliases so every region/atmosphere key resolves cleanly
const BIOME_ALIASES = {
  maritime: 'kultiras',
  'kul-tiras': 'kultiras',
  'broken-isles': 'brokenisles',
  'dragon-isles': 'dragonisles',
  'khaz-algar': 'khazalgar',
  'storm-peaks': 'stormpeaks',
  'dun-morogh': 'dunmorogh',
  'emerald-dream': 'emerald',
  karesh: 'void',
  voidstorm: 'void',
  predacea: 'void',
  winter: 'dunmorogh',
  argus: 'fel',
  mardum: 'fel',
  maldraxxus: 'fel',
  revendreth: 'volcanic',
  'the-maw': 'icecrown',
  'zereth-mortis': 'bastion',
  nazjatar: 'kultiras',
  quelthalas: 'eversong',
  'darkmoon-island': 'duskwood',
};

export function normalizeBiomeKey(biomeKey) {
  const raw = String(biomeKey || 'elwynn').trim().toLowerCase();
  if (BIOME_SKYBOX_CATALOG[raw]) return raw;
  const alias = BIOME_ALIASES[raw];
  if (alias && BIOME_SKYBOX_CATALOG[alias]) return alias;
  return 'elwynn';
}

export function normalizeTimeOfDay(timeOfDay) {
  const mode = String(timeOfDay || 'day').trim().toLowerCase();
  return VALID_TIMES.has(mode) ? mode : 'day';
}

// ---------------------------------------------------------------------------
// Pure Helper: `getWowSkyPreset(biomeKey, timeOfDay)`
// Computes full 6-band WoW LightData palette, lighting, Twin Moon state,
// and active CASC Skybox M2 layers for any `(biomeKey, timeOfDay)`.
// ---------------------------------------------------------------------------

export function getWowSkyPreset(biomeKey = 'elwynn', timeOfDay = 'day') {
  const key = normalizeBiomeKey(biomeKey);
  const mode = normalizeTimeOfDay(timeOfDay);
  const base = BIOME_SKYBOX_CATALOG[key] || BIOME_SKYBOX_CATALOG.elwynn;
  const exotic = Number.isFinite(base.exoticFactor) ? base.exoticFactor : 0;
  const isAzeroth = base.isAzeroth !== false;

  // Start from Day baseline
  let skyTop = base.skyTop;
  let skyMiddle = base.skyMiddle;
  let skyBand1 = base.skyBand1;
  let skyBand2 = base.skyBand2;
  let skySmog = base.skySmog;
  let fogColor = base.fogColor;
  let sunColor = base.sunColor;
  let sunHaloColor = base.sunHaloColor;
  let sunDir = normalizeDir3(base.sunDir);
  let ambientColor = base.ambientColor;
  let diffuseColor = base.diffuseColor;
  let interiorAmbient = base.interiorAmbient;
  let ambientGround = base.ambientGround;
  let cloudColor = base.cloudColor;
  let cloudShadow = base.cloudShadow;
  let waterShallow = base.waterShallow;
  let waterDeep = base.waterDeep;
  let fogStart = base.fogStart ?? DEFAULT_FOG_START;
  let fogEnd = base.fogEnd ?? DEFAULT_FOG_END;
  let cloudDensity = base.cloudDensity ?? 0.42;
  let stars = base.stars ?? 0.0;
  let nebulaStrength = base.nebulaStrength ?? 0.0;
  let auroraStrength = base.auroraStrength ?? 0.0;
  let nightFactor = 0.0;
  let moonVisibility = 0.0;

  let m2Tint = base.skyboxM2?.tint || '#ffffff';
  let m2OpacityScale = 1.0;
  let activePrimaryM2 = base.skyboxM2 ? { ...base.skyboxM2 } : null;
  let activeCelestialM2 = base.celestialM2 ? { ...base.celestialM2 } : null;

  if (mode === 'sunset') {
    const tSky = 0.74 - exotic * 0.32;
    const tFog = 0.70 - exotic * 0.30;
    const tLight = 0.74 - exotic * 0.30;
    const tCloud = 0.74 - exotic * 0.28;

    skyTop = lerpHex(skyTop, '#181c45', tSky);
    skyMiddle = lerpHex(skyMiddle, '#6e365c', tSky);
    skyBand1 = lerpHex(skyBand1, '#bd5342', tSky);
    skyBand2 = lerpHex(skyBand2, '#f0914d', tSky);
    skySmog = lerpHex(skySmog, '#ffbe78', tSky);
    fogColor = lerpHex(fogColor, '#d9885b', tFog);
    sunColor = lerpHex(sunColor, '#ffab52', tLight);
    sunHaloColor = lerpHex(sunHaloColor, '#ff7b3b', tLight);
    sunDir = normalizeDir3([-0.82, 0.16, -0.55]);
    ambientColor = lerpHex(ambientColor, '#c47566', tLight);
    diffuseColor = lerpHex(diffuseColor, '#ffa952', tLight);
    interiorAmbient = lerpHex(interiorAmbient, '#7d5240', 0.45);
    ambientGround = lerpHex(ambientGround, '#4d3228', 0.56 - exotic * 0.20);
    cloudColor = lerpHex(cloudColor, '#ffc285', tCloud);
    cloudShadow = lerpHex(cloudShadow, '#6e3d52', tCloud);
    waterShallow = lerpHex(waterShallow, '#695c6e', 0.35);
    waterDeep = lerpHex(waterDeep, '#1c1d38', 0.35);
    fogStart = Math.round(fogStart * 0.92);
    fogEnd = Math.round(fogEnd * 0.94);
    cloudDensity = Math.min(0.76, cloudDensity + 0.06);
    stars = Math.max(stars, 0.24);
    nebulaStrength = Math.max(nebulaStrength, 0.12);
    auroraStrength = Math.min(1.0, auroraStrength * 1.15);
    nightFactor = 0.18;
    moonVisibility = isAzeroth ? 0.42 : 0.0;
    m2Tint = lerpHex(m2Tint, '#ffb885', 0.62 - exotic * 0.26);
    m2OpacityScale = 0.96;
  } else if (mode === 'night') {
    const tSky = 0.86 - exotic * 0.34;
    const tFog = 0.84 - exotic * 0.32;
    const tLight = 0.82 - exotic * 0.30;
    const tCloud = 0.84 - exotic * 0.30;

    skyTop = lerpHex(skyTop, '#040814', tSky);
    skyMiddle = lerpHex(skyMiddle, '#0b1833', tSky);
    skyBand1 = lerpHex(skyBand1, '#14274d', tSky);
    skyBand2 = lerpHex(skyBand2, '#1f3661', tSky);
    skySmog = lerpHex(skySmog, '#263d66', tSky);
    fogColor = lerpHex(fogColor, '#162540', tFog);
    sunColor = lerpHex(sunColor, '#9cc4f5', tLight);
    sunHaloColor = lerpHex(sunHaloColor, '#7aaef0', tLight);
    sunDir = normalizeDir3([-0.38, 0.56, 0.73]);
    ambientColor = lerpHex(ambientColor, '#2e4a78', tLight);
    diffuseColor = lerpHex(diffuseColor, '#8cb8f0', tLight);
    interiorAmbient = lerpHex(interiorAmbient, '#59483b', 0.35);
    ambientGround = lerpHex(ambientGround, '#172233', 0.74 - exotic * 0.24);
    cloudColor = lerpHex(cloudColor, '#3b537a', tCloud);
    cloudShadow = lerpHex(cloudShadow, '#131f38', tCloud);
    waterShallow = lerpHex(waterShallow, '#143152', 0.72 - exotic * 0.22);
    waterDeep = lerpHex(waterDeep, '#061124', 0.74 - exotic * 0.22);
    fogStart = Math.round(fogStart * 0.82);
    fogEnd = Math.round(fogEnd * 0.86);
    cloudDensity = Math.max(0.18, cloudDensity * 0.72);
    stars = Math.max(stars, 0.94);
    nebulaStrength = Math.max(nebulaStrength, 0.32);
    auroraStrength = Math.min(1.0, auroraStrength > 0.01 ? auroraStrength * 1.45 : 0.0);
    nightFactor = 1.0;
    moonVisibility = isAzeroth ? 1.0 : 0.0;

    if (base.nightSkyboxM2) {
      activePrimaryM2 = { ...base.nightSkyboxM2 };
      m2Tint = base.nightSkyboxM2.tint || '#d9e6ff';
      m2OpacityScale = 1.0;
    } else {
      m2Tint = lerpHex(m2Tint, '#4a6899', 0.68 - exotic * 0.35);
      m2OpacityScale = exotic > 0.4 ? 0.96 : 0.62;
    }
    if (!activeCelestialM2 && base.nightCelestialM2) {
      activeCelestialM2 = { ...base.nightCelestialM2 };
    }
  } else if (mode === 'dawn') {
    const tSky = 0.72 - exotic * 0.30;
    const tFog = 0.68 - exotic * 0.28;
    const tLight = 0.72 - exotic * 0.28;
    const tCloud = 0.72 - exotic * 0.26;

    skyTop = lerpHex(skyTop, '#1d2d63', tSky);
    skyMiddle = lerpHex(skyMiddle, '#62568c', tSky);
    skyBand1 = lerpHex(skyBand1, '#a67699', tSky);
    skyBand2 = lerpHex(skyBand2, '#e3a196', tSky);
    skySmog = lerpHex(skySmog, '#f7c8ab', tSky);
    fogColor = lerpHex(fogColor, '#d9ab9e', tFog);
    sunColor = lerpHex(sunColor, '#ffd09c', tLight);
    sunHaloColor = lerpHex(sunHaloColor, '#ffb58a', tLight);
    sunDir = normalizeDir3([0.84, 0.19, -0.51]);
    ambientColor = lerpHex(ambientColor, '#b090ba', tLight);
    diffuseColor = lerpHex(diffuseColor, '#ffd1a1', tLight);
    interiorAmbient = lerpHex(interiorAmbient, '#755c54', 0.42);
    ambientGround = lerpHex(ambientGround, '#4a4047', 0.56 - exotic * 0.20);
    cloudColor = lerpHex(cloudColor, '#ffd9c4', tCloud);
    cloudShadow = lerpHex(cloudShadow, '#695575', tCloud);
    waterShallow = lerpHex(waterShallow, '#637a8c', 0.35);
    waterDeep = lerpHex(waterDeep, '#1c2942', 0.35);
    fogStart = Math.round(fogStart * 0.90);
    fogEnd = Math.round(fogEnd * 0.92);
    stars = Math.max(stars, 0.20);
    nebulaStrength = Math.max(nebulaStrength, 0.10);
    auroraStrength = Math.min(1.0, auroraStrength * 1.15);
    nightFactor = 0.22;
    moonVisibility = isAzeroth ? 0.38 : 0.0;
    m2Tint = lerpHex(m2Tint, '#ffd1ba', 0.58 - exotic * 0.24);
    m2OpacityScale = 0.94;
  }

  if (activePrimaryM2) {
    activePrimaryM2.tint = m2Tint;
    activePrimaryM2.opacity = Math.max(0.05, Math.min(1.0, (activePrimaryM2.opacity ?? 0.85) * m2OpacityScale));
  }
  if (activeCelestialM2) {
    const celScale = mode === 'night' ? 1.0 : (mode === 'day' ? (base.celestialM2 ? 0.82 : 0.0) : 0.55);
    activeCelestialM2.opacity = Math.max(0.0, Math.min(1.0, (activeCelestialM2.opacity ?? 0.82) * celScale));
    if (activeCelestialM2.opacity <= 0.02) activeCelestialM2 = null;
  }

  // Twin Azeroth Moons directions (White Lady & Blue Child)
  const moon1Dir = normalizeDir3(
    mode === 'night' ? [-0.38, 0.56, 0.73]
      : mode === 'sunset' ? [0.58, 0.46, 0.67]
        : [-0.54, 0.48, 0.69]
  );
  const moon2Dir = normalizeDir3(
    mode === 'night' ? [-0.14, 0.44, 0.88]
      : mode === 'sunset' ? [0.74, 0.36, 0.56]
        : [-0.32, 0.38, 0.86]
  );

  return {
    biomeKey: key,
    biomeName: base.name,
    timeOfDay: mode,
    isAzeroth,

    // Authentic WoW 6-Band Vertical Sky Gradient
    skyTop,
    skyMiddle,
    skyBand1,
    skyBand2,
    skySmog,
    fogColor,

    // Lighting & Atmosphere
    sunColor,
    sunHaloColor,
    sunDir,
    ambientColor,
    diffuseColor,
    interiorAmbient,
    ambientGround,
    cloudColor,
    cloudShadow,
    waterShallow,
    waterDeep,
    fogStart,
    fogEnd,

    // Compatibility aliases for existing world/terrain/water/WMO shaders
    skyZenith: skyTop,
    skyMid: skyMiddle,
    skyHorizon: skyBand2,
    ambientSky: ambientColor,
    cloudTint: cloudColor,
    fogDensity: Math.max(0.0005, Math.min(0.0016, 1.35 / Math.max(400, fogEnd))),

    // Procedural atmospheric extras
    cloudDensity,
    stars,
    nebulaStrength,
    auroraStrength,
    auroraColorA: base.auroraColorA || '#48f0c8',
    auroraColorB: base.auroraColorB || '#5ca8ff',
    nightFactor,
    moonVisibility,
    moon1Dir,
    moon2Dir,

    // Real Blizzard CASC Skybox M2 dome definitions
    skyboxM2: activePrimaryM2,
    celestialM2: activeCelestialM2,
  };
}

// ---------------------------------------------------------------------------
// 6-Band WoW Atmospheric Sky Dome Shader (Zenith -> 30° -> 15° -> 5° -> Smog -> Fog)
// with Sun + Mie Corona, Azeroth Twin Moons, Stars, Nebula, Aurora & Cloud Decks
// ---------------------------------------------------------------------------

const SKY_DOME_VERT = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_DOME_FRAG = `
  uniform vec3 uSkyTop;
  uniform vec3 uSkyMiddle;
  uniform vec3 uSkyBand1;
  uniform vec3 uSkyBand2;
  uniform vec3 uSkySmog;
  uniform vec3 uFogColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSunHaloColor;
  uniform vec3 uCloudColor;
  uniform vec3 uCloudShadow;
  uniform float uCloudDensity;
  uniform float uStars;
  uniform float uNebulaStrength;
  uniform float uAuroraStrength;
  uniform vec3 uAuroraColorA;
  uniform vec3 uAuroraColorB;
  uniform float uNightFactor;
  uniform float uIsAzeroth;
  uniform float uMoonVis;
  uniform vec3 uMoon1Dir;
  uniform vec3 uMoon2Dir;
  uniform float uM2Coverage;
  uniform float uTime;
  varying vec3 vDir;

  float hash2(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float hash2b(vec2 p) {
    return fract(sin(dot(p, vec2(269.5, 183.3))) * 43758.5453123);
  }
  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash2(i);
    float b = hash2(i + vec2(1.0, 0.0));
    float c = hash2(i + vec2(0.0, 1.0));
    float d = hash2(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise2(p);
      p = m * p * 2.04 + vec2(3.1, 1.7);
      a *= 0.5;
    }
    return v;
  }

  vec3 computeStarLayer(vec2 uv, float scale, float threshold, float radius, float t) {
    vec2 grid = uv * scale;
    vec2 id = floor(grid);
    vec2 f = fract(grid);
    float seed = hash2(id);
    if (seed < threshold) return vec3(0.0);
    vec2 jitter = vec2(
      0.18 + 0.64 * hash2(id + vec2(17.3, 9.1)),
      0.18 + 0.64 * hash2b(id + vec2(5.7, 23.4))
    );
    float dist = length(f - jitter);
    float core = 1.0 - smoothstep(0.0, radius, dist);
    float twinkle = 0.74 + 0.26 * sin(t * 1.9 + seed * 48.0);
    float tintSel = hash2b(id + vec2(41.1, 13.7));
    vec3 starCol = mix(vec3(0.74, 0.86, 1.0), vec3(1.0, 0.91, 0.76), tintSel);
    float mag = mix(0.60, 1.45, fract(seed * 97.3));
    return starCol * (core * core) * twinkle * mag;
  }

  // Render an Azeroth moon disc with procedural lunar maria, gibbous limb shading & soft corona
  vec3 renderAzerothMoon(vec3 d, vec3 mDir, float angularRadius, vec3 baseCol, vec3 haloCol, float phaseBias, float seedOff) {
    float mDot = dot(d, mDir);
    float halo = pow(max(mDot, 0.0), 22.0) * 0.16 + pow(max(mDot, 0.0), 190.0) * 0.42;
    vec3 outCol = haloCol * halo;

    float cosOuter = cos(angularRadius * 1.08);
    if (mDot > cosOuter) {
      vec3 upRef = abs(mDir.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
      vec3 rightAxis = normalize(cross(upRef, mDir));
      vec3 upAxis = cross(mDir, rightAxis);
      vec3 delta = d - mDir * mDot;
      vec2 discUv = vec2(dot(delta, rightAxis), dot(delta, upAxis)) / max(sin(angularRadius), 0.001);
      float r2 = dot(discUv, discUv);
      float r = sqrt(r2);
      float discMask = 1.0 - smoothstep(0.92, 1.03, r);
      if (discMask > 0.001) {
        float zSphere = sqrt(max(0.0, 1.0 - min(r2, 1.0)));
        vec2 surfUv = discUv * 2.6 + vec2(seedOff, seedOff * 0.7);
        float maria = fbm(surfUv);
        float detail = noise2(surfUv * 3.4);
        float albedo = mix(0.72, 1.08, smoothstep(0.32, 0.74, maria * 0.75 + detail * 0.25));
        float limb = 0.74 + 0.26 * pow(zSphere, 0.45);
        float terminator = smoothstep(-0.35 + phaseBias, 0.55 + phaseBias, discUv.x * 0.85 + zSphere * 0.55);
        float lit = mix(0.32, 1.12, terminator);
        outCol += baseCol * albedo * limb * lit * discMask;
      }
    }
    return outCol;
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, -1.0, 1.0);
    float elevDeg = asin(h) * 57.2957795;

    // 1. Authentic WoW 6-Band Vertical Sky Gradient
    //    Zenith (90°) -> Upper (30°) -> Band1 (15°) -> Band2 (5°) -> Smog (0°) -> Fog (<0°)
    vec3 sky;
    if (elevDeg < 0.0) {
      float belowT = clamp(-elevDeg / 18.0, 0.0, 1.0);
      float smogBlend = smoothstep(-3.0, 0.0, elevDeg);
      vec3 nadirFog = mix(uFogColor, uFogColor * 0.68, belowT);
      sky = mix(nadirFog, uSkySmog, smogBlend * 0.65);
    } else if (elevDeg < 5.0) {
      float t = smoothstep(0.0, 5.0, elevDeg);
      sky = mix(uSkySmog, uSkyBand2, t);
    } else if (elevDeg < 15.0) {
      float t = smoothstep(5.0, 15.0, elevDeg);
      sky = mix(uSkyBand2, uSkyBand1, t);
    } else if (elevDeg < 30.0) {
      float t = smoothstep(15.0, 30.0, elevDeg);
      sky = mix(uSkyBand1, uSkyMiddle, t);
    } else {
      float t = smoothstep(30.0, 90.0, elevDeg);
      sky = mix(uSkyMiddle, uSkyTop, t);
    }

    // 2. Cosmic Nebula Ribbons (Outland, Void, Suramar, Night skies)
    if (uNebulaStrength > 0.02 && h > 0.01) {
      float nebMask = smoothstep(0.01, 0.30, h) * uNebulaStrength;
      vec2 nebUv = d.xz / (h + 0.46) * 1.25;
      float n1 = fbm(nebUv * 1.55 + vec2(2.3, -1.7));
      float n2 = fbm(nebUv * 2.65 - vec2(n1 * 0.55, uTime * 0.0018));
      float wisp = smoothstep(0.44, 0.84, n1 * 0.55 + n2 * 0.45);
      vec3 nebCol = mix(uSkyMiddle * 1.35, uCloudColor * 1.15, n2);
      sky += nebCol * wisp * nebMask * 0.28;
    }

    // 3. Polar Aurora Borealis Curtains (Northrend, Storm Peaks, Dun Morogh)
    if (uAuroraStrength > 0.02 && h > 0.08 && h < 0.92) {
      float bandEnv = smoothstep(0.08, 0.26, h) * (1.0 - smoothstep(0.58, 0.90, h));
      float az = atan(d.z, d.x);
      float wave = sin(az * 3.0 + uTime * 0.14) * 0.18 + sin(az * 7.0 - uTime * 0.09) * 0.07;
      float curtainPos = h - 0.32 - wave;
      float curtain = exp(-curtainPos * curtainPos * 42.0);
      float rays = fbm(vec2(az * 5.5 + uTime * 0.05, h * 3.2 - uTime * 0.04));
      float shimmer = smoothstep(0.32, 0.80, rays);
      vec3 aurCol = mix(uAuroraColorA, uAuroraColorB, smoothstep(-0.08, 0.18, curtainPos));
      sky += aurCol * curtain * shimmer * bandEnv * uAuroraStrength * 0.55;
    }

    // 4. Twinkling Multi-Layer Starfield
    if (uStars > 0.01 && h > 0.03) {
      vec2 starUv = d.xz / (h + 0.42);
      float elevMask = smoothstep(0.03, 0.30, h) * uStars;
      vec3 stars1 = computeStarLayer(starUv, 118.0, 0.964, 0.115, uTime);
      vec3 stars2 = computeStarLayer(starUv + vec2(7.3, 13.1), 215.0, 0.971, 0.095, uTime * 1.18);
      sky += (stars1 * 1.25 + stars2 * 0.85) * elevMask;
    }

    // 5. Sun Disc + Mie Forward-Scattering Corona
    vec3 sDir = normalize(uSunDir);
    float sunDot = max(dot(d, sDir), 0.0);
    float dayVis = clamp(1.0 - uNightFactor * 0.92, 0.0, 1.0);
    if (dayVis > 0.01) {
      float horizonBoost = 1.0 + (1.0 - smoothstep(0.0, 0.35, max(h, 0.0))) * 0.55;
      float sunDisc = smoothstep(0.99918, 0.99968, sunDot);
      float innerCorona = pow(sunDot, 160.0) * 0.52;
      float mieScatter = pow(sunDot, 14.0) * 0.24 + pow(sunDot, 4.0) * 0.11 * horizonBoost;
      sky += uSunHaloColor * (innerCorona + mieScatter) * dayVis;
      sky += uSunColor * sunDisc * 1.35 * dayVis;
    }

    // 6. Azeroth's Iconic Twin Moons — White Lady (Mu'sha) & Blue Child (Lo'sho)
    if (uIsAzeroth > 0.5 && uMoonVis > 0.01 && h > 0.0) {
      float horizonAtten = smoothstep(0.0, 0.10, h);
      vec3 m1 = normalize(uMoon1Dir);
      vec3 m2 = normalize(uMoon2Dir);
      // White Lady: larger pale ivory-silver moon (~2.15 deg radius)
      vec3 whiteLady = renderAzerothMoon(
        d, m1, 0.0375,
        vec3(0.95, 0.96, 1.0),
        vec3(0.76, 0.86, 1.0),
        -0.12, 1.4
      );
      // Blue Child: smaller cerulean-azure companion moon (~1.18 deg radius)
      vec3 blueChild = renderAzerothMoon(
        d, m2, 0.0205,
        vec3(0.64, 0.84, 1.0),
        vec3(0.38, 0.68, 1.0),
        0.08, 7.9
      );
      sky += (whiteLady + blueChild * 0.92) * uMoonVis * horizonAtten;
    }

    // 7. Soft Volumetric 2-Deck Procedural Cloud Bands
    //    Gently dialed back when a full Blizzard CASC Skybox M2 cloud dome is active
    float cloudVis = clamp(1.0 - uM2Coverage * 0.52, 0.28, 1.0);
    if (h > 0.02 && uCloudDensity > 0.01) {
      vec2 baseUv = d.xz / (h + 0.18);
      float horizonFade = smoothstep(0.02, 0.20, h) * (1.0 - smoothstep(0.78, 0.99, h) * 0.28);

      vec2 uvHi = baseUv * 0.58 + vec2(uTime * 0.0026, uTime * 0.0011);
      float cHi = fbm(uvHi * 2.4 + vec2(4.2, 1.9));
      float maskHi = smoothstep(0.60 - uCloudDensity * 0.25, 0.88, cHi);

      vec2 uvLo = baseUv * 0.84 + vec2(uTime * 0.0048, uTime * 0.0019);
      float cLo = fbm(uvLo * 2.1);
      float cLoLit = fbm((uvLo + sDir.xz * 0.065) * 2.1);
      float maskLo = smoothstep(0.56 - uCloudDensity * 0.29, 0.84, cLo);

      float sunRim = pow(sunDot, 3.0) * dayVis;
      float densityShade = clamp((cLo - cLoLit) * 2.2 + 0.56, 0.12, 1.0);
      vec3 sunlitTop = uCloudColor * 1.04 + uSunHaloColor * (0.14 + 0.34 * sunRim);
      vec3 loCol = mix(uCloudShadow, sunlitTop, clamp(densityShade * 0.76 + sunRim * 0.32, 0.0, 1.0));
      vec3 hiCol = mix(uCloudColor * 0.92, uCloudColor + uSunHaloColor * 0.24, sunRim);

      sky = mix(sky, hiCol, maskHi * horizonFade * 0.30 * cloudVis);
      sky = mix(sky, loCol, maskLo * horizonFade * 0.60 * cloudVis);
    }

    gl_FragColor = vec4(sky, 1.0);
    #include <colorspace_fragment>
  }
`;

// ---------------------------------------------------------------------------
// Real Blizzard CASC Skybox M2 ShaderMaterial
// Supports all WoW M2 blend modes (0 opaque, 1 alphaTest, 2 alpha, 3/4/7 additive,
// 5/6 modulate), UV scrolling, smooth cross-fading, texture fade-in & horizon blending.
// ---------------------------------------------------------------------------

const SKYBOX_M2_VERT = `
  uniform vec2 uUvOffset;
  varying vec2 vUv;
  varying vec3 vLocalDir;
  void main() {
    vUv = uv + uUvOffset;
    vLocalDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKYBOX_M2_FRAG = `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform float uOpacity;
  uniform float uTexFade;
  uniform vec3 uTint;
  uniform vec3 uHorizonColor;
  uniform float uHorizonFade;
  uniform float uAlphaTest;
  uniform float uOpaque;
  uniform float uAdditive;
  uniform float uAdditiveAlpha;
  uniform float uModulate;
  varying vec2 vUv;
  varying vec3 vLocalDir;

  void main() {
    if (uHasMap < 0.5) discard;
    float masterAlpha = clamp(uOpacity * uTexFade, 0.0, 1.0);
    if (masterAlpha < 0.005) discard;

    vec4 tex = texture2D(uMap, vUv);
    if (uAlphaTest > 0.01 && tex.a < uAlphaTest) discard;

    // Gentle horizon skirt fade so cloud domes melt seamlessly into horizon smog
    float horizMask = 1.0;
    if (uHorizonFade > 0.01) {
      float edge = smoothstep(-0.08, 0.08 + uHorizonFade * 0.22, vLocalDir.y);
      horizMask = mix(1.0, edge, uHorizonFade);
    }

    vec3 col = tex.rgb * uTint;

    if (uAdditive > 0.5) {
      float aWeight = (uAdditiveAlpha > 0.5 ? tex.a : 1.0) * masterAlpha * horizMask;
      vec3 addCol = col * aWeight;
      if (max(addCol.r, max(addCol.g, addCol.b)) < 0.004) discard;
      gl_FragColor = vec4(addCol, 1.0);
    } else if (uModulate > 0.5) {
      float modWeight = clamp(tex.a * masterAlpha * horizMask, 0.0, 0.92);
      if (modWeight < 0.005) discard;
      vec3 modCol = mix(vec3(1.0), max(col, vec3(0.06)), modWeight);
      gl_FragColor = vec4(modCol, 1.0);
    } else {
      float outAlpha = (uOpaque > 0.5 ? 1.0 : tex.a) * masterAlpha * horizMask;
      if (outAlpha < 0.005) discard;
      if (uHorizonFade > 0.05) {
        float fogMix = (1.0 - smoothstep(-0.02, 0.16, vLocalDir.y)) * uHorizonFade * 0.65;
        col = mix(col, uHorizonColor, fogMix);
      }
      gl_FragColor = vec4(col, outAlpha);
    }
    #include <colorspace_fragment>
  }
`;

function createSkyboxM2Material(THREE, sub, {
  layerMode = 'auto',
  tint = '#ffffff',
  horizonColor = '#b9d4cd',
  horizonFade = 0.3,
} = {}) {
  const nativeBlend = sub.blendMode ?? 0;
  let isAdditive = nativeBlend === 3 || nativeBlend === 4 || nativeBlend === 7;
  let isAdditiveAlpha = nativeBlend === 4 || nativeBlend === 7;
  let isModulate = nativeBlend === 5 || nativeBlend === 6;
  let isOpaque = nativeBlend === 0;
  let alphaTest = nativeBlend === 1 ? 0.35 : 0.0;

  if (layerMode === 'additive') {
    isAdditive = true;
    isAdditiveAlpha = nativeBlend !== 3;
    isModulate = false;
    isOpaque = false;
    alphaTest = 0.0;
  } else if (layerMode === 'normal') {
    isAdditive = false;
    isAdditiveAlpha = false;
    isModulate = false;
  }

  let blending = THREE.NormalBlending;
  if (isAdditive) {
    blending = THREE.AdditiveBlending;
  } else if (isModulate) {
    blending = THREE.MultiplyBlending ?? 4;
  }

  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    fog: false,
    blending,
    uniforms: {
      uMap: { value: null },
      uHasMap: { value: 0.0 },
      uOpacity: { value: 0.0 },
      uTexFade: { value: 0.0 },
      uTint: { value: new THREE.Color(tint || '#ffffff') },
      uHorizonColor: { value: new THREE.Color(horizonColor || '#b9d4cd') },
      uHorizonFade: { value: Number.isFinite(horizonFade) ? horizonFade : 0.3 },
      uUvOffset: { value: new THREE.Vector2(0, 0) },
      uAlphaTest: { value: alphaTest },
      uOpaque: { value: isOpaque ? 1.0 : 0.0 },
      uAdditive: { value: isAdditive ? 1.0 : 0.0 },
      uAdditiveAlpha: { value: isAdditiveAlpha ? 1.0 : 0.0 },
      uModulate: { value: isModulate ? 1.0 : 0.0 },
    },
    vertexShader: SKYBOX_M2_VERT,
    fragmentShader: SKYBOX_M2_FRAG,
  });
}

// ---------------------------------------------------------------------------
// Zero-GC Mutable Atmosphere State Helpers
// ---------------------------------------------------------------------------

function createMutableSkyState(THREE, preset) {
  const sd = preset.sunDir || [0.5, 0.46, -0.7];
  const m1 = preset.moon1Dir || [-0.38, 0.56, 0.73];
  const m2 = preset.moon2Dir || [-0.14, 0.44, 0.88];
  return {
    skyTop: new THREE.Color(preset.skyTop),
    skyMiddle: new THREE.Color(preset.skyMiddle),
    skyBand1: new THREE.Color(preset.skyBand1),
    skyBand2: new THREE.Color(preset.skyBand2),
    skySmog: new THREE.Color(preset.skySmog),
    fogColor: new THREE.Color(preset.fogColor),
    sunColor: new THREE.Color(preset.sunColor),
    sunHaloColor: new THREE.Color(preset.sunHaloColor),
    ambientColor: new THREE.Color(preset.ambientColor),
    diffuseColor: new THREE.Color(preset.diffuseColor),
    interiorAmbient: new THREE.Color(preset.interiorAmbient),
    ambientGround: new THREE.Color(preset.ambientGround),
    cloudColor: new THREE.Color(preset.cloudColor),
    cloudShadow: new THREE.Color(preset.cloudShadow),
    waterShallow: new THREE.Color(preset.waterShallow),
    waterDeep: new THREE.Color(preset.waterDeep),
    auroraColorA: new THREE.Color(preset.auroraColorA || '#48f0c8'),
    auroraColorB: new THREE.Color(preset.auroraColorB || '#5ca8ff'),
    m2Tint: new THREE.Color(preset.skyboxM2?.tint || '#ffffff'),
    celTint: new THREE.Color(preset.celestialM2?.tint || '#ffffff'),
    sunDir: new THREE.Vector3(sd[0], sd[1], sd[2]).normalize(),
    moon1Dir: new THREE.Vector3(m1[0], m1[1], m1[2]).normalize(),
    moon2Dir: new THREE.Vector3(m2[0], m2[1], m2[2]).normalize(),
    fogStart: preset.fogStart ?? DEFAULT_FOG_START,
    fogEnd: preset.fogEnd ?? DEFAULT_FOG_END,
    fogDensity: preset.fogDensity ?? 0.0008,
    cloudDensity: preset.cloudDensity ?? 0.42,
    stars: preset.stars ?? 0.0,
    nebulaStrength: preset.nebulaStrength ?? 0.0,
    auroraStrength: preset.auroraStrength ?? 0.0,
    nightFactor: preset.nightFactor ?? 0.0,
    isAzeroth: preset.isAzeroth ? 1.0 : 0.0,
    moonVisibility: preset.moonVisibility ?? 0.0,
  };
}

function copyPresetIntoSkyState(dst, preset) {
  dst.skyTop.set(preset.skyTop);
  dst.skyMiddle.set(preset.skyMiddle);
  dst.skyBand1.set(preset.skyBand1);
  dst.skyBand2.set(preset.skyBand2);
  dst.skySmog.set(preset.skySmog);
  dst.fogColor.set(preset.fogColor);
  dst.sunColor.set(preset.sunColor);
  dst.sunHaloColor.set(preset.sunHaloColor);
  dst.ambientColor.set(preset.ambientColor);
  dst.diffuseColor.set(preset.diffuseColor);
  dst.interiorAmbient.set(preset.interiorAmbient);
  dst.ambientGround.set(preset.ambientGround);
  dst.cloudColor.set(preset.cloudColor);
  dst.cloudShadow.set(preset.cloudShadow);
  dst.waterShallow.set(preset.waterShallow);
  dst.waterDeep.set(preset.waterDeep);
  dst.auroraColorA.set(preset.auroraColorA || '#48f0c8');
  dst.auroraColorB.set(preset.auroraColorB || '#5ca8ff');
  dst.m2Tint.set(preset.skyboxM2?.tint || '#ffffff');
  dst.celTint.set(preset.celestialM2?.tint || '#ffffff');

  const sd = preset.sunDir || [0.5, 0.46, -0.7];
  dst.sunDir.set(sd[0], sd[1], sd[2]).normalize();
  const m1 = preset.moon1Dir || [-0.38, 0.56, 0.73];
  dst.moon1Dir.set(m1[0], m1[1], m1[2]).normalize();
  const m2 = preset.moon2Dir || [-0.14, 0.44, 0.88];
  dst.moon2Dir.set(m2[0], m2[1], m2[2]).normalize();

  dst.fogStart = preset.fogStart ?? DEFAULT_FOG_START;
  dst.fogEnd = preset.fogEnd ?? DEFAULT_FOG_END;
  dst.fogDensity = preset.fogDensity ?? 0.0008;
  dst.cloudDensity = preset.cloudDensity ?? 0.42;
  dst.stars = preset.stars ?? 0.0;
  dst.nebulaStrength = preset.nebulaStrength ?? 0.0;
  dst.auroraStrength = preset.auroraStrength ?? 0.0;
  dst.nightFactor = preset.nightFactor ?? 0.0;
  dst.isAzeroth = preset.isAzeroth ? 1.0 : 0.0;
  dst.moonVisibility = preset.moonVisibility ?? 0.0;
}

function copySkyStateInto(dst, src) {
  dst.skyTop.copy(src.skyTop);
  dst.skyMiddle.copy(src.skyMiddle);
  dst.skyBand1.copy(src.skyBand1);
  dst.skyBand2.copy(src.skyBand2);
  dst.skySmog.copy(src.skySmog);
  dst.fogColor.copy(src.fogColor);
  dst.sunColor.copy(src.sunColor);
  dst.sunHaloColor.copy(src.sunHaloColor);
  dst.ambientColor.copy(src.ambientColor);
  dst.diffuseColor.copy(src.diffuseColor);
  dst.interiorAmbient.copy(src.interiorAmbient);
  dst.ambientGround.copy(src.ambientGround);
  dst.cloudColor.copy(src.cloudColor);
  dst.cloudShadow.copy(src.cloudShadow);
  dst.waterShallow.copy(src.waterShallow);
  dst.waterDeep.copy(src.waterDeep);
  dst.auroraColorA.copy(src.auroraColorA);
  dst.auroraColorB.copy(src.auroraColorB);
  dst.m2Tint.copy(src.m2Tint);
  dst.celTint.copy(src.celTint);
  dst.sunDir.copy(src.sunDir);
  dst.moon1Dir.copy(src.moon1Dir);
  dst.moon2Dir.copy(src.moon2Dir);
  dst.fogStart = src.fogStart;
  dst.fogEnd = src.fogEnd;
  dst.fogDensity = src.fogDensity;
  dst.cloudDensity = src.cloudDensity;
  dst.stars = src.stars;
  dst.nebulaStrength = src.nebulaStrength;
  dst.auroraStrength = src.auroraStrength;
  dst.nightFactor = src.nightFactor;
  dst.isAzeroth = src.isAzeroth;
  dst.moonVisibility = src.moonVisibility;
}

function lerpSkyStateInto(out, from, to, t) {
  out.skyTop.lerpColors(from.skyTop, to.skyTop, t);
  out.skyMiddle.lerpColors(from.skyMiddle, to.skyMiddle, t);
  out.skyBand1.lerpColors(from.skyBand1, to.skyBand1, t);
  out.skyBand2.lerpColors(from.skyBand2, to.skyBand2, t);
  out.skySmog.lerpColors(from.skySmog, to.skySmog, t);
  out.fogColor.lerpColors(from.fogColor, to.fogColor, t);
  out.sunColor.lerpColors(from.sunColor, to.sunColor, t);
  out.sunHaloColor.lerpColors(from.sunHaloColor, to.sunHaloColor, t);
  out.ambientColor.lerpColors(from.ambientColor, to.ambientColor, t);
  out.diffuseColor.lerpColors(from.diffuseColor, to.diffuseColor, t);
  out.interiorAmbient.lerpColors(from.interiorAmbient, to.interiorAmbient, t);
  out.ambientGround.lerpColors(from.ambientGround, to.ambientGround, t);
  out.cloudColor.lerpColors(from.cloudColor, to.cloudColor, t);
  out.cloudShadow.lerpColors(from.cloudShadow, to.cloudShadow, t);
  out.waterShallow.lerpColors(from.waterShallow, to.waterShallow, t);
  out.waterDeep.lerpColors(from.waterDeep, to.waterDeep, t);
  out.auroraColorA.lerpColors(from.auroraColorA, to.auroraColorA, t);
  out.auroraColorB.lerpColors(from.auroraColorB, to.auroraColorB, t);
  out.m2Tint.lerpColors(from.m2Tint, to.m2Tint, t);
  out.celTint.lerpColors(from.celTint, to.celTint, t);

  out.sunDir.lerpVectors(from.sunDir, to.sunDir, t).normalize();
  out.moon1Dir.lerpVectors(from.moon1Dir, to.moon1Dir, t).normalize();
  out.moon2Dir.lerpVectors(from.moon2Dir, to.moon2Dir, t).normalize();

  out.fogStart = from.fogStart + (to.fogStart - from.fogStart) * t;
  out.fogEnd = from.fogEnd + (to.fogEnd - from.fogEnd) * t;
  out.fogDensity = from.fogDensity + (to.fogDensity - from.fogDensity) * t;
  out.cloudDensity = from.cloudDensity + (to.cloudDensity - from.cloudDensity) * t;
  out.stars = from.stars + (to.stars - from.stars) * t;
  out.nebulaStrength = from.nebulaStrength + (to.nebulaStrength - from.nebulaStrength) * t;
  out.auroraStrength = from.auroraStrength + (to.auroraStrength - from.auroraStrength) * t;
  out.nightFactor = from.nightFactor + (to.nightFactor - from.nightFactor) * t;
  out.isAzeroth = from.isAzeroth + (to.isAzeroth - from.isAzeroth) * t;
  out.moonVisibility = from.moonVisibility + (to.moonVisibility - from.moonVisibility) * t;
}

// ---------------------------------------------------------------------------
// WoW Skybox Controller (`createWowSkyboxController`)
// ---------------------------------------------------------------------------

export function createWowSkyboxController(THREE, {
  fetcher = null,
  parseM2Header = null,
  buildStaticM2Submeshes = null,
  bindBlpTexture = null,
  scene = null,
  onDirty = null,
  biome = 'elwynn',
  timeOfDay = 'day',
  domeRadius = DEFAULT_DOME_RADIUS,
  m2Radius = DEFAULT_M2_RADIUS,
  enableCascM2 = true,
} = {}) {
  let disposed = false;
  let currentBiome = normalizeBiomeKey(biome);
  let currentTime = normalizeTimeOfDay(timeOfDay);
  let activePreset = getWowSkyPreset(currentBiome, currentTime);

  // Zero-GC pre-allocated state buffers
  const displayState = createMutableSkyState(THREE, activePreset);
  const fromState = createMutableSkyState(THREE, activePreset);
  const toState = createMutableSkyState(THREE, activePreset);

  // Reusable view object exposing standard + legacy atmosphere properties (zero-GC)
  const compatAtmoView = {
    skyTop: displayState.skyTop,
    skyMiddle: displayState.skyMiddle,
    skyBand1: displayState.skyBand1,
    skyBand2: displayState.skyBand2,
    skySmog: displayState.skySmog,
    skyZenith: displayState.skyTop,
    skyMid: displayState.skyMiddle,
    skyHorizon: displayState.skyBand2,
    fogColor: displayState.fogColor,
    fogStart: displayState.fogStart,
    fogEnd: displayState.fogEnd,
    fogDensity: displayState.fogDensity,
    sunDir: [displayState.sunDir.x, displayState.sunDir.y, displayState.sunDir.z],
    sunColor: displayState.sunColor,
    sunHaloColor: displayState.sunHaloColor,
    ambientColor: displayState.ambientColor,
    ambientSky: displayState.ambientColor,
    diffuseColor: displayState.diffuseColor,
    interiorAmbient: displayState.interiorAmbient,
    ambientGround: displayState.ambientGround,
    cloudColor: displayState.cloudColor,
    cloudShadow: displayState.cloudShadow,
    cloudTint: displayState.cloudColor,
    waterShallow: displayState.waterShallow,
    waterDeep: displayState.waterDeep,
    cloudDensity: displayState.cloudDensity,
    stars: displayState.stars,
  };

  let transitionActive = false;
  let transitionElapsed = 0;
  let transitionDuration = 0;

  // Root group centered on camera every frame
  const rootGroup = new THREE.Group();
  rootGroup.name = 'wow-skybox-root';
  rootGroup.frustumCulled = false;

  // 1. 6-Band WoW Atmospheric Sky Dome
  const domeGeo = new THREE.SphereGeometry(domeRadius, 48, 32);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
    uniforms: {
      uSkyTop: { value: displayState.skyTop.clone() },
      uSkyMiddle: { value: displayState.skyMiddle.clone() },
      uSkyBand1: { value: displayState.skyBand1.clone() },
      uSkyBand2: { value: displayState.skyBand2.clone() },
      uSkySmog: { value: displayState.skySmog.clone() },
      uFogColor: { value: displayState.fogColor.clone() },
      uSunDir: { value: displayState.sunDir.clone() },
      uSunColor: { value: displayState.sunColor.clone() },
      uSunHaloColor: { value: displayState.sunHaloColor.clone() },
      uCloudColor: { value: displayState.cloudColor.clone() },
      uCloudShadow: { value: displayState.cloudShadow.clone() },
      uCloudDensity: { value: displayState.cloudDensity },
      uStars: { value: displayState.stars },
      uNebulaStrength: { value: displayState.nebulaStrength },
      uAuroraStrength: { value: displayState.auroraStrength },
      uAuroraColorA: { value: displayState.auroraColorA.clone() },
      uAuroraColorB: { value: displayState.auroraColorB.clone() },
      uNightFactor: { value: displayState.nightFactor },
      uIsAzeroth: { value: displayState.isAzeroth },
      uMoonVis: { value: displayState.moonVisibility },
      uMoon1Dir: { value: displayState.moon1Dir.clone() },
      uMoon2Dir: { value: displayState.moon2Dir.clone() },
      uM2Coverage: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: SKY_DOME_VERT,
    fragmentShader: SKY_DOME_FRAG,
  });
  const skyDomeMesh = new THREE.Mesh(domeGeo, domeMat);
  skyDomeMesh.name = 'wow-sky-dome-6band';
  skyDomeMesh.frustumCulled = false;
  skyDomeMesh.renderOrder = -100;
  rootGroup.add(skyDomeMesh);

  // 2. Real Blizzard CASC Skybox M2 Layer Manager (Primary + Celestial + Cross-Fade Slots)
  const m2Container = new THREE.Group();
  m2Container.name = 'wow-skybox-m2-layers';
  m2Container.frustumCulled = false;
  rootGroup.add(m2Container);

  if (scene && typeof scene.add === 'function') {
    scene.add(rootGroup);
  }

  // Bounded parsed M2 geometry cache (prevents re-fetching when cycling Day/Sunset/Night/Dawn)
  const parsedM2Cache = new Map();
  const MAX_CACHED_SKYBOX_M2 = 12;

  // Active & fading M2 instances: array of slot records
  // Each slot: { role: 'primary'|'celestial', fid, spec, group, parts, opacity, targetOpacity,
  //              fadeRate, yawSpeed, uvSpeedU, uvSpeedV, readyTexCount, retiring, abortController }
  const m2Slots = [];
  let activePrimaryKey = '';
  let activeCelestialKey = '';
  let loadSeq = 0;

  function notifyDirty() {
    if (typeof onDirty === 'function') onDirty();
  }

  function syncCompatView() {
    compatAtmoView.fogStart = displayState.fogStart;
    compatAtmoView.fogEnd = displayState.fogEnd;
    compatAtmoView.fogDensity = displayState.fogDensity;
    compatAtmoView.sunDir[0] = displayState.sunDir.x;
    compatAtmoView.sunDir[1] = displayState.sunDir.y;
    compatAtmoView.sunDir[2] = displayState.sunDir.z;
    compatAtmoView.cloudDensity = displayState.cloudDensity;
    compatAtmoView.stars = displayState.stars;
  }

  function pushStateToDomeUniforms() {
    const u = domeMat.uniforms;
    u.uSkyTop.value.copy(displayState.skyTop);
    u.uSkyMiddle.value.copy(displayState.skyMiddle);
    u.uSkyBand1.value.copy(displayState.skyBand1);
    u.uSkyBand2.value.copy(displayState.skyBand2);
    u.uSkySmog.value.copy(displayState.skySmog);
    u.uFogColor.value.copy(displayState.fogColor);
    u.uSunDir.value.copy(displayState.sunDir);
    u.uSunColor.value.copy(displayState.sunColor);
    u.uSunHaloColor.value.copy(displayState.sunHaloColor);
    u.uCloudColor.value.copy(displayState.cloudColor);
    u.uCloudShadow.value.copy(displayState.cloudShadow);
    u.uCloudDensity.value = displayState.cloudDensity;
    u.uStars.value = displayState.stars;
    u.uNebulaStrength.value = displayState.nebulaStrength;
    u.uAuroraStrength.value = displayState.auroraStrength;
    u.uAuroraColorA.value.copy(displayState.auroraColorA);
    u.uAuroraColorB.value.copy(displayState.auroraColorB);
    u.uNightFactor.value = displayState.nightFactor;
    u.uIsAzeroth.value = displayState.isAzeroth;
    u.uMoonVis.value = displayState.moonVisibility;
    u.uMoon1Dir.value.copy(displayState.moon1Dir);
    u.uMoon2Dir.value.copy(displayState.moon2Dir);
    syncCompatView();
  }

  function disposeM2Slot(slot) {
    if (!slot) return;
    if (slot.abortController) {
      try { slot.abortController.abort(); } catch { /* noop */ }
      slot.abortController = null;
    }
    if (slot.group) {
      m2Container.remove(slot.group);
    }
    if (slot.parts) {
      for (let i = 0; i < slot.parts.length; i++) {
        const p = slot.parts[i];
        p.geo?.dispose?.();
        p.mat?.dispose?.();
      }
      slot.parts.length = 0;
    }
  }

  async function fetchAndParseSkyboxM2(fidList, signal) {
    if (!fetcher || typeof fetcher.fetch !== 'function') return null;
    if (typeof parseM2Header !== 'function' || typeof buildStaticM2Submeshes !== 'function') return null;

    for (let i = 0; i < fidList.length; i++) {
      const fid = fidList[i];
      if (!fid || fid <= 0) continue;
      if (signal?.aborted || disposed) return null;

      if (parsedM2Cache.has(fid)) {
        const hit = parsedM2Cache.get(fid);
        if (hit) return { fid, built: hit };
        continue;
      }

      const m2Bytes = await fetcher.fetch(fid, { priority: 0.92, signal, cacheBytes: true });
      if (signal?.aborted || disposed) return null;
      if (!m2Bytes) {
        if (fetcher.missingFids?.has?.(fid)) {
          parsedM2Cache.set(fid, null);
        }
        continue;
      }

      const header = parseM2Header(m2Bytes);
      if (!header || !header.sfid || !header.sfid.length) {
        parsedM2Cache.set(fid, null);
        continue;
      }

      const skinBytes = await fetcher.fetch(header.sfid[0], { priority: 0.90, signal, cacheBytes: true });
      if (signal?.aborted || disposed) return null;
      if (!skinBytes) continue;

      const built = buildStaticM2Submeshes(header, skinBytes, { maxTriangles: 48000 });
      if (!built || !built.submeshes || !built.submeshes.length) {
        parsedM2Cache.set(fid, null);
        continue;
      }

      // Compute true bounding radius once so any Blizzard skybox normalizes cleanly
      let maxR = 0;
      for (let s = 0; s < built.submeshes.length; s++) {
        const pos = built.submeshes[s].positions;
        for (let k = 0; k < pos.length; k += 3) {
          const r = Math.hypot(pos[k], pos[k + 1], pos[k + 2]);
          if (r > maxR) maxR = r;
        }
      }
      built.boundingRadius = maxR > 0.001 ? maxR : 100.0;

      if (parsedM2Cache.size >= MAX_CACHED_SKYBOX_M2) {
        parsedM2Cache.delete(parsedM2Cache.keys().next().value);
      }
      parsedM2Cache.set(fid, built);
      return { fid, built };
    }
    return null;
  }

  function retireSlotsForRole(role, keepFid, fadeRate) {
    for (let i = 0; i < m2Slots.length; i++) {
      const slot = m2Slots[i];
      if (slot.role !== role) continue;
      if (keepFid && slot.fid === keepFid && !slot.retiring) continue;
      slot.retiring = true;
      slot.targetOpacity = 0.0;
      slot.fadeRate = Math.max(slot.fadeRate, fadeRate);
      if (slot.abortController) {
        try { slot.abortController.abort(); } catch { /* noop */ }
        slot.abortController = null;
      }
    }
  }

  function requestSkyboxLayer(role, spec, durationMs) {
    const fadeSec = Math.max(0.25, (durationMs || 950) / 1000);
    const fadeRate = 1.0 / fadeSec;

    if (!enableCascM2 || !spec || !spec.fileDataId || !fetcher || !parseM2Header || !buildStaticM2Submeshes) {
      if (role === 'primary') activePrimaryKey = '';
      else activeCelestialKey = '';
      retireSlotsForRole(role, 0, fadeRate);
      return;
    }

    const desiredKey = `${spec.fileDataId}|${spec.blendMode || 'auto'}`;
    const prevKey = role === 'primary' ? activePrimaryKey : activeCelestialKey;

    // If the exact same M2 dome is already active (e.g., cycling Day -> Sunset on the same biome),
    // smoothly adjust its target opacity, tint, and yaw speed in-place without reloading!
    if (desiredKey === prevKey) {
      for (let i = 0; i < m2Slots.length; i++) {
        const slot = m2Slots[i];
        if (slot.role === role && !slot.retiring) {
          slot.targetOpacity = spec.opacity ?? 0.85;
          slot.fadeRate = fadeRate;
          slot.yawSpeed = spec.yawSpeed ?? 0.002;
          slot.uvSpeedU = spec.uvScroll?.[0] ?? 0;
          slot.uvSpeedV = spec.uvScroll?.[1] ?? 0;
          slot.horizonFade = spec.horizonFade ?? 0.3;
          for (let p = 0; p < slot.parts.length; p++) {
            slot.parts[p].mat.uniforms.uHorizonFade.value = slot.horizonFade;
          }
          notifyDirty();
          return;
        }
      }
    }

    if (role === 'primary') activePrimaryKey = desiredKey;
    else activeCelestialKey = desiredKey;

    retireSlotsForRole(role, 0, fadeRate);

    const seq = ++loadSeq;
    const abortController = new AbortController();
    const fidList = [spec.fileDataId];
    if (Array.isArray(spec.fallbackFids)) {
      for (let i = 0; i < spec.fallbackFids.length; i++) {
        if (spec.fallbackFids[i] > 0) fidList.push(spec.fallbackFids[i]);
      }
    }

    const slot = {
      role,
      fid: spec.fileDataId,
      seq,
      group: null,
      parts: [],
      opacity: 0.0,
      targetOpacity: spec.opacity ?? 0.85,
      fadeRate,
      yawSpeed: spec.yawSpeed ?? 0.002,
      uvSpeedU: spec.uvScroll?.[0] ?? 0,
      uvSpeedV: spec.uvScroll?.[1] ?? 0,
      horizonFade: spec.horizonFade ?? 0.3,
      readyTexCount: 0,
      retiring: false,
      abortController,
    };
    m2Slots.push(slot);

    fetchAndParseSkyboxM2(fidList, abortController.signal).then(res => {
      if (disposed || slot.retiring || abortController.signal.aborted) return;
      if (!res || !res.built) {
        slot.retiring = true;
        slot.targetOpacity = 0.0;
        return;
      }

      slot.fid = res.fid;
      const { built } = res;
      const group = new THREE.Group();
      group.name = `wow-skybox-m2-${role}-${res.fid}`;
      group.frustumCulled = false;

      const desiredRadius = Math.max(900, Math.min(domeRadius * 0.65, spec.targetRadius || m2Radius));
      const normScale = (desiredRadius / Math.max(0.01, built.boundingRadius)) * (spec.scale || 1.0);
      group.scale.setScalar(normScale);
      group.position.set(0, spec.verticalOffset || 0, 0);

      const baseRenderOrder = role === 'primary' ? -90 : -85;
      const initialTint = role === 'primary' ? displayState.m2Tint : displayState.celTint;
      const hasUvScrollU = Math.abs(slot.uvSpeedU) > 1e-6;
      const hasUvScrollV = Math.abs(slot.uvSpeedV) > 1e-6;

      for (let i = 0; i < built.submeshes.length; i++) {
        const sub = built.submeshes[i];
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(sub.positions, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(sub.normals, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(sub.uvs, 2));
        geo.setIndex(new THREE.BufferAttribute(sub.indices, 1));

        const mat = createSkyboxM2Material(THREE, sub, {
          layerMode: spec.blendMode || 'auto',
          tint: initialTint,
          horizonColor: displayState.skySmog,
          horizonFade: slot.horizonFade,
        });

        const mesh = new THREE.Mesh(geo, mat);
        mesh.frustumCulled = false;
        // Draw opaque sky submeshes before alpha/additive cloud/glow submeshes
        const subOffset = sub.blendMode === 0 ? 0 : (sub.blendMode === 2 ? 1 : 2);
        mesh.renderOrder = baseRenderOrder + subOffset;
        group.add(mesh);

        const part = {
          geo,
          mat,
          texFid: sub.texFid || 0,
          hasTex: false,
          texFade: 0.0,
        };
        slot.parts.push(part);

        if (part.texFid > 0 && typeof bindBlpTexture === 'function') {
          bindBlpTexture(
            part.texFid,
            {
              clampS: hasUvScrollU ? false : Boolean(sub.clampS),
              clampT: hasUvScrollV ? false : Boolean(sub.clampT),
              priority: 0.94,
              maxDim: 512,
              signal: abortController.signal,
            },
            tex => {
              if (disposed || slot.retiring || abortController.signal.aborted) return;
              part.hasTex = true;
              part.mat.uniforms.uMap.value = tex;
              part.mat.uniforms.uHasMap.value = 1.0;
              slot.readyTexCount += 1;
              notifyDirty();
            },
            0,
            () => { /* Gracefully skip missing BLP textures on Classic clients */ },
          );
        }
      }

      slot.group = group;
      m2Container.add(group);
      notifyDirty();
    }).catch(() => {
      slot.retiring = true;
      slot.targetOpacity = 0.0;
    });
  }

  function applyTargetPreset(nextPreset, durationMs = 1100) {
    activePreset = nextPreset;
    copyPresetIntoSkyState(toState, nextPreset);

    if (durationMs <= 0) {
      copySkyStateInto(displayState, toState);
      transitionActive = false;
      transitionElapsed = 0;
      transitionDuration = 0;
      pushStateToDomeUniforms();
    } else {
      copySkyStateInto(fromState, displayState);
      transitionActive = true;
      transitionElapsed = 0;
      transitionDuration = durationMs / 1000;
    }

    requestSkyboxLayer('primary', nextPreset.skyboxM2, durationMs);
    requestSkyboxLayer('celestial', nextPreset.celestialM2, durationMs);
    notifyDirty();
    return nextPreset;
  }

  function setBiome(nextBiome, { timeOfDay: nextTime = null, durationMs = 1350 } = {}) {
    if (disposed) return activePreset;
    const normBiome = normalizeBiomeKey(nextBiome);
    const normTime = nextTime ? normalizeTimeOfDay(nextTime) : currentTime;
    if (normBiome === currentBiome && normTime === currentTime && durationMs > 0) {
      return activePreset;
    }
    currentBiome = normBiome;
    currentTime = normTime;
    return applyTargetPreset(getWowSkyPreset(currentBiome, currentTime), durationMs);
  }

  function setTimeOfDay(nextTime, { durationMs = 950 } = {}) {
    if (disposed) return activePreset;
    const normTime = normalizeTimeOfDay(nextTime);
    if (normTime === currentTime && durationMs > 0) {
      return activePreset;
    }
    currentTime = normTime;
    return applyTargetPreset(getWowSkyPreset(currentBiome, currentTime), durationMs);
  }

  /**
   * Per-frame zero-GC skybox update.
   * Accepts `(camera, dtSec, elapsedSec)` or `({ x, y, z }, dtSec, elapsedSec)`.
   * Returns `true` if a smooth lighting/M2 cross-fade is currently animating.
   */
  function update(cameraOrPos, dtSec = 0.016, elapsedSec = 0) {
    if (disposed) return false;

    const dt = Number.isFinite(dtSec) ? Math.max(0, Math.min(0.25, dtSec)) : 0.016;
    const tSec = Number.isFinite(elapsedSec) ? elapsedSec : (domeMat.uniforms.uTime.value + dt);

    // 1. Lock sky dome & CASC M2 skybox tightly to camera world position
    if (cameraOrPos) {
      const p = cameraOrPos.position ? cameraOrPos.position : cameraOrPos;
      if (Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) {
        rootGroup.position.set(p.x, p.y, p.z);
      }
    }

    domeMat.uniforms.uTime.value = tSec;

    // 2. Advance 6-band atmospheric & lighting cross-fade (zero-GC)
    let animating = false;
    if (transitionActive) {
      transitionElapsed += dt;
      const rawT = transitionDuration > 0 ? Math.min(1.0, transitionElapsed / transitionDuration) : 1.0;
      const eased = rawT * rawT * (3.0 - 2.0 * rawT);
      lerpSkyStateInto(displayState, fromState, toState, eased);
      pushStateToDomeUniforms();
      if (rawT >= 1.0) {
        transitionActive = false;
      } else {
        animating = true;
      }
    }

    // 3. Advance CASC Skybox M2 dome animations, UV scrolling, texture fades & cross-fades
    let primaryCoverage = 0.0;
    for (let i = m2Slots.length - 1; i >= 0; i--) {
      const slot = m2Slots[i];
      const hasGeomAndTex = slot.group !== null && slot.readyTexCount > 0;
      const desiredOpacity = slot.retiring ? 0.0 : (hasGeomAndTex ? slot.targetOpacity : 0.0);

      if (Math.abs(slot.opacity - desiredOpacity) > 0.002) {
        const step = slot.fadeRate * dt;
        if (slot.opacity < desiredOpacity) {
          slot.opacity = Math.min(desiredOpacity, slot.opacity + step);
        } else {
          slot.opacity = Math.max(desiredOpacity, slot.opacity - step);
        }
        animating = true;
      } else {
        slot.opacity = desiredOpacity;
      }

      if (slot.retiring && slot.opacity <= 0.003) {
        disposeM2Slot(slot);
        m2Slots.splice(i, 1);
        continue;
      }

      if (slot.group) {
        slot.group.rotation.y += slot.yawSpeed * dt;
        const tintCol = slot.role === 'primary' ? displayState.m2Tint : displayState.celTint;
        for (let p = 0; p < slot.parts.length; p++) {
          const part = slot.parts[p];
          if (part.hasTex && part.texFade < 1.0) {
            part.texFade = Math.min(1.0, part.texFade + dt * 2.2);
            animating = true;
          }
          const u = part.mat.uniforms;
          u.uOpacity.value = slot.opacity;
          u.uTexFade.value = part.texFade;
          u.uTint.value.copy(tintCol);
          u.uHorizonColor.value.copy(displayState.skySmog);
          if (slot.uvSpeedU !== 0 || slot.uvSpeedV !== 0) {
            u.uUvOffset.value.x = (u.uUvOffset.value.x + slot.uvSpeedU * dt) % 1.0;
            u.uUvOffset.value.y = (u.uUvOffset.value.y + slot.uvSpeedV * dt) % 1.0;
          }
        }
        if (slot.role === 'primary' && slot.opacity > primaryCoverage) {
          primaryCoverage = slot.opacity;
        }
      }
    }

    domeMat.uniforms.uM2Coverage.value = primaryCoverage;
    return animating;
  }

  /**
   * Apply current interpolated WoW lighting & fog values to any world ShaderMaterial
   * (terrain, outer LOD terrain, water, WMO, M2 doodads). Zero-GC.
   */
  function syncMaterialUniforms(mat) {
    const u = mat?.uniforms;
    if (!u) return;
    if (u.uSunDir?.value) u.uSunDir.value.copy(displayState.sunDir);
    if (u.uSunColor?.value) u.uSunColor.value.copy(displayState.diffuseColor);
    if (u.uAmbientSky?.value) u.uAmbientSky.value.copy(displayState.ambientColor);
    if (u.uAmbientGround?.value) u.uAmbientGround.value.copy(displayState.ambientGround);
    if (u.uInteriorAmbient?.value) u.uInteriorAmbient.value.copy(displayState.interiorAmbient);
    if (u.uFogColor?.value) u.uFogColor.value.copy(displayState.fogColor);
    if (u.uFogStart) u.uFogStart.value = displayState.fogStart;
    if (u.uFogEnd) u.uFogEnd.value = displayState.fogEnd;
    if (u.uDeep?.value) u.uDeep.value.copy(displayState.waterDeep);
    if (u.uShallow?.value) u.uShallow.value.copy(displayState.waterShallow);
    if (u.uSkyHorizon?.value) u.uSkyHorizon.value.copy(displayState.skyBand2);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    transitionActive = false;

    for (let i = 0; i < m2Slots.length; i++) {
      disposeM2Slot(m2Slots[i]);
    }
    m2Slots.length = 0;
    parsedM2Cache.clear();

    domeGeo.dispose();
    domeMat.dispose();
    if (rootGroup.parent) {
      rootGroup.parent.remove(rootGroup);
    }
  }

  // Kick off initial CASC skybox M2 streaming immediately
  pushStateToDomeUniforms();
  requestSkyboxLayer('primary', activePreset.skyboxM2, 650);
  requestSkyboxLayer('celestial', activePreset.celestialM2, 650);

  return {
    group: rootGroup,
    skyDomeMesh,
    m2Container,
    setBiome,
    setTimeOfDay,
    update,
    syncMaterialUniforms,
    dispose,
    getBiome: () => currentBiome,
    getTimeOfDay: () => currentTime,
    getPreset: () => activePreset,
    getAtmosphereState: () => compatAtmoView,
    getDisplayState: () => displayState,
    isTransitioning: () => transitionActive || m2Slots.some(s => s.retiring || (s.group && s.readyTexCount > 0 && Math.abs(s.opacity - s.targetOpacity) > 0.005)),
    getActiveSkyboxFids: () => m2Slots.filter(s => !s.retiring).map(s => s.fid),
  };
}
