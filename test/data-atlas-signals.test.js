import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeSignals, encodeCsv } from '../src/data-atlas-signals.js';

test('market basket uses median observations, fixed quantities, and complete dates', () => {
  const input = [
    '\ufeffdate,market,item,unit_gold,basket_units',
    '2026-12-01,EU,Ore,10,2',
    '2026-12-01,EU,Ore,14,2',
    '2026-12-01,EU,"Herb, wild",5,3',
    '2026-12-02,EU,Ore,23,2',
  ].join('\r\n');

  const result = analyzeSignals('market', input);
  assert.deepEqual(result.rows, [['2026-12-01', 'EU', 39, 2]]);
  assert.match(result.note, /1 incomplete/u);
  assert.throws(() => analyzeSignals('market', input.replace('Ore,23,2', 'Ore,23,4')), /same basket_units/u);
  assert.throws(() => analyzeSignals('market', input.replace('2026-12-02', '2026-02-31')), /valid YYYY-MM-DD/u);
});

test('crafting expands nested inputs and rejects malformed dependencies', () => {
  const input = [
    'ingredient,recipe,quantity,unit_gold',
    'Ore,"Bar ""Bright""",3,2',
    '"Bar ""Bright""",Blade,2,',
    'Leather,Blade,1,4',
    'Ore,Blade,1,2',
  ].join('\n');

  assert.deepEqual(analyzeSignals('crafting', input).rows, [
    ['Blade', 18, 2, 'Ore', 14],
    ['Bar "Bright"', 6, 1, 'Ore', 6],
  ]);

  const header = 'recipe,ingredient,quantity,unit_gold\n';
  assert.throws(() => analyzeSignals('crafting', header + 'a,b,1,\nb,a,1,'), /depends on itself/u);
  assert.throws(() => analyzeSignals('crafting', header + 'a,b,1,'), /add a recipe/u);
  assert.throws(() => analyzeSignals('crafting', header + 'a,"unclosed,1,2'), /quoted value on line 2/u);
});

test('progression reports quartiles from each guild’s earliest recorded clear', () => {
  const input = [
    'guild,raid,difficulty,boss,first_kill_date,tier_start_date',
    'One,Siege,Heroic,Giant,2026-01-11,2026-01-01',
    'One,Siege,Heroic,Giant,2026-01-02,2026-01-01',
    'Two,Siege,Heroic,Giant,2026-01-06,2026-01-01',
    'Three,Siege,Heroic,Giant,2026-01-08,2026-01-01',
  ].join('\n');

  assert.deepEqual(analyzeSignals('progression', input).rows, [
    ['Siege', 'Heroic', 'Giant', '2026-01-01', 3, 3, 5, 6],
  ]);
});

test('atlas activity stays edition-specific and rejects duplicate aggregates', () => {
  const input = [
    'date,edition,place,opens',
    '2026-12-01,Retail,Barrens,100',
    '2026-12-02,Retail,Barrens,40',
    '2026-12-01,Classic,Barrens,50',
  ].join('\n');

  assert.deepEqual(analyzeSignals('activity', input).rows, [
    ['Retail', 'Barrens', 140, 2, '2026-12-01', 100],
    ['Classic', 'Barrens', 50, 1, '2026-12-01', 50],
  ]);
  assert.throws(() => analyzeSignals('activity', input + '\n2026-12-01,Retail,Barrens,40'), /aggregated row/u);
});

test('CSV export quotes cells and shields formula strings while preserving numeric values', () => {
  const csv = encodeCsv(['Label', 'Value'], [
    ['=SUM(1)', -2],
    ['  @HYPERLINK', null],
    ['Quoted "place"', 'one,two'],
    ['\tPlain', '＝1+1'],
  ]);
  assert.equal(csv, [
    '\ufeff"Label","Value"',
    '"\'=SUM(1)","-2"',
    '"\'  @HYPERLINK",""',
    '"Quoted ""place""","one,two"',
    '"\'\tPlain","\'＝1+1"',
    '',
  ].join('\r\n'));
});
