import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  PLAYABLE_SHIPS,
  STAR_SYSTEMS,
  MISSIONS,
  ENEMY_SHIP_MODELS,
  getShipById,
  getSystemById,
  getAllBodies,
} from '../src/space-sim/cosmos-data.js';
import {
  createFlightController,
  computeLeadPosition,
  resolveCelestialCollisions,
  createGamepadController,
} from '../src/space-sim/flight-physics.js';
import { createProgressionManager, TALENT_TREES, SHIP_UPGRADES } from '../src/space-sim/progression.js';
import { createFlightAxes } from '../src/space-sim/controls.js';
import { createCampaignProgress, readActiveSortie, readCompletedSortie, saveActiveSortie, saveCompletedSortie } from '../src/space-sim/session-state.js';
import { createCombatSystem } from '../src/space-sim/combat.js';
import { getSectorThreat } from '../src/space-sim/sector-threat.js';
import { getDailySortie, calculateSortieScore, getOrbitalDescentRoute, fetchSpaceLeaderboard, submitSpaceScore } from '../src/space-sim/sortie.js';
import { createMemoryKv, handleLeaderboardRequest } from '../server/leaderboard-api.js';
import { handleSpaceMpRequest } from '../server/space-mp-room.js';
import { SYSTEM_MUSIC_TRACKS, INTRO_VOICEOVER, BODY_VOICEOVERS } from '../src/space-sim/audio.js';
import { renderSpacePage } from '../scripts/space-page.js';
import * as THREE from '../src/vendor/space-3d-engine.min.js';

test('Space Sim catalog defines 8 playable ships, 12 star systems, 55+ worlds, 10 missions, and valid local assets', () => {
  assert.ok(PLAYABLE_SHIPS.length >= 8);
  assert.ok(STAR_SYSTEMS.length >= 12, `Expected 12+ star systems, got ${STAR_SYSTEMS.length}`);
  const bodies = getAllBodies();
  assert.ok(bodies.length >= 55, `Expected 55+ celestial bodies, got ${bodies.length}`);
  assert.ok(MISSIONS.length >= 10, `Expected 10+ campaign missions, got ${MISSIONS.length}`);

  // Required signature ships & exact Xenedar forward-axis alignment (+PI/2 maps +X prow -> -Z forward)
  assert.ok(getShipById('the-vindicaar'));
  assert.ok(getShipById('the-fel-hammer'));
  assert.ok(getShipById('immortal-squadron-fighter'));
  assert.ok(getShipById('micronax'));
  const xenedar = getShipById('the-xenedar');
  assert.ok(xenedar);
  assert.ok(Math.abs(xenedar.modelRotationY - Math.PI / 2) < 1e-9, 'The Xenedar must rotate by +PI/2 so its +X prow faces -Z forward');

  // Azeroth + twin moons exist in starting system
  const az = getSystemById('azeroth-system');
  assert.ok(az);
  const azBodyIds = new Set(az.bodies.map((b) => b.id));
  assert.ok(azBodyIds.has('azeroth'));
  assert.ok(azBodyIds.has('white-lady'));
  assert.ok(azBodyIds.has('blue-child'));

  // Verify every local GLB, UI WebP, planet texture, voiceover MP3, and music file referenced exists on disk
  for (const url of [
    ENEMY_SHIP_MODELS.fighter,
    ENEMY_SHIP_MODELS.destroyer,
    ENEMY_SHIP_MODELS.holoMapProp,
    '/src/space-sim/ui/fel-hammer-table.webp',
    '/src/space-sim/ui/vindicaar-frame.webp',
    '/src/space-sim/ui/vindicaar-crest.webp',
    '/src/space-sim/ui/icon-cannons.webp',
    '/src/space-sim/ui/icon-missiles.webp',
    '/src/space-sim/ui/icon-ultimate.webp',
    '/src/space-sim/ui/icon-warp.webp',
    INTRO_VOICEOVER,
    ...Object.values(BODY_VOICEOVERS),
  ]) {
    if (url && url.startsWith('/src/')) {
      assert.ok(fs.existsSync(url.slice(1)), `Missing local asset: ${url}`);
    }
  }
  for (const sys of STAR_SYSTEMS) {
    assert.ok(fs.existsSync(sys.musicTrack.slice(1)), `Missing music track: ${sys.musicTrack}`);
    assert.ok(SYSTEM_MUSIC_TRACKS[sys.id], `Audio map missing system: ${sys.id}`);
    for (const body of sys.bodies) {
      if (body.texture && body.texture.startsWith('/src/')) {
        assert.ok(fs.existsSync(body.texture.slice(1)), `Missing planet texture: ${body.texture}`);
      }
    }
  }
});

test('Azeroth patrols stay local and break pursuit outside their patrol area', () => {
  const combat = createCombatSystem({ THREE, scene: new THREE.Scene() });
  const patrol = combat.spawnEnemy('fighter', new THREE.Vector3(), {
    threat: getSectorThreat(getSystemById('azeroth-system').threatLevel),
  });
  const updateAt = x => combat.update(1 / 60, { playerPos: new THREE.Vector3(x, 0, 0) });

  updateAt(1050);
  assert.equal(patrol.patrol.engaged, false);
  updateAt(700);
  assert.equal(patrol.patrol.engaged, true);
  updateAt(1050);
  assert.equal(patrol.patrol.engaged, true);
  updateAt(1600);
  assert.equal(patrol.patrol.engaged, false);
  combat.clearAll();
});

test('Argus fighter pairs flank and punish steady flight without extra hull', t => {
  t.mock.method(Math, 'random', () => 0.5);

  function flyPastPair(systemId) {
    let damageTaken = 0;
    const combat = createCombatSystem({
      THREE,
      scene: new THREE.Scene(),
      audio: {},
      onPlayerDamaged(damage) { damageTaken += damage; },
    });
    const threat = getSectorThreat(getSystemById(systemId).threatLevel);
    const fighters = combat.spawnWave({ center: new THREE.Vector3(0, 0, 420), count: 2, threat });
    fighters.forEach((fighter, i) => {
      fighter.position.set(i === 0 ? -100 : 100, 0, 420);
      fighter.strafeSeed = 0;
      fighter.fireCooldown = 0;
    });
    const input = {
      playerPos: new THREE.Vector3(),
      playerVelocity: new THREE.Vector3(42, 0, 0),
      playerQuat: new THREE.Quaternion(),
      playerRadius: 12,
    };
    combat.update(1 / 60, input);
    const openingFire = fighters.map(fighter => fighter.fireCooldown > 0);
    for (let frame = 1; frame < 600; frame += 1) {
      input.playerPos.addScaledVector(input.playerVelocity, 1 / 60);
      combat.update(1 / 60, input);
    }
    const result = { openingFire, damageTaken, hull: fighters[0].maxHp };
    combat.clearAll();
    return result;
  }

  const azeroth = flyPastPair('azeroth-system');
  const argus = flyPastPair('argus-system');
  assert.deepEqual(azeroth.openingFire, [true, true]);
  assert.deepEqual(argus.openingFire, [true, false]);
  assert.equal(argus.hull, azeroth.hull);
  assert.ok(argus.damageTaken > azeroth.damageTaken * 2, 'Argus should punish a steady flight path');
});

test('6DOF quaternion flight controller accelerates, boosts, rolls, and computes exact lead intercept', () => {
  const ship = getShipById('the-vindicaar');
  const ctrl = createFlightController(THREE, ship);
  ctrl.reset(new THREE.Vector3(0, 0, 0));

  for (let i = 0; i < 60; i++) {
    ctrl.update(1 / 60, { throttleUp: true, boost: true, rollRight: true });
  }
  assert.ok(ctrl.state.speed > 50, `Expected forward speed > 50, got ${ctrl.state.speed}`);
  assert.ok(ctrl.state.position.length() > 10, 'Ship should have moved forward');
  assert.ok(ctrl.state.boostEnergy < 100, 'Boost should consume energy');

  const lead = computeLeadPosition(
    new THREE.Vector3(0, 0, 0),
    100,
    new THREE.Vector3(0, 0, -100),
    new THREE.Vector3(20, 0, 0),
  );
  assert.ok(lead.x > 18 && lead.x < 24, `Lead intercept X expected ~20.4, got ${lead.x}`);
});

test('touch steering turns a ship with mouse aim disabled and leaves the throttle alone', () => {
  const flight = createFlightController(THREE, getShipById('the-vindicaar'));
  flight.reset(new THREE.Vector3());
  const input = { mouseSteerEnabled: false };
  const axes = createFlightAxes(input);
  const initialThrottle = flight.state.throttle;
  axes.steer(0.8, -0.6);
  for (let i = 0; i < 10; i++) flight.update(1 / 60, input);
  assert.ok(flight.state.angularVelocity.x > 0);
  assert.ok(flight.state.angularVelocity.y < 0);
  assert.equal(flight.state.throttle, initialThrottle);
  axes.steer(0, 0);
  assert.equal(input.pitch, 0);
  assert.equal(input.yaw, 0);
});

test('space leaderboard keeps an offline score out of live standings and times out during the response body', { timeout: 2000 }, async t => {
  let respond = (_url, { signal }) => ({
    ok: true,
    status: 200,
    json: () => new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true })),
  });
  t.mock.method(globalThis, 'fetch', async (...args) => respond(...args));
  const run = { callsign: 'Relay Test', dateKey: '2026-12-07', score: 1900, timeoutMs: 10 };
  const offline = await submitSpaceScore(run);
  assert.equal(offline.ok, false);
  assert.equal(offline.offline, true);
  assert.equal(offline.rank, 1);
  respond = () => Response.json({ ok: true, rank: null, entries: [] });
  const live = await fetchSpaceLeaderboard({ dateKey: run.dateKey });
  assert.deepEqual(live.entries, []);
  const posted = await submitSpaceScore(run);
  assert.equal(posted.ok, true);
  assert.equal(posted.rank, null);
});

function memoryStorage(entries = {}) {
  const values = new Map(Object.entries(entries));
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  };
}

test('campaign reload retains directives, earlier scans, collected relics and partial progress', () => {
  const storage = memoryStorage();
  const campaign = createCampaignProgress(storage);
  campaign.visitSystem('outland-nether');
  campaign.scanBody('outland');
  campaign.collectRelic('azeroth-system::relic-1');
  campaign.advance();
  campaign.advance(2);
  const restored = createCampaignProgress(storage);
  assert.equal(restored.mission.objectiveType, 'destroy-enemies');
  assert.equal(restored.progress, 2);
  assert.ok(restored.chartedSystems.has('outland-nether'));
  assert.ok(restored.scannedBodies.has('outland'));
  assert.ok(restored.collectedRelics.has('azeroth-system::relic-1'));
  assert.equal(restored.advance().objectiveType, 'destroy-enemies');
  assert.equal(restored.mission.objectiveType, 'collect-anomalies');
});

test('sortie checkpoint preserves its date and objectives across UTC midnight and can be cleared on completion', () => {
  const storage = memoryStorage();
  const startedAt = Date.parse('2026-12-07T23:55:00Z');
  const spec = getDailySortie(startedAt);
  const session = {
    spec, startedAt, shipId: 'the-fel-hammer', kills: 5,
    relicIds: new Set([`${spec.systemId}::relic-0`, `${spec.systemId}::relic-2`]),
    scannedTarget: true, bossDefeated: false, completed: false,
  };
  const pauseAt = Date.parse('2026-12-07T23:57:00Z');
  const resumeAt = Date.parse('2026-12-08T00:05:00Z');
  saveActiveSortie(session, storage, pauseAt);
  assert.deepEqual(readActiveSortie(storage, resumeAt), {
    ...session,
    startedAt: resumeAt - (pauseAt - startedAt),
  });
  assert.equal(readActiveSortie(storage, Date.parse('2026-12-09T00:05:00Z')), null);
  saveActiveSortie({ ...session, completed: true }, storage);
  assert.equal(readActiveSortie(storage, Date.parse('2026-12-08T00:05:00Z')), null);

  const outcome = { sortie: spec, shipId: session.shipId, elapsedSec: 210, result: { total: 5500, rankTitle: 'Grand Artificer' } };
  saveCompletedSortie(outcome, storage);
  assert.deepEqual(readCompletedSortie(storage).sortie, spec);
  assert.deepEqual(readCompletedSortie(storage).result, outcome.result);
});

test('offline sortie standings retain a recent lower score and preserve a better tied run', async t => {
  const oldRows = Array.from({ length: 50 }, (_, i) => ({
    game: 'space-sim', mode: 'daily', variant: 'the-vindicaar',
    dateKey: new Date(Date.UTC(2026, 7, i + 1)).toISOString().slice(0, 10),
    submittedAt: new Date(Date.UTC(2026, 7, i + 1)).toISOString(),
    difficulty: 'standard', score: 6000,
  }));
  const key = 'wowcosmos-space-sortie-scores-v1';
  const storage = memoryStorage({ [key]: JSON.stringify(oldRows) });
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: false, offline: true }));
  const entry = { score: 200, callsign: 'Pilot', dateKey: '2026-12-07', elapsedSec: 150 };
  const first = await submitSpaceScore(entry);
  assert.equal(first.localBest.elapsedSec, 150);
  const repeat = await submitSpaceScore({ ...entry, elapsedSec: 160 });
  assert.equal(repeat.improved, false);
  assert.equal(repeat.localBest.elapsedSec, 150);
  const board = await fetchSpaceLeaderboard({ dateKey: entry.dateKey });
  assert.deepEqual(board.entries.map(row => row.score), [200]);

  await submitSpaceScore({ ...entry, mode: 'sortie' });
  await submitSpaceScore({ ...entry, mode: 'sortie', dateKey: '2026-12-08', score: 250 });
  const standings = await fetchSpaceLeaderboard({ mode: 'sortie' });
  assert.deepEqual(standings.entries.map(row => row.score), [250]);
});

test('releasing one input preserves other held controls, and losing focus releases all', () => {
  const input = { mouseSteerEnabled: true, mouseX: 0.4, mouseY: -0.3 };
  const axes = createFlightAxes(input);
  axes.keys.add('KeyW').add('KeyQ').add('ShiftLeft');
  axes.hold('boost', true);
  axes.hold('fire', true);
  axes.steer(-0.5, 0.3);
  axes.keys.delete('ShiftLeft');
  axes.sync();
  assert.equal(input.boost, true);
  assert.equal(input.throttleDelta, 1);
  assert.equal(input.yaw, 0.5);
  axes.setMouseDown(true);
  axes.hold('fire', false);
  assert.equal(input.firePrimary, true);
  axes.hold('pulse', true);
  axes.setMouseDown(false);
  assert.equal(input.firePrimary, true);
  axes.hold('pulse', false);
  assert.equal(input.firePrimary, false);
  axes.hold('fire', true);
  axes.reset();
  assert.equal(axes.keys.size, 0);
  assert.deepEqual(input, {
    mouseSteerEnabled: true, mouseX: 0, mouseY: 0, pitch: 0, yaw: 0, roll: 0,
    throttleDelta: 0, boost: false, brake: false, firePrimary: false,
  });
});

test('renderSpacePage produces valid HTML referencing painted logo, native modals, photo toolbar, and space-sim entry', () => {
  const html = renderSpacePage('https://wowcosmos.com', 'en');
  assert.match(html, /\/src\/space-sim-logo\.webp/);
  assert.match(html, /\/src\/space-sim\/main\.js/);
  assert.match(html, /\/src\/space-sim\/space-sim\.css/);
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /<dialog[^>]*id="space-talents-dialog"[^>]*closedby="any"/);
  assert.match(html, /<dialog[^>]*id="space-arena-dialog"[^>]*closedby="any"/);
  assert.match(html, /role="toolbar"\s+focusgroup="toolbar wrap"/);
  assert.match(html, /data-boss-bar/);
  assert.match(html, /data-descent-prompt/);
  assert.match(html, /data-space-first-flight[^>]*aria-controls="space-first-flight-dialog"/);
  assert.match(html, /id="space-first-flight-dialog"[\s\S]*?Azeroth System · Patrolled[\s\S]*?Use Flares[\s\S]*?data-space-first-flight-launch/);
});

test('solid planetary, sun, and slab collisions prevent flying through worlds & power triangle scales flight', () => {
  const ship = getShipById('the-vindicaar');
  const ctrl = createFlightController(THREE, ship);

  // Spherical planet collision deflection (cannot fly into Azeroth)
  const planet = { id: 'azeroth', name: 'Azeroth', type: 'planet', radius: 500, position: new THREE.Vector3(0, 0, 0) };
  ctrl.reset(new THREE.Vector3(0, 0, 460));
  ctrl.state.velocity.set(0, 0, -240);
  const col = ctrl.resolveCollisions([planet], 10);
  assert.equal(col.collided, true);
  assert.ok(ctrl.state.position.length() >= 520, `Ship must be pushed outside planet crust, got dist ${ctrl.state.position.length()}`);
  assert.ok(ctrl.state.velocity.z >= 0, 'Inward radial velocity toward planet center must be deflected outward');

  // Oblate continental slab collision deflection (Outland / Mardum / K'aresh)
  const slab = { id: 'outland', name: 'Outland', type: 'planet', renderStyle: 'slab-outland', radius: 400, position: new THREE.Vector3(0, 0, 0) };
  const slabState = { position: new THREE.Vector3(50, 40, 20), velocity: new THREE.Vector3(0, -180, 0) };
  const slabCol = resolveCelestialCollisions(THREE, slabState, [slab], 10);
  assert.equal(slabCol.collided, true);
  assert.ok(slabState.velocity.y >= 0, 'Slab collision should deflect ship back above continental surface');

  // Power Triangle WEP / ENG / SHD presets preserve 12 total pips
  const eng = ctrl.setPowerMode('eng');
  assert.equal(eng.pips.eng, 8);
  assert.equal(eng.pips.wep + eng.pips.eng + eng.pips.shd, 12);
  assert.ok(eng.multipliers.engSpeed > 1.15);

  const gp = createGamepadController();
  assert.equal(gp.isConnected(), false);
  assert.equal(gp.poll().connected, false);
});

test('pilot progression handles XP level-ups, 3-tree talent prerequisites, respec, and Mk I-V upgrade forge', () => {
  const mem = new Map();
  const storage = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => mem.set(k, v),
    removeItem: (k) => mem.delete(k),
  };
  const prog = createProgressionManager({ storage });
  assert.equal(Object.keys(TALENT_TREES).length, 3);
  assert.equal(Object.keys(SHIP_UPGRADES).length, 5);
  assert.equal(prog.getState().level, 1);
  assert.equal(prog.getState().talentPoints, 1);

  // Tier 3 capstone blocked initially
  assert.equal(prog.canUnlockTalent('avatar-of-judgment').ok, false);

  // Award XP to level up & spend talents
  const lvl = prog.awardReward({ xp: 850, shards: 300, stat: 'boss' });
  assert.equal(lvl.leveledUp, true);
  assert.ok(lvl.newLevel >= 3);

  const spend = prog.spendTalentPoint('overcharged-plasma');
  assert.equal(spend.ok, true);
  assert.ok(prog.getModifiers().cannonDamage > 1.05);

  // Buy Mk II weapons upgrade
  const upg = prog.buyUpgrade('weapons');
  assert.equal(upg.ok, true);
  assert.equal(upg.mkLabel, 'Mk II');

  // Free talent respec refunds spent points
  const respec = prog.respecTalents();
  assert.equal(respec.ok, true);
  assert.equal(prog.getState().spentTalentPoints, 0);
});

test('Daily Cosmic Sortie, canonical Atlas deep-links for all 61 bodies, KV space-sim leaderboard & MP room sync', async () => {
  const now = new Date('2026-12-07T12:00:00Z');
  const sortie = getDailySortie(now);
  assert.ok(sortie.systemId && sortie.targetBodyId && sortie.parTimeSec >= 120);
  const scored = calculateSortieScore({ elapsedSec: 95, parTimeSec: 135, kills: 8, bossDefeated: true, scanned: 1, relics: 2, hullPct: 0.9 });
  assert.ok(scored.total > 5000 && scored.rankTitle);

  // Every single one of the 61 celestial bodies resolves to an exact canonical Atlas URL
  for (const body of getAllBodies()) {
    const route = getOrbitalDescentRoute(body, 'en');
    assert.ok(route.atlasUrl.startsWith('/'), `Invalid Atlas URL for ${body.id}: ${route.atlasUrl}`);
    assert.notEqual(route.atlasUrl, '/atlas/', `Body ${body.id} should deep-link to a specific Atlas route`);
    const frRoute = getOrbitalDescentRoute(body, 'fr');
    assert.ok(frRoute.atlasUrl.startsWith('/fr/'), `Localized Atlas URL missing /fr/ prefix for ${body.id}`);
  }
  assert.equal(getOrbitalDescentRoute({ id: 'argus', name: 'Argus' }).atlasUrl, '/legion/argus/');
  assert.equal(getOrbitalDescentRoute({ id: 'karesh', name: "K'aresh" }).atlasUrl, '/midnight/karesh/');
  assert.equal(getOrbitalDescentRoute({ id: 'azeroth', name: 'Azeroth' }).atlasUrl, '/midnight/');

  // Space-sim Cloudflare KV Leaderboard POST & GET
  const kv = createMemoryKv();
  const postRes = await handleLeaderboardRequest(
    new Request('https://wowcosmos.com/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        game: 'space-sim',
        mode: 'daily',
        variant: 'the-vindicaar',
        difficulty: 'standard',
        callsign: 'Exarch Romuul',
        score: scored.total,
        rankTitle: scored.rankTitle,
        dateKey: sortie.dateKey,
      }),
    }),
    { LEADERBOARD: kv },
    { now },
  );
  const postJson = await postRes.json();
  assert.equal(postJson.ok, true);
  assert.equal(postJson.rank, 1);

  // Online Multiplayer Dogfighting room sync (2 pilots + weapon hit + kill score)
  const syncA = await handleSpaceMpRequest(
    new Request('https://wowcosmos.com/api/space-mp/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        room: 'test-arena-1',
        playerId: 'pilot-alpha',
        callsign: 'Turalyon',
        shipId: 'the-vindicaar',
        state: { pos: [0, 0, 0], quat: [0, 0, 0, 1], vel: [0, 0, -50], hp: 1000, maxHp: 1000, shield: 1000, maxShield: 1000 },
      }),
    }),
    { LEADERBOARD: kv },
  );
  assert.equal((await syncA.json()).ok, true);

  const syncB = await handleSpaceMpRequest(
    new Request('https://wowcosmos.com/api/space-mp/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        room: 'test-arena-1',
        playerId: 'pilot-beta',
        callsign: 'Illidan',
        shipId: 'the-fel-hammer',
        state: { pos: [40, 0, -80], quat: [0, 0, 0, 1], vel: [0, 0, 30], hp: 100, maxHp: 1000, shield: 0, maxShield: 1000 },
        events: [{ type: 'fire', kind: 'cannon', pos: [40, 0, -80], dir: [0, 0, 1] }],
      }),
    }),
    { LEADERBOARD: kv },
  );
  const syncBJson = await syncB.json();
  assert.equal(syncBJson.ok, true);
  assert.equal(syncBJson.players.length, 1);
  assert.equal(syncBJson.players[0].callsign, 'Turalyon');
});
