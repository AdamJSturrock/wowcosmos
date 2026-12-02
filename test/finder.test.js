import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFinderIndex, findAtlasEntries } from '../src/finder-index.js';
import { distantWorldCatalog } from '../src/distant-world-catalog.js';
import { skyRecords } from '../src/worlds-sky-catalog.js';
import { sightings } from '../src/celestial-sightings-data.js';

const index = createFinderIndex();
const find = (query, category = 'all', era = 'midnight') => findAtlasEntries(index, query, category, era);

test('Finder includes all distant worlds and sky records from the merged catalogs', () => {
  const distant = find('Distant worlds', 'worlds');
  assert.deepEqual(new Set(distant.map(entry => entry.distantWorld)), new Set(distantWorldCatalog.map(world => world.id)));
  for (const record of skyRecords) {
    assert.ok(find(record.name, 'sky').some(entry => entry.record === record));
  }
  assert.equal(find('Turalyons Hammer')[0].record.name, 'Turalyon’s Hammer');
  assert.equal(find('k aresh').find(entry => entry.name === 'K’aresh')?.path, '#retail/karesh');
});

test('Finder retains the active era and links to other eras or detail panels when needed', () => {
  assert.equal(find('Northrend', 'places', 'wrath')[0].path, '#retail/era/wrath/northrend');
  assert.equal(find('Northrend', 'places', 'forever')[0].path, '#retail/northrend');
  assert.match(find('Classic Stormwind')[0].path, /^#classic\//);
  assert.equal(find('blue child', 'sky', 'forever')[0].path, '#worlds/moon/blue-child');
  assert.equal(find('Grommash Hold')[0].action, 'landmark');
  assert.ok(find('Menethil Theramore', 'travel').some(entry => entry.action === 'route'));
  assert.ok(find('Dark Portal', 'travel', 'burning-crusade').some(entry => entry.path === '#retail/era/burning-crusade/outland'));
});

test('Finder cannot surface the hidden sighting or ship entries', () => {
  const hiddenSightingNames = sightings
    .filter(({ id }) => id !== 'fel-hammer')
    .map(({ name }) => name);
  for (const query of [...hiddenSightingNames, 'Uluu', 'Everdrifter', 'Draenei ship', 'Vindicaar']) {
    assert.deepEqual(find(query), [], query);
  }
  assert.ok(find('The Fel Hammer').some(entry => entry.path.endsWith('/the-fel-hammer')));
  assert.ok(find('Exodar').some(entry => entry.path.endsWith('/the-exodar')));
  assert.ok(find('ship', 'travel').some(entry => entry.action === 'route'));
});
