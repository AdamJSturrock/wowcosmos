import assert from 'node:assert/strict';
import test from 'node:test';
import { zones } from '../src/zones.js';
import { cities, routes, stops } from '../src/travel.js';
import { factions, regionPaths, routeKinds, terrain, zoneCells, regions, projectWorld } from '../src/geometry.js';
import { gameMapImage, illustratedRegionAnchor, illustratedRegionAt } from '../src/game-maps.js';
import { centeredView, initialView, projectSphere, unprojectSphere, visiblePath } from '../src/sphere.js';
import { drawMap, drawGlobeOverlay, drawGlobeTexture, zoneById, zonesByRegion } from '../src/cartography.js';

function contains(polygon, point) {
  return polygon.split('Z').filter(Boolean).some(path => {
    const points = path.slice(1).split('L').map(pair => pair.split(',').map(Number));
    return points.reduce((inside, [x, y], index) => {
      const [lastX, lastY] = points.at(index - 1);
      const intersects = (y > point.y) !== (lastY > point.y) &&
        point.x < (lastX - x) * (point.y - y) / (lastY - y) + x;
      return intersects ? !inside : inside;
    }, false);
  });
}

test('all 44 zones have a usable map target and published art link', () => {
  assert.equal(zoneById.size, 44);
  assert.equal(zones.length, zoneById.size);
  assert.deepEqual([...zonesByRegion.values()].map(group => group.length), [20, 23, 1]);
  for (const [region, group] of zonesByRegion) {
    const cells = zoneCells(group);
    for (const zone of group) {
      assert.ok(terrain[zone.terrain] && factions[zone.faction], zone.id);
      assert.match(zone.art, /^https:\/\//, zone.id);
      assert.ok(contains(regionPaths[region], zone), `${zone.name} site must fall on land`);
      assert.ok(contains(cells.get(zone.id), zone), `${zone.name} site must fall inside its hit target`);
      assert.ok(zone.hubs.length, zone.id);
    }
  }
});

test('both continent coastlines fit inside the world projection', () => {
  for (const region of regions.filter(region => region.id !== 'zephras-isle')) {
    const coast = regionPaths[region.id].split(/[MLZ]/).filter(Boolean);
    for (const point of coast) {
      const [x, y] = projectWorld(region, ...point.split(',').map(Number));
      const radius = ((x - 600) / 492) ** 2 + ((y - 416) / 365) ** 2;
      assert.ok(radius < 1, `${region.name} coast falls outside the world projection`);
    }
  }
});

test('transport lines resolve to named stops and have a valid mode', () => {
  assert.equal(routes.length, 15);
  assert.equal(new Set(routes.map(route => route.id)).size, 15);
  for (const route of routes) {
    assert.ok(routeKinds[route.mode]);
    assert.ok(stops[route.from] && stops[route.to]);
    assert.ok(factions[route.faction]);
  }
  for (const stop of Object.values(stops)) {
    assert.ok(zoneById.has(stop.zone), stop.name);
    assert.ok(stop.x >= 0 && stop.x <= 1 && stop.y >= 0 && stop.y <= 1, stop.name);
  }
  assert.deepEqual(routes.filter(route => route.directed).map(route => [route.from, route.to]), [
    ['auberdine', 'menethil'], ['menethil', 'southshore'], ['southshore', 'auberdine'],
  ]);
  for (const city of cities) {
    assert.ok(zoneById.get(city.zone).hubs.some(hub => hub.name === city.name && hub.art), city.name);
    assert.ok(stops[city.id], city.name);
  }
  assert.equal(cities.length, 6);
});

test('each view renders its primary targets and updates overlay visibility', () => {
  const settings = { factions: false, hubs: true, routes: true };
  const project = (x, y) => {
    const [sx, sy, z] = projectSphere(x, y, initialView);
    return [540 + sx * 370, 380 - sy * 370, z];
  };
  const world = drawGlobeOverlay(settings, project, 1080, 760);
  assert.match(drawGlobeTexture(settings), /shore-kalimdor/);
  assert.match(world, /data-id="kalimdor"/);
  assert.match(world, /data-id="stormwind-auberdine"/);
  assert.doesNotMatch(drawGlobeOverlay({ ...settings, routes: false }, project, 1080, 760), /data-action="route"/);
  const region = drawMap({ ...settings, region: 'eastern-kingdoms' });
  assert.match(region, /data-id="riverglades"/);
  assert.match(region, /data-id="deeprun-tram"/);
  const zone = drawMap({ ...settings, region: 'eastern-kingdoms', zone: 'elwynn-forest' });
  assert.match(zone, /data-action="hub"/);
  assert.match(zone, /data-id="stormwind"/);
  const city = drawMap({ ...settings, region: 'eastern-kingdoms', zone: 'elwynn-forest', city: 'stormwind' });
  assert.match(city, /data-action="landmark"/);
  assert.doesNotMatch(city, /data-action="route"/);
});

test('sphere projection round-trips visible locations across rotation', () => {
  for (const view of [initialView, { yaw: -.8, pitch: .43 }]) {
    const [x, y, depth] = projectSphere(497, 275, view);
    assert.ok(depth > 0);
    const coordinates = unprojectSphere(x, y, view);
    assert.ok(Math.abs(coordinates[0] - 497) < 1e-6);
    assert.ok(Math.abs(coordinates[1] - 275) < 1e-6);
  }
  assert.equal(unprojectSphere(1.2, 0, initialView), null);
  assert.equal(visiblePath([[0, 0], [0, 1], [1, 1]], (x, y) => [x, y, y === 0 ? -1 : 1]), 'M0.0,1.0L1.0,1.0');
});

test('published original artwork covers every map in the atlas', () => {
  const regionArt = [gameMapImage(null), gameMapImage('kalimdor'), gameMapImage('eastern-kingdoms')];
  const zoneArt = zones.map(zone => gameMapImage(zone.region, zone.art));
  const cityArt = cities.map(city => {
    const zone = zoneById.get(city.zone);
    return gameMapImage(zone.region, zone.hubs.find(hub => hub.name === city.name)?.art);
  });
  const images = [...regionArt, ...zoneArt, ...cityArt];
  assert.ok(images.every(url => /^https:\/\/.+\.webp$/.test(url)));
  assert.equal(new Set(images).size, 53);
  assert.match(gameMapImage('zephras-isle', zoneById.get('zephras-isle').art), /\/2521\.webp$/);
  for (const region of ['kalimdor', 'eastern-kingdoms']) {
    assert.equal(illustratedRegionAt(...illustratedRegionAnchor(region)), region);
  }
  assert.equal(illustratedRegionAt(600, 416), null);
});


test('a selected location can be centered while preserving the globe', () => {
  const focus = illustratedRegionAnchor('eastern-kingdoms');
  const view = centeredView(...focus, 1.22);
  const [x, y, depth] = projectSphere(...focus, view);
  assert.ok(Math.abs(x) < 1e-6 && Math.abs(y) < 1e-6);
  assert.ok(Math.abs(depth - 1) < 1e-6);
  assert.equal(view.scale, 1.22);
});
