function boundaryEdges(pixels, width, height) {
  const stride = width + 1;
  const edges = new Uint8Array(stride * (height + 1));
  const solid = index => pixels[index * 4 + 3] >= 128;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pixel = y * width + x;
      if (!solid(pixel)) continue;
      const topLeft = y * stride + x;
      if (y === 0 || !solid(pixel - width)) edges[topLeft] |= 1;
      if (x === width - 1 || !solid(pixel + 1)) edges[topLeft + 1] |= 2;
      if (y === height - 1 || !solid(pixel + width)) edges[topLeft + stride + 1] |= 4;
      if (x === 0 || !solid(pixel - 1)) edges[topLeft + stride] |= 8;
    }
  }
  return edges;
}

function traceRing(edges, start, width) {
  const stride = width + 1;
  const steps = [1, stride, -1, -stride];
  const ring = [];
  let vertex = start;
  let direction = Math.log2(edges[start] & -edges[start]);
  let previous = -1;

  do {
    if (direction !== previous) ring.push([vertex % stride, Math.floor(vertex / stride)]);
    edges[vertex] &= ~(1 << direction);
    vertex += steps[direction];
    if (vertex === start) return ring;
    previous = direction;
    // Keep land on the right, including where two shores touch diagonally.
    const right = (direction + 1) % 4;
    const left = (direction + 3) % 4;
    direction = edges[vertex] & (1 << right) ? right :
      edges[vertex] & (1 << direction) ? direction : left;
  } while (edges[vertex] & (1 << direction));

  return [];
}

function twiceArea(ring) {
  return ring.reduce((area, [x, y], index) => {
    const [lastX, lastY] = ring.at(index - 1);
    return area + lastX * y - x * lastY;
  }, 0);
}

function distanceToSegment([x, y], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const span = dx * dx + dy * dy || 1;
  const along = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / span));
  return (x - ax - along * dx) ** 2 + (y - ay - along * dy) ** 2;
}

function simplify(ring) {
  const first = ring[0];
  const split = ring.reduce((farthest, point, index) =>
    distanceToSegment(point, first, first) > distanceToSegment(ring[farthest], first, first) ? index : farthest, 0);
  const closed = [...ring, first];
  const keep = new Uint8Array(closed.length);
  const stack = [[0, split], [split, ring.length]];
  keep[0] = keep[split] = 1;
  const toleranceSquared = 1.2 ** 2;

  while (stack.length) {
    const [left, right] = stack.pop();
    let distance = toleranceSquared;
    let next = -1;
    for (let i = left + 1; i < right; i++) {
      const candidate = distanceToSegment(closed[i], closed[left], closed[right]);
      if (candidate <= distance) continue;
      distance = candidate;
      next = i;
    }
    if (next === -1) continue;
    keep[next] = 1;
    stack.push([left, next], [next, right]);
  }

  const reduced = ring.filter((_, index) => keep[index]);
  return reduced.length >= 3 ? reduced : ring;
}

// Sample the displayed alpha mask so hover clipping follows the displayed coast.
// The output retains ring winding and does not repeat the starting vertex.
export function shorelineOutline(image, [left, top, spanX, spanY]) {
  const sourceWidth = image.naturalWidth || image.width;
  const sourceHeight = image.naturalHeight || image.height;
  if (!sourceWidth || !sourceHeight) return [];
  const scale = Math.min(1, 480 / Math.max(sourceWidth, sourceHeight));
  const canvas = document.createElement('canvas');
  const width = canvas.width = Math.max(1, Math.round(sourceWidth * scale));
  const height = canvas.height = Math.max(1, Math.round(sourceHeight * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0, width, height);

  const edges = boundaryEdges(context.getImageData(0, 0, width, height).data, width, height);
  const rings = [];
  for (let start = 0; start < edges.length; start++) {
    while (edges[start]) {
      const ring = traceRing(edges, start, width);
      const area = Math.abs(twiceArea(ring));
      if (ring.length < 3 || area < 6) continue;
      const vertices = simplify(ring).map(([x, y]) => [left + x / width * spanX, top + y / height * spanY]);
      rings.push({ area, vertices });
    }
  }
  return rings.sort((a, b) => b.area - a.area).map(ring => ring.vertices);
}
