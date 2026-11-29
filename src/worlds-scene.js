import { hasCosmicPreview, drawCosmicPreview } from './cosmic-previews.js';
import { drawWorldsSky } from './worlds-sky.js';
import { createMoonInspector, drawMoon, loadMoonSurface } from './moon-surface.js';
import { drawMapFragments } from './worlds-fragments.js';

const choices = [
  { id: 'azeroth', name: 'Azeroth', story: 'The worldsoul', seed: 37 },
  { id: 'outland', name: 'Outland', story: 'Shattered Draenor' },
  { id: 'draenor', name: 'Draenor', story: 'Alternate timeline' },
  { id: 'argus', name: 'Argus', story: 'Draenei homeworld' },
  { id: 'emerald-dream', name: 'Emerald Dream', story: 'Realm of Life' },
  { id: 'shadowlands', name: 'Shadowlands', story: 'Realms of Death' },
  { id: 'skywall', name: 'Zephras Isle', story: 'Skywall' },
  { id: 'predacea', name: 'Predacea', story: 'Voidstorm' },
];

const moons = [
  { id: 'white-lady', name: 'White Lady', description: 'The larger, pale moon of Azeroth. It shares the sky with the Blue Child.' },
  { id: 'blue-child', name: 'Blue Child', description: 'The smaller of Azeroth’s two moons. It has a blue hue and shares the sky with the White Lady.' },
];

const desktop = {
  sun: [.26,.52,.19], azeroth: [.46,.46,.27],
  'white-lady': [.39,.29,.039], 'blue-child': [.52,.31,.026],
  outland: [.65,.30,.14], draenor: [.73,.49,.13], argus: [.86,.16,.18],
  'emerald-dream': [.24,.22,.15], shadowlands: [.62,.68,.15],
  skywall: [.73,.44,.19], predacea: [.39,.79,.17],
};
const compact = {
  sun: [.13,.46,.17], azeroth: [.45,.47,.35],
  'white-lady': [.32,.34,.045], 'blue-child': [.54,.365,.032],
  outland: [.57,.195,.19], draenor: [.82,.37,.16], argus: [.84,.105,.19],
  'emerald-dream': [.20,.18,.20], shadowlands: [.76,.66,.22],
  skywall: [.80,.47,.22], predacea: [.36,.78,.23],
};
const historical = {
  ...desktop, sun: [.25,.46,.29], azeroth: [.49,.48,.39],
  'white-lady': [.40,.24,.046], 'blue-child': [.58,.29,.030],
};
const historicalCompact = {
  ...compact, sun: [.15,.45,.21], azeroth: [.45,.49,.39],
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

const chartSway = {
  azeroth: { arc: .23, period: 74000 },
  draenor: { arc: .17, period: 66000 },
};

function previewYaw(id, time) {
  const chart = chartSway[id];
  if (!chart) return Math.sin(time / 14000) * .34;
  const start = ease(Math.min(1, time / 4200));
  return start * chart.arc * Math.sin(time * (2 * Math.PI) / chart.period);
}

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
  if (available.has('argus')) {
    const [x, y] = layout.argus;
    const haze = sky.createRadialGradient(x * width, y * height, 0, x * width, y * height, Math.min(width, height) * .40);
    haze.addColorStop(0, '#7fb33e55');
    haze.addColorStop(.5, '#62782622');
    haze.addColorStop(1, '#33482000');
    sky.fillStyle = haze;
    sky.fillRect(0, 0, width, height);
  }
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
  const celestialDisplay = new URL('./ulduar-celestial-display.webp', import.meta.url).href;
  const caverns = new URL('./caverns-of-time-sky.webp', import.meta.url).href;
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
    <figure class="worlds-observatory-display">
      <a class="worlds-observatory-image" href="${celestialDisplay}" target="_blank" rel="noopener" aria-label="Open full celestial display image in a new tab">
        <img src="${celestialDisplay}" width="1920" height="1080" loading="lazy" alt="Four large blue, orange, violet and pale globes float beneath constellations alongside smaller spheres">
      </a>
      <figcaption>In this separate display, four large globes and several smaller bodies hang beneath a field of constellations. Their identities and relationship to Azeroth are unknown.</figcaption>
    </figure>
    <figure class="worlds-observatory-display">
      <a class="worlds-observatory-image" href="${caverns}" target="_blank" rel="noopener" aria-label="Open Caverns of Time sky image">
        <img src="${caverns}" loading="lazy" alt="Purple and red celestial bodies and a large ringed body against a star field">
      </a>
      <figcaption>The Caverns of Time sky shows several bodies, including a ringed one. Their names are unknown.</figcaption>
    </figure>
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

function addMoonDetails(element, reducedMotion) {
  const dialog = document.createElement('dialog');
  dialog.className = 'worlds-observatory-dialog worlds-moon-dialog worlds-moon-inspector';
  dialog.setAttribute('aria-labelledby', 'worlds-moon-title');
  dialog.innerHTML = `
    <header>
      <div><h2 id="worlds-moon-title"></h2><p>A moon of Azeroth</p></div>
      <form method="dialog"><button type="submit" aria-label="Close moon details" autofocus>×</button></form>
    </header>
    <div class="worlds-moon-stage">
      <canvas width="480" height="480" tabindex="0" aria-describedby="worlds-moon-controls"></canvas>
      <div class="worlds-moon-buttons" role="group" aria-label="Moon view controls">
        <button type="button" data-moon-zoom="out" aria-label="Zoom out">−</button>
        <button type="button" data-moon-zoom="in" aria-label="Zoom in">+</button>
        <button type="button" data-moon-reset>Reset view</button>
      </div>
    </div>
    <p class="worlds-moon-guide" id="worlds-moon-controls">Drag or use arrow keys to rotate. Scroll or use + and − to zoom.</p>
    <p class="worlds-moon-description"></p>
    <p class="worlds-moon-credit">The visible faces use Blizzard sky art. The far sides are illustrated.</p>
    <footer>
      <a href="https://www.wowhead.com/news/secrets-of-the-moon-elune-themed-weapons-and-new-moon-texture-found-in-327780" target="_blank" rel="noopener">Sky art reference ↗</a>
      <a href="https://worldofwarcraft.blizzard.com/en-us/media/short-story/elegy" target="_blank" rel="noopener">Blizzard’s <i>Elegy</i> ↗</a>
      <a href="https://www.scholastic.ca/books/app/webroot/img/pdfs/9781338029376.pdf" target="_blank" rel="noopener"><i>Warcraft: Traveler</i> ↗</a>
    </footer>`;
  const title = dialog.querySelector('h2');
  const description = dialog.querySelector('.worlds-moon-description');
  const canvas = dialog.querySelector('canvas');
  const orbit = createMoonInspector(canvas, reducedMotion);
  for (const button of dialog.querySelectorAll('[data-moon-zoom]')) {
    button.addEventListener('click', () => orbit.zoom(button.dataset.moonZoom === 'in' ? 1.13 : 1 / 1.13));
  }
  dialog.querySelector('[data-moon-reset]').addEventListener('click', orbit.reset);
  dialog.addEventListener('close', orbit.close);
  element.append(dialog);
  return (moon, light) => {
    title.textContent = moon.name;
    description.textContent = moon.description;
    canvas.setAttribute('aria-label', `Interactive globe of ${moon.name}`);
    dialog.showModal();
    orbit.open(moon.id, light);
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

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const directions = new Map();
  const showMoonDetails = addMoonDetails(element, reducedMotion);
  const satellites = moons.map(info => {
    const { id, name } = info;
    const moon = document.createElement('button');
    moon.type = 'button';
    moon.className = 'worlds-moon';
    moon.dataset.moon = id;
    moon.title = `${name} · Moon of Azeroth`;
    moon.setAttribute('aria-label', `${name}, moon of Azeroth`);
    moon.setAttribute('aria-haspopup', 'dialog');
    const disc = createBody('worlds-moon-disc', 104);
    const label = document.createElement('span');
    label.textContent = name;
    moon.append(disc, label);
    moon.addEventListener('click', () => showMoonDetails(info, directions.get(id)));
    element.append(moon);
    return { id, button: moon, globe: disc };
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
  const [azeroth] = bodies;
  const painted = new Set();
  let edition = 'retail';
  let available = new Set(choices.map(world => world.id));
  let frame = 0;
  let clock = 0;
  let lastTime;
  let lastBackground;
  const nextDraw = new Map();

  function paint(body, time) {
    const { id, globe, seed } = body;
    const light = directions.get(id);
    const yaw = previewYaw(id, time);
    painted.add(id);
    if (id === 'azeroth') {
      if (renderAzeroth) body.view = renderAzeroth(globe, edition, yaw, light);
      else drawBody(globe, id, seed, yaw, light);
    } else if (hasCosmicPreview(id)) {
      drawCosmicPreview(globe, id, time);
    } else if (renderDestination) {
      body.view = renderDestination(globe, id, yaw, light);
    } else {
      drawMapFragments(globe, id).catch(() => painted.delete(id));
    }
  }

  const isVisible = () => !element.hidden && !document.hidden && element.clientWidth > 0 && element.clientHeight > 0;
  const canAnimate = () => isVisible() && !reducedMotion.matches;
  const moonViews = new Map();

  function paintSatellite(moon, time) {
    const texture = moonViews.get(moon.id);
    if (!texture) return;
    const yaw = time * (moon.id === 'white-lady' ? -.000075 : .00011);
    drawMoon(moon.globe, texture, { yaw }, directions.get(moon.id));
    moon.button.dataset.textured = '';
  }

  function tick(time) {
    frame = 0;
    if (!canAnimate()) return;
    if (lastTime === undefined) {
      bodies.forEach(({ id }, index) => nextDraw.set(id, time + index * 32));
    } else clock += Math.min(45, time - lastTime);
    lastTime = time;
    for (const body of bodies) {
      if (!available.has(body.id) || body.button.hasAttribute('data-handoff') || time < nextDraw.get(body.id)) continue;
      paint(body, clock);
      nextDraw.set(body.id, time + 95);
    }
    for (const moon of satellites) {
      if (time < (nextDraw.get(moon.id) || 0)) continue;
      paintSatellite(moon, clock);
      nextDraw.set(moon.id, time + 150);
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
    const layout = available.size > 2 ? (narrow ? compact : desktop) : (narrow ? historicalCompact : historical);
    const unit = Math.min(width * 1.1, height * (narrow ? 1.0 : 1.35));
    if (!painted.has('sun')) {
      drawBody(sunArt, 'sun');
      painted.add('sun');
    }
    const objects = [['sun', sun], ...[...bodies, ...satellites].map(body => [body.id, body.button])];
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
      if (available.has(body.id) && (!painted.has(body.id) || reducedMotion.matches)) paint(body, clock);
    }
    for (const moon of satellites) paintSatellite(moon, clock);
    const backgroundKey = [width, height, window.devicePixelRatio, edition, ...available].join('/');
    if (backgroundKey !== lastBackground) {
      drawBackground(background, width, height, layout, available);
      lastBackground = backgroundKey;
    }
  };
  for (const moon of satellites) loadMoonSurface(moon.id).then(texture => {
    moonViews.set(moon.id, texture);
    if (isVisible()) paintSatellite(moon, clock);
  });
  const observer = new ResizeObserver(resize);
  observer.observe(element);
  document.addEventListener('visibilitychange', resize);
  reducedMotion.addEventListener('change', syncMotion);

  return {
    pose(id) {
      const body = bodies.find(body => body.id === id);
      if (!body?.view || body.button.disabled) return null;
      const stage = element.getBoundingClientRect();
      const card = body.globe.getBoundingClientRect();
      if (!card.width || !card.height) return null;
      return {
        center: [card.left + card.width / 2 - stage.left, card.top + card.height / 2 - stage.top],
        radius: card.width * .4,
        view: body.view,
        light: directions.get(id),
      };
    },
    handoff(id, direction) {
      if (direction) element.dataset.handoff = direction;
      else delete element.dataset.handoff;
      for (const body of bodies) body.button.toggleAttribute('data-handoff', body.id === id);
      element.inert = Boolean(direction);
    },
    refresh({ edition: nextEdition = 'retail', availableWorlds } = {}) {
      const changed = nextEdition !== edition;
      edition = nextEdition;
      available = new Set(availableWorlds ?? (edition === 'retail' ? choices.filter(world => world.id !== 'skywall').map(world => world.id) : ['azeroth']));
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
