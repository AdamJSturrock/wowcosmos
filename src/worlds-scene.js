import { drawWorldsSky } from './worlds-sky.js';
import { drawMapFragments } from './worlds-fragments.js';

const choices = [
  { id: 'azeroth', name: 'Azeroth', story: 'The worldsoul', seed: 37 },
  { id: 'outland', name: 'Outland', story: 'Shattered Draenor' },
  { id: 'draenor', name: 'Draenor', story: 'Alternate timeline' },
  { id: 'argus', name: 'Argus', story: 'Draenei homeworld' },
];

const moons = [
  { id: 'white-lady', name: 'White Lady', description: 'The larger, pale moon of Azeroth. It shares the sky with the Blue Child.' },
  { id: 'blue-child', name: 'Blue Child', description: 'The smaller of Azeroth’s two moons. It has a blue hue and shares the sky with the White Lady.' },
];

const desktop = {
  sun: [0.14, 0.47, 0.29], azeroth: [0.37, 0.48, 0.33],
  'white-lady': [0.29, 0.27, 0.036], 'blue-child': [0.47, 0.30, 0.023],
  outland: [0.84, 0.64, 0.24], draenor: [0.84, 0.32, 0.22], argus: [0.61, 0.47, 0.21],
};
const compact = {
  sun: [0.24, 0.25, 0.31], azeroth: [0.68, 0.25, 0.37],
  'white-lady': [0.51, 0.13, 0.057], 'blue-child': [0.85, 0.14, 0.038],
  outland: [0.28, 0.72, 0.31], draenor: [0.28, 0.49, 0.27], argus: [0.71, 0.51, 0.25],
};
const historical = {
  sun: [0.25, 0.41, 0.40], azeroth: [0.62, 0.49, 0.46],
  'white-lady': [0.51, 0.23, 0.040], 'blue-child': [0.80, 0.30, 0.028],
};
const historicalCompact = {
  sun: [0.24, 0.24, 0.45], azeroth: [0.59, 0.52, 0.55],
  'white-lady': [0.48, 0.36, 0.065], 'blue-child': [0.84, 0.40, 0.045],
};
const bodyGlows = {
  sun: ['#ffd18abb', '#e55b1f45', '#d7500000'],
  azeroth: ['#9adafac6', '#54a5c42b', '#4195b200'],
};
const bodyAtmospheres = {
  sun: [255, 148, 54], azeroth: [96, 171, 201],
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

function colors(id, x, y, z, seed, yaw) {
  let u = (Math.atan2(x, z) + yaw) / Math.PI;
  u -= 2 * Math.floor((u + 1) / 2);
  const v = Math.asin(range(y, -1, 1)) / Math.PI;
  const relief = terrain(u + 4.2, v + 4.9, seed);
  if (id === 'sun') {
    const swirl = noise(u * 6 + relief * 2, v * 8, 11);
    const flare = Math.sin(24 * u + 10 * v + 9 * swirl);
    return [255, 111 + 102 * relief + 23 * flare, 31 + 127 * relief];
  }
  const land = range((relief - 0.46) * 25, 0, 1);
  const cloud = range((noise(u * 9 + 1.5 * relief, v * 9.8, seed + 3) - 0.62) * 1.95, 0, 0.65);
  const detail = noise(u * 19, v * 21, seed + 7) * 20;
  const water = [19, 73, 109];
  const high = [108, 125, 69];
  return water.map((channel, index) => mix(mix(channel + detail, high[index] + detail, land), 223, cloud));
}

function drawBody(canvas, id, seed = 13, yaw = 0, [lightX, lightY, lightZ] = [0, 0, 1]) {
  const context = canvas.getContext('2d');
  const size = canvas.width;
  const center = size / 2;
  const radius = center * (id === 'sun' ? 0.64 : 0.80);
  if (!context) return;
  const glow = context.createRadialGradient(center, center, radius * 0.8, center, center, center);
  const [inner, halo, edge] = bodyGlows[id];
  const atmosphere = bodyAtmospheres[id];
  glow.addColorStop(0, inner);
  glow.addColorStop(0.46, halo);
  glow.addColorStop(1, edge);
  context.clearRect(0, 0, size, size);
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
      const light = id === 'sun' ? 0.72 + 0.28 * z : 0.16 + 0.92 * Math.max(0, lightX * x - lightY * y + lightZ * z);
      const rim = id === 'sun' ? 1 - z : (1 - z) ** 3 * (0.3 + 0.7 * light);
      const coverage = range((1.009 - Math.sqrt(distance)) * radius, 0, 1);
      const offset = (py * size + px) * 4;
      const source = colors(id, x, y, z, seed, yaw);
      for (let channel = 0; channel < 3; channel++) {
        const lit = mix(source[channel] * light, atmosphere[channel], rim * 0.62);
        surface.data[offset + channel] = mix(surface.data[offset + channel], lit, coverage);
      }
      surface.data[offset + 3] = mix(surface.data[offset + 3], 255, coverage);
    }
  }
  context.putImageData(surface, 0, 0);
}

function sunlight(origin, target, width, height) {
  const x = (origin[0] - target[0]) * width;
  const y = (target[1] - origin[1]) * height;
  const z = Math.hypot(x, y) * 0.82;
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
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
  drawWorldsSky(sky, width, height);
  const sunX = layout.sun[0] * width;
  const sunY = layout.sun[1] * height;
  const glow = sky.createRadialGradient(sunX, sunY, 0, sunX, sunY, 0.36 * Math.min(width, height));
  glow.addColorStop(0, '#e3894245');
  glow.addColorStop(1, '#df764500');
  sky.fillStyle = glow;
  sky.fillRect(0, 0, width, height);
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

function createBody(className, size = textureSize) {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.width = size;
  canvas.height = size;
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
  return launcher;
}

function addMoonDetails(element) {
  const dialog = document.createElement('dialog');
  dialog.className = 'worlds-observatory-dialog worlds-moon-dialog';
  dialog.setAttribute('aria-labelledby', 'worlds-moon-title');
  dialog.innerHTML = `
    <header>
      <div><h2 id="worlds-moon-title"></h2><p>A moon of Azeroth</p></div>
      <form method="dialog"><button type="submit" aria-label="Close moon details" autofocus>×</button></form>
    </header>
    <p class="worlds-moon-description"></p>
    <footer>
      <a href="https://worldofwarcraft.blizzard.com/en-us/media/short-story/elegy" target="_blank" rel="noopener">Blizzard’s <i>Elegy</i> ↗</a>
      <a href="https://www.scholastic.ca/books/app/webroot/img/pdfs/9781338029376.pdf" target="_blank" rel="noopener"><i>Warcraft: Traveler</i> ↗</a>
    </footer>`;
  const title = dialog.querySelector('h2');
  const description = dialog.querySelector('.worlds-moon-description');
  element.append(dialog);
  return moon => {
    title.textContent = moon.name;
    description.textContent = moon.description;
    dialog.showModal();
  };
}

function addSunDetails(element, launcher) {
  const dialog = document.createElement('dialog');
  dialog.className = 'worlds-observatory-dialog worlds-moon-dialog worlds-sun-dialog';
  dialog.setAttribute('aria-labelledby', 'worlds-sun-title');
  dialog.innerHTML = `
    <header>
      <h2 id="worlds-sun-title">Sun</h2>
      <form method="dialog"><button type="submit" aria-label="Close Sun details" autofocus>×</button></form>
    </header>
    <dl>
      <dt>Belore</dt>
      <dd>
        Belore means “sun” in Thalassian, the language of the high elves and blood elves.
        <a href="https://worldofwarcraft.blizzard.com/en-us/news/20099326" target="_blank" rel="noopener">Lament of the Highborne ↗</a>
      </dd>
      <dt>An’she</dt>
      <dd>
        In Tauren creation lore, the Sun is An’she, the Earth Mother’s right eye. Mu’sha, the Moon, is her left eye.
        <a href="https://www.wowhead.com/classic/object=177207/mists-of-dawn" target="_blank" rel="noopener">Mists of Dawn ↗</a>
      </dd>
      <dt>The Wickless Candle</dt>
      <dd>
        In a kobold tale, Twig Whiskersnoot reaches the surface and discovers that the legendary Wickless Candle is the Sun.
        <a href="https://warcraft.wiki.gg/wiki/The_Courageous_Kobold_and_the_Wickless_Candle" target="_blank" rel="noopener">Twig’s tale ↗</a>
      </dd>
    </dl>`;
  launcher.addEventListener('click', () => dialog.showModal());
  element.append(dialog);
}

export function createWorldsScene(element, onSelect, renderAzeroth, renderDestination) {
  element.classList.add('worlds-scene');
  const background = document.createElement('canvas');
  background.className = 'worlds-background';
  background.setAttribute('aria-hidden', 'true');
  element.append(background);

  const sun = document.createElement('button');
  sun.className = 'worlds-sun';
  sun.type = 'button';
  sun.setAttribute('aria-haspopup', 'dialog');
  sun.title = 'Sun lore';
  const sunArt = createBody('worlds-object');
  const sunLabel = document.createElement('span');
  sunLabel.textContent = 'Sun';
  sun.append(sunArt, sunLabel);
  element.append(sun);
  addSunDetails(element, sun);

  const showMoonDetails = addMoonDetails(element);
  const satellites = moons.map(info => {
    const { id, name } = info;
    const moon = document.createElement('button');
    moon.type = 'button';
    moon.className = 'worlds-moon';
    moon.dataset.moon = id;
    moon.title = `${name} · Moon of Azeroth`;
    moon.setAttribute('aria-label', `${name}, moon of Azeroth`);
    moon.setAttribute('aria-haspopup', 'dialog');
    const disc = document.createElement('span');
    disc.className = 'worlds-moon-disc';
    disc.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = name;
    moon.append(disc, label);
    moon.addEventListener('click', () => showMoonDetails(info));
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
    return { id, button, globe, seed };
  });

  const observatory = addObservatory(element);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const [azeroth] = bodies;
  const spinning = bodies.filter(({ id }) => id === 'azeroth' || id === 'draenor');
  const painted = new Set();
  const directions = new Map();
  let edition = 'retail';
  let available = new Set(choices.map(world => world.id));
  let frame = 0;
  let clock = 0;
  let lastTime;
  let lastBackground;
  const nextDraw = new Map();

  function paint({ id, globe, seed }, time) {
    const light = directions.get(id);
    const yaw = id === 'azeroth' ? Math.sin(time / 14000) * 0.34 : (time / 30000) % (2 * Math.PI);
    painted.add(id);
    if (id === 'azeroth') {
      if (renderAzeroth) renderAzeroth(globe, edition, yaw, light);
      else drawBody(globe, id, seed, yaw, light);
    } else if (id === 'draenor') {
      renderDestination?.(globe, id, yaw, light);
    } else {
      drawMapFragments(globe, id).catch(() => painted.delete(id));
    }
  }

  const isVisible = () => !element.hidden && !document.hidden && element.clientWidth > 0 && element.clientHeight > 0;
  const canAnimate = () => isVisible() && !reducedMotion.matches;

  function tick(time) {
    frame = 0;
    if (!canAnimate()) return;
    if (lastTime === undefined) {
      spinning.forEach(({ id }, index) => nextDraw.set(id, time + index * 32));
    } else clock += Math.min(45, time - lastTime);
    lastTime = time;
    for (const body of spinning) {
      if (!available.has(body.id) || time < nextDraw.get(body.id)) continue;
      paint(body, clock);
      nextDraw.set(body.id, time + 95);
    }
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    if (canAnimate()) {
      if (!frame) frame = requestAnimationFrame(tick);
      return;
    }
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = undefined;
  }

  const resize = () => {
    syncMotion();
    if (!isVisible()) {
      if (element.hidden) {
        for (const dialog of element.querySelectorAll('dialog[open]')) dialog.close();
      }
      return;
    }
    const width = element.clientWidth;
    const height = element.clientHeight;
    const narrow = width < 690 && height > width * 0.78;
    const layout = edition === 'retail' ? (narrow ? compact : desktop) : (narrow ? historicalCompact : historical);
    const unit = Math.min(width * 1.1, height * (narrow ? 1.0 : 1.35));
    if (!painted.has('sun')) {
      drawBody(sunArt, 'sun');
      painted.add('sun');
    }
    const objects = [['sun', sun], ...bodies.map(body => [body.id, body.button]), ...satellites];
    for (const [id, node] of objects) {
      const position = layout[id] || (narrow ? compact : desktop)[id];
      const [x, y, diameter] = position;
      const direction = sunlight(layout.sun, position, width, height);
      directions.set(id, direction);
      node.style.setProperty('--world-x', `${x * 100}%`);
      node.style.setProperty('--world-y', `${y * 100}%`);
      const isMoon = node.classList.contains('worlds-moon');
      const minDiameter = isMoon ? 8 : 58;
      node.style.setProperty('--world-size', `${Math.max(minDiameter, Math.round(unit * diameter))}px`);
      if (isMoon) {
        node.style.setProperty('--moon-lit-x', `${50 + direction[0] * 40}%`);
        node.style.setProperty('--moon-lit-y', `${50 - direction[1] * 40}%`);
      }
    }
    for (const body of bodies) {
      if (available.has(body.id) && (!painted.has(body.id) || reducedMotion.matches && spinning.includes(body))) paint(body, clock);
    }
    const backgroundKey = [width, height, window.devicePixelRatio, edition, ...available].join('/');
    if (backgroundKey !== lastBackground) {
      drawBackground(background, width, height, layout, available);
      lastBackground = backgroundKey;
    }
  };
  const observer = new ResizeObserver(resize);
  observer.observe(element);
  document.addEventListener('visibilitychange', resize);
  reducedMotion.addEventListener('change', syncMotion);

  return {
    refresh({ edition: nextEdition = 'retail', availableWorlds } = {}) {
      const changed = nextEdition !== edition;
      edition = nextEdition;
      available = new Set(edition === 'retail' ? availableWorlds ?? choices.map(world => world.id) : ['azeroth']);
      for (const { id, button } of bodies) {
        const unavailable = !available.has(id);
        button.disabled = unavailable;
        button.inert = unavailable;
      }
      observatory.inert = edition !== 'retail';
      observatory.toggleAttribute('data-unavailable', observatory.inert);
      if (changed) painted.delete(azeroth.id);
      resize();
    },
  };
}
