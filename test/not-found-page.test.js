import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { renderNotFoundPage } from '../scripts/not-found-page.js';
import { productionOrigin } from '../scripts/social-pages.js';

test('the 404 Easter egg page renders Warcraft artwork, interactive controls, and localized escape portals', () => {
  const html = renderNotFoundPage(productionOrigin, 'en');
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /<h1>Lost in the Twisting Nether<\/h1>/);
  assert.match(html, /src="\/src\/not-found-nether\.webp"[^>]*fetchpriority="high"/);
  assert.match(html, /id="nf-hearth-btn"[^>]*data-home-href="\/"/);
  assert.match(html, /<progress class="nf-cast-bar" id="nf-cast-bar"/);
  assert.match(html, /id="nf-roll-btn"/);
  assert.match(html, /id="nf-achievement"/);
  assert.match(html, /href="\/atlas\/"/);

  const deHtml = renderNotFoundPage(productionOrigin, 'de');
  assert.match(deHtml, /<html lang="de">/);
  assert.match(deHtml, /data-home-href="\/de\/"/);
  assert.match(deHtml, /<a [^>]*id="nf-hearth-btn" href="\/de\/"/);
  assert.match(deHtml, /href="\/de\/atlas\/"/);
});

test('404 home shortcut cancels a pending cast on repeat clicks and before Back restores the page', async t => {
  const home = Object.assign(new EventTarget(), { href: 'https://atlas.example/de/' });
  const label = { textContent: 'Ruhestein wirken' };
  const cast = { hidden: true };
  const nodes = {
    'nf-hearth-btn': home, 'nf-hearth-label': label, 'nf-cast': cast,
    'nf-cast-time': { textContent: '2.2s' }, 'nf-cast-bar': { value: 0 },
  };
  let pending;
  const visits = [];
  const globals = {
    document: { documentElement: { lang: 'DE-de' }, getElementById: id => nodes[id] },
    window: Object.assign(new EventTarget(), {
      matchMedia: () => ({ matches: false }), location: { assign: url => visits.push(url) },
    }),
    requestAnimationFrame(callback) { pending = callback; return 0; },
    cancelAnimationFrame() { pending = undefined; },
  };
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
    globalThis[key] = value;
  }
  await import('../src/not-found.js');
  const click = () => home.dispatchEvent(new Event('click', { cancelable: true }));
  assert.equal(click(), false);
  assert.equal(cast.hidden, false);
  assert.match(label.textContent, /Erneut klicken/);
  assert.equal(click(), true, 'second click follows the native home link');
  assert.equal(pending, undefined);
  click();
  window.dispatchEvent(new Event('pagehide'));
  assert.equal(pending, undefined);
  assert.equal(cast.hidden, true);
  assert.equal(label.textContent, 'Ruhestein wirken');
  click();
  pending(100);
  assert.equal(nodes['nf-cast-time'].textContent, '2.2s');
  assert.equal(nodes['nf-cast-bar'].value, 0);
  pending(3100);
  assert.deepEqual(visits, [home.href]);
});

test('the 404 Easter egg assets exist in src/', () => {
  assert.ok(existsSync(new URL('../src/not-found-nether.webp', import.meta.url)));
  assert.ok(existsSync(new URL('../src/not-found.css', import.meta.url)));
  assert.ok(existsSync(new URL('../src/not-found.js', import.meta.url)));
});
