const burningCrusade = 'https://worldofwarcraft.blizzard.com/en-us/news/23716331';
const mountHyjal = 'https://worldofwarcraft.blizzard.com/en-gb/news/23764312';
const wrath = 'https://worldofwarcraft.blizzard.com/en-us/news/23793177';
const cataclysm = 'https://news.blizzard.com/en-us/article/24173042/cataclysm-classic-baradin-hold-alizabal-now-live';
const hubArt = 'https://warcraft.wiki.gg/images/WorldMap-MicroDungeon-Tanaris-CavernsofTime1.jpg';

export const cavernsOfTimeHub = {
  id: 'caverns-of-time',
  name: 'Caverns of Time',
  subtitle: 'Tanaris · Bronze dragonflight',
  description: 'Enter a portal to explore the moments guarded by the bronze dragonflight.',
  world: 'azeroth',
  mapParent: 'kalimdor',
  mapParentZone: 'tanaris',
  projection: 'plane',
  standaloneChart: true,
  expansion: 'burning-crusade',
  chartSize: [1002, 668],
  image: new URL('./caverns-of-time-chart.webp', import.meta.url).href,
  art: hubArt,
  source: burningCrusade,
};

export const cavernsOfTimeEntrance = {
  id: 'caverns-of-time-entrance',
  name: 'Caverns of Time',
  destination: cavernsOfTimeHub.id,
  zone: 'tanaris',
  anchor: [.6475, .4996],
};

// The portal positions use the playable hub floor (UiMap 75).
// Entries follow the order of the events, with the possible future last.
const branches = [
  {
    id: 'well-of-eternity', name: 'Well of Eternity', area: 5788, hubAnchor: [223, 426],
    encounterEra: 'War of the Ancients', expansion: 'cataclysm', source: cataclysm,
    description: 'Visit Zin-Azshari 10,000 years before the Cataclysm to recover the Dragon Soul.',
  },
  {
    id: 'black-morass', name: 'The Black Morass', area: 2366, hubAnchor: [344, 568],
    encounterEra: 'Opening of the Dark Portal', expansion: 'burning-crusade', source: burningCrusade,
    description: 'Protect Medivh as he opens the Dark Portal in the swamp that becomes the Blasted Lands.',
  },
  {
    id: 'old-hillsbrad-foothills', name: 'Old Hillsbrad Foothills', area: 2367, hubAnchor: [264, 218],
    encounterEra: 'Before the Third War', expansion: 'burning-crusade', source: burningCrusade,
    description: 'Help Thrall escape from Durnholde Keep.',
  },
  {
    id: 'culling-of-stratholme', name: 'The Culling of Stratholme', area: '4100-1', hubAnchor: [605, 553],
    encounterEra: 'Third War', expansion: 'wrath', source: wrath,
    description: 'Revisit the purge of plague-stricken Stratholme, a turning point for Prince Arthas.',
  },
  {
    id: 'battle-for-mount-hyjal', name: 'Battle for Mount Hyjal', area: 3606, hubAnchor: [397, 113],
    encounterEra: 'Third War', expansion: 'burning-crusade', source: mountHyjal,
    description: 'Defend Mount Hyjal and preserve the defeat of Archimonde.',
  },
  {
    id: 'hour-of-twilight', name: 'Hour of Twilight', area: 5844, hubAnchor: [685, 197],
    encounterEra: 'Cataclysm-era Dragonblight', expansion: 'cataclysm', source: cataclysm,
    description: 'Escort Thrall and the recovered Dragon Soul to Wyrmrest Temple.',
  },
  {
    id: 'dragon-soul', name: 'Dragon Soul', area: 5892, hubAnchor: [609, 139],
    encounterEra: 'Cataclysm finale', expansion: 'cataclysm', source: cataclysm,
    description: 'Join the assault on Deathwing in the raid that closes the Cataclysm storyline.',
  },
  {
    id: 'end-time', name: 'End Time', area: 5789, hubAnchor: [573, 173],
    encounterEra: 'Possible future', expansion: 'cataclysm', source: cataclysm,
    description: 'Explore a ruined Dragonblight in a future where Deathwing prevailed.',
  },
  {
    id: 'deaths-of-chromie', name: 'The Deaths of Chromie', hubAnchor: [648, 224], chartSize: [1002, 668],
    encounterEra: 'Legion · Wyrmrest time loop', expansion: 'legion',
    source: 'https://warcraft.wiki.gg/wiki/The_Deaths_of_Chromie',
    description: 'Defend Chromie across Wyrmrest Temple and the Dragonshrines in a repeating time loop.',
  },
  {
    id: 'azmourne', name: 'Azmourne', hubAnchor: [535, 212], chartSize: [1002, 668],
    encounterEra: 'Dragonflight · Scourge timeline', expansion: 'dragonflight',
    source: 'https://warcraft.wiki.gg/wiki/Azmourne',
    description: 'Enter an alternate Dragonblight where the Lich King prevailed and the Scourge conquered Azeroth.',
  },
  {
    id: 'azmerloth', name: 'Azmerloth', hubAnchor: [486, 178], chartSize: [1002, 668],
    encounterEra: 'Dragonflight · Mrrglblight', expansion: 'dragonflight',
    source: 'https://warcraft.wiki.gg/wiki/Azmerloth',
    description: 'Step into Mrrglblight, an alternate Azeroth where every hero, dragon, and villain is a murloc.',
  },
];

export const cavernsOfTimeBranches = branches.map(({ area, hubAnchor, chartSize, ...branch }) => ({
  ...branch,
  subtitle: branch.encounterEra,
  world: 'azeroth',
  mapParent: cavernsOfTimeHub.id,
  projection: 'plane',
  standaloneChart: true,
  chartSize: chartSize || [1009, 673],
  image: new URL(`./timeway-${branch.id}.webp`, import.meta.url).href,
  art: area ? `https://wow.zamimg.com/images/wow/maps/enus/original/${area}.jpg` : branch.source,
}));

const dragonblightTimelineChain = [
  { destination: 'dragonblight', name: 'Dragonblight (Prime Timeline)' },
  { destination: 'hour-of-twilight', name: 'Hour of Twilight' },
  { destination: 'dragon-soul', name: 'Dragon Soul' },
  { destination: 'end-time', name: 'End Time' },
  { destination: 'deaths-of-chromie', name: 'The Deaths of Chromie' },
  { destination: 'azmourne', name: 'Azmourne' },
  { destination: 'azmerloth', name: 'Azmerloth (Mrrglblight)' },
];

export const dragonblightTimelineLinks = dragonblightTimelineChain.slice(1);

const dragonblightAlternateIds = new Set(dragonblightTimelineLinks.map(({ destination }) => destination));
const dragonflightConfluxBranches = new Set(['azmourne', 'azmerloth']);

export const cavernsOfTimePortalLinks = {
  kalimdor: [cavernsOfTimeEntrance],
  tanaris: [cavernsOfTimeEntrance],
  [cavernsOfTimeHub.id]: [
    ...branches.map(({ id, name, hubAnchor: [x, y] }) => ({
      destination: id,
      name,
      anchor: [x / cavernsOfTimeHub.chartSize[0], y / cavernsOfTimeHub.chartSize[1]],
    })),
    { destination: 'tanaris', name: 'Return to Tanaris' },
  ],
  ...Object.fromEntries(branches.map(({ id }) => [id, [
    { destination: cavernsOfTimeHub.id, name: 'Return to the Caverns of Time' },
    ...(dragonblightAlternateIds.has(id)
      ? dragonblightTimelineChain.filter(entry => entry.destination !== id)
      : []),
    ...(dragonflightConfluxBranches.has(id)
      ? [{ destination: 'thaldraszus', name: 'Temporal Conflux · Thaldraszus' }]
      : []),
  ]])),
};
