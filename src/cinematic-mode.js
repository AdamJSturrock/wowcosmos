const shotDuration = 8200;
const defaultIdleDelay = 2800;

export function createCinematicMode({ shell, controls, playShot, onStart, onStop, onPause, idleDelay = defaultIdleDelay }) {
  const document = shell.ownerDocument;
  const window = document.defaultView;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pauseButton = controls.querySelector('[data-tour="pause"]');
  const exploreButton = controls.querySelector('[data-tour="explore"]');
  let queue = [];
  let index = 0;
  let task;
  let timer;
  let idleTimer;
  let lastPointer;
  let started;
  let remaining;
  let paused = false;
  let current;
  let returnFocus;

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
      if (queue.length) setIdle(true);
    }, idleDelay);
  }

  function suspend() {
    if (started === undefined) return;
    window.clearTimeout(timer);
    remaining = Math.max(0, remaining - (window.performance.now() - started));
    started = undefined;
  }

  function resume() {
    if (paused || document.hidden || remaining === undefined || started !== undefined) return;
    started = window.performance.now();
    timer = window.setTimeout(() => step(1), remaining);
  }

  function setPaused(next) {
    paused = next;
    pauseButton.textContent = paused ? 'Play' : 'Pause';
    if (paused) suspend();
    else resume();
    onPause?.(paused || document.hidden);
  }

  async function showShot() {
    suspend();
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
    await playShot(shot, { index, count: queue.length, reducedMotion: motion.matches, signal, shown,
      paused: () => paused || document.hidden });
    if (signal.aborted) return;
    remaining = shot.duration ?? shotDuration;
    resume();
  }

  function step(direction) {
    if (!queue.length) return;
    index = (index + direction + queue.length) % queue.length;
    showShot();
  }

  function select(shots) {
    if (!queue.length || !shots.length) return;
    queue = shots;
    index = 0;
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
    onStart?.();
    setPaused(motion.matches);
    wakeControls();
    controls.querySelector('[data-tour="exit"]').focus({ preventScroll: true });
    showShot();
  }

  function stop(explore = false) {
    if (!queue.length) return;
    clearIdle();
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
    wakeControls();
    if (event.key === 'Escape') {
      event.preventDefault();
      stop();
    } else if (event.key === 'F6') {
      event.preventDefault();
      pauseButton.focus({ preventScroll: true });
    } else if (['ArrowLeft', 'ArrowRight'].includes(event.key) && !event.target.closest('.era-timeline')) {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  return { start, stop, select, get active() { return queue.length > 0; } };
}
