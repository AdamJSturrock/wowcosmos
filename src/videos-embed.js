import { getLocale, localizePath, t, tr } from './i18n.js';
import { creatorById, videosForPlace, youtubeEmbedUrl, youtubeThumbUrl } from './lore-videos.js';
import { videosPath, videoWatchPath } from './library-paths.js';

function formatTpl(key, fallback, vars, locale = getLocale()) {
  const result = locale && locale !== 'en' ? t(key, vars, locale) : key;
  if (result !== key) return result;
  if (!vars) return fallback;
  return fallback.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) => (
    Object.hasOwn(vars, name) && vars[name] != null ? String(vars[name]) : match
  ));
}

const playSvg = '<svg viewBox="0 0 68 48" width="54" height="38" aria-hidden="true"><path d="M66.52 7.74c-.78-2.93-2.49-5.41-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55c-2.93.78-4.63 3.26-5.42 6.19C.06 13.05 0 24 0 24s.06 10.95 1.48 16.26c.78 2.93 2.49 5.41 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55c2.93-.78 4.64-3.26 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z" fill="#181224e0"/><path d="M45 24 27 14v20" fill="#efc98e"/></svg>';

export function activateVideoFacade(trigger) {
  const frame = trigger?.closest?.('.yt-facade');
  if (!frame || frame.dataset.loaded === 'true') return false;
  const focused = trigger === document.activeElement;
  const id = frame.dataset.videoId;
  const title = frame.dataset.videoTitle || tr('Warcraft lore video', getLocale());
  if (!id) return false;
  const iframe = document.createElement('iframe');
  iframe.src = youtubeEmbedUrl(id);
  iframe.title = title;
  iframe.loading = 'eager';
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.allowFullscreen = true;
  frame.dataset.loaded = 'true';
  frame.replaceChildren(iframe);
  if (focused) iframe.focus({ preventScroll: true });
  if (typeof window !== 'undefined') {
    window.wowcosmosTrack?.('video_play', { video_id: id, video_title: title });
  }
  return true;
}

export function resetVideoFacades(container) {
  if (!container) return;
  for (const frame of container.querySelectorAll('.yt-facade[data-loaded="true"]')) {
    const id = frame.dataset.videoId;
    const title = frame.dataset.videoTitle || tr('Warcraft lore video', getLocale());
    if (!id) continue;
    delete frame.dataset.loaded;
    frame.replaceChildren(createFacadeButton(id, title));
    if (frame.dataset.badge) {
      const badge = document.createElement('span');
      badge.className = 'lore-video-badge';
      badge.textContent = frame.dataset.badge;
      frame.append(badge);
    }
  }
}

export function createFacadeButton(id, title) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'yt-play-button';
  button.setAttribute('aria-label', formatTpl('videos.playAria', 'Play {title}', { title }));
  const img = document.createElement('img');
  img.src = youtubeThumbUrl(id);
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  img.width = 480;
  img.height = 360;
  const badge = document.createElement('span');
  badge.className = 'yt-play-badge';
  badge.innerHTML = playSvg;
  button.append(img, badge);
  return button;
}

export function renderPlaceVideos(container, placeId, options) {
  if (!container) return;
  const matches = videosForPlace(placeId, 3, options);
  if (!matches.length) {
    container.replaceChildren();
    container.hidden = true;
    return;
  }

  const locale = getLocale();
  const header = document.createElement('div');
  header.className = 'lore-videos-header';
  const heading = document.createElement('h3');
  heading.textContent = tr('Watch lore videos', locale);
  const allLink = document.createElement('a');
  allLink.href = localizePath(videosPath, locale);
  allLink.textContent = tr('All videos →', locale);
  header.append(heading, allLink);

  const list = document.createElement('ul');
  list.className = 'lore-video-list';

  for (const video of matches) {
    const creator = creatorById.get(video.creator);
    const isTrailer = video.collection === 'expansion-trailers';
    const item = document.createElement('li');
    item.className = isTrailer ? 'lore-video-item is-official-trailer' : 'lore-video-item';

    const facade = document.createElement('div');
    facade.className = 'yt-facade';
    facade.dataset.videoId = video.id;
    facade.dataset.videoTitle = video.title;
    facade.append(createFacadeButton(video.id, video.title));
    if (isTrailer) {
      const badgeLabel = tr('Official Trailer', locale);
      facade.dataset.badge = badgeLabel;
      const badge = document.createElement('span');
      badge.className = 'lore-video-badge';
      badge.textContent = badgeLabel;
      facade.append(badge);
    }

    const meta = document.createElement('div');
    meta.className = 'lore-video-meta';
    const title = document.createElement('a');
    title.href = videoWatchPath(video.id, locale);
    title.target = '_blank';
    title.rel = 'noopener noreferrer';
    title.textContent = video.title;
    const byline = document.createElement('p');
    byline.textContent = creator ? tr(creator.name, locale) : video.creator;
    meta.append(title, byline);

    item.append(facade, meta);
    list.append(item);
  }

  container.replaceChildren(header, list);
  container.hidden = false;
}
