#!/usr/bin/env node
/**
 * Builds & exports the standalone "Who's That Raid Boss?!" World of Warcraft addon:
 *   - addon/WhosThatRaidBoss/Data/RosterData.lua (3,550+ Raid Bosses, World Bosses, Heroes & Battle Pets)
 *   - addon/WhosThatRaidBoss/Media/*.tga (power-of-two uncompressed 32-bit BGRA WoW textures)
 *   - addon/listing-wtrb/* + src/addon/wtrb-*.webp (CurseForge, Wago, WoWInterface & /addon/ assets)
 *   - addon-dist/WhosThatRaidBoss-1.1.0.zip (when --package is passed)
 */

import { execFile } from 'node:child_process';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';
import {
  BOSS_LORE_RIVALS,
  buildBattlePetPool,
  buildHeroPool,
  buildRaidBossPool,
  buildWorldBossPool,
  QUIZ_VARIANTS,
} from '../src/boss-quiz-logic.js';
import { bossRendersById } from '../src/boss-renders.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';

const execFileAsync = promisify(execFile);

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const ADDON_DIR = join(ROOT, 'addon', 'WhosThatRaidBoss');
const DATA_DIR = join(ADDON_DIR, 'Data');
const MEDIA_DIR = join(ADDON_DIR, 'Media');
const LISTING_DIR = join(ROOT, 'addon', 'listing-wtrb');
const WEB_ADDON_DIR = join(ROOT, 'src', 'addon');
const DIST_DIR = join(ROOT, 'addon-dist');

export const WTRB_ADDON_VERSION = '1.1.0';

// Verified CreatureDisplayInfoIDs for Lore Rivals (used for live 3D Rival portraits in sidebar)
const RIVAL_DISPLAY_IDS = {
  brann: 26353,     // Brann Bronzebeard
  chromie: 96559,   // Chromie (Chronormu)
  khadgar: 52926,   // Archmage Khadgar / Sage fallback if needed; let's use verified Khadgar/Velen/Chen/Millhouse
  cho: 39698,       // Pandaren Lorewalker model
  millhouse: 68818, // Millhouse Manastorm
};

// Classic synthetic Zul'jin displayId fallback (others exist in bossRendersById)
const EXTRA_BOSS_CDI = {
  '90016': 21899,
};

function luaString(value) {
  return JSON.stringify(String(value ?? ''));
}

async function writeTga(source, target, width, height = width, fit = 'cover', background = { r: 0, g: 0, b: 0, alpha: 0 }) {
  const rgba = await sharp(source)
    .resize(width, height, { fit, background })
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer();

  // WoW supports power-of-two, uncompressed 32-bit BGRA TGA textures (top-left origin: 0x28).
  const header = Buffer.alloc(18);
  header[2] = 2;
  header.writeUInt16LE(width, 12);
  header.writeUInt16LE(height, 14);
  header[16] = 32;
  header[17] = 0x28;
  for (let i = 0; i < rgba.length; i += 4) {
    const red = rgba[i];
    rgba[i] = rgba[i + 2];
    rgba[i + 2] = red;
  }
  await writeFile(target, Buffer.concat([header, rgba]));
}

function escapeXml(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function resolveRaidBossDisplay(item) {
  const raw = bossRendersById[item.id];
  if (typeof raw === 'number') return { d: raw, m: 0 };
  if (Array.isArray(raw) && raw[0]?.[0]) return { d: Number(raw[0][0]) || 0, m: 0 };
  if (EXTRA_BOSS_CDI[item.id]) return { d: EXTRA_BOSS_CDI[item.id], m: 0 };
  return { d: 0, m: 0 };
}

function inferHeroExpansion(d) {
  if (!d) return 'the-war-within';
  if (d <= 17000) return 'classic';
  if (d <= 24000) return 'burning-crusade';
  if (d <= 32500) return 'wrath';
  if (d <= 41000) return 'cataclysm';
  if (d <= 53000) return 'mists';
  if (d <= 64000) return 'warlords';
  if (d <= 80000) return 'legion';
  if (d <= 92500) return 'battle-for-azeroth';
  if (d <= 104000) return 'shadowlands';
  if (d <= 115500) return 'dragonflight';
  if (d <= 128999) return 'the-war-within';
  return 'midnight';
}

function resolveHeroDisplay(item) {
  const entry = showcase3DManifest[item.slug] || {};
  let d = Number(entry.cdiId) || 0;
  if (!d && entry.bossId) {
    const raw = bossRendersById[String(entry.bossId)];
    d = typeof raw === 'number' ? raw : (Array.isArray(raw) ? Number(raw[0]?.[0]) || 0 : 0);
  }
  const m = Number(entry.m2FileDataId) || 0;
  return { d, m };
}

function formatEntryLua(entry) {
  const parts = [
    `id=${luaString(entry.id)}`,
    `n=${luaString(entry.n)}`,
    `g=${luaString(entry.g)}`,
    `e=${luaString(entry.e)}`,
    `t=${entry.t}`,
    `sc=${luaString(entry.sc)}`,
    `s=${luaString(entry.s)}`,
  ];
  if (entry.d) parts.push(`d=${entry.d}`);
  if (entry.m) parts.push(`m=${entry.m}`);
  if (entry.h) parts.push('h=1');
  return `{${parts.join(',')}}`;
}

async function buildRosterLua() {
  const [wbRaw, petsRaw] = await Promise.all([
    readFile(join(ROOT, 'data', 'catalog-shards', 'world-bosses.json'), 'utf8'),
    readFile(join(ROOT, 'data', 'catalog-shards', 'pets.json'), 'utf8'),
  ]);
  const wbEntries = JSON.parse(wbRaw).entries || {};
  const petEntries = JSON.parse(petsRaw).entries || {};

  const raidRows = [];
  for (const item of buildRaidBossPool()) {
    const { d, m } = resolveRaidBossDisplay(item);
    if (!d && !m) continue;
    raidRows.push({
      id: item.id,
      n: item.name,
      g: item.groupName,
      e: item.expansion,
      t: item.tier,
      sc: item.sizeClass,
      s: item.slug,
      d,
      m,
      h: item.humanoid,
    });
  }

  const worldBossRows = [];
  for (const item of buildWorldBossPool(wbEntries)) {
    const key = item.id.replace(/^wb:/, '');
    const shard = wbEntries[key] || showcase3DManifest[key] || {};
    const d = Number(shard.cdiId) || 0;
    const m = Number(shard.m2FileDataId) || 0;
    if (!d && !m) continue;
    worldBossRows.push({
      id: item.id,
      n: item.name,
      g: item.groupName,
      e: item.expansion,
      t: item.tier,
      sc: item.sizeClass,
      s: item.slug,
      d,
      m,
      h: item.humanoid,
    });
  }

  const heroRows = [];
  for (const item of buildHeroPool()) {
    const { d, m } = resolveHeroDisplay(item);
    if (!d && !m) continue;
    heroRows.push({
      id: item.id,
      n: item.name,
      g: item.groupName,
      e: inferHeroExpansion(d),
      t: item.tier,
      sc: item.sizeClass,
      s: item.slug,
      d,
      m,
      h: item.humanoid,
    });
  }

  const petRows = [];
  for (const item of buildBattlePetPool(petEntries)) {
    const key = item.id.replace(/^pet:/, '');
    const shard = petEntries[key] || {};
    const d = Number(shard.cdiId) || 0;
    const m = Number(shard.m2FileDataId) || 0;
    if (!d && !m) continue;
    petRows.push({
      id: item.id,
      n: item.name,
      g: item.groupName,
      e: item.expansion,
      t: item.tier,
      sc: item.sizeClass,
      s: item.slug,
      d,
      m,
      h: false,
    });
  }

  const lines = [
    '-- Auto-generated by scripts/export-wtrb-addon.mjs. Do not edit manually.',
    'local _, NS = ...',
    'local Data = NS.Addon.Data',
    '',
    'Data.Variants = {',
  ];

  for (const [vid, info] of Object.entries(QUIZ_VARIANTS)) {
    lines.push(
      `  [${luaString(vid)}] = { id=${luaString(vid)}, label=${luaString(info.shortLabel)}, title=${luaString(info.title)}, catchphrase=${luaString(info.catchphrase)} },`
    );
  }
  lines.push('}', '');

  lines.push('Data.Rivals = {');
  for (const r of BOSS_LORE_RIVALS) {
    const expsLua = r.specialtyExpansions.map(e => `[${luaString(e)}]=true`).join(',');
    lines.push(
      `  { id=${luaString(r.id)}, name=${luaString(r.name)}, short=${luaString(r.shortName)}, title=${luaString(r.title)}, d=${RIVAL_DISPLAY_IDS[r.id] || 26353}, skill=${r.baseSkill}, exps={${expsLua}}, qOk=${luaString(r.quips.correct)}, qNo=${luaString(r.quips.wrong)} },`
    );
  }
  lines.push('}', '');

  const writeRoster = (key, rows) => {
    lines.push(`Data.Rosters[${luaString(key)}] = {`);
    for (const row of rows) {
      lines.push(`  ${formatEntryLua(row)},`);
    }
    lines.push('}', '');
  };

  writeRoster('raid-boss', raidRows);
  writeRoster('world-boss', worldBossRows);
  writeRoster('hero', heroRows);
  writeRoster('battle-pet', petRows);

  const totalCount = raidRows.length + worldBossRows.length + heroRows.length + petRows.length;
  lines.push(
    `Data.Stats = { raidBosses=${raidRows.length}, worldBosses=${worldBossRows.length}, heroes=${heroRows.length}, battlePets=${petRows.length}, total=${totalCount} }`,
    ''
  );

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(join(DATA_DIR, 'RosterData.lua'), lines.join('\n'));
  return {
    raidBosses: raidRows.length,
    worldBosses: worldBossRows.length,
    heroes: heroRows.length,
    battlePets: petRows.length,
    total: totalCount,
  };
}

async function buildMediaTgas() {
  await mkdir(MEDIA_DIR, { recursive: true });
  await Promise.all([
    writeTga(join(ROOT, 'addon/art/wtrb-stage-frame.webp'), join(MEDIA_DIR, 'StageFrame.tga'), 1024, 1024, 'fill'),
    writeTga(join(ROOT, 'addon/art/wtrb-stage-sunburst.webp'), join(MEDIA_DIR, 'StageSunburst.tga'), 1024, 512, 'cover'),
    writeTga(join(ROOT, 'addon/art/wtrb-stage-comic.webp'), join(MEDIA_DIR, 'StageComic.tga'), 1024, 512, 'cover'),
    writeTga(join(ROOT, 'addon/art/wtrb-stage-comic-reveal.webp'), join(MEDIA_DIR, 'StageComicReveal.tga'), 1024, 512, 'cover'),
    writeTga(join(ROOT, 'addon/art/wtrb-icon.webp'), join(MEDIA_DIR, 'AddonIcon.tga'), 256, 256, 'cover'),
    writeTga(join(ROOT, 'src/brand-masthead.webp'), join(MEDIA_DIR, 'BrandMasthead.tga'), 256, 128, 'contain'),
    writeTga(join(ROOT, 'src/quiz-logo-raid-boss.webp'), join(MEDIA_DIR, 'LogoRaidBoss.tga'), 512, 512, 'contain'),
    writeTga(join(ROOT, 'src/quiz-logo-world-boss.webp'), join(MEDIA_DIR, 'LogoWorldBoss.tga'), 512, 512, 'contain'),
    writeTga(join(ROOT, 'src/quiz-logo-hero.webp'), join(MEDIA_DIR, 'LogoHero.tga'), 512, 512, 'contain'),
    writeTga(join(ROOT, 'src/quiz-logo-battle-pet.webp'), join(MEDIA_DIR, 'LogoBattlePet.tga'), 512, 512, 'contain'),
  ]);
}

async function makeSilhouettePng(filePath, width, height) {
  const { data, info } = await sharp(filePath)
    .resize(width, height, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Convert non-transparent pixels to pure crisp silhouette obsidian-black while preserving smooth edge alpha
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 10) {
      data[i] = 8;
      data[i + 1] = 5;
      data[i + 2] = 16;
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

async function renderPixelExactStageShot({ revealed = false, stats }) {
  const [cityBuf, frameBuf, sunburstBuf, logoBuf, brandBuf, bossBuf, rivalBuf] = await Promise.all([
    sharp(join(ROOT, 'addon/art/wtrb-city-bg.webp')).resize(1600, 900, { fit: 'cover' }).blur(1.8).png().toBuffer(),
    sharp(join(ROOT, 'addon/art/wtrb-stage-frame.webp')).resize(1120, 774, { fit: 'fill' }).png().toBuffer(),
    sharp(join(ROOT, 'addon/art/wtrb-stage-sunburst.webp')).resize(720, 382, { fit: 'cover' }).png().toBuffer(),
    sharp(join(ROOT, 'src/quiz-logo-raid-boss.webp')).resize(268, 175, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(),
    sharp(join(ROOT, 'src/brand-masthead.webp')).resize(116, 39, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(),
    revealed
      ? sharp(join(ROOT, 'src/audio-tours/cutouts/illidan-stormrage.webp')).resize(360, 310, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
      : makeSilhouettePng(join(ROOT, 'src/audio-tours/cutouts/illidan-stormrage.webp'), 360, 310),
    sharp(join(ROOT, 'src/audio-tours/cutouts/bronzebeard-legacy.webp')).resize(175, 165, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(),
  ]);

  // Main addon window sits centered at (240, 86) with size 1120 x 774
  const wx = 240;
  const wy = 86;

  const plaque = (x, y, letter, text, state) => {
    const border = state === 'correct' ? '#3ef08f' : state === 'hover' ? '#ffd836' : '#be8f3e';
    const bg = state === 'correct' ? '#104529' : state === 'hover' ? '#2c1e38' : '#1b1526';
    const badgeBg = state === 'correct' ? '#17613a' : '#291c33';
    return `
      <rect x="${x}" y="${y}" width="256" height="52" rx="6" fill="${bg}" stroke="${border}" stroke-width="2"/>
      <rect x="${x + 10}" y="${y + 10}" width="32" height="32" rx="4" fill="${badgeBg}" stroke="${border}" stroke-width="1.5"/>
      <text x="${x + 26}" y="${y + 31}" font-family="DejaVu Sans, sans-serif" font-size="16" font-weight="700" fill="#ffe072" text-anchor="middle">${letter}</text>
      <text x="${x + 54}" y="${y + 31}" font-family="DejaVu Sans, sans-serif" font-size="15.5" font-weight="700" fill="${state === 'correct' ? '#e8fff2' : '#f8f2e4'}">${escapeXml(text)}</text>
    `;
  };

  const ladderRows = [
    ['1', 'Arthasx', '7,840', 'x7', true],
    ['2', 'Jainaproud', '6,420', 'x6', false],
    ['3', 'Thralldk', '5,890', 'x5', false],
    ['4', 'Chromiefan', '5,110', 'x4', false],
    ['5', 'Khadgar (Rival)', '4,850', 'x5', false],
  ].map(([rank, name, score, streak, isSelf], idx) => {
    const ry = wy + 186 + idx * 32;
    return `
      <rect x="${wx + 786}" y="${ry}" width="286" height="27" rx="4" fill="${isSelf ? '#4a2f16' : '#191227'}" stroke="${isSelf ? '#c9933b' : '#3d2d52'}" stroke-width="1"/>
      <text x="${wx + 797}" y="${ry + 18}" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#ffd836">${rank}</text>
      <text x="${wx + 818}" y="${ry + 18}" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="${isSelf ? '700' : '600'}" fill="${isSelf ? '#fff0ad' : '#ece4f7'}">${escapeXml(name)}</text>
      <text x="${wx + 1018}" y="${ry + 18}" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="700" fill="#ffd836" text-anchor="end">${score}</text>
      <text x="${wx + 1062}" y="${ry + 18}" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#ff9633" text-anchor="end">${streak}</text>
    `;
  }).join('');

  const stageBottomHtml = revealed
    ? `
      <rect x="${wx + 54}" y="${wy + 506}" width="692" height="66" rx="8" fill="#120d1ce8" stroke="#3ef08f" stroke-width="2"/>
      <text x="${wx + 72}" y="${wy + 533}" font-family="DejaVu Sans, sans-serif" font-size="19" font-weight="700" fill="#46fa9b">IT'S ILLIDAN STORMRAGE!   +1,420 PTS</text>
      <text x="${wx + 72}" y="${wy + 557}" font-family="DejaVu Sans, sans-serif" font-size="13" fill="#d9cee8">Black Temple · The Burning Crusade   |   Drag 3D model to spin 360°</text>
      <rect x="${wx + 492}" y="${wy + 520}" width="112" height="38" rx="6" fill="#211831" stroke="#9d7b42" stroke-width="1.5"/>
      <text x="${wx + 548}" y="${wy + 544}" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="700" fill="#f3e6d0" text-anchor="middle">3D Web Link</text>
      <rect x="${wx + 614}" y="${wy + 520}" width="120" height="38" rx="6" fill="#704114" stroke="#ffd836" stroke-width="2"/>
      <text x="${wx + 674}" y="${wy + 544}" font-family="DejaVu Sans, sans-serif" font-size="13.5" font-weight="700" fill="#fff7d6" text-anchor="middle">Next Boss →</text>
    `
    : `
      <rect x="${wx + 166}" y="${wy + 532}" width="468" height="28" rx="14" fill="#120c1de8" stroke="#d49e3d" stroke-width="2"/>
      <rect x="${wx + 170}" y="${wy + 536}" width="330" height="20" rx="10" fill="url(#timerGrad)"/>
      <text x="${wx + 400}" y="${wy + 551}" font-family="DejaVu Sans, sans-serif" font-size="13.5" font-weight="700" fill="#ffffff" text-anchor="middle">14.2s</text>
    `;

  const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
    <defs>
      <linearGradient id="timerGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#f59e0b"/>
        <stop offset="100%" stop-color="#ffd836"/>
      </linearGradient>
      <radialGradient id="revealHalo" cx="50%" cy="48%" r="48%">
        <stop offset="0%" stop-color="#fff4bf" stop-opacity="${revealed ? '0.42' : '0.16'}"/>
        <stop offset="100%" stop-color="#fff4bf" stop-opacity="0"/>
      </radialGradient>
      <filter id="dropShadow" x="-10%" y="-10%" width="125%" height="125%">
        <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#04020a" flood-opacity="0.78"/>
      </filter>
    </defs>

    <!-- Blurred In-Game Capital Courtyard Backdrop -->
    <image x="0" y="0" width="1600" height="900" href="data:image/png;base64,${cityBuf.toString('base64')}"/>
    <rect x="0" y="0" width="1600" height="900" fill="#07050f" fill-opacity="0.34"/>

    <!-- Main Addon Window Chassis -->
    <g filter="url(#dropShadow)">
      <image x="${wx}" y="${wy}" width="1120" height="774" href="data:image/png;base64,${frameBuf.toString('base64')}"/>
    </g>

    <!-- Top-Left Live Queue Status Pill -->
    <rect x="${wx + 42}" y="${wy + 30}" width="268" height="34" rx="17" fill="#130e20ee" stroke="#2ee58a" stroke-width="1.8"/>
    <circle cx="${wx + 62}" cy="${wy + 47}" r="6" fill="#2ee58a"/>
    <text x="${wx + 78}" y="${wy + 52}" font-family="DejaVu Sans, sans-serif" font-size="13.5" font-weight="700" fill="#b7ffd8">IN QUEUE · 03:18 · LFR / PVP</text>

    <!-- Top-Right Streak Pill + Controls -->
    <rect x="${wx + 776}" y="${wy + 30}" width="144" height="34" rx="17" fill="#28141aee" stroke="#ff9426" stroke-width="1.8"/>
    <text x="${wx + 848}" y="${wy + 52}" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="700" fill="#ffd836" text-anchor="middle">STREAK  x7</text>
    <rect x="${wx + 930}" y="${wy + 32}" width="52" height="30" rx="6" fill="#1a1326" stroke="#7d6138" stroke-width="1.4"/>
    <text x="${wx + 956}" y="${wy + 52}" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#e5d7f5" text-anchor="middle">SFX</text>
    <rect x="${wx + 990}" y="${wy + 32}" width="56" height="30" rx="6" fill="#1a1326" stroke="#7d6138" stroke-width="1.4"/>
    <text x="${wx + 1018}" y="${wy + 52}" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#e5d7f5" text-anchor="middle">Web</text>
    <rect x="${wx + 1054}" y="${wy + 32}" width="30" height="30" rx="6" fill="#54161e" stroke="#e63946" stroke-width="1.4"/>
    <text x="${wx + 1069}" y="${wy + 52}" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="700" fill="#ffdadf" text-anchor="middle">×</text>

    <!-- Actual On-Brand Pokémon x WoW Mashup Logo Crest (clean clearance above tabs) -->
    <image x="${wx + 412}" y="${wy - 68}" width="268" height="175" href="data:image/png;base64,${logoBuf.toString('base64')}"/>

    <!-- 4 Variant Tabs -->
    ${[
      ['Raid Boss', true],
      ['World Boss', false],
      ['Hero', false],
      ['Battle Pet', false],
    ].map(([lbl, active], i) => {
      const tx = wx + 40 + i * 182;
      return `
        <rect x="${tx}" y="${wy + 114}" width="174" height="34" rx="6" fill="${active ? '#5b3917' : '#181124'}" stroke="${active ? '#ffd836' : '#6e522d'}" stroke-width="${active ? '2' : '1.4'}"/>
        <text x="${tx + 87}" y="${wy + 136}" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="700" fill="${active ? '#fff6cf' : '#c9bddb'}" text-anchor="middle">${lbl}</text>
      `;
    }).join('')}

    <!-- Mode & Difficulty Pills -->
    ${[
      ['Daily 5', true, 40],
      ['Ranked 10', false, 134],
      ['Endless', false, 228],
      ['Queue Chill', false, 322],
    ].map(([lbl, act, ox]) => `
      <rect x="${wx + ox}" y="${wy + 156}" width="88" height="26" rx="5" fill="${act ? '#4d2e14' : '#151020'}" stroke="${act ? '#ffd836' : '#58446c'}" stroke-width="1.3"/>
      <text x="${wx + ox + 44}" y="${wy + 173}" font-family="DejaVu Sans, sans-serif" font-size="11.5" font-weight="700" fill="${act ? '#ffe585' : '#bfb3cf'}" text-anchor="middle">${lbl}</text>
    `).join('')}

    ${[
      ['Easy', false, 452, '#39e58c'],
      ['Normal', false, 530, '#38d9ff'],
      ['Heroic', true, 608, '#f59e0b'],
      ['Mythic', false, 686, '#ff3355'],
    ].map(([lbl, act, ox, col]) => `
      <rect x="${wx + ox}" y="${wy + 156}" width="74" height="26" rx="5" fill="${act ? '#472a09' : '#151020'}" stroke="${act ? col : '#58446c'}" stroke-width="${act ? '1.8' : '1.3'}"/>
      <text x="${wx + ox + 37}" y="${wy + 173}" font-family="DejaVu Sans, sans-serif" font-size="11.5" font-weight="700" fill="${act ? '#ffdf85' : '#bfb3cf'}" text-anchor="middle">${lbl}</text>
    `).join('')}

    <!-- Main Spotlight Stage (On-Brand Electric Cyan / Crimson Split Sunburst + Obsidian Dais) -->
    <rect x="${wx + 38}" y="${wy + 190}" width="724" height="388" rx="8" fill="#0c0814" stroke="#c8943c" stroke-width="2.5"/>
    <image x="${wx + 40}" y="${wy + 192}" width="720" height="382" href="data:image/png;base64,${sunburstBuf.toString('base64')}"/>
    <rect x="${wx + 40}" y="${wy + 192}" width="720" height="382" fill="url(#revealHalo)"/>

    <!-- Stage Top-Left HUD -->
    <rect x="${wx + 54}" y="${wy + 206}" width="254" height="30" rx="6" fill="#0d0916d9" stroke="#856333" stroke-width="1.2"/>
    <text x="${wx + 66}" y="${wy + 226}" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="700" fill="#ffd836">ROUND 3 / 5</text>
    <text x="${wx + 296}" y="${wy + 226}" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="700" fill="#3ef08f" text-anchor="end">${revealed ? '4,840 PTS' : '3,420 PTS'}</text>

    <!-- Stage Top-Right Live 3D Engine Badge -->
    <rect x="${wx + 516}" y="${wy + 206}" width="230" height="30" rx="6" fill="#0d0916d9" stroke="#38d9ff99" stroke-width="1.2"/>
    <text x="${wx + 631}" y="${wy + 226}" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="700" fill="#a8efff" text-anchor="middle">${revealed ? '3D REVEAL · DRAG TO ROTATE' : 'LIVE IN-GAME 3D SILHOUETTE'}</text>

    <!-- Live Boss Silhouette / Revealed Boss Standing on the Runic Pedestal -->
    <image x="${wx + 220}" y="${wy + 222}" width="360" height="310" href="data:image/png;base64,${bossBuf.toString('base64')}"/>

    <!-- Timer Bar or Post-Reveal Ribbon -->
    ${stageBottomHtml}

    <!-- Answer Deck & Lifelines -->
    <rect x="${wx + 40}" y="${wy + 594}" width="86" height="114" rx="8" fill="#1d142a" stroke="#c8943c" stroke-width="2"/>
    <text x="${wx + 83}" y="${wy + 634}" font-family="DejaVu Sans, sans-serif" font-size="20" font-weight="700" fill="#ffd836" text-anchor="middle">50/50</text>
    <text x="${wx + 83}" y="${wy + 656}" font-family="DejaVu Sans, sans-serif" font-size="12" fill="#d8cde8" text-anchor="middle">Cut 2</text>
    <text x="${wx + 83}" y="${wy + 690}" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="700" fill="#3ef08f" text-anchor="middle">x1</text>

    ${plaque(wx + 138, wy + 594, 'A', 'Illidan Stormrage', revealed ? 'correct' : 'hover')}
    ${plaque(wx + 406, wy + 594, 'B', "Kil'jaeden", 'idle')}
    ${plaque(wx + 138, wy + 656, 'C', 'Archimonde', 'idle')}
    ${plaque(wx + 406, wy + 656, 'D', "Kael'thas Sunstrider", 'idle')}

    <rect x="${wx + 674}" y="${wy + 594}" width="86" height="114" rx="8" fill="#1d142a" stroke="#c8943c" stroke-width="2"/>
    <text x="${wx + 717}" y="${wy + 634}" font-family="DejaVu Sans, sans-serif" font-size="19" font-weight="700" fill="#ffd836" text-anchor="middle">HINT</text>
    <text x="${wx + 717}" y="${wy + 656}" font-family="DejaVu Sans, sans-serif" font-size="12" fill="#d8cde8" text-anchor="middle">Lore Clue</text>
    <text x="${wx + 717}" y="${wy + 690}" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="700" fill="#3ef08f" text-anchor="middle">x2</text>

    <!-- Right Sidebar Top: Guild Queue Ladder (Zero Typos!) -->
    <rect x="${wx + 776}" y="${wy + 114}" width="306" height="296" rx="8" fill="#120d1ef5" stroke="#c8943c" stroke-width="2"/>
    <rect x="${wx + 786}" y="${wy + 124}" width="94" height="28" rx="5" fill="#593718" stroke="#ffd836" stroke-width="1.5"/>
    <text x="${wx + 833}" y="${wy + 143}" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="700" fill="#fff3c2" text-anchor="middle">Guild Ladder</text>
    <rect x="${wx + 884}" y="${wy + 124}" width="90" height="28" rx="5" fill="#181226" stroke="#664f33" stroke-width="1.2"/>
    <text x="${wx + 929}" y="${wy + 143}" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="600" fill="#bfb4cf" text-anchor="middle">My Stats</text>
    <rect x="${wx + 978}" y="${wy + 124}" width="94" height="28" rx="5" fill="#181226" stroke="#664f33" stroke-width="1.2"/>
    <text x="${wx + 1025}" y="${wy + 143}" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="600" fill="#bfb4cf" text-anchor="middle">Options</text>
    <text x="${wx + 797}" y="${wy + 174}" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#9c8fb0">#</text>
    <text x="${wx + 818}" y="${wy + 174}" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#9c8fb0">PLAYER</text>
    <text x="${wx + 1018}" y="${wy + 174}" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#9c8fb0" text-anchor="end">SCORE</text>
    <text x="${wx + 1062}" y="${wy + 174}" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="700" fill="#9c8fb0" text-anchor="end">STRK</text>
    ${ladderRows}
    <rect x="${wx + 788}" y="${wy + 368}" width="282" height="30" rx="6" fill="#1d152c" stroke="#856333" stroke-width="1.4"/>
    <text x="${wx + 929}" y="${wy + 388}" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="700" fill="#f3e6d0" text-anchor="middle">Share Current Score to Chat</text>

    <!-- Right Sidebar Bottom: Lore Rival Card (Brann Bronzebeard) -->
    <rect x="${wx + 776}" y="${wy + 422}" width="306" height="286" rx="8" fill="#120d1ef5" stroke="#c8943c" stroke-width="2"/>
    <rect x="${wx + 790}" y="${wy + 436}" width="278" height="72" rx="8" fill="#efe0bc" stroke="#8f6c38" stroke-width="2"/>
    <text x="${wx + 929}" y="${wy + 466}" font-family="DejaVu Sans, sans-serif" font-size="13.5" font-weight="700" fill="#2c1d10" text-anchor="middle">${revealed ? '"Knew that silhouette from' : '"Who\'s hiding in those'}</text>
    <text x="${wx + 929}" y="${wy + 488}" font-family="DejaVu Sans, sans-serif" font-size="13.5" font-weight="700" fill="#2c1d10" text-anchor="middle">${revealed ? 'me field journal, champion!"' : 'shadows? Take yer best guess!"'}</text>
    <image x="${wx + 842}" y="${wy + 512}" width="175" height="165" href="data:image/png;base64,${rivalBuf.toString('base64')}"/>
    <text x="${wx + 792}" y="${wy + 694}" font-family="DejaVu Sans, sans-serif" font-size="13.5" font-weight="700" fill="#ffd836">Brann Bronzebeard</text>
    <text x="${wx + 1068}" y="${wy + 694}" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="700" fill="#38d9ff" text-anchor="end">Rival: 3,825</text>

    <!-- Official WoWCosmos Masthead Brand Mark & Footer Status -->
    <rect x="${wx + 126}" y="${wy + 724}" width="626" height="24" rx="12" fill="#0d0916d9" stroke="#664f33" stroke-width="1"/>
    <text x="${wx + 439}" y="${wy + 740}" font-family="DejaVu Sans, sans-serif" font-size="12" fill="#d8cce8" text-anchor="middle">${escapeXml(`${stats.total.toLocaleString('en-US')}+ Native In-Game 3D Models · Retail (Midnight 12.x / TWW) & Classic · /wtrb`)}</text>
    <image x="${wx + 908}" y="${wy + 716}" width="116" height="39" href="data:image/png;base64,${brandBuf.toString('base64')}"/>
  </svg>`;

  return Buffer.from(svgStr);
}

async function renderVariantsShowcaseShot(stats) {
  const [bgBuf, brandBuf, lRaid, lWorld, lHero, lPet] = await Promise.all([
    sharp(join(ROOT, 'addon/art/wtrb-banner.webp')).resize(1600, 900, { fit: 'cover' }).png().toBuffer(),
    sharp(join(ROOT, 'src/brand-masthead.webp')).resize(168, 56, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(),
    sharp(join(ROOT, 'src/quiz-logo-raid-boss.webp')).resize(380, 248, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(),
    sharp(join(ROOT, 'src/quiz-logo-world-boss.webp')).resize(380, 248, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(),
    sharp(join(ROOT, 'src/quiz-logo-hero.webp')).resize(380, 248, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(),
    sharp(join(ROOT, 'src/quiz-logo-battle-pet.webp')).resize(380, 248, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(),
  ]);

  const cards = [
    { x: 96, y: 174, logo: lRaid, accent: '#ffd836', glow: '#e61e2a44', count: `${stats.raidBosses} Raid Bosses`, sub: 'Molten Core to Midnight · /wtrb raid' },
    { x: 824, y: 174, logo: lWorld, accent: '#2ee58a', glow: '#16a34a44', count: `${stats.worldBosses} World Bosses`, sub: 'Azuregos, Fel Reaver, Sha of Anger · /wtrb world' },
    { x: 96, y: 520, logo: lHero, accent: '#38d9ff', glow: '#1b4fd844', count: `${stats.heroes} Iconic Heroes`, sub: 'Aspects, Titans, Warchiefs & Legends · /wtrb hero' },
    { x: 824, y: 520, logo: lPet, accent: '#ff9426', glow: '#f9731644', count: `${stats.battlePets.toLocaleString('en-US')} Battle Pets`, sub: 'Murky, Pepe & 2,900+ 3D Critters · /wtrb pet' },
  ];

  const cardsSvg = cards.map(c => `
    <rect x="${c.x}" y="${c.y}" width="680" height="314" rx="18" fill="#130e20e8" stroke="${c.accent}" stroke-width="2.5"/>
    <image x="${c.x + 150}" y="${c.y + 10}" width="380" height="224" href="data:image/png;base64,${c.logo.toString('base64')}"/>
    <text x="${c.x + 340}" y="${c.y + 266}" font-family="DejaVu Sans, sans-serif" font-size="22" font-weight="700" fill="${c.accent}" text-anchor="middle">${escapeXml(c.count)}</text>
    <text x="${c.x + 340}" y="${c.y + 294}" font-family="DejaVu Sans, sans-serif" font-size="15.5" fill="#d9cee8" text-anchor="middle">${escapeXml(c.sub)}</text>
  `).join('');

  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
    <image x="0" y="0" width="1600" height="900" href="data:image/png;base64,${bgBuf.toString('base64')}"/>
    <rect x="0" y="0" width="1600" height="900" fill="#090612" fill-opacity="0.78"/>
    <image x="96" y="48" width="168" height="56" href="data:image/png;base64,${brandBuf.toString('base64')}"/>
    <text x="800" y="88" font-family="Georgia, DejaVu Serif, serif" font-size="42" font-weight="700" fill="#fff4d2" text-anchor="middle">4 Playable Variants · One Standalone Addon</text>
    <text x="800" y="132" font-family="DejaVu Sans, sans-serif" font-size="20" fill="#d4c6e8" text-anchor="middle">${escapeXml(`All ${stats.total.toLocaleString('en-US')}+ models render natively in 3D inside World of Warcraft using your local game client`)}</text>
    ${cardsSvg}
  </svg>`);
}

async function buildListingAssets(stats) {
  await Promise.all([
    mkdir(LISTING_DIR, { recursive: true }),
    mkdir(WEB_ADDON_DIR, { recursive: true }),
  ]);

  // 400x400 Emblem Icon
  const iconPng = await sharp(join(ROOT, 'addon/art/wtrb-icon.webp')).resize(400, 400).png().toBuffer();
  await Promise.all([
    sharp(iconPng).png({ compressionLevel: 9 }).toFile(join(LISTING_DIR, 'wtrb-icon-400x400.png')),
    sharp(iconPng).webp({ quality: 90 }).toFile(join(WEB_ADDON_DIR, 'wtrb-icon-400x400.webp')),
  ]);

  // 1200x400 Showcase Banner
  const bgBuf = await sharp(join(ROOT, 'addon/art/wtrb-banner.webp')).resize(1200, 400, { fit: 'cover' }).png().toBuffer();
  const iconBuf = await sharp(join(ROOT, 'addon/art/wtrb-icon.webp')).resize(196, 196).png().toBuffer();
  const logoBuf = await sharp(join(ROOT, 'src/quiz-logo-raid-boss.webp')).resize(360, 140, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();

  const bannerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400" viewBox="0 0 1200 400">
    <defs>
      <linearGradient id="leftShade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#0d0815" stop-opacity="0.96"/>
        <stop offset="62%" stop-color="#0d0815" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="#0d0815" stop-opacity="0.16"/>
      </linearGradient>
      <clipPath id="wtrbIconClip">
        <circle cx="166" cy="200" r="95"/>
      </clipPath>
    </defs>
    <image x="0" y="0" width="1200" height="400" href="data:image/png;base64,${bgBuf.toString('base64')}"/>
    <rect x="0" y="0" width="1200" height="400" fill="url(#leftShade)"/>
    <rect x="14" y="14" width="1172" height="372" fill="none" stroke="#c8943c" stroke-width="2"/>
    <image x="68" y="102" width="196" height="196" clip-path="url(#wtrbIconClip)" href="data:image/png;base64,${iconBuf.toString('base64')}"/>
    <text x="296" y="114" font-family="DejaVu Sans, sans-serif" font-size="16" font-weight="700" fill="#ffd836" letter-spacing="4">STANDALONE WOW QUEUE MINIGAME ADD-ON</text>
    <image x="272" y="126" width="340" height="142" href="data:image/png;base64,${logoBuf.toString('base64')}"/>
    <text x="296" y="302" font-family="DejaVu Sans, sans-serif" font-size="22" fill="#f7eefc">${escapeXml(`${stats.total.toLocaleString('en-US')}+ Live 3D Silhouettes · Raid Bosses, Heroes & Pets`)}</text>
    <text x="296" y="336" font-family="DejaVu Sans, sans-serif" font-size="16" fill="#d4c2e6">Auto-Queue Companion · Live Guild Queue Ladder · Retail &amp; Classic</text>
  </svg>`;

  await Promise.all([
    sharp(Buffer.from(bannerSvg)).png({ compressionLevel: 9 }).toFile(join(LISTING_DIR, 'wtrb-banner-1200x400.png')),
    sharp(Buffer.from(bannerSvg)).webp({ quality: 90 }).toFile(join(WEB_ADDON_DIR, 'wtrb-banner-1200x400.webp')),
  ]);

  // 3 Pixel-Exact On-Brand Showcase Screenshots (Silhouette Stage, Full-Color Reveal, 4 Variants!)
  const [shot01, shot02, shot03] = await Promise.all([
    renderPixelExactStageShot({ revealed: false, stats }),
    renderPixelExactStageShot({ revealed: true, stats }),
    renderVariantsShowcaseShot(stats),
  ]);

  await Promise.all([
    sharp(shot01).png({ compressionLevel: 9 }).toFile(join(LISTING_DIR, 'wtrb-screenshot-01-ingame.png')),
    sharp(shot01).webp({ quality: 90 }).toFile(join(WEB_ADDON_DIR, 'wtrb-screenshot-01-ingame.webp')),
    sharp(shot02).png({ compressionLevel: 9 }).toFile(join(LISTING_DIR, 'wtrb-screenshot-02-reveal.png')),
    sharp(shot02).webp({ quality: 90 }).toFile(join(WEB_ADDON_DIR, 'wtrb-screenshot-02-reveal.webp')),
    sharp(shot03).png({ compressionLevel: 9 }).toFile(join(LISTING_DIR, 'wtrb-screenshot-03-variants.png')),
    sharp(shot03).webp({ quality: 90 }).toFile(join(WEB_ADDON_DIR, 'wtrb-screenshot-03-variants.webp')),
  ]);

  // CurseForge & Wago Descriptions
  const cfDesc = `# Who's That Raid Boss?! — In-Game 3D Silhouette Quiz & Live Party Mode

Turn every Dungeon, Raid Finder, Battleground, Solo Shuffle queue, or pre-pull raid break into a lightning-fast Warcraft lore showdown — solo or live with your entire Guild, Raid, or Party!

**Who's That Raid Boss?!** renders **${stats.total.toLocaleString('en-US')}+ live 3D Warcraft models** natively inside World of Warcraft as dramatic silhouettes against a painted sunburst raid pedestal — complete with **Live In-Game Multiplayer Party Mode**, dramatic full-color reveals, interactive 360° 3D model inspection, animated Lore Rivals, and a live **Guild Queue Ladder**.

## Highlights
- **NEW in v1.1.0 — Live In-Game Multiplayer Party Mode (\`/wtrb party\`):**
  - Host or join live synchronized 3D silhouette matches across **Guild**, **Raid**, **Party**, or **Instance** channels with zero external servers or libraries!
  - Everyone sees the **exact same 3D boss silhouette & 4 choices simultaneously**, with live lock-in counters, **WHO'S IN THE LEAD** reveal banners, and non-intrusive **Party Invite Toasts**.
  - **Gold / Silver / Bronze Podium & Mario Party Awards:** Celebrate **Speed Demon**, **Bloodlust Active**, and **Galaxy Brain Snail**, plus roast your raid with **Leeroy Jenkins**, **AFK at Summoning Stone**, and **Standing in Fire** (last place)!
  - **One-Click Share to Chat** posts a crisp podium recap to your group/guild chat, plus one-click link to **Web Party Mode** (\`wowcosmos.com/boss-quiz/party/\`) for friends outside WoW.
  - **Midnight 12.0 Encounter-Safe & WoW Forever Ready:** Automatically pauses/hides when a boss encounter, Mythic+ key, or combat begins and resumes cleanly afterward; automatically restricts Classic / WoW Forever (\`16001\` / \`11508\`) parties to Classic-compatible 3D models.
- **4 Playable Variants:**
  - **Raid Bosses (${stats.raidBosses})** — Every iconic raid encounter from Molten Core to Midnight.
  - **World Bosses (${stats.worldBosses})** — Colossal roaming legends from Azuregos & Fel Reaver to Sha of Anger & Oondasta.
  - **Heroes (${stats.heroes})** — Legendary Warcraft champions, Dragon Aspects, Titans, and villains.
  - **Battle Pets (${stats.battlePets.toLocaleString('en-US')})** — From Murky & Pepe to obscure critter lookalikes!
- **Built for Queue Waiting (Idler Companion):**
  - Automatically tracks **Dungeon (LFD), Raid Finder (LFR), and PvP/Arena queues** with a live queue timer pill in the header.
  - Choose between **Queue Toast Prompt**, **Auto-Open on Queue**, or **Manual Only**.
  - **Instant Combat & Queue-Pop Safety:** Auto-pauses your countdown timer and cleanly hides the window the millisecond a queue pops, combat starts, or a boss is pulled!
- **4 Solo Modes & 4 Difficulties:**
  - **Daily 5** (shared UTC seed across all players), **Ranked 10**, **Endless Survival**, and **Queue Chill** (no timer!).
  - **Easy (LFR)**, **Normal**, **Heroic**, and **Mythic (Insane — off-angle rotated 3D silhouettes, 12s clock, no 50/50!)**.
- **Live Guild Queue Ladder & Animated 3D Lore Rivals:**
  - Syncs scores & streaks live with guildmates and party/raid members via WoW's addon channel (\`WTRB1\`).
  - Face off against live 3D animated portraits of **Brann Bronzebeard, Chromie, Archmage Khadgar, Lorewalker Cho, and Millhouse Manastorm**.
- **Retail & Classic Compatible:** Supports Midnight (12.0.1), The War Within (11.x), Classic Era / WoW Forever (\`16001\` / \`11508\`), TBC Classic (\`20505\`), and Mists of Pandaria Classic (\`50503\`) with zero external libraries required.

## Slash Commands
- \`/wtrb\` (or \`/raidboss\`, \`/bossquiz\`) — Toggle the quiz stage
- \`/wtrb party\` — Open directly to the Live In-Game Party Mode tab
- \`/wtrb host\` — Host a Live Party in your current Guild / Raid / Party / Instance channel
- \`/wtrb webparty\` — Copy the wowcosmos.com/boss-quiz/party/ Web Party URL
- \`/wtrb daily | ranked | endless | chill\` — Jump straight into a solo mode
- \`/wtrb raid | world | hero | pet\` — Switch variant and start immediately
- \`/wtrb minimap\` — Show or hide the minimap button
- \`/wtrb sound\` — Mute or unmute sound effects
- \`/wtrb web\` — Copy the wowcosmos.com/boss-quiz/ URL

Companion to **[wowcosmos.com/boss-quiz/](https://wowcosmos.com/boss-quiz/)** and **[wowcosmos.com/boss-quiz/party/](https://wowcosmos.com/boss-quiz/party/)**. Free & open source (MIT).
`;

  await writeFile(join(LISTING_DIR, 'CURSEFORGE_DESCRIPTION.md'), cfDesc);
}

async function packageZip() {
  await mkdir(DIST_DIR, { recursive: true });
  const zipPath = join(DIST_DIR, `WhosThatRaidBoss-${WTRB_ADDON_VERSION}.zip`);
  await rm(zipPath, { force: true });
  await execFileAsync('zip', ['-rq', zipPath, 'WhosThatRaidBoss', '-x', '*.DS_Store', '*__MACOSX*'], {
    cwd: join(ROOT, 'addon'),
  });
  const info = await stat(zipPath);
  return { zipPath, sizeBytes: info.size };
}

async function main() {
  const shouldPackage = process.argv.includes('--package');
  const stats = await buildRosterLua();
  await buildMediaTgas();
  await buildListingAssets(stats);
  console.log(`[wtrb-export] Exported RosterData.lua (${stats.total} entries: ${stats.raidBosses} raids, ${stats.worldBosses} world bosses, ${stats.heroes} heroes, ${stats.battlePets} pets)`);
  console.log('[wtrb-export] Generated power-of-two 32-bit TGA textures and listing assets.');

  if (shouldPackage) {
    const { zipPath, sizeBytes } = await packageZip();
    console.log(`[wtrb-export] Packaged ${zipPath} (${(sizeBytes / 1024 / 1024).toFixed(2)} MB)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
