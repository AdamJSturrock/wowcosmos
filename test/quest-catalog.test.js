import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { questCatalogConfig, questCatalogEntry, questCatalogPaths, questCatalogShards, questFirstPage, questRecordFiles, questRecordIds } from '../scripts/quest-catalog.js';
import { shardForState } from '../src/gathering.js';
import { questPageSize, questRecordDataPath, questRecordPath } from '../src/quest-record-links.js';
import { renderQuestHelpPage } from '../scripts/quest-help-page.js';
import worker from '../server/worker.js';
import { socialDestination, socialDestinationForPath } from '../src/social-catalog.js';

test('quest catalog retains the quest names and mapped destinations for each Atlas edition', () => {
  const shards = questCatalogShards();
  assert.deepEqual([...shards.keys()], questCatalogPaths);
  for (const { id, count } of questCatalogConfig()) {
    const { names, rows, zones } = JSON.parse(shards.get(`/quest-catalog/${id}.json`));
    const source = JSON.parse(readFileSync(new URL(`../src/gathering/quests-${id}.json`, import.meta.url)));
    assert.equal(rows.length, count);
    assert.equal(rows.length, Object.keys(source.quests).length);
    for (const [quest, name, zoneIndex, start, end, , , giverZone] of rows) {
      assert.equal(name, source.quests[quest].n);
      assert.equal(zones[zoneIndex][0], source.quests[quest].z);
      assert.equal(names[start], source.quests[quest].s?.[0] || '');
      assert.equal(names[end], source.quests[quest].e?.[0] || '');
      if (giverZone !== undefined) assert.equal(zones[giverZone][0], source.quests[quest].s[1]);
    }
    for (const [placeId, title, path, hash] of zones) {
      const canonical = socialDestinationForPath(path);
      const destination = hash ? socialDestination(hash) : canonical;
      assert.ok(canonical && title);
      assert.equal(destination.placeId, placeId);
      assert.equal(shardForState(destination.edition, destination.expansion).id, id, path + hash);
    }
  }
});

test('index and record data can link to the correct locale-aware Atlas dossier', () => {
  assert.equal(questCatalogEntry('classic', 155).href, '/classic/eastern-kingdoms/westfall/?quest=155');
  assert.equal(questCatalogEntry('classic', 132).href, '/classic/eastern-kingdoms/redridge-mountains/?quest=132');
  assert.equal(questCatalogEntry('forever', 141, 'fr').href, '/fr/forever/eastern-kingdoms/elwynn-forest/stormwind/?quest=141');
  assert.equal(questCatalogEntry('forever', '4921', 'fr').href, '/fr/forever/kalimdor/the-barrens/?quest=4921');
  assert.match(questCatalogEntry('retail', 12806).href, /\?quest=12806#retail\/(?:era\/[^/]+\/)?northrend\/icecrown$/);
  assert.doesNotMatch(questCatalogEntry('tbc-wrath', 12806).href, /#/);
  assert.equal(questCatalogEntry('retail', -42), null);
  assert.equal(questCatalogEntry('unknown', 155), null);
});

test('catalog search includes quest objective targets', () => {
  const { names, rows } = JSON.parse(questCatalogShards().get('/quest-catalog/classic.json'));
  const lostInBattle = rows.find(([id]) => id === 4921);
  assert.ok(lostInBattle[6].some(index => names[index] === 'Beaten Corpse'));
});


test('every catalogued ID has an individual record with its editions and Atlas destinations', () => {
  const files = new Map([...questRecordFiles()].map(([path, body]) => [path, JSON.parse(body)]));
  const ids = new Set();
  for (const { id: edition } of questCatalogConfig()) {
    const { rows, zones } = JSON.parse(questCatalogShards().get(`/quest-catalog/${edition}.json`));
    for (const [id, name, zone, , , , , giver = zone] of rows) {
      ids.add(id);
      const [, , path, hash] = zones[giver];
      const record = files.get(questRecordDataPath(id))[id][edition];
      assert.equal(record.name, name);
      assert.equal(record.atlas, `${path}?quest=${id}${hash}`);
    }
  }
  assert.deepEqual(questRecordIds(), [...ids].sort((a, b) => a - b));
  assert.equal([...files.values()].reduce((sum, shard) => sum + Object.keys(shard).length, 0), ids.size);
});

test('the unfiltered quest hub already has a full page and a link to page two', () => {
  const html = renderQuestHelpPage('/quests/', 'https://wowcosmos.com');
  const firstPage = questFirstPage('en');
  assert.equal(firstPage.length, questPageSize);
  assert.equal(new Set(firstPage.map(({ quest }) => quest.id)).size, questPageSize);
  const links = [...html.matchAll(/class="quest-result__link" href="([^"]+)"/g)].map(([, link]) => link);
  assert.deepEqual(links, firstPage.map(({ quest, edition }) => questRecordPath(quest.id, edition)));
  assert.match(html, /href="\?page=2#browse" rel="next"/);
});

test('the production Worker serves canonical quest pages and edition-specific Atlas links', async () => {
  const origin = 'https://wowcosmos.com';
  const assets = {
    fetch: async request => {
      const path = new URL(request.url).pathname;
      const file = questRecordFiles().get(path);
      return new Response(file, { status: file ? 200 : 404 });
    },
  };
  const call = (path, init, ASSETS = assets) => worker.fetch(new Request(origin + path, init), { ASSETS });
  const response = await call('/quests/155/?edition=classic');
  assert.equal(response.status, 200);
  const body = await response.text();
  assert.match(body, /<h1>The Defias Brotherhood<\/h1>/);
  assert.match(body, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/quests\/155\/">/);
  assert.match(body, /Quest #155 · Classic Era/);
  assert.match(body, /href="\/quests\/166\/\?edition=classic"/);
  assert.match(body, /href="\/classic\/eastern-kingdoms\/westfall\/\?quest=155"/);
  assert.match(body, /The Defias Traitor/);

  const alternate = await call('/quests/155/?edition=forever');
  assert.match(await alternate.text(), /href="\/forever\/eastern-kingdoms\/westfall\/\?quest=155"/);
  const redirect = await call('/quests/155?edition=forever');
  assert.equal(redirect.status, 301);
  assert.equal(redirect.headers.get('location'), origin + '/quests/155/?edition=forever');
  assert.equal((await call('/quests/9999999999/')).status, 404);
  assert.equal((await call('/quests/155/', { method: 'POST' })).status, 405);
  assert.equal(await (await call('/quests/155/', { method: 'HEAD' })).text(), '');
  assert.equal((await call('/quests/155/', undefined, { fetch: async () => new Response(null, { status: 404 }) })).status, 503);
});
