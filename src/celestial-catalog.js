import { illidanBookUrl } from './lore-sources.js';
import { outlandSkyLoreSource, worldSkyRecord } from './worlds-sky-catalog.js';

const antorus = ['Blizzard’s Antorus raid preview', 'https://news.blizzard.com/en-gb/article/21245598/antorus-the-burning-throne-now-live-updated-1-2'];
const titanLore = ['Blizzard’s Titan lore', 'https://news.blizzard.com/en-us/article/23973116/the-lore-of-the-titans'];

export const titanEntries = [
  {
    id: 'amanthul', name: 'Aman’Thul', trait: 'Time', category: 'Symbolic world-soul impression', context: 'Pantheon',
    description: 'Aman’Thul leads the Pantheon. Concentric golden bands evoke the flow of time under his watch.',
    sources: [titanLore], related: ['argus', 'azeroth', 'caverns-of-time'],
    art: 'src/titan-surfaces.webp', artCrop: [0, 0, 768, 384],
    model3d: { slug: 'amanthul', title: 'Aman’Thul, Highfather of the Pantheon', lighting: 'gold', backdrop: 'argus', accent: '#f3cb74' },
  },
  {
    id: 'eonar', name: 'Eonar', trait: 'Life', category: 'Symbolic world-soul impression', context: 'Pantheon',
    description: 'The Lifebinder sheltered on Elunaria after Sargeras struck down her physical form. Green tendrils evoke the life she protects.',
    sources: [antorus], related: ['elunaria', 'emerald-dream', 'argus'],
    art: 'src/titan-surfaces.webp', artCrop: [768, 0, 768, 384],
    model3d: { slug: 'eonar', title: 'Eonar, the Life-Binder', lighting: 'gold', backdrop: 'emerald-dream', accent: '#6ce2a4' },
  },
  {
    id: 'norgannon', name: 'Norgannon', trait: 'Arcane magic', category: 'Symbolic world-soul impression', context: 'Pantheon',
    description: 'Norgannon is the Pantheon’s keeper of arcane knowledge. The intersecting violet lines evoke an arcane inscription.',
    sources: [titanLore], related: ['argus', 'azeroth'],
    art: 'src/titan-surfaces.webp', artCrop: [0, 384, 768, 384],
    model3d: { slug: 'norgannon', title: 'Norgannon, the Dreamweaver', lighting: 'void', backdrop: 'argus', accent: '#b78cff' },
  },
  {
    id: 'khazgoroth', name: 'Khaz’goroth', trait: 'The forge', category: 'Symbolic world-soul impression', context: 'Pantheon',
    description: 'Khaz’goroth is the Pantheon’s smith. Seams of molten ore trace the heat of his forge across this impression.',
    sources: [titanLore], related: ['khaz-algar', 'argus', 'azeroth'],
    art: 'src/titan-surfaces.webp', artCrop: [768, 384, 768, 384],
    model3d: { slug: 'khazgoroth', title: 'Khaz’goroth, Shaper of Worlds', lighting: 'ember', backdrop: 'ulduar', accent: '#f29a57' },
  },
  {
    id: 'golganneth', name: 'Golganneth', trait: 'Storms', category: 'Symbolic world-soul impression', context: 'Pantheon',
    description: 'The call of Golganneth’s horn summons a storm. Pale bands sweep across a deep blue surface like squalls at sea.',
    sources: [titanLore], related: ['argus', 'azeroth'],
    art: 'src/titan-surfaces.webp', artCrop: [0, 768, 768, 384],
    model3d: { slug: 'golganneth', title: 'Golganneth, the Thunderer', lighting: 'frost', backdrop: 'argus', accent: '#7bc6ff' },
  },
  {
    id: 'aggramar', name: 'Aggramar', trait: 'The Avenger', category: 'Symbolic world-soul impression', context: 'Pantheon',
    description: 'Aggramar once served as the Pantheon’s Avenger. A bright blade cuts across this ember-red impression in tribute to his sword, Taeshalach.',
    sources: [antorus], related: ['argus', 'antorus', 'draenor'],
    art: 'src/titan-surfaces.webp', artCrop: [768, 768, 768, 384],
    model3d: { slug: 'aggramar', title: 'Aggramar, the Avenger', lighting: 'ember', backdrop: 'argus', accent: '#ff7a59' },
  },
  {
    id: 'sargeras', name: 'Sargeras', trait: 'The Burning Legion', category: 'Symbolic world-soul impression', context: 'Twisting Nether',
    description: 'Once the Pantheon’s champion, Sargeras turned against his kin and led the Burning Legion. Basalt plates and ember-lit fractures evoke the fallen titan’s campaigns.',
    sources: [antorus], related: ['argus', 'mardum', 'antorus'],
    art: 'src/sargeras-surface.webp',
    model3d: { slug: 'sargeras', title: 'Sargeras, the Dark Titan', lighting: 'ember', backdrop: 'twisting-nether', accent: '#ff6438' },
  },
];

export const titanDistantEntries = [
  {
    id: 'fanlindeskor', name: 'Fanlin’Deskor', trait: 'Destroyed world', category: 'Destroyed world', context: 'Great Dark Beyond',
    description: 'Velen showed Anduin a blue-stone world beneath amber skies and four unnamed moons. The Burning Legion ravaged its surface.',
    note: 'The atlas follows Velen’s account. The world’s position is illustrative.',
    sources: [['Velen: Prophet’s Lesson', 'https://worldofwarcraft.blizzard.com/en-gb/media/short-story/velen-prophets-lesson']],
    moons: 4, related: ['argus', 'azeroth'],
    art: 'src/distant-surfaces.webp', artCrop: [0, 0, 768, 384],
  },
  {
    id: 'nathreza', name: 'Nathreza', trait: 'Twisting Nether', category: 'Twisting Nether', context: 'Twisting Nether',
    description: 'Illidan shattered the dreadlords’ obsidian homeworld after raiding the Legion’s archive. A tiny green sun and dozens of glowing moonlets orbited its ruins.',
    note: 'The atlas depicts a surviving fragment.',
    sources: [['Illidan, William King', illidanBookUrl]],
    moons: 26, related: ['argus', 'mardum', 'outland'],
    art: 'src/distant-surfaces.webp', artCrop: [768, 0, 768, 384],
  },
  {
    id: 'pale-lady', name: 'Pale Lady', trait: 'Draenor moon', category: 'Draenor moon · Shadowmoon Valley sky', context: 'Draenor',
    description: 'The larger moon seen from Shadowmoon Valley in alternate Draenor. Its cold blue glow lights much of the valley.',
    sources: [['Blizzard’s Shadowmoon Valley preview', 'https://worldofwarcraft.blizzard.com/en-us/news/14061289']],
    related: ['draenor', 'shadowmoon-valley-draenor', 'outland'],
    art: 'src/distant-surfaces.webp', artCrop: [0, 384, 768, 384],
  },
  {
    id: 'draenor-small-moon', name: 'Unnamed moon', trait: 'Draenor moon', category: 'Draenor moon · Shadowmoon Valley sky', context: 'Draenor',
    description: 'A smaller, darker moon is visible alongside the Pale Lady in Shadowmoon Valley. Its name is unknown.',
    sources: [['Shadowmoon Valley sky', 'https://www.youtube.com/watch?v=HK7gTTOXdH8']],
    related: ['draenor', 'shadowmoon-valley-draenor'],
    art: 'src/distant-surfaces.webp', artCrop: [768, 384, 768, 384],
  },
];

export const azerothSunEntry = {
  id: 'sun', name: 'Sun', category: 'Azeroth’s sky', context: 'Azeroth', allEditions: true,
  description: 'In Tauren creation lore, the Sun is An’she, the Earth Mother’s right eye. The high elves and blood elves call the Sun Belore. In a kobold tale, Twig Whiskersnoot discovers that the legendary Wickless Candle is the Sun.',
  sources: [
    ['Mists of Dawn', 'https://www.wowhead.com/classic/object=177207/mists-of-dawn'],
    ['Lament of the Highborne', 'https://worldofwarcraft.blizzard.com/en-us/news/20099326'],
    ['Twig’s tale', 'https://warcraft.wiki.gg/wiki/The_Courageous_Kobold_and_the_Wickless_Candle'],
  ],
  related: ['azeroth'],
  art: 'src/social-galaxy-midnight.webp',
};

export const twistingNetherEntry = {
  id: 'twisting-nether', name: 'Twisting Nether', category: 'Cosmic realm', context: 'Great Dark Beyond',
  description: 'The Twisting Nether is a magical realm that touches many worlds. Sargeras used it to imprison demons, and the Burning Legion used portals to reach worlds across the cosmos.',
  sources: [
    ['Warcraft Chronicle, Volume I · Cosmology plate', 'https://images.darkhorse.com/darkhorse/newsletter/2016blasts/WoWChronicleSample.pdf'],
    ['Warcraft III manual · The Origin of the Burning Legion', 'https://warcraft.wiki.gg/wiki/Warcraft_III:_Reign_of_Chaos_Game_Manual#Origin_of_the_Burning_Legion'],
  ],
  related: ['outland', 'argus', 'mardum'],
  art: 'src/twisting-nether-dust.webp',
};

export const outlandSkyEntries = [
  ['Unidentified golden body', 'A large yellow sphere appears in the in-game Outland sky. Its identity and distance are unknown.', 'Moon_Over_Outland_Big_yellow.jpg'],
  ['Unidentified blue body', 'Beyond the Dark Portal describes a small, light-blue sphere in Outland’s sky. Its identity is unknown.', 'More_moons.jpg'],
  ['Unidentified rosy body', 'Beyond the Dark Portal describes a rosy sphere in Outland’s sky. Its identity and distance are unknown.', 'More_moons.jpg'],
].map(([name, description, screenshot], index) => ({
  id: 'outland-body-' + index,
  name,
  description,
  screenshot,
  category: 'Outland sky sighting',
  context: 'Outland',
  sources: [
    ['Outland sky in-game', 'https://warcraft.wiki.gg/wiki/File:' + screenshot],
    outlandSkyLoreSource,
  ],
  related: ['outland', 'draenor'],
  art: 'src/twisting-nether-dust.webp',
}));

function skyEntry(id, { context, note, related, art }) {
  const record = worldSkyRecord(id);
  return {
    id,
    name: record.name,
    category: record.category,
    context,
    description: record.description,
    note,
    sources: record.sources,
    related,
    art,
  };
}

export const cometSkyEntries = [
  skyEntry('anshuul', {
    context: 'Great Dark Beyond',
    note: 'The atlas illustrates a track at the edge of the Void.',
    related: ['karesh', 'predacea'],
    art: 'src/telogrus-sky.webp',
  }),
  skyEntry('anxoth', {
    context: 'Great Dark Beyond',
    note: 'The atlas illustrates a track at the edge of the Void.',
    related: ['karesh', 'predacea'],
    art: 'src/telogrus-sky.webp',
  }),
  skyEntry('anzuq', {
    context: 'Great Dark Beyond',
    note: 'The atlas illustrates a track at the edge of the Void.',
    related: ['karesh', 'predacea'],
    art: 'src/telogrus-sky.webp',
  }),
  skyEntry('draenor-comet', {
    context: 'Draenor',
    note: 'The Staff’s shape is illustrative. The comet crosses it from Draenor’s point of view.',
    related: ['draenor', 'shadowmoon-valley-draenor'],
    art: 'src/draenor-moons-reference.webp',
  }),
];

export const stellarSkyEntries = [
  skyEntry('turalyons-hammer', {
    context: 'Great Dark Beyond',
    related: ['draenor', 'outland', 'quelthalas'],
    art: 'src/social-galaxy-midnight.webp',
  }),
  skyEntry('draenor-sun', {
    context: 'Draenor',
    related: ['draenor'],
    art: 'src/draenor-moons-reference.webp',
  }),
  skyEntry('argus-sun', {
    context: 'Argus',
    related: ['argus'],
    art: 'src/argus-skybox.webp',
  }),
  skyEntry('tarratus-sun', {
    context: 'Great Dark Beyond',
    related: ['argus'],
    art: 'src/argus-skybox.webp',
  }),
  skyEntry('shadowmoon-star-lore', {
    context: 'Draenor',
    related: ['draenor', 'shadowmoon-valley-draenor'],
    art: 'src/draenor-moons-reference.webp',
  }),
  skyEntry('shadowmoon-alignments', {
    context: 'Draenor',
    related: ['draenor', 'shadowmoon-valley-draenor'],
    art: 'src/draenor-moons-reference.webp',
  }),
];

export const celestialCatalog = [
  ...titanEntries,
  ...titanDistantEntries,
  azerothSunEntry,
  twistingNetherEntry,
  ...outlandSkyEntries,
  ...cometSkyEntries,
  ...stellarSkyEntries,
];

const byId = new Map(celestialCatalog.map(entry => [entry.id, entry]));

export function celestialEntry(id) {
  return byId.get(id);
}

export function isCelestialDestination(id) {
  return byId.has(id);
}
