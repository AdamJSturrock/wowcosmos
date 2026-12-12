import assert from 'node:assert/strict';
import test from 'node:test';

import { instanceFloorLinks } from '../src/instance-floor-links.js';
import { getInstanceFloorMask } from '../src/instance-floor-mask.js';
import { planAlternateInstanceFloorRoute, planInstanceFloorRoute } from '../src/instance-floor-routes.js';
import { instanceById } from '../src/instances.js';

const rectangle = (left, top, right, bottom) => [[left, top], [right, top], [right, bottom], [left, bottom]];
const at = (floor, x, y) => ({ floor, pos: [x, y] });
const wholeFloor = floor => ({ floor, contours: [rectangle(0, 0, 1, 1)] });

test('the route follows walkable polygons around a hole and cannot jump gaps between isolated rooms', () => {
  const throughRoom = {
    floors: [{ floor: 1, contours: [rectangle(.1, .1, .9, .9), rectangle(.42, .15, .58, .8)] }],
    from: at(1, .2, .5), to: at(1, .8, .5),
  };
  const route = planInstanceFloorRoute(throughRoom);
  assert.deepEqual(route.passageIndexes, []);
  const { points } = route.segments[0];
  assert.ok(points.length > 2);
  for (let i = 1; i < points.length; i++) {
    const [[ax, ay], [bx, by]] = points.slice(i - 1, i + 1);
    for (let step = 0; step <= 100; step++) {
      const x = ax + (bx - ax) * step / 100;
      const y = ay + (by - ay) * step / 100;
      assert.ok(x <= .42 || x >= .58 || y <= .15 || y >= .8, 'route entered an excluded room');
    }
  }

  const disconnected = [{ floor: 1, contours: [rectangle(.1, .1, .499, .9), rectangle(.501, .1, .9, .9)] }];
  assert.equal(planInstanceFloorRoute({ ...throughRoom, floors: disconnected }), null);
  assert.equal(planInstanceFloorRoute({ ...throughRoom, from: at(1, 0, 0) }), null);
});

test('floor transitions are limited to registered passages and preserve their direction', () => {
  const from = at(1, .25, .25);
  const to = at(2, .75, .75);
  const options = { floors: [wholeFloor(1), wholeFloor(2)], from, to };
  assert.equal(planInstanceFloorRoute(options), null);

  const links = [
    { from: at(1, .25, .4), to: at(2, .65, .75), oneWay: true },
    { from: at(1, .1, .7), to: at(2, .8, .3) },
  ];
  const forward = planInstanceFloorRoute({ ...options, links });
  assert.deepEqual(forward.passageIndexes, [0]);
  assert.deepEqual(forward.segments.map(segment => segment.floor), [1, 2]);
  assert.deepEqual(planInstanceFloorRoute({ ...options, from: to, to: from, links }).passageIndexes, [1]);
  assert.deepEqual(planAlternateInstanceFloorRoute({ ...options, links }, forward).passageIndexes, [1]);
  assert.equal(planAlternateInstanceFloorRoute({ ...options, links: links.slice(0, 1) }, forward), null);
});

test('the Blackrock Spire charts support two passage routes from Voone to Halycon', () => {
  const { id, floors, bosses } = instanceById.get('lower-blackrock-spire');
  const options = {
    floors: floors.map(floor => ({ ...floor, contours: getInstanceFloorMask(floor) })),
    links: instanceFloorLinks(id, floors),
    from: bosses.find(boss => boss.id === 390),
    to: bosses.find(boss => boss.id === 394),
  };
  const primary = planInstanceFloorRoute(options);
  const alternate = planAlternateInstanceFloorRoute(options, primary);
  assert.ok(alternate);
  assert.deepEqual(primary.segments.map(segment => segment.floor), [1, 2, 3, 4, 5]);
  assert.deepEqual(primary.passageIndexes, [1, 3, 4, 5]);
  assert.deepEqual(alternate.passageIndexes, [2, 3, 4, 5]);
  assert.deepEqual(primary.segments.at(-1).points.at(-1), alternate.segments.at(-1).points.at(-1));
});
