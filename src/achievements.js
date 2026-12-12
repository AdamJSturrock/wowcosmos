import {
  achievementById,
  achievements,
  placeAliases,
  regionAchievementById,
  totalAchievementPoints,
} from './achievements-data.js';

export const achievementsKey = 'wowcosmos-achievements-v1';

const relatedPlaces = new Map();
for (const [id, aliases] of Object.entries(placeAliases)) {
  for (const alias of aliases) {
    if (!relatedPlaces.has(id)) relatedPlaces.set(id, new Set());
    if (!relatedPlaces.has(alias)) relatedPlaces.set(alias, new Set());
    relatedPlaces.get(id).add(alias);
    relatedPlaces.get(alias).add(id);
  }
}

function hasPlace(set, id) {
  if (set.has(id)) return true;
  for (const alias of relatedPlaces.get(id) || []) {
    if (set.has(alias)) return true;
  }
  return false;
}

function isResettableUnlock(id) {
  const def = achievementById.get(id);
  return def && def.category !== 'starships';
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

function stringList(value) {
  return Array.isArray(value) ? value.filter(item => typeof item === 'string' && item.length > 0) : [];
}

function metricMap(value) {
  const out = Object.create(null);
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const [k, v] of Object.entries(value)) {
    const num = Number(v);
    if (typeof k === 'string' && k.length > 0 && Number.isFinite(num) && num >= 0) {
      out[k] = num;
    }
  }
  return out;
}

function unlockedMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  // Preserve unlocks this version does not recognize for newer tabs using the same save.
  return Object.fromEntries(Object.entries(value).filter(([, ts]) => (
    Number.isFinite(ts) && Math.abs(ts) <= 8.64e15
  )));
}

function storedState(storage) {
  try {
    const raw = JSON.parse(storedValue(storage, achievementsKey));
    if (!raw || typeof raw !== 'object') return null;
    const unlocked = unlockedMap(raw.unlocked);
    const revision = Number.isSafeInteger(raw.revision) && raw.revision >= 0 ? raw.revision : 0;
    const previous = raw.previous && typeof raw.previous === 'object' ? {
      visitedPlaces: stringList(raw.previous.visitedPlaces),
      readLore: stringList(raw.previous.readLore),
      audioTourStops: stringList(raw.previous.audioTourStops),
      gameEvents: stringList(raw.previous.gameEvents),
      gameMetrics: metricMap(raw.previous.gameMetrics),
      unlocked: unlockedMap(raw.previous.unlocked),
    } : null;
    return {
      visitedPlaces: stringList(raw.visitedPlaces),
      readLore: stringList(raw.readLore),
      audioTourStops: stringList(raw.audioTourStops),
      gameEvents: stringList(raw.gameEvents),
      gameMetrics: metricMap(raw.gameMetrics),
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
    gameEvents: [],
    gameMetrics: {},
    unlocked: {},
    revision: 0,
    previous: null,
  };

  const visitedPlaces = new Set(saved.visitedPlaces);
  const readLore = new Set(saved.readLore);
  const audioTourStops = new Set(saved.audioTourStops);
  const gameEvents = new Set(saved.gameEvents);
  const gameMetrics = new Map(Object.entries(saved.gameMetrics));
  const sightingsSet = new Set(initialSightings);
  const unlocked = new Map(Object.entries(saved.unlocked));
  let revision = saved.revision;
  let previous = saved.previous;
  let hasUnsavedProgress = false;
  let resetSaveFailed = false;

  function snapshot() {
    return {
      visitedPlaces: [...visitedPlaces],
      readLore: [...readLore],
      audioTourStops: [...audioTourStops],
      gameEvents: [...gameEvents],
      gameMetrics: Object.fromEntries(gameMetrics),
      unlocked: Object.fromEntries(unlocked),
    };
  }

  function persist() {
    hasUnsavedProgress = !saveValue(storage, achievementsKey, JSON.stringify({
      ...snapshot(),
      revision,
      previous,
    }));
  }

  function saveReset(record) {
    // Don't leave an uncommitted reset at a higher revision. A later save could
    // otherwise delete progress that another tab wrote after the failure.
    resetSaveFailed = Boolean(storage) && !saveValue(storage, achievementsKey, JSON.stringify(record));
    if (!resetSaveFailed) hasUnsavedProgress = !storage;
    return !resetSaveFailed;
  }

  function hasVisited(placeId) {
    return hasPlace(visitedPlaces, placeId);
  }

  function hasReadLore(placeId) {
    return hasPlace(readLore, placeId);
  }

  function hasHeardStop(tourId, stopId) {
    return audioTourStops.has(`${tourId}/${stopId}`);
  }

  function hasGameEvent(eventId) {
    return typeof eventId === 'string' && gameEvents.has(eventId);
  }

  function getGameMetric(metricId) {
    return typeof metricId === 'string' ? (gameMetrics.get(metricId) || 0) : 0;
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
    } else if (def.type === 'game-event') {
      const eventKey = def.eventId || def.id;
      current = gameEvents.has(eventKey) || gameEvents.has(def.id) ? 1 : 0;
      target = 1;
    } else if (def.type === 'game-events-all' || def.type === 'game-events-some') {
      criteriaStatus = (def.criteria || []).map(c => ({ ...c, done: gameEvents.has(c.id) }));
      const matched = criteriaStatus.filter(c => c.done).length;
      target = def.type === 'game-events-some' ? def.target : criteriaStatus.length;
      const direct = (def.eventId && gameEvents.has(def.eventId)) || gameEvents.has(def.id);
      current = direct ? Math.max(target, matched) : matched;
    } else if (def.type === 'game-metric') {
      target = def.target || 1;
      const metricVal = def.metricId ? (gameMetrics.get(def.metricId) || 0) : 0;
      let prefixCount = 0;
      if (def.eventPrefix) {
        for (const ev of gameEvents) {
          if (ev.startsWith(def.eventPrefix)) prefixCount++;
        }
      }
      const direct = (def.eventId && gameEvents.has(def.eventId)) || gameEvents.has(def.id);
      current = Math.max(metricVal, prefixCount, direct ? target : 0);
    } else if (def.type === 'meta-all' || def.type === 'meta-some') {
      criteriaStatus = (def.criteria || []).map(c => {
        const sub = achievementById.get(c.id);
        return { id: c.id, label: sub?.title || c.id, done: unlocked.has(c.id), achievementId: c.id };
      });
      current = criteriaStatus.filter(c => c.done).length;
      target = def.type === 'meta-some' ? def.target : criteriaStatus.length;
    }

    const earnedAt = unlocked.get(def.id) ?? null;
    const complete = earnedAt !== null || (target > 0 && current >= target);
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
    return newlyUnlocked;
  }

  // Silently sync any initial sightings passed at boot.
  if (sightingsSet.size) syncSightings([...sightingsSet], { silent: true });

  function refresh() {
    const current = storedState(storage);
    if (!current || current.revision < revision) {
      if (hasUnsavedProgress) persist();
      return;
    }
    if (current.revision > revision) {
      revision = current.revision;
      hasUnsavedProgress = false;
      resetSaveFailed = false;
      visitedPlaces.clear();
      readLore.clear();
      audioTourStops.clear();
      gameEvents.clear();
      gameMetrics.clear();
      unlocked.clear();
    }
    const sets = [
      [visitedPlaces, current.visitedPlaces],
      [readLore, current.readLore],
      [audioTourStops, current.audioTourStops],
      [gameEvents, current.gameEvents],
    ];
    let mergedNewProgress = false;
    for (const [local, savedList] of sets) {
      const incoming = new Set(savedList);
      for (const id of incoming) local.add(id);
      if (local.size > incoming.size) mergedNewProgress = true;
    }
    for (const [k, v] of Object.entries(current.gameMetrics)) {
      gameMetrics.set(k, Math.max(gameMetrics.get(k) || 0, v));
    }
    for (const [id, date] of Object.entries(current.unlocked)) {
      if (!unlocked.has(id) || date < unlocked.get(id)) unlocked.set(id, date);
    }
    previous = hasAnyProgress() ? null : current.previous;
    if (mergedNewProgress ||
        [...gameMetrics].some(([id, value]) => value !== current.gameMetrics[id]) ||
        [...unlocked].some(([id, date]) => date !== current.unlocked[id]) ||
        hasUnsavedProgress) {
      // Two tabs can read the same revision, then both save. Reconcile and retain
      // the union so a later refresh also sees the progress that was overwritten.
      reconcileUnlocks({ silent: true });
      persist();
    }
  }

  function recordVisit(placeId) {
    if (!placeId || typeof placeId !== 'string') return [];
    refresh();
    if (visitedPlaces.has(placeId)) return [];
    visitedPlaces.add(placeId);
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

  function recordGameEvent(eventId) {
    const list = Array.isArray(eventId) ? eventId : [eventId];
    const valid = list.filter(id => typeof id === 'string' && id.length > 0);
    if (!valid.length) return [];
    refresh();
    let added = false;
    for (const id of valid) {
      if (!gameEvents.has(id)) {
        gameEvents.add(id);
        added = true;
      }
    }
    if (!added) return [];
    previous = null;
    const newlyUnlocked = reconcileUnlocks();
    persist();
    return newlyUnlocked;
  }

  function recordGameMetric(metricId, value, { mode = 'max' } = {}) {
    if (!metricId || typeof metricId !== 'string') return [];
    const num = Number(value);
    if (!Number.isFinite(num) || num < 0) return [];
    refresh();
    const prev = gameMetrics.get(metricId) || 0;
    const next = mode === 'add' ? prev + num : Math.max(prev, num);
    if (next <= prev) return [];
    gameMetrics.set(metricId, next);
    previous = null;
    const newlyUnlocked = reconcileUnlocks();
    persist();
    return newlyUnlocked;
  }

  function syncSightings(foundIds = [], { silent = false } = {}) {
    refresh();
    sightingsSet.clear();
    for (const id of foundIds) sightingsSet.add(id);
    const awardedCount = unlocked.size;
    const newlyUnlocked = reconcileUnlocks({ silent });
    if (unlocked.size !== awardedCount) persist();
    return newlyUnlocked;
  }

  function evaluateAll() {
    return achievements.map(def => evaluate(def));
  }

  function getSummary(all = evaluateAll()) {
    const earned = all.filter(item => item.complete);
    const points = earned.reduce((sum, item) => sum + item.points, 0);
    const recent = [...earned]
      .filter(item => item.earnedAt !== null)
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
      gameEventsCount: gameEvents.size,
      recent,
      titles,
    };
  }

  function regionAchievement(regionId) {
    const def = regionAchievementById.get(regionId);
    return def ? evaluate(def) : null;
  }

  function hasAnyProgress() {
    return visitedPlaces.size > 0
      || readLore.size > 0
      || audioTourStops.size > 0
      || gameEvents.size > 0
      || gameMetrics.size > 0
      || [...unlocked.keys()].some(isResettableUnlock);
  }

  function reset() {
    refresh();
    resetSaveFailed = false;
    if (!hasAnyProgress()) return false;
    const backup = {
      ...snapshot(),
      unlocked: Object.fromEntries([...unlocked].filter(([id]) => isResettableUnlock(id))),
    };
    if (!saveReset({
      visitedPlaces: [], readLore: [], audioTourStops: [], gameEvents: [], gameMetrics: {},
      unlocked: Object.fromEntries([...unlocked].filter(([id]) => !isResettableUnlock(id))),
      previous: backup,
      revision: revision + 1,
    })) return false;
    previous = backup;
    visitedPlaces.clear();
    readLore.clear();
    audioTourStops.clear();
    gameEvents.clear();
    gameMetrics.clear();
    for (const id of unlocked.keys()) {
      if (isResettableUnlock(id)) unlocked.delete(id);
    }
    revision++;
    return true;
  }

  function undoReset() {
    refresh();
    resetSaveFailed = false;
    if (!previous || hasAnyProgress()) return false;
    if (!saveReset({
      ...previous,
      unlocked: { ...previous.unlocked, ...Object.fromEntries(unlocked) },
      previous: null,
      revision: revision + 1,
    })) return false;
    for (const id of previous.visitedPlaces) visitedPlaces.add(id);
    for (const id of previous.readLore) readLore.add(id);
    for (const id of previous.audioTourStops) audioTourStops.add(id);
    for (const id of (previous.gameEvents || [])) gameEvents.add(id);
    for (const [k, v] of Object.entries(previous.gameMetrics || {})) {
      if (Number.isFinite(v) && v >= 0) gameMetrics.set(k, v);
    }
    for (const [id, ts] of Object.entries(previous.unlocked)) {
      if (!unlocked.has(id)) unlocked.set(id, ts);
    }
    previous = null;
    revision++;
    return true;
  }

  return {
    recordVisit,
    recordLoreRead,
    recordAudioStop,
    recordGameEvent,
    recordGameMetric,
    syncSightings,
    evaluate,
    evaluateAll,
    getSummary,
    regionAchievement,
    hasVisited,
    hasReadLore,
    hasHeardStop,
    hasGameEvent,
    getGameMetric,
    refresh,
    reset,
    undoReset,
    get canUndoReset() { return !hasAnyProgress() && Boolean(previous); },
    get hasProgress() { return hasAnyProgress(); },
    get hasUnsavedProgress() { return hasUnsavedProgress; },
    get resetSaveFailed() { return resetSaveFailed; },
  };
}
