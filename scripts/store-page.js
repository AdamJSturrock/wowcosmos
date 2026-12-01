import { escape } from '../src/cartography.js';
import { digitalCategories, digitalProducts } from '../src/digital-store-data.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import {
  AMAZON_ASSOCIATE_TAG, AMAZON_GLOBAL_HOST, amazonListing, amazonStoreLink,
  AUDIBLE_TRIAL_URL, audibleListing, bookPath, g2aAwinUrl, g2aCtaLabel,
  g2aStoreForLocale, gearStoreLink, regionForLocale, STORE_REGIONS,
  storeDigitalPath, storeLibraryPath, storeMerchandisePath, storePath,
} from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { booksById, libraryBooks, libraryCategories, libraryCategoryLabels } from './library-catalog.js';
import { coverGeometry, coverPath, coverWidths, downloadableCover } from './library-cover-sources.js';
import { merchandise } from './merchandise-page.js';

const audioIconSvg = '<svg class="library-audio-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13a8 8 0 0 1 16 0"/><rect x="2" y="13" width="4" height="7" rx="1.5"/><rect x="18" y="13" width="4" height="7" rx="1.5"/></svg>';
const bagIconSvg = '<svg class="store-btn-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>';
const filterIconSvg = '<svg class="store-btn-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>';

const AMAZON_WOW_STORE_URL = `https://${AMAZON_GLOBAL_HOST}/s?k=World+of+Warcraft&tag=${AMAZON_ASSOCIATE_TAG}`;

const merchCategoryLabels = {
  figures: 'Statues, replicas & figures',
  apparel: 'Apparel & hoodies',
  decor: 'Posters & home decor',
  plush: 'Plushies & pins',
  tabletop: 'Board games & puzzles',
  gaming: 'Gaming gear & keycaps',
  accessories: 'Drinkware & accessories',
};

const bookCategorySlug = category => `book-${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
const merchCategorySlug = category => `merch-${category}`;
const digitalCategorySlug = category => `digital-${category}`;

function bookCoverImg(book, optimizedCovers, locale, eager = false) {
  const title = tr(book.title, locale);
  const media = coverGeometry(book.id);
  const [left, top, faceWidth, faceHeight] = media?.crop || [0, 0, media?.width, media?.height];
  const ratio = faceWidth && faceHeight ? ` style="--cover-ratio:${faceWidth / faceHeight}"` : '';
  const crop = media?.crop ? [
    `--image-left:${-100 * left / faceWidth}%`, `--image-top:${-100 * top / faceHeight}%`,
    `--image-width:${100 * media.width / faceWidth}%`, `--image-height:${100 * media.height / faceHeight}%`,
  ].join(';') : '';
  const optimized = optimizedCovers ? optimizedCovers.has(book.id) : Boolean(downloadableCover(book));
  const source = optimized ? coverPath(book.id, coverWidths[0]) : (book.cover?.panels?.[0]?.thumbnail || book.cover?.url);
  const responsive = optimized
    ? ` srcset="${coverWidths.map(w => `${coverPath(book.id, w)} ${w}w`).join(', ')}" sizes="(max-width: 700px) 130px, 160px"`
    : '';
  const theme = Math.max(0, libraryCategories.indexOf(book.category));
  return `<span class="book-cover store-book-cover" data-theme="${theme}"${ratio} aria-hidden="true">
    <span class="book-cover-fallback" aria-hidden="true"><span>${escape(book.series || book.category)}</span><strong>${escape(title)}</strong></span>
    ${source ? `<img src="${escape(source)}"${responsive}${faceWidth && faceHeight ? ` width="${faceWidth}" height="${faceHeight}"` : ''}${crop && !optimized ? ` style="${crop}"` : ''} alt="" loading="${eager ? 'eager' : 'lazy'}" decoding="async" referrerpolicy="no-referrer">` : ''}
  </span>`;
}

function buildUnifiedCatalog(locale = DEFAULT_LOCALE) {
  const isDe = locale === 'de';
  const defaultRegion = regionForLocale(locale);

  const featuredBookIds = [
    'chronicle-volume-1',
    'blood-ties',
    'arthas-rise-of-the-lich-king',
    'exploring-azeroth-eastern-kingdoms',
    'chronicle-volume-4',
    'war-of-the-scaleborn',
    'illidan',
    'warcraft-the-last-guardian',
  ];
  const featuredMerchIds = [
    'darion-armor-replica',
    'frostmourne-foam-replica',
    'arthas-snow-fight-statue',
    'warglaives-foam-replica',
    'legendary-weapons-foam-set',
    'lich-king-wax-seal',
  ];
  const featuredDigitalIds = [
    'wow-60-days-eu',
    'battlenet-20-eur',
    'wow-midnight-base-eu',
    'warcraft-3-reforged-eu',
    'wow-60-days-us',
    'battlenet-50-eur',
  ];

  const books = libraryBooks.map(book => {
    const title = tr(book.title, locale);
    const description = tr(book.description || '', locale);
    const listing = amazonListing(book, locale);
    const audible = audibleListing(book, locale);
    const catLabel = tr(libraryCategoryLabels[book.category] || book.category, locale);
    const retailers = ['amazon'];
    if (audible) retailers.push('audible');
    const published = book.edition?.published || '1999-01-01';
    const featuredIdx = featuredBookIds.indexOf(book.id);

    return {
      id: `book-${book.id}`,
      rawId: book.id,
      department: 'library',
      subcat: bookCategorySlug(book.category),
      subcatLabel: catLabel,
      title,
      subtitle: book.authors.join(', ') || book.edition?.publisher || 'Warcraft Lore',
      description,
      published,
      retailers,
      regionTag: 'global',
      featuredRank: featuredIdx !== -1 ? featuredIdx * 3 : 1000,
      book,
      listing,
      audible,
      detailHref: localizePath(bookPath(book.id), locale),
      search: [title, book.title, ...book.authors, book.series, catLabel, book.category, book.edition?.isbn13, description, audible ? 'audible audiobook' : ''].filter(Boolean).join(' ').toLowerCase(),
    };
  });

  const merchItems = merchandise.map(item => {
    const title = tr(item.title, locale);
    const description = tr(item.description || '', locale);
    const listing = amazonStoreLink(item.amazonUrl, item.amazonQuery, locale);
    const gear = gearStoreLink(item, defaultRegion);
    const catLabel = tr(merchCategoryLabels[item.category] || item.category, locale);
    const retailers = ['amazon'];
    if (gear) retailers.push('blizzard-gear');
    const featuredIdx = featuredMerchIds.indexOf(item.id);

    return {
      id: `merch-${item.id}`,
      rawId: item.id,
      department: 'merchandise',
      subcat: merchCategorySlug(item.category),
      subcatLabel: catLabel,
      title,
      subtitle: item.brand,
      description,
      published: '2025-01-01',
      retailers,
      regionTag: item.euGearAvailable ? 'eu us global' : 'us global',
      featuredRank: featuredIdx !== -1 ? featuredIdx * 3 + 1 : 1100,
      item,
      listing,
      gear,
      primaryHref: gear ? gear.url : item.sourceUrl,
      search: [title, item.title, item.brand, catLabel, item.category, description, gear ? 'blizzard gear' : '', 'amazon'].filter(Boolean).join(' ').toLowerCase(),
    };
  });

  const digitalItems = digitalProducts.map(item => {
    const title = isDe ? item.titleDe : item.title;
    const description = isDe ? item.descriptionDe : item.description;
    const badge = isDe ? (item.badgeDe || item.badge) : item.badge;
    const cat = digitalCategories.find(c => c.id === item.category);
    const catLabel = cat ? (isDe ? cat.labelDe : cat.label) : item.category;
    const defaultG2aStore = g2aStoreForLocale(locale);
    const g2aUrl = g2aAwinUrl(item.g2aDeQuery, defaultG2aStore);
    const g2aLabel = g2aCtaLabel(defaultG2aStore, locale);
    const featuredIdx = featuredDigitalIds.indexOf(item.id);

    return {
      id: `digital-${item.id}`,
      rawId: item.id,
      department: 'digital',
      subcat: digitalCategorySlug(item.category),
      subcatLabel: catLabel,
      title,
      subtitle: `${item.platform} · ${item.type}`,
      description,
      badge,
      published: '2026-01-01',
      retailers: ['g2a', 'battlenet'],
      regionTag: item.region.toLowerCase(),
      featuredRank: featuredIdx !== -1 ? featuredIdx * 3 + 2 : 1200,
      item,
      g2aUrl,
      g2aLabel,
      search: [item.title, item.titleDe, item.description, item.descriptionDe, catLabel, item.category, item.region, item.type, item.platform, 'g2a battle.net key digital'].filter(Boolean).join(' ').toLowerCase(),
    };
  });

  // Interleave featured items across all 3 departments at the top, then interleave remaining items
  const all = [...books, ...merchItems, ...digitalItems];
  const featured = all.filter(x => x.featuredRank < 1000).sort((a, b) => a.featuredRank - b.featuredRank);
  const restBooks = books.filter(x => x.featuredRank >= 1000);
  const restMerch = merchItems.filter(x => x.featuredRank >= 1000);
  const restDigital = digitalItems.filter(x => x.featuredRank >= 1000);

  const interleavedRest = [];
  const maxLen = Math.max(restBooks.length, restMerch.length, restDigital.length);
  for (let i = 0; i < maxLen; i++) {
    if (restMerch[i]) interleavedRest.push(restMerch[i]);
    if (restDigital[i]) interleavedRest.push(restDigital[i]);
    if (restBooks[i]) interleavedRest.push(restBooks[i]);
  }

  return {
    items: [...featured, ...interleavedRest],
    counts: {
      total: all.length,
      library: books.length,
      merchandise: merchItems.length,
      digital: digitalItems.length,
      amazon: all.filter(x => x.retailers.includes('amazon')).length,
      audible: all.filter(x => x.retailers.includes('audible')).length,
      blizzardGear: all.filter(x => x.retailers.includes('blizzard-gear')).length,
      g2a: digitalItems.length,
      battlenet: digitalItems.length,
    },
  };
}

function renderUnifiedCard(entry, index, optimizedCovers, locale) {
  const isDe = locale === 'de';
  const commonAttrs = [
    `data-store-card`,
    `data-featured-index="${index}"`,
    `data-department="${escape(entry.department)}"`,
    `data-subcat="${escape(entry.subcat)}"`,
    `data-retailers="${escape(entry.retailers.join(' '))}"`,
    `data-region="${escape(entry.regionTag)}"`,
    `data-title="${escape(entry.title.toLowerCase())}"`,
    `data-published="${escape(entry.published)}"`,
    `data-search="${escape(entry.search)}"`,
  ];

  if (entry.department === 'library') {
    const { book, listing, audible, detailHref } = entry;
    const deptLabel = isDe ? 'Buch' : 'Book';
    return `<li id="${escape(entry.id)}" class="store-card store-card--library" ${commonAttrs.join(' ')}>
      <a class="store-card-media store-card-media--book" href="${escape(detailHref)}" aria-label="${escape(entry.title)}">
        <span class="store-card-badges">
          <span class="store-dept-pill store-dept-pill--library">${escape(deptLabel)}</span>
          ${audible ? '<span class="store-accent-pill store-accent-pill--audible">Audible</span>' : ''}
        </span>
        ${bookCoverImg(book, optimizedCovers, locale, false)}
      </a>
      <div class="store-card-body">
        <p class="store-card-meta">${escape(entry.subcatLabel)} · ${escape(entry.subtitle)}</p>
        <h3><a href="${escape(detailHref)}">${escape(entry.title)}</a></h3>
        <p class="store-card-desc">${escape(entry.description)}</p>
        <div class="store-card-actions">
          ${listing ? `<a class="library-button store-btn-primary" href="${escape(listing.url)}" target="_blank" rel="sponsored noopener">${escape(listing.label)} <span aria-hidden="true">↗</span></a>` : ''}
          ${audible
            ? `<a class="store-btn-secondary store-btn-audible" href="${escape(audible.url)}" target="_blank" rel="sponsored noopener">${audioIconSvg} ${escape(audible.label)} <span aria-hidden="true">↗</span></a>`
            : `<a class="store-btn-secondary" href="${escape(detailHref)}">${isDe ? 'Details & Orte →' : 'Lore & Map Links →'}</a>`}
        </div>
      </div>
    </li>`;
  }

  if (entry.department === 'merchandise') {
    const { item, listing, gear, primaryHref } = entry;
    const deptLabel = isDe ? 'Merch' : 'Merchandise';
    commonAttrs.push(
      `data-gear-handle="${escape(item.gearHandle || '')}"`,
      `data-gear-us="${item.usGearAvailable ? '1' : '0'}"`,
      `data-gear-eu="${item.euGearAvailable ? '1' : '0'}"`,
    );
    return `<li id="${escape(entry.id)}" class="store-card store-card--merch" ${commonAttrs.join(' ')}>
      <a class="store-card-media store-card-media--merch" href="${escape(primaryHref)}" data-merch-primary-link target="_blank" rel="noopener noreferrer" aria-label="${escape(entry.title)}">
        <span class="store-card-badges">
          <span class="store-dept-pill store-dept-pill--merch">${escape(deptLabel)}</span>
          ${item.euGearAvailable ? '<span class="store-accent-pill">EU &amp; US</span>' : ''}
        </span>
        ${item.image ? `<img src="${escape(item.image)}" alt="" width="400" height="300" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : `<span class="store-merch-fallback">${escape(item.brand)}</span>`}
      </a>
      <div class="store-card-body">
        <p class="store-card-meta">${escape(item.brand)} · ${escape(entry.subcatLabel)}</p>
        <h3><a href="${escape(primaryHref)}" data-merch-primary-link target="_blank" rel="noopener noreferrer">${escape(entry.title)}</a></h3>
        <p class="store-card-desc">${escape(entry.description)}</p>
        <div class="store-card-actions">
          ${gear ? `<a class="library-button store-btn-primary" data-gear-link href="${escape(gear.url)}" target="_blank" rel="noopener noreferrer">${escape(gear.label)} <span aria-hidden="true">↗</span></a>` : ''}
          ${listing ? `<a class="${gear ? 'store-btn-secondary' : 'library-button store-btn-primary'}" href="${escape(listing.url)}" target="_blank" rel="sponsored noopener">${escape(listing.label)} <span aria-hidden="true">↗</span></a>` : ''}
        </div>
      </div>
    </li>`;
  }

  // Digital key
  const { item, g2aUrl, g2aLabel, badge } = entry;
  const deptLabel = isDe ? 'Digital Key' : 'Digital Key';
  const bnetLabel = isDe ? 'Offizieller Battle.net Shop' : 'Official Battle.net Shop';
  commonAttrs.push(`data-g2a-query="${escape(item.g2aDeQuery)}"`);
  return `<li id="${escape(entry.id)}" class="store-card store-card--digital" style="--digital-accent: ${escape(item.accent)}" ${commonAttrs.join(' ')}>
    <a class="store-card-media store-card-media--digital" data-g2a-link href="${escape(g2aUrl)}" target="_blank" rel="noopener noreferrer sponsored" aria-label="${escape(entry.title)}">
      <span class="store-card-badges">
        <span class="store-dept-pill store-dept-pill--digital">${escape(deptLabel)}</span>
        <span class="store-accent-pill">${escape(item.region)}</span>
        ${badge ? `<span class="store-accent-pill store-accent-pill--gold">${escape(badge)}</span>` : ''}
      </span>
      ${item.image
        ? `<img class="store-digital-art" src="${escape(item.image)}" alt="" width="640" height="360" loading="lazy" decoding="async">`
        : `<span class="store-digital-emblem" aria-hidden="true">${escape(item.monogram)}</span>`}
      <span class="store-digital-platform">${escape(item.platform)} · ${escape(item.type)}</span>
    </a>
    <div class="store-card-body">
      <p class="store-card-meta">${escape(entry.subcatLabel)}</p>
      <h3><a data-g2a-link href="${escape(g2aUrl)}" target="_blank" rel="noopener noreferrer sponsored">${escape(entry.title)}</a></h3>
      <p class="store-card-desc">${escape(entry.description)}</p>
      <div class="store-card-actions">
        <a class="library-button store-btn-primary" data-g2a-link data-g2a-cta href="${escape(g2aUrl)}" target="_blank" rel="noopener noreferrer sponsored">${escape(g2aLabel)} <span aria-hidden="true">↗</span></a>
        <a class="store-btn-secondary" href="${escape(item.officialUrl)}" target="_blank" rel="noopener noreferrer">${escape(bnetLabel)} <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </li>`;
}

export function renderStoreHubPage(origin, locale = DEFAULT_LOCALE, optimizedCovers = undefined) {
  const isDe = locale === 'de';
  const defaultRegion = regionForLocale(locale);
  const url = new URL(localizePath(storePath, locale), origin).href;
  const image = new URL('/social/home.png', origin).href;
  const { items, counts } = buildUnifiedCatalog(locale);

  const title = isDe
    ? 'WoWCosmos Store · Alle Warcraft-Bücher, Merchandise & Battle.net Keys'
    : 'WoWCosmos Store · All Warcraft Books, Collectibles & Battle.net Keys';
  const description = isDe
    ? `Entdecke den kompletten WoWCosmos Store: ${counts.library} Warcraft-Bücher & Hörbücher, ${counts.merchandise} offizielle Blizzard Gear & Partner-Sammlerstücke und ${counts.digital} Battle.net Digital Keys.`
    : `Shop the complete WoWCosmos Store: ${counts.library} Warcraft lore books & audiobooks, ${counts.merchandise} official Blizzard Gear & partner collectibles, and ${counts.digital} Battle.net game time & digital PC keys.`;

  const heroBook = booksById.get('chronicle-volume-1') || libraryBooks[0];
  const heroMerch = merchandise.find(m => m.id === 'darion-armor-replica') || merchandise[0];
  const heroDigital = digitalProducts.find(d => d.id === 'wow-60-days-eu') || digitalProducts[0];

  const subcatGroups = [
    {
      dept: 'library',
      label: isDe ? 'Bücher & Bibliothek' : 'Lore Library',
      options: libraryCategories.map(cat => ({
        value: bookCategorySlug(cat),
        label: tr(libraryCategoryLabels[cat] || cat, locale),
        count: libraryBooks.filter(b => b.category === cat).length,
      })).filter(o => o.count > 0),
    },
    {
      dept: 'merchandise',
      label: isDe ? 'Merchandise' : 'Merchandise',
      options: Object.entries(merchCategoryLabels).map(([id, label]) => ({
        value: merchCategorySlug(id),
        label: tr(label, locale),
        count: merchandise.filter(m => m.category === id).length,
      })).filter(o => o.count > 0),
    },
    {
      dept: 'digital',
      label: isDe ? 'Digital Store' : 'Digital Store',
      options: digitalCategories.map(cat => ({
        value: digitalCategorySlug(cat.id),
        label: isDe ? cat.labelDe : cat.label,
        count: digitalProducts.filter(d => d.category === cat.id).length,
      })).filter(o => o.count > 0),
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    url,
    description,
    inLanguage: locale,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: counts.total,
      itemListElement: items.slice(0, 36).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.title,
        url: `${url}#${item.id}`,
      })),
    },
  };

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
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(jsonLd).replaceAll('<', '\\u003c')}</script>`;

  const libraryUrl = localizePath(storeLibraryPath, locale);
  const merchUrl = localizePath(storeMerchandisePath, locale);
  const digitalUrl = localizePath(storeDigitalPath, locale);

  return renderCataloguePage({
    page: 'Store',
    basePath: storePath,
    locale,
    head,
    assets: '<link rel="stylesheet" href="/src/store-page.css"><script type="module" src="/src/store-page.js"></script>',
    body: `<header class="store-hero">
      <img class="store-hero-backdrop" src="/src/social-galaxy-midnight.webp" alt="" width="1600" height="900" fetchpriority="high" decoding="async">
      <div class="store-hero-scrim" aria-hidden="true"></div>
      <div class="store-hero-inner">
        <div class="store-hero-copy">
          <p class="store-hero-kicker">${isDe ? 'WoWCosmos Store · Alles aus Azeroth' : 'WoWCosmos Store · The Complete Warcraft Catalog'}</p>
          <h1>${isDe ? 'Bücher, Sammlerstücke &amp; Battle.net Keys' : 'Books, collectibles &amp; Battle.net keys'}</h1>
          <p class="store-hero-lead">${escape(description)}</p>
          <div class="store-hero-actions">
            <a class="library-button store-cta-amazon" data-store-amazon-cta href="${escape(AMAZON_WOW_STORE_URL)}" target="_blank" rel="sponsored noopener">${bagIconSvg} ${isDe ? 'Auf Amazon shoppen' : 'Shop on Amazon'} <span aria-hidden="true">↗</span></a>
            <a class="library-button library-button--audible store-cta-audible" data-store-audible-cta href="${escape(AUDIBLE_TRIAL_URL)}" target="_blank" rel="sponsored noopener">${audioIconSvg} ${isDe ? 'Audible entdecken' : 'Explore Audible'} <span aria-hidden="true">↗</span></a>
            <a class="store-cta-ghost" href="#store-catalog">${isDe ? `Alle ${counts.total} Artikel durchsuchen` : `Browse all ${counts.total} items`} <span aria-hidden="true">↓</span></a>
          </div>
          <ul class="store-hero-stats" aria-label="${isDe ? 'Store-Übersicht' : 'Store highlights'}">
            <li><strong>${counts.library}</strong> ${isDe ? 'Lore-Bücher &amp; Comics' : 'Lore Books &amp; Comics'}</li>
            <li><strong>${counts.merchandise}</strong> ${isDe ? 'Blizzard Gear &amp; Merch' : 'Blizzard Gear &amp; Merch'}</li>
            <li><strong>${counts.digital}</strong> ${isDe ? 'Battle.net Digital Keys' : 'Battle.net Digital Keys'}</li>
          </ul>
          <p class="store-hero-disclosure">${escape(tr('As an Amazon Associate we earn from qualifying purchases.', locale))} ${escape(tr('WoWCosmos also participates in the Awin affiliate network.', locale))}</p>
        </div>
        <div class="store-hero-showcase" aria-label="${isDe ? 'Ausgewählte Highlights' : 'Featured store highlights'}">
          <a class="store-showcase-card store-showcase-card--book" href="${escape(localizePath(bookPath(heroBook.id), locale))}">
            <span class="store-showcase-tag">${isDe ? 'Bibliothek' : 'Library'}</span>
            ${bookCoverImg(heroBook, optimizedCovers, locale, true)}
            <span class="store-showcase-title">${escape(tr(heroBook.title, locale))}</span>
          </a>
          <a class="store-showcase-card store-showcase-card--merch" href="${escape(merchUrl)}#${escape(heroMerch.id)}">
            <span class="store-showcase-tag">${isDe ? 'Merchandise' : 'Blizzard Gear'}</span>
            <span class="store-showcase-photo"><img src="${escape(heroMerch.image)}" alt="" width="300" height="300" decoding="async" referrerpolicy="no-referrer"></span>
            <span class="store-showcase-title">${escape(tr(heroMerch.title, locale))}</span>
          </a>
          <a class="store-showcase-card store-showcase-card--digital" href="${escape(digitalUrl)}#${escape(heroDigital.id)}">
            <span class="store-showcase-tag">${isDe ? 'Digital Key' : 'Battle.net Key'}</span>
            ${heroDigital.image
              ? `<span class="store-showcase-digital-art"><img src="${escape(heroDigital.image)}" alt="" width="320" height="180" decoding="async"></span>`
              : `<span class="store-showcase-monogram" aria-hidden="true">${escape(heroDigital.monogram)}</span>`}
            <span class="store-showcase-title">${escape(isDe ? heroDigital.titleDe : heroDigital.title)}</span>
          </a>
        </div>
      </div>
    </header>

    <div class="library-content store-main">
      <section class="store-categories-strip" aria-label="${isDe ? 'Store-Kategorien' : 'Store categories'}">
        <div class="store-strip-header">
          <h2>${isDe ? 'Nach Kategorie stöbern' : 'Shop by category'}</h2>
          <p>${isDe ? 'Öffne eine dedizierte Kategorie-Seite oder filtere direkt unten im gesamten Katalog.' : 'Jump into a dedicated category page, or filter the complete catalog right below.'}</p>
        </div>
        <ul class="store-hub-grid">
          <li>
            <article class="store-hub-card store-hub-card--library">
              <p class="store-cat-kicker">${counts.library} ${isDe ? 'Titel · Romane, Chroniken &amp; Comics' : 'Titles · Novels, Chronicle &amp; Comics'}</p>
              <h3><a class="card-link" href="${escape(libraryUrl)}">${isDe ? 'Warcraft Lore-Bibliothek' : 'Warcraft Lore Library'}</a></h3>
              <p>${isDe ? 'Alle World of Warcraft-Romane, Chroniken, Exploring Azeroth-Bände, Comics und Hörbücher, direkt mit der Karte verknüpft.' : 'Every World of Warcraft novel, Chronicle volume, Exploring Azeroth book, comic, and audiobook, linked directly to Azeroth’s map.'}</p>
              <span class="store-hub-cta" aria-hidden="true">${isDe ? 'Zur Bibliothek →' : 'Open Library Category →'}</span>
            </article>
          </li>
          <li>
            <article class="store-hub-card store-hub-card--merch">
              <p class="store-cat-kicker">${counts.merchandise} ${isDe ? 'Artikel · Blizzard Gear, Funko &amp; SteelSeries' : 'Items · Blizzard Gear, Funko &amp; SteelSeries'}</p>
              <h3><a class="card-link" href="${escape(merchUrl)}">${isDe ? 'Warcraft Merchandise' : 'Warcraft Merchandise'}</a></h3>
              <p>${isDe ? 'Offizielle Blizzard Gear Store Statuen, Repliken, Kleidung, Poster, Plüschtiere, Brettspiele und Gaming-Gear.' : 'Official Blizzard Gear Store statues, replicas, World of Warcraft: Forever apparel, posters, plushies, board games, and gaming gear.'}</p>
              <span class="store-hub-cta" aria-hidden="true">${isDe ? 'Zu Merchandise →' : 'Open Merchandise Category →'}</span>
            </article>
          </li>
          <li>
            <article class="store-hub-card store-hub-card--digital">
              <p class="store-cat-kicker">${counts.digital} ${isDe ? 'Artikel · Battle.net &amp; G2A DE / UK / ES / PL (Awin)' : 'Items · Battle.net &amp; G2A UK / DE / ES / PL (Awin)'}</p>
              <h3><a class="card-link" href="${escape(digitalUrl)}">${isDe ? 'Digital Store' : 'Digital Store'}</a></h3>
              <p>${isDe ? 'World of Warcraft 60-Tage-Spielzeit, Battle.net Guthabenkarten, Erweiterungen, Warcraft III: Reforged, Diablo &amp; StarCraft.' : 'World of Warcraft 60-day game time, Battle.net EUR/USD gift cards, WoW expansions, Warcraft III: Reforged, Diablo, and StarCraft keys.'}</p>
              <span class="store-hub-cta" aria-hidden="true">${isDe ? 'Zum Digital Store →' : 'Open Digital Category →'}</span>
            </article>
          </li>
        </ul>
      </section>

      <section id="store-catalog" class="store-catalog" aria-label="${isDe ? 'Gesamter WoWCosmos-Katalog' : 'Complete WoWCosmos Store catalog'}" data-default-region="${escape(defaultRegion)}">
        <div class="store-layout">
          <aside class="store-sidebar-wrap" aria-label="${isDe ? 'Store-Filter' : 'Store filters'}">
            <details class="store-sidebar-disclosure" open>
              <summary class="store-sidebar-toggle">
                <span>${filterIconSvg} ${isDe ? 'Filter &amp; Kategorien' : 'Filters &amp; Categories'}</span>
                <span class="store-sidebar-toggle-count" data-store-count-badge>${counts.total}</span>
              </summary>
              <div class="store-sidebar">
                <div class="store-sidebar-head">
                  <h2>${isDe ? 'Filter' : 'Filter Store'}</h2>
                  <button type="button" class="store-reset-btn" id="store-reset" hidden>${isDe ? 'Zurücksetzen' : 'Reset all'}</button>
                </div>

                <div class="store-filter-block">
                  <label class="store-filter-label" for="store-search">${isDe ? 'Alles durchsuchen' : 'Search everything'}</label>
                  <input id="store-search" class="store-search-input" type="search" placeholder="${isDe ? 'z. B. Arthas, Chronicle, 60 Tage, Audible...' : 'e.g. Arthas, Chronicle, 60 Days, Hoodie...'}" autocomplete="off">
                </div>

                <fieldset class="store-filter-block store-radio-group">
                  <legend class="store-filter-label">${isDe ? 'Abteilung' : 'Department'}</legend>
                  <label class="store-choice">
                    <input type="radio" name="store-dept" value="all" checked>
                    <span>${isDe ? 'Alles im Store' : 'All Store'}</span>
                    <small>${counts.total}</small>
                  </label>
                  <label class="store-choice">
                    <input type="radio" name="store-dept" value="library">
                    <span>${isDe ? 'Bücher &amp; Bibliothek' : 'Books &amp; Library'}</span>
                    <small>${counts.library}</small>
                  </label>
                  <label class="store-choice">
                    <input type="radio" name="store-dept" value="merchandise">
                    <span>${isDe ? 'Merchandise' : 'Merchandise'}</span>
                    <small>${counts.merchandise}</small>
                  </label>
                  <label class="store-choice">
                    <input type="radio" name="store-dept" value="digital">
                    <span>${isDe ? 'Digital Keys' : 'Digital Keys'}</span>
                    <small>${counts.digital}</small>
                  </label>
                </fieldset>

                <fieldset class="store-filter-block store-check-group">
                  <legend class="store-filter-label">${isDe ? 'Händler / Partner' : 'Shop / Partner'}</legend>
                  <label class="store-choice">
                    <input type="checkbox" name="store-retailer" value="amazon">
                    <span>Amazon</span>
                    <small>${counts.amazon}</small>
                  </label>
                  <label class="store-choice">
                    <input type="checkbox" name="store-retailer" value="audible">
                    <span>Audible</span>
                    <small>${counts.audible}</small>
                  </label>
                  <label class="store-choice">
                    <input type="checkbox" name="store-retailer" value="blizzard-gear">
                    <span>Blizzard Gear Store</span>
                    <small>${counts.blizzardGear}</small>
                  </label>
                  <label class="store-choice">
                    <input type="checkbox" name="store-retailer" value="g2a">
                    <span>G2A (UK / DE / ES / PL)</span>
                    <small>${counts.g2a}</small>
                  </label>
                  <label class="store-choice">
                    <input type="checkbox" name="store-retailer" value="battlenet">
                    <span>Battle.net Official</span>
                    <small>${counts.battlenet}</small>
                  </label>
                </fieldset>

                <div class="store-filter-block">
                  <label class="store-filter-label" for="store-region">${isDe ? 'Region (Blizzard Gear &amp; Keys)' : 'Shopping region'}</label>
                  <select id="store-region" class="store-select">
                    ${Object.values(STORE_REGIONS).map(region => `<option value="${escape(region.code)}"${region.code === defaultRegion ? ' selected' : ''}>${escape(region.label)}</option>`).join('')}
                  </select>
                </div>

                ${subcatGroups.map(group => `<fieldset class="store-filter-block store-check-group store-subcat-group" data-subcat-dept="${escape(group.dept)}">
                  <legend class="store-filter-label">${escape(group.label)}</legend>
                  ${group.options.map(opt => `<label class="store-choice">
                    <input type="checkbox" name="store-subcat" value="${escape(opt.value)}">
                    <span>${escape(opt.label)}</span>
                    <small>${opt.count}</small>
                  </label>`).join('')}
                </fieldset>`).join('')}

                <div class="store-sidebar-links">
                  <p class="store-filter-label">${isDe ? 'Kategorie-Seiten' : 'Category Pages'}</p>
                  <a href="${escape(libraryUrl)}">${isDe ? 'Warcraft Lore-Bibliothek' : 'Warcraft Lore Library'} →</a>
                  <a href="${escape(merchUrl)}">${isDe ? 'Warcraft Merchandise' : 'Warcraft Merchandise'} →</a>
                  <a href="${escape(digitalUrl)}">${isDe ? 'Digital Store (G2A / Battle.net)' : 'Digital Store (G2A / Battle.net)'} →</a>
                </div>
              </div>
            </details>
          </aside>

          <div class="store-catalog-main">
            <div class="store-toolbar">
              <div class="store-dept-tabs" role="group" aria-label="${isDe ? 'Schnellfilter Abteilung' : 'Quick department filter'}">
                <button type="button" data-dept-tab="all" aria-pressed="true">${isDe ? 'Alle' : 'All'} <span>${counts.total}</span></button>
                <button type="button" data-dept-tab="library" aria-pressed="false">${isDe ? 'Bücher' : 'Books'} <span>${counts.library}</span></button>
                <button type="button" data-dept-tab="merchandise" aria-pressed="false">${isDe ? 'Merchandise' : 'Merchandise'} <span>${counts.merchandise}</span></button>
                <button type="button" data-dept-tab="digital" aria-pressed="false">${isDe ? 'Digital' : 'Digital'} <span>${counts.digital}</span></button>
              </div>
              <div class="store-toolbar-right">
                <p id="store-status" class="store-status" role="status">${counts.total} ${isDe ? 'Artikel' : 'items'}</p>
                <label class="store-sort-wrap" for="store-sort">
                  <span>${isDe ? 'Sortieren' : 'Sort'}</span>
                  <select id="store-sort" class="store-select">
                    <option value="featured">${isDe ? 'Empfohlen (Mix)' : 'Featured (Mix)'}</option>
                    <option value="title-asc">${isDe ? 'Titel A–Z' : 'Title A–Z'}</option>
                    <option value="title-desc">${isDe ? 'Titel Z–A' : 'Title Z–A'}</option>
                    <option value="newest">${isDe ? 'Neueste zuerst' : 'Newest first'}</option>
                    <option value="department">${isDe ? 'Nach Kategorie' : 'By Department'}</option>
                  </select>
                </label>
              </div>
            </div>

            <div id="store-active-chips" class="store-active-chips" hidden></div>

            <ul id="store-grid" class="store-grid">
              ${items.map((entry, idx) => renderUnifiedCard(entry, idx, optimizedCovers, locale)).join('')}
            </ul>

            <div id="store-empty" class="store-empty" hidden>
              <h3>${isDe ? 'Keine passenden Artikel gefunden' : 'No store items match your filters'}</h3>
              <p>${isDe ? 'Probiere einen anderen Suchbegriff oder setze die Filter zurück.' : 'Try broadening your search or clearing one of your active filters.'}</p>
              <button type="button" class="library-button" id="store-empty-reset">${isDe ? 'Alle Filter zurücksetzen' : 'Clear all filters'}</button>
            </div>
          </div>
        </div>
      </section>
    </div>`,
  });
}
