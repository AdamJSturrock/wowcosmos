const frames = new Map();
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { const t = clamp(x); return t * t * (3 - 2 * t); };
const falloff = x => Math.exp(-x * x);

function hash(x, y, seed) {
  let h = Math.imul(x + 41, 0x45d9f3b) ^ Math.imul(y + 173, 0x119de1f3) ^ seed;
  h = Math.imul(h ^ h >>> 16, 0x45d9f3b);
  return ((h ^ h >>> 16) >>> 0) / 4294967295;
}

function noise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const tx = smooth(x - ix);
  const ty = smooth(y - iy);
  const a = hash(ix, iy, seed) * (1 - tx) + hash(ix + 1, iy, seed) * tx;
  const b = hash(ix, iy + 1, seed) * (1 - tx) + hash(ix + 1, iy + 1, seed) * tx;
  return a * (1 - ty) + b * ty;
}

// Each storm has its own stretched coordinate frame, spiral direction and depth.
const swirls = [
  [.29, .46, .265, .245, -.34, 1, .94],
  [.69, .36, .229, .242, .47, -1, .91],
  [.51, .14, .165, .154, -.64, 1, .78],
  [.57, .76, .220, .162, .30, -1, 1.02],
  [.84, .61, .132, .155, -.81, 1, .61],
  [.18, .73, .121, .112, -.55, -1, .48],
].map(([x, y, rx, ry, angle, spin, gain]) => ({
  x, y, rx, ry, c: Math.cos(angle), s: Math.sin(angle), spin, gain,
}));

function renderField(mode) {
  const preview = mode === 'preview';
  const foreground = mode === 'foreground';
  const width = preview ? 410 : 780;
  const height = preview ? 300 : 500;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const pixels = context.createImageData(width, height);
  for (let py = 0; py < height; py++) for (let px = 0; px < width; px++) {
    const x = px / width;
    const y = py / height;
    const soft = noise(x * 7 + 3, y * 8, 131);
    const grain = noise(x * 175, y * 164, 622);
    const chips = noise(x * 38, y * 42, 907);
    const fold = noise(x * 17 + chips * .4, y * 24 + soft * .8, 387);
    const wx = (soft - .5) * .060;
    const wy = (fold - .5) * .051;
    let veil = 0;
    let glow = 0;
    let ember = 0;
    for (const { x: cx, y: cy, rx, ry, c, s, spin, gain } of swirls) {
      const offsetX = x - cx + wx;
      const offsetY = y - cy + wy;
      const u = (offsetX * c - offsetY * s) / rx;
      const v = (offsetX * s + offsetY * c) / ry;
      const squared = u * u + v * v;
      if (squared >= 2.42) continue;
      const radius = Math.sqrt(squared);
      const angle = Math.atan2(v, u);
      const warp = radius + (fold - .50) * .25 + .085 * Math.sin(angle * 3 + radius * 3);
      const arm = .5 + .5 * Math.sin(angle * 2 - spin * radius * 9 + chips * 2.8);
      const filaments = (.5 + .5 * Math.sin(warp * 31 + angle * spin * 2 + chips * 2.4)) ** 4;
      const mask = (1 - smooth((radius - .54 - (soft - .5) * .36) / .81)) * gain;
      const cloud = mask * (.09 + .57 * arm ** 1.65) * (.41 + fold * .59);
      const current = mask * (.2 + .8 * arm ** 3) * (.27 + .73 * filaments) * (.40 + .6 * chips);
      const eye = falloff(radius / .29) * mask * (.28 + chips * .72);
      veil = Math.max(veil, cloud);
      glow = Math.max(glow, current);
      ember = Math.max(ember, eye);
    }
    const darkRift = .54 + .46 * smooth((soft + fold * .24 - .24) * 2.3);
    const haze = veil * darkRift;
    const streak = glow * darkRift;
    const point = ember ** 1.64;
    const i = (py * width + px) * 4;
    const { data } = pixels;
    data[i] = 6 + haze * 129 + streak * 119 + point * 97;
    data[i + 1] = 6 + haze * 33 + streak * 63 + point * 126;
    data[i + 2] = 28 + haze * 202 + streak * 188 + point * 255 + grain * 4;
    if (preview) {
      const fringe = smooth(x / .075) * smooth((1 - x) / .083) * smooth(y / .082) * smooth((1 - y) / .085);
      data[i + 3] = 255 * fringe * clamp(haze * 3.1 + streak * 2.8 + point + .03 * soft);
    } else if (foreground) {
      data[i + 3] = 118 * smooth((haze * .9 + streak * .7 - .12) * 2.6) * (.35 + grain * .65);
    } else data[i + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  return canvas;
}

export function drawVoidstormField(context, width, height, mode, time = 0) {
  if (!frames.has(mode)) frames.set(mode, renderField(mode));
  const field = frames.get(mode);
  if (mode === 'preview') {
    const pulse = 1 + Math.sin(time / 2200) * .045;
    const w = width * .99 * pulse;
    const h = height * .82 * pulse;
    context.save();
    context.translate(width * .5, height * .48);
    context.rotate(Math.sin(time / 3500) * .11 - .13);
    context.drawImage(field, -w / 2, -h / 2, w, h);
    context.restore();
  } else context.drawImage(field, 0, 0, width, height);
}
