import { getLocale, tr } from './i18n.js';
import { isMurlocMode, murlocize, subscribeMurlocMode } from './murloc-mode.js';
import { addWorldsBrowser } from './worlds-browser.js';
import { atlasNavigationUrl, atlasRoute } from './atlas-url.js';
import { azerothSkyEvents } from './azeroth-sky-events.js';
import { hasCosmicPreview, drawCosmicPreview } from './cosmic-previews.js';
import { createUnknownNetherBodies, outlandBlueBody, outlandBlueId } from './nether-worlds.js';
import { azerothSunEntry, isCelestialDestination, twistingNetherEntry } from './celestial-catalog.js';
import { createCelestialDetail } from './celestial-detail.js';
import { createSightingMarkers } from './celestial-sightings-markers.js';
import { addWorldsComets, cometLayout } from './worlds-comets.js';
import { drawMardumSighting, drawWorldsSky } from './worlds-sky.js';
import { distantWorldCatalog } from './distant-world-catalog.js';
import { distantWorldPlacements } from './distant-world-placements.js';
import { addEverdrifter, everdrifter } from './worlds-everdrifter.js';
import { hasDistantWorldSurface, loadDistantWorldSurface, loadDistantWorldThumbnails, paintDistantWorld } from './distant-world-preview.js';
import { loadOrbTexture } from './orb-textures.js';
import { createMoonInspector, drawMoon, loadMoonSurface } from './moon-surface.js';
import { drawMapFragments } from './worlds-fragments.js';
import { hasElementalPreviewEffect } from './elemental-preview-effects.js';
import { attachInvasionSurface, legionInvasionCharts } from './legion-invasions.js';
import { addTitanAtlas, pantheon, titanLayout } from './titan-atlas.js';
import { drawWorldConnections, projectWorldLayout, worldCameraDistance, worldDepthIndex } from './worlds-camera.js';
import { worldSkyRecord } from './worlds-sky-catalog.js';
import { addStellarLayout, paintStellarFocus, stellarLayout } from './worlds-stellar-layout.js';

const worldsUi = {
  fr: {
    'The worldsoul': 'L’âme-monde',
    'Shattered Draenor': 'Draenor brisée',
    'Draenei homeworld': 'Monde natal des draeneï',
    'Legion prison world': 'Monde-prison de la Légion',
    'Priest Order Hall': 'Domaine de classe des prêtres',
    'The Shattered Abyss': 'L’Abîme brisé',
    'Timeways · Tanaris': 'Voies temporelles · Tanaris',
    'Above Stormheim': 'Au-dessus de Tornheim',
    'Helya’s realm': 'Royaume d’Helya',
    'Elemental Plane of Fire': 'Plan élémentaire du Feu',
    'Elemental Plane of Water': 'Plan élémentaire de l’Eau',
    'Zephras Isle · Plane of Air': 'Île Zéphras · Plan de l’Air',
    'Elemental Plane of Air': 'Plan élémentaire de l’Air',
    'Elemental Plane of Earth': 'Plan élémentaire de la Terre',
    'Shattered homeworld': 'Monde natal brisé',
    'Ulduar Observatory': 'Observatoire d’Ulduar',
    'Terrestrial Watchtower · Halls of Lightning': 'Tour de guet terrestre · Salles de Foudre',
    'Close observatory': 'Fermer l’observatoire',
    'Open full Ulduar hologram image in a new tab': 'Ouvrir l’hologramme d’Ulduar dans un nouvel onglet',
    'The three large bodies around Azeroth’s projection are unidentified. Their orbits are unknown.': 'Les trois grands corps autour de la projection d’Azeroth ne sont pas identifiés. Leurs orbites sont inconnues.',
    'Unidentified bodies in the display': 'Corps non identifiés dans l’affichage',
    'Pale green body': 'Corps vert pâle',
    'Violet ringed body': 'Corps annelé violet',
    'Blue ringed body': 'Corps annelé bleu',
    'Open full celestial display image in a new tab': 'Ouvrir l’affichage céleste dans un nouvel onglet',
    'In this separate display, four large globes and several smaller bodies hang beneath a field of constellations. Their identities and relationship to Azeroth are unknown.': 'Dans cet affichage séparé, quatre grands globes et plusieurs corps plus petits flottent sous un champ de constellations. Leurs identités et leur lien avec Azeroth sont inconnus.',
    'Open Caverns of Time sky image': 'Ouvrir l’image du ciel des Grottes du temps',
    'The Caverns of Time sky shows several bodies, including a ringed one. Their names are unknown.': 'Le ciel des Grottes du temps montre plusieurs corps, dont un muni d’anneaux. Leurs noms sont inconnus.',
    'Find Ulduar in The Storm Peaks': 'Trouver Ulduar aux Pics Foudroyés',
    'Terrestrial Watchtower': 'Tour de guet terrestre',
    'Blizzard’s dungeon guide': 'Guide des donjons de Blizzard',
    Sun: 'Soleil',
    'Sun lore': 'Histoire du Soleil',
    'Cosmic realm': 'Royaume cosmique',
    'Star of Azeroth': 'Étoile d’Azeroth',
    'Worlds overlays': 'Couches des mondes',
    'Map tools': 'Outils de carte',
    'Legion Invasion Point': 'Point d’invasion de la Légion',
    'Legion invasion point': 'Point d’invasion de la Légion',
    'The globe wraps the visible side around both hemispheres.': 'Le globe enveloppe le côté visible sur les deux hémisphères.',
    'Record sighting': 'Enregistrer l’observation',
    'Explore Elunaria’s approach': 'Explorer l’approche d’Élunaria',
    'Open the map': 'Ouvrir la carte',
    'Great Dark Beyond. Use arrow keys to orbit, plus or minus to zoom, and Home to reset.': 'La Grande Ténèbre de l’Au-delà. Utilisez les flèches pour orbiter, + ou − pour zoomer et Origine pour réinitialiser.',
    'Shadowmoon omens': 'Présages d’Ombrelune',
    'Read Draenor’s Shadowmoon omens': 'Lire les présages d’Ombrelune de Draenor',
    'Close Cosmic Forces': 'Fermer les Forces cosmiques',
    'Select a force or element to explore its connections.': 'Sélectionnez une force ou un élément pour explorer ses liens.',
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
    '← Back to worlds': '← Retour aux mondes',
    'Bring the moons together': 'Rapprocher les lunes',
    'Read about “The Embrace”': 'Lire sur « L’Étreinte »',
    'The Embrace': 'L’Étreinte',
    'The red moon': 'La lune rouge',
    '3D Cosmos': 'Cosmos 3D',
    'Flat view': 'Vue plane',
    'Switch between exploded 3D cosmos and flat star chart': 'Basculer entre le cosmos 3D éclaté et la carte plane',
  },
  es: {
    'The worldsoul': 'El alma del mundo',
    'Shattered Draenor': 'Draenor fragmentado',
    'Draenei homeworld': 'Mundo natal draenei',
    'Legion prison world': 'Mundo prisión de la Legión',
    'Priest Order Hall': 'Sede de clase de Sacerdote',
    'The Shattered Abyss': 'El Abismo Quebrado',
    'Timeways · Tanaris': 'Sendas del Tiempo · Tanaris',
    'Above Stormheim': 'Sobre Tormenheim',
    'Helya’s realm': 'Reino de Helya',
    'Elemental Plane of Fire': 'Plano elemental del Fuego',
    'Elemental Plane of Water': 'Plano elemental del Agua',
    'Zephras Isle · Plane of Air': 'Isla Zefras · Plano del Aire',
    'Elemental Plane of Air': 'Plano elemental del Aire',
    'Elemental Plane of Earth': 'Plano elemental de la Tierra',
    'Shattered homeworld': 'Mundo natal fragmentado',
    'Ulduar Observatory': 'Observatorio de Ulduar',
    'Terrestrial Watchtower · Halls of Lightning': 'Atalaya Terrestre · Cámaras de Relámpagos',
    'Close observatory': 'Cerrar observatorio',
    'Open full Ulduar hologram image in a new tab': 'Abrir imagen completa del holograma de Ulduar en una nueva pestaña',
    'The three large bodies around Azeroth’s projection are unidentified. Their orbits are unknown.': 'Los tres grandes cuerpos alrededor de la proyección de Azeroth no están identificados. Sus órbitas son desconocidas.',
    'Unidentified bodies in the display': 'Cuerpos no identificados en la exhibición',
    'Pale green body': 'Cuerpo verde pálido',
    'Violet ringed body': 'Cuerpo violeta con anillos',
    'Blue ringed body': 'Cuerpo azul con anillos',
    'Open full celestial display image in a new tab': 'Abrir imagen completa del cielo en una nueva pestaña',
    'In this separate display, four large globes and several smaller bodies hang beneath a field of constellations. Their identities and relationship to Azeroth are unknown.': 'En esta exhibición aparte, cuatro grandes globos y varios cuerpos menores flotan bajo un campo de constelaciones. Se desconocen sus identidades y relación con Azeroth.',
    'Open Caverns of Time sky image': 'Abrir imagen del cielo de las Cavernas del Tiempo',
    'The Caverns of Time sky shows several bodies, including a ringed one. Their names are unknown.': 'El cielo de las Cavernas del Tiempo muestra varios cuerpos, incluido uno con anillos. Sus nombres son desconocidos.',
    'Find Ulduar in The Storm Peaks': 'Buscar Ulduar en Las Cumbres Tormentosas',
    'Terrestrial Watchtower': 'Atalaya Terrestre',
    'Blizzard’s dungeon guide': 'Guía de mazmorras de Blizzard',
    Sun: 'Sol',
    'Sun lore': 'Historia del Sol',
    'Cosmic realm': 'Reino cósmico',
    'Star of Azeroth': 'Estrella de Azeroth',
    'Worlds overlays': 'Capas de mundos',
    'Map tools': 'Herramientas del mapa',
    'Legion Invasion Point': 'Punto de invasión de la Legión',
    'Legion invasion point': 'Punto de invasión de la Legión',
    'The globe wraps the visible side around both hemispheres.': 'El globo envuelve el lado visible en ambos hemisferios.',
    'Record sighting': 'Registrar avistamiento',
    'Explore Elunaria’s approach': 'Explorar la aproximación a Elunaria',
    'Open the map': 'Abrir el mapa',
    'Great Dark Beyond. Use arrow keys to orbit, plus or minus to zoom, and Home to reset.': 'La Gran Oscuridad del Más Allá. Usa las flechas para orbitar, + o − para hacer zoom e Inicio para restablecer.',
    'Shadowmoon omens': 'Presagios Sombraluna',
    'Read Draenor’s Shadowmoon omens': 'Leer los presagios Sombraluna de Draenor',
    'Close Cosmic Forces': 'Cerrar Fuerzas cósmicas',
    'Select a force or element to explore its connections.': 'Selecciona una fuerza o elemento para explorar sus conexiones.',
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
    '← Back to worlds': '← Volver a los mundos',
    'Bring the moons together': 'Acercar las lunas',
    'Read about “The Embrace”': 'Leer sobre «El Abrazo»',
    'The Embrace': 'El Abrazo',
    'The red moon': 'La luna roja',
    '3D Cosmos': 'Cosmos 3D',
    'Flat view': 'Vista plana',
    'Switch between exploded 3D cosmos and flat star chart': 'Cambiar entre el cosmos 3D expandido y el mapa plano',
  },
  de: {
    'The worldsoul': 'Die Weltenseele',
    'Shattered Draenor': 'Zerschmettertes Draenor',
    'Draenei homeworld': 'Heimatwelt der Draenei',
    'Legion prison world': 'Gefängniswelt der Legion',
    'Priest Order Hall': 'Ordenshalle der Priester',
    'The Shattered Abyss': 'Der Zersplitterte Abgrund',
    'Timeways · Tanaris': 'Zeitwege · Tanaris',
    'Above Stormheim': 'Über Sturmheim',
    'Helya’s realm': 'Helyas Reich',
    'Elemental Plane of Fire': 'Elementarebene des Feuers',
    'Elemental Plane of Water': 'Elementarebene des Wassers',
    'Zephras Isle · Plane of Air': 'Insel Zephras · Ebene der Luft',
    'Elemental Plane of Air': 'Elementarebene der Luft',
    'Elemental Plane of Earth': 'Elementarebene der Erde',
    'Shattered homeworld': 'Zerschmetterte Heimatwelt',
    'Ulduar Observatory': 'Observatorium von Ulduar',
    'Terrestrial Watchtower · Halls of Lightning': 'Irdischer Wachturm · Hallen der Blitze',
    'Close observatory': 'Observatorium schließen',
    'Open full Ulduar hologram image in a new tab': 'Vollständiges Ulduar-Hologramm in neuem Tab öffnen',
    'The three large bodies around Azeroth’s projection are unidentified. Their orbits are unknown.': 'Die drei großen Körper um Azeroths Projektion sind nicht identifiziert. Ihre Umlaufbahnen sind unbekannt.',
    'Unidentified bodies in the display': 'Unbekannte Körper in der Darstellung',
    'Pale green body': 'Blassgrüner Körper',
    'Violet ringed body': 'Violetter beringter Körper',
    'Blue ringed body': 'Blauer beringter Körper',
    'Open full celestial display image in a new tab': 'Vollständige Himmelsdarstellung in neuem Tab öffnen',
    'In this separate display, four large globes and several smaller bodies hang beneath a field of constellations. Their identities and relationship to Azeroth are unknown.': 'In dieser separaten Darstellung schweben vier große Kugeln und mehrere kleinere Körper unter einem Sternbildfeld. Ihre Identität und Beziehung zu Azeroth sind unbekannt.',
    'Open Caverns of Time sky image': 'Himmel der Höhlen der Zeit öffnen',
    'The Caverns of Time sky shows several bodies, including a ringed one. Their names are unknown.': 'Der Himmel der Höhlen der Zeit zeigt mehrere Körper, darunter einen mit Ringen. Ihre Namen sind unbekannt.',
    'Find Ulduar in The Storm Peaks': 'Ulduar in den Sturmgipfeln finden',
    'Terrestrial Watchtower': 'Irdischer Wachturm',
    'Blizzard’s dungeon guide': 'Blizzards Dungeonkompendium',
    Sun: 'Sonne',
    'Sun lore': 'Überlieferung der Sonne',
    'Cosmic realm': 'Kosmisches Reich',
    'Star of Azeroth': 'Stern von Azeroth',
    'Worlds overlays': 'Welten-Ebenen',
    'Map tools': 'Kartenwerkzeuge',
    'Legion Invasion Point': 'Invasionspunkt der Legion',
    'Legion invasion point': 'Invasionspunkt der Legion',
    'The globe wraps the visible side around both hemispheres.': 'Der Globus hüllt beide Hemisphären mit der sichtbaren Seite ein.',
    'Record sighting': 'Sichtung aufzeichnen',
    'Explore Elunaria’s approach': 'Anflug auf Elunaria erkunden',
    'Open the map': 'Karte öffnen',
    'Great Dark Beyond. Use arrow keys to orbit, plus or minus to zoom, and Home to reset.': 'Die Großen Dunklen Weiten. Pfeiltasten zum Kreisen, + oder − zum Zoomen und Pos1 zum Zurücksetzen.',
    'Shadowmoon omens': 'Omen des Schattenmonds',
    'Read Draenor’s Shadowmoon omens': 'Draenors Schattenmond-Omen lesen',
    'Close Cosmic Forces': 'Kosmische Kräfte schließen',
    'Select a force or element to explore its connections.': 'Wähle eine Kraft oder ein Element, um die Verbindungen zu erkunden.',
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
    '← Back to worlds': '← Zurück zu den Welten',
    'Bring the moons together': 'Monde zusammenführen',
    'Read about “The Embrace”': 'Über „Die Umarmung“ lesen',
    'The Embrace': 'Die Umarmung',
    'The red moon': 'Der rote Mond',
    '3D Cosmos': '3D-Kosmos',
    'Flat view': 'Flache Ansicht',
    'Switch between exploded 3D cosmos and flat star chart': 'Zwischen räumlichem 3D-Kosmos und flacher Sternenkarte wechseln',
  },
  it: {
    'The worldsoul': 'L’Anima del Mondo',
    'Shattered Draenor': 'Draenor frantumata',
    'Draenei homeworld': 'Mondo natale dei draenei',
    'Legion prison world': 'Mondo-prigione della Legione',
    'Priest Order Hall': 'Enclave di Classe dei Sacerdoti',
    'The Shattered Abyss': 'L’Abisso Infranto',
    'Timeways · Tanaris': 'Vie del Tempo · Tanaris',
    'Above Stormheim': 'Sopra Stromheim',
    'Helya’s realm': 'Regno di Helya',
    'Elemental Plane of Fire': 'Piano Elementale del Fuoco',
    'Elemental Plane of Water': 'Piano Elementale dell’Acqua',
    'Zephras Isle · Plane of Air': 'Isola di Zefras · Piano dell’Aria',
    'Elemental Plane of Air': 'Piano Elementale dell’Aria',
    'Elemental Plane of Earth': 'Piano Elementale della Terra',
    'Shattered homeworld': 'Mondo natale frantumato',
    'Ulduar Observatory': 'Osservatorio di Ulduar',
    'Terrestrial Watchtower · Halls of Lightning': 'Torre di Guardia Terrestre · Sale del Fulmine',
    'Close observatory': 'Chiudi osservatorio',
    'Open full Ulduar hologram image in a new tab': 'Apri l’ologramma completo di Ulduar in una nuova scheda',
    'The three large bodies around Azeroth’s projection are unidentified. Their orbits are unknown.': 'I tre grandi corpi attorno alla proiezione di Azeroth non sono identificati. Le loro orbite sono sconosciute.',
    'Unidentified bodies in the display': 'Corpi non identificati nella mostra',
    'Pale green body': 'Corpo verde pallido',
    'Violet ringed body': 'Corpo viola ad anelli',
    'Blue ringed body': 'Corpo blu ad anelli',
    'Open full celestial display image in a new tab': 'Apri l’immagine celeste completa in una nuova scheda',
    'In this separate display, four large globes and several smaller bodies hang beneath a field of constellations. Their identities and relationship to Azeroth are unknown.': 'In questa esposizione separata, quattro grandi globi e diversi corpi più piccoli fluttuano sotto un campo di costellazioni. Identità e legame con Azeroth sono sconosciuti.',
    'Open Caverns of Time sky image': 'Apri l’immagine del cielo delle Caverne del Tempo',
    'The Caverns of Time sky shows several bodies, including a ringed one. Their names are unknown.': 'Il cielo delle Caverne del Tempo mostra diversi corpi, incluso uno con anelli. I loro nomi sono sconosciuti.',
    'Find Ulduar in The Storm Peaks': 'Trova Ulduar nelle Cime Tempestose',
    'Terrestrial Watchtower': 'Torre di Guardia Terrestre',
    'Blizzard’s dungeon guide': 'Guida alle spedizioni di Blizzard',
    Sun: 'Sole',
    'Sun lore': 'Storia del Sole',
    'Cosmic realm': 'Regno cosmico',
    'Star of Azeroth': 'Stella di Azeroth',
    'Worlds overlays': 'Livelli dei mondi',
    'Map tools': 'Strumenti mappa',
    'Legion Invasion Point': 'Punto d’Invasione della Legione',
    'Legion invasion point': 'Punto d’invasione della Legione',
    'The globe wraps the visible side around both hemispheres.': 'Il globo avvolge entrambi gli emisferi con il lato visibile.',
    'Record sighting': 'Registra avvistamento',
    'Explore Elunaria’s approach': 'Esplora l’avvicinamento a Elunaria',
    'Open the map': 'Apri la mappa',
    'Great Dark Beyond. Use arrow keys to orbit, plus or minus to zoom, and Home to reset.': 'La Grande Oscurità. Usa le frecce per orbitare, + o − per ingrandire e Inizio per reimpostare.',
    'Shadowmoon omens': 'Presagi di Torvaluna',
    'Read Draenor’s Shadowmoon omens': 'Leggi i presagi di Torvaluna di Draenor',
    'Close Cosmic Forces': 'Chiudi Forze cosmiche',
    'Select a force or element to explore its connections.': 'Seleziona una forza o un elemento per esplorarne le connessioni.',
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
    '← Back to worlds': '← Torna ai mondi',
    'Bring the moons together': 'Avvicina le lune',
    'Read about “The Embrace”': 'Leggi su «L’Abbraccio»',
    'The Embrace': 'L’Abbraccio',
    'The red moon': 'La luna rossa',
    '3D Cosmos': 'Cosmo 3D',
    'Flat view': 'Vista piana',
    'Switch between exploded 3D cosmos and flat star chart': 'Passa dal cosmo 3D espanso alla mappa stellare piana',
  },
};

function label(text, locale = getLocale()) {
  if (!text) return text;
  let result = text;
  if (locale && locale !== 'en') {
    const translated = tr(text, locale);
    result = translated !== text ? translated : (worldsUi[locale]?.[text] || text);
  }
  return isMurlocMode() ? murlocize(result) : result;
}

const choices = [
  { id: 'azeroth', name: 'Azeroth', story: 'The worldsoul', seed: 37 },
  { id: 'outland', name: 'Outland', story: 'Shattered Draenor' },
  { id: 'draenor', name: 'Draenor', story: 'Alternate timeline' },
  { id: 'argus', name: 'Argus', story: 'Draenei homeworld' },
  { id: 'niskara', name: 'Niskara', story: 'Legion prison world' },
  { id: 'dreadscar-rift', name: 'Dreadscar Rift' },
  { id: 'netherlight-temple', name: 'Netherlight Temple', story: 'Priest Order Hall' },
  { id: 'mardum', name: 'Mardum', story: 'The Shattered Abyss' },
  { id: 'caverns-of-time', name: 'Caverns of Time', story: 'Timeways · Tanaris' },
  { id: 'azmerloth', name: 'Azmerloth', story: 'Murloc timeline', seed: 91 },
  { id: 'emerald-dream', name: 'Emerald Dream', story: 'Realm of Life' },
  { id: 'shadowlands', name: 'Shadowlands', story: 'Realms of Death' },
  { id: 'skyhold', name: 'Skyhold', story: 'Above Stormheim' },
  { id: 'helheim', name: 'Helheim', story: 'Helya’s realm' },
  { id: 'firelands', name: 'Firelands', story: 'Elemental Plane of Fire' },
  { id: 'throne-of-the-tides', name: 'Abyssal Maw', story: 'Elemental Plane of Water' },
  { id: 'skywall', name: 'Skywall', story: 'Zephras Isle · Plane of Air' },
  { id: 'deepholm', name: 'Deepholm', story: 'Elemental Plane of Earth' },
  { id: 'karesh', name: 'K’aresh', story: 'Shattered homeworld' },
  { id: 'predacea', name: 'Predacea', story: 'Voidstorm' },
  { id: 'telogrus-rift', name: 'Telogrus Rift', story: 'Void elf refuge' },
];

const browseGroups = {
  azeroth: 'azeroth', outland: 'nether', draenor: 'worlds', argus: 'nether',
  niskara: 'nether', 'dreadscar-rift': 'nether', 'netherlight-temple': 'worlds', mardum: 'nether',
  'caverns-of-time': 'azeroth', azmerloth: 'azeroth', 'emerald-dream': 'life', shadowlands: 'death',
  skyhold: 'azeroth', helheim: 'death', firelands: 'elements', 'throne-of-the-tides': 'elements',
  skywall: 'elements', deepholm: 'elements', karesh: 'void', predacea: 'void', 'telogrus-rift': 'void',
  elunaria: 'life', nathreza: 'nether', 'pale-lady': 'worlds', 'draenor-small-moon': 'worlds',
  fanlindeskor: 'sightings', 'seat-of-the-pantheon': 'titans', 'unnamed-corrupted-world': 'void',
  'chills-reach': 'death', 'shattered-grove': 'death',
};

const moons = [
  { id: 'white-lady', name: 'White Lady', description: 'The larger, pale moon of Azeroth. It shares the sky with the Blue Child.' },
  { id: 'blue-child', name: 'Blue Child', description: 'The smaller of Azeroth’s two moons. It has a blue hue and shares the sky with the White Lady.' },
];

const desktop = {
  sun: [.460,.106,.13], azeroth: [.445,.423,.24],
  'white-lady': [.370,.284,.035], 'blue-child': [.454,.268,.025],
  outland: [.793,.356,.102], draenor: [.167,.172,.105], argus: [.891,.110,.128], niskara: [.835,.233,.060], mardum: [.926,.455,.088],
  'dreadscar-rift': [.702,.423,.084], 'netherlight-temple': [.689,.240,.099],
  'emerald-dream': [.334,.350,.135], shadowlands: [.783,.686,.123],
  skyhold: [.547,.220,.096], helheim: [.886,.746,.100],
  'throne-of-the-tides': [.268,.479,.105], firelands: [.591,.355,.108],
  skywall: [.713,.532,.127], deepholm: [.263,.634,.103],
  karesh: [.615,.739,.112], predacea: [.616,.906,.105],
  'caverns-of-time': [.709,.114,.075], azmerloth: [.626,.188,.052], 'telogrus-rift': [.745,.844,.091],
  'twisting-nether': [.764,.083,0],
};
const compact = {
  sun: [.335,.160,.135], azeroth: [.425,.447,.30],
  'white-lady': [.310,.370,.040], 'blue-child': [.376,.339,.030],
  outland: [.769,.401,.104], draenor: [.134,.241,.113], argus: [.900,.197,.112], niskara: [.839,.252,.068], mardum: [.912,.444,.091],
  'dreadscar-rift': [.603,.515,.086], 'netherlight-temple': [.618,.340,.107],
  'emerald-dream': [.251,.303,.16], shadowlands: [.684,.626,.125],
  skyhold: [.485,.313,.099], helheim: [.807,.778,.102],
  'throne-of-the-tides': [.194,.468,.109], firelands: [.617,.418,.133],
  skywall: [.777,.513,.132], deepholm: [.247,.628,.125],
  karesh: [.604,.714,.113], predacea: [.557,.805,.105],
  'caverns-of-time': [.731,.279,.073], azmerloth: [.650,.232,.054], 'telogrus-rift': [.813,.855,.082],
  'twisting-nether': [.770,.171,0],
};
const historical = {
  ...desktop, sun: [.49,.14,.19], azeroth: [.49,.48,.39],
  'white-lady': [.40,.24,.046], 'blue-child': [.58,.29,.030],
};
const historicalCompact = {
  ...compact, sun: [.45,.16,.18], azeroth: [.45,.49,.39],
};
const desktopFraming = { zoom: .64, minZoom: .43, spacing: [1.52, 1.53] };
const standardFraming = { zoom: .76, minZoom: .55, spacing: [1.24, 1.23] };
const bodyGlows = {
  sun: ['#ffd18abb', '#e55b1f45', '#d7500000'],
  azeroth: ['#9adafac6', '#54a5c42b', '#4195b200'],
  azmerloth: ['#6cf2d6cc', '#27a89638', '#157a7200'],
};
const bodyAtmospheres = {
  sun: [255, 148, 54], azeroth: [96, 171, 201], azmerloth: [72, 224, 198],
};
const textureSize = 248;

function randomAt(x, y, seed) {
  let value = Math.imul(x + seed, 0x45d9f3b) ^ Math.imul(y - seed, 0x119de1f3);
  value = Math.imul(value ^ value >>> 16, 0x45d9f3b);
  return ((value ^ value >>> 16) >>> 0) / 4294967295;
}

const mix = (a, b, t) => a + (b - a) * t;
const range = (value, min, max) => Math.max(min, Math.min(max, value));
const ease = value => value * value * (3 - 2 * value);

const chartSway = {
  azeroth: { arc: .23, period: 74000 },
  azmerloth: { arc: .26, period: 58000 },
  draenor: { arc: .17, period: 66000 },
};

function previewYaw(id, time) {
  const chart = chartSway[id];
  if (!chart) return Math.sin(time / 14000) * .34;
  const start = ease(Math.min(1, time / 4200));
  return start * chart.arc * Math.sin(time * (2 * Math.PI) / chart.period);
}

function noise(x, y, seed) {
  const u = Math.floor(x);
  const v = Math.floor(y);
  const tx = ease(x - u);
  const ty = ease(y - v);
  return mix(
    mix(randomAt(u, v, seed), randomAt(u + 1, v, seed), tx),
    mix(randomAt(u, v + 1, seed), randomAt(u + 1, v + 1, seed), tx),
    ty
  );
}

function terrain(x, y, seed) {
  return 0.58 * noise(2.1 * x, 2.1 * y, seed)
    + 0.27 * noise(5.4 * x, 5.4 * y, seed + 1)
    + 0.15 * noise(12.2 * x, 12.2 * y, seed + 2);
}

function colors(id, x, y, z, seed, yaw) {
  let u = (Math.atan2(x, z) + yaw) / Math.PI;
  u -= 2 * Math.floor((u + 1) / 2);
  const v = Math.asin(range(y, -1, 1)) / Math.PI;
  const relief = terrain(u + 4.2, v + 4.9, seed);
  if (id === 'sun') {
    const swirl = noise(u * 6 + relief * 2, v * 8, 11);
    const flare = Math.sin(24 * u + 10 * v + 9 * swirl);
    return [255, 111 + 102 * relief + 23 * flare, 31 + 127 * relief];
  }
  const land = range((relief - 0.46) * 25, 0, 1);
  const cloud = range((noise(u * 9 + 1.5 * relief, v * 9.8, seed + 3) - 0.62) * 1.95, 0, 0.65);
  const detail = noise(u * 19, v * 21, seed + 7) * 20;
  const water = id === 'azmerloth' ? [12, 108, 102] : [19, 73, 109];
  const high = id === 'azmerloth' ? [92, 178, 134] : [108, 125, 69];
  return water.map((channel, index) => mix(mix(channel + detail, high[index] + detail, land), 223, cloud));
}

function drawBody(canvas, id, seed = 13, yaw = 0, [lightX, lightY, lightZ] = [0, 0, 1]) {
  const context = canvas.getContext('2d');
  const size = canvas.width;
  const center = size / 2;
  const radius = center * (id === 'sun' ? 0.64 : 0.80);
  if (!context) return;
  const glow = context.createRadialGradient(center, center, radius * 0.8, center, center, center);
  const [inner, halo, edge] = bodyGlows[id];
  const atmosphere = bodyAtmospheres[id];
  glow.addColorStop(0, inner);
  glow.addColorStop(0.46, halo);
  glow.addColorStop(1, edge);
  context.clearRect(0, 0, size, size);
  context.fillStyle = glow;
  context.fillRect(0, 0, size, size);

  const surface = context.getImageData(0, 0, size, size);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = (px + 0.5 - center) / radius;
      const y = (py + 0.5 - center) / radius;
      const distance = x * x + y * y;
      if (distance >= 1.012) continue;
      const z = Math.sqrt(Math.max(0, 1 - distance));
      const light = id === 'sun' ? 0.72 + 0.28 * z : 0.16 + 0.92 * Math.max(0, lightX * x - lightY * y + lightZ * z);
      const rim = id === 'sun' ? 1 - z : (1 - z) ** 3 * (0.3 + 0.7 * light);
      const coverage = range((1.009 - Math.sqrt(distance)) * radius, 0, 1);
      const offset = (py * size + px) * 4;
      const source = colors(id, x, y, z, seed, yaw);
      for (let channel = 0; channel < 3; channel++) {
        const lit = mix(source[channel] * light, atmosphere[channel], rim * 0.62);
        surface.data[offset + channel] = mix(surface.data[offset + channel], lit, coverage);
      }
      surface.data[offset + 3] = mix(surface.data[offset + 3], 255, coverage);
    }
  }
  context.putImageData(surface, 0, 0);
}

function sunlight(origin, target, width, height) {
  const x = (origin[0] - target[0]) * width;
  const y = (target[1] - origin[1]) * height;
  const z = Math.hypot(x, y) * 0.82;
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

function drawBackground(canvas, width, height) {
  const scale = Math.min(window.devicePixelRatio || 1, 1.5);
  const pixelWidth = Math.max(1, Math.round(width * scale));
  const pixelHeight = Math.max(1, Math.round(height * scale));
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;
  const sky = canvas.getContext('2d');
  if (!sky) return;
  sky.scale(scale, scale);
  drawWorldsSky(sky, width, height);
}

function createBody(className, size = textureSize) {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.width = size;
  canvas.height = size;
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

const azerothSunLore = {
  ...azerothSunEntry,
  render: canvas => drawBody(canvas, 'sun'),
};

const twistingNetherLore = {
  ...twistingNetherEntry,
};

export function createWorldsScene(element, onSelect, renderAzeroth, renderDestination, onInspectorLore, sightings, loreActions = {}) {
  element.classList.add('worlds-scene');
  const background = document.createElement('canvas');
  background.className = 'worlds-background';
  background.setAttribute('aria-hidden', 'true');
  const connections = createBody('worlds-connections');
  const connectionInk = connections.getContext('2d');
  const worldObjects = document.createElement('div');
  worldObjects.className = 'worlds-objects';
  element.append(background, connections);
  element.tabIndex = 0;
  element.setAttribute('aria-label', label('Great Dark Beyond. Use arrow keys to orbit, plus or minus to zoom, and Home to reset.'));
  const nether = document.createElement('div');
  nether.className = 'worlds-nether';
  const netherArt = createBody('worlds-nether-sky');
  const netherAtmosphere = document.createElement('div');
  netherAtmosphere.className = 'worlds-nether-art';
  const detail = createCelestialDetail(element, markSelection, { focus: true });
  const detailSurface = detail.element.querySelector('.celestial-surface');
  const detailSightingMarkers = createSightingMarkers(detailSurface, {
    onCollect: (id, trigger) => sightings.collect(id, trigger),
    onInspect: (sighting, trigger) => sightings.openBook(trigger, sighting.id),
    headerInset: false,
  });
  const inspectorLore = detail.element.querySelector('.celestial-lore');
  const moonPath = /\/moon\/(white-lady|blue-child)$/;
  const distantPath = /\/world\/([a-z0-9-]+)$/;
  function inspectorHistory(kind, id, updateUrl) {
    const current = atlasRoute();
    const preceding = (current || '#retail/worlds').replace(moonPath, '').replace(distantPath, '');
    const destination = `${preceding}/${kind}/${id}`;
    if (updateUrl && current !== destination) {
      history.pushState({ atlasRoute: destination, atlasInspectorFrom: preceding }, '', atlasNavigationUrl(destination, location.search));
    }
    return () => {
      if (atlasRoute() !== destination) return;
      if (history.state?.atlasInspectorFrom === preceding || history.state?.atlasMoonFrom === preceding) history.back();
      else history.replaceState({ atlasRoute: preceding }, '', atlasNavigationUrl(preceding, location.search));
    };
  }
  function selectSun(trigger = sun, updateUrl = true) {
    const onBack = inspectorHistory('world', azerothSunLore.id, updateUrl);
    detail.show({ ...azerothSunLore, onBack }, trigger, trigger === sun ? sunArt : trigger);
  }
  function selectTwistingNether(trigger = netherName, updateUrl = true) {
    const onBack = inspectorHistory('world', twistingNetherLore.id, updateUrl);
    detail.show({ ...twistingNetherLore, onBack }, trigger);
  }
  const netherWorlds = createUnknownNetherBodies(element, {
    detail,
    onCompare: () => titanAtlas.choose('pale-lady'),
    canCompare: canCompareMoons,
    onHistory: inspectorHistory,
  });
  netherAtmosphere.append(netherArt);
  const netherName = document.createElement('button');
  netherName.type = 'button';
  netherName.className = 'worlds-nether-label';
  netherName.textContent = label(twistingNetherLore.name);
  netherName.hidden = true;
  netherName.addEventListener('click', () => selectTwistingNether(netherName));
  nether.append(netherAtmosphere);
  worldObjects.append(nether, netherName, netherWorlds.element);
  element.append(worldObjects);

  const sun = document.createElement('button');
  sun.className = 'worlds-sun';
  sun.type = 'button';
  sun.title = label('Sun lore');
  const sunArt = createBody('worlds-object');
  const sunLabel = document.createElement('span');
  sunLabel.textContent = label('Sun');
  sun.append(sunArt, sunLabel);
  worldObjects.append(sun);
  sun.addEventListener('click', () => selectSun(sun));

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const directions = new Map();
  const comets = addWorldsComets(worldObjects, detail, reducedMotion, inspectorHistory);
  const drifter = addEverdrifter(worldObjects, selectEverdrifter);
  let cleavedWorldPainter;
  const inspector = createMoonInspector(detail.canvas, reducedMotion, {
    maxSize: 800,
    onZoomOut: () => detail.close(true),
    loadSurface(id) {
      if (id === 'unnamed-corrupted-world') {
        cleavedWorldPainter ??= import('./cleaved-world.js').then(({ createCleavedWorldPainter }) => createCleavedWorldPainter());
        return cleavedWorldPainter;
      }
      if (moons.some(moon => moon.id === id)) return loadMoonSurface(id);
      const entry = distantWorldCatalog.find(world => world.id === id);
      return entry ? loadDistantWorldSurface(entry) : loadOrbTexture(id);
    },
    drawSurface(canvas, surface, view, light) {
      if (typeof surface === 'function') surface(canvas, view);
      else drawMoon(canvas, surface, view, light);
    },
  });
  function selectMoon(info, trigger, updateUrl = true) {
    const onBack = inspectorHistory('moon', info.id, updateUrl);
    detail.show({
      ...info, category: 'Moon of Azeroth', rotatable: true, illustratedSurface: true,
      note: label('The globe wraps the visible side around both hemispheres.'),
      stop: inspector.close, refresh: inspector.refresh,
      render: () => inspector.open(info.id, directions.get(info.id)),
      onBack,
      sources: [['Azeroth’s moons', 'https://warcraft.wiki.gg/wiki/Moon']],
    }, trigger);
  }

  function selectEverdrifter(trigger, updateUrl = true) {
    const onBack = inspectorHistory('world', everdrifter.id, updateUrl);
    const found = sightings.found;
    const canRecord = everdrifterAvailable && !cinematic && !sightings?.suppressed && !found.includes('uluu');
    const recordOnOpen = canRecord && (updateUrl || !found.length);
    const record = () => sightings.collect('uluu', detail.element.querySelector('.celestial-close'));
    const openChart = canRecord && !recordOnOpen ? {
      label: label('Record sighting'),
      select() {
        detail.element.querySelector('.celestial-actions button')?.remove();
        record();
      },
    } : undefined;
    detail.show({ ...everdrifter, onBack, openChart }, trigger, drifter.portrait);
    if (recordOnOpen) record();
  }

  function syncInspector(hash) {
    const moonId = hash.match(moonPath)?.[1];
    const distantId = hash.match(distantPath)?.[1];
    const id = moonId || distantId;
    if (id === detail.id) return;
    const alreadyOpen = Boolean(detail.id);
    const triggerFor = node => (alreadyOpen || !node || node === element ? null : node);
    if (moonId) {
      const body = satellites.find(moon => moon.id === moonId);
      selectMoon(moons.find(moon => moon.id === moonId), triggerFor(browser.reveal(moonId, body.button)), false);
    } else if (distantId === 'sun') {
      selectSun(triggerFor(browser.reveal('sun', sun)), false);
    } else if (distantId === 'twisting-nether' && edition === 'retail') {
      selectTwistingNether(triggerFor(browser.reveal('twisting-nether', netherName)), false);
    } else if (distantId === everdrifter.id && everdrifterAvailable) {
      selectEverdrifter(triggerFor(drifter.node), false);
    } else if (distantId && edition === 'retail' && distantWorldCatalog.some(world => world.id === distantId)) {
      const distantBtn = worldObjects.querySelector(`[data-stellar="${distantId}"]`);
      const revealed = browser.reveal(distantId, distantBtn && !distantBtn.hidden ? distantBtn : element);
      selectDistant(distantId, triggerFor(revealed), false);
    } else if (distantId && edition === 'retail' && titans.some(body => body.id === distantId)) {
      const body = titans.find(item => item.id === distantId);
      titanAtlas.choose(distantId, triggerFor(browser.reveal(distantId, body.button)), false);
    } else if (distantId && edition === 'retail' && /^outland-body-([0-2])$/.test(distantId)) {
      netherWorlds.select(Number(distantId.slice(-1)), false);
    } else if (distantId && edition === 'retail' && comets.select(distantId, triggerFor(browser.reveal(distantId, element)), false)) {
      return;
    } else if (distantId && edition === 'retail' && isCelestialDestination(distantId) && worldSkyRecord(distantId)) {
      const trigger = worldObjects.querySelector(`[data-stellar="${distantId}"]`)
        || (distantId === 'shadowmoon-star-lore' || distantId === 'shadowmoon-alignments'
          ? worldObjects.querySelector('.stellar-omens-title') : null)
        || element;
      selectSky(distantId, trigger, false);
    } else if (detail.id === everdrifter.id || moons.some(moon => moon.id === detail.id) || distantWorldCatalog.some(world => world.id === detail.id) || isCelestialDestination(detail.id)) {
      detail.close(false, !element.hidden && Boolean(hash));
    }
  }
  const satellites = moons.map(info => {
    const { id, name } = info;
    const localized = label(name);
    const moon = document.createElement('button');
    moon.type = 'button';
    moon.className = 'worlds-moon';
    moon.dataset.moon = id;
    moon.title = `${localized} · ${label('Moon of Azeroth')}`;
    moon.setAttribute('aria-label', `${localized} · ${label('Moon of Azeroth')}`);
    const disc = createBody('worlds-moon-disc', 104);
    const discLabel = document.createElement('span');
    discLabel.textContent = localized;
    moon.append(disc, discLabel);
    moon.addEventListener('click', () => selectMoon(info, moon));
    worldObjects.append(moon);
    return { id, name, button: moon, globe: disc, discLabel };
  });

  const bodies = choices.map(({ id, name, story, seed }) => {
    const localizedName = label(name);
    const localizedStory = story ? label(story) : '';
    const button = document.createElement('button');
    button.className = 'worlds-body';
    button.type = 'button';
    button.dataset.world = id;
    if (hasCosmicPreview(id)) button.dataset.planar = '';
    button.setAttribute('aria-label', localizedName);
    const globe = createBody('worlds-object');
    const nameLabel = document.createElement('span');
    nameLabel.className = 'worlds-name';
    nameLabel.textContent = localizedName;
    const subtitle = document.createElement('span');
    subtitle.className = 'worlds-story';
    subtitle.textContent = localizedStory;
    const sighting = id === 'mardum' ? createBody('worlds-mardum-sighting') : undefined;
    if (sighting) button.append(sighting);
    button.append(globe, nameLabel);
    if (story) button.append(subtitle);
    button.addEventListener('click', () => onSelect(id));
    worldObjects.append(button);
    return { id, name, story, button, globe, nameLabel, subtitle, seed, sighting, paintInterval: hasElementalPreviewEffect(id) ? 32 : 95 };
  });

  const { openCosmic, openObservatory, openAzerothSky } = loreActions;
  function selectDistant(id, trigger, updateUrl = true) {
    const entry = distantWorldCatalog.find(world => world.id === id);
    const map = entry.mapId || id;
    const hasChart = available.has(map) || availableLore.has(map);
    if (updateUrl && hasChart && id !== 'elunaria') return onSelect(map, trigger);
    const onBack = inspectorHistory('world', id, updateUrl);
    const placement = distantWorldPlacements.find(world => world.id === id);
    const cleaved = entry.surface?.style === 'cleaved';
    const rotatable = cleaved || hasDistantWorldSurface(entry);
    detail.show({
      id, name: entry.name, category: label(entry.kind) + ' · ' + label(entry.realm), description: entry.description,
      illustratedSurface: rotatable || entry.surface?.style === 'fragment',
      note: [label(entry.surface?.notes), label(placement?.note), label(entry.development)].filter(Boolean).join(' '),
      sources: [entry.source, ...(entry.references || [])],
      onBack,
      openChart: hasChart ? {
        label: label(id === 'elunaria' ? 'Explore Elunaria’s approach' : 'Open the map'),
        select() {
          detail.close(false, true, () => onSelect(map, trigger));
        },
      } : undefined,
      rotatable, stop: rotatable ? inspector.close : undefined, refresh: rotatable ? inspector.refresh : undefined,
      render(canvas) {
        const isCurrent = () => detail.id === id;
        const painted = paintDistantWorld(canvas, entry, { detail: cleaved || !rotatable, isCurrent });
        if (rotatable) painted?.then(() => { if (isCurrent()) inspector.open(id, undefined, { orbitOnOpen: !cleaved }); });
      },
    }, trigger);
  }
  function selectSky(id, trigger, updateUrl = true) {
    const record = worldSkyRecord(id);
    if (!record) return;
    const onBack = isCelestialDestination(id) ? inspectorHistory('world', id, updateUrl) : undefined;
    detail.show({ ...record, id, onBack, render: canvas => paintStellarFocus(canvas, trigger) }, trigger);
  }
  const positionStars = addStellarLayout(worldObjects, { openRecord: selectSky, openWorld: selectDistant });
  const tools = document.createElement('div');
  tools.className = 'worlds-tools';
  tools.setAttribute('aria-label', label('Worlds overlays'));
  const moreTools = document.createElement('button');
  moreTools.type = 'button';
  moreTools.className = 'worlds-tools-more';
  moreTools.textContent = label('Map tools');
  moreTools.setAttribute('aria-expanded', 'false');
  moreTools.addEventListener('click', () => {
    const open = tools.toggleAttribute('data-expanded');
    moreTools.setAttribute('aria-expanded', String(open));
  });
  const labelToggle = document.createElement('button');
  labelToggle.type = 'button';
  labelToggle.className = 'labels-toggle';
  labelToggle.id = 'worlds-labels-toggle';
  labelToggle.textContent = label('Labels');
  const depthToggle = document.createElement('button');
  depthToggle.type = 'button';
  depthToggle.className = 'worlds-depth-toggle';
  depthToggle.id = 'worlds-depth-toggle';
  depthToggle.setAttribute('aria-pressed', 'true');
  depthToggle.title = label('Switch between exploded 3D cosmos and flat star chart');
  depthToggle.textContent = label('3D Cosmos');
  tools.append(moreTools, depthToggle, labelToggle);
  element.append(tools);
  // Store zoom relative to the current layout so resets and resizes use the same framing.
  const cameraHome = { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0 };
  const camera = { ...cameraHome };
  let explodedMode = true;
  let explodeAmount = 1;
  let explodeMotion;
  let framing = desktopFraming;
  const resetView = document.createElement('button');
  resetView.type = 'button';
  resetView.className = 'worlds-camera-reset';
  resetView.textContent = label('Reset view');
  resetView.hidden = true;
  resetView.addEventListener('click', event => {
    cinematicMotion = undefined;
    Object.assign(camera, cameraHome);
    resize();
    if (!event.detail) element.focus({ preventScroll: true });
  });
  tools.prepend(resetView);
  const syncDepthToggle = () => {
    depthToggle.setAttribute('aria-pressed', String(explodedMode));
    depthToggle.textContent = label(explodedMode ? '3D Cosmos' : 'Flat view');
    depthToggle.title = label('Switch between exploded 3D cosmos and flat star chart');
    element.dataset.worldsDepth = explodedMode ? 'exploded' : 'flat';
  };
  syncDepthToggle();
  depthToggle.addEventListener('click', () => {
    explodedMode = !explodedMode;
    syncDepthToggle();
    const target = explodedMode ? 1 : 0;
    if (reducedMotion.matches) {
      explodeMotion = undefined;
      explodeAmount = target;
      resize();
      return;
    }
    explodeMotion = {
      from: explodeAmount,
      to: target,
      started: performance.now(),
      duration: 620,
    };
    syncMotion();
    if (!frame) resize();
  });
  const rifts = legionInvasionCharts.map(({ id, name, terrain, image }) => {
    const localized = label(name);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'worlds-rift';
    button.dataset.rift = id;
    button.setAttribute('aria-label', `${localized} · ${label('Legion Invasion Point')}`);
    button.title = `${localized} · ${label(terrain)}`;
    const riftLabel = document.createElement('span');
    riftLabel.textContent = localized;
    button.append(riftLabel);
    const surface = attachInvasionSurface(button, id);
    button.addEventListener('click', () => onSelect(id));
    worldObjects.append(button);
    return { id, name, terrain, button, riftLabel, image, paint: surface.paint, orbReady: surface.ready };
  });
  const titanAtlas = addTitanAtlas(worldObjects, detail, inspector, () => netherWorlds.select(outlandBlueBody), canCompareMoons, inspectorHistory);
  const { bodies: titans } = titanAtlas;
  const browser = addWorldsBrowser(element, syncMotion);
  const dynamicWorldLabels = [
    ...worldObjects.querySelectorAll('.stellar-anchor, .stellar-caption, .stellar-omens-title, .stellar-omen, .nether-body-hotspot'),
  ].map(node => ({
    node,
    ariaLabel: node.getAttribute('aria-label'),
    title: node.getAttribute('title'),
    text: [...node.childNodes].filter(child => child.nodeType === 3 && child.textContent.trim()).map(child => ({
      child,
      raw: child.textContent,
    })),
  }));
  if (getLocale() !== 'en') {
    const localizeNode = node => {
      for (const attr of ['aria-label', 'title']) {
        const value = node.getAttribute?.(attr);
        if (value) node.setAttribute(attr, label(value));
      }
      for (const child of node.childNodes) {
        if (child.nodeType === 3 && child.textContent.trim()) {
          const text = child.textContent;
          const arrow = text.match(/(\s*[↗›←]\s*)$/)?.[0] || '';
          const core = arrow ? text.slice(0, -arrow.length) : text;
          const prefix = core.match(/^(\s*←\s*)/)?.[0] || '';
          const body = prefix ? core.slice(prefix.length) : core;
          child.textContent = prefix + label(body) + arrow;
        }
      }
    };
    const localizeTree = root => {
      localizeNode(root);
      root.querySelectorAll('*').forEach(localizeNode);
    };
    localizeTree(worldObjects);
  }
  const objects = [{id: 'sun', button: sun}, ...bodies, ...satellites, ...rifts, ...titans];
  let sunPainted = false;
  let edition = 'retail';
  let everdrifterAvailable = false;
  let moveEverdrifter;
  let available = new Set(choices.map(world => world.id));
  let availableLore = new Set();
  let frame = 0;
  let clock = 0;
  let lastTime;
  let lastBackground;
  let preparedScene;
  let sceneReady;
  let positions;
  let lastStrands = -Infinity;
  let showRiftRoutes = false;
  let cinematic = false;
  let cinematicMotion;
  const nextDraw = new Map();

  function refreshBrowser() {
    const moveTo = id => trigger => onSelect(id, trigger);
    const destinations = choices.filter(({ id }) => available.has(id)).map(({ id, name, story }) => ({
      id, name: label(name), subtitle: label(id === 'skywall' ? (edition === 'forever' ? story : 'Elemental Plane of Air') : story),
      group: browseGroups[id], select: moveTo(id),
    }));
    const entries = [
      ...destinations,
      ...(available.has('outland') ? [{
        id: twistingNetherLore.id, name: label(twistingNetherLore.name), group: 'nether',
        subtitle: label(twistingNetherLore.category), select: trigger => selectTwistingNether(trigger),
      }] : []),
      { id: 'sun', name: label('Sun'), group: 'azeroth', subtitle: label('Star of Azeroth'), select: trigger => selectSun(trigger) },
      ...moons.map(info => ({
        id: info.id, name: label(info.name), group: 'azeroth', subtitle: label('Moon of Azeroth'), select: trigger => selectMoon(info, trigger),
      })),
      ...rifts.filter(rift => !rift.button.hidden).map(({ id, name }) => ({
        id, name: label(name), group: 'nether', subtitle: label('Legion invasion point'), select: moveTo(id),
      })),
      ...titans.filter(titan => !titan.button.hidden).map(({ id, name, trait, choose }) => ({
        id, name: label(name), group: browseGroups[id] || 'titans', subtitle: label(trait), select: choose,
      })),
    ];
    if (edition === 'retail') {
      const realmGates = new Map(distantWorldPlacements.map(place => [place.id, place.gate]));
      for (const { id, name, kind, realm } of distantWorldCatalog) {
        const gate = realmGates.get(id);
        if (!gate || !available.has(gate) || destinations.some(entry => entry.id === id)) continue;
        entries.push({
          id, name: label(name), subtitle: label(kind),
          group: browseGroups[id] || (realm === 'Twisting Nether' ? 'nether' : 'sightings'),
          select: trigger => selectDistant(id, trigger),
        });
      }
    }
    const tools = [
      { name: label('Cosmic forces'), dialog: true, select: () => openCosmic?.() },
      { name: label('Ulduar Observatory'), dialog: true, select: () => openObservatory?.() },
      { name: label('Azeroth’s sky'), dialog: true, select: () => openAzerothSky?.() },
    ];
    browser.refresh({ key: [edition, isMurlocMode() ? 'murloc' : 'normal', ...available].join('/'), entries, tools }, cinematic);
  }

  function refreshLabels() {
    element.setAttribute('aria-label', label('Great Dark Beyond. Use arrow keys to orbit, plus or minus to zoom, and Home to reset.'));
    netherName.textContent = label(twistingNetherLore.name);
    sun.title = label('Sun lore');
    sunLabel.textContent = label('Sun');
    tools.setAttribute('aria-label', label('Worlds overlays'));
    moreTools.textContent = label('Map tools');
    labelToggle.textContent = label('Labels');
    syncDepthToggle();
    resetView.textContent = label('Reset view');
    const browserTitle = element.querySelector('#worlds-browser-title');
    if (browserTitle) browserTitle.textContent = label('Great Dark Beyond');
    for (const moon of satellites) {
      const localized = label(moon.name);
      const caption = `${localized} · ${label('Moon of Azeroth')}`;
      moon.button.title = caption;
      moon.button.setAttribute('aria-label', caption);
      moon.discLabel.textContent = localized;
    }
    for (const body of bodies) {
      const localizedName = label(body.name);
      body.button.setAttribute('aria-label', localizedName);
      body.nameLabel.textContent = localizedName;
      if (body.story) {
        const rawStory = body.id === 'skywall'
          ? (edition === 'forever' ? 'Zephras Isle · Plane of Air' : 'Elemental Plane of Air')
          : body.story;
        body.subtitle.textContent = label(rawStory);
      }
    }
    for (const rift of rifts) {
      const localized = label(rift.name);
      rift.button.setAttribute('aria-label', `${localized} · ${label('Legion Invasion Point')}`);
      rift.button.title = `${localized} · ${label(rift.terrain)}`;
      rift.riftLabel.textContent = localized;
    }
    for (const titan of titans) {
      const localized = label(titan.name);
      const caption = `${localized} · ${label(titan.trait)}`;
      titan.button.setAttribute('aria-label', caption);
      titan.button.title = caption;
      const titanLabel = titan.button.querySelector('.titan-label');
      if (titanLabel) titanLabel.textContent = localized;
    }
    for (const entry of dynamicWorldLabels) {
      if (entry.ariaLabel) entry.node.setAttribute('aria-label', label(entry.ariaLabel));
      if (entry.title) entry.node.setAttribute('title', label(entry.title));
      for (const { child, raw } of entry.text) {
        child.textContent = label(raw);
      }
    }
    refreshBrowser();
  }
  subscribeMurlocMode(refreshLabels);

  function canCompareMoons() {
    return available.has('outland') && available.has('draenor');
  }

  function updateDetailSighting() {
    const id = detail.id;
    const canShow = Boolean(id && everdrifterAvailable && !cinematic && !sightings?.suppressed && !detail.element.hidden && detail.element.hasAttribute('data-has-visual'));
    const width = detailSurface.clientWidth;
    const height = detailSurface.clientHeight;
    const markers = [];
    if (canShow && width && height) {
      const fixedShips = sightings?.fixedAt?.(id) || [];
      fixedShips.forEach(({ sighting, collected }, index) => {
        markers.push({
          sighting,
          anchor: id,
          position: [width * (.82 - index * .14), height * (.2 + (index % 2) * .14)],
          size: Math.min(width, height) * .2,
          collected,
          persistent: true,
          clampToViewport: true,
          delay: sighting.formation?.delay || 0,
        });
      });
      const ship = sightings?.shipAt?.(id);
      if (ship) {
        markers.push({
          sighting: ship,
          anchor: id,
          position: [width * (fixedShips.length ? .18 : .84), height * .19],
          size: Math.min(width, height) * .2,
          collected: false,
          persistent: false,
          clampToViewport: true,
          delay: 0,
        });
      }
    }
    detailSightingMarkers.update({ markers, width, height, visible: canShow });
  }
  sightings?.subscribe?.(updateDetailSighting);

  function markSelection(id) {
    const isEverdrifter = id === everdrifter.id;
    detail.element.toggleAttribute('data-everdrifter', isEverdrifter);
    const shareable = isEverdrifter || moons.some(moon => moon.id === id) || distantWorldCatalog.some(world => world.id === id) || isCelestialDestination(id);
    onInspectorLore(shareable ? inspectorLore : null);
    const related = canCompareMoons() && ['pale-lady', outlandBlueId].includes(id);
    for (const { id: name, button } of [...titans, ...netherWorlds.buttons.map((button, index) => ({
      id: 'outland-body-' + index, button,
    }))]) {
      button.setAttribute('aria-pressed', String(name === id));
      button.toggleAttribute('data-comparison', related && name !== id && ['pale-lady', outlandBlueId].includes(name));
    }
    if (id && !isEverdrifter && everdrifterAvailable && !cinematic && !sightings?.suppressed) {
      sightings?.arrive?.(id, detail.element.querySelector('.celestial-close'));
    }
    updateDetailSighting();
    if (id) requestAnimationFrame(updateDetailSighting);
    if (positions) paintConnections();
    syncMotion();
  }

  function paintConnections() {
    const active = canCompareMoons() && ['pale-lady', outlandBlueId].includes(detail.id);
    const nearClipDepth = worldCameraDistance(explodeAmount) - .35;
    drawWorldConnections(connectionInk, connections.width, connections.height, positions, available, clock, pantheon,
      showRiftRoutes, active ? ['pale-lady', outlandBlueId] : undefined, nearClipDepth);
  }

  function paint(body, time) {
    const { id, globe, seed, sighting } = body;
    if (sighting) body.sightingReady ??= drawMardumSighting(sighting);
    const light = directions.get(id);
    const yaw = previewYaw(id, time) + camera.yaw * .54;
    const pitch = -camera.pitch * .42;
    if (hasCosmicPreview(id)) return drawCosmicPreview(globe, id === 'skywall' && edition === 'retail' ? 'skywall-retail' : id, time);
    const preview = (id === 'azeroth' || id === 'azmerloth')
      ? renderAzeroth?.(globe, edition, yaw, light, time, pitch)
      : renderDestination?.(globe, id, yaw, light, time, pitch);
    if (preview) {
      body.view = preview.view;
      return preview.ready;
    }
    if (id === 'azeroth' || id === 'azmerloth') drawBody(globe, id, seed, yaw, light);
    else return drawMapFragments(globe, id);
  }

  const isVisible = () => !element.hidden && !document.hidden && element.clientWidth > 0 && element.clientHeight > 0;
  const canAnimate = () => !browser.active && isVisible() && element.hasAttribute('data-scene-ready') &&
    !reducedMotion.matches && !element.matches('.has-celestial-focus');
  const moonViews = new Map();

  function paintSatellite(moon, time) {
    const texture = moonViews.get(moon.id);
    if (!texture) return;
    const yaw = time * (moon.id === 'white-lady' ? -.000075 : .00011) + camera.yaw * .7;
    const pitch = Math.max(-1.15, Math.min(1.15, -camera.pitch * .45));
    drawMoon(moon.globe, texture, { yaw, pitch }, directions.get(moon.id));
    moon.button.dataset.textured = '';
  }

  function tick(time) {
    frame = 0;
    if (!canAnimate()) return;
    if (lastTime === undefined) {
      bodies.forEach(({ id }, index) => nextDraw.set(id, time + index * 32));
    } else clock += Math.min(45, time - lastTime);
    lastTime = time;
    let needsLayout = false;
    if (explodeMotion) {
      const p = Math.min(1, (time - explodeMotion.started) / explodeMotion.duration);
      const eased = p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
      explodeAmount = explodeMotion.from + (explodeMotion.to - explodeMotion.from) * eased;
      if (p === 1) explodeMotion = undefined;
      needsLayout = true;
    }
    if (cinematicMotion && !cinematicMotion.paused && time - cinematicMotion.lastUpdate > 32) {
      const t = Math.min(1, (time - cinematicMotion.started) / cinematicMotion.duration);
      camera.yaw = cinematicMotion.yaw + cinematicMotion.arc * t;
      camera.pitch = cinematicMotion.pitch + cinematicMotion.tilt * t;
      camera.zoom = cinematicMotion.zoom * cinematicMotion.zoomRatio ** t;
      cinematicMotion.lastUpdate = time;
      if (t === 1) cinematicMotion = undefined;
      needsLayout = true;
    }
    if (needsLayout) resize({ updateMotion: false });
    if (positions && time - lastStrands > 55) {
      paintConnections();
      comets.paint(clock);
      if (everdrifterAvailable) moveEverdrifter?.();
      lastStrands = time;
    }
    for (const body of bodies) {
      if (!available.has(body.id) || body.button.hasAttribute('data-handoff') || time < nextDraw.get(body.id)) continue;
      paint(body, clock);
      nextDraw.set(body.id, time + body.paintInterval);
    }
    for (const moon of satellites) {
      if (time < (nextDraw.get(moon.id) || 0)) continue;
      paintSatellite(moon, clock);
      nextDraw.set(moon.id, time + 150);
    }
    for (const rift of rifts) rift.paint(clock, camera.yaw, camera.pitch, directions.get(rift.id));
    for (const body of titans) body.paint(clock, camera.yaw, camera.pitch, directions.get(body.id));
    positionStars.paint(clock, camera.yaw, camera.pitch, directions);
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    if (canAnimate()) {
      if (!frame) frame = requestAnimationFrame(tick);
      return;
    }
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = undefined;
  }

  const resize = ({ updateMotion = true } = {}) => {
    if (updateMotion) syncMotion();
    if (!isVisible()) {
      if (element.hidden) {
        detail.close();
        for (const dialog of element.querySelectorAll('dialog[open]')) dialog.close();
      }
      return;
    }
    const width = element.clientWidth;
    const height = element.clientHeight;
    const narrow = width < 690 && height > width * 0.78;
    const hasRealmLayout = available.size > 2;
    framing = narrow || !hasRealmLayout ? standardFraming : desktopFraming;
    const startingLayout = hasRealmLayout ? (narrow ? compact : desktop) : (narrow ? historicalCompact : historical);
    const outlandMoons = narrow ? [[.845,.334,.039], [.796,.328,.023], [.814,.455,.032]]
      : [[.894,.360,.044], [.764,.247,.027], [.859,.395,.034]];
    const layout = { ...startingLayout, ...titanLayout(narrow),
      ...Object.fromEntries(outlandMoons.map((position, index) => ['outland-body-' + index, position])) };
    if (hasRealmLayout) {
      for (const [id, [x, y, size]] of Object.entries(layout)) layout[id] = [x, y, size * .84];
    }
    // World placements suggest their environments and leave the rift origins visible.
    const invasionLayout = narrow
      ? [[.915,.519], [.053,.209], [.931,.362], [.956,.679], [.797,.593], [.103,.420]]
      : [[.920,.572], [.095,.275], [.943,.352], [.893,.863], [.864,.627], [.075,.393]];
    rifts.forEach(({ id }, index) => { layout[id] = [...invasionLayout[index], .033]; });
    Object.assign(layout, stellarLayout(layout, narrow), cometLayout(narrow));
    if (hasRealmLayout) {
      const [centerX, centerY] = layout.azeroth;
      const [spacingX, spacingY] = framing.spacing;
      for (const [id, [x, y, size]] of Object.entries(layout)) {
        layout[id] = [centerX + (x - centerX) * spacingX, centerY + (y - centerY) * spacingY, size];
      }
    }
    const projection = { ...camera, zoom: camera.zoom * framing.zoom, explode: explodeAmount };
    const nearClipDepth = worldCameraDistance(explodeAmount) - .35;
    const aspect = width / height;
    positions = projectWorldLayout(layout, projection, aspect);
    const unit = Math.min(width * 1.1, height * (narrow ? 1.0 : 1.35));
    const tiltY = Math.sin(camera.yaw) * 18 * explodeAmount;
    const tiltX = Math.max(-18, Math.min(18, -camera.pitch * 15)) * explodeAmount;
    worldObjects.style.setProperty('--world-tilt-y', `${tiltY.toFixed(2)}deg`);
    worldObjects.style.setProperty('--world-tilt-x', `${tiltX.toFixed(2)}deg`);
    moveEverdrifter = () => drifter.move(clock, width, height, unit, narrow, everdrifterAvailable && !cinematic && !sightings?.suppressed, ([x, y, size]) => {
      const [originX, originY] = layout.azeroth;
      const [spacingX, spacingY] = hasRealmLayout ? framing.spacing : [1, 1];
      const placement = [originX + (x - originX) * spacingX, originY + (y - originY) * spacingY, size];
      return projectWorldLayout({ azeroth: layout.azeroth, uluu: placement }, projection, aspect).uluu;
    }, nearClipDepth);
    moveEverdrifter();
    // The cinematic viewport clips the artwork, including glows and trails.
    positionStars(positions, unit, available, edition === 'retail', cinematic, nearClipDepth);
    comets.position(positions, unit, available, edition === 'retail', cinematic, nearClipDepth);
    if (!sunPainted) {
      drawBody(sunArt, 'sun');
      sunPainted = true;
    }
    for (const { id, button: node } of objects) {
      const position = positions[id];
      const [x, y, diameter, depth] = position;
      const direction = sunlight(positions.sun, position, width, height);
      directions.set(id, direction);
      node.style.setProperty('--world-x', `${x * 100}%`);
      node.style.setProperty('--world-y', `${y * 100}%`);
      const isMoon = node.matches('.worlds-moon,.draenor-moon');
      const isSmallMarker = isMoon || node.classList.contains('worlds-rift');
      const minDiameter = isSmallMarker ? (narrow ? 18 : 21) : (narrow ? 28 : 38);
      node.style.setProperty('--world-size', `${Math.max(minDiameter, Math.round(unit * diameter))}px`);
      node.style.zIndex = String(worldDepthIndex(depth));
      node.toggleAttribute('data-behind-camera', depth > nearClipDepth);
      if (isMoon) {
        node.style.setProperty('--moon-lit-x', `${50 + direction[0] * 40}%`);
        node.style.setProperty('--moon-lit-y', `${50 - direction[1] * 40}%`);
      }
    }
    for (const { id } of distantWorldPlacements) {
      const pos = positions[id];
      if (pos) directions.set(id, sunlight(positions.sun, pos, width, height));
    }
    element.toggleAttribute('data-camera-moved', Object.keys(cameraHome).some(key => camera[key] !== cameraHome[key]));
    resetView.hidden = !element.hasAttribute('data-camera-moved');
    const [outlandX, outlandY, outlandDiameter, outlandDepth] = positions.outland;
    const [argusX, argusY, argusDiameter, argusDepth] = available.has('argus') ? positions.argus : positions.outland;
    const netherRadius = Math.max(40, unit * (outlandDiameter + argusDiameter) * .62);
    const netherX = (outlandX + argusX) / 2;
    const netherY = (outlandY + argusY) / 2;
    const netherDepth = Math.min(outlandDepth, argusDepth) - .05;
    nether.style.setProperty('--nether-x', `${netherX * 100}%`);
    nether.style.setProperty('--nether-y', `${netherY * 100}%`);
    nether.style.setProperty('--nether-width', `${Math.round(Math.abs(argusX - outlandX) * width + netherRadius * 2.30)}px`);
    nether.style.setProperty('--nether-height', `${Math.round(Math.abs(argusY - outlandY) * height + netherRadius * 1.90)}px`);
    nether.style.zIndex = String(worldDepthIndex(netherDepth));
    nether.toggleAttribute('data-behind-camera', Math.max(outlandDepth, argusDepth) > nearClipDepth);
    const [netherLabelX, netherLabelY, , netherLabelDepth] = positions['twisting-nether'];
    netherName.style.left = `${netherLabelX * 100}%`;
    netherName.style.top = `${netherLabelY * 100}%`;
    netherName.style.zIndex = String(worldDepthIndex(netherLabelDepth + .01));
    netherName.toggleAttribute('data-behind-camera', netherLabelDepth > nearClipDepth);
    const sceneKey = [edition, ...available].join('/');
    if (sceneKey !== preparedScene) {
      preparedScene = sceneKey;
      // Layout and hit targets are usable now. The individual previews paint
      // themselves as their images arrive, even if another request stalls.
      element.setAttribute('data-scene-ready', '');
      const previews = bodies.filter(body => available.has(body.id)).map(body => Promise.resolve().then(() => {
        if (preparedScene === sceneKey) return paint(body, clock);
      }).catch(() => false).then(ready => {
        if (ready !== false || preparedScene !== sceneKey) return;
        if (body.id === 'azeroth' || body.id === 'azmerloth') drawBody(body.globe, body.id, body.seed);
        else return drawMapFragments(body.globe, body.id);
      }));
      const invasionArt = rifts.filter(rift => available.has(rift.id)).map(rift => {
        if (!rift.ready) {
          const image = new Image();
          image.src = rift.image;
          rift.ready = Promise.allSettled([image.decode?.(), rift.orbReady]);
        }
        return rift.ready;
      });
      if (edition === 'retail') previews.push(loadDistantWorldThumbnails());
      // Cinematic transitions can still wait for the full set of artwork.
      sceneReady = Promise.allSettled([...previews, ...moonLoads, ...invasionArt, ...titans.filter(titan => !titan.button.hidden).map(titan => titan.ready)]);
      syncMotion();
    } else if (reducedMotion.matches && element.hasAttribute('data-scene-ready')) {
      for (const body of bodies) if (available.has(body.id)) paint(body, clock);
      for (const moon of satellites) paintSatellite(moon, clock);
      for (const rift of rifts) rift.paint(clock, camera.yaw, camera.pitch, directions.get(rift.id), true);
      for (const body of titans) body.paint(clock, camera.yaw, camera.pitch, directions.get(body.id), true);
      positionStars.paint(clock, camera.yaw, camera.pitch, directions, true);
    }
    const backgroundKey = [width, height, window.devicePixelRatio, edition, ...available].join('/');
    if (backgroundKey !== lastBackground) {
      drawBackground(background, width, height);
      connections.width = width;
      connections.height = height;
      nether.hidden = !available.has('outland');
      netherName.hidden = nether.hidden;
      if (!nether.hidden) {
        const [, , diameter] = layout.outland;
        const size = Math.max(58, unit * diameter);
        const scale = Math.min(1.5, window.devicePixelRatio || 1);
        const width = Math.round(size * 2.62);
        const height = Math.round(size * 1.75);
        netherArt.width = Math.round(width * scale);
        netherArt.height = Math.round(height * scale);
        const pose = { overview: true };
        drawWorldsSky(netherArt.getContext('2d'), netherArt.width, netherArt.height, 'twisting-nether', pose);

      }
      lastBackground = backgroundKey;
    }
    const localBodies = available.has('outland') ? outlandMoons.flatMap((_, index) => {
      const [x, y, size, depth] = positions['outland-body-' + index];
      netherWorlds.buttons[index].style.zIndex = String(worldDepthIndex(depth));
      if (depth > nearClipDepth) return [];
      const radius = size * unit * .5;
      return [{ index, x: x * width, y: y * height, radiusX: radius, radiusY: radius }];
    }) : [];
    netherWorlds.update(width, height, { localBodies });
    paintConnections();
  };
  const moonLoads = satellites.map(moon => loadMoonSurface(moon.id).then(texture => {
    moonViews.set(moon.id, texture);
    if (isVisible()) paintSatellite(moon, clock);
  }).catch(() => {}));
  const observer = new ResizeObserver(resize);
  observer.observe(element);
  const detailSurfaceObserver = new ResizeObserver(updateDetailSighting);
  detailSurfaceObserver.observe(detailSurface);
  const pointers = new Map();
  let cameraFrame;
  let suppressClick = false;
  const queueResize = () => {
    if (!cameraFrame) cameraFrame = requestAnimationFrame(() => { cameraFrame = undefined; resize(); });
  };
  const setZoom = value => {
    camera.zoom = Math.min(2.1 / framing.zoom, Math.max(framing.minZoom / framing.zoom, value));
  };
  const inputBlocked = () => browser.active || !element.hasAttribute('data-scene-ready') || element.inert ||
    element.matches('.has-celestial-focus') || element.querySelector('dialog[open]');
  let clearSuppressTimer;
  const uiControlsSelector = 'dialog,.worlds-tools,.worlds-view-picker,.celestial-detail,.worlds-browser';
  element.addEventListener('pointerdown', event => {
    if (!pointers.size) {
      clearTimeout(clearSuppressTimer);
      suppressClick = false;
    }
    if (inputBlocked() || (event.button !== 0 && event.pointerType !== 'touch') || event.target.closest(uiControlsSelector)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  });
  element.addEventListener('pointermove', event => {
    const previous = pointers.get(event.pointerId);
    if (!previous || inputBlocked()) return;
    const { clientX: x, clientY: y } = event;
    const dx = x - previous.x, dy = y - previous.y;
    if (!suppressClick && pointers.size === 1 && Math.hypot(dx, dy) < 5) return;
    suppressClick = true;
    try {
      if (!element.hasPointerCapture?.(event.pointerId)) element.setPointerCapture?.(event.pointerId);
    } catch { /* ignore */ }
    if (pointers.size > 1) {
      const other = [...pointers].find(([id]) => id !== event.pointerId)[1];
      setZoom(camera.zoom * Math.hypot(x - other.x, y - other.y) / Math.max(1, Math.hypot(previous.x - other.x, previous.y - other.y)));
      // Allow simultaneous 2-finger pan on touchscreens alongside pinch-zoom.
      camera.panX = Math.max(-.65, Math.min(.65, camera.panX + dx * .5 / Math.max(1, element.clientWidth)));
      camera.panY = Math.max(-.65, Math.min(.65, camera.panY + dy * .5 / Math.max(1, element.clientHeight)));
    } else if (event.shiftKey) {
      camera.panX = Math.max(-.65, Math.min(.65, camera.panX + dx / Math.max(1, element.clientWidth)));
      camera.panY = Math.max(-.65, Math.min(.65, camera.panY + dy / Math.max(1, element.clientHeight)));
    } else {
      camera.yaw -= dx * .007;
      camera.pitch = Math.max(-1.5, Math.min(1.5, camera.pitch + dy * .007));
    }
    pointers.set(event.pointerId, { x, y });
    queueResize();
  });
  const finishDrag = event => {
    pointers.delete(event.pointerId);
    if (!pointers.size && suppressClick) {
      clearTimeout(clearSuppressTimer);
      clearSuppressTimer = setTimeout(() => {
        if (!pointers.size) suppressClick = false;
      }, 400);
    }
  };
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
  element.addEventListener('lostpointercapture', event => {
    // A touch can transfer implicit capture from a child to the scene.
    if (event.target === element) finishDrag(event);
  });
  window.addEventListener('blur', () => {
    pointers.clear();
    suppressClick = false;
    clearTimeout(clearSuppressTimer);
  });
  element.addEventListener('click', event => {
    if (!suppressClick || !event.detail || event.target.closest(uiControlsSelector)) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  element.addEventListener('wheel', event => {
    if (inputBlocked()) return;
    event.preventDefault();
    const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 160 : 1;
    const delta = event.deltaY * scale;
    setZoom(camera.zoom * Math.exp(Math.max(-180, Math.min(180, -delta)) * .0017));
    queueResize();
  }, { passive: false });
  const preventGesture = event => {
    if (inputBlocked()) return;
    event.preventDefault();
  };
  element.addEventListener('gesturestart', preventGesture, { passive: false });
  element.addEventListener('gesturechange', preventGesture, { passive: false });
  element.addEventListener('keydown', event => {
    if (event.target !== element || inputBlocked() || event.ctrlKey || event.metaKey || event.altKey) return;
    const keys = { ArrowLeft: [-.16, 0], ArrowRight: [.16, 0], ArrowUp: [0, -.13], ArrowDown: [0, .13] };
    const turn = keys[event.key];
    if (turn) {
      camera.yaw += turn[0];
      camera.pitch = Math.max(-1.5, Math.min(1.5, camera.pitch + turn[1]));
    } else if (['+', '=', '-'].includes(event.key)) setZoom(camera.zoom * (event.key === '-' ? .87 : 1.15));
    else if (event.key === 'Home') Object.assign(camera, cameraHome);
    else return;
    event.preventDefault();
    queueResize();
  });
  function toggleRiftRoutes(event) {
    const target = event.type === 'focusout' || event.type === 'pointerout' ? event.relatedTarget : event.target;
    showRiftRoutes = Boolean(target instanceof Element && target.closest('.worlds-rift, [data-world="argus"]'));
    if (positions) paintConnections();
  }
  for (const event of ['focusin', 'focusout', 'pointerover', 'pointerout']) element.addEventListener(event, toggleRiftRoutes);
  element.addEventListener('moonfocuschange', syncMotion);
  document.addEventListener('visibilitychange', resize);
  reducedMotion.addEventListener('change', syncMotion);

  return {
    labelToggle,
    captureView: () => ({ ...camera }),
    restoreView(view) {
      cinematicMotion = undefined;
      Object.assign(camera, view);
      resize();
    },
    frameCinematic(alternate) {
      Object.assign(camera, cameraHome);
      if (alternate) Object.assign(camera, { yaw: .27, pitch: -.12, zoom: 1.08 });
      detail.close();
      for (const dialog of element.querySelectorAll('dialog[open]')) dialog.close();
    },
    pauseCinematic(paused) {
      if (!cinematicMotion || cinematicMotion.paused === paused) return;
      cinematicMotion.paused = paused;
      const now = performance.now();
      if (paused) cinematicMotion.pausedAt = now;
      else cinematicMotion.started += now - cinematicMotion.pausedAt;
    },
    cinematicDrift(shot, duration, paused) {
      const started = performance.now();
      const direction = shot.skyAngle || shot.reverse ? -1 : 1;
      cinematicMotion = { yaw: camera.yaw, pitch: camera.pitch, zoom: camera.zoom,
        arc: direction * .12, tilt: direction * .04, zoomRatio: direction < 0 ? .96 : 1.05,
        duration, started, lastUpdate: started, paused, pausedAt: started };
    },
    stopCinematicDrift() { cinematicMotion = undefined; },
    finderEntries() {
      const result = (key, name, category, subtitle, select, options) => ({
        key: 'scene/' + key, name: label(name), category, subtitle: label(subtitle), path: '#retail/worlds', select, ...options,
      });
      return [
        result('sun', azerothSunLore.name, 'sky', 'Star of Azeroth',
          trigger => selectSun(trigger), { currentWorlds: true, aliases: 'An’she Belore' }),
        result('twisting-nether', twistingNetherLore.name, 'worlds', twistingNetherLore.category,
          trigger => selectTwistingNether(trigger)),
        ...titans.filter(({ id }) => !distantWorldCatalog.some(world => world.id === id))
          .map(({ id, name, trait, choose }) => result(id, name, trait === 'Draenor moon' ? 'sky' : 'worlds', trait, choose)),
        ...netherWorlds.names.map((name, index) => result('outland-body-' + index, name, 'sky', 'Outland sky sighting',
          () => netherWorlds.select(index))),
        result('observatory', 'Ulduar Observatory', 'sky', 'Celestial displays', () => openObservatory?.(), { currentWorlds: true }),
        result('cosmic-forces', 'Cosmic forces', 'worlds', 'Warcraft cosmology', () => openCosmic?.(), { currentWorlds: true }),
        result('azeroth-sky', 'Azeroth’s sky', 'sky', 'Sky events', () => openAzerothSky?.(), { path: '#retail/world', currentAzeroth: true }),
        ...azerothSkyEvents.map(({ id, name }) => result(id, name, 'sky', 'Azeroth sky event', () => openAzerothSky?.(id), { path: '#retail/world', currentAzeroth: true })),
      ];
    },
    showMap() {
      detail.close();
      browser.showMap();
    },
    ready: () => sceneReady,
    marker(ids) {
      if (browser.active || !element.hasAttribute('data-scene-ready')) return null;
      const stars = [...element.querySelectorAll('[data-stellar]')].map(button => ({ id: button.dataset.stellar, button }));
      const markers = [...objects, ...stars];
      for (const id of ids) {
        const target = markers.find(body => body.id === id && !body.button.hidden && !body.button.disabled);
        if (!target) continue;
        const [x, y] = positions[id];
        return { id, center: [x * element.clientWidth, y * element.clientHeight] };
      }
      return null;
    },
    pose(id) {
      const body = bodies.find(body => body.id === id);
      if (!element.hasAttribute('data-scene-ready') || !body?.view || body.button.disabled) return null;
      const stage = element.getBoundingClientRect();
      const card = body.globe.getBoundingClientRect();
      if (!card.width || !card.height) return null;
      return {
        center: [card.left + card.width / 2 - stage.left, card.top + card.height / 2 - stage.top],
        radius: card.width * .4,
        view: body.view,
        light: directions.get(id),
      };
    },
    handoff(id, direction, spherical = false) {
      const pivot = positions?.[id];
      if (direction && pivot) {
        const stars = [...element.querySelectorAll('.stellar-anchor')].map(button => ({
          id: button.dataset.stellar || button.dataset.comet || 'shadowmoon-omens', button,
        }));
        for (const body of [...objects, ...stars, { id: 'outland', button: nether }, { id: 'twisting-nether', button: netherName }]) {
          const point = positions[body.id];
          body.button.style.setProperty('--departure-x', `${(point[0] - pivot[0]) * element.clientWidth * 2.3}px`);
          body.button.style.setProperty('--departure-y', `${(point[1] - pivot[1]) * element.clientHeight * 2.3}px`);
        }
        connections.style.transformOrigin = `${pivot[0] * 100}% ${pivot[1] * 100}%`;
      }
      if (direction) element.dataset.handoff = direction;
      else delete element.dataset.handoff;
      for (const body of bodies) body.button.toggleAttribute('data-handoff', spherical && body.id === id);
      element.inert = Boolean(direction);
    },
    closeInspector() {
      detail.close(false, false);
    },
    refreshLabels,
    refresh({ edition: nextEdition = 'retail', availableWorlds, loreDestinations = [], cinematic: nextCinematic = false, showEverdrifter = false, route } = {}) {
      const previousEdition = edition;
      const previousWorlds = [...available].join('/');
      edition = nextEdition;
      cinematic = nextCinematic;
      everdrifterAvailable = showEverdrifter;
      availableLore = new Set(loreDestinations);
      available = new Set(availableWorlds ?? (edition === 'retail' ? choices.filter(world => world.id !== 'skywall').map(world => world.id) : ['azeroth']));
      for (const rift of rifts) {
        rift.button.hidden = !available.has('argus') || !loreDestinations.includes(rift.id);
        if (!rift.button.hidden) available.add(rift.id);
      }
      for (const { button, id } of titans) {
        button.hidden = ['pale-lady', 'draenor-small-moon'].includes(id) ? !available.has('draenor') : !available.has('argus');
      }
      if (previousEdition !== edition || previousWorlds !== [...available].join('/')) detail.close();
      for (const { id, button } of bodies) {
        const unavailable = !available.has(id);
        button.disabled = unavailable;
        button.inert = unavailable;
      }
      const skywall = bodies.find(body => body.id === 'skywall');
      skywall.button.querySelector('.worlds-story').textContent = label(edition === 'forever'
        ? 'Zephras Isle · Plane of Air' : 'Elemental Plane of Air');
      refreshBrowser();
      resize();
      syncInspector(cinematic || element.hidden ? '' : (route ?? atlasRoute()));
      updateDetailSighting();
    },
  };
}
