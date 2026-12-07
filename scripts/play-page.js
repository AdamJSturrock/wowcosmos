import { escape } from '../src/cartography.js';
import {
  alternateLinksHtml,
  DEFAULT_LOCALE,
  localizePath,
  ogLocaleMetaHtml,
  tr,
} from '../src/i18n.js';
import { atlasRootPath, playPath } from '../src/library-paths.js';
import {
  DIFFICULTY_LIST,
  LORE_RIVALS,
  REGION_POOL_LIST,
} from '../src/wowguesser-scoring.js';
import { formatTemplate } from './catalogue-page.js';
import { renderSiteHeader } from './site-nav.js';
import { SOCIAL_CARD_HEIGHT, SOCIAL_CARD_WIDTH } from './render-social-card.js';

const productionOrigin = 'https://wowcosmos.com';
export { playPath };
export const playSocialImagePath = '/social/wowguesser.png';

export function renderPlayPage(origin = productionOrigin, locale = DEFAULT_LOCALE) {
  const canonical = new URL(localizePath(playPath, locale), origin).href;
  const homeUrl = new URL(localizePath('/', locale), origin).href;
  const ogImage = new URL(playSocialImagePath, origin).href;
  const locAtlas = localizePath(atlasRootPath, locale);
  const locPlay = localizePath(playPath, locale);

  const title = formatTemplate(
    'play.meta.title',
    'WoWGuesser · Azeroth 360° GeoGuessr Challenge · WoWCosmos',
    undefined,
    locale,
  );
  const description = formatTemplate(
    'play.meta.description',
    'Test your Warcraft cartography in WoWGuesser: explore 360-degree panoramas across Azeroth, Outland, and Draenor, drop your pin, race Daily Azeroth, and battle Lore Rivals to 0.01-point precision.',
    undefined,
    locale,
  );
  const keywords = formatTemplate(
    'play.meta.keywords',
    'WoWGuesser, World of Warcraft GeoGuessr, Azeroth GeoGuessr, WoW map guessing game, Daily Azeroth, Warcraft 360 panorama game, WoWCosmos',
    undefined,
    locale,
  );
  const imageAlt = formatTemplate(
    'play.meta.imageAlt',
    'WoWGuesser 360-degree World of Warcraft location guessing game on WoWCosmos',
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
        name: tr('WoWGuesser · WoWCosmos', locale),
        url: canonical,
        description,
        applicationCategory: 'GameApplication',
        genre: ['Geography Game', 'Trivia', 'Exploration'],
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
          { '@type': 'ListItem', position: 2, name: tr('WoWGuesser', locale), item: canonical },
        ],
      },
    ],
  };

  return `<!doctype html>
<html lang="${escape(locale)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#10101a">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="keywords" content="${escape(keywords)}">
  <link rel="canonical" href="${escape(canonical)}">
${alternateLinksHtml(playPath, origin).join('\n')}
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
  <link rel="stylesheet" href="/src/site-nav.css">
  <link rel="stylesheet" href="/src/wowguesser.css">
  <script type="module" src="/src/analytics.js"></script>
  <script type="module" src="/src/site-nav.js"></script>
  <script type="module" src="/src/wowguesser.js"></script>
</head>
<body class="play-body">
  <a href="#play-main" class="play-skip-link">${escape(tr('Skip to WoWGuesser', locale))}</a>
  ${renderSiteHeader({ page: 'Play', basePath: playPath, locale })}

  <main
    id="play-main"
    class="play-shell"
    data-play-shell
    data-view="lobby"
    data-locale="${escape(locale)}"
    data-atlas-href="${escape(locAtlas)}"
    data-play-path="${escape(locPlay)}"
    data-production-origin="${escape(productionOrigin)}"
  >
    <!-- ── SCREEN 1: EXPEDITION LOBBY ──────────────────────────────── -->
    <section class="play-screen play-lobby" data-play-screen="lobby" aria-labelledby="play-hero-heading">
      <div class="play-lobby-bg" aria-hidden="true">
        <div class="play-starfield"></div>
        <div class="play-orbit-ring play-orbit-ring--a"></div>
        <div class="play-orbit-ring play-orbit-ring--b"></div>
      </div>

      <div class="play-lobby-inner">
        <header class="play-hero">
          <div class="play-hero-backdrop" aria-hidden="true"></div>
          <div class="play-hero-content">
            <div class="play-kicker">
              <span class="play-kicker-star" aria-hidden="true">✦</span>
              <span>${escape(tr('WoWCosmos Observatory Challenge', locale))}</span>
            </div>
            <div class="play-hero-logo-stage">
              <img
                class="play-hero-logo"
                src="/src/wowguesser-logo.webp"
                alt=""
                width="920"
                height="475"
                fetchpriority="high"
                decoding="async"
              >
              <h1 id="play-hero-heading" class="play-sr-only" tabindex="-1">${escape(tr('WoWGuesser', locale))}</h1>
            </div>
            <p class="play-lead">${escape(tr('Step inside 360° Warcraft panoramas, read the skyline and flora, and pinpoint your exact coordinates across Azeroth, Outland, and Draenor.', locale))}</p>
            <div class="play-hero-actions">
              <button type="button" class="play-start-cta play-start-cta--hero" data-start-game>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9"/>
                  <polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none"/>
                </svg>
                <span data-start-cta-label>${escape(tr('Start Expedition', locale))}</span>
              </button>
            </div>
          </div>
        </header>

        <!-- Friend Challenge Banner (shown when ?challenge= is detected) -->
        <div class="play-challenge-banner" data-challenge-banner hidden role="region" aria-label="${escape(tr('Friend Challenge', locale))}">
          <div class="play-challenge-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14.5 17.5 3 6V3h3l11.5 11.5"/>
              <path d="m13 19 6-6"/>
              <path d="m16 16 4 4"/>
              <path d="m19 21 2-2"/>
              <path d="M9.5 17.5 21 6V3h-3L6.5 14.5"/>
              <path d="m11 19-6-6"/>
              <path d="m8 16-4 4"/>
              <path d="m5 21-2-2"/>
            </svg>
          </div>
          <div class="play-challenge-copy">
            <p class="play-challenge-kicker">${escape(tr('Incoming Seeded Challenge', locale))}</p>
            <strong class="play-challenge-headline" data-challenge-headline>${escape(tr('A fellow explorer challenged you to beat their expedition!', locale))}</strong>
            <p class="play-challenge-meta" data-challenge-meta></p>
          </div>
          <div class="play-challenge-actions">
            <button type="button" class="play-btn play-btn--primary" data-challenge-accept>${escape(tr('Accept Challenge', locale))}</button>
            <button type="button" class="play-btn play-btn--ghost" data-challenge-dismiss>${escape(tr('Dismiss', locale))}</button>
          </div>
        </div>

        <!-- Mode Selector Cards -->
        <div class="play-panel-block">
          <div class="play-block-head">
            <h2 class="play-block-title">${escape(tr('Select Expedition Mode', locale))}</h2>
            <span class="play-catalog-pill" data-catalog-pill>${escape(tr('Loading panoramas...', locale))}</span>
          </div>
          <div class="play-mode-grid" role="group" aria-label="${escape(tr('Game mode', locale))}">
            <button type="button" class="play-mode-card" data-mode-select="classic" aria-pressed="true">
              <span class="play-mode-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="9"/>
                  <polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/>
                </svg>
              </span>
              <span class="play-mode-content">
                <span class="play-mode-title">${escape(tr('5-Round Classic', locale))}</span>
                <span class="play-mode-desc">${escape(tr('Five curated panoramas scored to 0.01 precision. Pick any difficulty and realm pool.', locale))}</span>
              </span>
              <span class="play-mode-foot">
                <span class="play-tag">${escape(tr('5 Rounds', locale))}</span>
                <span class="play-tag">${escape(tr('Seedable', locale))}</span>
              </span>
            </button>

            <button type="button" class="play-mode-card play-mode-card--daily" data-mode-select="daily" aria-pressed="false">
              <span class="play-mode-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="4"/>
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
                </svg>
              </span>
              <span class="play-mode-content">
                <span class="play-mode-title">
                  ${escape(tr('Daily Azeroth', locale))}
                  <span class="play-daily-badge" data-daily-number>#1</span>
                </span>
                <span class="play-mode-desc">${escape(tr('One shared 5-round seed for every explorer worldwide. Resets daily at 00:00 UTC.', locale))}</span>
              </span>
              <span class="play-mode-foot">
                <span class="play-tag play-tag--gold" data-daily-countdown>--:--:--</span>
                <span class="play-tag" data-daily-streak>0d streak</span>
                <span class="play-tag play-tag--done" data-daily-status hidden></span>
              </span>
            </button>

            <button type="button" class="play-mode-card" data-mode-select="streak" aria-pressed="false">
              <span class="play-mode-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 2c2.5 3.6 6 6.2 6 11a6 6 0 0 1-12 0c0-2.5 1.1-4.8 2.6-6.6.4 1.6 1.5 2.6 2.6 2.9-.5-2.6.1-5.1.8-7.3Z"/>
                </svg>
              </span>
              <span class="play-mode-content">
                <span class="play-mode-title">${escape(tr('Endless Streak', locale))}</span>
                <span class="play-mode-desc">${escape(tr('Survive back-to-back rounds without missing the continent. One wrong realm ends the run.', locale))}</span>
              </span>
              <span class="play-mode-foot">
                <span class="play-tag">${escape(tr('Sudden Death', locale))}</span>
                <span class="play-tag" data-streak-best>Best: 0</span>
              </span>
            </button>
          </div>
        </div>

        <!-- Opponent & Difficulty Row -->
        <div class="play-config-grid">
          <div class="play-panel-block">
            <h2 class="play-block-title">${escape(tr('Expedition Companions', locale))}</h2>
            <div class="play-opponent-toggle" role="group" aria-label="${escape(tr('Opponent mode', locale))}">
              <button type="button" class="play-seg-btn" data-opponent-select="rivals" aria-pressed="true">
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                  <circle cx="7" cy="6.5" r="2.7"/>
                  <path d="M2.5 16a4.5 4.5 0 0 1 9 0"/>
                  <circle cx="14" cy="7.5" r="2.2"/>
                  <path d="M12.5 16a3.8 3.8 0 0 1 5.3-3.5"/>
                </svg>
                <span>${escape(tr('vs. Lore Rivals (4 AI)', locale))}</span>
              </button>
              <button type="button" class="play-seg-btn" data-opponent-select="solo" aria-pressed="false">
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                  <circle cx="10" cy="6.5" r="3"/>
                  <path d="M4 16.5a6 6 0 0 1 12 0"/>
                </svg>
                <span>${escape(tr('Solo Expedition', locale))}</span>
              </button>
            </div>
            <ul class="play-rivals-preview" data-rivals-preview aria-label="${escape(tr('Lore Rivals roster', locale))}">
              ${LORE_RIVALS.map(rival => `
              <li class="play-rival-chip" style="--rival-accent: ${escape(rival.accent)}">
                <span class="play-rival-monogram" aria-hidden="true">${escape(rival.monogram)}</span>
                <span class="play-rival-info">
                  <strong>${escape(rival.shortName)}</strong>
                  <small>${escape(tr(rival.title, locale))}</small>
                </span>
              </li>`).join('')}
            </ul>
          </div>

          <div class="play-panel-block">
            <h2 class="play-block-title">${escape(tr('Cartographic Difficulty', locale))}</h2>
            <div class="play-difficulty-group" role="group" aria-label="${escape(tr('Difficulty', locale))}">
              ${DIFFICULTY_LIST.map((diff, idx) => `
              <button
                type="button"
                class="play-diff-pill play-diff-pill--${escape(diff.id)}"
                data-difficulty-select="${escape(diff.id)}"
                aria-pressed="${idx === 0 ? 'true' : 'false'}"
              >
                <strong>${escape(tr(diff.label, locale))}</strong>
                <small>${escape(tr(diff.tagline, locale))}</small>
              </button>`).join('')}
            </div>
          </div>
        </div>

        <!-- Region Pool Chips -->
        <div class="play-panel-block" data-pool-section>
          <div class="play-block-head">
            <h2 class="play-block-title">${escape(tr('Region Pool', locale))}</h2>
            <span class="play-pool-note" data-pool-note>${escape(tr('Choose all realms or focus on a specific expansion era', locale))}</span>
          </div>
          <div class="play-pool-chips" role="group" aria-label="${escape(tr('Region pool', locale))}">
            ${REGION_POOL_LIST.map((pool, idx) => `
            <button
              type="button"
              class="play-pool-chip"
              data-pool-select="${escape(pool.id)}"
              aria-pressed="${idx === 0 ? 'true' : 'false'}"
              title="${escape(tr(pool.description, locale))}"
            >${escape(tr(pool.label, locale))}</button>`).join('')}
          </div>
        </div>

        <!-- Primary Launch Bar & Personal Stats Strip -->
        <div class="play-launch-bar">
          <button type="button" class="play-start-cta" data-start-game>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9"/>
              <polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none"/>
            </svg>
            <span data-start-cta-label>${escape(tr('Start Expedition', locale))}</span>
          </button>

          <dl class="play-stats-strip" data-stats-strip aria-label="${escape(tr('Personal Explorer Statistics', locale))}">
            <div class="play-stat">
              <dt>${escape(tr('Best Score', locale))}</dt>
              <dd data-stat-best>0.00</dd>
            </div>
            <div class="play-stat">
              <dt>${escape(tr('Average', locale))}</dt>
              <dd data-stat-avg>0.00</dd>
            </div>
            <div class="play-stat">
              <dt>${escape(tr('Daily Streak', locale))}</dt>
              <dd data-stat-streak>0</dd>
            </div>
            <div class="play-stat">
              <dt>${escape(tr('Bullseyes', locale))}</dt>
              <dd data-stat-bullseyes>0</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>

    <!-- ── SCREEN 2: ACTIVE 360° ROUND VIEW ────────────────────────── -->
    <section class="play-screen play-stage" data-play-screen="play" hidden aria-label="${escape(tr('Active Expedition Round', locale))}">
      <div class="play-pano-stage" data-pano-stage>
        <div class="play-pano-host" data-pano-canvas-host></div>
        <div class="play-pano-loading" data-pano-loading hidden>
          <div class="play-spinner" aria-hidden="true"></div>
          <span>${escape(tr('Calibrating Observatory Vista...', locale))}</span>
        </div>
        <div class="play-pano-hint" data-pano-hint aria-hidden="true">
          ${escape(tr('Drag to look 360° · Scroll to zoom', locale))}
        </div>
      </div>

      <!-- Compass Bearing Indicator (Top Center) -->
      <div class="play-compass" data-compass-bar aria-label="${escape(tr('Compass bearing', locale))}">
        <div class="play-compass-window">
          <div class="play-compass-strip" data-compass-strip aria-hidden="true"></div>
          <div class="play-compass-caret" aria-hidden="true"></div>
        </div>
        <span class="play-compass-deg" data-compass-deg>0° N</span>
      </div>

      <!-- Top Floating HUD -->
      <div class="play-hud" data-play-hud role="region" aria-label="${escape(tr('Match status', locale))}">
        <div class="play-hud-group play-hud-group--left">
          <div class="play-hud-pill play-hud-pill--round">
            <span class="play-hud-label">${escape(tr('Round', locale))}</span>
            <strong data-hud-round>1 / 5</strong>
          </div>
          <span class="play-hud-badge" data-hud-difficulty>Normal</span>
          <span class="play-hud-meta" data-hud-mode>All of Azeroth</span>
        </div>

        <div class="play-hud-group play-hud-group--right">
          <div class="play-timer" data-timer-ring data-timer-state="normal" aria-label="${escape(tr('Time remaining', locale))}">
            <svg viewBox="0 0 44 44" width="42" height="42" aria-hidden="true">
              <circle class="play-timer-track" cx="22" cy="22" r="18"/>
              <circle class="play-timer-arc" data-timer-progress cx="22" cy="22" r="18"/>
            </svg>
            <span class="play-timer-text" data-timer-text>45</span>
          </div>

          <div class="play-hud-pill play-hud-pill--score">
            <span class="play-hud-label">${escape(tr('Score', locale))}</span>
            <strong data-hud-score>0.00</strong>
          </div>

          <button
            type="button"
            class="play-icon-btn play-gyro-btn"
            data-gyro-toggle
            aria-pressed="false"
            aria-label="${escape(tr('Toggle gyroscope look', locale))}"
            title="${escape(tr('Toggle gyroscope look', locale))}"
            hidden
          >
            <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <circle cx="10" cy="10" r="7"/>
              <ellipse cx="10" cy="10" rx="7" ry="2.8"/>
              <ellipse cx="10" cy="10" rx="2.8" ry="7"/>
            </svg>
          </button>

          <button
            type="button"
            class="play-icon-btn"
            data-sound-toggle
            aria-pressed="true"
            aria-label="${escape(tr('Mute sound effects', locale))}"
            title="${escape(tr('Toggle sound effects', locale))}"
          >
            <svg class="play-icon-sound-on" viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 8h3.5L11 4.2v11.6L6.5 12H3V8Z"/>
              <path d="M14.2 7.2a4.2 4.2 0 0 1 0 5.6M16.4 5a7.2 7.2 0 0 1 0 10"/>
            </svg>
            <svg class="play-icon-sound-off" viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 8h3.5L11 4.2v11.6L6.5 12H3V8Z"/>
              <path d="m14 7.5 4 5M18 7.5l-4 5"/>
            </svg>
          </button>

          <button
            type="button"
            class="play-icon-btn play-icon-btn--quit"
            data-quit-game
            aria-label="${escape(tr('Quit expedition', locale))}"
            title="${escape(tr('Quit expedition', locale))}"
          >
            <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
              <path d="M5 5l10 10M15 5 5 15"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile Floating Pill CTA to Open Map Sheet -->
      <button type="button" class="play-mobile-map-pill" data-mobile-map-open aria-expanded="false" aria-controls="play-guess-map-panel">
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M10 17.5s5.5-5 5.5-9.5a5.5 5.5 0 1 0-11 0c0 4.5 5.5 9.5 5.5 9.5Z"/>
          <circle cx="10" cy="8" r="2"/>
        </svg>
        <span data-mobile-map-label>${escape(tr('Open Map to Guess', locale))}</span>
        <span class="play-mobile-pin-dot" data-mobile-pin-badge hidden aria-hidden="true"></span>
      </button>

      <div class="play-sheet-backdrop" data-map-sheet-backdrop hidden></div>

      <!-- Desktop Floating / Mobile Slide-Up Guessing Map Panel -->
      <aside
        id="play-guess-map-panel"
        class="play-map-panel"
        data-guess-map-panel
        data-pinned="false"
        data-mobile-open="false"
        aria-label="${escape(tr('Guessing Map', locale))}"
      >
        <div class="play-map-mobile-head">
          <span class="play-sheet-grabber" aria-hidden="true"></span>
          <div class="play-map-mobile-bar">
            <strong>${escape(tr('Pinpoint Location', locale))}</strong>
            <button type="button" class="play-icon-btn" data-mobile-map-close aria-label="${escape(tr('Close map sheet', locale))}">
              <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                <path d="M5 5l10 10M15 5 5 15"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="play-map-toolbar">
          <div class="play-continent-pills" data-continent-pills role="tablist" aria-label="${escape(tr('Select continent', locale))}"></div>
          <div class="play-map-tools">
            <button
              type="button"
              class="play-mini-btn play-map-pin-btn"
              data-map-pin-toggle
              aria-pressed="false"
              aria-label="${escape(tr('Expand and pin map', locale))}"
              title="${escape(tr('Expand / Pin map (M)', locale))}"
            >
              <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M2.5 6.5v-4h4M13.5 9.5v4h-4M6.5 2.5 2.5 6.5M9.5 13.5l4-4"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="play-map-viewport" data-guess-map-viewport>
          <canvas class="play-map-canvas" data-guess-map-canvas aria-label="${escape(tr('Interactive Warcraft continent map. Click or tap to place your guess pin.', locale))}"></canvas>
          <span class="play-map-mode-chip" data-map-difficulty-hint hidden></span>
          <span class="play-map-hover-chip" data-map-hover-zone hidden></span>
          <div class="play-map-zoom-stack" role="group" aria-label="${escape(tr('Map zoom controls', locale))}">
            <button type="button" class="play-map-zoom-btn" data-map-zoom-in aria-label="${escape(tr('Zoom in map', locale))}" title="${escape(tr('Zoom in', locale))}">+</button>
            <button type="button" class="play-map-zoom-btn" data-map-zoom-out aria-label="${escape(tr('Zoom out map', locale))}" title="${escape(tr('Zoom out', locale))}">−</button>
            <button type="button" class="play-map-zoom-btn" data-map-zoom-reset aria-label="${escape(tr('Reset map view', locale))}" title="${escape(tr('Reset map view', locale))}">
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
                <path d="M3.5 8a4.5 4.5 0 1 0 1.2-3.1L3.2 6.4M3.2 3.5v2.9h2.9"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="play-map-footer">
          <span class="play-guess-status" data-guess-status>${escape(tr('Click anywhere on the map to drop your pin', locale))}</span>
          <button type="button" class="play-submit-btn" data-submit-guess disabled>
            <span data-submit-label>${escape(tr('Lock In Guess', locale))}</span>
            <kbd class="play-kbd" aria-hidden="true">Space</kbd>
          </button>
        </div>
      </aside>
    </section>

    <!-- ── SCREEN 3: ROUND REVEAL OVERLAY ──────────────────────────── -->
    <section class="play-screen play-reveal" data-play-screen="reveal" hidden aria-labelledby="play-reveal-place">
      <div class="play-reveal-card">
        <div class="play-reveal-map-pane">
          <canvas class="play-reveal-canvas" data-reveal-map-canvas aria-label="${escape(tr('Round result map showing your guess and the true location', locale))}"></canvas>
          <div class="play-reveal-legend" aria-hidden="true">
            <span><i class="play-dot play-dot--player"></i> ${escape(tr('Your Pin', locale))}</span>
            <span><i class="play-dot play-dot--truth"></i> ${escape(tr('True Site', locale))}</span>
            <span data-legend-rivals><i class="play-dot play-dot--rival"></i> ${escape(tr('Lore Rivals', locale))}</span>
          </div>
          <div class="play-reveal-round-tag" data-reveal-round-tag>Round 1 / 5</div>
        </div>

        <div class="play-reveal-info-pane">
          <div class="play-reveal-score-head">
            <span class="play-tier-badge" data-reveal-tier-badge>EXCELLENT</span>
            <p class="play-reveal-distance" data-reveal-distance>0 yards away</p>
            <div class="play-reveal-points">
              <strong data-reveal-score>+0.00</strong>
              <span data-reveal-max>/ 150.00</span>
            </div>
            <div class="play-reveal-meter" aria-hidden="true">
              <div class="play-reveal-meter-fill" data-reveal-bar></div>
            </div>
          </div>

          <div class="play-reveal-place-block">
            <p class="play-reveal-zone" data-reveal-zone></p>
            <h2 id="play-reveal-place" class="play-reveal-place" data-reveal-place></h2>
            <p class="play-reveal-lore" data-reveal-lore></p>
          </div>

          <div class="play-reveal-rivals" data-reveal-rivals hidden>
            <h3 class="play-subhead">${escape(tr('Lore Rivals This Round', locale))}</h3>
            <ul class="play-rivals-round-list" data-reveal-rivals-list></ul>
          </div>

          <div class="play-reveal-actions">
            <a class="play-btn play-btn--ghost" data-reveal-sv-link href="${escape(locAtlas)}" target="_blank" rel="noopener">
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="10" cy="10" r="7.5"/>
                <path d="M2.5 10h15M10 2.5a11 11 0 0 1 0 15M10 2.5a11 11 0 0 0 0 15"/>
              </svg>
              <span>${escape(tr('Explore in Street View', locale))}</span>
            </a>
            <button type="button" class="play-btn play-btn--primary play-next-btn" data-next-round>
              <span data-next-round-label>${escape(tr('Next Round', locale))}</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- ── SCREEN 4: MATCH SUMMARY ─────────────────────────────────── -->
    <section class="play-screen play-summary" data-play-screen="summary" hidden aria-labelledby="play-summary-heading">
      <div class="play-summary-inner">
        <header class="play-summary-hero">
          <div class="play-summary-kicker" data-summary-meta>5-Round Classic · Normal · All of Azeroth</div>
          <h2 id="play-summary-heading" class="play-summary-rank" data-summary-rank>${escape(tr('Expedition Complete', locale))}</h2>
          <div class="play-summary-score-line">
            <strong data-summary-score>0.00</strong>
            <span data-summary-max>/ 750.00</span>
          </div>
          <p class="play-summary-verdict" data-summary-challenge-verdict hidden></p>
        </header>

        <div class="play-summary-grid">
          <div class="play-summary-map-card">
            <div class="play-summary-map-head">
              <h3 class="play-subhead">${escape(tr('Expedition Geodesic Chart', locale))}</h3>
              <div class="play-continent-pills play-continent-pills--summary" data-summary-continent-pills role="tablist" aria-label="${escape(tr('Summary map view', locale))}"></div>
            </div>
            <div class="play-summary-map-wrap">
              <canvas class="play-summary-canvas" data-summary-map-canvas aria-label="${escape(tr('Summary chart plotting all round guesses and true locations', locale))}"></canvas>
            </div>
          </div>

          <div class="play-summary-details">
            <div class="play-summary-block">
              <h3 class="play-subhead">${escape(tr('Round Breakdown', locale))}</h3>
              <ol class="play-summary-rounds" data-summary-rounds></ol>
            </div>

            <div class="play-summary-block" data-summary-leaderboard hidden>
              <h3 class="play-subhead">${escape(tr('Explorer Leaderboard', locale))}</h3>
              <ol class="play-leaderboard-list" data-summary-leaderboard-list></ol>
            </div>
          </div>
        </div>

        <div class="play-summary-actions">
          <span class="play-copy-wrap">
            <button type="button" class="play-btn play-btn--secondary" data-copy-results>
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="6.5" y="6.5" width="10" height="10" rx="2"/>
                <path d="M13.5 6.5V4.8A1.8 1.8 0 0 0 11.7 3H4.8A1.8 1.8 0 0 0 3 4.8v6.9a1.8 1.8 0 0 0 1.8 1.8h1.7"/>
              </svg>
              <span>${escape(tr('Copy Results', locale))}</span>
            </button>
            <span class="play-copy-tip" data-copy-results-status role="status"></span>
          </span>

          <span class="play-copy-wrap">
            <button type="button" class="play-btn play-btn--gold" data-copy-challenge>
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="15" cy="4.5" r="2.2"/>
                <circle cx="5" cy="10" r="2.2"/>
                <circle cx="15" cy="15.5" r="2.2"/>
                <path d="m7 9 6-3.4M7 11l6 3.4"/>
              </svg>
              <span>${escape(tr('Challenge a Friend', locale))}</span>
            </button>
            <span class="play-copy-tip" data-copy-challenge-status role="status"></span>
          </span>

          <button type="button" class="play-btn play-btn--primary" data-play-again>${escape(tr('Play Again', locale))}</button>
          <a class="play-btn play-btn--ghost" href="${escape(locAtlas)}">${escape(tr('Return to Atlas', locale))}</a>
        </div>
      </div>
    </section>

    <!-- Native Quit Confirmation Dialog -->
    <dialog class="play-dialog" data-quit-dialog aria-labelledby="play-quit-title">
      <div class="play-dialog-body">
        <h2 id="play-quit-title">${escape(tr('Abandon Expedition?', locale))}</h2>
        <p>${escape(tr('Your current round progress will not be saved to your expedition statistics.', locale))}</p>
        <div class="play-dialog-actions">
          <button type="button" class="play-btn play-btn--ghost" data-quit-cancel>${escape(tr('Keep Playing', locale))}</button>
          <button type="button" class="play-btn play-btn--danger" data-quit-confirm>${escape(tr('Return to Lobby', locale))}</button>
        </div>
      </div>
    </dialog>

    <!-- Accessible Toast Region + Live Announcer -->
    <div class="play-toast-region" role="region" aria-label="${escape(tr('Notifications', locale))}">
      <div id="play-toast" class="play-toast" popover="manual" data-play-toast>
        <span class="play-toast-text" data-play-toast-text></span>
        <button type="button" class="play-toast-close" popovertarget="play-toast" popovertargetaction="hide" aria-label="${escape(tr('Dismiss notification', locale))}">
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <path d="M4 4l8 8M12 4 4 12"/>
          </svg>
        </button>
      </div>
    </div>
    <p class="play-sr-only">${escape(tr('Game status announcements', locale))}</p>
    <div class="play-sr-only" data-play-announcer aria-live="polite" aria-atomic="true"></div>
  </main>
</body>
</html>
`;
}
