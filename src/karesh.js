const source = 'https://worldofwarcraft.blizzard.com/en-gb/news/24223014';
const publishedMap = id => `https://wow.zamimg.com/images/wow/maps/enus/original/${id}.jpg`;

export const kareshChart = {
  id: 'karesh',
  name: 'K’aresh',
  subtitle: 'Shattered homeworld of the ethereals',
  description: 'Dimensius consumed K’aresh’s twin suns, Meter and Ti’meter. A distant purple light is still visible in the sky above the shattered world. Its identity is unknown.',
  world: 'karesh',
  projection: 'plane',
  standaloneChart: true,
  chartSize: [2560, 1707],
  image: new URL('./karesh-chart.webp', import.meta.url).href,
  art: publishedMap(15336),
  source,
};

// The city occupies the separate shard southeast of Naakroa on the K’aresh chart.
const marketShore = [[.57, .82], [.587, .777], [.596, .736], [.625, .726], [.633, .687],
  [.655, .690], [.670, .727], [.696, .734], [.712, .754], [.734, .779], [.740, .790],
  [.750, .826], [.738, .858], [.715, .873], [.694, .900], [.675, .935], [.649, .926],
  [.634, .903], [.608, .891], [.597, .871], [.579, .865]];

export const tazaveshMarket = {
  id: 'tazavesh-the-veiled-market',
  name: 'Tazavesh, the Veiled Market',
  region: kareshChart.id,
  kind: 'hub',
  chartSize: [1002, 668],
  anchor: [.666, .815],
  bounds: [.570, .687, .750, .935],
  outline: [marketShore],
  image: new URL('./tazavesh-chart.webp', import.meta.url).href,
  art: publishedMap(15781),
  source,
};
