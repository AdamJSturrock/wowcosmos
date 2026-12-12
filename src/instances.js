import {
  dungeonInstances,
  instanceById,
  instanceCatalog,
  instanceHubs as rawInstanceHubs,
  raidInstances,
} from './instances-data.js';

import { availableAtExpansion } from './expansion-timeline.js';

export { dungeonInstances, instanceById, instanceCatalog, raidInstances };

const direMaulMembers = [
  'dire-maul-capital-gardens',
  'dire-maul-gordok-commons',
  'dire-maul-warpwood-quarter',
];

const stormheimValorHub = {
  id: 'hub-gates-of-valor',
  name: 'Gates of Valor',
  parentRegion: 'broken-isles',
  parentZone: 'stormheim',
  anchor: [0.719, 0.716],
  expansion: 'legion',
  members: ['halls-of-valor', 'trial-of-valor'],
};

export const instanceHubs = [
  ...rawInstanceHubs.map(hub =>
    hub.id === 'hub-dire-maul'
      ? { ...hub, members: direMaulMembers }
      : hub,
  ),
  stormheimValorHub,
];

export const instanceHubById = new Map(instanceHubs.map(hub => [hub.id, hub]));

const hubIdByMember = new Map();
for (const hub of instanceHubs) {
  for (const memberId of hub.members) hubIdByMember.set(memberId, hub.id);
}

export function effectiveHubId(instance) {
  if (!instance) return null;
  return instance.hubId || hubIdByMember.get(instance.id) || null;
}

export function resolveInstanceFloorImage(image) {
  if (!image) return image;
  return image.startsWith('./') ? new URL(image, import.meta.url).href : image;
}

function normalizeFloors(floors, primaryImage) {
  return (floors || []).map((floor, index) => ({
    ...floor,
    image: index === 0 && primaryImage ? primaryImage : resolveInstanceFloorImage(floor.image),
  }));
}

const parentWorldByRegion = {
  outland: 'outland',
  draenor: 'draenor',
  argus: 'argus',
  shadowlands: 'shadowlands',
  karesh: 'karesh',
  predacea: 'predacea',
  'emerald-dream': 'emerald-dream',
  deepholm: 'deepholm',
};

function instanceSubtitle(instance) {
  const kindLabel = instance.kind === 'raid' ? 'Raid' : 'Dungeon';
  const bossCount = instance.bosses?.length || 0;
  return bossCount ? `${kindLabel} · ${bossCount} ${bossCount === 1 ? 'boss' : 'bosses'}` : kindLabel;
}

function buildInstanceRegion(instance, { classicMode = false, foreverMode = false } = {}) {
  const useClassicArt = classicMode && Boolean(instance.classicImage);
  const primaryImage = useClassicArt
    ? resolveInstanceFloorImage(instance.classicImage)
    : resolveInstanceFloorImage(instance.floors?.[0]?.image);
  const floors = normalizeFloors(instance.floors, primaryImage);

  let mapParent = instance.parentRegion;
  let mapParentZone = instance.parentZone && instance.parentZone !== instance.parentRegion
    ? instance.parentZone
    : undefined;

  if (instance.id === 'zulaman-tbc') {
    mapParent = 'eastern-kingdoms';
    mapParentZone = 'ghostlands';
  }
  if (foreverMode && instance.id === 'the-stockade') {
    mapParentZone = 'stormwind';
  }

  return {
    id: instance.id,
    name: instance.name,
    subtitle: instanceSubtitle(instance),
    description: instance.summary,
    world: parentWorldByRegion[mapParent] || 'azeroth',
    mapParent,
    mapParentZone,
    projection: 'plane',
    standaloneChart: true,
    chartSize: [1002, 668],
    image: primaryImage,
    art: primaryImage,
    instanceKind: instance.kind,
    instanceJournalId: instance.journalId ?? null,
    instanceFloors: floors,
    instanceBosses: instance.bosses || [],
    instanceHubId: effectiveHubId(instance),
    expansion: instance.expansion,
    maxExpansion: instance.maxExpansion,
    canonicalId: instance.canonicalId,
    classicImage: instance.classicImage ? resolveInstanceFloorImage(instance.classicImage) : undefined,
    instanceNames: instance.names,
  };
}

export const retailInstanceCharts = instanceCatalog
  .filter(instance => !instance.isExistingAtlasChart)
  .map(instance => buildInstanceRegion(instance));

export const classicInstanceCharts = instanceCatalog
  .filter(instance => instance.expansion === 'classic' && !instance.isExistingAtlasChart)
  .map(instance => buildInstanceRegion(instance, { classicMode: true }));

export const foreverInstanceCharts = instanceCatalog
  .filter(instance => instance.expansion === 'classic' && !instance.isExistingAtlasChart)
  .map(instance => buildInstanceRegion(instance, { classicMode: true, foreverMode: true }));

/**
 * Split or companion atlas charts that depict a specific floor (or full map) of
 * a canonical dungeon/raid in `instanceCatalog`. Resolving these through one
 * registry keeps maps, lore windows, 3D viewers, music, videos, books, and
 * cinematic mode in sync without duplicating entries in Finder or counts.
 */
export const instanceChartAliases = {
  'firelands-raid': { instanceId: 'firelands', floor: 1 },
  'anvil-of-conflagration': { instanceId: 'firelands', floor: 2 },
  'sulfuron-keep': { instanceId: 'firelands', floor: 3 },
  'throne-of-neptulon': { instanceId: 'throne-of-the-tides', floor: 2 },
  elunaria: { instanceId: 'antorus', floor: 4, spotlightFloor: 5 },
  'elarian-sanctuary': { instanceId: 'antorus', floor: 5 },
  'seat-of-the-pantheon': { instanceId: 'antorus', floor: 10 },
  'the-motherlode': { instanceId: 'the-motherlode-dungeon', floor: 1 },
};

const splitChartByInstanceFloor = new Map(
  Object.entries(instanceChartAliases).map(([chartId, { instanceId, floor }]) => [
    `${instanceId}:${floor}`,
    chartId,
  ]),
);

export function instanceAliasFor(placeId) {
  if (!placeId || !Object.hasOwn(instanceChartAliases, placeId)) return null;
  return instanceChartAliases[placeId];
}

export function resolveInstanceForPlace(placeId) {
  if (!placeId) return undefined;
  const direct = instanceById.get(placeId);
  if (direct) return direct;
  const alias = instanceAliasFor(placeId);
  return alias ? instanceById.get(alias.instanceId) : undefined;
}

export function splitChartForInstanceFloor(instanceId, floorNumber) {
  if (!instanceId) return null;
  const floor = Number(floorNumber);
  if (!Number.isFinite(floor)) return null;
  return splitChartByInstanceFloor.get(`${instanceId}:${floor}`) || null;
}

function enrichFixedFloorChart(place, instance, fixedFloor) {
  const primaryImage = place.image || resolveInstanceFloorImage(instance.floors?.[0]?.image);
  const bosses = (instance.bosses || [])
    .filter(boss => (boss.floor ?? 1) === fixedFloor)
    .map(boss => ({ ...boss, floor: 1 }));
  return {
    ...place,
    instanceBossKind: instance.kind,
    instanceParentId: instance.id,
    instanceFixedFloor: fixedFloor,
    instanceJournalId: instance.journalId ?? null,
    instanceFloors: [{ floor: 1, name: place.name, image: primaryImage, local: true }],
    instanceBosses: bosses,
    instanceHubId: effectiveHubId(instance),
    expansion: place.expansion || instance.expansion,
    maxExpansion: instance.maxExpansion,
    canonicalId: instance.canonicalId,
    instanceNames: instance.names,
  };
}

export function enrichInstanceRegion(region) {
  const alias = instanceAliasFor(region.id);
  if (alias) {
    const aliased = instanceById.get(alias.instanceId);
    if (aliased) return enrichFixedFloorChart(region, aliased, alias.floor);
  }
  const instance = instanceById.get(region.id);
  if (!instance || !instance.isExistingAtlasChart) return region;
  const primaryImage = region.image || resolveInstanceFloorImage(instance.floors?.[0]?.image);
  return {
    ...region,
    instanceKind: instance.kind,
    instanceJournalId: instance.journalId ?? null,
    instanceFloors: normalizeFloors(instance.floors, primaryImage),
    instanceBosses: instance.bosses || [],
    instanceHubId: effectiveHubId(instance),
    expansion: region.expansion || instance.expansion,
    maxExpansion: instance.maxExpansion,
    canonicalId: instance.canonicalId,
    classicImage: instance.classicImage ? resolveInstanceFloorImage(instance.classicImage) : undefined,
    instanceNames: instance.names,
  };
}

export function enrichInstanceZone(zone) {
  const alias = instanceAliasFor(zone.id);
  if (alias) {
    const aliased = instanceById.get(alias.instanceId);
    if (aliased) return enrichFixedFloorChart(zone, aliased, alias.floor);
  }
  const instance = instanceById.get(zone.id);
  if (!instance || !instance.isExistingAtlasChart) return zone;
  const primaryImage = zone.image || resolveInstanceFloorImage(instance.floors?.[0]?.image);
  return {
    ...zone,
    instanceKind: instance.kind,
    instanceJournalId: instance.journalId ?? null,
    instanceFloors: normalizeFloors(instance.floors, primaryImage),
    instanceBosses: instance.bosses || [],
    instanceHubId: effectiveHubId(instance),
    expansion: zone.expansion || instance.expansion,
    maxExpansion: instance.maxExpansion,
    canonicalId: instance.canonicalId,
    instanceNames: instance.names,
  };
}

export function activeInstanceChart(state, { includeOverview = false } = {}) {
  if (!state?.catalog) return null;
  const zone = state.catalog.zoneById.get(state.city || state.zone);
  if (zone?.instanceFloors?.length) return zone;
  if (state.zone || state.city) return null;
  if (!includeOverview && state.region === 'firelands') return null;
  const region = state.catalog.regionById.get(state.region);
  if (region?.instanceFloors?.length) return region;
  return null;
}

export function instanceFloorFor(chart, floorNumber) {
  const floors = chart?.instanceFloors;
  if (!floors?.length) return null;
  const target = Number(floorNumber);
  return floors.find(floor => floor.floor === target) || floors[0];
}

export function instanceSelectionFor(chart, requestedFloor, requestedBoss) {
  const boss = requestedBoss == null
    ? null
    : chart?.instanceBosses?.find(candidate => String(candidate.id) === String(requestedBoss));
  return {
    floor: instanceFloorFor(chart, boss?.floor ?? requestedFloor)?.floor,
    bossId: boss ? String(boss.id) : null,
  };
}

export function distinctMappedBosses(bosses = []) {
  const locations = new Set();
  return bosses.filter(boss => {
    const [x, y] = boss.pos ?? [];
    if (!Number.isFinite(x) || !Number.isFinite(y)) return true;
    const key = JSON.stringify([boss.floor ?? 1, boss.name, x, y]);
    if (locations.has(key)) return false;
    locations.add(key);
    return true;
  });
}

export function bossesForFloor(chart, floorNumber) {
  const bosses = chart?.instanceBosses;
  if (!bosses?.length) return [];
  const floorObj = instanceFloorFor(chart, floorNumber);
  const activeFloor = floorObj?.floor ?? 1;
  const usingClassicArt = Boolean(chart?.classicImage && floorObj?.image === chart.classicImage);
  const matched = bosses.filter(boss => (boss.floor ?? 1) === activeFloor);
  if (!usingClassicArt) return matched;
  return matched.map(boss => (Array.isArray(boss.classicPos) ? { ...boss, pos: boss.classicPos } : boss));
}

export function resolveInstanceFloorStack(state) {
  // Firelands' overview can open the raid stack while keeping its existing outdoor atlas rendering.
  const chart = activeInstanceChart(state, { includeOverview: true });
  if (!chart) return null;
  const instance = resolveInstanceForPlace(chart.id);
  const chartById = id => state.catalog.zoneById.get(id) || state.catalog.regionById.get(id);
  const source = chart.instanceParentId ? chartById(chart.instanceParentId) || chart : chart;
  const activeFloor = chart.instanceFixedFloor ?? instanceFloorFor(chart, state.instanceFloor).floor;
  const floors = source.instanceFloors.map(floor => {
    const number = source.instanceFixedFloor ?? floor.floor;
    const splitId = splitChartForInstanceFloor(instance?.id, number);
    const split = splitId && chartById(splitId);
    const target = split && (!state.expansion || availableAtExpansion(state.expansion, split.region || split.id))
      ? split
      : source;
    const mapFloor = target.instanceFixedFloor ? 1 : floor.floor;
    return {
      ...floor,
      image: instanceFloorFor(target, mapFloor)?.image || floor.image,
      floor: number,
      bosses: bossesForFloor(source, floor.floor),
      mapId: target.id,
      mapFloor,
    };
  });
  return { chart, instance, activeFloor, floors };
}

export function hubVisibleMembers(state, hubId, filter = 'all', availableCheck) {
  const hub = instanceHubById.get(hubId);
  if (!hub || !state?.catalog) return [];
  const { catalog, expansion } = state;
  const result = [];
  for (const id of hub.members) {
    const chart = catalog.regionById.get(id) || catalog.zoneById.get(id);
    if (!chart) continue;
    if (availableCheck && !availableCheck(expansion, chart.region || chart.id)) continue;
    if (filter === 'raids' && chart.instanceKind !== 'raid') continue;
    if (filter === 'dungeons' && chart.instanceKind !== 'dungeon') continue;
    result.push(chart);
  }
  return result;
}

// Explicit portals managed directly by elemental-planes / caverns-of-time / world-portals.
const explicitEntranceManaged = new Set([
  'old-hillsbrad-foothills',
  'black-morass',
  'battle-for-mount-hyjal',
  'culling-of-stratholme',
  'end-time',
  'hour-of-twilight',
  'well-of-eternity',
  'dragon-soul',
  'firelands',
  'vortex-pinnacle',
  'throne-of-the-four-winds',
  'throne-of-the-tides',
  'brackenhide-hollow',
  'antorus',
  'tazavesh-the-veiled-market',
  'the-stonecore',
]);

// Canonical alternate zone anchors where a zone ID differs across editions/eras or sits on a zone border.
const extraEntranceAnchors = {
  'the-stockade': [{ area: 'stormwind', zone: 'stormwind', anchor: [0.50, 0.67] }],
  'zulaman-tbc': [{ area: 'ghostlands', zone: 'ghostlands', anchor: [0.81, 0.64] }],
  'zulaman-dungeon': [{ area: 'ghostlands', zone: 'ghostlands', anchor: [0.81, 0.64] }],

  naxxramas: [{ area: 'dragonblight', zone: 'dragonblight', anchor: [0.87, 0.51] }],
  'onyxias-lair': [{ area: 'dustwallow-marsh', zone: 'dustwallow-marsh', anchor: [0.525, 0.761] }],
  zulfarrak: [{ area: 'tanaris', zone: 'tanaris', anchor: [0.39, 0.20] }],
  'wailing-caverns': [
    { area: 'northern-barrens', zone: 'northern-barrens', anchor: [0.42, 0.69] },
    { area: 'the-barrens', zone: 'the-barrens', anchor: [0.46, 0.36] },
  ],
  'razorfen-kraul': [
    { area: 'southern-barrens', zone: 'southern-barrens', anchor: [0.41, 0.94] },
    { area: 'the-barrens', zone: 'the-barrens', anchor: [0.42, 0.89] },
  ],
  'razorfen-downs': [
    { area: 'southern-barrens', zone: 'southern-barrens', anchor: [0.47, 0.94] },
    { area: 'the-barrens', zone: 'the-barrens', anchor: [0.49, 0.94] },
  ],
  scholomance: [{ area: 'western-plaguelands', zone: 'western-plaguelands', anchor: [0.69, 0.73] }],
};

const altHubAnchors = {
  'hub-blackrock-mountain': {
    'searing-gorge': [0.35, 0.85],
  },
};

const returnZoneNames = {
  'ungoro-crater': "Un'Goro Crater",
  'isle-of-queldanas': "Isle of Quel'Danas",
  'blades-edge-mountains': "Blade's Edge Mountains",
  zuldrak: "Zul'Drak",
  zulaman: "Zul'Aman",
  valsharah: "Val'sharah",
  voldun: "Vol'dun",
  'kelpthar-forest': "Kelp'thar Forest",
  karesh: "K'aresh",
  quelthalas: "Quel'Thalas",
  vashjir: "Vashj'ir",
  ahnqiraj: "Ahn'Qiraj",
  'the-hinterlands': 'The Hinterlands',
  'the-storm-peaks': 'The Storm Peaks',
  'the-jade-forest': 'The Jade Forest',
  'the-azure-span': 'The Azure Span',
  'the-veiled-stair': 'The Veiled Stair',
  'the-maw': 'The Maw',
  'the-waking-shores': 'The Waking Shores',
  'the-ringing-deeps': 'The Ringing Deeps',
  'the-barrens': 'The Barrens',
  'maldraxxus': 'Maldraxxus',
};

function formatReturnZoneName(zoneId) {
  if (returnZoneNames[zoneId]) return returnZoneNames[zoneId];
  return zoneId
    .split('-')
    .map((part, index) => (index > 0 && ['of', 'the', 'in', 'to', 'for', 'and'].includes(part) ? part : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(' ');
}

function buildInstancePortalLinks() {
  const links = {};
  const push = (area, entry) => {
    if (!area) return;
    if (!links[area]) links[area] = [];
    const key = entry.instanceHub ? `hub:${entry.hubId}` : `dest:${entry.destination}`;
    if (links[area].some(existing => (existing.instanceHub ? `hub:${existing.hubId}` : `dest:${existing.destination}`) === key)) {
      return;
    }
    links[area].push(entry);
  };

  for (const hub of instanceHubs) {
    push(hub.parentZone, {
      id: hub.id,
      name: hub.name,
      hubId: hub.id,
      instanceHub: true,
      members: hub.members,
      zone: hub.parentZone !== hub.parentRegion ? hub.parentZone : undefined,
      anchor: hub.anchor,
      expansion: hub.expansion,
    });
    for (const altZone of hub.altZones || []) {
      push(altZone, {
        id: hub.id,
        name: hub.name,
        hubId: hub.id,
        instanceHub: true,
        members: hub.members,
        zone: altZone !== hub.parentRegion ? altZone : undefined,
        anchor: altHubAnchors[hub.id]?.[altZone] || hub.anchor,
        expansion: hub.expansion,
      });
    }
  }

  for (const instance of instanceCatalog) {
    const hubId = effectiveHubId(instance);
    if (!hubId && !explicitEntranceManaged.has(instance.id)) {
      const primaryZone = instance.id === 'zulgurub' ? 'northern-stranglethorn' : instance.parentZone;
      const primaryAnchor = instance.id === 'zulgurub' ? [0.72, 0.33] : instance.entranceAnchor;
      const area = primaryZone || instance.parentRegion;
      if (area && primaryAnchor) {
        push(area, {
          id: `instance-${instance.id}`,
          name: instance.name,
          destination: instance.id,
          zone: primaryZone && primaryZone !== instance.parentRegion ? primaryZone : undefined,
          anchor: primaryAnchor,
          instanceKind: instance.kind,
        });
      }
      for (const extra of extraEntranceAnchors[instance.id] || []) {
        push(extra.area, {
          id: `instance-${instance.id}`,
          name: instance.name,
          destination: instance.id,
          zone: extra.zone,
          anchor: extra.anchor,
          instanceKind: instance.kind,
        });
      }
    }

    if (!explicitEntranceManaged.has(instance.id)) {
      const hub = hubId ? instanceHubById.get(hubId) : null;
      const returnDest = instance.id === 'zulaman-tbc'
        ? 'ghostlands'
        : hub?.parentZone || instance.parentZone || instance.parentRegion;
      if (returnDest && returnDest !== instance.id) {
        push(instance.id, {
          name: `Return to ${formatReturnZoneName(returnDest)}`,
          destination: returnDest,
        });
      }
    }
  }

  return links;
}

export const instancePortalLinks = buildInstancePortalLinks();
