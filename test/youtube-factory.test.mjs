import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildVideoMetadata,
  generateVideoQueue,
  pickThemeForItem,
} from '../scripts/youtube/lib/catalog.mjs';
import {
  CHANNEL_HANDLE,
  EXPECTED_CHANNEL_ID,
  GAME_URL,
  THEMES_DIR,
} from '../scripts/youtube/lib/paths.mjs';
import { decodeBossChallengeParams } from '../src/boss-quiz-logic.js';
import { hasRecordedQuizNameAudio } from '../src/boss-quiz-audio.js';
import { buildRoundChapters, withRoundChapters } from '../scripts/youtube/lib/chapters.mjs';
import { buildLoreVideos } from '../scripts/youtube/lib/lore-catalog.mjs';
import { LEAD_MS, SLOT_MS, planReleaseSlots } from '../scripts/youtube/lib/release-calendar.mjs';

test('the release calendar alternates formats, skips occupied slots and separates related videos', () => {
  const start = Date.parse('2026-12-12T12:00:00Z');
  const items = buildLoreVideos();
  const plan = planReleaseSlots(items, { start, end: start + 9 * SLOT_MS, now: start - LEAD_MS });
  assert.equal(plan.length, 9);
  assert.equal(new Set(plan.map(slot => slot.id)).size, plan.length);
  for (const [index, slot] of plan.entries()) {
    assert.equal(Date.parse(slot.publishAt), start + index * SLOT_MS);
    assert.equal(slot.isShort, index % 2 === 0);
    if (index) {
      const preceding = items.find(item => item.id === plan[index - 1].id);
      const current = items.find(item => item.id === slot.id);
      if (preceding.source.tourId) assert.notEqual(current.source.tourId, preceding.source.tourId);
    }
  }
  const first = items.find(item => item.id === plan[0].id);
  first.status = 'uploaded';
  first.scheduledPublishAt = plan[0].publishAt;
  const retry = planReleaseSlots(items, { start, end: start + 9 * SLOT_MS, now: start - LEAD_MS, limit: 2 });
  assert.equal(retry.length, 2);
  assert.equal(Date.parse(retry[0].publishAt), start + SLOT_MS);
  assert.ok(retry.every(slot => slot.id !== first.id));
});

test('chapters follow the filmed round boundaries without revealing answers', () => {
  const rounds = [0, 30, 60, 90, 120].map((startSec) => ({ startSec, name: 'Hidden boss' }));
  const chapters = buildRoundChapters(rounds, 159.67);
  assert.deepEqual(chapters, [
    '00:00 Round 1', '00:30 Round 2', '01:00 Round 3', '01:30 Round 4', '02:00 Round 5',
  ]);
  assert.deepEqual(buildRoundChapters(rounds.slice(0, 2), 50), []);
  assert.deepEqual(buildRoundChapters(rounds, 129.9), []);
  assert.deepEqual(buildRoundChapters([{ startSec: 0 }, { startSec: 8.8 }, { startSec: 17.6 }], 35), []);
  const revealRounds = [0, 35, 70, 105, 140].map((startSec) => ({ startSec, revealSec: startSec + 25 }));
  const reveals = buildRoundChapters(revealRounds, 184.67, { includeReveals: true });
  assert.deepEqual(reveals, [
    '00:00 Round 1', '00:25 Round 1 Reveal',
    '00:35 Round 2', '01:00 Round 2 Reveal',
    '01:10 Round 3', '01:35 Round 3 Reveal',
    '01:45 Round 4', '02:10 Round 4 Reveal',
    '02:20 Round 5', '02:45 Round 5 Reveal',
  ]);
  assert.deepEqual(buildRoundChapters(rounds, 159.67, { includeReveals: true }), []);

  const description = withRoundChapters('Play the quiz', chapters);
  assert.equal(description, `Play the quiz\n\nChapters\n${chapters.join('\n')}`);
  assert.equal(withRoundChapters(description, chapters), description);
});

test('YouTube Factory queue generates diverse Shorts & 16:9 videos across all variants and difficulties with valid playable links', () => {
  const queue = generateVideoQueue({
    singleShortsCount: 24,
    gauntletShortsCount: 8,
    dailyVideosCount: 4,
    rankedVideosCount: 4,
    includeTrailer: false,
  });

  assert.equal(queue.channelHandle, CHANNEL_HANDLE);
  assert.equal(queue.channelId, EXPECTED_CHANNEL_ID);
  assert.equal(queue.gameUrl, GAME_URL);
  assert.equal(queue.items.length, 40);

  const seenIds = new Set();
  const seenSingleTargets = new Set();
  const variants = new Set();
  const difficulties = new Set();
  const formats = new Set();

  for (const item of queue.items) {
    assert.ok(!seenIds.has(item.id), `Duplicate queue id: ${item.id}`);
    seenIds.add(item.id);
    variants.add(item.variant);
    difficulties.add(item.difficulty);
    formats.add(item.format);

    // Theme audio file must exist on disk
    assert.ok(fs.existsSync(path.join(THEMES_DIR, item.theme)), `Missing theme file: ${item.theme}`);

    // Every round must have a recorded Kai announcer audio clip
    assert.ok(item.rounds.length >= 1);
    for (const r of item.rounds) {
      assert.ok(hasRecordedQuizNameAudio(r.name), `Missing announcer audio for ${r.name}`);
    }

    if (item.format === 'short-single') {
      const targetKey = `${item.variant}:${item.rounds[0].id}`;
      assert.ok(!seenSingleTargets.has(targetKey), `Duplicate single Short target: ${targetKey}`);
      seenSingleTargets.add(targetKey);
      assert.equal(item.aspect, '9:16');
      assert.ok(item.meta.title.includes('#Shorts'));
    }

    // Playable URLs & deterministic Challenge URL must round-trip cleanly
    assert.equal(item.meta.playUrl, 'https://wowcosmos.com/boss-quiz/');
    assert.ok(item.meta.description.includes('https://wowcosmos.com/boss-quiz/'));
    assert.ok(item.meta.title.length <= 100, `Title too long (${item.meta.title.length}): ${item.meta.title}`);

    const decoded = decodeBossChallengeParams(item.meta.challengeUrl);
    assert.ok(decoded, `Invalid challengeUrl: ${item.meta.challengeUrl}`);
    assert.equal(decoded.seed, item.seed);
    assert.equal(decoded.variant, item.variant);
    assert.equal(decoded.difficulty, item.difficulty);
  }

  assert.equal(variants.size, 4, 'Should cover all 4 variants');
  assert.ok(difficulties.has('easy') && difficulties.has('medium') && difficulties.has('hard'), 'Should cover progressive difficulties');
  assert.deepEqual([...formats].sort(), ['short-gauntlet', 'short-single', 'video-daily', 'video-ranked']);
});

test('pickThemeForItem resolves raid-specific and expansion-specific audio themes', () => {
  assert.equal(pickThemeForItem({ raidId: 'black-temple', expansion: 'burning-crusade' }, 'raid-boss'), 'raid-black-temple.mp3');
  assert.equal(pickThemeForItem({ raidId: 'icecrown-citadel', expansion: 'wrath' }, 'raid-boss'), 'raid-icecrown-citadel.mp3');
  assert.equal(pickThemeForItem({ slug: 'arthas-lich-king', expansion: 'wrath' }, 'hero'), 'arthas-menethil.mp3');
});

test('buildVideoMetadata enforces YouTube title and tag limits', () => {
  const meta = buildVideoMetadata({
    id: 'test-1',
    format: 'video-ranked',
    variant: 'raid-boss',
    difficulty: 'insane',
    mode: 'ranked',
    seed: 999,
    episodeNumber: 1,
    rounds: [
      { id: '1590', name: 'Illidan Stormrage', expansionLabel: 'The Burning Crusade', modelPath: '/models/illidan-stormrage/' },
    ],
  });
  assert.ok(meta.title.length <= 100);
  const tagBudget = meta.tags.reduce((acc, t) => acc + t.length + 2, 0);
  assert.ok(tagBudget <= 480);
});
