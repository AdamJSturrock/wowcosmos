import { art, tourArt, link, objective } from './fields.js';

const midnightEversong = '/midnight/quelthalas/eversong-woods/';
const silvermoon = midnightEversong + 'silvermoon-city/';
const zulAman = '/midnight/quelthalas/zulaman/';
const harandar = '/midnight/quelthalas/harandar/';
const voidstorm = '/midnight/predacea/';
const khazAlgar = '/the-war-within/khaz-algar/';
const dragonIsles = '/dragonflight/dragon-isles/';
const northrend = '/wrath-of-the-lich-king/northrend/';
const stormPeaks = northrend + 'the-storm-peaks/';
const icecrown = northrend + 'icecrown/';
const zoneMap = (label, region, slug) => link(label, region + slug + '/');
const waypoint = (label, map, x, y) => ({ label, command: `/way #${map} ${x} ${y} ${label}` });
const landmarks = (map, entries) => entries.map(([label, x, y, submap]) => waypoint(label, submap ?? map, x, y));

export const explorationAndQuestAchievements = [
  {
    id: 61854,
    slug: 'the-midnight-explorer',
    name: 'The Midnight Explorer',
    description: 'Reveal 42 landmarks across Eversong Woods, Zul’Aman, Harandar and Voidstorm.',
    categoryId: 'exploration',
    expansion: 'Midnight',
    location: 'Quel’Thalas, Harandar and Voidstorm',
    points: 10,
    icon: art('lore-eversong'),
    featured: true,
    objectives: ['Explore Eversong Woods.', 'Explore Zul’Aman.', 'Explore Harandar.', 'Explore Voidstorm.'],
    requirements: [
      { label: 'Access', value: 'Reach each zone through the Midnight campaign. Voidstorm follows the Zul’Aman, Harandar and Arator story branches.' },
      { label: 'Progress', value: 'Warband-wide. Each zone counts when its individual Explore achievement is complete.' },
    ],
    guide: [
      'Start in Eversong Woods and add any zone you have reached. Track the individual Explore achievement for that zone to see which landmarks are missing. The waypoints below can be used with TomTom.',
    ],
    walkthrough: [
      {
        title: 'Eversong Woods',
        objective: 'Explore Eversong Woods.',
        steps: [
          'Start in Silvermoon City. Fly northwest to Sunstrider Isle, then turn inland for Brightwing Estate and Fairbreeze Village.',
          'Continue south through Goldenmist Village, Tranquillien and Suncrown Village. Sweep back from Windrunner Spire on the coast to Amani Pass at the southeast edge.',
        ],
        tip: 'Silvermoon City uses its own map. Enter the city and check the Silvermoon criterion before leaving.',
        links: [link('Eversong Woods map', midnightEversong), link('Silvermoon City map', silvermoon)],
        waypoints: landmarks(2395, [
          ['Silvermoon City', 45.7, 83.8, 2393], ['Sunstrider Isle', 42.9, 21.0],
          ['Brightwing Estate', 63.0, 34.3], ['Fairbreeze Village', 46.6, 43.3],
          ['Goldenmist Village', 39.4, 57.1], ['Tranquillien', 48.5, 63.4],
          ['Suncrown Village', 52.4, 61.9], ['Windrunner Spire', 36.8, 79.8],
          ['Amani Pass', 54.0, 81.2],
        ]),
      },
      {
        title: 'Zul’Aman',
        objective: 'Explore Zul’Aman.',
        steps: [
          'Start with Atal’Aman, then sweep the northern arc through the Temple of Halazzi, Witherbark Bluffs and the Temple of Jan’alai.',
          'Cross Maisara Deeps and the Strait of Hexx’alor before heading to Amani’Zar Village. Finish the southern loop at the Temple of Akil’zon, Den of Nalorakk and Broken Throne.',
        ],
        tip: 'Atal’Aman has its own map layer. Use the outdoor achievement tracker to confirm credit at each temple or den.',
        links: [link('Zul’Aman map', zulAman)],
        waypoints: landmarks(2437, [
          ['Atal’Aman', 25.7, 47.3, 2536], ['Temple of Halazzi', 30.9, 31.6],
          ['Witherbark Bluffs', 38.1, 27.8], ['Temple of Jan’alai', 49.6, 24.6],
          ['Maisara Deeps', 42.4, 44.2], ['Strait of Hexx’alor', 53.3, 54.1],
          ['Amani’Zar Village', 45.6, 63.2], ['Temple of Akil’zon', 50.2, 76.4],
          ['Den of Nalorakk', 31.1, 82.3], ['Broken Throne', 28.5, 78.1],
        ]),
      },
      {
        title: 'Harandar',
        objective: 'Explore Harandar.',
        steps: [
          'Start at The Den. Make the western loop through the Den of Echoes, Har’mara, Har’alnor, the Blinding Bloom and Fungara Village.',
          'Cross Gloom Mire to the Rift of Aln and the Grudge Pit. Turn north through Har’athir, the Vale of Mists, Har’kuai and Blooming Lattice.',
        ],
        tip: 'Harandar has several levels of terrain. If the Vale of Mists stays unchecked, descend and circle along the floor. Check The Den and the Den of Echoes separately.',
        links: [link('Harandar map', harandar)],
        waypoints: landmarks(2413, [
          ['The Den', 51.1, 50.8], ['The Den of Echoes', 37.3, 46.9],
          ['Har’mara', 36.5, 25.6], ['Har’alnor', 32.5, 65.9],
          ['The Blinding Bloom', 32.9, 76.3], ['Fungara Village', 43.8, 64.3],
          ['Gloom Mire', 51.3, 67.8], ['The Rift of Aln', 61.6, 58.9],
          ['The Grudge Pit', 70.6, 65.3], ['Har’athir', 69.9, 52],
          ['Vale of Mists', 61.8, 50.5], ['Har’kuai', 66.4, 26.9],
          ['Blooming Lattice', 55, 29.7],
        ]),
      },
      {
        title: 'Voidstorm',
        objective: 'Explore Voidstorm.',
        steps: [
          'Begin at The Ingress and sweep the west through Nexus-Point Antius, Shadowguard Point and Stormarion Citadel.',
          'Follow the southern edge to Nexus-Point Mid’Ar. From Slayer’s Rise, visit Howling Ridge and Obscurion Citadel, then finish at Nexus-Point Xenas and the Voidspire.',
        ],
        tip: 'Slayer’s Rise uses a separate map layer. Cross into it and verify the discovery before flying back toward Howling Ridge.',
        links: [link('Voidstorm map', voidstorm), link('The Voidspire raid entrance', '/atlas/retail/the-voidspire/')],
        waypoints: landmarks(2405, [
          ['The Ingress', 36.9, 58.9], ['Nexus-Point Antius', 29.6, 53.6],
          ['Shadowguard Point', 37.8, 47.1], ['Stormarion Citadel', 26.5, 67.1],
          ['Nexus-Point Mid’Ar', 39.8, 83.3], ['Slayer’s Rise', 47.3, 72.1, 2444],
          ['Howling Ridge', 51.2, 69.2], ['Obscurion Citadel', 55.7, 77],
          ['Nexus-Point Xenas', 64, 61.8], ['The Voidspire', 51.4, 56.1],
        ]),
      },
    ],
    links: [
      link('Eversong Woods map', midnightEversong),
      link('Zul’Aman map', zulAman),
      link('Harandar map', harandar),
      link('Voidstorm map', voidstorm),
      link('Midnight campaign guide', '/guides/retail/midnight/'),
    ],
    relatedIds: [62191, 63254, 40790],
  },
  {
    id: 40790,
    slug: 'khaz-algar-explorer',
    name: 'Khaz Algar Explorer',
    description: 'Fill in the maps of the Isle of Dorn and the three launch zones beneath it.',
    categoryId: 'exploration',
    expansion: 'The War Within',
    location: 'Khaz Algar',
    points: 25,
    icon: tourArt('beledar'),
    objectives: ['Explore the Isle of Dorn.', 'Explore the Ringing Deeps.', 'Explore Hallowfall.', 'Explore Azj-Kahet.'],
    requirements: [
      { label: 'Access', value: 'Unlock the launch zones through The War Within campaign or use their unlocked travel routes.' },
      { label: 'Scope', value: 'The four launch zones. Undermine and the Siren Isle have separate exploration goals.' },
    ],
    guide: [
      'Use the campaign route for your first pass. On the return trip, track one Explore achievement at a time and follow the terrain between uncredited landmarks.',
    ],
    walkthrough: [
      {
        title: 'Isle of Dorn',
        objective: 'Explore the Isle of Dorn.',
        steps: [
          'Start at Dornogal and pick a direction around the coast. Use Tranquil Strand and Freywold Village as the west and south stops, then sweep back through Rambleshire and the eastern hills.',
          'Turn in toward the middle once the coast is clear. Drop to the level of settlements and coves if a map label has appeared ahead of the achievement credit.',
        ],
        links: [zoneMap('Isle of Dorn map', khazAlgar, 'isle-of-dorn')],
      },
      {
        title: 'The Ringing Deeps',
        objective: 'Explore the Ringing Deeps.',
        steps: [
          'Take the Coreway from Dornogal to reach the Ringing Deeps. Start from Gundargaz and work through the tunnels and ledges around the main cavern.',
          'Sweep the southern branches toward Opportunity Point and Gutterville. Re-enter any unfinished side passage at ground level before leaving through the Hallowfall route.',
        ],
        links: [zoneMap('The Ringing Deeps map', khazAlgar, 'the-ringing-deeps')],
      },
      {
        title: 'Hallowfall',
        objective: 'Explore Hallowfall.',
        steps: [
          'Begin by Mereldar. Sweep the western ledges toward the Priory of the Sacred Flame, then cross through Lorel’s Crossing toward the eastern farms and cliffs.',
          'Recheck the high plateaus and the shoreline on separate passes. Use the zone achievement list to pick out the site still missing.',
        ],
        links: [zoneMap('Hallowfall map', khazAlgar, 'hallowfall')],
      },
      {
        title: 'Azj-Kahet',
        objective: 'Explore Azj-Kahet.',
        steps: [
          'Use the Weaver’s Lair as a base. Fly between the northern ridges and southern camps, then descend to the passages around the City of Threads.',
          'Check which landmark remains open before leaving the city. Fly at street or tunnel height if crossing above the city has left it uncredited.',
        ],
        links: [zoneMap('Azj-Kahet map', khazAlgar, 'azj-kahet')],
      },
    ],
    links: [
      link('Khaz Algar map', khazAlgar),
      link('Dornogal map', khazAlgar + 'isle-of-dorn/dornogal/'),
    ],
    relatedIds: [20596, 61854, 16761],
  },
  {
    id: 16761,
    slug: 'dragon-isles-explorer',
    name: 'Dragon Isles Explorer',
    description: 'Uncover the Dragon Isles’ four original zones, from the Waking Shores to Thaldraszus.',
    categoryId: 'exploration',
    expansion: 'Dragonflight',
    location: 'Dragon Isles',
    points: 25,
    icon: tourArt('waking-shores'),
    objectives: ['Explore the Waking Shores.', 'Explore Ohn’ahran Plains.', 'Explore the Azure Span.', 'Explore Thaldraszus.'],
    requirements: [
      { label: 'Scope', value: 'The four launch zones. The Forbidden Reach, Zaralek Cavern and Emerald Dream are separate.' },
    ],
    guide: [
      'Follow the launch-zone circuit south from the Waking Shores, then finish in Thaldraszus. If you are already in Valdrakken, finish Thaldraszus there before heading out along the same route in reverse.',
    ],
    walkthrough: [
      {
        title: 'The Waking Shores',
        objective: 'Explore the Waking Shores.',
        steps: [
          'Follow the coast from the embassy toward the northern shoreline, then cross west toward the Obsidian Citadel and its surrounding slopes.',
          'Return through the Ruby Life Pools and the river valleys. Fly close to the pools and terraces before moving on to the plains.',
        ],
        links: [zoneMap('The Waking Shores map', dragonIsles, 'the-waking-shores')],
      },
      {
        title: 'Ohn’ahran Plains',
        objective: 'Explore Ohn’ahran Plains.',
        steps: [
          'Use Maruukai as your midpoint. Sweep the western plains and the Emerald Gardens, then cross to the eastern cliffs and Rusza’thar Reach.',
          'Follow the southern river toward the Azure Span. Sweep down to the riverbed if a crossing remains unchecked.',
        ],
        links: [zoneMap('Ohn’ahran Plains map', dragonIsles, 'ohnahran-plains')],
      },
      {
        title: 'The Azure Span',
        objective: 'Explore the Azure Span.',
        steps: [
          'Start around Camp Antonidas. Trace the western forest and coast toward Iskaara before crossing the central woods.',
          'Take a separate pass over the eastern snowfields and mountain valleys around Vakthros and the Azure Archives.',
        ],
        links: [zoneMap('The Azure Span map', dragonIsles, 'the-azure-span')],
      },
      {
        title: 'Thaldraszus',
        objective: 'Explore Thaldraszus.',
        steps: [
          'Leave from Valdrakken and descend through the levelling areas around the Temporal Conflux before following the eastern ridges north.',
          'Visit the seat of Tyrhold and the valleys around Algeth’ar Academy. Return through any missing named site at ground level.',
        ],
        links: [zoneMap('Thaldraszus map', dragonIsles, 'thaldraszus')],
      },
    ],
    links: [link('Dragon Isles map', dragonIsles), link('Valdrakken map', dragonIsles + 'thaldraszus/valdrakken/')],
    relatedIds: [40790, 61854, 19349],
  },
  {
    id: 45,
    slug: 'northrend-explorer',
    name: 'Northrend Explorer',
    description: 'Discover nine Northrend zones and earn the Tabard of the Explorer.',
    categoryId: 'exploration',
    expansion: 'Wrath of the Lich King',
    location: 'Northrend',
    points: 25,
    icon: art('adventure-northrend'),
    objectives: [
      'Explore Borean Tundra.', 'Explore Howling Fjord.', 'Explore Dragonblight.', 'Explore Grizzly Hills.',
      'Explore Zul’Drak.', 'Explore Sholazar Basin.', 'Explore Crystalsong Forest.',
      'Explore the Storm Peaks.', 'Explore Icecrown.',
    ],
    reward: 'Tabard of the Explorer',
    requirements: [
      { label: 'Travel', value: 'A flying mount makes the cliff and plateau discoveries much easier.' },
      { label: 'Scope', value: 'Nine world zones. Wintergrasp is outside the achievement.' },
    ],
    guide: [
      'Use old Northrend Dalaran for central repairs and travel. Start from whichever end of the continent your faction route reaches first and follow the regional loops below.',
    ],
    walkthrough: [
      {
        title: 'West coast and Sholazar Basin',
        steps: [
          'Sweep Borean Tundra from Valiance Keep or Warsong Hold. Make a separate pass out to Coldarra, then finish the shore near the Temple City of En’kilah.',
          'Head north to Sholazar. Clear the pillars and river at low altitude, then climb to the Makers’ Overlook above the eastern rim.',
        ],
        links: [zoneMap('Borean Tundra map', northrend, 'borean-tundra'), zoneMap('Sholazar Basin map', northrend, 'sholazar-basin')],
      },
      {
        title: 'The southeast and eastern hills',
        steps: [
          'In Howling Fjord, follow the fjord floor, upper cliffs and offshore islands separately. Visit southern Kamagua and Scalawag Point before leaving.',
          'Cross Grizzly Hills from the outer camps toward Grizzlemaw, then move into Zul’Drak. Follow the terraces and altars up toward Gundrak.',
        ],
        links: [
          zoneMap('Howling Fjord map', northrend, 'howling-fjord'),
          zoneMap('Grizzly Hills map', northrend, 'grizzly-hills'),
          zoneMap('Zul’Drak map', northrend, 'zuldrak'),
        ],
      },
      {
        title: 'Dragonblight and Crystalsong Forest',
        steps: [
          'Use Wyrmrest Temple as your centre for the Dragonshrines. Check the coastal strip and the Wrathgate approaches before leaving.',
          'In Crystalsong Forest, make a sweep below Dalaran. Pass through the small sites around the Azure Front and the Forlorn Woods.',
        ],
        links: [
          zoneMap('Dragonblight map', northrend, 'dragonblight'),
          zoneMap('Crystalsong Forest map', northrend, 'crystalsong-forest'),
        ],
      },
      {
        title: 'The Storm Peaks and Icecrown',
        steps: [
          'Enter the Storm Peaks from K3, then follow the mountain basins to the terrace near Ulduar. Descend to the terraces and settlements to trigger discovery.',
          'Sweep Icecrown from Argent Vanguard to the Shadow Vault and the western coast, then make a separate pass around Icecrown Citadel at the southern tip.',
        ],
        links: [link('The Storm Peaks map', stormPeaks), link('Icecrown map', icecrown)],
      },
    ],
    links: [link('Northrend map', northrend), link('Northrend Dalaran map', northrend + 'crystalsong-forest/dalaran-northrend/')],
    relatedIds: [46, 41, 12401],
  },
  {
    id: 46,
    slug: 'universal-explorer',
    name: 'Universal Explorer',
    description: 'Earn nine continent and expansion exploration achievements to unlock The Explorer title.',
    categoryId: 'exploration',
    points: 50,
    icon: art('adventure-eastern-kingdoms'),
    objectives: [
      'Eastern Kingdoms Explorer', 'Kalimdor Explorer', 'Outland Explorer',
      objective('Northrend Explorer', 45), 'Cataclysm Explorer', 'Pandaria Explorer',
      'Draenor Explorer', 'Broken Isles Explorer', 'Battle for Azeroth Explorer',
    ],
    reward: 'The Explorer title',
    requirements: [
      { label: 'Progress', value: 'Warband-wide. Check the nine regional achievements before planning your trip.' },
      { label: 'Access', value: 'You will need a route to each expansion and flight for several high or offshore locations.' },
    ],
    guide: [
      'Open Universal Explorer and expand the region closest to completion. Track the first unchecked zone entry and finish that map before taking the next portal.',
    ],
    walkthrough: [
      {
        title: 'Eastern Kingdoms and Kalimdor',
        steps: [
          'Start on the continent where you already have more flight paths. Work coast to coast in clusters and include small islands and faction starting areas listed by the achievement.',
          'If a site is phased by a newer story, look for Zidormi on the zone map before going back over the same ground.',
        ],
      },
      {
        title: 'Outland through Broken Isles',
        steps: [
          'Use one hub per expansion and install the flight points you pass. Keep the zone’s Explore achievement tracked to distinguish required subzones from blank spaces with no criterion.',
          'In Outland, include the elevated or offshore locations such as Skettis and Netherwing Ledge. In Northrend, use the nine-zone circuit from the linked guide below.',
        ],
        links: [link('Northrend Explorer walkthrough', '/wow-achievements/northrend-explorer/')],
      },
      {
        title: 'Kul Tiras and Zandalar',
        steps: [
          'Start in your faction’s Battle for Azeroth hub, then use unlocked transport or a character with access to the other continent to finish the remaining maps.',
          'Confirm Battle for Azeroth Explorer has ticked on Universal Explorer, then check the title picker on your character sheet.',
        ],
      },
    ],
    route: {
      title: 'The nine regional achievements',
      columns: ['Achievement', 'Where to start', 'Routing tip'],
      rows: [
        { name: 'Eastern Kingdoms Explorer', source: 'Stormwind or Undercity', notes: 'Sweep adjacent zones in batches. Check phased areas in the era that matches the missing criterion.', link: link('Eastern Kingdoms map', '/midnight/eastern-kingdoms/') },
        { name: 'Kalimdor Explorer', source: 'Orgrimmar or your available Kalimdor transport', notes: 'Inspect coastal areas and faction starting islands before leaving the continent.', link: link('Kalimdor map', '/midnight/kalimdor/') },
        { name: 'Outland Explorer', source: 'Shattrath City', notes: 'Finish Terokkar, Shadowmoon Valley and the high plateaus with a flying mount.', link: link('Outland map', '/burning-crusade/outland/') },
        { name: 'Northrend Explorer', source: 'Borean Tundra or Howling Fjord', notes: 'Work around the coast, then use Northrend Dalaran for the inland and mountain zones.', link: link('Northrend Explorer guide', '/wow-achievements/northrend-explorer/') },
        { name: 'Cataclysm Explorer', source: 'Capital-city Cataclysm travel hub', notes: 'Treat Vashj’ir, Deepholm and the surface routes as separate trips.', link: link('Cataclysm Atlas', '/cataclysm/') },
        { name: 'Pandaria Explorer', source: 'Jade Forest or the Vale of Eternal Blossoms', notes: 'Sweep the spine of the continent, then the west and south coasts.', link: link('Pandaria map', '/mists-of-pandaria/pandaria/') },
        { name: 'Draenor Explorer', source: 'Your faction’s garrison', notes: 'Visit the coasts early while you have your flight paths nearby.', link: link('Draenor map', '/warlords-of-draenor/draenor/') },
        { name: 'Broken Isles Explorer', source: 'Broken Isles Dalaran', notes: 'Use the launch-zone achievement checklist before travelling to later Legion areas.', link: link('Broken Isles map', '/legion/broken-isles/') },
        { name: 'Battle for Azeroth Explorer', source: 'Boralus or Dazar’alor', notes: 'Finish both Kul Tiras and Zandalar. Unlock transport to the other shore if you cannot reach a zone.', link: link('Battle for Azeroth Atlas', '/battle-for-azeroth/') },
      ],
    },
    links: [link('Expansion maps', '/expansions/')],
    relatedIds: [45, 7520, 61854],
  },
  {
    id: 62191,
    slug: 'call-of-the-light',
    name: 'Call of the Light',
    description: 'Complete The Light’s Summons, the opening Midnight campaign chapter on Quel’Danas.',
    categoryId: 'quests',
    expansion: 'Midnight',
    location: 'Silvermoon City and the Isle of Quel’Danas',
    points: 10,
    icon: tourArt('raid-march-queldanas-sunwell'),
    objectives: [
      'Begin Midnight and travel to Quel’Danas.',
      'Complete the Sunwell defence quests in The Light’s Summons.',
      'Finish Light’s Last Stand.',
    ],
    requirements: [
      { label: 'Start', value: 'The introductory Midnight campaign at level 80.' },
      { label: 'Travel', value: 'Speak to the Image of Lady Liadrin to enter the campaign phase on Quel’Danas.' },
    ],
    guide: [
      'Play through the campaign introduction on the character you want to use. Follow the campaign shield through the phased version of Quel’Danas.',
    ],
    walkthrough: [
      {
        title: 'Reach the Sunwell',
        objective: 'Begin Midnight and travel to Quel’Danas.',
        steps: [
          'Accept Midnight when offered. Follow its handoff in Silvermoon to the Image of Lady Liadrin and take A Voice from the Light.',
          'Use Liadrin’s dialogue to reach the Sunwell Ramparts, then follow Last Bastion of the Light to the next group of defenders.',
        ],
        links: [link('A Voice from the Light on the Atlas', silvermoon + '?quest=88719')],
      },
      {
        title: 'Finish the required defence quests',
        objective: 'Complete the Sunwell defence quests in The Light’s Summons.',
        steps: [
          'At the first split, pick up Champions of Quel’Danas, My Son and Where Heroes Hold. Finish and turn in each branch so the campaign advances.',
          'Turn in The Hour of Need and A Safe Path, then complete Luminous Wings and push through The Gate.',
          'Finish Severing the Void and Voidborn Banishing together. At the next handoff, complete Ethereal Eradication and Light’s Arsenal before Wrath Unleashed.',
        ],
        tip: 'A missing handoff often means a parallel quest is still active or ready to turn in at the last camp. Check your campaign log and minimap before backtracking to Silvermoon.',
      },
      {
        title: 'Finish Light’s Last Stand',
        objective: 'Finish Light’s Last Stand.',
        steps: [
          'Turn in Broken Sun, take Light’s Last Stand from Lady Liadrin, and follow the defence scenario through its ending.',
          'Turn in Light’s Last Stand and check Call of the Light in Achievements. Continue following the campaign shield to begin the next chapter in Eversong Woods.',
        ],
      },
    ],
    links: [
      link('Silvermoon City map', silvermoon),
      link('Eversong Woods map', midnightEversong),
      link('Midnight campaign guide', '/guides/retail/midnight/'),
    ],
    relatedIds: [61854, 20596],
  },
  {
    id: 7520,
    slug: 'the-loremaster',
    name: 'The Loremaster',
    description: 'Complete ten regional quest achievements from the original continents through Shadowlands.',
    categoryId: 'quests',
    points: 10,
    icon: art('adventure-kalimdor'),
    objectives: [
      'Loremaster of Eastern Kingdoms', 'Loremaster of Kalimdor', 'Loremaster of Outland',
      objective('Loremaster of Northrend', 41), 'Loremaster of Cataclysm', 'Loremaster of Pandaria',
      'Loremaster of Draenor', 'Loremaster of Legion', 'The Battle for Azeroth Loremaster criteria for your faction',
      'Loremaster of Shadowlands',
    ],
    reward: 'Loremaster title and Loremaster’s Colors tabard',
    requirements: [
      { label: 'Scope', value: 'The parent achievement ends at Shadowlands. Later Loremaster achievements can be earned separately.' },
      { label: 'Progress', value: 'Regional completions can contribute across your Warband. Individual quest chains stay with the character doing them.' },
    ],
    guide: [
      'Open The Loremaster and expand its regional achievements. Pick one missing zone story and track its achievement. Turn on Low Level Quests in minimap tracking before entering legacy zones.',
    ],
    walkthrough: [
      {
        title: 'Eastern Kingdoms, Kalimdor and Cataclysm',
        steps: [
          'Start with your faction’s nearest incomplete zone. Take its hero’s call, warchief’s command or local breadcrumb and clear the first quest hub before travelling to the next story marker.',
          'When a city, camp or quest giver is missing, check whether your map is showing a later phase. Visit Zidormi where available and finish any active introductory quests for that zone.',
          'For Cataclysm, use the capital-city travel hub to reach each missing zone. Follow the zone’s opening chain before looking for later hubs in places such as Vashj’ir or Deepholm.',
        ],
        links: [
          link('Eastern Kingdoms map', '/midnight/eastern-kingdoms/'),
          link('Kalimdor map', '/midnight/kalimdor/'),
          link('Cataclysm Atlas', '/cataclysm/'),
        ],
      },
      {
        title: 'Outland and Northrend',
        steps: [
          'Start Outland at Honor Hold or Thrallmar. In Shattrath, use the appropriate Aldor or Scryer branch for any chapter that starts with your faction there.',
          'Open the named criterion if a camp runs out of quests. Some quests start from a drop or object, and a follow-up can send you to an instance. Finish the specific listed chain before clearing unrelated markers.',
          'Use the Northrend guide for faction starting camps, K3 in the Storm Peaks and the phased hubs in Icecrown.',
        ],
        links: [link('Outland map', '/burning-crusade/outland/'), link('Loremaster of Northrend guide', '/wow-achievements/loremaster-of-northrend/')],
      },
      {
        title: 'Pandaria, Draenor and the Broken Isles',
        steps: [
          'Take the campaign transport into Pandaria or Draenor if your character has never arrived there. Clear unfinished zone stories from the Jade Forest or from your faction’s landing and garrison in Draenor.',
          'For Legion, start in Broken Isles Dalaran and use the campaign’s zone selection or the zone’s first hub. Clear the zone stories listed under Loremaster of Legion.',
          'For a quest that asks you to weaken a target, put away your pet and reduce your damage. A kill can prevent the quest item from working.',
        ],
        links: [
          link('Pandaria map', '/mists-of-pandaria/pandaria/'),
          link('Draenor map', '/warlords-of-draenor/draenor/'),
          link('Broken Isles map', '/legion/broken-isles/'),
        ],
      },
      {
        title: 'Battle for Azeroth and Shadowlands',
        steps: [
          'Use a character of the appropriate faction for the Battle for Azeroth row shown in your panel. Start Alliance stories from Boralus and Horde stories from Dazar’alor.',
          'In Shadowlands, re-enter the original zone campaigns from Oribos if a chapter is missing. Follow the listed zone story instead of clearing every side quest.',
          'Return to the parent achievement after each regional completion. If a child shows credit but its parent row is still open, read the faction-specific criterion on the character that needs the credit.',
        ],
        links: [
          link('Kul Tiras map', '/battle-for-azeroth/kul-tiras/'),
          link('Zandalar map', '/battle-for-azeroth/zandalar/'),
          link('Shadowlands map', '/shadowlands/shadowlands/'),
        ],
      },
    ],
    links: [link('Quest help', '/quests/'), link('Quest chains', '/quests/#chains'), link('Expansion maps', '/expansions/')],
    relatedIds: [41, 20596, 46],
  },
  {
    id: 41,
    slug: 'loremaster-of-northrend',
    name: 'Loremaster of Northrend',
    description: 'Finish the principal stories in eight Northrend zones to complete one leg of The Loremaster.',
    categoryId: 'quests',
    expansion: 'Wrath of the Lich King',
    location: 'Northrend',
    points: 10,
    icon: art('adventure-northrend'),
    objectives: [
      'Nothing Boring About Borean', 'I’ve Toured the Fjord', 'Might of Dragonblight', 'Fo’ Grizzle My Shizzle',
      'The Empire of Zul’Drak', 'Into the Basin', 'The Summit of Storm Peaks', 'Icecrown: The Final Goal',
    ],
    requirements: [
      { label: 'Scope', value: 'Eight zone story achievements. Exploration is tracked separately.' },
      { label: 'Setup', value: 'Turn on Low Level Quests and use a character whose faction can access the current camp.' },
    ],
    guide: [
      'Take the faction route into Borean Tundra or Howling Fjord. Track the zone achievement that matches your current hub. When a chapter is missing, find its first quest and complete it on the character you started it with.',
    ],
    walkthrough: [
      {
        title: 'Borean Tundra and Howling Fjord',
        steps: [
          'In Borean Tundra start at Valiance Keep on Alliance or Warsong Hold on Horde. Follow the zone’s separate story branches around the coast and inland, then take the route to Coldarra for its listed chapter.',
          'For Howling Fjord start at Valgarde on Alliance or Vengeance Landing on Horde. Follow the camp handoffs up from the shore and check for available side branches in Kamagua and the upper fjord.',
        ],
        links: [zoneMap('Borean Tundra map', northrend, 'borean-tundra'), zoneMap('Howling Fjord map', northrend, 'howling-fjord')],
      },
      {
        title: 'Dragonblight, Grizzly Hills and Zul’Drak',
        steps: [
          'Follow the faction breadcrumbs into Dragonblight. Check the Wyrmrest Temple stories alongside the faction chapter in Wintergarde Keep or Agmar’s Hammer.',
          'In Grizzly Hills, work out of Amberpine Lodge or Conquest Hold and follow the chapter markers toward the hills and ruins. In Zul’Drak, follow the Argent footholds and altar storylines as you climb the terraces.',
          'If a chapter marker points to a phased or empty camp, return to the quest giver for the last completed chapter and check nearby turn-ins and dialogue options.',
        ],
        links: [
          zoneMap('Dragonblight map', northrend, 'dragonblight'),
          zoneMap('Grizzly Hills map', northrend, 'grizzly-hills'),
          zoneMap('Zul’Drak map', northrend, 'zuldrak'),
        ],
      },
      {
        title: 'Sholazar Basin and the Storm Peaks',
        steps: [
          'Start Sholazar from the Nesingwary Base Camp, then follow the chapter into the Frenzyheart and Oracles story. Finish the faction transition on the character that started it.',
          'In the Storm Peaks begin at K3. Take They Took Our Men! from Gretchen Fizzlespark to open the Brunnhildar and Sons of Hodir sequence, then check the other zone chapters separately.',
        ],
        links: [
          zoneMap('Sholazar Basin map', northrend, 'sholazar-basin'),
          link('They Took Our Men! on the Atlas', stormPeaks + '?quest=12843'),
        ],
        waypoints: [waypoint('Gretchen Fizzlespark, K3', 120, 41.2, 86.1)],
      },
      {
        title: 'Icecrown and the Shadow Vault',
        steps: [
          'Use Argent Vanguard and your faction gunship as the initial quest hubs. Take It’s All Fun and Games from Thassarian on Alliance or Koltira Deathweaver on Horde.',
          'Use the Eyesore Blaster on the Ocular above the vault and report to Baron Sliver. Follow the chain through The Shadow Vault to phase in the friendly quest givers.',
        ],
        links: [
          link('Alliance Shadow Vault starter', icecrown + '?quest=12887'),
          link('Horde Shadow Vault starter', icecrown + '?quest=12892'),
        ],
        waypoints: [
          waypoint('Thassarian, Alliance gunship route', 118, 61.5, 52.7),
          waypoint('Koltira Deathweaver, Horde gunship route', 118, 64.9, 47.5),
        ],
        tip: 'The gunship moves. Use the marker to find its route and look overhead for the ship.',
      },
    ],
    links: [link('Northrend map', northrend), link('The Loremaster meta', '/wow-achievements/the-loremaster/')],
    relatedIds: [7520, 45, 945],
  },
  {
    id: 20596,
    slug: 'loremaster-of-khaz-algar',
    name: 'Loremaster of Khaz Algar',
    description: 'Complete the launch campaign and Sojourner stories in all four Khaz Algar zones to unlock a transmog ensemble.',
    categoryId: 'quests',
    expansion: 'The War Within',
    location: 'Khaz Algar',
    points: 10,
    icon: tourArt('azj-kahet'),
    objectives: [
      'The Isle of Dorn', 'The Ringing Deeps', 'Hallowfall', 'Azj-Kahet',
      'Sojourner of Isle of Dorn', 'Sojourner of The Ringing Deeps', 'Sojourner of Hallowfall', 'Sojourner of Azj-Kahet',
    ],
    reward: 'Crimson Cartographer’s Orientation',
    requirements: [
      { label: 'Scope', value: 'One campaign achievement and one Sojourner achievement in each of the four launch zones.' },
      { label: 'Setup', value: 'Use a character with the local campaign complete for phased follow-ups, especially in Azj-Kahet.' },
    ],
    guide: [
      'Finish the campaign pass first. On your return trip, track each Sojourner achievement and work through the named unfinished stories. The reward appears as an ensemble in your appearances.',
    ],
    walkthrough: [
      {
        title: 'Isle of Dorn',
        steps: [
          'Start in Dornogal and follow the three campaign chapters through The First Blow. Check off the zone campaign before switching to the optional story list.',
          'Clear the side hubs around Freywold Village, Rambleshire and the island roads. For Hope, An Anomaly, speak to Hreka near Freywold Village and follow the chain through its final handoff.',
        ],
        links: [zoneMap('Isle of Dorn map', khazAlgar, 'isle-of-dorn'), link('Hope, An Anomaly on the Atlas', khazAlgar + 'isle-of-dorn/?quest=79703')],
        waypoints: [waypoint('Hreka, Hope, An Anomaly', 2248, 39.7, 78.9)],
      },
      {
        title: 'The Ringing Deeps',
        steps: [
          'Take the Coreway from Dornogal and follow the campaign through By Candlelight, Dark Revelations and Monster and Machine.',
          'Start the return sweep at Gundargaz. Pick up Dripsy Forgot Her Candle from Granny Scribbles for Kobold Story Time, then work through unresolved stories around the mines and the southern hubs.',
        ],
        links: [zoneMap('The Ringing Deeps map', khazAlgar, 'the-ringing-deeps')],
        tip: 'If Rampage at Nibelgaz Mine is missing, check whether you collected the Glittering Shard while doing the campaign quest Raging Rifts.',
      },
      {
        title: 'Hallowfall',
        steps: [
          'Finish The Guiding Star, Gathering Shadows and Hope in Solidarity. Start your Sojourner pass at Mereldar before following the marker chain out to the coast and farms.',
          'For The Last Mage of Hallowfall, start The Last Mage with General Steelstrike in Mereldar. Finish any missing phased chapters on the character that completed the Hallowfall campaign.',
        ],
        links: [zoneMap('Hallowfall map', khazAlgar, 'hallowfall')],
        waypoints: [waypoint('General Steelstrike, Mereldar', 2215, 41, 51)],
      },
      {
        title: 'Azj-Kahet',
        steps: [
          'Complete Friends in the Dark, Unraveling the Trapped and Plans Within Plans on the character you intend to quest on. The campaign opens access to later City of Threads quest phases.',
          'Start your Sojourner pass near the Weaver’s Lair, then follow missing stories to the surface camps, the City of Threads and Rak-Ush. If a quest giver is absent, check for the relevant city introduction or disguise on that character.',
        ],
        links: [zoneMap('Azj-Kahet map', khazAlgar, 'azj-kahet')],
      },
    ],
    links: [
      link('Khaz Algar map', khazAlgar),
      link('Dornogal map', khazAlgar + 'isle-of-dorn/dornogal/'),
      link('Khaz Algar Explorer', '/wow-achievements/khaz-algar-explorer/'),
    ],
    relatedIds: [40790, 7520, 62191],
  },
];
