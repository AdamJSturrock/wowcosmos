const ink = '#3b2b18';
const wash = '#9d8354';
const paper = '#d3b77e';

const turtle = `<g fill="none" stroke="${ink}" stroke-width=".95" stroke-linecap="round" stroke-linejoin="round">
  <path fill="${wash}" d="M-17 2C-21 1-24 4-26 6c3 1 7 0 10-1M-10-7c-5-9-10-10-14-8 1 4 4 8 8 11M-11 9c-4 2-8 7-9 11 5 0 10-4 14-8M9 10c4 6 11 6 16 4-1-4-7-8-11-10M12-5c3-6 7-9 12-11 4-2 7-7 4-9-3-2-7 1-8 4l-10 8"/>
  <path fill="${wash}" d="M-19-4C-20-11-11-17-1-16c10 0 17 6 17 13 0 9-9 15-18 15-10 0-16-7-17-16Z"/>
  <path d="M-14-6c0-6 7-9 14-9 8 0 14 5 14 11C14 4 7 9-2 9c-7 0-13-7-12-15Z"/>
  <path d="m-14-5 6-2 2-5 6-3m-8 8 2 8 8 2 5-5-2-7-6-2-7 4m14-3 5-3m-5 7 8-1m-12 8 2 5m-9-7-4 6m1-9-6 1m15-12 1-4m10 10 4 2"/>
  <path stroke-width=".56" d="m-20-9 4 5m-3 20 4-5m35 2-6-4m2-20 4-3m-4 0 5-4m1 6 4-3m-27 7-3 2m8 7-4 4m8-12 4-4m-22 15-2-4m3 7 3 3"/>
  <circle fill="${ink}" stroke="none" cx="25.8" cy="-21.7" r=".7"/>
  <path stroke-width=".7" d="M-30 10q4 2 8 0m-4 3q2 1 6 0m14 4q7 1 12-1m-9 4q3 1 8 0m15-19q4 2 9-1m-6 4q3 1 5 0"/>
</g>`;

const octopus = `<g fill="none" stroke="${ink}" stroke-width=".92" stroke-linecap="round" stroke-linejoin="round">
  <path fill="${wash}" d="M-8 1c-1-5-6-8-6-14 0-7 7-14 14-14 8 0 14 5 14 12 0 6-4 10-7 16l-7 5Z"/>
  <g stroke-width="3.25" opacity=".55">
    <path d="M-7 0c-7-5-14-5-18-1-4 3-4 9-1 12 3 2 6-2 4-4"/>
    <path d="M-6 3c-9 0-12 3-12 8 0 3 5 5 2 8-3 3-9 1-10-2"/>
    <path d="M-4 4c-7 3-9 8-7 14 2 4 1 8-4 9-3 0-4-3-2-5"/>
    <path d="M-2 5c-1 5-3 9-1 12 2 4 5 6 9 4 2-2 0-5-2-4"/>
    <path d="M1 5c5 6 1 15 6 19 4 4 10-1 8-5"/>
    <path d="M3 4c7 3 11 9 15 7 4-3 0-5-2-4"/>
    <path d="M6 3c9 1 12 1 16-4 3-4 1-9-2-9-3 0-3 4-1 4"/>
    <path d="M7 0c9-4 9-9 14-13 3-3 7-2 8 1"/>
  </g>
  <path stroke-width=".7" d="M-11-15c3-6 6-10 10-10m-8 15c0-4 1-6 3-8m16-1c2 3 2 6 0 9m-14 7q4 3 8-1m-9 6q5 3 11-2m-13-8q-2 2 0 4m12-6q3 2 1 5"/>
  <ellipse cx="-4.8" cy="-8.2" rx="1.3" ry="1.65" fill="${ink}"/><ellipse cx="5.6" cy="-8.4" rx="1.3" ry="1.65" fill="${ink}"/>
  <g fill="${paper}" stroke="none" opacity=".65">
    <circle cx="-20.4" cy="-1.9" r=".78"/><circle cx="-23" cy="-.4" r=".74"/><circle cx="-25" cy="1.8" r=".7"/>
    <circle cx="-11.2" cy="12.5" r=".76"/><circle cx="-11.4" cy="15.2" r=".71"/><circle cx="-10.6" cy="18.2" r=".66"/>
    <circle cx="7.6" cy="20.6" r=".7"/><circle cx="8.7" cy="23" r=".76"/><circle cx="11.5" cy="23.4" r=".64"/>
    <circle cx="18.4" cy="2" r=".72"/><circle cx="20.4" cy=".3" r=".7"/><circle cx="22" cy="-2.4" r=".65"/>
  </g>
  <path stroke-width=".58" d="M-34-8q5 2 10-1m-7 4q3 1 6 0M15-19q6 2 10 0m-7-3q3 1 6 0m-5 40q6 1 10-1m-6 4q4 0 7-2m-38 13q5 1 9-1"/>
</g>`;

const legends = [
  { point: [221, 370], retail: [192, 367], text: 'THE VEILED SEA', angle: -87, size: 13, reach: 81 },
  { point: [640, 571], retail: [527, 499], text: 'THE GREAT SEA', angle: -7, size: 12, reach: 54 },
];

const figures = [
  { point: [205, 502], retail: [188, 521], art: turtle, reach: 34 },
  { point: [644, 236], retail: [484, 326], art: octopus, reach: 35 },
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

// Position and foreshorten the artwork with the globe's local surface tangent.
export function drawSeaIllustrations(project, width, height, scale = 1, edition = 'forever') {
  const fade = Math.max(0, Math.min(1, (6.3 - scale) / 2));
  if (!fade) return '';
  const anchor = ({ point, retail }) => edition === 'retail' ? retail : point;
  const names = legends.map(legend => {
    const { text, angle, size, reach } = legend;
    const position = placement(project, width, height, anchor(legend), reach);
    if (!position) return '';
    return `<g transform="matrix(${position.matrix})" opacity="${position.opacity.toFixed(3)}">
      <text class="sea-atlas-label" transform="rotate(${angle})" dominant-baseline="central" text-anchor="middle"
        style="font-family:Baskerville,Georgia,serif;font-weight:600;font-size:${size}px;letter-spacing:.13em;fill:${ink};stroke:${paper}55;stroke-width:.45px">${text}</text>
    </g>`;
  }).join('');
  const animals = figures.map(figure => {
    const { art, reach } = figure;
    const position = placement(project, width, height, anchor(figure), reach);
    if (!position) return '';
    return `<g transform="matrix(${position.matrix})" opacity="${(.72 * position.opacity).toFixed(3)}">${art}</g>`;
  }).join('');
  return `<g class="sea-atlas-illustrations" aria-hidden="true" pointer-events="none" opacity="${fade.toFixed(3)}">${names}${animals}</g>`;
}
