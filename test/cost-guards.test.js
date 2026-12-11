import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { handleCascProxyRequest } from '../server/casc-proxy.js';
import {
  MAX_BUCKET_ENTRIES,
  createMemoryKv,
  handleLeaderboardRequest,
} from '../server/leaderboard-api.js';
import { handleSpaceMpRequest } from '../server/space-mp-room.js';
import { handleBossQuizPartyRequest, resetLocalPartyState } from '../server/boss-quiz-party.js';

function parseRunWorkerFirst(toml) {
  const match = toml.match(/run_worker_first\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(match, 'wrangler.toml must define run_worker_first');
  return [...match[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
}

test('wrangler.toml uses a strict dynamic allow-list so static HTML pages never invoke the Worker', () => {
  const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
  const rules = parseRunWorkerFirst(toml);

  assert.ok(!rules.includes('/*'), 'run_worker_first must not use catch-all "/*"');
  assert.ok(rules.length <= 100, `run_worker_first (${rules.length}) must stay within Cloudflare 100-rule limit`);
  assert.ok(rules.includes('/api/*'), 'API routes must run Worker');
  assert.ok(rules.includes('/og/model/*'), 'Dynamic model OG images must run Worker');
  assert.ok(rules.includes('/models/*'), 'Per-model dynamic routes must run Worker');
  assert.ok(rules.includes('!/models/embed*'), 'Model embeds should bypass Worker for $0 viral embedding');
  assert.ok(rules.includes('!/src/vendor/*'), 'Vendor bundles must bypass Worker');
  assert.ok(rules.includes('/src/audio-tours/*.mp3'), 'Audio MP3 range-seeking must run Worker');
});

test('space-mp-room never reads or writes LEADERBOARD KV during rooms list or relay sync', async () => {
  let kvReads = 0;
  let kvWrites = 0;
  const spyKv = {
    async get() {
      kvReads++;
      throw new Error('Space MP must not read LEADERBOARD KV');
    },
    async put() {
      kvWrites++;
      throw new Error('Space MP must not write LEADERBOARD KV');
    },
  };

  const roomsRes = await handleSpaceMpRequest(
    new Request('https://wowcosmos.com/api/space-mp/rooms'),
    { LEADERBOARD: spyKv },
  );
  assert.equal(roomsRes.status, 200);
  assert.equal(roomsRes.headers.get('Cache-Control'), 'public, max-age=5');

  const syncA = await handleSpaceMpRequest(
    new Request('https://wowcosmos.com/api/space-mp/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        room: 'cost-guard-arena',
        playerId: 'pilot-zero-kv-1',
        callsign: 'Romuul',
        shipId: 'the-vindicaar',
        state: { pos: [0, 0, 0], quat: [0, 0, 0, 1], vel: [0, 0, -10], hp: 1000, maxHp: 1000, shield: 1000, maxShield: 1000 },
      }),
    }),
    { LEADERBOARD: spyKv },
  );
  assert.equal(syncA.status, 200);
  assert.equal((await syncA.json()).ok, true);

  const syncB = await handleSpaceMpRequest(
    new Request('https://wowcosmos.com/api/space-mp/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        room: 'cost-guard-arena',
        playerId: 'pilot-zero-kv-2',
        callsign: 'Alleria',
        shipId: 'the-xenedar',
        state: { pos: [20, 0, -40], quat: [0, 0, 0, 1], vel: [0, 0, 20], hp: 1000, maxHp: 1000, shield: 1000, maxShield: 1000 },
      }),
    }),
    { LEADERBOARD: spyKv },
  );
  const syncBData = await syncB.json();
  assert.equal(syncBData.ok, true);
  assert.equal(syncBData.players.length, 1);
  assert.equal(syncBData.players[0].callsign, 'Romuul');

  const leaveRes = await handleSpaceMpRequest(
    new Request('https://wowcosmos.com/api/space-mp/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        room: 'cost-guard-arena',
        playerId: 'pilot-zero-kv-1',
        leave: true,
      }),
    }),
    { LEADERBOARD: spyKv },
  );
  assert.equal((await leaveRes.json()).left, true);

  assert.equal(kvReads, 0, 'Space MP should do 0 KV reads');
  assert.equal(kvWrites, 0, 'Space MP should do 0 KV writes');
});

test('leaderboard-api caches GET reads, skips no-op KV writes, sets TTL on daily keys, and survives KV write quota errors', async () => {
  const baseKv = createMemoryKv();
  let getCalls = 0;
  let putCalls = 0;
  const putOptionsSeen = new Map();
  let failPuts = false;

  const trackedKv = {
    async get(key, opts) {
      getCalls++;
      return baseKv.get(key, opts);
    },
    async put(key, value, opts) {
      putCalls++;
      putOptionsSeen.set(key, opts);
      if (failPuts) {
        throw new Error('KV put quota exceeded (1,000 writes/day)');
      }
      return baseKv.put(key, value);
    },
    async delete(key) {
      return baseKv.delete(key);
    },
  };

  const env = { LEADERBOARD: trackedKv };
  const fixedNow = new Date('2026-12-07T14:00:00Z');

  // 1. Repeated GETs hit KV only once thanks to 30s per-KV bucket cache
  await handleLeaderboardRequest(
    new Request('https://wowcosmos.com/api/leaderboard?game=wowguesser&mode=all'),
    env,
    { now: fixedNow },
  );
  await handleLeaderboardRequest(
    new Request('https://wowcosmos.com/api/leaderboard?game=wowguesser&mode=all'),
    env,
    { now: fixedNow },
  );
  await handleLeaderboardRequest(
    new Request('https://wowcosmos.com/api/leaderboard?game=wowguesser&mode=all'),
    env,
    { now: fixedNow },
  );
  assert.equal(getCalls, 1, 'repeated GETs within TTL should reuse cached bucket');

  // 2. First daily POST writes both daily (with expirationTtl) and alltime keys
  const post1 = await handleLeaderboardRequest(
    new Request('https://wowcosmos.com/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        game: 'wowguesser',
        mode: 'daily',
        difficulty: 'normal',
        callsign: 'Khadgar',
        score: 500,
        dateKey: '2026-12-07',
        clientId: 'cid-khadgar-1',
      }),
    }),
    env,
    { now: fixedNow },
  );
  assert.equal(post1.status, 200);
  assert.equal(putCalls, 2);
  assert.ok(putOptionsSeen.get('lb:wowguesser:daily:2026-12-07')?.expirationTtl >= 86400, 'daily key should set expirationTtl');
  assert.equal(putOptionsSeen.get('lb:wowguesser:alltime'), undefined, 'alltime key should not expire');

  // 3. Lower score from same player with same callsign performs 0 KV writes!
  const putsBeforeLower = putCalls;
  const postLower = await handleLeaderboardRequest(
    new Request('https://wowcosmos.com/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        game: 'wowguesser',
        mode: 'daily',
        difficulty: 'normal',
        callsign: 'Khadgar',
        score: 200,
        dateKey: '2026-12-07',
        clientId: 'cid-khadgar-1',
      }),
    }),
    env,
    { now: fixedNow },
  );
  assert.equal(postLower.status, 200);
  assert.equal((await postLower.json()).improved, false);
  assert.equal(putCalls, putsBeforeLower, 'non-improving submission with same callsign should do 0 KV writes');

  // 4. Fill bucket to 50 with high scores, then submit a score below #50 -> 0 KV writes!
  for (let i = 1; i <= MAX_BUCKET_ENTRIES; i++) {
    await handleLeaderboardRequest(
      new Request('https://wowcosmos.com/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game: 'space-sim',
          mode: 'sortie',
          difficulty: 'standard',
          callsign: `Ace ${i}`,
          score: 10000 + i * 100,
          clientId: `cid-ace-${i}`,
        }),
      }),
      env,
      { now: fixedNow },
    );
  }
  const putsBeforeMiss = putCalls;
  const belowTop50 = await handleLeaderboardRequest(
    new Request('https://wowcosmos.com/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        game: 'space-sim',
        mode: 'sortie',
        difficulty: 'standard',
        callsign: 'Rookie',
        score: 500,
        clientId: 'cid-rookie-miss',
      }),
    }),
    env,
    { now: fixedNow },
  );
  assert.equal(belowTop50.status, 200);
  const miss = await belowTop50.json();
  assert.equal(miss.rank, null);
  assert.equal(miss.improved, false);
  assert.equal(putCalls, putsBeforeMiss, 'submission that does not make top 50 should do 0 KV writes');

  // 5. Simulated KV write quota exhaustion returns graceful 200 instead of 500
  failPuts = true;
  const quotaRes = await handleLeaderboardRequest(
    new Request('https://wowcosmos.com/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        game: 'space-sim',
        mode: 'sortie',
        difficulty: 'standard',
        callsign: 'Top Gun',
        score: 99999,
        clientId: 'cid-top-gun',
      }),
    }),
    env,
    { now: fixedNow },
  );
  assert.equal(quotaRes.status, 200);
  const quotaJson = await quotaRes.json();
  assert.equal(quotaJson.ok, false);
  assert.equal(quotaJson.offline, true);
  assert.equal(quotaJson.rank, undefined);
  const afterQuota = await handleLeaderboardRequest(
    new Request('https://wowcosmos.com/api/leaderboard?game=space-sim'),
    env,
    { now: fixedNow },
  );
  const { entries, total } = await afterQuota.json();
  assert.equal(total, MAX_BUCKET_ENTRIES, 'previous scores should still be available');
  assert.ok(entries.every(entry => entry.callsign !== 'Top Gun'), 'failed score must not enter the read cache');
});

test('casc-proxy sets 30-day immutable Cache-Control headers for binary blobs', async () => {
  const res = await handleCascProxyRequest(
    new Request('https://wowcosmos.com/api/casc/775971'),
    {
      fetchImpl: async () => new Response(new Uint8Array([1, 2, 3, 4]), { status: 200 }),
    },
  );
  assert.equal(res.status, 200);
  const cc = res.headers.get('Cache-Control') || '';
  assert.match(cc, /max-age=2592000/);
  assert.match(cc, /s-maxage=2592000/);
  assert.match(cc, /immutable/);
});

test('boss-quiz-party uses Free-tier SQLite Durable Objects and never reads or writes LEADERBOARD KV', async () => {
  const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
  assert.match(toml, /class_name\s*=\s*"BossQuizPartyRoom"/);
  assert.match(toml, /class_name\s*=\s*"BossQuizPartyDirectory"/);
  assert.match(toml, /new_sqlite_classes\s*=\s*\[\s*"BossQuizPartyRoom",\s*"BossQuizPartyDirectory"\s*\]/);

  resetLocalPartyState();
  let kvCalls = 0;
  const spyKv = {
    async get() { kvCalls += 1; throw new Error('Party Mode must not read LEADERBOARD KV'); },
    async put() { kvCalls += 1; throw new Error('Party Mode must not write LEADERBOARD KV'); },
  };
  const createRes = await handleBossQuizPartyRequest(
    new Request('https://wowcosmos.com/api/boss-quiz-party/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hostName: 'CostGuard', visibility: 'public' }),
    }),
    { LEADERBOARD: spyKv },
  );
  assert.equal(createRes.status, 201);
  const roomsRes = await handleBossQuizPartyRequest(
    new Request('https://wowcosmos.com/api/boss-quiz-party/rooms'),
    { LEADERBOARD: spyKv },
  );
  assert.equal(roomsRes.status, 200);
  assert.equal(kvCalls, 0);
});
