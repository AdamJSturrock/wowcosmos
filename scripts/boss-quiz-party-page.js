import { escape } from '../src/cartography.js';
import {
  alternateLinksHtml,
  DEFAULT_LOCALE,
  localizePath,
  ogLocaleMetaHtml,
  tr,
} from '../src/i18n.js';
import { bossQuizPath, bossQuizPartyPath } from '../src/library-paths.js';
import { QUIZ_VARIANTS } from '../src/boss-quiz-logic.js';
import { SPLASH_FONTS_STYLESHEET_URL } from '../src/splash-themes.js';
import { formatTemplate } from './catalogue-page.js';
import { renderSiteHeader } from './site-nav.js';
import { SOCIAL_CARD_HEIGHT, SOCIAL_CARD_WIDTH } from './render-social-card.js';
import { bossQuizSocialImagePath } from './boss-quiz-page.js';

const productionOrigin = 'https://wowcosmos.com';
export { bossQuizPartyPath };

export function renderBossQuizPartyPage(origin = productionOrigin, locale = DEFAULT_LOCALE) {
  const canonical = new URL(localizePath(bossQuizPartyPath, locale), origin).href;
  const soloUrl = new URL(localizePath(bossQuizPath, locale), origin).href;
  const homeUrl = new URL(localizePath('/', locale), origin).href;
  const ogImage = new URL(bossQuizSocialImagePath, origin).href;
  const locSolo = localizePath(bossQuizPath, locale);
  const locParty = localizePath(bossQuizPartyPath, locale);
  const defaultVariant = QUIZ_VARIANTS['raid-boss'];

  const title = formatTemplate(
    'bossQuizParty.meta.title',
    "Party Mode · Who's That Raid Boss?! Live Multiplayer Quiz · WoWCosmos",
    undefined,
    locale,
  );
  const description = formatTemplate(
    'bossQuizParty.meta.description',
    "Host or join live multiplayer Who's That Raid Boss?! party rooms for friends, guilds, and Twitch streams! Battle up to 500 raiders across 3D silhouettes with Gold/Silver/Bronze podiums and Mario Party-style awards.",
    undefined,
    locale,
  );
  const keywords = formatTemplate(
    'bossQuizParty.meta.keywords',
    "Who's That Raid Boss party mode, World of Warcraft multiplayer quiz, WoW guild trivia night, Twitch stream WoW game, WoWCosmos party",
    undefined,
    locale,
  );
  const imageAlt = formatTemplate(
    'bossQuizParty.meta.imageAlt',
    "Who's That Raid Boss?! Live Multiplayer Party Mode on WoWCosmos",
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
        name: tr("Who's That Raid Boss?! — Party Mode · WoWCosmos", locale),
        url: canonical,
        description,
        applicationCategory: 'GameApplication',
        genre: ['Multiplayer Trivia', 'Party Game', '3D Silhouette Quiz'],
        playMode: ['MultiPlayer', 'CoOp'],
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
          { '@type': 'ListItem', position: 2, name: tr("Who's That Raid Boss?!", locale), item: soloUrl },
          { '@type': 'ListItem', position: 3, name: tr('Party Mode', locale), item: canonical },
        ],
      },
    ],
  };

  return `<!doctype html>
<html lang="${escape(locale)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0e0c18">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="keywords" content="${escape(keywords)}">
  <link rel="canonical" href="${escape(canonical)}">
${alternateLinksHtml(bossQuizPartyPath, origin).join('\n')}
  <link rel="describedby" href="/llms.txt">
  <link rel="icon" href="/brand/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="/brand/icon-32.png" type="image/png" sizes="32x32">
  <link rel="icon" href="/brand/icon.svg" type="image/svg+xml" sizes="any">
  <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" sizes="180x180">
  <link rel="manifest" href="/brand/site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap">
  <link rel="stylesheet" href="${escape(SPLASH_FONTS_STYLESHEET_URL)}" data-splash-fonts="true">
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
  <link rel="stylesheet" href="/src/boss-quiz.css">
  <link rel="stylesheet" href="/src/boss-quiz-party.css">
  <script type="module" src="/src/analytics.js"></script>
  <script type="module" src="/src/site-nav.js"></script>
  <script type="module" src="/src/boss-quiz-party.js"></script>
</head>
<body class="bq-body bqp-body" data-bq-view="hub">
  <a href="#bqp-main" class="bq-skip-link">${escape(tr('Skip to Party Mode', locale))}</a>
  ${renderSiteHeader({ page: 'Boss Quiz', basePath: bossQuizPartyPath, locale })}

  <main
    id="bqp-main"
    class="bq-shell bqp-shell"
    data-bqp-shell
    data-view="hub"
    data-locale="${escape(locale)}"
    data-quiz-href="${escape(locSolo)}"
    data-party-href="${escape(locParty)}"
    data-production-origin="${escape(productionOrigin)}"
  >
    <div class="bq-sr-only" aria-live="polite" aria-atomic="true" data-bqp-announcer></div>

    <!-- Top Context Bar -->
    <div class="bqp-subnav">
      <a href="${escape(locSolo)}" class="bqp-back-link">
        <span aria-hidden="true">←</span>
        <span>${escape(tr("Back to Solo Who's That Raid Boss?!", locale))}</span>
      </a>
      <div class="bqp-subnav-right">
        <span class="bqp-conn-pill" data-conn-pill hidden>
          <span class="bqp-conn-dot" aria-hidden="true"></span>
          <span data-conn-text>Live Sync</span>
        </span>
        <button type="button" class="bq-hud-icon-btn bqp-audio-btn" data-sfx-toggle aria-pressed="true" aria-label="${escape(tr('Party audio', locale))}">
          <span data-sfx-icon aria-hidden="true">🔊</span>
          <span class="bqp-audio-label" data-sfx-label>${escape(tr('Audio On', locale))}</span>
        </button>
      </div>
    </div>

    <!-- ═══════════════════════════════════════════════════════════════ -->
    <!-- SCREEN 1: PARTY HUB (JOIN / PUBLIC BROWSER & HOST A PARTY)      -->
    <!-- ═══════════════════════════════════════════════════════════════ -->
    <section class="bq-screen bqp-hub" data-bqp-screen="hub" aria-labelledby="bqp-hub-heading">
      <div class="bq-lobby-banner bqp-hero-banner">
        <div class="bq-split-bg bq-split-bg--hero" aria-hidden="true">
          <div class="bq-split-cyan"><div class="bq-sunburst"></div></div>
          <div class="bq-split-red"><div class="bq-speedlines"></div></div>
          <div class="bq-halftone"></div>
          <div class="bq-slash-seam"></div>
        </div>
        <div class="bqp-hero-inner">
          <div class="bqp-hero-brand">
            <img
              class="bqp-hero-logo"
              src="${escape(defaultVariant.logoSrc)}"
              alt="${escape(defaultVariant.logoAlt)}"
              width="340"
              height="220"
              fetchpriority="high"
            >
          </div>
          <div class="bqp-hero-copy">
            <span class="bq-hero-pill">${escape(tr('LIVE MULTIPLAYER PARTY MODE', locale))} · ${escape(tr('UP TO 500 RAIDERS', locale))}</span>
            <h1 id="bqp-hub-heading" class="bqp-hero-title" tabindex="-1" data-hub-heading>${escape(tr('RAID NIGHT PARTY ARENA', locale))}</h1>
            <p class="bq-hero-lead bqp-hero-lead">${escape(tr('Share a 5-letter room code with friends, your guild, or Twitch chat. Guess live 3D Warcraft silhouettes together, fight for the #1 crown each round, and claim Glory & Poo-Poo Shame awards on the final podium!', locale))}</p>
          </div>
        </div>
      </div>

      <!-- Global Disconnect / Kick Notice -->
      <div class="bqp-alert-banner" data-hub-alert hidden role="alert">
        <span class="bqp-alert-icon" aria-hidden="true">⚠️</span>
        <span data-hub-alert-text></span>
        <button type="button" class="bqp-alert-close" data-hub-alert-close aria-label="${escape(tr('Dismiss notice', locale))}">✕</button>
      </div>

      <!-- Accessible Hub Tablist -->
      <div class="bqp-tabs-wrap">
        <div class="bqp-tablist" role="tablist" aria-label="${escape(tr('Party Mode Options', locale))}" data-hub-tablist>
          <button
            type="button"
            id="bqp-tab-join"
            class="bqp-tab"
            role="tab"
            aria-selected="true"
            aria-controls="bqp-panel-join"
            tabindex="0"
            data-hub-tab="join"
          >
            <span aria-hidden="true">🎮</span>
            <span>${escape(tr('Join / Find Party', locale))}</span>
          </button>
          <button
            type="button"
            id="bqp-tab-host"
            class="bqp-tab"
            role="tab"
            aria-selected="false"
            aria-controls="bqp-panel-host"
            tabindex="-1"
            data-hub-tab="host"
          >
            <span aria-hidden="true">👑</span>
            <span>${escape(tr('Host a Party', locale))}</span>
          </button>
        </div>

        <!-- TAB PANEL 1: JOIN & PUBLIC LOBBIES BROWSER -->
        <div
          id="bqp-panel-join"
          class="bqp-tabpanel"
          role="tabpanel"
          aria-labelledby="bqp-tab-join"
          data-hub-panel="join"
        >
          <div class="bqp-join-grid">
            <!-- Join by Code Card -->
            <div class="bq-panel bqp-join-card">
              <div class="bq-panel-head">
                <div>
                  <h2 id="bqp-join-heading" class="bq-panel-title">${escape(tr('Join with Room Code', locale))}</h2>
                  <p class="bq-panel-note">${escape(tr('Enter your 5-character invite code or click any open lobby to jump straight in.', locale))}</p>
                </div>
              </div>

              <!-- Invite Deep-Link Preview -->
              <div class="bqp-invite-preview" data-invite-preview hidden role="region" aria-label="${escape(tr('Invited Party Preview', locale))}">
                <div class="bqp-invite-preview-head">
                  <span class="bqp-invite-kicker">${escape(tr('INVITE READY', locale))}</span>
                  <span class="bqp-status-pill" data-invite-status-pill>Open Lobby</span>
                </div>
                <strong class="bqp-invite-room-name" data-invite-room-name></strong>
                <p class="bqp-invite-meta" data-invite-meta></p>
                <p class="bqp-invite-safe-note" data-invite-safe-note hidden>${escape(tr('🛡️ Streamer-Safe Names enabled: a Warcraft raider tag will be auto-assigned on join.', locale))}</p>
              </div>

              <form class="bqp-form" data-join-form aria-labelledby="bqp-join-heading" novalidate>
                <div class="bqp-field">
                  <label for="bqp-join-code" class="bqp-label">
                    ${escape(tr('Room Code', locale))} <span class="bqp-req" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="bqp-join-code"
                    name="code"
                    class="bqp-input bqp-input--code"
                    type="text"
                    maxlength="8"
                    required
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="characters"
                    spellcheck="false"
                    enterkeyhint="next"
                    placeholder="K7M9P"
                    aria-describedby="bqp-join-code-hint"
                    data-join-code-input
                  >
                  <span id="bqp-join-code-hint" class="bqp-hint">${escape(tr('4–8 letters or numbers (case-insensitive).', locale))}</span>
                </div>

                <div class="bqp-field" data-join-name-field>
                  <label for="bqp-join-name" class="bqp-label">
                    ${escape(tr('Display Name', locale))} <span class="bqp-req" aria-hidden="true">*</span>
                  </label>
                  <div class="bqp-input-row">
                    <input
                      id="bqp-join-name"
                      name="name"
                      class="bqp-input"
                      type="text"
                      maxlength="22"
                      required
                      autocomplete="nickname"
                      autocorrect="off"
                      autocapitalize="none"
                      spellcheck="false"
                      enterkeyhint="go"
                      placeholder="Frostmane42"
                      aria-describedby="bqp-join-name-hint"
                      data-join-name-input
                    >
                    <button
                      type="button"
                      class="bq-tag-dice-btn bqp-dice-btn"
                      data-reroll-name="join"
                      aria-label="${escape(tr('Generate random Warcraft display name', locale))}"
                    >
                      <span aria-hidden="true">🎲</span>
                    </button>
                  </div>
                  <span id="bqp-join-name-hint" class="bqp-hint">${escape(tr('2–22 characters. Shown on live standings & podium.', locale))}</span>
                </div>

                <div class="bqp-form-actions">
                  <button type="submit" class="bq-btn bq-btn--comic-gold bqp-submit-btn" data-join-submit>
                    <span>${escape(tr('Join Party', locale))}</span>
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
                <p class="bqp-form-status" data-join-status role="status" aria-live="polite"></p>
              </form>
            </div>

            <!-- Public Lobbies Browser -->
            <search class="bq-panel bqp-browser-card" aria-labelledby="bqp-browser-heading">
              <div class="bq-panel-head">
                <div>
                  <h2 id="bqp-browser-heading" class="bq-panel-title">${escape(tr('Public Lobbies Browser', locale))}</h2>
                  <p class="bq-panel-note" data-browser-meta>${escape(tr('Live public rooms open to everyone right now.', locale))}</p>
                </div>
                <button type="button" class="bq-btn bq-btn--secondary bqp-btn-sm" data-browser-refresh>
                  <span aria-hidden="true">↻</span>
                  <span>${escape(tr('Refresh', locale))}</span>
                </button>
              </div>

              <form class="bqp-browser-filters" data-browser-form aria-label="${escape(tr('Filter public lobbies', locale))}">
                <div class="bqp-filter-field bqp-filter-field--search">
                  <label for="bqp-browser-q" class="bqp-label bqp-label--sm">${escape(tr('Search', locale))}</label>
                  <input
                    id="bqp-browser-q"
                    name="q"
                    class="bqp-input bqp-input--sm"
                    type="search"
                    autocorrect="off"
                    autocapitalize="none"
                    spellcheck="false"
                    enterkeyhint="search"
                    placeholder="${escape(tr('Host, room name, or code...', locale))}"
                    data-browser-q
                  >
                </div>
                <div class="bqp-filter-field">
                  <label for="bqp-browser-variant" class="bqp-label bqp-label--sm">${escape(tr('Variant', locale))}</label>
                  <select id="bqp-browser-variant" name="variant" class="bqp-select" data-browser-variant>
                    <option value="">${escape(tr('All Variants', locale))}</option>
                    <option value="raid-boss">${escape(tr('Raid Boss', locale))}</option>
                    <option value="world-boss">${escape(tr('World Boss', locale))}</option>
                    <option value="hero">${escape(tr('Hero', locale))}</option>
                    <option value="battle-pet">${escape(tr('Battle Pet', locale))}</option>
                    <option value="mixed">${escape(tr('Mixed Chaos', locale))}</option>
                  </select>
                </div>
                <div class="bqp-filter-field">
                  <label for="bqp-browser-difficulty" class="bqp-label bqp-label--sm">${escape(tr('Difficulty', locale))}</label>
                  <select id="bqp-browser-difficulty" name="difficulty" class="bqp-select" data-browser-difficulty>
                    <option value="">${escape(tr('All Tiers', locale))}</option>
                    <option value="easy">${escape(tr('Easy', locale))}</option>
                    <option value="medium">${escape(tr('Medium', locale))}</option>
                    <option value="hard">${escape(tr('Hard', locale))}</option>
                    <option value="insane">${escape(tr('Insane', locale))}</option>
                  </select>
                </div>
                <button type="submit" class="bq-btn bq-btn--secondary bqp-btn-sm bqp-filter-submit">${escape(tr('Filter', locale))}</button>
              </form>

              <div class="bqp-rooms-grid" data-browser-grid aria-live="polite"></div>
            </search>
          </div>
        </div>

        <!-- TAB PANEL 2: HOST A PARTY -->
        <div
          id="bqp-panel-host"
          class="bqp-tabpanel"
          role="tabpanel"
          aria-labelledby="bqp-tab-host"
          data-hub-panel="host"
          hidden
        >
          <div class="bq-panel bqp-host-panel">
            <div class="bq-panel-head">
              <div>
                <h2 id="bqp-host-heading" class="bq-panel-title">${escape(tr('Host a New Party Room', locale))}</h2>
                <p class="bq-panel-note">${escape(tr('Configure your raid trivia lobby, grab a 5-character code, and invite up to 500 friends or viewers.', locale))}</p>
              </div>
            </div>

            <form class="bqp-host-form" data-host-form aria-labelledby="bqp-host-heading" novalidate>
              <fieldset class="bqp-fieldset">
                <legend class="bqp-legend">${escape(tr('1. Host & Room Identity', locale))}</legend>
                <div class="bqp-host-row-2">
                  <div class="bqp-field">
                    <label for="bqp-host-name" class="bqp-label">
                      ${escape(tr('Host Name', locale))} <span class="bqp-req" aria-hidden="true">*</span>
                    </label>
                    <div class="bqp-input-row">
                      <input
                        id="bqp-host-name"
                        name="hostName"
                        class="bqp-input"
                        type="text"
                        maxlength="22"
                        required
                        autocomplete="nickname"
                        autocorrect="off"
                        autocapitalize="none"
                        spellcheck="false"
                        placeholder="RaidLeader42"
                        data-host-name-input
                      >
                      <button
                        type="button"
                        class="bq-tag-dice-btn bqp-dice-btn"
                        data-reroll-name="host"
                        aria-label="${escape(tr('Generate random host name', locale))}"
                      >
                        <span aria-hidden="true">🎲</span>
                      </button>
                    </div>
                  </div>
                  <div class="bqp-field">
                    <label for="bqp-room-name" class="bqp-label">${escape(tr('Room Name (Optional)', locale))}</label>
                    <input
                      id="bqp-room-name"
                      name="roomName"
                      class="bqp-input"
                      type="text"
                      maxlength="40"
                      placeholder="${escape(tr('Friday Raid Break Quiz', locale))}"
                      data-room-name-input
                    >
                  </div>
                </div>
              </fieldset>

              <fieldset class="bqp-fieldset">
                <legend class="bqp-legend">${escape(tr('2. Visibility', locale))}</legend>
                <div class="bqp-radio-grid bqp-radio-grid--2">
                  <label class="bqp-radio-card">
                    <input type="radio" name="visibility" value="private" checked>
                    <span class="bqp-radio-body">
                      <strong>🔒 ${escape(tr('Private — Invite Code / Link', locale))}</strong>
                      <small>${escape(tr('Unlisted. Only players with your code or link can join.', locale))}</small>
                    </span>
                  </label>
                  <label class="bqp-radio-card">
                    <input type="radio" name="visibility" value="public">
                    <span class="bqp-radio-body">
                      <strong>🌍 ${escape(tr('Public — Listed in Browser', locale))}</strong>
                      <small>${escape(tr('Visible in the Public Lobbies Browser for anyone to hop in.', locale))}</small>
                    </span>
                  </label>
                </div>
              </fieldset>

              <fieldset class="bqp-fieldset">
                <legend class="bqp-legend">${escape(tr('3. Quiz Variant', locale))}</legend>
                <div class="bqp-radio-grid bqp-radio-grid--5">
                  <label class="bqp-radio-pill">
                    <input type="radio" name="variant" value="raid-boss" checked>
                    <span>⚔️ ${escape(tr('Raid Boss', locale))}</span>
                  </label>
                  <label class="bqp-radio-pill">
                    <input type="radio" name="variant" value="world-boss">
                    <span>🌋 ${escape(tr('World Boss', locale))}</span>
                  </label>
                  <label class="bqp-radio-pill">
                    <input type="radio" name="variant" value="hero">
                    <span>🛡️ ${escape(tr('Hero', locale))}</span>
                  </label>
                  <label class="bqp-radio-pill">
                    <input type="radio" name="variant" value="battle-pet">
                    <span>🐾 ${escape(tr('Battle Pet', locale))}</span>
                  </label>
                  <label class="bqp-radio-pill">
                    <input type="radio" name="variant" value="mixed">
                    <span>🌀 ${escape(tr('Mixed Chaos', locale))}</span>
                  </label>
                </div>
              </fieldset>

              <div class="bqp-host-row-2">
                <fieldset class="bqp-fieldset">
                  <legend class="bqp-legend">${escape(tr('4. Difficulty', locale))}</legend>
                  <div class="bqp-radio-grid bqp-radio-grid--4">
                    <label class="bqp-radio-pill">
                      <input type="radio" name="difficulty" value="easy">
                      <span>${escape(tr('Easy', locale))}</span>
                    </label>
                    <label class="bqp-radio-pill">
                      <input type="radio" name="difficulty" value="medium" checked>
                      <span>${escape(tr('Medium', locale))}</span>
                    </label>
                    <label class="bqp-radio-pill">
                      <input type="radio" name="difficulty" value="hard">
                      <span>${escape(tr('Hard', locale))}</span>
                    </label>
                    <label class="bqp-radio-pill">
                      <input type="radio" name="difficulty" value="insane">
                      <span>${escape(tr('Insane', locale))}</span>
                    </label>
                  </div>
                </fieldset>

                <fieldset class="bqp-fieldset">
                  <legend class="bqp-legend">${escape(tr('5. Rounds', locale))}</legend>
                  <div class="bqp-radio-grid bqp-radio-grid--4">
                    <label class="bqp-radio-pill">
                      <input type="radio" name="totalRounds" value="5">
                      <span>5</span>
                    </label>
                    <label class="bqp-radio-pill">
                      <input type="radio" name="totalRounds" value="10" checked>
                      <span>10</span>
                    </label>
                    <label class="bqp-radio-pill">
                      <input type="radio" name="totalRounds" value="15">
                      <span>15</span>
                    </label>
                    <label class="bqp-radio-pill">
                      <input type="radio" name="totalRounds" value="20">
                      <span>20</span>
                    </label>
                  </div>
                </fieldset>
              </div>

              <div class="bqp-host-row-2">
                <fieldset class="bqp-fieldset">
                  <legend class="bqp-legend">${escape(tr('6. Max Players', locale))}</legend>
                  <div class="bqp-radio-grid bqp-radio-grid--5">
                    <label class="bqp-radio-pill">
                      <input type="radio" name="maxPlayers" value="16">
                      <span>16</span>
                    </label>
                    <label class="bqp-radio-pill">
                      <input type="radio" name="maxPlayers" value="40">
                      <span>40 (Raid)</span>
                    </label>
                    <label class="bqp-radio-pill">
                      <input type="radio" name="maxPlayers" value="100" checked>
                      <span>100</span>
                    </label>
                    <label class="bqp-radio-pill">
                      <input type="radio" name="maxPlayers" value="250">
                      <span>250</span>
                    </label>
                    <label class="bqp-radio-pill">
                      <input type="radio" name="maxPlayers" value="500">
                      <span>500</span>
                    </label>
                  </div>
                </fieldset>

                <fieldset class="bqp-fieldset">
                  <legend class="bqp-legend">${escape(tr('7. Auto-Advance Reveal', locale))}</legend>
                  <div class="bqp-radio-grid bqp-radio-grid--4">
                    <label class="bqp-radio-pill">
                      <input type="radio" name="autoAdvanceSec" value="0">
                      <span>${escape(tr('Manual', locale))}</span>
                    </label>
                    <label class="bqp-radio-pill">
                      <input type="radio" name="autoAdvanceSec" value="6">
                      <span>6s</span>
                    </label>
                    <label class="bqp-radio-pill">
                      <input type="radio" name="autoAdvanceSec" value="8" checked>
                      <span>8s</span>
                    </label>
                    <label class="bqp-radio-pill">
                      <input type="radio" name="autoAdvanceSec" value="12">
                      <span>12s</span>
                    </label>
                  </div>
                </fieldset>
              </div>

              <fieldset class="bqp-fieldset">
                <legend class="bqp-legend">${escape(tr('8. Streamer & Party Controls', locale))}</legend>
                <div class="bqp-check-list">
                  <div class="bqp-check-item">
                    <input id="bqp-opt-host-plays" type="checkbox" name="hostPlays" checked>
                    <label for="bqp-opt-host-plays">
                      <strong>${escape(tr('Host plays in match', locale))}</strong>
                      <span>${escape(tr('Uncheck for Spectator Host broadcast mode (great for hosting on stream while chat plays).', locale))}</span>
                    </label>
                  </div>
                  <div class="bqp-check-item">
                    <input id="bqp-opt-streamer-safe" type="checkbox" name="streamerSafeNames">
                    <label for="bqp-opt-streamer-safe">
                      <strong>🛡️ ${escape(tr('Streamer-Safe Names', locale))}</strong>
                      <span>${escape(tr('Auto-assign Warcraft callsigns (like FrostMage#42) so trolls cannot sneak inappropriate names on stream.', locale))}</span>
                    </label>
                  </div>
                  <div class="bqp-check-item">
                    <input id="bqp-opt-late-spec" type="checkbox" name="allowLateSpectators" checked>
                    <label for="bqp-opt-late-spec">
                      <strong>👀 ${escape(tr('Allow Late Joiners as Spectators', locale))}</strong>
                      <span>${escape(tr('Players who arrive after the match begins can watch live reveals and join the next rematch.', locale))}</span>
                    </label>
                  </div>
                </div>
              </fieldset>

              <div class="bqp-host-submit-bar">
                <button type="submit" class="bq-btn bq-btn--launch" data-host-submit>
                  <span>${escape(tr('CREATE PARTY LOBBY', locale))}</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
              <p class="bqp-form-status" data-host-status role="status" aria-live="polite"></p>
            </form>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════════════════════════════ -->
    <!-- SCREEN 2: LIVE PARTY LOBBY                                      -->
    <!-- ═══════════════════════════════════════════════════════════════ -->
    <section class="bq-screen bqp-lobby" data-bqp-screen="lobby" hidden aria-labelledby="bqp-lobby-heading">
      <div class="bq-panel bqp-lobby-header-card">
        <div class="bqp-lobby-title-col">
          <div class="bqp-lobby-kicker-row">
            <span class="bqp-status-pill bqp-status-pill--open" data-lobby-status-pill>OPEN LOBBY</span>
            <span class="bqp-mini-badge" data-lobby-vis-badge>PRIVATE</span>
            <span class="bqp-mini-badge bqp-mini-badge--safe" data-lobby-safe-badge hidden>🛡️ STREAMER-SAFE</span>
          </div>
          <h2 id="bqp-lobby-heading" class="bqp-lobby-room-name" tabindex="-1" data-lobby-room-name>Raid Party</h2>
          <p class="bqp-lobby-host-line" data-lobby-host-line></p>
          <div class="bqp-settings-strip" data-lobby-settings-strip></div>
        </div>

        <div class="bqp-code-box">
          <span id="bqp-code-label" class="bqp-code-label">${escape(tr('ROOM CODE', locale))}</span>
          <p class="bqp-code-value" data-lobby-code aria-labelledby="bqp-code-label">-----</p>
          <div class="bqp-code-actions">
            <button type="button" class="bq-btn bq-btn--comic-gold bqp-btn-sm" data-copy-invite>
              <span aria-hidden="true">🔗</span>
              <span>${escape(tr('Copy Invite Link', locale))}</span>
            </button>
            <button type="button" class="bq-btn bq-btn--secondary bqp-btn-sm" data-toggle-hide-code aria-pressed="false">
              <span aria-hidden="true">👁️</span>
              <span data-hide-code-label>${escape(tr('Hide Code', locale))}</span>
            </button>
          </div>
          <span class="bqp-copy-feedback" data-lobby-copy-status role="status" aria-live="polite"></span>
        </div>
      </div>

      <!-- Host Quick Controls Bar -->
      <div class="bq-panel bqp-host-controls" data-lobby-host-controls hidden>
        <div class="bqp-host-controls-head">
          <span class="bqp-host-controls-title">👑 ${escape(tr('Host Controls', locale))}</span>
          <div class="bqp-host-controls-btns">
            <button type="button" class="bq-btn bq-btn--secondary bqp-btn-sm" data-toggle-lock aria-pressed="false">
              <span data-lock-label>🔓 ${escape(tr('Lock Lobby', locale))}</span>
            </button>
            <button type="button" class="bq-btn bq-btn--secondary bqp-btn-sm" data-toggle-lobby-settings aria-expanded="false" aria-controls="bqp-inline-settings-form">
              <span>⚙️ ${escape(tr('Edit Settings', locale))}</span>
            </button>
            <button type="button" class="bq-btn bq-btn--ghost bqp-btn-sm bqp-btn-danger" data-leave-room>
              <span>${escape(tr('End Party', locale))}</span>
            </button>
          </div>
        </div>

        <form id="bqp-inline-settings-form" class="bqp-inline-settings" data-lobby-settings-form hidden>
          <div class="bqp-inline-settings-grid">
            <div class="bqp-field">
              <label for="bqp-edit-variant" class="bqp-label bqp-label--sm">${escape(tr('Variant', locale))}</label>
              <select id="bqp-edit-variant" name="variant" class="bqp-select">
                <option value="raid-boss">${escape(tr('Raid Boss', locale))}</option>
                <option value="world-boss">${escape(tr('World Boss', locale))}</option>
                <option value="hero">${escape(tr('Hero', locale))}</option>
                <option value="battle-pet">${escape(tr('Battle Pet', locale))}</option>
                <option value="mixed">${escape(tr('Mixed Chaos', locale))}</option>
              </select>
            </div>
            <div class="bqp-field">
              <label for="bqp-edit-difficulty" class="bqp-label bqp-label--sm">${escape(tr('Difficulty', locale))}</label>
              <select id="bqp-edit-difficulty" name="difficulty" class="bqp-select">
                <option value="easy">${escape(tr('Easy', locale))}</option>
                <option value="medium">${escape(tr('Medium', locale))}</option>
                <option value="hard">${escape(tr('Hard', locale))}</option>
                <option value="insane">${escape(tr('Insane', locale))}</option>
              </select>
            </div>
            <div class="bqp-field">
              <label for="bqp-edit-rounds" class="bqp-label bqp-label--sm">${escape(tr('Rounds', locale))}</label>
              <select id="bqp-edit-rounds" name="totalRounds" class="bqp-select">
                <option value="5">5</option>
                <option value="10">10</option>
                <option value="15">15</option>
                <option value="20">20</option>
              </select>
            </div>
            <div class="bqp-field">
              <label for="bqp-edit-advance" class="bqp-label bqp-label--sm">${escape(tr('Auto-Advance', locale))}</label>
              <select id="bqp-edit-advance" name="autoAdvanceSec" class="bqp-select">
                <option value="0">${escape(tr('Manual Host Control', locale))}</option>
                <option value="6">6s</option>
                <option value="8">8s</option>
                <option value="12">12s</option>
              </select>
            </div>
          </div>
          <div class="bqp-inline-settings-foot">
            <button type="submit" class="bq-btn bq-btn--comic-gold bqp-btn-sm" data-lobby-settings-submit>${escape(tr('Apply Settings', locale))}</button>
          </div>
        </form>
      </div>

      <!-- Live Roster -->
      <div class="bq-panel bqp-roster-panel">
        <div class="bq-panel-head">
          <div>
            <h3 class="bq-panel-title" data-lobby-roster-heading>${escape(tr('Raiders in Lobby', locale))}</h3>
            <p class="bq-panel-note" data-lobby-roster-sub></p>
          </div>
          <button type="button" class="bq-btn bq-btn--ghost bqp-btn-sm" data-leave-room data-player-leave-btn>
            <span>${escape(tr('Leave Party', locale))}</span>
          </button>
        </div>
        <ul class="bqp-roster-grid" data-lobby-roster aria-label="${escape(tr('Players in lobby', locale))}"></ul>
        <p class="bqp-roster-overflow" data-lobby-overflow hidden></p>
      </div>

      <!-- Start CTA / Waiting Footer -->
      <div class="bqp-lobby-launch-bar">
        <div class="bqp-host-start-wrap" data-lobby-host-start hidden>
          <button type="button" class="bq-btn bq-btn--launch" data-start-match>
            <span aria-hidden="true">▶</span>
            <span>${escape(tr('START PARTY MATCH', locale))}</span>
            <span aria-hidden="true">→</span>
          </button>
          <p class="bqp-start-note" data-start-note>${escape(tr('Starting locks the lobby to new players and launches Round 1 for everyone simultaneously.', locale))}</p>
        </div>
        <div class="bqp-waiting-banner" data-lobby-waiting hidden>
          <span class="bqp-waiting-pulse" aria-hidden="true"></span>
          <span data-lobby-waiting-text>${escape(tr('Waiting for the host to start the match...', locale))}</span>
        </div>
        <p class="bqp-form-status" data-lobby-action-status role="status" aria-live="polite"></p>
      </div>
    </section>

    <!-- ═══════════════════════════════════════════════════════════════ -->
    <!-- SCREEN 3: LIVE GAMEPLAY ARENA                                   -->
    <!-- ═══════════════════════════════════════════════════════════════ -->
    <section class="bq-screen bq-arena bqp-arena" data-bqp-screen="play" hidden aria-labelledby="bqp-arena-heading">
      <h2 id="bqp-arena-heading" class="bq-sr-only" tabindex="-1" data-arena-heading>${escape(tr('Live Party Silhouette Arena', locale))}</h2>

      <div class="bq-hud bqp-hud">
        <div class="bq-hud-left">
          <button type="button" class="bq-hud-quit" data-leave-room data-arena-leave-btn aria-label="${escape(tr('Leave party', locale))}">← ${escape(tr('Leave', locale))}</button>
          <span class="bq-hud-pill bqp-hud-code" data-hud-code>PARTY</span>
          <button type="button" class="bq-hud-icon-btn bqp-hud-hide-btn" data-toggle-hide-code aria-pressed="false" aria-label="${escape(tr('Hide room code', locale))}" title="${escape(tr('Hide / Show room code', locale))}">👁️</button>
          <span class="bq-hud-pill bq-hud-pill--variant" data-hud-variant>RAID BOSS</span>
          <span class="bq-hud-pill bq-hud-pill--diff" data-hud-diff>MEDIUM</span>
          <span class="bq-hud-pill bq-hud-pill--round" data-hud-round>ROUND 1 / 10</span>
          <span class="bqp-spectator-pill" data-hud-spectator hidden>👀 ${escape(tr('SPECTATOR', locale))}</span>
        </div>
        <div class="bq-hud-right">
          <span class="bqp-hud-rank" data-hud-rank hidden>#1</span>
          <span class="bq-hud-streak" data-hud-streak hidden>🔥 0x</span>
          <span class="bq-hud-score">
            <small>${escape(tr('SCORE', locale))}</small>
            <strong data-hud-score>0</strong>
          </span>
          <button type="button" class="bq-hud-icon-btn bqp-hud-audio-btn" data-sfx-toggle aria-pressed="true" aria-label="${escape(tr('Party audio', locale))}">
            <span data-sfx-icon aria-hidden="true">🔊</span>
          </button>
        </div>
      </div>

      <!-- Live Locked-In Progress Meter (hidden during reveal so leader banner sits above the fold) -->
      <div class="bqp-progress-strip" data-progress-strip>
        <div class="bqp-progress-meta">
          <span class="bqp-progress-text" data-locked-text>0 / 0 raiders locked in</span>
          <span class="bqp-progress-you" data-locked-you hidden>✓ ${escape(tr('Locked in!', locale))}</span>
        </div>
        <div class="bqp-progress-track" role="progressbar" aria-label="${escape(tr('Raiders locked in', locale))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-locked-bar-wrap>
          <div class="bqp-progress-fill" data-locked-fill></div>
        </div>
      </div>

      <!-- 16:9 Pokémon × Borderlands 3D Stage -->
      <div class="bq-stage bqp-stage" data-bqp-stage data-phase="mystery">
        <div class="bq-split-bg bq-mystery-bg" aria-hidden="true">
          <div class="bq-split-cyan"><div class="bq-sunburst"></div></div>
          <div class="bq-split-red"><div class="bq-speedlines"></div></div>
          <div class="bq-halftone"></div>
          <div class="bq-slash-seam"></div>
        </div>

        <canvas class="bq-splash-canvas" data-splash-canvas aria-hidden="true"></canvas>
        <div class="bq-impact-flash" data-impact-flash aria-hidden="true"></div>
        <div class="bq-shockwave" data-shockwave aria-hidden="true"></div>

        <!-- Left Lane: Live 3D WebGL Silhouette -->
        <div class="bq-model-lane">
          <div class="bq-model-halo" aria-hidden="true"></div>
          <div class="bq-model-host" data-model-host aria-label="${escape(tr('3D Silhouette Stage', locale))}"></div>
          <div class="bqp-webgl-fallback" data-webgl-fallback hidden>
            <span class="bqp-fallback-emblem" aria-hidden="true">⚔️</span>
            <strong data-webgl-fallback-text>${escape(tr('Mystery Warcraft Silhouette', locale))}</strong>
          </div>
          <div class="bq-model-loader" data-model-loader>
            <div class="bq-loader-ring" aria-hidden="true"></div>
            <span data-loader-text>${escape(tr('Summoning Silhouette...', locale))}</span>
          </div>
          <div class="bq-stage-tools" data-stage-tools hidden>
            <button type="button" class="bq-mini-pill" data-toggle-comic aria-pressed="true">${escape(tr('Comic Ink', locale))}</button>
            <button type="button" class="bq-mini-pill" data-replay-roar>${escape(tr('Roar!', locale))}</button>
          </div>
        </div>

        <!-- Right Lane: Mystery Lockup OR Reveal Slam -->
        <div class="bq-callout-lane">
          <div class="bq-mystery-lockup" data-mystery-lockup>
            <div class="bq-qmark-3d bq-qmark-3d--stage" aria-hidden="true">?</div>
            <img
              class="bq-stage-mashup-logo"
              data-stage-logo
              src="${escape(defaultVariant.logoSrc)}"
              alt="${escape(defaultVariant.logoAlt)}"
              width="340"
              height="220"
            >
            <div class="bq-mystery-chips">
              <span class="bq-era-hint" data-era-hint hidden></span>
              <span class="bq-twist-badge" data-twist-badge hidden>${escape(tr('ROTATED SILHOUETTE', locale))}</span>
            </div>
          </div>

          <div class="bq-reveal-lockup" data-reveal-lockup hidden>
            <div class="bq-result-stamp" data-result-stamp>CORRECT! +1,000 PTS</div>
            <p class="bq-its-kicker">${escape(tr("IT'S...", locale))}</p>
            <h2 class="bq-reveal-name" data-reveal-name>ILLIDAN STORMRAGE</h2>
            <div class="bq-reveal-raid-bar">
              <span class="bq-reveal-raid" data-reveal-raid>Black Temple</span>
              <span class="bq-reveal-sep" aria-hidden="true">·</span>
              <span class="bq-reveal-exp" data-reveal-exp>The Burning Crusade</span>
            </div>
            <div class="bq-reveal-stats" data-reveal-stats></div>
          </div>
        </div>

        <!-- Countdown Timer Dock -->
        <div class="bq-stage-timer-dock" data-stage-timer-dock>
          <div class="bq-timer-wrap" data-timer-wrap>
            <div class="bq-timer-head">
              <span>${escape(tr('TIME', locale))}</span>
              <strong data-timer-sec>20.0s</strong>
            </div>
            <div class="bq-timer-track" role="progressbar" aria-label="${escape(tr('Round time remaining', locale))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" data-timer-bar-wrap>
              <div class="bq-timer-fill" data-timer-fill></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Locked-in confirmation & inline arena error feedback (outside nowrap lockup!) -->
      <div class="bqp-lockin-pill" data-stage-lockin hidden role="status" aria-live="polite">✓ ${escape(tr('ANSWER LOCKED IN — WAITING FOR PARTY...', locale))}</div>
      <p class="bqp-form-status bqp-arena-status" data-arena-status role="status" aria-live="polite"></p>

      <!-- WHO'S IN THE LEAD Banner positioned above choices so it's immediately above the fold on desktop/OBS -->
      <div class="bqp-leader-banner" data-leader-banner hidden>
        <div class="bqp-leader-crown" aria-hidden="true">👑</div>
        <div class="bqp-leader-copy">
          <div class="bqp-leader-top">
            <span class="bqp-leader-kicker">${escape(tr("WHO'S IN THE LEAD", locale))}</span>
            <span class="bqp-lead-change-badge" data-lead-change-badge hidden>⚡ ${escape(tr('LEAD CHANGE!', locale))}</span>
          </div>
          <strong class="bqp-leader-headline" data-leader-headline></strong>
          <p class="bqp-leader-margin" data-leader-margin></p>
        </div>
        <div class="bqp-reveal-countdown-badge" data-reveal-countdown hidden></div>
      </div>

      <!-- 4 Multiple Choice Comic Buttons (with live vote breakdown bars on reveal) -->
      <div class="bq-choices bqp-choices" data-choices role="group" aria-label="${escape(tr('Choose the answer', locale))}"></div>

      <!-- Host Quick Control Strip (Force Reveal / Next Round) -->
      <div class="bqp-host-play-bar" data-host-play-bar hidden>
        <span class="bqp-auto-advance-note" data-auto-advance-note></span>
        <button type="button" class="bq-btn bq-btn--next" data-host-next>
          <span data-host-next-label>${escape(tr('Force Reveal', locale))}</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>

      <!-- Live Top 5 Standings Strip during Reveal -->
      <div class="bqp-reveal-panel" data-reveal-panel hidden>
        <div class="bq-panel bqp-top5-panel">
          <div class="bq-panel-head bqp-top5-head">
            <h3 class="bq-panel-title">${escape(tr('Live Top 5 Standings', locale))}</h3>
            <span class="bqp-your-delta-pill" data-your-delta-pill hidden></span>
          </div>
          <ol class="bqp-top5-list" data-top5-list></ol>
          <div class="bqp-your-standing-row" data-your-standing-row hidden></div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════════════════════════════ -->
    <!-- SCREEN 4: END-OF-GAME PODIUM & MARIO PARTY AWARDS               -->
    <!-- ═══════════════════════════════════════════════════════════════ -->
    <section class="bq-screen bqp-podium-screen" data-bqp-screen="podium" hidden aria-labelledby="bqp-podium-heading">
      <div class="bq-summary-hero bqp-podium-hero">
        <div class="bq-split-bg bq-split-bg--summary" aria-hidden="true">
          <div class="bq-split-cyan"><div class="bq-sunburst"></div></div>
          <div class="bq-split-red"><div class="bq-speedlines"></div></div>
          <div class="bq-halftone"></div>
          <div class="bq-slash-seam"></div>
        </div>

        <div class="bqp-podium-hero-inner">
          <span class="bq-hero-pill" data-podium-meta>PARTY COMPLETE</span>
          <h2 id="bqp-podium-heading" class="bqp-podium-title" tabindex="-1" data-podium-heading>${escape(tr('FINAL PARTY PODIUM', locale))}</h2>

          <!-- Olympic / Comic Gold, Silver, Bronze Podium -->
          <div class="bqp-olympic-podium" data-olympic-podium data-count="3" role="region" aria-label="${escape(tr('Top three winners podium', locale))}"></div>

          <!-- Personal Placement Callout -->
          <div class="bqp-your-finish" data-your-finish hidden></div>
        </div>
      </div>

      <!-- End-of-Match Action Bar -->
      <div class="bqp-podium-actions">
        <button type="button" class="bq-btn bq-btn--launch" data-rematch-btn hidden>
          <span aria-hidden="true">🔁</span>
          <span>${escape(tr('Play Again (Same Room Code)', locale))}</span>
        </button>
        <button type="button" class="bq-btn bq-btn--comic-gold" data-copy-recap-btn>
          <span aria-hidden="true">📋</span>
          <span>${escape(tr('Copy Party Recap', locale))}</span>
        </button>
        <button type="button" class="bq-btn bq-btn--secondary bqp-btn-sm" data-toggle-hide-code aria-pressed="false">
          <span aria-hidden="true">👁️</span>
          <span data-hide-code-label>${escape(tr('Hide Code', locale))}</span>
        </button>
        <button type="button" class="bq-btn bq-btn--secondary" data-back-hub-btn>
          <span data-back-hub-label>${escape(tr('Back to Party Hub', locale))}</span>
        </button>
        <span class="bq-copy-status" data-podium-status role="status" aria-live="polite"></span>
      </div>

      <!-- Mario Party-Style Superlative & Poo-Poo Shame Awards Grid -->
      <section class="bq-panel bqp-awards-panel" data-awards-section aria-labelledby="bqp-awards-heading">
        <div class="bq-panel-head">
          <div>
            <h3 id="bqp-awards-heading" class="bq-panel-title">🏆 ${escape(tr('Party Superlatives & Shame Awards', locale))}</h3>
            <p class="bq-panel-note">${escape(tr('Glory, clutch brains, and gloriously terrible clicks from tonight’s raid.', locale))}</p>
          </div>
        </div>
        <div class="bqp-awards-grid" data-podium-awards></div>
      </section>

      <!-- Full Match Leaderboard + Shame Last Place Callout -->
      <section class="bq-panel bqp-full-lb-panel" aria-labelledby="bqp-full-lb-heading">
        <div class="bq-panel-head">
          <div>
            <h3 id="bqp-full-lb-heading" class="bq-panel-title">${escape(tr('Full Match Leaderboard', locale))}</h3>
            <p class="bq-panel-note" data-podium-lb-note></p>
          </div>
        </div>
        <div class="bq-lb-table-wrap" tabindex="0" role="region" aria-label="${escape(tr('Final party leaderboard table', locale))}">
          <table class="bq-lb-table bqp-lb-table">
            <caption class="bq-sr-only">${escape(tr('Final Party Match Standings', locale))}</caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">${escape(tr('Raider', locale))}</th>
                <th scope="col">${escape(tr('Accuracy', locale))}</th>
                <th scope="col">${escape(tr('Avg Speed', locale))}</th>
                <th scope="col">${escape(tr('Best Streak', locale))}</th>
                <th scope="col">${escape(tr('Score', locale))}</th>
              </tr>
            </thead>
            <tbody data-podium-lb-body></tbody>
          </table>
        </div>

        <!-- Shame Last Place Callout -->
        <div class="bqp-shame-callout" data-shame-callout hidden role="region" aria-label="${escape(tr('Shame Last Place Callout', locale))}">
          <div class="bqp-shame-emoji" aria-hidden="true">💩</div>
          <div class="bqp-shame-copy">
            <span class="bqp-shame-kicker">${escape(tr('BOTTOM OF THE DPS METER · SHAME LAST PLACE', locale))}</span>
            <strong class="bqp-shame-headline" data-shame-headline></strong>
            <p class="bqp-shame-flavor" data-shame-flavor></p>
          </div>
        </div>
      </section>
    </section>
  </main>
</body>
</html>`;
}
