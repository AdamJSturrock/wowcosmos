// Run against the local dev server with optional Playwright browsers installed.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright-core';

const baseURL = process.env.ATLAS_URL || 'http://127.0.0.1:4173';
const engines = { chromium, firefox, webkit };
const selected = process.argv.slice(2);
const focused = locator => locator.evaluate(node => node === document.activeElement);

for (const name of selected.length ? selected : Object.keys(engines)) {
  assert.ok(engines[name], `Unknown browser ${name}`);
  const browser = await engines[name].launch();
  try {
    const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));

    // Force the image failure, then return a tiny valid image on Retry.
    await page.goto('/fr/gallery/', { waitUntil: 'domcontentloaded' });
    const firstItem = page.locator('[data-gallery-card]:visible').first();
    const card = firstItem.locator('[data-gallery-open]');
    const original = await firstItem.getAttribute('data-src');
    const imagePath = new URL(original, baseURL).pathname;
    let failImage = true;
    await page.route(url => url.pathname === imagePath, route => failImage ? route.abort() : route.fulfill({
      contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="green"/></svg>',
    }));
    // Also catch the same URL if the browser had cached the card thumbnail.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await card.press('Enter');
    const gallery = page.locator('#gallery-lightbox[open]');
    const retry = gallery.locator('[data-lightbox-retry]');
    await retry.waitFor({ state: 'visible' });
    failImage = false;
    await retry.press('Enter');
    await page.waitForFunction(() => document.querySelector('#gallery-lightbox[open] [data-lightbox-img]')?.naturalWidth > 0);
    const title = await gallery.locator('h2').textContent();
    await gallery.locator('.gallery-lightbox-close').press('Control+ArrowRight');
    assert.equal(await gallery.locator('h2').textContent(), title);
    await page.keyboard.press('Escape');
    await gallery.waitFor({ state: 'hidden' });
    assert.ok(await focused(card), 'Closing the gallery returns focus to the card');
    console.log(`PASS ${name} gallery failure, Retry and keyboard focus`);

    // Carry the same shelf from French to German via the language menu.
    await page.goto('/fr/library/?group=series', { waitUntil: 'domcontentloaded' });
    const shelf = page.locator('.library-selects select').nth(2);
    await shelf.locator('option').nth(2).waitFor({ state: 'attached' });
    const shelfKey = await shelf.locator('option').nth(2).getAttribute('value');
    await shelf.selectOption(shelfKey);
    const before = await page.locator('[data-book]').count();
    assert.ok(before > 0);
    await page.locator('details[data-lang-switcher] > summary').first().press('Enter');
    const german = page.locator('details[data-lang-switcher] a[hreflang="de"]').first();
    const next = new URL(await german.getAttribute('href'), page.url());
    assert.equal(next.searchParams.get('shelf'), shelfKey);
    await page.goto(next.href, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(key => [...document.querySelectorAll('.library-selects select')].at(-1)?.value === key, shelfKey);
    assert.equal(await page.locator('.library-shelves > .library-shelf').count(), 1);
    assert.equal(await page.locator('[data-book]').count(), before);
    console.log(`PASS ${name} shared shelf survives a language change`);

    // Verify the creator link hydrates, and restore focus when closing playback.
    await page.route('**/embed/**', route => route.fulfill({ contentType: 'text/html', body: '<title>Fixture video</title>' }));
    await page.goto('/fr/videos/?group=creator#nobbel87', { waitUntil: 'domcontentloaded' });
    const creator = page.locator('section#nobbel87');
    const play = creator.locator('.yt-play-button').first();
    await play.press('Enter');
    const close = creator.locator('.videos-close-player');
    await close.waitFor();
    assert.ok(await focused(close), 'Starting playback focuses the localized close button');
    assert.equal(await close.textContent(), await page.locator('.videos-controls').getAttribute('data-close-player'));
    await close.press('Enter');
    assert.ok(await focused(play), 'Closing playback restores focus to the original button');
    assert.equal(await creator.locator('iframe').count(), 0);
    console.log(`PASS ${name} creator deep link and video keyboard focus`);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
