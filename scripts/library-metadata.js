import { escape } from '../src/cartography.js';
import { bookPath, libraryPath } from '../src/library-paths.js';
import { libraryBooks, libraryCategories } from './library-catalog.js';

export const libraryTitle = 'Warcraft Lore Library';
const libraryDescription = 'Explore physical Warcraft books, from novels and comics to Chronicle and world guides. Find reading previews and see where each story connects to the atlas.';
export const libraryCards = [undefined, ...libraryBooks];
export const libraryCardPath = book => `/social/library/${book?.id || 'bookshelf'}.jpg`;
export const libraryCardForPath = new Map(libraryCards.map(book => [libraryCardPath(book), book || null]));
const bookFormats = {
  Hardcover: 'Hardcover',
  Paperback: 'Paperback',
  'Mass market paperback': 'Paperback',
};

function structuredLibrary({ book, canonical, name, description, image, imageAlt, origin }) {
  const url = path => new URL(path, origin).href;
  const website = { '@type': 'WebSite', '@id': url('/#website'), url: url('/'), name: 'WoWCosmos' };
  const bookId = canonical + '#book';
  const collectionId = canonical + '#books';
  const imageId = canonical + '#primaryimage';
  const breadcrumbs = [
    { name: 'WoWCosmos', item: url('/') },
    { name: libraryTitle, item: url(libraryPath) },
    ...(book ? [{ name: book.title, item: canonical }] : []),
  ];
  const breadcrumb = {
    '@type': 'BreadcrumbList', '@id': canonical + '#breadcrumbs',
    itemListElement: breadcrumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, ...crumb })),
  };
  const page = {
    '@type': book ? 'ItemPage' : 'CollectionPage', '@id': canonical + '#webpage',
    url: canonical, name, description, inLanguage: 'en', isPartOf: { '@id': website['@id'] },
    primaryImageOfPage: { '@id': imageId }, breadcrumb: { '@id': breadcrumb['@id'] },
    mainEntity: { '@id': book ? bookId : collectionId },
  };
  const edition = book?.edition;
  const listedBooks = libraryCategories.flatMap(category => libraryBooks.filter(entry => entry.category === category));
  const entity = book ? {
    '@type': 'Book', '@id': bookId, url: canonical, name: book.title, description: book.description, inLanguage: 'en',
    author: book.authors.length ? book.authors.map(name => ({
      '@type': name === 'Blizzard Entertainment' ? 'Organization' : 'Person', name,
    })) : undefined,
    publisher: edition.publisher ? { '@type': 'Organization', name: edition.publisher } : undefined,
    datePublished: edition.published,
    isbn: edition.isbn13 || edition.isbn10,
    numberOfPages: edition.pages,
    bookFormat: bookFormats[edition.format] ? `https://schema.org/${bookFormats[edition.format]}` : undefined,
    genre: book.category,
    isPartOf: book.series ? { '@type': 'CreativeWorkSeries', name: book.series } : undefined,
    image: book.cover?.panels ? book.cover.panels.map(panel => url(panel.url))
      : book.cover?.url ? url(book.cover.url) : undefined,
    citation: book.sourceUrl,
    mainEntityOfPage: { '@id': page['@id'] },
  } : {
    '@type': 'ItemList', '@id': collectionId, name: 'Physical Warcraft books', numberOfItems: listedBooks.length,
    itemListElement: listedBooks.map((entry, index) => ({
      '@type': 'ListItem', position: index + 1, name: entry.title, url: url(bookPath(entry.id)),
    })),
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      website, page, breadcrumb,
      { '@type': 'ImageObject', '@id': imageId, url: image, contentUrl: image, width: 1200, height: 630, caption: imageAlt },
      entity,
    ],
  };
}

export function libraryHead(origin, book) {
  const canonical = new URL(book ? bookPath(book.id) : libraryPath, origin).href;
  const name = book?.title || libraryTitle;
  const context = book && !/warcraft/i.test(name) ? ' · Warcraft Books' : '';
  const title = `${name}${context} · WoWCosmos`;
  const description = book?.description || (book ? `Explore the physical edition of ${book.title} in the Warcraft Lore Library.` : libraryDescription);
  const image = new URL(libraryCardPath(book), origin).href;
  const imageAlt = book ? `${book.title} in the WoWCosmos Warcraft Lore Library` : 'Warcraft Lore Library title beside brass instruments and leatherbound books in a moonlit archive';
  const linkedData = structuredLibrary({ book, canonical, name, description, image, imageAlt, origin });
  const meta = (attribute, key, value) => value ? `  <meta ${attribute}="${key}" content="${escape(value)}">` : '';
  return [
    `  <title>${escape(title)}</title>`,
    meta('name', 'description', description),
    `  <link rel="canonical" href="${escape(canonical)}">`,
    meta('property', 'og:type', book ? 'book' : 'website'),
    meta('property', 'og:site_name', 'WoWCosmos'),
    meta('property', 'og:locale', 'en_GB'),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', canonical),
    meta('property', 'og:image', image),
    meta('property', 'og:image:type', 'image/jpeg'),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', imageAlt),
    meta('property', 'book:isbn', book?.edition.isbn13 || book?.edition.isbn10),
    meta('property', 'book:release_date', book?.edition.published),
    meta('property', 'book:tag', book?.category),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', imageAlt),
    `  <script type="application/ld+json">${JSON.stringify(linkedData).replaceAll('<', '\\u003c')}</script>`,
  ].filter(Boolean).join('\n');
}
