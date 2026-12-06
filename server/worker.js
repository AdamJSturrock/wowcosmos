import { audioResponse } from './audio-response.js';
import { atlasRedirect, atlasRedirectManifest, legacyAtlasKey } from './atlas-redirect.js';
import {
  handleModelOgImageRequest,
  MODEL_OG_IMAGE_RE,
  resolveModelsAliasRedirect,
  resolveModelsPageRequestMeta,
  rewriteModelsPageOgHtml,
} from './model-og.js';
import { publishedMap } from './published-map.js';
import { runScheduledXPost } from './x-poster.js';

const CANONICAL_HOST = 'wowcosmos.com';
const STORE_ALIAS_RE = /^(\/(?:fr|es|de|it))?\/store\/(library|merchandise)\/?$/;
const FIRELANDS_ZONE_ALIAS_RE = /^(\/(?:fr|es|de|it))?\/cataclysm\/(molten-front|anvil-of-conflagration|sulfuron-keep)\/?$/;
const MODELS_EMBED_RE = /^(\/(?:fr|es|de|it))?\/models\/embed(?:\/(?:index\.html)?)?$/;

let legacyPaths;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const storeAlias = STORE_ALIAS_RE.exec(url.pathname);
    const firelandsAlias = !storeAlias ? FIRELANDS_ZONE_ALIAS_RE.exec(url.pathname) : null;
    const canonicalPath = storeAlias ? `${storeAlias[1] || ''}/${storeAlias[2]}/`
      : firelandsAlias ? `${firelandsAlias[1] || ''}/cataclysm/firelands/${firelandsAlias[2]}/`
      : url.pathname;
    if (url.hostname === 'www.wowcosmos.com' || url.hostname.endsWith('.workers.dev')) {
      const target = new URL(canonicalPath + url.search, `https://${CANONICAL_HOST}`);
      return Response.redirect(target.toString(), 301);
    }
    if (storeAlias || firelandsAlias) {
      const target = new URL(canonicalPath + url.search, url.origin);
      return Response.redirect(target.toString(), 301);
    }
    if (url.pathname === '/published-map') return publishedMap(url);
    if (MODEL_OG_IMAGE_RE.test(url.pathname)) {
      return handleModelOgImageRequest(request, { ctx });
    }
    const modelAlias = resolveModelsAliasRedirect(url);
    if (modelAlias) {
      return Response.redirect(modelAlias.location, 301);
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
      const rewritten = rewriteModelsPageOgHtml(await asset.text(), modelOgReq.meta, {
        pathname: modelOgReq.pathname,
        origin: `https://${CANONICAL_HOST}`,
      });
      const ogHeaders = new Headers(asset.headers);
      ogHeaders.delete('Content-Length');
      ogHeaders.delete('Content-Encoding');
      ogHeaders.set('Content-Type', 'text/html; charset=utf-8');
      return new Response(rewritten, {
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
