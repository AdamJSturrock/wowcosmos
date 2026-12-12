import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BossQuizPartyDirectory,
  BossQuizPartyRoom,
  PARTY_API_PREFIX,
  PARTY_MAX_PLAYERS_HARD_CAP,
  PartyRoomEngine,
  computePartyAwards,
  handleBossQuizPartyRequest,
  normalizePartyCode,
  resetLocalPartyState,
  sanitizePlayerName,
} from '../server/boss-quiz-party.js';
import { resolveGameShareOgMeta, rewriteGameShareOgHtml } from '../server/game-og.js';

import { createPartyClock, fetchPartyResponse, loadPartySession, savePartySession } from '../src/boss-quiz-party.js';

function postJson(path, body) {
  return new Request(`https://wowcosmos.com${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function getReq(path) {
  return new Request(`https://wowcosmos.com${path}`, { method: 'GET' });
}

test('a missing Battle Pets catalog keeps the party in the lobby and allows a retry', async (t) => {
  const engine = new PartyRoomEngine('PET99');
  const host = engine.createRoom({ hostName: 'Host', variant: 'battle-pet', totalRounds: 5 });
  const start = { action: 'start', hostToken: host.hostToken };
  const entries = Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`pet-${i}`, { name: `Critter ${i}` }]));
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({ entries }));
  fetchMock.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }));
  const failed = await engine.handleAction(start);
  assert.equal(failed.status, 503);
  assert.equal(engine.status, 'lobby');
  assert.equal(engine.matchNumber, 0);
  const retried = await engine.handleAction(start);
  assert.equal(retried.ok, true);
  assert.equal(retried.room.round.target.variant, 'battle-pet');
  assert.equal(engine.matchNumber, 1);
});

test('party answer recovery is idempotent and cannot submit a delayed vote to a rematch', async () => {
  const engine = new PartyRoomEngine('ACK99');
  const now = Date.now();
  const host = engine.createRoom({ hostName: 'Host', totalRounds: 5 }, now);
  engine.joinRoom({ name: 'Guest' }, now);
  const started = await engine.handleAction({ action: 'start', hostToken: host.hostToken }, now);
  const vote = {
    action: 'answer', playerId: host.playerId, token: host.token,
    matchNumber: started.room.matchNumber, roundIndex: 0, choiceId: started.room.round.choices[0].id,
  };
  const roundStart = engine.roundStartedAt;
  const stale = await engine.handleAction({ ...vote, matchNumber: vote.matchNumber - 1 }, roundStart + 10);
  assert.equal(stale.status, 409);
  assert.equal(engine.roundAnswers.size, 0);
  const first = await engine.handleAction(vote, roundStart + 100, { includeSnapshot: false });
  assert.equal(first.accepted, true);
  const retry = await engine.handleAction(vote, roundStart + 1300);
  assert.equal(retry.alreadyAnswered, true);
  assert.equal(retry.room.round.yourChoiceId, vote.choiceId);
  assert.equal(retry.answeredCount, 1);
  assert.equal(retry.activePlayerCount, 2);
  assert.equal(engine.roundAnswers.size, 1);
  assert.equal(engine.roundAnswers.get(host.playerId).elapsedMs, 100);
});

test('a slow catalog starts one match with a full timer and cannot revive a closed lobby', async (t) => {
  const now = Date.now();
  let elapsed = 0;
  t.mock.method(performance, 'now', () => elapsed);
  let finishLoading;
  const entries = Object.fromEntries(Array.from({ length: 5 }, (_, i) => [
    `worldboss-${i}`, { name: `Boss ${i}` },
  ]));
  const load = () => new Promise(resolve => { finishLoading = resolve; });
  const closed = new PartyRoomEngine('END12', { shardLoader: load });
  const firstHost = closed.createRoom({ variant: 'world-boss' }, now);
  const cancelled = closed.handleAction({ action: 'start', hostToken: firstHost.hostToken }, now);
  await closed.handleAction({ action: 'close', hostToken: firstHost.hostToken }, now + 300);
  finishLoading(null);
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }));
  assert.equal((await cancelled).ok, false);
  assert.equal(closed.status, 'closed');
  assert.equal(closed.matchNumber, 0);

  const engine = new PartyRoomEngine('SLO12', { shardLoader: load });
  const host = engine.createRoom({ variant: 'world-boss' }, now);
  const start = { action: 'start', hostToken: host.hostToken };
  const pending = engine.handleAction(start, now);
  assert.equal((await engine.handleAction(start, now + 1)).status, 409);
  assert.equal((await engine.handleAction({ action: 'updateSettings', hostToken: host.hostToken, variant: 'hero' }, now + 10)).status, 409);
  elapsed = 3200;
  finishLoading(entries);
  const match = await pending;
  assert.equal(match.ok, true);
  assert.equal(match.room.matchNumber, 1);
  assert.equal(match.room.round.startedAt, now + 3200);
  assert.equal(match.room.round.remainingMs, match.room.round.timerSec * 1000);
  assert.equal(match.room.settings.variant, 'world-boss');
  assert.equal(fetch.mock.callCount(), 1);
});

test('Next only advances the phase and round the host saw', async () => {
  const now = Date.now();
  const engine = new PartyRoomEngine('NXT12');
  const host = engine.createRoom({ totalRounds: 5, autoAdvanceSec: 6 }, now);
  await engine.handleAction({ action: 'start', hostToken: host.hostToken }, now);
  const next = { action: 'next', hostToken: host.hostToken, matchNumber: 1, roundIndex: 0 };
  const visibleQuestionNext = { ...next, expectedStatus: 'question' };
  const atDeadline = await engine.handleAction(visibleQuestionNext, engine.roundEndsAt);
  assert.equal(atDeadline.room.status, 'reveal');
  assert.equal(atDeadline.room.round.index, 0);
  const visibleRevealNext = { ...next, expectedStatus: 'reveal' };
  const atAutoAdvance = await engine.handleAction(visibleRevealNext, engine.revealEndsAt);
  assert.equal(atAutoAdvance.room.status, 'question');
  assert.equal(atAutoAdvance.room.round.index, 1);
  const duplicate = await engine.handleAction(visibleRevealNext, engine.roundStartedAt + 10);
  assert.equal(duplicate.room.status, 'question');
  const valid = await engine.handleAction({ ...next, expectedStatus: 'question', roundIndex: 1 }, engine.roundStartedAt + 20);
  assert.equal(valid.room.status, 'reveal');
});

test('party clock uses measured round trip and ignores slow or unsolicited samples', () => {
  let clientTime = 10000;
  const clock = createPartyClock(() => clientTime);
  clock.observe(2050, { sentAt: 9900, receivedAt: 10000 });
  assert.equal(clock.now(), 2100);
  clientTime += 200;
  clock.observe(2150, { sentAt: 9900, receivedAt: 10200 });
  clock.observe(2170);
  assert.equal(clock.now(), 2300);
});

test('party HTTP timeout aborts a response with stalled JSON', async (t) => {
  t.mock.method(globalThis, 'fetch', async (_url, { signal }) => ({
    ok: true,
    status: 200,
    json: () => new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true })),
  }));
  await assert.rejects(fetchPartyResponse('/rooms', {}, 20), { name: 'AbortError' });
});

test('session can be recovered in a fresh tab using the right room code and expires', (t) => {
  const makeStorage = () => {
    const data = new Map();
    return {
      get length() { return data.size; },
      key: (index) => [...data.keys()][index],
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, value),
      removeItem: (key) => data.delete(key),
    };
  };
  const window = { localStorage: makeStorage(), sessionStorage: makeStorage() };
  globalThis.window = window;
  t.after(() => { delete globalThis.window; });
  const now = Date.now();
  const session = { code: 'HOST2', playerId: 'existing-host', token: 'saved-token' };
  savePartySession(session, null, now);
  window.sessionStorage = makeStorage();
  assert.equal(loadPartySession('', now + 100), null);
  assert.equal(loadPartySession('OTHER', now + 100), null);
  assert.deepEqual(loadPartySession('HOST2', now + 100), session);
  assert.equal(loadPartySession('HOST2', now + 31 * 60000), null);
  savePartySession(session, null, now);
  savePartySession(null, session, now);
  assert.equal(loadPartySession('HOST2', now), null);
});

test('Party Mode never reads or writes LEADERBOARD KV across full create -> 100-player join -> play -> podium -> rematch lifecycle', async () => {
  resetLocalPartyState();
  let kvCalls = 0;
  const spyKv = {
    async get() { kvCalls += 1; throw new Error('Party Mode must NEVER read LEADERBOARD KV'); },
    async put() { kvCalls += 1; throw new Error('Party Mode must NEVER write LEADERBOARD KV'); },
    async delete() { kvCalls += 1; throw new Error('Party Mode must NEVER delete LEADERBOARD KV'); },
  };
  const env = { LEADERBOARD: spyKv };
  const t0 = Date.UTC(2026, 11, 7, 22, 0, 0);

  // 1. Create a public 100-player room
  const createRes = await handleBossQuizPartyRequest(
    postJson(`${PARTY_API_PREFIX}/rooms`, {
      hostName: 'AsmonRaid',
      roomName: 'Twitch Raid Break Quiz',
      visibility: 'public',
      variant: 'raid-boss',
      difficulty: 'medium',
      totalRounds: 5,
      maxPlayers: 100,
      hostPlays: true,
      allowLateSpectators: false,
      autoAdvanceSec: 0,
    }),
    env,
    { now: t0 },
  );
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.equal(created.ok, true);
  assert.ok(normalizePartyCode(created.code).length >= 4);
  const { code, hostToken, playerId: hostId } = created;

  // 2. Public lobby browser lists the new room and supports search/filter
  const listRes = await handleBossQuizPartyRequest(getReq(`${PARTY_API_PREFIX}/rooms?q=Twitch&variant=raid-boss`), env, { now: t0 + 100 });
  const listData = await listRes.json();
  assert.equal(listData.ok, true);
  assert.equal(listData.rooms.length, 1);
  assert.equal(listData.rooms[0].code, code);

  // 3. Join 99 more players (100 total!)
  const joiners = [];
  for (let i = 1; i <= 99; i += 1) {
    const jRes = await handleBossQuizPartyRequest(
      postJson(`${PARTY_API_PREFIX}/rooms/${code}/join`, { name: `Raider${i}` }),
      env,
      { now: t0 + 100 + i },
    );
    assert.equal(jRes.status, 200);
    const jData = await jRes.json();
    assert.equal(jData.ok, true);
    assert.equal(jData.role, 'player');
    joiners.push(jData);
  }

  // Verify room preview shows 100 players and rosterPreview is capped for scalable broadcasts
  const stateRes = await handleBossQuizPartyRequest(
    getReq(`${PARTY_API_PREFIX}/rooms/${code}/state?playerId=${encodeURIComponent(hostId)}&token=${encodeURIComponent(hostToken)}`),
    env,
    { now: t0 + 500 },
  );
  const stateData = await stateRes.json();
  assert.equal(stateData.room.playerCount, 100);
  assert.equal(stateData.room.rosterPreview.length, 60);
  assert.equal(stateData.room.rosterOverflow, 40);

  // 4. 101st player blocked when room is full & late spectators disabled
  const overflowRes = await handleBossQuizPartyRequest(
    postJson(`${PARTY_API_PREFIX}/rooms/${code}/join`, { name: 'LateRaider' }),
    env,
    { now: t0 + 600 },
  );
  assert.equal(overflowRes.status, 409);

  // 5. Start game (locks lobby, hides correct answer until reveal)
  const startRes = await handleBossQuizPartyRequest(
    postJson(`${PARTY_API_PREFIX}/rooms/${code}/action`, { action: 'start', hostToken }),
    env,
    { now: t0 + 1000 },
  );
  const started = await startRes.json();
  assert.equal(started.ok, true);
  assert.equal(started.room.status, 'question');
  assert.equal(started.room.locked, true);
  assert.equal(started.room.round.number, 1);
  assert.equal(started.room.round.choices.length, 4);
  assert.equal(started.room.round.reveal, undefined, 'correct answer must NEVER leak during question phase');

  // Late joiner rejected once game starts
  const lateRes = await handleBossQuizPartyRequest(
    postJson(`${PARTY_API_PREFIX}/rooms/${code}/join`, { name: 'TooLate' }),
    env,
    { now: t0 + 1100 },
  );
  assert.equal(lateRes.status, 403);

  // 6. Host & a few players submit answers, then host forces reveal -> leaderBanner present
  const choiceA = started.room.round.choices[0].id;
  await handleBossQuizPartyRequest(
    postJson(`${PARTY_API_PREFIX}/rooms/${code}/action`, {
      action: 'answer',
      playerId: hostId,
      token: hostToken,
      roundIndex: 0,
      choiceId: choiceA,
    }),
    env,
    { now: t0 + 2500 },
  );

  const revealRes = await handleBossQuizPartyRequest(
    postJson(`${PARTY_API_PREFIX}/rooms/${code}/action`, { action: 'next', hostToken }),
    env,
    { now: t0 + 5000 },
  );
  const revealed = await revealRes.json();
  assert.equal(revealed.room.status, 'reveal');
  assert.ok(revealed.room.round.reveal.correctChoiceId);
  assert.ok(revealed.room.round.reveal.leaderBanner.headline.length > 0);

  // 7. Rematch keeps the exact same room code & resets to lobby
  const rematchRes = await handleBossQuizPartyRequest(
    postJson(`${PARTY_API_PREFIX}/rooms/${code}/action`, { action: 'rematch', hostToken }),
    env,
    { now: t0 + 6000 },
  );
  const rematched = await rematchRes.json();
  assert.equal(rematched.room.code, code);
  assert.equal(rematched.room.status, 'lobby');
  assert.equal(rematched.room.locked, false);

  assert.equal(kvCalls, 0, 'Party Mode must execute 0 LEADERBOARD KV calls');
});

test('Private lobbies stay unlisted, Streamer-Safe Names auto-assign Warcraft tags, and Host can kick & spectate', async () => {
  resetLocalPartyState();
  const t0 = Date.UTC(2026, 11, 7, 22, 10, 0);

  const createRes = await handleBossQuizPartyRequest(
    postJson(`${PARTY_API_PREFIX}/rooms`, {
      hostName: 'StreamHost',
      visibility: 'private',
      hostPlays: false,
      streamerSafeNames: true,
      allowLateSpectators: true,
      maxPlayers: 250,
    }),
    {},
    { now: t0 },
  );
  const created = await createRes.json();
  assert.equal(created.role, 'spectator', 'hostPlays=false puts host in spectator role');
  const { code, hostToken } = created;

  // Private room must NOT appear in public browser
  const listRes = await handleBossQuizPartyRequest(getReq(`${PARTY_API_PREFIX}/rooms`), {}, { now: t0 + 50 });
  const listData = await listRes.json();
  assert.equal(listData.rooms.some((r) => r.code === code), false);

  // Joiner gets an auto-assigned Streamer-Safe Warcraft callsign instead of raw input
  const joinRes = await handleBossQuizPartyRequest(
    postJson(`${PARTY_API_PREFIX}/rooms/${code}/join`, { name: '<script>TrollName</script>' }),
    {},
    { now: t0 + 100 },
  );
  const joined = await joinRes.json();
  assert.equal(joined.ok, true);
  assert.match(joined.assignedName, /^[A-Z][a-z]+[A-Z][a-z]+#\d{2}$/);
  assert.equal(joined.assignedName.includes('Troll'), false);

  // Host kicks the player cleanly
  const kickRes = await handleBossQuizPartyRequest(
    postJson(`${PARTY_API_PREFIX}/rooms/${code}/action`, {
      action: 'kick',
      hostToken,
      targetPlayerId: joined.playerId,
    }),
    {},
    { now: t0 + 200 },
  );
  const kicked = await kickRes.json();
  assert.equal(kicked.room.playerCount, 0);

  // Joining after room starts with allowLateSpectators=true joins as spectator
  const p2Res = await handleBossQuizPartyRequest(
    postJson(`${PARTY_API_PREFIX}/rooms/${code}/join`, { name: 'Ignored' }),
    {},
    { now: t0 + 300 },
  );
  assert.equal((await p2Res.json()).role, 'player');
  await handleBossQuizPartyRequest(
    postJson(`${PARTY_API_PREFIX}/rooms/${code}/action`, { action: 'start', hostToken }),
    {},
    { now: t0 + 400 },
  );
  const lateSpecRes = await handleBossQuizPartyRequest(
    postJson(`${PARTY_API_PREFIX}/rooms/${code}/join`, { name: 'LateViewer' }),
    {},
    { now: t0 + 500 },
  );
  const lateSpec = await lateSpecRes.json();
  assert.equal(lateSpec.ok, true);
  assert.equal(lateSpec.role, 'spectator');
});

test('End-of-game Podium computes Gold/Silver/Bronze winners, round lead changes, and Mario Party Glory & Shame awards', async () => {
  const engine = new PartyRoomEngine('AWD99');
  const t0 = Date.UTC(2026, 11, 7, 22, 30, 0);
  const host = engine.createRoom({
    hostName: 'SpeedyThrall',
    totalRounds: 5,
    difficulty: 'medium',
    autoAdvanceSec: 0,
  }, t0);
  const snail = engine.joinRoom({ name: 'CarefulChromie' }, t0 + 10);
  const leeroy = engine.joinRoom({ name: 'LeeroyJenkins' }, t0 + 20);
  const afk = engine.joinRoom({ name: 'AfkMillhouse' }, t0 + 30);

  await engine.handleAction({ action: 'start', hostToken: host.hostToken }, t0 + 100);

  for (let r = 0; r < 5; r += 1) {
    const round = engine.rounds[r];
    const correctId = round.correctChoiceId;
    const wrongId = round.choices.find((c) => c.id !== correctId).id;
    const roundStart = engine.roundStartedAt;

    // SpeedyThrall: fast & 5/5 right
    await engine.handleAction({
      action: 'answer', playerId: host.playerId, token: host.token, roundIndex: r, choiceId: correctId,
    }, roundStart + 1800);

    // CarefulChromie: slow & 5/5 right (Galaxy Brain Snail!)
    await engine.handleAction({
      action: 'answer', playerId: snail.playerId, token: snail.token, roundIndex: r, choiceId: correctId,
    }, roundStart + 14500);

    // LeeroyJenkins: super fast & 0/5 right (Leeroy Jenkins Shame!)
    await engine.handleAction({
      action: 'answer', playerId: leeroy.playerId, token: leeroy.token, roundIndex: r, choiceId: wrongId,
    }, roundStart + 900);

    // AfkMillhouse: times out every round (AFK at Summoning Stone / Shame Last Place!)
    engine.checkTimers(engine.roundEndsAt + 10);
    assert.equal(engine.status, 'reveal');
    const revSnap = engine.buildSnapshotFor(host.playerId, engine.roundEndsAt + 20);
    assert.equal(revSnap.round.reveal.leaderBanner.leaderName, 'SpeedyThrall');

    await engine.handleAction({ action: 'next', hostToken: host.hostToken }, engine.roundEndsAt + 100);
  }

  assert.equal(engine.status, 'podium');
  const finalSnap = engine.buildSnapshotFor(host.playerId, Date.now());
  const { podium } = finalSnap;

  assert.equal(podium.topThree[0].name, 'SpeedyThrall', 'Gold winner');
  assert.equal(podium.topThree[1].name, 'CarefulChromie', 'Silver winner');
  assert.equal(podium.topThree.length, 3, 'Gold, Silver, Bronze top 3');
  assert.equal(podium.fullLeaderboard.length, 4);
  assert.ok(podium.shameLastPlace, 'Shame last place callout populated');

  const awardIds = new Set(podium.awards.map((a) => a.id));
  assert.ok(awardIds.has('speed-demon'), 'Awards Speed Demon');
  assert.ok(awardIds.has('galaxy-snail'), 'Awards Galaxy Brain Snail');
  assert.ok(awardIds.has('hot-streak'), 'Awards Bloodlust Active streak');
  assert.ok(awardIds.has('leeroy-jenkins'), 'Awards Leeroy Jenkins shame');
  assert.ok(awardIds.has('afk-summon'), 'Awards AFK at Summoning Stone');
  assert.ok(awardIds.has('standing-in-fire'), 'Awards Standing in Fire shame last place');

  const speedAward = podium.awards.find((a) => a.id === 'speed-demon');
  const snailAward = podium.awards.find((a) => a.id === 'galaxy-snail');
  const leeroyAward = podium.awards.find((a) => a.id === 'leeroy-jenkins');
  assert.equal(speedAward.playerName, 'SpeedyThrall');
  assert.equal(snailAward.playerName, 'CarefulChromie');
  assert.equal(leeroyAward.playerName, 'LeeroyJenkins');
});

test('Sanitizers, hard cap, computePartyAwards edge cases, and Party invite OG metadata work cleanly', () => {
  assert.equal(sanitizePlayerName('<script>alert(1)</script>  Jaina  '), 'Jaina');
  const unicode = 'a'.repeat(21) + '🌴';
  assert.equal(sanitizePlayerName(unicode + 'b'), unicode);
  assert.equal(sanitizePlayerName('Jaina\u202EProudmoore'), 'JainaProudmoore');
  assert.equal(PARTY_MAX_PLAYERS_HARD_CAP, 500);
  assert.deepEqual(computePartyAwards([], 5), []);

  const meta = resolveGameShareOgMeta('https://wowcosmos.com/boss-quiz/party/?code=k7m9p');
  assert.ok(meta);
  assert.equal(meta.game, 'boss-quiz-party');
  assert.match(meta.title, /Join Party K7M9P/);
  assert.match(meta.shareUrl, /\/boss-quiz\/party\/\?code=K7M9P$/);

  const rewritten = rewriteGameShareOgHtml(
    '<title>Default</title><meta name="description" content="d"><meta property="og:title" content="t"><meta property="og:description" content="d"><meta property="og:url" content="u"><meta name="twitter:title" content="t"><meta name="twitter:description" content="d">',
    meta,
  );
  assert.match(rewritten, /Join Party K7M9P/);
});

test('Opaque choice IDs hide answers during question phase, rankTier computes accurately, and kicked players cannot rejoin', async () => {
  const engine = new PartyRoomEngine('SEC88');
  const t0 = Date.UTC(2026, 11, 7, 23, 0, 0);
  const host = engine.createRoom({ hostName: 'Thrall', difficulty: 'hard', totalRounds: 5, autoAdvanceSec: 0 }, t0);
  const guest = engine.joinRoom({ name: 'Garrosh' }, t0 + 10);

  // Kick guest and verify rejoin with kicked playerId is blocked (403)
  await engine.handleAction({ action: 'kick', hostToken: host.hostToken, targetPlayerId: guest.playerId }, t0 + 20);
  const rejoinBlocked = engine.joinRoom({ name: 'Garrosh', playerId: guest.playerId }, t0 + 30);
  assert.equal(rejoinBlocked.ok, false);
  assert.equal(rejoinBlocked.status, 403);

  await engine.handleAction({ action: 'start', hostToken: host.hostToken }, t0 + 50);
  const qSnap = engine.buildSnapshotFor(host.playerId, t0 + 60);
  // Choices must use opaque c0..c3 IDs decoupled from target.id, and Hard must omit expansion/groupName
  assert.deepEqual(qSnap.round.choices.map((c) => c.id), ['c0', 'c1', 'c2', 'c3']);
  assert.equal(qSnap.round.target.groupName, undefined);
  assert.equal(qSnap.round.target.expansion, undefined);
  assert.equal(qSnap.round.choices.some((c) => c.id === String(qSnap.round.target.id)), false);

  // Answer all 5 rounds fast & correctly -> rankTier must NOT be LFR Floor Tank!
  for (let r = 0; r < 5; r += 1) {
    const correctId = engine.rounds[r].correctChoiceId;
    await engine.handleAction({
      action: 'answer', playerId: host.playerId, token: host.token, roundIndex: r, choiceId: correctId,
    }, engine.roundStartedAt + 1200);
    await engine.handleAction({ action: 'next', hostToken: host.hostToken }, engine.roundStartedAt + 2000);
  }
  const finalSnap = engine.buildSnapshotFor(host.playerId, Date.now());
  assert.equal(finalSnap.status, 'podium');
  assert.notEqual(finalSnap.podium.yourPlacement.rankTier.title, 'LFR Floor Tank');
  assert.equal(finalSnap.podium.awards.some((a) => a.id === 'galaxy-snail'), false, 'Solo player should not win Galaxy Brain Snail');
});

test('concurrent creates with the same room code keep the winning session', async () => {
  const room = new BossQuizPartyRoom({}, {});
  const results = await Promise.all([
    room.fetch(postJson('/DUPE2/create?code=DUPE2', { hostName: 'First host' })),
    room.fetch(postJson('/DUPE2/create?code=DUPE2', { hostName: 'Second host' })),
  ]);
  assert.deepEqual(results.map(result => result.status).sort(), [201, 409]);
  const winner = await results.find(result => result.status === 201).json();
  const state = await room.fetch(getReq(`/DUPE2/state?code=DUPE2&playerId=${winner.playerId}&token=${winner.token}`));
  assert.equal(state.status, 200);
  assert.equal((await state.json()).room.hostName, winner.assignedName);
});

test('a storage failure cannot confirm or broadcast an answer that was rolled back', async () => {
  let saved = null;
  let failWrite = false;
  let failRead = false;
  const messages = [];
  let attachment;
  const socket = {
    deserializeAttachment: () => attachment,
    send: (message) => messages.push(JSON.parse(message)),
  };
  const state = {
    storage: {
      sql: {
        exec(query, _key, value) {
          const statements = query.trimStart();
          if (statements.startsWith('SELECT')) {
            if (failRead) throw new Error('storage read unavailable');
            return { toArray: () => saved == null ? [] : [{ v: saved }] };
          }
          if (statements.startsWith('INSERT')) {
            if (failWrite) throw new Error('storage write unavailable');
            saved = value;
          }
          return { toArray: () => [] };
        },
      },
      async setAlarm() {},
    },
    getWebSockets: () => attachment ? [socket] : [],
  };
  const room = new BossQuizPartyRoom(state, {});
  const created = await (await room.fetch(postJson('/TST14/create', { hostName: 'Tester' }))).json();
  attachment = { code: 'TST14', playerId: created.playerId, token: created.token, isHost: true };
  const started = await (await room.fetch(postJson('/TST14/action', { action: 'start', hostToken: created.hostToken }))).json();
  const stateUrl = `/TST14/state?playerId=${created.playerId}&token=${created.token}`;
  const answer = JSON.stringify({
    action: 'answer', matchNumber: started.room.matchNumber, roundIndex: 0, choiceId: started.room.round.choices[0].id,
  });

  messages.length = 0;
  failWrite = true;
  await room.webSocketMessage(socket, answer);
  assert.deepEqual(messages.map(message => message.type), ['error']);
  const afterFailure = await (await room.fetch(getReq(stateUrl))).json();
  assert.equal(afterFailure.room.status, 'question');
  assert.equal(afterFailure.room.round.hasAnswered, false);
  assert.equal(JSON.parse(saved).status, 'question');

  failWrite = false;
  messages.length = 0;
  await room.webSocketMessage(socket, answer);
  assert.ok(messages.some(message => message.event === 'round-reveal' && message.room.round.hasAnswered));
  assert.equal(JSON.parse(saved).status, 'reveal');

  failRead = true;
  const restarted = new BossQuizPartyRoom(state, {});
  assert.equal((await restarted.fetch(getReq(stateUrl))).status, 503);
  assert.equal((await restarted.fetch(postJson('/TST14/create', { hostName: 'Second host' }))).status, 503);
  failRead = false;
  const recovered = await (await restarted.fetch(getReq(stateUrl))).json();
  assert.equal(recovered.room.hostName, 'Tester');
  assert.equal(recovered.room.status, 'reveal');
});

test('retrying an interrupted create recovers the same host and public room in local and durable routes', async () => {
  let saved = null;
  const objectIds = new Set();
  const storage = {
    sql: {
      exec(query, _key, value) {
        if (query.startsWith('INSERT')) saved = value;
        return { toArray: () => saved == null ? [] : [{ v: saved }] };
      },
    },
    async setAlarm() {},
  };
  const directory = new BossQuizPartyDirectory({});
  let durableRoom = new BossQuizPartyRoom({ storage }, {});
  const durable = {
    PARTY_ROOMS: {
      idFromName(name) { objectIds.add(name); return name; },
      get() { return { fetch: (request) => durableRoom.fetch(request) }; },
    },
    PARTY_DIRECTORY: {
      idFromName: name => name,
      get: () => ({ fetch: (request) => directory.fetch(request) }),
    },
  };
  for (const env of [{}, durable]) {
    resetLocalPartyState();
    const createRequestId = crypto.randomUUID();
    const body = { hostName: 'One Host', visibility: 'public', createRequestId };
    const route = `${PARTY_API_PREFIX}/rooms`;
    const first = await handleBossQuizPartyRequest(postJson(route, body), env);
    assert.equal(first.status, 201);
    const original = await first.json();
    durableRoom = new BossQuizPartyRoom({ storage }, {});
    const replay = await handleBossQuizPartyRequest(postJson(route, body), env);
    assert.equal(replay.status, 200);
    const recovered = await replay.json();
    assert.equal(recovered.code, original.code);
    assert.equal(recovered.hostToken, original.hostToken);
    assert.equal(recovered.playerId, original.playerId);
    if (env === durable) {
      assert.equal(objectIds.size, 1);
    } else {
      const listed = await (await handleBossQuizPartyRequest(getReq(route), env)).json();
      assert.deepEqual(listed.rooms.map(room => room.code), [original.code]);
    }
  }
});

test('retrying a join after losing its response keeps the original seat after hibernation', async () => {
  let saved = null;
  const state = {
    storage: {
      sql: {
        exec(query, _key, value) {
          if (query.startsWith('INSERT')) saved = value;
          return { toArray: () => saved == null ? [] : [{ v: saved }] };
        },
      },
      async setAlarm() {},
    },
  };
  const room = new BossQuizPartyRoom(state, {});
  const created = await (await room.fetch(postJson('/JNA14/create', {
    hostName: 'Host', maxPlayers: 2, allowLateSpectators: false,
  }))).json();
  const joinRequestId = crypto.randomUUID();
  const first = await (await room.fetch(postJson('/JNA14/join', { name: 'Guest', joinRequestId }))).json();
  await room.fetch(postJson('/JNA14/action', { action: 'start', hostToken: created.hostToken }));

  const restarted = new BossQuizPartyRoom(state, {});
  const retry = await restarted.fetch(postJson('/JNA14/join', { name: 'Guest', joinRequestId }));
  assert.equal(retry.status, 200);
  const replayed = await retry.json();
  assert.equal(replayed.playerId, first.playerId);
  assert.equal(replayed.token, first.token);
  assert.equal(replayed.role, 'player');
  assert.equal(replayed.room.playerCount, 2);
  assert.equal(replayed.room.status, 'question');
});

test('BossQuizPartyRoom & BossQuizPartyDirectory survive Cloudflare DO hibernation & isolate eviction via SQLite', async () => {
  // Minimal SQLite mock matching Cloudflare DO `state.storage.sql`
  const tables = new Map();
  const makeSql = () => ({
    exec(query, ...params) {
      const q = query.trim();
      if (q.startsWith('CREATE TABLE')) return { toArray: () => [], [Symbol.iterator]: () => [][Symbol.iterator]() };
      if (q.startsWith('INSERT OR REPLACE INTO room_kv')) {
        if (!tables.has('room_kv')) tables.set('room_kv', new Map());
        tables.get('room_kv').set(params[0], params[1]);
        return { toArray: () => [] };
      }
      if (q.startsWith('SELECT v FROM room_kv')) {
        const val = tables.get('room_kv')?.get(params[0]);
        const rows = val !== undefined ? [{ v: val }] : [];
        return { toArray: () => rows };
      }
      if (q.startsWith('DELETE FROM room_kv')) {
        tables.delete('room_kv');
        return { toArray: () => [] };
      }
      if (q.startsWith('INSERT OR REPLACE INTO dir_rooms')) {
        if (!tables.has('dir_rooms')) tables.set('dir_rooms', new Map());
        tables.get('dir_rooms').set(params[0], { code: params[0], updated_at: params[1], payload: params[2] });
        return { toArray: () => [] };
      }
      if (q.startsWith('DELETE FROM dir_rooms WHERE code')) {
        tables.get('dir_rooms')?.delete(params[0]);
        return { toArray: () => [] };
      }
      if (q.startsWith('DELETE FROM dir_rooms WHERE updated_at')) {
        const cutoff = params[0];
        const map = tables.get('dir_rooms');
        if (map) {
          for (const [k, row] of map.entries()) {
            if (row.updated_at < cutoff) map.delete(k);
          }
        }
        return { toArray: () => [] };
      }
      if (q.startsWith('SELECT code, updated_at, payload FROM dir_rooms')) {
        const rows = Array.from(tables.get('dir_rooms')?.values() || []);
        return { toArray: () => rows, [Symbol.iterator]: () => rows[Symbol.iterator]() };
      }
      return { toArray: () => [], [Symbol.iterator]: () => [][Symbol.iterator]() };
    },
  });

  let scheduledAlarm = null;
  const storage = {
    sql: makeSql(),
    async setAlarm(at) { scheduledAlarm = at; },
    async deleteAlarm() { scheduledAlarm = null; },
  };
  const doState = {
    storage,
    getWebSockets: () => [],
    waitUntil: (p) => p,
  };

  // 1. Create room in DO instance #1
  const doRoom1 = new BossQuizPartyRoom(doState, {});
  const createRes = await doRoom1.fetch(postJson('/HIB99/create?code=HIB99', {
    hostName: 'HibHost',
    roomName: 'Hibernation Test',
    visibility: 'public',
    totalRounds: 5,
    autoAdvanceSec: 0,
  }));
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.ok(scheduledAlarm > 0, 'alarm scheduled');

  // 2. Simulate Cloudflare DO Hibernation & Eviction -> brand-new JS instance with same SQLite storage!
  const doRoom2 = new BossQuizPartyRoom(doState, {});
  const stateRes = await doRoom2.fetch(getReq(`/HIB99/state?code=HIB99&playerId=${encodeURIComponent(created.playerId)}&token=${encodeURIComponent(created.token)}`));
  assert.equal(stateRes.status, 200);
  const restored = await stateRes.json();
  assert.equal(restored.room.code, 'HIB99');
  assert.equal(restored.room.hostName, 'HibHost');
  assert.equal(restored.room.status, 'lobby');

  // 3. Same hibernation persistence check for BossQuizPartyDirectory
  const dir1 = new BossQuizPartyDirectory(doState);
  await dir1.fetch(postJson('/sync', {
    code: 'HIB99',
    summary: { roomName: 'Hibernation Test', hostName: 'HibHost', variant: 'raid-boss', difficulty: 'medium', playerCount: 1, maxPlayers: 100, status: 'lobby', locked: false },
  }));
  const dir2 = new BossQuizPartyDirectory(doState);
  const dirListRes = await dir2.fetch(getReq('/list'));
  const dirList = await dirListRes.json();
  assert.equal(dirList.rooms.length, 1);
  assert.equal(dirList.rooms[0].code, 'HIB99');

  const updatedAt = Date.now() - 5;
  await dir2.fetch(postJson('/sync', { code: 'HIB99', updatedAt: updatedAt + 6, summary: null }));
  const dir3 = new BossQuizPartyDirectory(doState);
  await dir3.fetch(postJson('/sync', { code: 'HIB99', updatedAt, summary: { roomName: 'Old public status' } }));
  assert.deepEqual((await (await dir3.fetch(getReq('/list'))).json()).rooms, []);
});

