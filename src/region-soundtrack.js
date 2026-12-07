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
  // iOS/iPadOS Safari keeps HTMLMediaElement.volume read-only at 1.0.
  const volumeReadOnly = (() => {
    try {
      const prev = audio.volume;
      audio.volume = 0.5;
      const stuck = audio.volume === 1;
      audio.volume = prev;
      return stuck;
    } catch {
      return false;
    }
  })();
  let audioCtx = null;
  let gainNode = null;
  let gainFailed = false;
  let targetVolume = 0.35;

  function ensureGainNode() {
    if (!volumeReadOnly || gainFailed) return null;
    if (gainNode) {
      if (audioCtx && (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted')) {
        audioCtx.resume?.().catch(() => {});
      }
      return gainNode;
    }
    const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioCtx) {
      gainFailed = true;
      return null;
    }
    try {
      if (globalThis.navigator?.audioSession && 'type' in globalThis.navigator.audioSession) {
        globalThis.navigator.audioSession.type = 'playback';
      }
      audioCtx = new AudioCtx();
      const source = audioCtx.createMediaElementSource(audio);
      gainNode = audioCtx.createGain();
      gainNode.gain.value = targetVolume;
      source.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      if (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted') {
        audioCtx.resume?.().catch(() => {});
      }
      return gainNode;
    } catch {
      gainFailed = true;
      return null;
    }
  }

  function setVolume(vol) {
    targetVolume = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.35));
    try {
      audio.muted = targetVolume <= 0.001;
    } catch {}
    if (volumeReadOnly) {
      const gain = gainNode || (!audio.paused ? ensureGainNode() : null);
      if (gain) gain.gain.value = targetVolume;
    }
    try {
      audio.volume = targetVolume;
    } catch {}
  }

  setVolume(0.35);

  let inRegion = false;
  let inCinematic = false;
  let pausedByUser = false;
  const listeners = new Set();
  root.dataset.playing = 'false';

  function notify() {
    const active = inRegion && !pausedByUser;
    for (const fn of listeners) fn(active);
  }

  function setPanel(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }

  function updateButton() {
    const playing = !audio.paused && !audio.ended;
    playButton.textContent = tr(playing ? 'Pause' : 'Play');
    root.dataset.playing = String(playing);
    notify();
  }

  function tryPlayback() {
    if (!inRegion || pausedByUser || document.hidden || !audio.paused) return;
    if (!audio.src) audio.src = track.href;
    if (volumeReadOnly) {
      const gain = ensureGainNode();
      if (gain) gain.gain.value = targetVolume;
    }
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
  loop.addEventListener('change', () => { if (!inCinematic) audio.loop = loop.checked; });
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

  const update = (hasSoundtrack, { cinematic = false } = {}) => {
    const enteringCinematic = cinematic && !inCinematic;
    const leavingCinematic = !cinematic && inCinematic;
    inCinematic = cinematic;
    if (enteringCinematic) {
      audio.loop = true;
      setVolume(0.35);
      pausedByUser = false;
    } else if (leavingCinematic) {
      audio.loop = loop.checked;
    }
    if (hasSoundtrack === inRegion) {
      if (enteringCinematic && inRegion) {
        tryPlayback();
        notify();
      }
      return;
    }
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
    notify();
  };
  update.toggle = () => {
    if (!inRegion) return false;
    pausedByUser = !pausedByUser;
    if (pausedByUser) {
      audio.pause();
    } else {
      if (audio.error) audio.load();
      tryPlayback();
    }
    notify();
    return !pausedByUser;
  };
  update.onStateChange = fn => {
    listeners.add(fn);
    fn(inRegion && !pausedByUser);
    return () => listeners.delete(fn);
  };
  update.setDucked = ducked => {
    setVolume(ducked ? 0.09 : 0.35);
  };
  return update;
}
