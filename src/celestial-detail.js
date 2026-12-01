import { getLocale, localizePath, tr } from './i18n.js';
import { createLibraryLink, renderPlaceBookLinks } from './library-links.js';
import { createLoreGallery, loreReferences, renderLoreReferences } from './lore-media.js';
import { activateVideoFacade, renderPlaceVideos, resetVideoFacades } from './videos-embed.js';

const celestialUi = {
  fr: {
    'Celestial object details': 'Détails de l’objet céleste',
    'Back to Worlds': 'Retour aux mondes',
    '← Back to Worlds': '← Retour aux mondes',
    'Close details': 'Fermer les détails',
    'Drag to rotate · Scroll or pinch to zoom': 'Glisser pour faire pivoter · Molette ou pincer pour zoomer',
    'Possible match · Unconfirmed': 'Correspondance possible · Non confirmée',
    'WoWCosmos · Illustrative surface': 'WoWCosmos · Surface illustrative',
    'Outland sky sighting': 'Observation du ciel de l’Outreterre',
    'Draenor moon · Shadowmoon Valley sky': 'Lune de Draenor · Ciel de la vallée d’Ombrelune',
    'Symbolic world-soul impression': 'Impression symbolique d’âme-monde',
    'Select Outland’s blue body': 'Sélectionner le corps bleu de l’Outreterre',
    'Select the Pale Lady': 'Sélectionner la Dame pâle',
    'The Pale Lady survived Draenor’s shattering. The blue body in Outland’s sky could be that moon.': 'La Dame pâle a survécu au cataclysme de Draenor. Le corps bleu dans le ciel de l’Outreterre pourrait être cette lune.',
    'The Pale Lady is known from Outland’s lore. The blue skybox body’s identity is unconfirmed.': 'La Dame pâle est connue dans l’histoire de l’Outreterre. L’identité du corps bleu dans le ciel n’est pas confirmée.',
    globe: name => `Globe interactif de ${name}`,
  },
  es: {
    'Celestial object details': 'Detalles del objeto celestial',
    'Back to Worlds': 'Volver a los mundos',
    '← Back to Worlds': '← Volver a los mundos',
    'Close details': 'Cerrar detalles',
    'Drag to rotate · Scroll or pinch to zoom': 'Arrastra para rotar · Rueda o pellizca para zoom',
    'Possible match · Unconfirmed': 'Posible coincidencia · Sin confirmar',
    'WoWCosmos · Illustrative surface': 'WoWCosmos · Superficie ilustrativa',
    'Outland sky sighting': 'Avistamiento del cielo de Terrallende',
    'Draenor moon · Shadowmoon Valley sky': 'Luna de Draenor · Cielo del Valle Sombraluna',
    'Symbolic world-soul impression': 'Impresión simbólica de alma del mundo',
    'Select Outland’s blue body': 'Seleccionar el cuerpo azul de Terrallende',
    'Select the Pale Lady': 'Seleccionar la Dama Pálida',
    'The Pale Lady survived Draenor’s shattering. The blue body in Outland’s sky could be that moon.': 'La Dama Pálida sobrevivió al cataclismo de Draenor. El cuerpo azul del cielo de Terrallende podría ser esa luna.',
    'The Pale Lady is known from Outland’s lore. The blue skybox body’s identity is unconfirmed.': 'La Dama Pálida aparece en la historia de Terrallende. La identidad del cuerpo azul no está confirmada.',
    globe: name => `Globo interactivo de ${name}`,
  },
  de: {
    'Celestial object details': 'Details zum Himmelsobjekt',
    'Back to Worlds': 'Zurück zu den Welten',
    '← Back to Worlds': '← Zurück zu den Welten',
    'Close details': 'Details schließen',
    'Drag to rotate · Scroll or pinch to zoom': 'Ziehen zum Drehen · Scrollen oder Aufziehen zum Zoomen',
    'Possible match · Unconfirmed': 'Mögliche Übereinstimmung · Unbestätigt',
    'WoWCosmos · Illustrative surface': 'WoWCosmos · Illustrative Oberfläche',
    'Outland sky sighting': 'Himmelsbeobachtung der Scherbenwelt',
    'Draenor moon · Shadowmoon Valley sky': 'Mond von Draenor · Himmel des Schattenmondtals',
    'Symbolic world-soul impression': 'Symbolische Darstellung einer Weltenseele',
    'Select Outland’s blue body': 'Blauen Körper der Scherbenwelt wählen',
    'Select the Pale Lady': 'Die Bleiche Dame wählen',
    'The Pale Lady survived Draenor’s shattering. The blue body in Outland’s sky could be that moon.': 'Die Bleiche Dame überdauerte die Zerstörung Draenors. Der blaue Körper am Himmel der Scherbenwelt könnte dieser Mond sein.',
    'The Pale Lady is known from Outland’s lore. The blue skybox body’s identity is unconfirmed.': 'Die Bleiche Dame ist aus der Geschichte der Scherbenwelt bekannt. Die Identität des blauen Körpers ist unbestätigt.',
    globe: name => `Interaktiver Globus von ${name}`,
  },
  it: {
    'Celestial object details': 'Dettagli dell’oggetto celeste',
    'Back to Worlds': 'Torna ai mondi',
    '← Back to Worlds': '← Torna ai mondi',
    'Close details': 'Chiudi dettagli',
    'Drag to rotate · Scroll or pinch to zoom': 'Trascina per ruotare · Scorri o pizzica per ingrandire',
    'Possible match · Unconfirmed': 'Possibile corrispondenza · Non confermata',
    'WoWCosmos · Illustrative surface': 'WoWCosmos · Superficie illustrativa',
    'Outland sky sighting': 'Avvistamento del cielo delle Terre Esterne',
    'Draenor moon · Shadowmoon Valley sky': 'Luna di Draenor · Cielo della Valle di Torvaluna',
    'Symbolic world-soul impression': 'Rappresentazione simbolica di un’Anima del Mondo',
    'Select Outland’s blue body': 'Seleziona il corpo blu delle Terre Esterne',
    'Select the Pale Lady': 'Seleziona la Dama Pallida',
    'The Pale Lady survived Draenor’s shattering. The blue body in Outland’s sky could be that moon.': 'La Dama Pallida è sopravvissuta alla distruzione di Draenor. Il corpo blu nel cielo delle Terre Esterne potrebbe essere quella luna.',
    'The Pale Lady is known from Outland’s lore. The blue skybox body’s identity is unconfirmed.': 'La Dama Pallida è nota nella storia delle Terre Esterne. L’identità del corpo blu non è confermata.',
    globe: name => `Globo interattivo di ${name}`,
  },
};

function label(text, locale = getLocale()) {
  if (!text || !locale || locale === 'en') return text;
  const translated = tr(text, locale);
  if (translated !== text) return translated;
  return celestialUi[locale]?.[text] || text;
}

export function createCelestialDetail(owner, onChange = () => {}, { focus = false } = {}) {
  const panel = document.createElement('section');
  panel.className = focus ? 'celestial-focus' : 'celestial-detail';
  panel.hidden = true;
  panel.setAttribute('aria-label', label('Celestial object details'));
  panel.innerHTML = `<button type="button" class="celestial-close" aria-label="${label(focus ? 'Back to Worlds' : 'Close details')}">${focus ? label('← Back to Worlds') : '×'}</button>
    <div class="celestial-visual" hidden>
      <div class="celestial-surface">
        <canvas width="540" height="540" tabindex="0"></canvas>
        <canvas class="celestial-orbits" aria-hidden="true"></canvas>
        <img class="celestial-portrait" alt="" hidden>
      </div>
      <small class="celestial-art-credit" hidden></small>
      <small class="celestial-controls" hidden>${label('Drag to rotate · Scroll or pinch to zoom')}</small>
    </div>
    <div class="celestial-lore">
      <div class="celestial-lore-heading">
        <p class="celestial-category"></p>
        <h2 tabindex="-1"></h2>
      </div>
      <div class="celestial-lore-media"></div>
      <div class="celestial-lore-content">
        <p class="celestial-description"></p>
        <p class="celestial-note" hidden></p>
        <div class="celestial-relationship" hidden><small>${label('Possible match · Unconfirmed')}</small><p></p><button type="button"></button></div>
        <div class="celestial-actions"></div>
      </div>
      <div class="celestial-lore-more" hidden></div>
      <div class="celestial-lore-footer">
        <section class="lore-videos" hidden></section>
        <section class="lore-books" hidden></section>
        <section class="celestial-references-section" hidden>
          <h3>${label('Learn more')}</h3>
          <div class="celestial-references lore-references"></div>
        </section>
        <div class="celestial-library lore-reading-actions"></div>
      </div>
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
  const referencesSection = panel.querySelector('.celestial-references-section');
  const references = panel.querySelector('.celestial-references');
  const videos = panel.querySelector('.lore-videos');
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
    resetVideoFacades(videos);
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
    const locale = getLocale();
    const name = label(details.name, locale);
    portrait.hidden = !details.portrait;
    if (details.portrait) {
      portrait.src = details.portrait;
      portrait.alt = name;
    }
    orbitCanvas.hidden = !details.orbits;
    controls.hidden = !details.rotatable;
    surface.toggleAttribute('data-system', Boolean(details.orbits));
    const globeLabel = locale !== 'en' && celestialUi[locale]?.globe ? celestialUi[locale].globe(name) : `Interactive globe of ${name}`;
    canvas.setAttribute('aria-label', details.rotatable ? globeLabel : name);
    canvas.tabIndex = details.rotatable ? 0 : -1;
    panel.querySelector('.celestial-category').textContent = label(details.category, locale);
    heading.textContent = name;
    panel.querySelector('.celestial-description').textContent = label(details.description, locale);
    credit.textContent = details.illustratedSurface ? label('WoWCosmos · Illustrative surface', locale) : '';
    credit.hidden = !credit.textContent;
    note.textContent = label(details.note || '', locale);
    note.hidden = !note.textContent;
    if (details.frames?.length) gallery ??= createLoreGallery(panel.querySelector('.celestial-lore-media'));
    const frames = !locale || locale === 'en' ? (details.frames || []) : (details.frames || []).map(frame => ({
      ...frame,
      name: label(frame.name, locale),
      credit: label(frame.credit, locale),
    }));
    gallery?.render({ frames });
    relation.hidden = !details.comparison;
    if (details.comparison) {
      relation.querySelector('p').textContent = label(details.comparison.copy, locale);
      compare.textContent = label(details.comparison.label, locale);
      compare.hidden = !details.comparison.select;
    }
    actions.replaceChildren();
    if (details.openChart) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label(details.openChart.label, locale);
      button.addEventListener('click', details.openChart.select);
      actions.append(button);
    }
    const related = loreReferences(details.sources || (details.source ? [details.source] : []));
    renderLoreReferences(references, related);
    if (locale !== 'en') {
      const links = [...references.querySelectorAll('a')];
      links.forEach((link, i) => {
        const href = link.getAttribute('href') || '';
        if (href.startsWith('/library/')) link.setAttribute('href', localizePath(href, locale));
        const textNode = [...link.childNodes].find(node => node.nodeType === 3);
        if (textNode && related[i]) textNode.textContent = label(related[i].label, locale);
      });
    }
    renderPlaceVideos(videos, details.id);
    renderPlaceBookLinks(books, details.id, related, locale);
    referencesSection.hidden = !related.length;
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
  panel.addEventListener('click', event => {
    const playButton = event.target.closest('.yt-play-button');
    if (playButton) activateVideoFacade(playButton);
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
