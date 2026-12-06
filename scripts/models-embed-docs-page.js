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
import { modelsSocialImagePath } from './models-page.js';

const productionOrigin = 'https://wowcosmos.com';

const totalUnique3DModels = new Set([
  ...Object.values(boss3DManifest).map(entry => entry.file),
  ...Object.values(showcase3DManifest).map(entry => entry.file),
]).size;

export const FEATURED_PLAYGROUND_MODELS = [
  { param: 'arthas-menethil', label: 'Lich King', lighting: 'frost', anim: 'Stand' },
  { param: 'arthas-paladin', label: 'Paladin Arthas', lighting: 'gold', anim: 'Stand' },
  { param: 'anduin-high-king', label: 'High King Anduin', lighting: 'gold', anim: 'Stand' },
  { param: 'sylvanas-banshee-queen', label: 'Banshee Queen Sylvanas', lighting: 'void', anim: 'Stand' },
  { param: 'illidan-stormrage', label: 'Illidan Stormrage', lighting: 'fel', anim: 'Stand' },
  { param: 'boss-198', label: 'Ragnaros', lighting: 'ember', anim: 'Stand' },
  { param: 'queen-azshara', label: 'Queen Azshara', lighting: 'void', anim: 'Stand' },
  { param: 'the-vindicaar', label: 'The Vindicaar', lighting: 'gold', anim: 'Stand' },
  { param: 'the-exodar', label: 'The Exodar', lighting: 'void', anim: 'Stand' },
  { param: 'dalaran', label: 'Dalaran', lighting: 'void', anim: 'Stand' },
];

const LIGHTING_OPTIONS = [
  { key: 'gold', label: 'Azeroth Gold', color: '#efc98e' },
  { key: 'frost', label: 'Icecrown Frost', color: '#7dd3fc' },
  { key: 'fel', label: 'Fel Emerald', color: '#4ade80' },
  { key: 'ember', label: 'Firelands Ember', color: '#fb923c' },
  { key: 'void', label: 'Void Amethyst', color: '#c084fc' },
];

export const URL_PARAM_DOCS = [
  {
    name: 'model',
    values: 'slug | boss-<id> | <id>',
    defaultValue: 'arthas-menethil',
    description: 'Model identifier: showcase slug (arthas-paladin, the-vindicaar), alias (lich-king, vindicaar), or boss encounter ID (boss-1636 or 1636).',
  },
  {
    name: 'variant',
    values: '0, 1, 2, ...',
    defaultValue: '0',
    description: 'Optional sub-model index for multi-boss council encounters such as The Four Horsemen (boss-1609&variant=1).',
  },
  {
    name: 'bg',
    values: 'studio | transparent | obsidian | #RRGGBB',
    defaultValue: 'studio',
    description: 'Stage backdrop. Use transparent for floating overlays with alpha channel, obsidian for flat dark (#0b0914), or any 6-digit hex color (e.g. 1a1628).',
  },
  {
    name: 'style',
    values: 'classic | comic | wireframe',
    defaultValue: 'classic',
    description: 'Render shading mode: Warcraft classic lighting, Borderlands-style inked comic outlines, or mesh wireframe.',
  },
  {
    name: 'lighting',
    values: 'gold | frost | fel | ember | void',
    defaultValue: 'gold',
    description: 'Three-point studio lighting rig, rim accent, particle aura tint, and studio backdrop glow.',
  },
  {
    name: 'anim',
    values: 'Stand | Roar | Attack | Cast | Ready | Death',
    defaultValue: 'Stand',
    description: 'Initial skeletal animation clip to play (case-insensitive match against the model clips).',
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
    description: 'Controls HUD density: 1 for full compact pill bar, minimal for Play/Spin/Reset buttons only, or 0 for canvas-only embed.',
  },
  {
    name: 'title',
    values: '1 | 0',
    defaultValue: '1',
    description: 'Shows or hides the subtle top-left model name and category pill.',
  },
  {
    name: 'speed',
    values: '0.25 | 0.5 | 1 | 1.5',
    defaultValue: '1',
    description: 'Skeletal animation playback speed multiplier (accepts values from 0.1 to 3.0).',
  },
];

const POSTMESSAGE_ACTIONS = [
  { action: 'playClip', value: 'string (e.g. "Roar")', description: 'Cross-fades smoothly into a matching animation clip by name.' },
  { action: 'setPaused', value: 'boolean', description: 'Pauses (true) or resumes (false) animation and particle playback.' },
  { action: 'setStyleMode', value: '"classic" | "comic" | "wireframe"', description: 'Switches the live shader and ink outline render mode.' },
  { action: 'setLighting', value: '"gold" | "frost" | "fel" | "ember" | "void"', description: 'Changes the three-point studio lighting rig and aura tint.' },
  { action: 'setTurntable', value: 'boolean', description: 'Turns smooth 360-degree camera auto-orbit on or off.' },
  { action: 'setPedestalVisible', value: 'boolean', description: 'Shows or hides the Carved Titan Sanctuary Plinth.' },
  { action: 'setParticlesEnabled', value: 'boolean', description: 'Enables or disables M2 particle emitters and embers.' },
  { action: 'setSpeed', value: 'number (0.1 to 3.0)', description: 'Adjusts animation playback speed multiplier.' },
  { action: 'resetCamera', value: 'none', description: 'Resets orbit camera position, zoom, and framing to defaults.' },
  { action: 'loadModel', value: 'string | { model, variant, anim, lighting, style }', description: 'Swaps the active 3D model without reloading the iframe.' },
];

const QUICK_START_IFRAME = `<iframe
  src="https://wowcosmos.com/models/embed/?model=arthas-menethil&lighting=frost"
  width="720"
  height="480"
  style="border:0;border-radius:12px;"
  title="Arthas Menethil 3D Model on WoWCosmos"
  loading="lazy"
  allow="fullscreen; accelerometer"
  allowfullscreen
></iframe>`;

const RESPONSIVE_SNIPPET = `<div style="position:relative;width:100%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;">
  <iframe
    src="https://wowcosmos.com/models/embed/?model=the-vindicaar&lighting=gold"
    style="position:absolute;inset:0;width:100%;height:100%;border:0;"
    title="The Vindicaar 3D Model on WoWCosmos"
    loading="lazy"
    allow="fullscreen; accelerometer"
    allowfullscreen
  ></iframe>
</div>`;

const CATALOG_FETCH_SNIPPET = `// Fetch all 1,095+ raid & dungeon boss 3D models (CORS-enabled JSON)
const bossManifest = await fetch('https://models.wowcosmos.com/manifest.json').then(r => r.json());

// Fetch curated heroes, era variants, starships & monuments
const showcase = await fetch('https://models.wowcosmos.com/showcase-manifest.json').then(r => r.json());

// Build an embed URL for any boss JournalEncounterID
const embedUrl = \`https://wowcosmos.com/models/embed/?model=boss-1636&lighting=frost\`;`;

const POSTMESSAGE_SNIPPET = `const iframe = document.getElementById('wow-3d-embed');

// 1. Listen for the ready event once the 3D model finishes loading
window.addEventListener('message', (event) => {
  if (event.origin !== 'https://wowcosmos.com') return;
  if (event.data?.type === 'wowcosmos-3d:ready') {
    console.log('Loaded:', event.data.name, 'Clips:', event.data.animations);
  }
});

// 2. Send live playback, lighting, or model-switching commands
iframe.contentWindow.postMessage(
  { type: 'wowcosmos-3d', action: 'playClip', value: 'Roar' },
  'https://wowcosmos.com'
);

// Swap models dynamically without reloading the iframe
iframe.contentWindow.postMessage(
  { type: 'wowcosmos-3d', action: 'loadModel', value: { model: 'illidan-stormrage', lighting: 'fel' } },
  'https://wowcosmos.com'
);`;

export function renderModelsEmbedDocsPage(origin = productionOrigin, locale = DEFAULT_LOCALE) {
  const canonical = new URL(localizePath(modelsEmbedDocsPath, locale), origin).href;
  const ogImage = new URL(modelsSocialImagePath, origin).href;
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
    'Embed any of {count}+ animated World of Warcraft 3D models on fan sites, guild portals, wikis, and blogs with a single iframe tag, full URL parameter customization, and JavaScript postMessage API.',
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
  <link rel="stylesheet" href="/src/models-embed-docs.css">
  <script type="module" src="/src/analytics.js"></script>
  <script type="module" src="/src/site-nav.js"></script>
  <script type="module" src="/src/models-embed-docs.js"></script>
</head>
<body class="embed-docs-body">
  ${renderSiteHeader({ page: '3D Models', basePath: modelsEmbedDocsPath, locale })}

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
          Drop any of our <strong>${totalUnique3DModels}+ animated World of Warcraft 3D models</strong> (raid bosses, dungeon bosses, iconic heroes, Draenei starships, and Azeroth monuments) into fan sites, guild portals, lore blogs, and wikis with a single HTML <code>&lt;iframe&gt;</code> tag.
        </p>
        <nav class="docs-jump-nav" aria-label="Documentation sections">
          <a class="docs-jump-pill docs-jump-pill--accent" href="#playground">Live Playground</a>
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
              <p>Fixed 720×480 iframe with lazy loading and fullscreen support.</p>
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
        <p>Pick a featured hero, boss, or starship (or enter any <code>boss-&lt;id&gt;</code> or showcase slug), customize the stage, test live <code>postMessage</code> commands, and copy the ready-to-paste HTML.</p>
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
          <div class="playground-frame-shell" data-pg-shell>
            <iframe
              id="playground-embed-frame"
              class="playground-iframe"
              data-pg-iframe
              src="${escape(`${locEmbed}?model=arthas-menethil&lighting=frost`)}"
              title="Live WoWCosmos 3D Embed Preview"
              loading="lazy"
              allow="fullscreen; accelerometer"
              allowfullscreen
            ></iframe>
          </div>

          <div class="playground-pm-bar" role="group" aria-label="Test postMessage commands">
            <span class="playground-pm-label">Test <code>postMessage</code>:</span>
            <button type="button" class="pg-mini-btn" data-pg-cmd="playClip" data-pg-val="Roar">Roar</button>
            <button type="button" class="pg-mini-btn" data-pg-cmd="playClip" data-pg-val="Attack">Attack</button>
            <button type="button" class="pg-mini-btn" data-pg-cmd="playClip" data-pg-val="Cast">Cast</button>
            <button type="button" class="pg-mini-btn" data-pg-cmd="playClip" data-pg-val="Stand">Stand</button>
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
              <button type="button" class="pg-pill" data-pg-size="compact" aria-pressed="false">Compact 560×380</button>
              <button type="button" class="pg-pill" data-pg-size="standard" aria-pressed="true">Standard 720×480</button>
              <button type="button" class="pg-pill" data-pg-size="wide" aria-pressed="false">Wide 960×540</button>
              <button type="button" class="pg-pill" data-pg-size="responsive" aria-pressed="false">Responsive 16:9</button>
            </div>
          </fieldset>

          <fieldset class="pg-group">
            <legend class="pg-label">Background (<code>bg</code>)</legend>
            <div class="pg-pills">
              <button type="button" class="pg-pill" data-pg-bg="studio" aria-pressed="true">Studio</button>
              <button type="button" class="pg-pill" data-pg-bg="transparent" aria-pressed="false">Transparent</button>
              <button type="button" class="pg-pill" data-pg-bg="obsidian" aria-pressed="false">Obsidian</button>
              <button type="button" class="pg-pill" data-pg-bg="custom" aria-pressed="false">Custom Hex</button>
              <input type="color" class="pg-color" data-pg-hex value="#1a1628" aria-label="Custom background hex color">
            </div>
          </fieldset>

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

          <div class="pg-field-row">
            <label class="pg-field">
              <span class="pg-label">Animation (<code>anim</code>)</span>
              <select class="pg-select" data-pg-anim>
                <option value="Stand" selected>Stand</option>
                <option value="Ready">Ready</option>
                <option value="Roar">Roar</option>
                <option value="Attack">Attack</option>
                <option value="Cast">Cast</option>
                <option value="Death">Death</option>
              </select>
            </label>
            <label class="pg-field">
              <span class="pg-label">Speed (<code>speed</code>)</span>
              <select class="pg-select" data-pg-speed>
                <option value="0.25">0.25×</option>
                <option value="0.5">0.5×</option>
                <option value="1" selected>1×</option>
                <option value="1.5">1.5×</option>
              </select>
            </label>
          </div>

          <fieldset class="pg-group">
            <legend class="pg-label">Controls Bar (<code>controls</code>)</legend>
            <div class="pg-pills">
              <button type="button" class="pg-pill" data-pg-controls="1" aria-pressed="true">Full (1)</button>
              <button type="button" class="pg-pill" data-pg-controls="minimal" aria-pressed="false">Minimal</button>
              <button type="button" class="pg-pill" data-pg-controls="0" aria-pressed="false">Hidden (0)</button>
            </div>
          </fieldset>

          <fieldset class="pg-group">
            <legend class="pg-label">Stage Toggles</legend>
            <div class="pg-checks">
              <label class="pg-check"><input type="checkbox" data-pg-opt="turntable" checked> <span>Turntable Spin</span></label>
              <label class="pg-check"><input type="checkbox" data-pg-opt="pedestal" checked> <span>Stone Plinth</span></label>
              <label class="pg-check"><input type="checkbox" data-pg-opt="particles" checked> <span>Particle FX</span></label>
              <label class="pg-check"><input type="checkbox" data-pg-opt="title" checked> <span>Title Badge</span></label>
              <label class="pg-check"><input type="checkbox" data-pg-opt="autoplay" checked> <span>Autoplay</span></label>
            </div>
          </fieldset>
        </aside>
      </div>
    </section>

    <!-- ── 3. COMPLETE URL PARAMETER REFERENCE TABLE ──────────────────── -->
    <section id="parameters" class="docs-section" aria-labelledby="params-heading">
      <div class="docs-section-head">
        <span class="docs-kicker">Query Reference</span>
        <h2 id="params-heading">URL Parameter Reference</h2>
        <p>Append query parameters to <code>https://wowcosmos.com/models/embed/</code>. All parameters are optional; omitting <code>model</code> defaults to <code>arthas-menethil</code>.</p>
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

    <!-- ── 4. FINDING MODEL IDS & PUBLIC JSON CATALOG ─────────────────── -->
    <section id="catalog" class="docs-section" aria-labelledby="catalog-heading">
      <div class="docs-section-head">
        <span class="docs-kicker">Open Catalog</span>
        <h2 id="catalog-heading">Finding Model IDs &amp; Public JSON Manifests</h2>
        <p>Every boss encounter uses its World of Warcraft <strong>JournalEncounterID</strong> prefixed with <code>boss-</code>, while curated heroes, era variants, starships, and monuments use readable slugs.</p>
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
          <h3>Showcase Slugs &amp; Era Variants</h3>
          <p>Use slugs like <code>arthas-paladin</code>, <code>arthas-death-knight</code>, <code>arthas-lich-king</code>, <code>anduin-high-king</code>, <code>sylvanas-banshee-queen</code>, <code>the-vindicaar</code>, <code>the-exodar</code>, or <code>dalaran</code>. Short aliases such as <code>lich-king</code> and <code>vindicaar</code> resolve automatically.</p>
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

    <!-- ── 5. JAVASCRIPT POSTMESSAGE CONTROL API ──────────────────────── -->
    <section id="api" class="docs-section" aria-labelledby="api-heading">
      <div class="docs-section-head">
        <span class="docs-kicker">Programmatic Control</span>
        <h2 id="api-heading">JavaScript <code>postMessage</code> Control API</h2>
        <p>Drive animations, lighting, render modes, or swap 3D models dynamically from your host page without reloading the iframe.</p>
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

    <!-- ── 6. ATTRIBUTION & EMBEDDING GUIDELINES ──────────────────────── -->
    <section id="guidelines" class="docs-section docs-guidelines" aria-labelledby="guidelines-heading">
      <div class="docs-section-head">
        <span class="docs-kicker">Community &amp; Attribution</span>
        <h2 id="guidelines-heading">Attribution &amp; Embedding Guidelines</h2>
      </div>
      <div class="docs-info-grid">
        <article class="docs-info-card">
          <h3>Free for Fan Sites, Guilds &amp; Creators</h3>
          <p>WoWCosmos 3D embeds are free to use on World of Warcraft fan sites, guild portals, lore blogs, wikis, raid guides, and creator companion pages with no API key required. Please keep the unobtrusive <strong>View on WoWCosmos ↗</strong> badge visible and unobstructed.</p>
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
      </nav>
    </div>
  </footer>
</body>
</html>\n`;
}
