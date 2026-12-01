import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import { bookPath, libraryPath } from '../src/library-paths.js';
import { formatTemplate } from './catalogue-page.js';
import { bookTopics, libraryBooks, libraryCategories } from './library-catalog.js';
import { readerRating } from './library-ratings.js';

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

function structuredLibrary({ book, canonical, name, description, image, imageAlt, origin, locale }) {
  const url = path => new URL(localizePath(path, locale), origin).href;
  const assetUrl = path => new URL(path, origin).href;
  const website = { '@type': 'WebSite', '@id': new URL('/#website', origin).href, url: url('/'), name: 'WoWCosmos' };
  const bookId = canonical + '#book';
  const collectionId = canonical + '#books';
  const imageId = canonical + '#primaryimage';
  const breadcrumbs = [
    { name: 'WoWCosmos', item: url('/') },
    { name: tr(libraryTitle, locale), item: url(libraryPath) },
    ...(book ? [{ name, item: canonical }] : []),
  ];
  const breadcrumb = {
    '@type': 'BreadcrumbList', '@id': canonical + '#breadcrumbs',
    itemListElement: breadcrumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, ...crumb })),
  };
  const page = {
    '@type': book ? 'ItemPage' : 'CollectionPage', '@id': canonical + '#webpage',
    url: canonical, name, description, inLanguage: locale, isPartOf: { '@id': website['@id'] },
    primaryImageOfPage: { '@id': imageId }, breadcrumb: { '@id': breadcrumb['@id'] },
    mainEntity: { '@id': book ? bookId : collectionId },
  };
  const edition = book?.edition;
  const rating = book ? readerRating(book.id) : undefined;
  const listedBooks = libraryCategories.flatMap(category => libraryBooks.filter(entry => entry.category === category));
  const entity = book ? {
    '@type': 'Book', '@id': bookId, url: canonical, name, description, inLanguage: 'en',
    author: book.authors.length ? book.authors.map(author => ({
      '@type': author === 'Blizzard Entertainment' ? 'Organization' : 'Person', name: author,
    })) : undefined,
    publisher: edition.publisher ? { '@type': 'Organization', name: edition.publisher } : undefined,
    datePublished: edition.published,
    isbn: edition.isbn13 || edition.isbn10,
    numberOfPages: edition.pages,
    bookFormat: bookFormats[edition.format] ? `https://schema.org/${bookFormats[edition.format]}` : undefined,
    genre: tr(book.category, locale),
    isPartOf: book.series ? { '@type': 'CreativeWorkSeries', name: tr(book.series, locale) } : undefined,
    aggregateRating: rating?.score && rating?.count ? {
      '@type': 'AggregateRating',
      ratingValue: Number(rating.score.toFixed(1)),
      bestRating: 5,
      worstRating: 1,
      ratingCount: rating.count,
    } : undefined,
    image: book.cover?.panels ? book.cover.panels.map(panel => assetUrl(panel.url))
      : book.cover?.url ? assetUrl(book.cover.url) : undefined,
    citation: book.sourceUrl,
    mainEntityOfPage: { '@id': page['@id'] },
  } : {
    '@type': 'ItemList', '@id': collectionId, name: tr('Physical Warcraft books', locale), numberOfItems: listedBooks.length,
    itemListElement: listedBooks.map((entry, index) => ({
      '@type': 'ListItem', position: index + 1, name: tr(entry.title, locale), url: url(bookPath(entry.id)),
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

function trimMetaDesc(text, maxLen = 158) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  return (cut.slice(0, cut.lastIndexOf(' ')) || cut).replace(/[,;:\s]+$/, '') + '…';
}

export function libraryHead(origin, book, locale = DEFAULT_LOCALE) {
  const basePath = book ? bookPath(book.id) : libraryPath;
  const canonical = new URL(localizePath(basePath, locale), origin).href;
  const name = book ? tr(book.title, locale) : tr(libraryTitle, locale);
  const context = book && !/warcraft/i.test(name) ? ` · ${tr('Warcraft Books', locale)}` : '';
  const title = book
    ? formatTemplate('site.title.page', '{title} · WoWCosmos', { title: `${name}${context}` }, locale)
    : formatTemplate('library.title', `${libraryTitle} · WoWCosmos`, undefined, locale);
  const rawDescription = book
    ? (book.description ? tr(book.description, locale) : formatTemplate('library.book.description', 'Explore the physical edition of {title} in the Warcraft Lore Library.', { title: name }, locale))
    : (locale === DEFAULT_LOCALE ? libraryDescription : formatTemplate('library.description', libraryDescription, undefined, locale));
  const description = trimMetaDesc(rawDescription);
  const image = new URL(libraryCardPath(book), origin).href;
  const imageAlt = book
    ? formatTemplate('library.book.imageAlt', '{title} in the WoWCosmos Warcraft Lore Library', { title: name }, locale)
    : tr('Warcraft Lore Library title beside brass instruments and leatherbound books in a moonlit archive', locale);
  const bookKeywordList = book ? (() => {
    const topic = bookTopics[book.id] || {};
    const topicTerms = [
      ...(topic.characters || []),
      ...(topic.factions || []),
      ...(topic.eras || []),
      ...(topic.collections || []),
    ].map(item => tr(item, locale));
    return [...new Set([
      name,
      ...book.authors,
      book.series ? tr(book.series, locale) : undefined,
      tr(book.category, locale),
      ...topicTerms.slice(0, 6),
      tr('Warcraft Books', locale),
      'World of Warcraft',
      'WoWCosmos',
    ].filter(Boolean))].join(', ');
  })() : formatTemplate(
    'library.keywords',
    'World of Warcraft books, Warcraft novels, Warcraft Chronicle, Warcraft lore library, Warcraft comics, Azeroth reading order, WoWCosmos',
    undefined,
    locale,
  );
  const linkedData = structuredLibrary({ book, canonical, name, description, image, imageAlt, origin, locale });
  const meta = (attribute, key, value) => value ? `  <meta ${attribute}="${key}" content="${escape(value)}">` : '';
  return [
    `  <title>${escape(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'keywords', bookKeywordList),
    `  <link rel="canonical" href="${escape(canonical)}">`,
    ...alternateLinksHtml(basePath, origin),
    meta('property', 'og:type', book ? 'book' : 'website'),
    meta('property', 'og:site_name', 'WoWCosmos'),
    ...ogLocaleMetaHtml(locale),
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
    meta('property', 'book:tag', book?.category ? tr(book.category, locale) : undefined),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', imageAlt),
    `  <script type="application/ld+json">${JSON.stringify(linkedData).replaceAll('<', '\\u003c')}</script>`,
  ].filter(Boolean).join('\n');
}
