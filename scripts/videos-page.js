import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml } from '../src/i18n.js';
import { bookPath, communityPath, libraryPath, videosPath } from '../src/library-paths.js';
import {
  creatorById, loreVideos, podcastCallout, videoCollections, videoCreators, videoTopics,
  youtubeThumbUrl, youtubeWatchUrl,
} from '../src/lore-videos.js';
import { booksById } from './library-catalog.js';
import { renderCataloguePage } from './catalogue-page.js';

const playSvg = '<svg viewBox="0 0 68 48" width="60" height="42" aria-hidden="true"><path d="M66.52 7.74c-.78-2.93-2.49-5.41-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55c-2.93.78-4.63 3.26-5.42 6.19C.06 13.05 0 24 0 24s.06 10.95 1.48 16.26c.78 2.93 2.49 5.41 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55c2.93-.78 4.64-3.26 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z" fill="#181224e0"/><path d="M45 24 27 14v20" fill="#efc98e"/></svg>';

function bookLinksMarkup(bookIds = []) {
  const books = bookIds.map(id => booksById.get(id)).filter(Boolean);
  if (!books.length) return '';
  return `<div class="video-books"><span>Library:</span>${books.map(book =>
    `<a href="${escape(bookPath(book.id))}">${escape(book.title)}</a>`).join('')}</div>`;
}

function videoCard(video) {
  const creator = creatorById.get(video.creator);
  const creatorName = creator ? creator.name : video.creator;
  const searchTokens = [
    video.title, creatorName, video.series || '', video.summary,
    ...video.topics, ...video.places,
    ...(video.books || []).map(id => booksById.get(id)?.title || ''),
  ].join(' ');
  return `<li id="video-${escape(video.id)}" class="video-card"
    data-video-card
    data-creator="${escape(video.creator)}"
    data-collection="${escape(video.collection)}"
    data-topics="${escape(JSON.stringify(video.topics))}"
    data-search="${escape(searchTokens.toLowerCase())}">
    <div class="yt-facade" data-video-id="${escape(video.id)}" data-video-title="${escape(video.title)}">
      <button type="button" class="yt-play-button" aria-label="Play ${escape(video.title)}">
        <img src="${escape(youtubeThumbUrl(video.id))}" alt="" width="480" height="360" loading="lazy" decoding="async">
        <span class="yt-play-badge">${playSvg}</span>
      </button>
      ${video.series ? `<span class="video-series-badge">${escape(video.series)}</span>` : ''}
    </div>
    <div class="video-card-copy">
      <div class="video-card-meta">
        <a class="video-creator-link" href="${escape(creator?.channelUrl || youtubeWatchUrl(video.id))}" target="_blank" rel="noopener noreferrer">${escape(creatorName)}</a>
        <a class="video-youtube-link" href="${escape(youtubeWatchUrl(video.id))}" target="_blank" rel="noopener noreferrer" aria-label="Watch ${escape(video.title)} on YouTube">YouTube ↗</a>
      </div>
      <h3>${escape(video.title)}</h3>
      <p class="video-summary">${escape(video.summary)}</p>
      ${bookLinksMarkup(video.books)}
    </div>
  </li>`;
}

export function renderVideosPage(origin, locale = DEFAULT_LOCALE) {
  const url = new URL(localizePath(videosPath, locale), origin).href;
  const image = new URL('/social/home.png', origin).href;
  const title = 'Warcraft Lore Videos · WoWCosmos';
  const description = 'Watch curated World of Warcraft lore videos and animated shorts from The Karazhan Library, PlatinumWoW, Nobbel87, Flying Buttress, Blizzard Entertainment, Hirumaredx, and Doronsmovies.';
  const featured = loreVideos.find(video => video.featured) || loreVideos[0];
  const featuredCreator = creatorById.get(featured.creator);

  const data = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    url,
    description,
    inLanguage: locale,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: loreVideos.length,
      itemListElement: loreVideos.map((video, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: video.title,
        url: url + '#video-' + video.id,
      })),
    },
  };

  const head = `<title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${escape(url)}">
${alternateLinksHtml(videosPath, origin).join('\n')}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
${ogLocaleMetaHtml(locale).join('\n')}
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${escape(url)}">
  <meta property="og:image" content="${escape(image)}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;

  const shelves = videoCollections.map(collection => ({
    ...collection,
    items: loreVideos.filter(video => video.collection === collection.id),
  })).filter(shelf => shelf.items.length);

  return renderCataloguePage({
    page: 'Videos',
    basePath: videosPath,
    locale,
    head,
    assets: '<link rel="stylesheet" href="/src/videos.css"><script type="module" src="/src/videos-page.js"></script>',
    body: `<header class="videos-hero">
      <div class="videos-hero-grid">
        <div class="videos-hero-copy">
          <p class="videos-kicker">Curated Lore Video Library</p>
          <h1>Warcraft lore videos</h1>
          <p>Watch verified lore timelines, animated breakdowns, novel recaps, and official Blizzard shorts—linked directly to Azeroth’s map and the <a href="${libraryPath}">Warcraft Lore Library</a>.</p>
          <nav aria-label="Video collections">${shelves.map(shelf => `<a href="#${escape(shelf.id)}">${escape(shelf.title)}</a>`).join('')}</nav>
        </div>
        <div class="videos-spotlight">
          <p class="videos-spotlight-label">Featured starting point · ${escape(featuredCreator?.name || '')}</p>
          <div class="yt-facade" data-video-id="${escape(featured.id)}" data-video-title="${escape(featured.title)}">
            <button type="button" class="yt-play-button" aria-label="Play ${escape(featured.title)}">
              <img src="${escape(youtubeThumbUrl(featured.id))}" alt="" width="480" height="360" fetchpriority="high" decoding="async">
              <span class="yt-play-badge">${playSvg}</span>
            </button>
          </div>
          <h2>${escape(featured.title)}</h2>
          <p>${escape(featured.summary)}</p>
        </div>
      </div>
    </header>
    <div class="library-content videos-content">
      <section class="videos-controls" aria-label="Filter lore videos">
        <div class="videos-controls-top">
          <div class="library-search">
            <label for="videos-search">Search videos, creators, zones, or books</label>
            <input id="videos-search" type="search" placeholder="e.g. Arthas, Stormwind, Old Gods, Nobbel87..." autocomplete="off">
          </div>
          <label class="videos-select">
            <span>Group by</span>
            <select id="videos-group">
              <option value="collection">Collections &amp; playlists</option>
              <option value="creator">Creator</option>
            </select>
          </label>
          <p class="library-count videos-status" role="status">${loreVideos.length} verified videos</p>
        </div>
        <fieldset class="library-filters videos-creator-filters">
          <legend>Creator</legend>
          <button type="button" data-creator-filter="all" aria-pressed="true">All creators</button>
          ${videoCreators.map(creator => `<button type="button" data-creator-filter="${escape(creator.id)}" aria-pressed="false">${escape(creator.name)}</button>`).join('')}
        </fieldset>
        <fieldset class="library-filters videos-topic-filters">
          <legend>Topic</legend>
          <button type="button" data-topic-filter="all" aria-pressed="true">All topics</button>
          ${videoTopics.map(([id, label]) => `<button type="button" data-topic-filter="${escape(id)}" aria-pressed="false">${escape(label)}</button>`).join('')}
        </fieldset>
      </section>

      <div class="videos-shelves">
        ${shelves.map(shelf => `<section id="${escape(shelf.id)}" class="videos-section" data-collection-section="${escape(shelf.id)}" aria-labelledby="${escape(shelf.id)}-title">
          <div class="videos-section-head">
            <h2 id="${escape(shelf.id)}-title">${escape(shelf.title)}</h2>
            <p>${escape(shelf.description)}</p>
          </div>
          <ul class="videos-grid">${shelf.items.map(videoCard).join('')}</ul>
        </section>`).join('')}
      </div>

      <p class="library-empty videos-empty" hidden>No videos match that combination of creator, topic, and search term.</p>

      <section class="videos-creators-directory" aria-labelledby="creators-directory-title">
        <h2 id="creators-directory-title">Featured Warcraft lore creators</h2>
        <p style="margin: -6px 0 16px; color: var(--quiet); font-size: 14px;">Looking for Twitch, X, YouTube profiles, WoW influencers, and top fan sites? <a href="${communityPath}?role=lore" style="color: var(--gold); text-underline-offset: 3px;">Explore the full Warcraft Community Hub →</a></p>
        <ul>
          ${videoCreators.map(creator => `<li>
            <h3><a href="${escape(creator.channelUrl)}" target="_blank" rel="noopener noreferrer">${escape(creator.name)} <span aria-hidden="true">↗</span></a></h3>
            <p>${escape(creator.tagline)}</p>
          </li>`).join('')}
        </ul>
      </section>

      <aside class="videos-podcast-callout" aria-labelledby="podcast-callout-title">
        <div>
          <p class="videos-kicker">Audio Companion · Podcast Recommendation</p>
          <h2 id="podcast-callout-title">${escape(podcastCallout.title)}</h2>
          <p class="videos-podcast-hosts">${escape(podcastCallout.hosts)}</p>
          <p>${escape(podcastCallout.description)}</p>
        </div>
        <div class="videos-podcast-actions">
          ${podcastCallout.links.map((link, index) => `<a class="${index === 0 ? 'library-button' : 'videos-secondary-button'}" href="${escape(link.url)}" target="_blank" rel="noopener noreferrer">${escape(link.label)} <span aria-hidden="true">↗</span></a>`).join('')}
        </div>
      </aside>
    </div>`,
  });
}
