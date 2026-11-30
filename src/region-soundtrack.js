const track = new URL('./eastern-kingdoms-theme.mp3', import.meta.url);

export function createRegionSoundtrack(root) {
  const toggle = root.querySelector('[aria-controls="soundtrack-panel"]');
  const panel = root.querySelector('#soundtrack-panel');
  const playButton = root.querySelector('[data-soundtrack-play]');
  const loop = root.querySelector('input');
  const status = root.querySelector('[role="status"]');
  const audio = new Audio();
  audio.loop = loop.checked;
  audio.volume = .35;

  let inRegion = false;
  let pausedByUser = false;

  function setPanel(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }

  function updateButton() {
    playButton.textContent = audio.paused || audio.ended ? 'Play' : 'Pause';
  }

  function tryPlayback() {
    if (!inRegion || pausedByUser || document.hidden || !audio.paused) return;
    if (!audio.src) audio.src = track.href;
    audio.play().catch(error => {
      if (!inRegion || error.name === 'NotAllowedError' || error.name === 'AbortError') return;
      status.textContent = 'Couldn’t play the soundtrack.';
    });
  }

  function tryAutoplay() {
    if (!audio.ended) tryPlayback();
  }

  for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, updateButton);
  audio.addEventListener('playing', () => { status.textContent = ''; });

  toggle.addEventListener('click', () => setPanel(panel.hidden));
  playButton.addEventListener('click', () => {
    pausedByUser = !audio.paused && !audio.ended;
    if (pausedByUser) {
      audio.pause();
    } else {
      if (audio.error) audio.load();
      tryPlayback();
    }
  });
  loop.addEventListener('change', () => { audio.loop = loop.checked; });
  root.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden) return;
    event.stopPropagation();
    setPanel(false);
    toggle.focus();
  });
  document.addEventListener('pointerdown', event => {
    if (!panel.hidden && !root.contains(event.target)) setPanel(false);
  });

  // A direct visit can be blocked until the next real click, tap or key press.
  document.addEventListener('click', tryAutoplay);
  document.addEventListener('keydown', tryAutoplay);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.pause();
    else tryAutoplay();
  });
  window.addEventListener('pagehide', () => audio.pause());
  window.addEventListener('pageshow', tryAutoplay);

  return hasSoundtrack => {
    if (hasSoundtrack === inRegion) return;
    inRegion = hasSoundtrack;
    root.hidden = !inRegion;
    if (inRegion) {
      tryPlayback();
    } else {
      setPanel(false);
      audio.pause();
      if (audio.src) audio.currentTime = 0;
      status.textContent = '';
    }
  };
}
