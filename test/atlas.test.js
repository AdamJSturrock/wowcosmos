import assert from 'node:assert/strict';
import test from 'node:test';
import { zones } from '../src/zones.js';
import { cities, routes, stops } from '../src/travel.js';
import { factions, regionPaths, routeKinds, terrain, zoneCells, regions, projectWorld } from '../src/geometry.js';
import { drawMap, zoneById, zonesByRegion } from '../src/cartography.js';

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
  const world = drawMap(settings);
  assert.match(world, /data-id="kalimdor"/);
  assert.match(world, /data-id="stormwind-auberdine"/);
  assert.doesNotMatch(drawMap({ ...settings, routes: false }), /data-action="route"/);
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
