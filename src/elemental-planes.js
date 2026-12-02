const planes = { Fire: 'Firelands', Air: 'Skywall', Water: 'Abyssal Maw' };
const dungeons = 'https://news.blizzard.com/en-gb/article/24095666/unveiling-cataclysm-classic-zones-dungeons-and-pvp-season-9';
const firelands = 'https://news.blizzard.com/en-us/article/24145859/cataclysm-classic-face-the-heat-in-the-firelands-raid';
const moltenFront = 'https://news.blizzard.com/en-us/article/24141007/cataclysm-classic-the-molten-front-now-live';

const maps = [
  ["firelands", "Firelands", "Fire", "5723", "Ragnaros’s raid stronghold lies beyond the gates on Mount Hyjal."],
  ["molten-front", "Molten Front", "Fire", "5733", "The defenders of Hyjal hold a foothold around Malfurion’s Breach."],
  ["anvil-of-conflagration", "The Anvil of Conflagration", "Fire", "5723-1", "The anvil occupies its own chamber in the Firelands raid."],
  ["sulfuron-keep", "Sulfuron Keep", "Fire", "5723-2", "Sulfuron Span leads to Ragnaros’s keep."],
  ["vortex-pinnacle", "The Vortex Pinnacle", "Air", "5035-1", "Air currents connect the floating platforms of this Skywall dungeon above Uldum."],
  ["throne-of-the-four-winds", "Throne of the Four Winds", "Air", "5638-1", "Al’Akir and the Conclave of Wind occupy the platforms of this Skywall raid."],
  ["throne-of-the-tides", "Throne of the Tides · Abyssal Halls", "Water", "5004-1", "The Abyssal Halls lead from the entrance of Neptulon’s stronghold to the Riptide."],
  ["throne-of-neptulon", "Throne of the Tides · Throne of Neptulon", "Water", "5004-2", "The Riptide ascends to the upper floor of Neptulon’s stronghold."],
];

export const elementalPlaneCharts = maps.map(([id, name, element, plate, description]) => ({
  id, name, element, description,
  subtitle: planes[element],
  world: 'elemental-plane',
  projection: 'plane',
  standaloneChart: true,
  chartSize: [1009, 673],
  image: new URL(`./elemental-${id}.webp`, import.meta.url).href,
  art: `https://wow.zamimg.com/images/wow/maps/enus/original/${plate}.jpg`,
  source: id === 'molten-front' ? moltenFront : element === 'Fire' ? firelands : dungeons,
}));

export const brackenhideHollow = {
  id: 'brackenhide-hollow',
  name: 'Brackenhide Hollow',
  subtitle: 'The Azure Span',
  description: 'Decay spreads from the gnoll settlement into the Azure Span.',
  world: 'azeroth',
  mapParent: 'dragon-isles',
  mapParentZone: 'the-azure-span',
  projection: 'plane',
  standaloneChart: true,
  reveal: true,
  chartSize: [1024, 683],
  image: new URL('./brackenhide-hollow.webp', import.meta.url).href,
  art: 'https://wow.zamimg.com/images/wow/maps/enus/original/13991.jpg',
  source: 'https://worldofwarcraft.blizzard.com/en-us/news/23816413',
};

const firelandsEntrance = {
  id: 'firelands-entrance',
  name: 'Firelands · Sulfuron Spire',
  destination: 'firelands',
  zone: 'mount-hyjal',
  anchor: [0.473, 0.780],
  instanceKind: 'raid',
};

const moltenFrontEntrance = {
  id: 'molten-front-entrance',
  name: 'Molten Front · Sanctuary of Malorne',
  destination: 'molten-front',
  zone: 'mount-hyjal',
  anchor: [0.275, 0.560],
};

const vortexPinnacleEntrance = {
  id: 'vortex-pinnacle-entrance',
  name: 'The Vortex Pinnacle',
  destination: 'vortex-pinnacle',
  zone: 'uldum',
  anchor: [0.767, 0.844],
  instanceKind: 'dungeon',
};

const throneFourWindsEntrance = {
  id: 'throne-of-the-four-winds-entrance',
  name: 'Throne of the Four Winds',
  destination: 'throne-of-the-four-winds',
  zone: 'uldum',
  anchor: [0.384, 0.806],
  instanceKind: 'raid',
};

const abyssalBreach = {
  id: 'abyssal-breach-entrance',
  name: 'Abyssal Breach · Throne of the Tides',
  destination: 'throne-of-the-tides',
  zone: 'abyssal-depths',
  anchor: [0.70, 0.29],
  instanceKind: 'dungeon',
};

const stonecoreEntrance = {
  id: 'stonecore-entrance',
  name: 'The Stonecore',
  destination: 'the-stonecore',
  anchor: [0.474, 0.521],
  instanceKind: 'dungeon',
  showInTitle: true,
};

export const elementalPlanePortalLinks = {
  kalimdor: [
    firelandsEntrance,
    moltenFrontEntrance,
    vortexPinnacleEntrance,
    throneFourWindsEntrance,
  ],
  'mount-hyjal': [firelandsEntrance, moltenFrontEntrance],
  firelands: [
    { name: 'The Anvil of Conflagration', destination: 'anvil-of-conflagration', anchor: [0.52, 0.42], showInTitle: true },
    { name: 'Sulfuron Keep', destination: 'sulfuron-keep', anchor: [0.49, 0.14], showInTitle: true },
    { name: 'Molten Front', destination: 'molten-front' },
    { name: 'Return to Mount Hyjal', destination: 'mount-hyjal' },
  ],
  'anvil-of-conflagration': [
    { name: 'Return to Firelands', destination: 'firelands' },
    { name: 'Sulfuron Keep', destination: 'sulfuron-keep' },
    { name: 'Return to Mount Hyjal', destination: 'mount-hyjal' },
  ],
  'sulfuron-keep': [
    { name: 'Return to Firelands', destination: 'firelands' },
    { name: 'The Anvil of Conflagration', destination: 'anvil-of-conflagration' },
    { name: 'Return to Mount Hyjal', destination: 'mount-hyjal' },
  ],
  'molten-front': [
    { name: 'Firelands', destination: 'firelands' },
    { name: 'Return to Mount Hyjal', destination: 'mount-hyjal' },
  ],
  uldum: [vortexPinnacleEntrance, throneFourWindsEntrance],
  'vortex-pinnacle': [
    { name: 'Throne of the Four Winds', destination: 'throne-of-the-four-winds' },
    { name: 'Return to Uldum', destination: 'uldum' },
  ],
  'throne-of-the-four-winds': [
    { name: 'The Vortex Pinnacle', destination: 'vortex-pinnacle' },
    { name: 'Return to Uldum', destination: 'uldum' },
  ],
  vashjir: [abyssalBreach],
  'abyssal-depths': [abyssalBreach],
  'throne-of-the-tides': [
    { name: 'Throne of Neptulon', destination: 'throne-of-neptulon' },
    { name: 'Return to Vashj’ir', destination: 'abyssal-depths' },
  ],
  'throne-of-neptulon': [
    { name: 'Abyssal Halls', destination: 'throne-of-the-tides' },
    { name: 'Return to Vashj’ir', destination: 'abyssal-depths' },
  ],
  deepholm: [stonecoreEntrance],
  'the-stonecore': [
    { name: 'Return to Deepholm', destination: 'deepholm' },
  ],
};
