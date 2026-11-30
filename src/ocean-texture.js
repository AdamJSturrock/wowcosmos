import { randomFrom } from './geometry.js';

const cache = new Map();
const size = 64;
const mask = size - 1;
const palette = [121, 118, 101];

function mix(from, to, t) {
  return from + (to - from) * t;
}

function ease(value) {
  return value * value * (3 - 2 * value);
}

function noise(lattice, x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const u = ease(x - ix);
  const v = ease(y - iy);
  const w = ease(z - iz);
  const xa = ix & mask;
  const xb = (ix + 1) & mask;
  const ya = (iy & mask) * size;
  const yb = ((iy + 1) & mask) * size;
  const za = (iz & mask) * size * size;
  const zb = ((iz + 1) & mask) * size * size;
  const lower = mix(mix(lattice[xa + ya + za], lattice[xb + ya + za], u),
    mix(lattice[xa + yb + za], lattice[xb + yb + za], u), v);
  const upper = mix(mix(lattice[xa + ya + zb], lattice[xb + ya + zb], u),
    mix(lattice[xa + yb + zb], lattice[xb + yb + zb], u), v);
  return mix(lower, upper, w);
}

// Paint at the atlas texture's native resolution. Evaluating every octave on
// the sphere gives the seam and both poles a single underlying 3D sample.
export function paintedOcean({ width = 2048, height = 1280, tint = palette, spherical = false } = {}) {
  const key = [width, height, ...tint, spherical].join(',');
  if (cache.has(key)) return cache.get(key);

  const sea = document.createElement('canvas');
  sea.width = width;
  sea.height = height;
  const ocean = sea.getContext('2d');
  const pixels = ocean.createImageData(width, height);
  const random = randomFrom('azeroth-ocean-pigment');
  const lattice = Float32Array.from({ length: size ** 3 }, () => 2 * random() - 1);
  const longitude = Array.from({ length: width }, (_, column) => {
    const angle = column === width - 1 ? -Math.PI : (column / Math.max(1, width - 1) * 2 - 1) * Math.PI;
    return [Math.sin(angle), Math.cos(angle)];
  });

  for (let row = 0; row < height; row++) {
    const angle = (.5 - row / Math.max(1, height - 1)) * Math.PI;
    // Keep the original equatorial pigment and align the outer chart to
    // the sphere before it meets the cap texture.
    const register = spherical ? 0 : ease(Math.max(0, Math.min(1, (Math.abs(angle) - .62) / .60)));
    const latitude = mix(angle, Math.atan(Math.sinh(angle)), register);
    const y = Math.sin(latitude);
    const latitudeRadius = Math.cos(latitude);
    for (let column = 0; column < width; column++) {
      const [sine, cosine] = longitude[column];
      const x = sine * latitudeRadius;
      const z = cosine * latitudeRadius;
      const wash = noise(lattice, x * 7, y * 7, z * 7);
      const dye = noise(lattice, x * 25 + 9, y * 25, z * 25);
      const mottle = noise(lattice, x * 64, y * 64 + 16, z * 64);
      const grain = noise(lattice, x * 215, y * 215, z * 215 + 26);
      const flecks = noise(lattice, x * 870 + 7, y * 870 + 12, z * 870);
      const weathering = wash * 5 + mottle * 7.5 + grain * 9.5 + flecks * 7;
      const pigment = dye * 9 + wash * 5 + grain * 2;
      const i = (row * width + column) * 4;
      pixels.data[i] = tint[0] + weathering + pigment;
      pixels.data[i + 1] = tint[1] + weathering + pigment * .43;
      pixels.data[i + 2] = tint[2] + weathering - pigment * .47;
      pixels.data[i + 3] = 255;
    }
  }
  ocean.putImageData(pixels, 0, 0);
  cache.set(key, sea);
  return sea;
}
