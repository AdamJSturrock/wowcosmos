import {
  archiveCollections, archiveCollectionPath, archiveExhibits, archiveExhibitPath,
  archivesPath, archiveWorkById, archiveWorkPath, archiveWorks, archiveWorksForCollection,
} from '../src/archives-catalog.js';
import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import { archiveKindIcon, archiveText, kindLabel, originLabel } from '../src/archives-copy.js';
import { renderCataloguePage } from './catalogue-page.js';

const archiveArt = '/src/store-library-banner.webp';
const archiveSocialArt = '/brand/social/library-archive.jpg';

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
    <meta property="og:type" content="website">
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
    assets: '<link rel="stylesheet" href="/src/archives.css"><script type="module" src="/src/archives-page.js"></script>',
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
  return `<li><a class="archive-exhibit-card" href="${escape(archiveExhibitPath(exhibit.id, locale))}">
    ${art(exhibit.image)}
    <div class="archive-exhibit-copy">
      <h3>${escape(tr(exhibit.title, locale))}</h3>
      <p>${escape(tr(exhibit.description, locale))}</p>
      <span class="archive-arrow" aria-hidden="true">↗</span>
    </div>
  </a></li>`;
}

function collectionCard(collection, locale) {
  return `<li><a class="archive-collection-card" href="${escape(archiveCollectionPath(collection.id, locale))}">
    <span class="archive-collection-icon">${brandIcon(archiveKindIcon(collection.kinds[0]), { size: 24 })}</span>
    <div><h3>${escape(archiveText(collection.title, locale))}</h3><p>${escape(archiveText(collection.description, locale))}</p></div>
    <span class="archive-arrow" aria-hidden="true">↗</span>
  </a></li>`;
}

function workCard(work, locale, filter = false) {
  const { id, kind, origin, series, credit, year, places = [] } = work;
  const title = tr(work.title, locale);
  const summary = tr(work.description, locale);
  const displayKind = kindLabel(kind, locale);
  const displayOrigin = origin ? originLabel(origin, locale) : '';
  const index = [title, displayKind, displayOrigin, series, credit, year, summary, ...places.map(place => place.label || place.id.replaceAll('-', ' '))]
    .filter(Boolean).join(' ');
  return `<li${filter ? ` data-archive-item data-kind="${escape(kind)}" data-origin="${escape(origin || '')}" data-search="${escape(index)}"` : ''}>
    <a class="archive-work-card" data-format="${escape(kind)}" href="${escape(archiveWorkPath(id, locale))}">
      <span class="archive-work-icon">${brandIcon(archiveKindIcon(kind), { size: 20 })}</span>
      <span class="archive-work-caption">
        <span class="archive-work-kind">${[displayKind, displayOrigin].filter(Boolean).map(escape).join(' · ')}</span>
        <span class="archive-work-title">${escape(title)}</span>
        <span class="archive-work-summary">${escape(summary)}</span>
      </span>
      <span class="archive-arrow" aria-hidden="true">↗</span>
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

function catalogue(works, locale, { title = '' } = {}) {
  if (!works.length) return '';
  const collator = new Intl.Collator(locale);
  function options(key, label) {
    return [...new Set(works.map(work => work[key]).filter(Boolean))]
      .map(value => [value, label(value, locale)]).sort((first, second) => collator.compare(first[1], second[1]));
  }
  return `<section class="archive-section archive-catalogue" id="browse" ${title ? 'aria-labelledby="archive-browse-title"' : `aria-label="${escape(archiveText('Browse the Archives', locale))}"`} data-archive-catalogue>
    ${title ? `<h2 id="archive-browse-title">${escape(archiveText(title, locale))}</h2>` : ''}
    <form class="archive-filters" role="search" hidden>
      <label for="archive-search">${escape(archiveText('Search the Archives', locale))}
        <span class="archive-input">${brandIcon('search', { size: 18 })}<input type="search" id="archive-search" name="q" placeholder="${escape(archiveText('Title, creator, or place', locale))}"></span>
      </label>
      ${selectFilter('kind', 'Format', 'All formats', options('kind', kindLabel), locale)}
      ${selectFilter('origin', 'Type', 'All types', options('origin', originLabel), locale)}
      <button type="button" class="archive-clear" data-archive-clear hidden>${escape(archiveText('Clear filters', locale))}</button>
    </form>
    <p class="archive-result-count" aria-live="polite" data-archive-status lang="${escape(locale)}" data-match-one="${escape(archiveText('{count} result', locale))}" data-match-many="${escape(archiveText('{count} results', locale))}" hidden></p>
    <ul class="archive-work-grid">${works.map(work => workCard(work, locale, true)).join('')}</ul>
    <p class="archive-empty" data-archive-empty hidden>${escape(archiveText('No works match these filters.', locale))}</p>
  </section>`;
}

export function renderArchivesPage(origin, locale = DEFAULT_LOCALE) {
  const title = archiveText('Azeroth Archives', locale);
  const summary = archiveText('Follow Warcraft’s stories from the map to the page and screen. Explore official lore, fan films, and moments made by players.', locale);
  const collections = archiveCollections.filter(collection => archiveWorksForCollection(collection.id).length);
  const suggest = action(localizePath('/archives/submit/', locale), archiveText('Suggest a work', locale));
  const exhibits = archiveExhibits.filter(exhibit => exhibit.steps.length);
  return renderPage({
    origin, locale, path: archivesPath, title, summary,
    linkedData: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: title,
      description: summary,
      url: new URL(localizePath(archivesPath, locale), origin).href,
      inLanguage: locale,
      hasPart: collections.map(collection => ({
        '@type': 'CollectionPage',
        name: archiveText(collection.title, locale),
        url: new URL(archiveCollectionPath(collection.id, locale), origin).href,
      })),
    },
    body: `${hero({ title, summary, image: archiveArt, locale, actions: [
      exhibits.length ? action('#exhibits', archiveText('Explore exhibits', locale), { icon: 'compass-needle', primary: true }) : '',
      archiveWorks.length ? action('#browse', archiveText('Browse the Archives', locale), { icon: 'search', primary: !exhibits.length }) : '',
    ].join('') })}
      <div class="archive-shell">
        ${exhibits.length ? `<section class="archive-section" id="exhibits" aria-labelledby="archive-exhibits-title">
          <h2 id="archive-exhibits-title">${escape(archiveText('Featured exhibits', locale))}</h2>
          <ul class="archive-exhibit-grid">${exhibits.map(exhibit => exhibitCard(exhibit, locale)).join('')}</ul>
        </section>` : ''}
        ${collections.length ? `<section class="archive-section" aria-labelledby="archive-collections-title">
          <div class="archive-section-header">
            <h2 id="archive-collections-title">${escape(archiveText('Collections', locale))}</h2>
            ${suggest}
          </div>
          <ul class="archive-collection-grid">${collections.map(collection => collectionCard(collection, locale)).join('')}</ul>
        </section>` : ''}
        ${catalogue(archiveWorks, locale, { title: 'Browse the Archives' })}
      </div>`,
  });
}

export function renderArchiveCollectionPage(collection, origin, locale = DEFAULT_LOCALE) {
  const title = archiveText(collection.title, locale);
  const summary = archiveText(collection.description, locale);
  return renderPage({
    origin, locale, path: archiveCollectionPath(collection.id, DEFAULT_LOCALE), title, summary,
    image: collection.image,
    body: `${hero({
      title, summary, image: collection.image, locale, compact: true, breadcrumb: breadcrumbs([{ title }], locale),
      actions: collection.id === 'community'
        ? action(localizePath('/archives/submit/', locale), archiveText('Suggest a work', locale))
          + action(localizePath('/gallery/', locale), archiveText('Browse the Gallery', locale), { icon: 'palette' })
          + action(localizePath('/community/', locale), archiveText('Community directory', locale), { icon: 'globe' })
        : '',
    })}
      <div class="archive-shell">${catalogue(archiveWorksForCollection(collection.id), locale)}</div>`,
  });
}

function exhibitStep(step, locale) {
  const work = archiveWorkById.get(step.workId);
  const title = tr(step.title || work?.title || '', locale);
  const summary = tr(step.description || work?.description || '', locale);
  const href = work ? archiveWorkPath(work.id, locale) : linkUrl(step.href, locale);
  if (!title || !href) return '';
  return `<li>
    <article class="archive-stop">
      <span class="archive-stop-marker" aria-hidden="true">${brandIcon(work ? archiveKindIcon(work.kind) : 'pin', { size: 20 })}</span>
      <div class="archive-stop-copy">
        <h2><a href="${escape(href)}">${escape(title)} <span aria-hidden="true">↗</span></a></h2>
        ${summary ? `<p>${escape(summary)}</p>` : ''}
      </div>
    </article>
  </li>`;
}

export function renderArchiveExhibitPage(exhibit, origin, locale = DEFAULT_LOCALE) {
  const title = tr(exhibit.title, locale);
  const summary = tr(exhibit.description, locale);
  const others = archiveExhibits.filter(item => item.id !== exhibit.id && item.steps.length);
  return renderPage({
    origin, locale, path: archiveExhibitPath(exhibit.id, DEFAULT_LOCALE), title, summary, image: exhibit.image,
    body: `${hero({ title, summary, image: exhibit.image, locale, compact: true, breadcrumb: breadcrumbs([{ title }], locale) })}
      <div class="archive-shell">
        <ol class="archive-itinerary" role="list">${exhibit.steps.map(step => exhibitStep(step, locale)).join('')}</ol>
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
      ? `<a href="${escape(archiveWorkPath(item.id, locale))}"><span>${escape(archiveText(label, locale))}</span><strong>${escape(tr(item.title, locale))}</strong></a>`
      : '').join('')}
  </nav>`;
}

function videoMetadata(videoId, work, title, summary) {
  const date = work.published;
  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId ?? '') || !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(date ?? '')
    || Number.isNaN(Date.parse(date))) return undefined;
  const duration = work.durationSeconds;
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: title,
    description: summary,
    uploadDate: date,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    ...(Number.isInteger(duration) && duration > 0 ? { duration: `PT${duration}S` } : {}),
  };
}

export function renderArchiveWorkPage(work, origin, locale = DEFAULT_LOCALE) {
  const title = tr(work.title, locale);
  const summary = tr(work.description, locale);
  const collection = archiveCollections.find(item => item.kinds.includes(work.kind));
  const breadcrumb = breadcrumbs([
    ...(collection ? [{ title: archiveText(collection.title, locale), href: archiveCollectionPath(collection.id, locale) }] : []),
    { title },
  ], locale);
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
  const player = playerFacade(video, title, work.image, locale);
  const places = workPlaces(work.places || [], locale);
  const related = (work.relatedIds || []).map(id => archiveWorkById.get(id)).filter(Boolean);
  const exhibits = archiveExhibits.filter(exhibit => exhibit.steps.some(step => step.workId === work.id));
  const metadata = workMetadata(work, locale);
  const creator = work.creatorId && /^[a-z0-9-]+$/.test(work.creatorId)
    ? action(localizePath('/community/#creator-' + work.creatorId, locale), archiveText('Creator profile', locale), { icon: 'globe' })
    : '';
  const issueLinks = seriesNavigation(work, locale);
  return renderPage({
    origin, locale, path: archiveWorkPath(work.id, DEFAULT_LOCALE), title, summary, image: work.image,
    linkedData: videoMetadata(video?.videoId, work, title, summary),
    body: `<div class="archive-record">
      <div class="archive-shell">${breadcrumb}
        <div class="archive-record-layout${places ? '' : ' archive-record-single'}">
          <article class="archive-record-body">
            <header>
              <p class="archive-work-kind">${[kindLabel(work.kind, locale), work.origin && originLabel(work.origin, locale)].filter(Boolean).map(escape).join(' · ')}</p>
              <h1>${escape(title)}</h1>
              <p class="archive-record-summary">${escape(summary)}</p>
            </header>
            ${player || (artPath(work.image) ? `<div class="archive-record-art">${art(work.image, { eager: true })}</div>` : '')}
            ${actions || creator ? `<div class="archive-actions">${actions}${creator}</div>` : ''}
            ${metadata ? `<dl class="archive-metadata">${metadata}</dl>` : ''}
            ${issueLinks}
          </article>
          ${places}
        </div>
      </div>
    </div>
    <div class="archive-shell">
      ${exhibits.length ? `<section class="archive-section" aria-labelledby="archive-in-exhibit"><h2 id="archive-in-exhibit">${escape(archiveText('Continue the exhibit', locale))}</h2>
        <ul class="archive-exhibit-grid">${exhibits.map(exhibit => exhibitCard(exhibit, locale)).join('')}</ul></section>` : ''}
      ${related.length ? `<section class="archive-section" aria-labelledby="archive-related-works"><h2 id="archive-related-works">${escape(archiveText('Related works', locale))}</h2>
        <ul class="archive-work-grid">${related.map(item => workCard(item, locale)).join('')}</ul></section>` : ''}
    </div>`,
  });
}
