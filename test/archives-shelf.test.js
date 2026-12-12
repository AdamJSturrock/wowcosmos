import assert from 'node:assert/strict';
import test from 'node:test';
import { archiveCollectionPath, archiveDestinationPath, archiveWorks, archiveWorksForCollection } from '../src/archives-catalog.js';
import { loadLocale } from '../src/i18n.js';
import { renderArchivesShelf } from '../scripts/archives-shelf.js';
import { renderCommunityPage } from '../scripts/community-page.js';
import { renderLibraryPage } from '../scripts/library-pages.js';
import { communityCreators } from '../src/community-data.js';
import { archiveWorkThumbnail } from '../src/archive-work-thumbnail.js';

const site = 'https://atlas.example';

test('machinima use distinct film thumbnails on the video shelf', () => {
  const works = archiveWorksForCollection('machinima');
  const images = works.map(archiveWorkThumbnail);
  assert.ok(images.length > 0);
  assert.equal(new Set(images).size, images.length);
  for (const image of images) assert.match(image, /^https:\/\/i\.ytimg\.com\/vi\/[A-Za-z0-9_-]{11}\/hqdefault\.jpg$/);
  const shelf = renderArchivesShelf('machinima');
  assert.equal((shelf.match(/loading="lazy" decoding="async"/g) || []).length, Math.min(3, works.length));
  assert.ok(images.some(image => shelf.includes(image)));
});

test('the Library links to available digital comics in the current language', async () => {
  const locale = 'fr';
  await loadLocale(locale, ['core', 'catalogue']);
  const html = renderLibraryPage(site, undefined, undefined, locale);
  const works = archiveWorksForCollection('comics');
  const readable = works.filter(work => work.destinations.some(({ type }) => type === 'read' || type === 'watch'));
  const shelf = renderArchivesShelf('comics', locale);
  if (!readable.length) {
    assert.equal(shelf, '');
    assert.doesNotMatch(html, /id="archives-comics"/);
    return;
  }
  assert.ok(html.includes(shelf));
  assert.match(shelf, /aria-labelledby="archives-comics-title"/);
  assert.match(shelf, /Bandes dessinées numériques/);
  assert.ok(shelf.includes(`href="${archiveCollectionPath('comics', locale)}"`));
  const cards = [...shelf.matchAll(/class="archives-shelf-work" href="([^"]+)"/g)].map(([, href]) => href);
  assert.equal(cards.length, Math.min(3, readable.length));
  for (const href of cards) assert.ok(readable.some(work => archiveDestinationPath(work, locale) === href), href);
});

test('Community links to Archives highlights and to works from existing creator profiles', () => {
  const html = renderCommunityPage(site, 'en');
  const shelf = renderArchivesShelf('community', 'en');
  if (archiveWorksForCollection('community').length) {
    assert.ok(shelf.includes(`href="${archiveCollectionPath('community', 'en')}"`));
    assert.ok(html.includes(shelf));
  } else {
    assert.equal(shelf, '');
    assert.doesNotMatch(html, /id="archives-community"/);
  }
  for (const creator of communityCreators) {
    const anchor = `id="creator-${creator.id}"`;
    assert.ok(html.includes(anchor), anchor);
    const works = archiveWorks.filter(work => work.creatorId === creator.id).slice(0, 2);
    const profile = html.split(anchor)[1].split('</article>')[0];
    for (const work of works) assert.ok(profile.includes(`href="${archiveDestinationPath(work, 'en')}"`), work.id);
  }
});
