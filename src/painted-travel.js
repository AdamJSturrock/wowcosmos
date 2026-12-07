import { chartPoint, localZoneChart, retailVortex, worldChart } from './map-projection.js';
import { paintedSeaIslands, whirlpoolSailingRadius, whirlpoolWorld } from './game-maps.js';
import { PRE_CATA_TO_MINIMAP, resolvePlaceRect } from './gathering.js';
import { routes, stops } from './travel.js';

// World chart units. The same masked continent layers used to paint the globe
// define the solid cells, so the sea lanes follow the coastline users see.
const left = 72;
const top = 38;
const step = 2;
const width = 572;
const height = 419;
const solidAlpha = 65;
const move = [
  [-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1],
  [-1, -1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [1, 1, Math.SQRT2],
];
const indexAt = ([x, y]) => {
  const u = Math.floor((x - left) / step);
  const v = Math.floor((y - top) / step);
  return u >= 0 && u < width && v >= 0 && v < height ? v * width + u : -1;
};
const pointAt = index => [left + step * (index % width + .5), top + step * (Math.floor(index / width) + .5)];
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function maelstromWaters(x, y) {
  const [cx, cy] = whirlpoolWorld;
  const [rx, ry] = whirlpoolSailingRadius;
  return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
}

export function retailMaelstromWaters(x, y) {
  const [cx, cy] = retailVortex;
  return ((x - cx) / 50) ** 2 + ((y - cy) / 44) ** 2 <= 1 || maelstromWaters(x, y);
}

function floodOpenOcean(rawGrid) {
  const grid = Uint8Array.from(rawGrid);
  const connected = new Int32Array(grid.length);
  let count = 0;
  function visit(index) {
    if (grid[index]) return;
    grid[index] = 2;
    connected[count++] = index;
  }
  for (let x = 0; x < width; x++) {
    visit(x);
    visit(grid.length - width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    visit(y * width);
    visit((y + 1) * width - 1);
  }
  for (let next = 0; next < count; next++) {
    const index = connected[next];
    const column = index % width;
    if (column > 0) visit(index - 1);
    if (column < width - 1) visit(index + 1);
    if (index >= width) visit(index - width);
    if (index < grid.length - width) visit(index + width);
  }
  return grid.map(cell => Number(cell !== 2));
}

function dilateSolid(grid, radius = 2) {
  if (radius <= 0) return grid;
  const out = Uint8Array.from(grid);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (!grid[row + x]) continue;
      const y0 = Math.max(0, y - radius);
      const y1 = Math.min(height - 1, y + radius);
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      for (let ny = y0; ny <= y1; ny++) {
        const nrow = ny * width;
        for (let nx = x0; nx <= x1; nx++) out[nrow + nx] = 1;
      }
    }
  }
  return out;
}

function coastGrid(layers, minimap = false) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const paint = canvas.getContext('2d', { willReadFrequently: true });
  for (const [regionId, { image, rect: [x, y, w, h] }] of layers.entries()) {
    const affine = minimap && PRE_CATA_TO_MINIMAP[regionId];
    if (affine) {
      paint.drawImage(
        image,
        (x + w * affine.bx - left) / step,
        (y + h * affine.by - top) / step,
        (w * affine.ax) / step,
        (h * affine.ay) / step,
      );
    } else {
      paint.drawImage(image, (x - left) / step, (y - top) / step, w / step, h / step);
    }
  }
  paint.lineWidth = 1.6;
  paint.lineJoin = 'round';
  for (const outline of paintedSeaIslands) {
    paint.beginPath();
    const [[x, y], ...rest] = outline;
    paint.moveTo((x - left) / step, (y - top) / step);
    for (const [px, py] of rest) paint.lineTo((px - left) / step, (py - top) / step);
    paint.closePath();
    paint.fill();
    paint.stroke();
  }
  const { data } = paint.getImageData(0, 0, width, height);
  const grid = Uint8Array.from({ length: width * height }, (_, index) => {
    return Number(data[index * 4 + 3] >= solidAlpha || maelstromWaters(...pointAt(index)));
  });
  // The coast can enclose a bay or an isolated strip of shore ink. Only
  // water that connects to the open ocean can serve as a dock or waypoint.
  const connected = new Int32Array(grid.length);
  let count = 0;
  function visit(index) {
    if (grid[index]) return;
    grid[index] = 2;
    connected[count++] = index;
  }
  for (let x = 0; x < width; x++) {
    visit(x);
    visit(grid.length - width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    visit(y * width);
    visit((y + 1) * width - 1);
  }
  for (let next = 0; next < count; next++) {
    const index = connected[next];
    const column = index % width;
    if (column > 0) visit(index - 1);
    if (column < width - 1) visit(index + 1);
    if (index >= width) visit(index - width);
    if (index < grid.length - width) visit(index + width);
  }
  return grid.map(cell => Number(cell !== 2));
}

function waterAt(grid, point) {
  const index = indexAt(point);
  return index >= 0 && !grid[index];
}

function openLine(grid, a, b) {
  const samples = Math.max(1, Math.ceil(distance(a, b) * 1.4));
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    if (!waterAt(grid, [a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t])) return false;
  }
  return true;
}

function safePoint(grid, anchor, limit, landward) {
  let best;
  let cost = Infinity;
  const [x, y] = anchor;
  for (let dy = -limit; dy <= limit; dy += step) {
    for (let dx = -limit; dx <= limit; dx += step) {
      const index = indexAt([x + dx, y + dy]);
      if (index < 0 || grid[index]) continue;
      const candidate = pointAt(index);
      if (landward) {
        const [ox, oy] = landward;
        const shore = [4, 8, 12].some(dist => !waterAt(grid, [candidate[0] + ox * dist, candidate[1] + oy * dist]));
        const sea = [4, 8].every(dist => waterAt(grid, [candidate[0] - ox * dist, candidate[1] - oy * dist]));
        if (!shore || !sea) continue;
      }
      const score = Math.hypot(dx, dy * 1.35);
      if (score >= cost) continue;
      best = candidate;
      cost = score;
    }
  }
  return best;
}

function push(heap, entry) {
  let index = heap.length;
  heap.push(entry);
  while (index > 0) {
    const parent = (index - 1) >> 1;
    if (heap[parent][1] <= entry[1]) break;
    heap[index] = heap[parent];
    index = parent;
  }
  heap[index] = entry;
}

function pop(heap) {
  const first = heap[0];
  const last = heap.pop();
  if (!heap.length) return first;
  let index = 0;
  while (index * 2 + 1 < heap.length) {
    let child = index * 2 + 1;
    if (child + 1 < heap.length && heap[child + 1][1] < heap[child][1]) child++;
    if (heap[child][1] >= last[1]) break;
    heap[index] = heap[child];
    index = child;
  }
  heap[index] = last;
  return first;
}

function simplify(grid, path) {
  const result = [path[0]];
  let index = 0;
  while (index < path.length - 1) {
    let next = Math.min(path.length - 1, index + 36);
    while (next > index + 1 && !openLine(grid, path[index], path[next])) next--;
    result.push(path[next]);
    index = next;
  }
  return result;
}

function aroundLand(grid, start, finish) {
  if (openLine(grid, start, finish)) return [start, finish];
  const from = indexAt(start);
  const to = indexAt(finish);
  const costs = new Float32Array(grid.length).fill(Infinity);
  const parents = new Int32Array(grid.length).fill(-1);
  const settled = new Uint8Array(grid.length);
  const queue = [];
  costs[from] = 0;
  push(queue, [from, distance(start, finish)]);
  while (queue.length) {
    const [current] = pop(queue);
    if (settled[current]) continue;
    if (current === to) break;
    settled[current] = 1;
    const u = current % width;
    const v = Math.floor(current / width);
    for (const [dx, dy, effort] of move) {
      if (u + dx < 0 || u + dx >= width || v + dy < 0 || v + dy >= height) continue;
      const next = current + dx + dy * width;
      if (grid[next] || settled[next] || grid[current + dx] || grid[current + dy * width]) continue;
      const cost = costs[current] + effort * step;
      if (cost >= costs[next]) continue;
      costs[next] = cost;
      parents[next] = current;
      push(queue, [next, cost + distance(pointAt(next), finish)]);
    }
  }
  if (parents[to] === -1) return null;
  const path = [finish];
  for (let current = parents[to]; current !== from; current = parents[current]) path.push(pointAt(current));
  path.push(start);
  return simplify(grid, path.reverse());
}

const portOffsets = {
  auberdine: [[.36, .45], [1, 0]], 'rutheran-village': [[.55, .93], [0, -1]],
  'stormwind-harbor': [[.03, .13], [1, 0]], menethil: [[.05, .59], [1, 0]],
  southshore: [[.50, .58], [0, -1]], theramore: [[.72, .57], [-1, 0]],
  'feathermoon-stronghold': [[.32, .46], [-1, 0]], 'forgotten-coast': [[.44, .43], [1, 0]],
  ratchet: [[.64, .39], [-1, 0]], 'booty-bay': [[.27, .77], [1, 0]],
  'steamwheedle-port': [[.67, .22], [-1, 0]], 'powderfuse-port': [[.86, .55], [-1, 0]],
};

const northernPassage = [[268, 151], [357, 139], [439, 155], [508, 194], [540, 246]];
const sailingCorridors = {
  'stormwind-auberdine': [[736, 466], [720, 395], [698, 330], [658, 286], [607, 265], ...northernPassage.toReversed()],
  'auberdine-menethil': [...northernPassage, [611, 283], [677, 320], [764, 357]],
  'menethil-southshore': [[777, 352], [786, 329]],
  'southshore-auberdine': [[757, 317], [626, 292], ...northernPassage.toReversed()],
  'menethil-theramore': [[779, 389], [732, 427], [704, 481], [654, 526], [592, 541], [542, 523], [521, 506], [473, 502], [448, 513]],
  'rutheran-auberdine': [],
  'feathermoon-ferry': [],
  'ratchet-booty-bay': [[478, 442], [495, 482], [538, 526], [577, 558], [606, 610], [658, 630], [713, 643]],
  'steamwheedle-powderfuse': [[552, 597], [655, 630], [774, 674], [869, 678], [930, 635], [969, 571], [968, 485]],
};

const foreverOnly = new Set(['stormwind-auberdine', 'menethil-southshore', 'southshore-auberdine', 'steamwheedle-powderfuse']);

function endpoint(catalog, id, grid, minimap = false) {
  const stop = stops[id];
  const zone = catalog.zoneById.get(stop.zone);
  const region = catalog.regionById.get(zone?.region);
  if (!region) return null;
  let targetZone = zone;
  let offsets = [stop.x, stop.y];
  if (id.endsWith('-tram')) {
    const city = (id === 'stormwind-tram' && catalog.zoneById.get(catalog.id === 'classic' ? 'stormwind-city' : 'stormwind')) ||
      (id === 'ironforge-tram' && catalog.zoneById.get('ironforge'));
    if (city) {
      targetZone = city;
      offsets = id === 'stormwind-tram' ? [.84, .33] : [.77, .35];
    }
  }
  const frame = minimap
    ? (resolvePlaceRect(catalog, targetZone.id, { basemap: 'minimap', edition: catalog.id }) || localZoneChart(region, targetZone))
    : localZoneChart(region, targetZone);
  let point = chartPoint(frame, ...offsets);
  const dock = portOffsets[id];
  if (dock) {
    point = chartPoint(frame, ...dock[0]);
    const shore = safePoint(grid, point, 38, dock[1]) || safePoint(grid, point, 68, dock[1]);
    if (!shore) return null;
    point = shore;
  }
  return { id, ...stop, region: region.id, point };
}

function boatLine(grid, from, to, hints) {
  const waypoints = [from, ...hints.map(hint => safePoint(grid, hint, 30)).filter(Boolean), to];
  const points = [from];
  for (const [i, next] of waypoints.slice(1).entries()) {
    const leg = aroundLand(grid, waypoints[i], next);
    if (!leg) return null;
    points.push(...leg.slice(1));
  }
  const rounded = points.slice(1, -1).flatMap((point, i) => {
    const approach = (neighbor) => {
      const t = Math.min(.26, 14 / distance(point, neighbor));
      return point.map((value, axis) => value + (neighbor[axis] - value) * t);
    };
    const entry = approach(points[i]);
    const exit = approach(points[i + 2]);
    const arc = Array.from({ length: 6 }, (_, sample) => {
      const t = sample / 5;
      return point.map((value, axis) =>
        (1 - t) ** 2 * entry[axis] + 2 * t * (1 - t) * value + t ** 2 * exit[axis]);
    });
    return arc.slice(1).every((next, j) => openLine(grid, arc[j], next)) ? arc : [point];
  });
  return [from, ...rounded, to];
}

function inlandLine(from, to, mode) {
  const [x, y] = from;
  const dx = to[0] - x;
  const dy = to[1] - y;
  const bow = mode === 'tram' ? .07 : .16;
  return Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    const curve = Math.sin(t * Math.PI) * bow;
    return [x + dx * t + dy * curve, y + dy * t - dx * curve];
  });
}

export function buildPaintedTravel(catalog, layers, { minimap = false } = {}) {
  if (catalog.id === 'retail') return [];
  const grid = layers.size ? coastGrid(layers, minimap) : null;
  const endpoints = new Map();
  function getStop(id) {
    if (!endpoints.has(id)) endpoints.set(id, endpoint(catalog, id, grid, minimap));
    return endpoints.get(id);
  }
  return routes.flatMap(route => {
    if (route.mode === 'airship' || route.mode === 'boat' && !grid ||
      catalog.id === 'classic' && foreverOnly.has(route.id)) return [];
    const from = getStop(route.from);
    const to = getStop(route.to);
    if (!from || !to) return [];
    const points = route.mode === 'boat'
      ? boatLine(grid, from.point, to.point, sailingCorridors[route.id])
      : inlandLine(from.point, to.point, route.mode);
    if (!points) return [];
    const registeredRoute = catalog.id === 'classic' ? { ...route, directed: false } : route;
    return [{ route: registeredRoute, points, from, to }];
  });
}

/**
 * Builds a Retail Azeroth open-ocean navigation grid from every visible continent,
 * expansion island (Kul Tiras, Zandalar, Broken Isles, Dragon Isles, Isle of Dorn,
 * Siren Isle, Kezan, Lost Isles, Pandaria, Northrend, Quel'Thalas), charted sea islands,
 * and the Maelstrom whirlpool exclusion zone.
 */
export function buildRetailOceanGrid(catalog, base) {
  if (typeof document === 'undefined' || !base) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const paint = canvas.getContext('2d', { willReadFrequently: true });
  if (!paint) return null;

  const drawLayer = layer => {
    if (!layer?.image || !layer?.rect || layer.cutaway) return;
    const [x, y, w, h] = layer.rect;
    paint.drawImage(layer.image, (x - left) / step, (y - top) / step, w / step, h / step);
  };

  if (base.regions) {
    for (const [regionId, layer] of base.regions.entries()) {
      const reg = catalog?.regionById?.get(regionId);
      if (reg && reg.world && reg.world !== 'azeroth') continue;
      if (reg?.mapParent) continue;
      drawLayer(layer);
    }
  }
  if (Array.isArray(base.islands)) {
    for (const island of base.islands) drawLayer(island);
  }

  // Mark charted expedition & sea islands (e.g. Tel'Abim, Darkmoon, etc.) as solid obstacles
  paint.fillStyle = '#000';
  const seaIslands = [
    ...(catalog?.regions || []).filter(r => r.seaIsland && r.anchor),
    ...(catalog?.telAbim?.anchor ? [catalog.telAbim] : []),
  ];
  for (const isl of seaIslands) {
    const anchor = catalog?.layout === 'cartographic' ? (isl.cartographicAnchor || isl.anchor) : isl.anchor;
    const [ix, iy] = chartPoint(worldChart, ...anchor);
    paint.beginPath();
    paint.arc((ix - left) / step, (iy - top) / step, 9, 0, Math.PI * 2);
    paint.fill();
  }

  const { data } = paint.getImageData(0, 0, width, height);
  const rawSolid = Uint8Array.from({ length: width * height }, (_, index) => {
    return Number(data[index * 4 + 3] >= 48 || retailMaelstromWaters(...pointAt(index)));
  });

  const rawOcean = floodOpenOcean(rawSolid);
  // 2-cell (4 chart-unit) offshore clearance keeps boat dotted lines gracefully clear of capes & islands
  const navOcean = floodOpenOcean(dilateSolid(rawSolid, 2));
  return { raw: rawOcean, nav: navOcean };
}

/**
 * Routes a Retail ocean boat path strictly through open ocean water around every continent,
 * expansion island, and the Maelstrom, snapping endpoints cleanly to harbor coastlines.
 */
export function routeRetailBoat(ocean, fromPoint, toPoint) {
  if (!ocean?.nav || !fromPoint || !toPoint) return null;
  const startWater = safePoint(ocean.nav, fromPoint, 56) || safePoint(ocean.raw, fromPoint, 72);
  const endWater = safePoint(ocean.nav, toPoint, 56) || safePoint(ocean.raw, toPoint, 72);
  if (!startWater || !endWater) return null;

  let path = boatLine(ocean.nav, startWater, endWater, []);
  if (!path) {
    const rawStart = safePoint(ocean.raw, fromPoint, 72);
    const rawEnd = safePoint(ocean.raw, toPoint, 72);
    if (rawStart && rawEnd) path = boatLine(ocean.raw, rawStart, rawEnd, []);
  }
  if (!path || path.length < 2) return null;

  const out = [fromPoint];
  if (distance(fromPoint, path[0]) > 1) out.push(path[0]);
  for (let i = 1; i < path.length; i++) out.push(path[i]);
  if (distance(path.at(-1), toPoint) > 1) out.push(toPoint);
  return out;
}

/**
 * Pure helper exposed for unit testing maritime A* routing around arbitrary landmass & Maelstrom masks.
 */
export function routeOnSeaMask(isSolidFn, fromPoint, toPoint) {
  const rawSolid = Uint8Array.from({ length: width * height }, (_, index) => {
    const pt = pointAt(index);
    return Number(Boolean(isSolidFn(pt[0], pt[1]) || retailMaelstromWaters(pt[0], pt[1])));
  });
  const ocean = { raw: floodOpenOcean(rawSolid), nav: floodOpenOcean(dilateSolid(rawSolid, 2)) };
  return routeRetailBoat(ocean, fromPoint, toPoint);
}
