import assert from 'node:assert/strict';
import test from 'node:test';
import { renderArchiveRoute } from '../scripts/archive-routes.js';
import { archiveExhibits, archivePaths, archiveWorkById } from '../src/archives-catalog.js';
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
  assert.equal(graphFor(html)[0]['@type'], 'CollectionPage');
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

test('switching languages preserves the search and result batch', () => {
  const current = new URL('/archives/?q=black+temple&kind=machinima&page=2', origin);
  assert.equal(languagePagePath('/archives/', 'it', current), '/it/archives/?q=black+temple&kind=machinima&page=2');
});
