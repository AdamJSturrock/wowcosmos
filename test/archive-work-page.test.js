import assert from 'node:assert/strict';
import test from 'node:test';
import { renderArchiveRoute } from '../scripts/archive-routes.js';
import { renderVideoWatchPage } from '../scripts/video-watch-page.js';
import { videoById } from '../src/lore-videos.js';

const origin = 'https://example.test';
const archivePath = '/archives/the-burdens-of-shaohao/';
const chapterIds = ['-D--GWwca0g', 'afpRzcAAZVM', 'gMEHZPZTAVc', 'lom_plwy9iA', 'BSWYMQEQhEo', 'EREaWhXj4_Q'];

function structuredData(html) {
  return JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
}

test('Shaohao renders the complete anthology and connects its localized destinations and structured data', () => {
  const locale = 'fr';
  const html = renderArchiveRoute(archivePath, origin, locale);
  const linkPaths = [...html.matchAll(/class="archive-chapter" href="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(linkPaths, chapterIds.map(id => `/fr/videos/${id}/`));
  for (const path of [
    '/fr/tours/pandaria-mists/',
    '/fr/library/exploring-azeroth-pandaria/',
    '/fr/library/pearl-of-pandaria/',
    '/fr/library/chronicle-volume-1/',
    '/fr/archives/li-lis-travel-journal/',
    '/fr/mists-of-pandaria/pandaria/the-jade-forest/',
  ]) assert.ok(html.includes(`href="${path}"`), path);
  for (const id of ['watch', 'listen', 'read', 'map']) {
    assert.ok(html.includes(`href="#${id}"`), id);
    assert.ok(html.includes(`id="${id}"`), id);
  }

  const [page, crumbs, series, order] = structuredData(html)['@graph'];
  assert.equal(page['@id'], origin + '/fr' + archivePath);
  assert.equal(crumbs.itemListElement.at(-1).item, page.url);
  assert.equal(series['@type'], 'CreativeWorkSeries');
  assert.equal(new URL(series.image).pathname, '/src/audio-tours/art/emperor-shaohao.webp');
  assert.deepEqual(series.hasPart.map(video => video['@id']), linkPaths.map(path => origin + path + '#video'));
  assert.deepEqual(order.itemListElement.map(chapter => chapter.position), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(order.itemListElement.map(chapter => chapter.item.url), linkPaths.map(path => origin + path));
});

test('an anthology watch page links back to the ordered films and references the archive series', () => {
  const html = renderVideoWatchPage(videoById.get(chapterIds[3]), origin, 'fr');
  assert.ok(html.includes(`href="/fr${archivePath}#watch"`));
  assert.match(html, /data-watch-series="the-burdens-of-shaohao"/);
  const seriesNavigation = html.match(/<nav class="video-watch-series"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? '';
  assert.ok(seriesNavigation.includes(`href="/fr/videos/${chapterIds[2]}/"`));
  assert.ok(seriesNavigation.includes(`href="/fr/videos/${chapterIds[4]}/"`));
  const video = structuredData(html)['@graph'].find(node => node['@type'] === 'VideoObject');
  assert.equal(video.isPartOf['@id'], origin + '/fr' + archivePath + '#work');
});

test('ordinary archive records keep their destinations and get a canonical breadcrumb', () => {
  const html = renderArchiveRoute('/archives/li-lis-travel-journal/', origin, 'en');
  assert.ok(html.includes('href="/library/pearl-of-pandaria/"'));
  const [page, crumbs, work] = structuredData(html)['@graph'];
  assert.equal(crumbs.itemListElement.at(-1).item, page.url);
  assert.equal(work['@type'], 'CreativeWork');
});
