import { paintedOcean } from './ocean-texture.js';
import { draenorOceanTint } from './draenor-layout.js';
import { worldXNear, unprojectSphere } from './sphere.js';
import { paintRetailNativeMosaicAsync } from './zone-mosaic.js';
import { localZoneChart } from './map-projection.js';
import { isDornSurface, isSirenIsleSurface } from './retail-dorn-surface.js';
import { isZaralekSurface } from './dragon-isles-layout.js';
import { coastProfileFor, nativeCoastOptions } from './retail-native-coasts.js';

export const nativeDetailReveal = [3.15, 4.1];
export const nativeTextureLimit = 4096;

export function nativeViewport(width, height, center, radius, view) {
  if (!width || !height || !radius) return null;
  const origin = unprojectSphere(0, 0, view);
  if (!origin) return null;
  const edges = [];
  for (const x of [0, center[0], width]) {
    for (const y of [0, center[1], height]) {
      let sx = (x - center[0]) / radius;
      let sy = (center[1] - y) / radius;
      const dist = Math.hypot(sx, sy);
      if (dist > .985) {
        sx *= .985 / dist;
        sy *= .985 / dist;
      }
      const coordinate = unprojectSphere(sx, sy, view);
      if (coordinate) edges.push([worldXNear(coordinate[0], origin[0]), coordinate[1]]);
    }
  }
  if (edges.length < 9) return null;
  const left = Math.min(...edges.map(([x]) => x));
  const top = Math.min(...edges.map(([, y]) => y));
  const right = Math.max(...edges.map(([x]) => x));
  const bottom = Math.max(...edges.map(([, y]) => y));
  if (right <= left || bottom <= top) return null;
  return [left, top, right - left, bottom - top];
}

export function nativeCoverage(viewport) {
  const [x, y, width, height] = viewport;
  return [x - width * .34, y - height * .34, width * 1.68, height * 1.68];
}

export function nativeDetailDensity([, , viewWidth, viewHeight], width, height, pixelRatio = 1) {
  const density = Math.max(width / viewWidth, height / viewHeight) * Math.min(2, pixelRatio);
  // Half-octave steps preserve detail through a zoom without rebuilding on every wheel event.
  return Math.max(20, 2 ** (Math.ceil(Math.log2(density) * 2) / 2));
}

export function nativePatchDensity([, , width, height], requestedDensity) {
  const span = Math.max(width, height);
  return span > 0 ? Math.min(requestedDensity, nativeTextureLimit / span) : requestedDensity;
}

export function coversNativeViewport(coverage, viewport) {
  if (!coverage) return false;
  const [x, y, width, height] = coverage;
  const [left, top, w, h] = viewport;
  const unwrapped = worldXNear(left, x);
  const margin = .105;
  return unwrapped > x + width * margin && top > y + height * margin &&
    unwrapped + w < x + width * (1 - margin) && top + h < y + height * (1 - margin);
}

function framesOverlap([x, y, width, height], [left, top, w, h]) {
  return x < left + w && y < top + h && x + width > left && y + height > top;
}

export async function loadNativeDetail(atlas, rect, { activeChart, loadTile, cities, cityFocus, includeZones = true, available, density = 20, isStale }) {
  const { catalog } = atlas.base;
  const edition = catalog?.id || 'retail';
  const retail = edition === 'retail';
  const [left, , width] = rect;
  const centerX = left + width * .5;
  const frames = atlas.regions.filter(region => available(region.id)).flatMap(region => {
    const targets = catalog.targets.get(region.id);
    const regionShore = atlas.base.regions.get(region.id)?.image;
    const tracedShore = edition === 'forever' && ['kalimdor', 'eastern-kingdoms'].includes(region.id);
    const places = includeZones ? targets.map(({ zone }) => activeChart(zone)) : [];
    places.push(...cities.filter(place => place.region === region.id));
    return places.filter(place => place.image && place.kind !== 'portal' && !isDornSurface(region, place) && !isSirenIsleSurface(region, place) && !isZaralekSurface(region, place)).flatMap(place => {
      const frame = localZoneChart(region, place);
      frame[0] = worldXNear(frame[0], centerX);
      const [x, y, w, h] = frame;
      const padded = [x - w * .1, y - h * .1, w * 1.2, h * 1.2];
      if (!framesOverlap(padded, rect)) return [];
      const focusedCity = place.id === cityFocus;
      const target = focusedCity ? undefined : targets.find(target => target.zone.id === (place.chartParent || place.id));
      const parent = place.layout && catalog.zoneById.get(place.layout.zone);
      const cityOverlay = !focusedCity && place.kind === 'capital' && Boolean(parent);
      const parentFrame = cityOverlay ? localZoneChart(region, parent) : undefined;
      return [{ region, place, frame, target, cityOverlay, parentFrame, regionShore, tracedShore, focusedCity }];
    });
  });
  const surfaceFeatures = (includeZones ? [...(atlas.base.islands || []), ...(atlas.base.surfaceInlays || [])] : [])
    .filter(layer => {
      const [x, y, w, h] = layer.rect;
      return (!layer.cutaway || layer.nativeSurface) && framesOverlap([worldXNear(x, centerX), y, w, h], rect);
    });
  if (!frames.length && !surfaceFeatures.length) return null;
  const tiles = await Promise.all(frames.map(async frame => {
    const tile = await loadTile(frame.place);
    return tile && { ...frame, image: tile.image };
  }));
  const loaded = tiles.filter(Boolean);
  if (isStale?.() || (!loaded.length && !surfaceFeatures.length)) return null;
  // Draw in catalog order as the view pans. City inlays sit above zone charts.
  loaded.sort((a, b) => Number(Boolean(a.place.kind === 'capital' || a.place.chartInset)) - Number(Boolean(b.place.kind === 'capital' || b.place.chartInset))
    || (edition === 'forever'
      ? (a.place.paintPriority ?? 0) - (b.place.paintPriority ?? 0)
      : (nativeCoastOptions(a.place.coastId || a.place.id, coastProfileFor(a.place, a.region, edition))?.paintPriority ?? 0)
        - (nativeCoastOptions(b.place.coastId || b.place.id, coastProfileFor(b.place, b.region, edition))?.paintPriority ?? 0)));
  const actualDensity = nativePatchDensity(rect, density);
  const waterOcean = atlas.regions.some(region => region.world === 'draenor')
    ? paintedOcean({ tint: draenorOceanTint })
    : paintedOcean();
  const image = await paintRetailNativeMosaicAsync(rect, loaded, surfaceFeatures, waterOcean, actualDensity, edition, isStale);
  if (!image) return null;
  const ids = [...loaded.map(({ place }) => place.id), ...surfaceFeatures.filter(layer => layer.nativeSurface && layer.id).map(layer => layer.id)];
  return { image, rect, density: actualDensity, reveal: nativeDetailReveal, masked: true, ids };
}
