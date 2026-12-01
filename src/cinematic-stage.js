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
  'stormwind-city': { src: '/covers/exploring-azeroth-eastern-kingdoms-512.webp', title: 'Stormwind City', credit: 'Exploring Azeroth' },
  stormwind: { src: '/covers/exploring-azeroth-eastern-kingdoms-512.webp', title: 'Stormwind', credit: 'Exploring Azeroth' },
  orgrimmar: { src: '/covers/exploring-azeroth-kalimdor-512.webp', title: 'Orgrimmar', credit: 'Exploring Azeroth' },
  northrend: { src: '/covers/exploring-azeroth-northrend-512.webp', title: 'Northrend', credit: 'Exploring Azeroth' },
  dragonblight: { src: '/covers/arthas-rise-of-the-lich-king-512.webp', title: 'Dragonblight', credit: 'Rise of the Lich King' },
  'culling-of-stratholme': { src: asset('lore-eastern-plaguelands'), title: 'Stratholme', credit: 'Warcraft Concept Art' },
  'blasted-lands': { src: '/covers/beyond-the-dark-portal-512.webp', title: 'The Dark Portal', credit: 'Beyond the Dark Portal' },
  'old-hillsbrad-foothills': { src: '/covers/lord-of-the-clans-512.webp', title: 'Old Hillsbrad Foothills', credit: 'Lord of the Clans' },
  'black-morass': { src: '/covers/the-last-guardian-512.webp', title: 'The Black Morass', credit: 'The Last Guardian' },
  'battle-for-mount-hyjal': { src: asset('caverns-of-time-sky'), title: 'Battle for Mount Hyjal', credit: 'WoWCosmos Atlas' },
  'the-maelstrom': { src: '/covers/the-well-of-eternity-512.webp', title: 'The Maelstrom', credit: 'War of the Ancients' },
  'the-maelstrom-rift': { src: '/covers/thrall-twilight-of-the-aspects-512.webp', title: 'The Maelstrom Rift', credit: 'Twilight of the Aspects' },
  vashjir: { src: '/covers/the-shattering-512.webp', title: 'Vashj’ir', credit: 'The Shattering' },
  'mount-hyjal': { src: '/covers/the-sundering-512.webp', title: 'Mount Hyjal', credit: 'The Sundering' },
  'well-of-eternity': { src: '/covers/the-well-of-eternity-512.webp', title: 'The Well of Eternity', credit: 'War of the Ancients' },
  'dragon-soul': { src: '/covers/thrall-twilight-of-the-aspects-512.webp', title: 'Dragon Soul', credit: 'Twilight of the Aspects' },
  'darkmoon-island': { src: asset('darkmoon-island'), title: 'Darkmoon Island', credit: 'WoWCosmos Atlas' },
  pandaria: { src: '/covers/exploring-azeroth-pandaria-512.webp', title: 'Pandaria', credit: 'Exploring Azeroth' },
  'broken-isles': { src: '/covers/illidan-512.webp', title: 'The Broken Isles', credit: 'Legion Chronicle' },
  'dalaran-broken-isles': { src: asset('dalaran-broken-isles'), title: 'Dalaran', credit: 'WoWCosmos Atlas' },
  'kul-tiras': { src: '/covers/exploring-azeroth-islands-and-isles-512.webp', title: 'Kul Tiras', credit: 'Exploring Azeroth' },
  zandalar: { src: '/covers/exploring-azeroth-islands-and-isles-512.webp', title: 'Zandalar', credit: 'Exploring Azeroth' },
  'dragon-isles': { src: '/covers/the-dragonflight-codex-512.webp', title: 'The Dragon Isles', credit: 'The Dragonflight Codex' },
  amirdrassil: { src: asset('amirdrassil-early-chart'), title: 'Amirdrassil', credit: 'WoWCosmos Atlas' },
  'khaz-algar': { src: '/covers/crossroads-the-war-within-anthology-512.webp', title: 'Khaz Algar', credit: 'The War Within' },
  dornogal: { src: '/covers/the-voices-within-512.webp', title: 'Dornogal', credit: 'The War Within' },
  teldrassil: { src: '/covers/before-the-storm-512.webp', title: 'Teldrassil', credit: 'Before the Storm' },
  'silverpine-forest': { src: '/covers/curse-of-the-worgen-512.webp', title: 'Silverpine Forest', credit: 'Curse of the Worgen' },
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
