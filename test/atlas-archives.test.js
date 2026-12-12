import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { renderSocialPage } from '../scripts/social-pages.js';
import { socialDestination } from '../src/social-catalog.js';
import { atlasArchiveShelf, renderAtlasArchiveShelf } from '../src/atlas-archives.js';

const archiveDestinationPath = ({ id }, locale) => `${locale === 'en' ? '' : '/' + locale}/archives/${id}/`;

test('the place archive shelf uses era-aware matches and local links with visible editorial origin', () => {
  let lookup;
  const catalog = {
    archivesPath: '/archives/',
    archiveDestinationPath,
    archiveWorksForPlace(placeId, options) {
      lookup = { placeId, ...options };
      return [
        { id: 'raid-retelling', title: 'Raid & Ruin', kind: 'machinima', origin: 'fan' },
        { id: 'raid-comic', title: 'At the Gates', kind: 'comic', origin: 'official' },
      ];
    },
  };
  const html = atlasArchiveShelf(catalog, 'naxxramas', { edition: 'classic', expansion: 'classic', locale: 'en' });
  assert.deepEqual(lookup, { placeId: 'naxxramas', edition: 'classic', expansion: 'classic', limit: 3 });
  assert.match(html, /href="\/archives\/raid-retelling\/"/);
  assert.match(html, /Raid &amp; Ruin/);
  assert.match(html, /Fan creation/);
  assert.match(html, /Official/);
  const spanishHtml = atlasArchiveShelf(catalog, 'naxxramas', { locale: 'es' });
  assert.match(spanishHtml, /href="\/es\/archives\/"[^>]*>/);
  assert.match(spanishHtml, /href="\/es\/archives\/raid-comic\/"[^>]*>/);
});

test('the place archive shelf renders nothing for locations without works', () => {
  assert.equal(atlasArchiveShelf({ archiveWorksForPlace: () => [] }, 'unmatched-place'), '');
});


test('deep-linked place pages publish the shelf and localize the Atlas navigation', async () => {
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const location = socialDestination('#retail/black-temple');
  const html = renderSocialPage(template, location, 'https://example.test', 'es');
  assert.match(html, /id="atlas-overflow"[\s\S]*?<a href="\/es\/archives\/">/);
  assert.match(html, /atlas-lore-index-article[\s\S]*?class="atlas-archive-shelf"/);
  assert.match(html, /href="\/es\/videos\/mUfOIvlC6Eo\/"/);
});

test('the interactive shelf follows the latest place selection', async () => {
  const container = {
    innerHTML: '',
    hidden: true,
    replaceChildren() { this.innerHTML = ''; },
  };
  const previous = renderAtlasArchiveShelf(container, 'black-temple', { locale: 'fr' });
  const latest = renderAtlasArchiveShelf(container, 'unmatched-place', { locale: 'fr' });
  await Promise.all([previous, latest]);
  assert.equal(container.hidden, true);
  assert.equal(container.innerHTML, '');

  await renderAtlasArchiveShelf(container, 'black-temple', { locale: 'fr' });
  assert.equal(container.hidden, false);
  assert.match(container.innerHTML, /href="\/fr\/videos\/mUfOIvlC6Eo\/"/);
});
