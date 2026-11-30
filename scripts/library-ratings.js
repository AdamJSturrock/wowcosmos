import { readFileSync } from 'node:fs';

const load = file => JSON.parse(readFileSync(new URL(`../src/library/${file}.json`, import.meta.url), 'utf8'));
const ratingSources = [
  ['Open Library', load('ratings-open-library')],
  ['Google Books', load('ratings-google-books')],
];

export function readerRating(id) {
  const sources = ratingSources.flatMap(([name, entries]) => {
    const rating = entries[id];
    return rating ? [{ name, ...rating }] : [];
  });
  if (!sources.length) return undefined;
  const count = sources.reduce((sum, source) => sum + source.count, 0);
  const score = sources.reduce((sum, source) => sum + source.score * source.count, 0) / count;
  return { score, count, sources };
}
