import { mountAzerothSky } from './azeroth-sky-events.js';
import { atlasTravelAnswers } from './atlas-travel-answers.js';
import { renderAtlasArchiveShelf } from './atlas-archives.js';
import { atlasTravelLabels, localizedTravelAnswer } from './atlas-travel-locales.js';
import { bossModelsFor, wowheadBossUrl } from './boss-renders.js';
import { brandIcon } from './brand-icons.js';
import { escape } from './cartography.js';
import { celestialEntry } from './celestial-catalog.js';
import { mountCosmicForces } from './cosmic-relations.js';
import { distantWorldCatalog } from './distant-world-catalog.js';
import { editions } from './editions.js';
import { expansionById, foreverExpansion, worldsExploreNext } from './expansion-timeline.js';
import { getLocale, localizePath, t, tr } from './i18n.js';
import { instanceAliasFor, instanceHubById, resolveInstanceForPlace } from './instances.js';
import { anyLaunchEventById } from './launch-events-data.js';
import { bookCitationPath, renderPlaceBookLinks } from './library-links.js';
import { buildLocationKeywords, buildMetaDescription, eraLoreVariant } from './lore/era-variants.js';
import { deepPlaceLore } from './lore/index.js';
import { loreReferences, placeMedia } from './lore-media.js';
import { BOSS_EXTRA_LORE } from './model-lore-bosses.js';
import { placeLore } from './place-lore.js';
import { placeHistory } from './place-lore-history.js';
import { raidResourceLinks } from './raid-resource-links.js';
import { guideLinkForAtlas } from './guide-links.js';
import { atlasPath, socialDestination, socialPath } from './social-catalog.js';
import { renderUlduarObservatoryMarkup } from './ulduar-observatory.js';
import { activateVideoFacade, renderPlaceVideos, resetVideoFacades } from './videos-embed.js';
import { renderPlaceMusic, resetZoneMusic, toggleZoneMusic } from './zone-music-player.js';
import { portalDestination, portalLinksFor } from './world-portals.js';
import { everdrifter } from './worlds-everdrifter.js';

const uiLabels = {
  fr: {
    Capital: 'Capitale',
    Location: 'Lieu',
    'Story era': 'Époque',
    'Atlas map': 'Carte de l’atlas',
    'Levels shown on this map': 'Niveaux affichés sur cette carte',
    Landmarks: 'Lieux notables',
    'Related locations': 'Lieux associés',
    'Explore nearby and connected places': 'Explorer ensuite',
    'Origins & History': 'Origines et histoire',
    'Origins & Setting': 'Origines et cadre',
    'Campaign & Story Context': 'Campagne et contexte narratif',
    'Campaign & Key Encounters': 'Campagne et combats clés',
    'Bosses & Key Encounters': 'Boss et affrontements clés',
    'Bosses & Encounters': 'Boss et rencontres',
    'Aftermath & Legacy': 'Conséquences et héritage',
    'Era Changes & Legacy': 'Évolutions et héritage',
    'In This Era': 'À cette époque',
    'Geography & Landmarks': 'Géographie et lieux notables',
    'Peoples, Factions & Notable Figures': 'Peuples, factions et figures marquantes',
    'Role Across the Eras': 'Rôle à travers les époques',
    'Cosmic Context & Mysteries': 'Contexte cosmique et mystères',
    'Instance overview': 'Aperçu de l’instance',
    Dungeon: 'Donjon',
    Raid: 'Raid',
    Floor: 'Étage',
    Floors: 'Étages',
    Bosses: 'Boss',
    Entrance: 'Entrée',
    Expansion: 'Extension',
    Encounter: 'Rencontre',
    'Encounter Spotlight': 'Focus sur le boss',
    'All floors': 'Tous les étages',
    'Locate on map': 'Voir sur la carte',
    'Previous boss': 'Boss précédent',
    'Next boss': 'Boss suivant',
    'Inspect boss render': 'Agrandir le modèle du boss',
    'Close boss render': 'Fermer l’aperçu',
    Models: 'Modèles',
    'Filter bosses by floor': 'Filtrer les boss par étage',
    'Lore sections': 'Sections de lore',
    Lore: 'Lore',
    'Cosmic forces': 'Forces cosmiques',
    'Ulduar Observatory': 'Observatoire d’Ulduar',
    'Azeroth’s sky': 'Ciel d’Azeroth',
    'In-game Titan model': 'Modèle du Titan en jeu',
    'Drag to rotate · Scroll to zoom': 'Glisser pour faire pivoter · Molette pour zoomer',
    'Open in 3D Viewer': 'Ouvrir dans la visionneuse 3D',
    Animation: 'Animation',
    'Loading 3D Model…': 'Chargement du modèle 3D…',
    'Freeze Pose': 'Figer la pose',
    Resume: 'Reprendre',
    'Comic Outline': 'Contour BD',
    '3D Stage': 'Scène 3D',
    'Static Pose': 'Pose statique',
  },
  es: {
    Capital: 'Capital',
    Location: 'Lugar',
    'Story era': 'Época',
    'Atlas map': 'Mapa del atlas',
    'Levels shown on this map': 'Niveles mostrados en este mapa',
    Landmarks: 'Lugares notables',
    'Related locations': 'Ubicaciones relacionadas',
    'Explore nearby and connected places': 'Explorar a continuación',
    'Origins & History': 'Orígenes e historia',
    'Origins & Setting': 'Orígenes y escenario',
    'Campaign & Story Context': 'Campaña y contexto',
    'Campaign & Key Encounters': 'Campaña y encuentros clave',
    'Bosses & Key Encounters': 'Jefes y encuentros clave',
    'Bosses & Encounters': 'Jefes y encuentros',
    'Aftermath & Legacy': 'Consecuencias y legado',
    'Era Changes & Legacy': 'Cambios de era y legado',
    'In This Era': 'En esta época',
    'Geography & Landmarks': 'Geografía y lugares notables',
    'Peoples, Factions & Notable Figures': 'Pueblos, facciones y figuras notables',
    'Role Across the Eras': 'Papel a través de las épocas',
    'Cosmic Context & Mysteries': 'Contexto cósmico y misterios',
    'Instance overview': 'Resumen de la estancia',
    Dungeon: 'Mazmorra',
    Raid: 'Banda',
    Floor: 'Nivel',
    Floors: 'Niveles',
    Bosses: 'Jefes',
    Entrance: 'Entrada',
    Expansion: 'Expansión',
    Encounter: 'Encuentro',
    'Encounter Spotlight': 'Jefe destacado',
    'All floors': 'Todos los niveles',
    'Locate on map': 'Ver en el mapa',
    'Previous boss': 'Jefe anterior',
    'Next boss': 'Siguiente jefe',
    'Inspect boss render': 'Ampliar modelo del jefe',
    'Close boss render': 'Cerrar vista',
    Models: 'Modelos',
    'Filter bosses by floor': 'Filtrar jefes por nivel',
    'Lore sections': 'Secciones de lore',
    Lore: 'Lore',
    'Cosmic forces': 'Fuerzas cósmicas',
    'Ulduar Observatory': 'Observatorio de Ulduar',
    'Azeroth’s sky': 'Cielo de Azeroth',
    'In-game Titan model': 'Modelo del Titán en el juego',
    'Drag to rotate · Scroll to zoom': 'Arrastra para rotar · Rueda para zoom',
    'Open in 3D Viewer': 'Abrir en el visor 3D',
    Animation: 'Animación',
    'Loading 3D Model…': 'Cargando modelo 3D…',
    'Freeze Pose': 'Congelar pose',
    Resume: 'Reanudar',
    'Comic Outline': 'Contorno cómic',
    '3D Stage': 'Escena 3D',
    'Static Pose': 'Pose estática',
  },
  de: {
    Capital: 'Hauptstadt',
    Location: 'Ort',
    'Story era': 'Ära',
    'Atlas map': 'Atlaskarte',
    'Levels shown on this map': 'Auf dieser Karte gezeigte Stufen',
    Landmarks: 'Bemerkenswerte Orte',
    'Related locations': 'Verwandte Orte',
    'Explore nearby and connected places': 'Als Nächstes erkunden',
    'Origins & History': 'Ursprünge und Geschichte',
    'Origins & Setting': 'Ursprünge und Schauplatz',
    'Campaign & Story Context': 'Kampagne und Handlung',
    'Campaign & Key Encounters': 'Kampagne und Schlüsselkämpfe',
    'Bosses & Key Encounters': 'Bosse und Schlüsselbegegnungen',
    'Bosses & Encounters': 'Bosse und Begegnungen',
    'Aftermath & Legacy': 'Nachwirkungen und Vermächtnis',
    'Era Changes & Legacy': 'Epochenwandel und Vermächtnis',
    'In This Era': 'In dieser Ära',
    'Geography & Landmarks': 'Geografie und Wahrzeichen',
    'Peoples, Factions & Notable Figures': 'Völker, Fraktionen und bekannte Persönlichkeiten',
    'Role Across the Eras': 'Rolle im Wandel der Zeitalter',
    'Cosmic Context & Mysteries': 'Kosmischer Kontext und Mysterien',
    'Instance overview': 'Instanzübersicht',
    Dungeon: 'Dungeon',
    Raid: 'Schlachtzug',
    Floor: 'Ebene',
    Floors: 'Ebenen',
    Bosses: 'Bosse',
    Entrance: 'Eingang',
    Expansion: 'Erweiterung',
    Encounter: 'Begegnung',
    'Encounter Spotlight': 'Boss-Fokus',
    'All floors': 'Alle Ebenen',
    'Locate on map': 'Auf Karte zeigen',
    'Previous boss': 'Vorheriger Boss',
    'Next boss': 'Nächster Boss',
    'Inspect boss render': 'Bossmodell vergrößern',
    'Close boss render': 'Vorschau schließen',
    Models: 'Modelle',
    'Filter bosses by floor': 'Bosse nach Ebene filtern',
    'Lore sections': 'Lore-Abschnitte',
    Lore: 'Lore',
    'Cosmic forces': 'Kosmische Mächte',
    'Ulduar Observatory': 'Observatorium von Ulduar',
    'Azeroth’s sky': 'Himmel von Azeroth',
    'In-game Titan model': 'Titanen-Modell im Spiel',
    'Drag to rotate · Scroll to zoom': 'Ziehen zum Drehen · Scrollen zum Zoomen',
    'Open in 3D Viewer': 'Im 3D-Viewer öffnen',
    Animation: 'Animation',
    'Loading 3D Model…': '3D-Modell wird geladen…',
    'Freeze Pose': 'Pose einfrieren',
    Resume: 'Fortsetzen',
    'Comic Outline': 'Comic-Kontur',
    '3D Stage': '3D-Bühne',
    'Static Pose': 'Statische Pose',
  },
  it: {
    Capital: 'Capitale',
    Location: 'Luogo',
    'Story era': 'Epoca',
    'Atlas map': 'Mappa dell’atlante',
    'Levels shown on this map': 'Livelli mostrati su questa mappa',
    Landmarks: 'Luoghi notevoli',
    'Related locations': 'Luoghi correlati',
    'Explore nearby and connected places': 'Esplora poi',
    'Origins & History': 'Origini e storia',
    'Origins & Setting': 'Origini e ambientazione',
    'Campaign & Story Context': 'Campagna e contesto narrativo',
    'Campaign & Key Encounters': 'Campagna e scontri chiave',
    'Bosses & Key Encounters': 'Boss e scontri chiave',
    'Bosses & Encounters': 'Boss e scontri',
    'Aftermath & Legacy': 'Conseguenze ed eredità',
    'Era Changes & Legacy': 'Evoluzione ed eredità',
    'In This Era': 'In questa era',
    'Geography & Landmarks': 'Geografia e luoghi notevoli',
    'Peoples, Factions & Notable Figures': 'Popoli, fazioni e figure celebri',
    'Role Across the Eras': 'Ruolo attraverso le ere',
    'Cosmic Context & Mysteries': 'Contesto cosmico e misteri',
    'Instance overview': 'Panoramica dell’istanza',
    Dungeon: 'Spedizione',
    Raid: 'Incursione',
    Floor: 'Piano',
    Floors: 'Piani',
    Bosses: 'Boss',
    Entrance: 'Ingresso',
    Expansion: 'Espansione',
    Encounter: 'Scontro',
    'Encounter Spotlight': 'Dettaglio boss',
    'All floors': 'Tutti i piani',
    'Locate on map': 'Mostra sulla mappa',
    'Previous boss': 'Boss precedente',
    'Next boss': 'Boss successivo',
    'Inspect boss render': 'Ingrandisci modello del boss',
    'Close boss render': 'Chiudi anteprima',
    Models: 'Modelli',
    'Filter bosses by floor': 'Filtra i boss per piano',
    'Lore sections': 'Sezioni di lore',
    Lore: 'Lore',
    'Cosmic forces': 'Forze cosmiche',
    'Ulduar Observatory': 'Osservatorio di Ulduar',
    'Azeroth’s sky': 'Cielo di Azeroth',
    'In-game Titan model': 'Modello del Titano in gioco',
    'Drag to rotate · Scroll to zoom': 'Trascina per ruotare · Scorri per ingrandire',
    'Open in 3D Viewer': 'Apri nel visualizzatore 3D',
    Animation: 'Animazione',
    'Loading 3D Model…': 'Caricamento modello 3D…',
    'Freeze Pose': 'Blocca posa',
    Resume: 'Riprendi',
    'Comic Outline': 'Contorno fumetto',
    '3D Stage': 'Scena 3D',
    'Static Pose': 'Posa statica',
  },
};

function labelFor(text, locale, secondary) {
  if (!text) return text;
  if (!locale || locale === 'en') return text;
  const direct = tr(text, locale);
  if (direct !== text) return direct;
  if (secondary) {
    const alt = tr(secondary, locale);
    if (alt !== secondary) return alt;
  }
  return uiLabels[locale]?.[text] || text;
}

function fallbackBossSummary(boss, instance, dossier, floorName, locale = 'en') {
  const sections = dossier?.sections || [];
  const orderedSections = [
    ...sections.filter(s => /Bosses|Encounters/i.test(s.heading)),
    ...sections.filter(s => !/Bosses|Encounters/i.test(s.heading)),
  ];
  const rawName = String(boss.name || '').replace(/['’]/g, "'");
  const coreName = rawName.split(',')[0].replace(/^The\s+/i, '').trim();
  if (orderedSections.length && coreName.length >= 4) {
    const needle = coreName.toLowerCase();
    const peerNeedles = (instance.bosses || [])
      .filter(peer => peer.id !== boss.id)
      .map(peer => String(peer.name || '').replace(/['’]/g, "'").split(',')[0].replace(/^The\s+/i, '').trim().toLowerCase())
      .filter(n => n.length >= 5 && n !== needle);
    for (const section of orderedSections) {
      for (const para of section.paragraphs || []) {
        const sentences = para.split(/(?<=[.!?])\s+/);
        const hit = sentences.find(sentence => {
          const norm = sentence.replace(/['’]/g, "'").toLowerCase();
          if (!norm.includes(needle)) return false;
          // Skip mega-sentences that merely enumerate 3+ other bosses in a list
          const peerHits = peerNeedles.filter(p => norm.includes(p)).length;
          return peerHits < 3;
        });
        if (hit) {
          if (!locale || locale === 'en') return hit;
          const trHit = tr(hit, locale);
          if (trHit !== hit) return trHit;
        }
      }
    }
  }
  const bossDisplay = (locale && locale !== 'en' && boss.names?.[locale]) || tr(boss.name, locale);
  const instDisplay = (locale && locale !== 'en' && instance.names?.[locale]) || tr(instance.name, locale);
  const hasDistinctFloor = floorName && floorName.toLowerCase() !== String(instance.name || '').toLowerCase();
  const floorDisplay = hasDistinctFloor ? tr(floorName, locale) : '';
  if (locale === 'fr') {
    const where = hasDistinctFloor ? `${floorDisplay} (${instDisplay})` : instDisplay;
    return `${bossDisplay} affronte les aventuriers dans ${where}.`;
  }
  if (locale === 'es') {
    const where = hasDistinctFloor ? `${floorDisplay} en ${instDisplay}` : instDisplay;
    return `${bossDisplay} se enfrenta a los aventureros en ${where}.`;
  }
  if (locale === 'de') {
    const where = hasDistinctFloor ? `${floorDisplay} in ${instDisplay}` : instDisplay;
    return `${bossDisplay} stellt sich den Herausforderern in ${where}.`;
  }
  if (locale === 'it') {
    const where = hasDistinctFloor ? `${floorDisplay} in ${instDisplay}` : instDisplay;
    return `${bossDisplay} affronta gli sfidanti in ${where}.`;
  }
  const where = hasDistinctFloor ? `${floorName} inside ${instance.name}` : instance.name;
  return `${boss.name} confronts challengers within ${where}.`;
}

export function atlasTravelAnswer(entry, locale = getLocale()) {
  if (!entry) return undefined;
  const path = socialPath(entry);
  return localizedTravelAnswer(path, locale, atlasTravelAnswers.get(path));
}

export function locationLore(entry, locale = getLocale()) {
  const T = value => (value ? tr(value, locale) : value);
  const L = (value, alt) => labelFor(value, locale, alt);
  if (entry?.launchEventId) {
    const ev = anyLaunchEventById(entry.launchEventId);
    if (ev) {
      const edition = entry.edition || 'retail';
      const catalog = editions[edition];
      const expansion = expansionById.get(entry.expansion) || foreverExpansion;
      const relatedEntries = new Map();
      const addRoute = route => {
        const related = socialDestination(route);
        if (route === related.hash && socialPath(entry) !== socialPath(related)) {
          relatedEntries.set(socialPath(related), related);
        }
      };
      addRoute(atlasPath('world', undefined, edition, expansion));
      const seenTargets = new Set();
      for (const phase of ev.phases || []) {
        const focus = phase.cameraFocus;
        const jump = phase.jumpTarget;
        for (const candidate of [focus, jump]) {
          if (!candidate) continue;
          if (candidate.zone && !seenTargets.has(`zone:${candidate.zone}`)) {
            seenTargets.add(`zone:${candidate.zone}`);
            const z = catalog.zoneById.get(candidate.zone);
            if (z) addRoute(atlasPath(z.kind === 'capital' ? 'city' : 'zone', z.id, edition, expansion));
          }
          if (candidate.region && !seenTargets.has(`region:${candidate.region}`)) {
            seenTargets.add(`region:${candidate.region}`);
            if (catalog.regionById.has(candidate.region)) addRoute(atlasPath('region', candidate.region, edition, expansion));
          }
        }
      }
      const seenHotspots = new Set();
      const landmarks = [];
      for (const z of ev.zones || []) {
        if (!z.label || seenHotspots.has(z.label)) continue;
        seenHotspots.add(z.label);
        landmarks.push({ name: T(z.label) });
      }
      const patchSlugWiki = `Patch_${String(ev.patch).includes('.') ? `${ev.patch}${ev.patch.split('.').length === 2 ? '.0' : ''}` : ev.patch}`;
      return {
        title: T(ev.title),
        context: `${T('Patch')} ${ev.patch} · ${T(entry.expansionName)} (${ev.year})`,
        lead: T(`${ev.subtitle}. ${ev.phases?.[0]?.caption || ''}`.trim()),
        sections: (ev.phases || []).map(phase => ({
          heading: T(phase.title),
          paragraphs: [T(phase.caption)].filter(Boolean),
        })),
        facts: [
          [L('Expansion'), T(entry.expansionName)],
          [T('Patch'), String(ev.patch)],
          [T('Year'), String(ev.year)],
          [L('Story era'), T(ev.isPatch ? 'Content patch event' : 'Expansion launch event')],
        ],
        landmarks,
        related: [...relatedEntries.values()].slice(0, 10),
        references: [
          {
            label: T(`Warcraft Wiki: Patch ${ev.patch}`),
            rawLabel: `Warcraft Wiki: Patch ${ev.patch}`,
            url: `https://warcraft.wiki.gg/wiki/${patchSlugWiki}`,
          },
        ],
      };
    }
  }
  const { placeId: id, placeKind: kind, edition } = entry;
  const catalog = editions[edition];
  const expansion = expansionById.get(entry.expansion) || foreverExpansion;
  const find = targetId => catalog.regionById.get(targetId) || catalog.zoneById.get(targetId);
  const place = kind === 'region' ? catalog.regionById.get(id) : catalog.zoneById.get(id);
  const instanceAlias = id ? instanceAliasFor(id) : null;
  const instance = id ? resolveInstanceForPlace(id) : undefined;
  const hub = instance?.hubId ? instanceHubById.get(instance.hubId) : undefined;
  const inspector = kind === 'sighting' ? everdrifter
    : kind === 'distant-world' ? distantWorldCatalog.find(world => world.id === id)
    : kind === 'celestial' ? celestialEntry(id)
    : undefined;
  const story = placeLore(id, place);
  const [historyTitle, history, citation] = placeHistory(id) || [];
  const parent = find(place?.zone || place?.parentZone || place?.region || place?.surfaceParent || place?.mapParent || hub?.parentZone || instance?.parentZone || instance?.parentRegion);
  const cosmos = kind === 'moon' || inspector || (place?.world && place.world !== 'azeroth');
  const placeType = kind === 'city' ? L('Capital')
    : kind === 'moon' ? T('Moon of Azeroth')
    : inspector ? T(inspector.kind || inspector.category)
    : instance ? L(instance.kind === 'raid' ? 'Raid' : 'Dungeon')
    : undefined;
  const relatedEntries = new Map();
  const addRoute = route => {
    const related = socialDestination(route);
    if (route === related.hash && socialPath(entry) !== socialPath(related)) relatedEntries.set(socialPath(related), related);
  };
  const routeForPlace = item => {
    if (!item || item.id === id) return null;
    const type = item.id === 'azeroth' ? 'world' : !item.region ? 'region' : item.kind === 'capital' ? 'city' : 'zone';
    const route = atlasPath(type, item.id, edition, expansion);
    if (type !== 'world' && route === atlasPath('world', undefined, edition, expansion)) return null;
    const dest = socialDestination(route);
    return route === dest.hash ? dest : null;
  };
  const addPlace = item => {
    const dest = routeForPlace(item);
    if (dest && socialPath(entry) !== socialPath(dest)) relatedEntries.set(socialPath(dest), dest);
  };

  if (parent) addPlace(parent);
  else if (id !== 'worlds') addRoute(atlasPath(cosmos ? 'worlds' : 'world', undefined, edition, expansion));
  if (kind === 'moon') {
    const worlds = atlasPath('worlds', undefined, edition, expansion);
    addRoute(`${worlds}/moon/${id === 'white-lady' ? 'blue-child' : 'white-lady'}`);
    addRoute(atlasPath('world', undefined, edition, expansion));
  }
  if (inspector?.mapId) addPlace(find(inspector.mapId));
  if (inspector?.related) {
    inspector.related.forEach(relatedId => {
      if (relatedId === 'azeroth') addRoute(atlasPath('world', undefined, edition, expansion));
      else addPlace(find(relatedId));
    });
  }
  story.nearby.map(find).forEach(addPlace);
  const state = { catalog, expansion, edition };
  portalLinksFor(state, id).map(link => portalDestination(state, link)).forEach(addPlace);
  if (id === 'worlds') {
    const { worlds, featured } = worldsExploreNext(catalog, expansion);
    worlds.forEach(addPlace);
    featured.forEach(addPlace);
  }
  if (id === 'azeroth') catalog.regions.filter(region => !region.world || region.world === 'azeroth').slice(0, 8).forEach(addPlace);
  if (place) {
    catalog.targets.get(place.id)?.slice(0, 8).forEach(({ zone }) => addPlace(zone));
    if (kind === 'city') addPlace(catalog.regionById.get(place.region));
  }

  const media = placeMedia({ id, place, catalog, expansion, source: story.source, loreSources: story.references });
  const sources = [
    ...(citation ? [citation] : []),
    ...(inspector?.source ? [inspector.source] : []),
    ...(inspector?.references || inspector?.sources || []),
    ...media.references.map(({ label, url }) => [label, url]),
  ];
  const dossier = deepPlaceLore(id || 'worlds');
  const variant = eraLoreVariant(entry);
  const rawSections = [
    ...(variant?.sections || []),
    ...(dossier?.sections || []),
  ];
  const sections = rawSections
    .map(section => ({
      heading: L(section.heading),
      paragraphs: (section.paragraphs || []).map(p => T(p)).filter(Boolean),
    }))
    .filter(section => section.heading && section.paragraphs.length);
  const lead = variant?.lead || inspector?.description || story.lead || (kind === 'moon' ? entry.description : '');
  const context = parent?.name || inspector?.realm || inspector?.context || (kind === 'moon' ? 'Azeroth' : place && (cosmos ? 'Great Dark Beyond' : 'Azeroth'));
  const rawLandmarks = place?.landmarks || place?.hubs || [];

  let instanceMeta = null;
  let bosses = [];
  if (instance) {
    const instExpansion = expansionById.get(instance.expansion);
    const floorNames = new Map((instance.floors || []).map(f => [f.floor, f.name]));
    const entrancePlace = find(hub?.parentZone) || find(instance.parentZone) || find(instance.parentRegion);
    const entranceDest = routeForPlace(entrancePlace);
    const entranceName = entrancePlace?.name || hub?.name || parent?.name || '';
    const rawBosses = instance.bosses || [];
    const floorCounts = new Map();
    for (const boss of rawBosses) {
      const f = boss.floor || 1;
      floorCounts.set(f, (floorCounts.get(f) || 0) + 1);
    }
    const floorsWithBosses = [...floorCounts.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([floor, count]) => {
        const rawName = floorNames.get(floor) || '';
        const distinctName = rawName && rawName.toLowerCase() !== String(instance.name || '').toLowerCase()
          ? T(rawName)
          : '';
        return {
          floor,
          name: distinctName || `${L('Floor')} ${floor}`,
          count,
        };
      });
    instanceMeta = {
      id: instance.id,
      kind: instance.kind,
      kindLabel: L(instance.kind === 'raid' ? 'Raid' : 'Dungeon'),
      expansion: instance.expansion,
      expansionName: T(instExpansion?.name || entry.expansionName),
      floorCount: (instance.floors || []).length || 1,
      bossCount: rawBosses.length,
      floorsWithBosses,
      entrance: entranceName ? {
        name: T(entranceName),
        href: entranceDest ? localizePath(socialPath(entranceDest), locale) : null,
        hash: entranceDest ? entranceDest.hash : null,
      } : null,
    };
    bosses = rawBosses.map((boss, index) => {
      const floorNumber = boss.floor || 1;
      const rawFloorName = boss.area || floorNames.get(floorNumber) || '';
      const floorBadge = boss.area ? T(boss.area)
        : rawFloorName && rawFloorName.toLowerCase() !== String(instance.name || '').toLowerCase()
          ? `${L('Floor')} ${floorNumber} · ${T(rawFloorName)}`
          : `${L('Floor')} ${floorNumber}`;
      const localizedName = (locale && locale !== 'en' && boss.names?.[locale]) || T(boss.name);
      const rawSummary = (boss.summary || BOSS_EXTRA_LORE[String(boss.id)] || '').trim();
      const translatedSummary = rawSummary ? T(rawSummary) : fallbackBossSummary(boss, instance, dossier, rawFloorName, locale);
      const models = bossModelsFor(boss);
      return {
        id: boss.id,
        order: index + 1,
        name: localizedName,
        englishName: boss.name,
        floor: floorNumber,
        floorName: rawFloorName ? T(rawFloorName) : '',
        area: boss.area ? T(boss.area) : '',
        floorBadge,
        hasPosition: Array.isArray(boss.pos) && boss.pos.length >= 2,
        summary: translatedSummary,
        models,
        wowheadUrl: wowheadBossUrl(boss, instance),
      };
    });
    const spotlightFloor = instanceAlias?.spotlightFloor ?? instanceAlias?.floor;
    const initialBoss = (spotlightFloor != null && bosses.find(b => b.floor === spotlightFloor)) || bosses[0] || null;
    instanceMeta.initialBossId = initialBoss?.id ?? null;
    instanceMeta.activeFloor = instanceAlias?.floor ?? null;
  }

  const titanModel = inspector?.model3d ? {
    ...inspector.model3d,
    name: T(inspector.name),
    title: T(inspector.model3d.title || inspector.name),
    trait: T(inspector.trait || ''),
    context: T(inspector.context || 'Pantheon'),
  } : null;

  return {
    id,
    title: T(entry.title),
    lead: T(lead),
    travelAnswer: atlasTravelAnswer(entry, locale),
    sections,
    note: T(variant?.note || inspector?.note || story.note),
    historyTitle: T(historyTitle),
    history: T(history),
    context: T(context),
    instanceMeta,
    bosses,
    titanModel,
    facts: [
      (placeType || (kind !== 'region' && place?.subtitle)) && [L('Location'), placeType || T(place.subtitle)],
      (inspector?.encounter || place?.encounterEra) && [L('Story era'), T(inspector?.encounter || place.encounterEra)],
      [L('Atlas map'), T(entry.expansionName)],
      place?.levels && [L('Levels shown on this map'), place.levels],
    ].filter(Boolean),
    landmarks: !locale || locale === 'en' ? rawLandmarks : rawLandmarks.map(item => ({
      ...item,
      name: T(item.name),
      description: item.description ? T(item.description) : undefined,
    })),
    chartNote: T(inspector?.surface?.notes),
    related: [...relatedEntries.values()].slice(0, 10),
    references: loreReferences(sources).map(ref => ({ ...ref, rawLabel: ref.label, label: T(ref.label) })),
  };
}

export function locationPageTitle(entry, locale = getLocale()) {
  if (entry?.launchEventId) {
    const patchLabel = entry.patch ? `Patch ${entry.patch}: ` : '';
    if (!locale || locale === 'en') {
      return `${patchLabel}${entry.title} · ${entry.expansionName} Event · WoWCosmos`;
    }
    const vars = {
      title: `${entry.patch ? `${tr('Patch', locale)} ${entry.patch}: ` : ''}${tr(entry.title, locale)}`,
      expansion: tr(entry.expansionName, locale),
    };
    const pageTitle = t('site.title.pageEra', vars, locale);
    return pageTitle === 'site.title.pageEra' ? `${vars.title} · ${vars.expansion} · WoWCosmos` : pageTitle;
  }
  const displayTitle = entry?.placeId === 'amirdrassil-in-the-dream' && entry?.title === 'Amirdrassil'
    ? 'Amirdrassil, the Dream’s Hope'
    : entry?.title;
  if (!locale || locale === 'en') {
    return entry.placeId
      ? `${displayTitle} · ${entry.expansionName} Map & Lore · WoWCosmos`
      : 'WoWCosmos · A World of Warcraft atlas';
  }
  if (!entry.placeId) {
    const homeTitle = t('site.title.home', undefined, locale);
    return homeTitle === 'site.title.home' ? 'WoWCosmos · A World of Warcraft atlas' : homeTitle;
  }
  const vars = { title: tr(displayTitle, locale), expansion: tr(entry.expansionName, locale) };
  const pageTitle = t('site.title.pageEra', vars, locale);
  return pageTitle === 'site.title.pageEra' ? `${vars.title} · ${vars.expansion} · WoWCosmos` : pageTitle;
}

function trimLocalizedSummary(text, max = 165) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max - 1);
  const cut = sliced.lastIndexOf(' ');
  return (cut > max * 0.55 ? sliced.slice(0, cut) : sliced).replace(/[,:;—–-]+$/, '') + '…';
}

function firstLocalizedSentence(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const match = clean.match(/^.+?[.!?](?=\s|$)/);
  return match ? match[0] : clean;
}

export function locationMetaDescription(entry, locale = getLocale()) {
  if (!entry) return '';
  const travelAnswer = atlasTravelAnswer(entry, locale);
  if (travelAnswer) return travelAnswer.description;
  if (entry.launchEventId) {
    const ev = anyLaunchEventById(entry.launchEventId);
    if (!locale || locale === 'en') {
      return buildMetaDescription(entry, {
        lead: entry.loreSummary || entry.description,
        note: ev?.phases?.[1]?.caption || ev?.subtitle || '',
        context: entry.expansionName || '',
      });
    }
    const direct = tr(entry.description || '', locale);
    if (direct && direct !== entry.description) return direct;
    const title = tr(entry.title, locale);
    const expansion = tr(entry.expansionName || '', locale);
    const subtitle = ev?.subtitle ? tr(ev.subtitle, locale) : '';
    const year = ev?.year ? ` (${ev.year})` : '';
    const templates = {
      fr: `Revivez le patch ${entry.patch} (${title}) dans ${expansion}${year} sur l’atlas interactif WoWCosmos${subtitle ? ` : ${subtitle}` : ''}.`,
      es: `Revive el parche ${entry.patch} (${title}) en ${expansion}${year} en el atlas interactivo de WoWCosmos${subtitle ? `: ${subtitle}` : ''}.`,
      de: `Erlebe Patch ${entry.patch} (${title}) in ${expansion}${year} auf dem interaktiven WoWCosmos-Atlas erneut${subtitle ? `: ${subtitle}` : ''}.`,
      it: `Rivivi la patch ${entry.patch} (${title}) in ${expansion}${year} sull’atlante interattivo di WoWCosmos${subtitle ? `: ${subtitle}` : ''}.`,
    };
    return trimLocalizedSummary(templates[locale] || entry.description || '', 165);
  }
  const { placeId: id, placeKind: kind, edition } = entry;
  const catalog = edition ? editions[edition] : undefined;
  const place = catalog && id ? (kind === 'region' ? catalog.regionById.get(id) : catalog.zoneById.get(id)) : undefined;
  const story = id ? placeLore(id, place) : {};
  const history = id ? placeHistory(id)?.[1] : '';
  const dossier = id ? deepPlaceLore(id) : undefined;
  const parent = catalog && place
    ? (catalog.regionById.get(place.zone || place.region) || catalog.zoneById.get(place.zone))
    : undefined;
  if (!locale || locale === 'en') {
    return buildMetaDescription(entry, {
      lead: entry.loreSummary || story.lead || entry.description,
      note: story.note,
      history,
      dossier,
      context: parent?.name || '',
    });
  }
  const direct = tr(entry.description || '', locale);
  if (direct && direct !== entry.description) return direct;
  if (!entry.hash) {
    const homeDesc = t('site.description.home', undefined, locale);
    if (homeDesc && homeDesc !== 'site.description.home') return homeDesc;
  }
  const translatedIfKnown = text => {
    if (!text) return '';
    const tText = tr(text, locale);
    return tText !== text ? tText : '';
  };
  const variant = eraLoreVariant(entry);
  const trVariantMeta = translatedIfKnown(variant?.metaDescription);
  if (trVariantMeta) return trimLocalizedSummary(trVariantMeta, 165);
  const inspector = kind === 'sighting' ? everdrifter
    : kind === 'distant-world' ? distantWorldCatalog.find(world => world.id === id)
    : kind === 'celestial' || kind === 'moon' ? celestialEntry(id)
    : undefined;
  const altPlace = catalog && id ? (catalog.regionById.get(id) || catalog.zoneById.get(id)) : undefined;
  const altStory = id && altPlace && altPlace !== place ? placeLore(id, altPlace) : {};
  const moonSummary = id === 'white-lady'
    ? 'The larger, pale moon of Azeroth. It shares the sky with the Blue Child.'
    : id === 'blue-child'
      ? 'The smaller of Azeroth’s two moons. It has a blue hue and shares the sky with the White Lady.'
      : '';
  const historyFirst = history ? (history.split('. ')[0] + (history.split('. ')[0].endsWith('.') ? '' : '.')) : '';
  const trLead = translatedIfKnown(variant?.lead)
    || translatedIfKnown(story.lead)
    || translatedIfKnown(altStory.lead)
    || translatedIfKnown(historyFirst)
    || translatedIfKnown(inspector?.description)
    || translatedIfKnown(moonSummary)
    || translatedIfKnown(entry.loreSummary)
    || translatedIfKnown(place?.description)
    || translatedIfKnown(place?.summary)
    || translatedIfKnown(altPlace?.description)
    || translatedIfKnown(altPlace?.summary);
  const trNote = translatedIfKnown(variant?.note) || translatedIfKnown(story.note) || translatedIfKnown(inspector?.note);
  if (trLead) {
    let combined = trLead.trim();
    if (!/[.!?…]$/.test(combined)) combined += '.';
    if (combined.length < 115 && trNote) {
      const extra = firstLocalizedSentence(trNote);
      if (extra && !combined.toLowerCase().includes(extra.toLowerCase().slice(0, 28))) {
        const joined = `${combined} ${extra}`;
        if (joined.length <= 180) return joined;
        return trimLocalizedSummary(joined, 165);
      }
    }
    return trimLocalizedSummary(combined, 165);
  }
  if (trNote) return trimLocalizedSummary(trNote, 165);
  return direct || entry.description || '';
}

export function locationKeywords(entry, locale = getLocale()) {
  if (!entry) return [];
  const { placeId: id, placeKind: kind, edition } = entry;
  const catalog = edition ? editions[edition] : undefined;
  const place = catalog && id ? (kind === 'region' ? catalog.regionById.get(id) : catalog.zoneById.get(id)) : undefined;
  const parent = catalog && place
    ? (catalog.regionById.get(place.zone || place.region) || catalog.zoneById.get(place.zone))
    : undefined;
  const keywords = buildLocationKeywords(entry, {
    context: parent?.name || '',
    landmarks: place?.landmarks || place?.hubs || [],
  });
  if (!locale || locale === 'en') return keywords;
  return [...new Set(keywords.map(term => tr(term, locale)))];
}

export function renderInstanceMetaStrip(instanceMeta, locale = getLocale()) {
  if (!instanceMeta) return '';
  const L = (text, alt) => labelFor(text, locale, alt);
  const entranceHtml = instanceMeta.entrance
    ? instanceMeta.entrance.href
      ? `<a href="${escape(instanceMeta.entrance.href)}" data-atlas-route="${escape(instanceMeta.entrance.hash)}">${escape(instanceMeta.entrance.name)}</a>`
      : escape(instanceMeta.entrance.name)
    : '';
  return `<section class="instance-meta-strip" aria-label="${escape(L('Instance overview'))}" data-instance-kind="${escape(instanceMeta.kind)}">
      <span class="instance-meta-badge instance-meta-badge--${escape(instanceMeta.kind)}">${escape(instanceMeta.kindLabel)}</span>
      ${instanceMeta.expansionName ? `<span class="instance-meta-item"><strong>${escape(L('Expansion'))}</strong> ${escape(instanceMeta.expansionName)}</span>` : ''}
      <span class="instance-meta-item"><strong>${escape(L('Floors'))}</strong> ${escape(String(instanceMeta.floorCount))}</span>
      <span class="instance-meta-item"><strong>${escape(L('Bosses'))}</strong> ${escape(String(instanceMeta.bossCount))}</span>
      ${entranceHtml ? `<span class="instance-meta-item instance-meta-item--entrance"><strong>${escape(L('Entrance'))}</strong> ${entranceHtml}</span>` : ''}
    </section>`;
}

function renderBossSpotlightMarkup(boss, totalCount, locale) {
  if (!boss) return '';
  const L = (text, alt) => labelFor(text, locale, alt);
  const models = boss.models || [];
  const primary = models[0] || null;
  const orderLabel = `${String(boss.order || 1).padStart(2, '0')} / ${String(totalCount).padStart(2, '0')}`;
  const modelButtons = models.length > 1
    ? models.map((m, idx) =>
      `<button type="button" class="boss-model-chip" data-boss-action="select-model" data-model-index="${idx}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${escape(m.name || boss.name)}</button>`).join('')
    : '';
  const showModelSubname = primary?.name && primary.name.toLowerCase() !== String(boss.name || '').toLowerCase();

  return `<div class="lore-boss-spotlight" data-spotlight-boss-id="${escape(String(boss.id))}" data-model-index="0" data-view-mode="2d">
    <div class="boss-stage-visual">
      <div class="boss-stage-aura" aria-hidden="true"></div>
      <span class="boss-stage-counter" aria-live="polite">${escape(orderLabel)}</span>
      <button type="button" class="boss-stage-3d-toggle" data-boss-action="toggle-3d" aria-pressed="false" aria-label="${escape(L('View 3D'))}" title="${escape(L('View 3D'))}" hidden>
        <svg viewBox="0 0 18 18" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2 15.5 5.6v6.8L9 16 2.5 12.4V5.6L9 2Z"/><path d="M9 9v7M9 9l6.5-3.4M9 9 2.5 5.6"/></svg>
        <span>3D</span>
      </button>
      ${primary ? `<button type="button" class="boss-stage-expand" data-boss-action="expand" aria-label="${escape(L('Inspect boss render'))}" title="${escape(L('Inspect boss render'))}">
        <svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.5 2.5h4v4M6.5 15.5h-4v-4M15.5 2.5 10.5 7.5M2.5 15.5l5-5"/></svg>
      </button>` : ''}
      <button type="button" class="boss-stage-canvas" data-boss-action="expand" aria-label="${escape(`${boss.name}: ${L('Inspect boss render')}`)}">
        ${primary ? `<img class="boss-stage-image${primary.isLocal ? ' is-local-art' : ''}" src="${escape(primary.url)}" alt="${escape(boss.name)}" width="512" height="512" decoding="async" referrerpolicy="no-referrer">` : `<span class="boss-stage-sigil" aria-hidden="true">${brandIcon('skull', { size: 48 })}</span>`}
      </button>
      <div class="boss-stage-3d-wrap" hidden>
        <div class="boss-stage-3d-host"></div>
        <div class="boss-3d-loading" hidden>
          <span class="boss-3d-spinner" aria-hidden="true"></span>
          <span>${escape(L('Loading 3D Model…'))}</span>
        </div>
      </div>
      <div class="boss-stage-3d-minibar" hidden>
        <select class="boss-3d-mini-select" data-inline-3d="clip" aria-label="Animation"></select>
        <button type="button" class="boss-3d-mini-btn" data-inline-3d="pause" aria-pressed="false">${brandIcon('pause', { size: 13 })} ${escape(L('Freeze Pose'))}</button>
        <button type="button" class="boss-3d-mini-btn" data-inline-3d="comic" aria-pressed="false">${escape(L('Comic Outline'))}</button>
        <button type="button" class="boss-3d-mini-btn" data-boss-action="launch-3d-overlay">⬡ ${escape(L('3D Stage'))}</button>
      </div>
      <div class="boss-stage-models" role="group" aria-label="${escape(L('Models'))}"${models.length <= 1 ? ' hidden' : ''}>${modelButtons}</div>
    </div>
    <div class="boss-stage-body">
      <div class="boss-stage-eyebrow">
        <span class="boss-stage-kicker">${escape(L('Encounter Spotlight'))}</span>
        <span class="boss-stage-floor-pill">${escape(boss.floorBadge)}</span>
      </div>
      <h4 class="boss-stage-name" tabindex="-1">${escape(boss.name)}</h4>
      <p class="boss-stage-model-caption"${showModelSubname ? '' : ' hidden'}>${showModelSubname ? escape(primary.name) : ''}</p>
      <p class="boss-stage-summary">${escape(boss.summary || '')}</p>
      <div class="boss-stage-actions">
        ${totalCount > 1 ? `<div class="boss-stage-nav" role="group" aria-label="${escape(L('Bosses & Encounters'))}">
          <button type="button" class="boss-stage-nav-btn" data-boss-action="prev" aria-label="${escape(L('Previous boss'))}" title="${escape(L('Previous boss'))}">‹</button>
          <button type="button" class="boss-stage-nav-btn" data-boss-action="next" aria-label="${escape(L('Next boss'))}" title="${escape(L('Next boss'))}">›</button>
        </div>` : ''}
        <button type="button" class="boss-stage-locate" data-boss-action="locate"${boss.hasPosition ? '' : ' hidden'}>
          <svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><circle cx="9" cy="9" r="1.5" fill="currentColor" stroke="none"/><path d="M9 1.5v2.2M9 14.3v2.2M1.5 9h2.2M14.3 9h2.2"/></svg>
          <span>${escape(L('Locate on map'))}</span>
        </button>
        <button type="button" class="boss-stage-3d-launch" data-boss-action="launch-3d-overlay" hidden>
          <svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2 15.5 5.6v6.8L9 16 2.5 12.4V5.6L9 2Z"/><path d="M9 9v7M9 9l6.5-3.4M9 9 2.5 5.6"/></svg>
          <span>${escape(L('3D Stage'))}</span>
        </button>
      </div>
    </div>
  </div>`;
}

export function renderBossRoster(bosses, instanceMetaOrLocale, maybeLocale) {
  if (!Array.isArray(bosses) || !bosses.length) return '';
  const hasMeta = instanceMetaOrLocale && typeof instanceMetaOrLocale === 'object';
  const instanceMeta = hasMeta ? instanceMetaOrLocale : null;
  const locale = hasMeta ? (maybeLocale || getLocale()) : (instanceMetaOrLocale || getLocale());
  const L = (text, alt) => labelFor(text, locale, alt);
  const heading = L('Bosses & Encounters');
  const kind = instanceMeta?.kind || 'dungeon';
  const floors = instanceMeta?.floorsWithBosses || [];
  const floorFiltersHtml = floors.length > 1
    ? `<div class="lore-boss-floor-filters" role="group" aria-label="${escape(L('Filter bosses by floor'))}">
        <button type="button" class="boss-floor-chip" data-boss-floor-filter="all" aria-pressed="true">${escape(L('All floors'))} <span class="boss-floor-chip-count">${bosses.length}</span></button>
        ${floors.map(f => `<button type="button" class="boss-floor-chip" data-boss-floor-filter="${escape(String(f.floor))}" aria-pressed="false"><span class="boss-floor-chip-num">${escape(String(f.floor))}</span>${escape(f.name)} <span class="boss-floor-chip-count">${f.count}</span></button>`).join('')}
      </div>`
    : '';
  const initialBoss = (instanceMeta?.initialBossId != null && bosses.find(b => String(b.id) === String(instanceMeta.initialBossId))) || bosses[0];
  const spotlightHtml = renderBossSpotlightMarkup(initialBoss, bosses.length, locale);

  return `<section class="lore-boss-roster" data-instance-kind="${escape(kind)}" aria-label="${escape(heading)}">
    <div class="lore-boss-roster-head">
      <h3>${escape(heading)}</h3>
      <span class="lore-boss-count">${bosses.length}</span>
    </div>
    ${floorFiltersHtml}
    ${spotlightHtml}
    <ol class="lore-boss-list">${bosses.map((boss, idx) => {
      const primary = boss.models?.[0] || null;
      const modelCount = boss.models?.length || 0;
      const active = String(boss.id) === String(initialBoss?.id);
      return `<li class="lore-boss-card${active ? ' is-focused' : ''}" data-boss-id="${escape(String(boss.id))}" data-boss-index="${idx}" data-boss-floor="${escape(String(boss.floor))}"${active ? ' data-boss-focused="true"' : ''} tabindex="-1">
        <button type="button" class="lore-boss-card-btn" data-boss-select="${escape(String(boss.id))}" aria-pressed="${active ? 'true' : 'false'}">
          <span class="lore-boss-thumb">
            ${primary ? `<img class="lore-boss-thumb-img${primary.isLocal ? ' is-local-art' : ''}" src="${escape(primary.url)}" alt="" width="144" height="144" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : `<span class="lore-boss-thumb-fallback" aria-hidden="true">${brandIcon('skull', { size: 28 })}</span>`}
            <span class="lore-boss-order">${boss.order || idx + 1}</span>
            ${modelCount > 1 ? `<span class="lore-boss-model-badge" title="${escape(`${modelCount} ${L('Models')}`)}">×${modelCount}</span>` : ''}
          </span>
          <span class="lore-boss-card-body">
            <span class="lore-boss-floor-badge">${escape(boss.floorBadge)}</span>
            <strong class="lore-boss-name">${escape(boss.name)}</strong>
            ${boss.summary ? `<span class="lore-boss-summary">${escape(boss.summary)}</span>` : ''}
          </span>
        </button>
      </li>`;
    }).join('')}</ol>
  </section>`;
}

export function renderTitanModelShowcase(titanModel, locale = getLocale()) {
  if (!titanModel?.slug) return '';
  const L = (text, alt) => labelFor(text, locale, alt);
  const viewerHref = localizePath(`/models/?model=${encodeURIComponent(titanModel.slug)}`, locale);
  return `<section class="lore-titan-showcase" data-titan-slug="${escape(titanModel.slug)}" style="--titan-accent:${escape(titanModel.accent || '#efc98e')}" aria-label="${escape(L('In-game Titan model'))}">
    <div class="lore-titan-stage-col">
      <div class="lore-titan-stage-wrap">
        <div class="lore-titan-stage-aura" aria-hidden="true"></div>
        <div class="lore-titan-stage-host"></div>
        <div class="boss-3d-loading lore-titan-loading" hidden>
          <span class="boss-3d-spinner" aria-hidden="true"></span>
          <span>${escape(L('Loading 3D Model…'))}</span>
        </div>
      </div>
      <div class="boss-stage-3d-minibar lore-titan-minibar" hidden>
        <select class="boss-3d-mini-select" data-titan-3d="clip" aria-label="${escape(L('Animation'))}"></select>
        <button type="button" class="boss-3d-mini-btn" data-titan-3d="pause" aria-pressed="false">${brandIcon('pause', { size: 13 })} ${escape(L('Freeze Pose'))}</button>
        <button type="button" class="boss-3d-mini-btn" data-titan-3d="comic" aria-pressed="false">${escape(L('Comic Outline'))}</button>
      </div>
    </div>
    <div class="lore-titan-info">
      <div class="boss-stage-eyebrow">
        <span class="boss-stage-kicker">${escape(L('In-game Titan model'))}</span>
        ${titanModel.trait ? `<span class="boss-stage-floor-pill">${escape(titanModel.trait)}</span>` : ''}
      </div>
      <h3 class="lore-titan-name">${escape(titanModel.title)}</h3>
      <p class="lore-titan-hint">${escape(L('Drag to rotate · Scroll to zoom'))}</p>
      <div class="lore-titan-actions">
        <button type="button" class="boss-stage-3d-launch" data-titan-3d="overlay">
          <svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2 15.5 5.6v6.8L9 16 2.5 12.4V5.6L9 2Z"/><path d="M9 9v7M9 9l6.5-3.4M9 9 2.5 5.6"/></svg>
          <span>${escape(L('3D Stage'))}</span>
        </button>
        <a class="lore-titan-viewer-link" href="${escape(viewerHref)}">
          <span>${escape(L('Open in 3D Viewer'))}</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
  </section>`;
}

export function renderLocationLore(lore, locale = getLocale(), atlasPath) {
  const { lead, sections = [], note, historyTitle, history, facts, landmarks, chartNote, related, references, instanceMeta, bosses = [], titanModel, travelAnswer } = lore;
  const L = (text, alt) => labelFor(text, locale, alt);
  const raidResources = raidResourceLinks(instanceMeta?.id, locale);
  const guide = guideLinkForAtlas(atlasPath);
  return `
    ${travelAnswer ? `<section class="lore-dossier-section" data-atlas-travel>
      <h3>${escape(atlasTravelLabels(locale).heading)}</h3>
      ${travelAnswer.answers.map(({ question, answer, waypoint }) =>
        `<h4>${escape(question)}</h4><p>${escape(answer)}</p>${waypoint ? `<p><code>${escape(waypoint)}</code></p>` : ''}`).join('')}
      <ul>${travelAnswer.links.map(({ label, href }) =>
        `<li><a href="${escape(href)}">${escape(label)}</a></li>`).join('')}</ul>
    </section>` : ''}
    ${lead ? `<p class="location-lore-lead">${escape(lead)}</p>` : ''}
    ${guide ? `<p><a href="${escape(guide.href)}" lang="en" hreflang="en">${escape(guide.label)}</a></p>` : ''}
    ${renderTitanModelShowcase(titanModel, locale)}
    ${renderInstanceMetaStrip(instanceMeta, locale)}
    ${raidResources ? `<nav aria-label="${escape(tr('Raid', locale))}">
      <p><a href="${escape(raidResources.tourHref)}">${escape(tr('Raid Lore Tour', locale))}</a></p>
      <details>
        <summary>${escape(tr('3D Models', locale))}</summary>
        <ul>${raidResources.models.map(model => `<li><a href="${escape(model.href)}">${escape(model.label)}</a></li>`).join('')}</ul>
      </details>
    </nav>` : ''}
    ${renderBossRoster(bosses, instanceMeta, locale)}
    ${sections.length
      ? sections.map(section => `<section class="lore-dossier-section"><h3>${escape(section.heading)}</h3>${section.paragraphs.map(p => `<p>${escape(p)}</p>`).join('')}</section>`).join('')
      : history ? `<section><h3>${escape(historyTitle)}</h3><p>${escape(history)}</p></section>` : ''}
    ${note ? `<p>${escape(note)}</p>` : ''}
    <dl class="location-lore-facts">${facts.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
    ${chartNote ? `<p>${escape(chartNote)}</p>` : ''}
    ${landmarks.length ? `<section><h3>${escape(L('Landmarks', 'Notable places'))}</h3><ul>${landmarks.map(item =>
      `<li><strong>${escape(item.name)}</strong>${item.description ? `<p>${escape(item.description)}</p>` : ''}</li>`).join('')}</ul></section>` : ''}
    ${related.length ? `<nav aria-label="${escape(L('Related locations'))}"><h3>${escape(L('Explore nearby and connected places', 'Explore next'))}</h3><ul>${related.map(place =>
      `<li><a href="${escape(localizePath(socialPath(place), locale))}" data-atlas-route="${escape(place.hash)}">${escape(tr(place.title, locale))}</a></li>`).join('')}</ul></nav>` : ''}
    ${references.length ? `<section><h3>${escape(tr('Sources', locale))}</h3><ul>${references.map(({ label, rawLabel, url }) => {
      const bookHref = bookCitationPath(rawLabel || label, url, locale);
      return bookHref
        ? `<li><a href="${escape(bookHref)}">${escape(label)}</a></li>`
        : `<li><a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a></li>`;
    }).join('')}</ul></section>` : ''}`;
}

let cachedDisplayTransitionSupport;
function canTransitionDisplay() {
  if (cachedDisplayTransitionSupport !== undefined) return cachedDisplayTransitionSupport;
  if (typeof window === 'undefined' || typeof document === 'undefined' || !window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit() {
  return typeof window !== 'undefined' && Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

async function closeTopLayerDialog(el) {
  if (!el?.open) return;
  if (!supportsTopLayerExit()) {
    if (el.hasAttribute('data-closing')) return;
    el.setAttribute('data-closing', '');
    const animations = el.getAnimations?.({ subtree: true }) || [];
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map(a => a.finished)),
        new Promise(resolve => setTimeout(resolve, 600)),
      ]);
    }
    if (!el.hasAttribute('data-closing')) return;
    el.removeAttribute('data-closing');
  }
  if (el.open) el.close();
}

function installDialogEnhancements(el) {
  if (!el || el.dataset?.dialogEnhanced) return;
  if (el.dataset) el.dataset.dialogEnhanced = 'true';
  if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype) && el.getAttribute?.('closedby') === 'any') {
    const outside = (e) => {
      const r = el.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    el.addEventListener('pointerdown', e => { pressedOutside = outside(e); });
    el.addEventListener('pointerup', e => {
      if (pressedOutside && outside(e)) closeTopLayerDialog(el);
      pressedOutside = false;
    });
  }
  el.addEventListener('cancel', event => {
    if (!supportsTopLayerExit()) {
      event.preventDefault();
      closeTopLayerDialog(el);
    }
  });
  el.addEventListener('click', event => {
    const closeBtn = event.target?.closest?.('form[method="dialog"] button[type="submit"]');
    if (closeBtn && !supportsTopLayerExit()) {
      event.preventDefault();
      closeTopLayerDialog(el);
    }
  });
}

export function createLocationLoreDialog(dialog, { selectWorld, openSkyRecord } = {}) {
  const title = dialog.querySelector('h2');
  const context = dialog.querySelector('.location-lore-context');
  const article = dialog.querySelector('.location-lore-article');
  const music = dialog.querySelector('.lore-music');
  const videos = dialog.querySelector('.lore-videos');
  const archives = dialog.querySelector('[data-atlas-archives]');
  const books = dialog.querySelector('.lore-books');
  const tabsBar = dialog.querySelector('.location-lore-tabs');
  const panels = {
    overview: dialog.querySelector('#location-lore-panel-overview'),
    cosmic: dialog.querySelector('#location-lore-panel-cosmic'),
    observatory: dialog.querySelector('#location-lore-panel-observatory'),
    sky: dialog.querySelector('#location-lore-panel-sky'),
  };
  const lightbox = typeof document !== 'undefined' ? document.querySelector('#boss-render-lightbox') : null;
  const overlay3D = typeof document !== 'undefined' ? document.querySelector('#boss-3d-overlay') : null;
  let entry;
  let lore;
  let activeBossId = null;
  let activeModelIndex = 0;
  let activeFloorFilter = 'all';
  let inline3DStage = null;
  let inline3DMode = false;
  let inline3DPaused = false;
  let inline3DComic = false;
  let inline3DLoadToken = 0;
  let titan3DStage = null;
  let titan3DPaused = false;
  let titan3DComic = false;
  let titan3DLoadToken = 0;
  let overlay3DController = null;
  let ui3DModulePromise = null;
  let cached3DEntries = null;
  let activeTab = 'overview';
  let availableTabs = [];
  let cosmicController = null;
  let availableCosmicDestinations = null;
  let observatoryRenderedLocale = null;
  let skyController = null;

  function tabsForPlace(placeId) {
    if (placeId === 'worlds') {
      return [
        { id: 'overview', label: 'Lore' },
        { id: 'cosmic', label: 'Cosmic forces' },
        { id: 'observatory', label: 'Ulduar Observatory' },
      ];
    }
    if (placeId === 'azeroth') {
      return [
        { id: 'overview', label: 'Lore' },
        { id: 'sky', label: 'Azeroth’s sky' },
      ];
    }
    return [];
  }

  function ensureCosmicMounted() {
    if (!panels.cosmic) return null;
    if (!cosmicController) {
      cosmicController = mountCosmicForces(panels.cosmic, {
        selectWorld,
        openSkyRecord,
        onClose: () => closeTopLayerDialog(dialog),
      });
    } else {
      cosmicController.localize();
    }
    if (availableCosmicDestinations) cosmicController.refresh(availableCosmicDestinations);
    return cosmicController;
  }

  function ensureObservatoryMounted() {
    if (!panels.observatory) return;
    const locale = getLocale();
    if (observatoryRenderedLocale !== locale || !panels.observatory.childElementCount) {
      observatoryRenderedLocale = locale;
      panels.observatory.innerHTML = renderUlduarObservatoryMarkup(locale);
    }
  }

  function ensureSkyMounted() {
    if (!panels.sky) return null;
    if (!skyController) {
      skyController = mountAzerothSky(panels.sky);
    } else {
      skyController.localize();
    }
    return skyController;
  }

  function selectTab(tabId, { scrollTabIntoView = false, skyEvent, cosmicTopic } = {}) {
    const valid = availableTabs.some(tab => tab.id === tabId) ? tabId : 'overview';
    activeTab = valid;
    if (tabsBar) {
      for (const btn of tabsBar.querySelectorAll('[role="tab"]')) {
        const selected = btn.dataset.loreTab === activeTab;
        btn.setAttribute('aria-selected', String(selected));
        btn.tabIndex = selected ? 0 : -1;
        btn.toggleAttribute?.('focusgroupstart', selected);
        if (selected && scrollTabIntoView) {
          try {
            btn.scrollIntoView?.({ block: 'nearest', inline: 'nearest', container: 'nearest' });
          } catch {
            btn.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
          }
        }
      }
    }
    const currentSet = new Set(availableTabs.map(t => t.id));
    for (const [id, panel] of Object.entries(panels)) {
      if (!panel) continue;
      if (!availableTabs.length) {
        if (id === 'overview') {
          panel.removeAttribute('hidden');
          panel.removeAttribute('role');
          panel.removeAttribute('aria-labelledby');
        } else {
          panel.setAttribute('hidden', '');
        }
        continue;
      }
      if (!currentSet.has(id)) {
        panel.setAttribute('hidden', '');
        continue;
      }
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', `location-lore-tab-${id}`);
      if (id === activeTab) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', 'until-found');
      }
    }
    if (activeTab === 'cosmic') {
      const cosmic = ensureCosmicMounted();
      if (cosmic && cosmicTopic) cosmic.showTopic(cosmicTopic);
    } else if (activeTab === 'observatory') {
      ensureObservatoryMounted();
    } else if (activeTab === 'sky') {
      const sky = ensureSkyMounted();
      sky?.activate(skyEvent);
    }
    if (activeTab !== 'sky') {
      skyController?.deactivate();
    }
  }

  function syncTabs() {
    const locale = getLocale();
    const L = text => labelFor(text, locale);
    availableTabs = tabsForPlace(lore?.id);
    if (dialog.dataset) {
      dialog.dataset.hasTabs = availableTabs.length ? 'true' : 'false';
    }
    if (!tabsBar) return;
    if (!availableTabs.length) {
      tabsBar.hidden = true;
      tabsBar.innerHTML = '';
      selectTab('overview');
      return;
    }
    tabsBar.hidden = false;
    tabsBar.setAttribute('aria-label', L('Lore sections'));
    tabsBar.innerHTML = availableTabs.map((tab, index) => {
      const selected = index === 0;
      return `<button type="button" role="tab" id="location-lore-tab-${tab.id}" data-lore-tab="${tab.id}" aria-selected="${selected ? 'true' : 'false'}" tabindex="${selected ? '0' : '-1'}"${selected ? ' focusgroupstart' : ''}>${escape(L(tab.label))}</button>`;
    }).join('');
    if (lore?.id === 'worlds') {
      ensureCosmicMounted();
      ensureObservatoryMounted();
    } else if (lore?.id === 'azeroth') {
      ensureSkyMounted();
    }
    selectTab('overview');
  }

  for (const [id, panel] of Object.entries(panels)) {
    panel?.addEventListener('beforematch', () => {
      if (availableTabs.some(tab => tab.id === id)) {
        selectTab(id, { scrollTabIntoView: true });
      }
    });
  }

  function load3DUI() {
    if (!ui3DModulePromise) ui3DModulePromise = import('./boss-viewer-3d-ui.js');
    return ui3DModulePromise;
  }

  function disposeInline3D() {
    ++inline3DLoadToken;
    inline3DMode = false;
    inline3DPaused = false;
    inline3DComic = false;
    if (inline3DStage) {
      inline3DStage.dispose();
      inline3DStage = null;
    }
    const spotlight = article?.querySelector?.('.lore-boss-spotlight');
    if (spotlight) {
      spotlight.dataset.viewMode = '2d';
      const toggle = spotlight.querySelector('.boss-stage-3d-toggle');
      if (toggle) toggle.setAttribute('aria-pressed', 'false');
      const canvas2d = spotlight.querySelector('.boss-stage-canvas');
      if (canvas2d) canvas2d.hidden = false;
      const wrap3d = spotlight.querySelector('.boss-stage-3d-wrap');
      if (wrap3d) wrap3d.hidden = true;
      const miniBar = spotlight.querySelector('.boss-stage-3d-minibar');
      if (miniBar) miniBar.hidden = true;
    }
  }

  async function hydrate3DAvailability() {
    if (!lore?.bosses?.length || typeof document === 'undefined') return;
    try {
      const ui = await load3DUI();
      const manifest = await ui.getBoss3DManifestMap();
      cached3DEntries = manifest?.entries || {};
      const cards = article?.querySelectorAll?.('.lore-boss-card');
      cards?.forEach(card => {
        const id = card.dataset.bossId;
        const has3d = Boolean(cached3DEntries[id]);
        const thumb = card.querySelector('.lore-boss-thumb');
        if (has3d && thumb && !thumb.querySelector('.lore-boss-3d-badge')) {
          const badge = document.createElement('span');
          badge.className = 'lore-boss-3d-badge';
          badge.textContent = '3D';
          thumb.appendChild(badge);
        }
      });
      sync3DButtonsForBoss(findBoss(activeBossId) || lore.bosses[0]);
    } catch {
      /* 3D manifest unavailable — keep 2D Blizzard renders cleanly. */
    }
  }

  function sync3DButtonsForBoss(boss) {
    const spotlight = article?.querySelector?.('.lore-boss-spotlight');
    if (!spotlight || !boss) return;
    const has3d = Boolean(cached3DEntries && cached3DEntries[String(boss.id)]);
    const toggleBtn = spotlight.querySelector('.boss-stage-3d-toggle');
    const launchBtn = spotlight.querySelector('.boss-stage-3d-launch');
    if (toggleBtn) toggleBtn.hidden = !has3d;
    if (launchBtn) launchBtn.hidden = !has3d;
    if (!has3d && inline3DMode) disposeInline3D();
  }

  async function enableInline3D(boss, modelIndex = activeModelIndex) {
    const spotlight = article?.querySelector?.('.lore-boss-spotlight');
    if (!spotlight || !boss) return;
    const token = ++inline3DLoadToken;
    const ui = await load3DUI();
    const modelEntry = await ui.getBoss3DEntry(boss.id, modelIndex);
    if (!modelEntry || token !== inline3DLoadToken) return;

    const canReuseStage = Boolean(inline3DStage && inline3DMode);
    if (!canReuseStage) {
      disposeInline3D();
      // Restore current load token after disposeInline3D incremented it
      inline3DLoadToken = token;
    }
    inline3DMode = true;
    spotlight.dataset.viewMode = '3d';
    const toggle = spotlight.querySelector('.boss-stage-3d-toggle');
    if (toggle) toggle.setAttribute('aria-pressed', 'true');
    const canvas2d = spotlight.querySelector('.boss-stage-canvas');
    if (canvas2d) canvas2d.hidden = true;
    const wrap3d = spotlight.querySelector('.boss-stage-3d-wrap');
    const host3d = spotlight.querySelector('.boss-stage-3d-host');
    const loading = wrap3d?.querySelector('.boss-3d-loading');
    const miniBar = spotlight.querySelector('.boss-stage-3d-minibar');
    const miniSelect = miniBar?.querySelector('[data-inline-3d="clip"]');
    const miniPause = miniBar?.querySelector('[data-inline-3d="pause"]');
    const miniComic = miniBar?.querySelector('[data-inline-3d="comic"]');
    if (wrap3d) wrap3d.hidden = false;
    if (loading) loading.hidden = false;

    const L = text => labelFor(text, getLocale());

    try {
      if (canReuseStage && inline3DStage) {
        await inline3DStage.loadModel(modelEntry, { triggerSplash: false });
      } else {
        inline3DStage = await ui.mountInlineBoss3D(host3d, modelEntry, {
          expansion: lore?.instanceMeta?.expansion,
          kind: lore?.instanceMeta?.kind,
          onStateChange: state => {
            inline3DPaused = Boolean(state.paused);
            inline3DComic = state.styleMode === 'comic';
            if (miniPause) {
              miniPause.setAttribute('aria-pressed', inline3DPaused ? 'true' : 'false');
              miniPause.innerHTML = inline3DPaused
                ? `${brandIcon('play', { size: 13 })} ${escape(L('Resume'))}`
                : `${brandIcon('pause', { size: 13 })} ${escape(L('Freeze Pose'))}`;
            }
            if (miniComic) miniComic.setAttribute('aria-pressed', inline3DComic ? 'true' : 'false');
            if (miniSelect && Array.isArray(state.clips)) {
              const key = `${getLocale()}|${state.clips.map(c => c.name).join('|')}`;
              if (miniSelect.dataset.clipsKey !== key) {
                miniSelect.dataset.clipsKey = key;
                miniSelect.innerHTML = state.clips.length
                  ? state.clips.map(c => `<option value="${escape(c.name)}">${escape(c.name)}</option>`).join('')
                  : `<option value="">${escape(L('Static Pose'))}</option>`;
                miniSelect.hidden = state.clips.length <= 1;
              }
              if (state.activeClip) miniSelect.value = state.activeClip;
            }
          },
        });
      }
      if (token !== inline3DLoadToken) return;
      if (miniBar) miniBar.hidden = false;
    } catch {
      if (token === inline3DLoadToken) disposeInline3D();
    } finally {
      if (loading && token === inline3DLoadToken) loading.hidden = true;
    }
  }

  async function launch3DOverlay(boss, modelIndex = activeModelIndex) {
    if (!overlay3D || !boss) return;
    const ui = await load3DUI();
    if (!overlay3DController) {
      overlay3DController = ui.createBoss3DOverlayController(overlay3D, {
        installEnhancements: installDialogEnhancements,
        closeDialog: closeTopLayerDialog,
      });
    }
    const manifest = await ui.getBoss3DManifestMap();
    const entries = manifest?.entries || {};
    const all3DBosses = [];
    for (const b of visibleBosses()) {
      if (entries[String(b.id)]) {
        const idxForBoss = String(b.id) === String(boss.id) ? modelIndex : 0;
        const m = await ui.getBoss3DEntry(b.id, idxForBoss);
        if (m) all3DBosses.push({ boss: b, model3d: m });
      }
    }
    if (!all3DBosses.length) return;
    disposeInline3D();
    await overlay3DController.open({
      boss,
      modelIndex,
      all3DBosses,
      meta: {
        title: lore?.title,
        kind: lore?.instanceMeta?.kind,
        kindLabel: lore?.instanceMeta?.kindLabel,
        expansion: lore?.instanceMeta?.expansion,
      },
      initialBackdrop: 'transparent',
      triggerSplash: true,
    });
  }

  installDialogEnhancements(dialog);
  if (lightbox) installDialogEnhancements(lightbox);

  function visibleBosses() {
    const all = lore?.bosses || [];
    if (activeFloorFilter === 'all') return all;
    return all.filter(b => String(b.floor) === String(activeFloorFilter));
  }

  function findBoss(bossId) {
    return (lore?.bosses || []).find(b => String(b.id) === String(bossId)) || null;
  }

  function clearBossFocus() {
    const focused = article?.querySelectorAll?.('.lore-boss-card.is-focused, .lore-boss-card[data-boss-focused], .lore-boss-card.is-boss-highlighted');
    focused?.forEach(node => {
      node.classList?.remove('is-focused', 'is-boss-highlighted');
      if (node.dataset) delete node.dataset.bossFocused;
      node.querySelector?.('.lore-boss-card-btn')?.setAttribute('aria-pressed', 'false');
    });
  }

  function syncSpotlight(boss, modelIndex = 0) {
    const spotlight = article?.querySelector?.('.lore-boss-spotlight');
    if (!spotlight || !boss) return;
    const models = boss.models || [];
    const safeIdx = models.length ? Math.max(0, Math.min(modelIndex, models.length - 1)) : 0;
    const model = models[safeIdx] || null;
    activeBossId = boss.id;
    activeModelIndex = safeIdx;
    spotlight.dataset.spotlightBossId = String(boss.id);
    spotlight.dataset.modelIndex = String(safeIdx);

    const list = visibleBosses();
    const posInList = Math.max(0, list.findIndex(b => String(b.id) === String(boss.id)));
    const counter = spotlight.querySelector('.boss-stage-counter');
    if (counter) {
      counter.textContent = `${String(posInList + 1).padStart(2, '0')} / ${String(list.length || 1).padStart(2, '0')}`;
    }

    const floorPill = spotlight.querySelector('.boss-stage-floor-pill');
    if (floorPill) floorPill.textContent = boss.floorBadge || '';
    const nameEl = spotlight.querySelector('.boss-stage-name');
    if (nameEl) nameEl.textContent = boss.name || '';
    const captionEl = spotlight.querySelector('.boss-stage-model-caption');
    if (captionEl) {
      const showSub = model?.name && model.name.toLowerCase() !== String(boss.name || '').toLowerCase();
      captionEl.textContent = showSub ? model.name : '';
      captionEl.hidden = !showSub;
    }
    const summaryEl = spotlight.querySelector('.boss-stage-summary');
    if (summaryEl) summaryEl.textContent = boss.summary || '';

    const img = spotlight.querySelector('.boss-stage-image');
    if (img && model) {
      if (img.getAttribute('src') !== model.url) {
        img.classList.add('is-swapping');
        const finishSwap = () => img.classList.remove('is-swapping');
        img.addEventListener('load', finishSwap, { once: true });
        img.addEventListener('error', finishSwap, { once: true });
        img.src = model.url;
        setTimeout(finishSwap, 260);
      }
      img.alt = model.name || boss.name || '';
      img.classList.toggle('is-local-art', Boolean(model.isLocal));
    }

    const canvasBtn = spotlight.querySelector('.boss-stage-canvas');
    if (canvasBtn) {
      const L = text => labelFor(text, getLocale());
      canvasBtn.setAttribute('aria-label', `${boss.name}: ${L('Inspect boss render')}`);
    }

    const modelsWrap = spotlight.querySelector('.boss-stage-models');
    if (modelsWrap) {
      if (models.length > 1) {
        modelsWrap.hidden = false;
        modelsWrap.innerHTML = models.map((m, i) =>
          `<button type="button" class="boss-model-chip" data-boss-action="select-model" data-model-index="${i}" aria-pressed="${i === safeIdx ? 'true' : 'false'}">${escape(m.name || boss.name)}</button>`).join('');
      } else {
        modelsWrap.hidden = true;
        modelsWrap.innerHTML = '';
      }
    }

    const locateBtn = spotlight.querySelector('.boss-stage-locate');
    if (locateBtn) locateBtn.hidden = !boss.hasPosition;

    const navWrap = spotlight.querySelector('.boss-stage-nav');
    if (navWrap) navWrap.hidden = list.length <= 1;

    sync3DButtonsForBoss(boss);
    if (inline3DMode && cached3DEntries?.[String(boss.id)]) {
      enableInline3D(boss, safeIdx);
    }
  }

  function syncLightbox() {
    if (!lightbox) return;
    const boss = findBoss(activeBossId) || visibleBosses()[0];
    if (!boss) return;
    const models = boss.models || [];
    const model = models[activeModelIndex] || models[0];
    if (!model) return;
    const list = visibleBosses();
    const pos = Math.max(0, list.findIndex(b => String(b.id) === String(boss.id)));
    const locale = getLocale();
    const L = text => labelFor(text, locale);

    const kicker = lightbox.querySelector('.boss-lightbox-kicker');
    if (kicker) kicker.textContent = `${lore?.title || ''} · ${boss.floorBadge} · ${String(pos + 1).padStart(2, '0')} / ${String(list.length || 1).padStart(2, '0')}`;
    const lbTitle = lightbox.querySelector('#boss-lightbox-title');
    if (lbTitle) lbTitle.textContent = boss.name || '';
    const img = lightbox.querySelector('.boss-lightbox-img');
    if (img) {
      img.src = model.url;
      img.alt = model.name || boss.name || '';
      img.classList.toggle('is-local-art', Boolean(model.isLocal));
    }
    const caption = lightbox.querySelector('.boss-lightbox-caption');
    if (caption) {
      const showSub = model.name && model.name.toLowerCase() !== String(boss.name || '').toLowerCase();
      caption.textContent = showSub ? model.name : boss.summary || '';
    }
    const modelsWrap = lightbox.querySelector('.boss-lightbox-models');
    if (modelsWrap) {
      if (models.length > 1) {
        modelsWrap.hidden = false;
        modelsWrap.innerHTML = models.map((m, i) =>
          `<button type="button" class="boss-model-chip" data-lightbox-model="${i}" aria-pressed="${i === activeModelIndex ? 'true' : 'false'}">${escape(m.name || boss.name)}</button>`).join('');
      } else {
        modelsWrap.hidden = true;
        modelsWrap.innerHTML = '';
      }
    }
    const prevBtn = lightbox.querySelector('[data-lightbox-action="prev"]');
    const nextBtn = lightbox.querySelector('[data-lightbox-action="next"]');
    if (prevBtn) { prevBtn.hidden = list.length <= 1; prevBtn.setAttribute('aria-label', L('Previous boss')); }
    if (nextBtn) { nextBtn.hidden = list.length <= 1; nextBtn.setAttribute('aria-label', L('Next boss')); }
    const closeBtn = lightbox.querySelector('.boss-lightbox-close');
    if (closeBtn) closeBtn.setAttribute('aria-label', L('Close boss render'));
  }

  function applyFloorFilter(floorValue) {
    activeFloorFilter = String(floorValue || 'all');
    const filterButtons = article?.querySelectorAll?.('[data-boss-floor-filter]');
    filterButtons?.forEach(btn => {
      btn.setAttribute('aria-pressed', btn.dataset.bossFloorFilter === activeFloorFilter ? 'true' : 'false');
    });
    const cards = article?.querySelectorAll?.('.lore-boss-card');
    cards?.forEach(card => {
      const matches = activeFloorFilter === 'all' || card.dataset.bossFloor === activeFloorFilter;
      card.hidden = !matches;
    });
    const list = visibleBosses();
    if (list.length && !list.some(b => String(b.id) === String(activeBossId))) {
      selectBoss(list[0].id, { scrollToSpotlight: false, highlightCard: false });
    } else {
      const current = findBoss(activeBossId) || list[0];
      if (current) syncSpotlight(current, activeModelIndex);
    }
  }

  function selectBoss(bossId, { scrollToSpotlight = false, scrollCard = false, highlightCard = true, focusSpotlight = false } = {}) {
    const boss = findBoss(bossId);
    if (!boss || !article) return null;
    if (activeFloorFilter !== 'all' && String(boss.floor) !== String(activeFloorFilter)) {
      applyFloorFilter('all');
    }
    clearBossFocus();
    syncSpotlight(boss, 0);
    const safeId = String(boss.id).replace(/["\\]/g, '\\$&');
    const card = article.querySelector(`.lore-boss-card[data-boss-id="${safeId}"]`);
    if (card) {
      card.classList?.add('is-focused');
      if (highlightCard) card.classList?.add('is-boss-highlighted');
      if (card.dataset) card.dataset.bossFocused = 'true';
      card.querySelector?.('.lore-boss-card-btn')?.setAttribute('aria-pressed', 'true');
    }
    if (scrollToSpotlight) {
      const spotlight = article.querySelector('.lore-boss-spotlight');
      spotlight?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    } else if (scrollCard && card) {
      card.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    }
    if (focusSpotlight) {
      const stageHeading = article.querySelector('.boss-stage-name');
      stageHeading?.focus?.({ preventScroll: true });
    }
    if (lightbox?.open) syncLightbox();
    return card;
  }

  function stepBoss(delta) {
    const list = visibleBosses();
    if (list.length <= 1) return;
    const currentIdx = Math.max(0, list.findIndex(b => String(b.id) === String(activeBossId)));
    const nextIdx = (currentIdx + delta + list.length) % list.length;
    selectBoss(list[nextIdx].id, { scrollToSpotlight: false, highlightCard: false });
  }

  function openLightbox() {
    if (!lightbox) return;
    syncLightbox();
    if (!lightbox.open) lightbox.showModal();
  }

  if (lightbox) {
    lightbox.addEventListener('click', event => {
      const navBtn = event.target.closest('[data-lightbox-action]');
      if (navBtn) {
        stepBoss(navBtn.dataset.lightboxAction === 'prev' ? -1 : 1);
        return;
      }
      const modelBtn = event.target.closest('[data-lightbox-model]');
      if (modelBtn) {
        const idx = Number(modelBtn.dataset.lightboxModel);
        const boss = findBoss(activeBossId);
        if (boss && Number.isFinite(idx)) {
          syncSpotlight(boss, idx);
          syncLightbox();
        }
      }
    });
    lightbox.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); stepBoss(-1); }
      else if (event.key === 'ArrowRight') { event.preventDefault(); stepBoss(1); }
    });
  }

  function notifyModal3DActive(active) {
    if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(new CustomEvent('wowcosmos:modal-3d-active', { detail: { active: Boolean(active) } }));
    }
  }

  function disposeTitan3D() {
    ++titan3DLoadToken;
    titan3DPaused = false;
    titan3DComic = false;
    if (titan3DStage) {
      titan3DStage.dispose();
      titan3DStage = null;
    }
    const showcase = article?.querySelector?.('.lore-titan-showcase');
    if (showcase) {
      const host = showcase.querySelector('.lore-titan-stage-host');
      if (host) host.innerHTML = '';
      const loading = showcase.querySelector('.lore-titan-loading');
      if (loading) loading.hidden = true;
      const minibar = showcase.querySelector('.lore-titan-minibar');
      if (minibar) minibar.hidden = true;
    }
    notifyModal3DActive(false);
  }

  async function mountTitan3D(titanModel) {
    if (!titanModel?.slug || !article) return;
    const showcase = article.querySelector('.lore-titan-showcase');
    if (!showcase) return;
    const host = showcase.querySelector('.lore-titan-stage-host');
    const loading = showcase.querySelector('.lore-titan-loading');
    const minibar = showcase.querySelector('.lore-titan-minibar');
    const clipSelect = minibar?.querySelector('[data-titan-3d="clip"]');
    const pauseBtn = minibar?.querySelector('[data-titan-3d="pause"]');
    const comicBtn = minibar?.querySelector('[data-titan-3d="comic"]');
    if (!host) return;

    disposeTitan3D();
    const token = ++titan3DLoadToken;
    notifyModal3DActive(true);
    if (loading) loading.hidden = false;
    const L = text => labelFor(text, getLocale());

    try {
      const ui = await load3DUI();
      if (token !== titan3DLoadToken) return;
      const modelEntry = await ui.getShowcase3DEntry(titanModel.slug);
      if (!modelEntry || token !== titan3DLoadToken) {
        if (token === titan3DLoadToken && loading) loading.hidden = true;
        return;
      }
      titan3DStage = await ui.mountInlineBoss3D(host, modelEntry, {
        transparent: true,
        plinthMode: 'themed',
        lighting: titanModel.lighting || modelEntry.lighting || 'gold',
        turntable: true,
        onStateChange: state => {
          titan3DPaused = Boolean(state.paused);
          titan3DComic = state.styleMode === 'comic';
          if (pauseBtn) {
            pauseBtn.setAttribute('aria-pressed', titan3DPaused ? 'true' : 'false');
            pauseBtn.innerHTML = titan3DPaused
              ? `${brandIcon('play', { size: 13 })} ${escape(L('Resume'))}`
              : `${brandIcon('pause', { size: 13 })} ${escape(L('Freeze Pose'))}`;
          }
          if (comicBtn) comicBtn.setAttribute('aria-pressed', titan3DComic ? 'true' : 'false');
          if (clipSelect && Array.isArray(state.clips)) {
            const key = `${getLocale()}|${state.clips.map(c => c.name).join('|')}`;
            if (clipSelect.dataset.clipsKey !== key) {
              clipSelect.dataset.clipsKey = key;
              clipSelect.innerHTML = state.clips.length
                ? state.clips.map(c => `<option value="${escape(c.name)}">${escape(c.name)}</option>`).join('')
                : `<option value="">${escape(L('Static Pose'))}</option>`;
              clipSelect.hidden = state.clips.length <= 1;
            }
            if (state.activeClip) clipSelect.value = state.activeClip;
          }
        },
      });
      if (token !== titan3DLoadToken) {
        titan3DStage?.dispose();
        titan3DStage = null;
        return;
      }
      titan3DStage.playClip('Stand', { fade: 0.2 });
      const canvas = host.querySelector('canvas');
      if (canvas) canvas.setAttribute('aria-label', `${titanModel.title} · ${L('In-game Titan model')}`);
      if (minibar) minibar.hidden = false;
      requestAnimationFrame(() => titan3DStage?.resize?.());
    } catch {
      if (token === titan3DLoadToken) disposeTitan3D();
    } finally {
      if (loading && token === titan3DLoadToken) loading.hidden = true;
    }
  }

  async function launchTitan3DOverlay(titanModel) {
    if (!overlay3D || !titanModel?.slug) return;
    const ui = await load3DUI();
    if (!overlay3DController) {
      overlay3DController = ui.createBoss3DOverlayController(overlay3D, {
        installEnhancements: installDialogEnhancements,
        closeDialog: closeTopLayerDialog,
      });
    }
    titan3DStage?.setPaused(true);
    titan3DStage?.setSuspended(true);
    overlay3D.addEventListener('close', () => {
      if (dialog.open && titan3DStage) {
        titan3DStage.setSuspended(false);
        titan3DStage.setPaused(titan3DPaused);
        titan3DStage.resize?.();
      }
    }, { once: true });
    await overlay3DController.openShowcase(titanModel.slug, {
      title: titanModel.title || lore?.title,
      subtitle: lore?.title,
      kicker: titanModel.trait || titanModel.context || 'Pantheon',
      lighting: titanModel.lighting || 'gold',
      initialBackdrop: titanModel.backdrop || 'argus',
      triggerSplash: true,
    });
  }

  dialog.addEventListener('close', () => {
    disposeInline3D();
    disposeTitan3D();
    skyController?.deactivate();
    if (lightbox?.open) lightbox.close();
    if (overlay3D?.open) overlay3D.close();
    clearBossFocus();
    if (music) resetZoneMusic(music);
    if (videos) resetVideoFacades(videos);
  });

  dialog.addEventListener('change', event => {
    const inlineClip = event.target?.closest?.('[data-inline-3d="clip"]');
    if (inlineClip && inline3DStage && inlineClip.value) {
      inline3DStage.playClip(inlineClip.value);
      return;
    }
    const titanClip = event.target?.closest?.('[data-titan-3d="clip"]');
    if (titanClip && titan3DStage && titanClip.value) {
      titan3DStage.playClip(titanClip.value);
    }
  });

  dialog.addEventListener('click', event => {
    const tabBtn = event.target.closest?.('[data-lore-tab]');
    if (tabBtn) {
      selectTab(tabBtn.dataset.loreTab, { scrollTabIntoView: true });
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
    const titanBtn = event.target.closest('[data-titan-3d]');
    if (titanBtn) {
      const cmd = titanBtn.getAttribute('data-titan-3d');
      if (cmd === 'pause' && titan3DStage) titan3DStage.setPaused(!titan3DPaused);
      else if (cmd === 'comic' && titan3DStage) titan3DStage.applyStyleMode(titan3DComic ? 'classic' : 'comic');
      else if (cmd === 'overlay' && lore?.titanModel) launchTitan3DOverlay(lore.titanModel);
      return;
    }
    const inlineBtn = event.target.closest('[data-inline-3d]');
    if (inlineBtn && inline3DStage) {
      const cmd = inlineBtn.getAttribute('data-inline-3d');
      if (cmd === 'pause') inline3DStage.setPaused(!inline3DPaused);
      else if (cmd === 'comic') inline3DStage.applyStyleMode(inline3DComic ? 'classic' : 'comic');
      return;
    }
    const floorBtn = event.target.closest('[data-boss-floor-filter]');
    if (floorBtn) {
      applyFloorFilter(floorBtn.dataset.bossFloorFilter);
      return;
    }
    const cardBtn = event.target.closest('[data-boss-select]');
    if (cardBtn) {
      selectBoss(cardBtn.dataset.bossSelect, { scrollToSpotlight: true, highlightCard: false });
      return;
    }
    const actionBtn = event.target.closest('[data-boss-action]');
    if (actionBtn) {
      const action = actionBtn.dataset.bossAction;
      if (action === 'prev') stepBoss(-1);
      else if (action === 'next') stepBoss(1);
      else if (action === 'expand') {
        if (inline3DMode) launch3DOverlay(findBoss(activeBossId), activeModelIndex);
        else openLightbox();
      } else if (action === 'toggle-3d') {
        const boss = findBoss(activeBossId);
        if (inline3DMode) disposeInline3D();
        else if (boss) enableInline3D(boss, activeModelIndex);
      } else if (action === 'launch-3d-overlay') {
        const boss = findBoss(activeBossId);
        if (boss) launch3DOverlay(boss, activeModelIndex);
      } else if (action === 'select-model') {
        const idx = Number(actionBtn.dataset.modelIndex);
        const boss = findBoss(activeBossId);
        if (boss && Number.isFinite(idx)) syncSpotlight(boss, idx);
      } else if (action === 'locate') {
        const boss = findBoss(activeBossId);
        if (boss && typeof CustomEvent !== 'undefined') {
          dialog.dispatchEvent(new CustomEvent('wowcosmos:locate-boss', {
            bubbles: true,
            detail: {
              instanceId: lore?.instanceMeta?.id || lore?.id,
              bossId: boss.id,
              bossName: boss.name,
              floor: boss.floor,
            },
          }));
          closeTopLayerDialog(dialog);
        }
      }
    }
  });

  dialog.addEventListener('keydown', event => {
    const tabBtn = event.target?.closest?.('[data-lore-tab]');
    if (tabBtn && availableTabs.length > 1 && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const index = availableTabs.findIndex(tab => tab.id === activeTab);
      const next = event.key === 'Home' ? 0
        : event.key === 'End' ? availableTabs.length - 1
        : (index + (event.key === 'ArrowRight' ? 1 : -1) + availableTabs.length) % availableTabs.length;
      const nextId = availableTabs[next].id;
      selectTab(nextId, { scrollTabIntoView: true });
      tabsBar?.querySelector(`[data-lore-tab="${nextId}"]`)?.focus();
      return;
    }
    if (!lore?.bosses?.length) return;
    if (event.target?.closest?.('.lore-boss-spotlight')) {
      if (event.key === 'ArrowLeft') { event.preventDefault(); stepBoss(-1); }
      else if (event.key === 'ArrowRight') { event.preventDefault(); stepBoss(1); }
    }
  });

  function update(next) {
    const locale = getLocale();
    if (next === entry && dialog.dataset.locale === locale) return;
    if (dialog.open) dialog.close();
    entry = next;
    lore = locationLore(entry, locale);
    activeFloorFilter = 'all';
    activeBossId = lore.instanceMeta?.initialBossId ?? lore.bosses?.[0]?.id ?? null;
    activeModelIndex = 0;
    if (dialog.dataset) {
      dialog.dataset.hasBosses = lore.bosses?.length ? 'true' : 'false';
      if (lore.instanceMeta?.kind) dialog.dataset.instanceKind = lore.instanceMeta.kind;
      else delete dialog.dataset.instanceKind;
    }
    syncTabs();
    const needsTitanShowcase = Boolean(lore.titanModel && !article.querySelector('.lore-titan-showcase'));
    const needsBossRoster = Boolean(lore.bosses?.length && !article.querySelector('.lore-boss-roster'));
    if (!needsTitanShowcase && !needsBossRoster && dialog.dataset.route === entry.hash && (locale === 'en' && !dialog.dataset.locale || dialog.dataset.locale === locale)) return;
    dialog.dataset.route = entry.hash;
    dialog.dataset.locale = locale;
    title.textContent = lore.title;
    context.textContent = lore.context || '';
    article.innerHTML = renderLocationLore(lore, locale, socialPath(entry));
  }

  function open({ preserveScroll = false, tab = 'overview', skyEvent, cosmicTopic } = {}) {
    if (music) renderPlaceMusic(music, lore.id, entry?.edition, entry?.expansion);
    renderAtlasArchiveShelf(archives, lore.id, { edition: entry?.edition, expansion: entry?.expansion });
    if (videos) renderPlaceVideos(videos, lore.id, { edition: entry?.edition, expansion: entry?.expansion });
    if (books) renderPlaceBookLinks(books, lore.id, lore.references, getLocale());
    if (!dialog.open) dialog.showModal();
    selectTab(tab, { scrollTabIntoView: tab !== 'overview', skyEvent, cosmicTopic });
    if (!preserveScroll) dialog.scrollTop = 0;
    if (lore?.bosses?.length) hydrate3DAvailability();
    if (lore?.titanModel) mountTitan3D(lore.titanModel);
  }

  function close() {
    closeTopLayerDialog(dialog);
  }

  function setAvailableCosmicDestinations(destinations) {
    availableCosmicDestinations = destinations ? new Set(destinations) : null;
    if (cosmicController && availableCosmicDestinations) {
      cosmicController.refresh(availableCosmicDestinations);
    }
  }

  function focusBoss(bossId, { openDialog = true, fromMap = false } = {}) {
    if (bossId == null || !article) return null;
    if (openDialog && !dialog.open) open({ preserveScroll: true });
    const card = selectBoss(bossId, {
      scrollToSpotlight: false,
      scrollCard: !fromMap,
      highlightCard: true,
      focusSpotlight: fromMap,
    });
    if (fromMap) {
      const spotlight = article.querySelector('.lore-boss-spotlight');
      spotlight?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    } else if (card) {
      card.focus?.({ preventScroll: true });
    }
    return card;
  }

  return { update, open, close, focusBoss, selectTab, setAvailableCosmicDestinations };
}
