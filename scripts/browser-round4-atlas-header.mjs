// Run against an Atlas preview with the optional Playwright browsers installed.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright-core';

const baseURL = process.env.ATLAS_URL || 'http://127.0.0.1:4173';
const engines = { chromium, firefox, webkit };
const selected = process.argv.slice(2);
const desktopPanelBreakpoint = 980;
const mobileBreakpoint = 780;
const mapWidths = [390, 779, 780, 781, 799, 800, 979, 980, 981, 1050, 1051, 1263, 1264, 1265, 1366];
const worldWidths = [390, 780, 781, 799, 980, 981, 1265, 1366];
const links = [
  ['.atlas-tours', '/tours/'],
  ['.atlas-videos', '/videos/'],
  ['.atlas-library', '/library/'],
];
const controls = [
  '#index .index-heading :is(a[href], button)',
  '#index .index-top > [data-open-finder]',
  '.map-navigation :is(button, a[href], summary):not(#atlas-overflow *, #breadcrumbs *)',
  '#breadcrumbs:not(:empty)',
  '#atlas-more-desktop',
  '.atlas-tours, .atlas-videos, .atlas-library, .atlas-tour-shop',
  '#place-lore-toggle',
  '.lang-switcher--atlas summary',
].join(', ');

for (const name of selected.length ? selected : Object.keys(engines)) {
  assert.ok(engines[name], 'Unsupported Playwright engine: ' + name);
  const browser = await engines[name].launch();
  try {
    const page = await browser.newPage({ baseURL, viewport: { width: 1366, height: 880 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      // Keep header layout testing independent of WebGL availability.
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        return /webgl/.test(type) ? null : getContext.call(this, type, ...options);
      };
      if (!localStorage.getItem('wowcosmos-sightings-v3')) {
        localStorage.setItem('wowcosmos-sightings-v3', JSON.stringify({ found: ['uluu'] }));
        localStorage.setItem('wowcosmos-achievements-v1', JSON.stringify({
          unlocked: { 'starships-first-contact': Date.UTC(2000, 0, 15) },
        }));
      }
      localStorage.setItem('wowcosmos-sightings-sound', 'off');
    });

    async function settle() {
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    }

    async function ready() {
      await page.waitForFunction(() => !document.documentElement.dataset.atlasBoot
        && document.querySelector('.workspace')?.hasAttribute('data-index-open'), undefined, { timeout: 30000 });
      await page.locator('#achievements-dialog').waitFor({ state: 'attached' });
      await page.evaluate(() => document.fonts.ready);
      await settle();
    }

    async function visit(path) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      assert.ok(response?.ok(), path + ' returned ' + response?.status());
      await ready();
    }

    const workspace = page.locator('.workspace');
    const overflow = page.locator('#atlas-overflow');
    const more = page.locator('[popovertarget="atlas-overflow"]:visible');
    const desktopLanguage = page.locator('.lang-switcher--atlas summary');

    async function checkPointerTarget(control) {
      await control.scrollIntoViewIfNeeded();
      const result = await control.evaluate(element => {
        const rect = element.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        return { reachable: element.contains(hit), label: element.getAttribute('aria-label') || element.textContent.trim() };
      });
      assert.ok(result.reachable, name + ' pointer target is covered: ' + result.label);
    }

    async function activate(control, { trial = false } = {}) {
      if (name !== 'webkit') {
        await control.click({ trial });
        return;
      }
      // WebKit's headless driver can deliver mouse events outside the viewport even
      // when DOM hit testing passes. Verify the pointer target and use native keys.
      await checkPointerTarget(control);
      await control.focus();
      assert.ok(await control.evaluate(element => element === document.activeElement), 'WebKit target is not focusable');
      if (!trial) await page.keyboard.press('Enter');
    }

    async function setSidebar(open) {
      if (await workspace.getAttribute('data-index-open') !== String(open)) {
        if (!open) await activate(page.locator('#index .index-close'));
        else if (await page.locator('.map-navigation .index-open').isVisible()) {
          await activate(page.locator('.map-navigation .index-open'));
        } else {
          await activate(more);
          await activate(overflow.locator('[data-open-directory]'));
        }
        await page.locator('.workspace[data-index-open="' + open + '"]').waitFor();
      }
      await settle();
    }

    async function verifyGeometry(context, sidebarOpen) {
      const result = await page.evaluate(selector => {
        const visible = el => {
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return rect.width > 0 && rect.height > 0 && style.visibility === 'visible' && style.display !== 'none';
        };
        const elements = [...document.querySelectorAll(selector)].filter(visible);
        const badges = elements.flatMap(el => [...el.querySelectorAll('.collection-count, .achievements-points')])
          .filter(visible);
        const label = el => el.id || el.getAttribute('aria-label') || el.className || el.textContent.trim();
        const viewport = { right: document.documentElement.clientWidth, bottom: document.documentElement.clientHeight };
        const regions = [...elements, ...badges].map(el => ({ el, rect: el.getBoundingClientRect() }));
        const violations = [];
        for (let i = 0; i < regions.length; i++) {
          const { el, rect } = regions[i];
          if (rect.left < -1 || rect.top < -1 || rect.right > viewport.right + 1 || rect.bottom > viewport.bottom + 1) {
            violations.push(label(el) + ' outside viewport at ' + JSON.stringify(rect.toJSON()));
          }
          for (let j = i + 1; j < regions.length; j++) {
            const other = regions[j];
            if (el.contains(other.el) || other.el.contains(el)) continue;
            const overlapX = Math.min(rect.right, other.rect.right) - Math.max(rect.left, other.rect.left);
            const overlapY = Math.min(rect.bottom, other.rect.bottom) - Math.max(rect.top, other.rect.top);
            if (overlapX > 1 && overlapY > 1) violations.push(label(el) + ' overlaps ' + label(other.el));
          }
          if (badges.includes(el) || getComputedStyle(el).pointerEvents === 'none') continue;
          for (const fraction of [0.2, 0.5, 0.8]) {
            const front = document.elementFromPoint(rect.left + rect.width * fraction, rect.top + rect.height / 2);
            if (!front || !el.contains(front)) {
              violations.push(label(el) + ' is covered by ' + (front ? label(front) : 'the viewport'));
              break;
            }
          }
        }
        return {
          controls: elements.length, badges: badges.map(el => el.className), violations,
          mapWidth: document.querySelector('.map-shell').getBoundingClientRect().width,
          pageWidth: viewport.right,
        };
      }, controls);
      assert.ok(result.controls >= 3, context + ' rendered too few header controls');
      assert.deepEqual(result.violations, [], context + ' header geometry');

      if (sidebarOpen || result.pageWidth > mobileBreakpoint) {
        assert.ok(result.badges.includes('collection-count'), context + ' missing the seeded collection badge');
        assert.ok(result.badges.includes('achievements-points'), context + ' missing the seeded achievement badge');
      }
      if (sidebarOpen) {
        const square = page.locator('#index .index-heading .atlas-brand img');
        const icon = await square.evaluate(async el => {
          await el.decode();
          const rect = el.getBoundingClientRect();
          return {
            src: new URL(el.currentSrc).pathname,
            width: rect.width, height: rect.height, naturalWidth: el.naturalWidth, naturalHeight: el.naturalHeight,
          };
        });
        assert.equal(icon.src, '/brand/icon-192.png', context);
        assert.ok(icon.width >= 42 && Math.abs(icon.width - icon.height) < 1
          && icon.naturalWidth > 0 && icon.naturalWidth === icon.naturalHeight, context + ' square sidebar icon');
      }
      return result;
    }

    async function verifyMore(context, viewportWidth, sidebarOpen, mapWidth, locale, nextLocale) {
      if (viewportWidth <= mobileBreakpoint && sidebarOpen) return;
      const mobile = viewportWidth <= mobileBreakpoint;
      const compact = mobile || mapWidth <= desktopPanelBreakpoint;
      assert.equal(await more.count(), 1, context + ' visible More trigger count');
      assert.equal(await more.getAttribute('id'), mobile ? 'atlas-more' : 'atlas-more-desktop', context);
      for (const [selector] of links) {
        assert.equal(await page.locator(selector).isVisible(), !compact, context + ' ' + selector + ' visibility');
      }
      assert.equal(await desktopLanguage.isVisible(), !compact, context + ' desktop language shortcut visibility');

      await activate(more);
      await overflow.waitFor();
      for (const [, path] of links) {
        const fallback = overflow.locator('a[href="/' + locale + path + '"]');
        assert.equal(await fallback.isVisible(), true, context + ' More link to ' + path);
        await activate(fallback, { trial: true });
      }
      const language = overflow.locator('.lang-switcher-inline [data-locale-link="' + nextLocale + '"]');
      assert.equal(await language.isVisible(), compact, context + ' More language controls visibility');
      if (compact) {
        await activate(language, { trial: true });
        assert.ok(new URL(await language.getAttribute('href'), baseURL).pathname.startsWith('/' + nextLocale + '/'), context);
      }
      await page.keyboard.press('Escape');
      await overflow.waitFor({ state: 'hidden' });
    }

    async function sweep(locale, nextLocale, widths) {
      for (const width of widths) {
        await page.setViewportSize({ width, height: 880 });
        await settle();
        for (const sidebarOpen of [false, true]) {
          const context = name + ' ' + locale + ' ' + width + 'px sidebar ' + (sidebarOpen ? 'open' : 'closed');
          await setSidebar(sidebarOpen);
          const { mapWidth } = await verifyGeometry(context, sidebarOpen);
          await verifyMore(context, width, sidebarOpen, mapWidth, locale, nextLocale);
        }
      }
    }

    await visit('/de/classic/eastern-kingdoms/');
    assert.match(await page.locator('html').getAttribute('lang'), /^de\b/i);
    assert.notEqual(await page.locator('#atlas-more-desktop').getAttribute('aria-label'), 'More', 'German labels did not load');
    await sweep('de', 'fr', mapWidths);

    await page.setViewportSize({ width: 799, height: 880 });
    await setSidebar(false);
    await activate(more);
    const french = overflow.locator('.lang-switcher-inline [data-locale-link="fr"]');
    const target = new URL(await french.getAttribute('href'), baseURL);
    await activate(french);
    await page.waitForURL(url => url.pathname === target.pathname);
    await ready();
    assert.match(await page.locator('html').getAttribute('lang'), /^fr\b/i);

    await visit('/fr/atlas/');
    await sweep('fr', 'de', worldWidths);
    assert.deepEqual(errors, [], name + ' page errors');
    console.log('PASS', name, 'Atlas header geometry, square sidebar icon and More navigation in both languages');
  } finally {
    await browser.close();
  }
}
