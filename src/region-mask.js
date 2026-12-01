import { clipForeverEasternKingdoms } from './forever-eastern-coast.js';
import { kalimdorShoreline } from './kalimdor-shoreline.js';
import { restoreRetailTeldrassil } from './retail-teldrassil.js';
import { relocateTolBaradOverview } from './retail-tol-barad-coasts.js';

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

const retailChartWindows = {
  kalimdor: {
    latitudeBands: [
      [.375, .024, .478, .124],
      [.253, .124, .641, .308],
      [.363, .308, .695, .522],
      [.353, .522, .640, .751],
      [.373, .751, .631, .901],
      [.383, .901, .626, .923],
      [.424, .923, .576, .943],
      [.443, .943, .550, .958],
      [.465, .958, .530, .976],
    ],
    islands: [
      [.254, .121, .376, .318], // Azuremyst and Bloodmyst
      [.372, .024, .479, .165], // Teldrassil
      [.595, .276, .700, .451], // Azshara's offshore rocks
      [.561, .520, .633, .690], // The Echo Isles and Dustwallow coast
      [.351, .660, .404, .738], // The former Feathermoon island
    ],
  },
  'eastern-kingdoms': {
    latitudeBands: [
      [.528, .021, .590, .074],
      [.505, .094, .619, .266],
      [.364, .266, .632, .473],
      [.325, .473, .644, .569],
      [.368, .569, .641, .778],
      [.377, .778, .591, .898],
      [.417, .898, .507, .925],
      [.416, .925, .467, .967],
    ],
    islands: [
      [.531, .022, .585, .087], // Quel'Danas
      [.325, .458, .387, .559], // Tol Barad
      [.569, .493, .649, .613], // Eastern coastal islands
      [.417, .901, .477, .964], // Southern Stranglethorn islets
    ],
  },
};

const tbcChartWindows = {
  kalimdor: {
    latitudeBands: [
      [.386, .056, .468, .135],
      [.265, .135, .640, .315],
      [.355, .315, .682, .855],
      [.374, .855, .612, .920],
      [.374, .920, .590, .954],
    ],
    islands: [
      [.265, .135, .378, .325], // Azuremyst and Bloodmyst
      [.384, .056, .470, .178], // Teldrassil
      [.354, .685, .392, .825], // Feathermoon / Sardor Isle
      [.575, .533, .625, .694], // Echo Isles & Dustwallow coast
    ],
  },
  'eastern-kingdoms': {
    latitudeBands: [
      [.538, .024, .572, .082], // Isle of Quel'Danas
      [.515, .095, .615, .275], // Eversong & Ghostlands
      [.368, .275, .615, .899], // Main EK
      [.408, .899, .520, .935],
      [.420, .935, .472, .968],
    ],
    islands: [
      [.538, .024, .572, .082], // Isle of Quel'Danas
      [.420, .932, .472, .968], // Southern Stranglethorn islets
    ],
  },
};

function isInside(x, y, [left, top, right, bottom]) {
  return x >= left && x <= right && y >= top && y <= bottom;
}

function pigmentIntegral(pixels, width, height, latitudeBands, redContrast, greenContrast) {
  const stride = width + 1;
  const integral = new Uint32Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    const v = y / height;
    const band = latitudeBands.find(([, top, , bottom]) => v >= top && v <= bottom);
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const blue = pixels[i + 2];
      if (band && isInside(x / width, v, band) && pixels[i + 3] &&
        pixels[i] - blue >= redContrast && pixels[i + 1] - blue >= greenContrast) row++;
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
export function maskRegion(image, region, editionId, landRings = []) {
  const canvas = document.createElement('canvas');
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const id = typeof region === 'string' ? region : region.id;
  if (editionId === 'forever' && id === 'eastern-kingdoms') return clipForeverEasternKingdoms(image);
  if (editionId === 'forever' && id === 'kalimdor') {
    context.beginPath();
    for (const shore of kalimdorShoreline) {
      const [[x, y], ...points] = shore;
      context.moveTo(x * width / 1002, y * height / 668);
      for (const [px, py] of points) context.lineTo(px * width / 1002, py * height / 668);
      context.closePath();
    }
    context.save();
    context.clip();
    context.drawImage(image, 0, 0);
    context.restore();
    return canvas;
  }
  context.drawImage(image, 0, 0);
  const profile = typeof region === 'object' ? region.maskProfile : undefined;
  const tbc = profile === 'tbc';
  const retail = editionId === 'retail' && !tbc;
  const historical = editionId === 'forever' || editionId === 'classic';
  const windows = tbc ? tbcChartWindows : retail ? retailChartWindows : historical ? chartWindows : null;
  const window = windows?.[id];
  if (!window) return canvas;

  const imageData = context.getImageData(0, 0, width, height);
  const { data } = imageData;
  const integral = pigmentIntegral(data, width, height, window.latitudeBands,
    tbc ? 82 : retail ? 66 : 70, tbc ? 46 : retail ? 30 : 35);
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
  // Painted blues and greens can otherwise connect inland terrain to the sea
  // in the color classifier, as on Silverpine's west coast.
  if (landRings.length) {
    context.save();
    context.beginPath();
    for (const ring of landRings) {
      ring.forEach(([x, y], i) => {
        if (!i) context.moveTo(x * width, y * height);
        else context.lineTo(x * width, y * height);
      });
      context.closePath();
    }
    context.clip();
    context.drawImage(image, 0, 0, width, height);
    context.restore();
  }
  if (retail && id === 'kalimdor') restoreRetailTeldrassil(context, image, width, height);
  if (retail && id === 'eastern-kingdoms') {
    relocateTolBaradOverview(context, image, width, height);
    // The first title letters cross open water above Vashj’ir. Follow the
    // dry edge through that strip so the letters cannot become land.
    context.save();
    context.scale(width / 1600, height / 1066);
    context.globalCompositeOperation = 'destination-out';
    context.fill(new Path2D('M565 651H651L650 663 651 673 654 684 659 696 660 706H565Z'));
    context.restore();
  }
  return canvas;
}
