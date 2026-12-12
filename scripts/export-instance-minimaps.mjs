import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { instanceMinimapFloor, renderInstanceMinimap } from '../src/instance-minimap.js';

const { values } = parseArgs({ options: {
  instance: { type: 'string', default: 'blackrock-depths' },
  floor: { type: 'string' },
  out: { type: 'string', default: 'out/instance-minimaps' },
  'blp-dir': { type: 'string' },
} });

if (!values['blp-dir']) throw new Error('Pass --blp-dir with the directory of local minimap tile files.');

function readTile(fileId) {
  return readFile(join(values['blp-dir'], `${fileId}.blp`));
}

const list = [];
for (let floor = 1; ; floor++) {
  const source = instanceMinimapFloor(values.instance, floor, 'forever');
  if (!source) break;
  if (!values.floor || Number(values.floor) === floor) list.push(source);
}
if (!list.length) throw new Error(`No registered minimap floors match ${values.instance}${values.floor ? ` floor ${values.floor}` : ''}`);

const artifacts = [];
const tiles = new Map();
for (const source of list) {
  const { placements, file, floor, name, uiMapId } = source;
  console.log(`Reading ${placements.length} native minimap tiles for ${name}`);
  const image = await renderInstanceMinimap(source, async fileId => {
    if (!tiles.has(fileId)) tiles.set(fileId, await readTile(fileId));
    return tiles.get(fileId);
  });
  if (!image) throw new Error(`Minimap rendered an empty floor for ${name}`);
  const buffer = await sharp(image.rgba, { raw: { width: image.width, height: image.height, channels: 4 } })
    .webp({ quality: 94, alphaQuality: 100 }).toBuffer();
  artifacts.push({ buffer, file, floor, name, uiMapId });
}

const { width, height, license } = list[0];
const manifest = {
  instance: values.instance,
  ...(license ? { layoutLicense: license } : {}),
  width,
  height,
  floors: artifacts.map(({ buffer, ...metadata }) => metadata),
};
await mkdir(values.out, { recursive: true });
await Promise.all([
  ...artifacts.map(({ file, buffer }) => writeFile(join(values.out, file), buffer)),
  writeFile(join(values.out, `${values.instance}-minimap-v1.json`), `${JSON.stringify(manifest, null, 2)}\n`),
]);
console.log(`Wrote ${artifacts.length} minimap floors to ${values.out}`);
