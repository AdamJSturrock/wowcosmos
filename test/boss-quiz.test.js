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
  buildBossRoundGrid,
  buildQuestionChoices,
  buildWorldBossPool,
  computeRankTier,
  dailyNumberForDate,
  dailySeedForDate,
  decodeBossChallengeParams,
  encodeBossChallengeUrl,
  formatBossShareCard,
  formatBossSocialShare,
  getPoolForDifficulty,
  maxPossibleScore,
  quizTimeRemaining,
  scoreBossAnswer,
  selectRoundBosses,
  silhouetteYawTwist,
  simulateRivalsRound,
} from '../src/boss-quiz-logic.js';
import { buildSocialShareLinks, createStatusReporter } from '../src/game-social-share.js';
import {
  QUIZ_SHARED_AUDIO_LINES,
  cleanQuizSpokenName,
  createQuizVoiceAnnouncer,
  hasRecordedQuizNameAudio,
  quizAudioSlugForName,
  resolveQuizNameAudioUrl,
  resolveSharedQuizAudioUrl,
  sharedQuizAudioKeyForVariant,
  trimAudioBufferBounds,
} from '../src/boss-quiz-audio.js';
import {
  QUIZ_AUDIO_BASE_URL,
  QUIZ_AUDIO_NAME_SLUGS,
  QUIZ_AUDIO_SHARED_FILES,
  QUIZ_AUDIO_VOICE,
} from '../src/boss-quiz-audio-manifest.js';
import {
  generateWarcraftCallsign,
  isGenericCallsign,
} from '../src/leaderboard-client.js';
import { renderBossQuizPage } from '../scripts/boss-quiz-page.js';
import { renderPlayPage } from '../scripts/play-page.js';
import { encodeChallengeUrl as encodeWgChallengeUrl } from '../src/wowguesser-scoring.js';
import { resolveGameShareOgMeta, rewriteGameShareOgHtml } from '../server/game-og.js';
import worker from '../server/worker.js';
import { booksById } from '../scripts/library-catalog.js';
import { siteDiscovery } from '../scripts/site-discovery.js';
import { loadCatalogShard } from '../src/boss-viewer-3d.js';

import { isPracticeDailyChallenge, waitForQuizAsset } from '../src/boss-quiz.js';

test('a stalled quiz asset reaches the fallback deadline', async () => {
  const stalled = new Promise(() => {});
  await assert.rejects(waitForQuizAsset(stalled, 20), { name: 'TimeoutError' });
  assert.equal(await waitForQuizAsset(Promise.resolve('ready'), 20), 'ready');
});

test('quiz timing uses the input clock and expires before a delayed animation frame', () => {
  const startedAt = 100;
  assert.equal(quizTimeRemaining(12, startedAt, 1100), 11);
  assert.equal(quizTimeRemaining(12, startedAt, 12100), 0);
  assert.equal(quizTimeRemaining(12, startedAt, 12300), 0);
});

test('a shared daily seed from an older day is playable as practice', () => {
  const today = new Date('2026-12-07T12:00:00Z');
  const yesterday = new Date('2026-12-06T12:00:00Z');
  const config = { mode: 'daily', difficulty: 'hard', variant: 'raid-boss' };
  const daily = date => ({
    ...config,
    seed: dailySeedForDate(date, config.difficulty, config.variant),
    dailyNum: dailyNumberForDate(date),
  });
  assert.equal(isPracticeDailyChallenge(daily(today), today), false);
  assert.equal(isPracticeDailyChallenge(daily(yesterday), today), true);
  assert.equal(isPracticeDailyChallenge({ ...daily(yesterday), dailyNum: dailyNumberForDate(today) }, today), true);
  assert.equal(isPracticeDailyChallenge({ ...daily(yesterday), mode: 'endless' }, today), false);
});

test('quiz catalog requests share pending work, retry failures and retain successes', async (t) => {
  const entries = { 'pet-101': { name: 'Critter' } };
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({ entries }));
  fetchMock.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }));
  const [first, concurrent] = await Promise.all([loadCatalogShard('pets'), loadCatalogShard('pets')]);
  assert.deepEqual(first.entries, {});
  assert.equal(concurrent, first);
  assert.equal(fetchMock.mock.callCount(), 1);
  assert.deepEqual((await loadCatalogShard('pets')).entries, entries);
  assert.deepEqual((await loadCatalogShard('pets')).entries, entries);
  assert.equal(fetchMock.mock.callCount(), 2);
});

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

test('boss quiz hero includes Quick Play CTA, Customize Mode jump link, and synced start triggers', () => {
  const html = renderBossQuizPage('https://wowcosmos.com', 'en');
  assert.match(html, /class="bq-hero-actions"/);
  assert.match(html, /data-start-game\s+data-hero-quick-play/);
  assert.match(html, /href="#bq-lobby-setup"[^>]*class="bq-btn bq-btn--hero-customize"/);
  assert.match(html, /id="bq-lobby-setup"\s+class="bq-lobby-content"/);

  const startBtnCount = (html.match(/data-start-game\b/g) || []).length;
  const startLabelCount = (html.match(/data-start-label\b/g) || []).length;
  assert.equal(startBtnCount, 2, 'renders both hero Quick Play and bottom launch CTA');
  assert.equal(startLabelCount, 2, 'renders synced start labels on both launch CTAs');
});

test('boss quiz lightning split CSS aligns .bq-split-red centerline strictly inside .bq-slash-seam on desktop and mobile', async () => {
  const css = await readFile(new URL('../src/boss-quiz.css', import.meta.url), 'utf8');

  const parsePolygon = (raw) => [...raw.matchAll(/(-?\d+(?:\.\d+)?)%\s+(-?\d+(?:\.\d+)?)%/g)]
    .map((m) => [Number(m[1]), Number(m[2])]);

  const pointInPolygon = (pt, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      const intersect = ((yi > pt[1]) !== (yj > pt[1]))
        && (pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  };

  const assertCenterlineInsideBolt = (label, centerline, boltPoly) => {
    assert.ok(centerline.length >= 4, `${label} has multi-segment lightning centerline`);
    assert.ok(boltPoly.length >= 12, `${label} has full mitered lightning bolt polygon`);
    for (let i = 0; i < centerline.length - 1; i++) {
      const a = centerline[i];
      const b = centerline[i + 1];
      for (let k = 1; k < 40; k++) {
        const t = k / 40;
        const sample = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
        assert.ok(
          pointInPolygon(sample, boltPoly),
          `${label} centerline point (${sample[0].toFixed(2)}%, ${sample[1].toFixed(2)}%) lies strictly inside .bq-slash-seam`,
        );
      }
    }
  };

  const mobileSplitIdx = css.indexOf('@media (max-width: 820px)');
  assert.ok(mobileSplitIdx > 0, 'mobile 820px media query exists');
  const desktopCss = css.slice(0, mobileSplitIdx);
  const mobileCss = css.slice(mobileSplitIdx);

  // Desktop split: cyan fills full container (no clip-path gap), seam is opaque, red centerline sits inside seam
  const desktopCyanBlock = desktopCss.match(/\.bq-split-cyan\s*\{([^}]+)\}/)?.[1] || '';
  assert.ok(!desktopCyanBlock.includes('clip-path'), 'desktop .bq-split-cyan fills full container with no subpixel clip gap');

  const desktopRedRaw = desktopCss.match(/\.bq-split-red\s*\{[^}]*clip-path:\s*polygon\(([^)]+)\)/)?.[1];
  const desktopSeamMatch = desktopCss.match(/\.bq-slash-seam\s*\{([^}]+)\}/);
  assert.ok(desktopRedRaw && desktopSeamMatch, 'desktop .bq-split-red and .bq-slash-seam polygons exist');
  assert.match(desktopSeamMatch[1], /opacity:\s*1\b/, 'desktop .bq-slash-seam is fully opaque');

  const desktopRedPoly = parsePolygon(desktopRedRaw);
  const desktopSeamPoly = parsePolygon(desktopSeamMatch[1].match(/polygon\(([^)]+)\)/)[1]);
  // Desktop red centerline runs from first vertex (60%,0%) back through vertices 7..3 (excluding right-edge corners 100%,0% and 100%,100%)
  const desktopCenterline = [
    desktopRedPoly[0],
    ...desktopRedPoly.slice(3).reverse(),
  ];
  assertCenterlineInsideBolt('desktop split', desktopCenterline, desktopSeamPoly);

  // Mobile stage/summary split: red on top, centerline is vertices 2..7
  const mobileRedRaw = mobileCss.match(/(?<!\.bq-split-bg--hero\s)\.bq-split-red\s*\{[^}]*clip-path:\s*polygon\(([^)]+)\)/)?.[1];
  const mobileSeamRaw = mobileCss.match(/(?<!\.bq-split-bg--hero\s)\.bq-slash-seam\s*\{[^}]*clip-path:\s*polygon\(([^)]+)\)/)?.[1];
  assert.ok(mobileRedRaw && mobileSeamRaw, 'mobile stage/summary .bq-split-red and .bq-slash-seam polygons exist');
  const mobileRedPoly = parsePolygon(mobileRedRaw);
  const mobileSeamPoly = parsePolygon(mobileSeamRaw);
  const mobileStageCenterline = mobileRedPoly.slice(2).reverse();
  assertCenterlineInsideBolt('mobile stage split', mobileStageCenterline, mobileSeamPoly);

  // Mobile lobby hero split: cyan on top behind logo, red on bottom behind copy + Quick Play CTA
  const mobileHeroRedRaw = mobileCss.match(/\.bq-split-bg--hero\s+\.bq-split-red\s*\{[^}]*clip-path:\s*polygon\(([^)]+)\)/)?.[1];
  const mobileHeroSeamRaw = mobileCss.match(/\.bq-split-bg--hero\s+\.bq-slash-seam\s*\{[^}]*clip-path:\s*polygon\(([^)]+)\)/)?.[1];
  assert.ok(mobileHeroRedRaw && mobileHeroSeamRaw, 'mobile hero .bq-split-red and .bq-slash-seam polygons exist');
  const mobileHeroRedPoly = parsePolygon(mobileHeroRedRaw);
  const mobileHeroSeamPoly = parsePolygon(mobileHeroSeamRaw);
  const mobileHeroCenterline = mobileHeroRedPoly.slice(0, 6);
  assertCenterlineInsideBolt('mobile hero split', mobileHeroCenterline, mobileHeroSeamPoly);
});

test('boss quiz and wowguesser social share links, scorecard UI, and status reporter work end-to-end', () => {
  const rounds = [
    { correct: true, timeTakenSec: 2.1 },
    { correct: true, timeTakenSec: 8.5 },
    { correct: false, timeTakenSec: 12.0 },
    { correct: true, timeTakenSec: 1.9 },
    { correct: true, timeTakenSec: 6.0 },
  ];
  const grid = buildBossRoundGrid(rounds, 'hard');
  assert.equal(grid, '⚡🟩🟥⚡🟩');

  const richUrl = encodeBossChallengeUrl('https://wowcosmos.com', {
    seed: 9001,
    difficulty: 'hard',
    mode: 'daily',
    variant: 'battle-pet',
    rivalScore: 5400,
    rivalMax: maxPossibleScore(5, 'hard'),
    rivalName: 'Sylvanas',
    rivalRank: 'Ahead of the Curve',
    rivalAccuracy: 80,
    rivalStreak: 2,
    rivalGrid: grid,
    dailyNum: 251,
  });
  const decoded = decodeBossChallengeParams(richUrl);
  assert.equal(decoded.rivalName, 'Sylvanas');
  assert.equal(decoded.rivalRank, 'Ahead of the Curve');
  assert.equal(decoded.rivalAccuracy, 80);
  assert.equal(decoded.rivalStreak, 2);
  assert.equal(decoded.rivalGrid, '⚡🟩🟥⚡🟩');
  assert.equal(decoded.dailyNum, 251);

  const social = formatBossSocialShare({
    mode: 'daily',
    variant: 'battle-pet',
    dailyNum: 251,
    difficulty: 'hard',
    rounds,
    totalScore: 5400,
    maxTotal: maxPossibleScore(5, 'hard'),
    bestStreak: 2,
    rankTitle: 'Ahead of the Curve',
    callsign: 'Sylvanas',
    challengeUrl: richUrl,
  });

  const xUrl = new URL(social.links.x);
  assert.equal(xUrl.origin + xUrl.pathname, 'https://x.com/intent/tweet');
  assert.equal(xUrl.searchParams.get('url'), richUrl);
  assert.ok(!xUrl.searchParams.get('text').includes(richUrl), 'X text does not duplicate the URL param');
  assert.match(xUrl.searchParams.get('text'), /⚡🟩🟥⚡🟩/);

  const bskyUrl = new URL(social.links.bluesky);
  assert.equal(bskyUrl.origin + bskyUrl.pathname, 'https://bsky.app/intent/compose');
  assert.ok(bskyUrl.searchParams.get('text').length <= 300, 'Bluesky post respects 300-char budget');
  assert.ok(bskyUrl.searchParams.get('text').includes(richUrl));

  const redditUrl = new URL(social.links.reddit);
  assert.equal(redditUrl.origin + redditUrl.pathname, 'https://www.reddit.com/submit');
  assert.equal(redditUrl.searchParams.get('url'), richUrl);
  assert.match(redditUrl.searchParams.get('title'), /Sylvanas scored 5,400/);

  assert.match(social.links.threads, /^https:\/\/www\.threads\.net\/intent\/post\?/);
  assert.match(social.links.facebook, /^https:\/\/www\.facebook\.com\/sharer\/sharer\.php\?/);
  assert.match(social.links.whatsapp, /^https:\/\/wa\.me\/\?/);
  assert.match(social.links.telegram, /^https:\/\/t\.me\/share\/url\?/);
  assert.match(social.links.discord, /\*\*Who's That Battle Pet\?! · Daily #251\*\*/);

  // VoiceOver duplicate-announcement dedupe via \u00A0
  const fakeStatus = { textContent: '' };
  const report = createStatusReporter(fakeStatus, 10000);
  report('Copied!');
  assert.equal(fakeStatus.textContent, 'Copied!');
  report('Copied!');
  assert.equal(fakeStatus.textContent, 'Copied!\u00A0');

  // Verify Boss Quiz & WoWGuesser rendered pages expose full social platform decks
  const bqHtml = renderBossQuizPage('https://wowcosmos.com', 'en');
  assert.match(bqHtml, /data-scorecard-canvas/);
  assert.match(bqHtml, /data-download-card/);
  assert.match(bqHtml, /data-copy-card-image/);
  assert.match(bqHtml, /data-share-card-image/);
  for (const platform of ['x', 'bluesky', 'reddit', 'threads', 'facebook', 'whatsapp', 'telegram']) {
    assert.match(bqHtml, new RegExp(`data-share-platform="${platform}"`));
  }
  assert.match(bqHtml, /data-share-discord/);
  assert.match(bqHtml, /data-share-native/);

  const wgHtml = renderPlayPage('https://wowcosmos.com', 'en');
  assert.match(wgHtml, /data-social-share/);
  for (const platform of ['x', 'bluesky', 'reddit', 'threads', 'facebook', 'whatsapp', 'telegram']) {
    assert.match(wgHtml, new RegExp(`data-share-platform="${platform}"`));
  }
  assert.match(wgHtml, /data-share-discord/);

  // Verify generic helper handles empty URL gracefully
  const bare = buildSocialShareLinks({ title: 'Test', text: 'Hello world' });
  assert.match(bare.x, /^https:\/\/x\.com\/intent\/tweet\?/);
});

test('Cloudflare worker dynamically rewrites OG/Twitter metadata for shared boss-quiz and wowguesser links', async () => {
  const bqHtml = renderBossQuizPage('https://wowcosmos.com', 'en');
  const wgHtml = renderPlayPage('https://wowcosmos.com', 'en');

  const bqUrl = encodeBossChallengeUrl('https://wowcosmos.com', {
    seed: 12345,
    difficulty: 'insane',
    mode: 'ranked',
    variant: 'world-boss',
    rivalScore: 16400,
    rivalMax: 22000,
    rivalName: 'Khadgar',
    rivalRank: 'Hall of Fame Mythic',
    rivalAccuracy: 90,
    rivalStreak: 6,
    rivalGrid: '⚡🟩⚡🟩🟥',
  });

  const meta = resolveGameShareOgMeta(bqUrl, 'https://wowcosmos.com');
  assert.ok(meta);
  assert.match(meta.title, /Khadgar scored 16,400 \/ 22,000 in Who's That World Boss\?! \(Insane\)/);
  assert.match(meta.description, /Hall of Fame Mythic/);
  assert.match(meta.description, /90% accuracy/);
  assert.match(meta.description, /⚡🟩⚡🟩🟥/);

  const rewritten = rewriteGameShareOgHtml(bqHtml, meta);
  assert.match(rewritten, /<meta property="og:title" content="Khadgar scored 16,400 \/ 22,000/);
  assert.match(rewritten, /<meta name="twitter:title" content="Khadgar scored 16,400 \/ 22,000/);
  assert.match(rewritten, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/boss-quiz\/">/, 'preserves clean canonical URL');

  // End-to-end worker.fetch test for boss-quiz challenge, variant link, and wowguesser challenge
  const fakeEnv = {
    ASSETS: {
      async fetch(req) {
        const u = new URL(req.url);
        const body = u.pathname.includes('wowguesser') ? wgHtml : bqHtml;
        return new Response(body, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      },
    },
  };

  const bqRes = await worker.fetch(new Request(bqUrl), fakeEnv, {});
  assert.equal(bqRes.status, 200);
  const bqText = await bqRes.text();
  assert.match(bqText, /<meta property="og:title" content="Khadgar scored 16,400 \/ 22,000/);

  const variantRes = await worker.fetch(new Request('https://wowcosmos.com/fr/boss-quiz/?variant=battle-pet'), fakeEnv, {});
  assert.equal(variantRes.status, 200);
  const variantText = await variantRes.text();
  assert.match(variantText, /Who&#39;s That Battle Pet\?!/);

  const wgUrl = encodeWgChallengeUrl('https://wowcosmos.com', {
    seed: 555,
    difficulty: 'mythic',
    pool: 'northrend',
    rivalScore: 712.5,
    rivalMax: 750,
    rivalName: 'Brann',
  });
  const wgRes = await worker.fetch(new Request(wgUrl), fakeEnv, {});
  assert.equal(wgRes.status, 200);
  const wgText = await wgRes.text();
  assert.match(wgText, /Brann scored 712\.50 \/ 750\.00 in WoWGuesser \(Mythic\)/);

  // Plain /boss-quiz/ without params returns untouched static metadata
  assert.equal(resolveGameShareOgMeta('https://wowcosmos.com/boss-quiz/', 'https://wowcosmos.com'), null);
});

test('Pokémon-style ElevenLabs announcer manifest, slug normalization, silence trimming, and mute controls work end-to-end', async () => {
  // Slug & spoken name cleanup strips parenthetical catalog notes cleanly
  assert.equal(cleanQuizSpokenName('Illidan Stormrage (Kaldorei Sorcerer)'), 'Illidan Stormrage');
  assert.equal(cleanQuizSpokenName('Ysondre (Dragon of Nightmare)'), 'Ysondre');
  assert.equal(quizAudioSlugForName("C'Thun"), 'cthun');
  assert.equal(quizAudioSlugForName("Kel'Thuzad"), 'kelthuzad');
  assert.equal(quizAudioSlugForName('Illidan Stormrage (Demon Form)'), 'illidan-stormrage');

  // Manifest voice metadata & all 12 shared announcer stings
  assert.equal(QUIZ_AUDIO_VOICE.id, 'S0ypc51SmsvcKXTWvjqJ');
  assert.equal(QUIZ_AUDIO_VOICE.modelId, 'eleven_v4');
  assert.match(QUIZ_AUDIO_BASE_URL, /^https:\/\/models\.wowcosmos\.com\/quiz-audio$/);

  for (const key of Object.keys(QUIZ_SHARED_AUDIO_LINES)) {
    assert.ok(QUIZ_AUDIO_SHARED_FILES[key], `shared audio clip "${key}" is present in manifest`);
    const url = resolveSharedQuizAudioUrl(key);
    assert.equal(url, `${QUIZ_AUDIO_BASE_URL}/shared/${key}.mp3`);
  }

  for (const variant of QUIZ_VARIANT_LIST) {
    const qKey = sharedQuizAudioKeyForVariant(variant.id);
    assert.ok(resolveSharedQuizAudioUrl(qKey), `variant "${variant.id}" resolves a "Who's that ...?!" audio URL`);
  }

  // 100% coverage for Raid Bosses, World Bosses, Heroes, and Tier 1-2 (Easy/Medium) Battle Pets
  const wbJson = JSON.parse(await readFile(new URL('../data/catalog-shards/world-bosses.json', import.meta.url), 'utf8'));
  const wbPool = buildWorldBossPool(wbJson.entries);
  const petsJson = JSON.parse(await readFile(new URL('../data/catalog-shards/pets.json', import.meta.url), 'utf8'));
  const petsT1T2 = buildBattlePetPool(petsJson.entries).filter((p) => p.tier <= 2);
  assert.ok(QUIZ_AUDIO_NAME_SLUGS.length >= 880, `expected 880+ recorded name clips, got ${QUIZ_AUDIO_NAME_SLUGS.length}`);

  for (const [label, pool] of [
    ['raid-boss', ALL_RAID_BOSSES],
    ['world-boss', wbPool],
    ['hero', ALL_HEROES],
    ['battle-pet-t1-t2', petsT1T2],
  ]) {
    for (const item of pool) {
      assert.ok(
        hasRecordedQuizNameAudio(item.name),
        `${label} "${item.name}" (slug: ${quizAudioSlugForName(item.name)}) has recorded announcer audio`,
      );
      const url = resolveQuizNameAudioUrl(item.name);
      assert.match(url, /^https:\/\/models\.wowcosmos\.com\/quiz-audio\/names\/[a-z0-9-]+\.mp3$/);
    }
  }

  // Unrecorded obscure names gracefully return null (no 404 fetches)
  assert.equal(resolveQuizNameAudioUrl('Nonexistent Obscure Critter 9999'), null);

  // Silence-trimming bounds helper removes leading/trailing quiet padding
  const sampleRate = 1000;
  const samples = new Float32Array(1000);
  for (let i = 200; i < 700; i++) samples[i] = 0.5;
  const fakeBuffer = {
    numberOfChannels: 1,
    length: samples.length,
    sampleRate,
    duration: 1.0,
    getChannelData: () => samples,
  };
  const trimmed = trimAudioBufferBounds(fakeBuffer, { threshold: 0.05, padStartSec: 0.01, padEndSec: 0.02 });
  assert.ok(Math.abs(trimmed.offset - 0.19) < 0.005, `expected trimmed start ~0.19s, got ${trimmed.offset}`);
  assert.ok(Math.abs(trimmed.duration - 0.53) < 0.005, `expected trimmed duration ~0.53s, got ${trimmed.duration}`);

  // Voice announcer strictly respects mute state
  let muted = true;
  const announcer = createQuizVoiceAnnouncer({
    getAudioContext: () => null,
    isEnabled: () => !muted,
  });
  assert.equal(await announcer.announceQuestion('raid-boss'), false);
  assert.equal(await announcer.announceReveal('Ragnaros'), false);
  assert.equal(await announcer.announceVictory({ variantId: 'raid-boss', accuracy: 100, isNewBest: true }), false);

  // Rendered HTML includes unified Audio mute controls + Say It! replay pill
  const bqHtml = renderBossQuizPage('https://wowcosmos.com', 'en');
  assert.match(bqHtml, /data-sfx-toggle[^>]*aria-pressed="true"/);
  assert.match(bqHtml, /Audio On/);
  assert.match(bqHtml, /aria-label="Quiz audio"/);
  assert.match(bqHtml, /data-replay-voice/);
});

test('Warcraft random Raider Tag generator and zero-friction Hero + Summary Claim Tag UI work end-to-end', () => {
  // Legacy generic placeholders are detected cleanly; custom/Unicode tags are preserved
  assert.equal(isGenericCallsign(''), true);
  assert.equal(isGenericCallsign('Champion'), true);
  assert.equal(isGenericCallsign('  champion '), true);
  assert.equal(isGenericCallsign('Azeroth Explorer'), true);
  assert.equal(isGenericCallsign('Thrall'), false);
  assert.equal(isGenericCallsign('Mélisande'), false);

  // Random generator produces varied, crisp Warcraft tags within 24-char limit
  const generated = new Set();
  for (let i = 0; i < 40; i++) {
    const tag = generateWarcraftCallsign();
    assert.ok(tag.length >= 6 && tag.length <= 24, `expected valid tag length, got "${tag}"`);
    assert.equal(isGenericCallsign(tag), false, `generated tag "${tag}" must not be generic`);
    assert.match(tag, /^[A-Z][a-z]+[a-z]+\d{2}$/);
    generated.add(tag);
  }
  assert.ok(generated.size >= 30, `expected high uniqueness across 40 generated tags, got ${generated.size}`);

  // Rendered HTML exposes Hero Raider Tag input, dice reroll buttons, and semantic post-game claim form
  const bqHtml = renderBossQuizPage('https://wowcosmos.com', 'en');
  assert.match(bqHtml, /id="bq-hero-callsign-input"[^>]*autocomplete="nickname"/);
  assert.match(bqHtml, /data-reroll-callsign/);
  assert.match(bqHtml, /<form[^>]*data-claim-tag-form/);
  assert.match(bqHtml, /for="bq-summary-callsign-input"/);
  assert.match(bqHtml, /id="bq-summary-callsign-input"[^>]*autocorrect="off"/);
  assert.match(bqHtml, /type="submit"[^>]*data-claim-tag-submit/);
  assert.match(bqHtml, /data-claim-tag-status[^>]*role="status"/);
});

test('boss quiz renders mystery 3D silhouette directly in WebGL (Safari-safe, no CSS brightness(0) on canvas)', async () => {
  const [viewerSrc, quizSrc, quizCss] = await Promise.all([
    readFile(new URL('../src/boss-viewer-3d.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/boss-quiz.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/boss-quiz.css', import.meta.url), 'utf8'),
  ]);

  // WebGL shader + fallback + public API
  assert.match(viewerSrc, /uniform float uSilhouette;/);
  assert.match(viewerSrc, /function setSilhouette\(/);
  assert.match(viewerSrc, /setSilhouette,/);
  assert.match(viewerSrc, /applySilhouetteVisuals/);

  // Boss quiz enables silhouette on init + mystery round and animates reveal off
  assert.match(quizSrc, /silhouette:\s*true/);
  assert.match(quizSrc, /setSilhouette\(true,\s*\{\s*animate:\s*false\s*\}\)/);
  assert.match(quizSrc, /setSilhouette\(false,\s*\{\s*animate:\s*true/);

  // Must not rely on Safari-broken CSS brightness(0) directly on WebGL <canvas>
  assert.doesNotMatch(quizCss, /\.bq-model-host\s+canvas\s*\{[^}]*brightness\(0\)/);
  assert.doesNotMatch(quizCss, /\.bq-stage\[data-phase="mystery"\]\s+\.bq-model-host\s+canvas\s*\{/);
});
