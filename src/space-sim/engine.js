// Great Dark Beyond — Main 3D Space Flight Simulator Engine
// Integrates Three.js + UnrealBloomPass, 6DOF quaternion flight, 3D interior cockpit,
// AAA combat & physical ship shattering, authentic WoW glTF animations, cosmic shaders,
// orbital scanning, 9s cinematic intro, warp jumps, and campaign mission progression.

import * as THREE from '../vendor/space-3d-engine.min.js';
import {
  EffectComposer,
  GLTFLoader,
  MeshoptDecoder,
  OutputPass,
  RenderPass,
  UnrealBloomPass,
} from '../vendor/space-3d-engine.min.js';
import {
  PLAYABLE_SHIPS,
  SIGHTINGS_STORAGE_KEY,
  STAR_SYSTEMS,
  getBodyById,
  getShipById,
  getSystemById,
} from './cosmos-data.js';
import { createFlightController, createGamepadController } from './flight-physics.js';
import {
  createEnginePlumeMaterial,
  createOrbitalScanWave,
  createShieldBubbleMaterial,
  createShipFlightVFX,
  createSpaceDustField,
  createSpaceSkybox,
  createStarLensFlare,
  createSunCoronaMaterial,
  createSunFlareMaterial,
  createWarpRingsSystem,
  createWarpTunnelVFX,
} from './shaders.js';
import { createSpaceAudio, INTRO_VOICEOVER } from './audio.js';
import {
  createCelestialBody3D,
  createCosmicAnomaly,
  createCosmicComet,
  createLeyLineGate,
} from './world-builders.js';
import { createCockpitAndCamera } from './cockpit.js';
import { createCombatSystem, createModelAnimController } from './combat.js';
import { getSectorThreat } from './sector-threat.js';
import { createProgressionManager } from './progression.js';
import { createMultiplayerManager } from './multiplayer.js';
import { getDailySortie, calculateSortieScore, getOrbitalDescentRoute } from './sortie.js';
import { createCampaignProgress, readActiveSortie, saveActiveSortie } from './session-state.js';
import { loadMoonSurface } from '../moon-surface.js';
import { loadOrbTexture } from '../orb-textures.js';
import { maskRegion } from '../region-mask.js';
import { clipRetailContinent } from '../retail-continent-coasts.js';
import { clipDraenorArtwork } from '../draenor-layout.js';
import { clipMapFragments } from '../worlds-fragments.js';

function loadHtmlImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function rgbSurfaceToTexture(THREE, surface) {
  if (!surface?.pixels) return null;
  const w = surface.mapWidth || 1536;
  const h = surface.mapHeight || Math.round(w / 2);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(w, h);
  const src = surface.pixels;
  const dst = imgData.data;
  for (let s = 0, d = 0; s < src.length; s += 3, d += 4) {
    dst[d] = src[s];
    dst[d + 1] = src[s + 1];
    dst[d + 2] = src[s + 2];
    dst[d + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

const atlasTextureCache = new Map();

function readAtlasDiscoveries() {
  try {
    const raw = window.localStorage?.getItem(SIGHTINGS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed?.found) ? parsed.found : []);
  } catch {
    return new Set();
  }
}

// Properly clone a glTF scene containing SkinnedMesh + Skeleton bones!
// Plain Object3D.clone(true) leaves SkinnedMesh.skeleton.bones pointing at the
// unparented source scene (which stays stuck at world origin 0,0,0!).
function cloneSkinnedScene(THREE, source) {
  const sourceLookup = new Map();
  const cloneLookup = new Map();
  const clone = source.clone(true);

  const parallelTraverse = (a, b) => {
    sourceLookup.set(b, a);
    cloneLookup.set(a, b);
    for (let i = 0; i < a.children.length; i++) {
      parallelTraverse(a.children[i], b.children[i]);
    }
  };
  parallelTraverse(source, clone);

  clone.traverse((node) => {
    if (!node.isSkinnedMesh) return;
    const srcMesh = sourceLookup.get(node);
    const srcSkel = srcMesh?.skeleton;
    if (!srcSkel) return;
    const clonedBones = srcSkel.bones.map((b) => cloneLookup.get(b) || b);
    const boneInverses = srcSkel.boneInverses.map((m) => m.clone());
    const SkeletonCtor = THREE.Skeleton || srcSkel.constructor;
    node.bind(new SkeletonCtor(clonedBones, boneInverses), srcMesh.bindMatrix.clone());
  });

  return clone;
}

function computeVisualBounds(THREE, root) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const meshBox = new THREE.Box3();
  let count = 0;
  root.traverse((child) => {
    if (!child.isMesh || !child.geometry) return;
    child.geometry.computeBoundingBox?.();
    if (!child.geometry.boundingBox) return;
    meshBox.copy(child.geometry.boundingBox).applyMatrix4(child.matrixWorld);
    if (!meshBox.isEmpty()) {
      box.union(meshBox);
      count++;
    }
  });
  if (count === 0) box.setFromObject(root);
  return box;
}

// Authentic Atlas Azeroth Globe Surface Compositor:
// Composites the exact real Blizzard continent adventure maps clipped cleanly via
// maskRegion & clipRetailContinent onto deep orbital Great Sea oceans + luminous Maelstrom!
function createAzerothSurfaceTexture(THREE) {
  if (atlasTextureCache.has('azeroth')) return atlasTextureCache.get('azeroth');

  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Deep orbital ocean base matching Atlas Great Sea
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0, '#c8e4f7');
  oceanGrad.addColorStop(0.08, '#1e588c');
  oceanGrad.addColorStop(0.24, '#0c386c');
  oceanGrad.addColorStop(0.5, '#082c5c');
  oceanGrad.addColorStop(0.76, '#0c386c');
  oceanGrad.addColorStop(0.92, '#1e5488');
  oceanGrad.addColorStop(1, '#b8dbf2');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle bathymetric ocean shelves & swirling currents
  for (let i = 0; i < 64; i++) {
    const cx = (Math.sin(i * 12.7) * 0.5 + 0.5) * w;
    const cy = 110 + (Math.cos(i * 7.3) * 0.5 + 0.5) * (h - 220);
    const rx = 65 + (i % 7) * 32;
    const ry = 32 + (i % 5) * 18;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    g.addColorStop(0, 'rgba(34, 136, 206, 0.22)');
    g.addColorStop(1, 'rgba(10, 44, 92, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (i % 4) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Exact Atlas projection helper: maps Retail Azeroth chart coordinates [0..1] into full equirectangular UV
  // matching src/sphere.js textureBounds [-413.417, -212.319, 2026.834, 1256.637] over the 1200x832 world chart!
  const chartToU = (cx) => 0.20397 + cx * 0.59206;
  const chartToV = (cy) => 0.16896 + cy * 0.66208;

  // Paint soft painterly swirling cyan-azure Maelstrom vortex + Burning Teldrassil & Silithus Wound glow
  function drawMaelstromAndPoles() {
    const mx = w * chartToU(0.455);
    const my = h * chartToV(0.485);
    const mGlow = ctx.createRadialGradient(mx, my, 2, mx, my, 56);
    mGlow.addColorStop(0, 'rgba(215, 250, 255, 0.78)');
    mGlow.addColorStop(0.24, 'rgba(62, 206, 245, 0.56)');
    mGlow.addColorStop(0.58, 'rgba(18, 118, 198, 0.24)');
    mGlow.addColorStop(1, 'rgba(10, 44, 92, 0)');
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(mx, my, 56, 0, Math.PI * 2);
    ctx.fill();

    // Soft translucent misty sea-foam spiral wisps
    ctx.save();
    for (let arm = 0; arm < 5; arm++) {
      for (let t = 0; t < 24; t++) {
        const frac = t / 23;
        const a = arm * ((Math.PI * 2) / 5) + frac * 3.8;
        const r = 4 + frac * 44;
        const px = mx + Math.cos(a) * r;
        const py = my + Math.sin(a) * r * 0.86;
        const puffR = 3 + frac * 9;
        const alpha = (1 - frac) * 0.24;
        const pg = ctx.createRadialGradient(px, py, 0, px, py, puffR);
        pg.addColorStop(0, `rgba(195, 246, 255, ${alpha.toFixed(3)})`);
        pg.addColorStop(1, 'rgba(56, 192, 240, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, puffR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Burning Teldrassil charred ember crown (Northern Kalimdor)
    const tx = w * 0.296;
    const ty = h * 0.398;
    const telGlow = ctx.createRadialGradient(tx, ty, 1, tx, ty, 22);
    telGlow.addColorStop(0, 'rgba(255, 195, 86, 0.92)');
    telGlow.addColorStop(0.32, 'rgba(255, 82, 20, 0.72)');
    telGlow.addColorStop(0.68, 'rgba(84, 24, 14, 0.38)');
    telGlow.addColorStop(1, 'rgba(40, 12, 8, 0)');
    ctx.fillStyle = telGlow;
    ctx.beginPath();
    ctx.arc(tx, ty, 22, 0, Math.PI * 2);
    ctx.fill();

    // Silithus Wound fiery magma crater (Southern Kalimdor)
    const sx = w * 0.292;
    const sy = h * 0.650;
    const silGlow = ctx.createRadialGradient(sx, sy, 1, sx, sy, 20);
    silGlow.addColorStop(0, 'rgba(255, 170, 72, 0.86)');
    silGlow.addColorStop(0.4, 'rgba(220, 56, 18, 0.56)');
    silGlow.addColorStop(1, 'rgba(80, 18, 8, 0)');
    ctx.fillStyle = silGlow;
    ctx.beginPath();
    ctx.arc(sx, sy, 20, 0, Math.PI * 2);
    ctx.fill();

    // Polar ice caps
    const northCap = ctx.createLinearGradient(0, 0, 0, 78);
    northCap.addColorStop(0, 'rgba(235, 246, 255, 0.92)');
    northCap.addColorStop(1, 'rgba(235, 246, 255, 0)');
    ctx.fillStyle = northCap;
    ctx.fillRect(0, 0, w, 78);

    const southCap = ctx.createLinearGradient(0, h, 0, h - 72);
    southCap.addColorStop(0, 'rgba(225, 240, 255, 0.86)');
    southCap.addColorStop(1, 'rgba(225, 240, 255, 0)');
    ctx.fillStyle = southCap;
    ctx.fillRect(0, h - 72, w, 72);
  }

  drawMaelstromAndPoles();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  atlasTextureCache.set('azeroth', tex);

  // Asynchronously composite ALL 9 REAL Blizzard Atlas continents at their exact canonical src/retail-maps.js proportions!
  const continentSpecs = [
    { id: 'kalimdor', url: '/src/adventure-kalimdor.webp', bounds: [0.050, 0.302, 0.292, 0.813], mode: 'mask' },
    { id: 'eastern-kingdoms', url: '/src/adventure-eastern-kingdoms-midnight.webp', bounds: [0.797, 0.302, 0.960, 0.788], mode: 'mask-ek' },
    { id: 'northrend', url: '/src/adventure-northrend.webp', bounds: [0.374, 0.030, 0.616, 0.285], mode: 'clip' },
    { id: 'pandaria', url: '/src/adventure-pandaria.webp', bounds: [0.381, 0.676, 0.585, 0.944], mode: 'clip' },
    { id: 'broken-isles', url: '/src/adventure-broken-isles.webp', bounds: [0.518, 0.297, 0.654, 0.527], mode: 'clip' },
    { id: 'kul-tiras', url: '/src/adventure-kul-tiras.webp', bounds: [0.646, 0.387, 0.773, 0.576], mode: 'clip' },
    { id: 'zandalar', url: '/src/adventure-zandalar.webp', bounds: [0.488, 0.539, 0.594, 0.717], mode: 'clip' },
    { id: 'dragon-isles', url: '/src/retail-world.webp', bounds: [0.670, 0.080, 0.837, 0.328], mode: 'world-crop' },
    { id: 'khaz-algar', url: '/src/retail-world.webp', bounds: [0.181, 0.760, 0.374, 0.930], mode: 'world-crop' },
  ];

  Promise.allSettled(
    continentSpecs.map(async (spec) => {
      const img = await loadHtmlImage(spec.url);
      let clipped;
      if (spec.mode === 'mask') {
        clipped = maskRegion(img, 'kalimdor', 'retail');
      } else if (spec.mode === 'mask-ek') {
        clipped = maskRegion(img, { id: 'eastern-kingdoms', midnightNorth: true }, 'retail');
      } else if (spec.mode === 'world-crop') {
        // Crop Dragon Isles & Khaz Algar cleanly from retail-world.webp with ocean keying + elliptical coastal fade
        const [bx0, by0, bx1, by1] = spec.bounds;
        const cw = Math.max(32, Math.round((bx1 - bx0) * img.naturalWidth));
        const ch = Math.max(32, Math.round((by1 - by0) * img.naturalHeight));
        const sub = document.createElement('canvas');
        sub.width = cw;
        sub.height = ch;
        const sctx = sub.getContext('2d');
        sctx.drawImage(img, bx0 * img.naturalWidth, by0 * img.naturalHeight, cw, ch, 0, 0, cw, ch);
        const idata = sctx.getImageData(0, 0, cw, ch);
        const px = idata.data;
        const halfW = cw * 0.5;
        const halfH = ch * 0.5;
        for (let y = 0; y < ch; y++) {
          const ny = (y - halfH) / halfH;
          for (let x = 0; x < cw; x++) {
            const nx = (x - halfW) / halfW;
            const i = (y * cw + x) * 4;
            const r = px[i], g = px[i + 1], b = px[i + 2];
            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            const sat = maxC - minC;
            const blueDom = b - Math.max(r, g);
            // Key out both deep-blue ocean and desaturated parchment-teal ocean border on retail-world.webp
            let alpha = 255;
            if (blueDom > 6 && b > 44) {
              alpha = Math.max(0, Math.min(255, Math.round((24 - blueDom) * 14)));
            } else if (b >= r - 6 && b >= g - 8 && sat < 34 && maxC > 55 && maxC < 195) {
              // Muted blue-grey sea / map parchment water
              alpha = Math.max(0, Math.min(255, Math.round((sat - 10) * 10)));
            }
            // Elliptical vignette so crop rectangle edges NEVER appear on the globe
            const dist = Math.hypot(nx, ny);
            const edgeFade = dist <= 0.68 ? 1 : Math.max(0, 1 - (dist - 0.68) / 0.30);
            px[i + 3] = Math.round(alpha * edgeFade);
          }
        }
        sctx.putImageData(idata, 0, 0);
        clipped = sub;
      } else {
        clipped = clipRetailContinent(img, spec.id);
      }
      return { spec, clipped };
    }),
  ).then((results) => {
    let drawn = 0;
    for (const res of results) {
      if (res.status !== 'fulfilled' || !res.value?.clipped) continue;
      const { spec, clipped } = res.value;
      const [x0, y0, x1, y1] = spec.bounds;
      const dx = chartToU(x0) * w;
      const dy = chartToV(y0) * h;
      const dw = (chartToU(x1) - chartToU(x0)) * w;
      const dh = (chartToV(y1) - chartToV(y0)) * h;

      // Subtle turquoise coastal shelf aura under each authentic Blizzard continent
      ctx.save();
      ctx.shadowColor = 'rgba(46, 198, 226, 0.55)';
      ctx.shadowBlur = 14;
      ctx.drawImage(clipped, dx, dy, dw, dh);
      ctx.restore();
      drawn++;
    }
    if (drawn > 0) {
      drawMaelstromAndPoles();
      tex.needsUpdate = true;
    }
  });

  return tex;
}

// Authentic Atlas clipped surface compositor for Draenor, Argus, and Outland
function createAtlasClippedWorldTexture(THREE, kind, imageUrl) {
  const cacheKey = `atlas-world-${kind}`;
  if (atlasTextureCache.has(cacheKey)) return atlasTextureCache.get(cacheKey);

  const w = 1536;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (kind === 'draenor') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#a8c8d4');
    g.addColorStop(0.14, '#1b4a5e');
    g.addColorStop(0.5, '#133a4c');
    g.addColorStop(0.86, '#1b4a5e');
    g.addColorStop(1, '#9abcc9');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (kind === 'argus') {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.6);
    g.addColorStop(0, '#1f2822');
    g.addColorStop(0.6, '#141a18');
    g.addColorStop(1, '#0b100e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else {
    // Outland deep Twisting Nether shattered base
    const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.6);
    g.addColorStop(0, '#2a1a3d');
    g.addColorStop(0.65, '#160d26');
    g.addColorStop(1, '#0b0614');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  atlasTextureCache.set(cacheKey, tex);

  loadHtmlImage(imageUrl)
    .then((img) => {
      let clipped = null;
      if (kind === 'draenor') {
        clipped = clipDraenorArtwork(img);
      } else if (kind === 'argus' || kind === 'outland') {
        clipped = clipMapFragments(img, kind);
      }
      if (!clipped) return;
      ctx.save();
      if (kind === 'draenor') {
        ctx.shadowColor = 'rgba(72, 186, 198, 0.45)';
        ctx.shadowBlur = 16;
        // Mirror continent cleanly on opposite hemisphere too so globe has balanced landmasses
        ctx.drawImage(clipped, w * 0.14, h * 0.08, w * 0.72, h * 0.84);
      } else {
        ctx.shadowColor = kind === 'argus' ? 'rgba(84, 255, 118, 0.42)' : 'rgba(176, 108, 255, 0.42)';
        ctx.shadowBlur = 14;
        ctx.drawImage(clipped, w * 0.08, h * 0.06, w * 0.84, h * 0.88);
      }
      ctx.restore();
      tex.needsUpdate = true;
    })
    .catch(() => {});

  return tex;
}

function buildFallbackPlayerShip(THREE, ship) {
  const group = new THREE.Group();
  const accent = new THREE.Color(ship.accentColor || '#ffdc7a');
  const sec = new THREE.Color(ship.secondaryColor || '#6be5ff');
  const isDark = ship.faction === 'legion' || ship.faction === 'illidari';

  const hullMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x1c222a : 0xe4dcc8,
    metalness: 0.78,
    roughness: 0.28,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.35,
    metalness: 0.85,
    roughness: 0.24,
  });
  const coreMat = new THREE.MeshBasicMaterial({ color: sec });

  const fuselage = new THREE.Mesh(new THREE.ConeGeometry(2.6, 15, 6), hullMat);
  fuselage.rotation.x = -Math.PI / 2;
  group.add(fuselage);

  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.7, 5.2), hullMat);
    wing.position.set(s * 4.4, -0.2, 1.8);
    wing.rotation.z = -s * 0.16;
    wing.rotation.y = s * 0.28;
    group.add(wing);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.22, 0.8), trimMat);
    trim.position.set(s * 4.4, 0.2, 0.4);
    trim.rotation.z = -s * 0.16;
    trim.rotation.y = s * 0.28;
    group.add(trim);
  }

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), coreMat);
  crystal.scale.set(0.8, 0.8, 1.9);
  crystal.position.set(0, 0.9, -1.2);
  group.add(crystal);

  group.scale.setScalar(0.56);
  return group;
}

// Monumental planetary world-scale factor so Azeroth, Argus, Outland, and Draenor feel truly colossal
// relative to player starships (~250-300x diameter-to-ship ratio).
const COSMOS_WORLD_SCALE = 1.65;

export function createSpaceSimEngine({ viewport, callbacks = {} } = {}) {
  const isCoarsePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  let quality = isCoarsePointer ? 'mobile' : 'high';
  let bloomEnabled = quality !== 'mobile';
  let invertPitch = false;
  let showFps = false;

  // Phase: 'loading' | 'menu' | 'cinematic' | 'playing' | 'warping' | 'gameover'
  let phase = 'loading';
  let paused = false;
  let disposed = false;

  // Core Three.js Renderer
  const renderer = new THREE.WebGLRenderer({
    antialias: quality !== 'mobile',
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  viewport.innerHTML = '';
  viewport.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(64, 1, 0.08, 120000);
  scene.add(camera);

  // EffectComposer + UnrealBloomPass + OutputPass
  let composer = null;
  let bloomPass = null;

  let adaptiveDprCap = quality === 'ultra' ? 2.0 : quality === 'high' ? 1.5 : 1.0;
  let currentDpr = Math.min(window.devicePixelRatio || 1, adaptiveDprCap);
  let lowFpsStreak = 0;
  let highFpsStreak = 0;

  function applyQuality(nextQuality) {
    quality = nextQuality || 'high';
    adaptiveDprCap = quality === 'ultra' ? 2.0 : quality === 'high' ? 1.5 : 1.0;
    currentDpr = Math.min(window.devicePixelRatio || 1, adaptiveDprCap);
    lowFpsStreak = 0;
    highFpsStreak = 0;
    renderer.setPixelRatio(currentDpr);
    bloomEnabled = quality !== 'mobile';
    if (bloomPass) {
      bloomPass.strength = quality === 'ultra' ? 0.46 : 0.40;
      bloomPass.radius = 0.30;
      bloomPass.threshold = 0.85;
    }
    resize();
  }

  function initPostProcessing() {
    const w = Math.max(1, viewport.clientWidth || window.innerWidth);
    const h = Math.max(1, viewport.clientHeight || window.innerHeight);
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.42, 0.30, 0.85);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  }

  function resize() {
    const w = Math.max(1, viewport.clientWidth || window.innerWidth);
    const h = Math.max(1, viewport.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (composer) {
      composer.setSize(w, h);
    }
    if (bloomPass) {
      bloomPass.resolution.set(w, h);
    }
  }

  initPostProcessing();
  applyQuality(quality);
  window.addEventListener('resize', resize);

  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    paused = true;
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    paused = false;
  });

  // Loaders
  const gltfLoader = new GLTFLoader();
  gltfLoader.setCrossOrigin('anonymous');
  if (MeshoptDecoder) {
    gltfLoader.setMeshoptDecoder(MeshoptDecoder);
  }
  const meshoptReady = MeshoptDecoder?.ready ? Promise.resolve(MeshoptDecoder.ready).catch(() => {}) : Promise.resolve();
  const texLoader = new THREE.TextureLoader();

  // Global Orbital Lighting (bright NASA-cinema sun illumination + cool cosmic fill)
  const hemiLight = new THREE.HemisphereLight(0xb8d8ff, 0x1c2542, 0.95);
  scene.add(hemiLight);
  const sunLight = new THREE.DirectionalLight(0xfff4d6, 3.0);
  sunLight.position.set(11200, 4200, 12600);
  scene.add(sunLight);
  const rimLight = new THREE.DirectionalLight(0x6ecbff, 1.05);
  rimLight.position.set(-900, 320, -1150);
  scene.add(rimLight);

  // Audio System
  const audio = createSpaceAudio();

  // Skybox, Warp Rings, AAA Volumetric Warp Tunnel & Orbital Scan Wave
  const skybox = createSpaceSkybox(THREE, 'azeroth');
  scene.add(skybox.mesh);

  const warpRings = createWarpRingsSystem(THREE);
  scene.add(warpRings.group);

  const warpTunnel = createWarpTunnelVFX(THREE);
  scene.add(warpTunnel.group);

  const scanWave = createOrbitalScanWave(THREE);
  scene.add(scanWave.mesh);

  const spaceDust = createSpaceDustField(THREE, quality === 'mobile' ? 320 : 720);
  scene.add(spaceDust.group);

  // Cockpit & Camera Rig
  const cockpit = createCockpitAndCamera({ THREE, scene, camera });

  // Atlas Celestial Sightings discovery set
  const atlasDiscoveries = readAtlasDiscoveries();

  // Persistent Warcraft Pilot Progression, Talents & Upgrade Forge
  const progression = createProgressionManager();
  const gamepad = createGamepadController({ deadzone: 0.12 });

  function resolveAudioArchetype(ship) {
    const id = ship?.id || '';
    if (id === 'the-skybreaker' || id === 'orgrims-hammer') return 'gunship';
    if (id === 'the-exodar' || id === 'the-genedar' || id === 'tempest-keep') return 'naaru';
    if (id === 'the-fel-hammer' || id === 'immortal-squadron-fighter' || id === 'legion-destroyer') return 'legion';
    if (id === 'the-vindicaar' || id === 'the-xenedar' || id === 'micronax') return 'draenei';
    const fac = ship?.faction || '';
    if (fac === 'alliance' || fac === 'horde') return 'gunship';
    if (fac === 'naaru') return 'naaru';
    if (fac === 'legion' || fac === 'illidari') return 'legion';
    return 'draenei';
  }

  function getWarpThemeColors(sys, ship) {
    const theme = sys?.skyboxTheme || '';
    if (theme === 'argus' || theme === 'mardum' || theme === 'nathrezim') {
      return ['#3eff78', '#22d0b4'];
    }
    if (theme === 'void' || theme === 'karesh') {
      return ['#a65cff', '#48c8ff'];
    }
    if (theme === 'outland') {
      return ['#c872ff', '#ff9848'];
    }
    if (theme === 'draenor') {
      return ['#ff9c4a', '#52d6ff'];
    }
    return [
      ship?.accentColor || sys?.sun?.color || '#ffd872',
      ship?.secondaryColor || sys?.bodies?.[0]?.atmosphereColor || '#48d8ff',
    ];
  }

  // Player Ship State
  let selectedShip = PLAYABLE_SHIPS[0];
  let effectiveMaxHull = selectedShip.maxHull;
  let effectiveMaxShield = selectedShip.maxShield;
  let playerHull = effectiveMaxHull;
  let playerShield = effectiveMaxShield;
  let shieldRegenDelay = 0;
  let bastionCooldown = 0;
  let blinkEvasionTimer = 0;
  let weaponHeat = 0;
  let primaryCooldown = 0;
  let missileCooldown = 0;
  let ultCooldown = 0;
  let score = 0;
  let kills = 0;
  let prevBoosting = false;
  let collisionFeedbackCd = 0;
  let missileLockProgress = 0;
  let missileLockTargetId = null;
  let externalLaunchRequested = false;
  let lowOrbitState = {
    active: false,
    body: null,
    altitudeKm: 999,
    intensity: 0,
    color: '#48c2ff',
    isSun: false,
    descentRoute: null,
  };
  let orbitalDescentState = null;
  let orbitalAscentState = null;
  let orbitalAscentGrace = 0;

  // Photo Mode Free-Orbit State
  const photoMode = {
    active: false,
    yaw: 0.55,
    pitch: 0.16,
    distance: 15,
    roll: 0,
    fov: 54,
    bloomScale: 1.0,
    hideHud: false,
  };

  // Daily Cosmic Sortie State
  let sortieSession = null;
  const sortieInProgress = () => Boolean(sortieSession && !sortieSession.completed);
  const inSortieSector = (systemId = currentSystem.id) => sortieInProgress() && sortieSession.spec.systemId === systemId;
  function saveSortieCheckpoint() {
    if (sortieInProgress()) saveActiveSortie(sortieSession);
  }
  window.addEventListener('pagehide', saveSortieCheckpoint);

  const flight = createFlightController(THREE, selectedShip);

  function computeEffectiveShipConfig(ship) {
    const mods = progression.getModifiers();
    effectiveMaxHull = Math.round((ship.maxHull || 1000) * mods.maxHull);
    effectiveMaxShield = Math.round((ship.maxShield || 1000) * mods.maxShield);
    return {
      ...ship,
      maxSpeed: (ship.maxSpeed || 290) * mods.maxSpeed,
      boostSpeed: (ship.boostSpeed || 540) * mods.boostSpeed,
      turnRate: (ship.turnRate || 1.85) * mods.turnRate,
      maxHull: effectiveMaxHull,
      maxShield: effectiveMaxShield,
    };
  }

  function applyShipProgressionStats({ preserveRatios = true } = {}) {
    const hullRatio = effectiveMaxHull > 0 ? playerHull / effectiveMaxHull : 1;
    const shieldRatio = effectiveMaxShield > 0 ? playerShield / effectiveMaxShield : 1;
    const tuned = computeEffectiveShipConfig(selectedShip);
    flight.setShip(tuned);
    if (preserveRatios) {
      playerHull = Math.min(effectiveMaxHull, Math.max(1, Math.round(effectiveMaxHull * hullRatio)));
      playerShield = Math.min(effectiveMaxShield, Math.round(effectiveMaxShield * shieldRatio));
    } else {
      playerHull = effectiveMaxHull;
      playerShield = effectiveMaxShield;
    }
    callbacks.onProgressionChange?.(progression.getState());
  }

  progression.subscribe((st) => {
    applyShipProgressionStats({ preserveRatios: true });
    callbacks.onProgressionChange?.(st);
  });

  function grantPilotReward({ xp = 0, shards = 0, reason = '', stat = null }) {
    const res = progression.awardReward({ xp, shards, reason, stat });
    callbacks.onProgressionChange?.(res.state);
    if (res.leveledUp) {
      audio.playDiscoveryChime();
      callbacks.onBanner?.(
        `LEVEL ${res.newLevel} REACHED · ${res.rankTitle.toUpperCase()}`,
        `+${res.gainedTalentPoints} Talent Point · +${res.gainedShards} Astral Shards [K]`,
        4400,
      );
      callbacks.onLevelUp?.(res);
    }
    return res;
  }

  function applyPlayerDamage(rawAmount, { isCollision = false, fromCombat = false } = {}) {
    if (phase !== 'playing' || photoMode.active || orbitalDescentState) {
      return { shieldBroken: false, hullDamaged: false };
    }
    const mods = progression.getModifiers();
    const pwr = flight.getPowerState();
    const resistBoost = 1 + (pwr.multipliers.shdResist - 1) * mods.powerTriangleBoost;
    let amount = rawAmount / Math.max(0.75, resistBoost);
    if (blinkEvasionTimer > 0 && !isCollision) {
      amount *= 0.4;
    }

    shieldRegenDelay = 3.2 * mods.shieldRegenDelay;
    const hadShield = playerShield > 0;
    let rem = amount;
    if (playerShield > 0) {
      const abs = Math.min(playerShield, rem);
      playerShield -= abs;
      rem -= abs;
      playerShieldHit = 1.0;
      if (playerShieldMat?.uniforms?.uHitTime) {
        playerShieldMat.uniforms.uHitTime.value = 0;
      }
      audio.playShieldHit();
    }
    const hullDamaged = rem > 0;
    const shieldBroken = hullDamaged || (hadShield && playerShield <= 0);
    if (hullDamaged) {
      playerHull = Math.max(0, playerHull - rem);
      audio.playHullHit();
    }
    if (!fromCombat) {
      cockpit.triggerDamage?.(hullDamaged ? 1.0 : 0.65, !shieldBroken);
    }
    gamepad.pulseRumble(hullDamaged ? 0.55 : 0.25, hullDamaged ? 0.8 : 0.35, 160);
    callbacks.onDamageFeedback?.();

    if (playerHull <= 0 && mods.hasLightsBastion && bastionCooldown <= 0) {
      bastionCooldown = 60;
      playerHull = Math.max(60, Math.round(effectiveMaxHull * 0.15));
      playerShield = Math.round(effectiveMaxShield * 0.45);
      playerShieldHit = 1.0;
      audio.playDiscoveryChime();
      callbacks.onBanner?.("LIGHT'S BASTION ACTIVATED", 'Emergency 45% Naaru Aegis Restored!', 3400);
      return { shieldBroken, hullDamaged };
    }

    if (playerHull <= 0) {
      playerAnimController?.playOneShot('Death', { holdEnd: true });
      combat.spawnExplosion({
        position: flight.state.position.clone(),
        scale: 1.8,
        isCapital: false,
        debrisCount: 16,
        playerPos: flight.state.position,
      });
      setPhase('gameover');
    }
    return { shieldBroken, hullDamaged };
  }

  // Player 3D Vessel Hierarchy
  const playerRoot = new THREE.Group();
  playerRoot.name = 'PlayerStarship';
  scene.add(playerRoot);

  const playerVisualHolder = new THREE.Group();
  playerRoot.add(playerVisualHolder);

  // 3-point hero ship lighting (warm key + cool sapphire rim + rear chase fill) so armor reads vividly in ALL 12 sectors!
  const shipHeroLight = new THREE.PointLight(0xfff4dc, 3.8, 72, 1.15);
  shipHeroLight.position.set(10, 10, 14);
  playerRoot.add(shipHeroLight);
  const shipChaseFill = new THREE.PointLight(0xdceeff, 2.4, 68, 1.15);
  shipChaseFill.position.set(-8, 7, 13);
  playerRoot.add(shipChaseFill);
  const shipRimLight = new THREE.PointLight(0x74d4ff, 2.5, 64, 1.2);
  shipRimLight.position.set(-11, 5, -11);
  playerRoot.add(shipRimLight);

  const playerPlumesGroup = new THREE.Group();
  playerRoot.add(playerPlumesGroup);
  let playerPlumeMaterials = [];
  let playerPlumeMeshes = [];
  let playerWingOffsets = [[-3.6, -0.2, 2.8], [3.6, -0.2, 2.8]];
  let playerAnimController = null;
  let playerShieldMat = createShieldBubbleMaterial(THREE, selectedShip.secondaryColor || '#6be5ff');
  const playerShieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(11.5, 24, 18),
    playerShieldMat,
  );
  playerRoot.add(playerShieldMesh);
  let playerShieldHit = 0;

  // Ship Flight VFX (Wingtip Contrail Ribbons + Mach Boost Shock-Cone)
  const shipFlightVFX = createShipFlightVFX(
    THREE,
    selectedShip.accentColor || '#ffdc7a',
    selectedShip.secondaryColor || '#6be5ff',
  );
  scene.add(shipFlightVFX.trailGroup);
  playerRoot.add(shipFlightVFX.coneMesh);

  // Hangar preview orbit state + Golden Holographic Deck Plinth Ring (exterior showcase only)
  let hangarYaw = 0.62;
  let hangarPitch = 0.18;
  let hangarDist = 11.5;
  let hangarDragging = false;
  let hangarCockpitPreview = false;
  let prePreviewCameraMode = 'third';
  let hangarPlinthDropY = 3.2;

  const hangarPlinthGroup = new THREE.Group();
  hangarPlinthGroup.name = 'HangarDeckPlinth';
  const plinthOuterGeo = new THREE.RingGeometry(5.8, 6.25, 64);
  plinthOuterGeo.rotateX(-Math.PI / 2);
  const plinthOuterMat = new THREE.MeshBasicMaterial({
    color: 0xffd978,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const plinthOuterRing = new THREE.Mesh(plinthOuterGeo, plinthOuterMat);
  hangarPlinthGroup.add(plinthOuterRing);

  const plinthInnerGeo = new THREE.TorusGeometry(4.4, 0.065, 8, 56);
  plinthInnerGeo.rotateX(Math.PI / 2);
  const plinthInnerMat = new THREE.MeshBasicMaterial({
    color: 0x6ee8ff,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const plinthInnerRing = new THREE.Mesh(plinthInnerGeo, plinthInnerMat);
  plinthInnerRing.position.y = 0.08;
  hangarPlinthGroup.add(plinthInnerRing);

  const plinthDiscGeo = new THREE.CircleGeometry(5.7, 48);
  plinthDiscGeo.rotateX(-Math.PI / 2);
  const plinthDiscMat = new THREE.MeshBasicMaterial({
    color: 0xffcb62,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const plinthDisc = new THREE.Mesh(plinthDiscGeo, plinthDiscMat);
  plinthDisc.position.y = -0.02;
  hangarPlinthGroup.add(plinthDisc);

  const plinthTickGeo = new THREE.BoxGeometry(0.95, 0.04, 0.14);
  const plinthTickMat = new THREE.MeshBasicMaterial({
    color: 0xffe49a,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const tick = new THREE.Mesh(plinthTickGeo, plinthTickMat);
    tick.position.set(Math.cos(a) * 6.55, 0.02, Math.sin(a) * 6.55);
    tick.rotation.y = -a;
    plinthOuterRing.add(tick);
  }
  scene.add(hangarPlinthGroup);

  // Star System State
  let currentSystem = STAR_SYSTEMS[0];
  const systemGroup = new THREE.Group();
  scene.add(systemGroup);
  let activeBodies = [];
  let activeSun = null;
  let activeStarLensFlare = null;
  let activeAsteroids = [];
  let activeAnomalies = [];
  let activeLeyGates = [];
  let activeComets = [];
  const campaign = createCampaignProgress();
  const { chartedSystems, scannedBodies, collectedRelics: collectedAnomalies } = campaign;

  // Zero-allocation scratch vectors & quaternions for hot-loop math
  const _threatLocalDir = new THREE.Vector3();
  const _invPlayerQuat = new THREE.Quaternion();
  const _flareToSun = new THREE.Vector3();
  const _flareToBody = new THREE.Vector3();
  const _hangarLookMat = new THREE.Matrix4();
  const _hangarPreviewQuat = new THREE.Quaternion();
  const _hangarUp = new THREE.Vector3(0, 1, 0);
  const _hangarLookTarget = new THREE.Vector3();
  const _diveQuat = new THREE.Quaternion();
  const _diveMat = new THREE.Matrix4();

  // Combat System
  const combat = createCombatSystem({
    THREE,
    scene,
    audio,
    loader: gltfLoader,
    onCameraTrauma(amount) {
      cockpit.addTrauma(amount);
    },
    onExplosionFlash(colorHex, intensity) {
      cockpit.triggerExplosionFlash(colorHex, intensity);
    },
    onHitmarker(info) {
      audio.playHitmarker?.(info?.kind || 'hull');
      callbacks.onHitmarker?.(info);
    },
    onIncomingThreat(info) {
      let azimuthRad = 0;
      if (info?.worldPos) {
        _threatLocalDir.copy(info.worldPos).sub(flight.state.position);
        _invPlayerQuat.copy(flight.state.quaternion).invert();
        _threatLocalDir.applyQuaternion(_invPlayerQuat);
        azimuthRad = Math.atan2(_threatLocalDir.x, -_threatLocalDir.z);
      }
      callbacks.onIncomingThreat?.({ ...info, azimuthRad });
      cockpit.triggerDamage?.(Math.min(1, (info?.damage || 25) / 160), !info?.shieldBroken);
    },
    onWingmanChatter(msg) {
      callbacks.onWingmanChatter?.(msg);
    },
    onEnemyDestroyed(enemy) {
      kills += 1;
      score += enemy.score || 150;
      if (inSortieSector()) {
        sortieSession.kills += 1;
        if (enemy.isBoss) sortieSession.bossDefeated = true;
        checkSortieCompletion();
      }
      if (!enemy.isBoss) {
        grantPilotReward({ xp: 90, shards: 45, reason: `Destroyed ${enemy.name || 'Hostile'}`, stat: 'kill' });
      }
      const m = getCurrentMission();
      if (m && (!m.systemId || m.systemId === currentSystem.id)) {
        if (m.objectiveType === 'destroy-enemies') {
          advanceMission(1);
        } else if (m.objectiveType === 'destroy-flagship' && enemy.isBoss) {
          advanceMission(1);
        }
      }
    },
    onBossEvent(eventType, boss, sub) {
      if (eventType === 'boss-spawned') {
        callbacks.onBanner?.('CAPITAL DREADNOUGHT DETECTED', `${boss.bossName} · ${boss.bossTitle}`, 3800);
      } else if (eventType === 'subsystem-destroyed' && sub) {
        score += 450;
        grantPilotReward({ xp: 220, shards: 150, reason: `${sub.name} Destroyed` });
        gamepad.pulseRumble(0.45, 0.7, 220);
        callbacks.onBanner?.('SUB-SYSTEM DESTROYED', `${sub.name} Neutralized (+450 PTS)`, 2800);
      } else if (eventType === 'phase2') {
        gamepad.pulseRumble(0.6, 0.9, 320);
        callbacks.onBanner?.('BOSS SHIELDS COLLAPSED', `${boss.bossName} Core Exposed!`, 3400);
      } else if (eventType === 'phase3') {
        callbacks.onBanner?.('REACTOR MELTDOWN', `${boss.bossName} Integrity Critical!`, 3000);
      } else if (eventType === 'boss-defeated') {
        score += 2500;
        grantPilotReward({ xp: 850, shards: 600, reason: `Defeated ${boss.bossName}`, stat: 'boss' });
        gamepad.pulseRumble(0.75, 1.0, 420);
        callbacks.onBanner?.('CAPITAL BOSS DESTROYED', `${boss.bossName} Vanquished! (+2,500 PTS · +600 SHARDS)`, 4600);
        callbacks.onBossDefeated?.({
          bossType: boss?.bossType || 'capital-boss',
          systemId: currentSystem.id,
          bossName: boss?.bossName || 'Capital Dreadnought',
        });
      }
    },
    onPlayerDamaged(amount) {
      return applyPlayerDamage(amount, { fromCombat: true });
    },
  });

  // Online Warcraft Space Dogfighting Multiplayer Manager
  const multiplayer = createMultiplayerManager({
    THREE,
    scene,
    combat,
    audio,
    onStateChange(mpState) {
      callbacks.onMultiplayerChange?.(mpState);
    },
    onKillFeed(ev) {
      callbacks.onKillFeed?.(ev);
      if (ev?.isLocalKiller) {
        score += 250;
        grantPilotReward({ xp: 250, shards: 200, reason: `Arena Takedown: ${ev.victimName}`, stat: 'mpKill' });
      }
    },
    onHitByPlayer(ev) {
      applyPlayerDamage(ev?.damage || 28);
    },
    onEmote(ev) {
      callbacks.onKillFeed?.({
        type: 'emote',
        text: `${ev.callsign}: "${ev.text}"`,
      });
    },
  });

  // ── DAILY COSMIC SORTIE RUNNER ────────────────────────────────────────
  function checkSortieCompletion() {
    if (!sortieSession || sortieSession.completed) return;
    const s = sortieSession.spec;
    const scanOk = sortieSession.scannedTarget;
    const relicsOk = sortieSession.relicIds.size >= (s.relicTarget || 2);
    const combatOk = sortieSession.bossDefeated || sortieSession.kills >= (s.killTarget || 6);
    if (scanOk && relicsOk && combatOk) {
      sortieSession.completed = true;
      const elapsedSec = Math.max(1, (Date.now() - sortieSession.startedAt) / 1000);
      const result = calculateSortieScore({
        elapsedSec,
        parTimeSec: s.parTimeSec,
        kills: sortieSession.kills,
        bossDefeated: sortieSession.bossDefeated,
        scanned: sortieSession.scannedTarget ? 1 : 0,
        relics: sortieSession.relicIds.size,
        hullPct: effectiveMaxHull > 0 ? playerHull / effectiveMaxHull : 1,
      });
      sortieSession.elapsedSec = elapsedSec;
      sortieSession.result = result;
      score += result.total;
      grantPilotReward({ xp: 600, shards: 450, reason: `Daily Sortie Complete: ${s.title}` });
      audio.playDiscoveryChime();
      callbacks.onBanner?.('DAILY COSMIC SORTIE COMPLETE', `${result.total.toLocaleString()} PTS · ${result.rankTitle}`, 4500);
      callbacks.onSortieComplete?.({
        sortie: s,
        elapsedSec,
        kills: sortieSession.kills,
        bossDefeated: sortieSession.bossDefeated,
        relics: sortieSession.relicIds.size,
        result,
        shipId: selectedShip.id,
      });
    }
    saveActiveSortie(sortieSession);
  }

  function spawnAlliedWingmen() {
    if (multiplayer.getState().active) return;
    combat.spawnWingmen?.(
      flight.state.position,
      flight.state.quaternion,
      selectedShip.faction || 'lightforged',
    );
  }

  function exitHangarPreviewIfNeeded() {
    if (!hangarCockpitPreview) return;
    hangarCockpitPreview = false;
    cockpit.setHangarPreview?.(false);
    cockpit.setMode('third');
    audio.setCameraMode?.('third');
    playerRoot.visible = true;
    callbacks.onHangarPreviewChange?.(false);
  }

  function setHangarCockpitPreview(enabled) {
    const next = Boolean(enabled);
    if (next === hangarCockpitPreview) return hangarCockpitPreview;
    hangarCockpitPreview = next;
    if (phase === 'menu' || phase === 'loading') {
      if (hangarCockpitPreview) {
        prePreviewCameraMode = cockpit.mode;
        cockpit.setMode('first');
        cockpit.setHangarPreview?.(true);
        audio.setCameraMode?.('first');
        playerRoot.visible = false;
        hangarPlinthGroup.visible = false;
      } else {
        cockpit.setHangarPreview?.(false);
        cockpit.setMode('third');
        audio.setCameraMode?.('third');
        playerRoot.visible = true;
        hangarPlinthGroup.visible = true;
      }
    } else {
      hangarCockpitPreview = false;
      cockpit.setHangarPreview?.(false);
    }
    callbacks.onHangarPreviewChange?.(hangarCockpitPreview);
    return hangarCockpitPreview;
  }

  function resetPlayerForLaunch() {
    playerHull = effectiveMaxHull;
    playerShield = effectiveMaxShield;
    shieldRegenDelay = bastionCooldown = blinkEvasionTimer = 0;
    weaponHeat = primaryCooldown = missileCooldown = ultCooldown = 0;
    missileLockProgress = 0;
    missileLockTargetId = null;
    playerAnimController?.playStand();
  }

  function startDailySortie(customDate) {
    const saved = customDate ? null : getResumableSortie();
    if (saved && saved === sortieSession && currentSystem.id === saved.spec.systemId && phase === 'playing') {
      return saved.spec;
    }
    externalLaunchRequested = true;
    exitHangarPreviewIfNeeded();
    const spec = saved?.spec || getDailySortie(customDate);
    multiplayer.leaveRoom();
    audio.unlock();
    sortieSession = saved || {
      spec,
      startedAt: Date.now(),
      shipId: selectedShip.id,
      kills: 0,
      relicIds: new Set(),
      scannedTarget: false,
      bossDefeated: false,
      completed: false,
      elapsedSec: 0,
      result: null,
    };
    if (saved?.shipId && saved.shipId !== selectedShip.id) {
      selectShip(saved.shipId).catch(callbacks.onLaunchFailure);
    }
    saveActiveSortie(sortieSession);
    loadSystem(spec.systemId, { spawnEnemies: true, focusBodyId: spec.targetBodyId, spawnBoss: true, spawnWingmen: true });
    resetPlayerForLaunch();
    cockpit.snapToShip(flight.state.position, flight.state.quaternion);
    shipFlightVFX.reset();
    setPhase('playing');
    callbacks.onBanner?.(`DAILY SORTIE #${spec.sortieNumber}`, `${spec.title} · Par ${spec.parTimeSec}s`, 4000);
    return spec;
  }

  function getResumableSortie() {
    return sortieInProgress() ? sortieSession : readActiveSortie();
  }

  // ── MISSION ENGINE ────────────────────────────────────────────────────
  function getCurrentMission() {
    return campaign.mission;
  }

  function advanceMission(delta = 1) {
    if (multiplayer.getState().active) return;
    let completed = campaign.advance(delta);
    if (completed) {
      audio.playDiscoveryChime();
      score += 500;
      if (getCurrentMission()?.objectiveType === 'collect-anomalies' && collectedAnomalies.size) {
        const relicMission = campaign.advance(collectedAnomalies.size);
        if (relicMission) {
          completed = relicMission;
          score += 500;
        }
      }
      callbacks.onBanner?.('DIRECTIVE COMPLETE', completed.title);
      const next = getCurrentMission();
      if (next) {
        setTimeout(() => {
          callbacks.onBanner?.(`NEXT DIRECTIVE · ${next.commander.toUpperCase()}`, next.title);
        }, 2400);
        // Spawn mission enemies if needed right in the player's sector
        if (next.objectiveType === 'destroy-enemies' && combat.enemies.filter(e => e.alive).length < 3) {
          const fwd = flight.getForward();
          combat.spawnWave({
            center: flight.state.position.clone().addScaledVector(fwd, 320),
            count: 3,
            includeCorvette: true,
          });
        }
      }
    }
  }

  // ── PLAYER SHIP LOADER + THRUSTER PLUMES + GLTF ANIMATIONS ────────────
  const playerModelCache = new Map();

  function rebuildPlayerPlumes(ship, normBox = null) {
    while (playerPlumesGroup.children.length) {
      const c = playerPlumesGroup.children.pop();
      c.geometry?.dispose?.();
      c.material?.dispose?.();
    }
    playerPlumeMaterials = [];
    playerPlumeMeshes = [];

    // Compute stern exhaust nozzles & wingtip contrail anchors strictly from the actual normalized hull bounding box!
    let offsets;
    let plumeRadius = 0.44;
    let plumeLength = 3.2;
    if (normBox && !normBox.isEmpty()) {
      const size = new THREE.Vector3();
      normBox.getSize(size);
      const sternZ = normBox.max.z * 0.88;
      const spreadX = Math.max(0.55, Math.min(size.x * 0.21, 2.2));
      const midY = (normBox.min.y + normBox.max.y) * 0.5;
      plumeRadius = Math.max(0.26, Math.min(0.76, size.y * 0.17));
      plumeLength = Math.max(2.2, Math.min(5.2, size.z * 0.34));
      offsets = [
        [-spreadX, midY, sternZ],
        [spreadX, midY, sternZ],
      ];
      if ((ship.engineOffsets?.length || 0) >= 3) {
        offsets.push([0, midY + size.y * 0.06, sternZ + 0.22]);
      }
      const wingX = Math.max(1.8, Math.min(size.x * 0.46, 6.2));
      const wingZ = sternZ * 0.72;
      playerWingOffsets = [
        [-wingX, midY - size.y * 0.05, wingZ],
        [wingX, midY - size.y * 0.05, wingZ],
      ];
      hangarPlinthDropY = Math.max(2.1, size.y * 0.58 + 1.15);
    } else {
      offsets = [[-0.95, 0, 3.2], [0.95, 0, 3.2]];
      playerWingOffsets = [[-3.6, -0.2, 2.8], [3.6, -0.2, 2.8]];
      hangarPlinthDropY = 3.2;
    }

    const plumeGeo = new THREE.ConeGeometry(plumeRadius, plumeLength, 12, 1, true);
    plumeGeo.rotateX(Math.PI / 2);
    plumeGeo.translate(0, 0, plumeLength * 0.5);

    for (const [x, y, z] of offsets) {
      const mat = createEnginePlumeMaterial(THREE, ship.accentColor || '#72ecff');
      const mesh = new THREE.Mesh(plumeGeo, mat);
      mesh.position.set(x, y, z);
      mesh.frustumCulled = false;
      playerPlumesGroup.add(mesh);
      playerPlumeMaterials.push(mat);
      playerPlumeMeshes.push(mesh);
    }
  }

  async function selectShip(shipId) {
    const ship = getShipById(shipId);
    selectedShip = ship;
    applyShipProgressionStats({ preserveRatios: false });
    cockpit.setShipTheme?.(ship);
    audio.setShipArchetype?.(resolveAudioArchetype(ship));
    shipFlightVFX.setColors(ship.accentColor || '#ffdc7a', ship.secondaryColor || '#6be5ff');
    shipFlightVFX.reset();
    weaponHeat = 0;
    missileCooldown = 0;
    ultCooldown = 0;

    // Update shield bubble tint
    if (playerShieldMat?.uniforms?.uColor) {
      playerShieldMat.uniforms.uColor.value.set(ship.secondaryColor || ship.accentColor || '#6be5ff');
    }

    // Update Hangar holographic plinth accent ring to harmonize with vessel faction
    plinthInnerMat.color.set(ship.secondaryColor || ship.accentColor || '#6ee8ff');

    // Clear existing visual immediately and show sculpted fallback while GLB resolves
    if (playerAnimController) {
      playerAnimController.dispose();
      playerAnimController = null;
    }
    while (playerVisualHolder.children.length) {
      playerVisualHolder.remove(playerVisualHolder.children[0]);
    }
    const fallback = buildFallbackPlayerShip(THREE, ship);
    playerVisualHolder.add(fallback);
    const fbBounds = computeVisualBounds(THREE, fallback);
    rebuildPlayerPlumes(ship, fbBounds);
    callbacks.onShipChanged?.(ship, atlasDiscoveries.has(ship.sightingId));

    // Respawn allied wingmen to match newly swapped ship's faction while in active flight
    if (phase === 'playing' && !multiplayer.getState().active) {
      spawnAlliedWingmen();
    }

    const targetShipId = ship.id;
    try {
      await meshoptReady;
      let gltf = playerModelCache.get(ship.id);
      if (!gltf) {
        const urls = [ship.modelUrl, ship.fallbackModelUrl].filter(Boolean);
        for (const url of urls) {
          try {
            gltf = await new Promise((resolve, reject) => {
              gltfLoader.load(url, resolve, undefined, reject);
            });
            if (gltf?.scene) break;
          } catch {
            // Try fallback
          }
        }
        if (gltf) playerModelCache.set(ship.id, gltf);
      }

      if (disposed || !gltf?.scene || selectedShip.id !== targetShipId) return;

      // Normalize GLB inside a clean local pivot wrapper BEFORE parenting to playerVisualHolder:
      // 1. Use cloneSkinnedScene() so SkinnedMesh skeletons stay bound to cloned bones (NEVER stuck at world origin!).
      // 2. Center raw mesh geometry at (0,0,0) inside `pivot` BEFORE rotating/scaling.
      // 3. Compute `normBox` in pure ship-local space (BEFORE parenting under world-translated playerRoot!).
      const model = cloneSkinnedScene(THREE, gltf.scene);
      const rawBox = computeVisualBounds(THREE, model);
      const rawSize = new THREE.Vector3();
      const rawCenter = new THREE.Vector3();
      rawBox.getSize(rawSize);
      rawBox.getCenter(rawCenter);
      const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
      // Sleek realistic starship world length (~6.2-15.6 units) so planets/moons tower overwhelmingly!
      const targetLen = THREE.MathUtils.clamp((ship.baseLength || 16) * (ship.modelScale || 1.0) * 0.56, 6.2, 15.6);
      const scaleFactor = targetLen / maxDim;

      model.position.sub(rawCenter);
      model.traverse((child) => {
        if (child.isMesh) {
          child.frustumCulled = false;
        }
      });

      const pivot = new THREE.Group();
      pivot.scale.setScalar(scaleFactor);
      pivot.rotation.y = ship.modelRotationY ?? Math.PI;
      pivot.add(model);

      // Measure pure local bounds at origin (0,0,0) BEFORE attaching to world-translated playerRoot!
      const normBox = computeVisualBounds(THREE, pivot);
      const normCenter = normBox.getCenter(new THREE.Vector3());
      pivot.position.sub(normCenter);
      const centeredBox = computeVisualBounds(THREE, pivot);

      while (playerVisualHolder.children.length) {
        playerVisualHolder.remove(playerVisualHolder.children[0]);
      }
      playerVisualHolder.add(pivot);

      // Align stern thruster plumes, shield bubble, hangar plinth, chase camera & hangar orbit tightly to true local GLB bounds!
      rebuildPlayerPlumes(ship, centeredBox);
      const normSize = new THREE.Vector3();
      centeredBox.getSize(normSize);
      const normRadius = Math.max(3.2, normSize.length() * 0.46);
      playerShieldMesh.scale.setScalar(Math.max(0.38, (normRadius * 1.24) / 11.5));
      hangarPlinthGroup.scale.setScalar(THREE.MathUtils.clamp(normRadius / 5.4, 0.72, 1.55));
      cockpit.setShipRadius?.(normRadius);
      const halfFovRad = THREE.MathUtils.degToRad((camera.fov || 64) * 0.5);
      hangarDist = THREE.MathUtils.clamp((normRadius / Math.sin(halfFovRad)) * 0.92, 6.5, 16.5);

      // Wire authentic WoW glTF animations (Stand, Attack, Cast, Roar, Death)!
      if (gltf.animations && gltf.animations.length > 0) {
        playerAnimController = createModelAnimController(THREE, model, gltf.animations);
      }
    } catch {
      // Procedural fallback remains active seamlessly
    }
  }

  // ── STAR SYSTEM LOADER (TRUE ATLAS 3D WORLDS, RELIC ANOMALIES, WAVES) ─
  function disposeSystem() {
    for (const an of activeAnomalies) {
      an.dispose?.();
    }
    for (const gate of activeLeyGates) {
      gate.dispose?.();
    }
    for (const comet of activeComets) {
      comet.dispose?.();
    }
    if (activeStarLensFlare) {
      activeStarLensFlare.dispose?.();
      activeStarLensFlare = null;
    }
    while (systemGroup.children.length) {
      systemGroup.remove(systemGroup.children[0]);
    }
    activeBodies = [];
    activeSun = null;
    activeAsteroids = [];
    activeAnomalies = [];
    activeLeyGates = [];
    activeComets = [];
    combat.clearAll();
  }

  function positionPlayerAtBody(targetBody) {
    if (!targetBody) return;
    const r = targetBody.radius || 320;
    const isSlab = ['slab-outland', 'slab-fel', 'slab-void', 'titan-dais', 'sanctuary-isle'].includes(targetBody.renderStyle);
    const offset = isSlab
      ? new THREE.Vector3(0, r * 0.65, r * 1.95)
      : new THREE.Vector3(r * 0.22, r * 0.24, r * 2.25);
    const arrivalPos = targetBody.position.clone().add(offset);
    flight.reset(arrivalPos, targetBody.position);
    playerRoot.position.copy(flight.state.position);
    playerRoot.quaternion.copy(flight.state.quaternion);
    cockpit.snapToShip(flight.state.position, flight.state.quaternion);
    shipFlightVFX.reset();
  }

  function loadSystem(systemId, { spawnEnemies = true, focusBodyId = null, spawnBoss = null, spawnWingmen = false } = {}) {
    disposeSystem();
    const sys = getSystemById(systemId);
    currentSystem = sys;
    campaign.visitSystem(sys.id);

    skybox.setTheme(sys.skyboxTheme || 'azeroth', true);
    audio.setSystemMusic(sys.id, sys.musicTrack);

    // Build System Sun (scaled to monumental cosmic proportions) + Optical Anamorphic Lens Flare
    if (sys.sun) {
      const sunGroup = new THREE.Group();
      sunGroup.position.set(
        sys.sun.pos[0] * COSMOS_WORLD_SCALE,
        sys.sun.pos[1] * COSMOS_WORLD_SCALE,
        sys.sun.pos[2] * COSMOS_WORLD_SCALE,
      );
      const sunRadius = (sys.sun.radius || 850) * COSMOS_WORLD_SCALE;
      const sunMat = createSunCoronaMaterial(THREE, sys.sun.color || '#fff0c2');
      const sunSphere = new THREE.Mesh(
        new THREE.SphereGeometry(sunRadius, 32, 24),
        sunMat,
      );
      sunGroup.add(sunSphere);

      const flareMat = createSunFlareMaterial(THREE, sys.sun.color || '#fff0c2');
      const flare = new THREE.Mesh(
        new THREE.PlaneGeometry(sunRadius * 5.2, sunRadius * 5.2),
        flareMat,
      );
      sunGroup.add(flare);
      systemGroup.add(sunGroup);

      activeStarLensFlare = createStarLensFlare(THREE, sys.sun.color || '#fff0c2', 1.0);
      systemGroup.add(activeStarLensFlare.group);

      sunLight.color.set(sys.sun.color || '#fff0c2');
      sunLight.position.copy(sunGroup.position).normalize().multiplyScalar(5200);
      activeSun = {
        id: `${sys.id}-sun`,
        name: sys.sun.name || `${sys.name} Star`,
        type: 'sun',
        radius: sunRadius,
        position: sunGroup.position,
        group: sunGroup,
        sunMat,
        flare,
        flareMat,
      };
    }

    const sunDir = sunLight.position.clone().normalize();
    const bodyMap = new Map();

    // Build True Atlas 3D Celestial Bodies at epic monumental scale!
    for (const rawCfg of sys.bodies || []) {
      const bodyRadiusScale = rawCfg.type === 'station' ? 1.15 : COSMOS_WORLD_SCALE;
      const cfg = {
        ...rawCfg,
        radius: (rawCfg.radius || 120) * bodyRadiusScale,
        pos: [
          rawCfg.pos[0] * COSMOS_WORLD_SCALE,
          rawCfg.pos[1] * COSMOS_WORLD_SCALE,
          rawCfg.pos[2] * COSMOS_WORLD_SCALE,
        ],
        orbitRadius: rawCfg.orbitRadius ? rawCfg.orbitRadius * COSMOS_WORLD_SCALE : rawCfg.orbitRadius,
      };
      const built = createCelestialBody3D({
        THREE,
        cfg,
        sunDir,
        quality,
        texLoader,
        gltfLoader,
        meshoptReady,
        isSystemActive: () => currentSystem.id === sys.id,
        createAzerothSurfaceTexture,
        createAtlasClippedWorldTexture,
        rgbSurfaceToTexture,
        loadMoonSurface,
        loadOrbTexture,
        cloneSkinnedScene,
        computeVisualBounds,
      });
      const holder = built.holder;
      systemGroup.add(holder);
      const entry = {
        ...cfg,
        holder,
        position: holder.position,
        planetMat: built.planetMat,
        atmoMat: built.atmoMat,
        cloudMesh: built.cloudMesh,
        updateBody: built.update,
        orbitAngle: Math.atan2(cfg.pos[2], cfg.pos[0]),
        orbitBaseY: cfg.pos[1] || 0,
        orbitInclination: cfg.orbitInclination ?? (cfg.type === 'station' ? 0.08 : 0.05),
        color: cfg.atmosphereColor || '#68b8ff',
      };
      activeBodies.push(entry);
      bodyMap.set(cfg.id, entry);
    }

    // Bind parent references so moons & stations orbit their true parent world in 3D!
    for (const entry of activeBodies) {
      if (entry.orbitParent && bodyMap.has(entry.orbitParent)) {
        entry.parentEntry = bodyMap.get(entry.orbitParent);
        const dx = entry.position.x - entry.parentEntry.position.x;
        const dz = entry.position.z - entry.parentEntry.position.z;
        entry.orbitAngle = Math.atan2(dz, dx);
        entry.orbitBaseY = entry.position.y - entry.parentEntry.position.y;
      }
    }

    // Spawn 2 Interactive Aetheric Ley-Line Boost Gates in scenic orbital flight corridors!
    const primaryWorld = activeBodies[0] || null;
    const secondaryWorld = activeBodies[1] || primaryWorld;
    if (primaryWorld) {
      const pRad = primaryWorld.radius || 520;
      const gate1Pos = primaryWorld.position.clone().add(new THREE.Vector3(pRad * 0.72 + 260, pRad * 0.24 + 95, pRad * 1.38 + 220));
      const gate1Target = secondaryWorld && secondaryWorld !== primaryWorld
        ? secondaryWorld.position
        : primaryWorld.position.clone().add(new THREE.Vector3(-pRad * 1.4, 120, -pRad * 0.9));
      const gate1Dir = gate1Target.clone().sub(gate1Pos).normalize();
      const gate1 = createLeyLineGate(THREE, {
        pos: gate1Pos,
        dir: gate1Dir,
        colorHex: primaryWorld.atmosphereColor || '#62e8ff',
        id: `${sys.id}-ley-gate-1`,
        name: `${primaryWorld.name} Aether Gate Alpha`,
      });
      systemGroup.add(gate1.group);
      activeLeyGates.push(gate1);

      const sAnchor = secondaryWorld || primaryWorld;
      const sRad = sAnchor.radius || 320;
      const gate2Pos = sAnchor.position.clone().add(new THREE.Vector3(-(sRad * 1.15 + 320), sRad * 0.3 + 110, sRad * 0.85 + 240));
      const gate2Dir = primaryWorld.position.clone().add(new THREE.Vector3(0, pRad * 0.45, pRad * 1.1)).sub(gate2Pos).normalize();
      const gate2 = createLeyLineGate(THREE, {
        pos: gate2Pos,
        dir: gate2Dir,
        colorHex: sAnchor.atmosphereColor || sys.sun?.color || '#ffe078',
        id: `${sys.id}-ley-gate-2`,
        name: `${sAnchor.name} Ley-Line Conduit`,
      });
      systemGroup.add(gate2.group);
      activeLeyGates.push(gate2);
    }

    // Spawn 1–2 Shooting Cosmic Comets streaking across the star system on inclined elliptical orbits!
    const cometConfigs = [
      {
        orbitRadius: 3400 * COSMOS_WORLD_SCALE,
        colorHex: primaryWorld?.atmosphereColor || '#7cf0ff',
        speed: 0.042,
        inclination: 0.28,
      },
      {
        orbitRadius: 5100 * COSMOS_WORLD_SCALE,
        colorHex: sys.sun?.color || '#ffd898',
        speed: -0.028,
        inclination: -0.35,
      },
    ];
    const cometCount = quality === 'mobile' ? 1 : 2;
    for (let i = 0; i < cometCount; i++) {
      const comet = createCosmicComet(THREE, cometConfigs[i]);
      systemGroup.add(comet.group);
      activeComets.push(comet);
    }

    // Spawn 4 Collectible Cosmic Anomalies / Exploration Relics around orbital landmarks!
    const relicTemplates = [
      { kind: 'naaru', name: 'Naaru Light-Shard', color: '#ffe388' },
      { kind: 'titan', name: 'Titan Astrolabe Core', color: '#6be5ff' },
      { kind: 'astral', name: 'Astral Ley-Crystal', color: '#b47eff' },
      { kind: 'fel', name: 'Sargerite Echo Beacon', color: '#58ff84' },
    ];
    for (let i = 0; i < relicTemplates.length; i++) {
      const tpl = relicTemplates[i];
      const anchor = activeBodies[i % Math.max(1, activeBodies.length)];
      const baseR = (anchor?.radius || 650) + 380 + i * 220;
      const angle = 0.55 + i * 1.55;
      const relPos = new THREE.Vector3(
        (anchor?.position?.x || 0) + Math.cos(angle) * baseR,
        (anchor?.position?.y || 0) + (i % 2 === 0 ? 220 : -180),
        (anchor?.position?.z || 0) + Math.sin(angle) * baseR,
      );
      const relicId = `${sys.id}::relic-${i}`;
      const anomaly = createCosmicAnomaly(THREE, {
        position: relPos,
        kind: tpl.kind,
        id: relicId,
        name: tpl.name,
        color: tpl.color,
      });
      const alreadyCollected = inSortieSector(sys.id) ? sortieSession.relicIds.has(relicId) : collectedAnomalies.has(relicId);
      if (alreadyCollected) {
        anomaly.setCollected(true);
      }
      systemGroup.add(anomaly.group);
      activeAnomalies.push(anomaly);
    }

    // Build Instanced Asteroid Belts
    const rockGeo = new THREE.DodecahedronGeometry ? new THREE.IcosahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, 0);
    for (const belt of sys.asteroidBelts || []) {
      const count = quality === 'mobile' ? Math.round((belt.count || 100) * 0.5) : (belt.count || 140);
      const rockMat = new THREE.MeshStandardMaterial({
        color: belt.color || '#6a7488',
        roughness: 0.85,
        metalness: 0.18,
      });
      const inst = new THREE.InstancedMesh(rockGeo, rockMat, count);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.25;
        const innerR = belt.innerRadius * COSMOS_WORLD_SCALE;
        const outerR = belt.outerRadius * COSMOS_WORLD_SCALE;
        const r = innerR + Math.random() * (outerR - innerR);
        const y = (Math.random() - 0.5) * 260;
        dummy.position.set(
          (belt.center?.[0] || 0) * COSMOS_WORLD_SCALE + Math.cos(angle) * r,
          (belt.center?.[1] || 0) * COSMOS_WORLD_SCALE + y,
          (belt.center?.[2] || 0) * COSMOS_WORLD_SCALE + Math.sin(angle) * r,
        );
        dummy.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        const s = 5 + Math.random() * 22;
        dummy.scale.set(s * (0.7 + Math.random() * 0.6), s * (0.6 + Math.random() * 0.5), s);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.rotation.z = belt.tilt || 0;
      systemGroup.add(inst);
      activeAsteroids.push(inst);
    }

    // Position player vessel cleanly facing requested target planet OR primary colossal world
    const focusBody = focusBodyId ? bodyMap.get(focusBodyId) : null;
    if (focusBody) {
      positionPlayerAtBody(focusBody);
    } else {
      const rawSp = sys.spawnPos || [0, 210, 1980];
      const sp = [rawSp[0] * 1.38, rawSp[1] * 1.38, rawSp[2] * 1.38];
      const primaryBody = activeBodies[0];
      flight.reset(sp, primaryBody ? primaryBody.position : [0, 0, 0]);
      playerRoot.position.copy(flight.state.position);
      playerRoot.quaternion.copy(flight.state.quaternion);
      cockpit.snapToShip(flight.state.position, flight.state.quaternion);
      shipFlightVFX.reset();
    }

    // Spawn system enemy waves & iconic Capital Ship Bosses (skip AI waves when inside an active Multiplayer Arena)
    const mpActive = multiplayer.getState().active;
    if (spawnEnemies && !mpActive && Array.isArray(sys.enemyWaves)) {
      const threat = inSortieSector(sys.id) ? null : getSectorThreat(sys.threatLevel);
      for (const wave of sys.enemyWaves) {
        const wPos = new THREE.Vector3(
          wave.pos[0] * COSMOS_WORLD_SCALE,
          wave.pos[1] * COSMOS_WORLD_SCALE,
          wave.pos[2] * COSMOS_WORLD_SCALE,
        );
        combat.spawnWave({
          center: wPos,
          count: wave.count || 3,
          includeBattleship: Boolean(wave.hasFlagship),
          includeCorvette: (wave.count || 3) >= 3,
          threat,
        });
      }
      // Auto-spawn iconic Capital Ship Bosses in major warfront sectors (including Tempest Keep in Outland!)
      const isBossSector = ['argus-system', 'void-reach', 'mardum-front', 'outland-nether'].includes(sys.id);
      if (spawnBoss === true || (spawnBoss !== false && (isBossSector || inSortieSector(sys.id)))) {
        let bossAnchor;
        let forcedBossType = null;
        if (sys.id === 'outland-nether') {
          forcedBossType = 'tempest-keep';
          const tkBody = bodyMap.get('tempest-keep-citadel') || activeBodies[0];
          bossAnchor = tkBody
            ? tkBody.position.clone().add(new THREE.Vector3(
                (tkBody.radius || 220) * 1.4 + 260,
                140,
                (tkBody.radius || 220) * 0.9 + 220,
              ))
            : flight.state.position.clone().addScaledVector(flight.getForward(), 720);
        } else {
          const primary = activeBodies[0];
          bossAnchor = primary
            ? primary.position.clone().add(new THREE.Vector3(
                (primary.radius || 500) * 1.45 + 320,
                210,
                (primary.radius || 500) * 0.95 + 240,
              ))
            : flight.state.position.clone().addScaledVector(flight.getForward(), 720);
        }
        combat.spawnCapitalBoss({ systemId: sys.id, type: forcedBossType, center: bossAnchor });
      }
    }

    // Spawn allied wingman escort when launching or warping into live solo flight
    if (!mpActive && (spawnWingmen || phase === 'playing' || phase === 'warping')) {
      spawnAlliedWingmen();
    }

    callbacks.onSystemChanged?.(sys);
  }

  // ── WARP RINGS, DIRECT ORBITAL JUMP & AAA VOLUMETRIC WARP TUNNEL ──────
  let warpState = null;

  function triggerWarp(targetSystemId, focusBodyId = null) {
    if (warpState || orbitalDescentState) return;
    const dest = getSystemById(targetSystemId);
    if (!dest) return;
    if (dest.id !== currentSystem.id) multiplayer.leaveRoom();
    exitHangarPreviewIfNeeded();
    // Immediately close Star Map / overlays & clear lingering combat debris so Warp Rings play unobstructed!
    callbacks.onBeforeWarp?.();
    combat.clearAll();
    audio.stopVoiceover?.();
    paused = false;
    audio.unlock();
    audio.playWarpCharge();
    audio.playWarpTunnel?.('enter');
    const [colA, colB] = getWarpThemeColors(dest, selectedShip);
    warpTunnel.setThemeColors(colA, colB);
    shipFlightVFX.reset();
    playerAnimController?.playOneShot('Roar', { fade: 0.14 });
    setPhase('warping');
    warpState = {
      targetSystemId: dest.id,
      targetName: dest.name,
      focusBodyId,
      age: 0,
      duration: 3.4,
      jumped: false,
      swapped: false,
    };
    callbacks.onBanner?.('ENGAGING WARP RINGS', `Charting Course to ${dest.name}`);
  }

  function warpToBody(systemId, bodyId) {
    if (!systemId) return;
    if (systemId === currentSystem.id) {
      exitHangarPreviewIfNeeded();
      callbacks.onBeforeWarp?.();
      paused = false;
      const target = activeBodies.find(b => b.id === bodyId);
      if (target) {
        audio.unlock();
        audio.playWarpTunnel?.('exit');
        positionPlayerAtBody(target);
        if (!multiplayer.getState().active && (combat.getWingmen?.() || []).length === 0) {
          spawnAlliedWingmen();
        }
        setPhase('playing');
        callbacks.onBanner?.('ORBITAL APPROACH', `Arrived at ${target.name}`);
      }
    } else {
      triggerWarp(systemId, bodyId);
    }
  }

  // ── 9-SECOND CHOREOGRAPHED CINEMATIC INTRO (WITH VOICE NARRATION) ─────
  let cinematicTimer = 0;
  let cinematicWaveSpawned = false;
  let cinematicRoared = false;

  function startCinematic() {
    externalLaunchRequested = true;
    exitHangarPreviewIfNeeded();
    audio.unlock();
    resetPlayerForLaunch();
    loadSystem('azeroth-system', { spawnEnemies: false });
    cinematicTimer = 0;
    cinematicWaveSpawned = false;
    cinematicRoared = false;
    setPhase('cinematic');
    audio.playVoiceover?.(INTRO_VOICEOVER, { maxDurationSec: 11.5 });
    callbacks.onCinematicCaption?.('AZEROTH HIGH ORBIT', 'Burning Legion warp signatures detected beyond the White Lady...');
  }

  function finishCinematic() {
    if (phase !== 'cinematic') return;
    audio.stopVoiceover?.();
    if (!cinematicWaveSpawned) {
      cinematicWaveSpawned = true;
      const fwd = flight.getForward();
      combat.spawnWave({
        center: flight.state.position.clone().addScaledVector(fwd, 380),
        count: 3,
        includeBattleship: true,
        includeCorvette: true,
      });
    }
    cockpit.snapToShip(flight.state.position, flight.state.quaternion);
    shipFlightVFX.reset();
    setPhase('playing');
    spawnAlliedWingmen();
    callbacks.onBanner?.('AZEROTH ORBITAL DEFENSE', 'Thrusters Online · Engage Hostiles or Scan Azeroth [F]');
  }

  function startImmediate() {
    externalLaunchRequested = true;
    exitHangarPreviewIfNeeded();
    audio.unlock();
    if (phase === 'loading' || phase === 'menu') {
      resetPlayerForLaunch();
      loadSystem('azeroth-system', { spawnEnemies: true, spawnWingmen: true });
    } else if (!multiplayer.getState().active && (combat.getWingmen?.() || []).length === 0) {
      spawnAlliedWingmen();
    }
    if (combat.enemies.filter(e => e.alive).length === 0) {
      const fwd = flight.getForward();
      combat.spawnWave({
        center: flight.state.position.clone().addScaledVector(fwd, 340),
        count: 3,
        includeBattleship: true,
      });
    }
    cockpit.snapToShip(flight.state.position, flight.state.quaternion);
    shipFlightVFX.reset();
    setPhase('playing');
  }

  function respawnPlayer() {
    resetPlayerForLaunch();
    loadSystem(currentSystem.id, {
      spawnEnemies: !multiplayer.getState().active,
      spawnWingmen: !multiplayer.getState().active,
    });
    shipFlightVFX.reset();
    setPhase('playing');
  }

  function setPhase(next) {
    phase = next;
    if (next === 'menu') {
      multiplayer.leaveRoom();
      saveSortieCheckpoint();
      sortieSession = null;
      paused = false;
      warpState = null;
      orbitalDescentState = null;
      warpTunnel.setIntensity(0);
      warpRings.setVisible(false);
    }
    if (next !== 'menu' && next !== 'loading') {
      hangarPlinthGroup.visible = false;
    }
    callbacks.onPhaseChange?.(phase);
  }

  // ── SEAMLESS BIDIRECTIONAL ATMOSPHERIC RE-ENTRY <-> ORBITAL ASCENT ────
  function triggerOrbitalDescent(targetBody = null, { useFlightSim = true } = {}) {
    const body = targetBody || lowOrbitState.body || findNearestScannableBody().body;
    if (!body || orbitalDescentState || phase !== 'playing') return null;
    const locale = typeof document !== 'undefined'
      ? (document.querySelector('[data-space-root]')?.dataset?.locale || 'en')
      : 'en';
    const camMode = cockpit.mode === 'first' ? 'first' : 'third';
    const route = getOrbitalDescentRoute(body, locale, {
      shipId: selectedShip.id,
      systemId: currentSystem.id,
      cameraMode: camMode,
    });
    if (!route.canDescend) return null;
    saveSortieCheckpoint();
    multiplayer.leaveRoom();
    const destUrl = route.supportsAtmosphericFlight && useFlightSim && route.flightUrl
      ? route.flightUrl
      : route.atlasUrl;
    try {
      sessionStorage.setItem('wowcosmos-orbital-handoff', JSON.stringify({
        direction: 'descent',
        bodyId: body.id,
        bodyName: body.name,
        systemId: currentSystem.id,
        shipId: selectedShip.id,
        cameraMode: camMode,
        color: body.atmosphereColor || '#ff8838',
        at: Date.now(),
      }));
    } catch { /* ignore storage errors */ }
    audio.unlock();
    audio.playWarpCharge();
    audio.playBoostSonicBoom?.();
    warpTunnel.setThemeColors('#ff8838', body.atmosphereColor || '#54d0ff');
    orbitalDescentState = {
      body,
      destUrl,
      age: 0,
      duration: 1.25,
      navigated: false,
    };
    callbacks.onTransitionFx?.({
      mode: 'reentry',
      kind: 'reentry',
      progress: 0,
      bodyName: body.name,
      color: body.atmosphereColor || '#54d0ff',
    });
    callbacks.onBanner?.('ORBITAL DESCENT ENGAGED', `Entering ${body.name} Atmosphere...`, 2200);
    return route;
  }

  async function launchFromOrbit({ shipId = null, systemId = null, bodyId = null, cameraMode = null } = {}) {
    externalLaunchRequested = true;
    exitHangarPreviewIfNeeded();
    multiplayer.leaveRoom();
    audio.unlock();

    const bodyInfo = bodyId ? getBodyById(bodyId) : null;
    const resolvedSystemId = systemId || bodyInfo?.systemId || 'azeroth-system';
    const savedSortie = readActiveSortie();
    if (savedSortie?.spec.systemId === resolvedSystemId) sortieSession = savedSortie;

    // Selection installs a flyable fallback synchronously. A slow model CDN
    // must not keep the orbital handoff screen covering the game.
    const resumeShipId = sortieInProgress() ? sortieSession.shipId || shipId : shipId;
    if (resumeShipId && getShipById(resumeShipId).id !== selectedShip.id) {
      selectShip(resumeShipId).catch(callbacks.onLaunchFailure);
    }

    if (cameraMode === 'first' || cameraMode === 'third') {
      cockpit.setMode(cameraMode);
      audio.setCameraMode?.(cameraMode);
      callbacks.onCameraChange?.(cameraMode);
    }

    loadSystem(resolvedSystemId, {
      spawnEnemies: true,
      focusBodyId: bodyId || null,
      spawnWingmen: true,
    });

    const targetBody = (bodyId && activeBodies.find(b => b.id === bodyId)) || activeBodies[0] || null;
    if (targetBody) {
      const r = targetBody.radius || 320;
      const isSlab = ['slab-outland', 'slab-fel', 'slab-void', 'titan-dais', 'sanctuary-isle'].includes(targetBody.renderStyle);
      const radialUp = isSlab
        ? new THREE.Vector3(0.18, 0.96, 0.22).normalize()
        : new THREE.Vector3(0.28, 0.42, 0.86).normalize();
      const orbitAltitude = isSlab ? r * 0.48 + 95 : r * 1.2 + 70;
      const emergePos = targetBody.position.clone().addScaledVector(radialUp, orbitAltitude);
      const skywardTarget = emergePos.clone().addScaledVector(radialUp, 800);

      flight.reset(emergePos, skywardTarget);
      flight.state.throttle = 0.82;
      flight.state.velocity.copy(radialUp).multiplyScalar((selectedShip.maxSpeed || 290) * 1.18);
      flight.state.speed = flight.state.velocity.length();
      flight.state.forwardSpeed = flight.state.speed;

      playerRoot.position.copy(flight.state.position);
      playerRoot.quaternion.copy(flight.state.quaternion);
      playerRoot.visible = cockpit.mode !== 'first';
      cockpit.snapToShip(flight.state.position, flight.state.quaternion);
      shipFlightVFX.reset();
    }

    resetPlayerForLaunch();
    orbitalAscentGrace = 3.6;
    setPhase('playing');
    if ((combat.getWingmen?.() || []).length === 0) {
      spawnAlliedWingmen();
    }

    const bodyName = targetBody?.name || currentSystem.name;
    const bodyColor = targetBody?.atmosphereColor || '#68d4ff';
    warpTunnel.setThemeColors(bodyColor, selectedShip.accentColor || '#ffdc7a');
    warpTunnel.triggerExitFlash();
    audio.playWarpTunnel?.('exit');

    orbitalAscentState = {
      age: 0,
      duration: 1.4,
      bodyName,
      color: bodyColor,
    };
    callbacks.onTransitionFx?.({
      mode: 'ascent-arrive',
      kind: 'ascent-arrive',
      progress: 0,
      bodyName,
      color: bodyColor,
    });
    callbacks.onBanner?.('ORBITAL ASCENT COMPLETE', `Cleared ${bodyName} Atmosphere — Entering Great Dark Beyond`, 3200);
    return { shipId: selectedShip.id, systemId: currentSystem.id, bodyId: targetBody?.id || null };
  }

  // ── EVASIVE BARREL-ROLL & COUNTERMEASURE FLARES ───────────────────────
  function triggerBarrelRoll(dir = 1) {
    if (phase !== 'playing' || paused || photoMode.active || orbitalDescentState) return false;
    const triggered = flight.triggerBarrelRoll(dir);
    if (triggered) {
      audio.unlock();
      audio.playBarrelRoll?.();
      cockpit.addTrauma(0.18);
      gamepad.pulseRumble(0.28, 0.45, 160);
      callbacks.onManeuver?.('barrel-roll');
    }
    return triggered;
  }

  function triggerFlare() {
    if (phase !== 'playing' || paused || photoMode.active || orbitalDescentState) return false;
    const triggered = flight.triggerFlare();
    if (triggered) {
      audio.unlock();
      combat.deployFlares?.(
        flight.state.position,
        flight.state.quaternion,
        flight.state.velocity,
        selectedShip.faction || 'lightforged',
      );
      audio.playFlareDeploy?.();
      gamepad.pulseRumble(0.22, 0.35, 110);
      callbacks.onManeuver?.('flare');
    }
    return triggered;
  }

  // ── ORBITAL LORE LANDMARK SCANNER [F] ─────────────────────────────────
  function findNearestScannableBody() {
    let nearest = null;
    let bestDist = Infinity;
    for (const b of activeBodies) {
      const d = flight.state.position.distanceTo(b.position) - (b.radius || 80);
      if (d < bestDist) {
        bestDist = d;
        nearest = b;
      }
    }
    if (nearest && bestDist < (nearest.radius || 120) * 2.6 + 680) {
      return { body: nearest, distance: Math.max(0, bestDist) };
    }
    return { body: null, nearest, distance: Math.max(0, bestDist) };
  }

  function triggerOrbitalScan() {
    const { body, nearest } = findNearestScannableBody();
    const target = body || nearest;
    if (!target) return null;
    scanWave.trigger(target.position, (target.radius || 80) * 1.04, target.atmosphereColor || '#52f2ff', 2.4);
    audio.playScanPulse();

    // Automatically launch verified Astral Chronicle voice narration for this celestial body!
    const voiceUrl = audio.getVoiceoverUrl?.(target.id) || null;
    if (voiceUrl) {
      audio.playVoiceover?.(target.id);
    }

    const isNew = campaign.scanBody(target.id);
    if (isNew) {
      score += 250;
      grantPilotReward({ xp: 140, shards: 120, reason: `Scanned ${target.name}`, stat: 'scan' });
      audio.playDiscoveryChime();
    }
    const m = getCurrentMission();
    if (m && !multiplayer.getState().active) {
      if (m.objectiveType === 'scan-body' && m.targetBodyId === target.id) {
        advanceMission(1);
      } else if (m.objectiveType === 'chart-worlds' && campaign.creditDirectiveScan(target.id)) {
        advanceMission(1);
      }
    }
    if (inSortieSector() && target.id === sortieSession.spec.targetBodyId) {
      sortieSession.scannedTarget = true;
      checkSortieCompletion();
    }
    const locale = typeof document !== 'undefined'
      ? (document.querySelector('[data-space-root]')?.dataset?.locale || 'en')
      : 'en';
    const descentRoute = getOrbitalDescentRoute(target, locale, {
      shipId: selectedShip.id,
      systemId: currentSystem.id,
    });
    callbacks.onLoreDossier?.(target, { voiceUrl, descentRoute });
    return target;
  }

  // ── PLAYER INPUT STATE ────────────────────────────────────────────────
  // Smooth Mouse Aim-Follow Steering ON by default on desktop (Everspace 2 / Freelancer feel);
  // press [Tab] or click HUD toggle anytime to switch to Free-Cam drag mode.
  const input = {
    mouseX: 0,
    mouseY: 0,
    pitch: 0,
    yaw: 0,
    roll: 0,
    throttleDelta: 0,
    strafeX: 0,
    strafeY: 0,
    boost: false,
    brake: false,
    firePrimary: false,
    mouseSteerEnabled: !isCoarsePointer,
  };

  function fireSecondaryMissile() {
    if (phase !== 'playing' || photoMode.active || missileCooldown > 0) return false;
    const mods = progression.getModifiers();
    missileCooldown = (selectedShip.secondaryWeapon?.cooldown || 3.2) * mods.missileCooldown;
    const fwd = flight.getForward();
    const target = combat.getActiveTarget(flight.state.position, fwd);
    const salvo = (selectedShip.secondaryWeapon?.salvo || 2) + (mods.extraMissiles || 0);
    const dmg = Math.round((selectedShip.secondaryWeapon?.damage || 135) * mods.missileDamage);
    const hexColor = new THREE.Color(selectedShip.secondaryColor || '#7ef0ff').getHex();
    for (let i = 0; i < salvo; i++) {
      combat.fireHomingMissile({
        shipPos: flight.state.position.clone().addScaledVector(flight.getRight(), (i - (salvo - 1) * 0.5) * 4.5),
        shipQuat: flight.state.quaternion,
        target,
        color: hexColor,
        damage: dmg,
      });
    }
    if (multiplayer.getState().active) {
      multiplayer.reportFire({ kind: 'missile', pos: flight.state.position, dir: fwd, color: hexColor });
      // Also check guided lock against nearest online rival directly ahead
      const remotes = multiplayer.getRemoteTargets();
      let bestRemote = null;
      let bestDot = 0.86;
      for (const r of remotes) {
        const toR = r.position.clone().sub(flight.state.position);
        const dist = toR.length();
        if (dist > 1400 || dist < 10) continue;
        const dot = toR.divideScalar(dist).dot(fwd);
        if (dot > bestDot) {
          bestDot = dot;
          bestRemote = r;
        }
      }
      if (bestRemote) {
        setTimeout(() => {
          if (multiplayer.getState().active) {
            multiplayer.applyLocalDamageToRemote(bestRemote.id, dmg, 'Seeker Missile');
          }
        }, 420);
      }
    }
    playerAnimController?.playOneShot('Attack', { fade: 0.12 });
    cockpit.triggerWeaponFire?.(0.05);
    gamepad.pulseRumble(0.35, 0.55, 130);
    return true;
  }

  function fireSignatureUltimate({ force = false } = {}) {
    if (phase !== 'playing' || photoMode.active) return false;
    if (!force && ultCooldown > 0) return false;
    const mods = progression.getModifiers();
    ultCooldown = (selectedShip.ultimateCooldown || 22) * mods.ultCooldown;
    const hexColor = new THREE.Color(selectedShip.accentColor || '#ffe285').getHex();
    playerAnimController?.playOneShot('Cast', { fade: 0.12 });
    combat.triggerUltimate({
      type: selectedShip.ultimate || 'lights-judgment',
      shipPos: flight.state.position,
      shipQuat: flight.state.quaternion,
      color: hexColor,
    });
    if (multiplayer.getState().active) {
      const fwd = flight.getForward();
      multiplayer.reportFire({ kind: 'ultimate', pos: flight.state.position, dir: fwd, color: hexColor });
      multiplayer.applyAreaDamageToRemotes(
        flight.state.position.clone().addScaledVector(fwd, 180),
        340,
        Math.round(280 * mods.ultDamage),
        selectedShip.ultimateName || 'Ultimate',
      );
    }
    cockpit.triggerWeaponFire?.(0.07);
    gamepad.pulseRumble(0.6, 0.9, 260);
    return true;
  }

  function demoExplosion({ isCapital = true } = {}) {
    const fwd = flight.getForward();
    const pos = flight.state.position.clone().addScaledVector(fwd, isCapital ? 155 : 95);
    // Fire twin glowing plasma lances visibly toward the detonation target for dynamic combat framing
    combat.firePrimary({
      shipPos: flight.state.position,
      shipQuat: flight.state.quaternion,
      color: new THREE.Color(selectedShip.primaryWeapon?.color || selectedShip.accentColor || '#ffe285').getHex(),
      damage: 40,
      dual: true,
    });
    combat.spawnExplosion({
      position: pos,
      scale: isCapital ? 1.65 : 1.15,
      isCapital,
      debrisCount: isCapital ? 26 : 14,
      innerColor: 0xfff0b8,
      outerColor: 0xff6d24,
      ringColor: 0x58ff84,
      playerPos: flight.state.position,
    });
    return pos;
  }

  function cycleTarget() {
    const t = combat.cycleTarget(flight.state.position, flight.getForward());
    if (t) audio.playLockOn();
    return t;
  }

  // ── MAIN GAME LOOP ────────────────────────────────────────────────────
  let lastTime = performance.now();
  let fpsFrames = 0;
  let fpsAccum = 0;
  let currentFps = 60;
  let hudTick = 0;
  let rafId = 0;

  function updateStarLensFlareOcclusion(warpSuppress = 0) {
    if (!activeSun || !activeStarLensFlare) return;
    let occFactor = Math.max(0, 1 - warpSuppress);
    if (occFactor > 0.01) {
      _flareToSun.subVectors(activeSun.position, camera.position);
      const sunDist = _flareToSun.length();
      if (sunDist > 1) {
        _flareToSun.multiplyScalar(1 / sunDist);
        for (let i = 0; i < activeBodies.length; i++) {
          const b = activeBodies[i];
          const bRad = b.radius || 0;
          if (bRad < 25) continue;
          _flareToBody.subVectors(b.position, camera.position);
          const proj = _flareToBody.dot(_flareToSun);
          if (proj <= 0 || proj >= sunDist) continue;
          const perpDistSq = _flareToBody.lengthSq() - proj * proj;
          const isSlab = ['slab-outland', 'slab-fel', 'slab-void', 'titan-dais', 'sanctuary-isle'].includes(b.renderStyle);
          const occR = bRad * (isSlab ? 0.62 : 0.96);
          const outerR = occR * 1.08;
          if (perpDistSq < outerR * outerR) {
            const perp = Math.sqrt(Math.max(0, perpDistSq));
            const edge = THREE.MathUtils.smoothstep(perp, occR * 0.90, outerR);
            occFactor = Math.min(occFactor, edge);
            if (occFactor <= 0.005) {
              occFactor = 0;
              break;
            }
          }
        }
      }
    }
    activeStarLensFlare.update(camera, activeSun.position, occFactor);
  }

  function renderFrame() {
    if (bloomEnabled && composer) {
      if (bloomPass) {
        const baseStrength = (quality === 'ultra' ? 0.46 : 0.40) * (photoMode.active ? photoMode.bloomScale : 1.0);
        const inCockpit = !photoMode.active && (
          (cockpit.mode === 'first' && (phase === 'playing' || phase === 'warping'))
          || (hangarCockpitPreview && (phase === 'menu' || phase === 'loading'))
        );
        bloomPass.strength = inCockpit ? baseStrength * 0.62 : baseStrength;
        bloomPass.threshold = inCockpit ? 0.94 : 0.85;
      }
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  function tick(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);

    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    fpsFrames += 1;
    fpsAccum += rawDt;
    if (fpsAccum >= 0.5) {
      currentFps = Math.round(fpsFrames / fpsAccum);
      fpsFrames = 0;
      fpsAccum = 0;
      if (showFps) callbacks.onFps?.(currentFps);

      // Adaptive DPR scaling: keep flight silky-smooth on mobile/integrated GPUs without hurting Retina GPUs!
      if (phase === 'playing' && !paused && !photoMode.active) {
        if (currentFps < 38) {
          lowFpsStreak += 1;
          highFpsStreak = 0;
          if (lowFpsStreak >= 4 && currentDpr > 1.0) {
            currentDpr = Math.max(1.0, Number((currentDpr - 0.25).toFixed(2)));
            renderer.setPixelRatio(currentDpr);
            resize();
            lowFpsStreak = 0;
          }
        } else if (currentFps >= 55) {
          highFpsStreak += 1;
          lowFpsStreak = 0;
          const targetDpr = Math.min(window.devicePixelRatio || 1, adaptiveDprCap);
          if (highFpsStreak >= 8 && currentDpr < targetDpr - 0.05) {
            currentDpr = Math.min(targetDpr, Number((currentDpr + 0.25).toFixed(2)));
            renderer.setPixelRatio(currentDpr);
            resize();
            highFpsStreak = 0;
          }
        } else {
          lowFpsStreak = 0;
          highFpsStreak = 0;
        }
      }
    }

    // Update skybox & planetary motion (freeze orbital motion cleanly during Photo Mode!)
    const worldDt = photoMode.active ? 0 : dt;
    skybox.update(worldDt);
    skybox.mesh.position.copy(camera.position);

    if (activeSun) {
      activeSun.sunMat.uniforms.uTime.value += worldDt;
      activeSun.flareMat.uniforms.uTime.value += worldDt;
      activeSun.flare.lookAt(camera.position);
    }

    const elapsedSec = now * 0.001;
    for (const b of activeBodies) {
      if (b.updateBody) {
        b.updateBody(worldDt, elapsedSec);
      } else if (b.planetMat?.uniforms?.uTime) {
        b.planetMat.uniforms.uTime.value += worldDt;
      }
      if (b.holder && worldDt > 0) {
        b.holder.rotation.y += (b.rotationSpeed || 0.01) * worldDt;
        if (b.orbitParent && b.orbitRadius) {
          b.orbitAngle += (b.orbitSpeed || 0.006) * worldDt;
          const px = b.parentEntry ? b.parentEntry.position.x : 0;
          const py = b.parentEntry ? b.parentEntry.position.y : 0;
          const pz = b.parentEntry ? b.parentEntry.position.z : 0;
          b.holder.position.set(
            px + Math.cos(b.orbitAngle) * b.orbitRadius,
            py + (b.orbitBaseY || 0) + Math.sin(b.orbitAngle * 1.0) * b.orbitRadius * (b.orbitInclination || 0.05),
            pz + Math.sin(b.orbitAngle) * b.orbitRadius,
          );
        }
      }
    }

    // Update Interactive Aetheric Ley-Line Boost Gates & detect player fly-through overdrive!
    for (const gate of activeLeyGates) {
      gate.update(worldDt, elapsedSec);
      if (phase === 'playing' && !paused && !photoMode.active && !orbitalDescentState && gate.cooldown <= 0) {
        if (flight.state.position.distanceTo(gate.pos) <= gate.radius + 14) {
          gate.cooldown = 5.0;
          gate.triggerFlash();
          flight.applyImpulseBoost(280, 3.0);
          audio.playLeyGateChime?.();
          audio.playBoostSonicBoom?.();
          cockpit.addTrauma(0.28);
          gamepad.pulseRumble(0.4, 0.7, 220);
          callbacks.onBanner?.('LEY-LINE OVERDRIVE', `${gate.name} — Super-Boost Engaged!`, 2400);
        }
      }
    }

    // Update Shooting Cosmic Comets streaking across the star system
    for (const comet of activeComets) {
      comet.update(worldDt, elapsedSec);
    }

    for (const an of activeAnomalies) {
      an.update(worldDt, elapsedSec);
      if (phase === 'playing' && !paused && !photoMode.active && !an.isCollected()) {
        if (flight.state.position.distanceTo(an.position) < 115) {
          an.setCollected(true);
          const firstRecovery = campaign.collectRelic(an.id);
          if (firstRecovery) {
            score += 300;
            grantPilotReward({ xp: 180, shards: 180, reason: `Recovered ${an.name}` });
          }
          playerShield = Math.min(effectiveMaxShield, playerShield + effectiveMaxShield * 0.25);
          flight.state.boostEnergy = Math.min(100, flight.state.boostEnergy + 35);
          audio.playAnomalyCollect?.();
          callbacks.onBanner?.('COSMIC RELIC RECOVERED', firstRecovery ? `${an.name} (+300 PTS · +180 SHARDS)` : an.name);
          if (inSortieSector()) {
            sortieSession.relicIds.add(an.id);
            checkSortieCompletion();
          }
          const m = getCurrentMission();
          if (firstRecovery && m && m.objectiveType === 'collect-anomalies') {
            advanceMission(1);
          }
        }
      }
    }

    for (const ast of activeAsteroids) {
      ast.rotation.y += worldDt * 0.004;
    }

    scanWave.update(worldDt);
    playerAnimController?.update(worldDt);
    spaceDust.update(worldDt, flight.state.position, flight.state.velocity, phase === 'warping' ? 1.0 : flight.state.boostIntensity);

    // Update player shield hit flash & hexagonal impact ripple
    playerShieldHit = Math.max(0, playerShieldHit - dt * 2.4);
    if (playerShieldMat?.uniforms) {
      playerShieldMat.uniforms.uTime.value += dt;
      if (playerShieldMat.uniforms.uHitTime) {
        playerShieldMat.uniforms.uHitTime.value += dt;
      }
      if (playerShieldMat.uniforms.uHitStrength) {
        playerShieldMat.uniforms.uHitStrength.value = playerShieldHit;
      }
      if (playerShieldMat.uniforms.uOpacity) {
        playerShieldMat.uniforms.uOpacity.value = 0.14 + playerShieldHit * 0.55;
      }
    }
    playerShieldMesh.visible = playerShieldHit > 0.04 && cockpit.mode === 'third';

    // Update thruster plumes locally on each nozzle mesh so nozzles stay 100% welded to stern during Boost!
    const plumeThrottle = phase === 'menu' ? 0.35 : Math.max(0.15, Math.abs(flight.state.throttle));
    const plumeBoost = phase === 'warping' ? 1.0 : flight.state.boostIntensity;
    for (const pm of playerPlumeMaterials) {
      pm.uniforms.uTime.value += dt;
      pm.uniforms.uThrottle.value = plumeThrottle;
      pm.uniforms.uBoost.value = plumeBoost;
    }
    const localPlumeLen = 0.72 + plumeThrottle * 0.52 + plumeBoost * 0.88;
    for (const pmMesh of playerPlumeMeshes) {
      pmMesh.scale.z = localPlumeLen;
    }
    playerPlumesGroup.scale.set(1, 1, 1);

    // ── PHASE: MENU / HANGAR LIVE 3D SHOWCASE (EXTERIOR OR LIVE COCKPIT) ─
    if (phase === 'menu' || phase === 'loading') {
      shipFlightVFX.trailGroup.visible = false;
      shipFlightVFX.coneMesh.visible = false;
      const shipPos = flight.state.position;

      if (hangarCockpitPreview) {
        playerRoot.visible = false;
        hangarPlinthGroup.visible = false;
        cockpit.cockpitRoot.visible = true;

        // Aim live bridge interior cleanly toward Azeroth's sunlit crescent
        const primaryBody = activeBodies[0];
        if (primaryBody) {
          _hangarLookTarget.copy(primaryBody.position);
          _hangarLookTarget.x += (primaryBody.radius || 500) * 0.16;
          _hangarLookTarget.y += (primaryBody.radius || 500) * 0.06;
        } else {
          _hangarLookTarget.set(0, 0, 0);
        }
        _hangarLookMat.lookAt(shipPos, _hangarLookTarget, _hangarUp);
        _hangarPreviewQuat.setFromRotationMatrix(_hangarLookMat);

        cockpit.update(dt, {
          shipPosition: shipPos,
          shipQuaternion: _hangarPreviewQuat,
          throttle: 0.36,
          boosting: false,
          boostEnergy: 1.0,
          weaponHeat: 0,
          speed: 0,
          shieldPct: 1.0,
          hullPct: 1.0,
          shipName: selectedShip.name,
          systemName: currentSystem.name,
          enemies: [],
          planets: activeBodies,
          wingmen: [],
          lateralG: 0,
          verticalG: 0,
          evading: false,
          superBoostIntensity: 0,
        });
      } else {
        cockpit.cockpitRoot.visible = false;
        playerRoot.visible = true;
        hangarPlinthGroup.visible = true;
        if (!hangarDragging) {
          hangarYaw += dt * 0.24;
        }
        playerRoot.position.copy(shipPos);
        playerRoot.rotation.set(0, 0, Math.sin(now * 0.0012) * 0.05);

        // Gently hover & rotate golden holographic deck plinth ring beneath hero ship
        hangarPlinthGroup.position.set(shipPos.x, shipPos.y - hangarPlinthDropY, shipPos.z);
        plinthOuterRing.rotation.y += dt * 0.28;
        plinthInnerRing.rotation.y -= dt * 0.46;

        camera.position.set(
          shipPos.x + Math.sin(hangarYaw) * Math.cos(hangarPitch) * hangarDist,
          shipPos.y + Math.sin(hangarPitch) * hangarDist + 2.5,
          shipPos.z + Math.cos(hangarYaw) * Math.cos(hangarPitch) * hangarDist,
        );
        camera.up.set(0, 1, 0);
        camera.lookAt(shipPos.x, shipPos.y + 0.8, shipPos.z);
      }

      warpTunnel.update(dt, elapsedSec, camera);
      updateStarLensFlareOcclusion(0);
      renderFrame();
      return;
    }

    hangarPlinthGroup.visible = false;

    // ── PHASE: 9-SECOND CHOREOGRAPHED CINEMATIC INTRO ───────────────────
    if (phase === 'cinematic') {
      cockpit.cockpitRoot.visible = false;
      playerRoot.visible = true;
      cinematicTimer += dt;

      // 0.6s: Burning Legion Warp Rings tear open & enemy fleet arrives ahead of player!
      const sp = flight.state.position;
      const fwd = flight.getForward();
      const waveAnchor = sp.clone().addScaledVector(fwd, 380);
      if (!cinematicWaveSpawned && cinematicTimer >= 0.6) {
        cinematicWaveSpawned = true;
        combat.spawnWave({
          center: waveAnchor,
          count: 3,
          includeBattleship: true,
          includeCorvette: true,
        });
      }

      if (cinematicTimer < 3.4) {
        const t = cinematicTimer / 3.4;
        camera.position.set(
          waveAnchor.x - 160 + t * 220,
          waveAnchor.y + 70 - t * 35,
          waveAnchor.z + 180 - t * 140,
        );
        camera.lookAt(waveAnchor);
      } else if (cinematicTimer < 6.4) {
        if (!cinematicRoared) {
          cinematicRoared = true;
          playerAnimController?.playOneShot('Roar', { fade: 0.14 });
          callbacks.onCinematicCaption?.(
            selectedShip.name.toUpperCase(),
            'Dimensional thrusters igniting — intercept the Burning Legion vanguard!',
          );
        }
        const t = (cinematicTimer - 3.4) / 3.0;
        camera.position.set(
          sp.x + Math.cos(t * 2.2) * 19,
          sp.y + 5.5 - t * 2.2,
          sp.z + Math.sin(t * 2.2) * 19,
        );
        camera.lookAt(sp);
      } else {
        const t = Math.min(1, (cinematicTimer - 6.4) / 2.6);
        const chaseTarget = sp.clone().addScaledVector(fwd, -13.5).add(new THREE.Vector3(0, 3.2, 0));
        camera.position.lerp(chaseTarget, Math.min(1, dt * 4.5));
        camera.lookAt(sp.clone().addScaledVector(fwd, 25));
        if (t >= 1) {
          finishCinematic();
        }
      }

      playerRoot.updateMatrixWorld(true);
      shipFlightVFX.update(worldDt, elapsedSec, playerVisualHolder, playerWingOffsets, 0.35, 0, false, 0);
      combat.update(dt, { playerPos: flight.state.position, playerQuat: flight.state.quaternion, paused: false, rawDt: dt });
      warpTunnel.update(dt, elapsedSec, camera);
      updateStarLensFlareOcclusion(0);
      renderFrame();
      return;
    }

    // ── PHASE: WARP RINGS & AAA VOLUMETRIC WARP TUNNEL ──────────────────
    if (phase === 'warping' && warpState) {
      playerRoot.position.copy(flight.state.position);
      playerRoot.quaternion.copy(flight.state.quaternion);
      playerRoot.visible = cockpit.mode !== 'first';
      warpState.age += dt;
      const p = Math.min(1, warpState.age / warpState.duration);
      const fwd = flight.getForward();

      // Anchor concentric Burning Legion fel-green Warp Rings straight down the camera/ship corridor!
      warpRings.group.position.copy(flight.state.position).addScaledVector(fwd, 18);
      warpRings.group.quaternion.copy(flight.state.quaternion);
      const ringProg = p < 0.65 ? Math.min(1, p / 0.42) : Math.max(0, 1 - (p - 0.65) / 0.25);
      warpRings.update(dt, ringProg, '#44ff78');

      const tunnelProg = p > 0.22 ? Math.sin(Math.min(1, (p - 0.22) / 0.78) * Math.PI) : 0;
      warpTunnel.setIntensity(tunnelProg);

      if (!warpState.jumped && p >= 0.42) {
        warpState.jumped = true;
        audio.playWarpJump();
      }
      if (!warpState.swapped && p >= 0.68) {
        warpState.swapped = true;
        loadSystem(warpState.targetSystemId, {
          spawnEnemies: true,
          focusBodyId: warpState.focusBodyId,
          spawnWingmen: true,
        });
        shipFlightVFX.reset();
        warpTunnel.triggerExitFlash();
        audio.playWarpTunnel?.('exit');
        const m = getCurrentMission();
        if (m && m.objectiveType === 'warp-to-system' && m.targetSystemId === warpState.targetSystemId) {
          advanceMission(1);
        }
      }

      cockpit.update(dt, {
        shipPosition: flight.state.position,
        shipQuaternion: flight.state.quaternion,
        throttle: 1.0,
        boosting: true,
        speed: selectedShip.boostSpeed * 3.5,
        systemName: warpState.targetName,
        shipName: selectedShip.name,
        shieldPct: playerShield / effectiveMaxShield,
        hullPct: playerHull / effectiveMaxHull,
        wingmen: combat.getWingmen?.() || [],
        lateralG: 0,
        verticalG: 0,
        evading: false,
        superBoostIntensity: tunnelProg,
      });

      playerRoot.updateMatrixWorld(true);
      shipFlightVFX.update(dt, elapsedSec, playerVisualHolder, playerWingOffsets, 1.4, 1.0, false, tunnelProg);
      if (cockpit.mode === 'first') {
        shipFlightVFX.coneMesh.visible = false;
      }

      warpTunnel.update(dt, elapsedSec, camera);
      updateStarLensFlareOcclusion(tunnelProg);

      if (p >= 1) {
        const arrivedName = warpState.targetName;
        warpRings.setVisible(false);
        warpTunnel.setIntensity(0);
        warpState = null;
        setPhase('playing');
        callbacks.onBanner?.('WARP COMPLETE', `Entered ${arrivedName}`);
      }
      renderFrame();
      return;
    }

    // ── PHASE: LIVE FLIGHT & SPACE COMBAT ───────────────────────────────
    // Always guarantee player starship is visible in 3rd-person OR Photo Mode!
    playerRoot.position.copy(flight.state.position);
    playerRoot.quaternion.copy(flight.state.quaternion);
    playerRoot.visible = photoMode.active || cockpit.mode !== 'first';

    // Handle active Orbital Ascent Emergence fade-in after climbing out of a world's atmosphere
    if (orbitalAscentState) {
      orbitalAscentState.age += dt;
      const p = Math.min(1, orbitalAscentState.age / orbitalAscentState.duration);
      callbacks.onTransitionFx?.({
        mode: 'ascent-arrive',
        kind: 'ascent-arrive',
        progress: p,
        bodyName: orbitalAscentState.bodyName,
        color: orbitalAscentState.color,
      });
      if (p >= 1) {
        orbitalAscentState = null;
      }
    }

    // Handle active 1.45s Orbital Descent atmospheric re-entry dive into Flight Sim / Atlas
    if (orbitalDescentState) {
      orbitalDescentState.age += dt;
      const p = Math.min(1, orbitalDescentState.age / orbitalDescentState.duration);
      const diveTarget = orbitalDescentState.body.position;
      const toBody = diveTarget.clone().sub(flight.state.position).normalize();
      _diveMat.lookAt(flight.state.position, diveTarget, _hangarUp);
      _diveQuat.setFromRotationMatrix(_diveMat);
      flight.state.quaternion.slerp(_diveQuat, Math.min(1, dt * 4.5));
      flight.state.position.addScaledVector(toBody, dt * (240 + p * 520));
      playerRoot.position.copy(flight.state.position);
      playerRoot.quaternion.copy(flight.state.quaternion);

      const reentryIntensity = Math.sin(p * Math.PI) * 0.94;
      warpTunnel.setIntensity(reentryIntensity);
      cockpit.addTrauma((0.12 + p * 0.34) * dt * 10);
      callbacks.onTransitionFx?.({
        mode: 'reentry',
        kind: 'reentry',
        progress: p,
        bodyName: orbitalDescentState.body.name,
        color: orbitalDescentState.body.atmosphereColor || '#54d0ff',
      });
      if (p >= 1 && !orbitalDescentState.navigated) {
        orbitalDescentState.navigated = true;
        const url = orbitalDescentState.destUrl;
        warpTunnel.setIntensity(0);
        orbitalDescentState = null;
        if (typeof window !== 'undefined' && url) {
          window.location.assign(url);
        }
      }
    }

    let mpHud = null;
    const obstacles = activeSun ? [...activeBodies, activeSun] : activeBodies;
    const shipCollisionRadius = Math.max(8, (selectedShip.baseLength || 16) * 0.42);
    bastionCooldown = Math.max(0, bastionCooldown - dt);
    blinkEvasionTimer = Math.max(0, blinkEvasionTimer - dt);
    collisionFeedbackCd = Math.max(0, collisionFeedbackCd - dt);

    // Micro-hitstop time dilation on capital/ace kills (camera & UI stay unscaled buttery-smooth!)
    const timeScale = (phase === 'playing' && !paused && !photoMode.active && combat.getTimeScale)
      ? combat.getTimeScale()
      : 1;
    const simDt = dt * timeScale;

    if (phase === 'playing' && !paused && !photoMode.active && !orbitalDescentState) {
      // Poll Web Gamepad / HOTAS seamlessly alongside Keyboard & Mouse
      const gp = gamepad.poll();
      if (gp.connected) {
        if (gp.powerModeEdge) {
          flight.setPowerMode(gp.powerModeEdge);
          audio.playUiClick?.();
        }
        if (gp.missile) fireSecondaryMissile();
        if (gp.ultimate) fireSignatureUltimate();
        if (gp.cycleTarget) cycleTarget();
        if (gp.scan) triggerOrbitalScan();
        if (gp.toggleCockpit) {
          const next = cockpit.toggleMode();
          audio.setCameraMode?.(next);
          callbacks.onCameraChange?.(next);
        }
      }

      const combinedPitch = (input.pitch || 0) + (gp.connected ? gp.pitch : 0);
      const pitchVal = invertPitch ? -combinedPitch : combinedPitch;
      const mouseYVal = invertPitch ? -input.mouseY : input.mouseY;
      const combinedYaw = (input.yaw || 0) + (gp.connected ? gp.yaw : 0);
      const combinedRoll = (input.roll || 0) + (gp.connected ? gp.roll : 0);
      const combinedStrafeY = (input.strafeY || 0) + (gp.connected ? gp.strafeY : 0);
      const combinedBoost = Boolean(input.boost || (gp.connected && gp.boost));
      const combinedBrake = Boolean(input.brake || (gp.connected && gp.brake));
      const combinedFire = Boolean(input.firePrimary || (gp.connected && gp.firePrimary));

      flight.update(simDt, {
        mouseX: input.mouseX,
        mouseY: mouseYVal,
        pitch: pitchVal,
        yaw: combinedYaw,
        roll: combinedRoll,
        throttleDelta: input.throttleDelta,
        strafeX: input.strafeX,
        strafeY: combinedStrafeY,
        boost: combinedBoost,
        brake: combinedBrake,
        mouseSteerEnabled: input.mouseSteerEnabled,
      });

      // SOLID PLANETARY / MOON / SUN / SLAB COLLISION ENFORCEMENT & SEAMLESS NO MAN'S SKY ATMOSPHERIC ENTRY!
      if (orbitalAscentGrace > 0) {
        orbitalAscentGrace = Math.max(0, orbitalAscentGrace - dt);
      }
      const col = flight.resolveCollisions(obstacles, shipCollisionRadius);
      let autoDescentTriggered = false;
      if (col.collided || col.proximityWarning) {
        const wb = col.body || col.warningBody;
        const maxWarnDist = Math.max(75, (wb?.radius || 220) * 0.22);
        const normProx = col.collided
          ? 1.0
          : Math.max(0, Math.min(1, 1 - Math.max(0, col.minClearance || 0) / maxWarnDist));
        const locale = typeof document !== 'undefined'
          ? (document.querySelector('[data-space-root]')?.dataset?.locale || 'en')
          : 'en';
        const descentRoute = wb && wb.type !== 'sun'
          ? getOrbitalDescentRoute(wb, locale, {
              shipId: selectedShip.id,
              systemId: currentSystem.id,
              cameraMode: cockpit.mode === 'first' ? 'first' : 'third',
            })
          : null;
        lowOrbitState = {
          active: true,
          body: wb,
          altitudeKm: Math.max(1, Math.round((col.minClearance || 0) * 0.45)),
          intensity: normProx,
          color: col.isSun ? '#ff9d3b' : (wb?.atmosphereColor || '#52d2ff'),
          isSun: Boolean(col.isSun),
          descentRoute,
        };
        if (normProx > 0.35) {
          cockpit.addTrauma(normProx * 0.08 * dt * 10);
        }

        // Seamless No Man's Sky-style auto-entry: diving nose-first into ANY planet/moon/world
        // smoothly breaches the atmosphere straight into live planetary flight (zero bounce, zero damage!).
        if (!col.isSun && wb && descentRoute?.supportsAtmosphericFlight && orbitalAscentGrace <= 0
          && !sortieInProgress() && !multiplayer.getState().active) {
          const toBodyDir = wb.position.clone().sub(flight.state.position).normalize();
          const fwdDir = flight.getForward();
          const diveDot = fwdDir.dot(toBodyDir);
          const inwardSpeed = flight.state.velocity.dot(toBodyDir);
          const entryInterfaceDist = Math.max(24, (wb.radius || 220) * 0.055);
          const breachingAtmo = (col.collided && diveDot > 0.22)
            || ((col.minClearance || 999) <= entryInterfaceDist && diveDot > 0.46 && inwardSpeed > 40);
          if (breachingAtmo) {
            autoDescentTriggered = Boolean(triggerOrbitalDescent(wb, { useFlightSim: true }));
          }
        }
      } else {
        lowOrbitState = {
          active: false,
          body: null,
          altitudeKm: 999,
          intensity: 0,
          color: '#48c2ff',
          isSun: false,
          descentRoute: null,
        };
      }

      if (col.collided && !autoDescentTriggered) {
        if (col.isSun) {
          playerShieldHit = Math.max(playerShieldHit, 0.85);
          cockpit.addTrauma(Math.min(0.7, 0.25 + (col.impactSpeed || 0) / 360));
          gamepad.pulseRumble(0.45, 0.75, 180);
          applyPlayerDamage(48 * dt * 8, { isCollision: true });
          if (collisionFeedbackCd <= 0) {
            collisionFeedbackCd = 1.6;
            audio.playShieldHit?.();
            callbacks.onBanner?.(
              'SOLAR CORONA DEFLECTION',
              `Thermal shields deflecting off ${col.body?.name || 'Star'} — pull away!`,
              2400,
            );
          }
        } else {
          // Tangential low-orbit skim: smooth atmospheric buffet without jarring hull damage
          cockpit.addTrauma(Math.min(0.28, 0.10 + (col.impactSpeed || 0) / 620));
          if (collisionFeedbackCd <= 0) {
            collisionFeedbackCd = 1.8;
            callbacks.onBanner?.(
              'UPPER ATMOSPHERE SKIM',
              `Nose down to enter ${col.body?.name || 'Planet'} atmosphere · or press [Enter]`,
              2400,
            );
          }
        }
      }

      // Trigger authentic WoW `Roar` glTF animation + Sonic Boom + Blink Afterburner capstone on Boost edge!
      if (flight.state.isBoosting && !prevBoosting) {
        playerAnimController?.playOneShot('Roar', { fade: 0.14 });
        audio.playBoostSonicBoom?.();
        gamepad.pulseRumble(0.25, 0.4, 140);
        if (progression.getModifiers().hasBlinkBoost) {
          blinkEvasionTimer = 1.0;
        }
      }
      prevBoosting = flight.state.isBoosting;

      playerRoot.position.copy(flight.state.position);
      playerRoot.quaternion.copy(flight.state.quaternion);
      const visualRoll = -(flight.state.bankAngle || 0) + (flight.state.barrelRollAngle || 0);
      playerVisualHolder.rotation.set(flight.state.pitchAngle || 0, 0, visualRoll);
      playerPlumesGroup.rotation.set(flight.state.pitchAngle || 0, 0, visualRoll);
      playerRoot.visible = cockpit.mode === 'third';

      // Power Triangle + Talent Progression Modifiers
      const mods = progression.getModifiers();
      const pwr = flight.getPowerState();
      const triBoost = mods.powerTriangleBoost || 1;
      const shdRegenMul = (1 + (pwr.multipliers.shdRegen - 1) * triBoost) * mods.shieldRegen;
      const wepCoolMul = (1 + (pwr.multipliers.wepCooling - 1) * triBoost) * mods.weaponCooling;
      const wepDmgMul = (1 + (pwr.multipliers.wepDamage - 1) * triBoost) * mods.cannonDamage;

      // Shield regeneration
      if (shieldRegenDelay > 0) {
        shieldRegenDelay = Math.max(0, shieldRegenDelay - dt);
      } else if (playerShield < effectiveMaxShield) {
        playerShield = Math.min(effectiveMaxShield, playerShield + (selectedShip.shieldRegen || 35) * shdRegenMul * dt);
      }

      // Cooldowns & Weapon Heat
      primaryCooldown = Math.max(0, primaryCooldown - dt);
      missileCooldown = Math.max(0, missileCooldown - dt);
      ultCooldown = Math.max(0, ultCooldown - dt);

      if (combinedFire && primaryCooldown <= 0 && weaponHeat < 0.96) {
        const fireRate = selectedShip.primaryWeapon?.fireRate || 6.0;
        primaryCooldown = 1 / fireRate;
        weaponHeat = Math.min(1, weaponHeat + 0.068);
        const boltHex = new THREE.Color(selectedShip.primaryWeapon?.color || selectedShip.accentColor || '#ffe285').getHex();
        const boltDmg = selectedShip.primaryWeapon?.damage || 40;
        combat.firePrimary({
          shipPos: flight.state.position,
          shipQuat: flight.state.quaternion,
          color: boltHex,
          damage: boltDmg,
          dual: true,
          damageMultiplier: wepDmgMul,
        });
        if (multiplayer.getState().active) {
          const fwd = flight.getForward();
          multiplayer.reportFire({ kind: 'cannon', pos: flight.state.position, dir: fwd, color: boltHex });
          // Instant laser hit-cone check against nearby online opponents / Ace Bots
          for (const rt of multiplayer.getRemoteTargets()) {
            const toT = rt.position.clone().sub(flight.state.position);
            const d = toT.length();
            if (d > 980 || d < 8) continue;
            const dot = toT.divideScalar(d).dot(fwd);
            const hitAngle = Math.cos(Math.atan2(rt.radius * 1.85, d));
            if (dot >= Math.min(0.996, hitAngle)) {
              multiplayer.applyLocalDamageToRemote(rt.id, Math.round(boltDmg * wepDmgMul), 'Plasma Cannons');
              break;
            }
          }
        }
        cockpit.triggerWeaponFire?.(0.024);
      } else {
        weaponHeat = Math.max(0, weaponHeat - dt * 0.34 * wepCoolMul);
      }

      // Dynamic Missile Lock Tone when tracking an enemy inside forward seeker cone
      const fwdForLock = flight.getForward();
      const lockCandidate = missileCooldown <= 0 ? combat.getActiveTarget(flight.state.position, fwdForLock) : null;
      const lockWorldPos = lockCandidate ? (lockCandidate.worldPos || lockCandidate.position) : null;
      let lockingOn = false;
      if (lockCandidate && lockCandidate.alive && lockWorldPos) {
        _threatLocalDir.subVectors(lockWorldPos, flight.state.position);
        const lockDist = _threatLocalDir.length();
        if (lockDist > 18 && lockDist < 1350) {
          const lockDot = _threatLocalDir.multiplyScalar(1 / lockDist).dot(fwdForLock);
          if (lockDot > 0.88) {
            lockingOn = true;
            if (lockCandidate.id !== missileLockTargetId) {
              missileLockTargetId = lockCandidate.id;
              missileLockProgress = 0.16;
            }
            missileLockProgress = Math.min(1.0, missileLockProgress + dt * 0.85);
            audio.playMissileLockTone?.(missileLockProgress);
          }
        }
      }
      if (!lockingOn) {
        missileLockProgress = Math.max(0, missileLockProgress - dt * 2.2);
        if (missileLockProgress <= 0.01) missileLockTargetId = null;
      }

      // Low-Hull Cockpit Emergency Klaxon Alarm
      if (effectiveMaxHull > 0 && playerHull / effectiveMaxHull < 0.32) {
        audio.playLowHullAlarm?.();
      }

      // Engine Audio (with maneuvering RCS thruster puff modulation!)
      audio.updateEngine(
        flight.getSpeedRatio(),
        flight.state.boostIntensity,
        flight.state.throttle,
        flight.state.turnIntensity || 0,
      );

      // Update Combat AI, Capital Boss, Wingmen, Flares, Projectiles, Shattering & Planet Obstacle Avoidance
      combat.update(simDt, {
        playerPos: flight.state.position,
        playerQuat: flight.state.quaternion,
        playerRadius: (selectedShip.baseLength || 16) * 0.34,
        playerVelocity: flight.state.velocity,
        paused: false,
        obstacles,
        playerShield,
        rawDt: dt,
      });
    }

    // Update Ship Wingtip Contrail Ribbons & Mach Boost Shock-Cone (hide cone in 1st-person cockpit!)
    playerRoot.updateMatrixWorld(true);
    shipFlightVFX.update(
      worldDt,
      elapsedSec,
      playerVisualHolder,
      playerWingOffsets,
      flight.getSpeedRatio(),
      flight.state.boostIntensity,
      Boolean(flight.state.evading),
      flight.state.superBoostIntensity || 0,
    );
    if (!photoMode.active && cockpit.mode === 'first') {
      shipFlightVFX.coneMesh.visible = false;
    }

    // Update Camera, Photo Mode & 3D Interior Cockpit MFDs
    const w = Math.max(1, viewport.clientWidth || window.innerWidth);
    const h = Math.max(1, viewport.clientHeight || window.innerHeight);

    if (phase === 'playing' && multiplayer.getState().active) {
      mpHud = multiplayer.update(photoMode.active ? 0 : dt, {
        playerPos: flight.state.position,
        playerQuat: flight.state.quaternion,
        playerVel: flight.state.velocity,
        hull: playerHull,
        maxHull: effectiveMaxHull,
        shield: playerShield,
        maxShield: effectiveMaxShield,
        boosting: flight.state.isBoosting,
        throttle: flight.state.throttle,
        camera,
        width: w,
        height: h,
        obstacles,
      });
    }

    const combatHud = combat.getHudTelemetry({
      camera,
      playerPos: flight.state.position,
      playerQuat: flight.state.quaternion,
      width: w,
      height: h,
    });

    const pwrState = flight.getPowerState();
    const activeWingmen = combat.getWingmen?.() || [];
    const cockpitBarrelSway = flight.state.evading ? Math.sin(flight.state.barrelRollAngle || 0) * 0.45 : 0;
    cockpit.update(dt, {
      shipPosition: flight.state.position,
      shipQuaternion: flight.state.quaternion,
      pitchInput: (invertPitch ? -input.pitch : input.pitch) - input.mouseY * 0.75,
      yawInput: input.yaw - input.mouseX * 0.75,
      rollInput: input.roll + cockpitBarrelSway,
      throttle: Math.max(0, flight.state.throttle),
      boosting: flight.state.isBoosting,
      boostEnergy: flight.state.boostEnergy / 100,
      firing: input.firePrimary,
      weaponHeat,
      speed: flight.state.speed,
      shieldPct: playerShield / effectiveMaxShield,
      hullPct: playerHull / effectiveMaxHull,
      shipName: selectedShip.name,
      systemName: currentSystem.name,
      enemies: combat.enemies,
      wingmen: activeWingmen,
      planets: activeBodies,
      target: combatHud.target,
      targetDistance: combatHud.targetDistance,
      powerState: pwrState,
      boss: combatHud.boss,
      lateralG: flight.state.lateralG || 0,
      verticalG: flight.state.verticalG || 0,
      evading: Boolean(flight.state.evading),
      superBoostIntensity: flight.state.superBoostIntensity || 0,
      proximityWarning: lowOrbitState.active
        ? {
            active: true,
            type: lowOrbitState.isSun ? 'sun' : 'planet',
            bodyName: lowOrbitState.body?.name || '',
            solarHeat: lowOrbitState.isSun,
          }
        : null,
      photoMode: photoMode.active ? photoMode : null,
    });

    // Sync Warp Tunnel (for exit shockwave flash & orbital re-entry) + Star Lens Flare after camera update
    warpTunnel.update(dt, elapsedSec, camera);
    updateStarLensFlareOcclusion(orbitalDescentState ? 0.65 : 0);

    // Push HUD Telemetry at ~30 Hz for smooth zero-jank DOM updates
    hudTick += dt;
    if (phase === 'playing' && hudTick >= 0.032) {
      hudTick = 0;
      const scanInfo = findNearestScannableBody();
      const projectedBodies = activeBodies.map((b) => {
        const v = b.position.clone().project(camera);
        const inFront = v.z < 1.0;
        const x = (v.x * 0.5 + 0.5) * w;
        const y = (-v.y * 0.5 + 0.5) * h;
        return {
          id: b.id,
          name: b.name,
          dist: Math.round(flight.state.position.distanceTo(b.position)),
          x,
          y,
          inFront,
          onScreen: inFront && x > 40 && x < w - 40 && y > 40 && y < h - 40,
        };
      });

      const projectedAnomalies = activeAnomalies
        .filter(an => !an.isCollected())
        .map((an) => {
          const v = an.position.clone().project(camera);
          const inFront = v.z < 1.0;
          const x = (v.x * 0.5 + 0.5) * w;
          const y = (-v.y * 0.5 + 0.5) * h;
          return {
            id: an.id,
            name: an.name,
            dist: Math.round(flight.state.position.distanceTo(an.position)),
            x,
            y,
            inFront,
            onScreen: inFront && x > 40 && x < w - 40 && y > 40 && y < h - 40,
          };
        });

      const fwd = flight.getForward();
      const headingDeg = ((Math.atan2(fwd.x, -fwd.z) * 180) / Math.PI + 360) % 360;

      callbacks.onHudUpdate?.({
        speed: Math.round(flight.state.speed),
        throttle: Math.max(0, flight.state.throttle),
        boostPct: flight.state.boostEnergy / 100,
        shieldPct: playerShield / effectiveMaxShield,
        hullPct: playerHull / effectiveMaxHull,
        weaponHeat,
        missileCooldown,
        ultCooldown,
        ultName: selectedShip.ultimateName || 'ULTIMATE',
        headingDeg,
        systemName: currentSystem.name,
        nearestBody: scanInfo.body || scanInfo.nearest,
        scannableBody: scanInfo.body,
        lowOrbit: lowOrbitState,
        powerState: pwrState,
        boss: combatHud.boss,
        progression: progression.getState(),
        sortie: sortieSession
          ? {
              spec: sortieSession.spec,
              elapsedSec: sortieSession.completed ? Math.round(sortieSession.elapsedSec)
                : Math.round((Date.now() - sortieSession.startedAt) / 1000),
              kills: sortieSession.kills,
              relics: sortieSession.relicIds.size,
              scannedTarget: sortieSession.scannedTarget,
              bossDefeated: sortieSession.bossDefeated,
              completed: sortieSession.completed,
            }
          : null,
        multiplayer: mpHud,
        photoMode: { ...photoMode },
        gamepadConnected: gamepad.isConnected(),
        score,
        kills,
        scannedCount: scannedBodies.size,
        relicCount: collectedAnomalies.size,
        mission: getCurrentMission(),
        missionProgress: campaign.progress,
        combatHud,
        projectedBodies,
        projectedAnomalies,
        cameraMode: cockpit.mode,
        flareCharges: flight.state.flareCharges ?? 3,
        flareMaxCharges: flight.state.flareMaxCharges ?? 3,
        flareRechargePct: flight.state.flareRechargePct ?? 1,
        evading: Boolean(flight.state.evading),
        barrelRollCooldownPct: flight.state.barrelRollCooldownPct ?? 0,
        superBoostIntensity: flight.state.superBoostIntensity ?? 0,
        wingmenCount: activeWingmen.length,
        hangarCockpitPreview,
        width: w,
        height: h,
      });
    }

    renderFrame();
  }

  // Initial boot sequence (gracefully yields if launchFromOrbit / immediate launch was invoked!)
  function boot() {
    if (disposed) return;
    callbacks.onLoadProgress?.(25, 'Synthesizing Cosmic Nebulae & Starfields...');
    if (!externalLaunchRequested) {
      selectShip(PLAYABLE_SHIPS[0].id).catch(callbacks.onLaunchFailure);
    }
    callbacks.onLoadProgress?.(65, 'Charting Azeroth, Twin Moons & Orbital Spires...');
    if (!externalLaunchRequested) {
      loadSystem('azeroth-system', { spawnEnemies: false });
    }
    callbacks.onLoadProgress?.(100, 'Astrolabe Locked — Ready for Launch');
    rafId = requestAnimationFrame(tick);
    setTimeout(() => {
      if (!disposed && phase === 'loading' && !externalLaunchRequested) setPhase('menu');
    }, 320);
  }

  // Let the UI finish wiring callbacks before loadSystem announces a change.
  Promise.resolve().then(boot).catch(callbacks.onLaunchFailure);

  return {
    THREE,
    scene,
    camera,
    renderer,
    audio,
    cockpit,
    combat,
    flight,
    progression,
    multiplayer,
    gamepad,
    input,
    atlasDiscoveries,
    chartedSystems,
    scannedBodies,
    collectedAnomalies,
    get phase() { return phase; },
    get selectedShip() { return selectedShip; },
    get currentSystem() { return currentSystem; },
    get quality() { return quality; },
    get lowOrbit() { return lowOrbitState; },
    get photoMode() { return photoMode; },
    get hangarCockpitPreview() { return hangarCockpitPreview; },
    setPhase,
    setPaused(v) { paused = Boolean(v); },
    setQuality: applyQuality,
    setBloom(v) { bloomEnabled = Boolean(v); },
    setInvertPitch(v) { invertPitch = Boolean(v); },
    setShowFps(v) { showFps = Boolean(v); },
    selectShip,
    loadSystem,
    startCinematic,
    finishCinematic,
    startImmediate,
    respawnPlayer,
    triggerWarp,
    warpToBody,
    triggerOrbitalScan,
    triggerOrbitalDescent,
    launchFromOrbit,
    triggerBarrelRoll,
    triggerFlare,
    setHangarCockpitPreview,
    fireSecondaryMissile,
    fireSignatureUltimate,
    demoExplosion,
    cycleTarget,
    setPowerMode(mode) {
      flight.setPowerMode(mode);
      audio.playUiClick?.();
      return flight.getPowerState();
    },
    spawnCapitalBoss(opts = {}) {
      const fwd = flight.getForward();
      const center = opts.center || flight.state.position.clone().addScaledVector(fwd, 520);
      return combat.spawnCapitalBoss({
        systemId: opts.systemId || currentSystem.id,
        type: opts.type || null,
        center,
      });
    },
    startDailySortie,
    savedSortie: () => getResumableSortie()?.spec || null,
    joinMultiplayer({ roomId, systemId, callsign, fillBots = true } = {}) {
      externalLaunchRequested = true;
      exitHangarPreviewIfNeeded();
      saveSortieCheckpoint();
      sortieSession = null;
      const targetSys = systemId || currentSystem.id;
      loadSystem(targetSys, { spawnEnemies: false, spawnBoss: false });
      combat.clearAll();
      resetPlayerForLaunch();
      cockpit.snapToShip(flight.state.position, flight.state.quaternion);
      shipFlightVFX.reset();
      setPhase('playing');
      return multiplayer.joinRoom({
        roomId: roomId || targetSys,
        systemId: targetSys,
        callsign,
        shipId: selectedShip.id,
        fillBots,
      });
    },
    leaveMultiplayer() {
      multiplayer.leaveRoom();
      loadSystem(currentSystem.id, { spawnEnemies: true, spawnWingmen: true });
    },
    sendMpEmote(text) {
      multiplayer.sendEmote(text);
    },
    setPhotoMode(active) {
      photoMode.active = Boolean(active);
      if (photoMode.active) {
        photoMode.yaw = 0.55;
        photoMode.pitch = 0.16;
        photoMode.distance = 15.5;
        photoMode.roll = 0;
        photoMode.fov = 54;
        photoMode.bloomScale = 1.0;
      }
      callbacks.onPhotoModeChange?.({ ...photoMode });
      return { ...photoMode };
    },
    updatePhotoMode(patch = {}) {
      if (typeof patch.yaw === 'number') photoMode.yaw = patch.yaw;
      if (typeof patch.pitch === 'number') photoMode.pitch = THREE.MathUtils.clamp(patch.pitch, -1.25, 1.25);
      if (typeof patch.distance === 'number') photoMode.distance = THREE.MathUtils.clamp(patch.distance, 7, 45);
      if (typeof patch.roll === 'number') photoMode.roll = THREE.MathUtils.clamp(patch.roll, -0.75, 0.75);
      if (typeof patch.fov === 'number') photoMode.fov = THREE.MathUtils.clamp(patch.fov, 28, 92);
      if (typeof patch.bloomScale === 'number') photoMode.bloomScale = THREE.MathUtils.clamp(patch.bloomScale, 0, 2.0);
      return { ...photoMode };
    },
    handlePhotoDrag(dx, dy) {
      if (!photoMode.active) return;
      photoMode.yaw -= dx * 0.008;
      photoMode.pitch = THREE.MathUtils.clamp(photoMode.pitch + dy * 0.006, -1.2, 1.2);
    },
    capturePhotoPoster() {
      // Render synchronously right before canvas readback so screenshot is 100% crisp!
      renderFrame();
      try {
        return renderer.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    },
    setCameraMode(m) {
      const next = cockpit.setMode(m);
      audio.setCameraMode?.(next);
      callbacks.onCameraChange?.(next);
      return next;
    },
    toggleCameraMode() {
      const next = cockpit.toggleMode();
      audio.setCameraMode?.(next);
      callbacks.onCameraChange?.(next);
      return next;
    },
    handleHangarDrag(dx, dy, active) {
      if (hangarCockpitPreview) {
        cockpit.handleOrbitPointer?.(dx, dy, active);
        return;
      }
      hangarDragging = Boolean(active);
      if (active) {
        hangarYaw -= dx * 0.008;
        hangarPitch = THREE.MathUtils.clamp(hangarPitch + dy * 0.006, -0.45, 0.85);
      }
    },
    handleHangarZoom(deltaY) {
      if (hangarCockpitPreview) return;
      hangarDist = THREE.MathUtils.clamp(hangarDist + deltaY * 0.012, 5.5, 24);
    },
    spawnWave(opts = {}) {
      const fwd = flight.getForward();
      return combat.spawnWave({
        center: flight.state.position.clone().addScaledVector(fwd, 320),
        count: opts.count ?? 4,
        includeBattleship: opts.includeBattleship ?? true,
        includeCorvette: opts.includeCorvette ?? true,
      });
    },
    getState() {
      const pState = progression.getState();
      const mpState = multiplayer.getState();
      return {
        phase,
        cameraMode: cockpit.mode,
        hangarCockpitPreview,
        shipId: selectedShip.id,
        shipName: selectedShip.name,
        systemId: currentSystem.id,
        systemName: currentSystem.name,
        hull: Math.round(playerHull),
        maxHull: effectiveMaxHull,
        shield: Math.round(playerShield),
        maxShield: effectiveMaxShield,
        speed: Math.round(flight.state.speed),
        score,
        kills,
        level: pState.level,
        shards: pState.shards,
        talentPoints: pState.talentPoints,
        powerMode: flight.getPowerState().mode,
        flareCharges: flight.state.flareCharges ?? 3,
        wingmenCount: (combat.getWingmen?.() || []).length,
        hasBoss: Boolean(combat.getActiveBoss()),
        lowOrbit: lowOrbitState.active ? lowOrbitState.body?.id : null,
        photoMode: photoMode.active,
        multiplayer: mpState.active ? { roomId: mpState.roomId, pilots: mpState.pilotCount, transport: mpState.transport } : null,
        enemies: combat.enemies.filter(e => e.alive).length,
        chartedSystems: [...chartedSystems],
        scannedBodies: [...scannedBodies],
        fps: currentFps,
        quality,
      };
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pagehide', saveSortieCheckpoint);
      disposeSystem();
      warpTunnel.dispose?.();
      shipFlightVFX.dispose?.();
      plinthOuterGeo.dispose();
      plinthOuterMat.dispose();
      plinthInnerGeo.dispose();
      plinthInnerMat.dispose();
      plinthDiscGeo.dispose();
      plinthDiscMat.dispose();
      plinthTickGeo.dispose();
      plinthTickMat.dispose();
      multiplayer.dispose();
      audio.dispose();
      renderer.dispose();
    },
  };
}
