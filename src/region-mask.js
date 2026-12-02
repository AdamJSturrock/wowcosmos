import { clipForeverEasternKingdoms } from './forever-eastern-coast.js';
import { kalimdorShoreline } from './kalimdor-shoreline.js';
import { restoreRetailTeldrassil, teldrassilCoast } from './retail-teldrassil.js';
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

const adventureIslands = {
  kalimdor: [
    [.254, .121, .376, .318], // Azuremyst and Bloodmyst
    [.372, .020, .482, .168], // Teldrassil
    [.595, .276, .705, .455], // Azshara's offshore rocks
    [.561, .520, .635, .690], // The Echo Isles and Dustwallow coast
    [.351, .658, .404, .740], // The former Feathermoon island
    [.580, .860, .625, .945], // Southern Tanaris islet
  ],
  'eastern-kingdoms': [
    [.520, .012, .605, .105], // Quel'Danas
    [.525, .095, .725, .285], // Sunstrider, Zul'Aman & Coiled Isle islets
    [.325, .455, .395, .575], // Tol Barad
    [.568, .490, .650, .620], // Eastern coastal islands
    [.412, .895, .480, .972], // Southern Stranglethorn islets
  ],
};

function clamp01(value) {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function rowOceanBaseline(data, width, height) {
  const rbRow = new Float32Array(height);
  const gbRow = new Float32Array(height);
  const bRow = new Float32Array(height);
  const histRB = new Uint16Array(512);
  const histGB = new Uint16Array(512);
  const histB = new Uint16Array(256);
  const ranges = [
    [Math.round(width * .10), Math.round(width * .22)],
    [Math.round(width * .78), Math.round(width * .90)],
  ];
  const quantile = (hist, len, target, offset = 0) => {
    let acc = 0;
    for (let i = 0; i < len; i++) {
      acc += hist[i];
      if (acc >= target) return i - offset;
    }
    return len - 1 - offset;
  };
  for (let y = 0; y < height; y++) {
    histRB.fill(0);
    histGB.fill(0);
    histB.fill(0);
    let count = 0;
    for (const [x0, x1] of ranges) {
      for (let x = x0; x < x1; x += 2) {
        const i = (y * width + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        histRB[r - b + 255]++;
        histGB[g - b + 255]++;
        histB[b]++;
        count++;
      }
    }
    const p85 = Math.max(1, Math.round(count * .85));
    const p15 = Math.max(1, Math.round(count * .15));
    rbRow[y] = quantile(histRB, 512, p85, 255);
    gbRow[y] = quantile(histGB, 512, p85, 255);
    bRow[y] = quantile(histB, 256, p15, 0);
  }
  const smooth = (src, radius) => {
    const out = new Float32Array(src.length);
    const prefix = new Float64Array(src.length + 1);
    for (let i = 0; i < src.length; i++) prefix[i + 1] = prefix[i] + src[i];
    for (let i = 0; i < src.length; i++) {
      const a = Math.max(0, i - radius);
      const b = Math.min(src.length, i + radius + 1);
      out[i] = (prefix[b] - prefix[a]) / (b - a);
    }
    return out;
  };
  const r = Math.max(4, Math.round(height * 20 / 1366));
  return { rb: smooth(rbRow, r), gb: smooth(gbRow, r), b: smooth(bRow, r) };
}

function chamferDistance(binary, width, height, targetVal) {
  const n = width * height;
  const INF = 1e6;
  const dist = new Int32Array(n);
  for (let i = 0; i < n; i++) dist[i] = binary[i] === targetVal ? 0 : INF;
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const i = row + x;
      let d = dist[i];
      if (d === 0) continue;
      if (x > 0) { const c = dist[i - 1] + 3; if (c < d) d = c; }
      if (y > 0) {
        const up = i - width;
        const c = dist[up] + 3; if (c < d) d = c;
        if (x > 0) { const c1 = dist[up - 1] + 4; if (c1 < d) d = c1; }
        if (x < width - 1) { const c2 = dist[up + 1] + 4; if (c2 < d) d = c2; }
      }
      dist[i] = d;
    }
  }
  for (let y = height - 1; y >= 0; y--) {
    const row = y * width;
    for (let x = width - 1; x >= 0; x--) {
      const i = row + x;
      let d = dist[i];
      if (d === 0) continue;
      if (x < width - 1) { const c = dist[i + 1] + 3; if (c < d) d = c; }
      if (y < height - 1) {
        const dn = i + width;
        const c = dist[dn] + 3; if (c < d) d = c;
        if (x < width - 1) { const c1 = dist[dn + 1] + 4; if (c1 < d) d = c1; }
        if (x > 0) { const c2 = dist[dn - 1] + 4; if (c2 < d) d = c2; }
      }
      dist[i] = d;
    }
  }
  return dist;
}

// Segment textless AdventureMap continent plates by dark sepia shoreline ink +
// row-normalized land chroma, then apply crisp anti-aliasing and a subtle
// blue-gated coastal surf fade so shorelines blend naturally into the ocean.
function maskAdventureRegion(context, image, region, width, height, landRings) {
  const id = typeof region === 'string' ? region : region.id;
  const imageData = context.getImageData(0, 0, width, height);
  const { data } = imageData;
  const n = width * height;
  const scale = width / 2048;
  const base = rowOceanBaseline(data, width, height);
  const raw = new Uint8Array(n);
  const inkFlags = new Uint8Array(n);
  const chromaFlags = new Uint8Array(n);
  const isKalimdor = id === 'kalimdor';

  for (let y = 0; y < height; y++) {
    const v = y / height;
    const edgeGuard = v < .075 || v > .935;
    const rowRB = base.rb[y], rowGB = base.gb[y], rowB = base.b[y];
    const row = y * width;
    const inV = isKalimdor ? (v >= .015 && v <= .978) : (v >= .008 && v <= .980);
    if (!inV) continue;
    const uMin = isKalimdor ? (v < .115 ? .372 : .24) : .32;
    const uMax = isKalimdor ? .72 : .74;
    const x0 = Math.max(0, Math.floor(uMin * width));
    const x1 = Math.min(width - 1, Math.ceil(uMax * width));
    for (let x = x0; x <= x1; x++) {
      const idx = row + x;
      const p = idx * 4;
      if (!data[p + 3]) continue;
      const r = data[p], g = data[p + 1], b = data[p + 2];
      const lum = (r * 77 + g * 150 + b * 29) >> 8;
      const rb = r - b, gb = g - b;
      let darkInk, landChroma;
      if (edgeGuard) {
        darkInk = (lum < 62 && b < 22) || lum < 48;
        landChroma = (gb >= 68 && b < 45) || (gb >= 56 && (r - g) <= 27 && b < 44);
      } else {
        const dRB = rb - rowRB, dGB = gb - rowGB, dB = rowB - b;
        darkInk = (lum < 72 && b < 34) || lum < 58;
        landChroma = (dRB > 20 && dGB > 15 && b < 56) ||
          (dGB > 20 && gb > 36 && b < 72) ||
          (dB > 24 && b < 44) ||
          (rb > 98 && gb > 64 && b < 38);
      }
      if (darkInk) inkFlags[idx] = 1;
      if (landChroma) chromaFlags[idx] = 1;
      if (darkInk || landChroma) raw[idx] = 1;
    }
  }

  // 5×5 morphological close (scaled to resolution) seals 1–2px shoreline ink gaps.
  const closeR = Math.max(1, Math.round(2 * scale));
  const closeArea = (closeR * 2 + 1) ** 2;
  const dilated = boxMask(maskIntegral(raw, width, height), width, height, closeR, 1);
  const closed = boxMask(maskIntegral(dilated, width, height), width, height, closeR, closeArea);

  // Exterior BFS flood fill keeps all enclosed inland features (spires, lakes, snow).
  const queue = new Uint32Array(n);
  flood(closed, queue, 0, width, 0, 3);
  const land = new Uint8Array(n);
  for (let i = 0; i < n; i++) land[i] = closed[i] === 3 ? 0 : 1;

  // Interior thickness (Chamfer 3-4) distinguishes solid islands from skinny shelf-contour arcs.
  const innerDist = chamferDistance(land, width, height, 0);
  const mainArea = Math.round(4000 * scale * scale);
  const minIslandArea = Math.max(12, Math.round(40 * scale * scale));
  const minInkPx = Math.max(3, Math.round(6 * scale * scale));
  const minChromaPx = Math.max(6, Math.round(14 * scale * scale));
  const windows = adventureIslands[id] || [];
  const visited = new Uint8Array(land);
  const lumHist = new Uint32Array(256);
  const bHist = new Uint32Array(256);

  for (let i = 0; i < n; i++) {
    if (visited[i] !== 1) continue;
    const size = flood(visited, queue, i, width, 1, 2);
    if (size >= mainArea) continue;
    if (size < minIslandArea) {
      for (let j = 0; j < size; j++) land[queue[j]] = 0;
      continue;
    }
    let minX = width, maxX = 0, minY = height, maxY = 0;
    let sumX = 0, sumY = 0, inkPx = 0, chromaPx = 0;
    let maxThick3 = 0, sumThick3 = 0;
    lumHist.fill(0);
    bHist.fill(0);
    for (let j = 0; j < size; j++) {
      const idx = queue[j];
      const x = idx % width;
      const y = (idx - x) / width;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      sumX += x;
      sumY += y;
      if (inkFlags[idx]) inkPx++;
      if (chromaFlags[idx]) chromaPx++;
      const t = innerDist[idx];
      if (t > maxThick3) maxThick3 = t;
      sumThick3 += t;
      const p = idx * 4;
      lumHist[(data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8]++;
      bHist[data[p + 2]]++;
    }
    const cx = sumX / size / width;
    const cy = sumY / size / height;
    const inWindow = windows.some(w => isInside(cx, cy, w));
    if (!inWindow) {
      for (let j = 0; j < size; j++) land[queue[j]] = 0;
      continue;
    }
    const maxThick = maxThick3 / 3;
    const meanThick = sumThick3 / (3 * size);
    const span = Math.max(maxX - minX + 1, maxY - minY + 1);
    let p10Lum = 255, acc = 0;
    const p10Target = Math.max(1, Math.round(size * .10));
    for (let k = 0; k < 256; k++) { acc += lumHist[k]; if (acc >= p10Target) { p10Lum = k; break; } }
    let medB = 255; acc = 0;
    const medTarget = size >> 1;
    for (let k = 0; k < 256; k++) { acc += bHist[k]; if (acc >= medTarget) { medB = k; break; } }

    const hasInk = p10Lum < 76 && inkPx >= minInkPx;
    const isSolid = maxThick >= 2.8 * scale && (span / (2 * maxThick) < 3.6 || meanThick >= 3.0 * scale);
    const hasLandColor = medB < 52 && chromaPx >= minChromaPx;
    if (!(hasInk && isSolid && hasLandColor)) {
      for (let j = 0; j < size; j++) land[queue[j]] = 0;
    }
  }

  // Keep Teldrassil's traced crown clean of its NW parchment speck before ocean fade.
  if (isKalimdor) {
    const tCanvas = document.createElement('canvas');
    tCanvas.width = width;
    tCanvas.height = height;
    const tCtx = tCanvas.getContext('2d', { willReadFrequently: true });
    tCtx.scale(width / 1024, height / 683);
    tCtx.fillStyle = '#fff';
    tCtx.fill(new Path2D(teldrassilCoast));
    const x0 = Math.max(0, Math.floor(379 * width / 1024));
    const y0 = Math.max(0, Math.floor(10 * height / 683));
    const x1 = Math.min(width - 1, Math.ceil(497 * width / 1024));
    const y1 = Math.min(height - 1, Math.ceil(120 * height / 683));
    const tData = tCtx.getImageData(x0, y0, x1 - x0 + 1, y1 - y0 + 1).data;
    const tw = x1 - x0 + 1;
    for (let y = y0; y <= y1; y++) {
      const row = y * width;
      const tRow = (y - y0) * tw;
      for (let x = x0; x <= x1; x++) {
        land[row + x] = tData[(tRow + (x - x0)) * 4 + 3] > 127 ? 1 : 0;
      }
    }
  }

  // Ensure registered land polygons remain opaque.
  if (landRings.length) {
    const rCanvas = document.createElement('canvas');
    rCanvas.width = width;
    rCanvas.height = height;
    const rCtx = rCanvas.getContext('2d', { willReadFrequently: true });
    rCtx.fillStyle = '#fff';
    rCtx.beginPath();
    for (const ring of landRings) {
      ring.forEach(([x, y], i) => {
        if (!i) rCtx.moveTo(x * width, y * height);
        else rCtx.lineTo(x * width, y * height);
      });
      rCtx.closePath();
    }
    rCtx.fill();
    const rData = rCtx.getImageData(0, 0, width, height).data;
    for (let i = 0; i < n; i++) if (rData[i * 4 + 3] > 127) land[i] = 1;
  }

  // Stage B: exterior Chamfer 3-4 distance -> 2.2px AA shore + subtle 10px blue-gated surf fade.
  const outDist = chamferDistance(land, width, height, 1);
  const invScale3 = 1 / (3 * scale);
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    if (land[i]) {
      data[p + 3] = 255;
      continue;
    }
    const d = outDist[i] * invScale3;
    if (d >= 10) {
      data[p + 3] = 0;
      continue;
    }
    let aShore = 0;
    if (d < 2.2) {
      const t = (2.2 - d) / 2.2;
      aShore = t * t * (3 - 2 * t);
    }
    const u = 1 - d / 10;
    const blueGate = clamp01((data[p + 2] - 65) / 45);
    const aHalo = .26 * u * u * blueGate;
    data[p + 3] = Math.round(255 * (aShore > aHalo ? aShore : aHalo));
  }
  context.putImageData(imageData, 0, 0);

  // Midnight Eastern Kingdoms shifts Tol Barad away from Vashj'ir; pre-Midnight EK
  // already places Tol Barad further north and must keep its native position.
  if (id === 'eastern-kingdoms' && typeof region === 'object' && region.midnightNorth) {
    relocateTolBaradOverview(context, image, width, height);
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
  if (retail && (id === 'kalimdor' || id === 'eastern-kingdoms')) {
    maskAdventureRegion(context, image, region, width, height, landRings);
    return canvas;
  }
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
