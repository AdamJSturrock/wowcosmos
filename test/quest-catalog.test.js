import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { questCatalogConfig, questCatalogEntry, questCatalogPaths, questCatalogShards, questFirstPage, questRecordFiles, questRecordIds } from '../scripts/quest-catalog.js';
import { questAvailabilityCopy, questAvailabilityFor } from '../src/quest-availability.js';
import { findQuests, parseSelection, prepareCatalog, questResultDetails } from '../src/quest-catalog.js';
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
      if (giverZone !== undefined && giverZone !== zoneIndex) assert.equal(zones[giverZone][0], source.quests[quest].s[1]);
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

test('quest search prefers playable variants and separates removed from unverified records', () => {
  const catalogs = questCatalogConfig().map(({ id }) => {
    const data = JSON.parse(questCatalogShards().get(`/quest-catalog/${id}.json`));
    return [id, prepareCatalog({ ...data, rows: data.rows.filter(([id]) => id === 4921) }, id)];
  });
  const { compare } = new Intl.Collator('en');
  function search(availability) {
    const fields = { q: '4921', availability };
    return findQuests(catalogs, parseSelection(key => fields[key]), compare)[0];
  }
  assert.equal(search('all').edition, 'classic');
  assert.equal(search('playable').editionCount, 2);
  assert.equal(search('historic').edition, 'retail');
  assert.equal(search('unknown').edition, 'tbc-wrath');
  const copy = questAvailabilityCopy('en');
  assert.match(questResultDetails(search('playable').quest, copy), /Horde.*Requires level 14.*Start Mankrik/);
  assert.equal(questResultDetails(search('historic').quest, copy), 'Removed in patch 4.0.3a.');
  assert.equal(questCatalogEntry('retail', 4921).availability.status, 'historic');
  assert.equal(questAvailabilityFor('retail', 12806).status, 'unknown');
  assert.match(renderQuestHelpPage('/quests/', 'https://wowcosmos.com', 'fr'), /Disponibilité\s*<select name="availability"/);
});

test('the public Lost in Battle record defaults to a playable edition and treats Retail as history', async () => {
  const path = questRecordDataPath(4921);
  const assets = { fetch: async request => {
    assert.equal(new URL(request.url).pathname, path);
    return new Response(questRecordFiles().get(path));
  } };
  const fetchRecord = query => worker.fetch(new Request(`https://wowcosmos.com/quests/4921/${query}`), { ASSETS: assets });
  const defaultRecord = await (await fetchRecord('')).text();
  assert.match(defaultRecord, /Quest #4921 · Classic Era/);
  assert.match(defaultRecord, /Open quest in the Atlas/);
  const historic = await (await fetchRecord('?edition=retail')).text();
  assert.match(historic, /Removed in patch 4\.0\.3a/);
  assert.match(historic, /href="\/quests\/4921\/\?edition=forever"/);
  assert.doesNotMatch(historic, /Open quest in the Atlas|id="quest-stops-title"/);
  assert.match(historic, /data-correction-entity="quest-4921" data-correction-edition="retail"/);
});
