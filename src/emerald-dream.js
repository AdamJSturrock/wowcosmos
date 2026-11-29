import { composeChart } from './map-projection.js';
import { paintedOcean } from './ocean-texture.js';

const chartSize = [1024, 683];
const art = 'https://wow.zamimg.com/images/wow/maps/enus/original/14529.jpg';
const source = 'https://worldofwarcraft.blizzard.com/en-us/news/23999605/in-development-guardians-of-the-dream';
const image = new URL('./emerald-dream-chart.webp', import.meta.url).href;

export const emeraldDreamEcho = {
  id: 'emerald-dream-echo', name: 'Emerald Dream', subtitle: 'Realm of Life',
  description: 'An illustrative echo of Azeroth. Select the Ancient Bough to explore the mapped Dream around Amirdrassil.',
  flatChart: [0, 0, 1200, 600],
  generatedChart: true,
};

export const emeraldDreamChart = {
  id: 'emerald-dream', name: 'Amirdrassil in the Dream', subtitle: 'Emerald Dream',
  description: 'Explore the mapped reaches around Amirdrassil in the Emerald Dream.',
  image, art, source, chartSize, mapParent: emeraldDreamEcho.id,
};

export function paintEmeraldDreamEcho(layers) {
  const coast = composeChart(null, layers, true);
  const context = coast.getContext('2d');
  const { width, height } = coast;
  context.globalCompositeOperation = 'source-in';
  const land = context.createLinearGradient(0, 0, width, height);
  land.addColorStop(0, '#5dbe88');
  land.addColorStop(.46, '#399e6d');
  land.addColorStop(1, '#237452');
  context.fillStyle = land;
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = 'destination-over';
  context.drawImage(paintedOcean({ width: 768, height: 384, tint: [15, 64, 53] }), 0, 0, width, height);
  context.globalCompositeOperation = 'destination-in';
  for (const [x, y] of [[width, 0], [0, height]]) {
    const fade = context.createLinearGradient(0, 0, x, y);
    fade.addColorStop(0, '#0000');
    fade.addColorStop(.13, '#000');
    fade.addColorStop(.87, '#000');
    fade.addColorStop(1, '#0000');
    context.fillStyle = fade;
    context.fillRect(0, 0, width, height);
  }
  context.globalCompositeOperation = 'source-over';
  return coast;
}

// Marker centers and close-up crops are registered to the client plate in pixels.
const landmarks = [
  ['scorching-chasm', 'Scorching Chasm', 400, 111],
  ['wellspring-of-life', 'Wellspring of Life', 232, 257],
  ['eye-of-ysera', 'Eye of Ysera', 613, 182],
  ['smoldering-copse', 'Smoldering Copse', 315, 355],
  ['lushdream-crags', 'Lushdream Crags', 516, 336],
  ['amirdrassil-in-the-dream', 'Amirdrassil', 512, 409],
  ['ancient-bough', 'Ancient Bough', 778, 313],
  ['shoreline-roots', 'Shoreline Roots', 709, 432],
  ['whorlwing-basin', 'Whorlwing Basin', 305, 480],
];

const [width, height] = chartSize;
export const emeraldDreamLandmarks = landmarks.map(([id, name, x, y]) => {
  const left = x - 116;
  const top = y - 70;
  return {
    id, name, region: emeraldDreamChart.id, image, art,
    anchor: [x / width, y / height],
    bounds: [left / width, top / height, (left + 232) / width, (top + 140) / height],
    sourceCrop: [left, top, 232, 140],
    reflectArtwork: false,
  };
});

// The plate previously shown as the Dream is an Amirdrassil chart. Keep
// its existing route and register it with the other Azeroth-side chart.
const amirdrassilCharts = ['amirdrassil', 'the-emerald-dream'];
export function amirdrassilChartLayouts(retailZones) {
  const current = retailZones.find(zone => zone.id === amirdrassilCharts[0]);
  return {
    [amirdrassilCharts[0]]: { chartLabel: 'Bel’ameth chart', chartLinks: amirdrassilCharts },
    [amirdrassilCharts[1]]: {
      name: 'Amirdrassil (early chart)', chartLabel: 'Earlier chart', chartParent: current.id,
      anchor: current.anchor, bounds: current.bounds, image: new URL('./amirdrassil-early-chart.webp', import.meta.url).href,
    },
  };
}
