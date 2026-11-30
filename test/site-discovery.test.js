import assert from 'node:assert/strict';
import test from 'node:test';
import { libraryPaths } from '../scripts/library-catalog.js';
import { renderPolicyPage } from '../scripts/policy-pages.js';
import { siteDiscovery } from '../scripts/site-discovery.js';
import { productionOrigin } from '../scripts/social-pages.js';
import { merchandisePath, videosPath } from '../src/library-paths.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';

test('the sitemap lists every canonical atlas page without browser routing fragments', () => {
  const sitemap = siteDiscovery.get('/sitemap.xml').render(productionOrigin);
  assert.match(sitemap, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  const expected = [...canonicalSocialEntries().map(socialPath), ...libraryPaths, videosPath, merchandisePath, '/terms/', '/privacy/'].map(path => new URL(path, productionOrigin).href);
  assert.deepEqual(urls, expected);
  assert.equal(new Set(urls).size, urls.length);
  assert.ok(urls.includes('https://wowcosmos.com/classic/kalimdor/'));
  assert.ok(urls.includes('https://wowcosmos.com/forever/kalimdor/'));
  assert.ok(urls.every(url => !new URL(url).hash));
});

test('the two policy pages link back to the atlas and expose analytics controls on Privacy', () => {
  const terms = renderPolicyPage('/terms/', productionOrigin);
  const privacy = renderPolicyPage('/privacy/', productionOrigin);
  assert.match(terms, /<h1>Terms and Conditions<\/h1>/);
  assert.match(privacy, /<h1>Privacy Policy<\/h1>/);
  assert.match(privacy, /rel="canonical" href="https:\/\/wowcosmos\.com\/privacy\/"/);
  assert.match(privacy, /id="analytics-opt-out"/);
  assert.match(terms, /href="\/">Back to the atlas/);
  assert.doesNotMatch(terms, /src="\/src\/analytics\.js"/);
});

test('robots.txt and the atlas guide link to the sitemap and pages on the configured origin', () => {
  const origin = 'https://atlas.example';
  const robots = siteDiscovery.get('/robots.txt').render(origin);
  const sitemap = siteDiscovery.get('/sitemap.xml').render(origin);
  const guide = siteDiscovery.get('/llms.txt').render(origin);
  assert.ok(robots.includes('Sitemap: https://atlas.example/sitemap.xml'));
  assert.match(guide, /^# WoWCosmos\n\n> /);
  assert.ok(guide.includes('[WoWCosmos atlas](https://atlas.example/)'));
  assert.ok(guide.includes('[Sitemap](https://atlas.example/sitemap.xml)'));

  const destinations = [...guide.matchAll(/\]\((https:\/\/atlas\.example\/[^)]*)\)/g)]
    .map(([, url]) => url)
    .filter(url => url !== `${origin}/sitemap.xml`);
  assert.equal(new Set(destinations).size, destinations.length);
  assert.ok(destinations.every(url => sitemap.includes(`<loc>${url}</loc>`)));
});
