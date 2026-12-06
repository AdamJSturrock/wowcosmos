import { polygon, zoneCells } from './geometry.js';
import { centeredView, projectSphere, subdividePath, textureBounds, wrappedLayerLefts } from './sphere.js';
import { paintedOcean } from './ocean-texture.js';
import { dornogalInset, khazSurfaceBounds, sirenIsleSurfaceBounds } from './retail-dorn-surface.js';
import { isZaralekSurface, zaralekSurfaceBounds } from './dragon-isles-layout.js';
import { maelstromRegion } from './retail-maelstrom.js';

export const worldChart = [144, 92, 922, 650];

export const retailVortex = chartPoint(worldChart, ...maelstromRegion.anchor);
const [vortexLeft, vortexTop, vortexWidth, vortexHeight] = chartRect(worldChart, maelstromRegion.bounds);
export const retailVortexTexture = [
  (retailVortex[0] - textureBounds[0]) / textureBounds[2],
  (retailVortex[1] - textureBounds[1]) / textureBounds[3],
  vortexWidth * .47 / textureBounds[2],
  vortexHeight * .47 / textureBounds[3],
];

export function chartPoint(rect, u, v) {
  return [rect[0] + rect[2] * u, rect[1] + rect[3] * v];
}

export function chartRect(rect, bounds) {
  const [left, top, right, bottom] = bounds;
  const [x, y] = chartPoint(rect, left, top);
  return [x, y, rect[2] * (right - left), rect[3] * (bottom - top)];
}

const offworldChart = [237, 116, 726, 595];
const outlandHeight = 726 * 683 / 1024;
const outlandChart = [237, 416 - outlandHeight / 2, 726, outlandHeight];
const skywallChart = [237, 174, 726, 484];
const mardumHeight = 726 * 673 / 1009;
const mardumChart = [237, 416 - mardumHeight / 2, 726, mardumHeight];
const niskaraHeight = 726 * 667 / 1000;
const niskaraChart = [237, 416 - niskaraHeight / 2, 726, niskaraHeight];
const crustCharts = { outland: outlandChart, mardum: mardumChart, niskara: niskaraChart };

export function regionChart(region) {
  if (region.flatChart) return region.flatChart;
  if (region.surface) return chartRect(worldChart, khazSurfaceBounds(region.surface));
  if (region.world === 'skywall') return skywallChart;
  if (region.projection === 'plane') {
    if (!region.chartSize) return crustCharts[region.id] || outlandChart;
    const span = 726 * region.chartSize[1] / region.chartSize[0];
    return [237, 416 - span / 2, 726, span];
  }
  return region.world && region.world !== 'azeroth' ? offworldChart : chartRect(worldChart, region.detailBounds || region.layoutBounds || region.bounds);
}

export function localZoneChart(region, zone) {
  const frame = regionChart(region);
  if (region.surface && (zone.id === 'isle-of-dorn' || zone.zone === 'isle-of-dorn')) {
    const dorn = chartRect(worldChart, region.surface.bounds);
    return zone.id === 'isle-of-dorn' ? dorn : chartRect(dorn, dornogalInset);
  }
  if (region.surface && zone.id === 'siren-isle') {
    return chartRect(worldChart, sirenIsleSurfaceBounds(region.surface));
  }
  if (isZaralekSurface(region, zone)) {
    return chartRect(frame, zaralekSurfaceBounds);
  }
  if (zone.bounds) {
    const bounds = chartRect(frame, zone.artBounds || zone.bounds);
    if (zone.kind !== 'capital' || zone.layout?.preserveRegistration || region.projection === 'plane') return bounds;
    const [x, y] = chartPoint(bounds, .5, .5);
    const view = centeredView(x, y, 1);
    const horizontal = projectSphere(x + 1, y, view)[0];
    const vertical = Math.abs(projectSphere(x, y + 1, view)[1]);
    const height = bounds[2] * horizontal / vertical / 1.5;
    return [bounds[0], y - height / 2, bounds[2], height];
  }
  const [x, y] = zone.anchor ? chartPoint(frame, ...zone.anchor) : chartPoint(frame, .5, .5);
  return [x - 88, y - 62, 176, 124];
}

function clipBounds(points, bounds) {
  const [left, top, right, bottom] = bounds;
  return [[0, left, 1], [0, right, -1], [1, top, 1], [1, bottom, -1]].reduce((path, [axis, edge, side]) =>
    path.flatMap((point, i) => {
      const next = path[(i + 1) % path.length];
      const startDistance = (point[axis] - edge) * side;
      const endDistance = (next[axis] - edge) * side;
      if ((startDistance >= 0) === (endDistance >= 0)) return startDistance >= 0 ? [point] : [];
      const t = startDistance / (startDistance - endDistance);
      const intersection = point.map((value, coordinate) => value + (next[coordinate] - value) * t);
      return startDistance >= 0 ? [point, intersection] : [intersection];
    }), points);
}

export function zoneTargets(zones, frame, outlines = {}) {
  const sites = zones.filter(zone => zone.anchor || zone.bounds).map(zone => {
    const [u, v] = zone.anchor || [(zone.bounds[0] + zone.bounds[2]) / 2, (zone.bounds[1] + zone.bounds[3]) / 2];
    return { ...zone, x: u * 1000, y: v * 900 };
  });
  const cells = zoneCells(sites);
  return sites.map(zone => {
    const points = cells.get(zone.id).slice(1, -1).split('L').filter(Boolean).map(pair => {
      const [x, y] = pair.split(',').map(Number);
      return [x / 1000, y / 900];
    });
    const fallback = [zone.x / 1000 - .046, zone.y / 900 - .06, zone.x / 1000 + .046, zone.y / 900 + .06];
    const bounds = zone.bounds || fallback;
    const registered = zone.outline || outlines[zone.id];
    const rings = registered?.length ? registered : [clipBounds(points, bounds)];
    const center = [zone.x / 1000, zone.y / 900];
    const largest = rings.reduce((a, b) => b.length > a.length ? b : a, []);
    const average = largest.reduce(([x, y], point) => [x + point[0] / largest.length, y + point[1] / largest.length], [0, 0]);
    const anchor = rings.some(ring => containsPoint(ring, ...center)) ? center : average;
    const paths = rings.map(ring => ring.map(point => chartPoint(frame, ...point)));
    const detailPaths = zone.detailOutline?.map(ring => ring.map(point => chartPoint(frame, ...point)));
    return { zone, anchor, paths, detailPaths, registered: Boolean(registered?.length) };
  }).filter(target => target.paths.some(path => path.length > 2));
}

export function targetPath(paths, project) {
  let result = '';
  for (let p = 0; p < paths.length; p++) {
    const points = paths[p];
    const count = points.length;
    if (!count) continue;
    let ring = '';
    let visible = true;
    const first = points[0];
    for (let i = 0; i < count; i++) {
      const point = points[i];
      const next = i + 1 < count ? points[i + 1] : first;
      const [px, py, pz] = project(point[0], point[1]);
      if (pz < .06) {
        visible = false;
        break;
      }
      ring += (i === 0 ? 'M' : 'L') + px.toFixed(1) + ',' + py.toFixed(1);
      const dx = next[0] - point[0];
      const dy = next[1] - point[1];
      const dist = Math.hypot(dx, dy);
      if (dist > 7) {
        const steps = Math.ceil(dist / 7);
        const inv = 1 / steps;
        for (let s = 1; s < steps; s++) {
          const t = s * inv;
          const [sx, sy, sz] = project(point[0] + dx * t, point[1] + dy * t);
          if (sz < .06) {
            visible = false;
            break;
          }
          ring += 'L' + sx.toFixed(1) + ',' + sy.toFixed(1);
        }
        if (!visible) break;
      }
    }
    if (visible) result += ring + 'Z';
  }
  return result;
}

function containsPoint(points, x, y) {
  return points.reduce((inside, [ax, ay], i) => {
    const [bx, by] = points.at(i - 1);
    return (ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay) ? !inside : inside;
  }, false);
}

export function zoneAt(targets, x, y, detailed) {
  const hits = paths => paths.some(points => containsPoint(points, x, y));
  if (detailed?.size) {
    const exact = targets.find(({ zone, detailPaths }) => detailed.has(zone.id) && detailPaths && hits(detailPaths));
    if (exact) return exact.zone;
  }
  return targets.find(({ zone, paths, detailPaths }) =>
    !(detailPaths && detailed?.has(zone.id)) && hits(paths))?.zone;
}

export function composeChart(base, layers, transparent = false) {
  const canvas = document.createElement('canvas');
  canvas.width = base?.width || 2048;
  canvas.height = base?.height || 1280;
  const context = canvas.getContext('2d');
  const [worldX, worldY, worldWidth, worldHeight] = textureBounds;
  if (base) context.drawImage(base, 0, 0);
  else if (!transparent) {
    context.fillStyle = '#465c57';
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  const stage = document.createElement('canvas');
  const paint = stage.getContext('2d');
  for (const { image, rect, edge = .08, masked, opacity = 1 } of layers) {
    const [x, y, width, height] = rect;
    const top = (y - worldY) / worldHeight * canvas.height;
    const draw = tile => {
      for (const left of wrappedLayerLefts(x, width, worldX, worldWidth)) {
        context.drawImage(tile, (left - worldX) / worldWidth * canvas.width, top,
          width / worldWidth * canvas.width, height / worldHeight * canvas.height);
      }
    };
    context.globalAlpha = opacity;
    if (masked) {
      draw(image);
      continue;
    }
    stage.width = image.naturalWidth || image.width;
    stage.height = image.naturalHeight || image.height;
    paint.drawImage(image, 0, 0);
    paint.globalCompositeOperation = 'destination-in';
    for (const [w, h, horizontal] of [[stage.width, stage.height, true], [stage.width, stage.height, false]]) {
      const gradient = paint.createLinearGradient(0, 0, horizontal ? w : 0, horizontal ? 0 : h);
      gradient.addColorStop(0, '#0000');
      gradient.addColorStop(edge, '#000');
      gradient.addColorStop(1 - edge, '#000');
      gradient.addColorStop(1, '#0000');
      paint.fillStyle = gradient;
      paint.fillRect(0, 0, w, h);
    }
    draw(stage);
  }
  return canvas;
}

export function composeRetailWorld(image, regions, canonical = new Set()) {
  // Match the painted chart's sea and preserve the original pixels at each shore.
  const coast = document.createElement('canvas');
  coast.width = 1500;
  coast.height = Math.round(coast.width * image.naturalHeight / image.naturalWidth);
  const paint = coast.getContext('2d', { willReadFrequently: true });
  paint.drawImage(image, 0, 0, coast.width, coast.height);
  const { width, height } = coast;
  const canvas = composeChart(null, []);
  const context = canvas.getContext('2d');
  const sea = paintedOcean();
  context.drawImage(sea, 0, 0, canvas.width, canvas.height);

  const areas = regions.filter(region => (!region.world || region.world === 'azeroth') && !region.seaIsland &&
    !region.mapParent && !region.reveal && region.id !== 'quelthalas' && region.id !== 'the-maelstrom');
  const [vortexX, vortexY] = [.466, .474];
  const clamp = value => Math.min(1, Math.max(0, value));
  const [worldX, worldY, spanX, spanY] = textureBounds;
  function drawPlacement(source, placement, transformAlpha) {
    const [left, top, right, bottom] = source;
    const sx = Math.round(left * width);
    const sy = Math.round(top * height);
    const sw = Math.round(right * width) - sx;
    const sh = Math.round(bottom * height) - sy;
    const patch = document.createElement('canvas');
    patch.width = sw;
    patch.height = sh;
    const mask = patch.getContext('2d');
    const pixels = paint.getImageData(sx, sy, sw, sh);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const i = (y * sw + x) * 4;
      const warmth = pixels.data[i + 1] - pixels.data[i + 2];
      const ink = pixels.data[i] - pixels.data[i + 2];
      pixels.data[i + 3] = 255 * transformAlpha(x / sw, y / sh, warmth, ink);
    }
    mask.putImageData(pixels, 0, 0);
    const [x, y, w, h] = chartRect(worldChart, placement);
    for (const left of wrappedLayerLefts(x, w, worldX, spanX)) {
      context.drawImage(patch, (left - worldX) / spanX * canvas.width, (y - worldY) / spanY * canvas.height,
        w / spanX * canvas.width, h / spanY * canvas.height);
    }
  }
  for (const region of areas) {
    if (canonical.has(region.id)) continue;
    drawPlacement(region.bounds, region.layoutBounds || region.bounds, (x, y, warmth, ink) => {
      const edge = clamp(Math.min(x, y, 1 - x, 1 - y) / .09);
      const pigment = clamp((warmth - 43) / 17 + (ink - 79) / 220);
      return pigment * edge ** 2 * (3 - 2 * edge);
    });
  }
  drawPlacement([vortexX - .072, vortexY - .109, vortexX + .072, vortexY + .109],
    maelstromRegion.bounds, (x, y) => clamp((1 - Math.hypot((x - .5) * 2, (y - .5) * 2)) * 3.5));
  return canvas;
}
