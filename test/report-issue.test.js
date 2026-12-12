import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  createReportIssueDialog, FACT_CHECKS, formatCorrectionDetails, GITHUB_NEW_ISSUE_URL, initReportIssueModal, openReportIssueModal,
} from '../src/report-issue.js';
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
  assert.match(js, /<h2 id="report-issue-title">/);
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

test('report buttons reference an existing dialog before any button is clicked', t => {
  const nodes = [];
  const doc = globalThis.document;
  t.after(() => { if (doc) globalThis.document = doc; else delete globalThis.document; });
  globalThis.document = Object.assign(new EventTarget(), {
    body: { append: element => nodes.push(element) },
    getElementById: id => nodes.find(element => element.id === id),
    createElement: tag => Object.assign(new EventTarget(), {
      tag, open: false, setAttribute() {}, querySelector() { return null; },
    }),
  });
  initReportIssueModal();
  const dialog = document.getElementById('report-issue-dialog');
  assert.equal(dialog?.tag, 'dialog');
  assert.equal(dialog.open, false);
  initReportIssueModal();
  assert.equal(nodes.length, 1);
});

test('report dialog ignores secondary and drag gestures and an old close cannot cancel a reopen', async t => {
  const attributes = new Set();
  const pending = [];
  const dialog = Object.assign(new EventTarget(), {
    id: 'report-issue-dialog',
    open: true,
    close() { this.open = false; },
    showModal() { this.open = true; },
    hasAttribute: name => attributes.has(name),
    setAttribute: name => attributes.add(name),
    removeAttribute: name => attributes.delete(name),
    getBoundingClientRect: () => ({ left: 50, right: 500, top: 50, bottom: 500 }),
    getAnimations: () => [{ finished: new Promise(resolve => pending.push(resolve)) }],
    querySelector: () => null,
  });
  let existingDialog;
  setGlobals(t, {
    HTMLDialogElement: class {},
    window: { location: new URL('https://atlas.example/store/') },
    document: {
      head: {},
      body: { append: created => { existingDialog = created; } },
      createElement: () => dialog,
      getElementById: () => existingDialog,
      querySelector: () => ({}),
      querySelectorAll: () => [dialog],
    },
  });
  await openReportIssueModal();
  const press = (type, button = 0, clientX = 0, pointerId = 1) => {
    const event = Object.assign(new Event(type), { button, clientX, clientY: 0, pointerId, isPrimary: true });
    dialog.dispatchEvent(event);
  };
  press('pointerdown', 2);
  press('pointerup', 2);
  press('pointerdown');
  press('pointerup', 0, 20);
  press('pointerdown');
  press('pointercancel');
  press('pointerup');
  assert.equal(pending.length, 0);

  press('pointerdown');
  press('pointerup');
  assert.equal(dialog.hasAttribute('data-closing'), true);
  await openReportIssueModal();
  assert.equal(dialog.hasAttribute('data-closing'), false);
  press('pointerdown');
  press('pointerup');
  pending[0]();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(dialog.open, true);
  assert.equal(dialog.hasAttribute('data-closing'), true);
  pending[1]();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(dialog.open, false);
});

test('report modal retries a stylesheet that failed to load', async t => {
  let link;
  let attempts = 0;
  const dialog = {
    id: 'report-issue-dialog', open: true, querySelector: () => null, removeAttribute() {},
  };
  setGlobals(t, {
    document: {
      body: {},
      head: { append(node) { link = node; attempts++; } },
      createElement: () => ({ remove() { link = undefined; } }),
      querySelector: () => link,
      querySelectorAll: () => [dialog],
      getElementById: () => dialog,
    },
  });
  const first = openReportIssueModal();
  link.onerror();
  await first;
  assert.equal(link, undefined);
  const second = openReportIssueModal();
  assert.equal(attempts, 2);
  link.onload();
  await second;
});

test('a denied clipboard request exposes the current link for manual copying and announces the failure', async t => {
  const copy = Object.assign(new EventTarget(), { focus() {} });
  const status = {};
  const link = { hidden: true, focus() { this.focused = true; }, select() { this.selected = true; } };
  const textarea = {
    setAttribute() {}, style: {}, focus() {}, select() {}, remove() {},
  };
  const dialog = Object.assign(new EventTarget(), {
    open: true,
    setAttribute() {},
    append() {},
    querySelector: selector => ({
      '[data-ri-copy]': copy, '[data-ri-link-fallback]': link, '[data-ri-copy-status]': status,
    })[selector] ?? null,
  });
  const url = 'https://atlas.example/store/?q=arthas#store-catalog';
  setGlobals(t, {
    window: { location: new URL(url) },
    navigator: { clipboard: { async writeText() { throw new Error('Access denied'); } } },
    document: {
      body: { append() {} },
      getElementById: () => null,
      createElement: tag => (tag === 'dialog' ? dialog : textarea),
      execCommand: () => false,
    },
    setTimeout() { return 0; },
  });
  createReportIssueDialog();
  copy.dispatchEvent(new Event('click'));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(link.hidden, false);
  assert.equal(link.value, url);
  assert.equal(link.focused, true);
  assert.equal(link.selected, true);
  assert.match(status.textContent, /copy the link from the text field/);
});

function setGlobals(t, globals) {
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
}

test('contextual corrections copy only the active route and known entity fields', () => {
  const url = 'https://wowcosmos.com/atlas/retail/deadmines/?boss=49&access=secret&floor=1#encounters';
  const details = formatCorrectionDetails(url, { entity: 'boss-49', edition: 'retail' });
  assert.ok(details.includes('/deadmines/?boss=49&floor=1#encounters'));
  assert.match(details, /Record: boss-49/);
  assert.match(details, /Edition: retail/);
  assert.doesNotMatch(details, /access|secret/);
  assert.equal(formatCorrectionDetails(url, { entity: 'invalid record' }), '');
  assert.match(formatCorrectionDetails('https://wowcosmos.com//public.example/', { entity: 'boss-49' }),
    /^Page: https:[/][/]wowcosmos[.]com[/][/]/);
});
