import { createMoonInspector, drawMoon } from './moon-surface.js';
import { loadOrbTexture } from './orb-textures.js';
// Positions group the Pantheon by story. They are illustrative sky coordinates.
const chronicle = ['World of Warcraft Chronicle, Volume I', 'https://images.darkhorse.com/darkhorse/newsletter/2016blasts/WoWChronicleSample.pdf'];
const antorus = ['Blizzard’s Antorus raid preview', 'https://news.blizzard.com/en-gb/article/21245598/antorus-the-burning-throne-now-live-updated-1-2'];
const lore = ['Blizzard’s Titan lore', 'https://news.blizzard.com/en-us/article/23973116/the-lore-of-the-titans'];
const titans = [
  ['amanthul', 'Aman’Thul', 'Time', 'Aman’Thul leads the Pantheon. Concentric golden bands evoke the flow of time under his watch.', lore],
  ['eonar', 'Eonar', 'Life', 'The Lifebinder sheltered on Elunaria after Sargeras struck down her physical form. Green tendrils evoke the life she protects.', antorus],
  ['norgannon', 'Norgannon', 'Arcane magic', 'Norgannon is the Pantheon’s keeper of arcane knowledge. The intersecting violet lines evoke an arcane inscription.', lore],
  ['khazgoroth', 'Khaz’goroth', 'The forge', 'Khaz’goroth is the Pantheon’s smith. Seams of molten ore trace the heat of his forge across this impression.', lore],
  ['golganneth', 'Golganneth', 'Storms', 'The call of Golganneth’s horn summons a storm. Pale bands sweep across a deep blue surface like squalls at sea.', lore],
  ['aggramar', 'Aggramar', 'The Avenger', 'Aggramar once served as the Pantheon’s Avenger. A bright blade cuts across this ember-red impression in tribute to his sword, Taeshalach.', antorus],
  ['sargeras', 'Sargeras', 'The Burning Legion', 'Once the Pantheon’s champion, Sargeras turned against his kin and led the Burning Legion. Fel fire marks his place beside the Legion’s stronghold on Argus.', antorus],
];

const distant = [
  ['fanlindeskor', 'Fanlin’Deskor', 'Destroyed world', 'Velen showed Anduin a blue-stone world beneath amber skies and four unnamed moons. The Burning Legion ravaged its surface. The atlas depicts Velen’s description. Its position is illustrative.',
    ['Velen: Prophet’s Lesson', 'https://worldofwarcraft.blizzard.com/en-gb/media/short-story/velen-prophets-lesson'], 4],
  ['nathreza', 'Nathreza', 'Twisting Nether', 'Illidan shattered the dreadlords’ obsidian homeworld after raiding the Legion’s archive. A tiny green sun and dozens of glowing moonlets orbited its ruins. The atlas illustrates a surviving fragment.',
    ['Illidan', 'https://www.penguinrandomhouse.com/books/251956/world-of-warcraft-illidan-by-william-king/'], 26],
  ['pale-lady', 'Pale Lady', 'Draenor moon', 'The larger moon seen from Shadowmoon Valley in alternate Draenor. Its cold blue glow lights much of the valley.',
    ['Blizzard’s Shadowmoon Valley preview', 'https://worldofwarcraft.blizzard.com/en-us/news/14061289']],
  ['draenor-small-moon', 'Unnamed moon', 'Draenor moon', 'A smaller, darker moon is visible alongside the Pale Lady in Shadowmoon Valley. Its name is unknown.',
    ['Shadowmoon Valley sky', 'https://www.youtube.com/watch?v=HK7gTTOXdH8']],
];

export const pantheon = titans.slice(0, -1).map(([id]) => id);

export function titanLayout(compact) {
  const [x, y, width, height] = compact ? [.176, .668, .136, .172] : [.210, .622, .158, .208];
  const layout = Object.fromEntries(pantheon.map((id, index) => {
    const angle = -1.12 + index * .545;
    return [id, [x - Math.cos(angle) * width, y + Math.sin(angle) * height, compact ? .050 : .052]];
  }));
  layout.sargeras = compact ? [.795, .092, .057] : [.807, .123, .057];
  Object.assign(layout, compact ? {
    'fanlindeskor': [.077,.128,.062], nathreza: [.949,.253,.059],
    'pale-lady': [.260,.158,.033], 'draenor-small-moon': [.307,.110,.022],
  } : {
    'fanlindeskor': [.065,.137,.064], nathreza: [.944,.233,.073],
    'pale-lady': [.222,.092,.039], 'draenor-small-moon': [.262,.066,.023],
  });
  return layout;
}

export function addTitanAtlas(element) {
  const dialog = document.createElement('dialog');
  dialog.className = 'titan-lore';
  dialog.setAttribute('aria-labelledby', 'titan-lore-name');
  dialog.innerHTML = `<form method="dialog"><button aria-label="Close Titan lore" autofocus>×</button></form>
    <canvas class="titan-portrait" tabindex="0"></canvas>
    <small class="titan-category"></small><h2 id="titan-lore-name"></h2><p></p>
    <small class="titan-surface-note">Illustrative surface · Drag to rotate · Scroll to zoom</small>
    <footer><a></a><a></a></footer>`;
  element.append(dialog);
  const canvas = dialog.querySelector('canvas');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const inspector = createMoonInspector(canvas, motion, { maxSize: 420, loadSurface: loadOrbTexture });
  dialog.addEventListener('close', inspector.close);
  const close = () => { if (dialog.open) dialog.close(); };
  window.addEventListener('hashchange', close);
  const bodies = [...titans, ...distant].map(([id, name, trait, description, source, moons]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.titan = id;
    button.className = 'worlds-body titan-body';
    if (!moons && distant.some(entry => entry[0] === id)) button.classList.add('draenor-moon');
    button.setAttribute('aria-label', name + ' · ' + trait);
    button.setAttribute('aria-haspopup', 'dialog');
    button.title = name + ' · ' + trait;
    const orb = document.createElement('canvas');
    orb.className = 'titan-orb';
    orb.width = orb.height = 144;
    orb.setAttribute('aria-hidden', 'true');
    let surface;
    let lastPaint = -Infinity;
    const paint = (time, yaw = 0) => {
      if (!surface || button.hidden || time - lastPaint < 100) return;
      drawMoon(orb, surface, { yaw: yaw * .7 + time * .00009, pitch: .08 });
      lastPaint = time;
    };
    const ready = loadOrbTexture(id).then(texture => {
      surface = texture;
      drawMoon(orb, surface, {});
      orb.classList.add('has-orb-texture');
    }).catch(() => {});
    if (moons) {
      const orbit = document.createElement('span');
      orbit.className = 'archived-world-moons';
      orbit.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < moons; i++) {
        const moon = document.createElement('i');
        const a = (i / moons) * Math.PI * 2 + .2;
        const radius = 46 + (i % 4) * 3;
        moon.style.left = `${50 + Math.cos(a) * radius}%`;
        moon.style.top = `${50 + Math.sin(a) * radius * .43 - Math.cos(a) * 14}%`;
        orbit.append(moon);
      }
      button.append(orbit);
    }
    const label = document.createElement('span');
    label.className = 'titan-label';
    label.textContent = name;
    button.append(orb, label);
    button.addEventListener('click', () => {
      dialog.dataset.titan = id;
      dialog.querySelector('.titan-category').textContent = distant.some(entry => entry[0] === id) ? trait : 'Symbolic world-soul impression';
      canvas.setAttribute('aria-label', 'Rotate the globe of ' + name);
      dialog.querySelector('h2').textContent = name;
      dialog.querySelector('p').textContent = description;
      dialog.querySelector('.titan-surface-note').textContent = trait === 'Draenor moon'
        ? 'Shadowmoon Valley sky reference · Drag to rotate · Scroll to zoom'
        : 'Illustrative surface · Drag to rotate · Scroll to zoom';
      dialog.querySelectorAll('a').forEach((link, index) => {
        link.hidden = index === 0 && distant.some(entry => entry[0] === id);
        const [title, url] = [chronicle, source][index];
        link.textContent = title;
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      });
      dialog.showModal();
      inspector.open(id, [-.4, .42, .77]);
    });
    element.append(button);
    return { id, button, paint, ready };
  });
  return { bodies, close };
}
