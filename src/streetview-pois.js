// Azeroth Street View — 3D & 360° World POI, Dungeon/Raid Portal, Resource Node,
// Treasure Chest, and Iconic NPC Overlay Engine.
//
// Zero heavy dependencies. Works identically in BOTH 360° Panorama mode and Live 3D mode
// using exact ENU perspective projection from observer (worldX, worldY, worldZ) + camera
// (yawDeg, pitchDeg, fov, width, height).

import { continentUvToCascWorld } from './streetview-world-coords.js';
import { CASC_REGION_ART_SUBRECTS } from './terrain-3d.js';
import { retailZones } from './retail-maps.js';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const MAX_VISIBLE_PINS = 16;

export const STREETVIEW_POI_CATEGORIES = [
  { id: 'landmark', label: 'Landmarks & Hubs', short: 'Landmarks', accent: '#67d8ff' },
  { id: 'portal', label: 'Dungeons & Raids', short: 'Portals', accent: '#c084fc' },
  { id: 'npc', label: 'Iconic NPCs', short: 'NPCs', accent: '#f6c453' },
  { id: 'chest', label: 'Treasures & Caches', short: 'Treasures', accent: '#f59e0b' },
  { id: 'resource', label: 'Herbs & Ore', short: 'Resources', accent: '#4ade80' },
];

export const DEFAULT_STREETVIEW_POI_CATEGORIES = ['landmark', 'portal', 'npc'];

// ============================================================================
// 1. CURATED ICONIC WARCRAFT NPCs (42 Legendary Figures & City Leaders)
// ============================================================================
export const ICONIC_STREETVIEW_NPCS = [
  // --- Eastern Kingdoms ---
  {
    id: 'npc-anduin-wrynn',
    name: 'King Anduin Wrynn',
    title: 'High King of the Alliance · Stormwind Keep',
    faction: 'alliance',
    regionId: 'eastern-kingdoms',
    worldX: -8443,
    worldY: 332,
    worldZ: 121,
    quote: 'A king must stand for peace, yet never falter when the realm calls for a blade.',
    category: 'npc',
  },
  {
    id: 'npc-general-marcus-jonathan',
    name: 'General Marcus Jonathan',
    title: 'High Commander of Stormwind Defense',
    faction: 'alliance',
    regionId: 'eastern-kingdoms',
    worldX: -8965,
    worldY: 512,
    worldZ: 96.5,
    quote: 'Walk proudly beneath the statues of the Sons of Lothar, citizen. Stormwind endures.',
    category: 'npc',
  },
  {
    id: 'npc-auctioneer-jaxon',
    name: 'Auctioneer Jaxon',
    title: 'Stormwind Trade District Auction House',
    faction: 'alliance',
    regionId: 'eastern-kingdoms',
    worldX: -8810,
    worldY: 655,
    worldZ: 95,
    quote: 'Step right up! Finest wares from Elwynn to Northrend, going once, going twice!',
    category: 'npc',
  },
  {
    id: 'npc-archbishop-benedictus',
    name: 'Bishop Farthing',
    title: 'Cathedral of Light · Stormwind',
    faction: 'alliance',
    regionId: 'eastern-kingdoms',
    worldX: -8574,
    worldY: 835,
    worldZ: 106.5,
    quote: 'May the Holy Light bless your path and shield your heart from the gathering dark.',
    category: 'npc',
  },
  {
    id: 'npc-marshal-dughan',
    name: 'Marshal Dughan',
    title: 'Commander of the Goldshire Guard',
    faction: 'alliance',
    regionId: 'eastern-kingdoms',
    worldX: -9465,
    worldY: 74,
    worldZ: 56.6,
    quote: 'Kobolds in the mines, gnolls in the woods—Goldshire always needs a steady sword.',
    category: 'npc',
  },
  {
    id: 'npc-innkeeper-farley',
    name: 'Innkeeper Farley',
    title: "Lion's Pride Innkeeper · Goldshire",
    faction: 'alliance',
    regionId: 'eastern-kingdoms',
    worldX: -9461,
    worldY: 14,
    worldZ: 57,
    quote: "Pull up a stool by the hearth! There's warm Stormwind Brie and cold ale waiting.",
    category: 'npc',
  },
  {
    id: 'npc-marshal-mcbride',
    name: 'Marshal McBride',
    title: 'Northshire Abbey Garrison Commander',
    faction: 'alliance',
    regionId: 'eastern-kingdoms',
    worldX: -8908,
    worldY: -133,
    worldZ: 82,
    quote: "Every hero of Stormwind begins with a single duty in Northshire's valley.",
    category: 'npc',
  },
  {
    id: 'npc-magni-bronzebeard',
    name: 'King Magni Bronzebeard',
    title: 'Council of Three Hammers · High Seat of Ironforge',
    faction: 'alliance',
    regionId: 'eastern-kingdoms',
    worldX: -4846,
    worldY: -1062,
    worldZ: 502.5,
    quote: 'Keep yer feet on the ground! The mountain remembers every oath forged in its fires.',
    category: 'npc',
  },
  {
    id: 'npc-brann-ironforge',
    name: 'Brann Bronzebeard',
    title: "Founder of the Explorers' League",
    faction: 'alliance',
    regionId: 'eastern-kingdoms',
    worldX: -4902,
    worldY: -966,
    worldZ: 502,
    quote: "There's Titan masonry buried beneath half this continent—grab yer pack!",
    category: 'npc',
  },
  {
    id: 'npc-mountaineer-barleybrew',
    name: 'Senator Barin Redstone',
    title: 'Ironforge Gate Warden',
    faction: 'alliance',
    regionId: 'eastern-kingdoms',
    worldX: -5014,
    worldY: -838,
    worldZ: 496,
    quote: 'No army has ever breached the Great Gates of Ironforge—nor will one ever try twice.',
    category: 'npc',
  },
  {
    id: 'npc-sylvanas-windrunner',
    name: 'Lady Sylvanas Windrunner',
    title: 'Banshee Queen · Royal Quarter of Undercity',
    faction: 'horde',
    regionId: 'eastern-kingdoms',
    worldX: 1592,
    worldY: 240,
    worldZ: -43,
    quote: 'What joy is there in this curse? We are the Forsaken. We will slaughter anyone who stands in our way.',
    category: 'npc',
  },
  {
    id: 'npc-executor-zygot',
    name: 'Executor Arren',
    title: 'Deathguard of Ruins of Lordaeron',
    faction: 'horde',
    regionId: 'eastern-kingdoms',
    worldX: 1846,
    worldY: 238,
    worldZ: 60.5,
    quote: 'Listen closely beneath the shattered bell—you can still hear the fall of a kingdom.',
    category: 'npc',
  },
  {
    id: 'npc-baron-revilgaz',
    name: 'Baron Revilgaz',
    title: 'Trade Prince & Master of Booty Bay',
    faction: 'neutral',
    regionId: 'eastern-kingdoms',
    worldX: -14412,
    worldY: 476,
    worldZ: 36.5,
    quote: "Time is money, friend! Keep your blades sheathed in my harbor or pay the bruisers' tax.",
    category: 'npc',
  },
  {
    id: 'npc-fleet-master-seahorn',
    name: 'Fleet Master Seahorn',
    title: 'Blackwater Raiders Quartermaster',
    faction: 'neutral',
    regionId: 'eastern-kingdoms',
    worldX: -14358,
    worldY: 505,
    worldZ: 16,
    quote: 'The Bloodsail Buccaneers think they own the cape—one good broadside says otherwise.',
    category: 'npc',
  },
  {
    id: 'npc-tirion-fordring',
    name: 'Highlord Tirion Fordring',
    title: "Leader of the Argent Crusade · Light's Hope Chapel",
    faction: 'neutral',
    regionId: 'eastern-kingdoms',
    worldX: 2294,
    worldY: -5318,
    worldZ: 86.2,
    quote: 'Beneath this humble chapel rest a thousand heroes of the Light. The Scourge shall never claim it.',
    category: 'npc',
  },
  {
    id: 'npc-archmage-alturus',
    name: 'Archmage Alturus',
    title: 'Violet Eye Observer · Karazhan',
    faction: 'neutral',
    regionId: 'eastern-kingdoms',
    worldX: -11104,
    worldY: -2002,
    worldZ: 49.5,
    quote: "Medivh's spire twists space itself—every leyline in Deadwind Pass converges beyond those doors.",
    category: 'npc',
  },
  {
    id: 'npc-watch-commander-relthorn',
    name: 'Watch Commander Relthorn',
    title: 'Nethergarde Vanguard · The Dark Portal',
    faction: 'neutral',
    regionId: 'eastern-kingdoms',
    worldX: -11860,
    worldY: -3206,
    worldZ: -20,
    quote: 'Stand firm before the Stair of Destiny. Beyond that emerald rift lies shattered Outland.',
    category: 'npc',
  },

  // --- Quel'Thalas ---
  {
    id: 'npc-lorthemar-theron',
    name: "Regent Lord Lor'themar Theron",
    title: "Regent Lord of Quel'Thalas · Sunfury Spire",
    faction: 'horde',
    regionId: 'quelthalas',
    worldX: 9992,
    worldY: -7104,
    worldZ: 48,
    quote: "Anar'alah belore. Quel'Thalas has survived the Scourge, the Legion, and the Void—and still it shines.",
    category: 'npc',
  },
  {
    id: 'npc-lady-liadrin',
    name: 'Lady Liadrin',
    title: 'Blood Knight Matriarch · Silvermoon City',
    faction: 'horde',
    regionId: 'quelthalas',
    worldX: 9642,
    worldY: -7164,
    worldZ: 15,
    quote: 'By the reborn Sunwell, the Blood Knights stand eternal vigil over Silvermoon.',
    category: 'npc',
  },

  // --- Kalimdor ---
  {
    id: 'npc-thrall',
    name: 'Thrall',
    title: 'Son of Durotan · Grommash Hold',
    faction: 'horde',
    regionId: 'kalimdor',
    worldX: 1668,
    worldY: -4370,
    worldZ: 21,
    quote: "Lok'tar ogar! The spirits of earth and storm forged this city—honor keeps it standing.",
    category: 'npc',
  },
  {
    id: 'npc-varok-saurfang',
    name: 'High Overlord Saurfang',
    title: 'Champion of the Horde · Orgrimmar Gates',
    faction: 'horde',
    regionId: 'kalimdor',
    worldX: 1458,
    worldY: -4385,
    worldZ: 25,
    quote: 'Strength and honor are not given—they are earned in the dust before these iron gates.',
    category: 'npc',
  },
  {
    id: 'npc-eitrigg',
    name: 'Eitrigg',
    title: 'Veteran Advisor of the Horde · Valley of Strength',
    faction: 'horde',
    regionId: 'kalimdor',
    worldX: 1654,
    worldY: -4392,
    worldZ: 19,
    quote: 'Blood and thunder! Remember the old ways even as the Horde builds a new future.',
    category: 'npc',
  },
  {
    id: 'npc-mankrik',
    name: 'Mankrik',
    title: 'Barrens Outrunner · The Crossroads',
    faction: 'horde',
    regionId: 'kalimdor',
    worldX: -432,
    worldY: -2632,
    worldZ: 96,
    quote: 'If you ride south across the Barrens, traveler, keep watch for quilboar raiding parties.',
    category: 'npc',
  },
  {
    id: 'npc-baine-bloodhoof',
    name: 'High Chieftain Baine Bloodhoof',
    title: 'High Chieftain of the Tauren · Thunder Bluff',
    faction: 'horde',
    regionId: 'kalimdor',
    worldX: -1274,
    worldY: 128,
    worldZ: 134.8,
    quote: 'Walk with the Earth Mother, friend. From these high mesas, all of Mulgore breathes as one.',
    category: 'npc',
  },
  {
    id: 'npc-cairne-bloodhoof',
    name: 'Memorial of Cairne Bloodhoof',
    title: 'Founder of Thunder Bluff · High Rise',
    faction: 'horde',
    regionId: 'kalimdor',
    worldX: -1290,
    worldY: 152,
    worldZ: 134.5,
    quote: 'Take heart, young one. The winds of the plains carry the wisdom of those who came before.',
    category: 'npc',
  },
  {
    id: 'npc-tyrande-whisperwind',
    name: 'Tyrande Whisperwind',
    title: 'High Priestess of Elune · Temple of the Moon',
    faction: 'alliance',
    regionId: 'kalimdor',
    worldX: 9958,
    worldY: 2556,
    worldZ: 1318,
    quote: "Elune-Adore. Beneath Teldrassil's silver boughs, the light of the Mother Moon never fades.",
    category: 'npc',
  },
  {
    id: 'npc-malfurion-stormrage',
    name: 'Malfurion Stormrage',
    title: 'Archdruid of the Cenarion Circle · Nordrassil',
    faction: 'alliance',
    regionId: 'kalimdor',
    worldX: 5538,
    worldY: -3614,
    worldZ: 1571,
    quote: 'Nature itself rose here at Mount Hyjal to cast down Archimonde and preserve the World Tree.',
    category: 'npc',
  },
  {
    id: 'npc-marin-noggenfogger',
    name: 'Baron Marin Noggenfogger',
    title: 'Trade Baron of Gadgetzan',
    faction: 'neutral',
    regionId: 'kalimdor',
    worldX: -7152,
    worldY: -3772,
    worldZ: 9,
    quote: 'Care for a genuine Noggenfogger Elixir? Side effects may include shrinking or sudden levitation!',
    category: 'npc',
  },
  {
    id: 'npc-chromie',
    name: 'Chromie',
    title: 'Ambassador of the Bronze Dragonflight · Caverns of Time',
    faction: 'neutral',
    regionId: 'kalimdor',
    worldX: -8205,
    worldY: -4686,
    worldZ: 19,
    quote: "Oh, hello again—or is this the first time we've met? Timeways get so wonderfully tangled down here!",
    category: 'npc',
  },

  // --- Outland ---
  {
    id: 'npc-adal',
    name: "A'dal",
    title: "Prime Naaru of the Sha'tar · Terrace of Light",
    faction: 'neutral',
    regionId: 'outland',
    worldX: -1863,
    worldY: 5430,
    worldZ: -8,
    quote: 'The Light does not forsake those who seek refuge amid the shattered skies of Outland.',
    category: 'npc',
  },
  {
    id: 'npc-khadgar-shattrath',
    name: 'Archmage Khadgar',
    title: 'Sons of Lothar · Shattrath City',
    faction: 'neutral',
    regionId: 'outland',
    worldX: -1886,
    worldY: 5412,
    worldZ: -12,
    quote: 'Welcome to Shattrath, champion. Take a tour of the city—though my arcane servant walks rather slowly.',
    category: 'npc',
  },
  {
    id: 'npc-akama',
    name: 'Akama',
    title: 'Elder Sage of the Ashtongue · Black Temple',
    faction: 'neutral',
    regionId: 'outland',
    worldX: -3622,
    worldY: 336,
    worldZ: 36.5,
    quote: 'Once this was the sacred Temple of Karabor. One day the Light will cleanse its halls again.',
    category: 'npc',
  },

  // --- Northrend ---
  {
    id: 'npc-rhonin',
    name: 'Rhonin',
    title: 'Leader of the Kirin Tor · Violet Citadel',
    faction: 'neutral',
    regionId: 'northrend',
    worldX: 5808,
    worldY: 638,
    worldZ: 654,
    quote: 'Citizens of Dalaran! Raise your eyes to the skies and observe the power of unity.',
    category: 'npc',
  },
  {
    id: 'npc-khadgar-dalaran',
    name: 'Archmage Khadgar',
    title: 'Council of Six · Dalaran Runeweaver Square',
    faction: 'neutral',
    regionId: 'northrend',
    worldX: 5772,
    worldY: 655,
    worldZ: 654,
    quote: 'Knowledge is the sharpest weapon against both the Scourge and the Burning Legion.',
    category: 'npc',
  },
  {
    id: 'npc-alexstrasza-wyrmrest',
    name: 'Alexstrasza the Life-Binder',
    title: 'Queen of the Dragons · Wyrmrest Temple',
    faction: 'neutral',
    regionId: 'northrend',
    worldX: 3556,
    worldY: 278,
    worldZ: 48,
    quote: 'All dragonflights meet beneath this frozen spire to safeguard every living spark on Azeroth.',
    category: 'npc',
  },
  {
    id: 'npc-bolvar-fordragon',
    name: 'Highlord Bolvar Fordragon',
    title: 'Argent Vanguard · Icecrown Citadel Gates',
    faction: 'neutral',
    regionId: 'northrend',
    worldX: 5882,
    worldY: 2110,
    worldZ: 642,
    quote: 'Beyond these saronite spires sits the Frozen Throne. Steel your resolve before you ascend.',
    category: 'npc',
  },
  {
    id: 'npc-brann-ulduar',
    name: 'Brann Bronzebeard',
    title: 'Ulduar Expedition Leader · Storm Peaks',
    faction: 'neutral',
    regionId: 'northrend',
    worldX: 9244,
    worldY: -1104,
    worldZ: 1217,
    quote: 'By the Makers! Look at the scale of those Titan Keepers—mind the iron dwarves!',
    category: 'npc',
  },

  // --- Pandaria, Broken Isles, Kul Tiras, Zandalar, Dragon Isles, Khaz Algar ---
  {
    id: 'npc-lorewalker-cho',
    name: 'Lorewalker Cho',
    title: 'Keeper of Pandaren History · The Jade Forest',
    faction: 'neutral',
    regionId: 'pandaria',
    worldX: -586,
    worldY: -1508,
    worldZ: 11,
    quote: 'Slow down! Life is to be savored—come hear the tale of the mists and the last emperor.',
    category: 'npc',
  },
  {
    id: 'npc-chen-stormstout',
    name: 'Chen Stormstout',
    title: 'Legendary Brewmaster · Halfhill Market',
    faction: 'neutral',
    regionId: 'pandaria',
    worldX: -224,
    worldY: 618,
    worldZ: 169,
    quote: 'What is worth fighting for? Good soil, good company, and a properly aged Stormstout brew!',
    category: 'npc',
  },
  {
    id: 'npc-thalyssra',
    name: 'First Arcanist Thalyssra',
    title: 'Leader of the Nightborne · Suramar Promenade',
    faction: 'horde',
    regionId: 'broken-isles',
    worldX: 1336,
    worldY: 3648,
    worldZ: 49,
    quote: 'For ten thousand years Suramar lay beneath an arcane dome—now we step back into the starlight.',
    category: 'npc',
  },
  {
    id: 'npc-jaina-proudmoore',
    name: 'Lord Admiral Jaina Proudmoore',
    title: 'Ruler of Kul Tiras · Boralus Harbor',
    faction: 'alliance',
    regionId: 'kul-tiras',
    worldX: 1124,
    worldY: -1372,
    worldZ: 14,
    quote: 'Beware the Daughter of the Sea—yet know that Kul Tiras stands steadfast with the Alliance.',
    category: 'npc',
  },
  {
    id: 'npc-queen-talanji',
    name: 'Queen Talanji',
    title: "Ruler of the Zandalari Empire · Dazar'alor",
    faction: 'horde',
    regionId: 'zandalar',
    worldX: -1092,
    worldY: 818,
    worldZ: 497,
    quote: 'Zandalar forever! The loa watch over every golden step of the Great Seal.',
    category: 'npc',
  },
  {
    id: 'npc-alexstrasza-valdrakken',
    name: 'Alexstrasza the Life-Binder',
    title: 'Queen of the Dragons · Seat of the Aspects',
    faction: 'neutral',
    regionId: 'dragon-isles',
    worldX: 118,
    worldY: -876,
    worldZ: 839,
    quote: 'Welcome to Valdrakken, mortal friend. From this perch all five flights watch over the skies.',
    category: 'npc',
  },
  {
    id: 'npc-moira-dornogal',
    name: 'Councilward Merrix',
    title: 'Council of Dornogal · Foundation Hall',
    faction: 'neutral',
    regionId: 'khaz-algar',
    worldX: 2584,
    worldY: -2508,
    worldZ: 201,
    quote: 'Stone remembers what flesh forgets. Welcome to Dornogal, forged by Earthen hands.',
    category: 'npc',
  },
  {
    id: 'npc-alleria-hallowfall',
    name: 'Alleria Windrunner',
    title: 'Champion of the Void · Mereldar, Hallowfall',
    faction: 'alliance',
    regionId: 'khaz-algar',
    worldX: -1206,
    worldY: -1030,
    worldZ: 49,
    quote: "Watch Beledar's shift in the cavern sky—when the crystal darkens, the shadows stir.",
    category: 'npc',
  },
];

// ============================================================================
// 2. CURATED ICONIC TREASURE CHESTS, ARCANE CACHES & GATHERING CLUSTERS (32)
// ============================================================================
export const ICONIC_STREETVIEW_CHESTS_AND_RESOURCES = [
  // --- Treasure Chests & Arcane Caches (16) ---
  {
    id: 'chest-elwynn-defias-stash',
    name: 'Defias Smuggler Stashbox',
    subtitle: 'Battered Chest · Crystal Lake Shore',
    kind: 'chest',
    regionId: 'eastern-kingdoms',
    worldX: -9532,
    worldY: -94,
    worldZ: 72,
    lootHint: 'Red Defias Bandana, Minor Healing Potions & Linen Bolts',
  },
  {
    id: 'chest-stormwind-royal-cache',
    name: 'Royal Treasury Supply Coffer',
    subtitle: 'Gilded Chest · Stormwind Canal',
    kind: 'chest',
    regionId: 'eastern-kingdoms',
    worldX: -8856,
    worldY: 604,
    worldZ: 94,
    lootHint: 'Stormwind Signet, Silver Coins & Artisan Crafting Reagents',
  },
  {
    id: 'chest-ironforge-tinker-box',
    name: 'Gnomish Tinkering Strongbox',
    subtitle: 'Reinforced Chest · Ironforge Commons',
    kind: 'chest',
    regionId: 'eastern-kingdoms',
    worldX: -4948,
    worldY: -922,
    worldZ: 502,
    lootHint: 'Bronze Tube, Schematic: Mechanical Squirrel & Rough Blasting Powder',
  },
  {
    id: 'chest-booty-bay-buccaneer',
    name: 'Sunken Buccaneer Strongbox',
    subtitle: 'Barnacled Chest · Booty Bay Docks',
    kind: 'chest',
    regionId: 'eastern-kingdoms',
    worldX: -14266,
    worldY: 562,
    worldZ: 10.5,
    lootHint: "Bloodsail Captain's Rum, Doubloons & Green Hills of Stranglethorn Page",
  },
  {
    id: 'chest-lordaeron-footlocker',
    name: 'Lordaeron Royal Footlocker',
    subtitle: 'Ancient Chest · Courtyard Ruins',
    kind: 'chest',
    regionId: 'eastern-kingdoms',
    worldX: 1802,
    worldY: 262,
    worldZ: 60,
    lootHint: 'Tarnished Silver Locket, Grave Moss & Forsaken Heraldry',
  },
  {
    id: 'chest-karazhan-arcane-trunk',
    name: "Guardian's Forgotten Reliquary",
    subtitle: 'Arcane Cache · Deadwind Pass',
    kind: 'chest',
    regionId: 'eastern-kingdoms',
    worldX: -11138,
    worldY: -1984,
    worldZ: 49,
    lootHint: 'Netherweave Tome, Arcane Dust & Violet Signet Fragment',
  },
  {
    id: 'chest-silvermoon-reliquary',
    name: 'Sunfury Arcane Reliquary',
    subtitle: 'Enchanted Cache · Silvermoon Bazaar',
    kind: 'chest',
    regionId: 'quelthalas',
    worldX: 9684,
    worldY: -7210,
    worldZ: 14.5,
    lootHint: "Mana Crystal Shard, Quel'Thalas Silk & Sparkling Eversong Wine",
  },
  {
    id: 'chest-orgrimmar-war-chest',
    name: 'Kor’kron Ironbound War Chest',
    subtitle: 'Iron Chest · Valley of Strength',
    kind: 'chest',
    regionId: 'kalimdor',
    worldX: 1602,
    worldY: -4428,
    worldZ: 18.5,
    lootHint: 'Orgrimmar Battle Standard, Heavy Stone & Spiced Wolf Meat',
  },
  {
    id: 'chest-thunder-bluff-coffer',
    name: 'Spirit-Carved Totem Coffer',
    subtitle: 'Carved Chest · Thunder Bluff High Rise',
    kind: 'chest',
    regionId: 'kalimdor',
    worldX: -1208,
    worldY: 96,
    worldZ: 134.5,
    lootHint: 'Earthmother Blessing Charm, Thunderhorn Water & Wild Feather',
  },
  {
    id: 'chest-shattrath-shatar-cache',
    name: "Sha'tar Light-Forged Cache",
    subtitle: 'Crystalline Chest · Terrace of Light',
    kind: 'chest',
    regionId: 'outland',
    worldX: -1838,
    worldY: 5452,
    worldZ: -12,
    lootHint: 'Mark of Sargeras, Arcane Tome & Naaru Chime Shard',
  },
  {
    id: 'chest-dalaran-kirin-tor',
    name: 'Kirin Tor Arcane Cache',
    subtitle: 'Floating Chest · Runeweaver Square',
    kind: 'chest',
    regionId: 'northrend',
    worldX: 5822,
    worldY: 604,
    worldZ: 653.5,
    lootHint: 'Dalaran Gold Coin, Infinite Dust & Enchanted Parchment',
  },
  {
    id: 'chest-icecrown-argent-crate',
    name: 'Argent Vanguard Supply Crate',
    subtitle: 'Frostbound Chest · Icecrown Citadel Gates',
    kind: 'chest',
    regionId: 'northrend',
    worldX: 5948,
    worldY: 2144,
    worldZ: 642,
    lootHint: 'Crusader Emblem, Frostweave Bandages & Saronite Shards',
  },
  {
    id: 'chest-pandaria-jade-coffer',
    name: 'Ancient Pandaren Jade Coffer',
    subtitle: 'Hidden Treasure · Jade Forest Valley',
    kind: 'chest',
    regionId: 'pandaria',
    worldX: -626,
    worldY: -1546,
    worldZ: 10.5,
    lootHint: 'Carved Jade Figurine, Spirit of Harmony & Silk Tea Pouch',
  },
  {
    id: 'chest-suramar-leyline-cache',
    name: 'Nightborne Leyline Cache',
    subtitle: 'Arcane Treasure · Suramar Promenade',
    kind: 'chest',
    regionId: 'broken-isles',
    worldX: 1286,
    worldY: 3604,
    worldZ: 48.5,
    lootHint: 'Ancient Mana Crystal, Arcwine Vintage & Shal’dorei Silk',
  },
  {
    id: 'chest-valdrakken-aspect-hoard',
    name: "Dragonscale Explorer's Hoard",
    subtitle: 'Gilded Cache · Valdrakken Terrace',
    kind: 'chest',
    regionId: 'dragon-isles',
    worldX: 72,
    worldY: -864,
    worldZ: 837.5,
    lootHint: 'Dragon Isles Supplies, Awakened Order & Relic Fragment',
  },
  {
    id: 'chest-dornogal-titan-coffer',
    name: 'Earthen Titan-Forged Coffer',
    subtitle: 'Runic Chest · Dornogal Foundation Hall',
    kind: 'chest',
    regionId: 'khaz-algar',
    worldX: 2536,
    worldY: -2548,
    worldZ: 200.5,
    lootHint: 'Resonance Crystals, Valorstones & Inscribed Earthen Tablet',
  },

  // --- Curated Herb Clusters (8) ---
  {
    id: 'res-elwynn-peacebloom',
    name: 'Peacebloom & Silverleaf Patch',
    subtitle: 'Herbalism Node · Goldshire Road',
    kind: 'herb',
    regionId: 'eastern-kingdoms',
    worldX: -9412,
    worldY: 94,
    worldZ: 56.5,
    lootHint: 'Herbalism (1) · Yields Peacebloom & Silverleaf',
  },
  {
    id: 'res-booty-bay-stranglekelp',
    name: 'Stranglekelp & Briarthorn Shoal',
    subtitle: 'Herbalism Node · Stranglethorn Coast',
    kind: 'herb',
    regionId: 'eastern-kingdoms',
    worldX: -14328,
    worldY: 572,
    worldZ: 8,
    lootHint: 'Herbalism (85) · Yields Stranglekelp & Kingsblood',
  },
  {
    id: 'res-mulgore-earthroot',
    name: 'Earthroot & Mageroyal Meadow',
    subtitle: 'Herbalism Node · Thunder Bluff Mesas',
    kind: 'herb',
    regionId: 'kalimdor',
    worldX: -1258,
    worldY: 82,
    worldZ: 134,
    lootHint: 'Herbalism (15) · Yields Earthroot & Mageroyal',
  },
  {
    id: 'res-hyjal-sungrass',
    name: 'Cinderbloom & Sungrass Grove',
    subtitle: 'Herbalism Node · Mount Hyjal Nordrassil',
    kind: 'herb',
    regionId: 'kalimdor',
    worldX: 5492,
    worldY: -3662,
    worldZ: 1570,
    lootHint: 'Herbalism (425) · Yields Cinderbloom & Volatile Life',
  },
  {
    id: 'res-northrend-lichbloom',
    name: 'Lichbloom & Icethorn Outcrop',
    subtitle: 'Herbalism Node · Crystalsong & Icecrown',
    kind: 'herb',
    regionId: 'northrend',
    worldX: 5718,
    worldY: 614,
    worldZ: 156,
    lootHint: 'Herbalism (425) · Yields Lichbloom & Frost Lotus',
  },
  {
    id: 'res-pandaria-greentea',
    name: 'Green Tea Leaf Terrace',
    subtitle: 'Herbalism Node · Dawn’s Blossom',
    kind: 'herb',
    regionId: 'pandaria',
    worldX: -574,
    worldY: -1494,
    worldZ: 10.5,
    lootHint: 'Herbalism (500) · Yields Green Tea Leaf & Golden Lotus',
  },
  {
    id: 'res-suramar-starlight-rose',
    name: 'Starlight Rose Cluster',
    subtitle: 'Herbalism Node · Suramar Gardens',
    kind: 'herb',
    regionId: 'broken-isles',
    worldX: 1342,
    worldY: 3602,
    worldZ: 48,
    lootHint: 'Herbalism · Yields Starlight Rose & Starlight Rosedust',
  },
  {
    id: 'res-dragon-isles-hochenblume',
    name: 'Hochenblume & Writhebark Bloom',
    subtitle: 'Herbalism Node · Waking Shores',
    kind: 'herb',
    regionId: 'dragon-isles',
    worldX: 3082,
    worldY: -4202,
    worldZ: 224,
    lootHint: 'Dragon Isles Herbalism · Yields Hochenblume & Rousing Order',
  },

  // --- Curated Ore Deposits (8) ---
  {
    id: 'res-elwynn-copper-vein',
    name: 'Copper Vein Ridge',
    subtitle: 'Mining Node · Elwynn Crystal Lake',
    kind: 'ore',
    regionId: 'eastern-kingdoms',
    worldX: -9594,
    worldY: -146,
    worldZ: 72.5,
    lootHint: 'Mining (1) · Yields Copper Ore, Rough Stone & Malachite',
  },
  {
    id: 'res-dun-morogh-tin-vein',
    name: 'Silver & Iron Mountain Seam',
    subtitle: 'Mining Node · Ironforge Approach',
    kind: 'ore',
    regionId: 'eastern-kingdoms',
    worldX: -5076,
    worldY: -788,
    worldZ: 495,
    lootHint: 'Mining (75) · Yields Silver Ore, Tin Ore & Coarse Stone',
  },
  {
    id: 'res-blackrock-dark-iron',
    name: 'Rich Dark Iron Deposit',
    subtitle: 'Mining Node · Blackrock Mountain Pass',
    kind: 'ore',
    regionId: 'eastern-kingdoms',
    worldX: -7494,
    worldY: -1112,
    worldZ: 240.5,
    lootHint: 'Mining (230) · Yields Dark Iron Ore, Blood of the Mountain & Black Diamond',
  },
  {
    id: 'res-durotar-copper-vein',
    name: 'Canyon Copper Deposit',
    subtitle: 'Mining Node · Orgrimmar Front Gate',
    kind: 'ore',
    regionId: 'kalimdor',
    worldX: 1336,
    worldY: -4340,
    worldZ: 26,
    lootHint: 'Mining (1) · Yields Copper Ore & Tigerseye',
  },
  {
    id: 'res-outland-fel-iron',
    name: 'Fel Iron & Khorium Vein',
    subtitle: 'Mining Node · Stair of Destiny',
    kind: 'ore',
    regionId: 'outland',
    worldX: -222,
    worldY: 1158,
    worldZ: 42.5,
    lootHint: 'Outland Mining (300) · Yields Fel Iron Ore & Mote of Fire',
  },
  {
    id: 'res-northrend-saronite',
    name: 'Rich Saronite & Titanium Seam',
    subtitle: 'Mining Node · Ulduar Terrace',
    kind: 'ore',
    regionId: 'northrend',
    worldX: 9190,
    worldY: -1146,
    worldZ: 1216,
    lootHint: 'Northrend Mining (450) · Yields Titanium Ore & Crystallized Earth',
  },
  {
    id: 'res-pandaria-ghost-iron',
    name: 'Rich Ghost Iron Deposit',
    subtitle: 'Mining Node · Halfhill Overlook',
    kind: 'ore',
    regionId: 'pandaria',
    worldX: -268,
    worldY: 578,
    worldZ: 168.5,
    lootHint: 'Pandaria Mining · Yields Ghost Iron Ore & Wild Jade',
  },
  {
    id: 'res-khaz-algar-bismuth',
    name: 'Rich Bismuth & Aqirite Seam',
    subtitle: 'Mining Node · Isle of Dorn',
    kind: 'ore',
    regionId: 'khaz-algar',
    worldX: 2594,
    worldY: -2556,
    worldZ: 200,
    lootHint: 'Khaz Algar Mining · Yields Bismuth & Null Stone Sliver',
  },
];

// ============================================================================
// 3. CURATED ICONIC DUNGEON & RAID PORTALS (18 Major Instance Entrances)
// ============================================================================
export const ICONIC_STREETVIEW_PORTALS = [
  {
    id: 'portal-the-stockade',
    portalId: 'the-stockade',
    name: 'The Stockade',
    title: '5-Player Dungeon · Stormwind Canals',
    kind: 'dungeon',
    faction: 'alliance',
    regionId: 'eastern-kingdoms',
    worldX: -8766,
    worldY: 845,
    worldZ: 97.6,
    quote: 'A high-security prison beneath Stormwind Canals shaken by a Defias and Hogger riot.',
  },
  {
    id: 'portal-blackrock-depths',
    portalId: 'blackrock-depths',
    name: 'Blackrock Depths & Molten Core',
    title: 'Dungeon & 40-Player Raid Hub · Blackrock Mountain',
    kind: 'raid',
    faction: 'neutral',
    regionId: 'eastern-kingdoms',
    worldX: -7516,
    worldY: -1042,
    worldZ: 242,
    quote: 'Descend into Shadowforge City and the fiery domain of Ragnaros the Firelord.',
  },
  {
    id: 'portal-karazhan',
    portalId: 'karazhan',
    name: 'Karazhan',
    title: '10-Player Raid & Mega-Dungeon · Deadwind Pass',
    kind: 'raid',
    faction: 'neutral',
    regionId: 'eastern-kingdoms',
    worldX: -11113,
    worldY: -2010,
    worldZ: 49.5,
    quote: 'The haunted ivory tower of the Last Guardian Medivh, teeming with arcane echoes.',
  },
  {
    id: 'portal-ragefire-chasm',
    portalId: 'ragefire-chasm',
    name: 'Ragefire Chasm',
    title: '5-Player Dungeon · Cleft of Shadow, Orgrimmar',
    kind: 'dungeon',
    faction: 'horde',
    regionId: 'kalimdor',
    worldX: 1807,
    worldY: -4404,
    worldZ: -18,
    quote: 'Volcanic caverns directly beneath Orgrimmar where Shadow Council cultists lurk.',
  },
  {
    id: 'portal-caverns-of-time',
    portalId: 'the-culling-of-stratholme',
    name: 'Caverns of Time Sanctum',
    title: 'Dungeon & Raid Timeways · Tanaris',
    kind: 'dungeon',
    faction: 'neutral',
    regionId: 'kalimdor',
    worldX: -8220,
    worldY: -4712,
    worldZ: 18.5,
    quote: 'Step into the Bronze Dragonflight timeways: Stratholme, Hyjal Summit & Dragon Soul.',
  },
  {
    id: 'portal-ahnqiraj',
    portalId: 'temple-of-ahnqiraj',
    name: "Temple of Ahn'Qiraj",
    title: '40-Player Raid · Silithus',
    kind: 'raid',
    faction: 'neutral',
    regionId: 'kalimdor',
    worldX: -8240,
    worldY: 1990,
    worldZ: 129,
    quote: "Behind the Scarab Wall sleeps C'Thun and the Qiraji legions.",
  },
  {
    id: 'portal-black-temple',
    portalId: 'black-temple',
    name: 'Black Temple',
    title: '25-Player Raid · Shadowmoon Valley',
    kind: 'raid',
    faction: 'neutral',
    regionId: 'outland',
    worldX: -3640,
    worldY: 317,
    worldZ: 36.5,
    quote: 'Storm the shattered citadel of Illidan Stormrage, Lord of Outland.',
  },
  {
    id: 'portal-tempest-keep',
    portalId: 'the-eye',
    name: 'Tempest Keep: The Eye',
    title: '25-Player Raid · Netherstorm',
    kind: 'raid',
    faction: 'neutral',
    regionId: 'outland',
    worldX: 3088,
    worldY: 1384,
    worldZ: 190,
    quote: "The crystalline naaru fortress seized by Prince Kael'thas Sunstrider.",
  },
  {
    id: 'portal-violet-hold',
    portalId: 'the-violet-hold',
    name: 'The Violet Hold',
    title: '5-Player Dungeon · Dalaran',
    kind: 'dungeon',
    faction: 'neutral',
    regionId: 'northrend',
    worldX: 5694,
    worldY: 502,
    worldZ: 653,
    quote: 'Arcane prison of the Kirin Tor holding dangerous beasts and Blue Dragonflight infiltrators.',
  },
  {
    id: 'portal-icecrown-citadel',
    portalId: 'icecrown-citadel',
    name: 'Icecrown Citadel',
    title: '10/25-Player Raid · Icecrown Glacier',
    kind: 'raid',
    faction: 'neutral',
    regionId: 'northrend',
    worldX: 5790,
    worldY: 2071,
    worldZ: 636,
    quote: 'Ascend the Frozen Throne and confront the Lich King atop the spire of Icecrown.',
  },
  {
    id: 'portal-obsidian-sanctum',
    portalId: 'the-obsidian-sanctum',
    name: 'Chamber of Aspects',
    title: 'Obsidian & Ruby Sanctum Raids · Wyrmrest Temple',
    kind: 'raid',
    faction: 'neutral',
    regionId: 'northrend',
    worldX: 3538,
    worldY: 266,
    worldZ: -110,
    quote: 'Beneath Wyrmrest Temple lie the hidden sanctums of the five Dragonflights.',
  },
  {
    id: 'portal-ulduar',
    portalId: 'ulduar',
    name: 'Ulduar',
    title: '10/25-Player Raid · The Storm Peaks',
    kind: 'raid',
    faction: 'neutral',
    regionId: 'northrend',
    worldX: 9222,
    worldY: -1112,
    worldZ: 1217,
    quote: 'Colossal Titan prison-complex forged to contain the Old God Yogg-Saron.',
  },
  {
    id: 'portal-utgarde-keep',
    portalId: 'utgarde-keep',
    name: 'Utgarde Keep',
    title: '5-Player Dungeon · Howling Fjord',
    kind: 'dungeon',
    faction: 'neutral',
    regionId: 'northrend',
    worldX: 1226,
    worldY: -4864,
    worldZ: 218,
    quote: 'Ancient vrykul fortress towering above Daggercap Bay and Valgarde Harbor.',
  },
  {
    id: 'portal-nighthold',
    portalId: 'the-nighthold',
    name: 'The Nighthold & Court of Stars',
    title: 'Raid & Dungeon · Suramar City',
    kind: 'raid',
    faction: 'neutral',
    regionId: 'broken-isles',
    worldX: 1244,
    worldY: 3654,
    worldZ: 49,
    quote: 'The grand palace of Suramar crowning the Nightwell fountain of arcane power.',
  },
  {
    id: 'portal-siege-of-boralus',
    portalId: 'siege-of-boralus',
    name: 'Siege of Boralus',
    title: '5-Player Dungeon · Kul Tiras Harbor',
    kind: 'dungeon',
    faction: 'alliance',
    regionId: 'kul-tiras',
    worldX: 1126,
    worldY: -1454,
    worldZ: 12,
    quote: "Defend the proud maritime capital of Kul Tiras from Lady Ashvane's assault.",
  },
  {
    id: 'portal-battle-of-dazaralor',
    portalId: 'battle-of-dazaralor',
    name: "Battle of Dazar'alor",
    title: 'Raid · The Great Seal, Zuldazar',
    kind: 'raid',
    faction: 'horde',
    regionId: 'zandalar',
    worldX: -1146,
    worldY: 804,
    worldZ: 496,
    quote: 'The golden ziggurat of the Zandalari kings—heart of the Fourth War clash.',
  },
  {
    id: 'portal-ruby-life-pools',
    portalId: 'ruby-life-pools',
    name: 'Ruby Life Pools',
    title: '5-Player Dungeon · The Waking Shores',
    kind: 'dungeon',
    faction: 'neutral',
    regionId: 'dragon-isles',
    worldX: 3064,
    worldY: -4256,
    worldZ: 224,
    quote: 'Sacred nesting grounds of the Red Dragonflight defending the future of dragonkind.',
  },
  {
    id: 'portal-the-rookery',
    portalId: 'the-rookery',
    name: 'The Rookery',
    title: '5-Player Dungeon · Dornogal, Isle of Dorn',
    kind: 'dungeon',
    faction: 'neutral',
    regionId: 'khaz-algar',
    worldX: 2630,
    worldY: -2492,
    worldZ: 204,
    quote: 'High eyrie of the Stormriders and their stormrooks overlooking Dornogal.',
  },
];

// ============================================================================
// 4. ZONE-TO-WORLD COORDINATE BRIDGE & LAZY RETAIL DATA LOADERS
// ============================================================================
const ZONE_BY_ID = new Map();
const ZONE_WORLD_BOXES_BY_REGION = new Map();

function buildZoneBridgeIndex() {
  for (const z of retailZones) {
    if (!z?.id || !z?.region || !Array.isArray(z.bounds) || z.bounds.length !== 4) continue;
    const sub = CASC_REGION_ART_SUBRECTS[z.region];
    if (!sub || !(sub[2] > 0) || !(sub[3] > 0)) continue;

    const [left, top, right, bottom] = z.bounds;
    const nw = continentUvToCascWorld(z.region, (left - sub[0]) / sub[2], (top - sub[1]) / sub[3]);
    const se = continentUvToCascWorld(z.region, (right - sub[0]) / sub[2], (bottom - sub[1]) / sub[3]);

    const entry = {
      id: z.id,
      name: z.name || z.id,
      regionId: z.region,
      bounds: z.bounds,
      sub,
      minX: Math.min(nw.worldX, se.worldX),
      maxX: Math.max(nw.worldX, se.worldX),
      minY: Math.min(nw.worldY, se.worldY),
      maxY: Math.max(nw.worldY, se.worldY),
    };
    ZONE_BY_ID.set(z.id, entry);
    if (!ZONE_WORLD_BOXES_BY_REGION.has(z.region)) {
      ZONE_WORLD_BOXES_BY_REGION.set(z.region, []);
    }
    ZONE_WORLD_BOXES_BY_REGION.get(z.region).push(entry);
  }
}
buildZoneBridgeIndex();

const ZONE_ID_ALIASES = {
  'stranglethorn-vale': 'northern-stranglethorn',
  'the-barrens': 'northern-barrens',
  'dalaran': 'dalaran-northrend',
  'gilneas': 'ruins-of-gilneas',
  'quel-danas': 'isle-of-queldanas',
};

/**
 * Convert a normalized zone UV `(zx, zy)` in `[0..1]` (or `[0..1000]` when `scale1000` is true)
 * into Blizzard CASC world `(regionId, worldX, worldY)` coordinates.
 */
export function zoneUvToCascWorld(zoneId, zx, zy, { scale1000 = false } = {}) {
  if (!zoneId) return null;
  const key = ZONE_ID_ALIASES[zoneId] || zoneId;
  const z = ZONE_BY_ID.get(key);
  if (!z) return null;
  const u01 = scale1000 ? Number(zx) / 1000 : Number(zx);
  const v01 = scale1000 ? Number(zy) / 1000 : Number(zy);
  if (!Number.isFinite(u01) || !Number.isFinite(v01)) return null;

  const [left, top, right, bottom] = z.bounds;
  const artU = left + u01 * (right - left);
  const artV = top + v01 * (bottom - top);
  const cu = (artU - z.sub[0]) / z.sub[2];
  const cv = (artV - z.sub[1]) / z.sub[3];
  const { worldX, worldY } = continentUvToCascWorld(z.regionId, cu, cv);
  return {
    regionId: z.regionId,
    zoneId: z.id,
    zoneName: z.name,
    worldX: Math.round(worldX * 10) / 10,
    worldY: Math.round(worldY * 10) / 10,
  };
}

// Lazy caches for optional Retail World POIs (`pois-retail.json`) & Gathering Resources (`retail.json` + `catalog.json`)
let retailPoisCache = null;
let retailPoisPromise = null;
let retailGatherCatalogCache = null;
let retailGatherShardCache = null;
let retailGatherPromise = null;
let lazyDataRevision = 0;
const lazyDataListeners = new Set();

function notifyLazyDataUpdated() {
  lazyDataRevision += 1;
  for (const fn of lazyDataListeners) {
    try { fn(lazyDataRevision); } catch (_) { /* ignore */ }
  }
}

export function onStreetViewPoiDataReady(cb) {
  if (typeof cb !== 'function') return () => {};
  lazyDataListeners.add(cb);
  return () => lazyDataListeners.delete(cb);
}

/**
 * Optional lazy loader for `src/gathering/pois-retail.json` (Flight Masters, Innkeepers,
 * Auctioneers, Bankers, Forges, Lore Books, Rare Elites). Safe to call multiple times.
 */
export async function loadRetailWorldPois(baseUrl = '/src/gathering/') {
  if (retailPoisCache) return retailPoisCache;
  if (typeof fetch !== 'function') return null;
  if (!retailPoisPromise) {
    const cleanBase = String(baseUrl || '/src/gathering/').replace(/\/?$/, '/');
    retailPoisPromise = fetch(`${cleanBase}pois-retail.json`)
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data?.zones) {
          retailPoisCache = data;
          notifyLazyDataUpdated();
        }
        return retailPoisCache;
      })
      .catch(() => {
        retailPoisPromise = null;
        return null;
      });
  }
  return retailPoisPromise;
}

/**
 * Optional lazy loader for `src/gathering/catalog.json` + `src/gathering/retail.json`
 * (real GatherMate2 herbs, ore deposits, and treasure nodes). Safe to call multiple times.
 */
export async function loadRetailGatheringResources(baseUrl = '/src/gathering/') {
  if (retailGatherCatalogCache && retailGatherShardCache) {
    return { catalog: retailGatherCatalogCache, shard: retailGatherShardCache };
  }
  if (typeof fetch !== 'function') return null;
  if (!retailGatherPromise) {
    const cleanBase = String(baseUrl || '/src/gathering/').replace(/\/?$/, '/');
    retailGatherPromise = Promise.all([
      fetch(`${cleanBase}catalog.json`).then(r => (r.ok ? r.json() : null)),
      fetch(`${cleanBase}retail.json`).then(r => (r.ok ? r.json() : null)),
    ])
      .then(([catalog, shard]) => {
        if (catalog && shard?.zones) {
          retailGatherCatalogCache = catalog;
          retailGatherShardCache = shard;
          notifyLazyDataUpdated();
          return { catalog, shard };
        }
        return null;
      })
      .catch(() => {
        retailGatherPromise = null;
        return null;
      });
  }
  return retailGatherPromise;
}

// Per-zone converted world-POI memo caches (computed lazily only for zones the observer enters)
const convertedRetailPoiZones = new Map();
const convertedRetailGatherZones = new Map();

const RETAIL_POI_TYPE_META = {
  flightmaster: { category: 'landmark', kind: 'flightmaster', title: 'Flight Master', priority: 66 },
  innkeeper: { category: 'landmark', kind: 'innkeeper', title: 'Innkeeper', priority: 64 },
  auctioneer: { category: 'landmark', kind: 'auctioneer', title: 'Auctioneer', priority: 58 },
  banker: { category: 'landmark', kind: 'banker', title: 'Banker', priority: 56 },
  forge: { category: 'landmark', kind: 'forge', title: 'Forge & Anvil', priority: 40 },
  book: { category: 'chest', kind: 'book', title: 'Lore Tome', priority: 54 },
  rare: { category: 'npc', kind: 'rare', title: 'Rare Elite', priority: 62 },
};

function mapFactionCode(f) {
  if (f === 'A' || f === 'alliance') return 'alliance';
  if (f === 'H' || f === 'horde') return 'horde';
  return 'neutral';
}

function getConvertedRetailPoisForZone(zoneEntry) {
  if (!retailPoisCache?.zones) return [];
  const cached = convertedRetailPoiZones.get(zoneEntry.id);
  if (cached) return cached;

  const zoneData = retailPoisCache.zones[zoneEntry.id];
  if (!zoneData?.pois?.length) {
    convertedRetailPoiZones.set(zoneEntry.id, []);
    return [];
  }

  const out = [];
  const seenCell = new Set();
  for (let i = 0; i < zoneData.pois.length; i++) {
    const raw = zoneData.pois[i];
    const meta = RETAIL_POI_TYPE_META[raw.t];
    if (!meta) continue;
    const pos = zoneUvToCascWorld(zoneEntry.id, raw.x, raw.y, { scale1000: true });
    if (!pos) continue;

    // Deduplicate identical POI types within ~18 yards
    const cellKey = `${raw.t}:${Math.round(pos.worldX / 18)}:${Math.round(pos.worldY / 18)}`;
    if (seenCell.has(cellKey)) continue;
    seenCell.add(cellKey);

    const lvlSuffix = raw.l ? ` (Lv ${raw.l})` : '';
    const firstQuest = Array.isArray(raw.q) && raw.q.length ? raw.q[0][0] : '';
    out.push({
      id: `rpoi-${zoneEntry.id}-${raw.t}-${i}`,
      name: raw.n || meta.title,
      title: `${meta.title}${lvlSuffix} · ${zoneEntry.name}`,
      category: meta.category,
      kind: meta.kind,
      faction: mapFactionCode(raw.f),
      regionId: zoneEntry.regionId,
      worldX: pos.worldX,
      worldY: pos.worldY,
      worldZ: null,
      quote: firstQuest ? `Notable quest: "${firstQuest}"` : `${meta.title} located in ${zoneEntry.name}.`,
      lootHint: raw.t === 'rare' ? `Rare encounter${lvlSuffix}` : null,
      priority: meta.priority,
      source: 'retail-pois',
    });
  }

  convertedRetailPoiZones.set(zoneEntry.id, out);
  return out;
}

function getConvertedRetailGatheringForZone(zoneEntry) {
  if (!retailGatherShardCache?.zones || !retailGatherCatalogCache?.nodes) return [];
  const cached = convertedRetailGatherZones.get(zoneEntry.id);
  if (cached) return cached;

  const zoneData = retailGatherShardCache.zones[zoneEntry.id];
  const flat = zoneData?.nodes;
  if (!Array.isArray(flat) || flat.length < 3) {
    convertedRetailGatherZones.set(zoneEntry.id, []);
    return [];
  }

  const catalogNodes = retailGatherCatalogCache.nodes;
  const out = [];
  const seenCell = new Set();

  for (let i = 0; i + 2 < flat.length; i += 3) {
    const nodeId = flat[i];
    const rx = flat[i + 1];
    const ry = flat[i + 2];
    const info = catalogNodes[String(nodeId)];
    if (!info) continue;
    const cat = info.cat;
    if (cat !== 'herb' && cat !== 'mine' && cat !== 'treasure') continue;

    const pos = zoneUvToCascWorld(zoneEntry.id, rx, ry, { scale1000: true });
    if (!pos) continue;

    // Spatial thinning: keep at most 1 gathering node per ~28-yard cell per category
    const cellKey = `${cat}:${Math.round(pos.worldX / 28)}:${Math.round(pos.worldY / 28)}`;
    if (seenCell.has(cellKey)) continue;
    seenCell.add(cellKey);

    const isTreasure = cat === 'treasure';
    const kind = isTreasure ? 'chest' : (cat === 'herb' ? 'herb' : 'ore');
    out.push({
      id: `rgath-${zoneEntry.id}-${nodeId}-${i}`,
      name: info.name || (isTreasure ? 'Hidden Treasure' : (kind === 'herb' ? 'Wild Herb' : 'Mineral Vein')),
      title: isTreasure
        ? `Treasure Node · ${zoneEntry.name}`
        : `${kind === 'herb' ? 'Herbalism' : 'Mining'} Node · ${zoneEntry.name}`,
      category: isTreasure ? 'chest' : 'resource',
      kind,
      faction: 'neutral',
      regionId: zoneEntry.regionId,
      worldX: pos.worldX,
      worldY: pos.worldY,
      worldZ: null,
      quote: null,
      lootHint: info.skill ? `Skill ${info.skill} · ${zoneEntry.name}` : `Gatherable in ${zoneEntry.name}`,
      priority: isTreasure ? 48 : 34,
      source: 'retail-gathering',
    });
  }

  convertedRetailGatherZones.set(zoneEntry.id, out);
  return out;
}

// ============================================================================
// 5. SPATIAL QUERY & 3D BEARING / ELEVATION / PERSPECTIVE PROJECTION ENGINE
// ============================================================================
function normalizeRegionMatch(poiRegionId, queryRegionId, wx, wy) {
  if (!queryRegionId || !poiRegionId) return true;
  if (poiRegionId === queryRegionId) return true;
  // Quel'Thalas spans legacy 'quelthalas' and rebuilt Midnight 'eastern-kingdoms' coords
  if (
    (queryRegionId === 'eastern-kingdoms' && poiRegionId === 'quelthalas' && wx > 5500 && wy < -4000) ||
    (queryRegionId === 'quelthalas' && poiRegionId === 'eastern-kingdoms' && wx > 5500 && wy < -4000)
  ) {
    return true;
  }
  return false;
}

function normalizeCategorySet(categories) {
  if (!categories) return new Set(DEFAULT_STREETVIEW_POI_CATEGORIES);
  if (categories instanceof Set) return new Set(categories);
  if (Array.isArray(categories)) return new Set(categories);
  if (typeof categories === 'object') {
    const out = new Set();
    for (const [k, v] of Object.entries(categories)) {
      if (v) out.add(k);
    }
    return out;
  }
  return new Set(DEFAULT_STREETVIEW_POI_CATEGORIES);
}

function defaultPoiHeightOffset(category, kind) {
  if (category === 'portal') return 4.2;
  if (category === 'npc') return 2.8;
  if (category === 'landmark') return kind === 'vista' ? 3.2 : 2.6;
  if (category === 'chest') return 1.6;
  return 1.3;
}

function computeBearingAndElevation(obsX, obsY, obsZ, poiX, poiY, poiZ, heightBias = 2.0) {
  const dNorth = poiX - obsX;
  const dEast = -(poiY - obsY);
  const horizDist = Math.hypot(dNorth, dEast);
  const hasObsZ = obsZ != null && Number.isFinite(Number(obsZ));
  const hasPoiZ = poiZ != null && Number.isFinite(Number(poiZ));

  let dUp = heightBias;
  if (hasObsZ && hasPoiZ) {
    dUp = (Number(poiZ) + heightBias) - Number(obsZ);
  } else if (hasPoiZ && !hasObsZ) {
    dUp = heightBias;
  }

  const dist3d = Math.hypot(horizDist, dUp);
  const bearingDeg = ((Math.atan2(dEast, dNorth) * RAD2DEG) % 360 + 360) % 360;
  const elevDeg = Math.atan2(dUp, Math.max(0.5, horizDist)) * RAD2DEG;
  return { horizDist, dist3d, bearingDeg, elevDeg, dUp };
}

function compassLabel(bearingDeg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round((((bearingDeg % 360) + 360) % 360) / 45) % 8];
}

/**
 * Project a world POI (or bearing/elevation) into viewport screen coordinates
 * `{ x, y, visible, depth, scale, opacity, bearingDeg, elevDeg }`.
 *
 * Uses exact ENU pinhole camera basis matching BOTH `streetview-viewer.js` (360° Pano)
 * and `streetview-3d-world.js` (Live 3D).
 */
export function projectWorldPoiToScreen({
  obsX,
  obsY,
  obsZ = null,
  poiX,
  poiY,
  poiZ = null,
  heightBias = 2.0,
  yawDeg = 0,
  pitchDeg = 0,
  fov = 70,
  width = 1280,
  height = 720,
  maxYards = 650,
} = {}) {
  const w = Math.max(1, Number(width) || 1280);
  const h = Math.max(1, Number(height) || 720);
  const safeFov = Math.max(25, Math.min(115, Number(fov) || 70));

  const dNorth = Number(poiX) - Number(obsX);
  const dEast = -(Number(poiY) - Number(obsY));
  const horizDist = Math.hypot(dNorth, dEast);
  const hasObsZ = obsZ != null && Number.isFinite(Number(obsZ));
  const hasPoiZ = poiZ != null && Number.isFinite(Number(poiZ));
  const dUp = hasObsZ && hasPoiZ
    ? (Number(poiZ) + heightBias) - Number(obsZ)
    : heightBias;

  const dist3d = Math.max(0.001, Math.hypot(horizDist, dUp));
  const dirE = dEast / dist3d;
  const dirN = dNorth / dist3d;
  const dirU = dUp / dist3d;

  const yawRad = (Number(yawDeg) || 0) * DEG2RAD;
  const pitchRad = (Number(pitchDeg) || 0) * DEG2RAD;
  const sinY = Math.sin(yawRad);
  const cosY = Math.cos(yawRad);
  const sinP = Math.sin(pitchRad);
  const cosP = Math.cos(pitchRad);

  // Camera orthonormal basis in ENU (East, North, Up)
  const fE = sinY * cosP;
  const fN = cosY * cosP;
  const fU = sinP;

  const rE = cosY;
  const rN = -sinY;
  // rU = 0

  const uE = -sinY * sinP;
  const uN = -cosY * sinP;
  const uU = cosP;

  const cz = dirE * fE + dirN * fN + dirU * fU;
  const bearingDeg = ((Math.atan2(dEast, dNorth) * RAD2DEG) % 360 + 360) % 360;
  const elevDeg = Math.atan2(dUp, Math.max(0.5, horizDist)) * RAD2DEG;

  if (cz <= 0.14) {
    return { x: -9999, y: -9999, visible: false, depth: cz, scale: 0, opacity: 0, bearingDeg, elevDeg };
  }

  const cx = dirE * rE + dirN * rN;
  const cy = dirE * uE + dirN * uN + dirU * uU;
  const focal = (h * 0.5) / Math.tan((safeFov * 0.5) * DEG2RAD);
  const x = w * 0.5 + (cx / cz) * focal;
  const y = h * 0.5 - (cy / cz) * focal;

  const margin = 44;
  const visible = x >= -margin && x <= w + margin && y >= -margin && y <= h + margin;

  // Smooth distance-based scale & opacity fade
  const distNorm = Math.max(0, Math.min(1, horizDist / Math.max(80, maxYards)));
  const scale = 1.04 - distNorm * 0.24;
  let opacity = 1.0 - Math.pow(distNorm, 1.55) * 0.56;

  // Gentle screen-edge fade so pins glide cleanly into view
  const edgeX = Math.min(x + margin, w + margin - x) / (margin + 36);
  const edgeY = Math.min(y + margin, h + margin - y) / (margin + 36);
  const edgeFade = Math.max(0, Math.min(1, Math.min(edgeX, edgeY)));
  opacity *= edgeFade;

  return {
    x,
    y,
    visible,
    depth: cz,
    scale,
    opacity,
    bearingDeg,
    elevDeg,
    horizDist,
  };
}

/**
 * Query distance-sorted nearby Street View POIs around `(regionId, worldX, worldY, worldZ)`.
 * Combines curated Iconic NPCs, Treasure Chests, Resource Clusters, Iconic Portals,
 * passed-in `instances` (Dungeons/Raids), `catalogNodes` (nearby Street View vistas),
 * and any lazily-loaded Retail World POIs / GatherMate2 resources.
 */
export function queryNearbyStreetViewPois({
  regionId,
  worldX,
  worldY,
  worldZ = null,
  maxYards = 650,
  categories = null,
  instances = [],
  catalogNodes = [],
  includeWorldPois = true,
  includeGatheringResources = true,
  maxResults = 48,
} = {}) {
  const ox = Number(worldX);
  const oy = Number(worldY);
  if (!Number.isFinite(ox) || !Number.isFinite(oy)) return [];
  const oz = worldZ != null && Number.isFinite(Number(worldZ)) ? Number(worldZ) : null;
  const radius = Math.max(30, Number(maxYards) || 650);
  const catSet = normalizeCategorySet(categories);
  if (!catSet.size) return [];

  const results = [];
  const portalIdsSeen = new Set();

  function pushCandidate(item) {
    if (!catSet.has(item.category)) return;
    if (!normalizeRegionMatch(item.regionId, regionId, item.worldX, item.worldY)) return;
    const heightBias = defaultPoiHeightOffset(item.category, item.kind);
    const geom = computeBearingAndElevation(ox, oy, oz, item.worldX, item.worldY, item.worldZ, heightBias);
    if (geom.horizDist > radius) return;
    results.push({
      ...item,
      heightBias,
      distYards: Math.round(geom.horizDist),
      dist3dYards: Math.round(geom.dist3d),
      bearingDeg: Math.round(geom.bearingDeg * 10) / 10,
      elevDeg: Math.round(geom.elevDeg * 10) / 10,
    });
  }

  // 1. Iconic NPCs
  if (catSet.has('npc')) {
    for (const npc of ICONIC_STREETVIEW_NPCS) {
      pushCandidate({
        ...npc,
        category: 'npc',
        kind: 'npc',
        priority: 92,
        source: 'curated',
      });
    }
  }

  // 2. Curated Treasure Chests & Resource Clusters
  if (catSet.has('chest') || catSet.has('resource')) {
    for (const item of ICONIC_STREETVIEW_CHESTS_AND_RESOURCES) {
      const isChest = item.kind === 'chest';
      pushCandidate({
        id: item.id,
        name: item.name,
        title: item.subtitle || (isChest ? 'Treasure Cache' : 'Resource Node'),
        category: isChest ? 'chest' : 'resource',
        kind: item.kind,
        faction: 'neutral',
        regionId: item.regionId,
        worldX: item.worldX,
        worldY: item.worldY,
        worldZ: item.worldZ,
        quote: null,
        lootHint: item.lootHint || null,
        priority: isChest ? 80 : 68,
        source: 'curated',
      });
    }
  }

  // 3. Curated Iconic Dungeon & Raid Portals
  if (catSet.has('portal')) {
    for (const p of ICONIC_STREETVIEW_PORTALS) {
      if (p.portalId) portalIdsSeen.add(p.portalId);
      pushCandidate({
        ...p,
        category: 'portal',
        priority: 96,
        source: 'curated',
      });
    }

    // Dynamic instances passed by caller (e.g. `instanceCatalog`)
    if (Array.isArray(instances) && instances.length) {
      for (const inst of instances) {
        if (!inst?.id || portalIdsSeen.has(inst.id)) continue;
        const instReg = inst.parentRegion || inst.regionId;
        if (!normalizeRegionMatch(instReg, regionId, ox, oy)) continue;

        let wx = null;
        let wy = null;
        let wz = null;
        if (Array.isArray(inst.worldPos) && inst.worldPos.length >= 2) {
          wx = Number(inst.worldPos[0]);
          wy = Number(inst.worldPos[1]);
          wz = inst.worldPos[2] != null && Number.isFinite(Number(inst.worldPos[2])) ? Number(inst.worldPos[2]) : null;
        } else if (inst.parentZone && Array.isArray(inst.entranceAnchor) && inst.entranceAnchor.length >= 2) {
          const converted = zoneUvToCascWorld(inst.parentZone, inst.entranceAnchor[0], inst.entranceAnchor[1]);
          if (converted) {
            wx = converted.worldX;
            wy = converted.worldY;
          }
        }
        if (!Number.isFinite(wx) || !Number.isFinite(wy)) continue;

        const isRaid = inst.kind === 'raid';
        const bossCount = Array.isArray(inst.bosses) ? inst.bosses.length : 0;
        portalIdsSeen.add(inst.id);
        pushCandidate({
          id: `portal-inst-${inst.id}`,
          portalId: inst.id,
          instance: inst,
          name: inst.name || inst.id,
          title: `${isRaid ? 'Raid' : 'Dungeon'}${bossCount ? ` · ${bossCount} Bosses` : ''}`,
          category: 'portal',
          kind: isRaid ? 'raid' : 'dungeon',
          faction: 'neutral',
          regionId: instReg || regionId,
          worldX: wx,
          worldY: wy,
          worldZ: wz,
          quote: inst.summary ? String(inst.summary).slice(0, 170) + (inst.summary.length > 170 ? '…' : '') : null,
          priority: isRaid ? 94 : 88,
          source: 'instance',
        });
      }
    }
  }

  // 4. Nearby Street View Catalog Vistas as clickable Landmarks
  if (catSet.has('landmark') && Array.isArray(catalogNodes) && catalogNodes.length) {
    for (const node of catalogNodes) {
      if (!node?.id) continue;
      const pos = Array.isArray(node.worldPos) && node.worldPos.length >= 2
        ? node.worldPos
        : [Number(node.worldX), Number(node.worldY), node.worldZ];
      const nx = Number(pos[0]);
      const ny = Number(pos[1]);
      if (!Number.isFinite(nx) || !Number.isFinite(ny)) continue;
      // Skip the vista the observer is currently standing on (< 18 yd)
      if (Math.hypot(nx - ox, ny - oy) < 18) continue;

      const nz = pos[2] != null && Number.isFinite(Number(pos[2])) ? Number(pos[2]) : null;
      pushCandidate({
        id: `vista-${node.id}`,
        vistaId: node.id,
        vistaNode: node,
        name: node.name || node.id,
        title: node.subzone ? `Street View Vista · ${node.subzone}` : 'Street View Vista',
        category: 'landmark',
        kind: 'vista',
        faction: Array.isArray(node.tags) && node.tags.includes('alliance')
          ? 'alliance'
          : (Array.isArray(node.tags) && node.tags.includes('horde') ? 'horde' : 'neutral'),
        regionId: node.regionId || regionId,
        worldX: nx,
        worldY: ny,
        worldZ: nz,
        quote: node.loreSnippet || null,
        priority: 84,
        source: 'catalog',
      });
    }
  }

  // 5. Lazily-loaded Retail World POIs & GatherMate2 Resources (only scan enclosing zones!)
  const candidateZones = [];
  if ((includeWorldPois && retailPoisCache) || (includeGatheringResources && retailGatherShardCache)) {
    const regionKeys = regionId === 'quelthalas'
      ? ['quelthalas', 'eastern-kingdoms']
      : (regionId === 'eastern-kingdoms' && ox > 5500 && oy < -4000
        ? ['eastern-kingdoms', 'quelthalas']
        : [regionId]);

    for (const rk of regionKeys) {
      const zList = ZONE_WORLD_BOXES_BY_REGION.get(rk);
      if (!zList) continue;
      for (const z of zList) {
        if (
          ox >= z.minX - radius &&
          ox <= z.maxX + radius &&
          oy >= z.minY - radius &&
          oy <= z.maxY + radius
        ) {
          candidateZones.push(z);
        }
      }
    }
  }

  if (includeWorldPois && retailPoisCache && candidateZones.length) {
    for (const z of candidateZones) {
      const zPois = getConvertedRetailPoisForZone(z);
      for (const p of zPois) {
        pushCandidate(p);
      }
    }
  }

  if (includeGatheringResources && retailGatherShardCache && (catSet.has('resource') || catSet.has('chest')) && candidateZones.length) {
    for (const z of candidateZones) {
      const zNodes = getConvertedRetailGatheringForZone(z);
      for (const n of zNodes) {
        pushCandidate(n);
      }
    }
  }

  // Deduplicate overlapping POIs sharing the same normalized name within 90 yd (keeps highest-priority curated entry)
  results.sort((a, b) => ((b.priority || 0) - (a.priority || 0)) || (a.distYards - b.distYards));
  const deduped = [];
  for (const item of results) {
    const normName = String(item.name || '').trim().toLowerCase();
    if (normName) {
      let dup = false;
      for (const kept of deduped) {
        if (kept._normName === normName && Math.hypot(item.worldX - kept.worldX, item.worldY - kept.worldY) <= 90) {
          dup = true;
          break;
        }
      }
      if (dup) continue;
    }
    item._normName = normName;
    deduped.push(item);
  }
  for (const item of deduped) delete item._normName;

  // Sort ascending by 2D yard distance, tie-break by priority descending
  deduped.sort((a, b) => (a.distYards - b.distYards) || ((b.priority || 0) - (a.priority || 0)));

  if (maxResults > 0 && deduped.length > maxResults) {
    return deduped.slice(0, maxResults);
  }
  return deduped;
}

// ============================================================================
// 6. INLINE SVG GLYPHS & SCOPED GLASSMORPHIC STYLES
// ============================================================================
const CATEGORY_SVGS = {
  npc: '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M10 2.2 12.6 6.2 17 4.7 15.3 12.5H4.7L3 4.7 7.4 6.2 10 2.2ZM5 14.3h10v2H5v-2Z"/></svg>',
  portal: '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M10 2.4a7.6 7.6 0 1 1-5.6 12.7"/><path d="M10 5.3a4.7 4.7 0 1 1-3.4 7.9"/><circle cx="10" cy="10" r="1.9" fill="currentColor" stroke="none"/></svg>',
  chest: '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M3.2 7.2C3.2 5.4 4.7 4 6.6 4h6.8c1.9 0 3.4 1.4 3.4 3.2V9H3.2V7.2Zm0 3.3h5.3v1.4h3v-1.4h5.3v4.3c0 1-.8 1.8-1.8 1.8H5c-1 0-1.8-.8-1.8-1.8v-4.3Z"/></svg>',
  herb: '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M16.4 3.6C11.2 3.7 6.8 6.4 5 11.4c-.4 1.1-.6 2.1-.6 3.1l-1.3 1.3 1.2 1.2 1.4-1.4c1.1 0 2.2-.2 3.3-.6 4.9-1.9 7.6-6.2 7.4-11.4Zm-8.8 9.2c1.4-2.1 3.3-3.7 5.7-4.8-2.2 1.7-3.9 3.6-5.2 5.9l-.5-1.1Z"/></svg>',
  ore: '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M10 2.4 16.5 6.8 14.5 15.6 5.5 15.6 3.5 6.8 10 2.4Zm0 2.4L6.2 7.5l1.2 5.7h5.2l1.2-5.7L10 4.8Z"/></svg>',
  landmark: '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M10 2.2 12.1 7.6 17.8 8.1 13.4 11.8 14.8 17.4 10 14.3 5.2 17.4 6.6 11.8 2.2 8.1 7.9 7.6 10 2.2Z"/></svg>',
};

function getPoiGlyphSvg(poi) {
  if (poi.category === 'resource') return poi.kind === 'ore' ? CATEGORY_SVGS.ore : CATEGORY_SVGS.herb;
  return CATEGORY_SVGS[poi.category] || CATEGORY_SVGS.landmark;
}

const STYLE_ELEMENT_ID = 'sv-poi-layer-styles';

function ensurePoiLayerStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ELEMENT_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = `
.sv-poi-layer {
  position: absolute;
  inset: 0;
  z-index: 6;
  pointer-events: none;
  overflow: hidden;
  user-select: none;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
.sv-poi-layer[hidden] {
  display: none !important;
}
.sv-poi-pin {
  position: absolute;
  top: 0;
  left: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px 4px 5px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: linear-gradient(180deg, rgba(16, 17, 26, 0.88), rgba(10, 11, 18, 0.82));
  color: #f3ede0;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: 0.01em;
  white-space: nowrap;
  cursor: pointer;
  pointer-events: auto;
  will-change: transform, opacity;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.56), inset 0 1px 0 rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  transition: border-color 140ms ease, box-shadow 140ms ease, background-color 140ms ease;
}
.sv-poi-pin::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: -6px;
  width: 2px;
  height: 6px;
  transform: translateX(-50%);
  background: linear-gradient(180deg, currentColor, transparent);
  opacity: 0.65;
  pointer-events: none;
}
.sv-poi-pin:hover,
.sv-poi-pin:focus-visible,
.sv-poi-pin[data-selected="true"] {
  z-index: 20;
  border-color: rgba(255, 236, 179, 0.85);
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.72), 0 0 14px var(--sv-poi-glow, rgba(246, 196, 83, 0.4));
  outline: none;
}
.sv-poi-pin-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 21px;
  height: 21px;
  border-radius: 50%;
  flex: 0 0 auto;
  background: var(--sv-poi-icon-bg, rgba(246, 196, 83, 0.2));
  color: var(--sv-poi-accent, #f6c453);
  border: 1px solid var(--sv-poi-border, rgba(246, 196, 83, 0.5));
}
.sv-poi-pin-name {
  max-width: 142px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sv-poi-pin-dist {
  font-size: 10px;
  font-weight: 700;
  color: rgba(214, 224, 238, 0.78);
  padding-left: 4px;
  border-left: 1px solid rgba(255, 255, 255, 0.14);
}
.sv-poi-pin[data-far="true"]:not(:hover):not([data-selected="true"]) {
  padding: 3px 6px 3px 4px;
  gap: 4px;
}
.sv-poi-pin[data-far="true"]:not(:hover):not([data-selected="true"]) .sv-poi-pin-name {
  max-width: 86px;
  font-size: 10.5px;
}
.sv-poi-pin[data-cat="npc"] { --sv-poi-accent: #f6c453; --sv-poi-icon-bg: rgba(246, 196, 83, 0.18); --sv-poi-border: rgba(246, 196, 83, 0.52); --sv-poi-glow: rgba(246, 196, 83, 0.42); }
.sv-poi-pin[data-cat="npc"][data-faction="alliance"] { --sv-poi-accent: #60a5fa; --sv-poi-icon-bg: rgba(59, 130, 246, 0.22); --sv-poi-border: rgba(96, 165, 250, 0.58); --sv-poi-glow: rgba(96, 165, 250, 0.45); }
.sv-poi-pin[data-cat="npc"][data-faction="horde"] { --sv-poi-accent: #f87171; --sv-poi-icon-bg: rgba(239, 68, 68, 0.22); --sv-poi-border: rgba(248, 113, 113, 0.58); --sv-poi-glow: rgba(248, 113, 113, 0.45); }
.sv-poi-pin[data-cat="portal"] { --sv-poi-accent: #c084fc; --sv-poi-icon-bg: rgba(168, 85, 247, 0.24); --sv-poi-border: rgba(192, 132, 252, 0.62); --sv-poi-glow: rgba(192, 132, 252, 0.5); }
.sv-poi-pin[data-cat="portal"][data-kind="dungeon"] { --sv-poi-accent: #38bdf8; --sv-poi-icon-bg: rgba(56, 189, 248, 0.22); --sv-poi-border: rgba(56, 189, 248, 0.58); --sv-poi-glow: rgba(56, 189, 248, 0.45); }
.sv-poi-pin[data-cat="chest"] { --sv-poi-accent: #fbbf24; --sv-poi-icon-bg: rgba(245, 158, 11, 0.22); --sv-poi-border: rgba(251, 191, 36, 0.58); --sv-poi-glow: rgba(251, 191, 36, 0.45); }
.sv-poi-pin[data-cat="resource"] { --sv-poi-accent: #4ade80; --sv-poi-icon-bg: rgba(34, 197, 94, 0.2); --sv-poi-border: rgba(74, 222, 128, 0.52); --sv-poi-glow: rgba(74, 222, 128, 0.4); }
.sv-poi-pin[data-cat="resource"][data-kind="ore"] { --sv-poi-accent: #fb923c; --sv-poi-icon-bg: rgba(249, 115, 22, 0.2); --sv-poi-border: rgba(251, 146, 60, 0.55); --sv-poi-glow: rgba(251, 146, 60, 0.42); }
.sv-poi-pin[data-cat="landmark"] { --sv-poi-accent: #67d8ff; --sv-poi-icon-bg: rgba(56, 189, 248, 0.18); --sv-poi-border: rgba(103, 216, 255, 0.52); --sv-poi-glow: rgba(103, 216, 255, 0.42); }

/* Compact Floating Inspection Tooltip Card */
.sv-poi-card {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 30;
  width: min(296px, calc(100vw - 24px));
  padding: 12px 14px;
  border-radius: 14px;
  border: 1px solid rgba(235, 203, 139, 0.34);
  background: linear-gradient(165deg, rgba(17, 19, 30, 0.94), rgba(10, 11, 18, 0.92));
  color: #f4eee1;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  pointer-events: auto;
  will-change: transform, opacity;
}
.sv-poi-card[hidden] {
  display: none !important;
}
.sv-poi-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.sv-poi-card-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  margin-bottom: 4px;
}
.sv-poi-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  background: rgba(255, 255, 255, 0.08);
  color: #e6dcc8;
  border: 1px solid rgba(255, 255, 255, 0.14);
}
.sv-poi-badge[data-faction="alliance"] { background: rgba(37, 99, 235, 0.28); color: #93c5fd; border-color: rgba(96, 165, 250, 0.45); }
.sv-poi-badge[data-faction="horde"] { background: rgba(220, 38, 38, 0.28); color: #fca5a5; border-color: rgba(248, 113, 113, 0.45); }
.sv-poi-badge[data-faction="neutral"] { background: rgba(217, 119, 6, 0.22); color: #fcd34d; border-color: rgba(251, 191, 36, 0.36); }
.sv-poi-card-close {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #cbd5e1;
  width: 24px;
  height: 24px;
  border-radius: 8px;
  font-size: 15px;
  line-height: 1;
  cursor: pointer;
  flex: 0 0 auto;
}
.sv-poi-card-close:hover {
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
}
.sv-poi-card-name {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #fff8ea;
  line-height: 1.25;
}
.sv-poi-card-title {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: #b7c4d6;
}
.sv-poi-card-quote {
  margin: 8px 0 0;
  padding: 7px 9px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.045);
  border-left: 2px solid rgba(246, 196, 83, 0.65);
  font-size: 12px;
  line-height: 1.42;
  color: #e9e1cf;
  font-style: italic;
}
.sv-poi-card-loot {
  margin: 8px 0 0;
  padding: 6px 9px;
  border-radius: 8px;
  background: rgba(74, 222, 128, 0.08);
  border: 1px solid rgba(74, 222, 128, 0.24);
  font-size: 11.5px;
  line-height: 1.38;
  color: #bbf7d0;
}
.sv-poi-card-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 9px;
  font-size: 11px;
  color: #94a3b8;
}
.sv-poi-card-actions {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}
.sv-poi-card-btn {
  flex: 1 1 auto;
  appearance: none;
  border: 1px solid rgba(246, 196, 83, 0.55);
  background: linear-gradient(180deg, rgba(246, 196, 83, 0.26), rgba(180, 122, 26, 0.24));
  color: #fff6dc;
  font-size: 12px;
  font-weight: 700;
  padding: 7px 10px;
  border-radius: 9px;
  cursor: pointer;
  transition: transform 110ms ease, filter 110ms ease;
}
.sv-poi-card-btn:hover {
  filter: brightness(1.14);
  transform: translateY(-1px);
}
.sv-poi-card-btn[data-variant="portal"] {
  border-color: rgba(192, 132, 252, 0.68);
  background: linear-gradient(180deg, rgba(168, 85, 247, 0.36), rgba(107, 33, 168, 0.32));
  color: #f5ebff;
}
`;
  document.head.appendChild(style);
}

// ============================================================================
// 7. GPU-ACCELERATED 3D / 360° POI OVERLAY CONTROLLER
// ============================================================================
function stopEventPropagation(e) {
  e.stopPropagation();
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatCategoryLabel(poi) {
  if (poi.category === 'portal') return poi.kind === 'raid' ? 'Raid Portal' : 'Dungeon Portal';
  if (poi.category === 'npc') return poi.kind === 'rare' ? 'Rare Elite' : 'Iconic NPC';
  if (poi.category === 'chest') return poi.kind === 'book' ? 'Lore Tome' : 'Treasure Chest';
  if (poi.category === 'resource') return poi.kind === 'ore' ? 'Ore Deposit' : 'Herb Node';
  if (poi.kind === 'vista') return 'Street View Vista';
  if (poi.kind === 'flightmaster') return 'Flight Master';
  if (poi.kind === 'innkeeper') return 'Inn';
  return 'Landmark';
}

/**
 * Mounts a sleek, GPU-accelerated 3D & 360° World Pins Overlay into `container`.
 *
 * @param {HTMLElement} container - Street View stage host element
 * @param {object} [callbacks]
 * @param {(poi: object) => void} [callbacks.onSelectPortal]
 * @param {(poi: object) => void} [callbacks.onSelectVista]
 * @param {(poi: object) => void} [callbacks.onInspectPoi]
 * @param {boolean} [callbacks.enabled=true]
 * @param {Iterable<string>|object} [callbacks.categories]
 * @param {boolean} [callbacks.enableLazyWorldData=true]
 * @param {string} [callbacks.gatheringBaseUrl='/src/gathering/']
 */
export function createStreetViewPoiLayer(container, {
  onSelectPortal,
  onSelectVista,
  onInspectPoi,
  enabled: initialEnabled = true,
  categories: initialCategories = DEFAULT_STREETVIEW_POI_CATEGORIES,
  enableLazyWorldData = true,
  gatheringBaseUrl = '/src/gathering/',
} = {}) {
  ensurePoiLayerStyles();

  let enabled = Boolean(initialEnabled);
  let activeCategories = normalizeCategorySet(initialCategories);
  let disposed = false;

  // Spatial query cache (avoids recomputing nearby POIs during pure camera pan/tilt frames)
  let cachedNearby = [];
  let lastQueryKey = '';
  let lastQueryX = NaN;
  let lastQueryY = NaN;
  let lastQueryZ = NaN;
  let lastQueryRegion = '';
  let lastQueryRadius = 650;
  let lastQueryInstancesRef = null;
  let lastQueryCatalogRef = null;
  let lastQueryRevision = -1;

  // Active projection state
  let visiblePois = [];
  let selectedPoiId = null;
  let selectedPoi = null;
  let lastUpdateArgs = null;

  // Temporal smoothing map for overlap nudges (eliminates vertical jitter)
  const smoothOffsetYById = new Map();

  // DOM pool keyed by POI id (max 16 live visible pins + clean recycling)
  const activePinEls = new Map();
  const freePinPool = [];

  const rootEl = typeof document !== 'undefined' ? document.createElement('div') : null;
  const pinsHostEl = typeof document !== 'undefined' ? document.createElement('div') : null;
  const cardEl = typeof document !== 'undefined' ? document.createElement('div') : null;

  if (rootEl && pinsHostEl && cardEl) {
    rootEl.className = 'sv-poi-layer';
    rootEl.setAttribute('aria-label', 'World points of interest');
    rootEl.hidden = !enabled;

    pinsHostEl.className = 'sv-poi-pins-host';
    cardEl.className = 'sv-poi-card';
    cardEl.hidden = true;
    cardEl.setAttribute('role', 'dialog');
    cardEl.setAttribute('aria-live', 'polite');

    // Prevent clicks/scrolls on the tooltip card from dragging/zooming the 3D/360° camera
    for (const evt of ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'click']) {
      cardEl.addEventListener(evt, stopEventPropagation);
    }

    rootEl.appendChild(pinsHostEl);
    rootEl.appendChild(cardEl);
    container?.appendChild(rootEl);
  }

  function maybeTriggerLazyData() {
    if (!enableLazyWorldData || !enabled) return;
    if (activeCategories.has('resource') || activeCategories.has('chest')) {
      loadRetailGatheringResources(gatheringBaseUrl);
    }
    if (activeCategories.has('landmark') || activeCategories.has('resource') || activeCategories.has('npc')) {
      loadRetailWorldPois(gatheringBaseUrl);
    }
  }

  const unsubLazy = onStreetViewPoiDataReady(() => {
    if (disposed || !enabled || !lastUpdateArgs) return;
    lastQueryRevision = -1;
    update(lastUpdateArgs);
  });

  function onWindowKeyDown(e) {
    if (e.key === 'Escape' && selectedPoiId) {
      clearSelection();
    }
  }

  function onContainerPointerDown(e) {
    if (!selectedPoiId || !cardEl) return;
    if (cardEl.contains(e.target)) return;
    if (e.target?.closest?.('.sv-poi-pin')) return;
    clearSelection();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onWindowKeyDown);
  }
  container?.addEventListener('pointerdown', onContainerPointerDown);

  function acquirePinElement() {
    if (freePinPool.length) {
      const reused = freePinPool.pop();
      reused.hidden = false;
      return reused;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sv-poi-pin';
    btn.innerHTML = '<span class="sv-poi-pin-icon"></span><span class="sv-poi-pin-name"></span><span class="sv-poi-pin-dist"></span>';
    for (const evt of ['pointerdown', 'mousedown', 'touchstart', 'wheel']) {
      btn.addEventListener(evt, stopEventPropagation);
    }
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const poiId = btn.dataset.poiId;
      const found = visiblePois.find(p => p.id === poiId) || cachedNearby.find(p => p.id === poiId);
      if (found) selectPoi(found);
    });
    pinsHostEl?.appendChild(btn);
    return btn;
  }

  function releasePinElement(el) {
    el.hidden = true;
    el.dataset.poiId = '';
    el.dataset.selected = 'false';
    el.style.transform = 'translate3d(-9999px, -9999px, 0)';
    el.style.opacity = '0';
    freePinPool.push(el);
  }

  function renderCardContent(poi) {
    if (!cardEl || !poi) return;
    const catLabel = formatCategoryLabel(poi);
    const factionLabel = poi.faction === 'alliance'
      ? 'Alliance'
      : (poi.faction === 'horde' ? 'Horde' : 'Neutral');
    const dirLabel = compassLabel(poi.bearingDeg || 0);
    const isPortal = poi.category === 'portal';
    const actionLabel = isPortal
      ? (poi.kind === 'raid' ? 'Enter Raid' : 'Enter Dungeon')
      : (poi.vistaNode ? 'Visit Vista' : 'Walk / Teleport Here');
    const showAction = isPortal ? Boolean(onSelectPortal) : Boolean(onSelectVista);

    cardEl.innerHTML = `
      <div class="sv-poi-card-head">
        <div>
          <div class="sv-poi-card-badges">
            <span class="sv-poi-badge">${escapeHtml(catLabel)}</span>
            <span class="sv-poi-badge" data-faction="${escapeHtml(poi.faction || 'neutral')}">${escapeHtml(factionLabel)}</span>
          </div>
          <h4 class="sv-poi-card-name">${escapeHtml(poi.name)}</h4>
          ${poi.title ? `<p class="sv-poi-card-title">${escapeHtml(poi.title)}</p>` : ''}
        </div>
        <button type="button" class="sv-poi-card-close" aria-label="Close pin details">&times;</button>
      </div>
      ${poi.quote ? `<p class="sv-poi-card-quote">“${escapeHtml(poi.quote)}”</p>` : ''}
      ${poi.lootHint ? `<div class="sv-poi-card-loot">${escapeHtml(poi.lootHint)}</div>` : ''}
      <div class="sv-poi-card-meta">
        <span>${Math.max(0, Math.round(poi.distYards || 0))} yd · ${dirLabel}</span>
        <span>${Math.round(poi.worldX)}, ${Math.round(poi.worldY)}</span>
      </div>
      ${showAction ? `
        <div class="sv-poi-card-actions">
          <button type="button" class="sv-poi-card-btn" data-action="primary" data-variant="${isPortal ? 'portal' : 'vista'}">
            ${escapeHtml(actionLabel)}
          </button>
        </div>
      ` : ''}
    `;

    cardEl.querySelector('.sv-poi-card-close')?.addEventListener('click', () => clearSelection());
    cardEl.querySelector('[data-action="primary"]')?.addEventListener('click', () => {
      if (isPortal) {
        onSelectPortal?.(poi);
      } else {
        onSelectVista?.(poi);
      }
      clearSelection();
    });
  }

  function positionCardNearPin(pinX, pinY, viewW, viewH) {
    if (!cardEl || cardEl.hidden) return;
    const cardW = cardEl.offsetWidth || 292;
    const cardH = cardEl.offsetHeight || 168;
    const pad = 14;

    let left = pinX - cardW * 0.5;
    left = Math.max(pad, Math.min(viewW - cardW - pad, left));

    // Prefer above the pin; flip below if too close to top HUD
    let top = pinY - cardH - 42;
    if (top < pad + 44) {
      top = Math.min(viewH - cardH - pad, pinY + 18);
    }
    top = Math.max(pad, Math.min(viewH - cardH - pad, top));
    cardEl.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
  }

  function selectPoi(poiOrId) {
    const poi = typeof poiOrId === 'string'
      ? (visiblePois.find(p => p.id === poiOrId) || cachedNearby.find(p => p.id === poiOrId))
      : poiOrId;
    if (!poi) {
      clearSelection();
      return;
    }
    selectedPoiId = poi.id;
    selectedPoi = poi;
    onInspectPoi?.(poi);
    if (cardEl) {
      renderCardContent(poi);
      cardEl.hidden = false;
      const w = lastUpdateArgs?.width || container?.clientWidth || 1280;
      const h = lastUpdateArgs?.height || container?.clientHeight || 720;
      const px = Number.isFinite(poi._screenX) ? poi._screenX : w * 0.5;
      const py = Number.isFinite(poi._screenY) ? poi._screenY : h * 0.5;
      positionCardNearPin(px, py, w, h);
    }
    for (const [id, el] of activePinEls) {
      el.dataset.selected = id === selectedPoiId ? 'true' : 'false';
    }
  }

  function clearSelection() {
    selectedPoiId = null;
    selectedPoi = null;
    if (cardEl) cardEl.hidden = true;
    for (const el of activePinEls.values()) {
      el.dataset.selected = 'false';
    }
  }

  function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled);
    if (rootEl) rootEl.hidden = !enabled;
    if (!enabled) {
      clearSelection();
      for (const el of activePinEls.values()) releasePinElement(el);
      activePinEls.clear();
      visiblePois = [];
      return;
    }
    maybeTriggerLazyData();
    if (lastUpdateArgs) update(lastUpdateArgs);
  }

  function setCategories(nextCategories) {
    activeCategories = normalizeCategorySet(nextCategories);
    lastQueryKey = '';
    if (selectedPoi && !activeCategories.has(selectedPoi.category)) {
      clearSelection();
    }
    maybeTriggerLazyData();
    if (enabled && lastUpdateArgs) update(lastUpdateArgs);
  }

  function update(args = {}) {
    if (disposed) return visiblePois;
    lastUpdateArgs = args;
    if (!enabled) return [];

    const {
      regionId = 'eastern-kingdoms',
      worldX,
      worldY,
      worldZ = null,
      yawDeg = 0,
      pitchDeg = 0,
      fov = 70,
      width = container?.clientWidth || 1280,
      height = container?.clientHeight || 720,
      instances = [],
      catalogNodes = [],
      maxYards = 650,
    } = args;

    const ox = Number(worldX);
    const oy = Number(worldY);
    if (!Number.isFinite(ox) || !Number.isFinite(oy)) return [];
    const oz = worldZ != null && Number.isFinite(Number(worldZ)) ? Number(worldZ) : null;

    // Re-query spatial neighborhood only when observer moves meaningfully or inputs change
    const catKey = [...activeCategories].sort().join(',');
    const movedXY = Number.isFinite(lastQueryX) && Number.isFinite(lastQueryY)
      ? Math.hypot(ox - lastQueryX, oy - lastQueryY)
      : Infinity;
    const movedZ = oz != null && Number.isFinite(lastQueryZ) ? Math.abs(oz - lastQueryZ) : 0;

    const needsRequery =
      regionId !== lastQueryRegion ||
      catKey !== lastQueryKey ||
      maxYards !== lastQueryRadius ||
      instances !== lastQueryInstancesRef ||
      catalogNodes !== lastQueryCatalogRef ||
      lazyDataRevision !== lastQueryRevision ||
      movedXY > 6 ||
      movedZ > 12;

    if (needsRequery) {
      cachedNearby = queryNearbyStreetViewPois({
        regionId,
        worldX: ox,
        worldY: oy,
        worldZ: oz,
        maxYards,
        categories: activeCategories,
        instances,
        catalogNodes,
        maxResults: 56,
      });
      lastQueryRegion = regionId;
      lastQueryKey = catKey;
      lastQueryRadius = maxYards;
      lastQueryInstancesRef = instances;
      lastQueryCatalogRef = catalogNodes;
      lastQueryRevision = lazyDataRevision;
      lastQueryX = ox;
      lastQueryY = oy;
      lastQueryZ = oz ?? NaN;
    }

    // Project all cached nearby POIs into screen space
    const projected = [];
    for (let i = 0; i < cachedNearby.length; i++) {
      const poi = cachedNearby[i];
      const proj = projectWorldPoiToScreen({
        obsX: ox,
        obsY: oy,
        obsZ: oz,
        poiX: poi.worldX,
        poiY: poi.worldY,
        poiZ: poi.worldZ,
        heightBias: poi.heightBias ?? defaultPoiHeightOffset(poi.category, poi.kind),
        yawDeg,
        pitchDeg,
        fov,
        width,
        height,
        maxYards,
      });
      if (!proj.visible || proj.opacity <= 0.03) continue;

      const liveDist = Math.round(proj.horizDist);
      projected.push({
        poi,
        x: proj.x,
        y: proj.y,
        depth: proj.depth,
        scale: proj.scale,
        opacity: proj.opacity,
        distYards: liveDist,
        bearingDeg: proj.bearingDeg,
        elevDeg: proj.elevDeg,
        rank: (poi.id === selectedPoiId ? 1000 : 0) + (poi.priority || 50) - liveDist * 0.05,
      });
    }

    // Prioritize selected pin, iconic NPCs/portals, and closest POIs; cap at MAX_VISIBLE_PINS (16)
    projected.sort((a, b) => (b.rank - a.rank) || (a.distYards - b.distYards));
    const capped = projected.slice(0, MAX_VISIBLE_PINS);

    // Deterministic screen-space anti-overlap nudging with temporal EMA smoothing (zero jitter)
    const placedBoxes = [];
    for (let i = 0; i < capped.length; i++) {
      const item = capped[i];
      const boxW = item.distYards > 280 ? 116 : 162;
      const boxH = 30;
      let targetNudgeY = 0;

      for (let pass = 0; pass < 3; pass++) {
        let collided = false;
        for (let j = 0; j < placedBoxes.length; j++) {
          const b = placedBoxes[j];
          if (Math.abs(item.x - b.x) < (boxW + b.w) * 0.44) {
            const curY = item.y + targetNudgeY;
            const dy = curY - b.y;
            if (Math.abs(dy) < boxH) {
              targetNudgeY -= (boxH - Math.abs(dy) + 4);
              collided = true;
            }
          }
        }
        if (!collided) break;
      }

      const prevNudge = smoothOffsetYById.get(item.poi.id) ?? targetNudgeY;
      const smoothedNudge = Math.abs(targetNudgeY - prevNudge) < 0.8
        ? targetNudgeY
        : prevNudge + (targetNudgeY - prevNudge) * 0.24;
      smoothOffsetYById.set(item.poi.id, smoothedNudge);

      item.finalX = item.x;
      item.finalY = Math.max(36, Math.min(height - 14, item.y + smoothedNudge));
      placedBoxes.push({ x: item.finalX, y: item.finalY, w: boxW, h: boxH });
    }

    // Sync pooled DOM pins with zero thrashing
    const nextVisibleIds = new Set();
    const nextVisibleList = [];
    let selectedScreenPos = null;

    for (let i = 0; i < capped.length; i++) {
      const item = capped[i];
      const poi = item.poi;
      poi.distYards = item.distYards;
      poi.bearingDeg = Math.round(item.bearingDeg * 10) / 10;
      poi.elevDeg = Math.round(item.elevDeg * 10) / 10;
      poi._screenX = item.finalX;
      poi._screenY = item.finalY;

      nextVisibleIds.add(poi.id);
      nextVisibleList.push(poi);

      if (poi.id === selectedPoiId) {
        selectedScreenPos = { x: item.finalX, y: item.finalY };
      }

      if (!pinsHostEl) continue;

      let el = activePinEls.get(poi.id);
      const isNew = !el;
      if (isNew) {
        el = acquirePinElement();
        el.dataset.poiId = poi.id;
        el.dataset.cat = poi.category;
        el.dataset.kind = poi.kind || poi.category;
        el.dataset.faction = poi.faction || 'neutral';
        el.setAttribute('aria-label', `${poi.name}, ${item.distYards} yards away`);
        const iconSpan = el.children[0];
        const nameSpan = el.children[1];
        if (iconSpan) iconSpan.innerHTML = getPoiGlyphSvg(poi);
        if (nameSpan) nameSpan.textContent = poi.name;
        activePinEls.set(poi.id, el);
      }

      const distSpan = el.children[2];
      const distText = `${item.distYards} yd`;
      if (distSpan && distSpan.textContent !== distText) {
        distSpan.textContent = distText;
      }

      const isSelected = poi.id === selectedPoiId;
      el.dataset.selected = isSelected ? 'true' : 'false';
      el.dataset.far = item.distYards > 280 ? 'true' : 'false';
      el.style.zIndex = isSelected ? '20' : String(Math.max(1, 18 - i));
      el.style.opacity = isSelected ? '1' : item.opacity.toFixed(3);
      el.style.transform = `translate3d(${item.finalX.toFixed(1)}px, ${item.finalY.toFixed(1)}px, 0) translate(-50%, -100%) scale(${(isSelected ? 1.06 : item.scale).toFixed(3)})`;
    }

    // Recycle pins that moved off-screen
    for (const [id, el] of activePinEls) {
      if (!nextVisibleIds.has(id)) {
        releasePinElement(el);
        activePinEls.delete(id);
        smoothOffsetYById.delete(id);
      }
    }

    // Keep floating tooltip card cleanly anchored to selected pin while panning
    if (selectedPoiId && cardEl && !cardEl.hidden) {
      if (selectedScreenPos) {
        positionCardNearPin(selectedScreenPos.x, selectedScreenPos.y, width, height);
      } else {
        // Keep card gently centered-bottom if user turns away from pin, until dismissed
        positionCardNearPin(width * 0.5, height * 0.62, width, height);
      }
    }

    visiblePois = nextVisibleList;
    return visiblePois;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    unsubLazy();
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', onWindowKeyDown);
    }
    container?.removeEventListener('pointerdown', onContainerPointerDown);
    activePinEls.clear();
    freePinPool.length = 0;
    smoothOffsetYById.clear();
    cachedNearby = [];
    visiblePois = [];
    rootEl?.remove();
  }

  // Trigger optional background preload if enabled at mount
  if (enabled) maybeTriggerLazyData();

  return {
    rootEl,
    setEnabled,
    isEnabled: () => enabled,
    setCategories,
    getCategories: () => new Set(activeCategories),
    selectPoi,
    clearSelection,
    update,
    getVisiblePois: () => visiblePois,
    getNearbyPois: () => cachedNearby,
    dispose,
  };
}
