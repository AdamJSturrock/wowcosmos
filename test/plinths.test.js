import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PLINTH_GROUPS,
  PLINTH_MODES,
  SIMPLE_FINISH_BY_ID,
  SIMPLE_PLINTH_FINISHES,
  THEMED_PLINTH_BY_ID,
  THEMED_PLINTHS,
  getThemedPlinth,
  resolveDefaultPlinth,
} from '../src/plinths-manifest.js';
import { LIGHTING_PRESETS } from '../src/boss-viewer-3d.js';
import { instanceCatalog } from '../src/instances-data.js';
import { parseEmbedParams, parsePlinthParam } from '../src/models-embed.js';
import { buildEmbedQueryParams } from '../src/models-embed-docs.js';
import { renderModelsPage } from '../scripts/models-page.js';
import { renderModelsEmbedPage } from '../scripts/models-embed-page.js';

test('plinth catalog exposes 3 modes, 9 simple finishes, and 32 valid AAA themed plinths', () => {
  assert.deepEqual(PLINTH_MODES.map(m => m.id), ['none', 'simple', 'themed']);
  assert.deepEqual(PLINTH_MODES.map(m => m.label), ['None', 'Simple', 'Themed']);
  assert.equal(SIMPLE_PLINTH_FINISHES.length, 9);
  assert.equal(THEMED_PLINTHS.length, 32);

  const ids = new Set();
  const groupIds = new Set(PLINTH_GROUPS.map(g => g.id));
  let glbCount = 0;
  let shaderCount = 0;

  for (const p of THEMED_PLINTHS) {
    assert.ok(!ids.has(p.id), `duplicate plinth id: ${p.id}`);
    ids.add(p.id);
    assert.ok(groupIds.has(p.group), `unknown group ${p.group} on ${p.id}`);
    assert.ok(p.name.length > 0);
    if (p.kind === 'glb') {
      glbCount++;
      assert.match(p.url, /^https:\/\/models\.wowcosmos\.com\/plinths\/[a-z0-9-]+\.glb$/);
      assert.match(p.thumbUrl, /^https:\/\/models\.wowcosmos\.com\/plinths\/thumbs\/[a-z0-9-]+\.webp$/);
      assert.ok(p.cal && p.cal.radius > 0 && Number.isFinite(p.cal.standTopY), `missing calibration on ${p.id}`);
    } else {
      shaderCount++;
      assert.equal(p.kind, 'shader');
      assert.ok(p.previewGradient);
    }
  }
  assert.equal(glbCount, 29);
  assert.equal(shaderCount, 3);
  assert.equal(getThemedPlinth('unknown-id').id, 'titan-sanctuary');
});

test('resolveDefaultPlinth lore-matches heroes, era forms, iconic bosses, starships, and all 213 WoW instances', () => {
  // Floating starships & monuments default to none
  assert.equal(resolveDefaultPlinth({ slug: 'the-vindicaar', category: 'starship' }).mode, 'none');
  assert.equal(resolveDefaultPlinth({ slug: 'tempest-keep', category: 'starship' }).mode, 'none');
  assert.equal(resolveDefaultPlinth({ slug: 'dalaran', category: 'monument' }).mode, 'none');

  // Heroes & era variants
  assert.deepEqual(resolveDefaultPlinth({ slug: 'illidan-tbc', category: 'hero' }), { mode: 'themed', plinthId: 'legion-fel' });
  assert.deepEqual(resolveDefaultPlinth({ slug: 'illidan-kaldorei', category: 'hero' }), { mode: 'themed', plinthId: 'ardenweald-dream' });
  assert.deepEqual(resolveDefaultPlinth({ slug: 'arthas-lich-king', category: 'hero' }), { mode: 'themed', plinthId: 'icecrown-frost' });
  assert.deepEqual(resolveDefaultPlinth({ slug: 'arthas-paladin', category: 'hero' }), { mode: 'themed', plinthId: 'arathi-sacred-flame' });
  assert.deepEqual(resolveDefaultPlinth({ slug: 'xalatath', category: 'hero' }), { mode: 'themed', plinthId: 'karesh-void' });
  assert.deepEqual(resolveDefaultPlinth({ slug: 'queen-azshara', category: 'hero' }), { mode: 'themed', plinthId: 'nazjatar-naga' });
  assert.deepEqual(resolveDefaultPlinth({ slug: 'kaelthas-revendreth', category: 'hero' }), { mode: 'themed', plinthId: 'revendreth-venthyr' });

  // Iconic boss overrides
  assert.deepEqual(resolveDefaultPlinth({ id: 1650, instanceId: 'ulduar' }), { mode: 'themed', plinthId: 'celestial-starfield' });
  assert.deepEqual(resolveDefaultPlinth({ id: 198, instanceId: 'firelands' }), { mode: 'themed', plinthId: 'molten-crucible' });
  assert.deepEqual(resolveDefaultPlinth({ id: 1633, instanceId: 'icecrown-citadel' }), { mode: 'themed', plinthId: 'blood-sanctuary' });
  assert.deepEqual(resolveDefaultPlinth({ id: 1631, instanceId: 'icecrown-citadel' }), { mode: 'themed', plinthId: 'plague-unholy' });

  // Every single WoW raid & dungeon instance resolves to a valid themed plinth
  assert.ok(instanceCatalog.length >= 200);
  for (const inst of instanceCatalog) {
    const res = resolveDefaultPlinth({ instanceId: inst.id, expansion: inst.expansion });
    assert.equal(res.mode, 'themed');
    assert.ok(THEMED_PLINTH_BY_ID.has(res.plinthId), `instance ${inst.id} resolved to unknown plinth ${res.plinthId}`);
  }
});

test('embed ?plinth= param parsing & serialization preserves backward compatibility with ?pedestal=', () => {
  assert.deepEqual(parsePlinthParam('none', true), { mode: 'none', explicit: true, simpleFinish: 'lighting', theme: 'auto' });
  assert.deepEqual(parsePlinthParam('simple:fel', true), { mode: 'simple', explicit: true, simpleFinish: 'fel', theme: 'auto' });
  assert.deepEqual(parsePlinthParam('molten-crucible', true), { mode: 'themed', explicit: true, simpleFinish: 'lighting', theme: 'molten-crucible' });

  const legacyOff = parseEmbedParams('?model=illidan-tbc&pedestal=0');
  assert.equal(legacyOff.pedestal, false);
  assert.equal(legacyOff.plinth.mode, 'none');

  const simpleParam = parseEmbedParams('?model=illidan-tbc&plinth=simple:obsidian');
  assert.equal(simpleParam.pedestal, true);
  assert.equal(simpleParam.plinth.mode, 'simple');
  assert.equal(simpleParam.plinth.simpleFinish, 'obsidian');
  assert.ok(SIMPLE_FINISH_BY_ID.has(simpleParam.plinth.simpleFinish));

  const q1 = buildEmbedQueryParams({ model: 'illidan-tbc', bg: 'auto', plinth: 'legion-fel' });
  assert.equal(q1.get('plinth'), 'legion-fel');
  const q2 = buildEmbedQueryParams({ model: 'illidan-tbc', bg: 'auto', plinth: 'simple:fel' });
  assert.equal(q2.get('plinth'), 'simple:fel');
  const q3 = buildEmbedQueryParams({ model: 'illidan-tbc', bg: 'auto', plinth: 'none' });
  assert.equal(q3.get('plinth'), 'none');
});

test('rendered /models/ and /models/embed/ HTML expose None, Simple, and Themed plinth controls', () => {
  const studioHtml = renderModelsPage('https://wowcosmos.com', 'en');
  assert.match(studioHtml, /id="models-plinth-popover"/);
  assert.match(studioHtml, /data-plinth-mode="none"/);
  assert.match(studioHtml, /data-plinth-mode="simple"/);
  assert.match(studioHtml, /data-plinth-mode="themed"/);
  assert.match(studioHtml, /data-embed-plinth-select/);

  const embedHtml = renderModelsEmbedPage('https://wowcosmos.com', 'en');
  assert.match(embedHtml, /data-embed-plinth/);
});

test('colour lighting can be turned off (neutral) across studio, overlay, and embed, and themed GLB plinths omit floorHalo ring', () => {
  assert.ok(LIGHTING_PRESETS.neutral && LIGHTING_PRESETS.neutral.neutral === true);
  assert.equal(parseEmbedParams('?model=arthas-lich-king&lighting=neutral').lighting, 'neutral');
  assert.equal(parseEmbedParams('?model=arthas-lich-king&lighting=off').lighting, 'neutral');

  const studioHtml = renderModelsPage('https://wowcosmos.com', 'en');
  assert.match(studioHtml, /data-lighting-preset="neutral"/);
  assert.match(studioHtml, /data-embed-opt-lighting="neutral"/);

  const embedHtml = renderModelsEmbedPage('https://wowcosmos.com', 'en');
  assert.match(embedHtml, /data-embed-lighting="neutral"/);

  const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(indexHtml, /data-light="neutral"/);

  const plinthRendererSrc = readFileSync(new URL('../src/plinth-renderer.js', import.meta.url), 'utf8');
  assert.doesNotMatch(plinthRendererSrc, /floorHalo/);
  assert.match(plinthRendererSrc, /function setUplightEnabled\(/);
});
