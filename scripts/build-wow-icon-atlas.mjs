#!/usr/bin/env node
/**
 * Build the authentic World of Warcraft icon texture atlas for WoWCosmos.
 *
 * Outputs:
 *   - src/gathering/icons-atlas.webp  (single crisp WebP sprite sheet of 40x40 tiles)
 *   - src/gathering/icons-atlas.json  (tileSize, cols, width, height, icons, nodeIcons)
 *
 * Usage:
 *   node scripts/build-wow-icon-atlas.mjs
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CATALOG_PATH = path.join(ROOT, 'src/gathering/catalog.json');
const OUT_WEBP = path.join(ROOT, 'src/gathering/icons-atlas.webp');
const OUT_JSON = path.join(ROOT, 'src/gathering/icons-atlas.json');

const TILE_SIZE = 40;
const CONCURRENCY = 10;
const WOW_ICON_LARGE = (name) => `https://wow.zamimg.com/images/wow/icons/large/${name}.jpg`;
const WOW_ICON_MEDIUM = (name) => `https://wow.zamimg.com/images/wow/icons/medium/${name}.jpg`;
const QUESTIE_AVAILABLE_URL = 'https://raw.githubusercontent.com/Questie/Questie/master/Icons/available.png';

/**
 * Raw WoW icon names to include directly in the atlas (key === wowIconName).
 * Covers Herbalism, Mining, Fishing, Treasures, Gas Clouds, and shared category icons.
 */
const RAW_WOW_ICONS = [
  // 1. Herbalism — Classic / Forever / TBC / Wrath (prompt core)
  'inv_misc_flower_02',              // Peacebloom
  'inv_misc_herb_10',                // Silverleaf
  'inv_misc_herb_07',                // Earthroot
  'inv_jewelry_talisman_03',         // Mageroyal
  'inv_misc_root_01',                // Briarthorn
  'inv_misc_herb_11',                // Stranglekelp
  'inv_misc_herb_01',                // Bruiseweed
  'inv_misc_flower_01',              // Wild Steelbloom
  'inv_misc_dust_02',                // Grave Moss
  'inv_misc_herb_03',                // Kingsblood
  'inv_misc_root_02',                // Liferoot
  'inv_misc_herb_12',                // Fadeleaf
  'inv_misc_herb_15',                // Goldthorn
  'inv_misc_herb_08',                // Khadgar's Whisker
  'inv_misc_flower_03',              // Wintersbite
  'inv_misc_herb_19',                // Firebloom
  'inv_misc_herb_17',                // Purple Lotus
  'inv_misc_herb_13',                // Arthas' Tears
  'inv_misc_herb_18',                // Sungrass
  'inv_misc_herb_14',                // Blindweed
  'inv_mushroom_08',                 // Ghost Mushroom
  'inv_misc_herb_16',                // Gromsblood
  'inv_misc_herb_sansamroot',        // Golden Sansam
  'inv_misc_herb_dreamfoil',         // Dreamfoil
  'inv_misc_herb_mountainsilversage',// Mountain Silversage / Demonsage
  'inv_misc_herb_plaguebloom',       // Plaguebloom / Sorrowmoss
  'inv_misc_herb_icecap',            // Icecap
  'inv_misc_herb_blacklotus',        // Black Lotus
  'inv_misc_herb_felweed',           // Felweed
  'inv_misc_herb_dreamingglory',     // Dreaming Glory
  'inv_misc_herb_ragveil',           // Ragveil
  'inv_misc_herb_terrocone',         // Terocone
  'inv_misc_herb_netherbloom',       // Netherbloom
  'inv_misc_herb_nightmarevine',     // Nightmare Vine
  'inv_misc_herb_manathistle',       // Mana Thistle
  'inv_misc_herb_goldclover',        // Goldclover
  'inv_misc_herb_tigerlily',         // Tiger Lily
  'inv_misc_herb_icethorn',          // Icethorn
  'inv_misc_herb_frostlotus',        // Frost Lotus
  'trade_herbalism',                 // Fallback herb icon

  // 1b. Herbalism — TBC / Wrath / Cata / MoP / WoD / Legion / BfA / DF / TWW authentic icons
  'inv_misc_herb_11a',               // Bloodthistle
  'inv_misc_herb_flamecap',          // Flame Cap
  'inv_misc_herb_evergreenmoss',     // Adder's Tongue
  'inv_misc_herb_whispervine',       // Lichbloom
  'inv_misc_herb_talandrasrose',     // Talandra's Rose
  'inv_misc_herb_09',                // Firethorn
  'inv_misc_herb_dragonsteeth',      // Dragon's Teeth
  'inv_misc_herb_azsharasveil',      // Azshara's Veil
  'inv_misc_herb_cinderbloom',       // Cinderbloom
  'inv_misc_herb_stormvine',         // Stormvine
  'inv_misc_herb_heartblossom',      // Heartblossom
  'inv_misc_herb_twilightjasmine',   // Twilight Jasmine
  'inv_misc_herb_whiptail',          // Whiptail
  'inv_misc_herb_goldenlotus',       // Golden Lotus
  'inv_misc_herb_foolscap',          // Fool's Cap
  'inv_misc_herb_snowlily',          // Snow Lily
  'inv_misc_herb_silkweed',          // Silkweed
  'inv_misc_herb_jadetealeaf',       // Green Tea Leaf
  'inv_misc_herb_rainpoppy',         // Rain Poppy
  'inv_misc_herb_chamlotus',         // Sha-Touched Herb
  'inv_misc_herb_taladororchid',     // Talador Orchid
  'inv_misc_herb_arrowbloom',        // Nagrand Arrowbloom
  'inv_misc_herb_starflower',        // Starflower
  'inv_misc_herb_flytrap',           // Gorgrond Flytrap
  'inv_misc_herb_fireweed',          // Fireweed
  'inv_misc_herb_frostweed',         // Frostweed
  'inv_herbalism_70_aethril',        // Aethril
  'inv_herbalism_70_dreamleaf',      // Dreamleaf
  'inv_herbalism_70_fjarnskaggl',    // Fjarnskaggl
  'inv_herbalism_70_foxflower',      // Foxflower
  'inv_herbalism_70_starlightrosepetals', // Starlight Rose
  'inv_misc_herb_astralglory',       // Astral Glory
  'inv_misc_herb_akundasbite',       // Akunda's Bite
  'inv_misc_herb_anchorweed',        // Anchor Weed
  'inv_misc_herb_riverbud',          // Riverbud
  'inv_misc_herb_seastalk',          // Sea Stalks
  'inv_misc_herb_starmoss',          // Star Moss
  'inv_misc_herb_winterskiss',       // Winter's Kiss
  'inv_misc_herb_bubblepoppy',       // Bubble Poppy
  'inv_misc_herb_saxifrage',         // Saxifrage
  'inv_misc_herb_writhebark',        // Writhebark
  'inv_misc_herb_mycobloom',         // Mycobloom
  'inv_misc_herb_blessingblossom',   // Blessing Blossom
  'inv_misc_herb_luredrop',          // Luredrop
  'inv_misc_herb_orbinid',           // Orbinid
  'inv_misc_herb_arathorsspear',     // Arathor's Spear

  // 2. Mining — Classic / TBC / Wrath (prompt core)
  'inv_ore_copper_01',               // Copper
  'inv_ore_tin_01',                  // Tin
  'inv_stone_16',                    // Silver
  'inv_ore_iron_01',                 // Iron
  'inv_ore_gold_01',                 // Gold
  'inv_ore_mithril_02',              // Mithril
  'inv_ore_truesilver_01',           // Truesilver
  'inv_ore_mithril_01',              // Dark Iron (authentic WoW item 11370 icon)
  'inv_ore_thorium_02',              // Thorium / Rich Thorium / Heavy Thorium
  'inv_ore_feliron',                 // Fel Iron
  'inv_ore_adamantium',              // Adamantite
  'inv_ore_khorium',                 // Khorium
  'inv_ore_cobalt',                  // Cobalt
  'inv_ore_saronite_01',             // Saronite
  'inv_ore_platinum_01',             // Titanium
  'trade_mining',                    // Fallback mine icon

  // 2b. Mining — Classic quest veins & MoP / WoD / Legion / BfA / SL / DF / TWW authentic icons
  'inv_misc_gem_bloodstone_01',      // Lesser Bloodstone
  'inv_ore_thorium_01',              // Incendicite / Nethercite
  'inv_ore_ghostiron',               // Ghost Iron
  'inv_ore_trilliumwhite',           // Trillium
  'inv_ore_trueironore',             // True Iron
  'inv_ore_blackrock_ore',           // Blackrock
  'inv_leystone',                    // Leystone
  'inv_felslate',                    // Felslate
  'inv_ore_platinum',                // Platinum
  'inv_ore_stormsilver',             // Storm Silver
  'inv_ore_osmenite',                // Osmenite
  'inv_ore_oxxein',                  // Oxxein
  'inv_ore_elethium',                // Elethium
  'inv_ore_solenium',                // Solenium
  'inv_ore_sinvyr',                  // Sinvyr
  'inv_ore_draconium',               // Draconium
  'inv_ore_bismuth',                 // Bismuth

  // 3. Fishing & Treasures & Gas (prompt core + extra authentic)
  'inv_misc_monsterhead_04',         // Oily Blackmouth
  'inv_misc_monsterhead_01',         // Firefin Snapper
  'inv_misc_fish_20',                // Sagefish / Greater Sagefish
  'inv_misc_fish_11',                // Stonescale Eel
  'inv_misc_monsterhead_03',         // Deviate Fish
  'inv_crate_02',                    // Floating Wreckage / Debris / Flotsam / Cargo
  'inv_misc_fish_02',                // Generic fish pool
  'trade_fishing',                   // Fishing category icon
  'inv_box_01',                      // Treasure / Chest
  'inv_elemental_mote_air01',        // Gas Cloud
  'inv_elemental_mote_water01',      // Elemental Water / Pure Water
  'inv_elemental_mote_fire01',       // Pool of Fire / Magma Thresher
  'inv_potion_25',                   // Oil Spill / Ichor Spill
  'inv_misc_fish_03',                // Salmon / Trout
  'inv_misc_fish_04',                // Herring / Mackerel / Snapper / Perch / Bass
  'inv_misc_fish_21',                // Mudfish / Catfish / Sporefish / Sturgeon / Loach
  'inv_misc_fish_33',                // Tuna / Shark / Barracuda / Manta / Piranha
  'inv_misc_fish_51',                // Octopus / Cuttlefish / Shrimp / Sea Scorpion
  'inv_misc_shell_01',               // Giant Clam
  'inv_box_02',                      // Footlocker / Strongbox
  'inv_misc_ornatebox',              // Lockbox / Reliquary / Trove
  'inv_egg_03',                      // Eggs & Nests
  'inv_potion_33',                   // Blood of Heroes
  'inv_mushroom_02',                 // Glowcap
  'inv_misc_gem_crystal_01',         // Ancient Mana / Prismatic Crystal / Apexis / Everfrost
  'inv_misc_dust_01',                // Un'Goro Dirt Pile / Dark Soil
  'inv_misc_slime_01',               // Jelly Deposit
  'inv_drink_05',                    // Twice-Fortified Arcwine
];

/**
 * Semantic icon aliases -> underlying source spec.
 * Keys sharing the same source share the exact same tile [col, row] in the WebP atlas.
 */
const SEMANTIC_ICONS = {
  // Alias for Dark Iron Ore (authentic WoW icon is inv_ore_mithril_01)
  inv_ore_darkiron_01: { wow: 'inv_ore_mithril_01' },

  // 4. General World POIs
  poi_quest:        { url: QUESTIE_AVAILABLE_URL, transparent: true },
  poi_flightmaster: { wow: 'ability_mount_gryphon_01' },
  poi_innkeeper:    { wow: 'inv_misc_rune_01' },
  poi_banker:       { wow: 'inv_misc_coin_02' },
  poi_auctioneer:   { wow: 'inv_misc_coin_01' },
  poi_repair:       { wow: 'trade_blacksmithing' },
  poi_vendor:       { wow: 'inv_misc_bag_08' },
  poi_mailbox:      { wow: 'inv_letter_15' },
  poi_spirit:       { wow: 'spell_holy_guardianspirit' },
  poi_stable:       { wow: 'ability_hunter_beasttaming' },
  poi_forge:        { wow: 'spell_fire_fire' },
  poi_book:         { wow: 'inv_misc_book_09' },
  poi_rare:         { wow: 'ability_creature_cursed_02' },
  poi_boss:         { wow: 'inv_misc_head_dragon_01' },
  poi_item:         { wow: 'inv_misc_bag_10' },

  // 5. All 9 Class Trainers
  class_druid:      { wow: 'classicon_druid' },
  class_hunter:     { wow: 'classicon_hunter' },
  class_mage:       { wow: 'classicon_mage' },
  class_paladin:    { wow: 'classicon_paladin' },
  class_priest:     { wow: 'classicon_priest' },
  class_rogue:      { wow: 'classicon_rogue' },
  class_shaman:     { wow: 'classicon_shaman' },
  class_warlock:    { wow: 'classicon_warlock' },
  class_warrior:    { wow: 'classicon_warrior' },

  // 6. All 12 Profession Trainers
  prof_alchemy:        { wow: 'trade_alchemy' },
  prof_blacksmithing:  { wow: 'trade_blacksmithing' },
  prof_cooking:        { wow: 'inv_misc_food_15' },
  prof_enchanting:     { wow: 'trade_engraving' },
  prof_engineering:    { wow: 'trade_engineering' },
  'prof_first-aid':    { wow: 'spell_holy_sealofsacrifice' },
  prof_fishing:        { wow: 'trade_fishing' },
  prof_herbalism:      { wow: 'trade_herbalism' },
  prof_leatherworking: { wow: 'trade_leatherworking' },
  prof_mining:         { wow: 'trade_mining' },
  prof_skinning:       { wow: 'inv_misc_pelt_wolf_01' },
  prof_tailoring:      { wow: 'trade_tailoring' },
};

/**
 * Map a gathering catalog node ({ name, cat }) to the best authentic iconKey in the atlas.
 */
function resolveNodeIconKey(node) {
  const n = String(node.name || '').toLowerCase();
  const cat = node.cat;

  if (cat === 'herb') {
    const HERB_RULES = [
      ['peacebloom', 'inv_misc_flower_02'],
      ['silverleaf', 'inv_misc_herb_10'],
      ['argentleaf', 'inv_misc_herb_10'],
      ['earthroot', 'inv_misc_herb_07'],
      ['azeroot', 'inv_misc_herb_07'],
      ['mageroyal', 'inv_jewelry_talisman_03'],
      ['briarthorn', 'inv_misc_root_01'],
      ['sanguithorn', 'inv_misc_root_01'],
      ['stranglekelp', 'inv_misc_herb_11'],
      ['zin\'anthid', 'inv_misc_herb_11'],
      ['bruiseweed', 'inv_misc_herb_01'],
      ['wild steelbloom', 'inv_misc_flower_01'],
      ['hochenblume', 'inv_misc_flower_01'],
      ['grave moss', 'inv_misc_dust_02'],
      ['kingsblood', 'inv_misc_herb_03'],
      ['liferoot', 'inv_misc_root_02'],
      ['marrowroot', 'inv_misc_root_02'],
      ['fadeleaf', 'inv_misc_herb_12'],
      ['withered herb', 'inv_misc_herb_12'],
      ['goldthorn', 'inv_misc_herb_15'],
      ['khadgar\'s whisker', 'inv_misc_herb_08'],
      ['wintersbite', 'inv_misc_flower_03'],
      ['firebloom', 'inv_misc_herb_19'],
      ['vigil\'s torch', 'inv_misc_herb_19'],
      ['purple lotus', 'inv_misc_herb_17'],
      ['widowbloom', 'inv_misc_herb_17'],
      ['arthas\' tears', 'inv_misc_herb_13'],
      ['phantom bloom', 'inv_misc_herb_13'],
      ['sungrass', 'inv_misc_herb_18'],
      ['blindweed', 'inv_misc_herb_14'],
      ['ghost mushroom', 'inv_mushroom_08'],
      ['gromsblood', 'inv_misc_herb_16'],
      ['golden sansam', 'inv_misc_herb_sansamroot'],
      ['dreamfoil', 'inv_misc_herb_dreamfoil'],
      ['mountain silversage', 'inv_misc_herb_mountainsilversage'],
      ['demonsage', 'inv_misc_herb_mountainsilversage'],
      ['plaguebloom', 'inv_misc_herb_plaguebloom'],
      ['sorrowmoss', 'inv_misc_herb_plaguebloom'],
      ['icecap', 'inv_misc_herb_icecap'],
      ['frozen herb', 'inv_misc_herb_icecap'],
      ['black lotus', 'inv_misc_herb_blacklotus'],
      ['death blossom', 'inv_misc_herb_blacklotus'],
      ['felweed', 'inv_misc_herb_felweed'],
      ['fel-encrusted', 'inv_misc_herb_felweed'],
      ['dreaming glory', 'inv_misc_herb_dreamingglory'],
      ['rising glory', 'inv_misc_herb_dreamingglory'],
      ['ragveil', 'inv_misc_herb_ragveil'],
      ['terocone', 'inv_misc_herb_terrocone'],
      ['netherbloom', 'inv_misc_herb_netherbloom'],
      ['netherdust', 'inv_misc_herb_netherbloom'],
      ['nightmare vine', 'inv_misc_herb_nightmarevine'],
      ['nightshade', 'inv_misc_herb_nightmarevine'],
      ['mana thistle', 'inv_misc_herb_manathistle'],
      ['mana lily', 'inv_misc_herb_manathistle'],
      ['bloodthistle', 'inv_misc_herb_11a'],
      ['flame cap', 'inv_misc_herb_flamecap'],
      ['adder\'s tongue', 'inv_misc_herb_evergreenmoss'],
      ['goldclover', 'inv_misc_herb_goldclover'],
      ['icethorn', 'inv_misc_herb_icethorn'],
      ['lichbloom', 'inv_misc_herb_whispervine'],
      ['talandra\'s rose', 'inv_misc_herb_talandrasrose'],
      ['siren\'s sting', 'inv_misc_herb_talandrasrose'],
      ['tiger lily', 'inv_misc_herb_tigerlily'],
      ['firethorn', 'inv_misc_herb_09'],
      ['frost lotus', 'inv_misc_herb_frostlotus'],
      ['dragon\'s teeth', 'inv_misc_herb_dragonsteeth'],
      ['azshara\'s veil', 'inv_misc_herb_azsharasveil'],
      ['hyjal silphium', 'inv_misc_flower_02'],
      ['tomb weed', 'inv_misc_dust_02'],
      ['nightmare moss', 'inv_misc_dust_02'],
      ['dreamroot', 'inv_misc_herb_07'],
      ['star lotus', 'inv_misc_herb_blacklotus'],
      ['moonroot', 'inv_misc_herb_dreamfoil'],
      ['cinderbloom', 'inv_misc_herb_cinderbloom'],
      ['stormvine', 'inv_misc_herb_stormvine'],
      ['heartblossom', 'inv_misc_herb_heartblossom'],
      ['twilight jasmine', 'inv_misc_herb_twilightjasmine'],
      ['whiptail', 'inv_misc_herb_whiptail'],
      ['golden lotus', 'inv_misc_herb_goldenlotus'],
      ['fool\'s cap', 'inv_misc_herb_foolscap'],
      ['snow lily', 'inv_misc_herb_snowlily'],
      ['silkweed', 'inv_misc_herb_silkweed'],
      ['green tea leaf', 'inv_misc_herb_jadetealeaf'],
      ['rain poppy', 'inv_misc_herb_rainpoppy'],
      ['sha-touched', 'inv_misc_herb_chamlotus'],
      ['talador orchid', 'inv_misc_herb_taladororchid'],
      ['arrowbloom', 'inv_misc_herb_arrowbloom'],
      ['starflower', 'inv_misc_herb_starflower'],
      ['flytrap', 'inv_misc_herb_flytrap'],
      ['fireweed', 'inv_misc_herb_fireweed'],
      ['frostweed', 'inv_misc_herb_frostweed'],
      ['aethril', 'inv_herbalism_70_aethril'],
      ['dreamleaf', 'inv_herbalism_70_dreamleaf'],
      ['fjarnskaggl', 'inv_herbalism_70_fjarnskaggl'],
      ['foxflower', 'inv_herbalism_70_foxflower'],
      ['starlight rose', 'inv_herbalism_70_starlightrosepetals'],
      ['astral glory', 'inv_misc_herb_astralglory'],
      ['akunda\'s bite', 'inv_misc_herb_akundasbite'],
      ['anchor weed', 'inv_misc_herb_anchorweed'],
      ['riverbud', 'inv_misc_herb_riverbud'],
      ['sea stalks', 'inv_misc_herb_seastalk'],
      ['star moss', 'inv_misc_herb_starmoss'],
      ['winter\'s kiss', 'inv_misc_herb_winterskiss'],
      ['first flower', 'inv_misc_flower_02'],
      ['tranquility bloom', 'inv_misc_flower_02'],
      ['bubble poppy', 'inv_misc_herb_bubblepoppy'],
      ['saxifrage', 'inv_misc_herb_saxifrage'],
      ['writhebark', 'inv_misc_herb_writhebark'],
      ['mycobloom', 'inv_misc_herb_mycobloom'],
      ['blessing blossom', 'inv_misc_herb_blessingblossom'],
      ['luredrop', 'inv_misc_herb_luredrop'],
      ['orbinid', 'inv_misc_herb_orbinid'],
      ['arathor\'s spear', 'inv_misc_herb_arathorsspear'],
    ];
    for (const [needle, key] of HERB_RULES) {
      if (n.includes(needle)) return key;
    }
    return 'trade_herbalism';
  }

  if (cat === 'mine') {
    // Ordered most-specific first (e.g. "dark iron", "fel iron", "ghost iron", "true iron" before "iron";
    // "truesilver" & "storm silver" before "silver").
    const MINE_RULES = [
      ['starsilver', 'inv_ore_truesilver_01'],
      ['moonstone', 'inv_stone_16'],
      ['amber', 'inv_misc_gem_bloodstone_01'],
      ['obsidian', 'inv_ore_mithril_01'],
      ['dark iron', 'inv_ore_mithril_01'],
      ['obsidium', 'inv_ore_mithril_01'],
      ['fel iron', 'inv_ore_feliron'],
      ['ghost iron', 'inv_ore_ghostiron'],
      ['true iron', 'inv_ore_trueironore'],
      ['ironclaw', 'inv_ore_iron_01'],
      ['truesilver', 'inv_ore_truesilver_01'],
      ['elementium', 'inv_ore_truesilver_01'],
      ['storm silver', 'inv_ore_stormsilver'],
      ['silver', 'inv_stone_16'],
      ['copper', 'inv_ore_copper_01'],
      ['tin', 'inv_ore_tin_01'],
      ['iron', 'inv_ore_iron_01'],
      ['monelite', 'inv_ore_iron_01'],
      ['gold', 'inv_ore_gold_01'],
      ['pyrite', 'inv_ore_gold_01'],
      ['mithril', 'inv_ore_mithril_02'],
      ['thorium', 'inv_ore_thorium_02'],
      ['bloodstone', 'inv_misc_gem_bloodstone_01'],
      ['incendicite', 'inv_ore_thorium_01'],
      ['nethercite', 'inv_ore_thorium_01'],
      ['adamantite', 'inv_ore_adamantium'],
      ['phaedrum', 'inv_ore_adamantium'],
      ['khorium', 'inv_ore_khorium'],
      ['kyparite', 'inv_ore_khorium'],
      ['aqirite', 'inv_ore_khorium'],
      ['cobalt', 'inv_ore_cobalt'],
      ['laestrite', 'inv_ore_cobalt'],
      ['saronite', 'inv_ore_saronite_01'],
      ['serevite', 'inv_ore_saronite_01'],
      ['titanium', 'inv_ore_platinum_01'],
      ['empyrium', 'inv_ore_platinum_01'],
      ['platinum', 'inv_ore_platinum'],
      ['progenium', 'inv_ore_platinum'],
      ['trillium', 'inv_ore_trilliumwhite'],
      ['blackrock', 'inv_ore_blackrock_ore'],
      ['leystone', 'inv_leystone'],
      ['felslate', 'inv_felslate'],
      ['osmenite', 'inv_ore_osmenite'],
      ['oxxein', 'inv_ore_oxxein'],
      ['elethium', 'inv_ore_elethium'],
      ['solenium', 'inv_ore_solenium'],
      ['sinvyr', 'inv_ore_sinvyr'],
      ['draconium', 'inv_ore_draconium'],
      ['bismuth', 'inv_ore_bismuth'],
    ];
    for (const [needle, key] of MINE_RULES) {
      if (n.includes(needle)) return key;
    }
    return 'trade_mining';
  }

  if (cat === 'fish') {
    const FISH_RULES = [
      ['oily blackmouth', 'inv_misc_monsterhead_04'],
      ['firefin snapper', 'inv_misc_monsterhead_01'],
      ['sagefish', 'inv_misc_fish_20'],
      ['stonescale eel', 'inv_misc_fish_11'],
      ['eel', 'inv_misc_fish_11'],
      ['deviate', 'inv_misc_monsterhead_03'],
      ['wreckage', 'inv_crate_02'],
      ['debris', 'inv_crate_02'],
      ['flotsam', 'inv_crate_02'],
      ['cargo', 'inv_crate_02'],
      ['treasure', 'inv_box_01'],
      ['elemental water', 'inv_elemental_mote_water01'],
      ['pure water', 'inv_elemental_mote_water01'],
      ['pool of fire', 'inv_elemental_mote_fire01'],
      ['magma', 'inv_elemental_mote_fire01'],
      ['oil spill', 'inv_potion_25'],
      ['ichor', 'inv_potion_25'],
      ['rotpool', 'inv_potion_25'],
      ['viscous', 'inv_potion_25'],
      ['salmon', 'inv_misc_fish_03'],
      ['trout', 'inv_misc_fish_03'],
      ['herring', 'inv_misc_fish_04'],
      ['mackerel', 'inv_misc_fish_04'],
      ['snapper', 'inv_misc_fish_04'],
      ['perch', 'inv_misc_fish_04'],
      ['bass', 'inv_misc_fish_04'],
      ['mudfish', 'inv_misc_fish_21'],
      ['catfish', 'inv_misc_fish_21'],
      ['sporefish', 'inv_misc_fish_21'],
      ['sturgeon', 'inv_misc_fish_21'],
      ['loach', 'inv_misc_fish_21'],
      ['lungfish', 'inv_misc_fish_21'],
      ['paddlefish', 'inv_misc_fish_21'],
      ['tuna', 'inv_misc_fish_33'],
      ['shark', 'inv_misc_fish_33'],
      ['barracuda', 'inv_misc_fish_33'],
      ['manta', 'inv_misc_fish_33'],
      ['stormray', 'inv_misc_fish_33'],
      ['piranha', 'inv_misc_fish_33'],
      ['pirahna', 'inv_misc_fish_33'],
      ['winter squid', 'inv_misc_fish_51'],
      ['lobster', 'inv_misc_fish_51'],
      ['mightfish', 'inv_misc_fish_33'],
      ['albacore', 'inv_misc_fish_33'],
      ['redgill', 'inv_misc_fish_03'],
      ['loch frenzy', 'inv_misc_fish_03'],
      ['smallfish', 'inv_misc_fish_02'],
      ['octopus', 'inv_misc_fish_51'],
      ['cuttlefish', 'inv_misc_fish_51'],
      ['shrimp', 'inv_misc_fish_51'],
      ['man o\' war', 'inv_misc_fish_51'],
      ['sea scorpion', 'inv_misc_fish_51'],
      ['ammonite', 'inv_misc_fish_51'],
    ];
    for (const [needle, key] of FISH_RULES) {
      if (n.includes(needle)) return key;
    }
    return 'inv_misc_fish_02';
  }

  if (cat === 'treasure') {
    const TREASURE_RULES = [
      ['giant clam', 'inv_misc_shell_01'],
      ['footlocker', 'inv_box_02'],
      ['strongbox', 'inv_box_02'],
      ['lockbox', 'inv_misc_ornatebox'],
      ['reliquary', 'inv_misc_ornatebox'],
      ['trove', 'inv_misc_ornatebox'],
      ['egg', 'inv_egg_03'],
      ['nest', 'inv_egg_03'],
      ['blood of heroes', 'inv_potion_33'],
      ['bloodpetal', 'inv_misc_flower_02'],
      ['glowcap', 'inv_mushroom_02'],
      ['dirt pile', 'inv_misc_dust_01'],
      ['dark soil', 'inv_misc_dust_01'],
      ['tome', 'poi_book'],
      ['arcwine', 'inv_drink_05'],
      ['leypetal', 'inv_misc_herb_17'],
      ['jelly', 'inv_misc_slime_01'],
      ['mana', 'inv_misc_gem_crystal_01'],
      ['crystal', 'inv_misc_gem_crystal_01'],
      ['shard', 'inv_misc_gem_crystal_01'],
      ['everfrost', 'inv_misc_gem_crystal_01'],
    ];
    for (const [needle, key] of TREASURE_RULES) {
      if (n.includes(needle)) return key;
    }
    return 'inv_box_01';
  }

  if (cat === 'gas') {
    if (n.includes('cinder')) return 'inv_elemental_mote_fire01';
    if (n.includes('steam') || n.includes('swamp')) return 'inv_elemental_mote_water01';
    return 'inv_elemental_mote_air01';
  }

  return 'inv_box_01';
}

/**
 * Fetch an icon buffer (prefers 56x56 large for sharp downsampling, falls back to 36x36 medium).
 */
async function fetchIconBuffer(source) {
  if (source.url) {
    const res = await fetch(source.url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${source.url}`);
    return { buffer: Buffer.from(await res.arrayBuffer()), transparent: Boolean(source.transparent) };
  }
  for (const url of [WOW_ICON_LARGE(source.wow), WOW_ICON_MEDIUM(source.wow)]) {
    const res = await fetch(url);
    if (res.ok) {
      return { buffer: Buffer.from(await res.arrayBuffer()), transparent: false };
    }
  }
  throw new Error(`HTTP 404 for WoW icon "${source.wow}" (large & medium)`);
}

/**
 * Process a downloaded icon into an exact TILE_SIZE x TILE_SIZE RGBA PNG tile buffer.
 * Square WoW icons have their thin dark 2-3px border cropped off (inner 90%) before resizing.
 */
async function renderTileBuffer(buffer, transparent) {
  if (transparent) {
    // Transparent icon (e.g. Questie golden "!"): fit neatly inside TILE_SIZE with 2px breathing room
    const inner = TILE_SIZE - 4;
    const fitted = await sharp(buffer)
      .ensureAlpha()
      .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: 'lanczos3' })
      .toBuffer();
    return sharp({
      create: {
        width: TILE_SIZE,
        height: TILE_SIZE,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([{ input: fitted, left: 2, top: 2 }])
      .png()
      .toBuffer();
  }

  const meta = await sharp(buffer).metadata();
  const w = meta.width || 56;
  const h = meta.height || 56;
  // Crop inner ~90% (removes the 2-3px dark WoW icon border cleanly on both 56x56 and 36x36 sources)
  const insetX = Math.max(1, Math.round(w * 0.05));
  const insetY = Math.max(1, Math.round(h * 0.05));
  const cropW = Math.max(1, w - insetX * 2);
  const cropH = Math.max(1, h - insetY * 2);

  return sharp(buffer)
    .extract({ left: insetX, top: insetY, width: cropW, height: cropH })
    .ensureAlpha()
    .resize(TILE_SIZE, TILE_SIZE, { fit: 'cover', kernel: 'lanczos3' })
    .png()
    .toBuffer();
}

/**
 * Simple concurrency-limited async mapper.
 */
async function mapPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;
  async function run() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= items.length) return;
      results[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, run));
  return results;
}

async function main() {
  const catalog = JSON.parse(await fs.readFile(CATALOG_PATH, 'utf8'));

  // Build deduplicated list of unique texture sources and key -> sourceId mapping
  const uniqueSources = new Map(); // sourceId -> { wow? | url?, transparent? }
  const keyToSourceId = new Map(); // iconKey -> sourceId

  for (const name of RAW_WOW_ICONS) {
    const sourceId = `wow:${name}`;
    if (!uniqueSources.has(sourceId)) {
      uniqueSources.set(sourceId, { wow: name });
    }
    keyToSourceId.set(name, sourceId);
  }

  for (const [key, spec] of Object.entries(SEMANTIC_ICONS)) {
    const sourceId = spec.url ? `url:${spec.url}` : `wow:${spec.wow}`;
    if (!uniqueSources.has(sourceId)) {
      uniqueSources.set(sourceId, spec);
    }
    keyToSourceId.set(key, sourceId);
  }

  const sourceEntries = [...uniqueSources.entries()];
  console.log(`Fetching ${sourceEntries.length} unique authentic WoW icons (${keyToSourceId.size} icon keys, concurrency=${CONCURRENCY})...`);

  const failures = [];
  const tiles = await mapPool(sourceEntries, CONCURRENCY, async ([sourceId, spec]) => {
    try {
      const { buffer, transparent } = await fetchIconBuffer(spec);
      const tileBuf = await renderTileBuffer(buffer, transparent);
      return { sourceId, tileBuf };
    } catch (err) {
      failures.push({ sourceId, error: err.message });
      return { sourceId, tileBuf: null };
    }
  });

  if (failures.length > 0) {
    console.error(`\nERROR: ${failures.length} icon fetch(es) failed:`);
    for (const f of failures) console.error(`  - ${f.sourceId}: ${f.error}`);
    process.exitCode = 1;
    return;
  }

  // Pack unique tiles into a clean square-ish grid
  const tileCount = tiles.length;
  const cols = Math.ceil(Math.sqrt(tileCount));
  const rows = Math.ceil(tileCount / cols);
  const width = cols * TILE_SIZE;
  const height = rows * TILE_SIZE;

  const sourceCoords = new Map();
  const composites = tiles.map((tile, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    sourceCoords.set(tile.sourceId, [col, row]);
    return {
      input: tile.tileBuf,
      left: col * TILE_SIZE,
      top: row * TILE_SIZE,
    };
  });

  await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .webp({ quality: 90, alphaQuality: 100, effort: 6 })
    .toFile(OUT_WEBP);

  // Build icons map
  const icons = {};
  for (const [key, sourceId] of keyToSourceId.entries()) {
    const coords = sourceCoords.get(sourceId);
    if (!coords) throw new Error(`Missing atlas coordinates for key "${key}" (${sourceId})`);
    icons[key] = coords;
  }

  // Build nodeIcons map covering 100% of catalog.json nodes
  const nodeIcons = {};
  const nodeEntries = Object.entries(catalog.nodes);
  for (const [nodeId, node] of nodeEntries) {
    const iconKey = resolveNodeIconKey(node);
    if (!icons[iconKey]) {
      throw new Error(`Node ${nodeId} ("${node.name}") resolved to unknown iconKey "${iconKey}"`);
    }
    nodeIcons[nodeId] = iconKey;
  }

  const manifest = {
    tileSize: TILE_SIZE,
    cols,
    width,
    height,
    icons,
    nodeIcons,
  };

  await fs.writeFile(OUT_JSON, JSON.stringify(manifest) + '\n', 'utf8');

  const [webpStat, jsonStat] = await Promise.all([fs.stat(OUT_WEBP), fs.stat(OUT_JSON)]);
  const mappedCount = Object.keys(nodeIcons).length;
  const distinctNodeIcons = new Set(Object.values(nodeIcons)).size;

  console.log('\nAtlas build complete!');
  console.log(`  Unique tiles packed: ${tileCount} (${cols}x${rows} grid -> ${width}x${height}px, tileSize=${TILE_SIZE})`);
  console.log(`  Icon keys exported:  ${Object.keys(icons).length}`);
  console.log(`  Failed fetches:      ${failures.length}`);
  console.log(`  Catalog coverage:    ${mappedCount}/${nodeEntries.length} nodes (${((mappedCount / nodeEntries.length) * 100).toFixed(1)}%, ${distinctNodeIcons} distinct node icons)`);
  console.log(`  ${path.relative(ROOT, OUT_WEBP)}: ${webpStat.size.toLocaleString()} bytes (${(webpStat.size / 1024).toFixed(1)} KB)`);
  console.log(`  ${path.relative(ROOT, OUT_JSON)}: ${jsonStat.size.toLocaleString()} bytes (${(jsonStat.size / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
