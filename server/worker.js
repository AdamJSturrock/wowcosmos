import { audioResponse } from './audio-response.js';
import { atlasRedirect, atlasRedirectManifest, legacyAtlasKey } from './atlas-redirect.js';
import { publishedMap } from './published-map.js';
import { runScheduledXPost } from './x-poster.js';

const CANONICAL_HOST = 'wowcosmos.com';
const STORE_ALIAS_RE = /^(\/(?:fr|es|de|it))?\/store\/(library|merchandise)\/?$/;
const FIRELANDS_ZONE_ALIAS_RE = /^(\/(?:fr|es|de|it))?\/cataclysm\/(molten-front|anvil-of-conflagration|sulfuron-keep)\/?$/;

let legacyPaths;

export default {
  async fetch(request, env) {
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

    const key = legacyAtlasKey(url.pathname);
    if (key) {
      if (!legacyPaths) {
        const manifest = await env.ASSETS.fetch(new Request(new URL(atlasRedirectManifest, url)));
        if (manifest.ok) legacyPaths = await manifest.json();
      }
      if (legacyPaths && Object.hasOwn(legacyPaths, key)) return atlasRedirect(url, legacyPaths[key]);
    }

    const asset = await env.ASSETS.fetch(request);
    if (!/^\/src\/(?:audio-tours\/(?:themes\/)?)?[a-z0-9-]+\.mp3$/.test(url.pathname) || asset.status !== 200) return asset;

    const headers = new Headers(asset.headers);
    const range = request.headers.get('Range');
    const validator = request.headers.get('If-Range');
    if (request.method === 'GET' && range &&
        (!validator || validator === headers.get('ETag') || validator === headers.get('Last-Modified'))) {
      headers.delete('Content-Encoding');
      return audioResponse(new Uint8Array(await asset.arrayBuffer()), range, headers);
    }

    headers.set('Accept-Ranges', 'bytes');
    return new Response(asset.body, { headers });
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
