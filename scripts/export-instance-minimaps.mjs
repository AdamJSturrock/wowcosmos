import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { instanceMinimapFloor, renderInstanceMinimap } from '../src/instance-minimap.js';

const { values } = parseArgs({ options: {
  instance: { type: 'string', default: 'blackrock-depths' },
  floor: { type: 'string' },
  out: { type: 'string', default: 'out/instance-minimaps' },
  'blp-dir': { type: 'string' },
} });

async function fetchTile(fileId, product) {
  if (values['blp-dir']) return readFile(join(values['blp-dir'], `${fileId}.blp`));
  const url = `https://wago.tools/api/casc/${fileId}?download&product=${product}`;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (response.ok) {
      const buffer = Buffer.from(await response.arrayBuffer());
      await delay(1250);
      return buffer;
    }
    if (response.status !== 429 || attempt === 3) throw new Error(`HTTP ${response.status} fetching BLP ${fileId}`);
    const retryAfter = response.headers.get('retry-after');
    const seconds = Number(retryAfter);
    const milliseconds = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : Date.parse(retryAfter) - Date.now();
    await delay(Math.max(3000, Number.isFinite(milliseconds) ? milliseconds : 60000));
  }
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
    if (!tiles.has(fileId)) tiles.set(fileId, await fetchTile(fileId, source.product));
    return tiles.get(fileId);
  });
  if (!image) throw new Error(`Minimap rendered an empty floor for ${name}`);
  const buffer = await sharp(image.rgba, { raw: { width: image.width, height: image.height, channels: 4 } })
    .webp({ quality: 94, alphaQuality: 100 }).toBuffer();
  artifacts.push({ buffer, file, floor, name, uiMapId });
}

const { product, width, height, provenance, license } = list[0];
const manifest = {
  instance: values.instance,
  source: { artwork: 'Blizzard Entertainment WoW Forever native minimap', product, tilePlacements: provenance, license },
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
