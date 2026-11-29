const shotDuration = 7200;
const readinessLimit = 5200;
const controlsTimeout = 2200;

export function createCinematicMode({
  shell, exitButton, idleRegions = [], playShot, onStart, onStop, onError,
}) {
  const document = shell.ownerDocument;
  const window = document.defaultView;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controlRegions = new Set([exitButton, ...idleRegions].filter(Boolean));
  const hoveredRegions = new Set();
  let active = false;
  let queue = [];
  let index = 0;
  let shotTask;
  let pendingAdvance;
  let advanceTimer;
  let idleTimer;
  let returnFocus;

  function keepControlsVisible() {
    return hoveredRegions.size || [...controlRegions].some(region => region.contains(document.activeElement));
  }

  function reveal() {
    if (!active) return;
    shell.dataset.cinematicControls = 'true';
    window.clearTimeout(idleTimer);
    if (!keepControlsVisible()) {
      idleTimer = window.setTimeout(() => {
        if (!keepControlsVisible()) shell.dataset.cinematicControls = 'false';
      }, controlsTimeout);
    }
  }

  function cancelShot() {
    shotTask?.abort();
    shotTask = undefined;
    window.clearTimeout(advanceTimer);
    pendingAdvance = undefined;
  }

  function resumeAdvance() {
    if (!pendingAdvance || document.hidden) return;
    pendingAdvance.startedAt = window.performance.now();
    advanceTimer = window.setTimeout(() => {
      const run = pendingAdvance.run;
      pendingAdvance = undefined;
      run();
    }, pendingAdvance.remaining);
  }

  function advanceAfter(remaining, run) {
    pendingAdvance = { remaining, run, startedAt: null };
    resumeAdvance();
  }

  async function showShot() {
    const shot = queue[index];
    const task = new AbortController();
    const { signal } = task;
    shotTask = task;
    let readinessTimer;
    let finishWaiting;
    const readyOrTimeout = new Promise(resolve => {
      finishWaiting = resolve;
      readinessTimer = window.setTimeout(resolve, readinessLimit);
    });
    signal.addEventListener('abort', finishWaiting, { once: true });
    try {
      await Promise.race([playShot(shot, { reducedMotion: motion.matches, signal }), readyOrTimeout]);
    } catch (error) {
      if (!signal.aborted) onError?.(error, shot);
    } finally {
      signal.removeEventListener('abort', finishWaiting);
      window.clearTimeout(readinessTimer);
    }
    if (signal.aborted) return;
    const duration = Number.isFinite(shot.duration) && shot.duration >= 0 ? shot.duration : shotDuration;
    advanceAfter(duration, () => {
      task.abort();
      index = (index + 1) % queue.length;
      showShot();
    });
  }

  function select(shots) {
    const next = Array.from(shots || []).filter(Boolean);
    if (!active || !next.length) return false;
    cancelShot();
    queue = next;
    index = 0;
    reveal();
    advanceAfter(0, showShot);
    return true;
  }

  function start(shots) {
    const next = Array.from(shots || []).filter(Boolean);
    if (!next.length) return false;
    if (!active) {
      active = true;
      returnFocus = document.activeElement;
      returnFocus?.blur?.();
      shell.dataset.cinematic = 'true';
      onStart?.();
    }
    return select(next);
  }

  function stop() {
    if (!active) return;
    active = false;
    cancelShot();
    queue = [];
    window.clearTimeout(idleTimer);
    hoveredRegions.clear();
    delete shell.dataset.cinematic;
    delete shell.dataset.cinematicControls;
    onStop?.();
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = undefined;
  }

  document.addEventListener('visibilitychange', () => {
    if (!active || !pendingAdvance) return;
    if (!document.hidden) {
      resumeAdvance();
    } else if (pendingAdvance.startedAt !== null) {
      window.clearTimeout(advanceTimer);
      pendingAdvance.remaining = Math.max(0, pendingAdvance.remaining - (window.performance.now() - pendingAdvance.startedAt));
      pendingAdvance.startedAt = null;
    }
  });

  for (const region of controlRegions) {
    region.addEventListener('pointerenter', event => {
      if (active && event.pointerType !== 'touch') hoveredRegions.add(region);
      reveal();
    });
    region.addEventListener('pointerleave', () => {
      hoveredRegions.delete(region);
      reveal();
    });
    region.addEventListener('focusin', reveal);
    region.addEventListener('focusout', () => queueMicrotask(reveal));
  }

  shell.addEventListener('pointermove', reveal, { passive: true });
  shell.addEventListener('pointerdown', reveal, { passive: true });
  exitButton?.addEventListener('click', stop);
  document.addEventListener('keydown', event => {
    if (!active) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      stop();
    } else if (event.key === 'F6') {
      event.preventDefault();
      reveal();
      exitButton?.focus({ preventScroll: true });
    } else if (event.key === 'Tab') reveal();
  });

  return { start, stop, select, reveal, get active() { return active; } };
}
