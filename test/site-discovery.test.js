import assert from 'node:assert/strict';
import test from 'node:test';
import { libraryPaths } from '../scripts/library-catalog.js';
import { renderPolicyPage } from '../scripts/policy-pages.js';
import { siteDiscovery } from '../scripts/site-discovery.js';
import { productionOrigin } from '../scripts/social-pages.js';
import { tourPaths } from '../scripts/tours-page.js';
import { LOCALES, localizePath } from '../src/i18n.js';
import { communityPath, merchandisePath, storeDigitalPath, storePath, videosPath } from '../src/library-paths.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';

test('the sitemap index references every per-language sitemap with all canonical pages and hreflang alternates', () => {
  const index = siteDiscovery.get('/sitemap.xml').render(productionOrigin);
  assert.match(index, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<sitemapindex xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const sitemapLocs = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  assert.deepEqual(
    sitemapLocs,
    LOCALES.map(locale => new URL(`/sitemap-${locale}.xml`, productionOrigin).href),
  );

  const basePaths = ['/', ...canonicalSocialEntries().map(socialPath), ...tourPaths, ...libraryPaths, videosPath, merchandisePath, storePath, storeDigitalPath, communityPath, '/terms/', '/privacy/'];
  for (const locale of LOCALES) {
    const sitemap = siteDiscovery.get(`/sitemap-${locale}.xml`).render(productionOrigin);
    assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9" xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml">/);
    const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
    const expected = basePaths.map(path => new URL(localizePath(path, locale), productionOrigin).href);
    assert.deepEqual(urls, expected);
    assert.equal(new Set(urls).size, urls.length);
    assert.ok(urls.every(url => !new URL(url).hash));
    assert.ok(sitemap.includes('hreflang="x-default"'));
    for (const alt of LOCALES) {
      assert.ok(sitemap.includes(`hreflang="${alt}"`));
    }
  }

  const enSitemap = siteDiscovery.get('/sitemap-en.xml').render(productionOrigin);
  assert.ok(enSitemap.includes('<loc>https://wowcosmos.com/classic/kalimdor/</loc>'));
  assert.ok(enSitemap.includes('<loc>https://wowcosmos.com/forever/kalimdor/</loc>'));
});

test('the two policy pages link back to the atlas and expose analytics controls on Privacy', () => {
  const terms = renderPolicyPage('/terms/', productionOrigin);
  const privacy = renderPolicyPage('/privacy/', productionOrigin);
  assert.match(terms, /<h1>Terms and Conditions<\/h1>/);
  assert.match(privacy, /<h1>Privacy Policy<\/h1>/);
  assert.match(privacy, /rel="canonical" href="https:\/\/wowcosmos\.com\/privacy\/"/);
  assert.match(privacy, /id="analytics-opt-out"/);
  assert.match(terms, /href="\/atlas\/">Back to the atlas/);
  assert.doesNotMatch(terms, /src="\/src\/analytics\.js"/);
});

test('robots.txt and the atlas guide link to the sitemap and pages on the configured origin', () => {
  const origin = 'https://atlas.example';
  const robots = siteDiscovery.get('/robots.txt').render(origin);
  const enSitemap = siteDiscovery.get('/sitemap-en.xml').render(origin);
  const guide = siteDiscovery.get('/llms.txt').render(origin);
  assert.ok(robots.includes('Sitemap: https://atlas.example/sitemap.xml'));
  assert.match(guide, /^# WoWCosmos\n\n> /);
  assert.ok(guide.includes('[WoWCosmos home](https://atlas.example/)'));
  assert.ok(guide.includes('[WoWCosmos atlas](https://atlas.example/atlas/)'));
  assert.ok(guide.includes('[Sitemap](https://atlas.example/sitemap.xml)'));

  const allLocaleSitemaps = LOCALES.map(locale => siteDiscovery.get(`/sitemap-${locale}.xml`).render(origin)).join('\n');
  const destinations = [...guide.matchAll(/\]\((https:\/\/atlas\.example\/[^)]*)\)/g)]
    .map(([, url]) => url)
    .filter(url => url !== `${origin}/sitemap.xml`);
  assert.equal(new Set(destinations).size, destinations.length);
  assert.ok(destinations.every(url => enSitemap.includes(`<loc>${url}</loc>`) || allLocaleSitemaps.includes(`<loc>${url}</loc>`)));
});
