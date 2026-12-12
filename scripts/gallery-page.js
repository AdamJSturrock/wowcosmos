import {
  GALLERY_CATEGORIES,
  GALLERY_SOURCES,
  getArtworkGalleryCatalog,
} from '../src/artwork-gallery-data.js';
import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, localizePath, tr } from '../src/i18n.js';
import { galleryPath, tourPath, toursPath } from '../src/library-paths.js';
import { archiveSubmitPath } from '../src/archives-catalog.js';
import { archiveText } from '../src/archives-copy.js';
import { archiveSubmitCopy } from './archive-submit-copy.js';
import { formatTemplate, renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';
import { catalogueSearchText } from '../src/catalogue-filters.js';

export const galleryPageSize = 48;
export const galleryCataloguePath = '/gallery/catalogue.json';
export const galleryPagePath = (page = 1) => page === 1 ? galleryPath : `${galleryPath}page/${page}/`;
export const galleryPagePaths = () => Array.from({
  length: Math.ceil(getArtworkGalleryCatalog().length / galleryPageSize),
}, (_, index) => galleryPagePath(index + 1));

const catalogueLabels = {
  en: ['Loading artworks…', 'The artwork catalogue could not be loaded.', 'Artwork not found.', 'Gallery pages'],
  fr: ['Chargement des œuvres…', 'Impossible de charger le catalogue.', 'Œuvre introuvable.', 'Pages de la galerie'],
  es: ['Cargando obras…', 'No se ha podido cargar el catálogo.', 'Obra no encontrada.', 'Páginas de la galería'],
  de: ['Kunstwerke werden geladen…', 'Der Katalog konnte nicht geladen werden.', 'Kunstwerk nicht gefunden.', 'Galerieseiten'],
  it: ['Caricamento delle opere…', 'Impossibile caricare il catalogo.', 'Opera non trovata.', 'Pagine della galleria'],
};

const featuredArtwork = {
  src: '/src/audio-tours/art/jaina-lord-admiral.webp',
  alt: 'Jaina Proudmoore raises an icy staff amid crashing waves.',
};

const SOURCE_BADGE_LABELS = {
  wowcosmos: 'WoWCosmos Concept Art',
  official: 'Official Blizzard Art',
  atlas: 'WoWCosmos Atlas',
  community: 'Fan & Community Art',
};

const STYLE_LABELS = {
  cgi: 'Cinematic-style',
  painting: 'Master Painting',
  'title-card': 'Title Card',
};

function artworkAlt(item, locale) {
  return tr(item.src === featuredArtwork.src ? featuredArtwork.alt : item.title, locale);
}

function galleryTours(items, locale) {
  return new Map(items.flatMap(item => item.tours)
    .map(tour => [tour.id, { title: tr(tour.title, locale), href: tourPath(tour.id, locale) }]));
}

function renderArtworkCard(item, index, locale, toursById, eager = false) {
  const title = tr(item.title, locale);
  const alt = artworkAlt(item, locale);
  const sourceLabel = tr(SOURCE_BADGE_LABELS[item.sourceType] || item.credit || 'Artwork', locale);
  const styleLabel = archiveText(STYLE_LABELS[item.style] || '', locale);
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
  const imgLoading = eager ? 'eager' : 'lazy';
  const fetchPriorityAttr = eager ? ' fetchpriority="high"' : '';
  const tourPillsHtml = localizedTours.slice(0, 2).map(tour => (
    `<a class="gallery-tour-pill" href="${escape(tour.href)}">${escape(tour.title)} →</a>`
  )).join('');

  const creditHtml = item.sourceUrl
    ? `<a class="gallery-source-link" href="${escape(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escape(item.credit)} <span aria-hidden="true">↗</span></a>`
    : `<span>${escape(item.credit)}</span>`;

  return `<li class="${cardClass}"
    data-gallery-card
    id="artwork-${escape(item.id)}"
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

export function renderGalleryCatalogue(locale = DEFAULT_LOCALE) {
  const items = getArtworkGalleryCatalog();
  const toursById = galleryTours(items, locale);
  const cardsHtml = items.map((item, index) => renderArtworkCard(item, index, locale, toursById)).join('');
  return JSON.stringify({ cardsHtml, tours: [...toursById] });
}

function pagination(page, pageCount, locale, label) {
  if (pageCount < 2) return '';
  const number = new Intl.NumberFormat(locale);
  const pageName = n => archiveText('Page {page}', locale).replace('{page}', number.format(n));
  const link = (n, text, label) => `<a href="${escape(localizePath(galleryPagePath(n), locale))}" aria-label="${escape(label)}"${n === page ? ' aria-current="page"' : ''}>${escape(text)}</a>`;
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1)
    .filter(n => n === 1 || n === pageCount || Math.abs(n - page) <= 2);
  return `<nav class="gallery-pagination" aria-label="${escape(label)}" data-gallery-pagination>
    ${page > 1 ? link(page - 1, '‹', archiveText('Previous page', locale)) : ''}
    ${pages.map((n, index) => (n - pages[index - 1] > 1 ? '<span aria-hidden="true">…</span>' : '')
      + link(n, number.format(n), pageName(n))).join('')}
    ${page < pageCount ? link(page + 1, '›', archiveText('Next page', locale)) : ''}
  </nav>`;
}

export function renderGalleryPage(origin, locale = DEFAULT_LOCALE, page = 1) {
  const items = getArtworkGalleryCatalog();
  const pageCount = Math.ceil(items.length / galleryPageSize);
  if (!Number.isInteger(page) || page < 1 || page > pageCount) throw new RangeError('Invalid Gallery page');
  const start = (page - 1) * galleryPageSize;
  const pageItems = items.slice(start, start + galleryPageSize);
  const path = galleryPagePath(page);
  const rootPath = localizePath(galleryPath, locale);
  const url = new URL(localizePath(path, locale), origin).href;
  const homeUrl = new URL(localizePath('/', locale), origin).href;
  const primaryImage = new URL(pageItems[0].src, origin).href;
  const imageDescription = artworkAlt(pageItems[0], locale);
  const socialImageDescription = tr('World of Warcraft Art Gallery with an illustration of Jaina Proudmoore.', locale);
  const heading = tr('World of Warcraft Art Gallery', locale);
  const homeLabel = tr('Home', locale);
  const galleryLabel = tr('Gallery', locale);
  const number = new Intl.NumberFormat(locale);
  const pageLabel = archiveText('Page {page}', locale).replace('{page}', number.format(page));
  const title = [heading, page > 1 && pageLabel, 'WoWCosmos'].filter(Boolean).join(' · ');
  const pageRange = archiveText('Showing {first}–{last} of {count} results', locale)
    .replace('{first}', number.format(start + 1)).replace('{last}', number.format(start + pageItems.length))
    .replace('{count}', number.format(items.length));
  const [loadingText, loadErrorText, missingText, pagesText] = catalogueLabels[locale] || catalogueLabels.en;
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

  const sourceButtonsHtml = GALLERY_SOURCES.filter(source => countsBySource.get(source.id)).map(source => {
    const count = countsBySource.get(source.id) || 0;
    const pressed = source.id === 'all' ? 'true' : 'false';
    return `<button type="button" class="gallery-chip" data-gallery-source="${escape(source.id)}" aria-pressed="${pressed}">
      <span data-gallery-filter-name>${escape(tr(source.label, locale))}</span>
      <span class="gallery-chip-count">${count}</span>
    </button>`;
  }).join('');

  const categoryButtonsHtml = GALLERY_CATEGORIES.map(category => {
    const count = countsByCategory.get(category.id) || 0;
    const pressed = category.id === 'all' ? 'true' : 'false';
    return `<button type="button" class="gallery-chip" data-gallery-category="${escape(category.id)}" aria-pressed="${pressed}">
      <span data-gallery-filter-name>${escape(archiveText(category.label, locale))}</span>
      <span class="gallery-chip-count">${count}</span>
    </button>`;
  }).join('');

  const toursById = galleryTours(pageItems, locale);
  const cardsHtml = pageItems.map((item, index) => renderArtworkCard(item, index, locale, toursById, index === 0)).join('');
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
        mainEntity: { '@type': 'ItemList', numberOfItems: pageItems.length },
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
          { '@type': 'ListItem', position: 2, name: galleryLabel, item: new URL(rootPath, origin).href },
          ...(page > 1 ? [{ '@type': 'ListItem', position: 3, name: pageLabel, item: url }] : []),
        ],
      },
    ],
  };

  const head = renderEditorialHead({
    origin, path, locale, localized: true, title, description,
    image: { ...pageSocialCard(galleryPath), schemaPath: pageItems[0].src, alt: socialImageDescription },
    keywords: [heading, tr('Concept art', locale), tr('Fan art', locale)],
    schema: schemaData,
  });

  const assets = `
  <link rel="stylesheet" href="/src/gallery.css">
  <script type="module" src="/src/gallery-page.js"></script>`;

  const body = `
  <div class="gallery-page" data-gallery-root data-gallery-catalogue="${escape(localizePath(galleryCataloguePath, locale))}" data-gallery-home="${escape(rootPath)}" data-gallery-page-size="${galleryPageSize}">
    <section class="gallery-hero">
      <nav class="gallery-kicker" aria-label="${escape(tr('Breadcrumb', locale))}">
        <a href="${escape(localizePath('/', locale))}">${escape(homeLabel)}</a>
        <span aria-hidden="true"> / </span>
        ${page === 1 ? `<span aria-current="page">${escape(galleryLabel)}</span>` : `<a href="${escape(rootPath)}">${escape(galleryLabel)}</a>
        <span aria-hidden="true"> / </span><span aria-current="page">${escape(pageLabel)}</span>`}
      </nav>
      <h1>${escape(heading)}</h1>
      <p class="gallery-lead">${escape(description)}</p>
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
        <p class="gallery-count" data-gallery-count data-count-format="${escape(formatTemplate('gallery.count', '{shown} of {total} artworks', undefined, locale))}" aria-live="polite">${escape(pageRange)}</p>
      </div>
      <details class="gallery-filter-options">
        <summary>${escape(archiveText('Filters', locale))}<span data-gallery-filter-summary></span></summary>
        <div class="gallery-filter-group" role="group" aria-label="${escape(tr('Filter by artwork source', locale))}">
          <span class="gallery-filter-label">${escape(tr('Source', locale))}</span>
          ${sourceButtonsHtml}
        </div>
        <div class="gallery-filter-group" role="group" aria-label="${escape(tr('Filter by artwork type', locale))}">
          <span class="gallery-filter-label">${escape(tr('Category', locale))}</span>
          ${categoryButtonsHtml}
        </div>
      </details>
      <button type="button" class="gallery-reset-btn" data-gallery-clear hidden>${escape(archiveText('Clear filters', locale))}</button>
      <div class="gallery-load">
        <p role="status" data-gallery-load-status
          data-loading="${escape(loadingText)}" data-error="${escape(loadErrorText)}" data-missing="${escape(missingText)}"></p>
        <button type="button" class="gallery-reset-btn" data-gallery-retry hidden>${escape(tr('Try again', locale))}</button>
      </div>
    </section>

    <ul class="gallery-grid" data-gallery-grid>
      ${cardsHtml}
    </ul>
    ${pagination(page, pageCount, locale, pagesText)}
    <button type="button" class="gallery-reset-btn gallery-more" data-gallery-more hidden>${escape(tr('Show more results', locale))}</button>

    <div class="gallery-empty" data-gallery-empty hidden>
      <h2>${escape(tr('No matching artwork found', locale))}</h2>
      <p data-gallery-empty-copy data-community="${escape(tr('No community artworks yet.', locale))}">${escape(tr('Try clearing your search query or switching source and category filters.', locale))}</p>
      <button type="button" class="gallery-reset-btn" data-gallery-reset>${escape(tr('Show all artwork', locale))}</button>
    </div>

    <aside class="gallery-attribution-note">
      <h2>${escape(tr('Credits & Artwork Provenance', locale))}</h2>
      <p>${escape(tr('Official World of Warcraft artwork, screenshots and logos are © Blizzard Entertainment and their respective artists. WoWCosmos concept art and atlas illustrations are fan-made for the interactive atlas and audio tours.', locale))}</p>
      <div class="gallery-community-links">
        <a href="${escape(localizedToursPath)}">${escape(tr('Browse Audio Tours', locale))} <span aria-hidden="true">→</span></a>
        <a href="${escape(localizePath('/archives/collections/community/', locale))}">${escape(communityCopy.collection)} <span aria-hidden="true">→</span></a>
        <a href="${escape(localizePath(archiveSubmitPath, locale))}">${escape(communityCopy.title)} <span aria-hidden="true">→</span></a>
      </div>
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
      <div class="gallery-lightbox-share">
        <button type="button" class="gallery-lightbox-nav" data-lightbox-copy>${escape(archiveText('Copy artwork link', locale))}</button>
        <span data-lightbox-copied role="status" hidden>${escape(archiveText('Link copied', locale))}</span>
        <input type="text" readonly data-lightbox-link aria-label="${escape(archiveText('Artwork link', locale))}" hidden>
      </div>
      <div class="gallery-lightbox-tours" data-lightbox-tours data-label="${escape(tr('Featured tours', locale))}" hidden></div>
    </div>
  </dialog>`;

  return renderCataloguePage({
    page: 'Gallery',
    basePath: path,
    locale,
    head,
    assets,
    body,
  });
}
