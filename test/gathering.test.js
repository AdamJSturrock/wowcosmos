import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { CASC_REGION_ART_SUBRECTS } from '../src/terrain-3d.js';
import { CASC_WORLD_REGIONS } from '../src/streetview-world-coords.js';
import { localZoneChart, regionChart } from '../src/map-projection.js';
import {
  PRE_CATA_TO_MINIMAP,
  ROUTE_DENSITY_STOPS,
  buildFarmingLoop,
  defaultGatheringState,
  formatQuestWaypoints,
  formatSingleWaypoint,
  formatTomTomRoute,
  getQuestById,
  getZoneMatchingNodes,
  getZoneMatchingPois,
  isGatheringActive,
  loadQuestShard,
  matchesNodeFilter,
  resolvePlaceRect,
  resolveRoutePlan,
  resolveZoneCascBounds,
  shardForState,
  summarizeResources,
  wowheadUrl,
} from '../src/gathering.js';
import { wowheadUrl as wowheadUrlUi } from '../src/gathering-ui.js';
import {
  GROUND_ONLY_ZONES,
  astarZoneGrid,
  computeTerrainAwareLoop,
  defaultTravelMode,
} from '../src/terrain-router.js';
import { retailTransitRoutes } from '../src/travel.js';
import { portalLinksFor } from '../src/world-portals.js';
import { retailMaelstromWaters, routeOnSeaMask } from '../src/painted-travel.js';
import { retailVortex } from '../src/map-projection.js';

const loadJson = rel => JSON.parse(readFileSync(new URL(`../src/gathering/${rel}`, import.meta.url), 'utf8'));

const catalog = loadJson('catalog.json');
const iconAtlas = loadJson('icons-atlas.json');
const forever = loadJson('forever.json');
const classic = loadJson('classic.json');
const tbcWrath = loadJson('tbc-wrath.json');
const retail = loadJson('retail.json');
const poisForever = loadJson('pois-forever.json');
const poisClassic = loadJson('pois-classic.json');

test('shardForState strictly isolates WoW: Forever, Classic Era, TBC/Wrath, and Retail', () => {
  assert.equal(shardForState('forever', { id: 'forever' }).id, 'forever');
  assert.equal(shardForState('classic', { id: 'classic' }).id, 'classic');
  assert.equal(shardForState('retail', { id: 'burning-crusade' }).id, 'tbc-wrath');
  assert.equal(shardForState('retail', { id: 'wrath' }).id, 'tbc-wrath');
  assert.equal(shardForState('retail', { id: 'cataclysm' }).id, 'retail');
  assert.equal(shardForState('retail', { id: 'midnight', name: 'Midnight' }).id, 'retail');
  assert.equal(shardForState('forever', { id: 'forever' }).supportsSkillFilter, true);
  assert.equal(shardForState('retail', { id: 'midnight' }).supportsSkillFilter, false);
});

test('all gathering shards have valid coordinates, zero unknown node IDs, and 100% icon atlas coverage', () => {
  const unknownNames = Object.entries(catalog.nodes).filter(([, meta]) => meta.name.startsWith('Node #'));
  assert.equal(unknownNames.length, 0, `Found unknown node names: ${JSON.stringify(unknownNames.slice(0, 5))}`);

  for (const nid of Object.keys(catalog.nodes)) {
    const key = iconAtlas.nodeIcons[nid];
    assert.ok(key && iconAtlas.icons[key], `Missing icon mapping for nodeId ${nid}`);
  }
  for (const key of ['poi_quest', 'poi_flightmaster', 'poi_innkeeper', 'poi_banker', 'poi_repair', 'poi_vendor', 'poi_mailbox', 'poi_rare', 'class_mage', 'prof_alchemy']) {
    assert.ok(iconAtlas.icons[key], `Missing required icon key ${key}`);
  }

  for (const [label, shard] of [['forever', forever], ['classic', classic], ['tbc-wrath', tbcWrath], ['retail', retail]]) {
    const zoneEntries = Object.entries(shard.zones);
    assert.ok(zoneEntries.length >= 35, `${label} should cover >= 35 zones (got ${zoneEntries.length})`);
    for (const [zoneId, z] of zoneEntries) {
      assert.equal(z.nodes.length % 3, 0, `${label}/${zoneId} nodes array must be stride-3`);
      for (let i = 0; i < z.nodes.length; i += 3) {
        const nid = z.nodes[i];
        const x = z.nodes[i + 1];
        const y = z.nodes[i + 2];
        assert.ok(catalog.nodes[nid], `${label}/${zoneId} references missing catalog nodeId ${nid}`);
        assert.ok(x >= 0 && x <= 1000 && y >= 0 && y <= 1000, `${label}/${zoneId} coords out of bounds (${x}, ${y})`);
      }
    }
  }
});

test('minimap satellite calibration aligns Pre-Cataclysm Dun Morogh & Durotar accurately with CASC worldBounds', () => {
  const ek = editions.forever.regionById.get('eastern-kingdoms');
  const ekRect = regionChart(ek);
  const dmMinimap = resolvePlaceRect(editions.forever, 'dun-morogh', { basemap: 'minimap', edition: 'forever' });
  const dmParchment = resolvePlaceRect(editions.forever, 'dun-morogh', { basemap: 'art', edition: 'forever' });
  assert.ok(dmMinimap && dmParchment);
  // Satellite Dun Morogh sits south of Classic parchment Dun Morogh
  assert.ok(dmMinimap[1] > dmParchment[1] + 40, 'Minimap Dun Morogh rect should shift south to match CASC satellite terrain');

  // Verify Ironforge Gate (0.535, 0.35 in Dun Morogh) lands within 0.005 region UV of CASC world truth (-5030, -810)
  const ifX = dmMinimap[0] + 0.535 * dmMinimap[2];
  const ifY = dmMinimap[1] + 0.35 * dmMinimap[3];
  const regU = (ifX - ekRect[0]) / ekRect[2];
  const regV = (ifY - ekRect[1]) / ekRect[3];
  const wb = CASC_WORLD_REGIONS['eastern-kingdoms'].worldBounds;
  const sub = CASC_REGION_ART_SUBRECTS['eastern-kingdoms'];
  const truthU = sub[0] + ((wb.westY - (-810)) / (wb.westY - wb.eastY)) * sub[2];
  const truthV = sub[1] + ((wb.northX - (-5030)) / (wb.northX - wb.southX)) * sub[3];
  assert.ok(Math.abs(regU - truthU) < 0.005 && Math.abs(regV - truthV) < 0.005, `Ironforge minimap drift too large: (${regU - truthU}, ${regV - truthV})`);
  assert.ok(PRE_CATA_TO_MINIMAP['eastern-kingdoms'] && PRE_CATA_TO_MINIMAP.kalimdor);
});

test('WoW: Forever shard includes exclusive Forever zones and World POIs + Farmable Items', () => {
  for (const zoneId of ['mount-hyjal', 'zephras-isle', 'riverglades', 'shendralas', 'elwynn-forest']) {
    assert.ok(forever.zones[zoneId]?.nodes?.length > 30, `Forever gathering shard missing nodes for ${zoneId}`);
    assert.ok(poisForever.zones[zoneId]?.pois?.length >= 10, `Forever POI shard missing POIs for ${zoneId}`);
  }
  assert.equal(classic.zones['zephras-isle'], undefined, 'Classic Era must not contain Forever-only Zephras Isle');
  assert.equal(poisClassic.zones['zephras-isle'], undefined, 'Classic POI shard must not contain Forever-only Zephras Isle');
  assert.ok(poisForever.items.length >= 100, 'Forever POI shard should include farmable item drop sources');

  const gs = { ...defaultGatheringState(), poiCategories: { ...defaultGatheringState().poiCategories, quest: true, 'class-trainer': true } };
  assert.equal(isGatheringActive(gs), true);
  const elwynnPois = getZoneMatchingPois(poisForever, 'elwynn-forest', gs);
  assert.ok(elwynnPois.length >= 15, 'Elwynn Forest should have quests and class trainers');
});

test('tailored farming route planner supports profession targeting, specific resource targeting, and stop density', () => {
  const gs = { ...defaultGatheringState(), enabled: true, showRoute: true };
  const minePlan = resolveRoutePlan(forever, catalog, 'elwynn-forest', { ...gs, routeTarget: 'mine', routeDensity: 'fast' });
  assert.ok(minePlan.nodes.length > 50 && minePlan.nodes.every(n => n.meta.cat === 'mine'));
  assert.equal(minePlan.stopLimit, ROUTE_DENSITY_STOPS.fast);
  assert.ok(minePlan.loop.length <= ROUTE_DENSITY_STOPS.fast);
  assert.equal(minePlan.color, '#f2b84b');

  const herbPlan = resolveRoutePlan(forever, catalog, 'elwynn-forest', { ...gs, routeTarget: 'herb', routeDensity: 'full' });
  assert.ok(herbPlan.nodes.length > 50 && herbPlan.nodes.every(n => n.meta.cat === 'herb'));
  assert.equal(herbPlan.stopLimit, ROUTE_DENSITY_STOPS.full);
  assert.equal(herbPlan.color, '#58df7c');

  const copperPlan = resolveRoutePlan(forever, catalog, 'elwynn-forest', { ...gs, routeTarget: 'node:201', routeDensity: 'balanced' });
  assert.ok(copperPlan.nodes.every(n => n.nodeId === 201));
  assert.equal(copperPlan.label, 'Copper Vein Loop');

  const routeTxt = formatTomTomRoute(copperPlan.nodes, 'Elwynn Forest · Copper Vein', copperPlan.stopLimit);
  assert.ok(routeTxt.includes('WoWCosmos Farming Loop: Elwynn Forest · Copper Vein'));
  assert.ok(routeTxt.includes('/way #1429 '));

  const single = formatSingleWaypoint(copperPlan.nodes[0]);
  assert.match(single, /^\/way #1429 \d+\.\d \d+\.\d Copper Vein$/);

  const loop = buildFarmingLoop(copperPlan.nodes, 20);
  assert.ok(loop.length >= 2 && loop.length <= 20);
});

test('filtering by profession, search query, rare-only, skill cap, and isolated node works accurately', () => {
  const gs = defaultGatheringState();
  assert.equal(isGatheringActive(gs), false);
  gs.enabled = true;
  assert.equal(isGatheringActive(gs), true);

  const elwynnAll = getZoneMatchingNodes(forever, catalog, 'elwynn-forest', gs);
  assert.ok(elwynnAll.length > 200);

  const lowSkill = { ...gs, maxSkill: 10 };
  const hyjalLow = getZoneMatchingNodes(forever, catalog, 'mount-hyjal', lowSkill);
  const hyjalAll = getZoneMatchingNodes(forever, catalog, 'mount-hyjal', gs);
  assert.ok(hyjalAll.length > 50 && hyjalLow.length < hyjalAll.length);

  const rareHyjal = getZoneMatchingNodes(forever, catalog, 'mount-hyjal', { ...gs, rareOnly: true });
  assert.ok(rareHyjal.length > 0 && rareHyjal.every(n => n.meta.rare));

  const searchSummary = summarizeResources(forever, catalog, ['elwynn-forest'], { ...gs, query: 'peacebloom' });
  assert.equal(searchSummary.items.length, 1);
  assert.equal(searchSummary.items[0].name, 'Peacebloom');
  assert.equal(summarizeResources(forever, catalog, [], gs).allTotal, 0);

  const isolated = { ...gs, categories: { herb: false, mine: false, fish: false, treasure: false, gas: false }, nodeId: 201 };
  assert.equal(isGatheringActive(isolated), true);
  assert.equal(matchesNodeFilter(201, catalog.nodes[201], isolated), true);
  assert.equal(matchesNodeFilter(401, catalog.nodes[401], isolated), false);
});

test('index.html wires 2-tab left sidebar (Places | Resources) with Map Layers, gathering panel, Travel Routes, canvas, and inspector card', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('href="/src/gathering.css"'));
  assert.ok(html.includes('data-tab="places"'));
  assert.ok(html.includes('data-tab="resources"'));
  assert.equal(html.includes('data-tab="travel"'), false, 'Travel tab should be consolidated into Resources tab');
  assert.equal(html.includes('id="gathering-toggle"'), false, 'Redundant top-bar #gathering-toggle should be removed');
  assert.ok(html.includes('id="resources-tab-pane"'));
  assert.ok(html.includes('id="sidebar-layers-box"'));
  assert.ok(html.includes('id="levels-toggle"'));
  assert.ok(html.includes('id="gathering-panel"') && html.includes('gathering-sidebar-panel'));
  assert.ok(html.includes('id="travel-section"') && html.includes('id="travel-panel"'));
  assert.ok(html.includes('class="globe-gathering"'));
  assert.ok(html.includes('id="gathering-node-card"'));
});

test('all 4 quest dossier shards have valid coordinates, real objectives, 3D model refs, and 100% POI questId linkage', () => {
  const pairs = [
    ['forever', poisForever, loadJson('quests-forever.json')],
    ['classic', poisClassic, loadJson('quests-classic.json')],
    ['tbc-wrath', loadJson('pois-tbc-wrath.json'), loadJson('quests-tbc-wrath.json')],
    ['retail', loadJson('pois-retail.json'), loadJson('quests-retail.json')],
  ];
  for (const [label, poiShard, questShard] of pairs) {
    assert.ok(questShard.count >= 3000, `${label} should have >= 3000 quests (got ${questShard.count})`);
    const qMap = questShard.quests;
    let withObj = 0;
    let with3d = 0;
    for (const q of Object.values(qMap)) {
      if (Array.isArray(q.s)) {
        assert.ok(q.s[2] >= 0 && q.s[2] <= 1000 && q.s[3] >= 0 && q.s[3] <= 1000, `${label} invalid start coords`);
        if (q.s[4]) with3d++;
      }
      if (Array.isArray(q.o) && q.o.length) {
        withObj++;
        for (const obj of q.o) {
          if (obj.m3d) with3d++;
          assert.ok(typeof obj.n === 'string' && obj.n.length > 0, `${label} objective must have a label`);
          if (Array.isArray(obj.p)) {
            assert.equal(obj.p.length % 2, 0, `${label} objective p must be coordinate pairs`);
            for (const v of obj.p) {
              assert.ok(v >= 0 && v <= 1000, `${label} objective coord out of range: ${v}`);
            }
          }
        }
      }
    }
    assert.ok(withObj >= 1000, `${label} should have >= 1000 quests with plotted objectives`);
    assert.ok(with3d >= 20, `${label} should have >= 20 3D character model cross-references`);

    for (const z of Object.values(poiShard.zones)) {
      for (const poi of z.pois || []) {
        if (!Array.isArray(poi.q)) continue;
        for (const qTuple of poi.q) {
          assert.ok(qTuple.length >= 3 && qMap[String(qTuple[2])], `${label} POI ${poi.n} links missing questId ${qTuple[2]}`);
        }
      }
    }
  }

  // Verify iconic Wanted: Hogger quest dossier & /way export
  const foreverQuests = loadJson('quests-forever.json');
  const hogger = getQuestById(foreverQuests, 176);
  assert.ok(hogger && hogger.n.toLowerCase().includes('hogger'));
  assert.ok(hogger.o?.some(o => o.m3d === 'hogger'));
  const ways = formatQuestWaypoints(hogger);
  assert.ok(ways.includes('[!] Start:') && ways.includes('[Obj]') && ways.includes('[?] Turn-in:'));

  // Verify full-expansion Retail city & zone coverage (Classic -> Midnight) + rich quest text & item objectives
  const retailPois = loadJson('pois-retail.json');
  const retailQuests = loadJson('quests-retail.json');
  for (const placeId of [
    'stormwind-city', 'orgrimmar', 'ironforge', 'undercity', 'darnassus', 'thunder-bluff',
    'silvermoon-city', 'the-exodar', 'shattrath-city', 'dalaran-northrend',
    'stormshield', 'warspear', 'ashran', 'dalaran-broken-isles', 'boralus', 'dazaralor',
    'oribos', 'valdrakken', 'dornogal', 'undermine', 'karesh', 'harandar', 'zulaman', 'predacea',
  ]) {
    assert.ok(retailPois.zones[placeId]?.pois?.length >= 10, `Retail POI shard missing populated city/zone: ${placeId}`);
  }
  const stealing = getQuestById(retailQuests, 29763);
  assert.ok(stealing?.qt && stealing.qt.length > 40, 'Stealing Their Thunder should include full quest story text');
  assert.ok(stealing?.o?.some(o => o.n === "Ingvar's Head"), 'Stealing Their Thunder should resolve real Blizzard item objective name');
  assert.equal(stealing?.s?.[5], 24111, 'Stealing Their Thunder should preserve Defender Mordun NPC ID for Wowhead link');
});

test('Lost in Battle uses an interaction objective with the original map pin', async t => {
  t.mock.method(globalThis, 'fetch', async url => ({
    ok: true,
    json: async () => loadJson(url.split('/').at(-1)),
  }));
  for (const edition of ['classic', 'forever']) {
    const quest = getQuestById(await loadQuestShard(edition), 4921);
    const corpse = quest.o.find(objective => objective.n === 'Beaten Corpse');
    assert.equal(corpse.k, 'obj');
    assert.deepEqual(corpse.p, [493, 503]);
  }
});

test('era-aware Ground vs Flying travel mode and CASC A* terrain router detour around cliffs and water', () => {
  assert.equal(defaultTravelMode('forever', 'forever', 'eastern-kingdoms', 'dun-morogh'), 'ground');
  assert.equal(defaultTravelMode('classic', 'classic', 'kalimdor', 'durotar'), 'ground');
  assert.equal(defaultTravelMode('retail', 'burning-crusade', 'eastern-kingdoms', 'elwynn-forest'), 'ground');
  assert.equal(defaultTravelMode('retail', 'burning-crusade', 'outland', 'nagrand'), 'flying');
  assert.equal(defaultTravelMode('retail', 'wrath', 'northrend', 'icecrown'), 'flying');
  assert.equal(defaultTravelMode('retail', 'wrath', 'kalimdor', 'the-barrens'), 'ground');
  assert.equal(defaultTravelMode('retail', 'cataclysm', 'eastern-kingdoms', 'elwynn-forest'), 'flying');
  assert.equal(defaultTravelMode('retail', 'midnight', 'argus', 'krokuun'), 'ground');
  assert.equal(defaultTravelMode('retail', 'midnight', 'shadowlands', 'the-maw'), 'ground');
  assert.ok(GROUND_ONLY_ZONES.has('timeless-isle') && GROUND_ONLY_ZONES.has('zephras-isle'));

  // Synthetic 40x40 terrain with a vertical cliff wall across rows 0..27 at x=20 and dry valley pass at rows 30..39
  const size = 40;
  const elev = new Float32Array(size * size).fill(0.2);
  const water = new Uint8Array(size * size);
  for (let y = 0; y <= 27; y++) {
    for (let x = 18; x <= 22; x++) elev[y * size + x] = 0.92;
  }
  const grid = { width: size, height: size, elev, water, waterLevel: 0 };
  const path = astarZoneGrid(grid, [0.15, 0.3], [0.85, 0.3]);
  assert.ok(path.length >= 3, 'A* should detour south around the impassable cliff wall');
  const maxV = Math.max(...path.map(p => p[1]));
  assert.ok(maxV > 0.68, `Expected valley detour south (maxV=${maxV})`);

  const loopRes = computeTerrainAwareLoop([{ x: 0.15, y: 0.3 }, { x: 0.85, y: 0.3 }], {
    mode: 'ground',
    regionGrid: grid,
    zoneBoundsOnCasc: [0, 0, 1, 1],
  });
  assert.equal(loopRes.terrainAware, true);
  assert.ok(loopRes.polyline.length > 3);
  assert.equal(loopRes.orderedStops.length, 2);

  // Physical-scale CASC DEM test: a realistic 40-degree ridge (dz=0.04 on zRange=2500yd, 3000yd zone)
  // that the old hardcoded 0.065 threshold ignored must now force a clean valley detour AND
  // terrain-aware stop ordering must group stops on each side of a deep lake/ridge rather than ping-ponging.
  const ps = 48;
  const pElev = new Float32Array(ps * ps).fill(0.2);
  const pWater = new Uint8Array(ps * ps);
  // Central vertical lake/bay from y=4..43 at x=20..27 (deep water barrier with narrow north/south bridges)
  for (let y = 4; y <= 43; y++) {
    for (let x = 20; x <= 27; x++) pWater[y * ps + x] = 1;
  }
  // Realistic mountain ridge in west half (zRange=2500yd -> 0.05 = 125yd rise over ~64yd cell)
  for (let y = 0; y <= 30; y++) {
    for (let x = 10; x <= 14; x++) pElev[y * ps + x] = 0.25;
  }
  const physGrid = {
    width: ps,
    height: ps,
    elev: pElev,
    water: pWater,
    waterLevel: 0,
    zRange: 2500,
    widthYards: 3000,
    heightYards: 3000,
  };
  const ridgePath = astarZoneGrid(
    { ...physGrid, cellWidthYards: 3000 / (ps - 1), cellHeightYards: 3000 / (ps - 1) },
    [0.12, 0.25],
    [0.36, 0.25],
  );
  assert.ok(Math.max(...ridgePath.map(p => p[1])) > 0.62, 'Physical-slope A* must detour around a realistic 45+ deg WoW mountain ridge');

  // 4 stops: 2 west of lake, 2 east of lake -> terrain-aware ordering must visit both west stops contiguously (no double lake crossing)
  const lakeStops = [
    { x: 0.15, y: 0.25, nodeId: 201, meta: { name: 'Copper Vein' } },
    { x: 0.75, y: 0.28, nodeId: 201, meta: { name: 'Copper Vein' } },
    { x: 0.15, y: 0.72, nodeId: 201, meta: { name: 'Copper Vein' } },
    { x: 0.75, y: 0.75, nodeId: 201, meta: { name: 'Copper Vein' } },
  ];
  const gndLoop = computeTerrainAwareLoop(lakeStops, {
    mode: 'ground',
    regionGrid: physGrid,
    zoneBoundsOnCasc: [0, 0, 1, 1],
  });
  assert.equal(gndLoop.terrainAware, true);
  assert.equal(gndLoop.orderedStops.length, 4);
  // Count how many times consecutive stops cross x=0.5 (the lake): optimal closed loop crosses exactly twice, not 4 times
  let crossings = 0;
  for (let i = 0; i < 4; i++) {
    const a = gndLoop.orderedStops[i].x < 0.5;
    const b = gndLoop.orderedStops[(i + 1) % 4].x < 0.5;
    if (a !== b) crossings++;
  }
  assert.equal(crossings, 2, `Ground stop ordering should cross the lake barrier only twice (got ${crossings})`);

  // Memoization check: identical call returns cached object instantly
  const gndLoop2 = computeTerrainAwareLoop(lakeStops, {
    mode: 'ground',
    regionGrid: physGrid,
    zoneBoundsOnCasc: [0, 0, 1, 1],
  });
  assert.strictEqual(gndLoop, gndLoop2, 'computeTerrainAwareLoop should memoize repeated calls on the same terrain grid');

  // preserveOrder option in formatTomTomRoute preserves ground-ordered stop sequence
  const preservedTxt = formatTomTomRoute(gndLoop.orderedStops, 'Test Ground', 10, { preserveOrder: true });
  assert.ok(preservedTxt.includes(`1. Copper Vein`) && preservedTxt.includes(`${(gndLoop.orderedStops[0].x * 100).toFixed(1)}`));

  const dmBounds = resolveZoneCascBounds(editions.forever, 'dun-morogh', { edition: 'forever' });
  assert.ok(Array.isArray(dmBounds) && dmBounds.length === 4 && dmBounds[2] > dmBounds[0] && dmBounds[3] > dmBounds[1]);
});

test('retail inter-continental boats, zeppelins, and capital portal rooms are complete and era-gated', () => {
  assert.ok(retailTransitRoutes.length >= 20);
  assert.ok(retailTransitRoutes.some(r => r.mode === 'boat' && r.from.region === 'eastern-kingdoms' && r.to.region === 'kul-tiras'));
  assert.ok(retailTransitRoutes.some(r => r.mode === 'zeppelin' && r.from.region === 'kalimdor' && r.to.region === 'dragon-isles'));
  assert.ok(retailTransitRoutes.some(r => r.mode === 'portal' && r.to.region === 'khaz-algar'));

  const swPortals = portalLinksFor({ edition: 'retail', expansion: { id: 'midnight', year: 2026 } }, 'stormwind-city');
  const orgPortals = portalLinksFor({ edition: 'retail', expansion: { id: 'midnight', year: 2026 } }, 'orgrimmar');
  assert.ok(swPortals.length >= 6, `Stormwind should have rich portal room links (got ${swPortals.length})`);
  assert.ok(orgPortals.length >= 6, `Orgrimmar should have rich portal room links (got ${orgPortals.length})`);

  // Verify Retail boat sea-lane A* routes cleanly around BOTH the Maelstrom AND expansion islands
  const [mx, my] = retailVortex;
  const islandX = mx + 120;
  const islandY = my;
  const isIsland = (x, y) => Math.hypot(x - islandX, y - islandY) <= 36;
  const seaPath = routeOnSeaMask(isIsland, [mx - 120, my], [islandX + 90, my]);
  assert.ok(Array.isArray(seaPath) && seaPath.length >= 4, 'Boat should curve around both Maelstrom and expansion island');
  for (const [x, y] of seaPath.slice(1, -1)) {
    assert.equal(retailMaelstromWaters(x, y), false, `Boat point (${x}, ${y}) entered Maelstrom`);
    assert.equal(isIsland(x, y), false, `Boat point (${x}, ${y}) crossed expansion island landmass`);
  }
});

test('resolvePlaceRect aligns capital cities with localZoneChart in both artwork and minimap modes', () => {
  const checks = [
    [editions.forever, 'stormwind', 'forever', 'forever'],
    [editions.forever, 'orgrimmar', 'forever', 'forever'],
    [editions.forever, 'ironforge', 'forever', 'forever'],
    [editions.classic, 'stormwind-city', 'classic', 'classic'],
    [editions.classic, 'undercity', 'classic', 'classic'],
    [editions.retail, 'stormwind-city', 'retail', 'midnight'],
    [editions.retail, 'orgrimmar', 'retail', 'midnight'],
    [editions.retail, 'dornogal', 'retail', 'the-war-within'],
    [editions.retail, 'valdrakken', 'retail', 'dragonflight'],
    [editions.retail, 'silvermoon-city', 'retail', 'midnight'],
  ];

  for (const [cat, cityId, edition, expansion] of checks) {
    const zone = cat.zoneById.get(cityId);
    assert.ok(zone, `Expected capital ${cityId} in ${edition} catalog`);
    assert.equal(zone.kind, 'capital', `${cityId} should have kind === 'capital'`);
    const region = cat.regionById.get(zone.region);
    assert.ok(region, `Expected region for ${cityId}`);
    const expected = localZoneChart(region, zone);
    const artRect = resolvePlaceRect(cat, cityId, { basemap: 'artwork', edition, expansion });
    const miniRect = resolvePlaceRect(cat, cityId, { basemap: 'minimap', edition, expansion });
    assert.deepEqual(artRect, expected, `${cityId} (${edition}) artwork rect should equal localZoneChart`);
    assert.deepEqual(miniRect, expected, `${cityId} (${edition}) minimap rect should equal localZoneChart`);
  }

  // Also verify every capital across all three catalogs matches localZoneChart in both basemap modes
  for (const [edKey, cat] of Object.entries(editions)) {
    const exp = edKey === 'retail' ? 'midnight' : edKey;
    for (const zone of cat.zoneById.values()) {
      if (zone.kind !== 'capital') continue;
      const region = cat.regionById.get(zone.region);
      if (!region || region.standaloneChart) continue;
      const expected = localZoneChart(region, zone);
      assert.deepEqual(resolvePlaceRect(cat, zone.id, { basemap: 'artwork', edition: edKey, expansion: exp }), expected);
      assert.deepEqual(resolvePlaceRect(cat, zone.id, { basemap: 'minimap', edition: edKey, expansion: exp }), expected);
    }
  }
});

test('wowheadUrl generates era-accurate links for Forever, Classic, TBC, Wrath, Cataclysm, MoP, and Retail WoD-Midnight', () => {
  assert.equal(wowheadUrl, wowheadUrlUi, 'wowheadUrl should be exported identically from gathering.js and gathering-ui.js');
  assert.equal(wowheadUrl('quest', 176, 'forever', 'forever'), '');
  assert.equal(wowheadUrl('item', 2589, 'forever'), '');
  assert.equal(wowheadUrl('npc', 448, 'classic', { id: 'classic' }), 'https://www.wowhead.com/classic/npc=448');
  assert.equal(wowheadUrl('quest', 10000, 'retail', 'burning-crusade'), 'https://www.wowhead.com/tbc/quest=10000');
  assert.equal(wowheadUrl('npc', 19641, 'retail', { id: 'burning-crusade' }), 'https://www.wowhead.com/tbc/npc=19641');
  assert.equal(wowheadUrl('quest', 12000, 'retail', 'wrath'), 'https://www.wowhead.com/wotlk/quest=12000');
  assert.equal(wowheadUrl('object', 1732, 'retail', { id: 'cataclysm' }), 'https://www.wowhead.com/cata/object=1732');
  assert.equal(wowheadUrl('item', 72092, 'retail', 'mists'), 'https://www.wowhead.com/mop-classic/item=72092');

  for (const exp of ['warlords', 'legion', 'battle-for-azeroth', 'shadowlands', 'dragonflight', 'the-war-within', 'midnight']) {
    assert.equal(
      wowheadUrl('quest', 78458, 'retail', { id: exp }),
      'https://www.wowhead.com/quest=78458',
      `Retail expansion ${exp} should link to main Wowhead`,
    );
  }
  assert.equal(wowheadUrl('npc', null, 'retail', 'midnight'), '');
  assert.equal(wowheadUrl('', 123, 'retail', 'midnight'), '');
});

test('capital cities are enabled for gathering/POI rendering, toggling, navigation, and card persistence', () => {
  const appSrc = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const globeSrc = readFileSync(new URL('../src/globe.js', import.meta.url), 'utf8');
  const gathSrc = readFileSync(new URL('../src/gathering.js', import.meta.url), 'utf8');
  const uiSrc = readFileSync(new URL('../src/gathering-ui.js', import.meta.url), 'utf8');

  // app.js: toggle button & node card must NOT be hidden/closed by state.city, and onNavigateZone handles capitals
  assert.equal(appSrc.includes('gatheringToggleBtn.hidden = instancesFilterEl.hidden || Boolean(state.city)'), false);
  assert.equal(appSrc.includes('if (instancesFilterEl.hidden || state.city)'), false);
  assert.ok(appSrc.includes("z.kind === 'capital' ? 'city' : 'zone'"));

  // globe.js: gActive must NOT exclude !state.city
  const gActiveMatch = globeSrc.match(/const gActive\s*=\s*[^;]+;/);
  assert.ok(gActiveMatch, 'Expected gActive declaration in globe.js');
  assert.equal(gActiveMatch[0].includes('state.city'), false, `gActive must not disable rendering in cities: ${gActiveMatch[0]}`);

  // gathering.js: render() must NOT early-exit on state.city and must prioritize state.city for focusedZoneId
  assert.ok(gathSrc.includes('state.city ||\n      state.zone ||') || gathSrc.includes('state.city || state.zone'));
  const renderBlock = gathSrc.slice(gathSrc.indexOf('function render({'), gathSrc.indexOf('const shardInfo = shardForState'));
  assert.equal(renderBlock.includes('state.city'), false, 'gathering.js render() must not early-exit on state.city');

  // gathering-ui.js: sync() & showQuestDossier() must use state.city || state.zone
  assert.ok(uiSrc.includes('const currentPlace = state.city || state.zone;'));
  assert.ok(uiSrc.includes('(state.city || state.zone) !== qZoneId'));
});

test('quest exports use the corresponding zone map for each waypoint', () => {
  const quest = {
    n: 'A Long Journey',
    z: 'source',
    m: 11,
    s: ['Start', 'source', 100, 200],
    o: [{ n: 'Lookout', z: 'middle', p: [300, 400] }],
    e: ['End', 'target', 500, 600],
  };
  const waypoints = formatQuestWaypoints(quest, null, zone => ({ middle: 22, target: 33 })[zone]);
  const [, start, objective, end] = waypoints.split('\n');
  assert.match(start, /^\/way #11 10\.0 20\.0 /);
  assert.match(objective, /^\/way #22 30\.0 40\.0 /);
  assert.match(end, /^\/way #33 50\.0 60\.0 /);
  assert.equal(formatQuestWaypoints({ n: 'No waypoints' }), '');
});

test('all 4 shards enforce era purity, complete Forever resources & fishing, Gas Clouds, and restored Retail zones', () => {
  const EXP_ORDER = [
    'classic', 'burning-crusade', 'wrath', 'cataclysm', 'mists', 'warlords',
    'legion', 'battle-for-azeroth', 'shadowlands', 'dragonflight', 'the-war-within', 'midnight',
  ];

  // 1. Era purity: Forever & Classic must contain zero post-Classic nodes; TBC/Wrath must contain zero post-Wrath nodes
  for (const [label, shard, maxExpIdx] of [
    ['forever', forever, 0],
    ['classic', classic, 0],
    ['tbc-wrath', tbcWrath, 2],
  ]) {
    for (const [zid, z] of Object.entries(shard.zones)) {
      for (let i = 0; i < z.nodes.length; i += 3) {
        const meta = catalog.nodes[z.nodes[i]];
        const idx = EXP_ORDER.indexOf(meta?.exp);
        assert.ok(
          idx === -1 || idx <= maxExpIdx,
          `${label}/${zid} contains off-era node ${meta?.name} (${meta?.exp})`,
        );
      }
    }
  }

  // Darkshore in Forever/Classic/TBC-Wrath must have zero Northrend fish (Dragonfin Angelfish=123, Imperial Manta Ray=128)
  for (const [label, shard] of [['forever', forever], ['classic', classic], ['tbc-wrath', tbcWrath]]) {
    const ds = shard.zones.darkshore?.nodes || [];
    for (let i = 0; i < ds.length; i += 3) {
      assert.notEqual(ds[i], 123, `${label}/darkshore must not contain Northrend Dragonfin Angelfish`);
      assert.notEqual(ds[i], 128, `${label}/darkshore must not contain Northrend Imperial Manta Ray`);
    }
  }

  // 2. Forever fishing coverage across >= 40 zones/capitals, including key lakes/coasts and capitals
  const countCat = (shard, zid, cat) => {
    const arr = shard.zones[zid]?.nodes || [];
    let n = 0;
    for (let i = 0; i < arr.length; i += 3) {
      if (catalog.nodes[arr[i]]?.cat === cat) n++;
    }
    return n;
  };
  const foreverFishZones = Object.keys(forever.zones).filter(zid => countCat(forever, zid, 'fish') > 0);
  assert.ok(foreverFishZones.length >= 40, `Expected >= 40 Forever places with fishing spots (got ${foreverFishZones.length})`);
  for (const zid of ['darkshore', 'elwynn-forest', 'redridge-mountains', 'azshara', 'westfall', 'moonglade', 'the-hinterlands', 'stormwind']) {
    assert.ok(countCat(forever, zid, 'fish') >= 25, `Forever ${zid} should have rich fishing spots`);
  }

  // Capitals in Forever/Classic must only contain fishing spots (no leaked outdoor herbs/mines)
  for (const cap of ['stormwind', 'orgrimmar', 'darnassus', 'thunder-bluff', 'undercity', 'ironforge']) {
    assert.equal(countCat(forever, cap, 'herb'), 0, `Forever capital ${cap} must not contain outdoor herbs`);
    assert.equal(countCat(forever, cap, 'mine'), 0, `Forever capital ${cap} must not contain outdoor mines`);
  }

  // Forever exclusive zones have full herbs, mines, and treasures
  assert.ok(countCat(forever, 'mount-hyjal', 'treasure') >= 20, 'Mount Hyjal should include Forever treasures');
  assert.ok(countCat(forever, 'riverglades', 'treasure') >= 20, 'Riverglades should include Forever treasures');
  assert.ok(countCat(forever, 'zephras-isle', 'treasure') >= 20, 'Zephras Isle should include Forever Dented Chests');

  // 3. Gas Clouds restored in both TBC/Wrath and Retail
  const countShardCat = (shard, cat) => Object.keys(shard.zones).reduce((s, zid) => s + countCat(shard, zid, cat), 0);
  assert.ok(countShardCat(tbcWrath, 'gas') >= 200, 'TBC/Wrath shard must include Outland & Northrend Gas Clouds');
  assert.ok(countShardCat(retail, 'gas') >= 200, 'Retail shard must include Outland & Northrend Gas Clouds');

  // 4. Retail Midnight & restored zones use clean canonical mapIds
  assert.equal(retail.zones['eversong-woods']?.mapId, 2395, 'Retail Eversong Woods must use Midnight mapId 2395');
  assert.equal(tbcWrath.zones['eversong-woods']?.mapId, 94, 'TBC/Wrath Eversong Woods must use TBC mapId 94');
  for (const zid of ['the-coiled-isle', 'hub', 'gilneas-city', 'thunder-totem', 'hrothgars-landing']) {
    assert.ok(retail.zones[zid]?.nodes?.length > 0, `Retail shard missing restored zone ${zid}`);
  }
});
