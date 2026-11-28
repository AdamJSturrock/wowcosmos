import { copyFile, mkdir, readdir, rm } from 'node:fs/promises';

const project = new URL('../', import.meta.url);
const output = new URL('dist/', project);
await rm(output, { recursive: true, force: true });
await mkdir(new URL('src/', output), { recursive: true });
const assets = await readdir(new URL('src/', project), { withFileTypes: true });
const files = ['index.html', ...assets
  .filter(asset => asset.isFile() && /^[a-z-]+\.(css|js|webp)$/.test(asset.name))
  .map(asset => `src/${asset.name}`)];
await Promise.all(files.map(file => copyFile(new URL(file, project), new URL(file, output))));
