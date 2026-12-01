import { escape } from '../src/cartography.js';
import { digitalCategories, digitalProducts } from '../src/digital-store-data.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml } from '../src/i18n.js';
import {
  amazonStoreLink, G2A_STORES, g2aAwinUrl, g2aCtaLabel, g2aStoreForLocale,
  regionForLocale, storeDigitalPath,
} from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';

function digitalCard(item, locale = DEFAULT_LOCALE, index = 0) {
  const isDe = locale === 'de';
  const isEs = locale === 'es';
  const title = isDe ? item.titleDe : item.title;
  const description = isDe ? item.descriptionDe : item.description;
  const badge = isDe ? (item.badgeDe || item.badge) : item.badge;
  const defaultStore = g2aStoreForLocale(locale);
  const g2aUrl = g2aAwinUrl(item.g2aDeQuery, defaultStore);
  const searchTokens = [
    item.title, item.titleDe, item.description, item.descriptionDe,
    item.category, item.region, item.type, item.platform,
  ].join(' ').toLowerCase();

  const primaryBtn = `<a class="library-button digital-cta" data-g2a-link data-g2a-cta href="${escape(g2aUrl)}" target="_blank" rel="noopener noreferrer sponsored">${escape(g2aCtaLabel(defaultStore, locale))} <span aria-hidden="true">↗</span></a>`;

  const amazon = item.amazonQuery ? amazonStoreLink(null, item.amazonQuery, locale) : undefined;
  const amazonBtn = amazon
    ? `<a class="digital-secondary-button digital-amazon-button" data-digital-amazon-link href="${escape(amazon.url)}" target="_blank" rel="noopener noreferrer sponsored">${escape(amazon.label)} <span aria-hidden="true">↗</span></a>`
    : '';

  const secondaryLabel = isDe
    ? 'Battle.net Shop'
    : isEs
      ? 'Battle.net oficial'
      : 'Battle.net Shop';
  const secondaryBtn = `<a class="digital-secondary-button" href="${escape(item.officialUrl)}" target="_blank" rel="noopener noreferrer">${escape(secondaryLabel)} <span aria-hidden="true">↗</span></a>`;

  const secondaryRow = amazonBtn
    ? `<div class="digital-secondary-row">${amazonBtn}${secondaryBtn}</div>`
    : secondaryBtn;

  const loadingAttr = index < 3 ? 'loading="eager"' : 'loading="lazy"';
  const priorityAttr = index === 0 ? ' fetchpriority="high"' : '';

  return `<li id="${escape(item.id)}" class="digital-card-item"
    data-digital-card
    data-category="${escape(item.category)}"
    data-region="${escape(item.region.toLowerCase())}"
    data-g2a-query="${escape(item.g2aDeQuery)}"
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
          ${secondaryRow}
        </footer>
      </div>
    </article>
  </li>`;
}

export function renderDigitalStorePage(origin, locale = DEFAULT_LOCALE) {
  const isDe = locale === 'de';
  const isEs = locale === 'es';
  const defaultRegion = regionForLocale(locale);
  const defaultStore = g2aStoreForLocale(locale);
  const url = new URL(localizePath(storeDigitalPath, locale), origin).href;
  const image = new URL('/social/home.png', origin).href;
  const title = isDe
    ? 'Warcraft & Battle.net Digital Store (G2A DE / UK / ES / PL) · WoWCosmos'
    : isEs
      ? 'Tienda Digital Warcraft y Battle.net (G2A ES / UK / DE / PL) · WoWCosmos'
      : 'Warcraft & Battle.net Digital Store · Game Time, Gift Cards & PC Keys · WoWCosmos';
  const description = isDe
    ? 'World of Warcraft Spielzeit (60 Tage), Battle.net Guthabenkarten, WoW-Erweiterungen, Warcraft III: Reforged und Blizzard PC-Keys auf G2A (DE, UK, ES, PL) über Awin.'
    : isEs
      ? 'Tiempo de juego de World of Warcraft (60 días), tarjetas de saldo Battle.net, expansiones de WoW, Warcraft III: Reforged y claves PC de Blizzard en G2A España, UK, DE y PL vía Awin.'
      : 'Browse World of Warcraft 60-day game time, Battle.net gift cards, WoW expansions, Warcraft III: Reforged, Diablo IV, and StarCraft digital PC keys with live G2A UK, DE, ES & PL Awin links.';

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
        <p class="digital-kicker">${isDe
          ? 'WoWCosmos Digital Store · G2A DE / UK / ES / PL (Awin Partner)'
          : isEs
            ? 'WoWCosmos Tienda Digital · Battle.net y G2A ES / UK / DE / PL (Awin)'
            : 'WoWCosmos Digital Store · Battle.net & G2A UK / DE / ES / PL (Awin Partner)'}</p>
        <h1>${isDe ? 'Warcraft & Battle.net Digital Keys' : isEs ? 'Claves digitales de Warcraft y Battle.net' : 'Warcraft & Battle.net digital store'}</h1>
        <p class="digital-hero-lead">${isDe
          ? 'Finde World of Warcraft Spielzeitkarten, Battle.net-Guthaben, aktuelle Erweiterungen, Warcraft III: Reforged sowie Diablo und StarCraft über unsere Awin-Partner G2A (DE, UK, ES, PL) und den offiziellen Battle.net Shop.'
          : isEs
            ? 'Encuentra tiempo de juego de World of Warcraft, tarjetas de saldo Battle.net, expansiones de WoW, Warcraft III: Reforged, Diablo y StarCraft con enlaces de Awin para G2A España, UK, Alemania y Polonia junto a la tienda oficial Battle.net.'
            : 'Browse World of Warcraft prepaid game time, Battle.net balance gift cards, WoW expansions, Warcraft III: Reforged, and classic Blizzard PC titles, featuring live Awin partner links for G2A UK, Germany, Spain & Poland alongside the official Battle.net Shop.'}</p>
        <nav aria-label="${isDe ? 'Digitale Kategorien' : isEs ? 'Categorías digitales' : 'Digital store categories'}">
          ${shelves.map(shelf => `<a href="#${escape(shelf.id)}">${escape(shelf.heading)}</a>`).join('')}
        </nav>
      </div>
    </header>

    <div class="library-content digital-content">
      <section class="digital-controls" aria-label="${isDe ? 'Digitale Produkte filtern' : isEs ? 'Filtrar productos digitales' : 'Filter digital products'}" data-default-region="${escape(defaultRegion)}" data-default-g2a-store="${escape(defaultStore)}">
        <div class="digital-controls-top">
          <div class="library-search">
            <label for="digital-search">${isDe ? 'Spiele, Spielzeit oder Guthaben suchen' : isEs ? 'Buscar tiempo de juego, tarjetas o juegos Battle.net' : 'Search game time, gift cards, or Battle.net games'}</label>
            <input id="digital-search" type="search" placeholder="${isDe ? 'z. B. 60 Tage, 20 EUR, Midnight, Warcraft III, Diablo IV...' : isEs ? 'ej. 60 Days, €20, Midnight, Warcraft III, Diablo IV...' : 'e.g. 60 Days, €20, Midnight, Warcraft III, Diablo IV...'}" autocomplete="off">
          </div>
          <label class="digital-region-select">
            <span>${isDe ? 'G2A-Store' : isEs ? 'Tienda G2A' : 'G2A Storefront'}</span>
            <select id="digital-g2a-store">
              ${Object.values(G2A_STORES).map(store => `<option value="${escape(store.code)}"${store.code === defaultStore ? ' selected' : ''}>${escape(store.label)}</option>`).join('')}
            </select>
          </label>
          <label class="digital-region-select">
            <span>${isDe ? 'Key-Region' : isEs ? 'Región de clave' : 'Key region'}</span>
            <select id="digital-region">
              <option value="all">${isDe ? 'Alle Regionen (EU & US)' : isEs ? 'Todas las regiones (EU y US)' : 'All regions (EU & US)'}</option>
              <option value="eu">${isDe ? 'Nur EU / Europa (EUR)' : isEs ? 'Solo EU / Europa (EUR)' : 'EU / Europe only (EUR)'}</option>
              <option value="us">${isDe ? 'Nur US / Americas (USD)' : isEs ? 'Solo US / Américas (USD)' : 'US / Americas only (USD)'}</option>
            </select>
          </label>
          <p id="digital-status" class="library-count digital-status" role="status">${digitalProducts.length} ${isDe ? 'digitale Produkte' : isEs ? 'productos digitales' : 'digital items'}</p>
        </div>
        <fieldset class="library-filters digital-category-filters">
          <legend>${isDe ? 'Kategorie' : isEs ? 'Categoría' : 'Category'}</legend>
          <button type="button" data-digital-category="all" aria-pressed="true">${isDe ? 'Alle' : isEs ? 'Todos' : 'All'} (${digitalProducts.length})</button>
          ${shelves.map(shelf => `<button type="button" data-digital-category="${escape(shelf.id)}" aria-pressed="false">${escape(shelf.heading)} (${shelf.items.length})</button>`).join('')}
        </fieldset>
      </section>

      <aside class="digital-buyer-note" aria-label="${isDe ? 'Hinweis zu digitalen Keys' : isEs ? 'Consejo para claves digitales' : 'Digital key buyer tip'}">
        <strong>${isDe ? 'Hinweis zu G2A & Battle.net Keys:' : isEs ? 'Consejo sobre claves G2A y Battle.net:' : 'Quick tip for Battle.net & G2A keys:'}</strong>
        ${isDe
          ? 'Bitte prüfe vor dem Kauf auf G2A immer die Region (EU vs. US) sowie ob es sich um einen direkten Battle.net-Key oder ein Konto handelt. Links zu G2A (DE, UK, ES, PL) sind Awin-Partnerlinks.'
          : isEs
            ? 'Comprueba siempre la región (EU vs. US) y confirma que el anuncio de G2A sea una clave directa de Battle.net antes de comprar. Los enlaces de G2A (ES, UK, DE, PL) son enlaces de afiliado de Awin (Publisher ID 3173066).'
            : 'Always verify the region lock (EU vs. US) and confirm whether a G2A marketplace listing is a direct Battle.net Key before purchasing. G2A UK, Germany, Spain, and Poland links use our Awin affiliate partnership (Publisher ID 3173066).'}
      </aside>

      <div id="digital-shelves">
        ${shelvesHtml}
      </div>
      <p id="digital-empty" class="library-empty" hidden>${isDe ? 'Keine digitalen Produkte gefunden.' : 'No digital items match that search and filter.'}</p>
    </div>`,
  });
}

export { renderStoreHubPage } from './store-page.js';
