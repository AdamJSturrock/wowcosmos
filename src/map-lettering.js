// Source-pixel footprints on the two original 1002 × 668 continent plates.
// Work on the displayed texture. The published source and coast alpha stay intact.
const titles = {
  kalimdor: [[354, 325, 639, 357]],
  'eastern-kingdoms': [[346, 366, 549, 398], [413, 399, 659, 430]],
};

const brightness = (data, i) => .30 * data[i] + .59 * data[i + 1] + .11 * data[i + 2];
const directions = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];

function suppressInk(data, width, height, [left, top, right, bottom]) {
  const cropWidth = right - left + 1;
  const mask = new Uint8Array(cropWidth * (bottom - top + 1));
  const original = new Uint8ClampedArray(data);
  const local = (x, y) => (y - top) * cropWidth + x - left;
  const contains = (x, y) => x >= left && x <= right && y >= top && y <= bottom;
  const opaque = pixel => original[pixel + 3] > 215;
  const offset = (x, y) => (y * width + x) * 4;
  for (let x = left; x <= right; x++) {
    const nearby = [];
    for (const dy of [2, 5, 9, 14]) for (const sy of [top - dy, bottom + dy]) {
      for (const dx of [-3, 0, 3]) {
        const i = offset(x + dx, sy);
        if (opaque(i)) nearby.push(brightness(original, i));
      }
    }
    if (nearby.length < 4) continue;
    nearby.sort((a, b) => a - b);
    const paper = nearby[Math.floor(nearby.length * .53)];
    for (let y = top; y <= bottom; y++) {
      const i = offset(x, y);
      if (opaque(i) && paper - brightness(original, i) > 24) mask[local(x, y)] = 1;
    }
  }
  const ink = mask.slice();
  for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
    if (ink[local(x, y)]) continue;
    if (directions.some(([dx, dy]) => contains(x + dx, y + dy) && ink[local(x + dx, y + dy)])) mask[local(x, y)] = 2;
  }
  for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
    const membership = mask[local(x, y)];
    const i = offset(x, y);
    if (!membership || !opaque(i)) continue;
    const colors = [0, 0, 0];
    let total = 0;
    for (const [dx, dy] of directions) {
      for (let step = 1; step <= 20; step++) {
        const px = x + dx * step;
        const py = y + dy * step;
        if (px < 0 || px >= width || py < 0 || py >= height) break;
        if (contains(px, py) && mask[local(px, py)]) continue;
        const sample = offset(px, py);
        if (!opaque(sample)) break;
        const weight = (dy ? 1.45 : 1) / Math.sqrt(step);
        for (let channel = 0; channel < 3; channel++) colors[channel] += original[sample + channel] * weight;
        total += weight;
        break;
      }
    }
    if (!total) continue;
    const blend = membership === 1 ? 1 : .74;
    for (let channel = 0; channel < 3; channel++) {
      data[i + channel] = original[i + channel] * (1 - blend) + colors[channel] / total * blend;
    }
  }
}

export function suppressContinentTitle(canvas, region, edition) {
  if (edition === 'retail' || !titles[region.id]) return canvas;
  const context = canvas.getContext('2d');
  const { width, height } = canvas;
  const texture = context.getImageData(0, 0, width, height);
  for (const title of titles[region.id]) {
    const area = title.map((value, index) => Math.round(value * (index % 2 ? height / 668 : width / 1002)));
    suppressInk(texture.data, width, height, area);
  }
  context.putImageData(texture, 0, 0);
  return canvas;
}
