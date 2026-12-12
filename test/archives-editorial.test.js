import test from 'node:test';
import assert from 'node:assert/strict';
import { renderArchiveRoute } from '../scripts/archive-routes.js';
import { renderArchivesShelf } from '../scripts/archives-shelf.js';
import { archiveWorksForCollection } from '../src/archives-catalog.js';
import { archiveWorkThumbnail } from '../src/archive-work-thumbnail.js';
import { compareMachinima } from '../src/archives-machinima-order.js';

const origin = 'https://wowcosmos.com';
const schema = html => JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'];

test('archive hub links directly to canonical works in HTML and structured data', () => {
  const html = renderArchiveRoute('/archives/', origin, 'fr');
  assert.match(html, /data-archive-quick-search/);
  assert.match(html, /id="archive-browse-title"/);
  assert.match(html, /href="\/fr\/videos\/mUfOIvlC6Eo\/"/);
  assert.doesNotMatch(html, /href="\/fr\/archives\/harbingers-illidan\/"/);
  assert.match(html, /width="1600" height="900"/);
  const [page] = schema(html);
  assert.equal(page['@type'], 'CollectionPage');
  assert.equal(page.url, origin + '/fr/archives/');
  assert.ok(page.mainEntity.itemListElement.some(item => item.url === origin + '/fr/videos/mUfOIvlC6Eo/'));
});

test('Shaohao preserves its whole series on a distinct page with localized episodes', () => {
  const html = renderArchiveRoute('/archives/the-burdens-of-shaohao/', origin, 'de');
  const [page, breadcrumb] = schema(html);
  const episodes = page.mainEntity.itemListElement;
  assert.equal(episodes.length, 6);
  assert.ok(episodes.every(item => item.url.startsWith(origin + '/de/videos/')));
  assert.equal(new Set(episodes.map(item => item.url)).size, episodes.length);
  assert.equal(breadcrumb.itemListElement.at(-1).item, origin + '/de/archives/the-burdens-of-shaohao/');
  assert.match(html, /href="\/de\/library\/exploring-azeroth-pandaria\/"/);
});

test('machinima catalogue renders one thumbnail per film and dated, filterable metadata', () => {
  const films = archiveWorksForCollection('machinima');
  assert.ok(films.length >= 20);
  assert.equal(new Set(films.map(archiveWorkThumbnail)).size, films.length);
  assert.ok(films.every(film => /^\d{4}-\d{2}-\d{2}$/.test(film.published) && film.credit && Number.isInteger(film.viewCount) && film.viewCount >= 0));
  const html = renderArchiveRoute('/archives/collections/machinima/', origin, 'en');
  const [page] = schema(html);
  assert.equal(page.mainEntity.itemListElement.length, films.length);
  assert.match(html, /name="creator"/);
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
  const [page] = schema(html);
  assert.equal(page.mainEntity['@type'], 'VideoObject');
  assert.ok(page.mainEntity.interactionStatistic.userInteractionCount > 0);
});
