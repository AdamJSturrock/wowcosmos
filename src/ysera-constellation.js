import { randomFrom } from './geometry.js';
import { drawMoon, loadMoonSurface } from './moon-surface.js';

const center = [600, 172];
const moonRadius = 92;
const turn = Math.PI * 2;
// Positions and relative brightness in the constellation's design frame.
const stars = [
  [486, 390, 1], [542, 390, .48], [498, 418, .25], [530, 443, .17],
  [422, 443, .48], [289, 482, .74], [683, 471, .72], [971, 398, .21],
  [1056, 443, .75], [856, 499, .37], [637, 509, .19], [541, 521, .17],
  [537, 537, .18], [683, 541, .17], [581, 607, .28],
  [171, 595, .49], [161, 555, .28], [602, 765, .67],
];
const streams = [
  { angle: -2.7, spread: .17, strength: .69 },
  { angle: -2.11, spread: .39, strength: .38 },
  { angle: -1.08, spread: .19, strength: .68 },
  { angle: -.27, spread: .23, strength: .60 },
  { angle: .64, spread: .30, strength: .39 },
  { angle: 1.28, spread: .28, strength: .66 },
  { angle: 1.96, spread: .33, strength: .79 },
  { angle: 2.72, spread: .20, strength: .52 },
];

function radialLight(context, x, y, radius, stops) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function makeCorona() {
  const canvas = document.createElement('canvas');
  const size = canvas.width = canvas.height = 600;
  const context = canvas.getContext('2d');
  const image = context.createImageData(size, size);
  const segments = 720;
  const field = Array.from({ length: segments }, (_, index) => {
    const angle = (index / segments - .5) * turn;
    const stream = streams.reduce((sum, { angle: base, spread, strength }) => {
      const difference = Math.atan2(Math.sin(angle - base), Math.cos(angle - base));
      return sum + Math.exp(-((difference / spread) ** 2)) * strength;
    }, 0);
    const texture = .76 + .12 * Math.sin(angle * 13) + .08 * Math.cos(angle * 29) + .04 * Math.sin(angle * 67);
    return [stream, texture, angle];
  });
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (x + .5 - size / 2) / moonRadius;
    const dy = (y + .5 - size / 2) / moonRadius;
    const distance = Math.hypot(dx, dy);
    if (distance < .99 || distance > 3.24) continue;
    const index = Math.floor((Math.atan2(dy, dx) / turn + .5) * field.length) % field.length;
    const [stream, texture, angle] = field[index];
    const altitude = Math.max(0, distance - 1);
    const limb = Math.exp(-altitude * (31 + texture * 12));
    const silk = .7 + .3 * Math.cos(angle * 42 + altitude * 10 + Math.sin(angle * 11));
    const plume = stream * (.75 + silk * .25) * Math.exp(-altitude * (2.8 - stream));
    const aura = .23 * Math.exp(-altitude * 4.4) + texture * .39 * Math.exp(-altitude * 8.2);
    const fade = Math.min(1, (3.24 - distance) / .32);
    const shade = Math.exp(-altitude * 6.5);
    const pixel = (y * size + x) * 4;
    image.data[pixel] = 61 + 153 * shade;
    image.data[pixel + 1] = 94 + 133 * shade;
    image.data[pixel + 2] = 176 + 74 * shade;
    image.data[pixel + 3] = 255 * fade * Math.min(.94, limb * (.40 + stream * .32) + aura + plume * .31);
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

function paintSky(context, width, height) {
  const random = randomFrom('ysera-deep-sky');
  const count = Math.min(1600, Math.round(width * height / 950));
  context.save();
  for (let index = 0; index < count; index++) {
    const x = random() * width;
    const y = random() * height;
    const light = random();
    const size = .19 + light ** 5 * .83;
    context.fillStyle = index % 9 ? '#aac9f7' : '#edddc1';
    context.globalAlpha = .07 + light ** 3 * .54;
    context.beginPath();
    context.arc(x, y, size, 0, turn);
    context.fill();
  }
  context.restore();
}

function trailPoint([start, controlA, controlB, end], t) {
  const weight = 1 - t;
  return start.map((value, i) => weight ** 3 * value + 3 * weight ** 2 * t * controlA[i] +
    3 * weight * t ** 2 * controlB[i] + t ** 3 * end[i]);
}

function paintTrail(context, points, strength, seed) {
  const random = randomFrom(seed);
  for (let index = 0; index < 95; index++) {
    const t = index / 95;
    const [x, y] = trailPoint(points, t);
    const opacity = strength * (1 - t) ** .65;
    context.globalAlpha = opacity * .44;
    radialLight(context, x, y, 11 + t * 14, [[0, '#6caaff63'], [.37, '#5c89e422'], [1, '#537dee00']]);
    context.globalAlpha = opacity * .55;
    radialLight(context, x, y, 3.3 + random() * 2, [[0, '#d2edff72'], [.36, '#a1cdff38'], [1, '#86c6ff00']]);
  }
  for (let index = 0; index < 135; index++) {
    const t = random();
    const [x, y] = trailPoint(points, t);
    const drift = (random() - .5) * (6 + t * 30);
    context.globalAlpha = (1 - t * .68) * random() * strength;
    context.fillStyle = index % 7 ? '#a6dcff' : '#eef9ff';
    context.beginPath();
    context.arc(x + drift, y + (random() - .5) * (5 + t * 23), .28 + random() ** 3 * 1.1, 0, turn);
    context.fill();
  }
  context.globalAlpha = 1;
}

function paintStar(context, x, y, light, angle) {
  const spread = 6 + light * 36;
  radialLight(context, x, y, spread * 1.5,
    [[0, '#739cff33'], [.29, '#6996ef26'], [.62, '#4482e50b'], [1, '#4b76ee00']]);
  radialLight(context, x, y, spread * .65,
    [[0, '#d7f1ffda'], [.18, '#b5dbff73'], [.41, '#7bbaff1e'], [1, '#8dc2ff00']]);
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  for (const [length, width, opacity] of [[spread, light * 2 + .6, .72], [spread * .91, light * 1.6 + .55, .64]]) {
    const beam = context.createLinearGradient(-length, 0, length, 0);
    beam.addColorStop(0, '#a3d2ff00');
    beam.addColorStop(.3, '#a3d2ff39');
    beam.addColorStop(.5, '#e1f5ffd8');
    beam.addColorStop(.7, '#a3d2ff39');
    beam.addColorStop(1, '#a3d2ff00');
    context.globalAlpha = opacity * Math.min(1, light * 2.7);
    context.fillStyle = beam;
    context.beginPath();
    context.moveTo(-length, 0);
    context.quadraticCurveTo(-length * .22, -width * .13, 0, -width);
    context.quadraticCurveTo(length * .21, -width * .12, length, 0);
    context.quadraticCurveTo(length * .21, width * .12, 0, width);
    context.quadraticCurveTo(-length * .22, width * .13, -length, 0);
    context.fill();
    context.rotate(Math.PI / 2);
  }
  context.restore();
  radialLight(context, x, y, .95 + light * 3.9,
    [[0, '#f9fcff'], [.34, '#e8f6ffe0'], [1, '#c8e3ff00']]);
}

export function renderYseraConstellation(canvas) {
  const context = canvas.getContext('2d');
  const corona = makeCorona();
  const moon = document.createElement('canvas');
  const moonSize = moon.width = moon.height = 420;
  let hasMoon = false;

  function paint() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    paintSky(context, width, height);
    const scale = Math.min(width / 1100, height / 815);
    context.translate((width - 1200 * scale) / 2, (height - 815 * scale) / 2);
    context.scale(scale, scale);
    const [x, y] = center;
    radialLight(context, x - 92, y + 150, 395,
      [[0, '#5365b838'], [.32, '#424e9f23'], [.77, '#344b980d'], [1, '#344b9800']]);
    radialLight(context, x + 89, y + 69, 290,
      [[0, '#4d8fcd32'], [.42, '#3f78bd20'], [1, '#304a9300']]);
    context.globalCompositeOperation = 'screen';
    context.drawImage(corona, x - corona.width / 2, y - corona.height / 2);
    paintTrail(context, [[554, 233], [528, 326], [427, 299], [385, 376]], .95, 'ysera-west-stream');
    paintTrail(context, [[654, 226], [668, 281], [691, 295], [736, 325]], .61, 'ysera-east-stream');
    stars.forEach(([sx, sy, light], i) => paintStar(context, sx, sy, light, i === 0 ? -.63 : (i % 3 - 1) * .11));
    context.globalCompositeOperation = 'source-over';
    context.fillStyle = '#0c1425';
    context.beginPath();
    context.arc(x, y, moonRadius, 0, turn);
    context.fill();
    if (hasMoon) {
      const size = moonRadius / .445;
      context.save();
      context.clip();
      context.drawImage(moon, x - size / 2, y - size / 2, size, size);
      context.fillStyle = '#13213a48';
      context.fillRect(x - moonRadius, y - moonRadius, moonRadius * 2, moonRadius * 2);
      context.restore();
    }
  }

  const observer = new ResizeObserver(paint);
  observer.observe(canvas);
  loadMoonSurface('white-lady').then(surface => {
    drawMoon(moon, { ...surface, ambient: .14 }, { yaw: -.28, pitch: .16 }, [-.16, -.28, -.94]);
    hasMoon = true;
    paint();
  });
  paint();
}
