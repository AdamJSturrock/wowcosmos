import assert from 'node:assert/strict';
import test from 'node:test';
import { LOCALES, loadAllLocales, localizePath } from '../src/i18n.js';
import { modelsEmbedDocsPath, modelsEmbedPath } from '../src/library-paths.js';
import { renderModelsEmbedPage } from '../scripts/models-embed-page.js';
import {
  FEATURED_PLAYGROUND_MODELS,
  LIVE_EMBED_EXAMPLES,
  renderModelsEmbedDocsPage,
  URL_PARAM_DOCS,
} from '../scripts/models-embed-docs-page.js';
import { renderModelsPage } from '../scripts/models-page.js';
import {
  buildWatchUrl,
  normalizeCameraViewPayload,
  normalizeHexColor,
  parseEmbedParams,
  resolveEmbedTarget,
  SUPPORTED_POSTMESSAGE_ACTIONS,
  VALID_CAMERA_PRESETS,
} from '../src/models-embed.js';
import {
  applyPreviewFrameSize,
  buildEmbedUrl,
  buildIframeSnippet,
  copyModelText,
  createPreviewCameraCapture,
  getPreviewFrameGeometry,
} from '../src/models-embed-docs.js';
import worker from '../server/worker.js';
import { modelAppearance, readCompareAppearance, writeComparison } from '../src/models-view-state.js';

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
  assert.match(html, /data-embed-mobile-controls="closed"/);
  assert.match(html, /data-embed-controls-toggle[^>]*aria-expanded="false"[^>]*aria-controls="embed-controls-full"/);
  assert.match(html, /data-embed-controls-close/);
  assert.match(html, /data-embed-brand/);
  assert.match(html, /https:\/\/wowcosmos\.com\/models\/\?model=arthas-menethil/);
  assert.match(html, /src="\/src\/brand-masthead\.webp"/);
  assert.match(html, /Powered by/);
  assert.match(html, /alt="WoWCosmos"/);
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

test('parseEmbedParams, normalizeHexColor, and buildWatchUrl support bg=auto, Warcraft chamber IDs, camera presets, and aliases', () => {
  assert.equal(normalizeHexColor('1A2B3C'), '#1a2b3c');
  assert.equal(normalizeHexColor('#ff00aa'), '#ff00aa');
  assert.equal(normalizeHexColor('invalid'), null);

  const defaults = parseEmbedParams('');
  assert.equal(defaults.model, 'arthas-menethil');
  assert.equal(defaults.variant, 0);
  assert.equal(defaults.bg, 'obsidian');
  assert.equal(defaults.bgMode, 'obsidian');
  assert.equal(defaults.transparent, false);
  assert.equal(defaults.style, 'classic');
  assert.equal(defaults.lighting, 'gold');
  assert.equal(defaults.camera, 'full');
  assert.equal(defaults.anim, 'Ready');
  assert.equal(defaults.autoplay, true);
  assert.equal(defaults.turntable, true);
  assert.equal(defaults.pedestal, true);
  assert.equal(defaults.particles, true);
  assert.equal(defaults.controls, '1');
  assert.equal(defaults.title, true);
  assert.equal(defaults.speed, 1);

  const chamberParams = parseEmbedParams(
    '?model=boss-1636&bg=icecrown&lighting=celestial&camera=portrait&controls=1',
  );
  assert.equal(chamberParams.bg, 'icecrown');
  assert.equal(chamberParams.bgMode, 'chamber');
  assert.equal(chamberParams.bgChamberId, 'icecrown');
  assert.equal(chamberParams.transparent, false);
  assert.equal(chamberParams.lighting, 'celestial');
  assert.equal(chamberParams.camera, 'portrait');

  const blackTemple = parseEmbedParams('?model=boss-1590&bg=black-temple&camera=hero&speed=0.75');
  assert.equal(blackTemple.bgMode, 'chamber');
  assert.equal(blackTemple.bgChamberId, 'black-temple');
  assert.equal(blackTemple.camera, 'hero');
  assert.equal(blackTemple.speed, 0.75);

  const studioModes = ['obsidian', 'slate', 'parchment', 'studio', 'auto'];
  for (const mode of studioModes) {
    const parsed = parseEmbedParams(`?bg=${mode}`);
    assert.equal(parsed.bgMode, mode);
    assert.equal(parsed.transparent, false);
  }

  const transparentCustom = parseEmbedParams(
    '?model=boss-1609&variant=2&bg=transparent&style=comic&lighting=void&camera=back&anim=Roar&autoplay=0&spin=0&fx=0&controls=minimal&title=0&speed=0.5',
  );
  assert.equal(transparentCustom.model, 'boss-1609');
  assert.equal(transparentCustom.variant, 2);
  assert.equal(transparentCustom.bgMode, 'transparent');
  assert.equal(transparentCustom.transparent, true);
  assert.equal(transparentCustom.pedestal, false, 'pedestal defaults to false when bg=transparent');
  assert.equal(transparentCustom.style, 'comic');
  assert.equal(transparentCustom.lighting, 'void');
  assert.equal(transparentCustom.camera, 'back');
  assert.equal(transparentCustom.anim, 'Roar');
  assert.equal(transparentCustom.autoplay, false);
  assert.equal(transparentCustom.turntable, false);
  assert.equal(transparentCustom.particles, false);
  assert.equal(transparentCustom.controls, 'minimal');
  assert.equal(transparentCustom.title, false);
  assert.equal(transparentCustom.speed, 0.5);

  const customHex = parseEmbedParams('?model=the-vindicaar&bg=1a1628&controls=0&pedestal=0&camera=invalid');
  assert.equal(customHex.bgMode, 'custom');
  assert.equal(customHex.bgHex, '#1a1628');
  assert.equal(customHex.controls, '0');
  assert.equal(customHex.pedestal, false);
  assert.equal(customHex.camera, 'full', 'invalid camera preset falls back to full');

  const watchUrl = buildWatchUrl({
    model: 'boss-1609',
    variant: 1,
    bg: 'icecrown',
    style: 'comic',
    lighting: 'frost',
    camera: 'closeup',
  });
  assert.equal(
    watchUrl,
    'https://wowcosmos.com/models/?model=boss-1609&variant=1&bg=icecrown&style=comic&lighting=frost&camera=closeup',
  );

  // Verify all 8 curated camera shot presets
  assert.deepEqual(VALID_CAMERA_PRESETS, ['full', 'hero', 'portrait', 'closeup', 'distant', 'low', 'side', 'back']);
  for (const preset of VALID_CAMERA_PRESETS) {
    const p = parseEmbedParams(`?model=arthas-death-knight&camera=${preset}`);
    assert.equal(p.camera, preset, `camera preset ${preset} parses cleanly`);
  }

  // Verify exact custom orbit, pan, and zoom parsing + safe clamping
  const customCam = parseEmbedParams(
    '?model=arthas-death-knight&style=comic&lighting=frost&yaw=22.4&pitch=-12.5&zoom=0.32&panX=0.15&panY=0.38',
  );
  assert.equal(customCam.hasCustomCamera, true);
  assert.equal(customCam.yaw, 22.4);
  assert.equal(customCam.pitch, -12.5);
  assert.equal(customCam.zoom, 0.32);
  assert.equal(customCam.panX, 0.15);
  assert.equal(customCam.panY, 0.38);

  const clampedCam = parseEmbedParams('?yaw=999&pitch=-999&zoom=0.01&panX=8&panY=-8');
  assert.equal(clampedCam.yaw, 180);
  assert.equal(clampedCam.pitch, -75);
  assert.equal(clampedCam.zoom, 0.2);
  assert.equal(clampedCam.panX, 1.5);
  assert.equal(clampedCam.panY, -1.5);

  const watchCustomCam = buildWatchUrl({
    model: 'arthas-death-knight',
    style: 'comic',
    lighting: 'frost',
    yaw: 18,
    pitch: -4,
    zoom: 0.32,
    panY: 0.35,
  });
  assert.equal(
    watchCustomCam,
    'https://wowcosmos.com/models/?model=arthas-death-knight&style=comic&lighting=frost&yaw=18&pitch=-4&zoom=0.32&panY=0.35',
  );
});

test('a shared comparison preserves the selected appearance across swaps and clears it on exit', () => {
  const params = new URLSearchParams('variant=3&compare=old&cwield=old');
  const state = {
    compareItem: { param: 'hero-example' },
    compareResolved: { activeModelIndex: 2, activeTintIndex: 3, activeWieldMode: 'single' },
    compareScaleMode: 'fitted',
    compareHeightSource: 'natural',
  };
  writeComparison(params, state);
  assert.equal(params.get('compare'), state.compareItem.param);
  assert.equal(params.get('cscale'), 'fitted');
  assert.equal(params.get('chsrc'), 'natural');
  assert.deepEqual(readCompareAppearance(params), {
    variantIndex: 2, tintIndex: 3, wieldMode: 'single',
  });
  assert.deepEqual(modelAppearance(state.compareResolved), readCompareAppearance(params));
  writeComparison(params, { compareItem: { param: 'boss-1636' } });
  assert.equal(params.toString(), 'variant=3&compare=boss-1636');
  writeComparison(params, {});
  assert.equal(params.toString(), 'variant=3');
  assert.deepEqual(readCompareAppearance(new URLSearchParams('cvariant=-1&ctint=bad')),
    { variantIndex: 0, tintIndex: 0, wieldMode: null });
});

test('embed links carry the chosen appearance and explicit lighting into the full viewer', () => {
  const url = buildEmbedUrl({ model: 'hero-example', variant: 3, tint: 2, wield: 'single', lighting: 'gold', yaw: 42 });
  const parsed = parseEmbedParams(new URL(url).search);
  assert.equal(parsed.lightingExplicit, true);
  const watch = new URL(buildWatchUrl(parsed));
  assert.equal(watch.pathname, '/models/');
  assert.deepEqual(Object.fromEntries(watch.searchParams), {
    model: 'hero-example', variant: '3', tint: '2', wield: 'single', lighting: 'gold', yaw: '42',
  });
  assert.equal(parseEmbedParams('?model=hero-example').lightingExplicit, false);
});

test('denied clipboard access falls back inside a modal and never reports a failed copy as successful', async () => {
  const events = [];
  const field = {
    style: {},
    focus() { events.push('focus'); },
    select() { events.push('select'); },
    remove() { events.push('remove'); },
  };
  const modal = { append(el) { assert.equal(el, field); events.push('append'); } };
  const button = {
    closest() { return modal; },
    focus() { events.push('restore'); },
    ownerDocument: {
      defaultView: { navigator: { clipboard: { async writeText() { throw new Error('Permission denied'); } } } },
      createElement() { return field; },
      execCommand(cmd) { events.push(cmd); return false; },
    },
  };
  assert.equal(await copyModelText('Shared model', button), false);
  assert.equal(field.value, 'Shared model');
  assert.deepEqual(events, ['append', 'focus', 'select', 'copy', 'remove', 'restore']);
  button.ownerDocument.execCommand = () => true;
  assert.equal(await copyModelText('Shared model', button), true);
});

test('embed player exports full postMessage Control API including setCameraView and getCamera', () => {
  const required = [
    'setBackdrop', 'bg', 'setCamera', 'camera', 'setCameraView', 'getCamera',
    'setPedestal', 'setStyle', 'setLighting', 'setAnimation', 'playClip', 'play', 'pause',
    'setTurntable', 'setParticles', 'setModel', 'loadModel', 'resetCamera',
  ];
  for (const action of required) {
    assert.ok(SUPPORTED_POSTMESSAGE_ACTIONS.includes(action), `postMessage API supports ${action}`);
  }

  assert.deepEqual(
    normalizeCameraViewPayload({ yaw: 24.55, pitch: -90, zoom: 5, panX: 0.2, panY: 'bad' }),
    { yaw: 24.6, pitch: -75, zoom: 3, panX: 0.2, panY: null },
  );
  assert.equal(normalizeCameraViewPayload({ yaw: 'NaN' }), null);
});

test('buildEmbedUrl, buildIframeSnippet, and size presets update both preview frame geometry and embed HTML', () => {
  const url = buildEmbedUrl({
    model: 'illidan-stormrage',
    bg: 'black-temple',
    style: 'comic',
    lighting: 'fel',
    camera: 'closeup',
    turntable: false,
    pedestal: true,
    controls: 'minimal',
  });
  assert.equal(
    url,
    'https://wowcosmos.com/models/embed/?model=illidan-stormrage&bg=black-temple&style=comic&lighting=fel&camera=closeup&turntable=0&controls=minimal',
  );

  const customCamUrl = buildEmbedUrl({
    model: 'arthas-death-knight',
    style: 'comic',
    lighting: 'frost',
    useCustomCamera: true,
    yaw: 15,
    pitch: -3,
    zoom: 0.3,
    panX: 0,
    panY: 0.36,
  });
  assert.equal(
    customCamUrl,
    'https://wowcosmos.com/models/embed/?model=arthas-death-knight&style=comic&lighting=frost&yaw=15&pitch=-3&zoom=0.3&panY=0.36',
  );

  const transparentUrl = buildEmbedUrl({
    model: 'frostmourne',
    bg: 'transparent',
    pedestal: false,
    controls: '0',
    title: false,
    camera: 'hero',
  });
  assert.equal(
    transparentUrl,
    'https://wowcosmos.com/models/embed/?model=frostmourne&bg=transparent&camera=hero&controls=0&title=0',
  );

  const fixed = buildIframeSnippet({ model: 'arthas-paladin', size: 'compact' }, { title: 'Paladin Arthas' });
  assert.match(fixed, /width="560"/);
  assert.match(fixed, /height="380"/);
  assert.match(fixed, /loading="lazy"/);
  assert.match(fixed, /allow="fullscreen; accelerometer"/);
  assert.match(fixed, /allowfullscreen/);

  const square = buildIframeSnippet({ model: 'frostmourne', size: 'square' });
  assert.match(square, /width="400"/);
  assert.match(square, /height="400"/);

  const card = buildIframeSnippet({ model: 'invincible', size: 'card' });
  assert.match(card, /width="320"/);
  assert.match(card, /height="420"/);

  const responsive = buildIframeSnippet({ model: 'the-vindicaar', size: 'responsive' });
  assert.match(responsive, /aspect-ratio:16\/9/);
  assert.match(responsive, /https:\/\/wowcosmos\.com\/models\/embed\/\?model=the-vindicaar/);

  // Verify live preview shell geometry resizing for every size preset
  const mockShell = { dataset: {}, style: {} };
  const mockBadge = { textContent: '' };

  const geomSquare = applyPreviewFrameSize(mockShell, 'square', mockBadge);
  assert.equal(geomSquare.width, '400px');
  assert.equal(geomSquare.height, '400px');
  assert.equal(mockShell.style.width, '400px');
  assert.equal(mockShell.style.height, '400px');
  assert.equal(mockShell.dataset.sizePreset, 'square');
  assert.equal(mockBadge.textContent, '400 × 400 px');

  const geomCard = applyPreviewFrameSize(mockShell, 'card', mockBadge);
  assert.equal(geomCard.width, '320px');
  assert.equal(geomCard.height, '420px');
  assert.equal(mockShell.style.width, '320px');
  assert.equal(mockShell.style.height, '420px');
  assert.equal(mockBadge.textContent, '320 × 420 px');

  const geomResp = applyPreviewFrameSize(mockShell, 'responsive', mockBadge);
  assert.equal(geomResp.responsive, true);
  assert.equal(mockShell.style.width, '100%');
  assert.equal(mockShell.style.height, '');
  assert.equal(mockShell.style.aspectRatio, '16 / 9');
  assert.equal(mockBadge.textContent, '16:9 Responsive');

  assert.equal(getPreviewFrameGeometry('standard').label, '800 × 520 px');
});

test('renderModelsEmbedDocsPage renders live playground with 8 camera presets, capture view controls, size badge, 8 live examples, and full parameter docs', () => {
  const html = renderModelsEmbedDocsPage(productionOrigin, 'en');
  assert.match(html, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/models\/embed-docs\/">/);
  assert.match(html, /<link rel="stylesheet" href="\/src\/models-embed-docs\.css">/);
  assert.match(html, /<script type="module" src="\/src\/models-embed-docs\.js"><\/script>/);
  assert.match(html, /class="site-masthead"/);
  assert.match(html, /id="playground"/);
  assert.match(html, /id="examples"/);
  assert.match(html, /data-pg-iframe/);
  assert.match(html, /data-pg-size-badge/);
  assert.match(html, /data-pg-bg-select/);
  for (const preset of VALID_CAMERA_PRESETS) {
    assert.ok(html.includes(`data-pg-camera="${preset}"`), `playground includes camera shot preset ${preset}`);
  }
  assert.match(html, /data-pg-capture-camera/, 'playground includes Use Preview Angle capture button');
  assert.match(html, /data-pg-cam-yaw/, 'playground includes Orbit yaw slider');
  assert.match(html, /data-pg-cam-zoom/, 'playground includes Zoom slider');
  assert.match(html, /data-pg-cam-pany/, 'playground includes Pan Y slider');
  assert.match(html, /data-pg-light-opt="celestial"/);
  assert.match(html, /tabindex="0" role="region" aria-labelledby="embed-params-caption"/);
  assert.match(html, /https:\/\/models\.wowcosmos\.com\/manifest\.json/);
  assert.match(html, /https:\/\/models\.wowcosmos\.com\/showcase-manifest\.json/);
  assert.match(html, /wowcosmos-3d:ready/);
  assert.match(html, /action: &#39;playClip&#39;|action: 'playClip'/);
  assert.match(html, /action: &#39;setBackdrop&#39;|action: 'setBackdrop'/);
  assert.match(html, /Blizzard Entertainment/);
  assert.doesNotMatch(html, /—/, 'embed docs page avoids em-dash');

  // Verify all 8 distinct live example iframes including Arthas Death Knight Face Close-Up
  assert.equal(LIVE_EMBED_EXAMPLES.length, 8);
  for (const ex of LIVE_EMBED_EXAMPLES) {
    assert.ok(html.includes(`data-example-card="${ex.id}"`), `examples gallery includes card ${ex.id}`);
    assert.ok(html.includes(ex.query.replaceAll('&', '&amp;')), `example ${ex.id} embeds live iframe URL query`);
  }
  const lazyExampleIframes = html.match(/class="example-iframe"[\s\S]*?loading="lazy"/g) || [];
  assert.equal(lazyExampleIframes.length, 8, 'all 8 live example iframes use loading="lazy"');
  assert.match(html, /data-example-transparent="true"/, 'transparent example renders over custom gradient card');
  assert.match(html, /data-api-demo-iframe/, 'example 7 renders live postMessage API demo iframe');
  assert.match(html, /data-api-demo-action="setBackdrop"/, 'example 7 includes chamber backdrop API buttons');
  assert.match(html, /data-api-demo-action="setCameraView"/, 'example 7 includes custom orbit/zoom API button');
  assert.match(html, /data-api-demo-action="setModel"/, 'example 7 includes model switch API buttons');
  assert.match(html, /data-api-demo-log/, 'example 7 includes live payload console');
  assert.match(html, /data-example-card="comic-closeup-portrait"/, 'example 8 renders Arthas Death Knight Face Close-Up Comic Portrait');

  const expectedParams = [
    'model', 'variant', 'bg', 'style', 'lighting', 'camera',
    'yaw', 'pitch', 'zoom', 'panX', 'panY',
    'anim', 'autoplay', 'turntable', 'pedestal', 'particles', 'controls', 'title', 'speed',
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

test('renderModelsPage includes new category tabs, era switcher, chamber picker, compare mode, 8 camera presets, capture view controls, 360 record, tour link, and closedby="any" embed dialog', () => {
  const html = renderModelsPage(productionOrigin, 'en');
  for (const cat of ['all', 'hero', 'weapon', 'mount', 'world-boss', 'starship', 'monument', 'raid', 'dungeon']) {
    assert.ok(html.includes(`data-cat-filter="${cat}"`), `models page includes category tab ${cat}`);
  }
  assert.match(html, /data-model-eras/, 'includes Character Era Evolution Switcher container');
  assert.match(html, /data-model-tour-link/, 'includes Hear Their Story Audio Tour link');
  assert.match(html, /data-compare-toggle/, 'includes Compare 2 Models button');
  assert.match(html, /data-splash-toggle[\s\S]*aria-pressed="false"/, 'includes toggleable Borderlands Splash button');
  assert.match(html, /data-models-splash/, 'includes Borderlands kinetic splash banner');
  assert.match(html, /id="models-compare-popover"/, 'includes Compare model picker popover');
  assert.match(html, /data-compare-ruler/, 'includes Warcraft Scale Ruler overlay');
  assert.match(html, /data-chamber-trigger/, 'includes Chamber Backdrop picker trigger');
  assert.match(html, /id="models-chamber-popover"/, 'includes grouped Chamber Backdrop picker popover');
  for (const preset of VALID_CAMERA_PRESETS) {
    assert.ok(html.includes(`data-camera-preset="${preset}"`), `studio dock includes camera preset ${preset}`);
    assert.ok(html.includes(`data-embed-opt-camera="${preset}"`), `embed modal includes camera preset ${preset}`);
  }
  assert.match(html, /data-embed-size-badge/, 'embed modal includes live preview dimensions badge');
  assert.match(html, /data-embed-capture-camera/, 'embed modal includes Use Preview Angle button');
  assert.match(html, /data-embed-cam-yaw/, 'embed modal includes camera orbit slider');
  assert.match(html, /data-record-360/, 'includes 360-degree turntable video export button');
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

test('embed resolves canonical boss names and legacy suffixes to the same variant', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }));
  const legacy = await resolveEmbedTarget('boss-154-1');
  const canonical = await resolveEmbedTarget('the-conclave-of-wind', 1);
  const explicitPrimary = await resolveEmbedTarget('boss-154-1', 0);
  assert.equal(legacy.param, 'boss-154');
  assert.equal(legacy.variant, 1);
  assert.equal(canonical.variant, 1);
  assert.equal(legacy.resolved.url, canonical.resolved.url);
  assert.equal(explicitPrimary.variant, 0);
  assert.equal(parseEmbedParams('?model=boss-154-1').variant, 1);
  assert.equal(parseEmbedParams('?model=boss-154-1&variant=0').variant, 0);
});

test('preview camera capture waits for its own response and reports an unavailable preview', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const origin = 'https://wowcosmos.com';
  const requests = [];
  const windowRef = { postMessage(data, target) { requests.push({ ...data, target }); } };
  const button = { innerHTML: 'Use Preview Angle', disabled: false };
  const capture = createPreviewCameraCapture({ contentWindow: windowRef }, button, origin);
  assert.equal(capture.matches({ source: windowRef, origin }), true);
  assert.equal(capture.matches({ source: {}, origin }), false);

  capture.request();
  assert.equal(requests[0].target, origin);
  assert.equal(button.disabled, true);
  assert.equal(capture.accept({ type: 'wowcosmos-3d:camera' }), false);
  t.mock.timers.tick(900);
  assert.equal(button.disabled, false);
  assert.match(button.innerHTML, /Preview unavailable/);

  capture.request();
  assert.equal(capture.accept({ type: 'wowcosmos-3d:camera', requestId: requests[0].requestId }), false);
  assert.equal(capture.accept({ type: 'wowcosmos-3d:camera', requestId: requests[1].requestId }), true);
  assert.equal(button.disabled, false);
  assert.match(button.innerHTML, /View Captured/);
});
