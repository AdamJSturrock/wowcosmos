import { chartPoint, chartRect, regionChart, worldChart } from './map-projection.js';
import { textureBounds } from './sphere.js';

export const editableRetailRegions = [
  'kalimdor', 'eastern-kingdoms', 'northrend', 'pandaria', 'broken-isles', 'kul-tiras',
  'zandalar', 'dragon-isles', 'khaz-algar',
];

const preference = 'azeroth-atlas-retail-placement';
const translated = (values, delta) => values?.map((value, i) => value + delta[i % 2]);
const movePath = (paths, delta) => paths?.map(ring => ring.map(point => translated(point, delta)));

export function readRetailPlacement() {
  try {
    const stored = JSON.parse(localStorage.getItem(preference) || '{}');
    return Object.fromEntries(editableRetailRegions.flatMap(id =>
      Array.isArray(stored?.[id]) && stored[id].length === 2 && stored[id].every(Number.isFinite)
        ? [[id, stored[id]]] : []));
  } catch {
    return {};
  }
}

export function saveRetailPlacement(offsets) {
  try {
    localStorage.setItem(preference, JSON.stringify(offsets));
  } catch {
    // Editing and copying still work when browser storage is unavailable.
  }
}

function placementOffset(region, offsets) {
  const parent = region.surfaceParent || (region.id === 'quelthalas' ? 'eastern-kingdoms' : null);
  return offsets[region.id] || offsets[parent] || [0, 0];
}

export function withRetailPlacement(catalog, offsets) {
  if (!Object.values(offsets).some(delta => delta.some(Boolean))) return catalog;
  const targets = new Map(catalog.targets);
  const regions = catalog.regions.map(region => {
    const delta = placementOffset(region, offsets);
    if (!delta.some(Boolean)) return region;

    const normalized = [delta[0] / worldChart[2], delta[1] / worldChart[3]];
    const moved = {
      ...region,
      originalRegion: region,
      // Retail uses these bounds to read the original world chart. Leave the
      // source crop registered and translate only its atlas-space destination.
      detailBounds: translated(region.detailBounds || region.layoutBounds || region.bounds, normalized),
      layoutBounds: translated(region.layoutBounds || region.bounds, normalized),
      layoutAnchor: translated(region.layoutAnchor || region.anchor, normalized),
      flatChart: region.flatChart && [(region.flatChart[0] + delta[0]), (region.flatChart[1] + delta[1]),
        ...region.flatChart.slice(2)],
      surface: region.surface && {
        ...region.surface, bounds: translated(region.surface.bounds, normalized),
        anchor: translated(region.surface.anchor, normalized),
      },
    };
    targets.set(region.id, targets.get(region.id).map(target => ({
      ...target, paths: movePath(target.paths, delta), detailPaths: movePath(target.detailPaths, delta),
    })));
    return moved;
  });
  return { ...catalog, placement: offsets, regions, targets, regionById: new Map(regions.map(region => [region.id, region])) };
}

export function constrainRetailMove(region, dx, dy) {
  const [left, top, width, height] = region.surface
    ? chartRect(worldChart, region.surface.bounds) : regionChart(region);
  const [x, y, w, h] = textureBounds;
  return [
    Math.max(x - left, Math.min(x + w - (left + width), dx)),
    Math.max(y - top, Math.min(y + h - (top + height), dy)),
  ];
}

export function retailCoordinateExport(catalog) {
  const [x, y, width, height] = textureBounds;
  const round = value => Number(value.toFixed(5));
  const regions = [...editableRetailRegions, 'quelthalas', 'vashjir'].flatMap(id => {
    const region = catalog.regionById.get(id);
    if (!region) return [];
    const rect = region.surface ? chartRect(worldChart, region.surface.bounds) : regionChart(region);
    const source = region.surface?.anchor || region.layoutAnchor || region.anchor;
    const [wx, wy] = source ? chartPoint(worldChart, ...source) : chartPoint(rect, .5, .5);
    return [{
      id,
      name: region.surface?.name || region.name,
      latitude: round(90 - (wy - y) / height * 180),
      longitude: round((wx - x) / width * 360 - 180),
      chartBounds: rect.map(round),
      offset: placementOffset(region, catalog.placement || {}).map(round),
    }];
  });
  return { atlas: 'Azeroth', edition: 'retail', projection: 'equirectangular', regions };
}
