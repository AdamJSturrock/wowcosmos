import { drawMoon, loadMoonSurface } from './moon-surface.js';
import { renderYseraConstellation } from './ysera-constellation.js';

const events = [
  { id: 'embrace', name: 'The Embrace', text: 'A rare conjunction brings the White Lady and Blue Child together. In the tale “The Embrace”, their reunion lights the sky with joy.', source: 'https://warcraft.wiki.gg/wiki/Embrace', link: 'The conjunction and its story' },
  { id: 'ysera', name: 'Ysera’s constellation', text: 'In Val’sharah, the White Lady eclipses the sun as Ysera’s spirit rises into the sky. New stars trace the shape of a dragon.', source: 'https://warcraft.wiki.gg/wiki/End_of_the_Dream', link: 'The Fate of Val’sharah cinematic' },
  { id: 'red-moon', name: 'The red moon', text: 'The tale “The Embrace” describes the White Lady turning crimson in anger. A red moon also hangs over Bwonsamdi’s Necropolis in Nazmir, and Bwonsamdi summons one during the Battle of Dazar’alor.', source: 'https://warcraft.wiki.gg/wiki/Moon#Red_moon', link: 'The White Lady and the red moon' },
];

// Source-only integration: import its stylesheet in worlds-scene.css, then call
// addAzerothSkyEvents(scene). Optional constellationImage is the supplied still.
export function addAzerothSkyEvents(element, { constellationImage } = {}) {
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'worlds-sky-events-launch';
  launcher.textContent = 'Azeroth’s sky';
  const stage = document.createElement('section');
  stage.className = 'azeroth-sky-events';
  stage.hidden = true;
  stage.setAttribute('aria-labelledby', 'sky-events-title');
  stage.innerHTML = `<header class="sky-events-header"><button type="button" data-sky-back>← Back to worlds</button><h2 id="sky-events-title">Azeroth’s sky</h2></header>
    <div class="sky-event-tabs" role="tablist" aria-label="Sky events">${events.map((event, index) => `<button type="button" role="tab" id="sky-tab-${event.id}" data-sky-event="${event.id}" aria-controls="sky-event-panel" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}">${event.name}</button>`).join('')}</div>
    <div class="sky-event-content" id="sky-event-panel" role="tabpanel" aria-labelledby="sky-tab-embrace">
      <div class="sky-event-art" aria-hidden="true">
        <canvas class="sky-event-white" width="600" height="600"></canvas>
        <canvas class="sky-event-blue" width="280" height="280"></canvas>
        <div class="sky-ysera-art"></div>
      </div>
      <div class="sky-event-details"><h3></h3><p></p>
        <label class="sky-embrace-scrub">Bring the moons together <input type="range" min="0" max="100" value="100" aria-label="Moon conjunction preview"></label>
        <a class="sky-event-source" target="_blank" rel="noopener"></a>
        <a class="sky-event-lore" href="https://warcraft.wiki.gg/wiki/The_Embrace" target="_blank" rel="noopener">Read about “The Embrace” ↗</a>
      </div>
    </div>`;
  const art = stage.querySelector('.sky-ysera-art');
  let constellation;
  if (constellationImage) {
    const image = document.createElement('img');
    image.src = constellationImage;
    image.alt = '';
    art.append(image);
  } else {
    constellation = art.appendChild(document.createElement('canvas'));
  }
  let constellationPainted = false;
  (element.querySelector('.worlds-tools') || element).append(launcher);
  element.append(stage);
  const white = stage.querySelector('.sky-event-white');
  const blue = stage.querySelector('.sky-event-blue');
  const slider = stage.querySelector('input');
  const priorInert = new Map();
  let selected = 'embrace';
  let opener;
  let request = 0;

  function setConjunction() {
    stage.style.setProperty('--embrace-separation', `${(100 - Number(slider.value)) * .25}%`);
  }
  slider.addEventListener('input', setConjunction);
  setConjunction();
  async function select(id) {
    const event = events.find(event => event.id === id) || events[0];
    selected = event.id;
    stage.dataset.event = selected;
    const current = ++request;
    stage.querySelector('h3').textContent = event.name;
    stage.querySelector('.sky-event-details p').textContent = event.text;
    const source = stage.querySelector('.sky-event-source');
    source.href = event.source;
    source.textContent = `${event.link} ↗`;
    stage.querySelector('[role="tabpanel"]').setAttribute('aria-labelledby', `sky-tab-${event.id}`);
    for (const button of stage.querySelectorAll('[role="tab"]')) {
      const active = button.dataset.skyEvent === selected;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    }
    if (selected === 'ysera') {
      if (constellation && !constellationPainted) {
        renderYseraConstellation(constellation);
        constellationPainted = true;
      }
      return;
    }
    const [lady, child] = await Promise.all([loadMoonSurface('white-lady'), loadMoonSurface('blue-child')]);
    if (stage.hidden || current !== request) return;
    drawMoon(white, lady, {}, [-.25,.2,.95]);
    drawMoon(blue, child, {}, [-.25,.2,.95]);
  }
  function close() {
    if (stage.hidden) return;
    stage.hidden = true;
    request++;
    element.classList.remove('has-sky-events');
    for (const [node, inert] of priorInert) node.inert = inert;
    priorInert.clear();
    element.dispatchEvent(new Event('moonfocuschange'));
    opener?.focus({ preventScroll: true });
  }
  function open(id = 'embrace') {
    if (stage.hidden) {
      opener = document.activeElement;
      stage.hidden = false;
      element.classList.add('has-sky-events');
      for (const node of element.children) {
        if (node === stage || node.classList.contains('worlds-background')) continue;
        priorInert.set(node, node.inert);
        node.inert = true;
      }
      element.dispatchEvent(new Event('moonfocuschange'));
    }
    select(id);
    stage.querySelector('[data-sky-back]').focus({ preventScroll: true });
  }
  launcher.addEventListener('click', () => open());
  stage.querySelector('[data-sky-back]').addEventListener('click', close);
  stage.addEventListener('click', event => {
    const id = event.target.closest('[data-sky-event]')?.dataset.skyEvent;
    if (id) select(id);
  });
  stage.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); close(); }
    if (!event.target.matches('[role="tab"]') || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const index = events.findIndex(event => event.id === selected);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? events.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + events.length) % events.length;
    select(events[next].id);
    stage.querySelector(`[data-sky-event="${events[next].id}"]`).focus();
  });
  const observer = new MutationObserver(() => { if (element.hidden) close(); });
  observer.observe(element, { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('hashchange', close);
  return { launcher, open, close, events };
}
