import { getLocale, tr } from './i18n.js';
import { sightingDifficulties } from './celestial-sightings-data.js';

const collectionUi = {
  fr: {
    'Hunt rules': 'Règles de la chasse',
    'Close collections': 'Fermer les collections',
    'Can you find them all?': 'Pouvez-vous tous les trouver ?',
    'Solve lore clues and explore the worlds they point to. Recovered ships gather beside Azeroth.': 'Résolvez les indices et explorez les mondes qu’ils désignent. Les vaisseaux retrouvés se rassemblent près d’Azeroth.',
    Sightings: 'Observations',
    'Hunt in The Burning Crusade or any later expansion. Eight starships hide across the cosmos (3 Easy, 2 Medium, 3 Hard), while Uluu and The Vindicaar stay in their fixed places.': 'Cherchez dans Burning Crusade ou toute extension ultérieure. Huit vaisseaux se cachent dans le cosmos (3 Faciles, 2 Moyens, 3 Difficiles), tandis qu’Uluu et le Vindicaar gardent leur emplacement fixe.',
    'Select any silhouette for a lore clue. Explore its world, moon, comet, or distant realm to discover the sighting.': 'Sélectionnez une silhouette pour obtenir un indice. Explorez son monde, sa lune, sa comète ou son royaume lointain pour découvrir l’observation.',
    Easy: 'Facile',
    Medium: 'Moyen',
    Hard: 'Difficile',
    'Special · Fixed': 'Spécial · Fixe',
    'Major world': 'Monde majeur',
    'Plane, rift, moon or Pantheon': 'Plan, faille, lune ou Panthéon',
    'Distant world, comet or invasion point': 'Monde lointain, comète ou point d’invasion',
    'Fixed location': 'Emplacement fixe',
    'Achievement unlocked': 'Haut fait débloqué',
    Achievements: 'Hauts faits',
    'Keeper of the Starways': 'Gardien des routes stellaires',
    'Collection sightings': 'Observations de collection',
    'Show next clue': 'Indice suivant',
    'Read about Hearthstone’s starships': 'Découvrir les vaisseaux de Hearthstone',
    'Discovery sound': 'Son de découverte',
    Sound: 'Son',
    'Restart hunt': 'Recommencer',
    'Undo restart': 'Annuler',
    'Continue the hunt': 'Continuer la chasse',
    'Confirm restart': 'Confirmer la réinitialisation',
    'Start from zero with the same hiding places?': 'Repartir de zéro avec les mêmes cachettes ?',
    'Keep progress': 'Garder la progression',
    'Sighting recorded': 'Observation enregistrée',
    'Dismiss discovery': 'Fermer la notification',
    'Undiscovered sighting': 'Observation non découverte',
    Clues: 'Indices',
    'Select a silhouette for a clue.': 'Sélectionnez une silhouette pour obtenir un indice.',
    'Sound on': 'Son activé',
    'Sound off': 'Son coupé',
    'Keeper of the Starways. All sightings recorded.': 'Gardien des routes stellaires. Toutes les observations sont enregistrées.',
    'Hunt restarted. No sightings recorded.': 'Chasse réinitialisée. Aucune observation enregistrée.',
    'Previous sightings restored.': 'Observations précédentes restaurées.',
    countLabel: (n, total) => `Collections, ${n} sur ${total} enregistrées`,
    clueFor: (n, tier) => tier ? `Afficher l’indice de l’observation ${n} (${tier})` : `Afficher l’indice de l’observation ${n}`,
    openIn: name => `Ouvrir ${name} dans les Collections`,
    recorded: (name, n, total) => `${name} enregistré. ${n} sur ${total} observations trouvées.`,
  },
  es: {
    'Hunt rules': 'Reglas de la caza',
    'Close collections': 'Cerrar colecciones',
    'Can you find them all?': '¿Puedes encontrarlos todos?',
    'Solve lore clues and explore the worlds they point to. Recovered ships gather beside Azeroth.': 'Resuelve las pistas y explora los mundos que señalan. Las naves recuperadas se reúnen junto a Azeroth.',
    Sightings: 'Avistamientos',
    'Hunt in The Burning Crusade or any later expansion. Eight starships hide across the cosmos (3 Easy, 2 Medium, 3 Hard), while Uluu and The Vindicaar stay in their fixed places.': 'Busca en The Burning Crusade o cualquier expansión posterior. Ocho naves se esconden por el cosmos (3 Fáciles, 2 Medias, 3 Difíciles), mientras que Uluu y el Vindicaar permanecen en sus lugares fijos.',
    'Select any silhouette for a lore clue. Explore its world, moon, comet, or distant realm to discover the sighting.': 'Selecciona cualquier silueta para obtener una pista. Explora su mundo, luna, cometa o reino lejano para descubrir el avistamiento.',
    Easy: 'Fácil',
    Medium: 'Medio',
    Hard: 'Difícil',
    'Special · Fixed': 'Especial · Fijo',
    'Major world': 'Mundo principal',
    'Plane, rift, moon or Pantheon': 'Plano, falla, luna o Panteón',
    'Distant world, comet or invasion point': 'Mundo lejano, cometa o punto de invasión',
    'Fixed location': 'Ubicación fija',
    'Achievement unlocked': 'Logro desbloqueado',
    Achievements: 'Logros',
    'Keeper of the Starways': 'Guardián de las rutas estelares',
    'Collection sightings': 'Avistamientos de la colección',
    'Show next clue': 'Siguiente pista',
    'Read about Hearthstone’s starships': 'Leer sobre las naves de Hearthstone',
    'Discovery sound': 'Sonido de descubrimiento',
    Sound: 'Sonido',
    'Restart hunt': 'Reiniciar caza',
    'Undo restart': 'Deshacer reinicio',
    'Continue the hunt': 'Seguir buscando',
    'Confirm restart': 'Confirmar reinicio',
    'Start from zero with the same hiding places?': '¿Empezar de cero con los mismos escondites?',
    'Keep progress': 'Mantener progreso',
    'Sighting recorded': 'Avistamiento registrado',
    'Dismiss discovery': 'Descartar aviso',
    'Undiscovered sighting': 'Avistamiento por descubrir',
    Clues: 'Pistas',
    'Select a silhouette for a clue.': 'Selecciona una silueta para obtener una pista.',
    'Sound on': 'Sonido activado',
    'Sound off': 'Sonido silenciado',
    'Keeper of the Starways. All sightings recorded.': 'Guardián de las rutas estelares. Todos los avistamientos registrados.',
    'Hunt restarted. No sightings recorded.': 'Caza reiniciada. Ningún avistamiento registrado.',
    'Previous sightings restored.': 'Avistamientos anteriores restaurados.',
    countLabel: (n, total) => `Colecciones, ${n} de ${total} registrados`,
    clueFor: (n, tier) => tier ? `Mostrar pista del avistamiento ${n} (${tier})` : `Mostrar pista del avistamiento ${n}`,
    openIn: name => `Abrir ${name} en Colecciones`,
    recorded: (name, n, total) => `${name} registrado. ${n} de ${total} avistamientos encontrados.`,
  },
  de: {
    'Hunt rules': 'Jagdregeln',
    'Close collections': 'Sammlungen schließen',
    'Can you find them all?': 'Kannst du alle finden?',
    'Solve lore clues and explore the worlds they point to. Recovered ships gather beside Azeroth.': 'Löse Hinweise und erkunde die Welten, auf die sie deuten. Gefundene Schiffe versammeln sich neben Azeroth.',
    Sightings: 'Sichtungen',
    'Hunt in The Burning Crusade or any later expansion. Eight starships hide across the cosmos (3 Easy, 2 Medium, 3 Hard), while Uluu and The Vindicaar stay in their fixed places.': 'Suche in The Burning Crusade oder einer späteren Erweiterung. Acht Raumschiffe verstecken sich im Kosmos (3 Leicht, 2 Mittel, 3 Schwer), während Uluu und die Vindikaar an ihren festen Orten bleiben.',
    'Select any silhouette for a lore clue. Explore its world, moon, comet, or distant realm to discover the sighting.': 'Wähle eine Silhouette für einen Hinweis. Erkunde ihre Welt, ihren Mond, Kometen oder ein fernes Reich.',
    Easy: 'Leicht',
    Medium: 'Mittel',
    Hard: 'Schwer',
    'Special · Fixed': 'Spezial · Fest',
    'Major world': 'Hauptwelt',
    'Plane, rift, moon or Pantheon': 'Ebene, Riss, Mond oder Pantheon',
    'Distant world, comet or invasion point': 'Ferne Welt, Komet oder Invasionspunkt',
    'Fixed location': 'Fester Ort',
    'Achievement unlocked': 'Erfolg freigeschaltet',
    Achievements: 'Erfolge',
    'Keeper of the Starways': 'Hüter der Sternenpfade',
    'Collection sightings': 'Sammlungssichtungen',
    'Show next clue': 'Nächster Hinweis',
    'Read about Hearthstone’s starships': 'Über Hearthstones Raumschiffe lesen',
    'Discovery sound': 'Entdeckungsklang',
    Sound: 'Ton',
    'Restart hunt': 'Jagd neu starten',
    'Undo restart': 'Rückgängig',
    'Continue the hunt': 'Jagd fortsetzen',
    'Confirm restart': 'Neustart bestätigen',
    'Start from zero with the same hiding places?': 'Mit denselben Verstecken von vorn beginnen?',
    'Keep progress': 'Fortschritt behalten',
    'Sighting recorded': 'Sichtung aufgezeichnet',
    'Dismiss discovery': 'Hinweis schließen',
    'Undiscovered sighting': 'Unentdeckte Sichtung',
    Clues: 'Hinweise',
    'Select a silhouette for a clue.': 'Wähle eine Silhouette für einen Hinweis.',
    'Sound on': 'Ton an',
    'Sound off': 'Ton aus',
    'Keeper of the Starways. All sightings recorded.': 'Hüter der Sternenpfade. Alle Sichtungen aufgezeichnet.',
    'Hunt restarted. No sightings recorded.': 'Jagd neu gestartet. Keine Sichtungen aufgezeichnet.',
    'Previous sightings restored.': 'Vorherige Sichtungen wiederhergestellt.',
    countLabel: (n, total) => `Sammlungen, ${n} von ${total} aufgezeichnet`,
    clueFor: (n, tier) => tier ? `Hinweis für Sichtung ${n} anzeigen (${tier})` : `Hinweis für Sichtung ${n} anzeigen`,
    openIn: name => `${name} in Sammlungen öffnen`,
    recorded: (name, n, total) => `${name} aufgezeichnet. ${n} von ${total} Sichtungen gefunden.`,
  },
  it: {
    'Hunt rules': 'Regole della caccia',
    'Close collections': 'Chiudi collezioni',
    'Can you find them all?': 'Riesci a trovarle tutte?',
    'Solve lore clues and explore the worlds they point to. Recovered ships gather beside Azeroth.': 'Risolvi gli indizi ed esplora i mondi indicati. Le navi recuperate si radunano accanto ad Azeroth.',
    Sightings: 'Avistamenti',
    'Hunt in The Burning Crusade or any later expansion. Eight starships hide across the cosmos (3 Easy, 2 Medium, 3 Hard), while Uluu and The Vindicaar stay in their fixed places.': 'Cerca in The Burning Crusade o in qualsiasi espansione successiva. Otto astronavi si nascondono nel cosmo (3 Facili, 2 Medie, 3 Difficili), mentre Uluu e la Vindicaar restano nei loro luoghi fissi.',
    'Select any silhouette for a lore clue. Explore its world, moon, comet, or distant realm to discover the sighting.': 'Seleziona una sagoma per un indizio. Esplora il suo mondo, luna, cometa o reame lontano per scoprire l’avvistamento.',
    Easy: 'Facile',
    Medium: 'Medio',
    Hard: 'Difficile',
    'Special · Fixed': 'Speciale · Fisso',
    'Major world': 'Mondo principale',
    'Plane, rift, moon or Pantheon': 'Piano, fenditura, luna o Pantheon',
    'Distant world, comet or invasion point': 'Mondo lontano, cometa o punto d’invasione',
    'Fixed location': 'Posizione fissa',
    'Achievement unlocked': 'Impresa sbloccata',
    Achievements: 'Imprese',
    'Keeper of the Starways': 'Custode delle Vie Stellari',
    'Collection sightings': 'Avvistamenti della collezione',
    'Show next clue': 'Prossimo indizio',
    'Read about Hearthstone’s starships': 'Scopri le astronavi di Hearthstone',
    'Discovery sound': 'Suono di scoperta',
    Sound: 'Audio',
    'Restart hunt': 'Ricomincia caccia',
    'Undo restart': 'Annulla',
    'Continue the hunt': 'Continua la caccia',
    'Confirm restart': 'Conferma riavvio',
    'Start from zero with the same hiding places?': 'Ricominciare da zero con gli stessi nascondigli?',
    'Keep progress': 'Mantieni progressi',
    'Sighting recorded': 'Avvistamento registrato',
    'Dismiss discovery': 'Chiudi avviso',
    'Undiscovered sighting': 'Avvistamento non scoperto',
    Clues: 'Indizi',
    'Select a silhouette for a clue.': 'Seleziona una sagoma per un indizio.',
    'Sound on': 'Audio attivo',
    'Sound off': 'Audio disattivo',
    'Keeper of the Starways. All sightings recorded.': 'Custode delle Vie Stellari. Tutti gli avvistamenti registrati.',
    'Hunt restarted. No sightings recorded.': 'Caccia riavviata. Nessun avvistamento registrato.',
    'Previous sightings restored.': 'Avvistamenti precedenti ripristinati.',
    countLabel: (n, total) => `Collezioni, ${n} su ${total} registrati`,
    clueFor: (n, tier) => tier ? `Mostra indizio per l’avvistamento ${n} (${tier})` : `Mostra indizio per l’avvistamento ${n}`,
    openIn: name => `Apri ${name} nelle Collezioni`,
    recorded: (name, n, total) => `${name} registrato. ${n} su ${total} avvistamenti trovati.`,
  },
};

function label(text, locale = getLocale()) {
  if (!text || !locale || locale === 'en') return text;
  const translated = tr(text, locale);
  if (translated !== text) return translated;
  return collectionUi[locale]?.[text] || text;
}

const bookIcon = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.5h13a2 2 0 0 1 2 2v13H6a2 2 0 0 1-2-2v-13Zm0 13a2 2 0 0 1 2-2h13m-8-8 .7 2.2 2.3.8-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.8.7-2.2Z"/></svg>`;

const awardIcon = `<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="50" r="32" stroke-width="1" stroke-dasharray="2 6"/><ellipse cx="50" cy="50" rx="48" ry="16" transform="rotate(-30 50 50)" stroke-width="1.3"/><ellipse cx="50" cy="50" rx="48" ry="16" transform="rotate(30 50 50)" stroke-width="1.3"/><path d="M50 23l6 21 21 6-21 6-6 21-6-21-21-6 21-6 6-21Z" stroke-width="2"/><path d="M50 40v20m-10-10h20" stroke-width="1.2"/></svg>`;

function artwork(entry, defer = false) {
  const art = document.createElement('span');
  art.className = 'collection-art';
  if (entry.art) {
    const image = document.createElement('img');
    image.src = entry.art;
    image.alt = '';
    image.decoding = 'async';
    if (defer) image.loading = 'lazy';
    art.append(image);
  } else {
    art.innerHTML = bookIcon;
  }
  return art;
}

export function createCollectionBook({
  entries, getProgress, playSound, getClue, nextSighting, openHunt, openAchievements, restart, undoRestart, canUndoRestart,
  getSoundEnabled = () => true, setSoundEnabled = () => {},
}) {
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const launchers = [...document.querySelectorAll('.collection-launch')];
  const dialog = document.createElement('dialog');
  dialog.className = 'collection-book';
  dialog.id = 'collection-book';
  dialog.setAttribute('aria-labelledby', 'collection-title');
  dialog.setAttribute('aria-describedby', 'collection-intro');
  dialog.innerHTML = `
    <header class="collection-hero">
      <div class="collection-hero-actions">
        <button class="collection-rules-toggle" type="button" aria-label="${label('Hunt rules')}" aria-controls="collection-rules" aria-expanded="false"><span aria-hidden="true">ⓘ</span></button>
        <form method="dialog"><button class="collection-close" type="submit" aria-label="${label('Close collections')}" autofocus>×</button></form>
      </div>
      <span class="collection-hero-icon">${bookIcon}</span>
      <h2 id="collection-title">${label('Can you find them all?')}</h2>
      <p id="collection-intro">${label('Solve lore clues and explore the worlds they point to. Recovered ships gather beside Azeroth.')}</p>
      <div class="collection-hero-controls">
        <div class="collection-progress">
          <label for="collection-progress">${label('Sightings')}</label>
          <output for="collection-progress"></output>
          <progress id="collection-progress" max="${entries.length}" value="0"></progress>
        </div>
      </div>
      <div id="collection-rules" class="collection-rules" hidden>
        <h3>${label('Hunt rules')}</h3>
        <p>${label('Hunt in The Burning Crusade or any later expansion. Eight starships hide across the cosmos (3 Easy, 2 Medium, 3 Hard), while Uluu and The Vindicaar stay in their fixed places.')}</p>
        <p>${label('Select any silhouette for a lore clue. Explore its world, moon, comet, or distant realm to discover the sighting.')}</p>
      </div>
    </header>
    <div class="collection-achievement" hidden>
      <div class="collection-achievement-crest">${awardIcon}</div>
      <div><p>${label('Achievement unlocked')}</p><h3>${label('Keeper of the Starways')}</h3></div>
      <div class="collection-rings" aria-hidden="true"><i></i><i></i><i></i></div>
    </div>
    <div class="collection-pages">
      <section class="collection-detail" aria-labelledby="collection-detail-title">
        <div class="collection-detail-art"></div>
        <div class="collection-detail-copy" aria-live="polite">
          <div class="collection-detail-meta" hidden>
            <span class="collection-tier"></span>
            <span class="collection-scope"></span>
          </div>
          <p class="collection-category"></p>
          <h3 id="collection-detail-title"></h3>
          <p class="collection-description"></p>
        </div>
      </section>
      <ul class="collection-slots" aria-label="${label('Collection sightings')}"></ul>
    </div>
    <footer class="collection-footer">
      <button class="collection-button collection-next-clue" type="button">${label('Show next clue')}</button>
      <button class="collection-button collection-achievements" type="button" ${openAchievements ? '' : 'hidden'}>${label('Achievements')}</button>
      <a class="collection-source" href="https://hearthstone.wiki.gg/wiki/Starship#Starships" target="_blank" rel="noopener noreferrer" hidden>${label('Read about Hearthstone’s starships')} ↗</a>
      <button class="collection-button collection-sound" type="button" aria-label="${label('Discovery sound')}" aria-pressed="true">
        <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h3l4-3v10l-4-3H3z"/><path class="collection-sound-waves" d="M13 8a3 3 0 0 1 0 4m2-6a6 6 0 0 1 0 8"/><path class="collection-sound-slash" d="m13 8 4 4m0-4-4 4"/></svg>
        ${label('Sound')}
      </button>
      <button class="collection-button collection-restart" type="button" aria-controls="collection-restart-confirm" aria-expanded="false" hidden>${label('Restart hunt')}</button>
      <button class="collection-button collection-undo" type="button" hidden>${label('Undo restart')}</button>
      <button class="collection-button collection-continue" type="button">${label('Continue the hunt')} <span aria-hidden="true">→</span></button>
      <div id="collection-restart-confirm" class="collection-restart-confirm" role="group" aria-label="${label('Confirm restart')}" hidden>
        <p>${label('Start from zero with the same hiding places?')}</p>
        <button class="collection-button collection-cancel-restart" type="button">${label('Keep progress')}</button>
        <button class="collection-button collection-confirm-restart" type="button">${label('Restart hunt')}</button>
      </div>
    </footer>`;

  const close = dialog.querySelector('.collection-close');
  const continueHunt = dialog.querySelector('.collection-continue');
  const counter = dialog.querySelector('output');
  const progress = dialog.querySelector('progress');
  const slots = dialog.querySelector('.collection-slots');
  const detail = dialog.querySelector('.collection-detail');
  const detailArt = dialog.querySelector('.collection-detail-art');
  const detailMeta = dialog.querySelector('.collection-detail-meta');
  const detailTier = dialog.querySelector('.collection-detail-meta .collection-tier');
  const detailScope = dialog.querySelector('.collection-detail-meta .collection-scope');
  const detailTitle = dialog.querySelector('#collection-detail-title');
  const category = dialog.querySelector('.collection-category');
  const description = dialog.querySelector('.collection-description');
  const nextClue = dialog.querySelector('.collection-next-clue');
  const rules = dialog.querySelector('#collection-rules');
  const rulesToggle = dialog.querySelector('.collection-rules-toggle');
  const restartButton = dialog.querySelector('.collection-restart');
  const undoButton = dialog.querySelector('.collection-undo');
  const restartConfirm = dialog.querySelector('.collection-restart-confirm');
  const cancelRestart = dialog.querySelector('.collection-cancel-restart');
  const soundButton = dialog.querySelector('.collection-sound');
  const achievement = dialog.querySelector('.collection-achievement');
  const sourceLink = dialog.querySelector('.collection-source');

  const live = document.createElement('p');
  live.className = 'collection-live';
  live.setAttribute('role', 'status');
  live.setAttribute('aria-atomic', 'true');

  const toast = document.createElement('aside');
  toast.className = 'collection-toast';
  toast.hidden = true;
  toast.innerHTML = `<div class="collection-toast-art"></div>
    <div class="collection-toast-copy">
      <p>${label('Sighting recorded')}</p>
      <button class="collection-toast-open" type="button"></button>
      <button class="collection-toast-hunt" type="button" hidden>${label('Continue the hunt')} <span aria-hidden="true">→</span></button>
    </div>
    <button class="collection-toast-dismiss" type="button" aria-label="${label('Dismiss discovery')}">×</button>`;
  const toastOpen = toast.querySelector('.collection-toast-open');
  const toastHunt = toast.querySelector('.collection-toast-hunt');
  const toastArt = toast.querySelector('.collection-toast-art');

  const modalLive = live.cloneNode();
  dialog.append(modalLive);
  document.body.append(dialog, live, toast);

  let opener;
  let continuing = false;
  let selected;
  let toastTimer;
  let toastAnimation;
  let toastEntry;
  const tiles = new Map();

  for (const entry of entries) {
    const item = document.createElement('li');
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'collection-slot';
    if (entry.difficulty) tile.dataset.difficulty = entry.difficulty;
    tile.style.setProperty('--sighting', entry.accent || 'var(--chrome-focus)');
    const tierBadge = document.createElement('span');
    tierBadge.className = 'collection-tier';
    if (entry.difficulty) tierBadge.dataset.difficulty = entry.difficulty;
    const caption = document.createElement('span');
    caption.className = 'collection-slot-caption';
    tile.append(tierBadge, artwork(entry, true), caption);
    tile.addEventListener('click', () => {
      select(entry.id);
      detail.scrollIntoView({ block: 'nearest' });
    });

    item.append(tile);
    slots.append(item);
    tiles.set(entry.id, { tile, tierBadge, caption });
  }

  function select(id, collected = new Set(getProgress())) {
    selected = id;
    const locale = getLocale();
    const entry = byId.get(id);
    const known = collected.has(id) && entry;
    const tier = entry?.difficulty ? sightingDifficulties[entry.difficulty] : null;
    detail.style.setProperty('--sighting', known?.accent || 'var(--chrome-focus)');
    detail.toggleAttribute('data-known', Boolean(known));
    detailArt.replaceChildren();
    if (known) detailArt.append(artwork(known));
    else detailArt.innerHTML = awardIcon;
    detailMeta.hidden = !tier;
    if (tier) {
      detailTier.dataset.difficulty = entry.difficulty;
      detailTier.textContent = label(tier.label, locale);
      detailScope.hidden = Boolean(known);
      detailScope.textContent = known ? '' : label(tier.scope, locale);
    }
    category.hidden = !known?.category;
    category.textContent = known?.category ? label(known.category, locale) : '';
    detailTitle.textContent = known?.name ? label(known.name, locale) : label(entry ? 'Undiscovered sighting' : 'Clues', locale);
    description.textContent = known?.description ? label(known.description, locale) : (entry ? label(getClue(id), locale) : label('Select a silhouette for a clue.', locale));
    for (const [tileId, { tile }] of tiles) tile.setAttribute('aria-pressed', String(tileId === id));
  }

  function showRestartConfirmation(show) {
    restartConfirm.hidden = !show;
    restartButton.setAttribute('aria-expanded', String(show));
  }

  function refresh() {
    const locale = getLocale();
    const ui = collectionUi[locale];
    const collected = new Set(getProgress().filter(id => byId.has(id)));
    const complete = collected.size === entries.length;
    if (toastEntry && !collected.has(toastEntry)) hideToast();
    counter.textContent = `${collected.size} / ${entries.length}`;
    progress.value = collected.size;
    nextClue.hidden = complete;
    restartButton.hidden = !collected.size;
    undoButton.hidden = !canUndoRestart();
    if (!collected.size) showRestartConfirmation(false);
    const launcherAria = ui?.countLabel ? ui.countLabel(collected.size, entries.length) : `Collections, ${collected.size} of ${entries.length} recorded`;
    for (const launcher of launchers) {
      const count = launcher.querySelector('.collection-count');
      count.textContent = collected.size;
      count.hidden = collected.size === 0;
      launcher.setAttribute('aria-label', launcherAria);
      launcher.toggleAttribute('data-complete', complete);
    }
    for (const [index, entry] of entries.entries()) {
      const { tile, tierBadge, caption } = tiles.get(entry.id);
      const known = collected.has(entry.id);
      const name = label(entry.name, locale);
      const tier = entry.difficulty ? sightingDifficulties[entry.difficulty] : null;
      const tierText = tier ? label(tier.label, locale) : '';
      tierBadge.hidden = !tierText;
      tierBadge.textContent = tierText;
      tile.toggleAttribute('data-found', known);
      caption.hidden = !known;
      caption.textContent = known ? name : '';
      tile.setAttribute('aria-label', known
        ? (tierText ? `${name} · ${tierText}` : name)
        : (ui?.clueFor ? ui.clueFor(index + 1, tierText) : (tierText ? `Show clue for sighting ${index + 1} (${tierText})` : `Show clue for sighting ${index + 1}`)));
    }
    const shown = selected ?? [...collected].at(-1);
    if (shown !== selected || !detailArt.hasChildNodes() || detail.hasAttribute('data-known') !== collected.has(shown)) {
      select(shown, collected);
    }
    const soundEnabled = getSoundEnabled();
    soundButton.setAttribute('aria-pressed', String(soundEnabled));
    soundButton.title = label(soundEnabled ? 'Sound on' : 'Sound off', locale);
    sourceLink.hidden = !complete;
    achievement.hidden = !complete;
  }

  function hideToast() {
    clearTimeout(toastTimer);
    toastAnimation?.cancel();
    toast.hidden = true;
  }

  function open(trigger, id) {
    refresh();
    if (id && getProgress().includes(id)) select(id);
    hideToast();
    if (dialog.open) return;
    rules.hidden = true;
    rulesToggle.setAttribute('aria-expanded', 'false');
    showRestartConfirmation(false);
    opener = trigger;
    dialog.showModal();
    dialog.scrollTop = 0;
    close.focus({ preventScroll: true });
  }

  function showToast(entry) {
    const locale = getLocale();
    const ui = collectionUi[locale];
    const name = label(entry.name, locale);
    toastEntry = entry.id;
    toast.style.setProperty('--sighting', entry.accent || 'var(--chrome-focus)');
    toastArt.replaceChildren(artwork(entry));
    toastOpen.textContent = name;
    toastOpen.setAttribute('aria-label', ui?.openIn ? ui.openIn(name) : `Open ${name} in Collections`);
    toastHunt.hidden = !openHunt;
    toast.hidden = false;
    toastAnimation?.cancel();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      toastAnimation = toast.animate([{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }],
        { duration: 360, easing: 'cubic-bezier(.16, .71, .3, 1)' });
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (!toast.matches(':hover, :focus-within')) hideToast();
    }, 4800);
  }

  function discovered(id, { first, complete, trigger } = {}) {
    const entry = byId.get(id);
    if (!entry) return;
    refresh();
    playSound?.(complete ? 'complete' : 'discover');
    if (first || complete || dialog.open) {
      open(trigger, id);
      const { tile } = tiles.get(id);
      tile.classList.remove('collection-discovered');
      requestAnimationFrame(() => tile.classList.add('collection-discovered'));
      if (complete) {
        achievement.classList.remove('collection-earned');
        requestAnimationFrame(() => achievement.classList.add('collection-earned'));
      }
    } else showToast(entry);
    const locale = getLocale();
    const ui = collectionUi[locale];
    const name = label(entry.name, locale);
    const status = dialog.open ? modalLive : live;
    status.textContent = complete
      ? label('Keeper of the Starways. All sightings recorded.', locale)
      : (ui?.recorded ? ui.recorded(name, progress.value, entries.length) : `${name} recorded. ${progress.value} of ${entries.length} sightings found.`);
  }

  for (const launcher of launchers) launcher.addEventListener('click', () => open(launcher));
  dialog.addEventListener('close', () => {
    achievement.classList.remove('collection-earned');
    for (const { tile } of tiles.values()) tile.classList.remove('collection-discovered');
    if (continuing) {
      continuing = false;
      return;
    }
    if (opener?.isConnected && opener.getClientRects().length && !opener.disabled && !opener.closest('[inert]')) {
      opener.focus({ preventScroll: true });
    } else {
      launchers.find(button => button.getClientRects().length)?.focus({ preventScroll: true });
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
  toastOpen.addEventListener('click', () => open(undefined, toastEntry));
  function goToHunt() {
    hideToast();
    if (dialog.open) {
      continuing = true;
      opener = undefined;
      dialog.close();
    }
    openHunt?.();
  }
  continueHunt.addEventListener('click', goToHunt);
  toastHunt.addEventListener('click', goToHunt);
  dialog.querySelector('.collection-achievements')?.addEventListener('click', () => {
    if (dialog.open) {
      continuing = true;
      opener = undefined;
      dialog.close();
    }
    openAchievements?.();
  });
  toast.querySelector('.collection-toast-dismiss').addEventListener('click', () => {
    hideToast();
    launchers.find(button => button.getClientRects().length)?.focus({ preventScroll: true });
  });
  function scheduleToastDismiss() {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (!toast.matches(':hover, :focus-within')) hideToast();
    }, 2200);
  }
  toast.addEventListener('pointerleave', scheduleToastDismiss);
  toast.addEventListener('focusout', scheduleToastDismiss);
  soundButton.addEventListener('click', () => {
    setSoundEnabled(!getSoundEnabled());
    refresh();
  });
  rulesToggle.addEventListener('click', () => {
    rules.hidden = !rules.hidden;
    rulesToggle.setAttribute('aria-expanded', String(!rules.hidden));
  });
  nextClue.addEventListener('click', () => {
    const next = nextSighting(selected);
    if (!next) return;
    select(next);
    detail.scrollIntoView({ block: 'nearest' });
  });
  restartButton.addEventListener('click', () => {
    showRestartConfirmation(restartConfirm.hidden);
    if (!restartConfirm.hidden) cancelRestart.focus();
  });
  cancelRestart.addEventListener('click', () => {
    showRestartConfirmation(false);
    restartButton.focus();
  });
  dialog.querySelector('.collection-confirm-restart').addEventListener('click', () => {
    showRestartConfirmation(false);
    selected = undefined;
    restart();
    modalLive.textContent = label('Hunt restarted. No sightings recorded.');
    continueHunt.focus();
  });
  undoButton.addEventListener('click', () => {
    undoRestart();
    modalLive.textContent = label('Previous sightings restored.');
    restartButton.focus();
  });

  function dismiss() {
    clearTimeout(toastTimer);
    toast.hidden = true;
    delete toast.dataset.visible;
    if (dialog.open) dialog.close();
  }

  refresh();
  return { open, discovered, refresh, dismiss };
}
