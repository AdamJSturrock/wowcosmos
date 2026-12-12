import { blackrockDepthsMinimapPlacements } from './instance-minimap-placements.js';
import { lowerSpireMinimapPlacements } from './instance-minimap-lower-spire.js';

const chartSize = { width: 1002, height: 668 };
const sourceRevision = '8ce7b6b175f4cb69e333b12ef604b7faa284291b';
const depthSourceBase = `https://github.com/Checkov23/ForeverDungeonRoutes/blob/${sourceRevision}`;
const foreverMinimapSources = {
  'blackrock-depths': {
    floors: {
      1: { uiMapId: 242, name: 'Detention Block' },
      2: { uiMapId: 243, name: 'Shadowforge City' },
    },
    placements: blackrockDepthsMinimapPlacements,
    provenance: `${depthSourceBase}/ForeverDungeonRoutes/Data/Minimaps.lua`,
    license: `${depthSourceBase}/LICENSE`,
  },
  'lower-blackrock-spire': {
    floors: {
      1: { uiMapId: 250, name: "Tazz'Alor" },
      2: { uiMapId: 251, name: 'Skitterweb Tunnels' },
      3: { uiMapId: 252, name: 'Hordemar City' },
      4: { uiMapId: 253, name: 'Hall of Blackhand' },
      5: { uiMapId: 254, name: "Halycon's Lair" },
      6: { uiMapId: 255, name: 'Chamber of Battle' },
    },
    placements: lowerSpireMinimapPlacements,
    provenance: 'https://wago.tools/db2/UiMapAssignment?build=5.5.4.71317',
  },
};

export function instanceMinimapFloor(instanceId, floorNumber, edition) {
  if (edition !== 'forever' || !Object.hasOwn(foreverMinimapSources, instanceId)) return null;
  const { floors, placements, provenance, license } = foreverMinimapSources[instanceId];
  const number = Number(floorNumber);
  if (!Object.hasOwn(floors, number)) return null;
  return {
    instanceId,
    floor: number,
    ...floors[number],
    ...chartSize,
    product: 'wowf',
    file: `${instanceId}-floor-${number}-v1.webp`,
    provenance,
    license,
    placements: placements[number],
  };
}

function pixelBlend(destination, offset, rgba, pixelIndices, pixelWeights) {
  const alpha = pixelWeights.reduce((sum, weight, index) => sum + weight * rgba[pixelIndices[index] + 3], 0) / 255;
  if (!alpha) return;
  const keep = 1 - alpha;
  for (let channel = 0; channel < 3; channel++) {
    const premultiplied = pixelWeights.reduce((sum, weight, index) => {
      const source = pixelIndices[index];
      return sum + weight * rgba[source + channel] * rgba[source + 3];
    }, 0) / 255;
    destination[offset + channel] = premultiplied + destination[offset + channel] * keep;
  }
  destination[offset + 3] = alpha + destination[offset + 3] * keep;
}

function paintTile(destination, { x, y, width, height, corners }, texture, frame) {
  const [ulX, ulY, llX, llY, urX, urY, lrX, lrY] = corners;
  const clamp = (value, limit) => Math.max(0, Math.min(limit, value));
  const lerp = (a, b, ratio) => a + (b - a) * ratio;
  const pixelIndices = Array(4);
  const pixelWeights = Array(4);
  for (let row = Math.max(0, Math.ceil(y - .5)); row < Math.min(frame.height, y + height - .5); row++) {
    const v = (row + .5 - y) / height;
    const leftX = lerp(ulX, llX, v);
    const leftY = lerp(ulY, llY, v);
    const rightX = lerp(urX, lrX, v);
    const rightY = lerp(urY, lrY, v);
    for (let column = Math.max(0, Math.ceil(x - .5)); column < Math.min(frame.width, x + width - .5); column++) {
      const u = (column + .5 - x) / width;
      const sourceX = clamp(lerp(leftX, rightX, u) * texture.width - .5, texture.width - 1);
      const sourceY = clamp(lerp(leftY, rightY, u) * texture.height - .5, texture.height - 1);
      const x0 = Math.floor(sourceX), y0 = Math.floor(sourceY);
      const x1 = Math.min(x0 + 1, texture.width - 1), y1 = Math.min(y0 + 1, texture.height - 1);
      const sx = sourceX - x0, sy = sourceY - y0;
      pixelIndices[0] = (y0 * texture.width + x0) * 4;
      pixelIndices[1] = (y0 * texture.width + x1) * 4;
      pixelIndices[2] = (y1 * texture.width + x0) * 4;
      pixelIndices[3] = (y1 * texture.width + x1) * 4;
      pixelWeights[0] = (1 - sx) * (1 - sy);
      pixelWeights[1] = sx * (1 - sy);
      pixelWeights[2] = (1 - sx) * sy;
      pixelWeights[3] = sx * sy;
      pixelBlend(destination, (row * frame.width + column) * 4, texture.rgba, pixelIndices, pixelWeights);
    }
  }
}

export async function renderInstanceMinimap(source, fetchTile) {
  const { width, height } = source;
  const image = new Float32Array(width * height * 4);
  const { decodeBLP2 } = await import('./streetview-casc-parser.js');
  const textures = new Map();
  const placements = source.placements.map(([fileId, x, y, tileWidth, tileHeight, ...uv]) => ({
    fileId, x, y, width: tileWidth, height: tileHeight, depth: uv.pop(), corners: uv,
  })).sort((a, b) => a.depth - b.depth);

  for (const placement of placements) {
    if (!textures.has(placement.fileId)) {
      const bytes = await fetchTile(placement.fileId);
      if (!bytes) return null;
      textures.set(placement.fileId, decodeBLP2(bytes));
    }
    paintTile(image, placement, textures.get(placement.fileId), source);
  }

  const rgba = new Uint8ClampedArray(image.length);
  let visiblePixels = 0;
  for (let pixel = 0; pixel < rgba.length; pixel += 4) {
    const alpha = image[pixel + 3];
    if (!alpha) continue;
    visiblePixels++;
    for (let channel = 0; channel < 3; channel++) rgba[pixel + channel] = image[pixel + channel] / alpha;
    rgba[pixel + 3] = alpha * 255;
  }
  return visiblePixels ? { width, height, rgba } : null;
}

export async function loadLocalInstanceMinimap(source) {
  if (!source) return null;
  const { getLocalCascStatus, fetchLocalCascFile } = await import('./streetview-local-casc.js');
  const { connected, product } = getLocalCascStatus();
  if (!connected || product !== source.product) return null;

  try {
    const image = await renderInstanceMinimap(source, fetchLocalCascFile);
    const current = getLocalCascStatus();
    if (!image || !current.connected || current.product !== product) return null;
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.putImageData(new ImageData(image.rgba, image.width, image.height), 0, 0);
    return await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .94));
  } catch {
    // Missing or undecodable local client files leave the illustrated floor available.
    return null;
  }
}
