import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { atlasRootPath, faqPath, itemLootPath, itemsPath, questHelpPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { faqAnswers, faqCategories } from './faq-data.js';
import { homeSocialImagePath } from './home-page.js';

const title = 'World of Warcraft FAQ · WoWCosmos';
const description = 'Find answers about World of Warcraft editions, map coordinates, questing, characters and the size of Azeroth.';

function links(entries) {
  return entries.map(([label, href]) => `<li><a href="${escape(href)}">${escape(label)}</a></li>`).join('');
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
      <a class="faq-permalink" href="#${escape(id)}">Link to this answer</a>
    </div>
  </details>`;
}

export function renderFaqPage(origin) {
  const canonical = new URL(faqPath, origin).href;
  const image = new URL(homeSocialImagePath, origin).href;
  const linkedData = {
    '@context': 'https://schema.org',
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
    head: `
      <title>${escape(title)}</title>
      <meta name="description" content="${escape(description)}">
      <link rel="canonical" href="${escape(canonical)}">
      <meta property="og:type" content="website">
      <meta property="og:title" content="${escape(title)}">
      <meta property="og:description" content="${escape(description)}">
      <meta property="og:url" content="${escape(canonical)}">
      <meta property="og:image" content="${escape(image)}">
      <meta name="twitter:card" content="summary_large_image">
      <script type="application/ld+json">${JSON.stringify(linkedData).replaceAll('<', '\\u003c')}</script>`,
    assets: `
      <link rel="stylesheet" href="/src/faq.css">
      <script type="module" src="/src/faq.js"></script>`,
    body: `
    <div class="faq">
      <header class="faq-hero">
        <div class="faq-width">
          <h1>World of Warcraft FAQ</h1>
          <p>Find your next quest, look up an NPC, or see how many football pitches fit on Westfall’s map.</p>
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
        <nav class="faq-categories faq-database-links" aria-label="Explore the Warcraft database">
          <a href="${questHelpPath}">Quest help</a>
          <a href="${itemsPath}">Item and mount guides</a>
          <a href="${itemLootPath}">Retail loot lookup</a>
          <a href="${atlasRootPath}">Find a place in the Atlas</a>
        </nav>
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
      </div>
    </div>`,
  });
}
