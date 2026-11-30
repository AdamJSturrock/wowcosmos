export function createCelestialDetail(owner, onChange = () => {}) {
  const panel = document.createElement('section');
  panel.className = 'celestial-detail';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Celestial object details');
  panel.innerHTML = `<button type="button" class="celestial-close" aria-label="Close details">×</button>
    <div class="celestial-surface" hidden><canvas tabindex="0"></canvas><canvas class="celestial-orbits" aria-hidden="true"></canvas></div>
    <small class="celestial-controls" hidden>Drag to rotate · Scroll to zoom</small>
    <small class="celestial-category"></small>
    <h2 tabindex="-1"></h2><p class="celestial-description"></p>
    <div class="celestial-relationship" hidden><small>Possible match · Unconfirmed</small><p></p><button type="button"></button></div>
    <div class="celestial-actions"><button type="button" class="celestial-inspect">Inspect surface</button><a target="_blank" rel="noopener noreferrer"></a></div>`;
  owner.append(panel);

  const heading = panel.querySelector('h2');
  const surface = panel.querySelector('.celestial-surface');
  const canvas = surface.firstElementChild;
  const orbitCanvas = surface.lastElementChild;
  const controls = panel.querySelector('.celestial-controls');
  const relation = panel.querySelector('.celestial-relationship');
  const compare = relation.querySelector('button');
  const inspect = panel.querySelector('.celestial-inspect');
  const source = panel.querySelector('a');
  let selected;
  let opener;

  function close(restoreFocus = false) {
    if (!selected) return;
    selected.stop?.();
    selected = undefined;
    panel.hidden = true;
    onChange();
    if (restoreFocus) opener?.focus({ preventScroll: true });
  }

  function show(details, trigger) {
    selected?.stop?.();
    selected = details;
    opener = trigger;
    panel.hidden = false;
    surface.hidden = true;
    orbitCanvas.hidden = true;
    controls.hidden = true;
    surface.toggleAttribute('data-system', Boolean(details.orbits));
    inspect.textContent = 'Inspect surface';
    canvas.setAttribute('aria-label', details.rotatable ? 'Rotate the globe of ' + details.name : details.name);
    canvas.tabIndex = details.rotatable ? 0 : -1;
    panel.querySelector('.celestial-category').textContent = details.category;
    heading.textContent = details.name;
    panel.querySelector('.celestial-description').textContent = details.description;
    relation.hidden = !details.comparison;
    if (details.comparison) {
      relation.querySelector('p').textContent = details.comparison.copy;
      compare.textContent = details.comparison.label;
      compare.hidden = !details.comparison.select;
    }
    source.hidden = !details.source;
    if (details.source) [source.textContent, source.href] = details.source;
    onChange(details.id);
    heading.focus({ preventScroll: true });
  }

  panel.querySelector('.celestial-close').addEventListener('click', () => close(true));
  compare.addEventListener('click', () => selected.comparison?.select?.());
  inspect.addEventListener('click', () => {
    surface.hidden = !surface.hidden;
    inspect.textContent = surface.hidden ? 'Inspect surface' : 'Hide surface';
    controls.hidden = surface.hidden || !selected.rotatable;
    if (surface.hidden) selected.stop?.();
    else {
      orbitCanvas.hidden = !selected.orbits;
      selected.render(canvas, orbitCanvas);
      if (selected.rotatable) canvas.focus({ preventScroll: true });
    }
  });
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'wheel']) {
    panel.addEventListener(type, event => event.stopPropagation());
  }
  owner.addEventListener('keydown', event => {
    if (selected && event.key === 'Escape' && !event.defaultPrevented && !event.target.closest('dialog')) {
      event.preventDefault();
      close(true);
    }
  });

  return { show, close, canvas, element: panel, get id() { return selected?.id; } };
}
