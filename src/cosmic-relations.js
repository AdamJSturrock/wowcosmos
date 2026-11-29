import { elementalPlaneCharts } from './elemental-planes.js';
// Relationships from the cosmology plate in Warcraft Chronicle, Volume I.
const forces = [
  ['Light', 'Holy', 'Naaru', '#f1d186',
    'Holy magic draws on the Light. The naaru are beings of Light associated with the Army of the Light.', ['the-vindicaar']],
  ['Life', 'Nature', 'Wild Gods · Emerald Dream', '#8ed9a1',
    'Nature magic draws on Life. The Emerald Dream is tied to Azeroth, while the Evergrowth belongs to Draenor.', ['emerald-dream', 'draenor']],
  ['Disorder', 'Fel', 'Burning Legion', '#aad16d',
    'Fel magic is associated with the Burning Legion and the Twisting Nether.', ['argus', 'mardum', 'outland', 'invasion-aurinor', 'invasion-bonich', 'invasion-cengar', 'invasion-naigtal', 'invasion-sangua', 'invasion-val']],
  ['Order', 'Arcane', 'Titans', '#91bafa',
    'The Titans drew on arcane magic in their work shaping worlds. Their keepers built facilities across Azeroth.', ['uldum']],
  ['Death', 'Necromantic', 'Undead · Shadowlands', '#a1bed0',
    'Necromancy reaches into Death. The Shadowlands contain many realms of the afterlife.', ['shadowlands']],
  ['Shadow', 'Void', 'Old Gods · Void Lords', '#c4a4ea',
    'Shadow magic draws on the Void. Old Gods and Void Lords are among its agents.', ['predacea', 'telogrus-rift']],
];

const chartsFor = element => elementalPlaneCharts.filter(chart => chart.element === element).map(chart => chart.id);

const elements = [
  ['Fire', 'The Firelands are the domain of elemental fire. Mount Hyjal is the site of the crisis that led to its gates.', [...chartsFor('Fire'), 'mount-hyjal']],
  ['Air', 'Skywall is the domain of elemental air. Zephras Isle lies here in Forever.', [...chartsFor('Air'), 'skywall']],
  ['Earth', 'Deepholm is the domain of elemental earth. The Maelstrom Rift leads into it.', ['deepholm']],
  ['Water', 'The Abyssal Maw is the domain of elemental water. Vashj’ir lies beneath Azeroth’s sea and is linked to it.', [...chartsFor('Water'), 'vashjir']],
  ['Spirit', 'Spirit is the fifth element. Draenor’s abundance of Spirit fed its Evergrowth.', ['draenor']],
  ['Decay', 'Decay is shown opposite Spirit in the Chronicle chart.', []],
];

const routes = {
  ...Object.fromEntries(elementalPlaneCharts.map(chart => [chart.id, chart.name])),
  azeroth: 'Azeroth',
  outland: 'Outland',
  draenor: 'Alternate Draenor',
  argus: 'Argus',
  mardum: 'Mardum',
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
  ['reality', { name: 'Reality', description: 'The Great Dark Beyond is the physical universe. Azeroth and Draenor are among its worlds.',
    destinations: ['azeroth', 'draenor', 'argus'] }],
  ...forces.map(([name, , , , description, destinations]) => [nodeId(name), { name, description, destinations }]),
  ...elements.map(([name, description, destinations]) => [nodeId(name), { name, description, destinations }]),
]);

const routeButton = id => `<button type="button" data-destination="${id}">${routes[id]}</button>`;

export function addCosmicRelations(element, selectWorld) {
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
      <form method="dialog"><button autofocus aria-label="Return to worlds">×</button></form></header>
    <section class="cosmology-wheel" aria-label="Forces and their associations">
      ${forces.map(([force, magic, denizens, color]) => `<button type="button" class="cosmology-force"
        data-force="${nodeId(force)}" data-topic="${nodeId(force)}" style="--force-color:${color}" aria-pressed="false">
        <strong>${force}</strong><span>${magic}</span><small>${denizens}</small>
      </button>`).join('')}
      <button type="button" class="cosmology-reality" data-topic="reality" aria-pressed="true">
        <strong>Reality</strong><span>The Great Dark Beyond</span>
      </button>
    </section>
    <section class="cosmology-elements"><h3>Elements</h3>
      <div>${elements.map(([name]) => `<button type="button" data-topic="${nodeId(name)}" aria-pressed="false">${name}</button>`).join('')}</div>
    </section>
    <section class="cosmology-detail" aria-live="polite">
      <h3></h3><p></p><div class="cosmology-topic-routes"></div>
    </section>
    <footer><a href="https://images.darkhorse.com/darkhorse/newsletter/2016blasts/WoWChronicleSample.pdf" target="_blank" rel="noopener">Chronicle Volume I · Cosmology plate ↗</a></footer>`;

  const detail = dialog.querySelector('.cosmology-detail');
  let available = new Set();
  let current = 'reality';
  function showTopic(id) {
    current = id;
    const { name, description, destinations } = topics.get(current);
    for (const button of dialog.querySelectorAll('[data-topic]')) {
      button.setAttribute('aria-pressed', button.dataset.topic === current);
    }
    detail.querySelector('h3').textContent = name;
    detail.querySelector('p').textContent = description;
    detail.querySelector('.cosmology-topic-routes').innerHTML = destinations.filter(id => available.has(id)).map(routeButton).join('');
  }

  launcher.addEventListener('click', () => { showTopic(current); dialog.showModal(); });
  dialog.addEventListener('click', event => {
    const topic = event.target.closest('[data-topic]');
    if (topic) showTopic(topic.dataset.topic);
    const route = event.target.closest('[data-destination]');
    if (route) {
      dialog.close();
      selectWorld(route.dataset.destination);
    }
  });
  window.addEventListener('hashchange', () => { if (dialog.open) dialog.close(); });
  element.append(launcher, dialog);
  return destinations => {
    available = destinations;
    if (dialog.open) showTopic(current);
  };
}
