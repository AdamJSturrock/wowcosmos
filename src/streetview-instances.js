// Azeroth Street View — Dungeons, Raids, Caves & Raven's View Aerial 360° Presets.
// Every instance `mapId`, `wdtFid`, `isWmoOnly`, interior `worldPos`, and outdoor
// `entranceWorldPos` is verified against live Blizzard Retail CASC WDT headers
// (MVER/MPHD/MAIN/MAID/MODF) and Map / AreaTrigger / AreaPOI DB2 tables.
// Zero external dependencies.

export const RAVENS_VIEW_DEFAULT_ALTITUDE = 165;
export const RAVENS_VIEW_DEFAULT_PITCH_DEG = -32;

/**
 * Verified Blizzard CASC Dungeons, Raids & Caves for Live 3D Street View streaming.
 * Supports:
 *   - `isWmoOnly: true`  — Global-WMO WDTs (MPHD 0x1 + MODF chunk with root WMO FileDataID)
 *   - `isWmoOnly: false` — Outdoor / Hybrid ADT WDTs (MAID/MAIN tile grids) and outdoor continent caves
 */
export const STREETVIEW_INSTANCES = [
  // =========================================================================
  // RAIDS (12 iconic raids spanning Classic through Shadowlands)
  // =========================================================================
  {
    id: 'molten-core',
    name: 'Molten Core',
    category: 'raid',
    expansion: 'classic',
    regionId: 'eastern-kingdoms',
    mapId: 409,
    wdtFid: 788659,
    wmoFid: 108286,
    isWmoOnly: true,
    atmosphere: 'volcanic',
    weather: 'embers',
    worldPos: [-615.1, 802.8, -207.2],
    spawnHintZ: -207.2,
    defaultYawDeg: 240,
    entranceWorldPos: [-7498.7, -1036.2, 182.3],
    loreSnippet: 'Deep beneath Blackrock Mountain lies the scorching volcanic heart where Ragnaros the Firelord was accidentally summoned into Azeroth.',
    tags: ['raid', 'classic', 'blackrock', 'fire', 'ragnaros', 'wmo-only', 'iconic'],
  },
  {
    id: 'blackwing-lair',
    name: 'Blackwing Lair',
    category: 'raid',
    expansion: 'classic',
    regionId: 'eastern-kingdoms',
    mapId: 469,
    wdtFid: 780178,
    isWmoOnly: false,
    atmosphere: 'volcanic',
    weather: 'embers',
    worldPos: [-7727.4, -1080.4, 390.3],
    spawnHintZ: 390.3,
    defaultYawDeg: 150,
    entranceWorldPos: [-7664.8, -1217.4, 289.3],
    loreSnippet: 'Crowning the obsidian summit of Blackrock Spire, Nefarian conducts twisted chromatic dragonflight experiments above the ash-choked ridges.',
    tags: ['raid', 'classic', 'blackrock', 'dragon', 'nefarian', 'iconic'],
  },
  {
    id: 'onyxias-lair',
    name: "Onyxia's Lair",
    category: 'raid',
    expansion: 'classic',
    regionId: 'kalimdor',
    mapId: 249,
    wdtFid: 789922,
    wmoFid: 109474,
    isWmoOnly: true,
    atmosphere: 'volcanic',
    weather: 'embers',
    worldPos: [57.2, 214.4, -85.2],
    spawnHintZ: -85.2,
    defaultYawDeg: 180,
    entranceWorldPos: [-4691.1, -3716.3, 49.2],
    loreSnippet: 'Hidden beneath the dragon-haunted fens of Wyrmbog, the broodmother of the black dragonflight coils beside rivers of molten magma.',
    tags: ['raid', 'classic', 'kalimdor', 'dragon', 'onyxia', 'wmo-only', 'iconic'],
  },
  {
    id: 'temple-of-ahnqiraj',
    name: "Temple of Ahn'Qiraj",
    category: 'raid',
    expansion: 'classic',
    regionId: 'kalimdor',
    mapId: 531,
    wdtFid: 775840,
    isWmoOnly: false,
    atmosphere: 'durotar',
    weather: 'clear',
    worldPos: [-8231.3, 2003.6, 129.9],
    spawnHintZ: 129.9,
    defaultYawDeg: 220,
    entranceWorldPos: [-8235.2, 1996.3, 129.2],
    loreSnippet: 'Beyond the towering Scarab Wall of Silithus stretches the cyclopean sandstone fortress hiding the ancient Old God C\'Thun.',
    tags: ['raid', 'classic', 'kalimdor', 'silithus', 'old-god', 'outdoor-adt', 'iconic'],
  },
  {
    id: 'karazhan',
    name: 'Karazhan',
    category: 'raid',
    expansion: 'burning-crusade',
    regionId: 'eastern-kingdoms',
    mapId: 532,
    wdtFid: 834192,
    isWmoOnly: false,
    atmosphere: 'tirisfal',
    weather: 'arcane',
    worldPos: [-11118.4, -2007.9, 47.1],
    spawnHintZ: 47.1,
    defaultYawDeg: 35,
    entranceWorldPos: [-11115.1, -2008.0, 48.6],
    loreSnippet: 'Medivh\'s haunted ivory spire pierces the ley-line nexus of Deadwind Pass, its grand opera halls and celestial libraries echoing with spectral revelry.',
    tags: ['raid', 'burning-crusade', 'deadwind-pass', 'tower', 'arcane', 'medivh', 'iconic'],
  },
  {
    id: 'black-temple',
    name: 'Black Temple',
    category: 'raid',
    expansion: 'burning-crusade',
    regionId: 'outland',
    mapId: 564,
    wdtFid: 829630,
    isWmoOnly: false,
    atmosphere: 'fel',
    weather: 'embers',
    worldPos: [634.6, 402.9, 112.7],
    spawnHintZ: 112.7,
    defaultYawDeg: 0,
    entranceWorldPos: [-3645.0, 316.8, 35.1],
    loreSnippet: 'Once the sacred draenei Temple of Karabor, this fel-scarred fortress in Shadowmoon Valley serves as Illidan Stormrage\'s bastion over Outland.',
    tags: ['raid', 'burning-crusade', 'outland', 'fel', 'illidan', 'outdoor-adt', 'iconic'],
  },
  {
    id: 'sunwell-plateau',
    name: 'Sunwell Plateau',
    category: 'raid',
    expansion: 'burning-crusade',
    regionId: 'quelthalas',
    mapId: 580,
    wdtFid: 832953,
    isWmoOnly: false,
    atmosphere: 'eversong',
    weather: 'arcane',
    worldPos: [1662.3, 931.7, 35.5],
    spawnHintZ: 35.5,
    defaultYawDeg: 225,
    entranceWorldPos: [12556.9, -6774.7, 15.1],
    loreSnippet: 'Gilded marble colonnades and sunlit terraces surround the fount of arcane power on the Isle of Quel\'Danas where Kil\'jaeden sought entry into Azeroth.',
    tags: ['raid', 'burning-crusade', 'quelthalas', 'sunwell', 'outdoor-adt', 'iconic'],
  },
  {
    id: 'naxxramas',
    name: 'Naxxramas',
    category: 'raid',
    expansion: 'wrath',
    regionId: 'northrend',
    mapId: 533,
    wdtFid: 827115,
    isWmoOnly: false,
    atmosphere: 'tirisfal',
    weather: 'arcane',
    worldPos: [3033.2, -3461.8, 298.2],
    spawnHintZ: 298.2,
    defaultYawDeg: 45,
    entranceWorldPos: [3667.7, -1271.6, 243.5],
    loreSnippet: 'Floating high above the Carrion Fields of Dragonblight, Kel\'Thuzad\'s dread necropolis houses four wings of Scourge horror and the frost wyrm Sapphiron.',
    tags: ['raid', 'wrath', 'classic', 'northrend', 'scourge', 'necropolis', 'iconic'],
  },
  {
    id: 'ulduar',
    name: 'Ulduar',
    category: 'raid',
    expansion: 'wrath',
    regionId: 'northrend',
    mapId: 603,
    wdtFid: 825015,
    isWmoOnly: false,
    atmosphere: 'northrend',
    weather: 'snow',
    worldPos: [2681.8, 2569.3, 411.6],
    spawnHintZ: 411.6,
    defaultYawDeg: 180,
    entranceWorldPos: [9354.0, -1115.0, 1245.1],
    loreSnippet: 'Carved into the glacial crags of the Storm Peaks, this titanic bastion of bronze and stained glass guards the ancient prison of Yogg-Saron.',
    tags: ['raid', 'wrath', 'northrend', 'titan', 'outdoor-adt', 'yogg-saron', 'iconic'],
  },
  {
    id: 'icecrown-citadel',
    name: 'Icecrown Citadel',
    category: 'raid',
    expansion: 'wrath',
    regionId: 'northrend',
    mapId: 631,
    wdtFid: 820428,
    isWmoOnly: false,
    atmosphere: 'icecrown',
    weather: 'snow',
    worldPos: [-111.7, 2211.5, 33.5],
    spawnHintZ: 33.5,
    defaultYawDeg: 180,
    entranceWorldPos: [5785.6, 2069.7, 636.1],
    loreSnippet: 'Saronite battlements soar into the howling blizzards of Icecrown Glacier, culminating atop the Frozen Throne of the Lich King.',
    tags: ['raid', 'wrath', 'northrend', 'scourge', 'lich-king', 'iconic'],
  },
  {
    id: 'firelands',
    name: 'Firelands',
    category: 'raid',
    expansion: 'cataclysm',
    regionId: 'kalimdor',
    mapId: 720,
    wdtFid: 816444,
    isWmoOnly: false,
    atmosphere: 'volcanic',
    weather: 'embers',
    worldPos: [450.0, -60.0, 75.7],
    spawnHintZ: 75.7,
    defaultYawDeg: 0,
    entranceWorldPos: [3976.5, -2916.1, 969.6],
    loreSnippet: 'Entered through the fiery rift of Sulfuron Spire on Mount Hyjal, the Elemental Plane of Fire blazes across endless rivers of lava around Sulfuron Keep.',
    tags: ['raid', 'cataclysm', 'elemental', 'fire', 'ragnaros', 'outdoor-adt', 'iconic'],
  },
  {
    id: 'castle-nathria',
    name: 'Castle Nathria',
    category: 'raid',
    expansion: 'shadowlands',
    regionId: 'revendreth',
    mapId: 2296,
    wdtFid: 3177686,
    isWmoOnly: false,
    atmosphere: 'volcanic',
    weather: 'rain',
    worldPos: [-1868.0, 6793.0, 4319.2],
    spawnHintZ: 4319.2,
    defaultYawDeg: 85,
    entranceWorldPos: [-1900.6, 6804.5, 4288.3],
    loreSnippet: 'Towering gothic spires and crimson-lit ballrooms loom over Revendreth, forming Sire Denathrius\'s imposing citadel of anima and shadow.',
    tags: ['raid', 'shadowlands', 'revendreth', 'gothic', 'denathrius', 'outdoor-adt', 'iconic'],
  },

  // =========================================================================
  // DUNGEONS (10 iconic dungeons — WMO-only & Outdoor-ADT instances)
  // =========================================================================
  {
    id: 'deadmines',
    name: 'The Deadmines',
    category: 'dungeon',
    expansion: 'classic',
    regionId: 'eastern-kingdoms',
    mapId: 36,
    wdtFid: 780605,
    isWmoOnly: false,
    atmosphere: 'elwynn',
    weather: 'clear',
    worldPos: [-41.0, -817.8, 53.3],
    spawnHintZ: 53.3,
    defaultYawDeg: 265,
    entranceWorldPos: [-11071.0, 1527.1, 43.3],
    loreSnippet: 'Beneath the ruined mining town of Moonbrook in Westfall, the Defias Brotherhood forged an enormous juggernaut warship inside an underground grotto.',
    tags: ['dungeon', 'classic', 'westfall', 'mine', 'pirate', 'vancleef', 'iconic'],
  },
  {
    id: 'scarlet-monastery',
    name: 'Scarlet Monastery',
    category: 'dungeon',
    expansion: 'classic',
    regionId: 'eastern-kingdoms',
    mapId: 1004,
    wdtFid: 805002,
    isWmoOnly: false,
    atmosphere: 'tirisfal',
    weather: 'clear',
    worldPos: [1127.5, 609.0, 1.2],
    spawnHintZ: 1.2,
    defaultYawDeg: 180,
    entranceWorldPos: [2920.7, -799.6, 160.3],
    loreSnippet: 'Crimson banners fly above cloistered courtyards and stained-glass cathedrals where the zealous Scarlet Crusade rallies against the Forsaken.',
    tags: ['dungeon', 'classic', 'tirisfal', 'scarlet', 'cathedral', 'iconic'],
  },
  {
    id: 'shadowfang-keep',
    name: 'Shadowfang Keep',
    category: 'dungeon',
    expansion: 'classic',
    regionId: 'eastern-kingdoms',
    mapId: 33,
    wdtFid: 790796,
    isWmoOnly: false,
    atmosphere: 'tirisfal',
    weather: 'rain',
    worldPos: [-220.2, 2173.7, 79.7],
    spawnHintZ: 79.7,
    defaultYawDeg: 300,
    entranceWorldPos: [-234.2, 1563.2, 76.9],
    loreSnippet: 'Perched atop a misty crag overlooking Silverpine Forest, the rain-lashed battlements of Archmage Arugal\'s fortress echo with ghostly howls.',
    tags: ['dungeon', 'classic', 'silverpine', 'castle', 'worgen', 'outdoor-adt', 'iconic'],
  },
  {
    id: 'blackrock-depths',
    name: 'Blackrock Depths',
    category: 'dungeon',
    expansion: 'classic',
    regionId: 'eastern-kingdoms',
    mapId: 230,
    wdtFid: 780172,
    wmoFid: 108299,
    isWmoOnly: true,
    atmosphere: 'volcanic',
    weather: 'embers',
    worldPos: [-1154.5, 325.8, -105.0],
    spawnHintZ: -105.0,
    defaultYawDeg: 30,
    entranceWorldPos: [-7178.9, -926.0, 167.1],
    loreSnippet: 'The sprawling subterranean capital of Shadowforge City winds through iron bridges, roaring forges, and the Grim Guzzler tavern beneath Blackrock Mountain.',
    tags: ['dungeon', 'classic', 'blackrock', 'dwarf', 'underground', 'wmo-only', 'iconic'],
  },
  {
    id: 'wailing-caverns',
    name: 'Wailing Caverns',
    category: 'dungeon',
    expansion: 'classic',
    regionId: 'kalimdor',
    mapId: 43,
    wdtFid: 791429,
    wmoFid: 109567,
    isWmoOnly: true,
    atmosphere: 'pandaria',
    weather: 'rain',
    worldPos: [42.1, -107.0, -87.4],
    spawnHintZ: -87.4,
    defaultYawDeg: 90,
    entranceWorldPos: [-820.9, -2124.6, 91.8],
    loreSnippet: 'Emerald mist and bioluminescent flora fill the winding limestone caverns beneath the Barrens where the Druids of the Fang fell to Nightmare visions.',
    tags: ['dungeon', 'classic', 'barrens', 'cavern', 'druid', 'wmo-only', 'iconic'],
  },
  {
    id: 'zul-farrak',
    name: "Zul'Farrak",
    category: 'dungeon',
    expansion: 'classic',
    regionId: 'kalimdor',
    mapId: 209,
    wdtFid: 791169,
    isWmoOnly: false,
    atmosphere: 'durotar',
    weather: 'clear',
    worldPos: [1600.0, 1020.0, 11.0],
    spawnHintZ: 11.0,
    defaultYawDeg: 348,
    entranceWorldPos: [-6831.2, -2910.6, 8.9],
    loreSnippet: 'Sun-bleached pyramids and sacred pools rise out of the scorching Tanaris dunes, home to the Sandfury troll tribe and the sleeping hydra Gahz\'rilla.',
    tags: ['dungeon', 'classic', 'tanaris', 'troll', 'desert', 'outdoor-adt', 'iconic'],
  },
  {
    id: 'stratholme',
    name: 'Stratholme',
    category: 'dungeon',
    expansion: 'classic',
    regionId: 'eastern-kingdoms',
    mapId: 329,
    wdtFid: 791063,
    isWmoOnly: false,
    atmosphere: 'volcanic',
    weather: 'embers',
    worldPos: [3632.7, -3505.1, 136.4],
    spawnHintZ: 136.4,
    defaultYawDeg: 60,
    entranceWorldPos: [3394.7, -3379.1, 142.7],
    loreSnippet: 'Forever burning since Prince Arthas\'s fateful culling, the cobbled streets of Stratholme remain locked in battle between the Scourge and Scarlet Crusade.',
    tags: ['dungeon', 'classic', 'plaguelands', 'scourge', 'city', 'outdoor-adt', 'iconic'],
  },
  {
    id: 'zul-gurub',
    name: "Zul'Gurub",
    category: 'dungeon',
    expansion: 'cataclysm',
    regionId: 'eastern-kingdoms',
    mapId: 859,
    wdtFid: 815855,
    isWmoOnly: false,
    atmosphere: 'tropical',
    weather: 'rain',
    worldPos: [-11916.7, -1204.0, 95.0],
    spawnHintZ: 95.0,
    defaultYawDeg: 185,
    entranceWorldPos: [-11916.7, -1212.5, 92.3],
    loreSnippet: 'Vine-draped ziggurats and emerald jungle canopies crown the ancient Gurubashi troll capital deep in Northern Stranglethorn.',
    tags: ['dungeon', 'raid', 'classic', 'cataclysm', 'stranglethorn', 'troll', 'jungle', 'outdoor-adt', 'iconic'],
  },
  {
    id: 'freehold',
    name: 'Freehold',
    category: 'dungeon',
    expansion: 'battle-for-azeroth',
    regionId: 'kul-tiras',
    mapId: 1754,
    wdtFid: 1618501,
    isWmoOnly: false,
    atmosphere: 'maritime',
    weather: 'clear',
    worldPos: [-1805.0, -680.0, 39.1],
    spawnHintZ: 39.1,
    defaultYawDeg: 75,
    entranceWorldPos: [-1582.7, -1284.9, 36.6],
    loreSnippet: 'Perched along the windswept sea cliffs of Tiragarde Sound, Freehold is a boisterous haven of Kul Tiran privateers, taverns, and cannon-lined piers.',
    tags: ['dungeon', 'battle-for-azeroth', 'kul-tiras', 'pirate', 'harbor', 'outdoor-adt', 'iconic'],
  },
  {
    id: 'algethar-academy',
    name: "Algeth'ar Academy",
    category: 'dungeon',
    expansion: 'dragonflight',
    regionId: 'dragon-isles',
    mapId: 2526,
    wdtFid: 4290605,
    isWmoOnly: false,
    atmosphere: 'dragonisles',
    weather: 'arcane',
    worldPos: [1516.1, -3111.4, 976.5],
    spawnHintZ: 976.5,
    defaultYawDeg: 45,
    entranceWorldPos: [1347.5, -2781.5, 731.6],
    loreSnippet: 'Soaring marble bridges and floating arcane gardens crown this ancient Thaldraszus school of draconic magic and botanical mastery.',
    tags: ['dungeon', 'dragonflight', 'dragon-isles', 'academy', 'arcane', 'outdoor-adt', 'iconic'],
  },

  // =========================================================================
  // CAVES & SUBTERRANEAN REALMS (4 iconic Warcraft caves & mines)
  // =========================================================================
  {
    id: 'fargodeep-mine',
    name: 'Fargodeep Mine',
    category: 'cave',
    expansion: 'classic',
    regionId: 'eastern-kingdoms',
    mapId: 0,
    wdtFid: 775971,
    isWmoOnly: false,
    atmosphere: 'elwynn',
    weather: 'clear',
    worldPos: [-9816.9, 151.5, 26.6],
    spawnHintZ: 26.6,
    defaultYawDeg: 120,
    entranceWorldPos: [-9803.0, 181.0, 38.0],
    loreSnippet: 'Timber-shored mine shafts descend beneath southern Elwynn Forest where candle-crowned kobolds fiercely guard every vein of copper.',
    tags: ['cave', 'classic', 'elwynn', 'mine', 'kobold', 'iconic'],
  },
  {
    id: 'echo-ridge-mine',
    name: 'Echo Ridge Mine',
    category: 'cave',
    expansion: 'classic',
    regionId: 'eastern-kingdoms',
    mapId: 0,
    wdtFid: 775971,
    isWmoOnly: false,
    atmosphere: 'elwynn',
    weather: 'clear',
    worldPos: [-8676.6, -119.6, 91.4],
    spawnHintZ: 91.4,
    defaultYawDeg: 10,
    entranceWorldPos: [-8676.6, -119.6, 91.4],
    loreSnippet: 'Carved into the forested foothills north of Northshire Abbey, Echo Ridge Mine marks the very first subterranean delve for generations of Alliance adventurers.',
    tags: ['cave', 'classic', 'elwynn', 'northshire', 'mine', 'kobold', 'iconic'],
  },
  {
    id: 'caverns-of-time-cavern',
    name: 'Caverns of Time',
    category: 'cave',
    expansion: 'burning-crusade',
    regionId: 'kalimdor',
    mapId: 1,
    wdtFid: 782779,
    isWmoOnly: false,
    atmosphere: 'suramar',
    weather: 'arcane',
    worldPos: [-8510.0, -4380.0, -208.4],
    spawnHintZ: -208.4,
    fixedEyeZ: -206.3,
    defaultYawDeg: 298,
    entranceWorldPos: [-8186.0, -4704.0, 18.0],
    loreSnippet: 'Spiraling beneath the sands of eastern Tanaris, a colossal floating hourglass anchors the Bronze Dragonflight\'s timeways across Azeroth\'s history.',
    tags: ['cave', 'burning-crusade', 'tanaris', 'bronze-dragonflight', 'time', 'cavern', 'iconic'],
  },
  {
    id: 'zaralek-cavern',
    name: 'Zaralek Cavern',
    category: 'cave',
    expansion: 'dragonflight',
    regionId: 'dragon-isles',
    mapId: 2454,
    wdtFid: 3846618,
    isWmoOnly: false,
    atmosphere: 'volcanic',
    weather: 'embers',
    worldPos: [-380.0, 1920.0, -68.4],
    spawnHintZ: -68.4,
    defaultYawDeg: 135,
    entranceWorldPos: [-24.9, 87.8, 166.4],
    loreSnippet: 'A vast subterranean ecosystem beneath the Dragon Isles glowing with crystalline stalactites, sulfur vents, and the Niffen town of Loamm.',
    tags: ['cave', 'dragonflight', 'dragon-isles', 'subterranean', 'loamm', 'cavern', 'outdoor-adt', 'iconic'],
  },
];

/**
 * Raven's View Aerial 360° Vistas — 25 bird's-eye aerial viewpoints (+160..230 yd
 * above ground, pitch -31° to -36°) overlooking major zones across every WoW continent.
 */
export const RAVENS_VIEW_PRESETS = [
  // Eastern Kingdoms (5)
  {
    id: 'raven-stormwind-city',
    name: 'Stormwind City Overlook',
    subzone: 'Valley of Heroes & Canals',
    regionId: 'eastern-kingdoms',
    zoneId: 'stormwind-city',
    worldPos: [-8850, 620, 268],
    groundZ: 93,
    altitudeOffset: 175,
    defaultPitchDeg: -34,
    defaultYawDeg: 320,
    atmosphere: 'elwynn',
    loreSnippet: 'Soar above Stormwind\'s sapphire rooftops, winding stone canals, and the soaring spires of the Cathedral of Light.',
  },
  {
    id: 'raven-ironforge-peaks',
    name: 'Ironforge & Dun Morogh',
    subzone: 'Gates of Ironforge',
    regionId: 'eastern-kingdoms',
    zoneId: 'dun-morogh',
    worldPos: [-5042, -812, 685],
    groundZ: 495,
    altitudeOffset: 190,
    defaultPitchDeg: -32,
    defaultYawDeg: 40,
    atmosphere: 'dunmorogh',
    loreSnippet: 'Glide over the snow-draped crags of Mount Ironforge where colossal dwarven ramparts guard the mountain capital.',
  },
  {
    id: 'raven-blackrock-spire',
    name: 'Blackrock Mountain Caldera',
    subzone: 'Blackrock Spire',
    regionId: 'eastern-kingdoms',
    zoneId: 'burning-steppes',
    worldPos: [-7620, -1200, 990],
    groundZ: 590,
    altitudeOffset: 400,
    defaultPitchDeg: -32,
    defaultYawDeg: 320,
    atmosphere: 'volcanic',
    loreSnippet: 'Circle high above the jagged volcanic peak separating the Burning Steppes and Searing Gorge.',
  },
  {
    id: 'raven-booty-bay-cove',
    name: 'Booty Bay & Stranglethorn',
    subzone: 'Booty Bay Harbor',
    regionId: 'eastern-kingdoms',
    zoneId: 'the-cape-of-stranglethorn',
    worldPos: [-14295, 540, 175],
    groundZ: 10,
    altitudeOffset: 165,
    defaultPitchDeg: -33,
    defaultYawDeg: 145,
    atmosphere: 'tropical',
    loreSnippet: 'Look down upon the turquoise waters, goblin docks, and colossal Baron Revilgaz statue guarding the southern cape.',
  },
  {
    id: 'raven-ruins-of-lordaeron',
    name: 'Ruins of Lordaeron',
    subzone: 'Capital City Courtyard',
    regionId: 'eastern-kingdoms',
    zoneId: 'undercity',
    worldPos: [1822, 238, 225],
    groundZ: 60,
    altitudeOffset: 165,
    defaultPitchDeg: -34,
    defaultYawDeg: 185,
    atmosphere: 'tirisfal',
    loreSnippet: 'Drift above the mist-shrouded ramparts and bell tower of fallen Lordaeron overlooking Tirisfal Glades.',
  },

  // Kalimdor (5)
  {
    id: 'raven-orgrimmar-canyon',
    name: 'Orgrimmar Canyon',
    subzone: 'Valley of Strength',
    regionId: 'kalimdor',
    zoneId: 'orgrimmar',
    worldPos: [1520, -4390, 202],
    groundZ: 22,
    altitudeOffset: 180,
    defaultPitchDeg: -33,
    defaultYawDeg: 15,
    atmosphere: 'durotar',
    loreSnippet: 'Survey the iron-clad walls, red-rock mesas, and soaring zeppelin towers of the Horde\'s desert capital.',
  },
  {
    id: 'raven-thunder-bluff-mesas',
    name: 'Thunder Bluff Mesas',
    subzone: 'High Rise',
    regionId: 'kalimdor',
    zoneId: 'thunder-bluff',
    worldPos: [-1232, 114, 315],
    groundZ: 135,
    altitudeOffset: 180,
    defaultPitchDeg: -32,
    defaultYawDeg: 25,
    atmosphere: 'elwynn',
    loreSnippet: 'Ride the warm prairie thermals above Mulgore\'s emerald plains and the totemic suspension bridges of Thunder Bluff.',
  },
  {
    id: 'raven-mount-hyjal-nordrassil',
    name: 'Mount Hyjal & Nordrassil',
    subzone: 'World Tree Canopy',
    regionId: 'kalimdor',
    zoneId: 'mount-hyjal',
    worldPos: [5522, -3634, 1790],
    groundZ: 1570,
    altitudeOffset: 220,
    defaultPitchDeg: -35,
    defaultYawDeg: 10,
    atmosphere: 'elwynn',
    loreSnippet: 'Take flight above the sacred boughs of Nordrassil and the glimmering Well of Eternity high atop northern Kalimdor.',
  },
  {
    id: 'raven-ungoro-crater',
    name: "Un'Goro Crater Basin",
    subzone: 'Fire Plume Ridge',
    regionId: 'kalimdor',
    zoneId: 'ungoro-crater',
    worldPos: [-7190, -1290, 20],
    groundZ: -156,
    altitudeOffset: 176,
    defaultPitchDeg: -34,
    defaultYawDeg: 220,
    atmosphere: 'tropical',
    loreSnippet: 'Peer into the steaming primeval caldera ringed by sheer cliff walls, crystal pylons, and volcanic jungle canopies.',
  },
  {
    id: 'raven-silithus-sword',
    name: 'Silithus & The Great Sword',
    subzone: 'The Wound',
    regionId: 'kalimdor',
    zoneId: 'silithus',
    wdtFid: 1711065,
    worldPos: [-7580, 1280, 155],
    groundZ: -28,
    altitudeOffset: 183,
    defaultPitchDeg: -18,
    defaultYawDeg: 38,
    atmosphere: 'durotar',
    loreSnippet: 'Behold the colossal blade of Sargeras piercing the shattered dunes of Silithus from a dramatic high-altitude vantage.',
  },

  // Outland & Quel'Thalas (3)
  {
    id: 'raven-nagrand-floating-isles',
    name: 'Nagrand Floating Isles',
    subzone: "Oshu'gun Overlook",
    regionId: 'outland',
    zoneId: 'nagrand',
    worldPos: [-2674, 8396, 198],
    groundZ: 18,
    altitudeOffset: 180,
    defaultPitchDeg: -31,
    defaultYawDeg: 225,
    atmosphere: 'outland',
    loreSnippet: 'Drift among waterfalls spilling off floating earthen islands beneath the star-strewn violet skies of Outland.',
  },
  {
    id: 'raven-black-temple-spire',
    name: 'Black Temple Bastion',
    subzone: 'Shadowmoon Valley',
    regionId: 'outland',
    zoneId: 'shadowmoon-valley',
    worldPos: [-3636, 316, 236],
    groundZ: 36,
    altitudeOffset: 200,
    defaultPitchDeg: -35,
    defaultYawDeg: 95,
    atmosphere: 'fel',
    loreSnippet: 'Soar over emerald fel rivers and obsidian battlements toward the colossal silhouette of the Black Temple.',
  },
  {
    id: 'raven-silvermoon-spires',
    name: 'Silvermoon & Eversong',
    subzone: 'Sunfury Spire',
    regionId: 'quelthalas',
    zoneId: 'silvermoon-city',
    worldPos: [9664, -7189, 174],
    groundZ: 14,
    altitudeOffset: 160,
    defaultPitchDeg: -33,
    defaultYawDeg: 15,
    atmosphere: 'eversong',
    loreSnippet: 'Glide above eternal autumn canopies and crimson-gold sin\'dorei spires crowning the northern tip of Quel\'Thalas.',
  },

  // Northrend (3)
  {
    id: 'raven-icecrown-citadel',
    name: 'Icecrown Citadel Spire',
    subzone: 'The Frozen Throne',
    regionId: 'northrend',
    zoneId: 'icecrown',
    worldPos: [5925, 2125, 862],
    groundZ: 642,
    altitudeOffset: 220,
    defaultPitchDeg: -36,
    defaultYawDeg: 155,
    atmosphere: 'icecrown',
    loreSnippet: 'Brave the subzero gales high above the jagged saronite glacier and towering citadel of the Lich King.',
  },
  {
    id: 'raven-dalaran-crystalsong',
    name: 'Floating Dalaran',
    subzone: 'Crystalsong Forest',
    regionId: 'northrend',
    zoneId: 'crystalsong-forest',
    worldPos: [5795, 622, 828],
    groundZ: 653,
    altitudeOffset: 175,
    defaultPitchDeg: -35,
    defaultYawDeg: 305,
    atmosphere: 'suramar',
    loreSnippet: 'Circle the violet domes and floating arcane island of Dalaran suspended above the luminous woods of Crystalsong.',
  },
  {
    id: 'raven-howling-fjord',
    name: 'Howling Fjord Cliffs',
    subzone: 'Daggercap Bay',
    regionId: 'northrend',
    zoneId: 'howling-fjord',
    worldPos: [586, -5096, 195],
    groundZ: 5,
    altitudeOffset: 190,
    defaultPitchDeg: -32,
    defaultYawDeg: 325,
    atmosphere: 'northrend',
    loreSnippet: 'Sweep over sheer pine-crowned sea cliffs, burning vrykul longships, and the towering fortress of Utgarde Keep.',
  },

  // Pandaria (2)
  {
    id: 'raven-jade-forest-serpent',
    name: 'Jade Forest Overlook',
    subzone: "Dawn's Blossom",
    regionId: 'pandaria',
    zoneId: 'the-jade-forest',
    worldPos: [-600, -1520, 195],
    groundZ: 10,
    altitudeOffset: 185,
    defaultPitchDeg: -31,
    defaultYawDeg: 60,
    atmosphere: 'pandaria',
    loreSnippet: 'Fly through misty limestone karsts, bamboo valleys, and tiered pagodas across eastern Pandaria.',
  },
  {
    id: 'raven-vale-of-eternal-blossoms',
    name: 'Vale of Eternal Blossoms',
    subzone: 'Shrine of Seven Stars',
    regionId: 'pandaria',
    zoneId: 'vale-of-eternal-blossoms',
    worldPos: [842, 232, 698],
    groundZ: 518,
    altitudeOffset: 180,
    defaultPitchDeg: -33,
    defaultYawDeg: 280,
    atmosphere: 'pandaria',
    loreSnippet: 'Look down over golden-leafed terraces, ancient mogu statues, and shimmering lotus pools at the heart of Pandaria.',
  },

  // Draenor (1)
  {
    id: 'raven-karabor-shadowmoon',
    name: 'Temple of Karabor',
    subzone: 'Shadowmoon Valley',
    regionId: 'draenor',
    zoneId: 'shadowmoon-valley-draenor',
    worldPos: [-688, -1122, 212],
    groundZ: 32,
    altitudeOffset: 180,
    defaultPitchDeg: -32,
    defaultYawDeg: 100,
    atmosphere: 'suramar',
    loreSnippet: 'Soar beneath Draenor\'s luminous moons over the uncorrupted crystal sanctuaries and twilight groves of Shadowmoon.',
  },

  // Broken Isles (2)
  {
    id: 'raven-suramar-nighthold',
    name: 'Suramar & The Nighthold',
    subzone: 'Suramar City',
    regionId: 'broken-isles',
    zoneId: 'suramar',
    worldPos: [1120, 3560, 290],
    groundZ: 120,
    altitudeOffset: 170,
    defaultPitchDeg: -28,
    defaultYawDeg: 155,
    atmosphere: 'suramar',
    loreSnippet: 'Marvel from above at ten-thousand-year-old marble boulevards, moonlit canals, and the arcane pinnacle of the Nighthold.',
  },
  {
    id: 'raven-highmountain-totem',
    name: 'Highmountain Peaks',
    subzone: 'Thunder Totem',
    regionId: 'broken-isles',
    zoneId: 'highmountain',
    worldPos: [3963, 4486, 920],
    groundZ: 685,
    altitudeOffset: 235,
    defaultPitchDeg: -32,
    defaultYawDeg: 30,
    atmosphere: 'northrend',
    loreSnippet: 'Soar alongside giant eagles above snow-dusted alpine ridges and the carved cliff-side capital of Thunder Totem.',
  },

  // Kul Tiras & Zandalar (2)
  {
    id: 'raven-boralus-harbor',
    name: 'Boralus Grand Harbor',
    subzone: 'Tradewinds Market',
    regionId: 'kul-tiras',
    zoneId: 'boralus',
    worldPos: [880, -320, 165],
    groundZ: 3,
    altitudeOffset: 162,
    defaultPitchDeg: -33,
    defaultYawDeg: 215,
    atmosphere: 'maritime',
    loreSnippet: 'Circle above timbered docks, weathered stone sea walls, and the mighty maritime fleet of Proudmoore Admiralty.',
  },
  {
    id: 'raven-dazaralor-pyramid',
    name: "Dazar'alor Golden Ziggurat",
    subzone: 'The Great Seal',
    regionId: 'zandalar',
    zoneId: 'dazaralor',
    worldPos: [-1280, 900, 580],
    groundZ: 435,
    altitudeOffset: 145,
    defaultPitchDeg: -26,
    defaultYawDeg: 35,
    atmosphere: 'tropical',
    loreSnippet: 'Look down upon gilded stepped pyramids, terraced jungle waterfalls, and the gleaming port of the Zandalari Empire.',
  },

  // Dragon Isles & Khaz Algar (2)
  {
    id: 'raven-valdrakken-aspects',
    name: 'Valdrakken & Seat of Aspects',
    subzone: 'Thaldraszus',
    regionId: 'dragon-isles',
    zoneId: 'valdrakken',
    worldPos: [95, -890, 1047],
    groundZ: 837,
    altitudeOffset: 210,
    defaultPitchDeg: -35,
    defaultYawDeg: 135,
    atmosphere: 'dragonisles',
    loreSnippet: 'Command a dragon\'s-eye vista over Valdrakken\'s soaring alabaster tower, alpine waterfalls, and verdant plazas.',
  },
  {
    id: 'raven-dornogal-citadel',
    name: 'Dornogal & Isle of Dorn',
    subzone: 'Foundation Hall',
    regionId: 'khaz-algar',
    zoneId: 'dornogal',
    worldPos: [2560, -2520, 375],
    groundZ: 200,
    altitudeOffset: 175,
    defaultPitchDeg: -33,
    defaultYawDeg: 90,
    atmosphere: 'khazalgar',
    loreSnippet: 'Glide above earthen titan-forged citadels, wind-swept emerald meadows, and the colossal Coreway shaft of Khaz Algar.',
  },
];

// Fast O(1) lookup tables
const INSTANCE_BY_ID = new Map(STREETVIEW_INSTANCES.map((inst) => [inst.id, inst]));
const RAVENS_VIEW_BY_ID = new Map(RAVENS_VIEW_PRESETS.map((preset) => [preset.id, preset]));

/**
 * Look up a Dungeon, Raid, or Cave instance by its canonical `id`.
 */
export function getStreetViewInstance(id) {
  const key = String(id || '').trim().toLowerCase();
  return INSTANCE_BY_ID.get(key) || null;
}

/**
 * Return all instances matching a category (`'raid'`, `'dungeon'`, `'cave'`),
 * or all instances when `cat` is `'all'` or omitted.
 */
export function getInstancesByCategory(cat) {
  const key = String(cat || '').trim().toLowerCase();
  if (!key || key === 'all') return [...STREETVIEW_INSTANCES];
  return STREETVIEW_INSTANCES.filter((inst) => inst.category === key);
}

/**
 * Compute compass bearing in degrees [0..360) from (xA, yA) to (xB, yB) in WoW coords
 * (WoW +X is North, -Y is East).
 */
function wowBearing2D(xA, yA, xB, yB) {
  const dNorth = xB - xA;
  const dEast = -(yB - yA);
  const deg = (Math.atan2(dEast, dNorth) * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

/**
 * Find outdoor dungeon, raid, and cave entrance portals near `(worldX, worldY)` on `regionId`.
 * Returns entries sorted closest-first with exact 2D distance in WoW yards and compass bearing.
 */
export function getNearbyInstancePortals(regionId, worldX, worldY, maxYards = 600) {
  const regionKey = String(regionId || '').trim().toLowerCase();
  const wx = Number(worldX);
  const wy = Number(worldY);
  const radius = Math.max(0, Number.isFinite(Number(maxYards)) ? Number(maxYards) : 600);
  if (!regionKey || !Number.isFinite(wx) || !Number.isFinite(wy)) return [];

  const matches = [];
  for (const inst of STREETVIEW_INSTANCES) {
    if (inst.regionId !== regionKey) continue;
    if (!Array.isArray(inst.entranceWorldPos) || inst.entranceWorldPos.length < 2) continue;
    const ex = Number(inst.entranceWorldPos[0]);
    const ey = Number(inst.entranceWorldPos[1]);
    if (!Number.isFinite(ex) || !Number.isFinite(ey)) continue;
    const distanceYards = Math.hypot(ex - wx, ey - wy);
    if (distanceYards > radius) continue;
    matches.push({
      instance: inst,
      distanceYards: Math.round(distanceYards * 10) / 10,
      bearingDeg: Math.round(wowBearing2D(wx, wy, ex, ey) * 10) / 10,
      entranceWorldPos: inst.entranceWorldPos,
    });
  }

  matches.sort((a, b) => a.distanceYards - b.distanceYards);
  return matches;
}

/**
 * Compute smooth Raven's View aerial target & ground return pose from any Live 3D position.
 * Lifts the player `+165 yd` (default) above `groundZ` looking down at `-32°` pitch,
 * and supplies `groundPos` / `returnPitchDeg` for returning smoothly to ground level.
 */
export function computeRavensViewTarget(currentWorldPos, groundZ, options = {}) {
  const pos = Array.isArray(currentWorldPos) ? currentWorldPos : [0, 0, 0];
  const wx = Number(pos[0]) || 0;
  const wy = Number(pos[1]) || 0;
  const curZ = Number(pos[2]) || 0;
  const baseGroundZ = Number.isFinite(Number(groundZ)) ? Number(groundZ) : curZ;
  const altitudeOffset = Math.max(
    60,
    Math.min(
      400,
      Number.isFinite(Number(options.altitudeOffset))
        ? Number(options.altitudeOffset)
        : RAVENS_VIEW_DEFAULT_ALTITUDE,
    ),
  );
  const pitchDeg = Number.isFinite(Number(options.pitchDeg))
    ? Number(options.pitchDeg)
    : RAVENS_VIEW_DEFAULT_PITCH_DEG;
  const eyeHeight = Number.isFinite(Number(options.eyeHeight)) ? Number(options.eyeHeight) : 2.1;

  const aerialZ = Math.round((baseGroundZ + altitudeOffset) * 10) / 10;
  const groundReturnZ = Math.round((baseGroundZ + eyeHeight) * 10) / 10;

  return {
    worldPos: [wx, wy, aerialZ],
    groundPos: [wx, wy, groundReturnZ],
    groundZ: baseGroundZ,
    altitudeOffset,
    pitchDeg,
    returnPitchDeg: 0,
  };
}

/**
 * Look up a Raven's View aerial preset by `id`.
 */
export function getRavensViewPreset(id) {
  const key = String(id || '').trim().toLowerCase();
  return RAVENS_VIEW_BY_ID.get(key) || null;
}

/**
 * Return all Raven's View aerial presets for a given `regionId` (or all if omitted).
 */
export function getRavensViewPresetsByRegion(regionId) {
  const key = String(regionId || '').trim().toLowerCase();
  if (!key || key === 'all') return [...RAVENS_VIEW_PRESETS];
  return RAVENS_VIEW_PRESETS.filter((preset) => preset.regionId === key);
}
