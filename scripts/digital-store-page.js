import { escape } from '../src/cartography.js';
import { digitalCategories, digitalProducts } from '../src/digital-store-data.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import {
  amazonStoreLink, G2A_STORES, g2aAwinUrl, g2aCtaLabel, g2aStoreForLocale,
  regionForLocale, storeDigitalPath, storePath,
} from '../src/library-paths.js';
import { formatTemplate, renderCataloguePage } from './catalogue-page.js';

function trFallback(enText, locale, fallbacks = {}) {
  const translated = tr(enText, locale);
  if (translated !== enText) return translated;
  return (locale && fallbacks[locale]) || enText;
}

function tplFallback(key, enTemplate, vars, locale, fallbacks = {}) {
  const result = formatTemplate(key, enTemplate, vars, locale);
  const enRendered = formatTemplate(key, enTemplate, vars, DEFAULT_LOCALE);
  if (locale && locale !== DEFAULT_LOCALE && result === enRendered && fallbacks[locale]) {
    return formatTemplate('__fallback__', fallbacks[locale], vars, DEFAULT_LOCALE);
  }
  return result;
}

function digitalCard(item, locale = DEFAULT_LOCALE, index = 0) {
  const title = trFallback(item.title, locale, { de: item.titleDe });
  const description = trFallback(item.description, locale, { de: item.descriptionDe });
  const badge = item.badge ? trFallback(item.badge, locale, { de: item.badgeDe || item.badge }) : undefined;
  const mediaLabel = [item.monogram, badge, title].filter(Boolean).join(' ');
  const defaultStore = g2aStoreForLocale(locale);
  const g2aUrl = g2aAwinUrl(item.g2aDeQuery, defaultStore);
  const searchTokens = [
    title, item.title, item.titleDe, description, item.description, item.descriptionDe,
    item.category, item.region, item.type, item.platform,
  ].join(' ').toLowerCase();

  const primaryBtn = `<a class="library-button digital-cta" data-g2a-link data-g2a-cta href="${escape(g2aUrl)}" target="_blank" rel="noopener noreferrer sponsored">${escape(g2aCtaLabel(defaultStore, locale))} <span aria-hidden="true">↗</span></a>`;

  const amazon = item.amazonQuery ? amazonStoreLink(null, item.amazonQuery, locale) : undefined;
  const amazonBtn = amazon
    ? `<a class="digital-secondary-button digital-amazon-button" data-digital-amazon-link href="${escape(amazon.url)}" target="_blank" rel="noopener noreferrer sponsored">${escape(amazon.label)} <span aria-hidden="true">↗</span></a>`
    : '';

  const secondaryLabel = trFallback('Battle.net Shop', locale, { de: 'Battle.net Shop', es: 'Battle.net oficial' });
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
      <a class="digital-card-media" data-g2a-link href="${escape(g2aUrl)}" target="_blank" rel="noopener noreferrer sponsored" aria-label="${escape(mediaLabel)}">
        <img src="${escape(item.image)}" alt="" width="640" height="360" ${loadingAttr}${priorityAttr} decoding="async">
        <span class="digital-media-monogram" aria-hidden="true">${escape(item.monogram)}</span>
        ${badge ? `<span class="digital-media-badge">${escape(badge)}</span>` : ''}
      </a>
      <div class="digital-card-body">
        <header class="digital-card-header">
          <div class="digital-meta-row">
            <span class="digital-platform">${escape(item.platform)}</span>
            <span class="digital-region-pill">${escape(item.region)}</span>
            <span class="digital-type-pill">${escape(tr(item.type, locale))}</span>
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
  const defaultRegion = regionForLocale(locale);
  const defaultStore = g2aStoreForLocale(locale);
  const url = new URL(localizePath(storeDigitalPath, locale), origin).href;
  const homeUrl = new URL(localizePath('/', locale), origin).href;
  const storeUrl = new URL(localizePath(storePath, locale), origin).href;
  const image = new URL('/social/digital-store.png', origin).href;

  const title = tplFallback(
    'digital.title',
    'Warcraft & Battle.net Digital Store · PC Keys · WoWCosmos',
    undefined,
    locale,
    {
      de: 'Warcraft & Battle.net Digital Store · PC-Keys · WoWCosmos',
      es: 'Tienda Digital Warcraft y Battle.net · Claves PC · WoWCosmos',
    },
  );
  const description = tplFallback(
    'digital.description',
    'Browse World of Warcraft 60-day game time, Battle.net gift cards, WoW expansions, Warcraft III: Reforged, Diablo IV & StarCraft digital PC keys via G2A.',
    undefined,
    locale,
    {
      de: 'World of Warcraft Spielzeit (60 Tage), Battle.net Guthabenkarten, WoW-Erweiterungen, Warcraft III: Reforged und Blizzard PC-Keys auf G2A (DE, UK, ES, PL).',
      es: 'Tiempo de juego de World of Warcraft (60 días), tarjetas de saldo Battle.net, expansiones de WoW, Warcraft III: Reforged y claves PC de Blizzard en G2A.',
    },
  );
  const keywords = tplFallback(
    'digital.keywords',
    'World of Warcraft game time, Battle.net gift card, WoW 60 days, Warcraft III Reforged key, WoW Midnight key, Blizzard PC keys, G2A, WoWCosmos',
    undefined,
    locale,
    {
      de: 'World of Warcraft Spielzeit, Battle.net Guthabenkarte, WoW 60 Tage, Warcraft III Reforged Key, Blizzard PC Keys, G2A, WoWCosmos',
      es: 'tiempo de juego World of Warcraft, tarjeta regalo Battle.net, WoW 60 días, clave Warcraft III Reforged, claves PC Blizzard, G2A, WoWCosmos',
    },
  );
  const imageAlt = tplFallback(
    'digital.imageAlt',
    'Warcraft & Battle.net Digital Store · Game Time, Gift Cards & PC Keys on WoWCosmos',
    undefined,
    locale,
    {
      de: 'Warcraft & Battle.net Digital Store · Spielzeit, Guthabenkarten & PC-Keys auf WoWCosmos',
      es: 'Tienda Digital Warcraft y Battle.net · Tiempo de juego y claves PC en WoWCosmos',
    },
  );

  const shelves = digitalCategories.map(cat => ({
    ...cat,
    heading: trFallback(cat.label, locale, { de: cat.labelDe }),
    copy: trFallback(cat.description, locale, { de: cat.descriptionDe }),
    items: digitalProducts.filter(item => item.category === cat.id),
  })).filter(shelf => shelf.items.length);

  const breadcrumbId = `${url}#breadcrumbs`;
  const listId = `${url}#digital-products`;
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
          { '@type': 'ListItem', position: 3, name: tr('Digital', locale), item: url },
        ],
      },
      {
        '@type': 'ItemList',
        '@id': listId,
        name: title,
        numberOfItems: digitalProducts.length,
        itemListElement: digitalProducts.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: trFallback(item.title, locale, { de: item.titleDe }),
          url: `${url}#${item.id}`,
        })),
      },
    ],
  };

  const head = `<title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="keywords" content="${escape(keywords)}">
  <link rel="canonical" href="${escape(url)}">
${alternateLinksHtml(storeDigitalPath, origin).join('\n')}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
${ogLocaleMetaHtml(locale).join('\n')}
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(url)}">
  <meta property="og:image" content="${escape(image)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escape(imageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${escape(image)}">
  <meta name="twitter:image:alt" content="${escape(imageAlt)}">
  <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;

  let cardIndex = 0;
  const shelvesHtml = shelves.map(shelf => `<section id="${escape(shelf.id)}" class="digital-section" data-digital-section="${escape(shelf.id)}" aria-labelledby="${escape(shelf.id)}-title">
          <div class="digital-section-head">
            <h2 id="${escape(shelf.id)}-title">${escape(shelf.heading)}</h2>
            <p>${escape(shelf.copy)}</p>
          </div>
          <ul class="digital-grid">${shelf.items.map(item => digitalCard(item, locale, cardIndex++)).join('')}</ul>
        </section>`).join('');

  const statusText = tplFallback(
    'digital.itemsCount',
    '{count} digital items',
    { count: digitalProducts.length },
    locale,
    {
      de: '{count} digitale Produkte',
      es: '{count} productos digitales',
    },
  );

  return renderCataloguePage({
    page: 'Digital',
    basePath: storeDigitalPath,
    locale,
    head,
    assets: '<link rel="stylesheet" href="/src/digital-store.css"><script type="module" src="/src/digital-store-page.js"></script>',
    body: `<header class="digital-hero">
      <div class="digital-hero-inner">
        <p class="digital-kicker">${escape(trFallback('WoWCosmos Digital Store · Battle.net & G2A UK / DE / ES / PL (Awin Partner)', locale, {
          de: 'WoWCosmos Digital Store · G2A DE / UK / ES / PL (Awin Partner)',
          es: 'WoWCosmos Tienda Digital · Battle.net y G2A ES / UK / DE / PL (Awin)',
        }))}</p>
        <h1>${escape(trFallback('Warcraft & Battle.net digital store', locale, {
          de: 'Warcraft & Battle.net Digital Keys',
          es: 'Claves digitales de Warcraft y Battle.net',
        }))}</h1>
        <p class="digital-hero-lead">${escape(trFallback('Browse World of Warcraft prepaid game time, Battle.net balance gift cards, WoW expansions, Warcraft III: Reforged, and classic Blizzard PC titles, featuring live Awin partner links for G2A UK, Germany, Spain & Poland alongside the official Battle.net Shop.', locale, {
          de: 'Finde World of Warcraft Spielzeitkarten, Battle.net-Guthaben, aktuelle Erweiterungen, Warcraft III: Reforged sowie Diablo und StarCraft über unsere Awin-Partner G2A (DE, UK, ES, PL) und den offiziellen Battle.net Shop.',
          es: 'Encuentra tiempo de juego de World of Warcraft, tarjetas de saldo Battle.net, expansiones de WoW, Warcraft III: Reforged, Diablo y StarCraft con enlaces de Awin para G2A España, UK, Alemania y Polonia junto a la tienda oficial Battle.net.',
        }))}</p>
        <nav aria-label="${escape(trFallback('Digital store categories', locale, { de: 'Digitale Kategorien', es: 'Categorías digitales' }))}">
          ${shelves.map(shelf => `<a href="#${escape(shelf.id)}">${escape(shelf.heading)}</a>`).join('')}
        </nav>
      </div>
    </header>

    <div class="library-content digital-content">
      <section class="digital-controls" aria-label="${escape(trFallback('Filter digital products', locale, { de: 'Digitale Produkte filtern', es: 'Filtrar productos digitales' }))}" data-default-region="${escape(defaultRegion)}" data-default-g2a-store="${escape(defaultStore)}">
        <div class="digital-controls-top">
          <div class="library-search">
            <label for="digital-search">${escape(trFallback('Search game time, gift cards, or Battle.net games', locale, { de: 'Spiele, Spielzeit oder Guthaben suchen', es: 'Buscar tiempo de juego, tarjetas o juegos Battle.net' }))}</label>
            <input id="digital-search" type="search" placeholder="${escape(trFallback('e.g. 60 Days, €20, Midnight, Warcraft III, Diablo IV...', locale, { de: 'z. B. 60 Tage, 20 EUR, Midnight, Warcraft III, Diablo IV...', es: 'ej. 60 Days, €20, Midnight, Warcraft III, Diablo IV...' }))}" autocomplete="off">
          </div>
          <label class="digital-region-select">
            <span>${escape(trFallback('G2A Storefront', locale, { de: 'G2A-Store', es: 'Tienda G2A' }))}</span>
            <select id="digital-g2a-store">
              ${Object.values(G2A_STORES).map(store => `<option value="${escape(store.code)}"${store.code === defaultStore ? ' selected' : ''}>${escape(store.label)}</option>`).join('')}
            </select>
          </label>
          <label class="digital-region-select">
            <span>${escape(trFallback('Key region', locale, { de: 'Key-Region', es: 'Región de clave' }))}</span>
            <select id="digital-region">
              <option value="all">${escape(trFallback('All regions (EU & US)', locale, { de: 'Alle Regionen (EU & US)', es: 'Todas las regiones (EU y US)' }))}</option>
              <option value="eu">${escape(trFallback('EU / Europe only (EUR)', locale, { de: 'Nur EU / Europa (EUR)', es: 'Solo EU / Europa (EUR)' }))}</option>
              <option value="us">${escape(trFallback('US / Americas only (USD)', locale, { de: 'Nur US / Americas (USD)', es: 'Solo US / Américas (USD)' }))}</option>
            </select>
          </label>
          <p id="digital-status" class="library-count digital-status" role="status">${escape(statusText)}</p>
        </div>
        <fieldset class="library-filters digital-category-filters">
          <legend>${escape(trFallback('Category', locale, { de: 'Kategorie', es: 'Categoría' }))}</legend>
          <button type="button" data-digital-category="all" aria-pressed="true">${escape(trFallback('All', locale, { de: 'Alle', es: 'Todos' }))} (${digitalProducts.length})</button>
          ${shelves.map(shelf => `<button type="button" data-digital-category="${escape(shelf.id)}" aria-pressed="false">${escape(shelf.heading)} (${shelf.items.length})</button>`).join('')}
        </fieldset>
      </section>

      <aside class="digital-buyer-note" aria-label="${escape(trFallback('Digital key buyer tip', locale, { de: 'Hinweis zu digitalen Keys', es: 'Consejo para claves digitales' }))}">
        <strong>${escape(trFallback('Quick tip for Battle.net & G2A keys:', locale, { de: 'Hinweis zu G2A & Battle.net Keys:', es: 'Consejo sobre claves G2A y Battle.net:' }))}</strong>
        ${escape(trFallback('Always verify the region lock (EU vs. US) and confirm whether a G2A marketplace listing is a direct Battle.net Key before purchasing. G2A UK, Germany, Spain, and Poland links use our Awin affiliate partnership (Publisher ID 3173066).', locale, {
          de: 'Bitte prüfe vor dem Kauf auf G2A immer die Region (EU vs. US) sowie ob es sich um einen direkten Battle.net-Key oder ein Konto handelt. Links zu G2A (DE, UK, ES, PL) sind Awin-Partnerlinks.',
          es: 'Comprueba siempre la región (EU vs. US) y confirma que el anuncio de G2A sea una clave directa de Battle.net antes de comprar. Los enlaces de G2A (ES, UK, DE, PL) son enlaces de afiliado de Awin (Publisher ID 3173066).',
        }))}
      </aside>

      <div id="digital-shelves">
        ${shelvesHtml}
      </div>
      <p id="digital-empty" class="library-empty" hidden>${escape(trFallback('No digital items match that search and filter.', locale, { de: 'Keine digitalen Produkte gefunden.' }))}</p>
    </div>`,
  });
}

export { renderStoreHubPage } from './store-page.js';
