import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { loadAllLocales, localeFromPath, stripLocalePrefix } from './src/i18n.js';
import { audioResponse } from './server/audio-response.js';
import { atlasRedirect, legacyAtlasKey } from './server/atlas-redirect.js';
import { publishedMap } from './server/published-map.js';
import { booksById, libraryBookForPath, libraryIndexPath, renderLibraryIndex } from './scripts/library-catalog.js';
import { libraryCardForPath } from './scripts/library-metadata.js';
import { renderLibraryPage } from './scripts/library-pages.js';
import { coverWidths, downloadableCover } from './scripts/library-cover-sources.js';
import { renderCommunityPage } from './scripts/community-page.js';
import { renderMerchandisePage } from './scripts/merchandise-page.js';
import { renderVideosPage } from './scripts/videos-page.js';
import { communityPath, libraryPath, merchandisePath, videosPath } from './src/library-paths.js';
import { policyPages, renderPolicyPage } from './scripts/policy-pages.js';
import { siteDiscovery } from './scripts/site-discovery.js';
import { legacyAtlasPaths, renderSocialPage, socialCardForPath, socialPageForPath } from './scripts/social-pages.js';

await loadAllLocales(['core', 'lore', 'catalogue']);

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
const coverVariants = new Map();

function localCoverVariants(book) {
  if (!coverVariants.has(book.id)) {
    coverVariants.set(book.id, import('./scripts/library-cover-images.js')
      .then(({ renderCoverVariants }) => renderCoverVariants(book, coverWidths))
      .catch(() => undefined)
      .then(variants => {
        if (!variants) coverVariants.delete(book.id);
        return variants;
      }));
  }
  return coverVariants.get(book.id);
}

createServer(async (request, response) => {
  const localOrigin = `http://127.0.0.1:${request.socket.localPort}`;
  const url = new URL(request.url, localOrigin);
  const path = url.pathname;
  const legacyKey = legacyAtlasKey(path);
  if (legacyKey && Object.hasOwn(legacyAtlasPaths, legacyKey)) {
    const redirect = atlasRedirect(url, legacyAtlasPaths[legacyKey]);
    response.writeHead(redirect.status, Object.fromEntries(redirect.headers)).end();
    return;
  }
  if (path === '/published-map') {
    const result = await publishedMap(new URL(request.url, localOrigin));
    response.writeHead(result.status, Object.fromEntries(result.headers)).end(Buffer.from(await result.arrayBuffer()));
    return;
  }

  const locale = localeFromPath(path);
  const basePath = stripLocalePrefix(path);
  const discovery = siteDiscovery.get(path);
  const policyPath = basePath.endsWith('/') ? basePath : basePath + '/';
  const book = libraryBookForPath(basePath);
  const cover = /^\/covers\/([a-z0-9-]+)-(256|512)\.webp$/.exec(path);
  const entry = socialPageForPath(basePath === '/index.html' ? '/' : basePath);
  const card = socialCardForPath(path);
  const file = path === '/favicon.ico' ? 'brand/favicon.ico' : path.slice(1);
  const extension = file.split('.').at(-1);
  const origin = process.env.SITE_ORIGIN || localOrigin;
  try {
    if (discovery) {
      const body = discovery.render(origin);
      response.writeHead(200, { 'Content-Type': discovery.contentType }).end(body);
    } else if (policyPages.has(policyPath)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderPolicyPage(policyPath, origin, locale));
    } else if (basePath === merchandisePath || basePath === merchandisePath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderMerchandisePage(origin, locale));
    } else if (basePath === videosPath || basePath === videosPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderVideosPage(origin, locale));
    } else if (basePath === communityPath || basePath === communityPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderCommunityPage(origin, locale));
    } else if (cover) {
      const edition = booksById.get(cover[1]);
      const variants = downloadableCover(edition) && await localCoverVariants(edition);
      if (!variants) {
        response.writeHead(404).end('Cover unavailable');
        return;
      }
      response.writeHead(200, { 'Content-Type': contentTypes.webp, 'Cache-Control': 'public, max-age=86400' })
        .end(variants[coverWidths.indexOf(Number(cover[2]))]);
    } else if (book || basePath === libraryPath || basePath === libraryPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderLibraryPage(origin, book || undefined, undefined, locale));
    } else if (path === libraryIndexPath) {
      response.writeHead(200, { 'Content-Type': contentTypes.js }).end(renderLibraryIndex());
    } else if (libraryCardForPath.has(path)) {
      const { renderLibraryCard } = await import('./scripts/render-social-card.js');
      const buffer = await renderLibraryCard(libraryCardForPath.get(path), root);
      response.writeHead(200, { 'Content-Type': 'image/jpeg' }).end(buffer);
    } else if (entry) {
      const template = await readFile(new URL('index.html', root), 'utf8');
      const page = renderSocialPage(template, entry, origin, locale);
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(page);
    } else if (card) {
      const { renderSocialCard } = await import('./scripts/render-social-card.js');
      const buffer = await renderSocialCard(card, root);
      response.writeHead(200, { 'Content-Type': 'image/png' }).end(buffer);
    } else if (/^src\/(?:(?:audio-tours|community)\/)?[a-z0-9-]+\.(css|js|mp3|webp)$/.test(file) || /^src\/i18n\/[a-z-]+\.js$/.test(file) || /^src\/lore\/[a-z-]+\.js$/.test(file) || /^brand\/[a-z0-9-]+\.(ico|png|svg|webmanifest)$/.test(file)) {
      const buffer = await readFile(new URL(file, root));
      if (extension === 'mp3') {
        const audio = audioResponse(buffer, request.headers.range, { 'Content-Type': contentTypes.mp3 });
        response.writeHead(audio.status, Object.fromEntries(audio.headers)).end(Buffer.from(await audio.arrayBuffer()));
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
