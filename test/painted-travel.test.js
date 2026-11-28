import assert from 'node:assert/strict';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { buildPaintedTravel, maelstromWaters } from '../src/painted-travel.js';
import { whirlpoolSailingRadius, whirlpoolWorld } from '../src/game-maps.js';

test('painted ship routes stay outside the Maelstrom while reaching their docks', t => {
  // Simulate the atlas coastline alpha at the ports relevant to this passage.
  // The center is entirely open sea in the fixture, so only the new exclusion
  // can prevent a route from cutting across the vortex.
  const banks = [
    [280, 206, 315, 258],
    [359, 419, 422, 493],
    [368, 499, 438, 559],
    [784, 455, 855, 512],
    [835, 356, 883, 414],
    [812, 671, 871, 728],
    // Painted ink around Booty Bay can leave a pocket beside its anchor.
    [788, 680, 808, 682], [788, 699, 808, 701],
    [787, 680, 789, 701], [807, 680, 809, 701],
  ];
  const isLand = (x, y) => banks.some(([l, t, r, b]) => x >= l && x <= r && y >= t && y <= b);
  const previousDocument = globalThis.document;
  t.after(() => { globalThis.document = previousDocument; });
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({
        drawImage() {},
        beginPath() {},
        moveTo() {},
        lineTo() {},
        closePath() {},
        fill() {},
        stroke() {},
        getImageData: (_x, _y, width, height) => {
          const data = new Uint8ClampedArray(width * height * 4);
          for (let i = 0; i < width * height; i++) {
            if (isLand(73 + 2 * (i % width), 39 + 2 * Math.floor(i / width))) data[i * 4 + 3] = 255;
          }
          return { data };
        },
      }),
    }),
  };
  const layer = { image: {}, rect: [0, 0, 1, 1] };
  const lanes = buildPaintedTravel(editions.forever, new Map([['coast', layer]]));
  const [cx, cy] = whirlpoolWorld;
  const [rx, ry] = whirlpoolSailingRadius;
  for (const id of ['stormwind-auberdine', 'menethil-theramore', 'ratchet-booty-bay']) {
    const lane = lanes.find(({ route }) => route.id === id);
    assert.ok(lane, `${id} still reaches both ports`);
    assert.deepEqual(lane.points[0], lane.from.point);
    assert.deepEqual(lane.points.at(-1), lane.to.point);
    for (let i = 1; i < lane.points.length; i++) {
      const [ax, ay] = lane.points[i - 1];
      const [bx, by] = lane.points[i];
      const samples = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
      for (let step = 0; step <= samples; step++) {
        const fraction = step / samples;
        const x = ax + (bx - ax) * fraction;
        const y = ay + (by - ay) * fraction;
        // Allow up to one cell of tolerance at the exclusion perimeter.
        assert.ok(((x - cx) / (rx - 2)) ** 2 + ((y - cy) / (ry - 2)) ** 2 > 1,
          `${id} crosses the painted vortex at ${x},${y}`);
        assert.ok(!isLand(x, y), `${id} crosses the coast at ${x},${y}`);
      }
    }
  }
  assert.ok(maelstromWaters(...whirlpoolWorld));
});
