// Feathered-edge zone artwork & concept art stage for Cinematic Mode.
// Renders in front of the map canvas and strictly behind cinematic controls and fade curtains.
import { placeMedia } from './lore-media.js';

const asset = name => new URL(`./${name}.webp`, import.meta.url).href;

// Curated artwork for iconic stops & continents that lack a direct wiki lead image.
const stopArtworkFallbacks = {
  worlds: { src: asset('home-hero-cosmos'), title: 'The Great Dark Beyond', credit: 'WoWCosmos Atlas' },
  azeroth: { src: asset('home-feature-cinematic'), title: 'Azeroth', credit: 'WoWCosmos Atlas' },
  'eastern-kingdoms': { src: asset('home-card-classic'), title: 'Eastern Kingdoms', credit: 'WoWCosmos Atlas' },
  kalimdor: { src: asset('home-card-forever'), title: 'Kalimdor', credit: 'WoWCosmos Atlas' },
  quelthalas: { src: asset('home-card-midnight'), title: 'Quel’Thalas', credit: 'WoWCosmos Atlas' },
  icecrown: { src: asset('home-tour-arthas'), title: 'Icecrown & the Frozen Throne', credit: 'WoWCosmos Atlas' },
  undercity: { src: asset('home-tour-sylvanas'), title: 'The Undercity', credit: 'WoWCosmos Atlas' },
  'tirisfal-glades': { src: asset('home-tour-sylvanas'), title: 'Tirisfal Glades', credit: 'WoWCosmos Atlas' },
  'stormwind-city': { src: '/src/audio-tours/titles/title-anduin-stormwind.webp', title: 'Stormwind City', credit: 'WoWCosmos Original Art' },
  stormwind: { src: '/src/audio-tours/titles/title-anduin-stormwind.webp', title: 'Stormwind', credit: 'WoWCosmos Original Art' },
  orgrimmar: { src: '/src/audio-tours/art/orgrimmar.webp', title: 'Orgrimmar', credit: 'Blizzard Entertainment' },
  northrend: { src: '/src/audio-tours/titles/expansion-wrath.webp', title: 'Northrend', credit: 'WoWCosmos Original Art' },
  dragonblight: { src: '/src/audio-tours/art/wyrmrest-temple.webp', title: 'Dragonblight', credit: 'Blizzard Entertainment' },
  'culling-of-stratholme': { src: '/src/audio-tours/art/stratholme.webp', title: 'Stratholme', credit: 'Blizzard Entertainment' },
  'blasted-lands': { src: '/src/audio-tours/art/dark-portal.webp', title: 'The Dark Portal', credit: 'Blizzard Entertainment' },
  'old-hillsbrad-foothills': { src: '/src/audio-tours/titles/expansion-classic.webp', title: 'Old Hillsbrad Foothills', credit: 'WoWCosmos Original Art' },
  'black-morass': { src: '/src/audio-tours/art/dark-portal.webp', title: 'The Black Morass', credit: 'Blizzard Entertainment' },
  'battle-for-mount-hyjal': { src: asset('caverns-of-time-sky'), title: 'Battle for Mount Hyjal', credit: 'WoWCosmos Atlas' },
  'the-maelstrom': { src: '/src/audio-tours/titles/expansion-cataclysm.webp', title: 'The Maelstrom', credit: 'WoWCosmos Original Art' },
  'the-maelstrom-rift': { src: '/src/audio-tours/titles/expansion-cataclysm.webp', title: 'The Maelstrom Rift', credit: 'WoWCosmos Original Art' },
  vashjir: { src: '/src/elemental-throne-of-the-tides.webp', title: 'Vashj’ir', credit: 'Blizzard Entertainment' },
  'mount-hyjal': { src: '/src/audio-tours/art/nordrassil.webp', title: 'Mount Hyjal', credit: 'Blizzard Entertainment' },
  'well-of-eternity': { src: '/src/audio-tours/art/well-of-eternity.webp', title: 'The Well of Eternity', credit: 'Blizzard Entertainment' },
  'dragon-soul': { src: '/src/audio-tours/art/deathwing.webp', title: 'Dragon Soul', credit: 'Blizzard Entertainment' },
  'darkmoon-island': { src: asset('darkmoon-island'), title: 'Darkmoon Island', credit: 'WoWCosmos Atlas' },
  pandaria: { src: '/src/audio-tours/titles/expansion-mists.webp', title: 'Pandaria', credit: 'WoWCosmos Original Art' },
  'broken-isles': { src: '/src/audio-tours/titles/expansion-legion.webp', title: 'The Broken Isles', credit: 'WoWCosmos Original Art' },
  'dalaran-broken-isles': { src: '/src/audio-tours/art/dalaran.webp', title: 'Dalaran', credit: 'Blizzard Entertainment' },
  'kul-tiras': { src: '/src/audio-tours/titles/expansion-battle-for-azeroth.webp', title: 'Kul Tiras', credit: 'WoWCosmos Original Art' },
  zandalar: { src: '/src/audio-tours/art/dazaralor.webp', title: 'Zandalar', credit: 'Blizzard Entertainment' },
  'dragon-isles': { src: '/src/audio-tours/titles/expansion-dragonflight.webp', title: 'The Dragon Isles', credit: 'WoWCosmos Original Art' },
  amirdrassil: { src: '/src/audio-tours/art/amirdrassil.webp', title: 'Amirdrassil', credit: 'Blizzard Entertainment' },
  'khaz-algar': { src: '/src/audio-tours/titles/expansion-the-war-within.webp', title: 'Khaz Algar', credit: 'WoWCosmos Original Art' },
  dornogal: { src: '/src/audio-tours/art/dornogal.webp', title: 'Dornogal', credit: 'Blizzard Entertainment' },
  teldrassil: { src: '/src/audio-tours/art/teldrassil.webp', title: 'Teldrassil', credit: 'Blizzard Entertainment' },
  'silverpine-forest': { src: '/src/audio-tours/art/gilneas.webp', title: 'Silverpine Forest', credit: 'Blizzard Entertainment' },
};

export function resolveCinematicArtwork({ shot, catalog, expansion, previousSrc = '' } = {}) {
  if (!shot) return [];
  const candidates = [];
  const seen = new Set();

  function push(entry, source) {
    if (!entry?.src || seen.has(entry.src)) return;
    seen.add(entry.src);
    candidates.push({
      src: entry.src,
      title: entry.title || shot.name || '',
      credit: entry.credit || '',
      source,
    });
  }

  if (catalog && expansion && shot.kind !== 'worlds' && shot.kind !== 'world') {
    const media = placeMedia({ id: shot.id, place: shot.place, catalog, expansion });
    for (const frame of media?.frames || []) {
      if (!frame?.image) continue;
      push({ src: frame.image, title: frame.name || shot.name, credit: frame.credit || '' }, 'zone');
    }
  }

  const curated = stopArtworkFallbacks[shot.id];
  if (curated) {
    // Avoid repeating the exact same curated fallback across consecutive shots.
    if (candidates.length > 0 || curated.src !== previousSrc) {
      push(curated, 'curated');
    }
  }

  return candidates;
}

const defaultLeadInMs = 420;
const defaultFadeOutMarginMs = 1250;
const minHoldMs = 1800;

export function createCinematicStage(container, {
  onStateChange,
  leadInMs = defaultLeadInMs,
  fadeOutMarginMs = defaultFadeOutMarginMs,
  ImageCtor,
} = {}) {
  if (!container) {
    return {
      show() {},
      fadeOut() {},
      clear() {},
      setPaused() {},
      setEnabled() {},
      toggle() { return false; },
      get enabled() { return false; },
      get currentSrc() { return ''; },
    };
  }

  const doc = container.ownerDocument;
  const win = doc?.defaultView || globalThis;
  const Img = ImageCtor || win.Image || globalThis.Image;
  const now = () => (win.performance?.now ? win.performance.now() : Date.now());
  const raf = typeof win.requestAnimationFrame === 'function'
    ? fn => win.requestAnimationFrame(fn)
    : fn => fn();

  const slotA = container.querySelector('[data-cinematic-slot="a"]');
  const slotB = container.querySelector('[data-cinematic-slot="b"]');
  const titleEl = container.querySelector('.cinematic-art-title');
  const creditEl = container.querySelector('.cinematic-art-credit');

  let enabled = true;
  let paused = false;
  let activeSlot = 0; // 0 = A, 1 = B
  let currentSrc = '';
  let pendingToken = 0;
  let lastRequest = null;

  // Pause-aware single phase timer (used for lead-in reveal and end-of-shot fade-out).
  let phaseTimer;
  let phaseStarted;
  let phaseRemaining;
  let phaseAction;

  function clearPhaseTimer() {
    if (phaseTimer !== undefined) win.clearTimeout(phaseTimer);
    phaseTimer = undefined;
    phaseStarted = undefined;
    phaseRemaining = undefined;
    phaseAction = undefined;
  }

  function schedulePhase(delayMs, action) {
    clearPhaseTimer();
    phaseRemaining = Math.max(0, delayMs);
    phaseAction = action;
    if (!paused) armPhaseTimer();
  }

  function armPhaseTimer() {
    if (paused || phaseAction === undefined || phaseTimer !== undefined) return;
    phaseStarted = now();
    phaseTimer = win.setTimeout(() => {
      const fn = phaseAction;
      clearPhaseTimer();
      fn?.();
    }, phaseRemaining);
  }

  function suspendPhaseTimer() {
    if (phaseStarted === undefined) return;
    win.clearTimeout(phaseTimer);
    phaseTimer = undefined;
    phaseRemaining = Math.max(0, phaseRemaining - (now() - phaseStarted));
    phaseStarted = undefined;
  }

  function applyCue(cue, orientation, duration, reducedMotion) {
    const nextSlot = activeSlot === 0 ? slotB : slotA;
    const prevSlot = activeSlot === 0 ? slotA : slotB;
    if (!nextSlot || !prevSlot) return;

    nextSlot.src = cue.src;
    nextSlot.alt = cue.title || '';
    container.dataset.orientation = orientation;

    // Restart the Ken Burns drift cleanly on the incoming slot.
    nextSlot.classList.remove('is-visible');
    if (typeof nextSlot.offsetWidth === 'number') void nextSlot.offsetWidth;
    nextSlot.classList.add('is-visible');
    prevSlot.classList.remove('is-visible');

    activeSlot = activeSlot === 0 ? 1 : 0;
    currentSrc = cue.src;

    if (titleEl) titleEl.textContent = cue.title || '';
    if (creditEl) {
      creditEl.textContent = cue.credit || '';
      creditEl.hidden = !cue.credit;
    }

    container.hidden = false;
    raf(() => {
      if (enabled && currentSrc === cue.src) {
        container.classList.add('is-active');
      }
    });

    if (!reducedMotion && duration > 0) {
      const holdMs = Math.max(minHoldMs, duration - fadeOutMarginMs);
      schedulePhase(holdMs, () => {
        container.classList.remove('is-active');
      });
    }
  }

  function fadeOut() {
    pendingToken++;
    clearPhaseTimer();
    container.classList.remove('is-active');
  }

  function show(candidates, { duration = 7400, reducedMotion = false, paused: nextPaused } = {}) {
    if (nextPaused !== undefined) setPaused(nextPaused);
    lastRequest = { candidates: candidates || [], duration, reducedMotion };
    pendingToken++;
    clearPhaseTimer();

    if (!enabled || !lastRequest.candidates.length) {
      container.classList.remove('is-active');
      return;
    }

    const token = pendingToken;
    const list = lastRequest.candidates;

    function tryLoad(index) {
      if (token !== pendingToken) return;
      if (index >= list.length) {
        container.classList.remove('is-active');
        return;
      }
      const cue = list[index];
      const preloader = new Img();
      preloader.decoding = 'async';
      preloader.referrerPolicy = 'no-referrer';
      preloader.onload = () => {
        if (token !== pendingToken || !enabled) return;
        const orientation = preloader.naturalHeight > preloader.naturalWidth ? 'portrait' : 'landscape';
        const delay = reducedMotion ? 0 : leadInMs;
        if (delay > 0) {
          schedulePhase(delay, () => {
            if (token !== pendingToken || !enabled) return;
            applyCue(cue, orientation, Math.max(0, duration - delay), reducedMotion);
          });
        } else {
          applyCue(cue, orientation, duration, reducedMotion);
        }
      };
      preloader.onerror = () => {
        if (token !== pendingToken) return;
        tryLoad(index + 1);
      };
      preloader.src = cue.src;
    }

    tryLoad(0);
  }

  function setPaused(next) {
    const nextPaused = Boolean(next);
    if (nextPaused === paused) return;
    paused = nextPaused;
    if (container.dataset) container.dataset.paused = String(paused);
    if (paused) suspendPhaseTimer();
    else armPhaseTimer();
  }

  function setEnabled(next) {
    const nextEnabled = Boolean(next);
    if (nextEnabled === enabled) return enabled;
    enabled = nextEnabled;
    onStateChange?.(enabled);
    if (!enabled) {
      fadeOut();
    } else if (lastRequest?.candidates?.length) {
      show(lastRequest.candidates, {
        duration: lastRequest.duration,
        reducedMotion: lastRequest.reducedMotion,
      });
    }
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function clear() {
    pendingToken++;
    clearPhaseTimer();
    currentSrc = '';
    lastRequest = null;
    paused = false;
    if (container.dataset) {
      delete container.dataset.paused;
      delete container.dataset.orientation;
    }
    container.classList.remove('is-active');
    slotA?.classList.remove('is-visible');
    slotB?.classList.remove('is-visible');
    container.hidden = true;
  }

  return {
    show,
    fadeOut,
    clear,
    setPaused,
    setEnabled,
    toggle,
    get enabled() { return enabled; },
    get currentSrc() { return currentSrc; },
  };
}
