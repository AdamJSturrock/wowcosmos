// Edge-cached WoW CASC binary file proxy (`/api/casc/<fileDataId>`).
// Works identically inside Cloudflare Workers (using `caches.default` 24h edge cache)
// and local Node dev (`serve.js` with optional `/tmp/wow-casc-cache` disk read-through).

export const CASC_API_RE = /^\/api\/casc\/(\d{1,8})\/?$/;

const UPSTREAM_BASE = 'https://wago.tools/api/casc';
const CACHE_TTL_SEC = 86400; // 24 hours edge + browser cache for immutable CASC blobs
const MAX_CASC_BYTES = 24 * 1024 * 1024;

function parseFid(pathname) {
  const match = CASC_API_RE.exec(String(pathname || ''));
  if (!match) return 0;
  const fid = Number(match[1]);
  return Number.isSafeInteger(fid) && fid > 0 && fid <= 99999999 ? fid : 0;
}

function makeBinaryHeaders(byteLength, source = 'upstream') {
  const headers = new Headers({
    'Content-Type': 'application/octet-stream',
    'Cache-Control': `public, max-age=${CACHE_TTL_SEC}, stale-while-revalidate=604800`,
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'X-CASC-Source': source,
  });
  if (Number.isFinite(byteLength) && byteLength >= 0) {
    headers.set('Content-Length', String(byteLength));
  }
  return headers;
}

/**
 * Handle `/api/casc/<fileDataId>` requests for live browser 3D WoW Street View streaming.
 */
export async function handleCascProxyRequest(request, { ctx = null, fetchImpl = fetch, localCache = null } = {}) {
  const method = String(request.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Max-Age': '86400',
      },
    });
  }
  if (method !== 'GET' && method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const url = new URL(request.url);
  const fid = parseFid(url.pathname);
  if (!fid) {
    return new Response('Invalid FileDataID', { status: 400 });
  }

  // 1. Optional local disk/memory cache (used in local dev serve.js)
  if (localCache?.get) {
    try {
      const hit = await localCache.get(fid);
      if (hit && hit.byteLength > 0) {
        return new Response(method === 'HEAD' ? null : hit, {
          status: 200,
          headers: makeBinaryHeaders(hit.byteLength, 'local-cache'),
        });
      }
    } catch {
      // Fall through to upstream
    }
  }

  // 2. Cloudflare Worker edge cache
  const edgeCache = typeof caches !== 'undefined' && caches?.default ? caches.default : null;
  const cacheKey = edgeCache ? new Request(`https://wowcosmos.com/api/casc/${fid}`, { method: 'GET' }) : null;
  if (edgeCache && cacheKey) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) {
        if (method === 'HEAD') {
          return new Response(null, { status: cached.status, headers: cached.headers });
        }
        return cached;
      }
    } catch {
      // Continue to upstream
    }
  }

  // 3. Upstream Wago CASC CDN fetch (with retry on transient 429/5xx)
  const upstreamUrl = `${UPSTREAM_BASE}/${fid}`;
  let upstreamRes = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      upstreamRes = await fetchImpl(upstreamUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'WoWCosmos-StreetView/2.0 (+https://wowcosmos.com)',
        },
      });
      if (upstreamRes && (upstreamRes.ok || upstreamRes.status === 404)) break;
      if (upstreamRes && (upstreamRes.status === 429 || upstreamRes.status >= 500) && attempt < 2) {
        const delayMs = 180 * (attempt + 1);
        await new Promise(r => setTimeout(r, delayMs));
        continue;
      }
      break;
    } catch {
      if (attempt < 2) {
        await new Promise(r => setTimeout(r, 150 * (attempt + 1)));
        continue;
      }
      return new Response('Upstream CASC unavailable', {
        status: 502,
        headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
      });
    }
  }

  if (!upstreamRes || !upstreamRes.ok) {
    const status = upstreamRes?.status === 404 ? 404 : 502;
    return new Response(status === 404 ? 'CASC file not found' : 'Upstream CASC error', {
      status,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': status === 404 ? 'public, max-age=3600' : 'no-store',
      },
    });
  }

  const bytes = new Uint8Array(await upstreamRes.arrayBuffer());
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_CASC_BYTES) {
    return new Response('Invalid CASC payload size', {
      status: 502,
      headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
    });
  }

  if (localCache?.set) {
    Promise.resolve(localCache.set(fid, bytes)).catch(() => {});
  }

  const headers = makeBinaryHeaders(bytes.byteLength, 'wago-casc');
  const fullResponse = new Response(bytes, { status: 200, headers });
  if (edgeCache && cacheKey) {
    ctx?.waitUntil?.(edgeCache.put(cacheKey, fullResponse.clone()));
  }

  if (method === 'HEAD') {
    return new Response(null, { status: 200, headers });
  }
  return fullResponse;
}
