import { getLocale, tr } from './i18n.js';

const soundtrackErrors = {
  fr: 'Impossible de lire la bande-son.',
  es: 'No se pudo reproducir la banda sonora.',
  de: 'Der Soundtrack konnte nicht abgespielt werden.',
  it: 'Impossibile riprodurre la colonna sonora.',
};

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
  root.dataset.playing = 'false';

  function setPanel(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }

  function updateButton() {
    const playing = !audio.paused && !audio.ended;
    playButton.textContent = tr(playing ? 'Pause' : 'Play');
    root.dataset.playing = String(playing);
  }

  function tryPlayback() {
    if (!inRegion || pausedByUser || document.hidden || !audio.paused) return;
    if (!audio.src) audio.src = track.href;
    audio.play().catch(error => {
      if (!inRegion || error.name === 'NotAllowedError' || error.name === 'AbortError') return;
      const locale = getLocale();
      status.textContent = locale !== 'en' && soundtrackErrors[locale] ? soundtrackErrors[locale] : 'Couldn’t play the soundtrack.';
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

  const update = hasSoundtrack => {
    if (hasSoundtrack === inRegion) return;
    inRegion = hasSoundtrack;
    root.hidden = !inRegion;
    if (inRegion) {
      tryPlayback();
    } else {
      setPanel(false);
      audio.pause();
      if (audio.src) audio.currentTime = 0;
      root.dataset.playing = 'false';
      status.textContent = '';
    }
  };
  update.setDucked = ducked => {
    audio.volume = ducked ? 0.09 : 0.35;
  };
  return update;
}
