import { readFileSync } from 'node:fs';
import { editions } from '../src/editions.js';
import { expansionAt } from '../src/expansion-timeline.js';
import { atlasPath, socialDestination, socialPath } from '../src/social-catalog.js';
import { bookPath, libraryPath } from '../src/library-paths.js';

const readData = name => JSON.parse(readFileSync(new URL(`../src/library/${name}.json`, import.meta.url), 'utf8'));

export const libraryCategories = ['Novel', 'Lore & history', 'World guide', 'Comics & manga', 'Anthology', 'Film', 'Tabletop'];
export const libraryCategoryLabels = {
  Novel: 'Novels',
  Anthology: 'Anthologies',
  Film: 'Film universe',
};

export const libraryBooks = ['novels', 'reference', 'comics', 'tabletop']
  .flatMap(readData)
  .sort((a, b) => a.title.localeCompare(b.title, 'en'));
export const booksById = new Map(libraryBooks.map(book => [book.id, book]));
export const placeBooks = readData('place-books');
export const bookTopics = readData('book-topics');
export const bookPreviews = readData('previews');
export const libraryPaths = [libraryPath, ...libraryBooks.map(book => bookPath(book.id))];
export const libraryIndexPath = '/src/library-index.js';

export function libraryBookForPath(path) {
  const book = /^\/library\/([a-z0-9-]+)\/?$/.exec(path);
  return book && booksById.get(book[1]);
}

export const placeBookIndex = Object.fromEntries(Object.entries(placeBooks).map(([place, entries]) => [
  place, entries.map(({ bookId, note }) => ({ id: bookId, title: booksById.get(bookId).title, note })),
]));

export function renderLibraryIndex() {
  return `export default ${JSON.stringify(placeBookIndex)};\n`;
}

function atlasDestination(id) {
  const expansion = expansionAt('retail');
  const catalog = editions.retail;
  const zone = catalog.zoneById.get(id);
  const hash = id === 'worlds' ? '#retail/worlds'
    : id === 'azeroth' ? '#retail/world'
    : catalog.regionById.has(id) ? atlasPath('region', id, 'retail', expansion)
    : zone ? atlasPath(zone.kind === 'capital' ? 'city' : 'zone', id, 'retail', expansion)
    : ['white-lady', 'blue-child'].includes(id) ? `#retail/worlds/moon/${id}`
    : `#retail/worlds/world/${id}`;
  const entry = socialDestination(hash);
  if (entry.hash === hash) return { name: entry.title, href: socialPath(entry) };
}

export function placesForBook(book) {
  return Object.entries(placeBooks).flatMap(([id, references]) => {
    const reference = references.find(({ bookId }) => book.id === bookId);
    const destination = reference && atlasDestination(id);
    return destination ? [{ ...destination, ...reference }] : [];
  }).sort((a, b) => a.name.localeCompare(b.name, 'en'));
}
