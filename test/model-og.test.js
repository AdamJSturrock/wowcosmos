import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadAllLocales } from '../src/i18n.js';
import { renderModelsPage } from '../scripts/models-page.js';
import {
  escapeHtmlAttr,
  handleModelOgImageRequest,
  renderFallbackModelOgSvg,
  resolveModelOgMeta,
  resolveModelsAliasRedirect,
  rewriteModelsPageOgHtml,
} from '../server/model-og.js';
import worker from '../server/worker.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

await loadAllLocales(['core']);

test('server/model-og-index.js stays lightweight (<160 KB) for fast Cloudflare Worker cold start', () => {
  const indexPath = path.join(ROOT, 'server', 'model-og-index.js');
  const stats = fs.statSync(indexPath);
  assert.ok(stats.size > 10_000, 'model-og-index.js should be populated');
  assert.ok(stats.size < 160 * 1024, `model-og-index.js should stay under 160 KB (got ${(stats.size / 1024).toFixed(1)} KB)`);
});

test('resolveModelOgMeta resolves bosses, numeric IDs, council sub-models, showcase models, aliases, and rejects unknown IDs', () => {
  const lk = resolveModelOgMeta('boss-1636');
  assert.ok(lk);
  assert.equal(lk.id, 'boss-1636');
  assert.equal(lk.name, 'The Lich King');
  assert.equal(lk.category, 'raid');
  assert.equal(lk.instance, 'Icecrown Citadel');
  assert.equal(lk.expansion, 'Wrath of the Lich King');
  assert.equal(lk.backdropId, 'icecrown');
  assert.match(lk.accentHex, /^#[0-9a-f]{6}$/i);
  assert.match(lk.bgHex, /^#[0-9a-f]{6}$/i);

  // Bare numeric boss ID
  const lkBare = resolveModelOgMeta('1636');
  assert.deepEqual(lkBare, lk);

  // Council sub-model via hyphenated ID and via variant arg
  const subById = resolveModelOgMeta('boss-154-1');
  const subByVariant = resolveModelOgMeta('boss-154', 1);
  assert.ok(subById);
  assert.equal(subById.id, 'boss-154-1');
  assert.equal(subById.name, 'Nezir');
  assert.match(subById.subtitle, /The Conclave of Wind/);
  assert.deepEqual(subByVariant, subById);

  // Showcase entries
  const arthas = resolveModelOgMeta('arthas-lich-king');
  assert.ok(arthas);
  assert.equal(arthas.id, 'arthas-lich-king');
  assert.equal(arthas.name, 'Arthas Menethil (The Lich King)');
  assert.equal(arthas.category, 'hero');

  const dalaran = resolveModelOgMeta('dalaran');
  assert.ok(dalaran);
  assert.equal(dalaran.id, 'dalaran');
  assert.equal(dalaran.category, 'monument');

  const vindicaar = resolveModelOgMeta('the-vindicaar');
  assert.ok(vindicaar);
  assert.equal(vindicaar.id, 'the-vindicaar');
  assert.equal(vindicaar.category, 'starship');

  // Showcase aliases
  assert.equal(resolveModelOgMeta('lich-king')?.id, 'arthas-lich-king');
  assert.equal(resolveModelOgMeta('vindicaar')?.id, 'the-vindicaar');
  assert.equal(resolveModelOgMeta('the-dark-portal')?.id, 'dark-portal');
  assert.equal(resolveModelOgMeta('garrosh')?.id, 'garrosh-hellscream');

  // Unknown / malformed IDs
  assert.equal(resolveModelOgMeta('not-a-real-model-xyz'), null);
  assert.equal(resolveModelOgMeta('boss-9999999'), null);
  assert.equal(resolveModelOgMeta(''), null);
  assert.equal(resolveModelOgMeta(null), null);
  assert.equal(resolveModelOgMeta('<script>alert(1)</script>'), null);
});

test('rewriteModelsPageOgHtml rewrites title, OG, Twitter, and canonical tags cleanly and escapes XSS/special characters', () => {
  const baseHtml = renderModelsPage('https://wowcosmos.com', 'en');
  const lk = resolveModelOgMeta('boss-1636');
  const rewritten = rewriteModelsPageOgHtml(baseHtml, lk, {
    pathname: '/models/',
    origin: 'https://wowcosmos.com',
  });

  assert.ok(rewritten.includes('<title>The Lich King — 3D Model Viewer | WoWCosmos</title>'));
  assert.ok(rewritten.includes('<link rel="canonical" href="https://wowcosmos.com/models/?model=boss-1636">'));
  assert.ok(rewritten.includes('<meta property="og:title" content="The Lich King — Interactive 3D Model | WoWCosmos">'));
  assert.ok(rewritten.includes('<meta property="og:url" content="https://wowcosmos.com/models/?model=boss-1636">'));
  assert.ok(rewritten.includes('<meta property="og:image" content="https://wowcosmos.com/og/model/boss-1636.jpg">'));
  assert.ok(rewritten.includes('<meta property="og:image:type" content="image/jpeg">'));
  assert.ok(rewritten.includes('<meta property="og:image:width" content="1200">'));
  assert.ok(rewritten.includes('<meta property="og:image:height" content="630">'));
  assert.ok(rewritten.includes('<meta property="og:image:alt" content="The Lich King 3D model preview on WoWCosmos">'));
  assert.ok(rewritten.includes('<meta name="twitter:card" content="summary_large_image">'));
  assert.ok(rewritten.includes('<meta name="twitter:title" content="The Lich King — Interactive 3D Model | WoWCosmos">'));
  assert.ok(rewritten.includes('<meta name="twitter:image" content="https://wowcosmos.com/og/model/boss-1636.jpg">'));

  // Boss with double quotes in name ("Captain" Cookie -> boss-93)
  const cookie = resolveModelOgMeta('boss-93');
  const cookieHtml = rewriteModelsPageOgHtml(baseHtml, cookie, { pathname: '/models/' });
  assert.ok(cookieHtml.includes('&quot;Captain&quot; Cookie'));
  assert.ok(!cookieHtml.includes('content=""Captain"'));

  // Synthetic XSS / regex $& injection resilience
  const xssMeta = {
    id: 'evil-test',
    name: 'Evil "$&<script>alert(1)</script>',
    subtitle: 'Bad" <img onerror=alert(1)>',
    category: 'hero',
    categoryLabel: 'Hero',
    expansion: 'Midnight',
    instance: '',
    backdropId: 'void-sanctum',
    accentHex: '#c084fc',
    bgHex: '#170b26',
  };
  const safeHtml = rewriteModelsPageOgHtml(baseHtml, xssMeta, { pathname: '/models/' });
  assert.ok(!safeHtml.includes('<script>alert(1)</script>'), 'no unescaped script tag');
  assert.ok(!safeHtml.includes('<img onerror=alert(1)>'), 'no unescaped img tag');
  assert.ok(safeHtml.includes(escapeHtmlAttr(xssMeta.name)));

  const safeSvg = renderFallbackModelOgSvg(xssMeta);
  assert.ok(!safeSvg.includes('<script>alert(1)</script>'), 'SVG fallback escapes XSS');
  assert.ok(safeSvg.includes('width="1200" height="630"'));
});

test('worker rewrites /models/?model= and localized /fr/models/?model= HTML and handles /models/<id>/ aliases safely', async () => {
  const enHtml = renderModelsPage('https://wowcosmos.com', 'en');
  const frHtml = renderModelsPage('https://wowcosmos.com', 'fr');

  const env = {
    ASSETS: {
      async fetch(req) {
        const u = new URL(req.url);
        const body = u.pathname.startsWith('/fr/') ? frHtml : enHtml;
        return new Response(body, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      },
    },
  };

  // English boss page
  const resBoss = await worker.fetch(new Request('https://wowcosmos.com/models/?model=boss-1636'), env, {});
  assert.equal(resBoss.status, 200);
  const bossBody = await resBoss.text();
  assert.ok(bossBody.includes('<meta property="og:image" content="https://wowcosmos.com/og/model/boss-1636.jpg">'));
  assert.ok(bossBody.includes('<title>The Lich King — 3D Model Viewer | WoWCosmos</title>'));

  // French localized showcase page
  const resFr = await worker.fetch(new Request('https://wowcosmos.com/fr/models/?model=arthas-lich-king'), env, {});
  assert.equal(resFr.status, 200);
  const frBody = await resFr.text();
  assert.ok(frBody.includes('<meta property="og:url" content="https://wowcosmos.com/fr/models/?model=arthas-lich-king">'));
  assert.ok(frBody.includes('<meta property="og:image" content="https://wowcosmos.com/og/model/arthas-lich-king.jpg">'));

  // Malicious unknown ?model= leaves original default OG intact without reflecting payload
  const resXss = await worker.fetch(
    new Request('https://wowcosmos.com/models/?model=%22%3E%3Cscript%3Ealert(1)%3C/script%3E'),
    env,
    {},
  );
  assert.equal(resXss.status, 200);
  const xssBody = await resXss.text();
  assert.ok(!xssBody.includes('<script>alert(1)</script>'));
  assert.ok(xssBody.includes('<meta property="og:image" content="https://wowcosmos.com/social/models.png">'));

  // Clean shareable alias /models/arthas-lich-king/ -> 301 redirect to /models/?model=arthas-lich-king
  const resAlias = await worker.fetch(new Request('https://wowcosmos.com/models/arthas-lich-king/'), env, {});
  assert.equal(resAlias.status, 301);
  assert.equal(resAlias.headers.get('Location'), 'https://wowcosmos.com/models/?model=arthas-lich-king');

  // Localized alias /fr/models/vindicaar -> 301 redirect to /fr/models/?model=the-vindicaar
  const resLocAlias = await worker.fetch(new Request('https://wowcosmos.com/fr/models/vindicaar'), env, {});
  assert.equal(resLocAlias.status, 301);
  assert.equal(resLocAlias.headers.get('Location'), 'https://wowcosmos.com/fr/models/?model=the-vindicaar');

  // Reserved subpaths (/models/embed/, /models/embed-docs/) are NOT treated as model aliases
  assert.equal(resolveModelsAliasRedirect(new URL('https://wowcosmos.com/models/embed/')), null);
  assert.equal(resolveModelsAliasRedirect(new URL('https://wowcosmos.com/models/embed-docs/')), null);
});

test('handleModelOgImageRequest proxies R2 JPEG with edge caching and falls back to branded SVG on 404', async () => {
  const fakeCacheStore = new Map();
  const fakeEdgeCache = {
    async match(req) {
      const hit = fakeCacheStore.get(req.url);
      return hit ? hit.clone() : undefined;
    },
    async put(req, res) {
      fakeCacheStore.set(req.url, res.clone());
    },
  };

  // 1. R2 200 OK -> serves JPEG and populates edge cache
  let fetchCount = 0;
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const fetchOk = async (url) => {
    fetchCount += 1;
    assert.equal(url, 'https://models.wowcosmos.com/og/boss-1636.jpg');
    return new Response(fakeJpeg, {
      status: 200,
      headers: { 'Content-Type': 'image/jpeg', ETag: '"test-etag"' },
    });
  };

  const first = await handleModelOgImageRequest(
    new Request('https://wowcosmos.com/og/model/boss-1636.jpg'),
    { fetchFn: fetchOk, edgeCache: fakeEdgeCache },
  );
  assert.equal(first.status, 200);
  assert.equal(first.headers.get('Content-Type'), 'image/jpeg');
  assert.equal(first.headers.get('Cache-Control'), 'public, max-age=2592000');
  assert.equal(first.headers.get('X-WoWCosmos-OG-Source'), 'r2-3d');
  assert.equal(fetchCount, 1);
  assert.deepEqual(new Uint8Array(await first.arrayBuffer()), fakeJpeg);

  // Second request hits edge cache without calling R2 again
  const second = await handleModelOgImageRequest(
    new Request('https://wowcosmos.com/og/model/boss-1636.jpg'),
    { fetchFn: fetchOk, edgeCache: fakeEdgeCache },
  );
  assert.equal(second.status, 200);
  assert.equal(fetchCount, 1, 'second request should be served from edge cache');

  // 2. R2 404 -> seamless branded SVG fallback (never 404 for known model)
  const fetch404 = async () => new Response('Not Found', { status: 404 });
  const fallback = await handleModelOgImageRequest(
    new Request('https://wowcosmos.com/og/model/boss-1590.jpg'),
    { fetchFn: fetch404, edgeCache: null },
  );
  assert.equal(fallback.status, 200);
  assert.equal(fallback.headers.get('Content-Type'), 'image/svg+xml; charset=utf-8');
  assert.equal(fallback.headers.get('X-WoWCosmos-OG-Source'), 'svg-fallback');
  const fallbackSvg = await fallback.text();
  assert.ok(fallbackSvg.includes('Illidan Stormrage'));
  assert.ok(fallbackSvg.includes('WOWCOSMOS.COM'));

  // 3. Direct .svg request skips R2
  let svgFetchCalled = false;
  const directSvg = await handleModelOgImageRequest(
    new Request('https://wowcosmos.com/og/model/the-vindicaar.svg'),
    { fetchFn: async () => { svgFetchCalled = true; return new Response('', { status: 500 }); }, edgeCache: null },
  );
  assert.equal(directSvg.status, 200);
  assert.equal(directSvg.headers.get('Content-Type'), 'image/svg+xml; charset=utf-8');
  assert.equal(svgFetchCalled, false);
  const svgBody = await directSvg.text();
  assert.ok(svgBody.includes('The Vindicaar'));

  // 4. Unknown model returns 404
  const notFound = await handleModelOgImageRequest(
    new Request('https://wowcosmos.com/og/model/unknown-boss-xyz.jpg'),
    { fetchFn: fetch404, edgeCache: null },
  );
  assert.equal(notFound.status, 404);
});
