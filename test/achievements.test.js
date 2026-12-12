import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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
import { presentAchievementToast, setGameAchievementProgress, showAchievementToast, unlockGameAchievement } from '../src/achievement-toast.js';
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

test('visiting one half of a split zone does not register a visit to the other half', () => {
  const storage = memoryStorage();
  const progress = createAchievementsProgress({ storage });
  progress.recordVisit('northern-barrens');
  progress.recordVisit('dalaran-northrend');
  progress.recordLoreRead('stormwind');
  assert.equal(progress.hasVisited('the-barrens'), true);
  assert.equal(progress.hasVisited('southern-barrens'), false);
  assert.equal(progress.hasVisited('dalaran-broken-isles'), false);
  assert.equal(progress.hasReadLore('stormwind-city'), true);
  assert.equal(progress.getSummary().visitedCount, 2);
  assert.equal(createAchievementsProgress({ storage }).hasVisited('southern-barrens'), false);
  progress.recordVisit('southern-barrens');
  assert.equal(progress.hasVisited('southern-barrens'), true);
  assert.equal(progress.getSummary().visitedCount, 3);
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
  assert.equal(sessionOnly.hasUnsavedProgress, true);
});

test('achievement refresh repairs the stored union after two tabs write the same revision', () => {
  const storage = memoryStorage();
  const atlas = createAchievementsProgress({ storage });
  const game = createAchievementsProgress({ storage, now: () => 5000 });
  const read = storage.getItem;
  let interleave = true;
  storage.getItem = key => {
    const snapshot = read(key);
    if (interleave) {
      interleave = false;
      game.recordGameEvent('streetview-first-walk');
    }
    return snapshot;
  };
  atlas.recordVisit('elwynn-forest');
  assert.equal(createAchievementsProgress({ storage }).hasGameEvent('streetview-first-walk'), false);
  game.refresh();
  const reopened = createAchievementsProgress({ storage });
  assert.equal(reopened.hasVisited('elwynn-forest'), true);
  assert.equal(reopened.evaluate('streetview-first-walk').earnedAt, 5000);
});

test('unsaved awards recover, while a failed reset preserves progress across tabs', () => {
  const storage = memoryStorage();
  const set = storage.setItem;
  let writable = false;
  storage.setItem = (...args) => {
    if (!writable) throw new Error('temporarily blocked');
    set(...args);
  };
  const progress = createAchievementsProgress({ storage });
  progress.recordVisit('elwynn-forest');
  assert.equal(progress.hasUnsavedProgress, true);
  writable = true;
  progress.refresh();
  assert.equal(progress.hasUnsavedProgress, false);
  assert.equal(createAchievementsProgress({ storage }).hasVisited('elwynn-forest'), true);

  writable = false;
  assert.equal(progress.reset(), false);
  assert.equal(progress.resetSaveFailed, true);
  assert.equal(progress.hasVisited('elwynn-forest'), true);
  const otherTab = createAchievementsProgress({ storage: { ...storage, setItem: set } });
  otherTab.recordVisit('durotar');
  writable = true;
  progress.refresh();
  assert.equal(progress.hasVisited('durotar'), true);
  assert.equal(progress.reset(), true);
  const reopened = createAchievementsProgress({ storage });
  assert.equal(reopened.hasVisited('elwynn-forest'), false);
  assert.equal(reopened.canUndoReset, true);
  writable = false;
  assert.equal(reopened.undoReset(), false);
  assert.equal(reopened.resetSaveFailed, true);
  assert.equal(reopened.canUndoReset, true);
  writable = true;
  assert.equal(reopened.undoReset(), true);
  assert.equal(reopened.hasVisited('durotar'), true);
});

test('starship achievements retain their dates and do not block undo after reset and reload', () => {
  const storage = memoryStorage();
  const first = createAchievementsProgress({ storage, now: () => 1000 });
  first.recordGameEvent('streetview-first-walk');
  first.syncSightings(['uluu']);
  assert.equal(first.reset(), true);
  assert.equal(first.evaluate('starships-first-contact').earnedAt, 1000);
  assert.equal(first.hasProgress, false);

  let writes = 0;
  const set = storage.setItem;
  storage.setItem = (...args) => { writes++; set(...args); };
  const found = ['uluu', 'vindicaar'];
  const second = createAchievementsProgress({ storage, now: () => 2000, initialSightings: found });
  assert.equal(writes, 1);
  assert.deepEqual(second.syncSightings(found), []);
  assert.deepEqual(second.syncSightings(found, { silent: true }), []);
  assert.equal(writes, 1);
  assert.equal(second.evaluate('starships-first-contact').earnedAt, 1000);
  assert.equal(second.evaluate('starships-vindicaar').earnedAt, 2000);
  assert.equal(second.canUndoReset, true);
  assert.equal(second.undoReset(), true);
  assert.equal(second.evaluate('starships-vindicaar').earnedAt, 2000);
  assert.equal(second.evaluate('streetview-first-walk').earnedAt, 1000);
});

test('older tabs preserve achievement IDs they do not recognize without counting them', () => {
  const storage = memoryStorage();
  const progress = createAchievementsProgress({ storage });
  storage.setItem(achievementsKey, JSON.stringify({ unlocked: { 'new-achievement': 123 } }));
  progress.recordVisit('durotar');
  assert.equal(progress.getSummary().earnedCount, 0);
  assert.equal(JSON.parse(storage.getItem(achievementsKey)).unlocked['new-achievement'], 123);
  assert.equal(progress.reset(), true);
  assert.equal(JSON.parse(storage.getItem(achievementsKey)).unlocked['new-achievement'], 123);
  assert.equal(progress.canUndoReset, true);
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

test('Games & Expeditions achievements track all 4 games, metrics, persistence, reset/undo, and meta unlock', () => {
  assert.ok(achievementCategories.some(c => c.id === 'games' && c.label === 'Games & Expeditions'));

  const expectedGameIds = [
    'space-first-flight',
    'space-cockpit-ace',
    'space-tempest-keep',
    'space-capital-slayer',
    'space-arena-pilot',
    'quiz-first-match',
    'quiz-streak-5',
    'quiz-perfect-round',
    'quiz-all-variants',
    'guesser-first-match',
    'guesser-bullseye',
    'guesser-high-score',
    'streetview-first-walk',
    'streetview-five-vistas',
    'streetview-live-3d',
    'meta-games-champion',
  ];
  const gamesItems = achievements.filter(a => a.category === 'games');
  assert.equal(gamesItems.length, 16);
  for (const id of expectedGameIds) {
    assert.ok(achievementById.has(id), `missing game achievement ${id}`);
  }

  // Backwards-compatibility with legacy saves lacking gameEvents / gameMetrics
  const storage = memoryStorage();
  storage.setItem(achievementsKey, JSON.stringify({
    visitedPlaces: ['elwynn-forest'],
    readLore: [],
    audioTourStops: [],
    unlocked: {},
    revision: 0,
    previous: null,
  }));

  const progress = createAchievementsProgress({ storage, now: () => 9000 });
  assert.equal(progress.hasVisited('elwynn-forest'), true);

  // 1) Great Dark Beyond event
  const spaceFirst = progress.recordGameEvent('space-first-flight');
  assert.deepEqual(spaceFirst.map(a => a.id), ['space-first-flight']);
  // Duplicate event is a no-op
  assert.deepEqual(progress.recordGameEvent('space-first-flight'), []);

  // 2) Boss Quiz: match + streak metric progression + multi-variant criteria
  assert.deepEqual(progress.recordGameEvent('quiz-first-match').map(a => a.id), ['quiz-first-match']);
  assert.deepEqual(progress.recordGameMetric('quiz-best-streak', 3), []);
  assert.equal(progress.evaluate('quiz-streak-5').current, 3);
  assert.equal(progress.evaluate('quiz-streak-5').complete, false);
  const streakUnlock = progress.recordGameMetric('quiz-best-streak', 5);
  assert.deepEqual(streakUnlock.map(a => a.id), ['quiz-streak-5']);

  assert.deepEqual(progress.recordGameEvent('quiz-variant:raid-boss'), []);
  assert.equal(progress.evaluate('quiz-all-variants').current, 1);
  const variantsUnlock = progress.recordGameEvent('quiz-variant:hero');
  assert.deepEqual(variantsUnlock.map(a => a.id), ['quiz-all-variants']);

  // 3) WoWGuesser: high score metric
  assert.deepEqual(progress.recordGameMetric('guesser-best-score', 14500), []);
  assert.equal(progress.evaluate('guesser-high-score').complete, false);
  const guesserHigh = progress.recordGameMetric('guesser-best-score', 21250);
  assert.deepEqual(guesserHigh.map(a => a.id), ['guesser-high-score']);

  // 5 earned so far -> meta-games-champion not yet complete
  assert.equal(progress.evaluate('meta-games-champion').current, 5);
  assert.equal(progress.evaluate('meta-games-champion').complete, false);

  // 4) Azeroth Street View: 5 distinct vistas -> unlocks streetview-five-vistas AND meta-games-champion in the same tick!
  for (const id of ['stormwind', 'ironforge', 'orgrimmar', 'dalaran']) {
    assert.deepEqual(progress.recordGameEvent(`streetview-vista:${id}`), []);
  }
  assert.equal(progress.evaluate('streetview-five-vistas').current, 4);
  const fifthVista = progress.recordGameEvent('streetview-vista:valdrakken');
  assert.deepEqual(fifthVista.map(a => a.id).sort(), ['meta-games-champion', 'streetview-five-vistas']);
  assert.equal(progress.evaluate('meta-games-champion').complete, true);
  assert.ok(progress.getSummary().titles.includes('Champion of the Cosmos'));

  // Persistence across pages/reloads
  const reloaded = createAchievementsProgress({ storage, now: () => 9500 });
  assert.equal(reloaded.hasGameEvent('space-first-flight'), true);
  assert.equal(reloaded.getGameMetric('quiz-best-streak'), 5);
  assert.equal(reloaded.getGameMetric('guesser-best-score'), 21250);
  assert.equal(reloaded.evaluate('meta-games-champion').complete, true);

  // Reset & Undo preserve gameEvents and gameMetrics
  assert.equal(reloaded.reset(), true);
  assert.equal(reloaded.hasGameEvent('space-first-flight'), false);
  assert.equal(reloaded.getGameMetric('quiz-best-streak'), 0);
  assert.equal(reloaded.evaluate('meta-games-champion').complete, false);
  assert.equal(reloaded.undoReset(), true);
  assert.equal(reloaded.hasGameEvent('space-first-flight'), true);
  assert.equal(reloaded.getGameMetric('quiz-best-streak'), 5);
  assert.equal(reloaded.evaluate('meta-games-champion').complete, true);
});

test('unlockGameAchievement helper persists events/metrics and returns only newly unlocked achievements', () => {
  const storage = memoryStorage();
  const first = unlockGameAchievement(
    ['space-tempest-keep', 'space-capital-slayer'],
    { storage, silent: true },
  );
  assert.deepEqual(first.map(a => a.id).sort(), ['space-capital-slayer', 'space-tempest-keep']);

  // Calling again does not re-emit already unlocked achievements
  const dup = unlockGameAchievement('space-tempest-keep', { storage, silent: true });
  assert.deepEqual(dup, []);

  // Cumulative metric mode & SSR-safe showAchievementToast no-op
  const byMetric = unlockGameAchievement(null, {
    storage,
    silent: true,
    metrics: { 'streetview-vistas-visited': { value: 5, mode: 'add' } },
  });
  assert.deepEqual(byMetric.map(a => a.id), ['streetview-five-vistas']);
  assert.doesNotThrow(() => showAchievementToast(byMetric));
});

test('games on the same page share the Atlas progress tracker when storage is unavailable', () => {
  const deny = () => { throw new Error('storage denied'); };
  const progress = createAchievementsProgress({ storage: { getItem: deny, setItem: deny } });
  setGameAchievementProgress(progress);
  try {
    const result = unlockGameAchievement('streetview-first-walk', { silent: true });
    assert.deepEqual(result.map(a => a.id), ['streetview-first-walk']);
    assert.equal(progress.evaluate('streetview-first-walk').complete, true);
  } finally {
    setGameAchievementProgress(null);
  }
});

test('toast remains visible when the Popover API is absent or the call fails', () => {
  for (const showPopover of [undefined, () => { throw new Error('not supported'); }]) {
    const toast = {
      classList: new Set(),
      setAttribute(name, value) { this[name] = value; },
      removeAttribute(name) { delete this[name]; },
      showPopover,
    };
    presentAchievementToast(toast);
    assert.ok(toast.classList.has(':popover-open'));
    assert.equal(toast.popover, undefined);
  }
});

test('Safari WebKit popover and dialog grid containers explicitly reset height/block-size to auto', async () => {
  const [achCss, toastJs, interfaceCss, mobileUxCss, siteNavCss, galleryCss] = await Promise.all([
    readFile(new URL('../src/achievements.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/achievement-toast.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/interface.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/mobile-ux.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/site-nav.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/gallery.css', import.meta.url), 'utf8'),
  ]);

  assert.match(achCss, /\.ach-toast\s*\{[^}]*height:\s*auto;/);
  assert.match(toastJs, /\.wow-ach-toast\s*\{[^}]*height:\s*auto;/);
  assert.match(toastJs, /\.wow-ach-toast\[popover\]\s*\{[^}]*height:\s*auto;/);
  assert.match(interfaceCss, /#atlas-overflow:is\(:popover-open,[^)]+\)\s*\{[^}]*height:\s*auto;/);
  assert.match(mobileUxCss, /#atlas-overflow:is\(:popover-open,[^)]+\)\s*\{[^}]*height:\s*auto;/);
  assert.match(siteNavCss, /\.site-nav-menu\s*\{[^}]*block-size:\s*auto;/);
  assert.doesNotMatch(siteNavCss, /\.site-nav-menu\s*\{[^}]*block-size:\s*fit-content;/);
  assert.match(galleryCss, /dialog\.gallery-lightbox\[open\]\s*\{[^}]*display:\s*flex;/);
});
