import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { faqPath, triviaPath } from '../src/library-paths.js';
import { triviaCategories, triviaDifficulties } from '../src/trivia-game.js';
import { renderCataloguePage } from './catalogue-page.js';

const title = 'WoWCosmos Trivia · World of Warcraft Quiz';
const description = 'Earn six seals in a World of Warcraft quiz covering lore, maps, bosses, abilities, characters, and the cosmos. Play on Tavern Regular, Lorekeeper, or Loremaster.';

function renderDifficulty({ id, title, label }) {
  return `<label class="trivia-difficulty">
    <input type="radio" name="trivia-difficulty" value="${escape(id)}"${id === 'easy' ? ' checked' : ''}>
    <strong>${escape(title)}</strong>
    <span>${escape(label)}</span>
  </label>`;
}

function renderCategory({ id, label, icon }) {
  return `<button class="trivia-category" type="button" data-category="${escape(id)}" aria-pressed="false" aria-controls="trivia-stage">
    <span class="trivia-category-icon">${brandIcon(icon, { size: 24 })}</span>
    <span class="trivia-category-label">${escape(label)}</span>
    <span class="trivia-category-status" data-trivia-earned hidden>${brandIcon('check', { size: 15 })} Seal earned</span>
  </button>`;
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
      <header class="trivia-hero">
        <div class="trivia-width trivia-hero-inner">
          <div class="trivia-hero-copy">
            <h1>WoWCosmos <span>Trivia</span></h1>
            <p>From the taverns of Azeroth to the edge of the Great Dark Beyond. How well do you know Warcraft?</p>
            <a class="trivia-jump" href="#trivia-game" data-trivia-jump hidden>Play trivia</a>
          </div>
          <img class="trivia-hero-mark" src="/src/trivia-crest.webp" width="550" height="550" alt="" decoding="async" fetchpriority="high">
        </div>
      </header>
      <noscript>
        <p class="trivia-width trivia-no-script">Enable JavaScript to play, or browse the <a href="${faqPath}">World of Warcraft FAQ</a>.</p>
      </noscript>
      <div class="trivia-width trivia-game" id="trivia-game" data-trivia-game tabindex="-1" hidden>
        <fieldset class="trivia-difficulties" data-trivia-difficulties>
          <legend>Difficulty</legend>
          ${triviaDifficulties.map(renderDifficulty).join('\n')}
        </fieldset>
        <div class="trivia-arena">
          <section class="trivia-board" aria-labelledby="trivia-board-title">
            <header class="trivia-panel-header">
              <h2 id="trivia-board-title" tabindex="-1">Choose a category</h2>
              <p class="trivia-progress" data-trivia-progress role="status">0 of 6 seals</p>
            </header>
            <div class="trivia-categories" data-trivia-categories>
              <div class="trivia-core" aria-hidden="true">${brandIcon('orb', { size: 34 })}</div>
              ${triviaCategories.map(renderCategory).join('\n')}
            </div>
          </section>
          <section class="trivia-stage" id="trivia-stage" aria-label="Question and results">
            <div class="trivia-stage-copy" data-trivia-ready>
              <p class="trivia-kicker" data-trivia-difficulty-name>Tavern Regular</p>
              <h2>Earn all six seals</h2>
              <p data-trivia-difficulty-description>Famous faces and familiar places.</p>
              <ol class="trivia-steps">
                <li>Answer a question correctly to earn that category’s seal.</li>
                <li>Use a hint if you get stuck. You can retry any unfinished category.</li>
              </ol>
            </div>
            <div data-trivia-question hidden>
              <p class="trivia-kicker" data-trivia-question-meta></p>
              <h2 class="trivia-question-heading" data-trivia-question-title tabindex="-1"></h2>
              <button class="trivia-hint" type="button" data-trivia-hint aria-controls="trivia-clue" aria-expanded="false">${brandIcon('sparkle', { size: 17 })} <span data-trivia-hint-label>Show hint</span></button>
              <p class="trivia-clue" id="trivia-clue" data-trivia-clue hidden></p>
              <div class="trivia-options" data-trivia-options aria-label="Answer choices" role="group"></div>
              <div class="trivia-reveal" data-trivia-reveal hidden>
                <h3 class="trivia-reveal-title" data-trivia-result-title tabindex="-1"></h3>
                <p data-trivia-explanation></p>
                <div class="trivia-reveal-links">
                  <a data-trivia-explore></a>
                </div>
                <div class="trivia-actions">
                  <button class="trivia-primary" type="button" data-trivia-retry hidden>Try another question</button>
                  <button class="trivia-primary" type="button" data-trivia-continue>Choose another category</button>
                </div>
              </div>
            </div>
            <div data-trivia-complete hidden>
              <p class="trivia-kicker" data-trivia-completed-tier></p>
              <h2 data-trivia-complete-title tabindex="-1">The constellation is complete</h2>
              <p>You earned every seal.</p>
              <dl class="trivia-results">
                <div class="trivia-stat"><dt>Seals</dt><dd data-trivia-result-seals></dd></div>
                <div class="trivia-stat"><dt>Accuracy</dt><dd data-trivia-result-accuracy></dd></div>
                <div class="trivia-stat"><dt>Hints used</dt><dd data-trivia-result-hints></dd></div>
              </dl>
              <div class="trivia-actions">
                <button class="trivia-primary" type="button" data-trivia-next-tier hidden></button>
                <button class="trivia-primary" type="button" data-trivia-replay>Play again</button>
              </div>
            </div>
          </section>
        </div>
        <p class="trivia-related">Keep exploring in the <a href="${faqPath}">World of Warcraft FAQ</a> or open the <a href="/atlas/">interactive atlas</a>.</p>
      </div>
    </div>`,
  });
}
