import { textureBounds } from './sphere.js';

const ink = '#3b2b18';
const paper = '#d3b77e';


const historicalGreatSea = [461, 355, 529];
const retailGreatSea = [294, 340, 438];

// Transparent ink cutouts of the in-game Kalimdor plate (1414). Keep each
// engraving at one offshore coordinate so it stays put through every zoom.
const decorations = [
  { id: 'turtle', image: new URL('./sea-turtle.webp', import.meta.url).href,
    point: [85, 450], retail: [427, 260], size: [92, 48] },
  { id: 'octopus', image: new URL('./sea-octopus.webp', import.meta.url).href,
    point: [573, 220], retail: [858, 648], size: [80, 53] },
];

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

function decorationImage({ id, image, point, retail, size }, project, width, height, edition) {
  const [markWidth, markHeight] = size;
  const visible = placement(project, width, height, edition === 'retail' ? retail : point, markWidth / 2);
  if (!visible) return '';
  return `<image class="sea-chart-decoration" data-sea-decoration="${id}" href="${image}"
    x="${-markWidth / 2}" y="${-markHeight / 2}" width="${markWidth}" height="${markHeight}"
    transform="matrix(${visible.matrix})" opacity="${(.88 * visible.opacity).toFixed(3)}" preserveAspectRatio="none"/>`;
}

// Sample the shared opaque core of the unexplored cloud field. Its longitude is
// opposite the chart's inhabited continents in both the classic and retail fog.
// Weight by camera-facing depth so the label follows the visible part of the sea
// without following individual animated cloud folds.
function cloudSeaName(id, name, project, width, height, band, latitude = .49) {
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
  if (!opacity) return '';
  // A screen-space baseline remains legible and left-to-right as the globe turns.
  return `<defs><path id="${id}-baseline" d="M${(x - half).toFixed(2)},${(y + 3).toFixed(2)} Q${x.toFixed(2)},${(y - 8).toFixed(2)} ${(x + half).toFixed(2)},${(y + 3).toFixed(2)}"/></defs>
    <text class="sea-atlas-label" opacity="${opacity.toFixed(3)}"
      style="font-family:Baskerville,Georgia,serif;font-weight:600;font-size:${(16 * labelScale).toFixed(2)}px;letter-spacing:.13em;fill:${ink};stroke:${paper}55;stroke-width:.45px">
      <textPath href="#${id}-baseline" startOffset="50%" text-anchor="middle">${name}</textPath>
    </text>`;
}

function greatSeaLabel(project, width, height, arc, globe) {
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
  const path = arcPoints.map(([x, sy], index) => `${index ? 'L' : 'M'}${x.toFixed(1)},${sy.toFixed(1)}`).join('');
  return `<defs><path id="great-sea-baseline" d="${path}"/></defs>
    <text class="sea-atlas-label" style="font-family:Baskerville,Georgia,serif;font-weight:600;font-size:${size.toFixed(1)}px;letter-spacing:.13em;fill:${ink};stroke:${paper}55;stroke-width:.6px">
      <textPath href="#great-sea-baseline" startOffset="50%" text-anchor="middle"
        textLength="${Math.min(size * 8.2, length * .85).toFixed(1)}" lengthAdjust="spacingAndGlyphs">THE GREAT SEA</textPath>
    </text>`;
}

export function drawSeaIllustrations(project, width, height, scale = 1, edition = 'forever', seas, globe) {
  const fade = Math.max(0, Math.min(1, (6.3 - scale) / 2));
  if (!fade) return '';
  const retail = edition === 'retail';
  const arc = seas?.greatSeaArc === undefined ? (retail ? retailGreatSea : historicalGreatSea) : seas.greatSeaArc;
  const great = greatSeaLabel(project, width, height, arc, globe);
  const forbidding = retail && seas?.forbiddingBand ?
    cloudSeaName('forbidding-sea', 'THE FORBIDDING SEA', project, width, height, seas.forbiddingBand, .53) : '';
  const veiled = cloudSeaName('veiled-sea', 'THE VEILED SEA', project, width, height, retail ? seas?.veiledBand : undefined);
  const animals = decorations.map(item => decorationImage(item, project, width, height, edition)).join('');
  const edge = globe ? `<defs><clipPath id="sea-sphere-limb"><circle cx="${globe[0]}" cy="${globe[1]}" r="${globe[2]}"/></clipPath></defs>` : '';
  return `${edge}<g class="sea-atlas-illustrations" aria-hidden="true" pointer-events="none" opacity="${fade.toFixed(3)}"
    ${globe ? 'clip-path="url(#sea-sphere-limb)"' : ''}>
    ${animals}${great}${forbidding}${veiled}</g>`;
}
