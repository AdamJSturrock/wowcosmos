#!/usr/bin/env node
// Real-GPU smoke test for the satellite basemap, ocean tint, polar caps and 3D model overlay.
// Headless/CI Chrome falls back to a software renderer and cannot validate these, so run this on a
// machine with a real GPU and attach `out/gpu-smoke/*.png` to your PR or to the GPU verification issue.
//
//   npm start                                   # in one terminal
//   npm i --no-save playwright-core             # once
//   node scripts/gpu-smoke.mjs [baseUrl]        # in another (opens a visible Chrome window)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const base = process.argv[2] || 'http://127.0.0.1:4173';
const out = new URL('../out/gpu-smoke/', import.meta.url).pathname;
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: false });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const problems = [];
page.on('pageerror', error => problems.push(`pageerror: ${error.message}`));
page.on('console', message => { if (message.type() === 'error') problems.push(`console: ${message.text().slice(0, 160)}`); });

const renderer = await page.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl');
  const info = gl?.getExtension('WEBGL_debug_renderer_info');
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';
});
console.log('WebGL renderer:', renderer);
if (/swiftshader|llvmpipe|software/i.test(renderer)) {
  console.error('This is a software renderer; results are NOT valid for GPU verification.');
  process.exitCode = 2;
}

const shot = async name => { await page.screenshot({ path: `${out}${name}.png` }); console.log('saved', `${out}${name}.png`); };
const press = async (label) => page.evaluate(label => {
  const button = [...document.querySelectorAll('[data-earth-control], button')].find(item =>
    (item.getAttribute('aria-label') || item.innerText || '').trim().toLowerCase().startsWith(label));
  button?.click();
  return Boolean(button);
}, label);

await page.goto(`${base}/midnight/kalimdor/`, { waitUntil: 'load' });
await page.waitForTimeout(5000);
await shot('01-artwork');

await press('minimap basemap');            // MAP: satellite basemap on
await page.waitForTimeout(12000);          // minimap WebPs are large
await shot('02-satellite-all-continents'); // checklist: every continent shows minimap, ocean tint, no seams

await press('3d terrain');
await page.waitForTimeout(4000);
await shot('03-satellite-tilted');         // checklist: ocean tint + 3D models anchored on relief

for (let i = 0; i < 12; i += 1) await page.keyboard.press('e'); // rotate the camera
await page.waitForTimeout(1500);
await shot('04-rotated');                  // checklist: models upright, correct horizon occlusion

for (let i = 0; i < 6; i += 1) await page.keyboard.press('Shift+ArrowUp');
await page.waitForTimeout(1500);
await shot('05-high-tilt-poles');          // checklist: no streaking at the poles

await browser.close();
if (problems.length) console.log('Problems:\n' + [...new Set(problems)].join('\n'));
