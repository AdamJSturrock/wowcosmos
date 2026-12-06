import { getLocale, tr } from './i18n.js';

const shotDuration = 8200;
const defaultIdleDelay = 2800;

export function createCinematicMode({ shell, controls, playShot, onStart, onStop, onPause, onEraStep, onMusicToggle, onArtworkToggle, onModels3DToggle, idleDelay = defaultIdleDelay }) {
  const document = shell.ownerDocument;
  const window = document.defaultView;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pauseButton = controls.querySelector('[data-tour="pause"]');
  const exploreButton = controls.querySelector('[data-tour="explore"]');
  const autoplayButton = controls.querySelector('[data-tour="autoplay"]');
  const progressFill = controls.querySelector('[data-tour-progress]');
  let queue = [];
  let index = 0;
  let task;
  let timer;
  let idleTimer;
  let lastPointer;
  let started;
  let remaining;
  let paused = false;
  let autoAdvance = true;
  let current;
  let returnFocus;
  let progressAnim;

  function syncAutoplay() {
    autoplayButton?.setAttribute('aria-pressed', String(autoAdvance));
  }

  function clearProgressAnim() {
    progressAnim?.cancel();
    progressAnim = undefined;
  }

  function syncProgress(duration) {
    if (!progressFill || !queue.length) return;
    clearProgressAnim();
    const from = index / queue.length;
    const to = (index + 1) / queue.length;
    if (progressFill.style) progressFill.style.transform = `scaleX(${to})`;
    if (!motion.matches && typeof progressFill.animate === 'function' && duration > 0) {
      progressAnim = progressFill.animate(
        [{ transform: `scaleX(${from})` }, { transform: `scaleX(${to})` }],
        { duration, easing: 'linear', fill: 'forwards' },
      );
      if (paused || document.hidden) progressAnim.pause();
    }
  }

  function setIdle(idle) {
    shell.toggleAttribute('data-cinematic-idle', idle);
  }

  function clearIdle() {
    window.clearTimeout(idleTimer);
    idleTimer = undefined;
    setIdle(false);
  }

  function wakeControls() {
    if (!queue.length) return;
    clearIdle();
    idleTimer = window.setTimeout(() => {
      idleTimer = undefined;
      if (queue.length && !shell.hasAttribute('data-tour-eras')) setIdle(true);
    }, idleDelay);
  }

  function suspend() {
    progressAnim?.pause();
    if (started === undefined) return;
    window.clearTimeout(timer);
    remaining = Math.max(0, remaining - (window.performance.now() - started));
    started = undefined;
  }

  function resume() {
    if (paused || document.hidden || remaining === undefined || started !== undefined) return;
    progressAnim?.play();
    started = window.performance.now();
    timer = window.setTimeout(() => step(1), remaining);
  }

  function setPaused(next) {
    paused = next;
    pauseButton.textContent = tr(paused ? 'Play' : 'Pause', getLocale());
    if (paused) suspend();
    else resume();
    onPause?.(paused || document.hidden);
  }

  async function showShot() {
    suspend();
    clearProgressAnim();
    remaining = undefined;
    task?.abort();
    task = new AbortController();
    const { signal } = task;
    const shot = queue[index];
    exploreButton.disabled = true;
    const shown = () => {
      current = shot;
      exploreButton.disabled = false;
    };
    try {
      await playShot(shot, { index, count: queue.length, reducedMotion: motion.matches, signal, shown,
        paused: () => paused || document.hidden });
    } catch {
      if (!signal.aborted) {
        current = shot;
        exploreButton.disabled = false;
      }
    }
    if (signal.aborted) return;
    remaining = shot.duration ?? shotDuration;
    syncProgress(remaining);
    resume();
  }

  function step(direction) {
    if (!queue.length) return;
    const next = index + direction;
    if (next >= queue.length || next < 0) {
      if (autoAdvance && onEraStep?.(direction, { fromBoundary: true })) return;
      index = (next + queue.length) % queue.length;
    } else {
      index = next;
    }
    showShot();
  }

  function select(shots, startIndex = 0) {
    if (!queue.length || !shots.length) return;
    queue = shots;
    index = startIndex < 0 ? Math.max(0, shots.length + startIndex) : Math.min(shots.length - 1, startIndex);
    showShot();
  }

  function start(shots) {
    if (!shots.length || queue.length) return;
    returnFocus = document.activeElement;
    queue = shots;
    current = undefined;
    index = 0;
    lastPointer = undefined;
    shell.dataset.cinematic = 'true';
    syncAutoplay();
    onStart?.();
    setPaused(motion.matches);
    wakeControls();
    controls.querySelector('[data-tour="exit"]').focus({ preventScroll: true });
    showShot();
  }

  function stop(explore = false) {
    if (!queue.length) return;
    clearIdle();
    clearProgressAnim();
    lastPointer = undefined;
    suspend();
    task?.abort();
    remaining = undefined;
    queue = [];
    delete shell.dataset.cinematic;
    onStop?.(explore ? current : undefined);
    if (!explore && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = undefined;
  }

  controls.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.tour;
    if (action === 'exit') stop();
    if (action === 'explore') stop(true);
    if (action === 'pause') setPaused(!paused);
    if (action === 'previous') step(-1);
    if (action === 'next') step(1);
    if (action === 'prev-era') onEraStep?.(-1, { fromBoundary: false });
    if (action === 'next-era') onEraStep?.(1, { fromBoundary: false });
    if (action === 'autoplay') {
      autoAdvance = !autoAdvance;
      syncAutoplay();
    }
    if (action === 'music') onMusicToggle?.();
    if (action === 'artwork') onArtworkToggle?.();
    if (action === 'models3d') onModels3DToggle?.();
  });
  document.addEventListener('pointermove', event => {
    if (!queue.length) return;
    if (lastPointer && event.clientX === lastPointer.x && event.clientY === lastPointer.y) return;
    lastPointer = { x: event.clientX, y: event.clientY };
    wakeControls();
  });
  document.addEventListener('pointerdown', () => wakeControls());
  document.addEventListener('wheel', () => wakeControls(), { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!queue.length) return;
    if (document.hidden) suspend();
    else {
      resume();
      wakeControls();
    }
    onPause?.(paused || document.hidden);
  });
  document.addEventListener('keydown', event => {
    if (!queue.length || event.defaultPrevented) return;
    if (event.target?.closest?.('input, textarea, select')) return;
    if (document.querySelector?.('dialog[open]')) return;
    wakeControls();
    if (event.key === 'Escape') {
      event.preventDefault();
      stop();
    } else if (event.key === 'F6') {
      event.preventDefault();
      pauseButton.focus({ preventScroll: true });
    } else if (event.key === ' ' && !event.target?.closest?.('button, a, input, select, textarea')) {
      event.preventDefault();
      setPaused(!paused);
    } else if ((event.key === '[' || event.key === ']') && !event.target?.closest?.('input, textarea')) {
      event.preventDefault();
      onEraStep?.(event.key === '[' ? -1 : 1, { fromBoundary: false });
    } else if ((event.key === 'm' || event.key === 'M') && !event.target?.closest?.('input, textarea')) {
      event.preventDefault();
      onMusicToggle?.();
    } else if ((event.key === 'a' || event.key === 'A') && !event.target?.closest?.('input, textarea')) {
      event.preventDefault();
      onArtworkToggle?.();
    } else if (event.key === '3' && !event.target?.closest?.('input, textarea')) {
      event.preventDefault();
      onModels3DToggle?.();
    } else if (['ArrowLeft', 'ArrowRight'].includes(event.key) && !event.target?.closest?.('.era-timeline')) {
      event.preventDefault();
      const dir = event.key === 'ArrowLeft' ? -1 : 1;
      if (event.shiftKey) onEraStep?.(dir, { fromBoundary: false });
      else step(dir);
    }
  });

  return {
    start, stop, select, setPaused, wakeControls,
    get active() { return queue.length > 0; },
    get paused() { return paused; },
    get autoAdvance() { return autoAdvance; },
  };
}
