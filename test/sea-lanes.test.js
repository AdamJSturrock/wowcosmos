import assert from 'node:assert/strict';
import test from 'node:test';
import { regions, projectWorld } from '../src/geometry.js';
import { isOpenWaterSegment, seaDocks, seaLanes, worldLandAt } from '../src/sea-lanes.js';
import { routes } from '../src/travel.js';

const ships = routes.filter(route => route.mode === 'boat');

test('every ship leg sails between coastal docks without crossing any land', () => {
  assert.equal(seaLanes.size, ships.length);
  for (const { id, from, to } of ships) {
    const points = seaLanes.get(id);
    assert.deepEqual(points[0], seaDocks.get(from), id);
    assert.deepEqual(points.at(-1), seaDocks.get(to), id);
    for (const [index, point] of points.slice(1).entries()) {
      const start = points[index];
      assert.ok(isOpenWaterSegment(start, point), `${id} crosses a coast at segment ${index}`);
      const samples = Math.ceil(Math.hypot(point[0] - start[0], point[1] - start[1]));
      for (let sample = 0; sample <= samples; sample++) {
        const amount = sample / samples;
        const x = start[0] + amount * (point[0] - start[0]);
        const y = start[1] + amount * (point[1] - start[1]);
        assert.equal(worldLandAt(x, y), null, `${id} passes over land near ${x}, ${y}`);
      }
    }
  }
});

test('transcontinental ships use the published ports on their proper coast', () => {
  const checks = [
    ['auberdine', 'kalimdor', 6],
    ['stormwind-harbor', 'eastern-kingdoms', 6],
    ['menethil', 'eastern-kingdoms', 6],
    ['southshore', 'eastern-kingdoms', 6],
    ['theramore', 'kalimdor', -6],
    ['ratchet', 'kalimdor', -6],
    ['booty-bay', 'eastern-kingdoms', 6],
    ['steamwheedle-port', 'kalimdor', -6],
    ['powderfuse-port', 'eastern-kingdoms', -6],
  ];
  for (const [id, land, direction] of checks) {
    const [x, y] = seaDocks.get(id);
    assert.equal(worldLandAt(x + direction, y), land, id);
    assert.equal(worldLandAt(x - direction, y), null, id);
  }
  assert.ok(seaLanes.get('steamwheedle-powderfuse').some(([, y]) => y > 690));
  assert.ok(seaLanes.get('auberdine-menethil').some(([, y]) => y < 150));
});

test('land picking includes coastal islands and excludes open ocean', () => {
  const [kalimdor, easternKingdoms] = regions;
  assert.equal(worldLandAt(...projectWorld(kalimdor, 310, 105)), 'kalimdor');
  assert.equal(worldLandAt(...projectWorld(easternKingdoms, 415, 610)), 'eastern-kingdoms');
  assert.equal(worldLandAt(650, 435), null);
  assert.equal(isOpenWaterSegment([280, 260], [750, 260]), false);
});
