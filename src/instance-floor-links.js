// Floor links from ForeverDungeonRoutes v1.5.6, checked against Blizzard's
// UiMapGroupMember tables and retained only when the matching map art is shown.
// https://github.com/Checkov23/ForeverDungeonRoutes/blob/8ce7b6b175f4cb69e333b12ef604b7faa284291b/ForeverDungeonRoutes/Data/DefaultRoutes.lua
// https://wago.tools/db2/UiMapGroupMember?build=12.1.5.70448
//
// MIT License
//
// Copyright (c) 2026 Checkov23
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.

const connectionSets = new Map([
  ['lower-blackrock-spire', {
    mapArtId: 1583,
    pairs: [
      [[3, .5693, .5154], [2, .5693, .5154]],
      [[2, .585, .5959], [1, .585, .5959]],
      [[1, .6094, .7174], [2, .6094, .7174]],
      [[2, .498, .7379], [3, .498, .7379]],
      [[3, .459, .6413], [4, .459, .6413]],
      [[4, .4268, .7438], [5, .4268, .7438]],
      [[5, .4062, .6032], [6, .4062, .6032]],
      [[4, .5352, .3895], [3, .5352, .3895]],
    ],
  }],
  ['blackrock-depths', {
    mapArtId: 1584,
    pairs: [
      [[1, .6495, .2977], [2, .643, .5857]],
    ],
  }],
  ['blackwing-lair', {
    mapArtId: 2677,
    pairs: [
      [[1, .4346, .2928], [2, .5113, .3407]],
      [[2, .458, .754], [3, .4736, .8009]],
      [[3, .3906, .1523], [4, .3136, .4294]],
    ],
  }],
  ['gnomeregan', {
    mapArtId: 721,
    pairs: [
      [[1, .5791, .4934], [2, .8389, .4539]],
      [[2, .2852, .7262], [3, .3096, .3206]],
    ],
  }],
  ['temple-of-ahnqiraj', {
    mapArtId: 3428,
    pairs: [
      [[2, .5146, .6559], [1, .3251, .4428]],
      [[1, .3076, .4597], [3, .4405, .4557]],
    ],
  }],
]);

function endpoint([floor, x, y]) {
  return { floor, pos: [x, y] };
}

export function instanceFloorLinks(instanceId, floors = []) {
  const set = connectionSets.get(instanceId);
  if (!set) return [];

  const registeredFloorNumbers = new Set(floors.filter(({ floor, image }) =>
    image?.endsWith(`/original/${set.mapArtId}-${floor}.jpg`),
  ).map(({ floor }) => floor));
  return set.pairs
    .filter(([from, to]) => registeredFloorNumbers.has(from[0]) && registeredFloorNumbers.has(to[0]))
    .map(([from, to]) => ({ from: endpoint(from), to: endpoint(to) }));
}
