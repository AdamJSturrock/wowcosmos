import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { faqPath, triviaPath } from '../src/library-paths.js';
import { triviaCategories, triviaDifficulties } from '../src/trivia-game.js';
import { renderCataloguePage } from './catalogue-page.js';

const title = 'WoWCosmos Trivia · World of Warcraft Quiz';
const description = 'Earn six seals in a World of Warcraft quiz covering lore, maps, bosses, abilities, characters, and the cosmos. Play on Tavern Regular, Lorekeeper, or Loremaster.';

function renderDifficulty({ id, title, label }) {
  return `<label class="trivia-difficulty">
    <input type="radio" name="trivia-difficulty" value="${id}"${id === 'easy' ? ' checked' : ''}>
    <strong>${escape(title)}</strong>
    <span>${escape(label)}</span>
  </label>`;
}

function renderCategory({ id, label, icon }) {
  return `<button class="trivia-category" type="button" data-category="${id}" aria-label="Draw from ${escape(label)}" aria-controls="trivia-stage">
    <span class="trivia-card-face">
      <span class="trivia-card-art" aria-hidden="true"></span>
      <span class="trivia-card-gem" aria-hidden="true">${brandIcon(icon, { size: 20 })}</span>
      <span class="trivia-card-label">${escape(label)}</span>
      <span class="trivia-card-status" data-trivia-card-status hidden></span>
      <span class="trivia-card-foil" aria-hidden="true"></span>
    </span>
  </button>`;
}

function renderSeal({ id, label, icon }, earned = false) {
  return `<li class="trivia-seal" data-category="${id}" data-earned="${earned}"${earned ? '' : ' data-trivia-seal'}>
    <span class="trivia-seal-token" aria-hidden="true">${brandIcon(icon, { size: 19 })}</span>
    <span class="trivia-sr-only" data-trivia-seal-label>${escape(label)}: ${earned ? 'earned' : 'unearned'}</span>
  </li>`;
}

export function renderTriviaPage(origin) {
  const canonical = new URL(triviaPath, origin).href;
  const image = new URL('/social/trivia.png', origin).href;
  const linkedData = {
    '@context': 'https://schema.org',
    '@type': ['WebApplication', 'VideoGame'],
    name: 'WoWCosmos Trivia',
    description,
    url: canonical,
    image,
    applicationCategory: 'GameApplication',
    genre: 'Trivia',
    inLanguage: 'en',
    isAccessibleForFree: true,
  };
  return renderCataloguePage({
    page: 'WoWCosmos Trivia',
    basePath: triviaPath,
    localized: false,
    head: `
      <title>${escape(title)}</title>
      <meta name="description" content="${escape(description)}">
      <link rel="canonical" href="${escape(canonical)}">
      <meta property="og:type" content="website">
      <meta property="og:title" content="${escape(title)}">
      <meta property="og:description" content="${escape(description)}">
      <meta property="og:url" content="${escape(canonical)}">
      <meta property="og:image" content="${escape(image)}">
      <meta property="og:image:alt" content="WoWCosmos Trivia with a celestial crest set with six jewels">
      <meta name="twitter:card" content="summary_large_image">
      <meta name="twitter:image" content="${escape(image)}">
      <script type="application/ld+json">${JSON.stringify(linkedData).replaceAll('<', '\\u003c')}</script>`,
    assets: `
      <link rel="stylesheet" href="/src/trivia.css">
      <script type="module" src="/src/trivia.js"></script>`,
    body: `
    <div class="trivia" data-trivia>
      <header class="trivia-hero trivia-width">
        <h1 class="trivia-sr-only">WoWCosmos <span>Trivia</span></h1>
        <img class="trivia-hero-logo" src="/src/trivia-wordmark.webp" width="172" height="95" alt="" decoding="async" fetchpriority="high">
      </header>
      <noscript>
        <p class="trivia-width trivia-no-script">Enable JavaScript to play, or browse the <a href="${faqPath}">World of Warcraft FAQ</a>.</p>
      </noscript>
      <div class="trivia-width trivia-game" id="trivia-game" data-trivia-game hidden>
        <div class="trivia-arena" data-trivia-arena>
          <div class="trivia-arena-toolbar">
            <fieldset class="trivia-difficulties" data-trivia-difficulties>
              <legend class="trivia-sr-only">Difficulty</legend>
              ${triviaDifficulties.map(renderDifficulty).join('\n')}
            </fieldset>
            <button class="trivia-back" type="button" data-trivia-back hidden><span aria-hidden="true">←</span> Decks</button>
            <p class="trivia-active-tier" data-trivia-active-tier hidden></p>
            <button class="trivia-sound" type="button" data-trivia-sound aria-label="Game sound" aria-pressed="false" hidden>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H3v6h3l5 4z"/>
                <path class="trivia-sound-wave" d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>
                <path class="trivia-sound-mute" d="m16 10 4 4m0-4-4 4"/>
              </svg>
            </button>
          </div>
          <section class="trivia-board" data-trivia-board aria-labelledby="trivia-board-title">
            <header class="trivia-board-heading">
              <h2 id="trivia-board-title" data-trivia-board-title tabindex="-1">Draw a card</h2>
              <p>Choose a deck. Answer correctly to claim its seal.</p>
            </header>
            <div class="trivia-categories" data-trivia-categories>
              ${triviaCategories.map(renderCategory).join('\n')}
            </div>
          </section>
          <section class="trivia-stage" id="trivia-stage" data-trivia-question aria-label="Question" hidden>
            <div class="trivia-question-layout">
              <div class="trivia-question-card" data-trivia-question-card aria-hidden="true"></div>
              <div class="trivia-question-content">
                <p class="trivia-kicker" data-trivia-question-meta></p>
                <h2 class="trivia-question-heading" data-trivia-question-title tabindex="-1"></h2>
                <div class="trivia-options" data-trivia-options aria-label="Answer choices" role="group"></div>
                <button class="trivia-hint" type="button" data-trivia-hint aria-controls="trivia-clue" aria-expanded="false">${brandIcon('sparkle', { size: 17 })} <span data-trivia-hint-label>Show hint</span></button>
                <p class="trivia-clue" id="trivia-clue" data-trivia-clue hidden></p>
                <div class="trivia-reveal" data-trivia-reveal hidden>
                  <h3 class="trivia-reveal-title" data-trivia-result-title tabindex="-1"></h3>
                  <p data-trivia-explanation></p>
                  <a class="trivia-explore" data-trivia-explore></a>
                  <div class="trivia-actions">
                    <button class="trivia-primary" type="button" data-trivia-retry hidden>Draw another card</button>
                    <button class="trivia-primary" type="button" data-trivia-next-card hidden>Draw next card</button>
                    <button class="trivia-secondary" type="button" data-trivia-continue>Choose a deck</button>
                  </div>
                </div>
              </div>
            </div>
          </section>
          <section class="trivia-complete" data-trivia-complete aria-labelledby="trivia-complete-title" hidden>
            <div class="trivia-victory-emblem" aria-hidden="true">
              <span class="trivia-victory-star">${brandIcon('sparkle', { size: 40 })}</span>
              <ul>${triviaCategories.map(category => renderSeal(category, true)).join('')}</ul>
            </div>
            <p class="trivia-kicker" data-trivia-completed-tier></p>
            <h2 id="trivia-complete-title" data-trivia-complete-title tabindex="-1">Constellation complete</h2>
            <dl class="trivia-results">
              <div><dt>Seals</dt><dd data-trivia-result-seals></dd></div>
              <div><dt>Accuracy</dt><dd data-trivia-result-accuracy></dd></div>
              <div><dt>Hints used</dt><dd data-trivia-result-hints></dd></div>
            </dl>
            <div class="trivia-actions">
              <button class="trivia-primary" type="button" data-trivia-next-tier hidden></button>
              <button class="trivia-secondary" type="button" data-trivia-replay>Play again</button>
            </div>
          </section>
          <div class="trivia-collection">
            <p data-trivia-progress role="status">0 of 6 seals</p>
            <ul class="trivia-seals" aria-label="Category seals">
              ${triviaCategories.map(category => renderSeal(category)).join('\n')}
            </ul>
          </div>
        </div>
        <p class="trivia-related">Keep exploring in the <a href="${faqPath}">World of Warcraft FAQ</a> or open the <a href="/atlas/">interactive atlas</a>.</p>
      </div>
    </div>`,
  });
}
