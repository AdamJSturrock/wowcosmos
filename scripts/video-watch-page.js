import { archiveWorkPath } from '../src/archives-catalog.js';
import { archiveText } from '../src/archives-copy.js';
import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, localizePath, tr } from '../src/i18n.js';
import { videosPath, videoWatchPath } from '../src/library-paths.js';
import { creatorById, youtubePlayerUrl, youtubeThumbUrl, youtubeWatchUrl } from '../src/lore-videos.js';
import { archiveContextForPath, renderArchiveExhibitLink } from './archive-destination-context.js';
import { formatTemplate, renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { watchDetails, watchText } from './video-watch-details.js';
import { transcriptFor } from './video-watch-transcripts.js';
import { renderWatchAtlas, renderWatchBooks, renderWatchCharacters, renderWatchNext, renderWatchTours } from './video-watch-resources.js';

function playbackTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = String(seconds % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${remainder}` : `${minutes}:${remainder}`;
}

function renderChapters(chapters, transcript, locale) {
  return `<aside class="video-watch-guide" id="watch-chapters" aria-labelledby="watch-chapters-title">
    <h2 id="watch-chapters-title">${escape(watchText('chapters', locale))}</h2>
    <ol class="video-watch-chapters">
      ${chapters.map(({ start, title }) => `<li><a href="?t=${start}" data-video-start="${start}">
        <time datetime="PT${start}S">${playbackTime(start)}</time><span>${escape(title)}</span>
      </a></li>`).join('')}
    </ol>
    ${transcript}
  </aside>`;
}

function renderExternalTranscript(youtubeUrl, heading, locale) {
  return `<section class="video-watch-transcript" aria-labelledby="watch-transcript-title">
    <${heading} id="watch-transcript-title">${escape(watchText('transcript', locale))}</${heading}>
    <p>${escape(watchText('transcriptHelp', locale))}</p>
    <a href="${escape(youtubeUrl)}" target="_blank" rel="noopener noreferrer">${escape(watchText('openYouTubeTranscript', locale))} <span aria-hidden="true">↗</span></a>
  </section>`;
}

function renderWatchTranscript(transcript, locale) {
  if (!transcript) return '';
  const language = transcript.locale !== locale
    ? new Intl.DisplayNames(locale, { type: 'language' }).of(transcript.locale)
    : '';
  const details = [language, transcript.automatic && watchText('automaticTranscript', locale)].filter(Boolean);
  return `<details class="watch-transcript-reader" id="watch-transcript">
    <summary>${escape(watchText('transcript', locale))}${details.length ? ` <span>· ${escape(details.join(' · '))}</span>` : ''}</summary>
    <label class="watch-transcript-search" data-transcript-controls hidden>
      ${escape(archiveText('Find in transcript', locale))}
      <input type="search" data-transcript-search>
    </label>
    <p data-transcript-status role="status" hidden>${escape(archiveText('No matching transcript lines.', locale))}</p>
    <ol lang="${escape(transcript.locale)}">
      ${transcript.lines.map(([start, text]) => `<li><a href="?t=${start}" data-video-start="${start}"><time datetime="PT${start}S">${playbackTime(start)}</time></a><p>${escape(text)}</p></li>`).join('')}
    </ol>
  </details>`;
}

function renderSeriesNavigation(episodes, chapterIndex, locale) {
  const choices = [[episodes[chapterIndex - 1], 'Previous chapter'], [episodes[chapterIndex + 1], 'Next chapter']];
  return `<nav class="video-watch-series" aria-label="${escape(archiveText('Watch the series', locale))}">
    ${choices.map(([episode, label]) => episode ? `<a href="${escape(localizePath(episode.url, locale))}">
      <span>${escape(archiveText(label, locale))}</span><strong>${escape(archiveText(episode.title, locale))}</strong>
    </a>` : '').join('')}
  </nav>`;
}

export function renderVideoWatchPage(video, origin, locale = DEFAULT_LOCALE, optimizedCovers) {
  const basePath = videoWatchPath(video.id);
  const url = new URL(localizePath(basePath, locale), origin).href;
  const name = tr(video.title, locale);
  const title = `${name} · WoWCosmos`;
  const description = tr(video.summary, locale);
  const thumbnailUrl = youtubeThumbUrl(video.id);
  const embedUrl = youtubePlayerUrl(video.id);
  const youtubeUrl = youtubeWatchUrl(video.id);
  const creator = creatorById.get(video.creator);
  const creatorName = tr(creator?.name ?? video.creator, locale);
  const watchAria = formatTemplate('videos.watchYoutubeAria', 'Watch {title} on YouTube', { title: name }, locale);
  const { durationSeconds, chapters = [], transcriptAvailable, loreNotes = [] } = watchDetails(video, locale);
  const duration = Number.isInteger(durationSeconds) && durationSeconds > 0 ? durationSeconds : undefined;
  const validChapters = chapters.filter(chapter => Number.isInteger(chapter.start) && chapter.start >= 0 && chapter.title);
  const hasChapters = validChapters.length > 0;
  const hasClips = duration >= 30 && validChapters.at(-1)?.start > 0 && validChapters.length === chapters.length
    && validChapters.every(({ start }, index) => start < duration && (!index || start > validChapters[index - 1].start));
  const transcript = renderWatchTranscript(transcriptFor(video.id, locale), locale);
  const externalTranscript = !transcript && transcriptAvailable
    ? renderExternalTranscript(youtubeUrl, hasChapters ? 'h3' : 'h2', locale)
    : '';
  const books = renderWatchBooks(video, locale, optimizedCovers);
  const { work: archiveWork, exhibit } = archiveContextForPath(basePath);
  const chapterIndex = archiveWork?.feature ? archiveWork.episodes.findIndex(chapter => chapter.id === video.id) : -1;
  const seriesPath = chapterIndex >= 0 ? archiveWorkPath(archiveWork.id, locale) : '';
  const seriesNavigation = seriesPath ? renderSeriesNavigation(archiveWork.episodes, chapterIndex, locale) : '';
  const atlas = renderWatchAtlas(video, locale, seriesPath ? undefined : archiveWork?.places);
  const exhibitLink = renderArchiveExhibitLink(exhibit, locale);
  const watchNext = renderWatchNext(video, locale);
  const tours = renderWatchTours(video, locale);
  const characters = renderWatchCharacters(video, locale);
  const sectionLinks = [
    hasChapters && ['#watch-chapters', 'chapters'],
    transcript && ['#watch-transcript', 'transcript'],
    loreNotes.length && ['#watch-lore-notes', 'loreNotes'],
    books && ['#watch-reading', 'readNext'],
    atlas && ['#watch-atlas', 'atlasPlaces'],
    characters && ['#watch-characters', 'characters'],
    tours && ['#watch-audio-tours', 'audioTours'],
    watchNext && ['#watch-next', 'watchNext'],
  ].filter(Boolean);
  const sectionNav = sectionLinks.length > 1 ? `<nav class="video-watch-jump" aria-label="${escape(watchText('onThisPage', locale))}">
    ${sectionLinks.map(([href, label]) => `<a href="${href}">${escape(watchText(label, locale))}</a>`).join('')}
  </nav>` : '';


  const data = {
    '@type': 'VideoObject',
    '@id': `${url}#video`,
    name,
    description,
    thumbnailUrl,
    uploadDate: video.uploadDate,
    duration: duration ? `PT${duration}S` : undefined,
    embedUrl,
    mainEntityOfPage: url,
    isPartOf: seriesPath ? { '@id': new URL(seriesPath, origin).href + '#work' } : undefined,
    hasPart: hasClips ? validChapters.map(({ start, title }, index) => ({
      '@type': 'Clip',
      name: title,
      startOffset: start,
      endOffset: validChapters[index + 1]?.start ?? duration,
      url: new URL(`?t=${start}`, url).href,
    })) : undefined,
    author: creator && {
      '@type': creator.id === 'blizzard-official' ? 'Organization' : 'Person',
      name: creatorName,
      url: creator.channelUrl,
    },
  };

  const videoDirectory = tr('Warcraft lore videos', locale);
  const head = renderEditorialHead({
    origin, path: basePath, locale, localized: true, title, description,
    image: { path: thumbnailUrl, type: 'image/jpeg', alt: name },
    ogType: 'video.other', schemaName: name,
    keywords: [...new Set([name, videoDirectory, ...(video.series ? [tr(video.series, locale)] : [])])],
    breadcrumbs: [
      { name: videoDirectory, path: localizePath(videosPath, locale) },
      { name, path: url },
    ],
    mainEntity: video.uploadDate ? { '@id': data['@id'] } : undefined,
    schema: video.uploadDate ? [data] : [],
  });

  return renderCataloguePage({
    page: 'Videos',
    basePath,
    locale,
    head,
    assets: '<link rel="stylesheet" href="/src/videos.css"><script type="module" src="/src/video-watch.js"></script>',
    body: `<article class="library-content video-watch" aria-labelledby="video-title"${seriesPath ? ` data-watch-series="${escape(archiveWork.id)}" data-watch-chapter="${escape(video.id)}"` : ''}>
      <header class="video-watch-heading">
        <a class="library-back" href="${escape(seriesPath ? seriesPath + '#watch' : localizePath(videosPath, locale))}"><span aria-hidden="true">←</span> ${escape(tr(seriesPath ? archiveWork.title : 'Warcraft lore videos', locale))}</a>
        <h1 id="video-title">${escape(name)}</h1>
      </header>
      <div class="video-watch-layout${hasChapters ? ' video-watch-layout--chapters' : ''}">
        <div class="video-watch-main">
          <iframe src="${escape(embedUrl)}" class="video-watch-player" style="background-image:url('${escape(thumbnailUrl)}')" title="${escape(name)}" width="960" height="540" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe>
          <div class="video-watch-meta">
            ${creator ? `<a class="video-creator-link" href="${escape(creator.channelUrl)}" target="_blank" rel="noopener noreferrer">${escape(creatorName)}</a>` : `<span>${escape(creatorName)}</span>`}
            ${duration ? `<time datetime="PT${duration}S" aria-label="${escape(`${watchText('durationLabel', locale)} ${playbackTime(duration)}`)}">${playbackTime(duration)}</time>` : ''}
            <a class="video-youtube-link" href="${escape(youtubeUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(watchAria)}">YouTube <span aria-hidden="true">↗</span></a>
          </div>
          <p class="video-watch-description">${escape(description)}</p>
          ${exhibitLink ? `<p class="video-watch-description">${exhibitLink}</p>` : ''}
          ${hasChapters ? '' : externalTranscript}
          ${sectionNav}
        </div>
        ${hasChapters ? renderChapters(validChapters, externalTranscript, locale) : ''}
      </div>
      ${seriesNavigation}
      <div class="video-watch-resources">
        ${loreNotes.length ? `<section class="video-watch-notes" id="watch-lore-notes" aria-labelledby="watch-lore-notes-title">
          <h2 id="watch-lore-notes-title">${escape(watchText('loreNotes', locale))}</h2>
          ${loreNotes.map(note => `<p>${escape(note)}</p>`).join('')}
        </section>` : ''}
        ${transcript}
        ${books}
        ${atlas}
        ${characters}
        ${tours}
        ${watchNext}
      </div>
    </article>`,
  });
}
