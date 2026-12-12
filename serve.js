import { renderTalentPage } from './scripts/talent-pages.js';
import { talentDataPaths, talentRoutes } from './scripts/talent-catalogue.js';
import { createServer } from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { loadAllLocales, localeFromPath, localizePath, stripLocalePrefix } from './src/i18n.js';
import { audioResponse } from './server/audio-response.js';
import { atlasRedirect, legacyAtlasKey, siteAliasPath } from './server/atlas-redirect.js';
import { CASC_API_RE, handleCascProxyRequest } from './server/casc-proxy.js';
import { createMemoryKv, handleLeaderboardRequest, LEADERBOARD_API_PATH } from './server/leaderboard-api.js';
import { handleBossQuizPartyRequest, PARTY_API_PREFIX } from './server/boss-quiz-party.js';
import { resolveGameShareOgMeta, rewriteGameShareOgHtml } from './server/game-og.js';
import { handleSpaceMpRequest, SPACE_MP_API_PREFIX } from './server/space-mp-room.js';
import {
  handleModelOgImageRequest,
  MODEL_DOSSIER_MANIFEST,
  MODEL_OG_IMAGE_RE,
  resolveModelPageRoute,
  resolveModelsPageRequestMeta,
  rewriteModelsPageOgHtml,
} from './server/model-og.js';
import { publishedMap } from './server/published-map.js';
import { booksById, libraryBookForPath, libraryIndexPath, renderLibraryIndex } from './scripts/library-catalog.js';
import { libraryCardForPath } from './scripts/library-metadata.js';
import { renderLibraryPage } from './scripts/library-pages.js';
import { coverFallbackPath, coverWidths, downloadableCover } from './scripts/library-cover-sources.js';
import { renderArchiveRoute } from './scripts/archive-routes.js';
import { renderAddonPage } from './scripts/addon-page.js';
import { renderCommunityPage } from './scripts/community-page.js';
import { renderDigitalStorePage, renderStoreHubPage } from './scripts/digital-store-page.js';
import { homeSocialImagePath, renderHomePage } from './scripts/home-page.js';
import { renderMerchandisePage } from './scripts/merchandise-page.js';
import { renderModelsEmbedDocsPage } from './scripts/models-embed-docs-page.js';
import { renderModelsEmbedPage } from './scripts/models-embed-page.js';
import { renderModelsPage } from './scripts/models-page.js';
import { renderBossQuizPage } from './scripts/boss-quiz-page.js';
import { renderBossQuizPartyPage } from './scripts/boss-quiz-party-page.js';
import { renderPlayPage } from './scripts/play-page.js';
import { renderSpacePage } from './scripts/space-page.js';
import { renderNotFoundPage } from './scripts/not-found-page.js';
import { renderToursPage, tourCardForPath, tourForPath } from './scripts/tours-page.js';
import { galleryCataloguePath, galleryPagePaths, renderGalleryCatalogue, renderGalleryPage } from './scripts/gallery-page.js';
import { instanceDirectoryPath, renderInstanceDirectoryPage } from './scripts/instance-directory-page.js';
import { pageSocialCards } from './scripts/page-social-cards.js';
import { renderTriviaPage } from './scripts/trivia-page.js';
import { renderVideoWatchPage } from './scripts/video-watch-page.js';
import { renderVideosPage } from './scripts/videos-page.js';
import { expansionReleasePaths, renderExpansionReleasePage } from './scripts/expansion-pages.js';
import { renderFaqPage } from './scripts/faq-page.js';
import { dataAtlasReportPaths, renderDataAtlasPage } from './scripts/data-atlas-page.js';
import { buildDataAtlasReports } from './scripts/data-atlas-reports.js';
import { questHelpPaths } from './scripts/quest-help-content.js';
import { renderQuestHelpPage } from './scripts/quest-help-page.js';
import { questChainPages, questChainRedirects } from './scripts/quest-chains.js';
import { questCatalogPaths, questCatalogShards, questRecordFiles } from './scripts/quest-catalog.js';
import { questIdFromPath } from './src/quest-record-links.js';
import { handleQuestRecord } from './server/quest-record.js';
import { renderQuestChainsPage } from './scripts/quest-chains-page.js';
import { guideRoutes } from './scripts/guide-catalogue.js';
import { classPaths } from './scripts/class-catalogue.js';
import { renderClassesPage } from './scripts/classes-page.js';
import { renderGuidesPage } from './scripts/guides-page.js';
import { itemBrowsePaths, renderItemBrowsePage } from './scripts/item-browse-page.js';
import { handleItemRecord } from './server/item-record.js';
import { itemPaths, renderItemsPage } from './scripts/items-page.js';
import { wowAchievementPaths, renderWowAchievementsPage } from './scripts/wow-achievements-page.js';
import { itemLootShards, itemSearchNameShards, renderItemLootPage } from './scripts/item-loot-page.js';
import { renderItemComparePage } from './scripts/item-compare-page.js';
import { newsPaths, renderAtlasNewsPage } from './scripts/atlas-news-page.js';
import { videoById } from './src/lore-videos.js';
import {
  addonPath, bossQuizPartyPath, bossQuizPath, communityPath, dataAtlasPath, faqPath, itemBrowsePath, itemComparePath, itemLootPath, itemRecordRoot, libraryPath, merchandisePath,
  modelsEmbedDocsPath, modelsEmbedPath, modelsPath, playPath, spacePath,
  storeDigitalPath, storePath,
  toursPath, triviaPath, videosPath,
} from './src/library-paths.js';
import { policyPages, renderPolicyPage } from './scripts/policy-pages.js';
import { siteDiscovery } from './scripts/site-discovery.js';
import { renderSearchPage, searchPath } from './scripts/search-page.js';
import { legacyAtlasPaths, renderSocialPage, socialCardForPath, socialPageForPath } from './scripts/social-pages.js';

await loadAllLocales(['core', 'lore', 'catalogue', 'videos', 'community', 'audio', 'instances']);

const root = new URL('./', import.meta.url);
const contentTypes = {
  css: 'text/css; charset=utf-8',
  glb: 'model/gltf-binary',
  js: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  webm: 'video/webm',
  webp: 'image/webp',
  ico: 'image/x-icon',
  png: 'image/png',
  svg: 'image/svg+xml',
  webmanifest: 'application/manifest+json',
};
const port = Number(process.env.PORT ?? 4173);
let lootShards;
const coverVariants = new Map();
const publishedMaps = new Map();
const staticFiles = new Map();
const pageSocialCardByImage = new Map(pageSocialCards.map(card => [card.path, card]));
const devLeaderboardKv = createMemoryKv();
const localPartyShardCache = new Map();
async function localPartyShardLoader(shardId) {
  if (!/^[a-z0-9-]+$/.test(String(shardId || ''))) return null;
  if (localPartyShardCache.has(shardId)) return localPartyShardCache.get(shardId);
  try {
    const raw = await readFile(new URL(`data/catalog-shards/${shardId}.json`, root), 'utf8');
    const json = JSON.parse(raw);
    const entries = json?.entries || null;
    if (entries) localPartyShardCache.set(shardId, entries);
    return entries;
  } catch {
    return null;
  }
}
const CASC_LOCAL_CACHE_DIR = `${process.env.WOW_CASC_CACHE || '/tmp/wow-casc-cache'}/files`;
const cascMemCache = new Map();
const MAX_CASC_MEM_ITEMS = 256;
const localCascCache = {
  async get(fid) {
    if (cascMemCache.has(fid)) return cascMemCache.get(fid);
    try {
      const buf = await readFile(`${CASC_LOCAL_CACHE_DIR}/${fid}.bin`);
      if (buf.byteLength > 0) {
        if (cascMemCache.size >= MAX_CASC_MEM_ITEMS) {
          cascMemCache.delete(cascMemCache.keys().next().value);
        }
        cascMemCache.set(fid, buf);
        return buf;
      }
    } catch {
      // Cache miss
    }
    return null;
  },
  async set(fid, bytes) {
    if (cascMemCache.size >= MAX_CASC_MEM_ITEMS) {
      cascMemCache.delete(cascMemCache.keys().next().value);
    }
    cascMemCache.set(fid, bytes);
    try {
      await mkdir(CASC_LOCAL_CACHE_DIR, { recursive: true });
      await writeFile(`${CASC_LOCAL_CACHE_DIR}/${fid}.bin`, bytes);
    } catch {
      // Ignore disk cache write errors
    }
  },
};
const staticAssetPattern = /^(?:src\/(?:(?:audio-tours(?:\/(?:art|titles|cutouts|themes))?|addon|community|digital)\/)?[a-z0-9-]+\.(?:css|js|mp3|mp4|webm|webp)|src\/gathering\/[a-z0-9-]+\.(?:json|webp)|src\/i18n\/[a-z-]+\.js|src\/lore\/[a-z-]+\.js|src\/vendor\/[a-z0-9.-]+\.js|src\/models\/[a-z0-9-]+\.glb|src\/space-sim\/(?:ui\/)?[a-z0-9-]+\.(?:css|js|webp)|src\/(?:instances|quest-art)\/[a-z0-9-]+\.webp|brand\/[a-z0-9-]+\.(?:ico|png|svg|webmanifest))$/;
const indexTemplateUrl = new URL('index.html', root);
let indexTemplateCache = { mtimeMs: -1, text: '' };

async function readIndexTemplate() {
  const info = await stat(indexTemplateUrl);
  if (indexTemplateCache.mtimeMs !== info.mtimeMs) {
    indexTemplateCache = { mtimeMs: info.mtimeMs, text: await readFile(indexTemplateUrl, 'utf8') };
  }
  return indexTemplateCache.text;
}

async function readStaticFile(file) {
  const fileUrl = new URL(file, root);
  const info = await stat(fileUrl);
  const cached = staticFiles.get(file);
  if (cached && cached.mtimeMs === info.mtimeMs && cached.size === info.size) return cached;
  const entry = {
    mtimeMs: info.mtimeMs,
    size: info.size,
    etag: `W/"${Math.trunc(info.mtimeMs).toString(36)}-${info.size.toString(36)}"`,
    buffer: await readFile(fileUrl),
  };
  staticFiles.set(file, entry);
  return entry;
}

function cachedPublishedMap(requestUrl) {
  const key = requestUrl.searchParams.get('source') || requestUrl.href;
  if (!publishedMaps.has(key)) {
    publishedMaps.set(key, publishedMap(requestUrl).then(async result => {
      const payload = {
        status: result.status,
        headers: Object.fromEntries(result.headers),
        body: Buffer.from(await result.arrayBuffer()),
      };
      if (result.status !== 200) publishedMaps.delete(key);
      return payload;
    }).catch(error => {
      publishedMaps.delete(key);
      throw error;
    }));
  }
  return publishedMaps.get(key);
}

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

const dataAtlasPages = new Set([dataAtlasPath, ...dataAtlasReportPaths]);
const galleryPages = galleryPagePaths();

async function handleRequest(request, response) {
  const localOrigin = request.headers.host
    ? `http://${request.headers.host}`
    : `http://127.0.0.1:${request.socket.localPort}`;
  const url = new URL(request.url, localOrigin);
  const path = url.pathname;
  if (path.startsWith(itemRecordRoot)) {
    const item = await handleItemRecord(url, request.method, process.env.SITE_ORIGIN || localOrigin, shardPath => {
      lootShards ??= itemLootShards();
      return JSON.parse(lootShards.get(shardPath));
    });
    response.writeHead(item.status, Object.fromEntries(item.headers)).end(item.body ? await item.text() : undefined);
    return;
  }
  if (questIdFromPath(path)) {
    const record = await handleQuestRecord(url, request.method, process.env.SITE_ORIGIN || localOrigin,
      shardPath => JSON.parse(questRecordFiles().get(shardPath)));
    response.writeHead(record.status, Object.fromEntries(record.headers)).end(record.body ? await record.text() : undefined);
    return;
  }
  const questRedirect = questChainRedirects.get(path);
  if (questRedirect) {
    response.writeHead(301, { Location: questRedirect + url.search }).end();
    return;
  }
  if (/^\/search-thumbnails\/[a-f0-9]{24}\.webp$/.test(path)) {
    try {
      const image = await readFile(new URL(`dist${path}`, root));
      response.writeHead(200, { 'Content-Type': contentTypes.webp, 'Cache-Control': 'public, max-age=31536000, immutable' }).end(image);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      response.writeHead(404).end();
    }
    return;
  }
  if (/^\/search-index\/(en|fr|de|es|it)\.json$/.test(path)) {
    try {
      const index = await readFile(new URL(`dist${path}`, root));
      response.writeHead(200, { 'Content-Type': contentTypes.json, 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-cache' }).end(index);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      response.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Run npm run build to generate the search index.');
    }
    return;
  }
  // This module is generated in memory locally. A static lookup would return 404.
  if (path === libraryIndexPath) {
    response.writeHead(200, { 'Content-Type': contentTypes.js, 'Cache-Control': 'no-cache' }).end(renderLibraryIndex());
    return;
  }
  if (/^\/src\/item-loot\/(?:\d+|names|search-names-[a-z0-9]{2})\.json$/.test(path)) {
    const shards = path.startsWith('/src/item-loot/search-names-') ? itemSearchNameShards() : (lootShards ??= itemLootShards());
    const shard = shards.get(path);
    if (shard) response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }).end(shard);
    else response.writeHead(404).end();
    return;
  }
  const file = path === '/favicon.ico' ? 'brand/favicon.ico' : path.slice(1);
  if (staticAssetPattern.test(file)) {
    const extension = file.split('.').at(-1);
    try {
      const asset = await readStaticFile(file);
      if (extension === 'mp3') {
        const audio = audioResponse(asset.buffer, request.headers.range, {
          'Content-Type': contentTypes.mp3,
          'Cache-Control': 'no-cache',
          ETag: asset.etag,
        });
        response.writeHead(audio.status, Object.fromEntries(audio.headers)).end(Buffer.from(await audio.arrayBuffer()));
        return;
      }
      const cacheControl = extension === 'js' || extension === 'css'
        ? 'no-cache'
        : 'public, max-age=3600';
      if (request.headers['if-none-match'] === asset.etag) {
        response.writeHead(304, { ETag: asset.etag, 'Cache-Control': cacheControl }).end();
        return;
      }
      response.writeHead(200, {
        'Content-Type': contentTypes[extension],
        'Content-Length': asset.size,
        'Cache-Control': cacheControl,
        ETag: asset.etag,
      }).end(asset.buffer);
    } catch (error) {
      if (error.code === 'ENOENT') response.writeHead(404).end('Not found');
      else {
        console.error(error);
        response.writeHead(500).end('Could not load this atlas resource');
      }
    }
    return;
  }
  const alias = siteAliasPath(path);
  if (alias) {
    response.writeHead(301, { Location: alias + url.search }).end();
    return;
  }
  const legacyKey = legacyAtlasKey(path);
  if (legacyKey && Object.hasOwn(legacyAtlasPaths, legacyKey)) {
    const redirect = atlasRedirect(url, legacyAtlasPaths[legacyKey]);
    response.writeHead(redirect.status, Object.fromEntries(redirect.headers)).end();
    return;
  }
  if (path === '/published-map') {
    const result = await cachedPublishedMap(url);
    response.writeHead(result.status, result.headers).end(result.body);
    return;
  }
  if (CASC_API_RE.test(path)) {
    const cascRes = await handleCascProxyRequest(new Request(url.href, { method: request.method || 'GET' }), {
      localCache: localCascCache,
    });
    const body = (request.method || 'GET').toUpperCase() === 'HEAD' ? undefined : Buffer.from(await cascRes.arrayBuffer());
    response.writeHead(cascRes.status, Object.fromEntries(cascRes.headers)).end(body);
    return;
  }
  if (path === LEADERBOARD_API_PATH || path === `${LEADERBOARD_API_PATH}/`) {
    const method = (request.method || 'GET').toUpperCase();
    let bodyText;
    if (method === 'POST') {
      const chunks = [];
      let bytes = 0;
      for await (const chunk of request) {
        bytes += chunk.length;
        if (bytes > 20 * 1024) break;
        chunks.push(chunk);
      }
      bodyText = Buffer.concat(chunks).toString('utf8');
    }
    const webReq = new Request(url.href, {
      method,
      headers: method === 'POST' ? { 'Content-Type': request.headers['content-type'] || 'application/json' } : undefined,
      body: method === 'POST' ? bodyText : undefined,
    });
    const apiRes = await handleLeaderboardRequest(webReq, { LEADERBOARD: devLeaderboardKv });
    const resBuf = Buffer.from(await apiRes.arrayBuffer());
    response.writeHead(apiRes.status, Object.fromEntries(apiRes.headers)).end(resBuf);
    return;
  }
  if (path === SPACE_MP_API_PREFIX || path.startsWith(`${SPACE_MP_API_PREFIX}/`)) {
    const method = (request.method || 'GET').toUpperCase();
    let bodyText;
    if (method === 'POST') {
      const chunks = [];
      let bytes = 0;
      for await (const chunk of request) {
        bytes += chunk.length;
        if (bytes > 28 * 1024) break;
        chunks.push(chunk);
      }
      bodyText = Buffer.concat(chunks).toString('utf8');
    }
    const webReq = new Request(url.href, {
      method,
      headers: method === 'POST' ? { 'Content-Type': request.headers['content-type'] || 'application/json' } : undefined,
      body: method === 'POST' ? bodyText : undefined,
    });
    const mpRes = await handleSpaceMpRequest(webReq, { LEADERBOARD: devLeaderboardKv });
    const resBuf = Buffer.from(await mpRes.arrayBuffer());
    response.writeHead(mpRes.status, Object.fromEntries(mpRes.headers)).end(resBuf);
    return;
  }
  if (path === PARTY_API_PREFIX || path.startsWith(`${PARTY_API_PREFIX}/`)) {
    const method = (request.method || 'GET').toUpperCase();
    let bodyText;
    if (method === 'POST') {
      const maxPartyBodyBytes = 16 * 1024;
      const declaredLen = Number(request.headers['content-length'] || 0);
      if (Number.isFinite(declaredLen) && declaredLen > maxPartyBodyBytes) {
        response.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
          .end(JSON.stringify({ ok: false, error: 'Payload too large.' }));
        return;
      }
      const chunks = [];
      let bytes = 0;
      let tooLarge = false;
      for await (const chunk of request) {
        bytes += chunk.length;
        if (bytes > maxPartyBodyBytes) {
          tooLarge = true;
          break;
        }
        chunks.push(chunk);
      }
      if (tooLarge) {
        response.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
          .end(JSON.stringify({ ok: false, error: 'Payload too large.' }));
        return;
      }
      bodyText = Buffer.concat(chunks).toString('utf8');
    }
    const webReq = new Request(url.href, {
      method,
      headers: method === 'POST' ? { 'Content-Type': request.headers['content-type'] || 'application/json' } : undefined,
      body: method === 'POST' ? bodyText : undefined,
    });
    const partyRes = await handleBossQuizPartyRequest(webReq, {}, { shardLoader: localPartyShardLoader });
    const resBuf = Buffer.from(await partyRes.arrayBuffer());
    response.writeHead(partyRes.status, Object.fromEntries(partyRes.headers)).end(resBuf);
    return;
  }
  if (path === MODEL_DOSSIER_MANIFEST) {
    try {
      const json = await readFile(new URL('src/models-dossier.json', root), 'utf8');
      response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' }).end(json);
    } catch {
      response.writeHead(404).end('{}');
    }
    return;
  }
  if (MODEL_OG_IMAGE_RE.test(path)) {
    const ogRes = await handleModelOgImageRequest(new Request(url.href, { method: request.method || 'GET' }));
    const body = request.method === 'HEAD' ? undefined : Buffer.from(await ogRes.arrayBuffer());
    response.writeHead(ogRes.status, Object.fromEntries(ogRes.headers)).end(body);
    return;
  }
  const modelRoute = resolveModelPageRoute(url);
  if (modelRoute) {
    if (modelRoute.action === 'redirect') {
      response.writeHead(301, { Location: modelRoute.location }).end();
      return;
    }
    const originForModel = process.env.SITE_ORIGIN || localOrigin;
    const baseHtml = renderModelsPage(originForModel, modelRoute.locale);
    let dossier = null;
    try {
      const allDossiers = JSON.parse(await readFile(new URL('src/models-dossier.json', root), 'utf8'));
      dossier = allDossiers[modelRoute.meta.canonicalSlug] || null;
    } catch {}
    const rewritten = rewriteModelsPageOgHtml(baseHtml, modelRoute.meta, {
      pathname: modelRoute.canonicalPath,
      origin: originForModel,
      locale: modelRoute.locale,
      dossier,
    });
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(rewritten);
    return;
  }

  const locale = localeFromPath(path);
  const basePath = stripLocalePrefix(path);
  const discovery = siteDiscovery.get(path);
  const policyPath = basePath.endsWith('/') ? basePath : basePath + '/';
  const book = libraryBookForPath(basePath);
  const tour = tourForPath(basePath);
  const videoId = /^\/videos\/([A-Za-z0-9_-]{11})\/?$/.exec(basePath)?.[1];
  const video = videoById.get(videoId);
  const tourCard = tourCardForPath(path);
  const cover = /^\/covers\/([a-z0-9-]+)-(256|512)\.webp$/.exec(path);
  const entry = socialPageForPath(basePath);
  const card = socialCardForPath(path);
  const pageCard = pageSocialCardByImage.get(path);
  const origin = process.env.SITE_ORIGIN || localOrigin;
  try {
    const archive = renderArchiveRoute(policyPath, origin, locale);
    if (archive) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(archive);
    } else if (discovery) {
      const body = discovery.render(origin);
      response.writeHead(200, { 'Content-Type': discovery.contentType }).end(body);
    } else if (basePath === '/' || basePath === '/index.html') {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderHomePage(origin, locale));
    } else if (dataAtlasPages.has(path + '/')) {
      response.writeHead(308, { Location: path + '/' + url.search }).end();
    } else if (dataAtlasPages.has(path)) {
      const body = renderDataAtlasPage(origin, await buildDataAtlasReports(), path);
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(body);
    } else if (questCatalogPaths.includes(path)) {
      const body = questCatalogShards().get(path);
      const headers = { 'Content-Type': contentTypes.json, 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-cache' };
      response.writeHead(200, headers).end(body);
    } else if (questHelpPaths.includes(policyPath)) {
      if (!basePath.endsWith('/')) {
        response.writeHead(308, { Location: path + '/' + url.search }).end();
        return;
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderQuestHelpPage(policyPath, origin, locale));
    } else if (policyPath === searchPath) {
      const canonicalPath = localizePath(searchPath, locale);
      if (path !== canonicalPath) {
        response.writeHead(308, { Location: canonicalPath + url.search }).end();
        return;
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderSearchPage(locale, origin));
    } else if (path === faqPath || path === faqPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderFaqPage(origin));
    } else if (path === basePath && wowAchievementPaths.includes(policyPath)) {
      if (path !== policyPath) {
        response.writeHead(308, { Location: policyPath + url.search }).end();
        return;
      }
      const body = renderWowAchievementsPage(policyPath, origin);
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(body);
    } else if (path === basePath && itemPaths.includes(policyPath)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderItemsPage(policyPath, origin));
    } else if (path === basePath && policyPath.startsWith(itemBrowsePath) && itemBrowsePaths().includes(policyPath)) {
      if (path !== policyPath) {
        response.writeHead(308, { Location: policyPath + url.search }).end();
        return;
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderItemBrowsePage(policyPath, origin));
    } else if (path === basePath && policyPath === itemComparePath) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderItemComparePage(origin));
    } else if (path === basePath && policyPath === itemLootPath) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderItemLootPage(origin));
    } else if (path === basePath && newsPaths.includes(policyPath)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderAtlasNewsPage(policyPath, origin));
    } else if (path === basePath && expansionReleasePaths.includes(policyPath)) {
      if (path !== policyPath) {
        response.writeHead(308, { Location: policyPath + url.search }).end();
        return;
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderExpansionReleasePage(policyPath, origin));
    } else if (path === basePath && questChainPages.has(policyPath)) {
      if (path !== policyPath) {
        response.writeHead(308, { Location: policyPath + url.search }).end();
        return;
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderQuestChainsPage(origin, questChainPages.get(policyPath)));
    } else if (path === basePath && (classPaths.includes(policyPath) || policyPath === instanceDirectoryPath)) {
      if (path !== policyPath) {
        response.writeHead(308, { Location: policyPath + url.search }).end();
        return;
      }
      const html = policyPath === instanceDirectoryPath ? renderInstanceDirectoryPage(origin) : renderClassesPage(policyPath, origin);
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
    } else if (talentDataPaths.has(path)) {
      const json = await readFile(new URL('data' + path, root));
      response.writeHead(200, { 'Content-Type': contentTypes.json, 'X-Robots-Tag': 'noindex' }).end(json);
    } else if (path === basePath && talentRoutes.has(policyPath)) {
      if (path !== policyPath) {
        response.writeHead(308, { Location: policyPath + url.search }).end();
        return;
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderTalentPage(policyPath, origin));
    } else if (path === basePath && guideRoutes.has(policyPath)) {
      if (path !== policyPath) {
        response.writeHead(308, { Location: policyPath + url.search }).end();
        return;
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderGuidesPage(policyPath, origin));
    } else if (path === triviaPath || path === triviaPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderTriviaPage(origin));
    } else if (path === homeSocialImagePath) {
      const { renderLandingCard } = await import('./scripts/render-social-card.js');
      const buffer = await renderLandingCard(root);
      response.writeHead(200, { 'Content-Type': 'image/png' }).end(buffer);
    } else if (pageCard) {
      const { renderSectionCard } = await import('./scripts/render-social-card.js');
      const buffer = await renderSectionCard(pageCard, root);
      response.writeHead(200, { 'Content-Type': 'image/png' }).end(buffer);
    } else if (policyPages.has(policyPath)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderPolicyPage(policyPath, origin, locale));
    } else if (basePath === merchandisePath || basePath === merchandisePath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderMerchandisePage(origin, locale));
    } else if (basePath === storeDigitalPath || basePath === storeDigitalPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderDigitalStorePage(origin, locale));
    } else if (basePath === storePath || basePath === storePath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderStoreHubPage(origin, locale));
    } else if (basePath === videosPath || basePath === videosPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderVideosPage(origin, locale));
    } else if (video) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderVideoWatchPage(video, origin, locale));
    } else if (basePath === galleryCataloguePath) {
      response.writeHead(200, { 'Content-Type': contentTypes.json, 'X-Robots-Tag': 'noindex' }).end(renderGalleryCatalogue(locale));
    } else if (galleryPages.includes(policyPath)) {
      const canonical = localizePath(policyPath, locale);
      if (path !== canonical) {
        response.writeHead(308, { Location: canonical + url.search }).end();
        return;
      }
      const page = galleryPages.indexOf(policyPath) + 1;
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderGalleryPage(origin, locale, page));
    } else if (basePath === modelsEmbedPath || basePath === modelsEmbedPath.slice(0, -1)) {
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': 'frame-ancestors *',
      }).end(renderModelsEmbedPage(origin, locale));
    } else if (basePath === modelsEmbedDocsPath || basePath === modelsEmbedDocsPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderModelsEmbedDocsPage(origin, locale));
    } else if (basePath === modelsPath || basePath === modelsPath.slice(0, -1)) {
      let html = renderModelsPage(origin, locale);
      const modelOgReq = resolveModelsPageRequestMeta(url);
      if (modelOgReq) {
        html = rewriteModelsPageOgHtml(html, modelOgReq.meta, { pathname: modelOgReq.pathname, origin });
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
    } else if (basePath === communityPath || basePath === communityPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderCommunityPage(origin, locale));
    } else if (basePath === addonPath || basePath === addonPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderAddonPage(origin, locale));
    } else if (basePath === playPath || basePath === playPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderPlayPage(origin, locale));
    } else if (basePath === bossQuizPartyPath || basePath === bossQuizPartyPath.slice(0, -1)) {
      let html = renderBossQuizPartyPage(origin, locale);
      const partyOg = resolveGameShareOgMeta(url, origin);
      if (partyOg) html = rewriteGameShareOgHtml(html, partyOg);
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
    } else if (basePath === bossQuizPath || basePath === bossQuizPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderBossQuizPage(origin, locale));
    } else if (basePath === spacePath || basePath === spacePath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderSpacePage(origin, locale));
    } else if (cover) {
      const edition = booksById.get(cover[1]);
      const variants = downloadableCover(edition) && await localCoverVariants(edition);
      if (!variants) {
        if (edition?.cover) response.writeHead(302, { Location: coverFallbackPath }).end();
        else response.writeHead(404).end('Cover unavailable');
        return;
      }
      response.writeHead(200, { 'Content-Type': contentTypes.webp, 'Cache-Control': 'public, max-age=86400' })
        .end(variants[coverWidths.indexOf(Number(cover[2]))]);
    } else if (book || basePath === libraryPath || basePath === libraryPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderLibraryPage(origin, book || undefined, undefined, locale));
    } else if (tour || basePath === toursPath || basePath === toursPath.slice(0, -1)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderToursPage(origin, tour || undefined, locale));
    } else if (tourCard.found) {
      const { renderTourCard } = await import('./scripts/render-social-card.js');
      const buffer = await renderTourCard(tourCard.tour, root);
      response.writeHead(200, { 'Content-Type': 'image/png' }).end(buffer);
    } else if (libraryCardForPath.has(path)) {
      const { renderLibraryCard } = await import('./scripts/render-social-card.js');
      const buffer = await renderLibraryCard(libraryCardForPath.get(path), root);
      response.writeHead(200, { 'Content-Type': 'image/jpeg' }).end(buffer);
    } else if (entry) {
      const template = await readIndexTemplate();
      const page = renderSocialPage(template, entry, origin, locale);
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(page);
    } else if (card) {
      const { renderSocialCard } = await import('./scripts/render-social-card.js');
      const buffer = await renderSocialCard(card, root);
      response.writeHead(200, { 'Content-Type': 'image/png' }).end(buffer);
    } else {
      response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(renderNotFoundPage(origin, locale));
    }
  } catch (error) {
    if (error.code === 'ENOENT') response.writeHead(404).end('Not found');
    else {
      console.error(error);
      response.writeHead(500).end('Could not load this atlas resource');
    }
  }
}

createServer(handleRequest).listen(port, '127.0.0.1', () => {
  console.log(`WoWCosmos running at http://localhost:${port} (http://127.0.0.1:${port})`);
});
const ipv6Server = createServer(handleRequest);
ipv6Server.on('error', () => {});
ipv6Server.listen(port, '::1');
