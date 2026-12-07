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
  MISSIONS,
  PLAYABLE_SHIPS,
  SIGHTINGS_STORAGE_KEY,
  STAR_SYSTEMS,
  getShipById,
  getSystemById,
} from './cosmos-data.js';
import { createFlightController } from './flight-physics.js';
import {
  createEnginePlumeMaterial,
  createHyperspaceTunnel,
  createOrbitalScanWave,
  createShieldBubbleMaterial,
  createSpaceDustField,
  createSpaceSkybox,
  createSunCoronaMaterial,
  createSunFlareMaterial,
  createWarpRingsSystem,
} from './shaders.js';
import { createSpaceAudio, INTRO_VOICEOVER } from './audio.js';
import { createCelestialBody3D, createCosmicAnomaly } from './world-builders.js';
import { createCockpitAndCamera } from './cockpit.js';
import { createCombatSystem, createModelAnimController } from './combat.js';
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

  // Paint soft painterly swirling cyan-azure Maelstrom vortex in the Great Sea center
  function drawMaelstromAndPoles() {
    const mx = w * 0.455;
    const my = h * 0.485;
    const mGlow = ctx.createRadialGradient(mx, my, 2, mx, my, 68);
    mGlow.addColorStop(0, 'rgba(215, 250, 255, 0.78)');
    mGlow.addColorStop(0.24, 'rgba(62, 206, 245, 0.56)');
    mGlow.addColorStop(0.58, 'rgba(18, 118, 198, 0.24)');
    mGlow.addColorStop(1, 'rgba(10, 44, 92, 0)');
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(mx, my, 68, 0, Math.PI * 2);
    ctx.fill();

    // Soft translucent misty sea-foam spiral wisps (no hard thick rings!)
    ctx.save();
    for (let arm = 0; arm < 5; arm++) {
      for (let t = 0; t < 26; t++) {
        const frac = t / 25;
        const a = arm * ((Math.PI * 2) / 5) + frac * 3.8;
        const r = 5 + frac * 54;
        const px = mx + Math.cos(a) * r;
        const py = my + Math.sin(a) * r * 0.86;
        const puffR = 4 + frac * 11;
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

    // Polar ice caps
    const northCap = ctx.createLinearGradient(0, 0, 0, 74);
    northCap.addColorStop(0, 'rgba(235, 246, 255, 0.92)');
    northCap.addColorStop(1, 'rgba(235, 246, 255, 0)');
    ctx.fillStyle = northCap;
    ctx.fillRect(0, 0, w, 74);

    const southCap = ctx.createLinearGradient(0, h, 0, h - 68);
    southCap.addColorStop(0, 'rgba(225, 240, 255, 0.86)');
    southCap.addColorStop(1, 'rgba(225, 240, 255, 0)');
    ctx.fillStyle = southCap;
    ctx.fillRect(0, h - 68, w, 68);
  }

  drawMaelstromAndPoles();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  atlasTextureCache.set('azeroth', tex);

  // Asynchronously composite ALL 7 REAL Blizzard Atlas continents cleanly clipped with zero parchment/text!
  const continentSpecs = [
    { id: 'kalimdor', url: '/src/adventure-kalimdor.webp', bounds: [0.055, 0.265, 0.315, 0.825], mode: 'mask' },
    { id: 'eastern-kingdoms', url: '/src/adventure-eastern-kingdoms-midnight.webp', bounds: [0.740, 0.255, 0.955, 0.805], mode: 'mask-ek' },
    { id: 'northrend', url: '/src/adventure-northrend.webp', bounds: [0.355, 0.045, 0.625, 0.315], mode: 'clip' },
    { id: 'pandaria', url: '/src/adventure-pandaria.webp', bounds: [0.365, 0.655, 0.595, 0.935], mode: 'clip' },
    { id: 'broken-isles', url: '/src/adventure-broken-isles.webp', bounds: [0.500, 0.285, 0.655, 0.535], mode: 'clip' },
    { id: 'kul-tiras', url: '/src/adventure-kul-tiras.webp', bounds: [0.625, 0.375, 0.765, 0.585], mode: 'clip' },
    { id: 'zandalar', url: '/src/adventure-zandalar.webp', bounds: [0.475, 0.530, 0.595, 0.720], mode: 'clip' },
  ];

  Promise.allSettled(
    continentSpecs.map(async (spec) => {
      const img = await loadHtmlImage(spec.url);
      let clipped;
      if (spec.mode === 'mask') {
        clipped = maskRegion(img, 'kalimdor', 'retail');
      } else if (spec.mode === 'mask-ek') {
        clipped = maskRegion(img, { id: 'eastern-kingdoms', midnightNorth: true }, 'retail');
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
      const dx = x0 * w;
      const dy = y0 * h;
      const dw = (x1 - x0) * w;
      const dh = (y1 - y0) * h;

      // Subtle turquoise coastal shelf aura under each authentic Blizzard continent
      ctx.save();
      ctx.shadowColor = 'rgba(46, 198, 226, 0.55)';
      ctx.shadowBlur = 18;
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

  function applyQuality(nextQuality) {
    quality = nextQuality || 'high';
    const maxDpr = quality === 'ultra' ? 2.0 : quality === 'high' ? 1.5 : 1.0;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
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

  // Skybox, Warp Rings, Hyperspace Tunnel & Orbital Scan Wave
  const skybox = createSpaceSkybox(THREE, 'azeroth');
  scene.add(skybox.mesh);

  const warpRings = createWarpRingsSystem(THREE);
  scene.add(warpRings.group);

  const hyperspaceTunnel = createHyperspaceTunnel(THREE);
  scene.add(hyperspaceTunnel.group);

  const scanWave = createOrbitalScanWave(THREE);
  scene.add(scanWave.mesh);

  const spaceDust = createSpaceDustField(THREE, quality === 'mobile' ? 320 : 720);
  scene.add(spaceDust.group);

  // Cockpit & Camera Rig
  const cockpit = createCockpitAndCamera({ THREE, scene, camera });

  // Atlas Celestial Sightings discovery set
  const atlasDiscoveries = readAtlasDiscoveries();

  // Player Ship State
  let selectedShip = PLAYABLE_SHIPS[0];
  let playerHull = selectedShip.maxHull;
  let playerShield = selectedShip.maxShield;
  let shieldRegenDelay = 0;
  let weaponHeat = 0;
  let primaryCooldown = 0;
  let missileCooldown = 0;
  let ultCooldown = 0;
  let score = 0;
  let kills = 0;
  let prevBoosting = false;

  const flight = createFlightController(THREE, selectedShip);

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
  let playerAnimController = null;
  let playerShieldMat = createShieldBubbleMaterial(THREE, selectedShip.secondaryColor || '#6be5ff');
  const playerShieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(11.5, 24, 18),
    playerShieldMat,
  );
  playerRoot.add(playerShieldMesh);
  let playerShieldHit = 0;

  // Hangar preview orbit state (framed tight & dramatic around the hero ship!)
  let hangarYaw = 0.62;
  let hangarPitch = 0.18;
  let hangarDist = 11.5;
  let hangarDragging = false;

  // Star System State
  let currentSystem = STAR_SYSTEMS[0];
  const systemGroup = new THREE.Group();
  scene.add(systemGroup);
  let activeBodies = [];
  let activeSun = null;
  let activeAsteroids = [];
  let activeAnomalies = [];
  const chartedSystems = new Set(STAR_SYSTEMS.filter(s => s.chartedByDefault).map(s => s.id));
  const scannedBodies = new Set();
  const collectedAnomalies = new Set();

  // Campaign Mission State
  let missionIndex = 0;
  let missionProgress = 0;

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
    onEnemyDestroyed(enemy) {
      kills += 1;
      score += enemy.score || 150;
      const m = MISSIONS[missionIndex];
      if (m) {
        if (m.objectiveType === 'destroy-enemies') {
          advanceMission(1);
        } else if (m.objectiveType === 'destroy-flagship' && enemy.type === 'battleship') {
          advanceMission(1);
        }
      }
    },
    onPlayerDamaged(amount) {
      if (phase !== 'playing') return;
      shieldRegenDelay = 3.2;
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
      if (rem > 0) {
        playerHull = Math.max(0, playerHull - rem);
        audio.playHullHit();
      }
      cockpit.triggerDamageFlash(rem > 0 ? 1.0 : 0.65);
      callbacks.onDamageFeedback?.();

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
    },
  });

  // ── MISSION ENGINE ────────────────────────────────────────────────────
  function getCurrentMission() {
    return MISSIONS[missionIndex] || null;
  }

  function advanceMission(delta = 1) {
    const m = getCurrentMission();
    if (!m) return;
    missionProgress = Math.min(m.targetCount, missionProgress + delta);
    if (missionProgress >= m.targetCount) {
      audio.playDiscoveryChime();
      callbacks.onBanner?.('DIRECTIVE COMPLETE', m.title);
      score += 500;
      missionIndex += 1;
      missionProgress = 0;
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

    // Compute stern exhaust nozzles strictly from the actual normalized hull bounding box!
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
    } else {
      offsets = [[-0.95, 0, 3.2], [0.95, 0, 3.2]];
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
    flight.setShip(ship);
    cockpit.setFaction(ship.faction);
    playerHull = ship.maxHull;
    playerShield = ship.maxShield;
    weaponHeat = 0;
    missileCooldown = 0;
    ultCooldown = 0;

    // Update shield bubble tint
    if (playerShieldMat?.uniforms?.uColor) {
      playerShieldMat.uniforms.uColor.value.set(ship.secondaryColor || ship.accentColor || '#6be5ff');
    }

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

      if (!gltf?.scene || selectedShip.id !== targetShipId) return;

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

      // Align stern thruster plumes, shield bubble, chase camera & hangar orbit tightly to true local GLB bounds!
      rebuildPlayerPlumes(ship, centeredBox);
      const normSize = new THREE.Vector3();
      centeredBox.getSize(normSize);
      const normRadius = Math.max(3.2, normSize.length() * 0.46);
      playerShieldMesh.scale.setScalar(Math.max(0.38, (normRadius * 1.24) / 11.5));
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
    while (systemGroup.children.length) {
      systemGroup.remove(systemGroup.children[0]);
    }
    activeBodies = [];
    activeSun = null;
    activeAsteroids = [];
    activeAnomalies = [];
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
  }

  function loadSystem(systemId, { spawnEnemies = true, focusBodyId = null } = {}) {
    disposeSystem();
    const sys = getSystemById(systemId);
    currentSystem = sys;
    chartedSystems.add(sys.id);

    skybox.setTheme(sys.skyboxTheme || 'azeroth', true);
    audio.setSystemMusic(sys.id, sys.musicTrack);

    // Build System Sun (scaled to monumental cosmic proportions)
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

      sunLight.color.set(sys.sun.color || '#fff0c2');
      sunLight.position.copy(sunGroup.position).normalize().multiplyScalar(5200);
      activeSun = { group: sunGroup, sunMat, flare, flareMat };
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
        color: cfg.atmosphereColor || '#68b8ff',
      };
      activeBodies.push(entry);
      bodyMap.set(cfg.id, entry);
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
      if (collectedAnomalies.has(relicId)) {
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
    }

    // Spawn system enemy waves
    if (spawnEnemies && Array.isArray(sys.enemyWaves)) {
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
        });
      }
    }

    callbacks.onSystemChanged?.(sys);
  }

  // ── WARP RINGS, DIRECT ORBITAL JUMP & HYPERSPACE ──────────────────────
  let warpState = null;

  function triggerWarp(targetSystemId, focusBodyId = null) {
    if (warpState) return;
    const dest = getSystemById(targetSystemId);
    if (!dest) return;
    // Immediately close Star Map / overlays & clear lingering combat debris so Warp Rings play unobstructed!
    callbacks.onBeforeWarp?.();
    combat.clearAll();
    audio.stopVoiceover?.();
    paused = false;
    audio.unlock();
    audio.playWarpCharge();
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
      callbacks.onBeforeWarp?.();
      paused = false;
      const target = activeBodies.find(b => b.id === bodyId);
      if (target) {
        audio.unlock();
        audio.playWarpExit();
        positionPlayerAtBody(target);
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
    audio.unlock();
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
    setPhase('playing');
    callbacks.onBanner?.('AZEROTH ORBITAL DEFENSE', 'Thrusters Online · Engage Hostiles or Scan Azeroth [F]');
  }

  function startImmediate() {
    audio.unlock();
    if (phase === 'loading' || phase === 'menu') {
      loadSystem('azeroth-system', { spawnEnemies: true });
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
    setPhase('playing');
  }

  function respawnPlayer() {
    playerHull = selectedShip.maxHull;
    playerShield = selectedShip.maxShield;
    weaponHeat = 0;
    loadSystem(currentSystem.id, { spawnEnemies: true });
    setPhase('playing');
  }

  function setPhase(next) {
    phase = next;
    callbacks.onPhaseChange?.(phase);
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

    const isNew = !scannedBodies.has(target.id);
    if (isNew) {
      scannedBodies.add(target.id);
      score += 250;
      audio.playDiscoveryChime();
      const m = getCurrentMission();
      if (m) {
        if (m.objectiveType === 'scan-body' && m.targetBodyId === target.id) {
          advanceMission(1);
        } else if (m.objectiveType === 'chart-worlds') {
          advanceMission(1);
        }
      }
    }
    callbacks.onLoreDossier?.(target, { voiceUrl });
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
    if (phase !== 'playing' || missileCooldown > 0) return false;
    missileCooldown = selectedShip.secondaryWeapon?.cooldown || 3.2;
    const fwd = flight.getForward();
    const target = combat.getActiveTarget(flight.state.position, fwd);
    const salvo = selectedShip.secondaryWeapon?.salvo || 2;
    for (let i = 0; i < salvo; i++) {
      combat.fireHomingMissile({
        shipPos: flight.state.position.clone().addScaledVector(flight.getRight(), (i - (salvo - 1) * 0.5) * 4.5),
        shipQuat: flight.state.quaternion,
        target,
        color: new THREE.Color(selectedShip.secondaryColor || '#7ef0ff').getHex(),
        damage: selectedShip.secondaryWeapon?.damage || 135,
      });
    }
    playerAnimController?.playOneShot('Attack', { fade: 0.12 });
    cockpit.triggerRecoil(0.05);
    return true;
  }

  function fireSignatureUltimate({ force = false } = {}) {
    if (phase !== 'playing') return false;
    if (!force && ultCooldown > 0) return false;
    ultCooldown = selectedShip.ultimateCooldown || 22;
    playerAnimController?.playOneShot('Cast', { fade: 0.12 });
    combat.triggerUltimate({
      type: selectedShip.ultimate || 'lights-judgment',
      shipPos: flight.state.position,
      shipQuat: flight.state.quaternion,
      color: new THREE.Color(selectedShip.accentColor || '#ffe285').getHex(),
    });
    cockpit.triggerRecoil(0.07);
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

  function renderFrame() {
    if (bloomEnabled && composer) {
      if (bloomPass) {
        const baseStrength = quality === 'ultra' ? 0.46 : 0.40;
        const inCockpit = cockpit.mode === 'first' && (phase === 'playing' || phase === 'warping');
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
    }

    // Update skybox & planetary motion
    skybox.update(dt);
    skybox.mesh.position.copy(camera.position);

    if (activeSun) {
      activeSun.sunMat.uniforms.uTime.value += dt;
      activeSun.flareMat.uniforms.uTime.value += dt;
      activeSun.flare.lookAt(camera.position);
    }

    const elapsedSec = now * 0.001;
    for (const b of activeBodies) {
      if (b.updateBody) {
        b.updateBody(dt, elapsedSec);
      } else if (b.planetMat?.uniforms?.uTime) {
        b.planetMat.uniforms.uTime.value += dt;
      }
      if (b.holder) {
        b.holder.rotation.y += (b.rotationSpeed || 0.01) * dt;
        if (b.orbitParent && b.orbitRadius) {
          b.orbitAngle += (b.orbitSpeed || 0.006) * dt;
          b.holder.position.x = Math.cos(b.orbitAngle) * b.orbitRadius;
          b.holder.position.z = Math.sin(b.orbitAngle) * b.orbitRadius;
        }
      }
    }

    for (const an of activeAnomalies) {
      an.update(dt, elapsedSec);
      if (phase === 'playing' && !paused && !an.isCollected()) {
        if (flight.state.position.distanceTo(an.position) < 115) {
          an.setCollected(true);
          collectedAnomalies.add(an.id);
          score += 300;
          playerShield = Math.min(selectedShip.maxShield, playerShield + selectedShip.maxShield * 0.25);
          flight.state.boostEnergy = Math.min(100, flight.state.boostEnergy + 35);
          audio.playAnomalyCollect?.();
          callbacks.onBanner?.('COSMIC RELIC RECOVERED', `${an.name} (+300 PTS)`);
          const m = getCurrentMission();
          if (m && m.objectiveType === 'collect-anomalies') {
            advanceMission(1);
          }
        }
      }
    }

    for (const ast of activeAsteroids) {
      ast.rotation.y += dt * 0.004;
    }

    scanWave.update(dt);
    playerAnimController?.update(dt);
    spaceDust.update(dt, flight.state.position, flight.state.velocity, phase === 'warping' ? 1.0 : flight.state.boostIntensity);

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

    // ── PHASE: MENU / HANGAR LIVE 3D SHOWCASE ───────────────────────────
    if (phase === 'menu' || phase === 'loading') {
      cockpit.cockpitRoot.visible = false;
      playerRoot.visible = true;
      if (!hangarDragging) {
        hangarYaw += dt * 0.24;
      }
      const shipPos = flight.state.position;
      playerRoot.position.copy(shipPos);
      playerRoot.rotation.set(0, 0, Math.sin(now * 0.0012) * 0.05);

      camera.position.set(
        shipPos.x + Math.sin(hangarYaw) * Math.cos(hangarPitch) * hangarDist,
        shipPos.y + Math.sin(hangarPitch) * hangarDist + 2.5,
        shipPos.z + Math.cos(hangarYaw) * Math.cos(hangarPitch) * hangarDist,
      );
      camera.up.set(0, 1, 0);
      camera.lookAt(shipPos.x, shipPos.y + 0.8, shipPos.z);
      renderFrame();
      return;
    }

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

      combat.update(dt, { playerPos: flight.state.position, playerQuat: flight.state.quaternion, paused: false });
      renderFrame();
      return;
    }

    // ── PHASE: WARP RINGS & HYPERSPACE JUMP ─────────────────────────────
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

      const tunnelProg = p > 0.28 ? Math.sin(Math.min(1, (p - 0.28) / 0.72) * Math.PI) : 0;
      hyperspaceTunnel.group.position.copy(camera.position);
      hyperspaceTunnel.group.quaternion.copy(camera.quaternion);
      hyperspaceTunnel.setColor('#3eff78', '#2fd4ff');
      hyperspaceTunnel.update(dt, tunnelProg);

      if (!warpState.jumped && p >= 0.42) {
        warpState.jumped = true;
        audio.playWarpJump();
      }
      if (!warpState.swapped && p >= 0.68) {
        warpState.swapped = true;
        loadSystem(warpState.targetSystemId, { spawnEnemies: true, focusBodyId: warpState.focusBodyId });
        audio.playWarpExit();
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
        shieldPct: playerShield / selectedShip.maxShield,
        hullPct: playerHull / selectedShip.maxHull,
      });

      if (p >= 1) {
        const arrivedName = warpState.targetName;
        warpRings.setVisible(false);
        hyperspaceTunnel.update(dt, 0);
        warpState = null;
        setPhase('playing');
        callbacks.onBanner?.('WARP COMPLETE', `Entered ${arrivedName}`);
      }
      renderFrame();
      return;
    }

    // ── PHASE: LIVE FLIGHT & SPACE COMBAT ───────────────────────────────
    // Always guarantee player starship is visible in 3rd-person mode (even if paused!)
    playerRoot.position.copy(flight.state.position);
    playerRoot.quaternion.copy(flight.state.quaternion);
    playerRoot.visible = cockpit.mode !== 'first';

    if (phase === 'playing' && !paused) {
      const pitchVal = invertPitch ? -input.pitch : input.pitch;
      const mouseYVal = invertPitch ? -input.mouseY : input.mouseY;

      flight.update(dt, {
        mouseX: input.mouseX,
        mouseY: mouseYVal,
        pitch: pitchVal,
        yaw: input.yaw,
        roll: input.roll,
        throttleDelta: input.throttleDelta,
        strafeX: input.strafeX,
        strafeY: input.strafeY,
        boost: input.boost,
        brake: input.brake,
        mouseSteerEnabled: input.mouseSteerEnabled,
      });

      // Trigger authentic WoW `Roar` glTF animation when hitting Afterburner Boost!
      if (flight.state.isBoosting && !prevBoosting) {
        playerAnimController?.playOneShot('Roar', { fade: 0.14 });
      }
      prevBoosting = flight.state.isBoosting;

      playerRoot.position.copy(flight.state.position);
      playerRoot.quaternion.copy(flight.state.quaternion);
      // Tactile Everspace-style visual ship banking & pitch lead while horizon stays steady!
      playerVisualHolder.rotation.set(flight.state.pitchAngle || 0, 0, -(flight.state.bankAngle || 0));
      playerPlumesGroup.rotation.set(flight.state.pitchAngle || 0, 0, -(flight.state.bankAngle || 0));
      // Hide external hull in 1st-person cockpit view so pilot looks cleanly through cockpit canopy
      playerRoot.visible = cockpit.mode === 'third';

      // Shield regeneration
      if (shieldRegenDelay > 0) {
        shieldRegenDelay = Math.max(0, shieldRegenDelay - dt);
      } else if (playerShield < selectedShip.maxShield) {
        playerShield = Math.min(selectedShip.maxShield, playerShield + (selectedShip.shieldRegen || 35) * dt);
      }

      // Cooldowns & Weapon Heat
      primaryCooldown = Math.max(0, primaryCooldown - dt);
      missileCooldown = Math.max(0, missileCooldown - dt);
      ultCooldown = Math.max(0, ultCooldown - dt);

      if (input.firePrimary && primaryCooldown <= 0 && weaponHeat < 0.96) {
        const fireRate = selectedShip.primaryWeapon?.fireRate || 6.0;
        primaryCooldown = 1 / fireRate;
        weaponHeat = Math.min(1, weaponHeat + 0.068);
        combat.firePrimary({
          shipPos: flight.state.position,
          shipQuat: flight.state.quaternion,
          color: new THREE.Color(selectedShip.primaryWeapon?.color || selectedShip.accentColor || '#ffe285').getHex(),
          damage: selectedShip.primaryWeapon?.damage || 40,
          dual: true,
        });
        cockpit.triggerRecoil(0.022);
      } else {
        weaponHeat = Math.max(0, weaponHeat - dt * 0.34);
      }

      // Engine Audio (with maneuvering RCS thruster puff modulation!)
      audio.updateEngine(
        flight.getSpeedRatio(),
        flight.state.boostIntensity,
        flight.state.throttle,
        flight.state.turnIntensity || 0,
      );

      // Update Combat AI, Projectiles, Shattering & Chain-Detonations
      combat.update(dt, {
        playerPos: flight.state.position,
        playerQuat: flight.state.quaternion,
        playerRadius: (selectedShip.baseLength || 16) * 0.34,
        paused: false,
      });
    }

    // Update Camera & 3D Interior Cockpit MFDs
    const w = Math.max(1, viewport.clientWidth || window.innerWidth);
    const h = Math.max(1, viewport.clientHeight || window.innerHeight);
    const combatHud = combat.getHudTelemetry({
      camera,
      playerPos: flight.state.position,
      playerQuat: flight.state.quaternion,
      width: w,
      height: h,
    });

    cockpit.update(dt, {
      shipPosition: flight.state.position,
      shipQuaternion: flight.state.quaternion,
      pitchInput: (invertPitch ? -input.pitch : input.pitch) - input.mouseY * 0.75,
      yawInput: input.yaw - input.mouseX * 0.75,
      rollInput: input.roll,
      throttle: Math.max(0, flight.state.throttle),
      boosting: flight.state.isBoosting,
      boostEnergy: flight.state.boostEnergy / 100,
      firing: input.firePrimary,
      weaponHeat,
      speed: flight.state.speed,
      shieldPct: playerShield / selectedShip.maxShield,
      hullPct: playerHull / selectedShip.maxHull,
      shipName: selectedShip.name,
      systemName: currentSystem.name,
      enemies: combat.enemies,
      planets: activeBodies,
      target: combatHud.target,
      targetDistance: combatHud.targetDistance,
    });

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
        shieldPct: playerShield / selectedShip.maxShield,
        hullPct: playerHull / selectedShip.maxHull,
        weaponHeat,
        missileCooldown,
        ultCooldown,
        ultName: selectedShip.ultimateName || 'ULTIMATE',
        headingDeg,
        systemName: currentSystem.name,
        nearestBody: scanInfo.body || scanInfo.nearest,
        scannableBody: scanInfo.body,
        score,
        kills,
        scannedCount: scannedBodies.size,
        relicCount: collectedAnomalies.size,
        mission: getCurrentMission(),
        missionProgress,
        combatHud,
        projectedBodies,
        projectedAnomalies,
        cameraMode: cockpit.mode,
        width: w,
        height: h,
      });
    }

    renderFrame();
  }

  // Initial boot sequence
  async function boot() {
    callbacks.onLoadProgress?.(25, 'Synthesizing Cosmic Nebulae & Starfields...');
    await selectShip(PLAYABLE_SHIPS[0].id);
    callbacks.onLoadProgress?.(65, 'Charting Azeroth, Twin Moons & Orbital Spires...');
    loadSystem('azeroth-system', { spawnEnemies: false });
    callbacks.onLoadProgress?.(100, 'Astrolabe Locked — Ready for Launch');
    rafId = requestAnimationFrame(tick);
    setTimeout(() => {
      if (phase === 'loading') setPhase('menu');
    }, 320);
  }

  boot();

  return {
    THREE,
    scene,
    camera,
    renderer,
    audio,
    cockpit,
    combat,
    flight,
    input,
    atlasDiscoveries,
    chartedSystems,
    scannedBodies,
    collectedAnomalies,
    get phase() { return phase; },
    get selectedShip() { return selectedShip; },
    get currentSystem() { return currentSystem; },
    get quality() { return quality; },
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
    fireSecondaryMissile,
    fireSignatureUltimate,
    demoExplosion,
    cycleTarget,
    setCameraMode(m) {
      const next = cockpit.setMode(m);
      callbacks.onCameraChange?.(next);
      return next;
    },
    toggleCameraMode() {
      const next = cockpit.toggleMode();
      callbacks.onCameraChange?.(next);
      return next;
    },
    handleHangarDrag(dx, dy, active) {
      hangarDragging = Boolean(active);
      if (active) {
        hangarYaw -= dx * 0.008;
        hangarPitch = THREE.MathUtils.clamp(hangarPitch + dy * 0.006, -0.45, 0.85);
      }
    },
    handleHangarZoom(deltaY) {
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
      return {
        phase,
        cameraMode: cockpit.mode,
        shipId: selectedShip.id,
        shipName: selectedShip.name,
        systemId: currentSystem.id,
        systemName: currentSystem.name,
        hull: Math.round(playerHull),
        maxHull: selectedShip.maxHull,
        shield: Math.round(playerShield),
        maxShield: selectedShip.maxShield,
        speed: Math.round(flight.state.speed),
        score,
        kills,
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
      audio.dispose();
      renderer.dispose();
    },
  };
}
