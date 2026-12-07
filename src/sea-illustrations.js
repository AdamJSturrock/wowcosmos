import { azerothSeaNames } from './azeroth-islands.js';
import { chartPoint, worldChart } from './map-projection.js';
import { textureBounds, worldXNear, wrappedLayerLefts } from './sphere.js';

const historicalGreatSea = [461, 355, 529];
const retailGreatSea = [294, 340, 438];

// Transparent ink cutouts from the in-game Kalimdor and Eastern Kingdoms plates.
// Each engraving stays at one offshore coordinate through every zoom.
const decorations = [
  { id: 'turtle', image: new URL('./sea-turtle.webp', import.meta.url).href,
    points: [[85, 450], [57, 580], [149, 655]], retail: [[420, 248], [365, 288], [350, 220], [125, 600]], size: [92, 48] },
  { id: 'compass', image: new URL('./sea-compass.webp', import.meta.url).href,
    points: [[1060, 258], [1100, 345], [122, 263], [129, 563]],
    retail: [[1108, 268], [1066, 578], [111, 281], [128, 524]], size: [56, 55] },
  { id: 'octopus', image: new URL('./sea-octopus.webp', import.meta.url).href,
    points: [[573, 220], [575, 145], [790, 640]], retail: [[858, 648], [902, 688], [811, 687], [880, 760]], size: [80, 53] },
];

export function findOpenSea(points, size, intersectsPaint) {
  const [width, height] = size;
  // Allow room for the shoreline inlays revealed at higher zoom.
  const margin = 22;
  return points.find(([x, y]) => !intersectsPaint(x - width / 2 - margin, y - height / 2 - margin,
    width + margin * 2, height + margin * 2));
}

// Index blocks of painted terrain once so checking a label's whole footprint
// is cheap while the globe rotates. Transparent inlays use the same index.
export function indexSeaLand(world, rect = textureBounds, ocean) {
  const scale = Math.min(1, 512 / Math.max(world.width, world.height));
  let downsampled = false;
  if (!ocean && scale < 1) {
    const sample = document.createElement('canvas');
    sample.width = Math.ceil(world.width * scale);
    sample.height = Math.ceil(world.height * scale);
    sample.getContext('2d', { willReadFrequently: true }).drawImage(world, 0, 0, sample.width, sample.height);
    world = sample;
    downsampled = true;
  }
  const { width, height } = world;
  const pixels = world.getContext('2d').getImageData(0, 0, width, height).data;
  const clear = ocean?.getContext('2d').getImageData(0, 0, width, height).data;
  const block = downsampled ? 2 : 4;
  const columns = Math.ceil(width / block);
  const rows = Math.ceil(height / block);
  const stride = columns + 1;
  const sums = new Uint32Array(stride * (rows + 1));
  for (let y = 0; y < height; y++) {
    let cell = (1 + Math.floor(y / block)) * stride + 1;
    for (let x = 0; x < width; x++, cell += Number(x % block === block - 1)) {
      if (sums[cell]) continue;
      const i = (y * width + x) * 4;
      sums[cell] = clear ? Number(Math.abs(pixels[i] - clear[i]) + Math.abs(pixels[i + 1] - clear[i + 1]) +
        Math.abs(pixels[i + 2] - clear[i + 2]) > 15) : Number(pixels[i + 3] > 28);
    }
  }
  for (let y = 1; y <= rows; y++) {
    let count = 0;
    for (let x = 1; x <= columns; x++) {
      const i = y * stride + x;
      count += sums[i];
      sums[i] = count + sums[i - stride];
    }
  }
  const [left, top, span, depth] = rect;
  const clamp = (value, limit) => Math.max(0, Math.min(limit, value));
  return (x, y, w, h) => {
    if (y >= top + depth || y + h <= top) return false;
    const y0 = clamp(Math.floor((y - top) / depth * height / block), rows) * stride;
    const y1 = clamp(Math.ceil((y + h - top) / depth * height / block), rows) * stride;
    return wrappedLayerLefts(left, span, x, w).some(start => {
      const x0 = clamp(Math.floor((x - start) / span * width / block), columns);
      const x1 = clamp(Math.ceil((x + w - start) / span * width / block), columns);
      return sums[y1 + x1] - sums[y0 + x1] - sums[y1 + x0] + sums[y0 + x0] > 0;
    });
  };
}

export function placeSeaDecorations(edition, intersectsPaint) {
  return decorations.flatMap(item => {
    const point = findOpenSea(edition === 'retail' ? item.retail : item.points, item.size, intersectsPaint);
    return point ? [{ ...item, point }] : [];
  });
}

export function seaLabelFits([left, top, right, bottom], chartAt, intersectsLand) {
  const midX = (left + right) / 2, midY = (top + bottom) / 2;
  const center = chartAt(midX, midY);
  if (!center) return false;
  const points = [];
  for (const y of [top, midY, bottom]) {
    for (const x of [left, midX, right]) {
      const point = chartAt(x, y);
      if (!point) return false;
      points.push([worldXNear(point[0], center[0]), point[1]]);
    }
  }
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  const x = Math.min(...xs), y = Math.min(...ys);
  const width = Math.max(...xs) - x, height = Math.max(...ys) - y;
  // Sample the edges as well as the corners and allow for projection curvature.
  return width < textureBounds[2] / 2 && !intersectsLand(x - 4, y - 4, width + 8, height + 8);
}

function labelBounds(x, y, name, size) {
  const half = name.length * size * .42 + 5;
  return [x - half, y - size - 5, x + half, y + size * .25 + 5];
}

const labelOffsets = [[0, 0], [0, -25], [-32, 0], [32, 0], [0, 25], [-37, -35], [37, -35], [0, -52]];

function openLabel(anchors, name, size, fits) {
  const seen = anchors.filter(([, , depth]) => depth > .26).sort((a, b) => b[2] - a[2]);
  for (const [dx, dy] of labelOffsets) {
    for (const [x, y, depth] of seen) {
      if (fits(labelBounds(x + dx, y + dy, name, size))) return [x + dx, y + dy, depth];
    }
  }
}

function placement(project, width, height, [x, y], reach) {
  const [sx, sy, depth] = project(x, y);
  if (depth < .13) return null;
  const step = 6;
  const [rightX, rightY] = project(x + step, y);
  const [downX, downY] = project(x, y + step);
  const tangent = [(rightX - sx) / step, (rightY - sy) / step, (downX - sx) / step, (downY - sy) / step];
  const padding = reach * Math.max(Math.hypot(...tangent.slice(0, 2)), Math.hypot(...tangent.slice(2)));
  if (sx < -padding || sx > width + padding || sy < -padding || sy > height + padding) return null;
  return { matrix: [...tangent, sx, sy].map(value => value.toFixed(3)).join(' '), opacity: Math.min(1, (depth - .13) / .22) };
}

function decorationImage({ id, image, point, size }, project, width, height) {
  const [markWidth, markHeight] = size;
  const visible = placement(project, width, height, point, markWidth / 2);
  if (!visible) return '';
  return `<image class="sea-chart-decoration" data-sea-decoration="${id}" href="${image}"
    x="${-markWidth / 2}" y="${-markHeight / 2}" width="${markWidth}" height="${markHeight}"
    transform="matrix(${visible.matrix})" opacity="${(.88 * visible.opacity).toFixed(3)}" preserveAspectRatio="none"/>`;
}

// Sample the shared opaque core of the unexplored cloud field. Its longitude is
// opposite the chart's inhabited continents in both the classic and retail fog.
// Weight by camera-facing depth so the label follows the visible part of the sea
// without following individual animated cloud folds.
function cloudSeaName(id, name, project, width, height, fits, band, latitude = .49) {
  if (band && band[1] <= 0) return '';
  const [left, top, span, heightSpan] = textureBounds;
  let weight = 0, sumX = 0, sumY = 0, maxDepth = 0;
  const samples = band ? [-.6, -.3, 0, .3, .6].map(fraction => band[0] + band[1] * fraction)
    : [.025, .045, .065, .085, .105, .93, .95, .97, .99];
  for (const u of samples) {
    for (const offset of [-.10, -.06, -.02, .02, .06, .10]) {
      const [x, y, depth] = project(left + span * u, top + heightSpan * (latitude + offset));
      const w = Math.max(0, depth - .15) ** 2;
      weight += w;
      sumX += x * w;
      sumY += y * w;
      maxDepth = Math.max(maxDepth, depth);
    }
  }
  if (!weight) return '';
  const x = sumX / weight, y = sumY / weight;
  // Fit the inscription to the visible longitude span. When two coasts touch
  // there is no sea left to name; a thin strait can still carry it on zoom.
  let labelScale = 1;
  if (band && band[1] < .25) {
    const [cx, cy, facing] = project(left + span * band[0], top + heightSpan * latitude);
    const [ex, ey] = project(left + span * (band[0] + .001), top + heightSpan * latitude);
    const pixels = 2 * band[1] * Math.hypot(ex - cx, ey - cy) / .001;
    labelScale = Math.min(1, pixels / (name.length * 12));
    if (labelScale < .56 || facing < .12) return '';
  }
  const half = name.length * 6.2 * labelScale;
  const edge = Math.min(x - half - 5, width - x - half - 5, y - 25, height - y - 25);
  const opacity = Math.max(0, Math.min(1, (maxDepth - .2) / .35, edge / 35));
  if (!opacity || !fits(labelBounds(x, y, name, 16 * labelScale))) return '';
  // A screen-space baseline remains legible and left-to-right as the globe turns.
  return `<defs><path id="${id}-baseline" d="M${(x - half).toFixed(2)},${(y + 3).toFixed(2)} Q${x.toFixed(2)},${(y - 8).toFixed(2)} ${(x + half).toFixed(2)},${(y + 3).toFixed(2)}"/></defs>
    <text class="atlas-map-label sea-atlas-label" opacity="${opacity.toFixed(3)}" style="font-size:${(16 * labelScale).toFixed(2)}px">
      <textPath href="#${id}-baseline" startOffset="50%" text-anchor="middle">${name}</textPath>
    </text>`;
}

function greatSeaLabel(project, width, height, arc, globe, fits) {
  if (!arc) return '';
  const [left, y, right] = arc;
  const points = Array.from({ length: 13 }, (_, index) => {
    const t = index / 12;
    return project(left + (right - left) * t, y + 18 - 31 * t - 45 * t * (1 - t));
  });
  const [cx, cy, radius] = globe || [width / 2, height / 2, Infinity];
  const arcPoints = points.filter(([x, sy, depth]) =>
    depth > .16 && x > 15 && x < width - 15 && sy > 20 && sy < height - 20 &&
    Math.hypot(x - cx, sy - cy) < radius - 17);
  if (arcPoints.length < 6) return '';
  const length = arcPoints.slice(1).reduce((sum, [x, sy], index) =>
    sum + Math.hypot(x - arcPoints[index][0], sy - arcPoints[index][1]), 0);
  const size = Math.min(34, length / 9.5);
  if (size < 12) return '';
  const xs = arcPoints.map(([x]) => x), ys = arcPoints.map(([, y]) => y);
  if (!fits([Math.min(...xs) - 5, Math.min(...ys) - size - 5, Math.max(...xs) + 5, Math.max(...ys) + size * .35 + 5])) return '';
  const path = arcPoints.map(([x, sy], index) => `${index ? 'L' : 'M'}${x.toFixed(1)},${sy.toFixed(1)}`).join('');
  return `<defs><path id="great-sea-baseline" d="${path}"/></defs>
    <text class="atlas-map-label sea-atlas-label" style="font-size:${size.toFixed(1)}px">
      <textPath href="#great-sea-baseline" startOffset="50%" text-anchor="middle"
        textLength="${Math.min(size * 8.2, length * .85).toFixed(1)}" lengthAdjust="spacingAndGlyphs">THE GREAT SEA</textPath>
    </text>`;
}

export function drawSeaIllustrations(project, width, height, scale, edition, seas, globe, chartAt, intersectsLand, labelSize, { showDecorations = true } = {}) {
  const fade = Math.max(0, Math.min(1, (6.3 - scale) / 2));
  if (!fade) return '';
  const retail = edition === 'retail';
  const fits = box => intersectsLand && box[0] >= 10 && box[1] >= 10 && box[2] <= width - 10 && box[3] <= height - 10 &&
    seaLabelFits(box, chartAt, intersectsLand);
  const arc = seas?.greatSeaArc === undefined ? (retail ? retailGreatSea : historicalGreatSea) : seas.greatSeaArc;
  const greatAnchor = project(...chartPoint(worldChart, ...(retail ? [.275, .323] : [.462, .350])));
  let great = greatSeaLabel(project, width, height, arc, globe, fits);
  if (!great) {
    const spot = openLabel([greatAnchor], 'The Great Sea', 17, fits);
    if (spot) great = `<text class="atlas-map-label sea-atlas-label" x="${spot[0].toFixed(1)}" y="${spot[1].toFixed(1)}" style="font-size:17px">The Great Sea</text>`;
  }
  const forbidding = seas?.forbiddingBand ?
    cloudSeaName('forbidding-sea', 'THE FORBIDDING SEA', project, width, height, fits, seas.forbiddingBand, .53) : '';
  const veiled = cloudSeaName('veiled-sea', 'THE VEILED SEA', project, width, height, fits, seas?.veiledBand);
  const engravings = showDecorations
    ? (seas?.decorationPlacements || []).map(item => decorationImage(item, project, width, height)).join('')
    : '';
  const regionalSeas = azerothSeaNames.map(({ name, anchors, cartographic, historical }) => {
    const placements = !retail ? historical : seas?.catalog?.layout === 'cartographic' ? cartographic : anchors;
    const visible = openLabel(placements.map(point => project(...chartPoint(worldChart, ...point))), name, labelSize, fits);
    if (!visible) return '';
    const [x, y, depth] = visible;
    return `<text class="atlas-map-label sea-regional-name" x="${x.toFixed(1)}" y="${y.toFixed(1)}" opacity="${Math.min(1, (depth - .26) * 3.4).toFixed(2)}">${name}</text>`;
  }).join('');
  const edge = globe ? `<defs><clipPath id="sea-sphere-limb"><circle cx="${globe[0]}" cy="${globe[1]}" r="${globe[2]}"/></clipPath></defs>` : '';
  return `${edge}<g class="sea-atlas-illustrations" aria-hidden="true" pointer-events="none" opacity="${fade.toFixed(3)}"
    ${globe ? 'clip-path="url(#sea-sphere-limb)"' : ''}>
    ${engravings}${great}${forbidding}${veiled}${regionalSeas}</g>`;
}
