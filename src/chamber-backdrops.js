/**
 * Authentic Blizzard Warcraft Chamber Backdrops Catalog & Smart Location Resolver.
 *
 * Each themed backdrop pairs a genuine Blizzard Encounter Journal chamber painting
 * or widescreen environment painting (hosted on Cloudflare R2 at
 * `https://models.wowcosmos.com/backdrops/<id>.webp`) with art-directed 3D studio
 * lighting accents (`keyColor`, `rimColor`, `ambientColor`, `pedestalGlow`) and
 * CSS fallback gradients.
 */

export const CHAMBER_BACKDROP_BASE = 'https://models.wowcosmos.com/backdrops/';

export const CHAMBER_BACKDROP_GROUPS = [
  { id: 'studio', label: 'Studio' },
  { id: 'classic-tbc', label: 'Classic & Burning Crusade' },
  { id: 'wrath-cata', label: 'Wrath & Cataclysm' },
  { id: 'mop-wod', label: 'Pandaria & Draenor' },
  { id: 'legion-bfa', label: 'Legion & Battle for Azeroth' },
  { id: 'sl-df', label: 'Shadowlands & Dragonflight' },
  { id: 'tww-midnight', label: 'The War Within & Midnight' },
  { id: 'capitals-cosmic', label: 'Capitals & Cosmic' },
];

function makeBackdrop(spec) {
  const isStudio = Boolean(spec.isStudio);
  return {
    id: spec.id,
    label: spec.label,
    shortLabel: spec.shortLabel || spec.label,
    group: spec.group,
    expansion: spec.expansion ?? null,
    imageUrl: isStudio ? null : `${CHAMBER_BACKDROP_BASE}${spec.id}.webp`,
    cssGradient: spec.cssGradient,
    keyColor: spec.keyColor,
    rimColor: spec.rimColor,
    ambientColor: spec.ambientColor,
    pedestalGlow: spec.pedestalGlow,
    vignette: spec.vignette ?? 0.52,
    isStudio,
    isLight: Boolean(spec.isLight),
    isTransparent: Boolean(spec.isTransparent),
  };
}

export const CHAMBER_BACKDROPS = [
  // -------------------------------------------------------------------------
  // Studio Presets
  // -------------------------------------------------------------------------
  makeBackdrop({
    id: 'auto',
    label: 'Auto (Location Match)',
    shortLabel: 'Auto',
    group: 'studio',
    isStudio: true,
    cssGradient: 'radial-gradient(circle at 50% 42%, #1d2230 0%, #0e1118 65%, #07090d 100%)',
    keyColor: '#f6d59b',
    rimColor: '#6ea8ff',
    ambientColor: '#485068',
    pedestalGlow: '#c9a45c',
    vignette: 0.45,
  }),
  makeBackdrop({
    id: 'obsidian',
    label: 'Obsidian Studio',
    shortLabel: 'Obsidian',
    group: 'studio',
    isStudio: true,
    cssGradient: 'radial-gradient(circle at 50% 42%, #1b1e26 0%, #0c0e13 62%, #050608 100%)',
    keyColor: '#f5dec0',
    rimColor: '#8aa8d6',
    ambientColor: '#3f4554',
    pedestalGlow: '#d4af64',
    vignette: 0.55,
  }),
  makeBackdrop({
    id: 'slate',
    label: 'Titan Slate',
    shortLabel: 'Titan Slate',
    group: 'studio',
    isStudio: true,
    cssGradient: 'radial-gradient(circle at 50% 40%, #263145 0%, #151c29 62%, #0a0e16 100%)',
    keyColor: '#fff1d6',
    rimColor: '#72b8ff',
    ambientColor: '#52627d',
    pedestalGlow: '#78b4f0',
    vignette: 0.42,
  }),
  makeBackdrop({
    id: 'parchment',
    label: 'Chronicle Parchment',
    shortLabel: 'Parchment',
    group: 'studio',
    isStudio: true,
    isLight: true,
    cssGradient: 'radial-gradient(circle at 50% 42%, #efe4cc 0%, #d8c5a0 65%, #b59d72 100%)',
    keyColor: '#fff6e3',
    rimColor: '#c9974c',
    ambientColor: '#8c7a5c',
    pedestalGlow: '#9c783c',
    vignette: 0.24,
  }),
  makeBackdrop({
    id: 'transparent',
    label: 'Transparent',
    shortLabel: 'Transparent',
    group: 'studio',
    isStudio: true,
    isTransparent: true,
    cssGradient: 'none',
    keyColor: '#fff2d8',
    rimColor: '#90c2ff',
    ambientColor: '#545e70',
    pedestalGlow: '#c9a45c',
    vignette: 0,
  }),

  // -------------------------------------------------------------------------
  // Classic & Burning Crusade
  // -------------------------------------------------------------------------
  makeBackdrop({
    id: 'molten-core',
    label: 'Molten Core',
    shortLabel: 'Molten Core',
    group: 'classic-tbc',
    expansion: 'classic',
    cssGradient: 'radial-gradient(circle at 50% 46%, #4a190a 0%, #220b05 62%, #0c0402 100%)',
    keyColor: '#ff9b52',
    rimColor: '#ff521b',
    ambientColor: '#5c2614',
    pedestalGlow: '#ff6a22',
    vignette: 0.5,
  }),
  makeBackdrop({
    id: 'blackwing-lair',
    label: 'Blackwing Lair',
    shortLabel: 'Blackwing Lair',
    group: 'classic-tbc',
    expansion: 'classic',
    cssGradient: 'radial-gradient(circle at 50% 42%, #36221c 0%, #19100e 64%, #090606 100%)',
    keyColor: '#f5b77a',
    rimColor: '#d9532f',
    ambientColor: '#4c342e',
    pedestalGlow: '#d96b38',
    vignette: 0.52,
  }),
  makeBackdrop({
    id: 'ahnqiraj',
    label: "Temple of Ahn'Qiraj",
    shortLabel: "Ahn'Qiraj",
    group: 'classic-tbc',
    expansion: 'classic',
    cssGradient: 'radial-gradient(circle at 50% 44%, #3c2f1a 0%, #1d160c 64%, #0b0804 100%)',
    keyColor: '#f2cf83',
    rimColor: '#a46bff',
    ambientColor: '#54452b',
    pedestalGlow: '#cfa44c',
    vignette: 0.5,
  }),
  makeBackdrop({
    id: 'naxxramas',
    label: 'Naxxramas Necropolis',
    shortLabel: 'Naxxramas',
    group: 'classic-tbc',
    expansion: 'classic',
    cssGradient: 'radial-gradient(circle at 50% 44%, #183024 0%, #0b1812 64%, #050a08 100%)',
    keyColor: '#b7f5cf',
    rimColor: '#56e39f',
    ambientColor: '#284539',
    pedestalGlow: '#44d685',
    vignette: 0.54,
  }),
  makeBackdrop({
    id: 'karazhan',
    label: 'Karazhan Spire',
    shortLabel: 'Karazhan',
    group: 'classic-tbc',
    expansion: 'burning-crusade',
    cssGradient: 'radial-gradient(circle at 50% 44%, #261c38 0%, #120d1c 64%, #07050b 100%)',
    keyColor: '#d8c3ff',
    rimColor: '#9b6bff',
    ambientColor: '#3f3259',
    pedestalGlow: '#8b66e8',
    vignette: 0.52,
  }),
  makeBackdrop({
    id: 'black-temple',
    label: 'Black Temple',
    shortLabel: 'Black Temple',
    group: 'classic-tbc',
    expansion: 'burning-crusade',
    cssGradient: 'radial-gradient(circle at 50% 44%, #1b341e 0%, #0c190e 64%, #050a06 100%)',
    keyColor: '#b9f58c',
    rimColor: '#4be86b',
    ambientColor: '#2b4730',
    pedestalGlow: '#48e05f',
    vignette: 0.54,
  }),
  makeBackdrop({
    id: 'tempest-keep',
    label: 'Tempest Keep & Twisting Nether',
    shortLabel: 'Tempest Keep',
    group: 'classic-tbc',
    expansion: 'burning-crusade',
    cssGradient: 'radial-gradient(circle at 50% 44%, #3c1b42 0%, #1d0c21 64%, #0b050d 100%)',
    keyColor: '#f7c5ff',
    rimColor: '#e066ff',
    ambientColor: '#572d61',
    pedestalGlow: '#d966f2',
    vignette: 0.5,
  }),
  makeBackdrop({
    id: 'sunwell',
    label: 'Sunwell Plateau',
    shortLabel: 'Sunwell',
    group: 'classic-tbc',
    expansion: 'burning-crusade',
    cssGradient: 'radial-gradient(circle at 50% 42%, #473018 0%, #22150a 64%, #0d0804 100%)',
    keyColor: '#ffe09c',
    rimColor: '#ff9d3b',
    ambientColor: '#664a28',
    pedestalGlow: '#f2b84b',
    vignette: 0.46,
  }),
  makeBackdrop({
    id: 'dark-portal',
    label: 'The Dark Portal & Outland',
    shortLabel: 'Dark Portal',
    group: 'classic-tbc',
    expansion: 'burning-crusade',
    cssGradient: 'radial-gradient(circle at 50% 44%, #3b1912 0%, #1b0c09 64%, #0a0404 100%)',
    keyColor: '#ffb178',
    rimColor: '#62e854',
    ambientColor: '#4f291e',
    pedestalGlow: '#5cd94c',
    vignette: 0.52,
  }),

  // -------------------------------------------------------------------------
  // Wrath & Cataclysm
  // -------------------------------------------------------------------------
  makeBackdrop({
    id: 'ulduar',
    label: 'Ulduar Observatory',
    shortLabel: 'Ulduar',
    group: 'wrath-cata',
    expansion: 'wrath',
    cssGradient: 'radial-gradient(circle at 50% 42%, #1d2d45 0%, #0e1624 64%, #060a12 100%)',
    keyColor: '#f7df9e',
    rimColor: '#66b8ff',
    ambientColor: '#364d6e',
    pedestalGlow: '#7ab8f5',
    vignette: 0.48,
  }),
  makeBackdrop({
    id: 'icecrown',
    label: 'Icecrown Citadel',
    shortLabel: 'Icecrown',
    group: 'wrath-cata',
    expansion: 'wrath',
    cssGradient: 'radial-gradient(circle at 50% 42%, #14283d 0%, #0a1420 64%, #04080e 100%)',
    keyColor: '#c9e8ff',
    rimColor: '#56b4ff',
    ambientColor: '#294563',
    pedestalGlow: '#4ea8f5',
    vignette: 0.52,
  }),
  makeBackdrop({
    id: 'firelands',
    label: 'The Firelands',
    shortLabel: 'Firelands',
    group: 'wrath-cata',
    expansion: 'cataclysm',
    cssGradient: 'radial-gradient(circle at 50% 44%, #4f1d09 0%, #260d04 64%, #0e0502 100%)',
    keyColor: '#ffae5c',
    rimColor: '#ff4f1a',
    ambientColor: '#612a14',
    pedestalGlow: '#ff7324',
    vignette: 0.5,
  }),
  makeBackdrop({
    id: 'dragon-soul',
    label: 'Dragon Soul & Wyrmrest',
    shortLabel: 'Dragon Soul',
    group: 'wrath-cata',
    expansion: 'cataclysm',
    cssGradient: 'radial-gradient(circle at 50% 44%, #38221e 0%, #1a100f 64%, #0a0606 100%)',
    keyColor: '#ffd194',
    rimColor: '#e86838',
    ambientColor: '#4f3530',
    pedestalGlow: '#e8823c',
    vignette: 0.5,
  }),

  // -------------------------------------------------------------------------
  // Pandaria & Draenor
  // -------------------------------------------------------------------------
  makeBackdrop({
    id: 'pandaria',
    label: 'Pandaria & Throne of Thunder',
    shortLabel: 'Pandaria',
    group: 'mop-wod',
    expansion: 'mists',
    cssGradient: 'radial-gradient(circle at 50% 42%, #1b323b 0%, #0d1a20 64%, #060c0f 100%)',
    keyColor: '#d9f2e6',
    rimColor: '#5cc4e8',
    ambientColor: '#32525c',
    pedestalGlow: '#52c4b0',
    vignette: 0.48,
  }),
  makeBackdrop({
    id: 'hellfire-citadel',
    label: 'Hellfire Citadel & Draenor',
    shortLabel: 'Hellfire Citadel',
    group: 'mop-wod',
    expansion: 'warlords',
    cssGradient: 'radial-gradient(circle at 50% 44%, #1d3618 0%, #0e1c0b 64%, #060c05 100%)',
    keyColor: '#c4f78b',
    rimColor: '#54e84a',
    ambientColor: '#304c28',
    pedestalGlow: '#5ee048',
    vignette: 0.54,
  }),

  // -------------------------------------------------------------------------
  // Legion & Battle for Azeroth
  // -------------------------------------------------------------------------
  makeBackdrop({
    id: 'nighthold',
    label: 'The Nighthold & Suramar',
    shortLabel: 'The Nighthold',
    group: 'legion-bfa',
    expansion: 'legion',
    cssGradient: 'radial-gradient(circle at 50% 42%, #241d47 0%, #110d24 64%, #070511 100%)',
    keyColor: '#d4c9ff',
    rimColor: '#7a7dff',
    ambientColor: '#3a3466',
    pedestalGlow: '#8278f5',
    vignette: 0.5,
  }),
  makeBackdrop({
    id: 'tomb-of-sargeras',
    label: 'Tomb of Sargeras',
    shortLabel: 'Tomb of Sargeras',
    group: 'legion-bfa',
    expansion: 'legion',
    cssGradient: 'radial-gradient(circle at 50% 44%, #193026 0%, #0c1813 64%, #050a08 100%)',
    keyColor: '#b8f2cc',
    rimColor: '#45e67d',
    ambientColor: '#29473b',
    pedestalGlow: '#45db75',
    vignette: 0.52,
  }),
  makeBackdrop({
    id: 'argus',
    label: 'Antorus & Argus',
    shortLabel: 'Antorus & Argus',
    group: 'legion-bfa',
    expansion: 'legion',
    cssGradient: 'radial-gradient(circle at 50% 44%, #2c2419 0%, #15110c 64%, #080605 100%)',
    keyColor: '#ffcf8f',
    rimColor: '#64e356',
    ambientColor: '#473c2a',
    pedestalGlow: '#72d954',
    vignette: 0.54,
  }),
  makeBackdrop({
    id: 'zuldazar',
    label: "Zuldazar & Dazar'alor",
    shortLabel: 'Zuldazar',
    group: 'legion-bfa',
    expansion: 'battle-for-azeroth',
    cssGradient: 'radial-gradient(circle at 50% 42%, #3d2e17 0%, #1e160b 64%, #0c0904 100%)',
    keyColor: '#ffe09e',
    rimColor: '#f0a83c',
    ambientColor: '#5c492a',
    pedestalGlow: '#e8b348',
    vignette: 0.46,
  }),
  makeBackdrop({
    id: 'nazjatar',
    label: 'Nazjatar & Eternal Palace',
    shortLabel: 'Nazjatar',
    group: 'legion-bfa',
    expansion: 'battle-for-azeroth',
    cssGradient: 'radial-gradient(circle at 50% 42%, #132d3d 0%, #091720 64%, #040a0f 100%)',
    keyColor: '#b8ecff',
    rimColor: '#46c7e8',
    ambientColor: '#24485c',
    pedestalGlow: '#44bede',
    vignette: 0.5,
  }),
  makeBackdrop({
    id: 'nyalotha',
    label: "Ny'alotha & The Void",
    shortLabel: "Ny'alotha",
    group: 'legion-bfa',
    expansion: 'battle-for-azeroth',
    cssGradient: 'radial-gradient(circle at 50% 44%, #2e1538 0%, #160a1c 64%, #09040c 100%)',
    keyColor: '#e0b8ff',
    rimColor: '#b34dff',
    ambientColor: '#472557',
    pedestalGlow: '#a64dff',
    vignette: 0.56,
  }),

  // -------------------------------------------------------------------------
  // Shadowlands & Dragonflight
  // -------------------------------------------------------------------------
  makeBackdrop({
    id: 'castle-nathria',
    label: 'Castle Nathria',
    shortLabel: 'Castle Nathria',
    group: 'sl-df',
    expansion: 'shadowlands',
    cssGradient: 'radial-gradient(circle at 50% 44%, #3d151b 0%, #1d0a0d 64%, #0c0405 100%)',
    keyColor: '#ffc2be',
    rimColor: '#e63946',
    ambientColor: '#54242b',
    pedestalGlow: '#db3b48',
    vignette: 0.54,
  }),
  makeBackdrop({
    id: 'maw',
    label: 'The Maw & Torghast',
    shortLabel: 'The Maw',
    group: 'sl-df',
    expansion: 'shadowlands',
    cssGradient: 'radial-gradient(circle at 50% 44%, #1e262b 0%, #0e1316 64%, #06080a 100%)',
    keyColor: '#c9d8e0',
    rimColor: '#69a6c4',
    ambientColor: '#333f47',
    pedestalGlow: '#6ba8bf',
    vignette: 0.56,
  }),
  makeBackdrop({
    id: 'sepulcher',
    label: 'Sepulcher of the First Ones',
    shortLabel: 'Sepulcher',
    group: 'sl-df',
    expansion: 'shadowlands',
    cssGradient: 'radial-gradient(circle at 50% 42%, #332f24 0%, #191711 64%, #0b0a07 100%)',
    keyColor: '#fff0c4',
    rimColor: '#78d4e8',
    ambientColor: '#524d3b',
    pedestalGlow: '#d9c27c',
    vignette: 0.46,
  }),
  makeBackdrop({
    id: 'dragon-isles',
    label: 'Valdrakken & Vault of the Incarnates',
    shortLabel: 'Dragon Isles',
    group: 'sl-df',
    expansion: 'dragonflight',
    cssGradient: 'radial-gradient(circle at 50% 42%, #242f42 0%, #111822 64%, #070a10 100%)',
    keyColor: '#ffdfa8',
    rimColor: '#64b8ff',
    ambientColor: '#3d4d66',
    pedestalGlow: '#d4a654',
    vignette: 0.46,
  }),
  makeBackdrop({
    id: 'emerald-dream',
    label: 'Amirdrassil & Emerald Dream',
    shortLabel: 'Emerald Dream',
    group: 'sl-df',
    expansion: 'dragonflight',
    cssGradient: 'radial-gradient(circle at 50% 42%, #183629 0%, #0b1c15 64%, #050c09 100%)',
    keyColor: '#c9ffd9',
    rimColor: '#4ce69e',
    ambientColor: '#2a5241',
    pedestalGlow: '#48db8e',
    vignette: 0.48,
  }),

  // -------------------------------------------------------------------------
  // The War Within & Midnight
  // -------------------------------------------------------------------------
  makeBackdrop({
    id: 'nerubar',
    label: 'Nerub-ar Palace & Azj-Kahet',
    shortLabel: 'Nerub-ar Palace',
    group: 'tww-midnight',
    expansion: 'the-war-within',
    cssGradient: 'radial-gradient(circle at 50% 44%, #261938 0%, #120c1c 64%, #07040c 100%)',
    keyColor: '#dcc7ff',
    rimColor: '#9b62f5',
    ambientColor: '#3f2e59',
    pedestalGlow: '#9459eb',
    vignette: 0.54,
  }),
  makeBackdrop({
    id: 'hallowfall',
    label: 'Hallowfall & Beledar',
    shortLabel: 'Hallowfall',
    group: 'tww-midnight',
    expansion: 'the-war-within',
    cssGradient: 'radial-gradient(circle at 50% 40%, #3d311d 0%, #1d180e 64%, #0c0a06 100%)',
    keyColor: '#ffe7ad',
    rimColor: '#f7c152',
    ambientColor: '#5c4e33',
    pedestalGlow: '#f2c15a',
    vignette: 0.44,
  }),
  makeBackdrop({
    id: 'undermine',
    label: 'Undermine & Manaforge',
    shortLabel: 'Undermine',
    group: 'tww-midnight',
    expansion: 'the-war-within',
    cssGradient: 'radial-gradient(circle at 50% 44%, #1c3330 0%, #0e1a19 64%, #060b0b 100%)',
    keyColor: '#ffe39c',
    rimColor: '#48e0b8',
    ambientColor: '#2e4d49',
    pedestalGlow: '#45d9b0',
    vignette: 0.5,
  }),
  makeBackdrop({
    id: 'voidstorm',
    label: "Voidstorm & Quel'Thalas",
    shortLabel: 'Voidstorm',
    group: 'tww-midnight',
    expansion: 'midnight',
    cssGradient: 'radial-gradient(circle at 50% 44%, #291642 0%, #130a21 64%, #08040f 100%)',
    keyColor: '#e2c4ff',
    rimColor: '#a65eff',
    ambientColor: '#422866',
    pedestalGlow: '#9e54ff',
    vignette: 0.54,
  }),

  // -------------------------------------------------------------------------
  // Capitals & Cosmic
  // -------------------------------------------------------------------------
  makeBackdrop({
    id: 'stormwind',
    label: 'Stormwind Keep',
    shortLabel: 'Stormwind',
    group: 'capitals-cosmic',
    expansion: 'classic',
    cssGradient: 'radial-gradient(circle at 50% 40%, #243652 0%, #121c2c 64%, #080d16 100%)',
    keyColor: '#ffebc2',
    rimColor: '#69abff',
    ambientColor: '#3f5475',
    pedestalGlow: '#e6b85c',
    vignette: 0.44,
  }),
  makeBackdrop({
    id: 'orgrimmar',
    label: 'Orgrimmar & Grommash Hold',
    shortLabel: 'Orgrimmar',
    group: 'capitals-cosmic',
    expansion: 'classic',
    cssGradient: 'radial-gradient(circle at 50% 44%, #422216 0%, #21100a 64%, #0e0604 100%)',
    keyColor: '#ffd4a3',
    rimColor: '#eb6534',
    ambientColor: '#5e3626',
    pedestalGlow: '#e66332',
    vignette: 0.48,
  }),
  makeBackdrop({
    id: 'dalaran',
    label: 'Dalaran Violet Citadel',
    shortLabel: 'Dalaran',
    group: 'capitals-cosmic',
    expansion: 'wrath',
    cssGradient: 'radial-gradient(circle at 50% 42%, #2c2147 0%, #151024 64%, #090611 100%)',
    keyColor: '#e2d4ff',
    rimColor: '#9e78ff',
    ambientColor: '#46376b',
    pedestalGlow: '#9b73ff',
    vignette: 0.46,
  }),
  makeBackdrop({
    id: 'silvermoon',
    label: 'Silvermoon City',
    shortLabel: 'Silvermoon',
    group: 'capitals-cosmic',
    expansion: 'burning-crusade',
    cssGradient: 'radial-gradient(circle at 50% 42%, #47241e 0%, #22100e 64%, #0e0605 100%)',
    keyColor: '#ffe0a8',
    rimColor: '#f08a46',
    ambientColor: '#633930',
    pedestalGlow: '#f0ad48',
    vignette: 0.46,
  }),
  makeBackdrop({
    id: 'silithus',
    label: 'Silithus: The Wound',
    shortLabel: 'Silithus',
    group: 'capitals-cosmic',
    expansion: 'legion',
    cssGradient: 'radial-gradient(circle at 50% 42%, #3d281f 0%, #1d120f 64%, #0c0706 100%)',
    keyColor: '#ffe0a3',
    rimColor: '#ff7d3b',
    ambientColor: '#593d30',
    pedestalGlow: '#f5a642',
    vignette: 0.48,
  }),
  makeBackdrop({
    id: 'twisting-nether',
    label: 'Great Dark Beyond',
    shortLabel: 'Twisting Nether',
    group: 'capitals-cosmic',
    expansion: 'burning-crusade',
    cssGradient: 'radial-gradient(circle at 50% 42%, #231645 0%, #100a21 64%, #06040e 100%)',
    keyColor: '#e0ccff',
    rimColor: '#8e62ff',
    ambientColor: '#392866',
    pedestalGlow: '#9163ff',
    vignette: 0.5,
  }),
];

const BACKDROP_BY_ID = new Map(CHAMBER_BACKDROPS.map((b) => [b.id, b]));

/**
 * Look up a chamber backdrop definition by ID.
 * @param {string} id
 */
export function getChamberBackdropById(id) {
  if (!id) return null;
  return BACKDROP_BY_ID.get(String(id).trim().toLowerCase()) || null;
}

// ---------------------------------------------------------------------------
// Comprehensive Instance, Slug, Keyword & Expansion Location Mapping
// ---------------------------------------------------------------------------

const INSTANCE_TO_BACKDROP = {
  // Classic
  'molten-core': 'molten-core',
  'blackrock-depths': 'molten-core',
  'blackrock-depths-raid': 'molten-core',
  'ragefire-chasm': 'molten-core',
  'blackwing-lair': 'blackwing-lair',
  'lower-blackrock-spire': 'blackwing-lair',
  'upper-blackrock-spire': 'blackwing-lair',
  'temple-of-ahnqiraj': 'ahnqiraj',
  'ruins-of-ahnqiraj': 'ahnqiraj',
  'zulfarrak': 'ahnqiraj',
  'uldaman': 'ahnqiraj',
  'naxxramas': 'naxxramas',
  'stratholme-main-gate': 'naxxramas',
  'stratholme-service-entrance': 'naxxramas',
  'scholomance': 'naxxramas',
  'razorfen-downs': 'naxxramas',
  'razorfen-kraul': 'orgrimmar',
  'the-stockade': 'stormwind',
  'deadmines': 'stormwind',
  'shadowfang-keep': 'karazhan',
  'scarlet-monastery': 'stormwind',
  'scarlet-halls': 'stormwind',
  'gnomeregan': 'stormwind',
  'wailing-caverns': 'emerald-dream',
  'maraudon': 'emerald-dream',
  'dire-maul-capital-gardens': 'emerald-dream',
  'dire-maul-gordok-commons': 'emerald-dream',
  'dire-maul-warpwood-quarter': 'emerald-dream',
  'blackfathom-deeps': 'nazjatar',
  'the-temple-of-atalhakkar': 'zuldazar',
  'zulgurub-classic': 'zuldazar',

  // Burning Crusade
  'karazhan': 'karazhan',
  'return-to-karazhan': 'karazhan',
  'black-temple': 'black-temple',
  'serpentshrine-cavern': 'nazjatar',
  'the-slave-pens': 'nazjatar',
  'the-steamvault': 'nazjatar',
  'the-underbog': 'nazjatar',
  'the-eye': 'tempest-keep',
  'the-arcatraz': 'tempest-keep',
  'the-botanica': 'tempest-keep',
  'the-mechanar': 'tempest-keep',
  'sunwell-plateau': 'sunwell',
  'magisters-terrace': 'silvermoon',
  'magtheridons-lair': 'dark-portal',
  'hellfire-ramparts': 'dark-portal',
  'the-blood-furnace': 'dark-portal',
  'the-shattered-halls': 'dark-portal',
  'gruuls-lair': 'dark-portal',
  'auchenai-crypts': 'dark-portal',
  'mana-tombs': 'twisting-nether',
  'sethekk-halls': 'dark-portal',
  'shadow-labyrinth': 'dark-portal',
  'battle-for-mount-hyjal': 'emerald-dream',
  'black-morass': 'dark-portal',
  'old-hillsbrad-foothills': 'stormwind',
  'zulaman-tbc': 'zuldazar',

  // Wrath of the Lich King
  'ulduar': 'ulduar',
  'halls-of-lightning': 'ulduar',
  'halls-of-stone': 'ulduar',
  'vault-of-archavon': 'ulduar',
  'icecrown-citadel': 'icecrown',
  'halls-of-reflection': 'icecrown',
  'pit-of-saron': 'icecrown',
  'the-forge-of-souls': 'icecrown',
  'trial-of-the-crusader': 'icecrown',
  'trial-of-the-champion': 'icecrown',
  'utgarde-keep': 'icecrown',
  'utgarde-pinnacle': 'icecrown',
  'azjol-nerub': 'nerubar',
  'ahnkahet-the-old-kingdom': 'nerubar',
  'draktharon-keep': 'naxxramas',
  'gundrak': 'zuldazar',
  'culling-of-stratholme': 'naxxramas',
  'the-violet-hold': 'dalaran',
  'assault-on-violet-hold': 'dalaran',
  'the-nexus': 'dalaran',
  'the-oculus': 'dalaran',
  'the-eye-of-eternity': 'dalaran',
  'the-obsidian-sanctum': 'dragon-soul',
  'the-ruby-sanctum': 'dragon-soul',
  'onyxias-lair': 'blackwing-lair',

  // Cataclysm
  'firelands': 'firelands',
  'dragon-soul': 'dragon-soul',
  'blackwing-descent': 'blackwing-lair',
  'blackrock-caverns': 'molten-core',
  'the-bastion-of-twilight': 'nyalotha',
  'grim-batol': 'dragon-soul',
  'throne-of-the-four-winds': 'ulduar',
  'vortex-pinnacle': 'ulduar',
  'halls-of-origination': 'ahnqiraj',
  'lost-city-of-the-tolvir': 'ahnqiraj',
  'the-stonecore': 'silithus',
  'throne-of-the-tides': 'nazjatar',
  'baradin-hold': 'stormwind',
  'end-time': 'dragon-soul',
  'hour-of-twilight': 'dragon-soul',
  'well-of-eternity': 'nighthold',
  'zulgurub': 'zuldazar',
  'zulaman-dungeon': 'zuldazar',

  // Mists of Pandaria
  'throne-of-thunder': 'pandaria',
  'mogushan-vaults': 'pandaria',
  'mogushan-palace': 'pandaria',
  'heart-of-fear': 'pandaria',
  'terrace-of-endless-spring': 'pandaria',
  'temple-of-the-jade-serpent': 'pandaria',
  'shado-pan-monastery': 'pandaria',
  'stormstout-brewery': 'pandaria',
  'gate-of-the-setting-sun': 'pandaria',
  'siege-of-niuzao-temple': 'pandaria',
  'siege-of-orgrimmar': 'orgrimmar',

  // Warlords of Draenor
  'hellfire-citadel': 'hellfire-citadel',
  'blackrock-foundry': 'hellfire-citadel',
  'highmaul': 'hellfire-citadel',
  'iron-docks': 'hellfire-citadel',
  'grimrail-depot': 'hellfire-citadel',
  'bloodmaul-slag-mines': 'molten-core',
  'auchindoun': 'tempest-keep',
  'shadowmoon-burial-grounds': 'voidstorm',
  'skyreach': 'sunwell',
  'the-everbloom': 'emerald-dream',

  // Legion
  'the-nighthold': 'nighthold',
  'court-of-stars': 'nighthold',
  'the-arcway': 'nighthold',
  'tomb-of-sargeras': 'tomb-of-sargeras',
  'cathedral-of-eternal-night': 'tomb-of-sargeras',
  'vault-of-the-wardens': 'black-temple',
  'antorus': 'argus',
  'seat-of-the-triumvirate': 'argus',
  'the-emerald-nightmare': 'emerald-dream',
  'darkheart-thicket': 'emerald-dream',
  'eye-of-azshara-dungeon': 'nazjatar',
  'halls-of-valor': 'ulduar',
  'trial-of-valor': 'maw',
  'maw-of-souls': 'maw',
  'black-rook-hold': 'karazhan',
  'neltharions-lair': 'dragon-soul',

  // Battle for Azeroth
  'battle-of-dazaralor': 'zuldazar',
  'ataldazar': 'zuldazar',
  'kings-rest': 'zuldazar',
  'uldir': 'zuldazar',
  'the-underrot': 'zuldazar',
  'temple-of-sethraliss': 'zuldazar',
  'the-eternal-palace': 'nazjatar',
  'crucible-of-storms': 'nyalotha',
  'shrine-of-the-storm': 'nazjatar',
  'nyalotha-the-waking-city': 'nyalotha',
  'siege-of-boralus': 'stormwind',
  'freehold': 'stormwind',
  'tol-dagor': 'stormwind',
  'waycrest-manor': 'karazhan',
  'the-motherlode-dungeon': 'undermine',
  'operation-mechagon': 'undermine',

  // Shadowlands
  'castle-nathria': 'castle-nathria',
  'halls-of-atonement': 'castle-nathria',
  'sanguine-depths': 'castle-nathria',
  'sanctum-of-domination': 'maw',
  'the-necrotic-wake': 'maw',
  'theater-of-pain': 'naxxramas',
  'plaguefall': 'naxxramas',
  'sepulcher-of-the-first-ones': 'sepulcher',
  'spires-of-ascension': 'sepulcher',
  'tazavesh-the-veiled-market': 'twisting-nether',
  'mists-of-tirna-scithe': 'emerald-dream',
  'de-other-side': 'zuldazar',

  // Dragonflight
  'vault-of-the-incarnates': 'dragon-isles',
  'ruby-life-pools': 'dragon-isles',
  'the-azure-vault': 'dragon-isles',
  'algethar-academy': 'dragon-isles',
  'halls-of-infusion': 'dragon-isles',
  'the-nokhud-offensive': 'dragon-isles',
  'brackenhide-hollow': 'dragon-isles',
  'dawn-of-the-infinite': 'dragon-isles',
  'aberrus-the-shadowed-crucible': 'blackwing-lair',
  'neltharus': 'firelands',
  'uldaman-legacy-of-tyr': 'ulduar',
  'amirdrassil-the-dreams-hope': 'emerald-dream',

  // The War Within
  'nerub-ar-palace': 'nerubar',
  'ara-kara-city-of-echoes': 'nerubar',
  'city-of-threads': 'nerubar',
  'priory-of-the-sacred-flame': 'hallowfall',
  'the-dawnbreaker': 'hallowfall',
  'the-rookery': 'hallowfall',
  'cinderbrew-meadery': 'hallowfall',
  'the-stonevault': 'ulduar',
  'darkflame-cleft': 'molten-core',
  'liberation-of-undermine': 'undermine',
  'operation-floodgate': 'undermine',
  'manaforge-omega': 'twisting-nether',
  'eco-dome-aldani': 'twisting-nether',

  // Midnight
  'the-voidspire': 'voidstorm',
  'voidscar-arena': 'voidstorm',
  'nexus-point-xenas': 'voidstorm',
  'the-unbinding-of-kithix': 'voidstorm',
  'the-venomous-abyss': 'voidstorm',
  'the-blinding-vale': 'voidstorm',
  'march-on-queldanas': 'sunwell',
  'magisters-terrace-dungeon': 'silvermoon',
  'murder-row': 'silvermoon',
  'windrunner-spire': 'silvermoon',
  'den-of-nalorakk': 'zuldazar',
  'maisara-caverns': 'zuldazar',
  'altar-of-fangs': 'zuldazar',
  'the-dreamrift': 'emerald-dream',
  'sporefall': 'emerald-dream',
  'the-tidebound-grotto': 'nazjatar',
};

const SLUG_TO_BACKDROP = {
  // Character Saga Heroes & Era Variants
  'arthas-paladin': 'stormwind',
  'arthas-death-knight': 'naxxramas',
  'arthas-lich-king': 'icecrown',
  'arthas-menethil': 'icecrown',
  'bolvar-lich-king': 'icecrown',
  'darion-mograine': 'icecrown',
  'tirion-fordring': 'icecrown',
  'uther-paladin': 'stormwind',
  'uther-kyrian': 'sepulcher',
  'anduin-boy-king': 'stormwind',
  'anduin-high-king': 'stormwind',
  'anduin-domination': 'maw',
  'anduin-wrynn': 'maw',
  'anduin-tww': 'hallowfall',
  'varian': 'stormwind',
  'genn-greymane': 'stormwind',
  'turalyon': 'stormwind',
  'faerin-lothar': 'hallowfall',
  'jaina-young': 'dalaran',
  'jaina-archmage': 'dalaran',
  'jaina-lord-admiral': 'zuldazar',
  'jaina-proudmoore': 'zuldazar',
  'khadgar': 'dalaran',
  'khadgar-archmage': 'dalaran',
  'medivh': 'karazhan',
  'medivh-classic': 'karazhan',
  'medivh-legion': 'karazhan',
  'medivh-raven': 'karazhan',
  'sylvanas-ranger-general': 'silvermoon',
  'sylvanas-banshee-queen': 'naxxramas',
  'sylvanas-warchief': 'orgrimmar',
  'sylvanas-mawsworn': 'maw',
  'sylvanas-windrunner': 'maw',
  'sylvanas-restored': 'maw',
  'alleria-windrunner': 'voidstorm',
  'lorthemar': 'silvermoon',
  'thrall': 'orgrimmar',
  'thrall-modern': 'orgrimmar',
  'thrall-warchief': 'orgrimmar',
  'thrall-world-shaman': 'dragon-soul',
  'garrosh-hellscream': 'orgrimmar',
  'baine-bloodhoof': 'orgrimmar',
  'voljin': 'orgrimmar',
  'rexxar': 'orgrimmar',
  'illidan-kaldorei': 'nighthold',
  'illidan-tbc': 'black-temple',
  'illidan-legion': 'argus',
  'illidan-stormrage': 'black-temple',
  'maiev-shadowsong': 'black-temple',
  'guldan': 'nighthold',
  'kaelthas-sunstrider': 'tempest-keep',
  'kaelthas-tempest-keep': 'tempest-keep',
  'kaelthas-fel': 'sunwell',
  'kaelthas-revendreth': 'castle-nathria',
  'azshara-highborne': 'nighthold',
  'azshara-naga': 'nazjatar',
  'queen-azshara': 'nazjatar',
  'tyrande': 'emerald-dream',
  'malfurion': 'emerald-dream',
  'alexstrasza': 'dragon-isles',
  'alexstrasza-dragon': 'dragon-isles',
  'nozdormu-visage': 'dragon-isles',
  'nozdormu-dragon': 'dragon-isles',
  'ysera-visage': 'emerald-dream',
  'ysera-dragon': 'emerald-dream',
  'kalecgos': 'dragon-isles',
  'wrathion': 'dragon-isles',
  'chromie': 'dragon-isles',
  'deathwing-neltharion': 'blackwing-lair',
  'deathwing-cataclysm': 'dragon-soul',
  'deathwing-madness': 'dragon-soul',
  'deathwing-earth-warder': 'dragon-soul',
  'magni-king': 'stormwind',
  'magni-diamond': 'silithus',
  'magni-bronzebeard': 'silithus',
  'muradin': 'icecrown',
  'brann': 'ulduar',
  'prophet-velen': 'argus',
  'adal-naaru': 'tempest-keep',
  'xalatath': 'voidstorm',
  'xalatath-harbinger': 'voidstorm',
  'winter-queen': 'emerald-dream',
  'the-primus': 'maw',
  'the-archon': 'sepulcher',

  // Legendary Weapons
  'frostmourne': 'icecrown',
  'ashbringer': 'stormwind',
  'corrupted-ashbringer': 'naxxramas',
  'doomhammer': 'orgrimmar',
  'gorehowl': 'orgrimmar',
  'shalamayne': 'stormwind',
  'kingsmourne': 'maw',
  'atiesh': 'karazhan',
  'sulfuras': 'molten-core',
  'thunderfury': 'molten-core',
  'warglaives-of-azzinoth': 'black-temple',
  'felomelorn': 'silvermoon',
  'scythe-of-elune': 'emerald-dream',
  'fyralath': 'emerald-dream',
  'xalatath-blade': 'nyalotha',

  // Legendary Mounts
  'invincible': 'icecrown',
  'ashes-of-alar': 'tempest-keep',
  'mimirons-head': 'ulduar',
  'time-lost-proto-drake': 'ulduar',
  'headless-horsemans-mount': 'karazhan',
  'spectral-tiger': 'stormwind',
  'amani-war-bear': 'zuldazar',
  'mighty-caravan-brutosaur': 'zuldazar',
  'gmod': 'undermine',

  // World Bosses
  'azuregos': 'dragon-isles',
  'lord-kazzak': 'dark-portal',
  'ysondre': 'emerald-dream',
  'doomwalker': 'black-temple',
  'sha-of-anger': 'pandaria',
  'oondasta': 'pandaria',
  'nalak': 'pandaria',
  'rukhmar': 'hellfire-citadel',

  // Starships & Monuments
  'the-vindicaar': 'argus',
  'the-xenedar': 'argus',
  'the-exodar': 'twisting-nether',
  'the-genedar': 'dark-portal',
  'tempest-keep': 'tempest-keep',
  'the-fel-hammer': 'twisting-nether',
  'dalaran': 'dalaran',
  'dark-portal': 'dark-portal',
  'sword-of-sargeras': 'silithus',
  'naxxramas': 'naxxramas',
  'acherus': 'icecrown',
  'frozen-throne': 'icecrown',
  'beledar': 'hallowfall',
  'nordrassil': 'emerald-dream',
  'darkmoon-portal': 'karazhan',
};

const EXPANSION_TO_BACKDROP = {
  classic: 'molten-core',
  'burning-crusade': 'dark-portal',
  tbc: 'dark-portal',
  wrath: 'icecrown',
  wotlk: 'icecrown',
  cataclysm: 'dragon-soul',
  mists: 'pandaria',
  mop: 'pandaria',
  warlords: 'hellfire-citadel',
  wod: 'hellfire-citadel',
  legion: 'argus',
  'battle-for-azeroth': 'zuldazar',
  bfa: 'zuldazar',
  shadowlands: 'maw',
  dragonflight: 'dragon-isles',
  'the-war-within': 'hallowfall',
  tww: 'hallowfall',
  midnight: 'voidstorm',
};

const KEYWORD_RULES = [
  [/molten\s*core|ragnaros|sulfuras|blackrock\s*depths/, 'molten-core'],
  [/blackwing|nefarian|onyxia|aberrus/, 'blackwing-lair'],
  [/ahn'?qiraj|c'?thun|qiraji/, 'ahnqiraj'],
  [/naxxramas|kel'?thuzad|stratholme|scholomance|plague|scourge/, 'naxxramas'],
  [/karazhan|medivh|atiesh/, 'karazhan'],
  [/black\s*temple|illidan|azzinoth|maiev|bt\b/, 'black-temple'],
  [/tempest\s*keep|al'?ar|naaru|a'?dal/, 'tempest-keep'],
  [/sunwell|quel'?danas|kil'?jaeden/, 'sunwell'],
  [/silvermoon|quel'?thalas|felo'?melorn|lor'?themar|sin'?dorei|magisters/, 'silvermoon'],
  [/dark\s*portal|outland|kazzak|genedar|oshu'?gun/, 'dark-portal'],
  [/ulduar|algalon|yogg|mimiron|titan|keeper|brann/, 'ulduar'],
  [/icecrown|lich\s*king|arthas|frostmourne|sindragosa|bolvar|invincible|acherus|frozen\s*throne|darion|tirion/, 'icecrown'],
  [/firelands|fyrakk|neltharus/, 'firelands'],
  [/dragon\s*soul|wyrmrest|deathwing|cataclysm/, 'dragon-soul'],
  [/pandaria|thunder|lei\s*shen|sha\s*of|oondasta|nalak|mogu/, 'pandaria'],
  [/hellfire|draenor|iron\s*horde|blackhand|archimonde|rukhmar/, 'hellfire-citadel'],
  [/nighthold|suramar|gul'?dan|highborne/, 'nighthold'],
  [/tomb\s*of\s*sargeras|broken\s*shore/, 'tomb-of-sargeras'],
  [/antorus|argus|vindicaar|xenedar|velen|burning\s*legion/, 'argus'],
  [/zuldazar|dazar'?alor|zandalar|amani|zul'?aman|zul'?gurub|brutosaur/, 'zuldazar'],
  [/nazjatar|eternal\s*palace|azshara|naga|tides/, 'nazjatar'],
  [/ny'?alotha|n'?zoth|black\s*empire|old\s*god/, 'nyalotha'],
  [/nathria|revendreth|denathrius|venthyr/, 'castle-nathria'],
  [/torghast|sanctum\s*of\s*domination|jailer|mawsworn|kingsmourne|\bmaw\b/, 'maw'],
  [/sepulcher|zereth|first\s*ones|kyrian|archon|bastion/, 'sepulcher'],
  [/dragon\s*isles|valdrakken|incarnate|alexstrasza|nozdormu|kalecgos|wrathion|chromie|azuregos/, 'dragon-isles'],
  [/emerald\s*dream|amirdrassil|ysera|nordrassil|malfurion|tyrande|elune|fyr'?alath|ardenweald|winter\s*queen|ysondre/, 'emerald-dream'],
  [/nerub|azj-?kahet|ansurek/, 'nerubar'],
  [/hallowfall|beledar|arathi|faerin|dawnbreaker|sacred\s*flame/, 'hallowfall'],
  [/undermine|gallagio|gallywix|goblin|g\.?m\.?o\.?d|mechagon/, 'undermine'],
  [/voidstorm|voidspire|xal'?atath|alleria|midnight/, 'voidstorm'],
  [/silithus|sword\s*of\s*sargeras|wound|azerite|magni/, 'silithus'],
  [/dalaran|kirin\s*tor|khadgar|violet\s*hold/, 'dalaran'],
  [/stormwind|elwynn|alliance|varian|shalamayne|ashbringer|anduin|uther|turalyon|greymane/, 'stormwind'],
  [/orgrimmar|durotar|horde|thrall|garrosh|doomhammer|gorehowl|baine|vol'?jin|rexxar/, 'orgrimmar'],
  [/twisting\s*nether|great\s*dark|exodar|fel\s*hammer|manaforge|k'?aresh|cosmos|starship/, 'twisting-nether'],
];

/**
 * Resolve the most authentic Warcraft chamber backdrop object (NEVER 'auto',
 * always a concrete themed backdrop with an R2 `imageUrl`) for any boss, hero,
 * weapon, mount, world boss, starship, or monument entry.
 *
 * @param {object|string|null} entry
 */
export function resolveChamberBackdrop(entry) {
  if (!entry) return BACKDROP_BY_ID.get('icecrown');

  // Direct explicit backdrop hint on the entry (if valid and non-auto)
  if (typeof entry === 'string') {
    const direct = getChamberBackdropById(entry);
    if (direct && direct.id !== 'auto') return direct;
    const byInst = INSTANCE_TO_BACKDROP[entry.trim().toLowerCase()];
    if (byInst && BACKDROP_BY_ID.has(byInst)) return BACKDROP_BY_ID.get(byInst);
    const bySlug = SLUG_TO_BACKDROP[entry.trim().toLowerCase()];
    if (bySlug && BACKDROP_BY_ID.has(bySlug)) return BACKDROP_BY_ID.get(bySlug);
  }

  if (typeof entry === 'object') {
    if (entry.backdrop && entry.backdrop !== 'auto') {
      const explicit = getChamberBackdropById(entry.backdrop);
      if (explicit && !explicit.isStudio) return explicit;
    }

    // 1. Exact slug / id lookup (heroes, weapons, mounts, world bosses, starships, monuments)
    for (const rawKey of [entry.slug, entry.id]) {
      if (!rawKey) continue;
      const k = String(rawKey).trim().toLowerCase();
      if (SLUG_TO_BACKDROP[k]) return BACKDROP_BY_ID.get(SLUG_TO_BACKDROP[k]);
    }

    // 2. Exact instanceId / instance lookup (all 206 raids & dungeons)
    for (const rawInst of [entry.instanceId, entry.instance]) {
      if (!rawInst) continue;
      const instKey = String(rawInst)
        .trim()
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      if (INSTANCE_TO_BACKDROP[instKey]) {
        return BACKDROP_BY_ID.get(INSTANCE_TO_BACKDROP[instKey]);
      }
    }

    // 3. Semantic keyword matching across name, title, subtitle, instance, era, slug
    const haystack = [
      entry.instance,
      entry.instanceId,
      entry.name,
      entry.title,
      entry.subtitle,
      entry.slug,
      entry.id,
      entry.era,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    for (const [pattern, backdropId] of KEYWORD_RULES) {
      if (pattern.test(haystack)) {
        return BACKDROP_BY_ID.get(backdropId);
      }
    }

    // 4. Expansion fallback
    if (entry.expansion) {
      const expKey = String(entry.expansion).trim().toLowerCase();
      if (EXPANSION_TO_BACKDROP[expKey]) {
        return BACKDROP_BY_ID.get(EXPANSION_TO_BACKDROP[expKey]);
      }
    }

    // 5. Lighting mood fallback so even unknown models look art-directed
    const lightingMap = {
      frost: 'icecrown',
      fel: 'black-temple',
      ember: 'firelands',
      void: 'voidstorm',
      gold: 'hallowfall',
    };
    if (entry.lighting && lightingMap[entry.lighting]) {
      return BACKDROP_BY_ID.get(lightingMap[entry.lighting]);
    }
  }

  return BACKDROP_BY_ID.get('ulduar');
}
