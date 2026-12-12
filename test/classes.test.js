import test from 'node:test';
import assert from 'node:assert/strict';
import { classById, classPaths, classes, classesPath } from '../scripts/class-catalogue.js';
import { renderClassesPage } from '../scripts/classes-page.js';
import { pageSocialCard } from '../scripts/page-social-cards.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';

const origin = 'https://wowcosmos.com';
const editionFor = (id, edition) => classById.get(id).editions.find(record => record.id === edition);

test('Classes renders the directory, 13 canonical pages, and distinct Open Graph cards', () => {
  assert.equal(classes.length, 13);
  assert.equal(classPaths.length, 14);
  const images = new Set();
  for (const path of classPaths) {
    const html = renderClassesPage(path, origin);
    assert.equal([...html.matchAll(/<h1>/g)].length, 1, path);
    assert.ok(html.includes('<link rel="canonical" href="' + origin + path + '">'), path);
    const image = pageSocialCard(path);
    assert.equal(image.width, 1200);
    assert.equal(image.height, 630);
    assert.ok(html.includes('content="' + origin + image.path + '"'), path);
    images.add(image.path);
  }
  assert.equal(images.size, classPaths.length);
  const directory = renderClassesPage(classesPath, origin);
  for (const entry of classes) assert.ok(directory.includes('data-class-path="' + entry.path + '"'), entry.path);
  assert.equal(renderClassesPage('/classes/unknown/', origin), null);
});

test('edition rules and guides stay scoped to the selected version', () => {
  assert.deepEqual(editionFor('paladin', 'classic-era').races.map(group => group.faction), ['Alliance']);
  assert.deepEqual(editionFor('shaman', 'classic-era').races.map(group => group.faction), ['Horde']);
  assert.ok(editionFor('shaman', 'tbc-classic').races[0].races.includes('Draenei'));
  assert.ok(editionFor('shaman', 'forever').races[0].races.includes('Dwarf'));
  assert.ok(editionFor('paladin', 'forever').races[1].races.includes('Forsaken'));
  assert.equal(editionFor('evoker', 'classic-era').races.length, 0);
  assert.deepEqual(editionFor('evoker', 'retail').races, [{ faction: 'Faction choice', races: ['Dracthyr'] }]);
  assert.equal(editionFor('hunter', 'retail').specs.find(spec => spec.title === 'Survival').range, 'melee');
  assert.equal(editionFor('hunter', 'mop-classic').specs.find(spec => spec.title === 'Survival').range, 'ranged');
  for (const entry of classes) {
    const mists = editionFor(entry.id, 'mop-classic');
    if (!mists.races.length) continue;
    assert.ok(mists.guides.some(guide => guide.talentPlanner && guide.className === entry.name), entry.name);
  }
});

test('Legion, map and creator paths are valid across the class catalogue', () => {
  const atlasPaths = new Set(canonicalSocialEntries().map(socialPath));
  assert.equal(classes.filter(entry => entry.legion).length, 12);
  assert.equal(classes.flatMap(entry => entry.legion?.artifacts ?? []).length, 36);
  assert.ok(!classById.get('demon-hunter').legion.artifacts.some(([spec]) => spec === 'Devourer'));
  assert.equal(classById.get('evoker').legion, undefined);
  for (const entry of classes) {
    assert.ok(entry.places.length >= 2);
    for (const [, path] of [...entry.places, ...[entry.legion?.map].filter(Boolean)]) {
      assert.ok(atlasPaths.has(path), path);
    }
    assert.ok(entry.creators.length);
    const html = renderClassesPage(entry.path, origin);
    for (const [, handle] of entry.creators) {
      assert.match(handle, /^\w+$/);
      assert.ok(html.includes('href="https://www.twitch.tv/' + handle + '" target="_blank" rel="noopener noreferrer"'), handle);
    }
  }
});
