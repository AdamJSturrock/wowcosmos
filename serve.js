import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import sendPublishedTile from './api/published-map.js';
import { siteDiscovery } from './scripts/site-discovery.js';
import { renderSocialPage, socialCardForPath, socialPageForPath } from './scripts/social-pages.js';

const root = new URL('./', import.meta.url);
const contentTypes = {
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  mp3: 'audio/mpeg',
  webp: 'image/webp',
  ico: 'image/x-icon',
  png: 'image/png',
  svg: 'image/svg+xml',
  webmanifest: 'application/manifest+json',
};
const port = Number(process.env.PORT ?? 4173);

function sendAudio(request, response, buffer) {
  const headers = { 'Content-Type': contentTypes.mp3, 'Accept-Ranges': 'bytes' };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? '');
  if (!range || (!range[1] && !range[2])) {
    response.writeHead(200, { ...headers, 'Content-Length': buffer.length }).end(buffer);
    return;
  }

  const start = range[1] ? Number(range[1]) : Math.max(0, buffer.length - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), buffer.length - 1) : buffer.length - 1;
  if (start > end) {
    response.writeHead(416, { ...headers, 'Content-Range': `bytes */${buffer.length}` }).end();
    return;
  }

  const chunk = buffer.subarray(start, end + 1);
  response.writeHead(206, {
    ...headers,
    'Content-Range': `bytes ${start}-${end}/${buffer.length}`,
    'Content-Length': chunk.length,
  }).end(chunk);
}

createServer(async (request, response) => {
  const localOrigin = `http://127.0.0.1:${request.socket.localPort}`;
  const { pathname: path } = new URL(request.url, localOrigin);
  if (path === '/published-map') {
    await sendPublishedTile(request, response);
    return;
  }

  const discovery = siteDiscovery.get(path);
  const entry = socialPageForPath(path === '/index.html' ? '/' : path);
  const card = socialCardForPath(path);
  const file = path === '/favicon.ico' ? 'brand/favicon.ico' : path.slice(1);
  const extension = file.split('.').at(-1);
  const origin = process.env.SITE_ORIGIN || localOrigin;
  try {
    if (discovery) {
      const body = discovery.render(origin);
      response.writeHead(200, { 'Content-Type': discovery.contentType }).end(body);
    } else if (entry) {
      const template = await readFile(new URL('index.html', root), 'utf8');
      const page = renderSocialPage(template, entry, origin);
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(page);
    } else if (card) {
      const { renderSocialCard } = await import('./scripts/render-social-card.js');
      const buffer = await renderSocialCard(card, root);
      response.writeHead(200, { 'Content-Type': 'image/png' }).end(buffer);
    } else if (/^src\/[a-z-]+\.(css|js|mp3|webp)$/.test(file) || /^brand\/[a-z0-9-]+\.(ico|png|svg|webmanifest)$/.test(file)) {
      const buffer = await readFile(new URL(file, root));
      if (extension === 'mp3') {
        sendAudio(request, response, buffer);
        return;
      }
      response.writeHead(200, { 'Content-Type': contentTypes[extension] }).end(buffer);
    } else {
      response.writeHead(404).end('Not found');
    }
  } catch (error) {
    if (error.code === 'ENOENT') response.writeHead(404).end('Not found');
    else {
      console.error(error);
      response.writeHead(500).end('Could not load this atlas resource');
    }
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`WoWCosmos running at http://127.0.0.1:${port}`);
});
