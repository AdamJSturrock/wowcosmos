import { escape } from '../src/cartography.js';
import { digitalCategories, digitalProducts } from '../src/digital-store-data.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml } from '../src/i18n.js';
import {
  g2aDeAwinUrl, regionForLocale, STORE_REGIONS,
  storeDigitalPath, storeLibraryPath, storeMerchandisePath, storePath,
} from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';

function digitalCard(item, locale = DEFAULT_LOCALE, index = 0) {
  const isDe = locale === 'de';
  const title = isDe ? item.titleDe : item.title;
  const description = isDe ? item.descriptionDe : item.description;
  const badge = isDe ? (item.badgeDe || item.badge) : item.badge;
  const g2aUrl = g2aDeAwinUrl(item.g2aDeQuery);
  const searchTokens = [
    item.title, item.titleDe, item.description, item.descriptionDe,
    item.category, item.region, item.type, item.platform,
  ].join(' ').toLowerCase();

  const primaryBtn = isDe
    ? `<a class="library-button digital-cta" data-g2a-link href="${escape(g2aUrl)}" target="_blank" rel="noopener noreferrer sponsored">Auf G2A.de ansehen <span aria-hidden="true">↗</span></a>`
    : `<a class="library-button digital-cta" data-g2a-link href="${escape(g2aUrl)}" target="_blank" rel="noopener noreferrer sponsored">View on G2A (DE / EU) <span aria-hidden="true">↗</span></a>`;

  const secondaryBtn = isDe
    ? `<a class="digital-secondary-button" href="${escape(item.officialUrl)}" target="_blank" rel="noopener noreferrer">Offizieller Battle.net Shop <span aria-hidden="true">↗</span></a>`
    : `<a class="digital-secondary-button" href="${escape(item.officialUrl)}" target="_blank" rel="noopener noreferrer">Official Battle.net Shop <span aria-hidden="true">↗</span></a>`;

  const loadingAttr = index < 3 ? 'loading="eager"' : 'loading="lazy"';
  const priorityAttr = index === 0 ? ' fetchpriority="high"' : '';

  return `<li id="${escape(item.id)}" class="digital-card-item"
    data-digital-card
    data-category="${escape(item.category)}"
    data-region="${escape(item.region.toLowerCase())}"
    data-search="${escape(searchTokens)}">
    <article class="digital-card" style="--digital-accent: ${escape(item.accent)}">
      <a class="digital-card-media" data-g2a-link href="${escape(g2aUrl)}" target="_blank" rel="noopener noreferrer sponsored" aria-label="${escape(title)}">
        <img src="${escape(item.image)}" alt="" width="640" height="360" ${loadingAttr}${priorityAttr} decoding="async">
        <span class="digital-media-monogram" aria-hidden="true">${escape(item.monogram)}</span>
        ${badge ? `<span class="digital-media-badge">${escape(badge)}</span>` : ''}
      </a>
      <div class="digital-card-body">
        <header class="digital-card-header">
          <div class="digital-meta-row">
            <span class="digital-platform">${escape(item.platform)}</span>
            <span class="digital-region-pill">${escape(item.region)}</span>
            <span class="digital-type-pill">${escape(item.type)}</span>
          </div>
          <h3>${escape(title)}</h3>
        </header>
        <p class="digital-description">${escape(description)}</p>
        <footer class="digital-card-footer">
          ${primaryBtn}
          ${secondaryBtn}
        </footer>
      </div>
    </article>
  </li>`;
}

export function renderDigitalStorePage(origin, locale = DEFAULT_LOCALE) {
  const isDe = locale === 'de';
  const defaultRegion = regionForLocale(locale);
  const url = new URL(localizePath(storeDigitalPath, locale), origin).href;
  const image = new URL('/social/home.png', origin).href;
  const title = isDe
    ? 'Warcraft & Battle.net Digital Store (G2A Deutschland) · WoWCosmos'
    : 'Warcraft & Battle.net Digital Store · Game Time, Gift Cards & PC Keys · WoWCosmos';
  const description = isDe
    ? 'World of Warcraft Spielzeit (60 Tage), Battle.net Guthabenkarten, WoW-Erweiterungen, Warcraft III: Reforged und Blizzard PC-Keys auf G2A Deutschland über Awin.'
    : 'Browse World of Warcraft 60-day game time, Battle.net gift cards, WoW expansions, Warcraft III: Reforged, Diablo IV, and StarCraft digital PC keys with live G2A Germany Awin links.';

  const shelves = digitalCategories.map(cat => ({
    ...cat,
    heading: isDe ? cat.labelDe : cat.label,
    copy: isDe ? cat.descriptionDe : cat.description,
    items: digitalProducts.filter(item => item.category === cat.id),
  })).filter(shelf => shelf.items.length);

  const data = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    url,
    description,
    inLanguage: locale,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: digitalProducts.length,
      itemListElement: digitalProducts.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: isDe ? item.titleDe : item.title,
        url: url + '#' + item.id,
      })),
    },
  };

  const head = `<title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${escape(url)}">
${alternateLinksHtml(storeDigitalPath, origin).join('\n')}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
${ogLocaleMetaHtml(locale).join('\n')}
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(url)}">
  <meta property="og:image" content="${escape(image)}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;

  let cardIndex = 0;
  const shelvesHtml = shelves.map(shelf => `<section id="${escape(shelf.id)}" class="digital-section" data-digital-section="${escape(shelf.id)}" aria-labelledby="${escape(shelf.id)}-title">
          <div class="digital-section-head">
            <h2 id="${escape(shelf.id)}-title">${escape(shelf.heading)}</h2>
            <p>${escape(shelf.copy)}</p>
          </div>
          <ul class="digital-grid">${shelf.items.map(item => digitalCard(item, locale, cardIndex++)).join('')}</ul>
        </section>`).join('');

  return renderCataloguePage({
    page: 'Digital',
    basePath: storeDigitalPath,
    locale,
    head,
    assets: '<link rel="stylesheet" href="/src/digital-store.css"><script type="module" src="/src/digital-store-page.js"></script>',
    body: `<header class="digital-hero">
      <div class="digital-hero-inner">
        <p class="digital-kicker">${isDe ? 'WoWCosmos Digital Store · G2A Deutschland (Awin Partner)' : 'WoWCosmos Digital Store · Battle.net & G2A Germany (Awin Partner)'}</p>
        <h1>${isDe ? 'Warcraft & Battle.net Digital Keys' : 'Warcraft & Battle.net digital store'}</h1>
        <p class="digital-hero-lead">${isDe
          ? 'Finde World of Warcraft Spielzeitkarten, Battle.net-Guthaben, aktuelle Erweiterungen, Warcraft III: Reforged sowie Diablo und StarCraft über unseren Awin-Partner G2A Deutschland und den offiziellen Battle.net Shop.'
          : 'Browse World of Warcraft prepaid game time, Battle.net balance gift cards, WoW expansions, Warcraft III: Reforged, and classic Blizzard PC titles—featuring live Awin partner links for G2A Germany (EU/DE) alongside the official Battle.net Shop.'}</p>
        <nav aria-label="${isDe ? 'Digitale Kategorien' : 'Digital store categories'}">
          ${shelves.map(shelf => `<a href="#${escape(shelf.id)}">${escape(shelf.heading)}</a>`).join('')}
        </nav>
      </div>
    </header>

    <div class="library-content digital-content">
      <section class="digital-controls" aria-label="${isDe ? 'Digitale Produkte filtern' : 'Filter digital products'}" data-default-region="${escape(defaultRegion)}">
        <div class="digital-controls-top">
          <div class="library-search">
            <label for="digital-search">${isDe ? 'Spiele, Spielzeit oder Guthaben suchen' : 'Search game time, gift cards, or Battle.net games'}</label>
            <input id="digital-search" type="search" placeholder="${isDe ? 'z. B. 60 Tage, 20 EUR, Midnight, Warcraft III, Diablo IV...' : 'e.g. 60 Days, €20, Midnight, Warcraft III, Diablo IV...'}" autocomplete="off">
          </div>
          <label class="digital-region-select">
            <span>${isDe ? 'Region' : 'Region filter'}</span>
            <select id="digital-region">
              <option value="all">${isDe ? 'Alle Regionen (EU & US)' : 'All regions (EU/DE & US)'}</option>
              <option value="eu">${isDe ? 'Nur EU / Deutschland (EUR)' : 'EU / Germany only (EUR)'}</option>
              <option value="us">${isDe ? 'Nur US / Americas (USD)' : 'US / Americas only (USD)'}</option>
            </select>
          </label>
          <p id="digital-status" class="library-count digital-status" role="status">${digitalProducts.length} ${isDe ? 'digitale Produkte' : 'digital items'}</p>
        </div>
        <fieldset class="library-filters digital-category-filters">
          <legend>${isDe ? 'Kategorie' : 'Category'}</legend>
          <button type="button" data-digital-category="all" aria-pressed="true">${isDe ? 'Alle' : 'All'} (${digitalProducts.length})</button>
          ${shelves.map(shelf => `<button type="button" data-digital-category="${escape(shelf.id)}" aria-pressed="false">${escape(shelf.heading)} (${shelf.items.length})</button>`).join('')}
        </fieldset>
      </section>

      <aside class="digital-buyer-note" aria-label="${isDe ? 'Hinweis zu digitalen Keys' : 'Digital key buyer tip'}">
        <strong>${isDe ? 'Hinweis zu G2A & Battle.net Keys:' : 'Quick tip for Battle.net & G2A keys:'}</strong>
        ${isDe
          ? 'Bitte prüfe vor dem Kauf auf G2A.de immer die Region (EU/DE vs. US) sowie ob es sich um einen direkten Battle.net-Key oder ein Konto handelt. Links zu G2A Deutschland sind Awin-Partnerlinks.'
          : 'Always verify the region lock (EU/DE vs. US) and confirm whether a G2A marketplace listing is a direct Battle.net Key before purchasing. G2A Germany links use our Awin affiliate partnership (Publisher ID 3173066).'}
      </aside>

      <div id="digital-shelves">
        ${shelvesHtml}
      </div>
      <p id="digital-empty" class="library-empty" hidden>${isDe ? 'Keine digitalen Produkte gefunden.' : 'No digital items match that search and filter.'}</p>
    </div>`,
  });
}

export function renderStoreHubPage(origin, locale = DEFAULT_LOCALE) {
  const isDe = locale === 'de';
  const url = new URL(localizePath(storePath, locale), origin).href;
  const image = new URL('/social/home.png', origin).href;
  const title = isDe ? 'WoWCosmos Store · Bücher, Merchandise & Digital Keys' : 'WoWCosmos Store · Library, Merchandise & Digital Keys';
  const description = isDe
    ? 'Entdecke den WoWCosmos Store: 96 Warcraft-Bücher, 52 offizielle Merchandise-Artikel und Battle.net Digital Keys (G2A Deutschland).'
    : 'Explore the WoWCosmos Store: 96 Warcraft lore books, 52 official Blizzard Gear & partner collectibles, and Battle.net digital game time and keys.';

  const head = `<title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${escape(url)}">
${alternateLinksHtml(storePath, origin).join('\n')}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
${ogLocaleMetaHtml(locale).join('\n')}
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(url)}">
  <meta property="og:image" content="${escape(image)}">
  <meta name="twitter:card" content="summary_large_image">`;

  return renderCataloguePage({
    page: 'Store',
    basePath: storePath,
    locale,
    head,
    assets: '<link rel="stylesheet" href="/src/digital-store.css">',
    body: `<header class="digital-hero">
      <div class="digital-hero-inner">
        <p class="digital-kicker">WoWCosmos Store</p>
        <h1>${isDe ? 'Bücher, Merchandise & Digital Keys' : 'Books, collectibles & Battle.net keys'}</h1>
        <p class="digital-hero-lead">${escape(description)}</p>
      </div>
    </header>
    <div class="library-content digital-content">
      <ul class="store-hub-grid">
        <li>
          <article class="store-hub-card">
            <p class="digital-kicker">96 Titles · Novels, Chronicle &amp; Comics</p>
            <h2><a class="card-link" href="${escape(localizePath(storeLibraryPath, locale))}">Warcraft Lore Library</a></h2>
            <p>Browse every World of Warcraft novel, Chronicle volume, Exploring Azeroth book, comic, and tabletop RPG—linked directly to Azeroth’s map.</p>
            <span class="store-hub-cta" aria-hidden="true">Browse Library →</span>
          </article>
        </li>
        <li>
          <article class="store-hub-card">
            <p class="digital-kicker">52 Items · Blizzard Gear, Funko &amp; SteelSeries</p>
            <h2><a class="card-link" href="${escape(localizePath(storeMerchandisePath, locale))}">Warcraft Merchandise</a></h2>
            <p>Official Blizzard Gear Store statues, replicas, World of Warcraft: Forever apparel, posters, plushies, board games, and gaming gear across 7 regions.</p>
            <span class="store-hub-cta" aria-hidden="true">Browse Merchandise →</span>
          </article>
        </li>
        <li>
          <article class="store-hub-card">
            <p class="digital-kicker">20 Items · Battle.net &amp; G2A Germany (Awin)</p>
            <h2><a class="card-link" href="${escape(localizePath(storeDigitalPath, locale))}">Digital Store</a></h2>
            <p>World of Warcraft 60-day game time, Battle.net EUR/USD balance gift cards, WoW expansions, Warcraft III: Reforged, Diablo, and StarCraft keys.</p>
            <span class="store-hub-cta" aria-hidden="true">Browse Digital Store →</span>
          </article>
        </li>
      </ul>
    </div>`,
  });
}
