import { editions } from './editions.js';
import { atlasPath } from './social-catalog.js';
import { availableAtExpansion, expansions, foreverExpansion } from './expansion-timeline.js';
import { distantWorldCatalog } from './distant-world-catalog.js';
import { skyRecords } from './worlds-sky-catalog.js';
import { routes, stops } from './travel.js';
import { routeKinds } from './geometry.js';
import { portalDestination, portalLinksFor, worldPortalLinks } from './world-portals.js';
import { orderHallPortalLinks } from './legion-order-halls.js';
import { telAbim } from './azeroth-islands.js';
import { sightings } from './celestial-sightings-data.js';

const eras = [...expansions, foreverExpansion];
const portalAreas = new Set([...Object.keys(worldPortalLinks), ...Object.keys(orderHallPortalLinks), 'blasted-lands']);
const realmAliases = { 'throne-of-the-tides': 'Abyssal Maw', 'vortex-pinnacle': 'Skywall', 'zephras-isle': 'Skywall' };
const distantWorldIds = new Set(distantWorldCatalog.map(world => world.id));
// The ship on Argus also has a navigable zone with a different ID.
const unlisted = new Set([...sightings.map(({ id }) => id), 'the-vindicaar']);

export const finderCategories = [
  ['all', 'All'], ['places', 'Places'], ['worlds', 'Worlds'], ['sky', 'Sky'], ['travel', 'Travel'],
];

function normalize(text) {
  return text.toLowerCase().normalize('NFKD').replace(/\p{M}|[’'ʻ]/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function eraNames(era) {
  return era.id === 'midnight' ? 'Midnight Retail' : era.name;
}

export function createFinderIndex(sceneEntries = []) {
  const entries = [...sceneEntries];
  for (const era of eras) {
    const edition = era.edition || 'retail';
    const catalog = editions[edition];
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
      const { id, name, subtitle, world } = region;
      if (unlisted.has(id) || !availableAtExpansion(era, id)) continue;
      const category = worlds.has(id) || distantWorldIds.has(id) ||
        (['elemental-plane', 'skywall'].includes(world) && !region.surfaceParent) ? 'worlds' : 'places';
      entries.push({ key: 'region/' + id, name, category, subtitle, aliases: realmAliases[id], path: path('region', id), expansion });
    }
    for (const place of catalog.zones) {
      const { id, name, region, zone, chartLabel } = place;
      if ([id, region, zone].some(part => unlisted.has(part)) || !availableAtExpansion(era, region)) continue;
      const kind = place.kind === 'capital' ? 'city' : 'zone';
      const placePath = path(kind, id);
      const subtitle = catalog.regionById.get(region)?.name;
      if (id === region) continue;
      entries.push({
        key: 'place/' + id, name, aliases: chartLabel, category: 'places', subtitle, path: placePath, expansion,
      });
      const action = kind === 'city' ? 'landmark' : 'hub';
      for (const [index, marker] of (kind === 'city' ? place.landmarks || [] : place.hubs || []).entries()) {
        entries.push({
          key: `marker/${id}/${marker.name}`, name: marker.name, category: 'places', subtitle: name,
          path: placePath, expansion, action, id: index,
        });
      }
    }
    if (edition === 'retail') {
      const state = { edition, catalog, expansion: era };
      for (const area of portalAreas) {
        const from = catalog.regionById.get(area) || catalog.zoneById.get(area);
        if (!from || unlisted.has(area) || !availableAtExpansion(era, from.region || area)) continue;
        for (const link of portalLinksFor(state, area)) {
          const destination = portalDestination(state, link);
          if (!destination || unlisted.has(destination.id)) continue;
          entries.push({
            key: `portal/${link.name}/${area}`, name: link.name, category: 'travel', subtitle: from.name,
            aliases: 'Portal ' + destination.name, path: path(destination.kind, destination.id), expansion,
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
      key: 'distant/' + world.id, name: world.name, category: 'worlds', subtitle: world.kind + ' · ' + world.realm,
      aliases: ['Distant worlds', world.description, world.source[0]].join(' '),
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
    const subtitle = stops[from].name + (directed ? ' → ' : ' ↔ ') + stops[to].name;
    entries.push({
      key: 'route/' + id, name, category: 'travel', subtitle,
      aliases: routeKinds[mode].label, path: '#world', expansion: 'forever', action: 'route', id,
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
    const title = normalize(entry.name);
    const era = entry.expansion && eras.find(era => era.id === entry.expansion);
    return { ...entry, title, eraLabel: era?.name, text: normalize([title, entry.subtitle, entry.aliases, era && eraNames(era)].filter(Boolean).join(' ')) };
  });
}

const startingPoints = [
  'worlds', 'world', 'region/argus', 'distant/nashabor', 'moon/white-lady', 'sky/Turalyon’s Hammer',
];

export function findAtlasEntries(index, query, category, expansion) {
  const phrase = normalize(query);
  const words = phrase ? phrase.split(' ') : [];
  const score = entry => entry.title === phrase ? 0 : entry.title.startsWith(phrase) ? 1 :
    words.every(word => entry.title.includes(word)) ? 2 : 3;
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
