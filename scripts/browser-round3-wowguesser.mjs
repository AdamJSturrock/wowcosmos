// Run with Playwright Chromium installed against the local preview.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { FALLBACK_STREETVIEW_CATALOG, STREETVIEW_CDN_BASE } from '../src/streetview-data.js';

const baseURL = process.env.ATLAS_URL || 'http://127.0.0.1:4391';
const origin = new URL(baseURL).origin;
const startDate = '2026-12-11';
const midnight = '2026-12-12T00:01:00Z';
const manifestURL = `${STREETVIEW_CDN_BASE}/manifest.json`;
const manifest = {
  nodes: FALLBACK_STREETVIEW_CATALOG.filter(node => !node.hasLivePano).map(node => ({
    id: node.id,
    full: 'https://wowguesser-qa.invalid/pano.png',
  })),
};
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jYioAAAAASUVORK5CYII=', 'base64');
const readerHeaders = { 'access-control-allow-origin': '*' };
const browser = await chromium.launch();

async function runDaily(slowManifest) {
  const page = await browser.newPage({ baseURL, viewport: { width: 1320, height: 850 } });
  page.setDefaultTimeout(12000);
  const errors = [];
  const posts = [];
  const queries = [];
  page.on('pageerror', error => errors.push(error.message));

  let releaseManifest;
  const manifestReady = new Promise(resolve => { releaseManifest = resolve; });
  await page.route(url => url.origin !== origin, async route => {
    const request = route.request();
    if (request.url() === manifestURL) {
      if (slowManifest) await manifestReady;
      return route.fulfill({ json: manifest, headers: readerHeaders }).catch(() => {});
    }
    if (request.resourceType() === 'image') {
      return route.fulfill({ body: png, contentType: 'image/png', headers: readerHeaders });
    }
    return route.abort();
  });

  await page.route('**/api/leaderboard**', async route => {
    if (route.request().method() === 'POST') {
      posts.push(route.request().postDataJSON());
      return route.fulfill({ json: { ok: true, rank: 1, entries: [] } });
    }
    const query = new URL(route.request().url()).searchParams;
    if (query.get('mode') === 'daily') queries.push(query.get('dateKey'));
    return route.fulfill({ json: { ok: true, entries: [] } });
  });

  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : getContext.call(this, type, ...args);
    };
  });
  await page.clock.setFixedTime(new Date(`${startDate}T23:58:00Z`));

  try {
    await page.goto('/play/', { waitUntil: 'domcontentloaded' });
    if (!slowManifest) {
      await page.waitForFunction(() => Number((document.querySelector('[data-catalog-pill]').textContent || '').match(/^\d+/)?.[0]) > 24);
    }
    await page.locator('[data-mode-select="daily"]').click();
    await page.locator('[data-opponent-select="solo"]').click();
    await page.locator('[data-start-game]').first().click();
    await page.locator('[data-play-screen="play"]:not([hidden])').waitFor();
    await page.clock.setFixedTime(new Date(midnight));

    const locations = [];
    for (let index = 0; index < 5; index += 1) {
      await page.locator('[data-pano-loading]').waitFor({ state: 'hidden' });
      await page.locator('[data-pano-canvas-host] canvas').waitFor();
      await page.locator('[data-guess-map-canvas]').click();
      await page.locator('[data-submit-guess]').click();
      const hint = page.locator('[data-play-screen="reveal"]:not([hidden]) [data-reveal-place]');
      await hint.waitFor();
      locations.push(await hint.textContent());
      await page.locator('[data-next-round]').click();
    }
    await page.locator('[data-play-screen="summary"]:not([hidden])').waitFor();
    await page.locator('[data-global-rank-status]').filter({ hasText: '#1' }).waitFor();
    assert.equal(posts.length, 1);
    assert.equal(posts[0].mode, 'daily');
    assert.equal(posts[0].dateKey, startDate);
    assert.ok(queries.length >= 1);
    assert.ok(queries.every(dateKey => dateKey === startDate));
    const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('wowcosmos-guesser-stats-v1')));
    assert.ok(stats.dailyCompletions[startDate]);
    assert.ok(!stats.dailyCompletions[midnight.slice(0, 10)]);
    assert.deepEqual(errors, []);
    return locations;
  } finally {
    releaseManifest();
    await page.close();
  }
}

try {
  const ready = await runDaily(false);
  const stalled = await runDaily(true);
  assert.deepEqual(stalled, ready);
  console.log('PASS Chromium daily roster, 2D panorama fallback and UTC midnight submission');
} finally {
  await browser.close();
}
