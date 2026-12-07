import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_BUCKET_ENTRIES,
  createMemoryKv,
  handleLeaderboardRequest,
  sanitizeCallsign,
} from '../server/leaderboard-api.js';
import worker from '../server/worker.js';
import {
  fetchGlobalLeaderboard,
  getOrCreateClientId,
  shareOrCopyScore,
  shareScoreText,
  submitGlobalScore,
} from '../src/leaderboard-client.js';

function makeGet(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return new Request(`https://wowcosmos.com/api/leaderboard${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  });
}

function makePost(body) {
  return new Request('https://wowcosmos.com/api/leaderboard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

test('GET and POST round-trip for boss-quiz across daily, variant alltime, and global alltime buckets', async () => {
  const kv = createMemoryKv();
  const env = { LEADERBOARD: kv };
  const fixedNow = new Date('2026-12-07T12:00:00.000Z');

  // Empty GET returns 200 with Cache-Control: no-store
  const emptyRes = await handleLeaderboardRequest(
    makeGet({ game: 'boss-quiz', variant: 'raid-boss', mode: 'daily', dateKey: '2026-12-07' }),
    env,
    { now: fixedNow },
  );
  assert.equal(emptyRes.status, 200);
  assert.equal(emptyRes.headers.get('Cache-Control'), 'no-store');
  const emptyBody = await emptyRes.json();
  assert.deepEqual(emptyBody, {
    ok: true,
    entries: [],
    total: 0,
    scope: 'lb:boss-quiz:daily:raid-boss:2026-12-07',
  });

  // POST a daily raid-boss score
  const postRes = await handleLeaderboardRequest(
    makePost({
      game: 'boss-quiz',
      callsign: 'Thrall',
      variant: 'raid-boss',
      mode: 'daily',
      difficulty: 'hard',
      score: 14250,
      maxScore: 16500,
      accuracy: 90,
      bestStreak: 7,
      rankTitle: 'Cutting Edge Legend',
      dateKey: '2026-12-07',
      clientId: 'player-thrall-0001',
    }),
    env,
    { now: fixedNow },
  );
  assert.equal(postRes.status, 200);
  const postBody = await postRes.json();
  assert.equal(postBody.ok, true);
  assert.equal(postBody.rank, 1);
  assert.equal(postBody.scope, 'lb:boss-quiz:daily:raid-boss:2026-12-07');
  assert.equal(postBody.entry.callsign, 'Thrall');
  assert.equal(postBody.entry.score, 14250);
  assert.equal(postBody.entry.isSelf, true);
  // Must not leak raw clientId
  assert.equal('clientId' in postBody.entry, false);

  // Verify daily bucket, variant alltime bucket, and global combined alltime bucket all received it
  const dailyGet = await (await handleLeaderboardRequest(
    makeGet({ game: 'boss-quiz', variant: 'raid-boss', mode: 'daily', dateKey: '2026-12-07', clientId: 'player-thrall-0001' }),
    env,
    { now: fixedNow },
  )).json();
  assert.equal(dailyGet.total, 1);
  assert.equal(dailyGet.entries[0].isSelf, true);

  const variantAllTime = await (await handleLeaderboardRequest(
    makeGet({ game: 'boss-quiz', variant: 'raid-boss', mode: 'all', clientId: 'someone-else-9999' }),
    env,
    { now: fixedNow },
  )).json();
  assert.equal(variantAllTime.scope, 'lb:boss-quiz:alltime:raid-boss');
  assert.equal(variantAllTime.total, 1);
  assert.equal(variantAllTime.entries[0].isSelf, false);

  const globalAllTime = await (await handleLeaderboardRequest(
    makeGet({ game: 'boss-quiz', variant: 'all', mode: 'all' }),
    env,
    { now: fixedNow },
  )).json();
  assert.equal(globalAllTime.scope, 'lb:boss-quiz:alltime:all');
  assert.equal(globalAllTime.total, 1);
});

test('GET and POST round-trip for wowguesser with 0.01 precision and daily/alltime buckets', async () => {
  const kv = createMemoryKv();
  const env = { LEADERBOARD: kv };
  const fixedNow = new Date('2026-12-07T15:30:00.000Z');

  const postRes = await handleLeaderboardRequest(
    makePost({
      game: 'wowguesser',
      callsign: 'Brann Scout',
      variant: 'all',
      mode: 'daily',
      difficulty: 'mythic',
      score: 742.85,
      maxScore: 750,
      accuracy: 99.05,
      bestStreak: 4,
      rankTitle: 'Grand Astrolabe Cartographer',
      dateKey: '2026-12-07',
      clientId: 'wg-client-1234',
    }),
    env,
    { now: fixedNow },
  );
  const body = await postRes.json();
  assert.equal(body.ok, true);
  assert.equal(body.rank, 1);
  assert.equal(body.scope, 'lb:wowguesser:daily:2026-12-07');
  assert.equal(body.entry.score, 742.85);

  const allTime = await (await handleLeaderboardRequest(
    makeGet({ game: 'wowguesser', mode: 'all' }),
    env,
    { now: fixedNow },
  )).json();
  assert.equal(allTime.scope, 'lb:wowguesser:alltime');
  assert.equal(allTime.entries.length, 1);
  assert.equal(allTime.entries[0].score, 742.85);
});

test('dedupe/upsert keeps highest score per player+mode+difficulty+variant and caps buckets at 50', async () => {
  const kv = createMemoryKv();
  const env = { LEADERBOARD: kv };

  // First submission
  const first = await (await handleLeaderboardRequest(
    makePost({
      game: 'boss-quiz',
      callsign: 'Jaina',
      variant: 'hero',
      mode: 'ranked',
      difficulty: 'hard',
      score: 12000,
      accuracy: 80,
      bestStreak: 4,
      clientId: 'client-jaina-01',
    }),
    env,
    { now: new Date('2026-12-07T10:00:00Z') },
  )).json();
  assert.equal(first.entries.length, 1);
  assert.equal(first.entry.score, 12000);
  assert.equal(first.improved, true);

  // Lower score from same player+bucket must NOT downgrade or duplicate
  const lower = await (await handleLeaderboardRequest(
    makePost({
      game: 'boss-quiz',
      callsign: 'Jaina',
      variant: 'hero',
      mode: 'ranked',
      difficulty: 'hard',
      score: 8500,
      accuracy: 60,
      bestStreak: 2,
      clientId: 'client-jaina-01',
    }),
    env,
    { now: new Date('2026-12-07T10:05:00Z') },
  )).json();
  assert.equal(lower.entries.length, 1);
  assert.equal(lower.entry.score, 12000);
  assert.equal(lower.improved, false);

  // Higher score from same player+bucket replaces cleanly
  const higher = await (await handleLeaderboardRequest(
    makePost({
      game: 'boss-quiz',
      callsign: 'Lady Jaina',
      variant: 'hero',
      mode: 'ranked',
      difficulty: 'hard',
      score: 15400,
      accuracy: 95,
      bestStreak: 8,
      clientId: 'client-jaina-01',
    }),
    env,
    { now: new Date('2026-12-07T10:10:00Z') },
  )).json();
  assert.equal(higher.entries.length, 1);
  assert.equal(higher.entry.score, 15400);
  assert.equal(higher.entry.callsign, 'Lady Jaina');
  assert.equal(higher.improved, true);

  // Different difficulty creates a separate row for the same player
  const diffMode = await (await handleLeaderboardRequest(
    makePost({
      game: 'boss-quiz',
      callsign: 'Lady Jaina',
      variant: 'hero',
      mode: 'ranked',
      difficulty: 'insane',
      score: 18000,
      accuracy: 90,
      bestStreak: 6,
      clientId: 'client-jaina-01',
    }),
    env,
    { now: new Date('2026-12-07T10:15:00Z') },
  )).json();
  assert.equal(diffMode.entries.length, 2);

  // 55 distinct players -> trimmed cleanly to top 50
  const kv50 = createMemoryKv();
  for (let i = 1; i <= 55; i += 1) {
    await handleLeaderboardRequest(
      makePost({
        game: 'wowguesser',
        callsign: `Explorer ${i}`,
        mode: 'classic',
        difficulty: 'normal',
        score: i * 10,
        clientId: `distinct-player-${i}`,
      }),
      { LEADERBOARD: kv50 },
      { now: new Date(`2026-12-07T10:${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}Z`) },
    );
  }
  const top50 = await (await handleLeaderboardRequest(
    makeGet({ game: 'wowguesser', mode: 'all', limit: '50' }),
    { LEADERBOARD: kv50 },
  )).json();
  assert.equal(top50.total, MAX_BUCKET_ENTRIES);
  assert.equal(top50.entries.length, 50);
  assert.equal(top50.entries[0].score, 550);
  assert.equal(top50.entries[49].score, 60);
});

test('sorting enforces score desc, accuracy desc, bestStreak desc, then earlier submittedAt', async () => {
  const kv = createMemoryKv();
  const env = { LEADERBOARD: kv };

  const submissions = [
    { callsign: 'LateTie', score: 10000, accuracy: 90, bestStreak: 5, t: '2026-12-07T12:05:00Z', cid: 'c-late' },
    { callsign: 'EarlyTie', score: 10000, accuracy: 90, bestStreak: 5, t: '2026-12-07T12:01:00Z', cid: 'c-early' },
    { callsign: 'BetterStreak', score: 10000, accuracy: 90, bestStreak: 8, t: '2026-12-07T12:09:00Z', cid: 'c-streak' },
    { callsign: 'BetterAcc', score: 10000, accuracy: 100, bestStreak: 3, t: '2026-12-07T12:12:00Z', cid: 'c-acc' },
    { callsign: 'TopScore', score: 11000, accuracy: 70, bestStreak: 2, t: '2026-12-07T12:15:00Z', cid: 'c-top' },
  ];

  for (const s of submissions) {
    await handleLeaderboardRequest(
      makePost({
        game: 'boss-quiz',
        callsign: s.callsign,
        variant: 'world-boss',
        mode: 'ranked',
        difficulty: 'medium',
        score: s.score,
        accuracy: s.accuracy,
        bestStreak: s.bestStreak,
        clientId: s.cid,
      }),
      env,
      { now: new Date(s.t) },
    );
  }

  const res = await (await handleLeaderboardRequest(
    makeGet({ game: 'boss-quiz', variant: 'world-boss', mode: 'ranked', limit: '10' }),
    env,
  )).json();

  assert.deepEqual(
    res.entries.map(e => e.callsign),
    ['TopScore', 'BetterAcc', 'BetterStreak', 'EarlyTie', 'LateTie'],
  );
});

test('strict score-cap validation and invalid input rejection', async () => {
  const env = { LEADERBOARD: createMemoryKv() };

  // boss-quiz daily/ranked capped at 30000
  const overRanked = await handleLeaderboardRequest(
    makePost({ game: 'boss-quiz', mode: 'ranked', variant: 'raid-boss', difficulty: 'insane', score: 30001 }),
    env,
  );
  assert.equal(overRanked.status, 400);

  const exactRanked = await handleLeaderboardRequest(
    makePost({ game: 'boss-quiz', mode: 'ranked', variant: 'raid-boss', difficulty: 'insane', score: 30000 }),
    env,
  );
  assert.equal(exactRanked.status, 200);

  // boss-quiz endless capped at 100000
  const overEndless = await handleLeaderboardRequest(
    makePost({ game: 'boss-quiz', mode: 'endless', variant: 'raid-boss', difficulty: 'insane', score: 100001 }),
    env,
  );
  assert.equal(overEndless.status, 400);

  const exactEndless = await handleLeaderboardRequest(
    makePost({ game: 'boss-quiz', mode: 'endless', variant: 'raid-boss', difficulty: 'insane', score: 100000 }),
    env,
  );
  assert.equal(exactEndless.status, 200);

  // wowguesser capped at 50000
  const overWg = await handleLeaderboardRequest(
    makePost({ game: 'wowguesser', mode: 'streak', difficulty: 'mythic', score: 50000.01 }),
    env,
  );
  assert.equal(overWg.status, 400);

  const exactWg = await handleLeaderboardRequest(
    makePost({ game: 'wowguesser', mode: 'streak', difficulty: 'mythic', score: 50000 }),
    env,
  );
  assert.equal(exactWg.status, 200);

  // Negative, NaN, invalid game, invalid JSON, unsupported HTTP method
  assert.equal((await handleLeaderboardRequest(makePost({ game: 'wowguesser', score: -5 }), env)).status, 400);
  assert.equal((await handleLeaderboardRequest(makePost({ game: 'wowguesser', score: 'nope' }), env)).status, 400);
  assert.equal((await handleLeaderboardRequest(makePost({ game: 'unknown-game', score: 100 }), env)).status, 400);
  assert.equal((await handleLeaderboardRequest(makePost('{broken-json'), env)).status, 400);
  assert.equal((await handleLeaderboardRequest(makeGet({ game: 'invalid' }), env)).status, 400);
  assert.equal(
    (await handleLeaderboardRequest(new Request('https://wowcosmos.com/api/leaderboard', { method: 'DELETE' }), env)).status,
    405,
  );
});

test('callsign sanitization strips HTML, scripts, control chars, caps at 24 chars, and falls back cleanly', async () => {
  assert.equal(sanitizeCallsign('<script>alert(1)</script>'), 'Azeroth Explorer');
  assert.equal(sanitizeCallsign('  <b>Sylvanas</b>\u0000\u0007\n  '), 'Sylvanas');
  assert.equal(sanitizeCallsign('   '), 'Azeroth Explorer');
  assert.equal(sanitizeCallsign('A'.repeat(40)), 'A'.repeat(24));

  const env = { LEADERBOARD: createMemoryKv() };
  const res = await (await handleLeaderboardRequest(
    makePost({
      game: 'boss-quiz',
      callsign: '<img src=x onerror=alert(1)>Illidan\x07StormrageTheBetrayer',
      variant: 'raid-boss',
      mode: 'ranked',
      difficulty: 'hard',
      score: 9500,
      rankTitle: '<i>Champion</i> of <b>Azeroth</b>',
    }),
    env,
  )).json();

  assert.equal(res.ok, true);
  assert.equal(res.entry.callsign, 'IllidanStormrageTheBetra');
  assert.equal(res.entry.callsign.length, 24);
  assert.equal(res.entry.rankTitle, 'Champion of Azeroth');
});

test('missing KV binding returns graceful 200 offline response and worker routes /api/leaderboard before ASSETS', async () => {
  const offlineGet = await handleLeaderboardRequest(makeGet({ game: 'boss-quiz' }), {});
  assert.equal(offlineGet.status, 200);
  assert.deepEqual(await offlineGet.json(), {
    ok: false,
    offline: true,
    entries: [],
    total: 0,
    scope: 'offline',
  });

  const offlinePost = await handleLeaderboardRequest(
    makePost({ game: 'wowguesser', score: 500 }),
    {},
  );
  assert.equal(offlinePost.status, 200);
  assert.equal((await offlinePost.json()).offline, true);

  // Worker must handle /api/leaderboard directly without touching env.ASSETS
  let assetsCalled = false;
  const kv = createMemoryKv();
  const workerRes = await worker.fetch(
    makeGet({ game: 'wowguesser', mode: 'all' }),
    {
      LEADERBOARD: kv,
      ASSETS: {
        fetch() {
          assetsCalled = true;
          throw new Error('ASSETS.fetch should not be called for /api/leaderboard');
        },
      },
    },
  );
  assert.equal(assetsCalled, false);
  assert.equal(workerRes.status, 200);
  const workerData = await workerRes.json();
  assert.equal(workerData.ok, true);
  assert.equal(workerData.scope, 'lb:wowguesser:alltime');
});

test('leaderboard-client exports getOrCreateClientId, fetchGlobalLeaderboard, submitGlobalScore, and shareScoreText/shareOrCopyScore', async () => {
  assert.equal(shareOrCopyScore, shareScoreText);

  const id1 = getOrCreateClientId();
  const id2 = getOrCreateClientId();
  assert.ok(typeof id1 === 'string' && id1.length >= 8);
  assert.equal(id1, id2);

  // Mock fetch wired directly to handleLeaderboardRequest
  const kv = createMemoryKv();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const reqUrl = typeof input === 'string' && input.startsWith('/')
      ? `https://wowcosmos.com${input}`
      : String(input);
    return handleLeaderboardRequest(new Request(reqUrl, init), { LEADERBOARD: kv });
  };

  try {
    const submitted = await submitGlobalScore({
      game: 'wowguesser',
      callsign: 'Khadgar',
      mode: 'daily',
      difficulty: 'heroic',
      score: 699.5,
      maxScore: 750,
      dateKey: '2026-12-07',
    });
    assert.equal(submitted.ok, true);
    assert.equal(submitted.rank, 1);
    assert.equal(submitted.entries[0].callsign, 'Khadgar');

    const fetched = await fetchGlobalLeaderboard({
      game: 'wowguesser',
      mode: 'daily',
      dateKey: '2026-12-07',
    });
    assert.equal(fetched.ok, true);
    assert.equal(fetched.entries.length, 1);
    assert.equal(fetched.entries[0].isSelf, true);

    // Network failure never throws
    globalThis.fetch = async () => {
      throw new Error('ECONNREFUSED');
    };
    const failedFetch = await fetchGlobalLeaderboard({ game: 'boss-quiz' });
    assert.equal(failedFetch.ok, false);
    assert.equal(failedFetch.offline, true);
    assert.deepEqual(failedFetch.entries, []);

    const failedSubmit = await submitGlobalScore({ game: 'boss-quiz', score: 100 });
    assert.equal(failedSubmit.ok, false);
    assert.equal(failedSubmit.offline, true);
  } finally {
    globalThis.fetch = originalFetch;
  }

  // Verify shareScoreText native share + clipboard fallback
  const navDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  try {
    let sharedPayload = null;
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        share: async (data) => { sharedPayload = data; },
      },
    });
    const sharedRes = await shareScoreText({
      title: 'WoWGuesser',
      text: 'I scored 700/750!',
      url: 'https://wowcosmos.com/play/',
      preferNativeShare: true,
    });
    assert.equal(sharedRes, 'shared');
    assert.equal(sharedPayload.title, 'WoWGuesser');
    assert.equal(sharedPayload.url, 'https://wowcosmos.com/play/');

    let copiedText = '';
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        clipboard: {
          writeText: async (text) => { copiedText = text; },
        },
      },
    });
    const copiedRes = await shareScoreText({
      title: 'WoWGuesser',
      text: 'I scored 700/750!',
      url: 'https://wowcosmos.com/play/',
    });
    assert.equal(copiedRes, 'copied');
    assert.match(copiedText, /I scored 700\/750!/);
    assert.match(copiedText, /https:\/\/wowcosmos\.com\/play\//);
  } finally {
    if (navDesc) Object.defineProperty(globalThis, 'navigator', navDesc);
    else delete globalThis.navigator;
  }
});
