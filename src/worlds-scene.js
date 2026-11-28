const choices = [
  { id: 'azeroth', name: 'Azeroth', story: 'The worldsoul', seed: 37 },
  { id: 'outland', name: 'Outland', story: 'Shattered Draenor', seed: 23 },
  { id: 'draenor', name: 'Draenor', story: 'Alternate timeline', seed: 61 },
  { id: 'argus', name: 'Argus', story: 'Draenei homeworld', seed: 47 },
];

const moons = [
  { id: 'white-lady', name: 'White Lady' },
  { id: 'blue-child', name: 'Blue Child' },
];

const desktop = {
  sun: [0.14, 0.47, 0.29], azeroth: [0.38, 0.44, 0.32],
  'white-lady': [0.30, 0.24, 0.036], 'blue-child': [0.49, 0.27, 0.023],
  outland: [0.62, 0.66, 0.20], draenor: [0.70, 0.31, 0.21], argus: [0.86, 0.56, 0.21],
};
const compact = {
  sun: [0.24, 0.26, 0.31], azeroth: [0.68, 0.28, 0.37],
  'white-lady': [0.53, 0.15, 0.057], 'blue-child': [0.85, 0.16, 0.038],
  outland: [0.27, 0.52, 0.28], draenor: [0.73, 0.53, 0.27], argus: [0.50, 0.77, 0.27],
};
const bodyGlows = {
  sun: ['#ffd18abb', '#e55b1f45', '#d7500000'],
  azeroth: ['#9adafac6', '#54a5c42b', '#4195b200'],
  outland: ['#c688a88c', '#703e9233', '#7e64b000'],
  draenor: ['#e7bd9299', '#ad654139', '#d0843a00'],
  argus: ['#b5dd81af', '#4a812852', '#337d4000'],
};
const bodyAtmospheres = {
  sun: [255, 148, 54], azeroth: [96, 171, 201], outland: [145, 100, 162],
  draenor: [96, 171, 201], argus: [120, 199, 56],
};
const textureSize = 248;

function randomAt(x, y, seed) {
  let value = Math.imul(x + seed, 0x45d9f3b) ^ Math.imul(y - seed, 0x119de1f3);
  value = Math.imul(value ^ value >>> 16, 0x45d9f3b);
  return ((value ^ value >>> 16) >>> 0) / 4294967295;
}

const mix = (a, b, t) => a + (b - a) * t;
const range = (value, min, max) => Math.max(min, Math.min(max, value));
const ease = value => value * value * (3 - 2 * value);

function noise(x, y, seed) {
  const u = Math.floor(x);
  const v = Math.floor(y);
  const tx = ease(x - u);
  const ty = ease(y - v);
  return mix(
    mix(randomAt(u, v, seed), randomAt(u + 1, v, seed), tx),
    mix(randomAt(u, v + 1, seed), randomAt(u + 1, v + 1, seed), tx),
    ty
  );
}

function terrain(x, y, seed) {
  return 0.58 * noise(2.1 * x, 2.1 * y, seed)
    + 0.27 * noise(5.4 * x, 5.4 * y, seed + 1)
    + 0.15 * noise(12.2 * x, 12.2 * y, seed + 2);
}

function colors(id, x, y, z, seed) {
  const u = Math.atan2(x, z) / Math.PI;
  const v = Math.asin(range(y, -1, 1)) / Math.PI;
  const relief = terrain(u + 4.2, v + 4.9, seed);
  if (id === 'sun') {
    const swirl = noise(u * 6 + relief * 2, v * 8, 11);
    const flare = Math.sin(24 * u + 10 * v + 9 * swirl);
    return [255, 111 + 102 * relief + 23 * flare, 31 + 127 * relief];
  }
  if (id === 'outland') {
    const grain = noise(u * 22, v * 22, seed + 5);
    const rift = 0.17 * Math.sin(u * 8.5) + 0.085 + 0.11 * (relief - 0.5);
    const glow = Math.max(0, 1 - Math.abs(v - rift) * 32);
    return [54 + 80 * relief + 76 * glow, 41 + 42 * relief + 139 * glow, 51 + 58 * grain + 30 * glow];
  }
  if (id === 'argus') {
    const fractures = noise(u * 31, v * 29, seed + 8);
    const fault = u + 0.55 * v - 0.08 * Math.sin(v * 26) + 0.17 * (fractures - 0.5);
    const seam = range(1 - Math.abs(fault + 0.10) * 22, 0, 1);
    const branches = range(1 - Math.abs(Math.sin(u * 22 - v * 29 + fractures * 3.5)) * 7, 0, 1);
    const wound = Math.exp(-((u + 0.16) ** 2 * 63 + (v - 0.11) ** 2 * 125));
    const fel = range(Math.max(wound * 0.90, seam * 0.88, branches * range((relief - 0.37) * 3, 0, 0.45)), 0, 1);
    const rock = relief * 78 + fractures * 35;
    const blue = range(Math.sin(u * 13 + v * 5 + 6 * relief) * 0.5 + v, 0, 1);
    return [
      mix(14 + rock * 0.75, 143 + wound * 112, fel),
      mix(13 + rock * 0.69 + blue * 56, 239, fel),
      mix(23 + rock + blue * 66, 34, fel),
      fel * 0.78,
    ];
  }
  const coast = 0.46 + (id === 'azeroth' ? 0 : 0.03);
  const land = range((relief - coast) * 25, 0, 1);
  const cloud = range((noise(u * 9 + 1.5 * relief, v * 9.8, seed + 3) - 0.62) * 1.95, 0, 0.65);
  const detail = noise(u * 19, v * 21, seed + 7) * 20;
  const water = id === 'azeroth' ? [19, 73, 109] : [30, 83, 92];
  const high = id === 'azeroth' ? [108, 125, 69] : [157, 98, 61];
  return water.map((channel, index) => mix(mix(channel + detail, high[index] + detail, land), 223, cloud));
}

function drawBody(canvas, id, seed = 13) {
  const context = canvas.getContext('2d');
  const size = textureSize;
  const center = size / 2;
  const radius = center * (id === 'sun' ? 0.64 : id === 'outland' ? 0.70 : 0.80);
  if (!context) return;
  const glow = context.createRadialGradient(center, center, radius * 0.8, center, center, center);
  const [inner, halo, edge] = bodyGlows[id];
  const atmosphere = bodyAtmospheres[id];
  glow.addColorStop(0, inner);
  glow.addColorStop(0.46, halo);
  glow.addColorStop(1, edge);
  context.fillStyle = glow;
  context.fillRect(0, 0, size, size);

  const surface = context.getImageData(0, 0, size, size);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = (px + 0.5 - center) / radius;
      const y = (py + 0.5 - center) / radius;
      const distance = x * x + y * y;
      if (distance >= 1.012) continue;
      const z = Math.sqrt(Math.max(0, 1 - distance));
      const light = id === 'sun' ? 0.72 + 0.28 * z : 0.10 + 0.98 * Math.max(0, -0.61 * x - 0.41 * y + 0.70 * z);
      const rim = id === 'sun' ? 1 - z : (1 - z) ** 3 * (0.3 + 0.7 * light);
      const coverage = range((1.009 - Math.sqrt(distance)) * radius, 0, 1);
      const offset = (py * size + px) * 4;
      const source = colors(id, x, y, z, seed);
      const illumination = Math.max(light, source[3] || 0);
      for (let channel = 0; channel < 3; channel++) {
        const lit = mix(source[channel] * illumination, atmosphere[channel], rim * 0.62);
        surface.data[offset + channel] = mix(surface.data[offset + channel], lit, coverage);
      }
      surface.data[offset + 3] = mix(surface.data[offset + 3], 255, coverage);
    }
  }
  context.putImageData(surface, 0, 0);
  if (id === 'outland') {
    context.fillStyle = '#ab8d92';
    const fragments = [[209, 70, 9], [218, 108, 5], [199, 173, 7], [54, 199, 7], [46, 180, 4], [208, 190, 4]];
    for (const [x, y, radius] of fragments) {
      context.beginPath();
      context.moveTo(x - radius, y + 1);
      context.lineTo(x - 2, y - radius);
      context.lineTo(x + radius, y - 2);
      context.lineTo(x + 2, y + radius);
      context.fill();
    }
  }
}

function drawBackground(canvas, width, height, layout, available) {
  const scale = Math.min(window.devicePixelRatio || 1, 1.5);
  const pixelWidth = Math.max(1, Math.round(width * scale));
  const pixelHeight = Math.max(1, Math.round(height * scale));
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;
  const sky = canvas.getContext('2d');
  if (!sky) return;
  sky.scale(scale, scale);
  const count = Math.round(Math.min(570, width * height / 1700));
  for (let index = 0; index < count; index++) {
    const x = width * randomAt(index, 1, 17);
    const y = height * randomAt(index, 2, 17);
    const brightness = randomAt(index, 3, 17);
    const radius = 0.2 + brightness ** 2.3 * 1.15;
    sky.fillStyle = brightness > 0.88 ? '#ffe9c3' : '#b5cbdf';
    sky.globalAlpha = 0.12 + brightness * 0.67;
    sky.beginPath();
    sky.arc(x, y, radius, 0, Math.PI * 2);
    sky.fill();
  }
  sky.globalAlpha = 1;
  sky.lineWidth = 1;
  sky.strokeStyle = '#91a7b542';
  sky.setLineDash([2, 8]);
  const start = layout.azeroth;
  for (const { id } of choices) {
    if (id === 'azeroth' || !available.has(id)) continue;
    const end = layout[id];
    sky.beginPath();
    sky.moveTo(start[0] * width, start[1] * height);
    sky.quadraticCurveTo((start[0] + end[0]) / 2 * width, (end[1] - 0.11) * height, end[0] * width, end[1] * height);
    sky.stroke();
  }
}

function createBody(className) {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.width = textureSize;
  canvas.height = textureSize;
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

function addObservatory(element) {
  const image = new URL('./ulduar-observatory.webp', import.meta.url).href;
  const launcher = document.createElement('button');
  launcher.className = 'worlds-observatory';
  launcher.type = 'button';
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.textContent = 'Ulduar Observatory';

  const dialog = document.createElement('dialog');
  dialog.className = 'worlds-observatory-dialog';
  dialog.setAttribute('aria-labelledby', 'worlds-observatory-title');
  dialog.innerHTML = `
    <header>
      <div>
        <h2 id="worlds-observatory-title">Ulduar Observatory</h2>
        <p>Terrestrial Watchtower · Halls of Lightning</p>
      </div>
      <form method="dialog"><button type="submit" aria-label="Close observatory" autofocus>×</button></form>
    </header>
    <a class="worlds-observatory-image" href="${image}" target="_blank" rel="noopener" aria-label="Open full Ulduar hologram image in a new tab">
      <img src="${image}" width="1100" height="500" loading="lazy" alt="Ulduar's glowing Azeroth projection with green, violet and blue bodies in the surrounding arches">
    </a>
    <p>The three large bodies around Azeroth’s projection are unidentified. Their orbits are unknown.</p>
    <ul class="worlds-observatory-bodies" aria-label="Unidentified bodies in the display">
      <li><span aria-hidden="true"></span>Pale green body</li>
      <li><span aria-hidden="true"></span>Violet ringed body</li>
      <li><span aria-hidden="true"></span>Blue ringed body</li>
    </ul>
    <footer>
      <a href="#retail/northrend/the-storm-peaks">Find Ulduar in The Storm Peaks</a>
      <a href="https://warcraft.wiki.gg/wiki/Terrestrial_Watchtower" target="_blank" rel="noopener">Terrestrial Watchtower ↗</a>
      <a href="https://worldofwarcraft.blizzard.com/en-us/news/24165125/take-a-timewalk-through-turbulent-timeways" target="_blank" rel="noopener">Blizzard’s dungeon guide ↗</a>
    </footer>`;
  launcher.addEventListener('click', () => dialog.showModal());
  dialog.querySelector('a[href^="#"]').addEventListener('click', () => dialog.close());
  element.append(launcher, dialog);
}

export function createWorldsScene(element, onSelect) {
  element.classList.add('worlds-scene');
  const background = document.createElement('canvas');
  background.className = 'worlds-background';
  background.setAttribute('aria-hidden', 'true');
  element.append(background);

  const sun = document.createElement('div');
  sun.className = 'worlds-sun';
  sun.setAttribute('aria-hidden', 'true');
  const sunArt = createBody('worlds-object');
  const sunLabel = document.createElement('span');
  sunLabel.textContent = 'Sun';
  sun.append(sunArt, sunLabel);
  element.append(sun);

  const satellites = moons.map(({ id, name }) => {
    const moon = document.createElement('div');
    moon.className = 'worlds-moon';
    moon.dataset.moon = id;
    const disc = document.createElement('span');
    disc.className = 'worlds-moon-disc';
    disc.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = name;
    moon.append(disc, label);
    element.append(moon);
    return [id, moon];
  });

  const bodies = choices.map(({ id, name, story, seed }) => {
    const button = document.createElement('button');
    button.className = 'worlds-body';
    button.type = 'button';
    button.dataset.world = id;
    const globe = createBody('worlds-object');
    const label = document.createElement('span');
    label.className = 'worlds-name';
    label.textContent = name;
    const subtitle = document.createElement('span');
    subtitle.className = 'worlds-story';
    subtitle.textContent = story;
    button.append(globe, label, subtitle);
    button.addEventListener('click', () => onSelect(id));
    element.append(button);
    return { id, button, story, subtitle, globe, seed };
  });

  addObservatory(element);

  let drawn = false;
  let available = new Set(choices.map(world => world.id));
  const resize = () => {
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (!width || !height) return;
    if (!drawn) {
      drawBody(sunArt, 'sun');
      for (const { id, globe, seed } of bodies) drawBody(globe, id, seed);
      drawn = true;
    }
    const layout = width < 690 && height > width * 0.78 ? compact : desktop;
    const unit = Math.min(width * 1.1, height * 1.35);
    const objects = [['sun', sun], ...bodies.map(body => [body.id, body.button]), ...satellites];
    for (const [id, node] of objects) {
      const [x, y, diameter] = layout[id];
      node.style.setProperty('--world-x', `${x * 100}%`);
      node.style.setProperty('--world-y', `${y * 100}%`);
      const minDiameter = node.classList.contains('worlds-moon') ? 8 : 58;
      node.style.setProperty('--world-size', `${Math.max(minDiameter, Math.round(unit * diameter))}px`);
    }
    drawBackground(background, width, height, layout, available);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(element);

  return {
    refresh({ availableWorlds } = {}) {
      available = new Set(availableWorlds ?? choices.map(world => world.id));
      for (const { id, button, story, subtitle } of bodies) {
        button.disabled = !available.has(id);
        subtitle.textContent = button.disabled ? 'Retail only' : story;
      }
      resize();
    },
  };
}
