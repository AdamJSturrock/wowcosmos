import { polygon, zoneCells } from './geometry.js';
import { subdividePath, textureBounds } from './sphere.js';
import { paintedOcean } from './game-maps.js';

export const worldChart = [144, 92, 922, 650];

export function chartPoint(rect, u, v) {
  return [rect[0] + rect[2] * u, rect[1] + rect[3] * v];
}

export function chartRect(rect, bounds) {
  const [left, top, right, bottom] = bounds;
  const [x, y] = chartPoint(rect, left, top);
  return [x, y, rect[2] * (right - left), rect[3] * (bottom - top)];
}

const offworldChart = [260, 115, 680, 610];

export function regionChart(region) {
  return region.world && region.world !== 'azeroth' ? offworldChart : chartRect(worldChart, region.bounds);
}

export function localZoneChart(region, zone) {
  const frame = regionChart(region);
  if (zone.bounds) return chartRect(frame, zone.bounds);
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

export function zoneTargets(zones, frame) {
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
    const clipped = clipBounds(points, bounds).map(([u, v]) => chartPoint(frame, u, v));
    return { zone, points: subdividePath(clipped.concat(clipped.slice(0, 1))) };
  }).filter(target => target.points.length > 3);
}

export function targetPath(points, project) {
  const projected = points.map(([x, y]) => project(x, y));
  if (projected.some(([, , depth]) => depth < .06)) return '';
  return polygon(projected);
}

export function zoneAt(targets, x, y) {
  return targets.find(({ points }) =>
    points.reduce((inside, [ax, ay], i) => {
      const [bx, by] = points.at(i - 1);
      return (ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay) ? !inside : inside;
    }, false))?.zone;
}

export function composeChart(base, layers) {
  const canvas = document.createElement('canvas');
  canvas.width = base?.width || 2048;
  canvas.height = base?.height || 1280;
  const context = canvas.getContext('2d');
  const [worldX, worldY, worldWidth, worldHeight] = textureBounds;
  if (base) context.drawImage(base, 0, 0);
  else {
    context.fillStyle = '#465c57';
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  const stage = document.createElement('canvas');
  const paint = stage.getContext('2d');
  for (const { image, rect, edge = .08 } of layers) {
    const [x, y, width, height] = rect;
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
    context.drawImage(stage, (x - worldX) / worldWidth * canvas.width, (y - worldY) / worldHeight * canvas.height,
      width / worldWidth * canvas.width, height / worldHeight * canvas.height);
  }
  return canvas;
}

export function composeWorldChart(image, regions, edition) {
  // Match the painted chart's sea and preserve the original pixels at each shore.
  const retail = edition === 'retail';
  const coast = document.createElement('canvas');
  coast.width = retail ? 1500 : image.naturalWidth;
  coast.height = Math.round(coast.width * image.naturalHeight / image.naturalWidth);
  const paint = coast.getContext('2d', { willReadFrequently: true });
  paint.drawImage(image, 0, 0, coast.width, coast.height);
  const { width, height } = coast;
  const pixels = paint.getImageData(0, 0, width, height);
  const { data } = pixels;
  const canvas = composeChart(null, []);
  const context = canvas.getContext('2d');
  const sea = paintedOcean(retail ? [109, 117, 109] : [111, 117, 97]);
  context.drawImage(sea, 0, 0, canvas.width, canvas.height);

  const areas = regions.filter(region => (!region.world || region.world === 'azeroth') && region.id !== 'quelthalas');
  const islands = retail ? [] : [[.34, .58, .43, .72], [.49, .59, .58, .77], [.53, .07, .64, .20]];
  const bounds = [...areas.map(region => region.bounds), ...islands];
  const [vortexX, vortexY] = retail ? [.466, .474] : [.5, .5];
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const i = (y * width + x) * 4;
      const vortex = Math.hypot((u - vortexX) / .067, (v - vortexY) / .105);
      const spiral = Math.min(1, Math.max(0, (1.1 - vortex) * 2.8));
      if (!bounds.some(([left, top, right, bottom]) => u >= left && u <= right && v >= top && v <= bottom)) {
        data[i + 3] = 230 * spiral;
        continue;
      }
      const warmth = data[i + 1] - data[i + 2];
      const ink = data[i] - data[i + 2];
      const pigment = Math.min(1, Math.max(0, (warmth - 25) / 23 + (ink - 61) / 132));
      data[i + 3] = 255 * Math.max(pigment, spiral);
    }
  }
  paint.putImageData(pixels, 0, 0);
  const [worldX, worldY, spanX, spanY] = textureBounds;
  const [left, top, w, h] = worldChart;
  context.drawImage(coast, (left - worldX) / spanX * canvas.width, (top - worldY) / spanY * canvas.height,
    w / spanX * canvas.width, h / spanY * canvas.height);
  return canvas;
}
