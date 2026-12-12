import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { modelDetailPaths, siteDiscovery } from '../scripts/site-discovery.js';
import { SITE_TOOLS_ITEMS } from '../scripts/site-nav.js';
import { achievementRecords } from '../scripts/wow-achievements-data.js';
import { renderWowAchievementsPage, wowAchievementPaths } from '../scripts/wow-achievements-page.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';

const origin = 'https://atlas.example';
const hubPath = '/wow-achievements/';
const categoryPrefix = hubPath + 'category/';
const absoluteUrl = path => new URL(path, origin).href;
const mainHtml = html => /<main\b[^>]*>([\s\S]*?)<\/main>/.exec(html)[1];
const sitemapPaths = () => [...siteDiscovery.get('/sitemap-en.xml').render(origin).matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(([, url]) => new URL(url).pathname);
const links = markup => [...markup.matchAll(/<a\b[^>]*\bhref="(\/[^"]*)"/g)]
  .map(([, href]) => new URL(href, origin).pathname);

function structuredData(html) {
  const blocks = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  assert.ok(blocks.length, 'page embeds JSON-LD');
  return blocks.flatMap(([, data]) => {
    const parsed = JSON.parse(data);
    assert.equal(parsed['@context'], 'https://schema.org');
    return parsed['@graph'] ?? [parsed];
  });
}

test('the in-game achievement guide has a distinct Tools entry and uniquely indexable routes', () => {
  assert.ok(wowAchievementPaths.includes(hubPath));
  assert.equal(new Set(wowAchievementPaths).size, wowAchievementPaths.length);
  assert.ok(wowAchievementPaths.some(path => path.startsWith(categoryPrefix)));
  assert.ok(wowAchievementPaths.some(path => path !== hubPath && !path.startsWith(categoryPrefix)));
  assert.ok(wowAchievementPaths.every(path => /^\/wow-achievements\/(?:category\/)?(?:[a-z0-9-]+\/)?$/.test(path)));
  assert.ok(SITE_TOOLS_ITEMS.some(entry => entry.path === hubPath && /WoW Achievements/i.test(entry.label)));

  const sitemap = new Set(sitemapPaths());
  for (const path of wowAchievementPaths) {
    assert.ok(sitemap.has(path), 'sitemap contains ' + path);
  }
  const localized = siteDiscovery.get('/sitemap-fr.xml').render(origin);
  assert.doesNotMatch(localized, /<loc>[^<]*\/fr\/wow-achievements\//);

  assert.equal(renderWowAchievementsPage(hubPath + 'unknown-achievement/', origin), null);
  assert.equal(renderWowAchievementsPage(categoryPrefix + 'unknown-category/', origin), null);
  assert.equal(renderWowAchievementsPage('/achievements/', origin), null);
});

test('each achievement route has unique search metadata and canonical structured breadcrumbs', () => {
  const titles = new Set();
  const achievementIds = new Set();
  for (const path of wowAchievementPaths) {
    const html = renderWowAchievementsPage(path, origin);
    const canonical = absoluteUrl(path);
    const title = /<title>([^<]+)<\/title>/.exec(html)?.[1];
    assert.ok(title && !titles.has(title), 'unique page title at ' + path);
    titles.add(title);
    assert.match(html, /<html lang="en">/);
    assert.equal([...mainHtml(html).matchAll(/<h1\b/g)].length, 1, 'one primary heading at ' + path);
    assert.ok(html.includes('<link rel="canonical" href="' + canonical + '">'), 'canonical at ' + path);
    assert.match(html, /<meta name="description" content="[^"]+"/);
    const socialImage = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
    assert.ok(socialImage, 'share image at ' + path);
    assert.equal(new URL(socialImage).protocol, 'https:');

    const graph = structuredData(html);
    const breadcrumbs = graph.find(node => node['@type'] === 'BreadcrumbList')?.itemListElement;
    assert.ok(breadcrumbs?.length >= 2, 'structured breadcrumbs at ' + path);
    assert.equal(breadcrumbs.at(-1).item, canonical);
    for (const [index, entry] of breadcrumbs.entries()) {
      assert.equal(entry.position, index + 1);
      assert.equal(new URL(entry.item).origin, origin);
      assert.ok(entry.name);
    }
    if (path !== hubPath) {
      assert.ok(breadcrumbs.some(entry => entry.item === absoluteUrl(hubPath)), 'breadcrumb links to the hub at ' + path);
    }
    const page = graph.find(node => node.url === canonical);
    assert.ok(page, 'structured page at ' + path);
    assert.equal(page.breadcrumb?.['@id'], canonical + '#breadcrumbs');
    const mainEntity = graph.find(node => node['@id'] === page.mainEntity?.['@id']);
    if (path === hubPath || path.startsWith(categoryPrefix)) {
      assert.equal(mainEntity?.['@type'], 'ItemList');
      assert.equal(mainEntity.numberOfItems, mainEntity.itemListElement.length);
      const visibleLinks = new Set(links(mainHtml(html)).map(absoluteUrl));
      for (const entry of mainEntity.itemListElement) {
        assert.ok(visibleLinks.has(entry.url), 'structured list item links from ' + path);
      }
    } else {
      assert.equal(mainEntity?.['@type'], 'Article');
      const id = mainEntity.about?.identifier;
      assert.match(id, /^[1-9]\d*$/);
      assert.ok(!achievementIds.has(id), 'unique in-game achievement ID at ' + path);
      achievementIds.add(id);
    }
  }
});

test('every detail can be opened from crawlable browse pages and related links resolve', () => {
  const categoryPaths = wowAchievementPaths.filter(path => path.startsWith(categoryPrefix));
  const detailPaths = wowAchievementPaths.filter(path => path !== hubPath && !path.startsWith(categoryPrefix));
  const published = new Set([...sitemapPaths(), ...modelDetailPaths]);
  const hubLinks = links(mainHtml(renderWowAchievementsPage(hubPath, origin)));
  const categoryLinks = new Map(categoryPaths.map(path => [path, links(mainHtml(renderWowAchievementsPage(path, origin)))]));
  const atlasPaths = new Set(['/atlas/', ...canonicalSocialEntries().map(socialPath)]);
  const outgoingDetails = [];

  for (const categoryPath of categoryPaths) {
    assert.ok(hubLinks.includes(categoryPath), 'hub links to ' + categoryPath);
  }
  for (const path of detailPaths) {
    const html = renderWowAchievementsPage(path, origin);
    const body = mainHtml(html);
    const detailLinks = links(body);
    assert.ok([...categoryLinks].some(([categoryPath, hrefs]) => hrefs.includes(path) && detailLinks.includes(categoryPath)),
      'detail has a reciprocal link with a category at ' + path);
    assert.ok(detailLinks.includes(hubPath), 'detail links to the guide index at ' + path);
    assert.match(body, /\b(?:points?|pts)\b/i);
    assert.match(body, /\b(?:objectives?|requirements?|how to earn|criteria)\b/i);
    const images = [...body.matchAll(/<img\b[^>]*src="([^"]+)"/g)].map(([, src]) => src);
    assert.ok(images.length >= 2, 'hero and achievement imagery render at ' + path);
    for (const src of images) {
      if (src.startsWith('/') && !src.startsWith('//')) {
        assert.ok(existsSync(new URL('..' + src, import.meta.url)), 'local image exists at ' + src);
      }
    }
    outgoingDetails.push(...detailLinks.filter(href => href !== path));
  }
  const browseLinks = [...hubLinks, ...[...categoryLinks.values()].flat()];
  for (const href of new Set([...browseLinks, ...outgoingDetails])) {
    assert.ok(published.has(href), 'link points to a published route at ' + href);
  }
  assert.ok(outgoingDetails.some(path => detailPaths.includes(path)), 'detail pages lead to other achievements');
  assert.ok(outgoingDetails.some(path => atlasPaths.has(path)), 'detail pages lead to a published Atlas destination');
});

test('each guide exposes preparation and a crawlable walkthrough with working jump links', () => {
  for (const record of achievementRecords) {
    const path = hubPath + record.slug + '/';
    const html = renderWowAchievementsPage(path, origin);
    const body = mainHtml(html);
    assert.ok(record.requirements?.length, 'practical requirements for ' + path);
    assert.ok(record.walkthrough?.length, 'walkthrough for ' + path);
    assert.ok(record.walkthrough.every(section => section.steps.length > 0), 'each section gives actionable steps at ' + path);
    assert.match(body, /aria-label="Before you start"/);
    const ids = [...body.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id);
    assert.equal(ids.length, new Set(ids).size, 'section IDs are unique at ' + path);
    const idSet = new Set(ids);
    for (const [, anchor] of body.matchAll(/<a\b[^>]*\bhref="#([^"]+)"/g)) {
      assert.ok(idSet.has(anchor), 'local link resolves at ' + path + '#' + anchor);
    }
    const article = structuredData(html).find(node => node['@type'] === 'Article');
    assert.equal(article.hasPart.length, record.walkthrough.length);
    for (const part of article.hasPart) {
      const target = new URL(part.url);
      assert.equal(target.pathname, path);
      assert.ok(idSet.has(target.hash.slice(1)), 'structured section points to visible content');
    }
  }
});

test('flagship raid, exploration and farming guides connect objectives to precise instructions', () => {
  const raid = mainHtml(renderWowAchievementsPage(hubPath + 'glory-of-the-venomous-raider/', origin));
  const raidObjectives = /<ul class="wa-objectives">([\s\S]*?)<\/ul>/.exec(raid)[1];
  assert.equal([...raidObjectives.matchAll(/href="#guide-/g)].length, 8);
  assert.match(raid, /Crunchy Appetizer[\s\S]*Sumptuous Soup[\s\S]*Tasty Blob[\s\S]*Jiggly Dessert/i);

  const explorer = achievementRecords.find(record => record.slug === 'the-midnight-explorer');
  const waypointGroups = explorer.walkthrough.filter(section => section.waypoints?.length);
  assert.equal(waypointGroups.length, 4);
  for (const group of waypointGroups) {
    for (const { command } of group.waypoints) {
      const coordinate = /^\/way #(\d+) (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)(?: .+)?$/.exec(command);
      assert.ok(coordinate, 'a map ID and coordinates for ' + command);
      assert.ok(Number(coordinate[2]) <= 100 && Number(coordinate[3]) <= 100, 'coordinates fit a zone map');
    }
  }
  const explorationPage = mainHtml(renderWowAchievementsPage(hubPath + explorer.slug + '/', origin));
  assert.equal([...explorationPage.matchAll(/class="wa-coordinate-plot"/g)].length, 4);

  const drakes = mainHtml(renderWowAchievementsPage(hubPath + 'awake-the-drakes/', origin));
  assert.equal([...drakes.matchAll(/<tr id="route-/g)].length, 9);
  assert.match(drakes, /<th scope="col"/);
  assert.equal([...drakes.matchAll(/href="#route-/g)].length, 9);
});

test('achievement objectives can be checked locally and retain crawlable walkthrough links', () => {
  const record = achievementRecords.find(entry => entry.slug === 'the-midnight-explorer');
  const html = renderWowAchievementsPage(hubPath + record.slug + '/', origin);
  const body = mainHtml(html);
  assert.match(body, new RegExp(`data-wa-checklist="${record.id}"`));
  assert.equal([...body.matchAll(/<input type="checkbox" data-wa-objective="[^"]+">/g)].length, record.objectives.length);
  assert.match(body, /<div class="wa-objective-progress" data-wa-progress hidden>/);
  assert.match(body, /<a href="#[^"]+">Explore Eversong Woods\./);
  assert.match(html, /src="\/src\/wow-achievements.js"/);
});
