// Live Browser 3D World of Warcraft CASC Streaming Explorer (Street View + Noclip Engine).
// Streams authentic Blizzard CASC WDT/ADT/WMO/M2/BLP2 assets via `/api/casc/:fid`,
// renders razor-sharp GPU multi-layer terrain splatting (64+ px/yard), reflective MH2O water,
// full WMO cities/buildings, and M2 trees/props, with Google Street View click-to-walk,
// WASD ground walking (with WMO bridge/floor clamping), and Free Fly (Noclip) mode.

import {
  TILE_SIZE,
  CHUNK_SIZE,
  worldToTile,
  tileToWorld,
  parseWDT,
  parseADTRoot,
  sampleTileHeight,
  parseADTTex0,
  buildTileAlphaSplatRGBA,
  parseADTObj0,
  parseWMORoot,
  parseWMOGroup,
  parseM2Header,
  buildStaticM2Submeshes,
  decodeBLP2,
} from './streetview-casc-parser.js';
import {
  ATMOSPHERE_PRESETS,
  CASC_WORLD_REGIONS,
  inferAtmosphereForPoint,
} from './streetview-world-coords.js';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const DEFAULT_EYE_HEIGHT = 5.4;
const WALK_SPEED = 18;
const SPRINT_SPEED = 42;
const FLY_SPEED = 36;
const FLY_BOOST_SPEED = 92;

let threePromise = null;
function loadThree() {
  if (!threePromise) {
    threePromise = import('./vendor/space-3d-engine.min.js');
  }
  return threePromise;
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function wrapDeg(deg) {
  return ((deg % 360) + 360) % 360;
}

function pointToAabbDist2D(px, py, bw) {
  if (!bw) return 99999;
  const dx = px < bw.minX ? (bw.minX - px) : (px > bw.maxX ? (px - bw.maxX) : 0);
  const dy = py < bw.minY ? (bw.minY - py) : (py > bw.maxY ? (py - bw.maxY) : 0);
  return Math.hypot(dx, dy);
}

// ---------------------------------------------------------------------------
// Concurrency-Limited CASC Fetcher (Edge-cached `/api/casc/:fid` + fallback)
// ---------------------------------------------------------------------------

class CascFetcher {
  constructor({ apiBase = '/api/casc', maxConcurrent = 14 } = {}) {
    this.apiBase = apiBase;
    this.maxConcurrent = maxConcurrent;
    this.active = 0;
    this.queue = [];
    this.inflight = new Map();
    this.bytesCache = new Map();
    this.maxBytesEntries = 320;
  }

  async fetch(fid, { priority = 5, signal = null, cacheBytes = false } = {}) {
    if (!fid || fid <= 0) return null;
    if (this.bytesCache.has(fid)) return this.bytesCache.get(fid);
    if (this.inflight.has(fid)) return this.inflight.get(fid);

    const promise = new Promise((resolve) => {
      const task = {
        fid,
        priority,
        signal,
        resolve,
      };
      this.queue.push(task);
      this.queue.sort((a, b) => a.priority - b.priority);
      this._pump();
    });

    this.inflight.set(fid, promise);
    const result = await promise;
    this.inflight.delete(fid);

    if (cacheBytes && result) {
      if (this.bytesCache.size >= this.maxBytesEntries) {
        this.bytesCache.delete(this.bytesCache.keys().next().value);
      }
      this.bytesCache.set(fid, result);
    }
    return result;
  }

  _pump() {
    while (this.active < this.maxConcurrent && this.queue.length > 0) {
      const task = this.queue.shift();
      if (task.signal?.aborted) {
        task.resolve(null);
        continue;
      }
      this.active++;
      this._runTask(task).finally(() => {
        this.active--;
        this._pump();
      });
    }
  }

  async _runTask(task) {
    try {
      const res = await fetch(`${this.apiBase}/${task.fid}`, {
        signal: task.signal || undefined,
      });
      if (!res.ok) {
        task.resolve(null);
        return;
      }
      const buf = new Uint8Array(await res.arrayBuffer());
      task.resolve(buf.byteLength > 0 ? buf : null);
    } catch {
      task.resolve(null);
    }
  }
}

// ---------------------------------------------------------------------------
// Shaders: Atmospheric Sky Dome, GPU Multi-Layer Terrain Splatting, Water, WMO/M2
// ---------------------------------------------------------------------------

function createSkyDomeMesh(THREE, atmo) {
  const geo = new THREE.SphereGeometry(2800, 40, 24);
  const sunVec = new THREE.Vector3(...(atmo.sunDir || [0.5, 0.45, -0.7])).normalize();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenith: { value: new THREE.Color(atmo.skyZenith) },
      uMid: { value: new THREE.Color(atmo.skyMid) },
      uHorizon: { value: new THREE.Color(atmo.skyHorizon) },
      uSunDir: { value: sunVec },
      uSunColor: { value: new THREE.Color(atmo.sunColor) },
      uCloudTint: { value: new THREE.Color(atmo.cloudTint) },
      uCloudDensity: { value: atmo.cloudDensity ?? 0.42 },
      uStars: { value: atmo.stars ?? 0.0 },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uCloudTint;
      uniform float uCloudDensity;
      uniform float uStars;
      uniform float uTime;
      varying vec3 vDir;

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash2(i);
        float b = hash2(i + vec2(1.0, 0.0));
        float c = hash2(i + vec2(0.0, 1.0));
        float d = hash2(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise2(p);
          p = m * p * 2.04 + vec2(3.1, 1.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.25, 1.0);
        float tLow = smoothstep(-0.04, 0.24, h);
        float tHigh = smoothstep(0.18, 0.88, h);
        vec3 sky = mix(uHorizon, uMid, tLow);
        sky = mix(sky, uZenith, tHigh);
        if (h < 0.0) {
          sky = mix(uHorizon, uHorizon * 0.62, clamp(-h * 4.5, 0.0, 1.0));
        }

        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        sky += uSunColor * (pow(sunDot, 12.0) * 0.28 + pow(sunDot, 220.0) * 1.15);

        if (uStars > 0.01 && h > 0.03) {
          vec2 sp = floor((d.xz / (h + 0.35)) * 165.0);
          float s = hash2(sp);
          float star = step(0.994, s) * smoothstep(0.03, 0.35, h) * uStars;
          sky += vec3(0.85, 0.9, 1.0) * star * 1.25;
        }

        if (h > 0.02 && uCloudDensity > 0.01) {
          vec2 uv = d.xz / (h + 0.16) * 0.72 + vec2(uTime * 0.004, uTime * 0.0015);
          float c = fbm(uv * 2.2);
          float mask = smoothstep(0.58 - uCloudDensity * 0.28, 0.86, c);
          float horizonFade = smoothstep(0.02, 0.18, h) * (1.0 - smoothstep(0.75, 0.98, h) * 0.35);
          vec3 cloudCol = mix(uCloudTint * 0.85, uCloudTint + uSunColor * 0.22, pow(sunDot, 2.0));
          sky = mix(sky, cloudCol, mask * horizonFade * 0.62);
        }

        gl_FragColor = vec4(sky, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  return mesh;
}

function createTerrainSplatMaterial(THREE, { alphaMap, tex0, tex1, tex2, tex3, layerCount, atmo }) {
  const sunDir = new THREE.Vector3(...(atmo.sunDir || [0.5, 0.45, -0.7])).normalize();
  return new THREE.ShaderMaterial({
    uniforms: {
      tAlphaMap: { value: alphaMap },
      tTex0: { value: tex0 },
      tTex1: { value: tex1 },
      tTex2: { value: tex2 },
      tTex3: { value: tex3 },
      uLayerCount: { value: layerCount },
      uSunDir: { value: sunDir },
      uSunColor: { value: new THREE.Color(atmo.sunColor) },
      uAmbientSky: { value: new THREE.Color(atmo.ambientSky) },
      uAmbientGround: { value: new THREE.Color(atmo.ambientGround) },
      uFogColor: { value: new THREE.Color(atmo.fogColor) },
      uFogDensity: { value: atmo.fogDensity ?? 0.0008 },
    },
    vertexShader: `
      attribute vec2 aAlphaUv;
      attribute vec3 aColor;
      varying vec2 vUv;
      varying vec2 vAlphaUv;
      varying vec3 vNormal;
      varying vec3 vColor;
      varying float vDist;
      void main() {
        vUv = uv;
        vAlphaUv = aAlphaUv;
        vColor = aColor;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vDist = length(mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D tAlphaMap;
      uniform sampler2D tTex0;
      uniform sampler2D tTex1;
      uniform sampler2D tTex2;
      uniform sampler2D tTex3;
      uniform float uLayerCount;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uAmbientSky;
      uniform vec3 uAmbientGround;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec2 vUv;
      varying vec2 vAlphaUv;
      varying vec3 vNormal;
      varying vec3 vColor;
      varying float vDist;

      void main() {
        vec3 albedo = texture2D(tTex0, vUv).rgb;
        if (uLayerCount > 1.5) {
          vec4 splat = texture2D(tAlphaMap, vAlphaUv);
          albedo = mix(albedo, texture2D(tTex1, vUv).rgb, splat.r);
          if (uLayerCount > 2.5) {
            albedo = mix(albedo, texture2D(tTex2, vUv).rgb, splat.g);
          }
          if (uLayerCount > 3.5) {
            albedo = mix(albedo, texture2D(tTex3, vUv).rgb, splat.b);
          }
        }

        // Soft Blizzard MCCV baked vertex color modulation (1.0 = neutral)
        albedo *= mix(vec3(1.0), clamp(vColor, 0.35, 1.45), 0.52);

        vec3 n = normalize(vNormal);
        float ndl = max(dot(n, normalize(uSunDir)), 0.0);
        vec3 hemi = mix(uAmbientGround, uAmbientSky, n.y * 0.5 + 0.5);
        vec3 lit = albedo * (hemi * 0.72 + uSunColor * ndl * 0.92);

        float fogFactor = 1.0 - exp(-pow(vDist * uFogDensity, 1.52));
        vec3 finalCol = mix(lit, uFogColor, clamp(fogFactor, 0.0, 0.96));
        gl_FragColor = vec4(finalCol, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

function createWaterMaterial(THREE, atmo) {
  const sunDir = new THREE.Vector3(...(atmo.sunDir || [0.5, 0.45, -0.7])).normalize();
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDir },
      uSunColor: { value: new THREE.Color(atmo.sunColor) },
      uDeep: { value: new THREE.Color(atmo.waterDeep) },
      uShallow: { value: new THREE.Color(atmo.waterShallow) },
      uSkyHorizon: { value: new THREE.Color(atmo.skyHorizon) },
      uFogColor: { value: new THREE.Color(atmo.fogColor) },
      uFogDensity: { value: atmo.fogDensity ?? 0.0008 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying float vDist;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPos = viewMatrix * wp;
        vDist = length(mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uSkyHorizon;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying float vDist;

      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float w1 = sin(vWorldPos.x * 0.24 + uTime * 1.45) * cos(vWorldPos.z * 0.21 - uTime * 1.15);
        float w2 = sin((vWorldPos.x + vWorldPos.z) * 0.48 - uTime * 2.1);
        vec3 n = normalize(vec3((w1 + w2 * 0.45) * 0.055, 1.0, (w1 - w2 * 0.45) * 0.055));

        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.0);
        vec3 baseCol = mix(uDeep, uShallow, 0.38 + 0.24 * w1);
        vec3 col = mix(baseCol, uSkyHorizon, clamp(fresnel * 0.72, 0.0, 0.85));

        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 80.0);
        col += uSunColor * spec * 0.95;

        float fogFactor = 1.0 - exp(-pow(vDist * uFogDensity, 1.52));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.96));
        gl_FragColor = vec4(col, 0.84);
        #include <colorspace_fragment>
      }
    `,
  });
}

function createWowMeshMaterial(THREE, texture, atmo, { twoSided = false, unlit = false, alphaTest = 0, transparent = false, useVertexColors = false } = {}) {
  const sunDir = new THREE.Vector3(...(atmo.sunDir || [0.5, 0.45, -0.7])).normalize();
  return new THREE.ShaderMaterial({
    side: twoSided ? THREE.DoubleSide : THREE.FrontSide,
    transparent,
    depthWrite: !transparent,
    uniforms: {
      uMap: { value: texture },
      uHasMap: { value: texture ? 1.0 : 0.0 },
      uAlphaTest: { value: alphaTest },
      uUnlit: { value: unlit ? 1.0 : 0.0 },
      uUseVC: { value: useVertexColors ? 1.0 : 0.0 },
      uSunDir: { value: sunDir },
      uSunColor: { value: new THREE.Color(atmo.sunColor) },
      uAmbientSky: { value: new THREE.Color(atmo.ambientSky) },
      uAmbientGround: { value: new THREE.Color(atmo.ambientGround) },
      uFogColor: { value: new THREE.Color(atmo.fogColor) },
      uFogDensity: { value: atmo.fogDensity ?? 0.0008 },
    },
    vertexShader: `
      attribute vec3 aColor;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vColor;
      varying float vDist;
      void main() {
        vUv = uv;
        vColor = aColor;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vDist = length(mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform float uAlphaTest;
      uniform float uUnlit;
      uniform float uUseVC;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uAmbientSky;
      uniform vec3 uAmbientGround;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vColor;
      varying float vDist;

      void main() {
        vec4 tex = uHasMap > 0.5 ? texture2D(uMap, vUv) : vec4(0.76, 0.74, 0.70, 1.0);
        if (uAlphaTest > 0.01 && tex.a < uAlphaTest) discard;
        vec3 albedo = tex.rgb;
        if (uUseVC > 0.5) {
          albedo *= clamp(vColor, 0.4, 1.35);
        }

        vec3 lit;
        if (uUnlit > 0.5) {
          lit = albedo * 1.08;
        } else {
          vec3 n = normalize(vNormal);
          if (!gl_FrontFacing) n = -n;
          float ndl = max(dot(n, normalize(uSunDir)), 0.0);
          float backFill = max(dot(n, -normalize(uSunDir)), 0.0) * 0.16;
          vec3 hemi = mix(uAmbientGround, uAmbientSky, n.y * 0.5 + 0.5);
          lit = albedo * (hemi * 0.74 + uSunColor * (ndl * 0.90 + backFill));
        }

        float fogFactor = 1.0 - exp(-pow(vDist * uFogDensity, 1.52));
        vec3 finalCol = mix(lit, uFogColor, clamp(fogFactor, 0.0, 0.96));
        gl_FragColor = vec4(finalCol, tex.a);
        #include <colorspace_fragment>
      }
    `,
  });
}

// ---------------------------------------------------------------------------
// Live 3D WoW Street View Stage Controller
// ---------------------------------------------------------------------------

/**
 * Create a live real-time 3D WoW CASC explorer stage.
 * Compatible with the Street View dialog's orientation/FOV/compass/minimap hooks
 * while adding Google Street View click-to-walk, WASD ground walking, and Free Fly (Noclip).
 */
export function createLive3DWorldStage(container, {
  apiBase = '/api/casc',
  onYawChange,
  onPositionChange,
  onStatusChange,
  onModeChange,
  initialFov = 70,
} = {}) {
  let THREE = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let skyMesh = null;
  let groundCursorMesh = null;
  let raycaster = null;
  let resizeObserver = null;
  let rafId = null;
  let disposed = false;
  let initPromise = null;
  let sessionAbort = null;
  let loadGen = 0;

  const fetcher = new CascFetcher({ apiBase, maxConcurrent: 14 });
  const wdtCache = new Map();       // wdtFid -> parsedWDT
  const blpTexCache = new Map();    // `${fid}:${clampS}:${clampT}` -> DataTexture
  const blpDecodePromises = new Map();
  const wmoRootCache = new Map();   // wmoFid -> parsedWMORoot
  const m2ModelCache = new Map();   // m2Fid -> parsedStaticM2 | null
  const m2GpuPool = new Map();      // `${m2Fid}:${atmoKey}` -> [{ geo, mat }] (shared across all instances!)

  // Active world session state
  let currentMeta = null;
  let currentAtmo = ATMOSPHERE_PRESETS.elwynn;
  let currentWdt = null;
  let originX = 0;
  let originY = 0;
  let activeTileKey = '';

  // Streaming containers
  let worldRoot = null;
  const loadedTiles = new Map();    // `${tx}_${ty}` -> { group, root, terrainMeshes, wmoGroup, doodadGroup, waterMesh, disposables }
  const placedWmoUids = new Set();
  const placedDoodadUids = new Set();
  const waterMaterials = new Set();
  let placeholderGroundTex = null;
  let maxAnisotropy = 4;

  // Stats for HUD pill
  let stats = { tiles: 0, wmos: 0, props: 0, phase: 'idle' };

  // Camera & navigation state
  let navMode = 'walk'; // 'walk' | 'fly'
  let camWorldX = 0;
  let camWorldY = 0;
  let camWorldZ = DEFAULT_EYE_HEIGHT;
  let yawDeg = 0;       // 0=N, 90=E, 180=S, 270=W
  let pitchDeg = 0;
  let fov = clamp(initialFov, 32, 95);
  let targetFov = fov;
  let velYaw = 0;
  let velPitch = 0;
  let lastFrameTime = 0;
  let lastRenderedAt = 0;
  let dirtyFrames = 4;
  let hasSnappedSpawnFloor = false;
  let walkGlide = null; // { startX, startY, startZ, endX, endY, endZ, startTime, duration }

  // Input state
  const keysDown = new Set();
  const activePointers = new Map();
  let isDragging = false;
  let pointerDownPos = { x: 0, y: 0 };
  let lastPointer = { x: 0, y: 0 };
  let didDragMove = false;
  let lastPinchDist = 0;
  let hoveredGroundHit = null;
  let lastHoverRaycastAt = 0;

  function emitStatus(text, loading = false) {
    onStatusChange?.({ text, loading, stats: { ...stats }, navMode });
  }

  function emitOrientation() {
    onYawChange?.(wrapDeg(yawDeg), pitchDeg, fov);
  }

  function emitPosition() {
    if (!currentMeta) return;
    onPositionChange?.({
      regionId: currentMeta.regionId,
      worldX: camWorldX,
      worldY: camWorldY,
      worldZ: camWorldZ,
      yawDeg: wrapDeg(yawDeg),
      pitchDeg,
    });
  }

  function worldToScene(wx, wy, wz) {
    return [originY - wy, wz, originX - wx];
  }

  function sceneToWorld(sx, sy, sz) {
    return [originX - sz, originY - sx, sy];
  }

  function makePlaceholderGroundTexture(atmo) {
    const data = new Uint8Array(4 * 4 * 4);
    const col = new THREE.Color(atmo.ambientGround || '#5a6b48');
    const r = Math.round(col.r * 255);
    const g = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);
    for (let i = 0; i < 16; i++) {
      data[i * 4] = r;
      data[i * 4 + 1] = g;
      data[i * 4 + 2] = b;
      data[i * 4 + 3] = 255;
    }
    const tex = new THREE.DataTexture(data, 4, 4, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  async function getBlpDataTexture(fid, { clampS = false, clampT = false, priority = 6, maxDim = 512, signal = null } = {}) {
    if (!fid || !THREE || disposed) return null;
    const key = `${fid}:${clampS ? 1 : 0}:${clampT ? 1 : 0}`;
    if (blpTexCache.has(key)) return blpTexCache.get(key);

    let decodePromise = blpDecodePromises.get(fid);
    if (!decodePromise) {
      decodePromise = fetcher.fetch(fid, { priority, signal }).then(bytes => {
        if (!bytes) return null;
        try {
          return decodeBLP2(bytes, { maxDim });
        } catch {
          return null;
        }
      });
      blpDecodePromises.set(fid, decodePromise);
    }

    const decoded = await decodePromise;
    blpDecodePromises.delete(fid);
    if (!decoded || disposed || !THREE) return null;

    if (blpTexCache.size >= 420) {
      const oldestKey = blpTexCache.keys().next().value;
      const oldestTex = blpTexCache.get(oldestKey);
      blpTexCache.delete(oldestKey);
      oldestTex?.dispose?.();
    }

    const tex = new THREE.DataTexture(decoded.rgba, decoded.width, decoded.height, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.flipY = false;
    tex.wrapS = clampS ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.wrapT = clampT ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = maxAnisotropy;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    blpTexCache.set(key, tex);
    return tex;
  }

  function sampleLoadedTerrainAndWater(wx, wy) {
    const t = worldToTile(wx, wy);
    const rec = loadedTiles.get(`${t.tx}_${t.ty}`);
    if (!rec?.root) return null;
    const groundZ = sampleTileHeight(rec.root, t.fx, t.fy);
    const wIdx = Math.min(128, Math.round(t.fy * 128)) * 129 + Math.min(128, Math.round(t.fx * 128));
    const waterZ = rec.root.waterGrid129[wIdx] > 0 ? rec.root.waterHeightGrid129[wIdx] : -99999;
    return {
      groundZ,
      waterZ,
      surfaceZ: Math.max(groundZ, waterZ > -10000 ? waterZ : groundZ),
    };
  }

  function getWalkableWmoMeshesNear(sx, sz, pad = 2) {
    const meshes = [];
    for (const rec of loadedTiles.values()) {
      if (!rec.wmoMeshes?.length) continue;
      for (const m of rec.wmoMeshes) {
        const wb = m.userData?.worldBox;
        if (wb) {
          if (sx < wb.min.x - pad || sx > wb.max.x + pad || sz < wb.min.z - pad || sz > wb.max.z + pad) {
            continue;
          }
        }
        meshes.push(m);
      }
    }
    return meshes;
  }

  function getAllWalkableMeshesNear(sx, sz, maxRadius = 150) {
    const meshes = [];
    for (const rec of loadedTiles.values()) {
      if (rec.terrainMeshes?.length) {
        for (const m of rec.terrainMeshes) meshes.push(m);
      }
      if (rec.wmoMeshes?.length) {
        for (const m of rec.wmoMeshes) {
          const wb = m.userData?.worldBox;
          if (wb) {
            if (sx < wb.min.x - maxRadius || sx > wb.max.x + maxRadius || sz < wb.min.z - maxRadius || sz > wb.max.z + maxRadius) {
              continue;
            }
          }
          meshes.push(m);
        }
      }
    }
    return meshes;
  }

  /**
   * Sample ground + WMO bridge/floor height under `(wx, wy)` relative to a reference feet elevation.
   */
  function sampleWalkFloorZ(wx, wy, refFeetZ, { allowHighSnap = false } = {}) {
    const sample = sampleLoadedTerrainAndWater(wx, wy);
    const baseZ = sample ? sample.surfaceZ : refFeetZ;
    if (!raycaster || !THREE) return baseZ;

    const [sx, , sz] = worldToScene(wx, wy, 0);
    const wmoMeshes = getWalkableWmoMeshesNear(sx, sz, 2.5);
    if (!wmoMeshes.length) return baseZ;
    const rayTop = allowHighSnap ? Math.max(baseZ + 65, refFeetZ + 65) : (refFeetZ + 5.5);
    const maxDist = allowHighSnap ? 140 : 16;

    raycaster.set(new THREE.Vector3(sx, rayTop, sz), new THREE.Vector3(0, -1, 0));
    raycaster.far = maxDist;
    const hits = raycaster.intersectObjects(wmoMeshes, false);
    let bestZ = baseZ;

    for (const hit of hits) {
      if (hit.face && hit.face.normal) {
        const wn = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
        if (Math.abs(wn.y) < 0.42) continue; // Ignore steep walls
      }
      const hy = hit.point.y;
      if (allowHighSnap) {
        // On spawn, prefer the highest walkable outdoor bridge/plaza floor within 45 yd above terrain
        if (hy >= baseZ - 2 && hy <= baseZ + 52 && hy > bestZ) {
          bestZ = hy;
        }
      } else if (hy <= refFeetZ + 4.5 && hy >= refFeetZ - 7.5 && hy > bestZ) {
        bestZ = hy;
      }
    }
    return bestZ;
  }

  // -------------------------------------------------------------------------
  // Terrain Mesh Builder (Razor-Sharp GPU Multi-Layer Splatting)
  // -------------------------------------------------------------------------

  function buildGpuSplatTerrainTile(tx, ty, root, tex0, atmo, signal) {
    const corner = tileToWorld(tx, ty);
    const baseX = originY - corner.worldY;
    const baseZ = originX - corner.worldX;
    const step = TILE_SIZE / 128;
    const hGrid = root.heightGrid129;
    const cGrid = root.colorGrid129;
    const holes = root.holesGrid128;

    // Precompute smooth vertex normals across the entire 129x129 grid so chunk borders never show seams
    const nGrid = new Float32Array(129 * 129 * 3);
    for (let gy = 0; gy < 129; gy++) {
      const ym = Math.max(0, gy - 1);
      const yp = Math.min(128, gy + 1);
      for (let gx = 0; gx < 129; gx++) {
        const xm = Math.max(0, gx - 1);
        const xp = Math.min(128, gx + 1);
        const hL = Number.isFinite(hGrid[gy * 129 + xm]) ? hGrid[gy * 129 + xm] : 0;
        const hR = Number.isFinite(hGrid[gy * 129 + xp]) ? hGrid[gy * 129 + xp] : 0;
        const hU = Number.isFinite(hGrid[ym * 129 + gx]) ? hGrid[ym * 129 + gx] : 0;
        const hD = Number.isFinite(hGrid[yp * 129 + gx]) ? hGrid[yp * 129 + gx] : 0;
        const dhdx = (hR - hL) / ((xp - xm) * step || 1);
        const dhdz = (hD - hU) / ((yp - ym) * step || 1);
        let nx = -dhdx;
        let ny = 1;
        let nz = -dhdz;
        const len = Math.hypot(nx, ny, nz) || 1;
        const oi = (gy * 129 + gx) * 3;
        nGrid[oi] = nx / len;
        nGrid[oi + 1] = ny / len;
        nGrid[oi + 2] = nz / len;
      }
    }

    // Build shared 1024x1024 RGBA MCAL alpha splat map for the entire tile
    const splat = buildTileAlphaSplatRGBA(tex0);
    const alphaTex = new THREE.DataTexture(splat.rgba, splat.width, splat.height, THREE.RGBAFormat, THREE.UnsignedByteType);
    alphaTex.flipY = false;
    alphaTex.wrapS = THREE.ClampToEdgeWrapping;
    alphaTex.wrapT = THREE.ClampToEdgeWrapping;
    alphaTex.minFilter = THREE.LinearFilter;
    alphaTex.magFilter = THREE.LinearFilter;
    alphaTex.generateMipmaps = false;
    alphaTex.needsUpdate = true;

    // Group the 256 chunks by their unique 4-layer ground texture FileDataID tuple
    const batches = new Map();
    for (let cy = 0; cy < 16; cy++) {
      for (let cx = 0; cx < 16; cx++) {
        const chIdx = cy * 16 + cx;
        const rootChunk = root.chunks[chIdx];
        if (!rootChunk?.outer9x9) continue;
        const tChunk = tex0?.chunks?.[chIdx];
        const layers = tChunk?.layers || [];
        const fids = [
          layers[0]?.diffuseFid || 0,
          layers[1]?.diffuseFid || 0,
          layers[2]?.diffuseFid || 0,
          layers[3]?.diffuseFid || 0,
        ];
        let layerCount = 1;
        if (fids[3]) layerCount = 4;
        else if (fids[2]) layerCount = 3;
        else if (fids[1]) layerCount = 2;

        const key = `${fids[0]}:${fids[1]}:${fids[2]}:${fids[3]}`;
        let batch = batches.get(key);
        if (!batch) {
          batch = { fids, layerCount, positions: [], normals: [], colors: [], uvs: [], alphaUvs: [], indices: [], vertCount: 0 };
          batches.set(key, batch);
        }

        const vBase = batch.vertCount;
        for (let vy = 0; vy < 9; vy++) {
          const gy = cy * 8 + vy;
          const z = baseZ + gy * step;
          const aV = (cy + (0.5 + (vy / 8) * 63) / 64) / 16;
          for (let vx = 0; vx < 9; vx++) {
            const gx = cx * 8 + vx;
            const x = baseX + gx * step;
            const gi = gy * 129 + gx;
            const h = Number.isFinite(hGrid[gi]) ? hGrid[gi] : 0;
            batch.positions.push(x, h, z);
            batch.normals.push(nGrid[gi * 3], nGrid[gi * 3 + 1], nGrid[gi * 3 + 2]);
            batch.colors.push(cGrid[gi * 3] / 127, cGrid[gi * 3 + 1] / 127, cGrid[gi * 3 + 2] / 127);
            // Exact Blizzard WoW ground texture tiling: 8x repeat per 33.3 yd MCNK chunk (~64+ px/yd!)
            batch.uvs.push(vx, vy);
            batch.alphaUvs.push((cx + (0.5 + (vx / 8) * 63) / 64) / 16, aV);
          }
        }
        batch.vertCount += 81;

        for (let qy = 0; qy < 8; qy++) {
          for (let qx = 0; qx < 8; qx++) {
            if (root.hasHoles && holes[(cy * 8 + qy) * 128 + (cx * 8 + qx)]) continue;
            const v00 = vBase + qy * 9 + qx;
            const v10 = v00 + 1;
            const v01 = v00 + 9;
            const v11 = v01 + 1;
            batch.indices.push(v00, v01, v10, v10, v01, v11);
          }
        }
      }
    }

    const group = new THREE.Group();
    const terrainMeshes = [];
    const disposables = [alphaTex];
    const texSlotsByFid = new Map();

    for (const batch of batches.values()) {
      if (batch.indices.length < 3) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(batch.positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(batch.normals, 3));
      geo.setAttribute('aColor', new THREE.Float32BufferAttribute(batch.colors, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uvs, 2));
      geo.setAttribute('aAlphaUv', new THREE.Float32BufferAttribute(batch.alphaUvs, 2));
      geo.setIndex(new THREE.BufferAttribute(batch.vertCount > 65535 ? new Uint32Array(batch.indices) : new Uint16Array(batch.indices), 1));

      const mat = createTerrainSplatMaterial(THREE, {
        alphaMap: alphaTex,
        tex0: placeholderGroundTex,
        tex1: placeholderGroundTex,
        tex2: placeholderGroundTex,
        tex3: placeholderGroundTex,
        layerCount: batch.layerCount,
        atmo,
      });
      const mesh = new THREE.Mesh(geo, mat);
      group.add(mesh);
      terrainMeshes.push(mesh);
      disposables.push(geo, mat);

      // Register texture slots to upgrade asynchronously as BLPs decode
      for (let slot = 0; slot < batch.layerCount; slot++) {
        const fid = batch.fids[slot];
        if (!fid) continue;
        let list = texSlotsByFid.get(fid);
        if (!list) {
          list = [];
          texSlotsByFid.set(fid, list);
        }
        list.push({ mat, uniformName: `tTex${slot}` });
      }
    }

    // Stream all unique ground BLP textures for this tile at high priority
    for (const [fid, bindings] of texSlotsByFid.entries()) {
      getBlpDataTexture(fid, { clampS: false, clampT: false, priority: 2, maxDim: 512, signal }).then(tex => {
        if (!tex || signal?.aborted || disposed) return;
        for (const b of bindings) {
          b.mat.uniforms[b.uniformName].value = tex;
        }
      });
    }

    return { group, terrainMeshes, disposables };
  }

  function buildWaterMeshForTile(tx, ty, root, atmo) {
    if (!root?.hasWater) return null;
    const corner = tileToWorld(tx, ty);
    const baseX = originY - corner.worldY;
    const baseZ = originX - corner.worldX;
    const step = TILE_SIZE / 64;
    const positions = [];
    const indices = [];
    let vc = 0;

    for (let cy = 0; cy < 64; cy++) {
      for (let cx = 0; cx < 64; cx++) {
        const gx = cx * 2;
        const gy = cy * 2;
        const gi = gy * 129 + gx;
        if (!root.waterGrid129[gi]) continue;
        const wz = root.waterHeightGrid129[gi];
        if (!Number.isFinite(wz) || wz < -9000) continue;
        const x0 = baseX + cx * step;
        const z0 = baseZ + cy * step;
        const x1 = x0 + step;
        const z1 = z0 + step;
        positions.push(x0, wz, z0, x1, wz, z0, x0, wz, z1, x1, wz, z1);
        indices.push(vc, vc + 2, vc + 1, vc + 1, vc + 2, vc + 3);
        vc += 4;
      }
    }
    if (vc === 0) return null;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(new THREE.BufferAttribute(vc > 65535 ? new Uint32Array(indices) : new Uint16Array(indices), 1));
    const mat = createWaterMaterial(THREE, atmo);
    waterMaterials.add(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 5;
    return { mesh, disposables: [geo, mat] };
  }

  // -------------------------------------------------------------------------
  // Progressive WMO & Static M2 Streamers
  // -------------------------------------------------------------------------

  async function streamWmoPlacement(w, tileRec, atmo, signal) {
    if (signal?.aborted || disposed || !w.fileDataId) return;
    let wmoRoot = wmoRootCache.get(w.fileDataId);
    if (wmoRoot === undefined) {
      const rootBytes = await fetcher.fetch(w.fileDataId, { priority: 3, signal, cacheBytes: true });
      if (!rootBytes || signal?.aborted || disposed) {
        wmoRootCache.set(w.fileDataId, null);
        return;
      }
      try {
        wmoRoot = parseWMORoot(rootBytes);
      } catch {
        wmoRoot = null;
      }
      wmoRootCache.set(w.fileDataId, wmoRoot);
    }
    if (!wmoRoot || !wmoRoot.groups.length || signal?.aborted || disposed) return;

    const wmoObj = new THREE.Group();
    const [sx, sy, sz] = worldToScene(w.worldX, w.worldY, w.worldZ);
    wmoObj.position.set(sx, sy, sz);
    wmoObj.rotation.order = 'YXZ';
    wmoObj.rotation.set(w.rot[0] * DEG2RAD, w.rot[1] * DEG2RAD, w.rot[2] * DEG2RAD);
    wmoObj.scale.setScalar(w.scale || 1);
    tileRec.wmoGroup.add(wmoObj);
    stats.wmos++;

    // Sort WMO groups by exact 3D world-space distance (accounting for WMO YXZ rotation & scale!)
    wmoObj.updateMatrixWorld(true);
    const camDist = pointToAabbDist2D(camWorldX, camWorldY, w.boundsWorld);
    const [camSx, camSy, camSz] = worldToScene(camWorldX, camWorldY, camWorldZ);
    const camVec = new THREE.Vector3(camSx, camSy, camSz);
    const wScale = w.scale || 1;
    const groupsToLoad = wmoRoot.groups
      .filter(g => g.fileDataId > 0 && (!g.isInterior || camDist < 110))
      .map(g => {
        const lc = new THREE.Vector3(
          0.5 * (g.bbMin[1] + g.bbMax[1]),
          0.5 * (g.bbMin[2] + g.bbMax[2]),
          0.5 * (g.bbMin[0] + g.bbMax[0]),
        );
        wmoObj.localToWorld(lc);
        const gRadius = 0.5 * Math.hypot(g.bbMax[0] - g.bbMin[0], g.bbMax[1] - g.bbMin[1], g.bbMax[2] - g.bbMin[2]) * wScale;
        const d = Math.max(0, lc.distanceTo(camVec) - gRadius);
        return { g, d };
      })
      .filter(item => item.d < 540)
      .sort((a, b) => a.d - b.d)
      .slice(0, 44)
      .map(item => item.g);

    // Stream groups in parallel batches of 6
    for (let i = 0; i < groupsToLoad.length; i += 6) {
      if (signal?.aborted || disposed || !loadedTiles.has(tileRec.key)) return;
      const slice = groupsToLoad.slice(i, i + 6);
      await Promise.all(slice.map(async (gInfo) => {
        const gBytes = await fetcher.fetch(gInfo.fileDataId, { priority: 4, signal });
        if (!gBytes || signal?.aborted || disposed || !loadedTiles.has(tileRec.key)) return;
        const parsed = parseWMOGroup(gBytes);
        if (!parsed || !parsed.batches.length) return;

        // Group batches by materialId to minimize draw calls
        const byMat = new Map();
        for (const b of parsed.batches) {
          let arr = byMat.get(b.matId);
          if (!arr) {
            arr = [];
            byMat.set(b.matId, arr);
          }
          for (let k = b.startIndex; k < b.startIndex + b.count; k++) {
            arr.push(parsed.indices[k]);
          }
        }

        for (const [matId, idxArr] of byMat.entries()) {
          if (idxArr.length < 3) continue;
          const mDef = wmoRoot.materials[matId] || {};
          if (mDef.blendMode >= 3) continue; // Skip additive light shafts

          // Compact vertices for this material batch
          const vMap = new Map();
          const pos = [];
          const nrm = [];
          const uv = [];
          const col = [];
          const idx = [];
          let vc = 0;
          const hasVC = Boolean(parsed.colors);

          for (let k = 0; k < idxArr.length; k++) {
            const sv = idxArr[k];
            let dv = vMap.get(sv);
            if (dv === undefined) {
              dv = vc++;
              vMap.set(sv, dv);
              pos.push(parsed.positions[sv * 3], parsed.positions[sv * 3 + 1], parsed.positions[sv * 3 + 2]);
              nrm.push(parsed.normals[sv * 3], parsed.normals[sv * 3 + 1], parsed.normals[sv * 3 + 2]);
              uv.push(parsed.uvs[sv * 2], parsed.uvs[sv * 2 + 1]);
              if (hasVC) col.push(parsed.colors[sv * 3], parsed.colors[sv * 3 + 1], parsed.colors[sv * 3 + 2]);
              else col.push(1, 1, 1);
            }
            idx.push(dv);
          }

          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
          geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
          geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
          geo.setIndex(new THREE.BufferAttribute(vc > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
          geo.computeBoundingSphere();
          geo.computeBoundingBox();

          const alphaTest = mDef.blendMode === 1 ? 0.38 : 0.0;
          const transparent = mDef.blendMode === 2;
          const mat = createWowMeshMaterial(THREE, null, atmo, {
            twoSided: Boolean(mDef.twoSided || mDef.blendMode === 1),
            unlit: Boolean(mDef.unlit),
            alphaTest,
            transparent,
            useVertexColors: hasVC,
          });
          const mesh = new THREE.Mesh(geo, mat);
          wmoObj.add(mesh);
          mesh.updateMatrixWorld(true);
          if (geo.boundingBox) {
            mesh.userData.worldBox = geo.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
          }
          tileRec.wmoMeshes.push(mesh);
          tileRec.disposables.push(geo, mat);

          if (mDef.tex1 > 0) {
            getBlpDataTexture(mDef.tex1, {
              clampS: Boolean(mDef.clampS),
              clampT: Boolean(mDef.clampT),
              priority: 5,
              maxDim: 512,
              signal,
            }).then(tex => {
              if (!tex || signal?.aborted || disposed) return;
              mat.uniforms.uMap.value = tex;
              mat.uniforms.uHasMap.value = 1.0;
            });
          }
        }
      }));

      // If we haven't snapped spawn height onto a bridge/plaza yet and we're standing right over this WMO, snap now!
      if (!hasSnappedSpawnFloor && navMode === 'walk' && currentMeta && currentMeta.fixedEyeZ == null && camDist < 40) {
        wmoObj.updateMatrixWorld(true);
        const floorZ = sampleWalkFloorZ(camWorldX, camWorldY, camWorldZ - DEFAULT_EYE_HEIGHT, { allowHighSnap: true });
        if (floorZ + DEFAULT_EYE_HEIGHT > camWorldZ + 0.5) {
          camWorldZ = floorZ + DEFAULT_EYE_HEIGHT;
          hasSnappedSpawnFloor = true;
        }
      }
    }

    // Stream nearby WMO doodads in parallel batches (lamps, banners, statues inside cities/bridges!)
    if (wmoRoot.doodads.length > 0 && camDist < 190) {
      const setIdx = w.doodadSet || 0;
      const setsToUse = new Set([0, setIdx]);
      const chosen = [];
      for (const sIdx of setsToUse) {
        const ds = wmoRoot.doodadSets[sIdx];
        if (!ds) continue;
        for (let k = ds.startIndex; k < ds.startIndex + ds.count && k < wmoRoot.doodads.length; k++) {
          chosen.push(wmoRoot.doodads[k]);
        }
      }
      const sliceAll = chosen.slice(0, 64);
      for (let i = 0; i < sliceAll.length; i += 8) {
        if (signal?.aborted || disposed || !loadedTiles.has(tileRec.key)) break;
        await Promise.all(sliceAll.slice(i, i + 8).map(d => attachStaticM2ToParent(d.fileDataId, wmoObj, {
          pos: d.pos,
          quat: d.quat,
          scale: d.scale,
          tileRec,
          atmo,
          signal,
        })));
      }
    }
  }

  async function getStaticM2(m2Fid, signal) {
    if (m2ModelCache.has(m2Fid)) return m2ModelCache.get(m2Fid);
    const m2Bytes = await fetcher.fetch(m2Fid, { priority: 6, signal });
    if (!m2Bytes || signal?.aborted || disposed) return null;
    const header = parseM2Header(m2Bytes);
    if (!header || !header.sfid.length) {
      m2ModelCache.set(m2Fid, null);
      return null;
    }
    const skinBytes = await fetcher.fetch(header.sfid[0], { priority: 6, signal });
    if (!skinBytes || signal?.aborted || disposed) return null;
    const built = buildStaticM2Submeshes(header, skinBytes, { maxTriangles: 14000 });
    if (m2ModelCache.size >= 220) {
      m2ModelCache.delete(m2ModelCache.keys().next().value);
    }
    m2ModelCache.set(m2Fid, built);
    return built;
  }

  async function getSharedM2Parts(m2Fid, atmo, signal) {
    const poolKey = `${m2Fid}:${currentMeta?.atmosphere || 'elwynn'}`;
    if (m2GpuPool.has(poolKey)) return m2GpuPool.get(poolKey);
    const model = await getStaticM2(m2Fid, signal);
    if (!model || !model.submeshes.length || signal?.aborted || disposed) return null;
    if (m2GpuPool.has(poolKey)) return m2GpuPool.get(poolKey);

    const parts = [];
    for (const sub of model.submeshes) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(sub.positions, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(sub.normals, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(sub.uvs, 2));
      const ones = new Float32Array(sub.positions.length);
      ones.fill(1);
      geo.setAttribute('aColor', new THREE.BufferAttribute(ones, 3));
      geo.setIndex(new THREE.BufferAttribute(sub.indices, 1));

      const mat = createWowMeshMaterial(THREE, null, atmo, {
        twoSided: sub.twoSided,
        unlit: sub.unlit,
        alphaTest: sub.blendMode === 1 ? 0.36 : 0.0,
        transparent: sub.blendMode === 2,
        useVertexColors: false,
      });
      parts.push({ geo, mat });

      if (sub.texFid > 0) {
        getBlpDataTexture(sub.texFid, {
          clampS: sub.clampS,
          clampT: sub.clampT,
          priority: 7,
          maxDim: 256,
          signal,
        }).then(tex => {
          if (!tex || signal?.aborted || disposed) return;
          mat.uniforms.uMap.value = tex;
          mat.uniforms.uHasMap.value = 1.0;
        });
      }
    }

    if (m2GpuPool.size >= 180) {
      const oldKey = m2GpuPool.keys().next().value;
      const oldParts = m2GpuPool.get(oldKey);
      m2GpuPool.delete(oldKey);
      if (oldParts) {
        for (const p of oldParts) {
          p.geo?.dispose?.();
          p.mat?.dispose?.();
        }
      }
    }
    m2GpuPool.set(poolKey, parts);
    return parts;
  }

  async function attachStaticM2ToParent(m2Fid, parentObj, { pos, rotDeg = null, quat = null, scale = 1, tileRec, atmo, signal }) {
    if (!m2Fid || signal?.aborted || disposed || !loadedTiles.has(tileRec.key)) return;
    const parts = await getSharedM2Parts(m2Fid, atmo, signal);
    if (!parts || !parts.length || signal?.aborted || disposed || !loadedTiles.has(tileRec.key)) return;

    const holder = new THREE.Group();
    holder.position.set(pos[0], pos[1], pos[2]);
    if (quat) {
      holder.quaternion.set(quat[0], quat[1], quat[2], quat[3]);
    } else if (rotDeg) {
      holder.rotation.order = 'YXZ';
      holder.rotation.set(rotDeg[0] * DEG2RAD, rotDeg[1] * DEG2RAD, rotDeg[2] * DEG2RAD);
    }
    holder.scale.setScalar(scale || 1);

    for (const part of parts) {
      holder.add(new THREE.Mesh(part.geo, part.mat));
    }

    parentObj.add(holder);
    stats.props++;
  }

  // -------------------------------------------------------------------------
  // Tile Ring Streaming Manager
  // -------------------------------------------------------------------------

  function unloadTile(key) {
    const rec = loadedTiles.get(key);
    if (!rec) return;
    loadedTiles.delete(key);
    if (rec.group && worldRoot) worldRoot.remove(rec.group);
    for (const uid of rec.wmoUids) placedWmoUids.delete(uid);
    for (const uid of rec.doodadUids) placedDoodadUids.delete(uid);
    for (const d of rec.disposables) {
      waterMaterials.delete(d);
      d?.dispose?.();
    }
    stats.tiles = loadedTiles.size;
  }

  async function streamTile(tx, ty, isCenter, signal) {
    const key = `${tx}_${ty}`;
    if (loadedTiles.has(key) || !currentWdt || signal?.aborted || disposed) return;
    const entry = currentWdt.tiles.get(key);
    if (!entry || !entry.rootADT) return;

    const tileGroup = new THREE.Group();
    const wmoGroup = new THREE.Group();
    const doodadGroup = new THREE.Group();
    tileGroup.add(wmoGroup);
    tileGroup.add(doodadGroup);
    worldRoot.add(tileGroup);

    const tileRec = {
      key,
      tx,
      ty,
      group: tileGroup,
      wmoGroup,
      doodadGroup,
      root: null,
      terrainMeshes: [],
      wmoMeshes: [],
      wmoUids: [],
      doodadUids: [],
      disposables: [],
    };
    loadedTiles.set(key, tileRec);
    stats.tiles = loadedTiles.size;

    const prio = isCenter ? 1 : 4;
    const [rootBytes, tex0Bytes, obj0Bytes] = await Promise.all([
      fetcher.fetch(entry.rootADT, { priority: prio, signal }),
      entry.tex0ADT ? fetcher.fetch(entry.tex0ADT, { priority: prio + 0.5, signal }) : Promise.resolve(null),
      entry.obj0ADT ? fetcher.fetch(entry.obj0ADT, { priority: prio + 1, signal }) : Promise.resolve(null),
    ]);

    if (!rootBytes || signal?.aborted || disposed || !loadedTiles.has(key)) return;

    let root;
    try {
      root = parseADTRoot(rootBytes);
    } catch {
      return;
    }
    tileRec.root = root;

    let tex0 = null;
    if (tex0Bytes) {
      try {
        tex0 = parseADTTex0(tex0Bytes, { hasBigAlpha: currentWdt.hasBigAlpha });
      } catch {
        tex0 = null;
      }
    }

    // Snap initial camera height onto real terrain as soon as center tile arrives!
    if (isCenter && currentMeta) {
      const sample = sampleLoadedTerrainAndWater(camWorldX, camWorldY);
      if (sample) {
        camWorldZ = currentMeta.fixedEyeZ != null ? currentMeta.fixedEyeZ : (sample.surfaceZ + DEFAULT_EYE_HEIGHT);
      }
      emitStatus(`Streaming ${currentMeta.name} · Terrain loaded`, true);
    }

    const terrain = buildGpuSplatTerrainTile(tx, ty, root, tex0, currentAtmo, signal);
    tileGroup.add(terrain.group);
    tileRec.terrainMeshes.push(...terrain.terrainMeshes);
    tileRec.disposables.push(...terrain.disposables);

    const water = buildWaterMeshForTile(tx, ty, root, currentAtmo);
    if (water) {
      tileGroup.add(water.mesh);
      tileRec.disposables.push(...water.disposables);
    }

    // Stream WMOs & outdoor M2 doodads from _obj0.adt
    if (obj0Bytes && !signal?.aborted && !disposed) {
      let obj0 = null;
      try {
        obj0 = parseADTObj0(obj0Bytes);
      } catch {
        obj0 = null;
      }
      if (obj0) {
        const wmos = obj0.wmos
          .filter(w => w.fileDataId > 0)
          .map(w => ({ ...w, uid: w.uniqueId || `${w.fileDataId}:${Math.round(w.worldX)}:${Math.round(w.worldY)}`, dist: pointToAabbDist2D(camWorldX, camWorldY, w.boundsWorld) }))
          .filter(w => w.dist < (isCenter ? 680 : 480) && !placedWmoUids.has(w.uid))
          .sort((a, b) => a.dist - b.dist)
          .slice(0, isCenter ? 24 : 10);

        for (const w of wmos) {
          placedWmoUids.add(w.uid);
          tileRec.wmoUids.push(w.uid);
        }

        // Stream WMOs first (cities/bridges/buildings)
        for (let i = 0; i < wmos.length; i += 3) {
          if (signal?.aborted || disposed || !loadedTiles.has(key)) return;
          await Promise.all(wmos.slice(i, i + 3).map(w => streamWmoPlacement(w, tileRec, currentAtmo, signal)));
          if (isCenter) {
            emitStatus(`Live 3D · ${stats.wmos} structures · ${stats.props} props`, true);
          }
        }

        // Stream outdoor M2 doodads (trees, rocks, lamps, wagons, banners)
        const doodads = obj0.doodads
          .filter(d => d.fileDataId > 0 && d.scale >= 0.35 && d.scale <= 8.0)
          .map(d => ({ ...d, uid: d.uniqueId || `${d.fileDataId}:${Math.round(d.worldX)}:${Math.round(d.worldY)}`, dist: Math.hypot(d.worldX - camWorldX, d.worldY - camWorldY) }))
          .filter(d => d.dist >= 2.0 && d.dist <= (isCenter ? 310 : 210) && !placedDoodadUids.has(d.uid))
          .sort((a, b) => a.dist - b.dist)
          .slice(0, isCenter ? 210 : 70);

        for (const d of doodads) {
          placedDoodadUids.add(d.uid);
          tileRec.doodadUids.push(d.uid);
        }

        for (let i = 0; i < doodads.length; i += 6) {
          if (signal?.aborted || disposed || !loadedTiles.has(key)) return;
          await Promise.all(doodads.slice(i, i + 6).map(d => {
            const [sx, sy, sz] = worldToScene(d.worldX, d.worldY, d.worldZ);
            return attachStaticM2ToParent(d.fileDataId, tileRec.doodadGroup, {
              pos: [sx, sy, sz],
              rotDeg: d.rot,
              scale: d.scale,
              tileRec,
              atmo: currentAtmo,
              signal,
            });
          }));
        }

        if (isCenter) {
          emitStatus(`Live 3D · ${stats.wmos} structures · ${stats.props} props`, false);
        }
      }
    }
  }

  function updateStreamingRing() {
    if (!currentWdt || !sessionAbort || sessionAbort.signal.aborted || disposed) return;
    const t = worldToTile(camWorldX, camWorldY);
    const nextKey = `${t.tx}_${t.ty}`;
    if (nextKey === activeTileKey) return;
    activeTileKey = nextKey;
    const signal = sessionAbort.signal;

    // Unload tiles farther than Chebyshev distance 2
    for (const [key, rec] of [...loadedTiles.entries()]) {
      if (Math.max(Math.abs(rec.tx - t.tx), Math.abs(rec.ty - t.ty)) > 2) {
        unloadTile(key);
      }
    }

    // Stream center tile FIRST for sub-second first frame, then lazily fill surrounding ring 2 at a time!
    const neighbors = [
      [0, -1], [0, 1], [-1, 0], [1, 0],
      [-1, -1], [1, -1], [-1, 1], [1, 1],
    ];
    (async () => {
      if (!loadedTiles.has(nextKey)) {
        await streamTile(t.tx, t.ty, true, signal);
      }
      for (let i = 0; i < neighbors.length; i += 2) {
        if (signal.aborted || disposed) return;
        const batch = neighbors.slice(i, i + 2);
        await Promise.all(batch.map(([dx, dy]) => {
          const ntx = t.tx + dx;
          const nty = t.ty + dy;
          if (loadedTiles.has(`${ntx}_${nty}`)) return Promise.resolve();
          return streamTile(ntx, nty, false, signal);
        }));
      }
    })();
  }

  // -------------------------------------------------------------------------
  // Public Location Loader
  // -------------------------------------------------------------------------

  async function ensureInitialized() {
    if (disposed) return false;
    if (renderer) return true;
    if (!initPromise) {
      initPromise = (async () => {
        THREE = await loadThree();
        if (disposed || !container) return false;

        renderer = new THREE.WebGLRenderer({
          antialias: true,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: false,
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        maxAnisotropy = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 4);

        const canvas = renderer.domElement;
        canvas.className = 'sv-canvas sv-canvas--live3d';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.display = 'block';
        canvas.addEventListener('webglcontextlost', e => e.preventDefault(), false);
        container.appendChild(canvas);

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(fov, 16 / 9, 0.4, 3400);
        raycaster = new THREE.Raycaster();
        worldRoot = new THREE.Group();
        scene.add(worldRoot);

        // Google Street View style glowing 3D ground disc cursor
        const discGroup = new THREE.Group();
        const outerRing = new THREE.Mesh(
          new THREE.RingGeometry(1.15, 1.55, 32),
          new THREE.MeshBasicMaterial({ color: 0xf0c05a, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false }),
        );
        const innerDisc = new THREE.Mesh(
          new THREE.RingGeometry(0.01, 1.12, 32),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }),
        );
        discGroup.add(innerDisc, outerRing);
        discGroup.visible = false;
        discGroup.renderOrder = 25;
        scene.add(discGroup);
        groundCursorMesh = discGroup;

        resize();
        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => resize());
          resizeObserver.observe(container);
        }

        container.addEventListener('pointerdown', onPointerDown);
        container.addEventListener('pointermove', onPointerMove);
        container.addEventListener('pointerup', onPointerUp);
        container.addEventListener('pointercancel', onPointerUp);
        container.addEventListener('pointerleave', onPointerLeave);
        container.addEventListener('wheel', onWheel, { passive: false });
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);

        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(tick);
        return true;
      })();
    }
    return initPromise;
  }

  function clearWorldSession() {
    if (sessionAbort) {
      sessionAbort.abort();
      sessionAbort = null;
    }
    for (const key of [...loadedTiles.keys()]) {
      unloadTile(key);
    }
    placedWmoUids.clear();
    placedDoodadUids.clear();
    waterMaterials.clear();
    activeTileKey = '';
    walkGlide = null;
    hoveredGroundHit = null;
    if (groundCursorMesh) groundCursorMesh.visible = false;
    stats = { tiles: 0, wmos: 0, props: 0, phase: 'idle' };
  }

  /**
   * Load any Blizzard CASC world location live in real-time 3D.
   */
  async function loadLocation(meta) {
    const ok = await ensureInitialized();
    if (!ok || disposed || !meta) return false;

    const myGen = ++loadGen;
    clearWorldSession();
    sessionAbort = new AbortController();
    const signal = sessionAbort.signal;

    const regionInfo = CASC_WORLD_REGIONS[meta.regionId] || CASC_WORLD_REGIONS['eastern-kingdoms'];
    const wdtFid = meta.wdtFid || regionInfo.wdtFid;
    const atmoKey = meta.atmosphere || inferAtmosphereForPoint(meta.regionId, meta.worldX, meta.worldY, meta.zoneId);
    currentAtmo = ATMOSPHERE_PRESETS[atmoKey] || ATMOSPHERE_PRESETS.elwynn;
    currentMeta = { ...meta, wdtFid, atmosphere: atmoKey };

    // Rebuild sky dome & placeholder ground texture for biome
    if (skyMesh) {
      scene.remove(skyMesh);
      skyMesh.geometry?.dispose?.();
      skyMesh.material?.dispose?.();
    }
    skyMesh = createSkyDomeMesh(THREE, currentAtmo);
    scene.add(skyMesh);
    placeholderGroundTex?.dispose?.();
    placeholderGroundTex = makePlaceholderGroundTexture(currentAtmo);

    originX = meta.worldX;
    originY = meta.worldY;
    camWorldX = meta.worldX;
    camWorldY = meta.worldY;
    camWorldZ = meta.fixedEyeZ != null ? meta.fixedEyeZ : 60;
    yawDeg = wrapDeg(meta.headingDeg ?? 0);
    pitchDeg = clamp(meta.pitchDeg ?? 0, -82, 82);
    hasSnappedSpawnFloor = meta.fixedEyeZ != null;

    emitOrientation();
    emitPosition();
    emitStatus(`Connecting to Blizzard CASC · ${meta.name || regionInfo.name}…`, true);

    // 1. Fetch & parse continent WDT
    let wdt = wdtCache.get(wdtFid);
    if (!wdt) {
      const wdtBytes = await fetcher.fetch(wdtFid, { priority: 0, signal, cacheBytes: true });
      if (!wdtBytes || signal.aborted || myGen !== loadGen || disposed) {
        emitStatus('Could not reach CASC map data — try 360° Pano mode', false);
        return false;
      }
      wdt = parseWDT(wdtBytes);
      wdtCache.set(wdtFid, wdt);
    }
    if (signal.aborted || myGen !== loadGen || disposed) return false;
    currentWdt = wdt;

    // 2. If exact dropped tile is ocean/void (not in WDT), snap cleanly to nearest valid land tile!
    const initTile = worldToTile(camWorldX, camWorldY);
    if (!wdt.tiles.has(`${initTile.tx}_${initTile.ty}`) && wdt.tileList.length > 0) {
      let bestTile = null;
      let bestDist = Infinity;
      for (const candidate of wdt.tileList) {
        if (!candidate.rootADT) continue;
        const d = Math.hypot(candidate.tx - initTile.tx, candidate.ty - initTile.ty);
        if (d < bestDist) {
          bestDist = d;
          bestTile = candidate;
        }
      }
      if (bestTile) {
        const c = tileToWorld(bestTile.tx, bestTile.ty);
        camWorldX = c.worldX - TILE_SIZE * 0.5;
        camWorldY = c.worldY - TILE_SIZE * 0.5;
        originX = camWorldX;
        originY = camWorldY;
        currentMeta.worldX = camWorldX;
        currentMeta.worldY = camWorldY;
      }
    }

    updateStreamingRing();
    return true;
  }

  // -------------------------------------------------------------------------
  // Input Handlers (Drag-to-Look, Click-to-Walk Ground Disc, WASD, Fly)
  // -------------------------------------------------------------------------

  function updateGroundHoverCursor(clientX, clientY) {
    if (!groundCursorMesh || !raycaster || !camera || !container || navMode !== 'walk') {
      if (groundCursorMesh) groundCursorMesh.visible = false;
      hoveredGroundHit = null;
      return;
    }
    const now = performance.now();
    if (now - lastHoverRaycastAt < 28) return;
    lastHoverRaycastAt = now;

    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(ndc, camera);
    raycaster.far = 140;

    const [camSx, , camSz] = worldToScene(camWorldX, camWorldY, camWorldZ);
    const hits = raycaster.intersectObjects(getAllWalkableMeshesNear(camSx, camSz, 145), false);
    for (const hit of hits) {
      if (hit.distance < 3.5) continue;
      let normal = new THREE.Vector3(0, 1, 0);
      if (hit.face?.normal) {
        normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).normalize();
      }
      if (normal.y < 0.45) continue; // Only walkable floors/ground, not vertical walls
      hoveredGroundHit = { point: hit.point.clone(), normal };
      groundCursorMesh.position.copy(hit.point).addScaledVector(normal, 0.14);
      groundCursorMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      const s = clamp(hit.distance * 0.032, 0.7, 2.4);
      groundCursorMesh.scale.setScalar(s);
      groundCursorMesh.visible = true;
      container.style.cursor = 'pointer';
      return;
    }

    hoveredGroundHit = null;
    groundCursorMesh.visible = false;
    container.style.cursor = isDragging ? 'grabbing' : 'grab';
  }

  function startWalkGlideTo(scenePoint) {
    const [wx, wy, wz] = sceneToWorld(scenePoint.x, scenePoint.y, scenePoint.z);
    const dist = Math.hypot(wx - camWorldX, wy - camWorldY);
    if (dist < 1.2) return;
    walkGlide = {
      startX: camWorldX,
      startY: camWorldY,
      startZ: camWorldZ,
      endX: wx,
      endY: wy,
      endZ: wz + DEFAULT_EYE_HEIGHT,
      startTime: performance.now(),
      duration: clamp(dist * 18, 320, 820),
    };
  }

  function onPointerDown(event) {
    if (disposed || (event.button && event.button !== 0)) return;
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    container?.setPointerCapture?.(event.pointerId);

    if (activePointers.size === 1) {
      isDragging = true;
      didDragMove = false;
      pointerDownPos = { x: event.clientX, y: event.clientY };
      lastPointer = { x: event.clientX, y: event.clientY };
      velYaw = 0;
      velPitch = 0;
      container?.classList.add('is-dragging');
    } else if (activePointers.size === 2) {
      isDragging = false;
      const pts = [...activePointers.values()];
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  }

  function onPointerMove(event) {
    if (disposed) return;
    if (!activePointers.has(event.pointerId)) {
      if (event.pointerType !== 'touch') {
        updateGroundHoverCursor(event.clientX, event.clientY);
      }
      return;
    }
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 0) {
        targetFov = clamp(targetFov + (lastPinchDist - dist) * 0.14, 32, 95);
      }
      lastPinchDist = dist;
      return;
    }

    if (!isDragging) return;
    if (Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y) > 6) {
      didDragMove = true;
      if (groundCursorMesh) groundCursorMesh.visible = false;
    }

    const dx = event.clientX - lastPointer.x;
    const dy = event.clientY - lastPointer.y;
    lastPointer = { x: event.clientX, y: event.clientY };
    const sens = (fov / 70) * 0.21;
    yawDeg = wrapDeg(yawDeg - dx * sens);
    pitchDeg = clamp(pitchDeg + dy * sens, -82, 82);
    velYaw = -dx * sens * 0.45;
    velPitch = dy * sens * 0.45;
    emitOrientation();
  }

  function onPointerUp(event) {
    if (disposed) return;
    const wasSingle = activePointers.size === 1;
    activePointers.delete(event.pointerId);
    try { container?.releasePointerCapture?.(event.pointerId); } catch { /* ignore */ }
    if (activePointers.size === 0) {
      isDragging = false;
      container?.classList.remove('is-dragging');
      // Google Street View click-to-walk on the ground disc!
      if (wasSingle && !didDragMove && navMode === 'walk') {
        lastHoverRaycastAt = 0;
        updateGroundHoverCursor(event.clientX, event.clientY);
        if (hoveredGroundHit?.point) {
          startWalkGlideTo(hoveredGroundHit.point);
        }
      }
    }
  }

  function onPointerLeave() {
    if (groundCursorMesh) groundCursorMesh.visible = false;
    hoveredGroundHit = null;
  }

  function onWheel(event) {
    if (disposed) return;
    event.preventDefault();
    targetFov = clamp(targetFov + Math.sign(event.deltaY) * 4.5, 32, 95);
  }

  function onKeyDown(event) {
    if (disposed) return;
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const code = event.code;
    if (code === 'KeyF') {
      setNavMode(navMode === 'walk' ? 'fly' : 'walk');
      return;
    }
    if (/^(KeyW|KeyA|KeyS|KeyD|KeyQ|KeyE|KeyC|Space|ShiftLeft|ShiftRight|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(code)) {
      keysDown.add(code);
      walkGlide = null;
    }
  }

  function onKeyUp(event) {
    keysDown.delete(event.code);
  }

  function setNavMode(nextMode) {
    const normalized = nextMode === 'fly' ? 'fly' : 'walk';
    if (normalized === navMode) return;
    navMode = normalized;
    walkGlide = null;
    if (navMode === 'fly' && groundCursorMesh) groundCursorMesh.visible = false;
    onModeChange?.(navMode);
    emitStatus(
      navMode === 'fly'
        ? 'Free Fly Mode · WASD + Space/C · Shift Boost'
        : `Live 3D · ${stats.wmos} structures · ${stats.props} props`,
      false,
    );
  }

  // -------------------------------------------------------------------------
  // Main 60 FPS Render & Physics Loop
  // -------------------------------------------------------------------------

  function tick(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    // Inertia look
    if (!isDragging && (Math.abs(velYaw) > 0.01 || Math.abs(velPitch) > 0.01)) {
      yawDeg = wrapDeg(yawDeg + velYaw);
      pitchDeg = clamp(pitchDeg + velPitch, -82, 82);
      velYaw *= Math.pow(0.84, dt * 60);
      velPitch *= Math.pow(0.84, dt * 60);
      emitOrientation();
    }

    // Smooth FOV zoom
    if (Math.abs(targetFov - fov) > 0.05) {
      fov += (targetFov - fov) * Math.min(1, dt * 12);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      emitOrientation();
    }

    // Click-to-walk Street View glide
    let moved = false;
    if (walkGlide) {
      const t = clamp((now - walkGlide.startTime) / walkGlide.duration, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      camWorldX = walkGlide.startX + (walkGlide.endX - walkGlide.startX) * ease;
      camWorldY = walkGlide.startY + (walkGlide.endY - walkGlide.startY) * ease;
      const targetFeet = sampleWalkFloorZ(camWorldX, camWorldY, camWorldZ - DEFAULT_EYE_HEIGHT);
      camWorldZ += (targetFeet + DEFAULT_EYE_HEIGHT - camWorldZ) * Math.min(1, dt * 14);
      moved = true;
      if (t >= 1) walkGlide = null;
    }

    // Keyboard WASD / Arrow movement
    const yawRad = yawDeg * DEG2RAD;
    const pitchRad = pitchDeg * DEG2RAD;
    const fwdX = Math.sin(yawRad);
    const fwdZ = -Math.cos(yawRad);
    const rightX = Math.cos(yawRad);
    const rightZ = Math.sin(yawRad);

    let moveFwd = 0;
    let moveRight = 0;
    let moveUp = 0;
    if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) moveFwd += 1;
    if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) moveFwd -= 1;
    if (keysDown.has('KeyD')) moveRight += 1;
    if (keysDown.has('KeyA')) moveRight -= 1;
    if (keysDown.has('ArrowLeft')) { yawDeg = wrapDeg(yawDeg - 95 * dt); emitOrientation(); }
    if (keysDown.has('ArrowRight')) { yawDeg = wrapDeg(yawDeg + 95 * dt); emitOrientation(); }
    if (keysDown.has('Space') || keysDown.has('KeyE')) moveUp += 1;
    if (keysDown.has('KeyC') || keysDown.has('KeyQ')) moveUp -= 1;

    if (moveFwd !== 0 || moveRight !== 0 || (navMode === 'fly' && moveUp !== 0)) {
      const boost = keysDown.has('ShiftLeft') || keysDown.has('ShiftRight');
      const speed = navMode === 'fly'
        ? (boost ? FLY_BOOST_SPEED : FLY_SPEED)
        : (boost ? SPRINT_SPEED : WALK_SPEED);
      const stepDist = speed * dt;

      if (navMode === 'fly') {
        const cosP = Math.cos(pitchRad);
        const sxDelta = (fwdX * cosP * moveFwd + rightX * moveRight) * stepDist;
        const szDelta = (fwdZ * cosP * moveFwd + rightZ * moveRight) * stepDist;
        const syDelta = (Math.sin(pitchRad) * moveFwd + moveUp) * stepDist;
        camWorldY -= sxDelta;
        camWorldX -= szDelta;
        camWorldZ += syDelta;
      } else {
        const mag = Math.hypot(moveFwd, moveRight) || 1;
        const sxDelta = ((fwdX * moveFwd + rightX * moveRight) / mag) * stepDist;
        const szDelta = ((fwdZ * moveFwd + rightZ * moveRight) / mag) * stepDist;
        camWorldY -= sxDelta;
        camWorldX -= szDelta;
        const floorZ = sampleWalkFloorZ(camWorldX, camWorldY, camWorldZ - DEFAULT_EYE_HEIGHT);
        camWorldZ += (floorZ + DEFAULT_EYE_HEIGHT - camWorldZ) * Math.min(1, dt * 12);
      }
      moved = true;
    }

    if (moved) {
      updateStreamingRing();
      emitPosition();
    }

    const activeMotion = isDragging || moved || Boolean(walkGlide) || Math.abs(velYaw) > 0.01 || Math.abs(velPitch) > 0.01 || Math.abs(targetFov - fov) > 0.05;
    if (!activeMotion && dirtyFrames <= 0 && (now - lastRenderedAt) < 120) {
      return;
    }
    if (dirtyFrames > 0) dirtyFrames--;
    lastRenderedAt = now;

    // Apply camera transform
    const [cx, cy, cz] = worldToScene(camWorldX, camWorldY, camWorldZ);
    camera.position.set(cx, cy, cz);
    const cosP = Math.cos(pitchRad);
    camera.lookAt(cx + fwdX * cosP * 50, cy + Math.sin(pitchRad) * 50, cz + fwdZ * cosP * 50);

    if (skyMesh) {
      skyMesh.position.set(cx, cy, cz);
      skyMesh.material.uniforms.uTime.value = now * 0.001;
    }
    for (const wm of waterMaterials) {
      wm.uniforms.uTime.value = now * 0.001;
    }

    renderer.render(scene, camera);
  }

  function resize() {
    if (!renderer || !camera || !container) return;
    const w = Math.max(1, container.clientWidth || window.innerWidth || 800);
    const h = Math.max(1, container.clientHeight || window.innerHeight || 600);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (rafId) cancelAnimationFrame(rafId);
    clearWorldSession();

    if (container) {
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('wheel', onWheel);
      container.style.cursor = '';
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    }
    resizeObserver?.disconnect?.();

    for (const parts of m2GpuPool.values()) {
      for (const p of parts) {
        p.geo?.dispose?.();
        p.mat?.dispose?.();
      }
    }
    m2GpuPool.clear();
    for (const tex of blpTexCache.values()) tex?.dispose?.();
    blpTexCache.clear();
    placeholderGroundTex?.dispose?.();
    skyMesh?.geometry?.dispose?.();
    skyMesh?.material?.dispose?.();

    if (renderer) {
      const gl = renderer.getContext?.();
      renderer.dispose?.();
      gl?.getExtension?.('WEBGL_lose_context')?.loseContext?.();
      renderer.domElement?.remove?.();
      renderer = null;
    }
  }

  return {
    loadLocation,
    setNavMode,
    getNavMode: () => navMode,
    faceNorth() {
      yawDeg = 0;
      pitchDeg = 0;
      emitOrientation();
    },
    zoomBy(deltaFov) {
      targetFov = clamp(targetFov + deltaFov, 32, 95);
    },
    nudgeLook(dYaw, dPitch) {
      yawDeg = wrapDeg(yawDeg + dYaw);
      pitchDeg = clamp(pitchDeg + dPitch, -82, 82);
      emitOrientation();
    },
    getOrientation: () => ({ yawDeg: wrapDeg(yawDeg), pitchDeg, fov }),
    getWorldPosition: () => ({ worldX: camWorldX, worldY: camWorldY, worldZ: camWorldZ, regionId: currentMeta?.regionId }),
    resize,
    dispose,
  };
}
