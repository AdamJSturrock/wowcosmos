// Feathered-edge zone artwork & concept art stage for Cinematic Mode.
// Renders in front of the map canvas and strictly behind cinematic controls and fade curtains.
import { placeMedia } from './lore-media.js';
import { instanceCatalog, resolveInstanceForPlace } from './instances.js';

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
  let currentOrientation = '';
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

  const swapFadeMs = 380;

  function commitCueSlot(cue, orientation, duration, reducedMotion, hardSwap) {
    const nextSlot = activeSlot === 0 ? slotB : slotA;
    const prevSlot = activeSlot === 0 ? slotA : slotB;
    if (!nextSlot || !prevSlot) return;

    if (container.dataset) delete container.dataset.swapping;
    if (hardSwap) {
      if (prevSlot.style) prevSlot.style.transition = 'none';
      prevSlot.classList.remove('is-visible');
      if (typeof prevSlot.offsetWidth === 'number') void prevSlot.offsetWidth;
      if (prevSlot.style) prevSlot.style.transition = '';
    }

    nextSlot.src = cue.src;
    nextSlot.alt = cue.title || '';
    container.dataset.orientation = orientation;

    // Restart the Ken Burns drift cleanly on the incoming slot.
    nextSlot.classList.remove('is-visible');
    if (typeof nextSlot.offsetWidth === 'number') void nextSlot.offsetWidth;
    nextSlot.classList.add('is-visible');
    if (!hardSwap) prevSlot.classList.remove('is-visible');

    activeSlot = activeSlot === 0 ? 1 : 0;
    currentSrc = cue.src;
    currentOrientation = orientation;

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

  function applyCue(cue, orientation, duration, reducedMotion) {
    const wasActive = !container.hidden && container.classList.contains('is-active');
    const orientationChanged = Boolean(currentOrientation && currentOrientation !== orientation);
    if (wasActive && orientationChanged && !reducedMotion) {
      // Fade out completely before changing container aspect ratio so outgoing art never squashes.
      if (container.dataset) container.dataset.swapping = 'true';
      container.classList.remove('is-active');
      const token = pendingToken;
      schedulePhase(swapFadeMs, () => {
        if (token !== pendingToken || !enabled) return;
        commitCueSlot(cue, orientation, Math.max(0, duration - swapFadeMs), reducedMotion, true);
      });
      return;
    }
    commitCueSlot(cue, orientation, duration, reducedMotion, !wasActive);
  }

  function fadeOut() {
    pendingToken++;
    clearPhaseTimer();
    if (container.dataset) delete container.dataset.swapping;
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
    currentOrientation = '';
    lastRequest = null;
    paused = false;
    if (container.dataset) {
      delete container.dataset.paused;
      delete container.dataset.orientation;
      delete container.dataset.swapping;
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

function cinematicLightingForExpansion(expansionId) {
  if (expansionId === 'wrath' || expansionId === 'shadowlands') return 'frost';
  if (expansionId === 'burning-crusade' || expansionId === 'legion') return 'fel';
  if (expansionId === 'cataclysm' || expansionId === 'dragonflight') return 'ember';
  if (expansionId === 'the-war-within' || expansionId === 'midnight' || expansionId === 'battle-for-azeroth') return 'void';
  return 'gold';
}

const CINEMATIC_3D_MODELS = {
  icecrown: { bossId: 1636, lighting: 'frost', name: 'The Lich King', subtitle: 'Icecrown Citadel', expansion: 'wrath' },
  'icecrown-citadel': { bossId: 1636, lighting: 'frost', name: 'The Lich King', subtitle: 'Icecrown Citadel', expansion: 'wrath' },
  'shadowmoon-valley': { bossId: 1590, lighting: 'fel', name: 'Illidan Stormrage', subtitle: 'Black Temple', expansion: 'burning-crusade' },
  'black-temple': { bossId: 1590, lighting: 'fel', name: 'Illidan Stormrage', subtitle: 'Black Temple', expansion: 'burning-crusade' },
  'burning-steppes': { bossId: 1528, lighting: 'ember', name: 'Ragnaros', subtitle: 'Molten Core', expansion: 'classic' },
  'blackrock-mountain': { bossId: 1528, lighting: 'ember', name: 'Ragnaros', subtitle: 'Molten Core', expansion: 'classic' },
  'molten-core': { bossId: 1528, lighting: 'ember', name: 'Ragnaros', subtitle: 'Molten Core', expansion: 'classic' },
  'searing-gorge': { bossId: 1536, lighting: 'ember', name: 'Nefarian', subtitle: 'Blackwing Lair', expansion: 'classic' },
  'blackwing-lair': { bossId: 1536, lighting: 'ember', name: 'Nefarian', subtitle: 'Blackwing Lair', expansion: 'classic' },
  'mount-hyjal': { bossId: 198, lighting: 'ember', name: 'Ragnaros', subtitle: 'Firelands', expansion: 'cataclysm' },
  firelands: { bossId: 198, lighting: 'ember', name: 'Ragnaros', subtitle: 'Firelands', expansion: 'cataclysm' },
  'storm-peaks': { bossId: 1650, lighting: 'frost', name: 'Algalon the Observer', subtitle: 'Ulduar', expansion: 'wrath' },
  'the-storm-peaks': { bossId: 1650, lighting: 'frost', name: 'Algalon the Observer', subtitle: 'Ulduar', expansion: 'wrath' },
  ulduar: { bossId: 1649, lighting: 'void', name: 'Yogg-Saron', subtitle: 'Ulduar', expansion: 'wrath' },
  'dustwallow-marsh': { bossId: 1651, lighting: 'ember', name: 'Onyxia', subtitle: 'Onyxia’s Lair', expansion: 'classic' },
  'onyxias-lair': { bossId: 1651, lighting: 'ember', name: 'Onyxia', subtitle: 'Onyxia’s Lair', expansion: 'classic' },
  silithus: { bossId: 1551, lighting: 'void', name: 'C’Thun', subtitle: 'Temple of Ahn’Qiraj', expansion: 'classic' },
  'silithus-before-the-wound': { bossId: 1551, lighting: 'void', name: 'C’Thun', subtitle: 'Temple of Ahn’Qiraj', expansion: 'classic' },
  ahnqiraj: { bossId: 1551, lighting: 'void', name: 'C’Thun', subtitle: 'Temple of Ahn’Qiraj', expansion: 'classic' },
  'temple-of-ahnqiraj': { bossId: 1551, lighting: 'void', name: 'C’Thun', subtitle: 'Temple of Ahn’Qiraj', expansion: 'classic' },
  'isle-of-queldanas': { bossId: 1596, lighting: 'fel', name: 'Kil’jaeden', subtitle: 'Sunwell Plateau', expansion: 'burning-crusade' },
  'sunwell-plateau': { bossId: 1596, lighting: 'fel', name: 'Kil’jaeden', subtitle: 'Sunwell Plateau', expansion: 'burning-crusade' },
  argus: { bossId: 2031, lighting: 'void', name: 'Argus the Unmaker', subtitle: 'Antorus, the Burning Throne', expansion: 'legion' },
  'antoran-wastes': { bossId: 2031, lighting: 'void', name: 'Argus the Unmaker', subtitle: 'Antorus, the Burning Throne', expansion: 'legion' },
  antorus: { bossId: 2031, lighting: 'void', name: 'Argus the Unmaker', subtitle: 'Antorus, the Burning Throne', expansion: 'legion' },
  'antorus-the-burning-throne': { bossId: 2031, lighting: 'void', name: 'Argus the Unmaker', subtitle: 'Antorus, the Burning Throne', expansion: 'legion' },
  'emerald-dream': { bossId: 2519, lighting: 'ember', name: 'Fyrakk the Blazing', subtitle: 'Amirdrassil, the Dream’s Hope', expansion: 'dragonflight' },
  amirdrassil: { bossId: 2519, lighting: 'ember', name: 'Fyrakk the Blazing', subtitle: 'Amirdrassil, the Dream’s Hope', expansion: 'dragonflight' },
  'amirdrassil-the-dreams-hope': { bossId: 2519, lighting: 'ember', name: 'Fyrakk the Blazing', subtitle: 'Amirdrassil, the Dream’s Hope', expansion: 'dragonflight' },
  'dragon-isles': { bossId: 2519, lighting: 'ember', name: 'Fyrakk the Blazing', subtitle: 'Dragon Isles', expansion: 'dragonflight' },
  'azj-kahet': { bossId: 2602, lighting: 'void', name: 'Queen Ansurek', subtitle: 'Nerub-ar Palace', expansion: 'the-war-within' },
  'khaz-algar': { bossId: 2602, lighting: 'void', name: 'Queen Ansurek', subtitle: 'Nerub-ar Palace', expansion: 'the-war-within' },
  'nerubar-palace': { bossId: 2602, lighting: 'void', name: 'Queen Ansurek', subtitle: 'Nerub-ar Palace', expansion: 'the-war-within' },
  'nerub-ar-palace': { bossId: 2602, lighting: 'void', name: 'Queen Ansurek', subtitle: 'Nerub-ar Palace', expansion: 'the-war-within' },
  netherstorm: { showcaseSlug: 'tempest-keep', lighting: 'void', name: 'Tempest Keep', subtitle: 'Netherstorm · Outland' },
  'tempest-keep': { showcaseSlug: 'tempest-keep', lighting: 'void', name: 'Tempest Keep', subtitle: 'Netherstorm · Outland' },
  'the-eye': { showcaseSlug: 'tempest-keep', lighting: 'void', name: 'Tempest Keep', subtitle: 'Netherstorm · Outland' },
  'azuremyst-isle': { showcaseSlug: 'exodar', lighting: 'gold', name: 'The Exodar', subtitle: 'Azuremyst Isle' },
  'the-exodar': { showcaseSlug: 'exodar', lighting: 'gold', name: 'The Exodar', subtitle: 'Azuremyst Isle' },
  exodar: { showcaseSlug: 'exodar', lighting: 'gold', name: 'The Exodar', subtitle: 'Azuremyst Isle' },
  macaree: { showcaseSlug: 'vindicaar', lighting: 'gold', name: 'The Vindicaar', subtitle: 'Argus' },
  eredath: { showcaseSlug: 'vindicaar', lighting: 'gold', name: 'The Vindicaar', subtitle: 'Argus' },
  'eredath-macaree': { showcaseSlug: 'vindicaar', lighting: 'gold', name: 'The Vindicaar', subtitle: 'Argus' },
  krokuun: { showcaseSlug: 'vindicaar', lighting: 'gold', name: 'The Vindicaar', subtitle: 'Argus' },
  westfall: { bossId: 91, lighting: 'gold', name: 'Foe Reaper 5000', subtitle: 'Deadmines', expansion: 'classic' },
  deadmines: { bossId: 91, lighting: 'gold', name: 'Foe Reaper 5000', subtitle: 'Deadmines', expansion: 'classic' },
  ashenvale: { bossId: 444, lighting: 'void', name: 'Aku’mai', subtitle: 'Blackfathom Deeps', expansion: 'classic' },
  darkshore: { bossId: 444, lighting: 'void', name: 'Aku’mai', subtitle: 'Blackfathom Deeps', expansion: 'classic' },
  'blackfathom-deeps': { bossId: 444, lighting: 'void', name: 'Aku’mai', subtitle: 'Blackfathom Deeps', expansion: 'classic' },
  mardum: { showcaseSlug: 'fel-hammer', lighting: 'fel', name: 'The Fel Hammer', subtitle: 'Mardum' },
  'the-fel-hammer': { showcaseSlug: 'fel-hammer', lighting: 'fel', name: 'The Fel Hammer', subtitle: 'Mardum' },
  dalaran: { showcaseSlug: 'dalaran', lighting: 'frost', name: 'Dalaran', subtitle: 'City of the Kirin Tor' },
  'dalaran-broken-isles': { showcaseSlug: 'dalaran', lighting: 'frost', name: 'Dalaran', subtitle: 'City of the Kirin Tor' },
  'crystalsong-forest': { showcaseSlug: 'dalaran', lighting: 'frost', name: 'Dalaran', subtitle: 'Northrend' },
  nagrand: { showcaseSlug: 'genedar', lighting: 'void', name: 'The Genedar', subtitle: 'Nagrand · Outland' },
  'stormwind-city': { showcaseSlug: 'anduin', lighting: 'gold', name: 'Anduin Wrynn', subtitle: 'Stormwind City' },
  stormwind: { showcaseSlug: 'anduin', lighting: 'gold', name: 'Anduin Wrynn', subtitle: 'Stormwind City' },
  orgrimmar: { showcaseSlug: 'thrall', lighting: 'gold', name: 'Thrall', subtitle: 'Orgrimmar' },
  ironforge: { showcaseSlug: 'magni', lighting: 'gold', name: 'Magni Bronzebeard', subtitle: 'Ironforge' },
  undercity: { showcaseSlug: 'sylvanas', lighting: 'void', name: 'Sylvanas Windrunner', subtitle: 'The Undercity' },
  'tirisfal-glades': { showcaseSlug: 'sylvanas', lighting: 'void', name: 'Sylvanas Windrunner', subtitle: 'Tirisfal Glades' },
  'kul-tiras': { showcaseSlug: 'jaina-lord-admiral', lighting: 'frost', name: 'Jaina Proudmoore', subtitle: 'Kul Tiras' },
  boralus: { showcaseSlug: 'jaina-lord-admiral', lighting: 'frost', name: 'Jaina Proudmoore', subtitle: 'Kul Tiras' },
  'tiragarde-sound': { showcaseSlug: 'jaina-lord-admiral', lighting: 'frost', name: 'Jaina Proudmoore', subtitle: 'Kul Tiras' },
  'well-of-eternity': { showcaseSlug: 'azshara-highborne', lighting: 'gold', name: 'Queen Azshara', subtitle: 'Well of Eternity' },
  'culling-of-stratholme': { showcaseSlug: 'arthas-paladin', lighting: 'gold', name: 'Prince Arthas Menethil', subtitle: 'Stratholme' },
  'dragon-soul': { showcaseSlug: 'deathwing-cataclysm', lighting: 'ember', name: 'Deathwing', subtitle: 'Dragon Soul' },
  deepholm: { showcaseSlug: 'deathwing-cataclysm', lighting: 'ember', name: 'Deathwing', subtitle: 'Deepholm' },
  'deadwind-pass': { showcaseSlug: 'medivh', lighting: 'void', name: 'Medivh', subtitle: 'Karazhan' },
  nazjatar: { showcaseSlug: 'azshara-naga', lighting: 'void', name: 'Queen Azshara', subtitle: 'Nazjatar' },
  'the-eternal-palace': { showcaseSlug: 'azshara-naga', lighting: 'void', name: 'Queen Azshara', subtitle: 'The Eternal Palace' },
  sargeras: { showcaseSlug: 'sargeras', lighting: 'fel', name: 'Sargeras', subtitle: 'Seat of the Pantheon' },
  'seat-of-the-pantheon': { showcaseSlug: 'sargeras', lighting: 'fel', name: 'Sargeras', subtitle: 'Seat of the Pantheon' },
  karesh: { showcaseSlug: 'xalatath-harbinger', lighting: 'void', name: 'Xal’atath', subtitle: 'K’aresh' },
  predacea: { showcaseSlug: 'xalatath-harbinger', lighting: 'void', name: 'Xal’atath', subtitle: 'Voidstorm' },
};

function resolveCinematicEraVariant(curated, expansionId) {
  const exp = typeof expansionId === 'string' ? expansionId : (expansionId?.id || '');
  const slug = curated.showcaseSlug;
  if (slug === 'anduin') {
    if (['classic', 'burning-crusade', 'wrath', 'cataclysm', 'mists'].includes(exp)) return { ...curated, showcaseSlug: 'anduin-boy-king', lighting: 'gold' };
    if (exp === 'shadowlands') return { ...curated, showcaseSlug: 'anduin-domination', lighting: 'frost' };
    if (['the-war-within', 'midnight'].includes(exp)) return { ...curated, showcaseSlug: 'anduin-tww', lighting: 'gold' };
    return { ...curated, showcaseSlug: 'anduin-high-king', lighting: 'gold' };
  }
  if (slug === 'thrall') {
    if (['classic', 'burning-crusade', 'wrath'].includes(exp)) return { ...curated, showcaseSlug: 'thrall-warchief', lighting: 'gold' };
    if (['cataclysm', 'mists', 'warlords', 'legion'].includes(exp)) return { ...curated, showcaseSlug: 'thrall-world-shaman', lighting: 'gold' };
    return { ...curated, showcaseSlug: 'thrall-modern', lighting: 'gold' };
  }
  if (slug === 'sylvanas') {
    if (['classic', 'burning-crusade', 'wrath', 'cataclysm', 'mists'].includes(exp)) return { ...curated, showcaseSlug: 'sylvanas-banshee-queen', lighting: 'void' };
    if (['legion', 'battle-for-azeroth'].includes(exp)) return { ...curated, showcaseSlug: 'sylvanas-warchief', lighting: 'void' };
    if (exp === 'shadowlands') return { ...curated, showcaseSlug: 'sylvanas-mawsworn', lighting: 'void' };
    return { ...curated, showcaseSlug: 'sylvanas-restored', lighting: 'frost' };
  }
  if (slug === 'magni') {
    if (['cataclysm', 'mists', 'warlords', 'legion', 'battle-for-azeroth', 'shadowlands', 'dragonflight'].includes(exp)) {
      return { ...curated, showcaseSlug: 'magni-diamond', lighting: 'frost' };
    }
    return { ...curated, showcaseSlug: 'magni-king', lighting: 'gold' };
  }
  if (slug === 'medivh') {
    if (['classic', 'burning-crusade'].includes(exp)) return { ...curated, showcaseSlug: 'medivh-classic', lighting: 'void' };
    return { ...curated, showcaseSlug: 'medivh-legion', lighting: 'void' };
  }
  return curated;
}

export function resolveCinematic3DModel({ shot, expansion, manifestEntries = null } = {}) {
  if (!shot?.id) return null;
  const rawCurated = CINEMATIC_3D_MODELS[shot.id];
  if (rawCurated) {
    const curated = rawCurated.showcaseSlug ? resolveCinematicEraVariant(rawCurated, expansion) : rawCurated;
    if (curated.bossId != null) {
      if (!manifestEntries || manifestEntries[String(curated.bossId)]) {
        return { ...curated, kicker: 'Cinematic 3D · Boss' };
      }
    } else if (curated.showcaseSlug) {
      return { ...curated, kicker: 'Cinematic 3D · Showcase' };
    }
  }

  // Dynamic fallback: if shot.id matches any raid/dungeon (or zone hosting an instance) with a boss in boss3DManifest, pick its flagship final boss.
  if (manifestEntries) {
    const directInst = resolveInstanceForPlace(shot.id);
    const matchingInstances = directInst
      ? [directInst]
      : instanceCatalog
          .filter(inst => inst.parentZone === shot.id || inst.parentRegion === shot.id)
          .sort((a, b) => (b.kind === 'raid' ? 1 : 0) - (a.kind === 'raid' ? 1 : 0));
    for (const inst of matchingInstances) {
      const bosses = inst.bosses || [];
      for (let i = bosses.length - 1; i >= 0; i--) {
        const boss = bosses[i];
        if (manifestEntries[String(boss.id)]) {
          const expId = inst.expansion || expansion?.id;
          return {
            bossId: Number(boss.id),
            boss,
            instance: inst,
            lighting: cinematicLightingForExpansion(expId),
            name: boss.name,
            subtitle: inst.name,
            kicker: `${inst.kind === 'dungeon' ? 'Dungeon' : 'Raid'} · ${inst.name}`,
            expansion: expId,
          };
        }
      }
    }
  }

  return null;
}

export function createCinematic3DStage(container, { onStateChange, onInspect3D } = {}) {
  if (!container) {
    return {
      show() {},
      fadeOut() {},
      clear() {},
      setPaused() {},
      setEnabled() {},
      toggle() { return false; },
      get enabled() { return false; },
      get currentModel() { return null; },
    };
  }

  const host = container.querySelector('.cinematic-3d-host');
  const nameEl = container.querySelector('.cinematic-3d-name');
  const inspectBtn = container.querySelector('[data-cinematic-3d="inspect"]');

  let enabled = true;
  let paused = false;
  let pendingToken = 0;
  let lastRequest = null;
  let currentModel = null;
  let uiModulePromise = null;
  let manifestPromise = null;
  let ambient3D = null;

  function load3DUI() {
    if (!uiModulePromise) {
      uiModulePromise = import('./boss-viewer-3d-ui.js').catch(() => null);
    }
    return uiModulePromise;
  }

  async function ensureController() {
    if (!host) return null;
    if (ambient3D) return ambient3D;
    const ui = await load3DUI();
    if (!ui?.createAmbient3DController) return null;
    ambient3D = ui.createAmbient3DController(host, {
      onInspect3D: () => {
        if (currentModel) onInspect3D?.(currentModel);
      },
      styleMode: 'classic',
      turntable: true,
    });
    if (paused) ambient3D?.setPaused?.(true);
    return ambient3D;
  }

  function hideVisual() {
    container.classList.remove('is-active');
    container.setAttribute('aria-hidden', 'true');
    ambient3D?.hide?.();
  }

  async function show(shot, { expansion, paused: nextPaused } = {}) {
    if (nextPaused !== undefined) setPaused(nextPaused);
    lastRequest = shot ? { shot, expansion } : null;
    const token = ++pendingToken;
    currentModel = null;

    if (!enabled || !shot || !host) {
      hideVisual();
      container.hidden = true;
      return;
    }

    const ui = await load3DUI();
    if (token !== pendingToken || !enabled || !ui) return;

    if (!manifestPromise) {
      manifestPromise = ui.getBoss3DManifestMap?.().then(m => m?.entries || {}).catch(() => ({})) || Promise.resolve({});
    }
    const manifestEntries = await manifestPromise;
    if (token !== pendingToken || !enabled) return;

    const candidate = resolveCinematic3DModel({ shot, expansion, manifestEntries });
    if (!candidate) {
      hideVisual();
      container.hidden = true;
      return;
    }

    let entry = null;
    try {
      if (candidate.bossId != null) {
        entry = await ui.getBoss3DEntry?.(candidate.bossId, candidate.modelIndex || 0);
      } else if (candidate.showcaseSlug) {
        entry = await ui.getShowcase3DEntry?.(candidate.showcaseSlug);
      }
    } catch {
      entry = null;
    }
    if (token !== pendingToken || !enabled || !entry) {
      hideVisual();
      container.hidden = true;
      return;
    }

    const ctrl = await ensureController();
    if (token !== pendingToken || !enabled || !ctrl) return;

    container.hidden = false;
    const descriptor = candidate.bossId != null
      ? { bossId: candidate.bossId, modelIndex: candidate.modelIndex || 0 }
      : { showcaseSlug: candidate.showcaseSlug };

    try {
      const mounted = await ctrl.show(descriptor, {
        lighting: candidate.lighting,
        entranceClip: 'Ready',
        idleClip: 'Ready',
        styleMode: 'classic',
        turntable: true,
        splash: false,
      });
      if (token !== pendingToken || !enabled) return;
      if (!mounted) {
        hideVisual();
        container.hidden = true;
        return;
      }
      currentModel = { ...candidate, entry };
      if (nameEl) nameEl.textContent = candidate.name || entry.name || '';
      container.removeAttribute('aria-hidden');
      container.classList.add('is-active');
      if (paused) ctrl.setPaused?.(true);
    } catch {
      if (token === pendingToken) {
        hideVisual();
        container.hidden = true;
      }
    }
  }

  function fadeOut() {
    pendingToken++;
    hideVisual();
  }

  function setPaused(next) {
    const nextPaused = Boolean(next);
    if (nextPaused === paused) return;
    paused = nextPaused;
    if (container.dataset) container.dataset.paused = String(paused);
    ambient3D?.setPaused?.(paused);
  }

  function setEnabled(next) {
    const nextEnabled = Boolean(next);
    if (nextEnabled === enabled) return enabled;
    enabled = nextEnabled;
    onStateChange?.(enabled);
    if (!enabled) {
      pendingToken++;
      currentModel = null;
      hideVisual();
      container.hidden = true;
    } else if (lastRequest?.shot) {
      show(lastRequest.shot, { expansion: lastRequest.expansion });
    }
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function clear() {
    pendingToken++;
    lastRequest = null;
    currentModel = null;
    paused = false;
    if (container.dataset) delete container.dataset.paused;
    container.classList.remove('is-active');
    container.setAttribute('aria-hidden', 'true');
    container.hidden = true;
    if (ambient3D) {
      ambient3D.dispose?.();
      ambient3D = null;
    }
  }

  inspectBtn?.addEventListener('click', event => {
    event.stopPropagation();
    if (currentModel) onInspect3D?.(currentModel);
  });

  return {
    show,
    fadeOut,
    clear,
    setPaused,
    setEnabled,
    toggle,
    get enabled() { return enabled; },
    get currentModel() { return currentModel; },
  };
}
