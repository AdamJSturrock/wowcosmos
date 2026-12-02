import { availableAtExpansion, expansions, foreverExpansion } from './expansion-timeline.js';
import { isDornSurface } from './retail-dorn-surface.js';

const classicTour = [
  'azeroth',
  'eastern-kingdoms', 'stranglethorn-vale', 'duskwood', 'westfall', 'elwynn-forest',
  'stormwind-city', 'redridge-mountains', 'burning-steppes', 'dun-morogh', 'ironforge',
  'loch-modan', 'wetlands', 'arathi-highlands', 'hillsbrad-foothills', 'silverpine-forest',
  'tirisfal-glades', 'undercity', 'western-plaguelands', 'eastern-plaguelands',
  'kalimdor', 'teldrassil', 'darnassus', 'darkshore', 'ashenvale', 'winterspring',
  'azshara', 'durotar', 'orgrimmar', 'the-barrens', 'mulgore', 'thunder-bluff',
  'feralas', 'thousand-needles', 'tanaris', 'ungoro-crater', 'silithus',
];

const foreverTour = [
  'azeroth',
  'eastern-kingdoms', 'stranglethorn-vale', 'duskwood', 'westfall', 'elwynn-forest',
  'stormwind', 'riverglades', 'burning-steppes', 'dun-morogh', 'ironforge',
  'wetlands', 'arathi-highlands', 'tirisfal-glades', 'undercity', 'eastern-plaguelands',
  'kalimdor', 'teldrassil', 'darnassus', 'darkshore', 'mount-hyjal', 'ashenvale',
  'durotar', 'orgrimmar', 'the-barrens', 'mulgore', 'thunder-bluff', 'shendralas',
  'feralas', 'tanaris', 'ungoro-crater', 'silithus',
  'zephras-isle',
];

const tours = {
  forever: foreverTour,
  classic: classicTour,
  'burning-crusade': [
    'worlds', 'blasted-lands',
    'outland', 'hellfire-peninsula', 'zangarmarsh', 'blades-edge-mountains', 'netherstorm',
    'nagrand', 'terokkar-forest', 'shattrath-city', 'shadowmoon-valley',
    'caverns-of-time', 'old-hillsbrad-foothills', 'black-morass', 'battle-for-mount-hyjal',
  ],
  wrath: [
    'northrend', 'howling-fjord', 'grizzly-hills', 'zuldrak', 'the-storm-peaks',
    'crystalsong-forest', 'dalaran-northrend', 'dragonblight', 'borean-tundra',
    'sholazar-basin', 'wintergrasp', 'icecrown', 'hrothgars-landing',
    'culling-of-stratholme',
  ],
  cataclysm: [
    'the-maelstrom', 'kezan', 'the-lost-isles', 'the-maelstrom-rift',
    'vashjir', 'kelpthar-forest', 'shimmering-expanse', 'abyssal-depths', 'throne-of-the-tides',
    'deepholm',
    'mount-hyjal', 'firelands', 'molten-front', 'firelands-raid', 'sulfuron-keep',
    'uldum', 'vortex-pinnacle', 'throne-of-the-four-winds',
    'twilight-highlands', 'darkmoon-island',
    'well-of-eternity', 'end-time', 'dragon-soul',
  ],
  mists: [
    'pandaria', 'the-jade-forest', 'valley-of-the-four-winds', 'krasarang-wilds',
    'the-veiled-stair', 'vale-of-eternal-blossoms', 'shrine-of-two-moons',
    'kun-lai-summit', 'townlong-steppes', 'dread-wastes',
    'isle-of-thunder', 'isle-of-giants', 'timeless-isle',
    'the-wandering-isle',
  ],
  warlords: [
    'worlds',
    'draenor', 'tanaan-jungle', 'shadowmoon-valley-draenor', 'spires-of-arak',
    'talador', 'nagrand-draenor', 'frostfire-ridge', 'gorgrond', 'ashran',
    'xandros',
  ],
  legion: [
    'broken-isles', 'dalaran-broken-isles', 'azsuna', 'valsharah', 'highmountain',
    'stormheim', 'suramar', 'broken-shore', 'eye-of-azshara',
    'skyhold', 'helheim', 'mardum', 'niskara', 'elunaria',
    { id: 'worlds', skyAngle: true },
    'argus', 'krokuun', 'eredath-macaree', 'antoran-wastes', 'the-vindicaar',
  ],
  'battle-for-azeroth': [
    'kul-tiras', 'tiragarde-sound', 'boralus', 'drustvar', 'stormsong-valley', 'mechagon-island',
    'zandalar', 'zuldazar', 'dazaralor', 'nazmir', 'voldun',
    'crestfall', 'jorundall', 'havenswood', 'snowblossom-village', 'whispering-reef',
  ],
  shadowlands: [
    'shadowlands', 'oribos', 'bastion', 'maldraxxus', 'ardenweald', 'revendreth', 'the-maw',
  ],
  dragonflight: [
    'dragon-isles', 'the-waking-shores', 'ohnahran-plains', 'the-azure-span',
    'thaldraszus', 'valdrakken', 'the-forbidden-reach', 'zaralek-cavern', 'amirdrassil',
    'emerald-dream-echo', 'emerald-dream', 'amirdrassil-in-the-dream',
    'eye-of-ysera', 'wellspring-of-life',
  ],
  'the-war-within': [
    'isle-of-dorn', 'dornogal', 'khaz-algar', 'the-ringing-deeps', 'hallowfall',
    'azj-kahet', 'undermine', 'siren-isle',
    'worlds',
    'karesh', 'tazavesh-the-veiled-market',
  ],
  midnight: [
    'quelthalas', 'eversong-woods', 'silvermoon-city', 'isle-of-queldanas', 'zulaman', 'the-coiled-isle',
    'harandar', 'predacea',
    { id: 'worlds', skyAngle: true },
  ],
};

export function adjacentExpansion(current, direction = 1) {
  const step = direction < 0 ? -1 : 1;
  if (current?.id === foreverExpansion.id) {
    return step > 0 ? expansions[1] : expansions[0];
  }
  const index = expansions.findIndex(era => era.id === current?.id);
  const base = index === -1 ? 0 : index;
  return expansions[(base + step + expansions.length) % expansions.length];
}

export function cinematicSurfaceKey(shot, displayMapRegion) {
  if (!shot) return '';
  if (shot.kind === 'worlds') return 'worlds';
  if (shot.kind === 'world') return 'globe:azeroth';
  const region = shot.region;
  const place = shot.place;
  if (!region) return 'globe:azeroth';
  const display = displayMapRegion ? displayMapRegion(region, place) : region;
  if (place?.standaloneChart || place?.detachedCityChart || display.standaloneChart) {
    return `standalone:${shot.id}`;
  }
  if ((region.id === 'shadowlands' || region.id === 'firelands') && place && place.id !== region.id) {
    return `standalone:${shot.id}`;
  }
  if (region.id === 'karesh' && place && place.id !== region.id) {
    return `standalone:${shot.id}`;
  }
  if (display.projection === 'plane') {
    return `plane:${display.id}`;
  }
  return `globe:${display.world || 'azeroth'}`;
}

/**
 * Returns a crisp [min, max] zoom band and target scale for cinematic camera
 * framing so shots never rest or drift inside world/continent/zone blend bands:
 *   - retailDetailReveal: [1.10, 1.30]
 *   - zone reveal:        [2.10, 3.25]
 *   - nativeDetailReveal: [3.15, 4.10]
 *   - dornCutawayReveal:  [1.85, 2.65]
 *   - khazDetailReveal:   [3.25, 4.10]
 */
export function cinematicScaleBand(shot, rawScale, display) {
  if (!shot || shot.kind === 'worlds') return { target: rawScale, min: rawScale * .95, max: rawScale * 1.05 };
  if (display?.projection === 'plane') {
    return { target: rawScale, min: Math.max(.85, rawScale * .94), max: rawScale * 1.06 };
  }
  if (shot.kind === 'world') {
    const target = Math.min(1.03, Math.max(.97, rawScale));
    return { target, min: .95, max: 1.06 };
  }
  const region = shot.region;
  const place = shot.place;
  if (isDornSurface(region, place)) {
    return { target: 3.02, min: 2.78, max: 3.16 };
  }
  if (shot.kind === 'region') {
    if (region?.seaIsland) {
      const target = Math.max(4.4, rawScale);
      return { target, min: 4.22, max: target * 1.06 };
    }
    if (region?.surface) {
      return { target: 2.95, min: 2.75, max: 3.12 };
    }
    if (region?.world === 'argus') {
      const target = Math.min(1.42, Math.max(1.18, rawScale));
      return { target, min: 1.12, max: 1.55 };
    }
    const target = Math.min(1.94, Math.max(1.44, rawScale));
    return { target, min: 1.38, max: 2.02 };
  }
  // Zones and cities on the globe stay cleanly above nativeDetailReveal[1] (4.1)
  const target = Math.max(4.35, rawScale);
  return { target, min: 4.22, max: Math.max(target * 1.06, 4.65) };
}

function shotDurationFor(shot) {
  if (shot.duration) return shot.duration;
  if (shot.kind === 'worlds') return 8000;
  if (shot.kind === 'world') return 8200;
  if (shot.kind === 'region') return 7800;
  return 7400;
}

export function tourStops(catalog, expansion, pathFor, getLore, first) {
  function stop(entry) {
    const spec = typeof entry === 'string' ? { id: entry } : entry;
    const { id } = spec;
    if (id === 'worlds' || id === 'azeroth') {
      const sky = id === 'worlds';
      return {
        kind: sky ? 'worlds' : 'world',
        id,
        name: sky ? 'Great Dark Beyond' : 'Azeroth',
        path: pathFor(sky ? 'worlds' : 'world'),
        ...(spec.skyAngle ? { skyAngle: true } : {}),
        ...(spec.duration ? { duration: spec.duration } : {}),
      };
    }
    const place = catalog.regionById.get(id) || catalog.zoneById.get(id);
    if (!place || !availableAtExpansion(expansion, place.region || place.id)) return;
    const zone = Boolean(place.region);
    const region = zone ? catalog.regionById.get(place.region) : place;
    const kind = zone ? place.kind === 'capital' ? 'city' : 'zone' : 'region';
    return {
      kind, id, name: place.name, path: pathFor(kind, id), place, region,
      ...(spec.duration ? { duration: spec.duration } : {}),
    };
  }

  const rawEntries = tours[expansion.id] ?? classicTour;
  const seen = new Set();
  const ordered = [];
  if (first) {
    seen.add(first);
    ordered.push({ id: first });
  }
  for (const entry of rawEntries) {
    const id = typeof entry === 'string' ? entry : entry.id;
    if (seen.has(id)) continue;
    seen.add(id);
    ordered.push(entry);
  }
  const stops = ordered.map(stop).filter(Boolean);
  return stops.map((shot, index) => ({
    ...shot,
    expansionId: expansion.id,
    reverse: index % 2 === 1,
    caption: getLore(shot.id, shot.place, shot.region),
    duration: shotDurationFor(shot),
  }));
}
