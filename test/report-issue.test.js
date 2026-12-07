import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { FACT_CHECKS, GITHUB_NEW_ISSUE_URL } from '../src/report-issue.js';
import { renderHomePage } from '../scripts/home-page.js';
import { renderNotFoundPage } from '../scripts/not-found-page.js';
import { renderPolicyPage } from '../scripts/policy-pages.js';
import { renderSiteHeader } from '../scripts/site-nav.js';
import { productionOrigin } from '../scripts/social-pages.js';

test('report-issue assets exist and the Red Shirt Guy artwork matches 404 4:3 WebP specs', async () => {
  const artPath = new URL('../src/report-issue-fact-checker.webp', import.meta.url);
  assert.ok(existsSync(artPath));
  assert.ok(existsSync(new URL('../src/report-issue.css', import.meta.url)));
  assert.ok(existsSync(new URL('../src/report-issue.js', import.meta.url)));

  const meta = await sharp(fileURLToPath(artPath)).metadata();
  assert.equal(meta.format, 'webp');
  assert.equal(meta.width, 1200);
  assert.equal(meta.height, 896);
});

test('report-issue modal links to the exact GitHub new issue URL in a new tab with native dialog semantics', async () => {
  assert.equal(GITHUB_NEW_ISSUE_URL, 'https://github.com/AdamJSturrock/wowcosmos/issues/new');
  assert.ok(FACT_CHECKS.length >= 8);
  assert.match(FACT_CHECKS[0], /Falstad/i);

  const js = await readFile(new URL('../src/report-issue.js', import.meta.url), 'utf8');
  assert.match(js, /dialog\.setAttribute\('closedby',\s*'any'\)/);
  assert.match(js, /dialog\.setAttribute\('aria-labelledby',\s*'report-issue-title'\)/);
  assert.match(js, /<h1 id="report-issue-title">/);
  assert.match(js, /src="\/src\/report-issue-fact-checker\.webp"/);
  assert.match(js, /Well, Ackchyually/);
  assert.match(js, /href="\$\{GITHUB_NEW_ISSUE_URL\}"/);
  assert.match(js, /target="_blank"/);
  assert.match(js, /rel="noopener noreferrer"/);
  assert.doesNotMatch(js, /role="dialog"/);
  assert.doesNotMatch(js, /aria-modal/);
});

test('report-issue CSS follows modern top-layer dialog scroll containment and animation rules', async () => {
  const css = await readFile(new URL('../src/report-issue.css', import.meta.url), 'utf8');
  assert.match(css, /\.report-issue-dialog:modal\s*\{[\s\S]*overscroll-behavior:\s*contain;/);
  assert.match(css, /\.report-issue-dialog::backdrop\s*\{[\s\S]*overflow:\s*hidden;[\s\S]*overscroll-behavior:\s*contain;/);
  assert.match(css, /@starting-style/);
  assert.match(css, /transition-behavior:\s*allow-discrete;/);
  assert.match(css, /transition-property:[^;]*\bdisplay\b[^;]*\boverlay\b/);
});

test('Report an issue modal triggers are rendered across the site header, footers, and atlas', async () => {
  const headerHtml = renderSiteHeader({ page: 'Home', basePath: '/', locale: 'en' });
  assert.match(headerHtml, /data-open-report-issue/);
  assert.match(headerHtml, /aria-controls="report-issue-dialog"/);

  const homeHtml = renderHomePage(productionOrigin, 'en');
  assert.match(homeHtml, /class="footer-report-issue" data-open-report-issue/);

  const notFoundHtml = renderNotFoundPage(productionOrigin, 'en');
  assert.match(notFoundHtml, /class="footer-report-issue" data-open-report-issue/);

  const privacyHtml = renderPolicyPage('/privacy/', productionOrigin, 'en');
  assert.match(privacyHtml, /class="footer-report-issue" data-open-report-issue/);

  const atlasHtml = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(atlasHtml, /href="\/src\/report-issue\.css"/);
  assert.match(atlasHtml, /data-open-report-issue/);
});
