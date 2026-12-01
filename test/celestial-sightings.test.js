import assert from 'node:assert/strict';
import test from 'node:test';
import { clueForSighting, createSightingsProgress, huntAvailable, sightingRegionAnchor, sightingsKey } from '../src/celestial-sightings.js';
import {
  sightings,
  sightingAnchorClues,
  sightingAnchorDifficulty,
  sightingAnchors,
  sightingAnchorTiers,
  sightingDifficulties,
} from '../src/celestial-sightings-data.js';
import { azerothSunEntry, cometSkyEntries, titanDistantEntries, titanEntries } from '../src/celestial-catalog.js';
import { distantWorldCatalog } from '../src/distant-world-catalog.js';
import { distantWorldPlacements } from '../src/distant-world-placements.js';
import { editions } from '../src/editions.js';
import { expansionById, worldsForExpansion } from '../src/expansion-timeline.js';
import { NON_DEFAULT_LOCALES, loadAllLocales, tr } from '../src/i18n.js';
import { legionInvasionCharts } from '../src/legion-invasions.js';

await loadAllLocales(['lore']);

function browserStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
}

function buildValidPlacements({ easy = [], medium = [], hard = [] } = {}) {
  const ships = sightings.filter(sighting => !sighting.anchor);
  const pools = {
    easy: [...easy, ...Object.keys(sightingAnchorTiers.easy).filter(id => !easy.includes(id))],
    medium: [...medium, ...Object.keys(sightingAnchorTiers.medium).filter(id => !medium.includes(id))],
    hard: [...hard, ...Object.keys(sightingAnchorTiers.hard).filter(id => !hard.includes(id))],
  };
  const cursors = { easy: 0, medium: 0, hard: 0 };
  return Object.fromEntries(ships.map(({ id, difficulty }) => [id, pools[difficulty][cursors[difficulty]++]]));
}

const astralBodyNames = new Map([
  ...editions.retail.regionById.entries().map(([id, region]) => [id, region.name]),
  ['skywall', 'Skywall'],
  ['sun', azerothSunEntry.name],
  ['white-lady', 'White Lady'],
  ['blue-child', 'Blue Child'],
  ...titanEntries.map(entry => [entry.id, entry.name]),
  ...titanDistantEntries.map(entry => [entry.id, entry.name]),
  ...cometSkyEntries.map(entry => [entry.id, entry.name]),
  ['draenor-comet', 'Draenor’s unnamed comet'],
  ...distantWorldCatalog.map(entry => [entry.id, entry.name]),
  ...legionInvasionCharts.map(entry => [entry.id, entry.name]),
]);

const visibleRetailBodies = new Set([
  ...worldsForExpansion(editions.retail, expansionById.get('midnight')),
  ...legionInvasionCharts.map(entry => entry.id),
  ...distantWorldPlacements.map(entry => entry.id),
  ...titanEntries.map(entry => entry.id),
  ...titanDistantEntries.map(entry => entry.id),
  ...cometSkyEntries.map(entry => entry.id),
  'draenor-comet',
  'sun',
  'white-lady',
  'blue-child',
]);

test('eight ships get tiered unique eligible anchors (3 easy, 2 medium, 3 hard) and Uluu/Vindicaar stay fixed special', () => {
  const counts = { easy: 0, medium: 0, hard: 0, special: 0 };
  for (const sighting of sightings) {
    assert.ok(sightingDifficulties[sighting.difficulty], sighting.id);
    counts[sighting.difficulty]++;
  }
  assert.deepEqual(counts, { easy: 3, medium: 2, hard: 3, special: 2 });

  const uluu = sightings.find(entry => entry.id === 'uluu');
  const vindicaar = sightings.find(entry => entry.id === 'vindicaar');
  assert.equal(uluu.difficulty, 'special');
  assert.equal(uluu.anchor, 'uluu');
  assert.equal(vindicaar.difficulty, 'special');
  assert.equal(vindicaar.anchor, 'argus');

  const storage = browserStorage();
  const first = createSightingsProgress({ storage, random: () => .99 });
  const second = createSightingsProgress({ storage, random: () => 0 });
  const otherDevice = createSightingsProgress({ random: () => 0 });
  assert.deepEqual(first.placements, second.placements);
  assert.notDeepEqual(first.placements, otherDevice.placements);
  assert.equal(Object.keys(first.placements).length, 8);
  assert.equal(new Set(Object.values(first.placements)).size, 8);

  const ships = sightings.filter(sighting => !sighting.anchor);
  for (const ship of ships) {
    const anchor = first.placements[ship.id];
    assert.equal(sightingAnchorDifficulty[anchor], ship.difficulty, `${ship.id} -> ${anchor}`);
  }

  for (const anchor of sightingAnchors) {
    assert.ok(visibleRetailBodies.has(anchor), `anchor visible in Great Dark Beyond: ${anchor}`);
    assert.ok(!['azeroth', 'argus'].includes(anchor), anchor);
  }
  assert.equal(sightingRegionAnchor('emerald-dream-echo'), 'emerald-dream');
  assert.equal(sightingRegionAnchor('vortex-pinnacle'), 'skywall');
  assert.equal(sightingRegionAnchor('throne-of-the-four-winds'), 'skywall');
  assert.equal(sightingRegionAnchor('elarian-sanctuary'), 'elunaria');
  assert.equal(sightingRegionAnchor('outland'), 'outland');
  assert.equal(first.placements.uluu, undefined);
  assert.equal(first.placements.vindicaar, undefined);
});

test('the next ship’s lore question follows its saved hiding place across all tiers', () => {
  const ships = sightings.filter(sighting => !sighting.anchor);
  const firstByTier = {
    easy: ships.find(ship => ship.difficulty === 'easy'),
    medium: ships.find(ship => ship.difficulty === 'medium'),
    hard: ships.find(ship => ship.difficulty === 'hard'),
  };
  const questions = new Set();
  for (const anchor of sightingAnchors) {
    const tier = sightingAnchorDifficulty[anchor];
    const storage = browserStorage();
    const placements = buildValidPlacements({ [tier]: [anchor] });
    const targetShip = firstByTier[tier];
    const prior = ['uluu', ...ships.slice(0, ships.indexOf(targetShip)).map(ship => ship.id)];
    storage.setItem(sightingsKey, JSON.stringify({ placements, found: prior }));
    const progress = createSightingsProgress({ storage });
    assert.equal(progress.clue, sightingAnchorClues[anchor], anchor);
    assert.match(progress.clue, /\?$/, anchor);
    questions.add(progress.clue);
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

test('bad or wrong-tier assignments regenerate and storage denial leaves a playable session', () => {
  const storage = browserStorage();
  const wrongTier = buildValidPlacements();
  // Swap an easy ship onto a hard anchor — must be rejected and regenerated.
  wrongTier['exiles-hope'] = 'nathreza';
  storage.setItem(sightingsKey, JSON.stringify({
    found: ['uluu', 'uluu', 'invalid'], placements: wrongTier,
  }));
  const repaired = createSightingsProgress({ storage });
  assert.deepEqual(repaired.found, ['uluu']);
  assert.equal(Object.keys(repaired.placements).length, 8);
  assert.equal(sightingAnchorDifficulty[repaired.placements['exiles-hope']], 'easy');
  const deny = () => { throw new Error('storage denied'); };
  const inMemory = createSightingsProgress({ storage: { getItem: deny, setItem: deny, removeItem: deny } });
  assert.deepEqual(inMemory.collect('battlecruiser'), { first: true, complete: false });
  assert.equal(inMemory.collect('battlecruiser'), null);
});

test('restarting keeps hiding places, clears other tabs and can be undone before a discovery', () => {
  const storage = browserStorage();
  const first = createSightingsProgress({ storage });
  const second = createSightingsProgress({ storage });
  const places = first.placements;
  first.collect('uluu');
  second.collect('vindicaar');
  assert.equal(first.restart(), true);
  assert.deepEqual(first.found, []);
  assert.equal(first.canUndoRestart, true);
  second.refresh();
  assert.deepEqual(second.found, []);
  assert.deepEqual(second.placements, places);
  const reload = createSightingsProgress({ storage });
  assert.equal(reload.undoRestart(), true);
  first.refresh();
  assert.deepEqual(first.found, ['uluu', 'vindicaar']);
  assert.equal(first.restart(), true);
  assert.deepEqual(second.collect('uluu'), { first: true, complete: false });
  first.refresh();
  assert.deepEqual(first.found, ['uluu']);
  assert.equal(first.undoRestart(), false);
  assert.deepEqual(first.placements, places);
});

test('the hunt starts in The Burning Crusade and every hiding place has an indirect translated clue', () => {
  for (const era of expansionById.values()) {
    const edition = era.edition || 'retail';
    assert.equal(huntAvailable(edition, era), edition === 'retail', era.id);
  }
  const { placements } = createSightingsProgress();
  const clues = sightings.map(({ id }) => clueForSighting(id, placements));
  assert.ok(clues.every(clue => clue?.length > 30));
  assert.equal(new Set(clues).size, sightings.length);
  for (const anchor of sightingAnchors) {
    const name = astralBodyNames.get(anchor);
    assert.ok(name, `known display name for ${anchor}`);
    const clue = clueForSighting('exiles-hope', { 'exiles-hope': anchor });
    assert.ok(clue?.length > 30 && !clue.toLowerCase().includes(name.toLowerCase()), `${anchor} (${name}): ${clue}`);
    for (const locale of NON_DEFAULT_LOCALES) {
      assert.notEqual(tr(clue, locale), clue, `${locale} translates clue for ${anchor}`);
    }
  }
});

test('v3 tiered hunt wipes legacy v1 and v2 progress cleanly instead of migrating it', () => {
  const storage = browserStorage();
  const oldPlacements = buildValidPlacements();
  storage.setItem('wowcosmos-sightings-v1', JSON.stringify({ placements: oldPlacements, found: ['uluu'] }));
  storage.setItem('wowcosmos-sightings-v2', JSON.stringify({ placements: oldPlacements, found: ['uluu', 'vindicaar'] }));
  const hunt = createSightingsProgress({ storage });
  assert.equal(sightingsKey, 'wowcosmos-sightings-v3');
  assert.deepEqual(hunt.found, []);
  assert.equal(storage.getItem('wowcosmos-sightings-v1'), null);
  assert.equal(storage.getItem('wowcosmos-sightings-v2'), null);
  assert.equal(Object.keys(hunt.placements).length, 8);
});
