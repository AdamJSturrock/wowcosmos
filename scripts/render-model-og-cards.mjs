#!/usr/bin/env node
/**
 * Fast headless-Chrome WebGL batch renderer for WoWCosmos 1200x630 Borderlands-style
 * comic splash Open Graph cards.
 *
 * Uses the live Three.js comic cel-shader viewer (src/boss-viewer-3d.js) + Borderlands
 * art engine (src/splash-themes.js + src/splash-curated.js) to render crisp 1200x630
 * JPEG OG cards for every showcase model and raid/dungeon boss, with direct Cloudflare
 * R2 REST API uploading (fast, zero per-file wrangler spawn overhead) and multi-machine
 * sharding (`--shard 1/2`, `--shard 2/2`).
 *
 * Usage:
 *   node scripts/render-model-og-cards.mjs --only arthas-lich-king,illidan-tbc,frostmourne,boss-198
 *   node scripts/render-model-og-cards.mjs --showcase --bosses --concurrency 5 --shard 1/2 --upload
 *   node scripts/render-model-og-cards.mjs --showcase --bosses --concurrency 5 --shard 2/2 --upload
 */

import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { instanceById } from '../src/instances-data.js';
import { expansionById } from '../src/expansion-timeline.js';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const CARD_W = 1200;
const CARD_H = 630;
const R2_BUCKET = 'wowcosmos-models';
const OG_CDN_BASE = 'https://models.wowcosmos.com/og';
const CACHED_WRANGLER_BIN = '/tmp/npm-cache-fix/_npx/32026684e21afda6/node_modules/wrangler/bin/wrangler.js';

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
    showcase: false,
    bosses: false,
    only: [],
    limit: 0,
    offset: 0,
    shardIndex: 0,
    shardTotal: 0,
    concurrency: 3,
    skipExisting: false,
    skipR2: false,
    upload: false,
    gpu: process.platform === 'darwin',
    outDir: path.join(ROOT, 'data', 'model-og'),
    wranglerBin: process.env.WRANGLER_BIN || CACHED_WRANGLER_BIN,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--showcase') opts.showcase = true;
    else if (a === '--bosses') opts.bosses = true;
    else if (a === '--only' && argv[i + 1]) {
      opts.only.push(...argv[++i].split(',').map(s => s.trim()).filter(Boolean));
    } else if (a === '--limit' && argv[i + 1]) {
      opts.limit = Math.max(0, Number.parseInt(argv[++i], 10) || 0);
    } else if (a === '--offset' && argv[i + 1]) {
      opts.offset = Math.max(0, Number.parseInt(argv[++i], 10) || 0);
    } else if (a === '--shard' && argv[i + 1]) {
      const m = /^(\d+)\/(\d+)$/.exec(argv[++i].trim());
      if (m) {
        opts.shardIndex = Number.parseInt(m[1], 10);
        opts.shardTotal = Number.parseInt(m[2], 10);
      }
    } else if (a === '--concurrency' && argv[i + 1]) {
      opts.concurrency = Math.max(1, Math.min(8, Number.parseInt(argv[++i], 10) || 3));
    } else if (a === '--skip-existing') opts.skipExisting = true;
    else if (a === '--skip-r2') opts.skipR2 = true;
    else if (a === '--upload') opts.upload = true;
    else if (a === '--cpu' || a === '--swiftshader') opts.gpu = false;
    else if (a === '--gpu' || a === '--metal') opts.gpu = true;
    else if (a === '--out' && argv[i + 1]) opts.outDir = path.resolve(argv[++i]);
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node scripts/render-model-og-cards.mjs [--showcase] [--bosses] [--only a,b] [--shard i/N] [--limit N] [--offset N] [--concurrency N] [--skip-existing] [--skip-r2] [--upload] [--out data/model-og]');
      process.exit(0);
    }
  }
  return opts;
}

const CATEGORY_LABELS = {
  raid: 'Raid Boss',
  dungeon: 'Dungeon Boss',
  hero: 'Hero',
  weapon: 'Legendary Weapon',
  mount: 'Iconic Mount',
  'world-boss': 'World Boss',
  starship: 'Vehicle',
  monument: 'Monument',
};

function makeShowcaseJob(slug) {
  const entry = showcase3DManifest[slug];
  if (!entry) return null;
  const cat = String(entry.category || 'hero').toLowerCase();
  const expName = entry.expansion ? (expansionById.get(entry.expansion)?.name || entry.expansion) : '';
  return {
    id: slug,
    kind: 'showcase',
    slug,
    name: entry.name || slug,
    category: cat,
    categoryLabel: CATEGORY_LABELS[cat] || 'Hero',
    expansion: entry.expansion || '',
    expansionName: expName,
    instanceId: entry.instanceId || '',
    instanceName: entry.instanceId ? (instanceById.get(entry.instanceId)?.name || '') : '',
    lighting: entry.lighting || 'gold',
  };
}

function makeBossJob(bossIdStr, subIndex = 0) {
  const entry = boss3DManifest[String(bossIdStr)];
  if (!entry) return null;
  const inst = instanceById.get(entry.instanceId);
  const expId = entry.expansion || inst?.expansion || 'classic';
  const expName = expansionById.get(expId)?.name || expId;
  const isRaid = inst?.kind === 'raid';
  const id = subIndex > 0 ? `boss-${bossIdStr}-${subIndex}` : `boss-${bossIdStr}`;
  return {
    id,
    kind: 'boss',
    bossId: Number(bossIdStr),
    subIndex,
    name: entry.name || `Boss #${bossIdStr}`,
    category: isRaid ? 'raid-boss' : 'dungeon-boss',
    categoryLabel: isRaid ? 'Raid Boss' : 'Dungeon Boss',
    expansion: expId,
    expansionName: expName,
    instanceId: entry.instanceId || '',
    instanceName: inst?.name || '',
    lighting: entry.lighting || 'gold',
  };
}

function buildJobs(opts) {
  const jobs = [];
  const seen = new Set();
  const pushJob = (job) => {
    if (!job || seen.has(job.id)) return;
    seen.add(job.id);
    jobs.push(job);
  };

  if (opts.only.length) {
    for (const raw of opts.only) {
      const clean = raw.trim().toLowerCase();
      const bm = /^(?:boss-)?(\d+)(?:-(\d+))?$/.exec(clean);
      if (bm && boss3DManifest[bm[1]]) {
        pushJob(makeBossJob(bm[1], bm[2] ? Number(bm[2]) : 0));
      } else if (showcase3DManifest[clean]) {
        pushJob(makeShowcaseJob(clean));
      } else {
        console.warn(`Skipping unknown model ID: ${raw}`);
      }
    }
  }
  if (opts.showcase) {
    for (const slug of Object.keys(showcase3DManifest).sort()) {
      pushJob(makeShowcaseJob(slug));
    }
  }
  if (opts.bosses) {
    const ids = Object.keys(boss3DManifest).sort((a, b) => Number(a) - Number(b));
    for (const id of ids) {
      pushJob(makeBossJob(id, 0));
    }
  }

  let list = jobs;
  if (opts.shardTotal > 1 && opts.shardIndex >= 1 && opts.shardIndex <= opts.shardTotal) {
    list = list.filter((_, idx) => (idx % opts.shardTotal) === (opts.shardIndex - 1));
  }
  if (opts.offset > 0) list = list.slice(opts.offset);
  if (opts.limit > 0) list = list.slice(0, opts.limit);
  return list;
}

// ---------------------------------------------------------------------------
// Fast Cloudflare R2 Direct REST Uploader (with Wrangler OAuth + CLI fallback)
// ---------------------------------------------------------------------------

const r2Auth = {
  token: null,
  accountId: null,
  expiresAt: 0,
  ready: false,
  pendingPromise: null,
};

function readWranglerOAuthToken() {
  const candidates = [
    path.join(os.homedir(), 'Library/Preferences/.wrangler/config/default.toml'),
    path.join(os.homedir(), '.config/.wrangler/config/default.toml'),
  ];
  for (const p of candidates) {
    if (!fs.existsSync(p)) continue;
    const txt = fs.readFileSync(p, 'utf8');
    const tok = txt.match(/oauth_token\s*=\s*"([^"]+)"/)?.[1];
    const exp = txt.match(/expiration_time\s*=\s*"([^"]+)"/)?.[1];
    if (tok) {
      return { token: tok, expiresAt: exp ? Date.parse(exp) : Date.now() + 1800_000 };
    }
  }
  return null;
}

async function runWranglerCli(wranglerBin, wranglerArgs, maxBuffer = 8 * 1024 * 1024) {
  if (wranglerBin && fs.existsSync(wranglerBin)) {
    return execFileAsync(process.execPath, [wranglerBin, ...wranglerArgs], { cwd: ROOT, maxBuffer });
  }
  return execFileAsync('npx', ['-y', 'wrangler', ...wranglerArgs], { cwd: ROOT, maxBuffer });
}

async function ensureR2Auth(wranglerBin, forceRefresh = false) {
  if (!forceRefresh && r2Auth.ready && r2Auth.token && Date.now() < r2Auth.expiresAt - 120_000) {
    return true;
  }
  if (r2Auth.pendingPromise && !forceRefresh) return r2Auth.pendingPromise;
  r2Auth.pendingPromise = (async () => {
    let creds = readWranglerOAuthToken();
    if (!creds || Date.now() >= creds.expiresAt - 120_000 || forceRefresh) {
      try {
        await runWranglerCli(wranglerBin, ['whoami'], 4 * 1024 * 1024);
        creds = readWranglerOAuthToken();
      } catch {
        // Keep existing token if refresh fails
      }
    }
    if (!creds?.token) return false;
    r2Auth.token = creds.token;
    r2Auth.expiresAt = creds.expiresAt;

    if (!r2Auth.accountId) {
      const res = await fetch('https://api.cloudflare.com/client/v4/accounts', {
        headers: { Authorization: `Bearer ${r2Auth.token}` },
      });
      if (!res.ok) return false;
      const json = await res.json();
      r2Auth.accountId = json.result?.[0]?.id || null;
    }
    r2Auth.ready = Boolean(r2Auth.token && r2Auth.accountId);
    return r2Auth.ready;
  })();
  try {
    return await r2Auth.pendingPromise;
  } finally {
    r2Auth.pendingPromise = null;
  }
}

async function uploadToR2(wranglerBin, modelId, jpgBuf, localPath, retries = 4) {
  const objectKey = `og/${modelId}.jpg`;
  const cacheControl = 'public, max-age=2592000';
  const canRest = await ensureR2Auth(wranglerBin);
  if (canRest) {
    const encodedKey = objectKey.split('/').map(encodeURIComponent).join('/');
    const url = `https://api.cloudflare.com/client/v4/accounts/${r2Auth.accountId}/r2/buckets/${encodeURIComponent(R2_BUCKET)}/objects/${encodedKey}`;
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${r2Auth.token}`,
            'Content-Type': 'image/jpeg',
            'Cache-Control': cacheControl,
          },
          body: jpgBuf,
        });
        if (res.status === 401 && attempt === 1) {
          await ensureR2Auth(wranglerBin, true);
          continue;
        }
        if (res.ok) return;
        const txt = await res.text().catch(() => '');
        if (attempt === retries) throw new Error(`R2 PUT ${objectKey} HTTP ${res.status}: ${txt.slice(0, 180)}`);
      } catch (err) {
        if (attempt === retries) throw err;
      }
      await new Promise(r => setTimeout(r, 400 * attempt));
    }
    return;
  }

  await runWranglerCli(wranglerBin, [
    'r2', 'object', 'put',
    `${R2_BUCKET}/${objectKey}`,
    '--file', localPath,
    '--content-type', 'image/jpeg',
    '--cache-control', cacheControl,
    '--remote',
  ]);
}

async function existsOnR2(modelId) {
  try {
    const res = await fetch(`${OG_CDN_BASE}/${encodeURIComponent(modelId)}.jpg`, { method: 'HEAD' });
    return res.ok;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Headless Chrome Borderlands Splash Studio HTML
// ---------------------------------------------------------------------------

function buildStudioHTML(jobs, workerId) {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Bangers&family=Barlow+Condensed:ital,wght@0,700;0,800;0,900;1,700;1,800;1,900&family=Chakra+Petch:ital,wght@1,700&family=Cinzel:wght@700;800;900&family=DM+Sans:wght@600;700&family=Metal+Mania&family=Permanent+Marker&display=swap">
<style>
  html, body { margin: 0; padding: 0; background: #08060d; overflow: hidden; }
  #stage { width: ${CARD_W}px; height: ${CARD_H}px; position: relative; }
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
  preloadSplashBrandLogo,
  resolveSplashPresentation,
  renderSplashPosterDataURLAsync,
} from '/src/splash-themes.js';

const JOBS = ${JSON.stringify(jobs)};
const WORKER_ID = ${JSON.stringify(workerId)};
const OUT_W = ${CARD_W};
const OUT_H = ${CARD_H};

async function postLog(msg) {
  await fetch('/__log?w=' + WORKER_ID, { method: 'POST', body: String(msg) }).catch(() => {});
}

window.addEventListener('error', (e) => {
  postLog('WINDOW ERROR: ' + (e.message || e.error?.stack || e));
});
window.addEventListener('unhandledrejection', (e) => {
  postLog('UNHANDLED REJECTION: ' + (e.reason?.stack || e.reason || e));
});

async function run() {
  if (document.fonts) {
    await Promise.race([
      Promise.allSettled([
        document.fonts.load("400 72px 'Anton'"),
        document.fonts.load("400 72px 'Bangers'"),
        document.fonts.load("900 72px 'Cinzel'"),
        document.fonts.load("400 72px 'Metal Mania'"),
        document.fonts.load("italic 700 72px 'Chakra Petch'"),
        document.fonts.load("400 72px 'Permanent Marker'"),
        document.fonts.load("italic 900 40px 'Barlow Condensed'"),
        document.fonts.load("700 32px 'DM Sans'"),
      ]),
      new Promise(r => setTimeout(r, 2500)),
    ]);
  }
  await Promise.race([preloadSplashBrandLogo().catch(() => {}), new Promise(r => setTimeout(r, 2500))]);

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
        await fetch('/__job_error?w=' + WORKER_ID + '&id=' + encodeURIComponent(job.id), {
          method: 'POST',
          body: 'Model entry not found',
        });
        continue;
      }

      const loaded = await stage.loadModel(resolved, {
        triggerSplash: false,
        lighting: job.lighting || resolved.lighting || 'gold',
      });
      if (!loaded) {
        await fetch('/__job_error?w=' + WORKER_ID + '&id=' + encodeURIComponent(job.id), {
          method: 'POST',
          body: 'Failed to load GLB',
        });
        continue;
      }

      stage.enterSplash({ autoExit: false, animateEnter: false });
      const rep = stage.getSplashBoundsReport();
      const item = {
        name: job.name || resolved.name,
        slug: job.slug,
        bossId: job.bossId,
        category: job.category || resolved.category || (job.kind === 'boss' ? 'raid-boss' : 'hero'),
        instanceId: job.instanceId || resolved.instanceId,
        instanceName: job.instanceName || '',
        expansion: job.expansion || resolved.expansion,
        expansionName: job.expansionName || (resolved.expansion || '').replace(/-/g, ' '),
        lighting: job.lighting || resolved.lighting,
      };
      const pres = resolveSplashPresentation(item, resolved, {
        categoryLabelText: job.categoryLabel || (item.category || 'boss').replace(/-/g, ' '),
        heightLabel: formatHeightLabel(resolved.height, item.category),
      });

      // Ensure freshly drawn comic-shaded WebGL buffer
      stage.captureDataURL('image/png');
      const posterUrl = await renderSplashPosterDataURLAsync(stage.getCanvas(), pres, {
        width: OUT_W,
        height: OUT_H,
        subjectBounds: rep,
      });
      if (!posterUrl || !posterUrl.startsWith('data:image/')) {
        throw new Error('Empty splash poster data URL');
      }

      const commaIdx = posterUrl.indexOf(',');
      const b64 = commaIdx >= 0 ? posterUrl.slice(commaIdx + 1) : '';
      if (!b64) throw new Error('Malformed splash poster data URL');

      await fetch('/__upload?w=' + WORKER_ID + '&id=' + encodeURIComponent(job.id), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: b64,
      });
    } catch (err) {
      await fetch('/__job_error?w=' + WORKER_ID + '&id=' + encodeURIComponent(job.id), {
        method: 'POST',
        body: String(err?.stack || err?.message || err),
      });
    }
  }

  await postLog('Worker finished ' + JOBS.length + ' jobs.');
  await fetch('/__done?w=' + WORKER_ID, { method: 'POST' });
}

run().catch(async (err) => {
  await postLog('Fatal worker error: ' + (err?.stack || err));
  await fetch('/__done?w=' + WORKER_ID, { method: 'POST' });
});
</script>
</body>
</html>`;
}

async function runBatchWorker(workerId, jobs, chromePath, opts, stats) {
  const studioHtml = buildStudioHTML(jobs, workerId);
  const pendingWrites = [];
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
    if (p === '/__log') {
      const chunks = [];
      req.on('data', c => chunks.push(c));
      req.on('end', () => {
        console.log(`[w${workerId}]`, Buffer.concat(chunks).toString('utf8'));
        res.writeHead(200);
        res.end('ok');
      });
      return;
    }
    if (p === '/__upload') {
      const id = urlObj.searchParams.get('id');
      const chunks = [];
      req.on('data', c => chunks.push(c));
      req.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        const pngBuf = Buffer.from(raw, 'base64');
        const outPath = path.join(opts.outDir, `${id}.jpg`);
        const task = (async () => {
          try {
            const jpgBuf = await sharp(pngBuf)
              .resize(CARD_W, CARD_H, { fit: 'cover' })
              .jpeg({ quality: 88, mozjpeg: true })
              .toBuffer();
            fs.writeFileSync(outPath, jpgBuf);
            stats.rendered += 1;
            if (opts.upload) {
              await uploadToR2(opts.wranglerBin, id, jpgBuf, outPath);
              stats.uploaded += 1;
              if (stats.rendered % 10 === 0 || stats.rendered === stats.total || stats.total <= 25) {
                console.log(`[og-splash] RENDER+UPLOAD ${id} (${stats.rendered}/${stats.total}, failed:${stats.failed})`);
              }
            } else if (stats.rendered % 10 === 0 || stats.rendered === stats.total || stats.total <= 25) {
              console.log(`[og-splash] RENDER ${id} (${stats.rendered}/${stats.total}, failed:${stats.failed})`);
            }
          } catch (err) {
            stats.failed += 1;
            console.error(`[og-splash] FAIL ${id}:`, err?.message || err);
          }
        })();
        pendingWrites.push(task);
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
        stats.failed += 1;
        console.error(`[w${workerId}] ERROR ${id}:`, Buffer.concat(chunks).toString('utf8').slice(0, 300));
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

  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), `wowcosmos-og-w${workerId}-`));
  const glFlags = opts.gpu
    ? ['--use-gl=angle', '--use-angle=metal']
    : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const chromeArgs = [
    '--headless=new',
    `--user-data-dir=${profileDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--no-sandbox',
    '--disable-gpu-sandbox',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    ...glFlags,
    `--window-size=${CARD_W + 40},${CARD_H + 120}`,
    '--autoplay-policy=no-user-gesture-required',
    `http://127.0.0.1:${port}/__studio`,
  ];

  const chrome = spawn(chromePath, chromeArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderrTail = '';
  chrome.stderr.on('data', d => {
    stderrTail = (stderrTail + d.toString()).slice(-1500);
  });

  const timeoutMs = Math.max(120_000, jobs.length * 25_000);
  const timer = setTimeout(() => {
    console.error(`[w${workerId}] Timed out waiting for Chrome render.\n${stderrTail}`);
    chrome.kill('SIGKILL');
    resolveDone();
  }, timeoutMs);

  await donePromise;
  clearTimeout(timer);
  chrome.kill('SIGTERM');
  server.closeAllConnections?.();
  server.close();
  await Promise.allSettled(pendingWrites);
  fs.rmSync(profileDir, { recursive: true, force: true });
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  let jobs = buildJobs(opts);
  if (!jobs.length) {
    console.error('No models selected. Use --showcase, --bosses, or --only <id1,id2>.');
    process.exit(1);
  }

  fs.mkdirSync(opts.outDir, { recursive: true });

  if (opts.skipExisting) {
    const before = jobs.length;
    jobs = jobs.filter(j => !fs.existsSync(path.join(opts.outDir, `${j.id}.jpg`)));
    console.log(`--skip-existing: skipped ${before - jobs.length} locally rendered cards`);
  }
  if (opts.skipR2 && jobs.length) {
    const filtered = [];
    for (const j of jobs) {
      if (!(await existsOnR2(j.id))) filtered.push(j);
    }
    console.log(`--skip-r2: skipped ${jobs.length - filtered.length} cards already on R2`);
    jobs = filtered;
  }

  if (!jobs.length) {
    console.log('All requested Borderlands model OG cards already exist.');
    return;
  }

  if (opts.upload) {
    const ok = await ensureR2Auth(opts.wranglerBin);
    console.log(ok ? `Cloudflare R2 direct REST upload ready (account ${r2Auth.accountId}).` : 'Using Wrangler CLI fallback for R2 upload.');
  }

  const chromePath = findChrome();
  const workerCount = Math.min(opts.concurrency, jobs.length);
  const buckets = Array.from({ length: workerCount }, () => []);
  jobs.forEach((job, idx) => buckets[idx % workerCount].push(job));

  const stats = { total: jobs.length, rendered: 0, uploaded: 0, failed: 0 };
  const shardTag = opts.shardTotal > 1 ? ` [shard ${opts.shardIndex}/${opts.shardTotal}]` : '';
  console.log(`Rendering ${jobs.length} Borderlands 1200x630 OG cards${shardTag} across ${workerCount} Chrome worker(s)...`);

  const startMs = Date.now();
  await Promise.all(
    buckets.map((bucket, idx) => runBatchWorker(idx + 1, bucket, chromePath, opts, stats)),
  );
  const elapsed = ((Date.now() - startMs) / 1000).toFixed(1);
  console.log(`Done in ${elapsed}s — rendered: ${stats.rendered}/${stats.total}, uploaded: ${stats.uploaded}, failed: ${stats.failed}`);
  process.exit(stats.failed > 0 && stats.rendered === 0 ? 1 : 0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
