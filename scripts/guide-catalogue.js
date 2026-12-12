import { atlasNavigationUrl } from '../src/atlas-url.js';
import { guidePath } from '../src/guide-links.js';
import { fieldGuidePath, guidesPath, itemComparePath, itemsPath, newsPath, tourPath, videoWatchPath } from '../src/library-paths.js';
import { characterEntries } from './guides/characters.js';
import { factionEntries } from './guides/factions.js';
import { foreverGuides } from './guides/forever.js';
import { mopGuides } from './guides/mop.js';
import { retailGuides } from './guides/retail.js';
import { tbcGuides } from './guides/tbc.js';
import { mopTalentDirectory, mopTalentGuides } from './guides/mop-talent-planners.js';
import { arcaneMageGuide } from './guides/arcane-mage.js';
import { guardianDruidGuide } from './guides/guardian-druid.js';
import { tbcHunterGearGuide } from './guides/tbc-hunter-gear.js';
import { specUsageGuide } from './guides/mythic-plus-spec-usage.js';
import { specializationGuide } from './guides/specialization.js';

const topics = {
  attunements: ['Attunements', 'entry requirements access unlock heroic keys'],
  classes: ['Classes', 'specializations roles specs builds talents'],
  'challenge-modes': ['Challenge Modes', 'timed dungeon gold silver bronze'],
  'beast-mastery-hunter': ['Beast Mastery Hunter', 'bm hunter specialization rotation boss opener hunter talents build pet'],
  'arcane-mage': ['Arcane Mage', 'mage specialization rotation opener priorities arcane missiles builds'],
  'guardian-druid': ['Guardian Druid', 'bear tank specialization rotation defensives mitigation rage'],
  'beast-mastery-hunter-gearing': ['Beast Mastery Hunter gear', 'tbc burning crusade hunter bm best in slot bis loot zulaman phase 4'],
  'mythic-plus-spec-usage': ['Mythic+ run analyzer', 'mythic plus spec usage composition group representation csv tier rankings'],
  'talent-planners': ['Talent Planners', 'talent calculator share build character classes mists pandaria'],
  delves: ['Delves', 'solo bountiful keys vault'],
  dungeons: ['Dungeons', 'instances party heroic normal'],
  flying: ['Flying & mounts', 'mount training riding flying outland travel swift flight form'],
  housing: ['Player housing', 'decor neighborhood endeavors house plot home'],
  karazhan: ['Karazhan', 'kara raid attumen moroes nightbane chess prince'],
  'legendary-cloak': ['Legendary cloak', 'wrathion legendary chain timeless essences sigils'],
  'onyxia-attunement': ['Onyxia attunement', 'drakefire amulet onyxias lair alliance horde unlock'],
  prey: ['Prey', 'astalor murder row nightmare hunting gore torments'],
  'proving-grounds': ['Proving Grounds', 'bronze silver gold endless training trial'],
  'timeless-isle': ['Timeless Isle', 'emperor shaohao coins burden of eternity rares celestial'],
  zulaman: ['Zul’Aman', 'za forest trolls timed war bear nalorakk akilzon janalai halazzi'],
  gearing: ['Gearing', 'best in slot bis armor weapons pre raid loot upgrades'],
  leveling: ['Leveling', 'levelling experience xp questing campaign'],
  midnight: ['Midnight overview', 'retail expansion silvermoon campaign'],
  'mythic-plus': ['Mythic+', 'mythic+ mythic plus m+ keystone affixes'],
  overview: ['Forever overview', 'what is new getting started'],
  'pet-battles': ['Pet Battles', 'companions collection menagerie'],
  professions: ['Professions', 'gathering crafting recipes orders alchemy mining'],
  pvp: ['PvP', 'arena battleground honor resilience'],
  quests: ['Quests', 'questing campaign storyline'],
  raids: ['Raids', 'raid bosses encounters'],
  reputation: ['Reputation', 'factions dailies quartermasters'],
  scenarios: ['Scenarios', 'story instances three player objectives'],
  skyborne: ['Skyborne', 'race shendorei zephras isle unlock'],
  systems: ['Systems', 'legacy rulesets campfires camping'],
  'world-map': ['World Map', 'travel flight paths zones atlas coordinates'],
};

function model(label, slug) {
  return [label, `/models/${slug}/`];
}

function tour(label, slug) {
  return [label, tourPath(slug)];
}

const editions = [
  {
    id: 'retail', title: 'Retail · Midnight', short: 'Retail', art: '/src/home-card-midnight.webp',
    cardDetail: 'Season 2 · Patch 12.1.7',
    scope: 'Midnight Season 2 · Patch 12.1.7',
    description: 'Follow the Midnight campaign, prepare your character, and step into Delves, Mythic+ and raids.',
    atlas: ['Quel’Thalas map', '/midnight/quelthalas/'],
    cinematic: ['Midnight cinematic', videoWatchPath('SiIjThwKLaE')],
    featured: ['midnight', 'gearing', 'mythic-plus'],
    links: {
      midnight: [
        ['Silvermoon City map', '/midnight/quelthalas/eversong-woods/silvermoon-city/'],
        tour('Listen to the Midnight story', 'expansion-midnight'),
        ['Warcraft updates', newsPath],
      ],
      'mythic-plus': [['Analyze your Mythic+ runs', guidePath('retail', 'mythic-plus-spec-usage')]],
      leveling: [['Eversong Woods map', '/midnight/quelthalas/eversong-woods/'], ['Harandar map', '/midnight/quelthalas/harandar/']],
      raids: [
        ['The Venomous Abyss instance map', '/atlas/retail/the-venomous-abyss/'],
        ['The Unbinding of Kith’ix instance map', '/atlas/retail/the-unbinding-of-kithix/'],
        ['The Voidspire instance map', '/atlas/retail/the-voidspire/'],
        ['The Dreamrift instance map', '/atlas/retail/the-dreamrift/'],
        ['March on Quel’Danas instance map', '/atlas/retail/march-on-queldanas/'],
        model('Inspect Belo’ren in 3D', 'beloren-child-of-alar'),
      ],
    },
    guides: [...retailGuides, { ...specializationGuide, className: 'Hunter' }, arcaneMageGuide, guardianDruidGuide, specUsageGuide],
  },
  {
    id: 'forever', title: 'WoW Forever', short: 'Forever', art: '/src/home-card-forever.webp',
    cardDetail: 'Reimagined Azeroth · Phase 1',
    scope: 'Forever · Phase 1',
    description: 'Find your footing in the reimagined Azeroth, from Zephras Isle and the Skyborne to Legacy progression and classic raids.',
    atlas: ['Forever world map', '/forever/'],
    cinematic: ['WoW Forever cinematic', videoWatchPath('xXaXYxcbA6A')],
    featured: ['overview', 'skyborne', 'raids'],
    links: {
      overview: [['Zephras Isle map', '/forever/zephras-isle/']],
      leveling: [['Eastern Kingdoms map', '/forever/eastern-kingdoms/'], ['Kalimdor map', '/forever/kalimdor/']],
      skyborne: [['Zephras Isle map', '/forever/zephras-isle/']],
      'world-map': [['Eastern Kingdoms map', '/forever/eastern-kingdoms/'], ['Kalimdor map', '/forever/kalimdor/'], ['Zephras Isle map', '/forever/zephras-isle/']],
      raids: [
        ['Mount Hyjal map', '/forever/kalimdor/mount-hyjal/'],
        ['Dustwallow Marsh map', '/forever/kalimdor/dustwallow-marsh/'],
        ['Burning Steppes map', '/forever/eastern-kingdoms/burning-steppes/'],
        model('Inspect Onyxia in 3D', 'onyxia'),
      ],
    },
    guides: foreverGuides,
  },
  {
    id: 'tbc-classic', title: 'Burning Crusade Classic', short: 'Burning Crusade', art: '/src/audio-tours/art/dark-portal.webp',
    artCredit: 'Blizzard Entertainment',
    cardDetail: 'Anniversary · Zul’Aman phase',
    scope: 'Anniversary realms · Zul’Aman phase',
    description: 'Cross the Dark Portal and plan your Outland quests, dungeon runs, reputation and raid preparation.',
    atlas: ['Outland map', '/burning-crusade/outland/'],
    cinematic: ['The Burning Crusade cinematic', videoWatchPath('IBHL_-biMrQ')],
    featured: ['attunements', 'gearing', 'zulaman'],
    quickLinks: {
      attunements: ['Karazhan entrance map', '/atlas/retail/karazhan/'],
      karazhan: ['Karazhan instance map', '/atlas/retail/karazhan/'],
      zulaman: ['Zul’Aman instance map', '/atlas/retail/zulaman-tbc/'],
    },
    links: {
      attunements: [
        ['Hellfire Peninsula map', '/burning-crusade/outland/hellfire-peninsula/'],
        tour('Listen to the story of Karazhan', 'raid-karazhan'),
      ],
      dungeons: [['Hellfire Ramparts instance map', atlasNavigationUrl('#retail/era/burning-crusade/hellfire-ramparts', '', 'en')]],
      gearing: [
        ['Beast Mastery Hunter gear in the Zul’Aman phase', guidePath('tbc-classic', 'beast-mastery-hunter-gearing')],
        ['Browse items and loot sources', itemsPath],
      ],
      'beast-mastery-hunter-gearing': [
        ['Zul’Aman instance map', atlasNavigationUrl('#retail/era/burning-crusade/zulaman', '', 'en')],
        ['Browse items and loot sources', itemsPath],
        ['Compare item stats', itemComparePath],
      ],
      leveling: [['Hellfire Peninsula map', '/burning-crusade/outland/hellfire-peninsula/'], ['Nagrand map', '/burning-crusade/outland/nagrand/']],
      quests: [['Hellfire Peninsula map', '/burning-crusade/outland/hellfire-peninsula/'], ['Nagrand map', '/burning-crusade/outland/nagrand/']],
      raids: [
        ['Karazhan instance map', atlasNavigationUrl('#retail/era/burning-crusade/karazhan', '', 'en')],
        tour('Black Temple audio tour', 'raid-black-temple'),
        model('Inspect Illidan in 3D', 'illidan-stormrage-black-temple'),
      ],
      reputation: [['Shattrath City map', '/burning-crusade/outland/terokkar-forest/shattrath-city/']],
    },
    guides: [...tbcGuides, { ...tbcHunterGearGuide, className: 'Hunter' }],
  },
  {
    id: 'mop-classic', title: 'Mists of Pandaria Classic', short: 'Pandaria Classic', art: '/src/audio-tours/art/jade-forest.webp',
    artCredit: 'WoWCosmos Concept Art',
    cardDetail: 'Siege of Orgrimmar · Phase 5',
    scope: 'Mists of Pandaria Classic · Siege of Orgrimmar',
    description: 'Explore Pandaria through story quests, Scenarios, Pet Battles, raids and timed Challenge Modes.',
    atlas: ['Pandaria map', '/mists-of-pandaria/pandaria/'],
    cinematic: ['Mists of Pandaria cinematic', videoWatchPath('wvYXoyxLv64')],
    featured: ['talent-planners', 'raids', 'timeless-isle'],
    links: {
      'challenge-modes': [
        ['Temple of the Jade Serpent instance map', atlasNavigationUrl('#retail/era/mists/temple-of-the-jade-serpent', '', 'en')],
        ['Gate of the Setting Sun instance map', atlasNavigationUrl('#retail/era/mists/gate-of-the-setting-sun', '', 'en')],
      ],
      dungeons: [['Temple of the Jade Serpent instance map', atlasNavigationUrl('#retail/era/mists/temple-of-the-jade-serpent', '', 'en')]],
      professions: [['Valley of the Four Winds map', '/mists-of-pandaria/pandaria/valley-of-the-four-winds/']],
      quests: [['The Jade Forest map', '/mists-of-pandaria/pandaria/the-jade-forest/'], tour('Listen to the story of Pandaria', 'pandaria-mists')],
      raids: [
        ['Isle of Thunder map', '/mists-of-pandaria/pandaria/isle-of-thunder/'],
        tour('Throne of Thunder audio tour', 'raid-throne-of-thunder'),
        model('Inspect Lei Shen in 3D', 'lei-shen'),
      ],
      reputation: [['Valley of the Four Winds map', '/mists-of-pandaria/pandaria/valley-of-the-four-winds/']],
    },
    guides: [...mopGuides, mopTalentDirectory, ...mopTalentGuides],
  },
];

const toolArt = {
  'beast-mastery-hunter': { src: '/src/lore-eversong.webp', caption: 'Eversong Woods, a place to practice out of a group', credit: 'Blizzard Entertainment' },
  'rogue-talents': { src: '/src/audio-tours/art/taran-zhu.webp', caption: 'Taran Zhu of the Shado-Pan', credit: 'Blizzard Entertainment' },
};

function articleMetadata(article) {
  return { updated: article.updated ?? article.reviewed, checklist: article.quickStart ?? article.checklist };
}

export const guideEditions = editions.map(({ guides, ...edition }) => ({
  ...edition,
  path: guidePath(edition.id),
  guides: guides.map(guide => {
    const [topic, keywords] = guide.talentPlanner
      ? [`${guide.className} Talent Planner`, `talent calculator ${guide.className} build mists level 90`]
      : topics[guide.slug];
    return {
      ...guide, ...articleMetadata(guide), topic, keywords,
      art: guide.art ?? toolArt[guide.slug] ?? { src: edition.art, credit: edition.artCredit },
      path: guidePath(edition.id, guide.slug),
    };
  }),
}));

export const guideRoutes = new Map([[guidesPath, {}]]);
for (const edition of guideEditions) {
  guideRoutes.set(edition.path, { edition });
  for (const guide of edition.guides) guideRoutes.set(guide.path, { edition, guide });
}

const atlasArt = {
  'silvermoon-blood-elves': ['lady-liadrin', 'Lady Liadrin, leader of the Blood Knights'],
  aldor: ['shattrath-city', 'Shattrath City'],
  'shado-pan': ['taran-zhu', 'Taran Zhu of the Shado-Pan'],
  darkspear: ['voljin', 'Vol’jin of the Darkspear'],
  'lorthemar-theron': ['lorthemar-theron', 'Lor’themar Theron'],
  khadgar: ['khadgar', 'Archmage Khadgar'],
  onyxia: ['onyxia', 'Onyxia the Broodmother'],
};
const guideConnections = {
  'silvermoon-blood-elves': ['retail', 'midnight', 'Midnight campaign guide'],
  aldor: ['tbc-classic', 'reputation', 'Burning Crusade Classic reputation guide'],
  'shado-pan': ['mop-classic', 'reputation', 'Mists of Pandaria Classic reputation guide'],
  darkspear: ['forever', 'world-map', 'Forever world map guide'],
  'lorthemar-theron': ['retail', 'midnight', 'Midnight campaign guide'],
  khadgar: ['tbc-classic', 'quests', 'Outland questing guide'],
  'chen-stormstout': ['mop-classic', 'quests', 'Pandaria questing guide'],
  onyxia: ['forever', 'raids', 'Forever raid guide'],
  'lady-liadrin': ['retail', 'midnight', 'Midnight campaign guide'],
  'taran-zhu': ['mop-classic', 'dungeons', 'Pandaria dungeon guide'],
  voljin: ['forever', 'world-map', 'Forever world map guide'],
  scryers: ['tbc-classic', 'reputation', 'Burning Crusade Classic reputation guide'],
};
const connectionsBetweenEntries = {
  'silvermoon-blood-elves': ['characters', 'lorthemar-theron', 'Lor’themar Theron field entry'],
  'lorthemar-theron': ['factions', 'silvermoon-blood-elves', 'Blood Elves of Silvermoon'],
  aldor: ['characters', 'khadgar', 'Khadgar field entry'],
  khadgar: ['factions', 'aldor', 'The Aldor of Shattrath'],
};

function fieldEntries(entries, collection) {
  return entries.map(entry => {
    const [edition, topic, guideLabel] = guideConnections[entry.slug];
    const entryConnection = connectionsBetweenEntries[entry.slug];
    const [file, caption] = atlasArt[entry.slug] ?? [];
    return {
      ...entry, ...articleMetadata(entry),
      art: entry.art ?? (file
        ? { src: `/src/audio-tours/art/${file}.webp`, caption, credit: 'Blizzard Entertainment' }
        : { src: '/og/model/chen-stormstout.jpg', caption: 'Chen Stormstout in the WoWCosmos model viewer', credit: 'Game model by Blizzard Entertainment' }),
      links: [
        ...(entryConnection ? [[entryConnection[2], `${fieldGuidePath}${entryConnection[0]}/${entryConnection[1]}/`]] : []),
        ...entry.links,
        [guideLabel, guidePath(edition, topic)],
      ],
      path: `${fieldGuidePath}${collection}/${entry.slug}/`,
    };
  });
}

const fieldGuide = {
  path: fieldGuidePath,
  title: 'Warcraft Field Guide',
  description: 'Meet the people and factions that shaped Azeroth, and follow their stories to the places where they happened.',
  collections: [
    { id: 'factions', title: 'Factions', entries: fieldEntries(factionEntries, 'factions') },
    { id: 'characters', title: 'Notable characters', entries: fieldEntries(characterEntries, 'characters') },
  ],
};

guideRoutes.set(fieldGuide.path, { fieldGuide });
for (const collection of fieldGuide.collections) {
  for (const entry of collection.entries) guideRoutes.set(entry.path, { fieldGuide, entry, collection });
}
