import { readFile } from 'node:fs/promises';

import { expansions, expansionById, foreverExpansion } from '../src/expansion-timeline.js';
import { instanceById, instanceCatalog } from '../src/instances-data.js';
import { ALL_TIMELINE_EVENTS } from '../src/launch-events-data.js';
import { shardForState } from '../src/gathering.js';
import { atlasRootPath } from '../src/library-paths.js';
import { questAvailabilityFor } from '../src/quest-availability.js';
import { atlasPath, canonicalSocialEntries, eventAtlasPath } from '../src/social-catalog.js';
import { retailTransitRoutes, routes, stops } from '../src/travel.js';
import { shortestTransitPath, transitArcsForFaction, transitModeLabels } from '../src/data-atlas-transit.js';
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
    description: 'Patch 4.0.3a split the Barrens in two and reshaped its settlements and routes.',
    coverage: 'Three atlas maps show the Barrens before the split and both zones after it.',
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

async function loadQuestCatalogues() {
  const shardNames = [...new Set(barrensQuestScopes.map(scope => scope.shard))];
  return new Map(await Promise.all(shardNames.map(async shard => {
    const file = new URL('../src/gathering/quests-' + shard + '.json', import.meta.url);
    const { quests } = JSON.parse(await readFile(file, 'utf8'));
    return [shard, quests];
  })));
}

function buildBarrensQuestReport(questCatalogues) {
  const scopedQuestIds = ({ shard, place }) => (
    Object.entries(questCatalogues.get(shard)).filter(([, quest]) => quest.z === place).map(([id]) => id)
  );
  const classicQuestIds = new Set(scopedQuestIds(barrensQuestScopes[0]));
  return {
    id: 'barrens-quest-records',
    title: 'The Barrens quest census',
    group: 'history',
    description: 'See which quest IDs the original Barrens shares with later atlas catalogs, including the two Retail zones.',
    coverage: `${classicQuestIds.size} indexed Classic Barrens quest IDs form the comparison. A shared ID can be unavailable in game.`,
    method: 'The Classic Barrens supplies the comparison set. A match means the same ID is indexed in both catalogs. The combined Retail row counts the Northern and Southern Barrens once per quest ID. The final columns count verified playable and historical IDs among each row’s indexed quests. The remaining records have unverified availability.',
    columns: [
      { key: 'label', label: 'Zone and edition' },
      { key: 'quests', label: 'Quest records', numeric: true },
      { key: 'classicMatches', label: 'Matching Classic Barrens IDs', numeric: true },
      { key: 'otherIds', label: 'Other quest IDs', numeric: true },
      { key: 'classicShare', label: 'Classic IDs matched (%)', numeric: true },
      { key: 'playable', label: 'Verified playable', numeric: true },
      { key: 'historical', label: 'Verified historical', numeric: true },
      { key: 'unverified', label: 'Availability unverified', numeric: true },
    ],
    chart: {
      labelKey: 'label', valueKey: 'quests', title: 'Overlap with the Classic Barrens',
      splitKey: 'classicMatches', legend: ['Matching Classic Barrens IDs', 'Other quest IDs'],
    },
    related: { title: 'Before and after', links: [
      { label: 'What the Shattering did to the Barrens', href: '/data/#shattering-of-the-barrens' },
      { label: 'Lost in Battle in Classic and Forever', href: '/quests/lost-in-battle/' },
    ] },
    rows: [
      ...barrensQuestScopes.slice(0, 3).map(scope => ({
        label: scope.label, edition: scope.shard, ids: scopedQuestIds(scope), href: placeHref(scope.place, scope.era),
      })),
      { label: 'Both Barrens zones · Retail', edition: 'retail', ids: [...new Set(barrensQuestScopes.slice(3).flatMap(scopedQuestIds))] },
      ...barrensQuestScopes.slice(3).map(scope => ({
        label: scope.label, edition: scope.shard, ids: scopedQuestIds(scope), href: placeHref(scope.place, scope.era),
      })),
    ].map(({ label, edition, ids, href }) => {
      const classicMatches = ids.filter(id => classicQuestIds.has(id)).length;
      const availability = { playable: 0, historic: 0, unknown: 0 };
      for (const id of ids) availability[questAvailabilityFor(edition, id).status] += 1;
      return {
        label, href, quests: ids.length, classicMatches,
        otherIds: ids.length - classicMatches,
        classicShare: classicQuestIds.size ? Math.round(1000 * classicMatches / classicQuestIds.size) / 10 : null,
        playable: availability.playable,
        historical: availability.historic,
        unverified: availability.unknown,
      };
    }),
  };
}

const expansionQuestHighlights = {
  classic: [
    [783, 'Begin your training in Northshire.'],
    [65, 'Follow the Defias investigation from Sentinel Hill to Lakeshire.'],
  ],
  'burning-crusade': [
    [10120, 'Carry orders from the Dark Portal to the Horde camp in Hellfire Peninsula.'],
    [10141, 'Report to the Alliance supply caravan outside Honor Hold.'],
  ],
  wrath: [
    [11153, 'Break the pirate blockade in Howling Fjord.'],
    [11559, 'Trade with the Winterfin murlocs in Borean Tundra.'],
  ],
  cataclysm: [
    [25316, 'Fly into Mount Hyjal and meet Ysera.'],
    [25924, 'Board the Horde ship bound for Vashj’ir.'],
  ],
  mists: [
    [29553, 'Search for Admiral Taylor in the Jade Forest.'],
    [29617, 'Meet Lin Tenderpaw at Tian Monastery.'],
  ],
  warlords: [
    [33059, 'Witness a vision of Karabor in Shadowmoon Valley.'],
    [32783, 'Find Ga’nar in Frostfire Ridge.'],
  ],
  legion: [
    [44663, 'Witness Dalaran move to the Broken Isles.'],
    [38834, 'Join the Illidari in Azsuna.'],
  ],
  'battle-for-azeroth': [
    [46957, 'Ride with Princess Talanji through Zuldazar.'],
    [47189, 'Open the scouting map in Boralus.'],
  ],
  shadowlands: [
    [60152, 'Tour Oribos, the city at the crossroads of the Shadowlands.'],
    [60156, 'Open the gateway from Oribos to Bastion.'],
  ],
  dragonflight: [
    [65436, 'Meet Wrathion in Stormwind before the expedition.'],
    [72266, 'Find Sendrax in the Waking Shores.'],
  ],
  'the-war-within': [
    [78529, 'Find survivors in the wreckage on the Isle of Dorn.'],
    [78533, 'Fight the nerubians on the shore of Khaz Algar.'],
  ],
  midnight: [
    [86837, 'Ask Arator to meet Faol at the Sunwell.'],
    [86708, 'Meet Lady Liadrin at the Amani Pass.'],
  ],
};

function buildExpansionQuestReport(questCatalogues) {
  const rows = expansions.flatMap(era => {
    const edition = era.edition || 'retail';
    const quests = questCatalogues.get(shardForState(edition, era).id);
    return (expansionQuestHighlights[era.id] || []).map(([id, story]) => {
      const quest = quests[id];
      if (!quest) throw new Error(`Missing atlas quest highlight ${id} for ${era.id}`);
      const paths = [
        atlasPath('zone', quest.z, edition, era),
        atlasPath('zone', quest.s?.[1], edition, era),
        atlasPath('region', quest.z, edition, era),
      ];
      const path = paths.find(path => !path.endsWith('/world'));
      if (!path) throw new Error(`Missing era map for quest highlight ${id}`);
      return {
        quest: quest.n,
        expansion: era.name,
        faction: { A: 'Alliance', H: 'Horde', N: 'Both factions' }[quest.f] ?? null,
        story,
        href: `${atlasRootPath}?quest=${id}${path}`,
      };
    });
  });
  return {
    id: 'quests-by-expansion',
    title: 'Quest highlights by expansion',
    group: 'history',
    description: 'Pick an expansion to revisit quests introduced in that era, from the Defias investigation to Midnight’s Sunwell campaign.',
    method: 'Selected quests from the original game and each expansion cycle. Choose a quest to open its atlas record. Availability can vary by faction and game version.',
    columns: [
      { key: 'quest', label: 'Quest' },
      { key: 'expansion', label: 'Expansion' },
      { key: 'faction', label: 'Faction' },
      { key: 'story', label: 'What happens' },
    ],
    filter: { key: 'expansion', label: 'Expansion', options: expansions.map(era => era.name), defaultValue: retailNow.name },
    rows,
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
      year: String(era.year),
      entries,
      dungeons,
      raids,
      catalogTotal,
      href: atlasRootPath + atlasPath('worlds', undefined, era.edition || 'retail', era),
    };
  });
  return {
    id: 'how-wow-grew',
    title: 'Raids and dungeons by expansion',
    group: 'history',
    description: 'See how each expansion’s dungeon and raid catalog compares, from the original game through Midnight.',
    coverage: 'Each included atlas instance counts once for its original expansion cycle.',
    method: 'Remakes with their own entries count separately. The cumulative count includes earlier versions recorded in the atlas. Midnight reflects the catalog so far.',
    columns: [
      { key: 'era', label: 'Expansion' },
      { key: 'year', label: 'Release year' },
      { key: 'entries', label: 'Atlas entries', numeric: true },
      { key: 'dungeons', label: 'Dungeons', numeric: true },
      { key: 'raids', label: 'Raids', numeric: true },
      { key: 'catalogTotal', label: 'Cumulative atlas entries', numeric: true },
    ],
    chart: { labelKey: 'era', valueKey: 'entries', contextKey: 'year', limit: rows.length, title: 'Dungeon and raid entries by expansion', splitKey: 'dungeons', legend: ['Dungeons', 'Raids'] },
    rows,
  };
}

function buildPatchLedger() {
  const events = ALL_TIMELINE_EVENTS.map(event => ({
    title: event.title,
    year: String(event.year),
    patch: event.patch,
    edition: expansionById.get(event.expansionId)?.name,
    headline: event.subtitle || 'World event',
    href: atlasRootPath + eventAtlasPath(event),
  }));
  events.push({
    title: 'The Shattering of Azeroth',
    year: '2010',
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

function transitNetworks(arcs) {
  const networks = new Map();
  for (const { edition, mode, name, faction, from, to } of arcs) {
    if (!networks.has(edition.edition)) networks.set(edition.edition, { stops: new Map(), arcs: [] });
    const graph = networks.get(edition.edition);
    const stopId = stop => {
      const id = `${stop.zone}/${stop.name}`;
      if (!graph.stops.has(id)) graph.stops.set(id, { id, name: stop.name, href: placeHref(stop.zone, edition.id) });
      return id;
    };
    graph.arcs.push({ from: stopId(from), to: stopId(to), mode, name, faction });
  }
  return Object.fromEntries([...networks].map(([edition, graph]) => [edition, {
    stops: [...graph.stops.values()].sort((a, b) => a.name.localeCompare(b.name, 'en')),
    arcs: graph.arcs,
  }]));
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
  const network = transitNetworks(arcs);
  return {
    id: 'transit-journeys',
    title: 'WoW travel planner',
    group: 'geography',
    description: 'Find a route by ship, zeppelin, airship, tram or portal in Retail and WoW: Forever.',
    coverage: 'Each leg is one boarding on a transport service recorded in the atlas.',
    method: 'Routes minimize boardings and use faction-eligible services. Transfers use the same named stop in the same zone. The network covers selected services. Flight paths, walking transfers, travel times, fares and in-game unlocks are outside its coverage.',
    network,
    columns: [
      { key: 'journey', label: 'Journey' },
      { key: 'edition', label: 'Edition' },
      { key: 'legs', label: 'Services boarded', numeric: true },
      { key: 'via', label: 'Transfer stops' },
    ],
    filter: { key: 'edition', label: 'Edition', defaultValue: 'Retail' },
    rows: journeyExamples.flatMap(([edition, faction, from, to]) => {
      const graph = network[edition];
      const start = graph.stops.find(stop => stop.name === from);
      const end = graph.stops.find(stop => stop.name === to);
      if (!start || !end) return [];
      const path = shortestTransitPath(transitArcsForFaction(graph.arcs, faction), start.id, end.id);
      if (!path?.length) return [];
      const labels = new Map(graph.stops.map(stop => [stop.id, stop.name]));
      return [{
        journey: from + ' to ' + to,
        edition: edition === 'retail' ? 'Retail' : 'Forever',
        legs: path.length,
        via: path.slice(0, -1).map(arc => labels.get(arc.to)).join(', ') || 'Direct',
        href: start.href,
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
    hub.modes.add(transitModeLabels[mode]);
  }
  return [
    {
      id: 'transit-hubs',
      title: 'Direct connections by departure point',
      group: 'geography',
      description: 'Rank departure points by how many distinct destinations they reach directly in the atlas transport network.',
      method: 'Each hub groups the named departures in its edition. Services to the same named arrival point count once. Capital portals are counted as outbound links. The atlas network covers selected ships, aerial routes, tram and portals.',
      columns: [
        { key: 'hub', label: 'Departure point' },
        { key: 'edition', label: 'Edition' },
        { key: 'connections', label: 'Direct destinations', numeric: true },
        { key: 'modes', label: 'Transport' },
      ],
      filter: { key: 'edition', label: 'Edition', defaultValue: 'Retail' },
      chart: { labelKey: 'hub', valueKey: 'connections', unit: 'destinations', title: 'Direct destinations within the atlas network' },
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
        mode: transitModeLabels[mode],
        direction: directed ? 'One way' : 'Both ways',
        destination: to.name,
        href: placeHref(from.zone, edition.id),
      })),
    },
    buildTransitJourneys(arcs),
  ];
}

export async function buildHistoryReports() {
  const questCatalogues = await loadQuestCatalogues();
  return [
    buildExpansionQuestReport(questCatalogues),
    buildBarrensReport(),
    buildBarrensQuestReport(questCatalogues),
    buildExpansionGrowth(),
    buildPatchLedger(),
    buildEraPlacesReport(),
    buildReturningBossReport(),
    ...buildTravelReports(),
  ];
}
