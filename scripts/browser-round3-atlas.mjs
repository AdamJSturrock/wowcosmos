// Run against the local preview with the optional Playwright browsers installed.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright-core';

const baseURL = process.env.ATLAS_URL || 'http://127.0.0.1:4173';
const engines = { chromium, firefox, webkit };
const selected = process.argv.slice(2);

for (const name of selected.length ? selected : Object.keys(engines)) {
  const browser = await engines[name].launch();
  try {
    const page = await browser.newPage({ baseURL, viewport: { width: 1320, height: 840 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        return /webgl/.test(type) ? null : getContext.call(this, type, ...options);
      };
    });
    async function visit(path) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      assert.ok(response?.ok(), `${path} returned ${response?.status()}`);
      await page.waitForFunction(() => !document.documentElement.dataset.atlasBoot, undefined, { timeout: 30000 });
    }

    const legionMoon = '#retail/era/legion/worlds/moon/white-lady';
    await visit('/atlas/?ref=era' + legionMoon);
    await page.locator('.celestial-focus:not([hidden])').waitFor();
    await page.locator('.era-node[data-era="legion"][aria-current="true"]').waitFor({ state: 'attached' });
    assert.equal(new URL(page.url()).hash, legionMoon);
    const frenchHref = await page.locator('[data-locale-link="fr"]').first().getAttribute('href');
    const frenchUrl = new URL(frenchHref, baseURL);
    assert.equal(frenchUrl.hash, legionMoon);
    assert.equal(frenchUrl.searchParams.get('ref'), 'era');
    assert.equal(new URL(await page.locator('link[rel="canonical"]').getAttribute('href')).hash, '');

    await visit('/atlas/?tour=removed-tour&hunt=1&ref=collection');
    await page.locator('#collection-book[open]').waitFor();
    assert.equal(new URL(page.url()).searchParams.has('tour'), false);
    assert.equal(new URL(page.url()).searchParams.get('ref'), 'collection');

    await visit('/atlas/?tour=arthas-menethil&autoplay=0');
    const pausedTour = page.locator('#audio-tours-panel:not([hidden]) [data-audio-tour="play"][data-playing="false"]');
    // The progress controls start collapsed. The playback state is still in the DOM.
    await pausedTour.waitFor({ state: 'attached' });
    assert.equal(new URL(page.url()).searchParams.get('autoplay'), '0');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await pausedTour.waitFor({ state: 'attached' });
    assert.equal(new URL(page.url()).searchParams.get('autoplay'), '0');
    await visit('/atlas/?patch=4.2&ref=event');
    assert.equal(new URL(page.url()).pathname, '/cataclysm/patch-4-2/');
    assert.equal(new URL(page.url()).searchParams.get('ref'), 'event');

    await page.route('https://models.wowcosmos.com/streetview/**', route => route.abort());
    await visit('/classic/kalimdor/');
    await page.evaluate(() => {
      // Simulate Back to a stale entry while a valid panorama is open.
      history.replaceState(history.state, '', '?sv3d=malformed&ref=back');
      history.pushState(history.state, '', '?sv=ek-northshire-abbey');
      dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
    });
    const streetView = page.locator('#streetview-dialog[open]');
    await streetView.waitFor();
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await streetView.waitFor({ state: 'hidden' });
    assert.equal(new URL(page.url()).searchParams.get('ref'), 'back');

    await visit('/classic/kalimdor/?sv=ek-northshire-abbey&ref=language');
    await streetView.waitFor();
    await page.keyboard.press('Escape');
    await streetView.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => !new URLSearchParams(location.search).has('sv'));
    await page.locator('[data-lang-switcher] summary').press('Enter');
    const frenchLink = page.locator('[data-lang-switcher] [data-locale-link="fr"]');
    const translated = new URL(await frenchLink.getAttribute('href'), baseURL);
    assert.equal(translated.searchParams.has('sv'), false);
    assert.equal(translated.searchParams.get('ref'), 'language');
    await frenchLink.press('Enter');
    await page.waitForURL('**/fr/classic/kalimdor/?ref=language');
    await page.waitForFunction(() => !document.documentElement.dataset.atlasBoot, undefined, { timeout: 30000 });
    assert.equal(await streetView.count(), 0);

    assert.deepEqual(errors, []);
    console.log('PASS', name, 'Atlas era, tour and event URLs, and Street View history recovery');
  } finally {
    await browser.close();
  }
}
