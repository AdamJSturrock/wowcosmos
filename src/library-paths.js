export const libraryPath = '/library/';
export const bookPath = id => libraryPath + id + '/';

export function amazonListing(book) {
  const { amazonUrl, isbn13, isbn10 } = book.edition;
  if (amazonUrl) return { url: amazonUrl, label: 'View on Amazon UK' };
  if (!isbn13 && !isbn10) return undefined;
  const url = new URL('https://www.amazon.co.uk/s');
  url.searchParams.set('k', isbn13 || isbn10);
  return { url: url.href, label: 'Find on Amazon UK' };
}
