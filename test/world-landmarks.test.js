import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { expansionById, expansions, foreverExpansion } from '../src/expansion-timeline.js';
import { projectSphere, centeredView } from '../src/sphere.js';
import { projectSwordAnchor, silithusSwordSite, SWORD_PLACEMENT, SWORD_SHOWCASE_ID } from '../src/silithus-sword.js';
import {
  WORLD_LANDMARKS,
  active3DLandmarksForState,
  getActiveLandmarks,
  landmarkChartPoint,
  landmarkEmblemSvg,
  normalizeEraId,
  resolveWorldLandmark,
  worldLandmarksOverlay,
} from '../src/world-landmarks.js';

const ALL_RETAIL_ERAS = expansions.map(e => e.id);

test('Floating Dalaran phases cleanly: absent Classic/TBC -> Crystalsong Wrath–WoD -> Broken Isles Legion–DF -> absent TWW/Midnight', () => {
  for (const era of ['classic', 'burning-crusade', 'tbc', 'forever']) {
    const found = getActiveLandmarks(era).find(l => l.id === 'dalaran');
    assert.equal(found, undefined, `Dalaran should not be floating in ${era}`);
  }
  for (const era of ['wrath', 'cataclysm', 'mists', 'pandaria', 'warlords']) {
    const found = getActiveLandmarks(era).find(l => l.id === 'dalaran');
    assert.ok(found, `Dalaran should float over Northrend in ${era}`);
    assert.equal(found.region, 'northrend');
    assert.equal(found.zone, 'crystalsong-forest');
    assert.equal(found.showcaseId, 'dalaran');
    assert.equal(found.floating, true);
  }
  for (const era of ['legion', 'battle-for-azeroth', 'bfa', 'shadowlands', 'dragonflight']) {
    const found = getActiveLandmarks(era).find(l => l.id === 'dalaran');
    assert.ok(found, `Dalaran should float above Broken Isles in ${era}`);
    assert.equal(found.region, 'broken-isles');
    assert.equal(found.zone, 'dalaran-broken-isles');
    assert.equal(found.showcaseId, 'dalaran');
  }
  for (const era of ['the-war-within', 'tww', 'midnight']) {
    const found = getActiveLandmarks(era).find(l => l.id === 'dalaran');
    assert.equal(found, undefined, `Dalaran should be absent after its destruction in ${era}`);
  }
});

test('Naxxramas relocates from Eastern Plaguelands (Classic/TBC) to Dragonblight (Wrath+)', () => {
  for (const era of ['classic', 'burning-crusade', 'tbc', 'forever']) {
    const found = getActiveLandmarks(era).find(l => l.id === 'naxxramas');
    assert.ok(found, `Naxxramas should appear in ${era}`);
    assert.equal(found.region, 'eastern-kingdoms');
    assert.equal(found.zone, 'eastern-plaguelands');
    assert.equal(found.showcaseId, 'naxxramas');
    assert.equal(found.floating, true);
  }
  for (const era of ['wrath', 'cataclysm', 'mists', 'warlords', 'legion', 'battle-for-azeroth', 'shadowlands', 'dragonflight', 'the-war-within', 'midnight']) {
    const found = getActiveLandmarks(era).find(l => l.id === 'naxxramas');
    assert.ok(found, `Naxxramas should appear in ${era}`);
    assert.equal(found.region, 'northrend');
    assert.equal(found.zone, 'dragonblight');
  }
});

test('Acherus: The Ebon Hold appears in Eastern Plaguelands (Wrath–WoD) and relocates to Broken Shore (Legion+)', () => {
  for (const era of ['classic', 'burning-crusade', 'forever']) {
    assert.equal(getActiveLandmarks(era).find(l => l.id === 'acherus'), undefined, `Acherus should be absent in ${era}`);
  }
  for (const era of ['wrath', 'cataclysm', 'mists', 'warlords']) {
    const found = getActiveLandmarks(era).find(l => l.id === 'acherus');
    assert.ok(found, `Acherus should hover over Eastern Plaguelands in ${era}`);
    assert.equal(found.region, 'eastern-kingdoms');
    assert.equal(found.zone, 'eastern-plaguelands');
    assert.equal(found.floating, true);
  }
  for (const era of ['legion', 'battle-for-azeroth', 'shadowlands', 'dragonflight', 'the-war-within', 'midnight']) {
    const found = getActiveLandmarks(era).find(l => l.id === 'acherus');
    assert.ok(found, `Acherus should hover over Broken Shore in ${era}`);
    assert.equal(found.region, 'broken-isles');
    assert.equal(found.zone, 'broken-shore');
  }
});

test('Dark Portal, Icecrown Citadel, Beledar, Sword of Sargeras, and Nordrassil phase accurately by era', () => {
  // Dark Portal on Azeroth (all eras, fiery red in Warlords) + Outland (TBC+)
  for (const era of [...ALL_RETAIL_ERAS, 'forever']) {
    const azerothPortal = getActiveLandmarks(era, { world: 'azeroth' }).find(l => l.id === 'dark-portal');
    assert.ok(azerothPortal, `Dark Portal should exist in Blasted Lands in ${era}`);
    assert.equal(azerothPortal.zone, 'blasted-lands');
    assert.equal(azerothPortal.variant, era === 'warlords' ? 'iron-horde' : 'fel');
  }
  assert.equal(getActiveLandmarks('classic', { world: 'outland' }).find(l => l.id === 'dark-portal'), undefined);
  for (const era of ['burning-crusade', 'wrath', 'warlords', 'midnight']) {
    const outlandPortal = getActiveLandmarks(era, { world: 'outland' }).find(l => l.id === 'dark-portal');
    assert.ok(outlandPortal, `Dark Portal should exist in Hellfire Peninsula in ${era}`);
    assert.equal(outlandPortal.region, 'outland');
    assert.equal(outlandPortal.zone, 'hellfire-peninsula');
    assert.equal(outlandPortal.mesh3d?.yaw, -0.36);
    assert.equal(outlandPortal.mesh3d?.slabHeight, 0.135);
    assert.equal(outlandPortal.mesh3d?.aspectX, 1.05);
  }

  // Icecrown Citadel (Wrath+)
  for (const era of ['classic', 'burning-crusade', 'forever']) {
    assert.equal(getActiveLandmarks(era).find(l => l.id === 'icecrown-citadel'), undefined);
  }
  for (const era of ['wrath', 'cataclysm', 'legion', 'shadowlands', 'midnight']) {
    const icc = getActiveLandmarks(era).find(l => l.id === 'icecrown-citadel');
    assert.ok(icc, `Icecrown Citadel should exist in ${era}`);
    assert.equal(icc.region, 'northrend');
    assert.equal(icc.zone, 'icecrown');
    assert.equal(icc.showcaseId, 'icecrown-citadel');
  }

  // Beledar (TWW+)
  for (const era of ['classic', 'wrath', 'legion', 'dragonflight', 'forever']) {
    assert.equal(getActiveLandmarks(era).find(l => l.id === 'beledar'), undefined);
  }
  for (const era of ['the-war-within', 'tww', 'midnight']) {
    const bel = getActiveLandmarks(era).find(l => l.id === 'beledar');
    assert.ok(bel, `Beledar should exist in ${era}`);
    assert.equal(bel.region, 'khaz-algar');
    assert.equal(bel.zone, 'hallowfall');
    assert.equal(bel.floating, true);
  }

  // Sword of Sargeras (end of Legion / BfA+, excluded before the Wound and in Classic/Forever)
  for (const era of ['classic', 'burning-crusade', 'wrath', 'cataclysm', 'mists', 'warlords', 'forever']) {
    assert.equal(getActiveLandmarks(era).find(l => l.id === 'sword-of-sargeras'), undefined);
  }
  for (const era of ['battle-for-azeroth', 'bfa', 'shadowlands', 'dragonflight', 'the-war-within', 'midnight']) {
    const sword = getActiveLandmarks(era, { edition: 'retail' }).find(l => l.id === 'sword-of-sargeras');
    assert.ok(sword, `Sword of Sargeras should exist in ${era}`);
    assert.equal(sword.region, 'kalimdor');
    assert.equal(sword.zone, 'silithus');
    assert.equal(sword.showcaseId, SWORD_SHOWCASE_ID);
  }
  assert.equal(
    getActiveLandmarks('midnight', { zone: 'silithus-before-the-wound', edition: 'retail' }).find(l => l.id === 'sword-of-sargeras'),
    undefined,
  );

  // Nordrassil (all eras)
  for (const era of [...ALL_RETAIL_ERAS, 'forever']) {
    const tree = getActiveLandmarks(era).find(l => l.id === 'nordrassil');
    assert.ok(tree, `Nordrassil should exist in ${era}`);
    assert.equal(tree.region, 'kalimdor');
    assert.equal(tree.zone, 'mount-hyjal');
  }
});

test('all 8 landmarks define valid showcase 3D IDs, valid coordinates across catalogs, and custom SVG emblems', () => {
  const expectedIds = [
    'dalaran',
    'dark-portal',
    'naxxramas',
    'acherus',
    'icecrown-citadel',
    'beledar',
    'sword-of-sargeras',
    'nordrassil',
  ];
  assert.deepEqual(WORLD_LANDMARKS.map(l => l.id), expectedIds);
  for (const landmark of WORLD_LANDMARKS) {
    assert.match(landmark.showcaseId, /^[a-z0-9-]+$/, `Invalid showcaseId for ${landmark.id}`);
    assert.ok(landmark.phases.length >= 1);
    const svg = landmarkEmblemSvg(landmark.id, landmark.phases[0].variant);
    assert.match(svg, /<g class="wl-glyph/, `Expected custom SVG emblem for ${landmark.id}`);
    assert.ok(normalizeEraId(landmark.phases[0].eras[0]).length > 0);
  }

  // Every active landmark resolves finite chart coordinates in Retail, Classic, and Forever
  for (const era of ['classic', 'burning-crusade', 'wrath', 'warlords', 'legion', 'battle-for-azeroth', 'the-war-within', 'midnight']) {
    const catalog = era === 'classic' ? editions.classic : editions.retail;
    for (const entry of getActiveLandmarks(era, { edition: catalog.id })) {
      const pt = landmarkChartPoint(catalog, entry, { scale: 1.5 });
      assert.ok(Array.isArray(pt) && pt.length === 2, `Missing chart point for ${entry.id} in ${era}`);
      assert.ok(Number.isFinite(pt[0]) && Number.isFinite(pt[1]), `Non-finite coordinates for ${entry.id} in ${era}`);
    }
  }
  for (const entry of getActiveLandmarks(foreverExpansion, { edition: 'forever' })) {
    const pt = landmarkChartPoint(editions.forever, entry, { scale: 1.5 });
    assert.ok(Array.isArray(pt) && Number.isFinite(pt[0]) && Number.isFinite(pt[1]));
  }
});

test('worldLandmarksOverlay renders clickable landmarks, integrates 3D Sword hit target, culls far side, and hides in Audio Tours & Cinematic Mode', () => {
  const retail = editions.retail;
  const midnight = expansionById.get('midnight');
  const site = silithusSwordSite(retail, midnight);
  const view = centeredView(...site, 1.4);
  const center = [600, 400];
  const radius = 320;
  const project = (x, y) => {
    const [sx, sy, depth] = projectSphere(x, y, view);
    return [center[0] + sx * radius, center[1] - sy * radius, depth];
  };

  const swordHit = projectSwordAnchor(site, view, center, radius, 1200, 800);
  assert.ok(swordHit?.visible, 'projectSwordAnchor should be visible when facing Silithus');
  assert.ok(swordHit.lengthPx > 20, 'projected 3D blade should have positive screen length');

  const farView = { ...view, yaw: view.yaw + Math.PI, pitch: -view.pitch };
  assert.equal(projectSwordAnchor(site, farView, center, radius, 1200, 800), null, 'Sword anchor should cull on back hemisphere');

  const baseState = {
    catalog: retail,
    edition: 'retail',
    expansion: midnight,
    region: null,
    zone: null,
    city: null,
    cinematic: false,
    audioTour: null,
    layoutEditing: false,
  };
  const markup = worldLandmarksOverlay(baseState, project, 1200, 800, 1.4, swordHit);
  assert.match(markup, /class="world-landmarks-layer"/);
  assert.match(markup, /data-action="world-landmark"/);
  assert.match(markup, /data-id="sword-of-sargeras"/);
  assert.match(markup, /Click to inspect in 3D/);
  assert.match(markup, /data-id="nordrassil"/);

  // Back hemisphere culling: return depth < 0 for every point
  const culled = worldLandmarksOverlay(baseState, () => [600, 400, -0.5], 1200, 800, 1.4, null);
  assert.equal(culled, '');

  // Outland view renders the Hellfire Peninsula Dark Portal
  const outlandMarkup = worldLandmarksOverlay(
    { ...baseState, region: 'outland', expansion: expansionById.get('burning-crusade') },
    () => [500, 350, 1],
    1200,
    800,
    1.2,
    null,
  );
  assert.match(outlandMarkup, /data-id="dark-portal"/);
  assert.match(outlandMarkup, /Hellfire Peninsula/);
  assert.doesNotMatch(outlandMarkup, /data-id="nordrassil"/);

  // Hidden cleanly during Cinematic Mode, Audio Tours, Layout Editing, and City maps
  assert.equal(worldLandmarksOverlay({ ...baseState, cinematic: true }, project, 1200, 800, 1.4, swordHit), '');
  assert.equal(worldLandmarksOverlay({ ...baseState, audioTour: { tour: { id: 'test' } } }, project, 1200, 800, 1.4, swordHit), '');
  assert.equal(worldLandmarksOverlay({ ...baseState, layoutEditing: true }, project, 1200, 800, 1.4, swordHit), '');
  assert.equal(worldLandmarksOverlay({ ...baseState, city: 'stormwind' }, project, 1200, 800, 1.4, swordHit), '');

  // resolveWorldLandmark helper resolves era-specific variants
  const wodPortal = resolveWorldLandmark('dark-portal', 'warlords', { world: 'azeroth' });
  assert.equal(wodPortal?.variant, 'iron-horde');
  assert.equal(wodPortal?.lighting, 'ember');
});

test('world-landmarks.js and silithus-sword.js keep initial Atlas 3D payload strictly 0 KB and hide cleanly in CSS during Audio Tours & Cinematic Mode', () => {
  const landmarksSrc = readFileSync(new URL('../src/world-landmarks.js', import.meta.url), 'utf8');
  const swordSrc = readFileSync(new URL('../src/silithus-sword.js', import.meta.url), 'utf8');
  const atlasCss = readFileSync(new URL('../src/atlas.css', import.meta.url), 'utf8');

  // Zero static 3D imports in either module
  const static3DImport = /^\s*import\s+[^;]*?(boss-viewer-3d|showcase-3d-manifest|boss-3d-manifest|boss-3d-engine)/m;
  assert.doesNotMatch(landmarksSrc, static3DImport, 'src/world-landmarks.js must not statically import 3D modules');
  assert.doesNotMatch(swordSrc, static3DImport, 'src/silithus-sword.js must not statically import 3D modules');

  // Dynamic import only inside click helper
  assert.match(landmarksSrc, /import\('\.\/boss-viewer-3d-ui\.js'\)/);

  // CSS explicitly hides landmarks during Audio Tours and Cinematic Mode and respects reduced motion
  assert.match(atlasCss, /\.workspace:is\(\[data-cinematic\],\s*\[data-audio-tour-immersive\][^)]*\)\s*:is\(\.world-landmarks-layer,\s*\.world-landmark\)/);
  assert.match(atlasCss, /html\[data-audio-tour-launching="true"\]\s*\.workspace\s*:is\(\.world-landmarks-layer,\s*\.world-landmark\)/);
  assert.match(atlasCss, /prefers-reduced-motion:\s*reduce[\s\S]*\.world-landmark--floating\s+\.world-landmark-float/);
});

test('All 8 world monuments expose tilt-down inspectCamera presets, canonical lore, grounded limb placement, and focusScale boost', () => {
  assert.equal(WORLD_LANDMARKS.length, 8);
  for (const lm of WORLD_LANDMARKS) {
    assert.ok(lm.inspectCamera && typeof lm.inspectCamera.scale === 'number' && typeof lm.inspectCamera.tiltRad === 'number',
      `${lm.id} should define inspectCamera preset`);
    assert.ok(lm.lore?.category && lm.lore?.summary, `${lm.id} should define lore category and summary`);
    assert.ok(Array.isArray(lm.lore.paragraphs) && lm.lore.paragraphs.length >= 1, `${lm.id} should define lore paragraphs`);
    assert.ok(Array.isArray(lm.lore.facts) && lm.lore.facts.length >= 3, `${lm.id} should define lore facts`);
  }

  // Nordrassil roots are sunk into the globe crust and tilt fades out on the limb (preserveTilt unset)
  const nordrassil = WORLD_LANDMARKS.find(l => l.id === 'nordrassil');
  assert.ok(nordrassil.mesh3d.sink >= 0.1, 'Nordrassil should sink its splayed roots into the globe surface');
  assert.ok(!nordrassil.mesh3d.preserveTilt, 'Nordrassil should stand perpendicular to the globe limb');

  // Icecrown Citadel clips its underground elevator shaft, locks 1:1 satellite scale (zoomDamp=0), and matches Blizzard MODF -25° yaw
  const icc = WORLD_LANDMARKS.find(l => l.id === 'icecrown-citadel');
  assert.ok(icc.mesh3d.clipMinY >= 0.33 && icc.mesh3d.clipMinY <= 0.38, 'Icecrown Citadel should clip underground shaft geometry');
  assert.equal(icc.mesh3d.zoomDamp, 0, 'Icecrown Citadel should hold true 1:1 cartographic ground scale across zoom levels');
  assert.ok(Math.abs(icc.mesh3d.yaw - (-0.436)) < 0.02, 'Icecrown Citadel yaw should match Northrend MODF -25° rotation');

  // Sword of Sargeras preserves its diagonal impact angle and aligns NNW-SSE with Silithus crater
  assert.equal(SWORD_PLACEMENT.preserveTilt, true);
  assert.ok(SWORD_PLACEMENT.yaw > 1.0 && SWORD_PLACEMENT.yaw < 1.35, 'Silithus sword yaw should align with NNW-SSE wound');

  // Outland Dark Portal slab pose uses negative pitch to tilt upright toward horizon
  const darkPortal = WORLD_LANDMARKS.find(l => l.id === 'dark-portal');
  assert.ok(darkPortal.inspectCamera.slabPose.pitch < -0.5, 'Outland slab focus pitch must be negative for upright horizon view');

  // active3DLandmarksForState applies focusScale boost to the focused monument only
  const retail = editions.retail;
  const midnight = expansionById.get('midnight');
  const active = active3DLandmarksForState(
    { catalog: retail, edition: 'retail', expansion: midnight, region: null, zone: null, city: null },
    { focusedId: 'nordrassil', focusProgress: 1 },
  );
  const focusedTree = active.find(d => d.id === 'nordrassil');
  const unfocusedSword = active.find(d => d.id === 'sword-of-sargeras');
  assert.ok(focusedTree?.placement?.focusScale > 1.05, 'Focused monument should receive focusScale boost');
  assert.equal(unfocusedSword?.placement?.focusScale ?? 1, 1, 'Unfocused monuments should stay at focusScale = 1');
});

test('world-landmark-gl.js cache-busts monument GLB URLs by showcase sizeBytes without static manifest import', async () => {
  const glSrc = readFileSync(new URL('../src/world-landmark-gl.js', import.meta.url), 'utf8');
  assert.doesNotMatch(glSrc, /^\s*import\s+[^;]*?showcase-3d-manifest/m, 'world-landmark-gl.js must keep manifest import lazy');
  const { resolveMonumentGlbUrl, SHOWCASE_GLB_BASE } = await import('../src/world-landmark-gl.js');
  const { showcase3DManifest } = await import('../src/showcase-3d-manifest.js');
  assert.equal(
    resolveMonumentGlbUrl('dalaran', showcase3DManifest),
    `${SHOWCASE_GLB_BASE}/dalaran.glb?v=${showcase3DManifest.dalaran.sizeBytes}`,
  );
  assert.equal(
    resolveMonumentGlbUrl('deathwing-cataclysm', showcase3DManifest),
    `https://models.wowcosmos.com/bosses/318.glb?v=${showcase3DManifest['deathwing-cataclysm'].sizeBytes}`,
  );
  assert.equal(resolveMonumentGlbUrl('unknown-monument', showcase3DManifest), `${SHOWCASE_GLB_BASE}/unknown-monument.glb`);
});
