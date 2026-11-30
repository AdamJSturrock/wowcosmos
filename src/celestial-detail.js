export function createCelestialDetail(owner, onChange = () => {}, { focus = false } = {}) {
  const panel = document.createElement('section');
  panel.className = focus ? 'celestial-focus' : 'celestial-detail';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Celestial object details');
  panel.innerHTML = `<button type="button" class="celestial-close" aria-label="${focus ? 'Back to Worlds' : 'Close details'}">${focus ? '← Back to Worlds' : '×'}</button>
    <div class="celestial-visual" hidden>
      <div class="celestial-surface"><canvas width="540" height="540" tabindex="0"></canvas><canvas class="celestial-orbits" aria-hidden="true"></canvas></div>
      <small class="celestial-controls" hidden>Drag to rotate · Scroll or pinch to zoom</small>
    </div>
    <div class="celestial-lore">
      <small class="celestial-category"></small>
      <h2 tabindex="-1"></h2><p class="celestial-description"></p>
      <p class="celestial-note" hidden></p>
      <div class="celestial-relationship" hidden><small>Possible match · Unconfirmed</small><p></p><button type="button"></button></div>
      <div class="celestial-actions"></div>
    </div>`;
  owner.append(panel);

  const heading = panel.querySelector('h2');
  const visual = panel.querySelector('.celestial-visual');
  const surface = panel.querySelector('.celestial-surface');
  const canvas = surface.firstElementChild;
  const orbitCanvas = surface.lastElementChild;
  const controls = panel.querySelector('.celestial-controls');
  const note = panel.querySelector('.celestial-note');
  const relation = panel.querySelector('.celestial-relationship');
  const compare = relation.querySelector('button');
  const actions = panel.querySelector('.celestial-actions');
  const siblings = new Map();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let selected;
  let opener;
  let animation;

  function close(restoreFocus = false) {
    if (!selected) return;
    const previous = selected;
    selected = undefined;
    animation?.cancel();
    previous.stop?.();
    panel.hidden = true;
    if (focus) {
      owner.classList.remove('has-celestial-focus');
      for (const [node, inert] of siblings) node.inert = inert;
      siblings.clear();
    }
    onChange();
    if (restoreFocus) {
      previous.onBack?.();
      opener?.focus({ preventScroll: true });
    }
  }

  function show(details, trigger) {
    const art = trigger?.querySelector('canvas, .stellar-comet-art, .stellar-sun, .stellar-omen') || trigger;
    const origin = focus && !motion.matches && art?.getBoundingClientRect();
    animation?.cancel();
    selected?.stop?.();
    selected = details;
    opener = trigger;
    panel.hidden = false;
    panel.toggleAttribute('data-has-visual', Boolean(details.render));
    visual.hidden = !details.render;
    orbitCanvas.hidden = !details.orbits;
    controls.hidden = !details.rotatable;
    surface.toggleAttribute('data-system', Boolean(details.orbits));
    canvas.setAttribute('aria-label', details.rotatable ? 'Interactive globe of ' + details.name : details.name);
    canvas.tabIndex = details.rotatable ? 0 : -1;
    panel.querySelector('.celestial-category').textContent = details.category;
    heading.textContent = details.name;
    panel.querySelector('.celestial-description').textContent = details.description;
    note.textContent = [details.illustratedSurface && 'Illustrative surface.', details.note].filter(Boolean).join(' ');
    note.hidden = !note.textContent;
    relation.hidden = !details.comparison;
    if (details.comparison) {
      relation.querySelector('p').textContent = details.comparison.copy;
      compare.textContent = details.comparison.label;
      compare.hidden = !details.comparison.select;
    }
    actions.replaceChildren();
    if (details.openChart) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = details.openChart.label;
      button.addEventListener('click', details.openChart.select);
      actions.append(button);
    }
    for (const [label, url] of details.sources || (details.source ? [details.source] : [])) {
      const link = document.createElement('a');
      link.textContent = label;
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      actions.append(link);
    }
    actions.hidden = !actions.childElementCount;
    if (focus) {
      owner.classList.add('has-celestial-focus');
      for (const node of owner.children) {
        if (node === panel || node.classList.contains('worlds-background') || siblings.has(node)) continue;
        siblings.set(node, node.inert);
        node.inert = true;
      }
    }
    if (details.render) {
      canvas.width = canvas.height = 540;
      details.render(canvas, orbitCanvas);
      if (origin?.width) {
        const target = surface.getBoundingClientRect();
        const scale = Math.max(.04, origin.width / Math.max(1, target.width));
        animation = surface.animate([
          { transform: `translate(${origin.left + (origin.width - target.width) / 2 - target.left}px, ${origin.top + (origin.height - target.height) / 2 - target.top}px) scale(${scale})`, opacity: .55 },
          { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        ], { duration: 430, easing: 'cubic-bezier(.2,.72,.2,1)' });
        animation.finished.then(() => { if (selected === details) details.refresh?.(); }).catch(() => {});
      }
    }
    onChange(details.id);
    heading.focus({ preventScroll: true });
  }

  panel.querySelector('.celestial-close').addEventListener('click', () => close(true));
  compare.addEventListener('click', () => selected.comparison?.select?.());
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
