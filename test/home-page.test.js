import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import sharp from 'sharp';
import { homeSocialImagePath, renderHomePage } from '../scripts/home-page.js';
import { renderArchiveRoute } from '../scripts/archive-routes.js';
import { renderFaqPage } from '../scripts/faq-page.js';
import { renderDataAtlasPage } from '../scripts/data-atlas-page.js';
import { buildDataAtlasReports } from '../scripts/data-atlas-reports.js';
import { renderTalentPage } from '../scripts/talent-pages.js';
import { renderGuidesPage } from '../scripts/guides-page.js';
import { renderClassesPage } from '../scripts/classes-page.js';
import { renderWowAchievementsPage } from '../scripts/wow-achievements-page.js';
import { renderQuestHelpPage } from '../scripts/quest-help-page.js';
import { renderTriviaPage } from '../scripts/trivia-page.js';
import { renderBossQuizPage } from '../scripts/boss-quiz-page.js';
import { renderPlayPage } from '../scripts/play-page.js';
import { renderToursPage } from '../scripts/tours-page.js';
import { renderLibraryPage } from '../scripts/library-pages.js';
import { booksById } from '../scripts/library-catalog.js';
import { renderVideosPage } from '../scripts/videos-page.js';
import { renderAddonPage } from '../scripts/addon-page.js';
import { renderCommunityPage } from '../scripts/community-page.js';
import { renderGalleryPage } from '../scripts/gallery-page.js';
import { renderDigitalStorePage, renderStoreHubPage } from '../scripts/digital-store-page.js';
import { renderMerchandisePage } from '../scripts/merchandise-page.js';
import { renderModelsPage } from '../scripts/models-page.js';
import { renderPolicyPage } from '../scripts/policy-pages.js';
import { renderNotFoundPage } from '../scripts/not-found-page.js';
import { audioTours } from '../src/audio-tours-data.js';
import { achievements, totalAchievementPoints } from '../src/achievements-data.js';
import { sightings } from '../src/celestial-sightings-data.js';
import { editions } from '../src/editions.js';
import { instanceCatalog } from '../src/instances-data.js';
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
  assert.match(html, /<form class="home-search" action="\/search\/" method="get"/);
  assert.match(html, /<input name="q" type="search"/);
  assert.ok(html.indexOf('id="home-continuity-bar"') < html.indexOf('class="world-triptych"'));
  const french = renderHomePage(productionOrigin, 'fr');
  assert.match(french, /<form class="home-search" action="\/fr\/search\/"/);
  assert.match(french, /class="home-player-tools"[^]*href="\/fr\/quests\/"/);
  assert.match(html, /class="home-addon-link"><a href="\/addon\/">Get the WoW Addon/);
  assert.match(html, /href="\/library\/"/);
  assert.match(html, /href="\/tours\/"/);
  assert.match(html, /href="\/models\/"/);
  assert.match(html, /href="\/tours\/expansion-classic\/"/);
  assert.match(html, /href="\/tours\/expansion-midnight\/"/);
  assert.match(html, /href="\/videos\/"/);
  assert.match(html, /href="\/community\/"/);
  assert.match(html, /href="\/store\/"/);
  assert.match(html, /href="\/merchandise\/"/);
  assert.match(html, /<a[^>]+href="\/trivia\/" hreflang="en">Play trivia/);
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
  assert.ok(
    html.includes(`Hunt ${sightings.length} Celestial Sightings &amp; Earn ${achievements.length} Achievements`),
    'renders dynamic sighting and achievement counts in heading',
  );
  assert.ok(
    html.includes(`<div class="achievement-shield" aria-hidden="true">${totalAchievementPoints}</div>`),
    'renders dynamic total achievement points in shield',
  );
  assert.ok(
    html.includes(`${editions.retail.zones.length} Zones · ${instanceCatalog.length} Raids &amp; Dungeons`),
    'renders dynamic Retail Midnight zone and instance counts',
  );
  assert.match(html, /\?category=raid-chronicle/);
  assert.ok(
    (html.match(/<span class="ship-pip-dots" aria-hidden="true">[\s\S]*?<\/span>/)?.[0].match(/<i\b/g) || []).length === sightings.length,
    'renders one ship pip dot per celestial sighting',
  );
  assert.doesNotMatch(html, /Hunt 8 Hidden Starships|Earn 57 Achievements|800 Achievement Points|174 Zones/);
  assert.match(html, /fetchpriority="high"/);
  const footer = html.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)?.[0];
  assert.ok(footer);
  assert.match(footer, /data-motion-toggle/);
  assert.match(footer, /aria-label="YouTube"/);
  assert.match(footer, /aria-label="Adam Sturrock on LinkedIn"/);
  assert.match(footer, /aria-label="GitHub"/);
  assert.match(html, /data-lang-switcher/);
  assert.match(html, /popovertarget="site-nav-menu"/);
  assert.match(html, /id="site-nav-menu"/);
  const navBlock = html.match(/<ul id="site-nav-menu"[\s\S]*?<\/ul>/)?.[0] || '';
  assert.ok(navBlock.length > 0);
  assert.doesNotMatch(navBlock, /\/store\/digital\//);
  assert.doesNotMatch(navBlock, /\/merchandise\//);
  assert.match(html, /spotlight-row--reverse/);
  assert.doesNotMatch(html, /—/);
});

test('shared site nav CSS styles the language switcher and responsive mobile popover nav', async () => {
  const homeCss = await readFile(new URL('../src/home.css', import.meta.url), 'utf8');
  const navCss = await readFile(new URL('../src/site-nav.css', import.meta.url), 'utf8');
  assert.doesNotMatch(homeCss, /@import\s+url\(/);
  assert.match(homeCss, /font-size-adjust:\s*from-font;/);
  assert.match(navCss, /\.lang-switcher--catalogue\s+\.lang-switcher-toggle/);
  assert.match(navCss, /\.lang-switcher--catalogue\[open\]\s*>\s*\.lang-switcher-menu/);
  assert.match(navCss, /\.lang-flag\s*\{/);
  assert.match(navCss, /\.site-menu-toggle\s*\{/);
  assert.match(navCss, /\.site-nav-menu:is\(:popover-open,\s*\.\\:popover-open\)/);
  assert.match(homeCss, /\.home-expansion-logo\[data-expansion="the-war-within"\]/);
  assert.match(homeCss, /\.home-expansion-logo\[data-expansion="midnight"\]/);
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

test('every non-atlas website page shares the same site-masthead nav without Digital or Merchandise links', async () => {
  const pages = [
    ['home', renderHomePage(productionOrigin, 'en'), null],
    ['play', renderPlayPage(productionOrigin, 'en'), '/wowguesser/'],
    ['faq', renderFaqPage(productionOrigin), '/faq/'],
    ['data atlas', renderDataAtlasPage(productionOrigin, await buildDataAtlasReports()), '/data/'],
    ['quests', renderQuestHelpPage('/quests/', productionOrigin), '/quests/'],
    ['guides', renderGuidesPage('/guides/', productionOrigin), '/guides/'],
    ['talents', renderTalentPage('/talents/', productionOrigin), '/talents/'],
    ['classes', renderClassesPage('/classes/', productionOrigin), '/classes/'],
    ['class detail', renderClassesPage('/classes/paladin/', productionOrigin), '/classes/'],
    ['WoW achievements', renderWowAchievementsPage('/wow-achievements/', productionOrigin), '/wow-achievements/'],
    ['trivia', renderTriviaPage(productionOrigin), '/trivia/'],
    ['boss quiz', renderBossQuizPage(productionOrigin, 'en'), '/boss-quiz/'],
    ['archives', renderArchiveRoute('/archives/', productionOrigin, 'en'), '/archives/'],
    ['tours index', renderToursPage(productionOrigin, undefined, 'en'), '/tours/'],
    ['tour detail', renderToursPage(productionOrigin, audioTours[0], 'en'), '/tours/'],
    ['addon', renderAddonPage(productionOrigin, 'en'), '/addon/'],
    ['gallery', renderGalleryPage(productionOrigin, 'en'), '/gallery/'],
    ['models', renderModelsPage(productionOrigin, 'en'), '/models/'],
    ['library index', renderLibraryPage(productionOrigin, undefined, undefined, 'en'), '/library/'],
    ['book detail', renderLibraryPage(productionOrigin, booksById.get('illidan'), undefined, 'en'), null],
    ['videos', renderVideosPage(productionOrigin, 'en'), '/videos/'],
    ['store', renderStoreHubPage(productionOrigin, 'en'), '/store/'],
    ['digital store', renderDigitalStorePage(productionOrigin, 'en'), null],
    ['merchandise', renderMerchandisePage(productionOrigin, 'en'), null],
    ['community', renderCommunityPage(productionOrigin, 'en'), '/community/'],
    ['terms', renderPolicyPage('/terms/', productionOrigin, 'en'), null],
    ['privacy', renderPolicyPage('/privacy/', productionOrigin, 'en'), null],
    ['404', renderNotFoundPage(productionOrigin, 'en'), null],
  ];

  for (const [label, html, activeHref] of pages) {
    assert.match(html, /<link rel="stylesheet" href="\/src\/site-nav\.css">/, `${label} loads site-nav.css`);
    assert.match(html, /<script type="module" src="\/src\/site-nav\.js"><\/script>/, `${label} loads site-nav.js`);
    assert.match(html, /<header class="site-masthead">/, `${label} renders shared site-masthead`);
    assert.match(html, /popovertarget="site-nav-menu"/, `${label} includes mobile popover toggle`);
    assert.match(html, /popovertarget="site-lore-menu"/, `${label} includes Lore dropdown trigger`);
    assert.match(html, /popovertarget="site-games-menu"/, `${label} includes Games dropdown trigger`);
    assert.match(html, /popovertarget="site-tools-menu"/, `${label} includes Tools dropdown trigger`);
    assert.doesNotMatch(html, /class="library-masthead"/, `${label} omits legacy library-masthead`);
    assert.doesNotMatch(html, /class="policy-header"/, `${label} omits legacy policy-header`);
    assert.doesNotMatch(html, /class="store-nav-menu"/, `${label} omits legacy store dropdown`);
    assert.doesNotMatch(html, /class="store-subnav"/, `${label} omits legacy store subnav`);

    const navSection = html.match(/<nav class="site-nav"[\s\S]*?<\/nav>/)?.[0] || '';
    const navMenu = navSection.match(/<ul id="site-nav-menu"[\s\S]*<\/ul>/)?.[0] || '';
    const hrefs = [...navMenu.matchAll(/href="([^"]+)"/g)].map(([, href]) => href);
    assert.deepEqual(
      hrefs,
      ['/atlas/', '/guides/', '/classes/', '/news/', '/tours/', '/archives/', '/library/', '/videos/', '/gallery/', '/trivia/', '/atlas/?hunt=1#retail/worlds', '/wowguesser/', '/boss-quiz/', '/space/', '/models/', '/models/embed-docs/', '/talents/', '/items/', '/quests/', '/wow-achievements/', '/addon/', '/faq/', '/data/', '/community/', '/store/'],
      `${label} nav links match exactly and omit Digital & Merchandise`,
    );
    if (activeHref) {
      assert.match(navMenu, new RegExp(`href="${activeHref.replaceAll('/', '\\/')}"[^>]* aria-current="page"`), `${label} marks active page`);
    }
  }
});
