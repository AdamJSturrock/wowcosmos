import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { renderArchiveRoute } from '../scripts/archive-routes.js';
import { archiveCollections, archiveDestinationPath, archiveExhibits, archivePaths, archiveWorkById, archiveWorks, archiveWorksForCollection } from '../src/archives-catalog.js';
import { languagePagePath, loadAllLocales } from '../src/i18n.js';

const origin = 'https://wowcosmos.com';
await loadAllLocales();

function graphFor(html) {
  const graph = html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1];
  assert.ok(graph, 'Archive page ships structured data');
  return JSON.parse(graph)['@graph'];
}

test('Archives offers search, real collection links and a watchable feature before the exhibits', () => {
  const html = renderArchiveRoute('/archives/', origin, 'en');
  const lead = html.split('id="exhibits"')[0];
  assert.match(lead, /type="search" id="archive-search"/);
  assert.match(lead, /href="\/archives\/collections\/comics\/"/);
  assert.match(lead, /href="\/archives\/black-temple-2020\/"/);
  assert.match(html, /name="description"/);
  assert.match(html, /<nav class="archive-pagination" aria-label="Archive pages" data-archive-pagination/);
  assert.equal(graphFor(html)[0]['@type'], 'CollectionPage');
});

test('every Archive catalogue card renders a distinct thumbnail and retains an icon fallback', () => {
  const catalogues = [
    ['/archives/', archiveWorks],
    ...archiveCollections.map(({ id }) => [`/archives/collections/${id}/`, archiveWorksForCollection(id)]),
  ];
  for (const [path, works] of catalogues) {
    const html = renderArchiveRoute(path, origin, 'en');
    const cards = [...html.matchAll(/<li data-archive-item[\s\S]*?<\/li>/g)];
    const images = cards.map(([card]) => {
      assert.match(card, /data-archive-card-image>[\s\S]*?<svg/, card.match(/href="([^"]+)"/)?.[1]);
      const image = card.match(/<img\b[^>]*\bsrc="([^"]+)"/)?.[1];
      assert.ok(image, `Missing artwork for ${card.match(/href="([^"]+)"/)?.[1]}`);
      if (image.startsWith('/src/')) assert.ok(existsSync(new URL('..' + image, import.meta.url)), image);
      return image;
    });
    assert.equal(images.length, works.length, path);
    assert.equal(new Set(images).size, works.length, path);
  }
});

test('Archive records distinguish contextual illustrations from work covers', () => {
  const comic = renderArchiveRoute('/archives/guldan-and-the-stranger/', origin, 'en');
  assert.match(comic, /class="archive-detail-figure archive-detail-cover">\s*<div><img src="\/src\/archive-cover-guldan-and-the-stranger\.webp"/);
  const game = renderArchiveRoute('/archives/warcraft-rumble/', origin, 'fr');
  assert.match(game, /class="archive-detail-figure archive-detail-illustration">\s*<div><img src="\/src\/archive-illustration-warcraft-rumble\.webp"/);
  assert.match(game, /<figcaption lang="fr">Illustration<\/figcaption>/);
});

test('related works use available covers and retain a fallback when an image fails', () => {
  const comic = renderArchiveRoute('/archives/guldan-and-the-stranger/', origin, 'fr');
  const related = comic.match(/<ul class="archive-related-grid">[\s\S]*?<\/ul>/)?.[0];
  assert.ok(related);
  assert.match(related, /archive-related-cover"[^>]+data-archive-card-image>\s*<svg[\s\S]*?<img[^>]+src="\/src\/archive-cover-blood-and-thunder\.webp"/);
  assert.match(related, /src="\/src\/audio-tours\/titles\/raid-tomb-of-sargeras\.webp"/);

  for (const path of archivePaths) {
    const html = renderArchiveRoute(path, origin, 'en');
    for (const [, visual] of html.matchAll(/<span class="archive-related-visual[^"]*"[^>]*>([\s\S]*?)<\/li>/g)) {
      const image = visual.match(/<img\b[^>]*\bsrc="([^"]+)"/)?.[1];
      assert.ok(image, `Missing related artwork on ${path}`);
      assert.match(visual, /^\s*<svg/);
      if (image.startsWith('/src/')) assert.ok(existsSync(new URL('..' + image, import.meta.url)), image);
    }
  }
});

test('the comics collection renders local covers and keeps every work searchable and linked', () => {
  const html = renderArchiveRoute('/archives/collections/comics/', origin, 'fr');
  const works = archiveWorksForCollection('comics');
  const results = html.match(/<ul class="archive-work-grid"[^>]*>[\s\S]*?<\/ul>/)?.[0] || '';
  const coverPaths = [...results.matchAll(/src="(\/src\/archive-cover-[^"]+)" alt="" loading="lazy"/g)].map(([, path]) => path);

  assert.match(html, /archive-catalogue-comics/);
  assert.doesNotMatch(html, /data-archive-pagination/);
  assert.equal((results.match(/data-archive-item/g) || []).length, works.length);
  assert.equal((results.match(/class="archive-comic-cover"/g) || []).length, works.length);
  assert.ok(coverPaths.includes('/src/archive-cover-three-sisters.webp'));
  assert.ok(coverPaths.includes('/src/archive-cover-pearl-of-pandaria.webp'));
  assert.deepEqual(coverPaths, works.flatMap(work => work.cover ? [work.cover] : []));
  assert.ok(coverPaths.every(path => existsSync(new URL('..' + path, import.meta.url))));
  for (const work of works) assert.ok(results.includes(`href="${archiveDestinationPath(work, 'fr')}"`));
});

test('comic notes, issue navigation and localized reader are connected in the same work page', () => {
  const html = renderArchiveRoute('/archives/three-sisters/', origin, 'fr');
  const record = html.slice(html.indexOf('<article class="archive-detail-record"'));
  assert.match(record, /<h1>Retrouvailles<\/h1>/);
  assert.match(record, /href="https:\/\/worldofwarcraft\.blizzard\.com\/fr-fr\/media\/comic\/three-sisters"/);
  assert.ok(record.indexOf('/fr-fr/media/comic/three-sisters') < record.indexOf('class="archive-detail-figure"'));
  assert.ok(graphFor(html).some(node => node['@type'] === 'ComicIssue'));
  assert.match(record, /href="#archive-note-/);
  assert.match(record, /href="\/fr\/archives\/the-speaker\/"/);
});

test('exhibit and work contents only link to anchors on their own page', () => {
  const paths = archivePaths.filter(path => path !== '/archives/' && !path.includes('/collections/') && !path.includes('/submit/'));
  for (const path of paths) {
    const html = renderArchiveRoute(path, origin, 'en');
    const contents = html.match(/<nav class="archive-detail-contents"[\s\S]*?<\/nav>/)?.[0] || '';
    for (const [, anchor] of contents.matchAll(/href="#([^"]+)"/g)) {
      assert.ok(html.includes(`id="${anchor}"`), `${path} is missing #${anchor}`);
    }
  }
  for (const exhibit of archiveExhibits) {
    const html = renderArchiveRoute(`/archives/exhibits/${exhibit.id}/`, origin, 'en');
    const list = graphFor(html).find(node => node['@type'] === 'ItemList');
    assert.equal(list.itemListElement.length, exhibit.steps.length);
  }
});

test('the film record keeps the original link and its player stays click-to-load', () => {
  const work = archiveWorkById.get('black-temple-2020');
  const html = renderArchiveRoute(`/archives/${work.id}/`, origin, 'en');
  assert.match(html, /data-video-id="EM1LxHosiFM"/);
  assert.match(html, /href="https:\/\/www.youtube.com\/watch\?v=EM1LxHosiFM"/);
  assert.doesNotMatch(html, /<iframe\b/);
  assert.equal(graphFor(html).filter(node => node['@type'] === 'VideoObject').length, 1);
});

test('switching languages preserves the search and result page', () => {
  const current = new URL('/archives/?q=black+temple&kind=machinima&page=2', origin);
  assert.equal(languagePagePath('/archives/', 'it', current), '/it/archives/?q=black+temple&kind=machinima&page=2');
});
