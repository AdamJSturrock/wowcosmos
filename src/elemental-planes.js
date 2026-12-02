const planes = { Fire: 'Firelands', Air: 'Skywall', Water: 'Abyssal Maw' };
const dungeons = 'https://news.blizzard.com/en-gb/article/24095666/unveiling-cataclysm-classic-zones-dungeons-and-pvp-season-9';
const firelands = 'https://news.blizzard.com/en-us/article/24145859/cataclysm-classic-face-the-heat-in-the-firelands-raid';

export const firelandsRegion = {
  id: 'firelands',
  name: 'Firelands',
  subtitle: 'Elemental Plane of Fire',
  element: 'Fire',
  world: 'elemental-plane',
  projection: 'plane',
  chartSize: [1024, 683],
  description: 'Ragnaros’s volcanic realm beyond the gates of Mount Hyjal, spanning the Molten Front, the Firelands stronghold, the Anvil of Conflagration, and Sulfuron Keep.',
  image: new URL('./elemental-firelands.webp', import.meta.url).href,
  art: 'https://wow.zamimg.com/images/wow/maps/enus/original/5723.jpg',
  source: firelands,
};

const maps = [
  ["vortex-pinnacle", "The Vortex Pinnacle", "Air", "5035-1", "Air currents connect the floating platforms of this Skywall dungeon above Uldum."],
  ["throne-of-the-four-winds", "Throne of the Four Winds", "Air", "5638-1", "Al’Akir and the Conclave of Wind occupy the platforms of this Skywall raid."],
  ["throne-of-the-tides", "Throne of the Tides · Abyssal Halls", "Water", "5004-1", "The Abyssal Halls lead from the entrance of Neptulon’s stronghold to the Riptide."],
  ["throne-of-neptulon", "Throne of the Tides · Throne of Neptulon", "Water", "5004-2", "The Riptide ascends to the upper floor of Neptulon’s stronghold."],
];

export const elementalPlaneCharts = [
  firelandsRegion,
  ...maps.map(([id, name, element, plate, description]) => ({
    id, name, element, description,
    subtitle: planes[element],
    world: 'elemental-plane',
    projection: 'plane',
    standaloneChart: true,
    chartSize: [1009, 673],
    image: new URL(`./elemental-${id}.webp`, import.meta.url).href,
    art: `https://wow.zamimg.com/images/wow/maps/enus/original/${plate}.jpg`,
    source: dungeons,
  })),
];

export const brackenhideHollow = {
  id: 'brackenhide-hollow',
  name: 'Brackenhide Hollow',
  subtitle: 'The Azure Span',
  description: 'Decay spreads from the gnoll settlement into the Azure Span.',
  world: 'azeroth',
  mapParent: 'dragon-isles',
  projection: 'plane',
  standaloneChart: true,
  reveal: true,
  chartSize: [1024, 683],
  image: new URL('./brackenhide-hollow.webp', import.meta.url).href,
  art: 'https://wow.zamimg.com/images/wow/maps/enus/original/13991.jpg',
  source: 'https://worldofwarcraft.blizzard.com/en-us/news/23816413',
};
