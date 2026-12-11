import { readFileSync } from 'node:fs';
import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localeMeta, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import { amazonStoreLink, gearStoreLink, merchandisePath, regionForLocale, STORE_REGIONS, storePath } from '../src/library-paths.js';
import { formatTemplate, renderCataloguePage } from './catalogue-page.js';

export const merchandise = JSON.parse(readFileSync(new URL('../src/library/merchandise.json', import.meta.url), 'utf8'));

const categories = [
  ['figures', 'Statues, replicas & figures'],
  ['apparel', 'Apparel & hoodies'],
  ['decor', 'Posters & home decor'],
  ['plush', 'Plushies & pins'],
  ['tabletop', 'Board games & puzzles'],
  ['gaming', 'Gaming gear & keycaps'],
  ['accessories', 'Drinkware, jewelry & accessories'],
];

const brands = [
  ['all', 'All brands'],
  ['Blizzard Gear Store', 'Blizzard Gear Store'],
  ['Funko', 'Funko'],
  ['Youtooz', 'Youtooz'],
  ['Insight Editions', 'Insight Editions'],
  ['SteelSeries', 'SteelSeries'],
  ['tabletop-partners', 'Board games & puzzles'],
];

function brandKey(brand) {
  if (brand === 'Blizzard Gear Store' || brand === 'Funko' || brand === 'Youtooz' || brand === 'Insight Editions' || brand === 'SteelSeries') return brand;
  return 'tabletop-partners';
}

function merchCard(item, locale = DEFAULT_LOCALE) {
  const defaultRegion = regionForLocale(locale);
  const listing = amazonStoreLink(item.amazonUrl, item.amazonQuery, locale);
  const gear = gearStoreLink(item, defaultRegion);
  const title = tr(item.title, locale);
  const description = tr(item.description, locale);
  const imageLabel = formatTemplate('merch.fromBrand', '{title} from {brand}', { title, brand: item.brand }, locale);
  const searchTokens = [title, item.title, item.brand, description, item.category].join(' ').toLowerCase();
  const primaryHref = gear ? gear.url : item.sourceUrl;
  const gearRegions = item.euGearAvailable ? (item.usGearAvailable ? 'EU & US' : 'EU') : '';

  return `<li id="${escape(item.id)}" class="merch-card"
    data-merch-card
    data-category="${escape(item.category)}"
    data-brand="${escape(brandKey(item.brand))}"
    data-search="${escape(searchTokens)}"
    data-amazon-query="${escape(item.amazonQuery || item.title)}"
    data-gear-handle="${escape(item.gearHandle || '')}"
    data-gear-us="${item.usGearAvailable ? '1' : '0'}"
    data-gear-eu="${item.euGearAvailable ? '1' : '0'}">
    <a class="merch-image" href="${escape(primaryHref)}" aria-label="${escape(imageLabel)}"
      data-merch-primary-link
      target="_blank" rel="noopener noreferrer">
      ${item.image ? `<img src="${escape(item.image)}" alt="" width="400" height="300" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : `<span>${escape(item.brand)}</span>`}
    </a>
    <div class="merch-card-copy">
      <p class="merch-brand">${escape(item.brand)}${gearRegions ? ` · <span class="merch-eu-tag">${escape(gearRegions)}</span>` : ''}</p>
      <h3>${escape(title)}</h3>
      <p>${escape(description)}</p>
      <div class="merch-actions">
        <a class="library-button merch-retailer merch-amazon-btn" data-amazon-link href="${escape(listing.url)}" target="_blank"
          rel="sponsored noopener noreferrer">${escape(listing.label)} <span aria-hidden="true">↗</span></a>
        ${gear ? `<a class="merch-secondary-button merch-retailer merch-gear-btn" data-gear-link href="${escape(gear.url)}" target="_blank" rel="noopener noreferrer">${escape(gear.label)} <span aria-hidden="true">↗</span></a>` : ''}
      </div>
    </div>
  </li>`;
}

export function renderMerchandisePage(origin, locale = DEFAULT_LOCALE) {
  const { amazonName } = localeMeta(locale);
  const defaultRegion = regionForLocale(locale);
  const url = new URL(localizePath(merchandisePath, locale), origin).href;
  const homeUrl = new URL(localizePath('/', locale), origin).href;
  const storeUrl = new URL(localizePath(storePath, locale), origin).href;
  const image = new URL('/social/merchandise.png', origin).href;
  const title = formatTemplate('merch.title', 'World of Warcraft Merchandise · WoWCosmos', undefined, locale);
  const description = formatTemplate(
    'merch.description',
    'Explore official World of Warcraft statues, apparel, posters, plushies, board games, gaming gear, and collectibles from the Blizzard Gear Store and {store}.',
    { store: amazonName },
    locale,
  );
  const keywords = formatTemplate(
    'merch.keywords',
    'World of Warcraft merchandise, Blizzard Gear Store, Warcraft statues, WoW collectibles, Warcraft hoodies, Warcraft board games, WoWCosmos',
    undefined,
    locale,
  );
  const imageAlt = formatTemplate(
    'merch.imageAlt',
    'World of Warcraft Merchandise & Collectibles on WoWCosmos',
    undefined,
    locale,
  );
  const shelves = categories.map(([id, label]) => ({ id, title: tr(label, locale), items: merchandise.filter(item => item.category === id) }))
    .filter(({ items }) => items.length);
  const listed = shelves.flatMap(shelf => shelf.items);
  const breadcrumbId = `${url}#breadcrumbs`;
  const listId = `${url}#merchandise`;
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        name: title,
        url,
        description,
        inLanguage: locale,
        breadcrumb: { '@id': breadcrumbId },
        mainEntity: { '@id': listId },
        isPartOf: { '@type': 'WebSite', name: 'WoWCosmos', url: homeUrl },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'WoWCosmos', item: homeUrl },
          { '@type': 'ListItem', position: 2, name: tr('Store', locale), item: storeUrl },
          { '@type': 'ListItem', position: 3, name: tr('Merchandise', locale), item: url },
        ],
      },
      {
        '@type': 'ItemList',
        '@id': listId,
        name: tr('World of Warcraft merchandise', locale),
        numberOfItems: listed.length,
        itemListElement: listed.map((item, index) => ({
          '@type': 'ListItem', position: index + 1, name: tr(item.title, locale), url: `${url}#${item.id}`,
        })),
      },
    ],
  };
  const head = [
    `<title>${escape(title)}</title>`,
    `  <meta name="description" content="${escape(description)}">`,
    `  <meta name="keywords" content="${escape(keywords)}">`,
    `  <link rel="canonical" href="${escape(url)}">`,
    ...alternateLinksHtml(merchandisePath, origin),
    '  <meta property="og:type" content="website">',
    '  <meta property="og:site_name" content="WoWCosmos">',
    ...ogLocaleMetaHtml(locale),
    `  <meta property="og:title" content="${escape(title)}">`,
    `  <meta property="og:description" content="${escape(description)}">`,
    `  <meta property="og:url" content="${escape(url)}">`,
    `  <meta property="og:image" content="${escape(image)}">`,
    '  <meta property="og:image:type" content="image/png">',
    '  <meta property="og:image:width" content="1200">',
    '  <meta property="og:image:height" content="630">',
    `  <meta property="og:image:alt" content="${escape(imageAlt)}">`,
    '  <meta name="twitter:card" content="summary_large_image">',
    `  <meta name="twitter:title" content="${escape(title)}">`,
    `  <meta name="twitter:description" content="${escape(description)}">`,
    `  <meta name="twitter:image" content="${escape(image)}">`,
    `  <meta name="twitter:image:alt" content="${escape(imageAlt)}">`,
    `  <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`,
  ].join('\n');

  const verifiedCount = formatTemplate('merch.verifiedCount', '{count} verified products', { count: listed.length }, locale);

  return renderCataloguePage({
    page: 'Merchandise',
    basePath: merchandisePath,
    locale,
    head,
    assets: '<link rel="stylesheet" href="/src/merchandise.css"><script type="module" src="/src/merchandise-page.js"></script>',
    body: `<header class="merch-hero">
      <div class="merch-hero-content">
        <p class="merch-kicker">${escape(tr('Official Blizzard Gear & Partner Collectibles', locale))}</p>
        <h1>${escape(tr('World of Warcraft merchandise', locale))}</h1>
        <p>${escape(tr('Find official statues, World of Warcraft: Forever apparel, art prints, plushies, tabletop games, and gaming gear from across Azeroth.', locale))}</p>
        <nav aria-label="${escape(tr('Merchandise categories', locale))}">${shelves.map(({ id, title: heading }) => `<a href="#${id}">${escape(heading)}</a>`).join('')}</nav>
      </div>
    </header>
    <div class="library-content merch-content">
      <section class="merch-controls" aria-label="${escape(tr('Filter merchandise and choose shopping region', locale))}" data-default-region="${escape(defaultRegion)}">
        <div class="merch-controls-top">
          <div class="library-search">
            <label for="merch-search">${escape(tr('Search merchandise', locale))}</label>
            <input id="merch-search" type="search" placeholder="${escape(tr('e.g. Arthas, Murloc, Forever, SteelSeries, Hoodie...', locale))}" autocomplete="off">
          </div>
          <label class="merch-region-select">
            <span>${escape(tr('Blizzard Gear region (US / EU)', locale))}</span>
            <select id="merch-region">
              ${Object.values(STORE_REGIONS).map(region => `<option value="${escape(region.code)}"${region.code === defaultRegion ? ' selected' : ''}>${escape(tr(region.label, locale))}</option>`).join('')}
            </select>
          </label>
          <p id="merch-status" class="library-count merch-status" role="status">${escape(verifiedCount)}</p>
        </div>
        <fieldset class="library-filters merch-category-filters">
          <legend>${escape(tr('Category', locale))}</legend>
          <button type="button" data-merch-category="all" aria-pressed="true">${escape(tr('All', locale))} (${listed.length})</button>
          ${shelves.map(shelf => `<button type="button" data-merch-category="${escape(shelf.id)}" aria-pressed="false">${escape(shelf.title)} (${shelf.items.length})</button>`).join('')}
        </fieldset>
        <fieldset class="library-filters merch-brand-filters">
          <legend>${escape(tr('Store / Brand', locale))}</legend>
          ${brands.map(([id, label], idx) => `<button type="button" data-merch-brand="${escape(id)}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${escape(tr(label, locale))}</button>`).join('')}
        </fieldset>
      </section>

      <p class="merch-notice" id="merch-notice">${escape(tr('As an Amazon Associate we earn from qualifying purchases.', locale))} ${escape(formatTemplate('merch.notice', 'Check Blizzard Gear Store and {store} for current prices, regional shipping, and availability.', { store: 'Amazon' }, locale))}</p>

      <div id="merch-shelves">
        ${shelves.map(({ id, title: heading, items }) => `<section id="${id}" class="merch-section" data-merch-section="${escape(id)}" aria-labelledby="${id}-title">
          <h2 id="${id}-title">${escape(heading)}</h2>
          <ul>${items.map(item => merchCard(item, locale)).join('')}</ul>
        </section>`).join('')}
      </div>
      <p id="merch-empty" class="library-empty" hidden>${escape(tr('No merchandise matches that search and filter combination.', locale))}</p>
    </div>`,
  });
}
