import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { retailRegions, retailZones } from './src/retail-maps.js';
import { earlierBrokenIsles } from './src/offworld-chart.js';

const root = new URL('./', import.meta.url);
const contentTypes = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  webp: 'image/webp',
};
const port = Number(process.env.PORT ?? 4173);
const publishedTiles = new Set([...retailRegions, ...retailZones]
  .map(place => place.image).filter(url => url?.startsWith('https://gearhunter.net/assets/maps/')));
publishedTiles.add(earlierBrokenIsles);
const imageTypes = new Set(['image/webp', 'image/jpeg', 'image/png']);

async function sendPublishedTile(url, response) {
  if (!publishedTiles.has(url)) {
    response.writeHead(404).end('Unknown atlas map');
    return;
  }
  try {
    const source = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12000) });
    const type = source.headers.get('content-type')?.split(';')[0];
    if (!source.ok || !imageTypes.has(type)) throw new Error('Map host unavailable');
    const artwork = Buffer.from(await source.arrayBuffer());
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' }).end(artwork);
  } catch {
    response.writeHead(502).end('Map host unavailable');
  }
}

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const path = url.pathname;
  if (path === '/published-map') {
    await sendPublishedTile(url.searchParams.get('source'), response);
    return;
  }
  const file = path === '/' ? 'index.html' : path.slice(1);
  const extension = file.split('.').at(-1);
  const allowed = file === 'index.html' || /^src\/[a-z-]+\.(css|js|webp)$/.test(file);

  try {
    if (!allowed || !contentTypes[extension]) throw new Error('Unknown file');
    const buffer = await readFile(new URL(file, root));
    response.writeHead(200, { 'Content-Type': contentTypes[extension] }).end(buffer);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Azeroth Atlas running at http://127.0.0.1:${port}`);
});
