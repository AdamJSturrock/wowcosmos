// Edge-cached WoW CASC binary file proxy (`/api/casc/<fileDataId>`).
// Works identically inside Cloudflare Workers (using `caches.default` 24h edge cache)
// and local Node dev (`serve.js` with optional `/tmp/wow-casc-cache` disk read-through).

export const CASC_API_RE = /^\/api\/casc\/(\d{1,8})\/?$/;

const UPSTREAM_BASE = 'https://wago.tools/api/casc';
const CACHE_TTL_SEC = 2592000; // 30 days browser + edge cache for immutable CASC blobs
const NOT_FOUND_TTL_SEC = 86400; // 24 hours edge cache for missing FileDataIDs
const MAX_CASC_BYTES = 24 * 1024 * 1024;
const MAX_LOCAL_UPSTREAM_CONCURRENCY = 10;

// In-process upstream coalescing & concurrency semaphore (used by local dev / baker serve.js)
// Local cache hits bypass this completely (< 1ms) while upstream Wago fetches avoid 429 burst storms.
const inflightUpstreamByFid = new Map();
let activeUpstreamFetches = 0;
const upstreamWaitQueue = [];

function acquireUpstreamSlot() {
  if (activeUpstreamFetches < MAX_LOCAL_UPSTREAM_CONCURRENCY) {
    activeUpstreamFetches++;
    return Promise.resolve();
  }
  return new Promise(resolve => {
    upstreamWaitQueue.push(resolve);
  });
}

function releaseUpstreamSlot() {
  activeUpstreamFetches = Math.max(0, activeUpstreamFetches - 1);
  if (upstreamWaitQueue.length > 0 && activeUpstreamFetches < MAX_LOCAL_UPSTREAM_CONCURRENCY) {
    activeUpstreamFetches++;
    const next = upstreamWaitQueue.shift();
    next();
  }
}

function parseFid(pathname) {
  const match = CASC_API_RE.exec(String(pathname || ''));
  if (!match) return 0;
  const fid = Number(match[1]);
  return Number.isSafeInteger(fid) && fid > 0 && fid <= 99999999 ? fid : 0;
}

function makeBinaryHeaders(byteLength, source = 'upstream') {
  const headers = new Headers({
    'Content-Type': 'application/octet-stream',
    'Cache-Control': `public, max-age=${CACHE_TTL_SEC}, s-maxage=${CACHE_TTL_SEC}, immutable`,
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

  // 3. Upstream Wago CASC CDN fetch (with coalescing, polite local concurrency cap & 429/5xx retry)
  const useLocalPool = Boolean(localCache);
  const maxAttempts = useLocalPool ? 5 : 3;

  const fetchUpstreamBlob = async () => {
    const upstreamUrl = `${UPSTREAM_BASE}/${fid}`;
    let upstreamRes = null;
    if (useLocalPool) await acquireUpstreamSlot();
    try {
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
          upstreamRes = await fetchImpl(upstreamUrl, {
            method: 'GET',
            headers: {
              'User-Agent': 'WoWCosmos-StreetView/2.0 (+https://wowcosmos.com)',
            },
          });
          if (upstreamRes && (upstreamRes.ok || upstreamRes.status === 404)) break;
          if (upstreamRes && (upstreamRes.status === 429 || upstreamRes.status >= 500) && attempt < maxAttempts - 1) {
            let delayMs = upstreamRes.status === 429
              ? Math.min(4500, 500 * Math.pow(1.75, attempt))
              : 180 * (attempt + 1);
            if (upstreamRes.status === 429) {
              const retryAfter = upstreamRes.headers?.get?.('Retry-After');
              if (retryAfter != null && /^\d+(\.\d+)?$/.test(String(retryAfter).trim())) {
                const parsedMs = Math.round(Number(retryAfter) * 1000);
                if (Number.isFinite(parsedMs) && parsedMs > 0) {
                  delayMs = Math.min(5000, Math.max(450, parsedMs));
                }
              }
            }
            const jitterMs = useLocalPool ? Math.round(Math.random() * 240) : 0;
            await new Promise(r => setTimeout(r, delayMs + jitterMs));
            continue;
          }
          break;
        } catch {
          if (attempt < maxAttempts - 1) {
            await new Promise(r => setTimeout(r, 150 * (attempt + 1)));
            continue;
          }
          return { status: 502, bytes: null };
        }
      }

      if (!upstreamRes || !upstreamRes.ok) {
        const status = upstreamRes?.status === 404
          ? 404
          : (upstreamRes?.status === 429 ? 429 : 502);
        return { status, bytes: null };
      }

      const bytes = new Uint8Array(await upstreamRes.arrayBuffer());
      if (bytes.byteLength === 0 || bytes.byteLength > MAX_CASC_BYTES) {
        return { status: 502, bytes: null, invalidSize: true };
      }

      if (localCache?.set) {
        Promise.resolve(localCache.set(fid, bytes)).catch(() => {});
      }
      return { status: 200, bytes };
    } finally {
      if (useLocalPool) releaseUpstreamSlot();
    }
  };

  let result;
  if (useLocalPool && fetchImpl === fetch) {
    let pending = inflightUpstreamByFid.get(fid);
    if (!pending) {
      pending = fetchUpstreamBlob().finally(() => {
        if (inflightUpstreamByFid.get(fid) === pending) {
          inflightUpstreamByFid.delete(fid);
        }
      });
      inflightUpstreamByFid.set(fid, pending);
    }
    result = await pending;
  } else {
    result = await fetchUpstreamBlob();
  }

  if (result.status !== 200 || !result.bytes) {
    const status = result.status;
    const body = result.invalidSize
      ? 'Invalid CASC payload size'
      : (status === 404
        ? 'CASC file not found'
        : (status === 429 ? 'Upstream CASC rate limited' : 'Upstream CASC error'));
    const errRes = new Response(body, {
      status,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': status === 404 ? `public, max-age=${NOT_FOUND_TTL_SEC}, s-maxage=${NOT_FOUND_TTL_SEC}` : 'no-store',
      },
    });
    if (status === 404 && edgeCache && cacheKey) {
      ctx?.waitUntil?.(edgeCache.put(cacheKey, errRes.clone()));
    }
    return errRes;
  }

  const bytes = result.bytes;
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
