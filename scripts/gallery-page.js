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

const featuredArtwork = {
  src: '/src/audio-tours/art/jaina-lord-admiral.webp',
  alt: 'Jaina Proudmoore raises an icy staff amid crashing waves.',
};

export const gallerySocialCard = {
  path: '/social/gallery.png',
  kicker: 'World of Warcraft',
  title: 'Art Gallery',
  subtitle: 'Concept art, portraits & scenes from Azeroth',
  backdrop: featuredArtwork.src.slice(1),
};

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

function renderArtworkCard(item, index, locale, toursById) {
  const title = tr(item.title, locale);
  const alt = item.src === featuredArtwork.src ? tr(featuredArtwork.alt, locale) : title;
  const sourceLabel = tr(SOURCE_BADGE_LABELS[item.sourceType] || item.credit || 'Artwork', locale);
  const styleLabel = tr(STYLE_LABELS[item.style] || '', locale);
  const localizedTours = item.tours.map(tour => toursById.get(tour.id));
  const searchText = catalogueSearchText([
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
  const searchTokens = [...new Set(searchText.split(/\s+/))].join(' ');

  // Apply content-visibility: auto strictly below the initial fold (cards 13+)
  const cardClass = index >= 12 ? 'gallery-card gallery-card-deferred' : 'gallery-card';
  const imgLoading = index === 0 ? 'eager' : 'lazy';
  const fetchPriorityAttr = index === 0 ? ' fetchpriority="high"' : '';
  const tourPillsHtml = localizedTours.slice(0, 2).map(tour => (
    `<a class="gallery-tour-pill" href="${escape(tour.href)}">${escape(tour.title)} →</a>`
  )).join('');

  const creditHtml = item.sourceUrl
    ? `<a class="gallery-source-link" href="${escape(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escape(item.credit)} <span aria-hidden="true">↗</span></a>`
    : `<span>${escape(item.credit)}</span>`;

  return `<li class="${cardClass}"
    data-gallery-card
    data-source="${escape(item.sourceType)}"
    data-category="${escape(item.category)}"
    data-style="${escape(item.style)}"
    data-tours="${escape(item.tours.map(tour => tour.id).join(' '))}"
    data-search="${escape(searchTokens)}">
    <button type="button" class="gallery-card-trigger" data-gallery-open aria-haspopup="dialog" aria-label="${escape([sourceLabel, styleLabel, title].filter(Boolean).join(' · '))}">
      <img class="gallery-card-img" src="${escape(item.src)}" alt="${escape(alt)}" width="640" height="400" loading="${imgLoading}"${fetchPriorityAttr} decoding="async">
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
  const image = new URL(gallerySocialCard.path, origin).href;
  const primaryImage = new URL(featuredArtwork.src, origin).href;
  const imageDescription = tr(featuredArtwork.alt, locale);
  const socialImageDescription = tr('World of Warcraft Art Gallery with an illustration of Jaina Proudmoore.', locale);
  const heading = tr('World of Warcraft Art Gallery', locale);
  const homeLabel = tr('Home', locale);
  const galleryLabel = tr('Gallery', locale);
  const title = `${heading} · WoWCosmos`;
  const description = tr(
    'Explore World of Warcraft concept art, character portraits, raid bosses and scenes from Azeroth, with official Blizzard artwork and WoWCosmos fan art.',
    locale,
  );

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

  const toursById = new Map(items.flatMap(item => item.tours).map(tour => [tour.id, tour]));
  for (const [id, tour] of toursById) {
    toursById.set(id, { title: tr(tour.title, locale), href: tourPath(id, locale) });
  }
  const cardsHtml = items.map((item, idx) => renderArtworkCard(item, idx, locale, toursById)).join('\n');
  const localizedToursPath = localizePath(toursPath, locale);
  const communityCopy = archiveSubmitCopy(locale);

  const schemaData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ImageGallery',
        '@id': `${url}#webpage`,
        name: heading,
        url,
        description,
        inLanguage: locale,
        isPartOf: { '@type': 'WebSite', name: 'WoWCosmos', url: homeUrl },
        primaryImageOfPage: { '@id': `${url}#primary-image` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: { '@type': 'ItemList', numberOfItems: items.length },
      },
      {
        '@type': 'ImageObject',
        '@id': `${url}#primary-image`,
        contentUrl: primaryImage,
        caption: imageDescription,
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: homeLabel, item: homeUrl },
          { '@type': 'ListItem', position: 2, name: galleryLabel, item: url },
        ],
      },
    ],
  };

  const head = `
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="robots" content="max-image-preview:large">
  <link rel="canonical" href="${escape(url)}">
${alternateLinksHtml(galleryPath, origin).join('\n')}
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
  <meta property="og:image:alt" content="${escape(socialImageDescription)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${escape(image)}">
  <meta name="twitter:image:alt" content="${escape(socialImageDescription)}">
  <script type="application/ld+json">${JSON.stringify(schemaData).replaceAll('<', '\\u003c')}</script>`;

  const assets = `
  <link rel="stylesheet" href="/src/gallery.css">
  <script type="module" src="/src/gallery-page.js"></script>`;

  const body = `
  <div class="gallery-page">
    <section class="gallery-hero">
      <nav class="gallery-kicker" aria-label="${escape(tr('Breadcrumb', locale))}">
        <a href="${escape(localizePath('/', locale))}">${escape(homeLabel)}</a>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">${escape(galleryLabel)}</span>
      </nav>
      <h1>${escape(heading)}</h1>
      <p class="gallery-lead">${escape(description)}</p>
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
      <p>${escape(tr('Official World of Warcraft artwork, screenshots and logos are © Blizzard Entertainment and their respective artists. WoWCosmos concept art and atlas illustrations are fan-made for the interactive atlas and audio tours.', locale))}</p>
    </aside>
  </div>

  <script type="application/json" id="gallery-tours-data">${JSON.stringify([...toursById]).replaceAll('<', '\\u003c')}</script>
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
