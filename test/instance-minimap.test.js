import assert from 'node:assert/strict';
import test from 'node:test';
import { instanceMinimapFloor, loadLocalInstanceMinimap, renderInstanceMinimap } from '../src/instance-minimap.js';

function tile() {
  const blp = Buffer.alloc(164);
  blp.write('BLP2');
  blp.writeUInt32LE(1, 4);
  blp[8] = 3;
  blp[9] = 8;
  blp.writeUInt32LE(2, 12);
  blp.writeUInt32LE(2, 16);
  blp.writeUInt32LE(148, 20);
  blp.writeUInt32LE(16, 84);
  blp.set([
    0, 0, 255, 255, 0, 255, 0, 255,
    255, 0, 0, 255, 255, 255, 255, 0,
  ], 148);
  return blp;
}

test('native Blackrock Depths layouts use the Forever local product and verified floor IDs', async () => {
  const floors = [1, 2].map(floor => instanceMinimapFloor('blackrock-depths', floor, 'forever'));
  assert.deepEqual(floors.map(({ uiMapId, product }) => [uiMapId, product]), [[242, 'wowf'], [243, 'wowf']]);
  assert.ok(floors.every(floor => floor.placements.length >= 33));
  assert.equal(instanceMinimapFloor('blackrock-depths', 3, 'forever'), null);
  assert.equal(instanceMinimapFloor('blackrock-depths', 1, 'retail'), null);
  assert.equal(await loadLocalInstanceMinimap(floors[0]), null);
});

test('native Lower Blackrock Spire maps the six official floors to visible Forever tiles', () => {
  const floors = Array.from({ length: 6 }, (_, index) => instanceMinimapFloor('lower-blackrock-spire', index + 1, 'forever'));
  assert.deepEqual(floors.map(({ uiMapId }) => uiMapId), [250, 251, 252, 253, 254, 255]);
  assert.equal(new Set(floors.flatMap(floor => floor.placements.map(([fileId]) => fileId))).size, 50);
  assert.ok(floors.every(({ product, placements }) => product === 'wowf' && placements.every(row => row.length === 14)));
  assert.equal(instanceMinimapFloor('lower-blackrock-spire', 7, 'forever'), null);
});

test('native minimap composition applies the client texture rotation and keeps holes transparent', async () => {
  const source = { width: 3, height: 2, placements: [[97, 0, 0, 2, 2, 0, 1, 1, 1, 0, 0, 1, 0, 0]] };
  const image = await renderInstanceMinimap(source, fileId => {
    assert.equal(fileId, 97);
    return tile();
  });
  assert.deepEqual([...image.rgba], [
    0, 0, 255, 255, 255, 0, 0, 255, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 255, 0, 255, 0, 0, 0, 0,
  ]);
  assert.equal(await renderInstanceMinimap(source, async () => null), null);
});
