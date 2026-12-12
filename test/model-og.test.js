import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadAllLocales } from '../src/i18n.js';
import { renderModelsPage } from '../scripts/models-page.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { OG_BOSSES, OG_SHOWCASE } from '../server/model-og-index.js';
import {
  escapeHtmlAttr,
  handleModelOgImageRequest,
  renderFallbackModelOgSvg,
  resolveModelOgMeta,
  resolveModelPageRoute,
  resolveModelsAliasRedirect,
  rewriteModelsPageOgHtml,
} from '../server/model-og.js';
import worker from '../server/worker.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

await loadAllLocales(['core']);

test('server/model-og-index.js stays lightweight (<160 KB) and covers all 186 showcase and 1095 boss models', () => {
  const indexPath = path.join(ROOT, 'server', 'model-og-index.js');
  const stats = fs.statSync(indexPath);
  assert.ok(stats.size > 10_000, 'model-og-index.js should be populated');
  assert.ok(stats.size < 160 * 1024, `model-og-index.js should stay under 160 KB (got ${(stats.size / 1024).toFixed(1)} KB)`);
  assert.equal(Object.keys(OG_SHOWCASE).length, Object.keys(showcase3DManifest).length, 'all showcase models indexed');
  assert.ok(Object.keys(OG_BOSSES).length >= 1095, 'all 1,095 bosses indexed');
});

test('resolveModelOgMeta resolves clean boss slugs, boss IDs, sub-models, showcase models, aliases, and rejects unknown IDs', () => {
  const lk = resolveModelOgMeta('boss-1636');
  assert.ok(lk);
  assert.equal(lk.id, 'boss-1636');
  assert.equal(lk.canonicalSlug, 'the-lich-king');
  assert.equal(lk.ogId, 'boss-1636');
  assert.equal(lk.name, 'The Lich King');
  assert.equal(lk.category, 'raid');
  assert.equal(lk.instance, 'Icecrown Citadel');
  assert.equal(lk.expansion, 'Wrath of the Lich King');
  assert.equal(lk.backdropId, 'icecrown');
  assert.match(lk.accentHex, /^#[0-9a-f]{6}$/i);
  assert.match(lk.bgHex, /^#[0-9a-f]{6}$/i);

  // Clean boss slug resolves identically to boss-1636
  const lkBySlug = resolveModelOgMeta('the-lich-king');
  assert.deepEqual(lkBySlug, lk);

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

  // Showcase entries (including newer wave models)
  const arthas = resolveModelOgMeta('arthas-lich-king');
  assert.ok(arthas);
  assert.equal(arthas.id, 'arthas-lich-king');
  assert.equal(arthas.canonicalSlug, 'arthas-lich-king');
  assert.equal(arthas.category, 'hero');

  const frostmourne = resolveModelOgMeta('frostmourne');
  assert.ok(frostmourne);
  assert.equal(frostmourne.canonicalSlug, 'frostmourne');
  assert.equal(frostmourne.category, 'weapon');

  const arator = resolveModelOgMeta('arator');
  assert.ok(arator);
  assert.equal(arator.canonicalSlug, 'arator');

  // Showcase aliases & canonical overrides
  assert.equal(resolveModelOgMeta('lich-king')?.canonicalSlug, 'arthas-lich-king');
  assert.equal(resolveModelOgMeta('arthas-menethil')?.canonicalSlug, 'arthas-lich-king');
  assert.equal(resolveModelOgMeta('vindicaar')?.canonicalSlug, 'the-vindicaar');
  assert.equal(resolveModelOgMeta('the-dark-portal')?.canonicalSlug, 'dark-portal');
  assert.equal(resolveModelOgMeta('garrosh')?.canonicalSlug, 'garrosh-hellscream');

  // Unknown / malformed IDs
  assert.equal(resolveModelOgMeta('not-a-real-model-xyz'), null);
  assert.equal(resolveModelOgMeta('boss-9999999'), null);
  assert.equal(resolveModelOgMeta(''), null);
  assert.equal(resolveModelOgMeta(null), null);
  assert.equal(resolveModelOgMeta('<script>alert(1)</script>'), null);
});

test('rewriteModelsPageOgHtml rewrites title, lore description, canonical, 5-locale hreflang, OG, Twitter, 3DModel JSON-LD, h1, and dossier cleanly', () => {
  const baseHtml = renderModelsPage('https://wowcosmos.com', 'en');
  const lk = resolveModelOgMeta('the-lich-king');
  const sampleDossier = {
    lore: 'Atop the Frozen Throne of Icecrown Citadel, Arthas Menethil commands the undead Scourge as the Lich King.',
    title: 'Raid Boss of Icecrown Citadel',
    faction: 'Icecrown Citadel',
    origin: 'Icecrown Citadel, Icecrown',
    era: 'Wrath of the Lich King',
    wiki: 'The_Lich_King',
    tagline: 'NO KING RULES FOREVER.',
    height: 6.06,
    anims: ['Stand', 'Ready', 'Attack', 'Cast', 'Roar', 'Death'],
    emitters: 4,
    file: 'bosses/1636.glb',
    atlas: '?floor=2&view=map#retail/icecrown-citadel',
    tourId: 'arthas-menethil',
    tourTitle: 'Arthas Menethil',
    related: [{ s: 'sindragosa', n: 'Sindragosa', c: 'raid' }],
  };
  const rewritten = rewriteModelsPageOgHtml(baseHtml, lk, {
    pathname: '/models/the-lich-king/',
    origin: 'https://wowcosmos.com',
    locale: 'en',
    dossier: sampleDossier,
  });

  assert.ok(rewritten.includes('<title>The Lich King · Interactive 3D Model &amp; Lore · WoWCosmos</title>'));
  assert.ok(rewritten.includes('<link rel="canonical" href="https://wowcosmos.com/models/the-lich-king/">'));
  assert.ok(rewritten.includes('<link rel="alternate" hreflang="fr" href="https://wowcosmos.com/fr/models/the-lich-king/">'));
  assert.ok(rewritten.includes('<link rel="alternate" hreflang="x-default" href="https://wowcosmos.com/models/the-lich-king/">'));
  assert.ok(rewritten.includes('Atop the Frozen Throne of Icecrown Citadel'));
  assert.ok(rewritten.includes('<meta property="og:url" content="https://wowcosmos.com/models/the-lich-king/">'));
  assert.ok(rewritten.includes('<meta property="og:image" content="https://wowcosmos.com/og/model/boss-1636.jpg">'));
  assert.ok(rewritten.includes('<meta property="og:image:type" content="image/jpeg">'));
  assert.ok(rewritten.includes('<meta property="og:image:width" content="1200">'));
  assert.ok(rewritten.includes('<meta property="og:image:height" content="630">'));
  assert.ok(rewritten.includes('"@type":"3DModel"'));
  assert.ok(rewritten.includes('"@type":"BreadcrumbList"'));
  assert.ok(rewritten.includes('https://models.wowcosmos.com/bosses/1636.glb'));
  assert.ok(rewritten.includes('NO KING RULES FOREVER.'));
  assert.ok(rewritten.includes('/models/sindragosa/'));
  assert.ok(rewritten.includes('data-initial-model="boss-1636"'));
  assert.match(rewritten, /class="model-dossier-link model-dossier-link--primary" href="\/atlas\/\?floor=2&amp;view=map#retail\/icecrown-citadel"/);

  // Boss with double quotes in name ("Captain" Cookie -> boss-93)
  const cookie = resolveModelOgMeta('boss-93');
  const cookieHtml = rewriteModelsPageOgHtml(baseHtml, cookie, { pathname: '/models/captain-cookie-deadmines/' });
  assert.ok(cookieHtml.includes('&quot;Captain&quot; Cookie'));
  assert.ok(!cookieHtml.includes('content=""Captain"'));

  // Synthetic XSS / regex $& injection resilience
  const xssMeta = {
    id: 'evil-test',
    canonicalSlug: 'evil-test',
    param: 'evil-test',
    ogId: 'evil-test',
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
  const safeHtml = rewriteModelsPageOgHtml(baseHtml, xssMeta, { pathname: '/models/evil-test/' });
  assert.ok(!safeHtml.includes('<script>alert(1)</script>'), 'no unescaped script tag');
  assert.ok(!safeHtml.includes('<img onerror=alert(1)>'), 'no unescaped img tag');
  assert.ok(safeHtml.includes(escapeHtmlAttr(xssMeta.name)));

  const safeSvg = renderFallbackModelOgSvg(xssMeta);
  assert.ok(!safeSvg.includes('<script>alert(1)</script>'), 'SVG fallback escapes XSS');
  assert.ok(safeSvg.includes('width="1200" height="630"'));
});

test('worker serves 200 OK dedicated /models/<slug>/ SSR pages across locales and 301-redirects non-canonical aliases', async () => {
  const enHtml = renderModelsPage('https://wowcosmos.com', 'en');
  const frHtml = renderModelsPage('https://wowcosmos.com', 'fr');
  const dossierJson = fs.readFileSync(path.join(ROOT, 'src', 'models-dossier.json'), 'utf8');

  const env = {
    ASSETS: {
      async fetch(req) {
        const u = new URL(req.url);
        if (u.pathname === '/models-dossier.json') {
          return new Response(dossierJson, {
            status: 200,
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
          });
        }
        const body = u.pathname.startsWith('/fr/') ? frHtml : enHtml;
        return new Response(body, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      },
    },
  };

  // Dedicated canonical boss page (/models/the-lich-king/) -> 200 OK with full SSR dossier
  const resBossSlug = await worker.fetch(new Request('https://wowcosmos.com/models/the-lich-king/'), env, {});
  assert.equal(resBossSlug.status, 200);
  const bossSlugBody = await resBossSlug.text();
  assert.ok(bossSlugBody.includes('<link rel="canonical" href="https://wowcosmos.com/models/the-lich-king/">'));
  assert.ok(bossSlugBody.includes('<meta property="og:image" content="https://wowcosmos.com/og/model/boss-1636.jpg">'));
  assert.ok(bossSlugBody.includes('"@type":"3DModel"'));
  assert.ok(bossSlugBody.includes('Icecrown Citadel'));
  assert.match(bossSlugBody, /class="model-dossier-link model-dossier-link--primary" href="\/atlas\/retail\/icecrown-citadel\/"/);

  // Dedicated localized showcase page (/fr/models/frostmourne/) -> 200 OK
  const resFrSlug = await worker.fetch(new Request('https://wowcosmos.com/fr/models/frostmourne/'), env, {});
  assert.equal(resFrSlug.status, 200);
  const frSlugBody = await resFrSlug.text();
  assert.ok(frSlugBody.includes('<link rel="canonical" href="https://wowcosmos.com/fr/models/frostmourne/">'));
  assert.ok(frSlugBody.includes('<meta property="og:image" content="https://wowcosmos.com/og/model/frostmourne.jpg">'));
  assert.ok(frSlugBody.includes('hreflang="en" href="https://wowcosmos.com/models/frostmourne/"'));
  assert.match(frSlugBody, /class="model-dossier-link model-dossier-link--primary" href="\/fr\/atlas\/retail\/icecrown-citadel\/"/);

  const resAlexstrasza = await worker.fetch(new Request('https://wowcosmos.com/de/models/alexstrasza/'), env, {});
  assert.equal(resAlexstrasza.status, 200);
  assert.match(await resAlexstrasza.text(), /href="\/de\/dragonflight\/dragon-isles\/thaldraszus\/valdrakken\/#retail\/dragon-isles\/thaldraszus\/valdrakken"/);

  // Legacy query URL (/models/?model=boss-1636) -> 200 OK with canonical pointing to /models/the-lich-king/
  const resLegacyQuery = await worker.fetch(new Request('https://wowcosmos.com/models/?model=boss-1636'), env, {});
  assert.equal(resLegacyQuery.status, 200);
  const legacyBody = await resLegacyQuery.text();
  assert.ok(legacyBody.includes('<link rel="canonical" href="https://wowcosmos.com/models/the-lich-king/">'));
  assert.ok(legacyBody.includes('<meta property="og:image" content="https://wowcosmos.com/og/model/boss-1636.jpg">'));

  // Non-canonical aliases & missing trailing slashes -> 301 redirect to canonical /models/<slug>/
  const resBossIdAlias = await worker.fetch(new Request('https://wowcosmos.com/models/boss-1636/'), env, {});
  assert.equal(resBossIdAlias.status, 301);
  assert.equal(resBossIdAlias.headers.get('Location'), 'https://wowcosmos.com/models/the-lich-king/');

  const resLocAlias = await worker.fetch(new Request('https://wowcosmos.com/fr/models/vindicaar'), env, {});
  assert.equal(resLocAlias.status, 301);
  assert.equal(resLocAlias.headers.get('Location'), 'https://wowcosmos.com/fr/models/the-vindicaar/');

  const resDupOverride = await worker.fetch(new Request('https://wowcosmos.com/models/arthas-menethil/'), env, {});
  assert.equal(resDupOverride.status, 301);
  assert.equal(resDupOverride.headers.get('Location'), 'https://wowcosmos.com/models/arthas-lich-king/');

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

  // Reserved subpaths (/models/embed/, /models/embed-docs/) are NOT treated as model slugs
  assert.equal(resolveModelPageRoute(new URL('https://wowcosmos.com/models/embed/')), null);
  assert.equal(resolveModelPageRoute(new URL('https://wowcosmos.com/models/embed-docs/')), null);
  assert.equal(resolveModelsAliasRedirect(new URL('https://wowcosmos.com/models/embed/')), null);
});

test('handleModelOgImageRequest proxies R2 JPEG with edge caching, raster PNG fallback with ASSETS, and SVG on .svg', async () => {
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

  // 2. R2 404 with ASSETS binding -> valid raster PNG fallback for social scrapers
  const fetch404 = async () => new Response('Not Found', { status: 404 });
  const fakePng = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
  const fakeAssets = {
    async fetch(req) {
      assert.equal(new URL(req.url).pathname, '/social/models.png');
      return new Response(fakePng, { status: 200, headers: { 'Content-Type': 'image/png' } });
    },
  };
  const rasterFallback = await handleModelOgImageRequest(
    new Request('https://wowcosmos.com/og/model/boss-1590.jpg'),
    { fetchFn: fetch404, edgeCache: null, assets: fakeAssets },
  );
  assert.equal(rasterFallback.status, 200);
  assert.equal(rasterFallback.headers.get('Content-Type'), 'image/png');
  assert.equal(rasterFallback.headers.get('X-WoWCosmos-OG-Source'), 'raster-fallback');

  // 3. Direct .svg request skips R2
  let svgFetchCalled = false;
  const svgRes = await handleModelOgImageRequest(
    new Request('https://wowcosmos.com/og/model/arthas-lich-king.svg'),
    { fetchFn: async () => { svgFetchCalled = true; return new Response('', { status: 500 }); }, edgeCache: null },
  );
  assert.equal(svgRes.status, 200);
  assert.equal(svgFetchCalled, false);
  assert.equal(svgRes.headers.get('Content-Type'), 'image/svg+xml; charset=utf-8');
});

test('localized legacy submodel redirects preserve their variant and other view settings', () => {
  const legacy = resolveModelPageRoute(new URL('https://wowcosmos.com/FR/models/BOSS-154-1/?camera=closeup'));
  assert.equal(legacy.action, 'redirect');
  assert.equal(legacy.location, 'https://wowcosmos.com/fr/models/the-conclave-of-wind/?camera=closeup&variant=1');
  assert.equal(resolveModelOgMeta('boss-154-1').param, 'boss-154-1');
  assert.equal(resolveModelOgMeta('boss-154-1', 0).param, 'boss-154');
  assert.equal(resolveModelPageRoute(new URL(legacy.location)).meta.param, 'boss-154-1');
});

test('a broken edge cache or a non-image upstream response still produces a share image', async () => {
  const request = new Request('https://wowcosmos.com/og/model/boss-1636.jpg');
  const edgeCache = {
    async match() { throw new Error('Cache unavailable'); },
    async put() { throw new Error('Cache full'); },
  };
  const jpeg = new Uint8Array([255, 216, 255, 224]);
  const image = await handleModelOgImageRequest(request, {
    edgeCache,
    fetchFn: async () => new Response(jpeg, { headers: { 'Content-Type': 'image/jpeg' } }),
  });
  assert.equal(image.headers.get('X-WoWCosmos-OG-Source'), 'r2-3d');
  assert.deepEqual(new Uint8Array(await image.arrayBuffer()), jpeg);

  const fallback = await handleModelOgImageRequest(request, {
    edgeCache,
    fetchFn: async () => new Response('<html>Temporary error</html>', { headers: { 'Content-Type': 'text/html' } }),
  });
  assert.equal(fallback.headers.get('X-WoWCosmos-OG-Source'), 'svg-fallback');
  assert.match(await fallback.text(), /^<svg/);
});
