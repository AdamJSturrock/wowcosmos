import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { CASC_REGION_ART_SUBRECTS } from '../src/terrain-3d.js';
import { CASC_WORLD_REGIONS } from '../src/streetview-world-coords.js';
import { regionChart } from '../src/map-projection.js';
import {
  PRE_CATA_TO_MINIMAP,
  ROUTE_DENSITY_STOPS,
  buildFarmingLoop,
  defaultGatheringState,
  formatSingleWaypoint,
  formatTomTomRoute,
  getZoneMatchingNodes,
  getZoneMatchingPois,
  isGatheringActive,
  matchesNodeFilter,
  resolvePlaceRect,
  resolveRoutePlan,
  shardForState,
  summarizeResources,
} from '../src/gathering.js';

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

  const isolated = { ...gs, categories: { herb: false, mine: false, fish: false, treasure: false, gas: false }, nodeId: 201 };
  assert.equal(isGatheringActive(isolated), true);
  assert.equal(matchesNodeFilter(201, catalog.nodes[201], isolated), true);
  assert.equal(matchesNodeFilter(401, catalog.nodes[401], isolated), false);
});

test('index.html wires left-sidebar Resources tab, gathering panel, canvas, and inspector card', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('href="/src/gathering.css"'));
  assert.ok(html.includes('data-tab="resources"'));
  assert.ok(html.includes('id="gathering-panel"') && html.includes('gathering-sidebar-panel'));
  assert.ok(html.includes('id="gathering-toggle"'));
  assert.ok(html.includes('class="globe-gathering"'));
  assert.ok(html.includes('id="gathering-node-card"'));
});
