// WoWCosmos Gathering Nodes Engine:
//   - Edition/era-accurate lazy shard loader (Forever, Classic Era, TBC/Wrath, Retail)
//   - Fast filtering by profession, specific resource, search query, rare flag, & skill cap
//   - Nearest-neighbor + 2-opt farming loop generator & TomTom /way export
//   - 60 FPS HiDPI Canvas 2D renderer with zoom-adaptive Zone Summary Pills & crisp node icons

import { chartPoint, localZoneChart, regionChart } from './map-projection.js';
import { flatMapExtent } from './flat-map.js';
import { availableAtExpansion } from './expansion-timeline.js';

export const GATHERING_CATEGORIES = [
  { id: 'herb', label: 'Herbalism', short: 'Herbs', color: '#58df7c', bg: '#10351f' },
  { id: 'mine', label: 'Mining', short: 'Mining', color: '#f2b84b', bg: '#38250b' },
  { id: 'fish', label: 'Fishing', short: 'Fishing', color: '#56c7f7', bg: '#0c2b3d' },
  { id: 'treasure', label: 'Treasures', short: 'Treasures', color: '#df94f7', bg: '#30163d' },
  { id: 'gas', label: 'Gas Clouds', short: 'Gas', color: '#6ee7d4', bg: '#0d3330' },
];

export const GATHERING_CAT_BY_ID = new Map(GATHERING_CATEGORIES.map(c => [c.id, c]));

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
  };
}

export function isGatheringActive(gs) {
  if (!gs?.enabled) return false;
  if (gs.nodeId != null) return true;
  return Object.values(gs.categories || {}).some(Boolean);
}

export function activeCategoryCount(gs) {
  if (!gs?.enabled) return 0;
  return Object.values(gs.categories || {}).filter(Boolean).length;
}

const shardCache = new Map();
const pendingFetches = new Map();
let catalogCache = null;
let catalogPromise = null;

export function getCachedCatalog() {
  return catalogCache;
}

export function getCachedShard(shardId) {
  return shardCache.get(shardId) || null;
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

  const keys = zoneIds && zoneIds.length ? zoneIds : Object.keys(shard.zones);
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
      if (gs && !matchesNodeFilter(nid, meta, { ...gs, nodeId: null, query: '' })) {
        // Still include in category counts above; check if passes active filters for item list
      }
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

export function formatSingleWaypoint(node) {
  const x = (node.x * 100).toFixed(1);
  const y = (node.y * 100).toFixed(1);
  const prefix = node.mapId ? `/way #${node.mapId}` : '/way';
  return `${prefix} ${x} ${y} ${node.meta?.name || 'Resource'}`;
}

export function formatTomTomRoute(nodes, zoneName = '') {
  const loop = buildFarmingLoop(nodes, 24);
  if (!loop.length) return '';
  const header = zoneName ? `-- WoWCosmos Farming Loop: ${zoneName} (${loop.length} stops)\n` : '';
  return header + loop.map((node, idx) => {
    const x = (node.x * 100).toFixed(1);
    const y = (node.y * 100).toFixed(1);
    const prefix = node.mapId ? `/way #${node.mapId}` : '/way';
    return `${prefix} ${x} ${y} ${idx + 1}. ${node.meta?.name || 'Node'}`;
  }).join('\n');
}

// ── Canvas 2D Icon Sprite Cache ───────────────────────────────────────────────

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

function createIconSprite(cat, { rare = false, highlighted = false, dpr = 1 }) {
  const meta = GATHERING_CAT_BY_ID.get(cat) || GATHERING_CATEGORIES[0];
  const baseRadius = highlighted ? 10.5 : rare ? 9.5 : 7.5;
  const pad = highlighted ? 6 : rare ? 5 : 3;
  const logicalSize = (baseRadius + pad) * 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(logicalSize * dpr);
  canvas.height = Math.ceil(logicalSize * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const cx = logicalSize / 2;
  const cy = logicalSize / 2;

  // Soft outer glow for rare or highlighted nodes
  if (rare || highlighted) {
    const grad = ctx.createRadialGradient(cx, cy, baseRadius * 0.5, cx, cy, baseRadius + pad);
    grad.addColorStop(0, highlighted ? 'rgba(255, 224, 130, 0.72)' : 'rgba(255, 209, 102, 0.55)');
    grad.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius + pad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drop shadow
  ctx.fillStyle = 'rgba(4, 10, 14, 0.62)';
  ctx.beginPath();
  ctx.arc(cx, cy + 1.2, baseRadius + 0.6, 0, Math.PI * 2);
  ctx.fill();

  // Dark medallion fill
  ctx.fillStyle = meta.bg;
  ctx.beginPath();
  ctx.arc(cx, cy, baseRadius, 0, Math.PI * 2);
  ctx.fill();

  // Metallic rim
  ctx.strokeStyle = highlighted ? '#fff0b8' : rare ? '#ffd86b' : meta.color;
  ctx.lineWidth = highlighted ? 2.1 : rare ? 1.85 : 1.35;
  ctx.beginPath();
  ctx.arc(cx, cy, baseRadius - 0.5, 0, Math.PI * 2);
  ctx.stroke();

  // Inner icon glyph
  ctx.save();
  ctx.translate(cx, cy);
  drawCategoryGlyph(ctx, cat, baseRadius * 0.84, highlighted ? '#fff6d1' : meta.color);
  ctx.restore();

  return { canvas, logicalSize, radius: baseRadius };
}

/**
 * Resolves the world-chart rect for a zone or standalone region so [0..1, 0..1]
 * Blizzard uiMap coordinates project accurately onto both the 3D globe and flat maps.
 */
function resolvePlaceRect(catalog, placeId) {
  const zone = catalog.zoneById.get(placeId);
  if (zone) {
    const region = catalog.regionById.get(zone.region);
    if (!region) return null;
    if (region.standaloneChart || region.id === placeId) {
      return region.standaloneChart ? flatMapExtent(region) : regionChart(region);
    }
    return localZoneChart(region, zone);
  }
  const region = catalog.regionById.get(placeId);
  if (region) {
    return region.standaloneChart ? flatMapExtent(region) : regionChart(region);
  }
  return null;
}

/**
 * Creates a self-contained 60 FPS Canvas 2D renderer for gathering nodes & zone pills.
 */
export function createGatheringCanvasRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const spriteCache = new Map();
  let lastDpr = 0;
  let lastHits = []; // Hit targets from most recent frame for instant hover & click

  function getSprite(cat, rare, highlighted, dpr) {
    if (dpr !== lastDpr) {
      spriteCache.clear();
      lastDpr = dpr;
    }
    const key = `${cat}:${rare ? 1 : 0}:${highlighted ? 1 : 0}`;
    let s = spriteCache.get(key);
    if (!s) {
      s = createIconSprite(cat, { rare, highlighted, dpr });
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

  function render({
    state,
    project,
    width,
    height,
    scale,
    world,
    plane,
    region,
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
      state.city ||
      state.layoutEditing
    ) {
      clear();
      return { visibleCount: 0, mode: 'off' };
    }

    const shardInfo = shardForState(state.edition, state.expansion);
    const catalog = getCachedCatalog();
    const shard = getCachedShard(shardInfo.id);
    if (!catalog || !shard) {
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
    const isStandalone = Boolean(region && (region.world === 'skywall' || region.standaloneChart || region.projection === 'plane'));
    const focusedZoneId = state.zone || (region && shard.zones[region.id] ? region.id : null);

    // Collect eligible places visible in the current world + expansion
    const activePlaces = [];
    if (focusedZoneId && shard.zones[focusedZoneId]) {
      const zoneObj = mapCatalog.zoneById.get(focusedZoneId) || mapCatalog.regionById.get(focusedZoneId);
      if (zoneObj) activePlaces.push({ id: focusedZoneId, name: zoneObj.name, obj: zoneObj });
    } else {
      for (const [pid] of Object.entries(shard.zones)) {
        const zoneObj = mapCatalog.zoneById.get(pid);
        const regObj = zoneObj ? mapCatalog.regionById.get(zoneObj.region) : mapCatalog.regionById.get(pid);
        if (!regObj) continue;
        if (region && regObj.id !== region.id && regObj.surfaceParent !== region.id && regObj.mapParent !== region.id) {
          if (plane || (regObj.world || 'azeroth') !== world) continue;
        }
        if ((regObj.world || 'azeroth') !== world) continue;
        if (state.edition === 'retail' && !availableAtExpansion(state.expansion, regObj.id)) continue;
        activePlaces.push({ id: pid, name: (zoneObj || regObj).name, obj: zoneObj || regObj });
      }
    }

    const showIndividualNodes = Boolean(focusedZoneId) || scale >= 2.25 || (isStandalone && activePlaces.length <= 2);

    // ── MODE 1: Continent / World Overview -> Clean Zone Summary Pills ───────
    if (!showIndividualNodes) {
      let visibleCount = 0;
      const pills = [];
      for (const place of activePlaces) {
        const zData = shard.zones[place.id];
        if (!zData?.nodes?.length) continue;
        const rect = resolvePlaceRect(mapCatalog, place.id);
        if (!rect) continue;
        const [sx, sy, depth] = project(...chartPoint(rect, 0.5, 0.5));
        if (depth <= 0.14 || sx < -40 || sx > width + 40 || sy < -30 || sy > height + 30) continue;

        let count = 0;
        let hasRare = false;
        const presentCats = new Set();
        const arr = zData.nodes;
        for (let i = 0; i < arr.length; i += 3) {
          const nid = arr[i];
          const meta = catalog.nodes[nid];
          if (!matchesNodeFilter(nid, meta, gs)) continue;
          count++;
          presentCats.add(meta.cat);
          if (meta.rare) hasRare = true;
        }
        if (count === 0) continue;
        visibleCount += count;
        pills.push({ place, sx, sy, count, presentCats: [...presentCats], hasRare });
      }

      // Draw pills with simple screen-space collision avoidance (largest counts win)
      pills.sort((a, b) => b.count - a.count);
      const occupied = [];
      ctx.font = '600 11px "DM Sans", system-ui, sans-serif';
      ctx.textBaseline = 'middle';

      for (const pill of pills) {
        const countLabel = String(pill.count);
        const dotsWidth = pill.presentCats.length * 8 + (pill.presentCats.length ? 4 : 0);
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
        ctx.strokeStyle = isHot ? '#f5cf7a' : gs.nodeId != null ? '#e6be6c' : 'rgba(196, 168, 108, 0.65)';
        ctx.lineWidth = isHot ? 1.5 : 1.1;
        ctx.beginPath();
        ctx.roundRect(x0, y0, pw, ph, 11);
        ctx.fill();
        ctx.stroke();

        // Profession dots
        let dx = x0 + 9;
        for (const catId of pill.presentCats) {
          const catInfo = GATHERING_CAT_BY_ID.get(catId);
          ctx.fillStyle = catInfo?.color || '#fff';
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
          cats: pill.presentCats,
          x: pill.sx,
          y: pill.sy,
          rx: pw / 2 + 4,
          ry: ph / 2 + 4,
        });
      }

      return { visibleCount, mode: 'clusters' };
    }

    // ── MODE 2: Zone Zoom -> Individual Nodes + Optional Farming Loop ────────
    let visibleCount = 0;
    const drawList = [];
    const focusedNodesForRoute = [];
    const cellPx = scale >= 5 ? 9 : scale >= 3.5 ? 12 : 15;
    const cellSeen = new Set();

    for (const place of activePlaces) {
      const zData = shard.zones[place.id];
      if (!zData?.nodes?.length) continue;
      const rect = resolvePlaceRect(mapCatalog, place.id);
      if (!rect) continue;

      // Fast frustum rejection for offscreen zones
      const [cx, cy, cDepth] = project(...chartPoint(rect, 0.5, 0.5));
      if (cDepth <= -0.15) continue;
      const margin = Math.max(width, height) * 0.9;
      if (cx < -margin || cx > width + margin || cy < -margin || cy > height + margin) continue;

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
          priority: (isHighlighted ? 4 : 0) + (meta.rare ? 2 : 0) + (gs.nodeId != null ? 1 : 0),
        };

        if (gs.showRoute && place.id === focusedZoneId) {
          focusedNodesForRoute.push({
            nodeId,
            x: ux,
            y: uy,
            sx,
            sy,
            meta,
            mapId: zData.mapId,
            zoneId: place.id,
          });
        }

        // Keep highlighted & rare nodes unconditionally; screen-space declutter regular crowded spawns
        if (!isHighlighted && !meta.rare && gs.nodeId == null) {
          const gx = Math.floor(sx / cellPx);
          const gy = Math.floor(sy / cellPx);
          const cKey = `${meta.cat}:${gx}:${gy}`;
          if (cellSeen.has(cKey)) continue;
          cellSeen.add(cKey);
        }

        drawList.push(entry);
      }
    }

    // Draw optional Farming Loop beneath icons
    if (gs.showRoute && focusedZoneId && focusedNodesForRoute.length >= 2) {
      const loop = buildFarmingLoop(focusedNodesForRoute, 26);
      if (loop.length >= 2) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(loop[0].sx, loop[0].sy);
        for (let i = 1; i < loop.length; i++) ctx.lineTo(loop[i].sx, loop[i].sy);
        ctx.closePath();

        // Dark halo under line for crisp legibility on parchment & minimap
        ctx.strokeStyle = 'rgba(7, 13, 18, 0.72)';
        ctx.lineWidth = 4.5;
        ctx.setLineDash([]);
        ctx.stroke();

        // Golden dashed route stroke
        ctx.strokeStyle = '#f5ce74';
        ctx.lineWidth = 2.1;
        ctx.setLineDash([7, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Numbered waypoint badges on key loop stops
        for (let i = 0; i < loop.length; i++) {
          const p = loop[i];
          const next = loop[(i + 1) % loop.length];
          const mx = (p.sx + next.sx) / 2;
          const my = (p.sy + next.sy) / 2;
          const distSeg = Math.hypot(next.sx - p.sx, next.sy - p.sy);
          if (distSeg > 36) {
            const ang = Math.atan2(next.sy - p.sy, next.sx - p.sx);
            ctx.save();
            ctx.translate(mx, my);
            ctx.rotate(ang);
            ctx.fillStyle = '#ffe599';
            ctx.beginPath();
            ctx.moveTo(5, 0);
            ctx.lineTo(-4, -3.5);
            ctx.lineTo(-4, 3.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
        ctx.restore();
      }
    }

    // Draw lower-priority icons first, rare & hovered on top
    drawList.sort((a, b) => a.priority - b.priority);
    const dimOthers = gs.hoveredNodeId != null;

    for (const item of drawList) {
      const sprite = getSprite(item.meta.cat, Boolean(item.meta.rare), item.isHighlighted, dpr);
      const half = sprite.logicalSize / 2;
      if (dimOthers && !item.isHighlighted) {
        ctx.globalAlpha = 0.28;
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

    return { visibleCount, mode: 'nodes', drawnCount: drawList.length };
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
