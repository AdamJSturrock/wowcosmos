import { bookPath } from './library-paths.js';
import { elementalPlaneCharts } from './elemental-planes.js';
import { firelandsZones } from './firelands-atlas.js';
// Relationships from the cosmology plate in Warcraft Chronicle, Volume I.
const forces = [
  ['Light', 'Holy', 'Naaru', '#f1d186',
    'Holy magic draws on the Light. The naaru are beings of Light associated with the Army of the Light.', ['the-vindicaar']],
  ['Life', 'Nature', 'Wild Gods · Emerald Dream', '#8ed9a1',
    'Nature magic draws on Life. The Emerald Dream is tied to Azeroth, while the Evergrowth belongs to Draenor.', ['emerald-dream', 'draenor']],
  ['Disorder', 'Fel', 'Burning Legion', '#aad16d',
    'Fel magic is associated with the Burning Legion and the Twisting Nether. Argus held Legion portals to other worlds.', ['argus', 'mardum', 'outland', 'niskara', 'dreadscar-rift', 'invasion-aurinor', 'invasion-bonich', 'invasion-cengar', 'invasion-naigtal', 'invasion-sangua', 'invasion-val']],
  ['Order', 'Arcane', 'Titans', '#91bafa',
    'The Titans drew on arcane magic in their work shaping worlds. Their keepers built facilities across Azeroth.', ['uldum', 'elunaria', 'elarian-sanctuary']],
  ['Death', 'Necromantic', 'Undead · Shadowlands', '#a1bed0',
    'Necromancy reaches into Death. The Shadowlands contain many realms of the afterlife.', ['shadowlands']],
  ['Shadow', 'Void', 'Old Gods · Void Lords', '#c4a4ea',
    'Shadow magic draws on the Void. Old Gods and Void Lords are among its agents.', ['karesh', 'predacea', 'telogrus-rift', 'val', 'naigtal']],
];

const chartsFor = element => elementalPlaneCharts.filter(chart => chart.element === element).map(chart => chart.id);

const elements = [
  ['Fire', 'The Firelands are the domain of elemental fire. Mount Hyjal is the site of the crisis that led to its gates.', ['firelands', 'molten-front', 'firelands-raid', 'anvil-of-conflagration', 'sulfuron-keep', 'mount-hyjal']],
  ['Air', 'Skywall is the domain of elemental air. Zephras Isle lies here in Forever.', [...chartsFor('Air'), 'skywall']],
  ['Earth', 'Deepholm is the domain of elemental earth. The Maelstrom Rift leads into it.', ['deepholm']],
  ['Water', 'The Abyssal Maw is the domain of elemental water. Vashj’ir lies beneath Azeroth’s sea and is linked to it.', [...chartsFor('Water'), 'vashjir']],
  ['Spirit', 'Shamans use Spirit to commune with the elements. Draenor’s abundance of Spirit fed the Evergrowth.', ['draenor', 'nagrand-draenor']],
  ['Decay', 'The Brackenhide gnolls wield Decay in the Azure Span. Its rot spreads from Brackenhide Hollow.', ['brackenhide-hollow', 'the-azure-span']],
];

const elementMedallions = {
  fire: ['Firelands', new URL('./elemental-firelands.webp', import.meta.url).href],
  air: ['Skywall', new URL('./elemental-vortex-pinnacle.webp', import.meta.url).href],
  earth: ['Deepholm', new URL('./deepholm-chart.webp', import.meta.url).href],
  water: ['Abyssal Maw', new URL('./elemental-throne-of-the-tides.webp', import.meta.url).href],
  spirit: ['Evergrowth', ''],
  decay: ['Brackenhide', new URL('./brackenhide-hollow.webp', import.meta.url).href],
};

const routes = {
  ...Object.fromEntries(elementalPlaneCharts.map(chart => [chart.id, chart.name])),
  ...Object.fromEntries(firelandsZones.map(zone => [zone.id, zone.id === 'firelands-raid' ? 'Firelands Raid' : zone.name])),
  azeroth: 'Azeroth',
  outland: 'Outland',
  draenor: 'Alternate Draenor',
  argus: 'Argus',
  karesh: 'K’aresh',
  'nagrand-draenor': 'Nagrand · Draenor',
  'brackenhide-hollow': 'Brackenhide Hollow',
  'the-azure-span': 'The Azure Span',
  val: 'Val · Midnight',
  naigtal: 'Naigtal · Midnight',
  mardum: 'Mardum',
  niskara: 'Niskara',
  'dreadscar-rift': 'Dreadscar Rift',
  elunaria: 'Elunaria',
  'elarian-sanctuary': 'Elarian Sanctuary',
  predacea: 'Voidstorm · Predacea',
  'telogrus-rift': 'Telogrus Rift',
  'emerald-dream': 'Emerald Dream',
  shadowlands: 'Shadowlands',
  skywall: 'Zephras Isle · Skywall',
  'the-vindicaar': 'The Vindicaar',
  'mount-hyjal': 'Mount Hyjal',
  uldum: 'Uldum',
  deepholm: 'Deepholm',
  vashjir: 'Vashj’ir',
  'invasion-aurinor': 'Aurinor',
  'invasion-bonich': 'Bonich',
  'invasion-cengar': 'Cen’gar',
  'invasion-naigtal': 'Naigtal',
  'invasion-sangua': 'Sangua',
  'invasion-val': 'Val',
};

export const cosmicMapIds = Object.keys(routes);
const nodeId = name => name.toLowerCase();
const topics = new Map([
  ['reality', { name: 'Reality', description: 'Drag the Worlds view to orbit through the physical universe. World positions are schematic.',
    destinations: ['azeroth', 'draenor', 'argus', 'karesh'] }],
  ...forces.map(([name, , , , description, destinations]) => [nodeId(name), { name, description, destinations }]),
  ...elements.map(([name, description, destinations]) => [nodeId(name), { name, description, destinations }]),
]);

const routeButton = id => `<button type="button" data-destination="${id}">${routes[id]}</button>`;

export function addCosmicRelations(element, selectWorld, openSkyRecord) {
  const launcher = document.createElement('button');
  launcher.className = 'worlds-cosmology-launch';
  launcher.type = 'button';
  launcher.textContent = 'Cosmic forces';
  launcher.setAttribute('aria-haspopup', 'dialog');

  const dialog = document.createElement('dialog');
  dialog.className = 'worlds-cosmology';
  dialog.setAttribute('aria-labelledby', 'cosmology-title');
  dialog.innerHTML = `
    <header><div><h2 id="cosmology-title">Cosmic forces</h2>
      <p>Select a force or element to explore its connections.</p></div>
      <form method="dialog"><button autofocus aria-label="Close Cosmic Forces">×</button></form></header>
    <section class="cosmology-wheel" aria-label="Forces and their associations">
      ${forces.map(([force, magic, denizens, color]) => `<button type="button" class="cosmology-force"
        data-force="${nodeId(force)}" data-topic="${nodeId(force)}" style="--force-color:${color}" aria-pressed="false">
        <strong>${force}</strong><span>${magic}</span><small>${denizens}</small>
      </button>`).join('')}
      <button type="button" class="cosmology-reality" data-topic="reality" aria-pressed="true">
        <span class="cosmology-star" aria-hidden="true">✦</span>
        <strong>Reality</strong><span>The Great Dark Beyond</span>
      </button>
      ${elements.map(([name]) => {
        const id = nodeId(name);
        const [place, image] = elementMedallions[id];
        return `<button type="button" class="cosmology-element" data-topic="${id}" aria-pressed="false">
          <span class="cosmology-medallion" aria-hidden="true">${image ? `<img src="${image}" alt="">` : ''}</span>
          <strong>${name}</strong><small>${place}</small></button>`;
      }).join('')}
    </section>
    <section class="cosmology-detail" aria-live="polite">
      <h3></h3><p></p><div class="cosmology-topic-routes"></div>
    </section>
    <footer><a href="${bookPath('chronicle-volume-1')}">Chronicle Volume I ›</a>
      <a href="https://images.darkhorse.com/darkhorse/newsletter/2016blasts/WoWChronicleSample.pdf" target="_blank" rel="noopener">Cosmology plate ↗</a></footer>`;

  const detail = dialog.querySelector('.cosmology-detail');
  const skyLink = document.createElement('button');
  skyLink.type = 'button';
  skyLink.textContent = 'Turalyon’s Hammer';
  skyLink.addEventListener('click', () => {
    dialog.close();
    openSkyRecord('turalyons-hammer');
  });
  let available = new Set();
  let current = 'reality';
  function showTopic(id) {
    current = id;
    const { name, description, destinations } = topics.get(current);
    for (const button of dialog.querySelectorAll('[data-topic]')) {
      button.setAttribute('aria-pressed', button.dataset.topic === current);
    }
    detail.querySelector('h3').textContent = name;
    detail.querySelector('p').textContent = current === 'light'
      ? `${description} Khadgar named Turalyon’s Hammer for a paladin of the Light. Shadowmoon seers read their own omens in Draenor’s sky.`
      : description;
    const topicRoutes = detail.querySelector('.cosmology-topic-routes');
    topicRoutes.innerHTML = destinations.filter(id => available.has(id)).map(routeButton).join('');
    if (current === 'light') topicRoutes.append(skyLink);
  }

  function open(topic = current) {
    showTopic(topic);
    if (!dialog.open) dialog.showModal();
  }
  launcher.addEventListener('click', () => open());
  dialog.addEventListener('click', event => {
    const topic = event.target.closest('[data-topic]');
    if (topic) showTopic(topic.dataset.topic);
    const route = event.target.closest('[data-destination]');
    if (route) {
      dialog.close();
      selectWorld(route.dataset.destination);
    }
  });
  window.addEventListener('popstate', () => { if (dialog.open) dialog.close(); });
  element.append(launcher);
  document.body.append(dialog);
  return {
    open, launcher,
    refresh(destinations) {
      available = destinations;
      if (dialog.open) showTopic(current);
    },
  };
}
