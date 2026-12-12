import { readFile } from 'node:fs/promises';
import journal from '../src/instance-journal-data.js';
import { instanceCatalog } from '../src/instances-data.js';
import { items } from '../src/items-data.js';
import { GATHERING_CATEGORIES, summarizeResources } from '../src/gathering.js';
import { catalogShardsManifest } from '../src/catalog-shards-manifest.js';
import { itemLootNamesPath } from '../src/item-loot.js';
import { dataAtlasPath, itemBrowsePath, itemRecordPath, itemsPath, modelsPath } from '../src/library-paths.js';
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

const editionFilter = { key: 'edition', label: 'Edition', defaultValue: 'Retail' };
const perRecord = (total, records) => records ? Math.round(100 * total / records) / 100 : null;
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
    roles: ranked([...byRole].map(([key, role]) => ({ role: pointTypes.get(key), edition: catalogue.label, npcIds: role.ids.size, pins: role.pins, pinsPerNpc: perRecord(role.pins, role.ids.size) })), 'npcIds', 'role'),
  };
}

function questZones(catalogue, maps) {
  const zoneCounts = new Map();
  for (const [id, quest] of Object.entries(catalogue.quests)) {
    if (!quest.z) continue;
    if (!zoneCounts.has(quest.z)) zoneCounts.set(quest.z, []);
    zoneCounts.get(quest.z).push(Number(id));
  }
  const rows = [];
  for (const [zone, ids] of zoneCounts) {
    const destination = zoneMap(maps, catalogue, zone);
    if (!destination) continue;
    const pois = catalogue.points.zones[zone]?.pois;
    const linkedIds = new Set(pois?.filter(point => point.t === 'quest').flatMap(point => (point.q || []).map(quest => quest[2])));
    const mapped = pois ? ids.filter(id => linkedIds.has(id)).length : null;
    rows.push({
      zone: destination.title,
      edition: catalogue.label,
      quests: ids.length,
      mapped,
      withoutLocalPin: mapped == null ? null : ids.length - mapped,
      mappedPercent: mapped == null ? null : Math.round(1000 * mapped / ids.length) / 10,
      href: socialPath(destination),
    });
  }
  return rows.sort((a, b) => b.quests - a.quests || a.zone.localeCompare(b.zone, 'en'));
}

function murlocQuestTrail(catalogue, maps) {
  return Object.entries(catalogue.quests).flatMap(([id, quest]) => {
    if (!/\bmurlocs?\b/i.test(quest.n) || /^\[DEPRECATED\]/i.test(quest.n)) return [];
    const place = zoneMap(maps, catalogue, quest.z);
    if (!place) return [];
    return [{
      title: quest.n, zone: place.title, edition: catalogue.label,
      href: `${socialPath(place)}?quest=${id}`,
    }];
  }).sort((a, b) => a.zone.localeCompare(b.zone, 'en') || a.title.localeCompare(b.title, 'en'));
}

function questChains(catalogue, maps) {
  const quests = catalogue.quests;
  const continuation = new Set();
  for (const [id, quest] of Object.entries(quests)) {
    if (quest.next > 0 && quests[quest.next] && quest.next !== Number(id)) continuation.add(quest.next);
  }
  const chains = new Map();
  for (const [id, quest] of Object.entries(quests)) {
    const first = Number(id);
    if (continuation.has(first)) continue;
    const visited = new Set();
    let current = first;
    let last = first;
    while (current > 0 && quests[current] && !visited.has(current)) {
      visited.add(current);
      last = current;
      current = quests[current].next;
    }
    if (visited.has(current)) continue;
    const chain = chains.get(last) ?? { ids: new Set(), starts: 0, steps: 0 };
    for (const questId of visited) chain.ids.add(questId);
    chain.starts += 1;
    if (visited.size > chain.steps) {
      const destination = zoneMap(maps, catalogue, quest.z);
      chain.start = quest.n;
      chain.steps = visited.size;
      chain.zone = destination?.title;
      chain.href = destination && `${socialPath(destination)}?quest=${first}`;
    }
    chains.set(last, chain);
  }
  const rows = [...chains].flatMap(([last, chain]) => chain.steps >= 5 ? [{
    start: chain.start,
    end: quests[last].n,
    zone: chain.zone,
    edition: catalogue.label,
    steps: chain.steps,
    starts: chain.starts,
    quests: chain.ids.size,
    href: chain.href,
  }] : []);
  return ranked(rows, 'steps', 'start');
}

function resourceCounts(catalogue, gathering) {
  const { catCounts, items: resources } = summarizeResources(catalogue.resources, gathering);
  const kindCounts = new Map();
  for (const { cat } of resources) kindCounts.set(cat, (kindCounts.get(cat) || 0) + 1);
  return GATHERING_CATEGORIES.filter(({ id }) => id !== 'treasure' && catCounts[id]).map(({ id, label }) => ({
    activity: label, edition: catalogue.label, pins: catCounts[id], types: kindCounts.get(id) || 0,
    pinsPerType: perRecord(catCounts[id], kindCounts.get(id)),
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
      lootRows.push({ location: instance.name, kind: instance.kind === 'raid' ? 'Raid' : 'Dungeon', items: encounterItems.size, encounters: encountersWithLoot.size, bosses: instance.bosses.length,
        itemsPerEncounter: perRecord(encounterItems.size, encountersWithLoot.size), href });
    }
    if (instance.kind === 'raid' && instance.floors.length) {
      const floorNumbers = new Set(instance.floors.map(floor => floor.floor));
      const floorBossCounts = [...byFloor].filter(([floor]) => floorNumbers.has(floor)).map(([, bosses]) => bosses);
      floorRows.push({ raid: instance.name, floors: floorNumbers.size, bosses: instance.bosses.length,
        bossesPerLevel: perRecord(floorBossCounts.reduce((sum, bosses) => sum + bosses, 0), floorNumbers.size), href });
    }
  }
  return {
    lootRows: ['Raid', 'Dungeon'].flatMap(kind => ranked(lootRows.filter(row => row.kind === kind), 'items', 'location')),
    floorRows: ranked(floorRows, 'floors', 'raid', 24),
  };
}

function lootAvailability() {
  const counts = new Map();
  let mostInstances = 0;
  let leaders = [];
  for (const [path, payload] of itemLootShards()) {
    if (path === itemLootNamesPath) continue;
    const { encounters, items: entries } = JSON.parse(payload);
    for (const [id, [name, sourceIndices]] of Object.entries(entries)) {
      const destinations = new Set(sourceIndices.map(index => encounters[index][0]));
      const instances = destinations.size;
      if (!instances) continue;
      counts.set(instances, (counts.get(instances) || 0) + 1);
      if (instances < mostInstances) continue;
      if (instances > mostInstances) {
        mostInstances = instances;
        leaders = [];
      }
      leaders.push({ label: name, href: itemRecordPath(id) });
    }
  }
  leaders.sort((a, b) => a.label.localeCompare(b.label, 'en'));
  const rows = Array.from({ length: mostInstances }, (_, index) => ({
    instances: index + 1, items: counts.get(index + 1) || 0,
  }));
  return { rows, leaders, mostInstances, total: rows.reduce((sum, row) => sum + row.items, 0) };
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
  const loot = lootAvailability();
  const sharedLoot = loot.total - (loot.rows[0]?.items || 0);
  const dungeonCount = instanceCatalog.filter(instance => instance.kind === 'dungeon').length;
  const raidCount = instanceCatalog.length - dungeonCount;
  const collectibleRows = ['mounts', 'pets', 'artifacts'].map(key => {
    const entry = catalogShardsManifest[key];
    return { collection: entry.label, entries: entry.catalogCount, models: entry.variantCount, variantsPerEntry: perRecord(entry.variantCount, entry.catalogCount), href: modelsPath };
  });

  return [
    {
      id: 'azeroth-census', title: 'The Azeroth Census', group: 'census',
      description: `These counts describe the atlas catalog. The shared instance index covers ${formatted(dungeonCount)} dungeon entries and ${formatted(raidCount)} raid entries.`,
      method: 'Each row counts distinct quest IDs and the zone labels recorded against them. Mapped NPC IDs cover faction-tagged quest givers, rares, bosses, and service roles. IDs are deduplicated within each edition and may appear in more than one edition. The Burning Crusade and Wrath share one indexed catalog.',
      columns: [column('edition', 'Edition'), numberColumn('quests', 'Quest records'), numberColumn('zones', 'Quest zones'), numberColumn('npcs', 'Mapped NPC IDs')],
      rows: censusRows,
    },
    {
      id: 'npc-census', title: 'Who Works in Azeroth?', group: 'census',
      description: 'Count the vendors, flight masters, quest givers, and other NPCs marked on the atlas. An NPC can appear in more than one role.',
      method: 'Each role counts positive NPC IDs once per edition. Pin counts include every matching atlas entry and can include multiple locations for one NPC. An NPC can appear in several roles. Quest givers require an Alliance, Horde, or Neutral tag, which keeps quest objects and ambiguous pins out of the count.',
      columns: [column('role', 'Mapped role'), column('edition', 'Edition'), numberColumn('npcIds', 'NPC IDs'), numberColumn('pins', 'Map pins'), numberColumn('pinsPerNpc', 'Pins per NPC ID')],
      rows: roleRows, chart: chart('role', 'npcIds', 'NPC IDs'), filter: editionFilter,
    },
    {
      id: 'item-census', title: 'The Item Index', group: 'census',
      description: 'See the scope of Retail encounter loot and the atlas’s individual item dossiers.',
      method: 'The encounter journal count uses distinct item IDs with a known name in the index. A dossier entry can document multiple edition-specific item IDs. These are two views of item coverage and may include the same item.',
      columns: [column('catalogue', 'Catalog'), numberColumn('count', 'Records'), column('unit', 'Counted unit')],
      rows: [
        { catalogue: 'Retail encounter items', count: Object.keys(journal.items).length, unit: 'Item IDs', href: itemBrowsePath },
        { catalogue: 'WoWCosmos item dossiers', count: items.length, unit: 'Item profiles', href: itemsPath },
      ],
    },
    {
      id: 'who-drops-what', title: 'Who Drops What?', group: 'census',
      description: 'Compare indexed loot by instance. Use loot coverage and items per encounter to put large tables in context.',
      method: 'Up to twelve raid and twelve dungeon charts with the most encounter-journal item IDs. Each item counts once per instance even if it appears on several bosses. The chart covers linked Retail encounters. Difficulty and season can affect the number of distinct IDs and whether items are available.',
      columns: [column('location', 'Instance'), column('kind', 'Type'), numberColumn('items', 'Item IDs'), numberColumn('encounters', 'Encounters with indexed loot'), numberColumn('bosses', 'Mapped encounters'), numberColumn('itemsPerEncounter', 'Item IDs per indexed encounter')],
      rows: lootRows, chart: { ...chart('location', 'items', 'item IDs'), title: 'Instances with the most indexed item IDs' }, filter: { key: 'kind', label: 'Instance type', defaultValue: 'Raid' },
    },
    {
      id: 'loot-with-alternatives', title: 'More Than One Place to Find It', group: 'census',
      description: `${formatted(sharedLoot)} of ${formatted(loot.total)} indexed item IDs appear in the loot tables of more than one raid or dungeon.`,
      method: 'The chart covers item IDs listed in at least two distinct named instances. Actual drops can depend on patch and difficulty.',
      columns: [numberColumn('instances', 'Instances listing the item'), numberColumn('items', 'Item IDs')],
      rows: loot.rows.slice(1),
      chart: { ...chart('instances', 'items', 'item IDs'), title: 'Multi-instance loot by number of instances' },
      related: { title: `${formatted(loot.leaders.length)} items listed in ${loot.mostInstances} instances`, links: loot.leaders },
    },
    {
      id: 'collectors-atlas', title: 'The Collector’s Atlas', group: 'census',
      description: 'Explore mounts, battle pets, and Legion artifact appearances represented in the 3D collections.',
      method: 'Catalog entries count the distinct entries listed in our model collections. Model variants count alternate looks and representations in those collections. Obtainability varies by collectible and patch.',
      columns: [column('collection', 'Collection'), numberColumn('entries', 'Catalog entries'), numberColumn('models', 'Model variants'), numberColumn('variantsPerEntry', 'Variants per entry')],
      rows: collectibleRows,
    },
    {
      id: 'quest-country', title: 'Quest Country', group: 'geography',
      description: 'Find quest-rich zones and see which quest records have a linked start pin on the local map.',
      method: 'A quest ID counts once in its recorded zone. The chart splits those IDs by whether they appear on a quest-start pin in that same zone. Some quests start in another zone. A dash indicates unavailable pin data, and those zones appear only in the table.',
      columns: [column('zone', 'Zone'), column('edition', 'Edition'), numberColumn('quests', 'Quest IDs'), numberColumn('mapped', 'With local start pin'), numberColumn('withoutLocalPin', 'Without local start pin'), numberColumn('mappedPercent', 'With local pin (%)')],
      rows: editionData.flatMap(edition => questZones(edition, maps)),
      chart: { ...chart('zone', 'quests', 'quest IDs'), title: 'Indexed quests and local map coverage', splitKey: 'mapped', legend: ['With local start pin', 'Without local start pin'] },
      filter: editionFilter,
    },
    {
      id: 'murloc-quest-trail', title: 'On the Murloc Trail', group: 'geography',
      description: 'Open quests with “murloc” or “murlocs” in the title and see where they take you.',
      method: 'Matches English titles of indexed quests with an atlas map. Other quests can involve murlocs without naming them in the title.',
      columns: [column('title', 'Quest'), column('zone', 'Zone'), column('edition', 'Edition')],
      rows: editionData.flatMap(edition => murlocQuestTrail(edition, maps)), filter: editionFilter,
    },
    {
      id: 'longest-quest-chains', title: 'The Long Way Round', group: 'geography',
      description: 'Explore the longest connected quest paths recorded in each edition.',
      method: 'Paths that share the same final quest are grouped. The longest path counts quests along one chain of recorded links, including the starting quest. The linked total also includes the other recorded paths that join it. Cycles are excluded and missing links can shorten a path.',
      columns: [column('start', 'First quest on longest path'), column('end', 'Last linked quest'), column('zone', 'Starting zone'), column('edition', 'Edition'), numberColumn('steps', 'Quests on longest path'), numberColumn('starts', 'Recorded starts'), numberColumn('quests', 'Total linked quests')],
      rows: editionData.flatMap(edition => questChains(edition, maps)), chart: { ...chart('start', 'steps', 'quests'), title: 'Longest recorded quest paths' }, filter: editionFilter,
    },
    {
      id: 'gathering-atlas', title: 'Azeroth for Gatherers', group: 'geography',
      description: 'See the resources and gathering locations marked on the atlas by edition.',
      method: 'Resource types are distinct resource IDs. Pins are mapped spots. Fishing includes pools, while herbalism and mining cover gathering nodes. Pins per type describes map coverage.',
      columns: [column('activity', 'Activity'), column('edition', 'Edition'), numberColumn('types', 'Resource types'), numberColumn('pins', 'Map pins'), numberColumn('pinsPerType', 'Pins per resource type')],
      rows: editionData.flatMap(edition => resourceCounts(edition, gathering)), filter: editionFilter,
    },
    {
      id: 'raid-floorplans', title: 'The Raid Floorplan', group: 'geography',
      description: 'Open multi-level raid maps and see how the encounters are spread across their map levels.',
      method: 'The 24 charts with the most atlas map levels. Encounters per level counts only encounters assigned to a mapped level. Separate raid versions can have separate charts.',
      columns: [column('raid', 'Raid chart'), numberColumn('floors', 'Map levels'), numberColumn('bosses', 'Mapped encounters'), numberColumn('bossesPerLevel', 'Encounters per map level')],
      rows: floorRows,
    },
  ];
}
