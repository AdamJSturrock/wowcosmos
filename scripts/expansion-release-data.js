import { atlasNavigationUrl } from '../src/atlas-url.js';
import { expansions, foreverExpansion } from '../src/expansion-timeline.js';
import { DEFAULT_LOCALE } from '../src/i18n.js';
import { launchEventForExpansion } from '../src/launch-events-data.js';
import { modelsPath } from '../src/library-paths.js';
import { atlasPath, eventAtlasPath } from '../src/social-catalog.js';
import { patchesByExpansion } from './expansion-patch-data.js';

const launchDetails = {
  classic: {
    metaDescription: 'World of Warcraft launched on 23 November 2004. Explore the original continents, level-60 dungeons and first raids, then follow the vanilla patch timeline.',
    name: 'World of Warcraft (2004)',
    date: '2004-11-23',
    edition: true,
    summary: 'The original World of Warcraft opened Kalimdor and the Eastern Kingdoms to Alliance and Horde players. Questing across the continents led to level 60, five-player dungeons such as Stratholme, and the first large raids beneath Blackrock Mountain.',
    highlights: [
      'Choose between eight playable races across the Alliance and Horde.',
      'Travel between the original continents and work through the level 60 dungeon circuit.',
      'Challenge Ragnaros in Molten Core or Onyxia in Dustwallow Marsh.',
    ],
    locations: [['elwynn-forest', 'Elwynn Forest'], ['durotar', 'Durotar'], ['burning-steppes', 'Burning Steppes']],
    characters: [['ragnaros-molten-core', 'Ragnaros'], ['thrall-warchief', 'Thrall']],
    instances: [['molten-core', 'Molten Core', '#retail/molten-core'], ['stratholme-main-gate', 'Stratholme', '#retail/stratholme-main-gate']],
  },
  'burning-crusade': {
    bookId: 'illidan',
    metaDescription: 'The Burning Crusade launched on 16 January 2007, opening Outland and introducing blood elves, draenei, flying and Karazhan. Explore the launch and patches.',
    date: '2007-01-16',
    summary: 'The Burning Crusade reopened the Dark Portal and sent players to Outland, the remnants of Draenor. Blood elves and draenei joined the playable roster, the level cap rose to 70, and flying opened new routes across Outland.',
    highlights: [
      'Cross Hellfire Peninsula through the Dark Portal and use Shattrath City as a base.',
      'Play a Horde blood elf or an Alliance draenei and visit their starting zones.',
      'Explore Heroic dungeons and enter Karazhan, Gruul’s Lair, and Magtheridon’s Lair in the opening raid tier.',
    ],
    locations: [['hellfire-peninsula', 'Hellfire Peninsula'], ['nagrand', 'Nagrand'], ['shattrath-city', 'Shattrath City']],
    characters: [['illidan-tbc', 'Illidan Stormrage'], ['khadgar', 'Khadgar']],
    instances: [['karazhan', 'Karazhan'], ['the-blood-furnace', 'The Blood Furnace']],
  },
  wrath: {
    bookId: 'arthas-rise-of-the-lich-king',
    metaDescription: 'Wrath of the Lich King launched on 13 November 2008. Follow the Northrend campaign, death knight debut and patches from Ulduar to Icecrown Citadel.',
    date: '2008-11-13',
    summary: 'Wrath of the Lich King took the war against the Scourge to Northrend. Players sailed to Borean Tundra or Howling Fjord, unlocked the death knight hero class, and reached level 80 before tackling the launch raid tier.',
    highlights: [
      'Follow one of two coastal entry routes and reunite with other adventurers in Dalaran.',
      'Begin a death knight’s story with the Knights of the Ebon Blade.',
      'Enter Northrend’s Naxxramas, the Obsidian Sanctum, and the Eye of Eternity in the opening raid tier.',
    ],
    locations: [['borean-tundra', 'Borean Tundra'], ['howling-fjord', 'Howling Fjord'], ['dragonblight', 'Dragonblight']],
    characters: [['arthas-lich-king', 'Arthas Menethil'], ['tirion-fordring', 'Tirion Fordring']],
    instances: [['naxxramas', 'Naxxramas'], ['the-eye-of-eternity', 'The Eye of Eternity']],
  },
  cataclysm: {
    metaDescription: 'Cataclysm launched on 7 December 2010. See how Deathwing reshaped Azeroth, where goblins and worgen started, and what each major patch added.',
    date: '2010-12-07',
    summary: 'Cataclysm reshaped Kalimdor and the Eastern Kingdoms when Deathwing broke out of Deepholm. The launch added playable goblins and worgen, raised the cap to 85, and opened new high-level paths through Mount Hyjal, Vashj’ir, and beyond.',
    highlights: [
      'Explore transformed old-world zones and new leveling campaigns.',
      'Start as a worgen in Gilneas or a goblin on the Lost Isles.',
      'Face the opening raid tier in Blackwing Descent, the Bastion of Twilight, and Throne of the Four Winds.',
    ],
    locations: [['mount-hyjal', 'Mount Hyjal'], ['deepholm', 'Deepholm', '#retail/era/cataclysm/deepholm'], ['twilight-highlands', 'Twilight Highlands']],
    characters: [['deathwing-cataclysm', 'Deathwing'], ['thrall-world-shaman', 'Thrall']],
    instances: [['blackwing-descent', 'Blackwing Descent'], ['the-bastion-of-twilight', 'The Bastion of Twilight']],
  },
  mists: {
    bookId: 'pearl-of-pandaria',
    metaDescription: 'Mists of Pandaria launched on 25 September 2012 with pandaren monks, pet battles and Challenge Modes. Explore its launch zones and major patches.',
    date: '2012-09-25',
    summary: 'Mists of Pandaria brought the Alliance and Horde to Pandaria, where their war fed the Sha. The expansion introduced the pandaren and monk class, with new ways to play through scenarios, pet battles, and Challenge Mode dungeons.',
    highlights: [
      'Land in the Jade Forest and advance through Pandaria to level 90.',
      'Choose a faction after completing the pandaren opening on the Wandering Isle.',
      'Explore the first raid tier, from Mogu’shan Vaults to Terrace of Endless Spring.',
    ],
    locations: [['the-jade-forest', 'The Jade Forest'], ['valley-of-the-four-winds', 'Valley of the Four Winds'], ['vale-of-eternal-blossoms', 'Vale of Eternal Blossoms']],
    characters: [['garrosh-hellscream', 'Garrosh Hellscream'], ['anduin-boy-king', 'Anduin Wrynn']],
    instances: [['temple-of-the-jade-serpent', 'Temple of the Jade Serpent'], ['mogushan-vaults', 'Mogu’shan Vaults']],
  },
  warlords: {
    bookId: 'war-crimes',
    metaDescription: 'Warlords of Draenor launched on 13 November 2014. Visit its garrisons, dungeons and raids, and follow the Iron Horde campaign to Hellfire Citadel.',
    date: '2014-11-13',
    summary: 'Warlords of Draenor sent players to an alternate Draenor before it became Outland. After the fight at the Dark Portal, each faction established a garrison and pushed back against the Iron Horde on the road to level 100.',
    highlights: [
      'Build an Alliance garrison in Shadowmoon Valley or a Horde garrison in Frostfire Ridge.',
      'Recruit followers and send them on garrison missions.',
      'Explore Auchindoun and the other Draenor dungeons, then enter Highmaul in the opening raid tier.',
    ],
    locations: [['frostfire-ridge', 'Frostfire Ridge'], ['shadowmoon-valley-draenor', 'Shadowmoon Valley'], ['talador', 'Talador']],
    characters: [['khadgar', 'Khadgar'], ['guldan', 'Gul’dan']],
    instances: [['auchindoun', 'Auchindoun'], ['highmaul', 'Highmaul']],
  },
  legion: {
    metaDescription: 'Legion launched on 30 August 2016. See how demon hunters, artifact weapons and class halls arrived, then trace the patch story from Karazhan to Argus.',
    date: '2016-08-30',
    summary: 'Legion began with the Burning Legion’s assault on the Broken Shore. From Dalaran, adventurers recruited allies in the Broken Isles, claimed artifact weapons through their class halls, and took the fight to Gul’dan’s forces.',
    highlights: [
      'Play a demon hunter and begin the class’s story in Mardum.',
      'Earn a specialization’s artifact weapon and build up a class order hall.',
      'Reach level 110 and unlock Suramar before facing the Emerald Nightmare.',
    ],
    locations: [['azsuna', 'Azsuna'], ['valsharah', 'Val’sharah'], ['suramar', 'Suramar']],
    characters: [['illidan-stormrage', 'Illidan Stormrage'], ['guldan', 'Gul’dan']],
    instances: [['eye-of-azshara-dungeon', 'Eye of Azshara', '#retail/eye-of-azshara-dungeon'], ['the-emerald-nightmare', 'The Emerald Nightmare']],
  },
  'battle-for-azeroth': {
    bookId: 'before-the-storm',
    metaDescription: 'Battle for Azeroth launched on 14 August 2018. Explore Kul Tiras and Zandalar, the Heart of Azeroth and patches from Dazar’alor to Ny’alotha.',
    date: '2018-08-14',
    summary: 'Battle for Azeroth renewed the Alliance–Horde war. Alliance players looked for allies in Kul Tiras while Horde players sought a fleet in Zandalar. Both sides carried the Heart of Azeroth and fought over the resources of a wounded world.',
    highlights: [
      'Launch began on August 13 in the Americas and August 14 in most other local markets.',
      'Level to 120 across the faction campaigns and collect Azerite to empower the Heart of Azeroth.',
      'Try Island Expeditions and Warfronts alongside the opening dungeon and raid content.',
    ],
    locations: [['tiragarde-sound', 'Tiragarde Sound'], ['zuldazar', 'Zuldazar'], ['drustvar', 'Drustvar']],
    characters: [['sylvanas-warchief', 'Sylvanas Windrunner'], ['anduin-high-king', 'Anduin Wrynn']],
    instances: [['freehold', 'Freehold'], ['uldir', 'Uldir']],
    stats: [{ label: 'Launch zones', value: 6 }],
  },
  shadowlands: {
    bookId: 'shadows-rising',
    metaDescription: 'Shadowlands launched on 23 November 2020. Explore the four Covenant realms and Torghast, then follow the patches into Korthia and Zereth Mortis.',
    date: '2020-11-23',
    summary: 'Shadowlands sent players through the shattered veil into Warcraft’s afterlife. A campaign through four Covenant realms led to level 60, then to a Covenant choice, Torghast, and the first raid in Revendreth.',
    highlights: [
      'Journey through Bastion, Maldraxxus, Ardenweald, and Revendreth.',
      'Pledge to a Covenant and build its Sanctum.',
      'Explore Torghast in the Maw and face Sire Denathrius in Castle Nathria in Season 1.',
    ],
    locations: [['bastion', 'Bastion'], ['maldraxxus', 'Maldraxxus'], ['ardenweald', 'Ardenweald'], ['revendreth', 'Revendreth']],
    characters: [['sylvanas-banshee-queen', 'Sylvanas Windrunner'], ['the-jailer', 'The Jailer']],
    instances: [['the-necrotic-wake', 'The Necrotic Wake'], ['castle-nathria', 'Castle Nathria']],
    stats: [{ label: 'Covenants', value: 4 }],
  },
  dragonflight: {
    bookId: 'war-of-the-scaleborn',
    metaDescription: 'Dragonflight launched on 28 November 2022 with the Dragon Isles, dracthyr Evokers and dragonriding. Explore the launch and patches through Amirdrassil.',
    date: '2022-11-28',
    summary: 'Dragonflight returned the dragonflights and players to the Dragon Isles. Dragonriding changed how the new continent was explored, while dracthyr Evokers and rebuilt talent and profession systems reshaped how players advanced.',
    highlights: [
      'Ride across the Waking Shores, Ohn’ahran Plains, Azure Span, and Thaldraszus.',
      'Play a dracthyr Evoker and explore the Forbidden Reach starting experience.',
      'Run eight launch dungeons before taking on Raszageth in the first raid, Vault of the Incarnates.',
    ],
    locations: [['the-waking-shores', 'The Waking Shores'], ['ohnahran-plains', 'Ohn’ahran Plains'], ['the-azure-span', 'The Azure Span'], ['thaldraszus', 'Thaldraszus']],
    characters: [['raszageth-the-storm-eater', 'Raszageth'], ['alexstrasza', 'Alexstrasza']],
    instances: [['ruby-life-pools', 'Ruby Life Pools'], ['vault-of-the-incarnates', 'Vault of the Incarnates']],
    stats: [{ label: 'Launch dungeons', value: 8 }],
  },
  'the-war-within': {
    metaDescription: 'The War Within launched on 26 August 2024 with Khaz Algar, Delves, Warbands and Hero Talents. Follow its patches from Siren Isle to K’aresh.',
    date: '2024-08-26',
    summary: 'The War Within began the Worldsoul Saga in Khaz Algar. The story led from the shores of Dorn into underground Earthen settlements, Hallowfall, and the nerubian kingdom of Azj-Kahet as Xal’atath drew nearer to Azeroth’s Worldsoul.',
    highlights: [
      'Explore four zones, with Dornogal as the expansion’s main hub.',
      'Run Delves solo or with a group and unlock the Earthen as an allied race.',
      'Use Hero Talents and Warbands, then challenge Queen Ansurek in Nerub-ar Palace during Season 1.',
    ],
    locations: [['isle-of-dorn', 'Isle of Dorn'], ['the-ringing-deeps', 'The Ringing Deeps'], ['hallowfall', 'Hallowfall'], ['azj-kahet', 'Azj-Kahet']],
    characters: [['anduin-tww', 'Anduin Wrynn'], ['queen-ansurek', 'Queen Ansurek']],
    instances: [['the-stonevault', 'The Stonevault'], ['nerub-ar-palace', 'Nerub-ar Palace', '#retail/nerub-ar-palace']],
    stats: [{ label: 'Launch zones', value: 4 }, { label: 'Launch dungeons', value: 8 }],
  },
  midnight: {
    bookId: 'blood-ties',
    metaDescription: 'Midnight launched on 2 March 2026. Explore Silvermoon, Harandar and the Voidstorm, and follow major updates from Void Assaults to Echoes of the Worldcore.',
    date: '2026-03-02',
    summary: 'Midnight brought the Worldsoul Saga to Quel’Thalas as Xal’atath’s Void forces threatened the Sunwell. The campaign moves from Silvermoon and Eversong Woods into Amani territory, Harandar, and the Voidstorm.',
    highlights: [
      'Return to the reimagined Silvermoon City and defend Quel’Thalas.',
      'Unlock the Haranir after their story in Harandar.',
      'Play eight launch dungeons or prepare for Season 1’s raids and the Slayer’s Rise battleground.',
    ],
    locations: [['silvermoon-city', 'Silvermoon City'], ['eversong-woods', 'Eversong Woods'], ['zulaman', 'Zul’Aman'], ['harandar', 'Harandar', '#retail/harandar']],
    characters: [['alleria-windrunner', 'Alleria Windrunner']],
    instances: [['windrunner-spire', 'Windrunner Spire'], ['the-voidspire', 'The Voidspire']],
    stats: [{ label: 'New and reimagined zones', value: 4 }, { label: 'Launch dungeons', value: 8 }],
  },
  forever: {
    metaDescription: 'World of Warcraft: Forever launched on 4 November 2026. Explore the reimagined leveling journey, Skyborne on Zephras Isle and the world map.',
    name: 'World of Warcraft: Forever',
    date: '2026-11-04',
    edition: true,
    summary: 'World of Warcraft: Forever launched as a separate, persistent version of Azeroth. It returns to Kalimdor and the Eastern Kingdoms with new and reimagined areas, new questing routes to level 60, and the Skyborne starting experience on Zephras Isle.',
    highlights: [
      'Explore updated Classic-era zones with their original continent layout.',
      'Begin a Skyborne character on Zephras Isle with the edition upgrade that includes the race.',
      'New endgame raids unlocked in December after the November launch.',
    ],
    locations: [['zephras-isle', 'Zephras Isle'], ['mount-hyjal', 'Mount Hyjal'], ['dustwallow-marsh', 'Dustwallow Marsh']],
    characters: [['onyxia', 'Onyxia']],
    stats: [{ label: 'New quests', value: '1,000+' }],
  },
};

function routeFor(expansion, kind, id, hash = atlasPath(kind, id, expansion.edition || 'retail', expansion)) {
  return atlasNavigationUrl(hash, '', DEFAULT_LOCALE);
}

function launchFor(expansion) {
  const release = launchDetails[expansion.id];
  const replay = expansion.id === 'classic' ? null : launchEventForExpansion(expansion.id);
  return {
    ...release,
    id: expansion.id,
    name: release.name || expansion.name,
    year: expansion.year,
    atlasHref: routeFor(expansion, 'world'),
    replayHref: replay ? atlasNavigationUrl(eventAtlasPath(replay), '', DEFAULT_LOCALE) : undefined,
    locations: release.locations.map(([id, label, hash]) => ({ label, href: routeFor(expansion, 'zone', id, hash) })),
    characters: release.characters.map(([slug, label]) => ({ label, href: `${modelsPath}${slug}/` })),
    instances: (release.instances || []).map(([id, label, hash]) => ({ label, href: routeFor(expansion, 'region', id, hash) })),
    patches: patchesByExpansion[expansion.id] || [],
  };
}

export const expansionReleases = [...expansions, foreverExpansion].map(launchFor);
