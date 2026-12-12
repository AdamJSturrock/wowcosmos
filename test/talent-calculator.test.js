import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { talentDataPaths, talentEditions, talentRoutes } from '../scripts/talent-catalogue.js';
import { renderTalentPage } from '../scripts/talent-pages.js';
import { talentIconTiles } from '../src/talent-icon-tiles.js';
import { createTalentModel } from '../src/talent-workbench-model.js';

const root = new URL('../', import.meta.url);
const origin = 'https://wowcosmos.com';

function record(path) {
  return JSON.parse(readFileSync(new URL('data' + path, root), 'utf8'));
}

function assertIcon(key) {
  assert.ok(Object.hasOwn(talentIconTiles, key), 'Missing artwork for ' + key);
  const [sheet, position] = talentIconTiles[key];
  assert.match(sheet, /^[a-f0-9]{12}$/);
  assert.ok(Number.isInteger(position) && position >= 0 && position < 64);
  assert.ok(existsSync(new URL('src/talent-icons-' + sheet + '.webp', root)));
}

test('published talent routes have canonical pages and valid per-class Blizzard artwork', () => {
  const hub = renderTalentPage('/talents/', origin);
  for (const edition of talentEditions) {
    assert.ok(hub.includes(`href="${edition.path}"`), edition.id);
    if (edition.id === 'mop-classic') continue;
    const directory = renderTalentPage(edition.path, origin);
    assert.ok(existsSync(new URL(edition.art.slice(1), root)), edition.art);
    for (const entry of edition.entries) {
      assert.ok(directory.includes(`href="${entry.path}"`), entry.path);
      assert.ok(talentRoutes.has(entry.path), entry.path);
      assert.ok(talentDataPaths.has(entry.dataPath), entry.path);
      const html = renderTalentPage(entry.path, origin);
      assert.ok(html.includes(`href="${origin + entry.path}"`), entry.path);
      assert.ok(html.includes(`data-workbench-src="${entry.dataPath}"`), entry.path);
      const data = record(entry.dataPath);
      assert.equal(data.edition.id, edition.id, entry.path);
      const character = data.character;
      if (edition.model === 'tier') {
        assert.ok(character.tiers.length > 0);
        for (const { talents } of character.tiers) {
          assert.equal(talents.length, 3);
          for (const talent of talents) assertIcon(talent.icon);
        }
      } else if (edition.model === 'point') {
        assert.equal(character.trees.length, 3);
        const talents = character.trees.flatMap(tree => tree.talents);
        assert.ok(talents.length >= 35);
        for (const talent of talents) assertIcon(talent.icon);
      } else {
        assert.ok(character.nodes.length >= 40);
        for (const node of character.nodes) {
          for (const choice of node.entries) assertIcon(choice.icon);
        }
      }
    }
  }
});

test('the Midnight workbench round trips points and hero tree choices for every live specialization', async () => {
  const midnight = talentEditions.find(edition => edition.id === 'midnight');
  assert.equal(midnight.entries.length, 40);
  for (const spec of midnight.entries) {
    const model = await createTalentModel('retail', record(spec.dataPath));
    const empty = model.restore(new URLSearchParams());
    const ordinary = model.trees[0].nodes.find(node => !model.reason(empty, node, 1, 0));
    const hero = model.trees.flatMap(tree => tree.nodes).find(node => node.type === 'hero-choice');
    assert.ok(ordinary, spec.name);
    assert.ok(hero, spec.name);
    const classPoint = model.adjust(empty, ordinary, 1, 0);
    const built = model.adjust(classPoint, hero, 1, 1);
    assert.equal(model.rank(built, ordinary), 1, spec.name);
    assert.equal(model.entry(built, hero), 1, spec.name);
    const shared = model.restore(new URLSearchParams(model.params(built)));
    assert.deepEqual(shared.ranks, built.ranks, spec.name);
    const imported = model.importBuild(model.exportBuild(built), 90);
    assert.deepEqual(imported.ranks, built.ranks, spec.name);
  }
});
