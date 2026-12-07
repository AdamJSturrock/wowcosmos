import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  buildFarmingLoop,
  defaultGatheringState,
  formatSingleWaypoint,
  formatTomTomRoute,
  getZoneMatchingNodes,
  isGatheringActive,
  matchesNodeFilter,
  shardForState,
  summarizeResources,
} from '../src/gathering.js';

const loadJson = rel => JSON.parse(readFileSync(new URL(`../src/gathering/${rel}`, import.meta.url), 'utf8'));

const catalog = loadJson('catalog.json');
const forever = loadJson('forever.json');
const classic = loadJson('classic.json');
const tbcWrath = loadJson('tbc-wrath.json');
const retail = loadJson('retail.json');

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

test('all gathering shards have valid coordinates, zero unknown node IDs, and rich coverage', () => {
  const unknownNames = Object.entries(catalog.nodes).filter(([, meta]) => meta.name.startsWith('Node #'));
  assert.equal(unknownNames.length, 0, `Found unknown node names: ${JSON.stringify(unknownNames.slice(0, 5))}`);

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

test('WoW: Forever shard includes exclusive Forever zones and differs from Classic Era', () => {
  for (const zoneId of ['mount-hyjal', 'zephras-isle', 'riverglades', 'shendralas', 'elwynn-forest']) {
    assert.ok(forever.zones[zoneId]?.nodes?.length > 30, `Forever shard missing nodes for ${zoneId}`);
  }
  assert.equal(classic.zones['zephras-isle'], undefined, 'Classic Era must not contain Forever-only Zephras Isle');
  assert.equal(classic.zones['riverglades'], undefined, 'Classic Era must not contain Forever-only Riverglades');

  const foreverSummary = summarizeResources(forever, catalog, null, null);
  assert.ok(foreverSummary.catCounts.herb > 5000, 'Forever should have thousands of herb nodes');
  assert.ok(foreverSummary.catCounts.mine > 3000, 'Forever should have thousands of mining nodes');
  assert.ok(foreverSummary.catCounts.fish > 200, 'Forever should include fishing pool nodes');
  assert.ok(foreverSummary.catCounts.treasure > 500, 'Forever should include treasure chest nodes');
});

test('filtering by profession, search query, rare-only, skill cap, and isolated node works accurately', () => {
  const gs = defaultGatheringState();
  assert.equal(isGatheringActive(gs), false);

  gs.enabled = true;
  assert.equal(isGatheringActive(gs), true);

  const elwynnAll = getZoneMatchingNodes(forever, catalog, 'elwynn-forest', gs);
  assert.ok(elwynnAll.length > 200);

  // Filter strictly to Copper Vein (skill 1) vs high-skill herbs
  const lowSkill = { ...gs, maxSkill: 10 };
  const hyjalLow = getZoneMatchingNodes(forever, catalog, 'mount-hyjal', lowSkill);
  const hyjalAll = getZoneMatchingNodes(forever, catalog, 'mount-hyjal', gs);
  assert.ok(hyjalAll.length > 50);
  assert.ok(hyjalLow.length < hyjalAll.length, 'Max skill 10 should hide high-skill Mount Hyjal nodes');

  // Rare-only filter
  const rareHyjal = getZoneMatchingNodes(forever, catalog, 'mount-hyjal', { ...gs, rareOnly: true });
  assert.ok(rareHyjal.length > 0 && rareHyjal.every(n => n.meta.rare));

  // Search query filter
  const searchSummary = summarizeResources(forever, catalog, ['elwynn-forest'], { ...gs, query: 'peacebloom' });
  assert.equal(searchSummary.items.length, 1);
  assert.equal(searchSummary.items[0].name, 'Peacebloom');

  // Single-node isolation overrides category toggles
  const isolated = { ...gs, categories: { herb: false, mine: false, fish: false, treasure: false, gas: false }, nodeId: 201 };
  assert.equal(isGatheringActive(isolated), true);
  assert.equal(matchesNodeFilter(201, catalog.nodes[201], isolated), true);
  assert.equal(matchesNodeFilter(401, catalog.nodes[401], isolated), false);
});

test('farming loop generator and TomTom /way export produce clean, valid waypoints', () => {
  const gs = { ...defaultGatheringState(), enabled: true, nodeId: 201 }; // Copper Vein
  const nodes = getZoneMatchingNodes(forever, catalog, 'elwynn-forest', gs);
  assert.ok(nodes.length > 50);

  const single = formatSingleWaypoint(nodes[0]);
  assert.match(single, /^\/way #1429 \d+\.\d \d+\.\d Copper Vein$/);

  const loop = buildFarmingLoop(nodes, 20);
  assert.ok(loop.length >= 2 && loop.length <= 20);

  const routeTxt = formatTomTomRoute(nodes, 'Elwynn Forest');
  assert.ok(routeTxt.includes('WoWCosmos Farming Loop: Elwynn Forest'));
  assert.ok(routeTxt.includes('/way #1429 '));
});

test('index.html wires gathering stylesheet, canvas, toggle popover, and node card', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('href="/src/gathering.css"'));
  assert.ok(html.includes('id="gathering-toggle"') && html.includes('popovertarget="gathering-panel"'));
  assert.ok(html.includes('id="gathering-panel"') && html.includes('popover="auto"'));
  assert.ok(html.includes('class="globe-gathering"'));
  assert.ok(html.includes('id="gathering-node-card"'));
});
