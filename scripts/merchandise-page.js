import { readFileSync } from 'node:fs';
import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localeMeta, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import { amazonStoreLink, merchandisePath } from '../src/library-paths.js';
import { formatTemplate, renderCataloguePage } from './catalogue-page.js';

export const merchandise = JSON.parse(readFileSync(new URL('../src/library/merchandise.json', import.meta.url), 'utf8'));
const categories = [
  ['figures', 'Figures & collectibles'],
  ['tabletop', 'Board games & puzzles'],
  ['gaming', 'Gaming gear'],
  ['accessories', 'Drinkware & accessories'],
];

function merchCard(item, locale = DEFAULT_LOCALE) {
  const listing = amazonStoreLink(item.amazonUrl, item.amazonQuery, locale);
  const title = tr(item.title, locale);
  const description = tr(item.description, locale);
  const imageLabel = formatTemplate('merch.fromBrand', '{title} from {brand}', { title, brand: item.brand }, locale);
  return `<li id="${escape(item.id)}" class="merch-card">
    <a class="merch-image" href="${escape(item.sourceUrl)}" aria-label="${escape(imageLabel)}"
      target="_blank" rel="noopener noreferrer">
      ${item.image ? `<img src="${escape(item.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : `<span>${escape(item.brand)}</span>`}
    </a>
    <div class="merch-card-copy">
      <h3>${escape(title)}</h3>
      <p class="merch-brand">${escape(item.brand)}</p>
      <p>${escape(description)}</p>
      <a class="library-button merch-retailer" href="${escape(listing.url)}" target="_blank"
        rel="noopener noreferrer">${escape(listing.label)} <span aria-hidden="true">↗</span></a>
    </div>
  </li>`;
}

export function renderMerchandisePage(origin, locale = DEFAULT_LOCALE) {
  const { amazonName } = localeMeta(locale);
  const url = new URL(localizePath(merchandisePath, locale), origin).href;
  const image = new URL('/social/home.png', origin).href;
  const title = formatTemplate('merch.title', 'World of Warcraft Merchandise · WoWCosmos', undefined, locale);
  const description = formatTemplate(
    'merch.description',
    'Explore World of Warcraft figures, board games, gaming gear, and faction accessories with links to {store}.',
    { store: amazonName },
    locale,
  );
  const imageAlt = formatTemplate(
    'site.imageAlt.home',
    'The WoWCosmos crest above the full Retail Great Dark Beyond galaxy map',
    undefined,
    locale,
  );
  const shelves = categories.map(([id, label]) => ({ id, title: tr(label, locale), items: merchandise.filter(item => item.category === id) }))
    .filter(({ items }) => items.length);
  const listed = shelves.flatMap(shelf => shelf.items);
  const data = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    url,
    description,
    inLanguage: locale,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: listed.length,
      itemListElement: listed.map((item, index) => ({
        '@type': 'ListItem', position: index + 1, name: tr(item.title, locale), url: url + '#' + item.id,
      })),
    },
  };
  const head = [
    `<title>${escape(title)}</title>`,
    `  <meta name="description" content="${escape(description)}">`,
    `  <link rel="canonical" href="${escape(url)}">`,
    ...alternateLinksHtml(merchandisePath, origin),
    '  <meta property="og:type" content="website">',
    '  <meta property="og:site_name" content="WoWCosmos">',
    ...ogLocaleMetaHtml(locale),
    `  <meta property="og:title" content="${escape(title)}">`,
    `  <meta property="og:description" content="${escape(description)}">`,
    `  <meta property="og:url" content="${escape(url)}">`,
    `  <meta property="og:image" content="${escape(image)}">`,
    `  <meta property="og:image:alt" content="${escape(imageAlt)}">`,
    '  <meta name="twitter:card" content="summary_large_image">',
    `  <meta name="twitter:title" content="${escape(title)}">`,
    `  <meta name="twitter:description" content="${escape(description)}">`,
    `  <meta name="twitter:image" content="${escape(image)}">`,
    `  <meta name="twitter:image:alt" content="${escape(imageAlt)}">`,
    `  <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`,
  ].join('\n');

  return renderCataloguePage({
    page: 'Merchandise',
    basePath: merchandisePath,
    locale,
    head,
    assets: '<link rel="stylesheet" href="/src/merchandise.css">',
    body: `<header class="merch-hero">
      <div class="merch-hero-content">
        <h1>${escape(tr('World of Warcraft merchandise', locale))}</h1>
        <p>${escape(tr('Find figures, tabletop games, and gear from around Azeroth.', locale))}</p>
        <nav aria-label="${escape(tr('Merchandise categories', locale))}">${shelves.map(({ id, title: heading }) => `<a href="#${id}">${escape(heading)}</a>`).join('')}</nav>
      </div>
    </header>
    <div class="library-content merch-content">
      <p class="merch-notice">${escape(formatTemplate('merch.notice', 'Check {store} for current prices and availability.', { store: amazonName }, locale))}</p>
      ${shelves.map(({ id, title: heading, items }) => `<section id="${id}" class="merch-section" aria-labelledby="${id}-title">
        <h2 id="${id}-title">${escape(heading)}</h2>
        <ul>${items.map(item => merchCard(item, locale)).join('')}</ul>
      </section>`).join('')}
    </div>`,
  });
}
