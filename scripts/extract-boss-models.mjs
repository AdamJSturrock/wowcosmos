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
import { convertBossM2ToGlb } from './wow-m2-to-glb.mjs';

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
  // Phase 2 humanoid / equipment tables
  'CreatureDisplayInfoExtra',
  'NpcModelItemSlotDisplayInfo',
  'ItemDisplayInfo',
  'ItemDisplayInfoMaterialRes',
  'ModelFileData',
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

// Phase 3 Iconic Showcase Catalog (Character Saga Heroes + Starships / Sky Vessels / Monuments)
export const SHOWCASE_SPECS = [
  // Character Saga Heroes (aliased to extracted Raid Boss GLBs where canonical)
  { slug: 'arthas-menethil', aliases: ['lich-king'], name: 'Arthas Menethil (The Lich King)', category: 'hero', bossIdAlias: 1636, lighting: 'frost' },
  { slug: 'illidan-stormrage', aliases: ['illidan'], name: 'Illidan Stormrage', category: 'hero', bossIdAlias: 1590, lighting: 'fel' },
  { slug: 'sylvanas-windrunner', aliases: ['sylvanas'], name: 'Sylvanas Windrunner', category: 'hero', bossIdAlias: 2441, lighting: 'void' },
  { slug: 'anduin-wrynn', aliases: ['anduin'], name: 'Anduin Wrynn', category: 'hero', bossIdAlias: 2469, lighting: 'frost' },
  { slug: 'jaina-proudmoore', aliases: ['jaina'], name: 'Lady Jaina Proudmoore', category: 'hero', bossIdAlias: 2343, lighting: 'frost' },
  { slug: 'queen-azshara', aliases: ['azshara'], name: 'Queen Azshara', category: 'hero', bossIdAlias: 2361, lighting: 'void' },
  { slug: 'garrosh-hellscream', aliases: ['garrosh'], name: 'Garrosh Hellscream', category: 'hero', bossIdAlias: 869, lighting: 'ember' },
  { slug: 'guldan', aliases: ['gul-dan'], name: "Gul'dan", category: 'hero', bossIdAlias: 1737, lighting: 'fel' },
  { slug: 'kaelthas-sunstrider', aliases: ['kaelthas'], name: "Kael'thas Sunstrider", category: 'hero', bossIdAlias: 1576, lighting: 'ember' },
  { slug: 'deathwing-earth-warder', aliases: ['deathwing'], name: 'Deathwing, the Destroyer', category: 'hero', bossIdAlias: 333, lighting: 'ember' },

  // Character Saga Heroes (dedicated non-boss M2 extractions -> showcase/<slug>.glb)
  { slug: 'thrall', aliases: ['thrall-son-of-frostwolf'], name: 'Thrall, Son of Durotan', category: 'hero', m2FileDataId: 3952870, textureVariations: [3952946, 3952943, 0, 0], lighting: 'gold' },
  { slug: 'khadgar', aliases: ['archmage-khadgar'], name: 'Archmage Khadgar', category: 'hero', m2FileDataId: 1024776, textureVariations: [], lighting: 'frost' },
  { slug: 'medivh', aliases: ['medivh-last-guardian'], name: 'Medivh, The Last Guardian', category: 'hero', m2FileDataId: 1498858, textureVariations: [], lighting: 'void' },
  { slug: 'alexstrasza', aliases: ['alexstrasza-the-life-binder'], name: 'Alexstrasza the Life-Binder', category: 'hero', m2FileDataId: 4218362, textureVariations: [4218775, 4218770, 4218774, 0], lighting: 'ember' },
  { slug: 'alexstrasza-dragon', aliases: [], name: 'Alexstrasza (Aspect Form)', category: 'hero', m2FileDataId: 4495214, textureVariations: [], lighting: 'ember' },
  { slug: 'xalatath', aliases: ['xalatath-harbinger'], name: "Xal'atath, Harbinger of the Void", category: 'hero', m2FileDataId: 5159886, textureVariations: [], lighting: 'void' },
  { slug: 'varian', aliases: ['varian-wrynn'], name: 'King Varian Wrynn', category: 'hero', m2FileDataId: 1466423, textureVariations: [], lighting: 'gold' },
  { slug: 'tyrande', aliases: ['tyrande-whisperwind'], name: 'Tyrande Whisperwind', category: 'hero', m2FileDataId: 4198151, textureVariations: [4198229, 4198231, 0, 0], lighting: 'frost' },
  { slug: 'malfurion', aliases: ['malfurion-stormrage'], name: 'Malfurion Stormrage', category: 'hero', m2FileDataId: 1249799, textureVariations: [], lighting: 'fel' },
  { slug: 'magni-bronzebeard', aliases: ['bronzebeard-legacy', 'magni'], name: 'Magni Bronzebeard', category: 'hero', m2FileDataId: 5353632, textureVariations: [], lighting: 'gold' },

  // Iconic Starships, Sky Vessels & Monuments (-> showcase/<slug>.glb)
  { slug: 'the-vindicaar', aliases: ['vindicaar'], name: 'The Vindicaar', category: 'starship', m2FileDataId: 1694141, textureVariations: [], lighting: 'gold' },
  { slug: 'the-xenedar', aliases: ['xenedar'], name: 'The Xenedar', category: 'starship', m2FileDataId: 1694137, textureVariations: [], lighting: 'gold' },
  { slug: 'the-exodar', aliases: ['exodar'], name: 'The Exodar', category: 'starship', m2FileDataId: 7288557, textureVariations: [], lighting: 'void' },
  { slug: 'the-genedar', aliases: ['genedar', 'oshugun'], name: "The Genedar (Oshu'gun)", category: 'starship', m2FileDataId: 125059, textureVariations: [125065, 125061, 0, 0], lighting: 'gold' },
  { slug: 'tempest-keep', aliases: ['the-eye'], name: 'Tempest Keep', category: 'starship', m2FileDataId: 193558, textureVariations: [], lighting: 'void' },
  { slug: 'the-fel-hammer', aliases: ['fel-hammer'], name: 'The Fel Hammer', category: 'starship', m2FileDataId: 1684893, textureVariations: [], lighting: 'fel' },
  { slug: 'icecrown-gunship', aliases: ['the-skybreaker', 'skyfire'], name: 'Icecrown Gunship (The Skybreaker)', category: 'starship', m2FileDataId: 1633240, textureVariations: [], lighting: 'frost' },
  { slug: 'orgrims-hammer', aliases: ['horde-gunship'], name: "Orgrim's Hammer", category: 'starship', m2FileDataId: 1634235, textureVariations: [], lighting: 'ember' },
  { slug: 'dalaran', aliases: ['dalaran-floating-city'], name: 'Dalaran (Violet Spire)', category: 'monument', m2FileDataId: 793026, textureVariations: [], lighting: 'void' },
  { slug: 'dark-portal', aliases: ['the-dark-portal'], name: 'The Dark Portal', category: 'monument', m2FileDataId: 7476464, textureVariations: [], lighting: 'fel' },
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

  return {
    jecByEncounter,
    cdiMap,
    cmdMap,
    cdieMap,
    idiMap,
    geosetByCdi,
    npcItemsByModel,
    tfdByMat,
    mfdByRes,
  };
}

/**
 * Resolve Phase 2 humanoid metadata (baked armor skin, cape texture, equipment geosets,
 * shoulders & hand weapon attachments) for ExtendedDisplayInfoID > 0 creatures.
 */
function resolveHumanoidInfo(cdi, idx) {
  const extId = Number(cdi?.ExtendedDisplayInfoID) || 0;
  if (extId <= 0) return null;

  const cdie = idx.cdieMap.get(extId);
  if (!cdie) return null;

  const hdBakeMat = Number(cdie.HDBakeMaterialResourcesID) || 0;
  const bakeMat = Number(cdie.BakeMaterialResourcesID) || 0;
  const bakedSkinFid = (hdBakeMat > 0 ? idx.tfdByMat.get(hdBakeMat)?.fid : 0)
    || (bakeMat > 0 ? idx.tfdByMat.get(bakeMat)?.fid : 0)
    || 0;

  let capeTextureFid = 0;
  const equipmentGeosets = new Map();
  const attachments = [];

  const items = idx.npcItemsByModel.get(extId) || [];
  for (const it of items) {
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

    if (slot === 10) {
      // Cape / Back
      if (tex0 > 0) capeTextureFid = tex0;
      if (g0 > 0) equipmentGeosets.set(15, g0 + 1);
    } else if (slot === 1 && mRes0 > 0) {
      // Shoulders (attachment 6 = Left Shoulder, 5 = Right Shoulder)
      const fids0 = idx.mfdByRes.get(mRes0) || [];
      const fids1 = mRes1 > 0 ? (idx.mfdByRes.get(mRes1) || []) : [];
      if (fids0.length >= 2) {
        attachments.push({ attachmentId: 6, modelFid: fids0[0], textureFid: tex0, label: 'LeftShoulder' });
        attachments.push({ attachmentId: 5, modelFid: fids0[1], textureFid: tex1 || tex0, label: 'RightShoulder' });
      } else if (fids0.length === 1) {
        attachments.push({ attachmentId: 6, modelFid: fids0[0], textureFid: tex0, label: 'LeftShoulder' });
        if (fids1.length >= 1) {
          attachments.push({ attachmentId: 5, modelFid: fids1[0], textureFid: tex1 || tex0, label: 'RightShoulder' });
        }
      }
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
    } else if (slot === 8 && g0 > 0) {
      equipmentGeosets.set(4, g0 + 1); // Gloves
    } else if (slot === 6 && g0 > 0) {
      equipmentGeosets.set(5, g0 + 1); // Boots
    } else if (slot === 5 && g0 > 0) {
      equipmentGeosets.set(11, g0 + 1); // Legs / Pants
    } else if (slot === 3 && g0 > 0) {
      equipmentGeosets.set(8, g0 + 1); // Chest / Sleeves
    }
  }

  return {
    extId,
    bakedSkinFid,
    capeTextureFid,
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

async function ensureR2Auth(forceRefresh = false) {
  if (!forceRefresh && r2Auth.ready && r2Auth.token && Date.now() < r2Auth.expiresAt - 120_000) {
    return true;
  }
  let creds = readWranglerOAuthToken();
  if (!creds || Date.now() >= creds.expiresAt - 120_000 || forceRefresh) {
    // Trigger wrangler whoami to refresh OAuth token if expired
    try {
      await execFileAsync('npx', ['-y', 'wrangler', 'whoami'], { maxBuffer: 4 * 1024 * 1024 });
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

  // Fallback to wrangler CLI
  const args = [
    '-y', 'wrangler', 'r2', 'object', 'put',
    `${bucket}/${objectKey}`,
    '--file', localPath,
    '--content-type', contentType,
    '--cache-control', cacheControl,
    '--remote',
  ];
  await execFileAsync('npx', args, { maxBuffer: 8 * 1024 * 1024 });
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

async function extractSingleCreature({
  bossId,
  labelName,
  cdiId,
  idx,
  opts,
  relFile,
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
  const humanoidInfo = resolveHumanoidInfo(cdi, idx);

  const { glbBuffer, stats } = await convertBossM2ToGlb({
    bossId,
    bossName: labelName,
    m2FileDataId,
    textureVariations,
    geosetOverrides,
    humanoidInfo,
    fetchCASC,
    maxTextureSize: opts.maxTextureSize,
    webpQuality: opts.webpQuality,
  });

  verifyGlbBuffer(glbBuffer);
  const outPath = path.join(opts.outDir, relFile);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, glbBuffer);

  return {
    stats,
    humanoid: Boolean(humanoidInfo),
    bakedSkin: Boolean(humanoidInfo?.bakedSkinFid),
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

function persistManifests(outDir, baseUrl, manifestEntries, writeJs) {
  const manifestJson = {
    version: 3,
    generatedAt: new Date().toISOString(),
    baseUrl,
    count: Object.keys(manifestEntries).length,
    bosses: manifestEntries,
  };
  const manifestJsonPath = path.join(outDir, 'manifest.json');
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

async function runShowcaseExtraction(opts, manifestEntries, uploadedSizes) {
  console.log(`\n[showcase] Extracting ${SHOWCASE_SPECS.length} showcase heroes, starships & monuments...`);
  const showcaseEntries = {};
  const aliasMap = {};
  const toUpload = [];
  const failures = [];

  for (const spec of SHOWCASE_SPECS) {
    for (const al of spec.aliases || []) {
      aliasMap[al.toLowerCase()] = spec.slug;
    }

    if (spec.bossIdAlias) {
      const bossEntry = manifestEntries[String(spec.bossIdAlias)];
      if (bossEntry) {
        showcaseEntries[spec.slug] = {
          file: bossEntry.file,
          name: spec.name,
          category: spec.category,
          bossId: spec.bossIdAlias,
          sizeBytes: bossEntry.sizeBytes,
          animations: bossEntry.animations,
          splashClip: bossEntry.splashClip,
          splashTime: bossEntry.splashTime,
          height: bossEntry.height,
          radius: bossEntry.radius,
          yOffset: bossEntry.yOffset || 0,
          lighting: spec.lighting || bossEntry.lighting || 'gold',
        };
        if (bossEntry.m2Emitters > 0) showcaseEntries[spec.slug].m2Emitters = bossEntry.m2Emitters;
        console.log(`[showcase:alias] ${spec.slug.padEnd(24)} -> ${bossEntry.file} (${(bossEntry.sizeBytes / 1024).toFixed(1)} KB)`);
        continue;
      }
      failures.push({ slug: spec.slug, reason: `Boss alias ${spec.bossIdAlias} not in manifest` });
      continue;
    }

    const relFile = `showcase/${spec.slug}.glb`;
    const outPath = path.join(opts.outDir, relFile);
    try {
      const t0 = Date.now();
      const { glbBuffer, stats } = await convertBossM2ToGlb({
        bossId: 0,
        bossName: spec.name,
        m2FileDataId: spec.m2FileDataId,
        textureVariations: spec.textureVariations || [],
        geosetOverrides: new Map(),
        fetchCASC,
        maxTextureSize: opts.maxTextureSize,
        webpQuality: opts.webpQuality,
      });
      verifyGlbBuffer(glbBuffer);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, glbBuffer);

      const entry = {
        file: relFile,
        name: spec.name,
        category: spec.category,
        m2FileDataId: spec.m2FileDataId,
        sizeBytes: stats.sizeBytes,
        animations: stats.animations,
        splashClip: stats.splashClip,
        splashTime: stats.splashTime,
        height: stats.height,
        radius: stats.radius,
        yOffset: stats.yOffset,
        lighting: spec.lighting || 'gold',
      };
      if (stats.m2Emitters > 0) entry.m2Emitters = stats.m2Emitters;
      showcaseEntries[spec.slug] = entry;
      toUpload.push({ key: relFile, localPath: outPath, sizeBytes: stats.sizeBytes });
      console.log(
        `[showcase:ok]    ${spec.slug.padEnd(24)} | ${(stats.sizeBytes / 1024).toFixed(1).padStart(7)} KB | ` +
        `v=${String(stats.vertices).padStart(5)} tex=${stats.textures} emit=${stats.m2Emitters} ` +
        `anims=${stats.animations.length} (${Date.now() - t0}ms)`,
      );
    } catch (err) {
      console.error(`[showcase:err]   ${spec.slug}: ${err.message}`);
      failures.push({ slug: spec.slug, reason: err.message });
    }
  }

  const showcaseJson = {
    version: 1,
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

  if (opts.upload && toUpload.length > 0) {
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
    saveUploadedSizes(opts.outDir, uploadedSizes);
    console.log(`[r2] Uploaded ${uploaded} showcase GLBs + showcase-manifest.json`);
  }

  return { count: showcaseJson.count, failures };
}

// ---------------------------------------------------------------------------
// CLI Argument Parser & Main Pipeline
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = {
    mode: 'flagships', // 'flagships' | 'raids' | 'dungeons' | 'all' | 'showcase' | 'custom'
    bossIds: null,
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

async function main() {
  const opts = parseArgs(process.argv.slice(2));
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
