import { readFileSync } from 'node:fs';
import { escape } from '../src/cartography.js';
import { amazonStoreLink, merchandisePath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';

export const merchandise = JSON.parse(readFileSync(new URL('../src/library/merchandise.json', import.meta.url), 'utf8'));
const categories = [
  ['figures', 'Figures & collectibles'],
  ['tabletop', 'Board games & puzzles'],
  ['gaming', 'Gaming gear'],
  ['accessories', 'Drinkware & accessories'],
];

function merchCard(item) {
  const listing = amazonStoreLink(item.amazonUrl, item.amazonQuery);
  return `<li id="${escape(item.id)}" class="merch-card">
    <a class="merch-image" href="${escape(item.sourceUrl)}" aria-label="${escape(item.title)} from ${escape(item.brand)}"
      target="_blank" rel="noopener noreferrer">
      ${item.image ? `<img src="${escape(item.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : `<span>${escape(item.brand)}</span>`}
    </a>
    <div class="merch-card-copy">
      <h3>${escape(item.title)}</h3>
      <p class="merch-brand">${escape(item.brand)}</p>
      <p>${escape(item.description)}</p>
      <a class="library-button merch-retailer" href="${escape(listing.url)}" target="_blank"
        rel="noopener noreferrer">${listing.label} <span aria-hidden="true">↗</span></a>
    </div>
  </li>`;
}

export function renderMerchandisePage(origin) {
  const url = new URL(merchandisePath, origin).href;
  const image = new URL('/social/home.png', origin).href;
  const title = 'World of Warcraft Merchandise · WoWCosmos';
  const description = 'Explore World of Warcraft figures, board games, gaming gear, and faction accessories with links to Amazon UK.';
  const shelves = categories.map(([id, title]) => ({ id, title, items: merchandise.filter(item => item.category === id) }))
    .filter(({ items }) => items.length);
  const listed = shelves.flatMap(shelf => shelf.items);
  const data = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    url,
    description,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: listed.length,
      itemListElement: listed.map((item, index) => ({
        '@type': 'ListItem', position: index + 1, name: item.title, url: url + '#' + item.id,
      })),
    },
  };
  const head = `<title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${escape(url)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${escape(url)}">
  <meta property="og:image" content="${escape(image)}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;

  return renderCataloguePage({
    page: 'Merchandise',
    head,
    assets: '<link rel="stylesheet" href="/src/merchandise.css">',
    body: `<header class="merch-hero">
      <div class="merch-hero-content">
        <h1>World of Warcraft merchandise</h1>
        <p>Find figures, tabletop games, and gear from around Azeroth.</p>
        <nav aria-label="Merchandise categories">${shelves.map(({ id, title }) => `<a href="#${id}">${title}</a>`).join('')}</nav>
      </div>
    </header>
    <div class="library-content merch-content">
      <p class="merch-notice">Check Amazon UK for current prices and availability.</p>
      ${shelves.map(({ id, title, items }) => `<section id="${id}" class="merch-section" aria-labelledby="${id}-title">
        <h2 id="${id}-title">${title}</h2>
        <ul>${items.map(merchCard).join('')}</ul>
      </section>`).join('')}
    </div>`,
  });
}
