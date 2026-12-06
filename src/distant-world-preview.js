import { distantWorldArt } from './distant-world-art.js';
import { drawMoon, valueNoise3D } from './moon-surface.js';
import { drawMapFragments } from './worlds-fragments.js';
import { drawCosmicPreview } from './cosmic-previews.js';
import { randomFrom } from './geometry.js';

const size = 156;
const defaultPalette = ['#111827', '#3b4963', '#8998b4'];
const previews = new WeakMap();
const previewSurfaces = new WeakMap();
const textures = new WeakMap();
const thumbnailWidth = 192;
const thumbnailColumns = 7;
let thumbnailSheet;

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

export function hasDistantWorldSurface(entry) {
  return !['cleaved', 'cosmic-preview', 'fragment', 'map-fragment', 'sector'].includes(entry.surface?.style);
}

function buildTexture(entry, mapWidth) {
  const { style, palette = defaultPalette, impactScar = false } = entry.surface ?? {};
  const [dark, middle, bright] = defaultPalette.map((fallback, index) => pigment(palette[index], fallback));
  const seed = seedFor(entry.id || entry.name);
  const terrain = (x, y, z, scale, offset) => valueNoise3D(x, y, z, scale, seed + offset);
  const mapHeight = mapWidth / 2;
  const pixels = new Uint8ClampedArray(mapWidth * mapHeight * 3);
  for (let row = 0; row < mapHeight; row++) {
    const latitude = (.5 - (row + .5) / mapHeight) * Math.PI;
    const y = Math.sin(latitude);
    const ring = Math.cos(latitude);
    for (let column = 0; column < mapWidth; column++) {
      const longitude = ((column + .5) / mapWidth - .5) * Math.PI * 2;
      const x = ring * Math.sin(longitude);
      const z = ring * Math.cos(longitude);
      const warp = (terrain(x, y, z, 3.5, 0) - .5) * .29;
      const broad = terrain(x + warp, y - warp, z, 4.7, 13);
      const ridges = terrain(x + warp, y, z - warp, 13, 29);
      const grain = terrain(x, y, z, 37, 43);
      const grit = terrain(x, y, z, 104, 59);
      const relief = broad * .66 + ridges * .23 + grain * .11;
      const ridge = (1 - Math.abs(ridges * 2 - 1)) ** 5;
      const elevation = clamp(.25 + (relief - .39) * 2.5 + .14 * ridge + .13 * (grit - .5));
      let low = dark, mid = middle, high = bright, value = elevation;
      switch (style) {
        case 'verdant':
          if (relief < .47) {
            low = dark.map((channel, index) => channel * [.50, .72, 1.15][index]);
            value = .18 + grain * .29 + grit * .10;
          } else value = clamp(.38 + (relief - .47) * 2.7 + ridge * .12 + grit * .10);
          break;
        case 'salt':
        case 'red-ocean':
          if (relief < (style === 'salt' ? .455 : .57)) {
            low = style === 'salt' ? [49, 31, 80] : [56, 13, 29];
            mid = style === 'salt' ? [115, 71, 160] : [163, 43, 54];
            high = mid;
            value = .28 + grain * .4;
          } else value = clamp(elevation + .23 * (1 - smooth(Math.abs(relief - (style === 'salt' ? .467 : .58)) * 38)));
          break;
        case 'desert':
          value = clamp(elevation * .84 + .19 * Math.sin(latitude * 34 + broad * 10 + ridges * 4) * (.5 + grain * .5));
          break;
        case 'ice':
          value = clamp(.19 + elevation * .73 + .22 * smooth((Math.abs(y) - .53) * 2.8) - .16 * ridge);
          break;
        case 'fel':
        case 'void':
          value = clamp(.13 + elevation * .56 + (1 - smooth(Math.abs(broad - .46 + .08 * ridges) * 30)) * .61);
          break;
        case 'prison':
          value = clamp(elevation * .75 + ridge * .22);
          break;
      }
      const scar = impactScar ? 1 - smooth((Math.hypot(x - .37, y + .10, z - .89) + grain * .09 - .10) / .23) : 0;
      const offset = 3 * (row * mapWidth + column);
      for (let channel = 0; channel < 3; channel++) {
        const pigment = value < .56 ? mix(low[channel], mid[channel], value / .56) :
          mix(mid[channel], high[channel], (value - .56) / .44);
        pixels[offset + channel] = mix(pigment, [78, 38, 92][channel] + 20 * grain, scar);
      }
    }
  }
  return { pixels, mapWidth, mapHeight, rim: middle, ambient: .52 };
}

function loadImage(url) {
  const image = new Image();
  image.src = url;
  return image.decode().then(() => image);
}

export function loadDistantWorldThumbnails() {
  thumbnailSheet ??= loadImage(new URL('./distant-world-thumbnails.webp', import.meta.url).href).catch(() => null);
  return thumbnailSheet;
}

function readSurface(entry, canvas) {
  const { width: mapWidth, height: mapHeight } = canvas;
  const rgba = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, mapWidth, mapHeight).data;
  const pixels = new Uint8ClampedArray(mapWidth * mapHeight * 3);
  for (let source = 0, target = 0; source < rgba.length; source += 4, target += 3) {
    pixels[target] = rgba[source];
    pixels[target + 1] = rgba[source + 1];
    pixels[target + 2] = rgba[source + 2];
  }
  const rim = pigment(entry.surface?.palette?.[1] ?? defaultPalette[1], defaultPalette[1]);
  return { pixels, mapWidth, mapHeight, rim, ambient: .56 };
}

function drawImageRegion(image, left, top, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, left, top, width, height, 0, 0, width, height);
  return canvas;
}

export function loadDistantWorldSurface(entry) {
  if (!textures.has(entry)) {
    const fallback = () => buildTexture(entry, 768);
    const texture = distantWorldArt.has(entry.id)
      ? loadImage(new URL(`./world-surface-${entry.id}.webp`, import.meta.url).href)
        .then(image => readSurface(entry, drawImageRegion(image, 0, 0, image.naturalWidth, image.naturalHeight)))
        .catch(fallback)
      : Promise.resolve().then(fallback);
    textures.set(entry, texture);
  }
  return textures.get(entry);
}

function fragmentEdge(x, y, variant) {
  const angle = Math.atan2(y * 1.15, x);
  const edge = .88 + .12 * Math.cos(angle * 3 + variant) + .058 * Math.cos(angle * 7 - variant) +
    .033 * Math.cos(angle * 13 + variant);
  return Math.hypot(x, y * 1.15) / edge;
}

function createFragment(entry) {
  const { palette = defaultPalette } = entry.surface ?? {};
  const [dark, middle, bright] = defaultPalette.map((fallback, index) => pigment(palette[index], fallback));
  const seed = seedFor(entry.id || entry.name);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const frame = context.createImageData(size, size);
  const pixels = frame.data;
  const radius = size * .405;
  const variant = (seed >>> 0) / 4294967295 * Math.PI * 2;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = (px + .5 - size / 2) / radius, y = (py + .5 - size / 2) / radius;
      const distance = fragmentEdge(x, y, variant);
      const coverage = clamp(.5 + (1 - distance) * radius);
      const intoHalo = Math.max(0, distance - .96);
      const halo = .15 * (1 - smooth(intoHalo / .27)) * (1 - coverage);
      if (!coverage && !halo) continue;

      const z = Math.sqrt(Math.max(0, 1 - distance ** 2));
      const u = Math.atan2(x, z);
      const v = Math.asin(clamp((1 - y) / 2) * 2 - 1);
      const broad = noise(u * 4.8, v * 5.2, seed);
      const grain = noise(u * 29, v * 37, seed + 1);
      const albedo = clamp(.18 + .59 * broad + .24 * grain);
      const shade = .34 + .67 * Math.max(0, -.44 * x - .51 * y + .74 * z);
      const bevel = 1 - .35 * smooth((y - .16) * 6 + .28 * x);
      const rim = (1 - z) ** 3 * (.14 + .20 * shade);
      const weight = coverage / (coverage + halo);
      const offset = (py * size + px) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const high = bright[channel];
        const color = albedo < .56 ? mix(dark[channel], middle[channel], albedo / .56) :
          mix(middle[channel], high, (albedo - .56) / .44);
        pixels[offset + channel] = mix(high, mix(color * shade * bevel, high, rim), weight);
      }
      pixels[offset + 3] = 255 * (coverage + halo);
    }
  }
  context.putImageData(frame, 0, 0);
  return canvas;
}

function createSector(entry) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const seed = seedFor(entry.id);
  const color = entry.surface.palette[2];
  for (let i = 0; i < 62; i++) {
    const x = (grain(i, 0, seed) - .5) * 132;
    const y = (grain(i, 1, seed) - .5) * 90 + x * .22;
    context.globalAlpha = .21 + grain(i, 2, seed) * .78;
    context.fillStyle = color;
    context.beginPath();
    context.arc(size / 2 + x, size / 2 + y, .55 + 1.6 * grain(i, 3, seed), 0, Math.PI * 2);
    context.fill();
  }
  return canvas;
}

function createCleavedWorld(entry) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 384;
  const globe = document.createElement('canvas');
  globe.width = globe.height = 272;
  const radius = globe.width * .445;
  drawMoon(globe, { ...buildTexture(entry, 320), ambient: .31 }, { yaw: -.19, pitch: .29 }, [-.65, .43, .64]);
  const ink = canvas.getContext('2d');
  ink.translate(192, 192);
  ink.rotate(-.34);
  const halo = ink.createRadialGradient(0, 0, 2, 0, 0, 176);
  halo.addColorStop(0, '#7846c778');
  halo.addColorStop(.43, '#62299c48');
  halo.addColorStop(1, '#47266500');
  ink.fillStyle = halo;
  ink.fillRect(-178, -178, 356, 356);
  const random = randomFrom(entry.id);
  const seam = Array.from({ length: 35 }, (_, i) => {
    const t = i / 34;
    const width = Math.sin(t * Math.PI);
    return [width * ((random() - .5) * 22 + Math.sin(t * 29) * 5), (t * 2 - 1) * radius];
  });
  for (const side of [-1, 1]) {
    ink.save();
    ink.translate(side * 36, side * 12);
    ink.rotate(side * .055);
    const thickness = side < 0 ? 35 : 23;
    const inner = seam.map(([x, y]) => [x - side * Math.sqrt(Math.max(0, 1 - (y / radius) ** 2)) * thickness, y]);
    const rim = new Path2D();
    for (const [x, y] of seam) rim.lineTo(x, y);
    for (const [x, y] of [...inner].reverse()) rim.lineTo(x, y);
    rim.closePath();

    // The nearest edge of each cut catches violet light from the exposed core.
    ink.save();
    ink.clip(rim);
    ink.fillStyle = '#322046';
    ink.fillRect(-thickness - 16, -radius, (thickness + 16) * 2, radius * 2);
    const core = ink.createRadialGradient(-side * thickness, 0, 0, 0, 0, radius);
    core.addColorStop(0, '#ffd9ff');
    core.addColorStop(.11, '#c499f5');
    core.addColorStop(.30, '#743ba4');
    core.addColorStop(.55, '#462354');
    core.addColorStop(.84, '#241c34');
    core.addColorStop(1, '#5c436c');
    ink.fillStyle = core;
    ink.fillRect(-radius, -radius, radius * 2, radius * 2);
    for (let index = 0; index < 85; index++) {
      const x = (random() - .5) * (thickness + 20) * 2, y = (random() * 2 - 1) * radius;
      ink.strokeStyle = index % 5 === 0 ? '#ffd5f28a' : '#15102269';
      ink.lineWidth = .3 + random() * 1.5;
      ink.beginPath();
      ink.moveTo(x, y);
      ink.lineTo(x + (random() - .5) * 8, y + 4 + random() * 15);
      ink.stroke();
    }
    ink.restore();

    const crust = new Path2D();
    for (const [x, y] of seam) crust.lineTo(x, y);
    crust.arc(0, 0, radius, Math.PI / 2, -Math.PI / 2, side > 0);
    crust.closePath();
    ink.save();
    ink.clip(crust);
    ink.drawImage(globe, -globe.width / 2, -globe.height / 2);
    ink.restore();
    ink.beginPath();
    for (const [x, y] of seam) ink.lineTo(x, y);
    ink.strokeStyle = '#e9c1ff9e';
    ink.lineWidth = 1.65;
    ink.stroke();
    ink.restore();
  }
  for (let index = 0; index < 91; index++) {
    const spread = random();
    const x = (random() - .5) * (26 + spread * 111);
    const y = (random() - .5) * 302;
    const rock = .45 + random() ** 4 * 5;
    ink.fillStyle = index % 6 === 0 ? '#e1bdffcd' : index % 3 ? '#68527c9c' : '#a38bb18b';
    ink.beginPath();
    ink.moveTo(x + rock, y);
    ink.lineTo(x - rock * .1, y - rock * .72);
    ink.lineTo(x - rock * .82, y + rock * .48);
    ink.lineTo(x + rock * .08, y + rock);
    ink.fill();
  }
  return canvas;
}

export function loadDistantWorldPreviewSurface(entry) {
  if (!hasDistantWorldSurface(entry)) return Promise.resolve(null);
  if (!previewSurfaces.has(entry)) {
    const promise = (async () => {
      const slot = distantWorldArt.get(entry.id);
      const sheet = slot === undefined ? null : await loadDistantWorldThumbnails();
      if (sheet) {
        const left = slot % thumbnailColumns * thumbnailWidth;
        const top = Math.floor(slot / thumbnailColumns) * thumbnailWidth;
        const region = drawImageRegion(sheet, left, top, thumbnailWidth, thumbnailWidth / 2);
        return readSurface(entry, region);
      }
      return buildTexture(entry, 192);
    })();
    previewSurfaces.set(entry, promise);
  }
  return previewSurfaces.get(entry);
}

async function createPreview(entry) {
  if (hasDistantWorldSurface(entry)) {
    const surface = await loadDistantWorldPreviewSurface(entry);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    drawMoon(canvas, surface, { zoom: .91 });
    return canvas;
  }
  const slot = distantWorldArt.get(entry.id);
  const sheet = slot === undefined ? null : await loadDistantWorldThumbnails();
  if (sheet) {
    const left = slot % thumbnailColumns * thumbnailWidth;
    const top = Math.floor(slot / thumbnailColumns) * thumbnailWidth;
    return drawImageRegion(sheet, left, top, thumbnailWidth, thumbnailWidth);
  }
  if (entry.surface?.style === 'fragment') return createFragment(entry);
  if (entry.surface?.style === 'sector') return createSector(entry);
  if (entry.surface?.style === 'cleaved') return createCleavedWorld(entry);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  drawMoon(canvas, buildTexture(entry, 192), { zoom: .91 });
  return canvas;
}

export function paintDistantWorld(canvas, entry, { detail = false, isCurrent = () => true } = {}) {
  if (entry.surface?.style === 'map-fragment') return drawMapFragments(canvas, entry.mapId).catch(() => {});
  const context = canvas.getContext('2d');
  if (!context) return;
  const length = Math.min(canvas.width, canvas.height);
  const draw = image => {
    if (!isCurrent()) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, (canvas.width - length) / 2, (canvas.height - length) / 2, length, length);
  };
  const paintPreview = () => {
    if (!previews.has(entry)) previews.set(entry, createPreview(entry));
    return previews.get(entry).then(draw);
  };
  if (entry.surface?.style === 'cosmic-preview') {
    const fallback = distantWorldArt.has(entry.id) ? paintPreview : undefined;
    return drawCosmicPreview(canvas, entry.mapId, 0, fallback);
  }
  if (detail && !hasDistantWorldSurface(entry) && distantWorldArt.has(entry.id)) {
    return loadImage(new URL(`./world-surface-${entry.id}.webp`, import.meta.url).href)
      .then(draw, paintPreview);
  }
  return paintPreview();
}
