import {
  achievementById,
  achievements,
  expandPlaceIds,
  regionAchievementById,
  totalAchievementPoints,
} from './achievements-data.js';

export const achievementsKey = 'wowcosmos-achievements-v1';

function storedValue(storage, key) {
  try { return storage?.getItem(key); } catch { return undefined; }
}

function saveValue(storage, key, value) {
  try { storage?.setItem(key, value); } catch { /* Keep the current session playable. */ }
}

function stringList(value) {
  return Array.isArray(value) ? value.filter(item => typeof item === 'string' && item.length > 0) : [];
}

function storedState(storage) {
  try {
    const raw = JSON.parse(storedValue(storage, achievementsKey));
    if (!raw || typeof raw !== 'object') return null;
    const unlocked = {};
    if (raw.unlocked && typeof raw.unlocked === 'object') {
      for (const [id, ts] of Object.entries(raw.unlocked)) {
        if (achievementById.has(id) && Number.isFinite(ts)) unlocked[id] = ts;
      }
    }
    const revision = Number.isSafeInteger(raw.revision) && raw.revision >= 0 ? raw.revision : 0;
    const previous = raw.previous && typeof raw.previous === 'object' ? {
      visitedPlaces: stringList(raw.previous.visitedPlaces),
      readLore: stringList(raw.previous.readLore),
      audioTourStops: stringList(raw.previous.audioTourStops),
      unlocked: raw.previous.unlocked && typeof raw.previous.unlocked === 'object' ? raw.previous.unlocked : {},
    } : null;
    return {
      visitedPlaces: stringList(raw.visitedPlaces),
      readLore: stringList(raw.readLore),
      audioTourStops: stringList(raw.audioTourStops),
      unlocked,
      revision,
      previous,
    };
  } catch {
    return null;
  }
}

export function createAchievementsProgress({ storage, now = () => Date.now(), initialSightings = [] } = {}) {
  const saved = storedState(storage) || {
    visitedPlaces: [],
    readLore: [],
    audioTourStops: [],
    unlocked: {},
    revision: 0,
    previous: null,
  };

  const visitedPlaces = new Set(saved.visitedPlaces);
  const readLore = new Set(saved.readLore);
  const audioTourStops = new Set(saved.audioTourStops);
  const sightingsSet = new Set(initialSightings);
  const unlocked = new Map(Object.entries(saved.unlocked));
  let revision = saved.revision;
  let previous = saved.previous;

  function persist() {
    saveValue(storage, achievementsKey, JSON.stringify({
      visitedPlaces: [...visitedPlaces],
      readLore: [...readLore],
      audioTourStops: [...audioTourStops],
      unlocked: Object.fromEntries(unlocked),
      revision,
      previous,
    }));
  }

  function hasVisited(placeId) {
    return expandPlaceIds(placeId).some(id => visitedPlaces.has(id));
  }

  function hasReadLore(placeId) {
    return expandPlaceIds(placeId).some(id => readLore.has(id));
  }

  function hasHeardStop(tourId, stopId) {
    return audioTourStops.has(`${tourId}/${stopId}`);
  }

  function evaluate(achievement) {
    const def = typeof achievement === 'string' ? achievementById.get(achievement) : achievement;
    if (!def) return null;
    let current = 0;
    let target = 1;
    let criteriaStatus = [];

    if (def.type === 'visit-all' || def.type === 'visit-some') {
      criteriaStatus = (def.criteria || []).map(c => ({ ...c, done: hasVisited(c.id) }));
      current = criteriaStatus.filter(c => c.done).length;
      target = def.type === 'visit-some' ? def.target : criteriaStatus.length;
    } else if (def.type === 'lore-all') {
      criteriaStatus = (def.criteria || []).map(c => ({ ...c, done: hasReadLore(c.id) }));
      current = criteriaStatus.filter(c => c.done).length;
      target = criteriaStatus.length;
    } else if (def.type === 'lore-count') {
      current = readLore.size;
      target = def.target;
    } else if (def.type === 'audio-stops') {
      criteriaStatus = (def.criteria || []).map(c => ({ ...c, done: audioTourStops.has(c.id) }));
      current = criteriaStatus.filter(c => c.done).length;
      target = criteriaStatus.length;
    } else if (def.type === 'audio-count') {
      current = audioTourStops.size;
      target = def.target;
    } else if (def.type === 'sightings-all') {
      criteriaStatus = (def.criteria || []).map(c => ({ ...c, done: sightingsSet.has(c.id) }));
      current = criteriaStatus.filter(c => c.done).length;
      target = criteriaStatus.length;
    } else if (def.type === 'sightings-count') {
      current = sightingsSet.size;
      target = def.target;
    } else if (def.type === 'meta-all' || def.type === 'meta-some') {
      criteriaStatus = (def.criteria || []).map(c => {
        const sub = achievementById.get(c.id);
        return { id: c.id, label: sub?.title || c.id, done: unlocked.has(c.id), achievementId: c.id };
      });
      current = criteriaStatus.filter(c => c.done).length;
      target = def.type === 'meta-some' ? def.target : criteriaStatus.length;
    }

    const earnedAt = unlocked.get(def.id) || null;
    const complete = Boolean(earnedAt) || (target > 0 && current >= target);
    const clamped = Math.min(current, target);
    return {
      ...def,
      current: clamped,
      rawCurrent: current,
      target,
      complete,
      earnedAt,
      criteriaStatus,
    };
  }

  function reconcileUnlocks({ silent = false } = {}) {
    const newlyUnlocked = [];
    let changed = true;
    // Multi-pass so meta-achievements unlock in the same tick as their prerequisites.
    while (changed) {
      changed = false;
      for (const def of achievements) {
        if (unlocked.has(def.id)) continue;
        const status = evaluate(def);
        if (status && status.target > 0 && status.rawCurrent >= status.target) {
          const ts = now();
          unlocked.set(def.id, ts);
          changed = true;
          if (!silent) newlyUnlocked.push(evaluate(def));
        }
      }
    }
    if (newlyUnlocked.length || (silent && unlocked.size > Object.keys(saved.unlocked).length)) {
      persist();
    }
    return newlyUnlocked;
  }

  // Silently sync any initial sightings passed at boot.
  if (sightingsSet.size) reconcileUnlocks({ silent: true });

  function refresh() {
    const current = storedState(storage);
    if (!current || current.revision < revision) return;
    if (current.revision > revision) {
      revision = current.revision;
      visitedPlaces.clear();
      readLore.clear();
      audioTourStops.clear();
      unlocked.clear();
    }
    previous = current.previous;
    for (const id of current.visitedPlaces) visitedPlaces.add(id);
    for (const id of current.readLore) readLore.add(id);
    for (const id of current.audioTourStops) audioTourStops.add(id);
    for (const [id, ts] of Object.entries(current.unlocked)) {
      if (!unlocked.has(id)) unlocked.set(id, ts);
    }
  }

  function recordVisit(placeId) {
    if (!placeId || typeof placeId !== 'string') return [];
    refresh();
    const expanded = expandPlaceIds(placeId);
    let added = false;
    for (const id of expanded) {
      if (!visitedPlaces.has(id)) {
        visitedPlaces.add(id);
        added = true;
      }
    }
    if (!added) return [];
    previous = null;
    const newlyUnlocked = reconcileUnlocks();
    persist();
    return newlyUnlocked;
  }

  function recordLoreRead(placeId) {
    if (!placeId || typeof placeId !== 'string') return [];
    refresh();
    if (readLore.has(placeId)) return [];
    readLore.add(placeId);
    previous = null;
    const newlyUnlocked = reconcileUnlocks();
    persist();
    return newlyUnlocked;
  }

  function recordAudioStop(tourId, stopId) {
    if (!tourId || !stopId) return [];
    refresh();
    const key = `${tourId}/${stopId}`;
    if (audioTourStops.has(key)) return [];
    audioTourStops.add(key);
    previous = null;
    const newlyUnlocked = reconcileUnlocks();
    persist();
    return newlyUnlocked;
  }

  function syncSightings(foundIds = [], { silent = false } = {}) {
    refresh();
    sightingsSet.clear();
    for (const id of foundIds) sightingsSet.add(id);
    return reconcileUnlocks({ silent });
  }

  function evaluateAll() {
    return achievements.map(def => evaluate(def));
  }

  function getSummary() {
    const all = evaluateAll();
    const earned = all.filter(item => item.complete);
    const points = earned.reduce((sum, item) => sum + item.points, 0);
    const recent = [...earned]
      .filter(item => item.earnedAt)
      .sort((a, b) => b.earnedAt - a.earnedAt)
      .slice(0, 6);
    const titles = earned.filter(item => item.rewardTitle).map(item => item.rewardTitle);
    return {
      earnedCount: earned.length,
      totalCount: all.length,
      points,
      totalPoints: totalAchievementPoints,
      visitedCount: visitedPlaces.size,
      loreReadCount: readLore.size,
      audioStopsCount: audioTourStops.size,
      sightingsCount: sightingsSet.size,
      recent,
      titles,
    };
  }

  function regionAchievement(regionId) {
    const def = regionAchievementById.get(regionId);
    return def ? evaluate(def) : null;
  }

  function hasAnyProgress() {
    return visitedPlaces.size > 0 || readLore.size > 0 || audioTourStops.size > 0 || unlocked.size > 0;
  }

  function reset() {
    refresh();
    if (!hasAnyProgress()) return false;
    previous = {
      visitedPlaces: [...visitedPlaces],
      readLore: [...readLore],
      audioTourStops: [...audioTourStops],
      unlocked: Object.fromEntries(unlocked),
    };
    visitedPlaces.clear();
    readLore.clear();
    audioTourStops.clear();
    unlocked.clear();
    revision++;
    persist();
    return true;
  }

  function undoReset() {
    refresh();
    if (!previous || hasAnyProgress()) return false;
    for (const id of previous.visitedPlaces) visitedPlaces.add(id);
    for (const id of previous.readLore) readLore.add(id);
    for (const id of previous.audioTourStops) audioTourStops.add(id);
    for (const [id, ts] of Object.entries(previous.unlocked)) {
      if (achievementById.has(id) && Number.isFinite(ts)) unlocked.set(id, ts);
    }
    previous = null;
    revision++;
    persist();
    return true;
  }

  return {
    recordVisit,
    recordLoreRead,
    recordAudioStop,
    syncSightings,
    evaluate,
    evaluateAll,
    getSummary,
    regionAchievement,
    hasVisited,
    hasReadLore,
    hasHeardStop,
    refresh,
    reset,
    undoReset,
    get canUndoReset() { return !hasAnyProgress() && Boolean(previous); },
    get hasProgress() { return hasAnyProgress(); },
  };
}
