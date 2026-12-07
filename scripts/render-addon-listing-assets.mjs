#!/usr/bin/env node
/**
 * Render upload-ready artwork and stand-alone previews of the addon UI.
 * The previews use the same source art and layouts as the Lua panels.
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { addonIcons, atlasFrame, observatory, placeArt, tourArt } from './addon-art.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const listing = join(root, 'addon', 'listing');
const web = join(root, 'src', 'addon');

const gold = '#f5d19a';
const ink = '#08101c';
const bronze = '#85603c';
const muted = '#b5c8d6';

function escape(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function words(x, y, value, { size = 15, fill = '#fcf4ec', serif = false, extra = '' } = {}) {
  const font = serif ? 'Georgia, DejaVu Serif, serif' : 'DejaVu Sans, sans-serif';
  return `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" fill="${fill}" ${extra}>${escape(value)}</text>`;
}

function rect(x, y, width, height, fill, stroke = 'none') {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" stroke="${stroke}"/>`;
}

function button(x, y, width, label, active = false, height = 28, primary = false) {
  const fill = primary ? '#573816' : active ? '#254556' : '#112133';
  return rect(x, y, width, height, fill, bronze) +
    words(x + width / 2, y + height / 2 + 4, label, {
      size: 11, fill: gold, extra: 'text-anchor="middle" font-weight="600"',
    });
}

function svg(width, height, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs><linearGradient id="fade" x2="0" y2="1">
      <stop offset="25%" stop-color="#06101d" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#06101d" stop-opacity="0.98"/>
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

async function art(file, x, y, width, height, { shade = false, fill = false, position = 'centre' } = {}) {
  const image = await sharp(join(root, file))
    .resize(width, height, { fit: fill ? 'fill' : 'cover', position }).png().toBuffer();
  return `<image x="${x}" y="${y}" width="${width}" height="${height}" href="data:image/png;base64,${image.toString('base64')}"/>` +
    (shade ? rect(x, y, width, height, 'url(#fade)') : '');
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
  const banner = await art(observatory, 24, 16, 952, 112, { position: 'north' }) +
    rect(24, 127, 952, 1, '#a67543');
  const icon = await art(coreIcon, 68, 43, 48, 48);
  const tabs = ['Here & Now', 'Audio Tours', 'Lore Codex', 'Settings & Packs'];
  return frame + banner + icon +
    words(128, 66, 'WoWCosmos', { size: 29, serif: true, fill: gold }) +
    words(129, 87, 'Atlas, Lore & Audio Tours', { size: 11 }) +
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
    const picture = await art(tourArt(id), 36, y + 4, 76, 50);
    return rect(32, y, 254, 58, !i ? '#203c49' : '#0e1b2a') + picture +
      (!i ? rect(32, y, 2, 58, '#d68e49') : '') +
      words(121, y + 22, label, { size: 8.5, fill: !i ? gold : '#fcf4ec' }) +
      words(121, y + 48, detail, { size: 9, fill: muted });
  }));
  const cover = await art(tourArt('arthas-menethil'), 328, 188, 646, 154, { shade: true });
  return (await shell('Audio Tours')) +
    ['All', 'Expansions', 'Characters', 'Worlds', 'Raids'].map((label, i) => button(28 + i * 94, 155, 88, label, !i, 24)).join('') +
    rect(740, 155, 230, 22, ink, '#85603c') + words(752, 170, 'Search tours', { size: 10, fill: muted }) +
    rect(26, 186, 290, 512, ink, '#85603c') + rows.join('') +
    rect(324, 186, 650, 512, ink, '#85603c') + cover +
    words(338, 310, 'Arthas Menethil: The Fall of a Prince', { size: 26, serif: true, fill: gold }) +
    words(339, 332, 'Eastern Kingdoms & Northrend  ·  10 chapters', { size: 10, fill: muted }) +
    button(338, 347, 118, 'Play Chapter', false, 26, true) +
    button(462, 347, 74, 'Previous', false, 26) +
    button(542, 347, 74, 'Next', false, 26) +
    button(832, 347, 128, 'Copy Web Tour URL', false, 26) +
    rect(338, 384, 622, 14, '#132434') +
    words(649, 395, 'Ready', { size: 9, extra: 'text-anchor="middle"' }) +
    rect(338, 407, 622, 56, '#0c1a28', '#85603c') +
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
  const scene = await art(placeArt['eversong-woods'], 26, 156, 948, 286, { shade: true });
  const cards = await Promise.all([
    art(tourArt('arthas-menethil'), 46, 583, 446, 100, { shade: true }),
    art(placeArt['eversong-woods'], 508, 583, 446, 100, { shade: true }),
  ]);
  return (await shell('Here & Now')) +
    rect(24, 154, 952, 547, ink, '#85603c') + scene +
    words(50, 328, 'CURRENT LOCATION', { size: 11, fill: gold, extra: 'letter-spacing="1"' }) +
    words(50, 369, 'Eversong Woods', { size: 38, serif: true, fill: '#ffebce' }) +
    words(51, 391, 'Midnight · Quel’Thalas', { size: 13 }) +
    button(50, 401, 178, 'Play Local Tour', false, 28, true) +
    button(236, 401, 146, 'Read Local Lore') +
    button(390, 401, 92, 'Refresh') +
    words(50, 474, 'Golden boughs, scarred borders, and the roads to Silvermoon.', { size: 14 }) +
    words(44, 538, 'Places explored  29 / 540', { size: 11, fill: gold }) +
    words(506, 538, 'Chapters completed  16 / 619', { size: 11, fill: gold }) +
    rect(44, 544, 440, 7, '#132434') + rect(44, 544, 24, 7, '#bc7844') +
    rect(506, 544, 440, 7, '#132434') + rect(506, 544, 12, 7, '#bc7844') +
    cards.join('') + words(60, 673, 'Browse Audio Tours', { serif: true, size: 21, fill: gold }) +
    words(522, 673, 'Explore the Lore Codex', { serif: true, size: 21, fill: gold });
}

async function mapDrawer() {
  const frame = await art(atlasFrame, 0, 0, 318, 548, { fill: true });
  const cover = await art(placeArt['eversong-woods'], 12, 42, 294, 120, { shade: true });
  return frame + cover +
    words(21, 30, 'WoWCosmos Lore', { size: 13, fill: gold }) +
    button(290, 8, 21, '×', false, 20) +
    words(22, 136, 'Eversong Woods', { serif: true, size: 21, fill: gold }) +
    words(22, 153, '2 tours · 4 references', { size: 10, fill: muted }) +
    button(14, 172, 290, 'Play: Midnight · Quel’Thalas', false, 24, true) +
    words(17, 225, 'The forest of Quel’Thalas', { size: 14, serif: true, fill: gold }) +
    words(17, 251, 'Beyond the gates of Silvermoon lie gilded groves,', { size: 9.5 }) +
    words(17, 270, 'sweeping roads, and reminders of the Scourge.', { size: 9.5 }) +
    words(17, 310, 'Warcraft Lore Library', { size: 14, serif: true, fill: gold }) +
    words(17, 337, '•   The Founding of Quel’Thalas', { size: 10 }) +
    words(17, 361, '•   The Fall of Quel’Thalas', { size: 10 }) +
    button(14, 512, 142, 'Open Full Atlas', false, 24) + button(170, 512, 134, '3D Globe URL', false, 24);
}

async function raidPrompt() {
  const cover = await art(tourArt('raid-icecrown-citadel'), 4, 4, 146, 118);
  return rect(0, 0, 466, 126, ink, '#a57645') + cover +
    words(164, 22, 'RAID AUDIO TOUR AVAILABLE', { size: 10, fill: gold, extra: 'letter-spacing="1"' }) +
    words(164, 45, 'Icecrown Citadel:', { serif: true, size: 17, fill: gold }) +
    words(164, 65, 'Siege of the Frozen Throne', { serif: true, size: 17, fill: gold }) +
    words(164, 82, 'Chapter 1 · Before the Saronite Gates', { size: 10, fill: muted }) +
    button(164, 94, 118, 'Play Audio Tour', false, 22, true) +
    button(288, 94, 92, 'Read Lore', false, 22) +
    button(386, 94, 74, 'Dismiss', false, 22);
}

async function settings() {
  const picture = await art(observatory, 534, 157, 440, 540, { shade: true, position: 'east' });
  const switches = [
    'Show tour prompts on zone and raid entry',
    'Auto-advance to the next chapter',
    'Hide tour prompts in combat',
    'Play optional tour music on the Music channel',
    'Show the WoWCosmos minimap icon',
    'Show the lore drawer on the World Map',
  ].map((label, i) => {
    const y = 218 + i * 30;
    return rect(42, y, 19, 19, '#112133', bronze) +
      (i === 3 ? '' : words(45, y + 15, '✓', { size: 15, fill: gold })) +
      words(69, y + 15, label, { size: 13 });
  }).join('');
  const packs = await Promise.all([
    [addonIcons.ChroniclesIcon, 'Chronicles & Sagas', 'Installed'],
    [addonIcons.RaidsIcon, 'Raid Lore Tours', 'Transcript only'],
  ].map(async ([file, title, status], i) => {
    const y = 461 + i * 90;
    return rect(554, y, 400, 80, ink, '#85603c') + await art(file, 566, y + 12, 56, 56) +
      words(636, y + 33, title, { size: 19, serif: true, fill: gold }) +
      words(636, y + 56, status, { size: 11, fill: i ? muted : '#ace2b6' });
  }));
  return (await shell('Settings & Packs')) +
    rect(24, 154, 952, 547, ink, '#85603c') + picture +
    words(42, 192, 'Settings', { size: 24, serif: true, fill: gold }) + switches +
    words(42, 433, 'Narration audio channel', { size: 13, fill: gold }) +
    button(208, 411, 128, 'Dialog  ▾') + button(42, 478, 180, 'Reset Dismissed Prompts') +
    rect(208, 443, 128, 94, ink, '#916137') +
    ['Dialog', 'Master', 'SFX'].map((channel, i) => button(212, 447 + i * 30, 120, channel, !i, 26)).join('') +
    words(554, 441, 'Optional Audio Packs', { size: 24, serif: true, fill: gold }) +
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
