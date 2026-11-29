export const cosmicRealmCharts = [
  {
    id: 'shadowlands', name: 'Shadowlands', subtitle: 'Realms of Death',
    description: 'Oribos stands at the crossroads of the afterlives.',
    image: new URL('./shadowlands-chart.webp', import.meta.url).href,
    art: 'https://wow.zamimg.com/images/wow/maps/enus/original/-12.jpg',
    source: 'https://worldofwarcraft.blizzard.com/en-us/news/23429193',
  },
  {
    id: 'emerald-dream', name: 'Emerald Dream', subtitle: 'Realm of Life',
    description: 'Enter the lands around Amirdrassil and the Eye of Ysera.',
    image: new URL('./emerald-dream-chart.webp', import.meta.url).href,
    art: 'https://wow.zamimg.com/images/wow/maps/enus/original/14969.jpg',
    source: 'https://worldofwarcraft.blizzard.com/en-us/news/24017025',
  },
].map(region => ({ ...region, world: region.id, projection: 'plane', chartSize: [1024, 683] }));
