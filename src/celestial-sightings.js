import { createCollectionBook } from './collection-book.js';
import { sightings, sightingAnchors } from './celestial-sightings-data.js';

export const sightingsKey = 'wowcosmos-sightings-v1';
const soundKey = 'wowcosmos-sightings-sound';
const allIds = new Set(sightings.map(sighting => sighting.id));
const ships = sightings.filter(sighting => !sighting.anchor);
const anchorIds = new Set(sightingAnchors);
const anchorNames = new Map([
  ['outland', 'Outland'], ['emerald-dream', 'the Emerald Dream'], ['shadowlands', 'the Shadowlands'],
  ['firelands', 'the Firelands'], ['throne-of-the-tides', 'the Abyssal Maw'], ['deepholm', 'Deepholm'],
  ['karesh', 'K’aresh'], ['predacea', 'Predacea'], ['helheim', 'Helheim'], ['mardum', 'Mardum'],
  ['skyhold', 'Skyhold'], ['caverns-of-time', 'the Caverns of Time'],
]);

function storedValue(storage, key) {
  try { return storage?.getItem(key); } catch { return undefined; }
}

function saveValue(storage, key, value) {
  try { storage?.setItem(key, value); } catch { /* Keep the current session playable. */ }
}

function storedProgress(storage) {
  try {
    const saved = JSON.parse(storedValue(storage, sightingsKey));
    const found = Array.isArray(saved?.found) ? saved.found.filter(id => allIds.has(id)) : [];
    const locations = ships.map(({ id }) => saved?.placements?.[id]);
    const placements = new Set(locations).size === ships.length && locations.every(anchor => anchorIds.has(anchor))
      ? Object.fromEntries(ships.map(({ id }, index) => [id, locations[index]]))
      : undefined;
    return { found, placements };
  } catch {
    return { found: [], placements: undefined };
  }
}

function shuffleAnchors(random) {
  const anchors = [...sightingAnchors];
  for (let end = anchors.length - 1; end > 0; end--) {
    const swap = Math.floor(random() * (end + 1));
    [anchors[end], anchors[swap]] = [anchors[swap], anchors[end]];
  }
  return Object.fromEntries(ships.map(({ id }, index) => [id, anchors[index]]));
}

export function createSightingsProgress({ storage, random = Math.random } = {}) {
  const saved = storedProgress(storage);
  let placements = saved.placements || shuffleAnchors(random);
  const found = new Set(saved.found);

  function persist() {
    saveValue(storage, sightingsKey, JSON.stringify({ placements, found: [...found] }));
  }
  if (!saved.placements) persist();

  function refresh() {
    const current = storedProgress(storage);
    if (current.placements) placements = current.placements;
    const storedFound = new Set(current.found);
    for (const id of storedFound) found.add(id);
    if (found.size > storedFound.size) persist();
  }

  return {
    get placements() { return placements; },
    get found() { return [...found]; },
    refresh,
    collect(id) {
      if (!allIds.has(id)) return null;
      refresh();
      if (found.has(id)) return null;
      const first = found.size === 0;
      found.add(id);
      persist();
      return { first, complete: found.size === allIds.size };
    },
  };
}

export function createCelestialSightings() {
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
  const book = createCollectionBook({
    entries: sightings,
    getProgress: () => progress.found,
    getSoundEnabled: () => soundEnabled,
    setSoundEnabled(enabled) {
      soundEnabled = enabled;
      if (!enabled) playing?.pause();
      saveValue(storage, soundKey, enabled ? 'on' : 'off');
    },
    getHint() {
      const found = progress.found;
      if (!found.includes('uluu')) return 'Watch for Uluu drifting across the Great Dark Beyond.';
      const missing = ships.find(({ id }) => !found.includes(id));
      if (missing) return `Look for a moving light near ${anchorNames.get(progress.placements[missing.id])} on the Great Dark Beyond map.`;
      if (!found.includes('vindicaar')) return 'Enter Argus and look for the vessel above the planet.';
      return null;
    },
    playSound(cue) {
      if (!soundEnabled || !cuePaths[cue]) return;
      playing?.pause();
      playing = new Audio(cuePaths[cue]);
      playing.volume = .47;
      playing.play().catch(() => {});
    },
  });

  function notify() {
    book.refresh();
    for (const update of subscribers) update();
  }

  window.addEventListener('storage', event => {
    if (event.key === sightingsKey) {
      progress.refresh();
      notify();
    } else if (event.key === soundKey) {
      soundEnabled = storedValue(storage, soundKey) !== 'off';
      if (!soundEnabled) playing?.pause();
      book.refresh();
    }
  });

  return {
    get placements() { return progress.placements; },
    get found() { return progress.found; },
    subscribe(update) { subscribers.add(update); },
    collect(id, trigger) {
      const discovery = progress.collect(id);
      if (discovery) book.discovered(id, { ...discovery, trigger });
      notify();
      return Boolean(discovery);
    },
  };
}
