import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { audioTours } from '../src/audio-tours-data.js';
import { tourFallbackArt } from '../src/audio-tour-stage.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const coreDir = join(root, 'addon', 'WoWCosmos');
const mediaDir = join(coreDir, 'Media');
const tileWidth = 256;
const tileHeight = 128;
const sheetSize = 1024;
const columns = sheetSize / tileWidth;
const sheetCapacity = columns * (sheetSize / tileHeight);

export const atlasFrame = 'addon/art/atlas-frame.webp';
export const atlasControls = 'addon/art/atlas-controls.webp';
export const atlasFont = 'brand/social/cinzel.ttf';
export const controlRows = { normal: 0, primary: 64, selected: 128, disabled: 192 };
export const observatoryFocus = [0.88, 0.18];
export const observatory = 'addon/art/observatory.webp';
export const addonIcons = {
  WoWCosmosIcon: 'addon/art/core-icon.webp',
  ChroniclesIcon: 'addon/art/chronicles-icon.webp',
  RaidsIcon: 'addon/art/raids-icon.webp',
};
export const placeArt = {
  'eversong-woods': 'addon/art/eversong-woods.webp',
  'silvermoon-city': 'src/lore-silvermoon.webp',
  'eastern-plaguelands': 'src/lore-eastern-plaguelands.webp',
  'the-hinterlands': 'src/lore-hinterlands.webp',
  'hellfire-peninsula': 'src/lore-hellfire-peninsula.webp',
  'harandar': 'src/lore-harandar.webp',
  'karesh': 'src/lore-karesh.webp',
  'tazavesh': 'src/lore-tazavesh.webp',
  'voidstorm': 'src/lore-voidstorm.webp',
  'zulaman': 'src/lore-zulaman.webp',
};

const addonTourArt = {
  'raid-icecrown-citadel': 'addon/art/icecrown-citadel.webp',
};

export function tourArt(id) {
  if (addonTourArt[id]) return addonTourArt[id];
  const art = tourFallbackArt[id];
  if (!art || art.credit !== 'WoWCosmos Original Art') return observatory;
  return art.src.replace(/^\//, '');
}

export async function renderControlFaces() {
  const base = await sharp(join(root, atlasControls)).resize(256, 64, { fit: 'fill' }).png().toBuffer();
  const [primary, selected, disabled] = await Promise.all([
    sharp(base).linear([1.04, 0.81, 0.56], [26, 11, 0]).png().toBuffer(),
    sharp(base).linear([0.93, 1.06, 1.08], [7, 14, 15]).png().toBuffer(),
    sharp(base).modulate({ brightness: 0.55, saturation: 0.50 }).png().toBuffer(),
  ]);
  return { normal: base, primary, selected, disabled };
}

async function writeTga(source, target, width, height = width, fit = 'cover') {
  const rgba = await sharp(source)
    .resize(width, height, { fit })
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer();

  // WoW supports power-of-two, uncompressed BGRA TGA textures.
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

export async function buildAddonArtwork() {
  const covers = Object.fromEntries(audioTours.map(tour => [tour.id, tourArt(tour.id)]));
  const locations = { ...placeArt };
  for (const tour of audioTours) {
    if (tour.raidId) locations[tour.raidId] ??= covers[tour.id];
  }
  const files = [...new Set([...Object.values(covers), ...Object.values(locations)])];
  const cells = new Map();
  await mkdir(mediaDir, { recursive: true });

  for (let start = 0; start < files.length; start += sheetCapacity) {
    const sheet = `Illustrations${start / sheetCapacity + 1}`;
    const layers = await Promise.all(files.slice(start, start + sheetCapacity).map(async (file, index) => {
      const left = (index % columns) * tileWidth;
      const top = Math.floor(index / columns) * tileHeight;
      cells.set(file, [sheet, left, top]);
      const input = await sharp(join(root, file))
        .resize(tileWidth, tileHeight, { fit: 'cover' })
        .png()
        .toBuffer();
      return { input, left, top };
    }));
    const png = await sharp({
      create: { width: sheetSize, height: sheetSize, channels: 3, background: '#151019' },
    }).composite(layers).png().toBuffer();
    await writeTga(png, join(mediaDir, `${sheet}.tga`), sheetSize);
  }

  // The largest views share a sharper sheet, while the catalog keeps its compact tiles.
  const featuredTours = ['arthas-menethil', 'raid-icecrown-citadel'];
  const featuredPlaces = ['eversong-woods', 'icecrown-citadel', 'silvermoon-city'];
  const featuredFiles = [...new Set([
    ...featuredTours.map(id => covers[id]),
    ...featuredPlaces.map(id => locations[id]),
  ])];
  const featuredCells = new Map();
  const featuredLayers = await Promise.all(featuredFiles.map(async (file, index) => {
    const left = (index % 2) * 512;
    const top = Math.floor(index / 2) * 256;
    featuredCells.set(file, ['Featured', left, top, 512, 512]);
    const input = await sharp(join(root, file)).resize(512, 256, { fit: 'cover' }).png().toBuffer();
    return { input, left, top };
  }));
  const featured = await sharp({
    create: { width: 1024, height: 512, channels: 3, background: '#08101c' },
  }).composite(featuredLayers).png().toBuffer();

  const luaTable = (values, lookup = cells) => Object.entries(values).map(([id, file]) => {
    const [sheet, ...coords] = lookup.get(file);
    return `  [${JSON.stringify(id)}]={"${sheet}",${coords.join(',')}},`;
  });
  const controls = await sharp({
    create: { width: 256, height: 256, channels: 3, background: '#08101c' },
  }).composite(Object.entries(await renderControlFaces())
    .map(([state, input]) => ({ input, left: 0, top: controlRows[state] }))).png().toBuffer();

  const data = [
    '-- Generated by scripts/addon-art.mjs. Rebuild with npm run addon:export.',
    'local _, NS = ...',
    'NS.Addon.Art = {',
    ` Controls = { ${Object.entries(controlRows).map(([key, y]) => `${key} = ${y}`).join(', ')} },`,
    ` ObservatoryFocus = { ${observatoryFocus.join(', ')} },`,
    ' Tours = {', ...luaTable(covers), ' },',
    ' Places = {', ...luaTable(locations), ' },',
    ' FeaturedTours = {', ...luaTable(Object.fromEntries(featuredTours.map(id => [id, covers[id]])), featuredCells), ' },',
    ' FeaturedPlaces = {', ...luaTable(Object.fromEntries(featuredPlaces.map(id => [id, locations[id]])), featuredCells), ' },',
    '}',
    '',
  ].join('\n');
  await Promise.all([
    writeFile(join(coreDir, 'Data', 'ArtData.lua'), data),
    copyFile(join(root, atlasFont), join(mediaDir, 'Cinzel.ttf')),
    copyFile(join(root, 'brand/social/cinzel-license.txt'), join(mediaDir, 'Cinzel-OFL.txt')),
    writeTga(controls, join(mediaDir, 'AtlasControls.tga'), 256),
    writeTga(featured, join(mediaDir, 'Featured.tga'), 1024, 512),
    writeTga(join(root, atlasFrame), join(mediaDir, 'AtlasFrame.tga'), 1024, 1024, 'fill'),
    writeTga(join(root, observatory), join(mediaDir, 'Observatory.tga'), 1024, 512, 'fill'),
    ...Object.entries(addonIcons).map(([name, file]) =>
      writeTga(join(root, file), join(mediaDir, `${name}.tga`), 256)),
  ]);
}
