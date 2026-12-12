import { audioTourCategories, audioTours, audioTourVoices, voiceForTour } from '../src/audio-tours-data.js';
import { orderedAudioTours } from '../src/audio-tours.js';
import { presentationForTour, recommendedBooksForTour, tourFallbackArt } from '../src/audio-tour-stage.js';
import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localeFlagSvg, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import { amazonListing, atlasRootPath, audibleListing, storeDigitalPath, tourPath, toursPath } from '../src/library-paths.js';
import { raidResourceLinks } from '../src/raid-resource-links.js';
import { socialDestination, socialPath } from '../src/social-catalog.js';
import { archiveContextForPath, renderArchiveExhibitLink } from './archive-destination-context.js';
import { formatTemplate, renderCataloguePage } from './catalogue-page.js';
import { booksById } from './library-catalog.js';
import { productionOrigin, socialCardHeight, socialCardWidth } from './social-pages.js';

export const toursById = new Map(audioTours.map(tour => [tour.id, tour]));
export const tourPaths = [toursPath, ...audioTours.map(tour => tourPath(tour.id))];
export const tourCards = [undefined, ...audioTours];

const orderedPlaylist = orderedAudioTours(audioTours);

export function relatedToursFor(tour, count = 3) {
  if (!tour || !orderedPlaylist.length) return [];
  const idx = orderedPlaylist.findIndex(item => item.id === tour.id);
  const forward = idx >= 0
    ? [...orderedPlaylist.slice(idx + 1), ...orderedPlaylist.slice(0, idx)]
    : orderedPlaylist.filter(item => item.id !== tour.id);
  return forward.slice(0, count);
}

const totalAudioChapters = audioTours.reduce((sum, tour) => sum + tour.stops.length, 0);

export function tourSocialImagePath(tour) {
  return `/social/tours/${tour ? tour.id : 'index'}.png`;
}

export function tourForPath(path) {
  const match = /^\/tours\/([a-z0-9-]+)\/?$/.exec(path);
  return match ? toursById.get(match[1]) : undefined;
}

const cardByPath = new Map(tourCards.map(tour => [tourSocialImagePath(tour), tour]));
export function tourCardForPath(path) {
  return cardByPath.has(path) ? { found: true, tour: cardByPath.get(path) } : { found: false, tour: undefined };
}

export function tourAtlasLaunchHref(tour, stop = null, locale = DEFAULT_LOCALE) {
  const targetStop = stop || tour.stops[0];
  const dest = targetStop?.route ? socialDestination(targetStop.route) : null;
  const basePath = dest ? socialPath(dest) : atlasRootPath;
  const localized = localizePath(basePath, locale);
  const params = new URLSearchParams({ tour: tour.id, autoplay: '1' });
  if (stop) params.set('stop', stop.id);
  return `${localized}?${params.toString()}`;
}

function stopZoneHref(stop, locale = DEFAULT_LOCALE) {
  const dest = stop?.route ? socialDestination(stop.route) : null;
  return localizePath(dest ? socialPath(dest) : atlasRootPath, locale);
}

function categoryLabel(category, locale = DEFAULT_LOCALE) {
  const entry = audioTourCategories.find(item => item.id === category);
  return tr(entry ? entry.label : 'Audio Tour', locale);
}

function tourIsoDuration(tour) {
  if (Number.isFinite(tour.durationSeconds) && tour.durationSeconds > 0) {
    const mins = Math.floor(tour.durationSeconds / 60);
    const secs = Math.round(tour.durationSeconds % 60);
    return `PT${mins ? `${mins}M` : ''}${secs || !mins ? `${secs}S` : ''}`;
  }
  const match = /([\d.]+)\s*min/i.exec(tour.durationLabel || '');
  if (match) {
    const totalSeconds = Math.round(parseFloat(match[1]) * 60);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `PT${mins ? `${mins}M` : ''}${secs ? `${secs}S` : ''}`;
  }
  const fallbackMins = Math.max(1, Math.round((tour.stops?.length || 1) * 0.75));
  return `PT${fallbackMins}M`;
}

function trimMetaDesc(text, maxLen = 158) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  return (cut.slice(0, cut.lastIndexOf(' ')) || cut).replace(/[,;:\s]+$/, '') + '…';
}

function tourHead(origin, tour, locale = DEFAULT_LOCALE) {
  const basePath = tour ? tourPath(tour.id) : toursPath;
  const localized = localizePath(basePath, locale);
  const canonical = new URL(localized, origin).href;
  const homeUrl = new URL(localizePath('/', locale), origin).href;
  const toursIndexUrl = new URL(localizePath(toursPath, locale), origin).href;
  const image = new URL(tourSocialImagePath(tour), origin).href;
  const voice = tour ? voiceForTour(tour) : null;

  const title = tour
    ? formatTemplate('tours.meta.tourTitle', '{title} · Audio Tour · WoWCosmos', { title: tr(tour.title, locale) }, locale)
    : formatTemplate('tours.meta.indexTitle', 'Narrated Audio Tours · WoWCosmos', undefined, locale);

  const description = trimMetaDesc(tour
    ? `${tr(tour.summary, locale)} ${formatTemplate('tours.meta.tourByline', 'Narrated by {narrator} ({duration}). Launch directly into the interactive WoWCosmos atlas.', { narrator: voice.shortName, duration: tr(tour.durationLabel, locale) }, locale)}`
    : formatTemplate(
        'tours.meta.indexDescription',
        'Explore {count} narrated World of Warcraft Audio Tours across {chapters} chapters. Relive every Expansion Story, Character Saga & Chronicle on the atlas.',
        { count: audioTours.length, chapters: totalAudioChapters },
        locale,
      ));

  const keywords = tour
    ? formatTemplate(
        'tours.meta.tourKeywords',
        '{title}, World of Warcraft audio tour, Warcraft lore, {region}, WoWCosmos',
        { title: tr(tour.title, locale), region: tr(tour.regionLabel, locale) },
        locale,
      )
    : formatTemplate(
        'tours.meta.indexKeywords',
        'World of Warcraft audio tours, Warcraft lore narration, Azeroth guided tours, WoW expansion stories, Warcraft character sagas, WoWCosmos',
        undefined,
        locale,
      );

  const imageAlt = tour
    ? formatTemplate('tours.meta.tourImageAlt', '{title}: Narrated Audio Tour on WoWCosmos', { title: tr(tour.title, locale) }, locale)
    : formatTemplate('tours.meta.indexImageAlt', 'WoWCosmos Narrated Audio Tours across Azeroth and the Great Dark Beyond', undefined, locale);

  const breadcrumbId = `${canonical}#breadcrumbs`;
  const breadcrumb = {
    '@type': 'BreadcrumbList',
    '@id': breadcrumbId,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'WoWCosmos', item: homeUrl },
      { '@type': 'ListItem', position: 2, name: tr('Audio Tours', locale), item: toursIndexUrl },
      ...(tour ? [{ '@type': 'ListItem', position: 3, name: tr(tour.title, locale), item: canonical }] : []),
    ],
  };

  const linkedData = tour
    ? {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': ['WebPage', 'ItemPage'],
            '@id': `${canonical}#webpage`,
            name: title,
            description,
            url: canonical,
            image,
            inLanguage: locale,
            breadcrumb: { '@id': breadcrumbId },
            mainEntity: {
              '@type': 'AudioObject',
              name: tr(tour.title, locale),
              description: tr(tour.summary, locale),
              contentUrl: new URL(tour.stops[0].audio, origin).href,
              thumbnailUrl: image,
              duration: tourIsoDuration(tour),
              encodingFormat: 'audio/mpeg',
              inLanguage: 'en',
              creator: { '@type': 'Organization', name: 'WoWCosmos' },
              contributor: { '@type': 'Person', name: voice.shortName },
            },
            hasPart: tour.stops.map((stop, index) => ({
              '@type': 'CreativeWork',
              position: index + 1,
              name: tr(stop.title, locale),
              about: { '@type': 'Place', name: tr(stop.placeName, locale) },
              url: new URL(stopZoneHref(stop, locale), origin).href,
            })),
            isPartOf: { '@type': 'WebSite', name: 'WoWCosmos', url: homeUrl },
          },
          breadcrumb,
        ],
      }
    : {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            '@id': `${canonical}#webpage`,
            name: title,
            description,
            url: canonical,
            image,
            inLanguage: locale,
            breadcrumb: { '@id': breadcrumbId },
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: audioTours.length,
              itemListElement: audioTours.map((item, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: tr(item.title, locale),
                url: new URL(tourPath(item.id, locale), origin).href,
              })),
            },
            isPartOf: { '@type': 'WebSite', name: 'WoWCosmos', url: homeUrl },
          },
          breadcrumb,
        ],
      };

  const meta = (attr, name, value) => `  <meta ${attr}="${name}" content="${escape(value)}">`;
  return [
    `<title>${escape(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'keywords', keywords),
    `  <link rel="canonical" href="${escape(canonical)}">`,
    ...alternateLinksHtml(basePath, origin),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', 'WoWCosmos'),
    ...ogLocaleMetaHtml(locale),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', canonical),
    meta('property', 'og:image', image),
    meta('property', 'og:image:type', 'image/png'),
    meta('property', 'og:image:width', String(socialCardWidth)),
    meta('property', 'og:image:height', String(socialCardHeight)),
    meta('property', 'og:image:alt', imageAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', imageAlt),
    `  <script type="application/ld+json">${JSON.stringify(linkedData).replaceAll('<', '\\u003c')}</script>`,
  ].join('\n');
}

function tourCardTile(tour, locale = DEFAULT_LOCALE) {
  const voice = voiceForTour(tour);
  const href = tourPath(tour.id, locale);
  const launchHref = tourAtlasLaunchHref(tour, null, locale);
  const thumb = tourSocialImagePath(tour);
  return `<li class="tour-card" data-tour-category="${escape(tour.category)}" data-tour-id="${escape(tour.id)}"
    data-tour-stops="${tour.stops.length}" data-tour-stop-ids="${escape(tour.stops.map(stop => stop.id).join(' '))}">
    <a class="tour-card-thumb" href="${escape(href)}" aria-label="${escape(tr(tour.title, locale))}">
      <img src="${escape(thumb)}" width="1200" height="630" alt="${escape(tr(tour.title, locale))}" loading="lazy" decoding="async">
    </a>
    <div class="tour-card-body">
      <div class="tour-card-top">
        <div class="tour-card-kicker">${escape(categoryLabel(tour.category, locale))}</div>
        <div class="tour-card-badges">
          <span class="tour-progress-badge" data-tour-progress data-label="${escape(formatTemplate('audio.heardProgress', '{heard} / {total} heard', { heard: '{heard}', total: '{total}' }, locale))}" hidden></span>
          <span class="tour-lang-badge" title="${escape(tr('English audio', locale))}">${localeFlagSvg('en')}<span>${escape(tr('English audio', locale))}</span></span>
        </div>
      </div>
      <h3 class="tour-card-title"><a href="${escape(href)}">${escape(tr(tour.title, locale))}</a></h3>
      <p class="tour-card-meta">${escape(voice.shortName)} · ${escape(tr(tour.durationLabel, locale))} · ${escape(tr(tour.regionLabel, locale))}</p>
      <p class="tour-card-summary">${escape(tr(tour.summary, locale))}</p>
      <div class="tour-card-actions">
        <a class="tour-card-launch" href="${escape(launchHref)}" rel="nofollow">
          <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M5.5 3.8v12.4L16 10 5.5 3.8Z"/></svg>
          ${escape(tr('Start in Atlas', locale))}
        </a>
        <a class="tour-card-details" href="${escape(href)}">${escape(tr('Tour Details', locale))}</a>
      </div>
    </div>
  </li>`;
}

function renderToursIndex(locale = DEFAULT_LOCALE) {
  return `
    <header class="tours-hero">
      <div class="tours-hero-inner tours-hero-inner--index">
        <div>
          <p class="tours-kicker">
            <span class="tours-wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
            ${escape(tr('Guided Atlas Narration', locale))}
          </p>
          <h1>${escape(tr('Narrated Audio Tours of Azeroth', locale))}</h1>
          <p class="tours-lead">${escape(tr('Sit back as the WoWCosmos atlas flies chapter by chapter through every World of Warcraft Expansion Story, Character Saga, World Chronicle, and Raid Lore Tour, complete with voiced narration, original themes, and live synchronized transcripts.', locale))}</p>
          <div class="tours-meta-row tours-meta-row--centered">
            <span class="tours-meta-pill"><strong>${audioTours.length}</strong> ${escape(tr('Audio Tours', locale))}</span>
            <span class="tours-meta-pill"><strong>${totalAudioChapters}</strong> ${escape(tr('Voiced Chapters', locale))}</span>
            <span class="tours-meta-pill"><strong>${Object.keys(audioTourVoices).length}</strong> ${escape(tr('Storytellers', locale))}</span>
            <span class="tours-meta-pill tours-lang-pill">${localeFlagSvg('en')}<span>${escape(tr('English audio', locale))}</span></span>
          </div>
        </div>
      </div>
    </header>
    <section class="tours-section" aria-label="${escape(tr('Audio Tour Catalogue', locale))}">
      <div class="tours-controls">
        <div class="tours-filters" role="group" aria-label="${escape(tr('Filter audio tours', locale))}">
          ${audioTourCategories.map((cat, index) => `
            <button type="button" class="tours-filter-btn" data-tour-filter="${escape(cat.id)}" aria-pressed="${index === 0 ? 'true' : 'false'}">${escape(tr(cat.label, locale))}</button>
          `).join('')}
        </div>
        <label class="tours-search">
          <span class="tours-search-icon" aria-hidden="true">⌕</span>
          <input
            type="search"
            class="tours-search-input"
            data-tour-search
            placeholder="${escape(tr('Search tours, heroes, or expansions...', locale))}"
            aria-label="${escape(tr('Search audio tours', locale))}"
          >
        </label>
      </div>
      <ul class="tours-grid">
        ${audioTours.map(tour => tourCardTile(tour, locale)).join('')}
      </ul>
      <p class="tours-empty" data-tour-empty hidden>${escape(tr('No audio tours match your search.', locale))}</p>
    </section>
  `;
}

function renderCompanionBooksShelf(tour, locale = DEFAULT_LOCALE) {
  const recommended = recommendedBooksForTour(tour.id, locale);
  const cards = recommended.map(rec => {
    const fullBook = booksById.get(rec.id);
    if (!fullBook) return '';
    const amazon = amazonListing(fullBook, locale);
    const audible = audibleListing(fullBook, locale);
    const authors = Array.isArray(fullBook.authors) && fullBook.authors.length
      ? fullBook.authors.join(', ')
      : '';
    return `
      <li class="tour-book-card">
        <a class="tour-book-cover" href="${escape(rec.href)}" aria-label="${escape(tr(fullBook.title, locale))}">
          <img src="${escape(rec.cover)}" width="128" height="192" alt="${escape(tr(fullBook.title, locale))}" loading="lazy" decoding="async">
        </a>
        <div class="tour-book-body">
          <h3 class="tour-book-title"><a href="${escape(rec.href)}">${escape(tr(fullBook.title, locale))}</a></h3>
          ${authors ? `<p class="tour-book-author">${escape(authors)}</p>` : ''}
          <div class="tour-book-actions">
            ${amazon ? `<a class="tour-book-cta tour-book-cta--amazon" href="${escape(amazon.url)}" target="_blank" rel="sponsored noopener noreferrer">${escape(amazon.label)} <span aria-hidden="true">↗</span></a>` : ''}
            ${audible ? `<a class="tour-book-cta tour-book-cta--audible" href="${escape(audible.url)}" target="_blank" rel="sponsored noopener noreferrer">${brandIcon('headphones', { size: 15 })} ${escape(audible.label)} <span aria-hidden="true">↗</span></a>` : ''}
          </div>
        </div>
      </li>`;
  }).filter(Boolean);

  if (!cards.length) return '';

  return `
    <section class="tours-section tours-books-section" aria-labelledby="companion-books-heading">
      <div class="tours-section-head">
        <div>
          <h2 id="companion-books-heading">${escape(tr('Complete the Story · Companion Books & Audiobooks', locale))}</h2>
          <p class="tours-section-sub">${escape(tr('Read or listen to the official Warcraft novels and chronicles behind this tour.', locale))}</p>
        </div>
      </div>
      <ul class="tour-books-grid">
        ${cards.join('')}
      </ul>
      <p class="tour-books-disclosure">${escape(tr('As an Amazon Associate we earn from qualifying purchases.', locale))}</p>
    </section>`;
}

function renderTourDetail(tour, locale = DEFAULT_LOCALE) {
  const voice = voiceForTour(tour);
  const firstStop = tour.stops[0];
  const launchHref = tourAtlasLaunchHref(tour, null, locale);
  const indexHref = localizePath(toursPath, locale);
  const presentation = presentationForTour(tour.id);
  const backdropArt = tourFallbackArt[tour.id]?.src || '';
  const hasCutout = Boolean(presentation.cutout);
  const cutoutLayout = presentation.cutoutLayout === 'wide' ? 'wide' : 'tall';
  const heroStyle = `--tour-accent: ${presentation.accent}; --tour-glow: ${presentation.glow};`;
  const related = relatedToursFor(tour, 3);
  const raidResources = raidResourceLinks(tour.raidId, locale);
  const { exhibit } = archiveContextForPath(tourPath(tour.id));

  return `
    <header class="tours-hero tours-hero--detail${hasCutout ? ' tours-hero--has-character' : ''}" style="${escape(heroStyle)}">
      ${backdropArt ? `<div class="tours-hero-backdrop" aria-hidden="true">
        <img src="${escape(backdropArt)}" width="1280" height="720" alt="" fetchpriority="high" decoding="async">
      </div>` : ''}
      <div class="tours-hero-inner${hasCutout ? ' tours-hero-inner--character' : ' tours-hero-inner--art'}">
        <div class="tours-hero-copy">
          <nav class="tours-breadcrumb" aria-label="${escape(tr('Breadcrumb', locale))}">
            <a href="${escape(localizePath('/', locale))}">WoWCosmos</a>
            <span aria-hidden="true">›</span>
            <a href="${escape(indexHref)}">${escape(tr('Audio Tours', locale))}</a>
            <span aria-hidden="true">›</span>
            <span aria-current="page">${escape(tr(tour.title, locale))}</span>
          </nav>
          <p class="tours-kicker">
            <span class="tours-wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
            ${escape(categoryLabel(tour.category, locale))}
          </p>
          <h1>${escape(tr(tour.title, locale))}</h1>
          <p class="tours-lead">${escape(tr(tour.summary, locale))}</p>
          <div class="tours-meta-row">
            <span class="tours-meta-pill">${escape(tr('Narrator', locale))}: <strong>${escape(voice.shortName)}</strong> (${escape(tr(voice.accent, locale))})</span>
            <span class="tours-meta-pill"><strong>${escape(tr(tour.durationLabel, locale))}</strong></span>
            <span class="tours-meta-pill">${escape(tr(tour.regionLabel, locale))}</span>
            <span class="tours-meta-pill tours-lang-pill">${localeFlagSvg('en')}<span>${escape(tr('English audio', locale))}</span></span>
          </div>
          <div class="tours-actions">
            <a class="tours-cta-primary" href="${escape(launchHref)}" rel="nofollow">
              <svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M5.5 3.8v12.4L16 10 5.5 3.8Z"/></svg>
              ${escape(tr('Start Audio Tour in Atlas', locale))}
            </a>
            <a class="tours-cta-secondary" href="#chapters">${escape(tr('Browse Chapters', locale))} (${tour.stops.length})</a>
            ${renderArchiveExhibitLink(exhibit, locale)}
          </div>
          <div class="tours-preview-bar" data-tour-preview="${escape(firstStop.audio)}" data-tour-id="${escape(tour.id)}">
            <button type="button" class="tours-preview-btn" data-preview-play aria-pressed="false" aria-label="${escape(tr('Play chapter preview', locale))}"
              data-pause-label="${escape(tr('Pause', locale))}">
              <svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M5.5 3.8v12.4L16 10 5.5 3.8Z"/></svg>
            </button>
            <div class="tours-preview-info">
              <div class="tours-preview-label">
                <strong>${escape(tr('Preview Chapter 1', locale))}: ${escape(tr(firstStop.title, locale))}</strong>
                <span class="tours-preview-time" data-preview-time>0:00 / 0:00</span>
              </div>
              <input class="tours-preview-range" data-preview-range type="range" min="0" max="1000" value="0" aria-label="${escape(tr('Seek chapter preview', locale))}" disabled>
              <p class="tours-preview-status" data-preview-status role="status" data-loading-label="${escape(tr('Loading audio…', locale))}" data-error-label="${escape(tr('Preview unavailable. Try again.', locale))}"></p>
            </div>
          </div>
          ${tour.category === 'expansion-story' ? `
          <p class="tours-gametime-row">
            <a class="tours-gametime-link" href="${escape(localizePath(storeDigitalPath, locale))}">
              ${escape(tr('Returning to Azeroth? Compare 60-Day Game Time', locale))} <span aria-hidden="true">→</span>
            </a>
          </p>` : ''}
        </div>
        ${hasCutout ? `<div class="tours-hero-character tours-hero-character--${escape(cutoutLayout)}">
          <img src="${escape(presentation.cutout)}" alt="${escape(tr(presentation.cutoutAlt || tour.title, locale))}" fetchpriority="high" decoding="async">
        </div>` : ''}
      </div>
    </header>
    <section class="tours-section" id="chapters">
      <div class="tours-section-head">
        <div>
          <h2>${escape(tr('Chapter Itinerary', locale))}</h2>
          <p class="tours-section-sub">${escape(tr('Launch the full tour from Chapter 1 or jump straight into any stop on the interactive atlas.', locale))}</p>
        </div>
      </div>
      <ol class="tour-chapters">
        ${tour.stops.map((stop, index) => `
          <li class="tour-chapter">
            <div class="tour-chapter-num" aria-hidden="true">${index + 1}</div>
            <div>
              ${stop.eraLabel ? `<p class="tour-chapter-era">${escape(tr(stop.eraLabel, locale))}</p>` : ''}
              <h3 class="tour-chapter-title">${escape(tr(stop.title, locale))}</h3>
              <p class="tour-chapter-place">${escape(tr(stop.placeName, locale))}</p>
              <p class="tour-chapter-excerpt">${escape(tr(stop.narration, locale))}</p>
            </div>
            <div class="tour-chapter-links">
              <a class="tour-chapter-play" href="${escape(tourAtlasLaunchHref(tour, stop, locale))}" rel="nofollow">
                <svg viewBox="0 0 20 20" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M5.5 3.8v12.4L16 10 5.5 3.8Z"/></svg>
                ${escape(tr('Play in Atlas', locale))}
              </a>
              <a class="tour-chapter-zone" href="${escape(stopZoneHref(stop, locale))}">${escape(tr(tour.category === 'raid-chronicle' && index > 0 ? 'Explore Raid Map' : 'Explore Zone', locale))} →</a>
            </div>
          </li>
        `).join('')}
      </ol>
    </section>
    ${raidResources ? `
    <section class="tours-section" aria-labelledby="tour-models-heading">
      <div class="tours-section-head">
        <h2 id="tour-models-heading">${escape(tr('3D Models', locale))}</h2>
        <a class="tours-cta-secondary" href="${escape(raidResources.atlasHref)}">${escape(tr('Raid Map', locale))}</a>
      </div>
      <div class="tours-actions">
        ${raidResources.models.map(model => `<a class="tours-cta-secondary" href="${escape(model.href)}">${escape(model.label)}</a>`).join('')}
      </div>
    </section>` : ''}
    ${renderCompanionBooksShelf(tour, locale)}
    ${related.length ? `
    <section class="tours-section">
      <div class="tours-section-head">
        <div>
          <h2>${escape(tr('More Audio Tours', locale))}</h2>
          <p class="tours-section-sub">${escape(tr('Continue your journey across Azeroth and the cosmos.', locale))}</p>
        </div>
        <a class="tours-cta-secondary" href="${escape(indexHref)}">${escape(tr('All Audio Tours', locale))} →</a>
      </div>
      <ul class="tours-grid">
        ${related.map(item => tourCardTile(item, locale)).join('')}
      </ul>
    </section>` : ''}
  `;
}

export function renderToursPage(origin = productionOrigin, tour = undefined, locale = DEFAULT_LOCALE) {
  const basePath = tour ? tourPath(tour.id) : toursPath;
  return renderCataloguePage({
    page: 'Audio Tours',
    basePath,
    locale,
    head: tourHead(origin, tour, locale),
    assets: '<link rel="stylesheet" href="/src/brand-icons.css">\n  <link rel="stylesheet" href="/src/tours.css">\n  <script type="module" src="/src/tours-preview.js"></script>',
    body: tour ? renderTourDetail(tour, locale) : renderToursIndex(locale),
  });
}
