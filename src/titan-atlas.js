import { drawMoon } from './moon-surface.js';
import { loadOrbTexture } from './orb-textures.js';
import { drawOrbitingMoons, moonOrbits } from './orbital-moons.js';
// Positions group the Pantheon by story. They are illustrative sky coordinates.
const antorus = ['Blizzard’s Antorus raid preview', 'https://news.blizzard.com/en-gb/article/21245598/antorus-the-burning-throne-now-live-updated-1-2'];
const lore = ['Blizzard’s Titan lore', 'https://news.blizzard.com/en-us/article/23973116/the-lore-of-the-titans'];
const titans = [
  ['amanthul', 'Aman’Thul', 'Time', 'Aman’Thul leads the Pantheon. Concentric golden bands evoke the flow of time under his watch.', lore],
  ['eonar', 'Eonar', 'Life', 'The Lifebinder sheltered on Elunaria after Sargeras struck down her physical form. Green tendrils evoke the life she protects.', antorus],
  ['norgannon', 'Norgannon', 'Arcane magic', 'Norgannon is the Pantheon’s keeper of arcane knowledge. The intersecting violet lines evoke an arcane inscription.', lore],
  ['khazgoroth', 'Khaz’goroth', 'The forge', 'Khaz’goroth is the Pantheon’s smith. Seams of molten ore trace the heat of his forge across this impression.', lore],
  ['golganneth', 'Golganneth', 'Storms', 'The call of Golganneth’s horn summons a storm. Pale bands sweep across a deep blue surface like squalls at sea.', lore],
  ['aggramar', 'Aggramar', 'The Avenger', 'Aggramar once served as the Pantheon’s Avenger. A bright blade cuts across this ember-red impression in tribute to his sword, Taeshalach.', antorus],
  ['sargeras', 'Sargeras', 'The Burning Legion', 'Once the Pantheon’s champion, Sargeras turned against his kin and led the Burning Legion. Basalt plates and ember-lit fractures evoke the fallen titan’s campaigns.', antorus],
];

const distant = [
  ['fanlindeskor', 'Fanlin’Deskor', 'Destroyed world', 'Velen showed Anduin a blue-stone world beneath amber skies and four unnamed moons. The Burning Legion ravaged its surface.',
    ['Velen: Prophet’s Lesson', 'https://worldofwarcraft.blizzard.com/en-gb/media/short-story/velen-prophets-lesson'], 4],
  ['nathreza', 'Nathreza', 'Twisting Nether', 'Illidan shattered the dreadlords’ obsidian homeworld after raiding the Legion’s archive. A tiny green sun and dozens of glowing moonlets orbited its ruins.',
    ['Illidan', 'https://www.penguinrandomhouse.com/books/251956/world-of-warcraft-illidan-by-william-king/'], 26],
  ['pale-lady', 'Pale Lady', 'Draenor moon', 'The larger moon seen from Shadowmoon Valley in alternate Draenor. Its cold blue glow lights much of the valley.',
    ['Blizzard’s Shadowmoon Valley preview', 'https://worldofwarcraft.blizzard.com/en-us/news/14061289']],
  ['draenor-small-moon', 'Unnamed moon', 'Draenor moon', 'A smaller, darker moon is visible alongside the Pale Lady in Shadowmoon Valley. Its name is unknown.',
    ['Shadowmoon Valley sky', 'https://www.youtube.com/watch?v=HK7gTTOXdH8']],
];

export const pantheon = titans.slice(0, -1).map(([id]) => id);

export function titanLayout(compact) {
  const [x, y, width, height] = compact ? [.182, .670, .129, .172] : [.210, .607, .158, .188];
  const layout = Object.fromEntries(pantheon.map((id, index) => {
    const angle = (compact ? -.90 : -1.19) + index * (compact ? .57 : .559);
    return [id, [x - Math.cos(angle) * width, y + Math.sin(angle) * height, compact ? .050 : .052]];
  }));
  layout.aggramar = compact ? [.241, .776, .050] : [.240, .767, .052];
  layout.sargeras = compact ? [.790, .193, .057] : [.807, .156, .057];
  Object.assign(layout, compact ? {
    'fanlindeskor': [.059,.111,.062], nathreza: [.969,.281,.059],
    'pale-lady': [.233,.134,.033], 'draenor-small-moon': [.277,.174,.022],
  } : {
    'fanlindeskor': [.056,.091,.064], nathreza: [.944,.256,.073],
    'pale-lady': [.200,.088,.039], 'draenor-small-moon': [.252,.079,.023],
  });
  return layout;
}

export function addTitanAtlas(element, detail, inspector, onCompare, canCompare) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let orbitFrame;
  const stop = () => {
    inspector.close();
    cancelAnimationFrame(orbitFrame);
  };
  const bodies = [...titans, ...distant].map(([id, name, trait, description, source, moons]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.titan = id;
    button.className = 'worlds-body titan-body';
    if (!moons && distant.some(entry => entry[0] === id)) button.classList.add('draenor-moon');
    button.setAttribute('aria-label', name + ' · ' + trait);
    button.title = name + ' · ' + trait;
    const orb = document.createElement('canvas');
    orb.className = 'titan-orb';
    orb.width = orb.height = 144;
    orb.setAttribute('aria-hidden', 'true');
    const orbits = moonOrbits(id, moons || 0);
    const orbitCanvas = document.createElement('canvas');
    orbitCanvas.className = 'atlas-orbit-layer';
    orbitCanvas.width = orbitCanvas.height = 224;
    orbitCanvas.setAttribute('aria-hidden', 'true');
    if (orbits.length) button.append(orbitCanvas);
    let surface;
    let lastPaint = -Infinity;
    const paint = (time, yaw = 0) => {
      if (button.hidden || time - lastPaint < 100) return;
      if (surface) drawMoon(orb, surface, { yaw: yaw * .7 + time * .00009, pitch: .08 });
      if (orbits.length) drawOrbitingMoons(orbitCanvas, orbits, time, 51, yaw);
      lastPaint = time;
    };
    const ready = loadOrbTexture(id).then(texture => {
      surface = texture;
      drawMoon(orb, surface, {});
      orb.classList.add('has-orb-texture');
    }).catch(() => {});
    if (orbits.length) drawOrbitingMoons(orbitCanvas, orbits, 0, 51);
    button.append(orb);
    if (id !== 'draenor-small-moon') {
      const label = document.createElement('span');
      label.className = 'titan-label';
      label.textContent = name;
      button.append(label);
    }
    const choose = (trigger = button) => detail.show({
      id, name, description, source, stop, rotatable: true, orbits: orbits.length, refresh: inspector.refresh,
      illustratedSurface: true,
      note: id === 'fanlindeskor' ? 'The atlas follows Velen’s account. The world’s position is illustrative.'
        : id === 'nathreza' ? 'The atlas depicts a surviving fragment.' : undefined,
      category: trait === 'Draenor moon' ? 'Draenor moon · Shadowmoon Valley sky' : distant.some(entry => entry[0] === id) ? trait : 'Symbolic world-soul impression',
      comparison: id === 'pale-lady' ? {
        copy: 'The Pale Lady survived Draenor’s shattering. The blue body in Outland’s sky could be that moon.',
        label: 'Select Outland’s blue body',
        select: canCompare() ? onCompare : undefined,
      } : undefined,
      render(_canvas, orbitalCanvas) {
        inspector.open(id, trait === 'Draenor moon' ? [.24, .54, .81] : [-.4, .42, .77]);
        if (!orbits.length) return;
        const start = performance.now();
        const draw = time => {
          const size = Math.max(1, Math.round(orbitalCanvas.clientWidth * Math.min(2, devicePixelRatio)));
          if (orbitalCanvas.width !== size) orbitalCanvas.width = orbitalCanvas.height = size;
          drawOrbitingMoons(orbitalCanvas, orbits, motion.matches ? 0 : time - start, size * .254);
          if (!motion.matches) orbitFrame = requestAnimationFrame(draw);
        };
        draw(start);
      },
    }, trigger);
    button.addEventListener('click', () => choose());
    element.append(button);
    return { id, name, trait, button, paint, choose, ready };
  });
  return { bodies, choose: id => bodies.find(body => body.id === id)?.choose() };
}
