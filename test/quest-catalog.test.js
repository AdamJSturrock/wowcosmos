import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { questCatalogConfig, questCatalogEntry, questCatalogPaths, questCatalogShards } from '../scripts/quest-catalog.js';
import { shardForState } from '../src/gathering.js';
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

test('featured quests use the same locale-aware dossier links as catalog results', () => {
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
