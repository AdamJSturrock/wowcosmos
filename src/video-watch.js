let player = document.querySelector('.video-watch-player');
const chapterLinks = [...document.querySelectorAll('a[data-video-start]')];

if (player && chapterLinks.length) {
  const embedUrl = new URL(player.src);
  const starts = new Set(chapterLinks.map(link => link.dataset.videoStart));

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
    for (const link of chapterLinks) {
      if (link.dataset.videoStart === chapter) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  updatePlayer(new URL(location.href));
  window.addEventListener('popstate', () => updatePlayer(new URL(location.href)));

  for (const link of chapterLinks) {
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
