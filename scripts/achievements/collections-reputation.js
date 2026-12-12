import { art, tourArt, link } from './fields.js';

export const collectionAndReputationAchievements = [
  {
    id: 2143,
    slug: 'leading-the-cavalry',
    name: 'Leading the Cavalry',
    description: 'Learn 50 mounts that a single character can summon and receive the Albino Drake.',
    categoryId: 'collections',
    points: 10,
    objectives: ['Learn 50 distinct mounts that are usable by the same character.'],
    reward: 'Albino Drake',
    requirements: [
      { label: 'Counted on', value: 'The mounts available to one character' },
      { label: 'Fastest start', value: 'Capital-city mount vendors' },
    ],
    guide: [
      'Start on the character with the highest achievement counter. Check that counter after learning the first mount from each source so you know the rest of that batch can help.',
    ],
    walkthrough: [
      {
        title: 'Buy the basic mounts in your capital',
        steps: [
          'Start with your racial stable. Human characters can buy horses from Katie Stokx in Stormwind’s Old Town. Orc characters can buy wolves from Ogunaro Wolfrunner in Orgrimmar’s Valley of Honor.',
          'After unlocking flying, buy basic gryphons from Tannec Stonebeak at Stormwind’s Gryphon Roost or wind riders from Drakma by the Orgrimmar flight master. Start with the cheapest missing colours.',
          'If you are already Exalted with another city of your faction, visit its racial vendor next. Characters of that race can buy their own stock without the reputation grind. Check that what they learn can also be summoned by the character you are using for the achievement.',
        ],
        links: [
          link('Stormwind map', '/midnight/eastern-kingdoms/elwynn-forest/stormwind-city/'),
          link('Orgrimmar map', '/midnight/kalimdor/durotar/orgrimmar/'),
        ],
      },
      {
        title: 'Fill the remaining slots with earned mounts',
        steps: [
          'Check your completed campaigns and Exalted factions for mounts you can already claim. Visit each relevant quartermaster once and learn the reins before leaving.',
          'For an extra mount with a predictable route, set Heroic dungeon difficulty and kill the Infinite Corruptor before the timer expires in the Culling of Stratholme.',
          'Open Leading the Cavalry again on your original counting character. At 50, check that character’s mail for the Albino Drake.',
        ],
        tip: 'The Mount Journal total includes mounts with faction or class restrictions. Use the achievement counter to decide which purchases are worth making.',
        links: [link('Bronze Drake route in Awake the Drakes', '/wow-achievements/awake-the-drakes/#route-bronze-drake')],
      },
    ],
    links: [link('Mount and item guides', '/items/')],
    relatedIds: [9713, 898, 12401],
  },
  {
    id: 9713,
    slug: 'awake-the-drakes',
    name: 'Awake the Drakes',
    description: 'Collect nine drakes from dungeons, raids and reputation vendors to unlock the Emerald Drake.',
    categoryId: 'collections',
    points: 5,
    icon: tourArt('boss-malygos'),
    featured: true,
    objectives: [
      'Azure Drake', 'Blue Drake', 'Bronze Drake', 'Black Drake', 'Twilight Drake',
      'Blazing Drake', 'Onyxian Drake', 'Red Drake', 'Purple Netherwing Drake',
    ],
    reward: 'Emerald Drake',
    requirements: [
      { label: 'Heroic dungeon', value: 'Culling of Stratholme, timed Infinite Corruptor' },
      { label: 'Raid attempts', value: 'Weekly per eligible character' },
      { label: 'Reputation', value: 'Exalted with Wyrmrest Accord and Netherwing' },
    ],
    guide: [
      'Start both reputation grinds and claim the timed Bronze Drake first. Keep the raid drops on a weekly circuit and skip any mount the achievement already credits.',
    ],
    route: {
      title: 'All nine drake sources',
      columns: ['Mount', 'Source', 'Difficulty and timing'],
      rows: [
        {
          name: 'Bronze Drake',
          source: 'Infinite Corruptor, The Culling of Stratholme',
          notes: 'Heroic dungeon. Kill the optional boss before the 25-minute timer expires.',
          link: link('Dungeon map', '/wrath-of-the-lich-king/kalimdor/caverns-of-time/culling-of-stratholme/'),
        },
        {
          name: 'Black Drake',
          source: 'Sartharion, The Obsidian Sanctum',
          notes: 'Normal, 10-player. Engage Sartharion with all three drakes alive and loot him after the kill.',
          link: link('Raid map', '/atlas/retail/the-obsidian-sanctum/'),
        },
        {
          name: 'Twilight Drake',
          source: 'Sartharion, The Obsidian Sanctum',
          notes: 'Normal, 25-player. The same three-drake condition applies. Set 25-player size before entering.',
          link: link('Raid map', '/atlas/retail/the-obsidian-sanctum/'),
        },
        {
          name: 'Blue Drake',
          source: 'Malygos, The Eye of Eternity',
          notes: 'Use Normal 10-player, which can also award the Azure Drake. Loot Alexstrasza’s Gift after the encounter.',
          link: link('Raid map', '/atlas/retail/the-eye-of-eternity/'),
        },
        {
          name: 'Azure Drake',
          source: 'Malygos, The Eye of Eternity',
          notes: 'Normal 10- or 25-player. Loot Alexstrasza’s Gift on a weekly clear.',
          link: link('Raid map', '/atlas/retail/the-eye-of-eternity/'),
        },
        {
          name: 'Onyxian Drake',
          source: 'Onyxia, Onyxia’s Lair',
          notes: 'Normal 10- or 25-player. Both sizes share the weekly lockout.',
          link: link('Raid map', '/atlas/retail/onyxias-lair/'),
        },
        {
          name: 'Blazing Drake',
          source: 'Madness of Deathwing, Dragon Soul',
          notes: 'Normal or Heroic. The two difficulties share a weekly lockout. Raid Finder does not award this mount.',
          link: link('Dragon Soul map', '/cataclysm/kalimdor/caverns-of-time/dragon-soul/'),
        },
        {
          name: 'Red Drake',
          source: 'Cielstrasza at the top of Wyrmrest Temple',
          notes: 'Purchase the reins at Exalted with Wyrmrest Accord.',
          link: link('Dragonblight map', '/wrath-of-the-lich-king/northrend/dragonblight/'),
        },
        {
          name: 'Purple Netherwing Drake',
          source: 'Malfas in Shattrath or Drake Dealer Hurlunk at Netherwing Ledge',
          notes: 'Reach Exalted with Netherwing. Choose Malfas for the quest reward or buy the purple reins from Hurlunk.',
          link: link('Netherwing walkthrough', '/wow-achievements/on-wings-of-nether/'),
        },
      ],
    },
    walkthrough: [
      {
        title: 'Collect the Bronze Drake before Mal’Ganis',
        steps: [
          'Use the Caverns of Time entrance and set dungeon difficulty to Heroic. Follow Arthas through the opening events. The 25-minute timer begins as the Scourge waves start.',
          'After the street gauntlet, follow the side passage to the Infinite Corruptor before starting the Mal’Ganis fight. Kill the Corruptor before the timer expires and learn the reins.',
        ],
        tip: 'Reaching or attacking the Corruptor leaves the timer running. Finish the kill in time.',
        links: [link('The Culling of Stratholme map', '/wrath-of-the-lich-king/kalimdor/caverns-of-time/culling-of-stratholme/')],
      },
      {
        title: 'Set your weekly raid sizes before the first pull',
        steps: [
          'In the Obsidian Sanctum, clear the trash around the ring without attacking Tenebron, Shadron, or Vesperon. Pull Sartharion from the centre while all three are still up.',
          'Set 10-player for Black and 25-player for Twilight before entering. Allocate the two sizes to different characters or different weeks so a saved clear never costs you the other mount.',
          'Group the Obsidian Sanctum and Eye of Eternity on the same Northrend trip. Add Onyxia’s Lair and Dragon Soul on your Kalimdor trip, then learn each drop before the weekly reset.',
        ],
        tip: 'Twilight Harbinger and Life-Binder’s Handmaiden are separate mounts. The Dragon Soul criterion specifically requires the Blazing Drake.',
      },
      {
        title: 'Finish the two reputation purchases',
        steps: [
          'Complete Wyrmrest Accord quests in Dragonblight until Friendly, then buy Cielstrasza’s tabard. Wear it on Heroic Wrath dungeon runs for reputation and return to her for the Red Drake at Exalted.',
          'Follow Mordenai’s chain in Outland to unlock Netherwing reputation. At Exalted, choose Malfas in Shattrath for the purple drake or buy the reins from Hurlunk if you already chose another colour.',
        ],
        links: [link('Netherwing quest and daily route', '/wow-achievements/on-wings-of-nether/#how-to-earn')],
      },
    ],
    links: [
      link('Caverns of Time map', '/burning-crusade/kalimdor/caverns-of-time/'),
      link('Dragonblight map', '/wrath-of-the-lich-king/northrend/dragonblight/'),
    ],
    relatedIds: [898, 2143, 12401],
  },
  {
    id: 7934,
    slug: 'raiding-with-leashes',
    name: 'Raiding with Leashes',
    description: 'Learn twelve battle pets found in four older raids to add Mr. Bigglesworth to your collection.',
    categoryId: 'collections',
    points: 10,
    icon: tourArt('ragnaros'),
    objectives: [
      'Molten Core: Ashstone Core, Corefire Imp and Harbinger of Flame.',
      'Blackwing Lair: Chrominius, Death Talon Whelpguard and Untamed Hatchling.',
      'Temple of Ahn’Qiraj: Anubisath Idol, Mini Mindslayer and Viscidus Globule.',
      'Naxxramas: Fungal Abomination, Giant Bone Spider and Stitched Pup.',
    ],
    reward: 'Mr. Bigglesworth battle pet',
    requirements: [
      { label: 'Credit', value: 'Learn all twelve pets in your Pet Journal' },
      { label: 'Raid attempts', value: 'Weekly per eligible character' },
    ],
    guide: [
      'Open the achievement and clear only the bosses that drop pets you still need. Check the Auction House for caged copies when you want to skip a difficult encounter or an extra weekly clear.',
    ],
    route: {
      title: 'All twelve pet drops',
      columns: ['Pet', 'Raid', 'Boss to loot'],
      rows: [
        { name: 'Corefire Imp', source: 'Molten Core', notes: 'Magmadar' },
        { name: 'Ashstone Core', source: 'Molten Core', notes: 'Golemagg the Incinerator' },
        { name: 'Harbinger of Flame', source: 'Molten Core', notes: 'Sulfuron Harbinger' },
        { name: 'Untamed Hatchling', source: 'Blackwing Lair', notes: 'Razorgore the Untamed' },
        { name: 'Death Talon Whelpguard', source: 'Blackwing Lair', notes: 'Broodlord Lashlayer' },
        { name: 'Chrominius', source: 'Blackwing Lair', notes: 'Chromaggus' },
        { name: 'Mini Mindslayer', source: 'Temple of Ahn’Qiraj', notes: 'The Prophet Skeram' },
        { name: 'Viscidus Globule', source: 'Temple of Ahn’Qiraj', notes: 'Viscidus' },
        { name: 'Anubisath Idol', source: 'Temple of Ahn’Qiraj', notes: 'Emperor Vek’lor' },
        { name: 'Giant Bone Spider', source: 'Naxxramas', notes: 'Maexxna' },
        { name: 'Stitched Pup', source: 'Naxxramas', notes: 'Gluth' },
        { name: 'Fungal Abomination', source: 'Naxxramas', notes: 'Loatheb' },
      ],
    },
    walkthrough: [
      {
        title: 'Open Blackwing Lair safely',
        steps: [
          'Use the Orb of Domination to control Razorgore. While controlling him, use Destroy Egg on every egg in the room.',
          'When the last egg breaks, kill and loot Razorgore. Continue past Broodlord Lashlayer and Chromaggus for the other two pets.',
        ],
        tip: 'Killing Razorgore before destroying the eggs triggers a wipe.',
        links: [link('Blackwing Lair raid map', '/atlas/retail/blackwing-lair/')],
      },
      {
        title: 'Bring frost hits and fast melee for Viscidus',
        steps: [
          'Enter the Temple of Ahn’Qiraj and use a source of repeatable Frost hits on Viscidus until he freezes. Fast individual hits matter here.',
          'As soon as he freezes, land rapid melee hits to shatter him. Try a fast weapon or take a friend if you cannot get enough hits in before he thaws.',
        ],
        links: [link('Temple of Ahn’Qiraj raid map', '/atlas/retail/temple-of-ahnqiraj/')],
      },
      {
        title: 'Learn the pets as you go',
        steps: [
          'Use each pet item or cage to add it to the Pet Journal, then verify its check mark on the achievement.',
          'Sweep the three Naxxramas bosses across the Arachnid, Construct, and Plague quarters while the raid is open. Stop farming any quarter whose pet you already learned.',
        ],
        links: [link('Naxxramas raid map', '/atlas/retail/naxxramas/')],
      },
    ],
    links: [link('Molten Core raid map', '/atlas/retail/molten-core/')],
    relatedIds: [2143, 9713, 12401],
  },
  {
    id: 898,
    slug: 'on-wings-of-nether',
    name: 'On Wings of Nether',
    description: 'Earn Exalted reputation with Netherwing in Outland and unlock its drake collection.',
    categoryId: 'reputation',
    points: 10,
    icon: art('adventure-outland'),
    objectives: ['Reach Exalted with Netherwing.'],
    requirements: [
      { label: 'Start', value: 'Mordenai in Shadowmoon Valley, Outland' },
      { label: 'Travel', value: 'A flying mount for Dragonmaw Fortress and Netherwing Ledge' },
      { label: 'Grind', value: 'Daily quests and repeatable Netherwing Egg turn-ins' },
    ],
    guide: [
      'Begin on the Outland version of Shadowmoon Valley. Finish the introduction on the character you plan to use for dailies and the drake purchase.',
    ],
    walkthrough: [
      {
        title: 'Open the Netherwing quest line',
        steps: [
          'Find Mordenai in the Netherwing Fields and accept Kindness. Collect meat from the nearby Rocknail creatures and use it to feed the Mature Netherwing Drakes.',
          'Follow the quests through Neltharaku and Karynaku, defeat Zuluhed, and finish Ally of the Netherwing. This brings the faction to Neutral.',
        ],
        links: [link('Outland Shadowmoon Valley map', '/burning-crusade/outland/shadowmoon-valley/')],
        waypoints: [{ label: 'Netherwing Fields', command: '/way #104 60 59 Netherwing Fields' }],
      },
      {
        title: 'Unlock the disguise and do the daily circuit',
        steps: [
          'Return to Mordenai for Blood Oath of the Netherwing. Take the service papers to Overlord Mor’ghor on Netherwing Ledge to activate your cover with the Dragonmaw.',
          'Make a circuit from Yarzill the Merc through the base camp and mines. Pick up A Slow Death and The Not-So-Friendly Skies when available, and check the camp for new quests when your standing increases.',
          'Look for Netherwing Eggs during the circuit. Complete Yarzill’s first egg quest, then use the repeatable turn-in for spare eggs between daily resets.',
        ],
        tip: 'At Neutral, check Mordenai and Mor’ghor for unfinished introductory quests if the base camp is hostile or the daily markers are missing.',
        waypoints: [{ label: 'Yarzill at Dragonmaw Base Camp', command: '/way #104 66.0 86.5 Yarzill the Merc' }],
      },
      {
        title: 'Collect your drake at Exalted',
        steps: [
          'Finish Mor’ghor’s Exalted follow-up to reach Barthamus in Lower City, Shattrath. Speak with the drake whose reins you want.',
          'Choose Malfas for Awake the Drakes. For other colours after the free choice, use Drake Dealer Hurlunk back on Netherwing Ledge.',
        ],
        links: [
          link('Shattrath City map', '/burning-crusade/outland/terokkar-forest/shattrath-city/'),
          link('Awake the Drakes farming route', '/wow-achievements/awake-the-drakes/'),
        ],
      },
    ],
    links: [link('Outland map', '/burning-crusade/outland/')],
    relatedIds: [9713, 2143, 953],
  },
  {
    id: 945,
    slug: 'the-argent-champion',
    name: 'The Argent Champion',
    description: 'Raise the Argent Dawn and the Argent Crusade to Exalted to unlock The Argent Champion title.',
    categoryId: 'reputation',
    points: 25,
    icon: art('lore-eastern-plaguelands'),
    objectives: ['Reach Exalted with the Argent Dawn.', 'Reach Exalted with the Argent Crusade.'],
    reward: 'The Argent Champion title',
    requirements: [
      { label: 'Argent Dawn', value: 'Fiona’s caravan and the Light’s Hope Chapel crypt' },
      { label: 'Argent Crusade', value: 'Northrend quests and a tabard sold at Friendly' },
    ],
    guide: [
      'Check each faction’s standing before you travel. Argent Dawn is the Eastern Plaguelands route. Argent Crusade is the Northrend route.',
    ],
    walkthrough: [
      {
        title: 'Unlock the Argent Dawn’s repeatable quests',
        steps: [
          'Meet Fiona near the western entrance to Eastern Plaguelands and work through her caravan quests to Light’s Hope Chapel.',
          'Complete Argent Call: The Trial of the Crypt. Enter the crypt behind the chapel and speak with Lord Raymond George once it is available.',
          'Repeat Aberrations of Bone by defeating Rattlegore in Scholomance, or take Annals of the Silver Hand and retrieve the book in Stratholme’s Scarlet Enclave. Return to Lord Raymond George for each turn-in.',
        ],
        tip: 'For Annals of the Silver Hand, use Stratholme’s Main Gate. The Service Entrance takes you toward the undead side.',
        links: [
          link('Eastern Plaguelands map', '/midnight/eastern-kingdoms/eastern-plaguelands/'),
          link('Scholomance map', '/atlas/retail/scholomance-dungeon/'),
          link('Stratholme Main Gate map', '/atlas/retail/stratholme-main-gate/'),
        ],
      },
      {
        title: 'Champion the Argent Crusade in Northrend',
        steps: [
          'Do the Argent Vanguard quests in southeastern Icecrown or the Argent Stand quests in Zul’Drak until Friendly.',
          'Buy the Tabard of the Argent Crusade from Veteran Crusader Aliocha Segard at the Argent Vanguard. Equip it before entering Heroic Wrath dungeons, such as Utgarde Pinnacle.',
          'Confirm a trash kill credits Argent Crusade reputation before clearing the whole dungeon. Return to the Argent Vanguard or the Argent Stand for remaining quests between runs.',
        ],
        tip: 'For Death Knights, Argent Tournament quests can give Knights of the Ebon Blade reputation instead. Check the reward before counting on a Tournament daily.',
        links: [
          link('Icecrown map', '/wrath-of-the-lich-king/northrend/icecrown/'),
          link('Zul’Drak map', '/wrath-of-the-lich-king/northrend/zuldrak/'),
          link('Utgarde Pinnacle map', '/atlas/retail/utgarde-pinnacle/'),
        ],
        waypoints: [{ label: 'Argent Crusade quartermaster', command: '/way #118 87.5 75.6 Aliocha Segard' }],
      },
    ],
    links: [link('100 Exalted Reputations route', '/wow-achievements/100-exalted-reputations/')],
    relatedIds: [953, 12866, 41],
  },
  {
    id: 953,
    slug: 'guardian-of-cenarius',
    name: 'Guardian of Cenarius',
    description: 'Earn Exalted standing with both the Cenarion Circle and the Cenarion Expedition for a title.',
    categoryId: 'reputation',
    points: 25,
    icon: tourArt('cenarius'),
    objectives: ['Reach Exalted with the Cenarion Circle.', 'Reach Exalted with the Cenarion Expedition.'],
    reward: 'Guardian of Cenarius title',
    requirements: [
      { label: 'Cenarion Circle', value: 'Pre-wound Silithus and the Ruins of Ahn’Qiraj' },
      { label: 'Cenarion Expedition', value: 'Cenarion Refuge and the Coilfang Reservoir dungeons' },
    ],
    guide: [
      'Do the Cenarion Circle in Silithus and the Cenarion Expedition in Zangarmarsh. Their turn-ins use different items, and each has its own entry in the reputation panel.',
    ],
    walkthrough: [
      {
        title: 'Cenarion Circle in Silithus',
        steps: [
          'Travel to Cenarion Hold. If the great sword fills the zone and the old camp is missing, use Zidormi to switch to the pre-wound version.',
          'Pick up the available quests at Cenarion Hold and collect Encrypted Twilight Texts from the surrounding Twilight’s Hammer camps. Give the texts to Bor Wildmane in batches of ten.',
          'Add the Ruins of Ahn’Qiraj to your circuit for Circle reputation. Check the faction name on any Temple of Ahn’Qiraj kills, since much of that raid rewards Brood of Nozdormu instead.',
        ],
        links: [
          link('Silithus before the wound map', '/midnight/kalimdor/silithus-before-the-wound/'),
          link('Ruins of Ahn’Qiraj raid map', '/atlas/retail/ruins-of-ahnqiraj/'),
        ],
      },
      {
        title: 'Cenarion Expedition in Zangarmarsh',
        steps: [
          'Before Honored, bring Unidentified Plant Parts to Lauranna Thar’well at Cenarion Refuge. Save any Uncatalogued Species from her plant packages for after the basic turn-in closes.',
          'At Honored, finish the refuge and surrounding quest hubs. Run Steamvault and the Heroic Coilfang dungeons for the rest of the reputation.',
          'If Outland quests are exhausted, pick up the D.E.H.T.A. quests in Borean Tundra for another set of Expedition quest rewards.',
        ],
        tip: 'The Coilfang Armaments reputation turn-in belongs to older versions of the game. Use kills and quest turn-ins to finish on Retail.',
        links: [
          link('Zangarmarsh map', '/burning-crusade/outland/zangarmarsh/'),
          link('The Steamvault map', '/atlas/retail/the-steamvault/'),
          link('Borean Tundra map', '/wrath-of-the-lich-king/northrend/borean-tundra/'),
        ],
      },
    ],
    links: [link('100 Exalted Reputations route', '/wow-achievements/100-exalted-reputations/')],
    relatedIds: [945, 898, 12866],
  },
  {
    id: 12866,
    slug: '100-exalted-reputations',
    name: '100 Exalted Reputations',
    description: 'Build Exalted standing across a hundred qualifying reputations to earn a title and the Pureheart Courser.',
    categoryId: 'reputation',
    points: 20,
    icon: tourArt('shattrath-city'),
    objectives: ['Raise 100 qualifying reputations to Exalted.'],
    reward: 'Esteemed title and Pureheart Courser',
    requirements: [
      { label: 'Progress', value: 'Account-wide across qualifying reputations' },
      { label: 'First priority', value: 'Unfinished factions already at Revered' },
    ],
    guide: [
      'Progress combines qualifying Exalted reputations across your characters. You can finish one faction on a main and a different faction on an alt.',
    ],
    route: {
      title: 'Qualifying factions to start with',
      columns: ['Faction', 'Where to begin', 'Repeatable route'],
      rows: [
        {
          name: 'Argent Dawn',
          source: 'Fiona in Eastern Plaguelands',
          notes: 'Complete the crypt trial, then repeat Lord Raymond George’s Scholomance or Stratholme quest.',
          link: link('Argent Dawn walkthrough', '/wow-achievements/the-argent-champion/#guide-unlock-the-argent-dawns-repeatable-quests'),
        },
        {
          name: 'Argent Crusade',
          source: 'Argent Vanguard in Icecrown',
          notes: 'Reach Friendly for the tabard and wear it in Heroic Wrath dungeons.',
          link: link('Argent Crusade walkthrough', '/wow-achievements/the-argent-champion/#guide-champion-the-argent-crusade-in-northrend'),
        },
        {
          name: 'Kirin Tor',
          source: 'Archmage Alvareaux in Northrend Dalaran',
          notes: 'Buy the tabard at Friendly and wear it in Heroic Wrath dungeons.',
          link: link('Northrend Dalaran map', '/wrath-of-the-lich-king/northrend/crystalsong-forest/dalaran-northrend/'),
        },
        {
          name: 'Wyrmrest Accord',
          source: 'Cielstrasza in Dragonblight',
          notes: 'Quest to Friendly for the tabard. Finish the grind in Heroic Wrath dungeons and claim the Red Drake at Exalted.',
          link: link('Dragonblight map', '/wrath-of-the-lich-king/northrend/dragonblight/'),
        },
        {
          name: 'Cenarion Circle',
          source: 'Cenarion Hold in pre-wound Silithus',
          notes: 'Turn in Encrypted Twilight Texts and run the Ruins of Ahn’Qiraj.',
          link: link('Cenarion Circle walkthrough', '/wow-achievements/guardian-of-cenarius/#guide-cenarion-circle-in-silithus'),
        },
        {
          name: 'Cenarion Expedition',
          source: 'Cenarion Refuge in Zangarmarsh',
          notes: 'Trade Unidentified Plant Parts before Honored, then quest and run Coilfang dungeons.',
          link: link('Cenarion Expedition walkthrough', '/wow-achievements/guardian-of-cenarius/#guide-cenarion-expedition-in-zangarmarsh'),
        },
        {
          name: 'Netherwing',
          source: 'Mordenai in Outland Shadowmoon Valley',
          notes: 'Unlock Netherwing Ledge, complete dailies, and turn in Netherwing Eggs.',
          link: link('Netherwing walkthrough', '/wow-achievements/on-wings-of-nether/'),
        },
      ],
    },
    walkthrough: [
      {
        title: 'Pick the character already closest to each finish',
        steps: [
          'Check the account achievement counter and open the reputation panel on each character you used in older expansions. Make a short list of the qualifying factions that are already Revered.',
          'Finish each faction on the character closest to Exalted. Reopen the achievement after a new Exalted reputation to make sure it advanced.',
        ],
        tip: 'The achievement combines progress, but many individual standings remain character-specific. Repeating an already credited faction on an alt gives no additional credit.',
      },
      {
        title: 'Stack grinds along one travel route',
        steps: [
          'Start in Northrend with the Argent Crusade, Kirin Tor, and Wyrmrest Accord. Obtain their tabards once Friendly, then equip the one for the faction you are currently finishing before entering Wrath heroics.',
          'Switch to Outland for Cenarion Expedition and Netherwing. Do the time-gated Netherwing dailies first, then use the remaining play time for Cenarion quests or dungeon runs.',
          'Save a note of the last counter increase after each session. Renown and friendship ranks have their own systems. Where faction variants or rival allegiances are involved, confirm eligibility before starting a second grind.',
        ],
        links: [link('Outland map', '/burning-crusade/outland/')],
      },
    ],
    links: [link('Expansion guides', '/expansions/')],
    relatedIds: [945, 953, 898],
  },
];
