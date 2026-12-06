#!/usr/bin/env node
/**
 * Fast headless-Chrome WebGL batch renderer for WoWCosmos 1200x630 per-model OG cards.
 *
 * Renders live 3D WebGL models on the Carved Titan Sanctuary Plinth using the project's
 * own Three.js viewer (src/boss-viewer-3d.js), composites them onto each model's matched
 * Warcraft chamber backdrop (from https://models.wowcosmos.com/backdrops/<id>.webp with
 * atmospheric gradient fallback) + Cinzel gold-ivory editorial typography, outputs q88
 * 1200x630 JPEGs, and optionally uploads to Cloudflare R2 (`wowcosmos-models/og/<id>.jpg`).
 *
 * Usage:
 *   node scripts/render-model-og-cards.mjs --showcase --upload
 *   node scripts/render-model-og-cards.mjs --only boss-1636,boss-1590,arthas-lich-king,the-vindicaar --upload
 *   node scripts/render-model-og-cards.mjs --bosses --limit 50 --concurrency 3 --skip-existing --upload
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';
import opentype from 'opentype.js';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { resolveModelOgMeta } from '../server/model-og.js';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const CARD_W = 1200;
const CARD_H = 630;
const STAGE_W = 760;
const STAGE_H = 630;
const STAGE_LEFT = 452;

const DEFAULT_WRANGLER = '/tmp/npm-cache-fix/_npx/32026684e21afda6/node_modules/wrangler/bin/wrangler.js';
const BACKDROP_CDN_BASE = 'https://models.wowcosmos.com/backdrops';
const OG_CDN_BASE = 'https://models.wowcosmos.com/og';
const R2_BUCKET = 'wowcosmos-models';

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
    concurrency: 2,
    skipExisting: false,
    skipR2: false,
    upload: false,
    outDir: path.join(ROOT, 'data', 'model-og'),
    wranglerBin: process.env.WRANGLER_BIN || DEFAULT_WRANGLER,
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
    } else if (a === '--concurrency' && argv[i + 1]) {
      opts.concurrency = Math.max(1, Math.min(6, Number.parseInt(argv[++i], 10) || 2));
    } else if (a === '--skip-existing') opts.skipExisting = true;
    else if (a === '--skip-r2') opts.skipR2 = true;
    else if (a === '--upload') opts.upload = true;
    else if (a === '--out' && argv[i + 1]) opts.outDir = path.resolve(argv[++i]);
    else if (a === '--help' || a === '-h') {
      console.log(`Usage: node scripts/render-model-og-cards.mjs [--showcase] [--bosses] [--only a,b] [--limit N] [--concurrency N] [--skip-existing] [--skip-r2] [--upload] [--out data/model-og]`);
      process.exit(0);
    }
  }
  return opts;
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildJobs(opts) {
  const rawIds = [];
  const seen = new Set();
  const pushId = (raw) => {
    const meta = resolveModelOgMeta(raw);
    if (!meta) {
      console.warn(`Skipping unknown model ID: ${raw}`);
      return;
    }
    if (seen.has(meta.id)) return;
    seen.add(meta.id);
    rawIds.push(meta);
  };

  if (opts.only.length) {
    for (const id of opts.only) pushId(id);
  }
  if (opts.showcase) {
    for (const slug of Object.keys(showcase3DManifest)) pushId(slug);
  }
  if (opts.bosses) {
    const ids = Object.keys(boss3DManifest).sort((a, b) => Number(a) - Number(b));
    for (const id of ids) pushId(`boss-${id}`);
  }

  let list = rawIds;
  if (opts.offset > 0) list = list.slice(opts.offset);
  if (opts.limit > 0) list = list.slice(0, opts.limit);

  return list.map(meta => {
    if (meta.kind === 'showcase') {
      const entry = showcase3DManifest[meta.id] || {};
      return {
        id: meta.id,
        kind: 'showcase',
        slug: meta.id,
        lighting: entry.lighting || '',
        meta,
      };
    }
    const m = /^boss-(\d+)(?:-(\d+))?$/.exec(meta.id);
    const bossId = m ? Number(m[1]) : 0;
    const subIndex = m && m[2] ? Number(m[2]) : 0;
    const entry = boss3DManifest[String(bossId)] || {};
    return {
      id: meta.id,
      kind: 'boss',
      bossId,
      subIndex,
      lighting: entry.lighting || '',
      meta,
    };
  });
}

function lightingFromBackdrop(meta) {
  const b = meta.backdropId || '';
  if (/icecrown|kul-tiras|nazjatar/i.test(b)) return 'frost';
  if (/black-temple|hellfire|naxxramas|emerald/i.test(b)) return 'fel';
  if (/firelands|molten|obsidian|orgrimmar|revendreth/i.test(b)) return 'ember';
  if (/void|karazhan|dalaran|nerubar|torghast/i.test(b)) return 'void';
  return 'gold';
}

function buildStudioHTML(jobs, workerId) {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  html, body { margin: 0; padding: 0; background: transparent; overflow: hidden; }
  #stage { width: ${STAGE_W}px; height: ${STAGE_H}px; position: relative; }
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
const WORKER_ID = ${JSON.stringify(workerId)};

async function postLog(msg) {
  await fetch('/__log?w=' + WORKER_ID, { method: 'POST', body: String(msg) }).catch(() => {});
}

async function run() {
  const container = document.getElementById('stage');
  const stage = await createBoss3DStage(container, {
    transparent: false,
    pedestal: true,
    styleMode: 'classic',
    lighting: 'gold',
    particles: true,
    reducedMotion: true,
  });
  stage.setTransparent(false);
  stage.setPedestalVisible(true);
  stage.setTurntable(false);
  stage.setParticlesEnabled(true);

  const deg2rad = d => (d * Math.PI) / 180;

  for (const job of JOBS) {
    try {
      let entry = null;
      if (job.kind === 'boss') {
        entry = await resolveBoss3DModel(job.bossId, job.subIndex || 0);
      } else {
        entry = await resolveShowcase3DModel(job.slug);
      }
      if (!entry) {
        await fetch('/__job_error?w=' + WORKER_ID + '&id=' + encodeURIComponent(job.id), {
          method: 'POST',
          body: 'Model entry not found',
        });
        continue;
      }

      const lighting = job.lighting || entry.lighting || job.fallbackLighting || 'gold';
      const loaded = await stage.loadModel(entry, {
        triggerSplash: false,
        lighting,
      });
      if (!loaded) {
        await fetch('/__job_error?w=' + WORKER_ID + '&id=' + encodeURIComponent(job.id), {
          method: 'POST',
          body: 'Failed to load GLB',
        });
        continue;
      }

      stage.setTransparent(false);
      stage.setPedestalVisible(true);
      stage.applyStyleMode('classic');
      stage.applyLighting(lighting, { fromModelLoad: true });

      if (typeof stage.setBackdropTheme === 'function') {
        stage.setBackdropTheme({
          rimColor: job.meta.accentHex,
          pedestalGlow: job.meta.accentHex,
        }, { snap: true });
      }

      if (loaded.clips && loaded.clips.length) {
        const preferred = entry.splashClip || 'Stand';
        const match = loaded.clips.find(c => c.toLowerCase() === 'stand')
          || loaded.clips.find(c => c.toLowerCase() === preferred.toLowerCase())
          || loaded.clips.find(c => /stand|idle|ready/i.test(c))
          || loaded.clips[0];
        const freezeTime = /stand|idle/i.test(match) ? 0.16 : (entry.splashTime ?? 0.25);
        stage.playClip(match, { fade: 0, freezeAt: freezeTime });
      }

      const sizeX = loaded.size?.x || 1.6;
      const sizeY = loaded.size?.y || 2.0;
      const sizeZ = loaded.size?.z || 1.6;
      const isWideAsset = sizeX > sizeY * 1.38 || sizeZ > sizeY * 1.38;
      const isMonument = job.meta.category === 'starship' || job.meta.category === 'monument';

      const defaultYawRad = typeof entry.cameraYaw === 'number' ? entry.cameraYaw : deg2rad(24);
      const yaw = Math.abs(defaultYawRad) < 0.08 ? deg2rad(22) : defaultYawRad;
      const pitch = typeof entry.cameraPitch === 'number'
        ? Math.max(deg2rad(2), Math.min(deg2rad(16), entry.cameraPitch))
        : deg2rad(isMonument ? 12 : 6);
      const distScale = isMonument ? 1.04 : (isWideAsset ? 1.02 : 0.94);

      stage.setCameraAngle({
        yaw,
        pitch,
        distScale,
        targetYOffset: isMonument ? sizeY * 0.02 : -sizeY * 0.02,
        fov: 35,
      });

      // Settle WebGL frame
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
      const dataUrl = stage.captureDataURL('image/png');
      const res = await fetch(dataUrl);
      const buf = await res.arrayBuffer();
      await fetch('/__upload?w=' + WORKER_ID + '&id=' + encodeURIComponent(job.id), {
        method: 'POST',
        headers: { 'Content-Type': 'image/png' },
        body: buf,
      });
    } catch (err) {
      await fetch('/__job_error?w=' + WORKER_ID + '&id=' + encodeURIComponent(job.id), {
        method: 'POST',
        body: String(err?.message || err),
      });
    }
  }

  stage.dispose();
  await fetch('/__done?w=' + WORKER_ID, { method: 'POST', body: 'ok' });
}

run().catch(async err => {
  await postLog('FATAL: ' + (err?.stack || err?.message || err));
  await fetch('/__done?w=' + WORKER_ID, { method: 'POST', body: 'error' }).catch(() => {});
});
</script>
</body>
</html>`;
}

// ── Backdrop Fetch & Procedural Chamber Fallback ─────────────────────────────
const backdropCache = new Map();

async function getBackdropBuffer(meta) {
  const key = `${meta.backdropId}|${meta.accentHex}|${meta.bgHex}`;
  if (backdropCache.has(key)) return backdropCache.get(key);

  const promise = (async () => {
    // 1. Try real Blizzard Warcraft chamber backdrop from R2 CDN
    try {
      const res = await fetch(`${BACKDROP_CDN_BASE}/${encodeURIComponent(meta.backdropId)}.webp`);
      if (res.ok) {
        const raw = Buffer.from(await res.arrayBuffer());
        return await sharp(raw)
          .resize(CARD_W, CARD_H, { fit: 'cover', position: 'center' })
          .png()
          .toBuffer();
      }
    } catch {
      // Fall back to rich chamber gradient
    }

    // 2. High-atmosphere Warcraft chamber gradient backdrop
    const accent = meta.accentHex || '#efc98e';
    const bg = meta.bgHex || '#13111c';
    const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}" viewBox="0 0 ${CARD_W} ${CARD_H}">
      <defs>
        <linearGradient id="chamberBase" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#06070d"/>
          <stop offset="48%" stop-color="${bg}"/>
          <stop offset="100%" stop-color="#05060b"/>
        </linearGradient>
        <radialGradient id="heroHalo" cx="70%" cy="48%" r="50%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.44"/>
          <stop offset="42%" stop-color="${accent}" stop-opacity="0.18"/>
          <stop offset="78%" stop-color="${bg}" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#05060b" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="floorBounce" cx="70%" cy="84%" r="36%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.30"/>
          <stop offset="65%" stop-color="${accent}" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="beam" x1="0.3" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.16"/>
          <stop offset="60%" stop-color="${accent}" stop-opacity="0.04"/>
          <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="${CARD_W}" height="${CARD_H}" fill="url(#chamberBase)"/>
      <rect width="${CARD_W}" height="${CARD_H}" fill="url(#heroHalo)"/>
      <polygon points="560,0 1120,0 980,630 680,630" fill="url(#beam)"/>
      <rect width="${CARD_W}" height="${CARD_H}" fill="url(#floorBounce)"/>
      <!-- Subtle arcane cathedral rings behind the 3D subject -->
      <g transform="translate(835, 315)" fill="none">
        <circle r="245" stroke="${accent}" stroke-opacity="0.12" stroke-width="1.2"/>
        <circle r="196" stroke="#f3d89c" stroke-opacity="0.14" stroke-width="1" stroke-dasharray="9 8"/>
        <circle r="148" stroke="${accent}" stroke-opacity="0.10" stroke-width="1"/>
      </g>
      <!-- Atmospheric ember / frost dust motes -->
      <g fill="#fff2d0" opacity="0.42">
        <circle cx="592" cy="112" r="2.1"/><circle cx="670" cy="78" r="1.5"/>
        <circle cx="980" cy="96" r="2.2"/><circle cx="1098" cy="180" r="1.7"/>
        <circle cx="1132" cy="390" r="2.0"/><circle cx="618" cy="495" r="1.6"/>
        <circle cx="1040" cy="512" r="2.3"/><circle cx="764" cy="64" r="1.4"/>
      </g>
    </svg>`);

    return await sharp(svg).png().toBuffer();
  })();

  backdropCache.set(key, promise);
  return promise;
}

// ── Cinzel Font Path Wrapping via opentype.js ────────────────────────────────
let cinzelFontPromise = null;
function loadCinzelFont() {
  if (!cinzelFontPromise) {
    cinzelFontPromise = fs.promises
      .readFile(path.join(ROOT, 'brand', 'social', 'cinzel.ttf'))
      .then(bytes => opentype.parse(Uint8Array.from(bytes).buffer));
  }
  return cinzelFontPromise;
}

function measureTextWidth(font, text, fontSize) {
  return font.getAdvanceWidth(text, fontSize);
}

function wrapCinzelTitle(font, text, maxWidth) {
  const sizes = [58, 52, 46, 40, 35];
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return { fontSize: 52, lines: [''] };

  for (const fontSize of sizes) {
    const lines = [];
    let current = '';
    let fits = true;

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measureTextWidth(font, candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else if (!current) {
        // Single long word exceeds width; try smaller font unless smallest
        if (fontSize !== sizes[sizes.length - 1]) {
          fits = false;
          break;
        }
        current = word;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    if (fits && lines.length <= 2) {
      return { fontSize, lines };
    }
    if (fits && fontSize === sizes[sizes.length - 1]) {
      return { fontSize, lines: lines.slice(0, 3) };
    }
  }
  return { fontSize: 35, lines: [words.join(' ')] };
}

function wrapSubtitle(text, maxChars = 42) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars || !cur) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 2);
}

async function buildOverlaySvg(meta) {
  const font = await loadCinzelFont();
  const accent = /^#[0-9a-f]{6}$/i.test(meta.accentHex || '') ? meta.accentHex : '#efc98e';
  const eyebrow = [meta.categoryLabel || '3D Model', meta.expansion || ''].filter(Boolean).join(' · ').toUpperCase();
  const subText = meta.instance
    ? `${meta.instance} · Interactive 3D Model`
    : `${meta.categoryLabel || 'Warcraft'} · Interactive 3D Model`;

  const maxTitleWidth = 492;
  const { fontSize, lines } = wrapCinzelTitle(font, meta.name, maxTitleWidth);
  const lineHeight = Math.round(fontSize * 1.15);
  const startY = lines.length === 1 ? 304 : (lines.length === 2 ? 268 : 244);

  const titlePaths = lines.map((line, i) => {
    const y = startY + i * lineHeight;
    const p = font.getPath(line, 68, y, fontSize);
    return p.toPathData(2);
  });

  const brandPath = font.getPath('WOWCOSMOS', 96, 86, 20).toPathData(2);
  const subtitleLines = wrapSubtitle(subText, 40);
  const subtitleBaseY = startY + (lines.length - 1) * lineHeight + 50;
  const pillWidth = Math.min(504, Math.max(210, eyebrow.length * 9.5 + 42));

  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}" viewBox="0 0 ${CARD_W} ${CARD_H}">
    <defs>
      <linearGradient id="leftScrim" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#06070d" stop-opacity="0.92"/>
        <stop offset="32%" stop-color="#06070d" stop-opacity="0.78"/>
        <stop offset="48%" stop-color="#06070d" stop-opacity="0.38"/>
        <stop offset="66%" stop-color="#06070d" stop-opacity="0.02"/>
        <stop offset="100%" stop-color="#06070d" stop-opacity="0.12"/>
      </linearGradient>
      <linearGradient id="vertVignette" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#05060b" stop-opacity="0.38"/>
        <stop offset="18%" stop-color="#05060b" stop-opacity="0"/>
        <stop offset="80%" stop-color="#05060b" stop-opacity="0"/>
        <stop offset="100%" stop-color="#05060b" stop-opacity="0.58"/>
      </linearGradient>
      <linearGradient id="goldTitle" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fffaf0"/>
        <stop offset="55%" stop-color="#f5dea8"/>
        <stop offset="100%" stop-color="#d4af64"/>
      </linearGradient>
      <filter id="titleShadow" x="-5%" y="-10%" width="115%" height="130%">
        <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.72"/>
      </filter>
    </defs>

    <!-- Cinematic dark scrim + subtle vignette -->
    <rect width="${CARD_W}" height="${CARD_H}" fill="url(#leftScrim)"/>
    <rect width="${CARD_W}" height="${CARD_H}" fill="url(#vertVignette)"/>

    <!-- Subtle ornate gold border inset -->
    <rect x="18" y="18" width="${CARD_W - 36}" height="${CARD_H - 36}" rx="12" fill="none" stroke="rgba(212,175,100,0.35)" stroke-width="1.2"/>
    <path d="M18 46 L18 18 L46 18 M${CARD_W - 46} 18 L${CARD_W - 18} 18 L${CARD_W - 18} 46 M18 ${CARD_H - 46} L18 ${CARD_H - 18} L46 ${CARD_H - 18} M${CARD_W - 46} ${CARD_H - 18} L${CARD_W - 18} ${CARD_H - 18} L${CARD_W - 18} ${CARD_H - 46}" fill="none" stroke="rgba(243,216,156,0.72)" stroke-width="2" stroke-linecap="round"/>

    <!-- Top-left WoWCosmos Crest -->
    <g transform="translate(68, 79)">
      <path d="M9 -10 L11.5 -2.5 L19 0 L11.5 2.5 L9 10 L6.5 2.5 L-1 0 L6.5 -2.5 Z" fill="#f3d89c"/>
    </g>
    <path d="${brandPath}" fill="#f3d89c"/>
    <line x1="68" y1="104" x2="256" y2="104" stroke="${accent}" stroke-opacity="0.52" stroke-width="1.2"/>

    <!-- Golden / Chamber-accented Eyebrow Pill -->
    <rect x="68" y="148" width="${pillWidth}" height="34" rx="17" fill="#0c0f18" fill-opacity="0.78" stroke="${accent}" stroke-opacity="0.62" stroke-width="1.2"/>
    <text x="86" y="170" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="13" font-weight="700" fill="${accent}" letter-spacing="1.6">${escapeXml(eyebrow)}</text>

    <!-- Bold Cinzel Gold-Ivory Display Title (real vector font paths) -->
    <g filter="url(#titleShadow)">
      ${titlePaths.map(d => `<path d="${d}" fill="url(#goldTitle)"/>`).join('\n      ')}
    </g>

    <!-- Subtitle -->
    ${subtitleLines.map((line, idx) => `<text x="68" y="${subtitleBaseY + idx * 30}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="22" font-weight="500" fill="#e2e7f2" fill-opacity="0.92">${escapeXml(line)}</text>`).join('\n    ')}

    <!-- Bottom Branded Callout Pill -->
    <rect x="68" y="516" width="348" height="48" rx="24" fill="#0b0e16" fill-opacity="0.88" stroke="rgba(212,175,100,0.62)" stroke-width="1.4"/>
    <text x="92" y="546" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="16" font-weight="700" fill="#f5deaa" letter-spacing="0.9">✦ Inspect in 3D · wowcosmos.com</text>
  </svg>`);
}

async function compositeOgCard(meta, modelPngBuffer, outPath) {
  const backdropBuf = await getBackdropBuffer(meta);
  const overlaySvg = await buildOverlaySvg(meta);

  // Soft grounded shadow under the 3D stage + subtle edge feather on left side of stage
  const modelResized = await sharp(modelPngBuffer)
    .resize(STAGE_W, STAGE_H, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await sharp(backdropBuf)
    .composite([
      { input: modelResized, left: STAGE_LEFT, top: 0 },
      { input: overlaySvg, left: 0, top: 0 },
    ])
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(outPath);
}

let activeUploads = 0;
const uploadQueue = [];
function withUploadSlot(fn) {
  return new Promise((resolve, reject) => {
    const run = () => {
      activeUploads += 1;
      Promise.resolve().then(fn).then(resolve, reject).finally(() => {
        activeUploads -= 1;
        if (uploadQueue.length) uploadQueue.shift()();
      });
    };
    if (activeUploads < 4) run();
    else uploadQueue.push(run);
  });
}

async function uploadToR2(wranglerBin, modelId, filePath) {
  const objectPath = `${R2_BUCKET}/og/${modelId}.jpg`;
  return withUploadSlot(() => execFileAsync('node', [
    wranglerBin,
    'r2', 'object', 'put',
    objectPath,
    '--file', filePath,
    '--remote',
    '--content-type', 'image/jpeg',
    '--cache-control', 'public, max-age=2592000',
  ], {
    cwd: ROOT,
    maxBuffer: 1024 * 1024 * 4,
  }));
}

async function existsOnR2(modelId) {
  try {
    const res = await fetch(`${OG_CDN_BASE}/${encodeURIComponent(modelId)}.jpg`, { method: 'HEAD' });
    return res.ok;
  } catch {
    return false;
  }
}

async function runBatchWorker(workerId, jobs, chromePath, opts, stats) {
  const enrichedJobs = jobs.map(j => ({
    ...j,
    fallbackLighting: lightingFromBackdrop(j.meta),
  }));
  const studioHtml = buildStudioHTML(enrichedJobs, workerId);
  const metaById = new Map(enrichedJobs.map(j => [j.id, j.meta]));

  const pendingComposites = [];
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
        const buf = Buffer.concat(chunks);
        const meta = metaById.get(id);
        const outPath = path.join(opts.outDir, `${id}.jpg`);
        const task = (async () => {
          try {
            await compositeOgCard(meta, buf, outPath);
            stats.rendered += 1;
            if (opts.upload) {
              await uploadToR2(opts.wranglerBin, id, outPath);
              stats.uploaded += 1;
              console.log(`[og] RENDER+UPLOAD ${id} (${stats.rendered}/${stats.total})`);
            } else {
              console.log(`[og] RENDER ${id} (${stats.rendered}/${stats.total})`);
            }
          } catch (err) {
            stats.failed += 1;
            console.error(`[og] FAIL ${id}:`, err?.message || err);
          }
        })();
        pendingComposites.push(task);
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
        console.error(`[w${workerId}] ERROR ${id}:`, Buffer.concat(chunks).toString('utf8'));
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

  const chromeArgs = [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu-sandbox',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    `--window-size=${STAGE_W + 40},${STAGE_H + 120}`,
    '--autoplay-policy=no-user-gesture-required',
    `http://127.0.0.1:${port}/__studio`,
  ];

  const chrome = spawn(chromePath, chromeArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderrTail = '';
  chrome.stderr.on('data', d => {
    stderrTail = (stderrTail + d.toString()).slice(-1500);
  });

  const timeoutMs = Math.max(90000, jobs.length * 25000);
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
  await Promise.allSettled(pendingComposites);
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
    console.log('All requested model OG cards already exist.');
    return;
  }

  const chromePath = findChrome();
  const workerCount = Math.min(opts.concurrency, jobs.length);
  const buckets = Array.from({ length: workerCount }, () => []);
  jobs.forEach((job, idx) => buckets[idx % workerCount].push(job));

  const stats = { total: jobs.length, rendered: 0, uploaded: 0, failed: 0 };
  console.log(`Rendering ${jobs.length} model OG cards (1200x630) across ${workerCount} Chrome worker(s)...`);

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
