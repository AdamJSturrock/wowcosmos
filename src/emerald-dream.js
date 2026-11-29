const chartSize = [1024, 683];
const art = 'https://wow.zamimg.com/images/wow/maps/enus/original/14529.jpg';
const source = 'https://worldofwarcraft.blizzard.com/en-us/news/23999605/in-development-guardians-of-the-dream';
const image = new URL('./emerald-dream-chart.webp', import.meta.url).href;

export const emeraldDreamChart = {
  id: 'emerald-dream', name: 'Emerald Dream', subtitle: 'Realm of Life',
  description: 'A parallel realm tied to Azeroth. Explore the mapped reaches around Amirdrassil, entered through the Ancient Bough.',
  image, art, source, chartSize,
};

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
