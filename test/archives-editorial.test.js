import test from 'node:test';
import assert from 'node:assert/strict';
import { renderArchiveRoute } from '../scripts/archive-routes.js';
import { renderArchivesShelf } from '../scripts/archives-shelf.js';
import { archiveWorksForCollection } from '../src/archives-catalog.js';
import { archiveWorkThumbnail } from '../src/archive-work-thumbnail.js';
import { compareMachinima } from '../src/archives-machinima-order.js';

const origin = 'https://wowcosmos.com';
const schema = html => {
  const graphs = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
    .map(([, json]) => JSON.parse(json)['@graph'] ?? []);
  const graph = graphs.find(nodes => nodes.some(node => node.url?.startsWith(origin + '/') && /\/archives\//.test(node.url)));
  assert.ok(graph, 'page includes a structured Archives graph');
  return graph;
};

function pageEntities(graph) {
  const page = graph.find(node => ['WebPage', 'CollectionPage'].includes(node['@type']));
  const references = Array.isArray(page.mainEntity) ? page.mainEntity : [page.mainEntity];
  return references.map(reference => graph.find(node => node['@id'] === reference?.['@id']) ?? reference).filter(Boolean);
}

function itemUrls(list) {
  return list.itemListElement.map(entry => entry.item?.url ?? entry.url);
}

test('archive hub links directly to canonical works in HTML and structured data', () => {
  const html = renderArchiveRoute('/archives/', origin, 'fr');
  assert.match(html, /data-archive-(?:quick-search|search-form)/);
  assert.match(html, /id="archive-browse-title"/);
  assert.match(html, /href="\/fr\/videos\/mUfOIvlC6Eo\/"/);
  assert.doesNotMatch(html, /href="\/fr\/archives\/harbingers-illidan\/"/);
  assert.match(html, /property="og:image" content="https:\/\/wowcosmos\.com\/social\/archives\.png"/);
  const graph = schema(html);
  const page = graph.find(node => node['@type'] === 'CollectionPage');
  assert.equal(page['@type'], 'CollectionPage');
  assert.equal(page.url, origin + '/fr/archives/');
  assert.ok(pageEntities(graph).filter(node => node['@type'] === 'ItemList')
    .some(list => itemUrls(list).includes(origin + '/fr/videos/mUfOIvlC6Eo/')));
});

test('archive source actions open a new tab and reading links stay in the current tab', () => {
  const html = renderArchiveRoute('/archives/three-sisters/', origin, 'fr');
  assert.match(html, /<a class="archive-button[^"]*" href="https:[^"]+" target="_blank" rel="noopener noreferrer">/);
  assert.ok(html.includes('<a class="archive-related-card" href="/fr/library/sylvanas/">'));
});

test('Shaohao preserves its whole series on a distinct page with localized episodes', () => {
  const html = renderArchiveRoute('/archives/the-burdens-of-shaohao/', origin, 'de');
  const graph = schema(html);
  const breadcrumb = graph.find(node => node['@type'] === 'BreadcrumbList');
  const list = pageEntities(graph).find(node => node['@type'] === 'ItemList');
  const episodes = itemUrls(list);
  assert.equal(episodes.length, 6);
  assert.ok(episodes.every(url => url.startsWith(origin + '/de/videos/')));
  assert.equal(new Set(episodes).size, episodes.length);
  assert.ok(episodes.every(url => html.includes(`href="${new URL(url).pathname}"`)));
  assert.equal(breadcrumb.itemListElement.at(-1).item, origin + '/de/archives/the-burdens-of-shaohao/');
  assert.match(html, /href="\/de\/library\/exploring-azeroth-pandaria\/"/);
});

test('machinima catalogue renders one thumbnail per film and dated, filterable metadata', () => {
  const films = archiveWorksForCollection('machinima');
  assert.ok(films.length >= 20);
  assert.equal(new Set(films.map(archiveWorkThumbnail)).size, films.length);
  assert.ok(films.every(film => /^\d{4}-\d{2}-\d{2}$/.test(film.published) && film.credit && Number.isInteger(film.viewCount) && film.viewCount >= 0));
  const html = renderArchiveRoute('/archives/collections/machinima/', origin, 'en');
  const catalogues = pageEntities(schema(html)).filter(node => node['@type'] === 'ItemList');
  assert.ok(catalogues.some(list => list.itemListElement.length === films.length));
  assert.match(html, /name="creator"/);
  assert.match(html, /class="archive-collection-switcher"/);
  assert.match(html, /archive-catalogue-films/);
  assert.match(html, /class="archive-spotlight" href="\/archives\//);
  assert.ok(html.indexOf('name="sort"') < html.indexOf('<details class="archive-search-options">'), 'sort remains visible when filters are closed');
  assert.match(html, /<option value="views">Most viewed<\/option>/);
  assert.equal((html.match(/data-archive-item/g) || []).length, films.length);
  assert.equal((html.match(/<time datetime=/g) || []).length, films.length);
  assert.equal((renderArchivesShelf('machinima').match(/<img /g) || []).length, 3);
});

test('machinima sorting keeps unknown data last and uses localized title ordering for ties', () => {
  const collator = new Intl.Collator('en');
  const films = [
    { title: 'Missing data' },
    { title: 'Film B', published: '2013-01-01', viewCount: 500 },
    { title: 'Film A', published: '2013-01-01', viewCount: 500 },
    { title: 'Film C', published: '2020-01-01', viewCount: 0 },
  ];
  function sorted(order) {
    return films.toSorted((left, right) => compareMachinima(left, right, order, collator)).map(film => film.title);
  }
  assert.deepEqual(sorted('newest'), ['Film C', 'Film A', 'Film B', 'Missing data']);
  assert.deepEqual(sorted('oldest'), ['Film A', 'Film B', 'Film C', 'Missing data']);
  assert.deepEqual(sorted('views'), ['Film A', 'Film B', 'Film C', 'Missing data']);
});

test('Classic Launch related work cards depict the linked films', () => {
  const html = renderArchiveRoute('/archives/classic-launch-experience/', origin, 'en');
  assert.match(html, /id="archive-related-works">Related works/);
  const start = html.indexOf('class="archive-related-grid"');
  const gallery = html.slice(start, html.indexOf('</ul>', start));
  assert.equal((gallery.match(/class="archive-art" src="https:/g) || []).length, 2);
  assert.match(gallery, /href="\/archives\/warsong-gulch-experience\/"/);
  const film = pageEntities(schema(html)).find(node => node['@type'] === 'VideoObject');
  assert.ok(film.embedUrl.startsWith('https://www.youtube-nocookie.com/embed/'));
  assert.equal(film.interactionStatistic.interactionType['@type'], 'WatchAction');
  assert.ok(film.interactionStatistic.userInteractionCount > 0);
});

test('exhibits and work contents lead to unique in-page destinations', () => {
  for (const path of ['/archives/exhibits/black-temple/', '/archives/three-sisters/', '/archives/the-burdens-of-shaohao/']) {
    const html = renderArchiveRoute(path, origin, 'en');
    const contents = html.match(/<nav class="archive-detail-contents"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '';
    const anchors = [...contents.matchAll(/href="#([^"]+)"/g)].map(([, id]) => id);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
    assert.ok(anchors.length >= 2, path + ' has useful contents links');
    for (const anchor of anchors) {
      assert.equal(ids.filter(id => id === anchor).length, 1, path + '#' + anchor);
    }
  }
});
