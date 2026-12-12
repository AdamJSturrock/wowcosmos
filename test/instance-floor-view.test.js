import assert from 'node:assert/strict';
import test from 'node:test';

import { catalogForExpansion, editions } from '../src/editions.js';
import { availableAtExpansion, expansionById, expansions, foreverExpansion } from '../src/expansion-timeline.js';
import { instanceCatalog, resolveInstanceFloorStack } from '../src/instances.js';

function atlasState(expansion) {
  const edition = expansion.edition || 'retail';
  return { edition, expansion, catalog: catalogForExpansion(editions[edition], expansion) };
}

function floorStack(state, id, instanceFloor) {
  const zone = state.catalog.zoneById.get(id);
  return resolveInstanceFloorStack({
    ...state,
    region: zone?.region || id,
    zone: zone?.id,
    instanceFloor,
  });
}

test('every Atlas dungeon and raid resolves a floor stack with valid map targets in its available eras', () => {
  const states = [...expansions.map(atlasState), atlasState(foreverExpansion)];

  for (const instance of instanceCatalog) {
    const chartId = instance.id;
    const supported = states.filter(state =>
      availableAtExpansion(state.expansion, instance.id)
      && (state.catalog.regionById.has(chartId) || state.catalog.zoneById.has(chartId)));
    assert.ok(supported.length, `${instance.id} has no available chart`);

    for (const state of supported) {
      const context = `${state.expansion.id}: ${chartId}`;
      const stack = floorStack(state, chartId, Number.MAX_SAFE_INTEGER);
      assert.equal(stack?.instance?.id, instance.id, context);
      assert.ok(stack.floors.length > 0, context);
      assert.equal(stack.activeFloor, stack.floors[0].floor, context);
      assert.equal(new Set(stack.floors.map(floor => floor.floor)).size, stack.floors.length, context);

      for (const floor of stack.floors) {
        assert.ok(floor.name && floor.image, context);
        assert.ok(Array.isArray(floor.bosses), context);
        const target = floorStack(state, floor.mapId, floor.mapFloor);
        assert.equal(target?.instance?.id, instance.id, `${context}, floor ${floor.floor}`);
        assert.equal(target.activeFloor, floor.floor, `${context}, floor ${floor.floor}`);
      }
    }
  }
});

test('companion charts retain their canonical floor and the rest of the instance', () => {
  const state = atlasState(expansionById.get('midnight'));
  const firelandsOverview = floorStack(state, 'firelands');
  const firelands = floorStack(state, 'anvil-of-conflagration');

  assert.equal(firelandsOverview.activeFloor, 1);
  assert.deepEqual(firelandsOverview.floors, firelands.floors);
  assert.equal(firelands.activeFloor, 2);
  assert.deepEqual(firelands.floors.map(floor => [floor.floor, floor.mapId, floor.mapFloor]), [
    [1, 'firelands-raid', 1],
    [2, 'anvil-of-conflagration', 1],
    [3, 'sulfuron-keep', 1],
  ]);

  const antorus = floorStack(state, 'seat-of-the-pantheon');
  assert.equal(antorus.instance.id, 'antorus');
  assert.equal(antorus.activeFloor, 10);
  assert.equal(antorus.floors.length, 12);
  assert.equal(antorus.floors[3].mapId, 'elunaria');
  assert.deepEqual(floorStack(state, 'antorus').floors, antorus.floors);
  assert.equal(antorus.floors[9].image, antorus.chart.instanceFloors[0].image);

  const throne = floorStack(state, 'throne-of-the-tides');
  assert.equal(throne.floors[1].mapId, 'throne-of-neptulon');
  assert.deepEqual(floorStack(state, throne.floors[1].mapId).floors, throne.floors);
});

test('Classic and Forever stacks use Classic art and its corresponding encounter coordinates', () => {
  const modern = floorStack(atlasState(expansionById.get('midnight')), 'molten-core');
  const encounter = modern.floors[0].bosses.find(boss => boss.classicPos);
  assert.notDeepEqual(encounter.pos, encounter.classicPos);

  for (const expansion of [expansionById.get('classic'), foreverExpansion]) {
    const stack = floorStack(atlasState(expansion), 'molten-core');
    assert.equal(stack.floors[0].image, stack.chart.classicImage);
    assert.notEqual(stack.floors[0].image, modern.floors[0].image);
    assert.deepEqual(stack.floors[0].bosses.find(boss => boss.id === encounter.id).pos, encounter.classicPos);
  }
});
