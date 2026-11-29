import { textureBounds } from './sphere.js';

const ink = '#3b2b18';
const paper = '#d3b77e';


// This label sits south of both historical islands and stays there when zooming.
const greatSea = { point: [640, 650], retail: [527, 499], size: 12, reach: 54 };

// Transparent ink cutouts of the in-game Kalimdor plate (1414). Keep each
// engraving at one offshore coordinate so it stays put through every zoom.
const decorations = [
  { id: 'turtle', image: new URL('./sea-turtle.webp', import.meta.url).href,
    point: [85, 450], retail: [427, 260], size: [92, 48] },
  { id: 'octopus', image: new URL('./sea-octopus.webp', import.meta.url).href,
    point: [573, 220], retail: [850, 573], size: [80, 53] },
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
function veiledSea(project, width, height) {
  const [left, top, span, heightSpan] = textureBounds;
  let weight = 0, sumX = 0, sumY = 0, maxDepth = 0;
  for (const u of [.025, .045, .065, .085, .105, .93, .95, .97, .99]) {
    for (const v of [.39, .43, .47, .51, .55, .59]) {
      const [x, y, depth] = project(left + span * u, top + heightSpan * v);
      const w = Math.max(0, depth - .15) ** 2;
      weight += w;
      sumX += x * w;
      sumY += y * w;
      maxDepth = Math.max(maxDepth, depth);
    }
  }
  if (!weight) return '';
  const x = sumX / weight, y = sumY / weight;
  const edge = Math.min(x - 85, width - x - 85, y - 25, height - y - 25);
  const opacity = Math.max(0, Math.min(1, (maxDepth - .2) / .35, edge / 35));
  if (!opacity) return '';
  // A screen-space baseline remains legible and left-to-right as the globe turns.
  return `<defs><path id="veiled-sea-baseline" d="M${(x - 80).toFixed(2)},${(y + 3).toFixed(2)} Q${x.toFixed(2)},${(y - 8).toFixed(2)} ${(x + 80).toFixed(2)},${(y + 3).toFixed(2)}"/></defs>
    <text class="sea-atlas-label" opacity="${opacity.toFixed(3)}"
      style="font-family:Baskerville,Georgia,serif;font-weight:600;font-size:16px;letter-spacing:.13em;fill:${ink};stroke:${paper}55;stroke-width:.45px">
      <textPath href="#veiled-sea-baseline" startOffset="50%" text-anchor="middle">THE VEILED SEA</textPath>
    </text>`;
}

// Position and foreshorten both layers with the geographic surface tangent.
export function drawSeaIllustrations(project, width, height, scale = 1, edition = 'forever', kalimdorFrame) {
  const fade = Math.max(0, Math.min(1, (6.3 - scale) / 2));
  if (!fade) return '';
  const { point, retail, size, reach } = greatSea;
  const position = placement(project, width, height, edition === 'retail' ? retail : point, reach);
  const names = position ? `<g transform="matrix(${position.matrix})" opacity="${position.opacity.toFixed(3)}">
      <text class="sea-atlas-label" transform="rotate(-7)" dominant-baseline="central" text-anchor="middle"
        style="font-family:Baskerville,Georgia,serif;font-weight:600;font-size:${size}px;letter-spacing:.13em;fill:${ink};stroke:${paper}55;stroke-width:.45px">THE GREAT SEA</text>
    </g>` : '';
  const animals = decorations.map(item => decorationImage(item, project, width, height, edition)).join('');
  return `<g class="sea-atlas-illustrations" aria-hidden="true" pointer-events="none" opacity="${fade.toFixed(3)}">
    ${animals}${names}${veiledSea(project, width, height)}</g>`;
}
