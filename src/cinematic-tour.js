import { availableAtExpansion } from './expansion-timeline.js';
import { displayMapRegion } from './editions.js';

const classicTour = ['worlds', 'azeroth', 'eastern-kingdoms', 'elwynn-forest', 'kalimdor', 'ashenvale'];
const tours = {
  forever: [...classicTour, 'zephras-isle'],
  classic: classicTour,
  'burning-crusade': ['worlds', 'azeroth', 'blasted-lands', 'outland', 'hellfire-peninsula', 'nagrand'],
  wrath: ['worlds', 'azeroth', 'northrend', 'howling-fjord', 'grizzly-hills', 'icecrown'],
  cataclysm: ['worlds', 'azeroth', 'the-maelstrom', 'the-maelstrom-rift', 'deepholm', 'mount-hyjal', 'firelands'],
  mists: ['worlds', 'azeroth', 'pandaria', 'the-jade-forest', 'valley-of-the-four-winds', 'the-wandering-isle'],
  warlords: ['worlds', 'draenor', 'shadowmoon-valley-draenor', 'talador', 'nagrand-draenor'],
  legion: ['worlds', 'azeroth', 'broken-isles', 'highmountain', 'suramar', 'argus', 'krokuun', 'eredath-macaree'],
  'battle-for-azeroth': ['worlds', 'azeroth', 'kul-tiras', 'tiragarde-sound', 'zandalar', 'zuldazar'],
  shadowlands: ['worlds', 'shadowlands', 'oribos', 'bastion', 'ardenweald', 'revendreth'],
  dragonflight: ['worlds', 'azeroth', 'dragon-isles', 'the-waking-shores', 'ohnahran-plains', 'emerald-dream'],
  'the-war-within': ['worlds', 'azeroth', 'isle-of-dorn', 'khaz-algar', 'hallowfall', 'azj-kahet', 'karesh'],
  midnight: ['worlds', 'azeroth', 'eastern-kingdoms', 'quelthalas', 'eversong-woods', 'harandar', 'karesh', 'predacea'],
};

export function tourStops(catalog, expansion, pathFor, getLore, first) {
  function stop(id) {
    if (id === 'worlds' || id === 'azeroth') {
      const sky = id === 'worlds';
      return { kind: sky ? 'worlds' : 'world', id, name: sky ? 'Great Dark Beyond' : 'Azeroth',
        family: sky ? 'sky' : 'azeroth', path: pathFor(sky ? 'worlds' : 'world') };
    }
    const place = catalog.regionById.get(id) || catalog.zoneById.get(id);
    if (!place || !availableAtExpansion(expansion, place.region || place.id)) return;
    const zone = Boolean(place.region);
    const region = zone ? catalog.regionById.get(place.region) : place;
    const display = displayMapRegion(region, zone ? place : undefined);
    const kind = zone ? place.kind === 'capital' ? 'city' : 'zone' : 'region';
    const family = display.projection === 'plane' || display.diagram || display.mapParent
      ? display.id : display.world || 'azeroth';
    return { kind, id, name: place.name, family, path: pathFor(kind, id), place, region };
  }
  const ids = tours[expansion.id] ?? classicTour;
  const stops = [...new Set(first ? [first, ...ids] : ids)].map(stop).filter(Boolean);
  return stops.map((shot, index) => ({ ...shot, reverse: index % 2 === 1,
    caption: getLore(shot.id, shot.place, shot.region), duration: shot.kind === 'worlds' ? 6200 : 8500 }));
}
