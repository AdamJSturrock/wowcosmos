import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { clueForSighting, createSightingsProgress, huntAvailable, sightingRegionAnchor, sightingsKey } from '../src/celestial-sightings.js';
import {
  fallenVessels,
  fixedSightingsForAnchor,
  sightings,
  sightingAnchorClues,
  sightingAnchorDifficulty,
  sightingAnchors,
  sightingAnchorTiers,
  sightingDifficulties,
} from '../src/celestial-sightings-data.js';
import { createSightingMarkers } from '../src/celestial-sightings-markers.js';
import { createCollectionBook, isFallenVesselsUnlocked } from '../src/collection-book.js';
import { mapFragments } from '../src/worlds-fragments.js';
import { socialDestination } from '../src/social-catalog.js';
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

test('eight ships get tiered unique eligible anchors (3 easy, 2 medium, 3 hard) and nine fixed special sightings stay anchored', () => {
  const counts = { easy: 0, medium: 0, hard: 0, special: 0 };
  for (const sighting of sightings) {
    assert.ok(sightingDifficulties[sighting.difficulty], sighting.id);
    counts[sighting.difficulty]++;
  }
  assert.deepEqual(counts, { easy: 3, medium: 2, hard: 3, special: 9 });

  const uluu = sightings.find(entry => entry.id === 'uluu');
  const vindicaar = sightings.find(entry => entry.id === 'vindicaar');
  const micronax = sightings.find(entry => entry.id === 'micronax');
  assert.equal(uluu.difficulty, 'special');
  assert.equal(uluu.anchor, 'uluu');
  assert.equal(vindicaar.difficulty, 'special');
  assert.equal(vindicaar.anchor, 'argus');
  assert.equal(micronax.difficulty, 'special');
  assert.equal(micronax.anchor, 'argus');
  assert.equal(micronax.model3d?.slug, 'pet-666');
  assert.equal(micronax.model3d?.url, 'https://models.wowcosmos.com/catalog/cdi/78587.glb');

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
    assert.ok(!['azeroth', 'argus', 'netherlight-temple'].includes(anchor), anchor);
  }
  assert.equal(sightingAnchorTiers.medium['netherlight-temple'], undefined);
  assert.equal(sightingRegionAnchor('emerald-dream-echo'), 'emerald-dream');
  assert.equal(sightingRegionAnchor('vortex-pinnacle'), 'skywall');
  assert.equal(sightingRegionAnchor('throne-of-the-four-winds'), 'skywall');
  assert.equal(sightingRegionAnchor('elarian-sanctuary'), 'elunaria');
  assert.equal(sightingRegionAnchor('outland'), 'outland');
  assert.equal(first.placements.uluu, undefined);
  assert.equal(first.placements.vindicaar, undefined);
  assert.equal(first.placements['tempest-eye'], undefined);
  assert.equal(first.placements.aurobos, undefined);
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
  const remaining = sightings.filter(({ id }) => id !== 'uluu' && id !== 'vindicaar');
  for (const [index, { id }] of remaining.entries()) {
    assert.deepEqual(first.collect(id), { first: false, complete: index === remaining.length - 1 });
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

test('older tabs preserve new IDs and hiding locations without counting them as known discoveries', () => {
  const storage = browserStorage();
  const progress = createSightingsProgress({ storage });
  const placements = { ...progress.placements, 'new-ship': 'new-location' };
  storage.setItem(sightingsKey, JSON.stringify({ placements, found: ['new-ship'] }));
  assert.deepEqual(progress.collect('uluu'), { first: true, complete: false });
  assert.deepEqual(progress.found, ['uluu']);
  const persisted = JSON.parse(storage.getItem(sightingsKey));
  assert.equal(persisted.placements['new-ship'], 'new-location');
  assert.deepEqual(persisted.found, ['new-ship', 'uluu']);
  for (const { id } of sightings.filter(sighting => sighting.id !== 'uluu').slice(0, -1)) {
    progress.collect(id);
  }
  assert.equal(progress.collect(sightings.at(-1).id)?.complete, true);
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

test('a failed Ship Hunt restart leaves both tabs’ progress in place', () => {
  const storage = browserStorage();
  const progress = createSightingsProgress({ storage });
  progress.collect('uluu');
  const set = storage.setItem;
  let writable = false;
  storage.setItem = (...args) => {
    if (!writable) throw new Error('temporarily blocked');
    set(...args);
  };
  progress.collect('vindicaar');
  assert.equal(progress.hasUnsavedProgress, true);
  assert.equal(progress.restart(), false);
  assert.equal(progress.resetSaveFailed, true);
  assert.deepEqual(progress.found, ['uluu', 'vindicaar']);
  assert.equal(progress.hasUnsavedProgress, true);
  assert.deepEqual(createSightingsProgress({ storage }).found, ['uluu']);

  const otherTab = createSightingsProgress({ storage: { ...storage, setItem: set } });
  otherTab.collect('exiles-hope');
  writable = true;
  progress.refresh();
  assert.equal(progress.hasUnsavedProgress, false);
  assert.deepEqual(new Set(progress.found), new Set(['uluu', 'vindicaar', 'exiles-hope']));
  assert.equal(progress.restart(), true);
  const reopened = createSightingsProgress({ storage });
  assert.deepEqual(reopened.found, []);
  assert.equal(reopened.canUndoRestart, true);
  assert.equal(reopened.undoRestart(), true);
  assert.deepEqual(new Set(reopened.found), new Set(['uluu', 'vindicaar', 'exiles-hope']));
});

test('an older Ship Hunt can restart and undo without losing sightings it does not recognize', () => {
  const storage = browserStorage();
  const progress = createSightingsProgress({ storage });
  const saved = JSON.parse(storage.getItem(sightingsKey));
  saved.found = ['future-ship'];
  storage.setItem(sightingsKey, JSON.stringify(saved));
  assert.equal(progress.restart(), false);
  progress.collect('uluu');
  assert.equal(progress.restart(), true);
  assert.deepEqual(JSON.parse(storage.getItem(sightingsKey)).found, ['future-ship']);
  assert.equal(progress.canUndoRestart, true);
  assert.equal(progress.undoRestart(), true);
  assert.deepEqual(progress.found, ['uluu']);
  assert.deepEqual(JSON.parse(storage.getItem(sightingsKey)).found, ['future-ship', 'uluu']);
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

test('Outland rock slab fragments exclude Tempest Keep while keeping Netherstorm floating islands intact', () => {
  const outland = mapFragments.outland;
  assert.ok(outland.paths.length >= 9 && outland.paths.length <= 50);

  const boxes = outland.paths.map(path => {
    const nums = [...path.matchAll(/-?\d+(?:\.\d+)?/g)].map(m => Number(m[0]));
    const xs = nums.filter((_, i) => i % 2 === 0);
    const ys = nums.filter((_, i) => i % 2 === 1);
    return {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
    };
  });

  // Main continent covers Blade's Edge through Shadowmoon Valley
  assert.ok(boxes[0].minX < 200 && boxes[0].maxX > 790 && boxes[0].minY < 100 && boxes[0].maxY > 600);

  // Netherstorm renders as distinct floating islands (not one merged blob)
  const netherstormIslands = boxes.slice(1).filter(b => b.minX >= 490 && b.maxX <= 690 && b.minY >= 25 && b.maxY <= 235);
  assert.ok(netherstormIslands.length >= 7, `expected at least 7 distinct Netherstorm islands, got ${netherstormIslands.length}`);

  // Netherwing Ledge remains a distinct floating island south-east of Shadowmoon Valley
  assert.ok(boxes.slice(1).some(b => b.minX >= 700 && b.maxX <= 780 && b.minY >= 615 && b.maxY <= 670));

  for (const [index, path] of outland.paths.entries()) {
    const nums = [...path.matchAll(/-?\d+(?:\.\d+)?/g)].map(m => Number(m[0]));
    const { minX, maxX, minY, maxY } = boxes[index];
    const inTempestKeepBox = (minX >= 688 && maxX <= 725 && minY >= 145 && maxY <= 195) ||
      (minX >= 654 && maxX <= 705 && minY >= 40 && maxY <= 86);
    assert.equal(inTempestKeepBox, false, `Outland path ${index} overlaps removed Tempest Keep region`);
    for (let i = 0; i < nums.length; i += 2) {
      const [x, y] = [nums[i], nums[i + 1]];
      assert.equal(x > 689 && y < 240, false, `Outland path ${index} vertex (${x}, ${y}) intrudes into Tempest Keep open space`);
    }
  }
});

test('Tempest Keep four vessels, Aurobos, and The Fel Hammer are fixed special sightings with valid formations, lore, and backward-compatible saves', () => {
  const expected = [
    ['tempest-eye', 'outland', 'burning-crusade', 'sighting-tempest-eye.webp'],
    ['arcatraz', 'outland', 'burning-crusade', 'sighting-arcatraz.webp'],
    ['mechanar', 'outland', 'burning-crusade', 'sighting-mechanar.webp'],
    ['botanica', 'outland', 'burning-crusade', 'sighting-botanica.webp'],
    ['aurobos', 'netherlight-temple', 'legion', 'sighting-aurobos.webp'],
    ['fel-hammer', 'mardum', 'legion', 'sighting-fel-hammer.webp'],
    ['micronax', 'argus', 'legion', 'sighting-fel-hammer.webp'],
  ];

  for (const [id, anchor, era, sprite] of expected) {
    const entry = sightings.find(item => item.id === id);
    assert.ok(entry, `missing sighting ${id}`);
    assert.equal(entry.difficulty, 'special', id);
    assert.equal(entry.anchor, anchor, id);
    assert.equal(entry.era, era, id);
    assert.equal(entry.persistent, true, id);
    assert.ok(entry.art.endsWith(sprite), `${id} art ends with ${sprite}`);
    assert.ok(entry.formation?.uv?.length === 2, id);
    assert.ok(entry.landmark?.purpose && entry.landmark?.bosses?.length >= 3, id);
    assert.ok(entry.landmark?.wikiUrl?.startsWith('https://'), id);
    assert.ok(entry.landmark?.wowheadUrl?.startsWith('https://'), id);
    assert.equal(socialDestination(entry.landmark.zoneRoute).hash, entry.landmark.zoneRoute, id);
    for (const locale of NON_DEFAULT_LOCALES) {
      assert.notEqual(tr(entry.clue, locale), entry.clue, `${locale} translates clue for ${id}`);
      assert.notEqual(tr(entry.description, locale), entry.description, `${locale} translates description for ${id}`);
    }
  }

  // Verify all 4 Tempest Keep vessels have distinct non-overlapping orbital positions east of Netherstorm
  const tkShips = fixedSightingsForAnchor('outland');
  assert.deepEqual(tkShips.map(s => s.id), ['tempest-eye', 'arcatraz', 'mechanar', 'botanica']);
  for (const ship of tkShips) {
    assert.ok(ship.formation.zones?.includes('netherstorm'), `${ship.id} should stay visible in Netherstorm zone`);
  }
  for (let i = 0; i < tkShips.length; i++) {
    for (let j = i + 1; j < tkShips.length; j++) {
      const [u1, v1] = tkShips[i].formation.uv;
      const [u2, v2] = tkShips[j].formation.uv;
      const dist = Math.hypot((u1 - u2) * 1024, (v1 - v2) * 683);
      assert.ok(dist >= 35, `${tkShips[i].id} and ${tkShips[j].id} too close (${dist.toFixed(1)}px)`);
    }
  }

  const aurobosList = fixedSightingsForAnchor('netherlight-temple');
  assert.deepEqual(aurobosList.map(s => s.id), ['aurobos']);

  const felHammerList = fixedSightingsForAnchor('mardum');
  assert.deepEqual(felHammerList.map(s => s.id), ['fel-hammer']);
  assert.equal(Object.hasOwn(sightingAnchorTiers.medium, 'mardum'), false);

  const argusFixedList = fixedSightingsForAnchor('argus');
  assert.deepEqual(argusFixedList.map(s => s.id), ['micronax']);

  // Existing v3 save with a legacy medium ship placed on netherlight-temple preserves `found` and re-rolls placements cleanly
  const storage = browserStorage();
  const legacyPlacements = buildValidPlacements();
  legacyPlacements['legions-bane'] = 'netherlight-temple';
  storage.setItem(sightingsKey, JSON.stringify({
    placements: legacyPlacements,
    found: ['uluu', 'vindicaar', 'exiles-hope'],
    revision: 2,
    previous: [],
  }));
  const migrated = createSightingsProgress({ storage });
  assert.deepEqual(migrated.found, ['uluu', 'vindicaar', 'exiles-hope']);
  assert.notEqual(migrated.placements['legions-bane'], 'netherlight-temple');
  assert.equal(sightingAnchorDifficulty[migrated.placements['legions-bane']], 'medium');
});

test('Fallen Vessels of the Light codex defines Genedar, Xenedar, and Exodar and unlocks only when all sightings are found', () => {
  assert.deepEqual(fallenVessels.map(v => v.id), ['genedar', 'xenedar', 'exodar']);
  for (const vessel of fallenVessels) {
    assert.ok(vessel.name && vessel.role && vessel.location && vessel.summary && vessel.jumpLabel, vessel.id);
    const dest = socialDestination(vessel.route);
    assert.equal(dest.hash, vessel.route, `route resolves for ${vessel.id}`);
  }
  assert.equal(isFallenVesselsUnlocked([], sightings), false);
  assert.equal(isFallenVesselsUnlocked(sightings.slice(0, 10).map(s => s.id), sightings), false);
  assert.equal(isFallenVesselsUnlocked(sightings.slice(0, sightings.length - 1).map(s => s.id), sightings), false);
  assert.equal(isFallenVesselsUnlocked(sightings.map(s => s.id), sightings), true);
});

test('createSightingMarkers renders multiple Outland vessels simultaneously and handles persistent vs transient clicks', () => {
  const prevDocument = globalThis.document;
  const createMockElement = tag => {
    const attrs = new Map();
    const props = new Map();
    const listeners = new Map();
    const children = [];
    return {
      tagName: tag.toUpperCase(),
      className: '',
      hidden: false,
      title: '',
      alt: '',
      src: '',
      textContent: '',
      dataset: {},
      children,
      style: {
        setProperty: (k, v) => props.set(k, v),
        getPropertyValue: k => props.get(k) || '',
      },
      setAttribute: (k, v) => attrs.set(k, String(v)),
      getAttribute: k => attrs.get(k) ?? null,
      toggleAttribute: (k, force) => {
        const next = force === undefined ? !attrs.has(k) : Boolean(force);
        if (next) attrs.set(k, '');
        else attrs.delete(k);
        return next;
      },
      hasAttribute: k => attrs.has(k),
      append: (...nodes) => children.push(...nodes),
      remove: () => {},
      addEventListener: (type, fn) => {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      dispatch(type) {
        const event = { stopPropagation() {} };
        for (const fn of listeners.get(type) || []) fn(event);
      },
      focus() {},
    };
  };

  globalThis.document = { createElement: createMockElement, activeElement: null };
  try {
    const root = createMockElement('div');
    const collected = new Set();
    const inspected = [];
    const markersApi = createSightingMarkers(root, {
      onCollect: id => {
        if (collected.has(id)) return false;
        collected.add(id);
        return true;
      },
      onInspect: sighting => inspected.push(sighting.id),
    });

    const tkShips = fixedSightingsForAnchor('outland');
    const randomEasy = sightings.find(s => s.id === 'exiles-hope');
    markersApi.update({
      visible: true,
      width: 1280,
      height: 800,
      markers: [
        ...tkShips.map((sighting, i) => ({
          sighting,
          anchor: 'outland',
          position: [720 + i * 30, 140 + i * 25],
          size: 64,
          collected: false,
          persistent: true,
          clampToViewport: false,
          delay: sighting.formation.delay,
        })),
        {
          sighting: randomEasy,
          anchor: 'outland',
          position: [260, 180],
          size: 72,
          collected: false,
          persistent: false,
          clampToViewport: true,
        },
      ],
    });

    const rendered = markersApi.layer.children.filter(node => node.className === 'celestial-sighting-marker');
    assert.equal(rendered.length, 5);
    assert.ok(rendered.every(btn => btn.hidden === false));

    // Clicking an uncollected persistent Tempest Keep vessel collects it AND keeps it visible
    const eyeBtn = rendered.find(btn => btn.dataset.sighting === 'tempest-eye');
    assert.equal(eyeBtn.hasAttribute('data-uncollected'), true);
    eyeBtn.dispatch('click');
    assert.equal(collected.has('tempest-eye'), true);
    assert.equal(eyeBtn.hidden, false);
    assert.equal(eyeBtn.hasAttribute('data-collected'), true);
    assert.equal(eyeBtn.hasAttribute('data-uncollected'), false);

    // Clicking it again opens its Vessel & Instance info card via onInspect
    eyeBtn.dispatch('click');
    assert.deepEqual(inspected, ['tempest-eye']);

    // Clicking the non-persistent random Easy ship collects and hides it
    const easyBtn = rendered.find(btn => btn.dataset.sighting === 'exiles-hope');
    easyBtn.dispatch('click');
    assert.equal(collected.has('exiles-hope'), true);
    assert.equal(easyBtn.hidden, true);
  } finally {
    globalThis.document = prevDocument;
  }
});

test('restarting the Ship Hunt clears an already selected undiscovered clue', t => {
  const previousDocument = globalThis.document;
  t.after(() => { globalThis.document = previousDocument; });
  class Element extends EventTarget {
    children = [];
    attrs = new Map();
    selectors = new Map();
    style = { setProperty() {} };
    dataset = {};
    querySelector(selector) {
      if (!this.selectors.has(selector)) this.selectors.set(selector, new Element());
      return this.selectors.get(selector);
    }
    setAttribute(key, value) { this.attrs.set(key, value); }
    hasAttribute(key) { return this.attrs.has(key); }
    toggleAttribute(key, force) { if (force) this.attrs.set(key, ''); else this.attrs.delete(key); }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = nodes; }
    hasChildNodes() { return this.children.length > 0 || Boolean(this.innerHTML); }
    cloneNode() { return new Element(); }
    scrollIntoView() {}
    focus() {}
    click() { this.dispatchEvent(new Event('click')); }
  }
  const body = new Element();
  globalThis.document = { body, createElement: () => new Element(), querySelectorAll: () => [] };
  const entries = sightings.slice(0, 2);
  let found = [entries[0].id];
  const book = createCollectionBook({
    entries, getProgress: () => found, getClue: () => 'Old clue', canUndoRestart: () => false,
    restart() { found = []; book.refresh(); return true; },
  });
  const dialog = body.children[0];
  const tile = dialog.querySelector('.collection-slots').children[1].children[0];
  const title = dialog.querySelector('#collection-detail-title');
  tile.click();
  assert.equal(title.textContent, 'Undiscovered sighting');
  dialog.querySelector('.collection-confirm-restart').click();
  assert.equal(title.textContent, 'Clues');
  assert.equal(tile.attrs.get('aria-pressed'), 'false');
});

test('Draenei Ship Hunt modal brands hero and toast with ship-hunt-logo.webp and modern dialog practices', async () => {
  const bookJs = await readFile(new URL('../src/collection-book.js', import.meta.url), 'utf8');
  const bookCss = await readFile(new URL('../src/collection-book.css', import.meta.url), 'utf8');

  assert.match(bookJs, /new URL\('\.\/ship-hunt-logo\.webp', import\.meta\.url\)\.href/);
  assert.match(bookJs, /class="collection-hero-logo"[\s\S]*width="920"[\s\S]*height="725"/);
  assert.match(bookJs, /fetchpriority="low"/);
  assert.match(bookJs, /decoding="async"/);
  assert.match(bookJs, /Draenei Ship Hunt/);
  assert.match(bookJs, /Close Draenei Ship Hunt/);
  assert.match(bookJs, /collection-toast-brand/);
  assert.match(bookJs, /dialog\.setAttribute\('closedby', 'any'\)/);
  assert.match(bookJs, /'closedBy' in HTMLDialogElement\.prototype/);
  assert.match(bookJs, /<h1 id="collection-title">/);
  assert.doesNotMatch(bookJs, /—/, 'collection-book.js avoids em-dashes');

  assert.match(bookCss, /\.collection-hero-brand\b/);
  assert.match(bookCss, /\.collection-hero-logo\b/);
  assert.match(bookCss, /\.collection-hero-kicker\b/);
  assert.match(bookCss, /\.collection-toast-brand\b/);
  assert.match(bookCss, /\.collection-book:modal\s*\{[\s\S]*overscroll-behavior:\s*contain;/);
  assert.match(bookCss, /\.collection-book::backdrop\s*\{[\s\S]*overflow:\s*hidden;[\s\S]*overscroll-behavior:\s*contain;/);
});
