import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { dataAtlasReportPaths } from '../scripts/data-atlas-page.js';
import { galleryPagePaths, galleryPageSize } from '../scripts/gallery-page.js';
import { instanceDirectoryPath } from '../scripts/instance-directory-page.js';
import { getArtworkGalleryCatalog } from '../src/artwork-gallery-data.js';
import { libraryPaths } from '../scripts/library-catalog.js';
import { expansionReleasePaths } from '../scripts/expansion-pages.js';
import { talentRoutes } from '../scripts/talent-catalogue.js';
import { guideRoutes } from '../scripts/guide-catalogue.js';
import { classPaths } from '../scripts/class-catalogue.js';
import { questChainPaths } from '../scripts/quest-chains.js';
import { bossQuizSocialImagePath, renderBossQuizPage } from '../scripts/boss-quiz-page.js';
import { pageSocialCard } from '../scripts/page-social-cards.js';
import { playSocialImagePath, renderPlayPage } from '../scripts/play-page.js';
import { renderPolicyPage } from '../scripts/policy-pages.js';
import { renderSectionCard, sectionSocialCards, SOCIAL_CARD_HEIGHT, SOCIAL_CARD_WIDTH } from '../scripts/render-social-card.js';
import { siteDiscovery, modelDetailPaths } from '../scripts/site-discovery.js';
import { itemPaths } from '../scripts/items-page.js';
import { wowAchievementPaths } from '../scripts/wow-achievements-page.js';
import { newsPaths } from '../scripts/atlas-news-page.js';
import { renderSpacePage, spaceSocialImagePath } from '../scripts/space-page.js';
import { productionOrigin } from '../scripts/social-pages.js';
import { tourPaths } from '../scripts/tours-page.js';
import worker from '../server/worker.js';
import { archiveAliases } from '../src/archives-aliases.js';
import { archiveDestinationPath, archiveWorkById, archivePaths, archiveWorkPath, archiveWorks } from '../src/archives-catalog.js';
import { loadAllLocales, LOCALES, localizePath } from '../src/i18n.js';
import { questHelpPaths } from '../src/quest-help-links.js';
import {
  addonPath, bossQuizPath, bossQuizPartyPath, communityPath, dataAtlasPath, faqPath, galleryPath,
  itemBrowsePath, itemLootPath, itemsPath, merchandisePath, modelsEmbedDocsPath, modelsPath,
  playPath, spacePath, storeDigitalPath, storePath, triviaPath, videosPath, videoWatchPath,
} from '../src/library-paths.js';
import { loreVideos } from '../src/lore-videos.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';

const projectRoot = new URL('../', import.meta.url);

test('the sitemap index references every per-language sitemap with all canonical pages and hreflang alternates', () => {
  const index = siteDiscovery.get('/sitemap.xml').render(productionOrigin);
  assert.match(index, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<sitemapindex xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const sitemapLocs = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  assert.deepEqual(
    sitemapLocs,
    [
      ...LOCALES.map(locale => new URL(`/sitemap-${locale}.xml`, productionOrigin).href),
      ...LOCALES.map(locale => new URL(`/sitemap-models-${locale}.xml`, productionOrigin).href),
      `${productionOrigin}/sitemap-videos.xml`,
      `${productionOrigin}/sitemap-gallery.xml`,
      `${productionOrigin}/sitemap-items.xml`,
      `${productionOrigin}/sitemap-quests.xml`,
    ],
  );
  assert.doesNotMatch(index, /<lastmod\b/);

  const basePaths = [
    '/', ...canonicalSocialEntries().map(socialPath), playPath, bossQuizPath, bossQuizPartyPath, spacePath, addonPath,
    ...tourPaths, ...galleryPagePaths(), modelsPath, modelsEmbedDocsPath, ...libraryPaths, videosPath,
    ...loreVideos.map(video => videoWatchPath(video.id)), merchandisePath, storePath, storeDigitalPath,
    communityPath, ...archivePaths, ...questHelpPaths, '/terms/', '/privacy/',
  ];
  for (const locale of LOCALES) {
    const sitemap = siteDiscovery.get(`/sitemap-${locale}.xml`).render(productionOrigin);
    assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9" xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml">/);
    const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
    const expected = basePaths.map(path => new URL(localizePath(path, locale), productionOrigin).href);
    if (locale === 'en') {
      expected.push(...[dataAtlasPath, ...dataAtlasReportPaths, faqPath, triviaPath, instanceDirectoryPath, ...questChainPaths, ...itemPaths, itemBrowsePath, ...wowAchievementPaths, ...newsPaths, ...expansionReleasePaths, ...guideRoutes.keys(), ...talentRoutes.keys(), ...classPaths].map(path => new URL(path, productionOrigin).href));
    }
    assert.deepEqual(urls, expected);
    assert.equal(new Set(urls).size, urls.length);
    assert.ok(urls.every(url => !new URL(url).hash));
    assert.doesNotMatch(sitemap, /<lastmod\b/);
    assert.ok(sitemap.includes('hreflang="x-default"'));
    for (const alt of LOCALES) {
      assert.ok(sitemap.includes(`hreflang="${alt}"`));
    }

    const modelsSitemap = siteDiscovery.get(`/sitemap-models-${locale}.xml`).render(productionOrigin);
    const modelUrls = [...modelsSitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
    assert.equal(modelUrls.length, modelDetailPaths.length);
    assert.ok(modelUrls.length > 1200, 'model sitemap contains 1,200+ canonical model pages');
    assert.equal(new Set(modelUrls).size, modelUrls.length, 'model sitemap URLs are unique');
    assert.doesNotMatch(modelsSitemap, /<lastmod\b/);
    assert.ok(modelsSitemap.includes(`<loc>${new URL(localizePath('/models/frostmourne/', locale), productionOrigin).href}</loc>`));
    assert.ok(modelsSitemap.includes(`<loc>${new URL(localizePath('/models/the-lich-king/', locale), productionOrigin).href}</loc>`));
    assert.ok(modelsSitemap.includes('hreflang="x-default"'));
  }

  const enSitemap = siteDiscovery.get('/sitemap-en.xml').render(productionOrigin);
  assert.ok(enSitemap.includes('<loc>https://wowcosmos.com/classic/kalimdor/</loc>'));
  assert.ok(enSitemap.includes('<loc>https://wowcosmos.com/forever/kalimdor/</loc>'));
  assert.ok(enSitemap.includes('<loc>https://wowcosmos.com/models/embed-docs/</loc>'));
  assert.match(enSitemap, /<url><loc>https:\/\/wowcosmos\.com\/faq\/<\/loc><\/url>/);
  assert.match(enSitemap, /<url><loc>https:\/\/wowcosmos\.com\/trivia\/<\/loc><\/url>/);
});

test('artwork sitemaps locate each work on the canonical page that renders it', () => {
  const xml = siteDiscovery.get('/sitemap-gallery.xml').render(productionOrigin);
  const pages = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, markup]) => markup);
  const paths = galleryPagePaths();
  const artwork = getArtworkGalleryCatalog();
  assert.equal(pages.length, paths.length);
  for (const [index, markup] of pages.entries()) {
    assert.ok(markup.includes(`<loc>${productionOrigin}${paths[index]}</loc>`));
    const images = [...markup.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(([, url]) => url);
    const visible = artwork.slice(index * galleryPageSize, (index + 1) * galleryPageSize);
    assert.deepEqual(images, visible.map(({ src }) => new URL(src, productionOrigin).href));
  }
});

test('quest sitemap publishes unique canonical quest IDs without edition queries', () => {
  const quests = siteDiscovery.get('/sitemap-quests.xml').render(productionOrigin);
  const urls = [...quests.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  assert.ok(urls.length > 25000);
  assert.equal(new Set(urls).size, urls.length);
  assert.ok(urls.includes(productionOrigin + '/quests/155/'));
  assert.ok(urls.every(url => !new URL(url).search));
});

test('video sitemap lists each watch page with a crawlable player and matching thumbnail', async () => {
  await loadAllLocales(['videos']);
  const { contentType, render } = siteDiscovery.get('/sitemap-videos.xml');
  const sitemap = render(productionOrigin);
  assert.equal(contentType, 'application/xml; charset=utf-8');
  assert.ok(sitemap.includes('xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"'));
  assert.ok(sitemap.includes('The History of Netherstorm &amp; Warcraft’s Deleted Zone'));

  const urls = [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<video:video>([\s\S]*?)<\/video:video>\s*<\/url>/g)];
  const eligibleArchives = archiveWorks.filter(work => work.published
    && work.destinations.some(destination => destination.type === 'watch' && destination.videoId));
  assert.ok(eligibleArchives.length > 0);
  assert.equal(urls.length, LOCALES.length * (loreVideos.length + eligibleArchives.length));
  const metadataByUrl = new Map(urls.map(([, url, metadata]) => [url, metadata]));
  assert.equal(metadataByUrl.size, urls.length);
  for (const locale of LOCALES) {
    for (const video of loreVideos) {
      const url = new URL(localizePath(videoWatchPath(video.id), locale), productionOrigin).href;
      const metadata = metadataByUrl.get(url);
      assert.ok(metadata, url);
      assert.ok(metadata.includes(`<video:player_loc>https://www.youtube-nocookie.com/embed/${video.id}</video:player_loc>`));
      assert.ok(metadata.includes(`<video:thumbnail_loc>https://i.ytimg.com/vi/${video.id}/hqdefault.jpg</video:thumbnail_loc>`));
      if (video.uploadDate) assert.ok(metadata.includes(`<video:publication_date>${video.uploadDate}</video:publication_date>`));
      assert.doesNotMatch(metadata, /<video:content_loc>/);
    }
    for (const work of archiveWorks) {
      const url = new URL(archiveWorkPath(work.id, locale), productionOrigin).href;
      const metadata = metadataByUrl.get(url);
      if (!eligibleArchives.includes(work)) {
        assert.equal(metadata, undefined, url);
        continue;
      }
      const { videoId } = work.destinations.find(destination => destination.type === 'watch' && destination.videoId);
      assert.ok(metadata, url);
      assert.ok(metadata.includes(`<video:player_loc>https://www.youtube-nocookie.com/embed/${videoId}</video:player_loc>`));
      assert.ok(metadata.includes(`<video:thumbnail_loc>https://i.ytimg.com/vi/${videoId}/hqdefault.jpg</video:thumbnail_loc>`));
      assert.ok(metadata.includes(`<video:publication_date>${work.published}</video:publication_date>`));
      if (work.durationSeconds) assert.ok(metadata.includes(`<video:duration>${work.durationSeconds}</video:duration>`));
      assert.doesNotMatch(metadata, /<video:content_loc>/);
    }
  }
});

test('the two policy pages link back to the atlas and expose analytics controls on Privacy', () => {
  const terms = renderPolicyPage('/terms/', productionOrigin);
  const privacy = renderPolicyPage('/privacy/', productionOrigin);
  assert.match(terms, /<h1>Terms and Conditions<\/h1>/);
  assert.match(privacy, /<h1>Privacy Policy<\/h1>/);
  assert.match(privacy, /rel="canonical" href="https:\/\/wowcosmos\.com\/privacy\/"/);
  assert.match(privacy, /id="analytics-opt-out"/);
  assert.match(terms, /class="site-masthead"/);
  assert.match(terms, /href="\/atlas\/">Interactive Atlas/);
  assert.doesNotMatch(terms, /src="\/src\/analytics\.js"/);
});

test('robots.txt and the atlas guide link to the sitemap and pages on the configured origin', () => {
  const origin = 'https://atlas.example';
  const robots = siteDiscovery.get('/robots.txt').render(origin);
  const enSitemap = siteDiscovery.get('/sitemap-en.xml').render(origin);
  const guide = siteDiscovery.get('/llms.txt').render(origin);
  assert.ok(robots.includes('User-agent: *'));
  assert.ok(robots.includes('Allow: /'));
  assert.ok(robots.includes('Disallow: /atlas-redirects.json'));
  assert.ok(robots.includes('Sitemap: https://atlas.example/sitemap.xml'));
  assert.match(guide, /^# WoWCosmos\n\n> /);
  assert.ok(guide.includes('[WoWCosmos home](https://atlas.example/)'));
  assert.ok(guide.includes('[WoWCosmos atlas](https://atlas.example/atlas/)'));
  assert.ok(guide.includes('[World of Warcraft FAQ](https://atlas.example/faq/)'));
  assert.ok(guide.includes('[WoWCosmos Trivia](https://atlas.example/trivia/)'));
  assert.ok(guide.includes('[Sitemap](https://atlas.example/sitemap.xml)'));
  assert.doesNotMatch(guide, /RESEARCH\.md/i);

  const allLocaleSitemaps = LOCALES.map(locale => siteDiscovery.get(`/sitemap-${locale}.xml`).render(origin)).join('\n');
  const destinations = [...guide.matchAll(/\]\((https:\/\/atlas\.example\/[^)]*)\)/g)]
    .map(([, url]) => url)
    .filter(url => url !== `${origin}/sitemap.xml`);
  assert.equal(new Set(destinations).size, destinations.length);
  assert.ok(destinations.every(url => enSitemap.includes(`<loc>${url}</loc>`) || allLocaleSitemaps.includes(`<loc>${url}</loc>`)));
});

test('archive companions resolve directly to localized canonical works', async () => {
  assert.equal(archiveAliases.size, 5);
  for (const locale of LOCALES) {
    for (const [id, canonical] of archiveAliases) {
      const legacy = archiveWorkPath(id, locale);
      const target = localizePath(canonical, locale);
      assert.equal(archiveDestinationPath(archiveWorkById.get(id), locale), target);
      assert.ok(!archivePaths.includes(archiveWorkPath(id)));
      for (const path of [legacy, legacy.slice(0, -1)]) {
        const response = await worker.fetch(new Request(productionOrigin + path + '?ref=atlas'), {});
        assert.equal(response.status, 301);
        assert.equal(response.headers.get('Location'), productionOrigin + target + '?ref=atlas');
      }
    }
  }
  assert.ok(archivePaths.includes('/archives/the-burdens-of-shaohao/'));
});

test('the Worker 301-redirects www, workers.dev, and duplicate store alias paths while preserving query strings', async () => {
  const assets = {
    fetch() {
      return new Response('ok', { status: 200 });
    },
  };

  const cases = [
    ['https://www.wowcosmos.com/library/', 'https://wowcosmos.com/library/'],
    ['https://www.wowcosmos.com/library/?q=arthas', 'https://wowcosmos.com/library/?q=arthas'],
    ['https://www.wowcosmos.com//outside.example/path?ref=old', 'https://wowcosmos.com//outside.example/path?ref=old'],
    ['https://wowcosmos.com/fr/cataclysm/molten-front/?ref=old', 'https://wowcosmos.com/fr/cataclysm/firelands/molten-front/?ref=old'],
    ['https://wowcosmos.example.workers.dev/atlas/?utm=1', 'https://wowcosmos.com/atlas/?utm=1'],
    ['https://wowcosmos.com/store/library/', 'https://wowcosmos.com/library/'],
    ['https://wowcosmos.com/store/library?sort=year', 'https://wowcosmos.com/library/?sort=year'],
    ['https://wowcosmos.com/fr/store/library/', 'https://wowcosmos.com/fr/library/'],
    ['https://wowcosmos.com/fr/store/library?ref=nav', 'https://wowcosmos.com/fr/library/?ref=nav'],
    ['https://wowcosmos.com/store/merchandise/', 'https://wowcosmos.com/merchandise/'],
    ['https://wowcosmos.com/store/merchandise?cat=statues', 'https://wowcosmos.com/merchandise/?cat=statues'],
    ['https://wowcosmos.com/de/store/merchandise/', 'https://wowcosmos.com/de/merchandise/'],
    ['https://wowcosmos.com/de/store/merchandise?ref=top', 'https://wowcosmos.com/de/merchandise/?ref=top'],
    ['https://wowcosmos.com/es/store/library/', 'https://wowcosmos.com/es/library/'],
    ['https://wowcosmos.com/it/store/merchandise/', 'https://wowcosmos.com/it/merchandise/'],
    ['https://www.wowcosmos.com/fr/store/library/?q=lore', 'https://wowcosmos.com/fr/library/?q=lore'],
    ['https://wowcosmos.com/play/', 'https://wowcosmos.com/wowguesser/'],
    ['https://wowcosmos.com/play', 'https://wowcosmos.com/wowguesser/'],
    ['https://wowcosmos.com/play/?challenge=abc', 'https://wowcosmos.com/wowguesser/?challenge=abc'],
    ['https://wowcosmos.com/fr/play/?challenge=abc', 'https://wowcosmos.com/fr/wowguesser/?challenge=abc'],
    ['https://wowcosmos.com/de/play', 'https://wowcosmos.com/de/wowguesser/'],
    ['https://www.wowcosmos.com/es/play/?challenge=xyz', 'https://wowcosmos.com/es/wowguesser/?challenge=xyz'],
  ];

  for (const [input, expectedLocation] of cases) {
    const response = await worker.fetch(new Request(input), { ASSETS: assets });
    assert.equal(response.status, 301, input);
    assert.equal(response.headers.get('Location'), expectedLocation, input);
  }

  const canonicalStore = await worker.fetch(new Request('https://wowcosmos.com/store/'), { ASSETS: assets });
  assert.equal(canonicalStore.status, 200);
  const digitalStore = await worker.fetch(new Request('https://wowcosmos.com/store/digital/'), { ASSETS: assets });
  assert.equal(digitalStore.status, 200);
});

test('section social cards cover new routes and render valid 1200x630 PNG previews', async () => {
  const cards = new Map(sectionSocialCards.map(card => [card.path, card]));
  assert.equal(cards.size, sectionSocialCards.length, 'social image paths must be unique');
  const publishedRoutes = [
    ...archivePaths,
    ...expansionReleasePaths,
    ...guideRoutes.keys(),
    ...questChainPaths,
    ...questHelpPaths,
    dataAtlasPath, faqPath, galleryPath, itemLootPath, itemsPath, newsPaths[0], triviaPath,
  ];
  for (const route of publishedRoutes) {
    const card = pageSocialCard(route);
    assert.ok(card, `social card for ${route}`);
    assert.equal(cards.get(card.path), card, `build generates ${card.path}`);
  }
  const previewPaths = [
    '/social/gallery.png',
    '/social/models.png',
    '/social/models-embed-docs.png',
    '/social/videos.png',
    '/social/community.png',
    '/social/store.png',
    '/social/digital-store.png',
    '/social/boss-quiz.png',
    '/social/trivia.png',
    '/social/wowguesser.png',
    '/social/space.png',
    '/social/merchandise.png',
    '/social/archives.png',
    '/social/data-atlas.png',
    '/social/expansions-wrath-patch-3-3.png',
    '/social/guides-mop-classic-scenarios.png',
    '/social/items.png',
    '/social/quest-chains-defias-brotherhood-classic.png',
  ];
  for (const path of previewPaths) {
    const section = cards.get(path);
    assert.ok(section, path);
    const buffer = await renderSectionCard(section, projectRoot);
    assert.ok(Buffer.isBuffer(buffer) && buffer.length > 10_000, section.path);
    const meta = await sharp(buffer).metadata();
    assert.equal(meta.format, 'png', section.path);
    assert.equal(meta.width, SOCIAL_CARD_WIDTH, section.path);
    assert.equal(meta.height, SOCIAL_CARD_HEIGHT, section.path);
  }

  // Verify every game page points both og:image and twitter:image at its dedicated social card
  const gamePages = [
    [bossQuizSocialImagePath, '/social/boss-quiz.png', renderBossQuizPage(productionOrigin, 'en')],
    [playSocialImagePath, '/social/wowguesser.png', renderPlayPage(productionOrigin, 'en')],
    [spaceSocialImagePath, '/social/space.png', renderSpacePage(productionOrigin, 'en')],
  ];
  for (const [actualPath, expectedPath, html] of gamePages) {
    assert.equal(actualPath, expectedPath);
    const expectedUrl = `${productionOrigin}${expectedPath}`;
    assert.ok(html.includes(`<meta property="og:image" content="${expectedUrl}">`), `og:image for ${expectedPath}`);
    assert.ok(html.includes(`<meta name="twitter:image" content="${expectedUrl}">`), `twitter:image for ${expectedPath}`);
    assert.ok(sectionSocialCards.some(card => card.path === expectedPath), `sectionSocialCards generates ${expectedPath}`);
  }
});
