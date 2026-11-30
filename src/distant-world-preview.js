import { drawMapFragments } from './worlds-fragments.js';

const size = 156;
const defaultPalette = ['#111827', '#3b4963', '#8998b4'];
const previews = new WeakMap();

const clamp = value => Math.max(0, Math.min(1, value));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t); };

function seedFor(label) {
  let seed = 2166136261;
  for (const char of label) seed = Math.imul(seed ^ char.codePointAt(0), 16777619);
  return seed;
}

function pigment(hex, fallback) {
  const value = /^#[0-9a-f]{6}$/i.test(hex) ? hex : fallback;
  return [1, 3, 5].map(offset => Number.parseInt(value.slice(offset, offset + 2), 16));
}

function grain(x, y, seed) {
  let value = Math.imul(x + seed, 0x45d9f3b) ^ Math.imul(y - seed, 0x119de1f3);
  value = Math.imul(value ^ value >>> 16, 0x45d9f3b);
  return ((value ^ value >>> 16) >>> 0) / 4294967295;
}

function noise(x, y, seed) {
  const u = Math.floor(x), v = Math.floor(y);
  const dx = smooth(x - u), dy = smooth(y - v);
  return mix(mix(grain(u, v, seed), grain(u + 1, v, seed), dx),
    mix(grain(u, v + 1, seed), grain(u + 1, v + 1, seed), dx), dy);
}

function terrain(style, x, y, seed) {
  if (style === 'unknown') return .51 + .13 * x - .13 * y;
  const broad = noise(x * 3.1, y * 3.1, seed);
  const detail = noise(x * 11, y * 10, seed + 1);
  const fleck = noise(x * 33, y * 31, seed + 2);
  const raised = .58 * broad + .30 * detail + .12 * fleck;

  switch (style) {
    case 'verdant': return .22 + .55 * smooth((raised - .21) * 1.9) + .09 * fleck;
    case 'fel': return .26 + .24 * raised + .46 * (1 - smooth(Math.abs(broad - .48 + .09 * detail) * 24));
    case 'ice': return .37 + .46 * raised + .15 * (1 - Math.abs(2 * detail - 1));
    case 'desert': return .23 + .55 * raised + .14 * Math.sin(y * 27 + x * 3 + broad * 5);
    case 'void': return .25 + .25 * raised + .32 * Math.max(0, Math.sin(5 * x - 17 * y + broad * 8)) ** 4;
    case 'prison': return .23 + .41 * raised + .19 * (1 - smooth(Math.abs(detail - .52) * 16));
    case 'fragment': return .30 + .68 * raised;
    default: return .18 + .71 * raised + .10 * Math.abs(2 * detail - 1);
  }
}

function fragmentEdge(x, y, variant) {
  const angle = Math.atan2(y * 1.15, x);
  const edge = .88 + .12 * Math.cos(angle * 3 + variant) + .058 * Math.cos(angle * 7 - variant) +
    .033 * Math.cos(angle * 13 + variant);
  return Math.hypot(x, y * 1.15) / edge;
}

function createPreview(entry) {
  const { style = 'unknown', palette = defaultPalette, impactScar = false } = entry.surface ?? {};
  const [dark, middle, bright] = defaultPalette.map((fallback, index) => pigment(palette[index], fallback));
  const seed = seedFor(entry.id || entry.name || style);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const frame = context.createImageData(size, size);
  const pixels = frame.data;
  const radius = size * .405;
  const wasteland = [79, 49, 81];
  const variant = (seed >>> 0) / 4294967295 * Math.PI * 2;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = (px + .5 - size / 2) / radius, y = (py + .5 - size / 2) / radius;
      const distance = style === 'fragment' ? fragmentEdge(x, y, variant) : Math.hypot(x, y);
      const coverage = clamp(.5 + (1 - distance) * radius);
      const intoHalo = Math.max(0, distance - .96);
      const halo = .15 * (1 - smooth(intoHalo / .27)) * (1 - coverage);
      if (!coverage && !halo) continue;

      const z = Math.sqrt(Math.max(0, 1 - distance ** 2));
      const u = Math.atan2(x, z);
      const v = Math.asin(clamp((1 - y) / 2) * 2 - 1);
      const albedo = coverage ? clamp(terrain(style, u, v, seed)) : 0;
      const scar = impactScar && coverage ? 1 - smooth((Math.hypot(u - .38, v + .10) +
        .12 * noise(u * 9, v * 9, seed + 5) - .12) / .25) : 0;
      const shade = .34 + .67 * Math.max(0, -.44 * x - .51 * y + .74 * z);
      const bevel = style === 'fragment' ? 1 - .35 * smooth((y - .16) * 6 + .28 * x) : 1;
      const rim = (1 - z) ** 3 * (.14 + .20 * shade);
      const weight = coverage / (coverage + halo);
      const offset = (py * size + px) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const high = bright[channel];
        const color = albedo < .56 ? mix(dark[channel], middle[channel], albedo / .56) :
          mix(middle[channel], high, (albedo - .56) / .44);
        pixels[offset + channel] = mix(high, mix(mix(color, wasteland[channel], scar) * shade * bevel, high, rim), weight);
      }
      pixels[offset + 3] = 255 * (coverage + halo);
    }
  }
  context.putImageData(frame, 0, 0);
  return canvas;
}

// Catalog swatches suggest only the features the source supports. Worlds
// without a description receive an abstract disk instead of terrain.
export function paintDistantWorld(canvas, entry) {
  if (entry.surface?.style === 'map-fragment') return drawMapFragments(canvas, entry.mapId).catch(() => {});
  const context = canvas.getContext('2d');
  if (!context) return;
  if (!previews.has(entry)) previews.set(entry, createPreview(entry));
  const length = Math.min(canvas.width, canvas.height);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(previews.get(entry), (canvas.width - length) / 2, (canvas.height - length) / 2, length, length);
}
