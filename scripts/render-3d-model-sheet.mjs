#!/usr/bin/env node
/**
 * Render multi-angle 3D studio reference sheets directly from WoWCosmos GLB models
 * (showcase-3d-manifest.js, boss-3d-manifest.js, or a local .glb file).
 *
 * Uses the project's own Three.js viewer (src/boss-viewer-3d.js) inside headless Chrome
 * so every WoW M2 shader, material, particle emitter, and animation pose matches the
 * live in-game model. Produces crisp 4-angle studio reference sheets (Front, Hero 3/4,
 * Upper-Body Close-Up, Opposite 3/4) ideal for visually inspecting models and deriving
 * model-accurate Blizzard painterly concept art.
 *
 * Usage:
 *   node scripts/render-3d-model-sheet.mjs --slug xalatath
 *   node scripts/render-3d-model-sheet.mjs --slug arthas-paladin --clip Ready --time 0.25 --individual
 *   node scripts/render-3d-model-sheet.mjs --boss 2361 --clip Cast --lighting void
 *   node scripts/render-3d-model-sheet.mjs --batch arthas-paladin,sylvanas-ranger-general,xalatath,the-vindicaar
 *   node scripts/render-3d-model-sheet.mjs --glb /path/to/model.glb --name my-model
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
};

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not locate Google Chrome / Chromium. Set CHROME_PATH env var.');
}

function parseArgs(argv) {
  const opts = {
    slugs: [],
    bosses: [],
    glb: null,
    name: null,
    clip: 'Stand',
    time: 0.12,
    lighting: '',
    style: 'standard',
    transparent: false,
    individual: false,
    size: 800,
    outDir: path.join(ROOT, 'data', 'model-sheets'),
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--slug' && argv[i + 1]) opts.slugs.push(argv[++i]);
    else if (a === '--batch' && argv[i + 1]) {
      opts.slugs.push(...argv[++i].split(',').map(s => s.trim()).filter(Boolean));
    } else if (a === '--boss' && argv[i + 1]) opts.bosses.push(argv[++i]);
    else if (a === '--glb' && argv[i + 1]) opts.glb = path.resolve(argv[++i]);
    else if (a === '--name' && argv[i + 1]) opts.name = argv[++i];
    else if (a === '--clip' && argv[i + 1]) opts.clip = argv[++i];
    else if (a === '--time' && argv[i + 1]) opts.time = Number(argv[++i]);
    else if (a === '--lighting' && argv[i + 1]) opts.lighting = argv[++i];
    else if (a === '--style' && argv[i + 1]) opts.style = argv[++i];
    else if (a === '--transparent') opts.transparent = true;
    else if (a === '--individual') opts.individual = true;
    else if (a === '--size' && argv[i + 1]) opts.size = Math.max(256, Math.min(1600, Number(argv[++i]) || 800));
    else if (a === '--out' && argv[i + 1]) opts.outDir = path.resolve(argv[++i]);
    else if (a === '--help' || a === '-h') {
      console.log(`Usage: node scripts/render-3d-model-sheet.mjs --slug <slug> [--clip Stand] [--time 0.12] [--lighting gold] [--size 800] [--individual] [--transparent] [--out data/model-sheets]`);
      process.exit(0);
    }
  }
  return opts;
}

const VIEWS = [
  { id: 'front', label: 'FRONT (0°)', yawDeg: 0, pitchDeg: 4, distScale: 0.92, targetYRatio: 0.0 },
  { id: 'hero34', label: 'HERO 3/4 (+32°)', yawDeg: 32, pitchDeg: -3, distScale: 0.90, targetYRatio: 0.0 },
  { id: 'closeup', label: 'FACE & ARMOR CLOSE-UP', yawDeg: 10, pitchDeg: 2, distScale: 0.44, targetYRatio: 0.27 },
  { id: 'opposite34', label: 'PROFILE 3/4 (-42°)', yawDeg: -42, pitchDeg: 5, distScale: 0.94, targetYRatio: 0.0 },
];

function buildStudioHTML(jobs, opts) {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  html, body { margin: 0; padding: 0; background: #1a1d24; overflow: hidden; }
  #stage { width: ${opts.size}px; height: ${opts.size}px; position: relative; }
</style>
</head>
<body>
<div id="stage"></div>
<script type="module">
import {
  createBoss3DStage,
  resolveShowcase3DModel,
  resolveBoss3DModel,
} from '/src/boss-viewer-3d.js';

const JOBS = ${JSON.stringify(jobs)};
const VIEWS = ${JSON.stringify(VIEWS)};
const OPTS = ${JSON.stringify({
    clip: opts.clip,
    time: opts.time,
    lighting: opts.lighting,
    style: opts.style,
    transparent: opts.transparent,
  })};

async function postLog(msg) {
  await fetch('/__log', { method: 'POST', body: String(msg) }).catch(() => {});
}

async function run() {
  const container = document.getElementById('stage');
  const stage = await createBoss3DStage(container, {
    transparent: true,
    styleMode: OPTS.style || 'standard',
    lighting: OPTS.lighting || 'gold',
    particles: false,
    reducedMotion: true,
  });
  stage.setTransparent(true);
  stage.setTurntable(false);
  stage.setParticlesEnabled(false);

  const deg2rad = d => (d * Math.PI) / 180;

  for (const job of JOBS) {
    try {
      let entry = null;
      if (job.kind === 'glb') {
        entry = { url: '/__local_glb', name: job.id, lighting: OPTS.lighting || 'gold' };
      } else if (job.kind === 'boss') {
        entry = await resolveBoss3DModel(job.bossId);
      } else {
        entry = await resolveShowcase3DModel(job.slug);
      }
      if (!entry) {
        await postLog('MISS ' + job.id + ': model entry not found');
        await fetch('/__job_error?id=' + encodeURIComponent(job.id), { method: 'POST', body: 'Model entry not found' });
        continue;
      }

      const loaded = await stage.loadModel(entry, {
        triggerSplash: false,
        lighting: OPTS.lighting || entry.lighting || 'gold',
      });
      if (!loaded) {
        await fetch('/__job_error?id=' + encodeURIComponent(job.id), { method: 'POST', body: 'Failed to load GLB' });
        continue;
      }

      stage.applyStyleMode(OPTS.style || 'standard');
      if (loaded.clips && loaded.clips.length) {
        const preferred = OPTS.clip || 'Stand';
        const match = loaded.clips.find(c => c.toLowerCase() === preferred.toLowerCase())
          || loaded.clips.find(c => /stand|idle|ready/i.test(c))
          || loaded.clips[0];
        stage.playClip(match, { fade: 0, freezeAt: OPTS.time });
      }

      const normHeight = loaded.size?.y || 2.0;
      const isWideAsset = (loaded.size?.x || 0) > normHeight * 1.45 || (loaded.size?.z || 0) > normHeight * 1.45;

      for (const view of VIEWS) {
        const distScale = isWideAsset && view.id === 'closeup' ? 0.62 : view.distScale;
        const targetYOffset = isWideAsset && view.id === 'closeup' ? normHeight * 0.08 : normHeight * view.targetYRatio;
        stage.setCameraAngle({
          yaw: deg2rad(view.yawDeg),
          pitch: deg2rad(view.pitchDeg),
          distScale,
          targetYOffset,
          fov: view.id === 'closeup' ? 32 : 36,
        });
        // Wait 2 animation frames for WebGL draw to settle
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const dataUrl = stage.captureDataURL('image/png');
        const res = await fetch(dataUrl);
        const buf = await res.arrayBuffer();
        await fetch('/__upload?id=' + encodeURIComponent(job.id) + '&view=' + encodeURIComponent(view.id) + '&name=' + encodeURIComponent(entry.name || job.id), {
          method: 'POST',
          headers: { 'Content-Type': 'image/png' },
          body: buf,
        });
      }
      await postLog('DONE ' + job.id + ' (' + (entry.name || job.id) + ')');
    } catch (err) {
      await postLog('ERR ' + job.id + ': ' + (err?.stack || err?.message || err));
      await fetch('/__job_error?id=' + encodeURIComponent(job.id), { method: 'POST', body: String(err?.message || err) });
    }
  }

  stage.dispose();
  await fetch('/__done', { method: 'POST', body: 'ok' });
}

run().catch(async err => {
  await postLog('FATAL: ' + (err?.stack || err?.message || err));
  await fetch('/__done', { method: 'POST', body: 'error' }).catch(() => {});
});
</script>
</body>
</html>`;
}

function makeLabelSvg(width, text) {
  const esc = String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="34">
    <rect x="0" y="0" width="${width}" height="34" fill="rgba(12,14,20,0.78)"/>
    <text x="14" y="22" fill="#e8dcc0" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" letter-spacing="1.1">${esc}</text>
  </svg>`);
}

async function compositeSheet(jobId, displayName, panels, opts) {
  const s = opts.size;
  const pad = 8;
  const headerH = 44;
  const totalW = s * 2 + pad * 3;
  const totalH = s * 2 + pad * 3 + headerH;

  const bgColor = opts.transparent
    ? { r: 0, g: 0, b: 0, alpha: 0 }
    : { r: 26, g: 29, b: 36, alpha: 1 };

  const positions = [
    { id: 'front', left: pad, top: headerH + pad },
    { id: 'hero34', left: s + pad * 2, top: headerH + pad },
    { id: 'closeup', left: pad, top: headerH + s + pad * 2 },
    { id: 'opposite34', left: s + pad * 2, top: headerH + s + pad * 2 },
  ];

  const composites = [];
  if (!opts.transparent) {
    const titleSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${headerH}">
      <rect width="${totalW}" height="${headerH}" fill="#11141b"/>
      <text x="18" y="28" fill="#f3d999" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" letter-spacing="0.8">${String(displayName || jobId).replace(/&/g, '&amp;').replace(/</g, '&lt;')} · 3D STUDIO REFERENCE SHEET</text>
    </svg>`);
    composites.push({ input: titleSvg, left: 0, top: 0 });
  }

  fs.mkdirSync(opts.outDir, { recursive: true });

  for (const pos of positions) {
    const rawBuf = panels.get(pos.id);
    if (!rawBuf) continue;
    const viewMeta = VIEWS.find(v => v.id === pos.id);

    // Save individual full-res panel if requested
    if (opts.individual) {
      const indivDir = path.join(opts.outDir, jobId);
      fs.mkdirSync(indivDir, { recursive: true });
      const indivPath = path.join(indivDir, `${pos.id}.png`);
      if (opts.transparent) {
        fs.writeFileSync(indivPath, rawBuf);
      } else {
        await sharp({
          create: { width: s, height: s, channels: 4, background: { r: 30, g: 34, b: 43, alpha: 1 } },
        })
          .composite([{ input: rawBuf, left: 0, top: 0 }])
          .png()
          .toFile(indivPath);
      }
    }

    // Prepare panel tile for 2x2 sheet
    const tile = opts.transparent
      ? rawBuf
      : await sharp({
          create: { width: s, height: s, channels: 4, background: { r: 30, g: 34, b: 43, alpha: 1 } },
        })
          .composite([
            { input: rawBuf, left: 0, top: 0 },
            { input: makeLabelSvg(s, viewMeta.label), left: 0, top: s - 34 },
          ])
          .png()
          .toBuffer();

    composites.push({ input: tile, left: pos.left, top: pos.top });
  }

  const sheetPath = path.join(opts.outDir, `${jobId}-sheet.png`);
  await sharp({
    create: { width: totalW, height: totalH, channels: 4, background: bgColor },
  })
    .composite(composites)
    .png()
    .toFile(sheetPath);

  console.log(`SAVED ${sheetPath} (${totalW}x${totalH})`);
  return sheetPath;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const jobs = [];
  for (const slug of opts.slugs) jobs.push({ kind: 'showcase', slug, id: slug });
  for (const bossId of opts.bosses) jobs.push({ kind: 'boss', bossId: Number(bossId) || bossId, id: `boss-${bossId}` });
  if (opts.glb) {
    if (!fs.existsSync(opts.glb)) throw new Error(`GLB not found: ${opts.glb}`);
    jobs.push({ kind: 'glb', id: opts.name || path.basename(opts.glb, '.glb') });
  }
  if (!jobs.length) {
    console.error('Provide --slug <slug>, --batch <a,b>, --boss <id>, or --glb <path>');
    process.exit(1);
  }

  const studioHtml = buildStudioHTML(jobs, opts);
  const collected = new Map();
  const displayNames = new Map();
  let resolveDone;
  const donePromise = new Promise(r => { resolveDone = r; });

  const server = http.createServer((req, res) => {
    const urlObj = new URL(req.url, 'http://127.0.0.1');
    const p = urlObj.pathname;

    if (p === '/__studio') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(studioHtml);
      return;
    }
    if (p === '/__local_glb' && opts.glb) {
      res.writeHead(200, { 'Content-Type': 'model/gltf-binary' });
      fs.createReadStream(opts.glb).pipe(res);
      return;
    }
    if (p === '/__log') {
      const chunks = [];
      req.on('data', c => chunks.push(c));
      req.on('end', () => {
        console.log('[studio]', Buffer.concat(chunks).toString('utf8'));
        res.writeHead(200);
        res.end('ok');
      });
      return;
    }
    if (p === '/__upload') {
      const id = urlObj.searchParams.get('id');
      const view = urlObj.searchParams.get('view');
      const name = urlObj.searchParams.get('name');
      const chunks = [];
      req.on('data', c => chunks.push(c));
      req.on('end', () => {
        if (!collected.has(id)) collected.set(id, new Map());
        collected.get(id).set(view, Buffer.concat(chunks));
        if (name) displayNames.set(id, name);
        res.writeHead(200);
        res.end('ok');
      });
      return;
    }
    if (p === '/__job_error') {
      const id = urlObj.searchParams.get('id');
      const chunks = [];
      req.on('data', c => chunks.push(c));
      req.on('end', () => {
        console.error(`[studio] ERROR ${id}:`, Buffer.concat(chunks).toString('utf8'));
        res.writeHead(200);
        res.end('ok');
      });
      return;
    }
    if (p === '/__done') {
      res.writeHead(200);
      res.end('ok');
      resolveDone();
      return;
    }

    // Static workspace files
    const rel = decodeURIComponent(p).replace(/^\/+/, '');
    const full = path.resolve(ROOT, rel);
    if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  });

  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const chromePath = findChrome();

  const chromeArgs = [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu-sandbox',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    `--window-size=${opts.size + 40},${opts.size + 120}`,
    '--autoplay-policy=no-user-gesture-required',
    `http://127.0.0.1:${port}/__studio`,
  ];

  const chrome = spawn(chromePath, chromeArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderrTail = '';
  chrome.stderr.on('data', d => {
    stderrTail = (stderrTail + d.toString()).slice(-1500);
  });

  const timeoutMs = Math.max(45000, jobs.length * 25000);
  const timer = setTimeout(() => {
    console.error('Timed out waiting for headless Chrome studio render.\nChrome stderr:\n', stderrTail);
    chrome.kill('SIGKILL');
    server.close();
    process.exit(1);
  }, timeoutMs);

  await donePromise;
  clearTimeout(timer);
  chrome.kill('SIGTERM');
  server.close();

  for (const job of jobs) {
    const panels = collected.get(job.id);
    if (!panels || panels.size === 0) {
      console.error(`No panels captured for ${job.id}`);
      continue;
    }
    await compositeSheet(job.id, displayNames.get(job.id) || job.id, panels, opts);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
