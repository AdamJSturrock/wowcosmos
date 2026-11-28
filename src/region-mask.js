// Broad windows keep the paper frame and corner illustrations outside the
// pigment classifier. Islands have their own windows so smaller components
// can survive without keeping isolated lettering and decorative hatching.
const chartWindows = {
  kalimdor: {
    latitudeBands: [
      [.371, .048, .483, .143],
      [.370, .143, .647, .175],
      [.416, .175, .647, .296],
      [.345, .296, .691, .855],
      [.374, .855, .622, .917],
      [.374, .917, .593, .965],
    ],
    islands: [
      [.369, .048, .485, .178],
      [.348, .674, .395, .827],
      [.579, .533, .629, .694],
    ],
  },
  'eastern-kingdoms': {
    latitudeBands: [
      [.524, .040, .694, .153],
      [.350, .153, .694, .899],
      [.403, .899, .527, .935],
      [.418, .935, .480, .971],
    ],
    islands: [[.420, .932, .478, .971]],
  },
};

function isInside(x, y, [left, top, right, bottom]) {
  return x >= left && x <= right && y >= top && y <= bottom;
}

function pigmentIntegral(pixels, width, height, latitudeBands) {
  const stride = width + 1;
  const integral = new Uint32Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    const v = y / height;
    const band = latitudeBands.find(([, top, , bottom]) => v >= top && v <= bottom);
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const blue = pixels[i + 2];
      if (band && isInside(x / width, v, band) && pixels[i + 3] && pixels[i] - blue >= 70 && pixels[i + 1] - blue >= 35) row++;
      const previous = y * stride + x + 1;
      integral[previous + stride] = integral[previous] + row;
    }
  }
  return integral;
}

function boxMask(integral, width, height, radius, minCount) {
  const stride = width + 1;
  const mask = new Uint8Array(width * height);
  for (let y = radius; y < height - radius; y++) {
    const top = (y - radius) * stride;
    const bottom = (y + radius + 1) * stride;
    for (let x = radius; x < width - radius; x++) {
      const left = x - radius;
      const right = x + radius + 1;
      const sum = integral[bottom + right] - integral[bottom + left] - integral[top + right] + integral[top + left];
      if (sum >= minCount) mask[y * width + x] = 1;
    }
  }
  return mask;
}

function maskIntegral(mask, width, height) {
  const stride = width + 1;
  const integral = new Uint32Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += mask[y * width + x];
      const previous = y * stride + x + 1;
      integral[previous + stride] = integral[previous] + row;
    }
  }
  return integral;
}

function flood(mask, queue, start, width, from, to) {
  let end = 0;
  function visit(index) {
    if (mask[index] !== from) return;
    mask[index] = to;
    queue[end++] = index;
  }
  visit(start);
  for (let head = 0; head < end; head++) {
    const index = queue[head];
    const x = index % width;
    if (x > 0) visit(index - 1);
    if (x < width - 1) visit(index + 1);
    if (index >= width) visit(index - width);
    if (index + width < mask.length) visit(index + width);
  }
  return end;
}

function retainLand(mask, width, height, islands) {
  const candidates = new Uint32Array(mask.length);
  const islandArea = Math.max(5, Math.round(width * height * .000022));
  const landArea = Math.max(20, Math.round(width * height * .003));
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] !== 1) continue;
    const size = flood(mask, candidates, i, width, 1, 2);
    if (size >= landArea) continue;
    const middle = candidates[size >> 1];
    const x = middle % width / width;
    const y = Math.floor(middle / width) / height;
    if (size >= islandArea && islands.some(window => isInside(x, y, window))) continue;
    for (let j = 0; j < size; j++) mask[candidates[j]] = 0;
  }
  flood(mask, candidates, 0, width, 0, 3);
}

function applyAlpha(pixels, mask, width) {
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] !== 3) continue;
    const x = i % width;
    const edges = Number(x > 0 && mask[i - 1] === 2) + Number(x < width - 1 && mask[i + 1] === 2)
      + Number(mask[i - width] === 2) + Number(mask[i + width] === 2);
    pixels[i * 4 + 3] = edges * 32;
  }
}

// The connected exterior is transparent. Enclosed lakes, terrain and labels
// keep their original color and all source positions keep their scale.
export function maskRegion(image, region, editionId) {
  const canvas = document.createElement('canvas');
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const window = chartWindows[typeof region === 'string' ? region : region.id];
  if (!window || (editionId !== 'forever' && editionId !== 'classic')) return canvas;

  const imageData = context.getImageData(0, 0, width, height);
  const { data } = imageData;
  const integral = pigmentIntegral(data, width, height, window.latitudeBands);
  const pigmentRadius = Math.max(1, Math.round(width * .003));
  const closeRadius = Math.max(1, Math.round(width * .006));
  const pigmentArea = (pigmentRadius * 2 + 1) ** 2;
  const closeArea = (closeRadius * 2 + 1) ** 2;
  const pigment = boxMask(integral, width, height, pigmentRadius, pigmentArea * .56);
  const widened = boxMask(maskIntegral(pigment, width, height), width, height, closeRadius, 1);
  const mask = boxMask(maskIntegral(widened, width, height), width, height, closeRadius, closeArea);
  retainLand(mask, width, height, window.islands);
  applyAlpha(data, mask, width);
  context.putImageData(imageData, 0, 0);
  return canvas;
}
