// Dynamic Borderlands-Style Comic Splash Art Direction Engine
// Resolves per-character color palettes, typography, motifs, layouts, punchy taglines,
// camera framing defaults, idle auto-hide controls, and 1920x1080 poster PNG compositing.

import { getCuratedSplash } from './splash-curated.js';

export const SPLASH_FONTS = {
  anton: {
    id: 'anton',
    cssFamily: "'Anton', 'Impact', 'Arial Narrow', sans-serif",
    letterSpacing: '0.03em',
    weight: 400,
    italic: false,
    tiltDeg: -5,
    caseMode: 'uppercase',
  },
  bangers: {
    id: 'bangers',
    cssFamily: "'Bangers', 'Impact', 'Comic Sans MS', cursive",
    letterSpacing: '0.055em',
    weight: 400,
    italic: false,
    tiltDeg: -6.5,
    caseMode: 'uppercase',
  },
  cinzel: {
    id: 'cinzel',
    cssFamily: "'Cinzel', Georgia, serif",
    letterSpacing: '0.045em',
    weight: 800,
    italic: false,
    tiltDeg: -3,
    caseMode: 'uppercase',
  },
  metal: {
    id: 'metal',
    cssFamily: "'Metal Mania', 'Impact', serif",
    letterSpacing: '0.04em',
    weight: 400,
    italic: false,
    tiltDeg: -5.5,
    caseMode: 'uppercase',
  },
  tech: {
    id: 'tech',
    cssFamily: "'Chakra Petch', 'DM Sans', sans-serif",
    letterSpacing: '0.06em',
    weight: 700,
    italic: true,
    tiltDeg: -4,
    caseMode: 'uppercase',
  },
  marker: {
    id: 'marker',
    cssFamily: "'Permanent Marker', 'Bangers', cursive",
    letterSpacing: '0.025em',
    weight: 400,
    italic: false,
    tiltDeg: -6,
    caseMode: 'uppercase',
  },
};

export const SPLASH_THEMES = {
  'iron-horde': {
    id: 'iron-horde',
    defaultFont: 'anton',
    motif: 'hazard-stripes',
    primary: '#ff6b2b',
    primaryHi: '#ffd166',
    secondary: '#ffb703',
    accent: '#ef233c',
    taglineBg: '#190b07',
    taglineInk: '#ffe066',
    ink: '#0c0706',
    bg1: '#23100b',
    bg2: '#4e1d10',
    bg3: '#140908',
    splatter1: '#ff5400',
    splatter2: '#ffb703',
    rimHex: 0xff7b29,
    flourish: 'slash',
  },
  'scourge-frost': {
    id: 'scourge-frost',
    defaultFont: 'metal',
    motif: 'ice-shards',
    primary: '#5ce1ff',
    primaryHi: '#e0fbff',
    secondary: '#38bdf8',
    accent: '#818cf8',
    taglineBg: '#06111e',
    taglineInk: '#baf3ff',
    ink: '#050a14',
    bg1: '#071626',
    bg2: '#133a5c',
    bg3: '#060c17',
    splatter1: '#00d4ff',
    splatter2: '#3b82f6',
    rimHex: 0x5ce1ff,
    flourish: 'shard',
  },
  'fel-legion': {
    id: 'fel-legion',
    defaultFont: 'anton',
    motif: 'fel-splatter',
    primary: '#52ff38',
    primaryHi: '#e4ff7a',
    secondary: '#facc15',
    accent: '#e879f9',
    taglineBg: '#081409',
    taglineInk: '#d9ff52',
    ink: '#060f07',
    bg1: '#0c1c0c',
    bg2: '#1d4d16',
    bg3: '#071108',
    splatter1: '#39ff14',
    splatter2: '#a3e635',
    rimHex: 0x4dff3b,
    flourish: 'jagged',
  },
  'void-cosmic': {
    id: 'void-cosmic',
    defaultFont: 'metal',
    motif: 'void-rings',
    primary: '#e879f9',
    primaryHi: '#fae8ff',
    secondary: '#38f8ff',
    accent: '#a855f7',
    taglineBg: '#12061e',
    taglineInk: '#7ef9ff',
    ink: '#090312',
    bg1: '#150826',
    bg2: '#3b1263',
    bg3: '#090414',
    splatter1: '#d946ef',
    splatter2: '#22d3ee',
    rimHex: 0xd946ef,
    flourish: 'rift',
  },
  'holy-light': {
    id: 'holy-light',
    defaultFont: 'cinzel',
    motif: 'sunburst',
    primary: '#ffd54f',
    primaryHi: '#fff9db',
    secondary: '#f59e0b',
    accent: '#60a5fa',
    taglineBg: '#1a1306',
    taglineInk: '#fff3c4',
    ink: '#120d05',
    bg1: '#211809',
    bg2: '#4d3712',
    bg3: '#100c08',
    splatter1: '#fbbf24',
    splatter2: '#fef08a',
    rimHex: 0xffd54f,
    flourish: 'crown',
  },
  dragonfire: {
    id: 'dragonfire',
    defaultFont: 'anton',
    motif: 'claw-slash',
    primary: '#ff4238',
    primaryHi: '#ffcf5c',
    secondary: '#fbbf24',
    accent: '#f97316',
    taglineBg: '#1a0707',
    taglineInk: '#ffd966',
    ink: '#120505',
    bg1: '#260a09',
    bg2: '#631912',
    bg3: '#120506',
    splatter1: '#ef4444',
    splatter2: '#f59e0b',
    rimHex: 0xff5238,
    flourish: 'slash',
  },
  'arcane-kirin': {
    id: 'arcane-kirin',
    defaultFont: 'tech',
    motif: 'hex-grid',
    primary: '#60d5ff',
    primaryHi: '#eef9ff',
    secondary: '#f59e0b',
    accent: '#c084fc',
    taglineBg: '#0b1026',
    taglineInk: '#fde68a',
    ink: '#070a18',
    bg1: '#0c1530',
    bg2: '#1f3b6e',
    bg3: '#090d20',
    splatter1: '#38bdf8',
    splatter2: '#a855f7',
    rimHex: 0x60d5ff,
    flourish: 'hex',
  },
  'emerald-wild': {
    id: 'emerald-wild',
    defaultFont: 'cinzel',
    motif: 'moon-brush',
    primary: '#4ade80',
    primaryHi: '#dcfce7',
    secondary: '#2dd4bf',
    accent: '#fbbf24',
    taglineBg: '#061912',
    taglineInk: '#a7f3d0',
    ink: '#04120c',
    bg1: '#072219',
    bg2: '#134e3a',
    bg3: '#04120e',
    splatter1: '#10b981',
    splatter2: '#2dd4bf',
    rimHex: 0x34d399,
    flourish: 'crescent',
  },
  'blood-revendreth': {
    id: 'blood-revendreth',
    defaultFont: 'cinzel',
    motif: 'gothic-crest',
    primary: '#f43f5e',
    primaryHi: '#ffe4e6',
    secondary: '#f59e0b',
    accent: '#fb7185',
    taglineBg: '#19050b',
    taglineInk: '#fde047',
    ink: '#120307',
    bg1: '#240710',
    bg2: '#5c1122',
    bg3: '#110409',
    splatter1: '#e11d48',
    splatter2: '#fbbf24',
    rimHex: 0xf43f5e,
    flourish: 'crown',
  },
  'bronze-sand': {
    id: 'bronze-sand',
    defaultFont: 'cinzel',
    motif: 'sand-scratch',
    primary: '#f5b83d',
    primaryHi: '#fff3c7',
    secondary: '#fb923c',
    accent: '#22d3ee',
    taglineBg: '#1b1106',
    taglineInk: '#fef08a',
    ink: '#120b04',
    bg1: '#2b1b0a',
    bg2: '#6b3e14',
    bg3: '#160d05',
    splatter1: '#f59e0b',
    splatter2: '#ea580c',
    rimHex: 0xf5b83d,
    flourish: 'crest',
  },
  'pirate-outlaw': {
    id: 'pirate-outlaw',
    defaultFont: 'bangers',
    motif: 'graffiti-burst',
    primary: '#fde047',
    primaryHi: '#fefce8',
    secondary: '#fb7185',
    accent: '#2dd4bf',
    taglineBg: '#170d06',
    taglineInk: '#ff6b9d',
    ink: '#120a05',
    bg1: '#24140d',
    bg2: '#57281b',
    bg3: '#120a08',
    splatter1: '#f43f5e',
    splatter2: '#2dd4bf',
    rimHex: 0xfacc15,
    flourish: 'jagged',
  },
  'titan-storm': {
    id: 'titan-storm',
    defaultFont: 'tech',
    motif: 'lightning-crack',
    primary: '#38bdf8',
    primaryHi: '#f0f9ff',
    secondary: '#facc15',
    accent: '#818cf8',
    taglineBg: '#07111e',
    taglineInk: '#fde047',
    ink: '#050c17',
    bg1: '#0a192e',
    bg2: '#1b4372',
    bg3: '#060d19',
    splatter1: '#0ea5e9',
    splatter2: '#facc15',
    rimHex: 0x38bdf8,
    flourish: 'bolt',
  },
};

const INSTANCE_THEME_MAP = [
  [/blackrock|hellfire|iron-docks|grimrail|orgrimmar|siege-of-orgrimmar|bloodmaul|foundry/, 'iron-horde'],
  [/icecrown|naxxramas|utgarde|azjol|ahnkahet|pit-of-saron|forge-of-souls|halls-of-reflection|torghast|sanctum-of-domination|necrotic-wake|plaguefall|stratholme|scholomance/, 'scourge-frost'],
  [/black-temple|tomb-of-sargeras|antorus|sunwell|nighthold|hellfire-citadel|hyjal|cathedral-of-eternal|vault-of-the-wardens|magisters-terrace|arcway|serpentshrine/, 'fel-legion'],
  [/nyalotha|voidspire|voidscar|dreamrift|manaforge|ahnqiraj|bastion-of-twilight|crucible-of-storms|eternal-palace|nerubar|aberrus|uldir|shrine-of-the-storm/, 'void-cosmic'],
  [/scarlet|hallowfall|priory|seat-of-the-triumvirate|magister|dawnbreaker|spires-of-ascension|sepulcher|blinding-vale|march-on-queldanas/, 'holy-light'],
  [/molten-core|firelands|blackwing|onyxia|obsidian-sanctum|ruby-sanctum|dragon-soul|amirdrassil|neltharus|neltharion|vault-of-the-incarnates|ruby-life-pools/, 'dragonfire'],
  [/karazhan|nexus|oculus|eye-of-eternity|violet-hold|court-of-stars|algethar|azure-vault|tazavesh|nexus-point|dalaran/, 'arcane-kirin'],
  [/emerald-nightmare|darkheart|waycrest|mists-of-tirna|de-other-side|everbloom|wailing-caverns|maraudon|sporefall|razorfen/, 'emerald-wild'],
  [/castle-nathria|sanguine-depths|halls-of-atonement|shadowfang|blood-furnace|underrot|ataldazar|dazaralor|zul|altar-of-fangs|den-of-nalorakk|maisara|venomous/, 'blood-revendreth'],
  [/halls-of-origination|lost-city-of-the-tolvir|vortex-pinnacle|caverns-of-time|end-time|well-of-eternity|dawn-of-the-infinite|uldaman|zulfarrak|stonecore|temple-of-sethraliss/, 'bronze-sand'],
  [/deadmines|freehold|motherlode|undermine|liberation-of-undermine|mechagon|tol-dagor|cinderbrew|operation-floodgate|stockade|gnomeregan/, 'pirate-outlaw'],
  [/ulduar|throne-of-thunder|throne-of-the-four-winds|halls-of-lightning|halls-of-stone|halls-of-valor|mogushan|nokhud|rookery|tempest-keep|stormstout/, 'titan-storm'],
];

const KEYWORD_THEME_RULES = [
  [/\b(lich king|arthas|kel'thuzad|sindragosa|saurfang|putricide|marrowgar|bolvar|darion|anub'arak|jailer|zovaal|death knight|frostmourne|kingsmourne|invincible|acherus|frozen throne|scourge|blight|plague|frost|winter)\b/i, 'scourge-frost'],
  [/\b(illidan|gul'dan|archimonde|kil'jaeden|mannoroth|magtheridon|kazzak|sargeras|fel|doomwalker|warglaive|dark portal|demon|dreadlord|nathrezim|infernal|pit lord|eradar|eredar|satyr|tichondrius|varimathras|mal'ganis|hakkar)\b/i, 'fel-legion'],
  [/\b(xal'atath|dimensius|n'zoth|yogg-saron|c'thun|g'huun|ansurek|void|shadow|old god|sha of|azshara|alleria|cho'gall|sinestra|faceless|qiraji|silithid|mantid|nerubian|sarkareth|twilight|abyss|chimaerus|salhadaar|averzian|kith'ix)\b/i, 'void-cosmic'],
  [/\b(blackhand|garrosh|grommash|kargath|gruul|kormrok|iron|foundry|warlord|warchief|horde|rexxar|baine|gorehowl|doomhammer|orgrimmar)\b/i, 'iron-horde'],
  [/\b(ragnaros|deathwing|onyxia|nefarian|alexstrasza|fyrakk|wrathion|sulfuras|felo'melorn|fyr'alath|magma|flame|inferno|ember|pyro|lava|ash|molten|smolder|cinder|phoenix|al'ar)\b/i, 'dragonfire'],
  [/\b(anduin|uther|tirion|turalyon|velen|faerin|varian|genn|ashbringer|shalamayne|naaru|a'dal|vindicaar|xenedar|beledar|light|archon|kyrestia|paladin|crusader|scarlet|val'kyr|lothraxion)\b/i, 'holy-light'],
  [/\b(jaina|khadgar|kalecgos|medivh|algalon|malygos|dalaran|atiesh|arcane|mage|archmage|spell|chrono|ley|mana|nexus|star|astral|celestial|tempest keep|exodar|genedar)\b/i, 'arcane-kirin'],
  [/\b(malfurion|tyrande|ysera|cenarius|nordrassil|scythe of elune|emerald|dream|druid|keeper|ancient|grove|wild|thorn|briar|nature|rotmire|spore|moon|elune|ysondre)\b/i, 'emerald-wild'],
  [/\b(denathrius|sylvanas|kael'thas|lor'themar|vol'jin|zul'jin|blood|sanguine|vampire|venthyr|crimson|revendreth|banshee|amani|gurubashi|zandalari|loa|hakkar|nalorakk|malacrass|mandokir)\b/i, 'blood-revendreth'],
  [/\b(nozdormu|chromie|murozond|bronze|sand|desert|pyramid|pharaoh|sun|solar|rajh|anraphet|brann|magni|muradin|time-lost|infinite|hourglass)\b/i, 'bronze-sand'],
  [/\b(gallywix|cookie|vancleef|ripsnarl|pirate|captain|admiral|goblin|g\.m\.o\.d|mimiron|foe reaper|mecha|tinker|boom|cannon|blast|chopper|shredder|freehold|hogger|murloc|helix|chrome king|undermine)\b/i, 'pirate-outlaw'],
  [/\b(lei shen|raszageth|al'akir|thorim|hodir|freya|odyn|thunderfury|storm|lightning|thunder|tempest|wind|zephyr|titan|keeper|construct|sentinel|golem|watchman|nalak|azuregos)\b/i, 'titan-storm'],
];

const LIGHTING_THEME_FALLBACK = {
  frost: 'scourge-frost',
  fel: 'fel-legion',
  void: 'void-cosmic',
  ember: 'dragonfire',
  gold: 'holy-light',
  celestial: 'arcane-kirin',
};

const CATEGORY_DEFAULT_TAGLINES = {
  hero: [
    'LEGEND OF AZEROTH',
    'CHAMPION OF FATE',
    'FORGED IN BATTLE',
    'ICON OF WARCRAFT',
  ],
  'raid-boss': [
    'PREPARE FOR A WIPE.',
    'YOUR RAID ENDS HERE.',
    'ENOUGH TALK. ROLL INITIATIVE.',
    'BRING MORE HEALERS.',
    'CHECK YOUR COOLDOWNS.',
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
  mount: [
    'RIDE LIKE A LEGEND.',
    '1% DROP. 100% FLEX.',
    'SADDLE UP, CHAMPION.',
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

export function resolveSplashThemeId(item = {}, resolved = null, curated = null) {
  if (curated?.theme && SPLASH_THEMES[curated.theme]) return curated.theme;
  const name = String(resolved?.name || item?.name || '');
  const instance = String(resolved?.instanceId || item?.instanceId || '').toLowerCase();
  const slug = String(item?.slug || resolved?.slug || '').toLowerCase();
  const haystack = `${name} ${slug}`;

  for (const [re, themeId] of KEYWORD_THEME_RULES) {
    if (re.test(haystack)) return themeId;
  }
  if (instance) {
    for (const [re, themeId] of INSTANCE_THEME_MAP) {
      if (re.test(instance)) return themeId;
    }
  }
  const lightKey = String(resolved?.lighting || item?.lighting || '').toLowerCase();
  if (LIGHTING_THEME_FALLBACK[lightKey]) {
    return LIGHTING_THEME_FALLBACK[lightKey];
  }
  const exp = String(resolved?.expansion || item?.expansion || '').toLowerCase();
  if (exp === 'wrath' || exp === 'shadowlands') return 'scourge-frost';
  if (exp === 'burning-crusade' || exp === 'legion') return 'fel-legion';
  if (exp === 'warlords') return 'iron-horde';
  if (exp === 'cataclysm' || exp === 'dragonflight') return 'dragonfire';
  if (exp === 'midnight' || exp === 'the-war-within') return 'void-cosmic';
  if (exp === 'mists') return 'emerald-wild';
  if (exp === 'battle-for-azeroth') return 'pirate-outlaw';
  return 'holy-light';
}

export function resolveSplashFontId(item = {}, resolved = null, theme = null, curated = null) {
  if (curated?.font && SPLASH_FONTS[curated.font]) return curated.font;
  const cat = String(item?.category || resolved?.category || '').toLowerCase();
  const name = String(resolved?.name || item?.name || '');
  if (cat === 'starship') return 'tech';
  if (cat === 'monument') return 'cinzel';
  if (cat === 'weapon') {
    if (/frostmourne|kingsmourne|xal'atath|corrupted/i.test(name)) return 'metal';
    if (/gorehowl|doomhammer|sulfuras|warglaive/i.test(name)) return 'anton';
    return 'cinzel';
  }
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
  const yawSign = side === 'right' ? -1 : 1; // Face slightly toward the title negative space!

  if (cat === 'weapon') {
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

  return {
    clip: curated?.clip || entry.splashClip || null,
    time: typeof curated?.time === 'number' && Number.isFinite(curated.time)
      ? curated.time
      : (typeof entry.splashTime === 'number' && Number.isFinite(entry.splashTime) ? entry.splashTime : null),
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
  const themeId = resolveSplashThemeId(item, resolved, curated);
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

  const kickerParts = [];
  if (curated?.kickerOverride) {
    kickerParts.push(curated.kickerOverride);
  } else {
    if (categoryLabelText) kickerParts.push(categoryLabelText);
    if (item?.expansionName) kickerParts.push(item.expansionName);
  }
  const kicker = kickerParts.filter(Boolean).join(' · ') || 'WARCRAFT ATLAS';

  const stampParts = [];
  if (subQualifier && curated?.tagline) stampParts.push(subQualifier);
  if (item?.instanceName) stampParts.push(item.instanceName);
  if (heightLabel) stampParts.push(heightLabel);
  const stamp = stampParts.filter(Boolean).join(' · ');

  const charLen = mainTitle.length;
  const lenBucket = charLen <= 11 ? 'short' : (charLen <= 21 ? 'medium' : 'long');

  // Text occupies opposite horizontal side from the 3D subject
  const textSide = framing.side === 'right' ? 'left' : 'right';
  const tiltDeg = textSide === 'left' ? -Math.abs(font.tiltDeg) : Math.abs(font.tiltDeg) * 0.72;

  return {
    themeId,
    theme,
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

/**
 * Composites a full 1920x1080 Borderlands-style Splash Poster PNG combining the live
 * transparent WebGL 3D character render, comic splatter/halftone background, jagged ink bars,
 * and dynamic 3D extruded typography.
 */
export function renderSplashPosterDataURL(webglCanvas, pres, { width = 1920, height = 1080 } = {}) {
  if (!webglCanvas || !pres || typeof document === 'undefined') return null;
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  const { theme, font, textSide, subjectSide, title, tagline, kicker, stamp, tiltDeg } = pres;

  // 1. Comic panel diagonal gradient backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, theme.bg1);
  bgGrad.addColorStop(0.52, theme.bg2);
  bgGrad.addColorStop(1, theme.bg3);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Diagonal color slash panel behind subject
  const subjCx = subjectSide === 'right' ? width * 0.7 : width * 0.3;
  const subjCy = height * 0.52;
  ctx.save();
  const radGrad = ctx.createRadialGradient(subjCx, subjCy, 40, subjCx, subjCy, width * 0.44);
  radGrad.addColorStop(0, `${theme.splatter1}cc`);
  radGrad.addColorStop(0.45, `${theme.splatter2}44`);
  radGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radGrad;
  ctx.fillRect(0, 0, width, height);

  // Comic speed rays radiating from subject
  ctx.translate(subjCx, subjCy);
  ctx.fillStyle = `${theme.primaryHi}1a`;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, width, a, a + 0.055);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 3. Halftone Ben-Day dot band
  ctx.save();
  ctx.fillStyle = `${theme.ink}48`;
  const step = 18;
  for (let y = 76; y < height - 76; y += step) {
    for (let x = 0; x < width; x += step) {
      const dist = Math.hypot(x - subjCx, y - subjCy) / (width * 0.65);
      const r = Math.max(1.2, Math.min(4.8, dist * 4.5));
      ctx.beginPath();
      ctx.arc(x + ((y / step) % 2 ? step * 0.5 : 0), y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. Composite live 3D WebGL character (cover-fitted cleanly preserving aspect)
  const srcW = webglCanvas.width || 1;
  const srcH = webglCanvas.height || 1;
  const scale = Math.min(width / srcW, height / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const drawX = (width - drawW) * 0.5;
  const drawY = (height - drawH) * 0.5;
  ctx.drawImage(webglCanvas, drawX, drawY, drawW, drawH);

  // 5. Jagged Borderlands Ink Letterbox Bars (top & bottom)
  ctx.save();
  ctx.fillStyle = '#07050a';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(width, 58);
  ctx.lineTo(width * 0.82, 48);
  ctx.lineTo(width * 0.65, 64);
  ctx.lineTo(width * 0.44, 50);
  ctx.lineTo(width * 0.22, 62);
  ctx.lineTo(0, 46);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(width, height);
  ctx.lineTo(width, height - 52);
  ctx.lineTo(width * 0.78, height - 64);
  ctx.lineTo(width * 0.54, height - 48);
  ctx.lineTo(width * 0.28, height - 62);
  ctx.lineTo(0, height - 46);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 6. 3D Extruded Borderlands Title Lockup on opposite negative space
  const isLeft = textSide === 'left';
  const anchorX = isLeft ? width * 0.065 : width * 0.935;
  const anchorY = height * 0.48;
  const maxTextW = width * 0.44;

  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.rotate((tiltDeg * Math.PI) / 180);
  ctx.textAlign = isLeft ? 'left' : 'right';
  ctx.textBaseline = 'alphabetic';

  const baseSize = pres.lenBucket === 'short' ? 148 : (pres.lenBucket === 'medium' ? 112 : 84);
  const titleFont = `${font.italic ? 'italic ' : ''}${font.weight} ${baseSize}px ${font.cssFamily}`;
  ctx.font = titleFont;

  // Word-wrap title cleanly to max 2 lines
  const words = title.toUpperCase().split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxTextW && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const lineH = baseSize * 1.02;
  const blockH = lines.length * lineH;
  const startY = -blockH * 0.25;

  // Kicker ribbon above title
  ctx.font = `800 24px 'Barlow Condensed', 'DM Sans', sans-serif`;
  ctx.fillStyle = theme.secondary;
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.strokeText(kicker.toUpperCase(), 0, startY - baseSize * 0.92);
  ctx.fillText(kicker.toUpperCase(), 0, startY - baseSize * 0.92);

  // 3D Extruded Title lines
  ctx.font = titleFont;
  lines.forEach((line, idx) => {
    const ly = startY + idx * lineH;
    // Deep ink extrusion steps
    ctx.fillStyle = theme.ink;
    for (let d = 14; d >= 1; d--) {
      ctx.fillText(line, d * (isLeft ? -1 : 1) * 0.65, ly + d);
    }
    // Thick comic outline
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 14;
    ctx.lineJoin = 'round';
    ctx.strokeText(line, 0, ly);

    // Vivid gradient fill
    const tGrad = ctx.createLinearGradient(0, ly - baseSize * 0.85, 0, ly + 8);
    tGrad.addColorStop(0, theme.primaryHi);
    tGrad.addColorStop(0.55, theme.primary);
    tGrad.addColorStop(1, theme.secondary);
    ctx.fillStyle = tGrad;
    ctx.fillText(line, 0, ly);
  });

  // Punchy Borderlands Tagline
  const tagY = startY + (lines.length - 1) * lineH + 58;
  ctx.font = `italic 900 44px 'Barlow Condensed', 'DM Sans', sans-serif`;
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.strokeText(tagline, 0, tagY);
  ctx.fillStyle = theme.taglineInk;
  ctx.fillText(tagline, 0, tagY);

  if (stamp) {
    ctx.font = `700 22px 'DM Sans', sans-serif`;
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 6;
    ctx.strokeText(stamp, 0, tagY + 40);
    ctx.fillStyle = '#f3eefb';
    ctx.fillText(stamp, 0, tagY + 40);
  }
  ctx.restore();

  return out.toDataURL('image/png');
}
