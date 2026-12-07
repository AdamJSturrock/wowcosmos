import { audioResponse } from './audio-response.js';
import { atlasRedirect, atlasRedirectManifest, legacyAtlasKey } from './atlas-redirect.js';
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
const STORE_ALIAS_RE = /^(\/(?:fr|es|de|it))?\/store\/(library|merchandise)\/?$/;
const FIRELANDS_ZONE_ALIAS_RE = /^(\/(?:fr|es|de|it))?\/cataclysm\/(molten-front|anvil-of-conflagration|sulfuron-keep)\/?$/;
const PLAY_ALIAS_RE = /^(\/(?:fr|es|de|it))?\/play\/?$/;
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
    const storeAlias = STORE_ALIAS_RE.exec(url.pathname);
    const firelandsAlias = !storeAlias ? FIRELANDS_ZONE_ALIAS_RE.exec(url.pathname) : null;
    const playAlias = !storeAlias && !firelandsAlias ? PLAY_ALIAS_RE.exec(url.pathname) : null;
    const canonicalPath = storeAlias ? `${storeAlias[1] || ''}/${storeAlias[2]}/`
      : firelandsAlias ? `${firelandsAlias[1] || ''}/cataclysm/firelands/${firelandsAlias[2]}/`
      : playAlias ? `${playAlias[1] || ''}/wowguesser/`
      : url.pathname;
    if (url.hostname === 'www.wowcosmos.com' || url.hostname.endsWith('.workers.dev')) {
      const target = new URL(canonicalPath + url.search, `https://${CANONICAL_HOST}`);
      return Response.redirect(target.toString(), 301);
    }
    if (storeAlias || firelandsAlias || playAlias) {
      const target = new URL(canonicalPath + url.search, url.origin);
      return Response.redirect(target.toString(), 301);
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
        const manifest = await env.ASSETS.fetch(new Request(new URL(atlasRedirectManifest, url)));
        if (manifest.ok) legacyPaths = await manifest.json();
      }
      if (legacyPaths && Object.hasOwn(legacyPaths, key)) return atlasRedirect(url, legacyPaths[key]);
    }

    const isAudio = /^\/src\/(?:audio-tours\/(?:themes\/)?)?[a-z0-9-]+\.mp3$/.test(url.pathname);
    const edgeCache = isAudio && request.method === 'GET' && typeof caches !== 'undefined' ? caches.default : null;
    const range = request.headers.get('Range');
    const cacheKey = edgeCache ? new Request(url.origin + url.pathname + (range ? `?range=${encodeURIComponent(range)}` : ''), { method: 'GET' }) : null;
    if (edgeCache && cacheKey) {
      const cached = await edgeCache.match(cacheKey);
      if (cached) return cached;
    }

    const asset = await env.ASSETS.fetch(request);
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
    if (!isAudio || asset.status !== 200) return asset;

    const headers = new Headers(asset.headers);
    headers.set('Cache-Control', 'public, max-age=604800');
    const validator = request.headers.get('If-Range');
    let response;
    if (request.method === 'GET' && range &&
        (!validator || validator === headers.get('ETag') || validator === headers.get('Last-Modified'))) {
      headers.delete('Content-Encoding');
      response = audioResponse(new Uint8Array(await asset.arrayBuffer()), range, headers);
    } else {
      headers.set('Accept-Ranges', 'bytes');
      response = new Response(asset.body, { headers });
    }
    if (edgeCache && cacheKey && (response.status === 200 || response.status === 206)) {
      ctx?.waitUntil?.(edgeCache.put(cacheKey, response.clone()));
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
