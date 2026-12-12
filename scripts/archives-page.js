import {
  archiveCollections, archiveCollectionPath, archiveDestinationPath, archiveExhibits, archiveExhibitPath,
  archivesPath, archiveWorkById, archiveWorkPath, archiveWorks, archiveWorksForCollection,
} from '../src/archives-catalog.js';
import { compareMachinima, machinimaSortLabels } from '../src/archives-machinima-order.js';
import { archiveWorkThumbnail } from '../src/archive-work-thumbnail.js';
import { bookPath } from '../src/library-paths.js';
import { booksById } from './library-catalog.js';
import { renderBookThumbnail } from './library-cover-sources.js';
import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import { archiveKindIcon, archiveText, kindLabel, originLabel } from '../src/archives-copy.js';
import { renderCataloguePage } from './catalogue-page.js';

const archiveArt = '/src/store-library-banner.webp';
const archiveSocialArt = '/brand/social/library-archive.jpg';
const archiveMobileArt = '/src/archives-library-800.webp';

const imageDimensions = {
  [archiveArt]: [1600, 900],
  [archiveSocialArt]: [1600, 837],
  '/src/audio-tours/art/black-temple.webp': [1280, 857],
  '/src/audio-tours/art/alleria-windrunner.webp': [645, 760],
  '/src/adventure-pandaria.webp': [2048, 1366],
  '/src/audio-tours/art/emperor-shaohao.webp': [440, 300],
  '/src/audio-tours/art/suramar.webp': [760, 428],
  '/src/audio-tours/art/stormwind-city.webp': [585, 760],
  '/src/home-tour-illidan.webp': [1280, 720],
  '/src/audio-tours/art/raid-black-temple-illidan.webp': [1280, 785],
  '/src/audio-tours/art/sylvanas-silvermoon-stand.webp': [1360, 759],
};

const openingWorks = [
  'harbingers-illidan', 'the-burdens-of-shaohao', 'black-temple-raid-tour',
  'three-sisters', 'black-temple-2020', 'li-lis-travel-journal',
];

const readingByWork = {
  'black-temple-2020': ['illidan'],
  'naxxramas-2017': ['arthas-rise-of-the-lich-king'],
  'three-sisters': ['sylvanas'],
  reunion: ['jaina-proudmoore-tides-of-war'],
  'tides-of-war-machinima': ['jaina-proudmoore-tides-of-war'],
  'li-lis-travel-journal': ['pearl-of-pandaria'],
  'the-burdens-of-shaohao': ['exploring-azeroth-pandaria'],
  'warcraft-iii-campaign-history': ['arthas-rise-of-the-lich-king'],
};

const archiveCrumb = locale => ({
  title: archiveText('Azeroth Archives', locale), href: localizePath(archivesPath, locale),
});

const actionDetails = {
  watch: ['Watch at source', 'play'],
  read: ['Read at source', 'scroll'],
  listen: ['Listen at source', 'headphones'],
  visit: ['Visit', 'compass-needle'],
  find: ['Find a copy', 'search'],
  details: ['View details', 'external'],
};

const placeLabels = {
  depicted: 'Appears in this work',
  discussed: 'Discussed in this work',
  referenced: 'Referenced in this work',
  contextual: 'Related location',
};

function artPath(path) {
  if (typeof path !== 'string') return '';
  return /^\/(?:src|brand|social)\/[a-z0-9/_.-]+$/i.test(path)
    || /^https:\/\/i\.ytimg\.com\/vi\/[A-Za-z0-9_-]{11}\/hqdefault\.jpg$/.test(path) ? path : '';
}

function linkUrl(url, locale) {
  if (typeof url !== 'string') return '';
  if (/^\/(?![/\\])[^\s\\]*$/.test(url)) return localizePath(url, locale);
  try {
    const destination = new URL(url);
    return destination.protocol === 'https:' && !destination.username && !destination.password ? destination.href : '';
  } catch {
    return '';
  }
}

function art(image, { eager = false, className = 'archive-art', responsive = false } = {}) {
  const path = artPath(image);
  if (!path) return '';
  const size = imageDimensions[path] || (path.startsWith('https:') ? [480, 360] : undefined);
  const referrer = path.startsWith('https:') ? ' referrerpolicy="no-referrer"' : '';
  const dimensions = size ? ` width="${size[0]}" height="${size[1]}"` : '';
  const sources = responsive ? ` srcset="${archiveMobileArt} 800w, ${path} 1600w" sizes="(max-width: 700px) 100vw, 72vw"` : '';
  return `<img class="${className}" src="${escape(path)}"${sources}${dimensions} alt=""${referrer} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

function archiveHead(origin, locale, path, title, summary, image, linkedData, imageAlt) {
  const url = new URL(localizePath(path, locale), origin).href;
  const fullTitle = `${title} · WoWCosmos`;
  const imagePath = artPath(image) || archiveSocialArt;
  const shareImage = new URL(imagePath, origin).href;
  const size = imageDimensions[imagePath] || (imagePath.startsWith('https:') ? [480, 360] : undefined);
  const shareAlt = imageAlt || (imagePath === archiveSocialArt
    ? archiveText('An illuminated library with floating books and a glowing armillary sphere', locale)
    : title);
  return `<title>${escape(fullTitle)}</title>
    <meta name="description" content="${escape(summary)}">
    <link rel="canonical" href="${escape(url)}">
    ${alternateLinksHtml(path, origin).join('\n    ')}
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="WoWCosmos">
    ${ogLocaleMetaHtml(locale).join('\n    ')}
    <meta property="og:title" content="${escape(fullTitle)}">
    <meta property="og:description" content="${escape(summary)}">
    <meta property="og:url" content="${escape(url)}">
    <meta property="og:image" content="${escape(shareImage)}">
    ${size ? `<meta property="og:image:width" content="${size[0]}"><meta property="og:image:height" content="${size[1]}">` : ''}
    <meta property="og:image:alt" content="${escape(shareAlt)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:image" content="${escape(shareImage)}">
    <meta name="twitter:image:alt" content="${escape(shareAlt)}">
    <script type="application/ld+json">${JSON.stringify(linkedData).replaceAll('<', '\\u003c')}</script>`;
}

function archiveSchema({ origin, locale, path, title, summary, image, items, crumbs, media }) {
  const url = new URL(localizePath(path, locale), origin).href;
  const list = items?.length ? {
    '@type': 'ItemList',
    itemListElement: items.map(({ title, href }, index) => ({
      '@type': 'ListItem', position: index + 1, name: title, url: new URL(href, origin).href,
    })),
  } : undefined;
  const breadcrumb = crumbs?.length ? {
    '@type': 'BreadcrumbList',
    '@id': url + '#breadcrumbs',
    itemListElement: [archiveCrumb(locale), ...crumbs].map(({ title, href }, index) => ({
      '@type': 'ListItem', position: index + 1, name: title,
      item: href ? new URL(href, origin).href : url,
    })),
  } : undefined;
  const page = {
    '@type': list ? 'CollectionPage' : 'WebPage',
    '@id': url, url, name: title, description: summary, inLanguage: locale,
    image: new URL(artPath(image) || archiveSocialArt, origin).href,
    ...(breadcrumb && { breadcrumb: { '@id': breadcrumb['@id'] } }),
    ...((media || list) && { mainEntity: media || list }),
  };
  return { '@context': 'https://schema.org', '@graph': [page, ...(breadcrumb ? [breadcrumb] : [])] };
}

function renderPage({ body, landing = false, imageAlt, ...data }) {
  const { origin, locale, path, title, summary, image } = data;
  return renderCataloguePage({
    page: 'Archives', basePath: path, locale,
    head: archiveHead(origin, locale, path, title, summary, image, archiveSchema(data), imageAlt),
    assets: '<link rel="stylesheet" href="/src/archives.css"><script type="module" src="/src/archives-page.js"></script>',
    body: `<div class="archive-page${landing ? ' archive-landing' : ''}">${body}</div>`,
  });
}

function breadcrumbs(items, locale) {
  return `<nav class="archive-breadcrumbs" aria-label="${escape(archiveText('Breadcrumb', locale))}">
    <ol>${[archiveCrumb(locale), ...items].map(({ title, href }) => `<li>${href
        ? `<a href="${escape(href)}">${escape(title)}</a>`
        : `<span aria-current="page">${escape(title)}</span>`}</li>`).join('')}
    </ol>
  </nav>`;
}

function action(href, label, { icon = '', primary = false } = {}) {
  if (!href) return '';
  return `<a class="archive-button${primary ? ' archive-button-primary' : ''}" href="${escape(href)}">${icon ? brandIcon(icon) : ''}${escape(label)}${href.startsWith('https:') ? brandIcon('external', { size: 14 }) : ''}</a>`;
}

function hero({ title, summary, image, locale, actions = '', breadcrumb = '', compact = false }) {
  return `<header class="archive-hero${compact ? ' archive-hero-inner' : ''}${image ? ' archive-hero-illustrated' : ''}">
    ${art(image, { eager: true })}
    <div class="archive-shell archive-hero-content">
      ${breadcrumb}
      <h1>${escape(title)}</h1>
      <p>${escape(summary)}</p>
      ${actions ? `<div class="archive-actions">${actions}</div>` : ''}
    </div>
  </header>`;
}

function exhibitCard(exhibit, locale) {
  return `<li><a class="archive-exhibit-card" data-exhibit="${escape(exhibit.id)}" href="${escape(archiveExhibitPath(exhibit.id, locale))}">
    ${art(exhibit.image)}
    <div class="archive-exhibit-copy">
      <h3>${escape(tr(exhibit.title, locale))}</h3>
      <p>${escape(tr(exhibit.description, locale))}</p>
      <span class="archive-arrow" aria-hidden="true">↗</span>
    </div>
  </a></li>`;
}

function collectionCard(collection, count, locale) {
  return `<li><a class="archive-collection-card" data-collection="${escape(collection.id)}" href="${escape(archiveCollectionPath(collection.id, locale))}">
    <span class="archive-collection-visual">
      ${art(collection.image)}
      <span class="archive-collection-icon">${brandIcon(archiveKindIcon(collection.kinds[0]), { size: 22 })}</span>
    </span>
    <div class="archive-collection-copy">
      <p class="archive-card-meta">${escape(archiveText('{count} works', locale).replace('{count}', new Intl.NumberFormat(locale).format(count)))}</p>
      <h3>${escape(archiveText(collection.title, locale))}</h3>
      <p class="archive-collection-summary">${escape(archiveText(collection.description, locale))}</p>
      <span class="archive-arrow" aria-hidden="true">↗</span>
    </div>
  </a></li>`;
}

function workLinks(works, locale) {
  return works.map(work => ({ title: tr(work.title, locale), href: archiveDestinationPath(work, locale) }));
}

function archiveItemAttributes(work, locale) {
  const { title, kind, origin, series, credit, year, description, places = [] } = work;
  const displayTitle = tr(title, locale);
  const index = [
    displayTitle, kindLabel(kind, locale), origin && originLabel(origin, locale), series, credit, year,
    tr(description, locale), ...places.map(place => place.label || place.id.replaceAll('-', ' ')),
  ].filter(Boolean).join(' ');
  const data = { kind, origin, search: index, title: displayTitle, creator: credit, published: work.published, views: work.viewCount };
  return ' data-archive-item' + Object.entries(data)
    .filter(([, value]) => value != null)
    .map(([key, value]) => ` data-${key}="${escape(value)}"`)
    .join('');
}

function workCard(work, locale, filter = false) {
  const { kind, origin, credit, year } = work;
  const title = tr(work.title, locale);
  const summary = tr(work.description, locale);
  const displayKind = kindLabel(kind, locale);
  const displayOrigin = origin ? originLabel(origin, locale) : '';
  const image = art(archiveWorkThumbnail(work), { className: 'archive-work-thumb' });
  const kindAndOrigin = [displayKind, displayOrigin === displayKind ? '' : displayOrigin].filter(Boolean);
  return `<li${filter ? archiveItemAttributes(work, locale) : ''}>
    <a class="archive-work-card" data-format="${escape(kind)}" href="${escape(archiveDestinationPath(work, locale))}">
      ${image || `<span class="archive-work-icon">${brandIcon(archiveKindIcon(kind), { size: 20 })}</span>`}
      <span class="archive-work-caption">
        <span class="archive-work-kind">${kindAndOrigin.map(escape).join(' · ')}</span>
        <span class="archive-work-title">${escape(title)}</span>
        <span class="archive-work-summary">${escape(summary)}</span>
        ${year || credit ? `<span class="archive-work-credit">${[credit, year].filter(Boolean).map(escape).join(' · ')}</span>` : ''}
      </span>
      <span class="archive-arrow" aria-hidden="true">↗</span>
    </a>
  </li>`;
}

function selectFilter(id, title, defaultOption, options, locale) {
  if (options.length < 2) return '';
  return `<label for="archive-${id}">${escape(archiveText(title, locale))}
    <select id="archive-${id}" name="${id}">
      ${defaultOption ? `<option value="">${escape(archiveText(defaultOption, locale))}</option>` : ''}
      ${options.map(([value, label]) => `<option value="${escape(value)}">${escape(label)}</option>`).join('')}
    </select>
  </label>`;
}

function catalogue(works, locale, { title = '', machinima = false } = {}) {
  if (!works.length) return '';
  const collator = new Intl.Collator(locale);
  function options(key, label) {
    return [...new Set(works.map(work => work[key]).filter(Boolean))]
      .map(value => [value, label(value, locale)]).sort((first, second) => collator.compare(first[1], second[1]));
  }
  return `<section class="archive-section archive-catalogue${machinima ? ' archive-catalogue-machinima' : ''}" id="browse" ${title ? 'aria-labelledby="archive-browse-title"' : `aria-label="${escape(archiveText('Browse the Archives', locale))}"`} data-archive-catalogue>
    ${title ? `<h2 id="archive-browse-title" tabindex="-1">${escape(archiveText(title, locale))}</h2>` : ''}
    <form class="archive-filters" role="search" aria-label="${escape(archiveText('Filter works', locale))}" hidden>
      <label for="archive-search">${escape(archiveText('Search the Archives', locale))}
        <span class="archive-input">${brandIcon('search', { size: 18 })}<input type="search" id="archive-search" name="q" placeholder="${escape(archiveText('Title, creator, or place', locale))}"></span>
      </label>
      ${machinima
        ? selectFilter('creator', 'Creator', 'All creators', options('credit', credit => credit), locale)
          + selectFilter('sort', 'Sort by', '', Object.entries(machinimaSortLabels).map(([value, label]) => [value, archiveText(label, locale)]), locale)
        : selectFilter('kind', 'Format', 'All formats', options('kind', kindLabel), locale)
          + selectFilter('origin', 'Type', 'All types', options('origin', originLabel), locale)}
      <button type="button" class="archive-clear" data-archive-clear hidden>${escape(archiveText('Clear filters', locale))}</button>
    </form>
    <p class="archive-result-count" aria-live="polite" aria-atomic="true" data-archive-status lang="${escape(locale)}" data-match-one="${escape(archiveText('{count} result', locale))}" data-match-many="${escape(archiveText('{count} results', locale))}" hidden></p>
    <ul class="${machinima ? 'archive-related-grid' : 'archive-work-grid'}" data-archive-results>${works.map(work => (
      machinima ? relatedWorkCard(work, locale, true) : workCard(work, locale, true)
    )).join('')}</ul>
    <p class="archive-empty" data-archive-empty hidden>${escape(archiveText('No works match these filters.', locale))}</p>
  </section>`;
}

export function renderArchivesPage(origin, locale = DEFAULT_LOCALE) {
  const title = archiveText('Azeroth Archives', locale);
  const summary = archiveText('Discover Warcraft comics, cinematics, and fan-made films. Follow their stories to the places they happen in the atlas.', locale);
  const collections = archiveCollections.map(collection => ({
    collection, count: archiveWorksForCollection(collection.id).length,
  })).filter(({ count }) => count);
  const exhibits = archiveExhibits.filter(exhibit => exhibit.steps.length);
  const leadWorks = openingWorks.map(id => archiveWorkById.get(id)).filter(Boolean);
  const works = [...new Set([...leadWorks, ...archiveWorks])];
  return renderPage({
    origin, locale, path: archivesPath, title, summary, landing: true,
    items: [
      ...exhibits.map(exhibit => ({ title: tr(exhibit.title, locale), href: archiveExhibitPath(exhibit.id, locale) })),
      ...collections.map(({ collection }) => ({
        title: archiveText(collection.title, locale), href: archiveCollectionPath(collection.id, locale),
      })),
      ...workLinks(works, locale),
    ],
    body: `<header class="archive-front">
      ${art(archiveArt, { eager: true, className: 'archive-front-art', responsive: true })}
      <div class="archive-shell archive-front-copy">
        <h1>${escape(title)}</h1>
        <p>${escape(summary)}</p>
        <form class="archive-quick-search" action="#browse" role="search" aria-label="${escape(archiveText('Search the Archives', locale))}" data-archive-quick-search hidden>
          <label for="archive-quick-query">${escape(archiveText('Search the Archives', locale))}</label>
          <div>
            ${brandIcon('search', { size: 19 })}
            <input id="archive-quick-query" type="search" name="q" placeholder="${escape(archiveText('Title, creator, or place', locale))}">
            <button type="submit">${escape(archiveText('Search', locale))}</button>
          </div>
        </form>
        <nav class="archive-jumps" aria-label="${escape(title)}">
          <a href="#exhibits">${escape(archiveText('Explore exhibits', locale))}</a>
          <a href="#collections">${escape(archiveText('Collections', locale))}</a>
          <a href="#browse">${escape(archiveText('All works', locale))}</a>
        </nav>
      </div>
    </header>
    <div class="archive-shell">
      <section class="archive-section" id="exhibits" aria-labelledby="archive-exhibits-title">
        <h2 id="archive-exhibits-title">${escape(archiveText('Featured exhibits', locale))}</h2>
        <ul class="archive-exhibit-grid archive-feature-grid">${exhibits.map(exhibit => exhibitCard(exhibit, locale)).join('')}</ul>
      </section>
      <section class="archive-section" id="collections" aria-labelledby="archive-collections-title">
        <h2 id="archive-collections-title">${escape(archiveText('Collections', locale))}</h2>
        <ul class="archive-collection-grid">${collections.map(({ collection, count }) => collectionCard(collection, count, locale)).join('')}</ul>
      </section>
      ${catalogue(works, locale, { title: 'Browse the Archives' })}
      <div class="archive-contribute">
        ${action(localizePath('/archives/submit/', locale), archiveText('Suggest a work', locale), { icon: 'scroll' })}
      </div>
    </div>`,
  });
}

export function renderArchiveCollectionPage(collection, origin, locale = DEFAULT_LOCALE) {
  const machinima = collection.id === 'machinima';
  const title = archiveText(machinima ? 'WoW Machinima Library' : collection.title, locale);
  const summary = archiveText(machinima
    ? 'Watch fan-made raid trailers, comedy, music videos, and long-form films from across the history of World of Warcraft.'
    : collection.description, locale);
  const works = archiveWorksForCollection(collection.id);
  if (machinima) {
    const collator = new Intl.Collator(locale);
    works.sort((left, right) => compareMachinima(left, right, 'newest', collator));
  }
  const crumbs = [{ title }];
  return renderPage({
    origin, locale, path: archiveCollectionPath(collection.id, DEFAULT_LOCALE), title, summary,
    image: collection.image, items: workLinks(works, locale), crumbs,
    body: `${hero({
      title, summary, image: collection.image, locale, compact: true, breadcrumb: breadcrumbs(crumbs, locale),
      actions: collection.id === 'community'
        ? action(localizePath('/archives/submit/', locale), archiveText('Suggest a work', locale))
          + action(localizePath('/gallery/', locale), archiveText('Browse the Gallery', locale), { icon: 'palette' })
          + action(localizePath('/community/', locale), archiveText('Community directory', locale), { icon: 'globe' })
        : machinima ? action('#browse', archiveText('Browse films', locale), { icon: 'film', primary: true })
          : '',
    })}
      <div class="archive-shell">${catalogue(works, locale, { machinima, title: machinima ? 'Browse films' : '' })}</div>`,
  });
}

function exhibitStep(step, locale) {
  const work = archiveWorkById.get(step.workId);
  const title = tr(step.title || work?.title || '', locale);
  const summary = tr(step.description || work?.description || '', locale);
  const href = work ? archiveDestinationPath(work, locale) : linkUrl(step.href, locale);
  const icon = work ? archiveKindIcon(work.kind) : 'pin';
  const label = work ? kindLabel(work.kind, locale) : archiveText('On the map', locale);
  return { title, summary, href, icon, label };
}

export function renderArchiveExhibitPage(exhibit, origin, locale = DEFAULT_LOCALE) {
  const title = tr(exhibit.title, locale);
  const summary = tr(exhibit.description, locale);
  const others = archiveExhibits.filter(item => item.id !== exhibit.id && item.steps.length);
  const steps = exhibit.steps.map(step => exhibitStep(step, locale)).filter(step => step.title && step.href);
  const crumbs = [{ title }];
  return renderPage({
    origin, locale, path: archiveExhibitPath(exhibit.id, DEFAULT_LOCALE), title, summary, image: exhibit.image,
    items: steps, crumbs,
    body: `${hero({ title, summary, image: exhibit.image, locale, compact: true, breadcrumb: breadcrumbs(crumbs, locale) })}
      <div class="archive-shell">
        <ol class="archive-itinerary" role="list">${steps.map(({ title, summary, href, icon, label }) => `<li>
          <a class="archive-stop" href="${escape(href)}">
            <span class="archive-stop-marker" aria-hidden="true">${brandIcon(icon, { size: 20 })}</span>
            <div class="archive-stop-copy">
              <p class="archive-card-meta">${escape(label)}</p>
              <h2>${escape(title)}</h2>
              ${summary ? `<p class="archive-stop-summary">${escape(summary)}</p>` : ''}
              <span class="archive-arrow" aria-hidden="true">↗</span>
            </div>
          </a></li>`).join('')}</ol>
        ${others.length ? `<section class="archive-section" aria-labelledby="archive-other-exhibits">
          <h2 id="archive-other-exhibits">${escape(archiveText('Explore another exhibit', locale))}</h2>
          <ul class="archive-exhibit-grid">${others.map(item => exhibitCard(item, locale)).join('')}</ul>
        </section>` : ''}
      </div>`,
  });
}

function workPlaces(places, locale) {
  const links = places.map(place => {
    const href = linkUrl(place.path, locale);
    if (!href) return '';
    const title = tr(place.label || place.id.replaceAll('-', ' '), locale);
    return `<li><a href="${escape(href)}" class="archive-place">
      ${brandIcon('pin', { size: 20 })}
      <span><strong>${escape(title)}</strong><span>${escape(archiveText(placeLabels[place.relationship] || 'Related location', locale))}</span></span>
      <span class="archive-arrow" aria-hidden="true">↗</span>
    </a></li>`;
  }).filter(Boolean);
  return links.length ? `<aside class="archive-places" aria-labelledby="archive-places-title">
    <h2 id="archive-places-title">${escape(archiveText('On the map', locale))}</h2>
    <ul>${links.join('')}</ul>
  </aside>` : '';
}

function playerFacade(video, title, image, locale) {
  const videoId = video?.videoId;
  if (typeof videoId !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return '';
  return `<div class="archive-player" data-archive-player hidden>
    ${art(image)}
    <button type="button" class="archive-player-play" data-video-id="${escape(videoId)}" data-video-title="${escape(title)}" hidden>${brandIcon('play', { size: 19 })}${escape(archiveText('Play video', locale))}</button>
  </div>`;
}

function displayLanguage(language, locale) {
  if (!language) return '';
  try {
    return new Intl.DisplayNames([locale], { type: 'language', fallback: 'code' }).of(language);
  } catch {
    return language;
  }
}

function workMetadata(work, locale) {
  return [
    work.series && ['Series', tr(work.series, locale)],
    work.issue && ['Issue', work.issue],
    work.credit && ['Credit', work.credit],
    work.year && ['Release year', work.year],
    work.kind === 'machinima' && Number.isFinite(Date.parse(work.published)) && ['Upload date',
      new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(Date.parse(work.published))],
    work.language && ['Language', displayLanguage(work.language, locale)],
  ].filter(Boolean).map(([label, value]) => `<div><dt>${escape(archiveText(label, locale))}</dt><dd>${escape(value)}</dd></div>`).join('');
}

function seriesNavigation(work, locale) {
  if (!work.series || !Number(work.issue)) return '';
  const series = archiveWorks.filter(item => item.series === work.series && item.kind === work.kind);
  const previous = series.find(item => Number(item.issue) === Number(work.issue) - 1);
  const next = series.find(item => Number(item.issue) === Number(work.issue) + 1);
  if (!previous && !next) return '';
  return `<nav class="archive-issue-nav" aria-label="${escape(archiveText('Issue navigation', locale))}">
    ${[[previous, 'Previous issue'], [next, 'Next issue']].map(([item, label]) => item
      ? `<a href="${escape(archiveDestinationPath(item, locale))}"><span>${escape(archiveText(label, locale))}</span><strong>${escape(tr(item.title, locale))}</strong></a>`
      : '').join('')}
  </nav>`;
}

function machinimaMetrics(work, locale) {
  const date = Date.parse(work.published || '');
  const dateLabel = Number.isFinite(date) ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(date) : '';
  const count = work.viewCount;
  const viewLabel = Number.isInteger(count) && count >= 0
    ? archiveText('{count} views', locale).replace('{count}', new Intl.NumberFormat(locale, { notation: 'compact' }).format(count))
    : '';
  return [dateLabel && `<time datetime="${escape(work.published)}">${escape(dateLabel)}</time>`, escape(viewLabel)]
    .filter(Boolean).join(' <span aria-hidden="true">·</span> ');
}

function relatedWorkCard(work, locale, filter = false) {
  const { kind, credit, year } = work;
  const image = art(archiveWorkThumbnail(work));
  const hasVideo = work.destinations.some(destination => destination.videoId);
  const metrics = filter ? machinimaMetrics(work, locale) : '';
  return `<li${filter ? archiveItemAttributes(work, locale) : ''}><a class="archive-related-card" href="${escape(archiveDestinationPath(work, locale))}">
    <span class="archive-related-visual${image ? ' archive-related-illustrated' : ''}" aria-hidden="true">
      ${image || brandIcon(archiveKindIcon(kind), { size: 34 })}
      ${image && hasVideo ? `<span class="archive-related-play">${brandIcon('play', { size: 17 })}</span>` : ''}
    </span>
    <span class="archive-related-copy">
      <span class="archive-card-meta">${escape(filter ? credit || kindLabel(kind, locale) : kindLabel(kind, locale))}</span>
      <strong>${escape(tr(work.title, locale))}</strong>
      <span>${escape(tr(work.description, locale))}</span>
      ${filter
        ? metrics && `<small>${metrics}</small>`
        : (credit || year) && `<small>${[credit, year].filter(Boolean).map(escape).join(' · ')}</small>` || ''}
      <span class="archive-arrow" aria-hidden="true">↗</span>
    </span>
  </a></li>`;
}

function relatedReading(books, locale) {
  if (!books.length) return '';
  return `<section class="archive-section archive-reading" aria-labelledby="archive-reading-title">
    <h2 id="archive-reading-title">${escape(archiveText('Related reading', locale))}</h2>
    <ul>${books.map(book => `<li><a href="${escape(bookPath(book.id, locale))}">
      <span class="archive-reading-cover">${renderBookThumbnail(book) || brandIcon('scroll', { size: 24 })}</span>
      <span><strong>${escape(tr(book.title, locale))}</strong><small>${escape(book.authors.join(', '))}</small></span>
      <span class="archive-arrow" aria-hidden="true">↗</span>
    </a></li>`).join('')}</ul>
  </section>`;
}

function videoMetadata(videoId, work, title, summary) {
  const date = work.published;
  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId ?? '') || !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(date ?? '')
    || Number.isNaN(Date.parse(date))) return undefined;
  const duration = work.durationSeconds;
  return {
    '@type': 'VideoObject',
    name: title,
    description: summary,
    uploadDate: date,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    ...(Number.isInteger(duration) && duration > 0 ? { duration: `PT${duration}S` } : {}),
    ...(Number.isInteger(work.viewCount) && work.viewCount >= 0 ? {
      interactionStatistic: {
        '@type': 'InteractionCounter',
        interactionType: { '@type': 'WatchAction' },
        userInteractionCount: work.viewCount,
      },
    } : {}),
  };
}

export function renderArchiveWorkPage(work, origin, locale = DEFAULT_LOCALE) {
  const title = tr(work.title, locale);
  const summary = tr(work.description, locale);
  const collection = archiveCollections.find(item => item.kinds.includes(work.kind));
  const crumbs = [
    ...(collection ? [{ title: archiveText(collection.title, locale), href: archiveCollectionPath(collection.id, locale) }] : []),
    { title },
  ];
  const breadcrumb = breadcrumbs(crumbs, locale);
  const episodes = (work.episodes || []).map(episode => ({
    title: tr(episode.title, locale), summary: tr(episode.description, locale), href: linkUrl(episode.url, locale),
  })).filter(episode => episode.href);
  const actions = (work.destinations || []).map(destination => {
    const [label, icon] = actionDetails[destination.type] || actionDetails.details;
    const localized = destination.locales?.[locale];
    const language = !localized && destination.language && destination.language !== locale
      ? ` · ${displayLanguage(destination.language, locale)}` : '';
    return {
      href: linkUrl(localized ?? destination.url, locale),
      label: archiveText(destination.label || label, locale) + language,
      icon,
    };
  }).filter(item => item.href).map(({ href, label, icon }, index) => action(href, label, { primary: index === 0, icon })).join('');
  const video = (work.destinations || []).find(destination => destination.type === 'watch' && destination.videoId);
  const image = archiveWorkThumbnail(work);
  const player = playerFacade(video, title, image, locale);
  const places = workPlaces(work.places || [], locale);
  const related = (work.relatedIds || []).map(id => archiveWorkById.get(id)).filter(Boolean);
  const relatedPaths = new Set(related.map(item => archiveDestinationPath(item, locale)));
  const books = (readingByWork[work.id] || [])
    .map(id => booksById.get(id))
    .filter(book => book && !relatedPaths.has(bookPath(book.id, locale)));
  const exhibits = archiveExhibits.filter(exhibit => exhibit.steps.some(step => step.workId === work.id));
  const metadata = workMetadata(work, locale);
  const creator = work.creatorId && /^[a-z0-9-]+$/.test(work.creatorId)
    ? action(localizePath('/community/#creator-' + work.creatorId, locale), archiveText('Creator profile', locale), { icon: 'globe' })
    : '';
  const issueLinks = seriesNavigation(work, locale);
  return renderPage({
    origin, locale, path: archiveWorkPath(work.id, DEFAULT_LOCALE), title, summary, image,
    crumbs, items: episodes, media: videoMetadata(video?.videoId, work, title, summary) || (!episodes.length ? {
      '@type': 'CreativeWork',
      name: title,
      description: summary,
      ...(image && { image: new URL(image, origin).href }),
      ...(work.language && { inLanguage: work.language }),
      ...(work.credit && { creditText: work.credit }),
    } : undefined),
    body: `<div class="archive-record">
      <div class="archive-shell">${breadcrumb}
        <div class="archive-record-layout${places ? '' : ' archive-record-single'}">
          <article class="archive-record-body">
            <header>
              <p class="archive-work-kind">${[kindLabel(work.kind, locale), work.origin && originLabel(work.origin, locale)].filter(Boolean).map(escape).join(' · ')}</p>
              <h1>${escape(title)}</h1>
              <p class="archive-record-summary">${escape(summary)}</p>
            </header>
            ${player || (image ? `<div class="archive-record-art">${art(image, { eager: true })}</div>` : '')}
            ${!episodes.length && (actions || creator) ? `<div class="archive-actions">${actions}${creator}</div>` : ''}
            ${episodes.length ? `<section class="archive-episodes" aria-labelledby="archive-episodes-title">
              <h2 id="archive-episodes-title">${escape(archiveText('Watch the series', locale))}</h2>
              ${work.episodesIntro ? `<p>${escape(tr(work.episodesIntro, locale))}</p>` : ''}
              <ol role="list">${episodes.map(episode => `<li><a href="${escape(episode.href)}">
                ${brandIcon('play', { size: 17 })}
                <span><strong>${escape(episode.title)}</strong><span>${escape(episode.summary)}</span></span>
                <span class="archive-arrow" aria-hidden="true">↗</span>
              </a></li>`).join('')}</ol>
            </section>` : ''}
            ${metadata ? `<dl class="archive-metadata">${metadata}</dl>` : ''}
            ${issueLinks}
          </article>
          ${places}
        </div>
      </div>
    </div>
    <div class="archive-shell">
      ${related.length ? `<section class="archive-section" aria-labelledby="archive-related-works"><h2 id="archive-related-works">${escape(archiveText('Related works', locale))}</h2>
        <ul class="archive-related-grid">${related.map(item => relatedWorkCard(item, locale)).join('')}</ul></section>` : ''}
      ${relatedReading(books, locale)}
      ${exhibits.length ? `<section class="archive-section" aria-labelledby="archive-in-exhibit"><h2 id="archive-in-exhibit">${escape(archiveText('Continue the exhibit', locale))}</h2>
        <ul class="archive-exhibit-grid">${exhibits.map(exhibit => exhibitCard(exhibit, locale)).join('')}</ul></section>` : ''}
    </div>`,
  });
}
