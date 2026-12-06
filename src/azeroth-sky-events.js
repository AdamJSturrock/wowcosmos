import { escape } from './cartography.js';
import { getLocale, tr } from './i18n.js';
import { drawMoon, loadMoonSurface } from './moon-surface.js';
import { isMurlocMode, murlocize } from './murloc-mode.js';
import { renderYseraConstellation } from './ysera-constellation.js';

const skyUi = {
  fr: {
    'Azeroth’s sky': 'Ciel d’Azeroth',
    'Sky events': 'Événements célestes',
    'The Embrace': 'L’Étreinte',
    'Ysera’s constellation': 'Constellation d’Ysera',
    'The red moon': 'La lune rouge',
    'Bring the moons together': 'Rapprocher les lunes',
    'Moon conjunction preview': 'Aperçu de la conjonction lunaire',
    'Read about “The Embrace”': 'Lire sur « L’Étreinte »',
    'The conjunction and its story': 'La conjonction et son récit',
    'The Fate of Val’sharah cinematic': 'Cinématique du destin de Val’sharah',
    'The White Lady and the red moon': 'La Dame blanche et la lune rouge',
  },
  es: {
    'Azeroth’s sky': 'Cielo de Azeroth',
    'Sky events': 'Eventos del cielo',
    'The Embrace': 'El Abrazo',
    'Ysera’s constellation': 'Constelación de Ysera',
    'The red moon': 'La luna roja',
    'Bring the moons together': 'Acercar las lunas',
    'Moon conjunction preview': 'Vista previa de la conjunción lunar',
    'Read about “The Embrace”': 'Leer sobre «El Abrazo»',
    'The conjunction and its story': 'La conjunción y su historia',
    'The Fate of Val’sharah cinematic': 'Cinemática El destino de Val’sharah',
    'The White Lady and the red moon': 'La Dama Blanca y la luna roja',
  },
  de: {
    'Azeroth’s sky': 'Himmel von Azeroth',
    'Sky events': 'Himmelsereignisse',
    'The Embrace': 'Die Umarmung',
    'Ysera’s constellation': 'Yseras Sternbild',
    'The red moon': 'Der rote Mond',
    'Bring the moons together': 'Monde zusammenführen',
    'Moon conjunction preview': 'Vorschau der Mondkonjunktion',
    'Read about “The Embrace”': 'Über „Die Umarmung“ lesen',
    'The conjunction and its story': 'Die Konjunktion und ihre Geschichte',
    'The Fate of Val’sharah cinematic': 'Zwischensequenz Das Schicksal von Val’sharah',
    'The White Lady and the red moon': 'Die Weiße Dame und der rote Mond',
  },
  it: {
    'Azeroth’s sky': 'Cielo di Azeroth',
    'Sky events': 'Eventi celesti',
    'The Embrace': 'L’Abbraccio',
    'Ysera’s constellation': 'Costellazione di Ysera',
    'The red moon': 'La luna rossa',
    'Bring the moons together': 'Avvicina le lune',
    'Moon conjunction preview': 'Anteprima della congiunzione lunare',
    'Read about “The Embrace”': 'Leggi su «L’Abbraccio»',
    'The conjunction and its story': 'La congiunzione e la sua storia',
    'The Fate of Val’sharah cinematic': 'Filmato Il destino di Val’sharah',
    'The White Lady and the red moon': 'La Dama Bianca e la luna rossa',
  },
};

function label(text, locale = getLocale()) {
  if (!text) return text;
  let resolved = text;
  if (locale && locale !== 'en') {
    const direct = tr(text, locale);
    resolved = direct !== text ? direct : (skyUi[locale]?.[text] || text);
  }
  return isMurlocMode() ? murlocize(resolved) : resolved;
}

export const azerothSkyEvents = [
  { id: 'embrace', name: 'The Embrace', text: 'A rare conjunction brings the White Lady and Blue Child together. In the tale “The Embrace”, their reunion lights the sky with joy.', source: 'https://warcraft.wiki.gg/wiki/Embrace', link: 'The conjunction and its story' },
  { id: 'ysera', name: 'Ysera’s constellation', text: 'In Val’sharah, the White Lady eclipses the sun as Ysera’s spirit rises into the sky. New stars trace the shape of a dragon.', source: 'https://warcraft.wiki.gg/wiki/End_of_the_Dream', link: 'The Fate of Val’sharah cinematic' },
  { id: 'red-moon', name: 'The red moon', text: 'The tale “The Embrace” describes the White Lady turning crimson in anger. A red moon also hangs over Bwonsamdi’s Necropolis in Nazmir, and Bwonsamdi summons one during the Battle of Dazar’alor.', source: 'https://warcraft.wiki.gg/wiki/Moon#Red_moon', link: 'The White Lady and the red moon' },
];

export function mountAzerothSky(container, { constellationImage } = {}) {
  let selected = 'embrace';
  let active = false;
  let request = 0;
  let constellationPainted = false;
  let renderedLocale = null;
  let sliderValue = 100;

  let stage;
  let white;
  let blue;
  let slider;
  let constellation;

  function setConjunction() {
    if (!stage || !slider) return;
    sliderValue = Number(slider.value);
    stage.style.setProperty('--embrace-separation', `${(100 - sliderValue) * .25}%`);
  }

  function renderStructure() {
    const locale = getLocale();
    renderedLocale = locale;
    const L = text => label(text, locale);
    container.innerHTML = `<div class="location-lore-panel-inner location-lore-sky" data-event="${escape(selected)}">
      <div class="sky-event-tabs" role="group" aria-label="${escape(L('Sky events'))}">
        ${azerothSkyEvents.map(event => `<button type="button" data-sky-event="${escape(event.id)}" aria-pressed="${event.id === selected ? 'true' : 'false'}">${escape(L(event.name))}</button>`).join('')}
      </div>
      <div class="sky-event-content">
        <div class="sky-event-art" aria-hidden="true">
          <canvas class="sky-event-white" width="600" height="600"></canvas>
          <canvas class="sky-event-blue" width="280" height="280"></canvas>
          <div class="sky-ysera-art"></div>
        </div>
        <div class="sky-event-details">
          <h3>${escape(L(azerothSkyEvents[0].name))}</h3>
          <p></p>
          <label class="sky-embrace-scrub">${escape(L('Bring the moons together'))} <input type="range" min="0" max="100" value="${sliderValue}" aria-label="${escape(L('Moon conjunction preview'))}"></label>
          <div class="sky-event-links">
            <a class="sky-event-source" target="_blank" rel="noopener noreferrer"></a>
            <a class="sky-event-lore" href="https://warcraft.wiki.gg/wiki/The_Embrace" target="_blank" rel="noopener noreferrer">${escape(L('Read about “The Embrace”'))} ↗</a>
          </div>
        </div>
      </div>
    </div>`;

    stage = container.querySelector('.location-lore-sky');
    white = stage.querySelector('.sky-event-white');
    blue = stage.querySelector('.sky-event-blue');
    slider = stage.querySelector('input');
    const art = stage.querySelector('.sky-ysera-art');
    constellation = null;
    constellationPainted = false;
    if (constellationImage) {
      const image = document.createElement('img');
      image.src = constellationImage;
      image.alt = '';
      art.append(image);
    } else {
      constellation = art.appendChild(document.createElement('canvas'));
    }
    slider.addEventListener('input', setConjunction);
    setConjunction();
  }

  async function select(id = selected) {
    const locale = getLocale();
    if (renderedLocale !== locale || !stage) renderStructure();
    const event = azerothSkyEvents.find(item => item.id === id) || azerothSkyEvents[0];
    selected = event.id;
    stage.dataset.event = selected;
    const L = text => label(text, locale);
    stage.querySelector('h3').textContent = L(event.name);
    stage.querySelector('.sky-event-details p').textContent = L(event.text);
    const source = stage.querySelector('.sky-event-source');
    source.href = event.source;
    source.textContent = `${L(event.link)} ↗`;
    for (const button of stage.querySelectorAll('[data-sky-event]')) {
      button.setAttribute('aria-pressed', String(button.dataset.skyEvent === selected));
    }
    if (!active) return;
    const current = ++request;
    if (selected === 'ysera') {
      if (constellation && !constellationPainted) {
        renderYseraConstellation(constellation);
        constellationPainted = true;
      }
      return;
    }
    const [lady, child] = await Promise.all([loadMoonSurface('white-lady'), loadMoonSurface('blue-child')]);
    if (!active || current !== request) return;
    drawMoon(white, lady, {}, [-.25, .2, .95]);
    drawMoon(blue, child, {}, [-.25, .2, .95]);
  }

  function activate(id = selected) {
    active = true;
    select(id);
  }

  function deactivate() {
    active = false;
    request++;
  }

  container.addEventListener('click', event => {
    const id = event.target.closest('[data-sky-event]')?.dataset.skyEvent;
    if (id) select(id);
  });

  container.addEventListener('keydown', event => {
    if (!event.target.matches('[data-sky-event]') || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = azerothSkyEvents.findIndex(item => item.id === selected);
    const next = event.key === 'Home' ? 0
      : event.key === 'End' ? azerothSkyEvents.length - 1
      : (index + (event.key === 'ArrowRight' ? 1 : -1) + azerothSkyEvents.length) % azerothSkyEvents.length;
    select(azerothSkyEvents[next].id);
    stage?.querySelector(`[data-sky-event="${azerothSkyEvents[next].id}"]`)?.focus();
  });

  renderStructure();
  select(selected);

  return {
    select,
    activate,
    deactivate,
    localize() {
      renderStructure();
      select(selected);
    },
    events: azerothSkyEvents,
  };
}
