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
  assert.match(deHtml, /href="\/de\/atlas\/"/);
});

test('the 404 Easter egg assets exist in src/', () => {
  assert.ok(existsSync(new URL('../src/not-found-nether.webp', import.meta.url)));
  assert.ok(existsSync(new URL('../src/not-found.css', import.meta.url)));
  assert.ok(existsSync(new URL('../src/not-found.js', import.meta.url)));
});
