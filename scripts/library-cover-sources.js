import { readFileSync } from 'node:fs';
import { escape } from '../src/cartography.js';

// These publisher catalogues supply downloadable cover art for book promotion.
const publisherCoverHosts = new Set(['images.penguinrandomhouse.com', 'd28hgpri8am2if.cloudfront.net']);
const geometry = JSON.parse(readFileSync(new URL('../src/library/cover-geometry.json', import.meta.url), 'utf8'));

export const coverWidths = [256, 512];
export const coverPath = (id, width) => `/covers/${id}-${width}.webp`;
export const coverGeometry = id => geometry[id];

export function originalCoverUrl(book) {
  const source = book?.cover?.panels?.[0]?.thumbnail || book?.cover?.url;
  if (typeof source !== 'string') return undefined;
  if (/^\/src\/[a-z0-9-]+\.webp$/.test(source)) return source;
  try {
    const url = new URL(source);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {
    // A book can have no original image.
  }
}

export function renderCoverFallbackRedirects(books, optimizedCovers) {
  return books.flatMap(book => {
    const original = originalCoverUrl(book);
    if (!original || optimizedCovers.has(book.id)) return [];
    return coverWidths.map(width => `${coverPath(book.id, width)} ${original} 302\n`);
  }).join('');
}

export function downloadableCover(book) {
  if (!book?.cover || book.cover.panels || book.cover.kind === 'product-photo') return undefined;
  if (/^\/src\/[a-z-]+\.webp$/.test(book.cover.url)) return book.cover.url;
  const url = new URL(book.cover.url);
  if (url.protocol === 'https:' && publisherCoverHosts.has(url.hostname)) return url.href;
}

export function renderBookThumbnail(book, optimizedCovers) {
  const media = coverGeometry(book.id);
  const [, , faceWidth, faceHeight] = media?.crop || [0, 0, media?.width || 256, media?.height || 384];
  const optimized = optimizedCovers ? optimizedCovers.has(book.id) : Boolean(downloadableCover(book));
  const src = optimized ? coverPath(book.id, coverWidths[0]) : (book.cover?.panels?.[0]?.thumbnail || book.cover?.url);
  if (!src) return '';
  return `<img src="${escape(src)}" alt="" width="${faceWidth || 256}" height="${faceHeight || 384}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
}
