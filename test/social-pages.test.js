import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { atlasRoute, atlasUrl } from '../src/atlas-url.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import { locationLore } from '../src/location-lore.js';
import { legacyAtlasPaths, renderSocialPage, socialCardForPath, socialImagePath, socialPageForPath } from '../scripts/social-pages.js';
import worker from '../server/worker.js';

const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('the atlas root page includes a crawlable card, canonical URL and app icons', () => {
  const page = renderSocialPage(template);
  assert.match(page, /<meta property="og:url" content="https:\/\/wowcosmos.com\/atlas\/">/);
  assert.match(page, /<meta property="og:image" content="https:\/\/wowcosmos.com\/social\/atlas\.png">/);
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

test('each canonical destination ships with substantive lore and sources in its initial HTML', () => {
  for (const entry of canonicalSocialEntries().filter(entry => entry.placeId)) {
    const path = socialPath(entry);
    const lore = locationLore(entry);
    assert.ok(lore.lead || lore.history, path);
    assert.ok(lore.sections?.length, path);
    assert.ok(lore.references.length, path);
    assert.ok(lore.related.every(related => socialPageForPath(socialPath(related))), path);
    const page = renderSocialPage(template, entry);
    assert.match(page, /<dialog id="location-lore" data-route="#[^"]+"[^>]*>/, path);
    assert.match(page, /<article class="location-lore-article">\s*<(?:p|section)[ >]/, path);
  }
  const page = renderSocialPage(template, socialPageForPath('/classic/eastern-kingdoms/elwynn-forest/'));
  assert.match(page, /<title>Elwynn Forest · Classic Map &amp; Lore · WoWCosmos<\/title>/);
  assert.match(page, /<a href="\/classic\/eastern-kingdoms\/">Eastern Kingdoms<\/a>/);
  assert.match(page, /<section class="lore-dossier-section"><h3>Origins &amp; History<\/h3>/);

  const nathreza = socialPageForPath('/midnight/worlds/nathreza/');
  assert.ok(nathreza);
  assert.ok(socialCardForPath(socialImagePath(nathreza)));
  const nathrezaPage = renderSocialPage(template, nathreza);
  assert.match(nathrezaPage, /<title>Nathreza · Midnight Map &amp; Lore · WoWCosmos<\/title>/);
  assert.match(nathrezaPage, /Illidan shattered the dreadlords/);
  assert.match(nathrezaPage, /The atlas depicts a surviving fragment\./);
});

test('the Worker permanently redirects legacy share URLs and preserves query strings', async () => {
  const assets = {
    fetch(request) {
      return new URL(request.url).pathname === '/atlas-redirects.json'
        ? Response.json(legacyAtlasPaths)
        : new Response(null, { status: 404 });
    },
  };
  const response = await worker.fetch(new Request('https://wowcosmos.com/share/classic--kalimdor?ref=old'), { ASSETS: assets });
  assert.equal(response.status, 301);
  assert.equal(response.headers.get('Location'), '/classic/kalimdor/?ref=old');
  const home = await worker.fetch(new Request('https://wowcosmos.com/share/retail--worlds/'), { ASSETS: assets });
  assert.equal(home.headers.get('Location'), '/atlas/');
  const unknown = await worker.fetch(new Request('https://wowcosmos.com/share/no-such-zone/'), { ASSETS: assets });
  assert.equal(unknown.status, 404);
});
