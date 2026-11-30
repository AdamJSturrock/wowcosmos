import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { coverGeometry, downloadableCover } from './library-cover-sources.js';

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(6500) });
  if (!response.ok || Number(response.headers.get('content-length')) > 10_000_000) return undefined;
  return Buffer.from(await response.arrayBuffer());
}

export async function loadCoverImage(book) {
  const url = downloadableCover(book);
  if (!url) return undefined;
  const bytes = url.startsWith('/') ? await readFile(new URL('..' + url, import.meta.url)) : await download(url);
  if (!bytes) return undefined;
  if (bytes.length > 10_000_000 || bytes.length === 13721) return undefined;

  const image = sharp(bytes, { limitInputPixels: 20_000_000 }).autoOrient();
  const media = coverGeometry(book.id);
  const dimensions = (await image.metadata()).autoOrient;
  if (media?.crop && media.width === dimensions?.width && media.height === dimensions?.height) {
    const [left, top, width, height] = media.crop;
    image.extract({ left, top, width, height });
  }
  return image;
}

export async function renderCoverVariants(book, widths) {
  const image = await loadCoverImage(book);
  if (!image) return undefined;
  return Promise.all(widths.map(width => image.clone().resize({ width }).webp({ quality: 83 }).toBuffer()));
}
