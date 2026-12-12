import test from 'node:test';
import assert from 'node:assert/strict';
import { getInstanceFloorGuide } from '../src/instance-floor-guide.js';
import { instanceById } from '../src/instances.js';

const spire = instanceById.get('lower-blackrock-spire');

test('all mapped Lower Spire bosses have Classic and Forever tactics', () => {
  for (const boss of spire.bosses) {
    for (const edition of ['classic', 'forever']) {
      const guide = getInstanceFloorGuide({ instanceId: spire.id, edition, boss });
      assert.equal(guide.title, 'Encounter tactics');
      assert.ok(guide.steps.length, `${boss.name} should have a combat plan`);
      assert.ok(guide.abilities.length, `${boss.name} should list a mechanic`);
    }
  }
});

test('the live Retail encounter never displays legacy tactics as current', () => {
  const boss = spire.bosses[0];
  const live = getInstanceFloorGuide({ instanceId: spire.id, edition: 'retail', boss });
  assert.equal(live, null);
  const liveDungeon = getInstanceFloorGuide({ instanceId: spire.id, edition: 'retail' });
  assert.equal(liveDungeon.title, 'Dungeon guide');
  const classicEra = getInstanceFloorGuide({ instanceId: spire.id, edition: 'retail', expansionId: 'classic', boss });
  assert.equal(classicEra.edition, 'Classic');
  assert.ok(classicEra.steps.length);
  assert.equal(getInstanceFloorGuide({ instanceId: 'upper-blackrock-spire', edition: 'classic', boss }), null);
});

test('dungeon briefings and Blackrock Depths encounter advice respect edition', () => {
  const briefing = getInstanceFloorGuide({ instanceId: spire.id, edition: 'forever' });
  assert.ok(briefing.steps.some(([title]) => title === 'Outside the dungeon'));

  const emperor = instanceById.get('blackrock-depths').bosses.find(boss => boss.id === 387);
  const forever = getInstanceFloorGuide({ instanceId: 'blackrock-depths', edition: 'forever', boss: emperor });
  assert.ok(forever.abilities.some(([name]) => name === 'Avatar of Flame'));
  const classic = getInstanceFloorGuide({ instanceId: 'blackrock-depths', edition: 'classic', boss: emperor });
  assert.equal(classic, null);
});
