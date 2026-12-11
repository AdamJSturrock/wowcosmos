import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { booksById, bookTopics, libraryBooks, libraryBookForPath, libraryCategories, placeBooks, placesForBook, renderLibraryIndex } from '../scripts/library-catalog.js';
import { getShelves } from '../src/library-page.js';
import { renderDigitalStorePage } from '../scripts/digital-store-page.js';
import { renderLibraryPage } from '../scripts/library-pages.js';
import { coverGeometry } from '../scripts/library-cover-sources.js';
import { merchandise, renderMerchandisePage } from '../scripts/merchandise-page.js';
import { readerRating } from '../scripts/library-ratings.js';
import { digitalProducts } from '../src/digital-store-data.js';
import { amazonListing, amazonStoreLink, audibleListing, bookPath } from '../src/library-paths.js';
import { bookCitationPath } from '../src/library-links.js';
import { illidanBookUrl } from '../src/lore-sources.js';
import { socialPageForPath } from '../scripts/social-pages.js';

test('each shelf edition has a unique route and ISBN editions have tagged Amazon Global Earning lookups', () => {
  assert.equal(booksById.size, libraryBooks.length);
  for (const book of libraryBooks) {
    assert.match(book.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(libraryCategories.includes(book.category), book.id);
    assert.ok(book.title && book.edition.format && book.sourceUrl, book.id);
    assert.equal(libraryBookForPath(bookPath(book.id)), book);

    const isbn = book.edition.isbn13 || book.edition.isbn10;
    if (isbn) assert.match(isbn, /^(?:[0-9]{13}|[0-9]{9}[0-9X])$/);
    const retailer = amazonListing(book);
    if (isbn) assert.ok(retailer, book.id);
    if (retailer) {
      const listing = new URL(retailer.url);
      assert.equal(listing.hostname, 'www.amazon.com', book.id);
      assert.equal(listing.searchParams.get('tag'), 'wowcosmos-20', book.id);
    }
    if (book.cover) {
      assert.equal(new URL(book.cover.url, 'https://atlas.example/').protocol, 'https:');
      assert.equal(new URL(book.cover.sourceUrl).protocol, 'https:');
    }
  }
  assert.equal(libraryBookForPath('/library/unknown-title/'), undefined);
});

test('all books stay searchable when grouped by an optional topic', () => {
  for (const topic of ['characters', 'factions', 'eras', 'collections']) {
    const books = libraryBooks.map(({ id }) => ({ id, facets: { [topic]: bookTopics[id]?.[topic] || [] } }));
    const shelves = getShelves(books, topic);
    assert.deepEqual(new Set([...shelves.values()].flat()), new Set(books), topic);
    assert.deepEqual(shelves.get('Other books'), books.filter(book => !book.facets[topic].length));
  }
});

test('place-to-book references resolve to catalogue pages and real atlas destinations', () => {
  for (const [place, references] of Object.entries(placeBooks)) {
    assert.equal(new Set(references.map(({ bookId }) => bookId)).size, references.length, place);
    for (const { bookId, note } of references) assert.ok(booksById.has(bookId) && note, `${place}/${bookId}`);
  }
  const illidan = booksById.get('illidan');
  assert.equal(bookCitationPath('William King, Illidan, chapter 14', illidanBookUrl), bookPath(illidan.id));
  assert.equal(bookCitationPath('Warcraft Chronicle, Volume IV', ''), undefined);
  assert.match(renderLibraryIndex(), /"illidan-cemetery-world":\[/);
  assert.ok(placesForBook(illidan).some(({ name }) => name === 'World of cemetery cities'));
  for (const book of libraryBooks) {
    for (const { href } of placesForBook(book)) assert.ok(socialPageForPath(href), href);
  }
});

test('shelf and detail pages render readable content and share URLs without JavaScript', () => {
  const origin = 'https://atlas.example';
  const library = renderLibraryPage(origin);
  assert.match(library, /<link rel="canonical" href="https:\/\/atlas\.example\/library\/">/);
  assert.match(library, /data-library-audible-cta/);
  assert.match(library, /hz\/audible\/mlp\/membership\/premiumplus\?tag=wowcosmos-20/);
  assert.equal([...library.matchAll(/class="library-book"/g)].length, libraryBooks.length);
  const illidan = renderLibraryPage(origin, booksById.get('illidan'));
  assert.match(illidan, /<h1>.*Illidan.*<\/h1>/);
  assert.match(illidan, /Places in this book/);
  assert.match(illidan, /amazon\.com\/s\?.*tag=wowcosmos-20/);
  assert.match(illidan, /data-book-audible-link/);
  assert.match(illidan, /i=audible&amp;tag=wowcosmos-20/);
  assert.match(illidan, /rel="sponsored noopener noreferrer"/);
  assert.match(illidan, /As an Amazon Associate we earn from qualifying purchases\./);
  assert.doesNotMatch(illidan, /cover-credit|Cover source|Cover from Open Library/);
  assert.equal(audibleListing(booksById.get('chronicle-volume-1')), undefined);
  assert.equal(audibleListing(booksById.get('bonds-of-brotherhood')), undefined);
  const collection = renderLibraryPage(origin, booksById.get('exploring-azeroth-complete-collection'));
  assert.match(collection, /<p class="cover-caption">Box set front · AI reconstruction<\/p>/);
});

test('book and library pages describe their visible content and unique social cards', () => {
  const origin = 'https://atlas.example';
  const parseGraph = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];

  const home = renderLibraryPage(origin);
  const graph = parseGraph(home);
  assert.ok(graph.some(node => node['@type'] === 'CollectionPage'));
  assert.equal(graph.find(node => node['@type'] === 'ItemList').numberOfItems, libraryBooks.length);
  assert.match(home, /https:\/\/atlas\.example\/social\/library\/bookshelf\.jpg/);

  const illidan = booksById.get('illidan');
  const page = renderLibraryPage(origin, illidan);
  const book = parseGraph(page).find(node => node['@type'] === 'Book');
  assert.equal(book.isbn, illidan.edition.isbn13);
  assert.equal(book.author[0].name, 'William King');
  assert.equal(book.numberOfPages, illidan.edition.pages);
  assert.equal(book.offers, undefined);
  assert.match(page, /https:\/\/atlas\.example\/social\/library\/illidan\.jpg/);
  assert.equal(parseGraph(page).find(node => node['@type'] === 'BreadcrumbList').itemListElement.length, 3);

  assert.match(renderLibraryPage(origin, booksById.get('chronicle-volume-1')), /data-preview-provider="pdf"/);
  assert.match(renderLibraryPage(origin, booksById.get('chronicle-volume-4')), /data-preview-provider="google"/);
});

test('source ratings render on the detail page and leave unrated editions without stars', () => {
  const origin = 'https://atlas.example';
  const illidan = booksById.get('illidan');
  const rating = readerRating(illidan.id);
  assert.ok(rating.count > 0);
  for (const book of libraryBooks) {
    const result = readerRating(book.id);
    if (!result) continue;
    assert.ok(result.score >= 1 && result.score <= 5, book.id);
    assert.equal(result.count, result.sources.reduce((total, source) => total + source.count, 0));
    assert.ok(result.sources.every(source => source.count > 0 && new URL(source.url).protocol === 'https:'));
  }
  const rated = renderLibraryPage(origin, illidan);
  assert.match(rated, /class="book-rating-stars"/);
  assert.match(rated, /Open Library/);
  assert.match(rated, /"aggregateRating":\{"@type":"AggregateRating"/);
  assert.match(rated, /<meta name="keywords" content="[^"]*Illidan/);
  assert.match(rated, /href="\/library\/\?group=[^"]+" rel="nofollow"/);
  const unrated = renderLibraryPage(origin, booksById.get('elegy-and-a-good-war'));
  assert.match(unrated, /No reader ratings available/);
  assert.doesNotMatch(unrated, /"aggregateRating"/);
});

test('cover sizes are reserved and only shelf images load lazily on the library landing page', () => {
  const origin = 'https://atlas.example';
  const home = renderLibraryPage(origin);
  const imageTags = selector => [...home.split(selector)[1].matchAll(/<img [^>]+>/g)].map(([tag]) => tag);
  const featured = imageTags('aria-label="Featured books">').slice(0, 3);
  const shelf = imageTags('class="library-shelves">');
  assert.ok(featured.every(tag => tag.includes('loading="eager"')));
  assert.equal(featured.filter(tag => tag.includes('fetchpriority="high"')).length, 1);
  assert.ok(shelf.every(tag => tag.includes('loading="lazy"') && /width="\d+" height="\d+"/.test(tag)));
  assert.match(home, /\/covers\/illidan-256\.webp 256w, \/covers\/illidan-512\.webp 512w/);
  assert.ok(coverGeometry('dungeons-and-dragons-world-of-warcraft').crop);
  const dnd = renderLibraryPage(origin, booksById.get('dungeons-and-dragons-world-of-warcraft'));
  assert.match(dnd, /--image-width:143\./);
  const pair = renderLibraryPage(origin, booksById.get('elegy-and-a-good-war'));
  assert.match(pair, /alt="Elegy cover"/);
  assert.match(pair, /alt="A Good War cover"/);
  assert.match(pair, /battle-for-azeroth-collectors-edition\.webp/);
});

test('merchandise has sourced products and tagged Amazon Global Earning links without static prices', () => {
  assert.equal(new Set(merchandise.map(item => item.id)).size, merchandise.length);
  for (const item of merchandise) {
    assert.equal(new URL(item.sourceUrl).protocol, 'https:');
    assert.ok(item.image && new URL(item.image).protocol === 'https:', `${item.id} has an HTTPS product image`);
    const { url } = amazonStoreLink(item.amazonUrl, item.amazonQuery);
    const listing = new URL(url);
    assert.equal(listing.hostname, 'www.amazon.com');
    assert.equal(listing.searchParams.get('tag'), 'wowcosmos-20');
  }
  const page = renderMerchandisePage('https://atlas.example');
  assert.match(page, /rel="canonical" href="https:\/\/atlas\.example\/merchandise\/"/);
  assert.match(page, /<meta property="og:image" content="https:\/\/atlas\.example\/social\/merchandise\.png">/);
  assert.match(page, /<meta name="keywords" content="/);
  assert.match(page, /"@type":"BreadcrumbList"/);
  assert.match(page, /As an Amazon Associate we earn from qualifying purchases\./);
  assert.match(page, /rel="sponsored noopener noreferrer"/);
  assert.doesNotMatch(page, /merch-price-badge/);
  assert.equal([...page.matchAll(/class="merch-card"/g)].length, merchandise.length);
});

test('digital store and shop banners have local WebP artwork and optimized card images', () => {
  assert.ok(existsSync(new URL('../src/store-merchandise-banner.webp', import.meta.url)));
  assert.ok(existsSync(new URL('../src/store-digital-banner.webp', import.meta.url)));
  assert.equal(new Set(digitalProducts.map(item => item.id)).size, digitalProducts.length);
  for (const item of digitalProducts) {
    assert.match(item.image, /^\/src\/digital\/[a-z0-9-]+\.webp$/);
    assert.ok(existsSync(new URL(`..${item.image}`, import.meta.url)), `${item.id} artwork exists`);
  }
  const page = renderDigitalStorePage('https://atlas.example');
  const cardImages = [...page.matchAll(/<a class="digital-card-media"[^>]*>\s*(<img [^>]+>)/g)].map(([, img]) => img);
  assert.equal(cardImages.length, digitalProducts.length);
  assert.ok(cardImages.every(tag => /width="640" height="360"/.test(tag)));
  assert.equal(cardImages.filter(tag => tag.includes('fetchpriority="high"')).length, 1);
  assert.ok(cardImages[0].includes('loading="eager"') && cardImages[0].includes('fetchpriority="high"'));
  assert.ok(cardImages.slice(3).every(tag => tag.includes('loading="lazy"') && !tag.includes('fetchpriority=')));
});
