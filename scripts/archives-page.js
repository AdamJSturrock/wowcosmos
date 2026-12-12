import { audioTourById } from '../src/audio-tours-data.js';
import {
  archiveCollections, archiveCollectionPath, archiveDestinationPath, archiveExhibits, archiveExhibitPath,
  archivesPath, archiveWorkById, archiveWorkPath, archiveWorks, archiveWorksForCollection,
} from '../src/archives-catalog.js';
import { compareMachinima, machinimaSortLabels } from '../src/archives-machinima-order.js';
import { archiveWorkIllustration, archiveWorkThumbnail } from '../src/archive-work-thumbnail.js';
import { bookPath, tourPath } from '../src/library-paths.js';
import { videoById, youtubeThumbUrl } from '../src/lore-videos.js';
import { publisherVideoMetadata } from './video-watch-metadata.js';
import { transcriptFor } from './video-watch-transcripts.js';
import { booksById } from './library-catalog.js';
import { renderBookThumbnail } from './library-cover-sources.js';
import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, localizePath, tr } from '../src/i18n.js';
import { archiveKindIcon, archiveText, kindLabel, originLabel } from '../src/archives-copy.js';
import { archiveBrowseData, archiveExhibitData, archiveWorkData } from './archive-structured-data.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';
import { externalLinkAttributes } from './site-identity.js';

const archiveSocialArt = '/src/archives-cover.webp';

const readingByWork = {
  'black-temple-2020': ['illidan'],
  'naxxramas-2017': ['arthas-rise-of-the-lich-king'],
  'three-sisters': ['sylvanas'],
  reunion: ['jaina-proudmoore-tides-of-war'],
  'tides-of-war-machinima': ['jaina-proudmoore-tides-of-war'],
  'li-lis-travel-journal': ['pearl-of-pandaria'],
  'warcraft-iii-campaign-history': ['arthas-rise-of-the-lich-king'],
};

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

function art(image, { eager = false } = {}) {
  const path = artPath(image);
  return path ? `<img class="archive-art" src="${escape(path)}" alt="" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : '';
}

function archiveHead(origin, locale, path, title, summary, image, linkedData) {
  const card = pageSocialCard(path);
  return renderEditorialHead({
    origin, locale, localized: true, path,
    title: `${title} · WoWCosmos`, schemaName: title, description: summary,
    image: { ...card, schemaPath: artPath(image) || archiveSocialArt, alt: `${title} · ${archiveText('Azeroth Archives', locale)} · WoWCosmos` },
    ogType: linkedData?.['@graph']?.some(node => node['@type'] === 'VideoObject') ? 'video.other' : 'website',
    keywords: [...new Set([title, archiveText('Azeroth Archives', locale), 'World of Warcraft'])],
    breadcrumbs: [
      { name: 'WoWCosmos', path: localizePath('/', locale) },
      { name: title, path: localizePath(path, locale) },
    ],
    schema: linkedData,
  });
}

function renderPage({ origin, locale, path, title, summary, image, linkedData, body }) {
  return renderCataloguePage({
    page: 'Archives', basePath: path, locale,
    head: archiveHead(origin, locale, path, title, summary, image, linkedData),
    assets: '<link rel="stylesheet" href="/src/archives.css"><link rel="stylesheet" href="/src/archives-browse.css"><link rel="stylesheet" href="/src/archives-detail.css"><script type="module" src="/src/archives-page.js"></script>',
    body: `<div class="archive-page">${body}</div>`,
  });
}

function breadcrumbs(items, locale) {
  return `<nav class="archive-breadcrumbs" aria-label="${escape(archiveText('Breadcrumb', locale))}">
    <ol><li><a href="${escape(localizePath(archivesPath, locale))}">${escape(archiveText('Azeroth Archives', locale))}</a></li>
      ${items.map(({ title, href }) => `<li>${href
        ? `<a href="${escape(href)}">${escape(title)}</a>`
        : `<span aria-current="page">${escape(title)}</span>`}</li>`).join('')}
    </ol>
  </nav>`;
}

function action(href, label, { icon = '', primary = false } = {}) {
  if (!href) return '';
  const external = externalLinkAttributes(href);
  return `<a class="archive-button${primary ? ' archive-button-primary' : ''}" href="${escape(href)}"${external}>${icon ? brandIcon(icon) : ''}${escape(label)}${external ? brandIcon('external', { size: 14 }) : ''}</a>`;
}

function exhibitCard(exhibit, locale) {
  return `<li><a class="archive-exhibit-card" href="${escape(archiveExhibitPath(exhibit.id, locale))}">
    ${art(exhibit.image)}
    <div class="archive-exhibit-copy">
      <h3>${escape(tr(exhibit.title, locale))}</h3>
      <p>${escape(tr(exhibit.description, locale))}</p>
      <span class="archive-exhibit-action">${escape(archiveText('Open exhibit', locale))} <span aria-hidden="true">→</span></span>
    </div>
  </a></li>`;
}

function collectionNav(collections, locale, current) {
  if (!collections.length) return '';
  return `<nav class="archive-genre-nav" aria-label="${escape(archiveText('Browse by collection', locale))}">
    <ul>${collections.map(collection => `<li>
      <a href="${escape(archiveCollectionPath(collection.id, locale))}"${current === collection.id ? ' aria-current="page"' : ''}>
        ${brandIcon(archiveKindIcon(collection.kinds[0]), { size: 18 })}<span>${escape(archiveText(collection.title, locale))}</span>
      </a>
    </li>`).join('')}</ul>
  </nav>`;
}

function workDuration(work) {
  const seconds = work.durationSeconds;
  if (!Number.isInteger(seconds) || seconds < 1) return '';
  const minutes = Math.floor(seconds / 60);
  const remainder = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function comicAccess(work, locale) {
  const read = work.destinations.find(destination => destination.type === 'read');
  const watch = work.destinations.some(destination => destination.type === 'watch');
  if (read && watch) return archiveText('Read or watch', locale);
  if (read) {
    const language = read.locales?.[locale] ? locale : read.language;
    const label = archiveText('Read online', locale);
    return language && language !== locale ? label + ' · ' + displayLanguage(language, locale) : label;
  }
  if (watch) return archiveText('Watch film', locale);
  return work.kind === 'manga' ? archiveText('Collected edition', locale) : '';
}

function workCard(work, locale, { comics = false, machinima = false } = {}) {
  const { kind, origin, series, credit, year, issue, places = [] } = work;
  const title = archiveText(work.title, locale);
  const summary = tr(work.description, locale);
  const displayKind = kindLabel(kind, locale);
  const displayOrigin = origin ? originLabel(origin, locale) : '';
  const duration = workDuration(work);
  const detail = issue && series
    ? [`${tr(series, locale)} #${issue}`, year]
    : [credit || (series && tr(series, locale)), duration || year];
  const image = artPath(work.cover) || artPath(archiveWorkThumbnail(work));
  const visual = `<span class="${comics ? 'archive-comic-cover' : 'archive-work-icon archive-work-thumb'}" aria-hidden="true" data-archive-card-image>
      ${brandIcon(archiveKindIcon(kind), { size: comics ? 36 : 26 })}
      ${art(image)}
      ${machinima && duration ? `<span class="archive-film-duration">${escape(duration)}</span>` : ''}
    </span>`;
  const access = comics && comicAccess(work, locale);
  const format = comics ? access || displayKind : [displayKind, displayOrigin].filter(Boolean).join(' · ');
  const index = [title, work.title, displayKind, displayOrigin, series, credit, year, summary, ...places.map(place => place.label || place.id.replaceAll('-', ' '))]
    .filter(Boolean).join(' ');
  const metrics = kind === 'machinima' && machinimaMetrics(work, locale);
  const attributes = { kind, origin, search: index, title, creator: credit, published: work.published, views: work.viewCount };
  const filters = Object.entries(attributes).filter(([, value]) => value != null)
    .map(([key, value]) => ` data-${key}="${escape(value)}"`).join('');
  return `<li data-archive-item${filters}>
    <a class="archive-work-card" data-format="${escape(kind)}" href="${escape(archiveDestinationPath(work, locale))}">
      ${visual}
      <span class="archive-work-caption">
        <span class="archive-work-kind">${escape(format)}</span>
        <span class="archive-work-title">${escape(title)}</span>
        ${detail.some(Boolean) ? `<span class="archive-work-meta">${detail.filter(Boolean).map(escape).join(' · ')}</span>` : ''}
        <span class="archive-work-summary">${escape(summary)}</span>
        ${metrics ? `<span class="archive-work-meta">${metrics}</span>` : ''}
      </span>
      ${comics || machinima ? '' : '<span class="archive-arrow" aria-hidden="true">→</span>'}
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

function catalogueFilters(works, locale, { machinima = false } = {}) {
  if (!works.length) return '';
  const collator = new Intl.Collator(locale);
  function options(key, label) {
    return [...new Set(works.map(work => work[key]).filter(Boolean))]
      .map(value => [value, label(value, locale)]).sort((first, second) => collator.compare(first[1], second[1]));
  }
  const filters = [
    selectFilter('kind', 'Format', 'All formats', options('kind', kindLabel), locale),
    selectFilter('origin', 'Type', 'All types', options('origin', originLabel), locale),
    machinima && selectFilter('creator', 'Creator', 'All creators', options('credit', credit => credit), locale),
  ].filter(Boolean).join('');
  const sort = machinima ? selectFilter('sort', 'Sort by', '', Object.entries(machinimaSortLabels)
    .map(([value, label]) => [value, archiveText(label, locale)]), locale) : '';
  return `<form class="archive-filters archive-search-form${sort ? ' archive-search-form-sortable' : ''}" role="search" data-archive-search-form hidden>
    <div class="archive-search-main">
      <label for="archive-search">${escape(archiveText('Search the Archives', locale))}
        <span class="archive-input">${brandIcon('search', { size: 18 })}<input type="search" id="archive-search" name="q" enterkeyhint="search" placeholder="${escape(archiveText('Title, creator, or place', locale))}"></span>
      </label>
      ${sort}
      ${filters ? `<details class="archive-search-options">
        <summary>${escape(archiveText('Filters', locale))}</summary>
        <div>${filters}</div>
      </details>` : ''}
      <button type="button" class="archive-clear" data-archive-clear hidden>${escape(archiveText('Clear filters', locale))}</button>
    </div>
  </form>`;
}

function catalogue(works, locale, { title = 'Browse the Archives', comics = false, machinima = false } = {}) {
  if (!works.length) return '';
  return `<section class="archive-section archive-catalogue${comics ? ' archive-catalogue-comics' : ''}${machinima ? ' archive-catalogue-films' : ''}" id="browse" aria-labelledby="archive-browse-title" data-archive-catalogue>
    <div class="archive-section-header">
      <h2 id="archive-browse-title" tabindex="-1">${escape(archiveText(title, locale))}</h2>
      <p class="archive-result-count" aria-live="polite" data-archive-status lang="${escape(locale)}" data-match-one="${escape(archiveText('{count} result', locale))}" data-match-many="${escape(archiveText('{count} results', locale))}" data-range="${escape(archiveText('Showing {first}–{last} of {count} results', locale))}" hidden></p>
    </div>
    <ul class="archive-work-grid" role="list" data-archive-results>${works.map(work => workCard(work, locale, { comics, machinima })).join('')}</ul>
    <p class="archive-empty" data-archive-empty hidden>${escape(archiveText('No works match these filters.', locale))}</p>
    ${comics ? '' : `<nav class="archive-pagination" aria-label="${escape(archiveText('Archive pages', locale))}" data-archive-pagination
      data-page-label="${escape(archiveText('Page {page}', locale))}" data-previous="${escape(archiveText('Previous page', locale))}" data-next="${escape(archiveText('Next page', locale))}" hidden></nav>`}
  </section>`;
}

function filmSpotlight(work, locale, { usePoster = false } = {}) {
  const image = artPath((!usePoster && work.editorial?.spotlightImage) || archiveWorkThumbnail(work));
  const duration = workDuration(work);
  return `<a class="archive-spotlight" href="${escape(archiveDestinationPath(work, locale))}">
    ${image ? `<span class="archive-spotlight-media">${art(image, { eager: !usePoster })}</span>` : ''}
    <span class="archive-spotlight-copy">
      <span class="archive-spotlight-kicker">${escape(archiveText('Featured film', locale))}${duration ? ` <span>${escape(duration)}</span>` : ''}</span>
      <strong>${escape(archiveText(work.title, locale))}</strong>
      ${work.credit ? `<span class="archive-spotlight-credit">${escape(work.credit)}</span>` : ''}
      <span class="archive-spotlight-cta">${brandIcon('play', { size: 17 })} ${escape(archiveText('Watch film', locale))} <span aria-hidden="true">→</span></span>
    </span>
  </a>`;
}

const hubLeadIds = [
  'three-sisters', 'black-temple-2020', 'a-thousand-years-of-war',
  'dark-legacy-comics', 'harbingers-illidan', 'warcraft-orcs-and-humans',
  'the-burdens-of-shaohao', 'azeroth-housing-soundtrack', 'student-art-contest-2025', 'li-lis-travel-journal',
];
const hubLeadSet = new Set(hubLeadIds);
const hubWorks = [
  ...hubLeadIds.map(id => archiveWorkById.get(id)).filter(Boolean),
  ...archiveWorks.filter(work => !hubLeadSet.has(work.id)),
];
const availableCollections = archiveCollections.filter(collection => archiveWorksForCollection(collection.id).length);

export function renderArchivesPage(origin, locale = DEFAULT_LOCALE) {
  const title = archiveText('Azeroth Archives', locale);
  const summary = archiveText('Warcraft films, comics, and stories you can follow across Azeroth.', locale);
  const suggest = action(localizePath('/archives/submit/', locale), archiveText('Suggest a work', locale));
  const exhibits = ['windrunner-sisters', 'stories-of-pandaria', 'black-temple']
    .map(id => archiveExhibits.find(exhibit => exhibit.id === id)).filter(exhibit => exhibit?.steps.length);
  const featuredFilm = archiveWorkById.get('black-temple-2020');
  const image = '/src/archives-cover.webp';
  return renderPage({
    origin, locale, path: archivesPath, title, summary, image,
    linkedData: archiveBrowseData({
      origin, locale, path: archivesPath, title, description: summary, image, works: hubWorks,
      links: [
        ...availableCollections.map(collection => ({
          title: archiveText(collection.title, locale), path: archiveCollectionPath(collection.id),
        })),
        ...exhibits.map(exhibit => ({
          title: tr(exhibit.title, locale), path: archiveExhibitPath(exhibit.id),
        })),
      ],
    }),
    body: `<header class="archive-front">
        <div class="archive-shell archive-front-layout">
          <div class="archive-front-intro">
            <h1>${escape(title)}</h1>
            <p>${escape(summary)}</p>
            ${catalogueFilters(hubWorks, locale)}
            ${collectionNav(availableCollections, locale)}
          </div>
          ${featuredFilm ? filmSpotlight(featuredFilm, locale) : ''}
        </div>
      </header>
      <div class="archive-shell">
        ${exhibits.length ? `<section class="archive-section archive-hub-exhibits" id="exhibits" aria-labelledby="archive-exhibits-title" data-archive-editorial>
          <h2 id="archive-exhibits-title">${escape(archiveText('Featured exhibits', locale))}</h2>
          <ul class="archive-exhibit-grid">${exhibits.map(exhibit => exhibitCard(exhibit, locale)).join('')}</ul>
        </section>` : ''}
        ${catalogue(hubWorks, locale)}
        <div class="archive-hub-suggest">${suggest}</div>
      </div>`,
  });
}

export function renderArchiveCollectionPage(collection, origin, locale = DEFAULT_LOCALE) {
  const machinima = collection.id === 'machinima';
  const comics = collection.id === 'comics';
  const title = archiveText(machinima ? 'WoW Machinima Library' : collection.title, locale);
  const summary = archiveText(machinima
    ? 'Watch fan-made raid trailers, comedy, music videos, and long-form films from across the history of World of Warcraft.'
    : collection.description, locale);
  const works = archiveWorksForCollection(collection.id);
  if (machinima) {
    const collator = new Intl.Collator(locale);
    works.sort((left, right) => compareMachinima(left, right, 'newest', collator));
  }
  const featured = machinima && works.find(work => work.destinations.some(destination => destination.videoId));
  return renderPage({
    origin, locale, path: archiveCollectionPath(collection.id, DEFAULT_LOCALE), title, summary,
    image: collection.image,
    linkedData: archiveBrowseData({
      origin, locale, path: archiveCollectionPath(collection.id), title, description: summary, image: collection.image, works,
    }),
    body: `<header class="archive-collection-head${comics ? ' archive-collection-head-comics' : ''}${machinima ? ' archive-collection-head-films' : ''}">
      <div class="archive-shell archive-collection-head-layout">
        <div>
          ${breadcrumbs([{ title }], locale)}
          <h1>${escape(title)}</h1>
          <p>${escape(summary)}</p>
          ${catalogueFilters(works, locale, { machinima })}
          <details class="archive-collection-switcher">
            <summary>${escape(archiveText('Browse by collection', locale))}</summary>
            ${collectionNav(availableCollections, locale, collection.id)}
          </details>
          ${collection.id === 'community' ? `<div class="archive-actions">
            ${action(localizePath('/archives/submit/', locale), archiveText('Suggest a work', locale))}
            ${action(localizePath('/gallery/', locale), archiveText('Browse the Gallery', locale), { icon: 'palette' })}
            ${action(localizePath('/community/', locale), archiveText('Community directory', locale), { icon: 'globe' })}
          </div>` : ''}
        </div>
        ${featured ? filmSpotlight(featured, locale, { usePoster: true })
          : !comics && artPath(collection.image) ? `<div class="archive-collection-portrait">${art(collection.image, { eager: true })}</div>` : ''}
      </div>
    </header>
    <div class="archive-shell">${catalogue(works, locale, { title: machinima ? 'Browse films' : 'Browse the Archives', comics, machinima })}</div>`,
  });
}

function detailContents(links, locale, label = 'On this page') {
  if (!links.length) return '';
  return `<nav class="archive-detail-contents" aria-label="${escape(archiveText(label, locale))}">
    <p>${escape(archiveText(label, locale))}</p>
    <ul>${links.map(({ id, label: text, lang }) => `<li><a href="#${escape(id)}"${lang ? ` lang="${escape(lang)}"` : ''}>${escape(text)}</a></li>`).join('')}</ul>
  </nav>`;
}

function detailImage(image, { alt = '', position = '', caption = '', captionLanguage = 'en', eager = false, variant = '' } = {}) {
  const source = artPath(image);
  if (!source) return '';
  const validPosition = /^(?:(?:100|[1-9]?[0-9])%|center|left|right|top|bottom)(?: (?:(?:100|[1-9]?[0-9])%|center|left|right|top|bottom))?$/.test(position);
  return `<figure class="archive-detail-figure${variant ? ` archive-detail-${variant}` : ''}">
    <div><img src="${escape(source)}" alt="${escape(alt)}"${validPosition ? ` style="object-position: ${escape(position)}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></div>
    ${caption ? `<figcaption lang="${escape(captionLanguage)}">${escape(caption)}</figcaption>` : ''}
  </figure>`;
}

function exhibitStops(exhibit, locale) {
  return exhibit.steps.flatMap((step, index) => {
    const work = archiveWorkById.get(step.workId);
    const title = tr(step.title || work?.title || '', locale);
    const description = tr(step.description || work?.description || '', locale);
    const href = work ? archiveDestinationPath(work, locale) : linkUrl(step.href, locale);
    return title && href ? [{ id: `archive-stop-${index + 1}`, work, title, description, href }] : [];
  });
}

function exhibitStep({ id, work, title, description, href }, index, locale) {
  const kind = work ? kindLabel(work.kind, locale) : archiveText('View on the atlas', locale);
  const thumbnail = detailImage(work && archiveWorkThumbnail(work), { position: work?.imagePosition });
  return `<li id="${id}">
    <article class="archive-stop archive-stop-editorial${thumbnail ? ' archive-stop-illustrated' : ''}">
      <span class="archive-stop-marker" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
      <div class="archive-stop-copy">
        <p class="archive-stop-format">${brandIcon(work ? archiveKindIcon(work.kind) : 'pin', { size: 15 })}${escape(kind)}${work?.year ? ` <span aria-hidden="true">·</span> ${escape(work.year)}` : ''}</p>
        <h2><a href="${escape(href)}"${externalLinkAttributes(href)}>${escape(title)} <span aria-hidden="true">→</span></a></h2>
        ${description ? `<p>${escape(description)}</p>` : ''}
      </div>
      ${thumbnail}
    </article>
  </li>`;
}

export function renderArchiveExhibitPage(exhibit, origin, locale = DEFAULT_LOCALE) {
  const title = tr(exhibit.title, locale);
  const summary = tr(exhibit.description, locale);
  const others = archiveExhibits.filter(item => item.id !== exhibit.id && item.steps.length);
  const stops = exhibitStops(exhibit, locale);
  const first = stops[0];
  return renderPage({
    origin, locale, path: archiveExhibitPath(exhibit.id, DEFAULT_LOCALE), title, summary, image: exhibit.image,
    linkedData: archiveExhibitData({
      origin, locale, path: archiveExhibitPath(exhibit.id), title, description: summary, image: exhibit.image,
      steps: stops.map(stop => ({ path: stop.href, title: stop.title })),
    }),
    body: `<header class="archive-exhibit-lead">
      <div class="archive-shell">
        ${breadcrumbs([{ title }], locale)}
        <div class="archive-exhibit-lead-grid">
          <div>
            <h1>${escape(title)}</h1>
            <p class="archive-record-summary">${escape(summary)}</p>
            ${first ? `<div class="archive-actions">${action(first.href, archiveText('Start the exhibit', locale), { icon: 'compass-needle', primary: true })}</div>` : ''}
          </div>
          ${detailImage(exhibit.image, { position: exhibit.id === 'windrunner-sisters' ? 'center 14%' : '', eager: true })}
        </div>
      </div>
    </header>
    <div class="archive-shell archive-exhibit-body">
      ${detailContents(stops.map(stop => ({ id: stop.id, label: stop.title })), locale, 'In this exhibit')}
      <ol class="archive-itinerary archive-itinerary-v2" role="list">${stops.map((stop, index) => exhibitStep(stop, index, locale)).join('')}</ol>
    </div>
    ${others.length ? `<div class="archive-shell"><section class="archive-section" aria-labelledby="archive-other-exhibits">
      <h2 id="archive-other-exhibits">${escape(archiveText('Explore another exhibit', locale))}</h2>
      <ul class="archive-exhibit-grid">${others.map(item => exhibitCard(item, locale)).join('')}</ul>
    </section></div>` : ''}`,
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
      <span class="archive-arrow" aria-hidden="true">→</span>
    </a></li>`;
  }).filter(Boolean);
  return links.length ? `<aside class="archive-places" id="archive-map" aria-labelledby="archive-places-title">
    <h2 id="archive-places-title">${escape(archiveText('On the map', locale))}</h2>
    <ul>${links.join('')}</ul>
  </aside>` : '';
}

function playAction(videoId, title, locale) {
  return `<button type="button" class="archive-button archive-button-primary archive-play-action" data-video-id="${escape(videoId)}" data-video-title="${escape(title)}" hidden>
    ${brandIcon('play', { size: 19 })}${escape(archiveText('Play video', locale))}
  </button>`;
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
    work.kind !== 'machinima' && work.year && ['Release year', work.year],
    work.language && ['Original language', displayLanguage(work.language, locale)],
  ].filter(Boolean).map(([label, value]) => `<div><dt>${escape(archiveText(label, locale))}</dt><dd>${escape(value)}</dd></div>`).join('');
}

function seriesNavigation(work, locale) {
  if (!work.series || !Number(work.issue)) return '';
  const series = archiveWorks.filter(item => item.series === work.series && item.kind === work.kind);
  const previous = series.find(item => Number(item.issue) === Number(work.issue) - 1);
  const next = series.find(item => Number(item.issue) === Number(work.issue) + 1);
  if (!previous && !next) return '';
  return `<nav class="archive-issue-nav" id="archive-issues" aria-label="${escape(archiveText('Issue navigation', locale))}">
    ${[[previous, 'Previous issue'], [next, 'Next issue']].map(([item, label]) => item
      ? `<a href="${escape(archiveDestinationPath(item, locale))}"><span>${escape(archiveText(label, locale))}</span><strong>${escape(archiveText(item.title, locale))}</strong></a>`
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

function relatedWorkCard(work, locale) {
  const { kind, credit, year } = work;
  const thumbnail = archiveWorkThumbnail(work);
  const image = art(thumbnail);
  const cover = image && thumbnail === work.cover;
  const hasVideo = work.destinations.some(destination => destination.videoId);
  return `<li><a class="archive-related-card" href="${escape(archiveDestinationPath(work, locale))}">
    <span class="archive-related-visual${cover ? ' archive-related-cover' : ''}" aria-hidden="true" data-archive-card-image>
      ${brandIcon(archiveKindIcon(kind), { size: 34 })}
      ${image}
      ${image && hasVideo ? `<span class="archive-related-play">${brandIcon('play', { size: 17 })}</span>` : ''}
    </span>
    <span class="archive-related-copy">
      <span class="archive-card-meta">${escape(kindLabel(kind, locale))}</span>
      <strong>${escape(tr(work.title, locale))}</strong>
      <span>${escape(tr(work.description, locale))}</span>
      ${credit || year ? `<small>${[credit, year].filter(Boolean).map(escape).join(' · ')}</small>` : ''}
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

function episodeList(episodes, intro, locale) {
  if (!episodes.length) return '';
  return `<section class="archive-episodes" aria-labelledby="archive-episodes-title">
    <h2 id="archive-episodes-title">${escape(archiveText('Watch the series', locale))}</h2>
    ${intro ? `<p>${escape(tr(intro, locale))}</p>` : ''}
    <ol role="list">${episodes.map(episode => `<li><a href="${escape(episode.href)}"${externalLinkAttributes(episode.href)}>
      ${brandIcon('play', { size: 17 })}
      <span><strong>${escape(episode.title)}</strong>${episode.summary ? `<span>${escape(episode.summary)}</span>` : ''}</span>
      <span class="archive-arrow" aria-hidden="true">→</span>
    </a></li>`).join('')}</ol>
  </section>`;
}

function workNotes(work) {
  return (work.editorial?.sections || []).filter(section => section.title && section.text)
    .map((section, index) => ({ ...section, id: `archive-note-${/^[a-z0-9-]+$/.test(section.id) ? section.id : index + 1}` }));
}

function archiveClock(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function featureChapter(chapter, index, locale) {
  const part = index === 0 ? archiveText('Prelude', locale)
    : archiveText('Part {number}', locale).replace('{number}', new Intl.NumberFormat(locale).format(index));
  return `<li><a class="archive-chapter" href="${escape(chapter.href)}" data-archive-chapter="${escape(chapter.id)}">
    <span class="archive-chapter-image">
      <img src="${escape(youtubeThumbUrl(chapter.id))}" width="480" height="360" alt="" referrerpolicy="no-referrer" loading="lazy" decoding="async">
      <span aria-hidden="true">${brandIcon('play', { size: 18 })}</span>
      ${chapter.duration ? `<time datetime="PT${chapter.duration}S">${archiveClock(chapter.duration)}</time>` : ''}
    </span>
    <span class="archive-chapter-copy"><span class="archive-feature-label">${escape(part)}</span>
      <strong>${escape(chapter.title)}</strong><span>${escape(tr(chapter.description, locale))}</span>
      ${chapter.transcript ? `<span class="archive-chapter-language">${escape(archiveText('Transcript available', locale))}${chapter.transcript.locale !== locale ? ' · ' + escape(displayLanguage(chapter.transcript.locale, locale)) : ''}</span>` : ''}
      <span class="archive-chapter-history" data-archive-last-opened hidden>${escape(archiveText('Last opened', locale))}</span>
    </span>
  </a></li>`;
}

function renderArchiveFeature({ work, title, summary, breadcrumb, chapters, related, exhibits, locale }) {
  const { feature } = work;
  const audio = audioTourById.get(feature.audio.id);
  const read = feature.books.flatMap(({ id, title: bookTitle, description }) => {
    const book = booksById.get(id);
    return book ? [`<li><a href="${escape(bookPath(id, locale))}">
      <span class="archive-feature-book-cover">${renderBookThumbnail(book) || brandIcon('scroll', { size: 24 })}</span>
      <span><strong>${escape(tr(bookTitle, locale))}</strong><span>${escape(tr(description, locale))}</span></span>
      <span class="archive-arrow" aria-hidden="true">→</span>
    </a></li>`] : [];
  });
  const atlas = work.places.map(place => `<li><a href="${escape(linkUrl(place.path, locale))}">${escape(tr(place.label, locale))}<span aria-hidden="true">→</span></a></li>`);
  const jumpLinks = [
    ['watch', 'Watch the series'], ...(audio ? [['listen', 'Listen']] : []),
    ['read', 'Read'], ['map', 'Explore the map'],
  ].map(([id, label]) => ({ id, label }));
  const relatedStories = related.filter(item => !item.destinations?.some(destination =>
    feature.books.some(book => bookPath(book.id) === destination.url)));
  return `<article class="archive-feature" data-archive-series="${escape(work.id)}">
    <header class="archive-feature-hero">
      <div class="archive-shell">${breadcrumb}
        <div class="archive-feature-lead">
          <div class="archive-feature-intro">
            <p class="archive-feature-label">${[archiveText('Animated series', locale), work.credit, work.year].map(escape).join(' <span aria-hidden="true">·</span> ')}</p>
            <h1>${escape(title)}</h1>
            <p class="archive-feature-deck"${locale !== work.language && summary === work.description ? ` lang="${escape(work.language)}"` : ''}>${escape(summary)}</p>
            <div class="archive-feature-actions">
              <a class="archive-button archive-button-primary" data-archive-resume="${escape(archiveText('Continue {chapter}', locale))}" hidden>${brandIcon('play')}<span></span></a>
              <a class="archive-button archive-button-primary" data-archive-prelude href="${escape(chapters[0].href)}">${brandIcon('play')}${escape(archiveText('Start with the prelude', locale))}</a>
            </div>
          </div>
          <div class="archive-feature-portrait">${art(work.image, { eager: true })}</div>
        </div>
      </div>
    </header>
    <div class="archive-shell">
      <div class="archive-feature-jumps">${detailContents(jumpLinks, locale)}</div>
      <section class="archive-feature-section" id="watch" aria-labelledby="archive-watch-title">
        <div class="archive-feature-heading"><h2 id="archive-watch-title">${escape(archiveText('Watch the series', locale))}</h2>
          <span>${escape(archiveText('{count} films', locale).replace('{count}', new Intl.NumberFormat(locale).format(chapters.length)))}</span></div>
        <ol class="archive-chapters" role="list">${chapters.map((chapter, index) => featureChapter(chapter, index, locale)).join('')}</ol>
      </section>
      ${audio ? `<section class="archive-feature-section" id="listen" aria-labelledby="archive-listen-title">
        <div class="archive-listen">
          <div class="archive-listen-art">${art(feature.audio.image)}</div>
          <div class="archive-listen-copy">
            <p class="archive-feature-label">${brandIcon('headphones', { size: 17 })}${escape(archiveText('WoWCosmos audio tour', locale))}</p>
            <h2 id="archive-listen-title">${escape(tr(audio.title, locale))}</h2>
            <p>${escape(tr(feature.audio.description, locale))}</p>
            ${action(tourPath(audio.id, locale), archiveText('Listen to the tour', locale))}
          </div>
        </div>
      </section>` : ''}
      <div class="archive-feature-library archive-feature-section">
        <section id="read" aria-labelledby="archive-read-title">
          <h2 id="archive-read-title">${escape(archiveText('Further reading', locale))}</h2>
          <ul class="archive-feature-books">
            ${read.join('')}
            ${relatedStories.map(item => `<li><a href="${escape(archiveDestinationPath(item, locale))}">
              <span class="archive-feature-book-cover">${brandIcon(archiveKindIcon(item.kind), { size: 24 })}</span>
              <span><strong>${escape(tr(item.title, locale))}</strong><span>${escape(tr(item.description, locale))}</span></span>
              <span class="archive-arrow" aria-hidden="true">→</span>
            </a></li>`).join('')}
          </ul>
        </section>
        <section id="map" aria-labelledby="archive-map-title">
          <h2 id="archive-map-title">${escape(archiveText('Explore the map', locale))}</h2>
          <div class="archive-map-art">${art(feature.atlasImage)}</div>
          <ul class="archive-map-links">${atlas.join('')}</ul>
        </section>
      </div>
      ${exhibits.length ? `<section class="archive-feature-section archive-feature-exhibits" aria-labelledby="archive-in-exhibit">
        <h2 id="archive-in-exhibit">${escape(archiveText('Continue the exhibit', locale))}</h2>
        <ul class="archive-feature-exhibit-links">${exhibits.map(exhibit => `<li>
          <a href="${escape(archiveExhibitPath(exhibit.id, locale))}">
            <span><strong>${escape(archiveText(exhibit.title, locale))}</strong><span>${escape(archiveText(exhibit.description, locale))}</span></span>
            <span class="archive-arrow" aria-hidden="true">→</span>
          </a>
        </li>`).join('')}</ul>
      </section>` : ''}
    </div>
  </article>`;
}

export function renderArchiveWorkPage(work, origin, locale = DEFAULT_LOCALE) {
  const title = archiveText(work.title, locale);
  const summary = tr(work.description, locale);
  const intro = work.editorial?.intro ? archiveText(work.editorial.intro, locale) : summary;
  const introLanguage = locale !== 'en' && intro === (work.editorial?.intro || work.description) ? ' lang="en"' : '';
  const collection = archiveCollections.find(item => item.kinds.includes(work.kind));
  const breadcrumb = breadcrumbs([
    ...(collection ? [{ title: archiveText(collection.title, locale), href: archiveCollectionPath(collection.id, locale) }] : []),
    { title },
  ], locale);
  const video = (work.destinations || []).find(destination => destination.type === 'watch' && /^[A-Za-z0-9_-]{11}$/.test(destination.videoId ?? ''));
  const chapters = work.feature ? (work.episodes || []).filter(chapter => videoById.has(chapter.id)).map(chapter => ({
    ...chapter,
    title: archiveText(chapter.title, locale),
    href: linkUrl(chapter.url, locale),
    duration: publisherVideoMetadata[chapter.id]?.durationSeconds,
    transcript: transcriptFor(chapter.id, locale),
  })) : [];
  const episodes = (work.episodes || []).map(episode => ({
    title: tr(episode.title, locale), summary: tr(episode.description, locale), href: linkUrl(episode.url, locale),
  })).filter(episode => episode.href);
  const actions = episodes.length ? action('#archive-episodes-title', archiveText('Watch the series', locale), { icon: 'play', primary: true })
    : (work.destinations || []).map(destination => {
    const [label, icon] = actionDetails[destination.type] || actionDetails.details;
    const localized = destination.locales?.[locale];
    const language = !localized && destination.language && destination.language !== locale
      ? ` · ${displayLanguage(destination.language, locale)}` : '';
    return {
      href: linkUrl(localized ?? destination.url, locale),
      label: archiveText(destination.label || (video === destination ? 'Watch on YouTube' : label), locale) + language,
      icon,
    };
  }).filter(item => item.href).map(({ href, label, icon }, index) => action(href, label, { primary: index === 0 && !video, icon })).join('');
  const places = workPlaces(work.places || [], locale);
  const related = [...new Set([...(work.editorial?.relatedIds || []), ...(work.relatedIds || [])])]
    .filter(id => id !== work.id).map(id => archiveWorkById.get(id)).filter(Boolean).slice(0, 6);
  const relatedPaths = new Set(related.map(item => archiveDestinationPath(item, locale)));
  const books = (readingByWork[work.id] || []).map(id => booksById.get(id))
    .filter(book => book && !relatedPaths.has(bookPath(book.id, locale)));
  const exhibits = archiveExhibits.filter(exhibit => work.editorial?.exhibitIds?.includes(exhibit.id)
    || exhibit.steps.some(step => step.workId === work.id));
  if (chapters.length) {
    const path = archiveWorkPath(work.id);
    return renderPage({
      origin, locale, path, title, summary, image: work.image,
      linkedData: archiveWorkData({
        origin, locale, path, title, description: summary, work, collection, image: work.image,
        links: chapters.map(chapter => ({ path: chapter.href, title: chapter.title })),
      }),
      body: renderArchiveFeature({ work, title, summary, breadcrumb, chapters, related, exhibits, locale }),
    });
  }
  const metadata = workMetadata(work, locale);
  const creator = work.creatorId && /^[a-z0-9-]+$/.test(work.creatorId)
    ? action(localizePath('/community/#creator-' + work.creatorId, locale), archiveText('Creator profile', locale), { icon: 'globe' })
    : '';
  const issueLinks = seriesNavigation(work, locale);
  const notes = workNotes(work).map(note => {
    const title = archiveText(note.title, locale);
    const text = archiveText(note.text, locale);
    const language = locale !== 'en' && title === note.title && text === note.text ? 'en' : locale;
    return { ...note, title, text, language };
  });
  const editorial = notes.map(section => `<section id="${escape(section.id)}" lang="${escape(section.language)}"><h3>${escape(section.title)}</h3><p>${escape(section.text)}</p></section>`).join('');
  const thumbnail = archiveWorkThumbnail(work);
  const illustrated = thumbnail && thumbnail === work.image;
  const contextual = thumbnail && thumbnail === archiveWorkIllustration(work);
  const image = detailImage(thumbnail, {
    variant: contextual ? 'illustration' : thumbnail && thumbnail === work.cover ? 'cover' : '',
    alt: illustrated ? work.imageAlt : '', position: illustrated ? work.imagePosition : '',
    caption: contextual ? archiveText('Illustration', locale) : illustrated && work.imageCaption ? archiveText(work.imageCaption, locale) : '',
    captionLanguage: contextual ? locale : 'en', eager: true,
  });
  const metrics = work.kind === 'machinima' && machinimaMetrics(work, locale);
  const contents = [
    episodes.length && { id: 'archive-episodes-title', label: archiveText('Watch the series', locale) },
    !notes.length && metadata && { id: 'archive-overview', label: archiveText('About this work', locale) },
    ...notes.map(note => ({ id: note.id, label: note.title, lang: note.language })),
    places && { id: 'archive-map', label: archiveText('On the map', locale) },
    issueLinks && { id: 'archive-issues', label: archiveText('Issue navigation', locale) },
    exhibits.length > 0 && { id: 'archive-in-exhibit', label: archiveText('Continue the exhibit', locale) },
    related.length > 0 && { id: 'archive-related-works', label: archiveText('Related works', locale) },
    books.length > 0 && { id: 'archive-reading-title', label: archiveText('Related reading', locale) },
  ].filter(Boolean);
  return renderPage({
    origin, locale, path: archiveWorkPath(work.id, DEFAULT_LOCALE), title, summary: intro, image: thumbnail,
    linkedData: archiveWorkData({
      origin, locale, path: archiveWorkPath(work.id), title, description: intro,
      work, collection, image: thumbnail,
      links: episodes.map(({ href, title }) => ({ path: href, title })),
    }),
    body: `<article class="archive-detail-record"${video ? ' data-archive-player' : ''}>
      <header class="archive-record archive-record-v2">
        <div class="archive-shell">
          ${breadcrumb}
          <div class="archive-record-lead${image ? ' archive-record-illustrated' : ''}">
            <div class="archive-record-heading">
              <p class="archive-work-kind">${[kindLabel(work.kind, locale), work.origin && originLabel(work.origin, locale), !metrics && work.year].filter(Boolean).map(escape).join(' · ')}${metrics ? ` <span aria-hidden="true">·</span> ${metrics}` : ''}</p>
              <h1>${escape(title)}</h1>
              <p class="archive-record-summary"${introLanguage}>${escape(intro)}</p>
              ${actions || video ? `<div class="archive-actions">${video ? playAction(video.videoId, title, locale) : ''}${actions}</div>` : ''}
            </div>
            ${image}
          </div>
          ${video ? '<div class="archive-detail-screen" data-archive-player-screen hidden></div>' : ''}
        </div>
      </header>
      <div class="archive-shell">
        ${detailContents(contents, locale)}
        <div class="archive-detail-reading${places ? ' archive-detail-with-map' : ''}">
          ${editorial || metadata || issueLinks || creator || episodes.length ? `<div class="archive-reading-main">
            ${episodeList(episodes, work.episodesIntro, locale)}
            ${editorial || metadata ? `<section id="archive-overview" aria-labelledby="archive-overview-title">
              <h2 id="archive-overview-title">${escape(archiveText('About this work', locale))}</h2>
              ${editorial ? `<div class="archive-editorial">${editorial}</div>` : ''}
              ${metadata ? `<dl class="archive-metadata">${metadata}</dl>` : ''}
            </section>` : ''}
            ${creator ? `<div class="archive-actions archive-creator-link">${creator}</div>` : ''}
            ${issueLinks}
          </div>` : ''}
          ${places}
        </div>
        ${exhibits.length ? `<section class="archive-section" aria-labelledby="archive-in-exhibit"><h2 id="archive-in-exhibit">${escape(archiveText('Continue the exhibit', locale))}</h2>
          <ul class="archive-exhibit-grid">${exhibits.map(exhibit => exhibitCard(exhibit, locale)).join('')}</ul></section>` : ''}
        ${related.length ? `<section class="archive-section" aria-labelledby="archive-related-works"><h2 id="archive-related-works">${escape(archiveText('Related works', locale))}</h2>
          <ul class="archive-related-grid">${related.map(item => relatedWorkCard(item, locale)).join('')}</ul></section>` : ''}
        ${relatedReading(books, locale)}
      </div>
    </article>`,
  });
}
