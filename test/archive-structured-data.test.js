import assert from 'node:assert/strict';
import test from 'node:test';
import { archiveBrowseData, archiveExhibitData, archiveWorkData } from '../scripts/archive-structured-data.js';
import { archiveCollectionById, archiveWorkById, archiveWorkPath } from '../src/archives-catalog.js';

const origin = 'https://wowcosmos.test';
const node = (data, type) => data['@graph'].find(item => item['@type'] === type);
const film = archiveWorkById.get('black-temple-2020');
const comic = archiveWorkById.get('three-sisters');

function workData(work, locale = 'en', collection) {
  return archiveWorkData({
    origin, locale, path: archiveWorkPath(work.id, locale), title: work.title,
    description: work.description, work, collection, image: work.image,
  });
}

test('the Archives hub links ordered, localized collections and works to its CollectionPage', () => {
  const data = archiveBrowseData({
    origin, locale: 'fr', path: '/archives/', title: 'Archives d’Azeroth', description: 'Des histoires de Warcraft.',
    works: [film, comic], links: [{ path: '/fr/archives/collections/comics/', title: 'BD et mangas' }],
    image: '/src/archives-cover.webp',
  });
  assert.equal(data['@context'], 'https://schema.org');
  const page = node(data, 'CollectionPage');
  assert.equal(page.url, `${origin}/fr/archives/`);
  assert.equal(page.inLanguage, 'fr');
  assert.equal(page.primaryImageOfPage.url, `${origin}/src/archives-cover.webp`);
  assert.equal(node(data, 'BreadcrumbList'), undefined);
  const lists = data['@graph'].filter(item => item['@type'] === 'ItemList');
  assert.deepEqual(page.mainEntity.map(ref => ref['@id']), lists.map(list => list['@id']));
  assert.deepEqual(lists[0].itemListElement.map(({ position, item }) => [position, item.name, item.url]), [
    [1, film.title, `${origin}${archiveWorkPath(film.id, 'fr')}`],
    [2, 'Retrouvailles', `${origin}${archiveWorkPath(comic.id, 'fr')}`],
  ]);
  assert.equal(lists[1].itemListElement[0].item.url, `${origin}/fr/archives/collections/comics/`);
});

test('a comic work links its authentic reading action, series, issue and collection breadcrumb', () => {
  const data = workData(comic, 'fr', archiveCollectionById.get('comics'));
  const issue = node(data, 'ComicIssue');
  const page = node(data, 'WebPage');
  const trail = node(data, 'BreadcrumbList');
  assert.deepEqual(page.mainEntity, { '@id': issue['@id'] });
  assert.deepEqual(issue.mainEntityOfPage, { '@id': page['@id'] });
  assert.deepEqual(page.breadcrumb, { '@id': trail['@id'] });
  assert.deepEqual(trail.itemListElement.map(item => item.item), [
    `${origin}/fr/archives/`, `${origin}/fr/archives/collections/comics/`, `${origin}/fr/archives/three-sisters/`,
  ]);
  assert.equal(issue.issueNumber, comic.issue);
  assert.deepEqual(issue.isPartOf, { '@type': 'ComicSeries', name: comic.series });
  assert.equal(issue.creditText, comic.credit);
  assert.equal(issue.inLanguage, comic.language);
  assert.deepEqual(issue.potentialAction, [{ '@type': 'ReadAction', target: comic.destinations[0].locales.fr }]);
  assert.equal(issue.isAccessibleForFree, undefined);
  assert.equal(issue.datePublished, undefined);
});

test('a verified film supplies video metadata and a link-only or disputed work cannot claim an embed', () => {
  const data = workData(film);
  const video = node(data, 'VideoObject');
  const id = film.destinations[0].videoId;
  assert.equal(video.embedUrl, `https://www.youtube-nocookie.com/embed/${id}`);
  assert.equal(video.thumbnailUrl, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
  assert.equal(video.uploadDate, film.published);
  assert.equal(video.duration, `PT${film.durationSeconds}S`);
  assert.equal(video.contentUrl, undefined);

  for (const work of [
    { ...film, published: undefined },
    { ...film, published: '2020' },
    { ...film, destinations: [{ ...film.destinations[0], videoId: 'otherID0000' }] },
    { ...film, destinations: [{ ...film.destinations[0], url: '/videos/some-link/' }] },
    { ...film, destinations: [{ ...film.destinations[0], videoId: undefined }] },
    archiveWorkById.get('harbingers-illidan'),
  ]) {
    const fallback = workData(work);
    assert.equal(node(fallback, 'VideoObject'), undefined);
    assert.ok(node(fallback, 'CreativeWork'));
  }
});

test('an exhibit preserves the visible path through work and map pages', () => {
  const path = '/archives/exhibits/black-temple/';
  const data = archiveExhibitData({
    origin, locale: 'de', path, title: 'Black Temple', description: 'The journey through the raid.',
    steps: [
      { path: archiveWorkPath(film.id), title: film.title },
      { path: '/de/atlas/retail/black-temple/', title: 'Black Temple' },
      { path: '//example.test/foreign-link', title: 'Foreign path' },
    ],
  });
  assert.deepEqual(node(data, 'ItemList').itemListElement.map(({ position, item }) => [position, item.url]), [
    [1, `${origin}${archiveWorkPath(film.id, 'de')}`],
    [2, `${origin}/de/atlas/retail/black-temple/`],
  ]);
  assert.deepEqual(node(data, 'BreadcrumbList').itemListElement.map(item => item.item), [
    `${origin}/de/archives/`, `${origin}/de${path}`,
  ]);
});
