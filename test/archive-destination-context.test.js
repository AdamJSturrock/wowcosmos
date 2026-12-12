import assert from 'node:assert/strict';
import test from 'node:test';
import { loadLocale, localizePath } from '../src/i18n.js';
import { loreVideos } from '../src/lore-videos.js';
import { booksById } from '../scripts/library-catalog.js';
import { renderLibraryPage } from '../scripts/library-pages.js';
import { renderToursPage, toursById } from '../scripts/tours-page.js';
import { renderVideoWatchPage } from '../scripts/video-watch-page.js';

const origin = 'https://atlas.example';
const blackTemple = '/atlas/retail/black-temple/';
const shadowmoon = '/burning-crusade/outland/shadowmoon-valley/';
const pandaria = '/mists-of-pandaria/pandaria/';

function bookPage(id, locale) {
  return renderLibraryPage(origin, booksById.get(id), undefined, locale);
}

function linkCount(html, path, locale) {
  return html.split(`href="${localizePath(path, locale)}"`).length - 1;
}

test('canonical destinations link back to their exhibit and retain nonduplicated map context', async () => {
  await loadLocale('fr', ['core', 'catalogue']);
  const video = loreVideos.find(video => video.id === 'mUfOIvlC6Eo');
  const tour = toursById.get('raid-black-temple');

  for (const locale of ['en', 'fr']) {
    const destinations = [
      [renderVideoWatchPage(video, origin, locale), 'black-temple', [blackTemple, shadowmoon, '/legion/mardum/']],
      [bookPage('illidan', locale), 'black-temple', [blackTemple, shadowmoon]],
      [bookPage('sylvanas', locale), 'windrunner-sisters', [
        '/atlas/retail/windrunner-spire/', '/burning-crusade/eastern-kingdoms/ghostlands/',
      ]],
      [bookPage('pearl-of-pandaria', locale), 'stories-of-pandaria', [pandaria]],
    ];

    for (const [html, exhibit, mapPaths] of destinations) {
      assert.equal(linkCount(html, `/archives/exhibits/${exhibit}/`, locale), 1, exhibit);
      for (const path of mapPaths) assert.equal(linkCount(html, path, locale), 1, path);
    }

    const tourPage = renderToursPage(origin, tour, locale);
    assert.equal(linkCount(tourPage, '/archives/exhibits/black-temple/', locale), 1);
    assert.ok(linkCount(tourPage, blackTemple, locale) > 0);
  }

  assert.doesNotMatch(bookPage('chronicle-volume-1', 'en'), /href="\/archives\/exhibits\//);
});

test('Archive-related watch and tour pages lead to localized Library editions', async () => {
  const locale = 'fr';
  await loadLocale(locale, ['core', 'catalogue']);
  const illidanVideo = loreVideos.find(video => video.id === 'mUfOIvlC6Eo');
  assert.equal(linkCount(renderVideoWatchPage(illidanVideo, origin, locale), '/library/illidan/', locale), 1);
  const tourPage = renderToursPage(origin, toursById.get('raid-black-temple'), locale);
  assert.ok(linkCount(tourPage, '/library/illidan/', locale) > 0);
  assert.match(tourPage, /class="tour-books-disclosure"/);

  const shaohao = loreVideos.filter(video => video.series === 'The Burdens of Shaohao');
  assert.ok(shaohao.length > 1);
  for (const video of shaohao) {
    const html = renderVideoWatchPage(video, origin, locale);
    assert.equal(linkCount(html, '/library/exploring-azeroth-pandaria/', locale), 1);
  }
  const pearl = bookPage('pearl-of-pandaria', locale);
  for (const video of [shaohao[0], shaohao.at(-1)]) {
    assert.equal(linkCount(renderVideoWatchPage(video, origin, locale), '/library/pearl-of-pandaria/', locale), 1);
    assert.equal(linkCount(pearl, `/videos/${video.id}/`, locale), 1);
  }
  assert.match(pearl, /data-book-amazon-link/);
  assert.match(pearl, /class="book-affiliate-note"/);
});
