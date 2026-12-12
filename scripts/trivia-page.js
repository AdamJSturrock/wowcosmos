import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { faqPath, triviaPath } from '../src/library-paths.js';
import { triviaCategories, triviaDifficulties } from '../src/trivia-game.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';

const title = 'World of Warcraft Trivia Quiz · WoWCosmos';
const description = 'Earn six seals in a World of Warcraft quiz covering lore, maps, bosses, abilities, characters, and the cosmos. Play free at three difficulties or try the six-card Daily Draw.';

function renderDifficulty({ id, title, label }) {
  return `<label class="trivia-difficulty">
    <input type="radio" name="trivia-difficulty" value="${id}"${id === 'easy' ? ' checked' : ''}>
    <strong>${escape(title)}</strong>
    <span>${escape(label)}</span>
  </label>`;
}

function renderCategoryFace({ id, label, icon }) {
  return `<template data-trivia-face="${id}">
    <span class="trivia-card-face">
      <span class="trivia-card-art"></span>
      <span class="trivia-card-gem">${brandIcon(icon, { size: 20 })}</span>
      <span class="trivia-card-label">${escape(label)}</span>
    </span>
  </template>`;
}

function renderSeal({ id, label, icon }, earned = false) {
  return `<li class="trivia-seal" data-category="${id}" data-earned="${earned}"${earned ? '' : ' data-trivia-seal'}>
    <span class="trivia-seal-token" aria-hidden="true">${brandIcon(icon, { size: 19 })}</span>
    <span class="trivia-sr-only" data-trivia-seal-label>${escape(label)}: ${earned ? 'earned' : 'unearned'}</span>
  </li>`;
}

export function renderTriviaPage(origin) {
  const canonical = new URL(triviaPath, origin).href;
  const image = pageSocialCard(triviaPath);
  const linkedData = {
    '@id': `${canonical}#game`,
    '@type': ['WebApplication', 'VideoGame'],
    name: 'WoWCosmos Trivia',
    description,
    url: canonical,
    image: new URL(image.path, origin).href,
    applicationCategory: 'GameApplication',
    genre: 'Trivia',
    inLanguage: 'en',
    isAccessibleForFree: true,
  };
  return renderCataloguePage({
    page: 'WoWCosmos Trivia',
    basePath: triviaPath,
    localized: false,
    head: renderEditorialHead({
      origin, path: triviaPath, title, description, image,
      schemaName: linkedData.name,
      keywords: ['Warcraft trivia', 'World of Warcraft quiz', 'Warcraft lore quiz'],
      mainEntity: { '@id': linkedData['@id'] },
      breadcrumbs: [{ name: 'WoWCosmos', path: '/' }, { name: linkedData.name, path: triviaPath }],
      schema: [linkedData],
    }),
    assets: `
      <link rel="preload" as="image" href="/src/trivia-card-art.webp" fetchpriority="low">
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
        <div class="trivia-modes" role="group" aria-label="Trivia mode" data-trivia-mode-switch>
          <button type="button" data-trivia-free aria-pressed="true">Free play</button>
          <button type="button" data-trivia-daily aria-pressed="false">Daily Draw</button>
        </div>
        <div class="trivia-arena" data-trivia-arena>
          <div class="trivia-arena-toolbar">
            <fieldset class="trivia-difficulties" data-trivia-difficulties>
              <legend class="trivia-sr-only">Difficulty</legend>
              ${triviaDifficulties.map(renderDifficulty).join('\n')}
            </fieldset>
            <button class="trivia-back" type="button" data-trivia-back hidden><span aria-hidden="true">←</span> Deck</button>
            <p class="trivia-active-tier" data-trivia-active-tier hidden></p>
            <button class="trivia-sound" type="button" data-trivia-sound aria-label="Game sound" aria-pressed="false" hidden>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H3v6h3l5 4z"/>
                <path class="trivia-sound-wave" d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>
                <path class="trivia-sound-mute" d="m16 10 4 4m0-4-4 4"/>
              </svg>
            </button>
          </div>
          <section class="trivia-board" data-trivia-board aria-label="Trivia deck">
            <button class="trivia-deck" type="button" data-trivia-draw aria-controls="trivia-stage">
              <span class="trivia-deck-stack" aria-hidden="true">
                <span class="trivia-card-back" data-trivia-card-back>
                  <span class="trivia-card-foil"></span>
                </span>
              </span>
              <span class="trivia-primary trivia-draw-label" data-trivia-draw-label>Draw a card</span>
            </button>
            <p data-trivia-rules>Earn one seal in each of the six categories.</p>
          </section>
          ${triviaCategories.map(renderCategoryFace).join('\n')}
          <section class="trivia-stage" id="trivia-stage" data-trivia-question aria-label="Question" hidden>
            <div class="trivia-question-layout">
              <div class="trivia-question-card" data-trivia-question-card aria-hidden="true"></div>
              <div class="trivia-question-content">
                <p class="trivia-kicker" id="trivia-category" data-trivia-question-meta></p>
                <h2 class="trivia-question-heading" data-trivia-question-title tabindex="-1" aria-describedby="trivia-category"></h2>
                <div class="trivia-options" data-trivia-options aria-label="Answer choices" role="group"></div>
                <div class="trivia-question-actions">
                  <button class="trivia-hint" type="button" data-trivia-hint aria-controls="trivia-clue" aria-expanded="false">${brandIcon('sparkle', { size: 17 })} <span data-trivia-hint-label>Show hint</span></button>
                  <h3 class="trivia-reveal-title" data-trivia-result-title hidden></h3>
                  <button class="trivia-primary" type="button" data-trivia-next-card hidden>Draw next card</button>
                </div>
                <p class="trivia-sr-only" role="status" data-trivia-answer-status></p>
                <p class="trivia-clue" id="trivia-clue" data-trivia-clue hidden></p>
                <div class="trivia-reveal" data-trivia-reveal hidden>
                  <p data-trivia-explanation></p>
                  <a class="trivia-explore" data-trivia-explore></a>
                </div>
              </div>
            </div>
          </section>
          <section class="trivia-complete" data-trivia-complete aria-labelledby="trivia-complete-title" hidden>
            <div class="trivia-victory-emblem" aria-hidden="true" data-trivia-victory-emblem>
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
              <button class="trivia-primary" type="button" data-trivia-share hidden>Copy result</button>
            </div>
            <p class="trivia-share-status" data-trivia-share-status role="status"></p>
            <label class="trivia-share-field" data-trivia-share-field hidden>Result text
              <textarea rows="4" readonly data-trivia-share-text></textarea>
            </label>
            <div class="trivia-daily-review" data-trivia-daily-review hidden>
              <h3>Review missed categories</h3>
              <ul data-trivia-missed-list></ul>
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
