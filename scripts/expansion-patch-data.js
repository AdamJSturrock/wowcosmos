import { LAUNCH_EVENTS, PATCH_EVENTS } from '../src/launch-events-data.js';
import { canonicalSocialEntries } from '../src/social-catalog.js';

const replayEvents = [...LAUNCH_EVENTS, ...PATCH_EVENTS];
const replayById = new Map(replayEvents.map(event => [event.id, event]));
const atlasEntries = canonicalSocialEntries();
const replayPaths = new Map(atlasEntries.filter(entry => entry.launchEventId)
  .map(entry => [entry.launchEventId, entry.path]));

const placeLinks = (...links) => links.map(([label, href]) => ({ label, href }));
const characters = (...links) => links.map(([label, slug]) => ({ label, href: `/models/${slug}/` }));
const instances = (...links) => links.map(([label, id]) => {
  const entry = atlasEntries.find(entry => entry.hash.split('/').at(-1) === id && entry.placeKind !== 'event');
  if (!entry) throw new Error(`Missing atlas destination for ${id}`);
  return { label, href: entry.path };
});
const stats = fields => Object.entries(fields).map(([label, value]) => ({ label, value }));

function patch(version, details, replayId = `patch-${version.replaceAll('.', '-')}`) {
  const id = `patch-${version.replaceAll('.', '-')}`;
  const replay = replayById.get(replayId);
  const replayHref = replayPaths.get(replayId);
  return {
    id,
    version,
    name: replay?.title,
    year: replay?.year,
    ...(replayHref ? { replayHref } : {}),
    ...details,
  };
}

export const patchesByExpansion = {
  classic: [
    patch('1.6', {
      summary: 'The fight on Blackrock Mountain reached the halls of Blackwing Lair, where Nefarian and his servants were experimenting with the dragonflights. The update also introduced the original Darkmoon Faire, a travelling attraction that alternated between Mulgore and Elwynn Forest.',
      highlights: ['Blackwing Lair opened as a 40-player raid.', 'The Darkmoon Faire brought travelling vendors, games and card-deck rewards to Azeroth.'],
      locations: placeLinks(['Burning Steppes', '/classic/eastern-kingdoms/burning-steppes/']),
      instances: instances(['Blackwing Lair', 'blackwing-lair']),
      characters: characters(['Nefarian', 'nefarian']),
      stats: stats({ 'New raids': 1, 'Raid encounters': 8 }),
    }),
    patch('1.7', {
      summary: 'The Atal’ai summoned Hakkar to Zul’Gurub, giving 20-player groups a raid tier of their own. Arathi Basin added a separate contest for control of five resource points.',
      highlights: ['Zul’Gurub opened as a 20-player raid.', 'Arathi Basin introduced a new 15-player battleground.'],
      locations: placeLinks(['Stranglethorn Vale', '/classic/eastern-kingdoms/stranglethorn-vale/']),
      instances: instances(['Zul’Gurub (Classic raid)', 'zulgurub-classic']),
      characters: characters(['Hakkar the Soulflayer', 'hakkar-the-soulflayer-zulgurub-classic']),
      stats: stats({ 'New raids': 1, 'New battlegrounds': 1 }),
    }),
    patch('1.9', {
      summary: 'A realm-wide war effort asked both factions to gather supplies before the Scarab Gong could be rung in Silithus. Opening the gates led into the Ten-Hour War and unlocked two Ahn’Qiraj raids, one in the outer ruins and the other in the Qiraji temple.',
      highlights: ['Players across both factions contributed to each realm’s war effort.', 'The Ruins and Temple opened for 20- and 40-player raids respectively.'],
      locations: placeLinks(['Silithus', '/classic/kalimdor/silithus/']),
      instances: instances(['Ruins of Ahn’Qiraj', 'ruins-of-ahnqiraj'], ['Temple of Ahn’Qiraj', 'temple-of-ahnqiraj']),
      stats: stats({ 'New raids': 2, 'Raid encounters': 15 }),
    }, 'launch-classic-aq'),
    patch('1.11', {
      name: 'Shadow of the Necropolis',
      year: 2006,
      summary: 'Naxxramas brought the Scourge’s military, plague, spider and construct wings together in a 40-player raid. A Scourge invasion spread to areas across Azeroth while raiders worked through the quarters toward Kel’Thuzad.',
      highlights: ['Naxxramas capped the original raid progression.', 'The update added a Scourge invasion and the Tier 3 armour sets.'],
      locations: placeLinks(['Eastern Plaguelands', '/classic/eastern-kingdoms/eastern-plaguelands/']),
      instances: instances(['Naxxramas (Classic raid)', 'naxxramas-classic']),
      stats: stats({ 'New raids': 1, 'Raid encounters': 15 }),
    }),
  ],
  'burning-crusade': [
    patch('2.1', {
      summary: 'Illidan’s headquarters in Shadowmoon Valley became the centrepiece of Burning Crusade’s first major content update. Beyond the temple, daily quests opened paths through the Netherwing, Ogri’la and Sha’tari Skyguard factions.',
      highlights: ['The Black Temple introduced Illidan’s nine-encounter raid.', 'Players could work toward Netherwing drake mounts through a new reputation progression.'],
      locations: placeLinks(['Shadowmoon Valley', '/burning-crusade/outland/shadowmoon-valley/']),
      instances: instances(['Black Temple', 'black-temple']),
      characters: characters(['Illidan Stormrage', 'illidan-stormrage-black-temple']),
      stats: stats({ 'New raids': 1, 'Raid encounters': 9 }),
    }),
    patch('2.3', {
      name: 'The Gods of Zul’Aman',
      year: 2007,
      summary: 'The Amani stronghold opened as a ten-player raid. Zul’jin drew on the powers of the Amani loa, while groups that moved quickly through the dungeon could rescue captives before they were sacrificed.',
      highlights: ['The original Zul’Aman raid introduced six encounters.', 'Timed rescues offered a route to the Amani War Bear.'],
      locations: placeLinks(['Eversong Woods', '/burning-crusade/eastern-kingdoms/eversong-woods/']),
      instances: instances(['Zul’Aman (Burning Crusade raid)', 'zulaman-tbc']),
      stats: stats({ 'New raids': 1, 'Raid encounters': 6 }),
    }),
    patch('2.4', {
      summary: 'The Shattered Sun Offensive landed on the Isle of Quel’Danas to secure the Sunwell and stop Kael’thas’s pact with the Burning Legion. Players took the fight to both Magisters’ Terrace and the Sunwell Plateau.',
      highlights: ['The island offered a shared campaign and daily quests.', 'Magisters’ Terrace revisited Kael’thas before the Sunwell Plateau raid culminated in a fight with Kil’jaeden.'],
      locations: placeLinks(['Isle of Quel’Danas', '/burning-crusade/eastern-kingdoms/isle-of-queldanas/']),
      instances: instances(['Magisters’ Terrace', 'magisters-terrace'], ['Sunwell Plateau', 'sunwell-plateau']),
      stats: stats({ 'New zones': 1, 'New raids': 1, 'New dungeons': 1, 'Raid encounters': 6 }),
    }),
  ],
  wrath: [
    patch('3.1', {
      summary: 'The expedition into Ulduar uncovered what had happened to the titan keepers and what they had been guarding beneath the Storm Peaks. The raid rewarded groups that found harder ways to fight, from leaving keepers out of the final battle to unlocking Algalon.',
      highlights: ['Ulduar introduced 14 encounters, including the optional Algalon encounter.', 'The Argent Tournament opened in Icecrown, and dual talent specialization gave players a second build.'],
      locations: placeLinks(['The Storm Peaks', '/wrath-of-the-lich-king/northrend/the-storm-peaks/'], ['Icecrown', '/wrath-of-the-lich-king/northrend/icecrown/']),
      instances: instances(['Ulduar', 'ulduar']),
      characters: characters(['Yogg-Saron', 'yogg-saron']),
      stats: stats({ 'New raids': 1, 'Raid encounters': 14 }),
    }),
    patch('3.2', {
      summary: 'The Argent Crusade staged a contest in Icecrown to prepare fighters for the campaign against the Lich King. The tournament’s coliseum housed both the five-player Trial of the Champion and the Trial of the Crusader raid.',
      highlights: ['The Argent Tournament expanded with new daily activities.', 'Isle of Conquest joined the battleground rotation.'],
      locations: placeLinks(['Icecrown', '/wrath-of-the-lich-king/northrend/icecrown/']),
      instances: instances(['Trial of the Champion', 'trial-of-the-champion'], ['Trial of the Crusader', 'trial-of-the-crusader']),
      stats: stats({ 'New raids': 1, 'New dungeons': 1, 'Raid encounters': 5, 'New battlegrounds': 1 }),
    }),
    patch('3.3', {
      summary: 'The assault on the Lich King moved into Icecrown Citadel. Three dungeons told the story of an expedition through the citadel’s lower chambers before the raid carried players to the Frozen Throne. The cross-realm Dungeon Finder also arrived in this update.',
      highlights: ['The Forge of Souls, Pit of Saron and Halls of Reflection formed the Frozen Halls trilogy.', 'Icecrown Citadel had 12 encounters, released in stages.'],
      locations: placeLinks(['Icecrown', '/wrath-of-the-lich-king/northrend/icecrown/']),
      instances: instances(['Icecrown Citadel', 'icecrown-citadel'], ['Forge of Souls', 'the-forge-of-souls'], ['Pit of Saron', 'pit-of-saron'], ['Halls of Reflection', 'halls-of-reflection']),
      characters: characters(['Arthas, the Lich King', 'arthas-lich-king']),
      stats: stats({ 'New raids': 1, 'New dungeons': 3, 'Raid encounters': 12 }),
    }),
  ],
  cataclysm: [
    patch('4.1', {
      name: 'Rise of the Zandalari',
      year: 2011,
      summary: 'The Zandalari sought to unite the troll empires after the Cataclysm. Zul’Gurub and Zul’Aman returned as five-player heroic dungeons, reusing the settings of the earlier raids with new challenges and rewards.',
      highlights: ['The jungle campaign began in Stranglethorn.', 'Two former raid locations became new heroic five-player dungeons.'],
      locations: placeLinks(['Northern Stranglethorn', '/midnight/eastern-kingdoms/northern-stranglethorn/']),
      instances: instances(['Zul’Gurub', 'zulgurub'], ['Zul’Aman', 'zulaman-dungeon']),
      stats: stats({ 'New dungeon versions': 2 }),
    }),
    patch('4.2', {
      summary: 'The defenders of Mount Hyjal took the war to Ragnaros’s home. Players advanced through daily quests on the Molten Front, while raiders fought through the Firelands to reach the Firelord.',
      highlights: ['The Molten Front opened a multi-stage outdoor campaign.', 'Firelands introduced seven raid encounters and a legendary staff questline.'],
      locations: placeLinks(['Mount Hyjal', '/midnight/kalimdor/mount-hyjal/'], ['Molten Front', '/cataclysm/firelands/molten-front/']),
      instances: instances(['Firelands', 'firelands']),
      characters: characters(['Ragnaros', 'ragnaros-firelands']),
      stats: stats({ 'New raids': 1, 'Raid encounters': 7 }),
    }),
    patch('4.3', {
      summary: 'The final Cataclysm update sent players through three Caverns of Time dungeons to retrieve the Dragon Soul. The raid followed the Aspects’ attempt to use it against Deathwing, first at Wyrmrest Temple and then in the Maelstrom.',
      highlights: ['End Time, Well of Eternity and Hour of Twilight introduced three five-player dungeons.', 'Raid Finder and transmogrification arrived with the update.'],
      locations: placeLinks(['Tanaris', '/midnight/kalimdor/tanaris/'], ['Dragonblight', '/wrath-of-the-lich-king/northrend/dragonblight/']),
      instances: instances(['Dragon Soul', 'dragon-soul'], ['End Time', 'end-time'], ['Well of Eternity', 'well-of-eternity'], ['Hour of Twilight', 'hour-of-twilight']),
      characters: characters(['Deathwing', 'deathwing-cataclysm']),
      stats: stats({ 'New raids': 1, 'New dungeons': 3, 'Raid encounters': 8 }),
    }),
  ],
  mists: [
    patch('5.1', {
      summary: 'Alliance and Horde fleets made landfall in Krasarang Wilds. Lion’s Landing and Domination Point became rival footholds, and a reputation-driven campaign followed the two factions’ struggle for Pandaria.',
      highlights: ['The landing sites gave each faction its own campaign hub.', 'The Brawler’s Guild introduced invitation-based solo encounters.'],
      locations: placeLinks(['Krasarang Wilds', '/mists-of-pandaria/pandaria/krasarang-wilds/']),
      characters: characters(['Garrosh Hellscream', 'garrosh-hellscream'], ['Jaina Proudmoore', 'jaina-proudmoore']),
    }),
    patch('5.2', {
      summary: 'The Shado-Pan and faction forces pushed onto the Isle of Thunder to bring down the resurrected Lei Shen. The update also opened the Isle of Giants, where Zandalari beasts roamed beyond the main campaign.',
      highlights: ['A realm-wide island campaign unlocked stages of the advance toward Lei Shen.', 'Throne of Thunder introduced 12 regular raid encounters and the Heroic-only Ra-den.'],
      locations: placeLinks(['Isle of Thunder', '/mists-of-pandaria/pandaria/isle-of-thunder/'], ['Isle of Giants', '/mists-of-pandaria/pandaria/isle-of-giants/']),
      instances: instances(['Throne of Thunder', 'throne-of-thunder']),
      characters: characters(['Lei Shen, the Thunder King', 'lei-shen']),
      stats: stats({ 'New zones': 2, 'New raids': 1, 'Raid encounters': 13 }),
    }),
    patch('5.3', {
      summary: 'Opposition to Garrosh gathered in the Barrens as Vol’jin’s rebellion sought supplies and allies. The update extended the faction story through outdoor objectives and a set of new three-player scenarios.',
      highlights: ['Battlefield: Barrens followed the Darkspear rebellion.', 'The update introduced Heroic scenarios and the Deepwind Gorge battleground.'],
      locations: placeLinks(['Northern Barrens', '/midnight/kalimdor/northern-barrens/']),
      characters: characters(['Garrosh Hellscream', 'garrosh-hellscream']),
      stats: stats({ 'New battlegrounds': 1 }),
    }),
    patch('5.4', {
      summary: 'A strike against Garrosh began in the damaged Vale of Eternal Blossoms and continued into Orgrimmar. Away from the siege, the Timeless Isle encouraged players to explore without following a route set by daily quests.',
      highlights: ['Siege of Orgrimmar introduced 14 encounters.', 'The Timeless Isle added rare enemies, world bosses and exploration rewards.'],
      locations: placeLinks(['Vale of Eternal Blossoms', '/mists-of-pandaria/pandaria/vale-of-eternal-blossoms/'], ['Timeless Isle', '/mists-of-pandaria/pandaria/timeless-isle/']),
      instances: instances(['Siege of Orgrimmar', 'siege-of-orgrimmar']),
      characters: characters(['Garrosh Hellscream', 'garrosh-hellscream-siege-of-orgrimmar']),
      stats: stats({ 'New zones': 1, 'New raids': 1, 'Raid encounters': 14 }),
    }),
  ],
  warlords: [
    patch('6.2', {
      summary: 'The Draenor campaign opened up Tanaan Jungle and moved against the remnant of the Iron Horde. Players built a shipyard, entered Tanaan from their own forward base and fought past the fel corruption of Hellfire Citadel toward Archimonde.',
      highlights: ['Tanaan Jungle opened as an endgame zone.', 'Hellfire Citadel introduced 13 raid encounters.'],
      locations: placeLinks(['Tanaan Jungle', '/warlords-of-draenor/draenor/tanaan-jungle/']),
      instances: instances(['Hellfire Citadel', 'hellfire-citadel']),
      characters: characters(['Archimonde', 'archimonde-hellfire-citadel']),
      stats: stats({ 'New zones': 1, 'New raids': 1, 'Raid encounters': 13 }),
    }),
  ],
  legion: [
    patch('7.1', {
      summary: 'Medivh’s tower reopened in Deadwind Pass as a five-player Mythic mega-dungeon. The same update continued the Suramar campaign and brought raiders back to Stormheim for Odyn’s trial and the confrontation with Helya.',
      highlights: ['Return to Karazhan reimagined the former raid as a five-player adventure.', 'Trial of Valor added three raid encounters during the patch cycle.'],
      locations: placeLinks(['Deadwind Pass', '/midnight/eastern-kingdoms/deadwind-pass/'], ['Stormheim', '/legion/broken-isles/stormheim/']),
      instances: instances(['Return to Karazhan', 'return-to-karazhan'], ['Trial of Valor', 'trial-of-valor']),
      characters: characters(['Maiden of Virtue', 'maiden-of-virtue-return-to-karazhan']),
      stats: stats({ 'New raids': 1, 'New dungeons': 1, 'Raid encounters': 3 }),
    }),
    patch('7.2', {
      summary: 'The armies of the class orders returned to the Broken Shore to establish a foothold against the Legion. The Cathedral of Eternal Night climbed the upper reaches of the Tomb, while the later raid descended toward Kil’jaeden.',
      highlights: ['The Broken Shore campaign brought players back to the site of Legion’s opening battle.', 'Cathedral of Eternal Night introduced four dungeon encounters, and the Tomb of Sargeras added nine raid encounters.'],
      locations: placeLinks(['Broken Shore', '/legion/broken-isles/broken-shore/']),
      instances: instances(['Cathedral of Eternal Night', 'cathedral-of-eternal-night'], ['Tomb of Sargeras', 'tomb-of-sargeras']),
      characters: characters(['Kil’jaeden', 'kiljaeden-tomb-of-sargeras']),
      stats: stats({ 'New raids': 1, 'New dungeons': 1, 'Raid encounters': 9 }),
    }),
    patch('7.3', {
      summary: 'The Vindicaar carried the campaign to Argus. Players crossed Krokuun, Mac’Aree and the Antoran Wastes before assaulting the Seat of the Triumvirate. The journey continued when Antorus opened during 7.3.2.',
      highlights: ['Three regions of Argus became playable.', 'The Seat of the Triumvirate added a new five-player dungeon.', 'Antorus followed during 7.3.2 and brought Legion’s raid story to its conclusion.'],
      locations: placeLinks(['Krokuun', '/legion/argus/krokuun/'], ['Mac’Aree', '/legion/argus/eredath-macaree/'], ['Antoran Wastes', '/legion/argus/antoran-wastes/']),
      instances: instances(['Seat of the Triumvirate', 'seat-of-the-triumvirate'], ['Antorus, the Burning Throne (7.3.2)', 'antorus']),
      characters: characters(['Argus the Unmaker', 'argus-the-unmaker']),
      stats: stats({ 'New zones': 3, 'New dungeons': 1 }),
    }),
  ],
  'battle-for-azeroth': [
    patch('8.1', {
      summary: 'Tides of Vengeance moved the faction war to the capitals and coastlines of Kul Tiras and Zandalar. The Battle of Dazar’alor played out from both factions’ perspectives, while Darkshore became the setting of a new warfront.',
      highlights: ['The new raid followed the Alliance assault on Dazar’alor and the Horde response.', 'Faction assaults brought the war back to outdoor zones in Kul Tiras and Zandalar.'],
      locations: placeLinks(['Zuldazar', '/battle-for-azeroth/zandalar/zuldazar/'], ['Tiragarde Sound', '/battle-for-azeroth/kul-tiras/tiragarde-sound/']),
      instances: instances(['Battle of Dazar’alor', 'battle-of-dazaralor']),
      characters: characters(['Jaina Proudmoore', 'lady-jaina-proudmoore']),
      stats: stats({ 'New raids': 1, 'Raid encounters': 9 }),
    }),
    patch('8.2', {
      summary: 'The fleets were drawn into Nazjatar, where both factions confronted Azshara and entered the Eternal Palace. Mechagon offered a separate island campaign about King Mechagon, his resistance and the machinery beneath the island.',
      highlights: ['Nazjatar and Mechagon introduced separate outdoor campaigns.', 'The Eternal Palace and Operation: Mechagon each introduced eight encounters.'],
      locations: placeLinks(['Nazjatar', '/battle-for-azeroth/nazjatar/'], ['Mechagon Island', '/battle-for-azeroth/kul-tiras/mechagon-island/']),
      instances: instances(['The Eternal Palace', 'the-eternal-palace'], ['Operation: Mechagon', 'operation-mechagon']),
      characters: characters(['Queen Azshara', 'queen-azshara-the-eternal-palace']),
      stats: stats({ 'New zones': 2, 'New raids': 1, 'New dungeons': 1, 'Raid encounters': 8 }),
    }),
    patch('8.3', {
      summary: 'N’Zoth’s forces assaulted Uldum and the Vale of Eternal Blossoms. Horrific Visions presented corrupted versions of Stormwind and Orgrimmar, and Ny’alotha took the fight into N’Zoth’s own realm.',
      highlights: ['Horrific Visions brought a separate progression path tied to a legendary cloak.', 'Ny’alotha introduced 12 raid encounters.'],
      locations: placeLinks(['Uldum', '/midnight/kalimdor/uldum/'], ['Vale of Eternal Blossoms', '/midnight/pandaria/vale-of-eternal-blossoms/']),
      instances: instances(['Ny’alotha, the Waking City', 'nyalotha-the-waking-city']),
      characters: characters(['N’Zoth', 'nzoth-the-corruptor']),
      stats: stats({ 'New raids': 1, 'Raid encounters': 12 }),
    }),
  ],
  shadowlands: [
    patch('9.1', {
      summary: 'The Jailer pulled Korthia into the Maw as the covenants sought to bring their forces together. The Sanctum of Domination followed Sylvanas into Torghast, while the brokers opened Tazavesh as a separate five-player mega-dungeon.',
      highlights: ['Korthia introduced the Archivists’ Codex and Death’s Advance.', 'Sanctum of Domination introduced 10 raid encounters.'],
      locations: placeLinks(['Korthia', '/shadowlands/shadowlands/korthia/'], ['The Maw', '/shadowlands/shadowlands/the-maw/']),
      instances: instances(['Sanctum of Domination', 'sanctum-of-domination']),
      characters: characters(['Sylvanas Windrunner', 'sylvanas-windrunner-sanctum-of-domination']),
      stats: stats({ 'New zones': 1, 'New raids': 1, 'New dungeons': 1, 'Raid encounters': 10 }),
    }),
    patch('9.2', {
      summary: 'The final Shadowlands story led to Zereth Mortis, where players worked with the Enlightened to uncover the First Ones’ workshop. The raid pushed through the Sepulcher to confront the Jailer.',
      highlights: ['Zereth Mortis introduced exploration, the Cypher of the First Ones and companion crafting.', 'Sepulcher of the First Ones introduced 11 raid encounters.'],
      locations: placeLinks(['Zereth Mortis', '/shadowlands/shadowlands/zereth-mortis/']),
      instances: instances(['Sepulcher of the First Ones', 'sepulcher-of-the-first-ones']),
      characters: characters(['The Jailer', 'the-jailer']),
      stats: stats({ 'New zones': 1, 'New raids': 1, 'Raid encounters': 11 }),
    }),
  ],
  dragonflight: [
    patch('10.1', {
      summary: 'The search for the remaining Incarnates opened a passage into Zaralek Cavern. Players joined the niffen of Loamm and followed Scalecommander Sarkareth into Aberrus, Neltharion’s hidden laboratory.',
      highlights: ['Zaralek Cavern opened beneath the Dragon Isles.', 'Aberrus introduced nine raid encounters, and the unified gear-upgrade system arrived.'],
      locations: placeLinks(['Zaralek Cavern', '/dragonflight/dragon-isles/zaralek-cavern/']),
      instances: instances(['Aberrus, the Shadowed Crucible', 'aberrus-the-shadowed-crucible']),
      characters: characters(['Scalecommander Sarkareth', 'scalecommander-sarkareth']),
      stats: stats({ 'New zones': 1, 'New raids': 1, 'Raid encounters': 9 }),
    }),
    patch('10.1.5', {
      name: 'Fractures in Time',
      year: 2023,
      summary: 'The Infinite dragonflight tried to alter Nozdormu’s fate. Dawn of the Infinite sent players through altered timelines, Time Rifts brought those timelines into Thaldraszus, and the Evoker gained its Augmentation specialization.',
      highlights: ['Dawn of the Infinite opened as a single Mythic mega-dungeon.', 'The dungeon introduced eight distinct encounters, including the faction-dependent Time-Lost Battlefield.'],
      locations: placeLinks(['Thaldraszus', '/dragonflight/dragon-isles/thaldraszus/']),
      instances: instances(['Dawn of the Infinite', 'dawn-of-the-infinite']),
      stats: stats({ 'New dungeons': 1, 'Dungeon encounters': 8 }),
    }),
    patch('10.2', {
      summary: 'The Emerald Dream opened around Amirdrassil as Fyrakk sought to claim the new World Tree. The outdoor campaign brought players into the defence of the Dream, and the raid led through the tree’s guardians to Fyrakk himself.',
      highlights: ['The Emerald Dream brought a new zone and the Superbloom public event.', 'Amirdrassil, the Dream’s Hope introduced nine raid encounters.'],
      locations: placeLinks(['Emerald Dream', '/dragonflight/emerald-dream-echo/emerald-dream/'], ['Amirdrassil', '/dragonflight/dragon-isles/amirdrassil/']),
      instances: instances(['Amirdrassil, the Dream’s Hope', 'amirdrassil-the-dreams-hope']),
      characters: characters(['Fyrakk the Blazing', 'fyrakk-the-blazing']),
      stats: stats({ 'New zones': 1, 'New raids': 1, 'Raid encounters': 9 }),
    }),
  ],
  'the-war-within': [
    patch('11.0.7', {
      name: 'Siren Isle',
      year: 2024,
      date: '2024-12-17',
      summary: 'Sailors opened the way to Siren Isle, where players could challenge its storm, uncover Cyrce’s Circlet and collect pieces of a long-lost storm crow mount. A separate epilogue followed the Kirin Tor after Dalaran’s destruction.',
      highlights: ['Siren Isle introduced three event bosses.', 'Cyrce’s Circlet gained upgrade options tied to island activities.'],
      locations: placeLinks(['Siren Isle', '/the-war-within/khaz-algar/siren-isle/']),
      stats: stats({ 'New zones': 1, 'Island event bosses': 3 }),
    }),
    patch('11.1', {
      name: 'Undermine(d)',
      date: '2025-02-25',
      summary: 'The campaign moved into Undermine, where goblin cartels were vying to control the city under Gallywix. Players could learn to drift through the streets, stop a sabotage operation in the Ringing Deeps and lead the raid into the Gallagio.',
      highlights: ['Operation: Floodgate introduced four dungeon encounters.', 'Liberation of Undermine introduced eight raid encounters and opened with Season 2.', 'Excavation Site 9 and Sidestreet Sluice added two delves.'],
      locations: placeLinks(['Undermine', '/the-war-within/khaz-algar/undermine/'], ['The Ringing Deeps', '/the-war-within/khaz-algar/the-ringing-deeps/']),
      instances: instances(['Operation: Floodgate', 'operation-floodgate'], ['Liberation of Undermine', 'liberation-of-undermine']),
      characters: characters(['Chrome King Gallywix', 'chrome-king-gallywix']),
      stats: stats({ 'New zones': 1, 'New raids': 1, 'New dungeons': 1, 'Raid encounters': 8, 'Dungeon encounters': 4, 'New delves': 2 }),
    }),
    patch('11.2', {
      date: '2025-08-05',
      summary: 'The War Within campaign took players to K’aresh, the shattered homeworld of the ethereals. Phase Diving revealed a parallel view of the zone, while players worked to restore life in its eco-domes and confronted Dimensius in Manaforge Omega.',
      highlights: ['Eco-Dome Al’dani introduced three dungeon encounters.', 'Manaforge Omega introduced eight raid encounters.', 'The Archival Assault opened as a new delve.'],
      locations: placeLinks(['K’aresh', '/the-war-within/karesh/'], ['Tazavesh, the Veiled Market', '/midnight/karesh/tazavesh-the-veiled-market/'], ['Dornogal', '/the-war-within/khaz-algar/isle-of-dorn/dornogal/']),
      instances: instances(['Eco-Dome Al’dani', 'eco-dome-aldani'], ['Manaforge Omega', 'manaforge-omega']),
      characters: characters(['Dimensius the All-Devouring', 'dimensius-the-all-devouring']),
      stats: stats({ 'New zones': 1, 'New raids': 1, 'New dungeons': 1, 'Raid encounters': 8, 'Dungeon encounters': 3, 'New delves': 1 }),
    }),
  ],
  midnight: [
    patch('12.0.5', {
      name: 'Void Assaults and Ritual Sites',
      year: 2026,
      date: '2026-04-21',
      summary: 'The conflict with the Void reached Eversong Woods and Zul’Aman through escalating outdoor assaults. The update also introduced Ritual Sites, where players disrupted enemy operations, and Voidforge progression for Season 1 gear.',
      highlights: ['Void Strikes and Void Incursions followed a weekly rotation between Eversong Woods and Zul’Aman.', 'Ritual Sites introduced additional challenges, and Decor Duels gave housing decorators a group activity.'],
      locations: placeLinks(['Eversong Woods', '/midnight/quelthalas/eversong-woods/'], ['Zul’Aman', '/midnight/quelthalas/zulaman/']),
      stats: stats({ 'New assault types': 2 }),
    }),
    patch('12.0.7', {
      name: 'Revelations',
      year: 2026,
      date: '2026-06-16',
      summary: 'The search for the leaders of the Void assaults led from Voidstorm to the worlds of Val and Naigtal. In Harandar, the Sporefall raid pitted players against Rotmire, while the Omnium Folio opened a new way to imbue runes.',
      highlights: ['A portal alternated between Val and Naigtal, each with its own outdoor activities.', 'Sporefall introduced a single raid encounter against Rotmire.'],
      locations: placeLinks(['Val', '/midnight/predacea/val/'], ['Harandar', '/midnight/quelthalas/harandar/']),
      instances: instances(['Sporefall', 'sporefall']),
      characters: characters(['Rotmire', 'rotmire']),
      stats: stats({ 'New outdoor areas': 2, 'New raids': 1, 'Raid encounters': 1 }),
    }),
    patch('12.1', {
      name: 'Curse of Ula’tek',
      year: 2026,
      date: '2026-08-11',
      summary: 'The Midnight campaign followed Zul’jarra and Zul’jan to the Coiled Isle, where a long-sealed power endangered the Amani. The Altar of Fangs dungeon, the Venomous Abyss raid and three delves took players further into the island.',
      highlights: ['The Coiled Isle opened as a new outdoor zone off Zul’Aman.', 'The Altar of Fangs introduced three dungeon encounters, with eight more encounters in the Venomous Abyss raid.', 'Three delves included the Venomfall Deeps Nemesis delve.'],
      locations: placeLinks(['The Coiled Isle', '/midnight/quelthalas/the-coiled-isle/'], ['Zul’Aman', '/midnight/quelthalas/zulaman/']),
      instances: instances(['Altar of Fangs', 'altar-of-fangs'], ['The Venomous Abyss', 'the-venomous-abyss']),
      characters: characters(['Lady Liadrin', 'lady-liadrin']),
      stats: stats({ 'New zones': 1, 'New raids': 1, 'New dungeons': 1, 'Raid encounters': 8, 'Dungeon encounters': 3, 'New delves': 3 }),
    }),
    patch('12.1.5', {
      name: 'The Unbinding of Kith’ix',
      year: 2026,
      date: '2026-10-13',
      summary: 'The campaign returned to Quel’Thalas and Zul’Aman as the lifting of Ula’tek’s curse freed Kith’ix. Liadrin helped players confront him beneath the Venomous Abyss, and Valeera accompanied them through the sprawling Labyrinth of Kindo’jan.',
      highlights: ['The Unbinding of Kith’ix introduced a single raid encounter.', 'Labyrinth of Kindo’jan introduced nine chambers in the first Labyrinth.', 'Aqir Invasions brought outdoor events to Eversong Woods and Zul’Aman.'],
      locations: placeLinks(['Eversong Woods', '/midnight/quelthalas/eversong-woods/'], ['Zul’Aman', '/midnight/quelthalas/zulaman/']),
      instances: instances(['The Unbinding of Kith’ix', 'the-unbinding-of-kithix']),
      characters: characters(['Lady Liadrin', 'lady-liadrin']),
      stats: stats({ 'New raids': 1, 'Raid encounters': 1, 'New labyrinths': 1, 'Labyrinth chambers': 9 }),
    }),
    patch('12.1.7', {
      name: 'Echoes of the Worldcore',
      year: 2026,
      date: '2026-12-01',
      summary: 'The Midnight story returned to Dornogal after Xal’atath breached the Worldcore. Arator and the Earthen searched for a path through the damaged Coreway, while Talebound and a new set of Lorewalking stories revisited other corners of Azeroth.',
      highlights: ['Talebound introduced four replayable adventures.', 'Lorewalking added stories about Jaina, Thrall, the titans and Tyr.'],
      locations: placeLinks(['Dornogal', '/the-war-within/khaz-algar/isle-of-dorn/dornogal/']),
      characters: characters(['Jaina Proudmoore', 'jaina-proudmoore']),
      stats: stats({ 'New Talebound stories': 4, 'New Lorewalking stories': 4 }),
    }),
  ],
};
