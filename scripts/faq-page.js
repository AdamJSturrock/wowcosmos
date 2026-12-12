import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { atlasRootPath, dataAtlasPath, faqPath, itemLootPath, itemsPath, questHelpPath, triviaPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';
import { faqAnswers, faqCategories } from './faq-data.js';
import { externalLinkAttributes } from './site-identity.js';

const title = 'World of Warcraft FAQ · WoWCosmos';
const description = 'Find answers about World of Warcraft editions, map coordinates, questing, characters and the size of Azeroth.';

const editionChoices = [
  {
    title: 'Free Retail trial',
    detail: 'Try an introductory character through level 20.',
    actions: [['Trial limits', '#can-you-play-wow-for-free'], ['First quests', '#where-do-new-retail-players-start']],
  },
  {
    title: 'Retail and Midnight',
    detail: 'Play through The War Within with game time, or buy Midnight for its campaign and level 90.',
    actions: [['Expansion access', '#do-i-need-to-buy-midnight'], ['Dragon Isles map', '/dragonflight/dragon-isles/']],
  },
  {
    title: 'WoW Classic',
    detail: 'Choose Era for level 60, Hardcore for permanent death, or a progression realm.',
    actions: [['Compare Classic versions', '#which-wow-classic'], ['Classic world map', '/atlas/#classic/world']],
  },
  {
    title: 'WoW: Forever',
    detail: 'Explore a reimagined level 1–60 Azeroth with an active subscription or game time.',
    actions: [['Install Forever', '#install-wow-forever'], ['Play with friends', '#play-wow-forever-with-friends'], ['Forever atlas', '/forever/']],
  },
];

function renderEditionChoices() {
  return `<section class="faq-editions" id="which-wow" data-faq-shortcuts aria-labelledby="faq-editions-title">
    <h2 id="faq-editions-title">Which WoW should I play?</h2>
    <ul class="faq-editions-grid">
      ${editionChoices.map(({ title, detail, actions }) => `<li class="faq-edition">
        <h3>${escape(title)}</h3>
        <p>${escape(detail)}</p>
        <ul class="faq-explore">${links(actions)}</ul>
      </li>`).join('')}
    </ul>
  </section>`;
}

function links(entries) {
  return entries.map(([label, href]) => `<li><a href="${escape(href)}"${externalLinkAttributes(href)}>${escape(label)}</a></li>`).join('');
}

function renderAnswerDetails({ heading, intro, table, notes }) {
  return `<details class="faq-answer-depth">
    <summary>${escape(heading)}</summary>
    <p>${escape(intro)}</p>
    <div class="faq-table-wrap" tabindex="0" role="region" aria-label="${escape(table.caption)}">
      <table>
        <caption>${escape(table.caption)}</caption>
        <thead><tr>${table.columns.map(column => `<th scope="col">${escape(column)}</th>`).join('')}</tr></thead>
        <tbody>${table.rows.map(({ label, href, cells }) => `<tr><th scope="row"><a href="${escape(href)}">${escape(label)}</a></th>${cells.map(cell => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    ${notes.map(note => `<p>${escape(note)}</p>`).join('')}
  </details>`;
}

function renderAnswer({ id, question, answer, terms, explore, actions, details }) {
  return `<details class="faq-answer" id="${escape(id)}" data-faq-answer data-terms="${escape(terms)}">
    <summary>${escape(question)}</summary>
    <div class="faq-answer-copy">
      <p data-faq-text>${escape(answer)}</p>
      ${details ? renderAnswerDetails(details) : ''}
      ${explore?.length ? `<ul class="faq-explore" aria-label="Explore on WoWCosmos">${links(explore)}</ul>` : ''}
      ${actions?.length ? `<ul class="faq-explore" aria-label="Related actions">${links(actions)}</ul>` : ''}
      <div class="faq-answer-actions">
        <a class="faq-permalink" href="#${escape(id)}">Link to this answer</a>
        <button type="button" class="faq-permalink" data-open-report-issue data-correction-entity="faq-${escape(id)}">Copy correction details</button>
      </div>
    </div>
  </details>`;
}

export function renderFaqPage(origin) {
  const canonical = new URL(faqPath, origin).href;
  const linkedData = {
    '@id': `${canonical}#webpage`,
    '@type': 'FAQPage',
    name: 'World of Warcraft FAQ',
    description,
    url: canonical,
    inLanguage: 'en',
    mainEntity: faqAnswers.map(({ id, question, answer }) => ({
      '@type': 'Question',
      url: new URL('#' + id, canonical).href,
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
  return renderCataloguePage({
    page: 'WoW FAQ',
    basePath: faqPath,
    localized: false,
    head: renderEditorialHead({
      origin, path: faqPath, title, description, image: pageSocialCard(faqPath),
      keywords: ['World of Warcraft FAQ', 'WoW subscriptions', 'WoW coordinates', 'Azeroth world size'],
      breadcrumbs: [{ name: 'WoWCosmos', path: '/' }, { name: linkedData.name, path: faqPath }],
      schema: [linkedData],
    }),
    assets: `
      <link rel="stylesheet" href="/src/faq.css">
      <script type="module" src="/src/faq.js"></script>`,
    body: `
    <div class="faq">
      <header class="faq-hero">
        <div class="faq-width">
          <h1>World of Warcraft FAQ</h1>
          <p>Find answers about WoW editions, quests, waypoints, and the size of Azeroth.</p>
          <div class="faq-search" role="search" data-faq-search hidden>
            <label for="faq-query">Search questions</label>
            <div class="faq-search-field">
              ${brandIcon('search', { size: 20 })}
              <input type="search" id="faq-query" placeholder="Try Forever subscription, Outland size or /way" autocomplete="off" aria-controls="faq-questions">
            </div>
          </div>
        </div>
      </header>
      <div class="faq-content faq-width">
        ${renderEditionChoices()}
        <nav class="faq-categories" aria-label="FAQ categories" data-faq-categories>
          <a href="#faq-questions" data-faq-category="" aria-current="true">All questions</a>
          ${faqCategories.map(({ id, name }) => `<a href="#${id}" data-faq-category="${id}">${escape(name)}</a>`).join('')}
        </nav>
        <p class="faq-status" data-faq-status role="status" hidden></p>
        <div id="faq-questions">
          ${faqCategories.map(({ id, name }) => `<section class="faq-group" id="${id}" data-faq-group>
            <h2>${escape(name)}</h2>
            ${faqAnswers.filter(entry => entry.category === id).map(renderAnswer).join('\n')}
          </section>`).join('\n')}
          <div class="faq-empty" data-faq-empty hidden>
            <p>Try a shorter search or choose another category.</p>
            <button type="button" data-faq-reset>Clear search and filters</button>
          </div>
        </div>
        <section class="faq-next" aria-labelledby="faq-next-title">
          <h2 id="faq-next-title">Keep exploring</h2>
          <nav class="faq-categories" aria-label="More WoWCosmos tools">
            <a href="${questHelpPath}">Quests</a>
            <a href="${itemsPath}">Item and mount guides</a>
            <a href="${itemLootPath}">Retail loot lookup</a>
            <a href="${atlasRootPath}">Find a place in the atlas</a>
            <a href="${dataAtlasPath}">Azeroth by the Numbers</a>
            <a href="${triviaPath}">Test your Warcraft knowledge</a>
          </nav>
        </section>
      </div>
    </div>`,
  });
}
