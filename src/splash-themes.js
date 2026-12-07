// Dynamic Borderlands-Style Comic Splash Art Direction Engine
// Resolves per-character color palettes, typography, motifs, layouts, punchy taglines,
// camera framing defaults, idle auto-hide controls, and 1920x1080 poster PNG compositing.

import { getCuratedSplash } from './splash-curated.js';

export const SPLASH_FONTS_STYLESHEET_URL =
  'https://fonts.googleapis.com/css2?family=Anton&family=Bangers&family=Barlow+Condensed:ital,wght@0,700;0,800;0,900;1,700;1,800;1,900&family=Chakra+Petch:ital,wght@1,700&family=Cinzel:wght@700;800;900&family=Metal+Mania&family=Permanent+Marker&display=swap';

export const SPLASH_FONTS = {
  anton: {
    id: 'anton',
    primaryFamily: 'Anton',
    cssFamily: "'Anton', 'Impact', 'Arial Black', sans-serif",
    letterSpacing: '0.03em',
    weight: 400,
    italic: false,
    tiltDeg: -5,
    caseMode: 'uppercase',
  },
  bangers: {
    id: 'bangers',
    primaryFamily: 'Bangers',
    cssFamily: "'Bangers', 'Impact', 'Arial Black', cursive",
    letterSpacing: '0.055em',
    weight: 400,
    italic: false,
    tiltDeg: -6.5,
    caseMode: 'uppercase',
  },
  cinzel: {
    id: 'cinzel',
    primaryFamily: 'Cinzel',
    cssFamily: "'Cinzel', Georgia, serif",
    letterSpacing: '0.045em',
    weight: 900,
    italic: false,
    tiltDeg: -3,
    caseMode: 'uppercase',
  },
  metal: {
    id: 'metal',
    primaryFamily: 'Metal Mania',
    cssFamily: "'Metal Mania', 'Impact', 'Arial Black', serif",
    letterSpacing: '0.04em',
    weight: 400,
    italic: false,
    tiltDeg: -5.5,
    caseMode: 'uppercase',
  },
  tech: {
    id: 'tech',
    primaryFamily: 'Chakra Petch',
    cssFamily: "'Chakra Petch', 'Barlow Condensed', 'DM Sans', sans-serif",
    letterSpacing: '0.06em',
    weight: 700,
    italic: true,
    tiltDeg: -4,
    caseMode: 'uppercase',
  },
  marker: {
    id: 'marker',
    primaryFamily: 'Permanent Marker',
    cssFamily: "'Permanent Marker', 'Bangers', 'Impact', 'Arial Black', cursive",
    letterSpacing: '0.025em',
    weight: 400,
    italic: false,
    tiltDeg: -6,
    caseMode: 'uppercase',
  },
};

let splashFontsStylesheetPromise = null;

/**
 * Ensures all Borderlands splash display fonts (including Cinzel 800/900 and Barlow Condensed
 * 700/800/900 upright + italic) are linked in document.head and resolves once the stylesheet
 * has loaded (never rejects so offline rendering falls back gracefully).
 */
export function ensureSplashFonts() {
  if (typeof document === 'undefined') return Promise.resolve();
  if (splashFontsStylesheetPromise) return splashFontsStylesheetPromise;

  const existing = document.querySelector('link[data-splash-fonts]')
    || [...document.querySelectorAll('link[rel="stylesheet"]')].find(el => {
      const href = el.getAttribute('href') || '';
      return href.includes('family=Anton')
        && href.includes('Metal+Mania')
        && href.includes('Cinzel:')
        && href.includes('900')
        && href.includes('0,800;0,900');
    });

  if (existing) {
    if (existing.sheet) {
      splashFontsStylesheetPromise = Promise.resolve();
      return splashFontsStylesheetPromise;
    }
    splashFontsStylesheetPromise = new Promise(resolve => {
      const done = () => resolve();
      existing.addEventListener('load', done, { once: true });
      existing.addEventListener('error', done, { once: true });
      setTimeout(done, 2500);
    });
    return splashFontsStylesheetPromise;
  }

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.dataset.splashFonts = 'true';
  link.href = SPLASH_FONTS_STYLESHEET_URL;
  splashFontsStylesheetPromise = new Promise(resolve => {
    const done = () => resolve();
    link.addEventListener('load', done, { once: true });
    link.addEventListener('error', done, { once: true });
    setTimeout(done, 2500);
  });
  document.head?.appendChild(link);
  return splashFontsStylesheetPromise;
}

/**
 * Actively requests the active splash title font and Barlow Condensed weights via the CSS Font
 * Loading API so DOM refitting and 1920x1080 poster exports measure & render with the true font.
 */
export async function waitForSplashFont(presOrFont = null, timeoutMs = 2500) {
  if (typeof document === 'undefined') return;
  await ensureSplashFonts();
  if (!document.fonts?.load) return;

  const font = presOrFont?.font || presOrFont || null;
  const loads = [
    document.fonts.load("900 24px 'Barlow Condensed'"),
    document.fonts.load("italic 900 40px 'Barlow Condensed'"),
    document.fonts.load("800 20px 'Barlow Condensed'"),
  ];
  if (font?.primaryFamily) {
    const spec = `${font.italic ? 'italic ' : ''}${font.weight || 400} 72px '${font.primaryFamily}'`;
    loads.push(document.fonts.load(spec));
  }
  await Promise.race([
    Promise.allSettled(loads),
    new Promise(resolve => setTimeout(resolve, timeoutMs)),
  ]);
}

export const SPLASH_THEMES = {
  'iron-horde': {
    id: 'iron-horde',
    defaultFont: 'anton',
    motif: 'hazard-stripes',
    primary: '#ff5e1a',
    primaryHi: '#ffe07d',
    secondary: '#ffb703',
    accent: '#ef233c',
    taglineBg: '#190b07',
    taglineInk: '#ffe66d',
    ink: '#090607',
    bg1: '#2a120b',
    bg2: '#6b2714',
    bg3: '#160908',
    wall1: '#9c3e1d',
    wall2: '#3f1910',
    splatter1: '#ff5400',
    splatter2: '#ffb703',
    rimHex: 0xff8533,
    flourish: 'slash',
  },
  'scourge-frost': {
    id: 'scourge-frost',
    defaultFont: 'metal',
    motif: 'ice-shards',
    primary: '#5ce8ff',
    primaryHi: '#edfdff',
    secondary: '#38bdf8',
    accent: '#a5b4fc',
    taglineBg: '#06111e',
    taglineInk: '#ffe66d',
    ink: '#040812',
    bg1: '#091b30',
    bg2: '#184b75',
    bg3: '#060e1c',
    wall1: '#23638f',
    wall2: '#0c2640',
    splatter1: '#00c8f0',
    splatter2: '#6366f1',
    rimHex: 0x67e8f9,
    flourish: 'shard',
  },
  'fel-legion': {
    id: 'fel-legion',
    defaultFont: 'anton',
    motif: 'fel-splatter',
    primary: '#72ff3a',
    primaryHi: '#f0ff8c',
    secondary: '#facc15',
    accent: '#f042ff',
    taglineBg: '#081409',
    taglineInk: '#ffee4a',
    ink: '#050c06',
    bg1: '#0c1f0e',
    bg2: '#1f5219',
    bg3: '#071108',
    wall1: '#235e1b',
    wall2: '#0d220e',
    splatter1: '#35d916',
    splatter2: '#c026d3',
    rimHex: 0x5cff3b,
    flourish: 'jagged',
  },
  'void-cosmic': {
    id: 'void-cosmic',
    defaultFont: 'metal',
    motif: 'void-rings',
    primary: '#f472ff',
    primaryHi: '#fdf2ff',
    secondary: '#38f8ff',
    accent: '#a855f7',
    taglineBg: '#12061e',
    taglineInk: '#67f9ff',
    ink: '#080312',
    bg1: '#1a0a30',
    bg2: '#4c1880',
    bg3: '#0b0518',
    wall1: '#65249e',
    wall2: '#220b3d',
    splatter1: '#e845ff',
    splatter2: '#22d3ee',
    rimHex: 0xe879f9,
    flourish: 'rift',
  },
  'holy-light': {
    id: 'holy-light',
    defaultFont: 'cinzel',
    motif: 'sunburst',
    primary: '#ffd54f',
    primaryHi: '#fffbe0',
    secondary: '#f59e0b',
    accent: '#60a5fa',
    taglineBg: '#1a1306',
    taglineInk: '#fff2a6',
    ink: '#100b04',
    bg1: '#2b1e0a',
    bg2: '#6e4d18',
    bg3: '#140e07',
    wall1: '#9c6e22',
    wall2: '#36240c',
    splatter1: '#f59e0b',
    splatter2: '#fef08a',
    rimHex: 0xffdc64,
    flourish: 'crown',
  },
  dragonfire: {
    id: 'dragonfire',
    defaultFont: 'anton',
    motif: 'claw-slash',
    primary: '#ff4b33',
    primaryHi: '#ffe078',
    secondary: '#fbbf24',
    accent: '#f97316',
    taglineBg: '#1a0707',
    taglineInk: '#ffe052',
    ink: '#100405',
    bg1: '#290a09',
    bg2: '#6b1a13',
    bg3: '#140506',
    wall1: '#8c2319',
    wall2: '#360c0a',
    splatter1: '#ff7a14',
    splatter2: '#ffd43b',
    rimHex: 0xff7038,
    flourish: 'slash',
  },
  'arcane-kirin': {
    id: 'arcane-kirin',
    defaultFont: 'tech',
    motif: 'hex-grid',
    primary: '#66dcff',
    primaryHi: '#f0fbff',
    secondary: '#fbbf24',
    accent: '#c084fc',
    taglineBg: '#0b1026',
    taglineInk: '#ffe066',
    ink: '#060917',
    bg1: '#101d42',
    bg2: '#274d8c',
    bg3: '#0a1026',
    wall1: '#3b6ea8',
    wall2: '#152952',
    splatter1: '#38bdf8',
    splatter2: '#c084fc',
    rimHex: 0x67d8ff,
    flourish: 'hex',
  },
  'emerald-wild': {
    id: 'emerald-wild',
    defaultFont: 'cinzel',
    motif: 'moon-brush',
    primary: '#4ade80',
    primaryHi: '#e4ffec',
    secondary: '#2dd4bf',
    accent: '#fbbf24',
    taglineBg: '#061912',
    taglineInk: '#fde68a',
    ink: '#04100b',
    bg1: '#0a2b1f',
    bg2: '#18664c',
    bg3: '#05140f',
    wall1: '#1f7558',
    wall2: '#0b3024',
    splatter1: '#10b981',
    splatter2: '#facc15',
    rimHex: 0x4ade80,
    flourish: 'crescent',
  },
  'blood-revendreth': {
    id: 'blood-revendreth',
    defaultFont: 'cinzel',
    motif: 'gothic-crest',
    primary: '#ff3b6b',
    primaryHi: '#ffe5ec',
    secondary: '#f59e0b',
    accent: '#fb7185',
    taglineBg: '#19050b',
    taglineInk: '#ffe04d',
    ink: '#100307',
    bg1: '#2b0913',
    bg2: '#73162c',
    bg3: '#14050a',
    wall1: '#941e38',
    wall2: '#380a17',
    splatter1: '#f43f5e',
    splatter2: '#fbbf24',
    rimHex: 0xff4772,
    flourish: 'crown',
  },
  'bronze-sand': {
    id: 'bronze-sand',
    defaultFont: 'cinzel',
    motif: 'sand-scratch',
    primary: '#ffc43d',
    primaryHi: '#fff6d1',
    secondary: '#fb923c',
    accent: '#22d3ee',
    taglineBg: '#1b1106',
    taglineInk: '#7ef9ff',
    ink: '#100a03',
    bg1: '#38220c',
    bg2: '#8a5019',
    bg3: '#1a1006',
    wall1: '#ba6b25',
    wall2: '#4d2a0f',
    splatter1: '#f59e0b',
    splatter2: '#22d3ee',
    rimHex: 0xffc43d,
    flourish: 'crest',
  },
  'pirate-outlaw': {
    id: 'pirate-outlaw',
    defaultFont: 'bangers',
    motif: 'graffiti-burst',
    primary: '#ff49b0',
    primaryHi: '#ffe6f6',
    secondary: '#ffe047',
    accent: '#3cff64',
    taglineBg: '#170d06',
    taglineInk: '#ffe047',
    ink: '#100805',
    bg1: '#2e1612',
    bg2: '#753324',
    bg3: '#150b09',
    wall1: '#a3492c',
    wall2: '#401b16',
    splatter1: '#3cff64',
    splatter2: '#ffe047',
    rimHex: 0xffe047,
    flourish: 'jagged',
  },
  'titan-storm': {
    id: 'titan-storm',
    defaultFont: 'tech',
    motif: 'lightning-crack',
    primary: '#ff3b3b',
    primaryHi: '#ffe082',
    secondary: '#38bdf8',
    accent: '#facc15',
    taglineBg: '#07111e',
    taglineInk: '#5ce8ff',
    ink: '#050b16',
    bg1: '#0d2240',
    bg2: '#235a99',
    bg3: '#071021',
    wall1: '#2c72b0',
    wall2: '#102b52',
    splatter1: '#38bdf8',
    splatter2: '#facc15',
    rimHex: 0x38d0ff,
    flourish: 'bolt',
  },
  'abyssal-tide': {
    id: 'abyssal-tide',
    defaultFont: 'anton',
    motif: 'tidal-waves',
    primary: '#3ef2d6',
    primaryHi: '#e6fffb',
    secondary: '#ff8f4c',
    accent: '#38bdf8',
    taglineBg: '#05151f',
    taglineInk: '#ffd670',
    ink: '#040d14',
    bg1: '#071e2b',
    bg2: '#124a63',
    bg3: '#05121c',
    wall1: '#155c78',
    wall2: '#092436',
    splatter1: '#14b8a6',
    splatter2: '#ff7849',
    rimHex: 0x3ef2d6,
    flourish: 'shard',
  },
  'plague-blight': {
    id: 'plague-blight',
    defaultFont: 'metal',
    motif: 'plague-ooze',
    primary: '#b8ff2c',
    primaryHi: '#f4ffb8',
    secondary: '#e6d835',
    accent: '#a855f7',
    taglineBg: '#0f1608',
    taglineInk: '#f4f970',
    ink: '#080c05',
    bg1: '#182411',
    bg2: '#395224',
    bg3: '#0d1409',
    wall1: '#3f5928',
    wall2: '#1a2614',
    splatter1: '#84cc16',
    splatter2: '#a855f7',
    rimHex: 0xa3e635,
    flourish: 'jagged',
  },
  'jade-mist': {
    id: 'jade-mist',
    defaultFont: 'cinzel',
    motif: 'mist-scroll',
    primary: '#4ff2c8',
    primaryHi: '#e8fff7',
    secondary: '#ff6b35',
    accent: '#fbbf24',
    taglineBg: '#081b19',
    taglineInk: '#ffd86b',
    ink: '#041010',
    bg1: '#0b2b27',
    bg2: '#185e54',
    bg3: '#071a18',
    wall1: '#1b6e61',
    wall2: '#0c3330',
    splatter1: '#2dd4bf',
    splatter2: '#fb923c',
    rimHex: 0x34d399,
    flourish: 'crescent',
  },
  'earthen-stone': {
    id: 'earthen-stone',
    defaultFont: 'anton',
    motif: 'stone-fracture',
    primary: '#ffaa33',
    primaryHi: '#fff0c2',
    secondary: '#c084fc',
    accent: '#fb923c',
    taglineBg: '#161210',
    taglineInk: '#ffe27a',
    ink: '#0b0908',
    bg1: '#241e1c',
    bg2: '#52443b',
    bg3: '#141110',
    wall1: '#5c4d42',
    wall2: '#241e1c',
    splatter1: '#f59e0b',
    splatter2: '#a855f7',
    rimHex: 0xfbbf24,
    flourish: 'crest',
  },
};

// Complete 206-instance mapping covering every Raid & Dungeon in boss3DManifest.
// Ordered from specific to broad so e.g. zulfarrak -> bronze-sand before generic zul -> blood-revendreth.
const INSTANCE_THEME_MAP = [
  [/zulfarrak/, 'bronze-sand'],
  [/magisters-terrace-dungeon/, 'arcane-kirin'],
  [/seat-of-the-triumvirate|shadowmoon-burial-grounds|hour-of-twilight|baradin-hold|auchenai-crypts|shadow-labyrinth|the-arcatraz|the-dawnbreaker|eco-dome-aldani|ara-kara|city-of-threads|murder-row|windrunner-spire|the-unbinding-of-kithix/, 'void-cosmic'],
  [/throne-of-the-tides|eye-of-azshara|blackfathom-deeps|serpentshrine|the-slave-pens|the-steamvault|maw-of-souls|siege-of-boralus|the-tidebound-grotto|the-eternal-palace/, 'abyssal-tide'],
  [/plaguefall|theater-of-pain|the-necrotic-wake|brackenhide-hollow|the-underrot|sporefall|the-venomous-abyss|the-underbog/, 'plague-blight'],
  [/temple-of-the-jade-serpent|shado-pan-monastery|stormstout-brewery|gate-of-the-setting-sun|siege-of-niuzao-temple|terrace-of-endless-spring|heart-of-fear/, 'jade-mist'],
  [/the-stonecore|the-stonevault|highmaul|gruuls-lair|halls-of-stone|uldaman|dire-maul-gordok/, 'earthen-stone'],
  [/blackrock|hellfire-ramparts|the-shattered-halls|iron-docks|grimrail|orgrimmar|siege-of-orgrimmar|bloodmaul|foundry/, 'iron-horde'],
  [/icecrown|naxxramas|utgarde|azjol|ahnkahet|pit-of-saron|forge-of-souls|halls-of-reflection|torghast|sanctum-of-domination|stratholme|scholomance|draktharon|gundrak|trial-of-the-champion|trial-of-the-crusader|vault-of-archavon|black-rook-hold/, 'scourge-frost'],
  [/black-temple|tomb-of-sargeras|antorus|sunwell|hellfire-citadel|hyjal|cathedral-of-eternal|vault-of-the-wardens|magisters-terrace|magtheridons-lair|the-mechanar/, 'fel-legion'],
  [/nyalotha|voidspire|voidscar|dreamrift|manaforge|ahnqiraj|bastion-of-twilight|crucible-of-storms|nerub-?ar|aberrus|uldir|shrine-of-the-storm|sethekk-halls/, 'void-cosmic'],
  [/scarlet|hallowfall|priory|spires-of-ascension|sepulcher|blinding-vale|march-on-queldanas|auchindoun/, 'holy-light'],
  [/molten-core|firelands|blackwing|onyxia|obsidian-sanctum|ruby-sanctum|dragon-soul|amirdrassil|neltharus|neltharion|vault-of-the-incarnates|ruby-life-pools|ragefire-chasm|grim-batol|darkflame-cleft/, 'dragonfire'],
  [/karazhan|the-nighthold|the-arcway|nexus|oculus|eye-of-eternity|violet-hold|court-of-stars|algethar|azure-vault|tazavesh|nexus-point|dalaran|mana-tombs|the-eye\b|dire-maul-capital|halls-of-infusion/, 'arcane-kirin'],
  [/emerald-nightmare|darkheart|waycrest|mists-of-tirna|everbloom|wailing-caverns|maraudon|razorfen|the-botanica|dire-maul-warpwood/, 'emerald-wild'],
  [/castle-nathria|sanguine-depths|halls-of-atonement|shadowfang|blood-furnace|ataldazar|dazaralor|zul|altar-of-fangs|den-of-nalorakk|maisara|de-other-side|the-temple-of-atalhakkar/, 'blood-revendreth'],
  [/halls-of-origination|lost-city-of-the-tolvir|caverns-of-time|end-time|well-of-eternity|dawn-of-the-infinite|black-morass|old-hillsbrad|temple-of-sethraliss|kings-rest|skyreach/, 'bronze-sand'],
  [/deadmines|freehold|motherlode|undermine|liberation-of-undermine|mechagon|tol-dagor|cinderbrew|operation-floodgate|stockade|gnomeregan/, 'pirate-outlaw'],
  [/ulduar|throne-of-thunder|throne-of-the-four-winds|vortex-pinnacle|halls-of-lightning|halls-of-valor|trial-of-valor|mogushan|nokhud|rookery|tempest-keep/, 'titan-storm'],
];

// Explicit 100%-lore-exact theme map for all 76 World Boss catalog-shard entries.
const WORLD_BOSS_THEME_MAP = {
  'wb-691': 'void-cosmic',       // Sha of Anger
  'wb-814': 'titan-storm',       // Nalak, The Storm Lord
  'wb-826': 'dragonfire',        // Oondasta
  'wb-1262': 'dragonfire',       // Rukhmar
  'wb-858': 'jade-mist',         // Yu'lon, The Jade Serpent
  'wb-1452': 'fel-legion',       // Supreme Lord Kazzak
  'wb-861': 'dragonfire',        // Ordos, Fire-God of the Yaungol
  'wb-1291': 'earthen-stone',    // Drov the Ruiner
  'wb-725': 'jade-mist',         // Salyis's Warband (Galleon)
  'wb-1763': 'blood-revendreth', // Shar'thos (Nightmare)
  'wb-860': 'jade-mist',         // Xuen, The White Tiger
  'wb-1749': 'titan-storm',      // Nithogg (Storm Dragon)
  'wb-2015': 'fel-legion',       // Pit Lord Vilemus
  'wb-859': 'jade-mist',         // Niuzao, The Black Ox
  'wb-1770': 'arcane-kirin',     // Humongris
  'wb-1769': 'abyssal-tide',     // Levantus
  'wb-857': 'jade-mist',         // Chi-Ji, The Red Crane
  'wb-1796': 'arcane-kirin',     // Withered J'im
  'wb-1795': 'abyssal-tide',     // Flotsam
  'wb-1883': 'fel-legion',       // Brutallus
  'wb-1774': 'arcane-kirin',     // Calamir
  'wb-1783': 'arcane-kirin',     // Na'zak the Fiend
  'wb-1956': 'fel-legion',       // Apocron
  'wb-1884': 'fel-legion',       // Malificus
  'wb-2012': 'fel-legion',       // Inquisitor Meto
  'wb-2013': 'fel-legion',       // Occularus
  'wb-2014': 'fel-legion',       // Sotanathor
  'wb-2011': 'fel-legion',       // Mistress Alluradel
  'wb-1756': 'abyssal-tide',     // The Soultakers
  'wb-1885': 'abyssal-tide',     // Si'vash
  'wb-2198': 'void-cosmic',      // Warbringer Yenajz
  'wb-2139': 'blood-revendreth', // T'zane
  'wb-2141': 'bronze-sand',      // Ji'arak
  'wb-2210': 'bronze-sand',      // Dunegorger Kraulok
  'wb-1211': 'emerald-wild',     // Tarlna the Ageless
  'wb-2010': 'fel-legion',       // Matron Folnuna
  'wb-1790': 'fel-legion',       // Ana-Mouz
  'wb-2345': 'plague-blight',    // Ivus the Decayed
  'wb-2362': 'void-cosmic',      // Ulmath, the Soulbinder
  'wb-2199': 'abyssal-tide',     // Azurethos, The Winged Typhoon
  'wb-2329': 'emerald-wild',     // Ivus the Forest Lord
  'wb-2197': 'scourge-frost',    // Hailstone Construct
  'wb-2381': 'bronze-sand',      // Vuk'laz the Earthbreaker
  'wb-2432': 'emerald-wild',     // Oranomonos the Everbranching
  'wb-2430': 'holy-light',       // Valinor, the Light of Eons
  'wb-2433': 'blood-revendreth', // Nurgash Muckformed
  'wb-2468': 'bronze-sand',      // Antros
  'wb-2213': 'iron-horde',       // Doom's Howl
  'wb-2212': 'holy-light',       // The Lion's Roar
  'wb-2506': 'earthen-stone',    // Basrikron, The Shale Wing
  'wb-2517': 'dragonfire',       // Bazual, The Dreaded Flame
  'wb-1789': 'scourge-frost',    // Drugon the Frostblood
  'wb-2518': 'scourge-frost',    // Liskanoth, The Futurebane
  'wb-2625': 'earthen-stone',    // Orta, the Broken Mountain
  'wb-2378': 'void-cosmic',      // Grand Empress Shek'zara
  'wb-2431': 'plague-blight',    // Mortanis
  'wb-2531': 'dragonfire',       // The Zaqali Elders
  'wb-2636': 'abyssal-tide',     // Shurrai, Atrocity of the Undersea
  'wb-2635': 'void-cosmic',      // Aggregation of Horrors
  'wb-2515': 'titan-storm',      // Strunraan, The Sky's Misery
  'wb-2363': 'abyssal-tide',     // Wekemara
  'wb-2773': 'void-cosmic',      // Zekvir
  'wb-2456': 'scourge-frost',    // Mor'geth, Tormentor of the Damned
  'wb-2782': 'emerald-wild',     // Cragpine
  'wb-2828': 'void-cosmic',      // Predaxas
  'wb-classic-emeriss': 'plague-blight', // Emeriss (Dragon of Nightmare)
  'wb-classic-lethon': 'emerald-wild',   // Lethon (Dragon of Nightmare)
  'wb-classic-taerar': 'emerald-wild',   // Taerar (Dragon of Nightmare)
  'wb-2683': 'pirate-outlaw',    // The Gobfather
  'wb-2562': 'emerald-wild',     // Aurostor, The Hibernator
  'wb-2829': 'emerald-wild',     // Thorm'belan
  'wb-tbc-kruul': 'fel-legion',  // Highlord Kruul
  'wb-2827': 'void-cosmic',      // Lu'ashal
  'wb-2762': 'void-cosmic',      // Reshanor, The Untethered
  'wb-tww-underpin': 'pirate-outlaw', // The Underpin (Demolition Dome)
  'wb-2637': 'earthen-stone',    // Kordac, the Dormant Protector
};

// Explicit class+spec mapping for all 36 Legion Artifacts (reads `subtitle` or slug).
const ARTIFACT_SPEC_THEME_RULES = [
  [/frost death knight|frost mage/i, 'scourge-frost'],
  [/blood death knight/i, 'blood-revendreth'],
  [/unholy death knight|assassination rogue/i, 'plague-blight'],
  [/demon hunter|demonology warlock|destruction warlock/i, 'fel-legion'],
  [/shadow priest|subtlety rogue|affliction warlock/i, 'void-cosmic'],
  [/restoration shaman/i, 'abyssal-tide'],
  [/elemental shaman|fury warrior|beast mastery hunter/i, 'titan-storm'],
  [/enhancement shaman|arms warrior/i, 'iron-horde'],
  [/protection warrior/i, 'earthen-stone'],
  [/fire mage/i, 'dragonfire'],
  [/arcane mage/i, 'arcane-kirin'],
  [/outlaw rogue/i, 'pirate-outlaw'],
  [/monk artifact/i, 'jade-mist'],
  [/druid artifact|survival hunter|marksmanship hunter/i, 'emerald-wild'],
  [/paladin artifact|holy priest|discipline priest/i, 'holy-light'],
];

// Targeted boss-ID overrides for mixed-theme raids & dungeons where an individual
// encounter's element/faction differs from its host instance (or avoids title traps).
const BOSS_THEME_OVERRIDES = {
  '324': 'void-cosmic',      // Warlord Zon'ozz (Dragon Soul)
  '325': 'void-cosmic',      // Yor'sahj the Unsleeping (Dragon Soul)
  '317': 'scourge-frost',    // Hagara the Stormbinder (Dragon Soul)
  '415': 'earthen-stone',    // Captain Kromcrush (Dire Maul)
  '457': 'blood-revendreth', // Avatar of Hakkar (Sunken Temple)
  '470': 'earthen-stone',    // Ancient Stone Keeper (Uldaman)
  '539': 'holy-light',       // Captain Skarloc (Old Hillsbrad)
  '575': 'abyssal-tide',     // Warlord Kalithresh (The Steamvault)
  '817': 'titan-storm',      // Iron Qon (Throne of Thunder)
  '899': 'earthen-stone',    // Warlord Ramtusk (Razorfen Kraul)
  '1425': 'fel-legion',      // Iron Reaver (Hellfire Citadel)
  '1480': 'abyssal-tide',    // Warlord Parjesh (Eye of Azshara)
  '1582': 'abyssal-tide',    // High Warlord Naj'entus (Black Temple)
  '1603': 'plague-blight',   // Noth the Plaguebringer (Naxxramas)
  '1604': 'plague-blight',   // Heigan the Unclean (Naxxramas)
  '1605': 'plague-blight',   // Loatheb (Naxxramas)
  '1606': 'plague-blight',   // Patchwerk (Naxxramas)
  '1607': 'plague-blight',   // Grobbulus (Naxxramas)
  '1608': 'plague-blight',   // Gluth (Naxxramas)
  '1629': 'plague-blight',   // Festergut (Icecrown Citadel)
  '1630': 'plague-blight',   // Rotface (Icecrown Citadel)
  '1631': 'plague-blight',   // Professor Putricide (Icecrown Citadel)
  '1632': 'blood-revendreth',// Blood Prince Council (Icecrown Citadel)
  '1634': 'emerald-wild',    // Valithria Dreamwalker (Icecrown Citadel)
  '1641': 'titan-storm',     // The Assembly of Iron (Ulduar)
  '1644': 'emerald-wild',    // Freya (Ulduar)
  '1645': 'scourge-frost',   // Hodir (Ulduar)
  '1646': 'titan-storm',     // Thorim (Ulduar)
  '1647': 'titan-storm',     // Mimiron (Ulduar)
  '1648': 'void-cosmic',     // General Vezax (Ulduar)
  '1718': 'arcane-kirin',    // Patrol Captain Gerdo (Court of Stars)
  '1725': 'fel-legion',      // Krosus (The Nighthold)
  '1729': 'fel-legion',      // Tichondrius (The Nighthold)
  '1731': 'emerald-wild',    // High Botanist Tel'arn (The Nighthold)
  '1984': 'dragonfire',      // Aggramar (Antorus)
  '1985': 'fel-legion',      // Portal Keeper Hasabel (Antorus)
  '1986': 'emerald-wild',    // Eonar the Life-Binder (Antorus)
  '1987': 'fel-legion',      // Felhounds of Sargeras (Antorus)
  '2408': 'blood-revendreth',// Hakkar the Soulflayer (De Other Side)
  '2422': 'blood-revendreth',// Sun King's Salvation (Castle Nathria)
  '2482': 'scourge-frost',   // Sennarth, the Cold Breath (Vault of the Incarnates)
  '2491': 'scourge-frost',   // Kurog Grimtotem / Dathea (Vault of the Incarnates)
  '2501': 'dragonfire',      // Warlord Sargha (Neltharus)
  '2526': 'holy-light',      // Tyr, the Infinite Keeper (Dawn of the Infinite)
  '2571': 'holy-light',      // Captain Dailcry (Priory of the Sacred Flame)
  '2599': 'void-cosmic',     // Sikran, Captain of the Sureki (Nerub-ar Palace)
  '2600': 'void-cosmic',     // Broodtwister Ovi'nax (Nerub-ar Palace)
};

// High-precision lore/elemental keyword rules (run BEFORE instance map; zero false-positive titles!).
const KEYWORD_THEME_RULES = [
  [/\b(neptulon|lady vashj|ozumat|blackwater behemoth|sharas'dal|tidehunter|hydromancer|deepsea|undersea|abyssal maw)\b/i, 'abyssal-tide'],
  [/\b(putricide|festergut|rotface|loatheb|heigan|grobbulus|patchwerk|margrave|stradama|primus|draka|maldraxxus|plaguefall|rotmire|blightbone|plaguebringer|apocalypse|plague|blight)\b/i, 'plague-blight'],
  [/\b(chen stormstout|shaohao|yu'lon|xuen|niuzao|chi-ji|jade serpent|shado-pan|sheilun|fu zan)\b/i, 'jade-mist'],
  [/\b(therazane|ebyssian|stonemother|earth-warder|basrikron|ozruk|slabhide|corborus|skarmorak|orta|kordac|stonecore|stonevault)\b/i, 'earthen-stone'],
  [/\b(lich king|arthas|kel'thuzad|sindragosa|deathbringer saurfang|marrowgar|darion|anub'arak|jailer|zovaal|death knight|frostmourne|kingsmourne|invincible|acherus|frozen throne|scourge|frostwyrm|glacial|frostblood)\b/i, 'scourge-frost'],
  [/\b(illidan|gul'dan|archimonde|kil'jaeden|mannoroth|magtheridon|kazzak|sargeras|felhound|felguard|fel lord|fel reaver|doomwalker|warglaive|dark portal|dreadlord|nathrezim|pit lord|eredar|tichondrius|varimathras|mal'ganis|kruul|brutallus)\b/i, 'fel-legion'],
  [/\b(xal'atath|dimensius|n'zoth|yogg-saron|c'thun|g'huun|ansurek|voidwalker|voidlord|old god|sha of|alleria|cho'gall|sinestra|faceless|qiraji|silithid|mantid|nerubian|sarkareth|chimaerus|salhadaar|averzian|kith'ix|zekvir|voidspeaker|voidstone|voidweaver)\b/i, 'void-cosmic'],
  [/\b(blackhand|garrosh|grommash|kargath|varok saurfang|durotan|kormrok|iron juggernaut|iron maidens|warchief|rexxar|baine|gorehowl|doomhammer|orgrimmar)\b/i, 'iron-horde'],
  [/\b(ragnaros|deathwing|onyxia|nefarian|alexstrasza|fyrakk|wrathion|bolvar|aggramar|sulfuras|felo'melorn|fyr'alath|taeshalach|magmadar|flamewaker|pyromancer|inferno|molten|smolderon|ordos|phoenix|al'ar)\b/i, 'dragonfire'],
  [/\b(anduin|uther|tirion|turalyon|velen|faerin|arator|liadrin|varian|ashbringer|shalamayne|naaru|a'dal|vindicaar|xenedar|beledar|sunwell|archon|kyrestia|paladin|crusader|scarlet|val'kyr|lothraxion|lightwarden|lightblossom)\b/i, 'holy-light'],
  [/\b(jaina|khadgar|kalecgos|medivh|algalon|malygos|dalaran|atiesh|dragonwrath|aluneth|ebonchill|archmage|spellblade|star augur|astromancer|chronomatic|chrono-lord|chrono lord|leyweaver|exodar|genedar|tempest keep)\b/i, 'arcane-kirin'],
  [/\b(malfurion|tyrande|ysera|cenarius|eonar|nordrassil|scythe of elune|g'hanir|emerald dream|archdruid|world tree|elune|ysondre|aurostor|oranomonos|ivus the forest)\b/i, 'emerald-wild'],
  [/\b(denathrius|sylvanas|kael'thas|lor'themar|vol'jin|zul'jin|hakkar|remornia|blood-queen|lana'thel|sanguine|vampire|venthyr|revendreth|banshee|amani|gurubashi|zandalari|nalorakk|malacrass|mandokir|bloodlord|xavius)\b/i, 'blood-revendreth'],
  [/\b(nozdormu|chromie|murozond|bronze dragon|tol'vir|anraphet|rajh|brann|time-lost|hourglass|chronikar)\b/i, 'bronze-sand'],
  [/\b(gallywix|cookie|vancleef|ripsnarl|greenskin|gazlowe|underpin|gobfather|g\.m\.o\.d|foe reaper|hogger|helix|chrome king|undermine|dreadblades)\b/i, 'pirate-outlaw'],
  [/\b(lei shen|raszageth|al'akir|thorim|odyn|golganneth|aman'thul|thunderfury|fist of ra-den|titanstrike|storm-eater|thunder king|nalak|strunraan|nithogg)\b/i, 'titan-storm'],
];

// Zone & chamber-backdrop rules (run AFTER instance map, BEFORE broad rare keywords).
const ZONE_THEME_RULES = [
  [/undermine|demolition dome|freehold|mechagon|kezan|bilgewater/, 'pirate-outlaw'],
  [/emerald dream|val'sharah|ardenweald|ashenvale|teldrassil|moonglade|feralas|un'goro/, 'emerald-wild'],
  [/pandaria|jade forest|kun-lai|valley of the four winds|krasarang|dread wastes|timeless isle/, 'jade-mist'],
  [/nazjatar|vashj'ir|kul tiras|boralus|stormsong|azsuna|broken shore|abyssal/, 'abyssal-tide'],
  [/maldraxxus|plaguelands|plaguefall|brackenhide|underrot/, 'plague-blight'],
  [/deepholm|khaz algar|isle of dorn|ringing deeps|highmountain|gorgrond/, 'earthen-stone'],
  [/hallowfall|bastion|stormwind|elwynn|silvermoon|quel'danas/, 'holy-light'],
  [/voidstorm|ny'alotha|nerub|azj-kahet|k'aresh|silithus/, 'void-cosmic'],
  [/argus|dark portal|hellfire|shadowmoon|blasted lands|tanaan|mardum/, 'fel-legion'],
  [/revendreth|zuldazar|nazmir|zul'aman|zul'gurub|ghostlands/, 'blood-revendreth'],
  [/uldum|vol'dun|tanaris|caverns of time|zereth mortis|nagrand/, 'bronze-sand'],
  [/northrend|icecrown|dragonblight|maw|torghast|drustvar/, 'scourge-frost'],
  [/dragon isles|waking shores|zaralek|firelands|blackrock|searing gorge|burning steppes/, 'dragonfire'],
  [/dalaran|suramar|karazhan|netherstorm|coldarra|azure span/, 'arcane-kirin'],
  [/stormheim|storm peaks|ulduar|thaldraszus|ohn'ahran/, 'titan-storm'],
];

// Broad creature/elemental descriptor rules for Rares, Mounts, Pets & unmapped models
// (ONLY checked after curated, overrides, instance, and zone so dungeon bosses are never hijacked).
const BROAD_DESCRIPTOR_THEME_RULES = [
  [/\b(frost|ice|icy|frozen|cold|winter|snow|hail|blizzard|avalanche|glacier|chill|rime)\b|frost|coldtusk|iceclaw|snowpaw/i, 'scourge-frost'],
  [/\b(tide|wave|sea|ocean|naga|water|aqua|reef|shark|crab|kelp|beacher|deep|fin|mrrgrl|hydro|brine|tidal|kraken|hydra|leviathan)\b|tide|water|fin\b|beacher/i, 'abyssal-tide'],
  [/\b(plague|blight|rot|fester|ooze|slime|venom|toxic|spore|decay|fungal|bile|pox|pus|sludge|muck|bog|swamp|ichor)\b|fester|rot|plague|blight|ooze|slime|venom/i, 'plague-blight'],
  [/\b(flame|fire|pyro|magma|lava|ember|cinder|scorch|inferno|blaze|ash|char|molten|burn|volcanic|phoenix)\b|flame|fire|ember|lava|pyro|scorch|blaze/i, 'dragonfire'],
  [/\b(void|shadow|twilight|abyss|dark|darkest|nightmare|corrupt|horror|fear|phantom|wraith|shade|gloom|dusk|eclipse|soul)\b|shadow|void|dark|nightmare|soul/i, 'void-cosmic'],
  [/\b(fel|demon|doom|infernal|dread|vile|imp|succubus|satyr|warlock|legion|chaos|hell|fiend)\b|fel|doom|demon|infernal|dread/i, 'fel-legion'],
  [/\b(arcane|arcana|mana|ley|spell|ether|astral|star|chrono|mage|runic|rune|sorcer|oracle|mystic|syphon|crystal|prism)\b|arcan|mana|spell|astral|star/i, 'arcane-kirin'],
  [/\b(storm|thunder|lightning|wind|gale|tempest|sky|cloud|zephyr|volt|spark|titan|construct|sentinel)\b|storm|thunder|lightning|wind/i, 'titan-storm'],
  [/\b(blood|crimson|sanguine|vampire|gore|scarlet|fang|flesh|red|ruby|butcher)\b|blood|crimson|gore|fang/i, 'blood-revendreth'],
  [/\b(stone|rock|earth|crag|shale|granite|boulder|mountain|brick|gronn|magnaron|golem|obsidian|quarry|ironfist|steeltusk)\b|stone|rock|crag|brick|earth/i, 'earthen-stone'],
  [/\b(bramble|thorn|moss|pine|bloom|forest|grove|leaf|treant|stag|wolf|bear|owl|hawk|meowl|pridelord|beast|wild|briar|wood|root|claw|beak|feather|wing|talon)\b|bramble|thorn|bloom|leaf|grove|beak|claw/i, 'emerald-wild'],
  [/\b(sand|dune|desert|oasis|scarab|sun|solar|bronze|gold|golden|pyramid|amber|brass)\b|sand|dune|sun|gold/i, 'bronze-sand'],
  [/\b(iron|steel|forge|hammer|anvil|siege|warbringer|warmaster|warlord|ogre|orc|axe|blade|crusher|breaker|smasher)\b|iron|steel|war/i, 'iron-horde'],
  [/\b(pirate|captain|admiral|goblin|mech|bot|tron|gear|bomb|cannon|blast|boom|murloc|tinker|shredder|gnoll|kobold|chopper|bandit)\b|goblin|mech|bot|captain/i, 'pirate-outlaw'],
  [/\b(light|holy|radiant|seraph|angel|sanctified|paladin|priest|dawn|blessed|pure)\b|light|holy|dawn/i, 'holy-light'],
];

// Non-generic lighting fallback (excludes 'gold' because gold is the default neutral 3D studio light).
const LIGHTING_THEME_FALLBACK = {
  frost: 'scourge-frost',
  fel: 'fel-legion',
  void: 'void-cosmic',
  ember: 'dragonfire',
  celestial: 'arcane-kirin',
};

const EXPANSION_THEME_FALLBACK = {
  wrath: 'scourge-frost',
  shadowlands: 'scourge-frost',
  'burning-crusade': 'fel-legion',
  legion: 'fel-legion',
  warlords: 'iron-horde',
  cataclysm: 'earthen-stone',
  dragonflight: 'dragonfire',
  midnight: 'void-cosmic',
  'the-war-within': 'earthen-stone',
  mists: 'jade-mist',
  'mists-of-pandaria': 'jade-mist',
  'battle-for-azeroth': 'abyssal-tide',
  classic: 'bronze-sand',
};

const CATEGORY_DEFAULT_TAGLINES = {
  hero: [
    'LEGEND OF AZEROTH',
    'CHAMPION OF FATE',
    'FORGED IN BATTLE',
    'ICON OF WARCRAFT',
  ],
  raid: [
    'PREPARE FOR A WIPE.',
    'YOUR RAID ENDS HERE.',
    'ENOUGH TALK. ROLL INITIATIVE.',
    'BRING MORE HEALERS.',
    'CHECK YOUR COOLDOWNS.',
  ],
  'raid-boss': [
    'PREPARE FOR A WIPE.',
    'YOUR RAID ENDS HERE.',
    'ENOUGH TALK. ROLL INITIATIVE.',
    'BRING MORE HEALERS.',
    'CHECK YOUR COOLDOWNS.',
  ],
  dungeon: [
    'DON\'T STAND IN THE FIRE.',
    'THE BOSS FIGHT HAS LANDED.',
    'LOOT PINATA WITH TEETH.',
    'WATCH THE FLOOR.',
    'TANK AND SPANK? THINK AGAIN.',
  ],
  'dungeon-boss': [
    'DON\'T STAND IN THE FIRE.',
    'THE BOSS FIGHT HAS LANDED.',
    'LOOT PINATA WITH TEETH.',
    'WATCH THE FLOOR.',
    'TANK AND SPANK? THINK AGAIN.',
  ],
  'world-boss': [
    'GATHER A RAID. RIGHT NOW.',
    'ROAMING APOCALYPSE.',
    'WORLD-SHAKING MENACE.',
  ],
  weapon: [
    'LEGENDARY HARDWARE.',
    'DROP RATE: WISHFUL THINKING.',
    'FORGED FOR LEGENDS.',
  ],
  artifact: [
    'ARTIFACT OF THE BROKEN ISLES.',
    'CLASS HALL LEGEND.',
    'AP POWER OVERWHELMING.',
  ],
  mount: [
    'RIDE LIKE A LEGEND.',
    '1% DROP. 100% FLEX.',
    'SADDLE UP, CHAMPION.',
  ],
  pet: [
    'TINY TERROR. MAXIMUM CHARM.',
    'BATTLE PET CHAMPION.',
    'POCKET-SIZED LEGEND.',
  ],
  rare: [
    'SILVER DRAGON SPOTTED.',
    'CAMP TIMER: WORTH IT.',
    'RARE SPAWN ALERT.',
  ],
  starship: [
    'ORBITAL SUPREMACY.',
    'ENGAGE LIGHTSPEED.',
    'CROSSING THE GREAT DARK.',
  ],
  monument: [
    'MONUMENT OF WARCRAFT.',
    'WRITTEN IN STONE AND FIRE.',
    'A LANDMARK OF LEGEND.',
  ],
};

function hashString(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function resolveSplashThemeMeta(item = {}, resolved = null, curated = null, { displayNameOverride = '' } = {}) {
  const merged = {
    ...(item || {}),
    ...(resolved || {}),
    slug: item?.slug || resolved?.slug || undefined,
    bossId: item?.bossId ?? resolved?.bossId ?? resolved?.id ?? undefined,
  };
  const resolvedCurated = curated || getCuratedSplash(merged);
  if (resolvedCurated?.theme && SPLASH_THEMES[resolvedCurated.theme]) {
    return { themeId: resolvedCurated.theme, source: 'curated', confidence: 'exact' };
  }

  const slug = String(item?.slug || resolved?.slug || item?.param || '').toLowerCase();
  const bossIdStr = merged.bossId != null ? String(merged.bossId) : '';
  const name = String(displayNameOverride || resolved?.name || item?.name || '');
  const subtitle = String(resolved?.subtitle || item?.subtitle || '');
  const zone = String(resolved?.zone || item?.zone || item?.instanceName || '');
  const backdrop = String(resolved?.backdrop || item?.backdrop || '');
  const instance = String(resolved?.instanceId || item?.instanceId || '').toLowerCase();
  const category = String(item?.category || resolved?.category || '').toLowerCase();

  // 1. Explicit World Boss & Boss-ID Overrides (100% lore-exact)
  if (slug && WORLD_BOSS_THEME_MAP[slug]) {
    return { themeId: WORLD_BOSS_THEME_MAP[slug], source: 'override', confidence: 'exact' };
  }
  if (bossIdStr && BOSS_THEME_OVERRIDES[bossIdStr]) {
    return { themeId: BOSS_THEME_OVERRIDES[bossIdStr], source: 'override', confidence: 'exact' };
  }

  // 2. Legion Artifact Class+Spec Rules
  if (category === 'artifact' || slug.startsWith('artifact-') || /artifact/i.test(subtitle)) {
    const artText = `${subtitle} ${name} ${slug}`;
    for (const [re, themeId] of ARTIFACT_SPEC_THEME_RULES) {
      if (re.test(artText)) {
        return { themeId, source: 'override', confidence: 'exact' };
      }
    }
  }

  // 3. High-Precision Lore / Elemental Keyword Rules
  const haystack = `${name} ${slug}`;
  for (const [re, themeId] of KEYWORD_THEME_RULES) {
    if (re.test(haystack)) {
      return { themeId, source: 'keyword', confidence: 'high' };
    }
  }

  // 4. Complete 206-Instance Raid & Dungeon Map
  if (instance) {
    for (const [re, themeId] of INSTANCE_THEME_MAP) {
      if (re.test(instance)) {
        return { themeId, source: 'instance', confidence: 'high' };
      }
    }
  }

  // 5. Zone & Backdrop Map (World Bosses, Shards, Showcase locations)
  const zoneHaystack = `${zone} ${backdrop}`.toLowerCase();
  if (zoneHaystack.trim()) {
    for (const [re, themeId] of ZONE_THEME_RULES) {
      if (re.test(zoneHaystack)) {
        return { themeId, source: 'zone', confidence: 'medium' };
      }
    }
  }

  // 6. Broad Creature / Elemental Descriptor Rules (Rares, Mounts, Pets without instance/zone)
  const broadHaystack = `${name} ${subtitle}`;
  for (const [re, themeId] of BROAD_DESCRIPTOR_THEME_RULES) {
    if (re.test(broadHaystack)) {
      return { themeId, source: 'rare-keyword', confidence: 'medium' };
    }
  }

  // 7. Expansion & Non-Generic Lighting Fallback (eligible for live 3D pixel-color refinement!)
  const exp = String(resolved?.expansion || item?.expansion || '').toLowerCase();
  if (EXPANSION_THEME_FALLBACK[exp]) {
    return { themeId: EXPANSION_THEME_FALLBACK[exp], source: 'expansion', confidence: 'fallback' };
  }
  const lightKey = String(resolved?.lighting || item?.lighting || '').toLowerCase();
  if (LIGHTING_THEME_FALLBACK[lightKey]) {
    return { themeId: LIGHTING_THEME_FALLBACK[lightKey], source: 'lighting', confidence: 'fallback' };
  }
  return { themeId: 'earthen-stone', source: 'default', confidence: 'fallback' };
}

// Maps a splash theme to the matching viewer lighting preset so default model lighting
// agrees with the Borderlands splash palette (e.g. Deathwing -> orange ember, never green).
const THEME_LIGHTING_MAP = {
  dragonfire: 'ember',
  'iron-horde': 'ember',
  'blood-revendreth': 'ember',
  'fel-legion': 'fel',
  'void-cosmic': 'void',
  'scourge-frost': 'frost',
  'abyssal-tide': 'celestial',
  'titan-storm': 'celestial',
  'arcane-kirin': 'celestial',
};

export function lightingForSplashTheme(themeId) {
  return THEME_LIGHTING_MAP[themeId] || 'gold';
}

/** Default lighting preset for an entry, derived from its (non-fallback) splash theme. */
export function defaultLightingForSplashEntry(entry) {
  if (!entry) return 'gold';
  const meta = resolveSplashThemeMeta(entry, null);
  if (meta.confidence === 'fallback') return 'gold';
  return lightingForSplashTheme(meta.themeId);
}

export function resolveSplashThemeId(item = {}, resolved = null, curated = null, opts = {}) {
  return resolveSplashThemeMeta(item, resolved, curated, opts).themeId;
}

/**
 * Maps an RGB color (0..255) sampled from a 3D model to the closest harmonizing Borderlands splash theme.
 */
export function inferSplashThemeFromRgb(r, g, b) {
  const rn = Math.max(0, Math.min(255, Number(r) || 0)) / 255;
  const gn = Math.max(0, Math.min(255, Number(g) || 0)) / 255;
  const bn = Math.max(0, Math.min(255, Number(b) || 0)) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) * 0.5;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

  // Low-saturation neutral stone / iron / bone / dark slate
  if (s < 0.14 || d < 0.06) {
    if (l > 0.72) return 'scourge-frost';
    return 'earthen-stone';
  }

  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;

  // Hue buckets aligned with Warcraft elemental/faction color language
  if (h < 14 || h >= 332) {
    return l < 0.36 ? 'blood-revendreth' : 'dragonfire';
  }
  if (h < 34) {
    return l < 0.42 ? 'iron-horde' : 'dragonfire';
  }
  if (h < 56) {
    return l > 0.58 ? 'holy-light' : 'bronze-sand';
  }
  if (h < 84) {
    return 'plague-blight';
  }
  if (h < 138) {
    return s > 0.58 && l > 0.42 ? 'fel-legion' : 'emerald-wild';
  }
  if (h < 174) {
    return l < 0.44 ? 'jade-mist' : 'emerald-wild';
  }
  if (h < 186) {
    return l > 0.56 ? 'scourge-frost' : 'abyssal-tide';
  }
  if (h < 208) {
    return l > 0.44 ? 'scourge-frost' : 'abyssal-tide';
  }
  if (h < 238) {
    return l > 0.50 ? 'titan-storm' : 'arcane-kirin';
  }
  if (h < 268) {
    return 'arcane-kirin';
  }
  if (h < 332) {
    return l < 0.38 && h > 305 ? 'blood-revendreth' : 'void-cosmic';
  }
  return 'earthen-stone';
}

/**
 * Samples the live transparent WebGL 3D canvas (strictly non-transparent model pixels)
 * to infer the best-matching Borderlands splash theme for obscure/fallback models.
 * Returns a themeId from SPLASH_THEMES or null if sampling is unavailable.
 */
export function inferSplashThemeFromPixels(webglCanvas, bounds = null) {
  if (!webglCanvas || typeof document === 'undefined') return null;
  const srcW = webglCanvas.width || 0;
  const srcH = webglCanvas.height || 0;
  if (srcW < 8 || srcH < 8) return null;

  try {
    const sampleW = 64;
    const sampleH = 64;
    const off = document.createElement('canvas');
    off.width = sampleW;
    off.height = sampleH;
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (!octx) return null;

    const minX = bounds && typeof bounds.minX === 'number' ? Math.max(0, Math.min(0.95, bounds.minX)) : 0;
    const maxX = bounds && typeof bounds.maxX === 'number' ? Math.max(minX + 0.05, Math.min(1, bounds.maxX)) : 1;
    const minY = bounds && typeof bounds.minY === 'number' ? Math.max(0, Math.min(0.95, bounds.minY)) : 0;
    const maxY = bounds && typeof bounds.maxY === 'number' ? Math.max(minY + 0.05, Math.min(1, bounds.maxY)) : 1;

    octx.clearRect(0, 0, sampleW, sampleH);
    octx.drawImage(
      webglCanvas,
      Math.floor(minX * srcW),
      Math.floor(minY * srcH),
      Math.max(1, Math.ceil((maxX - minX) * srcW)),
      Math.max(1, Math.ceil((maxY - minY) * srcH)),
      0,
      0,
      sampleW,
      sampleH,
    );

    const { data } = octx.getImageData(0, 0, sampleW, sampleH);
    const votes = Object.create(null);
    let totalWeight = 0;
    let vividWeight = 0;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 180) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      // Skip pure black ink outlines & blown-out white specular glints
      if (max < 24 || min > 246) continue;
      const sat = max > 0 ? (max - min) / max : 0;
      const themeId = inferSplashThemeFromRgb(r, g, b);
      // Strongly weight vivid chromatic armor/glow accents over neutral grey/brown base pixels
      const weight = sat >= 0.22 ? (0.4 + sat * sat * 5.0) : 0.14;
      votes[themeId] = (votes[themeId] || 0) + weight;
      totalWeight += weight;
      if (sat >= 0.22) vividWeight += weight;
    }

    if (totalWeight < 4) return null;
    // If model has clear chromatic color accents, ignore neutral earthen-stone unless it dominates overwhelmingly
    let bestTheme = null;
    let bestScore = -1;
    for (const [tid, score] of Object.entries(votes)) {
      const adjusted = (tid === 'earthen-stone' && vividWeight > totalWeight * 0.35) ? score * 0.35 : score;
      if (adjusted > bestScore) {
        bestScore = adjusted;
        bestTheme = tid;
      }
    }
    return bestTheme && SPLASH_THEMES[bestTheme] ? bestTheme : null;
  } catch {
    return null;
  }
}

export function resolveSplashFontId(item = {}, resolved = null, theme = null, curated = null) {
  if (curated?.font && SPLASH_FONTS[curated.font]) return curated.font;
  const cat = String(item?.category || resolved?.category || '').toLowerCase();
  const name = String(resolved?.name || item?.name || '');
  if (cat === 'starship') return 'tech';
  if (cat === 'monument') return 'cinzel';
  if (cat === 'weapon' || cat === 'artifact') {
    if (/frostmourne|kingsmourne|xal'atath|corrupted|apocalypse|maw of the damned|ulthalesh/i.test(name)) return 'metal';
    if (/gorehowl|doomhammer|sulfuras|warglaive|strom'kar|warswords/i.test(name)) return 'anton';
    return 'cinzel';
  }
  if (cat === 'pet') return 'bangers';
  if (/\b(captain|admiral|pirate|gallywix|cookie|hogger|murloc|goblin|vancleef|helix|chrome king|boom)\b/i.test(name)) {
    return 'bangers';
  }
  if (/\b(bot|tron|mech|golem|construct|sentinel|reaper|engine|defense|corewright|forgeweaver|g\.m\.o\.d|mimiron)\b/i.test(name)) {
    return 'tech';
  }
  if (/\b(king|queen|prince|princess|empress|archon|lord|lady|highlord|prophet|archmage|high exarch|emperor)\b/i.test(name)) {
    return theme?.id === 'scourge-frost' || theme?.id === 'void-cosmic' ? 'metal' : 'cinzel';
  }
  return theme?.defaultFont || 'anton';
}

function splitDisplayTitle(rawName, curated) {
  if (curated?.titleOverride) {
    return {
      mainTitle: curated.titleOverride,
      subQualifier: '',
    };
  }
  const clean = String(rawName || '').trim();
  // Cleanly split "Arthas Menethil (The Lich King)" or "Blackhand, Destroyer"
  const parenMatch = clean.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (parenMatch && parenMatch[1].length >= 4 && parenMatch[2].length >= 4) {
    return {
      mainTitle: parenMatch[1].trim(),
      subQualifier: parenMatch[2].trim(),
    };
  }
  const commaMatch = clean.match(/^([^,]{4,24}),\s+(.{4,})$/);
  if (commaMatch) {
    return {
      mainTitle: commaMatch[1].trim(),
      subQualifier: commaMatch[2].trim(),
    };
  }
  return {
    mainTitle: clean,
    subQualifier: '',
  };
}

export function inferAutoFraming(entry = {}) {
  const cat = String(entry.category || '').toLowerCase();
  const h = Number(entry.height) || 2.2;
  const r = Number(entry.radius) || 1.4;
  const ratio = r / Math.max(h, 0.2);
  const name = String(entry.name || '');
  const isHumanoid = Boolean(entry.humanoid)
    || (cat === 'hero' && h < 4.5 && ratio < 0.95);
  const isDragonOrWide = ratio > 1.05
    || /\b(dragon|drake|wyrm|onyxia|nefarian|sindragosa|deathwing|alysrazor|raszageth|fyrakk|malygos|ysera|alexstrasza|nozdormu|azuregos|ysondre|rukhmar|nalak|brutosaur|invincible|tiger|bear|al'ar)\b/i.test(name);
  const isColossal = h >= 14 && !isDragonOrWide;

  const seed = hashString(entry.slug || entry.id || entry.bossId || name);
  const side = (seed % 2 === 0) ? 'right' : 'left';
  // Model faces +Z. Camera at +yaw (right of model) turns character to face LEFT toward title;
  // camera at -yaw (left of model) turns character to face RIGHT toward title.
  const yawSign = side === 'right' ? 1 : -1;

  if (cat === 'weapon' || cat === 'artifact') {
    return {
      focus: 'full-action',
      side,
      yaw: yawSign * 26,
      pitch: 4,
      zoom: 1.05,
      yBias: 0,
      roll: side === 'right' ? -3 : 3,
    };
  }
  if (cat === 'starship') {
    return {
      focus: 'wide-profile',
      side,
      yaw: yawSign * 38,
      pitch: 14,
      zoom: 1.02,
      yBias: 0.02,
      roll: side === 'right' ? -2.2 : 2.2,
    };
  }
  if (cat === 'monument') {
    return {
      focus: 'full-action',
      side,
      yaw: yawSign * 24,
      pitch: -8,
      zoom: 1.0,
      yBias: 0.04,
      roll: 0,
    };
  }
  if (cat === 'mount' || isDragonOrWide) {
    return {
      focus: 'wide-profile',
      side,
      yaw: yawSign * 40,
      pitch: 6,
      zoom: 1.02,
      yBias: 0.03,
      roll: side === 'right' ? -2 : 2,
    };
  }
  if (isColossal) {
    return {
      focus: 'colossal',
      side,
      yaw: yawSign * 20,
      pitch: -9,
      zoom: 1.04,
      yBias: 0.06,
      roll: side === 'right' ? -2 : 2,
    };
  }
  if (isHumanoid) {
    return {
      focus: 'hero-upper',
      side,
      yaw: yawSign * 22,
      pitch: -4,
      zoom: 1.04,
      yBias: 0.04,
      roll: side === 'right' ? -2 : 2,
    };
  }
  return {
    focus: 'full-action',
    side,
    yaw: yawSign * 24,
    pitch: -5,
    zoom: 1.02,
    yBias: 0.04,
    roll: side === 'right' ? -1.8 : 1.8,
  };
}

export function resolveSplashFraming(entry = {}) {
  const curated = getCuratedSplash(entry);
  const auto = inferAutoFraming(entry);
  const side = curated?.side === 'left' || curated?.side === 'right' ? curated.side : auto.side;
  const focus = curated?.focus || auto.focus;
  const yawDeg = typeof curated?.yaw === 'number' && Number.isFinite(curated.yaw)
    ? curated.yaw
    : auto.yaw;
  const pitchDeg = typeof curated?.pitch === 'number' && Number.isFinite(curated.pitch)
    ? curated.pitch
    : auto.pitch;
  const zoom = typeof curated?.zoom === 'number' && Number.isFinite(curated.zoom)
    ? curated.zoom
    : auto.zoom;
  const yBias = typeof curated?.yBias === 'number' && Number.isFinite(curated.yBias)
    ? curated.yBias
    : auto.yBias;
  const rollDeg = typeof curated?.roll === 'number' && Number.isFinite(curated.roll)
    ? curated.roll
    : auto.roll;

  // Smart default pose selection: standard WoW humanoid 'Roar' throws both arms up over the face.
  // For uncurated humanoids, prefer combat 'Ready' / 'Cast' / 'Attack' where face & weapon read cleanly!
  let defaultClip = entry.splashClip || null;
  let defaultTime = typeof entry.splashTime === 'number' && Number.isFinite(entry.splashTime)
    ? entry.splashTime
    : null;

  if (!curated && (defaultClip === 'Roar' || defaultClip === 'Attack')) {
    const anims = Array.isArray(entry.animations) ? entry.animations : [];
    const hasAnim = (n) => anims.some(a => String(a).toLowerCase() === n.toLowerCase());
    const h = Number(entry.height) || 2.2;
    const r = Number(entry.radius) || 1.3;
    const catLower = String(entry.category || '').toLowerCase();
    const isHumanoidLike = Boolean(entry.humanoid)
      || (catLower === 'hero' && h < 4.5 && r / Math.max(h, 0.2) < 0.95)
      || ((catLower === 'rare' || catLower === 'world-boss') && r / Math.max(h, 0.2) < 0.92);
    if (isHumanoidLike) {
      const name = String(entry.name || '');
      const isCaster = /\b(mage|archmage|priest|priestess|prophet|warlock|witch|sorcer|shaman|druid|binder|weaver|oracle|seer|arcanist|necromancer|cultist|jaina|khadgar|medivh|velen|xal'atath|tyrande|malfurion|azshara|kael'thas|kalecgos|chromie|ysera|alexstrasza|nozdormu|gul'dan|whitemane)\b/i.test(name);
      if (isCaster && hasAnim('Cast')) {
        defaultClip = 'Cast';
        defaultTime = 0.36;
      } else if (hasAnim('Ready')) {
        defaultClip = 'Ready';
        defaultTime = 0.32;
      } else if (defaultClip === 'Roar' && hasAnim('Attack')) {
        defaultClip = 'Attack';
        defaultTime = 0.26;
      }
    }
  }

  return {
    clip: curated?.clip || defaultClip,
    time: typeof curated?.time === 'number' && Number.isFinite(curated.time)
      ? curated.time
      : defaultTime,
    yawDeg,
    pitchDeg,
    yawRad: (yawDeg * Math.PI) / 180,
    pitchRad: (pitchDeg * Math.PI) / 180,
    focus,
    side,
    zoom,
    yBias,
    rollDeg,
    rollRad: (rollDeg * Math.PI) / 180,
    curated: Boolean(curated),
  };
}

export function formatHeightMeters(val) {
  const h = Number(val);
  if (!Number.isFinite(h) || h <= 0) return '';
  return h >= 100 ? `${Math.round(h)}m` : `${h.toFixed(1)}m`;
}

export function formatHeightLabel(val, category = '') {
  const size = formatHeightMeters(val);
  if (!size) return '';
  const unitWord = String(category || '').toLowerCase() === 'weapon' ? 'long' : 'tall';
  return `${size} ${unitWord}`;
}

export function resolveSplashPresentation(item = {}, resolved = null, {
  displayNameOverride = '',
  categoryLabelText = '',
  heightLabel = '',
} = {}) {
  const mergedEntry = {
    ...(item || {}),
    ...(resolved || {}),
    slug: item?.slug || resolved?.slug || undefined,
    bossId: item?.bossId ?? resolved?.bossId ?? resolved?.id ?? undefined,
    category: item?.category || resolved?.category || '',
  };
  const curated = getCuratedSplash(mergedEntry);
  const themeMeta = resolveSplashThemeMeta(item, resolved, curated, { displayNameOverride });
  const themeId = themeMeta.themeId;
  const theme = SPLASH_THEMES[themeId] || SPLASH_THEMES['holy-light'];
  const fontId = resolveSplashFontId(item, resolved, theme, curated);
  const font = SPLASH_FONTS[fontId] || SPLASH_FONTS.anton;
  const framing = resolveSplashFraming(mergedEntry);

  const rawName = displayNameOverride || resolved?.name || item?.name || 'Azeroth Legend';
  const { mainTitle, subQualifier } = splitDisplayTitle(rawName, curated);

  const catKey = String(item?.category || resolved?.category || 'hero').toLowerCase();
  const pool = CATEGORY_DEFAULT_TAGLINES[catKey] || CATEGORY_DEFAULT_TAGLINES['raid-boss'];
  const seed = hashString(`${mergedEntry.slug || mergedEntry.bossId || rawName}`);
  const tagline = curated?.tagline
    || (subQualifier ? subQualifier.toUpperCase() : pool[seed % pool.length]);

  const rawKickerParts = [];
  if (curated?.kickerOverride) {
    rawKickerParts.push(curated.kickerOverride);
  } else {
    if (categoryLabelText) rawKickerParts.push(categoryLabelText);
    if (item?.expansionName) rawKickerParts.push(item.expansionName);
  }
  const seenKicker = new Set();
  const kickerParts = [];
  for (const part of rawKickerParts) {
    const clean = String(part || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seenKicker.has(key)) continue;
    seenKicker.add(key);
    kickerParts.push(clean);
  }
  const kicker = kickerParts.join(' · ') || 'WARCRAFT ATLAS';

  const stampParts = [];
  if (subQualifier && curated?.tagline && subQualifier.toLowerCase() !== kicker.toLowerCase()) {
    stampParts.push(subQualifier);
  }
  if (item?.instanceName && !kicker.toLowerCase().includes(String(item.instanceName).toLowerCase())) {
    stampParts.push(item.instanceName);
  }
  // Never show mechanical height measurements (e.g. "2.2m tall") on Borderlands comic title cards
  const stamp = stampParts.filter(Boolean).join(' · ');

  const charLen = mainTitle.length;
  const lenBucket = charLen <= 11 ? 'short' : (charLen <= 21 ? 'medium' : 'long');

  // Text occupies opposite horizontal side from the 3D subject
  const textSide = framing.side === 'right' ? 'left' : 'right';
  const tiltDeg = textSide === 'left' ? -Math.abs(font.tiltDeg) : Math.abs(font.tiltDeg) * 0.72;

  return {
    themeId,
    theme,
    themeSource: themeMeta.source,
    themeConfidence: themeMeta.confidence,
    fontId,
    font,
    framing,
    subjectSide: framing.side,
    textSide,
    kicker,
    title: mainTitle,
    tagline,
    stamp,
    lenBucket,
    tiltDeg,
  };
}

/**
 * Returns a new splash presentation with its color theme swapped (e.g., after live 3D pixel sampling
 * refines a fallback-classified rare mob or mount), keeping framing, typography, and copy intact.
 */
export function withSplashThemeOverride(pres, nextThemeId, source = 'pixel-sample') {
  if (!pres || !nextThemeId || !SPLASH_THEMES[nextThemeId] || pres.themeId === nextThemeId) return pres;
  return {
    ...pres,
    themeId: nextThemeId,
    theme: SPLASH_THEMES[nextThemeId],
    themeSource: source,
    themeConfidence: 'high',
  };
}

export function applySplashPresentationToElement(hostEl, pres) {
  if (!hostEl || !pres) return;
  const { theme, font } = pres;
  hostEl.dataset.splashTheme = pres.themeId;
  hostEl.dataset.splashFont = pres.fontId;
  hostEl.dataset.splashMotif = theme.motif;
  hostEl.dataset.splashSide = pres.textSide; // 'left' or 'right' (where title sits)
  hostEl.dataset.splashSubjectSide = pres.subjectSide;
  hostEl.dataset.splashLen = pres.lenBucket;
  hostEl.dataset.splashFlourish = theme.flourish;

  const s = hostEl.style;
  s.setProperty('--splash-primary', theme.primary);
  s.setProperty('--splash-primary-hi', theme.primaryHi);
  s.setProperty('--splash-secondary', theme.secondary);
  s.setProperty('--splash-accent', theme.accent);
  s.setProperty('--splash-tagline-bg', theme.taglineBg);
  s.setProperty('--splash-tagline-ink', theme.taglineInk);
  s.setProperty('--splash-ink', theme.ink);
  s.setProperty('--splash-bg-1', theme.bg1);
  s.setProperty('--splash-bg-2', theme.bg2);
  s.setProperty('--splash-bg-3', theme.bg3);
  s.setProperty('--splash-wall-1', theme.wall1 || theme.bg2);
  s.setProperty('--splash-wall-2', theme.wall2 || theme.bg1);
  s.setProperty('--splash-splatter-1', theme.splatter1);
  s.setProperty('--splash-splatter-2', theme.splatter2);
  s.setProperty('--splash-font', font.cssFamily);
  s.setProperty('--splash-font-weight', String(font.weight));
  s.setProperty('--splash-letter-spacing', font.letterSpacing);
  s.setProperty('--splash-font-style', font.italic ? 'italic' : 'normal');
  s.setProperty('--splash-tilt', `${pres.tiltDeg.toFixed(2)}deg`);
}

/**
 * Attaches complete mouse-idle auto-hide + subtle comic parallax for Splash mode.
 * When splashing and pointer stops moving for `idleMs`, sets `data-splash-idle="true"`,
 * completely hiding all controls & cursor until pointer moves or keyboard focus arrives.
 */
export function createSplashIdleController(stageEl, {
  idleMs = 1750,
  isSplashing = () => false,
  isHoveringControls = () => false,
  isPopoverOpen = () => false,
  enableParallax = true,
} = {}) {
  let idleTimer = 0;
  let disposed = false;
  let active = false;
  const reducedMotion = typeof window !== 'undefined'
    && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  function clearTimer() {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = 0;
    }
  }

  function setIdle(flag) {
    if (!stageEl) return;
    if (flag && isSplashing() && !isHoveringControls() && !isPopoverOpen()) {
      stageEl.dataset.splashIdle = 'true';
    } else {
      delete stageEl.dataset.splashIdle;
    }
  }

  function scheduleIdle(delay = idleMs) {
    clearTimer();
    if (!active || disposed || !isSplashing()) return;
    idleTimer = setTimeout(() => {
      idleTimer = 0;
      setIdle(true);
    }, delay);
  }

  function wake(delay = idleMs) {
    if (!active || disposed) return;
    setIdle(false);
    scheduleIdle(delay);
  }

  function onPointerMove(e) {
    if (!active || !isSplashing()) return;
    wake();
    if (enableParallax && !reducedMotion && stageEl) {
      const rect = stageEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        stageEl.style.setProperty('--splash-px', nx.toFixed(3));
        stageEl.style.setProperty('--splash-py', ny.toFixed(3));
      }
    }
  }

  function onPointerDown() {
    if (!active || !isSplashing()) return;
    wake(idleMs + 600);
  }

  function onPointerLeave() {
    if (!active || !isSplashing()) return;
    stageEl?.style.setProperty('--splash-px', '0');
    stageEl?.style.setProperty('--splash-py', '0');
    scheduleIdle(450);
  }

  function onKeyDown(e) {
    if (!active || !isSplashing()) return;
    if (e.key === 'Tab' || e.key === 'Shift' || e.key === 'Escape') {
      wake(idleMs + 900);
    }
  }

  function onFocusIn() {
    if (!active || !isSplashing()) return;
    clearTimer();
    setIdle(false);
  }

  function onFocusOut() {
    if (!active || !isSplashing()) return;
    scheduleIdle(1100);
  }

  function setSplashActive(flag, { immediateHideMs = 900 } = {}) {
    active = Boolean(flag);
    clearTimer();
    if (!stageEl) return;
    if (!active) {
      delete stageEl.dataset.splashIdle;
      stageEl.style.setProperty('--splash-px', '0');
      stageEl.style.setProperty('--splash-py', '0');
      return;
    }
    // Start unobstructed quickly so the Borderlands card hits like a triple-A cutscene
    scheduleIdle(immediateHideMs);
  }

  stageEl?.addEventListener('pointermove', onPointerMove, { passive: true });
  stageEl?.addEventListener('pointerdown', onPointerDown, { passive: true });
  stageEl?.addEventListener('pointerleave', onPointerLeave, { passive: true });
  stageEl?.addEventListener('focusin', onFocusIn);
  stageEl?.addEventListener('focusout', onFocusOut);
  window.addEventListener('keydown', onKeyDown, { passive: true });

  return {
    setSplashActive,
    wake,
    dispose() {
      disposed = true;
      clearTimer();
      stageEl?.removeEventListener('pointermove', onPointerMove);
      stageEl?.removeEventListener('pointerdown', onPointerDown);
      stageEl?.removeEventListener('pointerleave', onPointerLeave);
      stageEl?.removeEventListener('focusin', onFocusIn);
      stageEl?.removeEventListener('focusout', onFocusOut);
      window.removeEventListener('keydown', onKeyDown);
      if (stageEl) delete stageEl.dataset.splashIdle;
    },
  };
}

function makeSeededRng(seedVal) {
  let a = (Number(seedVal) || 1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let cachedBrandLogoImg = null;
let brandLogoPromise = null;

/**
 * Lazily preloads and caches the official WoWCosmos logo lockup for Poster PNG exports.
 * Uses import.meta.url so paths resolve cleanly across /, /models/, and localized routes.
 */
export function preloadSplashBrandLogo() {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return Promise.resolve(null);
  if (cachedBrandLogoImg && cachedBrandLogoImg.complete && cachedBrandLogoImg.naturalWidth > 0) {
    return Promise.resolve(cachedBrandLogoImg);
  }
  if (brandLogoPromise) return brandLogoPromise;
  brandLogoPromise = new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      cachedBrandLogoImg = img;
      resolve(img);
    };
    img.onerror = () => {
      brandLogoPromise = null;
      resolve(null);
    };
    try {
      img.src = new URL('./brand-lockup.webp', import.meta.url).href;
    } catch {
      img.src = '/src/brand-lockup.webp';
    }
  });
  return brandLogoPromise;
}

export function getCachedSplashBrandLogo() {
  return (cachedBrandLogoImg && cachedBrandLogoImg.complete && cachedBrandLogoImg.naturalWidth > 0)
    ? cachedBrandLogoImg
    : null;
}

function drawThemeArchitecturalMotif(ctx, width, height, theme, subjCx, subjCy, s, rng) {
  ctx.save();
  const motif = theme.motif || 'slash';

  if (motif === 'hex-grid' || motif === 'lightning-crack') {
    // Weathered industrial hex blueprint / tech lattice (Tales from the Borderlands Rhys / Deadlift vibe)
    const hexR = 44 * s;
    const dx = hexR * 1.5;
    const dy = hexR * Math.sqrt(3);
    ctx.strokeStyle = `${theme.primaryHi}24`;
    ctx.lineWidth = Math.max(1, 2.2 * s);
    for (let gx = -hexR; gx < width + hexR; gx += dx) {
      const col = Math.round(gx / dx);
      const yOff = (col % 2) * (dy * 0.5);
      for (let gy = -hexR; gy < height + hexR; gy += dy) {
        if (rng() < 0.42) continue;
        const cx = gx;
        const cy = gy + yOff;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2;
          const px = cx + Math.cos(ang) * (hexR * 0.88);
          const py = cy + Math.sin(ang) * (hexR * 0.88);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    if (motif === 'lightning-crack') {
      // Jagged lightning fracture bolts across the steel wall
      ctx.strokeStyle = `${theme.secondary}66`;
      ctx.lineWidth = Math.max(1.5, 4 * s);
      for (let b = 0; b < 4; b++) {
        let bx = rng() * width;
        let by = height * (0.08 + rng() * 0.25);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        for (let seg = 0; seg < 7; seg++) {
          bx += (rng() - 0.35) * 140 * s;
          by += (55 + rng() * 90) * s;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
      }
    }
  } else if (motif === 'hazard-stripes') {
    // Bold forged industrial diagonal warning stripes on one corner
    ctx.save();
    ctx.translate(width * 0.5, height * 0.5);
    ctx.rotate(-0.48);
    ctx.fillStyle = `${theme.ink}38`;
    for (let x = -width; x < width; x += 96 * s) {
      ctx.fillRect(x, -height, 38 * s, height * 2);
    }
    ctx.restore();
  } else if (motif === 'ice-shards') {
    // Fractured Icecrown glacial crystal cracks & frost planes
    ctx.strokeStyle = `${theme.primaryHi}3c`;
    ctx.lineWidth = Math.max(1.2, 3 * s);
    for (let i = 0; i < 14; i++) {
      const ang = rng() * Math.PI * 2;
      const len = (240 + rng() * 580) * s;
      let cx = subjCx + (rng() - 0.5) * 260 * s;
      let cy = subjCy + (rng() - 0.5) * 220 * s;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let k = 0; k < 4; k++) {
        const step = len / 4;
        const j = (rng() - 0.5) * 0.55;
        cx += Math.cos(ang + j) * step;
        cy += Math.sin(ang + j) * step;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
  } else if (motif === 'claw-slash') {
    // Triple dragon claw gouges slashing diagonally across the painted wall
    ctx.save();
    for (let c = 0; c < 3; c++) {
      const y0 = height * (0.14 + c * 0.14);
      const y1 = height * (0.64 + c * 0.13);
      ctx.fillStyle = `${theme.ink}66`;
      ctx.beginPath();
      ctx.moveTo(width * 0.04, y0);
      ctx.quadraticCurveTo(width * 0.48, (y0 + y1) * 0.48, width * 0.96, y1);
      ctx.quadraticCurveTo(width * 0.48, (y0 + y1) * 0.52 + 24 * s, width * 0.04, y0 + 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `${theme.secondary}66`;
      ctx.lineWidth = Math.max(1, 2.5 * s);
      ctx.stroke();
    }
    ctx.restore();
  } else if (motif === 'void-rings') {
    // Shattered cosmic rift rings & diagonal aberration slashes
    ctx.strokeStyle = `${theme.secondary}38`;
    for (let r = 1; r <= 5; r++) {
      ctx.lineWidth = Math.max(1.5, (7 - r) * 1.4 * s);
      ctx.beginPath();
      const startA = rng() * Math.PI;
      ctx.arc(subjCx, subjCy, r * 145 * s, startA, startA + Math.PI * (0.9 + rng() * 0.7));
      ctx.stroke();
    }
  } else if (motif === 'graffiti-burst' || motif === 'fel-splatter') {
    // Street-art graffiti tag slashes & distressed spray bars (Mouthpiece vibe)
    ctx.save();
    for (let i = 0; i < 8; i++) {
      const gx = rng() * width;
      const gy = height * (0.15 + rng() * 0.7);
      const gw = (180 + rng() * 340) * s;
      const gh = (16 + rng() * 36) * s;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate((rng() - 0.5) * 0.7);
      ctx.fillStyle = i % 2 === 0 ? `${theme.accent}2e` : `${theme.secondary}26`;
      ctx.fillRect(-gw * 0.5, -gh * 0.5, gw, gh);
      ctx.strokeStyle = `${theme.ink}55`;
      ctx.lineWidth = Math.max(1.5, 3 * s);
      ctx.strokeRect(-gw * 0.5, -gh * 0.5, gw, gh);
      ctx.restore();
    }
    ctx.restore();
  } else if (motif === 'tidal-waves') {
    // Sweeping hand-inked abyssal ocean swells & crashing wave crests
    ctx.save();
    for (let i = 0; i < 8; i++) {
      const yBase = height * (0.14 + i * 0.11);
      ctx.strokeStyle = i % 2 === 0 ? `${theme.primaryHi}28` : `${theme.ink}42`;
      ctx.lineWidth = Math.max(2, (5 + rng() * 14) * s);
      ctx.beginPath();
      ctx.moveTo(-40 * s, yBase);
      ctx.bezierCurveTo(
        width * 0.28, yBase - (55 + rng() * 60) * s,
        width * 0.62, yBase + (45 + rng() * 65) * s,
        width + 40 * s, yBase - (20 + rng() * 35) * s,
      );
      ctx.stroke();
    }
    ctx.restore();
  } else if (motif === 'plague-ooze') {
    // Necrotic Maldraxxus cauldron rings & dripping venom cracks
    ctx.save();
    for (let i = 0; i < 12; i++) {
      const bx = rng() * width;
      const by = height * (0.12 + rng() * 0.76);
      const br = (28 + rng() * 88) * s;
      ctx.strokeStyle = i % 3 === 0 ? `${theme.accent}34` : `${theme.primaryHi}26`;
      ctx.lineWidth = Math.max(1.5, (2.5 + rng() * 4.5) * s);
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (motif === 'mist-scroll') {
    // Imperial Pandaria ink-wash cloud ribbons & sweeping calligraphic arcs
    ctx.save();
    for (let i = 0; i < 10; i++) {
      const y0 = height * (0.12 + rng() * 0.76);
      ctx.strokeStyle = i % 3 === 0 ? `${theme.secondary}2c` : `${theme.primaryHi}24`;
      ctx.lineWidth = Math.max(2, (8 + rng() * 20) * s);
      ctx.beginPath();
      ctx.moveTo(-40 * s, y0);
      ctx.bezierCurveTo(
        width * 0.32, y0 + (rng() - 0.5) * 260 * s,
        width * 0.68, y0 + (rng() - 0.5) * 260 * s,
        width + 40 * s, y0 + (rng() - 0.5) * 140 * s,
      );
      ctx.stroke();
    }
    ctx.restore();
  } else if (motif === 'stone-fracture') {
    // Shattered basalt fault lines & angular geode crystal facets
    ctx.save();
    for (let i = 0; i < 14; i++) {
      let fx = rng() * width;
      let fy = rng() * height;
      const ang = (rng() - 0.5) * Math.PI;
      ctx.strokeStyle = i % 3 === 0 ? `${theme.secondary}3c` : `${theme.ink}62`;
      ctx.lineWidth = Math.max(1.5, (2.2 + rng() * 4.5) * s);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      for (let seg = 0; seg < 4; seg++) {
        const step = (70 + rng() * 130) * s;
        const j = (rng() - 0.5) * 0.85;
        fx += Math.cos(ang + j) * step;
        fy += Math.sin(ang + j) * step;
        ctx.lineTo(fx, fy);
      }
      ctx.stroke();
    }
    ctx.restore();
  } else if (motif === 'sunburst' || motif === 'gothic-crest') {
    // Stained-glass / cathedral angular shard beams
    ctx.save();
    ctx.translate(subjCx, subjCy * 0.86);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rng() * 0.12;
      const spread = 0.04 + rng() * 0.08;
      ctx.fillStyle = i % 2 === 0 ? `${theme.primaryHi}1b` : `${theme.ink}24`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, width * 1.1, a, a + spread);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Sweeping weathered parchment/brush arc patina (Fiona / Emerald vibe)
    ctx.strokeStyle = `${theme.primaryHi}24`;
    for (let i = 0; i < 9; i++) {
      ctx.lineWidth = Math.max(2, (6 + rng() * 22) * s);
      ctx.beginPath();
      ctx.moveTo(-40 * s, height * (0.12 + rng() * 0.76));
      ctx.bezierCurveTo(
        width * 0.35, height * rng(),
        width * 0.65, height * rng(),
        width + 40 * s, height * (0.12 + rng() * 0.76),
      );
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawOrganicPaintSplatter(ctx, cx, cy, radius, primaryColor, secondaryColor, inkColor, s, rng) {
  ctx.save();
  ctx.translate(cx, cy);

  // 1. Secondary wide dry-brush under-swipe (adds Borderlands multi-tone chaos)
  ctx.save();
  ctx.fillStyle = secondaryColor;
  ctx.globalAlpha = 0.72;
  for (let i = 0; i < 10; i++) {
    const a = rng() * Math.PI * 2;
    const len = radius * (0.72 + rng() * 0.92);
    const w0 = radius * (0.06 + rng() * 0.12);
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(-w0 * 0.6, -w0 * 0.5);
    ctx.quadraticCurveTo(len * 0.55, -w0 * (0.4 + rng() * 0.6), len, (rng() - 0.5) * w0 * 0.6);
    ctx.quadraticCurveTo(len * 0.52, w0 * (0.4 + rng() * 0.5), -w0 * 0.6, w0 * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // 2. Main organic liquid paint core (clustered organic blobs - NEVER a geometric star polygon!)
  ctx.fillStyle = primaryColor;
  ctx.globalAlpha = 0.94;
  for (let b = 0; b < 11; b++) {
    const a = (b / 11) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const d = radius * (0.08 + rng() * 0.34);
    const rx = radius * (0.26 + rng() * 0.3);
    const ry = radius * (0.18 + rng() * 0.28);
    ctx.save();
    ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
    ctx.rotate(a + (rng() - 0.5) * 0.8);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. Explosive directional dry-brush whip streaks radiating raggedly behind the character
  for (let w = 0; w < 22; w++) {
    const a = (w / 22) * Math.PI * 2 + (rng() - 0.5) * 0.24;
    const len = radius * (0.68 + rng() * 1.18);
    const thick = radius * (0.028 + rng() * 0.085);
    const curve = (rng() - 0.5) * thick * 2.2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -thick);
    ctx.quadraticCurveTo(len * 0.45, -thick * 0.55 + curve, len, curve * 0.6);
    ctx.quadraticCurveTo(len * 0.48, thick * 0.42 + curve, 0, thick * 0.85);
    ctx.closePath();
    ctx.fill();

    // Bristle split sub-streaks for authentic hand-brushed ink texture
    if (rng() > 0.35) {
      const subLen = len * (0.72 + rng() * 0.45);
      const subOff = (rng() > 0.5 ? 1 : -1) * thick * (0.7 + rng() * 0.7);
      ctx.beginPath();
      ctx.moveTo(len * 0.18, subOff);
      ctx.lineTo(subLen, subOff + (rng() - 0.5) * 14 * s);
      ctx.lineTo(subLen * 0.94, subOff + thick * 0.32);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Gravity paint drips running downward from the main splatter
  for (let d = 0; d < 10; d++) {
    const dx = (rng() - 0.5) * radius * 1.35;
    const startY = radius * (0.1 + rng() * 0.35);
    const dripLen = radius * (0.28 + rng() * 0.65);
    const dripW = Math.max(2, (4 + rng() * 9) * s);
    ctx.beginPath();
    ctx.moveTo(dx - dripW * 0.5, startY);
    ctx.lineTo(dx + dripW * 0.5, startY);
    ctx.lineTo(dx + dripW * 0.35, startY + dripLen);
    ctx.arc(dx, startY + dripLen, dripW * 0.55, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
  }

  // 5. High-velocity ink splatter droplets & fine spray spatter
  for (let p = 0; p < 68; p++) {
    const a = rng() * Math.PI * 2;
    const dist = radius * (0.58 + rng() * 1.15);
    const dr = (p < 18 ? (6 + rng() * 16) : (1.8 + rng() * 6.5)) * s;
    const stretch = 1 + rng() * 1.7;
    ctx.save();
    ctx.translate(Math.cos(a) * dist * 1.08, Math.sin(a) * dist * 0.92);
    ctx.rotate(a);
    ctx.fillStyle = p % 5 === 0 ? secondaryColor : (p % 9 === 0 ? inkColor : primaryColor);
    ctx.globalAlpha = p % 9 === 0 ? 0.68 : (0.72 + rng() * 0.25);
    ctx.beginPath();
    ctx.ellipse(0, 0, dr * stretch, dr, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawDryBrushScratches(ctx, width, height, inkColor, hiColor, s, rng) {
  ctx.save();
  // Fine black ink scratches & weathered distressed film marks (Deadlift & Fiona style)
  for (let i = 0; i < 42; i++) {
    const x0 = rng() * width;
    const y0 = rng() * height;
    const ang = -0.35 + (rng() - 0.5) * 0.9;
    const len = (50 + rng() * 290) * s;
    const isLight = i % 4 === 0;
    ctx.strokeStyle = isLight ? `${hiColor}2c` : `${inkColor}64`;
    ctx.lineWidth = Math.max(0.8, (0.9 + rng() * 2.4) * s);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(
      x0 + Math.cos(ang) * len * 0.5 + (rng() - 0.5) * 18 * s,
      y0 + Math.sin(ang) * len * 0.5 + (rng() - 0.5) * 18 * s,
      x0 + Math.cos(ang) * len,
      y0 + Math.sin(ang) * len,
    );
    ctx.stroke();
  }

  // Scattered raw ink flecks & tiny blotches
  for (let i = 0; i < 48; i++) {
    const ix = rng() * width;
    const iy = rng() * height;
    const ir = (1.2 + rng() * 4.2) * s;
    ctx.fillStyle = i % 5 === 0 ? `${hiColor}38` : `${inkColor}78`;
    ctx.beginPath();
    ctx.ellipse(ix, iy, ir * (1 + rng()), ir, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSplashWallLayer(ctx, width, height, pres, s, rng) {
  const { theme, subjectSide } = pres;
  const subjCx = subjectSide === 'right' ? width * 0.67 : width * 0.33;
  const subjCy = height * 0.50;
  const wall1 = theme.wall1 || theme.bg2;
  const wall2 = theme.wall2 || theme.bg1;

  // 1. Vibrant weathered painted comic wall base (brighter & grittier than dark void)
  const wallGrad = ctx.createLinearGradient(0, height * 0.08, width, height * 0.92);
  wallGrad.addColorStop(0, subjectSide === 'right' ? wall1 : wall2);
  wallGrad.addColorStop(0.48, wall1);
  wallGrad.addColorStop(1, subjectSide === 'right' ? wall2 : theme.bg1);
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Layered broad roller/plaster paint texture swipes across the wall
  ctx.save();
  for (let i = 0; i < 34; i++) {
    const bx = rng() * width;
    const by = rng() * height;
    const bw = (220 + rng() * 540) * s;
    const bh = (40 + rng() * 150) * s;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate((rng() - 0.5) * 0.45);
    ctx.fillStyle = i % 3 === 0 ? `${theme.primaryHi}12` : (i % 2 === 0 ? `${theme.ink}22` : `${theme.bg2}28`);
    ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
    ctx.restore();
  }
  ctx.restore();

  // 3. Torn diagonal comic panel contrast wash separating subject and title zones
  ctx.save();
  const splitTop = subjectSide === 'right' ? width * 0.46 : width * 0.54;
  const splitBot = subjectSide === 'right' ? width * 0.36 : width * 0.64;
  ctx.fillStyle = `${theme.bg3}6e`;
  ctx.beginPath();
  if (subjectSide === 'right') {
    ctx.moveTo(0, 0);
    ctx.lineTo(splitTop, 0);
    ctx.lineTo(splitBot, height);
    ctx.lineTo(0, height);
  } else {
    ctx.moveTo(splitTop, 0);
    ctx.lineTo(width, 0);
    ctx.lineTo(width, height);
    ctx.lineTo(splitBot, height);
  }
  ctx.closePath();
  ctx.fill();
  // Crisp hand-drawn ink edge along the diagonal panel cut
  ctx.strokeStyle = `${theme.ink}99`;
  ctx.lineWidth = Math.max(2, 5 * s);
  ctx.beginPath();
  ctx.moveTo(splitTop, 0);
  ctx.lineTo(splitBot, height);
  ctx.stroke();
  ctx.restore();

  // 4. Theme-specific hand-inked architectural / lore wall graphic
  drawThemeArchitecturalMotif(ctx, width, height, theme, subjCx, subjCy, s, rng);
}

function drawSplashSplatterLayer(ctx, width, height, pres, s, rng) {
  const { theme, subjectSide } = pres;
  const subjCx = subjectSide === 'right' ? width * 0.67 : width * 0.33;
  const subjCy = height * 0.50;

  // 5. Dramatic radial spotlight behind the 3D subject
  ctx.save();
  const spotGrad = ctx.createRadialGradient(subjCx, subjCy, 24 * s, subjCx, subjCy, width * 0.46);
  spotGrad.addColorStop(0, `${theme.primaryHi}52`);
  spotGrad.addColorStop(0.35, `${theme.splatter1}38`);
  spotGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spotGrad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // 6. Authentic organic liquid paint splatter & dry-brush explosion behind subject
  drawOrganicPaintSplatter(
    ctx,
    subjCx,
    subjCy,
    height * 0.35,
    theme.splatter1,
    theme.splatter2,
    theme.ink,
    s,
    rng,
  );

  // 6b. Subtle comic figure-ground ink depth right behind the subject core so bright glowing
  // models (green fel glaives, red dragons, icy armor) pop cleanly off the vibrant splatter!
  ctx.save();
  const sepGrad = ctx.createRadialGradient(subjCx, subjCy, 10 * s, subjCx, subjCy, height * 0.31);
  sepGrad.addColorStop(0, `${theme.ink}42`);
  sepGrad.addColorStop(0.55, `${theme.ink}1c`);
  sepGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sepGrad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function drawSplashGritLayer(ctx, width, height, pres, s, rng) {
  const { theme, subjectSide } = pres;
  const subjCx = subjectSide === 'right' ? width * 0.67 : width * 0.33;
  const subjCy = height * 0.50;

  // 7. Edge-weighted Ben-Day comic halftone (richer in corners/shadows, clean in focal center)
  ctx.save();
  ctx.fillStyle = `${theme.ink}52`;
  const step = Math.max(9, Math.round(18 * s));
  for (let y = step * 0.5; y < height; y += step) {
    const rowOff = (Math.round(y / step) % 2) * (step * 0.5);
    for (let x = 0; x < width + step; x += step) {
      const dist = Math.hypot((x - subjCx) / (width * 0.58), (y - subjCy) / (height * 0.62));
      if (dist < 0.28) continue;
      const r = Math.min(4.8 * s, (dist - 0.22) * 3.8 * s);
      if (r < 0.7 * s) continue;
      ctx.beginPath();
      ctx.arc(x + rowOff, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 8. Weathered ink scratches & distressed film grit
  drawDryBrushScratches(ctx, width, height, theme.ink, theme.primaryHi, s, rng);

  // 9. Gritty cinematic corner vignette framing the comic panel
  const vig = ctx.createRadialGradient(
    width * 0.5, height * 0.5, width * 0.24,
    width * 0.5, height * 0.5, width * 0.72,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.75, 'rgba(5,3,10,0.22)');
  vig.addColorStop(1, 'rgba(5,3,10,0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Draws the full gritty, painted Borderlands comic backdrop (weathered painted wall,
 * architectural/lore motif, organic liquid paint splatter, edge Ben-Day halftone,
 * and dry-brush ink scratches) onto any 2D canvas context.
 */
export function drawSplashBackdrop(ctx, width, height, pres) {
  if (!ctx || !pres) return;
  const { theme, subjectSide, title } = pres;
  const s = width / 1920;
  const seed = hashString(`${title || 'hero'}|${theme.id}|${subjectSide}`);
  const rng = makeSeededRng(seed);
  drawSplashWallLayer(ctx, width, height, pres, s, rng);
  drawSplashSplatterLayer(ctx, width, height, pres, s, rng);
  drawSplashGritLayer(ctx, width, height, pres, s, rng);
}

const activeSplashBackdropAnimations = new WeakMap();

export function cancelSplashBackdropAnimation(canvas) {
  if (!canvas) return;
  const handle = activeSplashBackdropAnimations.get(canvas);
  if (handle) {
    handle.cancel();
    activeSplashBackdropAnimations.delete(canvas);
  }
}

function sizeSplashBackdropCanvas(canvas, maxWidth = 1280, maxHeight = 720) {
  const rect = canvas.getBoundingClientRect?.();
  const targetW = Math.max(480, Math.min(maxWidth, Math.round(rect?.width || 1280)));
  const targetH = Math.max(270, Math.min(maxHeight, Math.round(rect?.height || 720)));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  return { width: targetW, height: targetH };
}

/**
 * Renders the painted Borderlands backdrop onto a live DOM <canvas> element.
 */
export function renderSplashBackdropToCanvas(canvas, pres, { maxWidth = 1280, maxHeight = 720 } = {}) {
  if (!canvas || !pres || typeof document === 'undefined') return;
  cancelSplashBackdropAnimation(canvas);
  const { width, height } = sizeSplashBackdropCanvas(canvas, maxWidth, maxHeight);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  drawSplashBackdrop(ctx, width, height, pres);
}

function splashClamp01(v) {
  return v <= 0 ? 0 : (v >= 1 ? 1 : v);
}

function splashSeg(p, start, end) {
  return splashClamp01((p - start) / Math.max(0.0001, end - start));
}

function splashEaseOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function splashEaseOutExpo(t) {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function splashEaseOutBack(t, overshoot = 1.65) {
  const u = t - 1;
  return 1 + (overshoot + 1) * u * u * u + overshoot * u * u;
}

function traceJaggedBrushRibbon(ctx, x0, x1, cy, halfH, teeth, dir) {
  const span = Math.abs(x1 - x0);
  if (span < 2) return;
  const left = Math.min(x0, x1);
  const right = Math.max(x0, x1);
  const toothLen = Math.min(span * 0.28, halfH * 0.72);
  // Always wind clockwise so overlapping left-to-right & right-to-left strokes union cleanly under nonzero clip!
  if (dir > 0) {
    ctx.moveTo(left, cy - halfH);
    ctx.lineTo(right - toothLen, cy - halfH * 0.94);
    for (let i = 0; i < teeth.length; i++) {
      const f = (i + 0.5) / teeth.length;
      const y = cy - halfH + f * halfH * 2;
      ctx.lineTo(right - toothLen * (1 - teeth[i]), y);
    }
    ctx.lineTo(right - toothLen * 0.85, cy + halfH);
    ctx.lineTo(left, cy + halfH * 0.96);
  } else {
    ctx.moveTo(left + toothLen, cy - halfH * 0.94);
    ctx.lineTo(right, cy - halfH);
    ctx.lineTo(right, cy + halfH * 0.96);
    ctx.lineTo(left + toothLen * 0.85, cy + halfH);
    for (let i = teeth.length - 1; i >= 0; i--) {
      const f = (i + 0.5) / teeth.length;
      const y = cy - halfH + f * halfH * 2;
      ctx.lineTo(left + toothLen * (1 - teeth[i]), y);
    }
  }
  ctx.closePath();
}

function drawDryBrushTipBristles(ctx, tipX, cy, halfH, dir, color, inkColor, s, teeth, strength) {
  const count = teeth.length;
  const maxLen = (95 + strength * 115) * s;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const f = (i + 0.5) / count;
    const y = cy - halfH * 0.92 + f * halfH * 1.84;
    const bristleLen = maxLen * (0.45 + teeth[i] * 0.85);
    const thick = Math.max(1.5, (halfH * 2 / count) * (0.28 + teeth[i] * 0.34));
    const tailX = tipX - dir * bristleLen * 0.72;
    const headX = tipX + dir * bristleLen * 0.42;
    ctx.globalAlpha = strength * (i % 3 === 0 ? 0.52 : 0.78);
    ctx.fillStyle = i % 4 === 0 ? inkColor : color;
    ctx.beginPath();
    ctx.moveTo(tailX, y - thick * 0.5);
    ctx.lineTo(headX, y);
    ctx.lineTo(tailX, y + thick * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Animates a choreographed Borderlands intro on a pure ink-black (#060409) canvas:
 * sweeping jagged dry-brush strokes wipe the painted wall in, a comic panel slash cuts
 * the frame, liquid paint splatter & ink droplets explode behind the 3D subject, and
 * Ben-Day halftone + dry-brush scratches stamp cleanly into the settled poster backdrop.
 */
export function animateSplashBackdropToCanvas(canvas, pres, {
  durationMs = 960,
  maxWidth = 1280,
  maxHeight = 720,
  onComplete = null,
} = {}) {
  const noop = { cancel() {}, finish() {} };
  if (!canvas || !pres || typeof document === 'undefined') return noop;
  cancelSplashBackdropAnimation(canvas);

  const { width, height } = sizeSplashBackdropCanvas(canvas, maxWidth, maxHeight);
  const ctx = canvas.getContext('2d');
  if (!ctx) return noop;

  const prefersReduced = typeof window !== 'undefined'
    && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (prefersReduced || durationMs <= 0 || typeof requestAnimationFrame !== 'function') {
    drawSplashBackdrop(ctx, width, height, pres);
    onComplete?.();
    return noop;
  }

  const { theme, subjectSide, title } = pres;
  const s = width / 1920;
  const seed = hashString(`${title || 'hero'}|${theme.id}|${subjectSide}`);
  const rng = makeSeededRng(seed);
  const fxRng = makeSeededRng(seed ^ 0x51a7c3);

  const subjCx = subjectSide === 'right' ? width * 0.67 : width * 0.33;
  const subjCy = height * 0.50;
  const splitTop = subjectSide === 'right' ? width * 0.46 : width * 0.54;
  const splitBot = subjectSide === 'right' ? width * 0.36 : width * 0.64;

  // Pre-bake the 3 deterministic backdrop layers once (~3-4ms) for locked 60fps per-frame compositing
  const makeLayer = () => {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  };
  const wallCvs = makeLayer();
  const splatCvs = makeLayer();
  const gritCvs = makeLayer();
  const wallCtx = wallCvs.getContext('2d');
  const splatCtx = splatCvs.getContext('2d');
  const gritCtx = gritCvs.getContext('2d');
  if (!wallCtx || !splatCtx || !gritCtx) {
    drawSplashBackdrop(ctx, width, height, pres);
    onComplete?.();
    return noop;
  }
  drawSplashWallLayer(wallCtx, width, height, pres, s, rng);
  drawSplashSplatterLayer(splatCtx, width, height, pres, s, rng);
  drawSplashGritLayer(gritCtx, width, height, pres, s, rng);

  // 6 broad staggered dry-brush strokes sweeping across the ink-black backdrop
  const strokes = Array.from({ length: 6 }, (_, i) => {
    const dir = (i % 2 === 0) ? (subjectSide === 'right' ? -1 : 1) : (subjectSide === 'right' ? 1 : -1);
    const teeth = Array.from({ length: 11 }, () => 0.12 + fxRng() * 0.88);
    return {
      dir,
      start: 0.02 + i * 0.048,
      end: 0.26 + i * 0.048,
      cy: height * (0.08 + (i / 5) * 0.84) + (fxRng() - 0.5) * height * 0.05,
      halfH: height * (0.145 + fxRng() * 0.06),
      tilt: (-0.11 + (fxRng() - 0.5) * 0.07) * (subjectSide === 'right' ? 1 : -1),
      accent: i % 3 === 0 ? theme.primary : (i % 3 === 1 ? theme.splatter1 : theme.secondary),
      teeth,
    };
  });

  // 20 radial high-velocity paint whip sparks exploding behind the 3D subject
  const burstFlecks = Array.from({ length: 20 }, (_, i) => {
    const angle = (i / 20) * Math.PI * 2 + (fxRng() - 0.5) * 0.28;
    return {
      angle,
      dist: height * (0.34 + fxRng() * 0.36),
      len: (34 + fxRng() * 84) * s,
      thick: Math.max(2, (4 + fxRng() * 9) * s),
      color: i % 3 === 0 ? theme.primaryHi : (i % 2 === 0 ? theme.splatter1 : theme.splatter2),
      delay: fxRng() * 0.06,
    };
  });

  // 5 tapered jagged dry-brush ink slashes whipping across the title lane right before the title smashes
  const titleSlashes = Array.from({ length: 5 }, (_, i) => ({
    start: 0.42 + i * 0.032,
    end: 0.68 + i * 0.028,
    y: height * (0.30 + i * 0.098) + (fxRng() - 0.5) * 26 * s,
    h: Math.max(4, (10 + fxRng() * 22) * s),
    color: i % 2 === 0 ? theme.ink : theme.splatter1,
    alpha: i % 2 === 0 ? 0.46 : 0.36,
  }));

  // 6 gravity paint drips sliding downward behind the subject as the splatter lands
  const drips = Array.from({ length: 6 }, () => ({
    x: subjCx + (fxRng() - 0.5) * height * 0.46,
    y0: subjCy + height * (0.04 + fxRng() * 0.14),
    len: height * (0.12 + fxRng() * 0.24),
    w: Math.max(2.5, (4.5 + fxRng() * 7.5) * s),
    color: fxRng() > 0.35 ? theme.splatter1 : theme.splatter2,
    delay: fxRng() * 0.08,
  }));

  let rafId = 0;
  let cancelled = false;
  let finished = false;
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const drawSettled = () => {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(wallCvs, 0, 0);
    ctx.drawImage(splatCvs, 0, 0);
    ctx.drawImage(gritCvs, 0, 0);
  };

  const renderFrameAt = (p) => {
    // 0. Pure Borderlands ink-black base (#060409)
    ctx.fillStyle = '#060409';
    ctx.fillRect(0, 0, width, height);

    // 1. Paint-roller & dry-brush wipe revealing the painted wall + motif out of black
    const wallFullAlpha = splashEaseOutCubic(splashSeg(p, 0.44, 0.62));
    if (wallFullAlpha >= 0.995) {
      ctx.drawImage(wallCvs, 0, 0);
    } else {
      ctx.save();
      ctx.beginPath();
      let hasStroke = false;
      for (const st of strokes) {
        const u = splashEaseOutCubic(splashSeg(p, st.start, st.end));
        if (u <= 0.001) continue;
        hasStroke = true;
        const padX = width * 0.16;
        const spanW = width + padX * 2;
        const xStart = st.dir > 0 ? -padX : width + padX;
        const xEnd = xStart + st.dir * spanW * u;
        ctx.save();
        ctx.translate(width * 0.5, st.cy);
        ctx.rotate(st.tilt);
        ctx.translate(-width * 0.5, -st.cy);
        traceJaggedBrushRibbon(ctx, xStart, xEnd, st.cy, st.halfH, st.teeth, st.dir);
        ctx.restore();
      }
      if (hasStroke) {
        ctx.clip();
        ctx.drawImage(wallCvs, 0, 0);
      }
      ctx.restore();

      // Leading tapered dry-brush bristle smears fanning off the tips of sweeping brush strokes
      for (const st of strokes) {
        const raw = splashSeg(p, st.start, st.end);
        if (raw <= 0.01 || raw >= 0.97) continue;
        const u = splashEaseOutCubic(raw);
        const padX = width * 0.16;
        const spanW = width + padX * 2;
        const tipX = (st.dir > 0 ? -padX : width + padX) + st.dir * spanW * u;
        const strength = raw < 0.2 ? (raw / 0.2) : (1 - (raw - 0.2) / 0.8);
        ctx.save();
        ctx.translate(width * 0.5, st.cy);
        ctx.rotate(st.tilt);
        ctx.translate(-width * 0.5, -st.cy);
        drawDryBrushTipBristles(ctx, tipX, st.cy, st.halfH, st.dir, st.accent, theme.ink, s, st.teeth, strength);
        ctx.restore();
      }

      if (wallFullAlpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = wallFullAlpha;
        ctx.drawImage(wallCvs, 0, 0);
        ctx.restore();
      }
    }

    // 2. Razor-bright diagonal comic panel cut slash shooting down the split line
    const slashU = splashSeg(p, 0.18, 0.44);
    if (slashU > 0 && slashU < 1) {
      const slashProg = splashEaseOutExpo(Math.min(1, slashU * 1.45));
      const slashFade = 1 - splashSeg(slashU, 0.48, 1);
      const sx1 = splitTop + (splitBot - splitTop) * slashProg;
      const sy1 = height * slashProg;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = theme.ink;
      ctx.globalAlpha = slashFade * 0.88;
      ctx.lineWidth = Math.max(4, 16 * s);
      ctx.beginPath();
      ctx.moveTo(splitTop, 0);
      ctx.lineTo(sx1, sy1);
      ctx.stroke();

      ctx.strokeStyle = theme.primaryHi;
      ctx.globalAlpha = slashFade * 0.94;
      ctx.lineWidth = Math.max(2, 6 * s);
      ctx.beginPath();
      ctx.moveTo(splitTop, 0);
      ctx.lineTo(sx1, sy1);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Explosive organic liquid paint splatter + spotlight behind 3D subject
    const splatRaw = splashSeg(p, 0.26, 0.62);
    if (splatRaw > 0) {
      const sc = 0.08 + 0.92 * splashEaseOutBack(splatRaw, 1.65);
      const twist = (1 - splashEaseOutCubic(splatRaw)) * (subjectSide === 'right' ? 0.14 : -0.14);
      ctx.save();
      ctx.globalAlpha = Math.min(1, splatRaw * 2.8);
      ctx.translate(subjCx, subjCy);
      ctx.rotate(twist);
      ctx.scale(sc, sc);
      ctx.drawImage(splatCvs, -subjCx, -subjCy);
      ctx.restore();
    }

    // 4. High-velocity ink sparks & paint streaks whipping radially outward from behind subject
    const fleckWindow = splashSeg(p, 0.28, 0.76);
    if (fleckWindow > 0 && fleckWindow < 1) {
      ctx.save();
      for (const fl of burstFlecks) {
        const fu = splashSeg(p, 0.28 + fl.delay, 0.70 + fl.delay);
        if (fu <= 0 || fu >= 1) continue;
        const posU = splashEaseOutExpo(fu);
        const fade = fu < 0.22 ? (fu / 0.22) : (1 - (fu - 0.22) / 0.78);
        const rDist = fl.dist * (0.24 + posU * 0.96);
        const fx = subjCx + Math.cos(fl.angle) * rDist * 1.08;
        const fy = subjCy + Math.sin(fl.angle) * rDist * 0.92;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(fl.angle);
        ctx.globalAlpha = fade * 0.88;
        ctx.fillStyle = fl.color;
        ctx.beginPath();
        ctx.moveTo(-fl.len * 0.5, 0);
        ctx.lineTo(fl.len * 0.25, -fl.thick * 0.5);
        ctx.lineTo(fl.len * 0.6, 0);
        ctx.lineTo(fl.len * 0.25, fl.thick * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // 5. Tapered jagged dry-brush ink whip slashes priming the typography zone
    const isLeftText = subjectSide === 'right';
    const laneX0 = isLeftText ? width * 0.02 : width * 0.54;
    const laneW = width * 0.44;
    for (const sl of titleSlashes) {
      const su = splashSeg(p, sl.start, sl.end);
      if (su <= 0 || su >= 1) continue;
      const sweep = splashEaseOutCubic(Math.min(1, su * 1.55));
      const fade = 1 - splashSeg(su, 0.48, 1);
      ctx.save();
      ctx.globalAlpha = sl.alpha * fade;
      ctx.fillStyle = sl.color;
      ctx.translate(laneX0 + laneW * 0.5, sl.y);
      ctx.rotate(isLeftText ? -0.08 : 0.08);
      const curW = laneW * sweep;
      const xA = isLeftText ? -laneW * 0.5 : (laneW * 0.5 - curW);
      const xB = xA + curW;
      ctx.beginPath();
      ctx.moveTo(xA, -sl.h * 0.42);
      ctx.lineTo(xB, -sl.h * 0.14);
      ctx.lineTo(xB + (isLeftText ? 18 : -18) * s, 0);
      ctx.lineTo(xB, sl.h * 0.18);
      ctx.lineTo(xA, sl.h * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 6. Wet gravity paint drips sliding downward behind subject
    const dripPhase = splashSeg(p, 0.44, 0.98);
    if (dripPhase > 0 && dripPhase < 1) {
      ctx.save();
      for (const dr of drips) {
        const du = splashEaseOutCubic(splashSeg(p, 0.44 + dr.delay, 0.94));
        if (du <= 0) continue;
        const curLen = dr.len * du;
        ctx.globalAlpha = (1 - splashSeg(p, 0.80, 1)) * 0.58;
        ctx.fillStyle = dr.color;
        ctx.beginPath();
        ctx.moveTo(dr.x - dr.w * 0.45, dr.y0);
        ctx.lineTo(dr.x + dr.w * 0.45, dr.y0);
        ctx.lineTo(dr.x + dr.w * 0.3, dr.y0 + curLen);
        ctx.arc(dr.x, dr.y0 + curLen, dr.w * 0.52, 0, Math.PI, false);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 7. Ben-Day halftone, dry-brush scratches & gritty corner vignette stamping in
    const gritU = splashSeg(p, 0.44, 0.74);
    if (gritU > 0) {
      ctx.save();
      ctx.globalAlpha = splashEaseOutCubic(gritU);
      ctx.drawImage(gritCvs, 0, 0);
      ctx.restore();
    }
  };

  const finish = () => {
    if (finished || cancelled) return;
    finished = true;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    if (activeSplashBackdropAnimations.get(canvas) === handle) {
      activeSplashBackdropAnimations.delete(canvas);
    }
    drawSettled();
    onComplete?.();
  };

  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    if (activeSplashBackdropAnimations.get(canvas) === handle) {
      activeSplashBackdropAnimations.delete(canvas);
    }
  };

  const handle = { cancel, finish };
  activeSplashBackdropAnimations.set(canvas, handle);

  // Immediately paint the ink-black first frame so zero stale/unpainted frame ever flashes
  renderFrameAt(0);

  const tick = (now) => {
    if (cancelled || finished) return;
    const elapsed = Math.max(0, (now || Date.now()) - startTime);
    const p = splashClamp01(elapsed / durationMs);
    if (p >= 1) {
      finish();
      return;
    }
    renderFrameAt(p);
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
  return handle;
}

function drawSplashJaggedBar(ctx, width, height, edge, s, rng) {
  ctx.save();
  ctx.fillStyle = '#060409';
  const baseH = (edge === 'top' ? 56 : 62) * s;
  const steps = 16;

  ctx.beginPath();
  if (edge === 'top') {
    ctx.moveTo(0, 0);
    ctx.lineTo(width, 0);
    for (let i = steps; i >= 0; i--) {
      const px = (i / steps) * width;
      const py = baseH * (0.64 + rng() * 0.44);
      ctx.lineTo(px, py);
    }
  } else {
    ctx.moveTo(0, height);
    ctx.lineTo(width, height);
    for (let i = steps; i >= 0; i--) {
      const px = (i / steps) * width;
      const py = height - baseH * (0.66 + rng() * 0.44);
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fill();

  // Ragged dry-brush ink scratch fringe along the matte edge (Fiona & Deadlift border detail)
  ctx.strokeStyle = '#060409';
  for (let i = 0; i < 24; i++) {
    const sx = rng() * width;
    const sy = edge === 'top' ? baseH * (0.6 + rng() * 0.35) : height - baseH * (0.6 + rng() * 0.35);
    const len = (24 + rng() * 90) * s;
    const ang = (rng() - 0.5) * 0.55;
    ctx.lineWidth = Math.max(1, (1.5 + rng() * 3.5) * s);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len + (edge === 'top' ? 10 : -10) * s);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBottomLeftBrandLogo(ctx, width, height, s, logoImg, theme) {
  const padX = Math.round(34 * s);
  const padY = Math.round(18 * s);

  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    const aspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
    const logoW = Math.round(288 * s);
    const logoH = Math.round(logoW / aspect);
    const lx = padX;
    const ly = height - logoH - padY;

    ctx.save();
    // Subtle dark backing glow + crisp ink shadow so the silver & void-purple WoWCosmos logo pops on any theme
    ctx.shadowColor = 'rgba(4, 2, 10, 0.95)';
    ctx.shadowBlur = Math.round(18 * s);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.round(4 * s);
    ctx.drawImage(logoImg, lx, ly, logoW, logoH);
    ctx.shadowBlur = Math.round(6 * s);
    ctx.drawImage(logoImg, lx, ly, logoW, logoH);
    ctx.restore();
    return;
  }

  // Stylized vector fallback badge when running offline/headless without decoded logo image
  ctx.save();
  const lx = padX;
  const ly = height - Math.round(28 * s);
  ctx.font = `800 ${Math.round(30 * s)}px 'Cinzel', Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, 8 * s);
  ctx.strokeStyle = '#060409';
  ctx.strokeText('WOWCOSMOS', lx, ly);
  const g = ctx.createLinearGradient(lx, ly - 28 * s, lx, ly);
  g.addColorStop(0, '#f4eeff');
  g.addColorStop(0.55, '#c4b5fd');
  g.addColorStop(1, theme?.primaryHi || '#e9d5ff');
  ctx.fillStyle = g;
  ctx.fillText('WOWCOSMOS', lx, ly);
  ctx.restore();
}

/**
 * Dynamically fits a live Borderlands splash title banner strictly into the unobstructed horizontal
 * lane beside the 3D model (using its actual projected screen bounds) so long unbreakable names
 * like RAZORSCALE or THUNDERFURY never overlap the model even when sidebars narrow the viewport.
 */
export function fitSplashBannerToLane(stageEl, bannerEl, {
  nameEl = null,
  taglineEl = null,
  pres = null,
  bounds = null,
} = {}) {
  if (!stageEl || !bannerEl || !pres) return;
  const stageW = stageEl.clientWidth || 0;
  const stageH = stageEl.clientHeight || 0;
  if (stageW < 120 || stageH < 120) return;

  // Align stacked mobile/narrow breakpoint with CSS @media (max-width: 820px) so JS lane
  // fitting never conflicts with CSS full-width bottom stacking or bails out on square desktop windows.
  const isStacked = (typeof window !== 'undefined' && Boolean(window.matchMedia?.('(max-width: 820px)').matches))
    || stageW <= 820;

  let lanePx;
  if (isStacked) {
    bannerEl.style.removeProperty('--splash-lane-px');
    lanePx = Math.max(160, stageW - 32);
  } else {
    const marginPx = Math.max(24, Math.min(56, stageW * 0.036));
    const marginFrac = marginPx / stageW;
    let clearFrac = 0.41;

    if (bounds && typeof bounds.minX === 'number' && typeof bounds.maxX === 'number') {
      const edgeFrac = pres.textSide === 'left' ? bounds.minX : (1 - bounds.maxX);
      // Leave a clean 2.2% breathing gap between text and closest wing/weapon vertex
      clearFrac = Math.max(0.24, Math.min(0.46, edgeFrac - marginFrac - 0.022));
    }

    lanePx = Math.max(180, Math.floor(stageW * clearFrac));
    bannerEl.style.setProperty('--splash-lane-px', `${lanePx}px`);
  }

  // Shrink unbreakable single words (e.g. RAZORSCALE, FROSTMOURNE) cleanly to fit inside lanePx without mid-word breaks
  if (nameEl && typeof window !== 'undefined' && window.getComputedStyle) {
    nameEl.style.fontSize = '';
    nameEl.style.overflowWrap = 'normal';
    nameEl.style.wordBreak = 'normal';
    const safeW = Math.max(120, lanePx - 14);
    for (let pass = 0; pass < 4; pass++) {
      const naturalW = nameEl.scrollWidth;
      if (naturalW <= safeW) break;
      const curPx = parseFloat(window.getComputedStyle(nameEl).fontSize) || 48;
      const ratio = (safeW / naturalW) * 0.96;
      const nextPx = Math.max(22, Math.floor(curPx * ratio));
      if (nextPx >= curPx) break;
      nameEl.style.fontSize = `${nextPx}px`;
    }
  }

  if (taglineEl && typeof window !== 'undefined' && window.getComputedStyle) {
    taglineEl.style.fontSize = '';
    const safeTagW = Math.max(120, lanePx - 10);
    for (let pass = 0; pass < 3; pass++) {
      const naturalTagW = taglineEl.scrollWidth;
      if (naturalTagW <= safeTagW) break;
      const curTagPx = parseFloat(window.getComputedStyle(taglineEl).fontSize) || 24;
      const nextTagPx = Math.max(14, Math.floor(curTagPx * (safeTagW / naturalTagW) * 0.95));
      if (nextTagPx >= curTagPx) break;
      taglineEl.style.fontSize = `${nextTagPx}px`;
    }
  }
}

/**
 * Composites a full 1920x1080 Borderlands-style Splash Poster PNG combining the painted comic wall,
 * Break-the-Frame jagged ink bars, live transparent WebGL 3D character render, massive distressed
 * 3D extruded typography, and the official WoWCosmos logo lockup in the bottom-left corner.
 */
export function renderSplashPosterDataURL(webglCanvas, pres, {
  width = 1920,
  height = 1080,
  logoImage = null,
  subjectBounds = null,
} = {}) {
  if (!webglCanvas || !pres || typeof document === 'undefined') return null;
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  const { theme, font, textSide, subjectSide, title, tagline, kicker, stamp, tiltDeg } = pres;
  const s = width / 1920;
  const seed = hashString(`poster|${title}|${theme.id}`);
  const rng = makeSeededRng(seed);

  // 1. Gritty painted Borderlands comic wall + organic splatter + halftone + scratches
  drawSplashBackdrop(ctx, width, height, pres);

  // 2. TOP Jagged Ink Letterbox Bar (drawn BEHIND the 3D character so weapons/horns break the frame!)
  drawSplashJaggedBar(ctx, width, height, 'top', s, rng);

  // 3. Composite live 3D WebGL character (cover-fitted cleanly preserving aspect)
  const srcW = webglCanvas.width || 1;
  const srcH = webglCanvas.height || 1;
  const scale = Math.min(width / srcW, height / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const drawX = (width - drawW) * 0.5;
  const drawY = (height - drawH) * 0.5;
  ctx.drawImage(webglCanvas, drawX, drawY, drawW, drawH);

  // 4. BOTTOM Jagged Ink Letterbox Bar (drawn IN FRONT of character to anchor cropped thighs/legs!)
  drawSplashJaggedBar(ctx, width, height, 'bottom', s, rng);

  // 5. Subtle foreground atmospheric comic sparks / ink flecks
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const fx = rng() * width;
    const fy = height * (0.1 + rng() * 0.8);
    const fr = (2.2 + rng() * 5.2) * s;
    ctx.fillStyle = i % 3 === 0 ? theme.primaryHi : (i % 2 === 0 ? theme.splatter1 : theme.secondary);
    ctx.globalAlpha = 0.5 + rng() * 0.4;
    ctx.beginPath();
    ctx.ellipse(fx, fy, fr * 1.6, fr * 0.75, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 6. MASSIVE Distressed 3D Extruded Borderlands Title Lockup (strictly inside unobstructed lane!)
  const isLeft = textSide === 'left';
  const anchorX = isLeft ? width * 0.042 : width * 0.958;
  const anchorY = height * 0.48;
  let maxTextW = width * 0.43;
  if (subjectBounds && typeof subjectBounds.minX === 'number' && typeof subjectBounds.maxX === 'number') {
    const subjLeftPx = drawX + subjectBounds.minX * drawW;
    const subjRightPx = drawX + subjectBounds.maxX * drawW;
    const availPx = isLeft
      ? (subjLeftPx - anchorX - 34 * s)
      : (anchorX - subjRightPx - 34 * s);
    maxTextW = Math.max(width * 0.27, Math.min(width * 0.45, availPx));
  }

  let baseSize = (pres.lenBucket === 'short' ? 196 : (pres.lenBucket === 'medium' ? 148 : 104)) * s;
  const makeTitleFont = (sz) => `${font.italic ? 'italic ' : ''}${font.weight} ${Math.round(sz)}px ${font.cssFamily}`;

  const words = title.toUpperCase().split(/\s+/);
  const wrapLines = (sz) => {
    ctx.font = makeTitleFont(sz);
    const outLines = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxTextW && current) {
        outLines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) outLines.push(current);
    const widest = outLines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);
    return { lines: outLines, widest };
  };

  let wrapped = wrapLines(baseSize);
  while ((wrapped.widest > maxTextW || wrapped.lines.length > 3) && baseSize > 38 * s) {
    baseSize *= 0.9;
    wrapped = wrapLines(baseSize);
  }
  const { lines } = wrapped;
  const titleFont = makeTitleFont(baseSize);
  const lineH = baseSize * 0.96;
  const blockH = lines.length * lineH;
  const startY = -blockH * 0.30 + baseSize * 0.38;

  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.rotate((tiltDeg * Math.PI) / 180);
  ctx.textAlign = isLeft ? 'left' : 'right';
  ctx.textBaseline = 'alphabetic';

  // Slanted brush-cut kicker stamp above the title
  const kickerText = String(kicker || '').toUpperCase();
  if (kickerText) {
    ctx.save();
    ctx.font = `900 ${Math.round(28 * s)}px 'Barlow Condensed', 'DM Sans', sans-serif`;
    const kw = ctx.measureText(kickerText).width;
    const padK = 16 * s;
    const kh = 38 * s;
    const ky = startY - baseSize * 0.94;
    const kx = isLeft ? -4 * s : -(kw + padK * 2 - 4 * s);
    ctx.fillStyle = theme.ink;
    ctx.beginPath();
    ctx.moveTo(kx + 4 * s, ky - kh + 6 * s);
    ctx.lineTo(kx + kw + padK * 2, ky - kh + 2 * s);
    ctx.lineTo(kx + kw + padK * 2 - 6 * s, ky + 8 * s);
    ctx.lineTo(kx, ky + 10 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = theme.secondary;
    ctx.lineWidth = Math.max(1.5, 3 * s);
    ctx.stroke();
    ctx.fillStyle = theme.secondary;
    ctx.fillText(kickerText, isLeft ? padK - 4 * s : -(padK - 4 * s), ky);
    ctx.restore();
  }

  // Offscreen textured distressed letterface pass (Deadlift / Fiona painted grunge + ink cracks inside letters!)
  const texCanvas = document.createElement('canvas');
  texCanvas.width = width;
  texCanvas.height = height;
  const tctx = texCanvas.getContext('2d');

  ctx.font = titleFont;
  const extrudeSteps = Math.max(6, Math.round(18 * s));
  const extrudeDirX = isLeft ? -0.68 : 0.68;

  // Step A: Solid heavy 3D block extrusion + drop shadow
  lines.forEach((line, idx) => {
    const ly = startY + idx * lineH;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.72)';
    ctx.shadowBlur = Math.round(22 * s);
    ctx.shadowOffsetX = Math.round(extrudeDirX * extrudeSteps * 1.15);
    ctx.shadowOffsetY = Math.round(extrudeSteps * 1.25);
    ctx.fillStyle = theme.ink;
    ctx.fillText(line, extrudeDirX * extrudeSteps, ly + extrudeSteps);
    ctx.restore();

    ctx.fillStyle = theme.ink;
    for (let d = extrudeSteps; d >= 1; d--) {
      ctx.fillText(line, d * extrudeDirX, ly + d);
    }
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = Math.max(4, 16 * s);
    ctx.lineJoin = 'round';
    ctx.strokeText(line, 0, ly);
  });

  // Step B: Painted metallic/grunge letter faces with top bevel & hand-inked cracks clipped inside letters
  if (tctx) {
    tctx.save();
    tctx.translate(anchorX, anchorY);
    tctx.rotate((tiltDeg * Math.PI) / 180);
    tctx.textAlign = isLeft ? 'left' : 'right';
    tctx.textBaseline = 'alphabetic';
    tctx.font = titleFont;

    lines.forEach((line, idx) => {
      const ly = startY + idx * lineH;
      const tGrad = tctx.createLinearGradient(0, ly - baseSize * 0.88, 0, ly + 8 * s);
      tGrad.addColorStop(0, theme.primaryHi);
      tGrad.addColorStop(0.42, theme.primary);
      tGrad.addColorStop(0.86, theme.secondary);
      tGrad.addColorStop(1, theme.primary);
      tctx.fillStyle = tGrad;
      tctx.fillText(line, 0, ly);
    });

    // Clip weathered brush streaks, highlight bevel, & comic ink cracks strictly inside the letters!
    tctx.globalCompositeOperation = 'source-atop';
    const xStart = isLeft ? -40 * s : -maxTextW - 40 * s;
    const xSpan = maxTextW + 80 * s;
    const yStart = startY - baseSize;
    const ySpan = blockH + baseSize * 0.6;

    // Crisp diagonal metallic dry-brush texture streaks (Deadlift / Fiona painted-metal sheen)
    for (let g = 0; g < 30; g++) {
      const gx = xStart + rng() * xSpan;
      const gy = yStart + rng() * ySpan;
      const gw = (34 + rng() * 96) * s;
      const gh = (3 + rng() * 10) * s;
      tctx.save();
      tctx.translate(gx, gy);
      tctx.rotate(-0.22 + (rng() - 0.5) * 0.3);
      tctx.fillStyle = g % 3 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(8,4,14,0.15)';
      tctx.fillRect(-gw * 0.5, -gh * 0.5, gw, gh);
      tctx.restore();
    }
    // Hand-inked comic scratch cracks across the letter faces (Deadlift / Fiona look)
    for (let c = 0; c < 18; c++) {
      const cx = xStart + rng() * xSpan;
      const cy = yStart + rng() * ySpan;
      const ang = -0.65 + (rng() - 0.5) * 1.25;
      const clen = (24 + rng() * 70) * s;
      tctx.strokeStyle = c % 4 === 0 ? 'rgba(255,255,255,0.36)' : `${theme.ink}a8`;
      tctx.lineWidth = Math.max(1.2, (1.4 + rng() * 2.4) * s);
      tctx.beginPath();
      tctx.moveTo(cx, cy);
      tctx.lineTo(cx + Math.cos(ang) * clen * 0.5, cy + Math.sin(ang) * clen * 0.5 + (rng() - 0.5) * 8 * s);
      tctx.lineTo(cx + Math.cos(ang) * clen, cy + Math.sin(ang) * clen);
      tctx.stroke();
    }
    tctx.restore();

    ctx.restore();
    ctx.drawImage(texCanvas, 0, 0);
    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.rotate((tiltDeg * Math.PI) / 180);
    ctx.textAlign = isLeft ? 'left' : 'right';
    ctx.textBaseline = 'alphabetic';
  } else {
    lines.forEach((line, idx) => {
      const ly = startY + idx * lineH;
      const tGrad = ctx.createLinearGradient(0, ly - baseSize * 0.85, 0, ly + 8 * s);
      tGrad.addColorStop(0, theme.primaryHi);
      tGrad.addColorStop(0.55, theme.primary);
      tGrad.addColorStop(1, theme.secondary);
      ctx.fillStyle = tGrad;
      ctx.fillText(line, 0, ly);
    });
  }

  // Punchy BIG Contrasting Borderlands Tagline (wraps cleanly inside unobstructed maxTextW!)
  let tagSize = 58 * s;
  const tagWords = String(tagline || '').split(/\s+/).filter(Boolean);
  const wrapTagLines = (sz) => {
    ctx.font = `italic 900 ${Math.round(sz)}px 'Barlow Condensed', 'DM Sans', sans-serif`;
    const tLines = [];
    let cur = '';
    for (const w of tagWords) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxTextW && cur) {
        tLines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) tLines.push(cur);
    const widest = tLines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);
    return { lines: tLines, widest };
  };
  let tagWrapped = wrapTagLines(tagSize);
  while ((tagWrapped.widest > maxTextW || tagWrapped.lines.length > 2) && tagSize > 26 * s) {
    tagSize *= 0.9;
    tagWrapped = wrapTagLines(tagSize);
  }
  const tagLineH = Math.round(tagSize * 1.06);
  const tagStartY = startY + (lines.length - 1) * lineH + Math.round(tagSize * 1.16);
  const tagSteps = Math.max(3, Math.round(8 * s));
  ctx.font = `italic 900 ${Math.round(tagSize)}px 'Barlow Condensed', 'DM Sans', sans-serif`;
  tagWrapped.lines.forEach((tLine, idx) => {
    const ty = tagStartY + idx * tagLineH;
    ctx.fillStyle = theme.ink;
    for (let d = tagSteps; d >= 1; d--) {
      ctx.fillText(tLine, d * extrudeDirX * 0.7, ty + d);
    }
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = Math.max(3, 11 * s);
    ctx.lineJoin = 'round';
    ctx.strokeText(tLine, 0, ty);
    ctx.fillStyle = theme.taglineInk;
    ctx.fillText(tLine, 0, ty);
  });

  if (stamp) {
    const stampY = tagStartY + (tagWrapped.lines.length - 1) * tagLineH + Math.round(42 * s);
    ctx.font = `800 ${Math.round(24 * s)}px 'Barlow Condensed', 'DM Sans', sans-serif`;
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = Math.max(2, 6 * s);
    ctx.strokeText(stamp.toUpperCase(), 0, stampY);
    ctx.fillStyle = '#f5f0ff';
    ctx.fillText(stamp.toUpperCase(), 0, stampY);
  }
  ctx.restore();

  // 7. Official WoWCosmos Logo Lockup in the Bottom-Left Corner!
  const resolvedLogo = logoImage || getCachedSplashBrandLogo();
  drawBottomLeftBrandLogo(ctx, width, height, s, resolvedLogo, theme);

  return out.toDataURL('image/png');
}

/**
 * Async wrapper that guarantees the active splash display font and the official WoWCosmos
 * logo lockup are loaded & decoded before compositing.
 */
export async function renderSplashPosterDataURLAsync(webglCanvas, pres, opts = {}) {
  const [logoImage] = await Promise.all([
    opts.logoImage ? Promise.resolve(opts.logoImage) : preloadSplashBrandLogo(),
    waitForSplashFont(pres),
  ]);
  return renderSplashPosterDataURL(webglCanvas, pres, { ...opts, logoImage });
}
