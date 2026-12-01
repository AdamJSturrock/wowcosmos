import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { homeSocialImagePath, renderHomePage } from '../scripts/home-page.js';
import { renderLandingCard, SOCIAL_CARD_HEIGHT, SOCIAL_CARD_WIDTH } from '../scripts/render-social-card.js';
import { siteDiscovery } from '../scripts/site-discovery.js';

const productionOrigin = 'https://wowcosmos.com';

const root = new URL('../', import.meta.url);

test('the homepage lander links to Forever, Retail Midnight (/atlas/), Classic, and all hub sections', () => {
  const html = renderHomePage(productionOrigin, 'en');
  assert.match(html, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/wowcosmos\.com\/social\/home\.png">/);
  assert.match(html, /href="\/forever\/"/);
  assert.match(html, /href="\/atlas\/"/);
  assert.match(html, /href="\/classic\/"/);
  assert.match(html, /href="\/library\/"/);
  assert.match(html, /href="\/videos\/"/);
  assert.match(html, /href="\/community\/"/);
  assert.match(html, /href="\/merchandise\/"/);
  assert.match(html, /Cinematic Mode &amp; Audio Tours/);
  assert.match(html, /Hunt 8 Hidden Starships &amp; Earn 57 Achievements/);
  assert.match(html, /fetchpriority="high"/);
  assert.match(html, /data-motion-toggle/);
  assert.match(html, /spotlight-row--reverse/);
  assert.doesNotMatch(html, /—/);
});

test('the homepage OG card renders a 1200x630 PNG distinct from /social/atlas.png', async () => {
  assert.equal(homeSocialImagePath, '/social/home.png');
  const png = await renderLandingCard(root);
  const meta = await sharp(png).metadata();
  assert.equal(meta.format, 'png');
  assert.equal(meta.width, SOCIAL_CARD_WIDTH);
  assert.equal(meta.height, SOCIAL_CARD_HEIGHT);
});

test('sitemaps include both the homepage (/) and interactive atlas (/atlas/)', () => {
  const enSitemap = siteDiscovery.get('/sitemap-en.xml').render(productionOrigin);
  assert.ok(enSitemap.includes('<loc>https://wowcosmos.com/</loc>'));
  assert.ok(enSitemap.includes('<loc>https://wowcosmos.com/atlas/</loc>'));
});
