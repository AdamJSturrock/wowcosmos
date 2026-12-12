import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const editions = new Map([
  ['retail', 'Retail'],
  ['classic-era', 'Classic Era'],
  ['classic-progression', 'Classic Progression'],
  ['forever', 'Forever'],
]);
const kinds = new Map([
  ['items', 'Items'],
  ['npcs', 'NPCs'],
  ['quests', 'Quests'],
  ['zones', 'Zones'],
  ['dungeons', 'Dungeons'],
  ['raids', 'Raids'],
  ['encounters', 'Encounters'],
  ['mounts', 'Mounts'],
  ['pets', 'Battle pets'],
  ['appearances', 'Appearances'],
  ['recipes', 'Recipes'],
  ['achievements', 'Achievements'],
]);
const coverageOptions = new Set(['complete', 'partial']);
const availabilityOptions = new Set(['available', 'unavailable', 'unknown']);
const buildPattern = /^(?:0|[1-9]\d{0,8})(?:\.(?:0|[1-9]\d{0,8})){2,3}$/;
const idPattern = /^[1-9]\d{0,14}$/;
const maxBytes = 128 * 1024 * 1024;

function validObject(value, allowedFields) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).every(key => allowedFields.includes(key));
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function normalizeCollection(collection) {
  if (!validObject(collection, ['coverage', 'records']) || !coverageOptions.has(collection.coverage)
      || !Array.isArray(collection.records)) {
    throw new Error('Expected a complete or partial collection with a records array.');
  }
  const records = new Map();
  for (const [index, record] of collection.records.entries()) {
    if (!validObject(record, ['id', 'availability'])
        || !['number', 'string'].includes(typeof record.id) || !idPattern.test(record.id)
        || !availabilityOptions.has(record.availability)) {
      throw new Error(`Record ${index + 1} needs a positive stable ID and an availability status.`);
    }
    const id = String(record.id);
    if (records.has(id)) throw new Error(`Record ${index + 1} repeats an ID within the collection.`);
    records.set(id, record.availability);
  }
  return { coverage: collection.coverage, records };
}

function normalizeSnapshot(snapshot, index) {
  const context = `Snapshot ${index + 1}`;
  if (!validObject(snapshot, ['edition', 'build', 'date', 'collections']) || !editions.has(snapshot.edition)
      || typeof snapshot.build !== 'string' || !buildPattern.test(snapshot.build)
      || (snapshot.date !== undefined && !validDate(snapshot.date))
      || !validObject(snapshot.collections, [...kinds.keys()]) || !Object.keys(snapshot.collections).length) {
    throw new Error(`${context} needs a supported edition, a numeric build, collections, and a valid date if supplied.`);
  }
  const collections = new Map();
  for (const [kind, label] of kinds) {
    if (!Object.hasOwn(snapshot.collections, kind)) continue;
    try {
      collections.set(kind, normalizeCollection(snapshot.collections[kind]));
    } catch (error) {
      throw new Error(`${context}, ${label}. ${error.message}`);
    }
  }
  return { edition: snapshot.edition, build: snapshot.build, date: snapshot.date ?? null, collections };
}

function compareBuilds(left, right) {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let index = 0; index < 4; index++) {
    const difference = (a[index] ?? -1) - (b[index] ?? -1);
    if (difference) return difference;
  }
  return 0;
}

function recordCounts(collection) {
  let available = 0;
  let unavailable = 0;
  for (const status of collection.records.values()) {
    if (status === 'available') available++;
    if (status === 'unavailable') unavailable++;
  }
  return { records: collection.records.size, available, unavailable, unknown: collection.records.size - available - unavailable };
}

function compareCollections(before, after) {
  if (before.coverage !== 'complete' || after.coverage !== 'complete') {
    return { coverage: 'Partial comparison', added: null, absent: null, activated: null, deactivated: null, knownAtBoth: null };
  }
  let added = 0;
  let absent = 0;
  let activated = 0;
  let deactivated = 0;
  let knownAtBoth = 0;
  for (const [id, availability] of after.records) {
    const previous = before.records.get(id);
    if (previous === undefined) added++;
    else if (previous !== 'unknown' && availability !== 'unknown') {
      knownAtBoth++;
      if (previous === 'unavailable' && availability === 'available') activated++;
      if (previous === 'available' && availability === 'unavailable') deactivated++;
    }
  }
  for (const id of before.records.keys()) if (!after.records.has(id)) absent++;
  return { coverage: 'Both complete', added, absent, activated, deactivated, knownAtBoth };
}

function columns(...fields) {
  return fields.map(([key, label, numeric]) => ({ key, label, ...(numeric ? { numeric: true } : {}) }));
}

export function snapshotReportsFromDocument(document) {
  if (!validObject(document, ['snapshots']) || !Array.isArray(document.snapshots) || !document.snapshots.length) {
    throw new Error('Expected a non-empty snapshots array.');
  }
  const byEdition = new Map([...editions.keys()].map(edition => [edition, []]));
  for (const [index, snapshot] of document.snapshots.entries()) {
    const entry = normalizeSnapshot(snapshot, index);
    byEdition.get(entry.edition).push(entry);
  }
  const sizeRows = [];
  const changeRows = [];
  for (const [edition, snapshots] of byEdition) {
    const previousByKind = new Map();
    let previousDate = null;
    snapshots.sort((a, b) => compareBuilds(a.build, b.build));
    for (const [index, snapshot] of snapshots.entries()) {
      if (snapshots[index - 1]?.build === snapshot.build) throw new Error('A build is repeated within an edition.');
      if (snapshot.date) {
        if (previousDate && snapshot.date < previousDate) throw new Error('Snapshot dates must follow build order within an edition.');
        previousDate = snapshot.date;
      }
      for (const [kind, collection] of snapshot.collections) {
        const identity = { edition: editions.get(edition), kind: kinds.get(kind) };
        sizeRows.push({
          ...identity, build: snapshot.build, date: snapshot.date,
          coverage: collection.coverage === 'complete' ? 'Complete' : 'Partial', ...recordCounts(collection),
        });
        const previous = previousByKind.get(kind);
        if (previous) {
          changeRows.push({
            ...identity, before: previous.build, after: snapshot.build,
            ...compareCollections(previous.collections.get(kind), collection),
          });
        }
        previousByKind.set(kind, snapshot);
      }
    }
  }
  const reports = [{
    id: 'content-snapshots',
    title: 'The Game by Build',
    group: 'census',
    description: 'Count indexed records and check which were available to players in each game build.',
    method: 'Each row covers one content type in one edition and build. Complete coverage includes the full record set for that type. Partial coverage counts the records included. Availability can be unknown even when record coverage is complete. Dates, where shown, identify the snapshot.',
    columns: columns(
      ['edition', 'Edition'], ['kind', 'Content type'], ['build', 'Build'], ['date', 'Snapshot date'], ['coverage', 'Coverage'],
      ['records', 'Indexed records', true], ['available', 'Known available', true], ['unavailable', 'Known unavailable', true], ['unknown', 'Availability unknown', true],
    ),
    rows: sizeRows,
    filter: { key: 'kind', label: 'Content type' },
  }];
  if (changeRows.length) reports.push({
    id: 'content-snapshot-changes',
    title: 'What Changed Between Builds?',
    group: 'history',
    description: 'Compare the records that appeared, disappeared, or changed availability between indexed builds.',
    method: 'Each row compares consecutive available snapshots for one edition and content type. The builds may be several patches apart. Record and availability changes require complete coverage at both endpoints. Availability changes count continuing records with known status at both endpoints.',
    columns: columns(
      ['edition', 'Edition'], ['kind', 'Content type'], ['before', 'Earlier build'], ['after', 'Later build'], ['coverage', 'Coverage'],
      ['added', 'New records', true], ['absent', 'Missing records', true], ['activated', 'Became available', true],
      ['deactivated', 'Became unavailable', true], ['knownAtBoth', 'Availability compared', true],
    ),
    rows: changeRows,
    filter: { key: 'kind', label: 'Content type' },
  });
  return reports;
}

export async function buildSnapshotReports(filePath = process.env.WOWCOSMOS_REPORT_SNAPSHOTS) {
  if (!filePath) return [];
  let bytes;
  let handle;
  try {
    handle = await open(filePath, constants.O_RDONLY | constants.O_NONBLOCK);
    const info = await handle.stat();
    if (info.isFile() && info.size <= maxBytes) bytes = await handle.readFile();
  } catch {
    throw new Error('Unable to read the content snapshot file.');
  } finally {
    await handle?.close();
  }
  if (!bytes || bytes.length > maxBytes) throw new Error('Expected a content snapshot file of at most 128 MiB.');
  let document;
  try {
    document = JSON.parse(bytes.toString('utf8'));
  } catch {
    throw new Error('The content snapshot file contains invalid JSON.');
  }
  return snapshotReportsFromDocument(document);
}
