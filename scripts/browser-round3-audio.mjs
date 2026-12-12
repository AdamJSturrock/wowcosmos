// Run against a local preview with optional Playwright browsers installed.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright-core';

const baseURL = process.env.ATLAS_URL || 'http://127.0.0.1:4173';
const engines = { chromium, firefox, webkit };
const selected = process.argv.slice(2);
const isFocused = locator => locator.evaluate(node => node === document.activeElement);
const tourId = 'arthas-menethil';
const failedChapter = '/src/audio-tours/arthas-menethil-stratholme-culling.mp3';

// A 45-second silent PCM fixture keeps media behavior real and deterministic.
const sampleRate = 8000;
const wav = Buffer.alloc(44 + 45 * sampleRate * 2);
wav.write('RIFF', 0);
wav.writeUInt32LE(wav.length - 8, 4);
wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(sampleRate, 24);
wav.writeUInt32LE(sampleRate * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(wav.length - 44, 40);

for (const name of selected.length ? selected : Object.keys(engines)) {
  assert.ok(engines[name], `Unknown browser ${name}`);
  const browser = await engines[name].launch();
  try {
    const page = await browser.newPage({ baseURL, viewport: { width: 1320, height: 840 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(id => {
      localStorage.setItem('wowcosmos-audio-music-v1', 'off');
      localStorage.setItem('wowcosmos-audio-art-v1', 'off');
      localStorage.setItem('wowcosmos-audio-resume-v1', JSON.stringify({ [id]: 1 }));
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        return /webgl/.test(type) ? null : original.call(this, type, ...options);
      };
    }, tourId);
    let failChapter = true;
    await page.route(url => /^\/src\/audio-tours\/[^/]+\.mp3$/.test(url.pathname), async route => {
      if (failChapter && new URL(route.request().url()).pathname === failedChapter) {
        await route.fulfill({ status: 404, body: 'Fixture audio failure' });
        return;
      }
      const range = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range || '');
      const start = range ? Number(range[1]) : 0;
      const end = range && range[2] ? Math.min(Number(range[2]), wav.length - 1) : wav.length - 1;
      const headers = { 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
      if (range) headers['Content-Range'] = `bytes ${start}-${end}/${wav.length}`;
      await route.fulfill({
        status: range ? 206 : 200, contentType: 'audio/wav', headers, body: wav.subarray(start, end + 1),
      });
    });

    await page.goto('/atlas/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !document.documentElement.dataset.atlasBoot, { timeout: 30000 });
    const launcher = page.locator('#audio-tours-open');
    const panel = page.locator('#audio-tours-panel');
    await launcher.press('Enter');
    assert.ok(await isFocused(panel.locator('.audio-tours-picker [data-audio-tour="close"]')));
    const sagas = panel.locator('[data-audio-category="character-saga"]');
    await sagas.press('Enter');
    assert.equal(await sagas.getAttribute('aria-pressed'), 'true');
    assert.ok(await isFocused(sagas), 'selecting a category must preserve keyboard focus');

    const tour = panel.locator(`[data-start-tour="${tourId}"]`);
    const play = panel.locator('[data-audio-tour="play"]');
    const controls = panel.locator('[data-audio-tour="toggle-controls"]');
    await tour.press('Enter');
    assert.ok(await isFocused(controls), 'the started tour focuses its visible controls toggle');
    await controls.press('Enter');
    await panel.locator('[data-audio-tour="play"][data-playing="true"]').waitFor();
    await page.waitForFunction(() => document.querySelector('.audio-tour-duration').textContent === '0:45');
    await play.press('Enter');
    await panel.locator('[data-audio-tour="play"][data-playing="false"]').waitFor();
    await panel.locator('.audio-tour-scrubber').fill('700');
    assert.equal(await panel.locator('.audio-tour-current').textContent(), '0:31');
    const heard = await page.evaluate(() => JSON.parse(localStorage.getItem('wowcosmos-achievements-v1'))?.audioTourStops || []);
    assert.ok(!heard.some(id => id.startsWith(`${tourId}/`)), 'seeking must not count as listening');
    await panel.locator('[data-audio-tour="back"]').press('Enter');
    await tour.press('Enter');
    await controls.press('Enter');
    await panel.locator('[data-audio-tour="play"][data-playing="true"]').waitFor();
    assert.match(await panel.locator('.audio-tour-current').textContent(), /^0:3[1-9]$/);
    console.log(`PASS ${name} keyboard filters, seek without awarding progress, and in-session resume`);

    await controls.press('Enter');
    await controls.press('ArrowRight');
    await page.waitForFunction(() => document.querySelector('.audio-tour-status').textContent.includes('Tap Play to retry'));
    await play.waitFor();
    assert.equal(await play.getAttribute('data-playing'), 'false');
    failChapter = false;
    await play.press('Enter');
    await page.waitForFunction(() => document.querySelector('.audio-tour-current').textContent !== '0:00');
    await page.keyboard.press('Escape');
    if (await panel.isVisible()) await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden' });
    assert.ok(await isFocused(launcher));
    assert.equal(new URL(page.url()).searchParams.has('tour'), false);
    await launcher.press('Enter');
    await page.waitForURL(url => url.searchParams.get('tour') === tourId && url.searchParams.get('stop') === 'stratholme-culling');
    assert.equal(await play.getAttribute('data-playing'), 'false', 'reopen restores the chapter while keeping playback paused');
    assert.deepEqual(errors, []);
    console.log(`PASS ${name} audio retries, keyboard focus returns, and reopening restores the paused chapter`);
  } finally {
    await browser.close();
  }
}
