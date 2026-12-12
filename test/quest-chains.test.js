import assert from 'node:assert/strict';
import test from 'node:test';
import { chainPath, defiasChain, editions, questChainPaths, questChainRedirects } from '../scripts/quest-chains.js';
import { renderQuestChainsPage } from '../scripts/quest-chains-page.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';

const origin = 'https://atlas.example';
const atlasPaths = new Set(canonicalSocialEntries().map(socialPath));

test('Defias chain preserves quest order across both editions with local maps', () => {
  for (const edition of editions) {
    const { route, zones, pins, waypoints, minimumLevel } = defiasChain(edition);
    assert.deepEqual(route.map(step => step.id), [65, 132, 135, 141, 142, 155, 166]);
    assert.equal(minimumLevel, 14);
    assert.equal(route.at(-1).indoor, true);
    assert.equal(Object.values(zones).length, 3);
    assert.equal(pins.length, 5);
    for (const zone of Object.values(zones)) assert.ok(atlasPaths.has(zone.path), zone.path);
    const lines = waypoints.split('\n');
    assert.match(lines[0], /^\/way #1436 56\.3 47\.5 /);
    assert.match(lines[1], /^\/way #1433 /);
    assert.ok(lines.some(line => /^\/way #1453 /.test(line)));
    assert.ok(lines.some(line => /^\/way #1436 45\.1 69\.3 /.test(line)));
    assert.ok(lines.some(line => /^\/way #1436 55\.7 47\.5 /.test(line)));
    assert.ok(lines.some(line => /^\/way #1436 38\.0 77\.5 /.test(line)));
    assert.ok(lines.every((line, index) => index === 0 || line !== lines[index - 1]));
    assert.doesNotMatch(waypoints, /https?:/);
  }
  assert.match(defiasChain(editions[0]).waypoints, /#1433 21\.4 45\.4/);
  assert.match(defiasChain(editions[1]).waypoints, /#1433 26\.5 45\.4/);
});

test('each edition is crawlable and every map pin points to a step on the page', () => {
  assert.deepEqual(questChainPaths, editions.map(chainPath));
  for (const edition of editions) {
    const html = renderQuestChainsPage(origin, edition);
    assert.ok(html.includes(`rel="canonical" href="${origin}${chainPath(edition)}"`));
    assert.equal([...html.matchAll(/id="step-\d"/g)].length, 7);
    for (const [, step] of html.matchAll(/href="#step-(\d+)"/g)) {
      assert.ok(html.includes(`id="step-${step}"`));
    }
    assert.match(html, /<textarea[^>]*data-waypoints readonly/);
    assert.match(html, /data-chain-resume href="#step-1">Start step 1/);
    assert.match(html, /data-chain-resume-map href="[^"]+\?quest=65"/);
    assert.equal([...html.matchAll(/data-step-waypoints="\/way #[0-9]+ /g)].length, 7);
    assert.match(html, /data-copy-step-waypoints hidden>Copy step waypoints/);
    const deadminesHash = edition.id === 'classic' ? '#classic/deadmines' : '#deadmines';
    assert.ok(html.includes(`href="/atlas/retail/deadmines/?floor=2${deadminesHash}"`), edition.id);
  }
});

test('each quest stop opens its own map with the correct quest selected', () => {
  for (const edition of editions) {
    const html = renderQuestChainsPage(origin, edition);
    const { route, zones } = defiasChain(edition);
    for (const step of route) {
      const start = html.indexOf(`id="step-${step.number}"`);
      const next = html.indexOf(`id="step-${step.number + 1}"`);
      const stepHtml = html.slice(start, next === -1 ? undefined : next);
      for (const { zone } of step.points) {
        assert.ok(stepHtml.includes(`href="${zones[zone].path}?quest=${step.id}"`), `${edition.id} quest ${step.id} in ${zone}`);
      }
    }
    assert.match(html, /A Mysterious Message from Defias Messenger/);
    assert.match(html, /Head of VanCleef from Edwin VanCleef/);
  }
});

test('legacy quest-chain URLs lead to the unified hub and the same edition detail', () => {
  for (const suffix of ['', '/']) {
    assert.equal(questChainRedirects.get(`/quest-chains${suffix}`), '/quests/');
    for (const edition of editions) {
      assert.equal(
        questChainRedirects.get(`/quest-chains/defias-brotherhood/${edition.id}${suffix}`),
        `/quests/chains/defias-brotherhood/${edition.id}/`,
      );
    }
  }
  assert.ok(questChainPaths.every(path => !questChainRedirects.has(path)));
});
