import assert from 'node:assert/strict';
import test from 'node:test';
import { instanceDirectoryPath, renderInstanceDirectoryPage } from '../scripts/instance-directory-page.js';
import { instanceAliasFor } from '../src/instances.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import { readFileSync } from 'node:fs';
import { renderSocialPage, socialPageForPath } from '../scripts/social-pages.js';

test('instance directory server-renders canonical root maps, edition filters and grounded resources', () => {
  const origin = 'https://preview.example';
  const page = renderInstanceDirectoryPage(origin);
  const count = canonicalSocialEntries().filter(entry => entry.instanceId && !instanceAliasFor(entry.placeId)).length;
  const cards = [...page.matchAll(/<li class="instance-directory-card"[^>]*>[\s\S]*?<\/li>/g)].map(match => match[0]);
  const featured = cards.find(card => card.includes('href="/atlas/retail/black-temple/"'));
  const legacy = cards.find(card => card.includes('href="/atlas/retail/deadmines/"'));
  const modern = cards.find(card => card.includes('href="/atlas/retail/deadmines-dungeon/"'));
  assert.equal(instanceDirectoryPath, '/guides/instances/');
  assert.equal(cards.length, count);
  assert.ok(cards.every(card => /<a href="\/atlas\/retail\/[^"#?]+\/" data-instance-name>/.test(card)));
  assert.match(featured, /data-kind="raid" data-era="burning-crusade"/);
  assert.match(legacy, /data-kind="dungeon" data-era="classic".*?[\s\S]*?1 floor map/);
  assert.doesNotMatch(legacy, /Retail journal entries/);
  assert.match(modern, /2 floor maps · Retail journal entries/);
  assert.match(page, /<select name="era"[^>]*>\s*<option value="">All expansions/);
  assert.match(page, /href="\/guides\/tbc-classic\/karazhan\/">/);
  assert.match(page, /rel="canonical" href="https:\/\/preview\.example\/guides\/instances\/"/);

  const graph = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const list = graph.find(node => node['@type'] === 'CollectionPage').mainEntity;
  const canonicalPaths = new Set(canonicalSocialEntries().map(socialPath));
  assert.equal(list.numberOfItems, cards.length);
  assert.equal(new Set(list.itemListElement.map(item => item.url)).size, count);
  assert.ok(list.itemListElement.every(item => canonicalPaths.has(new URL(item.url).pathname)));
});

test('Black Temple links the entrance chart to an exact sewer encounter', () => {
  const template = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const page = renderSocialPage(template, socialPageForPath('/atlas/retail/black-temple/'));
  const route = page.match(/<section id="instance-route-start"[^>]*>([\s\S]*?)<\/section>/)[1];
  assert.match(route, /href="\/burning-crusade\/outland\/shadowmoon-valley\/"/);
  assert.match(route, /breach in the southern wall/);
  assert.match(route, /href="\/atlas\/retail\/black-temple\/\?boss=1582" data-instance-floor-link="1" data-instance-boss-link="1582"/);
  const another = renderSocialPage(template, socialPageForPath('/atlas/retail/molten-core/'));
  assert.doesNotMatch(another, /id="instance-route-start"/);
});
