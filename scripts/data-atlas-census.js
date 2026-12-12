import { readFile } from 'node:fs/promises';
import journal from '../src/instance-journal-data.js';
import { instanceCatalog } from '../src/instances-data.js';
import { items } from '../src/items-data.js';
import { GATHERING_CATEGORIES, summarizeResources } from '../src/gathering.js';
import { catalogShardsManifest } from '../src/catalog-shards-manifest.js';
import { itemLootNamesPath } from '../src/item-loot.js';
import { dataAtlasPath, itemLootPath, itemsPath, modelsPath } from '../src/library-paths.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import { itemLootShards } from './item-loot-page.js';

const catalogues = [
  { id: 'retail', label: 'Retail', edition: 'retail', expansion: 'midnight' },
  { id: 'forever', label: 'WoW: Forever', edition: 'forever', expansion: 'forever' },
  { id: 'classic', label: 'Classic Era', edition: 'classic', expansion: 'classic' },
  { id: 'tbc-wrath', label: 'Burning Crusade + Wrath', edition: 'retail', expansion: 'wrath' },
];

const pointTypes = new Map([
  ['quest', 'Quest givers'], ['rare', 'Rares and outdoor bosses'], ['vendor', 'Vendors'],
  ['repair', 'Repair NPCs'], ['prof-trainer', 'Profession trainers'], ['class-trainer', 'Class trainers'],
  ['flightmaster', 'Flight masters'], ['spirit-healer', 'Spirit healers'], ['innkeeper', 'Innkeepers'],
  ['stablemaster', 'Stable masters'], ['banker', 'Bankers'], ['auctioneer', 'Auctioneers'],
]);

const editionFilter = { key: 'edition', label: 'Edition' };
const topRows = 12;
const column = (key, label) => ({ key, label });
const numberColumn = (key, label) => ({ key, label, numeric: true });
const chart = (labelKey, valueKey, unit) => ({ labelKey, valueKey, unit });
const formatted = value => value.toLocaleString('en-GB');

async function gatheringFile(name) {
  return JSON.parse(await readFile(new URL(`../src/gathering/${name}.json`, import.meta.url), 'utf8'));
}

function ranked(rows, key, name, limit = topRows) {
  return rows.sort((a, b) => b[key] - a[key] || a[name].localeCompare(b[name], 'en')).slice(0, limit);
}

function mapIndex() {
  const maps = new Map();
  const instances = new Map();
  for (const entry of canonicalSocialEntries()) {
    if (entry.placeId !== entry.mapSubject) continue;
    maps.set(`${entry.edition}:${entry.expansion}:${entry.placeId}`, entry);
    if (entry.instanceId === entry.placeId && entry.edition === 'retail') instances.set(entry.placeId, socialPath(entry));
  }
  return { maps, instances };
}

function zoneMap(maps, catalogue, zone) {
  return maps.get(`${catalogue.edition}:${catalogue.expansion}:${zone}`);
}

function npcRoles(catalogue) {
  const byRole = new Map([...pointTypes.keys()].map(role => [role, { ids: new Set(), pins: 0 }]));
  const npcIds = new Set();
  for (const { pois } of Object.values(catalogue.points.zones)) {
    for (const point of pois) {
      const role = byRole.get(point.t);
      if (!role || !Number.isInteger(point.id) || point.id <= 0) continue;
      if (point.t === 'quest' && !['A', 'H', 'N'].includes(point.f)) continue;
      npcIds.add(point.id);
      role.ids.add(point.id);
      role.pins += 1;
    }
  }
  return {
    total: npcIds.size,
    roles: ranked([...byRole].map(([key, role]) => ({ role: pointTypes.get(key), edition: catalogue.label, npcIds: role.ids.size, pins: role.pins })), 'npcIds', 'role'),
  };
}

function questZones(catalogue, maps) {
  const zoneCounts = new Map();
  for (const quest of Object.values(catalogue.quests)) {
    if (quest.z) zoneCounts.set(quest.z, (zoneCounts.get(quest.z) || 0) + 1);
  }
  const rows = [];
  for (const [zone, quests] of zoneCounts) {
    const destination = zoneMap(maps, catalogue, zone);
    if (!destination) continue;
    const differentStarts = catalogue.points.zones[zone]?.pois.filter(point => point.t === 'quest').length;
    rows.push({ zone: destination.title, quests, starts: differentStarts ?? null, edition: catalogue.label, href: socialPath(destination) });
  }
  return ranked(rows, 'quests', 'zone');
}

function murlocQuestTrail(catalogue, maps) {
  const zones = new Map();
  for (const quest of Object.values(catalogue.quests)) {
    if (!/\bmurlocs?\b/i.test(quest.n)) continue;
    const place = zoneMap(maps, catalogue, quest.z);
    if (!place) continue;
    const entry = zones.get(quest.z) ?? { zone: place.title, edition: catalogue.label, quests: 0, example: quest.n, href: socialPath(place) };
    entry.quests += 1;
    zones.set(quest.z, entry);
  }
  return ranked([...zones.values()], 'quests', 'zone');
}

function questChains(catalogue, maps) {
  const quests = catalogue.quests;
  const continuation = new Set();
  for (const [id, quest] of Object.entries(quests)) {
    if (quest.next > 0 && quests[quest.next] && quest.next !== Number(id)) continuation.add(quest.next);
  }
  const rows = [];
  for (const [id, quest] of Object.entries(quests)) {
    const first = Number(id);
    if (continuation.has(first)) continue;
    const visited = new Set();
    let current = first;
    let last = quest;
    while (current > 0 && quests[current] && !visited.has(current)) {
      last = quests[current];
      visited.add(current);
      current = last.next;
    }
    if (visited.size < 5 || visited.has(current)) continue;
    const destination = zoneMap(maps, catalogue, quest.z);
    rows.push({ start: quest.n, end: last.n, steps: visited.size, edition: catalogue.label, href: destination && socialPath(destination) });
  }
  return ranked(rows, 'steps', 'start');
}

function resourceCounts(catalogue, gathering) {
  const { catCounts, items: resources } = summarizeResources(catalogue.resources, gathering);
  const kindCounts = new Map();
  for (const { cat } of resources) kindCounts.set(cat, (kindCounts.get(cat) || 0) + 1);
  return GATHERING_CATEGORIES.map(({ id, label }) => ({
    activity: label, edition: catalogue.label, pins: catCounts[id], types: kindCounts.get(id) || 0,
  }));
}

function encounterCounts(paths) {
  const lootRows = [];
  const floorRows = [];
  for (const instance of instanceCatalog) {
    const href = paths.get(instance.id);
    if (!href) continue;
    const encounterItems = new Set();
    const encountersWithLoot = new Set();
    const byFloor = new Map();
    for (const boss of instance.bosses) {
      byFloor.set(boss.floor, (byFloor.get(boss.floor) || 0) + 1);
      const items = journal.entries[`${instance.journalId}:${boss.id}`]?.[0];
      if (!items?.length) continue;
      encountersWithLoot.add(boss.id);
      for (const item of items) encounterItems.add(item);
    }
    if (encounterItems.size) {
      lootRows.push({ location: instance.name, kind: instance.kind === 'raid' ? 'Raid' : 'Dungeon', items: encounterItems.size, encounters: encountersWithLoot.size, href });
    }
    if (instance.kind === 'raid' && instance.floors.length) {
      const floorNumbers = new Set(instance.floors.map(floor => floor.floor));
      const floorBossCounts = [...byFloor].filter(([floor]) => floorNumbers.has(floor)).map(([, bosses]) => bosses);
      floorRows.push({ raid: instance.name, floors: floorNumbers.size, bosses: instance.bosses.length, busiest: Math.max(0, ...floorBossCounts), href });
    }
  }
  return {
    lootRows: ['Raid', 'Dungeon'].flatMap(kind => ranked(lootRows.filter(row => row.kind === kind), 'items', 'location')),
    floorRows: ranked(floorRows, 'floors', 'raid', 24),
  };
}

function repeatedLootRows() {
  const rows = [];
  for (const [path, payload] of itemLootShards()) {
    if (path === itemLootNamesPath) continue;
    const { encounters, items: entries } = JSON.parse(payload);
    for (const [id, [name, sourceIndices]] of Object.entries(entries)) {
      const destinations = new Set();
      const sourceNames = new Set();
      for (const index of sourceIndices) {
        const [instance, boss, , href] = encounters[index];
        destinations.add(instance);
        sourceNames.add(`${href}:${boss}`);
      }
      if (destinations.size < 2) continue;
      rows.push({ name, locations: destinations.size, encounters: sourceNames.size, href: `${itemLootPath}?id=${id}` });
    }
  }
  return ranked(rows, 'locations', 'name', 20);
}

export async function buildCensusReports() {
  const { maps, instances } = mapIndex();
  const [gathering, editionData] = await Promise.all([
    gatheringFile('catalog'),
    Promise.all(catalogues.map(async catalogue => {
      const [quests, points, resources] = await Promise.all([
        gatheringFile(`quests-${catalogue.id}`), gatheringFile(`pois-${catalogue.id}`), gatheringFile(catalogue.id),
      ]);
      return { ...catalogue, quests: quests.quests, points, resources };
    })),
  ]);
  const censusRows = [];
  const roleRows = [];
  for (const edition of editionData) {
    const npcs = npcRoles(edition);
    censusRows.push({
      edition: edition.label, quests: Object.keys(edition.quests).length,
      zones: new Set(Object.values(edition.quests).map(quest => quest.z).filter(Boolean)).size,
      npcs: npcs.total, href: `${dataAtlasPath}?${new URLSearchParams({ category: edition.label })}#quest-country`,
    });
    roleRows.push(...npcs.roles);
  }
  const { lootRows, floorRows } = encounterCounts(instances);
  const dungeonCount = instanceCatalog.filter(instance => instance.kind === 'dungeon').length;
  const raidCount = instanceCatalog.length - dungeonCount;
  const collectibleRows = ['mounts', 'pets', 'artifacts'].map(key => {
    const entry = catalogShardsManifest[key];
    return { collection: entry.label, entries: entry.catalogCount, models: entry.variantCount, href: modelsPath };
  });

  return [
    {
      id: 'azeroth-census', title: 'The Azeroth Census', group: 'census',
      description: `Compare atlas coverage across editions. The shared instance index covers ${formatted(dungeonCount)} dungeon entries and ${formatted(raidCount)} raid entries.`,
      method: 'Each row counts distinct quest IDs and the zone labels recorded against them. Mapped NPC IDs cover faction-tagged quest givers, rares, bosses, and service roles. IDs are deduplicated within each edition and may appear in more than one edition. The Burning Crusade and Wrath share one indexed catalog.',
      columns: [column('edition', 'Edition'), numberColumn('quests', 'Quest records'), numberColumn('zones', 'Quest zones'), numberColumn('npcs', 'Mapped NPC IDs')],
      rows: censusRows, chart: chart('edition', 'quests', 'quest records'),
    },
    {
      id: 'npc-census', title: 'Who Works in Azeroth?', group: 'census',
      description: 'Count the vendors, flight masters, quest givers, and other NPCs marked on the atlas. Compare distinct IDs with their mapped locations.',
      method: 'Each role counts positive NPC IDs once per edition. Pin counts include every matching atlas entry and can include multiple locations for one NPC. An NPC can appear in several roles. Quest givers require an Alliance, Horde, or Neutral tag, which keeps quest objects and ambiguous pins out of the count.',
      columns: [column('role', 'Mapped role'), column('edition', 'Edition'), numberColumn('npcIds', 'NPC IDs'), numberColumn('pins', 'Map pins')],
      rows: roleRows, chart: chart('role', 'npcIds', 'NPC IDs'), filter: editionFilter,
    },
    {
      id: 'item-census', title: 'The Item Index', group: 'census',
      description: 'See the scope of Retail encounter loot and the atlas’s individual item dossiers.',
      method: 'The encounter journal count uses distinct item IDs with a known name in the index. A dossier entry can document multiple edition-specific item IDs. These are two views of item coverage and may include the same item.',
      columns: [column('catalogue', 'Catalog'), numberColumn('count', 'Records'), column('unit', 'Counted unit')],
      rows: [
        { catalogue: 'Retail encounter items', count: Object.keys(journal.items).length, unit: 'Item IDs', href: itemLootPath },
        { catalogue: 'WoWCosmos item dossiers', count: items.length, unit: 'Item profiles', href: itemsPath },
      ],
    },
    {
      id: 'who-drops-what', title: 'Who Drops What?', group: 'census',
      description: 'Rank raids and dungeons by how many distinct items appear across their mapped Retail encounters.',
      method: 'Up to twelve raid and twelve dungeon charts with the most encounter-journal item IDs. Each item counts once per instance even if it appears on several bosses. The chart covers linked Retail encounters. Availability can vary by difficulty, season, and patch.',
      columns: [column('location', 'Instance'), column('kind', 'Type'), numberColumn('items', 'Item IDs'), numberColumn('encounters', 'Encounters with loot')],
      rows: lootRows, chart: chart('location', 'items', 'item IDs'), filter: { key: 'kind', label: 'Instance type' },
    },
    {
      id: 'loot-with-alternatives', title: 'More Than One Place to Find It', group: 'census',
      description: 'Which items are listed across the most raids and dungeons? Open an item to find all of its indexed encounters.',
      method: 'Counts distinct named instances across linked Retail encounter loot tables. Select an item to check the encounters and verify any patch or difficulty restrictions.',
      columns: [column('name', 'Item'), numberColumn('locations', 'Instances'), numberColumn('encounters', 'Linked encounters')],
      rows: repeatedLootRows(), chart: chart('name', 'locations', 'instances'),
    },
    {
      id: 'collectors-atlas', title: 'The Collector’s Atlas', group: 'census',
      description: 'Explore mounts, battle pets, and Legion artifact appearances represented in the 3D collections.',
      method: 'Catalog entries count the distinct entries listed in our model collections. Model variants count alternate looks and representations in those collections. Obtainability varies by collectible and patch.',
      columns: [column('collection', 'Collection'), numberColumn('entries', 'Catalog entries'), numberColumn('models', 'Model variants')],
      rows: collectibleRows, chart: chart('collection', 'entries', 'catalog entries'),
    },
    {
      id: 'quest-country', title: 'Quest Country', group: 'geography',
      description: 'Find the zones with the most indexed quest records, then open their maps and explore the local quest pins.',
      method: 'Twelve charted zones per edition, ranked by assigned quest IDs. A quest contributes to its recorded zone even when its objectives span several zones. One quest-start pin can represent several quests. A dash means no pin catalog is available for that zone.',
      columns: [column('zone', 'Zone'), column('edition', 'Edition'), numberColumn('quests', 'Quest records'), numberColumn('starts', 'Quest-start pins')],
      rows: editionData.flatMap(edition => questZones(edition, maps)), chart: chart('zone', 'quests', 'quest records'), filter: editionFilter,
    },
    {
      id: 'murloc-quest-trail', title: 'On the Murloc Trail', group: 'geography',
      description: 'Find the atlas zones with the most quest titles that name a murloc.',
      method: 'Counts quests whose English title includes the whole word murloc or murlocs. Each qualifying quest counts once in its recorded zone. Lists up to twelve charted zones per edition. Named murlocs and quests with other titles can also appear in these places.',
      columns: [column('zone', 'Zone'), column('edition', 'Edition'), numberColumn('quests', 'Matching quest titles'), column('example', 'Example quest')],
      rows: editionData.flatMap(edition => murlocQuestTrail(edition, maps)), chart: chart('zone', 'quests', 'matching titles'), filter: editionFilter,
    },
    {
      id: 'longest-quest-chains', title: 'The Long Way Round', group: 'geography',
      description: 'Follow the longest sequences of directly connected quests in each edition’s atlas catalog.',
      method: 'Each sequence follows recorded next-quest links until the chain ends or the next record is unavailable. Circular paths are excluded. Branches and optional steps can sit outside the recorded sequence.',
      columns: [column('start', 'First recorded quest'), column('end', 'Last recorded quest'), column('edition', 'Edition'), numberColumn('steps', 'Linked quests')],
      rows: editionData.flatMap(edition => questChains(edition, maps)), chart: chart('start', 'steps', 'linked quests'), filter: editionFilter,
    },
    {
      id: 'gathering-atlas', title: 'Azeroth for Gatherers', group: 'geography',
      description: 'Compare the known gathering locations and resource types marked on the atlas in each edition.',
      method: 'Resource types are distinct resource IDs and pins are their mapped occurrences. Circuits, respawn rates, and daily yields depend on conditions in game.',
      columns: [column('activity', 'Activity'), column('edition', 'Edition'), numberColumn('types', 'Resource types'), numberColumn('pins', 'Map pins')],
      rows: editionData.flatMap(edition => resourceCounts(edition, gathering)), chart: chart('activity', 'pins', 'map pins'), filter: editionFilter,
    },
    {
      id: 'raid-floorplans', title: 'The Raid Floorplan', group: 'geography',
      description: 'Compare the raid charts with the most mapped floors. Open each floorplan to see where its encounters sit.',
      method: 'Ranks 24 raid charts by distinct mapped floors. Boss totals use the atlas encounter entries. The busiest floor is the largest number of those entries assigned to a single mapped floor. Separate raid versions can have separate charts.',
      columns: [column('raid', 'Raid chart'), numberColumn('floors', 'Mapped floors'), numberColumn('bosses', 'Boss entries'), numberColumn('busiest', 'Most bosses on one floor')],
      rows: floorRows, chart: chart('raid', 'floors', 'mapped floors'),
    },
  ];
}
