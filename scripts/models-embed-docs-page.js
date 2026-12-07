import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import {
  alternateLinksHtml,
  DEFAULT_LOCALE,
  localizePath,
  ogLocaleMetaHtml,
  tr,
} from '../src/i18n.js';
import {
  atlasRootPath,
  modelsEmbedDocsPath,
  modelsEmbedPath,
  modelsPath,
} from '../src/library-paths.js';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { formatTemplate } from './catalogue-page.js';
import { renderSiteHeader } from './site-nav.js';
import { SOCIAL_CARD_HEIGHT, SOCIAL_CARD_WIDTH } from './render-social-card.js';

export const modelsEmbedDocsSocialImagePath = '/social/models-embed-docs.png';
const productionOrigin = 'https://wowcosmos.com';

const chamberBackdropsMod = await import('../src/chamber-backdrops.js').catch(() => null);

const DEFAULT_CHAMBER_GROUPS = [
  { id: 'studio', label: 'Studio Modes' },
  { id: 'classic', label: 'Warcraft Chambers' },
];

const DEFAULT_CHAMBERS = [
  { id: 'obsidian', label: 'Obsidian Void', shortLabel: 'Obsidian', group: 'studio' },
  { id: 'slate', label: 'Stormwind Slate', shortLabel: 'Slate', group: 'studio' },
  { id: 'parchment', label: 'Chronicle Parchment', shortLabel: 'Parchment', group: 'studio' },
  { id: 'transparent', label: 'Transparent Alpha', shortLabel: 'Transparent', group: 'studio' },
  { id: 'icecrown', label: 'Icecrown Citadel', shortLabel: 'Icecrown', group: 'classic' },
  { id: 'black-temple', label: 'Black Temple', shortLabel: 'Black Temple', group: 'classic' },
  { id: 'firelands', label: 'Firelands', shortLabel: 'Firelands', group: 'classic' },
  { id: 'ulduar', label: 'Ulduar Planetarium', shortLabel: 'Ulduar', group: 'classic' },
  { id: 'karazhan', label: 'Karazhan Spire', shortLabel: 'Karazhan', group: 'classic' },
  { id: 'nyalotha', label: "Ny'alotha", shortLabel: "Ny'alotha", group: 'classic' },
  { id: 'hallowfall', label: 'Hallowfall Crystal', shortLabel: 'Hallowfall', group: 'classic' },
];

const CHAMBER_GROUPS = chamberBackdropsMod?.CHAMBER_BACKDROP_GROUPS || DEFAULT_CHAMBER_GROUPS;
const CHAMBER_LIST = chamberBackdropsMod?.CHAMBER_BACKDROPS || DEFAULT_CHAMBERS;

const QUICK_BG_PILLS = [
  { id: 'obsidian', label: 'Obsidian' },
  { id: 'auto', label: 'Auto (Location)' },
  { id: 'icecrown', label: 'Icecrown' },
  { id: 'black-temple', label: 'Black Temple' },
  { id: 'firelands', label: 'Firelands' },
  { id: 'ulduar', label: 'Ulduar' },
  { id: 'karazhan', label: 'Karazhan' },
  { id: 'nyalotha', label: "Ny'alotha" },
  { id: 'hallowfall', label: 'Hallowfall' },
  { id: 'slate', label: 'Slate' },
  { id: 'parchment', label: 'Parchment' },
  { id: 'transparent', label: 'Transparent' },
  { id: 'custom', label: 'Custom Hex' },
];

const totalUnique3DModels = new Set([
  ...Object.values(boss3DManifest).map(entry => entry.file),
  ...Object.values(showcase3DManifest).map(entry => entry.file),
]).size;

export const FEATURED_PLAYGROUND_MODELS = [
  { param: 'arthas-menethil', label: 'Lich King', lighting: 'frost', anim: 'Ready' },
  { param: 'arthas-death-knight', label: 'Death Knight Arthas', lighting: 'frost', anim: 'Ready' },
  { param: 'boss-1636', label: 'Lich King (Raid Boss)', lighting: 'frost', anim: 'Ready' },
  { param: 'sylvanas-banshee-queen', label: 'Sylvanas', lighting: 'void', anim: 'Ready' },
  { param: 'illidan-stormrage', label: 'Illidan Stormrage', lighting: 'fel', anim: 'Ready' },
  { param: 'boss-198', label: 'Ragnaros', lighting: 'ember', anim: 'Ready' },
  { param: 'frostmourne', label: 'Frostmourne', lighting: 'frost', anim: 'Ready' },
  { param: 'invincible', label: 'Invincible', lighting: 'frost', anim: 'Ready' },
  { param: 'anduin-high-king', label: 'High King Anduin', lighting: 'gold', anim: 'Ready' },
  { param: 'queen-azshara', label: 'Queen Azshara', lighting: 'void', anim: 'Ready' },
  { param: 'the-vindicaar', label: 'The Vindicaar', lighting: 'celestial', anim: 'Ready' },
  { param: 'the-exodar', label: 'The Exodar', lighting: 'void', anim: 'Ready' },
  { param: 'dalaran', label: 'Dalaran', lighting: 'void', anim: 'Ready' },
];

const CAMERA_SHOT_OPTIONS = [
  { key: 'full', label: 'Full Body' },
  { key: 'hero', label: 'Hero 3/4' },
  { key: 'portrait', label: 'Portrait' },
  { key: 'closeup', label: 'Face Close-Up' },
  { key: 'distant', label: 'Distant' },
  { key: 'low', label: 'Low Angle' },
  { key: 'side', label: 'Side' },
  { key: 'back', label: 'Back' },
];

const LIGHTING_OPTIONS = [
  { key: 'neutral', label: 'Off (Neutral)', color: '#e2e8f0' },
  { key: 'gold', label: 'Azeroth Gold', color: '#efc98e' },
  { key: 'celestial', label: 'Celestial Starlight', color: '#93c5fd' },
  { key: 'frost', label: 'Icecrown Frost', color: '#7dd3fc' },
  { key: 'fel', label: 'Fel Emerald', color: '#4ade80' },
  { key: 'ember', label: 'Firelands Ember', color: '#fb923c' },
  { key: 'void', label: 'Void Amethyst', color: '#c084fc' },
];

export const LIVE_EMBED_EXAMPLES = [
  {
    id: 'full-boss-showcase',
    number: 1,
    badge: 'Full Controls',
    title: 'Full Interactive Boss Showcase',
    subtitle: 'The Lich King in Icecrown Citadel',
    description: 'All controls enabled, authentic Icecrown Citadel chamber backdrop, live turntable spin, M2 frost particles, and full clip/lighting inspectability.',
    query: 'model=boss-1636&bg=icecrown&controls=1&title=1&turntable=1&particles=1',
    chips: ['model=boss-1636', 'bg=icecrown', 'controls=1', 'title=1', 'turntable=1', 'particles=1'],
    config: {
      model: 'boss-1636',
      label: 'The Lich King',
      bg: 'icecrown',
      controls: '1',
      title: true,
      turntable: true,
      particles: true,
      pedestal: true,
      style: 'classic',
      lighting: 'frost',
      camera: 'full',
      autoplay: true,
      speed: 1,
      anim: 'Ready',
    },
  },
  {
    id: 'minimal-guide-card',
    number: 2,
    badge: 'Minimal HUD',
    title: 'Minimal Guide / Blog Card',
    subtitle: 'Sylvanas Windrunner with Auto-Matched Chamber',
    description: 'Compact Play, Spin, and Reset buttons only with automatic Warcraft chamber matching. Ideal for lore articles, raid guides, and wiki sidebars.',
    query: 'model=sylvanas-banshee-queen&bg=auto&controls=minimal&title=1&turntable=1',
    chips: ['model=sylvanas-banshee-queen', 'bg=auto', 'controls=minimal', 'title=1', 'turntable=1'],
    config: {
      model: 'sylvanas-banshee-queen',
      label: 'Sylvanas Windrunner',
      bg: 'auto',
      controls: 'minimal',
      title: true,
      turntable: true,
      particles: true,
      pedestal: true,
      style: 'classic',
      lighting: 'void',
      camera: 'full',
      autoplay: true,
      speed: 1,
      anim: 'Ready',
    },
  },
  {
    id: 'frameless-kiosk',
    number: 3,
    badge: 'Controls Disabled',
    title: 'Frameless Kiosk / Auto-Turntable',
    subtitle: 'Illidan Stormrage in Black Temple',
    description: 'Zero UI chrome and slow cinematic playback speed for hero banners, guild landing pages, and atmospheric showcases with the unobtrusive WoWCosmos link.',
    query: 'model=boss-1590&bg=black-temple&controls=0&title=0&turntable=1&speed=0.75',
    chips: ['model=boss-1590', 'bg=black-temple', 'controls=0', 'title=0', 'turntable=1', 'speed=0.75'],
    config: {
      model: 'boss-1590',
      label: 'Illidan Stormrage',
      bg: 'black-temple',
      controls: '0',
      title: false,
      turntable: true,
      particles: true,
      pedestal: true,
      style: 'classic',
      lighting: 'fel',
      camera: 'full',
      autoplay: true,
      speed: 0.75,
      anim: 'Ready',
    },
  },
  {
    id: 'transparent-floating-hero',
    number: 4,
    badge: 'Transparent Alpha',
    title: 'Transparent Floating Hero Overlay',
    subtitle: 'Frostmourne (No Pedestal, No Controls)',
    description: 'Rendered directly over a custom styled gradient card below to demonstrate true alpha transparency with zero plinth and hero 3/4 framing.',
    query: 'model=frostmourne&bg=transparent&pedestal=0&controls=0&title=0&turntable=1&camera=hero',
    chips: ['model=frostmourne', 'bg=transparent', 'pedestal=0', 'controls=0', 'title=0', 'camera=hero'],
    isTransparentShowcase: true,
    config: {
      model: 'frostmourne',
      label: 'Frostmourne',
      bg: 'transparent',
      pedestal: false,
      controls: '0',
      title: false,
      turntable: true,
      particles: true,
      style: 'classic',
      lighting: 'frost',
      camera: 'hero',
      autoplay: true,
      speed: 1,
      anim: 'Ready',
    },
  },
  {
    id: 'comic-art-print',
    number: 5,
    badge: 'Comic Shader',
    title: 'Comic Cel-Shaded Art Print + Action Animation',
    subtitle: 'Ragnaros in Firelands',
    description: 'Borderlands-inspired inked comic outlines paired with Firelands Ember lighting and a live combat attack animation.',
    query: 'model=boss-198&bg=firelands&style=comic&lighting=ember&anim=Attack1H&controls=minimal',
    chips: ['model=boss-198', 'bg=firelands', 'style=comic', 'lighting=ember', 'anim=Attack1H', 'controls=minimal'],
    config: {
      model: 'boss-198',
      label: 'Ragnaros',
      bg: 'firelands',
      style: 'comic',
      lighting: 'ember',
      anim: 'Attack1H',
      controls: 'minimal',
      title: true,
      turntable: true,
      pedestal: true,
      particles: true,
      camera: 'full',
      autoplay: true,
      speed: 1,
    },
  },
  {
    id: 'static-wiki-blueprint',
    number: 6,
    badge: 'Low-CPU Static',
    title: 'Static Reference / Wiki Blueprint',
    subtitle: 'The Vindicaar (Autoplay & Spin Off)',
    description: 'Paused on load over clean Stormwind Slate with particles disabled for low-CPU encyclopedia pages. Readers can drag and zoom on demand.',
    query: 'model=the-vindicaar&bg=slate&autoplay=0&turntable=0&particles=0&controls=1&camera=hero',
    chips: ['model=the-vindicaar', 'bg=slate', 'autoplay=0', 'turntable=0', 'particles=0', 'camera=hero'],
    config: {
      model: 'the-vindicaar',
      label: 'The Vindicaar',
      bg: 'slate',
      autoplay: false,
      turntable: false,
      particles: false,
      controls: '1',
      title: true,
      pedestal: true,
      style: 'classic',
      lighting: 'celestial',
      camera: 'hero',
      speed: 1,
      anim: 'Ready',
    },
  },
  {
    id: 'interactive-postmessage-demo',
    number: 7,
    badge: 'Live JS API',
    title: 'Interactive postMessage JavaScript API Demo',
    subtitle: 'Drive Playback, Chambers, Camera & Models Live',
    description: 'Click any control button beside the player to send real window.postMessage commands and inspect the exact JSON payload in real time.',
    query: 'model=boss-1636&bg=icecrown&controls=minimal&title=1&turntable=1',
    chips: ['postMessage', 'setBackdrop', 'setStyle', 'setPedestal', 'setCamera', 'setCameraView', 'setModel'],
    isApiDemo: true,
    config: {
      model: 'boss-1636',
      label: 'The Lich King',
      bg: 'icecrown',
      controls: 'minimal',
      title: true,
      turntable: true,
      pedestal: true,
      particles: true,
      style: 'classic',
      lighting: 'frost',
      camera: 'full',
      autoplay: true,
      speed: 1,
      anim: 'Ready',
    },
  },
  {
    id: 'comic-closeup-portrait',
    number: 8,
    badge: 'Face Close-Up',
    title: 'Face Close-Up Comic Portrait',
    subtitle: 'Arthas Death Knight (Tight Face Framing + Comic Frost)',
    description: 'Tightly framed directly onto the character face using camera=closeup with inked comic outlines, Icecrown Frost lighting, zero UI chrome, and turntable off.',
    query: 'model=arthas-death-knight&style=comic&lighting=frost&camera=closeup&controls=0&pedestal=0&turntable=0&bg=icecrown',
    chips: ['model=arthas-death-knight', 'camera=closeup', 'style=comic', 'lighting=frost', 'controls=0', 'pedestal=0', 'turntable=0'],
    config: {
      model: 'arthas-death-knight',
      label: 'Arthas Menethil (Death Knight)',
      bg: 'icecrown',
      style: 'comic',
      lighting: 'frost',
      camera: 'closeup',
      controls: '0',
      pedestal: false,
      turntable: false,
      title: true,
      particles: true,
      autoplay: true,
      speed: 1,
      anim: 'Ready',
    },
  },
];

export const URL_PARAM_DOCS = [
  {
    name: 'model',
    values: 'slug | boss-<id> | <id>',
    defaultValue: 'arthas-menethil',
    description: 'Model identifier: showcase slug (frostmourne, invincible, arthas-paladin, the-vindicaar), alias (lich-king, vindicaar), or boss encounter ID (boss-1636 or 1636).',
  },
  {
    name: 'variant',
    values: '0, 1, 2, ...',
    defaultValue: '0',
    description: 'Optional sub-model index for multi-boss council encounters such as The Four Horsemen (boss-1609&variant=1).',
  },
  {
    name: 'bg',
    values: 'obsidian | auto | icecrown | black-temple | firelands | ulduar | karazhan | nyalotha | hallowfall | slate | parchment | transparent | studio | #RRGGBB',
    defaultValue: 'obsidian',
    description: 'Stage backdrop. Defaults to obsidian (clean black studio). Also accepts auto (location-matched Warcraft chamber), 30+ Blizzard chamber IDs, slate, parchment, transparent alpha, or any 6-digit hex color.',
  },
  {
    name: 'style',
    values: 'classic | comic | wireframe',
    defaultValue: 'classic',
    description: 'Render shading mode: Warcraft classic lighting, Borderlands-style inked comic outlines, or mesh wireframe.',
  },
  {
    name: 'lighting',
    values: 'neutral | gold | celestial | frost | fel | ember | void',
    defaultValue: 'gold',
    description: 'Three-point studio lighting rig, rim accent, particle aura tint, and plinth bounce uplight (use neutral or off for true un-tinted textures).',
  },
  {
    name: 'camera',
    values: 'full | hero | portrait | closeup | distant | low | side | back',
    defaultValue: 'full',
    description: 'Curated camera shot framing: full body, hero 3/4, head & shoulders bust portrait, tight face close-up, distant wide shot, dramatic low angle, 90-degree side profile, or 180-degree rear view.',
  },
  {
    name: 'yaw',
    values: '-180 to 180 (degrees)',
    defaultValue: 'auto',
    description: 'Custom horizontal camera orbit angle in degrees (overrides preset orbit). Combine with pitch, zoom, panX, panY for exact saved views.',
  },
  {
    name: 'pitch',
    values: '-75 to 75 (degrees)',
    defaultValue: 'auto',
    description: 'Custom vertical camera tilt angle in degrees (negative tilts upward for dramatic low angles, positive looks down from above).',
  },
  {
    name: 'zoom',
    values: '0.2 to 3.0 (multiplier)',
    defaultValue: '1',
    description: 'Camera distance multiplier relative to full-body framing: values below 1 zoom tightly in (e.g. 0.28 for face close-up), values above 1 pull back for wide shots.',
  },
  {
    name: 'panX',
    values: '-1.5 to 1.5 (height ratio)',
    defaultValue: '0',
    description: 'Horizontal camera target pan offset normalized by model height (shifts framing left or right independent of model scale).',
  },
  {
    name: 'panY',
    values: '-1.5 to 1.5 (height ratio)',
    defaultValue: '0',
    description: 'Vertical camera target pan offset normalized by model height (e.g. +0.35 focuses directly on the head and face, -0.2 focuses on weapons/plinth).',
  },
  {
    name: 'anim',
    values: 'Ready | Stand | Attack1H | SpellCastDirected | Walk | Run | Roar | Death',
    defaultValue: 'Ready',
    description: 'Initial skeletal animation clip to play (case-insensitive exact or partial match against the model clips; falls back to Stand or Idle if Ready is unavailable).',
  },
  {
    name: 'autoplay',
    values: '1 | 0',
    defaultValue: '1',
    description: 'Starts skeletal playback immediately when 1. Set to 0 to freeze on the initial pose until the viewer clicks Play.',
  },
  {
    name: 'turntable',
    values: '1 | 0 (alias: spin)',
    defaultValue: '1',
    description: 'Enables smooth 360-degree camera orbit rotation. Also accepts spin=1 or spin=0.',
  },
  {
    name: 'pedestal',
    values: '1 | 0',
    defaultValue: '1 (0 if bg=transparent)',
    description: 'Shows or hides the Carved Titan Sanctuary Plinth beneath the model.',
  },
  {
    name: 'particles',
    values: '1 | 0 (alias: fx)',
    defaultValue: '1',
    description: 'Toggles live M2 bone-attached particle emitters and atmospheric aura embers. Also accepts fx=1 or fx=0.',
  },
  {
    name: 'controls',
    values: '1 | minimal | 0',
    defaultValue: '1',
    description: 'Controls HUD density: 1 for full compact pill bar, minimal for Play/Spin/Reset buttons only, or 0 for frameless kiosk embed.',
  },
  {
    name: 'title',
    values: '1 | 0',
    defaultValue: '1',
    description: 'Shows or hides the subtle top-left model name and category pill.',
  },
  {
    name: 'speed',
    values: '0.25 | 0.5 | 0.75 | 1 | 1.5 | 2',
    defaultValue: '1',
    description: 'Skeletal animation playback speed multiplier (accepts values from 0.1 to 3.0).',
  },
];

const POSTMESSAGE_ACTIONS = [
  { action: 'play / pause / setPaused', value: 'boolean (for setPaused)', description: 'Plays or pauses skeletal animation and particle playback.' },
  { action: 'playClip / setAnimation', value: 'string (e.g. "Attack1H", "Roar")', description: 'Cross-fades smoothly into a matching animation clip by name.' },
  { action: 'setBackdrop / bg', value: '"auto" | "icecrown" | "firelands" | "black-temple" | "transparent" | "#RRGGBB"', description: 'Cross-fades the Warcraft chamber backdrop, lighting tint, and plinth glow live.' },
  { action: 'setCamera / camera', value: '"full" | "hero" | "portrait" | "closeup" | "distant" | "low" | "side" | "back"', description: 'Smoothly transitions the camera to any of the 8 curated shot presets.' },
  { action: 'setCameraView', value: '{ yaw, pitch, zoom, panX, panY }', description: 'Sets exact custom camera orbit (degrees), tilt (degrees), zoom multiplier (0.2 to 3.0), and normalized pan offset.' },
  { action: 'getCamera', value: 'none', description: 'Replies immediately with a wowcosmos-3d:camera event containing the live { yaw, pitch, zoom, panX, panY } camera state (also emitted automatically after user orbit/pan/zoom).' },
  { action: 'setStyle / setStyleMode', value: '"classic" | "comic" | "wireframe"', description: 'Switches the live shader and ink outline render mode.' },
  { action: 'setLighting', value: '"neutral" | "gold" | "celestial" | "frost" | "fel" | "ember" | "void"', description: 'Changes the three-point studio lighting rig and aura tint (use "neutral" or "off" to turn colour lighting off).' },
  { action: 'setTurntable', value: 'boolean', description: 'Turns smooth 360-degree camera auto-orbit on or off.' },
  { action: 'setPedestal / setPedestalVisible', value: 'boolean', description: 'Shows or hides the Carved Titan Sanctuary Plinth.' },
  { action: 'setParticles / setParticlesEnabled', value: 'boolean', description: 'Enables or disables M2 particle emitters and embers.' },
  { action: 'setSpeed', value: 'number (0.1 to 3.0)', description: 'Adjusts animation playback speed multiplier.' },
  { action: 'resetCamera', value: 'none', description: 'Resets orbit camera position, zoom, and framing to defaults.' },
  { action: 'setModel / loadModel', value: 'string | { model, variant, bg, camera, anim, lighting, style }', description: 'Swaps the active 3D model without reloading the iframe.' },
];

const QUICK_START_IFRAME = `<iframe
  src="https://wowcosmos.com/models/embed/?model=arthas-menethil&lighting=frost"
  width="800"
  height="520"
  style="border:0;border-radius:12px;"
  title="Arthas Menethil 3D Model on WoWCosmos"
  loading="lazy"
  allow="fullscreen; accelerometer"
  allowfullscreen
></iframe>`;

const RESPONSIVE_SNIPPET = `<div style="position:relative;width:100%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;">
  <iframe
    src="https://wowcosmos.com/models/embed/?model=the-vindicaar&bg=auto&camera=hero"
    style="position:absolute;inset:0;width:100%;height:100%;border:0;"
    title="The Vindicaar 3D Model on WoWCosmos"
    loading="lazy"
    allow="fullscreen; accelerometer"
    allowfullscreen
  ></iframe>
</div>`;

const CATALOG_FETCH_SNIPPET = `// Fetch all 1,095+ raid & dungeon boss 3D models (CORS-enabled JSON)
const bossManifest = await fetch('https://models.wowcosmos.com/manifest.json').then(r => r.json());

// Fetch curated heroes, weapons, mounts, world bosses, starships & monuments
const showcase = await fetch('https://models.wowcosmos.com/showcase-manifest.json').then(r => r.json());

// Build an embed URL with authentic Blizzard chamber backdrop + camera framing
const embedUrl = \`https://wowcosmos.com/models/embed/?model=boss-1636&bg=icecrown&camera=hero\`;`;

const POSTMESSAGE_SNIPPET = `const iframe = document.getElementById('wow-3d-embed');

// 1. Listen for the ready event once the 3D model finishes loading
window.addEventListener('message', (event) => {
  if (event.origin !== 'https://wowcosmos.com') return;
  if (event.data?.type === 'wowcosmos-3d:ready') {
    console.log('Loaded:', event.data.name, 'Clips:', event.data.animations);
  }
});

// 2. Send live playback, backdrop, camera, or model-switching commands
iframe.contentWindow.postMessage(
  { type: 'wowcosmos-3d', action: 'playClip', value: 'Roar' },
  'https://wowcosmos.com'
);

iframe.contentWindow.postMessage(
  { type: 'wowcosmos-3d', action: 'setBackdrop', value: 'firelands' },
  'https://wowcosmos.com'
);

// Swap models dynamically without reloading the iframe
iframe.contentWindow.postMessage(
  { type: 'wowcosmos-3d', action: 'setModel', value: { model: 'illidan-stormrage', bg: 'black-temple', lighting: 'fel' } },
  'https://wowcosmos.com'
);`;

function exampleIframeSnippet(ex, prodOrigin) {
  const src = `${prodOrigin.replace(/\/$/, '')}/models/embed/?${ex.query}`;
  return `<iframe\n  src="${src}"\n  width="800"\n  height="520"\n  style="border:0;border-radius:12px;"\n  title="${ex.subtitle} 3D Model on WoWCosmos"\n  loading="lazy"\n  allow="fullscreen; accelerometer"\n  allowfullscreen\n></iframe>`;
}

function renderBackdropOptgroups() {
  const byGroup = new Map();
  for (const b of CHAMBER_LIST) {
    if (!b || b.id === 'auto') continue;
    const g = b.group || 'classic';
    if (!byGroup.has(g)) byGroup.set(g, []);
    byGroup.get(g).push(b);
  }
  const groupsHtml = [];
  for (const grp of CHAMBER_GROUPS) {
    const list = byGroup.get(grp.id) || [];
    if (!list.length) continue;
    groupsHtml.push(
      `<optgroup label="${escape(String(grp.label || '').replace(/\s*—\s*/g, ': '))}">${list.map(b => {
        const cleanLabel = String(b.label || b.shortLabel || b.id).replace(/\s*—\s*/g, ': ');
        return `<option value="${escape(b.id)}"${b.id === 'obsidian' ? ' selected' : ''}>${escape(cleanLabel)}</option>`;
      }).join('')}</optgroup>`,
    );
  }
  return groupsHtml.join('');
}

export function renderModelsEmbedDocsPage(origin = productionOrigin, locale = DEFAULT_LOCALE) {
  const canonical = new URL(localizePath(modelsEmbedDocsPath, locale), origin).href;
  const ogImage = new URL(modelsEmbedDocsSocialImagePath, origin).href;
  const locModels = localizePath(modelsPath, locale);
  const locEmbed = localizePath(modelsEmbedPath, locale);
  const locAtlas = localizePath(atlasRootPath, locale);
  const locTerms = localizePath('/terms/', locale);
  const locPrivacy = localizePath('/privacy/', locale);

  const title = formatTemplate(
    'models.embedDocs.title',
    '3D Model Embed API & Developer Docs · {count}+ WoW Models · WoWCosmos',
    { count: totalUnique3DModels },
    locale,
  );
  const description = formatTemplate(
    'models.embedDocs.description',
    'Embed any of {count}+ animated World of Warcraft 3D models on fan sites, guild portals, wikis, and blogs with a single iframe tag, Blizzard chamber backdrops, live examples, and JavaScript postMessage API.',
    { count: totalUnique3DModels },
    locale,
  );
  const keywords = 'World of Warcraft 3D model embed, WoW 3D viewer iframe, embed WoW boss models, WoWCosmos embed API, Warcraft 3D developer docs, postMessage 3D viewer';
  const imageAlt = 'WoWCosmos 3D Model Embed API and Live Interactive Playground';

  const linkedData = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: title,
    description,
    url: canonical,
    inLanguage: locale,
    image: ogImage,
    author: {
      '@type': 'Person',
      name: 'Adam Sturrock',
    },
    publisher: {
      '@type': 'Organization',
      name: 'WoWCosmos',
      url: origin,
    },
  };

  return `<!doctype html>
<html lang="${escape(locale)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0d0b16">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="keywords" content="${escape(keywords)}">
  <link rel="canonical" href="${escape(canonical)}">
${alternateLinksHtml(modelsEmbedDocsPath, origin).join('\n')}
  <link rel="icon" href="/brand/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="/brand/icon-32.png" type="image/png" sizes="32x32">
  <link rel="icon" href="/brand/icon.svg" type="image/svg+xml" sizes="any">
  <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" sizes="180x180">
  <link rel="manifest" href="/brand/site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="WoWCosmos">
${ogLocaleMetaHtml(locale).join('\n')}
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(canonical)}">
  <meta property="og:image" content="${escape(ogImage)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="${SOCIAL_CARD_WIDTH}">
  <meta property="og:image:height" content="${SOCIAL_CARD_HEIGHT}">
  <meta property="og:image:alt" content="${escape(imageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${escape(ogImage)}">
  <meta name="twitter:image:alt" content="${escape(imageAlt)}">
  <script type="application/ld+json">${JSON.stringify(linkedData).replaceAll('<', '\\u003c')}</script>
  <link rel="stylesheet" href="/src/site-nav.css">
  <link rel="stylesheet" href="/src/brand-icons.css">
  <link rel="stylesheet" href="/src/models-embed-docs.css">
  <script type="module" src="/src/analytics.js"></script>
  <script type="module" src="/src/site-nav.js"></script>
  <script type="module" src="/src/models-embed-docs.js"></script>
</head>
<body class="embed-docs-body">
  ${renderSiteHeader({ page: '3D Model Embed', basePath: modelsEmbedDocsPath, locale })}

  <main
    class="embed-docs-main"
    data-embed-docs
    data-embed-path="${escape(locEmbed)}"
    data-production-origin="${escape(productionOrigin)}"
  >
    <!-- ── 1. HERO & QUICK START ──────────────────────────────────────── -->
    <section class="docs-hero" aria-labelledby="docs-hero-title">
      <div class="docs-hero-top">
        <span class="docs-kicker">3D Embed API · Free · Zero Dependencies</span>
        <h1 id="docs-hero-title" class="docs-hero-title">Embed Animated WoW 3D Models Anywhere</h1>
        <p class="docs-hero-lead">
          Drop any of our <strong>${totalUnique3DModels}+ animated World of Warcraft 3D models</strong> (raid bosses, dungeon bosses, iconic heroes, legendary weapons, mounts, starships, and monuments) into fan sites, guild portals, lore blogs, and wikis with a single HTML <code>&lt;iframe&gt;</code> tag.
        </p>
        <nav class="docs-jump-nav" aria-label="Documentation sections">
          <a class="docs-jump-pill docs-jump-pill--accent" href="#playground">Live Playground</a>
          <a class="docs-jump-pill docs-jump-pill--accent" href="#examples">8 Live Examples</a>
          <a class="docs-jump-pill" href="#parameters">URL Parameters</a>
          <a class="docs-jump-pill" href="#catalog">Model IDs &amp; JSON</a>
          <a class="docs-jump-pill" href="#api">postMessage API</a>
          <a class="docs-jump-pill" href="#guidelines">Guidelines</a>
          <a class="docs-jump-pill" href="${escape(locModels)}">Open Full 3D Studio →</a>
        </nav>
      </div>

      <div class="docs-quickstart-grid">
        <article class="docs-code-card">
          <header class="docs-code-head">
            <div>
              <h2>10-Second Quick Start</h2>
              <p>Fixed 800×520 iframe with auto-matched Warcraft chamber, lazy loading, and fullscreen support.</p>
            </div>
            <button type="button" class="docs-copy-btn" data-copy-snippet="quickstart-fixed">Copy</button>
          </header>
          <pre class="docs-pre"><code id="quickstart-fixed">${escape(QUICK_START_IFRAME)}</code></pre>
        </article>

        <article class="docs-code-card">
          <header class="docs-code-head">
            <div>
              <h2>Responsive 16:9 Wrapper</h2>
              <p>Fluid container that scales cleanly across desktop and mobile layouts.</p>
            </div>
            <button type="button" class="docs-copy-btn" data-copy-snippet="quickstart-responsive">Copy</button>
          </header>
          <pre class="docs-pre"><code id="quickstart-responsive">${escape(RESPONSIVE_SNIPPET)}</code></pre>
        </article>
      </div>
    </section>

    <!-- ── 2. INTERACTIVE LIVE EMBED PLAYGROUND ───────────────────────── -->
    <section id="playground" class="docs-section" aria-labelledby="playground-heading">
      <div class="docs-section-head">
        <span class="docs-kicker">Interactive Builder</span>
        <h2 id="playground-heading">Live Embed Playground</h2>
        <p>Configure every single player option live: Warcraft chamber backdrops, controls density, title bar, Titan pedestal, camera framing, shader style, lighting rig, and animation clip.</p>
      </div>

      <div class="playground-featured" role="group" aria-label="Curated featured models">
        ${FEATURED_PLAYGROUND_MODELS.map((item, idx) => `
        <button
          type="button"
          class="pg-chip"
          data-pg-preset="${escape(item.param)}"
          data-pg-lighting="${escape(item.lighting)}"
          aria-pressed="${idx === 0 ? 'true' : 'false'}"
        >${escape(item.label)}</button>`).join('')}
      </div>

      <div class="playground-grid">
        <div class="playground-stage-col">
          <div class="playground-stage-viewport">
            <div class="playground-size-bar">
              <span class="playground-size-badge" data-pg-size-badge>800 × 520 px</span>
              <span class="playground-size-hint">Drag, scroll, or right-drag inside preview, then click Use Preview Angle</span>
            </div>
            <div class="playground-frame-shell" data-pg-shell data-size-preset="standard">
              <iframe
                id="playground-embed-frame"
                class="playground-iframe"
                data-pg-iframe
                src="${escape(`${locEmbed}?model=arthas-menethil&lighting=frost`)}"
                title="Live WoWCosmos 3D Embed Preview"
                allow="fullscreen; accelerometer"
                allowfullscreen
              ></iframe>
            </div>
          </div>

          <div class="playground-pm-bar" role="group" aria-label="Test postMessage commands">
            <span class="playground-pm-label">Test <code>postMessage</code>:</span>
            <button type="button" class="pg-mini-btn" data-pg-cmd="playClip" data-pg-val="Roar">Roar</button>
            <button type="button" class="pg-mini-btn" data-pg-cmd="playClip" data-pg-val="Attack1H">Attack</button>
            <button type="button" class="pg-mini-btn" data-pg-cmd="playClip" data-pg-val="SpellCastDirected">Cast</button>
            <button type="button" class="pg-mini-btn" data-pg-cmd="setCamera" data-pg-val="closeup">Close-Up</button>
            <button type="button" class="pg-mini-btn" data-pg-cmd="setCamera" data-pg-val="distant">Distant</button>
            <button type="button" class="pg-mini-btn" data-pg-cmd="resetCamera">Reset Camera</button>
            <span class="playground-pm-status" data-pg-status role="status" aria-live="polite">Waiting for ready event...</span>
          </div>

          <div class="docs-code-card playground-output-card">
            <header class="docs-code-head">
              <div>
                <h3>Generated Embed Code</h3>
                <p data-pg-url-preview class="pg-url-preview">https://wowcosmos.com/models/embed/?model=arthas-menethil&amp;lighting=frost</p>
              </div>
              <div class="docs-code-actions">
                <button type="button" class="docs-copy-btn docs-copy-btn--gold" data-pg-copy-code>Copy Embed Code</button>
                <button type="button" class="docs-copy-btn" data-pg-copy-url>Copy URL</button>
              </div>
            </header>
            <pre class="docs-pre"><code data-pg-code>${escape(QUICK_START_IFRAME)}</code></pre>
          </div>
        </div>

        <aside class="playground-controls" aria-label="Embed customization controls">
          <div class="pg-field-row">
            <label class="pg-field">
              <span class="pg-label">Model ID or Slug</span>
              <input type="text" class="pg-input" data-pg-model value="arthas-menethil" placeholder="arthas-menethil or boss-1636" spellcheck="false" autocomplete="off">
            </label>
            <label class="pg-field pg-field--narrow">
              <span class="pg-label">Variant</span>
              <input type="number" class="pg-input" data-pg-variant value="0" min="0" max="20" step="1">
            </label>
          </div>

          <fieldset class="pg-group">
            <legend class="pg-label">Size Preset</legend>
            <div class="pg-pills">
              <button type="button" class="pg-pill" data-pg-size="responsive" aria-pressed="false">16:9 Responsive</button>
              <button type="button" class="pg-pill" data-pg-size="standard" aria-pressed="true">800×520</button>
              <button type="button" class="pg-pill" data-pg-size="square" aria-pressed="false">400×400 Square</button>
              <button type="button" class="pg-pill" data-pg-size="card" aria-pressed="false">320×420 Card</button>
            </div>
          </fieldset>

          <div class="pg-group">
            <label class="pg-field">
              <span class="pg-label">Chamber Backdrop (<code>bg</code>)</span>
              <select class="pg-select" data-pg-bg-select>
                <option value="auto">Auto (Location Match)</option>
                ${renderBackdropOptgroups()}
              </select>
            </label>
            <div class="pg-pills">
              ${QUICK_BG_PILLS.map((bg, idx) => `
              <button type="button" class="pg-pill" data-pg-bg="${escape(bg.id)}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${escape(bg.label)}</button>`).join('')}
              <input type="color" class="pg-color" data-pg-hex value="#1a1628" aria-label="Custom background hex color">
            </div>
          </div>

          <fieldset class="pg-group">
            <legend class="pg-label">Controls Mode (<code>controls</code>)</legend>
            <div class="pg-pills">
              <button type="button" class="pg-pill" data-pg-controls="1" aria-pressed="true">Full (1)</button>
              <button type="button" class="pg-pill" data-pg-controls="minimal" aria-pressed="false">Minimal</button>
              <button type="button" class="pg-pill" data-pg-controls="0" aria-pressed="false">Disabled / Kiosk (0)</button>
            </div>
          </fieldset>

          <div class="pg-field-row">
            <fieldset class="pg-group">
              <legend class="pg-label">Title Bar (<code>title</code>)</legend>
              <div class="pg-pills">
                <button type="button" class="pg-pill" data-pg-title="1" aria-pressed="true">Shown (1)</button>
                <button type="button" class="pg-pill" data-pg-title="0" aria-pressed="false">Hidden (0)</button>
              </div>
            </fieldset>
            <fieldset class="pg-group">
              <legend class="pg-label">Titan Pedestal (<code>pedestal</code>)</legend>
              <div class="pg-pills">
                <button type="button" class="pg-pill" data-pg-pedestal="1" aria-pressed="true">Shown (1)</button>
                <button type="button" class="pg-pill" data-pg-pedestal="0" aria-pressed="false">Hidden (0)</button>
              </div>
            </fieldset>
          </div>

          <fieldset class="pg-group">
            <legend class="pg-label">Render Style (<code>style</code>)</legend>
            <div class="pg-pills">
              <button type="button" class="pg-pill" data-pg-style="classic" aria-pressed="true">Classic</button>
              <button type="button" class="pg-pill" data-pg-style="comic" aria-pressed="false">Comic</button>
              <button type="button" class="pg-pill" data-pg-style="wireframe" aria-pressed="false">Wireframe</button>
            </div>
          </fieldset>

          <fieldset class="pg-group">
            <legend class="pg-label">Lighting Rig (<code>lighting</code>)</legend>
            <div class="pg-swatches">
              ${LIGHTING_OPTIONS.map(opt => `
              <button
                type="button"
                class="pg-swatch-btn"
                data-pg-light-opt="${escape(opt.key)}"
                aria-pressed="${opt.key === 'frost' ? 'true' : 'false'}"
              >
                <span class="pg-swatch-dot" style="--swatch:${opt.color}" aria-hidden="true"></span>
                <span>${escape(opt.key)}</span>
              </button>`).join('')}
            </div>
          </fieldset>

          <fieldset class="pg-group">
            <legend class="pg-label">Camera Shot &amp; Angle (<code>camera</code> / <code>yaw</code> / <code>zoom</code> / <code>pan</code>)</legend>
            <div class="pg-pills">
              ${CAMERA_SHOT_OPTIONS.map((cam, idx) => `
              <button type="button" class="pg-pill" data-pg-camera="${escape(cam.key)}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${escape(cam.label)}</button>`).join('')}
            </div>
            <div class="pg-cam-actions">
              <button type="button" class="pg-pill pg-pill--capture" data-pg-capture-camera>${brandIcon('pin', { size: 14 })} Use Preview Angle</button>
              <button type="button" class="pg-pill" data-pg-reset-camera>↺ Reset Camera</button>
            </div>
            <div class="pg-cam-sliders">
              <label class="pg-slider-row">
                <span>Orbit (<code>yaw</code>)</span>
                <input type="range" data-pg-cam-yaw min="-180" max="180" step="1" value="8">
                <output data-pg-cam-val="yaw">8°</output>
              </label>
              <label class="pg-slider-row">
                <span>Tilt (<code>pitch</code>)</span>
                <input type="range" data-pg-cam-pitch min="-75" max="75" step="1" value="5">
                <output data-pg-cam-val="pitch">5°</output>
              </label>
              <label class="pg-slider-row">
                <span>Zoom (<code>zoom</code>)</span>
                <input type="range" data-pg-cam-zoom min="0.2" max="3.0" step="0.02" value="1.00">
                <output data-pg-cam-val="zoom">1.00×</output>
              </label>
              <label class="pg-slider-row">
                <span>Pan X (<code>panX</code>)</span>
                <input type="range" data-pg-cam-panx min="-1.5" max="1.5" step="0.02" value="0">
                <output data-pg-cam-val="panX">0.00</output>
              </label>
              <label class="pg-slider-row">
                <span>Pan Y (<code>panY</code>)</span>
                <input type="range" data-pg-cam-pany min="-1.5" max="1.5" step="0.02" value="0">
                <output data-pg-cam-val="panY">0.00</output>
              </label>
            </div>
          </fieldset>

          <div class="pg-field-row">
            <label class="pg-field">
              <span class="pg-label">Animation (<code>anim</code>)</span>
              <select class="pg-select" data-pg-anim>
                <option value="Ready" selected>Ready</option>
                <option value="Stand">Stand</option>
                <option value="Attack1H">Attack1H</option>
                <option value="SpellCastDirected">SpellCastDirected</option>
                <option value="Walk">Walk</option>
                <option value="Run">Run</option>
                <option value="Roar">Roar</option>
                <option value="Death">Death</option>
              </select>
            </label>
            <label class="pg-field">
              <span class="pg-label">Speed (<code>speed</code>)</span>
              <select class="pg-select" data-pg-speed>
                <option value="0.25">0.25×</option>
                <option value="0.5">0.5×</option>
                <option value="0.75">0.75×</option>
                <option value="1" selected>1×</option>
                <option value="1.5">1.5×</option>
                <option value="2">2×</option>
              </select>
            </label>
          </div>

          <fieldset class="pg-group">
            <legend class="pg-label">Playback Toggles</legend>
            <div class="pg-checks">
              <label class="pg-check"><input type="checkbox" data-pg-opt="autoplay" checked> <span>Autoplay</span></label>
              <label class="pg-check"><input type="checkbox" data-pg-opt="turntable" checked> <span>Turntable Spin</span></label>
              <label class="pg-check"><input type="checkbox" data-pg-opt="particles" checked> <span>Particle FX</span></label>
            </div>
          </fieldset>
        </aside>
      </div>
    </section>

    <!-- ── 3. LIVE WORKING EMBED EXAMPLES GALLERY (8 REAL IFRAMES) ───── -->
    <section id="examples" class="docs-section" aria-labelledby="examples-heading">
      <div class="docs-section-head">
        <span class="docs-kicker">Interactive Gallery · 8 Live Showcases</span>
        <h2 id="examples-heading">Live Embed Examples</h2>
        <p>Every card below runs a real, live WoWCosmos <code>&lt;iframe&gt;</code> embed configured with different controls, backdrops, shaders, playback settings, and JavaScript API commands. Orbit any model directly, copy its HTML, or load it straight into the playground above.</p>
      </div>

      <div class="examples-gallery" data-examples-gallery>
        ${LIVE_EMBED_EXAMPLES.map(ex => {
          const snippetId = `example-code-${ex.id}`;
          const snippet = exampleIframeSnippet(ex, productionOrigin);
          const localSrc = `${locEmbed}?${ex.query}`;
          const configJson = JSON.stringify(ex.config);

          if (ex.isApiDemo) {
            return `
        <article class="example-card example-card--wide" id="example-${escape(ex.id)}" data-example-card="${escape(ex.id)}">
          <header class="example-card-head">
            <div class="example-card-title-group">
              <div class="example-card-meta">
                <span class="example-num">0${ex.number}</span>
                <span class="example-badge">${escape(ex.badge)}</span>
              </div>
              <h3>${escape(ex.title)}</h3>
              <p class="example-sub">${escape(ex.subtitle)}</p>
              <p class="example-desc">${escape(ex.description)}</p>
            </div>
            <button type="button" class="docs-copy-btn docs-copy-btn--gold" data-load-example="${escape(configJson)}">Load in Playground ↑</button>
          </header>

          <div class="example-chips" aria-label="Active API features">
            ${ex.chips.map(chip => `<code class="example-chip">${escape(chip)}</code>`).join('')}
          </div>

          <div class="api-demo-grid">
            <div class="example-frame-shell api-demo-frame-shell" data-api-demo-shell>
              <iframe
                class="example-iframe"
                data-api-demo-iframe
                src="${escape(localSrc)}"
                title="${escape(ex.subtitle)} Live API Demo"
                loading="lazy"
                allow="fullscreen; accelerometer"
                allowfullscreen
              ></iframe>
            </div>

            <div class="api-demo-panel">
              <div class="api-demo-group">
                <span class="pg-label">Playback &amp; Render Style</span>
                <div class="pg-pills">
                  <button type="button" class="pg-pill" data-api-demo-action="togglePlay">${brandIcon('pause', { size: 14 })} Pause</button>
                  <button type="button" class="pg-pill" data-api-demo-action="toggleStyle">${brandIcon('palette', { size: 14 })} Classic → Comic</button>
                  <button type="button" class="pg-pill" data-api-demo-action="togglePedestal" aria-pressed="true">${brandIcon('rock', { size: 14 })} Toggle Plinth</button>
                </div>
              </div>

              <div class="api-demo-group">
                <span class="pg-label">Chamber Backdrop (<code>setBackdrop</code>)</span>
                <div class="pg-pills">
                  <button type="button" class="pg-pill" data-api-demo-action="setBackdrop" data-api-demo-value="icecrown">${brandIcon('temple', { size: 14 })} Icecrown</button>
                  <button type="button" class="pg-pill" data-api-demo-action="setBackdrop" data-api-demo-value="firelands">${brandIcon('flame', { size: 14 })} Firelands</button>
                  <button type="button" class="pg-pill" data-api-demo-action="setBackdrop" data-api-demo-value="black-temple">${brandIcon('fel', { size: 14 })} Black Temple</button>
                  <button type="button" class="pg-pill" data-api-demo-action="setBackdrop" data-api-demo-value="nyalotha">${brandIcon('void', { size: 14 })} Void</button>
                  <button type="button" class="pg-pill" data-api-demo-action="setBackdrop" data-api-demo-value="transparent">${brandIcon('neutral', { size: 14 })} Transparent</button>
                </div>
              </div>

              <div class="api-demo-group">
                <span class="pg-label">Camera Shots (<code>setCamera</code> / <code>setCameraView</code>)</span>
                <div class="pg-pills">
                  <button type="button" class="pg-pill" data-api-demo-action="setCamera" data-api-demo-value="full">${brandIcon('camera', { size: 14 })} Full</button>
                  <button type="button" class="pg-pill" data-api-demo-action="setCamera" data-api-demo-value="closeup">${brandIcon('search', { size: 14 })} Face Close-Up</button>
                  <button type="button" class="pg-pill" data-api-demo-action="setCamera" data-api-demo-value="distant">${brandIcon('telescope', { size: 14 })} Distant</button>
                  <button type="button" class="pg-pill" data-api-demo-action="setCamera" data-api-demo-value="low">${brandIcon('bolt', { size: 14 })} Low Angle</button>
                  <button type="button" class="pg-pill" data-api-demo-action="setCameraView">${brandIcon('bullseye', { size: 14 })} Custom Orbit/Zoom</button>
                </div>
              </div>

              <div class="api-demo-group">
                <span class="pg-label">Switch Model Live (<code>setModel</code>)</span>
                <div class="pg-pills">
                  <button type="button" class="pg-pill" data-api-demo-action="setModel" data-api-demo-value="boss-1636">${brandIcon('sword', { size: 14 })} Lich King</button>
                  <button type="button" class="pg-pill" data-api-demo-action="setModel" data-api-demo-value="boss-1590">${brandIcon('sword', { size: 14 })} Illidan</button>
                  <button type="button" class="pg-pill" data-api-demo-action="setModel" data-api-demo-value="boss-198">${brandIcon('sword', { size: 14 })} Ragnaros</button>
                  <button type="button" class="pg-pill" data-api-demo-action="setModel" data-api-demo-value="frostmourne">${brandIcon('sword', { size: 14 })} Frostmourne</button>
                </div>
              </div>

              <div class="api-demo-console">
                <div class="api-demo-console-head">Last <code>postMessage</code> payload sent</div>
                <pre class="docs-pre api-demo-pre"><code data-api-demo-log>Click any button above to dispatch a live postMessage command...</code></pre>
              </div>
            </div>
          </div>

          <details class="example-snippet-details">
            <summary>View <code>&lt;iframe&gt;</code> HTML snippet</summary>
            <div class="example-snippet-bar">
              <pre class="docs-pre"><code id="${escape(snippetId)}">${escape(snippet)}</code></pre>
              <button type="button" class="docs-copy-btn" data-copy-snippet="${escape(snippetId)}">Copy HTML</button>
            </div>
          </details>
        </article>`;
          }

          return `
        <article class="example-card${ex.isTransparentShowcase ? ' example-card--transparent-demo' : ''}" id="example-${escape(ex.id)}" data-example-card="${escape(ex.id)}">
          <header class="example-card-head">
            <div class="example-card-title-group">
              <div class="example-card-meta">
                <span class="example-num">0${ex.number}</span>
                <span class="example-badge">${escape(ex.badge)}</span>
              </div>
              <h3>${escape(ex.title)}</h3>
              <p class="example-sub">${escape(ex.subtitle)}</p>
              <p class="example-desc">${escape(ex.description)}</p>
            </div>
          </header>

          <div class="example-frame-shell${ex.isTransparentShowcase ? ' example-frame-shell--hero-gradient' : ''}"${ex.isTransparentShowcase ? ' data-example-transparent="true"' : ''}>
            ${ex.isTransparentShowcase ? '<div class="example-custom-hero-bg" aria-hidden="true"><span>Custom Host Page Gradient</span></div>' : ''}
            <iframe
              class="example-iframe"
              src="${escape(localSrc)}"
              title="${escape(ex.subtitle)} Live Embed Example"
              loading="lazy"
              allow="fullscreen; accelerometer"
              allowfullscreen
            ></iframe>
          </div>

          <div class="example-chips" aria-label="Active query parameters">
            ${ex.chips.map(chip => `<code class="example-chip">${escape(chip)}</code>`).join('')}
          </div>

          <div class="example-card-actions">
            <button type="button" class="docs-copy-btn" data-copy-snippet="${escape(snippetId)}">Copy HTML</button>
            <button type="button" class="docs-copy-btn docs-copy-btn--gold" data-load-example="${escape(configJson)}">Load in Playground ↑</button>
          </div>

          <details class="example-snippet-details">
            <summary>Inspect <code>&lt;iframe&gt;</code> code</summary>
            <pre class="docs-pre"><code id="${escape(snippetId)}">${escape(snippet)}</code></pre>
          </details>
        </article>`;
        }).join('')}
      </div>
    </section>

    <!-- ── 4. COMPLETE URL PARAMETER REFERENCE TABLE ──────────────────── -->
    <section id="parameters" class="docs-section" aria-labelledby="params-heading">
      <div class="docs-section-head">
        <span class="docs-kicker">Query Reference</span>
        <h2 id="params-heading">URL Parameter Reference</h2>
        <p>Append query parameters to <code>https://wowcosmos.com/models/embed/</code>. All parameters are optional; omitting <code>model</code> defaults to <code>arthas-menethil</code> and omitting <code>bg</code> defaults to <code>auto</code> (location-matched Warcraft chamber).</p>
      </div>

      <div tabindex="0" role="region" aria-labelledby="embed-params-caption" class="embed-table-wrap">
        <table class="embed-params-table">
          <caption id="embed-params-caption" class="sr-only">Complete list of WoWCosmos 3D embed URL query parameters</caption>
          <thead>
            <tr>
              <th scope="col">Parameter</th>
              <th scope="col">Accepted Values</th>
              <th scope="col">Default</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            ${URL_PARAM_DOCS.map(row => `
            <tr>
              <th scope="row"><code>${escape(row.name)}</code></th>
              <td><code>${escape(row.values)}</code></td>
              <td><code>${escape(row.defaultValue)}</code></td>
              <td>${escape(row.description)}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </section>

    <!-- ── 5. FINDING MODEL IDS & PUBLIC JSON CATALOG ─────────────────── -->
    <section id="catalog" class="docs-section" aria-labelledby="catalog-heading">
      <div class="docs-section-head">
        <span class="docs-kicker">Open Catalog</span>
        <h2 id="catalog-heading">Finding Model IDs &amp; Public JSON Manifests</h2>
        <p>Every boss encounter uses its World of Warcraft <strong>JournalEncounterID</strong> prefixed with <code>boss-</code>, while curated heroes, weapons, mounts, world bosses, starships, and monuments use readable slugs.</p>
      </div>

      <div class="docs-info-grid">
        <article class="docs-info-card">
          <h3>Raid &amp; Dungeon Bosses</h3>
          <p>Use <code>model=boss-&lt;JournalEncounterID&gt;</code> or just the numeric ID. Examples: <code>boss-1636</code> (The Lich King), <code>boss-198</code> (Ragnaros), <code>boss-1590</code> (Illidan Stormrage). For multi-boss councils, add <code>&amp;variant=1</code> (e.g. <code>boss-1609&amp;variant=1</code> for The Four Horsemen).</p>
          <a class="docs-manifest-link" href="https://models.wowcosmos.com/manifest.json" target="_blank" rel="noopener noreferrer">
            <span>https://models.wowcosmos.com/manifest.json</span>
            <span aria-hidden="true">↗</span>
          </a>
        </article>

        <article class="docs-info-card">
          <h3>Showcase Slugs, Weapons, Mounts &amp; Era Variants</h3>
          <p>Use slugs like <code>frostmourne</code>, <code>invincible</code>, <code>arthas-paladin</code>, <code>arthas-death-knight</code>, <code>arthas-lich-king</code>, <code>anduin-high-king</code>, <code>sylvanas-banshee-queen</code>, <code>the-vindicaar</code>, or <code>dalaran</code>. Short aliases such as <code>lich-king</code> and <code>vindicaar</code> resolve automatically.</p>
          <a class="docs-manifest-link" href="https://models.wowcosmos.com/showcase-manifest.json" target="_blank" rel="noopener noreferrer">
            <span>https://models.wowcosmos.com/showcase-manifest.json</span>
            <span aria-hidden="true">↗</span>
          </a>
        </article>
      </div>

      <article class="docs-code-card">
        <header class="docs-code-head">
          <div>
            <h3>Querying the Live CORS-Enabled JSON Catalog</h3>
            <p>Both manifests are served from Cloudflare R2 with public CORS headers for client-side tools and wiki bots.</p>
          </div>
          <button type="button" class="docs-copy-btn" data-copy-snippet="catalog-fetch-code">Copy</button>
        </header>
        <pre class="docs-pre"><code id="catalog-fetch-code">${escape(CATALOG_FETCH_SNIPPET)}</code></pre>
      </article>
    </section>

    <!-- ── 6. JAVASCRIPT POSTMESSAGE CONTROL API ──────────────────────── -->
    <section id="api" class="docs-section" aria-labelledby="api-heading">
      <div class="docs-section-head">
        <span class="docs-kicker">Programmatic Control</span>
        <h2 id="api-heading">JavaScript <code>postMessage</code> Control API</h2>
        <p>Drive animations, Warcraft chamber backdrops, camera presets, lighting, render modes, or swap 3D models dynamically from your host page without reloading the iframe.</p>
      </div>

      <article class="docs-code-card">
        <header class="docs-code-head">
          <div>
            <h3>Host Page Integration Example</h3>
            <p>Listen for <code>wowcosmos-3d:ready</code> and post commands with <code>type: 'wowcosmos-3d'</code>.</p>
          </div>
          <button type="button" class="docs-copy-btn" data-copy-snippet="postmessage-code">Copy</button>
        </header>
        <pre class="docs-pre"><code id="postmessage-code">${escape(POSTMESSAGE_SNIPPET)}</code></pre>
      </article>

      <div tabindex="0" role="region" aria-labelledby="embed-api-caption" class="embed-table-wrap">
        <table class="embed-params-table embed-api-table">
          <caption id="embed-api-caption" class="sr-only">Supported postMessage actions for the WoWCosmos 3D embed player</caption>
          <thead>
            <tr>
              <th scope="col">Action</th>
              <th scope="col">Value Payload</th>
              <th scope="col">Behavior</th>
            </tr>
          </thead>
          <tbody>
            ${POSTMESSAGE_ACTIONS.map(row => `
            <tr>
              <th scope="row"><code>${escape(row.action)}</code></th>
              <td><code>${escape(row.value)}</code></td>
              <td>${escape(row.description)}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </section>

    <!-- ── 7. ATTRIBUTION & EMBEDDING GUIDELINES ──────────────────────── -->
    <section id="guidelines" class="docs-section docs-guidelines" aria-labelledby="guidelines-heading">
      <div class="docs-section-head">
        <span class="docs-kicker">Community &amp; Attribution</span>
        <h2 id="guidelines-heading">Attribution &amp; Embedding Guidelines</h2>
      </div>
      <div class="docs-info-grid">
        <article class="docs-info-card">
          <h3>Free for Fan Sites, Guilds &amp; Creators</h3>
          <p>WoWCosmos 3D embeds are free to use on World of Warcraft fan sites, guild portals, lore blogs, wikis, raid guides, and creator companion pages with no API key required. Please keep the unobtrusive <strong>Powered by WoWCosmos ↗</strong> badge visible and unobstructed.</p>
        </article>
        <article class="docs-info-card">
          <h3>Blizzard Entertainment Trademark Note</h3>
          <p>World of Warcraft, Warcraft, and Blizzard game artwork and models are trademarks or registered trademarks of Blizzard Entertainment, Inc. WoWCosmos is an independent non-commercial fan project and is not affiliated with or endorsed by Blizzard Entertainment.</p>
        </article>
      </div>
    </section>
  </main>

  <footer class="docs-footer">
    <div class="docs-footer-inner">
      <p>WoWCosmos 3D Studio · ${totalUnique3DModels}+ Interactive World of Warcraft Models</p>
      <nav class="docs-footer-links" aria-label="Footer links">
        <a href="${escape(locModels)}">3D Model Viewer</a>
        <a href="${escape(locAtlas)}">Interactive Atlas</a>
        <a href="${escape(locTerms)}">Terms</a>
        <a href="${escape(locPrivacy)}">Privacy</a>
        <button type="button" class="footer-report-issue" data-open-report-issue aria-haspopup="dialog" aria-controls="report-issue-dialog">Report an issue</button>
      </nav>
    </div>
  </footer>
</body>
</html>\n`;
}
