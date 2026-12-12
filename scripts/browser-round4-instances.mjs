// Run against an Atlas preview with the optional Playwright browsers installed.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright-core';

const baseURL = process.env.ATLAS_URL || 'http://127.0.0.1:4173';
const engines = { chromium, firefox, webkit };
const selected = process.argv.slice(2);
const karazhan = '/atlas/retail/karazhan/';
const floorArt = '<svg xmlns="http://www.w3.org/2000/svg" width="1002" height="668"><rect width="1002" height="668" fill="#405450"/></svg>';

for (const name of selected.length ? selected : Object.keys(engines)) {
  const browser = await engines[name].launch();
  let resumeCatalog;
  const catalog = new Promise(resolve => { resumeCatalog = resolve; });
  try {
    const page = await browser.newPage({ baseURL, viewport: { width: 1320, height: 840 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        return /webgl/.test(type) ? null : getContext.call(this, type, ...options);
      };
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { async writeText(value) { window.lastCopied = value; } },
      });
    });
    await page.route('https://wow.zamimg.com/images/wow/maps/**', route => route.request().url().endsWith('/3457-3.jpg')
      ? route.fulfill({ status: 404, body: '' })
      : route.fulfill({ contentType: 'image/svg+xml', body: floorArt }));
    await page.route('https://models.wowcosmos.com/streetview/manifest.json', async route => {
      await catalog;
      await route.abort();
    });

    async function visit(path) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      assert.ok(response?.ok(), `${path} returned ${response?.status()}`);
      await page.waitForFunction(() => !document.documentElement.dataset.atlasBoot, undefined, { timeout: 30000 });
    }

    const floor = number => page.locator(`#instance-floor-bar [data-floor="${number}"]`);
    const studio = page.locator('#instance-floor-view[open]');
    const chooseFloor = index => studio.locator('.floor-atlas-floor-choice').nth(index - 1);
    const selectedFloor = number => floor(number).and(page.locator('[aria-pressed="true"]'));
    await visit(karazhan + '?ref=regression');
    await selectedFloor(1).waitFor({ state: 'attached' });
    await floor(4).press('Enter');
    assert.equal(new URL(page.url()).searchParams.get('floor'), '4');
    await selectedFloor(4).waitFor({ state: 'attached' });

    await page.locator('#place-lore-toggle').press('Enter');
    await page.locator('.atlas-share-toggle').press('Enter');
    await page.locator('[data-share="link"]').press('Enter');
    await page.waitForFunction(() => Boolean(window.lastCopied));
    const copied = new URL(await page.evaluate(() => window.lastCopied));
    assert.equal(copied.searchParams.get('floor'), '4');
    await page.locator('.place-lore-close').press('Enter');

    await page.goBack();
    await selectedFloor(1).waitFor({ state: 'attached' });
    assert.equal(new URL(page.url()).searchParams.has('floor'), false);
    await page.goForward();
    await selectedFloor(4).waitFor({ state: 'attached' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await selectedFloor(4).waitFor({ state: 'attached' });
    assert.equal(new URL(page.url()).searchParams.get('ref'), 'regression');

    await page.locator('#instance-stack-open').press('Enter');
    assert.equal(await chooseFloor(4).getAttribute('aria-pressed'), 'true');
    await page.goBack();
    await studio.waitFor({ state: 'hidden' });
    await selectedFloor(1).waitFor({ state: 'attached' });
    await page.locator('#instance-stack-open').press('Enter');

    const stage = studio.locator('.floor-atlas-stage');
    const board = studio.locator('.floor-atlas-layer[data-selected="true"] .floor-atlas-board');
    const readyTransform = async () => board.evaluate(async el => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return el.style.transform;
    });
    const original = await readyTransform();
    await board.focus();
    await page.keyboard.press('ArrowRight');
    assert.notEqual(await readyTransform(), original);
    const afterOrbit = await readyTransform();
    const stayedBrowserShortcut = await board.evaluate(el => el.dispatchEvent(new KeyboardEvent('keydown', {
      key: '=', ctrlKey: true, bubbles: true, cancelable: true,
    })));
    assert.equal(stayedBrowserShortcut, true);
    assert.equal(await readyTransform(), afterOrbit);

    const zoom = stage.getByRole('button', { name: 'Zoom in', exact: true });
    await zoom.focus();
    for (let step = 0; step < 10; step++) await page.keyboard.press('Enter');
    await zoom.and(page.locator('[aria-disabled="true"]')).waitFor({ state: 'attached' });
    assert.ok(await zoom.evaluate(el => el === document.activeElement));

    await chooseFloor(3).press('Enter');
    const unavailable = studio.getByRole('status');
    await unavailable.filter({ hasText: 'Map artwork unavailable' }).waitFor();
    const openFloor = studio.getByRole('button', { name: 'Open floor map', exact: true });
    assert.equal(await openFloor.getAttribute('aria-disabled'), 'true');
    await openFloor.press('Enter');
    await studio.waitFor();
    assert.equal(new URL(page.url()).searchParams.has('floor'), false);

    await chooseFloor(2).press('Enter');
    await studio.getByRole('button', { name: 'Open instance Street View' }).press('Enter');
    await page.locator('#streetview-dialog[open]').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('floor'), '2');
    await selectedFloor(2).waitFor({ state: 'attached' });

    assert.deepEqual(errors, []);
    console.log('PASS', name, 'Instance floor sharing, history, controls, missing art, and Street View fallback');
  } finally {
    resumeCatalog();
    await browser.close();
  }
}
