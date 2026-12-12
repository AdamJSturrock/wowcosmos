import assert from 'node:assert/strict';
import test from 'node:test';
import { renderEditorialHead } from '../scripts/editorial-seo.js';
import { inspectEditorialPage } from '../scripts/verify-editorial-seo.js';

const origin = 'https://atlas.example';
const basePath = '/archives/example/';
const image = {
  path: '/social/archive-example.png',
  alt: 'An explorer opens a map',
  width: 1200,
  height: 630,
  type: 'image/png',
};

test('editorial metadata agrees across localized canonical, social preview and restored schema', () => {
  const path = '/fr/archives/example/';
  const archive = { '@type': 'CollectionPage', url: origin + '/fr/archives/', name: 'Archives' };
  const video = { '@type': 'VideoObject', name: '</script><script>', thumbnailUrl: origin + image.path };
  const html = '<head>' + renderEditorialHead({
    origin,
    path: basePath,
    title: 'Lieu « A & B »',
    description: 'Ouvrez la carte.',
    image,
    locale: 'fr',
    localized: true,
    keywords: ['carte', 'Azeroth'],
    breadcrumbs: [{ path: '/fr/archives/', name: 'Archives' }, { path, name: 'Exemple' }],
    schema: [video, archive],
  }) + '</head>';
  const inspection = inspectEditorialPage(html, { origin, basePath, locale: 'fr', localized: true });
  assert.deepEqual(inspection.problems, []);
  assert.equal(inspection.image.href, origin + image.path);
  assert.equal(inspection.width, 1200);
  assert.equal(inspection.height, 630);
  assert.equal(inspection.type, 'image/png');
  assert.match(html, /<title>Lieu « A &amp; B »<\/title>/);
  const [, json] = /<script type="application\/ld\+json">([^<]+)<\/script>/.exec(html);
  const { '@graph': graph } = JSON.parse(json);
  assert.equal(graph[0].name, video.name);
  assert.deepEqual(graph[1], archive);
  assert.equal(graph[2].url, origin + path);
  assert.equal(graph[3].itemListElement.at(-1).item, origin + path);
});

test('editorial verification catches metadata conflicts and changes to indexing directives', () => {
  const end = '<link rel="canonical" href="https://atlas.example/other/"></head>';
  const html = '<head>' + renderEditorialHead({
    origin,
    path: basePath,
    title: 'Example',
    description: 'Article about an atlas location.',
    image,
    breadcrumbs: [{ path: '/archives/', name: 'Archive' }, { path: basePath, name: 'Example' }],
    keywords: ['atlas'],
    noindex: true,
  }) + end;
  const problems = inspectEditorialPage(html, { origin, basePath }).problems;
  assert.deepEqual(problems, ['wrong or duplicate canonical URL', 'unexpected indexing directive']);
});
