#!/usr/bin/env node
/**
 * Curated Blizzard WoW 3D Plinth Extraction, Calibration, Thumbnailing & Cloudflare R2 Upload Pipeline.
 *
 * Extracts 29 visually-vetted AAA Blizzard M2 pedestals/daises/platforms directly from Blizzard CASC CDN,
 * measures exact center landing-plane height (`standTopY`) & radius so characters' feet rest flush at y = 0
 * (even when plinths have raised outer corner spikes or elven fins), renders 192x192 WebP gallery thumbnails,
 * and uploads both GLBs and thumbnails to Cloudflare R2 (`https://models.wowcosmos.com/plinths/...`).
 *
 * Usage:
 *   node scripts/extract-plinths.mjs --upload
 */

import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { initCASC, fetchCASC } from './blizzard-casc-cdn.mjs';
import { convertBossM2ToGlb } from './wow-m2-to-glb.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

const BUCKET = 'wowcosmos-models';
const BASE_URL = 'https://models.wowcosmos.com';
const OUT_DIR = path.join(REPO_ROOT, 'data', 'plinths');
const THUMB_DIR = path.join(OUT_DIR, 'thumbs');

export const CURATED_BLIZZARD_PLINTHS = [
  // Cosmic & Titan
  { id: 'titan-sanctuary', fid: 4322227, name: 'Titan Runic Dais', group: 'cosmic-titan', accent: '#efc98e', uplight: '#f6d48a', scaleBias: 1.08 },
  { id: 'titan-living-world', fid: 8119253, name: 'Titan Vault Pad', group: 'cosmic-titan', accent: '#60a5fa', uplight: '#60a5fa', scaleBias: 1.12 },
  { id: 'ulduar-arcane', fid: 252934, name: 'Ulduar Teleporter', group: 'cosmic-titan', accent: '#38bdf8', uplight: '#38bdf8', scaleBias: 1.08 },
  { id: 'titan-stone-dais', fid: 4663521, name: 'Uldaman Pedestal', group: 'cosmic-titan', accent: '#d9a44e', uplight: '#e2b568', scaleBias: 1.04 },

  // Fel, Shadow & Void
  { id: 'legion-fel', fid: 1263844, name: 'Burning Legion Fel', group: 'fel-void', accent: '#4ade80', uplight: '#34d399', scaleBias: 1.24 },
  { id: 'dreadscar-warlock', fid: 1309391, name: 'Dreadscar Rift', group: 'fel-void', accent: '#22c55e', uplight: '#4ade80', scaleBias: 1.15 },
  { id: 'karesh-void', fid: 6740246, name: "K'aresh Void Core", group: 'fel-void', accent: '#c084fc', uplight: '#c084fc', scaleBias: 1.12 },
  { id: 'nyalotha-black-empire', fid: 3054827, name: "Ny'alotha Obsidian", group: 'fel-void', accent: '#a855f7', uplight: '#9333ea', scaleBias: 1.10 },
  { id: 'ethereal-arcane', fid: 1664982, name: 'Ethereal Nexus', group: 'fel-void', accent: '#d8b4fe', uplight: '#c084fc', scaleBias: 1.15 },

  // Icecrown, Death & Shadowlands
  { id: 'icecrown-frost', fid: 1355143, name: 'Icecrown Runeforge', group: 'death-shadowlands', accent: '#38bdf8', uplight: '#38bdf8', scaleBias: 1.14 },
  { id: 'maw-domination', fid: 3618989, name: 'Maw Domination', group: 'death-shadowlands', accent: '#7dd3fc', uplight: '#60a5fa', scaleBias: 1.18 },
  { id: 'blood-sanctuary', fid: 1355144, name: 'Crimson Blood Forge', group: 'death-shadowlands', accent: '#f43f5e', uplight: '#fb7185', scaleBias: 1.14 },
  { id: 'plague-unholy', fid: 1355635, name: 'Plague Runeforge', group: 'death-shadowlands', accent: '#84cc16', uplight: '#a3e635', scaleBias: 1.14 },
  { id: 'revendreth-venthyr', fid: 3583268, name: 'Revendreth Gothic', group: 'death-shadowlands', accent: '#e11d48', uplight: '#f43f5e', scaleBias: 1.15 },
  { id: 'bastion-kyrian', fid: 3159129, name: 'Bastion Alabaster', group: 'death-shadowlands', accent: '#bae6fd', uplight: '#e0f2fe', scaleBias: 1.08 },
  { id: 'maldraxxus-necro', fid: 3695714, name: 'Maldraxxus Bone', group: 'death-shadowlands', accent: '#4ade80', uplight: '#86efac', scaleBias: 1.10 },

  // Flame & Dragon
  { id: 'dragon-valdrakken', fid: 4671487, name: 'Valdrakken Aspect', group: 'flame-dragon', accent: '#fbbf24', uplight: '#fde68a', scaleBias: 1.06 },
  { id: 'dragon-obsidian', fid: 4674688, name: 'Obsidian Citadel', group: 'flame-dragon', accent: '#f97316', uplight: '#fb923c', scaleBias: 1.08 },

  // Arcane, Light & Elven
  { id: 'suramar-nightborne', fid: 1408474, name: 'Suramar Arcane', group: 'arcane-elven', accent: '#818cf8', uplight: '#93c5fd', scaleBias: 1.25 },
  { id: 'nighthold-celestial', fid: 1386377, name: 'Nighthold Spire', group: 'arcane-elven', accent: '#67e8f9', uplight: '#a5f3fc', scaleBias: 1.24 },
  { id: 'arathi-sacred-flame', fid: 5154232, name: 'Sacred Flame Dais', group: 'arcane-elven', accent: '#f59e0b', uplight: '#fcd34d', scaleBias: 1.06 },
  { id: 'draenei-exodar', fid: 979285, name: 'Draenei Mosaic', group: 'arcane-elven', accent: '#a78bfa', uplight: '#c4b5fd', scaleBias: 1.08 },
  { id: 'ardenweald-dream', fid: 3510993, name: 'Ardenweald Dream', group: 'arcane-elven', accent: '#2dd4bf', uplight: '#5eead4', scaleBias: 1.12 },

  // Empires, Sea & Factions
  { id: 'nazjatar-naga', fid: 3004112, name: 'Nazjatar Abyssal', group: 'empires-factions', accent: '#22d3ee', uplight: '#38bdf8', scaleBias: 1.12 },
  { id: 'zandalari-sun', fid: 2438939, name: 'Zandalari Sun Disc', group: 'empires-factions', accent: '#eab308', uplight: '#facc15', scaleBias: 1.08 },
  { id: 'pandaria-mogu', fid: 796616, name: 'Pandaria Jade Disc', group: 'empires-factions', accent: '#14b8a6', uplight: '#2dd4bf', scaleBias: 1.08 },
  { id: 'earthen-khaz-algar', fid: 5408463, name: 'Khaz Algar Crystal', group: 'empires-factions', accent: '#38bdf8', uplight: '#7dd3fc', scaleBias: 1.16 },
  { id: 'alliance-bastion', fid: 315336, name: 'Alliance Bastion', group: 'empires-factions', accent: '#3b82f6', uplight: '#60a5fa', scaleBias: 1.08 },
  { id: 'horde-citadel', fid: 315338, name: 'Horde War Citadel', group: 'empires-factions', accent: '#ef4444', uplight: '#f87171', scaleBias: 1.18 },
];

// Fast R2 REST uploader (same auth strategy as extract-boss-models.mjs)
const r2Auth = { token: null, accountId: null, expiresAt: 0, ready: false };
const CACHED_WRANGLER_BIN = '/tmp/npm-cache-fix/_npx/32026684e21afda6/node_modules/wrangler/bin/wrangler.js';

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
    if (tok) return { token: tok, expiresAt: exp ? Date.parse(exp) : Date.now() + 1800_000 };
  }
  return null;
}

async function runWranglerCli(args) {
  if (fs.existsSync(CACHED_WRANGLER_BIN)) {
    return execFileAsync(process.execPath, [CACHED_WRANGLER_BIN, ...args], { maxBuffer: 8 * 1024 * 1024 });
  }
  return execFileAsync('npx', ['-y', 'wrangler', ...args], { maxBuffer: 8 * 1024 * 1024 });
}

async function ensureR2Auth(forceRefresh = false) {
  if (!forceRefresh && r2Auth.ready && r2Auth.token && Date.now() < r2Auth.expiresAt - 120_000) return true;
  let creds = readWranglerOAuthToken();
  if (!creds || Date.now() >= creds.expiresAt - 120_000 || forceRefresh) {
    try { await runWranglerCli(['whoami']); creds = readWranglerOAuthToken(); } catch {}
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
}

async function uploadToR2(objectKey, localPath, contentType, cacheControl = 'public, max-age=31536000, immutable') {
  const body = fs.readFileSync(localPath);
  const canRest = await ensureR2Auth();
  if (canRest) {
    const encodedKey = objectKey.split('/').map(encodeURIComponent).join('/');
    const url = `https://api.cloudflare.com/client/v4/accounts/${r2Auth.accountId}/r2/buckets/${encodeURIComponent(BUCKET)}/objects/${encodedKey}`;
    for (let attempt = 1; attempt <= 4; attempt++) {
      const res = await fetch(url, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${r2Auth.token}`,
          'Content-Type': contentType,
          'Cache-Control': cacheControl,
        },
        body,
      });
      if (res.status === 401 && attempt === 1) { await ensureR2Auth(true); continue; }
      if (res.ok) return;
      if (attempt === 4) throw new Error(`R2 PUT ${objectKey} HTTP ${res.status}`);
      await new Promise(r => setTimeout(r, 400 * attempt));
    }
    return;
  }
  await runWranglerCli(['r2', 'object', 'put', `${BUCKET}/${objectKey}`, '--file', localPath, '--content-type', contentType, '--cache-control', cacheControl, '--remote']);
}

async function extractAndMeasure(force = false) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(THUMB_DIR, { recursive: true });

  console.log(`Extracting ${CURATED_BLIZZARD_PLINTHS.length} curated Blizzard plinths...`);
  await initCASC();

  let cursor = 0;
  async function worker() {
    while (cursor < CURATED_BLIZZARD_PLINTHS.length) {
      const item = CURATED_BLIZZARD_PLINTHS[cursor++];
      const glbPath = path.join(OUT_DIR, `${item.id}.glb`);
      if (!force && fs.existsSync(glbPath) && fs.statSync(glbPath).size > 400) {
        console.log(`  CACHE ${item.id.padEnd(24)} (${(fs.statSync(glbPath).size / 1024).toFixed(0).padStart(4)} KB)`);
        continue;
      }
      const { glbBuffer } = await convertBossM2ToGlb({
        bossId: item.fid,
        bossName: item.name,
        m2FileDataId: item.fid,
        textureVariations: [],
        fetchCASC,
        maxTextureSize: 512,
        webpQuality: 86,
      });
      fs.writeFileSync(glbPath, glbBuffer);
      console.log(`  OK    ${item.id.padEnd(24)} (${(glbBuffer.length / 1024).toFixed(0).padStart(4)} KB)`);
    }
  }
  await Promise.all(Array.from({ length: 6 }, () => worker()));

  // Use headless Chrome + Three.js to measure exact inner-disc landing plane (standTopY)
  // AND render crisp 192x192 WebP thumbnails for every Blizzard plinth.
  const tileSize = 256;
  const calibration = {};
  const pngTiles = new Map();

  const html = `<!doctype html><html><body style="margin:0;background:transparent"><div id="stage"></div><script type="module">
import * as THREE from '/src/vendor/boss-3d-engine.min.js';
const ITEMS = ${JSON.stringify(CURATED_BLIZZARD_PLINTHS.map(p => ({ id: p.id, scaleBias: p.scaleBias })))};
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(${tileSize}, ${tileSize}, false);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 500);
scene.add(new THREE.AmbientLight(0x52586c, 1.2), new THREE.HemisphereLight(0xf6f8ff, 0x202230, 1.05));
const key = new THREE.DirectionalLight(0xfffaf0, 2.4); key.position.set(4.5, 7.5, 5.5); scene.add(key);
const fill = new THREE.DirectionalLight(0xb8d4ff, 0.95); fill.position.set(-5, 3, 3.5); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffe2b0, 0.85); rim.position.set(-2, 4, -5); scene.add(rim);

const loader = new THREE.GLTFLoader();
const outCal = {};

for (const item of ITEMS) {
  const gltf = await new Promise((res, rej) => loader.load('/__glb/' + item.id + '.glb', res, undefined, rej));
  const root = gltf.scene;
  scene.add(root);
  root.updateMatrixWorld(true);

  root.traverse(n => {
    if (!n.isMesh) return;
    for (const m of (Array.isArray(n.material) ? n.material : [n.material])) {
      if (!m) continue;
      if (m.userData?.m2Blend === 'add' || n.userData?.m2Blend === 'add') {
        m.transparent = true; m.depthWrite = false;
        m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation;
        m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor;
        m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
      }
      if (m.alphaTest > 0) m.side = THREE.DoubleSide;
    }
  });

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3(), center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Measure the true flat standing floor height inside the inner 38% horizontal radius
  // (ignoring decorative spikes/fins around the outer perimeter and additive FX planes).
  const horizRadius = Math.max(size.x, size.z) * 0.5 || 1;
  const innerLimit = horizRadius * 0.38;
  const innerYs = [];
  const v = new THREE.Vector3();
  root.traverse(n => {
    if (!n.isMesh || !n.geometry?.attributes?.position) return;
    const mats = Array.isArray(n.material) ? n.material : [n.material];
    if (mats.every(m => !m || m.userData?.m2Blend === 'add' || (m.transparent && m.depthWrite === false))) return;
    const pos = n.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(n.matrixWorld);
      const r = Math.hypot(v.x - center.x, v.z - center.z);
      if (r <= innerLimit) innerYs.push(v.y);
    }
  });
  let standTopY = box.max.y;
  if (innerYs.length >= 6) {
    innerYs.sort((a, b) => a - b);
    // 96th percentile of inner-disc vertices gives exact top face without stray floating particles
    standTopY = innerYs[Math.min(innerYs.length - 1, Math.floor(innerYs.length * 0.96))];
  }

  outCal[item.id] = {
    cx: +center.x.toFixed(4),
    cz: +center.z.toFixed(4),
    standTopY: +standTopY.toFixed(4),
    minY: +box.min.y.toFixed(4),
    maxY: +box.max.y.toFixed(4),
    radius: +horizRadius.toFixed(4),
    height: +size.y.toFixed(4),
  };

  // Frame cleanly for crisp 192x192 gallery thumbnail
  const normScale = 2.25 / (horizRadius * 2);
  root.scale.setScalar(normScale);
  root.position.set(-center.x * normScale, -standTopY * normScale, -center.z * normScale);
  root.updateMatrixWorld(true);

  const nBox = new THREE.Box3().setFromObject(root);
  const nSize = new THREE.Vector3(), nCenter = new THREE.Vector3();
  nBox.getSize(nSize); nBox.getCenter(nCenter);
  const rad = Math.max(nSize.length() * 0.5, 0.85);
  const dist = (rad / Math.sin((32 * Math.PI / 180) / 2)) * 0.92;
  const pitch = 32 * Math.PI / 180;
  const yaw = 26 * Math.PI / 180;
  camera.position.set(
    nCenter.x + Math.sin(yaw) * Math.cos(pitch) * dist,
    nCenter.y + Math.sin(pitch) * dist,
    nCenter.z + Math.cos(yaw) * Math.cos(pitch) * dist,
  );
  camera.lookAt(nCenter);
  renderer.render(scene, camera);

  const buf = await (await fetch(renderer.domElement.toDataURL('image/png'))).arrayBuffer();
  await fetch('/__thumb?id=' + encodeURIComponent(item.id), { method: 'POST', body: buf });

  scene.remove(root);
  root.traverse(o => {
    o.geometry?.dispose?.();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) { m.map?.dispose?.(); m.dispose?.(); }
  });
}

await fetch('/__done', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(outCal) });
</script></body></html>`;

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(html); return; }
    if (url.pathname.startsWith('/__glb/')) {
      res.writeHead(200, { 'Content-Type': 'model/gltf-binary' });
      fs.createReadStream(path.join(OUT_DIR, path.basename(url.pathname))).pipe(res);
      return;
    }
    if (url.pathname === '/__thumb') {
      const c = [];
      req.on('data', x => c.push(x));
      req.on('end', () => { pngTiles.set(url.searchParams.get('id'), Buffer.concat(c)); res.writeHead(200); res.end('ok'); });
      return;
    }
    if (url.pathname === '/__done') {
      const c = [];
      req.on('data', x => c.push(x));
      req.on('end', () => {
        Object.assign(calibration, JSON.parse(Buffer.concat(c).toString()));
        res.writeHead(200); res.end('ok');
        server.emit('done');
      });
      return;
    }
    const f = path.join(REPO_ROOT, url.pathname.replace(/^\/+/, ''));
    if (fs.existsSync(f)) { res.writeHead(200, { 'Content-Type': 'application/javascript' }); fs.createReadStream(f).pipe(res); return; }
    res.writeHead(404); res.end();
  });

  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const done = new Promise(r => server.once('done', r));
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless=new', '--no-sandbox', '--disable-gpu-sandbox', '--ignore-gpu-blocklist',
    '--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--window-size=320,320', `http://127.0.0.1:${server.address().port}/`,
  ], { stdio: 'ignore' });
  await done;
  chrome.kill('SIGTERM');
  server.close();

  // Convert PNG renders to crisp 192x192 WebP thumbnails
  for (const [id, pngBuf] of pngTiles.entries()) {
    const outThumb = path.join(THUMB_DIR, `${id}.webp`);
    await sharp(pngBuf)
      .resize(192, 192, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 86 })
      .toFile(outThumb);
  }

  fs.writeFileSync(path.join(OUT_DIR, 'calibration.json'), JSON.stringify(calibration, null, 2));
  console.log(`Calibrated & thumbnailed ${Object.keys(calibration).length} Blizzard plinths.`);
  return calibration;
}

async function uploadAll() {
  console.log(`Uploading ${CURATED_BLIZZARD_PLINTHS.length} plinth GLBs & thumbnails to R2 (${BUCKET})...`);
  const jobs = [];
  for (const item of CURATED_BLIZZARD_PLINTHS) {
    jobs.push({
      key: `plinths/${item.id}.glb`,
      localPath: path.join(OUT_DIR, `${item.id}.glb`),
      contentType: 'model/gltf-binary',
    });
    jobs.push({
      key: `plinths/thumbs/${item.id}.webp`,
      localPath: path.join(THUMB_DIR, `${item.id}.webp`),
      contentType: 'image/webp',
    });
  }
  let idx = 0;
  async function worker() {
    while (idx < jobs.length) {
      const job = jobs[idx++];
      await uploadToR2(job.key, job.localPath, job.contentType);
      console.log(`  R2 UP ${job.key}`);
    }
  }
  await Promise.all(Array.from({ length: 8 }, () => worker()));
  console.log('All plinths & thumbnails uploaded to R2!');
}

const args = new Set(process.argv.slice(2));
await extractAndMeasure(args.has('--force'));
if (args.has('--upload')) {
  await uploadAll();
}
