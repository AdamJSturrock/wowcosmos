import { earlierDreamChart, emeraldDreamChart, emeraldDreamEcho } from './emerald-dream.js';

export const cosmicRealmCharts = [
  {
    id: 'shadowlands', name: 'Shadowlands', subtitle: 'Realms of Death',
    description: 'Oribos stands at the crossroads of the afterlives.',
    image: new URL('./shadowlands-chart.webp', import.meta.url).href,
    art: 'https://wow.zamimg.com/images/wow/maps/enus/original/-12.jpg',
    source: 'https://worldofwarcraft.blizzard.com/en-us/news/23429193',
  },
  { ...emeraldDreamEcho, world: emeraldDreamChart.id },
  emeraldDreamChart,
  earlierDreamChart,
].map(region => ({ world: region.id, projection: 'plane', chartSize: [1024, 683], ...region }));
