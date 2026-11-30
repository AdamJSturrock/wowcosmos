import { audioResponse } from './audio-response.js';
import { publishedMap } from './published-map.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/published-map') return publishedMap(url);

    const asset = await env.ASSETS.fetch(request);
    if (!/^\/src\/[a-z-]+\.mp3$/.test(url.pathname) || asset.status !== 200) return asset;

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
};
