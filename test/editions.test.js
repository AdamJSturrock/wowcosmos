import assert from 'node:assert/strict';
import test from 'node:test';
import { legionInvasionCharts } from '../src/legion-invasions.js';
import { displayMapRegion, editions, focusFor } from '../src/editions.js';
import { centeredView, projectSphere } from '../src/sphere.js';
import { chartPoint, localZoneChart, regionChart, retailVortex, zoneAt } from '../src/map-projection.js';
import { flatMapDensity, flatMapExtent, projectFlat, unprojectFlat } from '../src/flat-map.js';
import { greaterVoidPortal, midnightPortalLinks } from '../src/midnight-offworld.js';
import { earlierDreamChart, emeraldDreamChart, emeraldDreamEcho } from '../src/emerald-dream.js';
import { availableAtExpansion, expansionById, worldsForExpansion } from '../src/expansion-timeline.js';

test('edition catalogs keep Azeroth regions and offworld destinations distinct', () => {
  assert.deepEqual(editions.forever.worlds, ['azeroth']);
  assert.deepEqual(editions.classic.worlds, ['azeroth']);
  assert.deepEqual(editions.retail.worlds, ['azeroth', 'outland', 'draenor', 'argus', 'mardum', 'niskara', 'dreadscar-rift', 'elunaria', 'netherlight-temple', 'seat-of-the-pantheon', 'xandros', 'karesh', 'predacea', 'shadowlands', 'emerald-dream', 'deepholm', 'telogrus-rift', ...legionInvasionCharts.map(chart => chart.id)]);
  assert.equal(editions.retail.regionById.get('mardum').world, 'mardum');
  assert.equal(worldsForExpansion(editions.retail, expansionById.get('legion')).includes('mardum'), true);
  assert.equal(worldsForExpansion(editions.retail, expansionById.get('warlords')).includes('mardum'), false);
  assert.equal(editions.retail.zoneById.get('the-vindicaar').region, 'argus');
  for (const edition of Object.values(editions)) {
    assert.equal(edition.zoneById.size, edition.zones.length);
    for (const zone of edition.zones) {
      assert.ok(edition.regionById.has(zone.region), zone.name);
      assert.ok(zone.image, zone.name);
    }
    for (const region of edition.regions) {
      assert.ok(region.image || region.generatedChart, region.name);
      const [x, y, width, height] = regionChart(region);
      assert.ok([x, y, width, height].every(Number.isFinite) && width > 0 && height > 0, region.name);
    }
  }
  assert.notEqual(editions.forever.zoneById.get('durotar').image, editions.classic.zoneById.get('durotar').image);
  assert.equal(editions.classic.regionById.has('zephras-isle'), false);
  assert.equal(editions.retail.regionById.has('zephras-isle'), false);
});

test('K’aresh has one Retail world chart and Tazavesh is on its drawn city shard', () => {
  const { regionById, targets, zoneById } = editions.retail;
  const karesh = regionById.get('karesh');
  const market = zoneById.get('tazavesh-the-veiled-market');
  assert.equal(karesh.world, karesh.id);
  assert.equal(karesh.projection, 'plane');
  assert.equal(zoneById.has('karesh'), false);
  assert.equal(market.region, karesh.id);
  assert.equal(targets.get('khaz-algar').some(target => [market.id, karesh.id].includes(target.zone.id)), false);
  const frame = regionChart(karesh);
  assert.equal(zoneAt(targets.get(karesh.id), ...chartPoint(frame, ...market.anchor))?.id, market.id);
  assert.equal(zoneAt(targets.get(karesh.id), ...chartPoint(frame, .666, .66)), undefined);
  const [, , width, height] = regionChart(displayMapRegion(karesh, market));
  assert.equal(width / height, 1002 / 668);
  assert.equal(availableAtExpansion(expansionById.get('dragonflight'), karesh.id), false);
  assert.equal(availableAtExpansion(expansionById.get('the-war-within'), karesh.id), true);
  assert.equal(editions.forever.regionById.has(karesh.id), false);
  assert.equal(editions.classic.regionById.has(karesh.id), false);
});

test('the Dream echo has no zone targets and leaves the detailed chart reachable', () => {
  const { regionById, targets, zoneById } = editions.retail;
  const echo = regionById.get(emeraldDreamEcho.id);
  const chart = regionById.get(emeraldDreamChart.id);
  assert.equal(chart.mapParent, echo.id);
  assert.equal(echo.world, chart.world);
  assert.equal(echo.projection, 'globe');
  assert.equal(chart.projection, 'plane');
  assert.equal(regionById.get(earlierDreamChart.id).mapParent, chart.id);
  assert.equal(zoneById.has('the-emerald-dream'), false);
  assert.equal(zoneById.get('amirdrassil').region, 'dragon-isles');
  assert.equal(targets.get(echo.id).length, 0);
  assert.equal(targets.get(chart.id).length, 9);
  assert.equal(availableAtExpansion(expansionById.get('shadowlands'), echo.id), false);
  assert.equal(availableAtExpansion(expansionById.get('dragonflight'), echo.id), true);
});

test('a point at a registered zone center selects a zone and focuses the same globe', () => {
  for (const edition of Object.values(editions)) {
    const region = edition.regionById.get('kalimdor');
    const target = edition.targets.get(region.id).find(({ zone }) => zone.id === 'durotar');
    const center = chartPoint(regionChart(region), ...target.zone.anchor);
    assert.equal(zoneAt(edition.targets.get(region.id), ...center)?.id, 'durotar', edition.id);
    const zoom = focusFor(region, target.zone);
    const artCenter = chartPoint(localZoneChart(region, target.zone), .5, .5);
    assert.deepEqual(zoom.point, artCenter);
    assert.ok(zoom.scale > focusFor(region).scale);
  }
});

test('historical zone highlights follow registered rings instead of area boxes', () => {
  for (const [edition, count] of [[editions.forever, 43], [editions.classic, 40]]) {
    const targets = [...edition.targets.values()].flat();
    assert.equal(targets.filter(target => target.registered).length, count);
    const barrens = targets.find(target => target.zone.id === 'the-barrens');
    assert.ok(barrens.paths[0].length > 20);
  }
});

test('Stormwind is linked from Elwynn art in each historical edition', () => {
  for (const [edition, id] of [[editions.forever, 'stormwind'], [editions.classic, 'stormwind-city']]) {
    const stormwind = edition.zoneById.get(id);
    assert.equal(stormwind.zone, 'elwynn-forest');
    assert.ok(stormwind.layout.zoneOutline[0].length > 20);
    assert.ok(focusFor(edition.regionById.get('eastern-kingdoms'), stormwind).scale > 12);
  }
});

test('Retail portals use their own maps and leave the historical catalogs intact', () => {
  const { retail, forever, classic } = editions;
  assert.equal(retail.regionById.get('deepholm').world, 'deepholm');
  assert.equal(retail.zoneById.has('deepholm'), false);
  assert.equal(retail.zoneById.get('ahnqiraj-the-fallen-kingdom').region, 'kalimdor');
  for (const edition of [forever, classic]) {
    assert.equal(edition.regionById.has('deepholm'), false);
    assert.equal(edition.zoneById.has('deepholm'), false);
    assert.equal(edition.zoneById.has('ahnqiraj-the-fallen-kingdom'), false);
  }
});

test('Midnight realm charts preserve original aspect ratios and connect from their published portals', () => {
  const { retail, classic, forever } = editions;
  const predacea = retail.regionById.get('predacea');
  const harandar = retail.regionById.get('harandar');
  assert.equal(harandar.world, 'azeroth');
  assert.equal(harandar.mapParent, 'quelthalas');
  assert.equal(midnightPortalLinks.quelthalas.find(link => link.destination === 'harandar').zone, 'eversong-woods');
  assert.match(predacea.image, /15458\.jpg$/);
  assert.deepEqual(greaterVoidPortal.destinations, ['val', 'naigtal']);
  assert.ok(midnightPortalLinks.predacea.includes(greaterVoidPortal));
  for (const id of ['predacea', 'harandar', 'val', 'naigtal']) {
    const chart = retail.regionById.get(id);
    const [, , width, height] = flatMapExtent(chart);
    assert.equal(chart.projection, 'plane');
    assert.ok(Math.abs(width / height - chart.chartSize[0] / chart.chartSize[1]) < 1e-12);
    assert.equal(classic.regionById.has(id), false);
    assert.equal(forever.regionById.has(id), false);
    assert.equal(retail.worlds.includes(id), id === 'predacea');
  }
  for (const id of greaterVoidPortal.destinations) assert.equal(retail.regionById.get(id).mapParent, 'predacea');
  assert.match(retail.regionById.get('val').image, /16900\.jpg$/);
  assert.match(retail.regionById.get('naigtal').image, /16943\.jpg$/);
});

test('city map artwork keeps its native proportions when facing the camera', () => {
  const { forever } = editions;
  const region = forever.regionById.get('kalimdor');
  const city = forever.zoneById.get('orgrimmar');
  const rect = localZoneChart(region, city);
  const point = chartPoint(rect, .5, .5);
  const view = centeredView(...point, 1);
  const [left] = projectSphere(...chartPoint(rect, 0, .5), view);
  const [right] = projectSphere(...chartPoint(rect, 1, .5), view);
  const [, top] = projectSphere(...chartPoint(rect, .5, 0), view);
  const [, bottom] = projectSphere(...chartPoint(rect, .5, 1), view);
  assert.ok(Math.abs((right - left) / (top - bottom) - 1.5) < .015);
});

test('Outland has a flat, source-proportioned crust and invertible zone coordinates', () => {
  const { retail } = editions;
  const region = retail.regionById.get('outland');
  const { point, scale } = focusFor(region);
  const source = regionChart(region);
  const [, , width, height] = flatMapExtent(region);
  assert.equal(region.projection, 'plane');
  assert.ok(Math.abs(width / height - 653 / 655) < 1e-12);
  for (const viewport of [[1024, 720], [340, 700]]) {
    const center = viewport.map(size => size / 2);
    const density = flatMapDensity(...viewport, region) * scale;
    assert.ok(width * density < viewport[0] && height * density < viewport[1]);
    const hellfire = retail.zoneById.get('hellfire-peninsula');
    const ground = chartPoint(source, ...hellfire.anchor);
    const screen = projectFlat(...ground, point, center, density).slice(0, 2);
    const roundTrip = unprojectFlat(...screen, point, center, density);
    assert.ok(Math.hypot(roundTrip[0] - ground[0], roundTrip[1] - ground[1]) < 1e-9);
    assert.equal(zoneAt(retail.targets.get(region.id), ...roundTrip)?.id, hellfire.id);
  }
});

test('Forever Zephras Isle keeps its full chart coordinates in Skywall', () => {
  const { forever } = editions;
  const island = forever.regionById.get('zephras-isle');
  const zone = forever.zoneById.get(island.id);
  assert.equal(island.world, 'skywall');
  assert.equal(island.projection, 'plane');
  assert.deepEqual(localZoneChart(island, zone), regionChart(island));
  const extent = flatMapExtent(island);
  assert.deepEqual(focusFor(island, zone), { point: chartPoint(extent, .5, .5), scale: 1 });
  assert.ok(Math.abs(extent[2] / extent[3] - 467 / 552) < 1e-12);
});

test('Vashj’ir is registered off the Eastern Kingdoms on the Retail sphere', () => {
  const { retail } = editions;
  const easternKingdoms = retail.regionById.get('eastern-kingdoms');
  const region = retail.regionById.get('vashjir');
  const continentFrame = regionChart(easternKingdoms);
  const regionFrame = regionChart(region);
  assert.equal(region.world, 'azeroth');
  assert.equal(region.projection, undefined);
  assert.equal(region.surfaceParent, easternKingdoms.id);
  assert.ok(region.reveal[0] > 1);
  const location = chartPoint(continentFrame, 239 / 1024, 365 / 683);
  assert.ok(regionFrame.slice(0, 2).every((value, index) => Math.abs(value - location[index]) < 1e-8));
  for (const target of retail.targets.get(region.id)) {
    const point = chartPoint(regionFrame, ...target.anchor);
    assert.equal(zoneAt(retail.targets.get(region.id), ...point)?.id, target.zone.id);
    assert.ok(focusFor(region, target.zone).scale > focusFor(region).scale);
  }
});

test('the Maelstrom zoom stays on Azeroth with physical islands and a single rift entrance', () => {
  const { retail } = editions;
  const region = retail.regionById.get('the-maelstrom');
  assert.equal(region.projection, undefined);
  assert.notEqual(region.standaloneChart, true);
  assert.ok(focusFor(region).scale > 1.52);
  assert.deepEqual(focusFor(region, region), focusFor(region));
  const targets = retail.targets.get(region.id);
  assert.deepEqual(new Set(targets.map(({ zone }) => zone.id)),
    new Set(['kezan', 'the-lost-isles', 'the-maelstrom-rift']));
  assert.equal(zoneAt(targets, ...retailVortex)?.id, 'the-maelstrom-rift');
  const [lostIsles, kezan] = ['the-lost-isles', 'kezan'].map(id => {
    const target = targets.find(({ zone }) => zone.id === id);
    const actual = chartPoint(regionChart(region), ...target.anchor);
    assert.equal(zoneAt(targets, ...actual)?.id, id);
    return actual;
  });
  assert.ok(lostIsles[0] < kezan[0] && lostIsles[1] < kezan[1]);
  assert.ok(kezan[0] < retailVortex[0] && kezan[1] > retailVortex[1]);
  for (const { zone } of targets) {
    assert.equal(displayMapRegion(region, zone), region);
    assert.ok(focusFor(region, zone).scale > focusFor(region).scale);
  }
  const rift = focusFor(region, retail.zoneById.get('the-maelstrom-rift'));
  assert.ok(rift.scale < 4);
  assert.ok(rift.point.every((value, axis) => Math.abs(value - retailVortex[axis]) < 1e-8));
  const afterEruption = retail.zoneById.get('the-lost-isles-after-eruption');
  assert.equal(displayMapRegion(region, afterEruption).projection, 'plane');
  assert.equal(focusFor(retail.regionById.get('deepholm')).scale, 1);
});
