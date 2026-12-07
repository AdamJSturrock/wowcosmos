import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  applyColorFilterToImageData,
  blurImageData,
  supportsCanvasFilter,
} from '../src/canvas-filter-fallback.js';
import { copyImageBlobToClipboard } from '../src/game-social-share.js';

test('canvas-filter-fallback blurs masks & RGBA without dark fringes and applies color filters in SSR/Safari fallback', () => {
  assert.equal(supportsCanvasFilter(), false, 'SSR/Node returns false safely');

  // 1. Monochrome white mask blur spreads alpha outward and softens edges
  const w = 16;
  const h = 16;
  const maskData = new Uint8ClampedArray(w * h * 4);
  for (let y = 5; y <= 10; y++) {
    for (let x = 5; x <= 10; x++) {
      const i = (y * w + x) * 4;
      maskData[i] = 255;
      maskData[i + 1] = 255;
      maskData[i + 2] = 255;
      maskData[i + 3] = 255;
    }
  }
  const maskImg = { width: w, height: h, data: maskData };
  blurImageData(maskImg, 2.5);
  const edgeAlpha = maskImg.data[(7 * w + 4) * 4 + 3];
  const centerAlpha = maskImg.data[(7 * w + 7) * 4 + 3];
  assert.ok(edgeAlpha > 10 && edgeAlpha < 245, `expected soft blurred edge alpha, got ${edgeAlpha}`);
  assert.ok(centerAlpha > edgeAlpha, 'center remains more opaque than blurred exterior');

  // 2. Premultiplied RGBA blur avoids dark fringes on pure-red shape over transparent black
  const rgbaData = new Uint8ClampedArray(w * h * 4);
  for (let y = 5; y <= 10; y++) {
    for (let x = 5; x <= 10; x++) {
      const i = (y * w + x) * 4;
      rgbaData[i] = 240;
      rgbaData[i + 1] = 40;
      rgbaData[i + 2] = 20;
      rgbaData[i + 3] = 255;
    }
  }
  const rgbaImg = { width: w, height: h, data: rgbaData };
  blurImageData(rgbaImg, 2);
  const haloIdx = (7 * w + 4) * 4;
  assert.ok(rgbaImg.data[haloIdx + 3] > 0, 'halo has non-zero alpha');
  assert.ok(rgbaImg.data[haloIdx] >= 220, `expected un-darkened red channel in halo, got ${rgbaImg.data[haloIdx]}`);

  // 3. Color filter transforms brightness & contrast accurately
  const colorImg = { width: 1, height: 1, data: new Uint8ClampedArray([100, 100, 100, 255]) };
  applyColorFilterToImageData(colorImg, 'brightness(1.2)');
  assert.ok(colorImg.data[0] >= 118 && colorImg.data[0] <= 122, `expected ~120 brightness, got ${colorImg.data[0]}`);
});

test('copyImageBlobToClipboard invokes navigator.clipboard.write synchronously with Promise<Blob> for Safari user activation', async () => {
  const prevNav = globalThis.navigator;
  const prevClipboardItem = globalThis.ClipboardItem;
  let writeCalledBeforeResolve = false;
  let capturedItem = null;
  let resolveBlob;
  const pendingBlob = new Promise((resolve) => { resolveBlob = resolve; });

  try {
    globalThis.ClipboardItem = class MockClipboardItem {
      constructor(items) {
        this.items = items;
      }
    };
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        clipboard: {
          async write(items) {
            writeCalledBeforeResolve = true;
            capturedItem = items[0];
            await items[0].items['image/png'];
          },
        },
      },
    });

    const copyPromise = copyImageBlobToClipboard(pendingBlob, 'image/png');
    assert.equal(writeCalledBeforeResolve, true, 'clipboard.write must be called synchronously before blob resolves');
    assert.ok(capturedItem?.items?.['image/png'], 'ClipboardItem receives image/png entry');
    resolveBlob(new Blob(['png'], { type: 'image/png' }));
    assert.equal(await copyPromise, true);
  } finally {
    if (prevNav === undefined) delete globalThis.navigator;
    else Object.defineProperty(globalThis, 'navigator', { configurable: true, value: prevNav });
    if (prevClipboardItem === undefined) delete globalThis.ClipboardItem;
    else globalThis.ClipboardItem = prevClipboardItem;
  }
});

test('CSS cross-browser guards: -webkit-backdrop-filter coverage, @supports scroll-timeline, and sticky table headers', async () => {
  const srcDir = new URL('../src/', import.meta.url);
  const rootEntries = (await readdir(srcDir)).filter((f) => f.endsWith('.css')).map((f) => new URL(f, srcDir));
  rootEntries.push(new URL('../src/space-sim/space-sim.css', import.meta.url));

  const missingPrefix = [];
  for (const fileUrl of rootEntries) {
    const css = await readFile(fileUrl, 'utf8');
    const lines = css.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (/(^|[;\s{])backdrop-filter\s*:/.test(lines[i]) && !/-webkit-backdrop-filter\s*:/.test(lines[i])) {
        const prevWindow = lines.slice(Math.max(0, i - 3), i + 2).join('\n');
        if (!/-webkit-backdrop-filter\s*:/.test(prevWindow)) {
          missingPrefix.push(`${fileUrl.pathname.split('/').pop()}:${i + 1}`);
        }
      }
    }
  }
  assert.deepEqual(missingPrefix, [], `Missing -webkit-backdrop-filter at: ${missingPrefix.join(', ')}`);

  // Scroll-timeline masks gated in @supports so Firefox/Safari <=18 don't fade out tabs permanently
  const [communityCss, instancesCss, addonCss, embedDocsCss] = await Promise.all([
    readFile(new URL('../src/community.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/instances.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/addon.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/models-embed-docs.css', import.meta.url), 'utf8'),
  ]);
  assert.match(communityCss, /@supports\s*\(animation-timeline:\s*scroll\(\)\)/);
  assert.match(instancesCss, /@supports\s*\(animation-timeline:\s*scroll\(\)\)/);

  // Sticky table headers on thead th (not thead) and overflow: clip on narrow card tr
  assert.match(addonCss, /\.addon-table\s+thead\s+th\s*\{[^}]*position:\s*sticky/s);
  assert.doesNotMatch(addonCss, /\.addon-table\s+thead\s*\{[^}]*position:\s*sticky/s);
  assert.match(embedDocsCss, /\.embed-params-table\s+thead\s+th\s*\{[^}]*position:\s*sticky/s);
  assert.doesNotMatch(embedDocsCss, /\.embed-params-table\s+thead\s*\{[^}]*position:\s*sticky/s);
});
