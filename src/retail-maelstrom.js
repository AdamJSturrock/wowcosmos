import { heartOfAzerothSurface, kezanSurface, lostIslesAspect, lostIslesOutline, lostIslesSurface, riftSurface } from './maelstrom-surface-art.js';

const artwork = id => `https://wow.zamimg.com/images/wow/maps/enus/original/${id}.jpg`;
const maelstromArt = new URL('./maelstrom-the-maelstrom.webp', import.meta.url).href;
const riftArt = new URL('./maelstrom-the-maelstrom-rift.webp', import.meta.url).href;
const lostIslesArt = new URL('./maelstrom-the-lost-isles.webp', import.meta.url).href;
const eruptionArt = new URL('./maelstrom-the-lost-isles-eruption.webp', import.meta.url).href;
const bilgewaterArt = new URL('./maelstrom-bilgewater-port.webp', import.meta.url).href;
const motherlodeArt = new URL('./maelstrom-the-motherlode.webp', import.meta.url).href;

export const maelstromRegion = {
  id: 'the-maelstrom',
  name: 'The Maelstrom',
  world: 'azeroth',
  subtitle: 'Kezan, the Lost Isles and the rift',
  bounds: [.302, .337, .498, .611],
  anchor: [.4, .474],
  detailBounds: [.240, .382, .495, .678],
  art: 'https://warcraft.wiki.gg/wiki/Maelstrom',
  image: maelstromArt,
};

const maelstromHallCenter = [.308, .466];
const [maelstromLeft, maelstromTop, maelstromRight, maelstromBottom] = maelstromRegion.detailBounds;
export const maelstromHallAnchor = [
  (maelstromHallCenter[0] - maelstromLeft) / (maelstromRight - maelstromLeft),
  (maelstromHallCenter[1] - maelstromTop) / (maelstromBottom - maelstromTop),
];

export function maelstromHallLayer(source, project) {
  const image = heartOfAzerothSurface(source, true);
  const [x, y] = project(...maelstromHallCenter);
  const width = 35;
  const height = width * image.height / image.width;
  return { id: 'heart-of-azeroth', image, rect: [x - width / 2, y - height / 2, width, height], masked: true };
}

export const deepholm = {
  id: 'deepholm',
  name: 'Deepholm',
  world: 'deepholm',
  element: 'Earth',
  subtitle: 'Elemental Plane of Earth',
  description: 'Therazane’s realm beyond the Maelstrom Rift.',
  projection: 'plane',
  standaloneChart: true,
  chartSize: [1009, 673],
  art: 'https://www.wowhead.com/zone=5042/deepholm',
  image: new URL('./deepholm-chart.webp', import.meta.url).href,
};

export const maelstromRift = {
  id: 'the-maelstrom-rift',
  name: 'Maelstrom Rift',
  region: maelstromRegion.id,
  anchor: [.510, .285],
  bounds: [.339, .062, .680, .486],
  outline: [[[.510, .138], [.564, .157], [.603, .210], [.613, .272], [.600, .331],
    [.531, .346], [.528, .380], [.597, .384], [.572, .421], [.487, .444], [.425, .402],
    [.393, .342], [.387, .267], [.405, .203], [.451, .156]]],
  kind: 'portal',
  art: 'https://www.wowhead.com/zone=5416/the-maelstrom',
  image: riftArt,
};

const goblinChart = (id, name, fields) => ({ id, name, region: maelstromRegion.id, kind: 'portal', ...fields });

export const goblinStartingZones = [
  goblinChart('kezan', 'Kezan', {
    anchor: [.373, .771],
    bounds: [.243, .577, .493, .931],
    outline: [[[.279, .708], [.301, .676], [.321, .659], [.322, .617], [.344, .595],
      [.392, .608], [.406, .627], [.404, .653], [.433, .675], [.454, .717], [.455, .755],
      [.464, .785], [.461, .833], [.468, .869], [.447, .897], [.403, .883], [.370, .893],
      [.329, .881], [.307, .838], [.279, .810], [.274, .777]]],
    chartLabel: 'Bilgewater Port',
    chartLinks: ['kezan', 'the-motherlode'],
    art: 'https://www.wowhead.com/zone=4737/kezan',
    image: bilgewaterArt,
  }),
  goblinChart('the-motherlode', 'The MOTHERLODE!!', {
    chartParent: 'kezan',
    art: 'https://www.wowhead.com/zone=8064/the-motherlode',
    image: motherlodeArt,
  }),
  goblinChart('the-lost-isles', 'The Lost Isles', {
    anchor: [.150, .519],
    bounds: [.082, .407, .225, .658],
    outline: [[[.113, .467], [.120, .429], [.148, .429], [.165, .438], [.186, .459],
      [.196, .501], [.204, .534], [.182, .560], [.154, .566], [.135, .551], [.121, .523]],
    [[.090, .541], [.096, .516], [.111, .496], [.117, .510], [.123, .548],
      [.117, .573], [.101, .581]], [[.137, .593], [.150, .600], [.162, .584],
      [.175, .599], [.166, .620], [.158, .636], [.147, .628]]],
    chartLabel: 'Before the eruption',
    chartLinks: ['the-lost-isles', 'the-lost-isles-after-eruption'],
    art: 'https://warcraft.wiki.gg/wiki/Lost_Isles#Maps_and_subregions',
    image: lostIslesArt,
  }),
  goblinChart('the-lost-isles-after-eruption', 'The Lost Isles after the eruption', {
    chartParent: 'the-lost-isles',
    chartLabel: 'After the eruption',
    art: 'https://warcraft.wiki.gg/wiki/Lost_Isles#Maps_and_subregions',
    image: eruptionArt,
  }),
];

// The native parent chart and Chronicle agree on their order southwest of the
// Maelstrom. The positions below place that group in this globe projection.
export const maelstromZoom = 1.52;
const riftRadius = [26, 27];
const surfaceIslands = {
  'the-lost-isles': { center: [.280, .563], width: 32 },
  kezan: { center: [.327, .615], width: 46 },
};

function sourceFrame(zone, project) {
  const [left, top, right, bottom] = zone.bounds;
  const { center, width } = surfaceIslands[zone.id];
  const [x, y] = project(...center);
  const height = zone.id === 'the-lost-isles' ? width / lostIslesAspect :
    width * (bottom - top) * 667 / ((right - left) * 1000);
  return [x - width / 2, y - height / 2, width, height];
}

export function maelstromGlobeZones([worldLeft, worldTop, worldWidth, worldHeight]) {
  const worldPoint = (u, v) => [worldLeft + u * worldWidth, worldTop + v * worldHeight];
  const [left, top, right, bottom] = maelstromRegion.detailBounds;
  const regionPoint = (x, y) => [((x - worldLeft) / worldWidth - left) / (right - left),
    ((y - worldTop) / worldHeight - top) / (bottom - top)];
  const islands = goblinStartingZones.map(zone => {
    if (!surfaceIslands[zone.id]) return zone;
    const [x, y, width, height] = sourceFrame(zone, worldPoint);
    const [sourceLeft, sourceTop, sourceRight, sourceBottom] = zone.bounds;
    const sourcePoint = ([u, v]) => regionPoint(x + width * (u - sourceLeft) / (sourceRight - sourceLeft),
      y + height * (v - sourceTop) / (sourceBottom - sourceTop));
    const nativePoint = ([u, v]) => regionPoint(x + u * width, y + v * height);
    const lostIsles = zone.id === 'the-lost-isles';
    return {
      ...zone,
      bounds: [...regionPoint(x, y), ...regionPoint(x + width, y + height)],
      outline: lostIsles ? lostIslesOutline().map(ring => ring.map(nativePoint)) : zone.outline.map(ring => ring.map(sourcePoint)),
      anchor: lostIsles ? nativePoint([.70, .43]) : sourcePoint(zone.anchor),
    };
  });
  const [x, y] = worldPoint(...maelstromRegion.anchor);
  const [rx, ry] = riftRadius;
  const ring = Array.from({ length: 32 }, (_, index) => {
    const angle = index / 32 * Math.PI * 2;
    return regionPoint(x + rx * Math.cos(angle), y + ry * Math.sin(angle));
  });
  return [...islands, { ...maelstromRift, anchor: regionPoint(x, y),
    bounds: [...regionPoint(x - rx, y - ry), ...regionPoint(x + rx, y + ry)], outline: [ring] }];
}

const surfaceZoom = new Map([
  ['the-maelstrom-rift', 3.45], ['kezan', 9.8], ['the-lost-isles', 11.4],
]);

export function isMaelstromSurface(region, place) {
  return region?.id === maelstromRegion.id && surfaceZoom.has(place?.id);
}

export function maelstromChart(region, place) {
  if (region?.id !== maelstromRegion.id || !place?.chartParent) return region;
  return { ...region, projection: 'plane', standaloneChart: true, chartSize: [1000, 667] };
}

export function maelstromSurfaceFocus(region, place, chartPoint, regionChart) {
  if (!isMaelstromSurface(region, place)) return null;
  return { point: chartPoint(regionChart(region), ...place.anchor), scale: surfaceZoom.get(place.id) };
}

export function containsMaelstromRift(x, y, [centerX, centerY]) {
  return Math.hypot((x - centerX) / riftRadius[0], (y - centerY) / riftRadius[1]) <= 1;
}

export function goblinSurfaceLayers(image, project, lostIslesSource) {
  return Object.keys(surfaceIslands).map(id => {
    const zone = goblinStartingZones.find(zone => zone.id === id);
    if (id === 'the-lost-isles' && lostIslesSource) {
      return { id, image: lostIslesSurface(lostIslesSource), rect: sourceFrame(zone, project), masked: true };
    }
    const { bounds, outline } = zone;
    const [left, top, right, bottom] = bounds;
    const dx = left * image.naturalWidth;
    const dy = top * image.naturalHeight;
    const width = (right - left) * image.naturalWidth;
    const height = (bottom - top) * image.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width);
    canvas.height = Math.ceil(height);
    const paint = canvas.getContext('2d');
    paint.beginPath();
    for (const ring of outline) {
      ring.forEach(([u, v], index) => {
        const point = [u * image.naturalWidth - dx, v * image.naturalHeight - dy];
        if (index) paint.lineTo(...point);
        else paint.moveTo(...point);
      });
      paint.closePath();
    }
    paint.clip();
    paint.drawImage(image, -dx, -dy);
    return { id, image: canvas, rect: sourceFrame(zone, project), masked: true };
  });
}

export function maelstromDetailLayers(islands, rift, kezan, project) {
  const layers = islands.map(island => island.id === 'kezan' && kezan
    ? { ...island, image: kezanSurface(island.image, kezan) } : island);
  if (rift) {
    const [left, top, right, bottom] = maelstromRegion.bounds;
    const [x, y] = project(left, top);
    const [endX, endY] = project(right, bottom);
    layers.push({ id: maelstromRift.id, image: riftSurface(rift), rect: [x, y, endX - x, endY - y], masked: true });
  }
  return layers;
}
