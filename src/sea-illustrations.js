import { classicWorldImage } from './classic-maps.js';
import { gameMapImage, worldGameArt } from './game-maps.js';
import { chartPoint, worldChart } from './map-projection.js';

const ink = '#3b2b18';
const paper = '#d3b77e';
const chartSize = [1002, 668];
const classicKalimdor = new URL('1414.webp', classicWorldImage).href;

const legends = [
  { point: [221, 370], retail: [192, 367], kalimdor: [207, 278], text: 'THE VEILED SEA', angle: -87, size: 13, reach: 81 },
  // The historical label sits south of both islands and stays there when zooming.
  { point: [640, 650], retail: [527, 499], text: 'THE GREAT SEA', angle: -7, size: 12, reach: 54 },
];

const decorations = [
  { id: 'turtle', world: [322, 79, 97, 55], kalimdor: [234, 272, 115, 57], retail: [188, 521] },
  { id: 'octopus', world: [739, 33, 89, 59], kalimdor: [619, 34, 103, 66], retail: [484, 326] },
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

// Display the published chart in a tiny viewport. The soft mask and ink contrast
// are presentation effects only, so the source image remains intact.
function decorationImage(item, project, width, height, edition, kalimdorFrame) {
  const frame = kalimdorFrame || worldChart;
  const [left, top, w, h] = kalimdorFrame ? item.kalimdor : item.world;
  const source = kalimdorFrame ? edition === 'classic' ? classicKalimdor : gameMapImage('kalimdor') :
    edition === 'classic' ? classicWorldImage : worldGameArt;
  const point = edition === 'retail' ? item.retail :
    chartPoint(frame, (left + w / 2) / chartSize[0], (top + h / 2) / chartSize[1]);
  const markWidth = w * frame[2] / chartSize[0];
  const markHeight = h * frame[3] / chartSize[1];
  const visible = placement(project, width, height, point, Math.max(markWidth, markHeight) / 2);
  if (!visible) return '';

  const mask = `sea-chart-${item.id}`;
  const contrast = `${mask}-contrast`;
  return `<g transform="matrix(${visible.matrix})" opacity="${visible.opacity.toFixed(3)}">
    <svg class="sea-chart-decoration" data-sea-decoration="${item.id}" x="${-markWidth / 2}" y="${-markHeight / 2}"
      width="${markWidth}" height="${markHeight}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" overflow="hidden" style="mix-blend-mode:multiply">
      <defs><mask id="${mask}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">
        <rect width="${w}" height="${h}" fill="url(#sea-chart-feather)"/>
      </mask><filter id="${contrast}" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"
        color-interpolation-filters="sRGB">
        <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -.30 -2.40 -1.35 0 1.62"/>
      </filter></defs>
      <g mask="url(#${mask})">
        <image href="${source}" x="${-left}" y="${-top}" width="${chartSize[0]}" height="${chartSize[1]}"
          preserveAspectRatio="none" crossorigin="anonymous" filter="url(#${contrast})"/>
      </g>
    </svg>
  </g>`;
}

// Position and foreshorten both layers with the geographic surface tangent.
export function drawSeaIllustrations(project, width, height, scale = 1, edition = 'forever', kalimdorFrame) {
  const fade = Math.max(0, Math.min(1, (6.3 - scale) / 2));
  if (!fade) return '';
  const names = legends.map(({ point, retail, kalimdor, text, angle, size, reach }) => {
    const anchor = edition === 'retail' ? retail : (kalimdorFrame && kalimdor) || point;
    const position = placement(project, width, height, anchor, reach);
    if (!position) return '';
    const rotation = kalimdorFrame ? -7 : angle;
    return `<g transform="matrix(${position.matrix})" opacity="${position.opacity.toFixed(3)}">
      <text class="sea-atlas-label" transform="rotate(${rotation})" dominant-baseline="central" text-anchor="middle"
        style="font-family:Baskerville,Georgia,serif;font-weight:600;font-size:${size}px;letter-spacing:.13em;fill:${ink};stroke:${paper}55;stroke-width:.45px">${text}</text>
    </g>`;
  }).join('');
  const animals = decorations.map(item => decorationImage(item, project, width, height, edition, kalimdorFrame)).join('');
  return `<g class="sea-atlas-illustrations" aria-hidden="true" pointer-events="none" opacity="${fade.toFixed(3)}">
    <defs>
      <radialGradient id="sea-chart-feather" r=".68"><stop offset=".47" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
    </defs>
    ${animals}${names}</g>`;
}
