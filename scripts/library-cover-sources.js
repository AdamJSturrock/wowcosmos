import { readFileSync } from 'node:fs';

// These publisher catalogues supply downloadable cover art for book promotion.
const publisherCoverHosts = new Set(['images.penguinrandomhouse.com', 'd28hgpri8am2if.cloudfront.net']);
const geometry = JSON.parse(readFileSync(new URL('../src/library/cover-geometry.json', import.meta.url), 'utf8'));

export const coverWidths = [256, 512];
export const coverPath = (id, width) => `/covers/${id}-${width}.webp`;
export const coverGeometry = id => geometry[id];

export function downloadableCover(book) {
  if (!book?.cover || book.cover.panels || book.cover.kind === 'product-photo') return undefined;
  if (/^\/src\/[a-z-]+\.webp$/.test(book.cover.url)) return book.cover.url;
  const url = new URL(book.cover.url);
  if (url.protocol === 'https:' && publisherCoverHosts.has(url.hostname)) return url.href;
}
