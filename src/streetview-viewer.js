// Azeroth Street View 360° Panorama Stage & Native <dialog> Observatory Viewer.
// Lazy-loads src/vendor/boss-3d-engine.min.js (Three.js subset), renders inverted SphereGeometry
// with progressive R2 WebP upgrades + seamless procedural vista fallback, 3D projected walking
// chevrons, gyroscope support, interactive FOV mini-map, and strict WEBGL_lose_context hygiene.

import { localeFromPath, localizePath } from './i18n.js';
import { playPath } from './library-paths.js';
import {
  STREETVIEW_REGIONS,
  buildProceduralPanoramaCanvas,
} from './streetview-data.js';
import {
  cascWorldToContinentUv,
  continentUvToCascWorld,
  encodeStreetView3DParam,
  resolveLiveZoneInfo,
  resolveNodeCascMeta,
} from './streetview-world-coords.js';
import { calibrateCascRegionRect } from './terrain-3d.js';
import { unlockGameAchievement } from './achievement-toast.js';
import {
  isLocalCascSupported,
  hasSavedLocalCascHandle,
  getLocalCascStatus,
  pickAndConnectLocalCasc,
  reconnectSavedLocalCasc,
  switchLocalCascProduct,
  disconnectLocalCasc,
  fetchLocalCascFile,
} from './streetview-local-casc.js';

const isLocalDevHost = typeof window !== 'undefined'
  && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
const isBakeMode = typeof window !== 'undefined'
  && new URLSearchParams(window.location.search).get('svbake') === '1';

const LOCAL_WOW_PRODUCT_LABELS = {
  wow: 'Retail',
  wowt: 'Retail PTR',
  wowxptr: 'Retail PTR',
  wow_beta: 'Beta',
  wow_classic: 'Classic',
  wow_classic_era: 'Classic Era',
  wow_classic_era_ptr: 'Classic Era PTR',
  wow_classic_ptr: 'Classic PTR',
  wow_classic_beta: 'Classic Beta',
  wow_anniversary: 'Anniversary',
};

function getLocalProductCode(productOrObj) {
  if (!productOrObj) return '';
  if (typeof productOrObj === 'string') return productOrObj;
  return String(productOrObj.id || productOrObj.product || productOrObj.code || productOrObj.key || '');
}

function formatLocalProductLabel(productOrObj) {
  if (!productOrObj) return 'WoW';
  if (typeof productOrObj === 'object') {
    if (productOrObj.label || productOrObj.name || productOrObj.displayName) {
      return String(productOrObj.label || productOrObj.name || productOrObj.displayName);
    }
    const code = getLocalProductCode(productOrObj);
    return LOCAL_WOW_PRODUCT_LABELS[code] || code || 'WoW';
  }
  const code = String(productOrObj);
  return LOCAL_WOW_PRODUCT_LABELS[code] || code;
}

let live3dModulePromise = null;
function loadLive3DModule() {
  if (!live3dModulePromise) {
    live3dModulePromise = import('./streetview-3d-world.js');
  }
  return live3dModulePromise;
}

let enginePromise = null;

function loadThreeEngine() {
  if (!enginePromise) {
    enginePromise = import('./vendor/boss-3d-engine.min.js');
  }
  return enginePromise;
}

const prewarmImageCache = new Map();
const MAX_PREWARM_CACHE = 24;

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function wrapDeg(deg) {
  return ((deg % 360) + 360) % 360;
}

function shortestAngleDiff(fromDeg, toDeg) {
  let diff = ((toDeg - fromDeg + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  return diff;
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatEraLabel(eraMask) {
  if (!Array.isArray(eraMask) || !eraMask.length) return 'Azeroth';
  const first = eraMask[0];
  return String(first)
    .split('-')
    .map(w => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

function regionName(regionId) {
  return STREETVIEW_REGIONS[regionId]?.name || regionId || 'Azeroth';
}

function buildSubtitleText(subzone, zoneName, regName) {
  const parts = [];
  for (const raw of [subzone, zoneName, regName]) {
    const s = String(raw || '').trim();
    if (s && !parts.some(p => p.toLowerCase() === s.toLowerCase())) {
      parts.push(s);
    }
  }
  return parts.join(' · ');
}

function formatWayCoords(node) {
  const u = clamp(Number(node?.zoneUv?.[0] ?? 0.5), 0, 1);
  const v = clamp(Number(node?.zoneUv?.[1] ?? 0.5), 0, 1);
  const x = (u * 100).toFixed(1);
  const y = (v * 100).toFixed(1);
  return `/way ${x} ${y} ${node?.name || 'Waypoint'}`;
}

const TIME_OF_DAY_ORDER = ['day', 'sunset', 'night', 'dawn'];

const TIME_OF_DAY_UI = {
  day: {
    label: 'Noon',
    toast: 'Time of Day: High Noon',
    icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.5M12 19v2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.5 12H5M19 12h2.5M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>',
  },
  sunset: {
    label: 'Sunset',
    toast: 'Time of Day: Golden Hour',
    icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 17h18M7 17a5 5 0 0 1 10 0M12 6v3M5.6 10.6l2.1 2.1M18.4 10.6l-2.1 2.1"/></svg>',
  },
  night: {
    label: 'Night',
    toast: 'Time of Day: Starlit Night',
    icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a7.5 7.5 0 1 0 10.5 10.5z"/></svg>',
  },
  dawn: {
    label: 'Dawn',
    toast: 'Time of Day: Rose Dawn',
    icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 18h18M8 18a4 4 0 0 1 8 0M12 4v4M9.5 6.5L12 4l2.5 2.5M5 13l2 1.2M19 13l-2 1.2"/></svg>',
  },
};

const WEATHER_ORDER = ['auto', 'clear', 'snow', 'rain', 'embers', 'arcane'];

const WEATHER_UI = {
  auto: {
    label: 'Auto',
    toast: 'Weather: Auto Biome',
    icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 18h11a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7.3 8.4 3.5 3.5 0 0 0 6.5 18z"/><path d="M18 4l.7 1.8L20.5 6.5l-1.8.7L18 9l-.7-1.8-1.8-.7 1.8-.7z"/></svg>',
  },
  clear: {
    label: 'Clear',
    toast: 'Weather: Clear Skies',
    icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M3 12h2M19 12h2M5.6 18.4L7 17M17 7l1.4-1.4"/></svg>',
  },
  snow: {
    label: 'Snow',
    toast: 'Weather: Snowfall',
    icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.8L12 7l2.5-2.2M9.5 19.2L12 17l2.5 2.2"/></svg>',
  },
  rain: {
    label: 'Rain',
    toast: 'Weather: Rainfall',
    icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15h11.5a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 8.2 6.8 3.5 3.5 0 0 0 6 15z"/><path d="M8.5 18l-1 3M13 18l-1 3M17.5 18l-1 3"/></svg>',
  },
  embers: {
    label: 'Embers',
    toast: 'Weather: Rising Embers',
    icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21c4 0 6.5-2.7 6.5-6.2 0-3.1-2-5.6-3.7-7.8-.4 1.5-1.4 2.4-2.3 2.8.5-2.5-.3-5-2.5-6.8-.3 2.7-2.2 4.4-3.3 6.2A6.5 6.5 0 0 0 5.5 14.8C5.5 18.3 8 21 12 21z"/></svg>',
  },
  arcane: {
    label: 'Arcane',
    toast: 'Weather: Arcane Motes',
    icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6-5.6-1.9 5.6-1.9z"/><circle cx="18.5" cy="5.5" r="1"/><circle cx="5.5" cy="18.5" r="1"/></svg>',
  },
};

function slugifyFilename(text) {
  return String(text || 'azeroth')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'azeroth';
}

function prewarmUrl(url) {
  if (!url || typeof Image === 'undefined') return;
  if (prewarmImageCache.has(url)) return;
  if (prewarmImageCache.size >= MAX_PREWARM_CACHE) {
    const oldestKey = prewarmImageCache.keys().next().value;
    prewarmImageCache.delete(oldestKey);
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.decoding = 'async';
  img.src = url;
  prewarmImageCache.set(url, img);
}

/**
 * Standalone reusable Three.js 360° equirectangular panorama stage.
 * Shared by both the full Azeroth Street View modal and WoWGuesser (/wowguesser/).
 */
export function createStandalonePanoStage(container, {
  onYawChange,
  onPitchChange,
  onFovChange,
  onLoadStateChange,
  interactive = true,
  allowZoom = true,
  initialFov = 72,
} = {}) {
  let THREE = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let sphereMesh = null;
  let sphereGeo = null;
  let sphereMat = null;
  let currentTexture = null;
  let resizeObserver = null;
  let rafId = null;
  let disposed = false;
  let initialized = false;
  let initPromise = null;
  let loadSeq = 0;

  // Crossfade curtain canvas used during 320ms walking dolly-zoom transitions
  let fadeOverlay = null;
  let fadeTimer = null;

  // Camera state (world compass yawDeg: 0=N, 90=E, 180=S, 270=W)
  let currentNode = null;
  let yawDeg = 0;
  let pitchDeg = 0;
  let fov = clamp(initialFov, 30, 95);
  let targetFov = fov;
  let velYaw = 0;
  let velPitch = 0;
  let lastRenderTime = 0;

  // Smooth scripted orientation / dolly transition
  let walkTransition = null;

  // Pointer & pinch tracking
  const activePointers = new Map();
  let isDragging = false;
  let lastPointer = { x: 0, y: 0 };
  let lastPinchDist = 0;

  // Gyroscope tracking
  let gyroEnabled = false;
  let gyroBaseAlpha = null;
  let gyroStartYaw = 0;

  function emitOrientation() {
    onYawChange?.(wrapDeg(yawDeg), pitchDeg, fov);
    onPitchChange?.(pitchDeg);
  }

  function applyCameraLook() {
    if (!camera) return;
    const northOffset = currentNode?.northYawDeg || 0;
    // With SphereGeometry.scale(-1, 1, 1), equirectangular u=0.5 (North) sits at (-1,0,0),
    // u=0.75 (East) at (0,0,-1), u=0.0 (South) at (+1,0,0), u=0.25 (West) at (0,0,+1).
    const phi = ((180 + yawDeg - northOffset) * Math.PI) / 180;
    const pitchRad = (pitchDeg * Math.PI) / 180;
    const cosP = Math.cos(pitchRad);
    const lx = Math.cos(phi) * cosP * 100;
    const ly = Math.sin(pitchRad) * 100;
    const lz = Math.sin(phi) * cosP * 100;
    camera.lookAt(lx, ly, lz);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }

  function resize() {
    if (!renderer || !camera || !container) return;
    const w = Math.max(1, container.clientWidth || window.innerWidth || 800);
    const h = Math.max(1, container.clientHeight || window.innerHeight || 600);
    const dpr = Math.min(typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function swapTexture(nextTexture) {
    if (disposed || !sphereMat) {
      nextTexture?.dispose?.();
      return;
    }
    const prev = currentTexture;
    currentTexture = nextTexture;
    if (THREE?.SRGBColorSpace) {
      currentTexture.colorSpace = THREE.SRGBColorSpace;
    }
    currentTexture.needsUpdate = true;
    sphereMat.map = currentTexture;
    sphereMat.needsUpdate = true;
    if (prev && prev !== currentTexture) {
      prev.dispose?.();
    }
  }

  function loadImageTexture(url) {
    return new Promise((resolve, reject) => {
      if (!url || !THREE) {
        reject(new Error('Missing URL or engine'));
        return;
      }
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin('anonymous');
      loader.load(
        url,
        texture => resolve(texture),
        undefined,
        err => reject(err || new Error('Failed to load panorama texture')),
      );
    });
  }

  function onContextLost(event) {
    event.preventDefault();
  }

  function onPointerDown(event) {
    if (!interactive || disposed) return;
    if (event.button && event.button !== 0) return;
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    container?.setPointerCapture?.(event.pointerId);

    if (activePointers.size === 1) {
      isDragging = true;
      lastPointer = { x: event.clientX, y: event.clientY };
      velYaw = 0;
      velPitch = 0;
      walkTransition = null;
      container?.classList.add('is-dragging');
    } else if (activePointers.size === 2) {
      isDragging = false;
      const pts = [...activePointers.values()];
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  }

  function onPointerMove(event) {
    if (!interactive || disposed || !activePointers.has(event.pointerId)) return;
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (activePointers.size === 2 && allowZoom) {
      const pts = [...activePointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 0) {
        const delta = (lastPinchDist - dist) * 0.14;
        targetFov = clamp(targetFov + delta, 30, 95);
        onFovChange?.(targetFov);
      }
      lastPinchDist = dist;
      return;
    }

    if (!isDragging) return;
    const dx = event.clientX - lastPointer.x;
    const dy = event.clientY - lastPointer.y;
    lastPointer = { x: event.clientX, y: event.clientY };

    const sensitivity = (fov / 72) * 0.18;
    const dYaw = -dx * sensitivity;
    const dPitch = dy * sensitivity;
    yawDeg = wrapDeg(yawDeg + dYaw);
    pitchDeg = clamp(pitchDeg + dPitch, -82, 82);
    velYaw = dYaw * 0.85;
    velPitch = dPitch * 0.85;
  }

  function onPointerUp(event) {
    activePointers.delete(event.pointerId);
    if (activePointers.size < 2) {
      lastPinchDist = 0;
    }
    if (activePointers.size === 0) {
      isDragging = false;
      container?.classList.remove('is-dragging');
    } else if (activePointers.size === 1) {
      const [pt] = activePointers.values();
      lastPointer = { x: pt.x, y: pt.y };
      isDragging = true;
    }
  }

  function onWheel(event) {
    if (!interactive || !allowZoom || disposed) return;
    event.preventDefault();
    const delta = clamp(event.deltaY, -140, 140) * 0.045;
    targetFov = clamp(targetFov + delta, 30, 95);
    onFovChange?.(targetFov);
  }

  function onDeviceOrientation(event) {
    if (!gyroEnabled || disposed) return;
    if (!Number.isFinite(event.alpha) || !Number.isFinite(event.beta)) return;
    if (gyroBaseAlpha === null) {
      gyroBaseAlpha = event.alpha;
      gyroStartYaw = yawDeg;
    }
    const deltaAlpha = gyroBaseAlpha - event.alpha;
    yawDeg = wrapDeg(gyroStartYaw + deltaAlpha);
    pitchDeg = clamp(event.beta - 75, -82, 82);
  }

  async function init() {
    if (initialized) return;
    if (initPromise) return initPromise;

    initPromise = (async () => {
      THREE = await loadThreeEngine();
      if (disposed) return;

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
      renderer.domElement.className = 'sv-pano-canvas';
      renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(fov, 16 / 9, 0.1, 1100);
      camera.position.set(0, 0, 0);

      // Inverted equirectangular sphere
      sphereGeo = new THREE.SphereGeometry(500, 64, 40);
      sphereGeo.scale(-1, 1, 1);
      sphereMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
      scene.add(sphereMesh);

      if (container) {
        renderer.domElement.style.display = 'block';
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        container.appendChild(renderer.domElement);
        fadeOverlay = document.createElement('div');
        fadeOverlay.className = 'sv-stage-crossfade';
        fadeOverlay.setAttribute('aria-hidden', 'true');
        container.appendChild(fadeOverlay);

        container.addEventListener('pointerdown', onPointerDown);
        container.addEventListener('pointermove', onPointerMove);
        container.addEventListener('pointerup', onPointerUp);
        container.addEventListener('pointercancel', onPointerUp);
        container.addEventListener('wheel', onWheel, { passive: false });

        if (typeof ResizeObserver === 'function') {
          resizeObserver = new ResizeObserver(() => resize());
          resizeObserver.observe(container);
        }
      }

      resize();
      initialized = true;
      startRenderLoop();
    })();

    return initPromise;
  }

  function startRenderLoop() {
    if (rafId !== null || typeof requestAnimationFrame !== 'function') return;
    lastRenderTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const loop = now => {
      if (disposed) {
        rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.004, (now - lastRenderTime) / 1000));
      lastRenderTime = now;

      // Scripted walk / face-north ease
      if (walkTransition) {
        const t = clamp((now - walkTransition.startTime) / walkTransition.duration, 0, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        if (walkTransition.targetYaw !== null) {
          yawDeg = wrapDeg(walkTransition.startYaw + walkTransition.deltaYaw * eased);
        }
        if (walkTransition.targetPitch !== null) {
          pitchDeg = clamp(walkTransition.startPitch + (walkTransition.targetPitch - walkTransition.startPitch) * eased, -82, 82);
        }
        if (walkTransition.targetFov !== null) {
          fov = walkTransition.startFov + (walkTransition.targetFov - walkTransition.startFov) * eased;
          targetFov = fov;
        }
        if (t >= 1) {
          const done = walkTransition.onComplete;
          walkTransition = null;
          done?.();
        }
      } else {
        // Inertial drag decay
        if (!isDragging && (Math.abs(velYaw) > 0.004 || Math.abs(velPitch) > 0.004)) {
          const decay = Math.pow(0.88, dt * 60);
          yawDeg = wrapDeg(yawDeg + velYaw * (dt * 60));
          pitchDeg = clamp(pitchDeg + velPitch * (dt * 60), -82, 82);
          velYaw *= decay;
          velPitch *= decay;
        }
        // Smooth FOV zoom
        if (Math.abs(targetFov - fov) > 0.02) {
          fov += (targetFov - fov) * clamp(dt * 12, 0.08, 0.45);
        }
      }

      applyCameraLook();
      renderer?.render(scene, camera);
      emitOrientation();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }

  /**
   * Load a Street View node onto the 360° sphere with progressive R2 WebP upgrades
   * (mid → full) and automatic procedural Warcraft vista fallback on offline/unbaked nodes.
   */
  async function loadNode(node, { initialYawDeg, initialPitchDeg = 0 } = {}) {
    if (!node || disposed) return;
    await init();
    if (disposed) return;

    const seq = ++loadSeq;
    currentNode = node;
    yawDeg = wrapDeg(Number.isFinite(initialYawDeg) ? initialYawDeg : (node.defaultYawDeg ?? 0));
    pitchDeg = clamp(initialPitchDeg, -82, 82);
    velYaw = 0;
    velPitch = 0;

    const midUrl = node.assets?.mid || node.panorama;
    const fullUrl = node.assets?.full || node.panorama;

    const applyProceduralFallback = () => {
      if (disposed || seq !== loadSeq) return;
      const fallbackCanvas = buildProceduralPanoramaCanvas(node, 2048, 1024);
      if (disposed || seq !== loadSeq) return;
      const procTexture = new THREE.CanvasTexture(fallbackCanvas);
      swapTexture(procTexture);
      applyCameraLook();
      renderer?.render(scene, camera);
    };

    // For live Blizzard CASC-backed panoramas, load the real R2 WebP first (skip flashing procedural trees)
    if (node.hasLivePano && midUrl) {
      onLoadStateChange?.({ status: 'loading', node });
      try {
        const midTex = await loadImageTexture(midUrl);
        if (disposed || seq !== loadSeq) {
          midTex.dispose?.();
          return;
        }
        swapTexture(midTex);
        applyCameraLook();
        renderer?.render(scene, camera);
        onLoadStateChange?.({ status: 'mid', node });

        if (fullUrl && fullUrl !== midUrl) {
          // Upgrade to 2048px full-resolution WebP in background so loadNode resolves as soon as mid is crisp
          loadImageTexture(fullUrl).then(fullTex => {
            if (disposed || seq !== loadSeq) {
              fullTex.dispose?.();
              return;
            }
            swapTexture(fullTex);
            applyCameraLook();
            renderer?.render(scene, camera);
            onLoadStateChange?.({ status: 'full', node });
          }).catch(() => {});
        }
        return;
      } catch {
        applyProceduralFallback();
        if (!disposed && seq === loadSeq) {
          onLoadStateChange?.({ status: 'fallback', node });
        }
        return;
      }
    }

    // Unbaked/offline node: paint biome-accurate procedural vista immediately, then attempt R2 upgrade
    onLoadStateChange?.({ status: 'procedural', node });
    applyProceduralFallback();

    if (midUrl) {
      try {
        const midTex = await loadImageTexture(midUrl);
        if (disposed || seq !== loadSeq) {
          midTex.dispose?.();
          return;
        }
        swapTexture(midTex);
        applyCameraLook();
        renderer?.render(scene, camera);
        onLoadStateChange?.({ status: 'mid', node });

        if (fullUrl && fullUrl !== midUrl) {
          const fullTex = await loadImageTexture(fullUrl);
          if (disposed || seq !== loadSeq) {
            fullTex.dispose?.();
            return;
          }
          swapTexture(fullTex);
          applyCameraLook();
          renderer?.render(scene, camera);
          onLoadStateChange?.({ status: 'full', node });
        }
      } catch {
        // Keep the painted procedural Warcraft vista seamlessly.
        if (!disposed && seq === loadSeq) {
          onLoadStateChange?.({ status: 'fallback', node });
        }
      }
    }
  }

  /**
   * Smooth 320ms FOV dolly-zoom + crossfade into a linked neighbor node.
   */
  async function walkToNode(nextNode, bearingDeg) {
    if (!nextNode || disposed) return;
    await init();
    if (disposed) return;

    const baseFov = clamp(targetFov, 42, 86);
    const zoomInFov = clamp(baseFov - 22, 30, 68);
    const startYaw = yawDeg;
    const alignYaw = Number.isFinite(bearingDeg) ? wrapDeg(bearingDeg) : yawDeg;

    if (fadeOverlay) {
      fadeOverlay.classList.add('is-active');
    }

    await new Promise(resolve => {
      walkTransition = {
        startTime: typeof performance !== 'undefined' ? performance.now() : Date.now(),
        duration: 180,
        startYaw,
        targetYaw: alignYaw,
        deltaYaw: shortestAngleDiff(startYaw, alignYaw),
        startPitch: pitchDeg,
        targetPitch: clamp(pitchDeg * 0.4, -20, 20),
        startFov: fov,
        targetFov: zoomInFov,
        onComplete: resolve,
      };
    });

    if (disposed) return;
    await loadNode(nextNode, {
      initialYawDeg: Number.isFinite(bearingDeg) ? wrapDeg(bearingDeg) : nextNode.defaultYawDeg,
      initialPitchDeg: 0,
    });
    if (disposed) return;

    fov = clamp(baseFov + 8, 36, 94);
    targetFov = baseFov;
    walkTransition = {
      startTime: typeof performance !== 'undefined' ? performance.now() : Date.now(),
      duration: 160,
      startYaw: yawDeg,
      targetYaw: null,
      deltaYaw: 0,
      startPitch: pitchDeg,
      targetPitch: null,
      startFov: fov,
      targetFov: baseFov,
      onComplete: null,
    };

    if (fadeTimer) clearTimeout(fadeTimer);
    fadeTimer = setTimeout(() => {
      fadeOverlay?.classList.remove('is-active');
    }, 60);
  }

  /**
   * Project a world compass bearing + elevation pitch through the active camera
   * into container screen coordinates { x, y, visible, depth }.
   */
  function projectDirection(bearingDeg, elevPitchDeg = -14, distance = 120) {
    if (!camera || !THREE || !container) return { x: 0, y: 0, visible: false, depth: -1 };
    const northOffset = currentNode?.northYawDeg || 0;
    const phi = ((180 + bearingDeg - northOffset) * Math.PI) / 180;
    const pitchRad = (elevPitchDeg * Math.PI) / 180;
    const cosP = Math.cos(pitchRad);
    const vec = new THREE.Vector3(
      Math.cos(phi) * cosP * distance,
      Math.sin(pitchRad) * distance,
      Math.sin(phi) * cosP * distance,
    );

    // Check if point is in front of camera
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    const dot = camDir.dot(vec.clone().normalize());
    if (dot <= 0.12) {
      return { x: 0, y: 0, visible: false, depth: dot };
    }

    vec.project(camera);
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    const x = (vec.x * 0.5 + 0.5) * w;
    const y = (-vec.y * 0.5 + 0.5) * h;
    const inBounds = vec.z < 1 && x >= -48 && x <= w + 48 && y >= -48 && y <= h + 48;
    return { x, y, visible: inBounds, depth: dot };
  }

  function prewarmNeighbors(neighborNodes = []) {
    for (const n of neighborNodes) {
      if (n?.assets?.mid) prewarmUrl(n.assets.mid);
    }
  }

  function setOrientation(nextYawDeg, nextPitchDeg = pitchDeg, { animate = false } = {}) {
    const targetY = wrapDeg(nextYawDeg);
    const targetP = clamp(nextPitchDeg, -82, 82);
    velYaw = 0;
    velPitch = 0;
    if (!animate) {
      walkTransition = null;
      yawDeg = targetY;
      pitchDeg = targetP;
      return;
    }
    walkTransition = {
      startTime: typeof performance !== 'undefined' ? performance.now() : Date.now(),
      duration: 280,
      startYaw: yawDeg,
      targetYaw: targetY,
      deltaYaw: shortestAngleDiff(yawDeg, targetY),
      startPitch: pitchDeg,
      targetPitch: targetP,
      startFov: fov,
      targetFov: null,
      onComplete: null,
    };
  }

  function faceNorth() {
    setOrientation(0, 0, { animate: true });
  }

  function zoomBy(deltaFov) {
    if (!allowZoom) return;
    targetFov = clamp(targetFov + deltaFov, 30, 95);
    onFovChange?.(targetFov);
  }

  function setFov(nextFov) {
    targetFov = clamp(nextFov, 30, 95);
    onFovChange?.(targetFov);
  }

  function nudgeLook(deltaYawDeg, deltaPitchDeg = 0) {
    walkTransition = null;
    yawDeg = wrapDeg(yawDeg + deltaYawDeg);
    pitchDeg = clamp(pitchDeg + deltaPitchDeg, -82, 82);
  }

  async function setGyroEnabled(enable) {
    if (typeof window === 'undefined' || typeof window.DeviceOrientationEvent === 'undefined') {
      return false;
    }
    if (!enable) {
      gyroEnabled = false;
      gyroBaseAlpha = null;
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      return false;
    }
    if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const perm = await window.DeviceOrientationEvent.requestPermission();
        if (perm !== 'granted') return false;
      } catch {
        return false;
      }
    }
    gyroEnabled = true;
    gyroBaseAlpha = null;
    window.addEventListener('deviceorientation', onDeviceOrientation);
    return true;
  }

  function getOrientation() {
    return { yawDeg: wrapDeg(yawDeg), pitchDeg, fov };
  }

  function captureSnapshot() {
    if (!renderer || !scene || !camera || disposed) return null;
    applyCameraLook();
    renderer.render(scene, camera);
    try {
      return renderer.domElement.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  /**
   * Strict WebGL disposal + WEBGL_lose_context release so zero WebGL contexts leak.
   */
  function dispose() {
    if (disposed) return;
    disposed = true;
    loadSeq++;

    if (rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (fadeTimer) {
      clearTimeout(fadeTimer);
      fadeTimer = null;
    }
    if (gyroEnabled && typeof window !== 'undefined') {
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      gyroEnabled = false;
    }
    resizeObserver?.disconnect?.();
    resizeObserver = null;

    if (container) {
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('wheel', onWheel);
      container.classList.remove('is-dragging');
    }

    currentTexture?.dispose?.();
    currentTexture = null;
    sphereMat?.dispose?.();
    sphereMat = null;
    sphereGeo?.dispose?.();
    sphereGeo = null;
    sphereMesh = null;

    if (renderer) {
      renderer.domElement?.removeEventListener('webglcontextlost', onContextLost, false);
      try {
        const gl = renderer.getContext?.();
        renderer.dispose?.();
        gl?.getExtension?.('WEBGL_lose_context')?.loseContext?.();
      } catch {
        // Ignore if context was already lost.
      }
      renderer.domElement?.remove?.();
      renderer = null;
    }
    fadeOverlay?.remove?.();
    fadeOverlay = null;
    scene = null;
    camera = null;
  }

  return {
    init,
    loadNode,
    walkToNode,
    prewarmNeighbors,
    projectDirection,
    setOrientation,
    nudgeLook,
    faceNorth,
    zoomBy,
    setFov,
    setGyroEnabled,
    getOrientation,
    captureSnapshot,
    resize,
    dispose,
  };
}

// ============================================================================
// Full Modal Azeroth Street View Viewer (<dialog id="streetview-dialog">)
// ============================================================================

export function createStreetViewViewer({
  dialog = null,
  getNodes,
  onOpenLore,
  onNodeChange,
  onClose,
} = {}) {
  let dialogEl = dialog || (typeof document !== 'undefined' ? document.getElementById('streetview-dialog') : null);
  let stage = null;
  let liveStage = null;
  let liveStageUsingLocalCasc = false;
  let viewMode = 'live3d'; // 'live3d' | 'pano'
  let liveNavMode = 'walk'; // 'walk' | 'fly'
  let liveWorldPos = null;
  let currentNode = null;
  let allNodes = [];
  let nodeById = new Map();
  let chevronEls = [];
  let minimapExpanded = typeof window !== 'undefined' ? window.innerWidth > 780 : true;
  let minimapDots = [];
  let minimapViewport = null;
  let timeOfDay = 'day';
  let weatherMode = 'auto';
  let headerCollapsed = true;
  let lastDiscoveredZone = '';
  let liveZoneName = '';
  let zoneBannerTimer = null;
  let lastZoneResolveTs = 0;
  let hudHidden = false;
  let teleportOpen = false;
  let teleportRegion = 'all';
  let teleportQuery = '';
  let localConnectOpen = false;
  let localConnectBusy = false;
  let localFlavorMenuOpen = false;
  let pendingLive3dRequest = null;
  let joyPointerId = null;
  let joyCenter = { x: 0, y: 0 };
  let joyFwd = 0;
  let joyRight = 0;
  let touchVertical = 0;
  let gyroActive = false;
  let toastTimer = null;
  let pointerDownOnBackdrop = false;
  let disposed = false;

  // Cached HUD element references
  let stageHostEl = null;
  let chevronsLayerEl = null;
  let headerCardEl = null;
  let headerCollapseBtnEl = null;
  let titleEl = null;
  let subtitleEl = null;
  let eraBadgeEl = null;
  let loreEl = null;
  let compassNeedleEl = null;
  let todBtnEl = null;
  let weatherBtnEl = null;
  let teleportBtnEl = null;
  let snapshotBtnEl = null;
  let hideHudBtnEl = null;
  let hudRestoreBtnEl = null;
  let gyroBtnEl = null;
  let fullscreenBtnEl = null;
  let minimapCardEl = null;
  let minimapCanvasEl = null;
  let minimapCoordsEl = null;
  let minimapToggleBtnEl = null;
  let modeLiveBtnEl = null;
  let modePanoBtnEl = null;
  let navWalkBtnEl = null;
  let navFlyBtnEl = null;
  let navSwitchEl = null;
  let liveStatusPillEl = null;
  let localStatusWrapEl = null;
  let localStatusPillEl = null;
  let localStatusLabelEl = null;
  let localFlavorMenuEl = null;
  let localConnectOverlayEl = null;
  let localConnectActionsEl = null;
  let localProgressEl = null;
  let localProgressBarEl = null;
  let localProgressTextEl = null;
  let localErrorEl = null;
  let localNearestPanoBtnEl = null;
  let localNearestSubEl = null;
  let keyHintEl = null;
  let toastEl = null;
  let zoneBannerEl = null;
  let zoneBannerTitleEl = null;
  let zoneBannerSubEl = null;
  let teleportPanelEl = null;
  let teleportSearchEl = null;
  let teleportChipsEl = null;
  let teleportListEl = null;
  let touchControlsEl = null;
  let joystickPadEl = null;
  let joystickKnobEl = null;
  let touchUpBtnEl = null;
  let touchDownBtnEl = null;

  function activeStage() {
    return viewMode === 'live3d' ? liveStage : stage;
  }

  function recordStreetViewAchievements(node, mode = viewMode) {
    const events = ['streetview-first-walk'];
    const vistaKey = node?.id || node?.name;
    if (vistaKey) events.push(`streetview-vista:${vistaKey}`);
    if (mode === 'live3d') events.push('streetview-live-3d');
    unlockGameAchievement(events);
  }

  function resolveNodes(explicitNodes) {
    if (Array.isArray(explicitNodes) && explicitNodes.length) {
      allNodes = explicitNodes;
    } else if (typeof getNodes === 'function') {
      allNodes = getNodes() || [];
    }
    nodeById = new Map(allNodes.map(n => [n.id, n]));
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = '';
    // Force polite live region re-announcement on repeated copies
    requestAnimationFrame(() => {
      if (toastEl) {
        toastEl.textContent = message;
        toastEl.classList.add('is-visible');
      }
    });
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl?.classList.remove('is-visible');
    }, 2400);
  }

  async function copyToClipboard(text, confirmMessage) {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showToast(confirmMessage);
        return;
      }
    } catch {
      // Fallback below
    }
    if (typeof document !== 'undefined') {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast(confirmMessage);
      } catch {
        showToast(text);
      }
      ta.remove();
    }
  }

  function ensureDialogDom() {
    if (typeof document === 'undefined') return null;
    if (!dialogEl) {
      dialogEl = document.createElement('dialog');
      dialogEl.id = 'streetview-dialog';
      dialogEl.className = 'streetview-dialog';
      dialogEl.setAttribute('closedby', 'any');
      dialogEl.setAttribute('aria-labelledby', 'streetview-title');
      document.body.appendChild(dialogEl);
    } else {
      dialogEl.classList.add('streetview-dialog');
      if (!dialogEl.hasAttribute('closedby')) dialogEl.setAttribute('closedby', 'any');
      if (!dialogEl.hasAttribute('aria-labelledby')) dialogEl.setAttribute('aria-labelledby', 'streetview-title');
    }

    if (dialogEl.dataset.svBuilt === 'true') return dialogEl;
    dialogEl.dataset.svBuilt = 'true';

    const wowguesserHref = typeof location !== 'undefined'
      ? localizePath(playPath, localeFromPath(location.pathname))
      : playPath;

    dialogEl.innerHTML = `
      <div class="sv-viewport">
        <div class="sv-stage-host"></div>
        <div class="sv-chevrons-layer" aria-label="Walkable directions"></div>

        <div class="sv-zone-banner" data-sv-zone-banner aria-live="polite">
          <span class="sv-zone-banner-title"></span>
          <span class="sv-zone-banner-sub"></span>
        </div>

        <header class="sv-header-card" data-collapsed="true">
          <div class="sv-header-top">
            <span class="sv-kicker">Azeroth Street View</span>
            <span class="sv-era-badge" data-sv-era></span>
            <button type="button" class="sv-header-collapse-btn" data-sv-action="toggle-header" aria-expanded="false" title="Show/hide location description"><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg></button>
          </div>
          <h2 id="streetview-title" class="sv-title"></h2>
          <p class="sv-subtitle" data-sv-subtitle></p>
          <p class="sv-lore-snippet" data-sv-lore></p>
          <div class="sv-header-actions">
            <div class="sv-mode-switch" role="group" aria-label="Explorer mode">
              <button type="button" class="sv-seg-btn is-active" data-sv-mode="live3d" aria-pressed="true">Live 3D</button>
              <button type="button" class="sv-seg-btn" data-sv-mode="pano" aria-pressed="false">360°</button>
            </div>
            <button type="button" class="sv-pill-btn sv-pill-btn--gold" data-sv-action="read-lore">Lore</button>
            <a class="sv-pill-btn sv-pill-btn--violet" href="${escapeHtml(wowguesserHref)}">WoWGuesser</a>
          </div>
        </header>

        <div class="sv-action-bar" role="toolbar" aria-label="Street View controls">
          <div class="sv-local-status-wrap" data-sv-local-status-wrap hidden>
            <button
              type="button"
              id="sv-local-status-pill"
              class="sv-local-status-pill"
              data-sv-local-status-pill
              aria-haspopup="menu"
              aria-expanded="false"
              title="Connected local World of Warcraft folder"
            >
              <span class="sv-local-status-dot" aria-hidden="true"></span>
              <span class="sv-local-status-label" data-sv-local-status-label>Local · Retail</span>
              <svg class="sv-local-status-caret" viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg>
            </button>
            <div class="sv-local-flavor-menu" data-sv-local-flavor-menu focusgroup="menu nomemory" aria-labelledby="sv-local-status-pill" hidden></div>
          </div>
          <div class="sv-nav-switch" data-sv-nav-switch role="group" aria-label="Movement mode">
            <button type="button" class="sv-seg-btn is-active" data-sv-nav="walk" title="Street View Ground Walk (F)" aria-pressed="true">Walk</button>
            <button type="button" class="sv-seg-btn" data-sv-nav="fly" title="Free Fly / Noclip Camera (F)" aria-pressed="false">Fly</button>
          </div>
          <button type="button" class="sv-icon-btn sv-tod-btn" data-sv-action="time-of-day" data-tod="day" title="Cycle Time of Day (T)" aria-label="Cycle Time of Day">
            ${TIME_OF_DAY_UI.day.icon}
            <span>${TIME_OF_DAY_UI.day.label}</span>
          </button>
          <button type="button" class="sv-icon-btn sv-weather-btn" data-sv-action="weather" data-weather="auto" title="Cycle Biome Weather (R)" aria-label="Cycle Biome Weather">
            ${WEATHER_UI.auto.icon}
            <span>${WEATHER_UI.auto.label}</span>
          </button>
          <button type="button" class="sv-icon-btn sv-icon-btn--text" data-sv-action="teleport" title="Quick Teleport to Vistas (G)">
            Vistas
          </button>
          <button type="button" class="sv-icon-btn" data-sv-action="north" title="Face North (N)" aria-label="Face North">
            <svg class="sv-compass-svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.45"/>
              <g data-sv-compass-needle>
                <polygon points="12,3.5 14.8,12 12,10.5 9.2,12" fill="#f87171"/>
                <polygon points="12,20.5 14.8,12 12,13.5 9.2,12" fill="#e2e8f0"/>
              </g>
            </svg>
          </button>
          <button type="button" class="sv-icon-btn sv-icon-btn--text" data-sv-action="copy-way" title="Copy /way coordinates">
            /way
          </button>
          <button type="button" class="sv-icon-btn sv-icon-btn--share" data-sv-action="share" title="Copy URL to this exact spot &amp; camera angle" aria-label="Copy URL to this exact spot and camera angle">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M10 13a5 5 0 0 0 7.54.54l2.92-2.92a5 5 0 0 0-7.07-7.07l-1.67 1.67"/>
              <path d="M14 11a5 5 0 0 0-7.54-.54l-2.92 2.92a5 5 0 0 0 7.07 7.07l1.67-1.67"/>
            </svg>
            <span>Copy Link</span>
          </button>
          <button type="button" class="sv-icon-btn" data-sv-action="snapshot" title="Save Postcard Snapshot (P)" aria-label="Save Postcard Snapshot">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
          </button>
          <button type="button" class="sv-icon-btn" data-sv-action="hide-hud" title="Hide HUD / Photo Mode (H)" aria-label="Hide HUD" aria-pressed="false">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
              <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
          </button>
          <button type="button" class="sv-icon-btn" data-sv-action="gyro" title="Toggle Gyroscope" aria-label="Toggle Gyroscope" aria-pressed="false">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
              <circle cx="12" cy="12" r="8"/>
              <ellipse cx="12" cy="12" rx="8" ry="3.2"/>
              <ellipse cx="12" cy="12" rx="3.2" ry="8"/>
            </svg>
          </button>
          <button type="button" class="sv-icon-btn" data-sv-action="fullscreen" title="Toggle Fullscreen" aria-label="Toggle Fullscreen" aria-pressed="false">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <polyline points="15 3 21 3 21 9"/>
              <polyline points="9 21 3 21 3 15"/>
              <line x1="21" y1="3" x2="14" y2="10"/>
              <line x1="3" y1="21" x2="10" y2="14"/>
            </svg>
          </button>
          <button type="button" class="sv-icon-btn sv-icon-btn--close" data-sv-action="close" title="Close Street View (Esc)" aria-label="Close Street View">
            ×
          </button>
        </div>

        <section class="sv-teleport-panel" data-sv-teleport-panel aria-label="Quick teleport to iconic vistas" hidden>
          <div class="sv-teleport-header">
            <h3 class="sv-teleport-title">Iconic Vistas</h3>
            <button type="button" class="sv-teleport-close" data-sv-action="close-teleport" aria-label="Close vistas drawer">×</button>
          </div>
          <input type="search" class="sv-teleport-search" data-sv-teleport-search placeholder="Search cities, zones, vistas…" aria-label="Search iconic vistas">
          <div class="sv-teleport-filters" data-sv-teleport-chips role="group" aria-label="Filter by region"></div>
          <div class="sv-teleport-list" data-sv-teleport-list role="list"></div>
        </section>

        <aside class="sv-minimap-card" data-expanded="true" aria-label="Local coverage mini-map">
          <button type="button" class="sv-minimap-toggle" data-sv-action="toggle-minimap" aria-expanded="true">
            <span class="sv-minimap-toggle-dot" aria-hidden="true"></span>
            <span>Mini-Map</span>
          </button>
          <div class="sv-minimap-body">
            <canvas class="sv-minimap-canvas" width="220" height="156" aria-label="Clickable local Street View map"></canvas>
            <div class="sv-minimap-coords" data-sv-minimap-coords></div>
          </div>
        </aside>

        <div class="sv-touch-controls" data-sv-touch-controls hidden>
          <div class="sv-joystick-pad" data-sv-joystick-pad aria-label="Virtual movement joystick">
            <div class="sv-joystick-knob" data-sv-joystick-knob></div>
          </div>
          <div class="sv-touch-actions" data-sv-touch-actions>
            <button type="button" class="sv-touch-btn sv-touch-btn--up" data-sv-touch-up aria-label="Jump" title="Jump / Ascend">▲</button>
            <button type="button" class="sv-touch-btn sv-touch-btn--down" data-sv-touch-down aria-label="Descend" title="Descend" hidden>▼</button>
          </div>
        </div>

        <div class="sv-zoom-stack" aria-label="Zoom controls">
          <button type="button" class="sv-icon-btn" data-sv-action="zoom-in" title="Zoom in (+)" aria-label="Zoom in">+</button>
          <button type="button" class="sv-icon-btn" data-sv-action="zoom-out" title="Zoom out (−)" aria-label="Zoom out">−</button>
        </div>

        <button type="button" class="sv-hud-restore-btn" data-sv-action="show-hud" hidden>Show HUD <kbd>H</kbd></button>

        <section class="sv-local-connect-overlay" data-sv-local-connect-overlay aria-labelledby="sv-local-connect-title" hidden>
          <div class="sv-local-connect-card">
            <button type="button" class="sv-local-connect-close" data-sv-action="close-local-connect" aria-label="Close local folder prompt">×</button>
            <span class="sv-local-connect-badge">LOCAL WOW CLIENT · ZERO SERVER STREAMING</span>
            <h3 id="sv-local-connect-title" class="sv-local-connect-title">Connect Your World of Warcraft Folder</h3>
            <p class="sv-local-connect-body">Live 3D streams terrain, cities, and models straight from your local WoW install at SSD speed — read-only, stays 100% on your PC, works with Retail &amp; Classic.</p>
            <div class="sv-local-connect-paths" aria-label="Typical World of Warcraft folder paths">
              <code>C:\\Program Files (x86)\\World of Warcraft</code>
              <span aria-hidden="true">·</span>
              <code>/Applications/World of Warcraft</code>
            </div>
            <div class="sv-local-connect-actions" data-sv-local-connect-actions></div>
            <div class="sv-local-progress" data-sv-local-progress hidden>
              <div class="sv-local-progress-track">
                <div class="sv-local-progress-bar" data-sv-local-progress-bar></div>
              </div>
              <span class="sv-local-progress-text" data-sv-local-progress-text>Indexing local WoW CASC…</span>
            </div>
            <p class="sv-local-connect-error" data-sv-local-connect-error role="alert" hidden></p>
            <div class="sv-local-connect-footer">
              <button type="button" class="sv-local-connect-btn sv-local-connect-btn--secondary" data-sv-action="local-nearest-pano">
                <span>View Nearest 360° Panorama</span>
                <span class="sv-local-connect-nearest-sub" data-sv-local-nearest-sub></span>
              </button>
            </div>
          </div>
        </section>

        <div class="sv-live-status" data-sv-live-status hidden>
          <span class="sv-live-status-dot" aria-hidden="true"></span>
          <span class="sv-live-status-text">Streaming Blizzard CASC…</span>
        </div>
        <div class="sv-key-hint" data-sv-key-hint aria-hidden="true">Click ground to walk · WASD · Space Jump · F Fly · T Time · R Weather · G Vistas · H Photo</div>
        <div class="sv-toast" role="status" aria-live="polite" aria-atomic="true"></div>
      </div>
    `;

    stageHostEl = dialogEl.querySelector('.sv-stage-host');
    chevronsLayerEl = dialogEl.querySelector('.sv-chevrons-layer');
    zoneBannerEl = dialogEl.querySelector('[data-sv-zone-banner]');
    zoneBannerTitleEl = zoneBannerEl?.querySelector('.sv-zone-banner-title') || null;
    zoneBannerSubEl = zoneBannerEl?.querySelector('.sv-zone-banner-sub') || null;
    headerCardEl = dialogEl.querySelector('.sv-header-card');
    headerCollapseBtnEl = dialogEl.querySelector('[data-sv-action="toggle-header"]');
    titleEl = dialogEl.querySelector('#streetview-title');
    subtitleEl = dialogEl.querySelector('[data-sv-subtitle]');
    eraBadgeEl = dialogEl.querySelector('[data-sv-era]');
    loreEl = dialogEl.querySelector('[data-sv-lore]');
    compassNeedleEl = dialogEl.querySelector('[data-sv-compass-needle]');
    todBtnEl = dialogEl.querySelector('[data-sv-action="time-of-day"]');
    weatherBtnEl = dialogEl.querySelector('[data-sv-action="weather"]');
    teleportBtnEl = dialogEl.querySelector('[data-sv-action="teleport"]');
    snapshotBtnEl = dialogEl.querySelector('[data-sv-action="snapshot"]');
    hideHudBtnEl = dialogEl.querySelector('[data-sv-action="hide-hud"]');
    hudRestoreBtnEl = dialogEl.querySelector('[data-sv-action="show-hud"]');
    gyroBtnEl = dialogEl.querySelector('[data-sv-action="gyro"]');
    fullscreenBtnEl = dialogEl.querySelector('[data-sv-action="fullscreen"]');
    minimapCardEl = dialogEl.querySelector('.sv-minimap-card');
    minimapCanvasEl = dialogEl.querySelector('.sv-minimap-canvas');
    minimapCoordsEl = dialogEl.querySelector('[data-sv-minimap-coords]');
    minimapToggleBtnEl = dialogEl.querySelector('[data-sv-action="toggle-minimap"]');
    modeLiveBtnEl = dialogEl.querySelector('[data-sv-mode="live3d"]');
    modePanoBtnEl = dialogEl.querySelector('[data-sv-mode="pano"]');
    navWalkBtnEl = dialogEl.querySelector('[data-sv-nav="walk"]');
    navFlyBtnEl = dialogEl.querySelector('[data-sv-nav="fly"]');
    navSwitchEl = dialogEl.querySelector('[data-sv-nav-switch]');
    liveStatusPillEl = dialogEl.querySelector('[data-sv-live-status]');
    localStatusWrapEl = dialogEl.querySelector('[data-sv-local-status-wrap]');
    localStatusPillEl = dialogEl.querySelector('[data-sv-local-status-pill]');
    localStatusLabelEl = dialogEl.querySelector('[data-sv-local-status-label]');
    localFlavorMenuEl = dialogEl.querySelector('[data-sv-local-flavor-menu]');
    localConnectOverlayEl = dialogEl.querySelector('[data-sv-local-connect-overlay]');
    localConnectActionsEl = dialogEl.querySelector('[data-sv-local-connect-actions]');
    localProgressEl = dialogEl.querySelector('[data-sv-local-progress]');
    localProgressBarEl = dialogEl.querySelector('[data-sv-local-progress-bar]');
    localProgressTextEl = dialogEl.querySelector('[data-sv-local-progress-text]');
    localErrorEl = dialogEl.querySelector('[data-sv-local-connect-error]');
    localNearestPanoBtnEl = dialogEl.querySelector('[data-sv-action="local-nearest-pano"]');
    localNearestSubEl = dialogEl.querySelector('[data-sv-local-nearest-sub]');
    keyHintEl = dialogEl.querySelector('[data-sv-key-hint]');
    toastEl = dialogEl.querySelector('.sv-toast');
    teleportPanelEl = dialogEl.querySelector('[data-sv-teleport-panel]');
    teleportSearchEl = dialogEl.querySelector('[data-sv-teleport-search]');
    teleportChipsEl = dialogEl.querySelector('[data-sv-teleport-chips]');
    teleportListEl = dialogEl.querySelector('[data-sv-teleport-list]');
    touchControlsEl = dialogEl.querySelector('[data-sv-touch-controls]');
    joystickPadEl = dialogEl.querySelector('[data-sv-joystick-pad]');
    joystickKnobEl = dialogEl.querySelector('[data-sv-joystick-knob]');
    touchUpBtnEl = dialogEl.querySelector('[data-sv-touch-up]');
    touchDownBtnEl = dialogEl.querySelector('[data-sv-touch-down]');

    // Action bar handlers
    dialogEl.querySelector('[data-sv-action="close"]')?.addEventListener('click', () => close());
    dialogEl.querySelector('[data-sv-action="north"]')?.addEventListener('click', () => activeStage()?.faceNorth());
    dialogEl.querySelector('[data-sv-action="zoom-in"]')?.addEventListener('click', () => activeStage()?.zoomBy(-10));
    dialogEl.querySelector('[data-sv-action="zoom-out"]')?.addEventListener('click', () => activeStage()?.zoomBy(10));
    headerCollapseBtnEl?.addEventListener('click', () => setHeaderCollapsed(!headerCollapsed));
    titleEl?.addEventListener('click', () => {
      if (loreEl?.textContent?.trim()) setHeaderCollapsed(!headerCollapsed);
    });
    todBtnEl?.addEventListener('click', () => cycleTimeOfDay());
    weatherBtnEl?.addEventListener('click', () => cycleWeather());
    teleportBtnEl?.addEventListener('click', () => setTeleportOpen(!teleportOpen));
    dialogEl.querySelector('[data-sv-action="close-teleport"]')?.addEventListener('click', () => setTeleportOpen(false));
    snapshotBtnEl?.addEventListener('click', () => { savePostcardSnapshot(); });
    hideHudBtnEl?.addEventListener('click', () => toggleHudHidden());
    hudRestoreBtnEl?.addEventListener('click', () => setHudHidden(false));
    modeLiveBtnEl?.addEventListener('click', () => switchViewMode('live3d'));
    modePanoBtnEl?.addEventListener('click', () => switchViewMode('pano'));
    navWalkBtnEl?.addEventListener('click', () => {
      liveNavMode = 'walk';
      resetTouchControls();
      liveStage?.setNavMode('walk');
      syncModeUi();
    });
    navFlyBtnEl?.addEventListener('click', () => {
      liveNavMode = 'fly';
      resetTouchControls();
      liveStage?.setNavMode('fly');
      syncModeUi();
    });
    dialogEl.querySelector('[data-sv-action="read-lore"]')?.addEventListener('click', () => {
      if (currentNode) onOpenLore?.(currentNode);
    });
    dialogEl.querySelector('[data-sv-action="copy-way"]')?.addEventListener('click', () => {
      if (!currentNode) return;
      let way = formatWayCoords(currentNode);
      if (viewMode === 'live3d' && liveWorldPos) {
        const [cu, cv] = cascWorldToContinentUv(currentNode.regionId, liveWorldPos.worldX, liveWorldPos.worldY);
        way = `/way ${(cu * 100).toFixed(1)} ${(cv * 100).toFixed(1)} ${liveZoneName || currentNode.name} (X:${Math.round(liveWorldPos.worldX)} Y:${Math.round(liveWorldPos.worldY)})`;
      }
      copyToClipboard(way, `Copied ${way}`);
    });
    dialogEl.querySelector('[data-sv-action="share"]')?.addEventListener('click', () => {
      if (!currentNode || typeof window === 'undefined') return;
      const url = new URL(window.location.href);
      if (url.pathname === '/' || /^\/(fr|es|de|it)\/?$/.test(url.pathname)) {
        const prefix = url.pathname.replace(/\/$/, '');
        url.pathname = `${prefix}/atlas/`;
      }
      const curStage = activeStage();
      const orient = curStage?.getOrientation?.() || { yawDeg: 0, pitchDeg: 0, fov: 70 };

      if (viewMode === 'live3d') {
        const pos = liveStage?.getWorldPosition?.() || liveWorldPos;
        const nav = liveStage?.getNavMode?.() || liveNavMode || 'walk';
        const regionId = pos?.regionId || currentNode.regionId || 'eastern-kingdoms';
        const wx = Number.isFinite(pos?.worldX) ? pos.worldX : Number(currentNode.worldX ?? currentNode.worldPos?.[0] ?? 0);
        const wy = Number.isFinite(pos?.worldY) ? pos.worldY : Number(currentNode.worldY ?? currentNode.worldPos?.[1] ?? 0);
        const wz = Number.isFinite(pos?.worldZ) ? pos.worldZ : null;
        url.searchParams.delete('sv');
        url.searchParams.delete('yaw');
        url.searchParams.delete('pitch');
        url.searchParams.delete('fov');
        url.searchParams.set('sv3d', encodeStreetView3DParam({
          regionId,
          worldX: wx,
          worldY: wy,
          yawDeg: orient.yawDeg,
          pitchDeg: orient.pitchDeg,
          worldZ: wz,
          fov: orient.fov,
          navMode: nav,
        }));
        copyToClipboard(url.toString(), 'Copied exact spot & camera angle URL');
      } else {
        url.searchParams.delete('sv3d');
        url.searchParams.set('sv', currentNode.id);
        url.searchParams.set('yaw', String(Math.round(orient.yawDeg || 0)));
        url.searchParams.set('pitch', String(Math.round(orient.pitchDeg || 0)));
        url.searchParams.set('fov', String(Math.round(orient.fov || 70)));
        copyToClipboard(url.toString(), `Copied Street View URL for ${currentNode.name}`);
      }
    });
    gyroBtnEl?.addEventListener('click', async () => {
      const curStage = activeStage();
      if (!curStage?.setGyroEnabled) {
        showToast('Gyroscope unavailable');
        return;
      }
      const next = !gyroActive;
      const ok = await curStage.setGyroEnabled(next);
      gyroActive = Boolean(ok);
      gyroBtnEl.setAttribute('aria-pressed', gyroActive ? 'true' : 'false');
      showToast(gyroActive ? 'Gyroscope enabled' : 'Gyroscope off');
    });
    fullscreenBtnEl?.addEventListener('click', async () => {
      if (typeof document === 'undefined') return;
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        } else {
          await dialogEl.requestFullscreen?.();
        }
      } catch {
        showToast('Fullscreen unavailable');
      }
    });
    minimapToggleBtnEl?.addEventListener('click', () => {
      minimapExpanded = !minimapExpanded;
      syncMinimapState();
      if (minimapExpanded) drawMinimap();
    });

    minimapCanvasEl?.addEventListener('click', event => {
      const rect = minimapCanvasEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = ((event.clientX - rect.left) / rect.width) * minimapCanvasEl.width;
      const y = ((event.clientY - rect.top) / rect.height) * minimapCanvasEl.height;
      let best = null;
      let bestDist = 14;
      for (const dot of minimapDots) {
        const d = Math.hypot(dot.x - x, dot.y - y);
        if (d <= bestDist) {
          bestDist = d;
          best = dot.node;
        }
      }
      if (best) {
        if (best.id !== currentNode?.id || viewMode === 'live3d') {
          jumpToNode(best);
        }
        return;
      }

      // Click-anywhere teleport in Live 3D mode
      if (viewMode === 'live3d' && liveStage?.teleportToWorld && minimapViewport) {
        if (minimapViewport.mode === 'world') {
          const { centerX, centerY, halfSpanX, halfSpanY, w, h } = minimapViewport;
          const worldY = centerY - ((x / w) - 0.5) * (halfSpanY * 2);
          const worldX = centerX - ((y / h) - 0.5) * (halfSpanX * 2);
          if (Number.isFinite(worldX) && Number.isFinite(worldY)) {
            liveStage.teleportToWorld(worldX, worldY);
            showToast('Teleporting…');
          }
          return;
        }
        if (minimapViewport.calRect && currentNode?.regionId) {
          const { minU, spanU, minV, spanV, padX, padY, w, h, calRect } = minimapViewport;
          const innerW = Math.max(1, w - padX * 2);
          const innerH = Math.max(1, h - padY * 2);
          const nx = (x - padX) / innerW;
          const ny = (y - padY) / innerH;
          const u = minU + nx * spanU;
          const v = minV + ny * spanV;
          if (calRect[2] > 0 && calRect[3] > 0) {
            const cu = clamp((u - calRect[0]) / calRect[2], 0, 1);
            const cv = clamp((v - calRect[1]) / calRect[3], 0, 1);
            const coord = typeof continentUvToCascWorld === 'function'
              ? continentUvToCascWorld(currentNode.regionId, cu, cv)
              : null;
            const worldX = Array.isArray(coord) ? coord[0] : coord?.worldX;
            const worldY = Array.isArray(coord) ? coord[1] : coord?.worldY;
            if (Number.isFinite(worldX) && Number.isFinite(worldY)) {
              liveStage.teleportToWorld(worldX, worldY);
              showToast('Teleporting…');
            }
          }
        }
      }
    });

    // Local WoW Client status pill & flavor switcher menu
    if (localFlavorMenuEl && typeof HTMLElement !== 'undefined' && !('focusGroup' in HTMLElement.prototype)) {
      localFlavorMenuEl.setAttribute('role', 'menu');
    }
    localStatusPillEl?.addEventListener('click', event => {
      event.stopPropagation();
      setLocalFlavorMenuOpen(!localFlavorMenuOpen);
    });
    localStatusPillEl?.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setLocalFlavorMenuOpen(true, { focusFirst: true });
      }
    });
    localFlavorMenuEl?.addEventListener('click', event => {
      const btn = event.target?.closest?.('button');
      if (!btn) return;
      if (btn.dataset.svLocalProduct) {
        const productCode = btn.dataset.svLocalProduct;
        setLocalFlavorMenuOpen(false);
        handleSwitchLocalProduct(productCode);
        return;
      }
      if (btn.dataset.svAction === 'local-change-folder') {
        setLocalFlavorMenuOpen(false);
        handlePickLocalFolderFromToolbar();
        return;
      }
      if (btn.dataset.svAction === 'local-disconnect') {
        setLocalFlavorMenuOpen(false);
        handleDisconnectLocalCasc();
      }
    });
    localFlavorMenuEl?.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setLocalFlavorMenuOpen(false);
        localStatusPillEl?.focus?.();
        return;
      }
      if (event.key === 'Tab') {
        setLocalFlavorMenuOpen(false);
        return;
      }
      if (typeof HTMLElement !== 'undefined' && 'focusGroup' in HTMLElement.prototype) return;
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      const items = [...localFlavorMenuEl.querySelectorAll('button:not([disabled])')];
      if (!items.length) return;
      const curIdx = items.indexOf(document.activeElement);
      const nextIdx = event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? items.length - 1
          : (curIdx + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
      event.preventDefault();
      items[nextIdx]?.focus?.({ preventScroll: true });
    });

    // Local WoW Client Connect Overlay handlers
    dialogEl.querySelector('[data-sv-action="close-local-connect"]')?.addEventListener('click', () => {
      dismissLocalConnectOverlay();
    });
    localConnectActionsEl?.addEventListener('click', event => {
      const btn = event.target?.closest?.('[data-sv-action]');
      if (!btn || localConnectBusy) return;
      if (btn.dataset.svAction === 'local-reconnect') {
        runLocalCascConnect('reconnect');
      } else if (btn.dataset.svAction === 'local-pick') {
        runLocalCascConnect('pick');
      }
    });
    localNearestPanoBtnEl?.addEventListener('click', () => {
      openNearestPanoramaFromOverlay();
    });
    dialogEl.addEventListener('click', event => {
      if (localFlavorMenuOpen && !localStatusWrapEl?.contains(event.target)) {
        setLocalFlavorMenuOpen(false);
      }
    });

    // Quick-Teleport "Iconic Vistas" drawer listeners
    teleportSearchEl?.addEventListener('input', () => {
      teleportQuery = teleportSearchEl.value || '';
      renderTeleportList();
    });
    teleportChipsEl?.addEventListener('click', event => {
      const chip = event.target?.closest?.('[data-region]');
      if (!chip) return;
      teleportRegion = chip.dataset.region || 'all';
      renderTeleportChips();
      renderTeleportList();
    });
    teleportListEl?.addEventListener('click', event => {
      const item = event.target?.closest?.('[data-node-id]');
      if (!item) return;
      const target = nodeById.get(item.dataset.nodeId);
      if (!target) return;
      setTeleportOpen(false);
      jumpToNode(target);
    });

    // Mobile virtual thumbstick & touch jump/fly action listeners
    const JOY_MAX_RADIUS = 36;
    const updateJoystickFromPointer = (clientX, clientY) => {
      let dx = clientX - joyCenter.x;
      let dy = clientY - joyCenter.y;
      const dist = Math.hypot(dx, dy);
      if (dist > JOY_MAX_RADIUS) {
        dx = (dx / dist) * JOY_MAX_RADIUS;
        dy = (dy / dist) * JOY_MAX_RADIUS;
      }
      const nx = dx / JOY_MAX_RADIUS;
      const ny = dy / JOY_MAX_RADIUS;
      if (joystickKnobEl) {
        joystickKnobEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      }
      joyFwd = -ny;
      joyRight = nx;
      liveStage?.setVirtualMove?.(-ny, nx, touchVertical);
    };

    const releaseJoystick = event => {
      if (joyPointerId === null || (event && event.pointerId !== joyPointerId)) return;
      joyPointerId = null;
      joyFwd = 0;
      joyRight = 0;
      joystickPadEl?.classList.remove('is-active');
      if (joystickKnobEl) {
        joystickKnobEl.style.transform = 'translate3d(0px, 0px, 0)';
      }
      liveStage?.setVirtualMove?.(0, 0, touchVertical);
    };

    joystickPadEl?.addEventListener('pointerdown', event => {
      if (viewMode !== 'live3d') return;
      event.preventDefault();
      event.stopPropagation();
      if (joyPointerId !== null) return;
      joyPointerId = event.pointerId;
      joystickPadEl.classList.add('is-active');
      joystickPadEl.setPointerCapture?.(event.pointerId);
      const rect = joystickPadEl.getBoundingClientRect();
      joyCenter = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
      updateJoystickFromPointer(event.clientX, event.clientY);
    });
    joystickPadEl?.addEventListener('pointermove', event => {
      if (event.pointerId !== joyPointerId) return;
      event.preventDefault();
      updateJoystickFromPointer(event.clientX, event.clientY);
    });
    joystickPadEl?.addEventListener('pointerup', releaseJoystick);
    joystickPadEl?.addEventListener('pointercancel', releaseJoystick);
    joystickPadEl?.addEventListener('lostpointercapture', releaseJoystick);

    const releaseVertical = dir => () => {
      if (touchVertical === dir) {
        touchVertical = 0;
        liveStage?.setVirtualMove?.(joyFwd, joyRight, 0);
      }
    };
    touchUpBtnEl?.addEventListener('pointerdown', event => {
      if (viewMode !== 'live3d') return;
      event.preventDefault();
      event.stopPropagation();
      if (liveNavMode === 'fly') {
        touchUpBtnEl.setPointerCapture?.(event.pointerId);
        touchVertical = 1;
        liveStage?.setVirtualMove?.(joyFwd, joyRight, 1);
      } else {
        liveStage?.triggerJump?.();
      }
    });
    touchUpBtnEl?.addEventListener('pointerup', releaseVertical(1));
    touchUpBtnEl?.addEventListener('pointercancel', releaseVertical(1));
    touchUpBtnEl?.addEventListener('lostpointercapture', releaseVertical(1));

    touchDownBtnEl?.addEventListener('pointerdown', event => {
      if (viewMode !== 'live3d' || liveNavMode !== 'fly') return;
      event.preventDefault();
      event.stopPropagation();
      touchDownBtnEl.setPointerCapture?.(event.pointerId);
      touchVertical = -1;
      liveStage?.setVirtualMove?.(joyFwd, joyRight, -1);
    });
    touchDownBtnEl?.addEventListener('pointerup', releaseVertical(-1));
    touchDownBtnEl?.addEventListener('pointercancel', releaseVertical(-1));
    touchDownBtnEl?.addEventListener('lostpointercapture', releaseVertical(-1));

    // Safari / older browser light-dismiss fallback for closedby="any"
    // Only closes if BOTH pointerdown and pointerup land directly on the <dialog> backdrop!
    dialogEl.addEventListener('pointerdown', event => {
      pointerDownOnBackdrop = event.target === dialogEl;
    });
    dialogEl.addEventListener('pointerup', event => {
      if (pointerDownOnBackdrop && event.target === dialogEl && dialogEl.open) {
        dialogEl.close('backdrop');
      }
      pointerDownOnBackdrop = false;
    });

    dialogEl.addEventListener('cancel', event => {
      if (localFlavorMenuOpen) {
        event.preventDefault();
        setLocalFlavorMenuOpen(false);
        localStatusPillEl?.focus?.();
        return;
      }
      if (localConnectOpen && (stage || liveStage)) {
        event.preventDefault();
        hideLocalConnectOverlay();
        return;
      }
      if (teleportOpen) {
        event.preventDefault();
        setTeleportOpen(false);
      }
    });
    dialogEl.addEventListener('keydown', onDialogKeyDown);
    dialogEl.addEventListener('close', handleNativeDialogClose);
    if (typeof document !== 'undefined') {
      document.addEventListener('fullscreenchange', syncFullscreenButton);
    }

    syncMinimapState();
    syncHeaderCollapsed();
    syncTimeOfDayUi();
    syncWeatherUi();
    syncLocalCascStatusPill();
    return dialogEl;
  }

  function syncFullscreenButton() {
    if (!fullscreenBtnEl || typeof document === 'undefined') return;
    fullscreenBtnEl.setAttribute('aria-pressed', document.fullscreenElement ? 'true' : 'false');
  }

  function syncMinimapState() {
    if (!minimapCardEl || !minimapToggleBtnEl) return;
    minimapCardEl.dataset.expanded = minimapExpanded ? 'true' : 'false';
    minimapToggleBtnEl.setAttribute('aria-expanded', minimapExpanded ? 'true' : 'false');
  }

  function syncHeaderCollapsed() {
    if (headerCardEl) {
      headerCardEl.dataset.collapsed = headerCollapsed ? 'true' : 'false';
    }
    if (headerCollapseBtnEl) {
      headerCollapseBtnEl.setAttribute('aria-expanded', headerCollapsed ? 'false' : 'true');
    }
  }

  function setHeaderCollapsed(next) {
    headerCollapsed = Boolean(next);
    syncHeaderCollapsed();
  }

  function syncTimeOfDayUi() {
    if (!todBtnEl) return;
    const cfg = TIME_OF_DAY_UI[timeOfDay] || TIME_OF_DAY_UI.day;
    todBtnEl.dataset.tod = timeOfDay;
    todBtnEl.setAttribute('aria-label', `Cycle Time of Day (${cfg.label})`);
    todBtnEl.innerHTML = `${cfg.icon}<span>${cfg.label}</span>`;
  }

  function cycleTimeOfDay() {
    if (viewMode !== 'live3d') return;
    const idx = TIME_OF_DAY_ORDER.indexOf(timeOfDay);
    const nextTod = TIME_OF_DAY_ORDER[(idx + 1) % TIME_OF_DAY_ORDER.length];
    timeOfDay = nextTod;
    liveStage?.setTimeOfDay?.(nextTod);
    syncTimeOfDayUi();
    showToast(TIME_OF_DAY_UI[nextTod]?.toast || `Time of Day: ${nextTod}`);
  }

  function syncWeatherUi() {
    if (!weatherBtnEl) return;
    const cfg = WEATHER_UI[weatherMode] || WEATHER_UI.auto;
    const effective = weatherMode === 'auto'
      ? (liveStage?.getEffectiveWeather?.() || '')
      : '';
    weatherBtnEl.dataset.weather = weatherMode;
    weatherBtnEl.setAttribute(
      'aria-label',
      effective ? `Cycle Biome Weather (${cfg.label}: ${effective})` : `Cycle Biome Weather (${cfg.label})`,
    );
    weatherBtnEl.innerHTML = `${cfg.icon}<span>${cfg.label}</span>`;
  }

  function cycleWeather() {
    if (viewMode !== 'live3d') return;
    const idx = WEATHER_ORDER.indexOf(weatherMode);
    const nextWeather = WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
    weatherMode = nextWeather;
    liveStage?.setWeather?.(nextWeather);
    syncWeatherUi();
    showToast(WEATHER_UI[nextWeather]?.toast || `Weather: ${nextWeather}`);
  }

  function resetTouchControls() {
    joyPointerId = null;
    joyFwd = 0;
    joyRight = 0;
    touchVertical = 0;
    joystickPadEl?.classList.remove('is-active');
    if (joystickKnobEl) {
      joystickKnobEl.style.transform = 'translate3d(0px, 0px, 0)';
    }
    liveStage?.setVirtualMove?.(0, 0, 0);
  }

  function triggerZoneDiscoveryBanner(zoneName, subText) {
    if (!zoneBannerEl || !zoneName) return;
    if (zoneBannerTitleEl) zoneBannerTitleEl.textContent = zoneName;
    if (zoneBannerSubEl) zoneBannerSubEl.textContent = subText || '';
    zoneBannerEl.classList.remove('is-visible');
    requestAnimationFrame(() => {
      zoneBannerEl?.classList.add('is-visible');
    });
    if (zoneBannerTimer) clearTimeout(zoneBannerTimer);
    zoneBannerTimer = setTimeout(() => {
      zoneBannerEl?.classList.remove('is-visible');
    }, 3200);
  }

  function updateLiveZoneHud(pos, { allowBanner = true } = {}) {
    if (!pos) return;
    if (minimapCoordsEl) {
      const wx = Math.round(Number(pos.worldX) || 0);
      const wy = Math.round(Number(pos.worldY) || 0);
      const wz = Math.round(Number(pos.worldZ) || 0);
      minimapCoordsEl.textContent = `X ${wx} · Y ${wy} · Elev ${wz}`;
    }

    const regId = pos.regionId || currentNode?.regionId || 'eastern-kingdoms';
    const info = typeof resolveLiveZoneInfo === 'function'
      ? resolveLiveZoneInfo(regId, pos.worldX, pos.worldY, allNodes)
      : null;

    if (!info) return;
    const zoneLabel = info.zoneName || '';
    const subLabel = info.subzoneName || info.subzone || '';
    const regLabel = info.regionName || regionName(regId);

    if (zoneLabel) {
      liveZoneName = zoneLabel;
    }

    if (currentNode?.isLive3dDrop && titleEl && zoneLabel && zoneLabel.toLowerCase() !== regLabel.toLowerCase()) {
      titleEl.textContent = zoneLabel;
      if (subtitleEl) {
        const dropSub = buildSubtitleText(
          subLabel && subLabel.toLowerCase() !== zoneLabel.toLowerCase() ? subLabel : '',
          '',
          regLabel,
        );
        if (dropSub) subtitleEl.textContent = dropSub;
      }
    } else if (subtitleEl) {
      const subtitle = buildSubtitleText(subLabel, zoneLabel, regLabel);
      if (subtitle) subtitleEl.textContent = subtitle;
    }

    if (zoneLabel) {
      if (allowBanner && lastDiscoveredZone && lastDiscoveredZone !== zoneLabel) {
        const bannerSub = buildSubtitleText(
          subLabel && subLabel.toLowerCase() !== zoneLabel.toLowerCase() ? subLabel : '',
          '',
          regLabel,
        );
        triggerZoneDiscoveryBanner(zoneLabel, bannerSub);
      }
      lastDiscoveredZone = zoneLabel;
    }
  }

  function setHudHidden(next) {
    hudHidden = Boolean(next);
    dialogEl?.classList.toggle('is-hud-hidden', hudHidden);
    if (hudRestoreBtnEl) hudRestoreBtnEl.hidden = !hudHidden;
    hideHudBtnEl?.setAttribute('aria-pressed', hudHidden ? 'true' : 'false');
    if (hudHidden && teleportOpen) {
      setTeleportOpen(false);
    }
  }

  function toggleHudHidden() {
    setHudHidden(!hudHidden);
    showToast(hudHidden ? 'Photo Mode — Press H to restore HUD' : 'HUD restored');
  }

  async function savePostcardSnapshot() {
    if (typeof document === 'undefined') return;
    try {
      let rawDataUrl = null;
      if (viewMode === 'live3d') {
        rawDataUrl = await liveStage?.captureSnapshot?.();
      } else {
        rawDataUrl = await stage?.captureSnapshot?.();
      }
      if (!rawDataUrl) {
        rawDataUrl = stageHostEl?.querySelector('canvas')?.toDataURL?.('image/png') || null;
      }
      if (!rawDataUrl) {
        showToast('Unable to capture snapshot');
        return;
      }

      const img = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Failed to decode snapshot'));
        image.src = rawDataUrl;
      });

      const outW = img.naturalWidth || img.width || 1280;
      const outH = img.naturalHeight || img.height || 720;
      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const ctx = outCanvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, 0, 0, outW, outH);

      // Stamp subtle translucent bottom-right Azeroth Street View postcard badge
      const placeLabel = liveZoneName || currentNode?.name || 'Azeroth';
      const badgeText = `Azeroth Street View · ${placeLabel} · wowcosmos.com`;
      const fontSize = Math.max(12, Math.min(20, Math.round(outW * 0.0125)));
      ctx.font = `600 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, sans-serif`;
      const metrics = ctx.measureText(badgeText);
      const padX = Math.round(fontSize * 0.9);
      const padY = Math.round(fontSize * 0.55);
      const margin = Math.max(14, Math.round(outW * 0.016));
      const boxW = Math.ceil(metrics.width + padX * 2);
      const boxH = Math.ceil(fontSize + padY * 2);
      const bx = Math.max(margin, outW - boxW - margin);
      const by = Math.max(margin, outH - boxH - margin);
      const radius = Math.min(12, Math.round(boxH * 0.45));

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bx + radius, by);
      ctx.lineTo(bx + boxW - radius, by);
      ctx.quadraticCurveTo(bx + boxW, by, bx + boxW, by + radius);
      ctx.lineTo(bx + boxW, by + boxH - radius);
      ctx.quadraticCurveTo(bx + boxW, by + boxH, bx + boxW - radius, by + boxH);
      ctx.lineTo(bx + radius, by + boxH);
      ctx.quadraticCurveTo(bx, by + boxH, bx, by + boxH - radius);
      ctx.lineTo(bx, by + radius);
      ctx.quadraticCurveTo(bx, by, bx + radius, by);
      ctx.closePath();
      ctx.fillStyle = 'rgba(11, 13, 24, 0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(239, 201, 142, 0.48)';
      ctx.lineWidth = Math.max(1, outW * 0.0009);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 246, 224, 0.94)';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, bx + padX, by + boxH * 0.52);
      ctx.restore();

      const finalUrl = outCanvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = finalUrl;
      link.download = `azeroth-streetview-${slugifyFilename(placeLabel)}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast('Saved postcard snapshot!');
    } catch {
      showToast('Unable to capture snapshot');
    }
  }

  function renderTeleportChips() {
    if (!teleportChipsEl) return;
    const present = new Set(allNodes.map(n => n.regionId).filter(Boolean));
    const orderedIds = [
      ...Object.keys(STREETVIEW_REGIONS).filter(id => present.has(id)),
      ...[...present].filter(id => !STREETVIEW_REGIONS[id]),
    ];
    if (teleportRegion !== 'all' && !present.has(teleportRegion)) {
      teleportRegion = 'all';
    }
    const chips = [
      { id: 'all', label: 'All' },
      ...orderedIds.map(id => ({ id, label: regionName(id) })),
    ];
    teleportChipsEl.innerHTML = chips.map(chip => {
      const active = chip.id === teleportRegion;
      return `<button type="button" class="sv-teleport-chip${active ? ' is-active' : ''}" data-region="${escapeHtml(chip.id)}" aria-pressed="${active ? 'true' : 'false'}">${escapeHtml(chip.label)}</button>`;
    }).join('');
  }

  function renderTeleportList() {
    if (!teleportListEl) return;
    const q = teleportQuery.trim().toLowerCase();
    const filtered = allNodes.filter(node => {
      if (teleportRegion !== 'all' && node.regionId !== teleportRegion) return false;
      if (!q) return true;
      const haystack = [
        node.name,
        node.subzone,
        node.zoneId,
        regionName(node.regionId),
        ...(Array.isArray(node.tags) ? node.tags : []),
      ].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(q);
    });

    if (!filtered.length) {
      teleportListEl.innerHTML = '<p class="sv-teleport-empty">No iconic vistas match your search.</p>';
      return;
    }

    teleportListEl.innerHTML = filtered.map(node => {
      const isCurrent = node.id === currentNode?.id;
      const meta = buildSubtitleText(node.subzone, '', regionName(node.regionId));
      return `
        <button type="button" class="sv-teleport-item${isCurrent ? ' is-current' : ''}" data-node-id="${escapeHtml(node.id)}" role="listitem">
          <strong class="sv-teleport-item-name">${escapeHtml(node.name)}</strong>
          <span class="sv-teleport-item-sub">${escapeHtml(meta)}</span>
        </button>
      `;
    }).join('');
  }

  function setTeleportOpen(next) {
    teleportOpen = Boolean(next);
    if (teleportOpen && hudHidden) {
      setHudHidden(false);
    }
    if (teleportPanelEl) {
      teleportPanelEl.hidden = !teleportOpen;
    }
    teleportBtnEl?.setAttribute('aria-pressed', teleportOpen ? 'true' : 'false');
    if (teleportOpen) {
      renderTeleportChips();
      renderTeleportList();
      requestAnimationFrame(() => {
        teleportSearchEl?.focus?.();
      });
    }
  }

  function canStreamLive3D() {
    return isBakeMode || isLocalDevHost || Boolean(getLocalCascStatus()?.connected);
  }

  function findNearestPanoNode(refNode) {
    const panoNodes = allNodes.filter(n => n?.hasLivePano);
    if (!panoNodes.length) return null;
    if (refNode?.hasLivePano && !refNode.isLive3dDrop) {
      return refNode;
    }
    const sameRegion = refNode?.regionId
      ? panoNodes.filter(n => n.regionId === refNode.regionId)
      : [];
    const pool = sameRegion.length ? sameRegion : panoNodes;

    const rx = Number(refNode?.worldX ?? refNode?.worldPos?.[0]);
    const ry = Number(refNode?.worldY ?? refNode?.worldPos?.[1]);
    const hasWorldCoords = sameRegion.length > 0 && Number.isFinite(rx) && Number.isFinite(ry);

    let best = pool[0];
    let bestDist = Infinity;
    for (const candidate of pool) {
      let dist = Infinity;
      if (hasWorldCoords && Array.isArray(candidate.worldPos) && candidate.worldPos.length >= 2) {
        dist = Math.hypot(candidate.worldPos[0] - rx, candidate.worldPos[1] - ry);
      } else if (Array.isArray(refNode?.worldUv) && Array.isArray(candidate.worldUv)) {
        dist = Math.hypot(candidate.worldUv[0] - refNode.worldUv[0], candidate.worldUv[1] - refNode.worldUv[1]);
      }
      if (dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    }
    return best;
  }

  function syncLocalCascStatusPill() {
    if (!localStatusWrapEl || !localStatusPillEl) return;
    const status = getLocalCascStatus();
    const showPill = Boolean(status?.connected) && viewMode === 'live3d';
    localStatusWrapEl.hidden = !showPill;
    if (!showPill) {
      setLocalFlavorMenuOpen(false);
      return;
    }
    const activeLabel = status.productLabel || formatLocalProductLabel(status.product || status.activeProduct);
    if (localStatusLabelEl) {
      localStatusLabelEl.textContent = `Local · ${activeLabel}`;
    }
    localStatusPillEl.title = status.folderName
      ? `Local WoW folder (${status.folderName}) · ${activeLabel}`
      : `Local WoW client · ${activeLabel}`;
    if (localFlavorMenuOpen) {
      renderLocalFlavorMenu();
    }
  }

  function renderLocalFlavorMenu() {
    if (!localFlavorMenuEl) return;
    const status = getLocalCascStatus();
    const products = Array.isArray(status?.products) ? status.products : [];
    const activeCode = getLocalProductCode(status?.product || status?.activeProduct);
    const hasNativeFocusGroup = typeof HTMLElement !== 'undefined' && 'focusGroup' in HTMLElement.prototype;
    const itemRoleAttr = hasNativeFocusGroup ? '' : ' role="menuitem"';

    const flavorMarkup = products.length
      ? `
        <div class="sv-local-flavor-heading">Installed WoW Clients</div>
        <div role="group" aria-label="Installed WoW versions">
          ${products.map(prod => {
            const code = getLocalProductCode(prod);
            const label = formatLocalProductLabel(prod);
            const isChecked = code && code === activeCode;
            const buildText = typeof prod === 'object' && (prod.version || prod.build)
              ? `<span class="sv-local-flavor-meta">${escapeHtml(prod.version || prod.build)}</span>`
              : '';
            return `<button type="button" class="sv-local-flavor-item" role="menuitemradio" aria-checked="${isChecked ? 'true' : 'false'}" data-sv-local-product="${escapeHtml(code)}"><span>${escapeHtml(label)}</span>${buildText}</button>`;
          }).join('')}
        </div>
        <hr aria-hidden="true">
      `
      : '';

    localFlavorMenuEl.innerHTML = `
      ${flavorMarkup}
      <button type="button" class="sv-local-flavor-item"${itemRoleAttr} data-sv-action="local-change-folder">Change WoW Folder…</button>
      <button type="button" class="sv-local-flavor-item sv-local-flavor-item--danger"${itemRoleAttr} data-sv-action="local-disconnect">Disconnect</button>
    `;
  }

  function setLocalFlavorMenuOpen(next, { focusFirst = false } = {}) {
    localFlavorMenuOpen = Boolean(next);
    if (localStatusPillEl) {
      localStatusPillEl.setAttribute('aria-expanded', localFlavorMenuOpen ? 'true' : 'false');
    }
    if (localFlavorMenuEl) {
      if (localFlavorMenuOpen) {
        renderLocalFlavorMenu();
      }
      localFlavorMenuEl.hidden = !localFlavorMenuOpen;
      if (localFlavorMenuOpen && focusFirst) {
        requestAnimationFrame(() => {
          localFlavorMenuEl?.querySelector?.('button:not([disabled])')?.focus?.({ preventScroll: true });
        });
      }
    }
  }

  function setLocalConnectProgress({ pct = null, message = '' } = {}) {
    if (!localProgressEl) return;
    const show = Boolean(message || Number.isFinite(pct));
    localProgressEl.hidden = !show;
    if (!show) return;
    if (localProgressBarEl) {
      const clamped = Number.isFinite(pct) ? clamp(pct, 4, 100) : 25;
      localProgressBarEl.style.width = `${clamped.toFixed(0)}%`;
    }
    if (localProgressTextEl) {
      const suffix = Number.isFinite(pct) ? ` (${Math.round(clamp(pct, 0, 100))}%)` : '';
      localProgressTextEl.textContent = `${message || 'Indexing local WoW CASC…'}${suffix}`;
    }
  }

  function setLocalConnectError(message = '') {
    if (!localErrorEl) return;
    const text = String(message || '').trim();
    localErrorEl.textContent = text;
    localErrorEl.hidden = !text;
  }

  function setLocalConnectBusy(busy) {
    localConnectBusy = Boolean(busy);
    if (!localConnectActionsEl) return;
    for (const btn of localConnectActionsEl.querySelectorAll('button')) {
      btn.disabled = localConnectBusy;
    }
  }

  async function renderLocalConnectActions() {
    if (!localConnectActionsEl) return;
    const supported = Boolean(isLocalCascSupported());
    if (!supported) {
      localConnectActionsEl.innerHTML = `
        <p class="sv-local-connect-unsupported">
          Local folder Live 3D requires desktop Chrome, Edge, or Brave. Enjoy instant 4K 360° Street View right here!
        </p>
      `;
      return;
    }

    let hasSaved = false;
    try {
      hasSaved = Boolean(await hasSavedLocalCascHandle());
    } catch {
      hasSaved = false;
    }
    if (disposed || !localConnectActionsEl) return;

    if (hasSaved) {
      localConnectActionsEl.innerHTML = `
        <button type="button" class="sv-local-connect-btn sv-local-connect-btn--primary" data-sv-action="local-reconnect">
          Reconnect WoW Folder
        </button>
        <button type="button" class="sv-local-connect-btn sv-local-connect-btn--ghost" data-sv-action="local-pick">
          Choose Different Folder
        </button>
      `;
    } else {
      localConnectActionsEl.innerHTML = `
        <button type="button" class="sv-local-connect-btn sv-local-connect-btn--primary" data-sv-action="local-pick">
          Connect WoW Folder
        </button>
      `;
    }
    setLocalConnectBusy(localConnectBusy);
  }

  async function showLocalConnectOverlay(requestOpts = null) {
    if (!localConnectOverlayEl) return;
    if (hudHidden) setHudHidden(false);
    setTeleportOpen(false);
    setLocalFlavorMenuOpen(false);
    if (requestOpts) {
      pendingLive3dRequest = requestOpts;
    }
    localConnectOpen = true;
    setLocalConnectBusy(false);
    setLocalConnectProgress({});
    setLocalConnectError('');

    const targetRef = requestOpts?.node || currentNode;
    const nearest = findNearestPanoNode(targetRef);
    if (localNearestPanoBtnEl) {
      localNearestPanoBtnEl.hidden = !nearest;
    }
    if (localNearestSubEl) {
      localNearestSubEl.textContent = nearest && nearest.id !== targetRef?.id
        ? `· ${nearest.name}`
        : '';
    }

    localConnectOverlayEl.hidden = false;
    await renderLocalConnectActions();
    requestAnimationFrame(() => {
      const primary = localConnectOverlayEl?.querySelector?.('.sv-local-connect-btn--primary, [data-sv-action="local-nearest-pano"]');
      primary?.focus?.({ preventScroll: true });
    });
  }

  function hideLocalConnectOverlay() {
    localConnectOpen = false;
    localConnectBusy = false;
    if (localConnectOverlayEl) {
      localConnectOverlayEl.hidden = true;
    }
    setLocalConnectProgress({});
    setLocalConnectError('');
  }

  function dismissLocalConnectOverlay() {
    pendingLive3dRequest = null;
    hideLocalConnectOverlay();
    if (!stage && !liveStage) {
      close();
    }
  }

  function makeLocalCascProgressHandler() {
    return (info, fractionArg) => {
      if (!info && !Number.isFinite(fractionArg)) return;
      let pct = null;
      let msg = '';
      if (typeof info === 'number') {
        pct = info <= 1 ? info * 100 : info;
      } else if (typeof info === 'string') {
        msg = info;
        if (Number.isFinite(fractionArg)) {
          pct = fractionArg <= 1 ? fractionArg * 100 : fractionArg;
        }
      } else if (typeof info === 'object') {
        if (Number.isFinite(info.percent)) pct = info.percent;
        else if (Number.isFinite(info.pct)) pct = info.pct;
        else if (Number.isFinite(info.progress)) pct = info.progress <= 1 ? info.progress * 100 : info.progress;
        else if (Number.isFinite(info.loaded) && Number.isFinite(info.total) && info.total > 0) {
          pct = (info.loaded / info.total) * 100;
        }
        msg = info.message || info.text || info.status || info.stage || '';
      }
      setLocalConnectProgress({ pct, message: msg || 'Indexing local WoW CASC…' });
    };
  }

  async function runLocalCascConnect(kind = 'pick') {
    if (localConnectBusy) return;
    setLocalConnectBusy(true);
    setLocalConnectError('');
    setLocalConnectProgress({ pct: 6, message: kind === 'reconnect' ? 'Reconnecting saved WoW folder…' : 'Waiting for folder selection…' });

    const onProgress = makeLocalCascProgressHandler();
    try {
      const result = kind === 'reconnect'
        ? await reconnectSavedLocalCasc({ onProgress })
        : await pickAndConnectLocalCasc({ onProgress });

      if (disposed) return;
      const status = getLocalCascStatus();
      if (!status?.connected) {
        if (result && result.cancelled) {
          setLocalConnectProgress({});
          setLocalConnectBusy(false);
          return;
        }
        throw new Error(result?.error || 'Could not find a valid World of Warcraft Data folder.');
      }

      const target = pendingLive3dRequest || { node: currentNode };
      pendingLive3dRequest = null;
      hideLocalConnectOverlay();
      syncLocalCascStatusPill();
      const activeLabel = status.productLabel || formatLocalProductLabel(status.product || status.activeProduct);
      showToast(`Connected Local WoW · ${activeLabel}`);

      // Force recreate liveStage so it binds fetchLocalCascFile cleanly
      disposeLiveStage();
      if (target?.node) {
        currentNode = target.node;
        updateHeader(target.node);
        await mountModeStage('live3d', target.node, {
          initialYawDeg: target.initialYawDeg,
          initialPitchDeg: target.initialPitchDeg,
          initialFov: target.initialFov,
          navMode: target.navMode,
        });
      }
    } catch (err) {
      if (disposed) return;
      setLocalConnectBusy(false);
      setLocalConnectProgress({});
      const isAbort = err?.name === 'AbortError' || /abort|cancel/i.test(String(err?.message || ''));
      if (!isAbort) {
        setLocalConnectError(err?.message || 'Failed to read World of Warcraft CASC folder. Select your main "World of Warcraft" directory.');
      }
    }
  }

  async function handlePickLocalFolderFromToolbar() {
    if (!currentNode) return;
    const pos = liveStage?.getWorldPosition?.() || liveWorldPos;
    const orient = liveStage?.getOrientation?.();
    const targetNode = pos && Number.isFinite(pos.worldX) && Number.isFinite(pos.worldY)
      ? { ...currentNode, worldX: pos.worldX, worldY: pos.worldY, worldPos: [pos.worldX, pos.worldY, pos.worldZ ?? 0] }
      : currentNode;
    await showLocalConnectOverlay({
      node: targetNode,
      initialYawDeg: orient?.yawDeg,
      initialPitchDeg: orient?.pitchDeg,
      initialFov: orient?.fov,
      navMode: liveNavMode,
    });
    await runLocalCascConnect('pick');
  }

  async function handleSwitchLocalProduct(productCode) {
    if (!productCode || !currentNode) return;
    const currentStatus = getLocalCascStatus();
    const activeCode = getLocalProductCode(currentStatus?.product || currentStatus?.activeProduct);
    if (activeCode === productCode) return;

    const nextLabel = formatLocalProductLabel(productCode);
    showToast(`Switching to Local · ${nextLabel}…`);
    updateLiveStatus({ text: `Indexing ${nextLabel} CASC…`, loading: true });

    try {
      const switchRes = await switchLocalCascProduct(productCode, {
        onProgress: (info, fractionArg) => {
          const baseMsg = typeof info === 'string'
            ? info
            : (info?.message || info?.text || info?.stage || `Indexing ${nextLabel}…`);
          const pctSuffix = Number.isFinite(fractionArg) ? ` (${Math.round(clamp(fractionArg * 100, 0, 100))}%)` : '';
          updateLiveStatus({ text: `${baseMsg}${pctSuffix}`, loading: true });
        },
      });
      if (disposed) return;
      if (switchRes && switchRes.ok === false) {
        throw new Error(switchRes.error || `Unable to switch to ${nextLabel}`);
      }
      syncLocalCascStatusPill();
      const pos = liveStage?.getWorldPosition?.() || liveWorldPos;
      const orient = liveStage?.getOrientation?.();
      const reloadNode = pos && Number.isFinite(pos.worldX) && Number.isFinite(pos.worldY)
        ? { ...currentNode, worldX: pos.worldX, worldY: pos.worldY, worldPos: [pos.worldX, pos.worldY, pos.worldZ ?? 0] }
        : currentNode;
      disposeLiveStage();
      await mountModeStage('live3d', reloadNode, {
        initialYawDeg: orient?.yawDeg,
        initialPitchDeg: orient?.pitchDeg,
        initialFov: orient?.fov,
        navMode: liveNavMode,
      });
      showToast(`Switched to Local · ${nextLabel}`);
    } catch (err) {
      if (disposed) return;
      showToast(err?.message || `Unable to switch to ${nextLabel}`);
      syncLocalCascStatusPill();
    }
  }

  async function handleDisconnectLocalCasc() {
    try {
      await disconnectLocalCasc();
    } catch {
      // Ignore disconnect errors
    }
    if (disposed) return;
    syncLocalCascStatusPill();
    disposeLiveStage();

    if (!isLocalDevHost && !isBakeMode) {
      if (currentNode?.hasLivePano) {
        showToast('Disconnected local WoW folder — switched to 360° Panorama');
        await mountModeStage('pano', currentNode);
      } else {
        showToast('Disconnected local WoW folder');
        await showLocalConnectOverlay({ node: currentNode });
      }
      return;
    }

    showToast('Disconnected local folder — using local dev server');
    if (viewMode === 'live3d' && currentNode) {
      await mountModeStage('live3d', currentNode);
    }
  }

  async function openNearestPanoramaFromOverlay() {
    const targetRef = pendingLive3dRequest?.node || currentNode;
    const nearest = findNearestPanoNode(targetRef);
    pendingLive3dRequest = null;
    hideLocalConnectOverlay();
    if (!nearest) {
      close();
      return;
    }
    if (nearest.id === currentNode?.id && viewMode === 'pano' && stage) {
      return;
    }
    currentNode = nearest;
    weatherMode = 'auto';
    syncWeatherUi();
    updateHeader(nearest);
    onNodeChange?.(nearest);
    await mountModeStage('pano', nearest);
  }

  function disposeLiveStage() {
    if (typeof window !== 'undefined' && liveStage && window.__wowStreetViewLiveStage === liveStage) {
      window.__wowStreetViewLiveStage = null;
    }
    liveStage?.dispose();
    liveStage = null;
    liveStageUsingLocalCasc = false;
  }

  function syncModeUi() {
    const isLive = viewMode === 'live3d';
    const hasPano = Boolean(currentNode?.hasLivePano);
    if (dialogEl) dialogEl.dataset.svMode = viewMode;
    if (modeLiveBtnEl) {
      modeLiveBtnEl.classList.toggle('is-active', isLive);
      modeLiveBtnEl.setAttribute('aria-pressed', isLive ? 'true' : 'false');
    }
    if (modePanoBtnEl) {
      modePanoBtnEl.classList.toggle('is-active', !isLive);
      modePanoBtnEl.setAttribute('aria-pressed', !isLive ? 'true' : 'false');
      modePanoBtnEl.hidden = !hasPano;
    }
    if (navSwitchEl) navSwitchEl.hidden = !isLive;
    if (todBtnEl) todBtnEl.hidden = !isLive;
    if (weatherBtnEl) weatherBtnEl.hidden = !isLive;
    if (navWalkBtnEl) {
      navWalkBtnEl.classList.toggle('is-active', liveNavMode === 'walk');
      navWalkBtnEl.setAttribute('aria-pressed', liveNavMode === 'walk' ? 'true' : 'false');
    }
    if (navFlyBtnEl) {
      navFlyBtnEl.classList.toggle('is-active', liveNavMode === 'fly');
      navFlyBtnEl.setAttribute('aria-pressed', liveNavMode === 'fly' ? 'true' : 'false');
    }
    if (touchControlsEl) touchControlsEl.hidden = !isLive;
    if (touchDownBtnEl) touchDownBtnEl.hidden = liveNavMode !== 'fly';
    if (touchUpBtnEl) {
      touchUpBtnEl.setAttribute('aria-label', liveNavMode === 'fly' ? 'Ascend' : 'Jump');
    }
    if (chevronsLayerEl) chevronsLayerEl.hidden = isLive;
    if (liveStatusPillEl && !isLive) liveStatusPillEl.hidden = true;
    syncLocalCascStatusPill();
    if (keyHintEl) {
      keyHintEl.textContent = isLive
        ? (liveNavMode === 'fly'
            ? 'Free Fly · WASD · Space/C up/down · Shift boost · F Walk · T Time · R Weather · G Vistas · H Photo'
            : 'Click ground to walk · WASD · Space Jump · F Fly · T Time · R Weather · G Vistas · H Photo')
        : 'Drag to look · Scroll to zoom · WASD / Arrows · N North · G Vistas · H Photo · P Snap';
    }
  }

  function updateLiveStatus({ text, loading } = {}) {
    if (!liveStatusPillEl) return;
    if (viewMode !== 'live3d' || !text) {
      liveStatusPillEl.hidden = true;
      return;
    }
    liveStatusPillEl.hidden = false;
    liveStatusPillEl.dataset.loading = loading ? 'true' : 'false';
    const textEl = liveStatusPillEl.querySelector('.sv-live-status-text');
    if (textEl) textEl.textContent = text;
  }

  function disposeStages() {
    stage?.dispose();
    stage = null;
    disposeLiveStage();
  }

  async function mountModeStage(targetMode, node, { initialYawDeg, initialPitchDeg, initialFov, navMode = null } = {}) {
    if (disposed || !node || !stageHostEl) return;

    if (targetMode === 'live3d' && !canStreamLive3D()) {
      await showLocalConnectOverlay({ node, initialYawDeg, initialPitchDeg, initialFov, navMode });
      return;
    }

    hideLocalConnectOverlay();
    viewMode = targetMode;
    if (navMode === 'fly' || navMode === 'walk') {
      liveNavMode = navMode;
    }
    gyroActive = false;
    gyroBtnEl?.setAttribute('aria-pressed', 'false');
    resetTouchControls();
    syncModeUi();

    if (targetMode === 'live3d') {
      stage?.dispose();
      stage = null;
      lastDiscoveredZone = '';
      liveZoneName = '';
      lastZoneResolveTs = 0;

      const useLocalCasc = Boolean(getLocalCascStatus()?.connected);
      if (liveStage && liveStageUsingLocalCasc !== useLocalCasc) {
        disposeLiveStage();
      }
      if (!liveStage) {
        const mod = await loadLive3DModule();
        if (disposed || viewMode !== 'live3d') return;
        const stageOptions = {
          ...(useLocalCasc ? { cascFileProvider: fetchLocalCascFile } : {}),
          onYawChange: yawDeg => {
            if (compassNeedleEl) {
              compassNeedleEl.setAttribute('transform', `rotate(${(-yawDeg).toFixed(1)} 12 12)`);
            }
            drawMinimap();
          },
          onPositionChange: pos => {
            liveWorldPos = pos;
            drawMinimap();
            const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
            if (now - lastZoneResolveTs >= 400) {
              lastZoneResolveTs = now;
              updateLiveZoneHud(pos, { allowBanner: true });
            }
          },
          onStatusChange: status => {
            updateLiveStatus(status);
            drawMinimap();
          },
          onMinimapUpdate: () => {
            if (dialogEl?.open) drawMinimap();
          },
          onModeChange: m => {
            liveNavMode = m;
            resetTouchControls();
            syncModeUi();
          },
        };
        liveStage = mod.createLive3DWorldStage(stageHostEl, stageOptions);
        liveStageUsingLocalCasc = useLocalCasc;
        if (isBakeMode && typeof window !== 'undefined') {
          window.__wowStreetViewLiveStage = liveStage;
        }
      }
      liveStage.setNavMode(liveNavMode);
      const cascMeta = resolveNodeCascMeta(node);
      if (Number.isFinite(initialYawDeg)) cascMeta.headingDeg = initialYawDeg;
      if (Number.isFinite(initialPitchDeg)) cascMeta.pitchDeg = initialPitchDeg;
      if (Number.isFinite(initialFov)) cascMeta.fov = initialFov;
      if (navMode === 'fly' || navMode === 'walk') cascMeta.navMode = navMode;
      liveWorldPos = {
        regionId: cascMeta.regionId,
        worldX: cascMeta.worldX,
        worldY: cascMeta.worldY,
        worldZ: cascMeta.fixedEyeZ ?? 0,
        yawDeg: cascMeta.headingDeg,
        pitchDeg: cascMeta.pitchDeg,
      };
      await liveStage.loadLocation(cascMeta);
      if (timeOfDay !== 'day') {
        liveStage?.setTimeOfDay?.(timeOfDay);
      }
      syncTimeOfDayUi();
      liveStage?.setWeather?.(weatherMode);
      syncWeatherUi();
      syncLocalCascStatusPill();
      const settledPos = liveStage?.getWorldPosition?.() || liveWorldPos;
      updateLiveZoneHud(settledPos, { allowBanner: false });
      liveStage?.resize();
      drawMinimap();
      recordStreetViewAchievements(node, 'live3d');
    } else {
      disposeLiveStage();
      lastDiscoveredZone = '';
      liveZoneName = '';
      if (minimapCoordsEl) {
        if (Array.isArray(node.worldPos) && node.worldPos.length >= 2) {
          minimapCoordsEl.textContent = `X ${Math.round(node.worldPos[0])} · Y ${Math.round(node.worldPos[1])}`;
        } else {
          minimapCoordsEl.textContent = '';
        }
      }
      if (!stage) {
        stage = createStandalonePanoStage(stageHostEl, {
          interactive: true,
          allowZoom: true,
          onYawChange: yawDeg => {
            if (compassNeedleEl) {
              compassNeedleEl.setAttribute('transform', `rotate(${(-yawDeg).toFixed(1)} 12 12)`);
            }
            updateChevronsProjection();
            drawMinimap();
          },
        });
      }
      rebuildChevrons(node);
      await stage.loadNode(node, { initialYawDeg });
      if (Number.isFinite(initialPitchDeg) || Number.isFinite(initialYawDeg)) {
        const cur = stage.getOrientation();
        stage.setOrientation(
          Number.isFinite(initialYawDeg) ? initialYawDeg : cur.yawDeg,
          Number.isFinite(initialPitchDeg) ? initialPitchDeg : cur.pitchDeg,
          { animate: false },
        );
      }
      if (Number.isFinite(initialFov)) stage.setFov(initialFov);
      stage?.resize();
      updateChevronsProjection();
      drawMinimap();
      prewarmCurrentNeighbors();
      recordStreetViewAchievements(node, 'pano');
    }
  }

  async function switchViewMode(nextMode) {
    if (!currentNode) return;
    if (nextMode === 'live3d' && !canStreamLive3D()) {
      const prevOrient = activeStage()?.getOrientation?.();
      await showLocalConnectOverlay({ node: currentNode, initialYawDeg: prevOrient?.yawDeg });
      return;
    }
    if (nextMode === viewMode) return;
    if (nextMode === 'pano' && !currentNode.hasLivePano) {
      showToast('Live 3D only at this arbitrary coordinate');
      return;
    }
    const prevOrient = activeStage()?.getOrientation?.();
    await mountModeStage(nextMode, currentNode, { initialYawDeg: prevOrient?.yawDeg });
  }

  function updateHeader(node) {
    if (!node) return;
    if (titleEl) titleEl.textContent = node.name;
    if (subtitleEl) {
      const regLabel = regionName(node.regionId);
      const rawSub = String(node.subzone || '').trim();
      const cleanSub = rawSub && rawSub.toLowerCase() === regLabel.toLowerCase() ? '' : rawSub;
      let zoneLabel = node.zoneName || '';
      if (!zoneLabel && node.isLive3dDrop && typeof resolveLiveZoneInfo === 'function') {
        const wx = Number(node.worldX ?? node.worldPos?.[0]);
        const wy = Number(node.worldY ?? node.worldPos?.[1]);
        if (Number.isFinite(wx) && Number.isFinite(wy)) {
          const info = resolveLiveZoneInfo(node.regionId, wx, wy, allNodes);
          zoneLabel = info?.zoneName || '';
        }
      }
      subtitleEl.textContent = buildSubtitleText(cleanSub, zoneLabel, regLabel);
    }
    if (eraBadgeEl) eraBadgeEl.textContent = node.isLive3dDrop ? 'Live 3D CASC' : formatEraLabel(node.eraMask);
    if (loreEl) {
      const loreText = String(node.loreSnippet || '').trim();
      loreEl.textContent = loreText;
      if (headerCollapseBtnEl) {
        headerCollapseBtnEl.hidden = !loreText;
      }
    }
  }

  function rebuildChevrons(node) {
    if (!chevronsLayerEl) return;
    chevronsLayerEl.innerHTML = '';
    chevronEls = [];
    const links = Array.isArray(node?.links) ? node.links : [];
    for (const link of links) {
      const target = nodeById.get(link.to);
      if (!target) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sv-ground-chevron';
      btn.setAttribute('aria-label', `Walk to ${target.name} (${link.distYards} yards)`);
      btn.innerHTML = `
        <span class="sv-chevron-disc" aria-hidden="true">
          <svg viewBox="0 0 36 36" width="34" height="34" fill="none">
            <path d="M9 21.5L18 12.5L27 21.5" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M12.5 27L18 21.5L23.5 27" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>
          </svg>
        </span>
        <span class="sv-chevron-label">
          <strong>${escapeHtml(target.name)}</strong>
          <small>${Math.round(link.distYards || 0)} yd</small>
        </span>
      `;
      btn.addEventListener('click', e => {
        e.stopPropagation();
        walkToLinkedNode(target, link.bearingDeg);
      });
      chevronsLayerEl.appendChild(btn);
      chevronEls.push({ btn, link, target });
    }
  }

  function updateChevronsProjection() {
    if (!stage || !chevronEls.length) return;
    for (const item of chevronEls) {
      const pt = stage.projectDirection(item.link.bearingDeg, -14, 120);
      if (!pt.visible) {
        item.btn.style.opacity = '0';
        item.btn.style.pointerEvents = 'none';
        continue;
      }
      item.btn.style.opacity = String(clamp((pt.depth - 0.12) * 2.4, 0.25, 1));
      item.btn.style.pointerEvents = 'auto';
      item.btn.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  }

  function drawMinimap() {
    if (!minimapCanvasEl || !minimapExpanded || !currentNode) return;
    const ctx = minimapCanvasEl.getContext('2d');
    if (!ctx) return;
    const w = minimapCanvasEl.width;
    const h = minimapCanvasEl.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle dark observatory radar grid
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.72);
    bgGrad.addColorStop(0, '#1a2334');
    bgGrad.addColorStop(1, '#0d111a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    for (let gx = 44; gx < w; gx += 44) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = 39; gy < h; gy += 39) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    // In Live 3D mode, when real Blizzard CASC terrain tiles are available, render a
    // zoomed local world-yard minimap centered on the player (like WoW's in-game Minimap!)
    const cascTiles = (viewMode === 'live3d' && liveWorldPos && liveStage?.getMinimapTiles)
      ? liveStage.getMinimapTiles()
      : [];
    if (Array.isArray(cascTiles) && cascTiles.length > 0 && Number.isFinite(liveWorldPos?.worldX) && Number.isFinite(liveWorldPos?.worldY)) {
      const centerX = liveWorldPos.worldX;
      const centerY = liveWorldPos.worldY;
      const halfSpanY = 920; // 1,840 yd West-East window (~3.5 ADT tiles)
      const halfSpanX = halfSpanY * (h / w); // preserves 1:1 aspect ratio
      const worldToPt = (wx, wy) => ({
        x: (0.5 + (centerY - wy) / (halfSpanY * 2)) * w,
        y: (0.5 + (centerX - wx) / (halfSpanX * 2)) * h,
      });

      minimapViewport = { mode: 'world', centerX, centerY, halfSpanX, halfSpanY, w, h };

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      ctx.globalAlpha = 0.92;
      for (const tile of cascTiles) {
        if (!tile?.canvas) continue;
        const nw = worldToPt(tile.worldNorthX, tile.worldWestY);
        const se = worldToPt(tile.worldSouthX, tile.worldEastY);
        const dx = Math.min(nw.x, se.x);
        const dy = Math.min(nw.y, se.y);
        const dw = Math.abs(se.x - nw.x);
        const dh = Math.abs(se.y - nw.y);
        if (dw >= 1 && dh >= 1) {
          ctx.drawImage(tile.canvas, dx, dy, dw + 0.6, dh + 0.6);
        }
      }
      ctx.restore();

      // Subtle vignette for HUD contrast
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, w * 0.7);
      vig.addColorStop(0, 'rgba(13, 17, 26, 0)');
      vig.addColorStop(1, 'rgba(13, 17, 26, 0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Nearby curated vista dots within the local window
      minimapDots = [];
      for (const n of allNodes) {
        if (n.regionId !== currentNode.regionId || !Array.isArray(n.worldPos)) continue;
        const pt = worldToPt(n.worldPos[0], n.worldPos[1]);
        if (pt.x < -8 || pt.x > w + 8 || pt.y < -8 || pt.y > h + 8) continue;
        minimapDots.push({ node: n, x: pt.x, y: pt.y });
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(10, 15, 24, 0.92)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Live rotating cyan FOV cone & Warcraft gold player marker at center
      const curPt = { x: w * 0.5, y: h * 0.5 };
      const curStage = activeStage();
      if (curStage) {
        const { yawDeg, fov } = curStage.getOrientation();
        const centerAngle = ((yawDeg - 90) * Math.PI) / 180;
        const halfCone = ((clamp(fov, 30, 95) * 0.52) * Math.PI) / 180;
        const coneLen = 40;
        const coneGrad = ctx.createRadialGradient(curPt.x, curPt.y, 2, curPt.x, curPt.y, coneLen);
        coneGrad.addColorStop(0, 'rgba(56, 189, 248, 0.78)');
        coneGrad.addColorStop(1, 'rgba(56, 189, 248, 0.04)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(curPt.x, curPt.y);
        ctx.arc(curPt.x, curPt.y, coneLen, centerAngle - halfCone, centerAngle + halfCone);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#efc98e';
      ctx.beginPath();
      ctx.arc(curPt.x, curPt.y, 5.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#10101a';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      return;
    }

    // Collect local region nodes (+ live player worldUv so the moving gold dot stays inside bounds)
    const localNodes = allNodes.filter(n => n.regionId === currentNode.regionId);
    const pool = localNodes.length ? localNodes : [currentNode];
    const regBounds = STREETVIEW_REGIONS[currentNode.regionId]?.bounds || null;
    let calRect = null;
    if (regBounds) {
      const [l, t, r, b] = regBounds;
      calRect = calibrateCascRegionRect(currentNode.regionId, [l, t, r - l, b - t]) || [l, t, r - l, b - t];
    }

    let liveUv = null;
    if (viewMode === 'live3d' && liveWorldPos && calRect) {
      const [cu, cv] = cascWorldToContinentUv(currentNode.regionId, liveWorldPos.worldX, liveWorldPos.worldY);
      liveUv = [calRect[0] + calRect[2] * cu, calRect[1] + calRect[3] * cv];
    }

    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (const n of pool) {
      const [u, v] = n.worldUv || [0.5, 0.5];
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    if (liveUv) {
      if (liveUv[0] < minU) minU = liveUv[0];
      if (liveUv[0] > maxU) maxU = liveUv[0];
      if (liveUv[1] < minV) minV = liveUv[1];
      if (liveUv[1] > maxV) maxV = liveUv[1];
    }
    if (maxU - minU < 0.02) {
      const midU = (minU + maxU) * 0.5;
      minU = midU - 0.01;
      maxU = midU + 0.01;
    }
    if (maxV - minV < 0.02) {
      const midV = (minV + maxV) * 0.5;
      minV = midV - 0.01;
      maxV = midV + 0.01;
    }
    const spanU = Math.max(0.02, maxU - minU);
    const spanV = Math.max(0.02, maxV - minV);
    const padX = 28;
    const padY = 24;

    minimapViewport = { minU, spanU, minV, spanV, padX, padY, w, h, regBounds, calRect };

    const uvToPt = (u, v) => {
      const nx = (u - minU) / spanU;
      const ny = (v - minV) / spanV;
      return {
        x: padX + nx * (w - padX * 2),
        y: padY + ny * (h - padY * 2),
      };
    };
    const toPt = node => {
      const [u, v] = node.worldUv || [0.5, 0.5];
      return uvToPt(u, v);
    };

    // Draw real decoded Blizzard CASC terrain tiles behind roads & FOV cone in Live 3D mode
    if (viewMode === 'live3d' && calRect && liveStage?.getMinimapTiles) {
      const tiles = liveStage.getMinimapTiles();
      if (Array.isArray(tiles) && tiles.length) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, h);
        ctx.clip();
        ctx.globalAlpha = 0.78;
        for (const tile of tiles) {
          if (!tile?.canvas) continue;
          const [cuNW, cvNW] = cascWorldToContinentUv(currentNode.regionId, tile.worldNorthX, tile.worldWestY);
          const [cuSE, cvSE] = cascWorldToContinentUv(currentNode.regionId, tile.worldSouthX, tile.worldEastY);
          const ptNW = uvToPt(calRect[0] + calRect[2] * cuNW, calRect[1] + calRect[3] * cvNW);
          const ptSE = uvToPt(calRect[0] + calRect[2] * cuSE, calRect[1] + calRect[3] * cvSE);
          const dx = Math.min(ptNW.x, ptSE.x);
          const dy = Math.min(ptNW.y, ptSE.y);
          const dw = Math.abs(ptSE.x - ptNW.x);
          const dh = Math.abs(ptSE.y - ptNW.y);
          if (dw >= 0.5 && dh >= 0.5) {
            ctx.drawImage(tile.canvas, dx, dy, dw, dh);
          }
        }
        ctx.restore();
      }
    }

    const posMap = new Map(pool.map(n => [n.id, toPt(n)]));

    // Local blue roads
    ctx.lineCap = 'round';
    for (const n of pool) {
      const a = posMap.get(n.id);
      for (const link of n.links || []) {
        const b = posMap.get(link.to);
        if (!a || !b || n.id > link.to) continue;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(186, 230, 253, 0.9)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    // Live rotating cyan FOV cone at current node (or live moving position in Live 3D)
    const curStage = activeStage();
    let curPt = posMap.get(currentNode.id);
    if (!curPt && Array.isArray(currentNode.worldUv)) {
      curPt = toPt(currentNode);
    }
    if (viewMode === 'live3d' && liveUv) {
      curPt = toPt({ worldUv: liveUv });
    }
    if (curPt && curStage) {
      const { yawDeg, fov } = curStage.getOrientation();
      // Canvas angle: 0 rad = East, -PI/2 = North → canvasAngle = (yawDeg - 90) * PI/180
      const centerAngle = ((yawDeg - 90) * Math.PI) / 180;
      const halfCone = ((clamp(fov, 30, 95) * 0.52) * Math.PI) / 180;
      const coneLen = 34;
      const coneGrad = ctx.createRadialGradient(curPt.x, curPt.y, 2, curPt.x, curPt.y, coneLen);
      coneGrad.addColorStop(0, 'rgba(56, 189, 248, 0.68)');
      coneGrad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(curPt.x, curPt.y);
      ctx.arc(curPt.x, curPt.y, coneLen, centerAngle - halfCone, centerAngle + halfCone);
      ctx.closePath();
      ctx.fill();
    }

    // Clickable blue dots & active Warcraft gold marker
    minimapDots = [];
    for (const n of pool) {
      const pt = posMap.get(n.id);
      if (!pt) continue;
      minimapDots.push({ node: n, x: pt.x, y: pt.y });
      const isActive = n.id === currentNode.id && viewMode !== 'live3d';

      ctx.fillStyle = isActive ? '#efc98e' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isActive ? 5.2 : 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isActive ? '#10101a' : 'rgba(240, 249, 255, 0.9)';
      ctx.lineWidth = isActive ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isActive ? 5.2 : 3.8, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (curPt && viewMode === 'live3d') {
      ctx.fillStyle = '#efc98e';
      ctx.beginPath();
      ctx.arc(curPt.x, curPt.y, 5.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#10101a';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  function prewarmCurrentNeighbors() {
    if (!stage || !currentNode) return;
    const neighbors = (currentNode.links || [])
      .map(l => nodeById.get(l.to))
      .filter(Boolean);
    stage.prewarmNeighbors(neighbors);
  }

  async function walkToLinkedNode(targetNode, bearingDeg) {
    if (!targetNode || !stage) return;
    currentNode = targetNode;
    updateHeader(targetNode);
    rebuildChevrons(targetNode);
    drawMinimap();
    onNodeChange?.(targetNode);
    await stage.walkToNode(targetNode, bearingDeg);
    prewarmCurrentNeighbors();
    recordStreetViewAchievements(targetNode, 'pano');
  }

  async function jumpToNode(targetNode) {
    if (!targetNode) return;
    currentNode = targetNode;
    weatherMode = 'auto';
    liveStage?.setWeather?.('auto');
    syncWeatherUi();
    updateHeader(targetNode);
    onNodeChange?.(targetNode);
    if (viewMode === 'live3d') {
      await mountModeStage('live3d', targetNode);
    } else if (stage) {
      rebuildChevrons(targetNode);
      drawMinimap();
      await stage.loadNode(targetNode);
      prewarmCurrentNeighbors();
      recordStreetViewAchievements(targetNode, 'pano');
    }
  }

  function findForwardLink() {
    if (!currentNode || !stage) return null;
    const links = currentNode.links || [];
    if (!links.length) return null;
    const { yawDeg } = stage.getOrientation();
    let best = null;
    let bestDiff = 48;
    for (const link of links) {
      const diff = Math.abs(shortestAngleDiff(yawDeg, link.bearingDeg));
      if (diff <= bestDiff) {
        bestDiff = diff;
        best = link;
      }
    }
    return best;
  }

  function onDialogKeyDown(event) {
    if (!dialogEl?.open) return;

    if (event.key === 'Escape' && localFlavorMenuOpen) {
      event.preventDefault();
      event.stopPropagation();
      setLocalFlavorMenuOpen(false);
      localStatusPillEl?.focus?.();
      return;
    }

    if (event.key === 'Escape' && localConnectOpen && (stage || liveStage)) {
      event.preventDefault();
      event.stopPropagation();
      hideLocalConnectOverlay();
      return;
    }

    // Escape closes just the Quick-Teleport vistas drawer without closing the whole dialog
    if (event.key === 'Escape' && teleportOpen) {
      event.preventDefault();
      event.stopPropagation();
      setTeleportOpen(false);
      return;
    }

    if (localConnectOpen) return;

    const curStage = activeStage();
    if (!curStage) return;
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    // Cross-mode UX shortcuts (G Vistas, H Photo Mode, P Postcard Snapshot)
    if (event.key === 'g' || event.key === 'G') {
      event.preventDefault();
      setTeleportOpen(!teleportOpen);
      return;
    }
    if (event.key === 'h' || event.key === 'H') {
      event.preventDefault();
      toggleHudHidden();
      return;
    }
    if (event.key === 'p' || event.key === 'P') {
      event.preventDefault();
      savePostcardSnapshot();
      return;
    }

    // In Live 3D mode, let streetview-3d-world handle WASD/Arrows/Space/F smoothly;
    // intercept +/- zoom, N face North, T cycle Time of Day, and R cycle Biome Weather here.
    if (viewMode === 'live3d') {
      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        curStage.zoomBy(-8);
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        curStage.zoomBy(8);
      } else if (event.key === 'n' || event.key === 'N') {
        event.preventDefault();
        curStage.faceNorth();
        showToast('Facing North');
      } else if (event.key === 't' || event.key === 'T') {
        event.preventDefault();
        cycleTimeOfDay();
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        cycleWeather();
      }
      return;
    }

    switch (event.key) {
      case 'ArrowLeft':
      case 'a':
      case 'A':
        event.preventDefault();
        stage.nudgeLook(-8, 0);
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        event.preventDefault();
        stage.nudgeLook(8, 0);
        break;
      case 'ArrowUp':
      case 'w':
      case 'W': {
        event.preventDefault();
        const forward = findForwardLink();
        if (forward && !event.shiftKey) {
          const target = nodeById.get(forward.to);
          if (target) {
            walkToLinkedNode(target, forward.bearingDeg);
            return;
          }
        }
        stage.nudgeLook(0, 6);
        break;
      }
      case 'ArrowDown':
      case 's':
      case 'S':
        event.preventDefault();
        stage.nudgeLook(0, -6);
        break;
      case '+':
      case '=':
        event.preventDefault();
        stage.zoomBy(-8);
        break;
      case '-':
      case '_':
        event.preventDefault();
        stage.zoomBy(8);
        break;
      case 'n':
      case 'N':
        event.preventDefault();
        stage.faceNorth();
        showToast('Facing North');
        break;
      default:
        break;
    }
  }

  function handleNativeDialogClose() {
    if (typeof document !== 'undefined' && document.fullscreenElement === dialogEl) {
      document.exitFullscreen?.().catch(() => {});
    }
    // Strictly release WebGL context + resources whenever dialog closes!
    resetTouchControls();
    disposeStages();
    liveWorldPos = null;
    minimapViewport = null;
    timeOfDay = 'day';
    syncTimeOfDayUi();
    weatherMode = 'auto';
    syncWeatherUi();
    setHeaderCollapsed(true);
    lastDiscoveredZone = '';
    liveZoneName = '';
    if (zoneBannerTimer) {
      clearTimeout(zoneBannerTimer);
      zoneBannerTimer = null;
    }
    zoneBannerEl?.classList.remove('is-visible');
    setTeleportOpen(false);
    setLocalFlavorMenuOpen(false);
    pendingLive3dRequest = null;
    hideLocalConnectOverlay();
    setHudHidden(false);
    gyroActive = false;
    gyroBtnEl?.setAttribute('aria-pressed', 'false');
    onClose?.(currentNode);
  }

  async function open(node, { nodes = null, initialYawDeg, initialPitchDeg, initialFov, navMode = null, mode = null } = {}) {
    if (disposed || !node) return;
    const dlg = ensureDialogDom();
    if (!dlg) return;

    resolveNodes(nodes);
    currentNode = node;
    weatherMode = 'auto';
    syncWeatherUi();
    setHeaderCollapsed(true);
    setTeleportOpen(false);
    setLocalFlavorMenuOpen(false);
    pendingLive3dRequest = null;
    hideLocalConnectOverlay();
    setHudHidden(false);
    minimapExpanded = typeof window !== 'undefined' ? window.innerWidth > 780 : true;
    syncMinimapState();

    if (!dlg.open) {
      dlg.showModal();
    }

    const isDesktop = typeof window !== 'undefined' ? window.innerWidth > 780 : true;
    const localConnected = Boolean(getLocalCascStatus()?.connected);
    let preferredMode;
    if (isBakeMode) {
      preferredMode = 'live3d';
    } else if (isLocalDevHost) {
      preferredMode = mode
        || ((node.isLive3dDrop || !node.hasLivePano || isDesktop) ? 'live3d' : 'pano');
    } else {
      const wantsLive3d = mode === 'live3d' || Boolean(node.isLive3dDrop) || !node.hasLivePano;
      if (wantsLive3d) {
        preferredMode = 'live3d';
      } else {
        preferredMode = mode === 'pano' ? 'pano' : (localConnected ? 'live3d' : 'pano');
      }
    }

    updateHeader(node);
    onNodeChange?.(node);

    if (preferredMode === 'live3d' && !canStreamLive3D()) {
      if (node.hasLivePano) {
        await mountModeStage('pano', node, { initialYawDeg, initialPitchDeg, initialFov });
      } else {
        disposeStages();
        viewMode = 'live3d';
        syncModeUi();
      }
      await showLocalConnectOverlay({ node, initialYawDeg, initialPitchDeg, initialFov, navMode });
      return;
    }

    await mountModeStage(preferredMode, node, { initialYawDeg, initialPitchDeg, initialFov, navMode });
  }

  function close() {
    if (dialogEl?.open) {
      dialogEl.close();
    }
  }

  function isOpen() {
    return Boolean(dialogEl?.open);
  }

  function getCurrentNode() {
    return currentNode;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (zoneBannerTimer) {
      clearTimeout(zoneBannerTimer);
      zoneBannerTimer = null;
    }
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    close();
    disposeStages();
    if (typeof document !== 'undefined') {
      document.removeEventListener('fullscreenchange', syncFullscreenButton);
    }
    dialogEl?.removeEventListener('keydown', onDialogKeyDown);
    dialogEl?.removeEventListener('close', handleNativeDialogClose);
  }

  return {
    open,
    close,
    isOpen,
    getCurrentNode,
    getViewMode: () => viewMode,
    switchViewMode,
    jumpToNode,
    dispose,
  };
}
