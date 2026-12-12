import { readFile } from 'node:fs/promises';

import { expansions, expansionById, foreverExpansion } from '../src/expansion-timeline.js';
import { instanceById, instanceCatalog } from '../src/instances-data.js';
import { ALL_TIMELINE_EVENTS } from '../src/launch-events-data.js';
import { atlasRootPath } from '../src/library-paths.js';
import { atlasPath, canonicalSocialEntries, eventAtlasPath } from '../src/social-catalog.js';
import { retailTransitRoutes, routes, stops } from '../src/travel.js';
import { zoneLevelRange } from '../src/zone-levels.js';

const retailNow = expansions.at(-1);

function placeHref(place, era) {
  const expansion = expansionById.get(era);
  return atlasRootPath + atlasPath('zone', place, expansion.edition || 'retail', expansion);
}

const barrensCharts = [
  {
    place: 'the-barrens',
    label: 'The Barrens',
    era: 'wrath',
    period: 'Before the Shattering',
    geography: 'One continuous savanna. The Gold Road linked the Crossroads, Camp Taurajo and the southern approaches.',
  },
  {
    place: 'northern-barrens',
    label: 'Northern Barrens',
    era: 'cataclysm',
    period: 'After the Shattering',
    geography: 'The Crossroads, Ratchet and Wailing Caverns remained north of the new divide.',
  },
  {
    place: 'southern-barrens',
    label: 'Southern Barrens',
    era: 'cataclysm',
    period: 'After the Shattering',
    geography: 'The ruins of Camp Taurajo, rival faction strongholds and a fast-growing jungle reshaped the south.',
  },
];

function buildBarrensReport() {
  return {
    id: 'shattering-of-the-barrens',
    title: 'What the Shattering did to the Barrens',
    group: 'history',
    description: 'A single Kalimdor zone became two when patch 4.0.3a reshaped the old world. Open its three era maps to follow the split.',
    method: 'The before map uses the Wrath-era atlas. The after maps and outdoor level brackets show the Cataclysm era. Quest counts for Classic and present-day Retail are available in the companion Barrens quest report.',
    columns: [
      { key: 'label', label: 'Zone' },
      { key: 'period', label: 'Map era' },
      { key: 'levels', label: 'Recommended levels' },
      { key: 'geography', label: 'Landmarks and changes' },
    ],
    rows: barrensCharts.map(({ place, label, era, period, geography }) => ({
      label,
      period,
      levels: zoneLevelRange(place, 'retail', era),
      geography,
      href: placeHref(place, era),
    })),
  };
}

const barrensQuestScopes = [
  { shard: 'classic', place: 'the-barrens', era: 'classic', label: 'The Barrens · Classic' },
  { shard: 'tbc-wrath', place: 'the-barrens', era: 'wrath', label: 'The Barrens · BC and Wrath catalog' },
  { shard: 'forever', place: 'the-barrens', era: 'forever', label: 'The Barrens · Forever' },
  { shard: 'retail', place: 'northern-barrens', era: retailNow.id, label: 'Northern Barrens · Retail' },
  { shard: 'retail', place: 'southern-barrens', era: retailNow.id, label: 'Southern Barrens · Retail' },
];

async function buildBarrensQuestReport() {
  const shardNames = [...new Set(barrensQuestScopes.map(scope => scope.shard))];
  const questEntries = new Map(await Promise.all(shardNames.map(async shard => {
    const file = new URL('../src/gathering/quests-' + shard + '.json', import.meta.url);
    const { quests } = JSON.parse(await readFile(file, 'utf8'));
    return [shard, Object.entries(quests)];
  })));

  const scopedQuestIds = ({ shard, place }) => (
    questEntries.get(shard).filter(([, quest]) => quest.z === place).map(([id]) => id)
  );
  const classicQuestIds = new Set(scopedQuestIds(barrensQuestScopes[0]));
  return {
    id: 'barrens-quest-records',
    title: 'The Barrens quest census',
    group: 'history',
    description: 'Compare cataloged quest IDs in the original savanna, the northern and southern zones in Retail, and the Forever version.',
    method: 'Each quest ID is counted in its catalog’s primary zone. Classic matches share an ID with a quest assigned to the Classic Barrens. The Retail records also reflect changes after Cataclysm. Coverage varies by edition.',
    columns: [
      { key: 'label', label: 'Zone and edition' },
      { key: 'quests', label: 'Quest records', numeric: true },
      { key: 'classicMatches', label: 'Matching Classic IDs', numeric: true },
    ],
    chart: { labelKey: 'label', valueKey: 'quests', unit: 'quest records' },
    rows: barrensQuestScopes.map(scope => {
      const ids = scopedQuestIds(scope);
      return {
        label: scope.label,
        quests: ids.length,
        classicMatches: ids.filter(id => classicQuestIds.has(id)).length,
        href: placeHref(scope.place, scope.era),
      };
    }),
  };
}

function buildExpansionGrowth() {
  const countsByExpansion = new Map(expansions.map(era => [era.id, { raids: 0, dungeons: 0 }]));
  for (const instance of instanceCatalog) {
    const count = countsByExpansion.get(instance.expansion);
    if (count && instance.kind === 'raid') count.raids += 1;
    if (count && instance.kind === 'dungeon') count.dungeons += 1;
  }

  let catalogTotal = 0;
  const rows = expansions.map(era => {
    const { raids, dungeons } = countsByExpansion.get(era.id);
    const entries = raids + dungeons;
    catalogTotal += entries;
    return {
      era: era.name,
      year: era.year,
      entries,
      dungeons,
      raids,
      catalogTotal,
      href: atlasRootPath + atlasPath('worlds', undefined, era.edition || 'retail', era),
    };
  });
  return {
    id: 'how-wow-grew',
    title: 'How WoW grew',
    group: 'history',
    description: 'Compare the dungeon and raid entries assigned to each original expansion cycle, from the 2004 game through Midnight.',
    method: 'Each atlas instance entry belongs to one original expansion cycle. Remakes with their own entries count separately. The running catalog total includes earlier versions of instances. Launch-day, day-90 and playable totals require dated snapshots with comparable coverage.',
    columns: [
      { key: 'era', label: 'Expansion' },
      { key: 'year', label: 'Release year' },
      { key: 'entries', label: 'Atlas entries', numeric: true },
      { key: 'dungeons', label: 'Dungeons', numeric: true },
      { key: 'raids', label: 'Raids', numeric: true },
      { key: 'catalogTotal', label: 'Running catalog total', numeric: true },
    ],
    chart: { labelKey: 'era', valueKey: 'entries', contextKey: 'year', limit: rows.length, title: 'Dungeon and raid entries by expansion' },
    rows,
  };
}

function buildPatchLedger() {
  const events = ALL_TIMELINE_EVENTS.map(event => ({
    title: event.title,
    year: event.year,
    patch: event.patch,
    edition: expansionById.get(event.expansionId)?.name,
    headline: event.subtitle || 'World event',
    href: atlasRootPath + eventAtlasPath(event),
  }));
  events.push({
    title: 'The Shattering of Azeroth',
    year: 2010,
    patch: '4.0.3a',
    edition: 'Cataclysm',
    headline: 'Kalimdor and the Eastern Kingdoms changed in the pre-expansion patch.',
    href: placeHref('southern-barrens', 'cataclysm'),
  });
  events.sort((a, b) => b.year - a.year || b.patch.localeCompare(a.patch, 'en', { numeric: true }));
  return {
    id: 'patch-by-patch',
    title: 'Patch by patch',
    group: 'history',
    description: 'Explore selected patches, invasions and world events, with a direct route to the atlas for each entry.',
    method: 'This timeline covers selected atlas events and uses the original release year. A patch label can describe the release window for the event.',
    columns: [
      { key: 'title', label: 'Event' },
      { key: 'edition', label: 'Expansion' },
      { key: 'patch', label: 'Patch' },
      { key: 'year', label: 'Year' },
      { key: 'headline', label: 'What happened' },
    ],
    filter: { key: 'edition', label: 'Expansion' },
    rows: events,
  };
}

const eraPlaces = [
  {
    location: 'Thousand Needles',
    moments: [
      { place: 'thousand-needles', era: 'wrath', note: 'The Shimmering Flats sat in a dry basin.' },
      { place: 'thousand-needles', era: 'cataclysm', note: 'Floodwater fills the canyon and covers the former racetrack at the Shimmering Flats.' },
    ],
  },
  {
    location: 'Dalaran',
    moments: [
      { place: 'dalaran-northrend', era: 'wrath', note: 'The floating city serves as a hub above Crystalsong Forest in Northrend.' },
      { place: 'dalaran-broken-isles', era: 'legion', note: 'Dalaran returns as a hub over the Broken Isles.' },
    ],
  },
  {
    location: 'Silithus',
    moments: [
      { place: 'silithus-before-the-wound', era: 'legion', note: 'The atlas preserves the pre-Wound desert as a separate map state.' },
      { place: 'silithus', era: 'battle-for-azeroth', note: 'The Wound changes the landscape around Sargeras’s sword.' },
    ],
  },
  {
    location: 'The Barrens',
    moments: barrensCharts.map(({ place, era, geography }) => ({ place, era, note: geography })),
  },
];

function buildEraPlacesReport() {
  return {
    id: 'one-place-many-eras',
    title: 'One place, many eras',
    group: 'geography',
    description: 'Visit the same landmark across the expansion timeline. See which places changed their borders, moved or flooded.',
    method: 'Each row links to a specific atlas location and map era. Named locations can have more than one map state within an era.',
    columns: [
      { key: 'location', label: 'Landmark' },
      { key: 'era', label: 'Map era' },
      { key: 'note', label: 'What to look for' },
    ],
    filter: { key: 'location', label: 'Landmark' },
    rows: eraPlaces.flatMap(({ location, moments }) => moments.map(({ place, era, note }) => ({
      location,
      era: expansionById.get(era).name,
      note,
      href: placeHref(place, era),
    }))),
  };
}

const encounterExamples = [
  { boss: 'Onyxia', from: 'onyxias-lair-classic', to: 'onyxias-lair', story: 'The lair returned as a Wrath-era raid encounter.' },
  { boss: 'Kel’Thuzad', from: 'naxxramas-classic', to: 'naxxramas', story: 'Naxxramas moved from the Eastern Plaguelands to Dragonblight.' },
  { boss: 'Ragnaros', from: 'molten-core', to: 'firelands', story: 'The Firelord returned in his own elemental realm.' },
  { boss: 'High Priest Venoxis', from: 'zulgurub-classic', to: 'zulgurub', story: 'Zul’Gurub shrank from a raid to a five-player Heroic dungeon.' },
  { boss: 'Attumen the Huntsman', from: 'karazhan', to: 'return-to-karazhan', story: 'Karazhan returned as a five-player Mythic dungeon.' },
];

function buildReturningBossReport() {
  const instancePaths = new Map(
    canonicalSocialEntries().filter(entry => entry.placeId).map(entry => [entry.placeId, entry.path]),
  );
  return {
    id: 'returning-bosses',
    title: 'Bosses that came back',
    group: 'history',
    description: 'Follow familiar bosses between instances and expansions, from Onyxia’s return to Ragnaros on his home ground.',
    method: 'These are selected boss identities with named appearances in two atlas instance entries. The map link opens the returning encounter’s instance.',
    columns: [
      { key: 'boss', label: 'Boss' },
      { key: 'earlier', label: 'Earlier encounter' },
      { key: 'later', label: 'Returning encounter' },
      { key: 'story', label: 'What changed' },
    ],
    rows: encounterExamples.map(({ boss, from, to, story }) => {
      const earlier = instanceById.get(from);
      const later = instanceById.get(to);
      return {
        boss,
        earlier: earlier.name,
        later: later.name + ' · ' + expansionById.get(later.expansion).name,
        story,
        href: instancePaths.get(later.id) || atlasRootPath,
      };
    }),
  };
}

const modeLabels = { boat: 'Ship', zeppelin: 'Zeppelin', tram: 'Tram', airship: 'Airship', portal: 'Portal' };

function travelEntries() {
  return [
    ...routes.map(route => ({
      name: route.name,
      edition: foreverExpansion,
      mode: route.mode,
      faction: route.faction,
      from: stops[route.from],
      to: stops[route.to],
      directed: route.directed === true,
    })),
    ...retailTransitRoutes.map(route => ({
      name: route.name,
      edition: retailNow,
      mode: route.mode,
      faction: route.faction,
      from: route.from,
      to: route.to,
      directed: route.mode === 'portal',
    })),
  ];
}

function travelArcs(entries) {
  return entries.flatMap(({ from, to, directed, ...route }) => (
    directed ? [{ ...route, from, to }] : [{ ...route, from, to }, { ...route, from: to, to: from }]
  ));
}

function shortestTransitPath(arcs, from, to) {
  const byOrigin = new Map();
  for (const arc of arcs) {
    const departures = byOrigin.get(arc.from.name) ?? [];
    departures.push(arc);
    byOrigin.set(arc.from.name, departures);
  }

  const queue = [{ stop: from, path: [] }];
  const visited = new Set([from]);
  for (const { stop, path } of queue) {
    if (stop === to) return path;
    for (const arc of byOrigin.get(stop) ?? []) {
      if (visited.has(arc.to.name)) continue;
      visited.add(arc.to.name);
      queue.push({ stop: arc.to.name, path: [...path, arc] });
    }
  }
  return [];
}

const journeyExamples = [
  ['forever', 'alliance', 'Theramore Isle', 'Rut’theran Village'],
  ['forever', 'alliance', 'Menethil Harbor', 'Stormwind Harbor'],
  ['forever', 'alliance', 'Stormwind Harbor', 'Theramore Isle'],
  ['forever', 'neutral', 'Ratchet', 'Booty Bay'],
  ['retail', 'alliance', 'Valiance Keep', 'Boralus Harbor'],
  ['retail', 'alliance', 'Bel’ameth · Amirdrassil', 'Wingrest Embassy'],
  ['retail', 'horde', 'Grom’gol Base Camp', 'Warsong Hold'],
  ['retail', 'horde', 'Orgrimmar Pathfinder’s Den', 'Dornogal'],
];

function buildTransitJourneys(arcs) {
  return {
    id: 'transit-journeys',
    title: 'How many connections across Azeroth?',
    group: 'geography',
    description: 'Compare boarding counts for journeys within the atlas transport network, including trips that cross the Great Sea.',
    method: 'Routes minimize the number of services boarded. Each transfer uses a shared stop name. The model covers the listed transport services, so walking between different stops, waiting times and travel times are outside its scope.',
    columns: [
      { key: 'journey', label: 'Journey' },
      { key: 'edition', label: 'Edition' },
      { key: 'legs', label: 'Services boarded', numeric: true },
      { key: 'via', label: 'Transfer stops' },
    ],
    filter: { key: 'edition', label: 'Edition' },
    chart: { labelKey: 'journey', valueKey: 'legs', unit: 'services' },
    rows: journeyExamples.flatMap(([edition, faction, from, to]) => {
      const eligible = arcs.filter(arc => (
        arc.edition.edition === edition && (arc.faction === faction || arc.faction === 'neutral')
      ));
      const path = shortestTransitPath(eligible, from, to);
      if (path.length === 0) return [];
      return [{
        journey: from + ' to ' + to,
        edition: edition === 'retail' ? 'Retail' : 'Forever',
        legs: path.length,
        via: path.slice(0, -1).map(arc => arc.to.name).join(', ') || 'Direct',
        href: placeHref(path[0].from.zone, path[0].edition.id),
      }];
    }),
  };
}

function buildTravelReports() {
  const entries = travelEntries();
  const arcs = travelArcs(entries);
  const hubs = new Map();
  for (const { from, to, edition, mode } of arcs) {
    const key = edition.id + ':' + from.name;
    if (!hubs.has(key)) hubs.set(key, { place: from, edition, destinations: new Set(), modes: new Set() });
    const hub = hubs.get(key);
    hub.destinations.add(to.name);
    hub.modes.add(modeLabels[mode]);
  }
  return [
    buildTransitJourneys(arcs),
    {
      id: 'transit-hubs',
      title: 'The best-connected transit hubs',
      group: 'geography',
      description: 'Rank departure points by how many distinct destinations they reach directly in the atlas transport network.',
      method: 'Each hub groups the named departures in its edition. Services to the same named arrival point count once. Capital portals are counted as outbound links. The atlas network covers selected ships, aerial routes, tram and portals.',
      columns: [
        { key: 'hub', label: 'Departure point' },
        { key: 'edition', label: 'Edition' },
        { key: 'connections', label: 'Direct destinations', numeric: true },
        { key: 'modes', label: 'Transport' },
      ],
      filter: { key: 'edition', label: 'Edition' },
      chart: { labelKey: 'hub', valueKey: 'connections', unit: 'destinations' },
      rows: [...hubs.values()]
        .sort((a, b) => b.destinations.size - a.destinations.size || a.place.name.localeCompare(b.place.name, 'en'))
        .map(({ place, edition, destinations, modes }) => ({
          hub: place.name,
          edition: edition === retailNow ? 'Retail' : edition.name,
          connections: destinations.size,
          modes: [...modes].sort().join(', '),
          href: placeHref(place.zone, edition.id),
        })),
    },
    {
      id: 'atlas-transit-routes',
      title: 'Ships, airships and portals',
      group: 'geography',
      description: 'Explore cataloged connections between Azeroth’s ports, airship stops and portal hubs.',
      method: 'Each row represents a route listed for Retail or Forever. Routes can have access restrictions in game. Open the map for the departure zone.',
      columns: [
        { key: 'route', label: 'Route' },
        { key: 'edition', label: 'Edition' },
        { key: 'mode', label: 'Transport' },
        { key: 'direction', label: 'Atlas direction' },
        { key: 'destination', label: 'Destination' },
      ],
      filter: { key: 'edition', label: 'Edition' },
      rows: entries.map(({ name, edition, mode, directed, from, to }) => ({
        route: name,
        edition: edition === retailNow ? 'Retail' : edition.name,
        mode: modeLabels[mode],
        direction: directed ? 'One way' : 'Both ways',
        destination: to.name,
        href: placeHref(from.zone, edition.id),
      })),
    },
  ];
}

export async function buildHistoryReports() {
  return [
    buildBarrensReport(),
    await buildBarrensQuestReport(),
    buildExpansionGrowth(),
    buildPatchLedger(),
    buildEraPlacesReport(),
    buildReturningBossReport(),
    ...buildTravelReports(),
  ];
}
