import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { audioTours } from '../src/audio-tours-data.js';
import { renderAddonPage, ADDON_RELEASE_VERSION, WTRB_RELEASE_VERSION, WTRB_ZIP_FILE } from '../scripts/addon-page.js';
import { siteDiscovery } from '../scripts/site-discovery.js';
import { addonPath } from '../src/library-paths.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const CORE_DIR = join(ROOT, 'addon', 'WoWCosmos');
const WTRB_DIR = join(ROOT, 'addon', 'WhosThatRaidBoss');

test('WoWCosmos .toc files exist and reference valid Lua source files', async () => {
  const tocFiles = [
    'WoWCosmos.toc',
    'WoWCosmos_Mainline.toc',
    'WoWCosmos_Classic.toc',
    'WoWCosmos_TBC.toc',
    'WoWCosmos_Mists.toc',
  ];

  for (const name of tocFiles) {
    const content = await readFile(join(CORE_DIR, name), 'utf8');
    assert.match(content, /^## Interface:\s+\d+/m, `${name} declares Interface version`);
    assert.match(content, /^## Title:/m, `${name} declares Title`);
    assert.match(content, /^## Version:\s+\d+\.\d+\.\d+/m, `${name} declares Version`);

    const referencedFiles = content
      .split('\n')
      .map(line => line.trim())
      .filter(line => line && !line.startsWith('#'));

    assert.ok(referencedFiles.length >= 8, `${name} lists core & data Lua files`);
    for (const rel of referencedFiles) {
      const normalized = rel.replace(/\\/g, '/');
      const info = await stat(join(CORE_DIR, normalized));
      assert.ok(info.size > 0, `${name} -> ${normalized} exists and is non-empty`);
    }
  }

  const mainToc = await readFile(join(CORE_DIR, 'WoWCosmos.toc'), 'utf8');
  assert.match(mainToc, /120001/, 'supports Midnight 12.0.1 Retail interface');
  assert.match(mainToc, /16001/, 'supports Classic Era / Forever interface');
});

test('Optional audio pack addons declare dependencies on WoWCosmos', async () => {
  for (const pack of ['WoWCosmos_Audio_Chronicles', 'WoWCosmos_Audio_Raids']) {
    const toc = await readFile(join(ROOT, 'addon', pack, `${pack}.toc`), 'utf8');
    assert.match(toc, /^## Dependencies:\s*WoWCosmos/m, `${pack} depends on WoWCosmos`);
    const lua = await readFile(join(ROOT, 'addon', pack, 'Pack.lua'), 'utf8');
    assert.match(lua, /RegisterAudioPack/, `${pack}/Pack.lua registers with WoWCosmos`);
  }
});

test('Exported Lua data files cover all audio tours, chapters, lore dossiers, and valid TGA icon', async () => {
  const tourLua = await readFile(join(CORE_DIR, 'Data', 'TourData.lua'), 'utf8');
  const loreLua = await readFile(join(CORE_DIR, 'Data', 'LoreData.lua'), 'utf8');
  const mapLua = await readFile(join(CORE_DIR, 'Data', 'MapIndex.lua'), 'utf8');

  const expectedStops = audioTours.reduce((sum, t) => sum + (t.stops?.length || 0), 0);
  assert.match(tourLua, new RegExp(`Stats\\.tourCount=${audioTours.length}\\b`), 'TourData exports all audio tours');
  assert.match(tourLua, new RegExp(`Stats\\.stopCount=${expectedStops}\\b`), 'TourData exports all chapter stops');

  const loreEntries = (loreLua.match(/^Lore\[/gm) || []).length;
  assert.ok(loreEntries >= 400, `LoreData exports rich lore catalog (${loreEntries} entries)`);

  assert.match(mapLua, /MapIdToPlace\[84\]="stormwind-city"/, 'MapIndex maps Retail Stormwind uiMapID');
  assert.match(mapLua, /MapIdToPlace\[1453\]="stormwind-city"/, 'MapIndex maps Classic Stormwind uiMapID');

  // Verify valid 256x256 uncompressed 32-bit TGA icon
  const tga = await readFile(join(CORE_DIR, 'Media', 'WoWCosmosIcon.tga'));
  assert.equal(tga[2], 2, 'TGA image type is uncompressed true-color');
  assert.equal(tga.readUInt16LE(12), 256, 'TGA width is 256');
  assert.equal(tga.readUInt16LE(14), 256, 'TGA height is 256');
  assert.equal(tga[16], 32, 'TGA depth is 32 bpp');
  assert.equal(tga.length, 18 + 256 * 256 * 4, 'TGA byte length matches 256x256 RGBA');
});

test('CurseForge, Wago & WoWInterface listing assets and descriptions exist', async () => {
  const expectedFiles = [
    'addon/listing/icon-400x400.png',
    'addon/listing/icon-chronicles-400x400.png',
    'addon/listing/icon-raids-400x400.png',
    'addon/listing/banner-1200x400.png',
    'addon/listing/screenshot-01-audio-tours.png',
    'addon/listing/screenshot-02-world-map-lore.png',
    'addon/listing/screenshot-03-raid-chronicles.png',
    'addon/listing/screenshot-04-cosmos-companion.png',
    'addon/listing/screenshot-05-settings.png',
    'addon/listing/CURSEFORGE_DESCRIPTION.md',
    'addon/listing/WAGO_DESCRIPTION.md',
    'addon/listing/WOWINTERFACE_DESCRIPTION.bbcode',
    'addon/listing/PUBLISH_CHECKLIST.md',
    'src/addon/banner-1200x400.webp',
    'src/addon/screenshot-01-audio-tours.webp',
  ];

  for (const rel of expectedFiles) {
    const info = await stat(join(ROOT, rel));
    assert.ok(info.size > 200, `${rel} exists and is non-empty`);
  }
});

test('Illustrated addon ships a valid texture tile for every audio tour', async () => {
  const manifest = await readFile(join(CORE_DIR, 'Data', 'ArtData.lua'), 'utf8');
  const tours = manifest.split(' Places = {')[0];
  const tiles = new Map([...tours.matchAll(/\["([^"]+)"\]=\{"(Illustrations\d+)",(\d+),(\d+)\}/g)]
    .map(([, id, sheet, x, y]) => [id, { sheet, x: Number(x), y: Number(y) }]));
  assert.equal(tiles.size, audioTours.length);
  for (const { id } of audioTours) {
    const tile = tiles.get(id);
    assert.ok(tile, `Artwork for ${id}`);
    assert.equal(tile.x % 256, 0);
    assert.equal(tile.y % 128, 0);
    assert.ok(tile.x >= 0 && tile.x + 256 <= 1024);
    assert.ok(tile.y >= 0 && tile.y + 128 <= 1024);
  }
  const featured = [...manifest.matchAll(/\["([^"]+)"\]=\{"Featured",(\d+),(\d+),512,512\}/g)];
  for (const id of ['arthas-menethil', 'raid-icecrown-citadel', 'eversong-woods', 'icecrown-citadel', 'silvermoon-city']) {
    const tile = featured.find(([, tileId]) => tileId === id);
    assert.ok(tile, `Featured artwork for ${id}`);
    assert.ok([0, 512].includes(Number(tile[2])) && [0, 256].includes(Number(tile[3])));
  }
  const textures = [...new Set([...tiles.values()].map(tile => tile.sheet))];
  for (const texture of [...textures, 'AtlasFrame', 'Observatory', 'Featured', 'ChroniclesIcon', 'RaidsIcon']) {
    const data = await readFile(join(CORE_DIR, 'Media', texture + '.tga'));
    const width = data.readUInt16LE(12);
    const height = data.readUInt16LE(14);
    assert.equal(data[2], 2);
    assert.equal(data[16], 32);
    assert.equal(data.length, 18 + width * height * 4);
    if (texture === 'Featured') assert.deepEqual([width, height], [1024, 512]);
    if (textures.includes(texture)) assert.deepEqual([width, height], [1024, 1024]);
  }
});

test('Addon control textures use the same state art as the listing renderer', async () => {
  const { controlRows, renderControlFaces } = await import('../scripts/addon-art.mjs');
  const { default: sharp } = await import('sharp');
  const art = await readFile(join(CORE_DIR, 'Data', 'ArtData.lua'), 'utf8');
  const tga = await readFile(join(CORE_DIR, 'Media', 'AtlasControls.tga'));
  const faces = await renderControlFaces();
  assert.deepEqual([tga.readUInt16LE(12), tga.readUInt16LE(14), tga[16]], [256, 256, 32]);
  assert.equal(tga.length, 18 + 256 * 256 * 4);
  for (const [state, row] of Object.entries(controlRows)) {
    assert.match(art, new RegExp(`\\b${state} = ${row}\\b`));
    const rgba = await sharp(faces[state]).toColourspace('srgb').ensureAlpha().raw().toBuffer();
    const start = 18 + row * 256 * 4;
    for (let index = 0; index < rgba.length; index += 4) {
      [rgba[index], rgba[index + 2]] = [rgba[index + 2], rgba[index]];
    }
    assert.deepEqual(tga.subarray(start, start + rgba.length), rgba, state);
  }
  assert.deepEqual(
    await readFile(join(CORE_DIR, 'Media', 'Cinzel.ttf')),
    await readFile(join(ROOT, 'brand', 'social', 'cinzel.ttf')),
  );
});

test('/addon/ web page renders download packs, slash command table, and appears in sitemap & llms.txt', () => {
  const origin = 'https://wowcosmos.com';
  const html = renderAddonPage(origin, 'en');

  assert.match(html, /WoWCosmos In-Game Atlas &amp; Audio Tours/);
  assert.match(html, new RegExp(`WoWCosmos-${ADDON_RELEASE_VERSION}\\.zip`));
  assert.match(html, new RegExp(`WoWCosmos_Audio_Chronicles-${ADDON_RELEASE_VERSION}\\.zip`));
  assert.match(html, new RegExp(`WoWCosmos_Audio_Raids-${ADDON_RELEASE_VERSION}\\.zip`));
  const stopCount = audioTours.reduce((sum, tour) => sum + tour.stops.length, 0);
  assert.ok(html.includes(`<dt>Voice Chapters</dt><dd>${stopCount}</dd>`));
  assert.doesNotMatch(html, />,\s*<(?:link rel="alternate"|meta property="og:locale)/);
  assert.match(html, /href="\/addon\/" aria-current="page"[\s\S]*?WoW Addons/);
  assert.match(html, /role="region" aria-labelledby="addon-commands-caption"/);
  assert.match(html, /\/wc tours/);
  assert.match(html, /Who’s That Raid Boss\?! — In-Game 3D Silhouette Quiz/);
  assert.match(html, new RegExp(WTRB_ZIP_FILE.replaceAll('.', '\\.')));
  assert.match(html, /\/wtrb/);

  const outbound = [...html.matchAll(/<a\b[^>]*\bhref="https:[^"]+"[^>]*>/g)];
  assert.ok(outbound.some(([tag]) => /\sdownload>/.test(tag)));
  for (const [tag] of outbound) {
    assert.match(tag, /\btarget="_blank"/);
    assert.match(tag, /\brel="[^"]*\bnoopener\b/);
  }


  const sitemapEn = siteDiscovery.get('/sitemap-en.xml').render(origin);
  assert.ok(sitemapEn.includes(`<loc>${origin}${addonPath}</loc>`), 'sitemap-en.xml includes /addon/');

  const llms = siteDiscovery.get('/llms.txt').render(origin);
  assert.ok(llms.includes(`${origin}${addonPath}`), 'llms.txt includes /addon/');
});

test('WhosThatRaidBoss standalone WoW addon has valid TOCs, Lua modules, 3,500+ 3D roster entries, and power-of-two TGA media', async () => {
  const tocFiles = [
    'WhosThatRaidBoss.toc',
    'WhosThatRaidBoss_Mainline.toc',
    'WhosThatRaidBoss_Classic.toc',
    'WhosThatRaidBoss_TBC.toc',
    'WhosThatRaidBoss_Mists.toc',
  ];

  for (const name of tocFiles) {
    const content = await readFile(join(WTRB_DIR, name), 'utf8');
    assert.match(content, /^## Interface:\s+\d+/m, `${name} declares Interface version`);
    assert.match(content, new RegExp(`^## Version:\\s+${WTRB_RELEASE_VERSION.replaceAll('.', '\\.')}`, 'm'), `${name} declares Version`);
    assert.match(content, /^## SavedVariables:\s+WhosThatRaidBossDB/m, `${name} declares SavedVariables`);

    const referencedFiles = content
      .split('\n')
      .map(line => line.trim())
      .filter(line => line && !line.startsWith('#'));

    assert.ok(referencedFiles.length >= 7, `${name} lists all core, engine, queue, comms, UI & data Lua files`);
    for (const rel of referencedFiles) {
      const normalized = rel.replace(/\\/g, '/');
      const info = await stat(join(WTRB_DIR, normalized));
      assert.ok(info.size > 0, `${name} -> ${normalized} exists and is non-empty`);
    }
  }

  const rosterLua = await readFile(join(WTRB_DIR, 'Data', 'RosterData.lua'), 'utf8');
  assert.match(rosterLua, /Data\.Rosters\["raid-boss"\]/, 'exports Raid Boss roster');
  assert.match(rosterLua, /Data\.Rosters\["world-boss"\]/, 'exports World Boss roster');
  assert.match(rosterLua, /Data\.Rosters\["hero"\]/, 'exports Hero roster');
  assert.match(rosterLua, /Data\.Rosters\["battle-pet"\]/, 'exports Battle Pet roster');
  assert.match(rosterLua, /Data\.Rivals\s*=/, 'exports Lore Rivals with 3D displayIds');
  const totalMatch = rosterLua.match(/total=(\d+)/);
  assert.ok(totalMatch && Number(totalMatch[1]) >= 3500, `exports 3,500+ total 3D entries (got ${totalMatch?.[1]})`);

  const expectedTgas = [
    ['StageFrame.tga', 1024, 1024],
    ['StageSunburst.tga', 1024, 512],
    ['StageComic.tga', 1024, 512],
    ['StageComicReveal.tga', 1024, 512],
    ['AddonIcon.tga', 256, 256],
    ['BrandMasthead.tga', 256, 128],
    ['LogoRaidBoss.tga', 512, 512],
    ['LogoWorldBoss.tga', 512, 512],
    ['LogoHero.tga', 512, 512],
    ['LogoBattlePet.tga', 512, 512],
  ];
  for (const [file, w, h] of expectedTgas) {
    const data = await readFile(join(WTRB_DIR, 'Media', file));
    assert.equal(data[2], 2, `${file} is uncompressed true-color TGA`);
    assert.equal(data.readUInt16LE(12), w, `${file} width is ${w}`);
    assert.equal(data.readUInt16LE(14), h, `${file} height is ${h}`);
    assert.equal(data[16], 32, `${file} is 32-bit BGRA`);
    assert.equal(data.length, 18 + w * h * 4, `${file} byte length matches ${w}x${h}x4`);
  }

  for (const rel of [
    'addon/listing-wtrb/wtrb-icon-400x400.png',
    'addon/listing-wtrb/wtrb-banner-1200x400.png',
    'addon/listing-wtrb/wtrb-screenshot-01-ingame.png',
    'addon/listing-wtrb/wtrb-screenshot-02-reveal.png',
    'addon/listing-wtrb/wtrb-screenshot-03-variants.png',
    'addon/listing-wtrb/CURSEFORGE_DESCRIPTION.md',
    'src/addon/wtrb-icon-400x400.webp',
    'src/addon/wtrb-banner-1200x400.webp',
    'src/addon/wtrb-screenshot-01-ingame.webp',
    'src/addon/wtrb-screenshot-02-reveal.webp',
    'src/addon/wtrb-screenshot-03-variants.webp',
  ]) {
    const info = await stat(join(ROOT, rel));
    assert.ok(info.size > 500, `${rel} exists and is non-empty`);
  }
});
