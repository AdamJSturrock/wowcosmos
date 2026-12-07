// Era-accurate recommended outdoor zone level ranges across every edition & expansion.
// Capitals and non-combat sanctuaries/portals return null.

const CAPITAL_AND_SANCTUARY_IDS = new Set([
  // Forever / Classic capitals
  'stormwind',
  'stormwind-city',
  'ironforge',
  'darnassus',
  'orgrimmar',
  'undercity',
  'thunder-bluff',
  // Retail capitals & major non-combat hubs
  'the-exodar',
  'gilneas-city',
  'silvermoon-city',
  'shattrath-city',
  'dalaran-northrend',
  'shrine-of-two-moons',
  'shrine-of-seven-stars',
  'stormshield',
  'warspear',
  'dalaran-broken-isles',
  'boralus',
  'dazaralor',
  'oribos',
  'valdrakken',
  'dornogal',
  'the-vindicaar',
  'thunder-totem',
  'the-maelstrom-rift',
  'the-motherlode',
  'vaults-of-atalutek',
  'darkmoon-island',
  'founders-point',
]);

// Authentic Classic (1–60) & WoW: Forever outdoor zone brackets
const CLASSIC_LEVELS = {
  // Kalimdor
  teldrassil: '1–10',
  'teldrassil-before-the-burning': '1–10',
  durotar: '1–10',
  mulgore: '1–10',
  darkshore: '10–20',
  'the-barrens': '10–25',
  'northern-barrens': '10–20',
  'southern-barrens': '20–25',
  'stonetalon-mountains': '15–27',
  ashenvale: '18–30',
  'thousand-needles': '25–35',
  desolace: '30–40',
  'dustwallow-marsh': '35–45',
  feralas: '40–50',
  tanaris: '40–50',
  azshara: '45–55',
  felwood: '48–55',
  'ungoro-crater': '48–55',
  winterspring: '53–60',
  silithus: '55–60',
  'silithus-before-the-wound': '55–60',
  'ahnqiraj-the-fallen-kingdom': '55–60',
  moonglade: '55–60',

  // Eastern Kingdoms
  'elwynn-forest': '1–10',
  'dun-morogh': '1–10',
  'tirisfal-glades': '1–10',
  westfall: '10–20',
  'loch-modan': '10–20',
  'silverpine-forest': '10–20',
  'redridge-mountains': '15–25',
  duskwood: '18–30',
  wetlands: '20–30',
  'hillsbrad-foothills': '20–30',
  'alterac-mountains': '30–40',
  'arathi-highlands': '30–40',
  'stranglethorn-vale': '30–45',
  'northern-stranglethorn': '30–37',
  'the-cape-of-stranglethorn': '37–45',
  badlands: '35–45',
  'swamp-of-sorrows': '35–45',
  'the-hinterlands': '40–50',
  'searing-gorge': '43–50',
  'blasted-lands': '45–55',
  'burning-steppes': '50–58',
  'western-plaguelands': '51–58',
  'eastern-plaguelands': '53–60',
  'deadwind-pass': '55–60',

  // WoW: Forever exclusive zones
  'mount-hyjal': '55–60',
  shendralas: '45–55',
  riverglades: '20–30',
  'zephras-isle': '58–60',
  balor: '50–58',
  'tel-abim': '45–55',
  'grim-batol': '55–60',
  gilneas: '40–50',
};

// Cataclysm (4.0+) revamped Kalimdor & Eastern Kingdoms brackets
const CATA_REVAMP_LEVELS = {
  // Kalimdor
  teldrassil: '1–10',
  'teldrassil-before-the-burning': '1–10',
  durotar: '1–10',
  mulgore: '1–10',
  darkshore: '10–20',
  azshara: '10–20',
  'northern-barrens': '10–20',
  ashenvale: '20–25',
  'stonetalon-mountains': '25–30',
  desolace: '30–35',
  'southern-barrens': '30–35',
  'dustwallow-marsh': '35–40',
  feralas: '35–40',
  'thousand-needles': '40–45',
  tanaris: '45–50',
  felwood: '45–50',
  'ungoro-crater': '50–55',
  winterspring: '50–55',
  silithus: '55–60',
  'silithus-before-the-wound': '55–60',
  'ahnqiraj-the-fallen-kingdom': '55–60',
  moonglade: '55–60',

  // Eastern Kingdoms
  'elwynn-forest': '1–10',
  'dun-morogh': '1–10',
  'tirisfal-glades': '1–10',
  westfall: '10–15',
  'loch-modan': '10–20',
  'silverpine-forest': '10–20',
  'redridge-mountains': '15–20',
  duskwood: '20–25',
  'hillsbrad-foothills': '20–25',
  wetlands: '20–25',
  'arathi-highlands': '25–30',
  'northern-stranglethorn': '25–30',
  'the-cape-of-stranglethorn': '30–35',
  'the-hinterlands': '30–35',
  'western-plaguelands': '35–40',
  'eastern-plaguelands': '40–45',
  badlands: '44–48',
  'searing-gorge': '47–51',
  'burning-steppes': '49–52',
  'swamp-of-sorrows': '52–54',
  'blasted-lands': '54–58',
  'deadwind-pass': '55–60',
};

// Expansion-specific outdoor zone brackets (TBC through Midnight)
const EXPANSION_ZONES = {
  // The Burning Crusade
  'eversong-woods': '1–10',
  ghostlands: '10–20',
  'azuremyst-isle': '1–10',
  'bloodmyst-isle': '10–20',
  'hellfire-peninsula': '58–63',
  zangarmarsh: '60–64',
  'terokkar-forest': '62–65',
  nagrand: '64–67',
  'blades-edge-mountains': '65–68',
  netherstorm: '67–70',
  'shadowmoon-valley': '67–70',
  'isle-of-queldanas': '70',

  // Wrath of the Lich King
  'borean-tundra': '68–72',
  'howling-fjord': '68–72',
  dragonblight: '71–75',
  'grizzly-hills': '73–75',
  zuldrak: '74–76',
  'sholazar-basin': '76–78',
  'the-storm-peaks': '77–80',
  icecrown: '77–80',
  'crystalsong-forest': '77–80',
  wintergrasp: '77–80',
  'hrothgars-landing': '80',

  // Cataclysm
  'mount-hyjal': '80–82',
  vashjir: '80–82',
  'kelpthar-forest': '80–82',
  'shimmering-expanse': '80–82',
  'abyssal-depths': '80–82',
  deepholm: '82–83',
  uldum: '83–84',
  'twilight-highlands': '84–85',
  'tol-barad': '85',
  'tol-barad-peninsula': '85',
  'molten-front': '85',
  'ruins-of-gilneas': '1–12',
  kezan: '1–12',
  'the-lost-isles': '1–12',
  'the-lost-isles-after-eruption': '1–12',

  // Mists of Pandaria
  'the-wandering-isle': '1–10',
  'the-jade-forest': '85–86',
  'valley-of-the-four-winds': '86–87',
  'krasarang-wilds': '86–87',
  'the-veiled-stair': '87',
  'kun-lai-summit': '87–88',
  'townlong-steppes': '88–89',
  'dread-wastes': '89–90',
  'vale-of-eternal-blossoms': '90',
  'isle-of-thunder': '90',
  'isle-of-giants': '90',
  'timeless-isle': '90',

  // Warlords of Draenor
  'frostfire-ridge': '90–92',
  'shadowmoon-valley-draenor': '90–92',
  gorgrond: '92–94',
  talador: '94–96',
  'spires-of-arak': '96–98',
  'nagrand-draenor': '98–100',
  'tanaan-jungle': '100',
  ashran: '100',

  // Legion
  mardum: '98–100',
  azsuna: '100–110',
  valsharah: '100–110',
  highmountain: '100–110',
  stormheim: '100–110',
  suramar: '110',
  'broken-shore': '110',
  'eye-of-azshara': '110',
  krokuun: '110',
  'eredath-macaree': '110',
  'antoran-wastes': '110',

  // Battle for Azeroth (BfA era default; post-squish handled below)
  'tiragarde-sound': '110–120',
  drustvar: '110–120',
  'stormsong-valley': '110–120',
  zuldazar: '110–120',
  nazmir: '110–120',
  voldun: '110–120',
  nazjatar: '120',
  'mechagon-island': '120',

  // Shadowlands
  bastion: '50–53',
  maldraxxus: '53–56',
  ardenweald: '56–58',
  revendreth: '58–60',
  'the-maw': '60',
  korthia: '60',
  'zereth-mortis': '60',

  // Dragonflight
  'the-waking-shores': '60–62',
  'ohnahran-plains': '62–65',
  'the-azure-span': '65–68',
  thaldraszus: '68–70',
  'the-forbidden-reach': '70',
  'zaralek-cavern': '70',
  amirdrassil: '70',
  'emerald-dream': '70',
  'scorching-chasm': '70',
  'wellspring-of-life': '70',
  'eye-of-ysera': '70',
  'smoldering-copse': '70',
  'lushdream-crags': '70',
  'amirdrassil-in-the-dream': '70',
  'ancient-bough': '70',
  'shoreline-roots': '70',
  'whorlwing-basin': '70',

  // The War Within
  'isle-of-dorn': '70–73',
  'the-ringing-deeps': '73–75',
  hallowfall: '75–78',
  'azj-kahet': '78–80',
  hub: '78–80',
  'siren-isle': '80',
  undermine: '80',
  karesh: '80',

  // Midnight
  zulaman: '80–90',
  harandar: '80–90',
  predacea: '80–90',
  'the-coiled-isle': '80–90',
};

const POST_SQUISH_BFA_LEVELS = {
  'tiragarde-sound': '10–60',
  drustvar: '10–60',
  'stormsong-valley': '10–60',
  zuldazar: '10–60',
  nazmir: '10–60',
  voldun: '10–60',
  nazjatar: '50–60',
  'mechagon-island': '50–60',
};

const MIDNIGHT_OVERRIDES = {
  'eversong-woods': '80–90',
  'isle-of-queldanas': '80–90',
  zulaman: '80–90',
  harandar: '80–90',
  predacea: '80–90',
  'the-coiled-isle': '80–90',
};

const PRE_CATA_EXPANSIONS = new Set(['classic', 'burning-crusade', 'wrath']);
const POST_SQUISH_EXPANSIONS = new Set(['shadowlands', 'dragonflight', 'the-war-within', 'midnight']);

/**
 * Resolve a concise era-accurate recommended level range string for an outdoor zone
 * (e.g. '1–10', '58–63', '68–72', '80–90'), or null for capitals / non-combat zones.
 */
export function zoneLevelRange(zoneId, edition = 'retail', expansion = null) {
  if (!zoneId || typeof zoneId !== 'string') return null;
  if (CAPITAL_AND_SANCTUARY_IDS.has(zoneId)) return null;

  const expId = typeof expansion === 'string' ? expansion : (expansion?.id || null);

  // Classic Era & WoW: Forever always use authentic 1–60 (plus Forever custom zones)
  if (edition === 'classic' || edition === 'forever' || expId === 'forever') {
    return CLASSIC_LEVELS[zoneId] || null;
  }

  // Midnight revamp of Quel'Thalas zones
  if (expId === 'midnight' && MIDNIGHT_OVERRIDES[zoneId]) {
    return MIDNIGHT_OVERRIDES[zoneId];
  }

  // Post-Shadowlands level squish for BfA zones so they read cleanly beside 50–90 expansions
  if (POST_SQUISH_EXPANSIONS.has(expId) && POST_SQUISH_BFA_LEVELS[zoneId]) {
    return POST_SQUISH_BFA_LEVELS[zoneId];
  }

  // Pre-Cataclysm Retail timeline (Classic / TBC / Wrath) keeps Classic 1–60 EK & Kalimdor
  if (PRE_CATA_EXPANSIONS.has(expId)) {
    if (EXPANSION_ZONES[zoneId] && zoneId !== 'mount-hyjal') return EXPANSION_ZONES[zoneId];
    return CLASSIC_LEVELS[zoneId] || null;
  }

  // Cataclysm+ Retail timeline uses revamped EK & Kalimdor + expansion-specific brackets
  return EXPANSION_ZONES[zoneId] || CATA_REVAMP_LEVELS[zoneId] || CLASSIC_LEVELS[zoneId] || null;
}
