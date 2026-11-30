import { composeChart } from './map-projection.js';
import { paintedOcean } from './ocean-texture.js';

const chartSize = [1024, 683];
const art = 'https://wow.zamimg.com/images/wow/maps/enus/original/14529.jpg';
const source = 'https://worldofwarcraft.blizzard.com/en-us/news/23999605/in-development-guardians-of-the-dream';
const image = new URL('./emerald-dream-chart.webp', import.meta.url).href;

export const emeraldDreamEcho = {
  id: 'emerald-dream-echo', name: 'Emerald Dream', subtitle: 'Realm of Life',
  description: 'An illustrative echo of Azeroth. Select the Ancient Bough to explore the mapped Dream around Amirdrassil.',
  source: 'https://news.blizzard.com/en-us/article/24017021/take-flight-in-the-emerald-dream-with-dragonriding-updates',
  projection: 'globe',
  initialScale: .93,
  generatedChart: true,
};

export const emeraldDreamChart = {
  id: 'emerald-dream', name: 'Amirdrassil in the Dream', subtitle: 'Emerald Dream',
  description: 'Explore the mapped reaches around Amirdrassil in the Emerald Dream.',
  image, art, source, chartSize, mapParent: emeraldDreamEcho.id,
};

export const earlierDreamChart = {
  id: 'emerald-dream-early', name: 'Earlier Emerald Dream chart', subtitle: 'Emerald Dream',
  mapParent: emeraldDreamChart.id, world: emeraldDreamChart.id, standaloneChart: true,
  image: new URL('./amirdrassil-early-chart.webp', import.meta.url).href,
  art: 'https://wow.zamimg.com/images/wow/maps/enus/original/14969.jpg',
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
