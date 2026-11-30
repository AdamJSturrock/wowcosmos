import { fireOutlineField } from './elemental-fire-outline.js';

// Effects use a 248px reference space and are projected at the preview or chart scale.
const turn = 2 * Math.PI;
const elementalIds = new Set(['firelands', 'throne-of-the-tides', 'deepholm']);
export const hasElementalPreviewEffect = id => elementalIds.has(id);
const clamp = value => Math.max(0, Math.min(1, value));
const fade = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

function randomStream(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// A periodic turbulence tile lets the currents flow continuously across the
// angular seam, without allocating or generating noise in the pixel loop.
const tileSize = 256;
const tileMask = tileSize - 1;
let turbulence;
function noiseTile() {
  const random = randomStream(4762);
  const tile = new Float32Array(tileSize * tileSize);
  for (const [cells, weight] of [[4, .52], [8, .27], [16, .14], [32, .07]]) {
    const lattice = Float32Array.from({ length: cells * cells }, random);
    for (let y = 0; y < tileSize; y++) {
      const v = y * cells / tileSize;
      const row = Math.floor(v);
      const nextRow = (row + 1) % cells;
      const dy = fade(v - row);
      for (let x = 0; x < tileSize; x++) {
        const u = x * cells / tileSize;
        const column = Math.floor(u);
        const nextColumn = (column + 1) % cells;
        const dx = fade(u - column);
        tile[y * tileSize + x] += weight * mix(
          mix(lattice[row * cells + column], lattice[row * cells + nextColumn], dx),
          mix(lattice[nextRow * cells + column], lattice[nextRow * cells + nextColumn], dx), dy);
      }
    }
  }
  return tile;
}

function noise(u, v) {
  return turbulence[((v | 0) & tileMask) * tileSize + ((u | 0) & tileMask)];
}

const fieldSize = 208;
const fields = new Map();
function createField(id, size = fieldSize) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(size, size);
  const coordinates = [];
  const fire = id === 'firelands';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + .5 - size / 2;
      const dy = y + .5 - size / 2;
      const r = Math.hypot(dx, dy) * 248 / size;
      const angle = Math.atan2(dy, dx);
      const u = (angle / turn + .5) * tileSize;
      if (fire) {
        const edge = 75 + Math.sin(angle * 3 + .8) * 5 + Math.cos(angle * 2) * 5 + Math.sin(angle * 6) * 2;
        if (r < edge - 19 || r > 121) continue;
        coordinates.push({ offset: (y * size + x) * 4, height: r - edge, u, lift: Math.sin(angle), margin: 122 - r });
      } else if (r < 121) {
        const shelter = .78 + .22 * Math.cos(angle + 1.7);
        coordinates.push({ offset: (y * size + x) * 4, r, u, shelter, spiral: 52 * Math.log1p(r / 26) });
      }
    }
  }
  return { canvas, ctx, pixels, coordinates };
}

function colorRamp(stops) {
  return Array.from({ length: 256 }, (_, index) => {
    const t = index / 255;
    const end = stops.findIndex(stop => stop[0] >= t);
    if (end === 0) return stops[0].slice(1);
    const [startAt, ...start] = stops[end - 1];
    const [endAt, ...finish] = stops[end];
    return start.map((channel, i) => Math.round(mix(channel, finish[i], (t - startAt) / (endAt - startAt))));
  });
}

const flameColors = colorRamp([
  [0, 46, 8, 18], [.22, 126, 15, 20], [.44, 224, 37, 11],
  [.66, 255, 104, 11], [.85, 255, 183, 43], [1, 255, 246, 175],
]);
const waterColors = colorRamp([
  [0, 4, 14, 35], [.23, 7, 39, 64], [.46, 9, 87, 113],
  [.65, 13, 151, 171], [.83, 78, 218, 217], [1, 218, 255, 239],
]);

function firePixels({ pixels, coordinates }, time) {
  const data = pixels.data;
  for (const { offset, height, u, lift, margin } of coordinates) {
    // Pull the flame toward the top of the chart while letting each tongue
    // shear sideways and separate from the rim as it rises.
    const strain = noise(3 * u + time * 10, 23 - time * 19);
    const flow = u + height * (.31 + lift * .4) + strain * 14;
    const billow = noise(flow * 4 + time * 9, 130 + height * 2.7 - time * 53);
    const filament = noise(9 * flow - time * 7, 60 + height * 4.9 - time * 70);
    const columns = noise(u * 3 + 75, 60 - time * 16);
    const reach = (21 + 36 * columns - 15 * lift) * (.55 + columns * .87);
    const body = (billow * .78 + filament * .34) - Math.max(0, height) / reach;
    const root = fade((height + 19) / 19);
    const flame = fade((body + .09) * 2.7) * root;
    const smoke = fade((margin - 2) / 16) * fade((body + .41) * 1.45) * root;
    const heat = clamp((body + .14) * 1.28 + .12 * filament);
    const [red, green, blue] = flameColors[(heat * 255) | 0];
    data[offset] = red;
    data[offset + 1] = green;
    data[offset + 2] = blue;
    data[offset + 3] = 255 * Math.max(smoke * .32, flame * fade(margin / 6));
  }
}

function waterPixels({ pixels, coordinates }, time) {
  const data = pixels.data;
  for (const { offset, r, u, shelter, spiral } of coordinates) {
    const run = u - time * 11 + spiral;
    const flow = noise(run * 2, 31 + r * 2.1 - time * 9);
    const lace = noise(run * 5 + flow * 29, 140 + r * 5.7 - time * 17);
    const swell = Math.sin(r * .27 - u * turn * 3 / tileSize + flow * 5.8 + time * 2.35);
    const ripples = Math.sin(r * .61 - u * turn * 5 / tileSize + lace * 8 + time * 3.2);
    const breakers = fade((swell - .40) * 2) * fade((lace - .28) * 3.5);
    const rim = fade((r - 42) / 29);
    const edge = 86 + 23 * flow + 8 * lace;
    const coverage = fade((edge + 15 - r) / 18);
    const reflection = .13 + .33 * flow + .09 * swell + .07 * ripples;
    const foam = rim * (.60 * breakers + .18 * fade((ripples - .7) * 3.3) * fade((swell + .4) * 1.6));
    const basinLight = fade(r / 74);
    const [red, green, blue] = waterColors[(clamp((reflection + foam) * shelter * (.62 + .38 * basinLight)) * 255) | 0];
    data[offset] = red;
    data[offset + 1] = green;
    data[offset + 2] = blue;
    data[offset + 3] = 255 * coverage * (.95 - .46 * fade((r - 86) / 29) + breakers * .05);
  }
}

const particleRandom = randomStream(10219);
const sparks = Array.from({ length: 46 }, () => ({
  angle: particleRandom() * turn, start: particleRandom(), speed: .23 + particleRandom() * .38,
  size: .45 + particleRandom() * 1.4, radius: 69 + particleRandom() * 16,
}));
const spray = Array.from({ length: 42 }, () => ({
  angle: particleRandom() * turn, start: particleRandom(), speed: .15 + particleRandom() * .22,
  size: .40 + particleRandom() * 1.03, radius: 84 + particleRandom() * 17,
}));

function drawParticles(ctx, fire, time) {
  const particles = fire ? sparks : spray;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  for (const { angle, start, speed, size, radius } of particles) {
    const life = (start + time * speed) % 1;
    const heading = angle + (fire ? .19 * life : time * .43 + life * .55);
    const distance = radius + life * (fire ? 32 : 12);
    const x = Math.cos(heading) * distance;
    const y = Math.sin(heading) * distance - (fire ? 16 * life : 0);
    const alpha = Math.sin(life * Math.PI) * fade((119 - Math.hypot(x, y)) / 11);
    ctx.globalAlpha = alpha * (fire ? .89 : .68);
    ctx.strokeStyle = fire ? '#ff641d' : '#81f0e5';
    ctx.lineWidth = size * 1.65;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.cos(heading) * size, y + (fire ? 2.6 : -1) * size);
    ctx.stroke();
    ctx.globalAlpha *= .83;
    ctx.fillStyle = fire ? '#fff1a0' : '#e7fff9';
    ctx.beginPath();
    ctx.arc(x, y, size * .46, 0, turn);
    ctx.fill();
  }
  ctx.restore();
}

function drawFluid(ctx, id, time, size = fieldSize) {
  turbulence ??= noiseTile();
  const key = id + '/' + size;
  if (!fields.has(key)) fields.set(key, createField(id, size));
  const field = fields.get(key);
  const fire = id === 'firelands';
  if (fire) firePixels(field, time);
  else waterPixels(field, time);
  field.ctx.putImageData(field.pixels, 0, 0);
  ctx.drawImage(field.canvas, -124, -124, 248, 248);
  drawParticles(ctx, fire, time);
}

const stoneRandom = randomStream(9451);
function stoneShape() {
  const vertices = [];
  const faces = [];
  const sides = 6;
  // Three offset cross-sections give each fragment a broad fracture face,
  // narrow shoulders and a chipped base instead of a symmetrical gem.
  const widths = Array.from({ length: sides }, () => .72 + stoneRandom() * .33);
  for (const [height, radius, twist] of [[-.83, .48, .22], [-.38, 1, 0], [.43, .79, -.14], [.72, .40, .08]]) {
    for (let i = 0; i < sides; i++) {
      const angle = i * turn / sides + twist;
      const width = widths[i] * radius * (.78 + stoneRandom() * .25);
      vertices.push([Math.cos(angle) * width, height + (stoneRandom() - .5) * .33, Math.sin(angle) * width]);
    }
  }
  function face(a, b, c) {
    faces.push({ corners: [a, b, c], tone: .78 + stoneRandom() * .43, seam: .26 + stoneRandom() * .51 });
  }
  for (let band = 0; band < 3; band++) {
    for (let i = 0; i < sides; i++) {
      const a = band * sides + i;
      const b = band * sides + (i + 1) % sides;
      face(a, a + sides, b);
      face(b, a + sides, b + sides);
    }
  }
  for (let i = 1; i < sides - 1; i++) {
    face(0, i, i + 1);
    face(18, 19 + i, 18 + i);
  }
  return { vertices, faces };
}

const formations = [
  [-67, -57, 28, 1.13], [-37, -83, 30, 1.32], [18, -79, 15, 1.08], [69, -60, 31, 1.17],
  [78, -19, 17, 1.55], [83, 31, 29, 1.12], [53, 71, 16, 1.22], [9, 76, 18, 1.03],
  [-31, 77, 26, 1.21], [-69, 49, 19, 1.46], [-85, 16, 27, 1.33], [-104, -30, 7, 1.31],
  [45, -102, 8, 1.15], [104, -6, 8, 1.25], [-57, 97, 6, 1.1], [-70, -90, 10, 1.12],
  [98, 61, 6, 1.3], [14, 101, 5, 1.22], [-103, 60, 6, 1.17], [83, -96, 5, 1.1],
].map(([x, y, size, stretch]) => ({
  x, y, size, stretch, phase: stoneRandom() * turn, spin: (stoneRandom() - .5) * .15,
  tilt: Math.atan2(y, x) + Math.PI / 2 + (stoneRandom() - .5) * .5,
  ochre: .48 + stoneRandom() * .72,
  ...stoneShape(),
}));

let stoneGrain;
function createStoneGrain() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const paint = canvas.getContext('2d');
  const pixels = paint.createImageData(96, 96);
  const random = randomStream(12821);
  for (let y = 0; y < 96; y++) {
    for (let x = 0; x < 96; x++) {
      const offset = (y * 96 + x) * 4;
      const weathering = noise(x * 2.67, y * 5.33) * .67 + noise(x * 7.96, y * 2.67) * .33;
      const grain = (weathering - .47) * 1.8 + (random() - .5) * .27;
      const vein = fade((1 - Math.abs(Math.sin(y * .39 + x * .11 + weathering * 6))) * 3 - 2.28);
      const lit = grain > 0;
      pixels.data[offset] = lit ? 226 : 10;
      pixels.data[offset + 1] = lit ? 208 : 13;
      pixels.data[offset + 2] = lit ? 168 : 21;
      pixels.data[offset + 3] = (Math.abs(grain) + vein * (lit ? .10 : .22)) * 117;
    }
  }
  paint.putImageData(pixels, 0, 0);
  return canvas;
}

function drawFormation(ctx, stone, grain, time, proportion) {
  const { x, y, stretch, phase, spin, tilt, ochre, vertices, faces } = stone;
  const size = stone.size * proportion;
  const pitch = Math.sin(time * .20 + phase) * .34;
  const turnY = phase + time * (spin + .10);
  const roll = tilt + Math.sin(time * .15 + phase) * .22;
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(pitch), Math.sin(pitch), Math.cos(turnY), Math.sin(turnY), Math.cos(roll), Math.sin(roll)];
  const ox = x + Math.sin(time * .32 + phase) * 4.2;
  const oy = y + Math.cos(time * .21 + phase) * 4.5;
  const points = vertices.map(([u, v, w]) => {
    const ry = v * stretch * cx - w * sx;
    const depth = v * stretch * sx + w * cx;
    const rx = u * cy + depth * sy;
    return [ox + size * (rx * cz - ry * sz), oy + size * (rx * sz + ry * cz), size * (depth * cy - u * sy)];
  });
  const silhouette = new Path2D();
  for (const { corners: [a, b, c], tone, seam } of faces) {
    const p = points[a], q = points[b], s = points[c];
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2];
    const vx = s[0] - p[0], vy = s[1] - p[1], vz = s[2] - p[2];
    const nz = ux * vy - uy * vx;
    if (nz >= 0) continue;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz;
    const light = Math.max(0, (.48 * nx - .66 * ny - .57 * nz) / Math.hypot(nx, ny, nz));
    const value = tone * (30 + 95 * light);
    ctx.fillStyle = `rgb(${value + 10 * ochre} ${value + 4 * ochre} ${value + 6 - 19 * light * ochre})`;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = .65;
    const face = new Path2D();
    face.moveTo(p[0], p[1]);
    face.lineTo(q[0], q[1]);
    face.lineTo(s[0], s[1]);
    face.closePath();
    silhouette.addPath(face);
    ctx.fill(face);
    ctx.stroke(face);
    ctx.strokeStyle = `rgba(230, 201, 156, ${.27 * light * proportion})`;
    ctx.lineWidth = .68;
    ctx.beginPath();
    ctx.moveTo(mix(p[0], q[0], seam), mix(p[1], q[1], seam));
    ctx.lineTo(mix(p[0], s[0], seam * .83), mix(p[1], s[1], seam * .83));
    ctx.lineTo(mix(q[0], s[0], .56), mix(q[1], s[1], .56));
    ctx.stroke();
  }
  ctx.save();
  ctx.clip(silhouette);
  ctx.translate(ox, oy);
  ctx.rotate(roll + .25 * sy);
  const extent = size * 2.7;
  ctx.drawImage(grain, -extent / 2, -extent / 2, extent, extent);
  ctx.restore();
}

function drawEarth(ctx, time, rockProportion = 1) {
  const shade = ctx.createRadialGradient(0, -2, 48, 0, -2, 116);
  shade.addColorStop(0, '#3d3438');
  shade.addColorStop(.5, '#514136ad');
  shade.addColorStop(1, '#28242f00');
  ctx.fillStyle = shade;
  ctx.fillRect(-120, -120, 240, 240);
  turbulence ??= noiseTile();
  stoneGrain ??= createStoneGrain();
  for (const stone of formations) drawFormation(ctx, stone, stoneGrain, time, rockProportion);
}

export function drawElementalPreviewEffect(ctx, id, time) {
  const seconds = time / 1000;
  if (id === 'deepholm') drawEarth(ctx, seconds);
  else drawFluid(ctx, id, seconds);
}

function drawCoastSparks(ctx, emitters, time) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ff9a45';
  ctx.fillStyle = '#ffe0a2';
  emitters.forEach(([x, y], index) => {
    const phase = (index * .618 + time * (.42 + (index % 7) * .023)) % 1;
    const u = x + phase * (8 * Math.sin(index * 4.1) + 3);
    const v = y - phase * (9 + index % 15);
    const size = .24 + (index % 5) * .085;
    ctx.globalAlpha = .84 * Math.sin(phase * Math.PI) ** 1.5;
    ctx.lineWidth = size * 1.45;
    ctx.beginPath();
    ctx.moveTo(u, v);
    ctx.lineTo(u - phase, v + 1.4 + size);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(u, v, size, 0, turn);
    ctx.fill();
  });
  ctx.restore();
}

export function createElementalChartEffect(id, artwork) {
  if (!hasElementalPreviewEffect(id) || !artwork) return;
  const fire = id === 'firelands' ? fireOutlineField(artwork) : undefined;
  const canvas = document.createElement('canvas');
  // Keep motion rendering at a fixed cost when the user zooms deep into the chart.
  const scale = 2.15;
  const chartWidth = 248;
  const chartHeight = chartWidth * artwork.height / artwork.width;
  const padding = 38;
  canvas.width = Math.ceil((chartWidth + 2 * padding) * scale);
  canvas.height = Math.ceil((chartHeight + 2 * padding) * scale);
  const ink = canvas.getContext('2d');
  let frame;
  return (ctx, left, top, width, height, time) => {
    const next = Math.floor(time / 34);
    if (next !== frame) {
      frame = next;
      const seconds = next * .034;
      ink.clearRect(0, 0, canvas.width, canvas.height);
      ink.save();
      ink.scale(scale, scale);
      ink.translate(padding, padding);
      if (fire) {
        turbulence ??= noiseTile();
        firePixels(fire, seconds);
        fire.ctx.putImageData(fire.pixels, 0, 0);
        ink.translate(-fire.padding, -fire.padding);
        ink.drawImage(fire.canvas, 0, 0, fire.canvas.width / fire.scale, fire.canvas.height / fire.scale);
        drawCoastSparks(ink, fire.emitters, seconds);
      } else {
        ink.translate(chartWidth * .5, chartHeight * (id === 'deepholm' ? .50 : .53));
        if (id === 'deepholm') {
          ink.scale(1.10, .93);
          drawEarth(ink, seconds, .76);
        } else {
          ink.scale(.71, chartHeight * 1.18 / 248);
          drawFluid(ink, id, seconds, 374);
        }
      }
      ink.restore();
    }
    const dx = width / chartWidth;
    const dy = height / chartHeight;
    ctx.drawImage(canvas, left - padding * dx, top - padding * dy, canvas.width / scale * dx, canvas.height / scale * dy);
  };
}
