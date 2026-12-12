import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { renderSocialPage, socialPageForPath } from '../scripts/social-pages.js';
import { instanceBossFromSearch, instanceBossSearch, instanceFloorSearch } from '../src/atlas-url.js';
import { editions } from '../src/editions.js';
import { instanceById, instanceSelectionFor } from '../src/instances.js';

const comparisons = [
  ['deadmines', 'Edwin VanCleef', 'Vanessa VanCleef', 8, 6],
  ['shadowfang-keep', 'Archmage Arugal', 'Lord Godfrey', 9, 5],
  ['scholomance', 'Ras Frostwhisper', 'Lilian Voss', 13, 5],
  ['scarlet-monastery', 'Scarlet Commander Mograine', 'Brother Korloff', 5, 3],
  ['scarlet-halls', 'Herod', 'Armsmaster Harlan', 3, 3],
];

test('original rosters and artwork agree in Classic, Forever, and the shared Atlas catalog', () => {
  for (const [id, originalName, modernName, originalCount, modernCount] of comparisons) {
    const original = instanceById.get(id);
    const modern = instanceById.get(`${id}-dungeon`);

    assert.equal(original.journalId, null, id);
    assert.ok(modern.journalId, id);
    assert.equal(original.bosses.length, originalCount, id);
    assert.equal(modern.bosses.length, modernCount, id);
    assert.notEqual(modern.floors[0].image, original.floors[0].image, id);
    assert.deepEqual(original.floors.map(floor => floor.image), [original.classicImage], id);
    assert.ok(original.bosses.every(boss => boss.floor === 1 && !boss.pos), id);
    assert.ok(original.bosses.some(boss => boss.name === originalName), id);
    assert.ok(modern.bosses.some(boss => boss.name === modernName), id);
    assert.ok(modern.bosses.every(boss => boss.name !== originalName), id);
    assert.ok(original.bosses.every(boss => boss.name !== modernName), id);

    for (const edition of ['classic', 'forever', 'retail']) {
      const chart = editions[edition].regionById.get(id);
      assert.deepEqual(chart.instanceBosses, original.bosses, `${edition}: ${id}`);
      assert.equal(chart.image, original.classicImage, `${edition}: ${id}`);
    }
  }
});

test('published instance guides and encounter structured data use the same era-specific roster', () => {
  const template = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

  for (const [id, originalName, modernName] of comparisons) {
    for (const [variant, expected, excluded] of [
      [id, originalName, modernName],
      [`${id}-dungeon`, modernName, originalName],
    ]) {
      const path = `/atlas/retail/${variant}/`;
      const html = renderSocialPage(template, socialPageForPath(path));
      const list = html.match(/<ul class="instance-guide-encounters">([\s\S]*?)<\/ul>/)[1];
      const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
      const page = graph.find(node => node['@type'] === 'WebPage');
      const section = page.hasPart.find(part => part['@id'].endsWith('#instance-encounters'));
      const names = section.mainEntity.itemListElement.map(item => item.name);

      assert.ok(list.includes(expected), variant);
      assert.ok(!list.includes(excluded), variant);
      assert.ok(names.includes(expected), variant);
      assert.ok(!names.includes(excluded), variant);
      assert.equal(names.length, instanceById.get(variant).bosses.length, variant);
      const boss = instanceById.get(variant).bosses.find(item => item.name === expected);
      const search = instanceBossSearch(instanceFloorSearch('', boss.floor), boss.id).replaceAll('&', '&amp;');
      assert.ok(list.includes(`href="${path}${search}" data-instance-floor-link="${boss.floor}" data-instance-boss-link="${boss.id}"`), variant);
      assert.match(html, /class="instance-guide-open-map" data-instance-floor-link="1">Open floor map/, variant);
    }
  }
});

test('a boss URL selects its real floor, preserves the supplied query and rejects another instance’s boss', () => {
  const modern = editions.retail.regionById.get('deadmines-dungeon');
  const original = editions.classic.regionById.get('deadmines');
  const search = instanceBossSearch('?floor=1&q=test', 95);
  assert.equal(search, '?floor=1&q=test&boss=95');
  assert.deepEqual(instanceSelectionFor(modern, 1, instanceBossFromSearch(search)), { floor: 2, bossId: '95' });
  assert.deepEqual(instanceSelectionFor(original, 1, '95'), { floor: 1, bossId: null });
  assert.equal(instanceBossFromSearch('?boss=95&boss=2631'), null);
  assert.equal(instanceBossFromSearch('?boss=..'), null);
  assert.equal(instanceBossFromSearch('?boss=classic-archmage-arugal'), 'classic-archmage-arugal');
  assert.equal(instanceBossSearch(search, null), '?floor=1&q=test');
});
