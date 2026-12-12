import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveGameShareOgMeta } from '../server/game-og.js';
import { decodeBossChallengeParams, encodeBossChallengeUrl } from '../src/boss-quiz-logic.js';
import { decodeChallengeParams, encodeChallengeUrl } from '../src/wowguesser-scoring.js';

test('Endless Boss Quiz challenge links keep the original mode, opponent score and preview', () => {
  const url = encodeBossChallengeUrl('https://wowcosmos.com', {
    mode: 'endless', seed: 32151, variant: 'hero', difficulty: 'hard',
    rivalScore: 27500, rivalName: 'Jaina', path: '/de/boss-quiz/',
  });
  assert.equal(decodeBossChallengeParams(url).mode, 'endless');
  assert.equal(decodeBossChallengeParams(url).rivalScore, 27500);
  const preview = resolveGameShareOgMeta(url);
  assert.equal(preview.shareUrl, url);
  assert.match(preview.description, /Endless Survival · Hard/);
});

test('unscored Streak Survival links have a Streak preview and replay the correct game mode', () => {
  const url = encodeChallengeUrl('https://wowcosmos.com', { mode: 'streak', seed: 22031, pool: 'classic' });
  assert.equal(decodeChallengeParams(url).mode, 'streak');
  assert.match(resolveGameShareOgMeta(url).description, /Streak Survival · Normal/);
});
