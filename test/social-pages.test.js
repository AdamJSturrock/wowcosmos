import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { atlasRoute, atlasUrl } from '../src/atlas-url.js';
import { socialPath } from '../src/social-catalog.js';
import { renderSocialPage, socialCardForPath, socialImagePath, socialPageForPath } from '../scripts/social-pages.js';

const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('the home page includes a crawlable card, canonical URL and app icons', () => {
  const page = renderSocialPage(template);
  assert.match(page, /<meta property="og:url" content="https:\/\/wowcosmos.com\/">/);
  assert.match(page, /<meta property="og:image" content="https:\/\/wowcosmos.com\/social\/.+\.png">/);
  assert.match(page, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(page, /href="\/brand\/site\.webmanifest"/);
  assert.equal((page.match(/name="description"/g) || []).length, 1);
  assert.doesNotMatch(page, /name="atlas-route"/);
});

test('a classic region opens the correct map and serves an absolute social image', () => {
  const path = '/classic/kalimdor/';
  const entry = socialPageForPath(path);
  assert.equal(entry.hash, '#classic/kalimdor');
  assert.equal(socialPageForPath(path.slice(0, -1)), entry);
  assert.equal(atlasUrl(entry.hash, '?ref=share'), `${socialPath(entry)}?ref=share`);
  assert.ok(socialCardForPath(socialImagePath(entry)));
  const page = renderSocialPage(template, entry, 'https://preview.example');
  assert.match(page, /<base href="\/"/);
  assert.match(page, /<meta name="atlas-route" content="#classic\/kalimdor">/);
  assert.match(page, /<meta property="og:title" content="Kalimdor · Classic · WoWCosmos">/);
  assert.match(page, /<meta property="og:url" content="https:\/\/preview.example\/classic\/kalimdor\/">/);
  assert.match(page, /<meta property="og:image" content="https:\/\/preview.example\/social\/.+\.png">/);
  assert.match(page, /<h1 id="map-title">Kalimdor<\/h1>/);
  assert.equal(socialPageForPath('/share/unknown/'), undefined);
  assert.equal(socialCardForPath('/social/unknown.png'), undefined);
});

test('clean paths resolve direct entries while history retains the browsing era', () => {
  const clean = '/burning-crusade/outland/blades-edge-mountains/';
  const release = '#retail/era/burning-crusade/outland/blades-edge-mountains';
  const remembered = '#retail/era/wrath/outland/blades-edge-mountains';
  assert.equal(atlasRoute(clean, '', null), release);
  assert.equal(atlasRoute(clean, '', remembered), remembered);
  assert.equal(atlasRoute(clean, '', '#classic/kalimdor'), release);
  assert.equal(atlasUrl(remembered), clean);
});
