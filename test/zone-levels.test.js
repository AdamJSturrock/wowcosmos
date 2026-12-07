import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { zoneLevelRange } from '../src/zone-levels.js';

const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('zoneLevelRange returns era-accurate brackets across all editions and expansions and null for capitals', () => {
  // Classic & WoW: Forever
  assert.equal(zoneLevelRange('elwynn-forest', 'classic', 'classic'), '1–10');
  assert.equal(zoneLevelRange('westfall', 'classic', 'classic'), '10–20');
  assert.equal(zoneLevelRange('duskwood', 'classic', 'classic'), '18–30');
  assert.equal(zoneLevelRange('stranglethorn-vale', 'classic', 'classic'), '30–45');
  assert.equal(zoneLevelRange('eastern-plaguelands', 'classic', 'classic'), '53–60');
  assert.equal(zoneLevelRange('mount-hyjal', 'forever', 'forever'), '55–60');
  assert.equal(zoneLevelRange('zephras-isle', 'forever', 'forever'), '58–60');
  assert.equal(zoneLevelRange('riverglades', 'forever', 'forever'), '20–30');
  assert.equal(zoneLevelRange('shendralas', 'forever', 'forever'), '45–55');

  // TBC & Wrath
  assert.equal(zoneLevelRange('eversong-woods', 'retail', 'burning-crusade'), '1–10');
  assert.equal(zoneLevelRange('ghostlands', 'retail', 'burning-crusade'), '10–20');
  assert.equal(zoneLevelRange('hellfire-peninsula', 'retail', 'burning-crusade'), '58–63');
  assert.equal(zoneLevelRange('netherstorm', 'retail', 'burning-crusade'), '67–70');
  assert.equal(zoneLevelRange('isle-of-queldanas', 'retail', 'burning-crusade'), '70');
  assert.equal(zoneLevelRange('borean-tundra', 'retail', 'wrath'), '68–72');
  assert.equal(zoneLevelRange('icecrown', 'retail', 'wrath'), '77–80');

  // Cataclysm & revamped old world
  assert.equal(zoneLevelRange('mount-hyjal', 'retail', 'cataclysm'), '80–82');
  assert.equal(zoneLevelRange('deepholm', 'retail', 'cataclysm'), '82–83');
  assert.equal(zoneLevelRange('twilight-highlands', 'retail', 'cataclysm'), '84–85');
  assert.equal(zoneLevelRange('westfall', 'retail', 'cataclysm'), '10–15');
  assert.equal(zoneLevelRange('eastern-plaguelands', 'retail', 'cataclysm'), '40–45');

  // MoP, WoD, Legion, BfA, SL, DF, TWW, Midnight
  assert.equal(zoneLevelRange('the-jade-forest', 'retail', 'mists'), '85–86');
  assert.equal(zoneLevelRange('frostfire-ridge', 'retail', 'warlords'), '90–92');
  assert.equal(zoneLevelRange('azsuna', 'retail', 'legion'), '100–110');
  assert.equal(zoneLevelRange('tiragarde-sound', 'retail', 'battle-for-azeroth'), '110–120');
  assert.equal(zoneLevelRange('tiragarde-sound', 'retail', 'midnight'), '10–60');
  assert.equal(zoneLevelRange('nazjatar', 'retail', 'battle-for-azeroth'), '120');
  assert.equal(zoneLevelRange('nazjatar', 'retail', 'midnight'), '50–60');
  assert.equal(zoneLevelRange('bastion', 'retail', 'shadowlands'), '50–53');
  assert.equal(zoneLevelRange('the-waking-shores', 'retail', 'dragonflight'), '60–62');
  assert.equal(zoneLevelRange('isle-of-dorn', 'retail', 'the-war-within'), '70–73');
  assert.equal(zoneLevelRange('eversong-woods', 'retail', 'midnight'), '80–90');
  assert.equal(zoneLevelRange('zulaman', 'retail', 'midnight'), '80–90');
  assert.equal(zoneLevelRange('harandar', 'retail', 'midnight'), '80–90');
  assert.equal(zoneLevelRange('predacea', 'retail', 'midnight'), '80–90');

  // Capitals return null across every edition
  for (const [ed, cat] of Object.entries(editions)) {
    const exp = ed === 'retail' ? 'midnight' : ed;
    for (const z of cat.zones) {
      if (z.kind === 'capital') {
        assert.equal(zoneLevelRange(z.id, ed, exp), null, `Capital ${z.id} (${ed}) should return null`);
      }
    }
  }
});

test('map chrome disables accidental selection while preserving selection on copyable text and inputs', () => {
  const atlasCss = read('src/atlas.css');
  const gathCss = read('src/gathering.css');
  const mobileCss = read('src/mobile-ux.css');

  for (const selector of ['.map-shell', '.globe-overlay', '.globe-gathering', '.map-navigation', '.map-tools', '.index-top', '.tabs', '.directory', '.earth-controls', '.streetview-pegman', '.audio-tour-beacon']) {
    assert.ok(atlasCss.includes(selector), `atlas.css should include ${selector} in no-select rule`);
  }
  assert.match(atlasCss, /user-select:\s*none;/);
  assert.match(atlasCss, /-webkit-user-select:\s*none;/);
  assert.match(atlasCss, /-webkit-touch-callout:\s*none;/);
  assert.match(atlasCss, /-webkit-user-drag:\s*none;/);

  for (const copyable of ['input', 'textarea', 'code', '.gath-card-way', '.gath-qd-story', '.gath-qd-desc', '.lore-dialog', '.lore-body', '[contenteditable]', '.placement-output']) {
    assert.ok(atlasCss.includes(copyable), `atlas.css should preserve text selection on ${copyable}`);
  }
  assert.match(atlasCss, /user-select:\s*text;/);
  assert.match(gathCss, /user-select:\s*none;/);
  assert.match(gathCss, /user-select:\s*text;/);
  assert.match(mobileCss, /user-select:\s*none;/);
  assert.match(mobileCss, /user-select:\s*text;/);
});

test('top bar is uncluttered and sidebar Resources tab houses Map Layers, Zone Levels, Resources, and Travel Routes', () => {
  const html = read('index.html');
  const globeJs = read('src/globe.js');
  const appJs = read('src/app.js');

  const mapToolsMatch = html.match(/<div id="map-tools-panel"[\s\S]*?<\/div>\s*<div id="worlds-scene"/);
  assert.ok(mapToolsMatch, '#map-tools-panel block found');
  const mapToolsHtml = mapToolsMatch[0];
  assert.ok(mapToolsHtml.includes('id="retail-projection"'));
  assert.ok(mapToolsHtml.includes('class="placement-tools"'));
  for (const movedId of ['labels-toggle', 'levels-toggle', 'faction-toggle', 'hubs-toggle', 'capitals-toggle', 'routes-toggle', 'flights-toggle', 'instances-filter', 'gathering-toggle']) {
    assert.equal(mapToolsHtml.includes(`id="${movedId}"`), false, `#${movedId} must not be inside #map-tools-panel`);
  }

  const layersMatch = html.match(/<details id="sidebar-layers-box"[\s\S]*?<\/details>/);
  assert.ok(layersMatch, '#sidebar-layers-box found in sidebar');
  for (const movedId of ['labels-toggle', 'levels-toggle', 'hubs-toggle', 'routes-toggle', 'faction-toggle', 'capitals-toggle', 'flights-toggle', 'instances-filter']) {
    assert.ok(layersMatch[0].includes(`id="${movedId}"`), `#${movedId} should live inside #sidebar-layers-box`);
  }

  assert.ok(globeJs.includes('zoneLevelRange'));
  assert.ok(globeJs.includes('state.zoneLevels'));
  assert.ok(globeJs.includes('zone-level-label'));
  assert.ok(appJs.includes('zoneLevels'));
  assert.ok(appJs.includes('renderTravelPanel'));
});
