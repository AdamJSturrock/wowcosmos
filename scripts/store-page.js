import { escape } from '../src/cartography.js';
import { digitalCategories, digitalProducts } from '../src/digital-store-data.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import {
  AMAZON_ASSOCIATE_TAG, AMAZON_GLOBAL_HOST, amazonListing, amazonStoreLink,
  AUDIBLE_TRIAL_URL, audibleListing, bookPath, g2aAwinUrl, g2aCtaLabel,
  g2aStoreForLocale, gearStoreLink, libraryPath, merchandisePath, regionForLocale,
  STORE_REGIONS, storeDigitalPath, storePath,
} from '../src/library-paths.js';
import { formatTemplate, renderCataloguePage } from './catalogue-page.js';
import { booksById, libraryBooks, libraryCategories, libraryCategoryLabels } from './library-catalog.js';
import { coverGeometry, coverPath, coverWidths, downloadableCover } from './library-cover-sources.js';
import { merchandise } from './merchandise-page.js';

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

const STORE_QUICK_PICKS = [
  { id: 'all', label: 'All', labelDe: 'Alle' },
  { id: 'lich-king', label: 'Lich King & Northrend', labelDe: 'Lichkönig & Nordend' },
  { id: 'midnight', label: 'Midnight & Quel’Thalas', labelDe: 'Midnight & Quel’Thalas' },
  { id: 'illidan', label: 'Illidan & Legion', labelDe: 'Illidan & Legion' },
  { id: 'returning-player', label: 'Returning Player Essentials', labelDe: 'Wiedereinsteiger-Essentials' },
];

const RETURNING_PLAYER_IDS = new Set([
  'chronicle-volume-1',
  'chronicle-volume-4',
  'blood-ties',
  'the-voices-within',
  'exploring-azeroth-eastern-kingdoms',
  'exploring-azeroth-kalimdor',
  'exploring-azeroth-complete-collection',
  'wow-60-days-eu',
  'wow-60-days-us',
  'wow-midnight-base-eu',
  'wow-midnight-base-us',
  'wow-midnight-heroic-eu',
  'wow-midnight-epic-eu',
  'wow-war-within-eu',
  'battlenet-20-eur',
  'battlenet-50-eur',
  'battlenet-20-usd',
  'battlenet-50-usd',
]);

function collectionsForEntry(entry) {
  const tags = [];
  const hay = `${entry.rawId} ${entry.title} ${entry.description || ''} ${entry.search || ''}`;
  if (/\b(arthas|lich king|frostmourne|northrend|scourge|icecrown|wrath|darion|mograine|death knight|ashbringer)\b/i.test(hay)) {
    tags.push('lich-king');
  }
  if (/\b(midnight|quel['’]?thalas|silvermoon|blood ties|voices within|xal['’]?atath|war within|worldsoul|alleria|sunwell)\b/i.test(hay)) {
    tags.push('midnight');
  }
  if (/\b(illidan|legion|warglaives|azzinoth|burning crusade|outland|sargeras|well of eternity|demon soul|sundering|gul['’]?dan|broken isles|dark portal)\b/i.test(hay)) {
    tags.push('illidan');
  }
  if (
    RETURNING_PLAYER_IDS.has(entry.rawId)
    || /\b(60[- ]?day|game time|battle\.net|midnight|war within|forever)\b/i.test(hay)
  ) {
    tags.push('returning-player');
  }
  return tags;
}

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
    <span class="book-cover-fallback" aria-hidden="true"><span>${escape(book.series || book.category)}</span> <strong>${escape(title)}</strong></span>
    ${source ? `<img src="${escape(source)}"${responsive}${faceWidth && faceHeight ? ` width="${faceWidth}" height="${faceHeight}"` : ''}${crop && !optimized ? ` style="${crop}"` : ''} alt="" loading="${eager ? 'eager' : 'lazy'}" decoding="async" referrerpolicy="no-referrer">` : ''}
  </span>`;
}

function buildUnifiedCatalog(locale = DEFAULT_LOCALE) {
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
    const title = trFallback(item.title, locale, { de: item.titleDe });
    const description = trFallback(item.description, locale, { de: item.descriptionDe });
    const badge = item.badge ? trFallback(item.badge, locale, { de: item.badgeDe || item.badge }) : undefined;
    const cat = digitalCategories.find(c => c.id === item.category);
    const catLabel = cat ? trFallback(cat.label, locale, { de: cat.labelDe }) : tr(item.category, locale);
    const defaultG2aStore = g2aStoreForLocale(locale);
    const g2aUrl = g2aAwinUrl(item.g2aDeQuery, defaultG2aStore);
    const g2aLabel = g2aCtaLabel(defaultG2aStore, locale);
    const amazon = item.amazonQuery ? amazonStoreLink(null, item.amazonQuery, locale) : undefined;
    const retailers = ['g2a', 'battlenet'];
    if (amazon) retailers.push('amazon');
    const featuredIdx = featuredDigitalIds.indexOf(item.id);

    return {
      id: `digital-${item.id}`,
      rawId: item.id,
      department: 'digital',
      subcat: digitalCategorySlug(item.category),
      subcatLabel: catLabel,
      title,
      subtitle: `${item.platform} · ${tr(item.type, locale)}`,
      description,
      badge,
      published: '2026-01-01',
      retailers,
      regionTag: item.region.toLowerCase(),
      featuredRank: featuredIdx !== -1 ? featuredIdx * 3 + 2 : 1200,
      item,
      g2aUrl,
      g2aLabel,
      amazon,
      search: [title, item.title, item.titleDe, description, item.description, item.descriptionDe, catLabel, item.category, item.region, item.type, item.platform, 'g2a battle.net key digital', amazon ? 'amazon' : ''].filter(Boolean).join(' ').toLowerCase(),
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
  const collections = collectionsForEntry(entry);
  const commonAttrs = [
    `data-store-card`,
    `data-featured-index="${index}"`,
    `data-department="${escape(entry.department)}"`,
    `data-subcat="${escape(entry.subcat)}"`,
    `data-retailers="${escape(entry.retailers.join(' '))}"`,
    `data-collections="${escape(collections.join(' '))}"`,
    `data-region="${escape(entry.regionTag)}"`,
    `data-title="${escape(entry.title.toLowerCase())}"`,
    `data-published="${escape(entry.published)}"`,
    `data-search="${escape(entry.search)}"`,
  ];

  if (entry.department === 'library') {
    const { book, listing, audible, detailHref } = entry;
    const deptLabel = trFallback('Book', locale, { de: 'Buch' });
    const loreLinksLabel = trFallback('Lore & Map Links →', locale, { de: 'Details & Orte →' });
    return `<li id="${escape(entry.id)}" class="store-card store-card--library" ${commonAttrs.join(' ')}>
      <a class="store-card-media store-card-media--book" href="${escape(detailHref)}" aria-label="${escape([deptLabel, audible && 'Audible', book.series || book.category, entry.title].filter(Boolean).join(' '))}">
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
          ${listing ? `<a class="library-button store-btn-primary" href="${escape(listing.url)}" target="_blank" rel="sponsored noopener noreferrer">${escape(listing.label)} <span aria-hidden="true">↗</span></a>` : ''}
          ${audible
            ? `<a class="store-btn-secondary store-btn-audible" href="${escape(audible.url)}" target="_blank" rel="sponsored noopener noreferrer">${audioIconSvg} ${escape(audible.label)} <span aria-hidden="true">↗</span></a>`
            : `<a class="store-btn-secondary" href="${escape(detailHref)}">${escape(loreLinksLabel)}</a>`}
        </div>
      </div>
    </li>`;
  }

  if (entry.department === 'merchandise') {
    const { item, listing, gear, primaryHref } = entry;
    const deptLabel = trFallback('Merchandise', locale, { de: 'Merch' });
    commonAttrs.push(
      `data-gear-handle="${escape(item.gearHandle || '')}"`,
      `data-gear-us="${item.usGearAvailable ? '1' : '0'}"`,
      `data-gear-eu="${item.euGearAvailable ? '1' : '0'}"`,
    );
    return `<li id="${escape(entry.id)}" class="store-card store-card--merch" ${commonAttrs.join(' ')}>
      <a class="store-card-media store-card-media--merch" href="${escape(primaryHref)}" data-merch-primary-link target="_blank" rel="noopener noreferrer" aria-label="${escape([deptLabel, item.euGearAvailable && 'EU & US', !item.image && item.brand, entry.title].filter(Boolean).join(' · '))}">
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
          ${listing ? `<a class="${gear ? 'store-btn-secondary' : 'library-button store-btn-primary'}" href="${escape(listing.url)}" target="_blank" rel="sponsored noopener noreferrer">${escape(listing.label)} <span aria-hidden="true">↗</span></a>` : ''}
        </div>
      </div>
    </li>`;
  }

  // Digital key
  const { item, g2aUrl, g2aLabel, amazon, badge } = entry;
  const deptLabel = trFallback('Digital Key', locale, { de: 'Digital Key' });
  const bnetLabel = trFallback('Official Battle.net Shop', locale, { de: 'Offizieller Battle.net Shop' });
  commonAttrs.push(`data-g2a-query="${escape(item.g2aDeQuery)}"`);
  return `<li id="${escape(entry.id)}" class="store-card store-card--digital" style="--digital-accent: ${escape(item.accent)}" ${commonAttrs.join(' ')}>
    <a class="store-card-media store-card-media--digital" data-g2a-link href="${escape(g2aUrl)}" target="_blank" rel="sponsored noopener noreferrer" aria-label="${escape([deptLabel, item.region, badge, item.platform, tr(item.type, locale), entry.title].filter(Boolean).join(' · '))}">
      <span class="store-card-badges">
        <span class="store-dept-pill store-dept-pill--digital">${escape(deptLabel)}</span>
        <span class="store-accent-pill">${escape(item.region)}</span>
        ${badge ? `<span class="store-accent-pill store-accent-pill--gold">${escape(badge)}</span>` : ''}
      </span>
      ${item.image
        ? `<img class="store-digital-art" src="${escape(item.image)}" alt="" width="640" height="360" loading="lazy" decoding="async">`
        : `<span class="store-digital-emblem" aria-hidden="true">${escape(item.monogram)}</span>`}
      <span class="store-digital-platform">${escape(item.platform)} · ${escape(tr(item.type, locale))}</span>
    </a>
    <div class="store-card-body">
      <p class="store-card-meta">${escape(entry.subcatLabel)}</p>
      <h3><a data-g2a-link href="${escape(g2aUrl)}" target="_blank" rel="sponsored noopener noreferrer">${escape(entry.title)}</a></h3>
      <p class="store-card-desc">${escape(entry.description)}</p>
      <div class="store-card-actions">
        <a class="library-button store-btn-primary" data-g2a-link data-g2a-cta href="${escape(g2aUrl)}" target="_blank" rel="sponsored noopener noreferrer">${escape(g2aLabel)} <span aria-hidden="true">↗</span></a>
        ${amazon ? `<a class="store-btn-secondary" data-digital-amazon-link href="${escape(amazon.url)}" target="_blank" rel="sponsored noopener noreferrer">${escape(amazon.label)} <span aria-hidden="true">↗</span></a>` : ''}
        <a class="store-btn-secondary" href="${escape(item.officialUrl)}" target="_blank" rel="noopener noreferrer">${escape(bnetLabel)} <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </li>`;
}

export function renderStoreHubPage(origin, locale = DEFAULT_LOCALE, optimizedCovers = undefined) {
  const defaultRegion = regionForLocale(locale);
  const url = new URL(localizePath(storePath, locale), origin).href;
  const homeUrl = new URL(localizePath('/', locale), origin).href;
  const image = new URL('/social/store.png', origin).href;
  const { items, counts } = buildUnifiedCatalog(locale);

  const title = tplFallback(
    'store.title',
    'WoWCosmos Store · Warcraft Books, Merch & Battle.net Keys',
    undefined,
    locale,
    { de: 'WoWCosmos Store · Warcraft-Bücher, Merch & Battle.net Keys' },
  );
  const description = tplFallback(
    'store.description',
    'Shop the WoWCosmos Store: {library} Warcraft lore books & audiobooks, {merchandise} Blizzard Gear collectibles, and {digital} Battle.net digital PC keys.',
    { library: counts.library, merchandise: counts.merchandise, digital: counts.digital },
    locale,
    {
      de: 'Entdecke den kompletten WoWCosmos Store: {library} Warcraft-Bücher & Hörbücher, {merchandise} Blizzard Gear Sammlerstücke und {digital} Battle.net Digital Keys.',
    },
  );
  const keywords = tplFallback(
    'store.keywords',
    'World of Warcraft store, Warcraft books, Blizzard Gear, WoW merchandise, Battle.net gift cards, WoW game time, Warcraft collectibles, WoWCosmos',
    undefined,
    locale,
    {
      de: 'World of Warcraft Store, Warcraft Bücher, Blizzard Gear, WoW Merchandise, Battle.net Guthabenkarten, WoW Spielzeit, WoWCosmos',
    },
  );
  const imageAlt = tplFallback(
    'store.imageAlt',
    'WoWCosmos Store · Warcraft Lore Books, Merchandise & Battle.net Keys',
    undefined,
    locale,
    { de: 'WoWCosmos Store · Warcraft-Bücher, Merchandise & Battle.net Keys' },
  );

  const heroBook = booksById.get('chronicle-volume-1') || libraryBooks[0];
  const heroMerch = merchandise.find(m => m.id === 'darion-armor-replica') || merchandise[0];
  const heroDigital = digitalProducts.find(d => d.id === 'wow-60-days-eu') || digitalProducts[0];

  const subcatGroups = [
    {
      dept: 'library',
      label: trFallback('Lore Library', locale, { de: 'Bücher & Bibliothek' }),
      options: libraryCategories.map(cat => ({
        value: bookCategorySlug(cat),
        label: tr(libraryCategoryLabels[cat] || cat, locale),
        count: libraryBooks.filter(b => b.category === cat).length,
      })).filter(o => o.count > 0),
    },
    {
      dept: 'merchandise',
      label: trFallback('Merchandise', locale, { de: 'Merchandise' }),
      options: Object.entries(merchCategoryLabels).map(([id, label]) => ({
        value: merchCategorySlug(id),
        label: tr(label, locale),
        count: merchandise.filter(m => m.category === id).length,
      })).filter(o => o.count > 0),
    },
    {
      dept: 'digital',
      label: trFallback('Digital Store', locale, { de: 'Digital Store' }),
      options: digitalCategories.map(cat => ({
        value: digitalCategorySlug(cat.id),
        label: trFallback(cat.label, locale, { de: cat.labelDe }),
        count: digitalProducts.filter(d => d.category === cat.id).length,
      })).filter(o => o.count > 0),
    },
  ];

  const breadcrumbId = `${url}#breadcrumbs`;
  const listId = `${url}#catalog`;
  const jsonLd = {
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
          { '@type': 'ListItem', position: 2, name: tr('Store', locale), item: url },
        ],
      },
      {
        '@type': 'ItemList',
        '@id': listId,
        name: title,
        numberOfItems: items.length,
        itemListElement: items.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.title,
          url: `${url}#${item.id}`,
        })),
      },
    ],
  };

  const head = `<title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="keywords" content="${escape(keywords)}">
  <link rel="canonical" href="${escape(url)}">
${alternateLinksHtml(storePath, origin).join('\n')}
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
  <script type="application/ld+json">${JSON.stringify(jsonLd).replaceAll('<', '\\u003c')}</script>`;

  const libraryUrl = localizePath(libraryPath, locale);
  const merchUrl = localizePath(merchandisePath, locale);
  const digitalUrl = localizePath(storeDigitalPath, locale);

  const browseAllItemsLabel = tplFallback(
    'store.browseAllItems',
    'Browse all {count} items',
    { count: counts.total },
    locale,
    { de: 'Alle {count} Artikel durchsuchen' },
  );
  const itemsStatusLabel = tplFallback(
    'store.itemsCount',
    '{count} items',
    { count: counts.total },
    locale,
    { de: '{count} Artikel' },
  );
  const libraryCatKicker = tplFallback(
    'store.cat.libraryKicker',
    '{count} Titles · Novels, Chronicle & Comics',
    { count: counts.library },
    locale,
    { de: '{count} Titel · Romane, Chroniken & Comics' },
  );
  const merchCatKicker = tplFallback(
    'store.cat.merchKicker',
    '{count} Items · Blizzard Gear, Funko & SteelSeries',
    { count: counts.merchandise },
    locale,
    { de: '{count} Artikel · Blizzard Gear, Funko & SteelSeries' },
  );
  const digitalCatKicker = tplFallback(
    'store.cat.digitalKicker',
    '{count} Items · Battle.net & G2A UK / DE / ES / PL (Awin)',
    { count: counts.digital },
    locale,
    { de: '{count} Artikel · Battle.net & G2A DE / UK / ES / PL (Awin)' },
  );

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
          <p class="store-hero-kicker">${escape(trFallback('WoWCosmos Store · The Complete Warcraft Catalog', locale, { de: 'WoWCosmos Store · Alles aus Azeroth' }))}</p>
          <h1>${escape(trFallback('Books, collectibles & Battle.net keys', locale, { de: 'Bücher, Sammlerstücke & Battle.net Keys' }))}</h1>
          <p class="store-hero-lead">${escape(description)}</p>
          <div class="store-hero-actions">
            <a class="library-button store-cta-amazon" data-store-amazon-cta href="${escape(AMAZON_WOW_STORE_URL)}" target="_blank" rel="sponsored noopener noreferrer">${bagIconSvg} ${escape(trFallback('Shop on Amazon', locale, { de: 'Auf Amazon shoppen' }))} <span aria-hidden="true">↗</span></a>
            <a class="library-button library-button--audible store-cta-audible" data-store-audible-cta href="${escape(AUDIBLE_TRIAL_URL)}" target="_blank" rel="sponsored noopener noreferrer">${audioIconSvg} ${escape(trFallback('Explore Audible', locale, { de: 'Audible entdecken' }))} <span aria-hidden="true">↗</span></a>
            <a class="store-cta-ghost" href="#store-catalog">${escape(browseAllItemsLabel)} <span aria-hidden="true">↓</span></a>
          </div>
          <ul class="store-hero-stats" aria-label="${escape(trFallback('Store highlights', locale, { de: 'Store-Übersicht' }))}">
            <li><strong>${counts.library}</strong> ${escape(trFallback('Lore Books & Comics', locale, { de: 'Lore-Bücher & Comics' }))}</li>
            <li><strong>${counts.merchandise}</strong> ${escape(trFallback('Blizzard Gear & Merch', locale, { de: 'Blizzard Gear & Merch' }))}</li>
            <li><strong>${counts.digital}</strong> ${escape(trFallback('Battle.net Digital Keys', locale, { de: 'Battle.net Digital Keys' }))}</li>
          </ul>
          <p class="store-hero-disclosure">${escape(tr('As an Amazon Associate we earn from qualifying purchases.', locale))} ${escape(tr('WoWCosmos also participates in the Awin affiliate network.', locale))}</p>
        </div>
        <div class="store-hero-showcase" aria-label="${escape(trFallback('Featured store highlights', locale, { de: 'Ausgewählte Highlights' }))}">
          <a class="store-showcase-card store-showcase-card--book" href="${escape(localizePath(bookPath(heroBook.id), locale))}">
            <span class="store-showcase-tag">${escape(trFallback('Library', locale, { de: 'Bibliothek' }))}</span>
            ${bookCoverImg(heroBook, optimizedCovers, locale, true)}
            <span class="store-showcase-title">${escape(tr(heroBook.title, locale))}</span>
          </a>
          <a class="store-showcase-card store-showcase-card--merch" href="${escape(merchUrl)}#${escape(heroMerch.id)}">
            <span class="store-showcase-tag">${escape(trFallback('Blizzard Gear', locale, { de: 'Merchandise' }))}</span>
            <span class="store-showcase-photo"><img src="${escape(heroMerch.image)}" alt="" width="300" height="300" decoding="async" referrerpolicy="no-referrer"></span>
            <span class="store-showcase-title">${escape(tr(heroMerch.title, locale))}</span>
          </a>
          <a class="store-showcase-card store-showcase-card--digital" href="${escape(digitalUrl)}#${escape(heroDigital.id)}">
            <span class="store-showcase-tag">${escape(trFallback('Battle.net Key', locale, { de: 'Digital Key' }))}</span>
            ${heroDigital.image
              ? `<span class="store-showcase-digital-art"><img src="${escape(heroDigital.image)}" alt="" width="320" height="180" decoding="async"></span>`
              : `<span class="store-showcase-monogram" aria-hidden="true">${escape(heroDigital.monogram)}</span>`}
            <span class="store-showcase-title">${escape(trFallback(heroDigital.title, locale, { de: heroDigital.titleDe }))}</span>
          </a>
        </div>
      </div>
    </header>

    <div class="library-content store-main">
      <section class="store-categories-strip" aria-label="${escape(trFallback('Store categories', locale, { de: 'Store-Kategorien' }))}">
        <div class="store-strip-header">
          <h2>${escape(trFallback('Shop by category', locale, { de: 'Nach Kategorie stöbern' }))}</h2>
          <p>${escape(trFallback('Jump into a dedicated category page, or filter the complete catalog right below.', locale, { de: 'Öffne eine dedizierte Kategorie-Seite oder filtere direkt unten im gesamten Katalog.' }))}</p>
        </div>
        <ul class="store-hub-grid">
          <li>
            <article class="store-hub-card store-hub-card--library">
              <p class="store-cat-kicker">${escape(libraryCatKicker)}</p>
              <h3><a class="card-link" href="${escape(libraryUrl)}">${escape(trFallback('Warcraft Lore Library', locale, { de: 'Warcraft Lore-Bibliothek' }))}</a></h3>
              <p>${escape(trFallback('Every World of Warcraft novel, Chronicle volume, Exploring Azeroth book, comic, and audiobook, linked directly to Azeroth’s map.', locale, { de: 'Alle World of Warcraft-Romane, Chroniken, Exploring Azeroth-Bände, Comics und Hörbücher, direkt mit der Karte verknüpft.' }))}</p>
              <span class="store-hub-cta" aria-hidden="true">${escape(trFallback('Open Library Category →', locale, { de: 'Zur Bibliothek →' }))}</span>
            </article>
          </li>
          <li>
            <article class="store-hub-card store-hub-card--merch">
              <p class="store-cat-kicker">${escape(merchCatKicker)}</p>
              <h3><a class="card-link" href="${escape(merchUrl)}">${escape(trFallback('Warcraft Merchandise', locale, { de: 'Warcraft Merchandise' }))}</a></h3>
              <p>${escape(trFallback('Official Blizzard Gear Store statues, replicas, World of Warcraft: Forever apparel, posters, plushies, board games, and gaming gear.', locale, { de: 'Offizielle Blizzard Gear Store Statuen, Repliken, Kleidung, Poster, Plüschtiere, Brettspiele und Gaming-Gear.' }))}</p>
              <span class="store-hub-cta" aria-hidden="true">${escape(trFallback('Open Merchandise Category →', locale, { de: 'Zu Merchandise →' }))}</span>
            </article>
          </li>
          <li>
            <article class="store-hub-card store-hub-card--digital">
              <p class="store-cat-kicker">${escape(digitalCatKicker)}</p>
              <h3><a class="card-link" href="${escape(digitalUrl)}">${escape(trFallback('Digital Store', locale, { de: 'Digital Store' }))}</a></h3>
              <p>${escape(trFallback('World of Warcraft 60-day game time, Battle.net EUR/USD gift cards, WoW expansions, Warcraft III: Reforged, Diablo, and StarCraft keys.', locale, { de: 'World of Warcraft 60-Tage-Spielzeit, Battle.net Guthabenkarten, Erweiterungen, Warcraft III: Reforged, Diablo & StarCraft.' }))}</p>
              <span class="store-hub-cta" aria-hidden="true">${escape(trFallback('Open Digital Category →', locale, { de: 'Zum Digital Store →' }))}</span>
            </article>
          </li>
        </ul>
      </section>

      <section id="store-catalog" class="store-catalog" aria-label="${escape(trFallback('Complete WoWCosmos Store catalog', locale, { de: 'Gesamter WoWCosmos-Katalog' }))}" data-default-region="${escape(defaultRegion)}">
        <div class="store-layout">
          <aside class="store-sidebar-wrap" aria-label="${escape(trFallback('Store filters', locale, { de: 'Store-Filter' }))}">
            <details class="store-sidebar-disclosure" open>
              <summary class="store-sidebar-toggle">
                <span>${filterIconSvg} ${escape(trFallback('Filters & Categories', locale, { de: 'Filter & Kategorien' }))}</span>
                <span class="store-sidebar-toggle-count" data-store-count-badge>${counts.total}</span>
              </summary>
              <div class="store-sidebar">
                <div class="store-sidebar-head">
                  <h2>${escape(trFallback('Filter Store', locale, { de: 'Filter' }))}</h2>
                  <button type="button" class="store-reset-btn" id="store-reset" hidden>${escape(trFallback('Reset all', locale, { de: 'Zurücksetzen' }))}</button>
                </div>

                <div class="store-filter-block">
                  <label class="store-filter-label" for="store-search">${escape(trFallback('Search everything', locale, { de: 'Alles durchsuchen' }))}</label>
                  <input id="store-search" class="store-search-input" type="search" placeholder="${escape(trFallback('e.g. Arthas, Chronicle, 60 Days, Hoodie...', locale, { de: 'z. B. Arthas, Chronicle, 60 Tage, Audible...' }))}" autocomplete="off">
                </div>

                <fieldset class="store-filter-block store-radio-group">
                  <legend class="store-filter-label">${escape(trFallback('Department', locale, { de: 'Abteilung' }))}</legend>
                  <label class="store-choice">
                    <input type="radio" name="store-dept" value="all" checked>
                    <span>${escape(trFallback('All Store', locale, { de: 'Alles im Store' }))}</span>
                    <small>${counts.total}</small>
                  </label>
                  <label class="store-choice">
                    <input type="radio" name="store-dept" value="library">
                    <span>${escape(trFallback('Books & Library', locale, { de: 'Bücher & Bibliothek' }))}</span>
                    <small>${counts.library}</small>
                  </label>
                  <label class="store-choice">
                    <input type="radio" name="store-dept" value="merchandise">
                    <span>${escape(trFallback('Merchandise', locale, { de: 'Merchandise' }))}</span>
                    <small>${counts.merchandise}</small>
                  </label>
                  <label class="store-choice">
                    <input type="radio" name="store-dept" value="digital">
                    <span>${escape(trFallback('Digital Keys', locale, { de: 'Digital Keys' }))}</span>
                    <small>${counts.digital}</small>
                  </label>
                </fieldset>

                <fieldset class="store-filter-block store-check-group">
                  <legend class="store-filter-label">${escape(trFallback('Shop / Partner', locale, { de: 'Händler / Partner' }))}</legend>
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
                  <label class="store-filter-label" for="store-region">${escape(trFallback('Shopping region', locale, { de: 'Region (Blizzard Gear & Keys)' }))}</label>
                  <select id="store-region" class="store-select">
                    ${Object.values(STORE_REGIONS).map(region => `<option value="${escape(region.code)}"${region.code === defaultRegion ? ' selected' : ''}>${escape(tr(region.label, locale))}</option>`).join('')}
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
                  <p class="store-filter-label">${escape(trFallback('Category Pages', locale, { de: 'Kategorie-Seiten' }))}</p>
                  <a href="${escape(libraryUrl)}">${escape(trFallback('Warcraft Lore Library', locale, { de: 'Warcraft Lore-Bibliothek' }))} →</a>
                  <a href="${escape(merchUrl)}">${escape(trFallback('Warcraft Merchandise', locale, { de: 'Warcraft Merchandise' }))} →</a>
                  <a href="${escape(digitalUrl)}">${escape(trFallback('Digital Store (G2A / Battle.net)', locale, { de: 'Digital Store (G2A / Battle.net)' }))} →</a>
                </div>
              </div>
            </details>
          </aside>

          <div class="store-catalog-main">
            <div class="store-toolbar">
              <div class="store-dept-tabs" role="group" aria-label="${escape(trFallback('Quick department filter', locale, { de: 'Schnellfilter Abteilung' }))}">
                <button type="button" data-dept-tab="all" aria-pressed="true">${escape(trFallback('All', locale, { de: 'Alle' }))} <span>${counts.total}</span></button>
                <button type="button" data-dept-tab="library" aria-pressed="false">${escape(trFallback('Books', locale, { de: 'Bücher' }))} <span>${counts.library}</span></button>
                <button type="button" data-dept-tab="merchandise" aria-pressed="false">${escape(trFallback('Merchandise', locale, { de: 'Merchandise' }))} <span>${counts.merchandise}</span></button>
                <button type="button" data-dept-tab="digital" aria-pressed="false">${escape(trFallback('Digital', locale, { de: 'Digital' }))} <span>${counts.digital}</span></button>
              </div>
              <div class="store-toolbar-right">
                <p id="store-status" class="store-status" role="status">${escape(itemsStatusLabel)}</p>
                <label class="store-sort-wrap" for="store-sort">
                  <span>${escape(trFallback('Sort', locale, { de: 'Sortieren' }))}</span>
                  <select id="store-sort" class="store-select">
                    <option value="featured">${escape(trFallback('Featured (Mix)', locale, { de: 'Empfohlen (Mix)' }))}</option>
                    <option value="title-asc">${escape(trFallback('Title A–Z', locale, { de: 'Titel A–Z' }))}</option>
                    <option value="title-desc">${escape(trFallback('Title Z–A', locale, { de: 'Titel Z–A' }))}</option>
                    <option value="newest">${escape(trFallback('Newest first', locale, { de: 'Neueste zuerst' }))}</option>
                    <option value="department">${escape(trFallback('By Department', locale, { de: 'Nach Kategorie' }))}</option>
                  </select>
                </label>
              </div>
            </div>

            <div class="store-quick-picks" role="group" aria-label="${escape(trFallback('Warcraft Collection Quick-Picks', locale, { de: 'Warcraft-Sammlungen Schnellauswahl' }))}">
              <span class="store-quick-picks-label">${escape(trFallback('Quick-Picks', locale, { de: 'Sammlungen' }))}:</span>
              ${STORE_QUICK_PICKS.map(pick => `<button type="button" class="store-quick-pick" data-quick-pick="${escape(pick.id)}" aria-pressed="${pick.id === 'all' ? 'true' : 'false'}">${escape(trFallback(pick.label, locale, { de: pick.labelDe }))}</button>`).join('')}
            </div>

            <div id="store-active-chips" class="store-active-chips" hidden></div>

            <ul id="store-grid" class="store-grid">
              ${items.map((entry, idx) => renderUnifiedCard(entry, idx, optimizedCovers, locale)).join('')}
            </ul>

            <div id="store-empty" class="store-empty" hidden>
              <h3>${escape(trFallback('No store items match your filters', locale, { de: 'Keine passenden Artikel gefunden' }))}</h3>
              <p>${escape(trFallback('Try broadening your search or clearing one of your active filters.', locale, { de: 'Probiere einen anderen Suchbegriff oder setze die Filter zurück.' }))}</p>
              <button type="button" class="library-button" id="store-empty-reset">${escape(trFallback('Clear all filters', locale, { de: 'Alle Filter zurücksetzen' }))}</button>
            </div>
          </div>
        </div>
      </section>
    </div>`,
  });
}
