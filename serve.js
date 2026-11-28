import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import sendPublishedTile from './api/published-map.js';

const root = new URL('./', import.meta.url);
const contentTypes = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  webp: 'image/webp',
};
const port = Number(process.env.PORT ?? 4173);

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const path = url.pathname;
  if (path === '/published-map') {
    await sendPublishedTile(request, response);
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
