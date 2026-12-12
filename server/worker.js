import { itemRecordRoot } from '../src/library-paths.js';
import { audioResponse } from './audio-response.js';
import { handleItemRecord } from './item-record.js';
import { handleQuestRecord } from './quest-record.js';
import { questIdFromPath } from '../src/quest-record-links.js';
import { atlasRedirect, atlasRedirectManifest, legacyAtlasKey, siteAliasPath } from './atlas-redirect.js';
import { CASC_API_RE } from './casc-proxy.js';
import { handleLeaderboardRequest, LEADERBOARD_API_PATH } from './leaderboard-api.js';
import { handleSpaceMpRequest, SPACE_MP_API_PREFIX, SpaceDogfightRoom } from './space-mp-room.js';
import {
  BossQuizPartyDirectory,
  BossQuizPartyRoom,
  handleBossQuizPartyRequest,
  PARTY_API_PREFIX,
} from './boss-quiz-party.js';

export { SpaceDogfightRoom, BossQuizPartyRoom, BossQuizPartyDirectory };
export { LeaderboardStore } from './leaderboard-api.js';
import { resolveGameShareOgMeta, rewriteGameShareOgHtml } from './game-og.js';
import {
  handleModelOgImageRequest,
  MODEL_DOSSIER_MANIFEST,
  MODEL_OG_IMAGE_RE,
  resolveModelPageRoute,
  resolveModelsPageRequestMeta,
  rewriteModelsPageOgHtml,
} from './model-og.js';
import { publishedMap } from './published-map.js';
import { runScheduledXPost } from './x-poster.js';

const CANONICAL_HOST = 'wowcosmos.com';
const MODELS_EMBED_RE = /^(\/(?:fr|es|de|it))?\/models\/embed(?:\/(?:index\.html)?)?$/;

let legacyPaths;
let modelsDossier;

async function getModelsDossier(env, url) {
  if (modelsDossier) return modelsDossier;
  try {
    const res = await env.ASSETS.fetch(new Request(new URL(MODEL_DOSSIER_MANIFEST, url)));
    if (res && res.ok) {
      modelsDossier = await res.json();
    }
  } catch {
    // Graceful fallback without dossier JSON
  }
  return modelsDossier || null;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const alias = siteAliasPath(url.pathname);
    const redirectHost = url.hostname === 'www.wowcosmos.com' || url.hostname.endsWith('.workers.dev');
    if (alias || redirectHost) {
      const target = new URL(redirectHost ? `https://${CANONICAL_HOST}` : url.origin);
      // A leading double slash in a path must never replace the redirect host.
      target.pathname = alias || url.pathname;
      target.search = url.search;
      return Response.redirect(target.toString(), 301);
    }
    if (url.pathname.startsWith(itemRecordRoot)) {
      return handleItemRecord(url, request.method, `https://${CANONICAL_HOST}`, async path => {
        const asset = await env.ASSETS.fetch(new Request(new URL(path, url)));
        if (!asset.ok) throw new Error('Item data unavailable');
        return asset.json();
      });
    }
    if (questIdFromPath(url.pathname)) {
      return handleQuestRecord(url, request.method, `https://${CANONICAL_HOST}`, async path => {
        const asset = await env.ASSETS.fetch(new Request(new URL(path, url)));
        if (!asset.ok) throw new Error('Quest data unavailable');
        return asset.json();
      });
    }
    if (url.pathname === '/published-map') return publishedMap(url);
    if (CASC_API_RE.test(url.pathname)) {
      // Public edge proxy (handleCascProxyRequest) retired: Live 3D streams directly from
      // the user's local World of Warcraft folder in-browser (serve.js keeps local dev proxy).
      return new Response(JSON.stringify({
        error: 'casc_local_only',
        message: 'Live 3D Street View streams directly from your local World of Warcraft folder in-browser. No game binaries are proxied from wowcosmos.com.',
      }), {
        status: 410,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }
    if (url.pathname === LEADERBOARD_API_PATH || url.pathname === `${LEADERBOARD_API_PATH}/`) {
      return handleLeaderboardRequest(request, env, { ctx });
    }
    if (url.pathname === SPACE_MP_API_PREFIX || url.pathname.startsWith(`${SPACE_MP_API_PREFIX}/`)) {
      return handleSpaceMpRequest(request, env, { ctx });
    }
    if (url.pathname === PARTY_API_PREFIX || url.pathname.startsWith(`${PARTY_API_PREFIX}/`)) {
      return handleBossQuizPartyRequest(request, env, { ctx });
    }
    if (MODEL_OG_IMAGE_RE.test(url.pathname)) {
      return handleModelOgImageRequest(request, { ctx, assets: env?.ASSETS });
    }

    // Dedicated per-model pages (/models/<slug>/ & localized) + canonical 301 redirects
    const modelRoute = resolveModelPageRoute(url);
    if (modelRoute) {
      if (modelRoute.action === 'redirect') {
        return Response.redirect(modelRoute.location, 301);
      }
      const shellReq = new Request(new URL(modelRoute.basePath, url), { method: 'GET' });
      const [shellAsset, dossierMap] = await Promise.all([
        env.ASSETS.fetch(shellReq),
        getModelsDossier(env, url),
      ]);
      if (shellAsset && shellAsset.status === 200 && (shellAsset.headers.get('Content-Type') || '').includes('text/html')) {
        const dossier = dossierMap?.[modelRoute.meta.canonicalSlug] || null;
        const rewritten = rewriteModelsPageOgHtml(await shellAsset.text(), modelRoute.meta, {
          pathname: modelRoute.canonicalPath,
          origin: `https://${CANONICAL_HOST}`,
          locale: modelRoute.locale,
          dossier,
        });
        const headers = new Headers(shellAsset.headers);
        headers.delete('Content-Length');
        headers.delete('Content-Encoding');
        headers.set('Content-Type', 'text/html; charset=utf-8');
        headers.set('Cache-Control', 'public, max-age=3600');
        return new Response(request.method === 'HEAD' ? null : rewritten, {
          status: 200,
          headers,
        });
      }
    }

    const key = legacyAtlasKey(url.pathname);
    if (key) {
      if (!legacyPaths) {
        try {
          const manifest = await env.ASSETS.fetch(new Request(new URL(atlasRedirectManifest, url)));
          if (manifest.ok) {
            const redirects = await manifest.json();
            if (redirects && typeof redirects === 'object' && !Array.isArray(redirects)) legacyPaths = redirects;
          }
        } catch {
          // A broken or unavailable manifest must not prevent the asset from loading.
        }
      }
      if (legacyPaths && Object.hasOwn(legacyPaths, key)) return atlasRedirect(url, legacyPaths[key]);
    }

    const isAudio = /^\/src\/(?:audio-tours\/(?:themes\/)?)?[a-z0-9-]+\.mp3$/.test(url.pathname);
    const range = request.headers.get('Range');
    const validator = request.headers.get('If-Range');
    const conditional = ['If-Range', 'If-None-Match', 'If-Modified-Since', 'If-Match', 'If-Unmodified-Since']
      .some(header => request.headers.has(header));
    // The Cache API rejects 206 responses. Keep conditional and partial requests
    // away from the full-response cache so their preconditions are evaluated.
    const edgeCache = isAudio && request.method === 'GET' && !range && !conditional && typeof caches !== 'undefined'
      ? caches.default : null;
    const cacheKey = edgeCache ? new Request(url.origin + url.pathname) : null;
    if (edgeCache) {
      try {
        const cached = await edgeCache.match(cacheKey);
        if (cached?.status === 200) return cached;
      } catch {
        // Audio must stay available when the Cache API is unavailable.
      }
    }

    let assetRequest = request;
    if (isAudio && request.method === 'GET' && range && validator) {
      const fullHeaders = new Headers(request.headers);
      fullHeaders.delete('Range');
      fullHeaders.delete('If-Range');
      assetRequest = new Request(request, { headers: fullHeaders });
    }
    const asset = await env.ASSETS.fetch(assetRequest);
    if (MODELS_EMBED_RE.test(url.pathname)) {
      const embedHeaders = new Headers(asset.headers);
      embedHeaders.delete('X-Frame-Options');
      embedHeaders.set('Content-Security-Policy', 'frame-ancestors *');
      return new Response(asset.body, {
        status: asset.status,
        statusText: asset.statusText,
        headers: embedHeaders,
      });
    }
    const modelOgReq = resolveModelsPageRequestMeta(url);
    if (modelOgReq && asset.status === 200 && (asset.headers.get('Content-Type') || '').includes('text/html')) {
      const dossierMap = await getModelsDossier(env, url);
      const dossier = dossierMap?.[modelOgReq.meta.canonicalSlug] || null;
      const rewritten = rewriteModelsPageOgHtml(await asset.text(), modelOgReq.meta, {
        pathname: modelOgReq.pathname,
        origin: `https://${CANONICAL_HOST}`,
        locale: modelOgReq.locale,
        dossier,
      });
      const ogHeaders = new Headers(asset.headers);
      ogHeaders.delete('Content-Length');
      ogHeaders.delete('Content-Encoding');
      ogHeaders.set('Content-Type', 'text/html; charset=utf-8');
      return new Response(request.method === 'HEAD' ? null : rewritten, {
        status: asset.status,
        statusText: asset.statusText,
        headers: ogHeaders,
      });
    }
    const gameShareOg = resolveGameShareOgMeta(url, `https://${CANONICAL_HOST}`);
    if (gameShareOg && asset.status === 200 && (asset.headers.get('Content-Type') || '').includes('text/html')) {
      const rewritten = rewriteGameShareOgHtml(await asset.text(), gameShareOg);
      const ogHeaders = new Headers(asset.headers);
      ogHeaders.delete('Content-Length');
      ogHeaders.delete('Content-Encoding');
      ogHeaders.set('Content-Type', 'text/html; charset=utf-8');
      ogHeaders.set('Cache-Control', 'public, max-age=3600');
      return new Response(request.method === 'HEAD' ? null : rewritten, {
        status: asset.status,
        statusText: asset.statusText,
        headers: ogHeaders,
      });
    }
    if (!isAudio || (asset.status !== 200 && asset.status !== 206)) return asset;

    const headers = new Headers(asset.headers);
    headers.set('Cache-Control', 'public, max-age=604800');
    const rangeMatches = !validator || (!validator.startsWith('W/') && validator === headers.get('ETag'))
      || validator === headers.get('Last-Modified');
    if (asset.status === 200 && request.method === 'GET' && range && rangeMatches) {
      headers.delete('Content-Encoding');
      return audioResponse(new Uint8Array(await asset.arrayBuffer()), range, headers);
    }
    headers.set('Accept-Ranges', 'bytes');
    const response = new Response(request.method === 'HEAD' ? null : asset.body, { status: asset.status, headers });
    if (edgeCache && response.status === 200 && ctx?.waitUntil) {
      ctx.waitUntil((async () => {
        try {
          await edgeCache.put(cacheKey, response.clone());
        } catch {
          // The origin response is still usable when the cache write fails.
        }
      })());
    }
    return response;
  },

  async scheduled(controller, env, ctx) {
    const work = runScheduledXPost({
      cron: controller?.cron || '',
      date: controller?.scheduledTime ? new Date(controller.scheduledTime) : new Date(),
      env,
    }).then(result => {
      console.log(`[x-poster] ${result.status}: ${result.post.kind}/${result.post.id} -> ${result.post.url}`);
      return result;
    }).catch(error => {
      console.error('[x-poster] failed:', error);
      throw error;
    });
    if (ctx?.waitUntil) ctx.waitUntil(work);
    else await work;
  },
};
