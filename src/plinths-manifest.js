// Curated World of Warcraft 3D Plinth Catalog, Calibration & Smart Lore Matcher.
// Combines 29 real Blizzard WoW HD M2 pedestals/daises/platforms (hosted on Cloudflare R2)
// with 3 custom GLSL shader plinths (Celestial Starfield, Molten Crucible, Obsidian Mirror)
// plus 9 architectural finishes for the Simple circular turntable disc.

export const PLINTH_BASE_URL = 'https://models.wowcosmos.com/plinths';

export const PLINTH_MODES = [
  { id: 'none', label: 'None' },
  { id: 'simple', label: 'Simple' },
  { id: 'themed', label: 'Themed' },
];

export const SIMPLE_PLINTH_FINISHES = [
  {
    id: 'lighting',
    label: 'Match Lighting',
    swatch: 'conic-gradient(from 45deg, #efc98e, #7dd3fc, #4ade80, #fb923c, #c084fc, #efc98e)',
    topColor: 0x1a1c26,
    skirtColor: 0x11131b,
    rimColor: null, // synced dynamically to active lighting preset
    accentColor: null,
    roughness: 0.34,
    metalness: 0.42,
    rimRoughness: 0.28,
    rimMetalness: 0.78,
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    swatch: 'linear-gradient(135deg, #2d3142, #0f1118)',
    topColor: 0x171923,
    skirtColor: 0x0d0e15,
    rimColor: 0x5c637c,
    accentColor: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.48,
    rimRoughness: 0.24,
    rimMetalness: 0.82,
  },
  {
    id: 'alabaster',
    label: 'Alabaster',
    swatch: 'linear-gradient(135deg, #f3ede0, #c8bba2)',
    topColor: 0xddd4c2,
    skirtColor: 0xb7ac98,
    rimColor: 0xd4ae68,
    accentColor: 0xefc98e,
    roughness: 0.42,
    metalness: 0.12,
    rimRoughness: 0.3,
    rimMetalness: 0.76,
  },
  {
    id: 'gold',
    label: 'Azeroth Gold',
    swatch: 'linear-gradient(135deg, #f6d99c, #9a7030)',
    topColor: 0x241f18,
    skirtColor: 0x17130e,
    rimColor: 0xd9ad5b,
    accentColor: 0xefc98e,
    roughness: 0.36,
    metalness: 0.38,
    rimRoughness: 0.26,
    rimMetalness: 0.84,
  },
  {
    id: 'frost',
    label: 'Icecrown Frost',
    swatch: 'linear-gradient(135deg, #7dd3fc, #1e3a5f)',
    topColor: 0x152233,
    skirtColor: 0x0c1420,
    rimColor: 0x60a5fa,
    accentColor: 0x38bdf8,
    roughness: 0.28,
    metalness: 0.45,
    rimRoughness: 0.22,
    rimMetalness: 0.8,
  },
  {
    id: 'fel',
    label: 'Fel Emerald',
    swatch: 'linear-gradient(135deg, #4ade80, #133622)',
    topColor: 0x14241c,
    skirtColor: 0x0b1610,
    rimColor: 0x22c55e,
    accentColor: 0x4ade80,
    roughness: 0.34,
    metalness: 0.42,
    rimRoughness: 0.25,
    rimMetalness: 0.78,
  },
  {
    id: 'ember',
    label: 'Firelands Ember',
    swatch: 'linear-gradient(135deg, #fb923c, #5c1d0c)',
    topColor: 0x261712,
    skirtColor: 0x170d0a,
    rimColor: 0xea580c,
    accentColor: 0xfb923c,
    roughness: 0.38,
    metalness: 0.4,
    rimRoughness: 0.26,
    rimMetalness: 0.8,
  },
  {
    id: 'void',
    label: 'Void Amethyst',
    swatch: 'linear-gradient(135deg, #c084fc, #2e154e)',
    topColor: 0x1e162b,
    skirtColor: 0x120c1c,
    rimColor: 0xa855f7,
    accentColor: 0xc084fc,
    roughness: 0.3,
    metalness: 0.46,
    rimRoughness: 0.22,
    rimMetalness: 0.82,
  },
  {
    id: 'crimson',
    label: 'Crimson Ruby',
    swatch: 'linear-gradient(135deg, #f43f5e, #4c0d1b)',
    topColor: 0x241319,
    skirtColor: 0x150a0e,
    rimColor: 0xe11d48,
    accentColor: 0xfb7185,
    roughness: 0.32,
    metalness: 0.44,
    rimRoughness: 0.24,
    rimMetalness: 0.82,
  },
];

export const SIMPLE_FINISH_BY_ID = new Map(SIMPLE_PLINTH_FINISHES.map(f => [f.id, f]));

export const PLINTH_GROUPS = [
  { id: 'cosmic-titan', label: 'Cosmic & Titan' },
  { id: 'fel-void', label: 'Fel, Shadow & Void' },
  { id: 'death-shadowlands', label: 'Icecrown & Shadowlands' },
  { id: 'flame-dragon', label: 'Flame & Dragon' },
  { id: 'arcane-elven', label: 'Arcane, Light & Elven' },
  { id: 'empires-factions', label: 'Empires, Sea & Factions' },
];

function glbPlinth(spec) {
  return {
    kind: 'glb',
    url: `${PLINTH_BASE_URL}/${spec.id}.glb`,
    thumbUrl: `${PLINTH_BASE_URL}/thumbs/${spec.id}.webp`,
    ySquash: 1,
    scaleBias: 1.1,
    uplightIntensity: 1.05,
    ...spec,
  };
}

function shaderPlinth(spec) {
  return {
    kind: 'shader',
    url: null,
    thumbUrl: null,
    uplightIntensity: 1.15,
    ...spec,
  };
}

export const THEMED_PLINTHS = [
  // ── Cosmic & Titan ────────────────────────────────────────────────────────
  shaderPlinth({
    id: 'celestial-starfield',
    name: 'Celestial Starfield',
    group: 'cosmic-titan',
    accent: '#60a5fa',
    uplight: '#7dd3fc',
    previewGradient: 'radial-gradient(circle at 50% 44%, #38bdf8 0%, #1d3572 34%, #0c1229 70%, #050711 100%)',
  }),
  glbPlinth({
    id: 'titan-sanctuary',
    name: 'Titan Runic Dais',
    group: 'cosmic-titan',
    accent: '#efc98e',
    uplight: '#f6d48a',
    scaleBias: 1.02,
    cal: { cx: 0, cz: 0, standTopY: 0.9402, radius: 3.5947, height: 1.1975 },
  }),
  glbPlinth({
    id: 'titan-living-world',
    name: 'Titan Vault Pad',
    group: 'cosmic-titan',
    accent: '#60a5fa',
    uplight: '#60a5fa',
    scaleBias: 1.14,
    cal: { cx: 0, cz: 0, standTopY: 0.4561, radius: 3.0611, height: 0.5833 },
  }),
  glbPlinth({
    id: 'ulduar-arcane',
    name: 'Ulduar Teleporter',
    group: 'cosmic-titan',
    accent: '#38bdf8',
    uplight: '#38bdf8',
    scaleBias: 1.1,
    cal: { cx: 0, cz: 0, standTopY: 0.6227, radius: 2.1765, height: 0.7397 },
  }),
  glbPlinth({
    id: 'titan-stone-dais',
    name: 'Uldaman Pedestal',
    group: 'cosmic-titan',
    accent: '#d9a44e',
    uplight: '#e2b568',
    scaleBias: 1.06,
    ySquash: 0.72,
    cal: { cx: 0, cz: 0, standTopY: 6.7816, radius: 9.2537, height: 6.8003 },
  }),

  // ── Fel, Shadow & Void ────────────────────────────────────────────────────
  glbPlinth({
    id: 'legion-fel',
    name: 'Burning Legion Fel',
    group: 'fel-void',
    accent: '#4ade80',
    uplight: '#34d399',
    scaleBias: 1.04,
    uplightIntensity: 1.35,
    cal: { cx: 0, cz: 0, standTopY: 1.5109, radius: 5.2253, height: 1.8115 },
  }),
  glbPlinth({
    id: 'dreadscar-warlock',
    name: 'Dreadscar Rift',
    group: 'fel-void',
    accent: '#22c55e',
    uplight: '#4ade80',
    scaleBias: 1.04,
    uplightIntensity: 1.25,
    cal: { cx: 0, cz: 0, standTopY: 1.06, radius: 8.7262, height: 1.2109 },
  }),
  glbPlinth({
    id: 'karesh-void',
    name: "K'aresh Void Core",
    group: 'fel-void',
    accent: '#c084fc',
    uplight: '#c084fc',
    scaleBias: 1.14,
    uplightIntensity: 1.35,
    cal: { cx: 0, cz: 0, standTopY: 0.76, radius: 3.6727, height: 0.8985 },
  }),
  glbPlinth({
    id: 'nyalotha-black-empire',
    name: "Ny'alotha Obsidian",
    group: 'fel-void',
    accent: '#a855f7',
    uplight: '#9333ea',
    scaleBias: 1.12,
    ySquash: 0.62,
    cal: { cx: 0, cz: 0, standTopY: 11.15, radius: 16.3719, height: 13.0314 },
  }),
  glbPlinth({
    id: 'ethereal-arcane',
    name: 'Ethereal Nexus',
    group: 'fel-void',
    accent: '#d8b4fe',
    uplight: '#c084fc',
    scaleBias: 1.18,
    cal: { cx: 0, cz: 0, standTopY: 0.8391, radius: 3.419, height: 1.4302 },
  }),
  shaderPlinth({
    id: 'obsidian-mirror',
    name: 'Obsidian Mirror',
    group: 'fel-void',
    accent: '#94a3b8',
    uplight: '#cbd5e1',
    previewGradient: 'radial-gradient(circle at 42% 38%, #475569 0%, #1e2330 42%, #0c0e14 78%, #05060a 100%)',
  }),

  // ── Icecrown, Death & Shadowlands ─────────────────────────────────────────
  glbPlinth({
    id: 'icecrown-frost',
    name: 'Icecrown Runeforge',
    group: 'death-shadowlands',
    accent: '#38bdf8',
    uplight: '#38bdf8',
    scaleBias: 1.04,
    ySquash: 0.72,
    uplightIntensity: 1.35,
    cal: { cx: 0, cz: 0, standTopY: 1.1185, radius: 1.6742, height: 1.1866 },
  }),
  glbPlinth({
    id: 'maw-domination',
    name: 'Maw Domination',
    group: 'death-shadowlands',
    accent: '#7dd3fc',
    uplight: '#60a5fa',
    scaleBias: 1.02,
    uplightIntensity: 1.2,
    cal: { cx: 0, cz: 0, standTopY: 1.1851, radius: 21.9818, height: 1.6968 },
  }),
  glbPlinth({
    id: 'blood-sanctuary',
    name: 'Crimson Blood Forge',
    group: 'death-shadowlands',
    accent: '#f43f5e',
    uplight: '#fb7185',
    scaleBias: 1.04,
    ySquash: 0.72,
    uplightIntensity: 1.3,
    cal: { cx: 0, cz: 0, standTopY: 1.1185, radius: 1.6742, height: 1.1866 },
  }),
  glbPlinth({
    id: 'plague-unholy',
    name: 'Plague Runeforge',
    group: 'death-shadowlands',
    accent: '#84cc16',
    uplight: '#a3e635',
    scaleBias: 1.04,
    ySquash: 0.72,
    uplightIntensity: 1.3,
    cal: { cx: 0, cz: 0, standTopY: 1.1185, radius: 1.6742, height: 1.1866 },
  }),
  glbPlinth({
    id: 'revendreth-venthyr',
    name: 'Revendreth Gothic',
    group: 'death-shadowlands',
    accent: '#e11d48',
    uplight: '#f43f5e',
    scaleBias: 1.04,
    ySquash: 0.75,
    cal: { cx: 0, cz: 0, standTopY: 1.6572, radius: 5.5232, height: 3.5428 },
  }),
  glbPlinth({
    id: 'bastion-kyrian',
    name: 'Bastion Alabaster',
    group: 'death-shadowlands',
    accent: '#bae6fd',
    uplight: '#e0f2fe',
    scaleBias: 1.1,
    cal: { cx: 0, cz: 0, standTopY: 0.4332, radius: 3.9798, height: 0.4766 },
  }),
  glbPlinth({
    id: 'maldraxxus-necro',
    name: 'Maldraxxus Bone',
    group: 'death-shadowlands',
    accent: '#4ade80',
    uplight: '#86efac',
    scaleBias: 1.12,
    cal: { cx: 0, cz: 0, standTopY: 1.655, radius: 5.3785, height: 1.8808 },
  }),

  // ── Flame & Dragon ────────────────────────────────────────────────────────
  shaderPlinth({
    id: 'molten-crucible',
    name: 'Molten Crucible',
    group: 'flame-dragon',
    accent: '#f97316',
    uplight: '#fb923c',
    uplightIntensity: 1.45,
    previewGradient: 'radial-gradient(circle at 50% 48%, #fde047 0%, #f97316 34%, #9a1b0c 62%, #1c1210 86%)',
  }),
  glbPlinth({
    id: 'dragon-valdrakken',
    name: 'Valdrakken Aspect',
    group: 'flame-dragon',
    accent: '#fbbf24',
    uplight: '#fde68a',
    scaleBias: 1.1,
    ySquash: 0.45,
    cal: { cx: 0, cz: 0, standTopY: 0.6637, radius: 0.4294, height: 0.6637 },
  }),
  glbPlinth({
    id: 'dragon-obsidian',
    name: 'Obsidian Citadel',
    group: 'flame-dragon',
    accent: '#f97316',
    uplight: '#fb923c',
    scaleBias: 1.12,
    ySquash: 0.48,
    cal: { cx: 0, cz: 0, standTopY: 0.9045, radius: 0.6861, height: 0.9807 },
  }),

  // ── Arcane, Light & Elven ─────────────────────────────────────────────────
  glbPlinth({
    id: 'suramar-nightborne',
    name: 'Suramar Arcane',
    group: 'arcane-elven',
    accent: '#818cf8',
    uplight: '#93c5fd',
    scaleBias: 0.96,
    yawOffset: Math.PI / 3,
    uplightIntensity: 1.25,
    cal: { cx: 0, cz: 0, standTopY: 0.413, radius: 3.59, height: 3.2455 },
  }),
  glbPlinth({
    id: 'nighthold-celestial',
    name: 'Nighthold Spire',
    group: 'arcane-elven',
    accent: '#67e8f9',
    uplight: '#a5f3fc',
    scaleBias: 0.96,
    yawOffset: Math.PI / 3,
    uplightIntensity: 1.2,
    cal: { cx: 0, cz: 0, standTopY: 0.4292, radius: 3.5581, height: 2.8939 },
  }),
  glbPlinth({
    id: 'arathi-sacred-flame',
    name: 'Sacred Flame Dais',
    group: 'arcane-elven',
    accent: '#f59e0b',
    uplight: '#fcd34d',
    scaleBias: 1.08,
    cal: { cx: 0, cz: 0, standTopY: 1.1, radius: 4.1259, height: 1.3173 },
  }),
  glbPlinth({
    id: 'draenei-exodar',
    name: 'Draenei Mosaic',
    group: 'arcane-elven',
    accent: '#a78bfa',
    uplight: '#c4b5fd',
    scaleBias: 1.1,
    cal: { cx: 0, cz: 0, standTopY: 0.8455, radius: 33.9108, height: 2.2573 },
  }),
  glbPlinth({
    id: 'ardenweald-dream',
    name: 'Ardenweald Dream',
    group: 'arcane-elven',
    accent: '#2dd4bf',
    uplight: '#5eead4',
    scaleBias: 1.14,
    cal: { cx: 0, cz: 0, standTopY: 1.9992, radius: 6.4947, height: 2.5327 },
  }),

  // ── Empires, Sea & Factions ───────────────────────────────────────────────
  glbPlinth({
    id: 'nazjatar-naga',
    name: 'Nazjatar Abyssal',
    group: 'empires-factions',
    accent: '#22d3ee',
    uplight: '#38bdf8',
    scaleBias: 1.16,
    ySquash: 0.72,
    cal: { cx: 0, cz: 0, standTopY: 0.2205, radius: 0.4679, height: 0.2981 },
  }),
  glbPlinth({
    id: 'zandalari-sun',
    name: 'Zandalari Sun Disc',
    group: 'empires-factions',
    accent: '#eab308',
    uplight: '#facc15',
    scaleBias: 1.1,
    cal: { cx: 0, cz: 0, standTopY: 1.0301, radius: 12.2533, height: 1.2725 },
  }),
  glbPlinth({
    id: 'pandaria-mogu',
    name: 'Pandaria Jade Disc',
    group: 'empires-factions',
    accent: '#14b8a6',
    uplight: '#2dd4bf',
    scaleBias: 1.1,
    cal: { cx: 0, cz: 0, standTopY: 0.275, radius: 3.797, height: 0.275 },
  }),
  glbPlinth({
    id: 'earthen-khaz-algar',
    name: 'Khaz Algar Crystal',
    group: 'empires-factions',
    accent: '#38bdf8',
    uplight: '#7dd3fc',
    scaleBias: 1.04,
    ySquash: 0.6,
    uplightIntensity: 1.25,
    cal: { cx: 0, cz: 0, standTopY: 3.3271, radius: 17.2744, height: 24.2526 },
  }),
  glbPlinth({
    id: 'alliance-bastion',
    name: 'Alliance Bastion',
    group: 'empires-factions',
    accent: '#3b82f6',
    uplight: '#60a5fa',
    scaleBias: 1.06,
    cal: { cx: 0, cz: 0, standTopY: 0.393, radius: 2.2048, height: 0.4784 },
  }),
  glbPlinth({
    id: 'horde-citadel',
    name: 'Horde War Citadel',
    group: 'empires-factions',
    accent: '#ef4444',
    uplight: '#f87171',
    scaleBias: 1.04,
    yawOffset: -0.42,
    cal: { cx: 0, cz: 0, standTopY: 0.32, radius: 2.5941, height: 1.2492 },
  }),
];

export const THEMED_PLINTH_BY_ID = new Map(THEMED_PLINTHS.map(p => [p.id, p]));

export function getThemedPlinth(id) {
  return THEMED_PLINTH_BY_ID.get(id) || THEMED_PLINTH_BY_ID.get('titan-sanctuary');
}

// ---------------------------------------------------------------------------
// 3-Tier Canonical Lore Plinth Matcher
// ---------------------------------------------------------------------------

// Tier 1A: Curated Showcase Hero, Starship & Monument Slugs
const SHOWCASE_PLINTH_MAP = {
  // Floating starships & monuments default to `none` (still user-overrideable to celestial-starfield / draenei-exodar / etc.)
  'the-vindicaar': { mode: 'none', plinthId: 'celestial-starfield' },
  'the-xenedar': { mode: 'none', plinthId: 'celestial-starfield' },
  'the-exodar': { mode: 'none', plinthId: 'draenei-exodar' },
  'the-genedar': { mode: 'none', plinthId: 'draenei-exodar' },
  'tempest-keep': { mode: 'none', plinthId: 'ethereal-arcane' },
  'the-fel-hammer': { mode: 'none', plinthId: 'legion-fel' },
  'dalaran': { mode: 'none', plinthId: 'suramar-nightborne' },
  'dark-portal': { mode: 'none', plinthId: 'legion-fel' },

  // Iconic Heroes & Era Forms
  'illidan-stormrage': 'legion-fel',
  'illidan-tbc': 'legion-fel',
  'illidan-legion': 'legion-fel',
  'illidan-kaldorei': 'ardenweald-dream',

  'arthas-menethil': 'icecrown-frost',
  'arthas-lich-king': 'icecrown-frost',
  'arthas-death-knight': 'icecrown-frost',
  'arthas-paladin': 'arathi-sacred-flame',

  'sylvanas-windrunner': 'maw-domination',
  'sylvanas-mawsworn': 'maw-domination',
  'sylvanas-banshee-queen': 'plague-unholy',
  'sylvanas-warchief': 'horde-citadel',
  'sylvanas-ranger-general': 'nighthold-celestial',
  'sylvanas-restored': 'bastion-kyrian',

  'anduin-wrynn': 'maw-domination',
  'anduin-domination': 'maw-domination',
  'anduin-high-king': 'arathi-sacred-flame',
  'anduin-boy-king': 'alliance-bastion',
  'anduin-tww': 'arathi-sacred-flame',

  'xalatath': 'karesh-void',
  'xalatath-harbinger': 'karesh-void',
  'xalatath-blade': 'nyalotha-black-empire',

  'deathwing-earth-warder': 'molten-crucible',
  'deathwing-cataclysm': 'molten-crucible',
  'deathwing-madness': 'molten-crucible',
  'deathwing-neltharion': 'dragon-obsidian',

  'alexstrasza': 'dragon-valdrakken',
  'alexstrasza-dragon': 'dragon-valdrakken',

  'queen-azshara': 'nazjatar-naga',
  'azshara-naga': 'nazjatar-naga',
  'azshara-highborne': 'nighthold-celestial',

  'kaelthas-sunstrider': 'nighthold-celestial',
  'kaelthas-tempest-keep': 'nighthold-celestial',
  'kaelthas-fel': 'legion-fel',
  'kaelthas-revendreth': 'revendreth-venthyr',

  'guldan': 'dreadscar-warlock',
  'jaina-proudmoore': 'suramar-nightborne',
  'jaina-lord-admiral': 'alliance-bastion',
  'jaina-archmage': 'suramar-nightborne',
  'jaina-young': 'suramar-nightborne',
  'khadgar': 'suramar-nightborne',
  'khadgar-archmage': 'suramar-nightborne',
  'medivh': 'suramar-nightborne',
  'medivh-classic': 'suramar-nightborne',
  'medivh-legion': 'suramar-nightborne',
  'medivh-raven': 'suramar-nightborne',

  'thrall': 'horde-citadel',
  'thrall-modern': 'horde-citadel',
  'thrall-warchief': 'horde-citadel',
  'thrall-world-shaman': 'earthen-khaz-algar',
  'garrosh-hellscream': 'horde-citadel',
  'varian': 'alliance-bastion',

  'magni-bronzebeard': 'earthen-khaz-algar',
  'magni-diamond': 'earthen-khaz-algar',
  'magni-king': 'earthen-khaz-algar',
  'muradin': 'earthen-khaz-algar',
  'brann': 'earthen-khaz-algar',

  'malfurion': 'ardenweald-dream',
  'tyrande': 'ardenweald-dream',

  // Titan Pantheon & Sargeras
  'amanthul': 'celestial-starfield',
  'eonar': 'ardenweald-dream',
  'norgannon': 'celestial-starfield',
  'khazgoroth': 'molten-crucible',
  'golganneth': 'celestial-starfield',
  'aggramar': 'celestial-starfield',
  'sargeras': 'legion-fel',
};

// Tier 1B: Iconic Boss ID Overrides (when a boss's signature aesthetic differs from its dungeon/raid default)
const BOSS_ID_PLINTH_MAP = {
  // Celestial / Cosmic bosses
  1650: 'celestial-starfield', // Algalon the Observer
  726: 'celestial-starfield',  // Elegon
  1863: 'celestial-starfield', // Star Augur Etraeus
  2031: 'celestial-starfield', // Argus the Unmaker
  2457: 'celestial-starfield', // Rygelon
  2691: 'celestial-starfield', // Dimensius

  // Icecrown Citadel wing-accurate overrides
  1629: 'plague-unholy',       // Festergut
  1630: 'plague-unholy',       // Rotface
  1631: 'plague-unholy',       // Professor Putricide
  1632: 'blood-sanctuary',     // Blood Prince Council
  1633: 'blood-sanctuary',     // Blood-Queen Lana'thel
  1636: 'icecrown-frost',      // The Lich King

  // Flame / Molten / Dragon bosses
  1528: 'molten-crucible',     // Ragnaros (MC)
  198: 'molten-crucible',      // Ragnaros (Firelands)
  2519: 'molten-crucible',     // Fyrakk the Blazing
  2563: 'molten-crucible',     // Smolderon
  318: 'molten-crucible',      // Spine of Deathwing
  333: 'molten-crucible',      // Madness of Deathwing
  1536: 'dragon-obsidian',     // Nefarian
  1651: 'dragon-obsidian',     // Onyxia
  174: 'dragon-obsidian',      // Nefarian's End
  2523: 'dragon-obsidian',     // Echo of Neltharion

  // Old God / Void bosses
  1551: 'nyalotha-black-empire', // C'Thun
  1649: 'nyalotha-black-empire', // Yogg-Saron
  2375: 'nyalotha-black-empire', // N'Zoth the Corruptor
  2366: 'nyalotha-black-empire', // Carapace of N'Zoth

  // Fel / Demon bosses
  1590: 'legion-fel',          // Illidan Stormrage
  1596: 'legion-fel',          // Kil'jaeden
  1898: 'legion-fel',          // Kil'jaeden (ToS)
  1737: 'dreadscar-warlock',   // Gul'dan
  1799: 'legion-fel',          // Archimonde (HFC)
  1581: 'legion-fel',          // Archimonde (Hyjal)
};

// Tier 2: Comprehensive Instance-ID -> Canonical Plinth Mapping (all 213 WoW Raids & Dungeons)
const INSTANCE_PLINTH_MAP = {
  // Classic
  'molten-core': 'molten-crucible',
  'blackrock-depths': 'molten-crucible',
  'blackrock-depths-raid': 'molten-crucible',
  'ragefire-chasm': 'molten-crucible',
  'blackwing-lair': 'dragon-obsidian',
  'lower-blackrock-spire': 'dragon-obsidian',
  'onyxias-lair-classic': 'dragon-obsidian',
  'ruins-of-ahnqiraj': 'nyalotha-black-empire',
  'temple-of-ahnqiraj': 'nyalotha-black-empire',
  'naxxramas-classic': 'icecrown-frost',
  'scholomance': 'plague-unholy',
  'stratholme-main-gate': 'plague-unholy',
  'stratholme-service-entrance': 'plague-unholy',
  'razorfen-downs': 'plague-unholy',
  'zulgurub-classic': 'zandalari-sun',
  'zulfarrak': 'zandalari-sun',
  'the-temple-of-atalhakkar': 'zandalari-sun',
  'uldaman': 'titan-stone-dais',
  'blackfathom-deeps': 'nazjatar-naga',
  'maraudon': 'ardenweald-dream',
  'wailing-caverns': 'ardenweald-dream',
  'razorfen-kraul': 'ardenweald-dream',
  'dire-maul-capital-gardens': 'suramar-nightborne',
  'dire-maul-warpwood-quarter': 'ardenweald-dream',
  'dire-maul-gordok-commons': 'horde-citadel',
  'scarlet-halls': 'arathi-sacred-flame',
  'scarlet-monastery': 'arathi-sacred-flame',
  'deadmines': 'alliance-bastion',
  'the-stockade': 'alliance-bastion',
  'shadowfang-keep': 'revendreth-venthyr',
  'gnomeregan': 'ulduar-arcane',

  // Burning Crusade
  'black-temple': 'legion-fel',
  'magtheridons-lair': 'legion-fel',
  'battle-for-mount-hyjal': 'legion-fel',
  'hellfire-ramparts': 'horde-citadel',
  'the-blood-furnace': 'dreadscar-warlock',
  'the-shattered-halls': 'horde-citadel',
  'sunwell-plateau': 'nighthold-celestial',
  'magisters-terrace': 'nighthold-celestial',
  'the-eye': 'ethereal-arcane',
  'the-mechanar': 'ethereal-arcane',
  'the-botanica': 'ardenweald-dream',
  'the-arcatraz': 'ethereal-arcane',
  'mana-tombs': 'ethereal-arcane',
  'auchenai-crypts': 'draenei-exodar',
  'sethekk-halls': 'draenei-exodar',
  'shadow-labyrinth': 'dreadscar-warlock',
  'serpentshrine-cavern': 'nazjatar-naga',
  'the-slave-pens': 'nazjatar-naga',
  'the-underbog': 'nazjatar-naga',
  'the-steamvault': 'nazjatar-naga',
  'karazhan': 'suramar-nightborne',
  'gruuls-lair': 'dragon-obsidian',
  'zulaman-tbc': 'zandalari-sun',
  'old-hillsbrad-foothills': 'alliance-bastion',
  'black-morass': 'titan-sanctuary',

  // Wrath of the Lich King
  'icecrown-citadel': 'icecrown-frost',
  'the-forge-of-souls': 'icecrown-frost',
  'pit-of-saron': 'icecrown-frost',
  'halls-of-reflection': 'icecrown-frost',
  'naxxramas': 'icecrown-frost',
  'culling-of-stratholme': 'plague-unholy',
  'utgarde-keep': 'icecrown-frost',
  'utgarde-pinnacle': 'icecrown-frost',
  'ulduar': 'ulduar-arcane',
  'halls-of-stone': 'titan-stone-dais',
  'halls-of-lightning': 'ulduar-arcane',
  'vault-of-archavon': 'titan-stone-dais',
  'the-nexus': 'suramar-nightborne',
  'the-oculus': 'suramar-nightborne',
  'the-eye-of-eternity': 'celestial-starfield',
  'the-violet-hold': 'suramar-nightborne',
  'azjol-nerub': 'nyalotha-black-empire',
  'ahnkahet-the-old-kingdom': 'nyalotha-black-empire',
  'draktharon-keep': 'zandalari-sun',
  'gundrak': 'zandalari-sun',
  'the-obsidian-sanctum': 'dragon-obsidian',
  'the-ruby-sanctum': 'dragon-valdrakken',
  'onyxias-lair': 'dragon-obsidian',
  'trial-of-the-champion': 'arathi-sacred-flame',
  'trial-of-the-crusader': 'arathi-sacred-flame',

  // Cataclysm
  'firelands': 'molten-crucible',
  'blackrock-caverns': 'molten-crucible',
  'blackwing-descent': 'dragon-obsidian',
  'grim-batol': 'dragon-obsidian',
  'dragon-soul': 'dragon-obsidian',
  'the-bastion-of-twilight': 'nyalotha-black-empire',
  'hour-of-twilight': 'nyalotha-black-empire',
  'end-time': 'celestial-starfield',
  'well-of-eternity': 'nighthold-celestial',
  'halls-of-origination': 'titan-sanctuary',
  'lost-city-of-the-tolvir': 'titan-sanctuary',
  'vortex-pinnacle': 'bastion-kyrian',
  'throne-of-the-four-winds': 'bastion-kyrian',
  'the-stonecore': 'earthen-khaz-algar',
  'throne-of-the-tides': 'nazjatar-naga',
  'zulaman-dungeon': 'zandalari-sun',
  'zulgurub': 'zandalari-sun',
  'baradin-hold': 'dreadscar-warlock',
  'deadmines-dungeon': 'alliance-bastion',
  'shadowfang-keep-dungeon': 'revendreth-venthyr',

  // Mists of Pandaria
  'throne-of-thunder': 'pandaria-mogu',
  'mogushan-vaults': 'pandaria-mogu',
  'mogushan-palace': 'pandaria-mogu',
  'temple-of-the-jade-serpent': 'pandaria-mogu',
  'terrace-of-endless-spring': 'pandaria-mogu',
  'shado-pan-monastery': 'pandaria-mogu',
  'stormstout-brewery': 'pandaria-mogu',
  'gate-of-the-setting-sun': 'pandaria-mogu',
  'siege-of-niuzao-temple': 'pandaria-mogu',
  'heart-of-fear': 'nyalotha-black-empire',
  'siege-of-orgrimmar': 'horde-citadel',
  'scarlet-halls-dungeon': 'arathi-sacred-flame',
  'scarlet-monastery-dungeon': 'arathi-sacred-flame',
  'scholomance-dungeon': 'plague-unholy',

  // Warlords of Draenor
  'hellfire-citadel': 'legion-fel',
  'blackrock-foundry': 'molten-crucible',
  'bloodmaul-slag-mines': 'molten-crucible',
  'upper-blackrock-spire': 'dragon-obsidian',
  'iron-docks': 'horde-citadel',
  'grimrail-depot': 'horde-citadel',
  'highmaul': 'titan-stone-dais',
  'auchindoun': 'draenei-exodar',
  'shadowmoon-burial-grounds': 'karesh-void',
  'skyreach': 'arathi-sacred-flame',
  'the-everbloom': 'ardenweald-dream',

  // Legion
  'antorus': 'legion-fel',
  'tomb-of-sargeras': 'legion-fel',
  'cathedral-of-eternal-night': 'legion-fel',
  'vault-of-the-wardens': 'legion-fel',
  'the-nighthold': 'nighthold-celestial',
  'court-of-stars': 'suramar-nightborne',
  'the-arcway': 'suramar-nightborne',
  'assault-on-violet-hold': 'suramar-nightborne',
  'return-to-karazhan': 'suramar-nightborne',
  'seat-of-the-triumvirate': 'karesh-void',
  'the-emerald-nightmare': 'blood-sanctuary',
  'darkheart-thicket': 'ardenweald-dream',
  'halls-of-valor': 'arathi-sacred-flame',
  'trial-of-valor': 'arathi-sacred-flame',
  'maw-of-souls': 'maw-domination',
  'black-rook-hold': 'revendreth-venthyr',
  'eye-of-azshara-dungeon': 'nazjatar-naga',
  'neltharions-lair': 'earthen-khaz-algar',

  // Battle for Azeroth
  'uldir': 'titan-sanctuary',
  'battle-of-dazaralor': 'zandalari-sun',
  'ataldazar': 'zandalari-sun',
  'kings-rest': 'zandalari-sun',
  'temple-of-sethraliss': 'zandalari-sun',
  'the-underrot': 'blood-sanctuary',
  'the-eternal-palace': 'nazjatar-naga',
  'shrine-of-the-storm': 'nazjatar-naga',
  'crucible-of-storms': 'nyalotha-black-empire',
  'nyalotha-the-waking-city': 'nyalotha-black-empire',
  'siege-of-boralus': 'alliance-bastion',
  'freehold': 'alliance-bastion',
  'tol-dagor': 'alliance-bastion',
  'waycrest-manor': 'revendreth-venthyr',
  'operation-mechagon': 'ulduar-arcane',
  'the-motherlode-dungeon': 'horde-citadel',

  // Shadowlands
  'castle-nathria': 'revendreth-venthyr',
  'halls-of-atonement': 'revendreth-venthyr',
  'sanguine-depths': 'blood-sanctuary',
  'sanctum-of-domination': 'maw-domination',
  'sepulcher-of-the-first-ones': 'bastion-kyrian',
  'spires-of-ascension': 'bastion-kyrian',
  'the-necrotic-wake': 'maldraxxus-necro',
  'theater-of-pain': 'maldraxxus-necro',
  'plaguefall': 'plague-unholy',
  'mists-of-tirna-scithe': 'ardenweald-dream',
  'de-other-side': 'zandalari-sun',
  'tazavesh-the-veiled-market': 'ethereal-arcane',

  // Dragonflight
  'vault-of-the-incarnates': 'dragon-valdrakken',
  'ruby-life-pools': 'dragon-valdrakken',
  'algethar-academy': 'dragon-valdrakken',
  'the-nokhud-offensive': 'dragon-valdrakken',
  'the-azure-vault': 'suramar-nightborne',
  'halls-of-infusion': 'titan-sanctuary',
  'uldaman-legacy-of-tyr': 'titan-stone-dais',
  'dawn-of-the-infinite': 'celestial-starfield',
  'neltharus': 'molten-crucible',
  'aberrus-the-shadowed-crucible': 'dragon-obsidian',
  'amirdrassil-the-dreams-hope': 'ardenweald-dream',
  'brackenhide-hollow': 'plague-unholy',

  // The War Within
  'nerub-ar-palace': 'nyalotha-black-empire',
  'ara-kara-city-of-echoes': 'nyalotha-black-empire',
  'city-of-threads': 'nyalotha-black-empire',
  'priory-of-the-sacred-flame': 'arathi-sacred-flame',
  'the-dawnbreaker': 'arathi-sacred-flame',
  'the-stonevault': 'earthen-khaz-algar',
  'the-rookery': 'earthen-khaz-algar',
  'darkflame-cleft': 'molten-crucible',
  'cinderbrew-meadery': 'arathi-sacred-flame',
  'liberation-of-undermine': 'horde-citadel',
  'operation-floodgate': 'earthen-khaz-algar',
  'manaforge-omega': 'karesh-void',
  'eco-dome-aldani': 'ethereal-arcane',

  // Midnight
  'the-voidspire': 'karesh-void',
  'voidscar-arena': 'karesh-void',
  'nexus-point-xenas': 'karesh-void',
  'the-unbinding-of-kithix': 'nyalotha-black-empire',
  'march-on-queldanas': 'nighthold-celestial',
  'magisters-terrace-dungeon': 'nighthold-celestial',
  'windrunner-spire': 'nighthold-celestial',
  'murder-row': 'nighthold-celestial',
  'the-blinding-vale': 'arathi-sacred-flame',
  'the-dreamrift': 'ardenweald-dream',
  'sporefall': 'ardenweald-dream',
  'den-of-nalorakk': 'zandalari-sun',
  'maisara-caverns': 'zandalari-sun',
  'altar-of-fangs': 'zandalari-sun',
  'the-tidebound-grotto': 'nazjatar-naga',
  'the-venomous-abyss': 'nazjatar-naga',
};

const EXPANSION_FALLBACK_PLINTH = {
  classic: 'titan-stone-dais',
  'burning-crusade': 'legion-fel',
  wrath: 'icecrown-frost',
  cataclysm: 'molten-crucible',
  mists: 'pandaria-mogu',
  'mists-of-pandaria': 'pandaria-mogu',
  warlords: 'horde-citadel',
  'warlords-of-draenor': 'horde-citadel',
  legion: 'legion-fel',
  'battle-for-azeroth': 'zandalari-sun',
  bfa: 'zandalari-sun',
  shadowlands: 'maw-domination',
  dragonflight: 'dragon-valdrakken',
  'the-war-within': 'earthen-khaz-algar',
  midnight: 'karesh-void',
};

const LIGHTING_FALLBACK_PLINTH = {
  gold: 'titan-sanctuary',
  celestial: 'celestial-starfield',
  frost: 'icecrown-frost',
  fel: 'legion-fel',
  ember: 'molten-crucible',
  void: 'karesh-void',
};

/**
 * Resolve the canonical default plinth configuration (`{ mode, plinthId }`)
 * for any WoWCosmos 3D showcase model or raid/dungeon boss entry.
 *
 * Floating starships & monuments default to `mode: 'none'` (while still keeping
 * a recommended `plinthId` if the user manually enables Themed mode).
 */
export function resolveDefaultPlinth(entry = null, meta = {}) {
  const category = String(entry?.category || meta?.category || '').toLowerCase();
  const slug = String(entry?.slug || meta?.slug || '').toLowerCase();
  const bossId = entry?.id ?? entry?.bossId ?? meta?.bossId ?? null;
  const instanceId = String(entry?.instanceId || meta?.instanceId || '').toLowerCase();
  const expansion = String(entry?.expansion || meta?.expansion || '').toLowerCase();
  const lighting = String(entry?.lighting || meta?.lighting || '').toLowerCase();

  // Floating starships & monuments default cleanly to None
  if (category === 'starship' || category === 'monument') {
    const mapped = SHOWCASE_PLINTH_MAP[slug];
    const plinthId = typeof mapped === 'object' ? mapped.plinthId : (mapped || 'celestial-starfield');
    return { mode: 'none', plinthId };
  }

  // Tier 1A: Exact showcase slug match
  if (slug && SHOWCASE_PLINTH_MAP[slug]) {
    const mapped = SHOWCASE_PLINTH_MAP[slug];
    if (typeof mapped === 'object') return { mode: mapped.mode || 'themed', plinthId: mapped.plinthId };
    return { mode: 'themed', plinthId: mapped };
  }

  // Tier 1B: Exact iconic boss ID match
  if (bossId != null && BOSS_ID_PLINTH_MAP[Number(bossId)]) {
    return { mode: 'themed', plinthId: BOSS_ID_PLINTH_MAP[Number(bossId)] };
  }

  // Tier 2: Raid / Dungeon instance architectural match
  if (instanceId && INSTANCE_PLINTH_MAP[instanceId]) {
    return { mode: 'themed', plinthId: INSTANCE_PLINTH_MAP[instanceId] };
  }

  // Tier 3: Lighting or Expansion fallback
  if (lighting && LIGHTING_FALLBACK_PLINTH[lighting]) {
    return { mode: 'themed', plinthId: LIGHTING_FALLBACK_PLINTH[lighting] };
  }
  if (expansion && EXPANSION_FALLBACK_PLINTH[expansion]) {
    return { mode: 'themed', plinthId: EXPANSION_FALLBACK_PLINTH[expansion] };
  }

  return { mode: 'themed', plinthId: 'titan-sanctuary' };
}
