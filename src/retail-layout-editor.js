import { chartPoint, chartRect, localZoneChart, regionChart, worldChart, zoneTargets } from './map-projection.js';
import { textureBounds } from './sphere.js';
import { darkmoonIsland, telAbim, wanderingIsle } from './azeroth-islands.js';
import { nazjatarRegion } from './nazjatar-layout.js';
import { islandExpeditions } from './island-expeditions.js';
import { maelstromRegion } from './retail-maelstrom.js';

export const editableRetailRegions = [
  'kalimdor', 'eastern-kingdoms', 'northrend', 'pandaria', 'broken-isles', 'kul-tiras',
  'zandalar', 'dragon-isles', 'khaz-algar',
];
export const editableGoblinIslands = ['kezan', 'the-lost-isles'];
const anchoredIslands = [darkmoonIsland, wanderingIsle, nazjatarRegion, ...islandExpeditions].filter(island => island.anchor);
const movableIslands = [...anchoredIslands.map(({ id }) => id), telAbim.id];
export const editableRetailPlaces = [...editableRetailRegions, ...editableGoblinIslands, ...movableIslands];
export const placementScaleLimit = [.45, 1.75];

export const defaultRetailLayout = 'lore';
const preference = 'azeroth-atlas-retail-placement';
const orientationPreference = 'azeroth-atlas-retail-layout';
const unsavedPlacements = new Map();
const defaultSetting = { offset: [0, 0], scale: 1 };
const cartographicPlacements = {
  kalimdor: [-166.68178, -84.43267, 1],
  'eastern-kingdoms': [149.16722, -9.96721, 1.1],
  northrend: [-1.01706, 7.22852, 1],
  pandaria: [-169.92003, 8.66142, .9],
  'broken-isles': [58.42634, 21.41755, .8],
  'kul-tiras': [89.57367, -26.50494, .8],
  zandalar: [79.81469, 64.54124, .8],
  'dragon-isles': [142.08917, -87.96073, .8],
  'khaz-algar': [-144.39595, -126.82532, .95],
};

// The Lore baseline began with Chronicle and Vindicaar references, then
// received its own coordinates and scales through the placement editor.
const lorePlacements = {
  kalimdor: [-116.21798, -30.11418, 1.03],
  'eastern-kingdoms': [-103.96224, 51.68007, 1.12],
  northrend: [-4.997338, 2.0223, 1.01],
  pandaria: [-216.768, 7.65, .47],
  'broken-isles': [15.18024, -10.50185, .46],
  'kul-tiras': [-130.82972, 78.29728, .45],
  zandalar: [-145.16093, 65.52811, .45],
  'dragon-isles': [-48.16909, -6.26922, .45],
  'khaz-algar': [-41.29266, -96.42745, .92],
};

function pivotFor(region) {
  return region.surface?.anchor || region.layoutAnchor || region.anchor;
}

function setting(value) {
  return Array.isArray(value) ? { offset: value, scale: 1 } : value || defaultSetting;
}

export function retailPlacementDefaults(layout) {
  const placements = layout === 'lore' ? lorePlacements : cartographicPlacements;
  return { ...Object.fromEntries([...movableIslands, ...editableGoblinIslands].map(id => [id, defaultSetting])),
    ...Object.fromEntries(Object.entries(placements)
    .map(([id, [x, y, scale]]) => [id, { offset: [x, y], scale }])) };
}

export function readRetailLayout() {
  try { return localStorage.getItem(orientationPreference) === 'cartographic' ? 'cartographic' : defaultRetailLayout; }
  catch { return defaultRetailLayout; }
}

export function saveRetailLayout(layout) {
  try { localStorage.setItem(orientationPreference, layout); }
  catch { /* The layout switch still works for the current session. */ }
}

export function readRetailPlacement(layout) {
  const unsaved = unsavedPlacements.get(layout);
  if (unsaved?.reset) return { ...unsaved.changes };

  let saved = {};
  try {
    const raw = localStorage.getItem(preference + '/' + layout) ||
      (layout === 'cartographic' ? localStorage.getItem(preference) : null);
    const stored = JSON.parse(raw || '{}');
    saved = Object.fromEntries(editableRetailPlaces.flatMap(id => {
      const value = setting(stored?.[id]);
      return stored?.[id] && Array.isArray(value.offset) && value.offset.length === 2 &&
        value.offset.every(Number.isFinite) && Number.isFinite(value.scale) && value.scale >= placementScaleLimit[0] &&
        value.scale <= placementScaleLimit[1] ? [[id, value]] : [];
    }));
  } catch { /* Fall back to edits made in this tab. */ }
  return { ...saved, ...unsaved?.changes };
}

export function saveRetailPlacement(layout, changes, { merge = false } = {}) {
  const draft = merge ? { ...readRetailPlacement(layout), ...changes } : changes;
  try {
    localStorage.setItem(preference + '/' + layout, JSON.stringify(draft));
    unsavedPlacements.delete(layout);
  } catch {
    // Keep only this tab's pending changes so other tabs' edits still survive a retry.
    const previous = merge ? unsavedPlacements.get(layout) : null;
    unsavedPlacements.set(layout, { reset: !merge || Boolean(previous?.reset), changes: { ...previous?.changes, ...changes } });
  }
  return draft;
}

function placementParent(region) {
  return region.surfaceParent || (region.id === 'quelthalas' ? 'eastern-kingdoms' : region.id);
}

function transformPair(values, pivot, offset, scale) {
  return values?.map((value, i) => pivot[i % 2] + (value - pivot[i % 2]) * scale + offset[i % 2]);
}

function worldTransform(place, pivot, normalizedPivot) {
  const normalizedOffset = [place.offset[0] / worldChart[2], place.offset[1] / worldChart[3]];
  return {
    chart: values => transformPair(values, pivot, place.offset, place.scale),
    uv: values => transformPair(values, normalizedPivot, normalizedOffset, place.scale),
  };
}

function placedSeaIsland(island, place, layout) {
  const move = point => transformPair(point, [0, 0], [place.offset[0] / worldChart[2], place.offset[1] / worldChart[3]], 1);
  const anchor = move(island.anchor);
  const cartographicAnchor = move(island.cartographicAnchor || island.anchor);
  const active = layout === 'cartographic' ? cartographicAnchor : anchor;
  const [u, v] = active;
  const inset = .024 * place.scale;
  return { ...island, anchor, cartographicAnchor, layoutAnchor: active, placementScale: place.scale,
    placementBounds: [u - inset, v - inset, u + inset, v + inset] };
}

export function retailPlacementPlace(catalog, id) {
  if (id === telAbim.id) return catalog.telAbim || placedSeaIsland(telAbim, defaultSetting, catalog.layout);
  const region = catalog.regionById.get(id);
  if (region) return region;
  const zone = editableGoblinIslands.includes(id) && catalog.zoneById.get(id);
  if (!zone) return;
  const [x, y, width, height] = localZoneChart(maelstromRegion, zone);
  const [left, top, worldWidth, worldHeight] = worldChart;
  const [anchorX, anchorY] = chartPoint(regionChart(maelstromRegion), ...zone.anchor);
  return { ...zone, layoutAnchor: [(anchorX - left) / worldWidth, (anchorY - top) / worldHeight],
    editorRect: [x, y, width, height] };
}

function placedGoblinZone(zone, place) {
  const [, , width, height] = regionChart(maelstromRegion);
  const [dx, dy] = place.offset;
  const [x, y, endX, endY] = zone.bounds;
  const center = [(x + endX) / 2, (y + endY) / 2];
  const move = point => transformPair(point, center, [dx / width, dy / height], place.scale);
  return { ...zone, anchor: move(zone.anchor), bounds: move(zone.bounds),
    outline: zone.outline.map(ring => ring.map(move)) };
}

export function withRetailPlacement(catalog, placements, layout = defaultRetailLayout) {
  const targets = new Map(catalog.targets);
  const regions = catalog.regions.map(region => {
    if (region.seaIsland && region.anchor) return placedSeaIsland(region, setting(placements[region.id]), layout);
    const parent = catalog.regionById.get(placementParent(region));
    const place = setting(placements[parent.id]);
    if (place.scale === 1 && !place.offset.some(Boolean)) return region;
    const normalizedPivot = pivotFor(parent);
    const transform = worldTransform(place, chartPoint(worldChart, ...normalizedPivot), normalizedPivot);
    const movePath = paths => paths?.map(ring => ring.map(transform.chart));
    const moved = {
      ...region,
      originalRegion: region,
      // Source bounds stay registered to the published artwork.
      detailBounds: transform.uv(region.detailBounds || region.layoutBounds || region.bounds),
      layoutBounds: transform.uv(region.layoutBounds || region.bounds),
      layoutAnchor: transform.uv(region.layoutAnchor || region.anchor),
      flatChart: region.flatChart && [...transform.chart(region.flatChart.slice(0, 2)),
        ...region.flatChart.slice(2).map(span => span * place.scale)],
      surface: region.surface && { ...region.surface, bounds: transform.uv(region.surface.bounds),
        anchor: transform.uv(region.surface.anchor) },
    };
    targets.set(region.id, targets.get(region.id).map(target => ({
      ...target, paths: movePath(target.paths), detailPaths: movePath(target.detailPaths),
    })));
    return moved;
  });
  const movedIslands = editableGoblinIslands.some(id => {
    const place = setting(placements[id]);
    return place.scale !== 1 || place.offset.some(Boolean);
  });
  const zones = movedIslands ? catalog.zones.map(zone => editableGoblinIslands.includes(zone.id)
    ? placedGoblinZone(zone, setting(placements[zone.id])) : zone) : catalog.zones;
  if (movedIslands) {
    targets.set(maelstromRegion.id, zoneTargets(zones.filter(zone => zone.region === maelstromRegion.id && !zone.chartParent),
      regionChart(maelstromRegion)));
  }
  return { ...catalog, placement: placements, layout, regions, targets, zones,
    telAbim: placedSeaIsland(telAbim, setting(placements[telAbim.id]), layout),
    zoneById: movedIslands ? new Map(zones.map(zone => [zone.id, zone])) : catalog.zoneById,
    regionById: new Map(regions.map(region => [region.id, region])) };
}

export function placementFrame(region) {
  if (region.editorRect) return region.editorRect;
  if (region.placementBounds) return chartRect(worldChart, region.placementBounds);
  return region.surface ? chartRect(worldChart, region.surface.bounds) : regionChart(region);
}

export function constrainRetailMove(region, dx, dy) {
  const [, top, , height] = placementFrame(region);
  const [, y, , h] = textureBounds;
  return [dx, Math.max(y - top, Math.min(y + h - (top + height), dy))];
}

export function constrainRetailScale(region, currentScale, nextScale) {
  const factors = nextScale / currentScale;
  const [, top, , height] = placementFrame(region);
  const [, pivot] = chartPoint(worldChart, ...pivotFor(region));
  const [, y, , h] = textureBounds;
  const newTop = pivot + (top - pivot) * factors;
  const newHeight = height * factors;
  return Math.max(y - newTop, Math.min(y + h - newTop - newHeight, 0));
}

export function retailCoordinateExport(catalog) {
  const [x, y, width, height] = textureBounds;
  const round = value => Number(value.toFixed(5));
  const regions = [...editableRetailPlaces, 'quelthalas', 'vashjir'].flatMap(id => {
    const region = retailPlacementPlace(catalog, id);
    if (!region) return [];
    const rect = placementFrame(region);
    const [wx, wy] = chartPoint(worldChart, ...pivotFor(region));
    const { offset, scale } = setting(catalog.placement?.[placementParent(region)]);
    const longitude = (wx - x) / width * 360;
    return [{
      id,
      name: region.surface?.name || region.name,
      latitude: round(90 - (wy - y) / height * 180),
      longitude: round((longitude % 360 + 360) % 360 - 180),
      chartBounds: rect.map(round),
      offset: offset.map(round),
      scale: round(scale),
    }];
  });
  return { atlas: 'Azeroth', edition: 'retail', layout: catalog.layout || defaultRetailLayout,
    projection: 'equirectangular', regions };
}
