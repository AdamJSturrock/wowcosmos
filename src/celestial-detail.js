import { createLibraryLink, renderPlaceBookLinks } from './library-links.js';
import { createLoreGallery, loreReferences, renderLoreReferences } from './lore-media.js';

export function createCelestialDetail(owner, onChange = () => {}, { focus = false } = {}) {
  const panel = document.createElement('section');
  panel.className = focus ? 'celestial-focus' : 'celestial-detail';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Celestial object details');
  panel.innerHTML = `<button type="button" class="celestial-close" aria-label="${focus ? 'Back to Worlds' : 'Close details'}">${focus ? '← Back to Worlds' : '×'}</button>
    <div class="celestial-visual" hidden>
      <div class="celestial-surface">
        <canvas width="540" height="540" tabindex="0"></canvas>
        <canvas class="celestial-orbits" aria-hidden="true"></canvas>
        <img class="celestial-portrait" alt="" hidden>
      </div>
      <small class="celestial-art-credit" hidden></small>
      <small class="celestial-controls" hidden>Drag to rotate · Scroll or pinch to zoom</small>
    </div>
    <div class="celestial-lore">
      <small class="celestial-category"></small>
      <h2 tabindex="-1"></h2><div class="celestial-lore-media"></div><p class="celestial-description"></p>
      <p class="celestial-note" hidden></p>
      <div class="celestial-relationship" hidden><small>Possible match · Unconfirmed</small><p></p><button type="button"></button></div>
      <div class="celestial-actions"></div>
      <div class="celestial-references lore-references" aria-label="Learn more" hidden></div>
      <section class="lore-books" hidden></section>
      <div class="celestial-library lore-reading-actions"></div>
    </div>`;
  owner.append(panel);

  const heading = panel.querySelector('h2');
  const visual = panel.querySelector('.celestial-visual');
  const surface = panel.querySelector('.celestial-surface');
  const [canvas, orbitCanvas, portrait] = surface.children;
  const controls = panel.querySelector('.celestial-controls');
  const note = panel.querySelector('.celestial-note');
  const relation = panel.querySelector('.celestial-relationship');
  const compare = relation.querySelector('button');
  const actions = panel.querySelector('.celestial-actions');
  const references = panel.querySelector('.celestial-references');
  const books = panel.querySelector('.lore-books');
  panel.querySelector('.celestial-library').append(createLibraryLink());
  const credit = panel.querySelector('.celestial-art-credit');
  const siblings = new Map();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let gallery;
  let selected;
  let opener;
  let anchor;
  let animation;
  let fade;
  const flight = { duration: 430, easing: 'cubic-bezier(.2,.72,.2,1)' };

  function finishClose(restoreFocus) {
    if (!selected) return;
    const previous = selected;
    selected = undefined;
    animation?.cancel();
    fade?.cancel();
    previous.stop?.();
    gallery?.close();
    panel.hidden = true;
    panel.inert = false;
    if (focus) {
      owner.classList.remove('has-celestial-focus', 'is-celestial-returning');
      for (const [node, inert] of siblings) node.inert = inert;
      siblings.clear();
    }
    onChange();
    if (restoreFocus) {
      previous.onBack?.();
      opener?.focus({ preventScroll: true });
    }
  }

  function anchorTransform(origin) {
    const target = surface.getBoundingClientRect();
    const scale = Math.max(.04, origin.width / Math.max(1, target.width));
    return `translate(${origin.left + (origin.width - target.width) / 2 - target.left}px, ${origin.top + (origin.height - target.height) / 2 - target.top}px) scale(${scale})`;
  }

  function close(restoreFocus = false, animate = restoreFocus, complete) {
    if (!selected) return;
    if (!focus || !animate || owner.hidden || motion.matches) {
      finishClose(restoreFocus);
      complete?.();
      return;
    }
    if (panel.inert) return;
    const origin = anchor?.getBoundingClientRect();
    const from = getComputedStyle(surface).transform;
    const opacity = getComputedStyle(panel).opacity;
    animation?.cancel();
    fade?.cancel();
    owner.classList.add('is-celestial-returning');
    panel.inert = true;
    if (origin?.width && !visual.hidden) {
      animation = surface.animate([{ transform: from }, { transform: anchorTransform(origin) }],
        { ...flight, easing: 'cubic-bezier(.8,.28,.8,1)', fill: 'forwards' });
    }
    fade = panel.animate([{ opacity }, { opacity: 0 }], { ...flight, fill: 'forwards' });
    fade.finished.then(() => {
      finishClose(restoreFocus);
      complete?.();
    }).catch(() => {});
  }

  function show(details, trigger, art = trigger?.querySelector('canvas, .stellar-comet-art, .stellar-sun, .stellar-omen') || trigger) {
    const origin = focus && !motion.matches && art?.getBoundingClientRect();
    const hasVisual = Boolean(details.render || details.portrait);
    animation?.cancel();
    fade?.cancel();
    selected?.stop?.();
    selected = details;
    opener = trigger;
    anchor = art;
    panel.hidden = false;
    panel.inert = false;
    panel.toggleAttribute('data-has-visual', hasVisual);
    visual.hidden = !hasVisual;
    canvas.hidden = !details.render;
    portrait.hidden = !details.portrait;
    if (details.portrait) {
      portrait.src = details.portrait;
      portrait.alt = details.name;
    }
    orbitCanvas.hidden = !details.orbits;
    controls.hidden = !details.rotatable;
    surface.toggleAttribute('data-system', Boolean(details.orbits));
    canvas.setAttribute('aria-label', details.rotatable ? 'Interactive globe of ' + details.name : details.name);
    canvas.tabIndex = details.rotatable ? 0 : -1;
    panel.querySelector('.celestial-category').textContent = details.category;
    heading.textContent = details.name;
    panel.querySelector('.celestial-description').textContent = details.description;
    credit.textContent = details.illustratedSurface ? 'WoWCosmos · Illustrative surface' : '';
    credit.hidden = !credit.textContent;
    note.textContent = details.note || '';
    note.hidden = !note.textContent;
    if (details.frames?.length) gallery ??= createLoreGallery(panel.querySelector('.celestial-lore-media'));
    gallery?.render({ frames: details.frames || [] });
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
    const related = loreReferences(details.sources || (details.source ? [details.source] : []));
    renderLoreReferences(references, related);
    renderPlaceBookLinks(books, details.id, related);
    references.hidden = !related.length;
    actions.hidden = !actions.childElementCount;
    if (focus) {
      owner.classList.remove('is-celestial-returning');
      owner.classList.add('has-celestial-focus');
      for (const node of owner.children) {
        if (node === panel || node.classList.contains('worlds-background') || siblings.has(node)) continue;
        siblings.set(node, node.inert);
        node.inert = true;
      }
    }
    if (details.render) {
      canvas.width = canvas.height = 540;
      if (art instanceof HTMLCanvasElement && art.width && art.height) {
        const scale = 540 / Math.max(art.width, art.height);
        const width = art.width * scale, height = art.height * scale;
        canvas.getContext('2d').drawImage(art, (540 - width) / 2, (540 - height) / 2, width, height);
      }
      details.render(canvas, orbitCanvas);
    }
    if (hasVisual && origin?.width) {
      animation = surface.animate([
        { transform: anchorTransform(origin) }, { transform: 'none' },
      ], flight);
      animation.finished.then(() => { if (selected === details) details.refresh?.(); }).catch(() => {});
    }
    if (focus && !motion.matches) fade = panel.animate([{ opacity: 0 }, { opacity: 1 }], flight);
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
