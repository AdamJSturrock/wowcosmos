import assert from 'node:assert/strict';
import test from 'node:test';

import { getInstanceFloorMask, isNativeInstanceFloorMask } from '../src/instance-floor-mask.js';
import { positionOnCutaway } from '../src/instance-cutaway-scene.js';
import { instanceById, instanceCatalog } from '../src/instances.js';

function contains(point, rings) {
  const [x, y] = point;
  let inside = false;
  for (const ring of rings) {
    for (const [index, [ax, ay]] of ring.entries()) {
      const [bx, by] = ring.at(index - 1);
      if ((ay > y) !== (by > y) && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) inside = !inside;
    }
  }
  return inside;
}

test('cutaway outlines resolve only for their original published chart artwork', () => {
  const floors = instanceCatalog.flatMap(instance => [...instance.floors, { image: instance.classicImage }]);
  const covered = new Set(floors.filter(getInstanceFloorMask).map(floor => floor.image));
  const native = new Set(floors.filter(isNativeInstanceFloorMask).map(floor => floor.image));
  assert.ok(covered.size >= 44);
  assert.ok(native.size >= 21);
  for (const image of covered) {
    const rings = getInstanceFloorMask({ image });
    assert.ok(rings.length);
    for (const ring of rings) {
      assert.ok(ring.length >= 3);
      assert.ok(ring.every(point => point.length === 2 && point.every(n => Number.isFinite(n) && n >= 0 && n <= 1)));
    }
  }

  const image = instanceById.get('lower-blackrock-spire').floors[0].image;
  assert.ok(getInstanceFloorMask({ image }));
  assert.equal(isNativeInstanceFloorMask({ image }), false);
  for (const alternate of [image.replace('https:', 'http:'), image.replace('wow.zamimg.com', 'other.example'), image.replace('1583-1', '1583-999')]) {
    assert.equal(getInstanceFloorMask({ image: alternate }), null);
    assert.equal(isNativeInstanceFloorMask({ image: alternate }), false);
  }
});

test('Blackrock cutaways and Classic minimaps align with calibrated encounter pins', () => {
  for (const id of ['lower-blackrock-spire', 'upper-blackrock-spire', 'blackwing-lair']) {
    const instance = instanceById.get(id);
    for (const floor of instance.floors) {
      const rings = getInstanceFloorMask(floor);
      assert.ok(rings?.length, floor.name);
      for (const boss of instance.bosses.filter(boss => boss.floor === floor.floor && boss.pos)) {
        assert.ok(contains(boss.pos, rings), boss.name);
      }
    }
  }

  for (const instance of instanceCatalog) {
    const floor = { image: instance.classicImage };
    if (!isNativeInstanceFloorMask(floor)) continue;
    for (const boss of instance.bosses.filter(boss => boss.classicPos)) {
      assert.ok(contains(boss.classicPos, getInstanceFloorMask(floor)), boss.name);
    }
  }
});

test('cutaways accept edge pins but omit a Classic variant position outside the mapped rooms', () => {
  const shape = [[[.1, .1], [.9, .1], [.9, .9], [.1, .9]]];
  assert.equal(positionOnCutaway(shape, [.099, .5]), true);
  assert.equal(positionOnCutaway(shape, [.07, .5]), false);

  const instance = instanceById.get('blackfathom-deeps');
  const dom = instance.bosses.find(boss => boss.name === 'Domina');
  assert.equal(positionOnCutaway(getInstanceFloorMask({ image: instance.classicImage }), dom.pos), false);
});
