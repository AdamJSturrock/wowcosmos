import assert from 'node:assert/strict';
import test from 'node:test';
import { LOCALES, loadAllLocales, localizePath } from '../src/i18n.js';
import { modelsEmbedDocsPath, modelsEmbedPath } from '../src/library-paths.js';
import { renderModelsEmbedPage } from '../scripts/models-embed-page.js';
import {
  FEATURED_PLAYGROUND_MODELS,
  renderModelsEmbedDocsPage,
  URL_PARAM_DOCS,
} from '../scripts/models-embed-docs-page.js';
import { renderModelsPage } from '../scripts/models-page.js';
import {
  buildWatchUrl,
  normalizeHexColor,
  parseEmbedParams,
} from '../src/models-embed.js';
import {
  buildEmbedUrl,
  buildIframeSnippet,
} from '../src/models-embed-docs.js';
import worker from '../server/worker.js';

const productionOrigin = 'https://wowcosmos.com';

await loadAllLocales(['core']);

test('library-paths exports /models/embed/ and /models/embed-docs/', () => {
  assert.equal(modelsEmbedPath, '/models/embed/');
  assert.equal(modelsEmbedDocsPath, '/models/embed-docs/');
});

test('renderModelsEmbedPage renders frameless YouTube-style player with assets, controls, and branded WoWCosmos badge', () => {
  const html = renderModelsEmbedPage(productionOrigin, 'en');
  assert.match(html, /<link rel="stylesheet" href="\/src\/models-embed\.css">/);
  assert.match(html, /<script type="module" src="\/src\/models-embed\.js"><\/script>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/models\/embed\/">/);
  assert.match(html, /data-embed-stage/);
  assert.match(html, /data-embed-canvas/);
  assert.match(html, /data-embed-controls="full"/);
  assert.match(html, /data-embed-controls="minimal"/);
  assert.match(html, /data-embed-brand/);
  assert.match(html, /https:\/\/wowcosmos\.com\/models\/\?model=arthas-menethil/);
  assert.match(html, /View on WoWCosmos/);
  assert.match(html, /target="_blank"[\s\S]*rel="noopener noreferrer"/);
  assert.doesNotMatch(html, /class="site-masthead"/, 'embed player must be frameless without site nav');
  assert.doesNotMatch(html, /—/, 'embed page avoids em-dash');

  for (const locale of LOCALES) {
    const locHtml = renderModelsEmbedPage(productionOrigin, locale);
    const expectedCanonical = new URL(localizePath(modelsEmbedPath, locale), productionOrigin).href;
    assert.match(locHtml, new RegExp(`<html lang="${locale}"`));
    assert.ok(locHtml.includes(`<link rel="canonical" href="${expectedCanonical}">`));
    assert.doesNotMatch(locHtml, /—/);
  }
});

test('parseEmbedParams, normalizeHexColor, and buildWatchUrl support all query params and aliases', () => {
  assert.equal(normalizeHexColor('1A2B3C'), '#1a2b3c');
  assert.equal(normalizeHexColor('#ff00aa'), '#ff00aa');
  assert.equal(normalizeHexColor('invalid'), null);

  const defaults = parseEmbedParams('');
  assert.equal(defaults.model, 'arthas-menethil');
  assert.equal(defaults.variant, 0);
  assert.equal(defaults.bgMode, 'studio');
  assert.equal(defaults.transparent, false);
  assert.equal(defaults.style, 'classic');
  assert.equal(defaults.lighting, 'gold');
  assert.equal(defaults.anim, 'Stand');
  assert.equal(defaults.autoplay, true);
  assert.equal(defaults.turntable, true);
  assert.equal(defaults.pedestal, true);
  assert.equal(defaults.particles, true);
  assert.equal(defaults.controls, '1');
  assert.equal(defaults.title, true);
  assert.equal(defaults.speed, 1);

  const transparentCustom = parseEmbedParams(
    '?model=boss-1609&variant=2&bg=transparent&style=comic&lighting=void&anim=Roar&autoplay=0&spin=0&fx=0&controls=minimal&title=0&speed=0.5',
  );
  assert.equal(transparentCustom.model, 'boss-1609');
  assert.equal(transparentCustom.variant, 2);
  assert.equal(transparentCustom.bgMode, 'transparent');
  assert.equal(transparentCustom.transparent, true);
  assert.equal(transparentCustom.pedestal, false, 'pedestal defaults to false when bg=transparent');
  assert.equal(transparentCustom.style, 'comic');
  assert.equal(transparentCustom.lighting, 'void');
  assert.equal(transparentCustom.anim, 'Roar');
  assert.equal(transparentCustom.autoplay, false);
  assert.equal(transparentCustom.turntable, false);
  assert.equal(transparentCustom.particles, false);
  assert.equal(transparentCustom.controls, 'minimal');
  assert.equal(transparentCustom.title, false);
  assert.equal(transparentCustom.speed, 0.5);

  const customHex = parseEmbedParams('?model=the-vindicaar&bg=1a1628&controls=0&pedestal=0');
  assert.equal(customHex.bgMode, 'custom');
  assert.equal(customHex.bgHex, '#1a1628');
  assert.equal(customHex.controls, '0');
  assert.equal(customHex.pedestal, false);

  const watchUrl = buildWatchUrl({
    model: 'boss-1609',
    variant: 1,
    style: 'comic',
    lighting: 'frost',
  });
  assert.equal(
    watchUrl,
    'https://wowcosmos.com/models/?model=boss-1609&variant=1&style=comic&lighting=frost',
  );
});

test('buildEmbedUrl and buildIframeSnippet generate clean embed URLs and fixed/responsive HTML', () => {
  const url = buildEmbedUrl({
    model: 'illidan-stormrage',
    bg: 'transparent',
    style: 'comic',
    lighting: 'fel',
    turntable: false,
    pedestal: false,
    controls: 'minimal',
  });
  assert.equal(
    url,
    'https://wowcosmos.com/models/embed/?model=illidan-stormrage&bg=transparent&style=comic&lighting=fel&turntable=0&controls=minimal',
  );

  const fixed = buildIframeSnippet({ model: 'arthas-paladin', size: 'compact' }, { title: 'Paladin Arthas' });
  assert.match(fixed, /width="560"/);
  assert.match(fixed, /height="380"/);
  assert.match(fixed, /loading="lazy"/);
  assert.match(fixed, /allow="fullscreen; accelerometer"/);
  assert.match(fixed, /allowfullscreen/);

  const responsive = buildIframeSnippet({ model: 'the-vindicaar', size: 'responsive' });
  assert.match(responsive, /aspect-ratio:16\/9/);
  assert.match(responsive, /https:\/\/wowcosmos\.com\/models\/embed\/\?model=the-vindicaar/);
});

test('renderModelsEmbedDocsPage renders live playground, complete parameter docs, catalog manifests, and postMessage API', () => {
  const html = renderModelsEmbedDocsPage(productionOrigin, 'en');
  assert.match(html, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/models\/embed-docs\/">/);
  assert.match(html, /<link rel="stylesheet" href="\/src\/models-embed-docs\.css">/);
  assert.match(html, /<script type="module" src="\/src\/models-embed-docs\.js"><\/script>/);
  assert.match(html, /class="site-masthead"/);
  assert.match(html, /id="playground"/);
  assert.match(html, /data-pg-iframe/);
  assert.match(html, /tabindex="0" role="region" aria-labelledby="embed-params-caption"/);
  assert.match(html, /https:\/\/models\.wowcosmos\.com\/manifest\.json/);
  assert.match(html, /https:\/\/models\.wowcosmos\.com\/showcase-manifest\.json/);
  assert.match(html, /wowcosmos-3d:ready/);
  assert.match(html, /action: &#39;playClip&#39;|action: 'playClip'/);
  assert.match(html, /Blizzard Entertainment/);
  assert.doesNotMatch(html, /—/, 'embed docs page avoids em-dash');

  const expectedParams = [
    'model', 'variant', 'bg', 'style', 'lighting', 'anim',
    'autoplay', 'turntable', 'pedestal', 'particles', 'controls', 'title', 'speed',
  ];
  assert.equal(URL_PARAM_DOCS.length, expectedParams.length);
  for (const param of expectedParams) {
    assert.ok(html.includes(`<code>${param}</code>`), `docs table includes parameter ${param}`);
  }

  assert.ok(FEATURED_PLAYGROUND_MODELS.length >= 10);
  for (const item of FEATURED_PLAYGROUND_MODELS) {
    assert.ok(html.includes(`data-pg-preset="${item.param}"`), `playground includes featured model ${item.param}`);
  }

  for (const locale of LOCALES) {
    const locHtml = renderModelsEmbedDocsPage(productionOrigin, locale);
    const expectedCanonical = new URL(localizePath(modelsEmbedDocsPath, locale), productionOrigin).href;
    assert.ok(locHtml.includes(`<link rel="canonical" href="${expectedCanonical}">`));
    assert.doesNotMatch(locHtml, /—/);
  }
});

test('renderModelsPage includes </> Embed button, native closedby="any" dialog, preview iframe, and /models/embed-docs/ link', () => {
  const html = renderModelsPage(productionOrigin, 'en');
  assert.match(html, /data-model-embed/);
  assert.match(html, /id="models-embed-dialog"/);
  assert.match(html, /class="models-embed-dialog"/);
  assert.match(html, /closedby="any"/);
  assert.match(html, /aria-labelledby="models-embed-title"/);
  assert.match(html, /class="embed-preview-frame"/);
  assert.match(html, /data-embed-copy-code/);
  assert.match(html, /data-embed-copy-url/);
  assert.match(html, /href="\/models\/embed-docs\/"/);
  assert.doesNotMatch(html, /id="models-embed-dialog"[^>]*role="dialog"/, 'native modal dialog avoids redundant role="dialog"');
  assert.doesNotMatch(html, /id="models-embed-dialog"[^>]*aria-modal/, 'native modal dialog avoids redundant aria-modal');
  assert.doesNotMatch(html, /—/);
});

test('worker serves /models/embed/ and localized embed paths with frame-ancestors * and without X-Frame-Options', async () => {
  const paths = [
    '/models/embed/',
    '/models/embed/?model=arthas-menethil',
    '/fr/models/embed/',
    '/de/models/embed/',
    '/es/models/embed/',
    '/it/models/embed/',
  ];

  const env = {
    ASSETS: {
      async fetch() {
        return new Response('<html>embed</html>', {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'X-Frame-Options': 'SAMEORIGIN',
          },
        });
      },
    },
  };

  for (const path of paths) {
    const req = new Request(`https://wowcosmos.com${path}`);
    const res = await worker.fetch(req, env, {});
    assert.equal(res.status, 200, `expected 200 for ${path}`);
    assert.equal(res.headers.get('Content-Security-Policy'), 'frame-ancestors *', `CSP allows framing for ${path}`);
    assert.equal(res.headers.get('X-Frame-Options'), null, `X-Frame-Options must be stripped for ${path}`);
  }
});
