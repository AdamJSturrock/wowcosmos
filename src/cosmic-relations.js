import { escape } from './cartography.js';
import { bookPath } from './library-paths.js';
import { elementalPlaneCharts } from './elemental-planes.js';
import { firelandsZones } from './firelands-atlas.js';
import { getLocale, tr } from './i18n.js';
import { isMurlocMode, murlocize } from './murloc-mode.js';

const cosmologyUi = {
  fr: {
    'Cosmic forces': 'Forces cosmiques',
    'Select a force or element to explore its connections.': 'Sélectionnez une force ou un élément pour explorer ses liens.',
    'Forces and their associations': 'Les forces et leurs associations',
    Reality: 'Réalité',
    'The Great Dark Beyond': 'La Grande Ténèbre de l’Au-delà',
    Light: 'Lumière',
    Holy: 'Sacré',
    Life: 'Vie',
    Nature: 'Nature',
    Disorder: 'Désordre',
    Fel: 'Gangrène',
    Order: 'Ordre',
    Arcane: 'Arcane',
    Death: 'Mort',
    Necromantic: 'Nécromancie',
    Shadow: 'Ombre',
    Void: 'Vide',
    Spirit: 'Esprit',
    Decay: 'Décomposition',
    'Chronicle Volume I': 'Chronique, Volume I',
    'Cosmology plate': 'Planche de cosmologie',
  },
  es: {
    'Cosmic forces': 'Fuerzas cósmicas',
    'Select a force or element to explore its connections.': 'Selecciona una fuerza o elemento para explorar sus conexiones.',
    'Forces and their associations': 'Las fuerzas y sus asociaciones',
    Reality: 'Realidad',
    'The Great Dark Beyond': 'La Gran Oscuridad del Más Allá',
    Light: 'Luz',
    Holy: 'Sagrado',
    Life: 'Vida',
    Nature: 'Naturaleza',
    Disorder: 'Desorden',
    Fel: 'Vil',
    Order: 'Orden',
    Arcane: 'Arcano',
    Death: 'Muerte',
    Necromantic: 'Nigromancia',
    Shadow: 'Sombra',
    Void: 'Vacío',
    Spirit: 'Espíritu',
    Decay: 'Putrefacción',
    'Chronicle Volume I': 'Crónicas, Volumen I',
    'Cosmology plate': 'Lámina de cosmología',
  },
  de: {
    'Cosmic forces': 'Kosmische Mächte',
    'Select a force or element to explore its connections.': 'Wähle eine Kraft oder ein Element, um die Verbindungen zu erkunden.',
    'Forces and their associations': 'Kräfte und ihre Verbindungen',
    Reality: 'Realität',
    'The Great Dark Beyond': 'Die Großen Dunklen Weiten',
    Light: 'Licht',
    Holy: 'Heilig',
    Life: 'Leben',
    Nature: 'Natur',
    Disorder: 'Unordnung',
    Fel: 'Teufelsmagie',
    Order: 'Ordnung',
    Arcane: 'Arkan',
    Death: 'Tod',
    Necromantic: 'Nekromantisch',
    Shadow: 'Schatten',
    Void: 'Leere',
    Spirit: 'Geist',
    Decay: 'Verfall',
    'Chronicle Volume I': 'Chroniken, Band 1',
    'Cosmology plate': 'Kosmologie-Tafel',
  },
  it: {
    'Cosmic forces': 'Forze cosmiche',
    'Select a force or element to explore its connections.': 'Seleziona una forza o un elemento per esplorarne le connessioni.',
    'Forces and their associations': 'Le forze e le loro associazioni',
    Reality: 'Realtà',
    'The Great Dark Beyond': 'La Grande Oscurità',
    Light: 'Luce',
    Holy: 'Sacro',
    Life: 'Vita',
    Nature: 'Natura',
    Disorder: 'Disordine',
    Fel: 'Vile',
    Order: 'Ordine',
    Arcane: 'Arcano',
    Death: 'Morte',
    Necromantic: 'Negromanzia',
    Shadow: 'Ombra',
    Void: 'Vuoto',
    Spirit: 'Spirito',
    Decay: 'Decadimento',
    'Chronicle Volume I': 'Cronache, Volume I',
    'Cosmology plate': 'Tavola cosmologica',
  },
};

function label(text, locale = getLocale()) {
  if (!text) return text;
  let resolved = text;
  if (locale && locale !== 'en') {
    const direct = tr(text, locale);
    resolved = direct !== text ? direct : (cosmologyUi[locale]?.[text] || text);
  }
  return isMurlocMode() ? murlocize(resolved) : resolved;
}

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
  ['reality', {
    name: 'Reality',
    description: 'Drag the Worlds view to orbit through the physical universe. World positions are schematic.',
    destinations: ['azeroth', 'draenor', 'argus', 'karesh'],
  }],
  ...forces.map(([name, , , , description, destinations]) => [nodeId(name), { name, description, destinations }]),
  ...elements.map(([name, description, destinations]) => [nodeId(name), { name, description, destinations }]),
]);

const routeButton = (id, locale) => `<button type="button" data-destination="${escape(id)}">${escape(label(routes[id], locale))}</button>`;

export function mountCosmicForces(container, { selectWorld, openSkyRecord, onClose } = {}) {
  let available = new Set(cosmicMapIds);
  let current = 'reality';
  let renderedLocale = null;

  function renderStructure() {
    const locale = getLocale();
    renderedLocale = locale;
    const L = text => label(text, locale);
    container.innerHTML = `<div class="location-lore-panel-inner location-lore-cosmic">
      <p class="location-lore-cosmic-intro">${escape(L('Select a force or element to explore its connections.'))}</p>
      <section class="cosmology-wheel" aria-label="${escape(L('Forces and their associations'))}">
        ${forces.map(([force, magic, denizens, color]) => `<button type="button" class="cosmology-force"
          data-force="${nodeId(force)}" data-topic="${nodeId(force)}" style="--force-color:${color}" aria-pressed="false">
          <strong>${escape(L(force))}</strong><span>${escape(L(magic))}</span><small>${escape(L(denizens))}</small>
        </button>`).join('')}
        <button type="button" class="cosmology-reality" data-topic="reality" aria-pressed="true">
          <span class="cosmology-star" aria-hidden="true">✦</span>
          <strong>${escape(L('Reality'))}</strong><span>${escape(L('The Great Dark Beyond'))}</span>
        </button>
        ${elements.map(([name]) => {
          const id = nodeId(name);
          const [place, image] = elementMedallions[id];
          return `<button type="button" class="cosmology-element" data-topic="${id}" aria-pressed="false">
            <span class="cosmology-medallion" aria-hidden="true">${image ? `<img src="${escape(image)}" alt="">` : ''}</span>
            <strong>${escape(L(name))}</strong><small>${escape(L(place))}</small></button>`;
        }).join('')}
      </section>
      <section class="cosmology-detail" aria-live="polite">
        <h3>${escape(L('Reality'))}</h3>
        <p></p>
        <div class="cosmology-topic-routes"></div>
      </section>
      <footer class="location-lore-cosmic-footer">
        <a href="${escape(bookPath('chronicle-volume-1', locale))}">${escape(L('Chronicle Volume I'))} ›</a>
        <a href="https://images.darkhorse.com/darkhorse/newsletter/2016blasts/WoWChronicleSample.pdf" target="_blank" rel="noopener noreferrer">${escape(L('Cosmology plate'))} ↗</a>
      </footer>
    </div>`;
  }

  function showTopic(id = current) {
    if (!topics.has(id)) id = 'reality';
    current = id;
    const activeLoc = getLocale();
    if (renderedLocale !== activeLoc || !container.querySelector('.cosmology-detail')) {
      renderStructure();
    }
    const detail = container.querySelector('.cosmology-detail');
    if (!detail) return;
    const { name, description, destinations } = topics.get(current);
    for (const button of container.querySelectorAll('[data-topic]')) {
      button.setAttribute('aria-pressed', String(button.dataset.topic === current));
    }
    detail.querySelector('h3').textContent = label(name, activeLoc);
    detail.querySelector('p').textContent = current === 'light'
      ? `${label(description, activeLoc)} ${label('Khadgar named Turalyon’s Hammer for a paladin of the Light. Shadowmoon seers read their own omens in Draenor’s sky.', activeLoc)}`
      : label(description, activeLoc);
    const topicRoutes = detail.querySelector('.cosmology-topic-routes');
    topicRoutes.innerHTML = destinations
      .filter(destId => available.has(destId))
      .map(destId => routeButton(destId, activeLoc))
      .join('');
    if (current === 'light' && openSkyRecord) {
      const skyLink = document.createElement('button');
      skyLink.type = 'button';
      skyLink.dataset.skyRecord = 'turalyons-hammer';
      skyLink.textContent = label('Turalyon’s Hammer', activeLoc);
      topicRoutes.append(skyLink);
    }
  }

  container.addEventListener('click', event => {
    const topic = event.target.closest('[data-topic]');
    if (topic) {
      showTopic(topic.dataset.topic);
      return;
    }
    const sky = event.target.closest('[data-sky-record]');
    if (sky) {
      onClose?.();
      openSkyRecord?.(sky.dataset.skyRecord);
      return;
    }
    const route = event.target.closest('[data-destination]');
    if (route) {
      onClose?.();
      selectWorld?.(route.dataset.destination);
    }
  });

  renderStructure();
  showTopic(current);

  return {
    showTopic,
    refresh(destinations) {
      if (destinations) available = new Set(destinations);
      showTopic(current);
    },
    localize() {
      renderStructure();
      showTopic(current);
    },
  };
}
