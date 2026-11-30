import { drawVoidstormField } from './voidstorm-field.js';
import { randomFrom } from './geometry.js';
import { loadMardumPlanet, paintMardumPlanet } from './mardum-planet.js';

const skies = new Map();
const tau = Math.PI * 2;

function hash(x, y, seed) {
  const coordinate = Math.imul(x + 11, 0x7feb352d) ^ Math.imul(y + 101, 0x846ca68b) ^ seed;
  let value = Math.imul(coordinate ^ (coordinate >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 15), 0x45d9f3b);
  return ((value ^ (value >>> 16)) >>> 0) / 0xffffffff;
}

const mix = (a, b, t) => a + (b - a) * t;
const fade = value => value * value * (3 - 2 * value);

function noise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = fade(x - ix);
  const v = fade(y - iy);
  return mix(
    mix(hash(ix, iy, seed), hash(ix + 1, iy, seed), u),
    mix(hash(ix, iy + 1, seed), hash(ix + 1, iy + 1, seed), u),
    v,
  );
}

function clouds(x, y, seed) {
  return .53 * noise(x, y, seed) + .27 * noise(x * 2.03, y * 2.03, seed + 1)
    + .13 * noise(x * 4.09, y * 4.09, seed + 2) + .07 * noise(x * 8.18, y * 8.18, seed + 3);
}

const taper = (t, width) => Math.exp(-(t * t) / (width * width));

function renderNebula(compact, nether) {
  const canvas = document.createElement('canvas');
  canvas.width = compact ? 590 : 990;
  canvas.height = compact ? 850 : 610;
  const context = canvas.getContext('2d');
  const { width, height } = canvas;
  const pixels = context.createImageData(width, height);
  const { data } = pixels;
  for (let row = 0; row < height; row++) {
    const v = row / (height - 1);
    for (let column = 0; column < width; column++) {
      const u = column / (width - 1);
      const x = (u - .5) * (compact ? .94 : 1.48) + .5;
      const warp = clouds(x * 3.8 + 15, v * 3.1 + 3, 71) - .5;
      const cloud = clouds(x * 5.8 + warp * 2 + 4, v * 5.3 - warp + 21, 107);
      const noiseDetail = noise(x * 37 + warp * 6, v * 34, 119);
      const diagonal = .28 + .18 * Math.sin(x * 4.6 + .12) - .39 * x;
      const edge = v - diagonal + warp * .29;
      const curl = Math.sin(x * 13.4 + 1.3 + cloud) * .024;
      const texture = Math.max(0, cloud - .12) * (1 - noiseDetail * .31);
      const vein = taper(edge + .024 + curl, .016 + .02 * cloud) * texture;
      const filament = taper(edge - .063 + curl, .009) * texture;
      const blue = taper(edge + .02, .213) * texture + vein * .47;
      const violet = taper(v - .57 + x * .34 + warp * .33, .255) * texture *
        taper(x - .18, .59);
      const amber = taper(v - .24 + x * .14 + warp * .22, .039) *
        taper(x - .93, .25) * texture;
      const haze = taper(v - .68 + x * .27 + warp * .23, .23) * taper(x - .95, .44) * texture;
      const vignette = 1 - .48 * Math.min(1, (u - .5) ** 2 * 2.8 + (v - .43) ** 2 * 1.8);
      const dither = (hash(column, row, 77) - .5) * 2.3;
      const i = (row * width + column) * 4;
      const stream = blue + filament * .32;
      if (nether) {
        const turbulence = taper(v - .82 + x * .68 + warp * .39, .18) * texture;
        const ribbon = taper(v - .68 + x * .52 + warp * .13 + curl, .018) * texture;
        data[i] = 7 + (stream * 22 + violet * 39 + turbulence * 26 + ribbon * 56) * vignette + dither;
        data[i + 1] = 7 + (stream * 41 + violet * 17 + turbulence * 64 + ribbon * 72) * vignette + dither;
        data[i + 2] = 15 + (stream * 44 + violet * 68 + turbulence * 32 + ribbon * 11) * vignette + dither;
      } else {
        data[i] = 5 + (stream * 24 + violet * 49 + amber * 47 + haze * 13) * vignette + dither;
        data[i + 1] = 8 + (stream * 61 + violet * 21 + amber * 33 + haze * 35) * vignette + dither;
        data[i + 2] = 17 + (stream * 83 + violet * 62 + amber * 18 + haze * 46) * vignette + dither;
      }
      data[i + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas;
}

function drawStars(context, width, height, theme) {
  const random = randomFrom(`${theme}-starlight`);
  const count = Math.min(770, Math.max(85, Math.round(width * height / 1450)));
  for (let index = 0; index < count; index++) {
    const x = random() * width;
    const v = random();
    const y = v * height;
    const brightness = random();
    const warm = random() > .84;
    const radius = .26 + brightness ** 3.7 * .78;
    context.globalAlpha = (.17 + brightness * .59) * (1 - .29 * v ** 2);
    context.fillStyle = theme === 'voidstorm' ? '#a9c6ff' : warm ? '#f5d8b7' : '#bfdcf7';
    context.beginPath();
    context.arc(x, y, radius, 0, tau);
    context.fill();
    if (brightness > .991) {
      context.globalAlpha *= .28;
      context.fillRect(x - radius * 3, y - .32, radius * 6, .64);
      context.fillRect(x - .32, y - radius * 2.4, .64, radius * 4.8);
    }
  }
}

function renderSkywall(compact) {
  const canvas = document.createElement('canvas');
  canvas.width = compact ? 500 : 860;
  canvas.height = compact ? 680 : 520;
  const context = canvas.getContext('2d');
  const { width, height } = canvas;
  const pixels = context.createImageData(width, height);
  for (let row = 0; row < height; row++) {
    const v = row / (height - 1);
    const air = [45 + v * 56, 79 + v * 63, 105 + v * 66];
    for (let column = 0; column < width; column++) {
      const u = column / (width - 1);
      const x = u * (compact ? 4.6 : 6.5);
      const sway = (clouds(x * .46, v * 3.8, 287) - .5) * 1.8;
      const fold = clouds(x, v * 7.1 + sway, 393);
      const billow = clouds(x * .73 + 6, v * 3.3 - sway, 403);
      const bank = fade(Math.min(1, Math.max(0, (fold * .7 + billow * .3 - .31) * 3.4))) *
        (.33 + .44 * Math.min(1, Math.abs(u - .5) * 1.7 + Math.abs(v - .42) * 1.5));
      const glint = taper(v - .33, .39) * taper(u - .48, .39);
      const dusk = 1 - (.24 + .39 * taper(u - .09, compact ? .68 : .35)) *
        fade(Math.min(1, Math.max(0, (v - .62) / .27)));
      const i = (row * width + column) * 4;
      pixels.data[i] = mix(air[0], 216 + glint * 22, bank) * dusk;
      pixels.data[i + 1] = mix(air[1], 225 + glint * 16, bank) * dusk;
      pixels.data[i + 2] = mix(air[2], 239 + glint * 9, bank) * dusk;
      pixels.data[i + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas;
}

export function drawSkywallMist(context, x, y, width, height, phase = 0) {
  let field = skies.get('skywall-mist');
  if (!field) {
    field = document.createElement('canvas');
    field.width = 540;
    field.height = 360;
    const paint = field.getContext('2d');
    const image = paint.createImageData(field.width, field.height);
    for (let py = 0; py < field.height; py++) for (let px = 0; px < field.width; px++) {
      const u = px / field.width;
      const v = py / field.height;
      const sweep = (clouds(u * 5.2, v * 3.2, 73) - .5) * 2;
      const wisps = clouds(u * 4.1, v * 10 + sweep, 47);
      const envelope = taper(v - .48, .34) * taper(u - .5, .36);
      const i = (py * field.width + px) * 4;
      image.data[i] = 216;
      image.data[i + 1] = 234;
      image.data[i + 2] = 246;
      image.data[i + 3] = 158 * envelope * Math.max(0, Math.min(1, (wisps - .34) * 3.6));
    }
    paint.putImageData(image, 0, 0);
    skies.set('skywall-mist', field);
  }
  context.drawImage(field, x + Math.sin(phase) * width * .10, y, width, height);
}

const wrap = (value, period = 1) => ((value % period) + period) % period;
const clampUnit = value => Math.max(0, Math.min(1, value));

function periodicNoise(u, v, xPeriod, yPeriod, seed) {
  const x = wrap(u) * xPeriod;
  const y = wrap(v) * yPeriod;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const nx = (ix + 1) % xPeriod;
  const ny = (iy + 1) % yPeriod;
  return mix(
    mix(hash(ix, iy, seed), hash(nx, iy, seed), fade(x - ix)),
    mix(hash(ix, ny, seed), hash(nx, ny, seed), fade(x - ix)),
    fade(y - iy),
  );
}

function netherDust(u, v, seed) {
  return .52 * periodicNoise(u, v, 8, 5, seed)
    + .27 * periodicNoise(u, v, 16, 10, seed + 1)
    + .14 * periodicNoise(u, v, 32, 20, seed + 2)
    + .07 * periodicNoise(u, v, 64, 40, seed + 3);
}

const netherBodies = [
  { u: .621, v: .345, radius: 88, tint: [178, 156, 81], seed: 417, light: [-.68, -.38] },
  { u: .389, v: .488, radius: 43, tint: [113, 150, 186], seed: 509, light: [.59, -.48] },
  { u: .418, v: .638, radius: 62, tint: [182, 87, 76], seed: 553, light: [.53, -.63] },
];
const netherSkySize = [1920, 864];
const overviewPositions = [[.602, .560], [.405, .397], [.547, .590]];

function netherBodyPlacement(compact, overview) {
  const [width, height] = netherSkySize;
  return netherBodies.map((body, index) => {
    const [u, v] = overview ? overviewPositions[index] :
      [compact ? .5 + (body.u - .5) * .42 : body.u, body.v];
    return { x: Math.round(u * width), y: Math.round(v * height),
      radius: Math.round(body.radius * (overview ? .64 : compact ? .69 : 1)) };
  });
}

function netherSkyProjection(width, height, yaw, pitch) {
  const [skyWidth, skyHeight] = netherSkySize;
  const scale = Math.max(width / (skyWidth * .39), height / (skyHeight * .59));
  const spanX = Math.round(skyWidth * scale);
  const spanY = Math.round(skyHeight * scale);
  const left = -Math.round(wrap(.51 + (yaw + .16) / tau - width / spanX / 2) * spanX);
  const top = -Math.round(wrap(.48 + (pitch + .37) / tau - height / spanY / 2) * spanY);
  return { left, top, spanX, spanY };
}

export function netherSkyBodies(width, height, { yaw = -.16, pitch = -.37, overview = false } = {}) {
  if (width <= 0 || height <= 0) return [];
  const [skyWidth, skyHeight] = netherSkySize;
  const { left, top, spanX, spanY } = netherSkyProjection(width, height, yaw, pitch);
  return netherBodyPlacement(width / height < .84, overview).flatMap(({ x, y, radius }, index) => {
    const nearestCopy = (center, extent, period) => center + Math.round((extent / 2 - center) / period) * period;
    const centerX = nearestCopy(left + x * spanX / skyWidth, width, spanX);
    const centerY = nearestCopy(top + y * spanY / skyHeight, height, spanY);
    const radiusX = radius * spanX / skyWidth;
    const radiusY = radius * spanY / skyHeight;
    if (centerX + radiusX <= 0 || centerX - radiusX >= width || centerY + radiusY <= 0 || centerY - radiusY >= height) return [];
    return [{ index, x: centerX, y: centerY, radiusX, radiusY }];
  });
}

function paintNetherBody(context, x, y, { radius, tint, seed, light }) {
  const glow = context.createRadialGradient(x, y, radius * .84, x, y, radius * 1.24);
  glow.addColorStop(0, `rgba(${tint.join(',')}, .22)`);
  glow.addColorStop(1, `rgba(${tint.join(',')}, 0)`);
  context.fillStyle = glow;
  context.fillRect(x - radius * 1.25, y - radius * 1.25, radius * 2.5, radius * 2.5);
  const size = radius * 2;
  const pixels = context.getImageData(x - radius, y - radius, size, size);
  const [lx, ly] = light;
  const lz = Math.sqrt(1 - lx * lx - ly * ly);
  for (let row = 0; row < size; row++) for (let column = 0; column < size; column++) {
    const px = (column + .5) / radius - 1;
    const py = (row + .5) / radius - 1;
    const r2 = px * px + py * py;
    if (r2 >= 1) continue;
    const nz = Math.sqrt(1 - r2);
    const brightness = Math.max(0, px * lx + py * ly + nz * lz);
    const s = Math.atan2(px, nz) * 2.8;
    const t = Math.asin(py) * 4.7;
    const rock = clouds(s, t, seed);
    const grain = noise(s * 11, t * 12, seed + 42);
    const ridge = 1 - Math.abs(2 * noise(s * 5 + rock * 3, t * 3, seed + 9) - 1);
    const albedo = .56 + .7 * rock + .12 * grain + .12 * ridge ** 6;
    const rim = (1 - nz) ** 3 * brightness;
    const index = (row * size + column) * 4;
    for (let channel = 0; channel < 3; channel++) {
      const value = 4 + tint[channel] * (brightness ** 1.25 * albedo + rim * .6 + .018);
      pixels.data[index + channel] = mix(pixels.data[index + channel], value, clampUnit((1 - r2) * radius));
    }
  }
  context.putImageData(pixels, x - radius, y - radius);
}

export function drawNetherBodyDisc(context, index) {
  const { width, height } = context.canvas;
  const x = Math.round(width / 2);
  const y = Math.round(height / 2);
  const radius = Math.round(Math.min(width, height) * .41);
  context.clearRect(0, 0, width, height);
  context.fillStyle = '#0b0914';
  context.beginPath();
  context.arc(x, y, radius, 0, tau);
  context.fill();
  paintNetherBody(context, x, y, { ...netherBodies[index], radius });
}

function renderNetherDust(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const pixels = context.createImageData(width, height);
  for (let row = 0; row < height; row++) for (let column = 0; column < width; column++) {
    const u = column / width;
    const v = row / height;
    const angle = u * tau;
    const wave = .054 * Math.sin(angle * 2 - .9) + .034 * Math.sin(angle * 3 + 1.6);
    const warp = netherDust(u, v, 631) - .5;
    const ribbon = v + u * 2 + wave + warp * .37;
    const drift = periodicNoise(u, ribbon, 14, 5, 763) - .5;
    const stream = ribbon + drift * .058;
    const cloud = netherDust(u, stream, 719);
    const thread = periodicNoise(u, stream, 19, 56, 761);
    const fine = periodicNoise(u, stream - thread * .013, 53, 138, 769);
    const mist = periodicNoise(u, v, 11, 8, 799);
    const knot = clampUnit((cloud - .21) * 1.72);
    const edge = .31 + .69 * thread;
    const violet = (.5 + .5 * Math.sin(tau * (stream + .035))) ** 2.8 * knot * edge;
    const lilac = taper(wrap(2 * v - u + wave + warp * .48 + .5) - .5, .165) * knot * (.4 + fine * .6);
    const torrent = wrap(stream + .22 + .5) - .5;
    const green = taper(torrent, .096 + .055 * mist) * knot * (.33 + edge * .67);
    const sheath = taper(torrent - .051 - .024 * mist, .027) * knot * fine;
    const seam = .02 * Math.sin(angle * 5 + cloud * 4) + (thread - .5) * .026;
    const fel = taper(torrent + seam, .012 + .038 * mist) *
      clampUnit((cloud - .3) * 2.25) * (.31 + thread * .69);
    const ember = taper(torrent + seam + .034, .075) * clampUnit((cloud - .5) * 2.6) * fine;
    const grain = hash(column, row, 803) * 1.8 - .9;
    const i = (row * width + column) * 4;
    pixels.data[i] = 5 + violet * 111 + lilac * 63 + green * 19 + sheath * 21 + fel * 177 + ember * 78 + grain;
    pixels.data[i + 1] = 4 + violet * 49 + lilac * 20 + green * 106 + sheath * 61 + fel * 192 + ember * 58 + grain;
    pixels.data[i + 2] = 11 + violet * 195 + lilac * 104 + green * 35 + sheath * 24 + fel * 27 + ember * 12 + grain;
    pixels.data[i + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  return canvas;
}

function composeTwistingNether(dust, compact, overview) {
  const canvas = document.createElement('canvas');
  const [width, height] = netherSkySize;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(dust, 0, 0, width, height);
  const random = randomFrom('twisting-nether-stars');
  for (let index = 0; index < 3450; index++) {
    const x = 4 + random() * (width - 8);
    const y = 4 + random() * (height - 8);
    const brightness = random();
    const radius = .15 + brightness ** 5 * .84;
    const warm = random() > .8;
    if (brightness > .968) {
      const halo = context.createRadialGradient(x, y, .1, x, y, radius * 4);
      halo.addColorStop(0, warm ? '#ffeabb65' : '#c7c8ff63');
      halo.addColorStop(1, '#00000000');
      context.fillStyle = halo;
      context.fillRect(x - 4, y - 4, 8, 8);
    }
    context.globalAlpha = .13 + brightness ** 2 * .77;
    context.fillStyle = warm ? '#fce9be' : '#d9d9ff';
    context.beginPath();
    context.arc(x, y, radius, 0, tau);
    context.fill();
  }
  context.globalAlpha = 1;
  for (const [index, { x, y, radius }] of (overview ? [] : netherBodyPlacement(compact, false)).entries()) {
    paintNetherBody(context, x, y, { ...netherBodies[index], radius });
  }
  return canvas;
}

let netherDustImage;
const pendingNetherSkies = new Map();

function drawTwistingNether(context, width, height, { yaw = -.16, pitch = -.37, overview = false }) {
  const compact = width / height < .84;
  const key = `twisting-nether:${overview ? "overview" : compact}`;
  if (!netherDustImage) {
    netherDustImage = new Image();
    netherDustImage.onload = () => {
      skies.delete('twisting-nether:overview');
      skies.delete('twisting-nether:true');
      skies.delete('twisting-nether:false');
      for (const [target, frame] of pendingNetherSkies) {
        if (target.canvas.width === frame.width && target.canvas.height === frame.height) {
          drawTwistingNether(target, frame.width, frame.height, frame);
        }
      }
      pendingNetherSkies.clear();
    };
    netherDustImage.onerror = () => pendingNetherSkies.clear();
    netherDustImage.src = new URL('./twisting-nether-dust.webp', import.meta.url).href;
  }
  if (!netherDustImage.complete) pendingNetherSkies.set(context, { width, height, yaw, pitch, overview });
  if (!skies.has(key)) {
    const dust = netherDustImage.naturalWidth ? netherDustImage : renderNetherDust(360, 162);
    skies.set(key, composeTwistingNether(dust, compact, overview));
  }
  const sky = skies.get(key);
  const { left, top, spanX, spanY } = netherSkyProjection(width, height, yaw, pitch);
  for (let y = top; y < height; y += spanY) {
    for (let x = left; x < width; x += spanX) context.drawImage(sky, x, y, spanX, spanY);
  }
}

const mardumSideBodies = [
  { tint: [72, 94, 31], seed: 1742, light: [.38, -.71] },
  { tint: [45, 47, 26], seed: 3069, light: [-.43, -.65] },
  { tint: [72, 92, 35], seed: 4821, light: [-.57, -.60] },
];

function paintMardumSideBodies(context, width, height, placements) {
  const unit = Math.min(width, height);
  placements.forEach(([u, v, scale], index) => {
    const x = Math.round(width * u), y = Math.round(height * v);
    const radius = Math.max(1, Math.round(unit * scale));
    const body = mardumSideBodies[index];
    context.fillStyle = '#0c1109';
    context.beginPath();
    context.arc(x, y, radius, 0, tau);
    context.fill();
    paintNetherBody(context, x, y, { ...body, radius });
  });
}

export function drawMardumSighting(canvas) {
  const context = canvas.getContext('2d');
  const { width, height } = canvas;
  return loadMardumPlanet().then(planet => {
    if (!planet) return;
    paintMardumPlanet(context, width * .63, height * .49, width * .28);
    paintMardumSideBodies(context, width, height, [[.19, .36, .061], [.34, .23, .052], [.92, .25, .048]]);
  });
}

function drawMardumSky(context, width, height) {
  context.fillStyle = '#0b110d';
  context.fillRect(0, 0, width, height);
  const x = width * .24;
  const y = height * .34;
  const haze = context.createRadialGradient(x, y, 0, x, y, Math.max(width, height) * .62);
  haze.addColorStop(0, '#53612259');
  haze.addColorStop(.42, '#35492447');
  haze.addColorStop(1, '#13221900');
  context.fillStyle = haze;
  context.fillRect(0, 0, width, height);
  drawStars(context, width, height, 'mardum');

  const compact = width / height < .84;
  const radius = height * (compact ? .57 : .79);
  const planetX = width * (compact ? .78 : .68);
  const planetY = height * (compact ? .86 : .99);
  const limb = context.createRadialGradient(planetX, planetY, radius * .97, planetX, planetY, radius * 1.055);
  limb.addColorStop(0, '#55691f00');
  limb.addColorStop(.30, '#728b294a');
  limb.addColorStop(1, '#55691f00');
  context.fillStyle = limb;
  context.fillRect(0, 0, width, height);
  if (!paintMardumPlanet(context, planetX, planetY, radius)) {
    loadMardumPlanet().then(planet => {
      if (planet && context.canvas.width === width && context.canvas.height === height) drawMardumSky(context, width, height);
    });
  }
  paintMardumSideBodies(context, width, height, compact
    ? [[.17, .20, .077], [.61, .12, .071], [.89, .24, .052]]
    : [[.20, .21, .092], [.09, .50, .087], [.87, .125, .065]]);
  const starX = width * (compact ? .23 : .11);
  const starY = height * .36;
  const glow = context.createRadialGradient(starX, starY, 0, starX, starY, 14);
  glow.addColorStop(0, '#fff7c6');
  glow.addColorStop(.18, '#f2c878e0');
  glow.addColorStop(.52, '#e1ad4e46');
  glow.addColorStop(1, '#e1ad4e00');
  context.fillStyle = glow;
  context.fillRect(starX - 14, starY - 14, 28, 28);

  const bandDepth = height * .14;
  const slope = height * .37;
  context.save();
  context.translate(0, height * .28);
  context.rotate(Math.atan2(slope, width));
  const dust = context.createLinearGradient(0, -bandDepth, 0, bandDepth);
  dust.addColorStop(0, '#4d713400');
  dust.addColorStop(.38, '#50814521');
  dust.addColorStop(.50, '#6c962948');
  dust.addColorStop(.63, '#345c533d');
  dust.addColorStop(1, '#20413700');
  context.fillStyle = dust;
  context.fillRect(0, -bandDepth, Math.hypot(width, slope), 2 * bandDepth);
  context.restore();

  const random = randomFrom('mardum-shattered-debris');
  for (let index = 0; index < 310; index++) {
    const u = random();
    const spread = (random() + random() - 1) * .15;
    const rockY = height * (.28 + u * .37 + spread);
    const rockX = width * u;
    const size = .8 + random() ** (index < 280 ? 5 : 1.9) * Math.min(width, height) * (index < 280 ? .012 : .055);
    const turn = random() * tau;
    context.beginPath();
    for (let side = 0; side < 6; side++) {
      const angle = turn + side * tau / 6;
      const reach = size * (.51 + random() * .49);
      context.lineTo(rockX + Math.cos(angle) * reach, rockY + Math.sin(angle) * reach * .68);
    }
    context.closePath();
    context.fillStyle = index % 3 ? '#141a13' : '#333724';
    context.fill();
  }
}

export function drawWorldsSky(context, width, height, variant = 'space', pose = {}) {
  if (!width || !height) return;
  if (variant === 'twisting-nether') return drawTwistingNether(context, width, height, pose);
  if (variant === 'mardum') return drawMardumSky(context, width, height);
  const nether = variant === 'nether';
  const compact = width / height < .93;
  const skywall = variant === 'skywall';
  if (variant === 'skywall-clouds') return drawSkywallMist(context, -width * .25, -height * .13, width * 1.5, height * 1.15);
  if (variant === 'voidstorm-clouds') return drawVoidstormField(context, width, height, 'foreground');
  if (variant === 'voidstorm') {
    drawVoidstormField(context, width, height, 'background');
    context.save();
    drawStars(context, width, height, variant);
    context.restore();
    return;
  }
  const key = `${variant}:${compact}`;
  if (!skies.has(key)) {
    const image = skywall ? renderSkywall(compact) : renderNebula(compact, nether);
    skies.set(key, image);
  }

  context.save();
  context.drawImage(skies.get(key), 0, 0, width, height);
  if (!skywall) {
    drawStars(context, width, height, variant === 'space' ? 'great-dark' : variant);
  }
  context.restore();
}
