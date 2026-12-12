import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  FALLBACK_STREETVIEW_CATALOG,
  STREETVIEW_CDN_BASE,
  STREETVIEW_REGIONS,
  deriveStreetViewRoads,
  filterNodesByEra,
  filterNodesByPool,
  filterNodesByRegion,
  findNearestNode,
  loadStreetViewCatalog,
  wowYardsBetween,
} from '../src/streetview-data.js';
import { createStreetViewCoverageLayer } from '../src/streetview-coverage.js';
import { createPegmanController, createWayfarerPegmanSvg } from '../src/streetview-pegman.js';
import { createStandalonePanoStage, createStreetViewViewer } from '../src/streetview-viewer.js';

const viewerSource = readFileSync(new URL('../src/streetview-viewer.js', import.meta.url), 'utf8');
const viewerCss = readFileSync(new URL('../src/streetview-viewer.css', import.meta.url), 'utf8');
const pegmanSource = readFileSync(new URL('../src/streetview-pegman.js', import.meta.url), 'utf8');

test('FALLBACK_STREETVIEW_CATALOG has 64+ valid nodes across all major continents with valid links', () => {
  assert.ok(Array.isArray(FALLBACK_STREETVIEW_CATALOG), 'Catalog must be an array');
  assert.ok(
    FALLBACK_STREETVIEW_CATALOG.length >= 64,
    `Expected at least 64 fallback nodes, got ${FALLBACK_STREETVIEW_CATALOG.length}`,
  );

  const ids = new Set();
  const byRegion = new Map();

  for (const node of FALLBACK_STREETVIEW_CATALOG) {
    assert.ok(typeof node.id === 'string' && node.id.length > 2, `Invalid id: ${node.id}`);
    assert.ok(!ids.has(node.id), `Duplicate node id: ${node.id}`);
    ids.add(node.id);

    assert.ok(typeof node.provider === 'string' && node.provider.length > 0, `Missing provider on ${node.id}`);
    assert.ok(typeof node.name === 'string' && node.name.length > 0, `Missing name on ${node.id}`);
    assert.ok(typeof node.subzone === 'string' && node.subzone.length > 0, `Missing subzone on ${node.id}`);
    assert.ok(typeof node.zoneId === 'string' && node.zoneId.length > 0, `Missing zoneId on ${node.id}`);
    assert.ok(STREETVIEW_REGIONS[node.regionId], `Unknown regionId "${node.regionId}" on ${node.id}`);
    assert.ok(Array.isArray(node.eraMask) && node.eraMask.length > 0, `Invalid eraMask on ${node.id}`);
    assert.ok(Number.isInteger(node.mapId), `Invalid mapId on ${node.id}`);

    assert.ok(
      Array.isArray(node.worldPos) && node.worldPos.length === 3 && node.worldPos.every(Number.isFinite),
      `Invalid worldPos on ${node.id}`,
    );
    assert.ok(
      Array.isArray(node.zoneUv) && node.zoneUv.length === 2
        && node.zoneUv.every(v => Number.isFinite(v) && v >= 0 && v <= 1),
      `Invalid zoneUv on ${node.id}`,
    );
    assert.ok(
      Array.isArray(node.worldUv) && node.worldUv.length === 2
        && node.worldUv.every(v => Number.isFinite(v) && v >= 0 && v <= 1),
      `Invalid worldUv on ${node.id}`,
    );

    assert.ok(Number.isFinite(node.northYawDeg), `Invalid northYawDeg on ${node.id}`);
    assert.ok(Number.isFinite(node.defaultYawDeg), `Invalid defaultYawDeg on ${node.id}`);
    assert.ok(
      Number.isFinite(node.difficultyWeight) && node.difficultyWeight >= 100 && node.difficultyWeight <= 200,
      `difficultyWeight out of [100, 200] on ${node.id}: ${node.difficultyWeight}`,
    );
    assert.ok(typeof node.loreSnippet === 'string' && node.loreSnippet.length > 12, `Missing loreSnippet on ${node.id}`);
    assert.ok(Array.isArray(node.palette) && node.palette.length === 4, `Invalid palette on ${node.id}`);
    assert.ok(Array.isArray(node.tags) && node.tags.length > 0, `Missing tags on ${node.id}`);
    assert.ok(
      node.assets?.thumb?.startsWith(STREETVIEW_CDN_BASE)
        && node.assets?.mid?.startsWith(STREETVIEW_CDN_BASE)
        && node.assets?.full?.startsWith(STREETVIEW_CDN_BASE),
      `Invalid assets URLs on ${node.id}`,
    );

    byRegion.set(node.regionId, (byRegion.get(node.regionId) || 0) + 1);
  }

  // Verify continent coverage counts
  assert.ok((byRegion.get('eastern-kingdoms') || 0) >= 14);
  assert.ok((byRegion.get('kalimdor') || 0) >= 12);
  assert.ok((byRegion.get('outland') || 0) >= 6);
  assert.ok((byRegion.get('northrend') || 0) >= 8);
  assert.ok((byRegion.get('pandaria') || 0) >= 5);
  assert.ok((byRegion.get('draenor') || 0) >= 4);
  assert.ok((byRegion.get('broken-isles') || 0) >= 5);
  assert.ok((byRegion.get('kul-tiras') || 0) + (byRegion.get('zandalar') || 0) >= 4);
  assert.ok(
    (byRegion.get('dragon-isles') || 0) + (byRegion.get('khaz-algar') || 0) + (byRegion.get('quelthalas') || 0) >= 6,
  );

  // Validate all links point to valid IDs with valid bearing & distance
  let linkedNodeCount = 0;
  for (const node of FALLBACK_STREETVIEW_CATALOG) {
    assert.ok(Array.isArray(node.links));
    if (node.links.length > 0) linkedNodeCount++;
    for (const link of node.links) {
      assert.ok(ids.has(link.to), `Broken link target "${link.to}" on ${node.id}`);
      assert.notEqual(link.to, node.id, `Self-link on ${node.id}`);
      assert.ok(Number.isFinite(link.bearingDeg) && link.bearingDeg >= 0 && link.bearingDeg < 360);
      assert.ok(Number.isFinite(link.distYards) && link.distYards > 0);
    }
  }

  const roads = deriveStreetViewRoads(FALLBACK_STREETVIEW_CATALOG);
  assert.ok(roads.length >= 25, `Expected dense connected road network, got ${roads.length} road segments`);
  assert.ok(linkedNodeCount >= 35, `Expected 35+ nodes in connected chains, got ${linkedNodeCount}`);
});

test('filterNodesByEra, filterNodesByRegion, and filterNodesByPool work accurately', () => {
  const classicNodes = filterNodesByEra(FALLBACK_STREETVIEW_CATALOG, 'classic');
  assert.ok(classicNodes.some(n => n.id === 'ek-stormwind-gates'));
  assert.ok(classicNodes.some(n => n.id === 'kal-orgrimmar-gate'));
  assert.ok(classicNodes.some(n => n.id === 'kal-darnassus-temple-gardens'));
  assert.ok(!classicNodes.some(n => n.regionId === 'northrend'), 'Northrend should not exist in Classic');
  assert.ok(!classicNodes.some(n => n.regionId === 'outland'), 'Outland should not exist in Classic');
  assert.ok(!classicNodes.some(n => n.id === 'kal-silithus-sword-crater'), 'Silithus Sword should not exist in Classic');

  const midnightNodes = filterNodesByEra(FALLBACK_STREETVIEW_CATALOG, 'midnight');
  assert.ok(midnightNodes.some(n => n.id === 'ka-dornogal-foundation'));
  assert.ok(midnightNodes.some(n => n.id === 'qt-eversong-sunwell-overlook'));
  assert.ok(!midnightNodes.some(n => n.id === 'kal-darnassus-temple-gardens'), 'Pre-burning Darnassus excluded in Midnight');

  assert.equal(filterNodesByEra(FALLBACK_STREETVIEW_CATALOG, 'all').length, FALLBACK_STREETVIEW_CATALOG.length);

  const northrend = filterNodesByRegion(FALLBACK_STREETVIEW_CATALOG, 'northrend');
  assert.equal(northrend.length, 8);
  assert.ok(northrend.every(n => n.regionId === 'northrend'));

  const azerothOnly = filterNodesByRegion(FALLBACK_STREETVIEW_CATALOG, 'azeroth');
  assert.ok(!azerothOnly.some(n => n.regionId === 'outland' || n.regionId === 'draenor'));

  const offworld = filterNodesByPool(FALLBACK_STREETVIEW_CATALOG, 'offworld');
  assert.equal(offworld.length, 10);

  const capitals = filterNodesByPool(FALLBACK_STREETVIEW_CATALOG, 'capitals');
  assert.ok(capitals.length >= 10 && capitals.every(n => n.tags.includes('capital')));

  const iconic = filterNodesByPool(FALLBACK_STREETVIEW_CATALOG, 'iconic');
  assert.ok(iconic.length >= 25);
});

test('wowYardsBetween computes exact 2D WoW yard distance', () => {
  assert.equal(wowYardsBetween([0, 0, 100], [30, 40, 999]), 50);
  assert.equal(wowYardsBetween([-9082, 428, 93], [-9082, 428, 12]), 0);
  const d = wowYardsBetween([-9082, 428, 93], [-8832, 624, 94]);
  assert.ok(Math.abs(d - Math.hypot(250, 196)) < 1e-6);
});

test('findNearestNode finds closest visible node, culls far-side depth, and honors maxPx', () => {
  const sample = FALLBACK_STREETVIEW_CATALOG.slice(0, 3);
  const coords = new Map([
    [sample[0].id, [100, 100, 0.9]],
    [sample[1].id, [120, 105, 0.85]],
    [sample[2].id, [102, 101, 0.02]], // far side of globe (depth < 0.08) -> must be culled
  ]);

  // 1-arg projector (node) => [x, y, depth]
  const proj1 = node => coords.get(node.id);
  const hit1 = findNearestNode(sample, proj1, 104, 101, 44);
  assert.equal(hit1?.node.id, sample[0].id);
  assert.ok(hit1.distance < 6);

  const hit2 = findNearestNode(sample, proj1, 122, 104, 44);
  assert.equal(hit2?.node.id, sample[1].id);

  // Outside maxPx returns null
  assert.equal(findNearestNode(sample, proj1, 400, 400, 44), null);

  // 2-arg projector (u, v) => [x, y, depth]
  const proj2 = (u, v) => [u * 1000, v * 1000, 1];
  const target = sample[0];
  const hitUv = findNearestNode(sample, proj2, target.worldUv[0] * 1000 + 2, target.worldUv[1] * 1000 - 1, 20);
  assert.equal(hitUv?.node.id, target.id);
});

test('loadStreetViewCatalog merges live R2 manifest shards over fallback catalog', async () => {
  const prevFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    if (String(url).endsWith('/manifest.json')) {
      return {
        ok: true,
        json: async () => ({
          shards: ['shards/ek.json'],
          nodes: [
            {
              id: 'ek-stormwind-gates',
              provider: 'wowcosmos-casc',
              name: 'Stormwind Gates (Live CASC)',
              assets: {
                thumb: 'https://models.wowcosmos.com/streetview/live/sw-thumb.webp',
                mid: 'https://models.wowcosmos.com/streetview/live/sw-mid.webp',
                full: 'https://models.wowcosmos.com/streetview/live/sw-full.webp',
              },
            },
          ],
        }),
      };
    }
    if (String(url).endsWith('/shards/ek.json')) {
      return {
        ok: true,
        json: async () => ([
          {
            id: 'ek-custom-r2-spot',
            provider: 'wowcosmos-casc',
            name: 'Westfall Sentinel Hill',
            subzone: 'Sentinel Hill',
            zoneId: 'westfall',
            regionId: 'eastern-kingdoms',
            worldPos: [-10512, 1042, 60],
            zoneUv: [0.56, 0.52],
            worldUv: [0.86, 0.72],
          },
        ]),
      };
    }
    return { ok: false };
  };

  try {
    const catalog = await loadStreetViewCatalog({ forceRefresh: true, cdnBase: 'https://test-r2.example/streetview' });
    assert.equal(catalog.source, 'merged');
    assert.equal(catalog.incomplete, false);
    assert.equal(catalog.nodes.length, FALLBACK_STREETVIEW_CATALOG.length + 1);
    const sw = catalog.nodeById.get('ek-stormwind-gates');
    assert.equal(sw.provider, 'wowcosmos-casc');
    assert.equal(sw.name, 'Stormwind Gates (Live CASC)');
    assert.equal(sw.assets.full, 'https://models.wowcosmos.com/streetview/live/sw-full.webp');
    assert.ok(catalog.nodeById.has('ek-custom-r2-spot'));
    assert.ok(catalog.roads.length >= 25);
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test('Street View retries the CDN after a failed manifest or a missing regional shard', async t => {
  let online = false;
  let shardReady = false;
  let manifestRequests = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    if (!online) throw new TypeError('offline');
    if (url.endsWith('/manifest.json')) {
      ++manifestRequests;
      return { ok: true, json: async () => ({ nodes: [], shards: ['shards/ek.json'] }) };
    }
    if (!shardReady) return { ok: false, status: 503 };
    return { ok: true, json: async () => [{ id: 'ek-recovered', name: 'Recovered vista', worldUv: [0.4, 0.3] }] };
  });
  const fallback = await loadStreetViewCatalog({ forceRefresh: true });
  assert.equal(fallback.source, 'fallback');
  assert.equal(fallback.incomplete, true);
  online = true;
  const partial = await loadStreetViewCatalog();
  assert.equal(partial.source, 'merged');
  assert.equal(partial.incomplete, true);
  shardReady = true;
  const restored = await loadStreetViewCatalog();
  assert.equal(restored.incomplete, false);
  assert.ok(restored.nodeById.has('ek-recovered'));
  assert.equal(await loadStreetViewCatalog(), restored);
  assert.equal(manifestRequests, 2);
});

test('createStreetViewCoverageLayer creates canvas, renders roads/nodes, and disposes cleanly', () => {
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  let strokeCalls = 0;
  let arcCalls = 0;
  let removed = false;

  const mockCtx = {
    setTransform() {},
    clearRect() {},
    save() {},
    restore() {},
    beginPath() {},
    moveTo() {},
    quadraticCurveTo() {},
    arc() { arcCalls++; },
    stroke() { strokeCalls++; },
    fill() {},
    setLineDash() {},
    createRadialGradient() {
      return { addColorStop() {} };
    },
  };

  const mockCanvas = {
    className: '',
    dataset: {},
    style: {},
    width: 0,
    height: 0,
    attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    getContext: type => (type === '2d' ? mockCtx : null),
    remove() { removed = true; },
  };

  const appended = [];
  globalThis.window = { devicePixelRatio: 2 };
  globalThis.document = {
    createElement: tag => (tag === 'canvas' ? mockCanvas : {}),
  };

  try {
    const layer = createStreetViewCoverageLayer({
      container: { clientWidth: 800, clientHeight: 600, appendChild: el => appended.push(el) },
    });
    assert.equal(appended.length, 1);
    assert.equal(mockCanvas.className, 'streetview-coverage-canvas');
    assert.equal(mockCanvas.attrs['aria-hidden'], 'true');
    assert.equal(layer.isVisible(), false);

    layer.setVisible(true);
    assert.equal(layer.isVisible(), true);
    assert.equal(mockCanvas.style.opacity, '1');

    layer.render({
      nodes: FALLBACK_STREETVIEW_CATALOG.slice(0, 5),
      project: node => [200 + node.worldUv[0] * 400, 100 + node.worldUv[1] * 300, 0.9],
      width: 800,
      height: 600,
      scale: 1.5,
      snappedNodeId: FALLBACK_STREETVIEW_CATALOG[0].id,
      time: 500,
    });
    assert.ok(strokeCalls > 0, 'Expected roads and rings to stroke');
    assert.ok(arcCalls > 0, 'Expected photosphere dots and washes to draw');

    layer.dispose();
    assert.equal(removed, true);
    assert.equal(layer.isVisible(), false);
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
  }
});

test('createWayfarerPegmanSvg & createPegmanController expose Wayfarer SVG and full interaction API', () => {
  const danglingSvg = createWayfarerPegmanSvg({ dangling: true });
  assert.match(danglingSvg, /viewBox="0 0 44 58"/);
  assert.match(danglingSvg, /#f0c05a/i, 'Expected golden-amber body');
  assert.match(danglingSvg, /#7042a0/i, 'Expected violet Warcraft scarf');
  assert.match(danglingSvg, /#10101a/i, 'Expected obsidian outline');

  const emptySvg = createWayfarerPegmanSvg({ emptyDock: true });
  assert.match(emptySvg, /sv-pegman-svg--empty/);

  assert.match(pegmanSource, /sv-pegman-landing-pad/, 'Expected dotted landing pad beneath Pegman feet');
  assert.match(pegmanSource, /sv-pegman-carrying/, 'Expected grabbing carry state for desktop click-to-pick-up');
  assert.match(pegmanSource, /TOUCH_DRAG_Y_OFFSET\s*=\s*-52/, 'Expected -52px mobile thumb drag offset');
  assert.match(pegmanSource, /is-pegman-picked-up/, 'Expected empty dock button state while Pegman is picked up');
  assert.equal(typeof createPegmanController, 'function');
});

test('streetview-viewer.js and CSS follow native <dialog> modern-web-guidance & strict WebGL cleanup', () => {
  assert.equal(typeof createStreetViewViewer, 'function');
  assert.equal(typeof createStandalonePanoStage, 'function');

  // Native <dialog> structure & accessibility
  assert.match(viewerSource, /createElement\('dialog'\)/);
  assert.match(viewerSource, /id\s*=\s*'streetview-dialog'/);
  assert.match(viewerSource, /setAttribute\('closedby',\s*'any'\)/);
  assert.match(viewerSource, /\.showModal\(\)/);
  assert.doesNotMatch(viewerSource, /role="dialog"/, 'Native <dialog> must not add redundant role="dialog"');
  assert.doesNotMatch(viewerSource, /aria-modal=/, 'Native showModal() must not add redundant aria-modal');

  // Safari backdrop light-dismiss pointerdown/pointerup fallback
  assert.match(viewerSource, /pointerDownOnBackdrop/);

  // Three.js lazy load & inverted sphere + progressive loading + WebGL cleanup
  assert.match(viewerSource, /import\('\.\/vendor\/boss-3d-engine\.min\.js'\)/);
  assert.match(viewerSource, /SphereGeometry\(500,\s*64,\s*40\)/);
  assert.match(viewerSource, /\.scale\(-1,\s*1,\s*1\)/);
  assert.match(viewerSource, /WEBGL_lose_context/);
  assert.match(viewerSource, /loseContext/);
  assert.match(viewerSource, /renderer\.dispose/);
  assert.match(viewerSource, /DeviceOrientationEvent/);
  assert.match(viewerSource, /requestPermission/);
  assert.match(viewerSource, /role="status"\s+aria-live="polite"/);

  // CSS modern-web-guidance rules
  assert.match(viewerCss, /\.streetview-dialog:modal\s*\{[^}]*overscroll-behavior:\s*contain/s);
  assert.match(viewerCss, /\.streetview-dialog::backdrop\s*\{[^}]*overscroll-behavior:\s*contain/s);
  assert.match(viewerCss, /\.streetview-dialog\[open\]\s*\{[^}]*display:\s*block/s);
  assert.match(viewerCss, /@starting-style/);
  assert.match(viewerCss, /border:\s*2px dotted rgba\(186,\s*230,\s*253,\s*0\.92\)/);
});
