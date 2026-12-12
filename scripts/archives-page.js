import {
  archiveCollections, archiveCollectionPath, archiveExhibits, archiveExhibitPath,
  archivesPath, archiveWorkById, archiveWorkPath, archiveWorks, archiveWorksForCollection,
} from '../src/archives-catalog.js';
import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import { archiveKindIcon, archiveText, kindLabel, originLabel } from '../src/archives-copy.js';
import { archiveBrowseData, archiveExhibitData, archiveWorkData } from './archive-structured-data.js';
import { renderCataloguePage } from './catalogue-page.js';

const archiveSocialArt = '/src/archives-cover.webp';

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
  return typeof path === 'string' && /^\/(?:src|brand|social)\/[a-z0-9/_.-]+$/i.test(path) ? path : '';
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
  const url = new URL(localizePath(path, locale), origin).href;
  const fullTitle = `${title} · WoWCosmos`;
  const shareImage = new URL(artPath(image) || archiveSocialArt, origin).href;
  return `<title>${escape(fullTitle)}</title>
    <meta name="description" content="${escape(summary)}">
    <link rel="canonical" href="${escape(url)}">
    ${alternateLinksHtml(path, origin).join('\n    ')}
    <meta property="og:type" content="${linkedData?.['@graph']?.some(node => node['@type'] === 'VideoObject') ? 'video.other' : 'website'}">
    <meta property="og:site_name" content="WoWCosmos">
    ${ogLocaleMetaHtml(locale).join('\n    ')}
    <meta property="og:title" content="${escape(fullTitle)}">
    <meta property="og:description" content="${escape(summary)}">
    <meta property="og:url" content="${escape(url)}">
    <meta property="og:image" content="${escape(shareImage)}">
    <meta name="twitter:card" content="summary_large_image">
    ${linkedData ? `<script type="application/ld+json">${JSON.stringify(linkedData).replaceAll('<', '\\u003c')}</script>` : ''}`;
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
  return `<a class="archive-button${primary ? ' archive-button-primary' : ''}" href="${escape(href)}">${icon ? brandIcon(icon) : ''}${escape(label)}${href.startsWith('https:') ? brandIcon('external', { size: 14 }) : ''}</a>`;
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

function workCard(work, locale, filter = false) {
  const { id, kind, origin, series, credit, year, issue, places = [] } = work;
  const title = archiveText(work.title, locale);
  const summary = tr(work.description, locale);
  const displayKind = kindLabel(kind, locale);
  const displayOrigin = origin ? originLabel(origin, locale) : '';
  const duration = workDuration(work);
  const detail = issue && series
    ? [`${tr(series, locale)} #${issue}`, year]
    : [credit || (series && tr(series, locale)), duration || year];
  const image = artPath(work.image);
  const index = [title, work.title, displayKind, displayOrigin, series, credit, year, summary, ...places.map(place => place.label || place.id.replaceAll('-', ' '))]
    .filter(Boolean).join(' ');
  return `<li${filter ? ` data-archive-item data-kind="${escape(kind)}" data-origin="${escape(origin || '')}" data-search="${escape(index)}"` : ''}>
    <a class="archive-work-card${image ? ' archive-work-card-illustrated' : ''}" data-format="${escape(kind)}" href="${escape(archiveWorkPath(id, locale))}">
      ${image ? `<span class="archive-work-thumb">${art(image)}</span>`
        : `<span class="archive-work-icon">${brandIcon(archiveKindIcon(kind), { size: 20 })}</span>`}
      <span class="archive-work-caption">
        <span class="archive-work-kind">${[displayKind, displayOrigin].filter(Boolean).map(escape).join(' · ')}</span>
        <span class="archive-work-title">${escape(title)}</span>
        ${detail.some(Boolean) ? `<span class="archive-work-meta">${detail.filter(Boolean).map(escape).join(' · ')}</span>` : ''}
        <span class="archive-work-summary">${escape(summary)}</span>
      </span>
      <span class="archive-arrow" aria-hidden="true">→</span>
    </a>
  </li>`;
}

function selectFilter(id, title, defaultOption, options, locale) {
  if (options.length < 2) return '';
  return `<label for="archive-${id}">${escape(archiveText(title, locale))}
    <select id="archive-${id}" name="${id}">
      <option value="">${escape(archiveText(defaultOption, locale))}</option>
      ${options.map(([value, label]) => `<option value="${escape(value)}">${escape(label)}</option>`).join('')}
    </select>
  </label>`;
}

function catalogueFilters(works, locale) {
  if (!works.length) return '';
  const collator = new Intl.Collator(locale);
  function options(key, label) {
    return [...new Set(works.map(work => work[key]).filter(Boolean))]
      .map(value => [value, label(value, locale)]).sort((first, second) => collator.compare(first[1], second[1]));
  }
  const filters = [
    selectFilter('kind', 'Format', 'All formats', options('kind', kindLabel), locale),
    selectFilter('origin', 'Type', 'All types', options('origin', originLabel), locale),
  ].join('');
  return `<form class="archive-filters archive-search-form" role="search" data-archive-search-form hidden>
    <div class="archive-search-main">
      <label for="archive-search">${escape(archiveText('Search the Archives', locale))}
        <span class="archive-input">${brandIcon('search', { size: 18 })}<input type="search" id="archive-search" name="q" enterkeyhint="search" placeholder="${escape(archiveText('Title, creator, or place', locale))}"></span>
      </label>
      ${filters ? `<details class="archive-search-options">
        <summary>${escape(archiveText('Filters', locale))}</summary>
        <div>${filters}</div>
      </details>` : ''}
      <button type="button" class="archive-clear" data-archive-clear hidden>${escape(archiveText('Clear filters', locale))}</button>
    </div>
  </form>`;
}

function catalogue(works, locale) {
  if (!works.length) return '';
  return `<section class="archive-section archive-catalogue" id="browse" aria-labelledby="archive-browse-title" data-archive-catalogue>
    <div class="archive-section-header">
      <h2 id="archive-browse-title" tabindex="-1">${escape(archiveText('Browse the Archives', locale))}</h2>
      <p class="archive-result-count" aria-live="polite" data-archive-status lang="${escape(locale)}" data-match-one="${escape(archiveText('{count} result', locale))}" data-match-many="${escape(archiveText('{count} results', locale))}" data-batch="${escape(archiveText('Showing {visible} of {count} results', locale))}" hidden></p>
    </div>
    <ul class="archive-work-grid">${works.map(work => workCard(work, locale, true)).join('')}</ul>
    <p class="archive-empty" data-archive-empty hidden>${escape(archiveText('No works match these filters.', locale))}</p>
    <button type="button" class="archive-button archive-show-more" data-archive-more hidden>${escape(archiveText('Show more', locale))} <span aria-hidden="true">↓</span></button>
  </section>`;
}

function filmSpotlight(work, locale) {
  const image = artPath(work.editorial?.spotlightImage || work.image);
  const duration = workDuration(work);
  return `<a class="archive-spotlight" href="${escape(archiveWorkPath(work.id, locale))}">
    ${image ? `<span class="archive-spotlight-media">${art(image, { eager: true })}</span>` : ''}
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
  'azeroth-housing-soundtrack', 'student-art-contest-2025', 'li-lis-travel-journal',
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
  const title = archiveText(collection.title, locale);
  const summary = archiveText(collection.description, locale);
  const works = archiveWorksForCollection(collection.id);
  return renderPage({
    origin, locale, path: archiveCollectionPath(collection.id, DEFAULT_LOCALE), title, summary,
    image: collection.image,
    linkedData: archiveBrowseData({
      origin, locale, path: archiveCollectionPath(collection.id), title, description: summary, image: collection.image, works,
    }),
    body: `<header class="archive-collection-head">
      <div class="archive-shell archive-collection-head-layout">
        <div>
          ${breadcrumbs([{ title }], locale)}
          <h1>${escape(title)}</h1>
          <p>${escape(summary)}</p>
          ${catalogueFilters(works, locale)}
          ${collectionNav(availableCollections, locale, collection.id)}
          ${collection.id === 'community' ? `<div class="archive-actions">
            ${action(localizePath('/archives/submit/', locale), archiveText('Suggest a work', locale))}
            ${action(localizePath('/gallery/', locale), archiveText('Browse the Gallery', locale), { icon: 'palette' })}
            ${action(localizePath('/community/', locale), archiveText('Community directory', locale), { icon: 'globe' })}
          </div>` : ''}
        </div>
        ${artPath(collection.image) ? `<div class="archive-collection-portrait">${art(collection.image, { eager: true })}</div>` : ''}
      </div>
    </header>
    <div class="archive-shell">${catalogue(works, locale)}</div>`,
  });
}

function detailContents(links, locale, label = 'On this page') {
  if (!links.length) return '';
  return `<nav class="archive-detail-contents" aria-label="${escape(archiveText(label, locale))}">
    <p>${escape(archiveText(label, locale))}</p>
    <ul>${links.map(({ id, label: text, lang }) => `<li><a href="#${escape(id)}"${lang ? ` lang="${escape(lang)}"` : ''}>${escape(text)}</a></li>`).join('')}</ul>
  </nav>`;
}

function detailImage(image, { alt = '', position = '', caption = '', eager = false } = {}) {
  const source = artPath(image);
  if (!source) return '';
  const validPosition = /^(?:(?:100|[1-9]?[0-9])%|center|left|right|top|bottom)(?: (?:(?:100|[1-9]?[0-9])%|center|left|right|top|bottom))?$/.test(position);
  return `<figure class="archive-detail-figure">
    <div><img src="${escape(source)}" alt="${escape(alt)}"${validPosition ? ` style="object-position: ${escape(position)}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></div>
    ${caption ? `<figcaption lang="en">${escape(caption)}</figcaption>` : ''}
  </figure>`;
}

function exhibitStops(exhibit, locale) {
  return exhibit.steps.flatMap((step, index) => {
    const work = archiveWorkById.get(step.workId);
    const title = tr(step.title || work?.title || '', locale);
    const description = tr(step.description || work?.description || '', locale);
    const href = work ? archiveWorkPath(work.id, locale) : linkUrl(step.href, locale);
    return title && href ? [{ id: `archive-stop-${index + 1}`, work, title, description, href }] : [];
  });
}

function exhibitStep({ id, work, title, description, href }, index, locale) {
  const kind = work ? kindLabel(work.kind, locale) : archiveText('View on the atlas', locale);
  const thumbnail = detailImage(work?.image, { position: work?.imagePosition });
  return `<li id="${id}">
    <article class="archive-stop archive-stop-editorial${thumbnail ? ' archive-stop-illustrated' : ''}">
      <span class="archive-stop-marker" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
      <div class="archive-stop-copy">
        <p class="archive-stop-format">${brandIcon(work ? archiveKindIcon(work.kind) : 'pin', { size: 15 })}${escape(kind)}${work?.year ? ` <span aria-hidden="true">·</span> ${escape(work.year)}` : ''}</p>
        <h2><a href="${escape(href)}">${escape(title)} <span aria-hidden="true">→</span></a></h2>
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
          ${detailImage(exhibit.image, { eager: true })}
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
    work.year && ['Release year', work.year],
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
      ? `<a href="${escape(archiveWorkPath(item.id, locale))}"><span>${escape(archiveText(label, locale))}</span><strong>${escape(archiveText(item.title, locale))}</strong></a>`
      : '').join('')}
  </nav>`;
}

function workNotes(work) {
  return (work.editorial?.sections || []).filter(section => section.title && section.text)
    .map((section, index) => ({ ...section, id: `archive-note-${/^[a-z0-9-]+$/.test(section.id) ? section.id : index + 1}` }));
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
  const actions = (work.destinations || []).map(destination => {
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
  const exhibits = archiveExhibits.filter(exhibit => work.editorial?.exhibitIds?.includes(exhibit.id)
    || exhibit.steps.some(step => step.workId === work.id));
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
  const image = detailImage(work.image, {
    alt: work.imageAlt, position: work.imagePosition, caption: work.imageCaption && archiveText(work.imageCaption, locale), eager: true,
  });
  const contents = [
    !notes.length && metadata && { id: 'archive-overview', label: archiveText('About this work', locale) },
    ...notes.map(note => ({ id: note.id, label: note.title, lang: note.language })),
    places && { id: 'archive-map', label: archiveText('On the map', locale) },
    issueLinks && { id: 'archive-issues', label: archiveText('Issue navigation', locale) },
    exhibits.length > 0 && { id: 'archive-in-exhibit', label: archiveText('Continue the exhibit', locale) },
    related.length > 0 && { id: 'archive-related-works', label: archiveText('Related works', locale) },
  ].filter(Boolean);
  return renderPage({
    origin, locale, path: archiveWorkPath(work.id, DEFAULT_LOCALE), title, summary: intro, image: work.image,
    linkedData: archiveWorkData({
      origin, locale, path: archiveWorkPath(work.id), title, description: intro,
      work, collection, image: work.image,
    }),
    body: `<article class="archive-detail-record"${video ? ' data-archive-player' : ''}>
      <header class="archive-record archive-record-v2">
        <div class="archive-shell">
          ${breadcrumb}
          <div class="archive-record-lead${image ? ' archive-record-illustrated' : ''}">
            <div class="archive-record-heading">
              <p class="archive-work-kind">${[kindLabel(work.kind, locale), work.origin && originLabel(work.origin, locale), work.year].filter(Boolean).map(escape).join(' · ')}</p>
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
          ${editorial || metadata || issueLinks || creator ? `<div class="archive-reading-main">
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
          <ul class="archive-work-grid">${related.map(item => workCard(item, locale)).join('')}</ul></section>` : ''}
      </div>
    </article>`,
  });
}
