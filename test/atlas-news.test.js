import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import sharp from 'sharp';
import { newsImagePaths, newsPath, newsPaths, renderAtlasNewsPage } from '../scripts/atlas-news-page.js';

const origin = 'https://example.com';
const articlePath = '/news/wow-forever-raid-entrances-hotfixes/';
const taleboundPath = '/news/talebound-december-11-hotfix/';

function linkedData(html) {
  return JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'];
}

test('news article advertises real images and preserves the reading and navigation paths', async () => {
  const html = renderAtlasNewsPage(articlePath, origin);
  const graph = linkedData(html);
  const article = graph.find(entry => entry['@type'] === 'NewsArticle');
  const page = graph.find(entry => entry['@id'] === article.mainEntityOfPage['@id']);
  const breadcrumb = graph.find(entry => entry['@id'] === page.breadcrumb['@id']);
  const publisher = graph.find(entry => entry['@id'] === article.publisher['@id']);

  assert.equal(article.url, origin + articlePath);
  assert.deepEqual(page.mainEntity, { '@id': article['@id'] });
  assert.equal(breadcrumb['@type'], 'BreadcrumbList');
  assert.deepEqual(breadcrumb.itemListElement.map(entry => entry.item), [origin + newsPath, article.url]);
  assert.equal(publisher['@type'], 'Organization');
  assert.equal(page.primaryImageOfPage, article.image[0].url);
  assert.ok(html.includes('<meta name="robots" content="max-image-preview:large">'));
  assert.ok(html.includes('Updated <time datetime="' + article.dateModified + '">'));
  assert.ok(html.includes('data-news-copy'));
  assert.ok(html.includes('<link rel="canonical" href="' + article.url + '">'));
  assert.ok(html.includes('<time datetime="' + article.datePublished + '">'));

  for (const fragment of ['raid-entrances', 'encounter-changes', 'consumables', 'barrow-deeps', 'hyjal-summit', 'onyxias-lair']) {
    assert.ok(html.includes('href="#' + fragment + '"'));
    assert.equal(html.match(new RegExp(' id="' + fragment + '"', 'g')).length, 1);
  }

  assert.ok(html.includes('<meta property="og:image" content="' + article.image[0].url + '">'));
  assert.deepEqual(article.image.map(({ width, height }) => width / height), [16 / 9, 4 / 3, 1]);
  for (const image of article.image) {
    const path = new URL(image.url).pathname;
    assert.ok(newsImagePaths.includes(path));
    const bytes = await readFile(new URL('..' + path, import.meta.url));
    const { width, height, format } = await sharp(bytes).metadata();
    assert.deepEqual({ width, height, format }, { width: image.width, height: image.height, format: 'webp' });
  }
});

test('news hub links to the article as part of its collection', () => {
  const html = renderAtlasNewsPage(newsPath, origin);
  const graph = linkedData(html);
  const collection = graph.find(entry => entry['@type'] === 'CollectionPage');

  assert.equal(collection.url, origin + newsPath);
  const links = collection.hasPart.map(part => graph.find(entry => entry['@id'] === part['@id']).url);
  assert.deepEqual(links, [origin + taleboundPath, origin + articlePath]);
  for (const path of [taleboundPath, articlePath]) {
    assert.ok(newsPaths.includes(path));
    assert.ok(html.includes('href="' + path + '"'));
  }
  for (const fragment of ['raid-entrances', 'encounter-changes', 'consumables', 'barrow-deeps', 'hyjal-summit', 'onyxias-lair']) {
    assert.ok(html.includes('href="' + articlePath + '#' + fragment + '"'));
  }
  assert.equal(renderAtlasNewsPage('/news/missing/', origin), null);
});

test('Talebound briefing links each route stop and the canonical Silvermoon map', () => {
  const html = renderAtlasNewsPage(taleboundPath, origin);
  const article = linkedData(html).find(entry => entry['@type'] === 'NewsArticle');

  assert.equal(article.url, origin + taleboundPath);
  assert.ok(html.includes('<link rel="canonical" href="' + article.url + '">'));
  for (const fragment of ['start-a-tale', 'tale-changes', 'traveling-raven']) {
    assert.ok(html.includes('href="#' + fragment + '"'));
    assert.equal(html.match(new RegExp(' id="' + fragment + '"', 'g')).length, 1);
  }
  for (const tale of ['Darkhaven', 'Greenthistle Wood', 'Greywake’s Expedition', 'Grove of the Night Court']) {
    assert.ok(html.includes('<h3>' + tale + '</h3>'));
  }
  assert.ok(html.includes('href="/midnight/quelthalas/eversong-woods/silvermoon-city/"'));
  assert.ok(html.includes('<code>/way #2393 49.5 65.5 Traveling Raven</code>'));
  assert.ok(newsImagePaths.includes(new URL(article.image[0].url).pathname));
});


test('news filters, dated hotfix anchors and report context preserve edition and task', () => {
  const hub = renderAtlasNewsPage(newsPath, origin);
  assert.match(hub, /data-news-edition="retail" data-news-tasks="hotfixes rewards"/);
  assert.match(hub, /data-news-edition="forever" data-news-tasks="hotfixes raid-entrances"/);
  const article = renderAtlasNewsPage(articlePath, origin);
  assert.match(article, /data-correction-entity="raid-barrow-deeps" data-correction-edition="forever"/);
  assert.match(article, /\/way 53 40 Barrow Deeps/);
  assert.match(article, /id="hyjal-summit-anara-chillwind-follow-up" data-hotfix-edition="forever" data-hotfix-date="2026-12-11"/);
  const talebound = renderAtlasNewsPage(taleboundPath, origin);
  assert.match(talebound, /Wood-Cursed Hearthstone/);
  assert.match(talebound, /data-correction-entity="event-talebound-rewards" data-correction-edition="retail"/);
});
