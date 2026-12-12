import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../server/worker.js';

const audioUrl = 'https://wowcosmos.com/src/audio-tours/sample.mp3';

function audioFixture(t, cache) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'caches');
  Object.defineProperty(globalThis, 'caches', { value: { default: cache }, configurable: true });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'caches', previous);
    else delete globalThis.caches;
  });
  const requests = [];
  const writes = [];
  const env = {
    ASSETS: {
      async fetch(request) {
        requests.push(request);
        if (request.headers.get('If-None-Match') === '"new"') return new Response(null, { status: 304 });
        return new Response('abcdef', {
          headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': '6', ETag: '"new"' },
        });
      },
    },
  };
  return {
    requests,
    writes,
    fetch: (headers = {}) => worker.fetch(new Request(audioUrl, { headers }), env, {
      waitUntil: task => writes.push(task),
    }),
  };
}

test('a stale If-Range returns the full audio without populating a partial cache entry', async t => {
  const cached = new Map();
  const layout = audioFixture(t, {
    match: async request => cached.get(request.url)?.clone(),
    put: async (request, response) => cached.set(request.url, response),
  });
  const headers = { Range: 'bytes=0-2' };
  const stale = await layout.fetch({ ...headers, 'If-Range': '"old"' });
  assert.equal(stale.status, 200);
  assert.equal(await stale.text(), 'abcdef');
  assert.equal(layout.requests[0].headers.has('Range'), false);
  await Promise.all(layout.writes);
  assert.equal(cached.size, 0);

  const ranged = await layout.fetch({ ...headers, 'If-Range': '"new"' });
  assert.equal(ranged.status, 206);
  assert.equal(ranged.headers.get('Content-Range'), 'bytes 0-2/6');
  assert.equal(await ranged.text(), 'abc');
  assert.equal(layout.writes.length, 0);
});

test('a cached full audio response does not override revalidation', async t => {
  const layout = audioFixture(t, {
    match: async () => new Response('wrong cached response'),
    put: async () => assert.fail('Unexpected write'),
  });
  const result = await layout.fetch({ 'If-None-Match': '"new"' });
  assert.equal(result.status, 304);
});

test('audio streams despite a Cache API read or write failure', async t => {
  const layout = audioFixture(t, {
    match: async () => { throw new Error('cache unavailable'); },
    put: async () => { throw new Error('cache unavailable'); },
  });
  const result = await layout.fetch();
  assert.equal(result.status, 200);
  assert.equal(await result.text(), 'abcdef');
  assert.equal(layout.writes.length, 1);
  await Promise.all(layout.writes);
});

test('legacy atlas links still return an asset response when the redirect manifest fails', async () => {
  const url = 'https://wowcosmos.com/fr/share/old-route/';
  const seen = [];
  const response = await worker.fetch(new Request(url), {
    ASSETS: {
      async fetch(request) {
        seen.push(new URL(request.url).pathname);
        if (request.url.endsWith('/atlas-redirects.json')) return new Response('{');
        return new Response('French not-found page', { status: 404 });
      },
    },
  });
  assert.equal(response.status, 404);
  assert.equal(await response.text(), 'French not-found page');
  assert.deepEqual(seen, ['/atlas-redirects.json', '/fr/share/old-route/']);

  const recovered = await worker.fetch(new Request(url), {
    ASSETS: {
      async fetch(request) {
        if (request.url.endsWith('/atlas-redirects.json')) return Response.json({ 'old-route': '/classic/kalimdor/' });
        assert.fail('Expected a redirect');
      },
    },
  });
  assert.equal(recovered.status, 301);
  assert.equal(recovered.headers.get('Location'), '/fr/classic/kalimdor/');
});
