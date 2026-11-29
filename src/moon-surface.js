const tau = Math.PI * 2;
const width = 1536;
const height = width / 2;
const plateUrl = new URL('./moon-sky-plates.webp', import.meta.url).href;
const moons = {
  'white-lady': { disk: [357, 352, 246], seed: 1742, rock: [161, 184, 194], rim: [143, 188, 228], variation: 76 },
  'blue-child': { disk: [903, 540, 131], seed: 9448, rock: [67, 134, 190], rim: [55, 157, 237], variation: 74 },
};

const textures = new Map();
const frames = new WeakMap();
let plate;
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const interpolate = (a, b, fraction) => a + (b - a) * fraction;
const smooth = (a, b, value) => {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function noiseCell(x, y, z, seed) {
  let value = Math.imul(x + seed, 0x1e35a7bd) ^ Math.imul(y - seed, 0x42f8a59d) ^ Math.imul(z + seed, 0x13ae12b5);
  value = Math.imul(value ^ (value >>> 15), 0x45d9f3b);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

function terrain(x, y, z, frequency, seed) {
  const sx = x * frequency;
  const sy = y * frequency;
  const sz = z * frequency;
  const ix = Math.floor(sx);
  const iy = Math.floor(sy);
  const iz = Math.floor(sz);
  const fx = smooth(0, 1, sx - ix);
  const fy = smooth(0, 1, sy - iy);
  const fz = smooth(0, 1, sz - iz);
  const blendRow = (row, level) => interpolate(noiseCell(ix, row, level, seed), noiseCell(ix + 1, row, level, seed), fx);
  const blendLayer = level => interpolate(blendRow(iy, level), blendRow(iy + 1, level), fy);
  return interpolate(blendLayer(iz), blendLayer(iz + 1), fz);
}

function loadPlates() {
  if (!plate) plate = new Promise(resolve => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0);
      resolve(context.getImageData(0, 0, canvas.width, canvas.height));
    };
    image.onerror = () => resolve(null);
    image.src = plateUrl;
  });
  return plate;
}

function makeTexture({ disk, seed, rock, variation }, source) {
  const pixels = new Uint8ClampedArray(width * height * 3);
  const [diskX, diskY, diskRadius] = disk;
  for (let row = 0; row < height; row++) {
    const lat = (.5 - (row + .5) / height) * Math.PI;
    const y = Math.sin(lat);
    const span = Math.cos(lat);
    for (let column = 0; column < width; column++) {
      const lon = ((column + .5) / width - .5) * tau;
      const x = span * Math.sin(lon);
      const z = span * Math.cos(lon);
      const blend = source ? 1 : 0;
      const id = 3 * (row * width + column);
      let mineral = 0;
      if (blend < 1) {
        const coarse = terrain(x, y, z, 4.1, seed);
        const patches = terrain(x, y, z, 10.5, seed + 11);
        const grain = terrain(x, y, z, 33, seed + 24);
        const fine = terrain(x, y, z, 124, seed + 26);
        mineral = smooth(.25, .72, coarse * .7 + patches * .3) - .5 + (grain - .5) * .33
          + (fine - .5) * .13;
      }
      const sourceX = diskX + x * diskRadius;
      const sourceY = diskY - y * diskRadius;
      const left = Math.floor(sourceX);
      const top = Math.floor(sourceY);
      const sourceIndex = blend ? 4 * (top * source.width + left) : 0;
      for (let channel = 0; channel < 3; channel++) {
        const ground = rock[channel] + mineral * variation;
        const sample = blend === 0 ? ground : interpolate(
          interpolate(source.data[sourceIndex + channel], source.data[sourceIndex + 4 + channel], sourceX - left),
          interpolate(source.data[sourceIndex + source.width * 4 + channel], source.data[sourceIndex + source.width * 4 + 4 + channel], sourceX - left),
          sourceY - top);
        const shaded = blend === 0 ? ground : sample / (.81 + .19 * Math.abs(z));
        pixels[id + channel] = interpolate(ground, shaded, blend);
      }
    }
  }
  return pixels;
}

// Reproject the supplied disk onto both hemispheres. The reflected reverse
// keeps the same material and feature scale without inventing a crater field.
// This is a continuous artistic wrap, not a claim about an observed far side.
export function loadMoonSurface(id) {
  if (!textures.has(id)) {
    textures.set(id, loadPlates().then(asset => ({ pixels: makeTexture(moons[id], asset), rim: moons[id].rim })));
  }
  return textures.get(id);
}

export function drawMoon(canvas, { pixels, rim }, { yaw = 0, pitch = 0, zoom = 1, panX = 0, panY = 0 } = {}, light = [-.35, .2, .91]) {
  let frame = frames.get(canvas);
  if (!frame || frame.image.width !== canvas.width || frame.image.height !== canvas.height) {
    const context = canvas.getContext('2d');
    frame = { context, image: context.createImageData(canvas.width, canvas.height) };
    frames.set(canvas, frame);
  }
  const { image, context } = frame;
  const radius = Math.min(image.width, image.height) * .445 * zoom;
  const cX = image.width / 2 + panX * image.width;
  const cY = image.height / 2 + panY * image.height;
  const sinPitch = Math.sin(pitch);
  const cosPitch = Math.cos(pitch);
  const [lightX, lightY, lightZ] = light;
  const data = image.data;
  for (let py = 0; py < image.height; py++) {
    const y = (cY - py - .5) / radius;
    for (let px = 0; px < image.width; px++) {
      const x = (px + .5 - cX) / radius;
      const radiusSquared = x * x + y * y;
      const offset = 4 * (py * image.width + px);
      if (radiusSquared >= 1) {
        const distance = (Math.sqrt(radiusSquared) - 1) * radius;
        const coverage = clamp(.5 - distance);
        const glow = radiusSquared > 1.23 ? 0 : Math.exp((1 - radiusSquared) * 36) * 28;
        const opacity = coverage * 255 + (1 - coverage) * glow;
        data[offset] = rim[0];
        data[offset + 1] = rim[1];
        data[offset + 2] = rim[2];
        data[offset + 3] = opacity;
        continue;
      }
      const z = Math.sqrt(1 - radiusSquared);
      const sourceY = y * cosPitch + z * sinPitch;
      const sourceZ = z * cosPitch - y * sinPitch;
      const longitude = (Math.atan2(x, sourceZ) + yaw) / tau + .5;
      const u = (longitude - Math.floor(longitude)) * width;
      const v = clamp(.5 - Math.asin(clamp(sourceY, -1, 1)) / Math.PI) * (height - 1);
      const top = Math.floor(v);
      const left = Math.floor(u);
      const right = (left + 1) % width;
      const bottom = Math.min(height - 1, top + 1);
      const lit = .55 + .57 * Math.max(0, lightX * x + lightY * y + lightZ * z);
      const haze = (1 - z) ** 4 * .17;
      for (let channel = 0; channel < 3; channel++) {
        const first = interpolate(pixels[3 * (top * width + left) + channel], pixels[3 * (top * width + right) + channel], u - left);
        const second = interpolate(pixels[3 * (bottom * width + left) + channel], pixels[3 * (bottom * width + right) + channel], u - left);
        data[offset + channel] = interpolate(interpolate(first, second, v - top) * lit, rim[channel], haze);
      }
      const coverage = clamp((1 - Math.sqrt(radiusSquared)) * radius + .5);
      data[offset + 3] = coverage * 255 + (1 - coverage) * 28;
    }
  }
  context.putImageData(image, 0, 0);
}

export function createMoonInspector(canvas, reducedMotion, { maxSize = 490, autoRotate = true } = {}) {
  const view = { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0 };
  let active = false;
  let texture;
  let sunlight;
  let pointer;
  let frame;
  let previous = 0;
  let moving = false;
  let request = 0;

  function paint() {
    if (!active || !texture) return;
    // Layout dimensions exclude the entry animation’s thumbnail transform.
    const size = Math.min(maxSize, Math.round(canvas.clientWidth * (window.devicePixelRatio || 1)));
    if (size < 1) return;
    if (canvas.width !== size) canvas.width = canvas.height = size;
    drawMoon(canvas, texture, view, sunlight);
  }

  function stop() {
    cancelAnimationFrame(frame);
    moving = false;
    previous = 0;
  }

  function rotate(time) {
    if (!active || !moving || reducedMotion.matches || document.hidden) {
      previous = 0;
      return;
    }
    if (time - previous >= 38) {
      if (previous) view.yaw -= Math.min(100, time - previous) * .00017;
      previous = time;
      paint();
    }
    frame = requestAnimationFrame(rotate);
  }

  function start() {
    stop();
    if (!active || !autoRotate || reducedMotion.matches || document.hidden) return;
    moving = true;
    frame = requestAnimationFrame(rotate);
  }

  const resize = new ResizeObserver(paint);
  resize.observe(canvas);
  reducedMotion.addEventListener('change', () => reducedMotion.matches ? stop() : start());
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());

  function change(dx, dy, zoom = 1) {
    stop();
    view.yaw = (view.yaw + dx) % tau;
    view.pitch = clamp(view.pitch + dy, -1.47, 1.47);
    view.zoom = clamp(view.zoom * zoom, .55, 3.5);
    paint();
  }

  const touches = new Map();
  let pinchDistance;
  canvas.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') return;
    touches.set(event.pointerId, [event.clientX, event.clientY]);
    canvas.setPointerCapture(event.pointerId);
    if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      pinchDistance = Math.hypot(a[0] - b[0], a[1] - b[1]);
    }
  });
  canvas.addEventListener('pointermove', event => {
    if (!touches.has(event.pointerId)) return;
    touches.set(event.pointerId, [event.clientX, event.clientY]);
    if (touches.size !== 2) return;
    const [a, b] = [...touches.values()];
    const distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinchDistance > 0) change(0, 0, distance / pinchDistance);
    pinchDistance = distance;
    if (pointer?.id === event.pointerId) Object.assign(pointer, { x: event.clientX, y: event.clientY });
  });
  const releaseTouch = event => {
    touches.delete(event.pointerId);
    pinchDistance = undefined;
    pointer = undefined;
    canvas.classList.remove('dragging');
  };
  canvas.addEventListener('pointerup', releaseTouch);
  canvas.addEventListener('pointercancel', releaseTouch);
  canvas.addEventListener('contextmenu' , event => event.preventDefault());
  canvas.addEventListener('pointerdown', event => {
    if (![0, 2].includes(event.button) || pointer) return;
    canvas.setPointerCapture(event.pointerId);
    stop();
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, pan: event.shiftKey || event.button === 2 };
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer?.id || touches.size > 1) return;
    if (pointer.pan) {
      const size = canvas.getBoundingClientRect().width;
      view.panX = clamp(view.panX + (event.clientX - pointer.x) / size, -.6, .6);
      view.panY = clamp(view.panY + (event.clientY - pointer.y) / size, -.6, .6);
      paint();
    } else change((pointer.x - event.clientX) * .009, (event.clientY - pointer.y) * .009);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  canvas.addEventListener('lostpointercapture', () => {
    pointer = undefined;
    canvas.classList.remove('dragging');
  });
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    change(0, 0, Math.exp(-event.deltaY * .0012));
  }, { passive: false });
  canvas.addEventListener('keydown', event => {
    const keys = { ArrowLeft: [.19, 0], ArrowRight: [-.19, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15],
      '+': [0, 0, 1.13], '=': [0, 0, 1.13], '-': [0, 0, .88] };
    if (!keys[event.key]) return;
    event.preventDefault();
    if (event.shiftKey && event.key.startsWith('Arrow')) {
      view.panX = clamp(view.panX + (event.key === 'ArrowRight' ? .06 : event.key === 'ArrowLeft' ? -.06 : 0), -.6, .6);
      view.panY = clamp(view.panY + (event.key === 'ArrowDown' ? .06 : event.key === 'ArrowUp' ? -.06 : 0), -.6, .6);
      stop();
      paint();
      return;
    }
    change(...keys[event.key]);
  });

  return {
    open(id, light) {
      const current = ++request;
      active = true;
      texture = undefined;
      frames.get(canvas)?.context.clearRect(0, 0, canvas.width, canvas.height);
      sunlight = light;
      Object.assign(view, { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0 });
      loadMoonSurface(id).then(surface => {
        if (!active || current !== request) return;
        texture = surface;
        paint();
        start();
      });
    },
    close() {
      active = false;
      pointer = undefined;
      canvas.classList.remove('dragging');
      stop();
    },
    pan(dx, dy) {
      stop();
      view.panX = clamp(view.panX + dx, -.6, .6);
      view.panY = clamp(view.panY + dy, -.6, .6);
      paint();
    },
    zoom(factor) {
      change(0, 0, factor);
    },
    refresh: paint,
    reset() {
      Object.assign(view, { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0 });
      paint();
      start();
    },
  };
}
