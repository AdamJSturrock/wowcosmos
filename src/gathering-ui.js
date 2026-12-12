// Full-height Left Sidebar Discovery & Gathering Panel + Rich Node/POI/Item Inspector Card
// + Live Search helper for Finder (/).
// Uses authentic Blizzard World of Warcraft icons from /src/gathering/icons-atlas.webp.

import { escape } from './cartography.js';
import { atlasNavigationUrl } from './atlas-url.js';
import { itemPageForId } from './items-data.js';
import { localizePath, localeFromPath, tr } from './i18n.js';
import { questAvailabilityCopy, questAvailabilityFor, questAvailabilityNote } from './quest-availability.js';
import { defiasFinalDrop, defiasFinalDropMap, questGuidePathFor } from './quest-help-links.js';
import { atlasPath, socialDestination } from './social-catalog.js';
import {
  GATHERING_CATEGORIES,
  GATHERING_CAT_BY_ID,
  POI_CATEGORIES,
  POI_CAT_BY_ID,
  ROUTE_DENSITY_STOPS,
  formatQuestWaypoints,
  gatheringMapId,
  formatSingleWaypoint,
  formatTomTomRoute,
  getCachedCatalog,
  getCachedIconAtlas,
  getCachedPoiShard,
  getCachedQuestShard,
  getCachedShard,
  getQuestById,
  getZoneMatchingNodes,
  hasActiveGatheringNodes,
  hasActivePoiCategories,
  isGatheringActive,
  loadGatheringShard,
  loadIconAtlas,
  loadPoiShard,
  loadQuestShard,
  matchesPoiFilter,
  questSharesEndpoint,
  resolveRouteGeometry,
  resolveRoutePlan,
  shardForState,
  summarizeResources,
  wowheadUrl,
} from './gathering.js';
import { availableAtExpansion } from './expansion-timeline.js';

export { wowheadUrl };

const POI_OBJECT_TYPES = new Set(['mailbox', 'forge', 'book']);

function factionMeta(fac, bothLabel = 'Neutral') {
  if (fac === 'A') return { code: 'A', label: 'Alliance', cls: 'is-alliance' };
  if (fac === 'H') return { code: 'H', label: 'Horde', cls: 'is-horde' };
  return { code: 'N', label: bothLabel, cls: 'is-neutral' };
}

function factionPillHtml(fac, bothLabel = 'Neutral') {
  const m = factionMeta(fac, bothLabel);
  return `<span class="gath-fac-pill ${m.cls}">${escape(m.label)}</span>`;
}

function formatQuestStoryHtml(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';
  const cleaned = rawText
    .replace(/\$G([^:;]+):([^;]+);/gi, '$1')
    .replace(/\$N|<name>/gi, 'Adventurer')
    .replace(/\$C|<class>/gi, 'champion')
    .replace(/\$R|<race>/gi, 'hero')
    .replace(/\r\n/g, '\n')
    .replace(/\$[Bb]\s*\$[Bb]/g, '\n\n')
    .replace(/\$[Bb]/g, '\n')
    .trim();
  if (!cleaned) return '';
  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean);
  return paragraphs
    .map(p => `<p>${escape(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

function formatCopperRewardHtml(copper) {
  const val = Math.floor(Number(copper));
  if (!Number.isFinite(val) || val <= 0) return '';
  const g = Math.floor(val / 10000);
  const s = Math.floor((val % 10000) / 100);
  const c = val % 100;
  const parts = [];
  if (g > 0) parts.push(`<span class="gath-coin is-gold">${g.toLocaleString()}g</span>`);
  if (s > 0 || (g > 0 && c > 0)) parts.push(`<span class="gath-coin is-silver">${s}s</span>`);
  if (c > 0 && g === 0) parts.push(`<span class="gath-coin is-copper">${c}c</span>`);
  if (!parts.length) return '';
  return `<span class="gath-qd-reward" title="Quest coin reward">${parts.join(' ')}</span>`;
}

function objWowheadKind(k) {
  if (k === 'kill') return 'npc';
  if (k === 'item') return 'item';
  if (k === 'obj') return 'object';
  return '';
}

function actionGridClass(count) {
  if (count <= 2) return 'gath-card-actions gath-card-actions--2';
  if (count === 4) return 'gath-card-actions gath-card-actions--4';
  return 'gath-card-actions';
}

const STORAGE_KEY = 'atlas-gathering-prefs-v2';

export const CLASS_TRAINERS = [
  { id: 'druid', label: 'Druid', color: '#ff7c0a', icon: 'class_druid' },
  { id: 'hunter', label: 'Hunter', color: '#aad372', icon: 'class_hunter' },
  { id: 'mage', label: 'Mage', color: '#3fc7eb', icon: 'class_mage' },
  { id: 'paladin', label: 'Paladin', color: '#f48cba', icon: 'class_paladin' },
  { id: 'priest', label: 'Priest', color: '#ffffff', icon: 'class_priest' },
  { id: 'rogue', label: 'Rogue', color: '#fff468', icon: 'class_rogue' },
  { id: 'shaman', label: 'Shaman', color: '#0070dd', icon: 'class_shaman' },
  { id: 'warlock', label: 'Warlock', color: '#8788ee', icon: 'class_warlock' },
  { id: 'warrior', label: 'Warrior', color: '#c69b6d', icon: 'class_warrior' },
];

export const PROF_TRAINERS = [
  { id: 'alchemy', label: 'Alchemy', icon: 'prof_alchemy' },
  { id: 'blacksmithing', label: 'Blacksmithing', icon: 'prof_blacksmithing' },
  { id: 'cooking', label: 'Cooking', icon: 'prof_cooking' },
  { id: 'enchanting', label: 'Enchanting', icon: 'prof_enchanting' },
  { id: 'engineering', label: 'Engineering', icon: 'prof_engineering' },
  { id: 'first-aid', label: 'First Aid', icon: 'prof_first-aid' },
  { id: 'fishing', label: 'Fishing', icon: 'prof_fishing' },
  { id: 'herbalism', label: 'Herbalism', icon: 'prof_herbalism' },
  { id: 'leatherworking', label: 'Leatherworking', icon: 'prof_leatherworking' },
  { id: 'mining', label: 'Mining', icon: 'prof_mining' },
  { id: 'skinning', label: 'Skinning', icon: 'prof_skinning' },
  { id: 'tailoring', label: 'Tailoring', icon: 'prof_tailoring' },
];

const GENERAL_POI_LIST = [
  { id: 'quest', label: 'Quests', icon: 'poi_quest', color: '#ffd84d' },
  { id: 'flightmaster', label: 'Flightmaster', icon: 'poi_flightmaster', color: '#8ecae6' },
  { id: 'innkeeper', label: 'Innkeeper', icon: 'poi_innkeeper', color: '#9be5ff' },
  { id: 'banker', label: 'Banker', icon: 'poi_banker', color: '#f4cf67' },
  { id: 'auctioneer', label: 'Auctioneer', icon: 'poi_auctioneer', color: '#ffcb47' },
  { id: 'repair', label: 'Repair', icon: 'poi_repair', color: '#d9c39e' },
  { id: 'vendor', label: 'Vendor', icon: 'poi_vendor', color: '#e5ba73' },
  { id: 'mailbox', label: 'Mailbox', icon: 'poi_mailbox', color: '#f2e0b6' },
  { id: 'spirit-healer', label: 'Spirit Healer', icon: 'poi_spirit', color: '#c5e4ff' },
  { id: 'stablemaster', label: 'Stablemaster', icon: 'poi_stable', color: '#d4a373' },
  { id: 'forge', label: 'Forge', icon: 'poi_forge', color: '#ff8a4c' },
  { id: 'book', label: 'Book', icon: 'poi_book', color: '#9ed2ff' },
  { id: 'rare', label: 'Rare Mob', icon: 'poi_rare', color: '#d7e2ec' },
];

const EYE_SVG = '<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.8 9S4.5 4.2 9 4.2 16.2 9 16.2 9 13.5 13.8 9 13.8 1.8 9 1.8 9Z"/><circle cx="9" cy="9" r="2.2"/></svg>';

export const CATEGORY_SVG = {
  herb: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M3.2 12.8C2.9 7.6 6.4 3.4 13 2.8c-.4 6.6-4.5 10.1-9.8 10Zm1.2-1.2 5.4-5.4"/></svg>',
  mine: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M8 1.8 13.4 6l-2.1 7.6H4.7L2.6 6 8 1.8Z"/></svg>',
  fish: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M11.6 8c-1.8 2.6-4.4 3.4-6.9 2.9C3 10.5 1.8 9.2 1.8 8s1.2-2.5 2.9-2.9c2.5-.5 5.1.3 6.9 2.9Zm0 0 2.9-2.6v5.2L11.6 8Z"/></svg>',
  treasure: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="2.2" y="4.2" width="11.6" height="8.2" rx="1.8"/><path d="M2.2 7.5h11.6" stroke="#180c22" stroke-width="1.4"/><rect x="6.9" y="6.2" width="2.2" height="2.8" rx=".5" fill="#ffe694"/></svg>',
  gas: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><circle cx="5.6" cy="9.4" r="3"/><circle cx="10.4" cy="9.6" r="2.6"/><circle cx="8" cy="6.6" r="3.3"/></svg>',
};

function wowIconStyle(atlas, iconKey, size = 18) {
  const pos = atlas?.icons?.[iconKey];
  if (!pos) return null;
  const [col, row] = pos;
  const scale = size / (atlas.tileSize || 40);
  const bgW = Math.round((atlas.width || 560) * scale);
  const bgH = Math.round((atlas.height || 520) * scale);
  const bx = -Math.round(col * size);
  const by = -Math.round(row * size);
  return `width:${size}px;height:${size}px;background-size:${bgW}px ${bgH}px;background-position:${bx}px ${by}px;`;
}

function wowIconHtml(atlas, iconKey, size = 18, fallbackSvg = '') {
  const style = wowIconStyle(atlas, iconKey, size);
  if (style) {
    return `<span class="wow-ico" style="${style}" aria-hidden="true"></span>`;
  }
  return `<span class="wow-ico wow-ico--fallback" style="width:${size}px;height:${size}px" aria-hidden="true">${fallbackSvg || '◆'}</span>`;
}

function nodeIconKey(atlas, nodeId, cat) {
  const mapped = atlas?.nodeIcons?.[nodeId];
  if (mapped && atlas?.icons?.[mapped]) return mapped;
  if (cat === 'herb') return 'trade_herbalism';
  if (cat === 'mine') return 'trade_mining';
  if (cat === 'fish') return 'trade_fishing';
  if (cat === 'treasure') return 'inv_box_01';
  if (cat === 'gas') return 'inv_elemental_mote_air01';
  return 'trade_herbalism';
}

function poiIconKey(poi) {
  if (poi.t === 'class-trainer' && poi.s) return `class_${poi.s}`;
  if (poi.t === 'prof-trainer' && poi.s) return `prof_${poi.s}`;
  const map = {
    quest: 'poi_quest',
    flightmaster: 'poi_flightmaster',
    innkeeper: 'poi_innkeeper',
    banker: 'poi_banker',
    auctioneer: 'poi_auctioneer',
    repair: 'poi_repair',
    vendor: 'poi_vendor',
    mailbox: 'poi_mailbox',
    'spirit-healer': 'poi_spirit',
    stablemaster: 'poi_stable',
    forge: 'poi_forge',
    book: 'poi_book',
    rare: 'poi_rare',
  };
  return map[poi.t] || 'poi_vendor';
}

async function copyToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fallback */ }
  let ta;
  const focused = document.activeElement;
  try {
    ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    ta?.remove();
    focused?.focus({ preventScroll: true });
  }
}

const copyFeedback = new WeakMap();

async function copyWaypoints(button, text, successLabel) {
  if (button.hasAttribute('aria-busy')) return;
  button.setAttribute('aria-busy', 'true');
  const focusBefore = document.activeElement;
  const ok = await copyToClipboard(text);
  button.removeAttribute('aria-busy');
  if (!button.isConnected || button.closest('[hidden]')) return;

  const actions = button.parentElement;
  const next = actions.nextElementSibling;
  const fallback = next?.matches('.gath-copy-fallback') ? next : null;
  if (!ok && text) {
    if (fallback) fallback.remove();
    const label = document.createElement('label');
    label.className = 'gath-copy-fallback';
    label.textContent = 'Clipboard unavailable. Copy these waypoints manually.';
    const field = document.createElement('textarea');
    field.readOnly = true;
    field.rows = 3;
    field.value = text;
    label.append(field);
    actions.after(label);
    if (document.activeElement === focusBefore) {
      field.focus({ preventScroll: true });
      field.select();
    }
    return;
  }

  fallback?.remove();
  const previous = copyFeedback.get(button);
  const initialLabel = previous?.label || button.textContent;
  clearTimeout(previous?.timer);
  button.textContent = ok ? successLabel : 'No waypoints';
  button.classList.toggle('is-copied', ok);
  const timer = setTimeout(() => {
    button.textContent = initialLabel;
    button.classList.remove('is-copied');
    copyFeedback.delete(button);
  }, 2000);
  copyFeedback.set(button, { label: initialLabel, timer });
}

export function loadSavedGatheringPrefs(defaultState) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    return {
      ...defaultState,
      enabled: Boolean(parsed.enabled),
      categories: { ...defaultState.categories, ...(parsed.categories || {}) },
      poiCategories: { ...defaultState.poiCategories, ...(parsed.poiCategories || {}) },
      classTrainers: parsed.classTrainers && typeof parsed.classTrainers === 'object' ? parsed.classTrainers : {},
      profTrainers: parsed.profTrainers && typeof parsed.profTrainers === 'object' ? parsed.profTrainers : {},
      poiFaction: ['all', 'A', 'H'].includes(parsed.poiFaction) ? parsed.poiFaction : 'all',
      rareOnly: Boolean(parsed.rareOnly),
      showRoute: Boolean(parsed.showRoute),
      routeTarget: ['auto', 'herb', 'mine', 'fish', 'herb+mine'].includes(parsed.routeTarget) ? parsed.routeTarget : 'auto',
      routeDensity: ['fast', 'balanced', 'full'].includes(parsed.routeDensity) ? parsed.routeDensity : 'balanced',
      travelMode: ['auto', 'ground', 'flying'].includes(parsed.travelMode) ? parsed.travelMode : 'auto',
      maxSkill: Number.isInteger(parsed.maxSkill) && parsed.maxSkill > 0 ? parsed.maxSkill : null,
    };
  } catch {
    return defaultState;
  }
}

function saveGatheringPrefs(gs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      enabled: Boolean(gs.enabled),
      categories: gs.categories,
      poiCategories: gs.poiCategories,
      classTrainers: gs.classTrainers,
      profTrainers: gs.profTrainers,
      poiFaction: gs.poiFaction,
      rareOnly: Boolean(gs.rareOnly),
      showRoute: Boolean(gs.showRoute),
      routeTarget: gs.routeTarget,
      routeDensity: gs.routeDensity,
      travelMode: gs.travelMode || 'auto',
      maxSkill: gs.maxSkill,
    }));
  } catch { /* ignore */ }
}

function canVisitGatheringPlace(state, placeId) {
  const { zoneById, regionById } = state.catalog;
  const region = regionById.get(zoneById.get(placeId)?.region || placeId);
  return Boolean(region && (state.edition !== 'retail' || availableAtExpansion(state.expansion, region.id)));
}

function getScopedZoneIds(state, shard, poiShard, questShard = null) {
  const mapCatalog = state.catalog;
  const selectedPlace = state.city || state.zone;
  if (selectedPlace) {
    const place = mapCatalog.zoneById.get(selectedPlace) || mapCatalog.regionById.get(selectedPlace);
    return { zoneIds: [selectedPlace], scopeLabel: place?.name || selectedPlace, focusedZoneId: selectedPlace };
  }
  const allZoneKeys = new Set([
    ...Object.keys(shard?.zones || {}),
    ...Object.keys(poiShard?.zones || {}),
  ]);
  if (questShard?.quests) {
    for (const quest of Object.values(questShard.quests)) {
      const qz = quest?.z || quest?.s?.[1];
      if (qz) allZoneKeys.add(qz);
    }
  }
  if (!allZoneKeys.size) {
    return { zoneIds: [], scopeLabel: shardForState(state.edition, state.expansion).label, focusedZoneId: null };
  }

  const focusedZoneId =
    state.region && allZoneKeys.has(state.region) ? state.region : null;

  if (focusedZoneId) {
    const place = mapCatalog.zoneById.get(focusedZoneId) || mapCatalog.regionById.get(focusedZoneId);
    return { zoneIds: [focusedZoneId], scopeLabel: place?.name || focusedZoneId, focusedZoneId };
  }
  if (state.region) {
    const reg = mapCatalog.regionById.get(state.region);
    const ids = [];
    for (const pid of allZoneKeys) {
      const z = mapCatalog.zoneById.get(pid);
      if ((z && z.region === state.region) || pid === state.region) ids.push(pid);
    }
    return { zoneIds: ids, scopeLabel: reg?.name || state.region, focusedZoneId: null };
  }

  const ids = [];
  for (const pid of allZoneKeys) {
    if (canVisitGatheringPlace(state, pid)) ids.push(pid);
  }
  return {
    zoneIds: ids,
    scopeLabel: shardForState(state.edition, state.expansion).label,
    focusedZoneId: null,
  };
}

function summarizePois(poiShard, zoneIds, gs) {
  const counts = {};
  const classCounts = {};
  const profCounts = {};
  let generalTotal = 0;
  let classTotal = 0;
  let profTotal = 0;
  let visiblePois = 0;

  if (!poiShard?.zones) {
    return { counts, classCounts, profCounts, generalTotal, classTotal, profTotal, visiblePois };
  }
  const keys = zoneIds ?? Object.keys(poiShard.zones);
  const factionFilter = gs?.poiFaction || 'all';

  for (const zid of keys) {
    const z = poiShard.zones[zid];
    if (!z?.pois?.length) continue;
    for (const poi of z.pois) {
      if (factionFilter !== 'all' && poi.f && poi.f !== 'N' && poi.f !== 'AH' && poi.f !== factionFilter) {
        continue;
      }
      counts[poi.t] = (counts[poi.t] || 0) + 1;
      if (poi.t === 'class-trainer') {
        classTotal++;
        if (poi.s) classCounts[poi.s] = (classCounts[poi.s] || 0) + 1;
      } else if (poi.t === 'prof-trainer') {
        profTotal++;
        if (poi.s) profCounts[poi.s] = (profCounts[poi.s] || 0) + 1;
      } else {
        generalTotal++;
      }
      if (gs && matchesPoiFilter(poi, gs)) visiblePois++;
    }
  }
  return { counts, classCounts, profCounts, generalTotal, classTotal, profTotal, visiblePois };
}

function summarizeItems(poiShard, zoneIds, query) {
  if (!poiShard?.items?.length) return [];
  const q = (query || '').trim().toLowerCase();
  const zoneSet = zoneIds ? new Set(zoneIds) : null;
  const out = [];

  for (const item of poiShard.items) {
    if (q && !item.n.toLowerCase().includes(q) && !(item.c || '').toLowerCase().includes(q)) continue;
    let dropCount = 0;
    let zonesMatched = 0;
    for (const [zid, spawns] of Object.entries(item.z || {})) {
      if (zoneSet && !zoneSet.has(zid)) continue;
      dropCount += spawns.length;
      if (spawns.length) zonesMatched++;
    }
    if (dropCount === 0 && zoneSet) continue;
    out.push({ item, dropCount, zonesMatched });
  }
  out.sort((a, b) => b.dropCount - a.dropCount || a.item.n.localeCompare(b.item.n));
  return out;
}

/**
 * Live search across all Herbs, Ores, Fish, Treasures, Quests, NPCs, Trainers, Rares, and Items
 * for the global Finder (/) modal.
 */
export function searchWorldDiscovery(state, rawQuery, limit = 30) {
  const q = (rawQuery || '').trim().toLowerCase();
  if (q.length < 2) return [];
  const info = shardForState(state.edition, state.expansion);
  const catalog = getCachedCatalog();
  const shard = getCachedShard(info.id);
  const poiShard = getCachedPoiShard(info.id);
  const questShard = getCachedQuestShard(info.id);
  const mapCatalog = state.catalog;
  const results = [];
  const seenQuestIds = new Set();
  const questCopy = questAvailabilityCopy(localeFromPath());

  // 1. Gathering resources (Herbs, Mining, Fishing, Treasures, Gas)
  if (catalog?.nodes && shard?.zones) {
    const nodeZones = new Map();
    for (const [zid, z] of Object.entries(shard.zones)) {
      if (!canVisitGatheringPlace(state, zid)) continue;
      const arr = z.nodes;
      for (let i = 0; i < arr.length; i += 3) {
        const nid = arr[i];
        let rec = nodeZones.get(nid);
        if (!rec) { rec = { total: 0, bestZone: zid, bestCount: 0, counts: new Map() }; nodeZones.set(nid, rec); }
        rec.total++;
        const c = (rec.counts.get(zid) || 0) + 1;
        rec.counts.set(zid, c);
        if (c > rec.bestCount) { rec.bestCount = c; rec.bestZone = zid; }
      }
    }
    for (const [nid, rec] of nodeZones) {
      const meta = catalog.nodes[nid];
      if (!meta || !meta.name.toLowerCase().includes(q)) continue;
      const catLabel = GATHERING_CAT_BY_ID.get(meta.cat)?.label || meta.cat;
      const bestZoneName = mapCatalog.zoneById.get(rec.bestZone)?.name || mapCatalog.regionById.get(rec.bestZone)?.name || rec.bestZone;
      results.push({
        id: `gather-node:${nid}`,
        name: meta.name,
        subtitle: `${catLabel} · ${rec.total.toLocaleString()} spawns · Top: ${bestZoneName} (${rec.bestCount})`,
        category: 'discover',
        discovery: { kind: 'node', nodeId: Number(nid), zoneId: rec.bestZone, meta },
        score: meta.name.toLowerCase().startsWith(q) ? 100 : 75,
      });
    }
  }

  // 2. Farmable Items & Drop Sources
  if (poiShard?.items?.length) {
    for (const item of poiShard.items) {
      if (!item.n.toLowerCase().includes(q)) continue;
      let bestZone = null;
      let bestCount = 0;
      let total = 0;
      for (const [zid, list] of Object.entries(item.z || {})) {
        if (!canVisitGatheringPlace(state, zid)) continue;
        total += list.length;
        if (list.length > bestCount) { bestCount = list.length; bestZone = zid; }
      }
      if (!bestZone) continue;
      const zoneName = mapCatalog.zoneById.get(bestZone)?.name || bestZone;
      results.push({
        id: `discover-item:${item.id}`,
        name: item.n,
        subtitle: `Item Drop (${item.c || 'loot'}) · ${total} drops · Top: ${zoneName}`,
        category: 'discover',
        discovery: { kind: 'item', itemId: item.id, zoneId: bestZone, item },
        score: item.n.toLowerCase().startsWith(q) ? 95 : 70,
      });
    }
  }

  // 2.5. Full Quest Dossiers (with objectives, starter/turn-in NPCs, & 3D targets)
  if (questShard?.quests) {
    for (const [qid, quest] of Object.entries(questShard.quests)) {
      if (!quest?.n) continue;
      const titleHit = quest.n.toLowerCase().includes(q);
      const objHit = !titleHit && Array.isArray(quest.o) && quest.o.some(o =>
        (o.n && o.n.toLowerCase().includes(q)) || (o.src && o.src.toLowerCase().includes(q))
      );
      if (!titleHit && !objHit) continue;
      const zid = quest.z || quest.s?.[1] || null;
      if (zid && !canVisitGatheringPlace(state, zid)) continue;
      seenQuestIds.add(String(qid));
      const zoneName = (zid && (mapCatalog.zoneById.get(zid)?.name || mapCatalog.regionById.get(zid)?.name)) || zid || info.label;
      const objCount = Array.isArray(quest.o) ? quest.o.length : 0;
      const facTag = quest.f === 'A' ? 'Alliance' : quest.f === 'H' ? 'Horde' : '';
      const historic = questAvailabilityFor(info.id, qid).status === 'historic';
      results.push({
        id: `discover-quest-id:${qid}`,
        name: quest.n,
        subtitle: historic ? `${questCopy.historic} · ${info.label}`
          : `Quest${quest.l ? ` (Lvl ${quest.l})` : ''}${facTag ? ` · ${facTag}` : ''}${objCount ? ` · ${objCount} obj` : ''} · ${zoneName}`,
        category: 'discover',
        discovery: { kind: 'quest', questId: Number(qid) || qid, zoneId: zid, quest },
        score: quest.n.toLowerCase().startsWith(q) ? 96 : titleHit ? 78 : 66,
      });
    }
  }

  // 3. NPCs, Quests, Trainers, Flightmasters, Rares
  if (poiShard?.zones) {
    for (const [zid, z] of Object.entries(poiShard.zones)) {
      if (!canVisitGatheringPlace(state, zid)) continue;
      const zoneName = mapCatalog.zoneById.get(zid)?.name || mapCatalog.regionById.get(zid)?.name || zid;
      for (const poi of z.pois || []) {
        const name = poi.n.toLowerCase();
        const subHit = poi.s?.toLowerCase().includes(q);
        if (name.includes(q) || subHit) {
          const roleLabel = (poi.t === 'class-trainer' || poi.t === 'prof-trainer') && poi.s
            ? `${poi.s[0].toUpperCase()}${poi.s.slice(1)} Trainer`
            : POI_CAT_BY_ID.get(poi.t)?.label || poi.t;
          results.push({
            id: `discover-poi:${zid}:${poi.t}:${poi.n}:${poi.x}:${poi.y}`,
            name: poi.n,
            subtitle: `${roleLabel}${poi.l ? ` (Lvl ${poi.l})` : ''}${poi.m3d ? ' · 3D' : ''} · ${zoneName}`,
            category: 'discover',
            discovery: { kind: 'poi', poi, zoneId: zid, mapId: z.mapId, zoneName },
            score: name.startsWith(q) ? 90 : 62,
          });
        }
        for (const [questName, questLevel, questId] of poi.q || []) {
          const title = questName.toLowerCase();
          if (!title.includes(q) || (questId != null && seenQuestIds.has(String(questId)))) continue;
          if (questId != null) seenQuestIds.add(String(questId));
          results.push({
            id: `discover-quest:${questId ?? `${zid}:${poi.n}:${poi.x}:${poi.y}:${questName}`}`,
            name: questName,
            subtitle: questAvailabilityFor(info.id, questId).status === 'historic' ? `${questCopy.historic} · ${info.label}`
              : `Quest (Lvl ${questLevel || '?'}) · ${poi.n} · ${zoneName}`,
            category: 'discover',
            discovery: getQuestById(questShard, questId)
              ? { kind: 'quest', questId, zoneId: zid }
              : { kind: 'poi', poi, zoneId: zid, mapId: z.mapId, zoneName, questName },
            score: title.startsWith(q) ? 92 : 68,
          });
        }
      }
    }
  }

  results.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return results.slice(0, limit);
}

export function createGatheringController({
  state,
  toggleBtn,
  panelEl,
  nodeCardEl,
  onStateChange,
  onNavigateZone,
  onOpenSidebarTab,
  onInspect3D,
}) {
  const pendingLoads = new Map();
  const failedShards = new Set();
  let iconsLoading = false;
  let activeHit = null;
  let questRequest = 0;
  let linkedQuestId = null;
  let lastEra = null;
  let lastPlace = null;

  // Which accordion sections are expanded in the left sidebar
  const openSections = new Set(['general', 'herb', 'mine']);

  function ensureLoaded(triggerRender = true) {
    const info = shardForState(state.edition, state.expansion);
    if (!iconsLoading && !getCachedIconAtlas()) {
      iconsLoading = true;
      loadIconAtlas().then(() => {
        if (state.tab === 'resources') renderPanel();
        onStateChange();
      }).catch(() => {}).finally(() => { iconsLoading = false; });
    }

    const cached = {
      catalog: getCachedCatalog(),
      shard: getCachedShard(info.id),
      poiShard: getCachedPoiShard(info.id),
      questShard: getCachedQuestShard(info.id),
    };
    if (Object.values(cached).every(Boolean)) {
      failedShards.delete(info.id);
      return Promise.resolve(cached);
    }
    if (pendingLoads.has(info.id)) return pendingLoads.get(info.id);

    failedShards.delete(info.id);
    const load = Promise.all([
      loadGatheringShard(info.id).catch(() => null),
      loadPoiShard(info.id).catch(() => null),
      loadQuestShard(info.id).catch(() => null),
    ]).then(([gatherRes, poiShard, questShard]) => {
      const result = {
        catalog: gatherRes?.catalog ?? getCachedCatalog(),
        shard: gatherRes?.shard ?? null,
        poiShard,
        questShard,
      };
      pendingLoads.delete(info.id);
      if (!gatherRes || !poiShard || !questShard) failedShards.add(info.id);
      if (shardForState(state.edition, state.expansion).id === info.id) {
        if (state.tab === 'resources') renderPanel();
        renderToggle();
        onStateChange();
      }
      return result;
    });
    pendingLoads.set(info.id, load);
    if (triggerRender) renderPanel();
    return load;
  }

  function commit(options = {}) {
    saveGatheringPrefs(state.gathering);
    renderToggle();
    renderPanel();
    if (!options.keepNodeCard && !isGatheringActive(state.gathering)) {
      closeNodeCard();
    }
    onStateChange();
  }

  function isolateNode(nodeId) {
    const gs = state.gathering;
    gs.nodeId = nodeId;
    if (nodeId != null && gs.showRoute) gs.routeTarget = `node:${nodeId}`;
    else if (gs.routeTarget.startsWith('node:')) gs.routeTarget = 'auto';
  }

  function renderToggle() {
    if (!toggleBtn) return;
    const gs = state.gathering;
    const active = isGatheringActive(gs);
    toggleBtn.setAttribute('aria-pressed', String(active || state.tab === 'resources'));
    toggleBtn.classList.toggle('is-active', active);

    const dotsEl = toggleBtn.querySelector('.gathering-toggle-dots');
    if (dotsEl) {
      if (!active) {
        dotsEl.innerHTML = '';
        dotsEl.hidden = true;
      } else {
        const colors = [];
        if (gs.nodeId != null) {
          const cat = getCachedCatalog()?.nodes?.[gs.nodeId]?.cat;
          if (cat) colors.push(GATHERING_CAT_BY_ID.get(cat)?.color || '#58df7c');
        } else if (gs.enabled) {
          for (const c of GATHERING_CATEGORIES) {
            if (gs.categories[c.id]) colors.push(c.color);
          }
        }
        if (hasActivePoiCategories(gs) || gs.activeQuestId != null) colors.push('#ffd84d');
        if (gs.activeItemId != null) colors.push('#c084fc');
        dotsEl.innerHTML = colors.slice(0, 4).map(col =>
          `<span class="gathering-dot" style="--dot-color:${col}"></span>`
        ).join('');
        dotsEl.hidden = colors.length === 0;
      }
    }
  }

  function renderPanel() {
    if (!panelEl) return;
    const gs = state.gathering;
    const info = shardForState(state.edition, state.expansion);
    const catalog = getCachedCatalog();
    const shard = getCachedShard(info.id);
    const poiShard = getCachedPoiShard(info.id);
    const questShard = getCachedQuestShard(info.id);
    const atlas = getCachedIconAtlas();
    const isLoading = pendingLoads.has(info.id) && !shard && !poiShard && !questShard;
    const missingData = failedShards.has(info.id)
      ? [(!catalog || !shard) && 'resources', !poiShard && 'NPCs and items', !questShard && 'quests'].filter(Boolean)
      : [];

    const { zoneIds, scopeLabel, focusedZoneId } = getScopedZoneIds(state, shard, poiShard, questShard);
    const summary = summarizeResources(shard, catalog, zoneIds, { ...gs, enabled: true });
    const allNodesSummary = summarizeResources(shard, catalog, zoneIds, null);
    const poiSummary = summarizePois(poiShard, zoneIds, gs);
    const itemsList = summarizeItems(poiShard, zoneIds, gs.query);
    const active = isGatheringActive(gs);
    const totalShown = (hasActiveGatheringNodes(gs) ? summary.visibleTotal : 0) + poiSummary.visiblePois;
    const activeNodeMeta = gs.nodeId != null && catalog?.nodes ? catalog.nodes[gs.nodeId] : null;
    const activeItemObj = gs.activeItemId != null ? poiShard?.items?.find(it => it.id === gs.activeItemId) : null;
    const activeQuestObj = gs.activeQuestId != null && questShard ? getQuestById(questShard, gs.activeQuestId) : null;
    const q = (gs.query || '').trim().toLowerCase();

    // Tailored Farming Route Plan + Era-Aware Ground vs. Flying Terrain Geometry
    const routePlan = gs.showRoute && focusedZoneId && shard && catalog
      ? resolveRoutePlan(shard, catalog, focusedZoneId, gs)
      : null;
    const routeGeom = resolveRouteGeometry(routePlan, state, focusedZoneId || state.zone || state.region || '');
    const activeTravelPref = gs.travelMode || 'auto';
    const autoModeLabel = routeGeom.autoMode === 'ground' ? 'Ground' : 'Flying';
    const terrainStatusBadge = routeGeom.mode === 'ground'
      ? routeGeom.terrainAware
        ? '<span class="gath-terrain-tag is-dem" title="Routing around real Blizzard CASC cliffs, mountains, & deep water">⛰ Terrain-Aware</span>'
        : routeGeom.demLoading
          ? '<span class="gath-terrain-tag">⏳ Terrain DEM…</span>'
          : '<span class="gath-terrain-tag">🐎 Ground Mount</span>'
      : '<span class="gath-terrain-tag is-fly">✈ Flying / Skyriding</span>';

    // Available zone resources for the Route Target dropdown
    const zoneResourceOptions = focusedZoneId && allNodesSummary.items.length
      ? allNodesSummary.items.slice(0, 40).map(it => {
          const val = `node:${it.nodeId}`;
          const selected = gs.routeTarget === val;
          return `<option value="${val}"${selected ? ' selected' : ''}>${escape(it.name)} (${it.count})</option>`;
        }).join('')
      : '';

    const routeProfButtons = [
      { id: 'auto', label: 'Auto' },
      { id: 'herb', label: 'Herbs', ok: allNodesSummary.catCounts.herb > 0 },
      { id: 'mine', label: 'Mining', ok: allNodesSummary.catCounts.mine > 0 },
      { id: 'fish', label: 'Fishing', ok: allNodesSummary.catCounts.fish > 0 },
      { id: 'herb+mine', label: 'Herb+Mine', ok: allNodesSummary.catCounts.herb > 0 && allNodesSummary.catCounts.mine > 0 },
    ].filter(b => b.id === 'auto' || b.ok || gs.routeTarget === b.id);

    const routeCardHtml = `
      <div class="gath-route-card${gs.showRoute ? ' is-open' : ''}">
        <div class="gath-route-head">
          <button type="button" class="gath-route-toggle${gs.showRoute ? ' is-on' : ''}" data-gath-route aria-pressed="${Boolean(gs.showRoute)}">
            <span class="gath-route-glyph" aria-hidden="true">⟁</span>
            <span>Farming Route</span>
            <span class="gath-route-pill">${gs.showRoute ? 'ON' : 'OFF'}</span>
          </button>
          ${focusedZoneId && routePlan?.loop?.length >= 2 && gs.showRoute
            ? `<button type="button" class="gath-route-copy-mini" data-gath-copy-route title="Copy TomTom /way commands for this tailored loop">Copy /way (${routePlan.loop.length})</button>`
            : ''}
        </div>
        ${gs.showRoute ? `
          <div class="gath-route-body">
            <div class="gath-route-travel" role="group" aria-label="Travel mode (era-aware ground vs flying)">
              ${[
                ['auto', `Auto (${autoModeLabel})`],
                ['ground', '🐎 Ground'],
                ['flying', '✈ Flying'],
              ].map(([id, lbl]) => `<button type="button" class="gath-rt-pill${activeTravelPref === id ? ' is-on' : ''}" data-gath-travel-mode="${id}" aria-pressed="${activeTravelPref === id}">${lbl}</button>`).join('')}
            </div>
            <div class="gath-route-pills" role="group" aria-label="Route profession">
              ${routeProfButtons.map(b => `<button type="button" class="gath-rt-pill${gs.routeTarget === b.id ? ' is-on' : ''}" data-gath-route-target="${b.id}" aria-pressed="${gs.routeTarget === b.id}">${b.label}</button>`).join('')}
            </div>
            ${focusedZoneId && zoneResourceOptions ? `
              <select class="gath-route-select" data-gath-route-select aria-label="Tailor route to specific resource">
                <option value="${gs.routeTarget.startsWith('node:') ? 'auto' : escape(gs.routeTarget)}">Tailor to specific resource…</option>
                ${zoneResourceOptions}
              </select>` : ''}
            <div class="gath-route-density" role="group" aria-label="Route stop density">
              ${[
                ['fast', `Fast (${ROUTE_DENSITY_STOPS.fast})`],
                ['balanced', `Balanced (${ROUTE_DENSITY_STOPS.balanced})`],
                ['full', `Full (${ROUTE_DENSITY_STOPS.full})`],
              ].map(([id, lbl]) => `<button type="button" class="gath-rt-pill${gs.routeDensity === id ? ' is-on' : ''}" data-gath-route-density="${id}" aria-pressed="${gs.routeDensity === id}">${lbl}</button>`).join('')}
            </div>
            <div class="gath-route-meta">
              ${focusedZoneId && routePlan?.loop?.length >= 2
                ? `<span class="gath-route-swatch" style="background:${routePlan.color}"></span><strong>${escape(routePlan.label)}</strong> · ${routePlan.loop.length} stops ${terrainStatusBadge}`
                : focusedZoneId
                  ? 'No matching nodes for this route in this zone.'
                  : `Zoom into any zone to plot its loop · ${terrainStatusBadge}`}
            </div>
          </div>` : ''}
      </div>
    `;

    // Helper for collapsible accordion sections
    const renderSection = (secId, title, count, isSectionOn, bodyHtml, extraHeader = '') => {
      const isOpen = openSections.has(secId) || Boolean(q);
      return `
        <section class="gath-sec${isOpen ? ' is-open' : ''}" data-gath-sec="${secId}">
          <div class="gath-sec-head">
            <button type="button" class="gath-sec-chev" data-gath-sec-toggle="${secId}" aria-expanded="${isOpen}">
              <span class="gath-chev" aria-hidden="true">${isOpen ? '▾' : '▸'}</span>
              <span class="gath-sec-title">${escape(title)}</span>
            </button>
            <span class="gath-sec-count">${count.toLocaleString()}</span>
            ${extraHeader}
            ${['items', 'quests'].includes(secId)
              ? isSectionOn ? `<button type="button" class="gath-sec-eye is-on" data-gath-sec-eye="${secId}" aria-label="Clear tracked ${secId === 'quests' ? 'quest' : 'item'}">${EYE_SVG}</button>` : ''
              : `<button type="button" class="gath-sec-eye${isSectionOn ? ' is-on' : ''}" data-gath-sec-eye="${secId}" aria-pressed="${isSectionOn}" aria-label="Toggle all ${escape(title)}" title="Toggle all ${escape(title)}">${EYE_SVG}</button>`}
          </div>
          ${isOpen ? `<div class="gath-sec-body">${bodyHtml}</div>` : ''}
        </section>
      `;
    };

    // 1. General POIs (2-col grid with authentic WoW icons)
    const generalItems = GENERAL_POI_LIST.filter(p => !q || p.label.toLowerCase().includes(q));
    const generalAnyOn = GENERAL_POI_LIST.some(p => gs.poiCategories?.[p.id]);
    const generalHtml = generalItems.length ? `
      <div class="gath-grid2">
        ${generalItems.map(p => {
          const on = Boolean(gs.poiCategories?.[p.id]);
          const cnt = poiSummary.counts[p.id] || 0;
          return `<button type="button" class="gath-poi-btn${on ? ' is-on' : ''}${cnt === 0 ? ' is-zero' : ''}" data-gath-poi="${p.id}" aria-pressed="${on}" style="--poi-color:${p.color}">
            ${wowIconHtml(atlas, p.icon, 18)}
            <span class="gath-poi-label">${escape(p.label)}</span>
            <span class="gath-poi-cnt">${cnt}</span>
          </button>`;
        }).join('')}
      </div>
    ` : '<div class="gath-empty-sm">No matching POIs</div>';

    // 2. Class Trainers (2-col grid with authentic WoW Class icons)
    const filteredClasses = CLASS_TRAINERS.filter(c => !q || c.label.toLowerCase().includes(q) || 'class trainer'.includes(q));
    const classSectionOn = Boolean(gs.poiCategories?.['class-trainer']);
    const hasSpecificClasses = Object.values(gs.classTrainers || {}).some(Boolean);
    const classHtml = filteredClasses.length ? `
      <div class="gath-grid2">
        ${filteredClasses.map(c => {
          const on = classSectionOn && (!hasSpecificClasses || Boolean(gs.classTrainers?.[c.id]));
          const cnt = poiSummary.classCounts[c.id] || 0;
          return `<button type="button" class="gath-poi-btn${on ? ' is-on' : ''}${cnt === 0 ? ' is-zero' : ''}" data-gath-class="${c.id}" aria-pressed="${on}" style="--poi-color:${c.color}">
            ${wowIconHtml(atlas, c.icon, 18)}
            <span class="gath-poi-label">${escape(c.label)}</span>
            <span class="gath-poi-cnt">${cnt}</span>
          </button>`;
        }).join('')}
      </div>
    ` : '';

    // 3. Profession Trainers (2-col grid with authentic WoW Profession icons)
    const filteredProfs = PROF_TRAINERS.filter(p => !q || p.label.toLowerCase().includes(q) || 'profession trainer'.includes(q));
    const profSectionOn = Boolean(gs.poiCategories?.['prof-trainer']);
    const hasSpecificProfs = Object.values(gs.profTrainers || {}).some(Boolean);
    const profHtml = filteredProfs.length ? `
      <div class="gath-grid2">
        ${filteredProfs.map(p => {
          const on = profSectionOn && (!hasSpecificProfs || Boolean(gs.profTrainers?.[p.id]));
          const cnt = poiSummary.profCounts[p.id] || 0;
          return `<button type="button" class="gath-poi-btn${on ? ' is-on' : ''}${cnt === 0 ? ' is-zero' : ''}" data-gath-prof="${p.id}" aria-pressed="${on}" style="--poi-color:#e7c683">
            ${wowIconHtml(atlas, p.icon, 18)}
            <span class="gath-poi-label">${escape(p.label)}</span>
            <span class="gath-poi-cnt">${cnt}</span>
          </button>`;
        }).join('')}
      </div>
    ` : '';

    // Helper for Herb / Mining / Fishing / Treasure resource rows with authentic per-resource WoW icons + 1-click route!
    const renderNodeList = catId => {
      const list = allNodesSummary.items.filter(it => {
        if (it.cat !== catId) return false;
        if (gs.rareOnly && !it.rare) return false;
        if (gs.maxSkill != null && it.skill != null && it.skill > gs.maxSkill) return false;
        if (q && !it.name.toLowerCase().includes(q)) return false;
        return true;
      });
      if (!list.length) return '<div class="gath-empty-sm">None in this view</div>';
      const catColor = GATHERING_CAT_BY_ID.get(catId)?.color || '#58df7c';
      const catOn = Boolean(gs.enabled && gs.categories?.[catId] && gs.nodeId == null);
      return `<div class="gath-res-list">
        ${list.slice(0, 60).map(item => {
          const selected = gs.nodeId != null && Number(gs.nodeId) === Number(item.nodeId);
          const isOn = selected || catOn;
          const isRouted = gs.showRoute && gs.routeTarget === `node:${item.nodeId}`;
          const iconKey = nodeIconKey(atlas, item.nodeId, catId);
          return `<div class="gath-res-row${selected ? ' is-selected' : isOn ? ' is-on' : ''}" style="--cat-color:${catColor}">
            <button type="button" class="gath-res-main" data-gath-node="${item.nodeId}">
              ${wowIconHtml(atlas, iconKey, 18, CATEGORY_SVG[catId])}
              <span class="gath-item-name">${escape(item.name)}${item.rare ? '<span class="gath-rare-star" title="Rare spawn">★</span>' : ''}</span>
              ${item.skill != null ? `<span class="gath-item-skill" title="Required skill ${item.skill}">${item.skill}</span>` : ''}
              <span class="gath-item-count">${item.count.toLocaleString()}</span>
            </button>
            <button type="button" class="gath-res-route-btn${isRouted ? ' is-on' : ''}" data-gath-route-node="${item.nodeId}" title="Plot tailored farming route for ${escape(item.name)}">⟁</button>
          </div>`;
        }).join('')}
      </div>`;
    };

    // 4. Items & Drop Sources section
    const itemsHtml = itemsList.length ? `
      <div class="gath-res-list">
        ${itemsList.slice(0, 45).map(({ item, dropCount }) => {
          const on = gs.activeItemId === item.id;
          return `<button type="button" class="gath-item-drop-btn${on ? ' is-selected' : ''}" data-gath-item="${item.id}">
            ${wowIconHtml(atlas, 'poi_item', 18)}
            <span class="gath-item-name">${escape(item.n)}</span>
            <span class="gath-item-tag">${escape(item.c || 'drop')}</span>
            <span class="gath-item-count">${dropCount}</span>
          </button>`;
        }).join('')}
      </div>
    ` : '<div class="gath-empty-sm">No matching item drops in this view</div>';

    // 5. Zone Quests & Objectives Dossier Browser
    const zoneSet = new Set(zoneIds);
    const facFilter = gs.poiFaction || 'all';
    const zoneQuestsList = [];
    if (questShard?.quests) {
      for (const [qid, quest] of Object.entries(questShard.quests)) {
        if (!quest?.n) continue;
        const qz = quest.z || quest.s?.[1];
        if (!zoneSet.has(qz)) continue;
        if (facFilter !== 'all' && quest.f && quest.f !== 'N' && quest.f !== 'AH' && quest.f !== facFilter) continue;
        if (q && !quest.n.toLowerCase().includes(q) && !(quest.s?.[0] || '').toLowerCase().includes(q)) continue;
        zoneQuestsList.push({ id: qid, quest });
      }
      zoneQuestsList.sort((a, b) => (a.quest.l || 99) - (b.quest.l || 99) || a.quest.n.localeCompare(b.quest.n));
    }
    const questsSectionHtml = zoneQuestsList.length ? `
      <div class="gath-res-list">
        ${zoneQuestsList.slice(0, 50).map(({ id: qid, quest }) => {
          const on = String(gs.activeQuestId) === String(qid);
          const objCnt = Array.isArray(quest.o) ? quest.o.length : 0;
          const has3d = Boolean(quest.s?.[4] || quest.e?.[4] || quest.o?.some(o => o.m3d));
          const fac = factionMeta(quest.f, 'Both Factions');
          return `<button type="button" class="gath-item-drop-btn gath-quest-row${on ? ' is-selected' : ''}" data-gath-open-quest="${escape(qid)}">
            ${wowIconHtml(atlas, 'poi_quest', 18)}
            <span class="gath-fac-dot ${fac.cls}" title="${fac.label}">${fac.code}</span>
            <span class="gath-item-name">${escape(quest.n)}</span>
            ${has3d ? '<span class="gath-item-tag is-3d" title="Includes 3D character model">3D</span>' : ''}
            ${objCnt ? `<span class="gath-item-tag">${objCnt} obj</span>` : ''}
            ${quest.l ? `<span class="gath-item-count">L${quest.l}</span>` : ''}
          </button>`;
        }).join('')}
      </div>
    ` : '<div class="gath-empty-sm">No matching quests in this view</div>';

    // Active isolation banners
    const banners = [];
    if (activeQuestObj) {
      banners.push(`<div class="gath-isolated-chip" style="--cat-color:#ffd84d">
        ${wowIconHtml(atlas, 'poi_quest', 16)}
        <button type="button" class="gath-banner-link" data-gath-open-quest="${escape(String(gs.activeQuestId))}">Quest: <strong>${escape(activeQuestObj.n)}</strong></button>
        <button type="button" data-gath-clear-quest aria-label="Clear tracked quest">×</button>
      </div>`);
    }
    if (activeNodeMeta) {
      banners.push(`<div class="gath-isolated-chip" style="--cat-color:${GATHERING_CAT_BY_ID.get(activeNodeMeta.cat)?.color || '#f2b84b'}">
        ${wowIconHtml(atlas, nodeIconKey(atlas, gs.nodeId, activeNodeMeta.cat), 16)}
        <span>Only <strong>${escape(activeNodeMeta.name)}</strong></span>
        <button type="button" data-gath-clear-node aria-label="Clear filter">×</button>
      </div>`);
    }
    if (activeItemObj) {
      banners.push(`<div class="gath-isolated-chip" style="--cat-color:#c084fc">
        ${wowIconHtml(atlas, 'poi_item', 16)}
        <span>Drops: <strong>${escape(activeItemObj.n)}</strong></span>
        <button type="button" data-gath-clear-item aria-label="Clear item drops">×</button>
      </div>`);
    }
    if (gs.pinnedSearch) {
      banners.push(`<div class="gath-isolated-chip" style="--cat-color:#ffd84d">
        <span>Pinned: <strong>${escape(gs.pinnedSearch.label)}</strong></span>
        <button type="button" data-gath-clear-pin aria-label="Clear search pin">×</button>
      </div>`);
    }

    const skillHtml = info.supportsSkillFilter ? `
      <div class="gath-skill-row">
        <label class="gath-skill-label" for="gath-skill-range">
          <span>Max gathering skill</span>
          <strong class="gath-skill-val">${gs.maxSkill != null ? `≤ ${gs.maxSkill}` : 'All levels'}</strong>
        </label>
        <div class="gath-skill-controls">
          <input id="gath-skill-range" class="gath-skill-range" type="range" min="1" max="${info.skillCap}" value="${gs.maxSkill ?? info.skillCap}" data-gath-skill>
          ${gs.maxSkill != null ? '<button type="button" class="gath-mini-reset" data-gath-skill-reset>Reset</button>' : ''}
        </div>
      </div>` : '';

    // Preserve search caret & scroll position cleanly on re-render
    const searchEl = panelEl.querySelector('[data-gath-search]');
    const focused = document.activeElement;
    const focusedAttr = focused && panelEl.contains(focused)
      ? Array.from(focused.attributes).find(attr => attr.name.startsWith('data-gath-'))
      : null;
    const wasSearchFocused = searchEl && document.activeElement === searchEl;
    const selStart = wasSearchFocused ? searchEl.selectionStart : null;
    const selEnd = wasSearchFocused ? searchEl.selectionEnd : null;
    const scrollHost = panelEl.closest('.resources-tab-pane') || panelEl;
    const prevScrollTop = scrollHost.scrollTop;

    panelEl.innerHTML = `
      <div class="gath-sidebar-sticky">
        <div class="gath-sb-top">
          <span class="gath-edition-pill">${escape(info.label)}</span>
          <span class="gath-scope-count">${active ? `${totalShown.toLocaleString()} shown` : `${(allNodesSummary.allTotal + poiSummary.generalTotal + poiSummary.classTotal + poiSummary.profTotal).toLocaleString()} indexed`}</span>
          ${active ? '<button type="button" class="gath-clear-all" data-gath-clear-all title="Hide all overlays">Clear</button>' : ''}
        </div>
        <div class="gath-sb-scope">
          <span class="gath-scope-place">${escape(scopeLabel)}</span>
          <div class="gath-faction-pills" role="group" aria-label="Faction filter">
            ${[['all', 'All'], ['A', 'Ally'], ['H', 'Horde']].map(([id, lbl]) =>
              `<button type="button" class="gath-fac-btn${(gs.poiFaction || 'all') === id ? ' is-on' : ''}" data-gath-faction="${id}" aria-pressed="${(gs.poiFaction || 'all') === id}">${lbl}</button>`
            ).join('')}
          </div>
        </div>
        <div class="gath-search-wrap">
          <input type="search" class="gath-search" data-gath-search placeholder="Filter herbs, ores, NPCs, items…" value="${escape(gs.query || '')}" aria-label="Filter resources and POIs">
          <button type="button" class="gath-rare-btn${gs.rareOnly ? ' is-on' : ''}" data-gath-rare aria-pressed="${Boolean(gs.rareOnly)}" title="Show only rare herbs & veins (Black Lotus, Rich Thorium, Gold/Silver…)">★</button>
        </div>
        ${banners.join('')}
      </div>

      <div class="gath-sb-scroll">
        ${missingData.length ? `<div class="gath-empty"><span role="status">Could not load ${missingData.join(', ')}.</span> <button type="button" class="gath-mini-reset" data-gath-retry>Retry</button></div>` : ''}
        ${isLoading ? '<div class="gath-empty" role="status">Loading world data…</div>' : `
          ${routeCardHtml}
          ${skillHtml}
          ${renderSection('general', 'General & NPCs', poiSummary.generalTotal, generalAnyOn, generalHtml)}
          ${classHtml ? renderSection('class-trainer', 'Class Trainers', poiSummary.classTotal, classSectionOn, classHtml) : ''}
          ${profHtml ? renderSection('prof-trainer', 'Profession Trainers', poiSummary.profTotal, profSectionOn, profHtml) : ''}
          ${renderSection('herb', 'Herbalism', allNodesSummary.catCounts.herb, Boolean(gs.enabled && gs.categories.herb), renderNodeList('herb'))}
          ${renderSection('mine', 'Mining Veins', allNodesSummary.catCounts.mine, Boolean(gs.enabled && gs.categories.mine), renderNodeList('mine'))}
          ${renderSection('fish', 'Fishing', allNodesSummary.catCounts.fish, Boolean(gs.enabled && gs.categories.fish), renderNodeList('fish'))}
          ${allNodesSummary.catCounts.treasure > 0 ? renderSection('treasure', 'Treasures', allNodesSummary.catCounts.treasure, Boolean(gs.enabled && gs.categories.treasure), renderNodeList('treasure')) : ''}
          ${allNodesSummary.hasGas ? renderSection('gas', 'Gas Clouds', allNodesSummary.catCounts.gas, Boolean(gs.enabled && gs.categories.gas), renderNodeList('gas')) : ''}
          ${questShard?.quests ? renderSection('quests', 'Quests & Objectives', zoneQuestsList.length, gs.activeQuestId != null, questsSectionHtml) : ''}
          ${poiShard?.items?.length ? renderSection('items', 'Items & Drop Sources', itemsList.length, gs.activeItemId != null, itemsHtml) : ''}
        `}
      </div>
    `;

    scrollHost.scrollTop = prevScrollTop;
    if (wasSearchFocused) {
      const nextSearch = panelEl.querySelector('[data-gath-search]');
      if (nextSearch) {
        nextSearch.focus({ preventScroll: true });
        if (selStart != null && selEnd != null) {
          try { nextSearch.setSelectionRange(selStart, selEnd); } catch { /* ignore */ }
        }
      }
    } else if (focusedAttr) {
      Array.from(panelEl.querySelectorAll(`[${focusedAttr.name}]`))
        .find(el => el.getAttribute(focusedAttr.name) === focusedAttr.value)?.focus({ preventScroll: true });
    }
  }

  function positionCard(clientX, clientY) {
    nodeCardEl.hidden = false;
    if (window.innerWidth <= 780) {
      nodeCardEl.style.left = '';
      nodeCardEl.style.top = '';
      return;
    }
    const cardRect = nodeCardEl.getBoundingClientRect();
    const pad = 14;
    let left = (clientX ?? window.innerWidth - cardRect.width - 24) + (clientX != null ? 14 : 0);
    let top = (clientY ?? Math.min(140, window.innerHeight * 0.16)) - (clientY != null ? cardRect.height / 2 : 0);
    if (clientX != null && left + cardRect.width > window.innerWidth - pad) {
      left = clientX - cardRect.width - 14;
    }
    left = Math.max(pad, Math.min(window.innerWidth - cardRect.width - pad, left));
    const maxTop = Math.max(pad + 48, window.innerHeight - cardRect.height - pad - 24);
    top = Math.max(pad + 48, Math.min(maxTop, top));
    nodeCardEl.style.left = `${Math.round(left)}px`;
    nodeCardEl.style.top = `${Math.round(top)}px`;
  }

  async function showQuestDossier(questId, clientX = null, clientY = null, { navigate = false } = {}) {
    if (!nodeCardEl || questId == null) return;
    const request = ++questRequest;
    const info = shardForState(state.edition, state.expansion);
    let questShard = getCachedQuestShard(info.id);
    if (!questShard) {
      questShard = await loadQuestShard(info.id).catch(() => null);
    }
    if (request !== questRequest || shardForState(state.edition, state.expansion).id !== info.id) return;
    const quest = getQuestById(questShard, questId);
    if (!quest) return;

    const availability = questAvailabilityFor(info.id, questId);
    const historic = availability.status === 'historic';
    const questCopy = questAvailabilityCopy(localeFromPath());
    const availabilityNote = questAvailabilityNote(availability, questCopy);
    state.gathering.activeQuestId = historic ? null : Number(questId) || questId;
    const atlas = getCachedIconAtlas();
    const mapCatalog = state.catalog;
    const qZoneId = quest.z || quest.s?.[1] || '';
    const zoneName = mapCatalog.zoneById.get(qZoneId)?.name || mapCatalog.regionById.get(qZoneId)?.name || qZoneId;
    const wayScript = historic ? '' : formatQuestWaypoints(quest, null, zoneId => gatheringMapId(info.id, zoneId));
    const questWhUrl = historic ? '' : wowheadUrl('quest', questId, state.edition, state.expansion);

    const currentPlace = state.city || state.zone || state.region;
    const locationLink = (zoneId, text) => {
      const kind = mapCatalog.zoneById.has(zoneId) ? 'zone' : 'region';
      const route = zoneId && zoneId !== currentPlace && atlasPath(kind, zoneId, state.edition, state.expansion);
      if (!route || socialDestination(route).placeId !== zoneId) return escape(text);
      const href = atlasNavigationUrl(route, `?quest=${questId}`);
      return `<a class="gath-qd-map-link" href="${escape(href)}">${escape(text)} <span aria-hidden="true">↗</span></a>`;
    };

    const fmtNpcRow = (roleSymbol, roleLabel, arr) => {
      if (!Array.isArray(arr) || arr.length < 4) return '';
      const npcName = arr[0];
      const npcZone = mapCatalog.zoneById.get(arr[1])?.name || mapCatalog.regionById.get(arr[1])?.name || arr[1];
      const coords = `${(arr[2] / 10).toFixed(1)}, ${(arr[3] / 10).toFixed(1)}`;
      const slug = arr[4] || '';
      const npcId = arr[5] ?? null;
      const npcWh = npcId != null ? wowheadUrl('npc', npcId, state.edition, state.expansion) : '';
      return `<div class="gath-qd-step">
        <span class="gath-qd-badge is-${roleSymbol === '!' ? 'start' : 'end'}">${roleSymbol}</span>
        <div class="gath-qd-step-info">
          <strong>${escape(npcName)}</strong>
          <small>${escape(roleLabel)} · ${locationLink(arr[1], `${npcZone} (${coords})`)}</small>
        </div>
        ${slug || npcWh ? `<div class="gath-qd-step-acts">
          ${slug ? `<button type="button" class="gath-3d-mini" data-gath-inspect-3d="${escape(slug)}" data-gath-3d-title="${escape(npcName)}" data-gath-3d-sub="${escape(quest.n)}">◈ 3D</button>` : ''}
          ${npcWh ? `<a class="gath-wh-mini" href="${escape(npcWh)}" target="_blank" rel="noopener noreferrer" title="View ${escape(npcName)} on Wowhead">WH ↗</a>` : ''}
        </div>` : ''}
      </div>`;
    };

    const sameEnd = questSharesEndpoint(quest);

    const objKindMeta = {
      kill: { label: 'Slay', cls: 'is-kill' },
      item: { label: 'Item', cls: 'is-item' },
      obj: { label: 'Interact', cls: 'is-obj' },
      area: { label: 'Explore', cls: 'is-area' },
    };

    const storyHtml = formatQuestStoryHtml(quest.qt);
    const normStr = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const showDescSummary = Boolean(quest.d && (!storyHtml || normStr(quest.d) !== normStr(quest.qt)));
    const hasObjectives = Array.isArray(quest.o) && quest.o.length > 0;
    const descLooksAction = Boolean(quest.d && /\b(kill|slay|slain|collect|collected|gather|loot|obtain|bring|defeat|destroy|retrieve|recover|find|hunt|capture|rescue|escort|defend|protect|burn|clear|steal|harvest|mine|fish|craft)\b/i.test(quest.d));

    const objectivesHtml = hasObjectives ? `
      <div class="gath-qd-objs">
        <div class="gath-card-quests-head">Objectives (${quest.o.length})</div>
        ${quest.o.map(obj => {
          const km = objKindMeta[obj.k] || objKindMeta.kill;
          const ptsCount = Array.isArray(obj.p) ? Math.floor(obj.p.length / 2) : 0;
          const indoorMap = Number(questId) === defiasFinalDrop.questId && obj.n === defiasFinalDrop.item
            ? defiasFinalDropMap(info.id) : null;
          const source = indoorMap ? defiasFinalDrop.source : obj.src;
          const dropSource = source && source !== obj.n ? source : '';
          const objectiveZone = obj.z || qZoneId;
          const objectivePlace = mapCatalog.zoneById.get(objectiveZone)?.name || mapCatalog.regionById.get(objectiveZone)?.name;
          const singlePoint = ptsCount === 1 ? ` (${(obj.p[0] / 10).toFixed(1)}, ${(obj.p[1] / 10).toFixed(1)})` : '';
          const mapLocation = indoorMap
            ? `<a class="gath-qd-map-link" href="${escape(indoorMap)}">${escape(defiasFinalDrop.location)} <span aria-hidden="true">↗</span></a>`
            : ptsCount && objectivePlace ? locationLink(objectiveZone, objectivePlace + singlePoint) : '';
          const qtySuffix = obj.qty && Number(obj.qty) > 1 && !String(obj.n || '').includes(String(obj.qty))
            ? ` <span class="gath-qd-qty">×${escape(String(obj.qty))}</span>`
            : '';
          const objWhKind = obj.id != null ? objWowheadKind(obj.k) : '';
          const objWhUrl = objWhKind ? wowheadUrl(objWhKind, obj.id, state.edition, state.expansion) : '';
          return `<div class="gath-qd-obj">
            <span class="gath-qd-tag ${km.cls}">${obj.k === 'item' && dropSource ? 'Loot' : km.label}</span>
            <div class="gath-qd-step-info">
              <strong>${escape(obj.n)}${qtySuffix}</strong>
              ${dropSource ? `<small>${obj.k === 'item' ? 'Dropped by' : 'Source'} ${escape(dropSource)}</small>` : ''}
              ${mapLocation ? `<small>${mapLocation}</small>` : ''}
              ${ptsCount > 1 ? `<small>${ptsCount} locations on map</small>` : ''}
            </div>
            ${obj.m3d || objWhUrl ? `<div class="gath-qd-step-acts">
              ${obj.m3d ? `<button type="button" class="gath-3d-mini" data-gath-inspect-3d="${escape(obj.m3d)}" data-gath-3d-title="${escape(obj.src || obj.n)}" data-gath-3d-sub="${escape(quest.n)}">◈ 3D</button>` : ''}
              ${objWhUrl ? `<a class="gath-wh-mini" href="${escape(objWhUrl)}" target="_blank" rel="noopener noreferrer" title="View on Wowhead">WH ↗</a>` : ''}
            </div>` : ''}
          </div>`;
        }).join('')}
      </div>
    ` : '';
    const deliveryNote = !hasObjectives && !descLooksAction
      ? '<div class="gath-qd-note">Delivery / story quest — follow the golden ! → ? path on the map.</div>'
      : '';

    const rewardHtml = formatCopperRewardHtml(quest.rw);
    const metaStripHtml = quest.sl || rewardHtml ? `
      <div class="gath-qd-meta-strip">
        ${quest.sl ? `<span class="gath-qd-storyline" title="Quest storyline">${escape(quest.sl)}</span>` : ''}
        ${rewardHtml}
      </div>
    ` : '';

    // Optional Prev / Next quest chain links
    const toIdList = v => (Array.isArray(v) ? v : v != null ? [v] : []);
    const chainLinks = [];
    for (const pid of toIdList(quest.prev)) {
      const pq = getQuestById(questShard, pid);
      if (pq?.n) {
        chainLinks.push(`<button type="button" class="gath-qd-chain-pill is-prev" data-gath-open-quest="${escape(String(pid))}" title="Previous quest: ${escape(pq.n)}">← Prev: ${escape(pq.n)}</button>`);
      }
    }
    for (const nid of toIdList(quest.next)) {
      const nq = getQuestById(questShard, nid);
      if (nq?.n) {
        chainLinks.push(`<button type="button" class="gath-qd-chain-pill is-next" data-gath-open-quest="${escape(String(nid))}" title="Next quest: ${escape(nq.n)}">Next: ${escape(nq.n)} →</button>`);
      }
    }
    const chainHtml = chainLinks.length ? `<div class="gath-qd-chain">${chainLinks.join('')}</div>` : '';

    const flowHtml = (Array.isArray(quest.s) && quest.s.length >= 4) || (Array.isArray(quest.e) && quest.e.length >= 4) ? `
      <div class="gath-qd-flow">
        ${fmtNpcRow('!', sameEnd ? 'Quest Giver & Turn-In' : 'Quest Giver', quest.s)}
        ${!sameEnd ? fmtNpcRow('?', 'Turn-In NPC', quest.e) : ''}
      </div>
    ` : '';

    const guidePath = questGuidePathFor(questId, info.id);
    const playablePath = historic && localizePath(`/quests/?q=${encodeURIComponent(questId)}&availability=playable`);
    const qdActions = [
      playablePath ? `<a class="gath-card-btn is-primary" href="${escape(playablePath)}">${escape(questCopy.findPlayable)}</a>` : '',
      guidePath ? `<a class="gath-card-btn is-primary" href="${escape(guidePath)}">${escape(tr('Quest Help'))}</a>` : '',
      wayScript ? `<button type="button" class="gath-card-btn is-primary" data-gath-copy-quest-ways>Copy Quest /way</button>` : '',
      questWhUrl ? `<a class="gath-card-btn is-wh" href="${escape(questWhUrl)}" target="_blank" rel="noopener noreferrer">Wowhead ↗</a>` : '',
      historic ? '' : `<button type="button" class="gath-card-btn" data-gath-clear-quest>Clear Quest</button>`,
      `<button type="button" class="gath-card-btn" data-open-report-issue data-correction-entity="quest-${escape(String(questId))}" data-correction-edition="${info.id}">${escape(tr('Report a correction'))}</button>`,
    ].filter(Boolean);

    activeHit = { kind: 'quest-dossier', key: `quest:${questId}`, questId, zoneId: qZoneId };
    nodeCardEl.classList.add('is-quest-dossier');
    nodeCardEl.style.setProperty('--cat-color', '#ffd84d');
    nodeCardEl.style.setProperty('--cat-bg', '#2e2208');
    nodeCardEl.innerHTML = `
      <div class="gath-card-head">
        <span class="gath-card-ico">${wowIconHtml(atlas, 'poi_quest', 24)}</span>
        <div class="gath-card-titles">
          <div class="gath-card-title-row">
            <h4>${escape(quest.n)}</h4>
            ${historic ? '' : factionPillHtml(quest.f, 'Both Factions')}
          </div>
          <p>${historic ? `${escape(questCopy.historic)} · ${escape(info.label)}`
            : `${escape(zoneName)}${quest.l ? ` · Level ${quest.l}` : ''}${quest.r ? ` (Req ${quest.r})` : ''}`}</p>
        </div>
        <button type="button" class="gath-card-close" data-gath-card-close aria-label="Close">×</button>
      </div>
      <div class="gath-card-body">
        ${availabilityNote ? `<p class="gath-qd-note">${escape(availabilityNote)}</p>` : ''}
        ${historic ? '' : metaStripHtml + flowHtml + objectivesHtml}
        ${!historic && showDescSummary ? `<div class="gath-qd-desc"><span class="gath-qd-desc-label">Objective</span>${escape(quest.d)}</div>` : ''}
        ${storyHtml ? `<div class="gath-qd-story">${storyHtml}</div>` : ''}
        ${historic ? '' : deliveryNote + chainHtml}
      </div>
      <div class="${actionGridClass(qdActions.length)}">
        ${qdActions.join('')}
      </div>
    `;
    nodeCardEl.dataset.way = wayScript;
    nodeCardEl.dataset.zoneId = qZoneId;
    nodeCardEl.dataset.nodeId = '';
    nodeCardEl.dataset.zoneName = zoneName;
    positionCard(clientX, clientY);
    commit({ keepNodeCard: true });
    if (!historic && navigate && qZoneId && (state.city || state.zone) !== qZoneId) {
      onNavigateZone?.(qZoneId);
    }
  }

  function showNodeCard(hit, clientX, clientY) {
    if (!nodeCardEl || !hit) return;
    questRequest++;
    activeHit = hit;
    nodeCardEl.classList.remove('is-quest-dossier');
    const atlas = getCachedIconAtlas();
    const coordStr = `${(hit.ux * 100).toFixed(1)}, ${(hit.uy * 100).toFixed(1)}`;
    const info = shardForState(state.edition, state.expansion);
    const shard = getCachedShard(info.id);
    const questShard = getCachedQuestShard(info.id);

    if (hit.kind === 'quest-npc') {
      showQuestDossier(hit.questId, clientX, clientY);
      return;
    }

    if (hit.kind === 'quest-objective') {
      const obj = hit.objective;
      const quest = hit.quest;
      const targetName = obj.src && obj.src !== obj.n ? `${obj.src} (${obj.n})` : obj.n;
      const wayCmd = `${hit.mapId ? `/way #${hit.mapId}` : '/way'} ${coordStr.replace(',', '')} ${targetName}`;
      const objWhKind = obj.id != null ? objWowheadKind(obj.k) : '';
      const objWhUrl = objWhKind ? wowheadUrl(objWhKind, obj.id, state.edition, state.expansion) : '';
      const acts = [
        `<button type="button" class="gath-card-btn is-primary" data-gath-card-copy>Copy /way</button>`,
        obj.m3d ? `<button type="button" class="gath-card-btn is-3d" data-gath-inspect-3d="${escape(obj.m3d)}" data-gath-3d-title="${escape(obj.src || obj.n)}" data-gath-3d-sub="${escape(quest.n)}">◈ 3D Model</button>` : '',
        objWhUrl ? `<a class="gath-card-btn is-wh" href="${escape(objWhUrl)}" target="_blank" rel="noopener noreferrer">Wowhead ↗</a>` : '',
        `<button type="button" class="gath-card-btn" data-gath-open-quest="${escape(String(hit.questId))}">Quest Dossier</button>`,
      ].filter(Boolean);
      nodeCardEl.style.setProperty('--cat-color', '#ff5d6c');
      nodeCardEl.style.setProperty('--cat-bg', '#320b12');
      nodeCardEl.innerHTML = `
        <div class="gath-card-head">
          <span class="gath-card-ico">${wowIconHtml(atlas, 'poi_quest', 24)}</span>
          <div class="gath-card-titles">
            <h4>${escape(obj.src || obj.n)}</h4>
            <p>Quest Objective · ${escape(quest.n)}</p>
          </div>
          <button type="button" class="gath-card-close" data-gath-card-close aria-label="Close">×</button>
        </div>
        <div class="gath-card-body">
          <div class="gath-card-meta">
            <span>Coords <strong>${coordStr}</strong></span>
            <span>Target <strong>${escape(obj.n)}</strong></span>
          </div>
          <code class="gath-card-way">${escape(wayCmd)}</code>
        </div>
        <div class="${actionGridClass(acts.length)}">
          ${acts.join('')}
        </div>
      `;
      nodeCardEl.dataset.way = wayCmd;
      positionCard(clientX, clientY);
      onStateChange();
      return;
    }

    if (hit.kind === 'node') {
      const meta = hit.meta;
      const cat = GATHERING_CAT_BY_ID.get(meta.cat);
      let sameCount = 0;
      const zNodes = shard?.zones?.[hit.zoneId]?.nodes;
      if (zNodes) {
        for (let i = 0; i < zNodes.length; i += 3) if (zNodes[i] === hit.nodeId) sameCount++;
      }
      const isIsolated = state.gathering.nodeId != null && Number(state.gathering.nodeId) === Number(hit.nodeId);
      const wayCmd = formatSingleWaypoint({ x: hit.ux, y: hit.uy, mapId: hit.mapId, meta });

      nodeCardEl.style.setProperty('--cat-color', cat?.color || '#58df7c');
      nodeCardEl.style.setProperty('--cat-bg', cat?.bg || '#10351f');
      nodeCardEl.innerHTML = `
        <div class="gath-card-head">
          <span class="gath-card-ico">${wowIconHtml(atlas, nodeIconKey(atlas, hit.nodeId, meta.cat), 24, CATEGORY_SVG[meta.cat])}</span>
          <div class="gath-card-titles">
            <h4>${escape(meta.name)}${meta.rare ? ' <span class="gath-rare-star">★</span>' : ''}</h4>
            <p>${escape(cat?.label || meta.cat)} · ${escape(hit.zoneName)}</p>
          </div>
          <button type="button" class="gath-card-close" data-gath-card-close aria-label="Close">×</button>
        </div>
        <div class="gath-card-body">
          <div class="gath-card-meta">
            <span>Coords <strong>${coordStr}</strong></span>
            ${meta.skill != null ? `<span>Skill <strong>${meta.skill}+</strong></span>` : ''}
            <span><strong>${sameCount}</strong> in zone</span>
          </div>
          <code class="gath-card-way">${escape(wayCmd)}</code>
        </div>
        <div class="gath-card-actions">
          <button type="button" class="gath-card-btn is-primary" data-gath-card-copy>Copy /way</button>
          <button type="button" class="gath-card-btn" data-gath-card-isolate>${isIsolated ? 'Show all' : 'Only this'}</button>
          <button type="button" class="gath-card-btn" data-gath-card-loop>Route &amp; copy</button>
        </div>
      `;
      nodeCardEl.dataset.way = wayCmd;
      nodeCardEl.dataset.zoneId = hit.zoneId;
      nodeCardEl.dataset.nodeId = String(hit.nodeId);
      nodeCardEl.dataset.zoneName = hit.zoneName;
    } else if (hit.kind === 'poi') {
      const poi = hit.poi;
      const pType = poi.t || poi.cat;
      const pSub = poi.s || poi.sub || '';
      const pName = poi.n || poi.name || 'NPC';
      const pFac = poi.f || poi.fac || 'N';
      const pLvl = poi.l ?? poi.level ?? '';
      const pQuests = poi.q || poi.quests || null;
      const pM3d = poi.m3d || null;
      const pId = poi.id ?? null;
      const cat = POI_CAT_BY_ID.get(pType);
      const baseRole = cat?.label || pType;
      const roleLabel =
        pType === 'class-trainer' && pSub ? `${pSub[0].toUpperCase()}${pSub.slice(1)} Trainer`
        : pType === 'prof-trainer' && pSub ? `${pSub[0].toUpperCase()}${pSub.slice(1)} Trainer`
        : pSub && pSub.toLowerCase() !== baseRole.toLowerCase() ? `${baseRole} · ${pSub}`
        : baseRole;
      const wayCmd = `${hit.mapId ? `/way #${hit.mapId}` : '/way'} ${coordStr.replace(',', '')} ${pName}`;
      const whKind = POI_OBJECT_TYPES.has(pType) ? 'object' : 'npc';
      const whHref = pId != null ? wowheadUrl(whKind, pId, state.edition, state.expansion) : '';
      const whLabel = whKind === 'npc' && !pM3d ? 'Wowhead 3D ↗' : 'Wowhead ↗';

      const questsHtml = pQuests?.length ? `
        <div class="gath-card-quests">
          <div class="gath-card-quests-head">Quests (${pQuests.length})</div>
          <ul>${pQuests.map(([qn, ql, qid, qf]) => {
            const qRec = qid != null && questShard ? getQuestById(questShard, qid) : null;
            const historic = questAvailabilityFor(info.id, qid).status === 'historic';
            const detail = historic ? questAvailabilityCopy(localeFromPath()).historic : ql ? `L${ql}` : '';
            const qFac = factionMeta(qf || qRec?.f || pFac, 'Both Factions');
            const facDot = `<span class="gath-fac-dot ${qFac.cls}" title="${qFac.label}">${qFac.code}</span>`;
            return qid != null
              ? `<li><button type="button" class="gath-quest-link" data-gath-open-quest="${escape(String(qid))}"><span class="gath-quest-link-main">${facDot}<span>${escape(qn)}</span></span><small>${escape(detail)} ▸</small></button></li>`
              : `<li><span class="gath-quest-link-main">${facDot}<span>${escape(qn)}</span></span>${ql ? `<small>Lvl ${ql}</small>` : ''}</li>`;
          }).join('')}</ul>
        </div>
      ` : '';

      const poiActions = [
        `<button type="button" class="gath-card-btn is-primary" data-gath-card-copy>Copy /way</button>`,
        pM3d ? `<button type="button" class="gath-card-btn is-3d" data-gath-inspect-3d="${escape(pM3d)}" data-gath-3d-title="${escape(pName)}" data-gath-3d-sub="${escape(roleLabel)} · ${escape(hit.zoneName)}">◈ 3D Model</button>` : '',
        whHref ? `<a class="gath-card-btn is-wh" href="${escape(whHref)}" target="_blank" rel="noopener noreferrer">${whLabel}</a>` : '',
        `<button type="button" class="gath-card-btn" data-gath-card-close>Done</button>`,
      ].filter(Boolean);

      nodeCardEl.style.setProperty('--cat-color', cat?.color || '#ffd84d');
      nodeCardEl.style.setProperty('--cat-bg', cat?.bg || '#2c2210');
      nodeCardEl.innerHTML = `
        <div class="gath-card-head">
          <span class="gath-card-ico">${wowIconHtml(atlas, poiIconKey({ t: pType, s: pSub }), 24)}</span>
          <div class="gath-card-titles">
            <div class="gath-card-title-row">
              <h4>${escape(pName)}</h4>
              ${factionPillHtml(pFac, 'Neutral')}
            </div>
            <p>${escape(roleLabel)} · ${escape(hit.zoneName)}</p>
          </div>
          <button type="button" class="gath-card-close" data-gath-card-close aria-label="Close">×</button>
        </div>
        <div class="gath-card-body">
          <div class="gath-card-meta">
            <span>Coords <strong>${coordStr}</strong></span>
            ${pLvl !== '' && pLvl != null ? `<span>Level <strong>${escape(String(pLvl))}</strong></span>` : ''}
          </div>
          ${questsHtml}
          <code class="gath-card-way">${escape(wayCmd)}</code>
        </div>
        <div class="${actionGridClass(poiActions.length)}">
          ${poiActions.join('')}
        </div>
      `;
      nodeCardEl.dataset.way = wayCmd;
      nodeCardEl.dataset.zoneId = hit.zoneId;
      nodeCardEl.dataset.nodeId = '';
      nodeCardEl.dataset.zoneName = hit.zoneName;
    } else if (hit.kind === 'item-drop') {
      const item = hit.item;
      const wayCmd = `${hit.mapId ? `/way #${hit.mapId}` : '/way'} ${coordStr.replace(',', '')} ${hit.mobName} (${item.n})`;
      const itemGuide = itemPageForId(item.id, state.edition);
      const itemWhUrl = item.id != null && !itemGuide ? wowheadUrl('item', item.id, state.edition, state.expansion) : '';
      const itemActions = [
        `<button type="button" class="gath-card-btn is-primary" data-gath-card-copy>Copy /way</button>`,
        itemGuide ? `<a class="gath-card-btn" href="${escape(itemGuide)}">Item guide</a>` : '',
        itemWhUrl ? `<a class="gath-card-btn is-wh" href="${escape(itemWhUrl)}" target="_blank" rel="noopener noreferrer">Wowhead ↗</a>` : '',
        `<button type="button" class="gath-card-btn" data-gath-clear-item>Clear drops</button>`,
      ].filter(Boolean);
      nodeCardEl.style.setProperty('--cat-color', '#c084fc');
      nodeCardEl.style.setProperty('--cat-bg', '#2a153a');
      nodeCardEl.innerHTML = `
        <div class="gath-card-head">
          <span class="gath-card-ico">${wowIconHtml(atlas, 'poi_item', 24)}</span>
          <div class="gath-card-titles">
            <h4>${escape(item.n)}</h4>
            <p>Dropped by ${escape(hit.mobName)} · ${escape(hit.zoneName)}</p>
          </div>
          <button type="button" class="gath-card-close" data-gath-card-close aria-label="Close">×</button>
        </div>
        <div class="gath-card-body">
          <div class="gath-card-meta">
            <span>Coords <strong>${coordStr}</strong></span>
            <span>Category <strong>${escape(item.c || 'Loot')}</strong></span>
          </div>
          <code class="gath-card-way">${escape(wayCmd)}</code>
        </div>
        <div class="${actionGridClass(itemActions.length)}">
          ${itemActions.join('')}
        </div>
      `;
      nodeCardEl.dataset.way = wayCmd;
    } else if (hit.kind === 'pinned') {
      const p = hit.pinned;
      const wayCmd = `${hit.mapId ? `/way #${hit.mapId}` : '/way'} ${coordStr.replace(',', '')} ${p.label}`;
      nodeCardEl.style.setProperty('--cat-color', '#ffd84d');
      nodeCardEl.style.setProperty('--cat-bg', '#2d2310');
      nodeCardEl.innerHTML = `
        <div class="gath-card-head">
          <span class="gath-card-ico">${wowIconHtml(atlas, p.iconKey || 'poi_quest', 24)}</span>
          <div class="gath-card-titles">
            <h4>${escape(p.label)}</h4>
            <p>${escape(p.sub || hit.zoneName)}</p>
          </div>
          <button type="button" class="gath-card-close" data-gath-card-close aria-label="Close">×</button>
        </div>
        <div class="gath-card-body">
          <div class="gath-card-meta">
            <span>Coords <strong>${coordStr}</strong></span>
          </div>
          <code class="gath-card-way">${escape(wayCmd)}</code>
        </div>
        <div class="gath-card-actions gath-card-actions--2">
          <button type="button" class="gath-card-btn is-primary" data-gath-card-copy>Copy /way</button>
          <button type="button" class="gath-card-btn" data-gath-clear-pin>Unpin</button>
        </div>
      `;
      nodeCardEl.dataset.way = wayCmd;
    }

    positionCard(clientX, clientY);
    onStateChange();
  }

  function closeNodeCard() {
    questRequest++;
    if (!nodeCardEl) return;
    const wasOpen = !nodeCardEl.hidden || activeHit != null;
    activeHit = null;
    nodeCardEl.classList.remove('is-quest-dossier');
    nodeCardEl.hidden = true;
    if (wasOpen) onStateChange();
  }

  function getSelectedNodeKey() {
    return activeHit?.key || null;
  }

  // Clicking the top-right Resources pill opens the left sidebar directly onto the Resources tab!
  toggleBtn?.addEventListener('click', () => {
    onOpenSidebarTab?.();
    ensureLoaded(true);
  });

  // Panel click delegation
  panelEl?.addEventListener('click', async event => {
    if (event.target.closest('[data-gath-retry]')) {
      ensureLoaded(true);
      return;
    }
    const secToggle = event.target.closest('[data-gath-sec-toggle]');
    if (secToggle) {
      const id = secToggle.dataset.gathSecToggle;
      if (openSections.has(id)) openSections.delete(id);
      else openSections.add(id);
      renderPanel();
      return;
    }

    const secEye = event.target.closest('[data-gath-sec-eye]');
    if (secEye) {
      const id = secEye.dataset.gathSecEye;
      if (['herb', 'mine', 'fish', 'treasure', 'gas'].includes(id)) {
        const nextOn = !(state.gathering.enabled && state.gathering.categories[id]);
        if (nextOn && !state.gathering.enabled) {
          for (const k of Object.keys(state.gathering.categories)) state.gathering.categories[k] = false;
        }
        state.gathering.enabled = true;
        isolateNode(null);
        state.gathering.categories[id] = nextOn;
        if (!Object.values(state.gathering.categories).some(Boolean)) state.gathering.enabled = false;
      } else if (id === 'general') {
        const anyOn = GENERAL_POI_LIST.some(p => state.gathering.poiCategories[p.id]);
        for (const p of GENERAL_POI_LIST) state.gathering.poiCategories[p.id] = !anyOn;
      } else if (id === 'class-trainer') {
        state.gathering.poiCategories['class-trainer'] = !state.gathering.poiCategories['class-trainer'];
        state.gathering.classTrainers = {};
      } else if (id === 'prof-trainer') {
        state.gathering.poiCategories['prof-trainer'] = !state.gathering.poiCategories['prof-trainer'];
        state.gathering.profTrainers = {};
      } else if (id === 'items') {
        state.gathering.activeItemId = null;
      } else if (id === 'quests') {
        state.gathering.activeQuestId = null;
        if (activeHit?.kind === 'quest-dossier') closeNodeCard();
      }
      await ensureLoaded(false);
      commit();
      return;
    }

    if (event.target.closest('[data-gath-clear-all]')) {
      state.gathering.enabled = false;
      isolateNode(null);
      state.gathering.activeItemId = null;
      state.gathering.activeQuestId = null;
      state.gathering.pinnedSearch = null;
      state.gathering.showRoute = false;
      state.gathering.hoveredNodeId = null;
      for (const k of Object.keys(state.gathering.poiCategories)) state.gathering.poiCategories[k] = false;
      state.gathering.classTrainers = {};
      state.gathering.profTrainers = {};
      commit();
      return;
    }

    const openQuestBtn = event.target.closest('[data-gath-open-quest]');
    if (openQuestBtn) {
      const qid = openQuestBtn.dataset.gathOpenQuest;
      await showQuestDossier(qid, null, null, { navigate: true });
      return;
    }

    if (event.target.closest('[data-gath-clear-quest]')) {
      state.gathering.activeQuestId = null;
      if (activeHit?.kind === 'quest-dossier') closeNodeCard();
      commit();
      return;
    }

    const travelModeBtn = event.target.closest('[data-gath-travel-mode]');
    if (travelModeBtn) {
      state.gathering.travelMode = travelModeBtn.dataset.gathTravelMode || 'auto';
      commit();
      return;
    }

    const facBtn = event.target.closest('[data-gath-faction]');
    if (facBtn) {
      state.gathering.poiFaction = facBtn.dataset.gathFaction;
      commit();
      return;
    }

    const poiBtn = event.target.closest('[data-gath-poi]');
    if (poiBtn) {
      const pid = poiBtn.dataset.gathPoi;
      state.gathering.poiCategories[pid] = !state.gathering.poiCategories[pid];
      await ensureLoaded(false);
      commit();
      return;
    }

    const clsBtn = event.target.closest('[data-gath-class]');
    if (clsBtn) {
      const cid = clsBtn.dataset.gathClass;
      const wasAll = state.gathering.poiCategories['class-trainer'] && !Object.values(state.gathering.classTrainers || {}).some(Boolean);
      if (wasAll) {
        state.gathering.classTrainers = { [cid]: true };
      } else {
        state.gathering.classTrainers = { ...(state.gathering.classTrainers || {}), [cid]: !state.gathering.classTrainers?.[cid] };
        state.gathering.poiCategories['class-trainer'] = Object.values(state.gathering.classTrainers).some(Boolean);
      }
      await ensureLoaded(false);
      commit();
      return;
    }

    const profBtn = event.target.closest('[data-gath-prof]');
    if (profBtn) {
      const pid = profBtn.dataset.gathProf;
      const wasAll = state.gathering.poiCategories['prof-trainer'] && !Object.values(state.gathering.profTrainers || {}).some(Boolean);
      if (wasAll) {
        state.gathering.profTrainers = { [pid]: true };
      } else {
        state.gathering.profTrainers = { ...(state.gathering.profTrainers || {}), [pid]: !state.gathering.profTrainers?.[pid] };
        state.gathering.poiCategories['prof-trainer'] = Object.values(state.gathering.profTrainers).some(Boolean);
      }
      await ensureLoaded(false);
      commit();
      return;
    }

    const itemBtn = event.target.closest('[data-gath-item]');
    if (itemBtn) {
      const iid = Number(itemBtn.dataset.gathItem);
      state.gathering.activeItemId = state.gathering.activeItemId === iid ? null : iid;
      await ensureLoaded(false);
      commit();
      return;
    }

    if (event.target.closest('[data-gath-rare]')) {
      state.gathering.enabled = true;
      state.gathering.rareOnly = !state.gathering.rareOnly;
      isolateNode(null);
      await ensureLoaded(false);
      commit();
      return;
    }

    if (event.target.closest('[data-gath-route]')) {
      state.gathering.showRoute = !state.gathering.showRoute;
      if (state.gathering.showRoute && !state.gathering.enabled) {
        state.gathering.enabled = true;
      }
      if (state.gathering.showRoute && state.gathering.nodeId != null) isolateNode(state.gathering.nodeId);
      await ensureLoaded(false);
      commit();
      return;
    }

    const rtTarget = event.target.closest('[data-gath-route-target]');
    if (rtTarget) {
      const t = rtTarget.dataset.gathRouteTarget;
      state.gathering.routeTarget = t;
      state.gathering.showRoute = true;
      state.gathering.enabled = true;
      state.gathering.nodeId = null;
      if (t === 'herb' || t === 'mine' || t === 'fish') state.gathering.categories[t] = true;
      if (t === 'herb+mine') { state.gathering.categories.herb = true; state.gathering.categories.mine = true; }
      commit();
      return;
    }

    const rtDensity = event.target.closest('[data-gath-route-density]');
    if (rtDensity) {
      state.gathering.routeDensity = rtDensity.dataset.gathRouteDensity;
      commit();
      return;
    }

    const routeNodeBtn = event.target.closest('[data-gath-route-node]');
    if (routeNodeBtn) {
      const nid = Number(routeNodeBtn.dataset.gathRouteNode);
      state.gathering.enabled = true;
      state.gathering.nodeId = nid;
      state.gathering.showRoute = true;
      state.gathering.routeTarget = `node:${nid}`;
      await ensureLoaded(false);
      commit();
      return;
    }

    if (event.target.closest('[data-gath-skill-reset]')) {
      state.gathering.maxSkill = null;
      commit();
      return;
    }
    if (event.target.closest('[data-gath-clear-node]')) {
      isolateNode(null);
      commit();
      return;
    }
    if (event.target.closest('[data-gath-clear-item]')) {
      state.gathering.activeItemId = null;
      commit();
      return;
    }
    if (event.target.closest('[data-gath-clear-pin]')) {
      state.gathering.pinnedSearch = null;
      commit();
      return;
    }

    const nodeBtn = event.target.closest('[data-gath-node]');
    if (nodeBtn) {
      const nid = Number(nodeBtn.dataset.gathNode);
      state.gathering.enabled = true;
      state.gathering.hoveredNodeId = null;
      isolateNode(state.gathering.nodeId === nid ? null : nid);
      await ensureLoaded(false);
      commit();
      return;
    }

    const copyBtn = event.target.closest('[data-gath-copy-route]');
    if (copyBtn && !copyBtn.disabled) {
      const info = shardForState(state.edition, state.expansion);
      const shard = getCachedShard(info.id);
      const catalog = getCachedCatalog();
      const { focusedZoneId, scopeLabel } = getScopedZoneIds(state, shard, getCachedPoiShard(info.id), getCachedQuestShard(info.id));
      if (!focusedZoneId || !shard || !catalog) return;
      const plan = resolveRoutePlan(shard, catalog, focusedZoneId, state.gathering);
      const geom = resolveRouteGeometry(plan, state, focusedZoneId);
      const stops = geom?.orderedStops?.length ? geom.orderedStops : plan.loop;
      const text = formatTomTomRoute(stops, `${scopeLabel} · ${plan.label}`, plan.stopLimit, { preserveOrder: true });
      await copyWaypoints(copyBtn, text, `✓ Copied ${stops.length} /way!`);
      return;
    }
  });

  panelEl?.addEventListener('change', event => {
    if (event.target.closest('[data-gath-skill]')) {
      commit();
      return;
    }
    const sel = event.target.closest('[data-gath-route-select]');
    if (sel) {
      const val = sel.value;
      state.gathering.routeTarget = val;
      state.gathering.showRoute = true;
      state.gathering.enabled = true;
      if (val.startsWith('node:')) {
        state.gathering.nodeId = Number(val.slice(5));
      } else {
        state.gathering.nodeId = null;
      }
      commit();
    }
  });

  panelEl?.addEventListener('pointerover', event => {
    const nodeBtn = event.target.closest('[data-gath-node]');
    const nextHover = nodeBtn ? Number(nodeBtn.dataset.gathNode) : null;
    if (nextHover !== state.gathering.hoveredNodeId) {
      state.gathering.hoveredNodeId = nextHover;
      if (isGatheringActive(state.gathering)) onStateChange();
    }
  });
  panelEl?.addEventListener('pointerleave', () => {
    if (state.gathering.hoveredNodeId != null) {
      state.gathering.hoveredNodeId = null;
      if (isGatheringActive(state.gathering)) onStateChange();
    }
  });

  panelEl?.addEventListener('input', event => {
    const search = event.target.closest('[data-gath-search]');
    if (search) {
      if (event.isComposing) return;
      state.gathering.query = search.value;
      renderPanel();
      onStateChange();
      return;
    }
    const skill = event.target.closest('[data-gath-skill]');
    if (skill) {
      const val = Number(skill.value);
      const max = Number(skill.max);
      state.gathering.maxSkill = val >= max ? null : val;
      state.gathering.enabled = true;
      const label = panelEl.querySelector('.gath-skill-val');
      if (label) label.textContent = val >= max ? 'All levels' : `≤ ${val}`;
      onStateChange();
    }
  });

  nodeCardEl?.addEventListener('click', async event => {
    if (event.target.closest('[data-gath-card-close]')) {
      closeNodeCard();
      return;
    }
    const inspect3dBtn = event.target.closest('[data-gath-inspect-3d]');
    if (inspect3dBtn) {
      const slug = inspect3dBtn.dataset.gathInspect3d;
      if (slug && typeof onInspect3D === 'function') {
        onInspect3D({
          showcaseSlug: slug,
          title: inspect3dBtn.dataset.gath3dTitle || slug,
          subtitle: inspect3dBtn.dataset.gath3dSub || '',
          kicker: 'World Character · 3D',
          lighting: 'gold',
        });
      }
      return;
    }
    const openQuestBtn = event.target.closest('[data-gath-open-quest]');
    if (openQuestBtn) {
      const qid = openQuestBtn.dataset.gathOpenQuest;
      const rect = nodeCardEl.getBoundingClientRect();
      await showQuestDossier(qid, rect.left > 0 ? rect.left - 14 : null, rect.top > 0 ? rect.top + 80 : null);
      return;
    }
    if (event.target.closest('[data-gath-clear-quest]')) {
      state.gathering.activeQuestId = null;
      closeNodeCard();
      commit();
      return;
    }
    const copyQuestBtn = event.target.closest('[data-gath-copy-quest-ways]');
    if (copyQuestBtn) {
      const info = shardForState(state.edition, state.expansion);
      if (questAvailabilityFor(info.id, activeHit?.questId).status === 'historic') return;
      const quest = getQuestById(getCachedQuestShard(info.id), activeHit?.questId);
      const wayScript = formatQuestWaypoints(quest, null, zoneId => gatheringMapId(info.id, zoneId));
      await copyWaypoints(copyQuestBtn, wayScript, '✓ Copied Quest /way!');
      return;
    }
    if (event.target.closest('[data-gath-clear-item]')) {
      state.gathering.activeItemId = null;
      closeNodeCard();
      commit();
      return;
    }
    if (event.target.closest('[data-gath-clear-pin]')) {
      state.gathering.pinnedSearch = null;
      closeNodeCard();
      commit();
      return;
    }
    const copyOne = event.target.closest('[data-gath-card-copy]');
    if (copyOne) {
      await copyWaypoints(copyOne, nodeCardEl.dataset.way || '', '✓ Copied!');
      return;
    }
    const isolateBtn = event.target.closest('[data-gath-card-isolate]');
    if (isolateBtn) {
      const nid = Number(nodeCardEl.dataset.nodeId);
      isolateNode(state.gathering.nodeId === nid ? null : nid);
      isolateBtn.textContent = state.gathering.nodeId === nid ? 'Show all' : 'Only this';
      commit({ keepNodeCard: true });
      return;
    }
    const loopBtn = event.target.closest('[data-gath-card-loop]');
    if (loopBtn) {
      const nid = Number(nodeCardEl.dataset.nodeId);
      const zoneId = nodeCardEl.dataset.zoneId;
      const zoneName = nodeCardEl.dataset.zoneName;
      const info = shardForState(state.edition, state.expansion);
      const shard = getCachedShard(info.id);
      const catalog = getCachedCatalog();
      if (!shard || !catalog) return;
      state.gathering.nodeId = nid;
      state.gathering.showRoute = true;
      state.gathering.routeTarget = `node:${nid}`;
      const plan = resolveRoutePlan(shard, catalog, zoneId, state.gathering);
      const geom = resolveRouteGeometry(plan, state, zoneId);
      const stops = geom?.orderedStops?.length ? geom.orderedStops : plan.loop;
      const text = formatTomTomRoute(stops, `${zoneName} · ${plan.label}`, plan.stopLimit, { preserveOrder: true });
      const copying = copyWaypoints(loopBtn, text, `✓ ${stops.length} stops!`);
      commit({ keepNodeCard: true });
      await copying;
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || document.querySelector?.('dialog[open]')) return;
    if (nodeCardEl && !nodeCardEl.hidden) event.preventDefault();
    closeNodeCard();
  });

  globalThis.window?.addEventListener('resize', () => {
    if (nodeCardEl && !nodeCardEl.hidden) positionCard(null, null);
  });

  function onMapSelectNode(hit, clientX, clientY) {
    if (!hit) {
      closeNodeCard();
      return;
    }
    if (hit.kind === 'cluster') {
      closeNodeCard();
      onNavigateZone?.(hit.zoneId);
      return;
    }
    showNodeCard(hit, clientX, clientY);
  }

  function applyFinderSelection(discovery) {
    if (!discovery) return;
    closeNodeCard();
    ensureLoaded(false);
    if (discovery.kind === 'quest') {
      const { id } = shardForState(state.edition, state.expansion);
      const historic = questAvailabilityFor(id, discovery.questId).status === 'historic';
      state.gathering.activeQuestId = historic ? null : discovery.questId;
      state.gathering.pinnedSearch = null;
      openSections.add('quests');
      commit({ keepNodeCard: true });
      if (!historic && discovery.zoneId) onNavigateZone?.(discovery.zoneId);
      showQuestDossier(discovery.questId);
      return;
    }
    if (discovery.kind === 'node') {
      state.gathering.enabled = true;
      isolateNode(discovery.nodeId);
      state.gathering.pinnedSearch = null;
      state.gathering.activeItemId = null;
      openSections.add(discovery.meta?.cat || 'herb');
    } else if (discovery.kind === 'item') {
      state.gathering.activeItemId = discovery.itemId;
      state.gathering.pinnedSearch = null;
      openSections.add('items');
    } else if (discovery.kind === 'poi') {
      const poi = discovery.poi;
      state.gathering.pinnedSearch = {
        key: `pin:${discovery.zoneId}:${poi.n}:${poi.x}:${poi.y}`,
        label: discovery.questName ? `${discovery.questName} (${poi.n})` : poi.n,
        sub: `${discovery.zoneName}`,
        zoneId: discovery.zoneId,
        mapId: discovery.mapId,
        x: poi.x / 1000,
        y: poi.y / 1000,
        ux: poi.x / 1000,
        uy: poi.y / 1000,
        iconKey: poiIconKey(poi),
      };
    }
    commit({ keepNodeCard: true });
    if (discovery.zoneId) onNavigateZone?.(discovery.zoneId);
  }

  async function restoreLinkedQuest(questId, isCurrent) {
    if (linkedQuestId != null && linkedQuestId !== questId) {
      const previousId = linkedQuestId;
      linkedQuestId = null;
      const hasOverlay = state.gathering.activeQuestId === previousId;
      if (hasOverlay) state.gathering.activeQuestId = null;
      if (activeHit?.key === `quest:${previousId}`) closeNodeCard();
      if (hasOverlay) commit();
    }
    if (questId == null) return;

    const request = ++questRequest;
    const { id } = shardForState(state.edition, state.expansion);
    const quests = getCachedQuestShard(id) || await loadQuestShard(id).catch(() => null);
    if (request !== questRequest || !isCurrent() || shardForState(state.edition, state.expansion).id !== id) return;
    if (!getQuestById(quests, questId)) return;

    linkedQuestId = questId;
    applyFinderSelection({ kind: 'quest', questId });
  }

  function sync() {
    const gs = state.gathering;
    const info = shardForState(state.edition, state.expansion);
    const era = `${state.edition}/${state.expansion?.id || state.expansion || ''}`;
    const currentPlace = state.city || state.zone;
    let needsRefresh = false;
    const place = currentPlace || state.region;
    if (lastEra !== null && era !== lastEra) {
      linkedQuestId = null;
      isolateNode(null);
      gs.hoveredNodeId = null;
      gs.activeQuestId = null;
      gs.activeItemId = null;
      gs.pinnedSearch = null;
      closeNodeCard();
      needsRefresh = true;
    } else if (lastEra !== null && place !== lastPlace) {
      if (activeHit && activeHit.zoneId !== place) closeNodeCard();
      else if (!activeHit) questRequest++;
    }
    lastEra = era;
    lastPlace = place;
    if (gs.maxSkill != null && (!info.supportsSkillFilter || gs.maxSkill >= info.skillCap)) {
      gs.maxSkill = null;
      needsRefresh = true;
    }
    renderToggle();
    if ((isGatheringActive(gs) || state.tab === 'resources') && !failedShards.has(info.id)) {
      ensureLoaded(false);
    }
    if (state.tab === 'resources') {
      renderPanel();
    }
    if (needsRefresh) onStateChange();
  }

  function buildLoreResourcesHtml(placeId) {
    if (!placeId) return '';
    const info = shardForState(state.edition, state.expansion);
    const shard = getCachedShard(info.id);
    const catalog = getCachedCatalog();
    const atlas = getCachedIconAtlas();
    if (!shard || !catalog) {
      ensureLoaded(false);
      return '';
    }
    if (!shard.zones?.[placeId]?.nodes?.length) return '';
    const summary = summarizeResources(shard, catalog, [placeId], null);
    if (!summary.allTotal) return '';
    const topItems = summary.items.slice(0, 12);
    return `
      <details class="lore-gathering-box" open>
        <summary class="lore-gathering-summary">
          <span>Gathering Resources</span>
          <small>${summary.allTotal.toLocaleString()} nodes · ${escape(info.label)}</small>
        </summary>
        <div class="lore-gathering-chips">
          ${topItems.map(it => {
            const c = GATHERING_CAT_BY_ID.get(it.cat);
            return `<button type="button" class="lore-gath-chip" data-lore-gather-node="${it.nodeId}" style="--cat-color:${c?.color || '#58df7c'}">
              ${wowIconHtml(atlas, nodeIconKey(atlas, it.nodeId, it.cat), 16, CATEGORY_SVG[it.cat])}
              <span>${escape(it.name)}</span>
              <small>${it.count}</small>
            </button>`;
          }).join('')}
        </div>
        <button type="button" class="lore-gath-show-all" data-lore-gather-all>Show all resources on map</button>
      </details>
    `;
  }

  return {
    sync,
    ensureLoaded,
    renderPanel,
    renderToggle,
    onMapSelectNode,
    showQuestDossier,
    closeNodeCard,
    getSelectedNodeKey,
    buildLoreResourcesHtml,
    applyFinderSelection,
    restoreLinkedQuest,
  };
}
