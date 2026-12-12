import { saveArchiveSeriesChapter } from './archive-series-progress.js';
import { catalogueSearchText } from './catalogue-filters.js';

const series = document.querySelector('[data-watch-series]');
if (series) saveArchiveSeriesChapter(series.dataset.watchSeries, series.dataset.watchChapter);

let player = document.querySelector('.video-watch-player');
const timestampLinks = [...document.querySelectorAll('a[data-video-start]')];

if (player && timestampLinks.length) {
  const embedUrl = new URL(player.src);
  const starts = new Set(timestampLinks.map(link => link.dataset.videoStart));
  const youtubeLink = document.querySelector('.video-watch-main .video-youtube-link');
  const youtubeUrl = youtubeLink?.href;

  function updatePlayer(pageUrl, autoplay = false) {
    const start = pageUrl.searchParams.get('t');
    const chapter = starts.has(start) ? start : null;
    const url = new URL(embedUrl);
    if (chapter !== null) url.searchParams.set('start', chapter);
    if (autoplay) url.searchParams.set('autoplay', '1');
    if (player.src !== url.href || autoplay) {
      // A fresh iframe keeps its navigation out of the page’s chapter history.
      const nextPlayer = player.cloneNode();
      nextPlayer.src = url.href;
      player.replaceWith(nextPlayer);
      player = nextPlayer;
    }
    if (youtubeUrl) {
      const fallback = new URL(youtubeUrl);
      if (chapter !== null) fallback.searchParams.set('t', chapter + 's');
      youtubeLink.href = fallback.href;
    }
    for (const link of timestampLinks) {
      if (link.dataset.videoStart === chapter) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  updatePlayer(new URL(location.href));
  window.addEventListener('popstate', () => updatePlayer(new URL(location.href)));

  for (const link of timestampLinks) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const pageUrl = new URL(location.href);
      pageUrl.searchParams.set('t', link.dataset.videoStart);
      if (pageUrl.href !== location.href) history.pushState(null, '', pageUrl);
      updatePlayer(pageUrl, true);
      player.scrollIntoView({ block: 'nearest' });
      player.focus({ preventScroll: true });
    });
  }
}

const transcript = document.getElementById('watch-transcript');
if (transcript) {
  function openTranscriptFromHash() {
    if (location.hash === '#watch-transcript') transcript.open = true;
  }
  const transcriptSearch = transcript.querySelector('[data-transcript-search]');
  const transcriptStatus = transcript.querySelector('[data-transcript-status]');
  const lines = [...transcript.querySelectorAll('ol > li')].map(line => ({
    line,
    text: catalogueSearchText(line.textContent),
  }));
  transcriptSearch.closest('[data-transcript-controls]').hidden = false;
  transcriptSearch.addEventListener('input', () => {
    const query = catalogueSearchText(transcriptSearch.value);
    let matches = 0;
    for (const { line, text } of lines) {
      line.hidden = !text.includes(query);
      if (!line.hidden) matches += 1;
    }
    transcriptStatus.hidden = matches > 0;
  });

  openTranscriptFromHash();
  window.addEventListener('hashchange', openTranscriptFromHash);
  document.querySelector('a[href="#watch-transcript"]')?.addEventListener('click', () => {
    transcript.open = true;
  });
}
