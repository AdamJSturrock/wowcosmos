#!/usr/bin/env node
/**
 * 4K In-Engine Street View Panorama Baker (v3)
 *
 * Launches local `serve.js` + Metal GPU Headless Chrome via CDP, loads each curated
 * Warcraft viewpoint in the upgraded live 3D engine (`?sv=<id>&svbake=1`), waits for
 * CASC terrain/WMO/M2 streaming to settle, renders a 4096x2048 equirectangular 360°
 * panorama via `window.__wowStreetViewLiveStage.renderEquirectangular360`, encodes
 * 3 progressive WebP tiers (full / mid / thumb), merges `manifest.json`, and
 * optionally uploads to Cloudflare R2 (`wowcosmos-models`).
 *
 * Usage:
 *   node scripts/bake-streetview-panos-v3.mjs
 *   node scripts/bake-streetview-panos-v3.mjs --region eastern-kingdoms --skip-existing
 *   node scripts/bake-streetview-panos-v3.mjs --node ek-stormwind-gates,ek-goldshire-crossroads --upload
 *   node scripts/bake-streetview-panos-v3.mjs --sync-existing
 */

import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { uploadToR2 } from './extract-terrain-dem.mjs';
import { FALLBACK_STREETVIEW_CATALOG, STREETVIEW_CDN_BASE } from '../src/streetview-data.js';
import { STREETVIEW_INSTANCES, RAVENS_VIEW_PRESETS } from '../src/streetview-instances.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const DEFAULT_OUT_DIR = '/tmp/wow-streetview-v3';
const DEFAULT_SERVE_PORT = 4288;
const DEFAULT_WIDTH = 4096;
const DEFAULT_HEIGHT = 2048;
const DEFAULT_CUBE_SIZE = 1536;
const DEFAULT_WAIT_MS = 75_000;
const MOUNT_TIMEOUT_MS = 18_000;
const SETTLE_MS = 1800;
const R2_BUCKET = 'wowcosmos-models';
const CDN_BASE = STREETVIEW_CDN_BASE.replace(/\/$/, '');
const DATA_URL_CHUNK_CHARS = 4 * 1024 * 1024;
const IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';
const MANIFEST_FLUSH_INTERVAL = 10;

// ---------------------------------------------------------------------------
// CLI Parsing
// ---------------------------------------------------------------------------

function printHelp() {
  console.log(`Usage: node scripts/bake-streetview-panos-v3.mjs [options]

Options:
  --out <dir>         Output directory (default: ${DEFAULT_OUT_DIR})
  --region <id>       Filter by regionId (comma-separated, e.g. eastern-kingdoms)
  --node <ids>        Filter by comma-separated node IDs (e.g. ek-stormwind-gates,kal-orgrimmar-gate)
  --limit <N>         Cap total number of nodes to process
  --skip-existing     Resume cleanly if <out>/<id>-full.webp already exists
  --upload            Upload generated WebPs to R2 (streetview/panos-v3/) & streetview/manifest.json
  --sync-existing     Fast sync: upload any locally baked WebPs in --out missing from R2 & flush manifest.json (no Chrome)
  --upload-existing   Alias for --sync-existing
  --sync-manifest     Alias for --sync-existing (verifies local WebPs on R2 and uploads merged streetview/manifest.json)
  --width <N>         Equirectangular output width (default: ${DEFAULT_WIDTH})
  --height <N>        Equirectangular output height (default: ${DEFAULT_HEIGHT})
  --cube <N>          Cubemap face resolution (default: ${DEFAULT_CUBE_SIZE})
  --wait-ms <N>       Max wait for live 3D idle per node in ms (default: ${DEFAULT_WAIT_MS})
  --port <N>          Preferred port for local serve.js (default: ${DEFAULT_SERVE_PORT})
  -h, --help          Show this help message`);
}

function parsePositiveInt(raw, fallback) {
  const n = Number.parseInt(String(raw ?? ''), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function parseArgs(argv) {
  const opts = {
    outDir: DEFAULT_OUT_DIR,
    regions: null,
    nodes: null,
    limit: 0,
    skipExisting: false,
    syncExisting: false,
    forceSync: false,
    includeInstances: false,
    includeRavens: false,
    onlyInstances: false,
    onlyRavens: false,
    upload: false,
    noManifestUpload: false,
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    cubeSize: DEFAULT_CUBE_SIZE,
    waitMs: DEFAULT_WAIT_MS,
    port: DEFAULT_SERVE_PORT,
    serverUrl: '',
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out' && argv[i + 1]) {
      opts.outDir = path.resolve(argv[++i]);
    } else if (a === '--region' && argv[i + 1]) {
      const items = argv[++i].split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      opts.regions = opts.regions ? new Set([...opts.regions, ...items]) : new Set(items);
    } else if ((a === '--node' || a === '--nodes') && argv[i + 1]) {
      const items = argv[++i].split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      opts.nodes = opts.nodes ? new Set([...opts.nodes, ...items]) : new Set(items);
    } else if (a === '--limit' && argv[i + 1]) {
      opts.limit = Math.max(0, Number.parseInt(argv[++i], 10) || 0);
    } else if (a === '--skip-existing') {
      opts.skipExisting = true;
    } else if (a === '--sync-existing' || a === '--upload-existing' || a === '--sync-manifest') {
      opts.syncExisting = true;
      opts.upload = true;
    } else if (a === '--force-sync') {
      opts.forceSync = true;
    } else if (a === '--upload') {
      opts.upload = true;
    } else if (a === '--include-instances') {
      opts.includeInstances = true;
    } else if (a === '--include-ravens') {
      opts.includeRavens = true;
    } else if (a === '--only-instances') {
      opts.onlyInstances = true;
    } else if (a === '--only-ravens') {
      opts.onlyRavens = true;
    } else if (a === '--all') {
      opts.includeInstances = true;
      opts.includeRavens = true;
    } else if (a === '--no-manifest-upload') {
      opts.noManifestUpload = true;
    } else if (a === '--width' && argv[i + 1]) {
      opts.width = parsePositiveInt(argv[++i], DEFAULT_WIDTH);
    } else if (a === '--height' && argv[i + 1]) {
      opts.height = parsePositiveInt(argv[++i], DEFAULT_HEIGHT);
    } else if (a === '--cube' && argv[i + 1]) {
      opts.cubeSize = parsePositiveInt(argv[++i], DEFAULT_CUBE_SIZE);
    } else if (a === '--wait-ms' && argv[i + 1]) {
      opts.waitMs = parsePositiveInt(argv[++i], DEFAULT_WAIT_MS);
    } else if (a === '--port' && argv[i + 1]) {
      opts.port = parsePositiveInt(argv[++i], DEFAULT_SERVE_PORT);
    } else if (a === '--server-url' && argv[i + 1]) {
      opts.serverUrl = String(argv[++i]).replace(/\/$/, '');
    } else if (a === '--help' || a === '-h') {
      printHelp();
      process.exit(0);
    } else {
      console.warn(`[warn] Unknown argument ignored: ${a}`);
    }
  }

  return opts;
}

// ---------------------------------------------------------------------------
// Utilities: Ports, Chrome Discovery, Sleep
// ---------------------------------------------------------------------------

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isPortAvailable(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', () => resolve(false));
    srv.listen(port, '127.0.0.1', () => {
      srv.close(() => resolve(true));
    });
  });
}

async function allocatePort(preferredPort = 0) {
  if (preferredPort > 0 && (await isPortAvailable(preferredPort))) {
    return preferredPort;
  }
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const chosen = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close(() => resolve(chosen));
    });
  });
}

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

// ---------------------------------------------------------------------------
// Local `serve.js` Process Management
// ---------------------------------------------------------------------------

async function startLocalServer(preferredPort) {
  const port = await allocatePort(preferredPort);
  const serveScript = path.join(ROOT, 'serve.js');
  const child = spawn(process.execPath, [serveScript], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stderrTail = '';
  child.stderr.on('data', (chunk) => {
    stderrTail = (stderrTail + chunk.toString()).slice(-1500);
  });

  const exitedEarly = new Promise((_, reject) => {
    child.once('exit', (code, signal) => {
      reject(new Error(`serve.js exited early (code=${code}, signal=${signal}).\n${stderrTail}`));
    });
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 20_000;
  let ready = false;

  while (Date.now() < deadline) {
    try {
      const ok = await Promise.race([
        fetch(`${baseUrl}/atlas/`, { method: 'HEAD' }).then((r) => r.ok || r.status === 200 || r.status === 301 || r.status === 302),
        exitedEarly,
      ]);
      if (ok) {
        ready = true;
        break;
      }
    } catch (err) {
      if (child.exitCode !== null) throw err;
    }
    await sleep(200);
  }

  if (!ready) {
    child.kill('SIGTERM');
    throw new Error(`Timed out waiting for serve.js on port ${port}.\n${stderrTail}`);
  }

  return { proc: child, port, baseUrl };
}

// ---------------------------------------------------------------------------
// Minimal Zero-Dependency Chrome DevTools Protocol (CDP) Client
// ---------------------------------------------------------------------------

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.eventListeners = new Map();
    this.closed = false;
  }

  async connect(timeoutMs = 15_000) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;

      const timer = setTimeout(() => {
        try { ws.close(); } catch { /* ignore */ }
        reject(new Error(`Timed out connecting to CDP WebSocket: ${this.wsUrl}`));
      }, timeoutMs);

      ws.addEventListener('open', () => {
        clearTimeout(timer);
        resolve();
      });

      ws.addEventListener('error', (evt) => {
        clearTimeout(timer);
        const msg = evt?.message || 'CDP WebSocket error';
        if (this.pending.size === 0) {
          reject(new Error(msg));
        }
      });

      ws.addEventListener('message', (evt) => {
        let msg;
        try {
          msg = JSON.parse(typeof evt.data === 'string' ? evt.data : String(evt.data));
        } catch {
          return;
        }
        if (typeof msg.id === 'number') {
          const entry = this.pending.get(msg.id);
          if (!entry) return;
          this.pending.delete(msg.id);
          clearTimeout(entry.timer);
          if (msg.error) {
            entry.reject(new Error(`CDP ${entry.method} error: ${msg.error.message || JSON.stringify(msg.error)}`));
          } else {
            entry.resolve(msg.result);
          }
          return;
        }
        if (msg.method) {
          const listeners = this.eventListeners.get(msg.method);
          if (listeners) {
            for (const fn of [...listeners]) {
              try { fn(msg.params); } catch { /* ignore */ }
            }
          }
        }
      });

      ws.addEventListener('close', () => {
        this.closed = true;
        for (const entry of this.pending.values()) {
          clearTimeout(entry.timer);
          entry.reject(new Error(`CDP connection closed while awaiting ${entry.method}`));
        }
        this.pending.clear();
      });
    });
  }

  send(method, params = {}, timeoutMs = 30_000) {
    if (!this.ws || this.closed || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error(`CDP not connected (cannot call ${method})`));
    }
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP ${method} timed out after ${timeoutMs}ms`));
      }, timeoutMs);
      this.pending.set(id, { method, resolve, reject, timer });
      try {
        this.ws.send(JSON.stringify({ id, method, params }));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err);
      }
    });
  }

  onceEvent(method, timeoutMs = 20_000) {
    return new Promise((resolve, reject) => {
      let set = this.eventListeners.get(method);
      if (!set) {
        set = new Set();
        this.eventListeners.set(method, set);
      }
      const handler = (params) => {
        clearTimeout(timer);
        set.delete(handler);
        resolve(params);
      };
      const timer = setTimeout(() => {
        set.delete(handler);
        reject(new Error(`Timed out waiting for CDP event ${method} (${timeoutMs}ms)`));
      }, timeoutMs);
      set.add(handler);
    });
  }

  async evaluate(expression, { awaitPromise = true, returnByValue = true, timeoutMs = 30_000 } = {}) {
    const res = await this.send(
      'Runtime.evaluate',
      {
        expression,
        awaitPromise,
        returnByValue,
        userGesture: true,
      },
      timeoutMs,
    );
    if (res?.exceptionDetails) {
      const desc = res.exceptionDetails.exception?.description
        || res.exceptionDetails.text
        || 'JavaScript exception';
      throw new Error(desc);
    }
    return res?.result?.value;
  }

  close() {
    this.closed = true;
    for (const entry of this.pending.values()) {
      clearTimeout(entry.timer);
    }
    this.pending.clear();
    this.eventListeners.clear();
    try { this.ws?.close(); } catch { /* ignore */ }
    this.ws = null;
  }
}

async function launchChromeCdp(chromePath) {
  const cdpPort = await allocatePort(0);
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wow-sv-v3-chrome-'));
  const useMetal = process.platform === 'darwin';

  const chromeArgs = [
    '--headless=new',
    '--disable-gpu-sandbox',
    '--use-gl=angle',
    ...(useMetal
      ? ['--use-angle=metal']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--window-size=1280,760',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${profileDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--no-sandbox',
    '--autoplay-policy=no-user-gesture-required',
    'about:blank',
  ];

  const proc = spawn(chromePath, chromeArgs, {
    stdio: ['ignore', 'ignore', 'pipe'],
  });

  let stderrTail = '';
  proc.stderr.on('data', (chunk) => {
    stderrTail = (stderrTail + chunk.toString()).slice(-1500);
  });

  // Poll DevTools HTTP endpoint for a page target
  const deadline = Date.now() + 20_000;
  let wsUrl = null;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error(`Chrome exited early (code=${proc.exitCode}).\n${stderrTail}`);
    }
    try {
      const res = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) {
          wsUrl = page.webSocketDebuggerUrl;
          break;
        }
      }
    } catch {
      // Wait for Chrome DevTools endpoint to come up
    }
    await sleep(150);
  }

  if (!wsUrl) {
    try { proc.kill('SIGKILL'); } catch { /* ignore */ }
    fs.rmSync(profileDir, { recursive: true, force: true });
    throw new Error(`Timed out waiting for Chrome CDP endpoint on port ${cdpPort}.\n${stderrTail}`);
  }

  const cdp = new CdpClient(wsUrl);
  await cdp.connect();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');

  return { proc, cdp, profileDir, cdpPort, getStderr: () => stderrTail };
}

function closeChromeSession(session) {
  if (!session) return;
  try { session.cdp?.close(); } catch { /* ignore */ }
  try {
    if (session.proc && session.proc.exitCode === null) {
      session.proc.kill('SIGTERM');
    }
  } catch { /* ignore */ }
  if (session.profileDir) {
    try { fs.rmSync(session.profileDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

// ---------------------------------------------------------------------------
// Manifest Loading, Merging & Serialization
// ---------------------------------------------------------------------------

function buildCanonicalAliasMap() {
  const map = new Map();
  for (const node of FALLBACK_STREETVIEW_CATALOG) {
    map.set(node.id, node.id);
    if (node.cascPanoId) {
      map.set(node.cascPanoId, node.id);
    }
  }
  return map;
}

async function loadBaselineManifestEntries(localManifestPath, aliasMap) {
  const byCanonicalId = new Map();

  const ingest = (manifestObj) => {
    if (!manifestObj || typeof manifestObj !== 'object') return;
    const list = Array.isArray(manifestObj.nodes)
      ? manifestObj.nodes
      : Array.isArray(manifestObj.panoramas)
        ? manifestObj.panoramas
        : [];
    for (const entry of list) {
      if (!entry?.id) continue;
      const canonicalId = aliasMap.get(entry.id) || String(entry.id);
      byCanonicalId.set(canonicalId, entry);
    }
  };

  // 1. Seed from live R2 manifest so partial bakes preserve existing panos-v2 entries
  try {
    const res = await fetch(`${CDN_BASE}/manifest.json`, {
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const remoteManifest = await res.json();
      ingest(remoteManifest);
    }
  } catch {
    // Offline or no remote manifest yet — continue cleanly
  }

  // 2. Overlay local manifest.json if resuming in outDir
  if (fs.existsSync(localManifestPath)) {
    try {
      const localManifest = JSON.parse(fs.readFileSync(localManifestPath, 'utf8'));
      ingest(localManifest);
    } catch {
      // Ignore corrupt local manifest
    }
  }

  return byCanonicalId;
}

function buildV3ManifestEntry(node, { width, height, bakedAt, stats, sizeBytes }) {
  const parsedEpoch = Date.parse(bakedAt || '');
  const rev = Number.isFinite(parsedEpoch) && parsedEpoch > 0
    ? Math.floor(parsedEpoch / 1000)
    : Math.floor(Date.now() / 1000);
  const fullUrl = `${CDN_BASE}/panos-v3/${node.id}-full.webp?v=${rev}`;
  const midUrl = `${CDN_BASE}/panos-v3/${node.id}-mid.webp?v=${rev}`;
  const thumbUrl = `${CDN_BASE}/panos-v3/${node.id}-thumb.webp?v=${rev}`;
  return {
    id: node.id,
    name: node.name,
    subzone: node.subzone,
    zoneId: node.zoneId,
    regionId: node.regionId,
    mapId: node.mapId,
    worldPos: node.worldPos,
    defaultYawDeg: node.defaultYawDeg,
    northYawDeg: node.northYawDeg ?? 0,
    version: 3,
    bakedAt,
    resolution: [width, height],
    provider: 'wowcosmos-casc',
    hasLivePano: true,
    assets: {
      full: fullUrl,
      mid: midUrl,
      thumb: thumbUrl,
    },
    full: fullUrl,
    mid: midUrl,
    thumb: thumbUrl,
    ...(stats ? { stats } : {}),
    ...(sizeBytes ? { sizeBytes } : {}),
  };
}

function writeMergedManifest(manifestPath, byCanonicalId, { width, height, midWidth, midHeight, thumbWidth, thumbHeight }) {
  // Preserve catalog order first, then any extra legacy entries
  const ordered = [];
  const emitted = new Set();
  for (const node of FALLBACK_STREETVIEW_CATALOG) {
    const entry = byCanonicalId.get(node.id);
    if (entry) {
      ordered.push(entry);
      emitted.add(node.id);
    }
  }
  for (const [key, entry] of byCanonicalId.entries()) {
    if (!emitted.has(key)) ordered.push(entry);
  }

  const regions = {};
  for (const item of ordered) {
    const rid = item.regionId || 'unknown';
    if (!regions[rid]) regions[rid] = { count: 0, ids: [] };
    regions[rid].count += 1;
    regions[rid].ids.push(item.id);
  }

  const bakedAt = new Date().toISOString();
  const manifest = {
    version: 3,
    bakedAt,
    generatedAt: bakedAt,
    source: 'WoWCosmos Live 3D CASC World Engine (4K Metal GPU Equirectangular v3)',
    baseUrl: `${CDN_BASE}/`,
    resolution: [width, height],
    resolutions: {
      full: { width, height },
      mid: { width: midWidth, height: midHeight },
      thumb: { width: thumbWidth, height: thumbHeight },
    },
    count: ordered.length,
    regions,
    nodes: ordered,
  };

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  return manifest;
}

// ---------------------------------------------------------------------------
// Per-Node CDP Bake Execution
// ---------------------------------------------------------------------------

async function navigateAndLoad(cdp, url, timeoutMs = 20_000) {
  const loadPromise = cdp.onceEvent('Page.loadEventFired', timeoutMs).catch(() => null);
  await cdp.send('Page.navigate', { url }, timeoutMs);
  await loadPromise;
}

async function waitForLiveStageMount(cdp, timeoutMs = MOUNT_TIMEOUT_MS) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const mounted = await cdp.evaluate(
      `Boolean(
        window.__wowStreetViewLiveStage
        && typeof window.__wowStreetViewLiveStage.waitUntilIdle === 'function'
        && typeof window.__wowStreetViewLiveStage.renderEquirectangular360 === 'function'
      )`,
      { awaitPromise: false, returnByValue: true, timeoutMs: 5000 },
    );
    if (mounted) return true;
    await sleep(200);
  }
  return false;
}

async function bakeSingleNode(cdp, baseUrl, node, opts) {
  const targetUrl = `${baseUrl}/atlas/?sv=${encodeURIComponent(node.id)}&svbake=1`;

  // Release any previous WebGL context before navigating to the next viewpoint
  await cdp.evaluate(
    `(() => {
      try { window.__wowStreetViewLiveStage?.dispose?.(); } catch {}
      try { delete window.__svBakeDataUrl; } catch {}
      return true;
    })()`,
    { awaitPromise: false, returnByValue: true, timeoutMs: 5000 },
  ).catch(() => {});

  await navigateAndLoad(cdp, targetUrl, 25_000);

  const mounted = await waitForLiveStageMount(cdp, MOUNT_TIMEOUT_MS);
  if (!mounted) {
    throw new Error(`window.__wowStreetViewLiveStage did not mount within ${MOUNT_TIMEOUT_MS}ms`);
  }

  // Wait for CASC terrain/WMO/M2 streaming to settle and render 4K equirectangular 360° PNG
  const evalTimeoutMs = opts.waitMs + 60_000;
  const renderMeta = await cdp.evaluate(
    `(async () => {
      const stage = window.__wowStreetViewLiveStage;
      if (!stage) throw new Error('window.__wowStreetViewLiveStage missing');
      const idleRes = await stage.waitUntilIdle({
        timeoutMs: ${opts.waitMs},
        settleMs: ${SETTLE_MS},
      });
      const statsObj = (typeof stage.getStats === 'function' ? stage.getStats() : null)
        || idleRes?.stats
        || idleRes
        || {};
      const rendered = await stage.renderEquirectangular360({
        width: ${opts.width},
        height: ${opts.height},
        cubeSize: ${opts.cubeSize},
      });
      const dataUrl = typeof rendered === 'string'
        ? rendered
        : (rendered?.dataUrl || rendered?.url || '');
      if (!dataUrl || !dataUrl.startsWith('data:image/')) {
        throw new Error('renderEquirectangular360 returned empty or invalid image data URL');
      }
      window.__svBakeDataUrl = dataUrl;
      return {
        length: dataUrl.length,
        tiles: Number(statsObj.tiles ?? statsObj.tilesLoaded ?? statsObj.terrainTiles ?? 0),
        wmos: Number(statsObj.wmos ?? statsObj.wmosLoaded ?? statsObj.wmoCount ?? 0),
        props: Number(statsObj.props ?? statsObj.doodads ?? statsObj.m2s ?? statsObj.doodadCount ?? 0),
        unbuiltInnerTiles: Number(statsObj.unbuiltInnerTiles ?? 0),
        pendingTerrainTextures: Number(statsObj.pendingTerrainTextures ?? 0),
        pendingAssetTextures: Number(statsObj.pendingAssetTextures ?? 0),
        pendingWmoGroups: Number(statsObj.pendingWmoGroups ?? 0),
        inFlight: Number(statsObj.inFlight ?? 0),
        queued: Number(statsObj.queued ?? 0),
      };
    })()`,
    { awaitPromise: true, returnByValue: true, timeoutMs: evalTimeoutMs },
  );

  if (!renderMeta || !renderMeta.length) {
    throw new Error('Empty render metadata returned from page');
  }

  // Transfer PNG data URL in bounded chunks to avoid any CDP WebSocket frame size ceiling
  let dataUrl = '';
  for (let offset = 0; offset < renderMeta.length; offset += DATA_URL_CHUNK_CHARS) {
    const end = Math.min(renderMeta.length, offset + DATA_URL_CHUNK_CHARS);
    const chunk = await cdp.evaluate(
      `window.__svBakeDataUrl ? window.__svBakeDataUrl.slice(${offset}, ${end}) : ''`,
      { awaitPromise: false, returnByValue: true, timeoutMs: 20_000 },
    );
    if (typeof chunk !== 'string' || !chunk.length) {
      throw new Error(`Failed reading rendered PNG chunk at offset ${offset}`);
    }
    dataUrl += chunk;
  }

  await cdp.evaluate('delete window.__svBakeDataUrl; true', {
    awaitPromise: false,
    returnByValue: true,
    timeoutMs: 5000,
  }).catch(() => {});

  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) {
    throw new Error('Malformed PNG data URL (missing base64 comma separator)');
  }
  const pngBuf = Buffer.from(dataUrl.slice(commaIdx + 1), 'base64');
  if (pngBuf.byteLength < 1024) {
    throw new Error(`Decoded PNG buffer unexpectedly small (${pngBuf.byteLength} bytes)`);
  }

  return {
    pngBuf,
    stats: {
      tiles: renderMeta.tiles,
      wmos: renderMeta.wmos,
      props: renderMeta.props,
      unbuiltInnerTiles: renderMeta.unbuiltInnerTiles || 0,
      pendingTerrainTextures: renderMeta.pendingTerrainTextures || 0,
      pendingAssetTextures: renderMeta.pendingAssetTextures || 0,
      pendingWmoGroups: renderMeta.pendingWmoGroups || 0,
      inFlight: renderMeta.inFlight || 0,
      queued: renderMeta.queued || 0,
    },
  };
}

// ---------------------------------------------------------------------------
// R2 Sync Helpers (Fast HEAD Verification + Missing Tier Upload)
// ---------------------------------------------------------------------------

async function checkRemoteAssetMatches(url, expectedBytes) {
  try {
    const bustUrl = `${url}${url.includes('?') ? '&' : '?'}cb=${Date.now()}`;
    const res = await fetch(bustUrl, {
      method: 'HEAD',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return false;
    const cl = Number.parseInt(res.headers.get('content-length') || '', 10);
    if (expectedBytes > 0 && Number.isFinite(cl) && cl !== expectedBytes) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function syncLocalNodeToR2(node, opts, byCanonicalId) {
  const fullPath = path.join(opts.outDir, `${node.id}-full.webp`);
  const midPath = path.join(opts.outDir, `${node.id}-mid.webp`);
  const thumbPath = path.join(opts.outDir, `${node.id}-thumb.webp`);

  if (!fs.existsSync(fullPath)) {
    return { presentLocally: false, uploaded: 0 };
  }

  const fullStat = fs.statSync(fullPath);
  const midBytes = fs.existsSync(midPath) ? fs.statSync(midPath).size : 0;
  const thumbBytes = fs.existsSync(thumbPath) ? fs.statSync(thumbPath).size : 0;

  const tiers = [
    { suffix: 'full', localPath: fullPath, size: fullStat.size },
    ...(midBytes > 0 ? [{ suffix: 'mid', localPath: midPath, size: midBytes }] : []),
    ...(thumbBytes > 0 ? [{ suffix: 'thumb', localPath: thumbPath, size: thumbBytes }] : []),
  ];

  const checks = await Promise.all(
    tiers.map(async (tier) => {
      const objectKey = `streetview/panos-v3/${node.id}-${tier.suffix}.webp`;
      const remoteUrl = `${CDN_BASE}/panos-v3/${node.id}-${tier.suffix}.webp`;
      const ok = opts.forceSync ? false : await checkRemoteAssetMatches(remoteUrl, tier.size);
      return { ...tier, objectKey, ok };
    }),
  );

  const missing = checks.filter((c) => !c.ok);
  if (missing.length > 0) {
    await Promise.all(
      missing.map((tier) => (
        uploadToR2(R2_BUCKET, tier.objectKey, tier.localPath, 'image/webp', IMMUTABLE_CACHE)
      )),
    );
  }

  const existing = byCanonicalId.get(node.id);
  const existingHasRev = typeof existing?.assets?.full === 'string' && existing.assets.full.includes('?v=');
  if (!existing || existing.version !== 3 || missing.length > 0 || !existingHasRev || existing.sizeBytes?.full !== fullStat.size) {
    byCanonicalId.set(
      node.id,
      buildV3ManifestEntry(node, {
        width: opts.width,
        height: opts.height,
        bakedAt: fullStat.mtime.toISOString(),
        sizeBytes: { full: fullStat.size, mid: midBytes, thumb: thumbBytes },
      }),
    );
  }

  return { presentLocally: true, uploaded: missing.length };
}

// ---------------------------------------------------------------------------
// Main Batch Orchestrator
// ---------------------------------------------------------------------------

async function main() {
  const tStart = Date.now();
  const opts = parseArgs(process.argv.slice(2));

  const midWidth = Math.max(512, Math.round(opts.width / 2));
  const midHeight = Math.max(256, Math.round(opts.height / 2));
  const thumbWidth = 512;
  const thumbHeight = 256;

  // Select curated nodes from FALLBACK_STREETVIEW_CATALOG (+ optional Dungeons/Raids/Caves & Raven's View aerial vistas)
  let selected = [];
  if (opts.onlyInstances) {
    selected = [...STREETVIEW_INSTANCES];
  } else if (opts.onlyRavens) {
    selected = [...RAVENS_VIEW_PRESETS];
  } else {
    selected = [...FALLBACK_STREETVIEW_CATALOG];
    if (opts.includeInstances || opts.nodes || opts.syncExisting) {
      selected.push(...STREETVIEW_INSTANCES);
    }
    if (opts.includeRavens || opts.nodes || opts.syncExisting) {
      selected.push(...RAVENS_VIEW_PRESETS);
    }
  }
  if (opts.regions) {
    selected = selected.filter((n) => opts.regions.has(String(n.regionId || '').toLowerCase()));
  }
  if (opts.nodes) {
    selected = selected.filter((n) => (
      opts.nodes.has(String(n.id).toLowerCase())
      || (n.cascPanoId && opts.nodes.has(String(n.cascPanoId).toLowerCase()))
    ));
  }
  if (opts.limit > 0) {
    selected = selected.slice(0, opts.limit);
  }

  if (selected.length === 0) {
    console.error('[bake-v3] No curated nodes matched the filter.');
    process.exit(1);
  }

  fs.mkdirSync(opts.outDir, { recursive: true });
  const manifestPath = path.join(opts.outDir, 'manifest.json');
  const aliasMap = buildCanonicalAliasMap();
  const byCanonicalId = await loadBaselineManifestEntries(manifestPath, aliasMap);

  const manifestDims = {
    width: opts.width,
    height: opts.height,
    midWidth,
    midHeight,
    thumbWidth,
    thumbHeight,
  };

  // Fast standalone sync mode (--sync-existing / --upload-existing / --sync-manifest):
  // verify & upload any missing local WebPs to R2 and flush streetview/manifest.json without launching Chrome.
  if (opts.syncExisting) {
    console.log(`[bake-v3] Syncing existing local WebPs in ${opts.outDir} (${selected.length} catalog node(s))...`);
    let localCount = 0;
    let uploadedWebps = 0;
    let syncedNodes = 0;
    let failedNodes = 0;

    const queue = [...selected];
    const concurrency = 4;
    const workers = Array.from({ length: concurrency }, async () => {
      while (queue.length > 0) {
        const node = queue.shift();
        try {
          const res = await syncLocalNodeToR2(node, opts, byCanonicalId);
          if (!res.presentLocally) continue;
          localCount += 1;
          if (res.uploaded > 0) {
            syncedNodes += 1;
            uploadedWebps += res.uploaded;
            console.log(`[sync] ${node.id}: uploaded ${res.uploaded} missing WebP(s) to R2`);
          }
        } catch (err) {
          failedNodes += 1;
          console.warn(`[sync:warn] ${node.id}: ${err?.message || err}`);
        }
      }
    });
    await Promise.all(workers);

    const finalManifest = writeMergedManifest(manifestPath, byCanonicalId, manifestDims);
    console.log(
      `[bake-v3] Synced ${localCount} local node(s) (${syncedNodes} uploaded ${uploadedWebps} WebP(s), ${localCount - syncedNodes} already on R2, ${failedNodes} failed)`,
    );

    if (!opts.noManifestUpload && (localCount > 0 || finalManifest.count > 0)) {
      await uploadToR2(
        R2_BUCKET,
        'streetview/manifest.json',
        manifestPath,
        'application/json',
        'public, max-age=300',
      );
      const v3Count = finalManifest.nodes.filter((n) => n.version === 3).length;
      console.log(
        `[bake-v3] Uploaded streetview/manifest.json (${finalManifest.count} total entries, ${v3Count} v3 4K) to R2 (${R2_BUCKET})`,
      );
    }

    const totalSec = ((Date.now() - tStart) / 1000).toFixed(1);
    console.log(`[bake-v3] Sync complete in ${totalSec}s.`);
    if (failedNodes > 0) process.exit(1);
    return;
  }

  let serverHandle = null;
  let chromeSession = null;
  let aborted = false;
  let cleanedUp = false;

  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    closeChromeSession(chromeSession);
    chromeSession = null;
    if (serverHandle?.proc && serverHandle.proc.exitCode === null) {
      try { serverHandle.proc.kill('SIGTERM'); } catch { /* ignore */ }
    }
    serverHandle = null;
  };

  const onSignal = (sig) => {
    aborted = true;
    console.warn(`\n[bake-v3] Received ${sig}, shutting down Chrome & serve.js...`);
    cleanup();
    process.exit(sig === 'SIGINT' ? 130 : 143);
  };
  process.once('SIGINT', () => onSignal('SIGINT'));
  process.once('SIGTERM', () => onSignal('SIGTERM'));
  process.once('exit', cleanup);

  let bakedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let uploadedWebps = 0;

  try {
    // Check if all selected nodes are already present when --skip-existing is set
    const needsRender = selected.some((n) => (
      !opts.skipExisting || !fs.existsSync(path.join(opts.outDir, `${n.id}-full.webp`))
    ));
    const chromePath = needsRender ? findChrome() : null;

    if (needsRender) {
      if (opts.serverUrl) {
        serverHandle = { proc: null, port: 0, baseUrl: opts.serverUrl };
        console.log(`[bake-v3] Using external server at ${serverHandle.baseUrl}`);
      } else {
        serverHandle = await startLocalServer(opts.port);
        console.log(`[bake-v3] Local server ready at ${serverHandle.baseUrl}`);
      }

      chromeSession = await launchChromeCdp(chromePath);
      const glRenderer = await chromeSession.cdp.evaluate(
        `(() => {
          try {
            const c = document.createElement('canvas');
            const gl = c.getContext('webgl2') || c.getContext('webgl');
            const ext = gl?.getExtension('WEBGL_debug_renderer_info');
            return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : (gl ? 'WebGL' : 'none');
          } catch { return 'unknown'; }
        })()`,
        { awaitPromise: false, returnByValue: true, timeoutMs: 5000 },
      ).catch(() => 'unknown');
      console.log(`[bake-v3] Chrome CDP ready (${glRenderer}) — baking ${selected.length} node(s) at ${opts.width}x${opts.height} (cube=${opts.cubeSize})`);
    } else {
      console.log(`[bake-v3] All ${selected.length} selected node(s) already exist locally (--skip-existing).`);
    }

    for (let i = 0; i < selected.length; i++) {
      if (aborted) break;
      const node = selected[i];
      const label = `[${i + 1}/${selected.length}]`;
      const fullPath = path.join(opts.outDir, `${node.id}-full.webp`);
      const midPath = path.join(opts.outDir, `${node.id}-mid.webp`);
      const thumbPath = path.join(opts.outDir, `${node.id}-thumb.webp`);

      if (opts.skipExisting && fs.existsSync(fullPath)) {
        skippedCount += 1;
        if (opts.upload) {
          const syncRes = await syncLocalNodeToR2(node, opts, byCanonicalId);
          uploadedWebps += syncRes.uploaded;
          console.log(
            syncRes.uploaded > 0
              ? `${label} ${node.id}: skipped bake (synced ${syncRes.uploaded} missing WebP(s) to R2)`
              : `${label} ${node.id}: skipped (existing, verified on R2)`,
          );
        } else {
          const existing = byCanonicalId.get(node.id);
          if (!existing || existing.version !== 3) {
            const fullStat = fs.statSync(fullPath);
            const midBytes = fs.existsSync(midPath) ? fs.statSync(midPath).size : 0;
            const thumbBytes = fs.existsSync(thumbPath) ? fs.statSync(thumbPath).size : 0;
            byCanonicalId.set(
              node.id,
              buildV3ManifestEntry(node, {
                width: opts.width,
                height: opts.height,
                bakedAt: fullStat.mtime.toISOString(),
                sizeBytes: { full: fullStat.size, mid: midBytes, thumb: thumbBytes },
              }),
            );
          }
          console.log(`${label} ${node.id}: skipped (existing)`);
        }
        continue;
      }

      const nodeStart = Date.now();
      let lastErr = null;
      let bakedThisNode = false;
      for (let attempt = 0; attempt < 2 && !bakedThisNode && !aborted; attempt++) {
        try {
          // Recover automatically if Chrome disconnected, crashed, or every 12 nodes to keep Metal VRAM fresh
          if (
            !chromeSession
            || chromeSession.cdp.closed
            || chromeSession.proc.exitCode !== null
            || (bakedCount > 0 && bakedCount % 12 === 0 && attempt === 0)
          ) {
            closeChromeSession(chromeSession);
            chromeSession = await launchChromeCdp(chromePath);
          }

          const { pngBuf, stats } = await bakeSingleNode(chromeSession.cdp, serverHandle.baseUrl, node, opts);

          const [fullBuf, midBuf, thumbBuf] = await Promise.all([
            sharp(pngBuf)
              .resize(opts.width, opts.height, { fit: 'fill' })
              .webp({ quality: 88, effort: 4 })
              .toBuffer(),
            sharp(pngBuf)
              .resize(midWidth, midHeight, { fit: 'fill' })
              .webp({ quality: 84, effort: 4 })
              .toBuffer(),
            sharp(pngBuf)
              .resize(thumbWidth, thumbHeight, { fit: 'fill' })
              .webp({ quality: 80, effort: 4 })
              .toBuffer(),
          ]);

          if (
            (stats.tiles < 1 && stats.wmos < 1)
            || stats.unbuiltInnerTiles > 0
            || stats.pendingTerrainTextures > 12
            || (stats.pendingAssetTextures > 24 && fullBuf.byteLength < 650_000)
            || (stats.pendingWmoGroups > 12 && fullBuf.byteLength < 650_000)
            || fullBuf.byteLength < 105_000
          ) {
            throw new Error(`Low-detail capture (tiles=${stats.tiles}, unbuilt=${stats.unbuiltInnerTiles}, pendTex=${stats.pendingTerrainTextures}, pendAsset=${stats.pendingAssetTextures}, pendWmo=${stats.pendingWmoGroups}, wmos=${stats.wmos}, q=${stats.queued}, full=${Math.round(fullBuf.byteLength / 1024)} KB)`);
          }

          fs.writeFileSync(fullPath, fullBuf);
          fs.writeFileSync(midPath, midBuf);
          fs.writeFileSync(thumbPath, thumbBuf);

          if (opts.upload) {
            await Promise.all([
              uploadToR2(R2_BUCKET, `streetview/panos-v3/${node.id}-full.webp`, fullPath, 'image/webp', IMMUTABLE_CACHE),
              uploadToR2(R2_BUCKET, `streetview/panos-v3/${node.id}-mid.webp`, midPath, 'image/webp', IMMUTABLE_CACHE),
              uploadToR2(R2_BUCKET, `streetview/panos-v3/${node.id}-thumb.webp`, thumbPath, 'image/webp', IMMUTABLE_CACHE),
            ]);
            uploadedWebps += 3;
          }

          const bakedAt = new Date().toISOString();
          byCanonicalId.set(
            node.id,
            buildV3ManifestEntry(node, {
              width: opts.width,
              height: opts.height,
              bakedAt,
              stats,
              sizeBytes: {
                full: fullBuf.byteLength,
                mid: midBuf.byteLength,
                thumb: thumbBuf.byteLength,
              },
            }),
          );

          // Flush manifest incrementally so partial runs remain cleanly resumable
          writeMergedManifest(manifestPath, byCanonicalId, manifestDims);

          bakedCount += 1;
          bakedThisNode = true;
          const fullKb = Math.round(fullBuf.byteLength / 1024);
          const elapsedSec = ((Date.now() - nodeStart) / 1000).toFixed(1);
          console.log(
            `${label} ${node.id}: tiles=${stats.tiles} wmos=${stats.wmos} props=${stats.props} full=${fullKb} KB (${elapsedSec}s)`,
          );

          // Flush streetview/manifest.json to R2 every 10 newly baked nodes so production
          // receives incremental 4K upgrades automatically without waiting for full batch end
          if (opts.upload && !opts.noManifestUpload && bakedCount % MANIFEST_FLUSH_INTERVAL === 0) {
            try {
              await uploadToR2(
                R2_BUCKET,
                'streetview/manifest.json',
                manifestPath,
                'application/json',
                'public, max-age=300',
              );
              console.log(
                `[bake-v3] Periodic manifest flush (${bakedCount} newly baked) -> R2 streetview/manifest.json`,
              );
            } catch (flushErr) {
              console.warn(
                `[bake-v3] Periodic manifest flush warning (will retry later): ${flushErr?.message || flushErr}`,
              );
            }
          }
        } catch (err) {
          lastErr = err;
          // Always recycle Chrome after a timeout/error so a wedged tab never poisons subsequent nodes
          closeChromeSession(chromeSession);
          chromeSession = null;
          if (attempt === 0 && !aborted) {
            console.warn(`${label} [RETRY] ${node.id} (${err?.message || err}) — relaunching Chrome...`);
          }
        }
      }
      if (!bakedThisNode) {
        failedCount += 1;
        const elapsedSec = ((Date.now() - nodeStart) / 1000).toFixed(1);
        console.warn(`${label} [WARN] ${node.id} failed (${elapsedSec}s): ${lastErr?.message || lastErr}`);
      }
    }

    const finalManifest = writeMergedManifest(manifestPath, byCanonicalId, manifestDims);
    console.log(`[bake-v3] Wrote ${manifestPath} (${finalManifest.count} total manifest entries)`);

    if (opts.upload && !opts.noManifestUpload && (bakedCount > 0 || skippedCount > 0)) {
      await uploadToR2(
        R2_BUCKET,
        'streetview/manifest.json',
        manifestPath,
        'application/json',
        'public, max-age=300',
      );
      console.log(`[bake-v3] Uploaded ${uploadedWebps} WebP file(s) and streetview/manifest.json to R2 (${R2_BUCKET})`);
    }

    const totalSec = ((Date.now() - tStart) / 1000).toFixed(1);
    console.log(
      `[bake-v3] Complete in ${totalSec}s — baked=${bakedCount}, skipped=${skippedCount}, failed=${failedCount}`,
    );
  } finally {
    cleanup();
  }

  if (failedCount > 0 && bakedCount === 0 && skippedCount === 0) {
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error('[bake-v3:fatal]', err);
    process.exit(1);
  });
}
