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
  art: 'https://warcraft.wiki.gg/wiki/Maelstrom',
  image: maelstromArt,
  projection: 'plane',
  standaloneChart: true,
};

export const deepholm = {
  id: 'deepholm',
  name: 'Deepholm',
  region: maelstromRegion.id,
  anchor: [.615, .357],
  bounds: [.537, .327, .709, .381],
  kind: 'portal',
  art: 'https://www.wowhead.com/zone=5042/deepholm',
  image: artwork(5042),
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
  chartLinks: ['deepholm'],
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
const surfaceIslands = {
  'the-lost-isles': { center: [.280, .563], width: 32 },
  kezan: { center: [.327, .615], width: 46 },
};

export function goblinSurfaceLayers(image, project) {
  return Object.entries(surfaceIslands).map(([id, placement]) => {
    const { bounds, outline } = goblinStartingZones.find(zone => zone.id === id);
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
    const [x, y] = project(...placement.center);
    const w = placement.width;
    const h = w * height / width;
    return { id, image: canvas, rect: [x - w / 2, y - h / 2, w, h], masked: true };
  });
}
