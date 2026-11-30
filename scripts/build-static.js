import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { libraryBooks, libraryIndexPath, renderLibraryIndex } from './library-catalog.js';
import { libraryCardPath, libraryCards } from './library-metadata.js';
import { renderLibraryPage } from './library-pages.js';
import { coverPath, coverWidths, downloadableCover } from './library-cover-sources.js';
import { renderCoverVariants } from './library-cover-images.js';
import { renderMerchandisePage } from './merchandise-page.js';
import { renderVideosPage } from './videos-page.js';
import { bookPath, libraryPath, merchandisePath, videosPath } from '../src/library-paths.js';
import { policyPages, renderPolicyPage } from './policy-pages.js';
import { renderLibraryCard, renderSocialCard } from './render-social-card.js';
import { siteDiscovery } from './site-discovery.js';
import { legacyAtlasPaths, productionOrigin, renderSocialPage, socialCards } from './social-pages.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import { atlasRedirectManifest } from '../server/atlas-redirect.js';

const project = new URL('../', import.meta.url);
const output = new URL('dist/', project);
const origin = new URL(process.env.SITE_ORIGIN || productionOrigin).origin;
const template = await readFile(new URL('index.html', project), 'utf8');

await rm(output, { recursive: true, force: true });
await Promise.all(['src/', 'src/audio-tours/', 'brand/', 'social/library/', 'covers/', 'videos/', 'merchandise/'].map(folder => mkdir(new URL(folder, output), { recursive: true })));
const sources = await readdir(new URL('src/', project), { withFileTypes: true });
const audioTourFiles = await readdir(new URL('src/audio-tours/', project), { withFileTypes: true }).catch(() => []);
const brand = await readdir(new URL('brand/', project), { withFileTypes: true });
const files = [
  ...sources.filter(asset => asset.isFile() && /^[a-z-]+\.(css|js|mp3|webp)$/.test(asset.name))
    .map(asset => `src/${asset.name}`),
  ...audioTourFiles.filter(asset => asset.isFile() && /^[a-z0-9-]+\.mp3$/.test(asset.name))
    .map(asset => `src/audio-tours/${asset.name}`),
  ...brand.filter(asset => asset.isFile()).map(asset => `brand/${asset.name}`),
];
await Promise.all(files.map(file => copyFile(new URL(file, project), new URL(file, output))));
await copyFile(new URL('brand/favicon.ico', project), new URL('favicon.ico', output));
await Promise.all([...siteDiscovery].map(([path, { render }]) =>
  writeFile(new URL(path.slice(1), output), render(origin))));

for (const path of policyPages.keys()) {
  const directory = new URL(path.slice(1), output);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), renderPolicyPage(path, origin));
}

await Promise.all([
  writeFile(new URL(libraryIndexPath.slice(1), output), renderLibraryIndex()),
  writeFile(new URL(atlasRedirectManifest.slice(1), output), JSON.stringify(legacyAtlasPaths)),
  writeFile(new URL(merchandisePath.slice(1) + 'index.html', output), renderMerchandisePage(origin)),
  writeFile(new URL(videosPath.slice(1) + 'index.html', output), renderVideosPage(origin)),
  writeFile(new URL('_headers', output), '/covers/*\n  Cache-Control: public, max-age=86400\n'),
]);
const covers = libraryBooks.filter(downloadableCover).values();
const optimizedCovers = new Set();
await Promise.all(Array.from({ length: 6 }, async () => {
  for (const book of covers) {
    const variants = await renderCoverVariants(book, coverWidths).catch(() => undefined);
    if (!variants) {
      console.warn(`Using source image for ${book.id}`);
      continue;
    }
    await Promise.all(coverWidths.map((width, index) =>
      writeFile(new URL(coverPath(book.id, width).slice(1), output), variants[index])));
    optimizedCovers.add(book.id);
  }
}));
await Promise.all([undefined, ...libraryBooks].map(async book => {
  const directory = new URL((book ? bookPath(book.id) : libraryPath).slice(1), output);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), renderLibraryPage(origin, book, optimizedCovers));
}));

const entries = canonicalSocialEntries();
for (const entry of entries) {
  const directory = new URL(socialPath(entry).slice(1), output);
  if (entry.hash) await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), renderSocialPage(template, entry, origin));
}

const cards = [...socialCards()];
const pending = [
  ...cards.map(([path, entry]) => [path, entry, renderSocialCard]),
  ...libraryCards.map(book => [libraryCardPath(book), book, renderLibraryCard]),
].values();
await Promise.all(Array.from({ length: 4 }, async () => {
  for (const [path, entry, render] of pending) {
    const buffer = await render(entry, project);
    await writeFile(new URL(path.slice(1), output), buffer);
  }
}));
console.log(`Built ${entries.length} atlas pages, ${libraryCards.length} library pages, ${cards.length + libraryCards.length} social preview images, and ${optimizedCovers.size} responsive book covers.`);
