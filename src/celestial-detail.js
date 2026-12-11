import { getLocale, localizePath, tr } from './i18n.js';
import { isMurlocMode, murlocize, subscribeMurlocMode } from './murloc-mode.js';
import { createLibraryLink, renderPlaceBookLinks } from './library-links.js';
import { createLoreGallery, loreReferences, renderLoreReferences } from './lore-media.js';
import { activateVideoFacade, renderPlaceVideos, resetVideoFacades } from './videos-embed.js';

const celestialUi = {
  fr: {
    'Celestial object details': 'Détails de l’objet céleste',
    'Back to Worlds': 'Retour aux mondes',
    '← Back to Worlds': '← Retour aux mondes',
    'Close details': 'Fermer les détails',
    'Lore': 'Lore',
    'Close lore': 'Fermer le lore',
    'Read more lore': 'Lire la suite du lore',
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
    'In-game Titan model': 'Modèle du Titan en jeu',
    'Drag to rotate · Scroll to zoom': 'Glisser pour faire pivoter · Molette pour zoomer',
    'Loading 3D Model…': 'Chargement du modèle 3D…',
    '3D Stage': 'Scène 3D',
    globe: name => `Globe interactif de ${name}`,
    titanModel: name => `Modèle 3D interactif en jeu de ${name}`,
  },
  es: {
    'Celestial object details': 'Detalles del objeto celestial',
    'Back to Worlds': 'Volver a los mundos',
    '← Back to Worlds': '← Volver a los mundos',
    'Close details': 'Cerrar detalles',
    'Lore': 'Trasfondo',
    'Close lore': 'Cerrar trasfondo',
    'Read more lore': 'Leer más trasfondo',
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
    'In-game Titan model': 'Modelo del Titán en el juego',
    'Drag to rotate · Scroll to zoom': 'Arrastra para rotar · Rueda para zoom',
    'Loading 3D Model…': 'Cargando modelo 3D…',
    '3D Stage': 'Escena 3D',
    globe: name => `Globo interactivo de ${name}`,
    titanModel: name => `Modelo 3D interactivo en el juego de ${name}`,
  },
  de: {
    'Celestial object details': 'Details zum Himmelsobjekt',
    'Back to Worlds': 'Zurück zu den Welten',
    '← Back to Worlds': '← Zurück zu den Welten',
    'Close details': 'Details schließen',
    'Lore': 'Lore',
    'Close lore': 'Lore schließen',
    'Read more lore': 'Mehr Lore lesen',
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
    'In-game Titan model': 'Titanen-Modell im Spiel',
    'Drag to rotate · Scroll to zoom': 'Ziehen zum Drehen · Scrollen zum Zoomen',
    'Loading 3D Model…': '3D-Modell wird geladen…',
    '3D Stage': '3D-Bühne',
    globe: name => `Interaktiver Globus von ${name}`,
    titanModel: name => `Interaktives 3D-Spielmodell von ${name}`,
  },
  it: {
    'Celestial object details': 'Dettagli dell’oggetto celeste',
    'Back to Worlds': 'Torna ai mondi',
    '← Back to Worlds': '← Torna ai mondi',
    'Close details': 'Chiudi dettagli',
    'Lore': 'Lore',
    'Close lore': 'Chiudi lore',
    'Read more lore': 'Leggi altra lore',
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
    'In-game Titan model': 'Modello del Titano in gioco',
    'Drag to rotate · Scroll to zoom': 'Trascina per ruotare · Scorri per ingrandire',
    'Loading 3D Model…': 'Caricamento modello 3D…',
    '3D Stage': 'Scena 3D',
    globe: name => `Globo interattivo di ${name}`,
    titanModel: name => `Modello 3D interattivo in gioco di ${name}`,
  },
};

function label(text, locale = getLocale()) {
  if (!text) return text;
  let result = text;
  if (locale && locale !== 'en') {
    const translated = tr(text, locale);
    result = translated !== text ? translated : (celestialUi[locale]?.[text] || text);
  }
  return isMurlocMode() ? murlocize(result) : result;
}

let lorePanelSequence = 0;

export function createCelestialDetail(owner, onChange = () => {}, { focus = false } = {}) {
  const panel = document.createElement('section');
  panel.className = focus ? 'celestial-focus' : 'celestial-detail';
  panel.hidden = true;
  panel.setAttribute('aria-label', label('Celestial object details'));
  const loreId = `celestial-lore-${++lorePanelSequence}`;
  const loreTitleId = `${loreId}-title`;
  const loreMarkup = `<div class="celestial-lore-heading">
        <p class="celestial-category"></p>
        <h2${focus ? ` id="${loreTitleId}"` : ''} tabindex="-1"></h2>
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
      </div>`;
  const loreSection = focus
    ? `<div class="celestial-title">
      <p class="celestial-title-kicker"></p>
      <p class="celestial-title-name" role="heading" aria-level="2" tabindex="-1"></p>
      <p class="celestial-title-summary"></p>
      <div class="celestial-title-actions" hidden></div>
    </div>
    <div class="celestial-lore-dock">
      <button type="button" class="atlas-header-button celestial-lore-toggle" aria-controls="${loreId}" aria-expanded="false">
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4a5.5 5.5 0 0 0-6-1v9a5.5 5.5 0 0 1 6 1 5.5 5.5 0 0 1 6-1V3a5.5 5.5 0 0 0-6 1v9"/></svg>
        <span>${label('Lore')}</span>
        <svg class="place-lore-indicator" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 8h10"/><path d="M8 3v10"/></svg>
      </button>
      <aside id="${loreId}" class="celestial-lore" aria-labelledby="${loreTitleId}" hidden>
        <button type="button" class="atlas-header-button celestial-lore-close" aria-label="${label('Close lore')}">×</button>
        ${loreMarkup}
      </aside>
    </div>`
    : `<div class="celestial-lore">
      ${loreMarkup}
    </div>`;
  panel.innerHTML = `<button type="button" class="celestial-close" aria-label="${label(focus ? 'Back to Worlds' : 'Close details')}">${focus ? label('← Back to Worlds') : '×'}</button>
    <div class="celestial-visual" hidden>
      <div class="celestial-stage-grid">
        <div class="celestial-planet-column">
          <div class="celestial-surface">
            <canvas width="540" height="540" tabindex="0"></canvas>
            <canvas class="celestial-orbits" aria-hidden="true"></canvas>
            <img class="celestial-portrait" alt="" hidden>
          </div>
          <small class="celestial-art-credit" hidden></small>
          <small class="celestial-controls" hidden>${label('Drag to rotate · Scroll or pinch to zoom')}</small>
        </div>
        <figure class="celestial-titan-model" hidden>
          <div class="celestial-titan-stage">
            <div class="celestial-titan-aura" aria-hidden="true"></div>
            <div class="celestial-titan-host"></div>
            <div class="boss-3d-loading celestial-titan-loading" hidden>
              <span class="boss-3d-spinner" aria-hidden="true"></span>
              <span>${label('Loading 3D Model…')}</span>
            </div>
          </div>
          <figcaption class="celestial-titan-caption">
            <span class="celestial-titan-label">${label('In-game Titan model')}</span>
            <span class="celestial-titan-hint">${label('Drag to rotate · Scroll to zoom')}</span>
            <button type="button" class="celestial-titan-inspect" hidden>
              <svg viewBox="0 0 18 18" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2 15.5 5.6v6.8L9 16 2.5 12.4V5.6L9 2Z"/><path d="M9 9v7M9 9l6.5-3.4M9 9 2.5 5.6"/></svg>
              <span>${label('3D Stage')}</span>
            </button>
          </figcaption>
        </figure>
      </div>
    </div>
    ${loreSection}`;
  owner.append(panel);

  const closeButton = panel.querySelector('.celestial-close');
  const lore = panel.querySelector('.celestial-lore');
  const loreToggle = panel.querySelector('.celestial-lore-toggle');
  const loreClose = panel.querySelector('.celestial-lore-close');
  const loreMore = panel.querySelector('.celestial-lore-more');
  const titleKicker = panel.querySelector('.celestial-title-kicker');
  const titleName = panel.querySelector('.celestial-title-name');
  const titleSummary = panel.querySelector('.celestial-title-summary');
  const titleActions = panel.querySelector('.celestial-title-actions');
  const heading = lore.querySelector('h2');
  const visual = panel.querySelector('.celestial-visual');
  const surface = panel.querySelector('.celestial-surface');
  const [canvas, orbitCanvas, portrait] = surface.children;
  const controls = panel.querySelector('.celestial-controls');
  const titanFigure = panel.querySelector('.celestial-titan-model');
  const titanHost = panel.querySelector('.celestial-titan-host');
  const titanLoading = panel.querySelector('.celestial-titan-loading');
  const titanLabelEl = panel.querySelector('.celestial-titan-label');
  const titanHintEl = panel.querySelector('.celestial-titan-hint');
  const titanInspectBtn = panel.querySelector('.celestial-titan-inspect');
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
  let titleChartButton;
  let titanUiPromise = null;
  let titanStage = null;
  let titanLoadToken = 0;
  let titanOverlayController = null;
  let titanStagePausedByModal = false;
  const flight = { duration: 430, easing: 'cubic-bezier(.2,.72,.2,1)' };

  function loadTitan3DUI() {
    if (!titanUiPromise) titanUiPromise = import('./boss-viewer-3d-ui.js').catch(error => {
      titanUiPromise = null;
      throw error;
    });
    return titanUiPromise;
  }

  function updateTitanCanvasAria(details, locale = getLocale()) {
    const titanCanvas = titanHost?.querySelector?.('canvas');
    if (!titanCanvas || !details) return;
    const name = label(details.name, locale);
    const baseLabel = locale !== 'en' && celestialUi[locale]?.titanModel
      ? celestialUi[locale].titanModel(name)
      : `Interactive 3D in-game model of ${name}`;
    titanCanvas.setAttribute('aria-label', isMurlocMode() ? murlocize(baseLabel) : baseLabel);
  }

  function disposeTitanModel() {
    ++titanLoadToken;
    panel.removeAttribute('data-has-titan-model');
    visual.removeAttribute('data-has-titan-model');
    if (titanFigure) titanFigure.hidden = true;
    if (titanLoading) titanLoading.hidden = true;
    if (titanInspectBtn) titanInspectBtn.hidden = true;
    if (titanStage) {
      titanStage.dispose();
      titanStage = null;
    }
    if (titanHost) titanHost.innerHTML = '';
  }

  async function mountTitanModel(details) {
    if (!focus || !details?.model3d?.slug || !titanFigure || !titanHost) {
      disposeTitanModel();
      return;
    }
    const token = ++titanLoadToken;
    const spec = details.model3d;
    panel.setAttribute('data-has-titan-model', 'true');
    visual.setAttribute('data-has-titan-model', 'true');
    titanFigure.style.setProperty('--titan-accent', spec.accent || '#efc98e');
    titanFigure.hidden = false;
    titanLoading.hidden = false;
    titanInspectBtn.hidden = true;

    try {
      const ui = await loadTitan3DUI();
      if (token !== titanLoadToken) return;
      const modelEntry = await ui.getShowcase3DEntry(spec.slug);
      if (!modelEntry || token !== titanLoadToken) {
        if (token === titanLoadToken) disposeTitanModel();
        return;
      }
      const lighting = spec.lighting || modelEntry.lighting || 'gold';
      if (!titanStage) {
        // Own the stage before loading its model so a failed or superseded request
        // can release its WebGL context. Each pending mount gets an isolated host.
        const { createBoss3DStage } = await import('./boss-viewer-3d.js');
        if (token !== titanLoadToken) return;
        const mount = document.createElement('div');
        mount.className = 'celestial-titan-mount';
        titanHost.replaceChildren(mount);
        const stage = await createBoss3DStage(mount, {
          transparent: true,
          pedestal: false,
          turntable: true,
          lighting,
        });
        if (token !== titanLoadToken) {
          stage.dispose();
          return;
        }
        titanStage = stage;
      }
      titanStage.setSuspended(titanStagePausedByModal);
      titanStage.setPaused(titanStagePausedByModal);
      titanStage.applyLighting(lighting);
      await titanStage.loadModel(modelEntry, { triggerSplash: false, lighting, keepPreviousWhileLoading: false });
      if (token !== titanLoadToken) return;
      titanStage.playClip('Stand', { fade: 0.2 });
      updateTitanCanvasAria(details);
      titanLoading.hidden = true;
      titanInspectBtn.hidden = false;
      if (titanStagePausedByModal) {
        titanStage.setPaused(true);
        titanStage.setSuspended(true);
      } else {
        requestAnimationFrame(() => titanStage?.resize?.());
      }
    } catch {
      if (token === titanLoadToken) disposeTitanModel();
    }
  }

  async function launchTitan3DOverlay() {
    const details = selected;
    if (!details?.model3d?.slug || typeof document === 'undefined') return;
    const overlayEl = document.querySelector('#boss-3d-overlay');
    if (!overlayEl) return;
    const resume = () => {
      if (selected === details && titanStage && !titanStagePausedByModal) {
        titanStage.setSuspended(false);
        titanStage.setPaused(false);
        titanStage.resize?.();
      }
    };
    try {
      const ui = await loadTitan3DUI();
      if (selected !== details || panel.inert || overlayEl.open) return;
      if (!titanOverlayController) {
        titanOverlayController = ui.createBoss3DOverlayController(overlayEl);
      }
      titanStage?.setPaused(true);
      titanStage?.setSuspended(true);
      overlayEl.addEventListener('close', resume, { once: true });
      const locale = getLocale();
      const opened = await titanOverlayController.openShowcase(details.model3d.slug, {
        title: label(details.model3d.title || details.name, locale),
        subtitle: label(details.category || '', locale),
        kicker: label(details.trait || details.context || 'Pantheon', locale),
        lighting: details.model3d.lighting || 'gold',
        initialBackdrop: details.model3d.backdrop || 'argus',
        triggerSplash: true,
      });
      if (opened) return;
    } catch {
      // If the overlay opened before failing, let its close event resume the stage.
      if (overlayEl.open) return;
    }
    overlayEl.removeEventListener('close', resume);
    resume();
  }

  if (focus && typeof window !== 'undefined') {
    window.addEventListener('wowcosmos:modal-3d-active', event => {
      const active = Boolean(event?.detail?.active);
      titanStagePausedByModal = active;
      if (!titanStage) return;
      if (active) {
        titanStage.setPaused(true);
        titanStage.setSuspended(true);
      } else if (selected?.model3d) {
        titanStage.setSuspended(false);
        titanStage.setPaused(false);
        titanStage.resize?.();
      }
    });
  }

  function setLoreOpen(open, restoreToggleFocus = false) {
    if (!focus) return;
    lore.hidden = !open;
    loreToggle.setAttribute('aria-expanded', String(open));
    if (!open) {
      resetVideoFacades(videos);
      if (restoreToggleFocus) loreToggle.focus({ preventScroll: true });
    }
  }

  function finishClose(restoreFocus) {
    if (!selected) return;
    const previous = selected;
    selected = undefined;
    animation?.cancel();
    fade?.cancel();
    previous.stop?.();
    disposeTitanModel();
    gallery?.close();
    resetVideoFacades(videos);
    if (focus) setLoreOpen(false);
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
    const categoryText = label(details.category, locale);
    const descriptionText = label(details.description, locale);
    portrait.hidden = !details.portrait;
    if (details.portrait) {
      portrait.src = details.portrait;
      portrait.alt = name;
    }
    orbitCanvas.hidden = !details.orbits;
    controls.hidden = !details.rotatable;
    surface.toggleAttribute('data-system', Boolean(details.orbits));
    const baseGlobeLabel = locale !== 'en' && celestialUi[locale]?.globe ? celestialUi[locale].globe(name) : `Interactive globe of ${name}`;
    const globeLabel = isMurlocMode() ? murlocize(baseGlobeLabel) : baseGlobeLabel;
    canvas.setAttribute('aria-label', details.rotatable ? globeLabel : name);
    canvas.tabIndex = details.rotatable ? 0 : -1;
    panel.setAttribute('aria-label', label('Celestial object details', locale));
    controls.textContent = label('Drag to rotate · Scroll or pinch to zoom', locale);
    relation.querySelector('small').textContent = label('Possible match · Unconfirmed', locale);
    referencesSection.querySelector('h3').textContent = label('Learn more', locale);
    panel.querySelector('.celestial-category').textContent = categoryText;
    heading.textContent = name;
    panel.querySelector('.celestial-description').textContent = descriptionText;
    if (focus) {
      closeButton.textContent = label('← Back to Worlds', locale);
      closeButton.setAttribute('aria-label', label('Back to Worlds', locale));
      titleKicker.textContent = categoryText;
      titleName.textContent = name;
      titleSummary.textContent = descriptionText;
      loreToggle.querySelector('span').textContent = label('Lore', locale);
      loreClose.setAttribute('aria-label', label('Close lore', locale));
      if (titanLabelEl) titanLabelEl.textContent = label('In-game Titan model', locale);
      if (titanHintEl) titanHintEl.textContent = label('Drag to rotate · Scroll to zoom', locale);
      const titanLoadText = titanLoading?.querySelector('span:last-child');
      if (titanLoadText) titanLoadText.textContent = label('Loading 3D Model…', locale);
      const titanInspectText = titanInspectBtn?.querySelector('span');
      if (titanInspectText) titanInspectText.textContent = label('3D Stage', locale);
      lore.scrollTop = 0;
      setLoreOpen(false);
    } else {
      closeButton.setAttribute('aria-label', label('Close details', locale));
    }
    credit.textContent = details.illustratedSurface ? label('WoWCosmos · Illustrative surface', locale) : '';
    credit.hidden = !credit.textContent;
    note.textContent = label(details.note || '', locale);
    note.hidden = !note.textContent;
    if (details.frames?.length) gallery ??= createLoreGallery(panel.querySelector('.celestial-lore-media'));
    const frames = (!locale || locale === 'en') && !isMurlocMode() ? (details.frames || []) : (details.frames || []).map(frame => ({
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
    titleChartButton = undefined;
    if (details.openChart) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label(details.openChart.label, locale);
      button.addEventListener('click', () => {
        details.openChart.select();
        if (!actions.querySelector('button')) titleChartButton?.remove();
      });
      actions.append(button);
    }
    const related = loreReferences(details.sources || (details.source ? [details.source] : []));
    renderLoreReferences(references, related);
    if (locale !== 'en' || isMurlocMode()) {
      const links = [...references.querySelectorAll('a')];
      links.forEach((link, i) => {
        const href = link.getAttribute('href') || '';
        if (locale !== 'en' && href.startsWith('/library/')) link.setAttribute('href', localizePath(href, locale));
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
    if (focus && details.model3d) {
      mountTitanModel(details);
    } else {
      disposeTitanModel();
    }
    if (hasVisual && origin?.width) {
      animation = surface.animate([
        { transform: anchorTransform(origin) }, { transform: 'none' },
      ], flight);
      animation.finished.then(() => {
        if (selected === details) {
          details.refresh?.();
          titanStage?.resize?.();
        }
      }).catch(() => {});
    }
    if (focus && !motion.matches) fade = panel.animate([{ opacity: 0 }, { opacity: 1 }], flight);
    onChange(details.id);
    if (focus) {
      titleActions.replaceChildren();
      const dialogTrigger = loreMore.querySelector('.location-lore-open');
      const hasDialogLore = Boolean(dialogTrigger && !loreMore.hidden && !dialogTrigger.hidden);
      const moreButton = document.createElement('button');
      moreButton.type = 'button';
      moreButton.className = 'location-lore-open';
      moreButton.textContent = label('Read more lore', locale);
      if (hasDialogLore) {
        moreButton.setAttribute('aria-haspopup', 'dialog');
        moreButton.setAttribute('aria-controls', 'location-lore');
      }
      moreButton.addEventListener('click', () => {
        const activeTrigger = loreMore.querySelector('.location-lore-open');
        if (activeTrigger && !loreMore.hidden && !activeTrigger.hidden) {
          activeTrigger.click();
        } else {
          setLoreOpen(true);
          heading.focus({ preventScroll: true });
        }
      });
      titleActions.append(moreButton);
      if (details.openChart) {
        const chartButton = document.createElement('button');
        chartButton.type = 'button';
        chartButton.className = 'celestial-title-chart';
        chartButton.textContent = label(details.openChart.label, locale);
        chartButton.addEventListener('click', () => {
          details.openChart.select();
          if (!actions.querySelector('button')) chartButton.remove();
        });
        titleChartButton = chartButton;
        titleActions.append(chartButton);
      }
      titleActions.hidden = !titleActions.childElementCount;
      titleName.focus({ preventScroll: true });
    } else {
      heading.focus({ preventScroll: true });
    }
  }

  closeButton.addEventListener('click', () => close(true));
  titanInspectBtn?.addEventListener('click', () => launchTitan3DOverlay());
  if (focus) {
    const loreDock = panel.querySelector('.celestial-lore-dock');
    loreToggle.addEventListener('click', () => setLoreOpen(lore.hidden));
    loreClose.addEventListener('click', () => setLoreOpen(false, true));
    panel.addEventListener('pointerdown', event => {
      if (!lore.hidden && loreDock && !loreDock.contains(event.target)) {
        setLoreOpen(false);
      }
    });
  }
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
      if (focus && !lore.hidden) {
        setLoreOpen(false, true);
      } else {
        close(true);
      }
    }
  });

  function refreshLabels() {
    const locale = getLocale();
    panel.setAttribute('aria-label', label('Celestial object details', locale));
    controls.textContent = label('Drag to rotate · Scroll or pinch to zoom', locale);
    relation.querySelector('small').textContent = label('Possible match · Unconfirmed', locale);
    referencesSection.querySelector('h3').textContent = label('Learn more', locale);
    if (focus) {
      closeButton.textContent = label('← Back to Worlds', locale);
      closeButton.setAttribute('aria-label', label('Back to Worlds', locale));
      loreToggle.querySelector('span').textContent = label('Lore', locale);
      loreClose.setAttribute('aria-label', label('Close lore', locale));
      if (titanLabelEl) titanLabelEl.textContent = label('In-game Titan model', locale);
      if (titanHintEl) titanHintEl.textContent = label('Drag to rotate · Scroll to zoom', locale);
      const titanLoadText = titanLoading?.querySelector('span:last-child');
      if (titanLoadText) titanLoadText.textContent = label('Loading 3D Model…', locale);
      const titanInspectText = titanInspectBtn?.querySelector('span');
      if (titanInspectText) titanInspectText.textContent = label('3D Stage', locale);
    } else {
      closeButton.setAttribute('aria-label', label('Close details', locale));
    }
    if (!selected || panel.hidden) return;
    if (selected.model3d) updateTitanCanvasAria(selected, locale);
    const name = label(selected.name, locale);
    const categoryText = label(selected.category, locale);
    const descriptionText = label(selected.description, locale);
    const baseGlobeLabel = locale !== 'en' && celestialUi[locale]?.globe ? celestialUi[locale].globe(name) : `Interactive globe of ${name}`;
    const globeLabel = isMurlocMode() ? murlocize(baseGlobeLabel) : baseGlobeLabel;
    canvas.setAttribute('aria-label', selected.rotatable ? globeLabel : name);
    if (selected.portrait) portrait.alt = name;
    panel.querySelector('.celestial-category').textContent = categoryText;
    heading.textContent = name;
    panel.querySelector('.celestial-description').textContent = descriptionText;
    if (focus) {
      titleKicker.textContent = categoryText;
      titleName.textContent = name;
      titleSummary.textContent = descriptionText;
      const moreBtn = titleActions.querySelector('.location-lore-open');
      if (moreBtn) moreBtn.textContent = label('Read more lore', locale);
      if (titleChartButton && selected.openChart) titleChartButton.textContent = label(selected.openChart.label, locale);
    }
    credit.textContent = selected.illustratedSurface ? label('WoWCosmos · Illustrative surface', locale) : '';
    note.textContent = label(selected.note || '', locale);
    if (selected.comparison) {
      relation.querySelector('p').textContent = label(selected.comparison.copy, locale);
      compare.textContent = label(selected.comparison.label, locale);
    }
    const actionBtn = actions.querySelector('button');
    if (actionBtn && selected.openChart) actionBtn.textContent = label(selected.openChart.label, locale);
  }
  subscribeMurlocMode(refreshLabels);

  return { show, close, refreshLabels, canvas, element: panel, get id() { return selected?.id; } };
}
