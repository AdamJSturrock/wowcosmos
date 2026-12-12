import assert from 'node:assert/strict';
import test from 'node:test';
import { renderSearchPage } from '../scripts/search-page.js';
import { renderSiteHeader } from '../scripts/site-nav.js';
import { siteDiscovery } from '../scripts/site-discovery.js';
import { orderResults, prepareSearchIndex, readSearchState, searchHref, searchIndex } from '../src/site-search.js';

const entries = [
  { url: '/tours/silvermoon/', type: 'tour', title: 'The City of Silvermoon', description: 'Explore Silvermoon City.', date: '2025-09-27' },
  { url: '/midnight/silvermoon/', type: 'atlas', title: 'Silvermoon City', date: '2026-02-10' },
  { url: '/guides/karesh/', type: 'guide', title: 'K’aresh' },
  { url: '/midnight/icc/', type: 'atlas', title: 'Icecrown Citadel' },
  { url: '/items/reins/', type: 'item', title: 'Invincible’s Reins' },
  { url: '/items/reins/', type: 'item', title: 'Invincibles Reins' },
  { url: '//other.com/reins/', type: 'item', title: 'Invincible’s Reins' },
];
const index = prepareSearchIndex(entries);
const titles = query => searchIndex(index, query).results.map(result => result.title);

test('search ranks exact titles first and folds accents, punctuation, aliases and typos', () => {
  assert.deepEqual(titles('silvermoon city'), ['Silvermoon City', 'The City of Silvermoon']);
  assert.deepEqual(titles('Káresh'), ['K’aresh']);
  assert.deepEqual(titles('icc'), ['Icecrown Citadel']);
  assert.deepEqual(titles('invincibles reins'), ['Invincible’s Reins']);
  assert.equal(searchIndex(index, 'Silvrmoon').correction, 'Silvermoon');
  assert.deepEqual(titles('Silvrmoon'), ['Silvermoon City', 'The City of Silvermoon']);
  assert.equal(searchIndex(index, 'Silvrmoon City').correction, 'Silvermoon City');
  assert.deepEqual(titles('zqxkj'), []);
});

test('the English route name helps find the corresponding translated atlas page', () => {
  const french = prepareSearchIndex([
    { url: '/fr/wrath/icecrown/', title: 'La Couronne de glace', type: 'atlas' },
    { url: '/fr/gallery/?q=Icecrown+Gunship', title: 'Icecrown Gunship', type: 'gallery' },
  ]);
  assert.equal(searchIndex(french, 'Icecrown').results[0].title, 'La Couronne de glace');
});

test('search state validates parameters, generates share links and sorts stably', () => {
  assert.deepEqual(readSearchState(new URLSearchParams('q=%20test++name&type=bad&sort=bad&page=-1')), {
    query: 'test name', type: '', sort: 'relevance', page: 1,
  });
  const state = { query: 'K’aresh', type: 'guide', sort: 'az', page: 4 };
  const href = searchHref('/fr/search/', state);
  assert.deepEqual(readSearchState(new URL(href, 'https://wowcosmos.com').searchParams), state);
  assert.deepEqual(orderResults(entries.slice(0, 3), 'recent', 'en').map(result => result.title),
    ['Silvermoon City', 'The City of Silvermoon', 'K’aresh']);
});

test('all pages link to localized search and internal search stays outside the sitemap', () => {
  assert.match(renderSiteHeader({ locale: 'fr' }), /data-site-search href="\/fr\/search\//);
  const html = renderSearchPage('fr');
  assert.match(html, /<meta name="robots" content="noindex, follow">/);
  assert.match(html, /rel="canonical" href="https:\/\/wowcosmos\.com\/fr\/search\/"/);
  assert.match(html, /<form class="search-form"[^>]+action="\/fr\/search\/"/);
  assert.doesNotMatch(siteDiscovery.get('/sitemap-fr.xml').render('https://wowcosmos.com'), /\/fr\/search\//);
});
