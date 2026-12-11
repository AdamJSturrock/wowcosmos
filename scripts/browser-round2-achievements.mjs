// Run against the local dev server with optional Playwright browsers installed.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright-core';

const baseURL = process.env.ATLAS_URL || 'http://127.0.0.1:4173';
const engines = { chromium, firefox, webkit };
const selected = process.argv.slice(2);
const checkFocus = async locator => {
  assert.equal(await locator.evaluate(el => el === document.activeElement), true);
};

for (const name of selected.length ? selected : Object.keys(engines)) {
  const browser = await engines[name].launch();
  try {
    const page = await browser.newPage({ baseURL, viewport: { width: 1320, height: 840 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const failedScripts = [];
    page.on('response', response => {
      if (response.request().resourceType() === 'script' && response.status() >= 400) {
        failedScripts.push(`${response.status()} ${response.url()}`);
      }
    });
    await page.addInitScript(() => {
      // Exercise the dialog without depending on GPU availability or shader compilation.
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        return /webgl/.test(type) ? null : getContext.call(this, type, ...options);
      };
      if (!localStorage.getItem('wowcosmos-sightings-v3')) {
        localStorage.setItem('wowcosmos-sightings-v3', JSON.stringify({ found: ['uluu'] }));
        localStorage.setItem('wowcosmos-achievements-v1', JSON.stringify({
          visitedPlaces: ['northern-barrens'],
          unlocked: { 'starships-first-contact': Date.UTC(2000, 0, 15) },
        }));
      }
      localStorage.setItem('wowcosmos-sightings-sound', 'off');
      window.fanfareAttempts = 0;
      window.AudioContext = class {
        constructor() { window.fanfareAttempts++; }
      };
    });

    async function waitForAtlas(response) {
      assert.ok(response?.ok(), `Atlas HTML returned ${response?.status()}`);
      try {
        await page.locator('#achievements-dialog').waitFor({ state: 'attached', timeout: 30000 });
      } catch (error) {
        throw new Error(`Achievements failed to mount in ${name}. Page errors: ${JSON.stringify(errors)}. Script failures: ${JSON.stringify(failedScripts)}.`, { cause: error });
      }
    }

    await waitForAtlas(await page.goto('/atlas/', { waitUntil: 'domcontentloaded' }));
    const launcher = page.locator('.achievements-launch:visible').first();
    await launcher.press('Enter');
    const dialog = page.locator('#achievements-dialog[open]');
    await dialog.waitFor();

    const summaryTile = dialog.locator('[data-ach-open-cat="starships"]');
    const starshipsTab = dialog.locator('#ach-tab-starships');
    await summaryTile.press('Enter');
    await checkFocus(starshipsTab);
    await dialog.locator('#ach-tab-summary').press('Space');
    await checkFocus(dialog.locator('#ach-tab-summary'));
    await summaryTile.press('Enter');
    const firstContact = dialog.locator('[data-ach-id="starships-first-contact"] .ach-earned-date');
    const earnedDate = await firstContact.textContent();
    assert.match(earnedDate, /2000/);

    await dialog.locator('.ach-reset').press('Enter');
    const confirmation = dialog.locator('#ach-reset-confirm');
    assert.match(await confirmation.textContent(), /game achievement progress/);
    await confirmation.locator('.ach-confirm-reset').press('Enter');
    await checkFocus(dialog.locator('.ach-undo'));
    assert.equal(await firstContact.textContent(), earnedDate);

    await waitForAtlas(await page.reload({ waitUntil: 'domcontentloaded' }));
    await launcher.press('Enter');
    const undo = dialog.locator('.ach-undo');
    await undo.press('Enter');
    await checkFocus(dialog.locator('.ach-reset'));
    assert.ok(await page.evaluate(() => (
      JSON.parse(localStorage.getItem('wowcosmos-achievements-v1')).visitedPlaces.includes('northern-barrens')
    )));

    await dialog.locator('#ach-tab-starships').press('Enter');
    await page.evaluate(async () => {
      const { unlockGameAchievement } = await import('/src/achievement-toast.js');
      unlockGameAchievement('streetview-first-walk');
    });
    await checkFocus(starshipsTab);
    const liveRegion = dialog.locator('.wow-ach-toast-live[role="status"]');
    await page.waitForFunction(() => document.querySelector('.wow-ach-toast-live')?.textContent.includes('Achievement Earned'));
    assert.match(await liveRegion.textContent(), /Achievement Earned/);
    assert.equal(await page.evaluate(() => window.fanfareAttempts), 0);
    assert.ok(await page.evaluate(() => (
      JSON.parse(localStorage.getItem('wowcosmos-achievements-v1')).unlocked['streetview-first-walk']
    )));
    assert.deepEqual(errors, []);
    console.log('PASS', name, 'Achievement focus, reset/undo, same-page game progress and muted live announcements');
  } finally {
    await browser.close();
  }
}
