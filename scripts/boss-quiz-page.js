import { escape } from '../src/cartography.js';
import {
  alternateLinksHtml,
  DEFAULT_LOCALE,
  localizePath,
  ogLocaleMetaHtml,
  tr,
} from '../src/i18n.js';
import { atlasRootPath, bossQuizPartyPath, bossQuizPath, libraryPath, modelsPath, toursPath } from '../src/library-paths.js';
import {
  ALL_RAID_BOSSES,
  BOSS_QUIZ_DIFFICULTY_LIST,
  getPoolForDifficulty,
  QUIZ_VARIANT_LIST,
  QUIZ_VARIANTS,
} from '../src/boss-quiz-logic.js';
import { SPLASH_FONTS_STYLESHEET_URL } from '../src/splash-themes.js';
import { formatTemplate } from './catalogue-page.js';
import { renderSiteHeader } from './site-nav.js';
import { SOCIAL_CARD_HEIGHT, SOCIAL_CARD_WIDTH } from './render-social-card.js';

const productionOrigin = 'https://wowcosmos.com';
export { bossQuizPath };
export const bossQuizSocialImagePath = '/social/boss-quiz.png';

export function renderBossQuizPage(origin = productionOrigin, locale = DEFAULT_LOCALE) {
  const canonical = new URL(localizePath(bossQuizPath, locale), origin).href;
  const homeUrl = new URL(localizePath('/', locale), origin).href;
  const ogImage = new URL(bossQuizSocialImagePath, origin).href;
  const locAtlas = localizePath(atlasRootPath, locale);
  const locModels = localizePath(modelsPath, locale);
  const locLibrary = localizePath(libraryPath, locale);
  const locTours = localizePath(toursPath, locale);
  const locQuiz = localizePath(bossQuizPath, locale);
  const locParty = localizePath(bossQuizPartyPath, locale);

  const defaultVariant = QUIZ_VARIANTS['raid-boss'];
  const total3DModels = QUIZ_VARIANT_LIST.reduce((acc, v) => acc + v.estimatedTotal, 0);

  const title = formatTemplate(
    'bossQuiz.meta.title',
    "Who's That Raid Boss?! · World Boss, Hero & Battle Pet 3D Quiz · WoWCosmos",
    undefined,
    locale,
  );
  const description = formatTemplate(
    'bossQuiz.meta.description',
    `Guess World of Warcraft Raid Bosses, World Bosses, Heroes, and Battle Pets from live 3D silhouettes across ${total3DModels.toLocaleString('en-US')}+ models! Play Easy, Medium, Hard, or Insane, race Daily Challenges, climb Ranked Leaderboards, and explode every reveal in Borderlands comic style.`,
    { count: total3DModels },
    locale,
  );
  const keywords = formatTemplate(
    'bossQuiz.meta.keywords',
    "Who's That Raid Boss, Who's That Battle Pet, Who's That World Boss, Who's That Hero, World of Warcraft silhouette quiz, WoW trivia game, Daily WoW quiz, WoWCosmos",
    undefined,
    locale,
  );
  const imageAlt = formatTemplate(
    'bossQuiz.meta.imageAlt',
    "Who's That Raid Boss?! 3D World of Warcraft silhouette quiz with World Boss, Hero, and Battle Pet modes on WoWCosmos",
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
        name: tr("Who's That Raid Boss?! · WoWCosmos", locale),
        url: canonical,
        description,
        applicationCategory: 'GameApplication',
        genre: ['Trivia', 'Quiz', '3D Silhouette Game'],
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
          { '@type': 'ListItem', position: 2, name: tr("Who's That Raid Boss?!", locale), item: canonical },
        ],
      },
    ],
  };

  const variantCardsHtml = QUIZ_VARIANT_LIST.map((variant) => {
    const isDefault = variant.id === 'raid-boss';
    return `<button
      type="button"
      class="bq-variant-card bq-variant-card--${escape(variant.id)}"
      data-variant-select="${escape(variant.id)}"
      aria-pressed="${isDefault ? 'true' : 'false'}"
    >
      <span class="bq-variant-logo-wrap">
        <img
          class="bq-variant-logo"
          src="${escape(variant.logoSrc)}"
          alt="${escape(variant.logoAlt)}"
          width="320"
          height="200"
          decoding="async"
        >
      </span>
      <span class="bq-variant-meta">
        <span class="bq-variant-count">${variant.estimatedTotal.toLocaleString('en-US')} ${escape(tr(variant.nounPlural, locale))}</span>
        <span class="bq-variant-desc">${escape(tr(variant.description, locale))}</span>
      </span>
    </button>`;
  }).join('\n            ');

  const diffCardsHtml = BOSS_QUIZ_DIFFICULTY_LIST.map((diff) => {
    const poolCount = getPoolForDifficulty(diff.id, ALL_RAID_BOSSES).length;
    const isDefault = diff.id === 'medium';
    return `<button
      type="button"
      class="bq-diff-card bq-diff-card--${escape(diff.id)}"
      data-diff-select="${escape(diff.id)}"
      aria-pressed="${isDefault ? 'true' : 'false'}"
    >
      <span class="bq-diff-head">
        <span class="bq-diff-name">${escape(tr(diff.label, locale))}</span>
        <span class="bq-diff-badge">${escape(tr(diff.badge, locale))}</span>
      </span>
      <span class="bq-diff-desc">${escape(tr(diff.description, locale))}</span>
      <span class="bq-diff-meta">
        <span data-diff-count="${escape(diff.id)}">${poolCount} ${escape(tr('Bosses', locale))}</span>
        <span>${diff.timerSec}s</span>
        <span>${diff.multiplier.toFixed(2).replace(/\.00$/, '')}x ${escape(tr('Pts', locale))}</span>
      </span>
      <span class="bq-diff-best" data-diff-best="${escape(diff.id)}">${escape(tr('Best: —', locale))}</span>
    </button>`;
  }).join('\n            ');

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
${alternateLinksHtml(bossQuizPath, origin).join('\n')}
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
  <script type="module" src="/src/analytics.js"></script>
  <script type="module" src="/src/site-nav.js"></script>
  <script type="module" src="/src/boss-quiz.js"></script>
</head>
<body class="bq-body">
  <a href="#bq-main" class="bq-skip-link">${escape(tr("Skip to Who's That Raid Boss?!", locale))}</a>
  ${renderSiteHeader({ page: 'Boss Quiz', basePath: bossQuizPath, locale })}

  <main
    id="bq-main"
    class="bq-shell"
    data-bq-shell
    data-view="lobby"
    data-variant="raid-boss"
    data-locale="${escape(locale)}"
    data-atlas-href="${escape(locAtlas)}"
    data-models-href="${escape(locModels)}"
    data-library-href="${escape(locLibrary)}"
    data-tours-href="${escape(locTours)}"
    data-quiz-path="${escape(locQuiz)}"
    data-production-origin="${escape(productionOrigin)}"
  >
    <div class="bq-sr-only" aria-live="polite" aria-atomic="true" data-bq-announcer></div>

    <!-- ═══════════════════════════════════════════════════════════════ -->
    <!-- SCREEN 1: COMIC ARENA LOBBY & RANKED LEADERBOARD                -->
    <!-- ═══════════════════════════════════════════════════════════════ -->
    <section class="bq-screen bq-lobby" data-bq-screen="lobby" aria-labelledby="bq-hero-heading">
      <div class="bq-lobby-banner">
        <div class="bq-split-bg bq-split-bg--hero" aria-hidden="true">
          <div class="bq-split-cyan">
            <div class="bq-sunburst"></div>
          </div>
          <div class="bq-split-red">
            <div class="bq-speedlines"></div>
          </div>
          <div class="bq-halftone"></div>
          <div class="bq-slash-seam"></div>
        </div>

        <div class="bq-hero-inner">
          <div class="bq-hero-logo-stage">
            <img
              class="bq-hero-mashup-logo"
              data-hero-logo
              src="${escape(defaultVariant.logoSrc)}"
              alt="${escape(defaultVariant.logoAlt)}"
              width="520"
              height="339"
              fetchpriority="high"
            >
            <h1 id="bq-hero-heading" class="bq-sr-only" tabindex="-1" data-hero-sr-title>${escape(defaultVariant.title)}</h1>
          </div>

          <div class="bq-hero-copy">
            <div class="bq-qmark-3d bq-qmark-3d--hero" aria-hidden="true">?</div>
            <span class="bq-hero-pill" data-hero-pill>${escape(tr('LIVE 3D SILHOUETTE ARENA', locale))} · 4 ${escape(tr('VARIANTS', locale))} · ${total3DModels.toLocaleString('en-US')}+ ${escape(tr('MODELS', locale))}</span>
            <p class="bq-hero-lead" data-hero-lead>${escape(tr('Read the pitch-black 3D silhouette, lock in your pick before the clock burns out, and watch every Raid Boss, World Boss, Hero, or Battle Pet explode into a full Borderlands comic reveal!', locale))}</p>
            <div class="bq-hero-actions">
              <button type="button" class="bq-btn bq-btn--hero-play" data-start-game data-hero-quick-play>
                <span class="bq-play-tri" aria-hidden="true">▶</span>
                <span class="bq-launch-label" data-start-label>${escape(tr('QUICK PLAY · DAILY CHALLENGE', locale))}</span>
                <span aria-hidden="true">→</span>
              </button>
              <a href="${escape(locParty)}" class="bq-btn bq-btn--hero-party" data-party-mode-cta>
                <span aria-hidden="true">🎉</span>
                <span>${escape(tr('Play with Friends (Party Mode)', locale))}</span>
              </a>
              <a href="#bq-lobby-setup" class="bq-btn bq-btn--hero-customize">${escape(tr('Customize Mode', locale))} <span aria-hidden="true">↓</span></a>
            </div>
            <div class="bq-hero-tag-bar">
              <label for="bq-hero-callsign-input" class="bq-hero-tag-label">${escape(tr('Playing as', locale))}</label>
              <div class="bq-tag-input-group">
                <input
                  id="bq-hero-callsign-input"
                  name="callsign"
                  class="bq-callsign-input bq-callsign-input--hero"
                  type="text"
                  maxlength="24"
                  autocomplete="nickname"
                  autocorrect="off"
                  autocapitalize="none"
                  spellcheck="false"
                  enterkeyhint="done"
                  placeholder="Frostmane42"
                  data-callsign-input
                >
                <button
                  type="button"
                  class="bq-tag-dice-btn"
                  data-reroll-callsign
                  aria-label="${escape(tr('Generate random Warcraft Raider Tag', locale))}"
                >
                  <span aria-hidden="true">🎲</span>
                </button>
              </div>
            </div>
            <div class="bq-hero-badge-strip">
              <span>439 RAID BOSSES</span>
              <span>80+ WORLD BOSSES</span>
              <span>103 HEROES</span>
              <span>2,982 BATTLE PETS</span>
            </div>
          </div>
        </div>
      </div>

      <div id="bq-lobby-setup" class="bq-lobby-content">
        <!-- Incoming Friend Challenge Banner -->
        <div class="bq-challenge-banner" data-challenge-banner hidden role="region" aria-label="${escape(tr('Friend Challenge', locale))}">
          <div class="bq-challenge-icon" aria-hidden="true">⚔️</div>
          <div class="bq-challenge-copy">
            <p class="bq-challenge-kicker">${escape(tr('INCOMING SEEDED CHALLENGE', locale))}</p>
            <strong class="bq-challenge-headline" data-challenge-headline>${escape(tr('A rival challenged you to beat their score!', locale))}</strong>
            <p class="bq-challenge-meta" data-challenge-meta></p>
          </div>
          <div class="bq-challenge-actions">
            <button type="button" class="bq-btn bq-btn--comic-gold" data-challenge-accept>${escape(tr('Accept Challenge', locale))}</button>
            <button type="button" class="bq-btn bq-btn--ghost" data-challenge-dismiss>${escape(tr('Dismiss', locale))}</button>
          </div>
        </div>

        <!-- Live Multiplayer Party Mode Callout -->
        <aside class="bq-party-callout" aria-labelledby="bq-party-callout-heading">
          <div class="bq-party-callout-copy">
            <span class="bq-party-callout-kicker">${escape(tr('NEW · LIVE JACKBOX-STYLE MULTIPLAYER · UP TO 500 RAIDERS', locale))}</span>
            <h2 id="bq-party-callout-heading" class="bq-party-callout-title">${escape(tr('PLAY WITH FRIENDS, GUILDIES, OR STREAM CHAT!', locale))}</h2>
            <p class="bq-party-callout-desc">${escape(tr('Host a private room code or jump into Public Lobbies for synchronized 3D silhouette rounds, live leader takeovers, Gold/Silver/Bronze podiums, and hilarious Party Awards.', locale))}</p>
          </div>
          <a href="${escape(locParty)}" class="bq-btn bq-btn--hero-party">
            <span aria-hidden="true">👑</span>
            <span>${escape(tr('Enter Party Mode', locale))} →</span>
          </a>
        </aside>

        <!-- 1. Choose Quiz Variant (4 Custom Pokémon × WoW Logos!) -->
        <div class="bq-panel">
          <div class="bq-panel-head">
            <div>
              <h2 class="bq-panel-title">${escape(tr('1. Choose Your Variant', locale))}</h2>
              <p class="bq-panel-note">${escape(tr('Every variant renders live 3D silhouettes, custom Borderlands reveals, Daily seeds & Ranked Leaderboards.', locale))}</p>
            </div>
            <div class="bq-callsign-wrap">
              <label for="bq-callsign-input" class="bq-callsign-label">${escape(tr('Raider Tag', locale))}</label>
              <div class="bq-tag-input-group">
                <input
                  id="bq-callsign-input"
                  name="callsign"
                  class="bq-callsign-input"
                  type="text"
                  maxlength="24"
                  autocomplete="nickname"
                  autocorrect="off"
                  autocapitalize="none"
                  spellcheck="false"
                  enterkeyhint="done"
                  placeholder="Frostmane42"
                  data-callsign-input
                >
                <button
                  type="button"
                  class="bq-tag-dice-btn"
                  data-reroll-callsign
                  aria-label="${escape(tr('Generate random Warcraft Raider Tag', locale))}"
                >
                  <span aria-hidden="true">🎲</span>
                </button>
              </div>
            </div>
          </div>
          <div class="bq-variant-grid" role="group" aria-label="${escape(tr('Quiz variant', locale))}">
            ${variantCardsHtml}
          </div>
        </div>

        <!-- 2. Game Mode Selection -->
        <div class="bq-panel">
          <div class="bq-panel-head">
            <h2 class="bq-panel-title">${escape(tr('2. Choose Game Mode', locale))}</h2>
            <span class="bq-panel-note" data-variant-status>${escape(tr('Active Pool: 439 Raid Bosses ready', locale))}</span>
          </div>

          <div class="bq-mode-grid" role="group" aria-label="${escape(tr('Game Mode', locale))}">
            <button type="button" class="bq-mode-card bq-mode-card--daily" data-mode-select="daily" aria-pressed="true">
              <span class="bq-mode-top">
                <span class="bq-mode-title">${escape(tr('Daily Challenge', locale))}</span>
                <span class="bq-daily-num" data-daily-num>#1</span>
              </span>
              <span class="bq-mode-desc">${escape(tr('One shared 5-round global seed per variant & difficulty. Resets every day at 00:00 UTC.', locale))}</span>
              <span class="bq-mode-tags">
                <span class="bq-tag bq-tag--gold" data-daily-countdown>--:--:--</span>
                <span class="bq-tag" data-daily-streak>0d streak</span>
                <span class="bq-tag bq-tag--done" data-daily-done hidden>${escape(tr('Completed', locale))}</span>
              </span>
            </button>

            <button type="button" class="bq-mode-card" data-mode-select="ranked" aria-pressed="false">
              <span class="bq-mode-top">
                <span class="bq-mode-title">${escape(tr('Ranked 10-Round', locale))}</span>
                <span class="bq-tag bq-tag--cyan">${escape(tr('LADDER', locale))}</span>
              </span>
              <span class="bq-mode-desc">${escape(tr('Battle 10 silhouettes against Azeroth Lore Rivals, earn Competitive Rank Tiers, and climb the leaderboard.', locale))}</span>
              <span class="bq-mode-tags">
                <span class="bq-tag">10 Rounds</span>
                <span class="bq-tag">${escape(tr('Lore Rivals', locale))}</span>
                <span class="bq-tag">${escape(tr('Seedable', locale))}</span>
              </span>
            </button>

            <button type="button" class="bq-mode-card" data-mode-select="endless" aria-pressed="false">
              <span class="bq-mode-top">
                <span class="bq-mode-title">${escape(tr('Endless Survival', locale))}</span>
                <span class="bq-tag bq-tag--crimson">${escape(tr('SURVIVAL', locale))}</span>
              </span>
              <span class="bq-mode-desc">${escape(tr('Identify silhouettes back-to-back until you wipe. 3 lives on Easy–Hard, 1-life Sudden Death on Insane.', locale))}</span>
              <span class="bq-mode-tags">
                <span class="bq-tag" data-endless-best>${escape(tr('Best Streak: 0', locale))}</span>
              </span>
            </button>
          </div>
        </div>

        <!-- 3. Difficulty Selection -->
        <div class="bq-panel">
          <div class="bq-panel-head">
            <h2 class="bq-panel-title">${escape(tr('3. Choose Difficulty & Pool Depth', locale))}</h2>
            <span class="bq-panel-note">${escape(tr('Controls popularity tier, lookalike distractors & round timer', locale))}</span>
          </div>
          <div class="bq-diff-grid" role="group" aria-label="${escape(tr('Difficulty', locale))}">
            ${diffCardsHtml}
          </div>
        </div>

        <!-- Launch CTA -->
        <div class="bq-launch-bar">
          <button type="button" class="bq-btn bq-btn--launch" data-start-game>
            <span class="bq-launch-label" data-start-label>${escape(tr('START DAILY CHALLENGE', locale))}</span>
            <span aria-hidden="true">→</span>
          </button>
          <button type="button" class="bq-btn bq-btn--sfx" data-sfx-toggle aria-pressed="true">
            <span data-sfx-icon aria-hidden="true">🔊</span>
            <span data-sfx-label>${escape(tr('Audio On', locale))}</span>
          </button>
        </div>

        <!-- Ranked Leaderboard Hub -->
        <section class="bq-panel bq-leaderboard-panel" aria-labelledby="bq-lb-heading">
          <div class="bq-panel-head">
            <div>
              <h2 id="bq-lb-heading" class="bq-panel-title">${escape(tr('Ranked Hall of Fame & Daily Leaderboard', locale))}</h2>
              <p class="bq-panel-note">${escape(tr('Your top runs ranked alongside Warcraft Lore Rivals across every variant and difficulty.', locale))}</p>
            </div>
            <div class="bq-lb-tabs" role="tablist" aria-label="${escape(tr('Leaderboard filter', locale))}">
              <button type="button" class="bq-lb-tab" role="tab" aria-selected="true" data-lb-filter="all">${escape(tr('All Ranked', locale))}</button>
              <button type="button" class="bq-lb-tab" role="tab" aria-selected="false" data-lb-filter="daily">${escape(tr('Daily', locale))}</button>
              <button type="button" class="bq-lb-tab" role="tab" aria-selected="false" data-lb-filter="raid-boss">${escape(tr('Raid Boss', locale))}</button>
              <button type="button" class="bq-lb-tab" role="tab" aria-selected="false" data-lb-filter="world-boss">${escape(tr('World Boss', locale))}</button>
              <button type="button" class="bq-lb-tab" role="tab" aria-selected="false" data-lb-filter="hero">${escape(tr('Hero', locale))}</button>
              <button type="button" class="bq-lb-tab" role="tab" aria-selected="false" data-lb-filter="battle-pet">${escape(tr('Battle Pet', locale))}</button>
            </div>
          </div>
          <div class="bq-lb-table-wrap" tabindex="0" role="region" aria-label="${escape(tr('Ranked leaderboard table', locale))}">
            <table class="bq-lb-table">
              <caption class="bq-sr-only">${escape(tr("Who's That Raid Boss?! Ranked Leaderboard", locale))}</caption>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">${escape(tr('Champion', locale))}</th>
                  <th scope="col">${escape(tr('Variant / Difficulty', locale))}</th>
                  <th scope="col">${escape(tr('Accuracy', locale))}</th>
                  <th scope="col">${escape(tr('Streak', locale))}</th>
                  <th scope="col">${escape(tr('Score', locale))}</th>
                </tr>
              </thead>
              <tbody data-lobby-lb-body></tbody>
            </table>
          </div>
        </section>
      </div>
    </section>

    <!-- ═══════════════════════════════════════════════════════════════ -->
    <!-- SCREEN 2: LIVE GAME ARENA (SILHOUETTE → BORDERLANDS REVEAL)     -->
    <!-- ═══════════════════════════════════════════════════════════════ -->
    <section class="bq-screen bq-arena" data-bq-screen="play" hidden aria-label="${escape(tr('Warcraft Silhouette Quiz Arena', locale))}">
      <div class="bq-hud">
        <div class="bq-hud-left">
          <button type="button" class="bq-hud-quit" data-quit-game aria-label="${escape(tr('Return to lobby', locale))}">← ${escape(tr('Lobby', locale))}</button>
          <span class="bq-hud-pill bq-hud-pill--variant" data-hud-variant>RAID BOSS</span>
          <span class="bq-hud-pill bq-hud-pill--mode" data-hud-mode>DAILY #1</span>
          <span class="bq-hud-pill bq-hud-pill--diff" data-hud-diff>MEDIUM</span>
          <span class="bq-hud-pill bq-hud-pill--round" data-hud-round>ROUND 1 / 5</span>
          <span class="bq-hud-lives" data-hud-lives hidden aria-label="${escape(tr('Remaining lives', locale))}"></span>
        </div>

        <div class="bq-hud-right">
          <span class="bq-hud-streak" data-hud-streak hidden>🔥 0x</span>
          <span class="bq-hud-score">
            <small>${escape(tr('SCORE', locale))}</small>
            <strong data-hud-score>0</strong>
          </span>
          <button type="button" class="bq-hud-icon-btn" data-sfx-toggle aria-pressed="true" aria-label="${escape(tr('Quiz audio', locale))}">
            <span data-sfx-icon aria-hidden="true">🔊</span>
          </button>
        </div>
      </div>

      <!-- 16:9 POKÉMON × BORDERLANDS COMIC BROADCAST STAGE -->
      <div class="bq-stage" data-bq-stage data-phase="mystery">
        <div class="bq-split-bg bq-mystery-bg" aria-hidden="true">
          <div class="bq-split-cyan"><div class="bq-sunburst"></div></div>
          <div class="bq-split-red"><div class="bq-speedlines"></div></div>
          <div class="bq-halftone"></div>
          <div class="bq-slash-seam"></div>
        </div>

        <canvas class="bq-splash-canvas" data-splash-canvas aria-hidden="true"></canvas>
        <div class="bq-impact-flash" data-impact-flash aria-hidden="true"></div>
        <div class="bq-shockwave" data-shockwave aria-hidden="true"></div>

        <!-- Left Lane: Live 3D Silhouette / Revealed 3D Model -->
        <div class="bq-model-lane">
          <div class="bq-model-halo" aria-hidden="true"></div>
          <div class="bq-model-host" data-model-host aria-label="${escape(tr('3D Silhouette Stage', locale))}"></div>
          <img class="bq-fallback-img" data-fallback-img alt="" hidden>
          <div class="bq-model-loader" data-model-loader>
            <div class="bq-loader-ring" data-loader-ring aria-hidden="true"></div>
            <span data-loader-text>${escape(tr('Summoning Silhouette...', locale))}</span>
            <button type="button" class="bq-mini-pill" data-retry-quiz-load hidden>${escape(tr('Retry', locale))}</button>
          </div>
          <div class="bq-stage-tools" data-stage-tools hidden>
            <button type="button" class="bq-mini-pill" data-toggle-comic aria-pressed="true">${escape(tr('Comic Ink', locale))}</button>
            <button type="button" class="bq-mini-pill" data-replay-roar>${escape(tr('Roar!', locale))}</button>
            <button type="button" class="bq-mini-pill bq-mini-pill--voice" data-replay-voice hidden><span aria-hidden="true">🔊</span> ${escape(tr('Say It!', locale))}</button>
            <span class="bq-drag-hint">${escape(tr('Drag to spin 3D', locale))}</span>
          </div>
        </div>

        <!-- Right Lane: Iconic Golden "?" + Mashup Logo OR Borderlands Reveal Callout -->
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
            <button type="button" class="bq-lifeline-btn" data-lifeline-5050 hidden>
              <span>⚡ 50/50</span>
              <small>${escape(tr('Cut 2 wrong (0.75x)', locale))}</small>
            </button>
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
            <p class="bq-reveal-tagline" data-reveal-tagline>"YOU ARE NOT PREPARED."</p>
            <div class="bq-reveal-stats" data-reveal-stats></div>
          </div>
        </div>

        <!-- Countdown Timer Dock (sits under right lane on desktop, spans full bottom edge on mobile) -->
        <div class="bq-stage-timer-dock" data-stage-timer-dock>
          <div class="bq-timer-wrap" data-timer-wrap>
            <div class="bq-timer-head">
              <span>${escape(tr('TIME', locale))}</span>
              <strong data-timer-sec>20.0s</strong>
            </div>
            <div class="bq-timer-track" role="progressbar" aria-label="${escape(tr('Time remaining', locale))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" data-timer-bar-wrap>
              <div class="bq-timer-fill" data-timer-fill></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 4 Multiple Choice Comic Buttons -->
      <div class="bq-choices" data-choices role="group" aria-label="${escape(tr('Choose the answer', locale))}"></div>

      <!-- Post-Answer Lore, 3D Model, Audio Tour, Books & Next Round Dock -->
      <div class="bq-reveal-dock" data-reveal-dock hidden>
        <div class="bq-reveal-dock-grid">
          <div class="bq-dossier-card">
            <div class="bq-dossier-head">
              <h3>${escape(tr('Lore Dossier', locale))}</h3>
              <span class="bq-dossier-era" data-dossier-meta></span>
            </div>
            <p class="bq-dossier-lore" data-dossier-lore></p>
            <div class="bq-action-links" data-reveal-links></div>
            <div class="bq-rivals-strip" data-rivals-strip hidden>
              <span class="bq-rivals-label">${escape(tr('Lore Rivals', locale))}</span>
              <div class="bq-rivals-pills" data-rivals-pills></div>
            </div>
          </div>

          <div class="bq-books-card">
            <div class="bq-dossier-head">
              <h3>${escape(tr('Relevant Warcraft Books', locale))}</h3>
              <span class="bq-new-tab-note">${escape(tr('Opens in new tab', locale))} ↗</span>
            </div>
            <div class="bq-books-list" data-reveal-books></div>
          </div>
        </div>

        <div class="bq-next-bar">
          <button type="button" class="bq-btn bq-btn--next" data-next-round>
            <span data-next-label>${escape(tr('NEXT SILHOUETTE', locale))}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════════════════════════════ -->
    <!-- SCREEN 3: FINAL RESULTS, RANKED LEADERBOARD & FULL ARCHIVE      -->
    <!-- ═══════════════════════════════════════════════════════════════ -->
    <section class="bq-screen bq-summary" data-bq-screen="summary" hidden aria-labelledby="bq-summary-heading">
      <div class="bq-summary-hero">
        <div class="bq-split-bg bq-split-bg--summary" aria-hidden="true">
          <div class="bq-split-cyan"><div class="bq-sunburst"></div></div>
          <div class="bq-split-red"><div class="bq-speedlines"></div></div>
          <div class="bq-halftone"></div>
          <div class="bq-slash-seam"></div>
        </div>

        <div class="bq-summary-hero-inner">
          <img class="bq-summary-logo" data-summary-logo src="${escape(defaultVariant.logoSrc)}" alt="${escape(defaultVariant.logoAlt)}" width="280" height="180">
          <span class="bq-summary-meta" data-summary-meta>DAILY CHALLENGE #1 · MEDIUM</span>
          <div class="bq-summary-rank-row">
            <span class="bq-rank-medal" data-summary-medal aria-hidden="true">🏆</span>
            <h2 id="bq-summary-heading" class="bq-summary-rank" data-summary-rank tabindex="-1">CUTTING EDGE LEGEND</h2>
          </div>
          <div class="bq-summary-score-big">
            <strong data-summary-score>0</strong>
            <span data-summary-max>/ 5,000 PTS</span>
          </div>
          <div class="bq-summary-kpis">
            <div class="bq-kpi">
              <small>${escape(tr('Accuracy', locale))}</small>
              <strong data-summary-accuracy>0%</strong>
            </div>
            <div class="bq-kpi">
              <small>${escape(tr('Best Streak', locale))}</small>
              <strong data-summary-streak>0x</strong>
            </div>
            <div class="bq-kpi">
              <small>${escape(tr('Avg Speed', locale))}</small>
              <strong data-summary-speed>0.0s</strong>
            </div>
          </div>
          <p class="bq-summary-verdict" data-summary-verdict hidden></p>
          <p class="bq-pb-banner" data-summary-pb hidden>★ ${escape(tr('NEW PERSONAL BEST RECORDED ON LEADERBOARD!', locale))}</p>
        </div>
      </div>

      <div class="bq-summary-actions">
        <button type="button" class="bq-btn bq-btn--comic-gold" data-play-again>${escape(tr('Play Again', locale))}</button>
        <button type="button" class="bq-btn bq-btn--secondary" data-copy-share>${escape(tr('Copy Results', locale))}</button>
        <button type="button" class="bq-btn bq-btn--secondary" data-copy-challenge>${escape(tr('Challenge a Friend', locale))}</button>
        <button type="button" class="bq-btn bq-btn--ghost" data-back-lobby>${escape(tr('Change Variant / Difficulty', locale))}</button>
        <span class="bq-copy-status" data-copy-status role="status" aria-live="polite"></span>
      </div>

      <!-- Post-Game Claim / Update Leaderboard Raider Tag -->
      <form class="bq-panel bq-claim-tag-bar" data-claim-tag-form aria-labelledby="bq-claim-tag-heading" novalidate>
        <div class="bq-claim-tag-copy">
          <label id="bq-claim-tag-heading" for="bq-summary-callsign-input" class="bq-claim-tag-title">${escape(tr('Claim Your Leaderboard Tag', locale))}</label>
          <p id="bq-claim-tag-hint" class="bq-claim-tag-note">${escape(tr('Enter your BattleTag, guild name, or reroll a Warcraft tag to update your live global rank & scorecard.', locale))}</p>
        </div>
        <div class="bq-claim-tag-controls">
          <div class="bq-tag-input-group">
            <input
              id="bq-summary-callsign-input"
              name="callsign"
              class="bq-callsign-input bq-callsign-input--summary"
              type="text"
              maxlength="24"
              required
              autocomplete="nickname"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
              enterkeyhint="done"
              aria-describedby="bq-claim-tag-hint"
              placeholder="Frostmane42"
              data-summary-callsign-input
            >
            <button
              type="button"
              class="bq-tag-dice-btn"
              data-reroll-callsign
              aria-label="${escape(tr('Generate random Warcraft Raider Tag', locale))}"
            >
              <span aria-hidden="true">🎲</span>
            </button>
          </div>
          <button type="submit" class="bq-btn bq-btn--comic-gold bq-btn--sm" data-claim-tag-submit>${escape(tr('Update Leaderboard', locale))}</button>
        </div>
        <span class="bq-claim-tag-status" data-claim-tag-status role="status" aria-live="polite"></span>
      </form>

      <!-- Visual Scorecard + Direct Social Platform Share Hub -->
      <section class="bq-panel bq-share-panel" data-share-panel aria-labelledby="bq-share-heading">
        <div class="bq-panel-head">
          <div>
            <h3 id="bq-share-heading" class="bq-panel-title">${escape(tr('Share Your Results & Challenge Friends', locale))}</h3>
            <p class="bq-panel-note">${escape(tr('Post your emoji scorecard directly to social platforms or save the comic results card for Discord, X, Reddit & more.', locale))}</p>
          </div>
          <span class="bq-share-status" data-share-status role="status" aria-live="polite"></span>
        </div>

        <div class="bq-share-layout">
          <div class="bq-share-card-col">
            <div class="bq-scorecard-frame">
              <canvas
                class="bq-scorecard-canvas"
                data-scorecard-canvas
                width="1200"
                height="630"
                role="img"
                aria-label="${escape(tr('Generated comic quiz results scorecard image', locale))}"
              ></canvas>
            </div>
            <div class="bq-scorecard-actions">
              <button type="button" class="bq-btn bq-btn--comic-gold bq-btn--sm" data-download-card>
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3v10m0 0-3.5-3.5M10 13l3.5-3.5M4 15.5h12"/></svg>
                <span>${escape(tr('Download Card PNG', locale))}</span>
              </button>
              <button type="button" class="bq-btn bq-btn--secondary bq-btn--sm" data-copy-card-image hidden>
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6.5" y="6.5" width="10" height="10" rx="2"/><path d="M13.5 6.5V4.8A1.8 1.8 0 0 0 11.7 3H4.8A1.8 1.8 0 0 0 3 4.8v6.9a1.8 1.8 0 0 0 1.8 1.8h1.7"/></svg>
                <span>${escape(tr('Copy Image', locale))}</span>
              </button>
              <button type="button" class="bq-btn bq-btn--secondary bq-btn--sm" data-share-card-image hidden>
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13V3m0 0L6.5 6.5M10 3l3.5 3.5M4 11.5V15a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-3.5"/></svg>
                <span>${escape(tr('Share Card Image', locale))}</span>
              </button>
            </div>
          </div>

          <div class="bq-share-social-col">
            <div class="bq-social-grid" role="group" aria-label="${escape(tr('Share results to social platforms', locale))}">
              <a class="bq-social-btn bq-social-btn--x" data-share-platform="x" href="https://x.com/intent/tweet" target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                <span>X / Twitter</span>
              </a>
              <a class="bq-social-btn bq-social-btn--bluesky" data-share-platform="bluesky" href="https://bsky.app/intent/compose" target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M5.2 3.8c2.6 2 5.4 6 6.8 8.3 1.4-2.3 4.2-6.3 6.8-8.3 1.9-1.4 4.9-2.5 4.9 1 0 .7-.4 5.9-.6 6.7-.8 2.9-3.7 3.7-6.3 3.2 4.5.8 5.7 3.3 3.2 5.8-4.7 4.8-6.8-1.2-7.3-2.8-.1-.3-.2-.5-.2-.3 0-.2-.1 0-.2.3-.5 1.6-2.6 7.6-7.3 2.8-2.5-2.5-1.3-5 3.2-5.8-2.6.5-5.5-.3-6.3-3.2-.2-.8-.6-6-.6-6.7 0-3.5 3-2.4 4.9-1Z"/></svg>
                <span>Bluesky</span>
              </a>
              <a class="bq-social-btn bq-social-btn--reddit" data-share-platform="reddit" href="https://www.reddit.com/submit" target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20Zm5.5-10.3a1.4 1.4 0 0 0-2.4-.9 6.9 6.9 0 0 0-3.7-1.2l.7-3 2.2.5a1 1 0 1 0 .1-.7l-2.6-.6a.35.35 0 0 0-.4.25l-.8 3.35a6.9 6.9 0 0 0-3.7 1.2 1.4 1.4 0 1 0-1.5 2.3 2.8 2.8 0 0 0 0 .4c0 2.1 2.5 3.8 5.6 3.8s5.6-1.7 5.6-3.8c0-.14 0-.28-.02-.4a1.4 1.4 0 0 0 .92-1.2Zm-8.5.7a1 1 0 1 1 2 0 1 1 0 0 1-2 0Zm5.5 2.6c-.7.7-1.9.8-2.5.8s-1.8-.1-2.5-.8a.26.26 0 0 1 .37-.37c.46.46 1.4.62 2.13.62s1.67-.16 2.13-.62a.26.26 0 0 1 .37.37Zm-.5-1.6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>
                <span>Reddit</span>
              </a>
              <button type="button" class="bq-social-btn bq-social-btn--discord" data-share-discord>
                <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3c-.2.4-.5.9-.6 1.3a18.3 18.3 0 0 0-5.6 0c-.2-.4-.4-.9-.6-1.3-1.7.3-3.4.8-4.9 1.5C.6 9.1-.3 13.7.2 18.2a19.9 19.9 0 0 0 6 3c.5-.6.9-1.4 1.3-2.1-.7-.3-1.4-.6-2-.9.2-.1.3-.3.5-.4a14 14 0 0 0 12 0l.5.4c-.6.4-1.3.7-2 .9.4.8.8 1.5 1.3 2.1a19.8 19.8 0 0 0 6-3c.6-5.2-.9-9.7-3.5-13.8ZM8 15.4c-1.2 0-2.1-1.1-2.1-2.4 0-1.3.9-2.4 2.1-2.4s2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Zm8 0c-1.2 0-2.1-1.1-2.1-2.4 0-1.3.9-2.4 2.1-2.4s2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Z"/></svg>
                <span>Discord</span>
              </button>
              <a class="bq-social-btn bq-social-btn--threads" data-share-platform="threads" href="https://www.threads.net/intent/post" target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12.2 2C6.7 2 2.8 6 2.8 12s3.9 10 9.4 10c4.8 0 8.2-2.7 8.9-6.6h-2.5c-.6 2.6-2.9 4.3-6.4 4.3-4.2 0-6.9-3-6.9-7.7s2.7-7.7 6.9-7.7c3.9 0 6.5 2.4 6.7 6.2 0 1.9-.6 3.1-1.7 3.1-.8 0-1.3-.5-1.3-1.5V9.1h-2.2v1.2c-.6-.9-1.6-1.5-2.9-1.5-2.3 0-4 1.8-4 4.3s1.7 4.3 4 4.3c1.4 0 2.6-.7 3.2-1.7.4 1.1 1.4 1.7 2.8 1.7 2.4 0 4-1.9 4-5.1C21.1 5.6 17.4 2 12.2 2Zm-.8 13.4c-1.3 0-2.2-1-2.2-2.3s.9-2.3 2.2-2.3 2.2 1 2.2 2.3-.9 2.3-2.2 2.3Z"/></svg>
                <span>Threads</span>
              </a>
              <a class="bq-social-btn bq-social-btn--facebook" data-share-platform="facebook" href="https://www.facebook.com/sharer/sharer.php" target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V22h3.3Z"/></svg>
                <span>Facebook</span>
              </a>
              <a class="bq-social-btn bq-social-btn--whatsapp" data-share-platform="whatsapp" href="https://wa.me/" target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.6 14.1c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.5-.1-1-.3-1.8-.7-3.1-1.3-5.1-4.5-5.3-4.7-.1-.2-1.3-1.7-1.3-3.2 0-1.5.8-2.3 1.1-2.6.3-.3.6-.4.8-.4h.6c.2 0 .5-.1.7.5.2.6.9 2.1 1 2.3.1.2.1.3 0 .5-.1.2-.2.3-.3.5l-.4.5c-.2.2-.3.4-.1.7.2.3.9 1.5 2 2.4 1.4 1.2 2.5 1.6 2.8 1.8.3.2.5.1.7-.1.2-.2.8-.9 1-1.3.2-.3.4-.3.7-.2.3.1 1.9.9 2.2 1.1.3.2.6.2.7.4.1.2.1.9-.1 1.5Z"/></svg>
                <span>WhatsApp</span>
              </a>
              <a class="bq-social-btn bq-social-btn--telegram" data-share-platform="telegram" href="https://t.me/share/url" target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M21.5 4.2 2.9 11.4c-1.3.5-1.3 1.2-.2 1.5l4.8 1.5 11-7c.5-.3 1-.1.6.2l-8.9 8.1-.3 4.8c.5 0 .7-.2 1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.3-1.6Z"/></svg>
                <span>Telegram</span>
              </a>
            </div>

            <div class="bq-share-native-row">
              <button type="button" class="bq-social-btn bq-social-btn--native" data-share-native hidden>
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13V3m0 0L6.5 6.5M10 3l3.5 3.5M4 11.5V15a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-3.5"/></svg>
                <span>${escape(tr('More Sharing Options…', locale))}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <div class="bq-summary-grid">
        <div class="bq-panel">
          <div class="bq-panel-head">
            <h3 class="bq-panel-title">${escape(tr('Match Ranked Leaderboard', locale))}</h3>
            <span class="bq-panel-note">${escape(tr('You vs Azeroth Lore Rivals', locale))}</span>
          </div>
          <ol class="bq-match-lb" data-summary-match-lb></ol>
        </div>

        <div class="bq-panel">
          <div class="bq-panel-head">
            <h3 class="bq-panel-title">${escape(tr('Your Ranked Hall of Fame', locale))}</h3>
            <span class="bq-panel-note">${escape(tr('Top saved runs for this variant & difficulty', locale))}</span>
          </div>
          <ol class="bq-match-lb" data-summary-hof-lb></ol>
        </div>
      </div>

      <div class="bq-panel bq-breakdown-panel">
        <div class="bq-panel-head">
          <div>
            <h3 class="bq-panel-title">${escape(tr('Round-by-Round Archive & Lore Links', locale))}</h3>
            <p class="bq-panel-note">${escape(tr('Explore every silhouette from this run — inspect their 3D model, read lore, listen to audio tours, or open related Warcraft books in a new tab.', locale))}</p>
          </div>
        </div>
        <ol class="bq-breakdown-list" data-summary-rounds></ol>
      </div>
    </section>
  </main>
</body>
</html>`;
}
