import assert from 'node:assert/strict';
import test from 'node:test';
import { createSightingsProgress, sightingRegionAnchor, sightingsKey } from '../src/celestial-sightings.js';
import { sightings, sightingAnchorClues, sightingAnchors } from '../src/celestial-sightings-data.js';
import { editions } from '../src/editions.js';
import { expansionById, worldsForExpansion } from '../src/expansion-timeline.js';

function browserStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test('eight ships get unique eligible anchors and keep them across visits', () => {
  const storage = browserStorage();
  const first = createSightingsProgress({ storage, random: () => .99 });
  const second = createSightingsProgress({ storage, random: () => 0 });
  const otherDevice = createSightingsProgress({ random: () => 0 });
  assert.deepEqual(first.placements, second.placements);
  assert.notDeepEqual(first.placements, otherDevice.placements);
  assert.equal(Object.keys(first.placements).length, 8);
  assert.equal(new Set(Object.values(first.placements)).size, 8);
  const visible = new Set(worldsForExpansion(editions.retail, expansionById.get('midnight')));
  for (const anchor of sightingAnchors) {
    assert.ok(visible.has(anchor), anchor);
    assert.ok(!['azeroth', 'draenor', 'argus'].includes(anchor), anchor);
  }
  assert.equal(sightingRegionAnchor('emerald-dream-echo'), 'emerald-dream');
  assert.equal(sightingRegionAnchor('outland'), 'outland');
  assert.equal(first.placements.uluu, undefined);
  assert.equal(first.placements.vindicaar, undefined);
});

test('the next ship’s lore question follows its saved hiding place', () => {
  const ships = sightings.filter(sighting => !sighting.anchor);
  const questions = new Set();
  for (const anchor of sightingAnchors) {
    const storage = browserStorage();
    const anchors = [anchor, ...sightingAnchors.filter(id => id !== anchor)];
    const placements = Object.fromEntries(ships.map(({ id }, index) => [id, anchors[index]]));
    storage.setItem(sightingsKey, JSON.stringify({ placements, found: ['uluu'] }));
    const progress = createSightingsProgress({ storage });
    assert.equal(progress.clue, sightingAnchorClues[anchor]);
    assert.match(progress.clue, /\?$/);
    questions.add(progress.clue);
    progress.collect(ships[0].id);
    assert.equal(createSightingsProgress({ storage }).clue, sightingAnchorClues[anchors[1]]);
  }
  assert.equal(questions.size, sightingAnchors.length);
});

test('first and final discoveries fire once and other tabs see the saved collection', () => {
  const storage = browserStorage();
  const first = createSightingsProgress({ storage });
  const second = createSightingsProgress({ storage });
  assert.equal(first.collect('unknown'), null);
  assert.deepEqual(first.collect('uluu'), { first: true, complete: false });
  assert.equal(second.collect('uluu'), null);
  assert.deepEqual(second.collect('vindicaar'), { first: false, complete: false });
  first.refresh();
  assert.deepEqual(first.found, ['uluu', 'vindicaar']);
  const ships = sightings.filter(sighting => !sighting.anchor);
  for (const [index, { id }] of ships.entries()) {
    assert.deepEqual(first.collect(id), { first: false, complete: index === ships.length - 1 });
    assert.equal(first.collect(id), null);
  }
  const reload = createSightingsProgress({ storage });
  assert.equal(reload.found.length, sightings.length);
  assert.equal(reload.collect('vindicaar'), null);
  assert.equal(reload.clue, null);
});

test('bad assignments regenerate and storage denial leaves a playable session', () => {
  const storage = browserStorage();
  storage.setItem(sightingsKey, JSON.stringify({
    found: ['uluu', 'uluu', 'invalid'], placements: { 'astral-compass': 'azeroth' },
  }));
  const repaired = createSightingsProgress({ storage });
  assert.deepEqual(repaired.found, ['uluu']);
  assert.equal(Object.keys(repaired.placements).length, 8);
  const deny = () => { throw new Error('storage denied'); };
  const inMemory = createSightingsProgress({ storage: { getItem: deny, setItem: deny } });
  assert.deepEqual(inMemory.collect('battlecruiser'), { first: true, complete: false });
  assert.equal(inMemory.collect('battlecruiser'), null);
});
