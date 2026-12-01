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
