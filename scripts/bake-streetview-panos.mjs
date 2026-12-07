#!/usr/bin/env node
/**
 * Blizzard CASC 360° Street View Panorama Baker -> 6-Face Cubemap -> Equirectangular WebP + R2.
 *
 * For each curated Warcraft viewpoint:
 *   1. Fetches surrounding 3x3 Blizzard CASC ADT terrain tiles (MCVT heights, MH2O water,
 *      MCNR normals, MCCV vertex colors), _tex0.adt ground textures (MDID/MTEX BLP2s +
 *      MCLY/MCAL alpha splat maps), and _obj0.adt placements (MDDF/MODF).
 *   2. Composites authentic Warcraft ground albedo textures per tile directly from CASC BLP2s.
 *   3. Renders a true 6-face 90° FOV cubemap inside Headless Chrome + Three.js (using the
 *      repo's self-hosted Three.js engine) with zone-matched atmospheric sky dome, sun glow,
 *      clouds, reflective MH2O water, distance fog, and CASC landmark silhouettes.
 *   4. Projects the 6 cubemap faces seamlessly on GPU into 2048x1024 equirectangular output,
 *      encodes full (2048x1024), mid (1024x512), and thumb (256x128) WebP tiers, writes
 *      manifest.json + per-region shards, and uploads to Cloudflare R2 when --upload is set.
 *
 * Usage:
 *   node scripts/bake-streetview-panos.mjs --upload
 *   node scripts/bake-streetview-panos.mjs --region eastern-kingdoms --limit 4
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { initCASC, fetchCASC, getCASCStats } from './blizzard-casc-cdn.mjs';
import { decodeBLP2 } from './wow-m2-to-glb.mjs';
import {
  TILE_SIZE,
  MAP_HALF,
  worldToTile,
  tileToWorld,
  resolveMapTiles,
  parseADTRoot,
  parseADTTex0,
  parseADTObj0,
  sampleTileHeight,
  lookupPathsInListfile,
} from './casc-terrain-parser.mjs';
import {
  loadWMOMesh,
  loadStaticM2,
  packSubmeshesBinary,
  sampleWmoFloorsAtPoint,
} from './casc-wmo-m2-parser.mjs';
import { uploadToR2 } from './extract-terrain-dem.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const DEFAULT_OUT_DIR = '/tmp/wow-streetview';
const DEFAULT_BUCKET = 'wowcosmos-models';
const DEFAULT_BASE_URL = 'https://models.wowcosmos.com/streetview';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
};

// ---------------------------------------------------------------------------
// Zone Atmospheric & Biome Presets
// ---------------------------------------------------------------------------

const ATMOSPHERES = {
  elwynn: {
    skyZenith: '#1c539e',
    skyMid: '#4f8fd4',
    skyHorizon: '#d9e6d8',
    fogColor: '#bfd4cb',
    fogDensity: 0.00085,
    sunDir: [0.58, 0.44, -0.68],
    sunColor: '#fff2cc',
    ambientSky: '#7ab2eb',
    ambientGround: '#4a5a34',
    waterDeep: '#0f384f',
    waterShallow: '#287a8c',
    treeColor: '#2d5728',
    treeStyle: 'forest',
    wmoColor: '#b9b4a8',
    cloudTint: '#fffbf0',
    cloudDensity: 0.42,
    stars: 0.0,
  },
  dunmorogh: {
    skyZenith: '#284a7c',
    skyMid: '#6b94c4',
    skyHorizon: '#d9e7f4',
    fogColor: '#c9dae9',
    fogDensity: 0.00105,
    sunDir: [0.45, 0.36, -0.82],
    sunColor: '#eef6ff',
    ambientSky: '#9ec4eb',
    ambientGround: '#8295ab',
    waterDeep: '#1d405c',
    waterShallow: '#5889a8',
    treeColor: '#24453d',
    treeStyle: 'pine',
    wmoColor: '#7a7e86',
    cloudTint: '#f2f7ff',
    cloudDensity: 0.48,
    stars: 0.0,
  },
  volcanic: {
    skyZenith: '#261414',
    skyMid: '#692b1e',
    skyHorizon: '#c96c38',
    fogColor: '#8f4a2e',
    fogDensity: 0.00115,
    sunDir: [-0.5, 0.32, -0.8],
    sunColor: '#ffaa55',
    ambientSky: '#a85a3b',
    ambientGround: '#3d211b',
    waterDeep: '#6b1c0b',
    waterShallow: '#d9531e',
    treeColor: '#3b2b22',
    treeStyle: 'dead',
    wmoColor: '#3a3436',
    cloudTint: '#c9784f',
    cloudDensity: 0.58,
    stars: 0.1,
  },
  tropical: {
    skyZenith: '#0f6ba8',
    skyMid: '#37a4d1',
    skyHorizon: '#c9efe3',
    fogColor: '#9dd6cf',
    fogDensity: 0.0008,
    sunDir: [0.62, 0.56, -0.55],
    sunColor: '#fff6d1',
    ambientSky: '#78cbe8',
    ambientGround: '#2f5c2d',
    waterDeep: '#0a4866',
    waterShallow: '#1fa39c',
    treeColor: '#1f5e2c',
    treeStyle: 'jungle',
    wmoColor: '#9c8c72',
    cloudTint: '#ffffff',
    cloudDensity: 0.38,
    stars: 0.0,
  },
  tirisfal: {
    skyZenith: '#1a2729',
    skyMid: '#3e5954',
    skyHorizon: '#8ca393',
    fogColor: '#6d8276',
    fogDensity: 0.00125,
    sunDir: [-0.35, 0.3, -0.88],
    sunColor: '#d9e8cf',
    ambientSky: '#698578',
    ambientGround: '#303b31',
    waterDeep: '#1d362d',
    waterShallow: '#3d6352',
    treeColor: '#283d2c',
    treeStyle: 'pine',
    wmoColor: '#6e736b',
    cloudTint: '#b4c4b6',
    cloudDensity: 0.65,
    stars: 0.15,
  },
  durotar: {
    skyZenith: '#214d8c',
    skyMid: '#7898b8',
    skyHorizon: '#e8c499',
    fogColor: '#d4ab82',
    fogDensity: 0.0009,
    sunDir: [0.7, 0.48, -0.53],
    sunColor: '#ffe3ad',
    ambientSky: '#bfa584',
    ambientGround: '#7a4028',
    waterDeep: '#184e63',
    waterShallow: '#3d8f96',
    treeColor: '#5c5a2c',
    treeStyle: 'savanna',
    wmoColor: '#6b3b2a',
    cloudTint: '#f7dec2',
    cloudDensity: 0.25,
    stars: 0.0,
  },
  barrens: {
    skyZenith: '#2b5e9e',
    skyMid: '#80a8c9',
    skyHorizon: '#ebd6a7',
    fogColor: '#d9c598',
    fogDensity: 0.0008,
    sunDir: [0.55, 0.52, -0.65],
    sunColor: '#ffedc2',
    ambientSky: '#c7c29f',
    ambientGround: '#7a6337',
    waterDeep: '#1b5059',
    waterShallow: '#428c85',
    treeColor: '#5c6b2d',
    treeStyle: 'savanna',
    wmoColor: '#8c6b4a',
    cloudTint: '#fff5de',
    cloudDensity: 0.3,
    stars: 0.0,
  },
  hyjal: {
    skyZenith: '#163d7a',
    skyMid: '#4f7bb8',
    skyHorizon: '#e0c6b1',
    fogColor: '#b3b5c4',
    fogDensity: 0.00075,
    sunDir: [0.42, 0.48, -0.77],
    sunColor: '#ffebc7',
    ambientSky: '#86a6d4',
    ambientGround: '#3d4f38',
    waterDeep: '#154263',
    waterShallow: '#38859e',
    treeColor: '#214d31',
    treeStyle: 'pine',
    wmoColor: '#8a8278',
    cloudTint: '#f7ece6',
    cloudDensity: 0.45,
    stars: 0.05,
  },
  icecrown: {
    skyZenith: '#0c182e',
    skyMid: '#24426b',
    skyHorizon: '#789ec4',
    fogColor: '#56789e',
    fogDensity: 0.0011,
    sunDir: [-0.4, 0.28, -0.87],
    sunColor: '#bfe3ff',
    ambientSky: '#5d84ad',
    ambientGround: '#2f4059',
    waterDeep: '#0d2238',
    waterShallow: '#305c80',
    treeColor: '#223b4d',
    treeStyle: 'pine',
    wmoColor: '#303b4a',
    cloudTint: '#8cb3d9',
    cloudDensity: 0.58,
    stars: 0.45,
  },
  crystalsong: {
    skyZenith: '#1d2254',
    skyMid: '#4c5ba8',
    skyHorizon: '#b0b8eb',
    fogColor: '#8a96d1',
    fogDensity: 0.00095,
    sunDir: [0.48, 0.38, -0.79],
    sunColor: '#e6e3ff',
    ambientSky: '#8d96e3',
    ambientGround: '#4a547a',
    waterDeep: '#203166',
    waterShallow: '#5878c4',
    treeColor: '#7898d4',
    treeStyle: 'crystal',
    wmoColor: '#918ab8',
    cloudTint: '#d8dbff',
    cloudDensity: 0.44,
    stars: 0.35,
  },
  fjord: {
    skyZenith: '#22456e',
    skyMid: '#5c85ad',
    skyHorizon: '#d1dbe0',
    fogColor: '#a8bac4',
    fogDensity: 0.00095,
    sunDir: [0.65, 0.34, -0.68],
    sunColor: '#ffeccf',
    ambientSky: '#87a8c2',
    ambientGround: '#4a5743',
    waterDeep: '#102e45',
    waterShallow: '#2f657d',
    treeColor: '#274a34',
    treeStyle: 'pine',
    wmoColor: '#695c50',
    cloudTint: '#edf2f5',
    cloudDensity: 0.52,
    stars: 0.0,
  },
  nagrand: {
    skyZenith: '#17498c',
    skyMid: '#448cc7',
    skyHorizon: '#c2e8e0',
    fogColor: '#99cfc9',
    fogDensity: 0.00075,
    sunDir: [0.5, 0.52, -0.69],
    sunColor: '#fff5d6',
    ambientSky: '#7cc2e8',
    ambientGround: '#3d6b32',
    waterDeep: '#0d4c6b',
    waterShallow: '#249ca3',
    treeColor: '#2e692c',
    treeStyle: 'forest',
    wmoColor: '#9e8e75',
    cloudTint: '#ebfcff',
    cloudDensity: 0.4,
    stars: 0.35,
  },
  terokkar: {
    skyZenith: '#21335e',
    skyMid: '#4d6ea1',
    skyHorizon: '#b5ccb8',
    fogColor: '#8ba89c',
    fogDensity: 0.00095,
    sunDir: [0.4, 0.42, -0.81],
    sunColor: '#f5f0d5',
    ambientSky: '#7d9cb8',
    ambientGround: '#3c4f3d',
    waterDeep: '#1a3f54',
    waterShallow: '#3d7c87',
    treeColor: '#2e523a',
    treeStyle: 'pine',
    wmoColor: '#a69c8a',
    cloudTint: '#d7e8e0',
    cloudDensity: 0.46,
    stars: 0.3,
  },
  eversong: {
    skyZenith: '#2f4f8c',
    skyMid: '#8a8fb8',
    skyHorizon: '#f2cfa2',
    fogColor: '#e0bc92',
    fogDensity: 0.00085,
    sunDir: [0.68, 0.35, -0.64],
    sunColor: '#ffe2ad',
    ambientSky: '#d4b594',
    ambientGround: '#7a522a',
    waterDeep: '#184b66',
    waterShallow: '#388fa3',
    treeColor: '#b36b24',
    treeStyle: 'forest',
    wmoColor: '#d9c298',
    cloudTint: '#ffebd1',
    cloudDensity: 0.36,
    stars: 0.0,
  },
  pandaria: {
    skyZenith: '#1d5d7a',
    skyMid: '#5ea1ad',
    skyHorizon: '#d9ebe0',
    fogColor: '#b5d4c8',
    fogDensity: 0.00095,
    sunDir: [0.52, 0.46, -0.72],
    sunColor: '#fff6d9',
    ambientSky: '#8cc4c4',
    ambientGround: '#3d6338',
    waterDeep: '#0f4c5c',
    waterShallow: '#288f8a',
    treeColor: '#266335',
    treeStyle: 'forest',
    wmoColor: '#8a7a68',
    cloudTint: '#f5fff8',
    cloudDensity: 0.5,
    stars: 0.0,
  },
  suramar: {
    skyZenith: '#111536',
    skyMid: '#303473',
    skyHorizon: '#8778b8',
    fogColor: '#615691',
    fogDensity: 0.00095,
    sunDir: [-0.45, 0.34, -0.82],
    sunColor: '#d9c7ff',
    ambientSky: '#756cb0',
    ambientGround: '#322f4d',
    waterDeep: '#141b45',
    waterShallow: '#424d9c',
    treeColor: '#40487a',
    treeStyle: 'forest',
    wmoColor: '#b8b0cc',
    cloudTint: '#b8a8e3',
    cloudDensity: 0.42,
    stars: 0.72,
  },
  dragonisles: {
    skyZenith: '#1a4c8c',
    skyMid: '#5c93cc',
    skyHorizon: '#e8dfc8',
    fogColor: '#c7cbd1',
    fogDensity: 0.00072,
    sunDir: [0.58, 0.45, -0.68],
    sunColor: '#fff2cf',
    ambientSky: '#91b4db',
    ambientGround: '#596348',
    waterDeep: '#14496b',
    waterShallow: '#308aa8',
    treeColor: '#3a6133',
    treeStyle: 'pine',
    wmoColor: '#c2b399',
    cloudTint: '#fff9ed',
    cloudDensity: 0.46,
    stars: 0.0,
  },
  khazalgar: {
    skyZenith: '#1f4473',
    skyMid: '#5882ab',
    skyHorizon: '#d9d8ce',
    fogColor: '#b3bec2',
    fogDensity: 0.00085,
    sunDir: [0.5, 0.42, -0.76],
    sunColor: '#ffefd1',
    ambientSky: '#8ca8c2',
    ambientGround: '#4a573f',
    waterDeep: '#133a54',
    waterShallow: '#31768c',
    treeColor: '#365934',
    treeStyle: 'forest',
    wmoColor: '#9e927d',
    cloudTint: '#f2f0e6',
    cloudDensity: 0.5,
    stars: 0.0,
  },
};

// ---------------------------------------------------------------------------
// Curated 24 Iconic Azeroth 360° Viewpoints (Verified Live CASC Coordinates)
// ---------------------------------------------------------------------------

export const VIEWPOINTS = [
  // Eastern Kingdoms (8)
  {
    id: 'stormwind-gates',
    name: 'Stormwind City Gates',
    zone: 'Elwynn Forest',
    regionId: 'eastern-kingdoms',
    mapDir: 'azeroth',
    wdtFid: 775971,
    worldX: -9045,
    worldY: 442,
    eyeHeight: 6,
    heading: 325,
    pitch: 2,
    atmosphere: 'elwynn',
    description: 'Approach to the Valley of Heroes bridge and the monumental white-stone ramparts of Stormwind City.',
  },
  {
    id: 'goldshire-inn',
    name: 'Goldshire Crossroads',
    zone: 'Elwynn Forest',
    regionId: 'eastern-kingdoms',
    mapDir: 'azeroth',
    wdtFid: 775971,
    worldX: -9464,
    worldY: 62,
    eyeHeight: 6,
    heading: 180,
    pitch: 0,
    atmosphere: 'elwynn',
    description: 'Sunlit cobblestone road and rolling emerald hills of Goldshire in the heart of Elwynn Forest.',
  },
  {
    id: 'elwynn-crystal-lake',
    name: 'Crystal Lake Shore',
    zone: 'Elwynn Forest',
    regionId: 'eastern-kingdoms',
    mapDir: 'azeroth',
    wdtFid: 775971,
    worldX: -9560,
    worldY: -120,
    eyeHeight: 6,
    heading: 45,
    pitch: -2,
    atmosphere: 'elwynn',
    description: 'Still azure waters of Crystal Lake framed by timbered hills east of Goldshire.',
  },
  {
    id: 'ironforge-gates',
    name: 'Gates of Ironforge',
    zone: 'Dun Morogh',
    regionId: 'eastern-kingdoms',
    mapDir: 'azeroth',
    wdtFid: 775971,
    worldX: -5045,
    worldY: -810,
    eyeHeight: 7,
    heading: 15,
    pitch: 2,
    atmosphere: 'dunmorogh',
    description: 'Snow-blanketed alpine switchbacks ascending the jagged peaks of Khaz Modan toward Ironforge.',
  },
  {
    id: 'blackrock-mountain',
    name: 'Blackrock Mountain Approach',
    zone: 'Burning Steppes',
    regionId: 'eastern-kingdoms',
    mapDir: 'azeroth',
    wdtFid: 775971,
    worldX: -7540,
    worldY: -1095,
    eyeHeight: 10,
    heading: 270,
    pitch: 0,
    atmosphere: 'volcanic',
    description: 'Ashen basalt crags and volcanic ridges surrounding the fortress peak of Blackrock Mountain.',
  },
  {
    id: 'dark-portal-blasted-lands',
    name: 'The Dark Portal',
    zone: 'Blasted Lands',
    regionId: 'eastern-kingdoms',
    mapDir: 'azeroth',
    wdtFid: 775971,
    worldX: -11885,
    worldY: -3205,
    eyeHeight: 8,
    heading: 180,
    pitch: 4,
    atmosphere: 'volcanic',
    description: 'Scorched crimson basin of the Blasted Lands looking down the Stair of Destiny toward the Dark Portal.',
  },
  {
    id: 'stranglethorn-booty-bay',
    name: 'Booty Bay Harbor',
    zone: 'Cape of Stranglethorn',
    regionId: 'eastern-kingdoms',
    mapDir: 'azeroth',
    wdtFid: 775971,
    worldX: -14390,
    worldY: 515,
    fixedEyeZ: 26,
    heading: 120,
    pitch: -3,
    atmosphere: 'tropical',
    description: 'Lush coastal jungle bluffs overlooking the wooden piers and turquoise waters of Booty Bay.',
  },
  {
    id: 'tirisfal-undercity',
    name: 'Ruins of Lordaeron',
    zone: 'Tirisfal Glades',
    regionId: 'eastern-kingdoms',
    mapDir: 'azeroth',
    wdtFid: 775971,
    worldX: 1840,
    worldY: 238,
    eyeHeight: 7,
    heading: 180,
    pitch: 0,
    atmosphere: 'tirisfal',
    description: 'Mist-shrouded hillsides of Tirisfal Glades before the fallen ramparts of Capital City.',
  },

  // Kalimdor (6)
  {
    id: 'orgrimmar-gates',
    name: 'Gates of Orgrimmar',
    zone: 'Durotar',
    regionId: 'kalimdor',
    mapDir: 'kalimdor',
    wdtFid: 782779,
    worldX: 1320,
    worldY: -4375,
    eyeHeight: 8,
    heading: 35,
    pitch: 0,
    atmosphere: 'durotar',
    description: 'Towering red-rock canyon walls framing the spiked iron gates of the Horde capital, Orgrimmar.',
  },
  {
    id: 'durotar-valley-of-trials',
    name: 'Durotar Canyonlands',
    zone: 'Durotar',
    regionId: 'kalimdor',
    mapDir: 'kalimdor',
    wdtFid: 782779,
    worldX: -610,
    worldY: -4255,
    eyeHeight: 7,
    heading: 300,
    pitch: -1,
    atmosphere: 'durotar',
    description: 'Sun-baked ochre mesas and desert trails winding north from the Valley of Trials.',
  },
  {
    id: 'barrens-crossroads',
    name: 'The Crossroads',
    zone: 'Northern Barrens',
    regionId: 'kalimdor',
    mapDir: 'kalimdor',
    wdtFid: 782779,
    worldX: -440,
    worldY: -2600,
    eyeHeight: 7,
    heading: 90,
    pitch: 0,
    atmosphere: 'barrens',
    description: 'Sweeping golden savanna plains of the Barrens radiating from the central Horde crossroads.',
  },
  {
    id: 'thunder-bluff-mesas',
    name: 'Mulgore & Thunder Bluff Rise',
    zone: 'Mulgore',
    regionId: 'kalimdor',
    mapDir: 'kalimdor',
    wdtFid: 782779,
    worldX: -1580,
    worldY: 165,
    eyeHeight: 8,
    heading: 25,
    pitch: 3,
    atmosphere: 'elwynn',
    description: 'Verdant tauren grasslands rising toward the dramatic sky-high mesas of Thunder Bluff.',
  },
  {
    id: 'mount-hyjal-nordrassil',
    name: 'Nordrassil Summit, Mount Hyjal',
    zone: 'Mount Hyjal',
    regionId: 'kalimdor',
    mapDir: 'kalimdor',
    wdtFid: 782779,
    worldX: 5535,
    worldY: -3635,
    eyeHeight: 12,
    heading: 45,
    pitch: -2,
    atmosphere: 'hyjal',
    description: 'High alpine summit of Mount Hyjal over 1,560 yards above sea level beside the World Tree.',
  },
  {
    id: 'ungoro-crater-rim',
    name: "Un'Goro Crater Floor",
    zone: "Un'Goro Crater",
    regionId: 'kalimdor',
    mapDir: 'kalimdor',
    wdtFid: 782779,
    worldX: -7180,
    worldY: -1120,
    eyeHeight: 8,
    heading: 180,
    pitch: 2,
    atmosphere: 'tropical',
    description: 'Primordial sunken jungle caldera encircled by sheer volcanic cliffs and steaming tar pits.',
  },

  // Northrend (3)
  {
    id: 'icecrown-glacier',
    name: 'Icecrown Citadel Approach',
    zone: 'Icecrown',
    regionId: 'northrend',
    mapDir: 'northrend',
    wdtFid: 822688,
    worldX: 6255,
    worldY: 2106,
    eyeHeight: 14,
    heading: 180,
    pitch: 4,
    atmosphere: 'icecrown',
    description: 'Shattered glacier chasms and obsidian ridges ascending toward the Frozen Throne.',
  },
  {
    id: 'crystalsong-dalaran',
    name: 'Crystalsong Forest',
    zone: 'Crystalsong Forest',
    regionId: 'northrend',
    mapDir: 'northrend',
    wdtFid: 822688,
    worldX: 5680,
    worldY: 640,
    eyeHeight: 8,
    heading: 320,
    pitch: 8,
    atmosphere: 'crystalsong',
    description: 'Iridescent violet-cyan woodland beneath the floating spires of Dalaran.',
  },
  {
    id: 'howling-fjord-cliffs',
    name: 'Daggercap Bay, Howling Fjord',
    zone: 'Howling Fjord',
    regionId: 'northrend',
    mapDir: 'northrend',
    wdtFid: 822688,
    worldX: 740,
    worldY: -4860,
    eyeHeight: 12,
    heading: 300,
    pitch: -2,
    atmosphere: 'fjord',
    description: 'Towering Nordic sea cliffs and mist-draped pine headlands overlooking Daggercap Bay.',
  },

  // Outland & Quel'Thalas (3)
  {
    id: 'nagrand-rolling-hills',
    name: 'Nagrand Emerald Plains',
    zone: 'Nagrand',
    regionId: 'outland',
    mapDir: 'expansion01',
    wdtFid: 828395,
    worldX: -2060,
    worldY: 7130,
    eyeHeight: 9,
    heading: 220,
    pitch: 0,
    atmosphere: 'nagrand',
    description: 'Lush rolling emerald hills of Nagrand beneath the luminous skies of shattered Outland.',
  },
  {
    id: 'shattrath-terokkar',
    name: 'Shattrath Valley, Terokkar Forest',
    zone: 'Terokkar Forest',
    regionId: 'outland',
    mapDir: 'expansion01',
    wdtFid: 828395,
    worldX: -1835,
    worldY: 5430,
    eyeHeight: 8,
    heading: 90,
    pitch: 2,
    atmosphere: 'terokkar',
    description: 'Ancient wooded basin surrounding the City of Light in Terokkar Forest.',
  },
  {
    id: 'eversong-silvermoon',
    name: 'Eversong Woods & Silvermoon Road',
    zone: 'Eversong Woods',
    regionId: 'quelthalas',
    mapDir: 'expansion01',
    wdtFid: 828395,
    worldX: 9380,
    worldY: -7275,
    eyeHeight: 7,
    heading: 20,
    pitch: 0,
    atmosphere: 'eversong',
    description: 'Eternal autumn golden woodlands leading toward the gilded spires of Silvermoon City.',
  },

  // Pandaria (1)
  {
    id: 'jade-forest-overlook',
    name: 'Jade Forest Valley',
    zone: 'The Jade Forest',
    regionId: 'pandaria',
    mapDir: 'hawaiimainland',
    wdtFid: 805681,
    worldX: -600,
    worldY: -1520,
    eyeHeight: 10,
    heading: 60,
    pitch: 0,
    atmosphere: 'pandaria',
    description: 'Emerald river valleys and mist-veiled karst hills in the eastern heart of Pandaria.',
  },

  // Broken Isles (1)
  {
    id: 'suramar-overlook',
    name: 'Suramar Grand Promenade',
    zone: 'Suramar',
    regionId: 'broken-isles',
    mapDir: 'troll raid',
    wdtFid: 957721,
    worldX: 1310,
    worldY: 3630,
    fixedEyeZ: 48,
    heading: 0,
    pitch: -2,
    atmosphere: 'suramar',
    description: 'Starlit terraced slopes and arcane twilight skies above the ancient elven city of Suramar.',
  },

  // Dragon Isles (1)
  {
    id: 'valdrakken-overlook',
    name: 'Valdrakken Plaza',
    zone: 'Thaldraszus',
    regionId: 'dragon-isles',
    mapDir: '2444',
    wdtFid: 3694921,
    worldX: 95,
    worldY: -890,
    eyeHeight: 16,
    heading: 135,
    pitch: 2,
    atmosphere: 'dragonisles',
    description: 'Golden dragonflight plaza of Valdrakken beneath the soaring Seat of the Aspects in Thaldraszus.',
  },

  // Khaz Algar (1)
  {
    id: 'dornogal-isle-of-dorn',
    name: 'Isle of Dorn Highlands',
    zone: 'Isle of Dorn',
    regionId: 'khaz-algar',
    mapDir: '2552',
    wdtFid: 4540695,
    worldX: 2560,
    worldY: -2520,
    eyeHeight: 10,
    heading: 90,
    pitch: 0,
    atmosphere: 'khazalgar',
    description: 'Wind-swept earthen highlands and terraced stone slopes surrounding Dornogal on Khaz Algar.',
  },
];

// ---------------------------------------------------------------------------
// Helpers: Timeout, Chrome Locator, BLP Cache & Ground Texture Compositor
// ---------------------------------------------------------------------------

function withTimeout(promise, ms = 12000) {
  let timer;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise((resolve) => {
      timer = setTimeout(() => resolve(null), ms);
    }),
  ]);
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not locate Google Chrome / Chromium.');
}

// LRU-bounded decoded BLP2 diffuse texture cache
const blpCache = new Map();
async function getDecodedBLP(fid) {
  if (!fid || fid <= 0) return null;
  if (blpCache.has(fid)) return blpCache.get(fid);
  try {
    const buf = await withTimeout(fetchCASC(fid, { allowWagoFallback: false }), 10000);
    if (!buf || buf.length < 148) {
      blpCache.set(fid, null);
      return null;
    }
    const img = decodeBLP2(buf);
    if (blpCache.size > 350) {
      const oldest = blpCache.keys().next().value;
      blpCache.delete(oldest);
    }
    blpCache.set(fid, img);
    return img;
  } catch {
    blpCache.set(fid, null);
    return null;
  }
}

// Fast lossless-RGBA PNG cache for WMO & M2 BLP2 textures (avoids libwebp RGB zeroing on gloss-alpha)
const blpPngCache = new Map();
async function getBlpPngBuffer(fid) {
  if (!fid || fid <= 0) return null;
  if (blpPngCache.has(fid)) return blpPngCache.get(fid);
  const img = await getDecodedBLP(fid);
  if (!img) {
    blpPngCache.set(fid, null);
    return null;
  }
  try {
    let pipe = sharp(Buffer.from(img.rgba.buffer, img.rgba.byteOffset, img.rgba.byteLength), {
      raw: { width: img.width, height: img.height, channels: 4 },
    });
    if (img.width > 512 || img.height > 512) {
      pipe = pipe.resize(512, 512, { fit: 'inside', withoutEnlargement: true });
    }
    const pngBuf = await pipe.png({ compressionLevel: 1 }).toBuffer();
    if (blpPngCache.size > 800) {
      const oldest = blpPngCache.keys().next().value;
      blpPngCache.delete(oldest);
    }
    blpPngCache.set(fid, pngBuf);
    return pngBuf;
  } catch {
    blpPngCache.set(fid, null);
    return null;
  }
}

// Shared WMO & M2 caches across viewpoints on the same continent
const wmoRootCache = new Map();
const wmoGroupCache = new Map();
const staticM2Cache = new Map();
const m2BinaryCache = new Map();

function fetchCascSafe(fid) {
  return withTimeout(fetchCASC(fid, { allowWagoFallback: false }), 12000);
}

function pointToAabbDist2D(px, py, bw) {
  const dx = Math.max(bw.minX - px, 0, px - bw.maxX);
  const dy = Math.max(bw.minY - py, 0, py - bw.maxY);
  return Math.hypot(dx, dy);
}

/**
 * Composite a single ADT tile's ground albedo RGB texture directly from its CASC
 * _tex0.adt (MDID/MTEX BLP2 diffuse textures + MCLY layer stack + MCAL alpha maps)
 * and optional MCCV vertex colors. Falls back to MAID mapTexture if _tex0 is missing.
 */
async function bakeTileGroundTexture(tileEntry, parsedRoot, wdtHasBigAlpha, outRes = 512) {
  // Attempt real _tex0.adt splat baking first
  if (tileEntry.tex0ADT > 0) {
    const texBuf = await withTimeout(fetchCASC(tileEntry.tex0ADT, { allowWagoFallback: false }), 10000);
    if (texBuf && texBuf.length >= 16) {
      const tex0 = parseADTTex0(texBuf, { hasBigAlpha: wdtHasBigAlpha });

      // Resolve legacy MTEX paths if MDID is empty
      let fidByLayerTexIdx = tex0.mdid;
      if (fidByLayerTexIdx.length === 0 && tex0.mtex.length > 0) {
        const resolved = await lookupPathsInListfile(tex0.mtex);
        fidByLayerTexIdx = tex0.mtex.map((p) => resolved.get(p) || 0);
      }

      const uniqueFids = [...new Set(fidByLayerTexIdx.filter((f) => f > 0))];
      const decodedMap = new Map();
      await Promise.all(
        uniqueFids.map(async (fid) => {
          const img = await getDecodedBLP(fid);
          if (img) decodedMap.set(fid, img);
        }),
      );

      if (decodedMap.size > 0 && tex0.chunks.length > 0) {
        const chunkPx = outRes / 16; // 32 for 512, 64 for 1024
        const rgb = Buffer.allocUnsafe(outRes * outRes * 3);
        // Default earthy fallback color
        for (let i = 0; i < outRes * outRes; i++) {
          rgb[i * 3] = 92;
          rgb[i * 3 + 1] = 104;
          rgb[i * 3 + 2] = 74;
        }

        // WoW repeats each ground diffuse tile ~4 times per 33.33-yard MCNK chunk
        const uvRepeats = 4;

        for (let cy = 0; cy < 16; cy++) {
          for (let cx = 0; cx < 16; cx++) {
            const cIdx = cy * 16 + cx;
            const tChunk = tex0.chunks[cIdx];
            if (!tChunk || tChunk.layers.length === 0) continue;

            const rChunk = parsedRoot.chunks[cIdx];
            const mccv = rChunk?.vertexColors || null;

            const resolvedLayers = [];
            for (let li = 0; li < tChunk.layers.length; li++) {
              const l = tChunk.layers[li];
              const fid = l.diffuseFid || fidByLayerTexIdx[l.textureId] || 0;
              const img = decodedMap.get(fid);
              if (!img) continue;
              resolvedLayers.push({ img, alpha64: l.alpha64, isBase: li === 0 });
            }
            if (resolvedLayers.length === 0) continue;

            const yBase = cy * chunkPx;
            const xBase = cx * chunkPx;

            for (let py = 0; py < chunkPx; py++) {
              const vf = (py + 0.5) / chunkPx; // 0..1 within MCNK
              const ay = Math.min(63, Math.floor(vf * 64));
              const dstRow = (yBase + py) * outRes;

              for (let px = 0; px < chunkPx; px++) {
                const uf = (px + 0.5) / chunkPx;
                const ax = Math.min(63, Math.floor(uf * 64));
                const aIdx = ay * 64 + ax;

                let r = 0;
                let g = 0;
                let b = 0;

                for (let li = 0; li < resolvedLayers.length; li++) {
                  const layer = resolvedLayers[li];
                  const { width: tw, height: th, rgba } = layer.img;
                  const tx = Math.floor(((uf * uvRepeats) % 1) * tw) & (tw - 1);
                  const ty = Math.floor(((vf * uvRepeats) % 1) * th) & (th - 1);
                  const to = (ty * tw + tx) * 4;
                  const lr = rgba[to];
                  const lg = rgba[to + 1];
                  const lb = rgba[to + 2];

                  if (li === 0 || !layer.alpha64) {
                    r = lr;
                    g = lg;
                    b = lb;
                  } else {
                    const a = layer.alpha64[aIdx] / 255;
                    const inv = 1 - a;
                    r = r * inv + lr * a;
                    g = g * inv + lg * a;
                    b = b * inv + lb * a;
                  }
                }

                // Subtle MCCV vertex color modulation (WoW stores 127 = 1.0 neutral)
                if (mccv) {
                  const vx = Math.min(8, Math.round(uf * 8));
                  const vy = Math.min(8, Math.round(vf * 8));
                  const mcvtIdx = vy * 17 + vx;
                  const co = mcvtIdx * 4;
                  if (co + 2 < mccv.length) {
                    // BGRA order in MCCV; blend softly (50% weight) to preserve texture vibrancy
                    const mb = 0.5 + 0.5 * (mccv[co] / 127);
                    const mg = 0.5 + 0.5 * (mccv[co + 1] / 127);
                    const mr = 0.5 + 0.5 * (mccv[co + 2] / 127);
                    r *= mr;
                    g *= mg;
                    b *= mb;
                  }
                }

                const dst = (dstRow + xBase + px) * 3;
                rgb[dst] = Math.max(0, Math.min(255, Math.round(r)));
                rgb[dst + 1] = Math.max(0, Math.min(255, Math.round(g)));
                rgb[dst + 2] = Math.max(0, Math.min(255, Math.round(b)));
              }
            }
          }
        }

        return sharp(rgb, { raw: { width: outRes, height: outRes, channels: 3 } })
          .webp({ quality: 88, effort: 2 })
          .toBuffer();
      }
    }
  }

  // Fallback to Blizzard's pre-baked tile mapTexture or minimapTexture from WDT MAID
  const fallbackFid = tileEntry.mapTexture || tileEntry.minimapTexture;
  if (fallbackFid > 0) {
    const img = await getDecodedBLP(fallbackFid);
    if (img) {
      return sharp(Buffer.from(img.rgba.buffer, img.rgba.byteOffset, img.rgba.byteLength), {
        raw: { width: img.width, height: img.height, channels: 4 },
      })
        .resize(outRes, outRes)
        .webp({ quality: 88, effort: 2 })
        .toBuffer();
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Prepare Per-Viewpoint Scene Package from Real CASC Data
// ---------------------------------------------------------------------------

const wdtCache = new Map();
async function getWDT(mapDir, wdtFid) {
  const key = `${mapDir}:${wdtFid}`;
  if (wdtCache.has(key)) return wdtCache.get(key);
  const wdt = await resolveMapTiles(mapDir, { wdtFid, fetchCASC });
  wdtCache.set(key, wdt);
  return wdt;
}

function downsampleGrid129(src, stride) {
  const n = Math.floor(128 / stride) + 1; // stride 1 -> 129, stride 2 -> 65
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    const sy = Math.min(128, y * stride);
    for (let x = 0; x < n; x++) {
      const sx = Math.min(128, x * stride);
      const v = src[sy * 129 + sx];
      out[y * n + x] = Number.isFinite(v) ? v : 0;
    }
  }
  return { res: n, data: out };
}

function downsampleMask129(src, stride) {
  const n = Math.floor(128 / stride) + 1;
  const out = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) {
    const sy = Math.min(128, y * stride);
    for (let x = 0; x < n; x++) {
      const sx = Math.min(128, x * stride);
      out[y * n + x] = src[sy * 129 + sx];
    }
  }
  return { res: n, data: out };
}

async function prepareViewpointScene(vp) {
  const t0 = Date.now();
  const wdt = await getWDT(vp.mapDir, vp.wdtFid);
  const center = worldToTile(vp.worldX, vp.worldY);
  const centerEntry = wdt.tiles.get(`${center.tx}_${center.ty}`);
  if (!centerEntry) {
    throw new Error(`Viewpoint ${vp.id}: no CASC tile at (${center.tx}, ${center.ty}) in ${vp.mapDir}`);
  }

  // Fetch 3x3 ADT neighborhood around viewpoint
  const tileJobs = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tx = center.tx + dx;
      const ty = center.ty + dy;
      const entry = wdt.tiles.get(`${tx}_${ty}`);
      if (!entry || !entry.rootADT) continue;
      tileJobs.push({ dx, dy, tx, ty, entry, isCenter: dx === 0 && dy === 0 });
    }
  }

  const tilesOut = [];
  const texturesMap = new Map(); // tileKey -> webp Buffer
  const rawWmosByUid = new Map();
  const rawDoodadsByUid = new Map();

  let centerRoot = null;

  await Promise.all(
    tileJobs.map(async (job) => {
      const rootBuf = await withTimeout(fetchCASC(job.entry.rootADT, { allowWagoFallback: false }), 12000);
      if (!rootBuf || rootBuf.length < 32) return;
      const parsed = parseADTRoot(rootBuf);
      if (parsed.validChunks === 0) return;

      if (job.isCenter) centerRoot = parsed;

      // Center tile: full 129x129 (4.16-yard vertex spacing) + 2048x2048 crisp CASC BLP splat!
      // Surrounding 8 tiles: 65x65 (8.33-yard spacing) + 512x512 CASC BLP splat!
      const stride = job.isCenter ? 1 : 2;
      const texRes = job.isCenter ? 2048 : 512;

      const [texWebp, objBuf] = await Promise.all([
        bakeTileGroundTexture(job.entry, parsed, wdt.hasBigAlpha, texRes),
        job.entry.obj0ADT > 0
          ? withTimeout(fetchCASC(job.entry.obj0ADT, { allowWagoFallback: false }), 10000)
          : Promise.resolve(null),
      ]);

      const tileKey = `${job.tx}_${job.ty}`;
      if (texWebp) texturesMap.set(tileKey, texWebp);

      const hGrid = downsampleGrid129(parsed.heightGrid129, stride);
      let holesArr = null;
      if (parsed.hasHoles && parsed.holesGrid128) {
        const cellRes = hGrid.res - 1;
        holesArr = new Array(cellRes * cellRes);
        for (let r = 0; r < cellRes; r++) {
          for (let c = 0; c < cellRes; c++) {
            let isHole = 0;
            for (let sy = 0; sy < stride && !isHole; sy++) {
              for (let sx = 0; sx < stride && !isHole; sx++) {
                if (parsed.holesGrid128[(r * stride + sy) * 128 + (c * stride + sx)]) isHole = 1;
              }
            }
            holesArr[r * cellRes + c] = isHole;
          }
        }
      }
      const wMask = parsed.hasWater ? downsampleMask129(parsed.waterGrid129, 2) : null;
      const wHeight = parsed.hasWater ? downsampleGrid129(parsed.waterHeightGrid129, 2) : null;
      const corner = tileToWorld(job.tx, job.ty);

      tilesOut.push({
        key: tileKey,
        tx: job.tx,
        ty: job.ty,
        dx: job.dx,
        dy: job.dy,
        cornerWorldX: corner.worldX,
        cornerWorldY: corner.worldY,
        res: hGrid.res,
        heights: Array.from(hGrid.data, (v) => Math.round(v * 100) / 100),
        holes: holesArr,
        hasTexture: Boolean(texWebp),
        hasWater: parsed.hasWater,
        waterRes: wMask ? wMask.res : 0,
        waterMask: wMask ? Array.from(wMask.data) : null,
        waterHeights: wHeight ? Array.from(wHeight.data, (v) => Math.round(v * 100) / 100) : null,
      });

      // Extract real CASC MODF (WMO buildings/cities) & MDDF (M2 trees/statues/props)
      if (objBuf && objBuf.length >= 16) {
        try {
          const obj = parseADTObj0(objBuf);
          for (const w of obj.wmos) {
            if (!w.fileDataId) continue;
            const uid = w.uniqueId || `${w.fileDataId}:${Math.round(w.worldX)}:${Math.round(w.worldY)}`;
            if (rawWmosByUid.has(uid)) continue;
            const distBox = pointToAabbDist2D(vp.worldX, vp.worldY, w.boundsWorld);
            if (distBox <= 720) {
              rawWmosByUid.set(uid, { ...w, uid, distBox });
            }
          }
          for (const d of obj.doodads) {
            if (!d.fileDataId) continue;
            const uid = d.uniqueId || `${d.fileDataId}:${Math.round(d.worldX)}:${Math.round(d.worldY)}:${Math.round(d.worldZ)}`;
            if (rawDoodadsByUid.has(uid)) continue;
            const dist = Math.hypot(d.worldX - vp.worldX, d.worldY - vp.worldY);
            if (dist >= 3.0 && dist <= 430 && d.scale >= 0.35 && d.scale <= 8.0) {
              rawDoodadsByUid.set(uid, { ...d, uid, dist });
            }
          }
        } catch { /* ignore malformed obj0 */ }
      }
    }),
  );

  if (!centerRoot) {
    throw new Error(`Viewpoint ${vp.id}: failed to parse center ADT`);
  }

  const groundZ = sampleTileHeight(centerRoot, center.fx, center.fy);
  const wIdx = Math.min(128, Math.round(center.fy * 128)) * 129 + Math.min(128, Math.round(center.fx * 128));
  const localWaterZ = centerRoot.waterGrid129[wIdx] > 0 ? centerRoot.waterHeightGrid129[wIdx] : -99999;
  const surfaceZ = Math.max(groundZ, localWaterZ > -10000 ? localWaterZ : groundZ);
  let eyeZ = vp.fixedEyeZ != null ? vp.fixedEyeZ : (surfaceZ + (vp.eyeHeight ?? 7));

  // --- Load real 3D CASC WMOs (cities, gates, towers, inns, fortresses) ---
  const sortedWmos = [...rawWmosByUid.values()]
    .sort((a, b) => a.distBox - b.distBox)
    .slice(0, 28);

  const wmoBuffers = new Map(); // uidKey -> Buffer
  const wmoPlacements = [];
  const wmoDoodadRefs = [];
  const wmoFloorHits = [];
  let totalWmoTris = 0;

  const WMO_CONCURRENCY = 4;
  for (let i = 0; i < sortedWmos.length; i += WMO_CONCURRENCY) {
    const slice = sortedWmos.slice(i, i + WMO_CONCURRENCY);
    await Promise.all(
      slice.map(async (w) => {
        try {
          const mesh = await loadWMOMesh(w.fileDataId, fetchCascSafe, {
            placement: w,
            vp,
            eyeZ,
            maxGroupDist: 660,
            maxGroups: 72,
            maxTriangles: 140000,
            rootCache: wmoRootCache,
            groupCache: wmoGroupCache,
          });
          if (!mesh || mesh.submeshes.length === 0) return;
          const hits = sampleWmoFloorsAtPoint(mesh.submeshes, w, vp);
          for (const hz of hits) wmoFloorHits.push(hz);
          const key = String(w.uid);
          wmoBuffers.set(key, packSubmeshesBinary(mesh.submeshes));
          totalWmoTris += mesh.totalTriangles;
          wmoPlacements.push({
            key,
            wmoFid: w.fileDataId,
            worldX: w.worldX,
            worldY: w.worldY,
            worldZ: w.worldZ,
            rot: w.rot,
            scale: w.scale,
            triCount: mesh.totalTriangles,
            groupCount: mesh.groupCount,
          });
          // Keep WMO-internal doodads within ~240 yd of camera
          if (mesh.doodads.length > 0 && w.distBox < 260) {
            const rx = w.rot[0] * Math.PI / 180;
            const ry = w.rot[1] * Math.PI / 180;
            const rz = w.rot[2] * Math.PI / 180;
            const cy = Math.cos(ry), sy = Math.sin(ry);
            const cx = Math.cos(rx), sx = Math.sin(rx);
            const cz = Math.cos(rz), sz = Math.sin(rz);
            const s = w.scale || 1;
            const wBaseX = vp.worldY - w.worldY;
            const wBaseY = w.worldZ - eyeZ;
            const wBaseZ = vp.worldX - w.worldX;
            for (const d of mesh.doodads) {
              let x = d.pos[0] * s;
              let y = d.pos[1] * s;
              let z = d.pos[2] * s;
              if (rz !== 0) { const nx = x * cz - y * sz; const ny = x * sz + y * cz; x = nx; y = ny; }
              if (rx !== 0) { const ny = y * cx - z * sx; const nz = y * sx + z * cx; y = ny; z = nz; }
              if (ry !== 0) { const nx = x * cy + z * sy; const nz = -x * sy + z * cy; x = nx; z = nz; }
              const dist = Math.hypot(wBaseX + x, wBaseY + y, wBaseZ + z);
              if (dist >= 3.0 && dist <= 230) {
                wmoDoodadRefs.push({
                  parentKey: key,
                  m2Fid: d.fileDataId,
                  pos: d.pos,
                  quat: d.quat,
                  scale: d.scale,
                  dist,
                });
              }
            }
          }
        } catch { /* ignore unreadable WMO */ }
      }),
    );
  }

  // Snap camera cleanly onto any walkable WMO bridge/plaza deck directly beneath (worldX, worldY)
  if (vp.fixedEyeZ == null && wmoFloorHits.length > 0) {
    const maxClimb = vp.maxFloorClimb ?? 28;
    const walkable = wmoFloorHits
      .filter((z) => z >= surfaceZ - 4 && z <= surfaceZ + maxClimb)
      .sort((a, b) => a - b);
    if (walkable.length > 0) {
      // Pick the lowest clear bridge/plaza deck above ground (avoids jumping onto overhead roofs/arches)
      const deckZ = vp.floorSelect === 'highest' ? walkable[walkable.length - 1] : walkable[0];
      eyeZ = deckZ + (vp.eyeHeight ?? 6);
    }
  }

  // --- Load real 3D CASC M2 Doodads (trees, statues, bridges, banners, lanterns, rocks) ---
  const sortedDoodads = [...rawDoodadsByUid.values()].sort((a, b) => a.dist - b.dist);
  wmoDoodadRefs.sort((a, b) => a.dist - b.dist);

  const uniqueM2Fids = [];
  const seenM2 = new Set();
  for (const d of sortedDoodads) {
    if (!seenM2.has(d.fileDataId)) {
      seenM2.add(d.fileDataId);
      uniqueM2Fids.push(d.fileDataId);
      if (uniqueM2Fids.length >= 220) break;
    }
  }
  for (const d of wmoDoodadRefs) {
    if (!seenM2.has(d.m2Fid)) {
      seenM2.add(d.m2Fid);
      uniqueM2Fids.push(d.m2Fid);
      if (uniqueM2Fids.length >= 290) break;
    }
  }

  const M2_CONCURRENCY = 10;
  for (let i = 0; i < uniqueM2Fids.length; i += M2_CONCURRENCY) {
    const slice = uniqueM2Fids.slice(i, i + M2_CONCURRENCY);
    await Promise.all(
      slice.map(async (fid) => {
        const m2 = await loadStaticM2(fid, fetchCascSafe, {
          cache: staticM2Cache,
          minHeight: 1.15,
          maxTriangles: 36000,
        });
        if (m2 && !m2BinaryCache.has(fid)) {
          m2BinaryCache.set(fid, packSubmeshesBinary(m2.submeshes));
        }
      }),
    );
  }

  // Filter & rank terrain MDDF instances (large trees/statues/landmarks visible farther; small props close)
  const m2Placements = [];
  for (const d of sortedDoodads) {
    const meta = staticM2Cache.get(d.fileDataId);
    if (!meta) continue;
    const effSize = Math.max(meta.height, meta.span) * d.scale;
    // Small rocks/bushes only within 160 yd; big trees/statues/towers up to 430 yd
    const maxRange = effSize >= 14 ? 430 : effSize >= 6 ? 290 : 165;
    if (d.dist > maxRange) continue;
    m2Placements.push({
      m2Fid: d.fileDataId,
      worldX: d.worldX,
      worldY: d.worldY,
      worldZ: d.worldZ,
      rot: d.rot,
      scale: d.scale,
    });
    if (m2Placements.length >= 900) break;
  }

  // Filter WMO-internal MODD doodads
  const wmoDoodadsOut = [];
  for (const d of wmoDoodadRefs) {
    const meta = staticM2Cache.get(d.m2Fid);
    if (!meta) continue;
    const effSize = Math.max(meta.height, meta.span) * d.scale;
    const maxRange = effSize >= 8 ? 230 : 120;
    if (d.dist > maxRange) continue;
    wmoDoodadsOut.push({
      parentKey: d.parentKey,
      m2Fid: d.m2Fid,
      pos: d.pos,
      quat: d.quat,
      scale: d.scale,
    });
    if (wmoDoodadsOut.length >= 360) break;
  }

  return {
    vp,
    centerTile: { tx: center.tx, ty: center.ty },
    groundZ: Number(groundZ.toFixed(2)),
    eyeZ: Number(eyeZ.toFixed(2)),
    atmosphere: ATMOSPHERES[vp.atmosphere] || ATMOSPHERES.elwynn,
    tiles: tilesOut,
    texturesMap,
    wmoBuffers,
    wmoPlacements,
    m2Placements,
    wmoDoodads: wmoDoodadsOut,
    totalWmoTris,
    prepMs: Date.now() - t0,
  };
}

// ---------------------------------------------------------------------------
// Headless Chrome + Three.js 6-Face Cubemap -> Equirectangular Renderer HTML
// ---------------------------------------------------------------------------

function buildBakerHTML(viewpointIds, { outWidth = 4096 } = {}) {
  const outW = outWidth >= 4096 ? 4096 : 2048;
  const outH = outW >> 1;
  const faceRes = outW >= 4096 ? 1536 : 768;
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>html,body{margin:0;padding:0;background:#000;overflow:hidden;}</style>
</head>
<body>
<canvas id="out" width="${outW}" height="${outH}"></canvas>
<script type="module">
import {
  ACESFilmicToneMapping,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  FrontSide,
  Group,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  RGBAFormat,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TextureLoader,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from '/src/vendor/boss-3d-engine.min.js';

const VIEWPOINT_IDS = ${JSON.stringify(viewpointIds)};
const TILE_SIZE = ${TILE_SIZE};
const DEG2RAD = Math.PI / 180;
const REPEAT_WRAPPING = 1000;
const CLAMP_WRAPPING = 1001;
const FACE_RES = ${faceRes};
const OUT_W = ${outW};
const OUT_H = ${outH};

async function postLog(msg) {
  await fetch('/__log', { method: 'POST', body: String(msg) }).catch(() => {});
}

// ---------------------------------------------------------------------------
// Atmospheric Warcraft Sky Dome Shader
// ---------------------------------------------------------------------------
function createSkyDome(atmo) {
  const geo = new SphereGeometry(1950, 48, 32);
  const sunDir = new Vector3(...atmo.sunDir).normalize();
  const mat = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new Color(atmo.skyZenith) },
      uMid: { value: new Color(atmo.skyMid) },
      uHorizon: { value: new Color(atmo.skyHorizon) },
      uSunDir: { value: sunDir },
      uSunColor: { value: new Color(atmo.sunColor) },
      uCloudTint: { value: new Color(atmo.cloudTint) },
      uCloudDensity: { value: atmo.cloudDensity ?? 0.42 },
      uStars: { value: atmo.stars ?? 0.0 },
    },
    vertexShader: \`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    \`,
    fragmentShader: \`
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uCloudTint;
      uniform float uCloudDensity;
      uniform float uStars;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = m * p * 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.25, 1.0);
        vec3 col;
        if (h < 0.0) {
          col = mix(uHorizon, uHorizon * 0.55, clamp(-h * 3.5, 0.0, 1.0));
        } else {
          vec3 low = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
          col = mix(low, uZenith, smoothstep(0.22, 0.85, h));
        }

        // Solar glow & Warcraft sun disc
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        float mie = pow(sunDot, 7.0) * 0.34 + pow(sunDot, 48.0) * 0.42;
        float disc = smoothstep(0.9985, 0.9994, sunDot) * 1.45;
        col += uSunColor * (mie + disc);

        // Painted Warcraft cloud bands
        if (d.y > 0.03) {
          vec2 uv = d.xz / (d.y + 0.16) * 1.35;
          float c1 = fbm(uv + vec2(1.7, -2.3));
          float c2 = fbm(uv * 2.3 - vec2(4.1, 1.2));
          float cloud = smoothstep(0.46 - uCloudDensity * 0.2, 0.78, c1 * 0.72 + c2 * 0.28);
          float fade = smoothstep(0.03, 0.18, d.y) * smoothstep(0.98, 0.45, d.y);
          vec3 cloudCol = mix(uCloudTint * 0.78, uCloudTint + uSunColor * 0.22, pow(sunDot, 3.0) * 0.7 + 0.3);
          col = mix(col, cloudCol, cloud * fade * 0.72);
        }

        // Stars / twilight cosmos for night/Outland/Northrend/Suramar skies
        if (uStars > 0.01 && d.y > 0.08) {
          vec2 stUv = floor(d.xz / (d.y + 0.12) * 140.0);
          float s = hash(stUv);
          if (s > 0.992) {
            float tw = smoothstep(0.992, 0.9995, s) * smoothstep(0.08, 0.38, d.y);
            col += vec3(0.88, 0.92, 1.0) * tw * uStars * 1.4;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    \`,
  });
  return new Mesh(geo, mat);
}

// ---------------------------------------------------------------------------
// Warcraft CASC Textured Terrain Shader (Hemisphere + Sun + Aerial Fog)
// ---------------------------------------------------------------------------
function createTerrainMaterial(texture, atmo) {
  const sunDir = new Vector3(...atmo.sunDir).normalize();
  return new ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uHasMap: { value: texture ? 1.0 : 0.0 },
      uSunDir: { value: sunDir },
      uSunColor: { value: new Color(atmo.sunColor) },
      uAmbSky: { value: new Color(atmo.ambientSky) },
      uAmbGround: { value: new Color(atmo.ambientGround) },
      uFogColor: { value: new Color(atmo.fogColor) },
      uFogDensity: { value: atmo.fogDensity ?? 0.00085 },
    },
    vertexShader: \`
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    \`,
    fragmentShader: \`
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uAmbSky;
      uniform vec3 uAmbGround;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 albedo = uHasMap > 0.5 ? texture2D(uMap, vUv).rgb : vec3(0.42, 0.48, 0.34);
        albedo = pow(max(albedo, vec3(0.0001)), vec3(2.2));

        vec3 N = normalize(vNormal);
        vec3 L = normalize(uSunDir);
        float ndl = max(dot(N, L), 0.0);
        float wrap = clamp((dot(N, L) + 0.38) / 1.38, 0.0, 1.0);
        float hemi = 0.5 + 0.5 * N.y;

        // Subtle cliff-slope contrast & crisp close-up micro-grain
        float slope = 1.0 - clamp(N.y, 0.0, 1.0);
        albedo = mix(albedo, albedo * vec3(0.82, 0.79, 0.76), smoothstep(0.35, 0.82, slope) * 0.35);
        float micro = fract(sin(dot(floor(vWorldPos.xz * 2.5), vec2(12.9898, 78.233))) * 43758.5453);
        float nearFade = 1.0 - smoothstep(18.0, 140.0, length(vWorldPos));
        albedo *= 1.0 + (micro - 0.5) * 0.06 * nearFade;

        // Bright, painterly Warcraft outdoor daylight (all linear space)
        vec3 amb = mix(uAmbGround, uAmbSky, hemi) * 0.75;
        vec3 sun = uSunColor * (ndl * 0.95 + wrap * 0.42);
        vec3 col = albedo * (amb + sun + vec3(0.18));

        // Smooth atmospheric distance haze blending into horizon
        float dist = length(vWorldPos);
        float fog = 1.0 - exp(-pow(dist * uFogDensity, 1.5));
        fog = clamp(fog, 0.0, 0.95);
        col = mix(col, uFogColor, fog);

        gl_FragColor = vec4(col, 1.0);
      }
    \`,
  });
}

// ---------------------------------------------------------------------------
// Reflective Warcraft MH2O Water Shader
// ---------------------------------------------------------------------------
function createWaterMaterial(atmo) {
  const sunDir = new Vector3(...atmo.sunDir).normalize();
  return new ShaderMaterial({
    transparent: true,
    side: DoubleSide,
    uniforms: {
      uSunDir: { value: sunDir },
      uSunColor: { value: new Color(atmo.sunColor) },
      uSkyZenith: { value: new Color(atmo.skyZenith) },
      uSkyHorizon: { value: new Color(atmo.skyHorizon) },
      uWaterDeep: { value: new Color(atmo.waterDeep) },
      uWaterShallow: { value: new Color(atmo.waterShallow) },
      uFogColor: { value: new Color(atmo.fogColor) },
      uFogDensity: { value: atmo.fogDensity ?? 0.00085 },
    },
    vertexShader: \`
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    \`,
    fragmentShader: \`
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyZenith;
      uniform vec3 uSkyHorizon;
      uniform vec3 uWaterDeep;
      uniform vec3 uWaterShallow;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;

      float wHash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float wNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x),
          mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec3 V = normalize(-vWorldPos);
        vec2 p = vWorldPos.xz * 0.24;
        float n1 = wNoise(p) - 0.5;
        float n2 = wNoise(p * 2.7 + vec2(11.3, 4.7)) - 0.5;
        float n3 = wNoise(p * 6.1 - vec2(3.1, 8.9)) - 0.5;
        float ripple = n1 * 0.5 + n2 * 0.32 + n3 * 0.18;
        vec3 N = normalize(vec3((n1 + n2) * 0.12, 1.0, (n2 - n3) * 0.12));

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        vec3 refl = mix(uSkyZenith, uSkyHorizon, clamp(0.38 + fresnel * 0.85, 0.0, 1.0));
        vec3 base = mix(uWaterDeep, uWaterShallow, clamp(0.45 + ripple * 0.45, 0.0, 1.0));
        vec3 col = mix(base, refl, clamp(0.32 + fresnel * 0.62, 0.0, 0.92));

        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 96.0) * 1.15;
        col += uSunColor * spec;

        float dist = length(vWorldPos);
        float fog = clamp(1.0 - exp(-pow(dist * uFogDensity, 1.5)), 0.0, 0.95);
        col = mix(col, uFogColor, fog);

        gl_FragColor = vec4(col, 0.92);
      }
    \`,
  });
}

// ---------------------------------------------------------------------------
// Authentic Warcraft WMO & M2 Textured Shader (Sun + Hemisphere + Alpha Cutout + Fog)
// ---------------------------------------------------------------------------
function createWowModelMaterial(texture, atmo, opts = {}) {
  const sunDir = new Vector3(...atmo.sunDir).normalize();
  const blendMode = opts.blendMode || 0;
  const isCutout = blendMode === 1;
  const isAlphaBlend = blendMode === 2;
  const useVColor = Boolean(opts.hasColors);

  return new ShaderMaterial({
    side: opts.twoSided || isCutout || isAlphaBlend ? DoubleSide : FrontSide,
    transparent: isAlphaBlend,
    depthWrite: !isAlphaBlend,
    uniforms: {
      uMap: { value: texture },
      uHasMap: { value: texture ? 1.0 : 0.0 },
      uSunDir: { value: sunDir },
      uSunColor: { value: new Color(atmo.sunColor) },
      uAmbSky: { value: new Color(atmo.ambientSky) },
      uAmbGround: { value: new Color(atmo.ambientGround) },
      uFogColor: { value: new Color(atmo.fogColor) },
      uFogDensity: { value: atmo.fogDensity ?? 0.00085 },
      uAlphaTest: { value: isCutout ? 0.42 : 0.0 },
      uAlphaBlend: { value: isAlphaBlend ? 1.0 : 0.0 },
      uUnlit: { value: opts.unlit ? 1.0 : 0.0 },
      uHasColor: { value: useVColor ? 1.0 : 0.0 },
    },
    vertexShader: \`
      attribute vec3 aColor;
      uniform float uHasColor;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying vec3 vColor;
      void main() {
        vUv = uv;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vColor = uHasColor > 0.5 ? aColor : vec3(1.0);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    \`,
    fragmentShader: \`
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uAmbSky;
      uniform vec3 uAmbGround;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uAlphaTest;
      uniform float uAlphaBlend;
      uniform float uUnlit;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying vec3 vColor;

      void main() {
        vec4 texel = uHasMap > 0.5 ? texture2D(uMap, vUv) : vec4(0.62, 0.58, 0.52, 1.0);
        if (uAlphaTest > 0.01 && texel.a < uAlphaTest) discard;
        if (uAlphaBlend > 0.5 && texel.a < 0.04) discard;

        vec3 albedo = pow(max(texel.rgb, vec3(0.0001)), vec3(2.2)) * vColor;
        vec3 N = normalize(vNormal);
        if (!gl_FrontFacing) N = -N;
        vec3 L = normalize(uSunDir);
        float ndl = max(dot(N, L), 0.0);
        float wrap = clamp((dot(N, L) + 0.42) / 1.42, 0.0, 1.0);
        float hemi = 0.5 + 0.5 * N.y;

        vec3 amb = mix(uAmbGround, uAmbSky, hemi) * 0.78;
        vec3 sun = uSunColor * (ndl * 0.92 + wrap * 0.44);
        vec3 lit = albedo * (amb + sun + vec3(0.18));
        vec3 col = mix(lit, albedo * 1.15, uUnlit);

        float dist = length(vWorldPos);
        float fog = clamp(1.0 - exp(-pow(dist * uFogDensity, 1.5)), 0.0, 0.95);
        col = mix(col, uFogColor, fog);

        float outAlpha = uAlphaBlend > 0.5 ? texel.a : 1.0;
        gl_FragColor = vec4(col, outAlpha);
      }
    \`,
  });
}

// Decode compact binary submesh bundle from /__wmo or /__m2
function decodeBinarySubmeshes(arrayBuffer) {
  const view = new DataView(arrayBuffer);
  const headerLen = view.getUint32(0, true);
  const headerBytes = new Uint8Array(arrayBuffer, 4, headerLen);
  const header = JSON.parse(new TextDecoder().decode(headerBytes));
  const dataBase = 4 + headerLen;
  const out = [];

  for (const sm of header.submeshes) {
    const pos = new Float32Array(arrayBuffer, dataBase + sm.posOffset, sm.vertCount * 3);
    const nrm = new Float32Array(arrayBuffer, dataBase + sm.nrmOffset, sm.vertCount * 3);
    const uv = new Float32Array(arrayBuffer, dataBase + sm.uvOffset, sm.vertCount * 2);
    const col = sm.hasColors
      ? new Float32Array(arrayBuffer, dataBase + sm.colOffset, sm.vertCount * 3)
      : null;
    const idx = new Uint32Array(arrayBuffer, dataBase + sm.idxOffset, sm.indexCount);

    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setAttribute('normal', new BufferAttribute(nrm, 3));
    geo.setAttribute('uv', new BufferAttribute(uv, 2));
    if (col) {
      geo.setAttribute('aColor', new BufferAttribute(col, 3));
    } else {
      // Provide dummy 3-float attribute so WebGL vertex attribute 3 is always bound cleanly
      geo.setAttribute('aColor', new BufferAttribute(new Float32Array(sm.vertCount * 3).fill(1), 3));
    }
    geo.setIndex(new BufferAttribute(idx, 1));
    out.push({ ...sm, geometry: geo });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Build Tile Terrain Geometry & Water Geometry
// Coordinate system relative to camera at (vp.worldX, vp.worldY, eyeZ):
//   X (East)  = vp.worldY - worldY
//   Y (Up)    = worldZ - eyeZ
//   Z (South) = vp.worldX - worldX
// So North = -Z, East = +X, South = +Z, West = -X!
// ---------------------------------------------------------------------------
function buildTileMesh(tile, vp, eyeZ, texture, atmo) {
  const n = tile.res;
  const count = n * n;
  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);

  for (let row = 0; row < n; row++) {
    const fy = row / (n - 1);
    const wX = tile.cornerWorldX - fy * TILE_SIZE;
    const pz = vp.worldX - wX; // South = +Z
    for (let col = 0; col < n; col++) {
      const fx = col / (n - 1);
      const wY = tile.cornerWorldY - fx * TILE_SIZE;
      const px = vp.worldY - wY; // East = +X
      const py = tile.heights[row * n + col] - eyeZ;
      const vi = row * n + col;
      positions[vi * 3] = px;
      positions[vi * 3 + 1] = py;
      positions[vi * 3 + 2] = pz;
      uvs[vi * 2] = fx;
      uvs[vi * 2 + 1] = 1.0 - fy;
    }
  }

  const indices = [];
  const holes = tile.holes;
  const cellRes = n - 1;
  for (let row = 0; row < cellRes; row++) {
    for (let col = 0; col < cellRes; col++) {
      if (holes && holes[row * cellRes + col]) continue;
      const a = row * n + col;
      const b = a + 1;
      const c = a + n;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(positions, 3));
  geo.setAttribute('uv', new BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  return new Mesh(geo, createTerrainMaterial(texture, atmo));
}

function buildWaterMesh(tile, vp, eyeZ, atmo) {
  if (!tile.hasWater || !tile.waterMask || !tile.waterHeights) return null;
  const n = tile.waterRes;
  const positions = [];
  const indices = [];
  let vCursor = 0;

  for (let row = 0; row < n - 1; row++) {
    for (let col = 0; col < n - 1; col++) {
      const i00 = row * n + col;
      const i10 = i00 + 1;
      const i01 = i00 + n;
      const i11 = i01 + 1;
      if (tile.waterMask[i00] === 0 && tile.waterMask[i10] === 0 && tile.waterMask[i01] === 0 && tile.waterMask[i11] === 0) {
        continue;
      }
      const hs = [tile.waterHeights[i00], tile.waterHeights[i10], tile.waterHeights[i01], tile.waterHeights[i11]].filter(h => h > -10000);
      if (hs.length === 0) continue;
      const avgH = hs.reduce((s, v) => s + v, 0) / hs.length;

      const fx0 = col / (n - 1), fx1 = (col + 1) / (n - 1);
      const fy0 = row / (n - 1), fy1 = (row + 1) / (n - 1);
      const x0 = vp.worldY - (tile.cornerWorldY - fx0 * TILE_SIZE);
      const x1 = vp.worldY - (tile.cornerWorldY - fx1 * TILE_SIZE);
      const z0 = vp.worldX - (tile.cornerWorldX - fy0 * TILE_SIZE);
      const z1 = vp.worldX - (tile.cornerWorldX - fy1 * TILE_SIZE);
      const y = avgH - eyeZ;

      positions.push(x0, y, z0, x1, y, z0, x0, y, z1, x1, y, z1);
      indices.push(vCursor, vCursor + 2, vCursor + 1, vCursor + 1, vCursor + 2, vCursor + 3);
      vCursor += 4;
    }
  }

  if (indices.length === 0) return null;
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geo.setIndex(indices);
  return new Mesh(geo, createWaterMaterial(atmo));
}

// Build lightweight procedural pyramid/prism geometry for trees & distant WMO silhouettes
function makeConeGeo(radius, height, segs = 6) {
  const pos = [];
  const idx = [];
  pos.push(0, height, 0); // apex = 0
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pos.push(Math.cos(a) * radius, 0, Math.sin(a) * radius);
  }
  for (let i = 0; i < segs; i++) {
    const next = (i + 1) % segs;
    idx.push(0, 1 + next, 1 + i);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function makeBoxGeo(w, h, d) {
  const hw = w / 2, hd = d / 2;
  const pos = new Float32Array([
    -hw,0,hd, hw,0,hd, hw,h,hd, -hw,h,hd,
    hw,0,-hd, -hw,0,-hd, -hw,h,-hd, hw,h,-hd,
    -hw,h,hd, hw,h,hd, hw,h,-hd, -hw,h,-hd,
    hw,0,hd, hw,0,-hd, hw,h,-hd, hw,h,hd,
    -hw,0,-hd, -hw,0,hd, -hw,h,hd, -hw,h,-hd,
  ]);
  const idx = [
    0,1,2, 0,2,3, 4,5,6, 4,6,7, 8,9,10, 8,10,11,
    12,13,14, 12,14,15, 16,17,18, 16,18,19,
  ];
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------
// GPU 6-Face Cubemap -> Seamless 2048x1024 Equirectangular Projection Shader
// ---------------------------------------------------------------------------
const CUBE_FACES = [
  { name: 'px', target: [1, 0, 0],  up: [0, 1, 0] },
  { name: 'nx', target: [-1, 0, 0], up: [0, 1, 0] },
  { name: 'py', target: [0, 1, 0],  up: [0, 0, 1] },
  { name: 'ny', target: [0, -1, 0], up: [0, 0, -1] },
  { name: 'pz', target: [0, 0, 1],  up: [0, 1, 0] },
  { name: 'nz', target: [0, 0, -1], up: [0, 1, 0] },
];

function createEquirectStitchScene(rts) {
  const scene = new Scene();
  const cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new ShaderMaterial({
    uniforms: {
      uPX: { value: rts[0].texture },
      uNX: { value: rts[1].texture },
      uPY: { value: rts[2].texture },
      uNY: { value: rts[3].texture },
      uPZ: { value: rts[4].texture },
      uNZ: { value: rts[5].texture },
    },
    vertexShader: \`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    \`,
    fragmentShader: \`
      uniform sampler2D uPX;
      uniform sampler2D uNX;
      uniform sampler2D uPY;
      uniform sampler2D uNY;
      uniform sampler2D uPZ;
      uniform sampler2D uNZ;
      varying vec2 vUv;

      const float PI = 3.141592653589793;

      // Exact Three.js right-handed WebGLRenderTarget cubemap lookup:
      // px (+X): right=+Z, up=+Y | nx (-X): right=-Z, up=+Y
      // pz (+Z): right=-X, up=+Y | nz (-Z): right=+X, up=+Y
      // py (+Y): right=+X, up=+Z | ny (-Y): right=+X, up=-Z
      vec4 sampleCube6(vec3 d) {
        vec3 a = abs(d);
        vec2 uv;
        if (a.x >= a.y && a.x >= a.z) {
          if (d.x > 0.0) {
            uv = vec2(d.z, d.y) / a.x * 0.5 + 0.5;
            return texture2D(uPX, uv);
          } else {
            uv = vec2(-d.z, d.y) / a.x * 0.5 + 0.5;
            return texture2D(uNX, uv);
          }
        } else if (a.y >= a.x && a.y >= a.z) {
          if (d.y > 0.0) {
            uv = vec2(d.x, d.z) / a.y * 0.5 + 0.5;
            return texture2D(uPY, uv);
          } else {
            uv = vec2(d.x, -d.z) / a.y * 0.5 + 0.5;
            return texture2D(uNY, uv);
          }
        } else {
          if (d.z > 0.0) {
            uv = vec2(-d.x, d.y) / a.z * 0.5 + 0.5;
            return texture2D(uPZ, uv);
          } else {
            uv = vec2(d.x, d.y) / a.z * 0.5 + 0.5;
            return texture2D(uNZ, uv);
          }
        }
      }

      vec3 acesFilm(vec3 x) {
        const float a = 2.51;
        const float b = 0.03;
        const float c = 2.43;
        const float d = 0.59;
        const float e = 0.14;
        return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
      }

      void main() {
        float lon = (vUv.x - 0.5) * 2.0 * PI;
        float lat = (vUv.y - 0.5) * PI;
        vec3 dir = vec3(
          cos(lat) * sin(lon),
          sin(lat),
          -cos(lat) * cos(lon)
        );
        vec3 lin = sampleCube6(dir).rgb * 1.15;
        vec3 mapped = acesFilm(lin);
        vec3 srgb = pow(mapped, vec3(1.0 / 2.2));
        gl_FragColor = vec4(srgb, 1.0);
      }
    \`,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), mat);
  scene.add(quad);
  return { scene, cam };
}

async function run() {
  const canvas = document.getElementById('out');
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(OUT_W, OUT_H, false);
  renderer.setPixelRatio(1);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = SRGBColorSpace;

  const rts = Array.from({ length: 6 }, () => new WebGLRenderTarget(FACE_RES, FACE_RES, {
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    format: RGBAFormat,
  }));
  const stitch = createEquirectStitchScene(rts);
  const cubeCam = new PerspectiveCamera(90, 1, 0.5, 2200);
  const texLoader = new TextureLoader();

  for (const id of VIEWPOINT_IDS) {
    const disposableGeos = [];
    const disposableMats = [];
    const blpTexCache = new Map();
    const blpTexPromises = new Map();

    function loadBlpTexture(fid, clampS, clampT) {
      if (!fid || fid <= 0) return Promise.resolve(null);
      const cacheKey = fid + ':' + (clampS ? 1 : 0) + ':' + (clampT ? 1 : 0);
      if (blpTexPromises.has(cacheKey)) return blpTexPromises.get(cacheKey);
      const p = texLoader.loadAsync('/__blp?fid=' + fid)
        .then((tex) => {
          tex.flipY = false;
          tex.wrapS = clampS ? CLAMP_WRAPPING : REPEAT_WRAPPING;
          tex.wrapT = clampT ? CLAMP_WRAPPING : REPEAT_WRAPPING;
          tex.minFilter = LinearFilter;
          tex.magFilter = LinearFilter;
          tex.generateMipmaps = false;
          tex.needsUpdate = true;
          blpTexCache.set(cacheKey, tex);
          return tex;
        })
        .catch(() => null);
      blpTexPromises.set(cacheKey, p);
      return p;
    }

    try {
      const res = await fetch('/__scene?id=' + encodeURIComponent(id));
      const data = await res.json();
      const { vp, eyeZ, atmosphere, tiles, wmoPlacements, m2Placements, wmoDoodads } = data;

      const scene = new Scene();
      scene.add(createSkyDome(atmosphere));

      // Load all baked CASC tile diffuse textures
      const texPairs = await Promise.all(
        tiles.map(async (t) => {
          if (!t.hasTexture) return [t.key, null];
          try {
            const tex = await texLoader.loadAsync('/__tile_tex?id=' + encodeURIComponent(id) + '&tile=' + encodeURIComponent(t.key));
            tex.flipY = true;
            return [t.key, tex];
          } catch {
            return [t.key, null];
          }
        }),
      );
      const texByKey = new Map(texPairs);

      // 1. Add real CASC terrain & MH2O water meshes
      for (const t of tiles) {
        const tm = buildTileMesh(t, vp, eyeZ, texByKey.get(t.key) || null, atmosphere);
        disposableGeos.push(tm.geometry);
        disposableMats.push(tm.material);
        scene.add(tm);
        const wMesh = buildWaterMesh(t, vp, eyeZ, atmosphere);
        if (wMesh) {
          disposableGeos.push(wMesh.geometry);
          disposableMats.push(wMesh.material);
          scene.add(wMesh);
        }
      }

      // 2. Load & place real 3D CASC WMOs (cities, fortresses, gates, inns, towers)
      const wmoGroupByKey = new Map();
      let renderedWmos = 0;
      const wmoList = Array.isArray(wmoPlacements) ? wmoPlacements : [];
      for (let i = 0; i < wmoList.length; i += 4) {
        const slice = wmoList.slice(i, i + 4);
        await Promise.all(slice.map(async (w) => {
          try {
            const r = await fetch('/__wmo?id=' + encodeURIComponent(id) + '&key=' + encodeURIComponent(w.key));
            if (!r.ok) return;
            const bin = await r.arrayBuffer();
            const submeshes = decodeBinarySubmeshes(bin);
            const grp = new Group();
            grp.position.set(vp.worldY - w.worldY, w.worldZ - eyeZ, vp.worldX - w.worldX);
            grp.rotation.order = 'YXZ';
            grp.rotation.set(w.rot[0] * DEG2RAD, w.rot[1] * DEG2RAD, w.rot[2] * DEG2RAD);
            grp.scale.setScalar(w.scale || 1);

            await Promise.all(submeshes.map(async (sm) => {
              const tex = await loadBlpTexture(sm.texFid, sm.clampS, sm.clampT);
              const mat = createWowModelMaterial(tex, atmosphere, sm);
              disposableGeos.push(sm.geometry);
              disposableMats.push(mat);
              grp.add(new Mesh(sm.geometry, mat));
            }));

            scene.add(grp);
            wmoGroupByKey.set(w.key, grp);
            renderedWmos++;
          } catch { /* skip broken WMO */ }
        }));
      }

      // 3. Load unique real 3D CASC M2 models (trees, statues, bridges, banners, lanterns, rocks)
      const m2List = Array.isArray(m2Placements) ? m2Placements : [];
      const wmoDoodadList = Array.isArray(wmoDoodads) ? wmoDoodads : [];
      const uniqueM2Fids = [...new Set([
        ...m2List.map((d) => d.m2Fid),
        ...wmoDoodadList.map((d) => d.m2Fid),
      ])];

      const m2Templates = new Map(); // fid -> Array<{ geometry, material }>
      for (let i = 0; i < uniqueM2Fids.length; i += 8) {
        const slice = uniqueM2Fids.slice(i, i + 8);
        await Promise.all(slice.map(async (fid) => {
          try {
            const r = await fetch('/__m2?fid=' + fid);
            if (!r.ok) return;
            const bin = await r.arrayBuffer();
            const submeshes = decodeBinarySubmeshes(bin);
            const built = await Promise.all(submeshes.map(async (sm) => {
              const tex = await loadBlpTexture(sm.texFid, sm.clampS, sm.clampT);
              const mat = createWowModelMaterial(tex, atmosphere, sm);
              disposableGeos.push(sm.geometry);
              disposableMats.push(mat);
              return { geometry: sm.geometry, material: mat };
            }));
            if (built.length > 0) m2Templates.set(fid, built);
          } catch { /* skip broken M2 */ }
        }));
      }

      // Place terrain MDDF M2 instances (sharing geometry & material across instances)
      let renderedM2s = 0;
      for (const d of m2List) {
        const tmpl = m2Templates.get(d.m2Fid);
        if (!tmpl) continue;
        const grp = new Group();
        grp.position.set(vp.worldY - d.worldY, d.worldZ - eyeZ, vp.worldX - d.worldX);
        grp.rotation.order = 'YXZ';
        grp.rotation.set(d.rot[0] * DEG2RAD, d.rot[1] * DEG2RAD, d.rot[2] * DEG2RAD);
        grp.scale.setScalar(d.scale || 1);
        for (const part of tmpl) {
          grp.add(new Mesh(part.geometry, part.material));
        }
        scene.add(grp);
        renderedM2s++;
      }

      // Place WMO-internal MODD M2 instances inside their parent WMO Group
      let renderedWmoDoodads = 0;
      for (const d of wmoDoodadList) {
        const parentGrp = wmoGroupByKey.get(d.parentKey);
        const tmpl = m2Templates.get(d.m2Fid);
        if (!parentGrp || !tmpl) continue;
        const grp = new Group();
        grp.position.set(d.pos[0], d.pos[1], d.pos[2]);
        grp.quaternion.set(d.quat[0], d.quat[1], d.quat[2], d.quat[3]);
        grp.scale.setScalar(d.scale || 1);
        for (const part of tmpl) {
          grp.add(new Mesh(part.geometry, part.material));
        }
        parentGrp.add(grp);
        renderedWmoDoodads++;
      }

      // Render all 6 true 90° cubemap faces
      cubeCam.position.set(0, 0, 0);
      for (let f = 0; f < 6; f++) {
        const spec = CUBE_FACES[f];
        cubeCam.up.set(...spec.up);
        cubeCam.lookAt(...spec.target);
        cubeCam.updateMatrixWorld();
        renderer.setRenderTarget(rts[f]);
        renderer.clear();
        renderer.render(scene, cubeCam);
      }

      // Stitch 6 cubemap faces -> seamless 2048x1024 equirectangular
      renderer.setRenderTarget(null);
      renderer.setViewport(0, 0, OUT_W, OUT_H);
      renderer.clear();
      renderer.render(stitch.scene, stitch.cam);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      const buf = await blob.arrayBuffer();
      await fetch('/__pano?id=' + encodeURIComponent(id), {
        method: 'POST',
        headers: { 'Content-Type': 'image/png' },
        body: buf,
      });

      // Dispose GPU resources cleanly between viewpoints
      for (const tex of texByKey.values()) { if (tex) tex.dispose(); }
      for (const tex of blpTexCache.values()) { if (tex) tex.dispose(); }
      for (const g of disposableGeos) { g.dispose(); }
      for (const m of disposableMats) { m.dispose(); }

      await postLog(
        'rendered ' + id + ' (tiles=' + tiles.length + ', wmos=' + renderedWmos +
        ', m2=' + renderedM2s + ', wmoDoodads=' + renderedWmoDoodads +
        ', blpTex=' + blpTexCache.size + ')'
      );
    } catch (err) {
      await fetch('/__error?id=' + encodeURIComponent(id), {
        method: 'POST',
        body: String(err?.stack || err),
      });
    }
  }

  await fetch('/__done', { method: 'POST' });
}

run().catch((err) => {
  fetch('/__error?id=fatal', { method: 'POST', body: String(err?.stack || err) })
    .finally(() => fetch('/__done', { method: 'POST' }));
});
</script>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// CLI & Main Orchestrator
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = {
    region: null,
    limit: 0,
    ids: null,
    outDir: DEFAULT_OUT_DIR,
    bucket: DEFAULT_BUCKET,
    baseUrl: DEFAULT_BASE_URL,
    res: 4096,
    upload: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--upload') opts.upload = true;
    else if (a === '--res' && argv[i + 1]) opts.res = Number(argv[++i]) >= 4096 ? 4096 : 2048;
    else if (a === '--region' && argv[i + 1]) opts.region = argv[++i].trim().toLowerCase();
    else if (a === '--limit' && argv[i + 1]) opts.limit = Math.max(1, Number(argv[++i]) || 0);
    else if (a === '--ids' && argv[i + 1]) {
      opts.ids = new Set(argv[++i].split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
    } else if (a === '--out' && argv[i + 1]) opts.outDir = argv[++i];
    else if (a === '--bucket' && argv[i + 1]) opts.bucket = argv[++i];
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node scripts/bake-streetview-panos.mjs [--region eastern-kingdoms] [--limit N] [--ids a,b] [--upload]');
      process.exit(0);
    }
  }
  return opts;
}

async function main() {
  const tStart = Date.now();
  const opts = parseArgs(process.argv.slice(2));
  const panosDir = path.join(opts.outDir, 'panos-v2');
  const regionsDir = path.join(opts.outDir, 'regions');
  fs.mkdirSync(panosDir, { recursive: true });
  fs.mkdirSync(regionsDir, { recursive: true });

  let selected = [...VIEWPOINTS];
  if (opts.region) selected = selected.filter((v) => v.regionId === opts.region);
  if (opts.ids) selected = selected.filter((v) => opts.ids.has(v.id));
  if (opts.limit > 0) selected = selected.slice(0, opts.limit);

  if (selected.length === 0) {
    console.error('No viewpoints matched the filter.');
    process.exit(1);
  }

  console.log(`[streetview] Initializing Blizzard CASC CDN for ${selected.length} 360° viewpoints...`);
  await initCASC();

  // Stage 1: Prepare all CASC terrain + WMO + M2 scenes in parallel (bounded concurrency 3)
  const scenesById = new Map();
  const prepQueue = [...selected];
  const prepWorkers = Array.from({ length: 3 }, async () => {
    while (prepQueue.length > 0) {
      const vp = prepQueue.shift();
      try {
        const sceneData = await prepareViewpointScene(vp);
        scenesById.set(vp.id, sceneData);
        console.log(
          `[casc-prep] ${vp.id.padEnd(26)} tiles=${sceneData.tiles.length} ` +
          `wmos=${sceneData.wmoPlacements.length} (${(sceneData.totalWmoTris / 1000).toFixed(0)}k tris) ` +
          `m2=${sceneData.m2Placements.length}+${sceneData.wmoDoodads.length} ` +
          `Z=${sceneData.groundZ}y (${sceneData.prepMs}ms)`,
        );
      } catch (err) {
        console.error(`[casc-prep:err] ${vp.id}: ${err.message}`);
      }
    }
  });
  await Promise.all(prepWorkers);

  const readyIds = selected.map((v) => v.id).filter((id) => scenesById.has(id));
  if (readyIds.length === 0) {
    console.error('No viewpoints prepared successfully.');
    process.exit(1);
  }

  // Stage 2: Launch Headless Chrome + Three.js to render 6-face cubemaps -> 4K/2K equirectangular
  const outW = opts.res >= 4096 ? 4096 : 2048;
  const outH = outW >> 1;
  console.log(`[chrome] Baking ${readyIds.length} full 3D CASC (${outW}x${outH}) 360° panoramas via Three.js...`);
  const bakerHtml = buildBakerHTML(readyIds, { outWidth: outW });
  const rawPanos = new Map();
  let resolveDone;
  const donePromise = new Promise((r) => { resolveDone = r; });

  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url, 'http://127.0.0.1');
    const p = urlObj.pathname;

    if (p === '/__baker') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(bakerHtml);
      return;
    }
    if (p === '/__scene') {
      const id = urlObj.searchParams.get('id');
      const data = scenesById.get(id);
      if (!data) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const { texturesMap: _omitTex, wmoBuffers: _omitWmo, ...payload } = data;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(payload));
      return;
    }
    if (p === '/__tile_tex') {
      const id = urlObj.searchParams.get('id');
      const tile = urlObj.searchParams.get('tile');
      const buf = scenesById.get(id)?.texturesMap.get(tile);
      if (!buf) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'image/webp' });
      res.end(buf);
      return;
    }
    if (p === '/__wmo') {
      const id = urlObj.searchParams.get('id');
      const key = urlObj.searchParams.get('key');
      const buf = scenesById.get(id)?.wmoBuffers.get(key);
      if (!buf) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
      res.end(buf);
      return;
    }
    if (p === '/__m2') {
      const fid = Number(urlObj.searchParams.get('fid'));
      const buf = m2BinaryCache.get(fid);
      if (!buf) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
      res.end(buf);
      return;
    }
    if (p === '/__blp') {
      const fid = Number(urlObj.searchParams.get('fid'));
      const buf = await getBlpPngBuffer(fid);
      if (!buf) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'max-age=3600' });
      res.end(buf);
      return;
    }
    if (p === '/__pano') {
      const id = urlObj.searchParams.get('id');
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        rawPanos.set(id, Buffer.concat(chunks));
        res.writeHead(200);
        res.end('ok');
      });
      return;
    }
    if (p === '/__log') {
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        console.log('[chrome]', Buffer.concat(chunks).toString('utf8'));
        res.writeHead(200);
        res.end('ok');
      });
      return;
    }
    if (p === '/__error') {
      const id = urlObj.searchParams.get('id');
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        console.error(`[chrome:err] ${id}:`, Buffer.concat(chunks).toString('utf8'));
        res.writeHead(200);
        res.end('ok');
      });
      return;
    }
    if (p === '/__done') {
      res.writeHead(200);
      res.end('ok');
      resolveDone();
      return;
    }

    // Serve workspace files (e.g., /src/vendor/boss-3d-engine.min.js)
    const rel = decodeURIComponent(p).replace(/^\/+/, '');
    const full = path.resolve(ROOT, rel);
    if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const chromePath = findChrome();

  const useMetal = process.platform === 'darwin';
  const chromeArgs = [
    '--headless=new',
    '--no-sandbox',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--use-gl=angle',
    ...(useMetal
      ? ['--use-angle=metal']
      : ['--disable-gpu-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
    `--window-size=${Math.min(4096, outW)},${Math.min(2048, outH)}`,
    `http://127.0.0.1:${port}/__baker`,
  ];

  const chrome = spawn(chromePath, chromeArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderrTail = '';
  chrome.stderr.on('data', (d) => {
    stderrTail = (stderrTail + d.toString()).slice(-1500);
  });

  const timeoutMs = Math.max(120000, readyIds.length * 45000);
  const timer = setTimeout(() => {
    console.error('Timed out waiting for Headless Chrome panorama bake.\nChrome stderr:\n', stderrTail);
    chrome.kill('SIGKILL');
    server.close();
    process.exit(1);
  }, timeoutMs);

  await donePromise;
  clearTimeout(timer);
  chrome.kill('SIGTERM');
  server.close();

  // Stage 3: Encode 3 progressive WebP tiers (full 2048x1024, mid 1024x512, thumb 256x128)
  const bakedEntries = [];
  const uploadItems = [];

  for (const id of readyIds) {
    const pngBuf = rawPanos.get(id);
    const sceneData = scenesById.get(id);
    if (!pngBuf || pngBuf.length < 1024) {
      console.error(`[encode:err] Missing rendered panorama for ${id}`);
      continue;
    }

    const fullPath = path.join(panosDir, `${id}-full.webp`);
    const midPath = path.join(panosDir, `${id}-mid.webp`);
    const thumbPath = path.join(panosDir, `${id}-thumb.webp`);

    const [fullBuf, midBuf, thumbBuf] = await Promise.all([
      sharp(pngBuf).resize(outW, outH).webp({ quality: 86, effort: 4 }).toBuffer(),
      sharp(pngBuf).resize(outW >= 4096 ? 1536 : 1024, outW >= 4096 ? 768 : 512).webp({ quality: 82, effort: 4 }).toBuffer(),
      sharp(pngBuf).resize(256, 128).webp({ quality: 78, effort: 4 }).toBuffer(),
    ]);

    fs.writeFileSync(fullPath, fullBuf);
    fs.writeFileSync(midPath, midBuf);
    fs.writeFileSync(thumbPath, thumbBuf);

    uploadItems.push(
      { key: `streetview/panos-v2/${id}-full.webp`, file: fullPath },
      { key: `streetview/panos-v2/${id}-mid.webp`, file: midPath },
      { key: `streetview/panos-v2/${id}-thumb.webp`, file: thumbPath },
    );

    const vp = sceneData.vp;
    bakedEntries.push({
      id: vp.id,
      name: vp.name,
      zone: vp.zone,
      regionId: vp.regionId,
      mapDir: vp.mapDir,
      description: vp.description,
      worldX: vp.worldX,
      worldY: vp.worldY,
      groundZ: sceneData.groundZ,
      eyeZ: sceneData.eyeZ,
      heading: vp.heading,
      pitch: vp.pitch,
      atmosphere: vp.atmosphere,
      cascTile: sceneData.centerTile,
      cascTilesLoaded: sceneData.tiles.length,
      wmoCount: sceneData.wmoPlacements.length,
      wmoTriangles: sceneData.totalWmoTris,
      doodadCount: sceneData.m2Placements.length + sceneData.wmoDoodads.length,
      full: `${opts.baseUrl}/panos-v2/${id}-full.webp`,
      mid: `${opts.baseUrl}/panos-v2/${id}-mid.webp`,
      thumb: `${opts.baseUrl}/panos-v2/${id}-thumb.webp`,
      sizeBytes: {
        full: fullBuf.byteLength,
        mid: midBuf.byteLength,
        thumb: thumbBuf.byteLength,
      },
      links: [],
    });

    console.log(
      `[pano:ok] ${id.padEnd(26)} full=${(fullBuf.byteLength / 1024).toFixed(0).padStart(4)}KB ` +
      `mid=${(midBuf.byteLength / 1024).toFixed(0).padStart(3)}KB ` +
      `thumb=${(thumbBuf.byteLength / 1024).toFixed(0).padStart(2)}KB`,
    );
  }

  // Merge with existing manifest if running a partial region/limit update
  const manifestPath = path.join(opts.outDir, 'manifest.json');
  const byId = new Map();
  if (fs.existsSync(manifestPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      for (const item of prev.panoramas || []) byId.set(item.id, item);
    } catch { /* ignore */ }
  }
  for (const item of bakedEntries) byId.set(item.id, item);
  const allPanos = [...byId.values()];

  // Compute same-region compass links between nearby viewpoints
  for (const p of allPanos) {
    const peers = allPanos
      .filter((o) => o.regionId === p.regionId && o.id !== p.id)
      .map((o) => {
        const dEast = p.worldY - o.worldY;
        const dNorth = o.worldX - p.worldX;
        const dist = Math.hypot(dEast, dNorth);
        const bearing = ((Math.atan2(dEast, dNorth) * 180) / Math.PI + 360) % 360;
        return { id: o.id, name: o.name, bearing: Math.round(bearing), distanceYards: Math.round(dist) };
      })
      .sort((a, b) => a.distanceYards - b.distanceYards)
      .slice(0, 4);
    p.links = peers;
  }

  // Write per-region shards
  const byRegion = new Map();
  for (const p of allPanos) {
    if (!byRegion.has(p.regionId)) byRegion.set(p.regionId, []);
    byRegion.get(p.regionId).push(p);
  }

  const regionManifests = {};
  const shardFiles = [];
  for (const [regionId, list] of byRegion.entries()) {
    const shardPath = path.join(regionsDir, `${regionId}.json`);
    const shard = {
      version: 1,
      regionId,
      generatedAt: new Date().toISOString(),
      count: list.length,
      panoramas: list,
    };
    fs.writeFileSync(shardPath, JSON.stringify(shard, null, 2));
    regionManifests[regionId] = {
      count: list.length,
      url: `${opts.baseUrl}/regions/${regionId}.json`,
      ids: list.map((x) => x.id),
    };
    shardFiles.push({ key: `streetview/regions/${regionId}.json`, file: shardPath });
  }

  const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    source: 'Blizzard CASC ADT Terrain + BLP2 Ground Textures + Three.js 6-Face Cubemap',
    baseUrl: `${opts.baseUrl}/`,
    resolutions: {
      full: { width: 2048, height: 1024 },
      mid: { width: 1024, height: 512 },
      thumb: { width: 256, height: 128 },
    },
    count: allPanos.length,
    regions: regionManifests,
    panoramas: allPanos,
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`[streetview] Wrote ${manifestPath} (${allPanos.length} panos across ${byRegion.size} regions)`);

  // Stage 4: Upload to Cloudflare R2
  if (opts.upload && uploadItems.length > 0) {
    console.log(`[r2] Uploading ${uploadItems.length} WebP panos + ${shardFiles.length} shards + manifest.json to ${opts.bucket}...`);
    const q = [...uploadItems];
    let done = 0;
    const workers = Array.from({ length: 8 }, async () => {
      while (q.length > 0) {
        const item = q.shift();
        await uploadToR2(opts.bucket, item.key, item.file, 'image/webp', 'public, max-age=31536000, immutable');
        done++;
      }
    });
    await Promise.all(workers);

    for (const sh of shardFiles) {
      await uploadToR2(opts.bucket, sh.key, sh.file, 'application/json', 'public, max-age=300');
    }
    await uploadToR2(opts.bucket, 'streetview/manifest.json', manifestPath, 'application/json', 'public, max-age=300');
    console.log(`[r2:ok] Uploaded ${done} WebP files, ${shardFiles.length} region shards, and streetview/manifest.json`);
  }

  console.log(`[streetview] Total time: ${((Date.now() - tStart) / 1000).toFixed(1)}s`, getCASCStats());
  process.exit(0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error('[fatal]', err);
    process.exit(1);
  });
}
