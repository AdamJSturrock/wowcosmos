const epsilon = 1e-8;
const gridColumns = 144;
const passageCost = .045;
const maxEndpointOffset = .022;
const defaultAspectRatio = 2 / 3;
const floorGeometry = new WeakMap();
const neighborOffsets = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

function pointInFrame(point) {
  return Array.isArray(point) && point.length === 2 && point.every(value => Number.isFinite(value) && value >= 0 && value <= 1);
}

function distance(a, b, aspectRatio) {
  return Math.hypot(a[0] - b[0], (a[1] - b[1]) * aspectRatio);
}

function closestOnEdge([x, y], [ax, ay, bx, by], aspectRatio) {
  const dx = bx - ax;
  const dy = by - ay;
  const scaledY = dy * aspectRatio;
  const denominator = dx * dx + scaledY * scaledY;
  const t = denominator === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * aspectRatio * scaledY) / denominator));
  return [ax + dx * t, ay + dy * t];
}

function contains([x, y], edges) {
  let inside = false;
  for (const [ax, ay, bx, by] of edges) {
    if (x >= Math.min(ax, bx) - epsilon && x <= Math.max(ax, bx) + epsilon &&
        y >= Math.min(ay, by) - epsilon && y <= Math.max(ay, by) + epsilon &&
        Math.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) < epsilon) return true;
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
  }
  return inside;
}

function canTraverse(from, to, edges) {
  const [ax, ay] = from;
  const dx = to[0] - ax;
  const dy = to[1] - ay;
  const left = Math.min(ax, to[0]);
  const right = Math.max(ax, to[0]);
  const top = Math.min(ay, to[1]);
  const bottom = Math.max(ay, to[1]);
  for (const [bx, by, cx, cy] of edges) {
    if (Math.max(bx, cx) < left || Math.min(bx, cx) > right || Math.max(by, cy) < top || Math.min(by, cy) > bottom) continue;
    const ex = cx - bx;
    const ey = cy - by;
    const denominator = dx * ey - dy * ex;
    if (Math.abs(denominator) < epsilon) continue;
    const u = ((bx - ax) * dy - (by - ay) * dx) / denominator;
    if (u < -epsilon || u > 1 + epsilon) continue;
    const t = ((bx - ax) * ey - (by - ay) * ex) / denominator;
    if (t > epsilon && t < 1 - epsilon) return false;
  }
  return contains([ax + dx / 2, ay + dy / 2], edges);
}

function geometryFor({ contours, imageWidth, imageHeight }) {
  if (!Array.isArray(contours) || !contours.length) return null;
  const aspectRatio = Number.isFinite(imageHeight / imageWidth) && imageHeight > 0 && imageWidth > 0
    ? Math.max(.3, Math.min(2.5, imageHeight / imageWidth)) : defaultAspectRatio;
  let cached = floorGeometry.get(contours);
  if (!cached) {
    cached = new Map();
    floorGeometry.set(contours, cached);
  }
  if (cached.has(aspectRatio)) return cached.get(aspectRatio);

  const edges = [];
  const horizontal = [];
  const vertical = [];
  for (const contour of contours) {
    if (!Array.isArray(contour) || contour.length < 3 || !contour.every(pointInFrame)) continue;
    contour.forEach(([x, y], index) => {
      const next = contour[(index + 1) % contour.length];
      if (x !== next[0] || y !== next[1]) edges.push([x, y, ...next]);
      horizontal.push(x);
      vertical.push(y);
    });
  }
  if (!edges.length) return null;

  const columns = gridColumns;
  const rows = Math.ceil(columns * aspectRatio);
  const cells = Array(rows * columns);
  const xStart = Math.floor(Math.min(...horizontal) * columns);
  const xEnd = Math.min(columns - 1, Math.ceil(Math.max(...horizontal) * columns));
  const yStart = Math.floor(Math.min(...vertical) * rows);
  const yEnd = Math.min(rows - 1, Math.ceil(Math.max(...vertical) * rows));
  for (let y = yStart; y <= yEnd; y++) {
    for (let x = xStart; x <= xEnd; x++) {
      const point = [(x + .5) / columns, (y + .5) / rows];
      if (contains(point, edges)) cells[y * columns + x] = point;
    }
  }

  const geometry = { cells, columns, rows, edges, aspectRatio, neighbors: new Map(), endpoints: new Map() };
  cached.set(aspectRatio, geometry);
  return geometry;
}

function attachEndpoint(pos, geometry) {
  const { aspectRatio, cells, columns, rows, edges, endpoints } = geometry;
  if (!pointInFrame(pos)) return null;
  const key = pos.join(',');
  if (endpoints.has(key)) return endpoints.get(key);
  let point = pos;
  if (!contains(point, edges)) {
    let bestDistance = maxEndpointOffset;
    point = null;
    for (const edge of edges) {
      const candidate = closestOnEdge(pos, edge, aspectRatio);
      const offset = distance(pos, candidate, aspectRatio);
      if (offset < bestDistance) {
        point = candidate;
        bestDistance = offset;
      }
    }
  }
  if (!point) return null;

  const cellX = Math.floor(point[0] * columns);
  const cellY = Math.floor(point[1] * rows);
  const visible = [];
  for (let y = Math.max(0, cellY - 2); y <= Math.min(rows - 1, cellY + 2); y++) {
    for (let x = Math.max(0, cellX - 2); x <= Math.min(columns - 1, cellX + 2); x++) {
      const index = y * columns + x;
      if (cells[index] && canTraverse(point, cells[index], edges)) visible.push([index, distance(point, cells[index], aspectRatio)]);
    }
  }
  const attached = { point, visible };
  endpoints.set(key, attached);
  return attached;
}

function pushCandidate(queue, record) {
  let index = queue.length;
  queue.push(record);
  while (index > 0) {
    const parent = (index - 1) >>> 1;
    if (queue[parent].priority <= record.priority) break;
    queue[index] = queue[parent];
    index = parent;
  }
  queue[index] = record;
}

function popCandidate(queue) {
  const best = queue[0];
  const last = queue.pop();
  if (!queue.length) return best;
  let index = 0;
  while (2 * index + 1 < queue.length) {
    const left = 2 * index + 1;
    const right = left + 1;
    const child = right < queue.length && queue[right].priority < queue[left].priority ? right : left;
    if (last.priority <= queue[child].priority) break;
    queue[index] = queue[child];
    index = child;
  }
  queue[index] = last;
  return best;
}

function neighborsOf(index, geometry) {
  const { neighbors, cells, columns, rows, edges, aspectRatio } = geometry;
  if (neighbors.has(index)) return neighbors.get(index);
  const from = cells[index];
  const x = index % columns;
  const y = Math.floor(index / columns);
  const reachable = [];
  for (const [dx, dy] of neighborOffsets) {
    const targetX = x + dx;
    const targetY = y + dy;
    if (targetX < 0 || targetX >= columns || targetY < 0 || targetY >= rows) continue;
    const next = targetY * columns + targetX;
    const to = cells[next];
    if (!to || (dx && dy && (!cells[index + dx] || !cells[index + dy * columns]))) continue;
    if (canTraverse(from, to, edges)) reachable.push([next, distance(from, to, aspectRatio)]);
  }
  neighbors.set(index, reachable);
  return reachable;
}

function simplify(points, { edges }) {
  const result = [points[0]];
  for (let index = 0; index < points.length - 1;) {
    let next = points.length - 1;
    while (next > index + 1 && !canTraverse(points[index], points[next], edges)) next--;
    result.push(points[next]);
    index = next;
  }
  return result;
}

function pathOnFloor(geometry, start, end) {
  const { cells, edges, aspectRatio } = geometry;
  if (canTraverse(start.point, end.point, edges)) return [start.point, end.point];
  if (!start.visible.length || !end.visible.length) return null;

  const predecessor = new Int32Array(cells.length).fill(-1);
  const costs = new Float64Array(cells.length).fill(Infinity);
  const destinations = new Map(end.visible);
  const queue = [];
  for (const [index, cost] of start.visible) {
    costs[index] = cost;
    pushCandidate(queue, { index, cost, priority: cost + distance(cells[index], end.point, aspectRatio) });
  }

  let bestIndex = -1;
  let bestCost = Infinity;
  while (queue.length) {
    const { index, cost, priority } = popCandidate(queue);
    if (priority >= bestCost) break;
    if (cost !== costs[index]) continue;
    const finish = destinations.get(index);
    if (finish !== undefined && cost + finish < bestCost) {
      bestIndex = index;
      bestCost = cost + finish;
    }
    for (const [next, step] of neighborsOf(index, geometry)) {
      const nextCost = cost + step;
      if (nextCost >= costs[next]) continue;
      costs[next] = nextCost;
      predecessor[next] = index;
      pushCandidate(queue, { index: next, cost: nextCost, priority: nextCost + distance(cells[next], end.point, aspectRatio) });
    }
  }
  if (bestIndex < 0) return null;

  const reversed = [end.point];
  for (let index = bestIndex; index >= 0; index = predecessor[index]) reversed.push(cells[index]);
  reversed.push(start.point);
  return simplify(reversed.reverse(), geometry);
}

function routeLength(points, aspectRatio) {
  return points.slice(1).reduce((total, point, index) => total + distance(points[index], point, aspectRatio), 0);
}

// In-floor legs follow the mapped contours. Only registered passages cross floors.
export function planInstanceFloorRoute({ floors = [], links = [], from, to, excludePassages = [] }) {
  const geometries = new Map(floors.map(floor => [floor.floor, geometryFor(floor)]));
  const nodes = [];
  const indexByFloor = new Map();
  const crossings = new Map();
  const excluded = new Set(excludePassages);
  const addNode = reference => {
    const floor = reference?.floor;
    const geometry = geometries.get(floor);
    const endpoint = geometry && attachEndpoint(reference.pos, geometry);
    if (!endpoint) return undefined;
    const index = nodes.push({ floor, endpoint, geometry }) - 1;
    if (!indexByFloor.has(floor)) indexByFloor.set(floor, []);
    indexByFloor.get(floor).push(index);
    return index;
  };
  const start = addNode(from);
  const end = addNode(to);
  if (start === undefined || end === undefined) return null;

  links.forEach((link, passage) => {
    if (excluded.has(passage) || link.from?.floor === link.to?.floor) return;
    const departure = addNode(link.from);
    const arrival = addNode(link.to);
    if (departure === undefined || arrival === undefined) return;
    crossings.set(departure, { next: arrival, passage });
    if (!link.oneWay) crossings.set(arrival, { next: departure, passage });
  });

  const queue = [{ index: start, cost: 0, priority: 0 }];
  const costs = new Float64Array(nodes.length).fill(Infinity);
  const legs = new Map();
  const settled = new Set();
  costs[start] = 0;
  const saveLeg = (index, next, cost, leg) => {
    if (cost >= costs[next]) return;
    costs[next] = cost;
    legs.set(next, { ...leg, prior: index });
    pushCandidate(queue, { index: next, cost, priority: cost });
  };

  while (queue.length) {
    const { index, cost } = popCandidate(queue);
    if (settled.has(index)) continue;
    if (index === end) break;
    settled.add(index);
    const { floor, endpoint, geometry } = nodes[index];
    for (const next of indexByFloor.get(floor)) {
      if (settled.has(next)) continue;
      const points = pathOnFloor(geometry, endpoint, nodes[next].endpoint);
      if (points) saveLeg(index, next, cost + routeLength(points, geometry.aspectRatio), { points });
    }
    const exit = crossings.get(index);
    if (exit) saveLeg(index, exit.next, cost + passageCost, { passage: exit.passage });
  }
  if (!legs.has(end)) return null;

  const routeNodes = [];
  for (let index = end; index !== start; index = legs.get(index).prior) routeNodes.push(index);
  const segments = [{ floor: nodes[start].floor, points: [nodes[start].endpoint.point] }];
  const passageIndexes = [];
  for (const index of routeNodes.reverse()) {
    const leg = legs.get(index);
    if (leg.points) {
      segments.at(-1).points.push(...leg.points.slice(1));
    } else {
      const node = nodes[index];
      passageIndexes.push(leg.passage);
      segments.push({ floor: node.floor, points: [node.endpoint.point] });
    }
  }
  return { segments, passageIndexes, distance: costs[end] };
}

export function planAlternateInstanceFloorRoute(options, primary) {
  if (!primary) return null;
  let best = null;
  for (const passage of new Set(primary.passageIndexes)) {
    const route = planInstanceFloorRoute({ ...options, excludePassages: [...(options.excludePassages || []), passage] });
    if (route && (!best || route.distance < best.distance)) best = route;
  }
  return best;
}
