import { escape } from '../src/cartography.js';
import {
  alternateLinksHtml,
  DEFAULT_LOCALE,
  localizePath,
  ogLocaleMetaHtml,
  tr,
} from '../src/i18n.js';
import { atlasRootPath, spacePath } from '../src/library-paths.js';
import { STAR_SYSTEMS } from '../src/space-sim/cosmos-data.js';
import { getSectorThreat } from '../src/space-sim/sector-threat.js';
import { formatTemplate } from './catalogue-page.js';
import { SOCIAL_CARD_HEIGHT, SOCIAL_CARD_WIDTH } from './render-social-card.js';

const productionOrigin = 'https://wowcosmos.com';
export { spacePath };
export const spaceSocialImagePath = '/social/space.png';

export function renderSpacePage(origin = productionOrigin, locale = DEFAULT_LOCALE) {
  const canonical = new URL(localizePath(spacePath, locale), origin).href;
  const homeUrl = new URL(localizePath('/', locale), origin).href;
  const ogImage = new URL(spaceSocialImagePath, origin).href;
  const locAtlas = localizePath(atlasRootPath, locale);
  const locSpace = localizePath(spacePath, locale);
  const openingSector = STAR_SYSTEMS.find(({ id }) => id === 'azeroth-system');
  const openingThreat = getSectorThreat(openingSector.threatLevel);

  const title = formatTemplate(
    'space.meta.title',
    'Great Dark Beyond · 3D Warcraft Space Flight Simulator · WoWCosmos',
    undefined,
    locale,
  );
  const description = formatTemplate(
    'space.meta.description',
    'Pilot iconic Warcraft starships across Azeroth, Argus, Outland, Draenor, and K’aresh in a 3D browser space flight simulator. Dogfight the Burning Legion, warp through cosmic star systems, and switch seamlessly between 3rd-person flight and a live 3D cockpit.',
    undefined,
    locale,
  );
  const keywords = formatTemplate(
    'space.meta.keywords',
    'Great Dark Beyond, World of Warcraft space simulator, Warcraft 3D flight game, The Vindicaar, The Fel Hammer, Tempest Keep, Azeroth orbit, Argus, WoWCosmos',
    undefined,
    locale,
  );
  const imageAlt = formatTemplate(
    'space.meta.imageAlt',
    'Great Dark Beyond 3D Warcraft space flight simulator on WoWCosmos',
    undefined,
    locale,
  );

  const breadcrumbId = `${canonical}#breadcrumbs`;
  const linkedData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['WebApplication', 'VideoGame'],
        '@id': `${canonical}#game`,
        name: tr('Great Dark Beyond · Warcraft Cosmos Flight Simulator', locale),
        url: canonical,
        description,
        applicationCategory: 'GameApplication',
        genre: ['Space Flight Simulator', 'Action', 'Sci-Fi Fantasy'],
        operatingSystem: 'Web',
        inLanguage: locale,
        isAccessibleForFree: true,
        image: ogImage,
        breadcrumb: { '@id': breadcrumbId },
        publisher: {
          '@type': 'Organization',
          name: 'WoWCosmos',
          url: homeUrl,
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'WoWCosmos', item: homeUrl },
          { '@type': 'ListItem', position: 2, name: tr('Great Dark Beyond', locale), item: canonical },
        ],
      },
    ],
  };

  return `<!doctype html>
<html lang="${escape(locale)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#050711">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="keywords" content="${escape(keywords)}">
  <link rel="canonical" href="${escape(canonical)}">
${alternateLinksHtml(spacePath, origin).join('\n')}
  <link rel="describedby" href="/llms.txt">
  <link rel="icon" href="/brand/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="/brand/icon-32.png" type="image/png" sizes="32x32">
  <link rel="icon" href="/brand/icon.svg" type="image/svg+xml" sizes="any">
  <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" sizes="180x180">
  <link rel="manifest" href="/brand/site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=DM+Sans:wght@400;500;600;700&display=swap">
  <meta property="og:type" content="website">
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
  <script>(function(){try{var p=new URLSearchParams(location.search);var f=p.get('fromOrbit');if(f==='1'||f==='true'){var d=document.documentElement;d.dataset.orbitAscending='true';var h=sessionStorage.getItem('wowcosmos-orbital-handoff');if(h){var o=JSON.parse(h);if(o&&o.color&&Date.now()-Number(o.at||0)<20000)d.style.setProperty('--orbit-boot-color',String(o.color));}}}catch(e){}})();</script>
  <link rel="stylesheet" href="/src/space-sim/space-sim.css">
  <script type="module" src="/src/analytics.js"></script>
  <script type="module" src="/src/space-sim/main.js"></script>
</head>
<body class="space-body">
  <main
    id="space-sim-root"
    class="space-sim-root"
    data-space-root
    data-phase="loading"
    data-camera="third"
    data-locale="${escape(locale)}"
    data-atlas-href="${escape(locAtlas)}"
    data-space-path="${escape(locSpace)}"
    data-home-href="${escape(localizePath('/', locale))}"
  >
    <!-- Live 3D WebGL Viewport -->
    <div class="space-viewport" data-space-viewport role="region" aria-label="${escape(tr('Great Dark Beyond 3D Cosmos Viewport', locale))}"></div>

    <!-- Screen Vignette, Low-Atmosphere Entry Glow & Damage / Warp Flash Layer -->
    <div class="space-screen-fx" data-space-fx aria-hidden="true"></div>
    <div class="space-atmo-fx" data-atmo-fx aria-hidden="true"></div>
    <div class="space-orbital-transition" data-orbital-transition data-mode="" hidden role="status" aria-live="polite">
      <div class="space-orb-fx-glow" aria-hidden="true"></div>
      <div class="space-orb-fx-streaks" aria-hidden="true"></div>
      <div class="space-orb-fx-vignette" aria-hidden="true"></div>
      <div class="space-orb-fx-readout">
        <span class="space-orb-fx-kicker" data-orbital-transition-kicker>ATMOSPHERIC RE-ENTRY</span>
        <strong class="space-orb-fx-title" data-orbital-transition-title>HEAT SHIELDS NOMINAL</strong>
        <span class="space-orb-fx-sub" data-orbital-transition-sub></span>
      </div>
    </div>

    <!-- ── SCREEN 1: LOADING SCREEN ────────────────────────────────── -->
    <section class="space-overlay space-loader" data-space-loader aria-label="${escape(tr('Loading Great Dark Beyond', locale))}">
      <div class="space-loader-card">
        <img class="space-logo space-logo--loader" src="/src/space-sim-logo.webp" alt="Great Dark Beyond — Warcraft Cosmos Simulator" width="520" height="220">
        <div class="space-loader-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-loader-bar>
          <div class="space-loader-fill" data-loader-fill></div>
        </div>
        <p class="space-loader-status" data-loader-status>${escape(tr('Igniting Astrolabe Starfield...', locale))}</p>
        <p class="space-loader-tip" data-loader-tip>${escape(tr('Tip: Press V at any time to switch between 3rd-Person Chase and the live 3D Cockpit.', locale))}</p>
      </div>
    </section>

    <!-- ── SCREEN 2: TITLE & STARSHIP HANGAR ───────────────────────── -->
    <section class="space-overlay space-menu" data-space-menu hidden aria-label="${escape(tr('Starship Hangar & Mission Launch', locale))}">
      <header class="space-menu-header">
        <img class="space-logo space-logo--menu" src="/src/space-sim-logo.webp" alt="Great Dark Beyond — Warcraft Cosmos Simulator" width="460" height="195">
        <div class="space-menu-top-actions">
          <div class="space-quality-group" role="group" aria-label="${escape(tr('Graphics quality preset', locale))}">
            <button type="button" class="space-chip" data-quality="ultra" aria-pressed="false">Ultra</button>
            <button type="button" class="space-chip" data-quality="high" aria-pressed="true">High</button>
            <button type="button" class="space-chip" data-quality="mobile" aria-pressed="false">Low</button>
          </div>
          <a class="space-btn space-btn--ghost space-btn--sm" href="${escape(locAtlas)}">
            <span aria-hidden="true">←</span>
            <span>${escape(tr('Return to Atlas', locale))}</span>
          </a>
        </div>
      </header>

      <div class="space-hangar-layout">
        <!-- Left Panel: Starship Roster -->
        <aside class="space-glass-panel space-ornate-panel space-roster-panel" aria-label="${escape(tr('Select starship', locale))}">
          <img class="space-panel-crest" src="/src/space-sim/ui/vindicaar-crest.webp" alt="" aria-hidden="true" width="210" height="58">
          <div class="space-panel-head">
            <span class="space-kicker">${escape(tr('Warcraft Fleet Registry', locale))}</span>
            <span class="space-discovery-count" data-atlas-count>0 Atlas Ships</span>
          </div>
          <div class="space-ship-list" data-ship-list role="listbox" aria-label="${escape(tr('Playable starships', locale))}"></div>
        </aside>

        <!-- Center Stage Spacer (live 3D rotating ship renders behind) -->
        <div class="space-hangar-stage-hint" data-hangar-stage-hint aria-hidden="true">
          <span>Drag to inspect vessel · Scroll to zoom</span>
        </div>

        <!-- Right Panel: Active Ship Dossier & Stats -->
        <aside class="space-glass-panel space-ornate-panel space-dossier-panel" tabindex="0" aria-label="${escape(tr('Selected starship telemetry', locale))}">
          <img class="space-panel-crest" src="/src/space-sim/ui/vindicaar-crest.webp" alt="" aria-hidden="true" width="210" height="58">
          <div class="space-ship-header">
            <div>
              <span class="space-faction-tag" data-ship-faction>Army of the Light</span>
              <h1 class="space-ship-name" data-ship-name>The Vindicaar</h1>
              <p class="space-ship-class" data-ship-class>Lightforged Dimensional Vessel</p>
            </div>
            <span class="space-atlas-badge" data-ship-atlas-badge hidden>Atlas Discovered</span>
          </div>

          <p class="space-ship-lore" data-ship-lore></p>

          <dl class="space-stat-bars" data-ship-stats>
            <div class="space-stat-row">
              <dt>Speed</dt>
              <dd><div class="space-bar"><span data-stat-speed></span></div></dd>
            </div>
            <div class="space-stat-row">
              <dt>Agility</dt>
              <dd><div class="space-bar"><span data-stat-agility></span></div></dd>
            </div>
            <div class="space-stat-row">
              <dt>Firepower</dt>
              <dd><div class="space-bar"><span data-stat-firepower></span></div></dd>
            </div>
            <div class="space-stat-row">
              <dt>Shields</dt>
              <dd><div class="space-bar"><span data-stat-shields></span></div></dd>
            </div>
          </dl>

          <div class="space-ultimate-box">
            <span class="space-kicker">Signature Ultimate [X]</span>
            <strong data-ship-ultimate-name>Light’s Judgment</strong>
            <p data-ship-ultimate-desc></p>
          </div>
        </aside>
      </div>

      <footer class="space-menu-footer">
        <div class="space-controls-strip" aria-hidden="true">
          <span><kbd>Mouse</kbd> Steer</span>
          <span><kbd>W/S</kbd> Thrust</span>
          <span><kbd>A/D</kbd> Turn</span>
          <span><kbd>Q/E</kbd> Roll</span>
          <span><kbd>Shift</kbd> Boost</span>
          <span><kbd>LMB</kbd> Fire</span>
          <span><kbd>RMB/R</kbd> Missile</span>
          <span><kbd>X</kbd> Ultimate</span>
          <span><kbd>F</kbd> Scan</span>
          <span><kbd>V</kbd> Cockpit</span>
          <span><kbd>M</kbd> Star Map</span>
        </div>
        <div class="space-launch-actions">
          <button type="button" class="space-btn space-btn--ghost" data-space-first-flight aria-haspopup="dialog" aria-controls="space-first-flight-dialog">
            <span>${escape(tr('First flight', locale))}</span>
          </button>
          <button type="button" class="space-btn space-btn--ghost space-btn--cockpit" data-hangar-cockpit-toggle aria-pressed="false">
            <svg class="space-btn-svg-icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
              <path d="M2.5 11.5C3.5 6.8 6.4 4.5 10 4.5s6.5 2.3 7.5 7l-2.2 3H4.7l-2.2-3Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
              <path d="M5.5 11.2 10 8.5l4.5 2.7M10 4.5v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
            </svg>
            <span data-hangar-cockpit-label>Inspect Bridge Interior</span>
          </button>
          <button type="button" class="space-btn space-btn--ghost" data-open-talents>
            <span>Talents &amp; Forge</span>
            <span class="space-badge-pip" data-hangar-tp-badge hidden>1</span>
          </button>
          <button type="button" class="space-btn space-btn--ghost" data-open-arena="sortie">
            <span>Daily Sortie</span>
          </button>
          <button type="button" class="space-btn space-btn--cyan" data-open-arena="mp">
            <span>Online Dogfight</span>
          </button>
          <button type="button" class="space-btn space-btn--gold space-btn--lg" data-launch-cosmos>
            <span>${escape(tr('Launch Into The Cosmos', locale))}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </footer>
    </section>

    <!-- ── SCREEN 3: CINEMATIC INTRO OVERLAY ───────────────────────── -->
    <section class="space-cinematic" data-space-cinematic hidden aria-label="${escape(tr('Orbital Cinematic Intro', locale))}">
      <div class="space-letterbox space-letterbox--top"></div>
      <div class="space-cinematic-caption">
        <div class="space-cinematic-voice" data-cinematic-voice aria-hidden="true">
          <span class="space-voice-bars"><i></i><i></i><i></i><i></i></span>
          <span>ASTRAL CHRONICLE NARRATION</span>
        </div>
        <span class="space-cinematic-kicker" data-cinematic-kicker>AZEROTH HIGH ORBIT</span>
        <p class="space-cinematic-line" data-cinematic-line>Legion warp signatures detected beyond the White Lady...</p>
      </div>
      <button type="button" class="space-btn space-btn--ghost space-cinematic-skip" data-cinematic-skip>
        <span>${escape(tr('Skip Intro', locale))}</span>
        <kbd>Space</kbd>
      </button>
      <div class="space-letterbox space-letterbox--bottom"></div>
    </section>

    <!-- ── SCREEN 4: IN-FLIGHT DIEGETIC HUD ────────────────────────── -->
    <section class="space-hud" data-space-hud hidden aria-label="${escape(tr('Flight Instruments and Combat HUD', locale))}">
      <!-- 3D Projected Markers Layer (Target Lock, Lead Pip, Off-Screen Arrows, Planet Beacons, Relics) -->
      <div class="space-markers-layer" data-markers-layer aria-hidden="true"></div>

      <!-- Dynamic Mouse-Aim Flight Vector Tether & Cursor Ring -->
      <svg class="space-aim-tether-svg" data-aim-tether-svg aria-hidden="true">
        <line class="space-aim-tether-line" data-aim-tether-line x1="50%" y1="50%" x2="50%" y2="50%"/>
      </svg>
      <div class="space-aim-cursor" data-aim-cursor hidden aria-hidden="true"></div>

      <!-- Center Astral Gun-Sight Reticle + Hitmarker + Directional Incoming-Threat Arc -->
      <div class="space-reticle" data-reticle aria-hidden="true">
        <div class="space-hud-threat-arc" data-hud-threat-arc>
          <svg viewBox="0 0 160 160" width="156" height="156">
            <path class="threat-arc-glow" d="M 48 16 A 70 70 0 0 1 112 16"/>
            <path class="threat-arc-core" d="M 52 18 A 68 68 0 0 1 108 18"/>
            <polygon class="threat-arc-arrow" points="80,4 75,13 85,13"/>
          </svg>
        </div>
        <svg viewBox="0 0 96 96" width="84" height="84">
          <circle class="reticle-ring-outer" cx="48" cy="48" r="34"/>
          <circle class="reticle-ring" cx="48" cy="48" r="22"/>
          <path class="reticle-ticks" d="M48 6 V16 M48 80 V90 M6 48 H16 M80 48 H90"/>
          <path class="reticle-chevrons" d="M29 36 L23 48 L29 60 M67 36 L73 48 L67 60"/>
          <circle class="reticle-dot" cx="48" cy="48" r="2.2"/>
        </svg>
        <svg class="space-hud-hitmarker" data-hud-hitmarker data-hit-type="hull" viewBox="0 0 96 96" width="84" height="84">
          <path class="hitmarker-primary" d="M32 32 L41 41 M64 32 L55 41 M32 64 L41 55 M64 64 L55 55"/>
          <path class="hitmarker-outer" d="M23 23 L31 31 M73 23 L65 31 M23 73 L31 65 M73 73 L65 65"/>
        </svg>
      </div>

      <!-- Top Header: Ornate Sector Compass + Quick Actions -->
      <header class="space-hud-top">
        <div class="space-hud-left-cluster">
          <button type="button" class="space-hud-pill-btn" data-open-hangar title="Return to Hangar">Hangar</button>
          <a class="space-hud-pill-btn" href="${escape(locAtlas)}" title="Return to WoWCosmos Atlas">Atlas</a>
          <button type="button" class="space-hud-pill-btn space-hud-pill-btn--mode" data-toggle-steer aria-pressed="true" title="Toggle Mouse-Aim Flight / Free-Cam [Tab]">
            <span data-steer-label>Mouse Aim</span><span class="space-kbd-hint"> [Tab]</span>
          </button>
          <span class="space-fps-pill" data-fps-pill hidden>60 FPS</span>
        </div>

        <div class="space-compass-wrap">
          <img class="space-compass-crest" src="/src/space-sim/ui/vindicaar-crest.webp" alt="" aria-hidden="true" width="144" height="40">
          <div class="space-sector-title">
            <span class="space-sector-name" data-hud-sector>AZEROTH SYSTEM</span>
            <span class="space-sector-sub" data-hud-nearest>Orbiting Azeroth</span>
          </div>
          <div class="space-compass-bar" aria-hidden="true">
            <div class="space-compass-ticks" data-hud-compass>N · · · E · · · S · · · W</div>
            <div class="space-compass-caret"></div>
          </div>
        </div>

        <div class="space-hud-right-cluster">
          <button type="button" class="space-hud-pill-btn space-hud-pill-btn--talents" data-open-talents title="Pilot Talents &amp; Ship Upgrade Forge [K]">
            <span>Talents</span><span class="space-kbd-hint"> [K]</span>
            <span class="space-badge-pip" data-hud-tp-badge hidden>1</span>
          </button>
          <button type="button" class="space-hud-pill-btn space-hud-pill-btn--arena" data-open-arena="mp" title="Online Dogfight Arena &amp; Daily Sortie [L]">
            <span>Arena</span><span class="space-kbd-hint"> [L]</span>
          </button>
          <button type="button" class="space-hud-pill-btn" data-toggle-camera title="Toggle 3D Cockpit / 3rd Person [V]">
            <span data-camera-label>Cockpit</span><span class="space-kbd-hint"> [V]</span>
          </button>
          <button type="button" class="space-hud-pill-btn space-hud-pill-btn--gold" data-open-starmap title="Open Fel Hammer Star Map [M]">
            <img class="space-btn-mini-icon" src="/src/space-sim/ui/icon-warp.webp" alt="" aria-hidden="true" width="18" height="18">
            <span>Map</span><span class="space-kbd-hint"> [M]</span>
          </button>
          <button type="button" class="space-hud-icon-btn" data-toggle-photo title="Cinematic Photo Mode [P]" aria-label="Photo Mode">📷</button>
          <button type="button" class="space-hud-icon-btn" data-toggle-audio aria-pressed="true" title="Toggle Audio">🔊</button>
          <button type="button" class="space-hud-icon-btn" data-open-settings title="Settings & Controls [Esc]">⚙</button>
        </div>
      </header>

      <!-- Capital Ship Boss Encounter Bar (shown automatically when a sector dreadnought is engaged) -->
      <section class="space-boss-bar" data-boss-bar hidden aria-label="Capital Ship Boss Telemetry">
        <div class="space-boss-head">
          <div class="space-boss-ident">
            <strong class="space-boss-name" data-boss-name>KIL'JAEDEN'S WRATH</strong>
            <span class="space-boss-title" data-boss-title>Burning Legion Command Dreadnought</span>
          </div>
          <span class="space-boss-phase" data-boss-phase>PHASE 1 · SHIELDS UP</span>
        </div>
        <div class="space-boss-bars">
          <div class="space-boss-track space-boss-track--shield"><div class="space-boss-fill" data-boss-shield-fill></div></div>
          <div class="space-boss-track space-boss-track--hull"><div class="space-boss-fill" data-boss-hull-fill></div></div>
        </div>
        <div class="space-boss-subsystems" data-boss-subsystems></div>
      </section>

      <!-- Low-Atmosphere / Low-Orbit Altitude Telemetry Pill -->
      <div class="space-low-orbit-pill" data-low-orbit-pill hidden role="status" aria-live="polite">
        <span class="space-low-orbit-dot"></span>
        <strong data-low-orbit-label>LOW ORBIT · AZEROTH</strong>
        <span data-low-orbit-alt>ALT 82 KM</span>
      </div>

      <!-- Wingman Radio Callout Toast (Upper-Left, Non-Blocking) -->
      <aside class="space-wingman-toast" data-wingman-toast hidden role="status" aria-live="polite">
        <span class="space-wingman-signal" aria-hidden="true"><i></i><i></i><i></i></span>
        <div class="space-wingman-copy">
          <strong class="space-wingman-speaker" data-wingman-speaker>EXARCH MALADAAR</strong>
          <span class="space-wingman-line" data-wingman-line>"Engaging Legion wing!"</span>
        </div>
      </aside>

      <!-- Multiplayer Arena Kill Feed & Live Scoreboard (shown only in Online Dogfight) -->
      <div class="space-mp-killfeed" data-mp-killfeed hidden aria-live="polite"></div>
      <aside class="space-mp-panel" data-mp-panel hidden aria-label="Online Dogfight Scoreboard">
        <div class="space-mp-head">
          <span class="space-mp-live-dot"></span>
          <strong data-mp-room-label>AZEROTH ORBIT</strong>
          <span class="space-mp-transport" data-mp-transport role="status"></span>
        </div>
        <ol class="space-mp-board" data-mp-board></ol>
        <div class="space-mp-comms" data-mp-comms></div>
        <button type="button" class="space-btn space-btn--ghost space-btn--xs" data-mp-leave>Leave Arena</button>
      </aside>

      <!-- Compact Mobile Telemetry Strip (shown below top bar on mobile viewports) -->
      <div class="space-mobile-telemetry" data-mobile-telemetry aria-label="Flight vitals">
        <div class="space-mob-meter space-mob-stat--shd">
          <span>SHD <strong data-mob-shield>100%</strong></span>
          <div class="space-mob-bar"><i data-mob-shield-bar></i></div>
        </div>
        <div class="space-mob-meter space-mob-stat--hull">
          <span>HULL <strong data-mob-hull>100%</strong></span>
          <div class="space-mob-bar"><i data-mob-hull-bar></i></div>
        </div>
        <span class="space-mob-stat space-mob-stat--spd"><strong data-mob-speed>0</strong> <small data-mob-speed-unit>M/S</small></span>
      </div>

      <!-- Top-Right Ornate Mission & Quest Directive Card -->
      <aside class="space-mission-card" data-mission-card aria-label="${escape(tr('Active Mission Objective', locale))}">
        <div class="space-mission-head">
          <span class="space-kicker" data-mission-tag>COSMIC DIRECTIVE</span>
          <span class="space-score-badge" data-hud-score>0 PTS</span>
        </div>
        <h2 class="space-mission-title" data-mission-title>Defend Azeroth Orbit</h2>
        <p class="space-mission-obj" data-mission-obj>Intercept the Burning Legion vanguard approaching the White Lady.</p>
        <div class="space-mission-meta">
          <span class="space-exploration-stat" data-hud-exploration>0 Scanned · 0 Relics</span>
          <span class="space-mission-step" data-mission-step>0 / 1</span>
        </div>
        <div class="space-mission-progress">
          <div class="space-mission-progress-fill" data-mission-fill></div>
        </div>
      </aside>

      <!-- Event Banner (Wave Clear, Warp Arrival, System Discovered, Relic Collected) -->
      <div class="space-banner" data-hud-banner hidden role="status" aria-live="polite">
        <img class="space-banner-crest" src="/src/space-sim/ui/vindicaar-crest.webp" alt="" aria-hidden="true" width="160" height="44">
        <span class="space-banner-kicker" data-banner-kicker>WARP COMPLETE</span>
        <strong class="space-banner-title" data-banner-title>Entered Argus System</strong>
      </div>

      <!-- Orbital Lore Landmark Scan + Atmospheric Descent Action Bar -->
      <div class="space-orbit-actions" data-orbit-actions>
        <button type="button" class="space-scan-prompt" data-scan-prompt hidden>
          <span class="space-scan-dot"></span>
          <span data-scan-label>Press [F] to Scan Azeroth</span>
        </button>
        <button type="button" class="space-descent-prompt" data-descent-prompt hidden>
          <span class="space-descent-dot"></span>
          <span data-descent-label>Enter Atmosphere [Enter]</span>
        </button>
      </div>

      <!-- Bottom Ornate Vindicaar Flight & Weapons Console (minimized cleanly in 1st-person cockpit mode) -->
      <footer class="space-hud-bottom" data-hud-bottom>
        <div class="space-telemetry-group space-telemetry-group--vitals">
          <div class="space-meter space-meter--shield">
            <div class="space-meter-head"><span>SHIELD</span><strong data-hud-shield-val>100%</strong></div>
            <div class="space-meter-track"><div class="space-meter-fill" data-hud-shield-bar></div></div>
          </div>
          <div class="space-meter space-meter--hull">
            <div class="space-meter-head"><span>HULL</span><strong data-hud-hull-val>100%</strong></div>
            <div class="space-meter-track"><div class="space-meter-fill" data-hud-hull-bar></div></div>
          </div>
          <div class="space-pilot-xp-strip" data-open-talents title="Pilot Level &amp; XP · Click for Talents [K]">
            <span data-hud-level>LV 1</span>
            <div class="space-xp-track"><div class="space-xp-fill" data-hud-xp-bar></div></div>
            <span data-hud-shards>150✦</span>
          </div>
        </div>

        <div class="space-telemetry-group space-telemetry-group--flight">
          <div class="space-speed-readout">
            <strong data-hud-speed>0</strong>
            <span data-hud-speed-unit>M/S</span>
          </div>
          <div class="space-flight-bars">
            <div class="space-mini-meter">
              <span>THR</span>
              <div class="space-meter-track"><div class="space-meter-fill space-meter-fill--gold" data-hud-throttle-bar></div></div>
            </div>
            <div class="space-mini-meter">
              <span>BST</span>
              <div class="space-meter-track"><div class="space-meter-fill space-meter-fill--cyan" data-hud-boost-bar></div></div>
            </div>
            <div class="space-flight-controls-row">
              <div class="space-power-pills" role="group" aria-label="Reactor power diversion">
                <button type="button" class="space-pwr-btn" data-power-mode="wep" aria-pressed="false" title="Divert Power to Weapons [1]">WEP</button>
                <button type="button" class="space-pwr-btn" data-power-mode="eng" aria-pressed="false" title="Divert Power to Engines [2]">ENG</button>
                <button type="button" class="space-pwr-btn" data-power-mode="shd" aria-pressed="false" title="Divert Power to Shields [3]">SHD</button>
                <button type="button" class="space-pwr-btn" data-power-mode="balanced" aria-pressed="true" title="Balance Reactor Power [4]">BAL</button>
              </div>
              <button type="button" class="space-flare-btn" data-flare-btn title="Deploy Countermeasure Flares [C]">
                <span class="space-flare-key">C</span>
                <span class="space-flare-label">FLARES</span>
                <span class="space-flare-pips" data-flare-pips aria-hidden="true">
                  <i class="is-ready"></i><i class="is-ready"></i><i class="is-ready"></i>
                </span>
              </button>
            </div>
          </div>
        </div>

        <div class="space-telemetry-group space-telemetry-group--weapons">
          <button type="button" class="space-weapon-slot" data-weapon-primary title="Fire Primary Cannons [Left-Click / Space]">
            <img class="space-weapon-icon" src="/src/space-sim/ui/icon-cannons.webp" alt="" width="44" height="44">
            <span class="space-weapon-key">LMB</span>
            <div class="space-weapon-meta">
              <strong>CANNONS</strong>
              <div class="space-mini-heat"><span data-hud-heat-bar></span></div>
            </div>
          </button>
          <button type="button" class="space-weapon-slot" data-weapon-missile title="Launch Homing Missiles [R / Right-Click]">
            <img class="space-weapon-icon" src="/src/space-sim/ui/icon-missiles.webp" alt="" width="44" height="44">
            <span class="space-weapon-key">R</span>
            <div class="space-weapon-meta">
              <strong>MISSILE</strong>
              <small data-hud-missile-cd>READY</small>
            </div>
          </button>
          <button type="button" class="space-weapon-slot space-weapon-slot--ult" data-weapon-ult title="Activate Signature Ultimate [X]">
            <img class="space-weapon-icon" src="/src/space-sim/ui/icon-ultimate.webp" alt="" width="44" height="44">
            <span class="space-weapon-key">X</span>
            <div class="space-weapon-meta">
              <strong data-hud-ult-name>JUDGMENT</strong>
              <small data-hud-ult-cd>READY</small>
            </div>
          </button>
        </div>
      </footer>

      <!-- Slide-In Ornate Orbital Lore Landmark Dossier + Real Narrated Voiceover -->
      <aside class="space-lore-drawer" data-space-dossier hidden aria-label="${escape(tr('Orbital Lore Landmark Dossier', locale))}">
        <img class="space-panel-crest space-panel-crest--sm" src="/src/space-sim/ui/vindicaar-crest.webp" alt="" aria-hidden="true" width="160" height="44">
        <div class="space-lore-drawer-head">
          <span class="space-kicker" data-dossier-type>PLANETARY SCAN</span>
          <button type="button" class="space-hud-icon-btn" data-dossier-close aria-label="Close dossier">✕</button>
        </div>
        <h2 class="space-dossier-title" data-dossier-title>Azeroth</h2>
        <p class="space-dossier-sub" data-dossier-sub>World-Soul Sanctuary</p>
        <div class="space-dossier-voice" data-dossier-voice-bar hidden>
          <button type="button" class="space-voice-toggle" data-dossier-voice-btn aria-pressed="true">
            <span class="space-voice-bars" data-dossier-voice-bars><i></i><i></i><i></i><i></i></span>
            <span data-dossier-voice-label>Playing Lore Narration</span>
          </button>
        </div>
        <p class="space-dossier-body" data-dossier-body></p>
        <dl class="space-dossier-facts" data-dossier-facts></dl>
        <div class="space-dossier-actions">
          <a class="space-btn space-btn--gold space-btn--sm" data-dossier-atlas-link href="${escape(locAtlas)}" target="_blank" rel="noopener">Explore in Atlas ↗</a>
          <button type="button" class="space-btn space-btn--cyan space-btn--sm" data-dossier-descent-btn hidden>Enter Atmosphere</button>
          <button type="button" class="space-btn space-btn--ghost space-btn--sm" data-dossier-close>Resume Flight</button>
        </div>
      </aside>
    </section>

    <!-- ── PHOTO MODE FLOATING TOOLBAR (modern-web-guidance toolbar pattern) ── -->
    <section class="space-photo-bar" data-photo-bar hidden aria-label="Cinematic Photo Mode">
      <div class="space-photo-sliders">
        <label><span>FOV</span><input type="range" min="28" max="88" value="54" data-photo-fov></label>
        <label><span>ROLL</span><input type="range" min="-40" max="40" value="0" data-photo-roll></label>
        <label><span>BLOOM</span><input type="range" min="0" max="200" value="100" data-photo-bloom></label>
      </div>
      <div role="toolbar" focusgroup="toolbar wrap" aria-label="Photo mode controls" class="space-photo-toolbar" data-photo-toolbar>
        <div role="group" aria-label="Capture actions" class="space-photo-group">
          <button type="button" class="space-btn space-btn--gold space-btn--sm" data-photo-capture title="Download 2x PNG Poster">Capture Poster</button>
          <button type="button" class="space-btn space-btn--ghost space-btn--sm" data-photo-reset title="Reset Camera Angle">Reset Angle</button>
        </div>
        <span role="separator" aria-orientation="vertical" class="space-toolbar-sep"></span>
        <div role="group" aria-label="Exit photo mode" class="space-photo-group">
          <button type="button" class="space-btn space-btn--ghost space-btn--sm" data-photo-exit title="Exit Photo Mode [P]">Exit [P]</button>
        </div>
      </div>
      <span class="space-photo-hint">Drag viewport to orbit · Scroll to zoom</span>
    </section>
    <p role="status" class="space-sr-only" data-toolbar-status></p>

    <dialog id="space-first-flight-dialog" class="space-native-dialog space-first-flight-dialog" closedby="any" data-space-first-flight-dialog aria-labelledby="space-first-flight-title">
      <div class="space-dialog-shell">
        <header class="space-dialog-head">
          <div>
            <span class="space-kicker">${escape(tr(openingSector.name, locale))} · ${escape(tr(openingThreat.name, locale))}</span>
            <h1 id="space-first-flight-title">${escape(tr('First flight', locale))}</h1>
          </div>
          <form method="dialog">
            <button type="submit" class="space-hud-icon-btn space-dialog-close" aria-label="${escape(tr('Close first-flight instructions', locale))}" autofocus>✕</button>
          </form>
        </header>
        <ol class="space-first-flight-steps">
          <li>${escape(tr('Steer with the mouse and use W and S for thrust. On touch, use the steering stick and throttle slider.', locale))}</li>
          <li>${escape(tr('Aim at a hostile and fire. Press T to cycle targets on desktop. When a target is locked, fire a missile with R or MSL.', locale))}</li>
          <li>${escape(tr('Use Flares or press C when a missile is incoming. Choose Hangar in the flight toolbar when you’re ready to return.', locale))}</li>
        </ol>
        <button type="button" class="space-btn space-btn--gold" data-space-first-flight-launch>${escape(tr('Launch Into The Cosmos', locale))}</button>
      </div>
    </dialog>

    <!-- ── NATIVE MODAL DIALOG: PILOT TALENT TREES & UPGRADE FORGE [K] ── -->
    <dialog id="space-talents-dialog" class="space-native-dialog space-talents-dialog" closedby="any" aria-labelledby="space-talents-title" data-talents-dialog>
      <div class="space-dialog-shell space-talents-shell">
        <img class="space-panel-crest space-dialog-crest" src="/src/space-sim/ui/vindicaar-crest.webp" alt="" aria-hidden="true" width="184" height="51">
        <div class="space-talents-top">
          <header class="space-dialog-head">
            <div class="space-dialog-title-col">
              <span class="space-kicker" data-talents-rank>ASTRAL INITIATE · LEVEL 1</span>
              <h1 id="space-talents-title">Starship Talents &amp; Titan Armory Forge</h1>
            </div>
            <div class="space-dialog-currencies">
              <span class="space-currency-pill space-currency-pill--tp">
                <span class="space-currency-gem" aria-hidden="true">◆</span>
                <strong data-talents-points>1</strong>
                <small>Talent Pts</small>
              </span>
              <span class="space-currency-pill space-currency-pill--shards">
                <span class="space-currency-gem" aria-hidden="true">✦</span>
                <strong data-talents-shards>150</strong>
                <small>Shards</small>
              </span>
              <form method="dialog"><button type="submit" class="space-hud-icon-btn space-dialog-close" aria-label="Close Talents and Forge" autofocus>✕</button></form>
            </div>
          </header>
          <div class="space-talents-xp-bar">
            <div class="space-talents-xp-fill" data-talents-xp-fill></div>
            <span data-talents-xp-label>0 / 300 XP to Level 2</span>
          </div>
        </div>
        <div class="space-talents-body">
          <section class="space-talent-trees-grid" data-talent-trees-grid aria-label="Warcraft Starship Talent Trees"></section>
          <section class="space-upgrade-forge" aria-label="Starship Upgrade Forge">
            <div class="space-forge-head">
              <div class="space-forge-title-group">
                <svg class="space-forge-anvil-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path d="M4 9h14l2-2v4c0 2.2-1.8 4-4 4h-2l1.8 4H6.2L8 15H6a4 4 0 0 1-4-4V9h2Zm4-5h8l1.2 3H6.8L8 4Z" fill="currentColor" opacity="0.9"/>
                </svg>
                <h2>Titan Armory Upgrade Forge <span>Mk I – Mk V</span></h2>
              </div>
              <button type="button" class="space-btn space-btn--ghost space-btn--xs space-respec-btn" data-talents-respec>Free Talent Respec</button>
            </div>
            <div class="space-upgrades-grid" data-upgrades-grid></div>
          </section>
        </div>
      </div>
    </dialog>

    <!-- ── NATIVE MODAL DIALOG: ONLINE DOGFIGHT ARENA & DAILY COSMIC SORTIE [L] ── -->
    <dialog id="space-arena-dialog" class="space-native-dialog space-arena-dialog" closedby="any" aria-labelledby="space-arena-title" data-arena-dialog>
      <div class="space-dialog-shell space-arena-shell">
        <img class="space-panel-crest space-dialog-crest" src="/src/space-sim/ui/vindicaar-crest.webp" alt="" aria-hidden="true" width="184" height="51">
        <div class="space-arena-top">
          <header class="space-dialog-head">
            <div>
              <span class="space-kicker">GREAT DARK BEYOND · COSMIC OPERATIONS</span>
              <h1 id="space-arena-title">Online Dogfight Arena &amp; Daily Sortie</h1>
            </div>
            <form method="dialog"><button type="submit" class="space-hud-icon-btn space-dialog-close" aria-label="Close Cosmic Operations" autofocus>✕</button></form>
          </header>

          <div class="space-arena-tabs" role="tablist" aria-label="Cosmic Operations Mode">
            <button type="button" role="tab" class="space-chip" data-arena-tab="mp" aria-selected="true">Online Dogfight Arena</button>
            <button type="button" role="tab" class="space-chip" data-arena-tab="sortie" aria-selected="false">Daily Cosmic Sortie &amp; Leaderboard</button>
          </div>
        </div>

        <div class="space-arena-body">
          <!-- TAB 1: ONLINE WARCRAFT SPACE DOGFIGHTING -->
          <div class="space-arena-pane" data-arena-pane="mp">
            <div class="space-mp-setup-row">
              <label class="space-field">
                <span>Pilot Callsign</span>
                <input type="text" maxlength="20" placeholder="Vindicaar Ace" data-mp-callsign>
              </label>
              <label class="space-field">
                <span>Private Squadron Code (Optional)</span>
                <input type="text" maxlength="20" placeholder="Leave blank for public sector" data-mp-room-code>
              </label>
              <label class="space-setting-row space-setting-row--inline">
                <span>Ace Bot Wingmen Fill</span>
                <input type="checkbox" data-mp-fill-bots checked>
              </label>
            </div>
            <div class="space-arena-cards" data-mp-arena-list></div>
          </div>

          <!-- TAB 2: DAILY COSMIC SORTIE & GLOBAL KV LEADERBOARD -->
          <div class="space-arena-pane" data-arena-pane="sortie" hidden>
            <div class="space-sortie-hero" data-sortie-card>
              <div>
                <span class="space-kicker" data-sortie-date>DAILY COSMIC SORTIE</span>
                <h2 data-sortie-title>Argus Orbital Siege</h2>
                <p data-sortie-sub>Scan the world, recover 2 relics, and defeat the Sector Capital Dreadnought.</p>
                <div class="space-sortie-meta" data-sortie-meta></div>
              </div>
              <div class="space-sortie-cta-col">
                <button type="button" class="space-btn space-btn--gold" data-launch-sortie>Launch Daily Sortie →</button>
                <button type="button" class="space-btn space-btn--ghost space-btn--sm" data-launch-fresh-sortie hidden>Start Today’s Sortie Instead</button>
                <button type="button" class="space-btn space-btn--ghost space-btn--sm" data-spawn-boss-now>Engage Sector Boss</button>
              </div>
            </div>

            <div class="space-sortie-result" data-sortie-result hidden>
              <strong data-sortie-result-title>Sortie Complete!</strong>
              <div class="space-sortie-result-actions">
                <input type="text" maxlength="24" placeholder="Pilot Callsign" data-sortie-callsign>
                <button type="button" class="space-btn space-btn--gold space-btn--sm" data-sortie-submit>Submit to Global Leaderboard</button>
                <button type="button" class="space-btn space-btn--ghost space-btn--sm" data-sortie-share>Copy Share Card</button>
              </div>
              <p role="status" data-sortie-submit-status></p>
            </div>

            <div class="space-lb-wrap">
              <div class="space-lb-head">
                <h3>Global Pilot Leaderboard</h3>
                <div class="space-lb-toggle">
                  <button type="button" class="space-chip" data-lb-scope="daily" aria-pressed="true">Today</button>
                  <button type="button" class="space-chip" data-lb-scope="result" aria-pressed="false" hidden>Result Date</button>
                  <button type="button" class="space-chip" data-lb-scope="alltime" aria-pressed="false">All-Time</button>
                </div>
              </div>
              <ol class="space-lb-list" data-lb-list></ol>
            </div>
          </div>
        </div>
      </div>
    </dialog>

    <!-- ── STAR MAP CONTAINER ──────────────────────────────────────── -->
    <section class="space-starmap-host" data-space-starmap hidden aria-label="${escape(tr('Cosmic Star Map', locale))}"></section>

    <!-- ── SETTINGS & CONTROLS MODAL ───────────────────────────────── -->
    <section class="space-modal-backdrop" data-space-settings hidden aria-label="${escape(tr('Flight Simulator Settings', locale))}">
      <div class="space-modal-card">
        <img class="space-panel-crest space-panel-crest--sm" src="/src/space-sim/ui/vindicaar-crest.webp" alt="" aria-hidden="true" width="160" height="44">
        <div class="space-modal-head">
          <h2>Flight Systems &amp; Controls</h2>
          <button type="button" class="space-hud-icon-btn" data-close-settings aria-label="Close settings">✕</button>
        </div>

        <div class="space-settings-grid">
          <label class="space-setting-row">
            <span>Mouse Aim-Follow Flight Steering (Tab to toggle)</span>
            <input type="checkbox" data-setting-mouse-steer checked>
          </label>
          <label class="space-setting-row">
            <span>Post-Processing Bloom</span>
            <input type="checkbox" data-setting-bloom checked>
          </label>
          <label class="space-setting-row">
            <span>Invert Pitch Axis</span>
            <input type="checkbox" data-setting-invert>
          </label>
          <label class="space-setting-row">
            <span>Show FPS Telemetry</span>
            <input type="checkbox" data-setting-fps>
          </label>
          <label class="space-setting-row">
            <span>Graphics Quality</span>
            <select data-setting-quality>
              <option value="ultra">Ultra (Full Bloom &amp; Shaders)</option>
              <option value="high" selected>High (Balanced)</option>
              <option value="mobile">Low (Performance)</option>
            </select>
          </label>
        </div>

        <div class="space-keybind-table">
          <div><kbd>Mouse</kbd><span>Smooth Aim-Follow Steering</span></div>
          <div><kbd>W / S</kbd><span>Thrust Forward / Reverse Brake</span></div>
          <div><kbd>A / D</kbd><span>Banked Yaw Turn (or Arrows)</span></div>
          <div><kbd>Q / E</kbd><span>Manual Roll (Double-Tap for Evade)</span></div>
          <div><kbd>2× A/D or B</kbd><span>Barrel-Roll Evade Maneuver</span></div>
          <div><kbd>C</kbd><span>Deploy Countermeasure Flares</span></div>
          <div><kbd>Right-Drag</kbd><span>Free-Orbit Chase Camera</span></div>
          <div><kbd>Shift</kbd><span>Afterburner Boost</span></div>
          <div><kbd>Left Click / Space</kbd><span>Primary Plasma Cannons</span></div>
          <div><kbd>Right Click / R</kbd><span>Homing Seeker Missiles</span></div>
          <div><kbd>X</kbd><span>Signature Ultimate Ability</span></div>
          <div><kbd>T</kbd><span>Cycle Hostile Target Lock</span></div>
          <div><kbd>1 / 2 / 3 / 4</kbd><span>Reactor Power: WEP / ENG / SHD / BAL</span></div>
          <div><kbd>K / L / P</kbd><span>Talents &amp; Forge / Online Arena / Photo Mode</span></div>
          <div><kbd>F / Enter</kbd><span>Orbital Lore Scan / Atmospheric Descent</span></div>
          <div><kbd>V / M / Tab</kbd><span>Cockpit / Star Map / Aim Mode</span></div>
          <div><kbd>Gamepad</kbd><span>Full Dual-Stick, Triggers &amp; Rumble Support</span></div>
        </div>

        <div class="space-modal-actions">
          <button type="button" class="space-btn space-btn--ghost" data-settings-hangar>Return to Hangar</button>
          <button type="button" class="space-btn space-btn--gold" data-close-settings>Resume Flight</button>
        </div>
      </div>
    </section>

    <!-- ── HULL BREACH / RESPAWN OVERLAY ───────────────────────────── -->
    <section class="space-modal-backdrop" data-space-gameover hidden aria-label="${escape(tr('Vessel Destroyed', locale))}">
      <div class="space-modal-card space-modal-card--alert">
        <span class="space-kicker">HULL INTEGRITY CRITICAL</span>
        <h2>Vessel Lost in the Great Dark</h2>
        <p data-gameover-summary>The Burning Legion overwhelmed your shields. Emergency dimensional recall is ready.</p>
        <div class="space-modal-actions">
          <button type="button" class="space-btn space-btn--ghost" data-gameover-hangar>Switch Ship</button>
          <button type="button" class="space-btn space-btn--gold" data-gameover-respawn>Redeploy Vessel</button>
        </div>
      </div>
    </section>

    <!-- ── MOBILE TOUCH HUD (pointer: coarse / <=768px) ─────────────── -->
    <div class="space-touch-hud" data-space-touch hidden aria-label="${escape(tr('Touch Flight Controls', locale))}">
      <div class="space-touch-left-cluster">
        <div class="space-stick-zone space-stick-zone--left" data-touch-stick="left">
          <div class="space-stick-base"><div class="space-stick-knob" data-stick-knob="left"></div></div>
          <span class="space-stick-label">STEER</span>
        </div>
        <div class="space-throttle-rail" data-touch-throttle aria-label="${escape(tr('Throttle slider', locale))}">
          <div class="space-throttle-track">
            <div class="space-throttle-fill" data-throttle-fill></div>
            <div class="space-throttle-thumb" data-throttle-thumb></div>
          </div>
          <span class="space-stick-label">THR</span>
        </div>
      </div>

      <div class="space-touch-actions">
        <button type="button" class="space-touch-btn space-touch-btn--fire" data-touch-action="fire">FIRE</button>
        <button type="button" class="space-touch-btn space-touch-btn--missile" data-touch-action="missile">
          <span>MSL</span>
          <small data-touch-msl-cd>RDY</small>
        </button>
        <button type="button" class="space-touch-btn space-touch-btn--boost" data-touch-action="boost">BOOST</button>
        <button type="button" class="space-touch-btn space-touch-btn--ult" data-touch-action="ult">
          <span>ULT</span>
          <small data-touch-ult-cd>RDY</small>
        </button>
        <button type="button" class="space-touch-btn space-touch-btn--cam" data-touch-action="camera">CAM</button>
      </div>
    </div>
  </main>
</body>
</html>
`;
}
