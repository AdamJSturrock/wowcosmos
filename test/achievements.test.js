import assert from 'node:assert/strict';
import test from 'node:test';
import {
  achievementById,
  achievementCategories,
  achievements,
  regionAchievementById,
  totalAchievementPoints,
} from '../src/achievements-data.js';
import { achievementsTranslations } from '../src/achievements-i18n.js';
import { achievementsKey, createAchievementsProgress } from '../src/achievements.js';
import { audioTours } from '../src/audio-tours-data.js';
import { sightings } from '../src/celestial-sightings-data.js';
import { dungeonInstances, instanceCatalog, raidInstances } from '../src/instances-data.js';
import { NON_DEFAULT_LOCALES } from '../src/i18n.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key),
    _map: map,
  };
}

test('achievement catalog has unique IDs, valid meta references, and full 4-language translations', () => {
  assert.equal(achievementById.size, achievements.length);
  assert.ok(totalAchievementPoints >= 500);

  for (const def of achievements) {
    assert.ok(achievementCategories.some(c => c.id === def.category), `unknown category for ${def.id}`);
    if (def.type === 'meta-all' || def.type === 'meta-some') {
      for (const c of def.criteria) {
        assert.ok(achievementById.has(c.id), `meta ${def.id} references unknown achievement ${c.id}`);
      }
    }
    for (const locale of NON_DEFAULT_LOCALES) {
      const dict = achievementsTranslations[locale];
      assert.equal(typeof dict[def.title], 'string', `missing ${locale} title for ${def.id}`);
      assert.equal(typeof dict[def.description], 'string', `missing ${locale} description for ${def.id}`);
      if (def.rewardTitle) {
        assert.equal(typeof dict[def.rewardTitle], 'string', `missing ${locale} rewardTitle for ${def.id}`);
      }
    }
  }
  for (const cat of achievementCategories) {
    for (const locale of NON_DEFAULT_LOCALES) {
      assert.equal(typeof achievementsTranslations[locale][cat.label], 'string', `missing ${locale} category ${cat.id}`);
    }
  }
});

test('zone exploration tracks visits across eras/aliases and unlocks regional and meta achievements', () => {
  const storage = memoryStorage();
  const progress = createAchievementsProgress({ storage, now: () => 1000 });

  // Visiting Classic/Forever aliases satisfies Retail equivalents
  progress.recordVisit('stormwind');
  assert.equal(progress.hasVisited('stormwind-city'), true);
  progress.recordVisit('the-barrens');
  assert.equal(progress.hasVisited('northern-barrens'), true);
  assert.equal(progress.hasVisited('southern-barrens'), true);

  // Explore Zandalar (3 zones)
  assert.deepEqual(progress.recordVisit('zuldazar'), []);
  assert.deepEqual(progress.recordVisit('nazmir'), []);
  const unlockedZandalar = progress.recordVisit('voldun');
  assert.equal(unlockedZandalar.length, 1);
  assert.equal(unlockedZandalar[0].id, 'explore-zandalar');
  assert.equal(progress.regionAchievement('zandalar').complete, true);

  // Unlock 4 more regional exploration achievements -> Universal Explorer triggers in the same tick
  for (const id of ['explore-kul-tiras', 'explore-argus', 'explore-shadowlands', 'explore-outland']) {
    const def = achievementById.get(id);
    for (const c of def.criteria) progress.recordVisit(c.id);
  }
  assert.equal(progress.evaluate('universal-explorer').complete, true);
  assert.equal(progress.evaluate('world-explorer').complete, false);

  // Unlock remaining regional achievements -> World Explorer + rewardTitle
  for (const [, def] of regionAchievementById) {
    if (def.id === 'skyborne-pioneer') continue;
    for (const c of def.criteria) progress.recordVisit(c.id);
  }
  for (const c of achievementById.get('explore-cataclysm').criteria) progress.recordVisit(c.id);
  assert.equal(progress.evaluate('world-explorer').complete, true);
  assert.ok(progress.getSummary().titles.includes('the Explorer'));
});

test('lore reading achievements unlock by count and by themed lore sets', () => {
  const storage = memoryStorage();
  const progress = createAchievementsProgress({ storage, now: () => 2000 });

  const first = progress.recordLoreRead('azeroth');
  assert.deepEqual(first.map(a => a.id), ['lore-first-page']);

  const titanSet = ['worlds', 'khaz-algar', 'isle-of-dorn', 'the-ringing-deeps', 'karesh'];
  let unlocked = [];
  for (const id of titanSet) unlocked.push(...progress.recordLoreRead(id));
  const ids = unlocked.map(a => a.id);
  assert.ok(ids.includes('lore-apprentice'));
  assert.ok(ids.includes('lore-titan-archivist'));
  assert.equal(progress.hasReadLore('karesh'), true);
});

test('audio tour achievements unlock per stop, per tour, and meta-achievement', () => {
  const storage = memoryStorage();
  const progress = createAchievementsProgress({ storage, now: () => 3000 });

  const firstTour = audioTours[0];
  const firstUnlock = progress.recordAudioStop(firstTour.id, firstTour.stops[0].id);
  assert.deepEqual(firstUnlock.map(a => a.id), ['audio-first-stop']);
  assert.equal(progress.hasHeardStop(firstTour.id, firstTour.stops[0].id), true);

  for (const tour of audioTours) {
    for (const stop of tour.stops) progress.recordAudioStop(tour.id, stop.id);
  }
  assert.equal(progress.evaluate('audio-arthas-menethil').complete, true);
  assert.equal(progress.evaluate('audio-bronzebeard-legacy').complete, true);
  assert.equal(progress.evaluate('audio-sylvanas-windrunner').complete, true);
  assert.equal(progress.evaluate('audio-thrall-son-of-frostwolf').complete, true);
  assert.equal(progress.evaluate('audio-fall-of-lordaeron').complete, true);
  assert.equal(progress.evaluate('audio-ancient-kalimdor').complete, true);
  assert.equal(progress.evaluate('audio-stormwind-first-war').complete, true);
  assert.equal(progress.evaluate('audio-shattered-outland').complete, true);
  assert.equal(progress.evaluate('audio-sagas-master').complete, true);
  assert.equal(progress.evaluate('audio-master').complete, true);
  assert.ok(progress.getSummary().titles.includes('Chronicler'));
  assert.ok(progress.getSummary().titles.includes('Lorewalker'));
});

test('Draenei starship sightings integrate with Starships achievements', () => {
  const storage = memoryStorage();
  const progress = createAchievementsProgress({ storage, now: () => 4000 });

  const first = progress.syncSightings(['uluu']);
  assert.deepEqual(first.map(a => a.id).sort(), ['starships-everdrifter', 'starships-first-contact']);

  const vindicaar = progress.syncSightings(['uluu', 'vindicaar', 'exiles-hope', 'astral-compass', 'celestial-archive']);
  assert.deepEqual(vindicaar.map(a => a.id).sort(), ['starships-seeker', 'starships-vindicaar']);

  const all = progress.syncSightings(sightings.map(s => s.id));
  assert.deepEqual(all.map(a => a.id), ['starships-keeper']);
  assert.ok(progress.getSummary().titles.includes('Starcaller'));
});

test('progress persists language-independently, handles storage failure, and supports reset + undo', () => {
  const storage = memoryStorage();
  const tabA = createAchievementsProgress({ storage, now: () => 5000 });
  tabA.recordVisit('elwynn-forest');
  tabA.recordLoreRead('elwynn-forest');
  assert.ok(storage.getItem(achievementsKey));

  // Second instance (e.g. switched to /fr/ or /de/) sees the exact same canonical progress
  const tabB = createAchievementsProgress({ storage, now: () => 6000 });
  assert.equal(tabB.hasVisited('elwynn-forest'), true);
  assert.equal(tabB.hasReadLore('elwynn-forest'), true);
  assert.equal(tabB.evaluate('lore-first-page').complete, true);

  // Reset & undo
  assert.equal(tabB.reset(), true);
  assert.equal(tabB.hasVisited('elwynn-forest'), false);
  assert.equal(tabB.canUndoReset, true);
  assert.equal(tabB.undoReset(), true);
  assert.equal(tabB.hasVisited('elwynn-forest'), true);
  assert.equal(tabB.canUndoReset, false);

  // Storage denial stays playable in session memory
  const brokenStorage = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
  };
  const sessionOnly = createAchievementsProgress({ storage: brokenStorage });
  sessionOnly.recordVisit('durotar');
  assert.equal(sessionOnly.hasVisited('durotar'), true);
});

test('Dungeons & Raids achievements cover all 213 instances, separate revamped eras, and unlock metas', () => {
  assert.ok(achievementCategories.some(c => c.id === 'instances' && c.label === 'Dungeons & Raids'));

  const dungeonMeta = achievementById.get('instances-dungeon-master');
  const raidMeta = achievementById.get('instances-raid-master');
  assert.equal(dungeonMeta.criteria.length, 12);
  assert.equal(raidMeta.criteria.length, 12);

  const coveredDungeons = new Set();
  for (const c of dungeonMeta.criteria) {
    const def = achievementById.get(c.id);
    assert.ok(def && def.criteria.length > 0, `empty criteria for ${c.id}`);
    for (const item of def.criteria) coveredDungeons.add(item.id);
  }
  assert.equal(coveredDungeons.size, dungeonInstances.length);

  const coveredRaids = new Set();
  for (const c of raidMeta.criteria) {
    const def = achievementById.get(c.id);
    assert.ok(def && def.criteria.length > 0, `empty criteria for ${c.id}`);
    for (const item of def.criteria) coveredRaids.add(item.id);
  }
  assert.equal(coveredRaids.size, raidInstances.length);
  assert.equal(coveredDungeons.size + coveredRaids.size, instanceCatalog.length);

  // Era Historian tracks Classic/TBC and revamped variants separately (no cross-era aliasing)
  const storage = memoryStorage();
  const progress = createAchievementsProgress({ storage, now: () => 7000 });
  for (const id of ['naxxramas', 'zulgurub', 'zulaman-dungeon', 'onyxias-lair']) {
    progress.recordVisit(id);
  }
  assert.equal(progress.evaluate('instances-era-historian').current, 4);
  assert.equal(progress.evaluate('instances-era-historian').complete, false);
  for (const id of ['naxxramas-classic', 'zulgurub-classic', 'zulaman-tbc', 'onyxias-lair-classic']) {
    progress.recordVisit(id);
  }
  assert.equal(progress.evaluate('instances-era-historian').complete, true);

  // Elemental Plane Raider
  for (const id of ['firelands', 'sulfuron-keep', 'vortex-pinnacle', 'throne-of-the-four-winds', 'throne-of-the-tides', 'the-stonecore']) {
    progress.recordVisit(id);
  }
  assert.equal(progress.evaluate('instances-elemental-planes').complete, true);

  // Visiting all dungeons and raids unlocks both grand meta achievements + reward titles
  for (const inst of dungeonInstances) progress.recordVisit(inst.id);
  assert.equal(progress.evaluate('instances-dungeon-master').complete, true);
  assert.ok(progress.getSummary().titles.includes('Delver of the Deep'));

  for (const inst of raidInstances) progress.recordVisit(inst.id);
  assert.equal(progress.evaluate('instances-raid-master').complete, true);
  assert.ok(progress.getSummary().titles.includes('the Raid Chronicler'));
});

test('Raid Lore Listener unlocks after 25 narrated audio tour stops', () => {
  const storage = memoryStorage();
  const progress = createAchievementsProgress({ storage, now: () => 8000 });
  let count = 0;
  for (const tour of audioTours) {
    for (const stop of tour.stops) {
      progress.recordAudioStop(tour.id, stop.id);
      count++;
      if (count === 24) {
        assert.equal(progress.evaluate('audio-raid-tours-explorer').complete, false);
      }
      if (count === 25) {
        assert.equal(progress.evaluate('audio-raid-tours-explorer').complete, true);
        break;
      }
    }
    if (count >= 25) break;
  }
});
