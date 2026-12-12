import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { buildDataAtlasReports } from '../scripts/data-atlas-reports.js';
import { renderDataAtlasPage } from '../scripts/data-atlas-page.js';
import { renderSiteHeader } from '../scripts/site-nav.js';
import { siteDiscovery } from '../scripts/site-discovery.js';
import { expansions } from '../src/expansion-timeline.js';
import { dataAtlasPath } from '../src/library-paths.js';

const origin = 'https://example.com';
const reports = await buildDataAtlasReports();

test('report keys, column types and atlas links form a valid public catalog', () => {
  const ids = new Set();
  for (const report of reports) {
    assert.match(report.id, /^[a-z][a-z\d-]+$/);
    assert.ok(!ids.has(report.id), report.id);
    ids.add(report.id);
    assert.ok(report.title && report.description && report.method, report.id);
    assert.ok(report.columns.length && report.rows.length, report.id);
    const keys = report.columns.map(column => column.key);
    assert.equal(new Set(keys).size, keys.length, report.id);
    for (const row of report.rows) {
      for (const column of report.columns) {
        if (column.numeric && row[column.key] != null) {
          assert.ok(Number.isFinite(row[column.key]), `${report.id}: ${column.key}`);
        }
      }
      if (row.href) {
        assert.match(row.href, /^\/(?![\\/])/);
        assert.equal(new URL(row.href, origin).origin, origin);
      }
    }
  }
  assert.ok(ids.has('city-populations'));
  assert.ok(ids.has('shattering-of-the-barrens'));
});

test('the quest giver census counts marked NPCs and excludes ambiguous object pins', async () => {
  const catalogue = JSON.parse(await readFile(new URL('../src/gathering/pois-retail.json', import.meta.url), 'utf8'));
  const questPins = Object.values(catalogue.zones).flatMap(zone => zone.pois)
    .filter(pin => pin.t === 'quest' && Number.isInteger(pin.id) && pin.id > 0);
  const npcPins = questPins.filter(pin => ['A', 'H', 'N'].includes(pin.f));
  const roles = reports.find(report => report.id === 'npc-census').rows;
  const retail = roles.find(row => row.edition === 'Retail' && row.role === 'Quest givers');
  assert.ok(npcPins.length < questPins.length, 'the inputs include ambiguous quest pins');
  assert.equal(retail.pins, npcPins.length);
  assert.equal(retail.npcIds, new Set(npcPins.map(pin => pin.id)).size);
});

test('the city population atlas pairs every estimate with an ordered scenario range', () => {
  const { chart, rows } = reports.find(report => report.id === 'city-populations');
  assert.ok(rows.length >= 12);
  for (const row of rows) {
    assert.ok(row[chart.lowKey] >= 0 && row[chart.lowKey] < row[chart.highKey]);
    assert.ok(row[chart.valueKey] >= row[chart.lowKey] && row[chart.valueKey] <= row[chart.highKey]);
  }
});

test('the growth chart includes the full expansion comparison before enhancement', () => {
  const report = reports.find(report => report.id === 'how-wow-grew');
  const html = renderDataAtlasPage(origin, [report]);
  assert.equal([...html.matchAll(/data-atlas-chart-row=/g)].length, report.rows.length);
  assert.ok(html.includes('Dungeon and raid entries by expansion'));
  assert.match(html, /data-atlas-value="2004">2004<\/td>/);
  assert.doesNotMatch(html, /2,004/);
  assert.match(html, /data-atlas-chart-split-key="dungeons"/);
  for (const row of report.rows) assert.equal(row.entries, row.dungeons + row.raids);
  assert.ok(reports.find(report => report.id === 'patch-by-patch').rows.every(row => /^\d{4}$/.test(row.year)));
});

test('quest highlights cover every expansion and open era-specific quest records', () => {
  const report = reports.find(report => report.id === 'quests-by-expansion');
  const expansionNames = [...new Set(report.rows.map(row => row.expansion))];
  assert.deepEqual(expansionNames, expansions.map(era => era.name));
  const ids = new Set();
  for (const row of report.rows) {
    const link = new URL(row.href, origin);
    const id = link.searchParams.get('quest');
    assert.match(id, /^\d+$/);
    assert.ok(!ids.has(id));
    assert.ok(link.hash.includes('/') && !link.hash.endsWith('/world'));
    ids.add(id);
  }
});

test('Quest Country joins quest IDs to local pins and keeps unknown coverage out of the chart', async () => {
  const report = reports.find(report => report.id === 'quest-country');
  const retail = report.rows.find(row => row.edition === 'Retail' && row.zone === 'Eversong Woods');
  const { quests } = JSON.parse(await readFile(new URL('../src/gathering/quests-retail.json', import.meta.url), 'utf8'));
  const { zones } = JSON.parse(await readFile(new URL('../src/gathering/pois-retail.json', import.meta.url), 'utf8'));
  const pins = zones['eversong-woods'].pois.filter(pin => pin.t === 'quest');
  const linkedIds = new Set(pins.flatMap(pin => (pin.q || []).map(quest => quest[2])));
  assert.equal(retail.mapped, Object.entries(quests).filter(([id, quest]) => quest.z === 'eversong-woods' && linkedIds.has(Number(id))).length);
  assert.equal(retail.mapped + retail.withoutLocalPin, retail.quests);
  assert.notEqual(retail.mapped, pins.length);
  const chartRows = [...renderDataAtlasPage(origin, [report]).matchAll(/data-atlas-chart-row="(\d+)"/g)];
  assert.ok(chartRows.length > 0);
  for (const [, index] of chartRows) {
    assert.equal(report.rows[index].edition, 'Retail');
    assert.ok(Number.isFinite(report.rows[index].mapped));
  }
});

test('the Retail Barrens row compares both zones against the original ID set', () => {
  const { rows } = reports.find(report => report.id === 'barrens-quest-records');
  const combined = rows.find(row => row.label === 'Both Barrens zones · Retail');
  const sides = rows.filter(row => /^(Northern|Southern) Barrens/.test(row.label));
  assert.equal(combined.quests, sides.reduce((sum, row) => sum + row.quests, 0));
  assert.equal(combined.classicMatches, sides.reduce((sum, row) => sum + row.classicMatches, 0));
  assert.equal(combined.otherIds + combined.classicMatches, combined.quests);
});

test('the reports are present in server-rendered HTML and site discovery', () => {
  const html = renderDataAtlasPage(origin, reports);
  assert.match(html, /<link rel="canonical" href="https:\/\/example\.com\/data\/"/);
  assert.match(html, /<table\b/);
  assert.match(html, /id="city-populations"/);
  assert.match(html, /id="shattering-of-the-barrens"/);
  assert.match(html, /<script[^>]+src="\/src\/data-atlas\.js"/);
  assert.ok(renderSiteHeader().includes(`href="${dataAtlasPath}"`));
  assert.ok(siteDiscovery.get('/sitemap-en.xml').render(origin).includes(`${origin}${dataAtlasPath}`));
});
