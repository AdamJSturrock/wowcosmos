const antorus = 'https://news.blizzard.com/en-gb/article/21245598/antorus-the-burning-throne-now-live-updated-1-2';
const classHalls = 'https://news.blizzard.com/en-us/article/20243887/legion-preview-class-halls';

// Register the visited areas using the client artwork. Both Eonar encounter
// floors belong to Elunaria.
export const playableDistantWorlds = [
  {
    id: 'dreadscar-rift', name: 'Dreadscar Rift', world: 'dreadscar-rift',
    netherWorld: true,
    orderHallClass: 'Warlock',
    subtitle: 'Twisting Nether · Warlock Order Hall',
    description: 'The Council of the Black Harvest seized Jagganoth’s stronghold. A portal in the Underbelly of the Broken Isles Dalaran leads to the Rift.',
    image: new URL('./dreadscar-rift-map.webp', import.meta.url).href,
    art: 'https://warcraft.wiki.gg/wiki/File:WorldMap-WarlockClassShrine.jpg',
    source: classHalls,
  },
  {
    id: 'elunaria', name: 'Elunaria', world: 'elunaria',
    subtitle: 'Eonar’s refuge · Great Dark Beyond',
    description: 'Eonar’s essence took refuge on Elunaria. A portal in Antorus leads to this cliffside approach to the Elarian Sanctuary.',
    image: new URL('./elunaria-map.webp', import.meta.url).href,
    art: 'https://warcraft.wiki.gg/wiki/File:WorldMap-ArgusRaid3.jpg',
    source: antorus,
  },
  {
    id: 'elarian-sanctuary', name: 'Elarian Sanctuary', world: 'elunaria', mapParent: 'elunaria',
    subtitle: 'Elunaria · Defense of Eonar',
    description: 'Legion troops advance on Eonar’s essence along three paths through the sanctuary.',
    image: new URL('./elarian-sanctuary-map.webp', import.meta.url).href,
    art: 'https://warcraft.wiki.gg/wiki/File:WorldMap-ArgusRaid4.jpg',
    source: antorus,
  },
  {
    id: 'netherlight-temple', name: 'Netherlight Temple', world: 'netherlight-temple',
    netherWorld: true,
    orderHallClass: 'Priest',
    subtitle: 'Twisting Nether · Priest Order Hall',
    description: 'The Conclave’s sanctuary houses the Hall of Balance between its wings devoted to the Light and the Void. Priests reach the temple through portals in the Broken Isles Dalaran.',
    image: new URL('./netherlight-temple-map.webp', import.meta.url).href,
    art: 'https://warcraft.wiki.gg/wiki/File:WorldMap-NetherlightTemple.jpg',
    source: 'https://www.wowhead.com/quest=43541/united-as-one',
  },
  {
    id: 'seat-of-the-pantheon', name: 'Seat of the Pantheon', world: 'seat-of-the-pantheon',
    subtitle: 'Titan gathering place · Antorus',
    description: 'From Antorus, the Pantheon brings the heroes to its seat for the battle against Argus the Unmaker. Sargeras is subsequently held here by the titans, with Illidan remaining as his jailer.',
    image: new URL('./seat-of-the-pantheon-map.webp', import.meta.url).href,
    art: 'https://warcraft.wiki.gg/wiki/File:WorldMap-ArgusRaid9.jpg',
    source: antorus,
  },
  {
    id: 'xandros', name: 'Xandros', world: 'xandros', netherWorld: true,
    subtitle: 'Twisting Nether · Remains of Xandros',
    description: 'A portal from Auchindoun leads to a fragment of the world Mongrethod destroyed. This is the terrain of the encounter reached during Destination: Unknown.',
    image: new URL('./xandros-minimap.webp', import.meta.url).href,
    art: 'https://wowtools.work/maps/TerongorsConfrontation/1308',
    source: 'https://www.wowhead.com/quest=34154/destination-unknown',
    chartSize: [1536, 1536],
  },
].map(region => ({ projection: 'plane', standaloneChart: true, chartSize: [1002, 668], ...region }));
