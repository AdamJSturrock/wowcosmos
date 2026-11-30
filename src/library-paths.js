export const libraryPath = '/library/';
export const videosPath = '/videos/';
export const merchandisePath = '/merchandise/';
export const bookPath = id => libraryPath + id + '/';

export function amazonStoreLink(amazonUrl, query) {
  if (amazonUrl) return { url: amazonUrl, label: 'View on Amazon UK' };
  if (!query) return undefined;
  const url = new URL('https://www.amazon.co.uk/s');
  url.searchParams.set('k', query);
  return { url: url.href, label: 'Find on Amazon UK' };
}

export function amazonListing(book) {
  const { amazonUrl, isbn13, isbn10 } = book.edition;
  return amazonStoreLink(amazonUrl, isbn13 || isbn10);
}
