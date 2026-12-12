import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { buildSnapshotReports, snapshotReportsFromDocument } from '../scripts/data-atlas-snapshots.js';

const snapshot = (build, collections, edition = 'retail', date) => ({ build, edition, collections, date });
const collection = (coverage, ...records) => ({ coverage, records: records.map(([id, availability]) => ({ id, availability })) });

test('snapshot reports keep editions separate and compare known states on continuing records', () => {
  const before = snapshot('12.2.0.40', {
    items: collection('complete', [1, 'available'], [2, 'unavailable'], [3, 'unknown'], [4, 'available']),
  });
  const after = snapshot('12.10.0.10', {
    items: collection('complete', ['1', 'unavailable'], [2, 'available'], [3, 'available'], [5, 'available']),
  });
  const anotherEdition = snapshot('12.2.0.40', { items: collection('complete', [1, 'unknown']) }, 'forever');
  const [counts, changes] = snapshotReportsFromDocument({ snapshots: [after, anotherEdition, before] });

  assert.deepEqual(counts.rows.map(row => [row.edition, row.build, row.date, row.records, row.unknown]), [
    ['Retail', '12.2.0.40', null, 4, 1], ['Retail', '12.10.0.10', null, 4, 0], ['Forever', '12.2.0.40', null, 1, 1],
  ]);
  assert.deepEqual(changes.rows, [{
    edition: 'Retail', kind: 'Items', before: '12.2.0.40', after: '12.10.0.10', coverage: 'Both complete',
    added: 1, absent: 1, activated: 1, deactivated: 1, knownAtBoth: 2,
  }]);
});

test('omitted kinds stay missing and partial coverage never creates apparent removals', () => {
  const [counts, changes] = snapshotReportsFromDocument({ snapshots: [
    snapshot('1.0.0', { items: collection('complete', [100000000000000, 'available']) }),
    snapshot('1.0.1', { quests: collection('complete') }),
    snapshot('1.0.2', { items: collection('partial', [41, 'available']) }),
  ] });
  assert.deepEqual(counts.rows.map(row => [row.kind, row.coverage, row.records]), [
    ['Items', 'Complete', 1], ['Quests', 'Complete', 0], ['Items', 'Partial', 1],
  ]);
  assert.deepEqual(changes.rows, [{
    edition: 'Retail', kind: 'Items', before: '1.0.0', after: '1.0.2', coverage: 'Partial comparison',
    added: null, absent: null, activated: null, deactivated: null, knownAtBoth: null,
  }]);
  assert.doesNotMatch(JSON.stringify([counts, changes]), /100000000000000/);
});

test('snapshot validation rejects duplicate IDs, duplicate builds, and impossible or inconsistent dates', () => {
  const base = snapshot('1.0.0', { items: collection('complete') }, 'classic-era', '2004-11-23');
  assert.throws(() => snapshotReportsFromDocument({ snapshots: [base, base] }), /build is repeated/);
  assert.throws(() => snapshotReportsFromDocument({ snapshots: [{ ...base, date: '2025-02-29' }] }), /valid date/);
  assert.throws(() => snapshotReportsFromDocument({ snapshots: [base, { ...base, build: '1.0.1', date: '2004-11-22' }] }), /follow build order/);
  assert.throws(() => snapshotReportsFromDocument({ snapshots: [snapshot('1.0.0', {
    items: collection('complete', [1, 'unknown'], ['1', 'available']),
  })] }), /repeats an ID/);
});

test('optional snapshot files are loaded without publishing raw IDs, provenance, or path contents', async t => {
  assert.deepEqual(await buildSnapshotReports(''), []);
  const directory = await mkdtemp(join(tmpdir(), 'atlas-snapshot-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, 'private.json');
  const base = snapshot('1.0.0', { npcs: collection('partial', [9977668, 'unknown']) }, 'classic-era', '2004-11-23');
  await writeFile(file, JSON.stringify({ snapshots: [base] }));
  const reports = await buildSnapshotReports(file);
  assert.equal(reports[0].rows[0].records, 1);
  assert.doesNotMatch(JSON.stringify(reports), /9977668|private.json/);
  await writeFile(file, JSON.stringify({ snapshots: [{ ...base, source: 'PRIVATE-SOURCE' }] }));
  await assert.rejects(buildSnapshotReports(file), error => error.message.includes('Snapshot 1') && !error.message.includes('PRIVATE-SOURCE'));
  await assert.rejects(buildSnapshotReports(join(directory, 'unreadable')), { message: 'Unable to read the content snapshot file.' });
});
