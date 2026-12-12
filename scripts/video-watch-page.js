import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import { videosPath, videoWatchPath } from '../src/library-paths.js';
import { creatorById, youtubePlayerUrl, youtubeThumbUrl, youtubeWatchUrl } from '../src/lore-videos.js';
import { formatTemplate, renderCataloguePage } from './catalogue-page.js';
import { bookLinksMarkup, placeLinksMarkup } from './videos-page.js';

export function renderVideoWatchPage(video, origin, locale = DEFAULT_LOCALE) {
  const basePath = videoWatchPath(video.id);
  const url = new URL(localizePath(basePath, locale), origin).href;
  const name = tr(video.title, locale);
  const title = `${name} · WoWCosmos`;
  const description = tr(video.summary, locale);
  const thumbnailUrl = youtubeThumbUrl(video.id);
  const embedUrl = youtubePlayerUrl(video.id);
  const creator = creatorById.get(video.creator);
  const creatorName = tr(creator?.name ?? video.creator, locale);
  const watchAria = formatTemplate('videos.watchYoutubeAria', 'Watch {title} on YouTube', { title: name }, locale);

  const data = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    '@id': `${url}#video`,
    name,
    description,
    thumbnailUrl,
    uploadDate: video.uploadDate,
    embedUrl,
    mainEntityOfPage: url,
    author: creator && {
      '@type': creator.id === 'blizzard-official' ? 'Organization' : 'Person',
      name: creatorName,
      url: creator.channelUrl,
    },
  };

  const head = `<title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${escape(url)}">
${alternateLinksHtml(basePath, origin).join('\n')}
  <meta property="og:type" content="video.other">
  <meta property="og:site_name" content="WoWCosmos">
${ogLocaleMetaHtml(locale).join('\n')}
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(url)}">
  <meta property="og:image" content="${escape(thumbnailUrl)}">
  <meta property="og:image:alt" content="${escape(name)}">
  <meta name="twitter:card" content="summary_large_image">
  ${video.uploadDate ? `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>` : ''}`;

  return renderCataloguePage({
    page: 'Videos',
    basePath,
    locale,
    head,
    assets: '<link rel="stylesheet" href="/src/videos.css">',
    body: `<article class="library-content video-watch" aria-labelledby="video-title">
      <a class="library-back" href="${escape(localizePath(videosPath, locale))}"><span aria-hidden="true">←</span> ${escape(tr('Warcraft lore videos', locale))}</a>
      <h1 id="video-title">${escape(name)}</h1>
      <iframe src="${escape(embedUrl)}" class="video-watch-player" title="${escape(name)}" width="960" height="540" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe>
      <div class="video-card-meta video-watch-attribution">
        ${creator ? `<a class="video-creator-link" href="${escape(creator.channelUrl)}" target="_blank" rel="noopener noreferrer">${escape(creatorName)}</a>` : `<span>${escape(creatorName)}</span>`}
        <a class="video-youtube-link" href="${escape(youtubeWatchUrl(video.id))}" target="_blank" rel="noopener noreferrer" aria-label="${escape(watchAria)}">YouTube <span aria-hidden="true">↗</span></a>
      </div>
      <p class="video-watch-description">${escape(description)}</p>
      ${placeLinksMarkup(video.places, locale)}
      ${bookLinksMarkup(video.books, locale, Boolean(video.places?.length))}
    </article>`,
  });
}
