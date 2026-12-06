#!/usr/bin/env node
/**
 * Exports WoWCosmos lore, audio tours, timings, library citations, and map index
 * into Lua 5.1 tables for the World of Warcraft addon suite:
 *   - addon/WoWCosmos (Core addon + Lore Codex + Tour UI + World Map Drawer)
 *   - addon/WoWCosmos_Audio_Chronicles (Optional .ogg pack for 42 lore tours)
 *   - addon/WoWCosmos_Audio_Raids (Optional .ogg pack for 64 raid lore tours)
 *
 * Flags:
 *   --audio    Transcode MP3 narration & themes into compact 48kbps mono .ogg files
 *   --package  Create release-ready .zip archives in addon-dist/
 */

import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { audioTours } from '../src/audio-tours-data.js';
import { audioTourTimings } from '../src/audio-tours-timings.js';
import { deepLoreById } from '../src/lore/index.js';
import { placeLore } from '../src/place-lore.js';
import { instanceCatalog } from '../src/instances-data.js';
import { libraryBooks } from './library-catalog.js';

const execFileAsync = promisify(execFile);

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const ADDON_DIR = join(ROOT, 'addon');
const CORE_DIR = join(ADDON_DIR, 'WoWCosmos');
const CHRON_DIR = join(ADDON_DIR, 'WoWCosmos_Audio_Chronicles');
const RAIDS_DIR = join(ADDON_DIR, 'WoWCosmos_Audio_Raids');
const DIST_DIR = join(ROOT, 'addon-dist');

export const ADDON_VERSION = '1.0.0';

// Comprehensive WoW uiMapID -> WoWCosmos placeId mapping (Retail + Classic Era + Midnight)
export const WOW_UIMAP_TO_PLACE = {
  // Continents & Cosmic Overviews
  946: 'worlds',
  947: 'azeroth',
  12: 'kalimdor',
  13: 'eastern-kingdoms',
  101: 'outland',
  113: 'northrend',
  424: 'pandaria',
  572: 'draenor',
  619: 'broken-isles',
  875: 'zandalar',
  876: 'kul-tiras',
  905: 'argus',
  948: 'the-maelstrom',
  1550: 'shadowlands',
  1978: 'dragon-isles',
  2274: 'khaz-algar',

  // Kalimdor
  1: 'durotar',
  7: 'mulgore',
  10: 'northern-barrens',
  11: 'wailing-caverns',
  57: 'teldrassil',
  62: 'darkshore',
  63: 'ashenvale',
  64: 'thousand-needles',
  65: 'stonetalon-mountains',
  66: 'desolace',
  69: 'feralas',
  70: 'dustwallow-marsh',
  71: 'tanaris',
  76: 'azshara',
  77: 'felwood',
  78: 'ungoro-crater',
  80: 'moonglade',
  81: 'silithus',
  83: 'winterspring',
  85: 'orgrimmar',
  88: 'thunder-bluff',
  89: 'darnassus',
  97: 'azuremyst-isle',
  103: 'the-exodar',
  106: 'bloodmyst-isle',
  198: 'mount-hyjal',
  199: 'southern-barrens',
  249: 'uldum',
  327: 'ahnqiraj-the-fallen-kingdom',

  // Eastern Kingdoms
  14: 'arathi-highlands',
  15: 'badlands',
  17: 'blasted-lands',
  18: 'tirisfal-glades',
  21: 'silverpine-forest',
  22: 'western-plaguelands',
  23: 'eastern-plaguelands',
  25: 'hillsbrad-foothills',
  26: 'the-hinterlands',
  27: 'dun-morogh',
  32: 'searing-gorge',
  36: 'burning-steppes',
  37: 'elwynn-forest',
  42: 'deadwind-pass',
  47: 'duskwood',
  48: 'loch-modan',
  49: 'redridge-mountains',
  50: 'northern-stranglethorn',
  51: 'swamp-of-sorrows',
  52: 'westfall',
  56: 'wetlands',
  84: 'stormwind-city',
  87: 'ironforge',
  90: 'undercity',
  94: 'eversong-woods',
  95: 'ghostlands',
  110: 'silvermoon-city',
  122: 'isle-of-queldanas',
  203: 'vashjir',
  204: 'abyssal-depths',
  205: 'shimmering-expanse',
  210: 'the-cape-of-stranglethorn',
  217: 'ruins-of-gilneas',
  224: 'stranglethorn-vale',
  241: 'twilight-highlands',
  244: 'tol-barad',
  245: 'tol-barad-peninsula',

  // Outland
  100: 'hellfire-peninsula',
  102: 'zangarmarsh',
  104: 'shadowmoon-valley',
  105: 'blades-edge-mountains',
  107: 'nagrand',
  108: 'terokkar-forest',
  109: 'netherstorm',
  111: 'shattrath-city',

  // Northrend
  114: 'borean-tundra',
  115: 'dragonblight',
  116: 'grizzly-hills',
  117: 'howling-fjord',
  118: 'icecrown',
  119: 'sholazar-basin',
  120: 'the-storm-peaks',
  121: 'zuldrak',
  123: 'wintergrasp',
  125: 'dalaran',
  127: 'crystalsong-forest',

  // Cataclysm / Elemental Planes
  207: 'deepholm',
  276: 'the-maelstrom-rift',
  174: 'the-lost-isles',
  194: 'kezan',

  // Pandaria
  371: 'the-jade-forest',
  376: 'valley-of-the-four-winds',
  379: 'kun-lai-summit',
  388: 'townlong-steppes',
  390: 'vale-of-eternal-blossoms',
  418: 'krasarang-wilds',
  422: 'dread-wastes',
  433: 'the-veiled-stair',
  504: 'isle-of-thunder',
  507: 'isle-of-giants',
  554: 'timeless-isle',

  // Draenor
  525: 'frostfire-ridge',
  534: 'tanaan-jungle',
  535: 'talador',
  539: 'shadowmoon-valley-draenor',
  542: 'spires-of-arak',
  543: 'gorgrond',
  550: 'nagrand-draenor',
  588: 'ashran',

  // Broken Isles & Argus
  627: 'dalaran-broken-isles',
  630: 'azsuna',
  634: 'stormheim',
  641: 'valsharah',
  646: 'broken-shore',
  650: 'highmountain',
  680: 'suramar',
  830: 'krokuun',
  882: 'eredath',
  885: 'antoran-wastes',

  // Battle for Azeroth
  862: 'zuldazar',
  863: 'nazmir',
  864: 'voldun',
  895: 'tiragarde-sound',
  896: 'drustvar',
  942: 'stormsong-valley',
  1161: 'boralus',
  1165: 'dazaralor',
  1355: 'nazjatar',
  1462: 'mechagon',

  // Shadowlands
  1525: 'revendreth',
  1533: 'bastion',
  1536: 'maldraxxus',
  1543: 'the-maw',
  1565: 'ardenweald',
  1670: 'oribos',
  1961: 'korthia',
  1970: 'zereth-mortis',

  // Dragon Isles
  2022: 'the-waking-shores',
  2023: 'ohnahran-plains',
  2024: 'the-azure-span',
  2025: 'thaldraszus',
  2112: 'valdrakken',
  2133: 'zaralek-cavern',
  2151: 'the-forbidden-reach',
  2200: 'emerald-dream',

  // Khaz Algar & The War Within
  2214: 'the-ringing-deeps',
  2215: 'hallowfall',
  2248: 'isle-of-dorn',
  2255: 'azj-kahet',
  2339: 'dornogal',
  2346: 'undermine',
  2369: 'siren-isle',
  2371: 'karesh',

  // Classic Era uiMapIDs (1411–1458)
  1411: 'durotar',
  1412: 'mulgore',
  1413: 'the-barrens',
  1414: 'kalimdor',
  1415: 'eastern-kingdoms',
  1416: 'alterac-mountains',
  1417: 'arathi-highlands',
  1418: 'badlands',
  1419: 'blasted-lands',
  1420: 'tirisfal-glades',
  1421: 'silverpine-forest',
  1422: 'western-plaguelands',
  1423: 'eastern-plaguelands',
  1424: 'hillsbrad-foothills',
  1425: 'the-hinterlands',
  1426: 'dun-morogh',
  1427: 'searing-gorge',
  1428: 'burning-steppes',
  1429: 'elwynn-forest',
  1430: 'deadwind-pass',
  1431: 'duskwood',
  1432: 'loch-modan',
  1433: 'redridge-mountains',
  1434: 'stranglethorn-vale',
  1435: 'swamp-of-sorrows',
  1436: 'westfall',
  1437: 'wetlands',
  1438: 'teldrassil',
  1439: 'darkshore',
  1440: 'ashenvale',
  1441: 'thousand-needles',
  1442: 'stonetalon-mountains',
  1443: 'desolace',
  1444: 'feralas',
  1445: 'dustwallow-marsh',
  1446: 'tanaris',
  1447: 'azshara',
  1448: 'felwood',
  1449: 'ungoro-crater',
  1450: 'moonglade',
  1451: 'silithus',
  1452: 'winterspring',
  1453: 'stormwind-city',
  1454: 'orgrimmar',
  1455: 'ironforge',
  1456: 'thunder-bluff',
  1457: 'darnassus',
  1458: 'undercity',
};

export function luaEscape(value) {
  return '"' + String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '')
    .replace(/\n/g, '\\n')
    .replace(/\t/g, '\\t') + '"';
}

function titleFromId(id) {
  return String(id)
    .split('-')
    .map(w => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

function normalizeKey(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toAudioFileName(mp3Path) {
  if (!mp3Path) return '';
  return basename(mp3Path);
}

function serializeRanges(ranges) {
  if (!Array.isArray(ranges) || ranges.length === 0) return '{}';
  return '{' + ranges.map(([a, b]) => `{${Number(a).toFixed(4)},${Number(b).toFixed(4)}}`).join(',') + '}';
}

async function writeTgaFromPng(pngPath, tgaPath, size = 256) {
  const { data, info } = await sharp(pngPath)
    .resize(size, size, { fit: 'cover' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const width = info.width;
  const height = info.height;
  // Uncompressed 32-bit BGRA TGA, top-left origin (descriptor 0x28 = 8-bit alpha + top-left)
  const header = Buffer.alloc(18, 0);
  header[2] = 2; // Uncompressed True-Color
  header.writeUInt16LE(width, 12);
  header.writeUInt16LE(height, 14);
  header[16] = 32; // 32 bpp
  header[17] = 0x28; // 8-bit alpha, top-left origin

  const pixels = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const off = i * 4;
    pixels[off] = data[off + 2];     // B
    pixels[off + 1] = data[off + 1]; // G
    pixels[off + 2] = data[off];     // R
    pixels[off + 3] = data[off + 3]; // A
  }

  await mkdir(join(CORE_DIR, 'Media'), { recursive: true });
  await writeFile(tgaPath, Buffer.concat([header, pixels]));
}

async function collectPlaceBooks() {
  const raw = JSON.parse(await readFile(join(ROOT, 'src/library/place-books.json'), 'utf8'));
  const bookTitleById = new Map(libraryBooks.map(b => [b.id, b.title]));
  const out = new Map();
  for (const [placeId, refs] of Object.entries(raw)) {
    if (!Array.isArray(refs)) continue;
    out.set(placeId, refs.map(ref => ({
      id: ref.bookId,
      title: bookTitleById.get(ref.bookId) || titleFromId(ref.bookId),
      note: ref.note || '',
    })));
  }
  return out;
}

export async function generateAddonLuaData() {
  await mkdir(join(CORE_DIR, 'Data'), { recursive: true });
  await mkdir(join(CORE_DIR, 'Media'), { recursive: true });

  const booksByPlace = await collectPlaceBooks();
  const instanceById = new Map(instanceCatalog.map(inst => [inst.id, inst]));

  // Gather all known place IDs across deepLoreById, instances, tours, place-books, and map index
  const allPlaceIds = new Set([
    ...Object.keys(deepLoreById),
    ...instanceCatalog.map(i => i.id),
    ...Object.values(WOW_UIMAP_TO_PLACE),
    ...booksByPlace.keys(),
  ]);
  for (const tour of audioTours) {
    if (tour.raidId) allPlaceIds.add(tour.raidId);
    for (const stop of tour.stops || []) {
      if (stop.placeId) allPlaceIds.add(stop.placeId);
    }
  }

  // Pretty name lookup from tour stops and instances
  const prettyNameById = new Map();
  for (const inst of instanceCatalog) {
    if (inst.id && inst.name) prettyNameById.set(inst.id, inst.name);
  }
  for (const tour of audioTours) {
    for (const stop of tour.stops || []) {
      if (stop.placeId && stop.placeName && !prettyNameById.has(stop.placeId)) {
        prettyNameById.set(stop.placeId, stop.placeName);
      }
    }
  }

  // 1. Build LoreData.lua
  const loreLines = [
    '-- Auto-generated by scripts/export-wow-addon.mjs — DO NOT EDIT MANUALLY',
    'local _, NS = ...',
    'local Lore = NS.Addon.Data.Lore',
    '',
  ];

  const nameToPlace = new Map();
  const instanceNameToPlace = new Map();
  let loreCount = 0;

  for (const id of [...allPlaceIds].sort()) {
    const basic = placeLore(id) || {};
    const deep = deepLoreById[id];
    const books = booksByPlace.get(id) || [];
    const inst = instanceById.get(id);

    const hasContent = Boolean(
      basic.lead || basic.note || (deep && deep.sections && deep.sections.length > 0) || books.length > 0
    );
    if (!hasContent) continue;

    const displayName = prettyNameById.get(id) || titleFromId(id);
    nameToPlace.set(normalizeKey(displayName), id);
    if (inst) {
      instanceNameToPlace.set(normalizeKey(inst.name), id);
      if (inst.names) {
        for (const locName of Object.values(inst.names)) {
          instanceNameToPlace.set(normalizeKey(locName), id);
        }
      }
    }

    const fields = [`name=${luaEscape(displayName)}`];
    if (basic.lead) fields.push(`lead=${luaEscape(basic.lead)}`);
    if (basic.note) fields.push(`note=${luaEscape(basic.note)}`);
    if (Array.isArray(basic.nearby) && basic.nearby.length > 0) {
      fields.push(`nearby={${basic.nearby.slice(0, 10).map(luaEscape).join(',')}}`);
    }
    if (deep && Array.isArray(deep.sections) && deep.sections.length > 0) {
      const secs = deep.sections.map(s => {
        const paras = (s.paragraphs || []).map(luaEscape).join(',');
        return `{heading=${luaEscape(s.heading || '')},paragraphs={${paras}}}`;
      }).join(',');
      fields.push(`sections={${secs}}`);
    }
    if (books.length > 0) {
      const bks = books.slice(0, 8).map(b =>
        `{id=${luaEscape(b.id)},title=${luaEscape(b.title)},note=${luaEscape(b.note)}}`
      ).join(',');
      fields.push(`books={${bks}}`);
    }

    loreLines.push(`Lore[${luaEscape(id)}]={${fields.join(',')}}`);
    loreCount++;
  }

  await writeFile(join(CORE_DIR, 'Data', 'LoreData.lua'), loreLines.join('\n') + '\n', 'utf8');

  // 2. Build TourData.lua
  const tourLines = [
    '-- Auto-generated by scripts/export-wow-addon.mjs — DO NOT EDIT MANUALLY',
    'local _, NS = ...',
    'local Tours = NS.Addon.Data.Tours',
    'local Stats = NS.Addon.Data.Stats',
    '',
  ];

  let stopCount = 0;
  const audioJobs = [];
  const seenAudio = new Set();

  for (const tour of audioTours) {
    const packTarget = tour.category === 'raid-chronicle' ? 'raids' : 'chronicles';
    const themeFile = tour.theme ? `theme-${toAudioFileName(tour.theme)}` : '';
    if (tour.theme) {
      const srcAbs = join(ROOT, tour.theme.replace(/^\//, ''));
      const outDir = packTarget === 'raids' ? join(RAIDS_DIR, 'Sounds') : join(CHRON_DIR, 'Sounds');
      const key = `${packTarget}:${themeFile}`;
      if (!seenAudio.has(key)) {
        seenAudio.add(key);
        audioJobs.push({ src: srcAbs, dest: join(outDir, themeFile), pack: packTarget, kind: 'theme' });
      }
    }

    const stopEntries = [];
    for (const stop of tour.stops || []) {
      stopCount++;
      const timingKey = `${tour.id}/${stop.id}`;
      const timing = audioTourTimings[timingKey];
      const audioFile = stop.audio ? toAudioFileName(stop.audio) : '';
      if (stop.audio) {
        const srcAbs = join(ROOT, stop.audio.replace(/^\//, ''));
        const outDir = packTarget === 'raids' ? join(RAIDS_DIR, 'Sounds') : join(CHRON_DIR, 'Sounds');
        const key = `${packTarget}:${audioFile}`;
        if (!seenAudio.has(key)) {
          seenAudio.add(key);
          audioJobs.push({ src: srcAbs, dest: join(outDir, audioFile), pack: packTarget, kind: 'stop' });
        }
      }

      const stopFields = [
        `id=${luaEscape(stop.id)}`,
        `eraLabel=${luaEscape(stop.eraLabel || '')}`,
        `title=${luaEscape(stop.title || '')}`,
        `placeName=${luaEscape(stop.placeName || '')}`,
        `placeId=${luaEscape(stop.placeId || '')}`,
        `audioFile=${luaEscape(audioFile)}`,
        `duration=${timing && timing.duration ? Number(timing.duration).toFixed(2) : 0}`,
        `ranges=${serializeRanges(timing && timing.ranges)}`,
        `narration=${luaEscape(stop.narration || '')}`,
      ];
      stopEntries.push(`{${stopFields.join(',')}}`);
    }

    const tourFields = [
      `id=${luaEscape(tour.id)}`,
      `category=${luaEscape(tour.category || 'world-chronicle')}`,
      `title=${luaEscape(tour.title || tour.id)}`,
      `raidId=${tour.raidId ? luaEscape(tour.raidId) : 'nil'}`,
      `regionLabel=${luaEscape(tour.regionLabel || '')}`,
      `durationLabel=${luaEscape(tour.durationLabel || '')}`,
      `summary=${luaEscape(tour.summary || '')}`,
      `themeFile=${luaEscape(themeFile)}`,
      `stops={${stopEntries.join(',')}}`,
    ];

    tourLines.push(`Tours[#Tours+1]={${tourFields.join(',')}}`);
  }

  tourLines.push('');
  tourLines.push(`Stats.tourCount=${audioTours.length}`);
  tourLines.push(`Stats.stopCount=${stopCount}`);
  tourLines.push(`Stats.loreCount=${loreCount}`);
  tourLines.push(`Stats.version=${luaEscape(ADDON_VERSION)}`);

  await writeFile(join(CORE_DIR, 'Data', 'TourData.lua'), tourLines.join('\n') + '\n', 'utf8');

  // 3. Build MapIndex.lua
  const mapLines = [
    '-- Auto-generated by scripts/export-wow-addon.mjs — DO NOT EDIT MANUALLY',
    'local _, NS = ...',
    'local MapIdToPlace = NS.Addon.Data.MapIdToPlace',
    'local NameToPlace = NS.Addon.Data.NameToPlace',
    'local InstanceNameToPlace = NS.Addon.Data.InstanceNameToPlace',
    '',
  ];
  for (const [mapId, placeId] of Object.entries(WOW_UIMAP_TO_PLACE).sort((a, b) => Number(a[0]) - Number(b[0]))) {
    mapLines.push(`MapIdToPlace[${Number(mapId)}]=${luaEscape(placeId)}`);
  }
  mapLines.push('');
  for (const [normName, placeId] of [...nameToPlace.entries()].sort()) {
    mapLines.push(`NameToPlace[${luaEscape(normName)}]=${luaEscape(placeId)}`);
  }
  mapLines.push('');
  for (const [normName, placeId] of [...instanceNameToPlace.entries()].sort()) {
    mapLines.push(`InstanceNameToPlace[${luaEscape(normName)}]=${luaEscape(placeId)}`);
  }
  await writeFile(join(CORE_DIR, 'Data', 'MapIndex.lua'), mapLines.join('\n') + '\n', 'utf8');

  // 4. Generate 256x256 uncompressed 32-bit TGA icon from brand/icon-512.png
  await writeTgaFromPng(
    join(ROOT, 'brand', 'icon-512.png'),
    join(CORE_DIR, 'Media', 'WoWCosmosIcon.tga'),
    256,
  );

  return {
    version: ADDON_VERSION,
    tourCount: audioTours.length,
    stopCount,
    loreCount,
    audioJobs,
  };
}

async function stageAudioPacks(audioJobs, concurrency = 12) {
  await mkdir(join(CHRON_DIR, 'Sounds'), { recursive: true });
  await mkdir(join(RAIDS_DIR, 'Sounds'), { recursive: true });

  let copied = 0;
  let skipped = 0;
  let missing = 0;
  let index = 0;

  async function worker() {
    while (index < audioJobs.length) {
      const job = audioJobs[index++];
      const srcStat = await stat(job.src).catch(() => null);
      if (!srcStat) {
        missing++;
        continue;
      }
      const destStat = await stat(job.dest).catch(() => null);
      if (destStat && destStat.size === srcStat.size && destStat.mtimeMs >= srcStat.mtimeMs) {
        skipped++;
        continue;
      }
      await copyFile(job.src, job.dest);
      copied++;
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return { copied, skipped, missing, total: audioJobs.length };
}

async function zipAddonFolder(folderName, zipPath) {
  await mkdir(DIST_DIR, { recursive: true });
  await execFileAsync('rm', ['-f', zipPath]);
  await execFileAsync('zip', ['-r', '-q', zipPath, folderName, '-x', '*.DS_Store', '*/.pkgmeta'], {
    cwd: ADDON_DIR,
  });
  const buf = await readFile(zipPath);
  const sha256 = createHash('sha256').update(buf).digest('hex');
  return { file: basename(zipPath), bytes: buf.length, sha256 };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const buildAudio = args.has('--audio');
  const buildPackages = args.has('--package');

  console.log('[wow-addon] Exporting Lua tables & TGA icon...');
  const stats = await generateAddonLuaData();
  console.log(`[wow-addon] Exported ${stats.tourCount} tours, ${stats.stopCount} chapters, ${stats.loreCount} lore entries, ${stats.audioJobs.length} audio references.`);

  let audioSummary = null;
  if (buildAudio) {
    console.log(`[wow-addon] Staging ${stats.audioJobs.length} native MP3 audio tracks into pack folders...`);
    audioSummary = await stageAudioPacks(stats.audioJobs);
    console.log(`[wow-addon] Audio complete: ${audioSummary.copied} copied, ${audioSummary.skipped} cached, ${audioSummary.missing} missing.`);
  }

  if (buildPackages) {
    if (audioSummary?.missing) throw new Error(`Cannot package with ${audioSummary.missing} missing audio files.`);
    console.log('[wow-addon] Packaging release .zip bundles...');
    const coreZip = await zipAddonFolder('WoWCosmos', join(DIST_DIR, `WoWCosmos-${ADDON_VERSION}.zip`));
    const chronZip = await zipAddonFolder('WoWCosmos_Audio_Chronicles', join(DIST_DIR, `WoWCosmos_Audio_Chronicles-${ADDON_VERSION}.zip`));
    const raidsZip = await zipAddonFolder('WoWCosmos_Audio_Raids', join(DIST_DIR, `WoWCosmos_Audio_Raids-${ADDON_VERSION}.zip`));

    const manifest = {
      version: ADDON_VERSION,
      generatedAt: new Date().toISOString(),
      tourCount: stats.tourCount,
      stopCount: stats.stopCount,
      loreCount: stats.loreCount,
      packages: {
        core: coreZip,
        chronicles: chronZip,
        raids: raidsZip,
      },
    };
    await writeFile(join(DIST_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    console.log('[wow-addon] Packages ready:');
    for (const [k, p] of Object.entries(manifest.packages)) {
      console.log(`  - ${k}: ${p.file} (${(p.bytes / 1048576).toFixed(2)} MB)`);
    }
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(err => {
    console.error('[wow-addon] Build failed:', err);
    process.exitCode = 1;
  });
}
