import { escape } from '../src/cartography.js';
import {
  alternateLinksHtml,
  DEFAULT_LOCALE,
  localizePath,
  tr,
} from '../src/i18n.js';
import { modelsEmbedPath, modelsPath } from '../src/library-paths.js';

const productionOrigin = 'https://wowcosmos.com';

const lightingSwatches = [
  { key: 'neutral', label: 'Colour Lighting Off (Neutral)', color: '#e2e8f0' },
  { key: 'gold', label: 'Azeroth Gold', color: '#efc98e' },
  { key: 'frost', label: 'Icecrown Frost', color: '#7dd3fc' },
  { key: 'fel', label: 'Fel Emerald', color: '#4ade80' },
  { key: 'ember', label: 'Firelands Ember', color: '#fb923c' },
  { key: 'void', label: 'Void Amethyst', color: '#c084fc' },
];

export function renderModelsEmbedPage(origin = productionOrigin, locale = DEFAULT_LOCALE) {
  const canonical = new URL(localizePath(modelsEmbedPath, locale), origin).href;
  const watchBaseUrl = new URL(localizePath(modelsPath, locale), productionOrigin);
  watchBaseUrl.searchParams.set('model', 'arthas-menethil');

  const title = tr('WoWCosmos 3D Model Embed Player', locale);
  const description = tr(
    'Interactive frameless 3D World of Warcraft model embed player powered by WoWCosmos.',
    locale,
  );

  return `<!doctype html>
<html lang="${escape(locale)}" class="embed-html">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex, follow">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${escape(canonical)}">
${alternateLinksHtml(modelsEmbedPath, origin).join('\n')}
  <link rel="icon" href="/brand/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="/brand/icon.svg" type="image/svg+xml" sizes="any">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=DM+Sans:wght@400;500;600;700&display=swap">
  <link rel="stylesheet" href="/src/models-embed.css">
  <script type="module" src="/src/models-embed.js"></script>
</head>
<body class="embed-body">
  <main
    class="embed-stage"
    data-embed-stage
    data-locale="${escape(locale)}"
    data-models-origin="${escape(productionOrigin)}"
    data-models-path="${escape(localizePath(modelsPath, locale))}"
    data-bg="obsidian"
    data-lighting="gold"
    data-controls="1"
    data-title="1"
    data-embed-mobile-controls="closed"
    data-label-loading="${escape(tr('Loading 3D model...', locale))}"
    data-label-error="${escape(tr('Could not load this 3D model.', locale))}"
    data-label-webgl-error="${escape(tr('3D viewing needs WebGL. Enable hardware acceleration or try another browser.', locale))}"
    data-label-play="${escape(tr('Play animation', locale))}"
    data-label-pause="${escape(tr('Pause animation', locale))}"
    data-label-enter-fs="${escape(tr('Enter full screen', locale))}"
    data-label-exit-fs="${escape(tr('Exit full screen', locale))}"
    data-label-hero="${escape(tr('Hero', locale))}"
    data-label-weapon="${escape(tr('Weapon', locale))}"
    data-label-armor="${escape(tr('Armor', locale))}"
    data-label-item="${escape(tr('Item', locale))}"
    data-label-starship="${escape(tr('Vehicle', locale))}"
    data-label-monument="${escape(tr('Monument', locale))}"
    data-label-raid="${escape(tr('Raid Boss', locale))}"
    data-label-dungeon="${escape(tr('Dungeon Boss', locale))}"
    aria-label="${escape(tr('Interactive 3D Model Viewer', locale))}"
  >
    <div class="embed-glow" aria-hidden="true"></div>
    <div class="embed-canvas-host" data-embed-canvas></div>

    <div class="embed-overlay embed-loading" data-embed-loading role="status" aria-live="polite">
      <div class="embed-spinner" aria-hidden="true"></div>
      <span data-embed-loading-text>${escape(tr('Loading 3D model...', locale))}</span>
    </div>

    <div class="embed-overlay embed-error" data-embed-error hidden role="alert">
      <p data-embed-error-text>${escape(tr('Could not load this 3D model.', locale))}</p>
      <button type="button" class="embed-retry-btn" data-embed-retry>${escape(tr('Retry', locale))}</button>
    </div>

    <div class="embed-title-pill" data-embed-title-pill>
      <span class="embed-title-cat" data-embed-cat>${escape(tr('Hero', locale))}</span>
      <span class="embed-title-name" data-embed-name>Arthas Menethil (The Lich King)</span>
    </div>

    <a
      class="embed-brand-badge"
      data-embed-brand
      href="${escape(watchBaseUrl.href)}"
      target="_blank"
      rel="noopener noreferrer"
      title="${escape(tr('View on WoWCosmos', locale))}"
    >
      <span class="embed-brand-kicker">${escape(tr('Powered by', locale))}</span>
      <span class="embed-brand-divider" aria-hidden="true"></span>
      <img class="embed-brand-logo" src="/src/brand-masthead.webp" width="84" height="28" alt="WoWCosmos">
      <svg class="embed-brand-arrow" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10"/>
      </svg>
    </a>

    <div class="embed-mobile-bar" data-embed-mobile-bar role="toolbar" aria-label="${escape(tr('Quick 3D viewer controls', locale))}">
      <button type="button" class="embed-ctrl-btn embed-ctrl-btn--play" data-embed-mobile-play aria-label="${escape(tr('Pause animation', locale))}" title="${escape(tr('Play / Pause (Space)', locale))}">
        <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M5 4h3.5v12H5V4Zm6.5 0H15v12h-3.5V4Z"/></svg>
      </button>
      <button
        type="button"
        class="embed-pill embed-controls-toggle"
        data-embed-controls-toggle
        aria-expanded="false"
        aria-controls="embed-controls-full"
      >
        <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <path d="M3.5 6h13M3.5 10h13M3.5 14h13"/>
          <circle cx="7" cy="6" r="1.4" fill="currentColor" stroke="none"/>
          <circle cx="13" cy="10" r="1.4" fill="currentColor" stroke="none"/>
          <circle cx="8.5" cy="14" r="1.4" fill="currentColor" stroke="none"/>
        </svg>
        <span>${escape(tr('Controls', locale))}</span>
      </button>
    </div>

    <div class="embed-controls" id="embed-controls-full" data-embed-controls="full" role="toolbar" aria-label="${escape(tr('3D viewer controls', locale))}">
      <div class="embed-controls-head">
        <span class="embed-controls-title">${escape(tr('Controls', locale))}</span>
        <button
          type="button"
          class="embed-ctrl-btn embed-controls-close"
          data-embed-controls-close
          aria-label="${escape(tr('Close controls', locale))}"
          title="${escape(tr('Close controls (Esc)', locale))}"
        >
          <span aria-hidden="true">&#x2715;</span>
        </button>
      </div>
      <button type="button" class="embed-ctrl-btn embed-ctrl-btn--play" data-embed-play aria-label="${escape(tr('Pause animation', locale))}" title="${escape(tr('Play / Pause (Space)', locale))}">
        <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M5 4h3.5v12H5V4Zm6.5 0H15v12h-3.5V4Z"/></svg>
      </button>

      <label class="embed-select-wrap" data-embed-anim-wrap>
        <span class="sr-only">${escape(tr('Animation clip', locale))}</span>
        <select class="embed-select" data-embed-anim aria-label="${escape(tr('Animation clip', locale))}"></select>
      </label>

      <span class="embed-sep" aria-hidden="true"></span>

      <div class="embed-btn-group" role="group" aria-label="${escape(tr('Render style', locale))}">
        <button type="button" class="embed-pill" data-embed-style="classic" aria-pressed="true">${escape(tr('Classic', locale))}</button>
        <button type="button" class="embed-pill" data-embed-style="comic" aria-pressed="false">${escape(tr('Comic', locale))}</button>
        <button type="button" class="embed-pill" data-embed-style="wireframe" aria-pressed="false">${escape(tr('Wire', locale))}</button>
      </div>

      <span class="embed-sep" aria-hidden="true"></span>

      <div class="embed-swatch-group" role="group" aria-label="${escape(tr('Lighting preset', locale))}">
        ${lightingSwatches.map(swatch => `
        <button
          type="button"
          class="embed-swatch"
          data-embed-lighting="${escape(swatch.key)}"
          aria-pressed="${swatch.key === 'gold' ? 'true' : 'false'}"
          aria-label="${escape(tr(swatch.label, locale))}"
          title="${escape(tr(swatch.label, locale))}"
          style="--swatch:${swatch.color}"
        ></button>`).join('')}
      </div>

      <span class="embed-sep" aria-hidden="true"></span>

      <button type="button" class="embed-pill" data-embed-plinth aria-pressed="true" title="${escape(tr('Cycle 3D plinth mode (Themed / Simple / None)', locale))}">${escape(tr('Plinth', locale))}</button>
      <button type="button" class="embed-pill" data-embed-spin aria-pressed="true" title="${escape(tr('Toggle turntable spin', locale))}">${escape(tr('Spin', locale))}</button>
      <button type="button" class="embed-pill" data-embed-fx aria-pressed="true" title="${escape(tr('Toggle particle FX', locale))}">FX</button>

      <button type="button" class="embed-ctrl-btn" data-embed-reset aria-label="${escape(tr('Reset camera', locale))}" title="${escape(tr('Reset camera (R)', locale))}">
        <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4.5 10a5.5 5.5 0 1 0 1.4-3.7L4 8.2M4 4.5v3.7h3.7"/>
        </svg>
      </button>

      <button type="button" class="embed-ctrl-btn" data-embed-fs aria-pressed="false" aria-label="${escape(tr('Enter full screen', locale))}" title="${escape(tr('Full screen (F)', locale))}">
        <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3.5 7.5v-4h4M16.5 7.5v-4h-4M3.5 12.5v4h4M16.5 12.5v4h-4"/>
        </svg>
      </button>
    </div>

    <div class="embed-controls-minimal" data-embed-controls="minimal" hidden role="toolbar" aria-label="${escape(tr('3D viewer controls', locale))}">
      <button type="button" class="embed-ctrl-btn embed-ctrl-btn--play" data-embed-min-play aria-label="${escape(tr('Pause animation', locale))}" title="${escape(tr('Play / Pause', locale))}">
        <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M5 4h3.5v12H5V4Zm6.5 0H15v12h-3.5V4Z"/></svg>
      </button>
      <button type="button" class="embed-pill" data-embed-min-spin aria-pressed="true" title="${escape(tr('Toggle spin', locale))}">${escape(tr('Spin', locale))}</button>
      <button type="button" class="embed-ctrl-btn" data-embed-min-reset aria-label="${escape(tr('Reset camera', locale))}" title="${escape(tr('Reset camera', locale))}">
        <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4.5 10a5.5 5.5 0 1 0 1.4-3.7L4 8.2M4 4.5v3.7h3.7"/>
        </svg>
      </button>
    </div>
  </main>
</body>
</html>\n`;
}
