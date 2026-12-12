import {
  GALLERY_CATEGORIES,
  GALLERY_SOURCES,
  getArtworkGalleryCatalog,
} from '../src/artwork-gallery-data.js';
import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import { galleryPath, tourPath, toursPath } from '../src/library-paths.js';
import { archiveSubmitPath } from '../src/archives-catalog.js';
import { archiveSubmitCopy } from './archive-submit-copy.js';
import { formatTemplate, renderCataloguePage } from './catalogue-page.js';
import { catalogueSearchText } from '../src/catalogue-filters.js';

const SOURCE_BADGE_LABELS = {
  wowcosmos: 'WoWCosmos Concept Art',
  official: 'Official Blizzard Art',
  atlas: 'WoWCosmos Atlas',
  community: 'Fan & Community Art',
};

const STYLE_LABELS = {
  cgi: 'CGI Cinematic',
  painting: 'Master Painting',
  'title-card': 'Title Card',
};

function renderArtworkCard(item, index, locale) {
  const title = tr(item.title, locale);
  const sourceLabel = tr(SOURCE_BADGE_LABELS[item.sourceType] || item.credit || 'Artwork', locale);
  const styleLabel = tr(STYLE_LABELS[item.style] || '', locale);
  const localizedTours = item.tours.map(tour => ({
    id: tour.id,
    title: tr(tour.title, locale),
    href: localizePath(tourPath(tour.id, locale), locale),
  }));
  const searchTokens = catalogueSearchText([
    title,
    item.title,
    item.credit,
    sourceLabel,
    styleLabel,
    item.category,
    item.sourceType,
    ...item.tags,
    ...item.tours.map(t => t.title),
    ...localizedTours.map(t => t.title),
    ...item.tags.map(tag => tr(tag, locale)),
  ].join(' '));

  // Apply content-visibility: auto strictly below the initial fold (cards 13+)
  const cardClass = index >= 12 ? 'gallery-card gallery-card-deferred' : 'gallery-card';
  const imgLoading = index < 8 ? 'eager' : 'lazy';
  const fetchPriorityAttr = index === 0 ? ' fetchpriority="high"' : '';
  const tourPillsHtml = localizedTours.slice(0, 2).map(tour => (
    `<a class="gallery-tour-pill" href="${escape(tour.href)}">${escape(tour.title)} →</a>`
  )).join('');

  const creditHtml = item.sourceUrl
    ? `<a class="gallery-source-link" href="${escape(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escape(item.credit)} ↗</a>`
    : `<span>${escape(item.credit)}</span>`;

  return `<li class="${cardClass}"
    data-gallery-card
    data-id="${escape(item.id)}"
    data-src="${escape(item.src)}"
    data-title="${escape(title)}"
    data-source="${escape(item.sourceType)}"
    data-source-label="${escape(sourceLabel)}"
    data-credit="${escape(item.credit)}"
    data-source-url="${escape(item.sourceUrl || '')}"
    data-category="${escape(item.category)}"
    data-style="${escape(item.style)}"
    data-tours="${escape(JSON.stringify(localizedTours))}"
    data-search="${escape(searchTokens)}">
    <button type="button" class="gallery-card-trigger" data-gallery-open aria-haspopup="dialog" aria-label="${escape([sourceLabel, styleLabel, title].filter(Boolean).join(' · '))}">
      <img class="gallery-card-img" src="${escape(item.src)}" alt="" width="640" height="400" loading="${imgLoading}"${fetchPriorityAttr} decoding="async">
      <span class="gallery-card-badges">
        <span class="gallery-badge" data-source="${escape(item.sourceType)}">${escape(sourceLabel)}</span>
        ${styleLabel ? `<span class="gallery-badge gallery-style-pill">${escape(styleLabel)}</span>` : ''}
      </span>
    </button>
    <div class="gallery-card-body">
      <h2 class="gallery-card-title">${escape(title)}</h2>
      <div class="gallery-card-credit-row">
        ${creditHtml}
        ${localizedTours.length > 2 ? `<span>${escape(formatTemplate('gallery.moreTours', '+{count} tours', { count: localizedTours.length - 2 }, locale))}</span>` : ''}
      </div>
      ${tourPillsHtml ? `<div class="gallery-card-tours">${tourPillsHtml}</div>` : ''}
    </div>
  </li>`;
}

export function renderGalleryPage(origin, locale = DEFAULT_LOCALE) {
  const items = getArtworkGalleryCatalog();
  const url = new URL(localizePath(galleryPath, locale), origin).href;
  const homeUrl = new URL(localizePath('/', locale), origin).href;
  const image = new URL('/social/home.png', origin).href;
  const title = formatTemplate('gallery.title', 'Warcraft Concept Art & Atlas Gallery · WoWCosmos', undefined, locale);
  const description = formatTemplate(
    'gallery.description',
    'Browse, filter, and search all official Blizzard Entertainment artwork, WoWCosmos CGI cinematic concept art, master paintings, and credited community artwork featured across our Azeroth Audio Tours.',
    undefined,
    locale,
  );
  const keywords = 'World of Warcraft concept art, Warcraft artwork gallery, Blizzard Entertainment official art, WoWCosmos concept art, Azeroth art gallery, Warcraft character portraits';

  const countsBySource = new Map();
  const countsByCategory = new Map();
  for (const s of GALLERY_SOURCES) countsBySource.set(s.id, 0);
  for (const c of GALLERY_CATEGORIES) countsByCategory.set(c.id, 0);
  for (const item of items) {
    countsBySource.set('all', (countsBySource.get('all') || 0) + 1);
    countsBySource.set(item.sourceType, (countsBySource.get(item.sourceType) || 0) + 1);
    countsByCategory.set('all', (countsByCategory.get('all') || 0) + 1);
    countsByCategory.set(item.category, (countsByCategory.get(item.category) || 0) + 1);
    if (item.style === 'cgi' || item.style === 'painting') {
      countsByCategory.set(item.style, (countsByCategory.get(item.style) || 0) + 1);
    }
  }

  const sourceButtonsHtml = GALLERY_SOURCES.map(source => {
    const count = countsBySource.get(source.id) || 0;
    const pressed = source.id === 'all' ? 'true' : 'false';
    return `<button type="button" class="gallery-chip" data-gallery-source="${escape(source.id)}" aria-pressed="${pressed}">
      ${escape(tr(source.label, locale))}
      <span class="gallery-chip-count">${count}</span>
    </button>`;
  }).join('');

  const categoryButtonsHtml = GALLERY_CATEGORIES.map(category => {
    const count = countsByCategory.get(category.id) || 0;
    const pressed = category.id === 'all' ? 'true' : 'false';
    return `<button type="button" class="gallery-chip" data-gallery-category="${escape(category.id)}" aria-pressed="${pressed}">
      ${escape(tr(category.label, locale))}
      <span class="gallery-chip-count">${count}</span>
    </button>`;
  }).join('');

  const cardsHtml = items.map((item, idx) => renderArtworkCard(item, idx, locale)).join('\n');
  const localizedToursPath = localizePath(toursPath, locale);
  const communityCopy = archiveSubmitCopy(locale);

  const schemaData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        name: title,
        url,
        description,
        inLanguage: locale,
        isPartOf: { '@type': 'WebSite', name: 'WoWCosmos', url: homeUrl },
      },
      {
        '@type': 'ImageGallery',
        '@id': `${url}#gallery`,
        name: title,
        url,
        numberOfItems: items.length,
      },
    ],
  };

  const head = `
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="keywords" content="${escape(keywords)}">
  <link rel="canonical" href="${escape(url)}">
${alternateLinksHtml(galleryPath, origin).join('\n')}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
${ogLocaleMetaHtml(locale).join('\n')}
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(url)}">
  <meta property="og:image" content="${escape(image)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${escape(image)}">
  <script type="application/ld+json">${JSON.stringify(schemaData).replaceAll('<', '\\u003c')}</script>`;

  const assets = `
  <link rel="stylesheet" href="/src/gallery.css">
  <script type="module" src="/src/gallery-page.js"></script>`;

  const body = `
  <div class="gallery-page">
    <section class="gallery-hero">
      <p class="gallery-kicker">${escape(tr('Azeroth Concept Art & Attribution Archive', locale))}</p>
      <h1>${escape(tr('Warcraft Artwork Gallery', locale))}</h1>
      <p class="gallery-lead">${escape(tr('Explore every piece of concept art, character keyframe, zone painting, and raid artwork featured across WoWCosmos and our guided Audio Tours. Filter by source to distinguish Official Blizzard Entertainment artwork from WoWCosmos-generated concept art and credited community pieces—with direct links back to original sources and linked Audio Tours.', locale))}</p>
      <div class="gallery-stats">
        <span class="gallery-stat-pill"><strong>${items.length}</strong> ${escape(tr('Total Artworks', locale))}</span>
        <span class="gallery-stat-pill"><strong>${countsBySource.get('official') || 0}</strong> ${escape(tr('Official Blizzard Art', locale))}</span>
        <span class="gallery-stat-pill"><strong>${countsBySource.get('wowcosmos') || 0}</strong> ${escape(tr('WoWCosmos Concept Art', locale))}</span>
        <a class="gallery-tour-pill" href="${escape(localizedToursPath)}">${escape(tr('Browse Audio Tours', locale))} →</a>
      </div>
      <div class="gallery-community-links">
        <a href="${escape(localizePath('/archives/collections/community/', locale))}">${escape(communityCopy.collection)} <span aria-hidden="true">→</span></a>
        <a href="${escape(localizePath(archiveSubmitPath, locale))}">${escape(communityCopy.title)} <span aria-hidden="true">→</span></a>
      </div>
    </section>

    <section class="gallery-controls" aria-label="${escape(tr('Filter and search artwork', locale))}">
      <div class="gallery-search-row">
        <div class="gallery-search-wrap">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="9" cy="9" r="6"/>
            <path d="m14 14 4 4" stroke-linecap="round"/>
          </svg>
          <input type="search" class="gallery-search-input" data-gallery-search aria-label="${escape(tr('Search artwork by character, zone, tour, or artist', locale))}" placeholder="${escape(tr('Search characters, zones, tours, or credits (e.g. Arthas, Jaina, Blizzard, CGI)…', locale))}">
        </div>
        <p class="gallery-count" data-gallery-count data-count-format="${escape(formatTemplate('gallery.count', '{shown} of {total} artworks', { total: items.length }, locale))}" aria-live="polite">${escape(formatTemplate('gallery.count', '{shown} of {total} artworks', { shown: items.length, total: items.length }, locale))}</p>
      </div>
      <div class="gallery-filter-group" role="group" aria-label="${escape(tr('Filter by artwork source', locale))}">
        <span class="gallery-filter-label">${escape(tr('Source', locale))}</span>
        ${sourceButtonsHtml}
      </div>
      <div class="gallery-filter-group" role="group" aria-label="${escape(tr('Filter by artwork type', locale))}">
        <span class="gallery-filter-label">${escape(tr('Category', locale))}</span>
        ${categoryButtonsHtml}
      </div>
    </section>

    <ul class="gallery-grid" data-gallery-grid>
      ${cardsHtml}
    </ul>

    <div class="gallery-empty" data-gallery-empty hidden>
      <h2>${escape(tr('No matching artwork found', locale))}</h2>
      <p data-gallery-empty-copy data-community="${escape(tr('No community artworks yet.', locale))}">${escape(tr('Try clearing your search query or switching source and category filters.', locale))}</p>
      <button type="button" class="gallery-reset-btn" data-gallery-reset>${escape(tr('Show all artwork', locale))}</button>
    </div>

    <aside class="gallery-attribution-note">
      <h2>${escape(tr('Credits & Artwork Provenance', locale))}</h2>
      <p>${escape(tr('Official World of Warcraft concept art, character illustrations, screenshots, and logos are © Blizzard Entertainment and their respective artists—every official piece links out to Blizzard Entertainment or Warcraft Wiki archive sources. Artworks labeled “WoWCosmos Concept Art”, “WoWCosmos Original Art”, or “WoWCosmos Atlas” are fan-made illustrations created specifically to accompany our Audio Tours and interactive Atlas and are never represented as official Blizzard artwork.', locale))}</p>
    </aside>
  </div>

  <dialog id="gallery-lightbox" class="gallery-lightbox" closedby="any" aria-labelledby="gallery-lightbox-title">
    <div class="gallery-lightbox-head">
      <h2 id="gallery-lightbox-title" class="gallery-lightbox-title" aria-live="polite"></h2>
      <form method="dialog" class="gallery-lightbox-close-form">
        <button type="button" class="gallery-lightbox-nav" data-lightbox-prev aria-label="${escape(tr('Previous artwork', locale))}">‹</button>
        <button type="button" class="gallery-lightbox-nav" data-lightbox-next aria-label="${escape(tr('Next artwork', locale))}">›</button>
        <button type="submit" class="gallery-lightbox-close" value="close" autofocus aria-label="${escape(tr('Close artwork viewer', locale))}">×</button>
      </form>
    </div>
    <div class="gallery-lightbox-media">
      <img class="gallery-lightbox-img" data-lightbox-img alt="" decoding="async">
      <div data-lightbox-error hidden>
        <p role="status">${escape(tr('Artwork failed to load.', locale))}</p>
        <button type="button" class="gallery-lightbox-nav" data-lightbox-retry>${escape(tr('Try again', locale))}</button>
      </div>
    </div>
    <div class="gallery-lightbox-foot">
      <div class="gallery-lightbox-credit-block">
        <span class="gallery-badge" data-lightbox-badge></span>
        <span data-lightbox-credit></span>
        <a class="gallery-source-link" data-lightbox-source-link target="_blank" rel="noopener noreferrer" hidden>${escape(tr('Original source', locale))} ↗</a>
      </div>
      <div class="gallery-lightbox-tours" data-lightbox-tours data-label="${escape(tr('Featured tours', locale))}" hidden></div>
    </div>
  </dialog>`;

  return renderCataloguePage({
    page: 'Gallery',
    basePath: galleryPath,
    locale,
    head,
    assets,
    body,
  });
}
