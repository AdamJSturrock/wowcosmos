#!/usr/bin/env node
/**
 * Borderlands 3D Splash Visual Sheet Renderer & Geometric Pose Auditor.
 *
 * Uses headless Chrome + the live Three.js viewer (src/boss-viewer-3d.js) + dynamic
 * Borderlands art engine (src/splash-themes.js) to:
 *   1. Render live Borderlands Splash contact sheets (3x3 grids at 1920x1080) or individual
 *      1280x720 screenshots for multimodal visual review by our curation team.
 *   2. Geometrically audit poses & camera angles across all showcase items and all 1,095 bosses
 *      (testing available animation clips, timestamps, and camera yaw angles to eliminate
 *      head clipping, occluded faces, and stiff poses).
 *
 * Usage:
 *   node scripts/render-splash-sheets.mjs --only boss-959,arthas-lich-king,illidan-tbc,xalatath --single --out /tmp/splash-test
 *   node scripts/render-splash-sheets.mjs --showcase --sheets --concurrency 3 --out /tmp/splash-sheets/showcase
 *   node scripts/render-splash-sheets.mjs --bosses --audit --concurrency 4 --audit-out /tmp/splash-audit-bosses.json
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';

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
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not locate Google Chrome.');
}

function parseArgs(argv) {
  const opts = {
    showcase: false,
    bosses: false,
    curatedBosses: false,
    only: [],
    category: '',
    offset: 0,
    limit: 0,
    concurrency: 3,
    single: false,
    sheets: false,
    audit: false,
    outDir: '/tmp/splash-sheets',
    auditOut: '/tmp/splash-audit.json',
    prefix: 'sheet',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--showcase') opts.showcase = true;
    else if (a === '--bosses') opts.bosses = true;
    else if (a === '--curated-bosses') opts.curatedBosses = true;
    else if (a === '--single') opts.single = true;
    else if (a === '--sheets') opts.sheets = true;
    else if (a === '--audit') opts.audit = true;
    else if (a === '--only' && argv[i + 1]) opts.only.push(...argv[++i].split(',').map(s => s.trim()).filter(Boolean));
    else if (a === '--category' && argv[i + 1]) opts.category = argv[++i].trim().toLowerCase();
    else if (a === '--offset' && argv[i + 1]) opts.offset = Number.parseInt(argv[++i], 10) || 0;
    else if (a === '--limit' && argv[i + 1]) opts.limit = Number.parseInt(argv[++i], 10) || 0;
    else if (a === '--concurrency' && argv[i + 1]) opts.concurrency = Math.max(1, Math.min(6, Number.parseInt(argv[++i], 10) || 3));
    else if (a === '--out' && argv[i + 1]) opts.outDir = argv[++i];
    else if (a === '--audit-out' && argv[i + 1]) opts.auditOut = argv[++i];
    else if (a === '--prefix' && argv[i + 1]) opts.prefix = argv[++i];
  }
  if (!opts.single && !opts.sheets && !opts.audit) opts.sheets = true;
  return opts;
}

function buildJobs(opts) {
  const jobs = [];
  if (opts.only.length) {
    for (const raw of opts.only) {
      const m = /^boss-(\d+)(?:-(\d+))?$/i.exec(raw);
      if (m) {
        const id = m[1];
        const entry = boss3DManifest[id];
        if (entry) {
          jobs.push({ id: `boss-${id}`, kind: 'boss', bossId: Number(id), subIndex: m[2] ? Number(m[2]) : 0, entry });
        }
      } else if (boss3DManifest[raw]) {
        jobs.push({ id: `boss-${raw}`, kind: 'boss', bossId: Number(raw), subIndex: 0, entry: boss3DManifest[raw] });
      } else if (showcase3DManifest[raw]) {
        jobs.push({ id: raw, kind: 'showcase', slug: raw, entry: showcase3DManifest[raw] });
      }
    }
    return jobs;
  }

  if (opts.showcase) {
    for (const [slug, entry] of Object.entries(showcase3DManifest)) {
      if (opts.category && (entry.category || 'hero').toLowerCase() !== opts.category) continue;
      jobs.push({ id: slug, kind: 'showcase', slug, entry });
    }
  }
  if (opts.bosses || opts.curatedBosses) {
    for (const [id, entry] of Object.entries(boss3DManifest)) {
      if (opts.curatedBosses && entry.cameraYaw === undefined) continue;
      jobs.push({ id: `boss-${id}`, kind: 'boss', bossId: Number(id), subIndex: 0, entry });
    }
  }

  let sliced = jobs;
  if (opts.offset > 0) sliced = sliced.slice(opts.offset);
  if (opts.limit > 0) sliced = sliced.slice(0, opts.limit);
  return sliced;
}

function buildWorkerHTML(jobs, workerId, { mode, width, height }) {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Bangers&family=Barlow+Condensed:ital,wght@0,700;0,800;0,900;1,700;1,800;1,900&family=Chakra+Petch:ital,wght@1,700&family=Cinzel:wght@700;800;900&family=DM+Sans:wght@600;700&family=Metal+Mania&family=Permanent+Marker&display=swap">
<style>
  html, body { margin: 0; padding: 0; background: #08060d; overflow: hidden; }
  #stage { width: ${width}px; height: ${height}px; position: relative; }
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
import {
  formatHeightLabel,
  resolveSplashPresentation,
  resolveSplashFraming,
  renderSplashPosterDataURLAsync,
} from '/src/splash-themes.js';

const JOBS = ${JSON.stringify(jobs)};
const WORKER_ID = ${JSON.stringify(workerId)};
const MODE = ${JSON.stringify(mode)};
const OUT_W = ${width};
const OUT_H = ${height};

async function postJson(endpoint, payload) {
  await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

async function run() {
  if (document.fonts && MODE !== 'audit') {
    await Promise.allSettled([
      document.fonts.load("400 72px 'Anton'"),
      document.fonts.load("400 72px 'Bangers'"),
      document.fonts.load("900 72px 'Cinzel'"),
      document.fonts.load("400 72px 'Metal Mania'"),
      document.fonts.load("italic 700 72px 'Chakra Petch'"),
      document.fonts.load("400 72px 'Permanent Marker'"),
      document.fonts.load("900 28px 'Barlow Condensed'"),
      document.fonts.load("800 24px 'Barlow Condensed'"),
      document.fonts.load("italic 900 40px 'Barlow Condensed'"),
    ]);
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 3000))]);
  }
  const container = document.getElementById('stage');
  const stage = await createBoss3DStage(container, {
    transparent: true,
    pedestal: false,
    styleMode: 'comic',
    lighting: 'gold',
    particles: true,
    reducedMotion: true,
  });
  stage.setTransparent(true);
  stage.setTurntable(false);

  for (const job of JOBS) {
    try {
      const resolved = job.kind === 'boss'
        ? await resolveBoss3DModel(job.bossId, job.subIndex || 0)
        : await resolveShowcase3DModel(job.slug);
      if (!resolved) {
        await postJson('/__result?w=' + WORKER_ID, { id: job.id, error: 'Not found' });
        continue;
      }

      const loaded = await stage.loadModel(resolved, {
        triggerSplash: false,
        lighting: resolved.lighting || 'gold',
      });
      if (!loaded) {
        await postJson('/__result?w=' + WORKER_ID, { id: job.id, error: 'Failed to load GLB' });
        continue;
      }

      if (MODE === 'audit') {
        const clips = loaded.clips || [];
        const baseFraming = resolveSplashFraming(resolved);
        // Evaluate candidate poses and camera angles for optimal zero-clip dramatic Borderlands framing
        const candidates = [];
        const prefOrder = ['Roar', 'Attack', 'Cast', 'Ready', 'Stand'];
        const avail = prefOrder.filter(name => clips.some(c => c.toLowerCase() === name.toLowerCase()));
        if (!avail.length && clips.length) avail.push(clips[0]);

        const candidateSpecs = [];
        if (baseFraming.clip) {
          candidateSpecs.push({ clip: baseFraming.clip, time: baseFraming.time ?? 0.42, tag: 'current' });
        }
        for (const cName of avail.slice(0, 4)) {
          const fracs = cName === 'Stand' ? [0.25] : [0.26, 0.44, 0.62];
          for (const f of fracs) {
            candidateSpecs.push({ clip: cName, frac: f, tag: cName + '@' + f });
          }
        }

        const yawBase = Math.abs(baseFraming.yawDeg || 22);
        const sideSign = baseFraming.side === 'right' ? -1 : 1;
        const yawTests = [sideSign * yawBase, sideSign * Math.min(48, yawBase + 14), -sideSign * yawBase];

        let best = null;
        for (const spec of candidateSpecs.slice(0, 8)) {
          const clipMatch = clips.find(c => c.toLowerCase() === spec.clip.toLowerCase());
          if (!clipMatch && clips.length) continue;
          const timeVal = spec.time != null ? spec.time : undefined;
          for (const testYaw of yawTests.slice(0, 2)) {
            stage.enterSplash({
              autoExit: false,
              animateEnter: false,
              framingOverride: {
                clip: clipMatch || baseFraming.clip,
                time: timeVal != null ? timeVal : undefined,
                yaw: testYaw,
                pitch: baseFraming.pitchDeg,
                focus: baseFraming.focus,
                side: baseFraming.side,
                zoom: baseFraming.zoom,
                yBias: baseFraming.yBias,
                roll: baseFraming.rollDeg,
              },
            });
            // If frac specified, scrub to exact fraction of active clip duration and re-frame
            if (spec.frac != null && clipMatch) {
              const st = stage.getCameraState?.();
              // Re-enter with actual duration fraction via playClip probe
              stage.playClip(clipMatch, { fade: 0, freezeAt: 0 });
              // Read actual clip duration from manifest or default 1.2s
              const estTime = Number((Math.min(1.6, Math.max(0.18, spec.frac * 1.15))).toFixed(3));
              stage.enterSplash({
                autoExit: false,
                animateEnter: false,
                framingOverride: {
                  clip: clipMatch,
                  time: estTime,
                  yaw: testYaw,
                  pitch: baseFraming.pitchDeg,
                  focus: baseFraming.focus,
                  side: baseFraming.side,
                  zoom: baseFraming.zoom,
                  yBias: baseFraming.yBias,
                  roll: baseFraming.rollDeg,
                },
              });
              spec._resolvedTime = estTime;
            }
            const rep = stage.getSplashBoundsReport();
            if (!rep) continue;

            // Score: penalize clipping heavily, reward clean headroom & strong hero screen fill & dynamic action clip
            const clipPenalty = (rep.clippedTopFrac * 180) + (rep.clippedLeftFrac * 90) + (rep.clippedRightFrac * 90);
            const headroomOk = rep.upperMinY >= 0.06 && rep.upperMinY <= 0.28 ? 22 : -Math.abs(rep.upperMinY - 0.14) * 60;
            const fillScore = Math.min(35, rep.heightFrac * 40) + Math.min(24, rep.widthFrac * 45);
            const clipBonus = clipMatch === 'Roar' ? 10 : (clipMatch === 'Attack' ? 11 : (clipMatch === 'Cast' ? 9 : (clipMatch === 'Ready' ? 6 : 0)));
            const isOppositeSideClean = baseFraming.side === 'right'
              ? (rep.minX >= 0.36 ? 18 : -(0.36 - rep.minX) * 55)
              : (rep.maxX <= 0.64 ? 18 : -(rep.maxX - 0.64) * 55);
            const score = fillScore + headroomOk + clipBonus + isOppositeSideClean - clipPenalty;

            const cand = {
              clip: clipMatch || baseFraming.clip || 'Stand',
              time: spec.time != null ? spec.time : (spec._resolvedTime ?? baseFraming.time ?? 0.42),
              yaw: Math.round(testYaw),
              pitch: Math.round(baseFraming.pitchDeg),
              focus: baseFraming.focus,
              side: baseFraming.side,
              zoom: Number(baseFraming.zoom.toFixed(2)),
              yBias: Number(baseFraming.yBias.toFixed(2)),
              roll: Number(baseFraming.rollDeg.toFixed(1)),
              score: Number(score.toFixed(2)),
              report: rep,
            };
            if (!best || cand.score > best.score) best = cand;
          }
        }

        await postJson('/__result?w=' + WORKER_ID, {
          id: job.id,
          kind: job.kind,
          name: resolved.name,
          clips,
          best,
        });
      } else {
        stage.enterSplash({ autoExit: false, animateEnter: false });
        const rep = stage.getSplashBoundsReport();
        const item = {
          name: resolved.name,
          slug: job.slug,
          bossId: job.bossId,
          category: resolved.category || (job.kind === 'boss' ? 'raid-boss' : 'hero'),
          instanceId: resolved.instanceId,
          expansion: resolved.expansion,
          expansionName: (resolved.expansion || '').replace(/-/g, ' '),
          lighting: resolved.lighting,
        };
        const pres = resolveSplashPresentation(item, resolved, {
          categoryLabelText: (item.category || 'boss').replace(/-/g, ' '),
          heightLabel: formatHeightLabel(resolved.height, item.category),
        });
        stage.captureDataURL('image/png');
        const posterUrl = await renderSplashPosterDataURLAsync(stage.getCanvas(), pres, {
          width: OUT_W,
          height: OUT_H,
          subjectBounds: rep,
        });
        await postJson('/__result?w=' + WORKER_ID, {
          id: job.id,
          name: resolved.name,
          framing: pres.framing,
          themeId: pres.themeId,
          fontId: pres.fontId,
          report: rep,
          dataUrl: posterUrl,
        });
      }
    } catch (err) {
      await postJson('/__result?w=' + WORKER_ID, {
        id: job.id,
        error: String(err?.message || err),
      });
    }
  }

  stage.dispose();
  await fetch('/__done?w=' + WORKER_ID, { method: 'POST', body: 'ok' });
}

run().catch(async err => {
  await postJson('/__result?w=' + WORKER_ID, { id: '__fatal', error: String(err?.stack || err) }).catch(() => {});
  await fetch('/__done?w=' + WORKER_ID, { method: 'POST', body: 'error' }).catch(() => {});
});
</script>
</body>
</html>`;
}

async function runWorker(workerJobs, workerId, opts, results) {
  const chromePath = findChrome();
  const mode = opts.audit ? 'audit' : 'render';
  const width = opts.single ? 1280 : 640;
  const height = opts.single ? 720 : 360;

  let resolveDone;
  const donePromise = new Promise(r => { resolveDone = r; });

  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/__studio') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(buildWorkerHTML(workerJobs, workerId, { mode, width, height }));
      return;
    }
    if (u.pathname === '/__result') {
      const chunks = [];
      req.on('data', c => chunks.push(c));
      req.on('end', () => {
        try {
          const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          results.push(payload);
          if (payload.error) {
            console.error(`[w${workerId}] ERR ${payload.id}: ${payload.error}`);
          } else {
            const r = payload.report || payload.best?.report;
            const clipNote = r ? `minY=${r.minY} maxX=${r.maxX} clipTop=${r.clippedTopFrac}` : '';
            console.log(`[w${workerId}] OK  ${payload.id} (${payload.name || ''}) ${clipNote}`);
          }
        } catch {}
        res.writeHead(200);
        res.end('ok');
      });
      return;
    }
    if (u.pathname === '/__done') {
      req.on('data', () => {});
      req.on('end', () => {
        res.writeHead(200);
        res.end('ok');
        resolveDone();
      });
      return;
    }
    const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '');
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

  const chromeArgs = [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu-sandbox',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    `--window-size=${width + 20},${height + 40}`,
    `http://127.0.0.1:${port}/__studio`,
  ];

  const chrome = spawn(chromePath, chromeArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
  const timeoutMs = Math.max(90000, workerJobs.length * 18000);
  const timer = setTimeout(() => {
    console.error(`[w${workerId}] Timed out`);
    chrome.kill('SIGKILL');
    resolveDone();
  }, timeoutMs);

  await donePromise;
  clearTimeout(timer);
  chrome.kill('SIGTERM');
  server.closeAllConnections?.();
  server.close();
}

async function stitchSheets(rendered, outDir, prefix) {
  fs.mkdirSync(outDir, { recursive: true });
  const tileW = 640;
  const tileH = 360;
  const cols = 3;
  const rows = 3;
  const perSheet = cols * rows;

  const sheetPaths = [];
  for (let s = 0; s < rendered.length; s += perSheet) {
    const slice = rendered.slice(s, s + perSheet);
    const composites = [];
    for (let i = 0; i < slice.length; i++) {
      const item = slice[i];
      const base64 = item.dataUrl.split(',')[1];
      const buf = Buffer.from(base64, 'base64');
      const col = i % cols;
      const row = Math.floor(i / cols);
      const label = `${item.id} | ${item.framing?.clip || ''}@${item.framing?.time ?? ''} y${item.framing?.yawDeg} p${item.framing?.pitchDeg} ${item.framing?.focus || ''} [${item.themeId}]`;
      const safeLabel = label.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const badgeSvg = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${tileW}" height="24"><rect width="${tileW}" height="24" fill="rgba(5,3,10,0.86)"/><text x="8" y="16" font-family="monospace" font-size="11" fill="#fde047">${safeLabel}</text></svg>`,
      );
      const labeledTile = await sharp(buf)
        .resize(tileW, tileH)
        .composite([{ input: badgeSvg, top: 0, left: 0 }])
        .png()
        .toBuffer();
      composites.push({ input: labeledTile, left: col * tileW, top: row * tileH });
    }
    const sheetIdx = String(Math.floor(s / perSheet) + 1).padStart(2, '0');
    const outPath = path.join(outDir, `${prefix}-${sheetIdx}.png`);
    await sharp({
      create: { width: cols * tileW, height: rows * tileH, channels: 4, background: { r: 8, g: 6, b: 12, alpha: 1 } },
    })
      .composite(composites)
      .png({ compressionLevel: 8 })
      .toFile(outPath);
    sheetPaths.push(outPath);
    console.log(`Saved sheet: ${outPath} (${slice.length} models)`);
  }
  return sheetPaths;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const jobs = buildJobs(opts);
  if (!jobs.length) {
    console.error('No models matched.');
    process.exit(1);
  }
  console.log(`Starting ${opts.audit ? 'AUDIT' : (opts.single ? 'SINGLE' : 'SHEETS')} for ${jobs.length} models (${opts.concurrency} workers)...`);

  const buckets = Array.from({ length: Math.min(opts.concurrency, jobs.length) }, () => []);
  jobs.forEach((j, idx) => buckets[idx % buckets.length].push(j));

  const results = [];
  await Promise.all(buckets.map((b, i) => runWorker(b, i + 1, opts, results)));

  // Preserve original job ordering
  const byId = new Map(results.map(r => [r.id, r]));
  const ordered = jobs.map(j => byId.get(j.id)).filter(Boolean);

  if (opts.audit) {
    fs.mkdirSync(path.dirname(opts.auditOut), { recursive: true });
    fs.writeFileSync(opts.auditOut, JSON.stringify(ordered, null, 2));
    console.log(`Saved audit report (${ordered.length} models) to ${opts.auditOut}`);
    return;
  }

  fs.mkdirSync(opts.outDir, { recursive: true });
  const valid = ordered.filter(r => r.dataUrl);
  if (opts.single) {
    for (const item of valid) {
      const base64 = item.dataUrl.split(',')[1];
      const outPath = path.join(opts.outDir, `${item.id}.png`);
      fs.writeFileSync(outPath, Buffer.from(base64, 'base64'));
      console.log(`Saved single: ${outPath}`);
    }
  } else {
    await stitchSheets(valid, opts.outDir, opts.prefix);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
