import { projectWorld, regionPaths, regions } from './geometry.js';
import { routes } from './travel.js';

// Zephras Isle has an inset of its own and is not part of Azeroth's shipping surface.
const landmasses = regions.filter(region => region.id !== 'zephras-isle').flatMap(region =>
  regionPaths[region.id].split('Z').filter(Boolean).map(path => {
    const vertices = path.slice(1).split('L').map(pair =>
      projectWorld(region, ...pair.split(',').map(Number)));
    return { region: region.id, edges: vertices.map((point, i) => [point, vertices.at(i - 1)]) };
  }));

export function worldLandAt(x, y) {
  for (const { region, edges } of landmasses) {
    let inside = false;
    for (const [[ax, ay], [bx, by]] of edges) {
      if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside;
    }
    if (inside) return region;
  }
  return null;
}

function coastlineIntersections([x, y], [tx, ty]) {
  const dx = tx - x;
  const dy = ty - y;
  const intersections = [];
  for (const { edges } of landmasses) {
    for (const [[ax, ay], [bx, by]] of edges) {
      const ex = bx - ax;
      const ey = by - ay;
      const determinant = dx * ey - dy * ex;
      if (Math.abs(determinant) < 1e-9) continue;
      const t = ((ax - x) * ey - (ay - y) * ex) / determinant;
      const u = ((ax - x) * dy - (ay - y) * dx) / determinant;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) intersections.push(t);
    }
  }
  return intersections;
}

export function isOpenWaterSegment(from, to) {
  return !worldLandAt(...from) && !worldLandAt(...to) && coastlineIntersections(from, to).length === 0;
}

// Each approach starts from the appropriate sea or channel and crosses the coast toward town.
const approaches = {
  auberdine: [[376, 225], [431, 225]],
  'rutheran-village': [[347, 214], [347, 174]],
  'stormwind-harbor': [[664, 502], [744, 502]],
  menethil: [[735, 372], [823, 372]],
  southshore: [[694, 335], [800, 335]],
  theramore: [[649, 506], [604, 506]],
  'feathermoon-stronghold': [[300, 548], [286.5, 548]],
  'forgotten-coast': [[305, 548], [338, 548]],
  ratchet: [[641, 431], [573, 431]],
  'booty-bay': [[735, 655], [804, 655]],
  'steamwheedle-port': [[600, 630], [539, 630]],
  'powderfuse-port': [[1006, 515], [944, 515]],
};

function dock([from, to]) {
  const [crossing] = coastlineIntersections(from, to).sort((a, b) => a - b);
  if (crossing === undefined) throw new Error(`Dock approach misses the coast at ${from}`);
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const offset = Math.max(0, crossing - 3 / Math.hypot(dx, dy));
  return [from[0] + dx * offset, from[1] + dy * offset];
}

export const seaDocks = new Map(Object.entries(approaches).map(([id, approach]) => [id, dock(approach)]));

// Authored sailing corridors keep port sides and passage order legible on these coastlines.
const northKalimdor = [[386, 220], [397, 187], [400, 157], [418, 143], [518, 145], [583, 166], [619, 208], [640, 271]];
const seaWaypoints = {
  'stormwind-auberdine': [[660, 483], [647, 435], [650, 359], [650, 299], ...northKalimdor.toReversed()],
  'auberdine-menethil': [...northKalimdor, [669, 295], [693, 350], [745, 372]],
  'menethil-southshore': [[756, 372], [740, 358], [712, 349], [700, 336]],
  'southshore-auberdine': [[692, 327], [668, 288], ...northKalimdor.toReversed()],
  'menethil-theramore': [[749, 377], [720, 394], [685, 434], [654, 483], [637, 501]],
  'rutheran-auberdine': [[360, 211], [379, 219]],
  'feathermoon-ferry': [],
  'ratchet-booty-bay': [[632, 444], [654, 483], [674, 544], [703, 608], [740, 647]],
  'steamwheedle-powderfuse': [[599, 635], [679, 663], [744, 693], [813, 710], [902, 706], [951, 674], [967, 635], [991, 569], [996, 529]],
};

function roundLane(points) {
  const corners = points.slice(1, -1).flatMap((corner, index) => {
    const nearCorner = point => {
      const dx = point[0] - corner[0];
      const dy = point[1] - corner[1];
      const fraction = Math.min(.25, 13 / Math.hypot(dx, dy));
      return [corner[0] + dx * fraction, corner[1] + dy * fraction];
    };
    const entry = nearCorner(points[index]);
    const exit = nearCorner(points[index + 2]);
    const arc = Array.from({ length: 5 }, (_, step) => {
      const t = step / 4;
      return corner.map((value, axis) =>
        (1 - t) ** 2 * entry[axis] + 2 * t * (1 - t) * value + t ** 2 * exit[axis]);
    });
    return arc.slice(1).every((point, i) => isOpenWaterSegment(arc[i], point)) ? arc : [corner];
  });
  return [points[0], ...corners, points.at(-1)];
}

export const seaLanes = new Map(routes.filter(route => route.mode === 'boat').map(route =>
  [route.id, roundLane([seaDocks.get(route.from), ...seaWaypoints[route.id], seaDocks.get(route.to)])]));
