import { getAllBodies, MISSIONS, PLAYABLE_SHIPS, STAR_SYSTEMS } from './cosmos-data.js';
import { getDailySortie, getUtcDateKey } from './sortie.js';

const CAMPAIGN_KEY = 'wowcosmos-space-campaign-v1';
const ACTIVE_SORTIE_KEY = 'wowcosmos-space-active-sortie-v1';
const COMPLETED_SORTIE_KEY = 'wowcosmos-space-completed-sortie-v1';
const SYSTEM_IDS = new Set(STAR_SYSTEMS.map(system => system.id));
const BODY_IDS = new Set(getAllBodies().map(body => body.id));
const SHIP_IDS = new Set(PLAYABLE_SHIPS.map(ship => ship.id));
const RELIC_IDS = new Set(STAR_SYSTEMS.flatMap(system => Array.from({ length: 4 }, (_, i) => `${system.id}::relic-${i}`)));

function getStorage(name) {
  try { return globalThis[name]; } catch { return null; }
}

function read(storage, key) {
  try { return JSON.parse(storage?.getItem(key)); } catch { return null; }
}

function write(storage, key, value) {
  try {
    if (value === null) storage?.removeItem(key);
    else storage?.setItem(key, JSON.stringify(value));
  } catch {
    // Privacy and quota restrictions leave the current flight playable.
  }
}

function storedSet(value, ids) {
  return new Set(Array.isArray(value) ? value.filter(id => ids.has(id)) : []);
}

function count(value, max = Number.MAX_SAFE_INTEGER) {
  return Number.isFinite(value) ? Math.max(0, Math.min(max, Math.floor(value))) : 0;
}

export function createCampaignProgress(storage = getStorage('localStorage')) {
  const saved = read(storage, CAMPAIGN_KEY);
  let index = saved?.missionId === null ? MISSIONS.length
    : Math.max(0, MISSIONS.findIndex(mission => mission.id === saved?.missionId));
  let progress = count(saved?.progress, Math.max(0, (MISSIONS[index]?.targetCount || 1) - 1));
  const scannedBodies = storedSet(saved?.scannedBodies, BODY_IDS);
  const collectedRelics = storedSet(saved?.collectedRelics, RELIC_IDS);
  const chartedSystems = storedSet(saved?.chartedSystems, SYSTEM_IDS);
  for (const system of STAR_SYSTEMS) {
    if (system.chartedByDefault) chartedSystems.add(system.id);
  }
  const directiveScans = storedSet(saved?.directiveScans, BODY_IDS);

  function save() {
    write(storage, CAMPAIGN_KEY, {
      missionId: MISSIONS[index]?.id ?? null,
      progress,
      scannedBodies: [...scannedBodies],
      collectedRelics: [...collectedRelics],
      chartedSystems: [...chartedSystems],
      directiveScans: [...directiveScans],
    });
  }

  function addUnique(set, id) {
    if (set.has(id)) return false;
    set.add(id);
    save();
    return true;
  }

  return {
    scannedBodies,
    collectedRelics,
    chartedSystems,
    get mission() { return MISSIONS[index] || null; },
    get progress() { return progress; },
    visitSystem: id => addUnique(chartedSystems, id),
    scanBody: id => addUnique(scannedBodies, id),
    collectRelic: id => addUnique(collectedRelics, id),
    creditDirectiveScan: id => addUnique(directiveScans, id),
    advance(delta = 1) {
      const mission = MISSIONS[index];
      if (!mission) return null;
      progress += delta;
      if (progress < mission.targetCount) {
        save();
        return null;
      }
      index += 1;
      progress = 0;
      directiveScans.clear();
      save();
      return mission;
    },
  };
}

export function readActiveSortie(storage = getStorage('sessionStorage'), now = Date.now()) {
  const saved = read(storage, ACTIVE_SORTIE_KEY);
  if (!saved || (saved.dateKey !== getUtcDateKey(now) && saved.dateKey !== getUtcDateKey(now - 86400000))
    || !Number.isFinite(saved.elapsedMs)) return null;
  const spec = getDailySortie(saved.dateKey);
  const relicIds = storedSet(saved.relicIds, RELIC_IDS);
  for (const id of relicIds) {
    if (!id.startsWith(`${spec.systemId}::`)) relicIds.delete(id);
  }
  return {
    spec,
    startedAt: now - count(saved.elapsedMs),
    shipId: SHIP_IDS.has(saved.shipId) ? saved.shipId : null,
    kills: count(saved.kills),
    relicIds,
    scannedTarget: saved.scannedTarget === true,
    bossDefeated: saved.bossDefeated === true,
    completed: false,
  };
}

export function saveActiveSortie(session, storage = getStorage('sessionStorage'), now = Date.now()) {
  write(storage, ACTIVE_SORTIE_KEY, !session || session.completed ? null : {
    dateKey: session.spec.dateKey,
    elapsedMs: Math.max(0, now - session.startedAt),
    shipId: session.shipId,
    kills: session.kills,
    relicIds: [...session.relicIds],
    scannedTarget: session.scannedTarget,
    bossDefeated: session.bossDefeated,
  });
}

export function readCompletedSortie(storage = getStorage('localStorage')) {
  const saved = read(storage, COMPLETED_SORTIE_KEY);
  if (!saved || !/^\d{4}-\d{2}-\d{2}$/.test(saved.dateKey) || !SHIP_IDS.has(saved.shipId)
    || !Number.isFinite(saved.result?.total) || typeof saved.result?.rankTitle !== 'string') return null;
  const sortie = getDailySortie(saved.dateKey);
  if (sortie.dateKey !== saved.dateKey) return null;
  return { ...saved, sortie };
}

export function saveCompletedSortie({ sortie, ...values }, storage = getStorage('localStorage')) {
  write(storage, COMPLETED_SORTIE_KEY, { ...values, dateKey: sortie.dateKey });
}
