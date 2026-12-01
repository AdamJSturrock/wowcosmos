import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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
  assert.match(html, /href="\/tours\/"/);
  assert.match(html, /href="\/tours\/expansion-classic\/"/);
  assert.match(html, /href="\/tours\/expansion-midnight\/"/);
  assert.match(html, /href="\/videos\/"/);
  assert.match(html, /href="\/community\/"/);
  assert.match(html, /href="\/store\/"/);
  assert.match(html, /href="\/store\/digital\/"/);
  assert.match(html, /href="\/merchandise\/"/);
  assert.match(html, /<meta name="keywords" content="/);
  assert.match(html, /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">/);
  assert.match(html, /"@type":"Organization"/);
  assert.match(html, /"@type":"SearchAction"/);
  assert.match(html, /"@type":"WebPage"/);
  assert.match(html, /data-card-video data-autoplay="true" loop muted playsinline preload="none"/);
  assert.doesNotMatch(html, /data-card-video autoplay/);
  assert.match(html, /Cinematic Mode &amp; Audio Tours/);
  assert.ok(html.indexOf('home-section--audio-showcase') > html.indexOf('world-triptych'));
  assert.ok(html.indexOf('home-section--audio-showcase') < html.indexOf('experiences-heading'));
  assert.match(html, /Hunt 8 Hidden Starships &amp; Earn 57 Achievements/);
  assert.match(html, /fetchpriority="high"/);
  assert.match(html, /data-motion-toggle/);
  assert.match(html, /data-lang-switcher/);
  assert.match(html, /popovertarget="home-nav-menu"/);
  assert.match(html, /id="home-nav-menu"/);
  assert.match(html, /spotlight-row--reverse/);
  assert.doesNotMatch(html, /—/);
});

test('homepage CSS styles the language switcher and responsive mobile popover nav', async () => {
  const css = await readFile(new URL('../src/home.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /@import\s+url\(/);
  assert.match(css, /font-size-adjust:\s*from-font;/);
  assert.match(css, /\.lang-switcher--catalogue\s+\.lang-switcher-toggle/);
  assert.match(css, /\.lang-switcher--catalogue\[open\]\s*>\s*\.lang-switcher-menu/);
  assert.match(css, /\.lang-flag\s*\{/);
  assert.match(css, /\.home-menu-toggle\s*\{/);
  assert.match(css, /\.home-nav-menu:is\(:popover-open,\s*\.\\:popover-open\)/);
  assert.match(css, /\.home-expansion-logo\[data-expansion="the-war-within"\]/);
  assert.match(css, /\.home-expansion-logo\[data-expansion="midnight"\]/);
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
