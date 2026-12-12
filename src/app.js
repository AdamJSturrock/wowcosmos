import './about.js';
import './report-issue.js';
import { recordAtlasView, recordAudioTourEvent } from './analytics.js';
import { atlasNavigationUrl, atlasRoute, atlasUrl, clearQuestSearch, instanceBossFromSearch, instanceBossSearch, instanceFloorFromSearch, instanceFloorSearch, questIdFromSearch, streetViewPanoOptions, streetViewSearch, tourExitUrl, tourSearch } from './atlas-url.js';
import { waitForAtlasArtwork } from './atlas-loading.js';
import { createFinder } from './finder.js';
import { createMobileUx } from './mobile-ux.js';
import { getLocale, isSupportedLocale, loadLocale, localeFromPath, localeMeta, localizePath, renderLanguageSwitcher, setLocale, stripLocalePrefix, t, tr } from './i18n.js';
import { playPath } from './library-paths.js';
import { worldSkyRecord } from './worlds-sky-catalog.js';
import { atlasPath, eventAtlasPath, socialDestination } from './social-catalog.js';
import { retailTransitRoutes, routes, stops } from './travel.js';
import { createAtlasShare } from './share.js';
import { factions, routeKinds } from './geometry.js';
import { zoneById as foreverZoneById, routeById, escape } from './cartography.js';

import { createGlobe } from './globe.js';
import {
  constrainRetailScale, editableRetailPlaces, placementScaleLimit, readRetailLayout, readRetailPlacement,
  retailCoordinateExport, retailPlacementDefaults, retailPlacementPlace, saveRetailLayout, saveRetailPlacement, withRetailPlacement,
} from './retail-layout-editor.js';
import { catalogForExpansion, displayMapRegion, editions, focusFor } from './editions.js';
import { createCinematicMode } from './cinematic-mode.js';
import { createCinematic3DStage, createCinematicStage, resolveCinematicArtwork } from './cinematic-stage.js';
import { createAudioTours } from './audio-tours.js';
import { createAudioTourStage } from './audio-tour-stage.js';
import { audioTourCategoryLabel } from './audio-tours-data.js';
import { audioToursForView } from './audio-tour-placements.js';
import { buildLegPath, resolveStopWorldPoint } from './character-journey.js';
import { adjacentExpansion, cinematicScaleBand, cinematicSurfaceKey, tourStops } from './cinematic-tour.js';
import { placeLore } from './place-lore.js';
import { renderPlaceBookLinks } from './library-links.js';
import { activateVideoFacade, renderPlaceVideos, resetVideoFacades } from './videos-embed.js';
import { renderAtlasArchiveShelf } from './atlas-archives.js';
import { archiveText } from './archives-copy.js';
import { renderPlaceMusic, resetZoneMusic, toggleZoneMusic } from './zone-music-player.js';
import { createLoreGallery, placeMedia, renderLoreReferences } from './lore-media.js';
import { atlasTravelAnswer, createLocationLoreDialog, locationLore, locationMetaDescription, locationPageTitle } from './location-lore.js';
import { atlasTravelLabels } from './atlas-travel-locales.js';
import { expansions, foreverExpansion, expansionById, expansionAt, availableAtExpansion, worldsForExpansion, worldsExploreNext } from './expansion-timeline.js';
import { cosmicMapIds } from './cosmic-relations.js';
import { createWorldsScene } from './worlds-scene.js';
import { createCelestialSightings, huntAvailable } from './celestial-sightings.js';
import { registerCollectionInspect3D } from './collection-book.js';
import { achievementsKey, createAchievementsProgress } from './achievements.js';
import { createAchievementsUI } from './achievements-ui.js';
import { achLabel } from './achievements-i18n.js';
import { aqRaidMaps, aqScarabWall, zulGurub } from './aq-layout.js';
import { createRegionSoundtrack } from './region-soundtrack.js';
import { greaterVoidPortal, midnightLegacyPaths } from './midnight-offworld.js';
import { cavernsOfTimeHub } from './caverns-of-time.js';
import { isMurlocMode, murlocize, setMurlocMode, subscribeMurlocMode } from './murloc-mode.js';
import { telAbim } from './azeroth-islands.js';
import { portalDestination, portalLinksFor } from './world-portals.js';
import { landmarkChartPoint, resolveWorldLandmark } from './world-landmarks.js';
import { evaluatePatrolPosition, resolveWorldBossRoamer } from './world-bosses-map.js';
import { createLaunchEventController, LAUNCH_EVENTS, LAUNCH_EVENT_BY_ID, PATCH_EVENTS, anyLaunchEventById, resolveEventLocation, resolveTimelineEvent } from './launch-events.js';
import { activeInstanceChart, hubVisibleMembers, instanceFloorFor, instanceSelectionFor, instanceHubById, resolveInstanceFloorStack, resolveInstanceForPlace, splitChartForInstanceFloor } from './instances.js';
import { renderInstanceSidebar } from './instance-sidebar.js';
import { defaultGatheringState, getCachedShard, shardForState } from './gathering.js';
import { createGatheringController, loadSavedGatheringPrefs, searchWorldDiscovery } from './gathering-ui.js';
import { earlierDreamChart, emeraldDreamChart, emeraldDreamEcho } from './emerald-dream.js';
import { createEarthControls } from './map-earth-controls.js';
import { FALLBACK_STREETVIEW_CATALOG, STREETVIEW_REGIONS, deriveStreetViewRoads, loadStreetViewCatalog, resolveAnyStreetViewEntry, resolveInstanceStreetViewEntry } from './streetview-data.js';
import { CASC_WORLD_REGIONS, decodeStreetView3DParam, encodeStreetView3DParam, inferAtmosphereForPoint } from './streetview-world-coords.js';
import { createStreetViewCoverageLayer } from './streetview-coverage.js';
import { createPegmanController, createWayfarerPegmanSvg } from './streetview-pegman.js';
import { createStreetViewViewer } from './streetview-viewer.js';

const pathLocale = localeFromPath(location.pathname);
const metaLocale = document.querySelector('meta[name="atlas-locale"]')?.content || document.documentElement.lang;
const activeLocale = pathLocale !== 'en' ? pathLocale : (isSupportedLocale(metaLocale) ? metaLocale : 'en');
setLocale(activeLocale);
if (activeLocale !== 'en') await loadLocale(activeLocale, ['core', 'lore', 'audio']);
document.documentElement.lang = activeLocale;

const appUi = {
  fr: {
    'Atlas directory': 'Répertoire de l’atlas',
    'Interactive atlas': 'Atlas interactif',
    'Map location': 'Position sur la carte',
    'Worlds view': 'Vue des mondes',
    'Atlas options': 'Options de l’atlas',
    'Map overlays': 'Couches de carte',
    'Overlay surface capital maps': 'Superposer les plans des capitales',
    'Retail globe layout': 'Disposition du globe Retail',
    'Retail map placement': 'Placement de la carte Retail',
    'Globe placement': 'Placement sur le globe',
    'Continent scale': 'Échelle du continent',
    'Decrease continent scale': 'Réduire l’échelle du continent',
    'Increase continent scale': 'Agrandir l’échelle du continent',
    'Great Dark Beyond. Use arrow keys to orbit, plus or minus to zoom, and Home to reset.': 'La Grande Ténèbre de l’Au-delà. Utilisez les flèches pour orbiter, + ou − pour zoomer et Origine pour réinitialiser.',
    '3D globe of Azeroth. Drag or use arrow keys to rotate.': 'Globe 3D d’Azeroth. Glissez ou utilisez les flèches pour pivoter.',
    'Recovered fleet': 'Flotte retrouvée',
    'Related maps': 'Cartes associées',
    'Sharing options': 'Options de partage',
    'Text to copy': 'Texte à copier',
    'Share on X': 'Partager sur X',
    'Share on Bluesky': 'Partager sur Bluesky',
    'Share on Reddit': 'Partager sur Reddit',
    'Map zoom': 'Zoom de la carte',
    'Map legend': 'Légende de la carte',
    'Cinematic tour': 'Mode cinématique',
    'Exit cinematic mode (Esc)': 'Quitter le mode cinématique (Échap)',
    'Expansion timeline': 'Chronologie des extensions',
    'Scroll to earlier eras': 'Faire défiler vers les époques précédentes',
    'Scroll to later eras': 'Faire défiler vers les époques suivantes',
    'Close About WoWCosmos': 'Fermer À propos de WoWCosmos',
    'Made by': 'Créé par',
    'Open source': 'Code source ouvert',
    'View on GitHub': 'Voir sur GitHub',
    'Found something missing, broken, or wrong?': 'Quelque chose manque, est cassé ou erroné ?',
    'Contributions are welcome.': 'Les contributions sont les bienvenues.',
    'WoWCosmos is an independent fan atlas. World of Warcraft and its artwork belong to Blizzard Entertainment.': 'WoWCosmos est un atlas indépendant créé par un fan. World of Warcraft et ses illustrations appartiennent à Blizzard Entertainment.',
    'Analytics preferences': 'Préférences d’analyse',
    'Close Finder': 'Fermer la recherche',
    'Result category': 'Catégorie de résultat',
    'Finder results': 'Résultats de recherche',
    'Show more results': 'Afficher plus de résultats',
    '← Back to results': '← Retour aux résultats',
    'World of Warcraft Main Theme': 'Thème principal de World of Warcraft',
    'Classic branch': 'Branche Classique',
    'In this area': 'Dans cette zone',
    'Worlds & realms': 'Mondes et royaumes',
    Regions: 'Régions',
    Zones: 'Zones',
    Portals: 'Portails',
    'Legion Order Halls': 'Domaines de classe de Legion',
    'Island Expeditions': 'Explorations des îles',
    Islands: 'Îles',
    Capitals: 'Capitales',
    'No matching places.': 'Aucun lieu correspondant.',
    'On this map': 'Sur cette carte',
    'Related places': 'Lieux associés',
    'Worlds and realms': 'Mondes et royaumes',
    'Skywall · Elemental Plane of Air': 'Mur-Céleste · Plan élémentaire de l’Air',
    Capital: 'Capitale',
    'Beneath Azeroth': 'Sous Azeroth',
    'Drag to rotate. Select a region to explore.': 'Glissez pour pivoter. Sélectionnez une région à explorer.',
    'Select a zone on the map to zoom in.': 'Sélectionnez une zone sur la carte pour zoomer.',
    'Drag to rotate. Scroll to zoom.': 'Glissez pour pivoter. Molette pour zoomer.',
    'Select the continent in the breadcrumb to zoom back out.': 'Sélectionnez le continent dans le fil d’Ariane pour dézoomer.',
    'Skyborne starting zone · Levels 1–12': 'Zone de départ des Fils du Ciel · Niveaux 1–12',
    'Drag to orbit · Pinch to zoom': 'Glisser pour orbiter · Pincer pour zoomer',
    'Drag to orbit · Shift-drag to pan · Scroll to zoom': 'Glisser pour orbiter · Maj+glisser pour déplacer · Molette pour zoomer',
    'Retail map artwork': 'Cartographie Retail',
    'Drag to rotate the crust or pan when zoomed in.': 'Glissez pour pivoter ou déplacez une fois zoomé.',
    'Drag to pan.': 'Glissez pour déplacer.',
    'Drag to rotate.': 'Glissez pour pivoter.',
    Ship: 'Navire',
    'Zeppelin / airship': 'Zeppelin / aéronef',
    Tram: 'Tram',
    'Flight paths': 'Trajets aériens',
    Zeppelin: 'Zeppelin',
    Airship: 'Aéronef',
    Contested: 'Contesté',
    Neutral: 'Neutre',
    'Close details': 'Fermer les détails',
    'Travel guide': 'Guide de voyage',
    'Place reference': 'Référence du lieu',
    'Classic raid map': 'Carte de raid Classic',
    'Forever client map': 'Carte du client Forever',
    'Forever raid schedule': 'Calendrier des raids Forever',
    'Level 60 · 20-player raid. The entrance is east of Lake Nazferiti.': 'Niveau 60 · Raid à 20 joueurs. L’entrée se trouve à l’est du lac Nazferiti.',
    'The entrance and map art appear in the Forever client. Blizzard has yet to announce an unlock date.': 'L’entrée et la carte apparaissent dans le client Forever. Blizzard n’a pas encore annoncé de date d’ouverture.',
    'The Scarab Wall leads to the 20-player Ruins and 40-player Temple raids.': 'Le Mur du Scarabée mène aux Ruines (20 joueurs) et au Temple (40 joueurs).',
    'The gates are shown on the Silithus chart. Blizzard has not announced an Ahn’Qiraj raid date for Forever.': 'Les portes figurent sur la carte de Silithus. Blizzard n’a pas encore annoncé de date pour Ahn’Qiraj dans Forever.',
    'Drag a coastline or island to move it. Select a handle and use the arrow keys to fine-tune. Use + and − to resize.': 'Faites glisser une côte ou une île pour la déplacer. Sélectionnez une poignée et utilisez les flèches pour ajuster, + et − pour redimensionner.',
    'Coordinates copied.': 'Coordonnées copiées.',
    'Globe placement coordinates': 'Coordonnées de placement du globe',
    'Coordinates selected. Use your copy shortcut.': 'Coordonnées sélectionnées. Utilisez votre raccourci de copie.',
    'Globe layout reset.': 'Disposition du globe réinitialisée.',
    routeHeading: kind => `Itinéraires (${kind})`,
    levels: v => `Niveaux ${v}`,
    factionCap: f => `Capitale (${f})`,
    featuredIn: era => `À l’affiche dans ${era}`,
    mapAria: (name, instr) => `Carte : ${name}. ${instr} Utilisez + ou − pour zoomer.`,
    routeMeta: (mode, fac) => `${mode} · ${fac}`,
    tourChapter: (era, n, total) => `${era} · ${n} sur ${total}`,
  },
  es: {
    'Atlas directory': 'Directorio del atlas',
    'Interactive atlas': 'Atlas interactivo',
    'Map location': 'Ubicación en el mapa',
    'Worlds view': 'Vista de mundos',
    'Atlas options': 'Opciones del atlas',
    'Map overlays': 'Capas del mapa',
    'Overlay surface capital maps': 'Superponer mapas de capitales',
    'Retail globe layout': 'Diseño del globo Retail',
    'Retail map placement': 'Posición del mapa Retail',
    'Globe placement': 'Posición en el globo',
    'Continent scale': 'Escala del continente',
    'Decrease continent scale': 'Reducir escala del continente',
    'Increase continent scale': 'Aumentar escala del continente',
    'Great Dark Beyond. Use arrow keys to orbit, plus or minus to zoom, and Home to reset.': 'La Gran Oscuridad del Más Allá. Usa las flechas para orbitar, + o − para hacer zoom e Inicio para restablecer.',
    '3D globe of Azeroth. Drag or use arrow keys to rotate.': 'Globo 3D de Azeroth. Arrastra o usa las flechas para rotar.',
    'Recovered fleet': 'Flota recuperada',
    'Related maps': 'Mapas relacionados',
    'Sharing options': 'Opciones para compartir',
    'Text to copy': 'Texto para copiar',
    'Share on X': 'Compartir en X',
    'Share on Bluesky': 'Compartir en Bluesky',
    'Share on Reddit': 'Compartir en Reddit',
    'Map zoom': 'Zoom del mapa',
    'Map legend': 'Leyenda del mapa',
    'Cinematic tour': 'Recorrido cinemático',
    'Exit cinematic mode (Esc)': 'Salir del modo cinemático (Esc)',
    'Expansion timeline': 'Cronología de expansiones',
    'Scroll to earlier eras': 'Desplazar a eras anteriores',
    'Scroll to later eras': 'Desplazar a eras posteriores',
    'Close About WoWCosmos': 'Cerrar Acerca de WoWCosmos',
    'Made by': 'Creado por',
    'Open source': 'Código abierto',
    'View on GitHub': 'Ver en GitHub',
    'Found something missing, broken, or wrong?': '¿Falta algo, está roto o incorrecto?',
    'Contributions are welcome.': 'Las contribuciones son bienvenidas.',
    'WoWCosmos is an independent fan atlas. World of Warcraft and its artwork belong to Blizzard Entertainment.': 'WoWCosmos es un atlas independiente creado por un fan. World of Warcraft y su arte pertenecen a Blizzard Entertainment.',
    'Analytics preferences': 'Preferencias de analítica',
    'Close Finder': 'Cerrar buscador',
    'Result category': 'Categoría de resultados',
    'Finder results': 'Resultados del buscador',
    'Show more results': 'Mostrar más resultados',
    '← Back to results': '← Volver a los resultados',
    'World of Warcraft Main Theme': 'Tema principal de World of Warcraft',
    'Classic branch': 'Rama Clásica',
    'In this area': 'En esta zona',
    'Worlds & realms': 'Mundos y reinos',
    Regions: 'Regiones',
    Zones: 'Zonas',
    Portals: 'Portales',
    'Legion Order Halls': 'Sedes de clase de Legion',
    'Island Expeditions': 'Expediciones insulares',
    Islands: 'Islas',
    Capitals: 'Capitales',
    'No matching places.': 'No hay lugares coincidentes.',
    'On this map': 'En este mapa',
    'Related places': 'Lugares relacionados',
    'Worlds and realms': 'Mundos y reinos',
    'Skywall · Elemental Plane of Air': 'Muro Celeste · Plano elemental del Aire',
    Capital: 'Capital',
    'Beneath Azeroth': 'Bajo Azeroth',
    'Drag to rotate. Select a region to explore.': 'Arrastra para rotar. Selecciona una región para explorar.',
    'Select a zone on the map to zoom in.': 'Selecciona una zona en el mapa para acercar.',
    'Drag to rotate. Scroll to zoom.': 'Arrastra para rotar. Rueda para hacer zoom.',
    'Select the continent in the breadcrumb to zoom back out.': 'Selecciona el continente en la ruta de navegación para alejar.',
    'Skyborne starting zone · Levels 1–12': 'Zona inicial de los Hijos del Cielo · Niveles 1–12',
    'Drag to orbit · Pinch to zoom': 'Arrastrar para orbitar · Pellizcar para hacer zoom',
    'Drag to orbit · Shift-drag to pan · Scroll to zoom': 'Arrastrar para orbitar · Mayús+arrastrar para desplazar · Rueda para hacer zoom',
    'Retail map artwork': 'Mapa de Retail',
    'Drag to rotate the crust or pan when zoomed in.': 'Arrastra para rotar o desplázate al acercar.',
    'Drag to pan.': 'Arrastra para desplazar.',
    'Drag to rotate.': 'Arrastra para rotar.',
    Ship: 'Barco',
    'Zeppelin / airship': 'Zepelín / aeroplano',
    Tram: 'Tranvía',
    'Flight paths': 'Rutas de vuelo',
    Zeppelin: 'Zepelín',
    Airship: 'Aeroplano',
    Contested: 'En disputa',
    Neutral: 'Neutral',
    'Close details': 'Cerrar detalles',
    'Travel guide': 'Guía de viaje',
    'Place reference': 'Referencia del lugar',
    'Classic raid map': 'Mapa de banda Classic',
    'Forever client map': 'Mapa del cliente Forever',
    'Forever raid schedule': 'Calendario de bandas de Forever',
    'Level 60 · 20-player raid. The entrance is east of Lake Nazferiti.': 'Nivel 60 · Banda de 20 jugadores. La entrada está al este del Lago Nazferiti.',
    'The entrance and map art appear in the Forever client. Blizzard has yet to announce an unlock date.': 'La entrada y el mapa aparecen en el cliente Forever. Blizzard aún no ha anunciado fecha.',
    'The Scarab Wall leads to the 20-player Ruins and 40-player Temple raids.': 'El Muro del Escarabajo conduce a las Ruinas (20 jugadores) y al Templo (40 jugadores).',
    'The gates are shown on the Silithus chart. Blizzard has not announced an Ahn’Qiraj raid date for Forever.': 'Las puertas aparecen en el mapa de Silithus. Blizzard no ha anunciado fecha de Ahn’Qiraj para Forever.',
    'Drag a coastline or island to move it. Select a handle and use the arrow keys to fine-tune. Use + and − to resize.': 'Arrastra una costa o isla para moverla. Usa un selector y las flechas para ajustar, + y − para cambiar tamaño.',
    'Coordinates copied.': 'Coordenadas copiadas.',
    'Globe placement coordinates': 'Coordenadas de posición del globo',
    'Coordinates selected. Use your copy shortcut.': 'Coordenadas seleccionadas. Usa tu atajo para copiar.',
    'Globe layout reset.': 'Diseño del globo restablecido.',
    routeHeading: kind => `Rutas (${kind})`,
    levels: v => `Niveles ${v}`,
    factionCap: f => `Capital (${f})`,
    featuredIn: era => `Destacado en ${era}`,
    mapAria: (name, instr) => `Mapa de ${name}. ${instr} Usa + o − para hacer zoom.`,
    routeMeta: (mode, fac) => `${mode} · ${fac}`,
    tourChapter: (era, n, total) => `${era} · ${n} de ${total}`,
  },
  de: {
    'Atlas directory': 'Atlasverzeichnis',
    'Interactive atlas': 'Interaktiver Atlas',
    'Map location': 'Kartenposition',
    'Worlds view': 'Weltenansicht',
    'Atlas options': 'Atlasoptionen',
    'Map overlays': 'Kartenebenen',
    'Overlay surface capital maps': 'Stadtkarten auf Oberfläche einblenden',
    'Retail globe layout': 'Retail-Globus-Layout',
    'Retail map placement': 'Retail-Kartenplatzierung',
    'Globe placement': 'Globusplatzierung',
    'Continent scale': 'Kontinentmaßstab',
    'Decrease continent scale': 'Kontinentmaßstab verkleinern',
    'Increase continent scale': 'Kontinentmaßstab vergrößern',
    'Great Dark Beyond. Use arrow keys to orbit, plus or minus to zoom, and Home to reset.': 'Die Großen Dunklen Weiten. Pfeiltasten zum Kreisen, + oder − zum Zoomen und Pos1 zum Zurücksetzen.',
    '3D globe of Azeroth. Drag or use arrow keys to rotate.': '3D-Globus von Azeroth. Ziehen oder Pfeiltasten zum Drehen.',
    'Recovered fleet': 'Geborgene Flotte',
    'Related maps': 'Verwandte Karten',
    'Sharing options': 'Teilen-Optionen',
    'Text to copy': 'Text zum Kopieren',
    'Share on X': 'Auf X teilen',
    'Share on Bluesky': 'Auf Bluesky teilen',
    'Share on Reddit': 'Auf Reddit teilen',
    'Map zoom': 'Kartenzoom',
    'Map legend': 'Kartenlegende',
    'Cinematic tour': 'Filmische Tour',
    'Exit cinematic mode (Esc)': 'Filmischen Modus beenden (Esc)',
    'Expansion timeline': 'Erweiterungs-Zeitlinie',
    'Scroll to earlier eras': 'Zu früheren Ären scrollen',
    'Scroll to later eras': 'Zu späteren Ären scrollen',
    'Close About WoWCosmos': 'Über WoWCosmos schließen',
    'Made by': 'Erstellt von',
    'Open source': 'Open Source',
    'View on GitHub': 'Auf GitHub ansehen',
    'Found something missing, broken, or wrong?': 'Fehlt etwas, ist etwas defekt oder falsch?',
    'Contributions are welcome.': 'Beiträge sind willkommen.',
    'WoWCosmos is an independent fan atlas. World of Warcraft and its artwork belong to Blizzard Entertainment.': 'WoWCosmos ist ein unabhängiger Fan-Atlas. World of Warcraft und seine Grafiken gehören Blizzard Entertainment.',
    'Analytics preferences': 'Analyse-Einstellungen',
    'Close Finder': 'Suche schließen',
    'Result category': 'Ergebniskategorie',
    'Finder results': 'Suchergebnisse',
    'Show more results': 'Mehr Ergebnisse anzeigen',
    '← Back to results': '← Zurück zu den Ergebnissen',
    'World of Warcraft Main Theme': 'World of Warcraft Hauptthema',
    'Classic branch': 'Classic-Zweig',
    'In this area': 'In diesem Gebiet',
    'Worlds & realms': 'Welten & Reiche',
    Regions: 'Regionen',
    Zones: 'Gebiete',
    Portals: 'Portale',
    'Legion Order Halls': 'Ordenshallen von Legion',
    'Island Expeditions': 'Inselexpeditionen',
    Islands: 'Inseln',
    Capitals: 'Hauptstädte',
    'No matching places.': 'Keine passenden Orte.',
    'On this map': 'Auf dieser Karte',
    'Related places': 'Verwandte Orte',
    'Worlds and realms': 'Welten und Reiche',
    'Skywall · Elemental Plane of Air': 'Himmelswall · Elementarebene der Luft',
    Capital: 'Hauptstadt',
    'Beneath Azeroth': 'Unter Azeroth',
    'Drag to rotate. Select a region to explore.': 'Ziehen zum Drehen. Wähle eine Region zum Erkunden.',
    'Select a zone on the map to zoom in.': 'Wähle ein Gebiet auf der Karte zum Hineinzoomen.',
    'Drag to rotate. Scroll to zoom.': 'Ziehen zum Drehen. Scrollen zum Zoomen.',
    'Select the continent in the breadcrumb to zoom back out.': 'Wähle den Kontinent im Pfad oben, um herauszuzoomen.',
    'Skyborne starting zone · Levels 1–12': 'Startgebiet der Himmelsgeborenen · Stufen 1–12',
    'Drag to orbit · Pinch to zoom': 'Ziehen zum Kreisen · Aufziehen zum Zoomen',
    'Drag to orbit · Shift-drag to pan · Scroll to zoom': 'Ziehen zum Kreisen · Umschalt+Ziehen zum Verschieben · Scrollen zum Zoomen',
    'Retail map artwork': 'Retail-Kartenwerk',
    'Drag to rotate the crust or pan when zoomed in.': 'Ziehen zum Drehen oder bei Zoom verschieben.',
    'Drag to pan.': 'Ziehen zum Verschieben.',
    'Drag to rotate.': 'Ziehen zum Drehen.',
    Ship: 'Schiff',
    'Zeppelin / airship': 'Zeppelin / Luftschiff',
    Tram: 'Tiefenbahn',
    'Flight paths': 'Flugrouten',
    Zeppelin: 'Zeppelin',
    Airship: 'Luftschiff',
    Contested: 'Umkämpft',
    Neutral: 'Neutral',
    'Close details': 'Details schließen',
    'Travel guide': 'Reiseführer',
    'Place reference': 'Ortsreferenz',
    'Classic raid map': 'Classic-Schlachtzugskarte',
    'Forever client map': 'Forever-Clientkarte',
    'Forever raid schedule': 'Forever-Schlachtzugszeitplan',
    'Level 60 · 20-player raid. The entrance is east of Lake Nazferiti.': 'Stufe 60 · 20-Spieler-Schlachtzug. Der Eingang liegt östlich des Nazferitisees.',
    'The entrance and map art appear in the Forever client. Blizzard has yet to announce an unlock date.': 'Eingang und Karte erscheinen im Forever-Client. Blizzard hat noch kein Datum bekannt gegeben.',
    'The Scarab Wall leads to the 20-player Ruins and 40-player Temple raids.': 'Der Skarabäuswall führt zu den Ruinen (20 Spieler) und dem Tempel (40 Spieler).',
    'The gates are shown on the Silithus chart. Blizzard has not announced an Ahn’Qiraj raid date for Forever.': 'Die Tore sind auf der Silithus-Karte eingezeichnet. Blizzard hat für Forever noch keinen Termin für Ahn’Qiraj genannt.',
    'Drag a coastline or island to move it. Select a handle and use the arrow keys to fine-tune. Use + and − to resize.': 'Ziehe eine Küste oder Insel zum Verschieben. Wähle einen Punkt und nutze die Pfeiltasten zur Feinjustierung sowie + und − zum Skalieren.',
    'Coordinates copied.': 'Koordinaten kopiert.',
    'Globe placement coordinates': 'Globus-Platzierungskoordinaten',
    'Coordinates selected. Use your copy shortcut.': 'Koordinaten markiert. Verwende deinen Kopierbefehl.',
    'Globe layout reset.': 'Globus-Layout zurückgesetzt.',
    routeHeading: kind => `Routen (${kind})`,
    levels: v => `Stufen ${v}`,
    factionCap: f => `Hauptstadt (${f})`,
    featuredIn: era => `Im Fokus in ${era}`,
    mapAria: (name, instr) => `Karte von ${name}. ${instr} Mit + oder − zoomen.`,
    routeMeta: (mode, fac) => `${mode} · ${fac}`,
    tourChapter: (era, n, total) => `${era} · ${n} von ${total}`,
  },
  it: {
    'Atlas directory': 'Indice dell’atlante',
    'Interactive atlas': 'Atlante interattivo',
    'Map location': 'Posizione sulla mappa',
    'Worlds view': 'Vista dei mondi',
    'Atlas options': 'Opzioni dell’atlante',
    'Map overlays': 'Livelli mappa',
    'Overlay surface capital maps': 'Sovrapponi mappe delle capitali',
    'Retail globe layout': 'Layout globo Retail',
    'Retail map placement': 'Posizionamento mappa Retail',
    'Globe placement': 'Posizionamento sul globo',
    'Continent scale': 'Scala del continente',
    'Decrease continent scale': 'Riduci scala del continente',
    'Increase continent scale': 'Aumenta scala del continente',
    'Great Dark Beyond. Use arrow keys to orbit, plus or minus to zoom, and Home to reset.': 'La Grande Oscurità. Usa le frecce per orbitare, + o − per ingrandire e Inizio per reimpostare.',
    '3D globe of Azeroth. Drag or use arrow keys to rotate.': 'Globo 3D di Azeroth. Trascina o usa le frecce per ruotare.',
    'Recovered fleet': 'Flotta recuperata',
    'Related maps': 'Mappe correlate',
    'Sharing options': 'Opzioni di condivisione',
    'Text to copy': 'Testo da copiare',
    'Share on X': 'Condividi su X',
    'Share on Bluesky': 'Condividi su Bluesky',
    'Share on Reddit': 'Condividi su Reddit',
    'Map zoom': 'Zoom della mappa',
    'Map legend': 'Legenda della mappa',
    'Cinematic tour': 'Tour cinematografico',
    'Exit cinematic mode (Esc)': 'Esci dalla modalità cinematografica (Esc)',
    'Expansion timeline': 'Cronologia delle espansioni',
    'Scroll to earlier eras': 'Scorri alle ere precedenti',
    'Scroll to later eras': 'Scorri alle ere successive',
    'Close About WoWCosmos': 'Chiudi Info su WoWCosmos',
    'Made by': 'Creato da',
    'Open source': 'Open source',
    'View on GitHub': 'Vedi su GitHub',
    'Found something missing, broken, or wrong?': 'Manca qualcosa, è rotto o errato?',
    'Contributions are welcome.': 'I contributi sono benvenuti.',
    'WoWCosmos is an independent fan atlas. World of Warcraft and its artwork belong to Blizzard Entertainment.': 'WoWCosmos è un atlante indipendente creato da un fan. World of Warcraft e le sue opere appartengono a Blizzard Entertainment.',
    'Analytics preferences': 'Preferenze statistiche',
    'Close Finder': 'Chiudi ricerca',
    'Result category': 'Categoria risultati',
    'Finder results': 'Risultati di ricerca',
    'Show more results': 'Mostra più risultati',
    '← Back to results': '← Torna ai risultati',
    'World of Warcraft Main Theme': 'Tema principale di World of Warcraft',
    'Classic branch': 'Ramo Classic',
    'In this area': 'In questa zona',
    'Worlds & realms': 'Mondi e regni',
    Regions: 'Regioni',
    Zones: 'Zone',
    Portals: 'Portali',
    'Legion Order Halls': 'Enclavi di Classe di Legion',
    'Island Expeditions': 'Spedizioni sulle Isole',
    Islands: 'Isole',
    Capitals: 'Capitali',
    'No matching places.': 'Nessun luogo corrispondente.',
    'On this map': 'Su questa mappa',
    'Related places': 'Luoghi correlati',
    'Worlds and realms': 'Mondi e regni',
    'Skywall · Elemental Plane of Air': 'Muro Celeste · Piano Elementale dell’Aria',
    Capital: 'Capitale',
    'Beneath Azeroth': 'Sotto Azeroth',
    'Drag to rotate. Select a region to explore.': 'Trascina per ruotare. Seleziona una regione da esplorare.',
    'Select a zone on the map to zoom in.': 'Seleziona una zona sulla mappa per ingrandire.',
    'Drag to rotate. Scroll to zoom.': 'Trascina per ruotare. Scorri per ingrandire.',
    'Select the continent in the breadcrumb to zoom back out.': 'Seleziona il continente nel percorso in alto per tornare indietro.',
    'Skyborne starting zone · Levels 1–12': 'Zona iniziale dei Figli del Cielo · Livelli 1–12',
    'Drag to orbit · Pinch to zoom': 'Trascina per orbitare · Pizzica per ingrandire',
    'Drag to orbit · Shift-drag to pan · Scroll to zoom': 'Trascina per orbitare · Maiusc+trascina per spostare · Scorri per ingrandire',
    'Retail map artwork': 'Mappa Retail',
    'Drag to rotate the crust or pan when zoomed in.': 'Trascina per ruotare o sposta con lo zoom.',
    'Drag to pan.': 'Trascina per spostare.',
    'Drag to rotate.': 'Trascina per ruotare.',
    Ship: 'Nave',
    'Zeppelin / airship': 'Zeppelin / aeronave',
    Tram: 'Tram',
    'Flight paths': 'Rotte di volo',
    Zeppelin: 'Zeppelin',
    Airship: 'Aeronave',
    Contested: 'Contesa',
    Neutral: 'Neutrale',
    'Close details': 'Chiudi dettagli',
    'Travel guide': 'Guida di viaggio',
    'Place reference': 'Riferimento luogo',
    'Classic raid map': 'Mappa incursione Classic',
    'Forever client map': 'Mappa client Forever',
    'Forever raid schedule': 'Calendario incursioni Forever',
    'Level 60 · 20-player raid. The entrance is east of Lake Nazferiti.': 'Livello 60 · Incursione da 20 giocatori. L’ingresso è a est del Lago Nazferiti.',
    'The entrance and map art appear in the Forever client. Blizzard has yet to announce an unlock date.': 'L’ingresso e la mappa compaiono nel client Forever. Blizzard non ha ancora annunciato la data.',
    'The Scarab Wall leads to the 20-player Ruins and 40-player Temple raids.': 'Il Muro dello Scarabeo conduce alle Rovine (20 giocatori) e al Tempio (40 giocatori).',
    'The gates are shown on the Silithus chart. Blizzard has not announced an Ahn’Qiraj raid date for Forever.': 'I cancelli sono mostrati sulla mappa di Silitus. Blizzard non ha annunciato la data per Ahn’Qiraj su Forever.',
    'Drag a coastline or island to move it. Select a handle and use the arrow keys to fine-tune. Use + and − to resize.': 'Trascina una costa o isola per spostarla. Seleziona un punto e usa le frecce per rifinire, + e − per ridimensionare.',
    'Coordinates copied.': 'Coordinate copiate.',
    'Globe placement coordinates': 'Coordinate di posizionamento del globo',
    'Coordinates selected. Use your copy shortcut.': 'Coordinate selezionate. Usa il comando di copia.',
    'Globe layout reset.': 'Disposizione del globo reimpostata.',
    routeHeading: kind => `Rotte (${kind})`,
    levels: v => `Livelli ${v}`,
    factionCap: f => `Capitale (${f})`,
    featuredIn: era => `In evidenza in ${era}`,
    mapAria: (name, instr) => `Mappa di ${name}. ${instr} Usa + o − per ingrandire.`,
    routeMeta: (mode, fac) => `${mode} · ${fac}`,
    tourChapter: (era, n, total) => `${era} · ${n} di ${total}`,
  },
};

function textLabel(text, locale = getLocale()) {
  if (!text || !locale || locale === 'en') return text;
  const translated = tr(text, locale);
  if (translated !== text) return translated;
  return appUi[locale]?.[text] || text;
}

function label(text, locale = getLocale()) {
  if (!text) return text;
  const resolved = textLabel(text, locale);
  return isMurlocMode() ? murlocize(resolved) : resolved;
}

function uiFmt(key, fallback, ...args) {
  const locale = getLocale();
  if (locale === 'en') return fallback(...args);
  const fn = appUi[locale]?.[key];
  return fn ? fn(...args) : fallback(...args);
}

function translateTemplate(key, fallback, vars) {
  const locale = getLocale();
  const result = locale && locale !== 'en' ? t(key, vars, locale) : key;
  if (result !== key) return result;
  if (!vars) return fallback;
  return fallback.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) => (
    Object.hasOwn(vars, name) && vars[name] != null ? String(vars[name]) : match
  ));
}

function ensureLanguageSwitchers() {
  const locale = getLocale();
  const basePath = stripLocalePrefix(location.pathname);
  if (!document.querySelector('[data-lang-switcher]')) {
    const libraryButton = document.querySelector('.atlas-library');
    if (libraryButton) {
      libraryButton.insertAdjacentHTML('beforebegin', renderLanguageSwitcher({ basePath, locale, variant: 'atlas' }));
    }
  }
  if (!document.querySelector('#atlas-overflow .lang-switcher-inline')) {
    document.querySelector('#atlas-overflow')?.insertAdjacentHTML('beforeend', renderLanguageSwitcher({ basePath, locale, variant: 'overflow' }));
  }
}

function updateLanguageSwitchers(routeHash) {
  const locale = getLocale();
  const current = localeMeta(locale);
  const langLabel = label('Language', locale);
  const desktop = document.querySelector('[data-lang-switcher]');
  if (desktop) {
    const summary = desktop.querySelector('summary');
    const codeSpan = summary?.querySelector('span');
    const nav = desktop.querySelector('.lang-switcher-menu');
    if (summary) {
      summary.setAttribute('aria-label', `${current.short} · ${langLabel} (${current.nativeName})`);
      summary.title = langLabel;
    }
    if (codeSpan) codeSpan.textContent = current.short;
    if (nav) nav.setAttribute('aria-label', langLabel);
  }
  const mobile = document.querySelector('#atlas-overflow .lang-switcher-inline');
  if (mobile) mobile.setAttribute('aria-label', langLabel);
  for (const link of document.querySelectorAll('[data-locale-link]')) {
    const code = link.dataset.localeLink;
    if (!code) continue;
    link.href = atlasNavigationUrl(routeHash, location.search, code);
    if (code === locale) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}

function translateStaticShell(locale) {
  if (!locale || locale === 'en') return;
  const setText = (selector, text) => {
    for (const el of document.querySelectorAll(selector)) el.textContent = label(text, locale);
  };
  const setAttr = (selector, attr, text) => {
    for (const el of document.querySelectorAll(selector)) el.setAttribute(attr, label(text, locale));
  };
  const setLeadingText = (selector, text) => {
    for (const el of document.querySelectorAll(selector)) {
      const node = [...el.childNodes].find(child => child.nodeType === 3 && child.textContent.trim());
      if (node) node.textContent = (node.textContent.startsWith(' ') ? ' ' : '') + label(text, locale);
    }
  };

  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.content = translateTemplate('site.description.home', desc.content);
  for (const link of document.querySelectorAll('.atlas-brand')) link.href = localizePath('/', locale);
  for (const link of document.querySelectorAll('#atlas-overflow > a[href^="/"]')) {
    link.href = localizePath(link.getAttribute('href'), locale);
  }
  for (const link of document.querySelectorAll('a[href="/tours/"]')) link.href = localizePath('/tours/', locale);
  for (const link of document.querySelectorAll('a[href="/store/"]')) link.href = localizePath('/store/', locale);
  for (const link of document.querySelectorAll('a[href="/library/"]')) link.href = localizePath('/library/', locale);
  for (const link of document.querySelectorAll('a[href="/videos/"]')) link.href = localizePath('/videos/', locale);
  for (const link of document.querySelectorAll('a[href="/merchandise/"]')) link.href = localizePath('/merchandise/', locale);
  for (const link of document.querySelectorAll('a[href="/community/"]')) link.href = localizePath('/community/', locale);
  for (const link of document.querySelectorAll('a[href="/terms/"]')) link.href = localizePath('/terms/', locale);
  for (const link of document.querySelectorAll('a[href="/privacy/"]')) link.href = localizePath('/privacy/', locale);
  for (const link of document.querySelectorAll('a[href="/privacy/#analytics"]')) link.href = localizePath('/privacy/', locale) + '#analytics';

  setAttr('#index', 'aria-label', 'Atlas directory');
  setAttr('.atlas-brand', 'aria-label', 'WoWCosmos home');
  setAttr('.about-open', 'aria-label', 'About WoWCosmos');
  setAttr('#index .collection-launch, .map-brand .collection-launch', 'aria-label', 'Collections');
  setAttr('#index .collection-launch, .map-brand .collection-launch', 'title', 'Collections');
  setAttr('.index-close', 'aria-label', 'Collapse directory');
  setText('.finder-launch span', 'Finder');
  setAttr('.tabs', 'aria-label', 'Directory');
  setText('[data-tab="places"]', 'Places');
  setText('[data-tab="resources"]', 'Resources');
  setText('#sidebar-layers-box .sidebar-layers-title', 'Map Layers');
  setText('#travel-section .sidebar-layers-title', 'Travel Routes');
  setLeadingText('.index-github', 'Fan-made atlas');
  setText('.index-footer a[href$="/tours/"]', 'Tours');
  setText('.index-footer a[href$="/store/"]', 'Store');
  setText('.index-footer a[href$="/terms/"]', 'T&Cs');
  setText('.index-footer a[href$="/privacy/"]', 'Privacy');

  setAttr('.map-shell', 'aria-label', 'Interactive atlas');
  setAttr('.map-brand [data-open-finder]', 'aria-label', 'Search the atlas');
  setAttr('.map-brand [data-open-finder]', 'title', 'Finder');
  setText('.map-search-label', 'Search');
  setAttr('.index-open', 'aria-label', 'Show sidebar');
  setAttr('.index-open', 'title', 'Show sidebar');
  setAttr('#region-soundtrack > button', 'aria-label', 'Soundtrack');
  setAttr('#region-soundtrack > button', 'title', 'Soundtrack');
  setText('#region-soundtrack .soundtrack-label', 'Soundtrack');
  setText('#soundtrack-title', 'World of Warcraft Main Theme');
  setText('[data-soundtrack-play]', 'Play');
  setLeadingText('#soundtrack-panel label', 'Loop');
  setAttr('#breadcrumbs', 'aria-label', 'Map location');
  setAttr('.worlds-view-picker', 'aria-label', 'Worlds view');
  setText('.worlds-view-picker [data-view="browse"]', 'Browse');
  setText('.worlds-view-picker [data-view="map"]', 'Map');
  setText('#atlas-more .atlas-more-label, #atlas-more-desktop span', 'More');
  setAttr('#atlas-more, #atlas-more-desktop', 'aria-label', 'More');
  setAttr('#atlas-overflow', 'aria-label', 'Atlas options');
  setText('#atlas-overflow [data-open-directory]', 'Directory');
  setText('#atlas-overflow [data-toggle-lore]', 'Lore');
  setText('#atlas-overflow [data-open-audio-tours]', 'Play an Atlas Tour');
  setText('#atlas-overflow a[href$="/tours/"]', 'Audio Tours');
  setText('#atlas-overflow a[href$="/models/"]', '3D Models');
  setText('#atlas-overflow a[href$="/addon/"]', 'WoW Addon');
  setText('#atlas-overflow a[href$="/library/"]', 'Library');
  setText('#atlas-overflow a[href$="/videos/"]', 'Videos');
  setText('#atlas-overflow a[href$="/archives/"]', archiveText('Azeroth Archives', locale));
  setText('#atlas-overflow a[href$="/gallery/"]', 'Gallery');
  setText('#atlas-overflow a[href$="/store/"]', 'Store');
  setText('.atlas-tour-shop span', 'Store');
  setAttr('.atlas-tour-shop', 'aria-label', 'Store');
  setText('#atlas-overflow a[href$="/community/"]', 'Community');
  setLeadingText('#atlas-overflow .collection-launch', 'Collections');
  setText('#atlas-overflow .about-open', 'About WoWCosmos');

  setAttr('.map-tools', 'aria-label', 'Map overlays');
  setText('#labels-toggle', 'Labels');
  setText('#levels-toggle', 'Zone Levels');
  setLeadingText('#faction-toggle', 'Factions');
  setLeadingText('#hubs-toggle', 'Places');
  setAttr('#instances-filter', 'aria-label', 'Dungeons and raids');
  setText('[data-instances-filter="all"]', 'All');
  setText('[data-instances-filter="raids"]', 'Raids');
  setText('[data-instances-filter="dungeons"]', 'Dungeons');
  setText('[data-instances-filter="off"]', 'Off');
  setAttr('#capitals-toggle', 'aria-label', 'Overlay surface capital maps');
  setText('#capitals-toggle', 'City maps');
  setLeadingText('#routes-toggle', 'Routes');
  setAttr('#retail-projection', 'aria-label', 'Retail globe layout');
  setText('#retail-projection option[value="cartographic"]', 'Cartographic');
  setText('#retail-projection option[value="lore"]', 'Lore');
  setAttr('.placement-tools', 'aria-label', 'Retail map placement');
  setAttr('#placement-toggle', 'aria-label', 'Edit globe placement');
  setAttr('#placement-toggle', 'title', 'Edit globe placement');
  setAttr('#placement-adjustments', 'aria-label', 'Globe placement');
  setText('.placement-continent', 'Land or island');
  setAttr('.placement-scale', 'aria-label', 'Continent scale');
  setAttr('#placement-scale-minus', 'aria-label', 'Decrease continent scale');
  setAttr('#placement-scale-value', 'aria-label', 'Continent scale');
  setAttr('#placement-scale-plus', 'aria-label', 'Increase continent scale');
  setText('#placement-copy', 'Copy coordinates');
  setText('#placement-reset', 'Reset positions');
  setLeadingText('#flights-toggle', 'Flights');

  setAttr('#worlds-scene', 'aria-label', 'Great Dark Beyond. Use arrow keys to orbit, plus or minus to zoom, and Home to reset.');
  setAttr('#globe-view', 'aria-label', '3D globe of Azeroth. Drag or use arrow keys to rotate.');
  const globeInset = document.querySelector('.globe-inset');
  if (globeInset) {
    const node = [...globeInset.childNodes].find(child => child.nodeType === 3);
    if (node) node.textContent = ` ${label('Zephras Isle', locale)} · ${label('Skywall', locale)}`;
  }
  setAttr('#recovered-fleet', 'aria-label', 'Recovered fleet');
  setAttr('.chart-links', 'aria-label', 'Related maps');
  setText('#map-credit', 'Map artwork © Blizzard Entertainment');
  setText('[data-open-location-lore]', 'Read more lore');
  setText('#map-tour-menu-title', 'Audio tours for this place');
  setAttr('.atlas-tours', 'aria-label', 'Audio Tours');
  setAttr('.atlas-tours', 'title', 'Guided Audio Tours');
  setText('.atlas-tours span', 'Audio Tours');
  setAttr('.atlas-videos', 'aria-label', 'Lore Videos');
  setAttr('.atlas-videos', 'title', 'Warcraft Lore Videos');
  setText('.atlas-videos span', 'Videos');
  setAttr('.atlas-library', 'aria-label', 'Library');
  setAttr('.atlas-library', 'title', 'Warcraft Lore Library');
  setText('.atlas-library span', 'Library');
  setText('#place-lore-toggle span', 'Lore');
  setAttr('.place-lore-close', 'aria-label', 'Close lore');
  setText('.place-lore-references h3', 'Learn more');
  setLeadingText('.atlas-share-toggle', 'Share');
  setAttr('#atlas-share-panel', 'aria-label', 'Sharing options');
  setText('[data-share="link"]', 'Copy link');
  setText('[data-share="post"]', 'Copy post');
  setAttr('.atlas-share-selection', 'aria-label', 'Text to copy');
  setAttr('[data-share="x"]', 'aria-label', 'Share on X');
  setAttr('[data-share="bluesky"]', 'aria-label', 'Share on Bluesky');
  setAttr('[data-share="reddit"]', 'aria-label', 'Share on Reddit');
  setText('[data-share="native"]', 'More ways to share');
  setAttr('.map-controls', 'aria-label', 'Map zoom');
  setAttr('#zoom-in', 'aria-label', 'Zoom in');
  setAttr('#zoom-out', 'aria-label', 'Zoom out');
  setAttr('#reset', 'aria-label', 'Reset view');
  setAttr('#legend', 'aria-label', 'Map legend');

  setAttr('#cinematic-controls', 'aria-label', 'Cinematic tour');
  setAttr('#cinematic-close', 'aria-label', 'Exit cinematic mode');
  setAttr('#cinematic-close', 'title', 'Exit cinematic mode (Esc)');
  setAttr('.tour-era-nav', 'aria-label', 'Expansion controls');
  setAttr('[data-tour="prev-era"]', 'aria-label', 'Previous era');
  setAttr('[data-tour="prev-era"]', 'title', 'Previous era ([)');
  setText('#cinematic-eras', 'Change era');
  setAttr('#cinematic-eras', 'aria-label', 'Change era');
  setAttr('[data-tour="next-era"]', 'aria-label', 'Next era');
  setAttr('[data-tour="next-era"]', 'title', 'Next era (])');
  setAttr('.tour-actions', 'aria-label', 'Cinematic playback');
  setAttr('[data-tour="previous"]', 'aria-label', 'Previous stop');
  setAttr('[data-tour="previous"]', 'title', 'Previous stop (←)');
  setText('[data-tour="pause"]', 'Pause');
  setAttr('[data-tour="pause"]', 'title', 'Pause / Play (Space)');
  setAttr('[data-tour="next"]', 'aria-label', 'Next stop');
  setAttr('[data-tour="next"]', 'title', 'Next stop (→)');
  setAttr('[data-tour="artwork"]', 'aria-label', 'Zone artwork');
  setAttr('[data-tour="artwork"]', 'title', 'Toggle zone artwork (A)');
  setAttr('[data-tour="music"]', 'aria-label', 'Main theme music');
  setAttr('[data-tour="music"]', 'title', 'Toggle main theme music (M)');
  setText('[data-tour="autoplay"]', 'All eras');
  setAttr('[data-tour="autoplay"]', 'title', 'Auto-play across all expansions');
  setText('[data-tour="explore"]', 'Explore this stop');
  setAttr('.era-timeline', 'aria-label', 'Expansion timeline');
  setAttr('#cinematic-open', 'aria-label', 'Start cinematic mode');
  setAttr('#cinematic-open', 'title', 'Start cinematic mode');
  setText('#cinematic-open span', 'Cinematic');
  setAttr('#audio-tours-open', 'aria-label', 'Open Audio Tours');
  setAttr('#audio-tours-open', 'title', 'Guided Audio Tours');
  setText('#audio-tours-open span', 'Audio Tours');
  setText('.audio-tours-kicker', 'Guided Atlas Narration');
  setText('#audio-tours-heading', 'Audio Tours');
  setText('.audio-tours-hub-link', 'Full catalog ↗');
  setAttr('.audio-tours-hub-link', 'title', 'Open full Audio Tours hub');
  setAttr('.audio-tours-picker [data-audio-tour="close"]', 'aria-label', 'Close Audio Tours');
  setAttr('.audio-tours-player [data-audio-tour="close"]', 'aria-label', 'Exit to Atlas');
  setAttr('.audio-tours-tabs', 'aria-label', 'Audio tour categories');
  setText('.audio-tour-back', '← Tours');
  setAttr('.audio-tour-stops', 'aria-label', 'Tour stops');
  setAttr('.audio-tour-scrubber', 'aria-label', 'Seek narration');
  setAttr('.audio-tour-controls', 'aria-label', 'Audio tour controls');
  setAttr('[data-audio-tour="replay"]', 'aria-label', 'Restart tour from beginning');
  setAttr('[data-audio-tour="prev"]', 'aria-label', 'Previous chapter');
  setAttr('[data-audio-tour="play"]', 'aria-label', 'Play');
  setAttr('[data-audio-tour="next"]', 'aria-label', 'Next chapter');
  setAttr('.audio-tour-speed', 'aria-label', 'Playback speed');
  setAttr('[data-audio-tour="toggle-music"]', 'aria-label', 'Toggle theme music');
  setAttr('[data-audio-tour="toggle-auto"]', 'aria-label', 'Toggle auto-advance chapters');
  setAttr('[data-audio-tour="toggle-auto-next"]', 'aria-label', 'Toggle auto-play next tour');
  setAttr('.audio-tour-volume', 'aria-label', 'Audio tour volume');
  setAttr('[data-audio-tour="toggle-mute"]', 'aria-label', 'Mute audio tour');
  setAttr('[data-audio-tour="toggle-details"]', 'aria-label', 'Show script & chapters');
  setAttr('[data-audio-tour="toggle-controls"]', 'aria-label', 'Show player controls');
  setAttr('.audio-tour-upnext', 'aria-label', 'Up next audio tours');
  setText('.audio-title-card-skip', 'Skip intro ›');
  setText('.audio-book-kicker', 'Companion Book');
  setText('.audio-book-cta', 'Read in Library ↗');
  setText('#tip-audio-back .audio-tour-tooltip-body', 'Back to Audio Tours');
  setLeadingText('#tip-audio-details .audio-tour-tooltip-body', 'Show script & chapters');
  setLeadingText('#tip-audio-controls .audio-tour-tooltip-body', 'Show player controls');
  setLeadingText('#tip-audio-close .audio-tour-tooltip-body', 'Exit to Atlas');
  setLeadingText('#tip-audio-replay .audio-tour-tooltip-body', 'Restart from beginning');
  setLeadingText('#tip-audio-prev .audio-tour-tooltip-body', 'Previous chapter');
  setLeadingText('#tip-audio-play .audio-tour-tooltip-body', 'Play / Pause');
  setLeadingText('#tip-audio-next .audio-tour-tooltip-body', 'Next chapter');
  setText('#tip-audio-speed .audio-tour-tooltip-body', 'Narration speed: 1× (click to cycle)');
  setLeadingText('#tip-audio-music .audio-tour-tooltip-body', 'Theme music: On');
  setText('#tip-audio-auto .audio-tour-tooltip-body', 'Auto-advance chapters: On');
  setText('#tip-audio-auto-next .audio-tour-tooltip-body', 'Auto-play next tour: Off');
  setText('#tip-audio-mute .audio-tour-tooltip-body', 'Mute audio');
  setAttr('#instance-floor-bar', 'aria-label', 'Instance floors');
  setText('#instance-stack-open span', '3D floor view');
  setText('#instance-encounters-open', 'Encounters');
  setAttr('#instance-floor-view', 'aria-label', '3D floor view');
  setText('#instance-hub-title', 'Instance Hub');
  setAttr('.instance-hub-close', 'aria-label', 'Close hub menu');
  setAttr('.instance-hub-list', 'aria-label', 'Instances in this hub');
  setAttr('#atlas-lore-index', 'aria-label', 'Atlas lore and directory');
  setAttr('.atlas-lore-index-close', 'aria-label', 'Close lore view');
  setText('.index-footer a[href$="/terms/"]', 'T&Cs');
  setAttr('.era-step--previous', 'aria-label', 'Scroll to earlier eras');
  setAttr('.era-step--next', 'aria-label', 'Scroll to later eras');

  setAttr('.about-close', 'aria-label', 'Close About WoWCosmos');
  setText('#about-title', 'About WoWCosmos');
  setText('.about-creator p', 'Made by');
  setText('.about-source h3', 'Open source');
  setText('.about-source > a', 'View on GitHub');
  const contribP = document.querySelector('.about-source p');
  if (contribP) {
    const first = [...contribP.childNodes].find(child => child.nodeType === 3);
    const link = contribP.querySelector('a');
    if (first) first.textContent = label('Found something missing, broken, or wrong?', locale) + ' ';
    if (link) link.textContent = label('Contributions are welcome.', locale);
  }
  setText('.about-attribution', 'WoWCosmos is an independent fan atlas. World of Warcraft and its artwork belong to Blizzard Entertainment.');
  setText('.analytics-settings', 'Analytics preferences');

  setText('#finder-title', 'Finder');
  setAttr('.finder-shell header button', 'aria-label', 'Close Finder');
  setAttr('.finder-search input', 'aria-label', 'Search the atlas');
  setAttr('.finder-search input', 'placeholder', 'Search the atlas');
  setAttr('.finder-filters', 'aria-label', 'Result category');
  setAttr('.finder-results', 'aria-label', 'Finder results');
  setText('.finder-more', 'Show more results');
  setText('.finder-record > button', '← Back to results');
  setAttr('.finder-record .lore-references', 'aria-label', 'Sources');

  setAttr('#location-lore header button', 'aria-label', 'Close lore');
}

ensureLanguageSwitchers();
translateStaticShell(activeLocale);
const langSwitcherEl = document.querySelector('[data-lang-switcher]');
if (langSwitcherEl) {
  document.addEventListener('pointerdown', event => {
    if (langSwitcherEl.open && !langSwitcherEl.contains(event.target)) langSwitcherEl.open = false;
  });
  langSwitcherEl.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !langSwitcherEl.open) return;
    event.preventDefault();
    event.stopPropagation();
    langSwitcherEl.open = false;
    langSwitcherEl.querySelector('summary')?.focus({ preventScroll: true });
  });
}

const globeElement = document.querySelector('#globe-view');
const worldsElement = document.querySelector('#worlds-scene');
const workspace = document.querySelector('.workspace');
const index = document.querySelector('#index');
const indexOpen = document.querySelector('.index-open');
const indexClose = document.querySelector('.index-close');
const atlasMore = document.querySelector('#atlas-more');
const atlasMoreDesktop = document.querySelector('#atlas-more-desktop');
const atlasOverflow = document.querySelector('#atlas-overflow');
const mobileDirectory = atlasOverflow.querySelector('[data-open-directory]');
const homeLinks = document.querySelectorAll('.atlas-brand');
const indexOverlay = matchMedia('(max-width: 780px)');
const timelineScroll = document.querySelector('.era-scroll');
const timeline = timelineScroll.querySelector('.era-track');
const earlierEras = document.querySelector('.era-step--previous');
const laterEras = document.querySelector('.era-step--next');
const mapShell = document.querySelector('.map-shell');
const mapControls = document.querySelector('.map-controls');
const mapStatus = document.querySelector('#map-status');
const directory = document.querySelector('#directory');
const directoryEntries = document.querySelector('#directory-entries');
const instanceSidebar = document.querySelector('#instance-sidebar');
const detail = document.querySelector('#detail');
const loreDock = document.querySelector('.place-lore-dock');
const lorePanel = loreDock.querySelector('#place-lore');
const loreToggle = loreDock.querySelector('#place-lore-toggle');
const mobileLore = atlasOverflow.querySelector('[data-toggle-lore]');
const loreClose = lorePanel.querySelector('.place-lore-close');
const loreFooter = lorePanel.querySelector('.place-lore-footer');
const loreGallery = createLoreGallery(lorePanel.querySelector('.place-lore-media'));
const loreReferences = lorePanel.querySelector('.place-lore-references');
const capitalsPreference = 'atlas-surface-capitals';
const zoneLevelsPreference = 'atlas-zone-levels';
const hubsToggle = document.querySelector('#hubs-toggle');
const levelsToggle = document.querySelector('#levels-toggle');
const capitalToggle = document.querySelector('#capitals-toggle');
const resourcesTabPane = document.querySelector('#resources-tab-pane');
const sidebarLayersBox = document.querySelector('#sidebar-layers-box');
const travelSection = document.querySelector('#travel-section');
const travelPanel = document.querySelector('#travel-panel');
const placementTools = document.querySelector('.placement-tools');
const placementToggle = document.querySelector('#placement-toggle');
const placementCopy = document.querySelector('#placement-copy');
const placementReset = document.querySelector('#placement-reset');
const projectionSelect = document.querySelector('#retail-projection');
const placementPanel = document.querySelector('#placement-adjustments');
const placementRegion = document.querySelector('#placement-region-select');
const placementScale = document.querySelector('#placement-scale-value');
const placementMinus = document.querySelector('#placement-scale-minus');
const placementPlus = document.querySelector('#placement-scale-plus');
let retailLayout = readRetailLayout();
let placementDraft = readRetailPlacement(retailLayout);
let placementDefaults = retailPlacementDefaults(retailLayout);
let retailCatalog = buildRetailCatalog();
for (const id of editableRetailPlaces) {
  const region = retailPlacementPlace(retailCatalog, id);
  placementRegion.append(new Option(label(region.surface?.name || region.name), id));
}
const storageFallback = new Map();
function readStorage(key) {
  // In private or quota-limited sessions a write can fail while reads succeed.
  if (storageFallback.has(key)) return storageFallback.get(key);
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    storageFallback.delete(key);
  } catch {
    storageFallback.set(key, String(value));
  }
}
const instancesFilterPreference = 'atlas-instances-filter';
const instancesFilterEl = document.querySelector('#instances-filter');
const instanceFloorBar = document.querySelector('#instance-floor-bar');
const instanceFloorList = instanceFloorBar?.querySelector('.instance-floor-list');
const instanceStackButton = document.querySelector('#instance-stack-open');
const instanceGuideButton = document.querySelector('#instance-guide-open');
const atlasLoreIndex = document.querySelector('#atlas-lore-index');
const instanceEncountersButton = document.querySelector('#instance-encounters-open');
const instanceFloorDialog = document.querySelector('#instance-floor-view');
const instanceHubPopover = document.querySelector('#instance-hub-popover');
const instanceHubTitle = instanceHubPopover?.querySelector('#instance-hub-title');
const instanceHubList = instanceHubPopover?.querySelector('.instance-hub-list');
const savedInstancesFilter = readStorage(instancesFilterPreference);
const state = { edition: 'forever', expansion: foreverExpansion, catalog: editions.forever, worlds: false, region: null, zone: null, city: null, route: null,
  factions: false, hubs: true, labels: (readStorage('atlas-map-labels') ?? 'on') === 'on', zoneLevels: readStorage(zoneLevelsPreference) === 'on',
  capitals: readStorage(capitalsPreference) === 'on', routes: false, flights: false, tab: 'places',
  instancesFilter: ['all', 'raids', 'dungeons', 'off'].includes(savedInstancesFilter) ? savedInstancesFilter : 'all',
  instanceFloor: 1,
  selectedInstanceBossId: null,
  worldBosses: true,
  launchEvent: null,
  tourBossFocus: null,
  gathering: loadSavedGatheringPrefs(defaultGatheringState()) };
let currentDetail;
let worldHandoff;
let pendingJourneyFlight = null;
let audioTourBasePathname = null;
let activeTourRoute = null;
let streetViewRequest = 0;
const updateSoundtrack = createRegionSoundtrack(document.querySelector('#region-soundtrack'));
const mobileAudioTours = atlasOverflow.querySelector('[data-open-audio-tours]');
const mobileUx = createMobileUx({
  workspace,
  mapShell,
  globeElement,
  worldsElement,
  timelineEl: document.querySelector('.era-timeline'),
  atlasOverflow,
  closeAtlasOverflow,
  onOpenResourcesTab: () => openResourcesTab(),
});
let achievementsStorage;
try { achievementsStorage = window.localStorage; } catch { /* Use session memory. */ }
const achievementsProgress = createAchievementsProgress({ storage: achievementsStorage });
let achievementsUI;
function notifyAchievements(unlocked) {
  if (!unlocked?.length) return;
  achievementsUI?.notifyUnlocked(unlocked);
  for (const item of unlocked) {
    window.wowcosmosTrack?.('achievement_unlocked', {
      achievement_id: item.id,
      category: item.category,
      points: item.points,
    });
  }
}

function syncAudioTourUrl(tourId, stopId) {
  if (!tourId) return;
  audioTourBasePathname ||= location.pathname;
  const nextSearch = tourSearch(location.search, tourId, stopId);
  const nextUrl = `${audioTourBasePathname}${nextSearch}${location.hash}`;
  if (nextUrl !== location.pathname + location.search + location.hash) {
    history.replaceState({ ...history.state, audioTour: { tourId, stopId } }, '', nextUrl);
  }
}

function clearAudioTourUrl() {
  const resolvedRoute = activeTourRoute || shareHash() || atlasRoute();
  const floor = resolvedRoute === currentMapRoute() ? instanceFloorFor(activeInstanceChart(state), state.instanceFloor)?.floor : null;
  const nextUrl = tourExitUrl(resolvedRoute, instanceFloorSearch(location.search, floor));
  if (nextUrl && nextUrl !== location.pathname + location.search + location.hash) {
    history.replaceState({ ...history.state, atlasRoute: resolvedRoute, audioTour: undefined }, '', nextUrl);
  }
  audioTourBasePathname = null;
  activeTourRoute = null;
}

let ui3DModulePromise = null;
let shared3DOverlay = null;
function load3DUI() {
  if (!ui3DModulePromise) {
    ui3DModulePromise = import('./boss-viewer-3d-ui.js');
  }
  return ui3DModulePromise;
}

async function openInspect3DOverlay(descriptor) {
  if (!descriptor) return;
  const overlayEl = document.querySelector('#boss-3d-overlay');
  if (!overlayEl) return;
  try {
    const ui = await load3DUI();
    if (!shared3DOverlay) {
      shared3DOverlay = ui.createBoss3DOverlayController(overlayEl);
    }
    if (!shared3DOverlay) return;
    if (descriptor.bossId != null) {
      const manifest = await ui.getBoss3DManifestMap?.();
      const entries = manifest?.entries || {};
      const instance = descriptor.instance || (descriptor.instanceId ? resolveInstanceForPlace(descriptor.instanceId) : null);
      const boss = descriptor.boss
        || instance?.bosses?.find(b => String(b.id) === String(descriptor.bossId))
        || { id: descriptor.bossId, name: descriptor.title || descriptor.name || 'Boss' };
      const resolvedEntry = descriptor.entry?.url
        ? descriptor.entry
        : await ui.getBoss3DEntry?.(boss.id, descriptor.modelIndex || 0);
      const all3DBosses = instance?.bosses?.length
        ? instance.bosses
            .filter(b => Boolean(entries[String(b.id)]))
            .map(b => (String(b.id) === String(boss.id) && resolvedEntry ? { boss: b, model3d: resolvedEntry } : { boss: b }))
        : [{ boss, ...(resolvedEntry ? { model3d: resolvedEntry } : {}) }];
      await shared3DOverlay.open({
        boss,
        all3DBosses,
        meta: {
          title: descriptor.subtitle || instance?.name || '',
          expansion: descriptor.expansion || instance?.expansion || state.expansion?.id,
          kind: instance?.kind || 'raid',
          kindLabel: instance?.kind === 'dungeon' ? 'Dungeon' : 'Raid',
        },
        initialBackdrop: 'transparent',
        triggerSplash: true,
        modelIndex: descriptor.modelIndex || 0,
      });
    } else if (descriptor.showcaseSlug || descriptor.entry) {
      const target = descriptor.entry || descriptor.showcaseSlug;
      if (typeof shared3DOverlay.openShowcase === 'function') {
        return await shared3DOverlay.openShowcase(target, {
          title: descriptor.title || descriptor.name || '',
          subtitle: descriptor.subtitle || '',
          kicker: descriptor.kicker || '3D Showcase',
          lighting: descriptor.lighting || 'gold',
          triggerSplash: true,
        });
      }
    }
    return false;
  } catch {
    /* Graceful fallback when WebGL or 3D showcase is unavailable. */
    return false;
  }
}

const audioTourStage = createAudioTourStage(document.querySelector('#audio-tour-stage'), {
  onInspect3D(modelInfo) {
    audioTours.pause();
    openInspect3DOverlay(modelInfo);
  },
});
const audioTours = createAudioTours({
  panel: document.querySelector('#audio-tours-panel'),
  openButtons: [document.querySelector('#audio-tours-open'), mobileAudioTours].filter(Boolean),
  beacon: document.querySelector('#audio-tour-beacon'),
  mapShell,
  stage: audioTourStage,
  onTourAnalytics: recordAudioTourEvent,
  resolvePlaceArt(stop, tour) {
    const route = stop?.route || '';
    const isClassic = route.startsWith('#classic/');
    const isForever = route.startsWith('#forever/');
    const expId = stop.expansion || tour?.expansion;
    const exp = isClassic ? expansionAt('classic') : isForever ? expansionAt('forever')
      : (expId && expansionById.get(expId)) || expansionAt('retail');
    const catalog = isClassic ? editions.classic : isForever ? editions.forever : catalogForExpansion(retailCatalog, exp);
    const place = catalog.zoneById.get(stop.placeId) || catalog.regionById.get(stop.placeId)
      || retailCatalog.zoneById.get(stop.placeId) || retailCatalog.regionById.get(stop.placeId);
    return placeMedia({ id: stop.placeId, place, catalog, expansion: exp })?.frames?.[0] || null;
  },
  navigateStop(stop, tour, meta = {}) {
    if (!meta.bossCue && typeof globe !== 'undefined') globe.stopTourOrbit();
    if (tour?.id) syncAudioTourUrl(tour.id, stop.id);
    const eraId = stop.expansion || tour?.expansion;
    let targetRoute = stop.route;
    if (eraId && eraId !== 'midnight' && targetRoute.startsWith('#retail/') && !targetRoute.startsWith('#retail/era/')) {
      const exp = expansionById.get(eraId);
      const region = targetRoute.slice('#retail/'.length).split('/')[0];
      if (exp && availableAtExpansion(exp, region)) {
        targetRoute = `#retail/era/${eraId}/${targetRoute.slice('#retail/'.length)}`;
      }
    }
    pendingJourneyFlight = null;
    let travelDuration = 0;
    const targetParts = (targetRoute || '').slice(1).split('/');
    const targetEdition = Object.hasOwn(editions, targetParts[0]) ? targetParts.shift() : 'forever';
    const targetExp = expansionAt(targetEdition, targetEdition === 'retail' && targetParts[0] === 'era' ? targetParts.splice(0, 2)[1] : undefined);
    const targetCatalog = targetEdition === 'retail' ? catalogForExpansion(retailCatalog, targetExp) : editions[targetEdition];
    const currentWorld = state.catalog.regionById.get(state.region)?.world || 'azeroth';
    if (meta.animateJourney && meta.prevStop && tour?.category === 'character-saga' && !state.worlds && currentWorld === 'azeroth') {
      const prevLoc = resolveStopWorldPoint(targetCatalog, tour.id, meta.prevStop);
      const nextLoc = resolveStopWorldPoint(targetCatalog, tour.id, stop);
      if (prevLoc?.world === 'azeroth' && nextLoc?.world === 'azeroth') {
        const isAdjacent = Number.isInteger(meta.prevIndex) && Number.isInteger(meta.stopIndex)
          && Math.abs(meta.stopIndex - meta.prevIndex) === 1;
        // When jumping forward multiple stops, fly along the canonical leg arriving at this stop
        // so the camera and red trail stay locked in the same direction.
        let flightFromStop = meta.prevStop;
        let flightFromPoint = prevLoc.point;
        if (!isAdjacent && Number.isInteger(meta.stopIndex) && meta.stopIndex > (meta.prevIndex ?? -1)) {
          for (let j = meta.stopIndex - 1; j >= 0; j--) {
            const candidate = tour.stops[j];
            const candLoc = resolveStopWorldPoint(targetCatalog, tour.id, candidate);
            if (candLoc?.world === 'azeroth') {
              flightFromStop = candidate;
              flightFromPoint = candLoc.point;
              if (state.audioTour) state.audioTour.fromStopIndex = j;
              break;
            }
          }
        }
        const points = buildLegPath(targetCatalog, tour.id, flightFromStop, stop, flightFromPoint, nextLoc.point);
        const dist = Math.hypot(nextLoc.point[0] - flightFromPoint[0], nextLoc.point[1] - flightFromPoint[1]);
        travelDuration = Math.round(Math.max(1700, Math.min(3400, 1400 + dist * 3.2)));
        pendingJourneyFlight = { points, duration: travelDuration };
      }
    }
    // If no on-globe flight will run (e.g. returning from Draenor/Outland/Shadowlands), snap journeyProgress to 1
    // so the destination pin and traveled path are immediately visible instead of stuck at 0.
    if (!pendingJourneyFlight && state.audioTour) {
      state.audioTour.journeyProgress = 1;
      state.audioTour.fromStopIndex = null;
    }
    const prevRoute = activeTourRoute;
    const isSameRouteBossCue = Boolean(meta.bossCue && prevRoute === targetRoute);
    if (!isSameRouteBossCue && typeof globe !== 'undefined') globe.stopTourOrbit();
    state.tourBossFocus = Array.isArray(stop.bossFocus) && stop.bossFocus.length ? stop.bossFocus : null;
    const desiredFloor = Number.isInteger(stop.floor) && stop.floor > 0 ? stop.floor : null;
    followPath(targetRoute, state.worlds, { tourNavigation: true, initialFloor: desiredFloor });
    if (desiredFloor) {
      const instChart = activeInstanceChart(state);
      const resolvedFloor = instChart ? instanceFloorFor(instChart, desiredFloor).floor : desiredFloor;
      if (state.instanceFloor !== resolvedFloor) {
        state.instanceFloor = resolvedFloor;
        renderInstanceFloorBar();
      }
      globe.refresh();
    } else {
      globe.refresh();
    }
    // If both stops share the same zone route (e.g. Forgotten Shore -> Frostmourne Cavern in Dragonblight),
    // followPath won't trigger a route change, so consume pendingJourneyFlight directly here.
    if (pendingJourneyFlight) {
      const flight = pendingJourneyFlight;
      pendingJourneyFlight = null;
      const region = state.catalog.regionById.get(state.region);
      const place = currentPlace();
      const { scale } = region ? focusFor(region, place) : { scale: 4.6 };
      const crispScale = cinematicScaleBand({
        kind: !region ? 'world' : place && place.id !== region.id ? (place.kind === 'capital' ? 'city' : 'zone') : 'region',
        region,
        place,
      }, scale, region ? displayMapRegion(region, place) : undefined).target;
      globe.travelJourney(flight.points, Math.max(crispScale, 4.6), flight.duration, beginAudioTourOrbit);
    } else if (activeTourRoute === prevRoute && !isSameRouteBossCue) {
      beginAudioTourOrbit();
    }
    return travelDuration;
  },
  onTourStateChange(tourState) {
    const wasImmersive = Boolean(state.audioTour?.tour);
    state.audioTour = tourState;
    const immersive = Boolean(tourState?.tour);
    if (immersive) {
      audioTourBasePathname ||= location.pathname;
      workspace.dataset.audioTourImmersive = 'true';
      closeAtlasOverflow();
      closeMapTourMenu();
      closeInstanceHub();
      if (!lorePanel.hidden) setPlaceLore(false);
      locationLoreDialog?.close?.();
      achievementsUI?.close?.();
      if (currentDetail || state.route) {
        currentDetail = undefined;
        state.route = undefined;
        renderDetail();
      }
      if (typeof launchEventController !== 'undefined' && launchEventController.isActive()) {
        launchEventController.close();
      }
      const activeStop = tourState?.tour?.stops?.[tourState.stopIndex];
      if (activeStop?.launchEventId) {
        const launchEv = LAUNCH_EVENT_BY_ID.get(activeStop.launchEventId);
        state.launchEvent = launchEv
          ? { event: launchEv, eventId: launchEv.id, progress: 0, tourDriven: true }
          : null;
      } else if (state.launchEvent?.tourDriven) {
        state.launchEvent = null;
      }
    } else {
      delete workspace.dataset.audioTourImmersive;
      delete document.documentElement.dataset.audioTourLaunching;
      state.tourBossFocus = null;
      if (state.launchEvent?.tourDriven) state.launchEvent = null;
      if (typeof globe !== 'undefined') {
        globe.stopTourOrbit();
        globe.refresh();
      }
      if (wasImmersive || audioTourBasePathname || activeTourRoute || new URLSearchParams(location.search).has('tour')) {
        clearAudioTourUrl();
        const canonical = document.querySelector('link[rel="canonical"]');
        if (canonical && !state.cinematic) canonical.href = new URL(atlasUrl(atlasRoute()), canonical.href).href;
        updateLanguageSwitchers(atlasRoute());
        if (!state.cinematic) recordAtlasView(atlasUrl(shareHash()), document.title);
        if (!indexOverlay.matches && index.hidden) setIndex(true, false);
        renderMapTourAction();
      } else {
        activeTourRoute = null;
      }
    }
    if (typeof celestialSightings !== 'undefined') {
      celestialSightings.setSuppressed(Boolean(state.cinematic || immersive));
    }
    renderInstancesFilter();
    renderInstanceFloorBar();
    if (typeof globe !== 'undefined') globe.refresh();
  },
  onStopProgress({ stop, progress }) {
    if (stop?.launchEventId) {
      const launchEv = LAUNCH_EVENT_BY_ID.get(stop.launchEventId);
      if (launchEv) {
        state.launchEvent = {
          event: launchEv,
          eventId: launchEv.id,
          progress: Math.max(0, Math.min(1, Number(progress) || 0)),
          tourDriven: true,
        };
        if (typeof globe !== 'undefined') globe.refresh();
      }
    } else if (state.launchEvent?.tourDriven) {
      state.launchEvent = null;
      if (typeof globe !== 'undefined') globe.refresh();
    }
  },
  onPlayingChange(playing) {
    updateSoundtrack.setDucked?.(playing);
    if (typeof globe !== 'undefined') {
      if (playing) {
        if (!globe.pauseTourOrbit(false)) beginAudioTourOrbit();
      } else {
        globe.pauseTourOrbit(true);
      }
    }
  },
  onStopHeard(tourId, stopId) {
    const unlocked = achievementsProgress.recordAudioStop(tourId, stopId);
    notifyAchievements(unlocked);
  },
  isStopHeard(tourId, stopId) {
    return achievementsProgress.hasHeardStop(tourId, stopId);
  },
});
mobileAudioTours?.addEventListener('click', () => {
  closeAtlasOverflow();
});
const shareElement = loreFooter.querySelector('.atlas-share');
const share = createAtlasShare(shareElement, shareHash, () => {
  if (state.audioTour?.tour || state.cinematic || state.launchEvent) return null;
  return instanceFloorFor(activeInstanceChart(state), state.instanceFloor)?.floor;
}, () => {
  if (state.audioTour?.tour || state.cinematic || state.launchEvent) return null;
  return state.selectedInstanceBossId;
});
const locationLoreElement = document.querySelector('#location-lore');
const locationLoreDialog = createLocationLoreDialog(locationLoreElement, {
  selectWorld,
  openSkyRecord: id => finder.openRecord(worldSkyRecord(id)),
});
const [mapLoreButton, drawerLoreButton] = document.querySelectorAll('[data-open-location-lore]');
const inspectorLoreButton = mapLoreButton.cloneNode(true);
function updateTravelLoreLabel(entry) {
  const action = atlasTravelAnswer(entry, activeLocale)
    ? atlasTravelLabels(activeLocale).action
    : label('Read more lore', activeLocale);
  mapLoreButton.textContent = action;
  drawerLoreButton.textContent = action;
}
function cosmicDestinationsForState() {
  const availableWorlds = worldsForExpansion(state.catalog, state.expansion);
  const loreDestinations = cosmicMapIds.filter(id => {
    const region = state.catalog.regionById.get(id)?.id || state.catalog.zoneById.get(id)?.region;
    return region && availableAtExpansion(state.expansion, region);
  });
  return { availableWorlds, loreDestinations };
}
function openLocationLore({ preserveScroll = false, tab = 'overview', skyEvent, cosmicTopic } = {}) {
  closeMapTourMenu();
  if (!lorePanel.hidden) setPlaceLore(false, false);
  const dest = socialDestination(shareHash());
  if (dest?.placeId === 'worlds') {
    const { availableWorlds, loreDestinations } = cosmicDestinationsForState();
    locationLoreDialog.setAvailableCosmicDestinations(new Set([...availableWorlds, ...loreDestinations]));
  }
  locationLoreDialog.update(dest);
  locationLoreDialog.open({ preserveScroll, tab, skyEvent, cosmicTopic });
  if (dest?.placeId) {
    const unlocked = achievementsProgress.recordLoreRead(dest.placeId);
    notifyAchievements(unlocked);
    renderDirectory();
  }
}
for (const button of [mapLoreButton, drawerLoreButton, inspectorLoreButton]) button.addEventListener('click', () => openLocationLore());

// ── Contextual Audio Tour Action Button & Anchored Popover Menu ──────────
const supportsCommandInvoker = typeof HTMLButtonElement !== 'undefined'
  && 'commandForElement' in HTMLButtonElement.prototype;
const supportsFocusGroup = typeof HTMLElement !== 'undefined'
  && 'focusGroup' in HTMLElement.prototype;
const supportsAnchorArea = typeof CSS !== 'undefined'
  && Boolean(CSS.supports?.('position-area: block-start'));

const mapTourOpen = document.querySelector('#map-tour-open');
const mapTourLabel = mapTourOpen?.querySelector('.map-tour-label');
const mapTourCount = mapTourOpen?.querySelector('.map-tour-count');
const mapTourCaret = mapTourOpen?.querySelector('.map-tour-caret');
const mapTourMenu = document.querySelector('#map-tour-menu');
const mapTourMenuTitle = mapTourMenu?.querySelector('#map-tour-menu-title');
const mapTourMenuCount = mapTourMenu?.querySelector('.map-tour-menu-count');
const mapTourMenuList = mapTourMenu?.querySelector('.map-tour-menu-list');

let activeMapTours = [];
let enterMapTourOnOpen = false;
let focusMapTourLast = false;
let pointerOpeningMapTour = false;

if (mapTourMenuList && !supportsFocusGroup) {
  mapTourMenuList.setAttribute('role', 'menu');
}

function isPopoverOpen(el) {
  if (!el) return false;
  try {
    if (el.matches?.(':popover-open')) return true;
  } catch { /* unsupported pseudo-class before polyfill */ }
  return Boolean(el.classList?.contains(':popover-open'));
}

function isMapTourMenuOpen() {
  return isPopoverOpen(mapTourMenu);
}

function positionMapTourMenu() {
  if (!mapTourOpen || !mapTourMenu || supportsAnchorArea) return;
  const rect = mapTourOpen.getBoundingClientRect();
  const menuWidth = mapTourMenu.offsetWidth || Math.min(350, window.innerWidth - 24);
  const left = Math.max(12, Math.min(rect.left, window.innerWidth - menuWidth - 12));
  const bottom = Math.max(12, window.innerHeight - rect.top + 8);
  mapTourMenu.style.left = `${Math.round(left)}px`;
  mapTourMenu.style.bottom = `${Math.round(bottom)}px`;
  mapTourMenu.style.top = 'auto';
  mapTourMenu.style.right = 'auto';
}

function closeMapTourMenu({ restoreFocus = false } = {}) {
  if (!mapTourMenu || !isMapTourMenuOpen()) return;
  if (typeof mapTourMenu.hidePopover === 'function') {
    try { mapTourMenu.hidePopover(); } catch { /* ignore */ }
  } else {
    mapTourMenu.classList.remove(':popover-open');
    mapTourOpen?.setAttribute('aria-expanded', 'false');
  }
  if (restoreFocus) mapTourOpen?.focus({ preventScroll: true });
}

function mapTourMenuItems() {
  if (!mapTourMenuList) return [];
  return [...mapTourMenuList.querySelectorAll('.map-tour-option')]
    .filter(item => !item.disabled && item.getAttribute('aria-disabled') !== 'true');
}

function isTourComplete(tour) {
  return Boolean(tour?.stops?.length) && tour.stops.every(stop => achievementsProgress.hasHeardStop(tour.id, stop.id));
}

function renderMapTourAction() {
  if (!mapTourOpen || !mapTourMenu) return;
  closeMapTourMenu();
  const tours = audioToursForView({
    worlds: state.worlds,
    region: state.region,
    zone: state.zone,
    city: state.city,
    expansionId: state.expansion?.id || null,
  });
  activeMapTours = tours;
  if (!tours.length) {
    mapTourOpen.hidden = true;
    delete mapTourOpen.dataset.tourMode;
    mapTourOpen.removeAttribute('commandfor');
    mapTourOpen.removeAttribute('command');
    mapTourOpen.removeAttribute('popovertarget');
    mapTourOpen.removeAttribute('aria-haspopup');
    mapTourOpen.removeAttribute('aria-expanded');
    mapTourOpen.removeAttribute('aria-controls');
    if (mapTourMenuList) mapTourMenuList.replaceChildren();
    return;
  }

  mapTourOpen.hidden = false;
  if (tours.length === 1) {
    const [tour] = tours;
    const tourTitle = textLabel(tour.title);
    const duration = textLabel(tour.durationLabel);
    const cta = textLabel('Take audio tour');
    mapTourOpen.dataset.tourMode = 'single';
    mapTourOpen.removeAttribute('commandfor');
    mapTourOpen.removeAttribute('command');
    mapTourOpen.removeAttribute('popovertarget');
    mapTourOpen.removeAttribute('aria-haspopup');
    mapTourOpen.removeAttribute('aria-expanded');
    mapTourOpen.removeAttribute('aria-controls');
    if (mapTourLabel) mapTourLabel.textContent = cta;
    if (mapTourCount) {
      mapTourCount.textContent = '';
      mapTourCount.hidden = true;
    }
    if (mapTourCaret) mapTourCaret.hidden = true;
    mapTourOpen.title = `${tourTitle} · ${duration}`;
    mapTourOpen.setAttribute('aria-label', `${cta}: ${tourTitle}`);
    if (mapTourMenuList) mapTourMenuList.replaceChildren();
    return;
  }

  const pickerLabel = textLabel('Audio tours');
  const menuHeading = textLabel('Audio tours for this place');
  mapTourOpen.dataset.tourMode = 'picker';
  mapTourOpen.setAttribute('aria-haspopup', 'menu');
  mapTourOpen.setAttribute('aria-expanded', 'false');
  mapTourOpen.setAttribute('aria-controls', 'map-tour-menu');
  if (supportsCommandInvoker) {
    mapTourOpen.setAttribute('commandfor', 'map-tour-menu');
    mapTourOpen.setAttribute('command', 'toggle-popover');
    mapTourOpen.removeAttribute('popovertarget');
  } else {
    mapTourOpen.setAttribute('popovertarget', 'map-tour-menu');
    mapTourOpen.removeAttribute('commandfor');
    mapTourOpen.removeAttribute('command');
  }
  if (mapTourLabel) mapTourLabel.textContent = pickerLabel;
  if (mapTourCount) {
    mapTourCount.textContent = String(tours.length);
    mapTourCount.hidden = false;
  }
  if (mapTourCaret) mapTourCaret.hidden = false;
  mapTourOpen.title = menuHeading;
  mapTourOpen.removeAttribute('aria-label');

  if (mapTourMenuTitle) mapTourMenuTitle.textContent = menuHeading;
  if (mapTourMenuCount) mapTourMenuCount.textContent = String(tours.length);
  if (mapTourMenuList) {
    const completeLabel = textLabel('✓ Complete');
    mapTourMenuList.innerHTML = tours.map(tour => {
      const catLabel = textLabel(audioTourCategoryLabel(tour.category));
      const title = textLabel(tour.title);
      const dur = textLabel(tour.durationLabel);
      const done = isTourComplete(tour);
      const roleAttr = supportsFocusGroup ? '' : ' role="menuitem"';
      return `<button type="button" class="map-tour-option"${roleAttr} data-map-tour-id="${escape(tour.id)}">
        <span class="map-tour-option-meta">
          <span class="map-tour-option-cat" data-category="${escape(tour.category)}">${escape(catLabel)}</span>
          <span class="map-tour-option-dur">${escape(dur)}${done ? `<span class="map-tour-option-done" title="${escape(completeLabel)}" aria-label="${escape(completeLabel)}">✓</span>` : ''}</span>
        </span>
        <span class="map-tour-option-main">
          <svg class="map-tour-option-play" viewBox="0 0 16 16" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M4.5 2.75 13 8l-8.5 5.25Z"/></svg>
          <span class="map-tour-option-title">${escape(title)}</span>
        </span>
      </button>`;
    }).join('');
  }
}

mapTourOpen?.addEventListener('pointerdown', () => {
  pointerOpeningMapTour = true;
});

mapTourOpen?.addEventListener('click', () => {
  const fromPointer = pointerOpeningMapTour;
  pointerOpeningMapTour = false;
  if (mapTourOpen.dataset.tourMode === 'single') {
    const tour = activeMapTours[0];
    if (tour) audioTours.startTour(tour.id, null, { fromBeginning: true });
    return;
  }
  if (mapTourOpen.dataset.tourMode === 'picker') {
    if (!fromPointer && !isMapTourMenuOpen()) enterMapTourOnOpen = true;
    if (typeof mapTourMenu?.showPopover !== 'function') {
      const nextOpen = !isMapTourMenuOpen();
      mapTourMenu?.classList.toggle(':popover-open', nextOpen);
      mapTourOpen.setAttribute('aria-expanded', String(nextOpen));
      if (nextOpen) {
        positionMapTourMenu();
        if (enterMapTourOnOpen) {
          enterMapTourOnOpen = false;
          const items = mapTourMenuItems();
          (focusMapTourLast ? items.at(-1) : items[0])?.focus({ preventScroll: true });
          focusMapTourLast = false;
        }
      }
    }
  }
});

mapTourOpen?.addEventListener('keydown', event => {
  if (mapTourOpen.dataset.tourMode !== 'picker') return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const goLast = event.key === 'ArrowUp';
    if (!isMapTourMenuOpen()) {
      enterMapTourOnOpen = true;
      focusMapTourLast = goLast;
      pointerOpeningMapTour = false;
      mapTourOpen.click();
    } else {
      const items = mapTourMenuItems();
      (goLast ? items.at(-1) : items[0])?.focus({ preventScroll: true });
    }
  } else if (event.key === 'Enter' || event.key === ' ') {
    pointerOpeningMapTour = false;
    if (!isMapTourMenuOpen()) {
      enterMapTourOnOpen = true;
      focusMapTourLast = false;
    }
  }
});

mapTourMenu?.addEventListener('toggle', event => {
  const isOpen = event.newState === 'open';
  mapTourOpen?.setAttribute('aria-expanded', String(isOpen));
  if (isOpen) {
    positionMapTourMenu();
    if (enterMapTourOnOpen) {
      enterMapTourOnOpen = false;
      const items = mapTourMenuItems();
      (focusMapTourLast ? items.at(-1) : items[0])?.focus({ preventScroll: true });
      focusMapTourLast = false;
    } else {
      mapTourOpen?.focus({ preventScroll: true });
    }
  } else {
    enterMapTourOnOpen = false;
    focusMapTourLast = false;
  }
});

mapTourMenuList?.addEventListener('click', event => {
  const option = event.target.closest('.map-tour-option[data-map-tour-id]');
  if (!option) return;
  const tourId = option.dataset.mapTourId;
  closeMapTourMenu();
  if (tourId) audioTours.startTour(tourId, null, { fromBeginning: true });
});

mapTourMenuList?.addEventListener('pointermove', event => {
  const option = event.target.closest('.map-tour-option');
  if (!option || document.activeElement === option) return;
  option.focus({ preventScroll: true });
});

mapTourMenuList?.addEventListener('keydown', event => {
  const items = mapTourMenuItems();
  if (!items.length) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    closeMapTourMenu({ restoreFocus: true });
    return;
  }
  if (event.key === 'Tab') {
    closeMapTourMenu();
    return;
  }
  if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    event.stopImmediatePropagation();
    (event.key === 'Home' ? items[0] : items.at(-1))?.focus({ preventScroll: true });
    return;
  }
  if (!supportsFocusGroup && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
    const current = items.indexOf(document.activeElement);
    const delta = event.key === 'ArrowUp' ? -1 : 1;
    const next = current < 0 ? (delta > 0 ? 0 : items.length - 1) : (current + delta + items.length) % items.length;
    event.preventDefault();
    event.stopImmediatePropagation();
    items[next].focus({ preventScroll: true });
  }
});

function dismissMapTourOutside(event) {
  if (!isMapTourMenuOpen()) return;
  if (mapTourMenu?.contains(event.target) || mapTourOpen?.contains(event.target)) return;
  closeMapTourMenu();
}
document.addEventListener('focusin', dismissMapTourOutside);
if (typeof mapTourMenu?.showPopover !== 'function') {
  document.addEventListener('pointerdown', dismissMapTourOutside);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isMapTourMenuOpen()) {
      event.preventDefault();
      closeMapTourMenu({ restoreFocus: true });
    }
  });
}

window.addEventListener('resize', () => {
  if (isMapTourMenuOpen()) positionMapTourMenu();
});

const celestialSightings = createCelestialSightings({
  fleet: document.querySelector('#recovered-fleet'),
  openHunt() {
    followPath(atlasPath('worlds', undefined, 'retail', expansionAt('retail')), true);
    worldsScene.showMap();
    worldsElement.focus({ preventScroll: true });
  },
  openAchievements() {
    achievementsUI?.open(undefined, 'starships-keeper');
  },
  navigateRoute(route) {
    followPath(route, state.worlds);
  },
});
registerCollectionInspect3D(modelInfo => {
  openInspect3DOverlay(modelInfo);
});
celestialSightings.setSuppressed(Boolean(state.cinematic || state.audioTour?.tour));
achievementsProgress.syncSightings(celestialSightings.found, { silent: true });
achievementsUI = createAchievementsUI({
  progress: achievementsProgress,
  navigateRoute(route) {
    followPath(route, state.worlds);
  },
  startAudioTour(tourId, stopId) {
    audioTours.startTour(tourId, stopId);
  },
  openCollectionBook() {
    celestialSightings.openBook();
  },
  getSoundEnabled: () => false,
});
let prevSightingsCount = celestialSightings.found.length;
celestialSightings.subscribe(() => {
  const found = celestialSightings.found;
  if (found.length > prevSightingsCount) {
    window.wowcosmosTrack?.('starship_found', {
      starship_id: found.at(-1),
      found_count: found.length,
    });
  }
  prevSightingsCount = found.length;
  const unlocked = achievementsProgress.syncSightings(found);
  notifyAchievements(unlocked);
  achievementsUI.refresh();
});
window.addEventListener('storage', event => {
  if (event.key === achievementsKey) {
    achievementsProgress.refresh();
    achievementsUI.refresh();
    renderDirectory();
    renderMapTourAction();
  }
});
let gatheringDataStamp = 0;
const gatheringPanelEl = document.querySelector('#gathering-panel');
const gatheringNodeCardEl = document.querySelector('#gathering-node-card');
let gatheringUI = null;
function openResourcesTab({ focusTravel = false } = {}) {
  const switchingAway = !focusTravel && state.tab === 'resources' && !index.hidden && indexOverlay.matches;
  if (switchingAway) {
    setIndex(false);
    return;
  }
  state.tab = 'resources';
  for (const button of document.querySelectorAll('[data-tab]')) {
    button.setAttribute('aria-pressed', String(button.dataset.tab === 'resources'));
  }
  if (index.hidden) setIndex(true);
  renderDirectory();
  if (focusTravel && travelSection) {
    travelSection.open = true;
    requestAnimationFrame(() => travelSection.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }));
  }
}
const globe = createGlobe(
  globeElement,
  state,
  activate,
  showArtFailure,
  ascend,
  moveRetailRegion,
  selectPlacementRegion,
  celestialSightings,
  {
    onSelect: (hit, clientX, clientY) => gatheringUI?.onMapSelectNode(hit, clientX, clientY),
    getSelectedKey: () => gatheringUI?.getSelectedNodeKey?.() || null,
    getDataStamp: () => gatheringDataStamp,
  },
);
gatheringUI = createGatheringController({
  state,
  toggleBtn: null,
  panelEl: gatheringPanelEl,
  nodeCardEl: gatheringNodeCardEl,
  onStateChange: () => {
    gatheringDataStamp++;
    globe.refresh();
    mobileUx.sync();
  },
  onNavigateZone: zoneId => {
    const z = state.catalog.zoneById.get(zoneId);
    const kind = z ? (z.kind === 'capital' ? 'city' : 'zone') : 'region';
    go(kind, zoneId);
  },
  onInspect3D: descriptor => openInspect3DOverlay(descriptor),
  onOpenSidebarTab: () => openResourcesTab(),
});
const worldsScene = createWorldsScene(worldsElement, selectWorld,
  (canvas, edition, yawOffset, light, time, pitchOffset) => globe.renderPreview(canvas,
    edition === 'retail' ? catalogForExpansion(retailCatalog, state.expansion) : editions[edition], yawOffset, light, 'azeroth', time, pitchOffset),
  (canvas, destination, yawOffset, light, time, pitchOffset) => globe.renderPreview(
    canvas, destination === emeraldDreamChart.id ? catalogForExpansion(retailCatalog, state.expansion) : editions.retail, yawOffset, light, destination, time, pitchOffset),
  inspectorLore => {
    const footerSlot = inspectorLore?.querySelector('.celestial-lore-footer') || inspectorLore || loreFooter;
    share.mount(footerSlot);
    const syncInspectorMeta = () => {
      if (state.audioTour?.tour) return;
      const route = atlasRoute();
      updateLanguageSwitchers(route);
      const canonical = document.querySelector('link[rel="canonical"]');
      if (canonical && !state.cinematic) canonical.href = new URL(atlasUrl(route), canonical.href).href;
    };
    if (inspectorLore) {
      const moreSlot = inspectorLore.querySelector('.celestial-lore-more');
      if (moreSlot) {
        moreSlot.replaceChildren(inspectorLoreButton);
        moreSlot.hidden = false;
      } else {
        shareElement.querySelector('.lore-reading-actions').append(inspectorLoreButton);
      }
      document.title = locationPageTitle(socialDestination(shareHash()));
      syncInspectorMeta();
    } else {
      const moreSlot = inspectorLoreButton.closest('.celestial-lore-more');
      if (moreSlot) moreSlot.hidden = true;
      inspectorLoreButton.remove();
      queueMicrotask(() => {
        if (state.worlds) document.title = locationPageTitle(socialDestination(activeTourRoute || atlasRoute()));
        syncInspectorMeta();
      });
    }
    locationLoreDialog.update(socialDestination(shareHash()));
  }, celestialSightings, {
    openCosmic: () => openLocationLore({ tab: 'cosmic' }),
    openObservatory: () => openLocationLore({ tab: 'observatory' }),
    openAzerothSky: skyEvent => {
      if (state.worlds || state.region || state.zone || state.city) followPath(pathFor('world'), true);
      openLocationLore({ tab: 'sky', skyEvent });
    },
  });
const finder = createFinder(document.querySelector('#atlas-finder'), {
  getExpansion: () => state.expansion.id,
  getSceneEntries: worldsScene.finderEntries,
  shortcutEnabled: () => !state.cinematic,
  onOpenDiscovery: () => gatheringUI?.ensureLoaded(false),
  searchDiscovery: query => searchWorldDiscovery(state, query, 30),
  onSelect(entry, opener) {
    if (entry.discovery) {
      gatheringUI?.applyFinderSelection(entry.discovery);
      return;
    }
    const path = entry.currentWorlds ? pathFor('worlds') :
      entry.currentAzeroth ? pathFor('world') :
      entry.distantWorld && state.edition === 'retail' ? pathFor('worlds') + '/world/' + entry.distantWorld : entry.path;
    followPath(path, Boolean(entry.select));
    if (entry.select) entry.select(opener?.getClientRects().length ? opener : worldsElement);
    if (entry.action) {
      activate(entry.action, entry.id);
      if (!detail.hidden) detail.querySelector('button')?.focus({ preventScroll: true });
    }
  },
});

const surfaceLabels = { key: 'atlas-map-labels', defaultValue: 'on', toggle: document.querySelector('#labels-toggle') };
const worldsLabels = { key: 'atlas-worlds-labels', defaultValue: 'off', toggle: worldsScene.labelToggle };
function renderLabels() {
  const { key, defaultValue, toggle } = state.worlds ? worldsLabels : surfaceLabels;
  const show = (readStorage(key) ?? defaultValue) === 'on';
  if (!state.worlds) state.labels = show;
  mapShell.dataset.labels = show ? 'on' : 'off';
  toggle?.setAttribute('aria-pressed', show);
}
for (const { key, toggle } of [surfaceLabels, worldsLabels]) toggle?.addEventListener('click', () => {
  const show = mapShell.dataset.labels === 'off';
  writeStorage(key, show ? 'on' : 'off');
  renderLabels();
  if (!state.worlds && state.zoneLevels) globe.refresh();
  mobileUx.sync();
});

function currentPlace() {
  return state.catalog.zoneById.get(state.city || state.zone) || state.catalog.regionById.get(state.region);
}

function currentMapRoute() {
  if (state.worlds) return pathFor('worlds');
  if (state.city) return pathFor('city', state.city);
  if (state.zone) return pathFor('zone', state.zone);
  if (state.region) return pathFor('region', state.region);
  return pathFor('world');
}

function shareHash() {
  if (state.launchEvent?.event && !state.launchEvent.tourDriven) {
    return eventAtlasPath(state.launchEvent.event);
  }
  const activeRoute = activeTourRoute || atlasRoute();
  if (state.worlds) {
    const worlds = pathFor('worlds');
    if (activeRoute.startsWith(worlds + '/moon/') || activeRoute.startsWith(worlds + '/world/')) {
      const inspector = socialDestination(activeRoute);
      if (inspector.hash) return inspector.hash;
    }
    return worlds;
  }
  if (state.city) return pathFor('city', state.city);
  if (state.zone) return pathFor('zone', state.zone);
  if (state.region) return pathFor('region', state.region);
  return activeRoute ? pathFor('world') : '';
}

function syncLaunchEventPageMeta() {
  const activeHash = shareHash();
  const entry = socialDestination(activeHash);
  updateTravelLoreLabel(entry);
  const localizedDesc = entry.loreSummary ? locationMetaDescription(entry, getLocale()) : '';
  if (localizedDesc) {
    const descEl = document.querySelector('#map-description');
    if (descEl) descEl.textContent = isMurlocMode() ? murlocize(localizedDesc) : localizedDesc;
  }
  document.title = locationPageTitle(
    stripLocalePrefix(location.pathname) === '/atlas/' && !state.audioTour?.tour ? socialDestination('') : entry,
  );
  const canonical = document.querySelector('link[rel="canonical"]');
  const route = atlasRoute();
  if (canonical && !state.cinematic && !state.audioTour?.tour) {
    canonical.href = new URL(atlasUrl(route), canonical.href).href;
  }
  if (!state.audioTour?.tour) updateLanguageSwitchers(route);
  locationLoreDialog.update(entry);
  share.refresh();
}

function pathFor(kind, id, edition = state.edition, expansion = expansionAt(edition, state.expansion.id)) {
  return atlasPath(kind, id, edition, expansion);
}

function replaceAtlasPath(path, search = location.search) {
  history.replaceState({ ...history.state, atlasRoute: path }, '', atlasNavigationUrl(path, search));
}

function readPath(afterDeparture = false, hash = atlasRoute(), cinematicCut = false, { tourNavigation = false, eventNavigation = false, initialFloor = null } = {}) {
  closeMonumentFocus({ restore: false, instant: true });
  const updateBrowserUrl = !tourNavigation && !eventNavigation;
  const parts = (hash || '#retail/worlds').slice(1).split('/');
  const edition = Object.hasOwn(editions, parts[0]) ? parts.shift() : 'forever';
  const expansion = expansionAt(edition, edition === 'retail' && parts[0] === 'era' ? parts.splice(0, 2)[1] : undefined);
  let [region, zone, capital] = parts;
  if (updateBrowserUrl && region === 'event' && zone) {
    const targetEvent = resolveTimelineEvent(zone);
    if (targetEvent) {
      const canonicalEventRoute = eventAtlasPath(targetEvent);
      const eventUrl = atlasNavigationUrl(canonicalEventRoute, location.search);
      if (eventUrl !== location.pathname + location.search + location.hash) {
        replaceAtlasPath(canonicalEventRoute);
      }
      const viewHash = eventViewPath(targetEvent, targetEvent.phases?.[0]?.cameraFocus);
      const ready = readPath(true, viewHash, cinematicCut, { eventNavigation: true });
      if (!launchEventController.isActive() || launchEventController.getState().eventId !== targetEvent.id) {
        launchEventController.open(targetEvent.id);
      }
      syncLaunchEventPageMeta();
      return ready;
    }
  }
  if (updateBrowserUrl && typeof launchEventController !== 'undefined' && launchEventController.isActive()) {
    launchEventController.close({ silent: true });
    state.launchEvent = null;
    syncTimelineLaunchEventNodes(null);
  }
  if (afterDeparture !== true) {
    if (worldHandoff?.hash === hash) return;
    if (worldHandoff) clearWorldHandoff();
    if (!tourNavigation && region === 'worlds' && mapShell.dataset.worlds === 'false' &&
      expansion === state.expansion && departForWorlds()) return;
  }
  if (state.expansion !== expansion) {
    state.tab = 'places';
    directory.scrollTop = 0;
  }
  if (edition === 'retail' && region === 'quelthalas' && Object.hasOwn(midnightLegacyPaths, zone)) {
    region = midnightLegacyPaths[zone];
    zone = capital = undefined;
    if (updateBrowserUrl) replaceAtlasPath(pathFor('region', region, edition, expansion));
  }
  if (edition === 'retail' && region === 'dragon-isles' && zone === 'the-emerald-dream') {
    region = earlierDreamChart.id;
    zone = capital = undefined;
    if (updateBrowserUrl) replaceAtlasPath(pathFor('region', region, edition, expansion));
  }
  if (edition === 'retail' && region === 'the-maelstrom' && zone === 'deepholm') {
    region = 'deepholm';
    zone = capital = undefined;
    if (updateBrowserUrl) replaceAtlasPath(pathFor('region', region, edition, expansion));
  }
  if (edition === 'retail' && region === 'khaz-algar' && ['karesh', 'tazavesh-the-veiled-market'].includes(zone)) {
    region = 'karesh';
    if (zone === region) zone = undefined;
    capital = undefined;
    if (updateBrowserUrl) replaceAtlasPath(zone ? pathFor('zone', zone, edition, expansion) : pathFor('region', region, edition, expansion));
  }
  if (editions[edition].regionById.has(region) && !availableAtExpansion(expansion, region)) {
    region = 'world';
    zone = capital = undefined;
    if (updateBrowserUrl) replaceAtlasPath(pathFor('world', undefined, edition, expansion));
  }
  if (updateBrowserUrl) {
    const browserRoute = atlasRoute();
    const destinationUrl = atlasNavigationUrl(browserRoute, location.search);
    if (destinationUrl !== location.pathname + location.search + location.hash) {
      replaceAtlasPath(browserRoute);
    }
  }
  const prevLocationKey = [state.edition, state.expansion?.id, state.region, state.zone, state.city].join('/');
  const previousRegion = state.region;
  state.edition = edition;
  state.expansion = expansion;
  if (state.edition !== 'retail' || expansion.regions || region === 'worlds') state.layoutEditing = false;
  state.catalog = edition === 'retail' ? catalogForExpansion(retailCatalog, expansion) : editions[edition];
  state.worlds = region === 'worlds';
  state.region = state.catalog.regionById.has(region) ? region : null;
  if (state.region === 'azmerloth' && previousRegion !== 'azmerloth' && !state.cinematic && !state.audioTour?.tour) {
    setMurlocMode(true);
  }
  const detail = state.catalog.zoneById.get(zone);
  const city = state.catalog.zoneById.get(capital);
  state.zone = zone !== region && detail?.region === state.region && detail.kind !== 'capital' ? zone : null;
  state.city = city?.kind === 'capital' && city.zone === state.zone ? capital :
    detail?.kind === 'capital' && detail.region === state.region ? zone : null;
  const nextLocationKey = [state.edition, state.expansion.id, state.region, state.zone, state.city].join('/');
  const locationChanged = prevLocationKey !== nextLocationKey;
  const requestedFloor = initialFloor ?? (updateBrowserUrl ? instanceFloorFromSearch(location.search) : null);
  const requestedBoss = updateBrowserUrl ? instanceBossFromSearch(location.search) : null;
  const { floor: mapFloor, bossId } = instanceSelectionFor(activeInstanceChart(state), requestedFloor, requestedBoss);
  const nextFloor = locationChanged || updateBrowserUrl || requestedFloor != null
    ? mapFloor ?? 1
    : state.instanceFloor;
  if (locationChanged || state.instanceFloor !== nextFloor) {
    state.selectedInstanceBossId = null;
    state.locatedBossId = null;
    if (instanceFloorDialog?.open) instanceFloorDialog.close();
  }
  state.instanceFloor = nextFloor;
  if (updateBrowserUrl) state.selectedInstanceBossId = bossId;
  if (locationChanged) {
    closeInstanceHub();
    if (atlasLoreIndex?.hasAttribute('data-instance-open')) closeAtlasLoreIndex(false);
    if (!lorePanel.hidden) setPlaceLore(false, false);
  }
  if (updateBrowserUrl) {
    const search = instanceBossSearch(instanceFloorSearch(location.search, mapFloor), bossId);
    if (search !== location.search) replaceAtlasPath(atlasRoute(), search);
  }
  state.route = null;
  currentDetail = null;
  const revealBoss = bossId && !state.cinematic && indexOverlay.matches;
  if (revealBoss) state.tab = 'places';
  setMapStatus();
  const ready = renderPage(true, cinematicCut);
  if (updateBrowserUrl && !state.cinematic) {
    restoreQuestLink();
    if (revealBoss) setIndex(true);
  }
  if (!hash && !state.cinematic) worldsScene.showMap();
  return ready;
}

function followPath(path, immediate = false, { tourNavigation = false, initialFloor = null, initialBossId = null, keepIndexOpen = false } = {}) {
  if (langSwitcherEl?.open) langSwitcherEl.open = false;
  if (tourNavigation) {
    if (activeTourRoute !== path) {
      activeTourRoute = path;
      directory.scrollTop = 0;
      if (immediate && worldHandoff) clearWorldHandoff();
      readPath(immediate, path, false, { tourNavigation: true, initialFloor });
    } else if (state.worlds) {
      refreshWorlds();
    }
    return;
  }
  if (state.audioTour?.tour) audioTours.stop();
  activeTourRoute = null;
  const focusWasInIndex = index.contains(document.activeElement);
  if (atlasRoute() !== path) {
    if (!lorePanel.hidden) setPlaceLore(false, false);
    ++streetViewRequest;
    const cleanSearch = streetViewSearch(tourSearch(clearQuestSearch(location.search)));
    const search = instanceBossSearch(instanceFloorSearch(cleanSearch, initialFloor), initialBossId);
    history.pushState({ atlasRoute: path }, '', atlasNavigationUrl(path, search));
    if (!keepIndexOpen) directory.scrollTop = 0;
    if (immediate && worldHandoff) clearWorldHandoff();
    readPath(immediate, path, false, { initialFloor });
  }
  if (indexOverlay.matches && !keepIndexOpen) setIndex(false, focusWasInIndex);
}

function go(kind, id, edition = state.edition) {
  followPath(pathFor(kind, id, edition));
}

function selectWorld(id, trigger) {
  if (id === 'azeroth') go('world');
  else if (id === 'emerald-dream') go('region', emeraldDreamEcho.id);
  else if (id === 'skywall') go('region', state.edition === 'forever' ? 'zephras-isle' : 'vortex-pinnacle');
  else if (state.catalog.regionById.has(id)) go('region', id);
  else if (state.catalog.zoneById.has(id)) go('zone', id);
  if (!state.worlds && trigger?.hasAttribute('data-browse-object')) {
    focusPlaceLore();
  }
}

function closeAtlasOverflow() {
  if (!isPopoverOpen(atlasOverflow)) return;
  atlasOverflow.hidePopover?.();
  (indexOverlay.matches ? atlasMore : atlasMoreDesktop).focus({ preventScroll: true });
}

function setIndex(open, moveFocus = false) {
  workspace.dataset.indexOpen = open;
  index.hidden = !open;
  index.classList.toggle('open', open);
  indexOpen.setAttribute('aria-expanded', open);
  mobileDirectory.setAttribute('aria-expanded', open);
  instanceEncountersButton?.setAttribute('aria-expanded', String(open));
  if (moveFocus) (open ? indexClose : indexOverlay.matches ? atlasMore : indexOpen).focus();
}

function timelinePath(expansion) {
  return pathFor('worlds', undefined, expansion.edition || 'retail', expansion);
}

function routeLink(route) {
  return `href="${atlasNavigationUrl(route)}" data-atlas-route="${route}"`;
}

function timelineNode(expansion) {
  return `<a class="era-node${expansion === foreverExpansion ? ' era-node--forever' : ''}" data-era="${expansion.id}" ${routeLink(timelinePath(expansion))}>
    <span class="era-node-art" aria-hidden="true"><img src="/src/era-logo-${expansion.id}.webp" alt="" width="120" height="50" loading="lazy" decoding="async" draggable="false"></span>
    <span class="era-node-name">${escape(label(expansion.name))}</span>
    <small class="era-node-year">${expansion.year}</small>
  </a>`;
}

function updateTimelineControls() {
  const { scrollLeft, scrollWidth, clientWidth } = timelineScroll;
  earlierEras.disabled = scrollLeft <= 1;
  laterEras.disabled = scrollLeft >= scrollWidth - clientWidth - 1;
}

function moveTimeline(direction) {
  timelineScroll.scrollBy({
    left: direction * timelineScroll.clientWidth * .75,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
}

function renderTimeline() {
  const previous = timeline.querySelector('[aria-current]');
  const current = timeline.querySelector(`[data-era="${state.expansion.id}"]`);
  if (previous !== current) {
    previous?.removeAttribute('aria-current');
    current.setAttribute('aria-current', 'true');
    const viewport = timelineScroll.getBoundingClientRect();
    const marker = current.getBoundingClientRect();
    if (marker.left < viewport.left) timelineScroll.scrollLeft += marker.left - viewport.left;
    if (marker.right > viewport.right) timelineScroll.scrollLeft += marker.right - viewport.right;
  }
  mobileUx.sync();
}

function item(kind, entry, subtitle, glyph) {
  const active = state[kind] === entry.id;
  const control = kind === 'route' ? 'button' : 'a';
  const attributes = kind === 'route' ? 'type="button"' : routeLink(pathFor(kind, entry.id));
  const visited = kind !== 'route' && achievementsProgress.hasVisited(entry.id);
  const read = kind !== 'route' && achievementsProgress.hasReadLore(entry.id);
  const marks = visited || read
    ? `<span class="index-item-marks">${visited ? `<span class="index-mark index-mark--visited" title="${escape(achLabel('Visited', activeLocale))}" aria-label="${escape(achLabel('Visited', activeLocale))}">✓</span>` : ''}${read ? `<span class="index-mark index-mark--lore" title="${escape(achLabel('Lore read', activeLocale))}" aria-label="${escape(achLabel('Lore read', activeLocale))}">◈</span>` : ''}</span>`
    : '';
  return `<${control} ${attributes} class="index-item" data-action="${kind}" data-id="${entry.id}" ${active ? 'aria-current="true"' : ''}>
    <span class="glyph" aria-hidden="true">${glyph}</span><span class="label"><strong>${escape(label(entry.name))}</strong>
    <small>${escape(label(subtitle))}</small></span>${marks}<span class="chevron" aria-hidden="true">›</span></${control}>`;
}

const retailRouteById = new Map(retailTransitRoutes.map(r => [r.id, r]));
const RETAIL_ROUTE_GROUPS = [
  { mode: 'boat', label: 'Ship', glyph: '⚓', color: routeKinds.boat.color },
  { mode: 'zeppelin', label: 'Zeppelin / airship', glyph: '❖', color: routeKinds.zeppelin.color },
  { mode: 'portal', label: 'Capital Portal', glyph: '◈', color: '#c48bff' },
];
const RETAIL_ROUTE_GROUP_BY_MODE = new Map(RETAIL_ROUTE_GROUPS.map(g => [g.mode, g]));

function activeRetailTransitRoutes() {
  const year = state.expansion?.year ?? 2026;
  return retailTransitRoutes.filter(r =>
    year >= (r.minYear || 0) &&
    availableAtExpansion(state.expansion, r.from.region) &&
    availableAtExpansion(state.expansion, r.to.region)
  );
}

function renderTravelPanel() {
  if (!travelPanel || !travelSection) return;
  const hasTravel = !state.worlds && (state.edition === 'forever' || state.edition === 'retail');
  travelSection.hidden = !hasTravel;
  if (!hasTravel) {
    travelPanel.innerHTML = '';
    return;
  }
  if (state.edition === 'retail') {
    const activeRoutes = activeRetailTransitRoutes();
    travelPanel.innerHTML = RETAIL_ROUTE_GROUPS.map(group => {
      const matching = activeRoutes.filter(r => r.mode === group.mode);
      return matching.length
        ? `<h2>${escape(uiFmt('routeHeading', l => `${l} routes`, label(group.label)))}</h2>${matching.map(route =>
            item('route', route, `${label(route.from.name)} ↔ ${label(route.to.name)}`, group.glyph)).join('')}`
        : '';
    }).join('') || `<p class="empty">${escape(label('No matching routes in this era.'))}</p>`;
    return;
  }
  travelPanel.innerHTML = Object.entries(routeKinds).map(([kind, info]) => {
    const matching = routes.filter(route => route.mode === kind);
    return matching.length ? `<h2>${escape(uiFmt('routeHeading', l => `${l} routes`, label(info.label)))}</h2>${matching.map(route =>
      item('route', route, `${label(stops[route.from].name)} ${route.directed ? '→' : '↔'} ${label(stops[route.to].name)}`, info.glyph)).join('')}` : '';
  }).join('');
}

function renderDirectory() {
  if (state.tab === 'travel') {
    state.tab = 'resources';
    for (const button of document.querySelectorAll('[data-tab]')) {
      button.setAttribute('aria-pressed', String(button.dataset.tab === 'resources'));
    }
    if (travelSection) travelSection.open = true;
  }
  if (resourcesTabPane || gatheringPanelEl) {
    const showResources = state.tab === 'resources';
    directory.hidden = showResources;
    if (resourcesTabPane) {
      resourcesTabPane.hidden = !showResources;
    } else if (gatheringPanelEl) {
      gatheringPanelEl.hidden = !showResources;
    }
    if (showResources) {
      if (sidebarLayersBox) sidebarLayersBox.hidden = state.worlds;
      renderTravelPanel();
      gatheringUI?.ensureLoaded(true);
      gatheringUI?.renderPanel();
      return;
    }
  }
  const { regionById } = state.catalog;
  if (state.region === emeraldDreamEcho.id) {
    directoryEntries.innerHTML = item('region', { ...emeraldDreamChart, name: 'Ancient Bough' }, 'Amirdrassil in the Dream', '◈');
    return;
  }
  const zones = state.catalog.zones.filter(zone => availableAtExpansion(state.expansion, zone.region));
  const regions = state.catalog.regions.filter(region => availableAtExpansion(state.expansion, region.id));
  const matches = zones.filter(zone => zone.kind !== 'capital' && zone.id !== zone.region &&
    zone.region === state.region && !zone.chartParent);
  const capitals = zones.filter(zone => zone.kind === 'capital' &&
    !state.worlds && (!state.region || zone.region === state.region));
  const introduced = state.expansion.regions;
  const orderHalls = regions.filter(region => region.orderHallClass &&
    (!state.region || !state.zone && !state.city && region.mapParent === state.region))
    .sort((a, b) => a.orderHallClass.localeCompare(b.orderHallClass));
  const seaIslands = regions.filter(region => region.seaIsland && !state.worlds && (!state.region || regionById.get(state.region)?.seaIsland));
  const otherRegions = regions.filter(region => !region.seaIsland);
  const regionalCharts = otherRegions.filter(region => !region.orderHallClass);
  const continents = regionalCharts.filter(region => !region.instanceKind && (state.region ? region.mapParent === state.region || region.surfaceParent === state.region :
      !introduced?.includes(region.id) && !region.mapParent && (state.worlds ? region.world !== 'azeroth' : !region.world || region.world === 'azeroth')));
  const linkedRegions = continents.filter(region => region.id !== state.region);
  const results = (heading, items, render) => items.length ? `<h2>${escape(textLabel(heading))}</h2>${items.map(render).join('')}` : '';
  const portals = !state.worlds ? portalLinksFor(state, state.city || state.zone || state.region) : [];
  const visiblePortals = [];
  const instanceEntries = [];
  const seenInstanceDir = new Set();
  for (const link of portals) {
    if (link.instanceHub) {
      for (const member of hubVisibleMembers(state, link.hubId, 'all', availableAtExpansion)) {
        if (seenInstanceDir.has(member.id)) continue;
        seenInstanceDir.add(member.id);
        const kind = state.catalog.regionById.has(member.id) ? 'region' : 'zone';
        instanceEntries.push({ kind, place: member });
      }
      continue;
    }
    const destination = portalDestination(state, link);
    if (!destination) continue;
    if (link.instanceKind || destination.instanceKind) {
      if (!seenInstanceDir.has(destination.id)) {
        seenInstanceDir.add(destination.id);
        instanceEntries.push({ kind: destination.kind, place: { ...destination, name: link.name } });
      }
      continue;
    }
    visiblePortals.push([link, destination]);
  }
  const portalIds = new Set([...visiblePortals.map(([, destination]) => destination.id), ...seenInstanceDir]);
  const featured = !state.region && (introduced || []).map(id => regionById.get(id)).filter(Boolean);
  const expeditions = seaIslands.filter(island => island.expedition);
  const otherIslands = seaIslands.filter(island => !island.expedition);
  const activePlace = state.catalog.zoneById.get(state.city || state.zone);
  const activeRegion = state.catalog.regionById.get(state.region);
  const parentMap = activeRegion && (activePlace ? activeRegion :
    regionById.get(activeRegion.surfaceParent || activeRegion.mapParent));
  const contextual = parentMap ? results('In this area', [parentMap], region => item('region', region, '', '↑')) : '';
  const regionList = results(state.worlds ? 'Worlds & realms' : 'Regions', linkedRegions,
    region => item('region', region, region.subtitle, '◇'));
  const zoneList = results('Zones', matches, zone => item('zone', zone,
    [label(regionById.get(zone.region)?.name), zone.levels && uiFmt('levels', v => `Levels ${v}`, zone.levels)].filter(Boolean).join(' · '), '◆'));
  const instanceList = results('Dungeons & Raids', instanceEntries, ({ kind, place }) =>
    item(kind, place, place.subtitle || (place.instanceKind === 'raid' ? 'Raid' : 'Dungeon'), place.instanceKind === 'raid' ? '◉' : '◎'));
  const portalList = results('Portals', visiblePortals, ([link, destination]) =>
    item(destination.kind, { ...destination, name: link.name }, destination.subtitle || destination.name, '◈')) + instanceList;
  const regionAch = state.region ? achievementsProgress.regionAchievement(state.region) : null;
  const exploreBar = regionAch ? `<button type="button" class="directory-explore-bar${regionAch.complete ? ' is-complete' : ''}" data-open-achievement="${escape(regionAch.id)}">
    <span class="directory-explore-head"><span>${escape(achLabel(regionAch.title, activeLocale))}</span><span>${regionAch.current} / ${regionAch.target}</span></span>
    <span class="ach-mini-bar"><span style="width:${Math.round((regionAch.current / (regionAch.target || 1)) * 100)}%"></span></span>
  </button>` : '';
  directoryEntries.innerHTML = exploreBar + contextual + (featured ? results(state.expansion.name, featured, region => item('region', region, region.subtitle, '◇')) : '') +
    (state.region ? portalList + zoneList + regionList : regionList + zoneList + portalList) +
    results('Legion Order Halls', orderHalls.filter(hall => !portalIds.has(hall.id)), region => item('region', region, region.subtitle, '◈')) +
    results('Island Expeditions', expeditions, region => item('region', region, region.subtitle, '◇')) +
    results('Islands', otherIslands, region => item('region', region, region.subtitle, '◇')) +
    results('Capitals', capitals, city => item('city', city, factions[city.faction]?.label || regionById.get(city.region).name, '★'));
  if (!directoryEntries.innerHTML && !currentInstanceStack()) directoryEntries.innerHTML = `<p class="empty">${escape(label('No matching places.'))}</p>`;
}

function renderContext() {
  const { catalog } = state;
  const zone = catalog.zoneById.get(state.zone);
  const city = catalog.zoneById.get(state.city);
  const region = displayMapRegion(catalog.regionById.get(state.region), city || zone);
  const skywall = region?.world === 'skywall';
  const surfaceParent = catalog.regionById.get(region?.surfaceParent);
  const parent = surfaceParent || catalog.regionById.get(region?.mapParent);
  const parentAnchor = catalog.zoneById.get(region?.mapParentZone);
  const chartParent = catalog.zoneById.get(zone?.chartParent);
  const parentZone = chartParent || catalog.zoneById.get(zone?.parentZone);
  const offworld = region?.world && region.world !== 'azeroth' && !surfaceParent;
  const name = label(state.worlds ? 'Great Dark Beyond' : city?.name || zone?.name || region?.name || 'Azeroth');
  const trail = [['Worlds', pathFor('worlds')],
    !state.worlds && !offworld && ['Azeroth', pathFor('world')],
    skywall && ['Skywall'],
    parent && [parent.name, pathFor('region', parent.id)],
    parentAnchor && [parentAnchor.name, pathFor('zone', parentAnchor.id)],
    region && [region.name, pathFor('region', region.id)],
    parentZone && [parentZone.name, pathFor('zone', parentZone.id)],
    zone && zone.id !== region?.id && [zone.name, pathFor('zone', zone.id)],
    city && [city.name, pathFor('city', city.id)]].filter(Boolean);
  const instance = activeInstanceChart(state, { includeOverview: true });
  const hubEntrance = instance && instanceHubById.get(instance.instanceHubId)?.parentZone;
  const instanceEntrance = instance && (catalog.zoneById.get(hubEntrance) || parentAnchor || parentZone || parent);
  const mapTrail = instance
    ? [
      ['Atlas', null, localizePath('/atlas/', activeLocale)],
      instanceEntrance && [instanceEntrance.name, pathFor(catalog.regionById.has(instanceEntrance.id) ? 'region' : 'zone', instanceEntrance.id)],
      [name],
    ].filter(Boolean)
    : trail;
  document.querySelector('#breadcrumbs').innerHTML = mapTrail.map(([itemLabel, route, href], index) =>
    index === mapTrail.length - 1 ? `<span aria-current="page">${escape(label(itemLabel))}</span>` :
      `${route ? `<a ${routeLink(route)}>${escape(label(itemLabel))}</a>` :
        href ? `<a href="${escape(href)}">${escape(label(itemLabel))}</a>` :
          `<span>${escape(label(itemLabel))}</span>`}<span aria-hidden="true">›</span>`
  ).join('');
  const chartContext = region?.encounterEra || ((region?.id === cavernsOfTimeHub.id ||
    region?.id === 'helheim' || region?.orderHallClass) && region.subtitle);
  document.querySelector('#map-kicker').textContent = state.worlds ? '' :
    skywall ? label('Skywall · Elemental Plane of Air') :
    city ? factions[city.faction]?.label ? uiFmt('factionCap', f => `${f} capital`, label(factions[city.faction].label)) : label('Capital') :
      zone ? label(region?.name) : label(chartContext) || (region?.element ? label(region.subtitle) :
        region?.world === 'emerald-dream' ? label('Realm of Life') : (region?.netherWorld || ['mardum', 'niskara'].includes(region?.id)) ? label('Twisting Nether') :
        region ? region.instanceKind ? label(region.subtitle || (region.instanceKind === 'raid' ? 'Raid' : 'Dungeon')) : offworld ? label('Great Dark Beyond') : region.mapParent ? label('Beneath Azeroth') : label('Azeroth') : label(catalog.summary));
  document.querySelector('#map-title').textContent = name;
  let subtitle = textLabel('Drag to rotate. Select a region to explore.');
  if (region) subtitle = state.catalog.targets.get(region.id).length ? textLabel('Select a zone on the map to zoom in.') : textLabel('Drag to rotate. Scroll to zoom.');
  if (region?.id === 'mardum') subtitle = label('The Shattered Abyss');
  if (region?.description) subtitle = textLabel(region.description);
  if (zone) subtitle = [factions[zone.faction]?.label && label(factions[zone.faction].label), zone.levels ? uiFmt('levels', v => `Levels ${v}`, zone.levels) : ''].filter(Boolean).join(' · ');
  if (city) subtitle = textLabel(city.summary) || textLabel('Select the continent in the breadcrumb to zoom back out.');
  if (skywall) subtitle = textLabel('Skyborne starting zone · Levels 1–12');
  if (state.worlds) subtitle = matchMedia('(pointer: coarse)').matches
    ? textLabel('Drag to orbit · Pinch to zoom')
    : textLabel('Drag to orbit · Shift-drag to pan · Scroll to zoom');
  const entry = socialDestination(shareHash());
  updateTravelLoreLabel(entry);
  const localizedDesc = entry.loreSummary ? locationMetaDescription(entry, activeLocale) : '';
  document.querySelector('#map-description').textContent = localizedDesc
    ? (isMurlocMode() ? murlocize(localizedDesc) : localizedDesc)
    : subtitle;
  const coverage = document.querySelector('#era-coverage');
  const historical = state.expansion.regions;
  coverage.hidden = !historical;
  coverage.textContent = historical ? `${label(state.expansion.name)} · ${label('Retail map artwork')}` : '';
  const chartLinks = document.querySelector('.chart-links');
  const relatedCharts = (chartParent || zone)?.chartLinks || [];
  const dreamChart = !zone && (region?.id === emeraldDreamChart.id ? earlierDreamChart :
    region?.id === earlierDreamChart.id ? emeraldDreamChart : null);
  chartLinks.innerHTML = dreamChart ? `<a ${routeLink(pathFor('region', dreamChart.id))}>${escape(label(dreamChart.name))}</a>` : relatedCharts.map(id => {
    const chart = catalog.zoneById.get(id);
    const chartLabel = escape(label(chart.chartLabel || chart.name));
    return id === state.zone ? `<span aria-current="page">${chartLabel}</span>` :
      `<a ${routeLink(pathFor('zone', id))} data-action="zone" data-id="${id}">${chartLabel}</a>`;
  }).join('');
  const relatedPortals = portalLinksFor(state, city?.id || zone?.id || region?.id);
  for (const link of relatedPortals) {
    const destination = portalDestination(state, link);
    const timewayLink = region?.id === cavernsOfTimeHub.id || destination?.id === cavernsOfTimeHub.id;
    if (!destination || link.directoryOnly || (link.anchor && !timewayLink && !link.showInTitle)) continue;
    const anchor = document.createElement('a');
    anchor.href = atlasNavigationUrl(pathFor(destination.kind, destination.id));
    anchor.dataset.action = destination.kind;
    anchor.dataset.id = destination.id;
    anchor.textContent = label(link.name);
    chartLinks.append(anchor);
  }
  chartLinks.hidden = !chartLinks.childElementCount;
  renderMapTourAction();
  renderTimeline();
  const currentImage = (currentPlace() || state.catalog).image;
  document.querySelector('#map-credit').hidden = state.worlds || !currentImage;
  const crust = ['outland', 'mardum', 'niskara'].includes(region?.id);
  const instructions = label(crust ? 'Drag to rotate the crust or pan when zoomed in.' :
    region?.projection === 'plane' && zone?.id !== 'isle-of-dorn' ? 'Drag to pan.' : 'Drag to rotate.');
  globeElement.setAttribute('aria-label', uiFmt('mapAria', (n, ins) => `Map of ${n}. ${ins} Use plus or minus to zoom.`, name, instructions));
  document.title = locationPageTitle(stripLocalePrefix(location.pathname) === '/atlas/' && !state.audioTour?.tour ? socialDestination('') : entry);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical && !state.cinematic && !state.audioTour?.tour) canonical.href = new URL(atlasUrl(atlasRoute()), canonical.href).href;
  if (!state.audioTour?.tour) updateLanguageSwitchers(atlasRoute());
}

function renderLegend() {
  const retailRoutesOn = state.edition === 'retail' && state.routes && !state.worlds && !state.city;
  const available = !state.worlds && (state.edition !== 'retail' || retailRoutesOn);
  document.querySelector('#legend').hidden = !available || !(state.routes || state.factions || state.flights);
  const items = [];
  if (state.edition === 'retail') {
    if (retailRoutesOn) {
      items.push(
        ['⋯', label('Ship'), routeKinds.boat.color],
        ['⋯', label('Zeppelin / airship'), routeKinds.zeppelin.color],
        ['◈', label('Portal'), '#c48bff'],
      );
    }
  } else {
    if (state.factions) Object.values(factions).forEach(faction => items.push(['■', label(faction.label), faction.color]));
    if (state.routes && !state.city) items.push(['⋯', label('Ship'), routeKinds.boat.color],
      ['⋯', label('Zeppelin / airship'), routeKinds.zeppelin.color], ['┈', label('Tram'), routeKinds.tram.color]);
    if (state.flights) items.push(['⋯', label('Flight paths'), routeKinds.zeppelin.color]);
  }
  document.querySelector('#legend').innerHTML = items.map(([symbol, itemLabel, color]) =>
    `<span><i ${color ? `style="--legend-color:${color}"` : ''}>${symbol}</i>${escape(itemLabel)}</span>`).join('');
}

function external(url, label) {
  return url ? `<a href="${escape(url)}" target="_blank" rel="noopener">${escape(label)} ↗</a>` : '';
}

let lastLorePlace;

function focusPlaceLore() {
  const target = indexOverlay.matches ? (lorePanel.hidden ? atlasMore : loreClose) : loreToggle;
  target.focus({ preventScroll: true });
}

function setPlaceLore(open, moveFocus = true) {
  const wasHidden = lorePanel.hidden;
  lorePanel.hidden = !open;
  loreToggle.setAttribute('aria-expanded', open);
  mobileLore.setAttribute('aria-expanded', open);
  if (open) {
    closeMapTourMenu();
    if (wasHidden) {
      window.wowcosmosTrack?.('lore_drawer_open', {
        place_id: currentPlace()?.id || (state.worlds ? 'worlds' : 'azeroth'),
      });
    }
    renderPlaceLore();
  } else {
    share.close();
    loreGallery.close();
    resetZoneMusic(lorePanel.querySelector('.lore-music'));
    resetVideoFacades(loreFooter.querySelector('.lore-videos'));
  }
  if (moveFocus) focusPlaceLore();
}

function renderPlaceLore() {
  if (lorePanel.hidden || state.cinematic) return;
  const { catalog, expansion } = state;
  const place = currentPlace();
  const id = place?.id || (state.worlds ? 'worlds' : 'azeroth');
  const region = catalog.regionById.get(place?.region);
  const { lead, note, source, references = [], nearby } = placeLore(id, place);
  const available = item => item && item.id !== id && availableAtExpansion(expansion, item.region || item.id);
  function link(next) {
    const kind = next.id === 'azeroth' ? 'world' : !next.region ? 'region' : next.kind === 'capital' ? 'city' : 'zone';
    return `<a ${routeLink(pathFor(kind, next.id))} data-action="${kind}" data-id="${escape(next.id)}">${escape(label(next.name))}<span aria-hidden="true">›</span></a>`;
  }
  const explore = (heading, places, aria = heading) => places.length
    ? `<section><h3>${escape(heading)}</h3><nav aria-label="${escape(aria)}">${places.map(link).join('')}</nav></section>` : '';
  let exploration;
  if (state.worlds) {
    const { worlds, featured } = worldsExploreNext(catalog, expansion);
    exploration = explore(textLabel('Explore next'), worlds, textLabel('Worlds and realms')) +
      explore(uiFmt('featuredIn', name => `Featured in ${name}`, label(expansion.name)), featured);
  } else {
    const related = nearby.map(id => catalog.regionById.get(id) || catalog.zoneById.get(id)).filter(available);
    const portals = portalLinksFor(state, id).map(portal => portalDestination(state, portal)).filter(available);
    const closeBy = place && catalog.targets.get(place.id)?.slice(0, 5).map(({ zone }) => zone) || [];
    const maps = [...new Map([...related, ...portals, ...closeBy.filter(available), ...(!related.length && available(region) ? [region] : [])]
      .map(next => [next.id, next])).values()].slice(0, 8);
    exploration = explore(textLabel('Explore next'), maps, textLabel('Related places'));
  }
  const landmarks = (place?.landmarks || place?.hubs || []).slice(0, 8);
  lorePanel.querySelector('.place-lore-context').textContent = label(region?.name || place?.subtitle || expansion.name);
  lorePanel.querySelector('#place-lore-title').textContent = label(place?.name || (state.worlds ? 'Great Dark Beyond' : 'Azeroth'));
  const loreGatheringHtml = place?.id && !state.worlds ? (gatheringUI?.buildLoreResourcesHtml(place.id) || '') : '';
  lorePanel.querySelector('.place-lore-content').innerHTML = `
    ${lead ? `<p class="place-lore-lead">${escape(textLabel(lead))}</p>` : ''}
    ${note ? `<p>${escape(textLabel(note))}</p>` : ''}
    ${loreGatheringHtml}
    ${landmarks.length ? `<section><h3>${escape(textLabel('On this map'))}</h3><ul>${landmarks.map(item =>
      `<li><strong>${escape(label(item.name))}</strong>${item.description ? `<p>${escape(textLabel(item.description))}</p>` : ''}</li>`).join('')}</ul></section>` : ''}
    ${exploration}`;
  const media = placeMedia({ id, place, catalog, expansion, source, loreSources: references });
  const localizedMedia = activeLocale === 'en' ? media : {
    ...media,
    frames: media.frames.map(frame => ({ ...frame, name: label(frame.name), credit: label(frame.credit) })),
  };
  loreGallery.render(localizedMedia);
  loreReferences.hidden = !media.references.length;
  const refContainer = loreReferences.querySelector('.lore-references');
  renderLoreReferences(refContainer, media.references);
  if (activeLocale !== 'en') {
    const links = [...refContainer.querySelectorAll('a')];
    links.forEach((anchor, i) => {
      const href = anchor.getAttribute('href') || '';
      if (href.startsWith('/library/')) anchor.setAttribute('href', localizePath(href, activeLocale));
      const textNode = [...anchor.childNodes].find(node => node.nodeType === 3);
      if (textNode && media.references[i]) textNode.textContent = label(media.references[i].label);
    });
  }
  renderPlaceMusic(lorePanel.querySelector('.lore-music'), id, state.edition, expansion?.id);
  renderAtlasArchiveShelf(loreFooter.querySelector('[data-atlas-archives]'), id, { edition: state.edition, expansion: expansion?.id, locale: activeLocale });
  renderPlaceVideos(loreFooter.querySelector('.lore-videos'), id, { edition: state.edition, expansion: expansion?.id });
  renderPlaceBookLinks(loreFooter.querySelector('.lore-books'), id, media.references, activeLocale);
  const loreLocation = state.worlds ? `worlds/${expansion.id}` : id;
  if (lastLorePlace !== loreLocation) lorePanel.scrollTop = 0;
  lastLorePlace = loreLocation;
  const unlockedLore = achievementsProgress.recordLoreRead(id);
  notifyAchievements(unlockedLore);
}

loreToggle.addEventListener('click', () => setPlaceLore(lorePanel.hidden));
mobileLore.addEventListener('click', () => {
  closeAtlasOverflow();
  setPlaceLore(lorePanel.hidden);
});
loreClose.addEventListener('click', () => setPlaceLore(false));
lorePanel.addEventListener('click', event => {
  const gatherNodeBtn = event.target.closest('[data-lore-gather-node]');
  if (gatherNodeBtn) {
    state.gathering.enabled = true;
    state.gathering.nodeId = Number(gatherNodeBtn.dataset.loreGatherNode);
    gatheringUI?.ensureLoaded(true).then(() => {
      gatheringDataStamp++;
      gatheringUI?.renderToggle();
      gatheringUI?.renderPanel();
      globe.refresh();
      mobileUx.sync();
    });
    return;
  }
  if (event.target.closest('[data-lore-gather-all]')) {
    state.gathering.enabled = true;
    state.gathering.nodeId = null;
    state.gathering.categories.herb = true;
    state.gathering.categories.mine = true;
    state.gathering.categories.fish = true;
    gatheringUI?.ensureLoaded(true).then(() => {
      gatheringDataStamp++;
      gatheringUI?.renderToggle();
      gatheringUI?.renderPanel();
      globe.refresh();
      mobileUx.sync();
    });
    return;
  }
  const musicToggle = event.target.closest('.lore-music-toggle');
  if (musicToggle) {
    toggleZoneMusic(musicToggle);
    return;
  }
  const playButton = event.target.closest('.yt-play-button');
  if (playButton) {
    activateVideoFacade(playButton);
    return;
  }
  clickAction(event);
  if (!lorePanel.hidden && event.defaultPrevented) focusPlaceLore();
});
loreDock.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || lorePanel.hidden) return;
  event.stopPropagation();
  setPlaceLore(false);
});
document.addEventListener('pointerdown', event => {
  if (lorePanel.hidden) return;
  if (loreDock.contains(event.target) || event.target.closest?.('[data-toggle-lore]')) return;
  setPlaceLore(false, false);
});

function renderDetail() {
  const retailRoute = state.route ? retailRouteById.get(state.route) : null;
  const info = state.route ? (routeById.get(state.route) || retailRoute) : currentDetail;
  detail.hidden = !info;
  if (detail.hidden) {
    detail.innerHTML = '';
    return;
  }
  const close = `<button type="button" aria-label="${escape(label('Close details'))}" data-action="close">×</button>`;
  if (state.route && retailRoute) {
    const resolveDest = ep => {
      const z = state.catalog.zoneById.get(ep.zone) || (ep.classicZone && state.catalog.zoneById.get(ep.classicZone));
      if (z) return `<a ${routeLink(pathFor(z.kind === 'capital' ? 'city' : 'zone', z.id))}>${escape(label(ep.name))}</a>`;
      return `<a ${routeLink(pathFor('region', ep.region))}>${escape(label(ep.name))}</a>`;
    };
    const grp = RETAIL_ROUTE_GROUP_BY_MODE.get(retailRoute.mode);
    const facLabel = factions[retailRoute.faction]?.label || 'Neutral';
    detail.innerHTML = `${close}<h3>${escape(label(retailRoute.name))}</h3><p>${escape(uiFmt('routeMeta', (m, f) => `${m} · ${f} route`, label(grp?.label || retailRoute.mode), label(facLabel)))}</p>
      <div class="endpoints">${resolveDest(retailRoute.from)} <span>↔</span> ${resolveDest(retailRoute.to)}</div>`;
  } else if (state.route) {
    const from = stops[info.from];
    const to = stops[info.to];
    const endpoint = stop => `<a ${routeLink(pathFor('zone', stop.zone))}>${escape(label(stop.name))}</a>`;
    detail.innerHTML = `${close}<h3>${escape(label(info.name))}</h3><p>${escape(uiFmt('routeMeta', (m, f) => `${m} · ${f} route`, label(routeKinds[info.mode].label), label(factions[info.faction].label)))}</p>
      <div class="endpoints">${endpoint(from)} <span>${info.directed ? '→' : '↔'}</span> ${endpoint(to)}</div>
      ${info.note ? `<p>${escape(label(info.note))}</p>` : ''}
      ${external(info.source, label('Travel guide'))}`;
  } else {
    const destinations = info.destinations?.map(id => {
      const region = state.catalog.regionById.get(id);
      return `<a ${routeLink(pathFor('region', id))}>${escape(label(region.name))}</a>`;
    });
    detail.innerHTML = `${close}<h3>${escape(label(info.name))}</h3>${info.faction ? `<p>${escape(label(factions[info.faction].label))}</p>` : ''}
      ${info.description ? `<p>${escape(label(info.description))}</p>` : ''}
      ${destinations?.length ? `<div class="endpoints">${destinations.join(' <span aria-hidden="true">·</span> ')}</div>` : ''}
      ${info.references?.map(({ url, name }) => external(url, label(name))).join('') || external(info.source, label('Place reference'))}`;
  }
}

function sphericalWorld() {
  const world = state.catalog.regionById.get(state.region)?.world || 'azeroth';
  if (state.region === emeraldDreamEcho.id) return emeraldDreamChart.id;
  return world === 'azeroth' || world === 'draenor' ? world : null;
}

function worldMarker() {
  const region = state.catalog.regionById.get(state.region);
  const world = state.region === emeraldDreamEcho.id ? emeraldDreamChart.id : region?.world || 'azeroth';
  const plane = { Air: 'skywall', Fire: 'firelands', Water: 'throne-of-the-tides', Earth: 'deepholm' }[region?.element];
  return worldsScene.marker([currentPlace()?.id, state.region, region?.mapParent, plane, world]);
}

function prepareWorldHandoff(hash) {
  worldHandoff = { hash };
  worldsElement.inert = true;
  globeElement.inert = true;
  mapControls.inert = true;
  return worldHandoff;
}

function stageWorldHandoff(handoff, marker, direction, spherical) {
  worldsScene.handoff(marker.id, direction, spherical);
  if (spherical) {
    globeElement.dataset.handoff = direction;
    return;
  }
  delete globeElement.dataset.handoff;
  const [x, y] = marker.center;
  const frame = [
    { transform: 'scale(.34)', transformOrigin: `${x}px ${y}px`, opacity: 0 },
    { transform: 'scale(1)', transformOrigin: `${x}px ${y}px`, opacity: 1 },
  ];
  handoff.animation = globeElement.animate(frame, {
    duration: 630, easing: 'cubic-bezier(.42,0,.58,1)', fill: 'both',
    direction: direction === 'closing' ? 'reverse' : 'normal',
  });
}

function clearWorldHandoff(keepWorlds = false) {
  clearTimeout(worldHandoff?.timer);
  worldHandoff?.animation?.cancel();
  worldHandoff = undefined;
  worldsScene.handoff();
  worldsElement.hidden = !state.worlds && !keepWorlds;
  delete globeElement.dataset.handoff;
  globeElement.inert = false;
  mapControls.inert = false;
  globe.finishHandoff();
}

function refreshWorlds() {
  const { availableWorlds, loreDestinations } = cosmicDestinationsForState();
  locationLoreDialog.setAvailableCosmicDestinations(new Set([...availableWorlds, ...loreDestinations]));
  worldsScene.refresh({
    edition: state.edition, availableWorlds, loreDestinations, cinematic: state.cinematic,
    showEverdrifter: huntAvailable(state.edition, state.expansion),
    route: activeTourRoute || atlasRoute(),
  });
}

function departForWorlds() {
  if (globeElement.dataset.texture !== 'game' || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  worldsElement.hidden = false;
  refreshWorlds();
  const handoff = prepareWorldHandoff(atlasRoute());
  const complete = () => {
    if (worldHandoff !== handoff) return;
    clearWorldHandoff(true);
    readPath(true);
  };
  waitForAtlasArtwork(worldsScene.ready()).then(ready => {
    if (worldHandoff !== handoff) return;
    if (!ready) return complete();
    const marker = worldMarker();
    if (!marker) return complete();
    const id = sphericalWorld();
    const pose = id === marker.id ? worldsScene.pose(id) : null;
    const spherical = globe.departWorld(pose, complete);
    // A cancelled camera move must never leave both maps inert.
    handoff.timer = setTimeout(complete, 1500);
    stageWorldHandoff(handoff, marker, 'closing', spherical);
    if (!spherical) handoff.animation.finished.then(complete, complete);
  }).catch(complete);
  return true;
}

const murlocBanner = document.createElement('aside');
murlocBanner.className = 'murloc-mode-banner';
murlocBanner.setAttribute('aria-label', 'Azmerloth Murloc timeline mode');
murlocBanner.hidden = true;
murlocBanner.innerHTML = `<span class="murloc-banner-badge" aria-hidden="true">🐟</span>
  <span class="murloc-banner-text"><strong>Azmerloth</strong> <small>Mrrgl Mode</small></span>
  <button type="button" class="murloc-banner-explore" data-murloc-action="explore">Explore Azmerloth</button>
  <button type="button" class="murloc-banner-exit" data-murloc-action="exit">Return to Azeroth</button>`;
mapShell.append(murlocBanner);

function renderMurlocBanner() {
  const active = isMurlocMode();
  document.documentElement.toggleAttribute('data-murloc-mode', active);
  const visible = active && !state.cinematic && !state.audioTour?.tour;
  murlocBanner.hidden = !visible;
  if (!visible) return;
  const exploreBtn = murlocBanner.querySelector('[data-murloc-action="explore"]');
  if (state.region === 'azmerloth') {
    exploreBtn.textContent = textLabel('Explore Azmerloth');
    exploreBtn.dataset.target = 'world';
  } else {
    exploreBtn.textContent = 'Mrrglblight';
    exploreBtn.dataset.target = 'azmerloth';
  }
}

murlocBanner.addEventListener('click', event => {
  const button = event.target.closest('button[data-murloc-action]');
  if (!button) return;
  if (button.dataset.murlocAction === 'exit') {
    setMurlocMode(false);
    return;
  }
  if (button.dataset.target === 'world') go('world');
  else if (state.catalog.regionById.has('azmerloth')) go('region', 'azmerloth');
});

subscribeMurlocMode(() => {
  renderMurlocBanner();
  renderContext();
  renderDirectory();
  renderDetail();
  renderLegend();
  if (!lorePanel.hidden) renderPlaceLore();
});

function renderPage(reset = false, cinematicCut = false) {
  share.refresh();
  const fromWorlds = mapShell.dataset.worlds === 'true' && !state.worlds;
  const skywall = state.catalog.regionById.get(state.region)?.world === 'skywall';
  const marker = fromWorlds && !state.cinematic && !cinematicCut && !state.audioTour?.tour && !matchMedia('(prefers-reduced-motion: reduce)').matches ? worldMarker() : null;
  renderContext();
  locationLoreDialog.update(socialDestination(shareHash()));
  if (!state.cinematic) {
    if (!state.audioTour?.tour) {
      recordAtlasView(atlasUrl(shareHash()), document.title);
    }
    const unlocked = [
      ...(state.region ? achievementsProgress.recordVisit(state.region) : []),
      ...(state.zone ? achievementsProgress.recordVisit(state.zone) : []),
      ...(state.city ? achievementsProgress.recordVisit(state.city) : []),
    ];
    if (unlocked.length) notifyAchievements(unlocked);
  }
  renderPlaceLore();
  updateSoundtrack(state.cinematic || (!audioTours.isPlaying && state.edition === 'forever' && state.region === 'eastern-kingdoms'), { cinematic: state.cinematic });
  renderDirectory();
  renderDetail();
  renderLegend();
  worldsElement.hidden = !state.worlds && !marker;
  if (!state.worlds && !marker) worldsScene.closeInspector?.();
  globeElement.hidden = state.worlds;
  if (earthControlsHost) earthControlsHost.hidden = Boolean(state.worlds);
  syncInstanceEarthControls();
  if (marker) {
    prepareWorldHandoff(atlasRoute());
    globeElement.dataset.handoff = 'preparing';
  }
  mapShell.dataset.worlds = state.worlds;
  celestialSightings.showFleet(huntAvailable(state.edition, state.expansion) && !state.worlds && !state.region && !state.cinematic && !state.audioTour?.tour);
  renderLabels();
  mapShell.dataset.hubs = state.hubs ? 'on' : 'off';
  hubsToggle?.setAttribute('aria-pressed', String(state.hubs));
  levelsToggle?.setAttribute('aria-pressed', String(state.zoneLevels));
  renderMurlocBanner();
  renderInstancesFilter();
  renderInstanceFloorBar();
  renderPlacementTools();
  document.querySelector('.map-tools').hidden = state.worlds || (projectionSelect.hidden && placementTools.hidden);
  if (sidebarLayersBox) sidebarLayersBox.hidden = state.worlds;
  capitalToggle.hidden = !state.zone;
  capitalToggle.setAttribute('aria-pressed', state.capitals);
  for (const key of ['faction', 'routes', 'flights']) {
    document.querySelector(`#${key}-toggle`).hidden = (state.edition === 'retail' && key !== 'routes') || skywall && key !== 'routes';
  }
  mapControls.hidden = state.worlds;
  document.querySelector('[data-tab="places"]')?.setAttribute('aria-pressed', String(state.tab === 'places'));
  document.querySelector('[data-tab="resources"]')?.setAttribute('aria-pressed', String(state.tab === 'resources'));
  document.querySelector('.globe-inset').hidden = state.edition !== 'forever' || Boolean(state.region);
  mobileUx.collapseAll();
  mobileUx.sync();
  const ready = updateMap(reset, fromWorlds, marker, cinematicCut);
  if (reset && huntAvailable(state.edition, state.expansion) && state.region && !state.zone && !state.city && !state.cinematic && !state.audioTour?.tour) {
    celestialSightings.arrive(state.region, globeElement);
  }
  return ready;
}

function beginAudioTourOrbit() {
  if (state.audioTour?.tour && !state.cinematic && typeof globe !== 'undefined') {
    globe.cinematicDetail();
    globe.startTourOrbit(!audioTours.isPlaying);
  }
}

function updateMap(reset = false, fromWorlds = false, marker, cinematicCut = false) {
  if (state.worlds) {
    refreshWorlds();
    return worldsScene.ready();
  }
  const ready = globe.refresh(cinematicCut === true);
  if (!reset) return;
  const region = state.catalog.regionById.get(state.region);
  const place = currentPlace();
  const { point, scale } = region ? focusFor(region, place) : { point: null, scale: 1 };
  const inAudioTour = Boolean(state.audioTour?.tour && !state.cinematic);
  const keepDetail = Boolean(!state.cinematic && !inAudioTour && state.zone && state.zone !== 'isle-of-dorn' && !state.city && !place?.chartInset);
  if (!marker) {
    const useCrispBand = Boolean((state.cinematic && cinematicCut) || inAudioTour);
    const focusScale = useCrispBand
      ? cinematicScaleBand({
        kind: !region ? 'world' : place && place.id !== region.id ? (place.kind === 'capital' ? 'city' : 'zone') : 'region',
        region,
        place,
      }, scale, region ? displayMapRegion(region, place) : undefined).target
      : scale;
    const tourZoneFloor = inAudioTour && region && region.projection !== 'plane' && place && place.id !== region.id ? 4.6 : 0;
    const resolvedScale = Math.max(focusScale, tourZoneFloor);
    if (pendingJourneyFlight) {
      const flight = pendingJourneyFlight;
      pendingJourneyFlight = null;
      globe.travelJourney(flight.points, resolvedScale, flight.duration, beginAudioTourOrbit);
      return ready;
    }
    if (cinematicCut === 'glide') return ready;
    const onArrival = inAudioTour ? beginAudioTourOrbit : undefined;
    globe.focus(point, resolvedScale, fromWorlds, keepDetail, null, onArrival, cinematicCut);
    return ready;
  }
  const handoff = worldHandoff;
  const complete = () => {
    if (worldHandoff !== handoff) return;
    clearWorldHandoff();
    beginAudioTourOrbit();
  };
  waitForAtlasArtwork(ready).then(loaded => requestAnimationFrame(() => {
    if (worldHandoff !== handoff) return;
    if (!loaded) {
      globe.focus(point, scale, false, keepDetail, null, null, true);
      complete();
      return;
    }
    const id = sphericalWorld();
    const pose = id === marker.id ? worldsScene.pose(id) : null;
    handoff.timer = setTimeout(complete, 1500);
    stageWorldHandoff(handoff, marker, 'opening', Boolean(pose));
    globe.focus(point, scale, true, keepDetail, pose, pose ? complete : null, !pose);
    if (!pose) handoff.animation.finished.then(complete, complete);
  }));
}

function buildRetailCatalog() {
  return withRetailPlacement(editions.retail, { ...placementDefaults, ...placementDraft }, retailLayout);
}

function renderPlacementTools() {
  const region = displayMapRegion(state.catalog.regionById.get(state.region), state.catalog.zoneById.get(state.city || state.zone));
  const onAzeroth = !region || (region.world === 'azeroth' && !region.diagram && !region.standaloneChart);
  projectionSelect.hidden = state.edition !== 'retail' || state.worlds || !onAzeroth;
  projectionSelect.value = retailLayout;
  placementTools.hidden = state.edition !== 'retail' || state.worlds || Boolean(state.expansion.regions) || !onAzeroth;
  placementToggle.setAttribute('aria-pressed', Boolean(state.layoutEditing));
  placementPanel.hidden = placementCopy.hidden = placementReset.hidden = !state.layoutEditing;
  const { scale } = retailCatalog.placement[placementRegion.value];
  placementScale.value = `${Math.round(scale * 100)}%`;
  placementMinus.disabled = scale <= placementScaleLimit[0];
  placementPlus.disabled = scale >= placementScaleLimit[1];
}

function selectPlacementRegion(id) {
  placementRegion.value = id;
  renderPlacementTools();
}

function installRetailPlacement(changes, options) {
  placementDraft = saveRetailPlacement(retailLayout, changes, options);
  retailCatalog = buildRetailCatalog();
  state.catalog = state.edition === 'retail' ? catalogForExpansion(retailCatalog, state.expansion) : state.catalog;
  renderPlacementTools();
  globe.refresh();
}

function moveRetailRegion(id, dx, dy) {
  const { offset: [x, y], scale } = readRetailPlacement(retailLayout)[id] ?? placementDefaults[id];
  selectPlacementRegion(id);
  installRetailPlacement({ [id]: { offset: [x + dx, y + dy], scale } }, { merge: true });
}

function scaleRetailRegion(factor) {
  const id = placementRegion.value;
  const region = retailPlacementPlace(retailCatalog, id);
  const { offset: [x, y], scale } = readRetailPlacement(retailLayout)[id] ?? placementDefaults[id];
  const [minimum, maximum] = placementScaleLimit;
  const next = Math.max(minimum, Math.min(maximum, Math.round((scale + factor) * 100) / 100));
  const shift = constrainRetailScale(region, scale, next);
  installRetailPlacement({ [id]: { offset: [x, y + shift], scale: next } }, { merge: true });
}

projectionSelect.addEventListener('change', () => {
  retailLayout = projectionSelect.value;
  saveRetailLayout(retailLayout);
  placementDefaults = retailPlacementDefaults(retailLayout);
  placementDraft = readRetailPlacement(retailLayout);
  retailCatalog = buildRetailCatalog();
  state.catalog = state.edition === 'retail' ? catalogForExpansion(retailCatalog, state.expansion) : state.catalog;
  renderPlacementTools();
  updateMap(Boolean(state.region));
});
placementRegion.addEventListener('change', renderPlacementTools);
placementMinus.addEventListener('click', () => scaleRetailRegion(-.05));
placementPlus.addEventListener('click', () => scaleRetailRegion(.05));

placementToggle.addEventListener('click', () => {
  state.layoutEditing = !state.layoutEditing;
  if (state.layoutEditing && state.region) go('world');
  renderPlacementTools();
  setMapStatus(state.layoutEditing ? label('Drag a coastline or island to move it. Select a handle and use the arrow keys to fine-tune. Use + and − to resize.') : '');
  globe.refresh();
});

placementCopy.addEventListener('click', async () => {
  const text = JSON.stringify(retailCoordinateExport(retailCatalog), null, 2);
  try {
    await navigator.clipboard.writeText(text);
    setMapStatus(label('Coordinates copied.'));
  } catch {
    const selection = document.createElement('textarea');
    selection.className = 'placement-output';
    selection.setAttribute('aria-label', label('Globe placement coordinates'));
    selection.value = text;
    mapShell.append(selection);
    selection.focus();
    selection.select();
    selection.addEventListener('blur', () => selection.remove(), { once: true });
    setMapStatus(label('Coordinates selected. Use your copy shortcut.'));
  }
});

placementReset.addEventListener('click', () => {
  installRetailPlacement({});
  setMapStatus(label('Globe layout reset.'));
});

function setMapStatus(message = '') {
  mapStatus.textContent = message;
  mapStatus.hidden = !message;
}

function showArtFailure(message) {
  setMapStatus(message);
}

function renderInstancesFilter() {
  if (!instancesFilterEl) return;
  const inInstance = Boolean(activeInstanceChart(state));
  instancesFilterEl.hidden = state.worlds || inInstance || Boolean(state.cinematic) || Boolean(state.audioTour?.tour);
  if (instancesFilterEl.hidden) {
    gatheringUI?.closeNodeCard();
  }
  gatheringUI?.sync();
  for (const btn of instancesFilterEl.querySelectorAll('[data-instances-filter]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.instancesFilter === state.instancesFilter));
  }
  mobileUx.sync();
}

function renderInstanceFloorBar() {
  const stack = currentInstanceStack();
  instanceSidebar.hidden = !stack;
  if (!stack) {
    instanceFloorBar.hidden = true;
    instanceFloorList.replaceChildren();
    instanceSidebar.replaceChildren();
    return;
  }
  const { chart, instance } = stack;
  if (instanceGuideButton) {
    const guideKind = instance?.kind || chart.instanceKind || chart.instanceBossKind;
    instanceGuideButton.textContent = label(guideKind === 'raid' ? 'Raid guide' : 'Dungeon guide');
  }
  const floors = activeInstanceChart(state)?.instanceFloors || [];
  const active = instanceFloorFor(chart, state.instanceFloor);
  state.instanceFloor = active.floor;
  const restoreFocus = instanceFloorList.contains(document.activeElement);
  instanceFloorList.hidden = floors.length <= 1;
  instanceFloorList.replaceChildren(...(floors.length <= 1 ? [] : floors.map((floor, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'instance-floor-btn';
    btn.dataset.floor = String(floor.floor);
    btn.setAttribute('aria-pressed', String(floor.floor === active.floor));
    const badge = document.createElement('span');
    badge.className = 'instance-floor-index';
    badge.textContent = String(index + 1);
    const nameEl = document.createElement('span');
    nameEl.textContent = label(floor.name || `Floor ${index + 1}`);
    btn.append(badge, nameEl);
    return btn;
  })));
  instanceFloorBar.hidden = false;
  const activeBtn = instanceFloorList.querySelector('[aria-pressed="true"]');
  activeBtn?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  if (restoreFocus) activeBtn?.focus({ preventScroll: true });
  renderCurrentInstanceSidebar(stack);
}

function currentInstanceStack() {
  return state.worlds || state.cinematic || state.audioTour?.tour ? null : resolveInstanceFloorStack(state);
}

function instanceViewOptions(stack) {
  const { chart, instance, activeFloor, floors } = stack;
  const streetEntry = resolveInstanceStreetViewEntry(chart, state);
  return {
    title: label(instance?.names?.[activeLocale] || instance?.name || chart.name),
    kind: instance?.kind || chart.instanceKind || chart.instanceBossKind,
    activeFloor,
    floors: floors.map(floor => ({
      ...floor,
      name: label(floor.name || 'Floor'),
      bosses: floor.bosses.map(boss => ({ ...boss, name: label(boss.names?.[activeLocale] || boss.name) })),
    })),
    label,
    onStreetView: streetEntry ? () => openInstanceStreetView(streetEntry) : null,
  };
}

function selectInstanceMapFloor(floor, bossId = null) {
  const floorChanged = floor !== state.instanceFloor;
  const search = instanceBossSearch(instanceFloorSearch(
    floorChanged ? streetViewSearch(location.search) : location.search,
    floor,
  ), bossId);
  if (!floorChanged && search === location.search && bossId === state.selectedInstanceBossId) return false;
  if (floorChanged) ++streetViewRequest;
  const route = atlasRoute();
  if (search !== location.search) {
    history.pushState({ ...history.state, atlasRoute: route }, '', atlasNavigationUrl(route, search));
  }
  state.instanceFloor = floor;
  state.selectedInstanceBossId = bossId;
  state.locatedBossId = null;
  setMapStatus();
  updateLanguageSwitchers(route);
  share.refresh();
  return true;
}

function showInstanceFloor(floor, { bossId = null, fromSidebar = false } = {}) {
  const chart = currentInstanceStack()?.chart;
  if (!chart) return;
  if (floor.mapId !== chart.id) {
    const kind = state.catalog.zoneById.has(floor.mapId) ? 'zone' : 'region';
    followPath(pathFor(kind, floor.mapId), true, {
      initialFloor: floor.mapFloor, initialBossId: bossId, keepIndexOpen: fromSidebar,
    });
  } else {
    selectInstanceMapFloor(floor.mapFloor, bossId);
  }
  renderInstanceFloorBar();
  globe.refresh();
}

let instanceFloorViewModule;

async function openCurrentInstanceStack() {
  const stack = currentInstanceStack();
  if (!stack) return;
  const origin = location.href;
  instanceFloorViewModule ??= import('./instance-floor-view.js');
  const { openInstanceFloorView } = await instanceFloorViewModule;
  if (location.href !== origin || !currentInstanceStack()) return;
  const options = instanceViewOptions(stack);
  openInstanceFloorView(instanceFloorDialog, {
    ...options,
    onStreetView: options.onStreetView ? floor => {
      showInstanceFloor(floor);
      options.onStreetView();
    } : null,
    instanceId: stack.instance?.id,
    edition: state.edition,
    expansionId: state.expansion?.id,
    retailJournalInstanceId: retailJournalForStack(stack),
    runScope: runScopeForStack(stack),
    onRunChange: () => {
      const current = currentInstanceStack();
      if (current) renderCurrentInstanceSidebar(current);
    },
    onOpenFloor: showInstanceFloor,
    onSelectBoss: (boss, floor) => {
      showInstanceFloor(floor, { bossId: String(boss.id) });
      focusBossInLore(boss.id);
    },
    hasBossModel: async boss => Boolean((await loadInstanceBossModels())[boss.id]),
    onOpenBossModel: boss => openInspect3DOverlay({ boss, bossId: boss.id, instance: stack.instance }),
  });
}

let instanceBossModels;
let instanceBossModelsPromise;

function loadInstanceBossModels() {
  instanceBossModelsPromise ??= load3DUI().then(ui => ui.getBoss3DManifestMap()).then(manifest => {
    instanceBossModels = manifest.entries || {};
    return instanceBossModels;
  }).catch(() => (instanceBossModels = {}));
  return instanceBossModelsPromise;
}

function retailJournalForStack(stack) {
  return state.edition === 'retail' && state.expansion.id === 'midnight' ? stack.instance?.journalId : null;
}

function runScopeForStack(stack) {
  return stack.instance ? `${state.edition}:${state.expansion.id}:${stack.instance.id}` : null;
}

function renderCurrentInstanceSidebar(stack) {
  if (state.selectedInstanceBossId != null && !instanceBossModelsPromise) {
    loadInstanceBossModels().then(() => {
      const current = currentInstanceStack();
      if (current && state.selectedInstanceBossId != null) renderCurrentInstanceSidebar(current);
    });
  }
  const selectFloor = (floor, boss) => showInstanceFloor(floor, {
    bossId: boss ? String(boss.id) : null,
    fromSidebar: true,
  });
  renderInstanceSidebar(instanceSidebar, {
    ...instanceViewOptions(stack),
    retailJournalInstanceId: retailJournalForStack(stack),
    runScope: runScopeForStack(stack),
    edition: state.expansion.id,
    selectedBossId: state.selectedInstanceBossId,
    onOpenStack: openCurrentInstanceStack,
    onSelectFloor: floor => selectFloor(floor),
    onSelectBoss: (boss, floor) => selectFloor(floor, boss),
    onOpenBoss: (boss, floor) => {
      selectFloor(floor, boss);
      focusBossInLore(boss.id);
    },
    onLocateBoss: (boss, floor) => {
      selectFloor(floor, boss);
      if (indexOverlay.matches) {
        setIndex(false);
        instanceEncountersButton?.focus({ preventScroll: true });
      }
    },
    canOpenModel: boss => Boolean(instanceBossModels?.[boss.id]),
    onOpenModel: boss => openInspect3DOverlay({ boss, bossId: boss.id, instance: stack.instance }),
  });
}

instanceStackButton?.addEventListener('click', openCurrentInstanceStack);
instanceEncountersButton?.addEventListener('click', () => {
  if (state.tab !== 'places') index.querySelector('[data-tab="places"]')?.click();
  setIndex(true, true);
});

function closeInstanceHub() {
  if (!instanceHubPopover || instanceHubPopover.hidden) return;
  instanceHubPopover.hidden = true;
  delete instanceHubPopover.dataset.hubId;
}

function openInstanceHub(hubId, trigger) {
  if (!instanceHubPopover || !instanceHubTitle || !instanceHubList || state.cinematic || state.audioTour?.tour) return;
  const hub = instanceHubById.get(hubId);
  const members = hubVisibleMembers(state, hubId, state.instancesFilter, availableAtExpansion);
  if (!hub || !members.length) {
    closeInstanceHub();
    return;
  }
  if (!instanceHubPopover.hidden && instanceHubPopover.dataset.hubId === hubId) {
    closeInstanceHub();
    return;
  }
  instanceHubPopover.dataset.hubId = hubId;
  instanceHubTitle.textContent = label(hub.name);
  instanceHubList.replaceChildren(...members.map(member => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'instance-hub-item';
    const destKind = state.catalog.regionById.has(member.id) ? 'region' : 'zone';
    btn.dataset.action = destKind;
    btn.dataset.id = member.id;
    const main = document.createElement('span');
    main.className = 'instance-hub-item-main';
    const nameEl = document.createElement('span');
    nameEl.className = 'instance-hub-item-name';
    nameEl.textContent = label(member.name);
    const metaEl = document.createElement('span');
    metaEl.className = 'instance-hub-item-meta';
    const bossCount = member.instanceBosses?.length || 0;
    const floorCount = member.instanceFloors?.length || 1;
    const parts = [];
    if (bossCount) parts.push(label(`${bossCount} ${bossCount === 1 ? 'boss' : 'bosses'}`));
    if (floorCount > 1) parts.push(label(`${floorCount} floors`));
    metaEl.textContent = parts.join(' · ');
    main.append(nameEl, metaEl);
    const badge = document.createElement('span');
    badge.className = `instance-badge instance-badge--${member.instanceKind === 'raid' ? 'raid' : 'dungeon'}`;
    badge.textContent = member.instanceKind === 'raid' ? label('Raid') : label('Dungeon');
    btn.append(main, badge);
    li.append(btn);
    return li;
  }));
  instanceHubPopover.hidden = false;
  const shellRect = mapShell.getBoundingClientRect();
  const triggerRect = trigger?.getBoundingClientRect?.();
  if (triggerRect && triggerRect.width > 0) {
    const popW = instanceHubPopover.offsetWidth || 300;
    const popH = instanceHubPopover.offsetHeight || 240;
    let left = triggerRect.left - shellRect.left + triggerRect.width / 2 - popW / 2;
    let top = triggerRect.top - shellRect.top - popH - 14;
    if (top < 64) top = triggerRect.bottom - shellRect.top + 14;
    left = Math.max(14, Math.min(shellRect.width - popW - 14, left));
    top = Math.max(64, Math.min(shellRect.height - popH - 18, top));
    instanceHubPopover.style.left = `${Math.round(left)}px`;
    instanceHubPopover.style.top = `${Math.round(top)}px`;
  } else {
    instanceHubPopover.style.left = '50%';
    instanceHubPopover.style.top = '96px';
  }
  instanceHubList.querySelector('button')?.focus({ preventScroll: true });
}

let locatedBossTimer = null;

function focusBossInLore(bossId) {
  const chart = activeInstanceChart(state);
  const boss = chart?.instanceBosses?.find(item => String(item.id) === String(bossId));
  if (boss) {
    selectInstanceMapFloor(state.instanceFloor, String(bossId));
    renderInstanceFloorBar();
    globe.refresh();
  }
  locationLoreElement.dataset.focusBossId = String(bossId);
  openLocationLore({ preserveScroll: true });
  const detail = {
    instanceId: chart?.id || state.zone || state.region,
    bossId: boss?.id ?? bossId,
    bossName: boss?.name || '',
    boss: boss || null,
  };
  const event = new CustomEvent('wowcosmos:focus-boss', { bubbles: true, detail });
  locationLoreElement.dispatchEvent(event);
  requestAnimationFrame(() => {
    locationLoreDialog.focusBoss?.(detail.bossId, { openDialog: false, fromMap: true });
  });
}

locationLoreElement.addEventListener('wowcosmos:locate-boss', event => {
  const { instanceId, bossId, floor } = event.detail || {};
  if (bossId == null) return;
  const targetFloor = Number(floor);
  const id = String(bossId);
  const stack = currentInstanceStack();
  const instance = resolveInstanceForPlace(instanceId);
  const sameInstance = !instanceId || (instance && instance.id === stack?.instance?.id);
  const stackFloor = sameInstance && stack?.floors.find(item => item.bosses.some(boss => String(boss.id) === id));
  if (stackFloor) {
    showInstanceFloor(stackFloor, { bossId: id });
  } else {
    if (instanceId) {
      const splitId = splitChartForInstanceFloor(instance?.id || instanceId, targetFloor);
      const targetId = splitId || instanceId;
      const zone = state.catalog.zoneById.get(targetId);
      const chart = zone || state.catalog.regionById.get(targetId);
      if (chart) {
        const selectedFloor = instanceFloorFor(chart, targetFloor)?.floor;
        followPath(pathFor(zone ? 'zone' : 'region', targetId), true, {
          initialFloor: selectedFloor, initialBossId: id,
        });
      }
    }
    const chart = activeInstanceChart(state);
    const selection = instanceSelectionFor(chart, targetFloor, id);
    if (!selection.bossId) return;
    selectInstanceMapFloor(selection.floor, selection.bossId);
    renderInstanceFloorBar();
  }
  state.locatedBossId = id;
  clearTimeout(locatedBossTimer);
  locatedBossTimer = setTimeout(() => {
    if (state.locatedBossId === String(bossId)) {
      state.locatedBossId = null;
      globe.refresh();
    }
  }, 4500);
  globe.refresh();
});

instancesFilterEl?.addEventListener('click', event => {
  const btn = event.target.closest('[data-instances-filter]');
  if (!btn) return;
  const next = btn.dataset.instancesFilter;
  if (!next || next === state.instancesFilter) return;
  state.instancesFilter = next;
  writeStorage(instancesFilterPreference, next);
  closeInstanceHub();
  renderInstancesFilter();
  globe.refresh();
});

instanceFloorBar?.addEventListener('click', event => {
  const btn = event.target.closest('[data-floor]');
  if (!btn) return;
  const nextFloor = Number(btn.dataset.floor);
  if (!Number.isFinite(nextFloor) || !selectInstanceMapFloor(nextFloor)) return;
  renderInstanceFloorBar();
  globe.refresh();
});

instanceHubPopover?.addEventListener('click', event => {
  if (event.target.closest('.instance-hub-close')) {
    closeInstanceHub();
    return;
  }
  const btn = event.target.closest('[data-action]');
  if (!btn) return;
  closeInstanceHub();
  activate(btn.dataset.action, btn.dataset.id, btn);
});

document.addEventListener('pointerdown', event => {
  if (!instanceHubPopover || instanceHubPopover.hidden) return;
  if (event.target.closest('#instance-hub-popover, [data-action="instance-hub"]')) return;
  closeInstanceHub();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && instanceHubPopover && !instanceHubPopover.hidden) {
    closeInstanceHub();
  }
});

let activeMonumentFocus = null;
let monumentCardEl = null;

function ensureMonumentCard() {
  if (monumentCardEl || typeof document === 'undefined' || !mapShell) return monumentCardEl;
  const card = document.createElement('aside');
  card.id = 'monument-lore-card';
  card.className = 'monument-lore-card';
  card.setAttribute('role', 'region');
  card.setAttribute('aria-label', 'Monument lore');
  card.hidden = true;
  mapShell.appendChild(card);
  card.addEventListener('click', event => {
    const btn = event.target.closest('[data-monument-action]');
    if (!btn || !activeMonumentFocus) return;
    const action = btn.dataset.monumentAction;
    const entry = activeMonumentFocus;
    if (action === 'close') {
      closeMonumentFocus({ restore: true });
    } else if (action === 'studio') {
      openInspect3DOverlay({
        showcaseSlug: entry.showcaseId,
        title: label(entry.name),
        subtitle: label(entry.eraNote || ''),
        kicker: label('World Monument · 3D'),
        lighting: entry.lighting || 'gold',
      });
    } else if (action === 'explore' && entry.zone && state.catalog.zoneById.has(entry.zone)) {
      closeMonumentFocus({ restore: false, instant: true });
      go('zone', entry.zone);
    }
  });
  monumentCardEl = card;
  return card;
}

function closeMonumentFocus({ restore = true, instant = false } = {}) {
  if (!activeMonumentFocus && (!monumentCardEl || monumentCardEl.hidden)) return;
  activeMonumentFocus = null;
  if (monumentCardEl) {
    monumentCardEl.hidden = true;
    monumentCardEl.removeAttribute('data-open');
  }
  globe?.clearMonumentFocus?.({ restore, instant });
}

function openMonumentFocus(landmark) {
  if (!landmark) return;
  const focused = globe?.focusMonument?.(landmark);
  if (!focused) {
    openInspect3DOverlay({
      showcaseSlug: landmark.showcaseId,
      title: label(landmark.name),
      subtitle: label(landmark.eraNote || ''),
      kicker: label('World Monument · 3D'),
      lighting: landmark.lighting || 'gold',
    });
    return;
  }
  activeMonumentFocus = landmark;
  const card = ensureMonumentCard();
  if (!card) return;
  const lore = landmark.lore || {};
  const kickerBase = landmark.kind === 'world-boss'
    ? label('World Boss')
    : landmark.kind === 'roamer'
      ? label('Zone Roamer')
      : label('World Monument');
  const category = lore.category ? label(lore.category) : kickerBase;
  const name = label(landmark.name);
  const subtitle = label(landmark.eraNote || '');
  const erasLabel = lore.erasLabel ? label(lore.erasLabel) : '';
  const summary = lore.summary ? label(lore.summary) : '';
  const phaseNote = lore.phaseNote ? label(lore.phaseNote) : '';
  const paragraphs = (lore.paragraphs || []).map(p => label(p));
  const facts = (lore.facts || []).map(([k, v]) => [label(k), label(v)]);
  const zoneObj = landmark.zone ? state.catalog.zoneById.get(landmark.zone) : null;
  const showExplore = Boolean(zoneObj && state.zone !== landmark.zone);

  card.style.setProperty('--monument-accent', landmark.accent || '#e7bd75');
  card.setAttribute('aria-label', name);
  card.innerHTML = `
    <div class="monument-lore-header">
      <div class="monument-lore-kicker">
        <span>${escape(kickerBase)}</span>
        ${category && category !== kickerBase ? `<span class="monument-lore-dot" aria-hidden="true">·</span><span>${escape(category)}</span>` : ''}
      </div>
      <button type="button" class="monument-lore-close" data-monument-action="close" aria-label="${escape(label('Close monument view'))}">×</button>
    </div>
    <h2 class="monument-lore-title">${escape(name)}</h2>
    ${subtitle || erasLabel ? `
      <div class="monument-lore-sub">
        ${subtitle ? `<span>${escape(subtitle)}</span>` : ''}
        ${erasLabel ? `<span class="monument-lore-era">${escape(erasLabel)}</span>` : ''}
      </div>` : ''}
    <div class="monument-lore-body">
      ${summary ? `<p class="monument-lore-lead">${escape(summary)}</p>` : ''}
      ${facts.length ? `
        <dl class="monument-lore-facts">
          ${facts.map(([k, v]) => `<div><dt>${escape(k)}</dt><dd>${escape(v)}</dd></div>`).join('')}
        </dl>` : ''}
      ${phaseNote ? `<p class="monument-lore-phase">${escape(phaseNote)}</p>` : ''}
      ${paragraphs.map(p => `<p class="monument-lore-copy">${escape(p)}</p>`).join('')}
    </div>
    <div class="monument-lore-footer">
      <div class="monument-lore-actions">
        <button type="button" class="monument-lore-btn monument-lore-btn--primary" data-monument-action="studio">
          <span aria-hidden="true">◈</span> ${escape(label('Inspect in 3D Studio'))}
        </button>
        ${showExplore ? `
          <button type="button" class="monument-lore-btn" data-monument-action="explore">
            ${escape(label('Explore'))} ${escape(label(zoneObj.name))}
          </button>` : ''}
        <button type="button" class="monument-lore-btn monument-lore-btn--ghost" data-monument-action="close">
          ${escape(label('Back to Map'))}
        </button>
      </div>
      <p class="monument-lore-hint">${escape(label('Drag map to orbit · Scroll to zoom · Esc to return'))}</p>
    </div>`;
  card.hidden = false;
  requestAnimationFrame(() => {
    if (activeMonumentFocus === landmark && card) card.setAttribute('data-open', 'true');
  });
}

function activate(kind, id, trigger) {
  if (kind === 'instance-hub') {
    openInstanceHub(id, trigger);
    return;
  }
  if (kind === 'instance-boss') {
    focusBossInLore(id);
    return;
  }
  if (kind === 'tour-stop') {
    audioTours.selectStop(Number(id));
    return;
  }
  if (kind === 'world-landmark') {
    const currentWorld = state.catalog.regionById.get(state.region)?.world || 'azeroth';
    let landmark = resolveWorldLandmark(id, state.expansion, { world: currentWorld, zone: state.zone });
    if (!landmark) {
      const boss = resolveWorldBossRoamer(id, state.expansion, { world: currentWorld, zone: state.zone });
      if (boss) {
        let liveSite = null;
        if (boss.patrol) {
          const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
          const pose = evaluatePatrolPosition(boss.patrol, reduced ? 0 : performance.now());
          if (pose?.uv) {
            liveSite = landmarkChartPoint(state.catalog, { ...boss, zoneUv: pose.uv }, {
              activeRegion: boss.region,
              activeZone: boss.zone,
            });
          }
        }
        landmark = liveSite ? { ...boss, liveSite } : boss;
      }
    }
    if (landmark) openMonumentFocus(landmark);
    return;
  }
  if (kind === 'launch-hotspot') {
    const eventId = trigger?.getAttribute?.('data-event') || state.launchEvent?.eventId;
    const ev = eventId ? anyLaunchEventById(eventId) : null;
    const idx = Number(trigger?.getAttribute?.('data-hotspot-idx'));
    const hotspot = Number.isFinite(idx) && ev?.zones?.[idx] ? ev.zones[idx] : null;
    const showcaseId = trigger?.getAttribute?.('data-showcase') || hotspot?.showcaseId;
    if (showcaseId) {
      launchEventController?.pause?.();
      openInspect3DOverlay({
        showcaseSlug: showcaseId,
        title: label(hotspot?.label || ev?.title || showcaseId),
        subtitle: label(ev ? `Patch ${ev.patch} · ${ev.title}` : ''),
        kicker: label('Launch Event · 3D'),
        lighting: 'fel',
      });
      return;
    }
    if (hotspot) {
      currentDetail = {
        name: hotspot.label,
        description: hotspot.detail || ev?.summary || '',
        references: [],
      };
      renderDetail();
      const targetZone = trigger?.getAttribute?.('data-zone') || hotspot.zone;
      const targetRegion = trigger?.getAttribute?.('data-region') || hotspot.region;
      if (targetZone && state.catalog.zoneById.has(targetZone)) {
        const pt = resolveEventLocation(state.catalog, hotspot);
        if (pt) globe?.focusChartPoint?.(pt, 2.5);
      } else if (targetRegion && state.catalog.regionById.has(targetRegion)) {
        const pt = resolveEventLocation(state.catalog, hotspot);
        if (pt) globe?.focusChartPoint?.(pt, 2.0);
      }
    }
    return;
  }
  if (kind === 'sea-landmark' && id === telAbim.id) {
    currentDetail = telAbim;
    renderDetail();
    return;
  }
  if (kind === 'world' || kind === 'region' || kind === 'zone' || kind === 'city') {
    go(kind, id);
    if (id === 'the-vindicaar' && huntAvailable(state.edition, state.expansion) && !state.cinematic && !state.audioTour?.tour && state.zone === id) {
      celestialSightings.collect('vindicaar', trigger);
    }
    return;
  }
  if (kind === 'portal' && id === greaterVoidPortal.id && state.region === 'predacea') {
    currentDetail = greaterVoidPortal;
    renderDetail();
    return;
  }
  if (kind === 'gate') {
    const classic = state.edition === 'classic';
    state.route = null;
    currentDetail = id === zulGurub.id ? {
      name: zulGurub.name,
      description: classic ? 'Level 60 · 20-player raid. The entrance is east of Lake Nazferiti.' :
        'The entrance and map art appear in the Forever client. Blizzard has yet to announce an unlock date.',
      references: classic ? [{ url: zulGurub.image, name: 'Classic raid map' }] :
        [{ url: zulGurub.foreverMap, name: 'Forever client map' }],
    } : {
      name: aqScarabWall.name,
      description: classic ? 'The Scarab Wall leads to the 20-player Ruins and 40-player Temple raids.' :
        'The gates are shown on the Silithus chart. Blizzard has not announced an Ahn’Qiraj raid date for Forever.',
      references: classic ? aqRaidMaps.map(raid => ({ url: raid.image, name: raid.name })) :
        [{ url: 'https://worldofwarcraft.blizzard.com/en-us/news/24303009', name: 'Forever raid schedule' }],
    };
    renderDetail();
    return;
  }
  if (kind === 'route') {
    const retailRoute = retailRouteById.get(id);
    if (retailRoute) {
      if (state.city || state.zone || (state.region && ![retailRoute.from.region, retailRoute.to.region].includes(state.region))) {
        go('world');
      }
      state.routes = true;
      document.querySelector('#routes-toggle').setAttribute('aria-pressed', 'true');
      state.route = id;
      currentDetail = null;
      if (indexOverlay.matches) setIndex(false, index.contains(document.activeElement));
      renderPage();
      return;
    }
    const route = routeById.get(id);
    if (!route) return;
    const from = foreverZoneById.get(stops[route.from].zone);
    const to = foreverZoneById.get(stops[route.to].zone);
    const visibleHere = !state.city && (state.zone ? route.mode !== 'boat' && [from.id, to.id].includes(state.zone) :
      state.region ? [from.region, to.region].includes(state.region) : ![from.region, to.region].includes('zephras-isle'));
    if (!visibleHere) {
      if (from.region === 'zephras-isle') go('zone', from.id);
      else if (to.region === 'zephras-isle') go('zone', to.id);
      else if (from.region === to.region || (route.mode === 'boat' && state.zone)) go('region',
        [from.region, to.region].includes(state.region) ? state.region : from.region);
      else go('world');
    }
    state.routes = true;
    document.querySelector('#routes-toggle').setAttribute('aria-pressed', 'true');
    state.route = id;
    currentDetail = null;
    if (indexOverlay.matches) setIndex(false, index.contains(document.activeElement));
    renderPage();
  } else {
    state.route = null;
    const zone = state.catalog.zoneById.get(state.zone);
    const city = state.catalog.zoneById.get(state.city);
    currentDetail = kind === 'hub' ? zone?.hubs?.[Number(id)] :
      kind === 'landmark' ? city?.landmarks?.[Number(id)] :
      kind === 'stop' ? stops[id] : null;
    renderDetail();
    updateMap();
  }
}

function hitFrom(element) {
  return element?.closest?.('[data-action]');
}

function ascend(toWorlds = false) {
  const zone = state.catalog.zoneById.get(state.zone);
  const parentZone = zone?.chartParent || zone?.parentZone;
  if (state.zone === 'isle-of-dorn') go('world');
  else if (state.region === 'khaz-algar' && !state.zone && !state.city) go('zone', 'isle-of-dorn');
  else if (toWorlds) go('worlds');
  else if (state.city && state.zone) go('zone', state.zone);
  else if (parentZone) go('zone', parentZone);
  else if (state.city || state.zone) go('region', state.region);
  else if (state.region) {
    const region = state.catalog.regionById.get(state.region);
    const parent = region?.surfaceParent || region?.mapParent;
    if (region?.mapParentZone) go('zone', region.mapParentZone);
    else if (parent) go('region', parent);
    else go(region?.world && region.world !== 'azeroth' ? 'worlds' : 'world');
  }
  else if (!state.worlds) go('worlds');
  else return false;
  return true;
}

function clickAction(event) {
  const hit = hitFrom(event.target);
  if (!hit) {
    if (event.target.closest('a[data-atlas-route]')) followAtlasLink(event);
    return;
  }
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  activate(hit.dataset.action, hit.dataset.id, hit);
}

directory.addEventListener('click', event => {
  const exploreBtn = event.target.closest('[data-open-achievement]');
  if (exploreBtn) {
    achievementsUI.open(exploreBtn, exploreBtn.dataset.openAchievement);
    return;
  }
  clickAction(event);
});
travelPanel?.addEventListener('click', clickAction);
document.querySelector('.chart-links').addEventListener('click', clickAction);
detail.addEventListener('click', clickAction);
levelsToggle?.addEventListener('click', () => {
  state.zoneLevels = !state.zoneLevels;
  writeStorage(zoneLevelsPreference, state.zoneLevels ? 'on' : 'off');
  levelsToggle.setAttribute('aria-pressed', String(state.zoneLevels));
  renderPage();
});
for (const key of ['faction', 'hubs', 'capitals', 'routes', 'flights']) {
  const control = document.querySelector(`#${key}-toggle`);
  const property = key === 'faction' ? 'factions' : key;
  control.addEventListener('click', () => {
    state[property] = !state[property];
    control.setAttribute('aria-pressed', String(state[property]));
    if (key === 'hubs') mapShell.dataset.hubs = state.hubs ? 'on' : 'off';
    if (key === 'capitals') writeStorage(capitalsPreference, state.capitals ? 'on' : 'off');
    if (key === 'routes' && !state.routes) state.route = null;
    renderPage();
  });
}

for (const tab of document.querySelectorAll('[data-tab]')) {
  tab.addEventListener('click', () => {
    state.tab = tab.dataset.tab;
    for (const button of document.querySelectorAll('[data-tab]')) button.setAttribute('aria-pressed', String(button === tab));
    directory.scrollTop = 0;
    if (resourcesTabPane) resourcesTabPane.scrollTop = 0;
    renderDirectory();
  });
}

function patchLogoSrc(ev) {
  return `/src/patch-logo-${String(ev.patch).replace(/\./g, '-')}.webp`;
}

function timelineEventNode(ev) {
  const tip = `${ev.title} (Patch ${ev.patch} · ${ev.year}) — Click to relive launch event`;
  const href = atlasUrl(eventAtlasPath(ev));
  const card = `<span class="era-event-card" aria-hidden="true"><img class="era-event-logo" src="${patchLogoSrc(ev)}" alt="" loading="lazy" decoding="async" draggable="false" onerror="if(this.dataset.f){this.remove()}else{this.dataset.f=1;this.src='/src/era-logo-${escape(ev.expansionId)}.webp'}"><strong>${escape(ev.title)}</strong><small>Patch ${escape(ev.patch)} · ${escape(ev.year)}</small><em>Click to relive</em></span>`;
  return `<li class="era-event-stop"><a href="${escape(href)}" class="era-event-node" data-launch-event="${ev.id}" style="--ev-accent:${ev.accent || '#edc985'}" aria-label="${escape(tip)}"><span class="era-event-diamond" aria-hidden="true"></span><span class="era-event-badge">${escape(ev.patch)}</span>${card}</a></li>`;
}

const launchEventByExpansion = new Map(LAUNCH_EVENTS.map(ev => [ev.expansionId, ev]));
const patchEventsByExpansion = new Map();
for (const ev of PATCH_EVENTS) {
  if (!patchEventsByExpansion.has(ev.expansionId)) patchEventsByExpansion.set(ev.expansionId, []);
  patchEventsByExpansion.get(ev.expansionId).push(ev);
}
for (const list of patchEventsByExpansion.values()) list.sort((x, y) => Number.parseFloat(x.patch) - Number.parseFloat(y.patch));

timeline.innerHTML = expansions.map((expansion, index) => {
  const stopHtml = `<li class="era-stop${index === 0 ? ' era-stop--classic' : ''}">${timelineNode(expansion)}${index === 0 ?
    `<div class="era-fork" aria-label="${escape(label('Classic branch'))}">${timelineNode(foreverExpansion)}</div>` : ''}</li>`;
  const patchNodes = (patchEventsByExpansion.get(expansion.id) || []).map(timelineEventNode).join('');
  if (index === 0) {
    const aqEvent = launchEventByExpansion.get('classic');
    const classicPatches = [...(patchEventsByExpansion.get('classic') || []), ...(aqEvent ? [aqEvent] : [])]
      .sort((x, y) => Number.parseFloat(x.patch) - Number.parseFloat(y.patch));
    return stopHtml + classicPatches.map(timelineEventNode).join('');
  }
  const prePatch = launchEventByExpansion.get(expansion.id);
  return (prePatch ? timelineEventNode(prePatch) : '') + stopHtml + patchNodes;
}).join('');

function syncTimelineLaunchEventNodes(activeEventId) {
  for (const node of timeline.querySelectorAll('[data-launch-event]')) {
    const active = Boolean(activeEventId && node.dataset.launchEvent === activeEventId);
    if (active) node.setAttribute('aria-current', 'page');
    else node.removeAttribute('aria-current');
    node.toggleAttribute('data-active', active);
  }
}

const launchEventController = createLaunchEventController({
  container: mapShell,
  onChange(evState) {
    state.launchEvent = evState?.active
      ? {
        event: evState.event,
        eventId: evState.eventId,
        progress: evState.progress,
        phaseIndex: evState.phaseIndex,
        playing: evState.playing,
      }
      : null;
    syncTimelineLaunchEventNodes(evState?.active ? evState.eventId : null);
    if (typeof globe !== 'undefined') globe.refresh();
  },
  onFocusCamera({ focus }) {
    if (!focus || typeof globe === 'undefined') return;
    clearTimeout(eventWorldFocusTimer);
    // Switch charts before focusing phases that use their own regional map.
    const ev = launchEventController.getState().event;
    const switched = ev && switchEventWorld(ev, focus);
    if (focus.view === 'region' && !focus.zone) return;
    if (switched) {
      eventWorldFocusTimer = setTimeout(() => {
        if (!launchEventController.isActive()) return;
        const pt = resolveEventLocation(state.catalog, focus);
        if (pt) globe.focusChartPoint(pt, focus.scale || 1.75);
      }, 1100);
      return;
    }
    const pt = resolveEventLocation(state.catalog, focus);
    if (pt) globe.focusChartPoint(pt, focus.scale || 1.75);
  },
  onOpen3D(showcaseSlug, ev) {
    if (!showcaseSlug) return;
    launchEventController.pause();
    openInspect3DOverlay({
      showcaseSlug,
      title: label(ev?.title || showcaseSlug),
      subtitle: label(ev ? `Patch ${ev.patch} · ${ev.subtitle}` : ''),
      kicker: label('Launch Event · 3D'),
      lighting: 'fel',
    });
  },
  async onShare(ev) {
    const route = eventAtlasPath(ev);
    if (!route) return false;
    const url = new URL(atlasUrl(route), location.origin).href;
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
    return false;
  },
  onNavigate({ region, zone }) {
    launchEventController.close({ silent: true });
    state.launchEvent = null;
    syncTimelineLaunchEventNodes(null);
    if (zone && state.catalog.zoneById.has(zone)) go('zone', zone);
    else if (region && state.catalog.regionById.has(region)) go('region', region);
  },
  onClose() {
    state.launchEvent = null;
    syncTimelineLaunchEventNodes(null);
    const activeDest = socialDestination(atlasRoute());
    if (activeDest?.launchEventId) {
      replaceAtlasPath(currentMapRoute());
    }
    syncLaunchEventPageMeta();
    if (typeof globe !== 'undefined') globe.refresh();
  },
});

let eventWorldFocusTimer = 0;

/** Atlas path for the world or region map used by the event camera. */
function eventViewPath(ev, focus) {
  const edition = ev.expansionId === 'classic' ? 'classic' : 'retail';
  const expansion = expansionById.get(ev.expansionId) || state.expansion;
  const catalog = editions[edition];
  const zone = focus?.zone && catalog.zoneById.get(focus.zone);
  const region = catalog.regionById.get(zone ? zone.region : focus?.region);
  const useRegionMap = region && (focus?.view === 'region' || (region.world && region.world !== 'azeroth'));
  return useRegionMap
    ? pathFor('region', region.id, edition, expansion)
    : pathFor('world', undefined, edition, expansion);
}

/** Navigate to the right map for this focus when it differs from the current one. Returns true if it moved. */
function switchEventWorld(ev, focus) {
  const target = eventViewPath(ev, focus);
  if (currentMapRoute() === target) return false;
  readPath(true, target, false, { eventNavigation: true });
  return true;
}

function openLaunchEvent(eventId) {
  const ev = anyLaunchEventById(eventId);
  if (!ev) return;
  if (launchEventController.isActive() && launchEventController.getState().eventId === eventId) {
    launchEventController.close();
    return;
  }
  closeMonumentFocus({ restore: false, instant: true });
  if (audioTours.isOpen) audioTours.close?.();
  if (cinematic.active) cinematic.exit?.();
  const eventRoute = eventAtlasPath(ev);
  if (eventRoute && atlasRoute() !== eventRoute) {
    history.pushState({ atlasRoute: eventRoute }, '', atlasUrl(eventRoute, instanceFloorSearch(location.search)));
  }
  readPath(true, eventViewPath(ev, ev.phases?.[0]?.cameraFocus), false, { eventNavigation: true });
  launchEventController.open(eventId);
  syncLaunchEventPageMeta();
  if (indexOverlay.matches) setIndex(false);
}
function cinematicShots(expansion, first) {
  const edition = expansion.edition || 'retail';
  return tourStops(editions[edition], expansion, (kind, id) => pathFor(kind, id, edition, expansion),
    (id, place) => label(placeLore(id, place).lead || place?.subtitle || ''), first);
}

function waitForCinematicMap(loading, signal, timeoutMs = 13000) {
  return new Promise(resolve => {
    let frame;
    let settled = false;
    const timeout = setTimeout(() => finish(false), timeoutMs);
    function finish(ready) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      signal.removeEventListener('abort', abort);
      resolve(ready);
    }
    function abort() { finish(false); }
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve(loading).then(() => {
      if (settled) return;
      // The renderers install artwork before the animation frame that paints it.
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => finish(true)); });
    }, () => finish(false));
  });
}

const tourControls = document.querySelector('#cinematic-controls');
const tourPauseButton = tourControls.querySelector('[data-tour="pause"]');
const tourMusicButton = tourControls.querySelector('[data-tour="music"]');
const tourArtworkButton = tourControls.querySelector('[data-tour="artwork"]');
const tourModels3DButton = tourControls.querySelector('[data-tour="models3d"]');
updateSoundtrack.onStateChange?.(active => {
  tourMusicButton?.setAttribute('aria-pressed', String(active));
});
const cinematicStage = createCinematicStage(document.querySelector('#cinematic-stage'), {
  onStateChange(enabled) {
    tourArtworkButton?.setAttribute('aria-pressed', String(enabled));
  },
});
const cinematic3DStage = createCinematic3DStage(document.querySelector('#cinematic-3d-stage'), {
  onStateChange(enabled) {
    tourModels3DButton?.setAttribute('aria-pressed', String(enabled));
  },
  onInspect3D(modelInfo) {
    cinematic.setPaused(true);
    openInspect3DOverlay(modelInfo);
  },
});
function showCinematicArtwork(shot, { reducedMotion, paused }) {
  const candidates = resolveCinematicArtwork({
    shot,
    catalog: state.catalog,
    expansion: state.expansion,
    previousSrc: cinematicStage.currentSrc,
  }).map(entry => ({
    ...entry,
    title: entry.title ? label(entry.title) : '',
  }));
  cinematicStage.show(candidates, { duration: shot.duration, reducedMotion, paused });
  cinematic3DStage.show(shot, { expansion: state.expansion, paused });
}
if (activeLocale !== 'en' && tourPauseButton) {
  new MutationObserver(() => {
    const raw = tourPauseButton.textContent;
    if (raw !== 'Play' && raw !== 'Pause') return;
    const translated = label(raw, activeLocale);
    if (translated !== raw) tourPauseButton.textContent = translated;
  }).observe(tourPauseButton, { childList: true, characterData: true, subtree: true });
}
const cinematicTitle = document.querySelector('#cinematic-title');
const tourCaption = document.querySelector('#cinematic-caption');
const tourCaptionBox = document.querySelector('.tour-caption');
const tourChapter = document.querySelector('#cinematic-chapter');
const tourTransition = document.querySelector('.tour-fade');
const fadeDuration = 500;
const tourEras = document.querySelector('#cinematic-eras');
let cinematicOrigin;
let hasTourFrame;
let lastTourShot;
let tourFade;

function syncTourEraLabel() {
  if (!state.expansion) return;
  tourEras.textContent = `${label(state.expansion.name)} · ${state.expansion.year}`;
}

function showTourEras(open) {
  workspace.toggleAttribute('data-tour-eras', open);
  tourEras.setAttribute('aria-expanded', open);
  if (cinematic.active) cinematic.wakeControls();
}
tourEras.addEventListener('click', () => showTourEras(!workspace.hasAttribute('data-tour-eras')));

async function fadeTourFrame(opacity) {
  const fade = tourFade = tourTransition.animate({ opacity },
    { duration: fadeDuration, easing: 'ease-in-out', fill: 'forwards' });
  await fade.finished.catch(() => {});
  if (tourFade !== fade) return;
  tourTransition.style.opacity = opacity;
  tourFade = undefined;
  fade.cancel();
}

function stopTourDrift() {
  globe.stopCinematicDrift();
  worldsScene.stopCinematicDrift();
}

const cinematic = createCinematicMode({
  shell: workspace,
  controls: tourControls,
  onStart() {
    window.wowcosmosTrack?.('cinematic_mode_start', { expansion: state.expansion?.id });
    closeMapTourMenu();
    audioTours.stop();
    cinematicOrigin = { hash: atlasRoute(), view: globe.captureView(), worldsView: worldsScene.captureView(),
      directoryTop: directory.scrollTop, lore: !lorePanel.hidden, tab: state.tab };
    if (worldHandoff) clearWorldHandoff();
    state.cinematic = true;
    closeInstanceHub();
    renderInstancesFilter();
    renderInstanceFloorBar();
    celestialSightings.setSuppressed(true);
    globe.refresh();
    cinematicStage.clear();
    cinematic3DStage.clear();
    tourArtworkButton?.setAttribute('aria-pressed', String(cinematicStage.enabled));
    tourModels3DButton?.setAttribute('aria-pressed', String(cinematic3DStage.enabled));
    updateSoundtrack(true, { cinematic: true });
    share.close();
    state.layoutEditing = false;
    mapShell.inert = true;
    hasTourFrame = false;
    lastTourShot = undefined;
    tourCaptionBox?.removeAttribute('data-swapping');
    cinematicTitle.textContent = '';
    tourChapter.textContent = '';
    tourCaption.textContent = '';
    syncTourEraLabel();
  },
  onPause(paused) {
    globe.pauseCinematic(paused);
    worldsScene.pauseCinematic(paused);
    cinematicStage.setPaused(paused);
    cinematic3DStage.setPaused(paused);
  },
  onEraStep(direction, { fromBoundary } = {}) {
    const nextEra = adjacentExpansion(state.expansion, direction);
    showTourEras(false);
    cinematic.select(cinematicShots(nextEra), fromBoundary && direction < 0 ? -1 : 0);
    return true;
  },
  onMusicToggle() {
    updateSoundtrack.toggle?.();
  },
  onArtworkToggle() {
    cinematicStage.toggle();
  },
  onModels3DToggle() {
    cinematic3DStage.toggle();
  },
  onStop(explore) {
    const origin = cinematicOrigin;
    cinematicOrigin = undefined;
    lastTourShot = undefined;
    tourFade?.cancel();
    tourFade = undefined;
    tourTransition.style.opacity = '';
    tourCaptionBox?.removeAttribute('data-swapping');
    cinematicStage.clear();
    cinematic3DStage.clear();
    stopTourDrift();
    showTourEras(false);
    state.cinematic = false;
    celestialSightings.setSuppressed(Boolean(state.audioTour?.tour));
    mapShell.inert = false;
    if (explore) {
      const view = globe.captureView();
      if (atlasRoute() !== explore.path) history.pushState({ atlasRoute: explore.path }, '', atlasNavigationUrl(explore.path, instanceFloorSearch(location.search)));
      readPath(true, atlasRoute(), true);
      globe.restoreView(view);
      focusPlaceLore();
    } else {
      readPath(true, atlasRoute(), true);
      if (atlasRoute() === origin.hash) {
        globe.restoreView(origin.view);
        worldsScene.restoreView(origin.worldsView);
        state.tab = origin.tab;
        renderDirectory();
        directory.scrollTop = origin.directoryTop;
        setPlaceLore(origin.lore, false);
      }
    }
  },
  async playShot(shot, { index, count, reducedMotion, signal, shown, paused }) {
    if (tourFade) await tourFade.finished.catch(() => {});
    if (signal.aborted) return;
    const prevKey = cinematicSurfaceKey(lastTourShot, displayMapRegion);
    const nextKey = cinematicSurfaceKey(shot, displayMapRegion);
    const sameEdition = (expansionById.get(lastTourShot?.expansionId)?.edition || 'retail') ===
      (expansionById.get(shot.expansionId)?.edition || 'retail');
    const canGlide = Boolean(
      hasTourFrame && !reducedMotion && lastTourShot && sameEdition &&
      prevKey === nextKey && !nextKey.startsWith('standalone:') && nextKey !== 'worlds' &&
      tourTransition.style.opacity !== '1',
    );
    if (canGlide) {
      tourCaptionBox?.setAttribute('data-swapping', '');
      const loading = readPath(true, shot.path, 'glide');
      const ready = await waitForCinematicMap(loading, signal);
      if (signal.aborted) return;
      const region = state.catalog.regionById.get(state.region);
      const place = currentPlace();
      const { point, scale } = region ? focusFor(region, place) : { point: null, scale: 1 };
      if (ready && point && shot.kind !== 'worlds' && shot.kind !== 'world') {
        const detail = globe.cinematicDetail(point, scale, shot, { stage: true });
        if (detail) await waitForCinematicMap(detail, signal, 4500);
        if (signal.aborted) return;
      }
      syncTourEraLabel();
      tourChapter.textContent = uiFmt('tourChapter', (era, n, total) => `${era} · ${n} of ${total}`, label(state.expansion.name), index + 1, count);
      cinematicTitle.textContent = label(shot.name);
      tourCaption.textContent = label(shot.caption);
      tourCaptionBox?.removeAttribute('data-swapping');
      if (ready) {
        globe.cinematicGlide(point, scale, shot, shot.duration + 160, paused());
      }
      showCinematicArtwork(shot, { reducedMotion, paused: paused() });
      lastTourShot = shot;
      hasTourFrame = true;
      if (!signal.aborted) shown();
      return;
    }
    if (!reducedMotion && hasTourFrame && tourTransition.style.opacity !== '1') {
      // Keep the outgoing renderer live until the scene is fully covered.
      cinematicStage.fadeOut();
      cinematic3DStage.fadeOut();
      await fadeTourFrame(1);
      if (signal.aborted) return;
    }
    stopTourDrift();
    if (shot.kind === 'worlds') worldsScene.frameCinematic(shot.skyAngle);
    const loading = readPath(true, shot.path, true);
    const ready = await waitForCinematicMap(loading, signal);
    if (signal.aborted) return;
    if (ready && shot.kind !== 'worlds' && shot.kind !== 'world') {
      const detail = globe.cinematicDetail();
      if (detail) await waitForCinematicMap(detail, signal, 5000);
      if (signal.aborted) return;
    }
    syncTourEraLabel();
    tourChapter.textContent = uiFmt('tourChapter', (era, n, total) => `${era} · ${n} of ${total}`, label(state.expansion.name), index + 1, count);
    cinematicTitle.textContent = label(shot.name);
    tourCaption.textContent = label(shot.caption);
    if (ready && !reducedMotion) {
      const duration = shot.duration + 2 * fadeDuration + 100;
      if (state.worlds) worldsScene.cinematicDrift(shot, duration, paused());
      else globe.cinematicDrift(shot, duration, paused());
    }
    lastTourShot = shot;
    hasTourFrame = true;
    if (tourTransition.style.opacity === '1') await fadeTourFrame(0);
    if (!signal.aborted) {
      showCinematicArtwork(shot, { reducedMotion, paused: paused() });
      shown();
    }
  },
});
document.querySelector('#cinematic-open').addEventListener('click', () =>
  cinematic.start(cinematicShots(state.expansion, currentPlace()?.id || (state.worlds ? 'worlds' : 'azeroth'))));

function followAtlasLink(event) {
  const link = event.target.closest('a');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (cinematic.active && link.dataset.era) {
    showTourEras(false);
    cinematic.select(cinematicShots(expansionById.get(link.dataset.era)));
    tourEras.focus({ preventScroll: true });
  }
  else followPath(link.dataset.atlasRoute || '');
}
function placeEventCard(event) {
  const node = event.target.closest?.('.era-event-node');
  const card = node?.querySelector('.era-event-card');
  if (!card) return;
  const rect = node.getBoundingClientRect();
  const half = 95;
  const x = Math.min(Math.max(rect.left + rect.width / 2, half + 8), window.innerWidth - half - 8);
  card.style.setProperty('--card-x', `${x}px`);
  card.style.setProperty('--card-bottom', `${window.innerHeight - rect.top + 6}px`);
}
timeline.addEventListener('pointerover', placeEventCard);
timeline.addEventListener('focusin', placeEventCard);
timeline.addEventListener('click', event => {
  const eventBtn = event.target.closest('[data-launch-event]');
  if (eventBtn) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openLaunchEvent(eventBtn.dataset.launchEvent);
    return;
  }
  if (launchEventController.isActive()) launchEventController.close({ silent: true });
  followAtlasLink(event);
});
document.querySelector('#breadcrumbs').addEventListener('click', event => {
  if (event.target.closest('a[data-atlas-route]')) followAtlasLink(event);
});
locationLoreElement.addEventListener('click', event => {
  if (event.target.closest('a[data-atlas-route]')) followAtlasLink(event);
});
let parkedAtlasLoreArticle = null;

function closeAtlasLoreIndex(restoreFocus = true) {
  const wasGuide = atlasLoreIndex.hasAttribute('data-instance-open');
  atlasLoreIndex.setAttribute('hidden', 'until-found');
  atlasLoreIndex.removeAttribute('data-instance-open');
  atlasLoreIndex.removeAttribute('role');
  atlasLoreIndex.removeAttribute('aria-modal');
  atlasLoreIndex.removeAttribute('aria-labelledby');
  delete atlasLoreIndex.dataset.findRevealed;
  const dynamicGuide = atlasLoreIndex.querySelector('[data-dynamic-instance-guide]');
  if (dynamicGuide) {
    if (parkedAtlasLoreArticle) dynamicGuide.replaceWith(parkedAtlasLoreArticle);
    else dynamicGuide.remove();
    parkedAtlasLoreArticle = null;
  }
  if (restoreFocus && wasGuide) instanceGuideButton?.focus({ preventScroll: true });
}

instanceGuideButton?.addEventListener('click', async () => {
  if (!atlasLoreIndex || atlasLoreIndex.hasAttribute('data-instance-open')) return;
  const route = atlasRoute();
  const staticOverview = atlasLoreIndex.querySelector('#instance-overview');
  if (staticOverview?.dataset.instanceRoute !== route) {
    try {
      const { instanceOverview, renderInstanceOverview } = await import('./instance-overview.js');
      if (route !== atlasRoute() || atlasLoreIndex.hasAttribute('data-instance-open')) return;
      const stack = currentInstanceStack();
      if (!stack?.instance) return;
      const entry = socialDestination(shareHash());
      const overview = instanceOverview(entry, locationLore(entry, activeLocale), activeLocale, stack.floors);
      if (!overview || overview.instanceId !== stack.instance.id) {
        openLocationLore();
        return;
      }
      const article = document.createElement('article');
      article.className = 'atlas-lore-index-article';
      article.dataset.dynamicInstanceGuide = '';
      article.innerHTML = renderInstanceOverview(overview, activeLocale);
      const content = atlasLoreIndex.querySelector('.atlas-lore-index-inner');
      parkedAtlasLoreArticle = content.querySelector('.atlas-lore-index-article');
      parkedAtlasLoreArticle?.remove();
      content.append(article);
    } catch {
      if (route === atlasRoute()) openLocationLore();
      return;
    }
  }
  atlasLoreIndex.dataset.instanceOpen = '';
  atlasLoreIndex.setAttribute('role', 'dialog');
  atlasLoreIndex.setAttribute('aria-modal', 'true');
  if (atlasLoreIndex.querySelector('#instance-overview-title')) {
    atlasLoreIndex.setAttribute('aria-labelledby', 'instance-overview-title');
  }
  atlasLoreIndex.removeAttribute('hidden');
  atlasLoreIndex.scrollTop = 0;
  atlasLoreIndex.querySelector('.atlas-lore-index-close')?.focus({ preventScroll: true });
});

if (atlasLoreIndex) {
  atlasLoreIndex.addEventListener('beforematch', () => {
    atlasLoreIndex.dataset.findRevealed = 'true';
  });
  atlasLoreIndex.querySelector('.atlas-lore-index-close')?.addEventListener('click', () => closeAtlasLoreIndex());
  atlasLoreIndex.addEventListener('click', event => {
    if (event.target === atlasLoreIndex) {
      closeAtlasLoreIndex();
      return;
    }
    if (event.target.closest('[data-instance-open-floor-atlas]')) {
      closeAtlasLoreIndex(false);
      instanceStackButton?.focus({ preventScroll: true });
      openCurrentInstanceStack();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const sectionHref = event.target.closest('.instance-guide-contents a')?.getAttribute('href');
    const section = sectionHref && atlasLoreIndex.querySelector(sectionHref);
    if (section) {
      event.preventDefault();
      section.scrollIntoView({ block: 'start' });
      return;
    }
    const floorLink = event.target.closest('a[data-instance-floor-link]');
    const floor = floorLink && currentInstanceStack()?.floors.find(candidate =>
      String(candidate.floor) === floorLink.dataset.instanceFloorLink);
    if (floor && atlasLoreIndex.hasAttribute('data-instance-open')) {
      event.preventDefault();
      closeAtlasLoreIndex(false);
      const bossId = floorLink.dataset.instanceBossLink || null;
      showInstanceFloor(floor, { bossId });
      if (bossId) {
        if (state.tab !== 'places') index.querySelector('[data-tab="places"]')?.click();
        setIndex(true);
        instanceSidebar.querySelector('[data-instance-sidebar-boss][aria-current="true"]')?.focus({ preventScroll: true });
      } else {
        instanceStackButton?.focus({ preventScroll: true });
      }
      return;
    }
    if (event.target.closest('a[data-atlas-route]')) {
      closeAtlasLoreIndex(false);
      followAtlasLink(event);
    }
  });
  atlasLoreIndex.addEventListener('keydown', event => {
    if (event.key !== 'Tab' || !atlasLoreIndex.hasAttribute('data-instance-open')) return;
    const items = [...atlasLoreIndex.querySelectorAll('a[href], button:not(:disabled)')]
      .filter(item => item.getClientRects().length > 0);
    const first = items[0];
    const last = items.at(-1);
    if (event.shiftKey && event.target === first && last) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && event.target === last && first) {
      event.preventDefault();
      first.focus();
    }
  });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !atlasLoreIndex.hasAttribute('hidden')) closeAtlasLoreIndex();
  });
}
timelineScroll.addEventListener('scroll', updateTimelineControls, { passive: true });
new ResizeObserver(updateTimelineControls).observe(timelineScroll);
earlierEras.addEventListener('click', () => moveTimeline(-1));
laterEras.addEventListener('click', () => moveTimeline(1));
const earthControlsHost = document.querySelector('#earth-controls-host');
const earthControlsStatus = document.querySelector('#earth-controls-status');
const streetViewDialog = document.querySelector('#streetview-dialog');
let streetViewCatalog = {
  nodes: FALLBACK_STREETVIEW_CATALOG,
  roads: deriveStreetViewRoads(FALLBACK_STREETVIEW_CATALOG),
  nodeById: new Map(FALLBACK_STREETVIEW_CATALOG.map(n => [n.id, n])),
};
let streetViewCatalogPromise = null;
let preserveStreetViewUrl = false;
function ensureStreetViewCatalog() {
  if (!streetViewCatalogPromise) {
    const pending = loadStreetViewCatalog().then(cat => {
      if (cat.incomplete && streetViewCatalogPromise === pending) streetViewCatalogPromise = null;
      if (cat.source === 'fallback' && streetViewCatalog.source === 'merged') return streetViewCatalog;
      streetViewCatalog = cat;
      return cat;
    }, () => {
      if (streetViewCatalogPromise === pending) streetViewCatalogPromise = null;
      return streetViewCatalog;
    });
    streetViewCatalogPromise = pending;
  }
  return streetViewCatalogPromise;
}

function instanceMapChart() {
  return activeInstanceChart(state, { includeOverview: true });
}

function openCurrentInstanceStreetView() {
  const entry = resolveInstanceStreetViewEntry(instanceMapChart(), state);
  if (entry) return openInstanceStreetView(entry);
}

function syncInstanceEarthControls() {
  const chart = instanceMapChart();
  const hasStreetView = Boolean(resolveInstanceStreetViewEntry(chart, state));
  if (chart || state.worlds) pegmanController?.exitAllModes();
  earthControls?.update({
    flightSimHidden: Boolean(chart),
    pegmanHidden: Boolean(chart) && !hasStreetView,
    pegmanOpensDialog: hasStreetView,
  });
}

async function openInstanceStreetView(entry) {
  const route = atlasRoute();
  const request = ++streetViewRequest;
  await waitForAtlasArtwork(ensureStreetViewCatalog());
  if (request !== streetViewRequest || route !== atlasRoute()) return;
  streetViewViewer.open(resolveAnyStreetViewEntry(entry.id, streetViewCatalog) || entry, { navMode: 'walk' });
}

function syncStreetViewUrl(node = null) {
  const spot = node?.isLive3dDrop ? encodeStreetView3DParam({
    ...node, yawDeg: node.defaultYawDeg, worldZ: node.fixedEyeZ,
  }) : null;
  const search = streetViewSearch(location.search, node?.id, spot);
  if (search === location.search) return;
  try {
    history.replaceState(history.state, '', location.pathname + search + location.hash);
  } catch { /* Browsing still works when history writes are restricted. */ }
  updateLanguageSwitchers(atlasRoute());
}

const streetViewCoverage = createStreetViewCoverageLayer({ container: globeElement });
const streetViewViewer = createStreetViewViewer({
  dialog: streetViewDialog,
  getNodes: () => {
    const activeRegion = state.catalog?.regionById?.get(state.region);
    const activeWorld = activeRegion?.world || 'azeroth';
    return streetViewCatalog.nodes.filter(n => {
      const nodeWorld = STREETVIEW_REGIONS[n.regionId]?.world || 'azeroth';
      return nodeWorld === activeWorld;
    });
  },
  onOpenLore: node => {
    if (!node) return;
    streetViewViewer.close();
    // The dialog's native close event runs after this navigation.
    syncStreetViewUrl();
    if (node.zoneId && state.catalog.zoneById.has(node.zoneId)) {
      activate('zone', node.zoneId);
    } else if (node.regionId && state.catalog.regionById.has(node.regionId)) {
      activate('region', node.regionId);
    }
    setTimeout(() => setPlaceLore(true), 140);
  },
  onNodeChange: syncStreetViewUrl,
  onClose() {
    if (preserveStreetViewUrl) return;
    ++streetViewRequest;
    syncStreetViewUrl();
  },
});

let pegmanController = null;
let flightSimInstance = null;
let flightSimModulePromise = null;
let flightSimRestoreIndex = false;

const FLIGHT_SIM_WORLDS = new Set(['azeroth', 'outland', 'draenor', 'mardum', 'argus']);
const FLIGHT_WORLD_TO_SPACE_SYSTEM = Object.freeze({
  azeroth: 'azeroth-system',
  outland: 'outland-nether',
  draenor: 'draenor-system',
  argus: 'argus-system',
  mardum: 'mardum-front',
});

async function openFlightSimulator({ autoStart = false, shipId = '', entryMode = '', bodyId = '', systemId = '', cameraMode = '' } = {}) {
  // Core 5 Atlas worlds (Azeroth, Outland, Draenor, Mardum, Argus) drive the live Atlas CASC globe/crust;
  // all other 56 cosmic worlds/moons/citadels from Space Sim render directly in Flight Mode's 3D planetary engine!
  const requestedWorld = String(bodyId || '').trim().toLowerCase();
  const isCoreAtlasWorld = requestedWorld ? FLIGHT_SIM_WORLDS.has(requestedWorld) : false;
  const activeRegion = state.catalog?.regionById?.get(state.region);
  const currentWorld = activeRegion?.world || (state.region === 'argus' ? 'argus' : 'azeroth');
  let resolvedWorld = currentWorld;
  if (requestedWorld && isCoreAtlasWorld) {
    if (requestedWorld !== currentWorld || state.worlds) {
      if (requestedWorld === 'azeroth') {
        activate('world', 'azeroth');
      } else if (state.catalog?.regionById?.has(requestedWorld)) {
        go('region', requestedWorld);
      }
    }
    resolvedWorld = requestedWorld;
  } else if (requestedWorld && !isCoreAtlasWorld) {
    // Cosmic planetary body (e.g. Elunaria, Xoroth, K'aresh, White Lady, Aurinor, Seat of the Pantheon):
    // pass the exact cosmic bodyId straight through to Flight Mode without flashing the Worlds star-chart.
    resolvedWorld = requestedWorld;
  } else {
    const supportedWorld = !state.worlds && FLIGHT_SIM_WORLDS.has(currentWorld) && !activeRegion?.standaloneChart;
    if (!supportedWorld) {
      activate('world', 'azeroth');
      resolvedWorld = 'azeroth';
    }
  }

  if (!flightSimInstance) {
    flightSimModulePromise ??= import('./flight-sim.js');
    const mod = await flightSimModulePromise;
    flightSimInstance = mod.createAzerothFlightSim({
      globe,
      hostElement: globeElement,
      onSelectWorld: worldId => {
        if (!worldId || worldId === 'azeroth') {
          const curReg = state.catalog?.regionById?.get(state.region);
          if (state.worlds || (curReg && curReg.world && curReg.world !== 'azeroth') || state.region === 'argus') {
            go('world', 'azeroth');
          }
          return;
        }
        if (state.catalog?.regionById?.has(worldId)) {
          go('region', worldId);
        } else {
          followPath(pathFor('region', worldId, 'retail', expansionById.get('midnight')));
        }
      },
      onLaunchSpaceSim: (vehicle, context = {}) => {
        const curReg = state.catalog?.regionById?.get(state.region);
        const detectedWorld = String(
          context?.bodyId
          || globe?.getEarthPose?.()?.worldId
          || curReg?.world
          || (state.region === 'argus' ? 'argus' : 'azeroth'),
        ).trim().toLowerCase();
        const bodyParam = detectedWorld || 'azeroth';
        const systemParam = String(context?.systemId || FLIGHT_WORLD_TO_SPACE_SYSTEM[bodyParam] || 'azeroth-system');
        const params = new URLSearchParams();
        if (vehicle?.kind === 'starship' && vehicle?.id) {
          params.set('ship', vehicle.id);
        }
        params.set('fromOrbit', '1');
        params.set('body', bodyParam);
        params.set('system', systemParam);
        if (context?.cameraMode === 'first' || context?.cameraMode === 'third') {
          params.set('cam', context.cameraMode);
        }
        location.href = `${localizePath('/space/', activeLocale)}?${params.toString()}`;
      },
      onActiveChange: isActive => {
        state.flightSim = Boolean(isActive);
        earthControls?.update({ flightSimActive: Boolean(isActive) });
        if (isActive) {
          flightSimRestoreIndex = !index.hidden && !indexOverlay.matches;
          setPlaceLore(false, false);
          if (!index.hidden) setIndex(false, false);
          workspace.dataset.flightSim = 'true';
        } else {
          delete workspace.dataset.flightSim;
          delete document.documentElement.dataset.flightLaunching;
          delete document.documentElement.dataset.flightEntry;
          if (flightSimRestoreIndex) {
            flightSimRestoreIndex = false;
            setIndex(true, false);
          }
          globe.refresh(false);
        }
      },
    });
  }

  if (autoStart) {
    await flightSimInstance.open({
      autoStart: true,
      shipId,
      entryMode: entryMode || 'orbital',
      bodyId: resolvedWorld,
      systemId,
      cameraMode,
    });
  } else if (flightSimInstance.isActive()) {
    flightSimInstance.openHangar();
  } else {
    flightSimInstance.open();
  }
}

const earthControls = earthControlsHost ? createEarthControls({
  container: earthControlsHost,
  statusEl: earthControlsStatus,
  onPlayGuesser: () => {
    location.href = localizePath(playPath, activeLocale);
  },
  onFlightSim: () => {
    openFlightSimulator().catch(() => {
      earthControls?.update({ flightSimActive: false });
    });
  },
  onPegmanPointerDown: event => {
    ensureStreetViewCatalog().then(() => pegmanController?.renderCoverage?.());
    pegmanController?.startDragFromButton(event);
  },
  onPegmanToggle: () => {
    ensureStreetViewCatalog().then(() => pegmanController?.renderCoverage?.());
    pegmanController?.toggleCoverageMode();
  },
  onPegmanOpen: openCurrentInstanceStreetView,
  onRecenter: () => updateMap(true),
  onToggle3D: () => {
    const active = globe.toggle3D();
    earthControls.update({ ...globe.getEarthPose(), is3D: active });
  },
  onToggleBasemap: mode => {
    const applied = globe.setBasemap(mode);
    earthControls.update({ ...globe.getEarthPose(), basemap: applied });
  },
  onResetNorth: opts => {
    globe.resetNorth(Boolean(typeof opts === 'object' ? opts?.resetTilt : opts));
  },
  onOrbitBearing: opts => {
    globe.orbitBy(typeof opts === 'object' ? opts?.deltaRad : opts, 0);
  },
  onZoomIn: () => globe.zoom(1.22),
  onZoomOut: () => globe.zoom(.82),
}) : null;

if (earthControls?.buttons?.guesser) {
  earthControls.buttons.guesser.innerHTML =
    '<img class="earth-icon earth-icon--guesser-emblem" src="/src/wowguesser-emblem.webp" alt="" width="28" height="28" decoding="async">';
}

if (earthControls?.buttons?.flightSim) {
  earthControls.buttons.flightSim.innerHTML =
    '<img class="earth-icon earth-icon--flight-emblem" src="/src/flight-sim-emblem.webp" alt="" width="28" height="28" decoding="async">';
}

if (earthControls?.buttons?.pegman) {
  earthControls.buttons.pegman.innerHTML =
    createWayfarerPegmanSvg({ dangling: false }) +
    createWayfarerPegmanSvg({ emptyDock: true });
}

pegmanController = createPegmanController({
  globeElement,
  coverageLayer: streetViewCoverage,
  buttonElement: earthControls?.buttons?.pegman || null,
  getNodes: () => {
    const activeRegion = state.catalog?.regionById?.get(state.region);
    const activeWorld = activeRegion?.world || 'azeroth';
    return streetViewCatalog.nodes.filter(n => {
      const nodeWorld = STREETVIEW_REGIONS[n.regionId]?.world || 'azeroth';
      return nodeWorld === activeWorld;
    });
  },
  getRoads: () => streetViewCatalog.roads,
  getLandShapes: () => globe.getStreetViewLandShapes(),
  getProjector: () => (u, v, node) => globe.projectWorldUv(u, v, node),
  getViewport: () => globe.getEarthPose(),
  getActiveEra: () => state.expansion?.id || 'midnight',
  resolveAnywhereDrop: (clientX, clientY) => instanceMapChart() ? null : globe.resolveCascDropAtScreen(clientX, clientY),
  onEnterStreetView: (node, { dive = false } = {}) => {
    if (!node || instanceMapChart()) return;
    const origin = atlasRoute();
    const request = ++streetViewRequest;
    const current = () => request === streetViewRequest && atlasRoute() === origin;
    waitForAtlasArtwork(ensureStreetViewCatalog()).then(() => {
      if (!current()) return;
      // Let the release gesture finish before opening the light-dismissible dialog.
      const openNow = () => requestAnimationFrame(() => {
        if (current()) streetViewViewer.open(streetViewCatalog.nodeById.get(node.id) || node);
      });
      if (dive && Array.isArray(node.worldUv)) {
        globe.diveToWorldUv(node.worldUv[0], node.worldUv[1], openNow, node);
      } else {
        openNow();
      }
    });
  },
  onModeChange: ({ mode }) => {
    earthControls?.update({ pegmanActive: mode !== 'idle' });
  },
});

globe.subscribeFrame(pose => {
  earthControls?.update({
    tilt: pose.tilt,
    bearing: pose.bearing,
    scale: pose.scale,
    supports3D: pose.can3D,
    supportsBasemap: pose.canBasemap,
    is3D: (pose.tilt || 0) > 0.08,
    basemap: pose.basemap,
  });
  if (pegmanController?.isActive?.()) {
    pegmanController.renderCoverage();
  }
});

// Preload Street View manifest lazily after first paint so Pegman pickup is instant.
if (typeof requestIdleCallback === 'function') {
  requestIdleCallback(() => ensureStreetViewCatalog(), { timeout: 2500 });
} else {
  setTimeout(() => ensureStreetViewCatalog(), 1200);
}

// Check for `?sv=<nodeId>[&yaw=&pitch=&fov=]` or `?sv3d=<regionId>,<worldX>,<worldY>[,<yaw>[,<pitch>[,<z>[,<fov>[,<mode>]]]]]` deep-link.
function restoreStreetView() {
  const request = ++streetViewRequest;
  const params = new URLSearchParams(location.search);
  const initialSvId = params.get('sv');
  const initialSv3d = params.get('sv3d');
  const chart = instanceMapChart();
  if (chart && (params.has('sv') || params.has('sv3d'))) {
    const entrance = resolveInstanceStreetViewEntry(chart, state);
    if (!entrance || entrance.id !== initialSvId) {
      streetViewViewer.close();
      syncStreetViewUrl();
      return;
    }
    if (params.has('sv3d')) syncStreetViewUrl(entrance);
  }
  if (!chart && initialSv3d) {
    const parsed = decodeStreetView3DParam(initialSv3d);
    if (parsed) {
      const { regionId, reg, worldX, worldY, yawDeg, pitchDeg, worldZ, fov, navMode } = parsed;
      streetViewViewer.open({
        id: `live3d-${regionId}-${Math.round(worldX)}-${Math.round(worldY)}`,
        isLive3dDrop: true,
        hasLivePano: false,
        regionId,
        name: reg.name,
        subzone: 'Live 3D CASC',
        worldPos: [worldX, worldY, worldZ ?? 0],
        worldX,
        worldY,
        fixedEyeZ: worldZ,
        mapDir: reg.mapDir,
        wdtFid: reg.wdtFid,
        atmosphere: inferAtmosphereForPoint(regionId, worldX, worldY),
        defaultYawDeg: yawDeg,
        pitchDeg,
        fov,
        navMode,
        loreSnippet: `Live 3D exploration in ${reg.name}. Click ground to walk, use WASD, or press F to fly freely.`,
        eraMask: [state.expansion?.id || 'midnight'],
        links: [],
      }, {
        mode: 'live3d',
        initialYawDeg: yawDeg,
        initialPitchDeg: pitchDeg,
        initialFov: fov ?? undefined,
        navMode,
      });
      return;
    }
  }
  if (!initialSvId) {
    streetViewViewer.close();
    return;
  }

  const openPano = () => {
    const current = new URLSearchParams(location.search);
    if (request !== streetViewRequest || current.get('sv') !== initialSvId || (!chart && current.get('sv3d') !== initialSv3d)) return;
    const node = resolveAnyStreetViewEntry(initialSvId, streetViewCatalog);
    const options = streetViewPanoOptions(current);
    if (chart) options.navMode = 'walk';
    if (node) streetViewViewer.open(node, options);
    else streetViewViewer.close();
  };

  const immediateNode = resolveAnyStreetViewEntry(initialSvId, streetViewCatalog);
  if (!immediateNode && streetViewViewer.isOpen()) {
    // Close the previous view while this entry's catalog lookup is pending.
    preserveStreetViewUrl = true;
    try {
      streetViewViewer.close();
    } finally {
      preserveStreetViewUrl = false;
    }
  }
  const loading = ensureStreetViewCatalog();
  if (immediateNode?.hasLivePano) {
    openPano();
  } else {
    const ready = immediateNode ? waitForAtlasArtwork(loading) : loading;
    ready.then(openPano, openPano);
  }
}

window.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.target?.closest?.('input, textarea, select, [contenteditable]')) return;
  if (document.querySelector('dialog[open]') || state.worlds || state.cinematic || state.audioTour?.tour || state.flightSim) return;
  const step = event.shiftKey ? 0.26 : 0.09;
  if (event.key === 'f' || event.key === 'F') {
    if (instanceMapChart()) return;
    event.preventDefault();
    openFlightSimulator().catch(() => {});
  } else if (event.key === 'n' || event.key === 'N') {
    globe.resetNorth(false);
  } else if (event.key === 'q' || event.key === 'Q') {
    globe.orbitBy(-step, 0);
  } else if (event.key === 'e' || event.key === 'E') {
    globe.orbitBy(step, 0);
  } else if (event.shiftKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
    event.preventDefault();
    globe.orbitBy(0, event.key === 'ArrowUp' ? 0.1 : -0.1);
  } else if (event.shiftKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
    event.preventDefault();
    globe.orbitBy(event.key === 'ArrowLeft' ? -0.1 : 0.1, 0);
  } else if (event.key === '3') {
    globe.toggle3D();
  } else if (event.key === 'v' || event.key === 'V') {
    if (instanceMapChart()) {
      openCurrentInstanceStreetView();
    } else {
      ensureStreetViewCatalog().then(() => pegmanController?.renderCoverage());
      pegmanController?.toggleCoverageMode();
    }
  }
});
indexOpen.addEventListener('click', () => setIndex(true, true));
indexClose.addEventListener('click', () => setIndex(false, true));
mobileDirectory.addEventListener('click', () => {
  closeAtlasOverflow();
  setIndex(true, true);
});
atlasOverflow.addEventListener('click', event => {
  if (event.target.closest('[aria-haspopup="dialog"]')) closeAtlasOverflow();
}, { capture: true });
indexOverlay.addEventListener('change', () => {
  if (isPopoverOpen(atlasOverflow)) atlasOverflow.hidePopover?.();
  setIndex(!indexOverlay.matches, index.contains(document.activeElement));
});
window.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.isComposing) return;
  if (event.key === 'Escape' && !document.querySelector('dialog[open]') && activeMonumentFocus) {
    event.preventDefault();
    closeMonumentFocus({ restore: true });
    return;
  }
  if (event.key === 'Escape' && !document.querySelector('dialog[open]') && indexOverlay.matches && !index.hidden) setIndex(false, index.contains(document.activeElement));
});
function restoreQuestLink() {
  const params = new URLSearchParams(location.search);
  const url = location.href;
  const mapIsAvailable = state.region && !state.audioTour?.tour && !activeInstanceChart(state);
  const otherOverlay = params.has('sv') || params.has('sv3d') || params.get('flight') === '1' || params.get('hunt') === '1';
  const questId = mapIsAvailable && !otherOverlay ? questIdFromSearch(params) : null;
  gatheringUI?.restoreLinkedQuest(questId, () => location.href === url && !state.cinematic && !state.audioTour?.tour);
}

function clearInvalidTourUrl() {
  if (!new URLSearchParams(location.search).has('tour')) return;
  const search = tourSearch(location.search);
  history.replaceState(history.state, '', location.pathname + search + location.hash);
}

function readBrowserHistory() {
  if (cinematic.active) {
    cinematic.stop();
    // onStop restores the ordinary map. Deep-linked overlays still need restoring.
    if (!new URLSearchParams(location.search).has('tour')) {
      restoreStreetView();
      return;
    }
  }
  const params = new URLSearchParams(location.search);
  const tourId = params.get('tour');
  if (tourId) {
    audioTourBasePathname = location.pathname;
    if (audioTours.startTour(tourId, params.get('stop') || null, {
      autoplay: params.get('autoplay') !== '0',
      fromDeepLink: true,
    })) return;
    audioTourBasePathname = null;
  }
  clearInvalidTourUrl();
  if (state.audioTour?.tour) audioTours.stop();
  readPath();
  restoreStreetView();
}
const PENDING_TOUR_KEY = 'wowcosmos-pending-tour';

function readPendingDeepLinkTour() {
  const params = new URLSearchParams(location.search);
  const queryTourId = params.get('tour');
  let stored = null;
  try {
    const raw = sessionStorage.getItem(PENDING_TOUR_KEY);
    if (raw) {
      sessionStorage.removeItem(PENDING_TOUR_KEY);
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.tourId === 'string' && Date.now() - Number(parsed.at || 0) < 30000) {
        stored = parsed;
      }
    }
  } catch { /* ignore storage errors */ }

  if (queryTourId) {
    return {
      tourId: queryTourId,
      stopId: params.get('stop') || null,
      autoplay: params.get('autoplay') !== '0',
      fromQuery: true,
    };
  }
  if (stored) {
    return {
      tourId: stored.tourId,
      stopId: typeof stored.stopId === 'string' ? stored.stopId : null,
      autoplay: stored.autoplay !== false,
      fromQuery: false,
    };
  }
  return null;
}

const pendingDeepLinkTour = readPendingDeepLinkTour();

function launchDeepLinkTour(launch) {
  if (!launch?.tourId) return false;
  return audioTours.startTour(launch.tourId, launch.stopId, {
    autoplay: launch.autoplay,
    fromDeepLink: true,
  });
}

window.addEventListener('popstate', readBrowserHistory);
if (pendingDeepLinkTour?.tourId) {
  workspace.dataset.audioTourImmersive = 'true';
  setIndex(false);
}
if (!launchDeepLinkTour(pendingDeepLinkTour)) {
  delete workspace.dataset.audioTourImmersive;
  clearInvalidTourUrl();
  const initialSearchParams = new URLSearchParams(location.search);
  const initialEventQuery = initialSearchParams.get('event') || initialSearchParams.get('patch');
  const initialDeepLinkEvent = initialEventQuery ? resolveTimelineEvent(initialEventQuery) : null;
  if (initialDeepLinkEvent) {
    const cleanParams = new URLSearchParams(location.search);
    cleanParams.delete('event');
    cleanParams.delete('patch');
    const cleanSearch = cleanParams.toString() ? `?${cleanParams.toString()}` : '';
    const eventRoute = eventAtlasPath(initialDeepLinkEvent);
    if (eventRoute) {
      history.replaceState({ ...history.state, atlasRoute: eventRoute }, '', atlasUrl(eventRoute, cleanSearch));
    }
  }
  const autoLaunchFlight = initialSearchParams.get('flight') === '1';
  const initialFlightShip = initialSearchParams.get('ship') || '';
  const initialFlightEntry = initialSearchParams.get('entry') || 'orbital';
  const initialFlightBody = initialSearchParams.get('body') || '';
  const initialFlightSystem = initialSearchParams.get('system') || '';
  const initialFlightCam = initialSearchParams.get('cam') || initialSearchParams.get('camera') || '';
  if (autoLaunchFlight) {
    workspace.dataset.flightSim = 'true';
    setIndex(false, false);
  } else {
    setIndex(!indexOverlay.matches);
  }
  readPath();
  if (autoLaunchFlight) {
    const cleanParams = new URLSearchParams(location.search);
    for (const key of ['flight', 'entry', 'ship', 'body', 'system', 'cam', 'camera']) {
      cleanParams.delete(key);
    }
    const nextSearch = cleanParams.toString();
    const cleanUrl = `${location.pathname}${nextSearch ? `?${nextSearch}` : ''}${location.hash}`;
    try {
      history.replaceState(history.state, '', cleanUrl);
    } catch { /* ignore history errors */ }
    updateLanguageSwitchers(atlasRoute());
    // Launch Flight Simulator immediately (zero rAF delay) while the frame-0 atmospheric veil masks boot
    openFlightSimulator({
      autoStart: true,
      shipId: initialFlightShip,
      entryMode: initialFlightEntry,
      bodyId: initialFlightBody,
      systemId: initialFlightSystem,
      cameraMode: initialFlightCam,
    }).catch(() => {
      delete workspace.dataset.flightSim;
      delete document.documentElement.dataset.flightLaunching;
      delete document.documentElement.dataset.flightEntry;
      earthControls?.update({ flightSimActive: false });
    });
  } else if (initialSearchParams.get('hunt') === '1') {
    requestAnimationFrame(() => {
      celestialSightings.openBook();
    });
  } else {
    restoreStreetView();
  }
}

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    delete document.documentElement.dataset.atlasBoot;
    delete document.documentElement.dataset.audioTourLaunching;
    delete document.documentElement.dataset.atlasMobile;
  });
});
