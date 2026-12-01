import { getLocale, tr } from './i18n.js';
import { youtubeEmbedUrl, youtubeWatchUrl } from './lore-videos.js';
import { musicForPlace } from './zone-music.js';

const playIcon = '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M4.25 2.75 13 8l-8.75 5.25Z"/></svg>';
const stopIcon = '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="3.5" y="3.5" width="9" height="9" rx="1.25"/></svg>';
const noteIcon = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 12.25V4.25l7-1.5v8"/><circle cx="4.25" cy="12.25" r="1.75"/><circle cx="11.25" cy="10.75" r="1.75"/></svg>';

function setToggleState(button, playing, title, locale) {
  button.dataset.playing = playing ? 'true' : 'false';
  button.setAttribute('aria-expanded', playing ? 'true' : 'false');
  button.setAttribute('aria-label', playing
    ? `${tr('Stop zone music', locale)}: ${title}`
    : `${tr('Play zone music', locale)}: ${title}`);
  button.innerHTML = playing ? stopIcon : playIcon;
}

export function toggleZoneMusic(trigger) {
  const card = trigger?.closest?.('.lore-music-card');
  if (!card) return false;
  const frame = card.querySelector('.lore-music-frame');
  const button = card.querySelector('.lore-music-toggle');
  const videoId = card.dataset.videoId;
  const title = card.dataset.videoTitle || 'World of Warcraft zone music';
  if (!frame || !button || !videoId) return false;

  const locale = getLocale();
  if (card.dataset.loaded === 'true') {
    delete card.dataset.loaded;
    frame.replaceChildren();
    frame.hidden = true;
    setToggleState(button, false, title, locale);
    return true;
  }

  const iframe = document.createElement('iframe');
  iframe.src = youtubeEmbedUrl(videoId);
  iframe.title = title;
  iframe.loading = 'eager';
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.allowFullscreen = true;
  frame.replaceChildren(iframe);
  frame.hidden = false;
  card.dataset.loaded = 'true';
  setToggleState(button, true, title, locale);
  return true;
}

export function resetZoneMusic(container) {
  if (!container) return;
  const locale = getLocale();
  for (const card of container.querySelectorAll('.lore-music-card[data-loaded="true"]')) {
    const frame = card.querySelector('.lore-music-frame');
    const button = card.querySelector('.lore-music-toggle');
    const title = card.dataset.videoTitle || 'World of Warcraft zone music';
    delete card.dataset.loaded;
    if (frame) {
      frame.replaceChildren();
      frame.hidden = true;
    }
    if (button) setToggleState(button, false, title, locale);
  }
}

export function renderPlaceMusic(container, placeId, edition = undefined, expansionId = undefined) {
  if (!container) return;
  const track = musicForPlace(placeId, edition, expansionId);
  if (!track) {
    delete container.dataset.placeId;
    container.replaceChildren();
    container.hidden = true;
    return;
  }

  const existing = container.querySelector('.lore-music-card');
  const cacheKey = `${placeId}:${edition || ''}:${expansionId || ''}`;
  if (existing && container.dataset.placeId === cacheKey && existing.dataset.videoId === track.videoId) {
    container.hidden = false;
    return;
  }

  const locale = getLocale();
  const card = document.createElement('div');
  card.className = 'lore-music-card';
  card.dataset.videoId = track.videoId;
  card.dataset.videoTitle = track.title;

  const bar = document.createElement('div');
  bar.className = 'lore-music-bar';

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'lore-music-toggle';
  setToggleState(toggle, false, track.title, locale);

  const info = document.createElement('div');
  info.className = 'lore-music-info';

  const kicker = document.createElement('p');
  kicker.className = 'lore-music-kicker';
  kicker.innerHTML = `${noteIcon}<span></span>`;
  kicker.querySelector('span').textContent = tr('Zone music', locale);

  const title = document.createElement('p');
  title.className = 'lore-music-title';
  title.textContent = track.title;

  const channel = document.createElement('p');
  channel.className = 'lore-music-channel';
  channel.textContent = track.channel;

  info.append(kicker, title, channel);

  const link = document.createElement('a');
  link.className = 'lore-music-link';
  link.href = youtubeWatchUrl(track.videoId);
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', `${track.title} (YouTube)`);
  link.textContent = 'YouTube ↗';

  bar.append(toggle, info, link);

  const frame = document.createElement('div');
  frame.className = 'lore-music-frame';
  frame.hidden = true;

  card.append(bar, frame);
  container.dataset.placeId = cacheKey;
  container.replaceChildren(card);
  container.hidden = false;
}
