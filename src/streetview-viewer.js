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
  encodeStreetView3DParam,
  resolveNodeCascMeta,
} from './streetview-world-coords.js';
import { calibrateCascRegionRect } from './terrain-3d.js';
import { unlockGameAchievement } from './achievement-toast.js';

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

function formatWayCoords(node) {
  const u = clamp(Number(node?.zoneUv?.[0] ?? 0.5), 0, 1);
  const v = clamp(Number(node?.zoneUv?.[1] ?? 0.5), 0, 1);
  const x = (u * 100).toFixed(1);
  const y = (v * 100).toFixed(1);
  return `/way ${x} ${y} ${node?.name || 'Waypoint'}`;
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
  let viewMode = 'live3d'; // 'live3d' | 'pano'
  let liveNavMode = 'walk'; // 'walk' | 'fly'
  let liveWorldPos = null;
  let currentNode = null;
  let allNodes = [];
  let nodeById = new Map();
  let chevronEls = [];
  let minimapExpanded = typeof window !== 'undefined' ? window.innerWidth > 780 : true;
  let minimapDots = [];
  let gyroActive = false;
  let toastTimer = null;
  let pointerDownOnBackdrop = false;
  let disposed = false;

  // Cached HUD element references
  let stageHostEl = null;
  let chevronsLayerEl = null;
  let titleEl = null;
  let subtitleEl = null;
  let eraBadgeEl = null;
  let loreEl = null;
  let compassNeedleEl = null;
  let gyroBtnEl = null;
  let fullscreenBtnEl = null;
  let minimapCardEl = null;
  let minimapCanvasEl = null;
  let minimapToggleBtnEl = null;
  let modeLiveBtnEl = null;
  let modePanoBtnEl = null;
  let navWalkBtnEl = null;
  let navFlyBtnEl = null;
  let navSwitchEl = null;
  let liveStatusPillEl = null;
  let keyHintEl = null;
  let toastEl = null;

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

        <header class="sv-header-card">
          <div class="sv-header-top">
            <span class="sv-kicker">Azeroth Street View</span>
            <span class="sv-era-badge" data-sv-era></span>
          </div>
          <h2 id="streetview-title" class="sv-title"></h2>
          <p class="sv-subtitle" data-sv-subtitle></p>
          <p class="sv-lore-snippet" data-sv-lore></p>
          <div class="sv-header-actions">
            <div class="sv-mode-switch" role="group" aria-label="Explorer mode">
              <button type="button" class="sv-seg-btn is-active" data-sv-mode="live3d" aria-pressed="true">Live 3D</button>
              <button type="button" class="sv-seg-btn" data-sv-mode="pano" aria-pressed="false">360° Pano</button>
            </div>
            <button type="button" class="sv-pill-btn sv-pill-btn--gold" data-sv-action="read-lore">Read Lore</button>
            <a class="sv-pill-btn sv-pill-btn--violet" href="${escapeHtml(wowguesserHref)}">Play WoWGuesser</a>
          </div>
        </header>

        <div class="sv-action-bar" role="toolbar" aria-label="Street View controls">
          <div class="sv-nav-switch" data-sv-nav-switch role="group" aria-label="Movement mode">
            <button type="button" class="sv-seg-btn is-active" data-sv-nav="walk" title="Street View Ground Walk (F)" aria-pressed="true">Walk</button>
            <button type="button" class="sv-seg-btn" data-sv-nav="fly" title="Free Fly / Noclip Camera (F)" aria-pressed="false">Fly</button>
          </div>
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

        <aside class="sv-minimap-card" data-expanded="true" aria-label="Local coverage mini-map">
          <button type="button" class="sv-minimap-toggle" data-sv-action="toggle-minimap" aria-expanded="true">
            <span class="sv-minimap-toggle-dot" aria-hidden="true"></span>
            <span>Mini-Map</span>
          </button>
          <div class="sv-minimap-body">
            <canvas class="sv-minimap-canvas" width="220" height="156" aria-label="Clickable local Street View map"></canvas>
          </div>
        </aside>

        <div class="sv-zoom-stack" aria-label="Zoom controls">
          <button type="button" class="sv-icon-btn" data-sv-action="zoom-in" title="Zoom in (+)" aria-label="Zoom in">+</button>
          <button type="button" class="sv-icon-btn" data-sv-action="zoom-out" title="Zoom out (−)" aria-label="Zoom out">−</button>
        </div>

        <div class="sv-live-status" data-sv-live-status hidden>
          <span class="sv-live-status-dot" aria-hidden="true"></span>
          <span class="sv-live-status-text">Streaming Blizzard CASC…</span>
        </div>
        <div class="sv-key-hint" data-sv-key-hint aria-hidden="true">Click ground to walk · Drag to look · WASD move · F Fly/Noclip · N North</div>
        <div class="sv-toast" role="status" aria-live="polite" aria-atomic="true"></div>
      </div>
    `;

    stageHostEl = dialogEl.querySelector('.sv-stage-host');
    chevronsLayerEl = dialogEl.querySelector('.sv-chevrons-layer');
    titleEl = dialogEl.querySelector('#streetview-title');
    subtitleEl = dialogEl.querySelector('[data-sv-subtitle]');
    eraBadgeEl = dialogEl.querySelector('[data-sv-era]');
    loreEl = dialogEl.querySelector('[data-sv-lore]');
    compassNeedleEl = dialogEl.querySelector('[data-sv-compass-needle]');
    gyroBtnEl = dialogEl.querySelector('[data-sv-action="gyro"]');
    fullscreenBtnEl = dialogEl.querySelector('[data-sv-action="fullscreen"]');
    minimapCardEl = dialogEl.querySelector('.sv-minimap-card');
    minimapCanvasEl = dialogEl.querySelector('.sv-minimap-canvas');
    minimapToggleBtnEl = dialogEl.querySelector('[data-sv-action="toggle-minimap"]');
    modeLiveBtnEl = dialogEl.querySelector('[data-sv-mode="live3d"]');
    modePanoBtnEl = dialogEl.querySelector('[data-sv-mode="pano"]');
    navWalkBtnEl = dialogEl.querySelector('[data-sv-nav="walk"]');
    navFlyBtnEl = dialogEl.querySelector('[data-sv-nav="fly"]');
    navSwitchEl = dialogEl.querySelector('[data-sv-nav-switch]');
    liveStatusPillEl = dialogEl.querySelector('[data-sv-live-status]');
    keyHintEl = dialogEl.querySelector('[data-sv-key-hint]');
    toastEl = dialogEl.querySelector('.sv-toast');

    // Action bar handlers
    dialogEl.querySelector('[data-sv-action="close"]')?.addEventListener('click', () => close());
    dialogEl.querySelector('[data-sv-action="north"]')?.addEventListener('click', () => activeStage()?.faceNorth());
    dialogEl.querySelector('[data-sv-action="zoom-in"]')?.addEventListener('click', () => activeStage()?.zoomBy(-10));
    dialogEl.querySelector('[data-sv-action="zoom-out"]')?.addEventListener('click', () => activeStage()?.zoomBy(10));
    modeLiveBtnEl?.addEventListener('click', () => switchViewMode('live3d'));
    modePanoBtnEl?.addEventListener('click', () => switchViewMode('pano'));
    navWalkBtnEl?.addEventListener('click', () => {
      liveNavMode = 'walk';
      liveStage?.setNavMode('walk');
      syncModeUi();
    });
    navFlyBtnEl?.addEventListener('click', () => {
      liveNavMode = 'fly';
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
        way = `/way ${(cu * 100).toFixed(1)} ${(cv * 100).toFixed(1)} ${currentNode.name} (X:${Math.round(liveWorldPos.worldX)} Y:${Math.round(liveWorldPos.worldY)})`;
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
      if (viewMode !== 'pano' || !stage) {
        showToast('Gyroscope is available in 360° Pano mode');
        return;
      }
      const next = !gyroActive;
      const ok = await stage.setGyroEnabled(next);
      gyroActive = ok;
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
      const x = ((event.clientX - rect.left) / rect.width) * minimapCanvasEl.width;
      const y = ((event.clientY - rect.top) / rect.height) * minimapCanvasEl.height;
      let best = null;
      let bestDist = 18;
      for (const dot of minimapDots) {
        const d = Math.hypot(dot.x - x, dot.y - y);
        if (d <= bestDist) {
          bestDist = d;
          best = dot.node;
        }
      }
      if (best && best.id !== currentNode?.id) {
        jumpToNode(best);
      }
    });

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

    dialogEl.addEventListener('keydown', onDialogKeyDown);
    dialogEl.addEventListener('close', handleNativeDialogClose);
    if (typeof document !== 'undefined') {
      document.addEventListener('fullscreenchange', syncFullscreenButton);
    }

    syncMinimapState();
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
    if (navWalkBtnEl) {
      navWalkBtnEl.classList.toggle('is-active', liveNavMode === 'walk');
      navWalkBtnEl.setAttribute('aria-pressed', liveNavMode === 'walk' ? 'true' : 'false');
    }
    if (navFlyBtnEl) {
      navFlyBtnEl.classList.toggle('is-active', liveNavMode === 'fly');
      navFlyBtnEl.setAttribute('aria-pressed', liveNavMode === 'fly' ? 'true' : 'false');
    }
    if (chevronsLayerEl) chevronsLayerEl.hidden = isLive;
    if (liveStatusPillEl && !isLive) liveStatusPillEl.hidden = true;
    if (keyHintEl) {
      keyHintEl.textContent = isLive
        ? (liveNavMode === 'fly'
            ? 'Free Fly · Drag to look · WASD fly · Space/C up/down · Shift boost · F Walk · N North'
            : 'Click ground to walk · Drag to look · WASD move · Shift sprint · F Free Fly · N North')
        : 'Drag to look · Scroll to zoom · WASD / Arrows · N North';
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
    liveStage?.dispose();
    liveStage = null;
  }

  async function mountModeStage(targetMode, node, { initialYawDeg, initialPitchDeg, initialFov, navMode = null } = {}) {
    if (disposed || !node || !stageHostEl) return;
    viewMode = targetMode;
    if (navMode === 'fly' || navMode === 'walk') {
      liveNavMode = navMode;
    }
    syncModeUi();

    if (targetMode === 'live3d') {
      stage?.dispose();
      stage = null;
      if (!liveStage) {
        const mod = await loadLive3DModule();
        if (disposed || viewMode !== 'live3d') return;
        liveStage = mod.createLive3DWorldStage(stageHostEl, {
          onYawChange: yawDeg => {
            if (compassNeedleEl) {
              compassNeedleEl.setAttribute('transform', `rotate(${(-yawDeg).toFixed(1)} 12 12)`);
            }
            drawMinimap();
          },
          onPositionChange: pos => {
            liveWorldPos = pos;
            drawMinimap();
          },
          onStatusChange: status => {
            updateLiveStatus(status);
          },
          onModeChange: m => {
            liveNavMode = m;
            syncModeUi();
          },
        });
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
      liveStage?.resize();
      drawMinimap();
      recordStreetViewAchievements(node, 'live3d');
    } else {
      liveStage?.dispose();
      liveStage = null;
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
    if (!currentNode || nextMode === viewMode) return;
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
      subtitleEl.textContent = [node.subzone, regionName(node.regionId)].filter(Boolean).join(' · ');
    }
    if (eraBadgeEl) eraBadgeEl.textContent = node.isLive3dDrop ? 'Live 3D CASC' : formatEraLabel(node.eraMask);
    if (loreEl) loreEl.textContent = node.loreSnippet || '';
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

    // Collect local region nodes (+ live player worldUv so the moving gold dot stays inside bounds)
    const localNodes = allNodes.filter(n => n.regionId === currentNode.regionId);
    const pool = localNodes.length ? localNodes : [currentNode];
    let liveUv = null;
    if (viewMode === 'live3d' && liveWorldPos && STREETVIEW_REGIONS[currentNode.regionId]?.bounds) {
      const [cu, cv] = cascWorldToContinentUv(currentNode.regionId, liveWorldPos.worldX, liveWorldPos.worldY);
      const [l, t, r, b] = STREETVIEW_REGIONS[currentNode.regionId].bounds;
      const cal = calibrateCascRegionRect(currentNode.regionId, [l, t, r - l, b - t]) || [l, t, r - l, b - t];
      liveUv = [cal[0] + cal[2] * cu, cal[1] + cal[3] * cv];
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
    const spanU = Math.max(0.02, maxU - minU);
    const spanV = Math.max(0.02, maxV - minV);
    const padX = 28;
    const padY = 24;
    const toPt = node => {
      const [u, v] = node.worldUv || [0.5, 0.5];
      const nx = pool.length === 1 ? 0.5 : (u - minU) / spanU;
      const ny = pool.length === 1 ? 0.5 : (v - minV) / spanV;
      return {
        x: padX + nx * (w - padX * 2),
        y: padY + ny * (h - padY * 2),
      };
    };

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
    const curStage = activeStage();
    if (!curStage) return;
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    // In Live 3D mode, let streetview-3d-world handle WASD/Arrows/Space/F smoothly;
    // only intercept +/- zoom and N face North here.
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
    disposeStages();
    liveWorldPos = null;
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
    minimapExpanded = typeof window !== 'undefined' ? window.innerWidth > 780 : true;
    syncMinimapState();

    if (!dlg.open) {
      dlg.showModal();
    }

    const isDesktop = typeof window !== 'undefined' ? window.innerWidth > 780 : true;
    const preferredMode = mode
      || ((node.isLive3dDrop || !node.hasLivePano || isDesktop) ? 'live3d' : 'pano');

    updateHeader(node);
    onNodeChange?.(node);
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
