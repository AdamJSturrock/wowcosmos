import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  ALL_HEROES,
  ALL_RAID_BOSSES,
  BOSS_QUIZ_DIFFICULTIES,
  BOSS_QUIZ_DIFFICULTY_LIST,
  QUIZ_VARIANT_LIST,
  QUIZ_VARIANTS,
  SHOWCASE_WORLD_BOSSES,
  booksForRaidBoss,
  buildBattlePetPool,
  buildQuestionChoices,
  buildWorldBossPool,
  computeRankTier,
  dailyNumberForDate,
  dailySeedForDate,
  decodeBossChallengeParams,
  encodeBossChallengeUrl,
  formatBossShareCard,
  getPoolForDifficulty,
  maxPossibleScore,
  scoreBossAnswer,
  selectRoundBosses,
  silhouetteYawTwist,
  simulateRivalsRound,
} from '../src/boss-quiz-logic.js';
import { renderBossQuizPage } from '../scripts/boss-quiz-page.js';
import { booksById } from '../scripts/library-catalog.js';
import { siteDiscovery } from '../scripts/site-discovery.js';

test('all 4 quiz variants define custom mashup logos and complete metadata', async () => {
  assert.equal(QUIZ_VARIANT_LIST.length, 4);
  const ids = QUIZ_VARIANT_LIST.map((v) => v.id);
  assert.deepEqual(ids, ['raid-boss', 'world-boss', 'hero', 'battle-pet']);

  for (const variant of QUIZ_VARIANT_LIST) {
    assert.ok(variant.title.includes("Who's That"));
    assert.ok(variant.catchphrase.length > 5);
    assert.match(variant.logoSrc, /^\/src\/quiz-logo-[a-z-]+\.webp$/);
    const logoBytes = await readFile(new URL(`..${variant.logoSrc}`, import.meta.url));
    assert.ok(logoBytes.byteLength > 5000, `${variant.logoSrc} exists and is non-empty`);
  }
});

test('raid boss pool covers 430+ unique bosses with 4 progressive difficulty tiers', () => {
  assert.ok(ALL_RAID_BOSSES.length >= 430, `expected 430+ unique raid bosses, got ${ALL_RAID_BOSSES.length}`);

  const easyPool = getPoolForDifficulty('easy', ALL_RAID_BOSSES);
  const medPool = getPoolForDifficulty('medium', ALL_RAID_BOSSES);
  const hardPool = getPoolForDifficulty('hard', ALL_RAID_BOSSES);
  const insanePool = getPoolForDifficulty('insane', ALL_RAID_BOSSES);

  assert.ok(easyPool.length >= 60 && easyPool.length < medPool.length);
  assert.ok(medPool.length < hardPool.length);
  assert.ok(hardPool.length < insanePool.length);
  assert.equal(insanePool.length, ALL_RAID_BOSSES.length);
});

test('heroes, world bosses, and battle pets shards build valid pools with 4-choice distractors', async () => {
  assert.ok(ALL_HEROES.length >= 90, `expected 90+ heroes, got ${ALL_HEROES.length}`);
  assert.ok(SHOWCASE_WORLD_BOSSES.length >= 8);

  const wbJson = JSON.parse(await readFile(new URL('../data/catalog-shards/world-bosses.json', import.meta.url), 'utf8'));
  const wbPool = buildWorldBossPool(wbJson.entries);
  assert.ok(wbPool.length >= 75, `expected 75+ merged world bosses, got ${wbPool.length}`);

  const petsJson = JSON.parse(await readFile(new URL('../data/catalog-shards/pets.json', import.meta.url), 'utf8'));
  const petsPool = buildBattlePetPool(petsJson.entries);
  assert.ok(petsPool.length >= 2500, `expected 2500+ battle pets, got ${petsPool.length}`);
  assert.ok(getPoolForDifficulty('easy', petsPool).length >= 50, 'easy battle pet pool has 50+ iconic pets');

  for (const [label, pool] of [
    ['raid-boss', ALL_RAID_BOSSES],
    ['hero', ALL_HEROES],
    ['world-boss', wbPool],
    ['battle-pet', petsPool],
  ]) {
    for (const diff of BOSS_QUIZ_DIFFICULTY_LIST) {
      const rounds = selectRoundBosses(diff.id, 4242, 5, new Set(), pool);
      assert.equal(rounds.length, 5, `${label}/${diff.id} picks 5 rounds`);
      for (const item of rounds) {
        const choices = buildQuestionChoices(item, diff.id, 4242, pool);
        assert.equal(choices.length, 4, `${label}/${diff.id} builds 4 choices`);
        assert.equal(choices.filter((c) => c.isCorrect).length, 1, `${label}/${diff.id} has exactly 1 correct answer`);
        const uniqueNames = new Set(choices.map((c) => c.name.toLowerCase()));
        assert.equal(uniqueNames.size, 4, `${label}/${diff.id} has 4 distinct option names`);
      }
    }
  }
});

test('every raid boss resolves valid Warcraft Lore Library books and model links', () => {
  for (const boss of ALL_RAID_BOSSES) {
    const books = booksForRaidBoss(boss);
    assert.ok(books.length >= 1, `${boss.name} has at least 1 relevant book`);
    for (const book of books) {
      assert.ok(booksById.has(book.id), `${boss.name} references known book ${book.id}`);
    }
    assert.match(boss.modelPath, /^\/models\/[a-z0-9-]+\/$/);
  }
});

test('daily seeds, scoring, rank tiers, Lore Rivals, challenge URL codec, and share cards work deterministically', () => {
  const date = new Date(Date.UTC(2026, 11, 7));
  assert.equal(
    dailySeedForDate(date, 'hard', 'raid-boss'),
    dailySeedForDate(date, 'hard', 'raid-boss'),
  );
  assert.notEqual(
    dailySeedForDate(date, 'hard', 'raid-boss'),
    dailySeedForDate(date, 'hard', 'battle-pet'),
  );
  assert.ok(dailyNumberForDate(date) > 200);

  const easyScore = scoreBossAnswer({ correct: true, difficultyId: 'easy', timeRemainingSec: 25, streakAfter: 1 });
  const insaneScore = scoreBossAnswer({ correct: true, difficultyId: 'insane', timeRemainingSec: 12, streakAfter: 3 });
  assert.equal(easyScore.points, 1000);
  assert.ok(insaneScore.points > easyScore.points);
  assert.equal(scoreBossAnswer({ correct: false, difficultyId: 'insane', timeRemainingSec: 10 }).points, 0);

  assert.equal(silhouetteYawTwist('easy', '1590', 1), 0);
  assert.notEqual(silhouetteYawTwist('insane', '1590', 1), 0);

  const hof = computeRankTier({ accuracy: 90, totalScore: 19000, maxScore: 22000, difficultyId: 'insane' });
  assert.equal(hof.id, 'hall-of-fame');

  const rivals = simulateRivalsRound(ALL_RAID_BOSSES[0], 'medium', 0, 999);
  assert.equal(rivals.length, 5);

  const url = encodeBossChallengeUrl('https://wowcosmos.com', {
    seed: 777123,
    difficulty: 'insane',
    mode: 'ranked',
    variant: 'battle-pet',
    rivalScore: 14200,
    rivalMax: 22000,
    rivalName: 'Thrall',
  });
  const decoded = decodeBossChallengeParams(url);
  assert.deepEqual(decoded, {
    seed: 777123,
    difficulty: 'insane',
    mode: 'ranked',
    variant: 'battle-pet',
    rivalScore: 14200,
    rivalMax: 22000,
    rivalName: 'Thrall',
  });

  const share = formatBossShareCard({
    mode: 'daily',
    variant: 'battle-pet',
    dailyNum: 251,
    difficulty: 'hard',
    rounds: [{ correct: true, timeTakenSec: 2.1 }, { correct: false, timeTakenSec: 9.4 }],
    totalScore: 1650,
    maxTotal: maxPossibleScore(2, 'hard'),
    bestStreak: 1,
    rankTitle: 'Heroic Champion',
    challengeUrl: url,
  });
  assert.match(share, /Who's That Battle Pet\?! · Daily #251/);
  assert.match(share, /GOTTA CAGE 'EM ALL!/);
  assert.match(share, /⚡🟥/);
});

test('boss quiz page renders SEO metadata, all 4 variant logos, difficulty cards, Games dropdown, and sitemap entry', () => {
  const html = renderBossQuizPage('https://wowcosmos.com', 'en');
  assert.match(html, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/boss-quiz\/">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/wowcosmos\.com\/social\/boss-quiz\.png">/);
  assert.match(html, /href="\/src\/boss-quiz\.css"/);
  assert.match(html, /src="\/src\/boss-quiz\.js"/);
  assert.match(html, /src="\/src\/quiz-logo-raid-boss\.webp"/);
  assert.match(html, /src="\/src\/quiz-logo-world-boss\.webp"/);
  assert.match(html, /src="\/src\/quiz-logo-hero\.webp"/);
  assert.match(html, /src="\/src\/quiz-logo-battle-pet\.webp"/);
  assert.match(html, /data-diff-select="easy"/);
  assert.match(html, /data-diff-select="medium"/);
  assert.match(html, /data-diff-select="hard"/);
  assert.match(html, /data-diff-select="insane"/);
  assert.match(html, /href="\/boss-quiz\/" aria-current="page"/);

  const enSitemap = siteDiscovery.get('/sitemap-en.xml').render('https://wowcosmos.com');
  assert.ok(enSitemap.includes('<loc>https://wowcosmos.com/boss-quiz/</loc>'));
});
