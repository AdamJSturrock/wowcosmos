import assert from 'node:assert/strict';
import test from 'node:test';
import { createPointTalentEngine } from '../src/point-talent-rules.js';

const classData = {
  id: 'test-class',
  trees: [
    {
      name: 'First tree',
      talents: [
        { id: 'root', name: 'Root', row: 0, col: 0, maxRank: 5 },
        { id: 'flex', name: 'Flex', row: 0, col: 1, maxRank: 3 },
        { id: 'depends', name: 'Depends', row: 1, col: 0, maxRank: 1, requires: 'root', requiredRank: 4 },
        { id: 'next', name: 'Next', row: 1, col: 1, maxRank: 5 },
        { id: 'third', name: 'Third', row: 2, col: 0, maxRank: 1 },
      ],
    },
    { name: 'Second tree', talents: [{ id: 'other', name: 'Other', row: 0, col: 0, maxRank: 5 }] },
  ],
};

test('classic point budget starts at level 10 and respects ranking and tier gates', () => {
  const engine = createPointTalentEngine({ id: 'classic', maxLevel: 60 }, classData);
  for (const [level, expected] of [[1, 0], [9, 0], [10, 1], [14, 5], [60, 51]]) {
    assert.equal(engine.summary(engine.restore({ level })).budget, expected, `level ${level}`);
  }
  let state = engine.restore({ level: '20', build: 'root:3,flex:3' });
  assert.match(engine.reason(state, 'depends'), /Learn rank 4 of Root/);
  assert.equal(engine.reason(state, 'next'), null);
  state = engine.adjust(state, 'root');
  state = engine.adjust(state, 'depends');
  assert.equal(state.ranks.depends, 1);
  assert.match(engine.reason(state, 'depends'), /Maximum rank/);
  assert.match(engine.reason(state, 'third'), /Spend 10 points in earlier rows/);
});

test('refund preserves the required earlier points and prerequisite ranks', () => {
  const engine = createPointTalentEngine({ id: 'classic', maxLevel: 60 }, classData);
  const state = engine.restore({ build: 'root:4,flex:1,depends:1,next:3' });
  assert.equal(engine.adjust(state, 'root', -1), state);
  assert.match(engine.reason(state, 'root', -1), /Remove points from Depends/);
  assert.equal(engine.adjust(state, 'flex', -1), state);
  const unused = engine.adjust(state, 'next', -1);
  assert.equal(unused.ranks.next, 2);
  assert.equal(state.ranks.next, 3);
  assert.equal(engine.adjust(engine.restore(), 'next', -1).ranks.next, undefined);
});

test('URL shares restore deterministically, retain no impossible rank and safely trim on lowering level', () => {
  const engine = createPointTalentEngine({ id: 'classic', maxLevel: 60 }, classData);
  const initial = engine.restore({ build: 'next:4,flex:2,root:5,other:2,depends:1,third:1' });
  const url = engine.serialize(initial);
  assert.deepEqual(engine.restore(url), initial);
  assert.equal(initial.ranks.third, 1);
  const trimmed = engine.setLevel(initial, '15');
  assert.equal(engine.summary(trimmed).spent, 6);
  assert.equal(trimmed.ranks.next, undefined);
  assert.equal(trimmed.ranks.third, undefined);
  assert.equal(engine.setLevel(trimmed, '61'), trimmed);
  assert.deepEqual(engine.restore(engine.serialize(trimmed)), trimmed);
  assert.equal(engine.reset(trimmed).level, 15);
  assert.equal(engine.summary(engine.reset(trimmed)).spent, 0);

  const bad = engine.restore({ level: '-7', build: 'root:6,other:2,third:1,unknown:1,root:2,root:4' });
  assert.equal(bad.level, 60);
  assert.equal(bad.ranks.root, 2);
  assert.equal(bad.ranks.other, 2);
  assert.equal(bad.ranks.third, undefined);
  assert.equal(engine.summary(engine.restore({ build: 'x'.repeat(10000) })).spent, 0);
});

test('restoration supports same-row prerequisites listed after their dependent', () => {
  const data = { id: 'same-row', trees: [{ name: 'Tree', talents: [
    { id: 'dependent', name: 'Dependent', row: 0, col: 0, maxRank: 1, requires: 'prerequisite' },
    { id: 'prerequisite', name: 'Prerequisite', row: 0, col: 1, maxRank: 1 },
  ] }] };
  const engine = createPointTalentEngine({ id: 'classic', maxLevel: 60 }, data);
  const state = engine.restore({ build: 'dependent:1,prerequisite:1' });
  assert.equal(state.ranks.dependent, 1);
  assert.equal(state.ranks.prerequisite, 1);
  assert.match(engine.reason(state, 'prerequisite', -1), /Remove points from Dependent/);
});

test('Cataclysm rules honor the level schedule, primary tree lock and specialization switch', () => {
  const pointsByLevel = Array.from({ length: 86 }, (_, level) => {
    if (level < 10) return 0;
    if (level === 10) return 1;
    if (level <= 80) return 2 + Math.floor((level - 11) / 2);
    return 36 + level - 80;
  });
  const data = {
    id: 'cataclysm-class',
    trees: ['Primary tree', 'Secondary tree'].map((name, tree) => ({
      name,
      talents: Array.from({ length: 7 }, (_, row) => ({
        id: `tree-${tree}-row-${row}`,
        name: `Tree ${tree} Row ${row}`, row, col: 0, maxRank: row < 6 ? 5 : 1,
      })),
    })),
  };
  const engine = createPointTalentEngine({ id: 'cataclysm', maxLevel: 85, pointsByLevel, primaryMinimum: 31 }, data);
  for (const [level, budget] of [[10, 1], [11, 2], [12, 2], [69, 31], [80, 36], [81, 37], [85, 41]]) {
    assert.equal(engine.summary(engine.restore({ level })).budget, budget);
  }

  let state = engine.restore();
  assert.match(engine.reason(state, 'tree-1-row-0'), /Spend 31 points in Primary tree first/);
  for (const talent of data.trees[0].talents) {
    for (let i = 0; i < talent.maxRank; i += 1) state = engine.adjust(state, talent.id);
  }
  state = engine.adjust(state, 'tree-1-row-0');
  assert.deepEqual(engine.summary(state).treePoints, [31, 1]);
  assert.match(engine.reason(state, 'tree-0-row-6', -1), /Remove points from Tree 1 Row 0/);
  assert.deepEqual(engine.restore(engine.serialize(state)), state);
  const switched = engine.setPrimary(state, 1);
  assert.equal(switched.primary, 1);
  assert.deepEqual(engine.summary(switched).treePoints, [0, 1]);
  assert.match(engine.reason(switched, 'tree-0-row-0'), /Spend 31 points in Secondary tree first/);
});

test('per-class override controls initial selectable level and earned talent points', () => {
  const engine = createPointTalentEngine({ id: 'wrath', maxLevel: 80 }, {
    ...classData, minLevel: 55, pointsByLevel: { 55: 0, 56: 29, 58: 49, 80: 71 },
  });
  assert.equal(engine.restore({ level: '54' }).level, 80);
  assert.equal(engine.summary(engine.restore({ level: '55' })).budget, 0);
  assert.equal(engine.summary(engine.restore({ level: '56' })).budget, 29);
});

test('explicit gate milestones override placement rows when an edition uses unusual placements', () => {
  const data = { id: 'custom-gates', trees: [{ name: 'Tree', talents: [
    { id: 'root', name: 'Root', row: 0, col: 0, maxRank: 5 },
    { id: 'first', name: 'First', row: 2, col: 0, maxRank: 1, requiredPoints: 5 },
  ] }] };
  const engine = createPointTalentEngine({ id: 'forever', maxLevel: 60 }, data);
  const state = engine.restore({ build: 'first:1,root:5' });
  assert.equal(state.ranks.first, 1);
});

test('a data error cannot silently connect an unavailable prerequisite', () => {
  const data = { id: 'invalid', trees: [{ name: 'Tree', talents: [
    { id: 'dependent', name: 'Dependent', row: 1, col: 0, maxRank: 1, requires: 'missing' },
  ] }] };
  assert.throws(() => createPointTalentEngine({ id: 'classic', maxLevel: 60 }, data), /Missing same-tree prerequisite/);
});

test('Forever Legacy Talented starts points earlier and retains the 51-point cap', () => {
  const engine = createPointTalentEngine({ id: 'forever', maxLevel: 60, legacyTalentRanks: 5 }, classData);
  for (const [level, legacy, expected] of [[5, 4, 0], [5, 5, 1], [9, 0, 0], [9, 1, 1], [55, 5, 51], [60, 5, 51]]) {
    assert.equal(engine.summary(engine.restore({ level, legacy })).budget, expected, `level ${level}, legacy ${legacy}`);
  }
  const state = engine.restore({ level: 5, legacy: 5, build: 'root:1' });
  assert.deepEqual(engine.restore(engine.serialize(state)), state);
  const lowered = engine.setLegacy(state, 4);
  assert.equal(lowered.legacy, 4);
  assert.equal(engine.summary(lowered).spent, 0);
  assert.equal(engine.setLegacy(lowered, 6), lowered);
  assert.equal(engine.restore({ legacy: 9 }).legacy, 0);
});
