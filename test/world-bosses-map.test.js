import assert from 'node:assert/strict';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { expansionById, expansions, foreverExpansion } from '../src/expansion-timeline.js';
import { getShowcase3DEntry, hasShowcase3DModel } from '../src/showcase-3d-manifest.js';
import { centeredView, projectSphere } from '../src/sphere.js';
import { landmarkChartPoint } from '../src/world-landmarks.js';
import {
  WORLD_BOSS_ROAMERS,
  WORLD_BOSS_ROAMER_BY_ID,
  active3DBossesForState,
  evaluatePatrolPosition,
  getActiveWorldBossRoamers,
  resolveWorldBossRoamer,
  samplePatrolCurve,
  worldBossOverlay,
} from '../src/world-bosses-map.js';

const ALL_RETAIL_ERAS = expansions.map(e => e.id);

test('all 10 world bosses & roamers have live R2 showcaseId, rich lore, and valid catalog zones across editions', () => {
  const expectedIds = [
    'fel-reaver',
    'time-lost-proto-drake',
    'azuregos',
    'lord-kazzak',
    'ysondre',
    'doomwalker',
    'sha-of-anger',
    'nalak',
    'oondasta',
    'rukhmar',
  ];
  assert.deepEqual(WORLD_BOSS_ROAMERS.map(b => b.id), expectedIds);
  assert.equal(WORLD_BOSS_ROAMER_BY_ID.size, expectedIds.length);

  for (const boss of WORLD_BOSS_ROAMERS) {
    assert.equal(WORLD_BOSS_ROAMER_BY_ID.get(boss.id), boss);
    assert.ok(hasShowcase3DModel(boss.showcaseId), `Missing live R2 showcase model for ${boss.id} (${boss.showcaseId})`);
    const manifestEntry = getShowcase3DEntry(boss.showcaseId);
    assert.ok(manifestEntry?.file?.endsWith('.glb'), `Expected GLB file for ${boss.id}`);
    assert.equal(boss.zoneOnly, true, `${boss.id} must be zoneOnly`);
    assert.ok(boss.kind === 'roamer' || boss.kind === 'world-boss');
    assert.ok(boss.inspectCamera && typeof boss.inspectCamera.scale === 'number');
    assert.ok(boss.mesh3d && typeof boss.mesh3d.baseHeight === 'number');
    assert.ok(boss.lore?.category && boss.lore?.erasLabel && boss.lore?.summary);
    assert.ok(Array.isArray(boss.lore.paragraphs) && boss.lore.paragraphs.length >= 2);
    assert.ok(Array.isArray(boss.lore.facts) && boss.lore.facts.length >= 3);

    for (const phase of boss.phases) {
      const retailRegion = editions.retail.regionById.get(phase.region);
      assert.ok(retailRegion, `Region ${phase.region} missing from retail catalog for ${boss.id}`);
      assert.equal(retailRegion.world, phase.world, `World mismatch for ${boss.id} in ${phase.region}`);

      const retailZone = editions.retail.zoneById.get(phase.zone);
      assert.ok(retailZone, `Zone ${phase.zone} missing from retail catalog for ${boss.id}`);
      assert.equal(retailZone.region, phase.region, `Zone ${phase.zone} region mismatch for ${boss.id}`);
      assert.ok(retailZone.bounds, `Zone ${phase.zone} missing bounds for ${boss.id}`);

      const pt = landmarkChartPoint(editions.retail, phase, {
        scale: 3.5,
        activeRegion: phase.region,
        activeZone: phase.zone,
      });
      assert.ok(Array.isArray(pt) && Number.isFinite(pt[0]) && Number.isFinite(pt[1]), `Invalid chart point for ${boss.id}`);
    }
  }

  // Classic & Forever active bosses must all resolve inside editions.classic & editions.forever
  for (const [era, catalog] of [['classic', editions.classic], [foreverExpansion, editions.forever]]) {
    const active = getActiveWorldBossRoamers(era, { edition: catalog.id });
    assert.deepEqual(active.map(b => b.id), ['azuregos', 'lord-kazzak', 'ysondre']);
    for (const entry of active) {
      assert.ok(catalog.zoneById.has(entry.zone), `${entry.zone} missing in ${catalog.id}`);
      const pt = landmarkChartPoint(catalog, entry, {
        scale: 3.5,
        activeRegion: entry.region,
        activeZone: entry.zone,
      });
      assert.ok(Array.isArray(pt) && Number.isFinite(pt[0]) && Number.isFinite(pt[1]));
    }
  }
});

test('Fel Reaver configuration and Hellfire Peninsula patrol loop stay in bounds and clear of the Dark Portal', () => {
  const felReaver = resolveWorldBossRoamer('fel-reaver', 'burning-crusade', {
    world: 'outland',
    zone: 'hellfire-peninsula',
  });
  assert.ok(felReaver);
  assert.equal(felReaver.showcaseId, 'doomwalker');
  assert.equal(felReaver.kind, 'roamer');
  assert.equal(felReaver.lighting, 'fel');
  assert.equal(felReaver.accent, '#76ff58');
  assert.deepEqual(felReaver.emissiveTint, [0.42, 0.95, 0.25, 0.35]);
  assert.equal(felReaver.tremorOnClick, true);
  assert.equal(felReaver.zoneOnly, true);
  assert.equal(felReaver.world, 'outland');
  assert.equal(felReaver.region, 'outland');
  assert.equal(felReaver.zone, 'hellfire-peninsula');
  assert.equal(felReaver.patrol?.closed, true);
  assert.equal(felReaver.patrol?.loopDurationMs, 44000);
  assert.equal(felReaver.patrol?.stompCadenceMs, 1400);
  assert.equal(felReaver.patrol?.stompBounce, 0.009);
  assert.equal(felReaver.patrol?.swayAmp, 0.045);
  assert.equal(felReaver.patrol?.stompRings, true);

  const darkPortalUv = [0.884, 0.448];
  const samples = samplePatrolCurve(felReaver.patrol, 12);
  assert.equal(samples.length, felReaver.patrol.waypoints.length * 12);
  for (const [u, v] of samples) {
    assert.ok(u >= 0.1 && u <= 0.9, `Fel Reaver u=${u} out of safe bounds`);
    assert.ok(v >= 0.1 && v <= 0.9, `Fel Reaver v=${v} out of safe bounds`);
    const distToPortal = Math.hypot(u - darkPortalUv[0], v - darkPortalUv[1]);
    assert.ok(distToPortal > 0.20, `Fel Reaver patrol comes too close to Dark Portal (d=${distToPortal})`);
  }
});

test('era phasing matches WoW history across Classic, TBC, Wrath, MoP, WoD, and Midnight', () => {
  // Lord Kazzak phases from Blasted Lands (Classic/Forever) to Throne of Kil'jaeden (TBC+)
  for (const era of ['classic', 'forever']) {
    const kazzak = getActiveWorldBossRoamers(era).find(b => b.id === 'lord-kazzak');
    assert.ok(kazzak);
    assert.equal(kazzak.world, 'azeroth');
    assert.equal(kazzak.region, 'eastern-kingdoms');
    assert.equal(kazzak.zone, 'blasted-lands');
    assert.equal(kazzak.name, 'Lord Kazzak');
    assert.match(kazzak.eraNote, /Tainted Scar/);
  }
  for (const era of ['burning-crusade', 'tbc', 'wrath', 'warlords', 'midnight']) {
    const kazzak = getActiveWorldBossRoamers(era).find(b => b.id === 'lord-kazzak');
    assert.ok(kazzak);
    assert.equal(kazzak.world, 'outland');
    assert.equal(kazzak.region, 'outland');
    assert.equal(kazzak.zone, 'hellfire-peninsula');
    assert.equal(kazzak.name, 'Doom Lord Kazzak');
    assert.match(kazzak.eraNote, /Throne of Kil’jaeden/);
  }

  // Fel Reaver & Doomwalker: absent Classic/Forever, active TBC+
  for (const era of ['classic', 'forever']) {
    assert.equal(getActiveWorldBossRoamers(era).find(b => b.id === 'fel-reaver'), undefined);
    assert.equal(getActiveWorldBossRoamers(era).find(b => b.id === 'doomwalker'), undefined);
  }
  for (const era of ['burning-crusade', 'wrath', 'midnight']) {
    assert.ok(getActiveWorldBossRoamers(era, { world: 'outland' }).find(b => b.id === 'fel-reaver'));
    assert.ok(getActiveWorldBossRoamers(era, { world: 'outland' }).find(b => b.id === 'doomwalker'));
  }

  // Time-Lost Proto-Drake: Wrath+
  for (const era of ['classic', 'forever', 'burning-crusade']) {
    assert.equal(getActiveWorldBossRoamers(era).find(b => b.id === 'time-lost-proto-drake'), undefined);
  }
  for (const era of ['wrath', 'wotlk', 'cataclysm', 'midnight']) {
    const tlpd = getActiveWorldBossRoamers(era, { zone: 'the-storm-peaks' }).find(b => b.id === 'time-lost-proto-drake');
    assert.ok(tlpd);
    assert.equal(tlpd.floating, true);
  }

  // MoP world bosses: MoP+
  for (const era of ['classic', 'burning-crusade', 'wrath', 'cataclysm']) {
    for (const id of ['sha-of-anger', 'nalak', 'oondasta']) {
      assert.equal(getActiveWorldBossRoamers(era).find(b => b.id === id), undefined);
    }
  }
  for (const era of ['mists', 'mop', 'warlords', 'midnight']) {
    for (const id of ['sha-of-anger', 'nalak', 'oondasta']) {
      assert.ok(getActiveWorldBossRoamers(era, { region: 'pandaria' }).find(b => b.id === id), `${id} should be active in ${era}`);
    }
  }

  // Rukhmar: WoD+ on Draenor
  for (const era of ['classic', 'burning-crusade', 'wrath', 'mists']) {
    assert.equal(getActiveWorldBossRoamers(era).find(b => b.id === 'rukhmar'), undefined);
  }
  for (const era of ['warlords', 'wod', 'legion', 'midnight']) {
    const rukhmar = getActiveWorldBossRoamers(era, { world: 'draenor', zone: 'spires-of-arak' }).find(b => b.id === 'rukhmar');
    assert.ok(rukhmar);
    assert.equal(rukhmar.floating, true);
  }

  // Azuregos & Ysondre: all eras
  for (const era of [...ALL_RETAIL_ERAS, 'forever']) {
    assert.ok(getActiveWorldBossRoamers(era).find(b => b.id === 'azuregos'));
    assert.ok(getActiveWorldBossRoamers(era).find(b => b.id === 'ysondre'));
  }
});

test('Catmull-Rom patrol engine evaluates smooth closed loops, exact stomp cadence, and unit tangents', () => {
  const felReaver = resolveWorldBossRoamer('fel-reaver', 'burning-crusade');
  const patrol = felReaver.patrol;

  const pStart = evaluatePatrolPosition(patrol, 0);
  const pEnd = evaluatePatrolPosition(patrol, patrol.loopDurationMs);
  assert.ok(pStart && pEnd);

  // Seamless closed loop periodicity
  assert.ok(Math.abs(pStart.uv[0] - pEnd.uv[0]) < 1e-6);
  assert.ok(Math.abs(pStart.uv[1] - pEnd.uv[1]) < 1e-6);
  assert.ok(Math.abs(pStart.yaw - pEnd.yaw) < 1e-6);

  // Starts at waypoint 0
  assert.ok(Math.abs(pStart.uv[0] - patrol.waypoints[0][0]) < 1e-6);
  assert.ok(Math.abs(pStart.uv[1] - patrol.waypoints[0][1]) < 1e-6);

  // Negative timeMs wraps cleanly into [0, 1)
  const pNeg = evaluatePatrolPosition(patrol, -1000);
  assert.ok(pNeg.progress > 0.9 && pNeg.progress < 1);
  assert.ok(pNeg.stompPhase >= 0 && pNeg.stompPhase < 1);

  // Smooth motion & tangent consistency across full loop
  const stepMs = 250;
  let prev = pStart;
  for (let t = stepMs; t <= patrol.loopDurationMs; t += stepMs) {
    const cur = evaluatePatrolPosition(patrol, t);
    const stepDist = Math.hypot(cur.uv[0] - prev.uv[0], cur.uv[1] - prev.uv[1]);
    assert.ok(stepDist > 0 && stepDist < 0.03, `Unexpected jump at t=${t}: ${stepDist}`);
    const tanLen = Math.hypot(cur.tangent[0], cur.tangent[1]);
    assert.ok(Math.abs(tanLen - 1) < 1e-5, `Tangent should be unit length, got ${tanLen}`);
    assert.ok(Math.abs(cur.yaw - Math.atan2(-cur.tangent[0], cur.tangent[1])) < 1e-6);
    prev = cur;
  }

  // Heavy stomp cadence: footfall at stompPhase = 0, peak lift at stompPhase = 0.5
  const atFootfall = evaluatePatrolPosition(patrol, patrol.stompCadenceMs * 3);
  assert.equal(atFootfall.stompPhase, 0);
  assert.ok(atFootfall.bounceY < 1e-6);
  assert.equal(atFootfall.stompPulse, 1);

  const atMidStride = evaluatePatrolPosition(patrol, patrol.stompCadenceMs * 3.5);
  assert.ok(Math.abs(atMidStride.stompPhase - 0.5) < 1e-6);
  assert.ok(Math.abs(atMidStride.bounceY - patrol.stompBounce) < 1e-6);
  assert.ok(atMidStride.stompPulse < 0.25);

  // Sway stays bounded by swayAmp
  for (let t = 0; t < patrol.stompCadenceMs * 4; t += 100) {
    const s = evaluatePatrolPosition(patrol, t);
    assert.ok(Math.abs(s.sway) <= patrol.swayAmp + 1e-9);
  }
});

test('active3DBossesForState enforces zone/zoom gating, toggle flag, and live patrol animation placement', () => {
  const retail = editions.retail;
  const tbc = expansionById.get('burning-crusade');
  const baseState = {
    catalog: retail,
    edition: 'retail',
    expansion: tbc,
    region: 'outland',
    zone: null,
    city: null,
    layoutEditing: false,
    worldBosses: true,
  };

  // World view (no region, no zone): inactive
  assert.deepEqual(
    active3DBossesForState({ ...baseState, region: null }, { world: 'outland', scale: 5 }),
    [],
  );

  // Region view below 2.8x scale: inactive
  assert.deepEqual(
    active3DBossesForState(baseState, { world: 'outland', scale: 2.2 }),
    [],
  );

  // Region view at >= 2.8x scale: activates Outland bosses (Fel Reaver, Doom Lord Kazzak, Doomwalker)
  const zoomedOutland = active3DBossesForState(baseState, { world: 'outland', scale: 3.0, animTimeMs: 7000 });
  assert.deepEqual(zoomedOutland.map(b => b.id), ['fel-reaver', 'lord-kazzak', 'doomwalker']);

  // Zone view: activates only Hellfire Peninsula bosses even at scale 1.0
  const hellfireT0 = active3DBossesForState(
    { ...baseState, zone: 'hellfire-peninsula' },
    { world: 'outland', scale: 1.0, animTimeMs: 0 },
  );
  assert.deepEqual(hellfireT0.map(b => b.id), ['fel-reaver', 'lord-kazzak']);
  const frT0 = hellfireT0.find(b => b.id === 'fel-reaver');
  const kzT0 = hellfireT0.find(b => b.id === 'lord-kazzak');
  assert.equal(frT0.placement.isMoving, true);
  assert.equal(kzT0.placement.isMoving, false);

  // Animating time moves Fel Reaver along its patrol and updates hover/tiltEast/yaw
  const hellfireT1 = active3DBossesForState(
    { ...baseState, zone: 'hellfire-peninsula' },
    { world: 'outland', scale: 1.0, animTimeMs: 9100, focusedId: 'fel-reaver', focusProgress: 1 },
  );
  const frT1 = hellfireT1.find(b => b.id === 'fel-reaver');
  assert.notDeepEqual(frT1.site, frT0.site);
  assert.ok(frT1.placement.hover > 0, 'Expected non-zero stomp bounce hover mid-stride');
  assert.ok(frT1.placement.focusScale > 1.3, 'Expected focusScale boost when focused');

  // Toggle worldBosses: false disables all bosses
  assert.deepEqual(
    active3DBossesForState({ ...baseState, zone: 'hellfire-peninsula', worldBosses: false }, { world: 'outland', scale: 4 }),
    [],
  );

  // Layout editing & city views hide bosses
  assert.deepEqual(
    active3DBossesForState({ ...baseState, zone: 'hellfire-peninsula', layoutEditing: true }, { world: 'outland', scale: 4 }),
    [],
  );
  assert.deepEqual(
    active3DBossesForState({ ...baseState, zone: 'hellfire-peninsula', city: 'shattrath' }, { world: 'outland', scale: 4 }),
    [],
  );
});

test('worldBossOverlay renders patrol paths, animated/reduced-motion stomp rings, clickable hit targets, and respects guards', () => {
  const retail = editions.retail;
  const midnight = expansionById.get('midnight');
  const project = (x, y) => [x, y + 60, 1];

  const hellfireState = {
    catalog: retail,
    edition: 'retail',
    expansion: midnight,
    region: 'outland',
    zone: 'hellfire-peninsula',
    city: null,
    cinematic: false,
    audioTour: null,
    layoutEditing: false,
    worldBosses: true,
  };

  // Animated Hellfire Peninsula: persistent Fel Reaver patrol path + 2 expanding stomp rings + clickable targets
  const animatedSvg = worldBossOverlay(hellfireState, project, 1200, 800, 2.0, null, {
    hoveredId: null,
    animTimeMs: 4200,
  });
  assert.match(animatedSvg, /class="world-bosses-layer"/);
  assert.match(animatedSvg, /class="boss-patrol-path boss-patrol-path--fel-reaver is-persistent"/);
  assert.doesNotMatch(animatedSvg, /is-hovered/);
  assert.match(animatedSvg, /data-action="world-landmark"/);
  assert.match(animatedSvg, /data-id="fel-reaver"/);
  assert.match(animatedSvg, /data-showcase="doomwalker"/);
  assert.match(animatedSvg, /data-tremor="true"/);
  assert.match(animatedSvg, /data-id="lord-kazzak"/);
  const animatedRings = animatedSvg.match(/class="fel-stomp-ring fel-stomp-ring--\d"/g) || [];
  assert.equal(animatedRings.length, 2, 'Expected 2 staggered expanding stomp rings while animating');

  // Reduced motion (animTimeMs === 0): static subtle ground halo instead of expanding rings
  const staticSvg = worldBossOverlay(hellfireState, project, 1200, 800, 2.0, null, {
    hoveredId: 'fel-reaver',
    animTimeMs: 0,
  });
  assert.match(staticSvg, /class="boss-patrol-path boss-patrol-path--fel-reaver is-persistent is-hovered"/);
  assert.match(staticSvg, /class="fel-stomp-ring fel-stomp-ring--static"/);
  assert.doesNotMatch(staticSvg, /fel-stomp-ring--0/);

  // Time-Lost Proto-Drake in Storm Peaks with real Azeroth sphere projection: patrol path on hover, no stomp rings
  const stormPeaksState = { ...hellfireState, region: 'northrend', zone: 'the-storm-peaks' };
  const tlpdEntry = resolveWorldBossRoamer('time-lost-proto-drake', midnight);
  const tlpdSite = landmarkChartPoint(retail, tlpdEntry, { scale: 2.0, activeRegion: 'northrend', activeZone: 'the-storm-peaks' });
  const sphereView = centeredView(...tlpdSite, 2.0);
  const sphereProject = (x, y) => {
    const [sx, sy, depth] = projectSphere(x, y, sphereView);
    return [600 + sx * 320, 400 - sy * 320, depth];
  };
  const tlpdIdle = worldBossOverlay(stormPeaksState, sphereProject, 1200, 800, 2.0, null, { hoveredId: null, animTimeMs: 5000 });
  assert.match(tlpdIdle, /data-id="time-lost-proto-drake"/);
  assert.doesNotMatch(tlpdIdle, /boss-patrol-path/);
  assert.doesNotMatch(tlpdIdle, /fel-stomp-ring/);

  const tlpdHovered = worldBossOverlay(stormPeaksState, sphereProject, 1200, 800, 2.0, null, {
    hoveredId: 'time-lost-proto-drake',
    animTimeMs: 5000,
  });
  assert.match(tlpdHovered, /class="boss-patrol-path boss-patrol-path--time-lost-proto-drake is-hovered"/);

  // Rukhmar on Draenor (Spires of Arak) renders properly
  const draenorState = { ...hellfireState, region: 'draenor', zone: 'spires-of-arak' };
  const rukhmarSvg = worldBossOverlay(draenorState, project, 1200, 800, 2.0, null, {
    hoveredId: 'rukhmar',
    animTimeMs: 2500,
  });
  assert.match(rukhmarSvg, /data-id="rukhmar"/);
  assert.match(rukhmarSvg, /boss-patrol-path--rukhmar is-hovered/);

  // 3D hit ellipse override from landmarkHits
  const hits = new Map([
    ['fel-reaver', { visible: true, cx: 512, cy: 333, rx: 32, ry: 44, base: [512, 370] }],
  ]);
  const hitSvg = worldBossOverlay(hellfireState, project, 1200, 800, 2.0, hits, { animTimeMs: 1200 });
  assert.match(hitSvg, /transform="translate\(512\.0,333\.0\)"/);
  assert.match(hitSvg, /<ellipse class="world-landmark-hit"/);
  assert.match(hitSvg, /cx="512\.0" cy="370\.0"/);

  // Guards: back-hemisphere culling, toggle off, cinematic, audio tour, layout editing, city
  assert.equal(worldBossOverlay(hellfireState, () => [600, 400, -0.4], 1200, 800, 2.0), '');
  assert.equal(worldBossOverlay({ ...hellfireState, worldBosses: false }, project, 1200, 800, 2.0), '');
  assert.equal(worldBossOverlay({ ...hellfireState, cinematic: true }, project, 1200, 800, 2.0), '');
  assert.equal(worldBossOverlay({ ...hellfireState, audioTour: { tour: { id: 't' } } }, project, 1200, 800, 2.0), '');
  assert.equal(worldBossOverlay({ ...hellfireState, layoutEditing: true }, project, 1200, 800, 2.0), '');
  assert.equal(worldBossOverlay({ ...hellfireState, city: 'shattrath' }, project, 1200, 800, 2.0), '');
});
