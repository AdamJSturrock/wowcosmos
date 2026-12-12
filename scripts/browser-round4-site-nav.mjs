// Run against the homepage preview with optional Playwright browsers installed.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright-core';

const baseURL = process.env.ATLAS_URL || 'http://127.0.0.1:4173';
const engines = { chromium, firefox, webkit };
const selected = process.argv.slice(2);

for (const name of selected.length ? selected : Object.keys(engines)) {
  assert.ok(engines[name], `Unknown browser ${name}`);
  const browser = await engines[name].launch();
  try {
    const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const menuItems = page.locator('.site-masthead.is-wide [data-nav-dropdown]');
    await menuItems.first().waitFor();
    await page.evaluate(() => document.fonts.ready);

    async function beginSample(item) {
      await item.evaluate(node => {
        const trigger = node.querySelector('.site-nav-dropdown-trigger');
        const menu = node.querySelector('.site-nav-dropdown-list');
        const capture = { active: true, frames: [] };
        window.navCapture = capture;
        const sample = () => {
          if (!capture.active) return;
          const style = getComputedStyle(menu);
          const box = menu.getBoundingClientRect();
          if (style.display !== 'none' && style.visibility === 'visible' && Number(style.opacity) > 0.03 && box.height > 0) {
            const anchor = trigger.getBoundingClientRect();
            const ideal = menu.dataset.dropdownLayout === 'list'
              ? anchor.left
              : anchor.left + anchor.width / 2 - box.width / 2;
            const left = Math.max(12, Math.min(Math.max(12, innerWidth - box.width - 12), ideal));
            const aligned = Math.abs(box.left - left) <= 3;
            const adjacent = (box.top >= anchor.bottom - 2 && box.top <= anchor.bottom + 18)
              || Math.abs(box.bottom - (anchor.top - 8)) <= 9;
            capture.frames.push({ aligned, adjacent, top: box.top, anchorBottom: anchor.bottom });
          }
          requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      });
    }

    async function finishSample(phase, mustHaveFrames = true) {
      const frames = await page.evaluate(() => {
        window.navCapture.active = false;
        return window.navCapture.frames;
      });
      if (mustHaveFrames) assert.ok(frames.length, `${phase} produced no visible frames`);
      assert.deepEqual(frames.filter(frame => !frame.aligned || !frame.adjacent), [], `${phase} painted outside its anchor`);
    }

    const item = menuItems.first();
    const trigger = item.locator('.site-nav-dropdown-trigger');
    await beginSample(item);
    if (name === 'webkit') {
      // Headless WebKit can offset synthetic mouse coordinates. Exercise the
      // same pointer listener without depending on its host-window position.
      await item.dispatchEvent('pointerenter', { pointerType: 'mouse' });
    } else {
      await trigger.hover();
    }
    await page.waitForFunction(() => window.navCapture.frames.length > 2);
    await finishSample('Opening on hover');

    await beginSample(item);
    if (name === 'webkit') await item.dispatchEvent('pointerleave', { pointerType: 'mouse' });
    else await page.mouse.move(20, 860);
    await page.waitForFunction(() => document.querySelector('.site-masthead.is-wide [data-nav-dropdown] .site-nav-dropdown-trigger')?.getAttribute('aria-expanded') === 'false');
    await item.locator('.site-nav-dropdown-list').waitFor({ state: 'hidden' });
    await finishSample('Closing after hover', false);

    const next = menuItems.nth(1);
    const nextTrigger = next.locator('.site-nav-dropdown-trigger');
    await beginSample(next);
    await nextTrigger.press('Enter');
    await page.waitForFunction(() => window.navCapture.frames.length > 2);
    await finishSample('Opening with the keyboard');

    const games = next.locator('#site-games-menu');
    await games.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
    const cards = await games.locator('a').evaluateAll(links => links.map(link => {
      const card = link.getBoundingClientRect();
      const centerY = rect => rect.top + rect.height / 2;
      return {
        left: card.left,
        top: card.top,
        bottom: card.bottom,
        offsets: [...link.querySelectorAll('img, .site-nav-game-copy, .site-nav-game-badge')]
          .map(part => centerY(part.getBoundingClientRect()) - centerY(card)),
      };
    }));
    assert.equal(cards.length, 5);
    for (const [index, card] of cards.entries()) {
      assert.equal(card.left, cards[0].left, 'Games cards share a single column');
      if (index > 0) assert.ok(card.top > cards[index - 1].bottom, 'Games cards stack vertically');
      assert.ok(card.offsets.every(offset => Math.abs(offset) <= 1), 'Games logos, text, and badges are centered');
    }

    await nextTrigger.press('Escape');
    await next.locator('.site-nav-dropdown-list').waitFor({ state: 'hidden' });
    assert.deepEqual(errors, []);
    console.log(`PASS ${name} homepage dropdown placement, keyboard interaction, and Games card alignment`);
  } finally {
    await browser.close();
  }
}
