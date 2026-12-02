import { elementalPlaneCharts } from './elemental-planes.js';
import { islandExpeditions } from './island-expeditions.js';
import { legionInvasionCharts } from './legion-invasions.js';
import { cavernsOfTimeBranches, cavernsOfTimeHub } from './caverns-of-time.js';
import { legionHallCharts, stormheimRealms } from './legion-order-halls.js';
import { playableDistantWorlds } from './playable-distant-worlds.js';
import { instanceCatalog } from './instances-data.js';

export const expansions = [
  { id: 'classic', name: 'Classic', year: 2004, edition: 'classic' },
  { id: 'burning-crusade', name: 'The Burning Crusade', year: 2007, regions: ['outland'] },
  { id: 'wrath', name: 'Wrath of the Lich King', year: 2008, regions: ['northrend'] },
  { id: 'cataclysm', name: 'Cataclysm', year: 2010, regions: ['the-maelstrom', 'vashjir'] },
  { id: 'mists', name: 'Mists of Pandaria', year: 2012, regions: ['pandaria'] },
  { id: 'warlords', name: 'Warlords of Draenor', year: 2014, regions: ['draenor'] },
  { id: 'legion', name: 'Legion', year: 2016, regions: ['broken-isles', 'argus', 'mardum'] },
  { id: 'battle-for-azeroth', name: 'Battle for Azeroth', year: 2018, regions: ['zandalar', 'kul-tiras', 'nazjatar'] },
  { id: 'shadowlands', name: 'Shadowlands', year: 2020, regions: ['shadowlands'] },
  { id: 'dragonflight', name: 'Dragonflight', year: 2022, regions: ['dragon-isles', 'emerald-dream'] },
  { id: 'the-war-within', name: 'The War Within', year: 2024, regions: ['khaz-algar', 'karesh'] },
  { id: 'midnight', name: 'Midnight', year: 2026, edition: 'retail', featuredPlaces: ['quelthalas', 'zulaman', 'harandar', 'predacea'] },
];

export const foreverExpansion = {
  id: 'forever', name: 'Forever', year: 2026, edition: 'forever', featuredPlaces: ['zephras-isle'],
};

export const expansionById = new Map(
  [...expansions, foreverExpansion].map(expansion => [expansion.id, expansion]),
);

export function expansionAt(edition, id) {
  const expansion = expansionById.get(id);
  if (edition === 'retail' && expansion?.regions) return expansion;
  return expansionById.get(edition === 'retail' ? 'midnight' : edition);
}

const releaseYears = new Map(expansions.flatMap(era => (era.regions || []).map(id => [id, era.year])));
const maxYears = new Map();
for (const chart of [cavernsOfTimeHub, ...cavernsOfTimeBranches]) {
  releaseYears.set(chart.id, expansionById.get(chart.expansion).year);
}
for (const island of islandExpeditions) releaseYears.set(island.id, expansionById.get('battle-for-azeroth').year);
for (const chart of elementalPlaneCharts) releaseYears.set(chart.id, expansionById.get('cataclysm').year);
releaseYears.set('brackenhide-hollow', expansionById.get('dragonflight').year);
releaseYears.set('darkmoon-island', expansionById.get('cataclysm').year);
releaseYears.set('the-wandering-isle', expansionById.get('mists').year);
releaseYears.set('deepholm', expansionById.get('cataclysm').year);
releaseYears.set('emerald-dream-echo', releaseYears.get('emerald-dream'));
releaseYears.set('emerald-dream-early', releaseYears.get('emerald-dream'));
for (const id of ['azeroth', 'kalimdor', 'eastern-kingdoms']) releaseYears.set(id, expansions[0].year);
for (const id of ['telogrus-rift', 'niskara', ...[...legionInvasionCharts, ...playableDistantWorlds, ...legionHallCharts].map(chart => chart.id)]) {
  releaseYears.set(id, expansionById.get('legion').year);
}
for (const inst of instanceCatalog) {
  const releaseEra = expansionById.get(inst.expansion);
  if (releaseEra && !releaseYears.has(inst.id)) {
    releaseYears.set(inst.id, releaseEra.year);
  }
  if (inst.maxExpansion) {
    const maxEra = expansionById.get(inst.maxExpansion);
    if (maxEra) maxYears.set(inst.id, maxEra.year);
  }
}

releaseYears.set('xandros', expansionById.get('warlords').year);
if (!releaseYears.has('azmerloth')) releaseYears.set('azmerloth', expansionById.get('dragonflight').year);

export function regionReleaseExpansion(regionId) {
  const year = releaseYears.get(regionId);
  return expansions.find(expansion => expansion.year === year);
}

export function availableAtExpansion(expansion, regionId) {
  const maxYear = maxYears.get(regionId);
  if (maxYear !== undefined && expansion.id !== 'forever' && expansion.year > maxYear) return false;
  if (expansion.id === 'classic') {
    const releaseYear = releaseYears.get(regionId);
    return releaseYear === undefined || releaseYear <= expansion.year;
  }
  return !expansion.regions || (releaseYears.get(regionId) ?? expansions.at(-1).year) <= expansion.year;
}

export function worldsForExpansion(catalog, expansion) {
  if (expansion === foreverExpansion) return [...catalog.worlds, 'skywall'];
  const available = id => availableAtExpansion(expansion, id);
  const elementalWorlds = ['firelands', 'throne-of-the-tides', 'vortex-pinnacle']
    .filter(id => catalog.regionById.has(id) && available(id))
    .map(id => id === 'vortex-pinnacle' ? 'skywall' : id);
  const realmEntrances = [cavernsOfTimeHub.id, 'azmerloth', ...stormheimRealms]
    .filter(id => catalog.regionById.has(id) && available(id));
  return [...catalog.worlds.filter(available), ...elementalWorlds, ...realmEntrances];
}

const mainWorlds = ['azeroth', 'shadowlands', 'draenor', 'outland', 'argus'];

export function worldsExploreNext(catalog, expansion) {
  const availableWorlds = worldsForExpansion(catalog, expansion);
  const lookup = id => id === 'azeroth' ? { id, name: 'Azeroth' } :
    catalog.regionById.get(id) || catalog.zoneById.get(id);
  const worlds = mainWorlds.filter(id => availableWorlds.includes(id)).map(lookup).filter(Boolean);
  const featured = (expansion.featuredPlaces || expansion.regions || []).map(lookup).filter(place =>
    place && availableAtExpansion(expansion, place.region || place.id) && !worlds.some(world => world.id === place.id));
  return { worlds, featured };
}
