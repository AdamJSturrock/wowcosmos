import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { renderSocialCard } from './render-social-card.js';
import { siteDiscovery } from './site-discovery.js';
import { productionOrigin, renderSocialPage, socialCards } from './social-pages.js';
import { socialEntries, socialPath } from '../src/social-catalog.js';

const project = new URL('../', import.meta.url);
const output = new URL('dist/', project);
const origin = new URL(process.env.SITE_ORIGIN || productionOrigin).origin;
const template = await readFile(new URL('index.html', project), 'utf8');

await rm(output, { recursive: true, force: true });
await Promise.all(['src/', 'brand/', 'social/'].map(folder => mkdir(new URL(folder, output), { recursive: true })));
const sources = await readdir(new URL('src/', project), { withFileTypes: true });
const brand = await readdir(new URL('brand/', project), { withFileTypes: true });
const files = [
  ...sources.filter(asset => asset.isFile() && /^[a-z-]+\.(css|js|mp3|webp)$/.test(asset.name))
    .map(asset => `src/${asset.name}`),
  ...brand.filter(asset => asset.isFile()).map(asset => `brand/${asset.name}`),
];
await Promise.all(files.map(file => copyFile(new URL(file, project), new URL(file, output))));
await copyFile(new URL('brand/favicon.ico', project), new URL('favicon.ico', output));
await Promise.all([...siteDiscovery].map(([path, { render }]) =>
  writeFile(new URL(path.slice(1), output), render(origin))));

const entries = socialEntries();
for (const entry of entries) {
  const directory = new URL(socialPath(entry).slice(1), output);
  if (entry.hash) await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), renderSocialPage(template, entry, origin));
}

const cards = [...socialCards()];
const pending = cards.values();
await Promise.all(Array.from({ length: 4 }, async () => {
  for (const [path, entry] of pending) {
    const buffer = await renderSocialCard(entry, project);
    await writeFile(new URL(path.slice(1), output), buffer);
  }
}));
console.log(`Built ${entries.length} atlas pages and ${cards.length} social preview images.`);
