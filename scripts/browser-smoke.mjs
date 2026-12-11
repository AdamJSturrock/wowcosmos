// Run with a local dev server. See CONTRIBUTING.md for the optional browser install.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright-core';

const baseURL = process.env.ATLAS_URL || 'http://127.0.0.1:4173';
const engines = { chromium, firefox, webkit };
const selected = process.argv.slice(2);
let failures = 0;

for (const name of selected.length ? selected : Object.keys(engines)) {
  const browser = await engines[name].launch();
  try {
    async function check(title, viewport, run) {
      const page = await browser.newPage({ baseURL, viewport, reducedMotion: 'reduce' });
      const errors = [];
      page.setDefaultTimeout(12000);
      page.on('pageerror', error => errors.push(error.message));
      const visit = async path => {
        const response = await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 30000 });
        assert.ok(response.ok(), `${path} returned ${response.status()}`);
        // WebKit can fire DOMContentLoaded before local stylesheet links apply.
        // Do not wait for load, since the slow-image test holds an image open.
        await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"][href^="/src/"]')]
          .every(link => link.sheet));
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, path);
      };
      try {
        await run(page, visit);
        assert.deepEqual(errors, []);
        console.log('PASS', name, title);
      } catch (error) {
        failures++;
        console.error('FAIL', name, title, error, errors);
      } finally {
        await page.close();
      }
    }

    const phone = { width: 320, height: 740 };
    const short = { width: 1040, height: 390 };
    await check('menu sizing, keyboard dismissal and responsive focus', short, async (page, visit) => {
      await visit('/');
      const trigger = page.locator('[aria-controls="site-games-menu"]');
      await trigger.press('Enter');
      const games = page.locator('#site-games-menu');
      await games.waitFor();
      await page.waitForSelector('[aria-controls="site-games-menu"][aria-expanded="true"]');
      const rect = await games.boundingBox();
      assert.ok(rect.y > 0 && rect.y + rect.height <= short.height);
      await games.locator('a').last().press('Escape');
      await games.waitFor({ state: 'hidden' });
      assert.ok(await trigger.evaluate(el => el === document.activeElement));
      await page.setViewportSize(phone);
      await page.waitForSelector('.site-menu-toggle:focus');
      await page.keyboard.press('Enter');
      await trigger.press('Enter');
      await games.locator('a').last().waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), phone.width);
    });

    await check('mobile menus without the Popover API', phone, async (page, visit) => {
      await page.addInitScript(() => {
        for (const key of ['popover', 'showPopover', 'hidePopover', 'togglePopover']) delete HTMLElement.prototype[key];
      });
      await visit('/');
      const toggle = page.locator('.site-menu-toggle');
      await toggle.press('Enter');
      await page.locator('[aria-controls="site-lore-menu"]').press('Enter');
      await page.locator('#site-lore-menu a').first().waitFor();
      await page.keyboard.press('Escape');
      await page.locator('#site-nav-menu').waitFor({ state: 'hidden' });
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    });

    await check('atlas recovery after a failed module request', phone, async (page, visit) => {
      // Some engines retry a failed speculative fetch when parsing the tag.
      await page.route('**/src/app.js', route => route.abort());
      await visit('/fr/atlas/?ref=test');
      const retry = page.getByRole('button', { name: 'Réessayer', exact: true });
      await retry.waitFor({ timeout: 5000 });
      await page.unroute('**/src/app.js');
      await retry.press('Enter');
      await page.locator('#worlds-scene[data-scene-ready]').waitFor();
      assert.equal(new URL(page.url()).search, '?ref=test');
      await retry.waitFor({ state: 'hidden' });
    });

    await check('quiz answers with stalled lore data', phone, async (page, visit) => {
      let release;
      const held = new Promise(resolve => { release = resolve; });
      let requests = 0;
      await page.route('**/models-dossier.json', async route => {
        requests++;
        await held;
        await route.abort();
      });
      try {
        await visit('/boss-quiz/');
        await page.locator('[data-hero-quick-play]').press('Enter');
        const choice = page.locator('.bq-choice-btn:enabled').first();
        await choice.press('Enter');
        await page.locator('[data-next-round]').press('Enter');
        await choice.waitFor();
        assert.equal(requests, 1);
      } finally {
        release();
      }
    });

    await check('stalled artwork, Finder and Back', phone, async (page, visit) => {
      let release;
      const held = new Promise(resolve => { release = resolve; });
      let blocked = false;
      await page.route('**/karesh-preview.webp', async route => {
        blocked = true;
        await held;
        await route.continue();
      });
      try {
        await visit('/atlas/');
        const scene = page.locator('#worlds-scene[data-scene-ready]');
        await scene.waitFor();
        assert.ok(blocked);
        await scene.press('ArrowRight');
        await page.waitForSelector('#worlds-scene[data-camera-moved]');
        await page.setViewportSize({ width: 390, height: 320 });
        await page.keyboard.press('/');
        await page.locator('#atlas-finder[open] input').waitFor();
        const list = await page.locator('.finder-scroll').boundingBox();
        assert.ok(list.height > 40);
        await page.keyboard.press('Escape');
        await page.setViewportSize(phone);
        await scene.locator('[data-world="azeroth"]').press('Enter');
        await page.locator('#globe-view:not([inert])').waitFor();
        await page.locator('#mobile-layers-toggle').press('Enter');
        await page.locator('#sidebar-layers-box #retail-projection').waitFor();
        await page.goBack({ waitUntil: 'commit' });
        await scene.waitFor();
      } finally {
        release();
      }
    });

    await check('grouped novels, tour filters and translated search links', phone, async (page, visit) => {
      await visit('/library/?group=collection&category=Novel&q=Illidan#bookshelves');
      await page.locator('#library-search').waitFor();
      assert.equal(await page.locator('#library-group').inputValue(), 'collection');
      assert.ok(await page.locator('.library-shelves [data-book]').count() > 0);
      await visit('/tours/?category=raid-chronicle&q=fire');
      assert.equal(await page.locator('[data-tour-search]').inputValue(), 'fire');
      await page.locator('[data-tour-search]').fill('');
      assert.equal(new URL(page.url()).search, '?category=raid-chronicle');
      await visit('/fr/gallery/?q=arthas');
      await page.locator('.lang-switcher-toggle').press('Enter');
      assert.match(await page.locator('[data-locale-link="de"]').getAttribute('href'), /\/de\/gallery\/\?q=arthas$/);
      await page.keyboard.press('Escape');
      await page.locator('[data-gallery-search]').fill('');
      assert.equal(new URL(page.url()).search, '');
    });

    await check('store reset, desktop filters and community links', phone, async (page, visit) => {
      await visit('/store/?q=arthas&dept=library#store-catalog');
      await page.setViewportSize(short);
      await page.locator('.store-sidebar-disclosure[open]').waitFor();
      await page.locator('#store-reset').press('Enter');
      assert.equal(new URL(page.url()).search, '');
      await visit('/community/#panel-maps');
      await page.locator('[data-tab-id="maps"][aria-selected="true"]').waitFor();
      await page.locator('#panel-maps:not([hidden])').waitFor();
    });

    await check('painted map without WebGL', short, async (page, visit) => {
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...options) {
          return /webgl/.test(type) ? null : get.call(this, type, ...options);
        };
      });
      await visit('/classic/kalimdor/');
      await page.locator('#globe-view[data-texture="game"]').waitFor();
      for (const control of ['toggle-3d', 'compass', 'toggle-basemap']) {
        await page.locator(`[data-earth-control="${control}"][aria-disabled="true"]`).waitFor({ state: 'attached' });
      }
    });

    await check('video jump links and player lifetime', phone, async (page, visit) => {
      await page.route('**/embed/**', route => route.fulfill({ contentType: 'text/html', body: '' }));
      await visit('/videos/?group=creator');
      const links = page.locator('.videos-hero nav a:visible');
      assert.ok(await links.count());
      assert.ok(await links.evaluateAll(items => items.every(a => document.getElementById(a.hash.slice(1)))));
      const card = page.locator('[data-video-card]').first();
      await card.locator('.yt-play-button').press('Enter');
      const player = await card.locator('iframe').elementHandle();
      const term = (await card.getAttribute('data-search')).trim().split(/\s+/)[0];
      await page.locator('#videos-search').fill(term);
      assert.ok(await player.evaluate(el => el.isConnected));
      await page.locator('#videos-search').fill('no-such-video-12345');
      assert.equal(await player.evaluate(el => el.isConnected), false);
    });
  } finally {
    await browser.close();
  }
}
if (failures) process.exitCode = 1;
