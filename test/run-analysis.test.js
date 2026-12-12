import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRunCsv, runCsvLimit, summarizeRunUsage } from '../src/run-analysis-data.js';
import { renderRunAnalysis } from '../scripts/run-analysis-page.js';

const header = 'run_id,key_level,role,spec,timed';

test('parses trimmed CSV with quotes, BOM, escaped quotes and common role/flag spellings', () => {
  const csv = '\uFEFF"run_id", "key_level", "role", "spec", "timed"\r\n  "a,b", +12, dps, "Example ""Spec""", 1\r\n\r\n';
  assert.deepEqual(parseRunCsv(csv), [{
    runId: 'a,b',
    keyLevel: 12,
    role: 'Damage',
    spec: 'Example "Spec"',
    timed: true,
  }]);
});

test('rejects malformed rows with the original line number and prevents inconsistent run IDs', () => {
  assert.throws(() => parseRunCsv(''), /at least one player slot/);
  assert.throws(() => parseRunCsv(header), /below the header/);
  assert.throws(() => parseRunCsv('spec,timed\nArcane Mage,true'), /Use the header/);
  assert.throws(() => parseRunCsv(`${header}\n\nA,0,Tank,Guardian Druid,true`), /Line 3.*key_level/);
  assert.throws(() => parseRunCsv(`${header}\nA,12,Support,Arcane Mage,true`), /Line 2.*role/);
  assert.throws(() => parseRunCsv(`${header}\nA,12,Tank,Guardian Druid,maybe`), /Line 2.*timed/);
  assert.throws(() => parseRunCsv(`${header}\nA,12,Tank,"Guardian Druid,true`), /Line 2.*quoted field/);
  assert.throws(() => parseRunCsv(`${header}\nA,12,Tank,"Guardian" Druid,true`), /Line 2.*quotation marks/);
  assert.throws(() => parseRunCsv(`${header}\nA,12,Tank,Guardian Druid,true\nA,13,Damage,Arcane Mage,true`), /Line 3.*same run/);
  assert.throws(() => parseRunCsv(`${header}\nA,12,Tank,Guardian Druid,true\nA,12,Damage,Arcane Mage,false`), /Line 3.*same run/);
  assert.throws(() => parseRunCsv(' '.repeat(runCsvLimit + 1)), /smaller/);
});

test('timed samples count observed player slots separately from distinct runs, within the filters', () => {
  const rows = parseRunCsv(`${header}
A,12,Tank,Guardian Druid,true
A,12,Damage,Arcane Mage,true
A,12,dps,arcane mage,1
B,14,Damage,Arcane Mage,true
B,14,Damage,Beast Mastery Hunter,true
C,15,Damage,Arcane Mage,false
D,9,Damage,Beast Mastery Hunter,true`);
  assert.deepEqual(summarizeRunUsage(rows, { role: 'Damage', minKey: 12 }), {
    slotCount: 4,
    runCount: 2,
    specs: [
      { spec: 'Arcane Mage', role: 'Damage', slots: 3, share: .75, runs: 2 },
      { spec: 'Beast Mastery Hunter', role: 'Damage', slots: 1, share: .25, runs: 1 },
    ],
  });
  const aggregated = summarizeRunUsage(rows);
  assert.equal(aggregated.slotCount, 6);
  assert.equal(aggregated.runCount, 3);
  assert.deepEqual(summarizeRunUsage(rows, { role: 'Healer', minKey: 20 }), {
    slotCount: 0,
    runCount: 0,
    specs: [],
  });
});

test('the panel renders a labeled form and accessible table structure', () => {
  const html = renderRunAnalysis();
  assert.match(html, /id="mythic-spec-usage"/);
  assert.match(html, /for="mythic-run-csv"/);
  assert.match(html, /role="status"/);
  assert.match(html, /<caption>Representation among matching timed player slots<\/caption>/);
});
