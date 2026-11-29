import { createMoonInspector } from './moon-surface.js';

// An inline destination within the cosmic scene, sharing its sky and bounds.
export function createMoonFocus(element, reducedMotion) {
  const stage = document.createElement('section');
  stage.className = 'worlds-moon-focus';
  stage.hidden = true;
  stage.setAttribute('aria-labelledby', 'moon-focus-title');
  stage.innerHTML = `
    <header class="moon-focus-header">
      <button type="button" class="moon-focus-back">← Back to worlds</button>
      <div><h2 id="moon-focus-title"></h2><p>A moon of Azeroth</p></div>
    </header>
    <div class="moon-focus-space">
      <canvas width="700" height="700" tabindex="0" aria-describedby="moon-focus-guide"></canvas>
    </div>
    <footer class="moon-focus-footer">
      <p class="moon-focus-description"></p>
      <p id="moon-focus-guide">Drag to rotate · Shift-drag to pan · Scroll to zoom</p>
      <div class="moon-focus-controls" role="group" aria-label="Moon view controls">
        <button type="button" data-action="out" aria-label="Zoom out">−</button>
        <button type="button" data-action="in" aria-label="Zoom in">+</button>
        <button type="button" data-action="left" aria-label="Pan left">←</button>
        <button type="button" data-action="right" aria-label="Pan right">→</button>
        <button type="button" data-action="up" aria-label="Pan up">↑</button>
        <button type="button" data-action="down" aria-label="Pan down">↓</button>
        <button type="button" data-action="reset">Reset view</button>
      </div>
    </footer>`;
  element.append(stage);
  const canvas = stage.querySelector('canvas');
  const orbit = createMoonInspector(canvas, reducedMotion, { maxSize: 1200, autoRotate: false });
  let opener;
  let previousHash;
  let focusedId;
  let animation;
  const inertSiblings = new Map();

  function close({ restoreHash = true } = {}) {
    if (stage.hidden) return;
    animation?.cancel();
    orbit.close();
    stage.hidden = true;
    element.classList.remove('has-moon-focus');
    element.dispatchEvent(new Event('moonfocuschange'));
    for (const [node, inert] of inertSiblings) node.inert = inert;
    inertSiblings.clear();
    if (restoreHash && location.hash === `${previousHash}/moon/${focusedId}`) {
      if (history.state?.atlasMoonFrom === previousHash) history.back();
      else history.replaceState(history.state, '', previousHash || `${location.pathname}${location.search}`);
    }
    opener?.focus({ preventScroll: true });
    focusedId = undefined;
  }
  stage.querySelector('.moon-focus-back').addEventListener('click', () => close());
  stage.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); close(); }
  });
  stage.querySelector('.moon-focus-controls').addEventListener('click', event => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'in') orbit.zoom(1.15);
    if (action === 'out') orbit.zoom(1 / 1.15);
    if (action === 'reset') orbit.reset();
    if (action === 'left') orbit.pan(-.08, 0);
    if (action === 'right') orbit.pan(.08, 0);
    if (action === 'up') orbit.pan(0, -.08);
    if (action === 'down') orbit.pan(0, .08);
  });
  window.addEventListener('hashchange', () => {
    if (!stage.hidden && location.hash !== `${previousHash}/moon/${focusedId}`) close({ restoreHash: false });
  });
  const observer = new MutationObserver(() => { if (element.hidden) close(); });
  observer.observe(element, { attributes: true, attributeFilter: ['hidden'] });

  function open(moon, light, source, updateUrl = true) {
    if (!stage.hidden) close({ restoreHash: false });
    opener = source || document.activeElement;
    previousHash = location.hash.replace(/\/moon\/(white-lady|blue-child)$/, '');
    focusedId = moon.id;
    if (updateUrl) history.pushState({ ...history.state, atlasMoonFrom: previousHash }, '', `${previousHash}/moon/${moon.id}`);
    stage.querySelector('h2').textContent = moon.name;
    stage.querySelector('.moon-focus-description').textContent = moon.description;
    canvas.setAttribute('aria-label', `Interactive globe of ${moon.name}. Arrow keys rotate; plus and minus zoom.`);
    stage.hidden = false;
    element.classList.add('has-moon-focus');
    element.dispatchEvent(new Event('moonfocuschange'));
    for (const node of element.children) {
      if (node === stage || node.classList.contains('worlds-background')) continue;
      inertSiblings.set(node, node.inert);
      node.inert = true;
    }
    orbit.open(moon.id, light);
    if (!reducedMotion.matches && source) {
      const origin = source.querySelector('canvas')?.getBoundingClientRect() || source.getBoundingClientRect();
      const target = canvas.getBoundingClientRect();
      const scale = Math.max(.01, origin.width / target.width);
      animation = canvas.animate([
        { transform: `translate(${origin.left + origin.width / 2 - target.left - target.width / 2}px, ${origin.top + origin.height / 2 - target.top - target.height / 2}px) scale(${scale})`, opacity: .5 },
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      ], { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)' });
      animation.finished.then(() => {
        if (!stage.hidden && focusedId === moon.id) orbit.refresh();
      }).catch(() => {}); // Closing or switching moons cancels the entry animation.
    }
    canvas.focus({ preventScroll: true });
  }
  open.sync = (moons, directions, satellites) => {
    const id = location.hash.match(/\/moon\/(white-lady|blue-child)$/)?.[1];
    if (id === focusedId) return;
    if (!id) { close({ restoreHash: false }); return; }
    const moon = moons.find(moon => moon.id === id);
    if (moon) open(moon, directions.get(id), satellites.find(item => item.id === id)?.button, false);
  };
  return open;
}
