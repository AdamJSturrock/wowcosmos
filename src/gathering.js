// WoWCosmos Gathering Nodes, Tailored Farming Routes, & World POI Engine:
//   - Edition/era-accurate lazy shard loaders (Forever, Classic Era, TBC/Wrath, Retail)
//   - Satellite minimap affine calibration (Pre-Cataclysm -> Retail CASC minimap)
//   - Tailored farming loop engine (nearest-neighbor + 2-opt, density stops, TomTom /way export)
//   - Authentic WoW WebP icon atlas with zero-latency crisp vector glyph fallbacks
//   - 60 FPS HiDPI Canvas 2D renderer for gathering nodes, World POIs, item drops, & Finder pins

import { chartPoint, chartRect, localZoneChart, regionChart } from './map-projection.js';
import { flatMapExtent } from './flat-map.js';
import { availableAtExpansion } from './expansion-timeline.js';
import { isZaralekSurface } from './dragon-isles-layout.js';
import { CASC_REGION_ART_SUBRECTS } from './terrain-3d.js';
import {
  computeTerrainAwareLoop,
  defaultTravelMode,
  getCachedTerrainGrid,
  loadRegionTerrainGrid,
} from './terrain-router.js';

export const GATHERING_CATEGORIES = [
  { id: 'herb', label: 'Herbalism', short: 'Herbs', color: '#58df7c', bg: '#10351f' },
  { id: 'mine', label: 'Mining', short: 'Mining', color: '#f2b84b', bg: '#38250b' },
  { id: 'fish', label: 'Fishing', short: 'Fishing', color: '#56c7f7', bg: '#0c2b3d' },
  { id: 'treasure', label: 'Treasures', short: 'Treasures', color: '#df94f7', bg: '#30163d' },
  { id: 'gas', label: 'Gas Clouds', short: 'Gas', color: '#6ee7d4', bg: '#0d3330' },
];

export const GATHERING_CAT_BY_ID = new Map(GATHERING_CATEGORIES.map(c => [c.id, c]));

export const POI_CATEGORIES = [
  { id: 'quest', label: 'Quests', short: 'Quests', color: '#ffd43b', bg: '#3a2c06', atlasKey: 'poi_quest' },
  { id: 'flightmaster', label: 'Flight Masters', short: 'Flights', color: '#63d2ff', bg: '#0a2b3d', atlasKey: 'poi_flightmaster' },
  { id: 'innkeeper', label: 'Innkeepers', short: 'Inns', color: '#ffab5e', bg: '#3a1f08', atlasKey: 'poi_innkeeper' },
  { id: 'banker', label: 'Bankers', short: 'Banks', color: '#ffe074', bg: '#382c08', atlasKey: 'poi_banker' },
  { id: 'auctioneer', label: 'Auctioneers', short: 'AH', color: '#f5b841', bg: '#382507', atlasKey: 'poi_auctioneer' },
  { id: 'repair', label: 'Repair', short: 'Repair', color: '#b8c4d0', bg: '#1e262e', atlasKey: 'poi_repair' },
  { id: 'vendor', label: 'Vendors', short: 'Vendors', color: '#9ee07a', bg: '#183310', atlasKey: 'poi_vendor' },
  { id: 'stablemaster', label: 'Stable Masters', short: 'Stables', color: '#d4a373', bg: '#332010', atlasKey: 'poi_stable' },
  { id: 'spirit-healer', label: 'Spirit Healers', short: 'Spirit', color: '#b7d4ff', bg: '#16243b', atlasKey: 'poi_spirit' },
  { id: 'mailbox', label: 'Mailboxes', short: 'Mail', color: '#7cc6fe', bg: '#10273b', atlasKey: 'poi_mailbox' },
  { id: 'forge', label: 'Forges & Anvils', short: 'Forge', color: '#ff8a5b', bg: '#3b170b', atlasKey: 'poi_forge' },
  { id: 'book', label: 'Lore Books', short: 'Books', color: '#d7a8ff', bg: '#2c163d', atlasKey: 'poi_book' },
  { id: 'rare', label: 'Rare Elites', short: 'Rares', color: '#e4e9f0', bg: '#232933', atlasKey: 'poi_rare' },
  { id: 'class-trainer', label: 'Class Trainers', short: 'Classes', color: '#8ad4ff', bg: '#122938', atlasKey: 'poi_class-trainer' },
  { id: 'prof-trainer', label: 'Profession Trainers', short: 'Professions', color: '#f3c26b', bg: '#35240a', atlasKey: 'poi_prof-trainer' },
];

export const POI_CAT_BY_ID = new Map(POI_CATEGORIES.map(c => [c.id, c]));

const POI_CAT_ALIASES = {
  flight: 'flightmaster',
  inn: 'innkeeper',
  bank: 'banker',
  ah: 'auctioneer',
  stable: 'stablemaster',
  spirit: 'spirit-healer',
  mail: 'mailbox',
  class: 'class-trainer',
  prof: 'prof-trainer',
};

const ITEM_QUALITY_COLORS = {
  0: '#9d9d9d',
  1: '#f0f0f0',
  2: '#1eff00',
  3: '#0090ff',
  4: '#c65eff',
  5: '#ff8000',
  6: '#e6cc80',
};

export const ROUTE_DENSITY_STOPS = {
  fast: 14,
  balanced: 22,
  full: 34,
};

// Exact Blizzard UiMapAssignment (build 1.60.1.71091) -> Retail CASC satellite minimap
// region UV linear calibration (max residual <= 0.000005 across all 43 EK & Kalimdor zones).
export const PRE_CATA_TO_MINIMAP = {
  'eastern-kingdoms': { ax: 0.845899, bx: 0.070749, ay: 0.845915, by: 0.176884 },
  kalimdor: { ax: 1.000045, bx: 0.000027, ay: 0.999956, by: -0.020034 },
};

const PRE_CATA_ERAS = new Set(['burning-crusade', 'wrath']);

/**
 * Resolves the exact gathering data shard for the active WoWCosmos edition + expansion era.
 * Keeps WoW: Forever, Classic Era, Pre-Cataclysm TBC/Wrath, and Retail strictly isolated.
 */
export function shardForState(edition, expansion) {
  if (edition === 'forever') {
    return { id: 'forever', label: 'WoW: Forever', skillCap: 300, supportsSkillFilter: true };
  }
  if (edition === 'classic') {
    return { id: 'classic', label: 'Classic Era', skillCap: 300, supportsSkillFilter: true };
  }
  const expId = typeof expansion === 'string' ? expansion : expansion?.id;
  if (PRE_CATA_ERAS.has(expId)) {
    return {
      id: 'tbc-wrath',
      label: expId === 'burning-crusade' ? 'Burning Crusade' : 'Wrath of the Lich King',
      skillCap: expId === 'burning-crusade' ? 375 : 450,
      supportsSkillFilter: true,
    };
  }
  return {
    id: 'retail',
    label: typeof expansion === 'object' && expansion?.name ? `Retail · ${expansion.name}` : 'Retail',
    skillCap: null,
    supportsSkillFilter: false,
  };
}

/**
 * Builds an era-accurate Wowhead URL for quests, NPCs, objects, or items.
 * @param {'quest'|'npc'|'object'|'item'} kind
 * @param {string|number} id
 * @param {string} [edition]
 * @param {string|{id?: string}|null} [expansion]
 */
export function wowheadUrl(kind, id, edition = 'retail', expansion = null) {
  if (!kind || id == null || id === '') return '';
  const cleanKind = encodeURIComponent(String(kind));
  const cleanId = encodeURIComponent(String(id));
  const expId = typeof expansion === 'string' ? expansion : expansion?.id;
  if (edition === 'forever' || expId === 'forever') {
    return '';
  }
  if (edition === 'classic' || expId === 'classic') {
    return `https://www.wowhead.com/classic/${cleanKind}=${cleanId}`;
  }
  if (expId === 'burning-crusade') return `https://www.wowhead.com/tbc/${cleanKind}=${cleanId}`;
  if (expId === 'wrath') return `https://www.wowhead.com/wotlk/${cleanKind}=${cleanId}`;
  if (expId === 'cataclysm') return `https://www.wowhead.com/cata/${cleanKind}=${cleanId}`;
  if (expId === 'mists') return `https://www.wowhead.com/mop-classic/${cleanKind}=${cleanId}`;
  return `https://www.wowhead.com/${cleanKind}=${cleanId}`;
}

export function defaultGatheringState() {
  return {
    enabled: false,
    categories: {
      herb: true,
      mine: true,
      fish: true,
      treasure: false,
      gas: false,
    },
    nodeId: null,
    hoveredNodeId: null,
    query: '',
    rareOnly: false,
    maxSkill: null,
    showRoute: false,
    routeTarget: 'auto',
    routeDensity: 'balanced',
    travelMode: 'auto',
    poiCategories: {
      quest: false,
      flightmaster: false,
      innkeeper: false,
      banker: false,
      auctioneer: false,
      repair: false,
      vendor: false,
      stablemaster: false,
      'spirit-healer': false,
      mailbox: false,
      forge: false,
      book: false,
      rare: false,
      'class-trainer': false,
      'prof-trainer': false,
    },
    classTrainers: {},
    profTrainers: {},
    poiFaction: 'all',
    activeItemId: null,
    activeQuestId: null,
    pinnedSearch: null,
  };
}

export function hasActiveGatheringNodes(gs) {
  if (!gs?.enabled) return false;
  if (gs.nodeId != null) return true;
  return Object.values(gs.categories || {}).some(Boolean);
}

export function hasActivePoiCategories(gs) {
  if (!gs) return false;
  return Object.values(gs.poiCategories || {}).some(Boolean);
}

export function isGatheringActive(gs) {
  if (!gs) return false;
  if (gs.activeQuestId != null) return true;
  if (gs.pinnedSearch != null) return true;
  if (gs.activeItemId != null) return true;
  if (hasActivePoiCategories(gs)) return true;
  return hasActiveGatheringNodes(gs);
}

export function activeCategoryCount(gs) {
  if (!gs) return 0;
  const gatherCount = gs.enabled ? Object.values(gs.categories || {}).filter(Boolean).length : 0;
  const poiCount = Object.values(gs.poiCategories || {}).filter(Boolean).length;
  return gatherCount + poiCount + (gs.activeItemId != null ? 1 : 0) + (gs.activeQuestId != null ? 1 : 0);
}

// ── Asset Caches & Lazy Loaders (Catalog, Gathering Shards, POI Shards, Icon Atlas) ──

const shardCache = new Map();
const pendingFetches = new Map();
let catalogCache = null;
let catalogPromise = null;

const poiShardCache = new Map();
const pendingPoiFetches = new Map();

const questShardCache = new Map();
const pendingQuestFetches = new Map();

let iconAtlasCache = null;
let iconAtlasImage = null;
let iconAtlasPromise = null;
let iconAtlasVersion = 0;

const assetListeners = new Set();

function notifyAssetChange() {
  for (const fn of assetListeners) {
    try {
      fn();
    } catch { /* ignore subscriber errors */ }
  }
}

export function onGatheringAssetChange(cb) {
  if (typeof cb !== 'function') return () => {};
  assetListeners.add(cb);
  return () => assetListeners.delete(cb);
}

export function getCachedCatalog() {
  return catalogCache;
}

export function getCachedShard(shardId) {
  return shardCache.get(shardId) || null;
}

export function getCachedPoiShard(shardId) {
  return poiShardCache.get(shardId) || null;
}

export function getCachedQuestShard(shardId) {
  return questShardCache.get(shardId) || null;
}

export function getQuestById(questShard, questId) {
  if (!questShard || questId == null) return null;
  const map = questShard.quests || questShard;
  return map[String(questId)] || map[Number(questId)] || null;
}

export function getCachedIconAtlas() {
  return iconAtlasCache;
}

export function getIconAtlasImage() {
  return iconAtlasImage;
}

export function getIconAtlasVersion() {
  return iconAtlasVersion;
}

export async function loadGatheringCatalog(baseUrl = '/src/gathering/') {
  if (catalogCache) return catalogCache;
  if (!catalogPromise) {
    catalogPromise = fetch(`${baseUrl}catalog.json`)
      .then(res => {
        if (!res.ok) throw new Error(`Gathering catalog HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        catalogCache = data;
        notifyAssetChange();
        return data;
      })
      .catch(err => {
        catalogPromise = null;
        throw err;
      });
  }
  return catalogPromise;
}

export async function loadGatheringShard(shardId, baseUrl = '/src/gathering/') {
  const [catalog, shard] = await Promise.all([
    loadGatheringCatalog(baseUrl),
    shardCache.has(shardId)
      ? Promise.resolve(shardCache.get(shardId))
      : pendingFetches.get(shardId) || (() => {
          const p = fetch(`${baseUrl}${shardId}.json`)
            .then(res => {
              if (!res.ok) throw new Error(`Gathering shard ${shardId} HTTP ${res.status}`);
              return res.json();
            })
            .then(data => {
              shardCache.set(shardId, data);
              pendingFetches.delete(shardId);
              notifyAssetChange();
              return data;
            })
            .catch(err => {
              pendingFetches.delete(shardId);
              throw err;
            });
          pendingFetches.set(shardId, p);
          return p;
        })(),
  ]);
  return { catalog, shard };
}

export async function loadPoiShard(shardId, baseUrl = '/src/gathering/') {
  if (poiShardCache.has(shardId)) return poiShardCache.get(shardId);
  if (!pendingPoiFetches.has(shardId)) {
    const p = fetch(`${baseUrl}pois-${shardId}.json`)
      .then(res => {
        if (!res.ok) throw new Error(`POI shard ${shardId} HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        poiShardCache.set(shardId, data);
        pendingPoiFetches.delete(shardId);
        notifyAssetChange();
        return data;
      })
      .catch(err => {
        pendingPoiFetches.delete(shardId);
        throw err;
      });
    pendingPoiFetches.set(shardId, p);
  }
  return pendingPoiFetches.get(shardId);
}

export async function loadQuestShard(shardId, baseUrl = '/src/gathering/') {
  if (questShardCache.has(shardId)) return questShardCache.get(shardId);
  if (!pendingQuestFetches.has(shardId)) {
    const p = fetch(`${baseUrl}quests-${shardId}.json`)
      .then(res => {
        if (!res.ok) throw new Error(`Quest shard ${shardId} HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        // Lost in Battle advances by inspecting the body at the objective pin.
        const corpse = getQuestById(data, 4921)?.o?.find(obj => obj.k === 'kill' && obj.n === 'Beaten Corpse');
        if (corpse) corpse.k = 'obj';
        questShardCache.set(shardId, data);
        pendingQuestFetches.delete(shardId);
        notifyAssetChange();
        return data;
      })
      .catch(err => {
        pendingQuestFetches.delete(shardId);
        throw err;
      });
    pendingQuestFetches.set(shardId, p);
  }
  return pendingQuestFetches.get(shardId);
}

export async function loadIconAtlas(baseUrl = '/src/gathering/') {
  if (iconAtlasCache && (iconAtlasImage || typeof Image === 'undefined')) {
    return { atlas: iconAtlasCache, image: iconAtlasImage };
  }
  if (!iconAtlasPromise) {
    iconAtlasPromise = fetch(`${baseUrl}icons-atlas.json`)
      .then(res => {
        if (!res.ok) throw new Error(`Icon atlas HTTP ${res.status}`);
        return res.json();
      })
      .then(atlas => {
        iconAtlasCache = atlas;
        if (typeof Image === 'undefined') {
          iconAtlasVersion++;
          notifyAssetChange();
          return { atlas, image: null };
        }
        const imgUrl = `${baseUrl}${atlas.image || 'icons-atlas.webp'}`;
        return new Promise(resolve => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.decoding = 'async';
          img.onload = () => {
            iconAtlasImage = img;
            iconAtlasVersion++;
            notifyAssetChange();
            resolve({ atlas, image: img });
          };
          img.onerror = () => {
            // Keep vector glyph fallback seamlessly if WebP fails to load
            iconAtlasPromise = null;
            resolve({ atlas, image: null });
          };
          img.src = imgUrl;
        });
      })
      .catch(err => {
        iconAtlasPromise = null;
        throw err;
      });
  }
  return iconAtlasPromise;
}

// ── Filtering & Resource Summary ──────────────────────────────────────────────

export function matchesNodeFilter(nodeId, meta, gs) {
  if (!meta) return false;
  if (gs.nodeId != null) {
    return Number(nodeId) === Number(gs.nodeId);
  }
  if (!gs.categories?.[meta.cat]) return false;
  if (gs.rareOnly && !meta.rare) return false;
  if (gs.maxSkill != null && meta.skill != null && meta.skill > gs.maxSkill) return false;
  if (gs.query) {
    const q = gs.query.trim().toLowerCase();
    if (q && !meta.name.toLowerCase().includes(q)) return false;
  }
  return true;
}

/**
 * Summarizes all resources available across the provided zoneIds (or entire shard when zoneIds is null).
 */
export function summarizeResources(shard, catalog, zoneIds, gs) {
  const catCounts = { herb: 0, mine: 0, fish: 0, treasure: 0, gas: 0 };
  const nodeCounts = new Map();
  let visibleTotal = 0;
  let allTotal = 0;

  if (!shard?.zones || !catalog?.nodes) {
    return { catCounts, items: [], visibleTotal: 0, allTotal: 0, hasGas: false };
  }

  const keys = zoneIds ?? Object.keys(shard.zones);
  for (const zid of keys) {
    const z = shard.zones[zid];
    if (!z?.nodes?.length) continue;
    const arr = z.nodes;
    for (let i = 0; i < arr.length; i += 3) {
      const nid = arr[i];
      const meta = catalog.nodes[nid];
      if (!meta) continue;
      allTotal++;
      if (catCounts[meta.cat] != null) catCounts[meta.cat]++;
      const prev = nodeCounts.get(nid);
      if (prev) {
        prev.count++;
        prev.zones.add(zid);
      } else {
        nodeCounts.set(nid, { nodeId: nid, meta, count: 1, zones: new Set([zid]) });
      }
      if (!gs || matchesNodeFilter(nid, meta, gs)) {
        visibleTotal++;
      }
    }
  }

  const q = (gs?.query || '').trim().toLowerCase();
  const items = [];
  for (const entry of nodeCounts.values()) {
    const { nodeId, meta, count, zones } = entry;
    if (gs) {
      if (gs.nodeId == null && !gs.categories?.[meta.cat]) continue;
      if (gs.rareOnly && !meta.rare) continue;
      if (gs.maxSkill != null && meta.skill != null && meta.skill > gs.maxSkill) continue;
      if (q && !meta.name.toLowerCase().includes(q)) continue;
    }
    items.push({
      nodeId,
      name: meta.name,
      cat: meta.cat,
      skill: meta.skill ?? null,
      rare: Boolean(meta.rare),
      count,
      zoneCount: zones.size,
      selected: gs?.nodeId != null && Number(gs.nodeId) === Number(nodeId),
    });
  }

  items.sort((a, b) => {
    if (a.selected !== b.selected) return a.selected ? -1 : 1;
    if (a.rare !== b.rare && gs?.rareOnly) return a.rare ? -1 : 1;
    return b.count - a.count || a.name.localeCompare(b.name);
  });

  return {
    catCounts,
    items,
    visibleTotal,
    allTotal,
    hasGas: catCounts.gas > 0,
  };
}

/**
 * Extracts matching nodes for a single zone as `{ nodeId, x, y, meta, mapId, zoneId }`.
 */
export function getZoneMatchingNodes(shard, catalog, zoneId, gs) {
  const z = shard?.zones?.[zoneId];
  if (!z?.nodes?.length || !catalog?.nodes) return [];
  const arr = z.nodes;
  const out = [];
  for (let i = 0; i < arr.length; i += 3) {
    const nodeId = arr[i];
    const meta = catalog.nodes[nodeId];
    if (!matchesNodeFilter(nodeId, meta, gs)) continue;
    out.push({
      nodeId,
      x: arr[i + 1] / 1000,
      y: arr[i + 2] / 1000,
      meta,
      mapId: z.mapId,
      zoneId,
    });
  }
  return out;
}

// ── Tailored Farming Loop Engine ──────────────────────────────────────────────

/**
 * Computes a clean, compact farming loop through a set of zone nodes using
 * spatial thinning (to keep TomTom / visual routes practical) + nearest-neighbor + 2-opt refinement.
 */
export function buildFarmingLoop(nodes, maxWaypoints = 26) {
  if (!nodes || nodes.length < 2) return nodes ? [...nodes] : [];

  // Spatially thin dense clusters so waypoints form a crisp, rideable circuit
  let pts = nodes;
  if (pts.length > maxWaypoints) {
    const chosen = [];
    // Pick well-spaced representative stops by iterative farthest/grid spacing
    let minGap = 0.035;
    for (let attempt = 0; attempt < 6; attempt++) {
      chosen.length = 0;
      for (const n of pts) {
        let tooClose = false;
        for (const c of chosen) {
          const dx = n.x - c.x;
          const dy = n.y - c.y;
          if (dx * dx + dy * dy < minGap * minGap) {
            tooClose = true;
            break;
          }
        }
        if (!tooClose) chosen.push(n);
      }
      if (chosen.length <= maxWaypoints) break;
      minGap *= 1.32;
    }
    pts = chosen.length >= 2 ? chosen.slice(0, maxWaypoints) : pts.slice(0, maxWaypoints);
  }

  // Nearest-neighbor starting from northernmost node for predictable clock-like routes
  const remaining = [...pts];
  remaining.sort((a, b) => a.y - b.y || a.x - b.x);
  const route = [remaining.shift()];
  while (remaining.length) {
    const cur = route[route.length - 1];
    let bestIdx = 0;
    let bestD = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const dx = remaining[i].x - cur.x;
      const dy = remaining[i].y - cur.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    route.push(remaining.splice(bestIdx, 1)[0]);
  }

  // 2-opt uncrossing pass (closed loop)
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const n = route.length;
  if (n >= 4) {
    let improved = true;
    let guard = 0;
    while (improved && guard++ < 20) {
      improved = false;
      for (let i = 0; i < n - 1; i++) {
        for (let j = i + 2; j < n; j++) {
          if (i === 0 && j === n - 1) continue;
          const a = route[i];
          const b = route[i + 1];
          const c = route[j];
          const d = route[(j + 1) % n];
          if (dist(a, c) + dist(b, d) + 1e-6 < dist(a, b) + dist(c, d)) {
            const seg = route.slice(i + 1, j + 1).reverse();
            route.splice(i + 1, j - i, ...seg);
            improved = true;
          }
        }
      }
    }
  }

  return route;
}

/**
 * Resolves a tailored Farming Route plan for a focused zone:
 * supports `'auto'`, `'herb'`, `'mine'`, `'fish'`, `'treasure'`, `'gas'`, `'herb+mine'`, or `'node:<id>'`,
 * with `'fast'` (14), `'balanced'` (22), or `'full'` (34) density stop caps.
 */
export function resolveRoutePlan(shard, catalog, zoneId, gsInput) {
  const gs = gsInput || defaultGatheringState();
  const stopLimit = ROUTE_DENSITY_STOPS[gs.routeDensity] || ROUTE_DENSITY_STOPS.balanced;
  const rawTarget = gs.routeTarget || 'auto';

  let targetKey = rawTarget;
  let nodes = [];

  if (rawTarget === 'auto') {
    nodes = getZoneMatchingNodes(shard, catalog, zoneId, gs);
    if (gs.nodeId != null) {
      targetKey = `node:${gs.nodeId}`;
    } else {
      const enabledCats = Object.entries(gs.categories || {})
        .filter(([, on]) => Boolean(on))
        .map(([k]) => k);
      if (enabledCats.length === 1) {
        targetKey = enabledCats[0];
      } else if (enabledCats.length === 2 && enabledCats.includes('herb') && enabledCats.includes('mine')) {
        targetKey = 'herb+mine';
      } else {
        targetKey = 'auto';
      }
    }
  } else if (typeof rawTarget === 'string' && rawTarget.startsWith('node:')) {
    const targetNodeId = Number(rawTarget.slice(5));
    targetKey = `node:${targetNodeId}`;
    if (Number.isFinite(targetNodeId)) {
      nodes = getZoneMatchingNodes(shard, catalog, zoneId, {
        ...gs,
        nodeId: targetNodeId,
      });
    }
  } else if (rawTarget === 'herb+mine') {
    targetKey = 'herb+mine';
    nodes = getZoneMatchingNodes(shard, catalog, zoneId, {
      ...gs,
      nodeId: null,
      query: '',
      categories: { herb: true, mine: true, fish: false, treasure: false, gas: false },
    });
  } else if (GATHERING_CAT_BY_ID.has(rawTarget)) {
    targetKey = rawTarget;
    nodes = getZoneMatchingNodes(shard, catalog, zoneId, {
      ...gs,
      nodeId: null,
      query: '',
      categories: {
        herb: rawTarget === 'herb',
        mine: rawTarget === 'mine',
        fish: rawTarget === 'fish',
        treasure: rawTarget === 'treasure',
        gas: rawTarget === 'gas',
      },
    });
  } else {
    targetKey = 'auto';
    nodes = getZoneMatchingNodes(shard, catalog, zoneId, gs);
  }

  const loop = buildFarmingLoop(nodes, stopLimit);

  let color = '#f5ce74';
  let label = 'Farming Loop';

  if (typeof targetKey === 'string' && targetKey.startsWith('node:')) {
    const nid = Number(targetKey.slice(5));
    const meta = catalog?.nodes?.[nid];
    color = GATHERING_CAT_BY_ID.get(meta?.cat)?.color || '#f5ce74';
    label = meta?.name ? `${meta.name} Loop` : 'Resource Loop';
  } else if (targetKey === 'herb+mine') {
    color = '#f5ce74';
    label = 'Herbs + Mining Loop';
  } else if (GATHERING_CAT_BY_ID.has(targetKey)) {
    const catInfo = GATHERING_CAT_BY_ID.get(targetKey);
    color = catInfo.color;
    label = `${catInfo.label} Loop`;
  }

  return {
    nodes,
    loop,
    label,
    color,
    stopLimit,
    targetKey,
  };
}

export function formatSingleWaypoint(node) {
  const x = (node.x * 100).toFixed(1);
  const y = (node.y * 100).toFixed(1);
  const prefix = node.mapId ? `/way #${node.mapId}` : '/way';
  return `${prefix} ${x} ${y} ${node.meta?.name || 'Resource'}`;
}

export function formatTomTomRoute(nodes, title = '', maxStops = 24, { preserveOrder = false } = {}) {
  const loop = preserveOrder ? (nodes || []).slice(0, maxStops) : buildFarmingLoop(nodes, maxStops);
  if (!loop.length) return '';
  const header = title ? `-- WoWCosmos Farming Loop: ${title} (${loop.length} stops)\n` : '';
  return header + loop.map((node, idx) => {
    const x = (node.x * 100).toFixed(1);
    const y = (node.y * 100).toFixed(1);
    const prefix = node.mapId ? `/way #${node.mapId}` : '/way';
    return `${prefix} ${x} ${y} ${idx + 1}. ${node.meta?.name || 'Node'}`;
  }).join('\n');
}

export function gatheringMapId(shardId, zoneId) {
  return getCachedPoiShard(shardId)?.zones?.[zoneId]?.mapId
    || getCachedShard(shardId)?.zones?.[zoneId]?.mapId
    || null;
}

function questPointMapId(quest, zoneId, fallbackMapId, mapIdForZone) {
  const primaryZone = quest.z || quest.s?.[1];
  if (!zoneId || zoneId === primaryZone || !primaryZone) {
    return quest.m || fallbackMapId || mapIdForZone(zoneId);
  }
  return mapIdForZone(zoneId);
}

export function questSharesEndpoint(quest) {
  return !Array.isArray(quest.e) || quest.e.length < 4 ||
    Boolean(quest.s && quest.e.slice(0, 4).every((part, index) => part === quest.s[index]));
}

export function formatQuestWaypoints(quest, fallbackMapId = null, mapIdForZone = () => null) {
  if (!quest) return '';
  const lines = [`-- WoWCosmos Quest: ${quest.n || 'Quest'}${quest.l ? ` (Lvl ${quest.l})` : ''}`];
  const prefix = zoneId => {
    const mapId = questPointMapId(quest, zoneId, fallbackMapId, mapIdForZone);
    return mapId ? `/way #${mapId}` : '/way';
  };
  const fmtPt = (x1000, y1000) => `${(x1000 / 10).toFixed(1)} ${(y1000 / 10).toFixed(1)}`;
  if (Array.isArray(quest.s) && quest.s.length >= 4) {
    lines.push(`${prefix(quest.s[1])} ${fmtPt(quest.s[2], quest.s[3])} [!] Start: ${quest.s[0]}`);
  }
  if (Array.isArray(quest.o)) {
    for (const obj of quest.o) {
      if (!Array.isArray(obj?.p) || obj.p.length < 2) continue;
      const label = obj.src && obj.src !== obj.n ? `${obj.n} (${obj.src})` : obj.n;
      lines.push(`${prefix(obj.z)} ${fmtPt(obj.p[0], obj.p[1])} [Obj] ${label}`);
    }
  }
  const end = Array.isArray(quest.e) && quest.e.length >= 4 ? quest.e : quest.s;
  if (Array.isArray(end) && end.length >= 4) {
    lines.push(`${prefix(end[1])} ${fmtPt(end[2], end[3])} [?] Turn-in: ${end[0]}`);
  }
  return lines.length > 1 ? lines.join('\n') : '';
}

/**
 * Computes `[u0, v0, u1, v1]` of a zone inside its continent's CASC DEM `[0..1]` UV space
 * so `terrain-router.js` can route ground mounts around real Blizzard elevation & water.
 */
export function resolveZoneCascBounds(mapCatalog, zoneId, { edition = null, expansion = null } = {}) {
  const zone = mapCatalog?.zoneById?.get(zoneId);
  const region = zone ? mapCatalog?.regionById?.get(zone.region) : mapCatalog?.regionById?.get(zoneId);
  if (!region) return null;
  const sub = CASC_REGION_ART_SUBRECTS[region.id];
  if (!sub || sub[2] <= 0 || sub[3] <= 0) return null;
  if (!zone) return [0, 0, 1, 1];
  const minimapRect = resolvePlaceRect(mapCatalog, zoneId, { basemap: 'minimap', edition, expansion });
  const regRect = regionChart(region);
  if (!minimapRect || !regRect || !regRect[2] || !regRect[3]) return null;
  const ru0 = (minimapRect[0] - regRect[0]) / regRect[2];
  const rv0 = (minimapRect[1] - regRect[1]) / regRect[3];
  const ru1 = (minimapRect[0] + minimapRect[2] - regRect[0]) / regRect[2];
  const rv1 = (minimapRect[1] + minimapRect[3] - regRect[1]) / regRect[3];
  return [
    (ru0 - sub[0]) / sub[2],
    (rv0 - sub[1]) / sub[3],
    (ru1 - sub[0]) / sub[2],
    (rv1 - sub[1]) / sub[3],
  ];
}

/**
 * Resolves era-aware travel mode (`ground` vs `flying`) and CASC terrain-routed polyline
 * for a focused zone's farming loop. Triggers lazy DEM fetch on first Ground-mode render.
 */
export function resolveRouteGeometry(routePlan, state, zoneId) {
  const gs = state?.gathering || defaultGatheringState();
  const mapCatalog = state?.catalog;
  const zone = mapCatalog?.zoneById?.get(zoneId);
  const regionId = zone?.region || (mapCatalog?.regionById?.has(zoneId) ? zoneId : state?.region || '');
  const expId = typeof state?.expansion === 'string' ? state.expansion : state?.expansion?.id;

  const autoMode = defaultTravelMode(state?.edition, expId, regionId, zoneId);
  const effectiveMode = gs.travelMode === 'ground' || gs.travelMode === 'flying' ? gs.travelMode : autoMode;
  const isFishing = routePlan?.targetKey === 'fish' ||
    (routePlan?.loop?.length > 0 && routePlan.loop.every(n => n.meta?.cat === 'fish'));

  if (!routePlan?.loop || routePlan.loop.length < 2) {
    return {
      polyline: [],
      mode: effectiveMode,
      autoMode,
      terrainAware: false,
      demAvailable: Boolean(regionId && CASC_REGION_ART_SUBRECTS[regionId]),
      demLoading: false,
      isFishing,
      regionId,
    };
  }

  const demAvailable = Boolean(regionId && CASC_REGION_ART_SUBRECTS[regionId]);
  let demLoading = false;

  if (effectiveMode === 'ground' && demAvailable) {
    const cached = getCachedTerrainGrid(regionId);
    if (!cached) {
      demLoading = true;
      loadRegionTerrainGrid(regionId, () => notifyAssetChange());
    }
    const zoneBoundsOnCasc = resolveZoneCascBounds(mapCatalog, zoneId, {
      edition: state?.edition,
      expansion: state?.expansion,
    });
    const res = computeTerrainAwareLoop(routePlan.loop, {
      mode: 'ground',
      regionId,
      zoneBoundsOnCasc,
      isFishing,
    });
    return {
      ...res,
      autoMode,
      demAvailable,
      demLoading: !res.terrainAware && demLoading,
      isFishing,
      regionId,
    };
  }

  const res = computeTerrainAwareLoop(routePlan.loop, { mode: 'flying' });
  return {
    ...res,
    mode: effectiveMode,
    autoMode,
    demAvailable,
    demLoading: false,
    isFishing,
    regionId,
  };
}

// ── World POI & Item Drop Normalization / Filtering ───────────────────────────

const normalizedPoiShardCache = new WeakMap();

function normalizeSubSlug(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeFaction(raw) {
  if (!raw) return 'N';
  const s = String(raw).trim().toUpperCase();
  if (s === 'A' || s === 'ALLIANCE') return 'A';
  if (s === 'H' || s === 'HORDE') return 'H';
  if (s === 'AH' || s === 'BOTH' || s === 'B') return 'N';
  return 'N';
}

function normalizeUnitCoord(rawX, rawY, hintScale = null) {
  const x = Number(rawX);
  const y = Number(rawY);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (hintScale) return [x / hintScale, y / hintScale];
  if (x > 100 || y > 100) return [x / 1000, y / 1000];
  if (x > 1.05 || y > 1.05) return [x / 100, y / 100];
  return [x, y];
}

function detectPoiCoordScale(poiShard) {
  if (Number.isFinite(poiShard?.coordScale) && poiShard.coordScale > 0) {
    return poiShard.coordScale;
  }
  let maxVal = 0;
  const zones = poiShard?.zones;
  if (zones && typeof zones === 'object') {
    let sampled = 0;
    for (const z of Object.values(zones)) {
      const list = Array.isArray(z) ? z : Array.isArray(z?.pois) ? z.pois : null;
      if (!list) continue;
      for (let i = 0; i < list.length && sampled < 250; i++, sampled++) {
        const p = list[i];
        if (!p) continue;
        const px = Array.isArray(p) ? Number(p[1]) : Number(p.x);
        const py = Array.isArray(p) ? Number(p[2]) : Number(p.y);
        if (Number.isFinite(px) && px > maxVal) maxVal = px;
        if (Number.isFinite(py) && py > maxVal) maxVal = py;
      }
      if (sampled >= 250) break;
    }
  }
  if (maxVal > 100.5) return 1000;
  if (maxVal > 1.05) return 100;
  return 1;
}

function normalizePoiEntry(raw, scale) {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    // Compact tuple format: [cat, x, y, name, fac, sub, id]
    const rawCat = String(raw[0] || '');
    const cat = POI_CAT_ALIASES[rawCat] || rawCat;
    const ux = Number(raw[1]) / scale;
    const uy = Number(raw[2]) / scale;
    if (!Number.isFinite(ux) || !Number.isFinite(uy)) return null;
    const catInfo = POI_CAT_BY_ID.get(cat);
    return {
      cat,
      catLabel: catInfo?.label || cat,
      ux,
      uy,
      name: String(raw[3] || catInfo?.label || 'POI'),
      fac: normalizeFaction(raw[4]),
      sub: raw[5] ? String(raw[5]) : '',
      id: raw[6] ?? null,
      m3d: raw[7] || null,
      q: raw[8] || null,
      l: raw[9] ?? null,
    };
  }
  const rawCat = String(raw.cat || raw.t || raw.c || raw.type || '');
  const cat = POI_CAT_ALIASES[rawCat] || rawCat;
  const ux = Number(raw.x) / scale;
  const uy = Number(raw.y) / scale;
  if (!Number.isFinite(ux) || !Number.isFinite(uy)) return null;
  const catInfo = POI_CAT_BY_ID.get(cat);
  return {
    ...raw,
    cat,
    catLabel: catInfo?.label || cat,
    name: raw.name || raw.n || catInfo?.label || 'POI',
    sub: raw.sub || raw.s || raw.subtype || raw.subname || '',
    fac: normalizeFaction(raw.fac ?? raw.faction ?? raw.f),
    id: raw.id ?? null,
    m3d: raw.m3d || null,
    q: raw.q || raw.quests || null,
    l: raw.l ?? raw.level ?? null,
    ux,
    uy,
  };
}

function getNormalizedPoiShard(poiShard) {
  if (!poiShard || typeof poiShard !== 'object') return null;
  let cached = normalizedPoiShardCache.get(poiShard);
  if (cached) return cached;

  const coordScale = detectPoiCoordScale(poiShard);
  const zones = {};
  if (poiShard.zones && typeof poiShard.zones === 'object') {
    for (const [zid, z] of Object.entries(poiShard.zones)) {
      const rawList = Array.isArray(z) ? z : Array.isArray(z?.pois) ? z.pois : [];
      const pois = [];
      for (let i = 0; i < rawList.length; i++) {
        const p = normalizePoiEntry(rawList[i], coordScale);
        if (p) pois.push(p);
      }
      zones[zid] = {
        mapId: Array.isArray(z) ? null : (z?.mapId ?? null),
        pois,
      };
    }
  }
  cached = { coordScale, zones };
  normalizedPoiShardCache.set(poiShard, cached);
  return cached;
}

export function matchesPoiFilter(poi, gs) {
  if (!poi || !gs) return false;
  const cat = poi.cat || poi.t;
  if (!gs.poiCategories?.[cat]) return false;

  const fac = poi.fac ?? poi.f;
  const facFilter = gs.poiFaction || 'all';
  if (facFilter === 'A' && fac === 'H') return false;
  if (facFilter === 'H' && fac === 'A') return false;

  const sub = poi.sub ?? poi.s;
  if (cat === 'class-trainer' && gs.classTrainers && typeof gs.classTrainers === 'object') {
    const enabled = Object.entries(gs.classTrainers)
      .filter(([, on]) => Boolean(on))
      .map(([k]) => normalizeSubSlug(k));
    if (enabled.length > 0) {
      const subSlug = normalizeSubSlug(sub);
      if (!subSlug || !enabled.includes(subSlug)) return false;
    }
  }

  if (cat === 'prof-trainer' && gs.profTrainers && typeof gs.profTrainers === 'object') {
    const enabled = Object.entries(gs.profTrainers)
      .filter(([, on]) => Boolean(on))
      .map(([k]) => normalizeSubSlug(k));
    if (enabled.length > 0) {
      const subSlug = normalizeSubSlug(sub);
      if (!subSlug || !enabled.includes(subSlug)) return false;
    }
  }

  return true;
}

export function getZoneMatchingPois(poiShard, zoneId, gs) {
  const norm = getNormalizedPoiShard(poiShard);
  const z = norm?.zones?.[zoneId];
  if (!z?.pois?.length) return [];
  const out = [];
  for (let i = 0; i < z.pois.length; i++) {
    const poi = z.pois[i];
    if (matchesPoiFilter(poi, gs)) out.push(poi);
  }
  return out;
}

export function resolveActiveItemDrops(poiShard, activeItemId) {
  if (!poiShard?.items || activeItemId == null) return null;
  let rawItem = null;
  if (Array.isArray(poiShard.items)) {
    rawItem = poiShard.items.find(it => String(it?.id) === String(activeItemId)) || null;
  } else if (typeof poiShard.items === 'object') {
    rawItem = poiShard.items[activeItemId] || poiShard.items[String(activeItemId)] || null;
  }
  if (!rawItem) return null;

  const norm = getNormalizedPoiShard(poiShard);
  const scale = norm?.coordScale || 1000;
  const item = {
    ...rawItem,
    id: rawItem.id ?? activeItemId,
    name: rawItem.name || rawItem.n || `Item #${activeItemId}`,
    quality: rawItem.quality ?? rawItem.q ?? null,
  };

  const drops = [];
  const rawDrops = rawItem.drops || rawItem.z || rawItem.sources || rawItem.mobs || rawItem.spawns;

  const pushDrop = (entry, fallbackZoneId = null) => {
    if (!entry) return;
    if (Array.isArray(entry)) {
      // Compact tuple format: [x1000, y1000, mobName]
      const zoneId = fallbackZoneId;
      if (!zoneId) return;
      const uv = normalizeUnitCoord(entry[0], entry[1], scale);
      if (!uv) return;
      const mapId = norm?.zones?.[zoneId]?.mapId ?? null;
      drops.push({ zoneId, mapId, mobName: String(entry[2] || 'Creature'), ux: uv[0], uy: uv[1], rate: null, raw: entry });
      return;
    }
    const zoneId = entry.zoneId || entry.zone || entry.z || fallbackZoneId;
    if (!zoneId) return;
    const mobName = entry.mobName || entry.mob || entry.npcName || entry.npc || entry.name || entry.n || 'Creature';
    const rate = entry.rate ?? entry.chance ?? entry.pct ?? entry.dropRate ?? null;
    const mapId = entry.mapId ?? norm?.zones?.[zoneId]?.mapId ?? null;
    const coordList = entry.coords || entry.spawns || entry.pts;

    if (Array.isArray(coordList) && coordList.length) {
      if (typeof coordList[0] === 'number') {
        for (let i = 0; i + 1 < coordList.length; i += 2) {
          const uv = normalizeUnitCoord(coordList[i], coordList[i + 1], scale);
          if (uv) drops.push({ zoneId, mapId, mobName, ux: uv[0], uy: uv[1], rate, raw: entry });
        }
      } else {
        for (const pt of coordList) {
          const uv = Array.isArray(pt)
            ? normalizeUnitCoord(pt[0], pt[1], scale)
            : normalizeUnitCoord(pt?.x, pt?.y, scale);
          if (uv) drops.push({ zoneId, mapId, mobName, ux: uv[0], uy: uv[1], rate, raw: entry });
        }
      }
    } else if (entry.x != null && entry.y != null) {
      const uv = normalizeUnitCoord(entry.x, entry.y, scale);
      if (uv) drops.push({ zoneId, mapId, mobName, ux: uv[0], uy: uv[1], rate, raw: entry });
    }
  };

  if (Array.isArray(rawDrops)) {
    for (const d of rawDrops) pushDrop(d);
  } else if (rawDrops && typeof rawDrops === 'object') {
    for (const [zid, list] of Object.entries(rawDrops)) {
      if (Array.isArray(list)) {
        for (const d of list) pushDrop(d, zid);
      } else {
        pushDrop(list, zid);
      }
    }
  }

  return { item, drops };
}

// ── Atlas Tile Resolution & Canvas 2D Icon Sprite Cache ───────────────────────

function resolveAtlasTile(atlas, img, candidateKeys) {
  if (!atlas || !img || !img.complete || !(img.naturalWidth || img.width)) return null;
  const map = atlas.icons || atlas.sprites || atlas.tiles || atlas;
  const tileSize = atlas.tileSize || atlas.size || 64;
  const cols = atlas.cols || atlas.columns || Math.max(1, Math.floor((img.naturalWidth || img.width) / tileSize));

  for (const key of candidateKeys) {
    if (!key) continue;
    const entry = map[key];
    if (entry == null) continue;
    if (Array.isArray(entry)) {
      if (entry.length >= 4) {
        return { sx: entry[0], sy: entry[1], sw: entry[2], sh: entry[3] };
      }
      return { sx: entry[0] * tileSize, sy: entry[1] * tileSize, sw: tileSize, sh: tileSize };
    }
    if (typeof entry === 'number') {
      return {
        sx: (entry % cols) * tileSize,
        sy: Math.floor(entry / cols) * tileSize,
        sw: tileSize,
        sh: tileSize,
      };
    }
    if (typeof entry === 'object') {
      if (entry.col != null && entry.row != null) {
        const sz = entry.size || tileSize;
        return { sx: entry.col * sz, sy: entry.row * sz, sw: sz, sh: sz };
      }
      if (entry.x != null && entry.y != null) {
        return {
          sx: entry.x,
          sy: entry.y,
          sw: entry.w || entry.width || tileSize,
          sh: entry.h || entry.height || tileSize,
        };
      }
    }
  }
  return null;
}

function gatheringAtlasCandidates(cat, iconHint) {
  const profFallback =
    cat === 'herb' ? 'prof_herbalism'
      : cat === 'mine' ? 'prof_mining'
      : cat === 'fish' ? 'prof_fishing'
      : null;
  return [
    iconHint || null,
    `gather_${cat}`,
    `cat_${cat}`,
    `poi_${cat}`,
    cat,
    profFallback,
  ];
}

function poiAtlasCandidates(cat, sub, iconHint) {
  const catInfo = POI_CAT_BY_ID.get(cat);
  const slug = normalizeSubSlug(sub);
  const underscore = slug.replace(/-/g, '_');
  const compact = slug.replace(/-/g, '');
  const list = [];
  if (iconHint) list.push(iconHint);
  if (cat === 'class-trainer' && slug) {
    list.push(`class_${slug}`, `class_${underscore}`, `class_${compact}`);
  } else if (cat === 'prof-trainer' && slug) {
    list.push(`prof_${slug}`, `prof_${underscore}`, `prof_${compact}`);
  }
  if (catInfo?.atlasKey) list.push(catInfo.atlasKey);
  list.push(`poi_${cat}`, `poi_${cat.replace(/-/g, '_')}`);
  if (cat === 'auctioneer') list.push('poi_banker');
  return list;
}

function drawCategoryGlyph(ctx, cat, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, r * 0.19);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (cat === 'herb') {
    // Stylized botanical leaf
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, r * 0.42);
    ctx.quadraticCurveTo(-r * 0.46, -r * 0.32, r * 0.44, -r * 0.44);
    ctx.quadraticCurveTo(r * 0.36, r * 0.38, -r * 0.42, r * 0.42);
    ctx.fill();
    ctx.strokeStyle = '#092313';
    ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, r * 0.34);
    ctx.lineTo(r * 0.24, -r * 0.24);
    ctx.stroke();
  } else if (cat === 'mine') {
    // Ore crystal / pickaxe diamond facet
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.52);
    ctx.lineTo(r * 0.48, -r * 0.08);
    ctx.lineTo(r * 0.30, r * 0.46);
    ctx.lineTo(-r * 0.32, r * 0.46);
    ctx.lineTo(-r * 0.48, -r * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4a2f06';
    ctx.lineWidth = Math.max(0.9, r * 0.12);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.50);
    ctx.lineTo(0, r * 0.44);
    ctx.moveTo(-r * 0.44, -r * 0.06);
    ctx.lineTo(r * 0.44, -r * 0.08);
    ctx.stroke();
  } else if (cat === 'fish') {
    // Crisp fish silhouette
    ctx.beginPath();
    ctx.ellipse(-r * 0.08, 0, r * 0.38, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r * 0.22, 0);
    ctx.lineTo(r * 0.50, -r * 0.26);
    ctx.lineTo(r * 0.50, r * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#072233';
    ctx.beginPath();
    ctx.arc(-r * 0.24, -r * 0.04, Math.max(0.9, r * 0.08), 0, Math.PI * 2);
    ctx.fill();
  } else if (cat === 'treasure') {
    // Treasure chest box with golden clasp
    ctx.beginPath();
    ctx.roundRect(-r * 0.42, -r * 0.32, r * 0.84, r * 0.64, r * 0.14);
    ctx.fill();
    ctx.strokeStyle = '#240b30';
    ctx.lineWidth = Math.max(1, r * 0.13);
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.04);
    ctx.lineTo(r * 0.42, -r * 0.04);
    ctx.stroke();
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(-r * 0.10, -r * 0.14, r * 0.20, r * 0.24);
  } else {
    // Gas cloud swirl
    ctx.beginPath();
    ctx.arc(-r * 0.20, r * 0.08, r * 0.24, 0, Math.PI * 2);
    ctx.arc(r * 0.16, r * 0.10, r * 0.22, 0, Math.PI * 2);
    ctx.arc(0, -r * 0.14, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPoiGlyph(ctx, cat, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, r * 0.18);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (cat === 'quest') {
    // Bold WoW exclamation mark
    ctx.beginPath();
    ctx.roundRect(-r * 0.15, -r * 0.56, r * 0.30, r * 0.72, r * 0.12);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, r * 0.40, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (cat === 'flightmaster') {
    // Wing / gryphon chevron
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, r * 0.26);
    ctx.quadraticCurveTo(-r * 0.20, -r * 0.45, r * 0.48, -r * 0.42);
    ctx.quadraticCurveTo(r * 0.18, r * 0.06, -r * 0.05, r * 0.42);
    ctx.closePath();
    ctx.fill();
  } else if (cat === 'innkeeper') {
    // Hearth / house roof
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.52);
    ctx.lineTo(r * 0.50, -r * 0.02);
    ctx.lineTo(r * 0.32, -r * 0.02);
    ctx.lineTo(r * 0.32, r * 0.46);
    ctx.lineTo(-r * 0.32, r * 0.46);
    ctx.lineTo(-r * 0.32, -r * 0.02);
    ctx.lineTo(-r * 0.50, -r * 0.02);
    ctx.closePath();
    ctx.fill();
  } else if (cat === 'banker' || cat === 'auctioneer') {
    // Coin medallion / vault bar
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#382507';
    ctx.fillRect(-r * 0.11, -r * 0.28, r * 0.22, r * 0.56);
  } else if (cat === 'repair' || cat === 'forge') {
    // Anvil
    ctx.beginPath();
    ctx.moveTo(-r * 0.50, -r * 0.22);
    ctx.lineTo(r * 0.48, -r * 0.22);
    ctx.lineTo(r * 0.28, r * 0.10);
    ctx.lineTo(r * 0.38, r * 0.42);
    ctx.lineTo(-r * 0.38, r * 0.42);
    ctx.lineTo(-r * 0.24, r * 0.08);
    ctx.closePath();
    ctx.fill();
  } else if (cat === 'mailbox') {
    // Envelope
    ctx.beginPath();
    ctx.roundRect(-r * 0.46, -r * 0.30, r * 0.92, r * 0.60, r * 0.10);
    ctx.fill();
    ctx.strokeStyle = '#10273b';
    ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.24);
    ctx.lineTo(0, r * 0.08);
    ctx.lineTo(r * 0.42, -r * 0.24);
    ctx.stroke();
  } else if (cat === 'rare') {
    // Silver dragon 5-point star
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI / 5) * i - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 0.54 : r * 0.24;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (cat === 'spirit-healer') {
    // Halo + wings
    ctx.beginPath();
    ctx.arc(0, -r * 0.28, r * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, r * 0.10);
    ctx.quadraticCurveTo(0, -r * 0.10, r * 0.48, r * 0.10);
    ctx.lineTo(0, r * 0.46);
    ctx.closePath();
    ctx.fill();
  } else if (cat === 'book') {
    // Open tome
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.34);
    ctx.lineTo(-r * 0.46, -r * 0.42);
    ctx.lineTo(-r * 0.46, r * 0.34);
    ctx.lineTo(0, r * 0.44);
    ctx.lineTo(r * 0.46, r * 0.34);
    ctx.lineTo(r * 0.46, -r * 0.42);
    ctx.closePath();
    ctx.fill();
  } else if (cat === 'item-drop') {
    // Loot gem / diamond
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.52);
    ctx.lineTo(r * 0.46, 0);
    ctx.lineTo(0, r * 0.52);
    ctx.lineTo(-r * 0.46, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    // Crisp emblem diamond (vendor, stablemaster, trainers)
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(8, 14, 18, 0.55)';
    ctx.lineWidth = Math.max(0.9, r * 0.13);
    ctx.stroke();
  }
  ctx.restore();
}

function createMedallionSprite({
  bg,
  color,
  baseRadius,
  rare = false,
  highlighted = false,
  dpr = 1,
  atlasTile = null,
  atlasImg = null,
  fallbackDraw = null,
}) {
  const pad = highlighted ? 6.5 : rare ? 5 : 3;
  const logicalSize = (baseRadius + pad) * 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(logicalSize * dpr);
  canvas.height = Math.ceil(logicalSize * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const cx = logicalSize / 2;
  const cy = logicalSize / 2;

  // Soft outer glow for rare or highlighted pins
  if (rare || highlighted) {
    const grad = ctx.createRadialGradient(cx, cy, baseRadius * 0.48, cx, cy, baseRadius + pad);
    grad.addColorStop(0, highlighted ? 'rgba(255, 224, 130, 0.78)' : 'rgba(255, 209, 102, 0.55)');
    grad.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius + pad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drop shadow
  ctx.fillStyle = 'rgba(4, 10, 14, 0.66)';
  ctx.beginPath();
  ctx.arc(cx, cy + 1.2, baseRadius + 0.6, 0, Math.PI * 2);
  ctx.fill();

  // Dark medallion backing
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, baseRadius, 0, Math.PI * 2);
  ctx.fill();

  // Authentic WoW atlas icon clipped cleanly inside the circular medallion, or vector fallback
  if (atlasTile && atlasImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1, baseRadius - 1.0), 0, Math.PI * 2);
    ctx.clip();
    const drawR = (baseRadius - 0.7) * 1.14;
    ctx.drawImage(
      atlasImg,
      atlasTile.sx,
      atlasTile.sy,
      atlasTile.sw,
      atlasTile.sh,
      cx - drawR,
      cy - drawR,
      drawR * 2,
      drawR * 2,
    );
    ctx.restore();
  } else if (fallbackDraw) {
    ctx.save();
    ctx.translate(cx, cy);
    fallbackDraw(ctx, baseRadius * 0.84);
    ctx.restore();
  }

  // Crisp profession / POI metallic rim
  ctx.strokeStyle = highlighted ? '#fff0b8' : rare ? '#ffd86b' : color;
  ctx.lineWidth = highlighted ? 2.15 : rare ? 1.85 : 1.45;
  ctx.beginPath();
  ctx.arc(cx, cy, baseRadius - 0.5, 0, Math.PI * 2);
  ctx.stroke();

  return { canvas, logicalSize, radius: baseRadius };
}

function createIconSprite(cat, { rare = false, highlighted = false, dpr = 1, iconHint = null }) {
  const meta = GATHERING_CAT_BY_ID.get(cat) || GATHERING_CATEGORIES[0];
  const atlasTile = resolveAtlasTile(iconAtlasCache, iconAtlasImage, gatheringAtlasCandidates(cat, iconHint));
  const baseRadius = atlasTile
    ? (highlighted ? 11.5 : rare ? 10 : 8.2)
    : (highlighted ? 10.5 : rare ? 9.5 : 7.5);
  return createMedallionSprite({
    bg: meta.bg,
    color: meta.color,
    baseRadius,
    rare,
    highlighted,
    dpr,
    atlasTile,
    atlasImg: iconAtlasImage,
    fallbackDraw: (ctx, r) => drawCategoryGlyph(ctx, cat, r, highlighted ? '#fff6d1' : meta.color),
  });
}

function createPoiSprite(cat, { sub = '', iconHint = null, highlighted = false, dpr = 1 }) {
  const meta = POI_CAT_BY_ID.get(cat) || { color: '#ffd43b', bg: '#262012', atlasKey: `poi_${cat}` };
  const isRare = cat === 'rare';
  const atlasTile = resolveAtlasTile(iconAtlasCache, iconAtlasImage, poiAtlasCandidates(cat, sub, iconHint));
  const baseRadius = highlighted ? 12 : (isRare || cat === 'flightmaster' ? 10 : 9);
  return createMedallionSprite({
    bg: meta.bg,
    color: meta.color,
    baseRadius,
    rare: isRare,
    highlighted,
    dpr,
    atlasTile,
    atlasImg: iconAtlasImage,
    fallbackDraw: (ctx, r) => drawPoiGlyph(ctx, cat, r, highlighted ? '#fff6d1' : meta.color),
  });
}

function createItemDropSprite({ quality = null, iconHint = null, highlighted = false, dpr = 1 }) {
  const color = ITEM_QUALITY_COLORS[quality] || '#ffd452';
  const atlasTile = resolveAtlasTile(iconAtlasCache, iconAtlasImage, [iconHint || null, 'poi_item']);
  const baseRadius = highlighted ? 12.5 : 10.2;
  return createMedallionSprite({
    bg: '#1c1528',
    color,
    baseRadius,
    rare: true,
    highlighted,
    dpr,
    atlasTile,
    atlasImg: iconAtlasImage,
    fallbackDraw: (ctx, r) => drawPoiGlyph(ctx, 'item-drop', r, highlighted ? '#fff6d1' : color),
  });
}

// ── Coordinate Calibration: Parchment & Satellite Minimap ─────────────────────

/**
 * Resolves the world-chart rect for a zone or standalone region so [0..1, 0..1]
 * Blizzard uiMap coordinates project accurately onto both the 3D globe and flat maps,
 * in both painted parchment and Retail CASC satellite minimap basemaps.
 */
export function resolvePlaceRect(catalog, placeId, { basemap = 'artwork', edition = null, expansion = null } = {}) {
  const zone = catalog?.zoneById?.get(placeId);
  if (zone) {
    const region = catalog?.regionById?.get(zone.region);
    if (!region) return null;
    if (region.standaloneChart || region.id === placeId) {
      return region.standaloneChart ? flatMapExtent(region) : regionChart(region);
    }
    if (zone.kind === 'capital') {
      return localZoneChart(region, zone);
    }
    if (basemap === 'minimap') {
      // Keep special handlers for Isle of Dorn, Siren Isle, and Zaralek Cavern
      if (
        (region.surface && (zone.id === 'isle-of-dorn' || zone.zone === 'isle-of-dorn' || zone.id === 'siren-isle')) ||
        zone.id === 'zaralek-cavern' ||
        isZaralekSurface(region, zone)
      ) {
        return localZoneChart(region, zone);
      }

      const expId = typeof expansion === 'string' ? expansion : expansion?.id;
      const isPreCata =
        edition === 'forever' ||
        edition === 'classic' ||
        expId === 'burning-crusade' ||
        expId === 'wrath';
      const affine = PRE_CATA_TO_MINIMAP[zone.region];

      if (isPreCata && affine && zone.bounds) {
        const [l, t, r, b] = zone.bounds;
        const transformedBounds = [
          affine.ax * l + affine.bx,
          affine.ay * t + affine.by,
          affine.ax * r + affine.bx,
          affine.ay * b + affine.by,
        ];
        return chartRect(regionChart(region), transformedBounds);
      }

      // On Retail (or other regions) in minimap mode, prefer raw zone.bounds over parchment artBounds
      if (zone.bounds) {
        return chartRect(regionChart(region), zone.bounds);
      }
    }
    return localZoneChart(region, zone);
  }
  const region = catalog?.regionById?.get(placeId);
  if (region) {
    return region.standaloneChart ? flatMapExtent(region) : regionChart(region);
  }
  return null;
}

// ── 60 FPS Canvas 2D Renderer ─────────────────────────────────────────────────

/**
 * Creates a self-contained 60 FPS Canvas 2D renderer for gathering nodes,
 * tailored farming routes, World POIs, item drops, pinned searches, & zone pills.
 */
export function createGatheringCanvasRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const spriteCache = new Map();
  let lastDpr = 0;
  let lastAtlasVersion = -1;
  let lastHits = []; // Hit targets from most recent frame for instant hover & click

  function ensureSpriteCacheFresh(dpr) {
    if (dpr !== lastDpr || iconAtlasVersion !== lastAtlasVersion) {
      spriteCache.clear();
      lastDpr = dpr;
      lastAtlasVersion = iconAtlasVersion;
    }
  }

  function getSprite(cat, rare, highlighted, dpr, iconHint = null) {
    ensureSpriteCacheFresh(dpr);
    const key = `g:${cat}:${iconHint || ''}:${rare ? 1 : 0}:${highlighted ? 1 : 0}`;
    let s = spriteCache.get(key);
    if (!s) {
      s = createIconSprite(cat, { rare, highlighted, dpr, iconHint });
      spriteCache.set(key, s);
    }
    return s;
  }

  function getPoiSprite(cat, sub, iconHint, highlighted, dpr) {
    ensureSpriteCacheFresh(dpr);
    const key = `p:${cat}:${normalizeSubSlug(sub)}:${iconHint || ''}:${highlighted ? 1 : 0}`;
    let s = spriteCache.get(key);
    if (!s) {
      s = createPoiSprite(cat, { sub, iconHint, highlighted, dpr });
      spriteCache.set(key, s);
    }
    return s;
  }

  function getItemDropSprite(quality, iconHint, highlighted, dpr) {
    ensureSpriteCacheFresh(dpr);
    const key = `i:${quality ?? ''}:${iconHint || ''}:${highlighted ? 1 : 0}`;
    let s = spriteCache.get(key);
    if (!s) {
      s = createItemDropSprite({ quality, iconHint, highlighted, dpr });
      spriteCache.set(key, s);
    }
    return s;
  }

  function clear() {
    lastHits = [];
    if (canvas.width && canvas.height) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function drawPinnedSearchBeacon(pinned, mapCatalog, rectOpts, project, width, height, hoveredHitKey, selectedNodeKey) {
    const rawX = pinned?.x ?? pinned?.ux;
    const rawY = pinned?.y ?? pinned?.uy;
    if (!pinned?.zoneId || rawX == null || rawY == null) return 0;
    const rect = resolvePlaceRect(mapCatalog, pinned.zoneId, rectOpts);
    if (!rect) return 0;
    const uv = normalizeUnitCoord(rawX, rawY);
    if (!uv) return 0;
    const [ux, uy] = uv;
    const [sx, sy, depth] = project(...chartPoint(rect, ux, uy));
    if (depth <= 0.12 || sx < -30 || sx > width + 30 || sy < -30 || sy > height + 30) return 0;

    const pinKey = pinned.key || `pinned:${pinned.zoneId}:${pinned.label || ''}:${Math.round(ux * 1000)}:${Math.round(uy * 1000)}`;
    const isHot = pinKey === hoveredHitKey || pinKey === selectedNodeKey;
    const zoneObj = mapCatalog?.zoneById?.get(pinned.zoneId) || mapCatalog?.regionById?.get(pinned.zoneId);

    ctx.save();
    // Outer beacon aura
    const grad = ctx.createRadialGradient(sx, sy, 4, sx, sy, 22);
    grad.addColorStop(0, 'rgba(255, 222, 118, 0.80)');
    grad.addColorStop(0.55, 'rgba(245, 195, 78, 0.30)');
    grad.addColorStop(1, 'rgba(245, 195, 78, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, 22, 0, Math.PI * 2);
    ctx.fill();

    // Crisp beacon ring
    ctx.strokeStyle = isHot ? '#fff8da' : '#ffd86b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 13.5, 0, Math.PI * 2);
    ctx.stroke();

    // Inner glowing disc
    ctx.fillStyle = '#1b1407';
    ctx.beginPath();
    ctx.arc(sx, sy, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe58f';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Star core
    ctx.translate(sx, sy);
    drawPoiGlyph(ctx, 'rare', 9.5, '#ffe796');
    ctx.restore();

    // Floating label pill above pin
    if (pinned.label) {
      ctx.save();
      ctx.font = '600 11.5px "DM Sans", system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      const title = pinned.sub ? `${pinned.label} · ${pinned.sub}` : pinned.label;
      const tw = ctx.measureText(title).width;
      const pw = Math.round(tw + 16);
      const ph = 22;
      const px = Math.min(Math.max(sx - pw / 2, 8), width - pw - 8);
      const py = Math.max(8, sy - 34);

      ctx.fillStyle = 'rgba(13, 18, 22, 0.94)';
      ctx.strokeStyle = '#ffd86b';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 11);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff3cf';
      ctx.fillText(title, px + 8, py + ph / 2 + 0.5);
      ctx.restore();
    }

    lastHits.push({
      kind: 'pinned',
      key: pinKey,
      pinned,
      label: pinned.label || 'Pinned Location',
      sub: pinned.sub || '',
      zoneId: pinned.zoneId,
      zoneName: zoneObj?.name || pinned.zoneId,
      ux,
      uy,
      x: sx,
      y: sy,
      rx: 15,
      ry: 15,
    });
    return 1;
  }

  function drawActiveQuestOverlay(quest, questId, mapCatalog, rectOpts, project, width, height, hoveredHitKey, selectedNodeKey) {
    if (!quest) return 0;
    let drawn = 0;
    const shardId = shardForState(rectOpts.edition, rectOpts.expansion).id;
    const mapIdForZone = zoneId => gatheringMapId(shardId, zoneId);

    const projectQuestPt = (zoneId, x1000, y1000) => {
      if (!zoneId || x1000 == null || y1000 == null) return null;
      const rect = resolvePlaceRect(mapCatalog, zoneId, rectOpts);
      if (!rect) return null;
      const ux = x1000 / 1000;
      const uy = y1000 / 1000;
      const [sx, sy, depth] = project(...chartPoint(rect, ux, uy));
      if (depth <= 0.1 || sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) return null;
      const zoneObj = mapCatalog?.zoneById?.get(zoneId) || mapCatalog?.regionById?.get(zoneId);
      return { sx, sy, ux, uy, zoneId, zoneName: zoneObj?.name || zoneId };
    };

    const startPt = Array.isArray(quest.s) && quest.s.length >= 4
      ? projectQuestPt(quest.s[1], quest.s[2], quest.s[3])
      : null;
    const sameEnd = questSharesEndpoint(quest);
    const endRaw = sameEnd ? quest.s : quest.e;
    const endPt = sameEnd
      ? startPt
      : (Array.isArray(endRaw) && endRaw.length >= 4 ? projectQuestPt(endRaw[1], endRaw[2], endRaw[3]) : null);

    const objPalette = {
      kill: { color: '#ff5d6c', fill: 'rgba(255, 76, 96, 0.22)', stroke: 'rgba(255, 93, 108, 0.85)', bg: '#320b12', badge: '⚔' },
      item: { color: '#c87dff', fill: 'rgba(196, 118, 255, 0.22)', stroke: 'rgba(200, 125, 255, 0.85)', bg: '#260d36', badge: '◆' },
      obj: { color: '#5be6a0', fill: 'rgba(91, 230, 160, 0.22)', stroke: 'rgba(91, 230, 160, 0.85)', bg: '#0c2d1f', badge: '✦' },
      area: { color: '#5fd4ff', fill: 'rgba(95, 212, 255, 0.22)', stroke: 'rgba(95, 212, 255, 0.85)', bg: '#0b2533', badge: '◎' },
    };

    const drawMarkerLabel = (point, text, radius, border) => {
      ctx.font = '600 11px "DM Sans", system-ui, sans-serif';
      const labelWidth = Math.round(ctx.measureText(text).width + 14);
      const left = Math.min(Math.max(point.sx - labelWidth / 2, 8), width - labelWidth - 8);
      const top = Math.max(8, point.sy - radius - 24);
      ctx.fillStyle = 'rgba(14, 11, 22, 0.94)';
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(left, top, labelWidth, 20, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff3cf';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, left + 7, top + 10.5);
    };

    // Project all objective spawn points & compute per-objective centroids for flow arrows
    const objClusters = [];
    const objPins = [];
    if (Array.isArray(quest.o)) {
      quest.o.forEach((obj, objIdx) => {
        if (!Array.isArray(obj?.p) || obj.p.length < 2) return;
        const zoneId = obj.z || quest.z;
        const pts = [];
        for (let i = 0; i + 1 < obj.p.length; i += 2) {
          const pt = projectQuestPt(zoneId, obj.p[i], obj.p[i + 1]);
          if (pt) {
            pts.push({ ...pt, rawX: obj.p[i], rawY: obj.p[i + 1] });
          }
        }
        if (!pts.length) return;
        let cx = 0;
        let cy = 0;
        for (const p of pts) { cx += p.sx; cy += p.sy; }
        cx /= pts.length;
        cy /= pts.length;
        let spread = 16;
        for (const p of pts) {
          const d = Math.hypot(p.sx - cx, p.sy - cy);
          if (d + 16 > spread) spread = Math.min(84, d + 16);
        }
        const style = objPalette[obj.k] || objPalette.kill;
        objClusters.push({ obj, objIdx, pts, cx, cy, spread, style });
        for (let pi = 0; pi < pts.length; pi++) {
          objPins.push({ obj, objIdx, ptIdx: pi, pt: pts[pi], style });
        }
      });
    }

    // 1. Draw subtle objective spawn region halos
    ctx.save();
    for (const cl of objClusters) {
      for (const p of cl.pts) {
        const rad = cl.obj.k === 'area' ? 24 : 17;
        const grad = ctx.createRadialGradient(p.sx, p.sy, 2, p.sx, p.sy, rad);
        grad.addColorStop(0, cl.style.fill);
        grad.addColorStop(0.65, cl.style.fill.replace('0.22', '0.11'));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      if (cl.pts.length >= 2) {
        ctx.strokeStyle = cl.style.stroke.replace('0.85', '0.45');
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(cl.cx, cl.cy, cl.spread, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();

    // 2. Draw golden dashed Quest Flow path (! -> Objective Centroids -> ?)
    const flowPts = [];
    if (startPt) flowPts.push({ sx: startPt.sx, sy: startPt.sy });
    for (const cl of objClusters) flowPts.push({ sx: cl.cx, sy: cl.cy });
    if (endPt && !sameEnd) flowPts.push({ sx: endPt.sx, sy: endPt.sy });
    else if (endPt && sameEnd && objClusters.length) flowPts.push({ sx: endPt.sx, sy: endPt.sy });

    if (flowPts.length >= 2) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(flowPts[0].sx, flowPts[0].sy);
      for (let i = 1; i < flowPts.length; i++) {
        ctx.lineTo(flowPts[i].sx, flowPts[i].sy);
      }
      ctx.strokeStyle = 'rgba(8, 12, 18, 0.8)';
      ctx.lineWidth = 4.2;
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < flowPts.length - 1; i++) {
        const a = flowPts[i];
        const b = flowPts[i + 1];
        const segLen = Math.hypot(b.sx - a.sx, b.sy - a.sy);
        if (segLen > 34) {
          const mx = (a.sx + b.sx) / 2;
          const my = (a.sy + b.sy) / 2;
          const ang = Math.atan2(b.sy - a.sy, b.sx - a.sx);
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(5.5, 0);
          ctx.lineTo(-4, -3.5);
          ctx.lineTo(-4, 3.5);
          ctx.closePath();
          ctx.strokeStyle = 'rgba(8, 12, 18, 0.85)';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#ffd84d';
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // 3. Draw Objective Pins (crimson kill targets, violet loot drops, emerald objects, cyan areas)
    for (const item of objPins) {
      const { obj, objIdx, ptIdx, pt, style } = item;
      const key = `qobj:${questId}:${objIdx}:${ptIdx}`;
      const isHot = key === hoveredHitKey || key === selectedNodeKey;
      const rad = isHot ? 9.8 : 7.8;

      ctx.save();
      ctx.fillStyle = 'rgba(4, 8, 14, 0.72)';
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy + 1.2, rad + 0.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = style.bg;
      ctx.strokeStyle = isHot ? '#fff3cf' : style.color;
      ctx.lineWidth = isHot ? 2.2 : 1.7;
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isHot ? '#fff6d8' : style.color;
      ctx.font = `700 ${isHot ? 10 : 9}px "DM Sans", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(style.badge, pt.sx, pt.sy + 0.5);
      if (obj.k === 'item' && obj.src && (obj.p.length === 2 || isHot)) {
        drawMarkerLabel(pt, obj.src, rad, style.color);
      }
      ctx.restore();

      lastHits.push({
        kind: 'quest-objective',
        key,
        questId,
        quest,
        objective: obj,
        zoneId: pt.zoneId,
        zoneName: pt.zoneName,
        mapId: questPointMapId(quest, pt.zoneId, null, mapIdForZone),
        ux: pt.ux,
        uy: pt.uy,
        x: pt.sx,
        y: pt.sy,
        rx: rad + 5,
        ry: rad + 5,
      });
      drawn++;
    }

    // 4. Draw Quest Starter (!) & Turn-In (?) Medallions
    const drawQuestMarker = (pt, rawNpc, role, symbol, labelText) => {
      if (!pt) return;
      const key = `qnpc:${questId}:${role}`;
      const isHot = key === hoveredHitKey || key === selectedNodeKey;
      const rad = isHot ? 13 : 11.2;

      ctx.save();
      const grad = ctx.createRadialGradient(pt.sx, pt.sy, 4, pt.sx, pt.sy, rad + 10);
      grad.addColorStop(0, 'rgba(255, 216, 77, 0.78)');
      grad.addColorStop(1, 'rgba(255, 216, 77, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, rad + 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#241905';
      ctx.strokeStyle = isHot ? '#fff8da' : '#ffd84d';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffe56b';
      ctx.font = `900 ${symbol.length > 1 ? 11.5 : 14}px "Cinzel", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(symbol, pt.sx, pt.sy + 0.8);

      drawMarkerLabel(pt, labelText, rad, 'rgba(255, 216, 77, 0.82)');
      ctx.restore();

      lastHits.push({
        kind: 'quest-npc',
        key,
        role,
        questId,
        quest,
        npcName: rawNpc[0],
        m3d: rawNpc[4] || null,
        npcId: rawNpc[5] ?? null,
        zoneId: pt.zoneId,
        zoneName: pt.zoneName,
        mapId: questPointMapId(quest, pt.zoneId, null, mapIdForZone),
        ux: pt.ux,
        uy: pt.uy,
        x: pt.sx,
        y: pt.sy,
        rx: rad + 5,
        ry: rad + 5,
      });
      drawn++;
    };

    if (startPt && sameEnd) {
      drawQuestMarker(startPt, quest.s, 'both', '!?', `${quest.n} · ${quest.s[0]}`);
    } else {
      if (startPt) drawQuestMarker(startPt, quest.s, 'start', '!', `! ${quest.s[0]}`);
      if (endPt) drawQuestMarker(endPt, endRaw, 'end', '?', `? ${endRaw[0]}`);
    }

    return drawn;
  }

  function render({
    state,
    project,
    width,
    height,
    scale,
    world,
    plane,
    region,
    basemap = 'artwork',
    selectedNodeKey = null,
    hoveredHitKey = null,
  }) {
    const gs = state.gathering;
    if (
      !isGatheringActive(gs) ||
      state.worlds ||
      state.cinematic ||
      state.flightSim ||
      state.audioTour?.tour ||
      state.layoutEditing
    ) {
      clear();
      return { visibleCount: 0, mode: 'off' };
    }

    const shardInfo = shardForState(state.edition, state.expansion);
    const catalog = getCachedCatalog();
    const shard = getCachedShard(shardInfo.id);
    const poiShard = getCachedPoiShard(shardInfo.id);
    const normPoiShard = getNormalizedPoiShard(poiShard);
    const questShard = getCachedQuestShard(shardInfo.id);
    const activeQuest = gs.activeQuestId != null && questShard ? getQuestById(questShard, gs.activeQuestId) : null;

    const showGatheringNodes = hasActiveGatheringNodes(gs) && Boolean(catalog && shard);
    const showPois = hasActivePoiCategories(gs) && Boolean(normPoiShard);
    const activeItemDrops = gs.activeItemId != null && poiShard ? resolveActiveItemDrops(poiShard, gs.activeItemId) : null;
    const hasPinned = Boolean(gs.pinnedSearch?.zoneId && (gs.pinnedSearch.x ?? gs.pinnedSearch.ux) != null && (gs.pinnedSearch.y ?? gs.pinnedSearch.uy) != null);

    if (!showGatheringNodes && !showPois && !activeItemDrops && !hasPinned && !activeQuest) {
      clear();
      return { visibleCount: 0, mode: 'loading' };
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(width * dpr));
    const ch = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    lastHits = [];

    const mapCatalog = state.catalog;
    const rectOpts = { basemap, edition: state.edition, expansion: state.expansion };
    const isStandalone = Boolean(region && (region.world === 'skywall' || region.standaloneChart || region.projection === 'plane'));
    const focusedZoneId =
      state.city ||
      state.zone ||
      (region && (shard?.zones?.[region.id] || normPoiShard?.zones?.[region.id]) ? region.id : null);

    // Group active item drops by zoneId for fast lookup
    const itemDropsByZone = new Map();
    if (activeItemDrops?.drops?.length) {
      for (const drop of activeItemDrops.drops) {
        let arr = itemDropsByZone.get(drop.zoneId);
        if (!arr) {
          arr = [];
          itemDropsByZone.set(drop.zoneId, arr);
        }
        arr.push(drop);
      }
    }

    // Collect eligible places visible in the current world + expansion
    const activePlaces = [];
    const seenPlaceIds = new Set();
    const considerPlace = pid => {
      if (!pid || seenPlaceIds.has(pid)) return;
      const zoneObj = mapCatalog.zoneById.get(pid);
      const regObj = zoneObj ? mapCatalog.regionById.get(zoneObj.region) : mapCatalog.regionById.get(pid);
      if (!regObj) return;
      if (region && regObj.id !== region.id && regObj.surfaceParent !== region.id && regObj.mapParent !== region.id) {
        if (plane || (regObj.world || 'azeroth') !== world) return;
      }
      if ((regObj.world || 'azeroth') !== world) return;
      if (state.edition === 'retail' && !availableAtExpansion(state.expansion, regObj.id)) return;
      seenPlaceIds.add(pid);
      activePlaces.push({ id: pid, name: (zoneObj || regObj).name, obj: zoneObj || regObj });
    };

    if (focusedZoneId) {
      const hasAnyData =
        Boolean(shard?.zones?.[focusedZoneId]) ||
        Boolean(normPoiShard?.zones?.[focusedZoneId]) ||
        itemDropsByZone.has(focusedZoneId) ||
        gs.pinnedSearch?.zoneId === focusedZoneId;
      if (hasAnyData) {
        const zoneObj = mapCatalog.zoneById.get(focusedZoneId) || mapCatalog.regionById.get(focusedZoneId);
        if (zoneObj) {
          seenPlaceIds.add(focusedZoneId);
          activePlaces.push({ id: focusedZoneId, name: zoneObj.name, obj: zoneObj });
        }
      }
    } else {
      if (showGatheringNodes && shard?.zones) {
        for (const pid of Object.keys(shard.zones)) considerPlace(pid);
      }
      if (showPois && normPoiShard?.zones) {
        for (const pid of Object.keys(normPoiShard.zones)) considerPlace(pid);
      }
      if (itemDropsByZone.size) {
        for (const pid of itemDropsByZone.keys()) considerPlace(pid);
      }
      if (hasPinned) {
        considerPlace(gs.pinnedSearch.zoneId);
      }
    }

    const showIndividualNodes = Boolean(focusedZoneId) || scale >= 2.25 || (isStandalone && activePlaces.length <= 2);

    // ── MODE 1: Continent / World Overview -> Clean Zone Summary Pills ───────
    if (!showIndividualNodes) {
      let visibleCount = 0;
      const pills = [];
      for (const place of activePlaces) {
        const rect = resolvePlaceRect(mapCatalog, place.id, rectOpts);
        if (!rect) continue;
        const [sx, sy, depth] = project(...chartPoint(rect, 0.5, 0.5));
        if (depth <= 0.14 || sx < -40 || sx > width + 40 || sy < -30 || sy > height + 30) continue;

        let gatherCount = 0;
        let poiCount = 0;
        let itemDropCount = 0;
        let hasRare = false;
        const presentCats = new Set();
        const presentPoiCats = new Set();
        const dotColors = [];
        const dotColorSeen = new Set();
        const addDotColor = c => {
          if (c && !dotColorSeen.has(c) && dotColors.length < 4) {
            dotColorSeen.add(c);
            dotColors.push(c);
          }
        };

        if (showGatheringNodes) {
          const zData = shard.zones[place.id];
          if (zData?.nodes?.length) {
            const arr = zData.nodes;
            for (let i = 0; i < arr.length; i += 3) {
              const nid = arr[i];
              const meta = catalog.nodes[nid];
              if (!matchesNodeFilter(nid, meta, gs)) continue;
              gatherCount++;
              presentCats.add(meta.cat);
              addDotColor(GATHERING_CAT_BY_ID.get(meta.cat)?.color);
              if (meta.rare) hasRare = true;
            }
          }
        }

        if (showPois) {
          const zPoi = normPoiShard.zones[place.id];
          if (zPoi?.pois?.length) {
            for (let i = 0; i < zPoi.pois.length; i++) {
              const poi = zPoi.pois[i];
              if (!matchesPoiFilter(poi, gs)) continue;
              poiCount++;
              presentPoiCats.add(poi.cat);
              addDotColor(POI_CAT_BY_ID.get(poi.cat)?.color);
              if (poi.cat === 'rare') hasRare = true;
            }
          }
        }

        if (itemDropsByZone.has(place.id)) {
          itemDropCount = itemDropsByZone.get(place.id).length;
          if (itemDropCount > 0) {
            addDotColor(ITEM_QUALITY_COLORS[activeItemDrops.item.quality] || '#ffd452');
          }
        }

        const total = gatherCount + poiCount + itemDropCount;
        if (total === 0) continue;
        visibleCount += total;
        pills.push({
          place,
          sx,
          sy,
          count: total,
          gatherCount,
          poiCount,
          itemDropCount,
          presentCats: [...presentCats],
          presentPoiCats: [...presentPoiCats],
          dotColors,
          hasRare,
        });
      }

      // Draw pills with simple screen-space collision avoidance (largest counts win)
      pills.sort((a, b) => b.count - a.count);
      const occupied = [];
      ctx.font = '600 11px "DM Sans", system-ui, sans-serif';
      ctx.textBaseline = 'middle';

      for (const pill of pills) {
        const countLabel = String(pill.count);
        const dotsWidth = pill.dotColors.length * 8 + (pill.dotColors.length ? 4 : 0);
        const textWidth = ctx.measureText(countLabel).width;
        const pw = Math.round(14 + dotsWidth + textWidth);
        const ph = 22;

        let overlaps = false;
        for (const box of occupied) {
          if (Math.abs(pill.sx - box.x) < (pw + box.w) * 0.48 && Math.abs(pill.sy - box.y) < 20) {
            overlaps = true;
            break;
          }
        }
        if (overlaps) continue;
        occupied.push({ x: pill.sx, y: pill.sy, w: pw });

        const key = `cluster:${pill.place.id}`;
        const isHot = hoveredHitKey === key;
        const x0 = pill.sx - pw / 2;
        const y0 = pill.sy - ph / 2;

        ctx.save();
        ctx.fillStyle = isHot ? 'rgba(30, 44, 48, 0.96)' : 'rgba(13, 21, 26, 0.90)';
        ctx.strokeStyle = isHot
          ? '#f5cf7a'
          : (gs.nodeId != null || gs.activeItemId != null)
            ? '#e6be6c'
            : 'rgba(196, 168, 108, 0.65)';
        ctx.lineWidth = isHot ? 1.5 : 1.1;
        ctx.beginPath();
        ctx.roundRect(x0, y0, pw, ph, 11);
        ctx.fill();
        ctx.stroke();

        let dx = x0 + 9;
        for (const dotColor of pill.dotColors) {
          ctx.fillStyle = dotColor || '#fff';
          ctx.beginPath();
          ctx.arc(dx, pill.sy, 3.1, 0, Math.PI * 2);
          ctx.fill();
          dx += 8;
        }

        ctx.fillStyle = isHot ? '#fff3cf' : '#f3ead4';
        ctx.fillText(countLabel, dx + 1, pill.sy + 0.5);
        ctx.restore();

        lastHits.push({
          kind: 'cluster',
          key,
          zoneId: pill.place.id,
          zoneName: pill.place.name,
          count: pill.count,
          gatherCount: pill.gatherCount,
          poiCount: pill.poiCount,
          itemDropCount: pill.itemDropCount,
          cats: pill.presentCats,
          poiCats: pill.presentPoiCats,
          x: pill.sx,
          y: pill.sy,
          rx: pw / 2 + 4,
          ry: ph / 2 + 4,
        });
      }

      if (activeQuest) {
        visibleCount += drawActiveQuestOverlay(
          activeQuest,
          gs.activeQuestId,
          mapCatalog,
          rectOpts,
          project,
          width,
          height,
          hoveredHitKey,
          selectedNodeKey,
        );
      }

      if (hasPinned) {
        visibleCount += drawPinnedSearchBeacon(
          gs.pinnedSearch,
          mapCatalog,
          rectOpts,
          project,
          width,
          height,
          hoveredHitKey,
          selectedNodeKey,
        );
      }

      return { visibleCount, mode: 'clusters' };
    }

    // ── MODE 2: Zone Zoom -> Gathering Nodes, Tailored Route, World POIs, Item Drops ──
    let visibleCount = 0;
    const drawList = [];
    const poiDrawList = [];
    const itemDropDrawList = [];

    // Resolve tailored farming route plan + era-aware Ground/Flying terrain geometry
    let routePlan = null;
    let routeGeom = null;
    let projectedLoop = [];
    let projectedPolyline = [];
    const routeNodeKeySet = new Set();
    const routeLoopKeySet = new Set();

    if (gs.showRoute && focusedZoneId && showGatheringNodes) {
      routePlan = resolveRoutePlan(shard, catalog, focusedZoneId, gs);
      if (routePlan.loop.length >= 2) {
        const focusRect = resolvePlaceRect(mapCatalog, focusedZoneId, rectOpts);
        if (focusRect) {
          routeGeom = resolveRouteGeometry(routePlan, state, focusedZoneId);
          const orderedLoop = routeGeom?.orderedStops?.length === routePlan.loop.length
            ? routeGeom.orderedStops
            : routePlan.loop;
          for (const n of routePlan.nodes) {
            routeNodeKeySet.add(`${focusedZoneId}:${n.nodeId}:${Math.round(n.x * 1000)}:${Math.round(n.y * 1000)}`);
          }
          for (let idx = 0; idx < orderedLoop.length; idx++) {
            const stop = orderedLoop[idx];
            const stopKey = `${focusedZoneId}:${stop.nodeId}:${Math.round(stop.x * 1000)}:${Math.round(stop.y * 1000)}`;
            routeLoopKeySet.add(stopKey);
            const [sx, sy, depth] = project(...chartPoint(focusRect, stop.x, stop.y));
            if (depth > 0.08) {
              projectedLoop.push({ ...stop, sx, sy, stopNumber: idx + 1, key: stopKey });
            }
          }
          const rawPoly = routeGeom?.polyline?.length >= 2 ? routeGeom.polyline : orderedLoop.map(s => [s.x, s.y]);
          for (let idx = 0; idx < rawPoly.length; idx++) {
            const [u, v] = rawPoly[idx];
            const [sx, sy, depth] = project(...chartPoint(focusRect, u, v));
            if (depth > 0.08) {
              projectedPolyline.push({ sx, sy });
            }
          }
        }
      }
    }

    const cellPx = scale >= 5 ? 9 : scale >= 3.5 ? 12 : 15;
    const cellSeen = new Set();
    const poiCellPx = scale >= 5 ? 8 : scale >= 3.5 ? 11 : 14;
    const poiCellSeen = new Set();
    let hasNonRouteVisibleInFocusedZone = false;

    for (const place of activePlaces) {
      const rect = resolvePlaceRect(mapCatalog, place.id, rectOpts);
      if (!rect) continue;

      // Fast frustum rejection for offscreen zones
      const [cx, cy, cDepth] = project(...chartPoint(rect, 0.5, 0.5));
      if (cDepth <= -0.15) continue;
      const margin = Math.max(width, height) * 0.9;
      if (cx < -margin || cx > width + margin || cy < -margin || cy > height + margin) continue;

      // 1) Gathering Nodes
      if (showGatheringNodes) {
        const zData = shard.zones[place.id];
        if (zData?.nodes?.length) {
          const arr = zData.nodes;
          for (let i = 0; i < arr.length; i += 3) {
            const nodeId = arr[i];
            const meta = catalog.nodes[nodeId];
            if (!matchesNodeFilter(nodeId, meta, gs)) continue;

            const ux = arr[i + 1] / 1000;
            const uy = arr[i + 2] / 1000;
            const [sx, sy, depth] = project(...chartPoint(rect, ux, uy));
            if (depth <= 0.12 || sx < -18 || sx > width + 18 || sy < -18 || sy > height + 18) continue;

            visibleCount++;
            const nodeKey = `${place.id}:${nodeId}:${arr[i + 1]}:${arr[i + 2]}`;
            const isInRouteSet = routeNodeKeySet.has(nodeKey);
            const isRouteStop = routeLoopKeySet.has(nodeKey);
            if (place.id === focusedZoneId && routePlan && routePlan.loop.length >= 2 && !isInRouteSet) {
              hasNonRouteVisibleInFocusedZone = true;
            }

            const isHighlighted =
              nodeKey === selectedNodeKey ||
              nodeKey === hoveredHitKey ||
              (gs.hoveredNodeId != null && Number(gs.hoveredNodeId) === Number(nodeId));

            const entry = {
              kind: 'node',
              key: nodeKey,
              nodeId,
              zoneId: place.id,
              zoneName: place.name,
              mapId: zData.mapId,
              ux,
              uy,
              x: sx,
              y: sy,
              meta,
              isHighlighted,
              isInRouteSet,
              isRouteStop,
              priority: (isHighlighted ? 5 : 0) + (isRouteStop ? 3 : 0) + (meta.rare ? 2 : 0) + (gs.nodeId != null ? 1 : 0),
            };

            // Keep highlighted, rare, & route-stop nodes unconditionally; screen-space declutter regular crowded spawns
            if (!isHighlighted && !meta.rare && !isRouteStop && gs.nodeId == null) {
              const gx = Math.floor(sx / cellPx);
              const gy = Math.floor(sy / cellPx);
              const cKey = `${meta.cat}:${gx}:${gy}`;
              if (cellSeen.has(cKey)) continue;
              cellSeen.add(cKey);
            }

            drawList.push(entry);
          }
        }
      }

      // 2) World POIs
      if (showPois) {
        const zPoi = normPoiShard.zones[place.id];
        if (zPoi?.pois?.length) {
          const fallbackMapId = zPoi.mapId ?? shard?.zones?.[place.id]?.mapId ?? null;
          for (let i = 0; i < zPoi.pois.length; i++) {
            const poi = zPoi.pois[i];
            if (!matchesPoiFilter(poi, gs)) continue;

            const [sx, sy, depth] = project(...chartPoint(rect, poi.ux, poi.uy));
            if (depth <= 0.12 || sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;

            visibleCount++;
            const poiKey = `poi:${place.id}:${poi.cat}:${poi.id ?? poi.name}:${Math.round(poi.ux * 1000)}:${Math.round(poi.uy * 1000)}`;
            const isHighlighted = poiKey === selectedNodeKey || poiKey === hoveredHitKey;
            const isKeyService =
              poi.cat === 'rare' ||
              poi.cat === 'flightmaster' ||
              poi.cat === 'innkeeper' ||
              poi.cat === 'banker' ||
              poi.cat === 'auctioneer';

            if (!isHighlighted && !isKeyService) {
              const gx = Math.floor(sx / poiCellPx);
              const gy = Math.floor(sy / poiCellPx);
              const cKey = `poi:${poi.cat}:${gx}:${gy}`;
              if (poiCellSeen.has(cKey)) continue;
              poiCellSeen.add(cKey);
            }

            poiDrawList.push({
              kind: 'poi',
              key: poiKey,
              poi,
              zoneId: place.id,
              zoneName: place.name,
              mapId: fallbackMapId,
              ux: poi.ux,
              uy: poi.uy,
              x: sx,
              y: sy,
              isHighlighted,
              priority: (isHighlighted ? 20 : 10) + (isKeyService ? 3 : 0),
            });
          }
        }
      }

      // 3) Active Item Drop Pins
      if (itemDropsByZone.has(place.id)) {
        const drops = itemDropsByZone.get(place.id);
        for (let i = 0; i < drops.length; i++) {
          const drop = drops[i];
          const [sx, sy, depth] = project(...chartPoint(rect, drop.ux, drop.uy));
          if (depth <= 0.12 || sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;

          visibleCount++;
          const dropKey = `item:${activeItemDrops.item.id}:${place.id}:${drop.mobName}:${Math.round(drop.ux * 1000)}:${Math.round(drop.uy * 1000)}`;
          const isHighlighted = dropKey === selectedNodeKey || dropKey === hoveredHitKey;
          itemDropDrawList.push({
            kind: 'item-drop',
            key: dropKey,
            item: activeItemDrops.item,
            mobName: drop.mobName,
            rate: drop.rate,
            zoneId: place.id,
            zoneName: place.name,
            mapId: drop.mapId ?? shard?.zones?.[place.id]?.mapId ?? null,
            ux: drop.ux,
            uy: drop.uy,
            x: sx,
            y: sy,
            isHighlighted,
            priority: isHighlighted ? 30 : 25,
          });
        }
      }
    }

    // ── Draw Tailored Farming Loop beneath icons (Terrain-Aware Ground vs. Skyriding Flying) ──
    if (projectedLoop.length >= 2 && routePlan) {
      const pathPts = projectedPolyline.length >= 2 ? projectedPolyline : projectedLoop;
      const isTerrainGround = Boolean(routeGeom?.terrainAware && routeGeom?.mode === 'ground');
      const isFlying = routeGeom?.mode === 'flying';

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pathPts[0].sx, pathPts[0].sy);
      for (let i = 1; i < pathPts.length; i++) {
        ctx.lineTo(pathPts[i].sx, pathPts[i].sy);
      }
      if (!isTerrainGround) ctx.closePath();

      // Dark halo under line for crisp legibility on parchment & minimap
      ctx.strokeStyle = 'rgba(7, 13, 18, 0.80)';
      ctx.lineWidth = isTerrainGround ? 5.2 : 4.6;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.setLineDash([]);
      ctx.stroke();

      // Profession-matched stroke: solid smooth trail for CASC terrain-aware Ground, crisp dashed arc for Flying
      ctx.strokeStyle = routePlan.color;
      ctx.lineWidth = isTerrainGround ? 2.6 : 2.1;
      ctx.setLineDash(isTerrainGround ? [] : isFlying ? [9, 5] : [7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Directional arrowheads placed cleanly along the actual traveled polyline
      let accumDist = 0;
      const arrowInterval = isTerrainGround ? 64 : 0;
      const arrowPts = isTerrainGround ? pathPts : projectedLoop;
      const segCount = isTerrainGround ? arrowPts.length - 1 : arrowPts.length;
      for (let i = 0; i < segCount; i++) {
        const p = arrowPts[i];
        const next = arrowPts[(i + 1) % arrowPts.length];
        const distSeg = Math.hypot(next.sx - p.sx, next.sy - p.sy);
        if (isTerrainGround) {
          accumDist += distSeg;
          if (accumDist < arrowInterval || distSeg < 8) continue;
          accumDist = 0;
        } else if (distSeg <= 34) {
          continue;
        }
        const mx = (p.sx + next.sx) / 2;
        const my = (p.sy + next.sy) / 2;
        const ang = Math.atan2(next.sy - p.sy, next.sx - p.sx);
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(5.6, 0);
        ctx.lineTo(-4.2, -3.8);
        ctx.lineTo(-4.2, 3.8);
        ctx.closePath();
        ctx.strokeStyle = 'rgba(7, 13, 18, 0.85)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = routePlan.color;
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // ── Draw Gathering Nodes (lower priority first; rare, route stops, & hovered on top) ──
    drawList.sort((a, b) => a.priority - b.priority);
    const dimHoverOthers = gs.hoveredNodeId != null;
    const dimNonRouteNodes =
      projectedLoop.length >= 2 &&
      (hasNonRouteVisibleInFocusedZone || (gs.routeTarget && gs.routeTarget !== 'auto'));

    for (const item of drawList) {
      const sprite = getSprite(item.meta.cat, Boolean(item.meta.rare), item.isHighlighted, dpr, item.meta.icon);
      const half = sprite.logicalSize / 2;
      if (dimHoverOthers && !item.isHighlighted) {
        ctx.globalAlpha = 0.28;
      } else if (dimNonRouteNodes && !item.isHighlighted && !item.isInRouteSet) {
        ctx.globalAlpha = 0.26;
      } else {
        ctx.globalAlpha = 1;
      }
      ctx.drawImage(sprite.canvas, item.x - half, item.y - half, sprite.logicalSize, sprite.logicalSize);
      lastHits.push({
        ...item,
        rx: sprite.radius + 4,
        ry: sprite.radius + 4,
      });
    }
    ctx.globalAlpha = 1;

    // ── Draw Numbered Route Stop Pills (`1`, `2`, `3`...) & Highlighted Start Pin `1` ──
    if (projectedLoop.length >= 2 && routePlan) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const placedPills = [];

      for (let i = 0; i < projectedLoop.length; i++) {
        const stop = projectedLoop[i];
        const isStart = i === 0;
        const bx = stop.sx + (isStart ? 10.5 : 9.5);
        const by = stop.sy - (isStart ? 10.5 : 9.5);
        if (bx < -16 || bx > width + 16 || by < -16 || by > height + 16) continue;

        if (!isStart) {
          // Keep numbered stop pills clean & collision-free at key turns/stops
          const minDist = projectedLoop.length <= 16 ? 22 : 28;
          let crowded = false;
          for (const prev of placedPills) {
            if (Math.hypot(bx - prev.x, by - prev.y) < minDist) {
              crowded = true;
              break;
            }
          }
          if (crowded) continue;
        }

        placedPills.push({ x: bx, y: by });
        const labelText = String(stop.stopNumber);

        if (isStart) {
          // Highlighted Start Pin `1` with soft route-colored glow
          const grad = ctx.createRadialGradient(bx, by, 4, bx, by, 14);
          grad.addColorStop(0, 'rgba(255, 240, 184, 0.72)');
          grad.addColorStop(1, 'rgba(255, 240, 184, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(bx, by, 14, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = routePlan.color;
          ctx.strokeStyle = '#081217';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(bx, by, 8.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = '800 10.5px "DM Sans", system-ui, sans-serif';
          ctx.fillStyle = '#071116';
          ctx.fillText(labelText, bx, by + 0.5);
        } else {
          const pillW = labelText.length > 1 ? 18 : 14.5;
          const pillH = 14.5;
          ctx.fillStyle = 'rgba(8, 15, 20, 0.92)';
          ctx.strokeStyle = routePlan.color;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.roundRect(bx - pillW / 2, by - pillH / 2, pillW, pillH, pillH / 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = '700 9.2px "DM Sans", system-ui, sans-serif';
          ctx.fillStyle = '#fff6dc';
          ctx.fillText(labelText, bx, by + 0.5);
        }
      }
      ctx.restore();
    }

    // ── Draw World POIs on top of Gathering Nodes ────────────────────────────
    if (poiDrawList.length) {
      poiDrawList.sort((a, b) => a.priority - b.priority);
      for (const item of poiDrawList) {
        const sprite = getPoiSprite(item.poi.cat, item.poi.sub, item.poi.icon, item.isHighlighted, dpr);
        const half = sprite.logicalSize / 2;
        ctx.drawImage(sprite.canvas, item.x - half, item.y - half, sprite.logicalSize, sprite.logicalSize);
        lastHits.push({
          ...item,
          rx: sprite.radius + 4,
          ry: sprite.radius + 4,
        });
      }
    }

    // ── Draw Active Item Drop Pins ───────────────────────────────────────────
    if (itemDropDrawList.length) {
      itemDropDrawList.sort((a, b) => a.priority - b.priority);
      for (const item of itemDropDrawList) {
        const sprite = getItemDropSprite(item.item.quality, item.item.icon, item.isHighlighted, dpr);
        const half = sprite.logicalSize / 2;
        ctx.drawImage(sprite.canvas, item.x - half, item.y - half, sprite.logicalSize, sprite.logicalSize);
        lastHits.push({
          ...item,
          rx: sprite.radius + 4,
          ry: sprite.radius + 4,
        });
      }
    }

    // ── Draw Active Quest Overlay (! -> Objective Spawns -> ?) on top ────────
    if (activeQuest) {
      visibleCount += drawActiveQuestOverlay(
        activeQuest,
        gs.activeQuestId,
        mapCatalog,
        rectOpts,
        project,
        width,
        height,
        hoveredHitKey,
        selectedNodeKey,
      );
    }

    // ── Draw Pinned Search Beacon on top of everything ───────────────────────
    if (hasPinned) {
      visibleCount += drawPinnedSearchBeacon(
        gs.pinnedSearch,
        mapCatalog,
        rectOpts,
        project,
        width,
        height,
        hoveredHitKey,
        selectedNodeKey,
      );
    }

    return {
      visibleCount,
      mode: 'nodes',
      drawnCount: drawList.length + poiDrawList.length + itemDropDrawList.length,
      routePlan,
    };
  }

  function hitTest(localX, localY) {
    // Iterate in reverse so top-most drawn icon wins
    for (let i = lastHits.length - 1; i >= 0; i--) {
      const h = lastHits[i];
      const dx = localX - h.x;
      const dy = localY - h.y;
      if (Math.abs(dx) <= h.rx && Math.abs(dy) <= h.ry) {
        if (h.kind === 'cluster') return h;
        if (dx * dx + dy * dy <= h.rx * h.rx) return h;
      }
    }
    return null;
  }

  return { render, clear, hitTest };
}
