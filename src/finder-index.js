import { catalogForExpansion, editions } from './editions.js';
import { getLocale, tr } from './i18n.js';
import { atlasPath } from './social-catalog.js';
import { availableAtExpansion, expansions, foreverExpansion } from './expansion-timeline.js';
import { distantWorldCatalog } from './distant-world-catalog.js';
import { skyRecords } from './worlds-sky-catalog.js';
import { routes, stops } from './travel.js';
import { routeKinds } from './geometry.js';
import { portalDestination, portalLinksFor, worldPortalLinks } from './world-portals.js';
import { instanceHubById, instanceHubs } from './instances.js';
import { orderHallPortalLinks } from './legion-order-halls.js';
import { telAbim } from './azeroth-islands.js';
import { sightings } from './celestial-sightings-data.js';

const eras = [...expansions, foreverExpansion];
const portalAreas = new Set([...Object.keys(worldPortalLinks), ...Object.keys(orderHallPortalLinks), 'blasted-lands']);
const realmAliases = { 'throne-of-the-tides': 'Abyssal Maw', 'vortex-pinnacle': 'Skywall', 'zephras-isle': 'Skywall' };
const distantWorldIds = new Set(distantWorldCatalog.map(world => world.id));
// The ship on Argus also has a navigable zone with a different ID.
const unlisted = new Set([...sightings.map(({ id }) => id), 'the-vindicaar', 'the-arcatraz', 'the-mechanar', 'the-botanica', 'the-eye']);

const finderUi = {
  fr: {
    'Dungeons & Raids': 'Donjons et raids',
    Dungeon: 'Donjon',
    Raid: 'Raid',
    'Instance hub': 'Complexe d’instances',
    'World map': 'Carte du monde',
    'Cosmic map': 'Carte cosmique',
    'Atlas era': 'Époque de l’atlas',
    'Island of Azeroth': 'Île d’Azeroth',
    Portal: 'Portail',
    'Travel stop': 'Étape de voyage',
    'Distant worlds': 'Mondes lointains',
    Ship: 'Navire',
    Zeppelin: 'Zeppelin',
    Tram: 'Tram',
    Airship: 'Aéronef',
    'Star of Azeroth': 'Étoile d’Azeroth',
    'Draenor moon': 'Lune de Draenor',
    'Outland sky sighting': 'Observation du ciel de l’Outreterre',
    'Celestial displays': 'Affichages célestes',
    'Warcraft cosmology': 'Cosmologie de Warcraft',
    'Sky events': 'Événements célestes',
    'Azeroth sky event': 'Événement céleste d’Azeroth',
  },
  es: {
    'Dungeons & Raids': 'Mazmorras y bandas',
    Dungeon: 'Mazmorra',
    Raid: 'Banda',
    'Instance hub': 'Complejo de instancias',
    'World map': 'Mapa del mundo',
    'Cosmic map': 'Mapa cósmico',
    'Atlas era': 'Época del atlas',
    'Island of Azeroth': 'Isla de Azeroth',
    Portal: 'Portal',
    'Travel stop': 'Parada de viaje',
    'Distant worlds': 'Mundos distantes',
    Ship: 'Barco',
    Zeppelin: 'Zepelín',
    Tram: 'Tranvía',
    Airship: 'Aeroplano',
    'Star of Azeroth': 'Estrella de Azeroth',
    'Draenor moon': 'Luna de Draenor',
    'Outland sky sighting': 'Avistamiento del cielo de Terrallende',
    'Celestial displays': 'Exhibiciones celestiales',
    'Warcraft cosmology': 'Cosmología de Warcraft',
    'Sky events': 'Eventos del cielo',
    'Azeroth sky event': 'Evento del cielo de Azeroth',
  },
  de: {
    'Dungeons & Raids': 'Dungeons & Schlachtzüge',
    Dungeon: 'Dungeon',
    Raid: 'Schlachtzug',
    'Instance hub': 'Instanzkomplex',
    'World map': 'Weltkarte',
    'Cosmic map': 'Kosmische Karte',
    'Atlas era': 'Atlas-Ära',
    'Island of Azeroth': 'Insel von Azeroth',
    Portal: 'Portal',
    'Travel stop': 'Reisepunkt',
    'Distant worlds': 'Ferne Welten',
    Ship: 'Schiff',
    Zeppelin: 'Zeppelin',
    Tram: 'Tiefenbahn',
    Airship: 'Luftschiff',
    'Star of Azeroth': 'Stern von Azeroth',
    'Draenor moon': 'Mond von Draenor',
    'Outland sky sighting': 'Himmelsbeobachtung der Scherbenwelt',
    'Celestial displays': 'Himmelsdarstellungen',
    'Warcraft cosmology': 'Warcraft-Kosmologie',
    'Sky events': 'Himmelsereignisse',
    'Azeroth sky event': 'Himmelsereignis von Azeroth',
  },
  it: {
    'Dungeons & Raids': 'Spedizioni e incursioni',
    Dungeon: 'Spedizione',
    Raid: 'Incursione',
    'Instance hub': 'Complesso di istanze',
    'World map': 'Mappa del mondo',
    'Cosmic map': 'Mappa cosmica',
    'Atlas era': 'Epoca dell’atlante',
    'Island of Azeroth': 'Isola di Azeroth',
    Portal: 'Portale',
    'Travel stop': 'Fermata di viaggio',
    'Distant worlds': 'Mondi lontani',
    Ship: 'Nave',
    Zeppelin: 'Zeppelin',
    Tram: 'Tram',
    Airship: 'Aeronave',
    'Star of Azeroth': 'Stella di Azeroth',
    'Draenor moon': 'Luna di Draenor',
    'Outland sky sighting': 'Avvistamento del cielo delle Terre Esterne',
    'Celestial displays': 'Esposizioni celesti',
    'Warcraft cosmology': 'Cosmologia di Warcraft',
    'Sky events': 'Eventi celesti',
    'Azeroth sky event': 'Evento celeste di Azeroth',
  },
};

function label(text, locale) {
  if (!text || !locale || locale === 'en') return text;
  const translated = tr(text, locale);
  if (translated !== text) return translated;
  return finderUi[locale]?.[text] || text;
}

export const finderCategories = [
  ['all', 'All'], ['places', 'Places'], ['instances', 'Dungeons & Raids'], ['worlds', 'Worlds'], ['sky', 'Sky'], ['travel', 'Travel'],
];

function normalize(text) {
  return text.toLowerCase().normalize('NFKD').replace(/\p{M}|[’'ʻ]/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function eraNames(era, locale = 'en') {
  if (era.id === 'midnight') return `${label('Midnight', locale)} ${label('Retail', locale)}`;
  return label(era.name, locale);
}

export function createFinderIndex(sceneEntries = [], locale = getLocale()) {
  const T = value => label(value, locale);
  const entries = [...sceneEntries];
  for (const era of eras) {
    const edition = era.edition || 'retail';
    const catalog = catalogForExpansion(editions[edition], era);
    const path = (kind, id) => atlasPath(kind, id, edition, era);
    const expansion = era.id;
    const eraLabel = eraNames(era);
    entries.push(
      { key: 'world', name: 'Azeroth', category: 'worlds', subtitle: 'World map', path: path('world'), expansion },
      { key: 'worlds', name: 'Great Dark Beyond', category: 'worlds', subtitle: 'Cosmic map', path: path('worlds'), expansion },
      { key: 'era/' + expansion, name: era.name, category: 'places', subtitle: 'Atlas era', aliases: eraLabel, path: era.regions ? path('region', era.regions[0]) : path('world'), expansion },
    );
    for (const [id, name] of [['white-lady', 'White Lady'], ['blue-child', 'Blue Child']]) {
      entries.push({ key: 'moon/' + id, name, category: 'sky', subtitle: 'Moon of Azeroth', path: path('worlds') + '/moon/' + id, expansion });
    }
    const worlds = new Set(catalog.worlds);
    for (const region of catalog.regions) {
      const { id, name, subtitle, world, instanceKind, instanceBosses, instanceHubId, instanceNames } = region;
      if (unlisted.has(id) || !availableAtExpansion(era, id)) continue;
      if (instanceKind) {
        const kindWord = instanceKind === 'raid' ? 'Raid' : 'Dungeon';
        const hub = instanceHubId ? instanceHubById.get(instanceHubId) : null;
        const parentPlace = catalog.zoneById.get(region.mapParentZone) || catalog.regionById.get(region.mapParent);
        const bossNamesEn = (instanceBosses || []).map(boss => boss.name).filter(Boolean);
        const bossNamesLoc = locale && locale !== 'en'
          ? (instanceBosses || []).map(boss => boss.names?.[locale]).filter(Boolean)
          : [];
        const rawAliases = [
          kindWord,
          realmAliases[id],
          hub && !unlisted.has(hub.id) ? hub.name : null,
          parentPlace?.name,
          ...bossNamesEn,
        ].filter(Boolean);
        const localizedAliases = [
          T(kindWord),
          instanceNames?.[locale],
          ...bossNamesLoc,
        ].filter(Boolean);
        const instSub = [kindWord, parentPlace?.name].filter(Boolean).join(' · ');
        entries.push({
          key: 'instance/' + id,
          name: instanceNames?.[locale] || name,
          category: 'instances',
          subtitle: instSub,
          localizedSubtitle: [T(kindWord), parentPlace?.name ? T(parentPlace.name) : ''].filter(Boolean).join(' · '),
          aliases: rawAliases.join(' '),
          rawAliases,
          localizedAliases,
          bossNames: [...bossNamesEn, ...bossNamesLoc],
          path: path('region', id),
          expansion,
        });
        continue;
      }
      const category = worlds.has(id) || distantWorldIds.has(id) ||
        (['elemental-plane', 'skywall'].includes(world) && !region.surfaceParent) ? 'worlds' : 'places';
      entries.push({ key: 'region/' + id, name, category, subtitle, aliases: realmAliases[id], path: path('region', id), expansion });
    }
    for (const place of catalog.zones) {
      const { id, name, region, zone, chartLabel, instanceKind, instanceBosses, instanceNames } = place;
      if ([id, region, zone].some(part => unlisted.has(part)) || !availableAtExpansion(era, region)) continue;
      const kind = place.kind === 'capital' ? 'city' : 'zone';
      const placePath = path(kind, id);
      const subtitle = catalog.regionById.get(region)?.name;
      if (id === region) continue;
      if (instanceKind) {
        const kindWord = instanceKind === 'raid' ? 'Raid' : 'Dungeon';
        const bossNamesEn = (instanceBosses || []).map(boss => boss.name).filter(Boolean);
        const bossNamesLoc = locale && locale !== 'en'
          ? (instanceBosses || []).map(boss => boss.names?.[locale]).filter(Boolean)
          : [];
        const rawAliases = [kindWord, chartLabel, subtitle, ...bossNamesEn].filter(Boolean);
        entries.push({
          key: 'instance/' + id,
          name: instanceNames?.[locale] || name,
          category: 'instances',
          subtitle: [kindWord, subtitle].filter(Boolean).join(' · '),
          localizedSubtitle: [T(kindWord), subtitle ? T(subtitle) : ''].filter(Boolean).join(' · '),
          aliases: rawAliases.join(' '),
          rawAliases,
          localizedAliases: [T(kindWord), instanceNames?.[locale], ...bossNamesLoc].filter(Boolean),
          bossNames: [...bossNamesEn, ...bossNamesLoc],
          path: placePath,
          expansion,
        });
      } else {
        entries.push({
          key: 'place/' + id, name, aliases: chartLabel, category: 'places', subtitle, path: placePath, expansion,
        });
      }
      const action = kind === 'city' ? 'landmark' : 'hub';
      for (const [index, marker] of (kind === 'city' ? place.landmarks || [] : place.hubs || []).entries()) {
        entries.push({
          key: `marker/${id}/${marker.name}`, name: marker.name, category: 'places', subtitle: name,
          path: placePath, expansion, action, id: index,
        });
      }
    }
    for (const hub of instanceHubs) {
      if (hub.id === 'hub-tempest-keep') continue;
      const availableMembers = hub.members.filter(memberId =>
        !unlisted.has(memberId) &&
        (catalog.regionById.has(memberId) || catalog.zoneById.has(memberId)) &&
        availableAtExpansion(era, memberId));
      if (!availableMembers.length) continue;
      const parentPlace = catalog.zoneById.get(hub.parentZone) || catalog.regionById.get(hub.parentRegion);
      if (!parentPlace) continue;
      const parentKind = catalog.regionById.has(parentPlace.id) ? 'region' : parentPlace.kind === 'capital' ? 'city' : 'zone';
      entries.push({
        key: 'instance-hub/' + hub.id,
        name: hub.name,
        category: 'instances',
        subtitle: ['Instance hub', parentPlace.name].filter(Boolean).join(' · '),
        localizedSubtitle: [T('Instance hub'), T(parentPlace.name)].filter(Boolean).join(' · '),
        aliases: 'Instance hub ' + parentPlace.name,
        path: path(parentKind, parentPlace.id),
        expansion,
        action: 'instance-hub',
        id: hub.id,
      });
    }
    if (edition === 'retail') {
      const state = { edition, catalog, expansion: era };
      for (const area of portalAreas) {
        const from = catalog.regionById.get(area) || catalog.zoneById.get(area);
        if (!from || unlisted.has(area) || !availableAtExpansion(era, from.region || area)) continue;
        for (const link of portalLinksFor(state, area)) {
          if (link.instanceKind || link.instanceHub) continue;
          const destination = portalDestination(state, link);
          if (!destination || unlisted.has(destination.id)) continue;
          entries.push({
            key: `portal/${link.name}/${area}`, name: link.name, category: 'travel', subtitle: from.name,
            aliases: 'Portal ' + destination.name, rawAliases: ['Portal', destination.name],
            localizedSubtitle: T(from.name), localizedAliases: [T('Portal'), T(destination.name)],
            path: path(destination.kind, destination.id), expansion,
          });
        }
      }
    }
  }
  entries.push({ key: 'place/' + telAbim.id, name: telAbim.name, category: 'places', subtitle: 'Island of Azeroth',
    path: '#retail/world', action: 'sea-landmark', id: telAbim.id, expansion: 'midnight' });
  for (const world of distantWorldCatalog) {
    if (unlisted.has(world.id)) continue;
    entries.push({
      key: 'distant/' + world.id, name: world.name, category: 'worlds',
      subtitle: world.kind + ' · ' + world.realm,
      localizedSubtitle: T(world.kind) + ' · ' + T(world.realm),
      aliases: ['Distant worlds', world.description, world.source[0]].join(' '),
      localizedAliases: [T('Distant worlds'), T(world.description), T(world.source[0])],
      path: '#retail/worlds/world/' + world.id, distantWorld: world.id,
    });
  }
  for (const record of skyRecords) {
    entries.push({
      key: 'sky/' + record.name, name: record.name, category: 'sky', subtitle: record.category,
      aliases: record.category.replace(/s$/, ''), record,
    });
  }
  for (const { id, name, mode, from, to, directed } of routes) {
    const arrow = directed ? ' → ' : ' ↔ ';
    const subtitle = stops[from].name + arrow + stops[to].name;
    entries.push({
      key: 'route/' + id, name, category: 'travel', subtitle,
      localizedSubtitle: T(stops[from].name) + arrow + T(stops[to].name),
      aliases: routeKinds[mode].label, localizedAliases: [T(routeKinds[mode].label)],
      path: '#world', expansion: 'forever', action: 'route', id,
    });
  }
  for (const [id, stop] of Object.entries(stops)) {
    const zone = editions.forever.zoneById.get(stop.zone);
    entries.push({
      key: 'stop/' + id, name: stop.name, category: 'travel', subtitle: zone.name, aliases: 'Travel stop',
      path: atlasPath('zone', zone.id, 'forever', foreverExpansion), expansion: 'forever', action: 'stop', id,
    });
  }
  return entries.map(entry => {
    const localizedName = T(entry.name);
    const localizedSubtitle = entry.localizedSubtitle || T(entry.subtitle);
    const rawTitle = normalize(entry.name);
    const title = normalize(localizedName);
    const era = entry.expansion && eras.find(era => era.id === entry.expansion);
    const localizedAliases = entry.localizedAliases || (entry.aliases ? [T(entry.aliases)] : []);
    const terms = [
      title, rawTitle, localizedSubtitle, entry.subtitle,
      ...localizedAliases, entry.aliases, ...(entry.rawAliases || []),
      era && eraNames(era, locale), era && eraNames(era, 'en'),
    ].filter(Boolean).join(' ');
    const normalizedBosses = entry.bossNames?.length
      ? entry.bossNames.map(normalize).filter(Boolean)
      : undefined;
    return {
      ...entry,
      name: localizedName,
      subtitle: localizedSubtitle,
      title,
      rawTitle: rawTitle !== title ? rawTitle : undefined,
      normalizedBosses,
      eraLabel: era && T(era.name),
      text: normalize(terms),
    };
  });
}

const startingPoints = [
  'worlds', 'world', 'region/argus', 'distant/nashabor', 'moon/white-lady', 'sky/Turalyon’s Hammer',
];

function matchScore(field, phrase, words) {
  return field === phrase ? 0 : field.startsWith(phrase) ? 1 : words.every(word => field.includes(word)) ? 2 : 3;
}

export function findAtlasEntries(index, query, category, expansion) {
  const phrase = normalize(query);
  const words = phrase ? phrase.split(' ') : [];
  const bossScore = entry => {
    if (!entry.normalizedBosses?.length || !phrase) return 3;
    let best = 3;
    for (const boss of entry.normalizedBosses) {
      if (boss === phrase || boss === 'the ' + phrase) return 1.5;
      if (boss.includes(phrase)) best = Math.min(best, 1.8);
      else if (words.every(word => boss.includes(word))) best = Math.min(best, 2.2);
    }
    return best;
  };
  const score = entry => {
    const titleScore = entry.rawTitle
      ? Math.min(matchScore(entry.title, phrase, words), matchScore(entry.rawTitle, phrase, words))
      : matchScore(entry.title, phrase, words);
    return Math.min(titleScore, bossScore(entry));
  };
  const eraOrder = entry => entry.expansion === expansion ? -2 : entry.expansion === 'midnight' ? -1 :
    entry.expansion ? eras.length - eras.findIndex(era => era.id === entry.expansion) : 0;
  const sorted = index.filter(entry =>
    (category === 'all' || entry.category === category) &&
    (words.length ? words.every(word => entry.text.includes(word)) :
      category !== 'all' || startingPoints.includes(entry.key)))
    .sort((a, b) => (words.length ? score(a) - score(b) : category === 'all'
      ? startingPoints.indexOf(a.key) - startingPoints.indexOf(b.key) : 0) ||
      a.name.localeCompare(b.name) || eraOrder(a) - eraOrder(b));
  const seen = new Set();
  return sorted.filter(entry => {
    if (seen.has(entry.key)) return false;
    seen.add(entry.key);
    return true;
  });
}
