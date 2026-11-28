export const overviewTitleRepair = new URL('./retail-overview-lettering.webp', import.meta.url).href;
export const retailDetailReveal = [1.10, 1.30];

// Each pair registers a landmark in the province chart to its painted
// counterpart on the 1500 × 1000 world chart. The world cartographer
// simplified some land shapes. Keep the province shoreline as the mask
// at both scales and transfer only the original world chart's land paint.
const registrations = {
  northrend: {
    province: [78, 4, 896, 642], world: [594, 42, 890, 265],
    landmarks: [
      [474, 25, 736, 47], [121, 387, 609, 172], [204, 489, 629, 202],
      [351, 196, 701, 102], [598, 58, 779, 60], [815, 211, 852, 103],
      [547, 453, 770, 187], [793, 460, 860, 205], [886, 552, 882, 222],
      [818, 619, 854, 251],
    ],
  },
  'dragon-isles': {
    province: [138, 24, 772, 594], world: [1038, 104, 1240, 304],
    landmarks: [
      [665, 50, 1205, 116], [671, 100, 1203, 127], [517, 205, 1166, 175],
      [403, 236, 1118, 174], [197, 329, 1049, 221], [180, 436, 1054, 241],
      [423, 385, 1114, 239], [734, 348, 1229, 222], [682, 495, 1207, 268],
      [527, 554, 1151, 287],
    ],
  },
  pandaria: {
    province: [165, 18, 973, 643], world: [596, 699, 873, 914],
    landmarks: [
      [213, 74, 617, 714], [505, 40, 720, 708], [216, 181, 622, 758],
      [192, 263, 613, 781], [242, 266, 638, 784], [467, 166, 712, 758],
      [643, 238, 768, 779], [755, 347, 801, 802],
      [282, 548, 642, 874], [533, 633, 728, 904], [927, 477, 858, 856],
    ],
  },
};

const clampUnit = value => Math.min(1, Math.max(0, value));

export function retailOverviewPaint(world, repair) {
  const canvas = document.createElement('canvas');
  canvas.width = 1500;
  canvas.height = 1000;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(world, 0, 0, canvas.width, canvas.height);
  if (repair) context.drawImage(repair, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function registeredSample({ province, world, landmarks }) {
  const [left, top, right, bottom] = province;
  const [west, north, east, south] = world;
  const xScale = (east - west) / (right - left);
  const yScale = (south - north) / (bottom - top);
  const xAt = x => west + (x - left) * xScale;
  const yAt = y => north + (y - top) * yScale;
  const offsets = landmarks.map(([x, y, sx, sy]) => [x, y, sx - xAt(x), sy - yAt(y)]);
  return (x, y) => {
    let xShift = 0;
    let yShift = 0;
    let total = 0;
    for (const [bx, by, dx, dy] of offsets) {
      const distance = ((x - bx) ** 2 + (y - by) ** 2 + 1400) / 1400;
      const weight = 1 / (distance * distance);
      xShift += dx * weight;
      yShift += dy * weight;
      total += weight;
    }
    return [Math.round(xAt(x) + xShift / total), Math.round(yAt(y) + yShift / total)];
  };
}

export function retailRegionOverview(id, province, paper) {
  const registration = registrations[id];
  if (!registration) return province;
  const { width, height } = province;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const coast = province.getContext('2d').getImageData(0, 0, width, height).data;
  // This warm underpainting fills places the smaller chart left uncharted.
  // Original mountain and river ink comes from the registered world paint.
  context.filter = 'blur(14px)';
  context.drawImage(province, 0, 0);
  const painted = context.getImageData(0, 0, width, height);
  const sample = registeredSample(registration);
  const colors = painted.data;
  const ink = paper.data;
  const stride = paper.width * 4;
  const warmth = pixel => {
    const red = ink[pixel] - ink[pixel + 2] - 42;
    const green = ink[pixel + 1] - ink[pixel + 2] - 17;
    return clampUnit(Math.min(red, green) / 24);
  };
  const tint = [113, 75, 31];
  const value = [.42, .40, .24];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    const alpha = coast[i + 3];
    colors[i + 3] = alpha;
    if (!alpha) continue;
    const [sx, sy] = sample(x * 1024 / width, y * 683 / height);
    const j = sy * stride + sx * 4;
    // Fade the small chart's shore ink where the full chart has a different
    // land shape, so the two drawn boundaries never appear side by side.
    const surroundings = (warmth(j - 16) + warmth(j + 16) + warmth(j - stride * 4) + warmth(j + stride * 4)) / 4;
    const strength = Math.min(warmth(j), surroundings ** 2);
    const shade = (colors[i] + colors[i + 1] * 2 + colors[i + 2]) / 4;
    const grain = ((x * 17 + y * 23 + x * y * 3) & 15) * .56 - 4;
    const shore = !coast[i - 9] || !coast[i + 15] || !coast[i - width * 12 + 3] || !coast[i + width * 12 + 3];
    const outline = shore ? .38 : 0;
    for (let channel = 0; channel < 3; channel++) {
      const base = shade * value[channel] + tint[channel] + grain;
      const fill = base * (1 - strength) + ink[j + channel] * strength;
      colors[i + channel] = fill * (1 - outline) + coast[i + channel] * outline;
    }
  }
  context.putImageData(painted, 0, 0);
  return canvas;
}
