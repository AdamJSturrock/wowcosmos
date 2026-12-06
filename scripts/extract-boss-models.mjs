#!/usr/bin/env node
/**
 * Headless WoW Boss & Showcase 3D Extraction, Optimization & Cloudflare R2 Pipeline (Phases 1-3).
 *
 * - Phase 1: Direct Blizzard Public TACT/CASC CDN (zero rate limits, 24x concurrent Range fetches)
 *   with seamless wago.tools fallback and persistent local disk cache.
 * - Phase 2: Humanoid bosses (ExtendedDisplayInfoID -> HD baked skins, capes, external SKID skeletons,
 *   shoulder/weapon bone attachments) + multi-creature raid council sub-models.
 * - Phase 3: M2 particle emitter extraction (`gltf.extras.m2Emitters`), curated splash framing for
 *   ~50 iconic raid bosses, and Character Saga Hero + Starship/Monument showcase models.
 *
 * Usage:
 *   node scripts/extract-boss-models.mjs --mode all --upload --write-manifest
 *   node scripts/extract-boss-models.mjs --mode flagships --upgrade --upload --write-manifest
 *   node scripts/extract-boss-models.mjs --mode raids --upload --write-manifest
 *   node scripts/extract-boss-models.mjs --mode dungeons --upload --write-manifest
 *   node scripts/extract-boss-models.mjs --mode showcase --upload
 *   node scripts/extract-boss-models.mjs --bosses 1636,95,1609 --force --upload --write-manifest
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { instanceCatalog } from '../src/instances-data.js';
import { initCASC, fetchCASC, getCASCStats } from './blizzard-casc-cdn.mjs';
import { convertBossM2ToGlb, convertWmoToGlb } from './wow-m2-to-glb.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

const CACHE_DIR = process.env.WOW_CASC_CACHE || '/tmp/wow-casc-cache';
const DB2_DIR = path.join(CACHE_DIR, 'db2');

const DB2_TABLES = [
  'JournalEncounterCreature',
  'CreatureDisplayInfo',
  'CreatureModelData',
  'CreatureDisplayInfoGeosetData',
  'AnimationData',
  // Phase 2 humanoid / equipment & Retail character customization tables
  'CreatureDisplayInfoExtra',
  'CreatureDisplayInfoOption',
  'ChrCustomizationOption',
  'ChrCustomizationElement',
  'ChrCustomizationGeoset',
  'ChrCustomizationMaterial',
  'ChrModel',
  'ChrRaceXChrModel',
  'ChrModelTextureLayer',
  'NpcModelItemSlotDisplayInfo',
  'ItemDisplayInfo',
  'ItemDisplayInfoMaterialRes',
  'ModelFileData',
  'ComponentModelFileData',
  'HelmetGeosetData',
  'TextureFileData',
];

// Phase 0 Flagship Showcase — 26 iconic raid & dungeon bosses across Classic through TWW
export const PHASE0_FLAGSHIP_BOSS_IDS = [
  // Icecrown Citadel (Wrath)
  1624, // Lord Marrowgar
  1625, // Lady Deathwhisper
  1629, // Festergut
  1630, // Rotface
  1631, // Professor Putricide
  1633, // Blood-Queen Lana'thel
  1635, // Sindragosa
  1636, // The Lich King

  // Classic Raids
  1528, // Ragnaros (Molten Core)
  1520, // Magmadar
  1524, // Baron Geddon
  1651, // Onyxia
  1536, // Nefarian
  1535, // Chromaggus
  1551, // C'Thun

  // Burning Crusade Raids
  1590, // Illidan Stormrage
  1596, // Kil'jaeden

  // Wrath & Cataclysm Raids
  1649, // Yogg-Saron
  1650, // Algalon the Observer
  198,  // Ragnaros (Firelands)

  // Modern Flagship Raids (Legion / Dragonflight / TWW)
  2031, // Argus the Unmaker
  2519, // Fyrakk the Blazing
  2602, // Queen Ansurek

  // Iconic Classic Dungeons
  368,  // Ghamoo-Ra (Blackfathom Deeps)
  444,  // Aku'mai (Blackfathom Deeps)
  91,   // Foe Reaper 5000 (Deadmines)
];

// Iconic Raid Council Encounters — extract ALL distinct council members (up to 9)
export const ICONIC_COUNCIL_BOSS_IDS = new Set([
  1549, // The Twin Emperors (AQ40)
  1589, // The Illidari Council (Black Temple)
  1594, // The Eredar Twins (Sunwell Plateau)
  1609, // The Four Horsemen (Naxxramas)
  1632, // Blood Prince Council (Icecrown Citadel)
  154,  // Conclave of Wind (Throne of the Four Winds)
  689,  // The Stone Guard (Mogu'shan Vaults)
  816,  // Council of Elders (Throne of Thunder)
  849,  // The Fallen Protectors (Siege of Orgrimmar)
  853,  // Paragons of the Klaxxi (Siege of Orgrimmar)
  1148, // Twin Ogron (Highmaul)
  1203, // The Iron Maidens (Blackrock Foundry)
  1432, // Hellfire High Council (Hellfire Citadel)
  1986, // The Coven of Shivarra (Antorus)
  2330, // Conclave of the Chosen (Battle of Dazar'alor)
  2426, // The Council of Blood (Castle Nathria)
  2460, // Prototype Pantheon (Sepulcher of the First Ones)
  2486, // The Primal Council (Vault of the Incarnates)
  2555, // Council of Dreams (Amirdrassil)
  2608, // The Silken Court (Nerub-ar Palace)
]);

// Synthetic Classic-only Raid Encounter IDs (removed Classic ZG & ZA raids not in Retail JournalEncounterCreature)
export const SYNTHETIC_CLASSIC_BOSS_CDI = {
  90001: 52595, // High Priestess Jeklik (Hir'eek Bat form)
  90002: 37788, // High Priest Venoxis
  90003: 47730, // High Priestess Mar'li
  90004: 37816, // Bloodlord Mandokir
  90005: 320,   // High Priest Thekal (Shirvallah Tiger form)
  90006: 37805, // High Priestess Arlokk (Bethekk Priestess)
  90007: 37789, // Jin'do the Hexxer
  90008: 15295, // Hakkar the Soulflayer (Classic hakkar.m2)
  90011: 21631, // Nalorakk
  90012: 21630, // Akil'zon
  90013: 21633, // Jan'alai
  90014: 21632, // Halazzi
  90015: 22332, // Hex Lord Malacrass
  90016: 21899, // Zul'jin (zuljin.m2)
};

// Phase 3 Curated Splash Framing & Studio Lighting for ~50 Iconic Raid Bosses
export const CURATED_FRAMING = {
  // Classic
  1528: { splashClip: 'Roar', splashTime: 0.45, cameraYaw: 0.12, cameraPitch: 0.14, zoomScale: 1.06, lighting: 'ember' },  // Ragnaros (MC)
  1530: { splashClip: 'Roar', splashTime: 0.40, cameraYaw: -0.22, cameraPitch: 0.10, zoomScale: 1.08, lighting: 'ember' }, // Vaelastrasz
  1536: { splashClip: 'Roar', splashTime: 0.80, cameraYaw: 0.24, cameraPitch: 0.12, zoomScale: 1.12, lighting: 'ember' },  // Nefarian (BWL)
  1535: { splashClip: 'Roar', splashTime: 0.42, cameraYaw: -0.18, cameraPitch: 0.08, zoomScale: 1.04, lighting: 'gold' },  // Chromaggus
  1542: { splashClip: 'Attack', splashTime: 0.45, cameraYaw: 0.15, cameraPitch: 0.10, zoomScale: 1.02, lighting: 'gold' }, // Ossirian
  1549: { splashClip: 'Cast', splashTime: 0.50, cameraYaw: 0.14, cameraPitch: 0.08, zoomScale: 1.00, lighting: 'void' },   // Twin Emperors
  1551: { splashClip: 'Attack', splashTime: 1.30, cameraYaw: 0.00, cameraPitch: 0.18, zoomScale: 1.10, lighting: 'void' }, // C'Thun
  1609: { splashClip: 'Ready', splashTime: 0.35, cameraYaw: 0.22, cameraPitch: 0.08, zoomScale: 1.02, lighting: 'frost' }, // Four Horsemen
  1613: { splashClip: 'Roar', splashTime: 0.44, cameraYaw: 0.14, cameraPitch: 0.12, zoomScale: 1.05, lighting: 'frost' },  // Thaddius
  1614: { splashClip: 'Roar', splashTime: 0.38, cameraYaw: -0.24, cameraPitch: 0.12, zoomScale: 1.14, lighting: 'frost' }, // Sapphiron
  1615: { splashClip: 'Cast', splashTime: 0.55, cameraYaw: 0.16, cameraPitch: 0.10, zoomScale: 1.02, lighting: 'frost' },  // Kel'Thuzad
  1651: { splashClip: 'Roar', splashTime: 0.24, cameraYaw: 0.26, cameraPitch: 0.12, zoomScale: 1.14, lighting: 'ember' },  // Onyxia
  90008: { splashClip: 'Roar', splashTime: 0.42, cameraYaw: 0.18, cameraPitch: 0.10, zoomScale: 1.05, lighting: 'fel' },   // Hakkar

  // Burning Crusade
  1565: { splashClip: 'Roar', splashTime: 0.45, cameraYaw: 0.15, cameraPitch: 0.12, zoomScale: 1.06, lighting: 'gold' },   // Gruul
  1566: { splashClip: 'Roar', splashTime: 0.45, cameraYaw: 0.18, cameraPitch: 0.10, zoomScale: 1.08, lighting: 'fel' },    // Magtheridon
  1572: { splashClip: 'Cast', splashTime: 0.50, cameraYaw: -0.16, cameraPitch: 0.08, zoomScale: 1.02, lighting: 'frost' }, // Lady Vashj
  1576: { splashClip: 'Cast', splashTime: 0.48, cameraYaw: 0.16, cameraPitch: 0.06, zoomScale: 1.00, lighting: 'ember' },  // Kael'thas
  1581: { splashClip: 'Roar', splashTime: 0.48, cameraYaw: 0.18, cameraPitch: 0.12, zoomScale: 1.05, lighting: 'fel' },    // Archimonde (Hyjal)
  1590: { splashClip: 'Roar', splashTime: 0.66, cameraYaw: 0.20, cameraPitch: 0.08, zoomScale: 1.04, lighting: 'fel' },    // Illidan Stormrage
  1596: { splashClip: 'Roar', splashTime: 0.57, cameraYaw: 0.10, cameraPitch: 0.14, zoomScale: 1.10, lighting: 'ember' },  // Kil'jaeden (Sunwell)

  // Wrath of the Lich King
  1617: { splashClip: 'Roar', splashTime: 0.40, cameraYaw: -0.24, cameraPitch: 0.12, zoomScale: 1.14, lighting: 'frost' }, // Malygos
  1649: { splashClip: 'Ready', splashTime: 1.20, cameraYaw: 0.08, cameraPitch: 0.18, zoomScale: 1.12, lighting: 'void' },  // Yogg-Saron
  1650: { splashClip: 'Roar', splashTime: 0.34, cameraYaw: 0.16, cameraPitch: 0.08, zoomScale: 1.02, lighting: 'frost' },  // Algalon
  1623: { splashClip: 'Attack', splashTime: 0.42, cameraYaw: -0.20, cameraPitch: 0.10, zoomScale: 1.06, lighting: 'frost' }, // Anub'arak
  1624: { splashClip: 'Roar', splashTime: 0.50, cameraYaw: 0.18, cameraPitch: 0.10, zoomScale: 1.04, lighting: 'frost' },  // Lord Marrowgar
  1633: { splashClip: 'Roar', splashTime: 0.42, cameraYaw: -0.16, cameraPitch: 0.08, zoomScale: 1.02, lighting: 'ember' }, // Blood-Queen Lana'thel
  1635: { splashClip: 'Roar', splashTime: 0.22, cameraYaw: 0.26, cameraPitch: 0.12, zoomScale: 1.16, lighting: 'frost' },  // Sindragosa
  1636: { splashClip: 'Roar', splashTime: 0.41, cameraYaw: 0.18, cameraPitch: 0.06, zoomScale: 0.98, lighting: 'frost' },  // The Lich King
  1652: { splashClip: 'Roar', splashTime: 0.38, cameraYaw: -0.24, cameraPitch: 0.12, zoomScale: 1.12, lighting: 'ember' }, // Halion

  // Cataclysm
  174:  { splashClip: 'Roar', splashTime: 0.45, cameraYaw: 0.24, cameraPitch: 0.12, zoomScale: 1.12, lighting: 'ember' },  // Nefarian's End
  167:  { splashClip: 'Cast', splashTime: 0.48, cameraYaw: 0.14, cameraPitch: 0.10, zoomScale: 1.04, lighting: 'void' },   // Cho'gall
  168:  { splashClip: 'Roar', splashTime: 0.42, cameraYaw: -0.22, cameraPitch: 0.12, zoomScale: 1.12, lighting: 'void' },  // Sinestra
  198:  { splashClip: 'Roar', splashTime: 0.42, cameraYaw: 0.14, cameraPitch: 0.14, zoomScale: 1.08, lighting: 'ember' },  // Ragnaros (Firelands)
  318:  { splashClip: 'Roar', splashTime: 0.42, cameraYaw: 0.26, cameraPitch: 0.14, zoomScale: 1.18, lighting: 'ember' },  // Spine of Deathwing
  333:  { splashClip: 'Roar', splashTime: 0.45, cameraYaw: 0.16, cameraPitch: 0.14, zoomScale: 1.12, lighting: 'ember' },  // Madness of Deathwing

  // Mists of Pandaria
  709:  { splashClip: 'Roar', splashTime: 0.45, cameraYaw: 0.14, cameraPitch: 0.12, zoomScale: 1.06, lighting: 'void' },   // Sha of Fear
  832:  { splashClip: 'Roar', splashTime: 0.44, cameraYaw: 0.18, cameraPitch: 0.08, zoomScale: 1.02, lighting: 'frost' },  // Lei Shen
  869:  { splashClip: 'Roar', splashTime: 0.46, cameraYaw: 0.18, cameraPitch: 0.06, zoomScale: 1.00, lighting: 'ember' },  // Garrosh Hellscream

  // Warlords of Draenor
  959:  { splashClip: 'Roar', splashTime: 0.44, cameraYaw: 0.18, cameraPitch: 0.08, zoomScale: 1.02, lighting: 'ember' },  // Blackhand
  1438: { splashClip: 'Roar', splashTime: 0.46, cameraYaw: 0.18, cameraPitch: 0.10, zoomScale: 1.04, lighting: 'fel' },    // Archimonde (HFC)

  // Legion
  1726: { splashClip: 'Roar', splashTime: 0.44, cameraYaw: 0.18, cameraPitch: 0.10, zoomScale: 1.06, lighting: 'ember' },  // Xavius
  1829: { splashClip: 'Roar', splashTime: 0.45, cameraYaw: 0.10, cameraPitch: 0.12, zoomScale: 1.08, lighting: 'fel' },    // Helya
  1737: { splashClip: 'Cast', splashTime: 0.50, cameraYaw: 0.16, cameraPitch: 0.06, zoomScale: 1.00, lighting: 'fel' },    // Gul'dan
  1898: { splashClip: 'Roar', splashTime: 0.48, cameraYaw: 0.16, cameraPitch: 0.10, zoomScale: 1.06, lighting: 'fel' },    // Kil'jaeden (ToS)
  2031: { splashClip: 'Roar', splashTime: 0.58, cameraYaw: 0.18, cameraPitch: 0.08, zoomScale: 1.02, lighting: 'frost' },  // Argus the Unmaker

  // Battle for Azeroth
  2343: { splashClip: 'Cast', splashTime: 0.50, cameraYaw: -0.16, cameraPitch: 0.06, zoomScale: 0.98, lighting: 'frost' }, // Lady Jaina Proudmoore
  2361: { splashClip: 'Cast', splashTime: 0.50, cameraYaw: 0.16, cameraPitch: 0.08, zoomScale: 1.04, lighting: 'void' },   // Queen Azshara
  2375: { splashClip: 'Roar', splashTime: 0.45, cameraYaw: 0.10, cameraPitch: 0.14, zoomScale: 1.12, lighting: 'void' },   // N'Zoth the Corruptor

  // Shadowlands
  2424: { splashClip: 'Roar', splashTime: 0.44, cameraYaw: 0.18, cameraPitch: 0.06, zoomScale: 1.00, lighting: 'ember' },  // Sire Denathrius
  2441: { splashClip: 'Ready', splashTime: 0.40, cameraYaw: 0.16, cameraPitch: 0.06, zoomScale: 0.98, lighting: 'void' },  // Sylvanas Windrunner
  2469: { splashClip: 'Ready', splashTime: 0.35, cameraYaw: 0.16, cameraPitch: 0.06, zoomScale: 0.98, lighting: 'frost' }, // Anduin Wrynn
  2464: { splashClip: 'Roar', splashTime: 0.46, cameraYaw: 0.16, cameraPitch: 0.08, zoomScale: 1.02, lighting: 'frost' },  // The Jailer

  // Dragonflight
  2499: { splashClip: 'Roar', splashTime: 0.45, cameraYaw: 0.24, cameraPitch: 0.12, zoomScale: 1.16, lighting: 'frost' },  // Raszageth
  2520: { splashClip: 'Cast', splashTime: 0.48, cameraYaw: 0.16, cameraPitch: 0.08, zoomScale: 1.04, lighting: 'void' },   // Sarkareth
  2519: { splashClip: 'Roar', splashTime: 2.80, cameraYaw: 0.22, cameraPitch: 0.10, zoomScale: 1.14, lighting: 'ember' },  // Fyrakk the Blazing

  // The War Within
  2602: { splashClip: 'Roar', splashTime: 0.34, cameraYaw: 0.18, cameraPitch: 0.10, zoomScale: 1.06, lighting: 'void' },   // Queen Ansurek
  2646: { splashClip: 'Roar', splashTime: 0.44, cameraYaw: 0.18, cameraPitch: 0.08, zoomScale: 1.04, lighting: 'gold' },   // Chrome King Gallywix
  2691: { splashClip: 'Roar', splashTime: 0.48, cameraYaw: 0.12, cameraPitch: 0.12, zoomScale: 1.10, lighting: 'void' },   // Dimensius, the All-Devouring
};

// Verified Signature Weapons for unarmed flagship bosses (never double-attached onto baked weapons)
// All M2 & BLP FileDataIDs verified against community-listfile.csv + Blizzard CASC + hand attachment bones.
export const SIGNATURE_BOSS_WEAPONS = {
  1636: [{ attachmentId: 1, modelFid: 340549, textureFid: 0, label: 'Frostmourne' }], // The Lich King
  2469: [{ attachmentId: 1, modelFid: 3607377, textureFid: 3607739, label: 'Kingsmourne' }], // Anduin Wrynn (Mawsworn)
  1590: [ // Illidan Stormrage (Legion) — Twin Warglaives of Azzinoth
    { attachmentId: 1, modelFid: 145562, textureFid: 145561, label: 'WarglaiveRight' },
    { attachmentId: 2, modelFid: 145564, textureFid: 145561, label: 'WarglaiveLeft' },
  ],
  198:  [{ attachmentId: 1, modelFid: 515208, textureFid: 515207, label: 'Sulfuras' }], // Ragnaros (Firelands; hand bone scale=30)
  869:  [{ attachmentId: 1, modelFid: 1063015, textureFid: 1063026, label: 'Gorehowl' }], // Garrosh Hellscream
  323:  [{ attachmentId: 2, modelFid: 1245872, textureFid: 1245878, label: 'SylvanasBow' }], // Sylvanas (Warchief)
  2441: [{ attachmentId: 2, modelFid: 3597252, textureFid: 0, label: 'RaeShalare' }], // Sylvanas (Mawsworn)
  285:  [{ attachmentId: 1, modelFid: 1247608, textureFid: 1247614, label: 'StaffOfAntonidas' }], // Jaina (Kirin Tor)
  2343: [{ attachmentId: 1, modelFid: 1717765, textureFid: 0, label: 'JainaStaff' }], // Lady Jaina Proudmoore (Lord Admiral)
  1624: [{ attachmentId: 1, modelFid: 309981, textureFid: 309982, label: 'Bryntroll', scale: 2.2 }], // Lord Marrowgar
  1628: [{ attachmentId: 1, modelFid: 1779319, textureFid: 1779947, label: 'SaurfangAxe' }], // Deathbringer Saurfang
  2031: [{ attachmentId: 1, modelFid: 1689887, textureFid: 1692613, label: 'ScytheOfTheUnmaker' }], // Argus the Unmaker (hand bone scale=4.5)
  2424: [{ attachmentId: 1, modelFid: 3307325, textureFid: 0, label: 'Remornia' }], // Sire Denathrius
  2464: [{ attachmentId: 1, modelFid: 3950333, textureFid: 0, label: 'GavelOfTheFirstArbiter', scale: 5.5 }], // The Jailer
};

// Height calibration version marker stamped on calibrated manifest entries (`hv: 2`).
// Combines WoW DB2 CreatureDisplayInfo.CreatureModelScale * CreatureModelData.ModelScale
// with canonical world-scale overrides for miniature/pet/skybox prop M2s.
export const HEIGHT_CALIBRATION_VERSION = 2;

// Bosses whose JournalEncounterCreature CreatureDisplayInfo scale is miniature/unscaled
// relative to their actual in-game encounter scale (server-side CreatureTemplate scale).
export const BOSS_HEIGHT_OVERRIDES = {
  110: 10.5,  // Corborus (Stonecore giant crystal worm; CDI scale=0.30 shrinks coiled mesh to 0.57m)
  2347: 12.0, // Blackwater Behemoth (Eternal Palace deep-sea leviathan; CDI scale=1 on compact base M2)
  2463: 16.0, // Halondrus the Reclaimer (Sepulcher colossal mechanical crab; CDI scale=1 on 2.1m base M2)
};

// Phase 3 Iconic Showcase Catalog (Character Saga Heroes, Era Variants, Starships / Sky Vessels & Monuments)
export const SHOWCASE_SPECS = [
  // Existing Canonical Character Saga Heroes (preserved for backward compatibility)
  { slug: 'arthas-menethil', aliases: [], name: 'Arthas Menethil (The Lich King)', category: 'hero', bossIdAlias: 1636, lighting: 'frost' },
  { slug: 'illidan-stormrage', aliases: [], name: 'Illidan Stormrage', category: 'hero', bossIdAlias: 1590, lighting: 'fel' },
  { slug: 'sylvanas-windrunner', aliases: [], name: 'Sylvanas Windrunner', category: 'hero', bossIdAlias: 2441, lighting: 'void' },
  { slug: 'anduin-wrynn', aliases: [], name: 'Anduin Wrynn', category: 'hero', bossIdAlias: 2469, lighting: 'frost' },
  { slug: 'jaina-proudmoore', aliases: [], name: 'Lady Jaina Proudmoore', category: 'hero', bossIdAlias: 2343, lighting: 'frost' },
  { slug: 'queen-azshara', aliases: [], name: 'Queen Azshara', category: 'hero', bossIdAlias: 2361, lighting: 'void' },
  { slug: 'garrosh-hellscream', aliases: ['garrosh'], name: 'Garrosh Hellscream', category: 'hero', bossIdAlias: 869, lighting: 'ember' },
  { slug: 'guldan', aliases: ['gul-dan'], name: "Gul'dan", category: 'hero', bossIdAlias: 1737, lighting: 'fel' },
  { slug: 'kaelthas-sunstrider', aliases: [], name: "Kael'thas Sunstrider", category: 'hero', bossIdAlias: 1576, lighting: 'ember' },
  { slug: 'deathwing-earth-warder', aliases: [], name: 'Deathwing, the Destroyer', category: 'hero', bossIdAlias: 333, lighting: 'ember' },

  // Existing Dedicated Non-Boss Hero Extractions (-> showcase/<slug>.glb)
  { slug: 'thrall', aliases: [], name: 'Thrall, Son of Durotan', category: 'hero', m2FileDataId: 3952870, textureVariations: [3952946, 3952943, 0, 0], attachments: [{ attachmentId: 1, modelFid: 2887299, textureFid: 2887301, label: 'FrostwolfAxe' }], lighting: 'gold' },
  { slug: 'khadgar', aliases: [], name: 'Archmage Khadgar', category: 'hero', m2FileDataId: 1024776, textureVariations: [], attachments: [{ attachmentId: 1, modelFid: 147581, textureFid: 147580, label: 'Atiesh' }], lighting: 'frost' },
  { slug: 'medivh', aliases: [], name: 'Medivh, The Last Guardian', category: 'hero', m2FileDataId: 1498858, textureVariations: [], attachments: [{ attachmentId: 1, modelFid: 147581, textureFid: 147580, label: 'Atiesh' }], lighting: 'void' },
  { slug: 'alexstrasza', aliases: ['alexstrasza-the-life-binder'], name: 'Alexstrasza the Life-Binder', category: 'hero', m2FileDataId: 4218362, cdiId: 28227, textureVariations: [4218775, 4218770, 4218774, 0], lighting: 'ember' },
  { slug: 'alexstrasza-dragon', aliases: [], name: 'Alexstrasza (Aspect Form)', category: 'hero', m2FileDataId: 4495214, cdiId: 92146, textureVariations: [], lighting: 'ember' },
  { slug: 'xalatath', aliases: [], name: "Xal'atath, Harbinger of the Void", category: 'hero', m2FileDataId: 5159886, textureVariations: [], lighting: 'void' },
  { slug: 'varian', aliases: ['varian-wrynn'], name: 'King Varian Wrynn', category: 'hero', m2FileDataId: 1466423, textureVariations: [], attachments: [{ attachmentId: 1, modelFid: 1994489, textureFid: 1992574, label: 'Shalamayne' }], lighting: 'gold' },
  { slug: 'tyrande', aliases: ['tyrande-whisperwind'], name: 'Tyrande Whisperwind', category: 'hero', m2FileDataId: 4198151, textureVariations: [4198229, 4198231, 0, 0], attachments: [{ attachmentId: 1, modelFid: 2267316, textureFid: 0, label: 'MoonGlaiveRight' }, { attachmentId: 2, modelFid: 2267316, textureFid: 0, label: 'MoonGlaiveLeft' }], lighting: 'frost' },
  { slug: 'malfurion', aliases: ['malfurion-stormrage'], name: 'Malfurion Stormrage', category: 'hero', m2FileDataId: 1249799, textureVariations: [], lighting: 'fel' },
  { slug: 'magni-bronzebeard', aliases: [], name: 'Magni Bronzebeard', category: 'hero', m2FileDataId: 5353632, textureVariations: [], lighting: 'gold' },

  // -------------------------------------------------------------------------
  // Era-Variant Character Models (Audio Tours & Cinematic Mode)
  // -------------------------------------------------------------------------

  // 1. Arthas Menethil
  {
    slug: 'arthas-paladin',
    aliases: [],
    name: 'Prince Arthas Menethil (Paladin)',
    category: 'hero',
    m2FileDataId: 122965, // creature/arthas/arthas.m2
    cdiId: 24949,
    textureVariations: [122966, 122967, 0, 0],
    attachments: [{ attachmentId: 1, modelFid: 146907, textureFid: 146908, label: 'LightsVengeance' }],
    lighting: 'gold',
  },
  {
    slug: 'arthas-death-knight',
    aliases: [],
    name: 'Arthas Menethil (Death Knight)',
    category: 'hero',
    m2FileDataId: 122971, // creature/arthasundead/arthasundead.m2
    cdiId: 27545,
    textureVariations: [],
    attachments: [{ attachmentId: 1, modelFid: 340549, textureFid: 0, label: 'Frostmourne' }],
    lighting: 'frost',
  },
  {
    slug: 'arthas-lich-king',
    aliases: ['arthas', 'lich-king'],
    name: 'Arthas Menethil (The Lich King)',
    category: 'hero',
    bossIdAlias: 1636, // bosses/1636.glb (creature/arthaslichking/arthaslichking_unarmed.m2)
    lighting: 'frost',
  },

  // 2. Anduin Wrynn
  {
    slug: 'anduin-boy-king',
    aliases: [],
    name: 'Prince Anduin Wrynn',
    category: 'hero',
    m2FileDataId: 353670, // creature/anduin/anduin.m2
    cdiId: 31201,
    textureVariations: [353669, 0, 0, 0],
    lighting: 'gold',
  },
  {
    slug: 'anduin-high-king',
    aliases: ['anduin'],
    name: 'High King Anduin Wrynn',
    category: 'hero',
    m2FileDataId: 1811548, // creature/anduin3/anduin3.m2
    cdiId: 82047,
    textureVariations: [],
    geosetOverrides: { 1: 1 },
    attachments: [{ attachmentId: 1, modelFid: 1994489, textureFid: 1992574, label: 'Shalamayne' }],
    lighting: 'gold',
  },
  {
    slug: 'anduin-domination',
    aliases: [],
    name: 'Anduin Wrynn (Mawsworn)',
    category: 'hero',
    bossIdAlias: 2469, // bosses/2469.glb (creature/anduinshadowlands/anduinshadowlands.m2)
    lighting: 'frost',
  },
  {
    slug: 'anduin-tww',
    aliases: [],
    name: 'Anduin Wrynn (The War Within)',
    category: 'hero',
    m2FileDataId: 5376513, // creature/anduin4/anduin4.m2
    cdiId: 115995,
    textureVariations: [],
    attachments: [{ attachmentId: 1, modelFid: 1994489, textureFid: 1992574, label: 'Shalamayne' }],
    lighting: 'gold',
  },

  // 3. Jaina Proudmoore
  {
    slug: 'jaina-young',
    aliases: [],
    name: 'Jaina Proudmoore (Kirin Tor)',
    category: 'hero',
    bossIdAlias: 285, // bosses/285.glb (creature/jaina/jaina.m2)
    lighting: 'frost',
  },
  {
    slug: 'jaina-archmage',
    aliases: [],
    name: 'Archmage Jaina Proudmoore',
    category: 'hero',
    m2FileDataId: 646095, // creature/jaina/jaina2.m2
    cdiId: 47713,
    textureVariations: [],
    attachments: [{ attachmentId: 1, modelFid: 1247608, textureFid: 1247614, label: 'StaffOfAntonidas' }],
    lighting: 'frost',
  },
  {
    slug: 'jaina-lord-admiral',
    aliases: ['jaina'],
    name: 'Lord Admiral Jaina Proudmoore',
    category: 'hero',
    bossIdAlias: 2343, // bosses/2343.glb (creature/jaina3/jaina3.m2)
    lighting: 'frost',
  },

  // 4. Sylvanas Windrunner
  {
    slug: 'sylvanas-ranger-general',
    aliases: [],
    name: 'Sylvanas Windrunner (Ranger-General)',
    category: 'hero',
    m2FileDataId: 4201178, // creature/sylvanasshadowlands2/sylvanasshadowlands2.m2 (Restored blue-eyed Ranger-General soul)
    cdiId: 102133,
    textureVariations: [4201258, 4201260, 4216970, 0],
    attachments: [{ attachmentId: 2, modelFid: 1245872, textureFid: 1245878, label: 'SylvanasBow' }],
    lighting: 'frost',
  },
  {
    slug: 'sylvanas-banshee-queen',
    aliases: [],
    name: 'Lady Sylvanas Windrunner (Banshee Queen)',
    category: 'hero',
    m2FileDataId: 234701, // creature/ladysylvanaswindrunner/ladysylvanaswindrunner.m2
    textureVariations: [],
    attachments: [{ attachmentId: 2, modelFid: 1245872, textureFid: 1245878, label: 'SylvanasBow' }],
    lighting: 'void',
  },
  {
    slug: 'sylvanas-warchief',
    aliases: ['sylvanas'],
    name: 'Warchief Sylvanas Windrunner',
    category: 'hero',
    bossIdAlias: 323, // bosses/323.glb (creature/sylvanas/sylvanas.m2)
    lighting: 'void',
  },
  {
    slug: 'sylvanas-mawsworn',
    aliases: [],
    name: 'Sylvanas Windrunner (Mawsworn)',
    category: 'hero',
    bossIdAlias: 2441, // bosses/2441.glb (creature/sylvanasshadowlands/sylvanasshadowlands.m2)
    lighting: 'void',
  },
  {
    slug: 'sylvanas-restored',
    aliases: [],
    name: 'Sylvanas Windrunner (Maw Penance)',
    category: 'hero',
    m2FileDataId: 4214530, // creature/sylvanasshadowlands3/sylvanasshadowlands3.m2
    cdiId: 102134,
    textureVariations: [4214544, 4214559, 4214562, 0],
    attachments: [{ attachmentId: 2, modelFid: 4214532, textureFid: 0, label: 'SylvanasBow' }],
    lighting: 'frost',
  },

  // 5. Thrall
  {
    slug: 'thrall-warchief',
    aliases: [],
    name: 'Warchief Thrall (Doomplate)',
    category: 'hero',
    m2FileDataId: 962097, // creature/thralldoomplate/thralldoomplate.m2
    cdiId: 53057,
    textureVariations: [],
    attachments: [{ attachmentId: 1, modelFid: 953089, textureFid: 953088, label: 'Doomhammer' }],
    lighting: 'ember',
  },
  {
    slug: 'thrall-world-shaman',
    aliases: [],
    name: 'Thrall (World-Shaman)',
    category: 'hero',
    m2FileDataId: 447138, // creature/shaman_thrall/shaman_thrall.m2
    cdiId: 35571,
    textureVariations: [],
    attachments: [{ attachmentId: 1, modelFid: 953089, textureFid: 953088, label: 'Doomhammer' }],
    lighting: 'gold',
  },
  {
    slug: 'thrall-modern',
    aliases: ['thrall-son-of-frostwolf'],
    name: 'Thrall, Son of Durotan',
    category: 'hero',
    showcaseSlugAlias: 'thrall', // showcase/thrall.glb (creature/thrallshadowlands/thrallshadowlands.m2)
    lighting: 'gold',
  },

  // 6. Illidan Stormrage
  {
    slug: 'illidan-kaldorei',
    aliases: [],
    name: 'Illidan Stormrage (Kaldorei Sorcerer)',
    category: 'hero',
    m2FileDataId: 532924, // creature/illidan_past/illidan_past.m2
    cdiId: 39183,
    textureVariations: [532923, 0, 0, 0],
    lighting: 'void',
  },
  {
    slug: 'illidan-tbc',
    aliases: ['illidan'],
    name: 'Illidan Stormrage (Black Temple)',
    category: 'hero',
    m2FileDataId: 124612, // creature/illidan/illidan.m2 (original TBC Black Temple model)
    heightScale: 1.5, // Matches Black Temple encounter CDI scale (bossId 1590)
    textureVariations: [124611, 124616, 0, 0],
    attachments: [
      { attachmentId: 1, modelFid: 145562, textureFid: 145561, label: 'WarglaiveRight' },
      { attachmentId: 2, modelFid: 145564, textureFid: 145561, label: 'WarglaiveLeft' },
    ],
    lighting: 'fel',
  },
  {
    slug: 'illidan-legion',
    aliases: [],
    name: 'Illidan Stormrage (Legion)',
    category: 'hero',
    bossIdAlias: 1590, // bosses/1590.glb (creature/illidan2/illidan2.m2)
    lighting: 'fel',
  },

  // 7. Medivh
  {
    slug: 'medivh-classic',
    aliases: [],
    name: 'Medivh (Classic Guardian)',
    category: 'hero',
    m2FileDataId: 124890, // creature/medivh/medivh.m2
    textureVariations: [],
    attachments: [{ attachmentId: 1, modelFid: 147581, textureFid: 147580, label: 'Atiesh' }],
    lighting: 'void',
  },
  {
    slug: 'medivh-legion',
    aliases: ['medivh-last-guardian'],
    name: 'Medivh, The Last Guardian (Karazhan)',
    category: 'hero',
    showcaseSlugAlias: 'medivh', // showcase/medivh.glb (creature/medivh2/medivh2.m2)
    lighting: 'void',
  },
  {
    slug: 'medivh-raven',
    aliases: ['medivh-prophet', 'stormcrow'],
    name: 'Medivh (The Prophet Raven)',
    category: 'hero',
    m2FileDataId: 1255609, // creature/raven2/raven2.m2
    cdiId: 32546,
    textureVariations: [1257948, 0, 0, 0],
    lighting: 'void',
  },

  // 8. Kael'thas Sunstrider
  {
    slug: 'kaelthas-tempest-keep',
    aliases: ['kaelthas'],
    name: "Kael'thas Sunstrider (Tempest Keep)",
    category: 'hero',
    bossIdAlias: 1576, // bosses/1576.glb (creature/kaelthas/kaelthas.m2)
    lighting: 'ember',
  },
  {
    slug: 'kaelthas-fel',
    aliases: [],
    name: "Kael'thas Sunstrider (Magisters' Terrace)",
    category: 'hero',
    bossIdAlias: 533, // bosses/533.glb (creature/kaelthas_broken/kaelthasbroken.m2)
    lighting: 'fel',
  },
  {
    slug: 'kaelthas-revendreth',
    aliases: [],
    name: "Kael'thas Sunstrider (Revendreth)",
    category: 'hero',
    bossIdAlias: 2422,
    bossSubIndex: 1, // bosses/2422-1.glb (creature/kaelthasshadowlands/kaelthasshadowlands.m2)
    lighting: 'ember',
  },

  // 9. Queen Azshara
  {
    slug: 'azshara-highborne',
    aliases: [],
    name: 'Queen Azshara (Highborne Empress)',
    category: 'hero',
    bossIdAlias: 291, // bosses/291.glb (creature/azshara/azshara.m2)
    lighting: 'void',
  },
  {
    slug: 'azshara-naga',
    aliases: ['azshara'],
    name: 'Queen Azshara (Empress of Nazjatar)',
    category: 'hero',
    bossIdAlias: 2361, // bosses/2361.glb (creature/azsharanaga/azsharanaga.m2)
    lighting: 'void',
  },

  // 10. Deathwing / Neltharion
  {
    slug: 'deathwing-neltharion',
    aliases: ['neltharion'],
    name: 'Neltharion, the Earth-Warder',
    category: 'hero',
    bossIdAlias: 2523, // bosses/2523.glb (creature/neltharion/neltharion.m2)
    lighting: 'ember',
  },
  {
    slug: 'deathwing-cataclysm',
    aliases: ['deathwing'],
    name: 'Deathwing, the Worldbreaker',
    category: 'hero',
    bossIdAlias: 318, // bosses/318.glb (creature/deathwing/deathwing.m2)
    lighting: 'ember',
  },
  {
    slug: 'deathwing-madness',
    aliases: [],
    name: 'Deathwing (Madness of the Destroyer)',
    category: 'hero',
    bossIdAlias: 333, // bosses/333.glb (creature/deathwingcorrupted/smalldeathwingcorrupted.m2)
    lighting: 'ember',
  },

  // 11. Bronzebeards
  {
    slug: 'magni-king',
    aliases: [],
    name: 'King Magni Bronzebeard',
    category: 'hero',
    m2FileDataId: 5794850, // creature/magnibronzebeard/magnibronzebeard.m2 (Restored flesh Magni)
    cdiId: 120317,
    textureVariations: [],
    lighting: 'gold',
  },
  {
    slug: 'magni-diamond',
    aliases: ['magni', 'bronzebeard-legacy'],
    name: 'Magni Bronzebeard (Speaker of Azeroth)',
    category: 'hero',
    showcaseSlugAlias: 'magni-bronzebeard', // showcase/magni-bronzebeard.glb (creature/magnibronzebeard3/magnibronzebeard3.m2)
    lighting: 'frost',
  },
  {
    slug: 'muradin',
    aliases: ['muradin-bronzebeard'],
    name: 'Muradin Bronzebeard',
    category: 'hero',
    bossIdAlias: 1627, // bosses/1627.glb (CDI 30508 dwarfmale_hd.m2)
    lighting: 'frost',
  },
  {
    slug: 'brann',
    aliases: ['brann-bronzebeard'],
    name: 'Brann Bronzebeard',
    category: 'hero',
    bossIdAlias: 606, // bosses/606.glb (CDI 26353 dwarfmale_hd.m2)
    lighting: 'gold',
  },

  // 12. Xal'atath
  {
    slug: 'xalatath-blade',
    aliases: [],
    name: "Xal'atath, Blade of the Black Empire",
    category: 'weapon',
    m2FileDataId: 1129649, // item/objectcomponents/weapon/knife_1h_artifactcthun_d_01.m2
    textureVariations: [1129651, 0, 0, 0], // knife_1h_artifactcthun_d_01purple.blp
    uprightWeapon: true,
    lighting: 'void',
    backdrop: 'nyalotha',
  },
  {
    slug: 'xalatath-harbinger',
    aliases: [],
    name: "Xal'atath, Harbinger of the Void",
    category: 'hero',
    showcaseSlugAlias: 'xalatath', // showcase/xalatath.glb (creature/xalatath/xalatath.m2)
    lighting: 'void',
  },

  // 13. Khadgar
  {
    slug: 'khadgar-archmage',
    aliases: ['archmage-khadgar'],
    name: 'Archmage Khadgar',
    category: 'hero',
    showcaseSlugAlias: 'khadgar', // showcase/khadgar.glb (creature/khadgar2/khadgar2.m2)
    lighting: 'frost',
  },

  // Iconic Cosmic Starships & Monuments (-> showcase/<slug>.glb)
  { slug: 'the-vindicaar', aliases: ['vindicaar'], name: 'The Vindicaar', category: 'starship', m2FileDataId: 1694141, textureVariations: [], lighting: 'gold', backdrop: 'argus' },
  { slug: 'the-xenedar', aliases: ['xenedar'], name: 'The Xenedar', category: 'starship', m2FileDataId: 1695541, textureVariations: [], lighting: 'gold', backdrop: 'argus' },
  { slug: 'the-exodar', aliases: ['exodar'], name: 'The Exodar', category: 'starship', m2FileDataId: 7288557, heightOverride: 210, textureVariations: [], lighting: 'void', backdrop: 'twisting-nether' },
  { slug: 'the-genedar', aliases: ['genedar', 'oshugun'], name: "The Genedar (Oshu'gun)", category: 'starship', m2FileDataId: 1031552, heightOverride: 280, textureVariations: [], lighting: 'gold', backdrop: 'dark-portal' }, // world/expansion05/doodads/draenei/6dr_draenei_oshugun_hologram.m2
  { slug: 'tempest-keep', aliases: ['the-eye'], name: 'Tempest Keep', category: 'starship', wmoFileDataId: 112100, lighting: 'void', backdrop: 'tempest-keep' }, // world/wmo/dungeon/ol_tempestkeep/tk_exterior.wmo
  { slug: 'the-fel-hammer', aliases: ['fel-hammer'], name: 'The Fel Hammer', category: 'starship', m2FileDataId: 1684893, heightOverride: 160, textureVariations: [], skipSubmeshes: [0], lighting: 'fel', backdrop: 'twisting-nether' },
  { slug: 'dalaran', aliases: ['dalaran-floating-city'], name: 'Dalaran (Violet Spire)', category: 'monument', wmoFileDataId: 1543594, lighting: 'void', backdrop: 'dalaran' }, // world/wmo/brokenisles/kirintor/7kt_kirintor_tower01_complete.wmo
  { slug: 'dark-portal', aliases: ['the-dark-portal'], name: 'The Dark Portal', category: 'monument', m2FileDataId: 7476464, heightOverride: 65, textureVariations: [], lighting: 'fel', backdrop: 'dark-portal' },

  // -------------------------------------------------------------------------
  // Expanded Phase 4 Catalog: Legendary Weapons (category: 'weapon')
  // -------------------------------------------------------------------------
  { slug: 'frostmourne', aliases: ['runeblade-frostmourne'], name: 'Frostmourne, Runeblade of the Lich King', category: 'weapon', m2FileDataId: 340549, textureVariations: [], uprightWeapon: true, lighting: 'frost', backdrop: 'icecrown' },
  { slug: 'ashbringer', aliases: ['the-ashbringer'], name: 'The Ashbringer', category: 'weapon', m2FileDataId: 1109477, textureVariations: [1109488, 0, 0, 0], uprightWeapon: true, lighting: 'gold', backdrop: 'stormwind' },
  { slug: 'corrupted-ashbringer', aliases: [], name: 'Corrupted Ashbringer', category: 'weapon', m2FileDataId: 148238, textureVariations: [148237, 0, 0, 0], uprightWeapon: true, lighting: 'void', backdrop: 'naxxramas' },
  { slug: 'doomhammer', aliases: ['the-doomhammer'], name: 'Doomhammer', category: 'weapon', m2FileDataId: 953089, textureVariations: [953088, 0, 0, 0], uprightWeapon: true, lighting: 'ember', backdrop: 'orgrimmar' },
  { slug: 'gorehowl', aliases: [], name: 'Gorehowl', category: 'weapon', m2FileDataId: 1063015, textureVariations: [1063026, 0, 0, 0], uprightWeapon: true, lighting: 'ember', backdrop: 'orgrimmar' },
  { slug: 'shalamayne', aliases: [], name: 'Shalamayne', category: 'weapon', m2FileDataId: 1994489, textureVariations: [1992574, 0, 0, 0], uprightWeapon: true, lighting: 'gold', backdrop: 'stormwind' },
  { slug: 'kingsmourne', aliases: [], name: 'Kingsmourne', category: 'weapon', m2FileDataId: 3607377, textureVariations: [3607739, 0, 0, 0], uprightWeapon: true, lighting: 'frost', backdrop: 'maw' },
  { slug: 'atiesh', aliases: ['atiesh-greatstaff'], name: 'Atiesh, Greatstaff of the Guardian', category: 'weapon', m2FileDataId: 147581, textureVariations: [147580, 0, 0, 0], uprightWeapon: true, lighting: 'void', backdrop: 'karazhan' },
  { slug: 'sulfuras', aliases: ['hand-of-ragnaros'], name: 'Sulfuras, Hand of Ragnaros', category: 'weapon', m2FileDataId: 515208, textureVariations: [515207, 0, 0, 0], uprightWeapon: true, lighting: 'ember', backdrop: 'molten-core' },
  { slug: 'thunderfury', aliases: ['windseeker'], name: 'Thunderfury, Blessed Blade of the Windseeker', category: 'weapon', m2FileDataId: 1346444, textureVariations: [1324435, 6245879, 1324436, 1324437, 1795287], uprightWeapon: true, lighting: 'frost', backdrop: 'molten-core' },
  { slug: 'warglaives-of-azzinoth', aliases: ['warglaive-of-azzinoth', 'azzinoth'], name: 'Warglaive of Azzinoth', category: 'weapon', m2FileDataId: 145562, textureVariations: [145561, 0, 0, 0], uprightWeapon: true, lighting: 'fel', backdrop: 'black-temple' },
  { slug: 'felomelorn', aliases: ['felo-melorn'], name: "Felo'melorn", category: 'weapon', m2FileDataId: 1118650, textureVariations: [1118649, 0, 0, 0], uprightWeapon: true, lighting: 'ember', backdrop: 'silvermoon' },
  { slug: 'scythe-of-elune', aliases: [], name: 'Scythe of Elune', category: 'weapon', m2FileDataId: 1248964, textureVariations: [1248966, 0, 0, 0], uprightWeapon: true, lighting: 'frost', backdrop: 'emerald-dream' },
  { slug: 'fyralath', aliases: ['fyralath-the-dreamrender'], name: "Fyr'alath the Dreamrender", category: 'weapon', m2FileDataId: 5200910, textureVariations: [5205712, 0, 0, 0], uprightWeapon: true, lighting: 'ember', backdrop: 'emerald-dream' },

  // -------------------------------------------------------------------------
  // Expanded Phase 4 Catalog: Iconic Lore Heroes, Dragon Aspects & Cosmic Figures
  // -------------------------------------------------------------------------
  { slug: 'nozdormu-visage', aliases: ['nozdormu'], name: 'Nozdormu (Visage)', category: 'hero', m2FileDataId: 4218967, cdiId: 38754, textureVariations: [4220340, 0, 0, 0], lighting: 'gold', backdrop: 'dragon-isles' },
  { slug: 'nozdormu-dragon', aliases: [], name: 'Nozdormu (Aspect of Time)', category: 'hero', m2FileDataId: 4498270, cdiId: 105959, textureVariations: [], lighting: 'gold', backdrop: 'dragon-isles' },
  { slug: 'ysera-visage', aliases: ['ysera'], name: 'Ysera (Visage)', category: 'hero', m2FileDataId: 3483612, cdiId: 96928, textureVariations: [3484402, 3484398, 0, 0], lighting: 'frost', backdrop: 'emerald-dream' },
  { slug: 'ysera-dragon', aliases: [], name: 'Ysera (Aspect of Dreams)', category: 'hero', m2FileDataId: 3483610, cdiId: 95442, textureVariations: [3483620, 3483614, 0, 0], lighting: 'frost', backdrop: 'emerald-dream' },
  { slug: 'kalecgos', aliases: ['kalecgos-aspect'], name: 'Kalecgos (Aspect of Magic)', category: 'hero', m2FileDataId: 4238520, cdiId: 43582, textureVariations: [4238558, 4238559, 0, 0], lighting: 'frost', backdrop: 'dragon-isles' },
  { slug: 'wrathion', aliases: ['black-prince'], name: 'Wrathion, The Black Prince', category: 'hero', m2FileDataId: 3055446, cdiId: 93216, textureVariations: [3055591, 3055593, 0, 0], lighting: 'ember', backdrop: 'dragon-isles' },
  { slug: 'bolvar-lich-king', aliases: ['bolvar', 'bolvar-fordragon'], name: 'Bolvar Fordragon (Jailer of the Damned)', category: 'hero', m2FileDataId: 3256097, cdiId: 95194, textureVariations: [], lighting: 'ember', backdrop: 'icecrown' },
  { slug: 'uther-paladin', aliases: ['uther', 'uther-the-lightbringer'], name: 'Uther the Lightbringer', category: 'hero', m2FileDataId: 4059402, cdiId: 101125, textureVariations: [4059827, 0, 0, 0], lighting: 'gold', backdrop: 'stormwind' },
  { slug: 'uther-kyrian', aliases: [], name: 'Uther (Ascended Kyrian)', category: 'hero', m2FileDataId: 3136469, cdiId: 94123, textureVariations: [3148990, 3148989, 3148991, 0], lighting: 'frost', backdrop: 'sepulcher' },
  { slug: 'genn-greymane', aliases: ['greymane'], name: 'Genn Greymane, King of Gilneas', category: 'hero', m2FileDataId: 1246857, cdiId: 62093, textureVariations: [1467633, 0, 0, 0], lighting: 'gold', backdrop: 'stormwind' },
  { slug: 'prophet-velen', aliases: ['velen'], name: 'Prophet Velen', category: 'hero', m2FileDataId: 971357, cdiId: 52926, textureVariations: [971355, 971356, 0, 0], lighting: 'gold', backdrop: 'argus' },
  { slug: 'alleria-windrunner', aliases: ['alleria'], name: 'Alleria Windrunner (Void Ranger)', category: 'hero', m2FileDataId: 5395590, cdiId: 118072, textureVariations: [], lighting: 'void', backdrop: 'voidstorm' },
  { slug: 'turalyon', aliases: ['high-exarch-turalyon'], name: 'High Exarch Turalyon', category: 'hero', m2FileDataId: 1611191, cdiId: 75811, textureVariations: [], lighting: 'gold', backdrop: 'stormwind' },
  { slug: 'baine-bloodhoof', aliases: ['baine'], name: 'Baine Bloodhoof', category: 'hero', m2FileDataId: 1729790, cdiId: 81646, textureVariations: [1729870, 1729872, 0, 0], lighting: 'ember', backdrop: 'orgrimmar' },
  { slug: 'voljin', aliases: ['vol-jin'], name: "Vol'jin, Shadow Hunter", category: 'hero', m2FileDataId: 669393, cdiId: 31232, textureVariations: [774738, 0, 0, 0], lighting: 'ember', backdrop: 'orgrimmar' },
  { slug: 'lorthemar', aliases: ['lorthemar-theron'], name: "Lor'themar Theron", category: 'hero', m2FileDataId: 2445592, cdiId: 17122, textureVariations: [2445609, 2445610, 0, 0], lighting: 'ember', backdrop: 'silvermoon' },
  { slug: 'rexxar', aliases: [], name: 'Rexxar, Champion of the Horde', category: 'hero', m2FileDataId: 2031732, cdiId: 60766, textureVariations: [2031782, 2031778, 0, 0], lighting: 'ember', backdrop: 'orgrimmar' },
  { slug: 'maiev-shadowsong', aliases: ['maiev'], name: 'Maiev Shadowsong', category: 'hero', m2FileDataId: 1239969, cdiId: 20628, textureVariations: [1240015, 1240014, 0, 0], lighting: 'fel', backdrop: 'black-temple' },
  { slug: 'tirion-fordring', aliases: ['tirion'], name: 'Highlord Tirion Fordring', category: 'hero', useDb2Cdi: true, cdiId: 31011, attachments: [{ attachmentId: 1, modelFid: 1109477, textureFid: 1109488, label: 'Ashbringer' }], lighting: 'gold', backdrop: 'icecrown' },
  { slug: 'darion-mograine', aliases: ['darion', 'mograine'], name: 'Highlord Darion Mograine', category: 'hero', useDb2Cdi: true, cdiId: 27153, attachments: [{ attachmentId: 1, modelFid: 148238, textureFid: 148237, label: 'CorruptedAshbringer' }], lighting: 'frost', backdrop: 'icecrown' },
  { slug: 'chromie', aliases: ['chronormu'], name: 'Chromie (Chronormu)', category: 'hero', m2FileDataId: 4218359, cdiId: 96559, textureVariations: [], lighting: 'gold', backdrop: 'dragon-isles' },
  { slug: 'faerin-lothar', aliases: ['faerin'], name: 'Faerin Lothar', category: 'hero', m2FileDataId: 5680838, cdiId: 115280, textureVariations: [5684582, 5684581, 5684581, 0], lighting: 'gold', backdrop: 'hallowfall' },
  { slug: 'adal-naaru', aliases: ['adal', 'a-dal'], name: "A'dal, Prime Naaru", category: 'hero', m2FileDataId: 125059, cdiId: 18135, textureVariations: [125066, 125062, 0, 0], lighting: 'gold', backdrop: 'tempest-keep' },
  { slug: 'winter-queen', aliases: ['the-winter-queen'], name: 'The Winter Queen', category: 'hero', m2FileDataId: 3446018, cdiId: 95678, textureVariations: [3446310, 3446038, 0, 0], lighting: 'frost', backdrop: 'emerald-dream' },
  { slug: 'the-primus', aliases: ['primus'], name: 'The Primus', category: 'hero', m2FileDataId: 3762412, cdiId: 99095, textureVariations: [3762414, 0, 0, 0], lighting: 'fel', backdrop: 'maw' },
  { slug: 'the-archon', aliases: ['archon', 'kyrestia'], name: 'Kyrestia the Firstborne (The Archon)', category: 'hero', m2FileDataId: 3431647, cdiId: 95666, textureVariations: [3432702, 3432698, 3432708, 0], lighting: 'gold', backdrop: 'sepulcher' },

  // Titan Pantheon & Sargeras (Seat of the Pantheon in-game models)
  { slug: 'amanthul', aliases: ['aman-thul'], name: "Aman'Thul, Highfather of the Pantheon", category: 'hero', m2FileDataId: 1676551, cdiId: 78493, textureVariations: [1677650, 0, 0, 0], lighting: 'gold', backdrop: 'argus' },
  { slug: 'eonar', aliases: ['eonar-the-lifebinder', 'eonar-the-life-binder'], name: 'Eonar, the Life-Binder', category: 'hero', m2FileDataId: 1677664, cdiId: 78492, textureVariations: [1677719, 0, 0, 0], lighting: 'gold', backdrop: 'emerald-dream' },
  { slug: 'norgannon', aliases: ['norgannon-dreamweaver'], name: 'Norgannon, the Dreamweaver', category: 'hero', m2FileDataId: 1676110, cdiId: 78489, textureVariations: [1676219, 0, 0, 0], lighting: 'void', backdrop: 'argus' },
  { slug: 'khazgoroth', aliases: ['khaz-goroth'], name: "Khaz'goroth, Shaper of Worlds", category: 'hero', m2FileDataId: 1677833, cdiId: 78490, textureVariations: [1677917, 0, 0, 0], lighting: 'ember', backdrop: 'ulduar' },
  { slug: 'golganneth', aliases: ['golganneth-the-thunderer'], name: 'Golganneth, the Thunderer', category: 'hero', m2FileDataId: 1677834, cdiId: 78491, textureVariations: [1677949, 0, 0, 0], lighting: 'frost', backdrop: 'argus' },
  { slug: 'aggramar', aliases: ['aggramar-pantheon', 'aggramar-the-avenger'], name: 'Aggramar, the Avenger', category: 'hero', m2FileDataId: 1676323, cdiId: 78488, textureVariations: [1677634, 1677636, 0, 0], lighting: 'ember', backdrop: 'argus' },
  { slug: 'sargeras', aliases: ['sargeras-the-destroyer', 'dark-titan'], name: 'Sargeras, the Dark Titan', category: 'hero', m2FileDataId: 1677811, cdiId: 78494, textureVariations: [1677936, 0, 0, 0], lighting: 'ember', backdrop: 'twisting-nether' },

  // -------------------------------------------------------------------------
  // Expanded Phase 4 Catalog: Legendary Mounts (category: 'mount')
  // -------------------------------------------------------------------------
  { slug: 'invincible', aliases: ['invincibles-reins'], name: "Invincible (Arthas's Undead Steed)", category: 'mount', m2FileDataId: 340846, cdiId: 31007, textureVariations: [], lighting: 'frost', backdrop: 'icecrown' },
  { slug: 'ashes-of-alar', aliases: ['alar'], name: "Ashes of Al'ar", category: 'mount', m2FileDataId: 125644, cdiId: 17890, textureVariations: [125646, 125648, 125645, 0], lighting: 'ember', backdrop: 'tempest-keep' },
  { slug: 'mimirons-head', aliases: ['mimiron-mount'], name: "Mimiron's Head", category: 'mount', m2FileDataId: 253410, cdiId: 28890, textureVariations: [], lighting: 'gold', backdrop: 'ulduar' },
  { slug: 'time-lost-proto-drake', aliases: ['tlpd'], name: 'Time-Lost Proto-Drake', category: 'mount', m2FileDataId: 234782, textureVariations: [234786, 234790, 234799, 0], lighting: 'gold', backdrop: 'ulduar' },
  { slug: 'headless-horsemans-mount', aliases: ['horseman-mount'], name: "Headless Horseman's Mount", category: 'mount', m2FileDataId: 7074388, cdiId: 131407, textureVariations: [7096206, 7096225, 7096228, 0], lighting: 'fel', backdrop: 'karazhan' },
  { slug: 'spectral-tiger', aliases: ['swift-spectral-tiger'], name: 'Swift Spectral Tiger', category: 'mount', m2FileDataId: 125989, cdiId: 21974, textureVariations: [125986, 125987, 0, 0], lighting: 'frost', backdrop: 'stormwind' },
  { slug: 'amani-war-bear', aliases: [], name: 'Amani War Bear', category: 'mount', m2FileDataId: 123058, cdiId: 22464, textureVariations: [2015464, 123062, 0, 0], lighting: 'ember', backdrop: 'zuldazar' },
  { slug: 'mighty-caravan-brutosaur', aliases: ['brutosaur', 'long-boi'], name: 'Mighty Caravan Brutosaur', category: 'mount', m2FileDataId: 1881816, cdiId: 83629, textureVariations: [1881955, 1881966, 0, 0], lighting: 'gold', backdrop: 'zuldazar' },
  { slug: 'gmod', aliases: ['g-m-o-d'], name: 'G.M.O.D.', category: 'mount', m2FileDataId: 2500382, cdiId: 89159, textureVariations: [], lighting: 'gold', backdrop: 'undermine' },

  // -------------------------------------------------------------------------
  // Expanded Phase 4 Catalog: Outdoor World Bosses (category: 'world-boss')
  // -------------------------------------------------------------------------
  { slug: 'azuregos', aliases: [], name: 'Azuregos', category: 'world-boss', m2FileDataId: 123460, cdiId: 11460, textureVariations: [123469, 123478, 123487, 0], lighting: 'frost', backdrop: 'dragon-isles' },
  { slug: 'lord-kazzak', aliases: ['kazzak', 'doom-lord-kazzak'], name: 'Supreme Lord Kazzak', category: 'world-boss', m2FileDataId: 1115848, cdiId: 64119, textureVariations: [1115874, 1115877, 0, 0], lighting: 'fel', backdrop: 'dark-portal' },
  { slug: 'ysondre', aliases: [], name: 'Ysondre (Dragon of Nightmare)', category: 'world-boss', m2FileDataId: 123459, textureVariations: [123474, 123483, 123492, 0], lighting: 'fel', backdrop: 'emerald-dream' },
  { slug: 'doomwalker', aliases: [], name: 'Doomwalker', category: 'world-boss', m2FileDataId: 123929, textureVariations: [123923, 123927, 0, 0], lighting: 'fel', backdrop: 'black-temple' },
  { slug: 'sha-of-anger', aliases: [], name: 'Sha of Anger', category: 'world-boss', m2FileDataId: 657807, cdiId: 41448, textureVariations: [657805, 657806, 0, 0], lighting: 'void', backdrop: 'pandaria' },
  { slug: 'oondasta', aliases: [], name: 'Oondasta', category: 'world-boss', m2FileDataId: 773186, cdiId: 47257, textureVariations: [667401, 773189, 773185, 0], lighting: 'ember', backdrop: 'pandaria' },
  { slug: 'nalak', aliases: ['nalak-storm-lord'], name: 'Nalak, the Storm Lord', category: 'world-boss', m2FileDataId: 643987, cdiId: 47227, textureVariations: [579078, 643986, 0, 0], lighting: 'frost', backdrop: 'pandaria' },
  { slug: 'rukhmar', aliases: [], name: 'Rukhmar', category: 'world-boss', m2FileDataId: 1033009, cdiId: 59089, textureVariations: [1033196, 1033201, 1033204, 0], lighting: 'ember', backdrop: 'hellfire-citadel' },

  // -------------------------------------------------------------------------
  // Expanded Phase 4 Catalog: Iconic World Landmarks & Sky Monuments
  // -------------------------------------------------------------------------
  { slug: 'sword-of-sargeras', aliases: ['sargeras-sword', 'gorribal'], name: 'The Sword of Sargeras', category: 'monument', wmoFileDataId: 1668175, lighting: 'ember', backdrop: 'silithus' },
  { slug: 'naxxramas', aliases: ['naxxramas-necropolis'], name: 'Naxxramas (Floating Necropolis)', category: 'monument', m2FileDataId: 201077, heightOverride: 150, textureVariations: [], lighting: 'fel', backdrop: 'naxxramas' },
  { slug: 'acherus', aliases: ['ebon-hold', 'acherus-the-ebon-hold'], name: 'Acherus: The Ebon Hold', category: 'monument', m2FileDataId: 1240638, heightOverride: 110, textureVariations: [], lighting: 'frost', backdrop: 'icecrown' },
  { slug: 'frozen-throne', aliases: ['the-frozen-throne'], name: 'The Frozen Throne', category: 'monument', m2FileDataId: 335587, textureVariations: [], lighting: 'frost', backdrop: 'icecrown' },
  { slug: 'beledar', aliases: ['beledar-crystal'], name: 'Beledar (Hallowfall Star Crystal)', category: 'monument', m2FileDataId: 5151911, textureVariations: [], skipSubmeshes: [6], lighting: 'gold', backdrop: 'hallowfall' },
  { slug: 'nordrassil', aliases: ['world-tree', 'mount-hyjal-world-tree'], name: 'Nordrassil (The World Tree)', category: 'monument', m2FileDataId: 201992, textureVariations: [], lighting: 'fel', backdrop: 'emerald-dream' },
  { slug: 'darkmoon-portal', aliases: ['darkmoon-faire-portal'], name: 'Darkmoon Faire Portal', category: 'monument', m2FileDataId: 532853, textureVariations: [], lighting: 'void', backdrop: 'karazhan' },

  // -------------------------------------------------------------------------
  // Expanded Phase 5 Catalog: Missing Era Variants, Elemental Lords, Aspects,
  // Midnight / TWW Cast, Iconic Lore Legends, Legendary Weapons, Relics & Landmarks
  // -------------------------------------------------------------------------

  // Missing Era Variants (completes CHARACTER_ERA_FAMILIES in models-page.js)
  { slug: 'murozond', aliases: ['murozond-infinite'], name: 'Murozond (Lord of the Infinite)', category: 'hero', bossIdAlias: 289, lighting: 'void', backdrop: 'dragon-isles' },
  { slug: 'uther-forsworn', aliases: [], name: 'Uther (Forsworn Kyrian)', category: 'hero', m2FileDataId: 3136469, cdiId: 94121, textureVariations: [3148990, 3136584, 3148991, 0], lighting: 'void', backdrop: 'maw' },
  { slug: 'ysera-ardenweald', aliases: [], name: 'Ysera (Ardenweald Rebirth)', category: 'hero', m2FileDataId: 3483610, cdiId: 95442, textureVariations: [], lighting: 'frost', backdrop: 'emerald-dream' },
  { slug: 'ysera-nightmare', aliases: [], name: 'Ysera (Dragon of Nightmare)', category: 'hero', m2FileDataId: 1273844, cdiId: 66764, textureVariations: [], lighting: 'ember', backdrop: 'emerald-dream' },
  { slug: 'kalecgos-dragon', aliases: [], name: 'Kalecgos (Aspect Dragon Form)', category: 'hero', m2FileDataId: 4496906, cdiId: 105921, textureVariations: [4496931, 0, 0, 0], lighting: 'frost', backdrop: 'dragon-isles' },

  // Elemental Lords & Eternal Ones
  { slug: 'neptulon', aliases: ['neptulon-tidehunter'], name: 'Neptulon the Tidehunter', category: 'hero', m2FileDataId: 386003, cdiId: 32743, textureVariations: [], lighting: 'frost', backdrop: 'nazjatar' },
  { slug: 'therazane', aliases: ['therazane-stonemother'], name: 'Therazane the Stonemother', category: 'hero', m2FileDataId: 465847, cdiId: 32913, textureVariations: [], lighting: 'gold', backdrop: 'dragon-isles' },
  { slug: 'the-arbiter', aliases: ['arbiter'], name: 'The Arbiter', category: 'hero', m2FileDataId: 3038702, cdiId: 95843, textureVariations: [3038714, 0, 0, 0], lighting: 'gold', backdrop: 'sepulcher' },
  { slug: 'pelagos-arbiter', aliases: ['pelagos'], name: 'Pelagos, the Arbiter', category: 'hero', m2FileDataId: 4248162, cdiId: 104788, textureVariations: [4248655, 0, 0, 0], lighting: 'gold', backdrop: 'sepulcher' },

  // Dragon Aspects, Incarnates & Modern Saga Leads (Dragonflight / TWW / Midnight)
  { slug: 'ebyssian', aliases: ['ebonhorn'], name: 'Ebyssian, Aspect of Earth', category: 'hero', m2FileDataId: 5175564, cdiId: 113386, textureVariations: [5209374, 5209356, 0, 0], lighting: 'ember', backdrop: 'dragon-isles' },
  { slug: 'sabellian', aliases: [], name: 'Sabellian, Black Dragonflight', category: 'hero', m2FileDataId: 4569795, cdiId: 109174, textureVariations: [], lighting: 'ember', backdrop: 'dragon-isles' },
  { slug: 'vyranoth', aliases: ['vyranoth-aspect'], name: 'Vyranoth, Aspect of Storms', category: 'hero', m2FileDataId: 4971445, cdiId: 112426, textureVariations: [4971448, 5014012, 0, 0], lighting: 'frost', backdrop: 'dragon-isles' },
  { slug: 'lady-liadrin', aliases: ['liadrin'], name: 'Lady Liadrin', category: 'hero', m2FileDataId: 6225127, cdiId: 128012, textureVariations: [], lighting: 'gold', backdrop: 'silvermoon' },
  { slug: 'arator', aliases: ['arator-the-redeemer'], name: 'Arator the Redeemer', category: 'hero', m2FileDataId: 6211938, cdiId: 124777, textureVariations: [], lighting: 'gold', backdrop: 'silvermoon' },
  { slug: 'orweyna', aliases: [], name: 'Orweyna (Harronir)', category: 'hero', m2FileDataId: 5633401, cdiId: 117116, textureVariations: [], lighting: 'fel', backdrop: 'hallowfall' },
  { slug: 'moira-thaurissan', aliases: ['moira'], name: 'Queen-Regent Moira Thaurissan', category: 'hero', m2FileDataId: 5492980, cdiId: 120588, textureVariations: [], lighting: 'ember', backdrop: 'molten-core' },
  { slug: 'gazlowe', aliases: ['monte-gazlowe'], name: 'Trade Prince Monte Gazlowe', category: 'hero', m2FileDataId: 5764885, cdiId: 121049, textureVariations: [], lighting: 'gold', backdrop: 'undermine' },

  // Iconic Horde, Alliance, Pandaria & Loa Legends
  { slug: 'grommash-hellscream', aliases: ['grom', 'grommash'], name: 'Grommash Hellscream', category: 'hero', m2FileDataId: 940449, cdiId: 53153, textureVariations: [], attachments: [{ attachmentId: 1, modelFid: 1063015, textureFid: 1063026, label: 'Gorehowl' }], lighting: 'ember', backdrop: 'hellfire-citadel' },
  { slug: 'varok-saurfang', aliases: ['saurfang', 'high-overlord-saurfang'], name: 'High Overlord Varok Saurfang', category: 'hero', m2FileDataId: 1738454, cdiId: 14732, textureVariations: [], attachments: [{ attachmentId: 1, modelFid: 1779319, textureFid: 1779947, label: 'SaurfangAxe' }], lighting: 'ember', backdrop: 'orgrimmar' },
  { slug: 'durotan', aliases: [], name: 'Durotan, Chieftain of the Frostwolf Clan', category: 'hero', m2FileDataId: 968571, cdiId: 51837, textureVariations: [], lighting: 'ember', backdrop: 'orgrimmar' },
  { slug: 'bwonsamdi', aliases: ['loa-of-death'], name: 'Bwonsamdi, Loa of Death', category: 'hero', m2FileDataId: 1725048, cdiId: 75961, textureVariations: [1725112, 1725117, 0, 0], lighting: 'void', backdrop: 'zuldazar' },
  { slug: 'queen-talanji', aliases: ['talanji'], name: 'Queen Talanji', category: 'hero', m2FileDataId: 1692762, cdiId: 75898, textureVariations: [1693122, 0, 0, 0], lighting: 'gold', backdrop: 'zuldazar' },
  { slug: 'chen-stormstout', aliases: ['chen'], name: 'Chen Stormstout', category: 'hero', m2FileDataId: 648647, cdiId: 39698, textureVariations: [], lighting: 'gold', backdrop: 'pandaria' },
  { slug: 'emperor-shaohao', aliases: ['shaohao'], name: 'Emperor Shaohao', category: 'hero', m2FileDataId: 875156, cdiId: 42317, textureVariations: [], lighting: 'gold', backdrop: 'pandaria' },
  { slug: 'baroness-draka', aliases: ['draka'], name: 'Baroness Draka', category: 'hero', m2FileDataId: 3570847, cdiId: 96443, textureVariations: [], lighting: 'fel', backdrop: 'maw' },

  // Missing Orange Legendary Weapons & Cosmic Relics
  { slug: 'shadowmourne', aliases: [], name: 'Shadowmourne', category: 'weapon', m2FileDataId: 324968, textureVariations: [], uprightWeapon: true, lighting: 'frost', backdrop: 'icecrown' },
  { slug: 'valanyr', aliases: ['val-anyr'], name: "Val'anyr, Hammer of Ancient Kings", category: 'weapon', m2FileDataId: 253423, textureVariations: [253422, 0, 0, 0], uprightWeapon: true, lighting: 'gold', backdrop: 'ulduar' },
  { slug: 'dragonwrath', aliases: ['tarecgosas-rest'], name: "Dragonwrath, Tarecgosa's Rest", category: 'weapon', m2FileDataId: 523710, textureVariations: [523709, 0, 0, 0], uprightWeapon: true, lighting: 'frost', backdrop: 'firelands' },
  { slug: 'thoridal', aliases: ['thoridal-stars-fury'], name: "Thori'dal, the Stars' Fury", category: 'weapon', m2FileDataId: 145142, textureVariations: [145141, 0, 0, 0], uprightWeapon: true, lighting: 'gold', backdrop: 'sunwell' },
  { slug: 'fangs-of-the-father', aliases: ['golad', 'tiriosh'], name: 'Fangs of the Father (Golad & Tiriosh)', category: 'weapon', m2FileDataId: 534564, textureVariations: [], uprightWeapon: true, lighting: 'ember', backdrop: 'dragon-soul' },
  { slug: 'raeshalare', aliases: ['raeshalare-deaths-whisper'], name: "Rae'shalare, Death's Whisper", category: 'weapon', m2FileDataId: 3597252, textureVariations: [], uprightWeapon: true, lighting: 'void', backdrop: 'maw' },
  { slug: 'naszuro', aliases: ['naszuro-unbound-legacy'], name: "Nasz'uro, the Unbound Legacy", category: 'weapon', m2FileDataId: 5047285, textureVariations: [5098437, 0, 0, 0], uprightWeapon: true, lighting: 'ember', backdrop: 'dragon-isles' },
  { slug: 'taeshalach', aliases: [], name: 'Taeshalach, Blade of Aggramar', category: 'weapon', m2FileDataId: 1719445, textureVariations: [], uprightWeapon: true, lighting: 'ember', backdrop: 'argus' },
  { slug: 'scythe-of-the-unmaker', aliases: [], name: 'Scythe of the Unmaker', category: 'weapon', m2FileDataId: 1689887, textureVariations: [1692613, 0, 0, 0], uprightWeapon: true, lighting: 'frost', backdrop: 'argus' },
  { slug: 'remornia', aliases: [], name: 'Remornia, Living Blade of Denathrius', category: 'weapon', m2FileDataId: 3307325, textureVariations: [], uprightWeapon: true, lighting: 'ember', backdrop: 'castle-nathria' },
  { slug: 'gavel-of-the-first-arbiter', aliases: [], name: 'Gavel of the First Arbiter', category: 'weapon', m2FileDataId: 3950333, textureVariations: [], uprightWeapon: true, lighting: 'frost', backdrop: 'sepulcher' },
  { slug: 'helm-of-domination', aliases: ['lich-king-helm'], name: 'The Helm of Domination', category: 'weapon', m2FileDataId: 3615455, textureVariations: [], rv: 4, lighting: 'frost', backdrop: 'icecrown' },
  { slug: 'dark-heart', aliases: ['the-dark-heart'], name: 'The Dark Heart', category: 'weapon', m2FileDataId: 5160932, textureVariations: [], lighting: 'void', backdrop: 'voidstorm' },

  // Iconic Monuments, Airships & War Machines
  { slug: 'torghast', aliases: ['torghast-tower'], name: 'Torghast, Tower of the Damned', category: 'monument', m2FileDataId: 3243001, textureVariations: [], lighting: 'frost', backdrop: 'maw' },
  { slug: 'oribos', aliases: ['oribos-eternal-city'], name: 'Oribos, the Eternal City', category: 'monument', m2FileDataId: 3208918, textureVariations: [], lighting: 'gold', backdrop: 'sepulcher' },
  { slug: 'icecrown-citadel', aliases: ['icc'], name: 'Icecrown Citadel', category: 'monument', wmoFileDataId: 219719, lighting: 'frost', backdrop: 'icecrown' },
  { slug: 'karazhan-tower', aliases: ['karazhan'], name: 'Karazhan Tower', category: 'monument', wmoFileDataId: 1496588, lighting: 'void', backdrop: 'karazhan' },
  { slug: 'the-sunwell', aliases: ['sunwell'], name: 'The Sunwell', category: 'monument', wmoFileDataId: 112184, lighting: 'gold', backdrop: 'sunwell' },
  { slug: 'the-skybreaker', aliases: ['skybreaker', 'alliance-gunship'], name: 'The Skybreaker (Alliance Gunship)', category: 'starship', wmoFileDataId: 114904, rotateYDeg: 180, rv: 2, lighting: 'gold', backdrop: 'icecrown' },
  { slug: 'orgrims-hammer', aliases: ['horde-gunship'], name: "Orgrim's Hammer (Horde Gunship)", category: 'starship', wmoFileDataId: 115250, rotateYDeg: 180, rv: 2, lighting: 'ember', backdrop: 'icecrown' },
  { slug: 'horde-zeppelin', aliases: ['zeppelin'], name: 'Horde War Zeppelin', category: 'starship', m2FileDataId: 429321, textureVariations: [], rotateYDeg: 180, rv: 2, lighting: 'ember', backdrop: 'orgrimmar' },
  { slug: 'fel-reaver', aliases: ['outland-fel-reaver'], name: 'Fel Reaver (Hellfire Colossus)', category: 'world-boss', m2FileDataId: 1268727, cdiId: 66489, textureVariations: [1268897, 1268898, 0, 0], lighting: 'fel', backdrop: 'dark-portal' },
  { slug: 'dark-iron-steam-tank', aliases: ['steam-tank'], name: 'Dark Iron Steam Tank', category: 'starship', m2FileDataId: 944005, cdiId: 53285, textureVariations: [944000, 944001, 0, 0], lighting: 'ember', backdrop: 'molten-core' },
];

// ---------------------------------------------------------------------------
// Concurrency Limiter
// ---------------------------------------------------------------------------

class ConcurrencyLimiter {
  constructor(limit = 4) {
    this.limit = limit;
    this.active = 0;
    this.queue = [];
  }

  run(fn) {
    return new Promise((resolve, reject) => {
      const task = async () => {
        this.active++;
        try {
          resolve(await fn());
        } catch (err) {
          reject(err);
        } finally {
          this.active--;
          if (this.queue.length > 0) this.queue.shift()();
        }
      };
      if (this.active < this.limit) task();
      else this.queue.push(task);
    });
  }
}

// ---------------------------------------------------------------------------
// DB2 CSV Loader
// ---------------------------------------------------------------------------

async function fetchDb2WithRetry(url, retries = 5) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'WoWCosmos-Atlas-AssetPipeline/2.0' },
      });
      if (res.status === 404) return null;
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 2500 * attempt));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
  return null;
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') {
      field += c;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const headers = rows[0] || [];
  const out = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r.length < headers.length) continue;
    const obj = {};
    for (let j = 0; j < headers.length; j++) obj[headers[j]] = r[j];
    out.push(obj);
  }
  return out;
}

async function loadDB2Tables() {
  fs.mkdirSync(DB2_DIR, { recursive: true });
  const tables = {};
  for (const name of DB2_TABLES) {
    const filePath = path.join(DB2_DIR, `${name}.csv`);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).size === 0) {
      console.log(`[db2] Downloading ${name}.csv...`);
      const buf = await fetchDb2WithRetry(`https://wago.tools/db2/${name}/csv`);
      if (!buf) throw new Error(`Failed to download DB2 table ${name}`);
      fs.writeFileSync(filePath, buf);
      await new Promise((r) => setTimeout(r, 300));
    }
    tables[name] = parseCSV(fs.readFileSync(filePath, 'utf8'));
  }
  return tables;
}

function buildDb2Indexes(db2) {
  const jecByEncounter = new Map();
  for (const row of db2.JournalEncounterCreature) {
    const eid = Number(row.JournalEncounterID);
    if (!jecByEncounter.has(eid)) jecByEncounter.set(eid, []);
    jecByEncounter.get(eid).push(row);
  }

  const cdiMap = new Map(db2.CreatureDisplayInfo.map((r) => [Number(r.ID), r]));
  const cmdMap = new Map(db2.CreatureModelData.map((r) => [Number(r.ID), r]));
  const cmdByFid = new Map();
  for (const r of db2.CreatureModelData) {
    const fid = Number(r.FileDataID);
    if (fid && !cmdByFid.has(fid)) cmdByFid.set(fid, r);
  }
  const cdieMap = new Map(db2.CreatureDisplayInfoExtra.map((r) => [Number(r.ID), r]));
  const idiMap = new Map(db2.ItemDisplayInfo.map((r) => [Number(r.ID), r]));

  const geosetByCdi = new Map();
  for (const row of db2.CreatureDisplayInfoGeosetData) {
    const cdiId = Number(row.CreatureDisplayInfoID);
    if (!geosetByCdi.has(cdiId)) geosetByCdi.set(cdiId, new Map());
    geosetByCdi.get(cdiId).set(Number(row.GeosetIndex) + 1, Number(row.GeosetValue));
  }

  const npcItemsByModel = new Map();
  for (const row of db2.NpcModelItemSlotDisplayInfo) {
    const mid = Number(row.NpcModelID);
    if (!npcItemsByModel.has(mid)) npcItemsByModel.set(mid, []);
    npcItemsByModel.get(mid).push(row);
  }

  // TextureFileData: MaterialResourcesID -> best FileDataID (prefer UsageType 0 = diffuse)
  const tfdByMat = new Map();
  for (const row of db2.TextureFileData) {
    const matId = Number(row.MaterialResourcesID);
    const fid = Number(row.FileDataID);
    const usage = Number(row.UsageType);
    if (!matId || !fid) continue;
    const existing = tfdByMat.get(matId);
    if (!existing || (usage === 0 && existing.usage !== 0)) {
      tfdByMat.set(matId, { fid, usage });
    }
  }

  // ModelFileData: ModelResourcesID -> array of FileDataIDs
  const mfdByRes = new Map();
  for (const row of db2.ModelFileData) {
    const resId = Number(row.ModelResourcesID);
    const fid = Number(row.FileDataID);
    if (!resId || !fid) continue;
    if (!mfdByRes.has(resId)) mfdByRes.set(resId, []);
    mfdByRes.get(resId).push(fid);
  }

  // ComponentModelFileData: FileDataID -> { raceId, genderIndex, classId, positionIndex }
  const cmfdMap = new Map();
  for (const row of db2.ComponentModelFileData || []) {
    const fid = Number(row.ID);
    if (!fid) continue;
    cmfdMap.set(fid, {
      raceId: Number(row.RaceID) || 0,
      genderIndex: Number(row.GenderIndex),
      classId: Number(row.ClassID) || 0,
      positionIndex: Number(row.PositionIndex),
    });
  }

  // HelmetGeosetData: HelmetGeosetVisDataID -> array of { raceId, hideGroup }
  const helmetHideByVis = new Map();
  for (const row of db2.HelmetGeosetData || []) {
    const visId = Number(row.HelmetGeosetVisDataID);
    const hideGroup = Number(row.HideGeosetGroup);
    if (!visId || Number.isNaN(hideGroup)) continue;
    if (!helmetHideByVis.has(visId)) helmetHideByVis.set(visId, []);
    helmetHideByVis.get(visId).push({
      raceId: Number(row.RaceID) || 0,
      hideGroup,
    });
  }

  // Retail Character Customization tables (CreatureDisplayInfoOption -> ChrCustomizationElement -> Geoset + Material)
  const cdioByExt = new Map();
  for (const row of db2.CreatureDisplayInfoOption || []) {
    const extId = Number(row.CreatureDisplayInfoExtraID);
    if (!extId) continue;
    if (!cdioByExt.has(extId)) cdioByExt.set(extId, []);
    cdioByExt.get(extId).push({
      optionId: Number(row.ChrCustomizationOptionID) || 0,
      choiceId: Number(row.ChrCustomizationChoiceID) || 0,
    });
  }

  const custOptModel = new Map();
  for (const row of db2.ChrCustomizationOption || []) {
    const id = Number(row.ID);
    if (id) custOptModel.set(id, Number(row.ChrModelID) || 0);
  }

  const elemByChoice = new Map();
  for (const row of db2.ChrCustomizationElement || []) {
    const choiceId = Number(row.ChrCustomizationChoiceID);
    if (!choiceId) continue;
    if (!elemByChoice.has(choiceId)) elemByChoice.set(choiceId, []);
    elemByChoice.get(choiceId).push({
      relatedChoiceId: Number(row.RelatedChrCustomizationChoiceID) || 0,
      geosetId: Number(row.ChrCustomizationGeosetID) || 0,
      materialId: Number(row.ChrCustomizationMaterialID) || 0,
    });
  }

  const custGeoMap = new Map();
  for (const row of db2.ChrCustomizationGeoset || []) {
    const id = Number(row.ID);
    if (!id) continue;
    custGeoMap.set(id, {
      group: Number(row.GeosetType),
      value: Number(row.GeosetID),
    });
  }

  const custMatMap = new Map();
  for (const row of db2.ChrCustomizationMaterial || []) {
    const id = Number(row.ID);
    if (!id) continue;
    custMatMap.set(id, {
      targetId: Number(row.ChrModelTextureTargetID) || 0,
      matResId: Number(row.MaterialResourcesID) || 0,
    });
  }

  const chrModelMap = new Map();
  for (const row of db2.ChrModel || []) {
    const id = Number(row.ID);
    if (!id) continue;
    const displayId = Number(row.DisplayID) || 0;
    const cdiRow = displayId ? cdiMap.get(displayId) : null;
    const cmdRow = cdiRow ? cmdMap.get(Number(cdiRow.ModelID)) : null;
    chrModelMap.set(id, {
      id,
      sex: Number(row.Sex) || 0,
      displayId,
      m2Fid: cmdRow ? Number(cmdRow.FileDataID) || 0 : 0,
      layoutId: Number(row.CharComponentTextureLayoutID) || 0,
    });
  }

  const chrModelsByRaceSex = new Map();
  for (const row of db2.ChrRaceXChrModel || []) {
    const cm = chrModelMap.get(Number(row.ChrModelID));
    if (!cm) continue;
    const key = `${Number(row.ChrRacesID)}:${Number(row.Sex)}`;
    if (!chrModelsByRaceSex.has(key)) chrModelsByRaceSex.set(key, []);
    chrModelsByRaceSex.get(key).push(cm);
  }

  // ChrModelTextureLayer: layoutId -> Map<ChrModelTextureTargetID, M2 TextureType>
  const targetTexTypeByLayout = new Map();
  for (const row of db2.ChrModelTextureLayer || []) {
    const lid = Number(row.CharComponentTextureLayoutsID);
    const tt = Number(row.TextureType);
    const t0 = Number(row.ChrModelTextureTargetID_0);
    const bm = Number(row.BlendMode);
    if (!lid || !t0 || !tt) continue;
    if (!targetTexTypeByLayout.has(lid)) targetTexTypeByLayout.set(lid, new Map());
    const tMap = targetTexTypeByLayout.get(lid);
    const existing = tMap.get(t0);
    if (!existing || (bm === 1 && existing.bm !== 1) || (tt !== 1 && existing.tt === 1)) {
      tMap.set(t0, { tt, bm });
    }
  }

  return {
    jecByEncounter,
    cdiMap,
    cmdMap,
    cmdByFid,
    cdieMap,
    idiMap,
    geosetByCdi,
    npcItemsByModel,
    tfdByMat,
    mfdByRes,
    cmfdMap,
    helmetHideByVis,
    cdioByExt,
    custOptModel,
    elemByChoice,
    custGeoMap,
    custMatMap,
    chrModelsByRaceSex,
    targetTexTypeByLayout,
  };
}

// Default HD CharacterHair BLP textures by DisplayRaceID so tex.type === 6
// never falls back to face/armor baked skin textures on playable-race humanoids.
const RACE_DEFAULT_HAIR_FID = {
  1: 1002498, // Human
  2: 918869,  // Orc
  3: 878940,  // Dwarf
  4: 120781,  // Night Elf
  5: 959185,  // Undead / Scourge
  7: 917001,  // Gnome
  8: 1021450, // Troll
  9: 3059836, // Goblin
  10: 1100314, // Blood Elf
  11: 1003774, // Draenei
  22: 319450,  // Worgen
  24: 571922,  // Pandaren
  25: 571922,
  26: 571922,
  27: 1815294, // Nightborne
  29: 1734145, // Void Elf
  30: 1594285, // Lightforged Draenei
  31: 1698996, // Zandalari Troll
  32: 1728108, // Kul Tiran
  34: 1905762, // Dark Iron Dwarf
};

// Fallback ChrModelTextureTargetID -> M2 TextureType when a non-playable race lacks a ChrModelTextureLayer layout
const DEFAULT_TARGET_TO_TEX_TYPE = new Map([
  [2, 8],   // Fur / Skin Extra
  [10, 6],  // Character Hair
  [25, 19], // HD Character Eyes
  [27, 20], // HD Character Jewelry
]);

// Allied / NPC-variant race -> base playable race fallback for helm ComponentModelFileData lookups
const RACE_HELM_FALLBACK = {
  12: 2,  // Fel Orc -> Orc
  14: 11, // Broken -> Draenei
  18: 8,  // Forest Troll -> Troll
  21: 8,  // Ice Troll -> Troll
  25: 24, // Alliance Pandaren -> Pandaren
  26: 24, // Horde Pandaren -> Pandaren
  27: 4,  // Nightborne -> Night Elf
  28: 6,  // Highmountain Tauren -> Tauren
  29: 10, // Void Elf -> Blood Elf
  30: 11, // Lightforged Draenei -> Draenei
  31: 8,  // Zandalari Troll -> Troll
  32: 1,  // Kul Tiran -> Human
  34: 3,  // Dark Iron Dwarf -> Dwarf
  36: 2,  // Mag'har Orc -> Orc
  37: 7,  // Mechagnome -> Gnome
  84: 3,  // Earthen (Horde) -> Dwarf
  85: 3,  // Earthen (Alliance) -> Dwarf
};

function pickHelmModelFid(fids, displayRaceId, displaySexId, cmfdMap) {
  if (!fids || fids.length === 0) return 0;
  const raceCandidates = [displayRaceId];
  if (RACE_HELM_FALLBACK[displayRaceId]) raceCandidates.push(RACE_HELM_FALLBACK[displayRaceId]);
  // 1. Exact race + gender match
  for (const r of raceCandidates) {
    for (const fid of fids) {
      const c = cmfdMap.get(fid);
      if (c && c.raceId === r && c.genderIndex === displaySexId) return fid;
    }
  }
  // 2. Matching race with unisex (genderIndex === 2) or any gender
  for (const r of raceCandidates) {
    for (const fid of fids) {
      const c = cmfdMap.get(fid);
      if (c && c.raceId === r && c.genderIndex === 2) return fid;
    }
  }
  // 3. Universal / non-race-specific helm (raceId === 0)
  for (const fid of fids) {
    const c = cmfdMap.get(fid);
    if (c && c.raceId === 0) return fid;
  }
  return 0;
}

/**
 * Resolve Phase 2 humanoid metadata (baked armor skin, Retail character customizations,
 * hair/eye/fur/jewelry textures, full equipment geosets, helms, shoulders & weapon attachments)
 * for ExtendedDisplayInfoID > 0 creatures.
 */
function resolveHumanoidInfo(cdi, idx, m2FileDataId = 0) {
  const extId = Number(cdi?.ExtendedDisplayInfoID) || 0;
  if (extId <= 0) return null;

  const cdie = idx.cdieMap.get(extId);
  if (!cdie) return null;

  const displayRaceId = Number(cdie.DisplayRaceID) || 0;
  const displaySexId = Number(cdie.DisplaySexID) || 0;

  const hdBakeMat = Number(cdie.HDBakeMaterialResourcesID) || 0;
  const bakeMat = Number(cdie.BakeMaterialResourcesID) || 0;
  const bakedSkinFid = (hdBakeMat > 0 ? idx.tfdByMat.get(hdBakeMat)?.fid : 0)
    || (bakeMat > 0 ? idx.tfdByMat.get(bakeMat)?.fid : 0)
    || 0;

  // Resolve exact Retail ChrModel & CharComponentTextureLayoutID for (race, sex, m2Fid)
  const raceSexModels = idx.chrModelsByRaceSex.get(`${displayRaceId}:${displaySexId}`) || [];
  let matchedChrModel = null;
  if (raceSexModels.length > 0) {
    matchedChrModel = raceSexModels.find((cm) => m2FileDataId > 0 && cm.m2Fid === m2FileDataId) || raceSexModels[0];
  }
  const targetTexMap = matchedChrModel ? idx.targetTexTypeByLayout.get(matchedChrModel.layoutId) : null;

  // Resolve Retail CreatureDisplayInfoOption customizations (hair, face shape 3202+, ears, eyes, jewelry, fur)
  const customGeosets = new Map();
  const customTextures = new Map();
  const allOpts = idx.cdioByExt.get(extId) || [];
  let activeOpts = allOpts;
  if (matchedChrModel && raceSexModels.length > 1) {
    const filtered = allOpts.filter((o) => {
      const optModel = idx.custOptModel.get(o.optionId) || 0;
      return optModel === 0 || optModel === matchedChrModel.id;
    });
    if (filtered.length > 0) activeOpts = filtered;
  }
  const chosenChoices = new Set(activeOpts.map((o) => o.choiceId));

  for (const opt of activeOpts) {
    const elems = idx.elemByChoice.get(opt.choiceId) || [];
    for (const el of elems) {
      if (el.relatedChoiceId > 0 && !chosenChoices.has(el.relatedChoiceId)) continue;
      if (el.geosetId > 0) {
        const g = idx.custGeoMap.get(el.geosetId);
        if (g && Number.isFinite(g.group) && Number.isFinite(g.value)) {
          customGeosets.set(g.group, g.value);
        }
      }
      if (el.materialId > 0) {
        const m = idx.custMatMap.get(el.materialId);
        if (!m) continue;
        const fid = m.matResId > 0 ? (idx.tfdByMat.get(m.matResId)?.fid || 0) : 0;
        if (!fid) continue;
        const layoutEntry = targetTexMap?.get(m.targetId);
        const texType = layoutEntry ? layoutEntry.tt : (DEFAULT_TARGET_TO_TEX_TYPE.get(m.targetId) || 0);
        if (texType > 0 && texType !== 1) {
          customTextures.set(texType, fid);
        }
      }
    }
  }

  const hairTextureFid = customTextures.get(6) || RACE_DEFAULT_HAIR_FID[displayRaceId] || 0;

  let capeTextureFid = 0;
  const equipmentGeosets = new Map(customGeosets);
  const attachments = [];
  let hasChestSleeves = false;
  let hasChestCollar = false;
  let hasRobe = false;
  const helmHideGroups = new Set();

  const items = idx.npcItemsByModel.get(extId) || [];
  // Sort so Chest (3) is processed before Shirt (2) and Legs (5) for clean priority
  const slotPriority = { 3: 1, 5: 2, 2: 3, 4: 4, 6: 5, 8: 6, 9: 7, 10: 8, 1: 9, 0: 10 };
  const sortedItems = [...items].sort((a, b) => (slotPriority[Number(a.ItemSlot)] || 20) - (slotPriority[Number(b.ItemSlot)] || 20));

  for (const it of sortedItems) {
    const slot = Number(it.ItemSlot);
    const idi = idx.idiMap.get(Number(it.ItemDisplayInfoID));
    if (!idi) continue;

    const mRes0 = Number(idi.ModelResourcesID_0) || 0;
    const mRes1 = Number(idi.ModelResourcesID_1) || 0;
    const mMat0 = Number(idi.ModelMaterialResourcesID_0) || 0;
    const mMat1 = Number(idi.ModelMaterialResourcesID_1) || 0;
    const tex0 = mMat0 > 0 ? (idx.tfdByMat.get(mMat0)?.fid || 0) : 0;
    const tex1 = mMat1 > 0 ? (idx.tfdByMat.get(mMat1)?.fid || 0) : 0;
    const g0 = Number(idi.GeosetGroup_0) || 0;
    const g1 = Number(idi.GeosetGroup_1) || 0;
    const g2 = Number(idi.GeosetGroup_2) || 0;
    const g3 = Number(idi.GeosetGroup_3) || 0;

    if (slot === 0 && mRes0 > 0) {
      // Head / Helm -> Attachment ID 11 (Head) with race/gender-matched M2 from ComponentModelFileData
      const fids = idx.mfdByRes.get(mRes0) || [];
      const helmFid = pickHelmModelFid(fids, displayRaceId, displaySexId, idx.cmfdMap);
      if (helmFid > 0) {
        attachments.push({ attachmentId: 11, modelFid: helmFid, textureFid: tex0, label: 'Helm' });
        const visId = displaySexId === 1
          ? (Number(idi.HelmetGeosetVis_1) || Number(idi.HelmetGeosetVis_0) || 0)
          : (Number(idi.HelmetGeosetVis_0) || 0);
        if (visId > 0) {
          const hideRows = idx.helmetHideByVis.get(visId) || [];
          const fallbackRace = RACE_HELM_FALLBACK[displayRaceId] || 0;
          for (const hr of hideRows) {
            if (hr.raceId === displayRaceId || hr.raceId === 0 || (fallbackRace > 0 && hr.raceId === fallbackRace)) {
              helmHideGroups.add(hr.hideGroup);
            }
          }
        }
      }
    } else if (slot === 1 && mRes0 > 0) {
      // Shoulders (attachment 6 = Left Shoulder [pos 0], 5 = Right Shoulder [pos 1])
      const fids0 = idx.mfdByRes.get(mRes0) || [];
      const fids1 = mRes1 > 0 ? (idx.mfdByRes.get(mRes1) || []) : [];
      const allFids = [...new Set([...fids0, ...fids1])];
      let leftFid = 0;
      let rightFid = 0;
      for (const fid of allFids) {
        const c = idx.cmfdMap.get(fid);
        if (c && c.positionIndex === 0 && !leftFid) leftFid = fid;
        else if (c && c.positionIndex === 1 && !rightFid) rightFid = fid;
      }
      if (!leftFid && fids0.length >= 1) leftFid = fids0[0];
      if (!rightFid) {
        if (fids0.length >= 2 && fids0[1] !== leftFid) rightFid = fids0[1];
        else if (fids1.length >= 1 && fids1[0] !== leftFid) rightFid = fids1[0];
      }
      if (leftFid > 0) {
        attachments.push({ attachmentId: 6, modelFid: leftFid, textureFid: tex0, label: 'LeftShoulder' });
      }
      if (rightFid > 0) {
        attachments.push({ attachmentId: 5, modelFid: rightFid, textureFid: tex1 || tex0, label: 'RightShoulder' });
      }
    } else if (slot === 2) {
      // Shirt
      if (g0 > 0 && !hasChestSleeves) equipmentGeosets.set(8, g0 + 1);
      if (g1 > 0 && !hasChestCollar) equipmentGeosets.set(10, g1 + 1);
    } else if (slot === 3) {
      // Chest / Robe
      if (g0 > 0) { equipmentGeosets.set(8, g0 + 1); hasChestSleeves = true; }
      if (g1 > 0) { equipmentGeosets.set(10, g1 + 1); hasChestCollar = true; }
      if (g2 > 0) { equipmentGeosets.set(13, g2 + 1); hasRobe = true; }
      if (g3 > 0) equipmentGeosets.set(22, g3 + 1);
    } else if (slot === 4) {
      // Waist / Belt
      if (g0 > 0) equipmentGeosets.set(18, g0 + 1);
    } else if (slot === 5) {
      // Legs / Pants
      if (g0 > 0) equipmentGeosets.set(11, g0 + 1);
      if (g1 > 0) equipmentGeosets.set(9, g1 + 1);
      if (g2 > 0 && !hasRobe) { equipmentGeosets.set(13, g2 + 1); hasRobe = true; }
    } else if (slot === 6) {
      // Boots / Feet
      if (g0 > 0) equipmentGeosets.set(5, g0 + 1);
      if (g1 > 0) equipmentGeosets.set(20, g1 + 1);
    } else if (slot === 8) {
      // Gloves / Hands
      if (g0 > 0) equipmentGeosets.set(4, g0 + 1);
    } else if (slot === 9) {
      // Tabard
      if (g0 > 0) equipmentGeosets.set(12, g0 + 1);
    } else if (slot === 10) {
      // Cape / Back
      if (tex0 > 0) capeTextureFid = tex0;
      if (g0 > 0 && tex0 > 0) equipmentGeosets.set(15, g0 + 1);
    } else if ((slot === 21 || slot === 13 || slot === 17) && mRes0 > 0) {
      // Main-hand weapon -> Attachment ID 1 (Right Hand)
      const fids = idx.mfdByRes.get(mRes0) || [];
      if (fids.length > 0) {
        attachments.push({ attachmentId: 1, modelFid: fids[0], textureFid: tex0, label: 'MainHandWeapon' });
      }
    } else if ((slot === 22 || slot === 14) && mRes0 > 0) {
      // Off-hand weapon / shield -> Attachment ID 2 (Left Hand)
      const fids = idx.mfdByRes.get(mRes0) || [];
      if (fids.length > 0) {
        attachments.push({ attachmentId: 2, modelFid: fids[0], textureFid: tex0, label: 'OffHandWeapon' });
      }
    }
  }

  // Prevent legs/kneepads/boots/tabard clipping through full robes (group 13 >= 2)
  if (hasRobe) {
    equipmentGeosets.set(11, 1);
    equipmentGeosets.set(9, 1);
    equipmentGeosets.set(5, 1);
    equipmentGeosets.set(12, 1);
  }

  // Apply HelmetGeosetData hiding when an actual helm M2 is equipped
  for (const hg of helmHideGroups) {
    if (hg === 32) {
      // Hide face inside closed helm -> neck stump 3201
      equipmentGeosets.set(32, 1);
    } else if (hg === 7) {
      // Hide ears inside helm
      equipmentGeosets.set(7, 1);
    } else {
      // Hide hair (0), facial hair (1, 2, 3), piercings/jewelry (16, 35, 36, 37, 39, 40)
      equipmentGeosets.set(hg, 0);
    }
  }

  return {
    extId,
    bakedSkinFid,
    hairTextureFid,
    capeTextureFid,
    customTextures,
    equipmentGeosets,
    attachments,
  };
}

// ---------------------------------------------------------------------------
// GLB Structural Integrity Verification
// ---------------------------------------------------------------------------

function verifyGlbBuffer(buf) {
  if (!buf || buf.length < 28) throw new Error('GLB buffer too small');
  const magic = buf.readUInt32LE(0);
  const version = buf.readUInt32LE(4);
  const totalLen = buf.readUInt32LE(8);
  if (magic !== 0x46546c67 || version !== 2 || totalLen !== buf.length) {
    throw new Error(`Invalid GLB header (magic=0x${magic.toString(16)}, ver=${version}, len=${totalLen}/${buf.length})`);
  }
  const jsonLen = buf.readUInt32LE(12);
  const jsonType = buf.readUInt32LE(16);
  if (jsonType !== 0x4e4f534a) throw new Error('Missing JSON chunk in GLB');
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));

  const binStart = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binStart);
  const binType = buf.readUInt32LE(binStart + 4);
  if (binType !== 0x004e4942) throw new Error('Missing BIN chunk in GLB');
  if (binStart + 8 + binLen !== buf.length) {
    throw new Error('GLB BIN chunk size mismatch');
  }
  if (!gltf.meshes || gltf.meshes.length === 0 || !gltf.meshes[0].primitives?.length) {
    throw new Error('GLB contains no mesh primitives');
  }
  for (const bv of gltf.bufferViews || []) {
    if (bv.byteOffset + bv.byteLength > binLen) {
      throw new Error(`GLB bufferView out of range (${bv.byteOffset}+${bv.byteLength} > ${binLen})`);
    }
  }
  return gltf;
}

// ---------------------------------------------------------------------------
// Fast Cloudflare R2 Direct REST Uploader (with Wrangler OAuth + CLI fallback)
// ---------------------------------------------------------------------------

const r2Auth = {
  token: null,
  accountId: null,
  expiresAt: 0,
  ready: false,
};

function readWranglerOAuthToken() {
  const candidates = [
    path.join(os.homedir(), 'Library/Preferences/.wrangler/config/default.toml'),
    path.join(os.homedir(), '.config/.wrangler/config/default.toml'),
  ];
  for (const p of candidates) {
    if (!fs.existsSync(p)) continue;
    const txt = fs.readFileSync(p, 'utf8');
    const tok = txt.match(/oauth_token\s*=\s*"([^"]+)"/)?.[1];
    const exp = txt.match(/expiration_time\s*=\s*"([^"]+)"/)?.[1];
    if (tok) {
      return { token: tok, expiresAt: exp ? Date.parse(exp) : Date.now() + 1800_000 };
    }
  }
  return null;
}

const CACHED_WRANGLER_BIN = '/tmp/npm-cache-fix/_npx/32026684e21afda6/node_modules/wrangler/bin/wrangler.js';

async function runWranglerCli(wranglerArgs, maxBuffer = 8 * 1024 * 1024) {
  if (fs.existsSync(CACHED_WRANGLER_BIN)) {
    return execFileAsync(process.execPath, [CACHED_WRANGLER_BIN, ...wranglerArgs], { maxBuffer });
  }
  return execFileAsync('npx', ['-y', 'wrangler', ...wranglerArgs], { maxBuffer });
}

async function ensureR2Auth(forceRefresh = false) {
  if (!forceRefresh && r2Auth.ready && r2Auth.token && Date.now() < r2Auth.expiresAt - 120_000) {
    return true;
  }
  let creds = readWranglerOAuthToken();
  if (!creds || Date.now() >= creds.expiresAt - 120_000 || forceRefresh) {
    // Trigger wrangler whoami to refresh OAuth token if expired
    try {
      await runWranglerCli(['whoami'], 4 * 1024 * 1024);
      creds = readWranglerOAuthToken();
    } catch {
      // Keep existing token if refresh failed
    }
  }
  if (!creds?.token) return false;
  r2Auth.token = creds.token;
  r2Auth.expiresAt = creds.expiresAt;

  if (!r2Auth.accountId) {
    const res = await fetch('https://api.cloudflare.com/client/v4/accounts', {
      headers: { Authorization: `Bearer ${r2Auth.token}` },
    });
    if (!res.ok) return false;
    const json = await res.json();
    r2Auth.accountId = json.result?.[0]?.id || null;
  }
  r2Auth.ready = Boolean(r2Auth.token && r2Auth.accountId);
  return r2Auth.ready;
}

async function uploadToR2(bucket, objectKey, localPath, contentType, cacheControl, retries = 4) {
  const body = fs.readFileSync(localPath);
  const canRest = await ensureR2Auth();
  if (canRest) {
    const encodedKey = objectKey.split('/').map(encodeURIComponent).join('/');
    const url = `https://api.cloudflare.com/client/v4/accounts/${r2Auth.accountId}/r2/buckets/${encodeURIComponent(bucket)}/objects/${encodedKey}`;
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${r2Auth.token}`,
            'Content-Type': contentType,
            'Cache-Control': cacheControl,
          },
          body,
        });
        if (res.status === 401 && attempt === 1) {
          await ensureR2Auth(true);
          continue;
        }
        if (res.ok) return;
        const txt = await res.text().catch(() => '');
        if (attempt === retries) throw new Error(`R2 PUT ${objectKey} HTTP ${res.status}: ${txt.slice(0, 180)}`);
      } catch (err) {
        if (attempt === retries) throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
    return;
  }

  // Fallback to wrangler CLI (preferring cached binary)
  await runWranglerCli([
    'r2', 'object', 'put',
    `${bucket}/${objectKey}`,
    '--file', localPath,
    '--content-type', contentType,
    '--cache-control', cacheControl,
    '--remote',
  ]);
}

// ---------------------------------------------------------------------------
// Manifest Writers (`src/boss-3d-manifest.js` & `src/showcase-3d-manifest.js`)
// ---------------------------------------------------------------------------

function generateBossManifestModule(baseUrl, manifestEntries) {
  const sortedKeys = Object.keys(manifestEntries).sort((a, b) => Number(a) - Number(b));
  const lines = sortedKeys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(manifestEntries[k])}`);

  return `// Auto-generated by scripts/extract-boss-models.mjs
// Live 3D boss GLB catalog hosted on Cloudflare R2 (${baseUrl}).

export const BOSS_3D_BASE_URL = ${JSON.stringify(baseUrl)};

export const BOSS_3D_MANIFEST_URL = \`\${BOSS_3D_BASE_URL}/manifest.json\`;

export const boss3DManifest = {
${lines.join(',\n')}
};

/**
 * Resolve the 3D model metadata & full GLB URL for a journal encounter boss ID.
 * Returns null if this boss does not yet have an extracted 3D GLB model.
 *
 * @param {number|string} bossId
 */
export function getBoss3DEntry(bossId) {
  const key = String(bossId ?? '');
  const entry = boss3DManifest[key];
  if (!entry) return null;
  const resolved = {
    ...entry,
    bossId: Number(key),
    url: \`\${BOSS_3D_BASE_URL}/\${entry.file}\`,
  };
  if (Array.isArray(entry.models) && entry.models.length > 0) {
    resolved.models = entry.models.map((m) => ({
      ...m,
      url: \`\${BOSS_3D_BASE_URL}/\${m.file}\`,
    }));
  }
  return resolved;
}

export function hasBoss3DModel(bossId) {
  return Boolean(boss3DManifest[String(bossId ?? '')]);
}
`;
}

function generateShowcaseManifestModule(baseUrl, entries, aliasMap) {
  const sortedKeys = Object.keys(entries).sort();
  const lines = sortedKeys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(entries[k])}`);

  return `// Auto-generated by scripts/extract-boss-models.mjs
// Live 3D Character Saga Hero, Starship & Monument showcase catalog hosted on Cloudflare R2 (${baseUrl}).

export const SHOWCASE_3D_BASE_URL = ${JSON.stringify(baseUrl)};

export const SHOWCASE_3D_MANIFEST_URL = \`\${SHOWCASE_3D_BASE_URL}/showcase-manifest.json\`;

export const showcase3DManifest = {
${lines.join(',\n')}
};

export const showcase3DAliases = ${JSON.stringify(aliasMap, null, 2)};

/**
 * Resolve a 3D showcase entry (hero, starship, or monument) by slug or alias.
 *
 * @param {string} slugOrAlias
 */
export function getShowcase3DEntry(slugOrAlias) {
  const raw = String(slugOrAlias ?? '').trim().toLowerCase();
  const slug = showcase3DManifest[raw] ? raw : showcase3DAliases[raw];
  const entry = slug ? showcase3DManifest[slug] : null;
  if (!entry) return null;
  return {
    ...entry,
    slug,
    url: \`\${SHOWCASE_3D_BASE_URL}/\${entry.file}\`,
  };
}

export function hasShowcase3DModel(slugOrAlias) {
  return Boolean(getShowcase3DEntry(slugOrAlias));
}

export function listShowcase3DEntries(category = null) {
  return Object.entries(showcase3DManifest)
    .filter(([, entry]) => !category || entry.category === category)
    .map(([slug, entry]) => ({
      ...entry,
      slug,
      url: \`\${SHOWCASE_3D_BASE_URL}/\${entry.file}\`,
    }));
}
`;
}

// ---------------------------------------------------------------------------
// Single Creature Conversion Helper
// ---------------------------------------------------------------------------

function applyCuratedFraming(bossId, entry, stats) {
  const framing = CURATED_FRAMING[Number(bossId)];
  if (!framing) return entry;

  const animDetails = stats.animationDetails || [];
  let splashClip = entry.splashClip;
  let splashTime = entry.splashTime;

  if (framing.splashClip) {
    const match = animDetails.find((a) => a.name === framing.splashClip);
    if (match) {
      splashClip = match.name;
      splashTime = typeof framing.splashTime === 'number'
        ? Number(Math.max(0, Math.min(match.duration * 0.95, framing.splashTime)).toFixed(3))
        : Number((match.duration * 0.42).toFixed(3));
    }
  }

  return {
    ...entry,
    splashClip,
    splashTime,
    cameraYaw: framing.cameraYaw,
    cameraPitch: framing.cameraPitch,
    zoomScale: framing.zoomScale,
    lighting: framing.lighting,
  };
}

/**
 * Resolve WoW's canonical creature scale factor (`CreatureDisplayInfo.CreatureModelScale *
 * CreatureModelData.ModelScale`) so exported heights match true in-game encounter scale
 * instead of unscaled raw M2 vertex coordinates.
 */
function resolveDb2ModelScale(cdiId, m2FileDataId, idx) {
  if (!idx) return 1;
  const cdi = cdiId ? idx.cdiMap.get(Number(cdiId)) : null;
  const cmd = cdi
    ? idx.cmdMap.get(Number(cdi.ModelID))
    : (m2FileDataId ? idx.cmdByFid?.get(Number(m2FileDataId)) : null);
  const cdiScale = Number(cdi?.CreatureModelScale);
  const cmdScale = Number(cmd?.ModelScale);
  const s1 = Number.isFinite(cdiScale) && cdiScale > 0 ? cdiScale : 1;
  const s2 = Number.isFinite(cmdScale) && cmdScale > 0 ? cmdScale : 1;
  return s1 * s2;
}

/**
 * Calibrate height & radius proportionally using either a canonical world-height override
 * (for miniature/battle-pet/skybox M2s) or WoW's DB2 model scale factor.
 */
function calibrateDimensions(rawHeight, rawRadius, { scale = 1, heightOverride = null } = {}) {
  const baseH = Number(rawHeight) > 0 ? Number(rawHeight) : 0.1;
  const baseR = Number(rawRadius) > 0 ? Number(rawRadius) : baseH * 0.6;
  if (Number.isFinite(heightOverride) && heightOverride > 0) {
    const ratio = baseR / baseH;
    return {
      height: Number(heightOverride.toFixed(3)),
      radius: Number((heightOverride * ratio).toFixed(3)),
    };
  }
  const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
  return {
    height: Number((baseH * s).toFixed(3)),
    radius: Number((baseR * s).toFixed(3)),
  };
}

async function extractSingleCreature({
  bossId,
  labelName,
  cdiId,
  idx,
  opts,
  relFile,
  isSubModel = false,
}) {
  const cdi = idx.cdiMap.get(cdiId);
  if (!cdi) throw new Error(`Missing CreatureDisplayInfo ${cdiId}`);
  const modelId = Number(cdi.ModelID);
  const cmd = idx.cmdMap.get(modelId);
  if (!cmd || !Number(cmd.FileDataID)) {
    throw new Error(`Missing CreatureModelData ${modelId}`);
  }

  const m2FileDataId = Number(cmd.FileDataID);
  const textureVariations = [
    Number(cdi.TextureVariationFileDataID_0) || 0,
    Number(cdi.TextureVariationFileDataID_1) || 0,
    Number(cdi.TextureVariationFileDataID_2) || 0,
    Number(cdi.TextureVariationFileDataID_3) || 0,
  ];
  const geosetOverrides = idx.geosetByCdi.get(cdiId) || new Map();
  const baseHumanoidInfo = resolveHumanoidInfo(cdi, idx, m2FileDataId);

  // Merge verified flagship signature weapons for primary boss model without duplicating occupied slots
  const sigWeapons = !isSubModel ? (SIGNATURE_BOSS_WEAPONS[Number(bossId)] || null) : null;
  let effectiveHumanoidInfo = baseHumanoidInfo;
  if (sigWeapons?.length) {
    const existingAtts = baseHumanoidInfo?.attachments ? [...baseHumanoidInfo.attachments] : [];
    const occupied = new Set(existingAtts.map((a) => a.attachmentId));
    for (const w of sigWeapons) {
      if (!occupied.has(w.attachmentId)) {
        existingAtts.push(w);
        occupied.add(w.attachmentId);
      }
    }
    effectiveHumanoidInfo = baseHumanoidInfo
      ? { ...baseHumanoidInfo, attachments: existingAtts }
      : {
          extId: 0,
          bakedSkinFid: 0,
          capeTextureFid: 0,
          equipmentGeosets: new Map(),
          attachments: existingAtts,
        };
  }

  const { glbBuffer, stats } = await convertBossM2ToGlb({
    bossId,
    bossName: labelName,
    m2FileDataId,
    textureVariations,
    geosetOverrides,
    humanoidInfo: effectiveHumanoidInfo,
    fetchCASC,
    maxTextureSize: opts.maxTextureSize,
    webpQuality: opts.webpQuality,
  });

  verifyGlbBuffer(glbBuffer);
  const outPath = path.join(opts.outDir, relFile);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, glbBuffer);

  const db2Scale = resolveDb2ModelScale(cdiId, m2FileDataId, idx);
  const heightOverride = !isSubModel ? (BOSS_HEIGHT_OVERRIDES[Number(bossId)] ?? null) : null;
  const calibrated = calibrateDimensions(stats.height, stats.radius, { scale: db2Scale, heightOverride });
  const calibratedStats = {
    ...stats,
    height: calibrated.height,
    radius: calibrated.radius,
  };

  return {
    stats: calibratedStats,
    humanoid: Boolean(baseHumanoidInfo),
    bakedSkin: Boolean(baseHumanoidInfo?.bakedSkinFid),
    attachedMeshes: stats.attachedMeshes || 0,
    m2Emitters: stats.m2Emitters || 0,
    outPath,
  };
}

// ---------------------------------------------------------------------------
// Resumable Manifest & Upload State Persistence
// ---------------------------------------------------------------------------

async function loadExistingManifest(outDir, baseUrl) {
  const localPath = path.join(outDir, 'manifest.json');
  let merged = {};
  if (fs.existsSync(localPath)) {
    try {
      const json = JSON.parse(fs.readFileSync(localPath, 'utf8'));
      merged = { ...(json.bosses || json) };
    } catch { /* ignore corrupt local */ }
  }
  // Also merge live R2 manifest if local is empty
  if (Object.keys(merged).length === 0 && baseUrl) {
    try {
      const res = await fetch(`${baseUrl}/manifest.json`);
      if (res.ok) {
        const json = await res.json();
        merged = { ...(json.bosses || json) };
      }
    } catch { /* offline / first run */ }
  }
  return merged;
}

function loadUploadedSizes(outDir) {
  const p = path.join(outDir, '.uploaded-sizes.json');
  if (!fs.existsSync(p)) return {};
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return {};
  }
}

function saveUploadedSizes(outDir, uploadedSizes) {
  fs.writeFileSync(path.join(outDir, '.uploaded-sizes.json'), JSON.stringify(uploadedSizes, null, 2));
}

function persistManifests(outDir, baseUrl, manifestEntries, writeJs, showcaseMeta = null) {
  const manifestJsonPath = path.join(outDir, 'manifest.json');
  let prevShowcase = null;
  let prevShowcaseAliases = null;
  if (!showcaseMeta && fs.existsSync(manifestJsonPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(manifestJsonPath, 'utf8'));
      if (prev.showcase) prevShowcase = prev.showcase;
      if (prev.showcaseAliases) prevShowcaseAliases = prev.showcaseAliases;
    } catch { /* ignore */ }
  }

  const manifestJson = {
    version: 3,
    generatedAt: new Date().toISOString(),
    baseUrl,
    count: Object.keys(manifestEntries).length,
    bosses: manifestEntries,
  };
  const finalShowcase = showcaseMeta?.entries || prevShowcase;
  const finalShowcaseAliases = showcaseMeta?.aliases || prevShowcaseAliases;
  if (finalShowcase) manifestJson.showcase = finalShowcase;
  if (finalShowcaseAliases) manifestJson.showcaseAliases = finalShowcaseAliases;

  fs.writeFileSync(manifestJsonPath, JSON.stringify(manifestJson));

  if (writeJs) {
    const jsPath = path.join(REPO_ROOT, 'src', 'boss-3d-manifest.js');
    fs.writeFileSync(jsPath, generateBossManifestModule(baseUrl, manifestEntries));
  }
  return manifestJsonPath;
}

// ---------------------------------------------------------------------------
// Showcase Extraction Mode
// ---------------------------------------------------------------------------

function verifyGlbMeshQuality(buf) {
  const gltf = verifyGlbBuffer(buf);
  const jsonLen = buf.readUInt32LE(12);
  const binStart = 20 + jsonLen + 8;

  let totalTris = 0;
  let longEdgeTris = 0;

  for (const mesh of gltf.meshes || []) {
    for (const prim of mesh.primitives || []) {
      const posIdx = prim.attributes?.POSITION;
      const idxAccIdx = prim.indices;
      if (posIdx === undefined || idxAccIdx === undefined) continue;
      const posAcc = gltf.accessors[posIdx];
      const posBv = gltf.bufferViews[posAcc.bufferView];
      const posOff = binStart + (posBv.byteOffset || 0) + (posAcc.byteOffset || 0);
      const pos = new Float32Array(buf.buffer, buf.byteOffset + posOff, posAcc.count * 3);

      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i], y = pos[i + 1], z = pos[i + 2];
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
      const diag = Math.hypot(maxX - minX, maxY - minY, maxZ - minZ);
      if (!Number.isFinite(diag) || diag <= 0) continue;
      const edgeThresh = diag * 0.6;

      const idxAcc = gltf.accessors[idxAccIdx];
      const idxBv = gltf.bufferViews[idxAcc.bufferView];
      const idxOff = binStart + (idxBv.byteOffset || 0) + (idxAcc.byteOffset || 0);
      const indices = idxAcc.componentType === 5125
        ? new Uint32Array(buf.buffer, buf.byteOffset + idxOff, idxAcc.count)
        : new Uint16Array(buf.buffer, buf.byteOffset + idxOff, idxAcc.count);

      for (let i = 0; i + 2 < indices.length; i += 3) {
        const a = indices[i] * 3;
        const b = indices[i + 1] * 3;
        const c = indices[i + 2] * 3;
        const e0 = Math.hypot(pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]);
        const e1 = Math.hypot(pos[b] - pos[c], pos[b + 1] - pos[c + 1], pos[b + 2] - pos[c + 2]);
        const e2 = Math.hypot(pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]);
        totalTris++;
        if (Math.max(e0, e1, e2) > edgeThresh) longEdgeTris++;
      }
    }
  }

  const longEdgePct = totalTris > 0 ? (longEdgeTris / totalTris) * 100 : 0;
  return {
    gltf,
    totalTris,
    longEdgeTris,
    longEdgePct: Number(longEdgePct.toFixed(2)),
    imageCount: (gltf.images || []).length,
  };
}

async function runShowcaseExtraction(opts, manifestEntries, uploadedSizes) {
  const slugFilter = opts.showcaseSlugs && opts.showcaseSlugs.size > 0 ? opts.showcaseSlugs : null;
  console.log(
    slugFilter
      ? `\n[showcase] Extracting ${slugFilter.size} targeted showcase slug(s): ${[...slugFilter].join(', ')}...`
      : `\n[showcase] Extracting ${SHOWCASE_SPECS.length} showcase heroes, weapons, mounts, world bosses, starships & monuments...`,
  );
  const showcaseEntries = {};
  const aliasMap = {};
  const toUpload = [];
  const failures = [];
  const qualityWarnings = [];

  if (slugFilter) {
    const existingMod = await import(new URL('../src/showcase-3d-manifest.js', import.meta.url));
    Object.assign(showcaseEntries, structuredClone(existingMod.showcase3DManifest || {}));
  }

  const activeSpecs = slugFilter
    ? SHOWCASE_SPECS.filter((s) => slugFilter.has(s.slug.toLowerCase()))
    : SHOWCASE_SPECS;

  // Load DB2 tables if any active showcase entry resolves full humanoid/equipment metadata via CDI
  let db2Idx = null;
  if (activeSpecs.some((s) => s.useDb2Cdi || (!s.wmoFileDataId && !s.bossIdAlias && !s.showcaseSlugAlias))) {
    console.log(`[showcase] Loading DB2 tables from ${DB2_DIR} for humanoid showcase heroes...`);
    const db2 = await loadDB2Tables();
    db2Idx = buildDb2Indexes(db2);
  }

  // First pass: register aliases & boss aliases, extract direct models in parallel, then resolve showcaseSlugAlias
  for (const spec of SHOWCASE_SPECS) {
    for (const al of spec.aliases || []) {
      aliasMap[al.toLowerCase()] = spec.slug;
    }
  }

  const directSpecs = [];
  const slugAliasSpecs = [];

  for (const spec of activeSpecs) {
    if (spec.bossIdAlias) {
      const bossEntry = manifestEntries[String(spec.bossIdAlias)];
      if (bossEntry) {
        let src = bossEntry;
        if (typeof spec.bossSubIndex === 'number') {
          const sub = Array.isArray(bossEntry.models)
            ? bossEntry.models.find((m) => Number(m.index) === spec.bossSubIndex)
            : null;
          if (!sub) {
            failures.push({ slug: spec.slug, reason: `Boss alias ${spec.bossIdAlias} sub-model #${spec.bossSubIndex} not in manifest` });
            continue;
          }
          src = sub;
        }
        showcaseEntries[spec.slug] = {
          file: src.file,
          name: spec.name,
          category: spec.category,
          bossId: spec.bossIdAlias,
          sizeBytes: src.sizeBytes,
          animations: src.animations,
          splashClip: src.splashClip,
          splashTime: src.splashTime,
          height: src.height,
          radius: src.radius,
          yOffset: src.yOffset || 0,
          hv: HEIGHT_CALIBRATION_VERSION,
          lighting: spec.lighting || bossEntry.lighting || 'gold',
        };
        if (spec.backdrop) showcaseEntries[spec.slug].backdrop = spec.backdrop;
        if (typeof spec.bossSubIndex === 'number') showcaseEntries[spec.slug].bossSubIndex = spec.bossSubIndex;
        if (src.m2Emitters > 0) showcaseEntries[spec.slug].m2Emitters = src.m2Emitters;
        continue;
      }
      failures.push({ slug: spec.slug, reason: `Boss alias ${spec.bossIdAlias} not in manifest` });
      continue;
    }
    if (spec.showcaseSlugAlias) {
      slugAliasSpecs.push(spec);
    } else {
      directSpecs.push(spec);
    }
  }

  const extractLimiter = new ConcurrencyLimiter(opts.concurrency || 6);
  await Promise.all(
    directSpecs.map((spec) => extractLimiter.run(async () => {
      const relFile = `showcase/${spec.slug}.glb`;
      const outPath = path.join(opts.outDir, relFile);
      try {
        const t0 = Date.now();
        let glbBuffer;
        let stats;
        let resolvedM2Fid = spec.m2FileDataId || 0;

        if (spec.wmoFileDataId) {
          const out = await convertWmoToGlb({
            bossName: spec.name,
            wmoFileDataId: spec.wmoFileDataId,
            groupFileDataIds: spec.groupFileDataIds || null,
            rotateYDeg: spec.rotateYDeg || 0,
            fetchCASC,
            maxTextureSize: opts.maxTextureSize,
            webpQuality: opts.webpQuality,
          });
          glbBuffer = out.glbBuffer;
          stats = out.stats;
        } else {
          let textureVariations = spec.textureVariations || [];
          let geosetOverrides = new Map(
            Object.entries(spec.geosetOverrides || {}).map(([k, v]) => [Number(k), Number(v)]),
          );
          let humanoidInfo = null;

          if (spec.useDb2Cdi && spec.cdiId && db2Idx) {
            const cdi = db2Idx.cdiMap.get(spec.cdiId);
            if (!cdi) throw new Error(`Missing CDI ${spec.cdiId}`);
            const cmd = db2Idx.cmdMap.get(Number(cdi.ModelID));
            if (!cmd || !Number(cmd.FileDataID)) throw new Error(`Missing CMD ${cdi.ModelID}`);
            resolvedM2Fid = Number(cmd.FileDataID);
            if (!textureVariations.length) {
              textureVariations = [
                Number(cdi.TextureVariationFileDataID_0) || 0,
                Number(cdi.TextureVariationFileDataID_1) || 0,
                Number(cdi.TextureVariationFileDataID_2) || 0,
                Number(cdi.TextureVariationFileDataID_3) || 0,
              ];
            }
            const cdiGeo = db2Idx.geosetByCdi.get(spec.cdiId);
            if (cdiGeo) {
              for (const [g, v] of cdiGeo) {
                if (!geosetOverrides.has(g)) geosetOverrides.set(g, v);
              }
            }
            humanoidInfo = resolveHumanoidInfo(cdi, db2Idx);
          }

          if (spec.attachments?.length) {
            const existingAtts = humanoidInfo?.attachments ? [...humanoidInfo.attachments] : [];
            const occupied = new Set(existingAtts.map((a) => a.attachmentId));
            for (const w of spec.attachments) {
              if (!occupied.has(w.attachmentId)) {
                existingAtts.push(w);
                occupied.add(w.attachmentId);
              }
            }
            humanoidInfo = humanoidInfo
              ? { ...humanoidInfo, attachments: existingAtts }
              : {
                  extId: 0,
                  bakedSkinFid: 0,
                  hairTextureFid: 0,
                  capeTextureFid: 0,
                  equipmentGeosets: new Map(),
                  attachments: existingAtts,
                };
          }

          const out = await convertBossM2ToGlb({
            bossId: 0,
            bossName: spec.name,
            m2FileDataId: resolvedM2Fid,
            textureVariations,
            geosetOverrides,
            humanoidInfo,
            skipSubmeshes: spec.skipSubmeshes || null,
            uprightWeapon: Boolean(spec.uprightWeapon),
            rotateYDeg: spec.rotateYDeg || 0,
            fetchCASC,
            maxTextureSize: opts.maxTextureSize,
            webpQuality: opts.webpQuality,
          });
          glbBuffer = out.glbBuffer;
          stats = out.stats;
        }

        const q = verifyGlbMeshQuality(glbBuffer);
        if (q.imageCount === 0 || q.longEdgePct >= 2.0) {
          qualityWarnings.push({ slug: spec.slug, longEdgePct: q.longEdgePct, images: q.imageCount, tris: q.totalTris });
        }

        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, glbBuffer);

        const db2Scale = spec.wmoFileDataId
          ? 1
          : resolveDb2ModelScale(spec.cdiId, resolvedM2Fid, db2Idx);
        const totalScale = (Number.isFinite(spec.heightScale) && spec.heightScale > 0 ? spec.heightScale : 1) * db2Scale;
        const calibrated = calibrateDimensions(stats.height, stats.radius, {
          scale: totalScale,
          heightOverride: spec.heightOverride ?? null,
        });

        const entry = {
          file: relFile,
          name: spec.name,
          category: spec.category,
          ...(spec.wmoFileDataId ? { wmoFileDataId: spec.wmoFileDataId } : { m2FileDataId: resolvedM2Fid }),
          sizeBytes: stats.sizeBytes,
          animations: stats.animations,
          splashClip: stats.splashClip,
          splashTime: stats.splashTime,
          height: calibrated.height,
          radius: calibrated.radius,
          yOffset: stats.yOffset,
          hv: HEIGHT_CALIBRATION_VERSION,
          ...(spec.rv ? { rv: spec.rv } : {}),
          lighting: spec.lighting || 'gold',
        };
        if (spec.backdrop) entry.backdrop = spec.backdrop;
        if (spec.cdiId) entry.cdiId = spec.cdiId;
        if (stats.m2Emitters > 0) entry.m2Emitters = stats.m2Emitters;
        showcaseEntries[spec.slug] = entry;
        toUpload.push({ key: relFile, localPath: outPath, sizeBytes: stats.sizeBytes });
        console.log(
          `[showcase:ok]    ${spec.slug.padEnd(26)} | ${spec.category.padEnd(10)} | ` +
          `${(stats.sizeBytes / 1024).toFixed(1).padStart(7)} KB | v=${String(stats.vertices).padStart(5)} t=${String(q.totalTris).padStart(5)} ` +
          `le=${String(q.longEdgePct).padStart(4)}% tex=${q.imageCount} emit=${stats.m2Emitters} anims=${stats.animations.length} h=${stats.height} r=${stats.radius} (${Date.now() - t0}ms)`,
        );
      } catch (err) {
        console.error(`[showcase:err]   ${spec.slug}: ${err.message}`);
        failures.push({ slug: spec.slug, reason: err.message });
      }
    })),
  );

  // Resolve showcaseSlugAlias entries now that direct specs finished
  for (const spec of slugAliasSpecs) {
    const src = showcaseEntries[spec.showcaseSlugAlias];
    if (src) {
      showcaseEntries[spec.slug] = {
        ...src,
        name: spec.name,
        category: spec.category,
        lighting: spec.lighting || src.lighting || 'gold',
      };
      if (spec.backdrop) showcaseEntries[spec.slug].backdrop = spec.backdrop;
    } else {
      failures.push({ slug: spec.slug, reason: `Showcase alias ${spec.showcaseSlugAlias} not yet resolved` });
    }
  }

  if (qualityWarnings.length > 0) {
    console.warn(`[showcase:quality] ${qualityWarnings.length} warnings:`, qualityWarnings);
  } else {
    console.log('[showcase:quality] ALL extracted showcase GLBs passed (<2% long-edge triangles & >=1 texture)!');
  }

  const showcaseJson = {
    version: 3,
    generatedAt: new Date().toISOString(),
    baseUrl: opts.baseUrl,
    count: Object.keys(showcaseEntries).length,
    entries: showcaseEntries,
    aliases: aliasMap,
  };
  const showcaseJsonPath = path.join(opts.outDir, 'showcase-manifest.json');
  fs.writeFileSync(showcaseJsonPath, JSON.stringify(showcaseJson, null, 2));

  const jsPath = path.join(REPO_ROOT, 'src', 'showcase-3d-manifest.js');
  fs.writeFileSync(jsPath, generateShowcaseManifestModule(opts.baseUrl, showcaseEntries, aliasMap));
  console.log(`[showcase] Wrote ${jsPath} (${showcaseJson.count} entries, failures=${failures.length})`);

  // Also embed showcase + showcaseAliases inside manifest.json (preserving all bosses)
  const manifestJsonPath = persistManifests(opts.outDir, opts.baseUrl, manifestEntries, false, {
    entries: showcaseEntries,
    aliases: aliasMap,
  });

  if (opts.upload) {
    const uploadLimiter = new ConcurrencyLimiter(opts.uploadConcurrency);
    let uploaded = 0;
    await Promise.all(
      toUpload.map((item) => uploadLimiter.run(async () => {
        if (!opts.forceUpload && uploadedSizes[item.key] === item.sizeBytes) return;
        await uploadToR2(opts.bucket, item.key, item.localPath, 'model/gltf-binary', 'public, max-age=31536000, immutable');
        uploadedSizes[item.key] = item.sizeBytes;
        uploaded++;
      })),
    );
    await uploadToR2(opts.bucket, 'showcase-manifest.json', showcaseJsonPath, 'application/json', 'public, max-age=300');
    await uploadToR2(opts.bucket, 'manifest.json', manifestJsonPath, 'application/json', 'public, max-age=300');
    saveUploadedSizes(opts.outDir, uploadedSizes);
    console.log(`[r2] Uploaded ${uploaded} showcase GLBs + showcase-manifest.json + manifest.json`);
  }

  return { count: showcaseJson.count, failures, qualityWarnings };
}

// ---------------------------------------------------------------------------
// CLI Argument Parser & Main Pipeline
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = {
    mode: 'flagships', // 'flagships' | 'raids' | 'dungeons' | 'all' | 'showcase' | 'custom'
    bossIds: null,
    showcaseSlugs: null,
    outDir: '/tmp/wow-boss-glbs',
    bucket: 'wowcosmos-models',
    baseUrl: 'https://models.wowcosmos.com',
    upload: false,
    writeManifest: false,
    force: false,
    upgrade: false,
    forceUpload: false,
    councils: true,
    maxTextureSize: 1024,
    webpQuality: 84,
    concurrency: 6,
    uploadConcurrency: 12,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--mode' && argv[i + 1]) {
      opts.mode = argv[++i];
    } else if (a === '--bosses' && argv[i + 1]) {
      opts.mode = 'custom';
      opts.bossIds = argv[++i].split(',').map((s) => Number(s.trim())).filter(Number.isFinite);
    } else if (a === '--slugs' && argv[i + 1]) {
      opts.mode = 'showcase';
      opts.showcaseSlugs = new Set(argv[++i].split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
    } else if (a === '--out' && argv[i + 1]) {
      opts.outDir = argv[++i];
    } else if (a === '--bucket' && argv[i + 1]) {
      opts.bucket = argv[++i];
    } else if (a === '--base-url' && argv[i + 1]) {
      opts.baseUrl = argv[++i].replace(/\/+$/, '');
    } else if (a === '--upload') {
      opts.upload = true;
    } else if (a === '--write-manifest') {
      opts.writeManifest = true;
    } else if (a === '--force') {
      opts.force = true;
    } else if (a === '--upgrade') {
      opts.upgrade = true;
    } else if (a === '--force-upload') {
      opts.forceUpload = true;
    } else if (a === '--no-councils') {
      opts.councils = false;
    } else if (a === '--max-tex' && argv[i + 1]) {
      opts.maxTextureSize = Number(argv[++i]) || 1024;
    } else if (a === '--concurrency' && argv[i + 1]) {
      opts.concurrency = Math.max(1, Number(argv[++i]) || 6);
    } else if (a === '--upload-concurrency' && argv[i + 1]) {
      opts.uploadConcurrency = Math.max(1, Number(argv[++i]) || 12);
    }
  }
  return opts;
}

function buildBossCatalogMeta() {
  const bossCatalogMeta = new Map();
  const raidBossIds = [];
  const dungeonBossIds = [];
  const seenRaid = new Set();
  const seenDungeon = new Set();

  // First register raids so dual-listed bosses keep raid metadata
  for (const inst of instanceCatalog) {
    if (inst.kind !== 'raid') continue;
    for (const b of inst.bosses) {
      if (!seenRaid.has(b.id)) {
        seenRaid.add(b.id);
        raidBossIds.push(b.id);
        bossCatalogMeta.set(b.id, {
          name: b.name,
          instanceId: inst.id,
          instanceName: inst.name,
          expansion: inst.expansion,
          kind: 'raid',
        });
      }
    }
  }
  for (const inst of instanceCatalog) {
    if (inst.kind === 'raid') continue;
    for (const b of inst.bosses) {
      if (!bossCatalogMeta.has(b.id)) {
        bossCatalogMeta.set(b.id, {
          name: b.name,
          instanceId: inst.id,
          instanceName: inst.name,
          expansion: inst.expansion,
          kind: 'dungeon',
        });
      }
      if (!seenRaid.has(b.id) && !seenDungeon.has(b.id)) {
        seenDungeon.add(b.id);
        dungeonBossIds.push(b.id);
      }
    }
  }
  return { bossCatalogMeta, raidBossIds, dungeonBossIds };
}

/**
 * Fast, idempotent offline height calibration pass (`--mode calibrate-heights`):
 * Re-calibrates `src/boss-3d-manifest.js` and `src/showcase-3d-manifest.js` using
 * cached WoW DB2 scales (`CreatureDisplayInfo.CreatureModelScale * CreatureModelData.ModelScale`)
 * and canonical world-scale overrides for miniature/battle-pet/skybox M2s without re-extracting GLBs.
 */
async function runHeightCalibration(opts) {
  const { boss3DManifest, BOSS_3D_BASE_URL } = await import('../src/boss-3d-manifest.js');
  const { showcase3DManifest, showcase3DAliases, SHOWCASE_3D_BASE_URL } = await import('../src/showcase-3d-manifest.js');

  console.log(`[calibrate] Loading DB2 tables from ${DB2_DIR}...`);
  const db2 = await loadDB2Tables();
  const idx = buildDb2Indexes(db2);

  const bossEntries = JSON.parse(JSON.stringify(boss3DManifest));
  const showcaseEntries = JSON.parse(JSON.stringify(showcase3DManifest));
  const aliasMap = { ...showcase3DAliases };

  let bossUpdated = 0;
  let subUpdated = 0;
  for (const [bossIdStr, entry] of Object.entries(bossEntries)) {
    const bossId = Number(bossIdStr);
    const rows = (idx.jecByEncounter.get(bossId) || [])
      .slice()
      .sort((a, b) => Number(a.OrderIndex) - Number(b.OrderIndex));
    const c0 = rows[0];
    const cdiId = c0 ? Number(c0.CreatureDisplayInfoID) : 0;
    const heightOverride = BOSS_HEIGHT_OVERRIDES[bossId] ?? null;

    if ((entry.hv || 0) < HEIGHT_CALIBRATION_VERSION || heightOverride != null) {
      const db2Scale = (entry.hv || 0) < HEIGHT_CALIBRATION_VERSION
        ? resolveDb2ModelScale(cdiId, 0, idx)
        : 1;
      const cal = calibrateDimensions(entry.height, entry.radius, {
        scale: db2Scale,
        heightOverride,
      });
      if (cal.height !== entry.height || cal.radius !== entry.radius) bossUpdated++;
      entry.height = cal.height;
      entry.radius = cal.radius;
    }

    if (Array.isArray(entry.models) && (entry.hv || 0) < HEIGHT_CALIBRATION_VERSION) {
      for (const sub of entry.models) {
        const subScale = resolveDb2ModelScale(Number(sub.displayId) || 0, 0, idx);
        const subCal = calibrateDimensions(sub.height, sub.radius, { scale: subScale });
        if (subCal.height !== sub.height || subCal.radius !== sub.radius) subUpdated++;
        sub.height = subCal.height;
        sub.radius = subCal.radius;
      }
    }
    entry.hv = HEIGHT_CALIBRATION_VERSION;
  }

  const specBySlug = new Map(SHOWCASE_SPECS.map((s) => [s.slug, s]));
  let showcaseUpdated = 0;

  // Pass 1: Direct specs & bossIdAlias entries
  for (const [slug, entry] of Object.entries(showcaseEntries)) {
    const spec = specBySlug.get(slug);
    if (spec?.showcaseSlugAlias) continue;

    const prevH = entry.height;
    const prevR = entry.radius;

    if (spec?.bossIdAlias || entry.bossId) {
      const bossKey = String(spec?.bossIdAlias ?? entry.bossId);
      const bossEntry = bossEntries[bossKey];
      if (bossEntry) {
        let src = bossEntry;
        const subIdx = typeof spec?.bossSubIndex === 'number'
          ? spec.bossSubIndex
          : (typeof entry.bossSubIndex === 'number' ? entry.bossSubIndex : null);
        if (subIdx !== null && Array.isArray(bossEntry.models)) {
          src = bossEntry.models.find((m) => Number(m.index) === subIdx) || bossEntry;
        }
        entry.height = src.height;
        entry.radius = src.radius;
      }
    } else {
      const cdiId = spec?.cdiId || entry.cdiId || 0;
      const m2Fid = entry.m2FileDataId || spec?.m2FileDataId || 0;
      const heightOverride = spec?.heightOverride ?? null;
      if ((entry.hv || 0) < HEIGHT_CALIBRATION_VERSION || heightOverride != null) {
        const db2Scale = ((entry.hv || 0) < HEIGHT_CALIBRATION_VERSION && !entry.wmoFileDataId)
          ? resolveDb2ModelScale(cdiId, m2Fid, idx)
          : 1;
        const extraScale = (entry.hv || 0) < HEIGHT_CALIBRATION_VERSION && Number.isFinite(spec?.heightScale) && spec.heightScale > 0
          ? spec.heightScale
          : 1;
        const cal = calibrateDimensions(entry.height, entry.radius, {
          scale: db2Scale * extraScale,
          heightOverride,
        });
        entry.height = cal.height;
        entry.radius = cal.radius;
      }
      if (spec?.cdiId && !entry.cdiId) entry.cdiId = spec.cdiId;
    }

    entry.hv = HEIGHT_CALIBRATION_VERSION;
    if (entry.height !== prevH || entry.radius !== prevR) showcaseUpdated++;
  }

  // Pass 2: showcaseSlugAlias entries copy calibrated dimensions from canonical target
  for (const [slug, entry] of Object.entries(showcaseEntries)) {
    const spec = specBySlug.get(slug);
    if (!spec?.showcaseSlugAlias) continue;
    const src = showcaseEntries[spec.showcaseSlugAlias];
    if (!src) continue;
    const prevH = entry.height;
    const prevR = entry.radius;
    entry.height = src.height;
    entry.radius = src.radius;
    entry.hv = HEIGHT_CALIBRATION_VERSION;
    if (entry.height !== prevH || entry.radius !== prevR) showcaseUpdated++;
  }

  const baseUrl = opts.baseUrl || BOSS_3D_BASE_URL || SHOWCASE_3D_BASE_URL || 'https://models.wowcosmos.com';
  const bossJsPath = path.join(REPO_ROOT, 'src', 'boss-3d-manifest.js');
  const showcaseJsPath = path.join(REPO_ROOT, 'src', 'showcase-3d-manifest.js');
  fs.writeFileSync(bossJsPath, generateBossManifestModule(baseUrl, bossEntries));
  fs.writeFileSync(showcaseJsPath, generateShowcaseManifestModule(baseUrl, showcaseEntries, aliasMap));

  fs.mkdirSync(opts.outDir, { recursive: true });
  const manifestJsonPath = persistManifests(opts.outDir, baseUrl, bossEntries, false, {
    entries: showcaseEntries,
    aliases: aliasMap,
  });
  const showcaseJsonPath = path.join(opts.outDir, 'showcase-manifest.json');
  fs.writeFileSync(showcaseJsonPath, JSON.stringify({
    version: 3,
    generatedAt: new Date().toISOString(),
    baseUrl,
    count: Object.keys(showcaseEntries).length,
    entries: showcaseEntries,
    aliases: aliasMap,
  }, null, 2));

  console.log(
    `[calibrate] Done! Updated ${bossUpdated}/${Object.keys(bossEntries).length} bosses, ` +
    `${subUpdated} sub-models, ${showcaseUpdated}/${Object.keys(showcaseEntries).length} showcase models (hv=${HEIGHT_CALIBRATION_VERSION}).`,
  );

  if (opts.upload) {
    await uploadToR2(opts.bucket, 'showcase-manifest.json', showcaseJsonPath, 'application/json', 'public, max-age=300');
    await uploadToR2(opts.bucket, 'manifest.json', manifestJsonPath, 'application/json', 'public, max-age=300');
    console.log('[r2] Uploaded calibrated manifest.json + showcase-manifest.json');
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.mode === 'calibrate-heights') {
    await runHeightCalibration(opts);
    return;
  }
  fs.mkdirSync(path.join(opts.outDir, 'bosses'), { recursive: true });
  fs.mkdirSync(path.join(opts.outDir, 'showcase'), { recursive: true });

  console.log('[pipeline] Initializing direct Blizzard TACT/CASC CDN...');
  await initCASC();

  const manifestEntries = await loadExistingManifest(opts.outDir, opts.baseUrl);
  const uploadedSizes = loadUploadedSizes(opts.outDir);
  console.log(`[pipeline] Loaded existing manifest with ${Object.keys(manifestEntries).length} bosses.`);

  if (opts.mode === 'showcase') {
    await runShowcaseExtraction(opts, manifestEntries, uploadedSizes);
    console.log('[casc-stats]', getCASCStats());
    return;
  }

  console.log(`[pipeline] Loading DB2 tables from ${DB2_DIR}...`);
  const db2 = await loadDB2Tables();
  const idx = buildDb2Indexes(db2);
  const { bossCatalogMeta, raidBossIds, dungeonBossIds } = buildBossCatalogMeta();

  let targetBossIds = [];
  if (opts.mode === 'custom') {
    targetBossIds = opts.bossIds || [];
  } else if (opts.mode === 'flagships') {
    targetBossIds = [...PHASE0_FLAGSHIP_BOSS_IDS];
  } else if (opts.mode === 'raids') {
    targetBossIds = [...raidBossIds];
  } else if (opts.mode === 'dungeons') {
    targetBossIds = [...dungeonBossIds];
  } else if (opts.mode === 'all') {
    // Priority order: Flagships -> All Raids -> All Dungeons
    const ordered = [];
    const seen = new Set();
    for (const id of [...PHASE0_FLAGSHIP_BOSS_IDS, ...raidBossIds, ...dungeonBossIds]) {
      if (!seen.has(id)) {
        seen.add(id);
        ordered.push(id);
      }
    }
    targetBossIds = ordered;
  }

  console.log(`[pipeline] Mode=${opts.mode} | Targets=${targetBossIds.length} | Concurrency=${opts.concurrency} | Councils=${opts.councils}`);

  const extractLimiter = new ConcurrencyLimiter(opts.concurrency);
  const uploadLimiter = new ConcurrencyLimiter(opts.uploadConcurrency);
  const pendingUploads = [];
  const failures = [];
  let processed = 0;
  let skipped = 0;
  let extracted = 0;
  let humanoidsExtracted = 0;
  let councilSubExtracted = 0;
  let emittersTotal = 0;
  let uploadedCount = 0;
  let lastCheckpoint = 0;
  const runStart = Date.now();

  const scheduleUpload = (key, localPath, sizeBytes) => {
    if (!opts.upload) return;
    if (!opts.forceUpload && uploadedSizes[key] === sizeBytes) return;
    const p = uploadLimiter.run(async () => {
      await uploadToR2(opts.bucket, key, localPath, 'model/gltf-binary', 'public, max-age=31536000, immutable');
      uploadedSizes[key] = sizeBytes;
      uploadedCount++;
    }).catch((err) => {
      console.error(`[r2:err] ${key}: ${err.message}`);
    });
    pendingUploads.push(p);
  };

  await Promise.all(
    targetBossIds.map((bossId) => extractLimiter.run(async () => {
      const key = String(bossId);
      const existing = manifestEntries[key];
      const meta = bossCatalogMeta.get(bossId);
      const isRaid = meta?.kind === 'raid';

      // Resumable skip logic
      if (existing && !opts.force) {
        const alreadyUpgraded = existing.p >= 3;
        if (!opts.upgrade || alreadyUpgraded) {
          // Ensure already-extracted local file is uploaded if missing from uploadedSizes
          const localFile = path.join(opts.outDir, existing.file);
          if (opts.upload && fs.existsSync(localFile) && uploadedSizes[existing.file] !== existing.sizeBytes) {
            scheduleUpload(existing.file, localFile, existing.sizeBytes);
          }
          if (opts.upload && Array.isArray(existing.models)) {
            for (const sub of existing.models) {
              const subLocal = path.join(opts.outDir, sub.file);
              if (fs.existsSync(subLocal) && uploadedSizes[sub.file] !== sub.sizeBytes) {
                scheduleUpload(sub.file, subLocal, sub.sizeBytes);
              }
            }
          }
          skipped++;
          processed++;
          return;
        }
      }

      const creatures = (idx.jecByEncounter.get(bossId) || [])
        .sort((a, b) => Number(a.OrderIndex) - Number(b.OrderIndex));
      let c0 = creatures[0];
      if (!c0 && SYNTHETIC_CLASSIC_BOSS_CDI[bossId]) {
        c0 = { CreatureDisplayInfoID: SYNTHETIC_CLASSIC_BOSS_CDI[bossId], OrderIndex: 0, Name_lang: meta?.name };
      }
      if (!c0) {
        failures.push({ bossId, name: meta?.name, kind: meta?.kind, reason: 'No JournalEncounterCreature entry' });
        processed++;
        return;
      }

      const cdiId = Number(c0.CreatureDisplayInfoID);
      const bossName = meta?.name || c0.Name_lang || `Boss ${bossId}`;
      const relFile = `bosses/${bossId}.glb`;

      try {
        const t0 = Date.now();
        const res = await extractSingleCreature({
          bossId,
          labelName: bossName,
          cdiId,
          idx,
          opts,
          relFile,
        });

        let entry = {
          file: relFile,
          name: bossName,
          instanceId: meta?.instanceId || null,
          expansion: meta?.expansion || null,
          sizeBytes: res.stats.sizeBytes,
          animations: res.stats.animations,
          splashClip: res.stats.splashClip,
          splashTime: res.stats.splashTime,
          height: res.stats.height,
          radius: res.stats.radius,
          yOffset: res.stats.yOffset,
          hv: HEIGHT_CALIBRATION_VERSION,
          p: 3, // Phase 3 pipeline version marker
        };
        if (res.humanoid) {
          entry.humanoid = true;
          humanoidsExtracted++;
        }
        if (res.m2Emitters > 0) {
          entry.m2Emitters = res.m2Emitters;
          emittersTotal += res.m2Emitters;
        }
        entry = applyCuratedFraming(bossId, entry, res.stats);

        scheduleUpload(relFile, res.outPath, res.stats.sizeBytes);

        // Phase 2: Multi-creature council sub-models (OrderIndex > 0, deduplicated by CreatureDisplayInfoID)
        if (opts.councils && isRaid && creatures.length > 1) {
          const seenCdis = new Set([cdiId]);
          const maxExtra = ICONIC_COUNCIL_BOSS_IDS.has(bossId) ? 9 : 3;
          const extraCreatures = [];
          for (let ci = 1; ci < creatures.length && extraCreatures.length < maxExtra; ci++) {
            const subCdi = Number(creatures[ci].CreatureDisplayInfoID);
            if (!subCdi || seenCdis.has(subCdi)) continue;
            seenCdis.add(subCdi);
            extraCreatures.push(creatures[ci]);
          }

          if (extraCreatures.length > 0) {
            const subModels = [];
            for (const subRow of extraCreatures) {
              const subOrd = Number(subRow.OrderIndex);
              const subCdi = Number(subRow.CreatureDisplayInfoID);
              const subName = subRow.Name_lang || `${bossName} #${subOrd}`;
              const subRelFile = `bosses/${bossId}-${subOrd}.glb`;
              try {
                const subRes = await extractSingleCreature({
                  bossId,
                  labelName: subName,
                  cdiId: subCdi,
                  idx,
                  opts,
                  relFile: subRelFile,
                  isSubModel: true,
                });
                subModels.push({
                  index: subOrd,
                  displayId: subCdi,
                  name: subName,
                  file: subRelFile,
                  sizeBytes: subRes.stats.sizeBytes,
                  animations: subRes.stats.animations,
                  splashClip: subRes.stats.splashClip,
                  splashTime: subRes.stats.splashTime,
                  height: subRes.stats.height,
                  radius: subRes.stats.radius,
                  yOffset: subRes.stats.yOffset,
                });
                councilSubExtracted++;
                if (subRes.humanoid) humanoidsExtracted++;
                scheduleUpload(subRelFile, subRes.outPath, subRes.stats.sizeBytes);
              } catch {
                // Non-fatal: skip broken/encrypted add model cleanly
              }
            }
            if (subModels.length > 0) {
              entry.models = subModels;
            }
          }
        }

        manifestEntries[key] = entry;
        extracted++;
        processed++;

        const kb = (res.stats.sizeBytes / 1024).toFixed(0);
        const flags = [
          res.humanoid ? 'HUM' : null,
          res.attachedMeshes > 0 ? `att=${res.attachedMeshes}` : null,
          res.m2Emitters > 0 ? `emit=${res.m2Emitters}` : null,
          entry.models?.length ? `sub=${entry.models.length}` : null,
        ].filter(Boolean).join(' ');

        if (extracted <= 40 || extracted % 15 === 0 || ICONIC_COUNCIL_BOSS_IDS.has(bossId) || CURATED_FRAMING[bossId]) {
          console.log(
            `[ok ${String(processed).padStart(4)}/${targetBossIds.length}] ${String(bossId).padStart(5)} | ` +
            `${bossName.slice(0, 26).padEnd(26)} | ${kb.padStart(4)} KB | ` +
            `t=${String(res.stats.triangles).padStart(5)} a=${res.stats.animations.length} ` +
            `${flags} (${Date.now() - t0}ms)`,
          );
        }

        // Periodic checkpoint every 25 extracted bosses
        if (extracted - lastCheckpoint >= 25) {
          lastCheckpoint = extracted;
          persistManifests(opts.outDir, opts.baseUrl, manifestEntries, opts.writeManifest);
          saveUploadedSizes(opts.outDir, uploadedSizes);
          const elapsed = ((Date.now() - runStart) / 1000).toFixed(1);
          console.log(
            `[checkpoint] ${processed}/${targetBossIds.length} processed (extracted=${extracted}, ` +
            `councilSubs=${councilSubExtracted}, humanoids=${humanoidsExtracted}, uploaded=${uploadedCount}, ` +
            `failures=${failures.length}, ${elapsed}s)`,
          );
        }
      } catch (err) {
        failures.push({ bossId, name: bossName, kind: meta?.kind, reason: err.message });
        processed++;
        if (failures.length <= 30 || failures.length % 10 === 0) {
          console.error(`[err] ${bossId} (${bossName}): ${err.message}`);
        }
      }
    })),
  );

  // Wait for all queued R2 uploads to finish
  if (pendingUploads.length > 0) {
    console.log(`[r2] Waiting for ${pendingUploads.length} queued GLB uploads to complete...`);
    await Promise.all(pendingUploads);
  }

  const manifestJsonPath = persistManifests(opts.outDir, opts.baseUrl, manifestEntries, opts.writeManifest);
  saveUploadedSizes(opts.outDir, uploadedSizes);

  if (opts.upload) {
    await uploadToR2(opts.bucket, 'manifest.json', manifestJsonPath, 'application/json', 'public, max-age=300');
    console.log(`[r2] Uploaded manifest.json (${Object.keys(manifestEntries).length} bosses)`);
  }

  // If --mode all, also run showcase extraction at the end!
  if (opts.mode === 'all') {
    await runShowcaseExtraction(opts, manifestEntries, uploadedSizes);
  }

  // Write failure report to cache for inspection
  fs.writeFileSync(path.join(opts.outDir, `failures-${opts.mode}.json`), JSON.stringify(failures, null, 2));

  const elapsedSec = ((Date.now() - runStart) / 1000).toFixed(1);
  console.log(
    `\n[done] Mode=${opts.mode} finished in ${elapsedSec}s | ` +
    `manifestTotal=${Object.keys(manifestEntries).length} | extracted=${extracted} skipped=${skipped} | ` +
    `humanoids=${humanoidsExtracted} councilSubs=${councilSubExtracted} m2Emitters=${emittersTotal} | ` +
    `uploaded=${uploadedCount} failures=${failures.length}`,
  );
  console.log('[casc-stats]', getCASCStats());
}

main().catch((err) => {
  console.error('[fatal]', err);
  process.exit(1);
});
