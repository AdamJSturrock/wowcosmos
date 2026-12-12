import { cutawaySlabDepth, cutawayWallHeight } from './instance-floor-layout.js';

const geometryCache = new WeakMap();

const brass = {
  opacity: 1,
  artwork: .92,
  ground: '#667068',
  light: '#ffdf983b',
  shade: '#13262845',
  base: '#233432',
  slab: ['#31443f', '#4d6052', '#82775c'],
  rim: '#272e23',
  walls: [['#485a50', '#758271'], ['#68776a', '#8b9c82'], ['#929883', '#c0c3a0']],
  cap: '#ffe1a1',
  seams: '#fff1c56b',
};

const verdigris = {
  opacity: .64,
  artwork: .68,
  ground: '#344648',
  light: '#83a8a433',
  shade: '#0a22285e',
  base: '#141d22',
  slab: ['#223133', '#324546', '#455854'],
  rim: '#253331',
  walls: [['#253a3a', '#3a5454'], ['#344b4b', '#496964'], ['#526d68', '#709084']],
  cap: '#a9cabb',
  seams: '#d8ede587',
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function pointInsideRing([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[j];
    if ((y0 > y) !== (y1 > y) && x < x0 + (x1 - x0) * (y - y0) / (y1 - y0)) inside = !inside;
  }
  return inside;
}

function prepareGeometry(contours) {
  if (geometryCache.has(contours)) return geometryCache.get(contours);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const polygons = contours.filter(ring => ring.length >= 3);
  const rings = polygons.map(points => {
    let area = 0;
    for (const [i, [x, y]] of points.entries()) {
      const [nextX, nextY] = points[(i + 1) % points.length];
      area += x * nextY - nextX * y;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }

    const containingRings = polygons.filter(ring => ring !== points && pointInsideRing(points[0], ring)).length;
    const winding = Math.sign(area) * (containingRings % 2 === 0 ? 1 : -1);
    return { points, winding };
  });
  const geometry = { rings, bounds: rings.length ? { minX, minY, maxX, maxY } : null };
  geometryCache.set(contours, geometry);
  return geometry;
}

export function cutawayBounds(contours) {
  return contours?.length ? prepareGeometry(contours).bounds : null;
}

export function positionOnCutaway(contours, position, edgeTolerance = .008) {
  if (!contours?.length || !position) return false;
  let inside = false;
  for (const ring of contours) {
    if (pointInsideRing(position, ring)) inside = !inside;
  }
  if (inside) return true;

  const [x, y] = position;
  for (const ring of contours) {
    for (const [index, [ax, ay]] of ring.entries()) {
      const [bx, by] = ring[(index + 1) % ring.length];
      const dx = bx - ax;
      const dy = by - ay;
      const length = dx * dx + dy * dy;
      const projection = length ? clamp(((x - ax) * dx + (y - ay) * dy) / length, 0, 1) : 0;
      if (Math.hypot(x - ax - projection * dx, y - ay - projection * dy) <= edgeTolerance) return true;
    }
  }
  return false;
}

function traceRing(path, points, offsetY = 0) {
  path.moveTo(points[0].x, points[0].y + offsetY);
  for (let index = 1; index < points.length; index += 1) {
    path.lineTo(points[index].x, points[index].y + offsetY);
  }
  path.closePath();
}

function traceFace(path, start, end, offsetY) {
  // Keep every facet's winding the same so overlapping walls stay clickable.
  if (start.x > end.x) [start, end] = [end, start];
  path.moveTo(start.x, start.y);
  path.lineTo(end.x, end.y);
  path.lineTo(end.x, end.y + offsetY);
  path.lineTo(start.x, start.y + offsetY);
  path.closePath();
}

function projectedModel(floor, wallHeightScale) {
  const { a, b, c, d, x, y, imageWidth, imageHeight, contours } = floor;
  const scale = Math.hypot(a, c);
  if (!scale || !contours?.length) return null;
  const tilt = clamp(Math.hypot(b, d) / scale, 0, 1);
  const elevationScale = Math.sqrt(1 - tilt * tilt);
  const wallHeight = scale * cutawayWallHeight * elevationScale * wallHeightScale;
  const slabHeight = scale * cutawaySlabDepth * elevationScale;
  const outline = new Path2D();
  const base = new Path2D();
  const caps = new Path2D();
  const seams = new Path2D();
  const fullWalls = new Path2D();
  const walls = [new Path2D(), new Path2D(), new Path2D()];
  const slabs = [new Path2D(), new Path2D(), new Path2D()];
  let top = Infinity;
  let bottom = -Infinity;
  let left = Infinity;
  let right = -Infinity;

  const { rings } = prepareGeometry(contours);
  if (!rings.length) return null;
  for (const { points, winding } of rings) {
    const projected = points.map(([u, v]) => {
      const px = u * imageWidth;
      const py = v * imageHeight;
      const point = { x: a * px + c * py + x, y: b * px + d * py + y };
      top = Math.min(top, point.y);
      bottom = Math.max(bottom, point.y);
      left = Math.min(left, point.x);
      right = Math.max(right, point.x);
      return point;
    });
    traceRing(outline, projected);
    traceRing(base, projected, slabHeight);
    traceRing(caps, projected, -wallHeight);

    for (const [index, start] of projected.entries()) {
      const end = projected[(index + 1) % projected.length];
      const length = Math.hypot(end.x - start.x, end.y - start.y);
      if (length < .3) continue;
      const light = winding * ((start.x - end.x) * .65 + (start.y - end.y) * .76) / length;
      const tone = light > .25 ? 2 : light < -.3 ? 0 : 1;
      traceFace(slabs[tone], start, end, slabHeight);
      if (!wallHeight) continue;
      traceFace(walls[tone], start, end, -wallHeight);
      traceFace(fullWalls, start, end, -wallHeight);

      const previous = projected[(index + projected.length - 1) % projected.length];
      const corner = Math.abs((start.x - previous.x) * (end.y - start.y) - (start.y - previous.y) * (end.x - start.x));
      if (corner > 7 && length > 3) {
        seams.moveTo(start.x, start.y);
        seams.lineTo(start.x, start.y - wallHeight);
      }
    }
  }

  return { outline, base, caps, seams, fullWalls, walls, slabs, top, bottom, left, right, wallHeight, slabHeight };
}

function paintCutaway(context, floor, model, pixelRatio) {
  const { a, b, c, d, x, y, imageWidth, imageHeight, image, selected, hovered } = floor;
  const { outline, base, caps, seams, walls, slabs, top, bottom, left, right, wallHeight, slabHeight } = model;
  const palette = selected ? brass : verdigris;
  const opacity = floor.opacity ?? (hovered ? Math.max(.9, palette.opacity) : palette.opacity);
  context.save();
  context.globalAlpha = opacity;
  context.lineJoin = 'round';

  // The shadow follows the silhouette, including shafts and courtyard openings.
  context.shadowColor = selected ? '#081010d9' : '#08101095';
  context.shadowBlur = (selected ? 15 : 7) * pixelRatio;
  context.shadowOffsetY = slabHeight * 1.6 * pixelRatio;
  context.fillStyle = palette.base;
  context.fill(base, 'evenodd');
  context.shadowColor = 'transparent';
  slabs.forEach((path, index) => {
    context.fillStyle = palette.slab[index];
    context.fill(path);
  });

  context.fillStyle = palette.ground;
  context.fill(outline, 'evenodd');
  if (image?.complete && image.naturalWidth) {
    context.save();
    context.clip(outline, 'evenodd');
    context.transform(a, b, c, d, x, y);
    context.globalAlpha *= palette.artwork;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, imageWidth, imageHeight);
    context.restore();
  }

  const light = context.createLinearGradient(left, top, right, bottom);
  light.addColorStop(0, palette.light);
  light.addColorStop(1, palette.shade);
  context.fillStyle = light;
  context.fill(outline, 'evenodd');
  context.strokeStyle = palette.rim;
  context.lineWidth = 2.1;
  context.stroke(outline);

  // Vertical facets use three material tones and a vertical lighting gradient.
  if (wallHeight) {
    context.globalAlpha = opacity * .79;
    walls.forEach((path, index) => {
      const finish = context.createLinearGradient(0, top - wallHeight, 0, Math.max(top + 1, bottom));
      finish.addColorStop(0, palette.walls[index][1]);
      finish.addColorStop(1, palette.walls[index][0]);
      context.fillStyle = finish;
      context.fill(path);
    });
    context.globalAlpha = opacity;
    context.strokeStyle = palette.seams;
    context.lineWidth = .65;
    context.stroke(seams);
  }
  context.strokeStyle = hovered && !selected ? '#d9eee4' : palette.cap;
  context.lineWidth = selected || hovered ? 1.55 : .95;
  context.stroke(caps);
  context.restore();
}

function paintConnections(context, connections) {
  if (!connections.length) return;
  context.save();
  context.setLineDash([3, 5]);
  for (const { from, to, highlighted } of connections) {
    context.beginPath();
    context.moveTo(...from);
    context.lineTo(...to);
    context.strokeStyle = highlighted ? '#adf9db' : '#8dccb1bd';
    context.lineWidth = highlighted ? 2.35 : 1.5;
    context.stroke();
  }
  context.restore();
}

export function createInstanceCutawayScene(canvas) {
  const context = canvas.getContext('2d');
  if (!context || !globalThis.Path2D) return null;
  let models = [];

  return {
    paint({ width, height, floors, connections = [], wallHeightScale = 1 }) {
      const ratio = clamp(globalThis.devicePixelRatio || 1, 1, 2.5);
      const pixelWidth = Math.ceil(width * ratio);
      const pixelHeight = Math.ceil(height * ratio);
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      paintConnections(context, connections.filter(link => !link.highlighted));

      models = [];
      // Paint the selected room last so an above-floor silhouette cannot obscure its walkable area.
      for (const floor of [...floors.filter(item => !item.selected), ...floors.filter(item => item.selected)]) {
        const model = projectedModel(floor, wallHeightScale);
        if (!model) continue;
        paintCutaway(context, floor, model, ratio);
        models.push({ id: floor.id, ...model });
      }
      paintConnections(context, connections.filter(link => link.highlighted));
    },

    hitTest(x, y) {
      context.save();
      context.resetTransform();
      let result = null;
      for (let index = models.length - 1; index >= 0; index -= 1) {
        const { id, outline, fullWalls, base, left, right, top, bottom, wallHeight, slabHeight } = models[index];
        if (x < left || x > right || y < top - wallHeight || y > bottom + slabHeight) continue;
        if (context.isPointInPath(outline, x, y, 'evenodd')
          || context.isPointInPath(fullWalls, x, y)
          || context.isPointInPath(base, x, y, 'evenodd')) {
          result = id;
          break;
        }
      }
      context.restore();
      return result;
    },
  };
}
