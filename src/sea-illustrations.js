const ink = '#3b2b18';
const paper = '#d3b77e';

const legends = [
  { point: [221, 370], retail: [192, 367], kalimdor: [207, 278], text: 'THE VEILED SEA', angle: -87, size: 13, reach: 81 },
  // The historical label sits south of both islands and stays there when zooming.
  { point: [640, 650], retail: [527, 499], text: 'THE GREAT SEA', angle: -7, size: 12, reach: 54 },
];

// Transparent ink cutouts of the in-game Kalimdor plate (1414). Keep each
// engraving at one offshore coordinate so it stays put through every zoom.
const decorations = [
  { id: 'turtle', image: new URL('./sea-turtle.webp', import.meta.url).href,
    point: [156, 464], retail: [427, 260], size: [92, 48] },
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
  const animals = decorations.map(item => decorationImage(item, project, width, height, edition)).join('');
  return `<g class="sea-atlas-illustrations" aria-hidden="true" pointer-events="none" opacity="${fade.toFixed(3)}">
    ${animals}${names}</g>`;
}
