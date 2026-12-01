import assert from 'node:assert/strict';
import test from 'node:test';
import { audioTours } from '../src/audio-tours-data.js';
import worker from '../server/worker.js';
import {
  buildOAuth1Header,
  composeRegionPost,
  composeTourPost,
  regionPool,
  runScheduledXPost,
  selectScheduledPost,
  slotKindForCron,
  tourPool,
  X_MAX_CHARS,
  X_TWEET_ENDPOINT,
  xWeightedLength,
} from '../server/x-poster.js';

test('twice-daily cron expressions map morning to region spotlight and evening to audio tour', () => {
  assert.equal(slotKindForCron('0 9 * * *'), 'region');
  assert.equal(slotKindForCron('0 18 * * *'), 'tour');
  assert.equal(slotKindForCron('', new Date('2026-12-01T09:00:00Z')), 'region');
  assert.equal(slotKindForCron('', new Date('2026-12-01T18:00:00Z')), 'tour');
});

test('all audio tour and region posts stay within X 280-char weighted limit with valid URLs and hashtags', () => {
  assert.equal(xWeightedLength('🗺️… https://wowcosmos.com/tours/'), 28);
  const tours = tourPool();
  assert.equal(tours.length, audioTours.length);
  for (const tour of tours) {
    for (let variant = 0; variant < 4; variant++) {
      const post = composeTourPost(tour, 'https://wowcosmos.com', variant);
      assert.ok(post.weightedLength <= X_MAX_CHARS, `tour ${tour.id} exceeded 280 chars: ${post.weightedLength}`);
      assert.equal(post.weightedLength, xWeightedLength(post.text));
      assert.ok(post.url.startsWith('https://wowcosmos.com/tours/'));
      assert.ok(post.hashtags.includes('#WorldOfWarcraft'));
      assert.ok(post.hashtags.includes('#AudioTour'));
      assert.ok(post.hashtags.length >= 3 && post.hashtags.length <= 4);
    }
  }

  const regions = regionPool();
  assert.ok(regions.length > 50);
  for (const region of regions) {
    for (let variant = 0; variant < 4; variant++) {
      const post = composeRegionPost(region, 'https://wowcosmos.com', variant);
      assert.ok(post.weightedLength <= X_MAX_CHARS, `region ${region.key} exceeded 280 chars: ${post.weightedLength}`);
      assert.ok(post.url.startsWith('https://wowcosmos.com/'));
      assert.ok(post.hashtags.includes('#WorldOfWarcraft'));
      assert.ok(post.hashtags.length >= 2 && post.hashtags.length <= 4);
    }
  }
});

test('consecutive days rotate cleanly without immediate repeats', () => {
  const seenTours = new Set();
  const seenRegions = new Set();
  for (let day = 1; day <= 10; day++) {
    const date = new Date(Date.UTC(2026, 11, day));
    seenTours.add(selectScheduledPost({ kind: 'tour', date }).id);
    seenRegions.add(selectScheduledPost({ kind: 'region', date }).id);
  }
  assert.equal(seenTours.size, 10);
  assert.equal(seenRegions.size, 10);
});

test('OAuth 1.0a header and scheduled Worker poster handle dry-run, missing secrets, and live POST', async () => {
  const header = await buildOAuth1Header({
    method: 'POST',
    url: X_TWEET_ENDPOINT,
    apiKey: 'key123',
    apiSecret: 'secret456',
    accessToken: 'token789',
    accessTokenSecret: 'tokensecret000',
    timestamp: '1700000000',
    nonce: 'fixednonce',
  });
  assert.match(header, /^OAuth /);
  assert.ok(header.includes('oauth_consumer_key="key123"'));
  assert.ok(header.includes('oauth_signature_method="HMAC-SHA1"'));
  assert.ok(header.includes('oauth_signature="'));

  const skipped = await runScheduledXPost({
    cron: '0 18 * * *',
    date: new Date('2026-12-01T18:00:00Z'),
    env: {},
  });
  assert.equal(skipped.status, 'skipped-missing-credentials');
  assert.equal(skipped.post.kind, 'tour');

  let captured = null;
  const mockFetch = async (url, init) => {
    captured = { url, init };
    return new Response(JSON.stringify({ data: { id: '12345', text: JSON.parse(init.body).text } }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  const posted = await runScheduledXPost({
    cron: '0 9 * * *',
    date: new Date('2026-12-01T09:00:00Z'),
    env: {
      X_API_KEY: 'k',
      X_API_SECRET: 's',
      X_ACCESS_TOKEN: 't',
      X_ACCESS_TOKEN_SECRET: 'ts',
    },
    fetchImpl: mockFetch,
  });
  assert.equal(posted.status, 'posted');
  assert.equal(posted.post.kind, 'region');
  assert.equal(captured.url, X_TWEET_ENDPOINT);
  assert.equal(captured.init.method, 'POST');
  assert.match(captured.init.headers.Authorization, /^OAuth /);
  assert.equal(posted.response.data.id, '12345');

  // Verify Worker scheduled() export runs cleanly without throwing when credentials are absent
  await worker.scheduled({ cron: '0 18 * * *', scheduledTime: Date.UTC(2026, 11, 1, 18, 0, 0) }, {}, null);
});
