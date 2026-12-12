const longestTraceEdge = 320;
const contoursByImage = new WeakMap();

function simplifyOpenPath(points, tolerance) {
  if (points.length <= 2) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const segments = [[0, points.length - 1]];

  while (segments.length) {
    const [first, last] = segments.pop();
    const [x0, y0] = points[first];
    const [x1, y1] = points[last];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const lengthSquared = dx * dx + dy * dy;
    let farthest = 0;
    let greatestError = tolerance * tolerance;

    for (let index = first + 1; index < last; index += 1) {
      const [x, y] = points[index];
      const along = lengthSquared ? Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / lengthSquared)) : 0;
      const offsetX = x - x0 - along * dx;
      const offsetY = y - y0 - along * dy;
      const error = offsetX * offsetX + offsetY * offsetY;
      if (error <= greatestError) continue;
      greatestError = error;
      farthest = index;
    }

    if (farthest) {
      keep[farthest] = 1;
      segments.push([first, farthest], [farthest, last]);
    }
  }

  return points.filter((_, index) => keep[index]);
}

function simplifyRing(ring, tolerance) {
  const [startX, startY] = ring[0];
  let opposite = 1;
  let farthest = 0;
  for (let index = 1; index < ring.length; index += 1) {
    const [x, y] = ring[index];
    const distance = (x - startX) ** 2 + (y - startY) ** 2;
    if (distance <= farthest) continue;
    farthest = distance;
    opposite = index;
  }

  const first = simplifyOpenPath(ring.slice(0, opposite + 1), tolerance);
  const second = simplifyOpenPath([...ring.slice(opposite), ring[0]], tolerance);
  return [...first.slice(0, -1), ...second.slice(0, -1)];
}

function outlineRings(edges, stride, minArea) {
  const offsets = [1, stride, -1, -stride];
  const rings = [];
  for (let start = 0; start < edges.length; start += 1) {
    while (edges[start]) {
      let vertex = start;
      let heading = Math.log2(edges[start] & -edges[start]);
      const ring = [[start % stride, Math.floor(start / stride)]];
      let twiceArea = 0;

      while (edges[vertex]) {
        // Right turns split diagonal contacts into distinct rooms. All edges
        // keep the filled pixel on their right, including edges around holes.
        const right = (heading + 1) % 4;
        const left = (heading + 3) % 4;
        const bearings = edges[vertex];
        const nextHeading = bearings & (1 << right) ? right
          : bearings & (1 << heading) ? heading
            : bearings & (1 << left) ? left : (heading + 2) % 4;
        const nextVertex = vertex + offsets[nextHeading];
        const x = vertex % stride;
        const y = Math.floor(vertex / stride);
        const nextX = nextVertex % stride;
        const nextY = Math.floor(nextVertex / stride);
        twiceArea += x * nextY - nextX * y;
        if (vertex !== start && nextHeading !== heading) ring.push([x, y]);
        edges[vertex] &= ~(1 << nextHeading);
        vertex = nextVertex;
        heading = nextHeading;
        if (vertex === start) break;
      }

      if (vertex === start && ring.length >= 3 && Math.abs(twiceArea) >= minArea * 2) rings.push(ring);
    }
  }
  return rings;
}

export function traceInstanceMinimapAlpha({ data, width, height }) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 2 || data?.length !== width * height * 4) return null;
  const pixelCount = width * height;
  const filled = new Uint8Array(pixelCount);
  let visible = 0;
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;
  for (let index = 0; index < pixelCount; index += 1) {
    if (data[index * 4 + 3] < 128) continue;
    filled[index] = 1;
    visible += 1;
    const x = index % width;
    const y = Math.floor(index / width);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }

  const minArea = Math.max(8, Math.ceil(pixelCount * .00016));
  const boundsArea = (maxX - minX + 1) * (maxY - minY + 1);
  // A pasted rectangle supplies no room boundaries, even with transparent margins.
  if (visible < minArea || visible >= boundsArea * .998) return null;

  const stride = width + 1;
  const edges = new Uint8Array(stride * (height + 1));
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      if (!filled[index]) continue;
      const vertex = y * stride + x;
      if (!y || !filled[index - width]) edges[vertex] |= 1;
      if (x === width - 1 || !filled[index + 1]) edges[vertex + 1] |= 2;
      if (y === height - 1 || !filled[index + width]) edges[vertex + stride + 1] |= 4;
      if (!x || !filled[index - 1]) edges[vertex + stride] |= 8;
    }
  }

  const outlines = outlineRings(edges, stride, minArea);
  const simplified = tolerance => outlines.map(ring => simplifyRing(ring, tolerance)).filter(ring => ring.length >= 3);
  const vertices = rings => rings.reduce((total, ring) => total + ring.length, 0);
  let rings = simplified(.85);
  if (vertices(rings) > 1200) rings = simplified(1.35);
  if (!rings.length || vertices(rings) > 1800) return null;
  return rings.map(ring => ring.map(([x, y]) => [x / width, y / height]));
}

export function instanceMinimapContours(image) {
  if (!image || image.complete === false) return null;
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height || typeof document === 'undefined') return null;
  if (contoursByImage.has(image)) return contoursByImage.get(image);

  const scale = Math.min(1, longestTraceEdge / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.round(width * scale));
  canvas.height = Math.max(2, Math.round(height * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;

  let rings = null;
  try {
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    rings = traceInstanceMinimapAlpha(context.getImageData(0, 0, canvas.width, canvas.height));
  } catch {
    // Missing or origin-restricted image pixels leave the flat map available.
  }
  contoursByImage.set(image, rings);
  return rings;
}
