import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import { AUDIBLE_TRIAL_URL, bookPath, communityPath, libraryPath, videosPath } from '../src/library-paths.js';
import {
  creatorById, loreVideos, podcastCallout, videoCollections, videoCreators, videoTopics,
  youtubeThumbUrl, youtubeWatchUrl,
} from '../src/lore-videos.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import { booksById } from './library-catalog.js';
import { formatTemplate, renderCataloguePage } from './catalogue-page.js';

const playSvg = '<svg viewBox="0 0 68 48" width="60" height="42" aria-hidden="true"><path d="M66.52 7.74c-.78-2.93-2.49-5.41-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55c-2.93.78-4.63 3.26-5.42 6.19C.06 13.05 0 24 0 24s.06 10.95 1.48 16.26c.78 2.93 2.49 5.41 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55c2.93-.78 4.64-3.26 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z" fill="#181224e0"/><path d="M45 24 27 14v20" fill="#efc98e"/></svg>';
const audioIconSvg = '<svg class="library-audio-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13a8 8 0 0 1 16 0"/><rect x="2" y="13" width="4" height="7" rx="1.5"/><rect x="18" y="13" width="4" height="7" rx="1.5"/></svg>';

const atlasPlaceById = new Map();
for (const entry of canonicalSocialEntries()) {
  if (!entry.placeId) continue;
  const existing = atlasPlaceById.get(entry.placeId);
  if (!existing || (existing.edition !== 'retail' && entry.edition === 'retail')) {
    atlasPlaceById.set(entry.placeId, {
      title: entry.title,
      path: socialPath(entry),
      edition: entry.edition,
    });
  }
}

function placeLinksMarkup(placeIds = [], locale = DEFAULT_LOCALE) {
  const places = placeIds.map(id => atlasPlaceById.get(id)).filter(Boolean).slice(0, 3);
  if (!places.length) return '';
  return `<div class="video-books video-places"><span>${escape(tr('Explore on Atlas', locale))} →</span>${places.map(place =>
    `<a href="${escape(localizePath(place.path, locale))}">${escape(tr(place.title, locale))}</a>`).join('')}</div>`;
}

function bookLinksMarkup(bookIds = [], locale = DEFAULT_LOCALE, hasPlaces = false) {
  const books = bookIds.map(id => booksById.get(id)).filter(Boolean);
  if (!books.length) return '';
  const styleAttr = hasPlaces ? ' style="margin-top: 6px; padding-top: 6px;"' : '';
  return `<div class="video-books"${styleAttr}><span>${escape(tr('Library', locale))}:</span>${books.map(book =>
    `<a href="${escape(localizePath(bookPath(book.id), locale))}">${escape(tr(book.title, locale))}</a>`).join('')}</div>`;
}

function videoCard(video, locale = DEFAULT_LOCALE) {
  const creator = creatorById.get(video.creator);
  const creatorName = creator ? tr(creator.name, locale) : video.creator;
  const seriesText = video.series ? tr(video.series, locale) : '';
  const summaryText = tr(video.summary, locale);
  const topicLabels = video.topics.map(id => {
    const match = videoTopics.find(([topicId]) => topicId === id);
    return match ? tr(match[1], locale) : id;
  });
  const searchTokens = [
    video.title, creatorName, creator?.name || '', seriesText, video.series || '', summaryText, video.summary,
    ...video.topics, ...topicLabels, ...video.places,
    ...(video.books || []).flatMap(id => {
      const book = booksById.get(id);
      return book ? [book.title, tr(book.title, locale)] : [];
    }),
  ].join(' ');
  const playAria = formatTemplate('videos.playAria', 'Play {title}', { title: video.title }, locale);
  const watchAria = formatTemplate('videos.watchYoutubeAria', 'Watch {title} on YouTube', { title: video.title }, locale);
  return `<li id="video-${escape(video.id)}" class="video-card"
    data-video-card
    data-creator="${escape(video.creator)}"
    data-collection="${escape(video.collection)}"
    data-topics="${escape(JSON.stringify(video.topics))}"
    data-search="${escape(searchTokens.toLowerCase())}">
    <div class="yt-facade" data-video-id="${escape(video.id)}" data-video-title="${escape(video.title)}">
      <button type="button" class="yt-play-button" aria-label="${escape(playAria)}">
        <img src="${escape(youtubeThumbUrl(video.id))}" alt="" width="480" height="360" loading="lazy" decoding="async">
        <span class="yt-play-badge">${playSvg}</span>
      </button>
      ${seriesText ? `<span class="video-series-badge">${escape(seriesText)}</span>` : ''}
    </div>
    <div class="video-card-copy">
      <div class="video-card-meta">
        <a class="video-creator-link" href="${escape(creator?.channelUrl || youtubeWatchUrl(video.id))}" target="_blank" rel="noopener noreferrer">${escape(creatorName)}</a>
        <a class="video-youtube-link" href="${escape(youtubeWatchUrl(video.id))}" target="_blank" rel="noopener noreferrer" aria-label="${escape(watchAria)}">YouTube ↗</a>
      </div>
      <h3>${escape(video.title)}</h3>
      <p class="video-summary">${escape(summaryText)}</p>
      ${placeLinksMarkup(video.places, locale)}
      ${bookLinksMarkup(video.books, locale, Boolean(video.places?.length))}
    </div>
  </li>`;
}

export function renderVideosPage(origin, locale = DEFAULT_LOCALE) {
  const url = new URL(localizePath(videosPath, locale), origin).href;
  const homeUrl = new URL(localizePath('/', locale), origin).href;
  const image = new URL('/social/videos.png', origin).href;
  const title = formatTemplate('videos.title', 'Warcraft Lore Videos · WoWCosmos', undefined, locale);
  const description = formatTemplate(
    'videos.description',
    'Watch official World of Warcraft expansion cinematic trailers, curated lore videos, and animated shorts from Blizzard, Nobbel87, PlatinumWoW, The Karazhan Library, Doronsmovies & Hirumaredx.',
    undefined,
    locale,
  );
  const keywords = formatTemplate(
    'videos.keywords',
    'World of Warcraft expansion trailers, WoW cinematic trailers, Warcraft lore videos, Warcraft animated shorts, Nobbel87, PlatinumWoW, Warcraft history, Azeroth lore, WoWCosmos',
    undefined,
    locale,
  );
  const imageAlt = formatTemplate(
    'videos.imageAlt',
    'Warcraft Lore Videos & Animated Shorts on WoWCosmos',
    undefined,
    locale,
  );
  const featured = loreVideos.find(video => video.featured) || loreVideos[0];
  const featuredCreator = creatorById.get(featured.creator);
  const featuredCreatorName = featuredCreator ? tr(featuredCreator.name, locale) : '';
  const localizedLibraryPath = localizePath(libraryPath, locale);
  const localizedCommunityPath = localizePath(communityPath, locale);

  const breadcrumbId = `${url}#breadcrumbs`;
  const listId = `${url}#videos`;
  const data = {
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
          { '@type': 'ListItem', position: 2, name: tr('Videos', locale), item: url },
        ],
      },
      {
        '@type': 'ItemList',
        '@id': listId,
        name: tr('Warcraft lore videos', locale),
        numberOfItems: loreVideos.length,
        itemListElement: loreVideos.map((video, index) => {
          const creator = creatorById.get(video.creator);
          const creatorName = creator ? tr(creator.name, locale) : video.creator;
          return {
            '@type': 'ListItem',
            position: index + 1,
            url: `${url}#video-${video.id}`,
            item: {
              '@type': 'VideoObject',
              name: video.title,
              description: tr(video.summary, locale),
              thumbnailUrl: youtubeThumbUrl(video.id),
              embedUrl: `https://www.youtube-nocookie.com/embed/${video.id}`,
              contentUrl: youtubeWatchUrl(video.id),
              author: {
                '@type': creator?.id === 'blizzard-official' ? 'Organization' : 'Person',
                name: creatorName,
              },
            },
          };
        }),
      },
    ],
  };

  const head = `<title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="keywords" content="${escape(keywords)}">
  <link rel="canonical" href="${escape(url)}">
${alternateLinksHtml(videosPath, origin).join('\n')}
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
  <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;

  const shelves = videoCollections.map(collection => ({
    ...collection,
    title: tr(collection.title, locale),
    description: tr(collection.description, locale),
    items: loreVideos.filter(video => video.collection === collection.id),
  })).filter(shelf => shelf.items.length);

  const heroLead = formatTemplate(
    'videos.heroLead',
    'Watch every official expansion cinematic trailer alongside verified lore timelines, animated breakdowns, novel recaps, and Blizzard shorts, linked directly to Azeroth’s map and the {libraryLink}.',
    { libraryLink: `<a href="${escape(localizedLibraryPath)}">${escape(tr('Warcraft Lore Library', locale))}</a>` },
    locale,
  );
  const spotlightLabel = formatTemplate(
    'videos.spotlightLabel',
    'Featured starting point · {creator}',
    { creator: featuredCreatorName },
    locale,
  );
  const featuredPlayAria = formatTemplate('videos.playAria', 'Play {title}', { title: featured.title }, locale);
  const statusCount = formatTemplate('videos.verifiedCount', '{count} verified videos', { count: loreVideos.length }, locale);
  const communityIntro = formatTemplate(
    'videos.communityIntro',
    'Looking for Twitch, X, YouTube profiles, WoW influencers, and top fan sites? {link}',
    {
      link: `<a href="${escape(localizedCommunityPath)}?role=lore" style="color: var(--gold); text-underline-offset: 3px;">${escape(tr('Explore the full Warcraft Community Hub →', locale))}</a>`,
    },
    locale,
  );

  return renderCataloguePage({
    page: 'Videos',
    basePath: videosPath,
    locale,
    head,
    assets: '<link rel="stylesheet" href="/src/videos.css"><script type="module" src="/src/videos-page.js"></script>',
    body: `<header class="videos-hero">
      <div class="videos-hero-grid">
        <div class="videos-hero-copy">
          <p class="videos-kicker">${escape(tr('Curated Lore Video Library', locale))}</p>
          <h1>${escape(tr('Warcraft lore videos', locale))}</h1>
          <p>${heroLead}</p>
          <nav aria-label="${escape(tr('Video collections', locale))}">${shelves.map(shelf => `<a href="#${escape(shelf.id)}">${escape(shelf.title)}</a>`).join('')}</nav>
        </div>
        <div class="videos-spotlight">
          <p class="videos-spotlight-label">${escape(spotlightLabel)}</p>
          <div class="yt-facade" data-video-id="${escape(featured.id)}" data-video-title="${escape(featured.title)}">
            <button type="button" class="yt-play-button" aria-label="${escape(featuredPlayAria)}">
              <img src="${escape(youtubeThumbUrl(featured.id))}" alt="" width="480" height="360" fetchpriority="high" decoding="async">
              <span class="yt-play-badge">${playSvg}</span>
            </button>
          </div>
          <h2>${escape(featured.title)}</h2>
          <p>${escape(tr(featured.summary, locale))}</p>
        </div>
      </div>
    </header>
    <div class="library-content videos-content">
      <section class="videos-controls" aria-label="${escape(tr('Filter lore videos', locale))}">
        <div class="videos-controls-top">
          <div class="library-search">
            <label for="videos-search">${escape(tr('Search videos, creators, zones, or books', locale))}</label>
            <input id="videos-search" type="search" placeholder="${escape(tr('e.g. Arthas, Stormwind, Old Gods, Nobbel87...', locale))}" autocomplete="off">
          </div>
          <label class="videos-select">
            <span>${escape(tr('Group by', locale))}</span>
            <select id="videos-group">
              <option value="collection">${escape(tr('Collections & playlists', locale))}</option>
              <option value="creator">${escape(tr('Creator', locale))}</option>
            </select>
          </label>
          <p class="library-count videos-status" role="status">${escape(statusCount)}</p>
        </div>
        <fieldset class="library-filters videos-creator-filters">
          <legend>${escape(tr('Creator', locale))}</legend>
          <button type="button" data-creator-filter="all" aria-pressed="true">${escape(tr('All creators', locale))}</button>
          ${videoCreators.map(creator => `<button type="button" data-creator-filter="${escape(creator.id)}" aria-pressed="false">${escape(tr(creator.name, locale))}</button>`).join('')}
        </fieldset>
        <fieldset class="library-filters videos-topic-filters">
          <legend>${escape(tr('Topic', locale))}</legend>
          <button type="button" data-topic-filter="all" aria-pressed="true">${escape(tr('All topics', locale))}</button>
          ${videoTopics.map(([id, label]) => `<button type="button" data-topic-filter="${escape(id)}" aria-pressed="false">${escape(tr(label, locale))}</button>`).join('')}
        </fieldset>
      </section>

      <div class="videos-shelves">
        ${shelves.map(shelf => `<section id="${escape(shelf.id)}" class="videos-section" data-collection-section="${escape(shelf.id)}" aria-labelledby="${escape(shelf.id)}-title">
          <div class="videos-section-head">
            <h2 id="${escape(shelf.id)}-title">${escape(shelf.title)}</h2>
            <p>${escape(shelf.description)}</p>
          </div>
          <ul class="videos-grid">${shelf.items.map(video => videoCard(video, locale)).join('')}</ul>
        </section>`).join('')}
      </div>

      <p class="library-empty videos-empty" hidden>${escape(tr('No videos match that combination of creator, topic, and search term.', locale))}</p>

      <section class="videos-creators-directory" aria-labelledby="creators-directory-title">
        <h2 id="creators-directory-title">${escape(tr('Featured Warcraft lore creators', locale))}</h2>
        <p style="margin: -6px 0 16px; color: var(--quiet); font-size: 14px;">${communityIntro}</p>
        <ul>
          ${videoCreators.map(creator => `<li>
            <h3><a href="${escape(creator.channelUrl)}" target="_blank" rel="noopener noreferrer">${escape(tr(creator.name, locale))} <span aria-hidden="true">↗</span></a></h3>
            <p>${escape(tr(creator.tagline, locale))}</p>
          </li>`).join('')}
        </ul>
      </section>

      <aside class="videos-podcast-callout" aria-labelledby="podcast-callout-title">
        <div>
          <p class="videos-kicker">${escape(tr('Audio Companion · Podcast Recommendation', locale))}</p>
          <h2 id="podcast-callout-title">${escape(podcastCallout.title)}</h2>
          <p class="videos-podcast-hosts">${escape(tr(podcastCallout.hosts, locale))}</p>
          <p>${escape(tr(podcastCallout.description, locale))}</p>
        </div>
        <div class="videos-podcast-actions">
          ${podcastCallout.links.map((link, index) => `<a class="${index === 0 ? 'library-button' : 'videos-secondary-button'}" href="${escape(link.url)}" target="_blank" rel="noopener noreferrer">${escape(tr(link.label, locale))} <span aria-hidden="true">↗</span></a>`).join('')}
          <a class="library-button library-button--audible" data-videos-audible-cta href="${escape(AUDIBLE_TRIAL_URL)}" target="_blank" rel="sponsored noopener noreferrer">${audioIconSvg} ${escape(tr('Explore Warcraft Audiobooks on Audible', locale))} <span aria-hidden="true">↗</span></a>
        </div>
      </aside>
    </div>`,
  });
}
