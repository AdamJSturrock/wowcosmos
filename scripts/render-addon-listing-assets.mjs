#!/usr/bin/env node
/**
 * Render upload-ready artwork and stand-alone previews of the addon UI.
 * The previews use the same source art and layouts as the Lua panels.
 */
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import sharp from 'sharp';
import { addonIcons, atlasFont, atlasFrame, observatory, observatoryFocus, placeArt, renderControlFaces, tourArt } from './addon-art.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const listing = join(root, 'addon', 'listing');
const web = join(root, 'src', 'addon');

const gold = '#f5d19a';
const bronze = '#9c6e40';
const muted = '#b5c8d6';

const [fontBytes, controls, grain] = await Promise.all([
  readFile(join(root, atlasFont)),
  renderControlFaces(),
  sharp(join(root, atlasFrame)).resize(400, 300, { fit: 'fill' })
    .extract({ left: 80, top: 60, width: 240, height: 180 }).png().toBuffer(),
]);
const headingFont = opentype.parse(Uint8Array.from(fontBytes).buffer);
const faces = Object.fromEntries(Object.entries(controls).map(([state, png]) => [state, imageUrl(png)]));
const panelGrain = imageUrl(grain);

function imageUrl(png) {
  return 'data:image/png;base64,' + png.toString('base64');
}

function raster(x, y, width, height, url, opacity = 1) {
  return `<image x="${x}" y="${y}" width="${width}" height="${height}" href="${url}" opacity="${opacity}" preserveAspectRatio="none"/>`;
}

function inlay(x, y, width, height) {
  return rect(x, y, width, height, '#060c14', bronze) +
    raster(x + 1, y + 1, width - 2, height - 2, panelGrain, 0.56);
}


function escape(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function words(x, y, value, { size = 15, fill = '#fcf4ec', serif = false, atlas = false, extra = '' } = {}) {
  if (atlas) {
    const glyphs = headingFont.getPath(value, x, y, size).toPathData(2);
    return `<path d="${glyphs}" fill="${fill}" aria-label="${escape(value)}"/>`;
  }
  const font = serif ? 'Georgia, DejaVu Serif, serif' : 'DejaVu Sans, sans-serif';
  return `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" fill="${fill}" ${extra}>${escape(value)}</text>`;
}

function rect(x, y, width, height, fill, stroke = 'none') {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" stroke="${stroke}"/>`;
}

function button(x, y, width, label, active = false, height = 28, primary = false) {
  const state = primary ? 'primary' : active ? 'selected' : 'normal';
  return raster(x, y, width, height, faces[state]) +
    words(x + width / 2, y + height / 2 + 4, label, {
      size: 11, fill: gold, extra: 'text-anchor="middle" font-weight="600"',
    });
}

function svg(width, height, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs><linearGradient id="fade" x2="0" y2="1">
      <stop offset="0%" stop-color="#050c14" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#050c14" stop-opacity="0.99"/>
    </linearGradient>
    <linearGradient id="headerFade">
      <stop offset="0%" stop-color="#050c14" stop-opacity="0.68"/>
      <stop offset="100%" stop-color="#050c14" stop-opacity="0.05"/>
    </linearGradient>
    <linearGradient id="leftFade">
      <stop offset="0%" stop-color="#06101d" stop-opacity="0.98"/>
      <stop offset="25%" stop-color="#06101d" stop-opacity="0.82"/>
      <stop offset="68%" stop-color="#06101d" stop-opacity="0.07"/>
      <stop offset="100%" stop-color="#06101d" stop-opacity="0"/>
    </linearGradient></defs>
    ${body}
  </svg>`;
}

async function art(file, x, y, width, height, { fill = false } = {}) {
  const image = await sharp(join(root, file)).resize(width, height, { fit: fill ? 'fill' : 'cover' }).png().toBuffer();
  return raster(x, y, width, height, imageUrl(image));
}

async function painted(file, x, y, width, height, { frame = false, shade = frame, header = false } = {}) {
  // Start from the same field of view as the 2:1 illustration tiles and the 3:1 observatory.
  const aspect = file === observatory ? 3 : 2;
  const sourceHeight = 512;
  const sourceWidth = sourceHeight * aspect;
  const [focusX, focusY] = file === observatory ? observatoryFocus : [0.5, 0.5];
  const cropW = Math.min(sourceWidth, Math.round(sourceHeight * width / height));
  const cropH = Math.min(sourceHeight, Math.round(sourceWidth * height / width));
  const source = await sharp(join(root, file)).resize(sourceWidth, sourceHeight).png().toBuffer();
  const picture = await sharp(source).extract({
    left: Math.round((sourceWidth - cropW) * focusX),
    top: Math.round((sourceHeight - cropH) * focusY),
    width: cropW, height: cropH,
  }).resize(width, height, { fit: 'fill' }).png().toBuffer();
  return (frame ? rect(x - 1, y - 1, width + 2, height + 2, bronze) : '') +
    raster(x, y, width, height, imageUrl(picture)) +
    (shade ? rect(x, y, width, height, header ? 'url(#headerFade)' : 'url(#fade)') : '');
}

async function save(name, input) {
  await Promise.all([
    sharp(input).png({ compressionLevel: 9 }).toFile(join(listing, name + '.png')),
    sharp(input).webp({ quality: 89 }).toFile(join(web, name + '.webp')),
  ]);
}

const coreIcon = addonIcons.WoWCosmosIcon;

async function renderBanner() {
  const image = await art(observatory, 0, 0, 1200, 400);
  const icon = await art(coreIcon, 62, 109, 174, 174);
  const body = image + rect(0, 0, 1200, 400, 'url(#leftFade)') +
    rect(14, 14, 1172, 372, 'none', '#a67543') + icon +
    words(266, 198, 'WoWCosmos', { serif: true, size: 72, fill: '#fff1da' }) +
    words(271, 248, 'Lore and audio tours in World of Warcraft', { size: 20 });
  await save('banner-1200x400', Buffer.from(svg(1200, 400, body)));
}

async function shell(active) {
  const frame = await art(atlasFrame, 0, 0, 1000, 730, { fill: true });
  const banner = await painted(observatory, 24, 16, 952, 94, { frame: true, header: true });
  const icon = rect(48, 36, 50, 50, bronze) + await art(coreIcon, 49, 37, 48, 48);
  const tabs = ['Here & Now', 'Audio Tours', 'Lore Codex', 'Settings & Packs'];
  return frame + banner + icon +
    words(109, 61, 'WoWCosmos', { size: 30, atlas: true, fill: gold }) +
    words(110, 79, 'Atlas, Lore & Audio Tours', { size: 11 }) +
    tabs.map((tab, i) => button(24 + i * 142, 117, 136, tab, tab === active, 30)).join('') +
    button(842, 117, 134, 'wowcosmos.com', false, 30) +
    button(952, 20, 24, '×', false, 24);
}

async function tours() {
  const entries = [
    ['arthas-menethil', 'Arthas Menethil: The Fall of a Prince', '10 chapters'],
    ['bronzebeard-legacy', 'The Bronzebeards & Khaz Modan', '10 chapters'],
    ['sylvanas-windrunner', 'Sylvanas Windrunner', '10 chapters'],
    ['thrall-son-of-frostwolf', 'Thrall, Son of Frostwolf', '10 chapters'],
    ['anduin-wrynn', 'Anduin Wrynn', '10 chapters'],
    ['illidan-stormrage', 'Illidan Stormrage', '10 chapters'],
    ['fall-of-lordaeron', 'The Fall of Lordaeron', '8 chapters'],
    ['ancient-kalimdor', 'Ancient Kalimdor', '7 chapters'],
  ];
  const rows = await Promise.all(entries.map(async ([id, label, detail], i) => {
    const y = 194 + 62 * i;
    const picture = await painted(tourArt(id), 36, y + 4, 76, 50);
    return rect(32, y, 254, 58, !i ? '#203c49' : '#0e1b2a') + picture +
      (!i ? rect(32, y, 2, 58, '#d68e49') : '') +
      words(121, y + 22, label, { size: 8.5, fill: !i ? gold : '#fcf4ec' }) +
      words(121, y + 48, detail, { size: 9, fill: muted });
  }));
  const cover = await painted(tourArt('arthas-menethil'), 326, 188, 646, 154, { frame: true });
  return (await shell('Audio Tours')) +
    ['All', 'Expansions', 'Characters', 'Worlds', 'Raids'].map((label, i) => button(28 + i * 94, 155, 88, label, !i, 24)).join('') +
    inlay(740, 155, 230, 22) + words(752, 170, 'Search tours', { size: 10, fill: muted }) +
    inlay(26, 186, 290, 512) + rows.join('') +
    inlay(324, 186, 650, 512) + cover +
    words(338, 310, 'Arthas Menethil: The Fall of a Prince', { size: 26, atlas: true, fill: gold }) +
    words(339, 332, 'Eastern Kingdoms & Northrend  ·  10 chapters', { size: 10, fill: muted }) +
    button(338, 347, 118, 'Play Chapter', false, 26, true) +
    button(462, 347, 74, 'Previous', false, 26) +
    button(542, 347, 74, 'Next', false, 26) +
    button(832, 347, 128, 'Copy Web Tour URL', false, 26) +
    rect(338, 384, 622, 14, '#132434') +
    words(649, 395, 'Ready', { size: 9, extra: 'text-anchor="middle"' }) +
    inlay(338, 407, 622, 56) +
    words(351, 438, 'Follow the prince of Lordaeron from Tirisfal Glades to the Frozen Throne.', { size: 12, fill: gold }) +
    words(340, 487, 'Chapter 1/10 — The Golden Heir of Lordaeron', { size: 14, fill: gold }) +
    words(340, 510, 'Before the plague withered a single leaf, Tirisfal Glades was the emerald crown of humanity.', { size: 11 }) +
    words(340, 529, 'Along its quiet lanes rode young Prince Arthas Menethil, the heir to Lordaeron.', { size: 11 }) +
    words(340, 560, 'Tour Chapters', { size: 14, fill: gold }) +
    ['The Golden Heir of Lordaeron', 'The Cursed Grain of Andorhal', 'The Culling of Stratholme', 'Landfall in Northrend'].map((label, i) =>
      rect(338, 570 + i * 28, 598, 24, i ? '#0e1b2a' : '#203c49') +
      words(350, 587 + i * 28, `${i + 1}.   ${label}`, { size: 12 })).join('');
}

async function here() {
  const scene = await painted(placeArt['eversong-woods'], 26, 156, 948, 286, { frame: true });
  const cards = await Promise.all([
    painted(tourArt('arthas-menethil'), 46, 583, 446, 100, { frame: true }),
    painted(placeArt['silvermoon-city'], 508, 583, 446, 100, { frame: true }),
  ]);
  return (await shell('Here & Now')) +
    inlay(24, 154, 952, 547) + scene +
    words(50, 328, 'CURRENT LOCATION', { size: 11, fill: gold, extra: 'letter-spacing="1"' }) +
    words(50, 369, 'Eversong Woods', { size: 38, atlas: true, fill: '#ffebce' }) +
    words(51, 391, 'Midnight · Quel’Thalas', { size: 13 }) +
    button(50, 401, 178, 'Play Local Tour', false, 28, true) +
    button(236, 401, 146, 'Read Local Lore') +
    button(390, 401, 92, 'Refresh') +
    inlay(44, 454, 912, 98) +
    words(56, 480, 'The blood elves’ forests surround Silvermoon and bear the marks of earlier attacks on the kingdom.', { size: 14 }) +
    words(56, 527, 'Places explored  29 / 541', { size: 11, fill: gold }) +
    words(504, 527, 'Chapters completed  16 / 619', { size: 11, fill: gold }) +
    inlay(56, 533, 428, 7) + rect(57, 534, 23, 5, '#de9c4d') +
    inlay(504, 533, 428, 7) + rect(505, 534, 11, 5, '#de9c4d') +
    cards.join('') + words(60, 673, 'Browse Audio Tours', { atlas: true, size: 21, fill: gold }) +
    words(522, 673, 'Explore the Lore Codex', { atlas: true, size: 21, fill: gold });
}

async function mapDrawer() {
  const frame = await art(atlasFrame, 0, 0, 318, 548, { fill: true });
  const cover = await painted(placeArt['eversong-woods'], 12, 42, 294, 120, { frame: true });
  const icon = rect(11, 11, 26, 26, bronze) + await art(coreIcon, 12, 12, 24, 24);
  return frame + cover + icon +
    words(44, 29, 'WoWCosmos Lore', { size: 13, atlas: true, fill: gold }) +
    button(290, 4, 24, '×', false, 24) +
    words(22, 136, 'Eversong Woods', { atlas: true, size: 21, fill: gold }) +
    words(22, 153, '2 tours · 4 references', { size: 10, fill: muted }) +
    button(14, 172, 290, 'Play: Midnight · Quel’Thalas', false, 24, true) +
    words(17, 225, 'The forest of Quel’Thalas', { size: 14, atlas: true, fill: gold }) +
    words(17, 251, 'Beyond the gates of Silvermoon lie gilded groves,', { size: 9.5 }) +
    words(17, 270, 'sweeping roads, and reminders of the Scourge.', { size: 9.5 }) +
    words(17, 310, 'Warcraft Lore Library', { size: 14, atlas: true, fill: gold }) +
    words(17, 337, '•   The Founding of Quel’Thalas', { size: 10 }) +
    words(17, 361, '•   The Fall of Quel’Thalas', { size: 10 }) +
    button(14, 512, 142, 'Open Full Atlas', false, 24) + button(170, 512, 134, '3D Globe URL', false, 24);
}

async function raidPrompt() {
  const cover = await painted(tourArt('raid-icecrown-citadel'), 4, 4, 146, 118, { frame: true, shade: false });
  return inlay(0, 0, 466, 126) + cover + button(441, 3, 22, '×', false, 22) +
    words(164, 22, 'RAID AUDIO TOUR AVAILABLE', { size: 10, fill: gold, extra: 'letter-spacing="1"' }) +
    words(164, 45, 'Icecrown Citadel:', { atlas: true, size: 17, fill: gold }) +
    words(164, 65, 'Siege of the Frozen Throne', { atlas: true, size: 17, fill: gold }) +
    words(164, 82, 'Chapter 1 · Before the Saronite Gates', { size: 10, fill: muted }) +
    button(164, 94, 118, 'Play Audio Tour', false, 22, true) +
    button(288, 94, 92, 'Read Lore', false, 22) +
    button(386, 94, 74, 'Dismiss', false, 22);
}

async function settings() {
  const picture = await painted(observatory, 534, 157, 440, 540, { frame: true });
  const switches = [
    'Show tour prompts on zone and raid entry',
    'Auto-advance to the next chapter',
    'Hide tour prompts in combat',
    'Play optional tour music on the Music channel',
    'Show the WoWCosmos minimap icon',
    'Show the lore drawer on the World Map',
  ].map((label, i) => {
    const y = 218 + i * 30;
    return raster(42, y, 19, 19, faces.normal) +
      (i === 3 ? '' : words(45, y + 15, '✓', { size: 15, fill: gold })) +
      words(69, y + 15, label, { size: 13 });
  }).join('');
  const packs = await Promise.all([
    [addonIcons.ChroniclesIcon, 'Chronicles & Sagas', 'Installed'],
    [addonIcons.RaidsIcon, 'Raid Lore Tours', 'Transcript only'],
  ].map(async ([file, title, status], i) => {
    const y = 461 + i * 90;
    return inlay(554, y, 400, 80) + await art(file, 566, y + 12, 56, 56) +
      words(636, y + 33, title, { size: 19, atlas: true, fill: gold }) +
      words(636, y + 56, status, { size: 11, fill: i ? muted : '#ace2b6' });
  }));
  return (await shell('Settings & Packs')) +
    inlay(24, 154, 952, 547) + picture +
    words(42, 192, 'Settings', { size: 24, atlas: true, fill: gold }) + switches +
    words(42, 433, 'Narration audio channel', { size: 13, fill: gold }) +
    button(208, 411, 128, 'Dialog  ▾') + button(42, 478, 180, 'Reset Dismissed Prompts') +
    inlay(208, 443, 128, 94) +
    ['Dialog', 'Master', 'SFX'].map((channel, i) => button(212, 447 + i * 30, 120, channel, !i, 26)).join('') +
    words(554, 441, 'Optional Audio Packs', { size: 24, atlas: true, fill: gold }) +
    packs.join('') + button(776, 651, 178, 'Copy Audio Pack Link');
}

async function showcase(name, { title, detail, background, panel, placement }) {
  const backdrop = await art(background, 0, 0, 1600, 900);
  const heading = title.map((line, index) =>
    words(76, 238 + index * 63, line, { serif: true, size: 57, fill: '#fff2da' })).join('');
  const copy = detail.map((line, index) =>
    words(78, 283 + (title.length - 1) * 63 + index * 30, line, { size: 20, fill: '#e4ebef' })).join('');
  const frame = backdrop + rect(0, 0, 1600, 900, 'url(#leftFade)') +
    rect(78, 151, 66, 2, '#d9a45f') + heading + copy +
    words(78, 837, 'Illustrated interface preview', { size: 16, fill: muted }) +
    `<g transform="${placement}">${panel}</g>`;
  await save(name, Buffer.from(svg(1600, 900, frame)));
}

async function main() {
  await Promise.all([mkdir(listing, { recursive: true }), mkdir(web, { recursive: true })]);
  for (const [source, name] of [
    [coreIcon, 'icon-400x400'],
    [addonIcons.ChroniclesIcon, 'icon-chronicles-400x400'],
    [addonIcons.RaidsIcon, 'icon-raids-400x400'],
  ]) {
    const icon = await sharp(join(root, source)).resize(400, 400).png().toBuffer();
    await save(name, icon);
  }
  await renderBanner();
  const windowPlacement = 'translate(485 54) scale(1.08)';
  await showcase('screenshot-01-audio-tours', {
    title: ['Audio Tours'],
    detail: ['Follow the fall of Arthas', 'chapter by chapter.'],
    background: tourArt('arthas-menethil'),
    panel: await tours(),
    placement: windowPlacement,
  });
  await showcase('screenshot-02-world-map-lore', {
    title: ['World Map', 'Lore'],
    detail: ['Discover the history of the', 'places you’re exploring.'],
    background: placeArt['eversong-woods'],
    panel: await mapDrawer(),
    placement: 'translate(1065 80) scale(1.35)',
  });
  await showcase('screenshot-03-raid-chronicles', {
    title: ['Raid Lore'],
    detail: ['Start the story as you enter', 'Icecrown Citadel.'],
    background: tourArt('raid-icecrown-citadel'),
    panel: await raidPrompt(),
    placement: 'translate(78 570) scale(1.55)',
  });
  await showcase('screenshot-04-cosmos-companion', {
    title: ['Here & Now'],
    detail: ['Find local lore and remember', 'where your travels took you.'],
    background: observatory,
    panel: await here(),
    placement: windowPlacement,
  });
  await showcase('screenshot-05-settings', {
    title: ['Settings &', 'Audio Packs'],
    detail: ['Choose your audio channel,', 'voice packs and tour prompts.'],
    background: observatory,
    panel: await settings(),
    placement: windowPlacement,
  });
  console.log('[addon-assets] Updated listing and website artwork.');
}

main().catch(error => {
  console.error('[addon-assets]', error);
  process.exitCode = 1;
});
