import { chartPoint, chartRect, regionChart, worldChart } from './map-projection.js';
import { textureBounds } from './sphere.js';

export const editableRetailRegions = [
  'kalimdor', 'eastern-kingdoms', 'northrend', 'pandaria', 'broken-isles', 'kul-tiras',
  'zandalar', 'dragon-isles', 'khaz-algar',
];
export const placementScaleLimit = [.45, 1.75];

export const defaultRetailLayout = 'cartographic';
const preference = 'azeroth-atlas-retail-placement';
const orientationPreference = 'azeroth-atlas-retail-layout';
const defaultSetting = { offset: [0, 0], scale: 1 };
const cartographicOffsets = {
  kalimdor: [-259.77935, -88.37424],
  'eastern-kingdoms': [254.86688, -7.01353],
  northrend: [-53.40281, -6.17418],
  pandaria: [-202.63028, 15.76197],
  'broken-isles': [67.61218, 10.26397],
  'kul-tiras': [140.01974, -29.29182],
  zandalar: [119.34148, 64.95954],
  'dragon-isles': [210.52467, -93.9741],
  'khaz-algar': [-183.56306, -156.3664],
};

// Approximate plate registrations from Chronicle's The Sundered World and
// the northern Vindicaar views. The later chart-only islands use inferred offsets.
const lorePlacements = {
  kalimdor: [123, 456, .93],
  'eastern-kingdoms': [1013, 421, .97],
  northrend: [533, 141, .71],
  pandaria: [521, 801, .47],
  'broken-isles': [732, 356, .46],
  'kul-tiras': [855, 457, .60],
  zandalar: [574, 601, .45],
  'dragon-isles': [914, 183, .70],
  'khaz-algar': [249, 700, .92],
};

function pivotFor(region) {
  return region.surface?.anchor || region.layoutAnchor || region.anchor;
}

function setting(value) {
  return Array.isArray(value) ? { offset: value, scale: 1 } : value || defaultSetting;
}

export function retailPlacementDefaults(catalog, layout) {
  if (layout !== 'lore') return Object.fromEntries(Object.entries(cartographicOffsets)
    .map(([id, offset]) => [id, { offset, scale: 1 }]));
  return Object.fromEntries(Object.entries(lorePlacements).map(([id, [x, y, scale]]) => {
    const [baseX, baseY] = chartPoint(worldChart, ...pivotFor(catalog.regionById.get(id)));
    return [id, { offset: [x - baseX, y - baseY], scale }];
  }));
}

export function readRetailLayout() {
  try { return localStorage.getItem(orientationPreference) === 'lore' ? 'lore' : defaultRetailLayout; }
  catch { return defaultRetailLayout; }
}

export function saveRetailLayout(layout) {
  try { localStorage.setItem(orientationPreference, layout); }
  catch { /* The layout switch still works for the current session. */ }
}

export function readRetailPlacement(layout) {
  try {
    const raw = localStorage.getItem(preference + '/' + layout) ||
      (layout === defaultRetailLayout ? localStorage.getItem(preference) : null);
    const stored = JSON.parse(raw || '{}');
    return Object.fromEntries(editableRetailRegions.flatMap(id => {
      const value = setting(stored?.[id]);
      return stored?.[id] && Array.isArray(value.offset) && value.offset.length === 2 &&
        value.offset.every(Number.isFinite) && Number.isFinite(value.scale) && value.scale >= placementScaleLimit[0] &&
        value.scale <= placementScaleLimit[1] ? [[id, value]] : [];
    }));
  } catch { return {}; }
}

export function saveRetailPlacement(layout, draft) {
  try { localStorage.setItem(preference + '/' + layout, JSON.stringify(draft)); }
  catch { /* Editing and copying still work without storage. */ }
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

export function withRetailPlacement(catalog, placements, layout = defaultRetailLayout) {
  const targets = new Map(catalog.targets);
  const regions = catalog.regions.map(region => {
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
  return { ...catalog, placement: placements, layout, regions, targets,
    regionById: new Map(regions.map(region => [region.id, region])) };
}

export function placementFrame(region) {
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
  const regions = [...editableRetailRegions, 'quelthalas', 'vashjir'].flatMap(id => {
    const region = catalog.regionById.get(id);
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
