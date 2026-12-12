import { createCollectionBook } from './collection-book.js';
import { expansionById } from './expansion-timeline.js';
import { tr } from './i18n.js';
import {
  fixedSightingsForAnchor,
  sightings,
  sightingAnchors,
  sightingAnchorClues,
  sightingAnchorTiers,
} from './celestial-sightings-data.js';

export const sightingsKey = 'wowcosmos-sightings-v3';
// Tiered difficulty hunt resets all pre-v3 saves so every player gets 3 Easy, 2 Medium, and 3 Hard hiding places.
const retiredSightingsKeys = ['wowcosmos-sightings-v1', 'wowcosmos-sightings-v2'];
const soundKey = 'wowcosmos-sightings-sound';
const byId = new Map(sightings.map(sighting => [sighting.id, sighting]));
const ships = sightings.filter(sighting => !sighting.anchor);
const fixedSpecials = sightings.filter(sighting => sighting.anchor && sighting.id !== 'uluu').map(sighting => sighting.id);
const clueOrder = ['uluu', ...ships.map(ship => ship.id), ...fixedSpecials];
const anchorIds = new Set(sightingAnchors);
const tierAnchors = Object.fromEntries(
  Object.entries(sightingAnchorTiers).map(([tier, entries]) => [tier, Object.keys(entries)]),
);
const tierAnchorSets = Object.fromEntries(
  Object.entries(tierAnchors).map(([tier, ids]) => [tier, new Set(ids)]),
);
const firstHuntYear = expansionById.get('burning-crusade').year;

export function huntAvailable(edition, expansion) {
  return edition === 'retail' && expansion.year >= firstHuntYear;
}

export function clueForSighting(id, placements) {
  const entry = byId.get(id);
  return entry?.clue || sightingAnchorClues[placements[id]];
}

function storedValue(storage, key) {
  try { return storage?.getItem(key); } catch { return undefined; }
}

function saveValue(storage, key, value) {
  if (!storage) return false;
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeValue(storage, key) {
  try { storage?.removeItem?.(key); } catch { /* Ignore cleanup errors. */ }
}

function storedProgress(storage, key = sightingsKey) {
  try {
    const saved = JSON.parse(storedValue(storage, key));
    if (!saved || typeof saved !== 'object') return null;
    const ids = list => Array.isArray(list) ? list.filter(id => typeof id === 'string' && id) : [];
    const found = ids(saved.found);
    const revision = Number.isSafeInteger(saved?.revision) && saved.revision >= 0 ? saved.revision : 0;
    const previous = ids(saved.previous);
    const savedPlacements = saved.placements && typeof saved.placements === 'object' && !Array.isArray(saved.placements)
      ? saved.placements
      : {};
    const locations = ships.map(({ id }) => savedPlacements[id]);
    const unknownPlacements = Object.fromEntries(Object.entries(savedPlacements).filter(([id, anchor]) => (
      !byId.has(id) && typeof anchor === 'string' && anchor
    )));
    const validTier = (anchor, index) => tierAnchorSets[ships[index].difficulty]?.has(anchor);
    const placements = new Set(locations).size === ships.length && locations.every(validTier)
      ? { ...unknownPlacements, ...Object.fromEntries(ships.map(({ id }, index) => [id, locations[index]])) }
      : undefined;
    return { found, placements, unknownPlacements, revision, previous };
  } catch {
    return null;
  }
}

function shuffleList(items, random) {
  const list = [...items];
  for (let end = list.length - 1; end > 0; end--) {
    const swap = Math.floor(random() * (end + 1));
    [list[end], list[swap]] = [list[swap], list[end]];
  }
  return list;
}

function shuffleAnchors(random) {
  const pools = Object.fromEntries(
    Object.entries(tierAnchors).map(([tier, ids]) => [tier, shuffleList(ids, random)]),
  );
  const cursors = { easy: 0, medium: 0, hard: 0 };
  return Object.fromEntries(ships.map(({ id, difficulty }) => [id, pools[difficulty][cursors[difficulty]++]]));
}

export function createSightingsProgress({ storage, random = Math.random } = {}) {
  for (const oldKey of retiredSightingsKeys) removeValue(storage, oldKey);
  const existing = storedProgress(storage);
  const saved = existing || { found: [], revision: 0, previous: [] };
  let placements = saved.placements || { ...saved.unknownPlacements, ...shuffleAnchors(random) };
  let found = new Set(saved.found);
  let { revision, previous } = saved;
  let hasUnsavedProgress = false;
  let resetSaveFailed = false;
  const hasKnownFinds = () => [...found].some(id => byId.has(id));

  function persist() {
    hasUnsavedProgress = !saveValue(storage, sightingsKey, JSON.stringify({ placements, found: [...found], revision, previous }));
  }
  if (!existing?.placements) persist();

  function refresh() {
    const current = storedProgress(storage);
    if (!current || current.revision < revision) {
      if (hasUnsavedProgress) persist();
      return;
    }
    placements = current.placements || { ...placements, ...current.unknownPlacements };
    if (current.revision > revision) {
      revision = current.revision;
      hasUnsavedProgress = false;
      resetSaveFailed = false;
      found.clear();
    }
    const storedFound = new Set(current.found);
    for (const id of storedFound) found.add(id);
    previous = hasKnownFinds() ? [] : current.previous;
    if (hasUnsavedProgress || found.size > storedFound.size) persist();
  }

  function restartWith(nextFound, undoSnapshot) {
    const nextRevision = revision + 1;
    resetSaveFailed = Boolean(storage) && !saveValue(storage, sightingsKey, JSON.stringify({
      placements, found: [...nextFound], revision: nextRevision, previous: undoSnapshot,
    }));
    if (resetSaveFailed) return false;
    found = nextFound;
    previous = undoSnapshot;
    revision = nextRevision;
    hasUnsavedProgress = !storage;
    return true;
  }

  function canUndoRestart() {
    return !hasKnownFinds() && previous.some(id => byId.has(id));
  }

  function nextSighting(after) {
    const index = clueOrder.indexOf(after);
    return clueOrder.find((id, i) => i > index && !found.has(id)) ||
      clueOrder.find(id => !found.has(id));
  }

  return {
    get placements() { return placements; },
    get found() { return [...found].filter(id => byId.has(id)); },
    get clue() {
      const next = nextSighting();
      return next ? clueForSighting(next, placements) : null;
    },
    nextSighting,
    refresh,
    get canUndoRestart() { return canUndoRestart(); },
    get hasUnsavedProgress() { return hasUnsavedProgress; },
    get resetSaveFailed() { return resetSaveFailed; },
    restart() {
      refresh();
      resetSaveFailed = false;
      if (!hasKnownFinds()) return false;
      return restartWith(
        new Set([...found].filter(id => !byId.has(id))),
        [...found].filter(id => byId.has(id)),
      );
    },
    undoRestart() {
      refresh();
      resetSaveFailed = false;
      if (!canUndoRestart()) return false;
      return restartWith(new Set([...found, ...previous]), []);
    },
    collect(id) {
      if (!byId.has(id)) return null;
      refresh();
      if (found.has(id)) return null;
      const first = !hasKnownFinds();
      found.add(id);
      previous = [];
      persist();
      return { first, complete: [...byId.keys()].every(knownId => found.has(knownId)) };
    },
  };
}

const regionAnchorAliases = {
  'emerald-dream-echo': 'emerald-dream',
  'vortex-pinnacle': 'skywall',
  'throne-of-the-four-winds': 'skywall',
  'molten-front': 'firelands',
  'firelands-raid': 'firelands',
  'anvil-of-conflagration': 'firelands',
  'sulfuron-keep': 'firelands',
  'throne-of-neptulon': 'throne-of-the-tides',
  'elarian-sanctuary': 'elunaria',
};

export function sightingRegionAnchor(region) {
  return regionAnchorAliases[region] || region;
}

export function createCelestialSightings({ fleet, openHunt, openAchievements, navigateRoute }) {
  let storage;
  try { storage = window.localStorage; } catch { /* Use session memory. */ }
  const progress = createSightingsProgress({ storage });
  const subscribers = new Set();
  const cuePaths = {
    discover: new URL('./collection-discovery.mp3', import.meta.url).href,
    complete: new URL('./collection-completion.mp3', import.meta.url).href,
  };
  let soundEnabled = storedValue(storage, soundKey) !== 'off';
  let playing;
  let fleetVisible = false;
  let suppressed = false;
  const displayedShips = new Map();
  const book = createCollectionBook({
    entries: sightings,
    openHunt,
    openAchievements,
    navigateRoute,
    getProgress: () => progress.found,
    getSoundEnabled: () => soundEnabled,
    setSoundEnabled(enabled) {
      soundEnabled = enabled;
      if (!enabled) playing?.pause();
      saveValue(storage, soundKey, enabled ? 'on' : 'off');
    },
    getClue: id => tr(clueForSighting(id, progress.placements)),
    nextSighting: progress.nextSighting,
    canUndoRestart: () => progress.canUndoRestart,
    hasUnsavedProgress: () => progress.hasUnsavedProgress,
    resetSaveFailed: () => progress.resetSaveFailed,
    refreshProgress: refreshFromStorage,
    restart() {
      const restarted = progress.restart();
      if (restarted) playing?.pause();
      notify();
      return restarted;
    },
    undoRestart() {
      const restored = progress.undoRestart();
      notify();
      return restored;
    },
    playSound(cue) {
      if (!soundEnabled || !cuePaths[cue] || navigator.userActivation?.hasBeenActive === false) return;
      playing?.pause();
      playing = new Audio(cuePaths[cue]);
      playing.volume = .47;
      playing.play().catch(() => {});
    },
  });

  function updateFleet() {
    const found = new Set(progress.found);
    for (const [id, button] of displayedShips) {
      if (found.has(id)) continue;
      button.remove();
      displayedShips.delete(id);
    }
    for (const id of found) {
      if (id === 'uluu' || displayedShips.has(id)) continue;
      const ship = byId.get(id);
      const name = tr(ship.name);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'recovered-ship';
      button.title = name;
      button.setAttribute('aria-label', name);
      button.setAttribute('aria-haspopup', 'dialog');
      button.style.setProperty('--sighting-accent', ship.accent);
      const image = new Image();
      image.alt = '';
      image.decoding = 'async';
      image.src = ship.art;
      button.append(image);
      button.addEventListener('click', () => book.open(button, id));
      fleet.append(button);
      displayedShips.set(id, button);
    }
    fleet.hidden = suppressed || !fleetVisible || displayedShips.size === 0;
  }

  function notify() {
    book.refresh();
    updateFleet();
    for (const update of subscribers) update();
  }

  function refreshFromStorage() {
    progress.refresh();
    notify();
  }
  window.addEventListener('storage', event => {
    if (event.key === sightingsKey) refreshFromStorage();
    else if (event.key === soundKey) {
      soundEnabled = storedValue(storage, soundKey) !== 'off';
      if (!soundEnabled) playing?.pause();
      book.refresh();
    }
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) refreshFromStorage();
  });

  function shipAt(region) {
    if (suppressed) return undefined;
    const anchor = sightingRegionAnchor(region);
    if (!anchorIds.has(anchor)) return undefined;
    const found = progress.found;
    return ships.find(({ id }) => progress.placements[id] === anchor && !found.includes(id));
  }

  function fixedAt(region) {
    if (suppressed) return [];
    const anchor = sightingRegionAnchor(region);
    const found = new Set(progress.found);
    return fixedSightingsForAnchor(anchor).map(sighting => ({
      sighting,
      collected: found.has(sighting.id),
    }));
  }

  function collect(id, trigger) {
    if (suppressed) return false;
    const discovery = progress.collect(id);
    if (discovery) book.discovered(id, { ...discovery, trigger });
    notify();
    return Boolean(discovery);
  }

  return {
    get found() { return progress.found; },
    get suppressed() { return suppressed; },
    getSoundEnabled: () => soundEnabled,
    openBook: (trigger, id) => book.open(trigger, id),
    setSuppressed(next) {
      const value = Boolean(next);
      if (value === suppressed) return;
      suppressed = value;
      if (suppressed) {
        playing?.pause();
        book.dismiss?.();
      }
      notify();
    },
    shipAt,
    fixedAt,
    showFleet(visible) {
      fleetVisible = visible;
      updateFleet();
    },
    subscribe(update) { subscribers.add(update); },
    collect,
    arrive(region, trigger) {
      if (suppressed) return;
      // An arrival starts the hunt once. Later sightings are found by looking for
      // and selecting the ship while exploring the world.
      progress.refresh();
      if (progress.found.length) return;
      const id = region === 'argus' ? 'vindicaar' : shipAt(region)?.id;
      if (id) collect(id, trigger);
    },
  };
}
