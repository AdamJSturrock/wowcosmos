// Lazy-loaded In-Browser 3D Boss Model Viewer (Three.js + GLTFLoader + MeshoptDecoder).
// Supports studio-backdrop inspection, transparent-canvas Borderlands-style boss splash intros,
// live M2 bone-attached particle emitter replay, multi-creature council switching, curated framing,
// frame-accurate pose freezing, skeletal animation scrubbing, lighting presets, and PNG snapshot export.

let enginePromise = null;
let manifestPromise = null;
let showcaseManifestPromise = null;
let remoteManifestPromise = null;

const DEFAULT_MODEL_BASE_URL = 'https://models.wowcosmos.com';

export function load3DEngine() {
  if (!enginePromise) {
    enginePromise = import('./vendor/boss-3d-engine.min.js');
  }
  return enginePromise;
}

function fetchRemoteManifest(baseUrl) {
  const cleanBase = (baseUrl || '').replace(/\/$/, '');
  if (!cleanBase || typeof fetch !== 'function') return Promise.resolve(null);
  if (!remoteManifestPromise) {
    remoteManifestPromise = (async () => {
      try {
        const res = await fetch(`${cleanBase}/manifest.json`, { mode: 'cors' });
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null;
      }
    })();
  }
  return remoteManifestPromise;
}

export async function loadBoss3DManifest() {
  if (!manifestPromise) {
    manifestPromise = (async () => {
      let base = '';
      let entries = {};
      try {
        const mod = await import('./boss-3d-manifest.js');
        base = mod.BOSS_3D_BASE_URL || '';
        entries = { ...(mod.boss3DManifest || {}) };
      } catch {
        return { baseUrl: '', entries: {} };
      }
      const result = { baseUrl: base.replace(/\/$/, ''), entries };
      // If bundled manifest is already populated, return immediately (0 ms network stall)
      // and refresh from R2 silently in the background.
      if (Object.keys(entries).length > 0) {
        fetchRemoteManifest(base).then(remote => {
          const remoteEntries = remote?.bosses || remote?.entries || (remote && !remote.showcase ? remote : null);
          if (remoteEntries && typeof remoteEntries === 'object') {
            Object.assign(result.entries, remoteEntries);
          }
        }).catch(() => {});
        return result;
      }
      const remote = await fetchRemoteManifest(base);
      const remoteEntries = remote?.bosses || remote?.entries || (remote && !remote.showcase ? remote : null);
      if (remoteEntries && typeof remoteEntries === 'object') {
        Object.assign(result.entries, remoteEntries);
      }
      return result;
    })();
  }
  return manifestPromise;
}

export async function loadShowcase3DManifest() {
  if (!showcaseManifestPromise) {
    showcaseManifestPromise = (async () => {
      let base = '';
      let entries = {};
      let aliases = {};
      try {
        const modPath = './showcase-3d-manifest.js';
        const mod = await import(modPath);
        base = mod.SHOWCASE_3D_BASE_URL || mod.BOSS_3D_BASE_URL || '';
        entries = { ...(mod.showcase3DManifest || mod.default || {}) };
        aliases = { ...(mod.showcase3DAliases || {}) };
      } catch {
        /* showcase-3d-manifest.js is optional before extraction; fall back to live R2 manifest. */
      }
      if (!base) {
        try {
          const bossManifest = await loadBoss3DManifest();
          base = bossManifest.baseUrl || DEFAULT_MODEL_BASE_URL;
        } catch {
          base = DEFAULT_MODEL_BASE_URL;
        }
      }
      const result = { baseUrl: base.replace(/\/$/, ''), entries, aliases };
      // Return bundled showcase manifest immediately when populated; refresh R2 in background.
      if (Object.keys(entries).length > 0) {
        fetchRemoteManifest(base).then(remote => {
          if (remote?.showcase && typeof remote.showcase === 'object') {
            Object.assign(result.entries, remote.showcase);
          }
          if (remote?.showcaseAliases && typeof remote.showcaseAliases === 'object') {
            Object.assign(result.aliases, remote.showcaseAliases);
          }
        }).catch(() => {});
        return result;
      }
      const remote = await fetchRemoteManifest(base);
      if (remote?.showcase && typeof remote.showcase === 'object') {
        Object.assign(result.entries, remote.showcase);
      }
      if (remote?.showcaseAliases && typeof remote.showcaseAliases === 'object') {
        Object.assign(result.aliases, remote.showcaseAliases);
      }
      return result;
    })();
  }
  return showcaseManifestPromise;
}

function resolveModelUrl(baseUrl, entry) {
  if (!entry) return null;
  if (entry.url) return entry.url;
  if (entry.file && baseUrl) return `${baseUrl}/${entry.file.replace(/^\//, '')}`;
  return null;
}

export async function resolveBoss3DModel(bossId, modelIndex = 0) {
  if (bossId == null) return null;
  const manifest = await loadBoss3DManifest();
  const entry = manifest.entries[String(bossId)] || manifest.entries[Number(bossId)];
  if (!entry) return null;

  const rawModels = Array.isArray(entry.models) ? entry.models : [];
  const hasPrimaryInModels = rawModels.some(m => m.index === 0 || m.file === entry.file);
  const models = rawModels.length && !hasPrimaryInModels
    ? [
      {
        index: 0,
        name: entry.name,
        file: entry.file,
        sizeBytes: entry.sizeBytes,
        animations: entry.animations,
        splashClip: entry.splashClip,
        splashTime: entry.splashTime,
        height: entry.height,
        radius: entry.radius,
        yOffset: entry.yOffset,
      },
      ...rawModels,
    ]
    : rawModels;

  const requestedIndex = Number.isInteger(modelIndex) && modelIndex >= 0 ? modelIndex : 0;
  const sub = models[requestedIndex];
  const subUrl = sub ? resolveModelUrl(manifest.baseUrl, sub) : null;

  if (sub && subUrl) {
    return {
      ...entry,
      ...sub,
      id: Number(bossId),
      bossName: entry.name,
      name: sub.name || entry.name,
      models,
      activeModelIndex: requestedIndex,
      url: subUrl,
    };
  }

  const primaryUrl = resolveModelUrl(manifest.baseUrl, entry);
  if (!primaryUrl) return null;
  return {
    ...entry,
    id: Number(bossId),
    bossName: entry.name,
    models,
    activeModelIndex: 0,
    url: primaryUrl,
  };
}

export async function resolveShowcase3DModel(slug, modelIndex = 0) {
  if (!slug) return null;
  const manifest = await loadShowcase3DManifest();
  const key = String(slug).trim();
  const lower = key.toLowerCase();
  const resolvedSlug = manifest.entries[key]
    ? key
    : (manifest.entries[lower] ? lower : (manifest.aliases?.[lower] || lower));
  const entry = manifest.entries[resolvedSlug]
    || Object.entries(manifest.entries).find(([k]) => k.toLowerCase() === resolvedSlug)?.[1];
  if (!entry) return null;

  const models = Array.isArray(entry.models) ? entry.models : [];
  const requestedIndex = Number.isInteger(modelIndex) && modelIndex >= 0 ? modelIndex : 0;
  const sub = models[requestedIndex];
  const subUrl = sub ? resolveModelUrl(manifest.baseUrl, sub) : null;

  if (sub && subUrl) {
    return {
      ...entry,
      ...sub,
      slug: key,
      name: sub.name || entry.name,
      models,
      activeModelIndex: requestedIndex,
      url: subUrl,
    };
  }

  const primaryUrl = resolveModelUrl(manifest.baseUrl, entry);
  if (!primaryUrl) return null;
  return {
    ...entry,
    slug: key,
    models,
    activeModelIndex: 0,
    url: primaryUrl,
  };
}

export const LIGHTING_PRESETS = {
  gold: {
    label: 'Azeroth Gold',
    ambient: 0x40424c,
    ambientIntensity: 1.05,
    hemiSky: 0xf4f6fb,
    hemiGround: 0x22202b,
    hemiIntensity: 0.95,
    keyColor: 0xfffaf0,
    keyIntensity: 2.3,
    fillColor: 0xdbe6ff,
    fillIntensity: 0.95,
    rimColor: 0xffe2b0,
    rimIntensity: 0.85,
    pedestalColor: 0xefc98e,
  },
  frost: {
    label: 'Icecrown Frost',
    ambient: 0x383e4a,
    ambientIntensity: 1.0,
    hemiSky: 0xeef5fc,
    hemiGround: 0x1b2230,
    hemiIntensity: 0.9,
    keyColor: 0xf7fbff,
    keyIntensity: 2.25,
    fillColor: 0x9ad8f5,
    fillIntensity: 0.75,
    rimColor: 0x7dd3fc,
    rimIntensity: 1.15,
    pedestalColor: 0x38bdf8,
  },
  fel: {
    label: 'Fel Emerald',
    ambient: 0x38423d,
    ambientIntensity: 1.0,
    hemiSky: 0xf0faf3,
    hemiGround: 0x1b241f,
    hemiIntensity: 0.9,
    keyColor: 0xf7fff9,
    keyIntensity: 2.2,
    fillColor: 0x7ee0a0,
    fillIntensity: 0.7,
    rimColor: 0x4ade80,
    rimIntensity: 1.15,
    pedestalColor: 0x4ade80,
  },
  ember: {
    label: 'Firelands Ember',
    ambient: 0x443b38,
    ambientIntensity: 1.0,
    hemiSky: 0xfbf4ee,
    hemiGround: 0x251c19,
    hemiIntensity: 0.9,
    keyColor: 0xfffaf5,
    keyIntensity: 2.25,
    fillColor: 0xf5b182,
    fillIntensity: 0.75,
    rimColor: 0xfb923c,
    rimIntensity: 1.15,
    pedestalColor: 0xf97316,
  },
  void: {
    label: 'Void Amethyst',
    ambient: 0x3d3848,
    ambientIntensity: 1.0,
    hemiSky: 0xf5f1fc,
    hemiGround: 0x1f1a29,
    hemiIntensity: 0.9,
    keyColor: 0xfbf8ff,
    keyIntensity: 2.2,
    fillColor: 0xc4a4f5,
    fillIntensity: 0.75,
    rimColor: 0xc084fc,
    rimIntensity: 1.15,
    pedestalColor: 0xc084fc,
  },
};

export function defaultLightingForExpansion() {
  return 'gold';
}

function toRadians(val, fallback) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.abs(val) > Math.PI * 2 ? (val * Math.PI) / 180 : val;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function normalizeRGB(arr, fallbackHex, THREE) {
  if (Array.isArray(arr) && arr.length >= 3) {
    const r = Number(arr[0]);
    const g = Number(arr[1]);
    const b = Number(arr[2]);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      const scale = Math.max(r, g, b) > 1.01 ? 1 / 255 : 1;
      return [clamp(r * scale, 0, 1), clamp(g * scale, 0, 1), clamp(b * scale, 0, 1)];
    }
  }
  const c = new THREE.Color(fallbackHex || 0xf5b851);
  return [c.r, c.g, c.b];
}

function createSoftGlowSpriteTexture(THREE) {
  if (!THREE.CanvasTexture || typeof document === 'undefined') return null;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return null;
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.24)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// Lightweight GPU billboard particle system supporting live M2 bone-attached emitters
// and subtle atmospheric boss aura embers with separated RGB/Alpha additive blending.
function createBossParticleSystem(THREE, {
  model,
  normScale,
  normBox,
  normSize,
  normCenter,
  rawEmitters = [],
  hasAdditiveMaterials = false,
  preset,
  pixelRatio = 1,
}) {
  const validRaw = Array.isArray(rawEmitters) ? rawEmitters.slice(0, 24) : [];
  if (!validRaw.length && !hasAdditiveMaterials) return null;

  // Build lookup of skeleton bones and named nodes for bone_N / boneName attachment
  const boneByName = new Map();
  const boneByIndex = new Map();
  model.traverse(node => {
    if (node.name) {
      boneByName.set(node.name, node);
      boneByName.set(node.name.toLowerCase(), node);
      const m = /^bone_(\d+)$/i.exec(node.name);
      if (m) boneByIndex.set(Number(m[1]), node);
    }
    if (node.isSkinnedMesh && node.skeleton?.bones) {
      node.skeleton.bones.forEach((b, idx) => {
        if (!boneByIndex.has(idx)) boneByIndex.set(idx, b);
        if (b.name && !boneByName.has(b.name)) {
          boneByName.set(b.name, b);
          boneByName.set(b.name.toLowerCase(), b);
        }
      });
    }
  });

  const rimFallback = preset?.rimColor || 0xf5b851;
  const fillFallback = preset?.fillColor || 0x7aa2f7;

  const emitters = [];
  for (const desc of validRaw) {
    if (!desc || typeof desc !== 'object') continue;
    const boneIdx = typeof desc.boneIndex === 'number' ? desc.boneIndex : Number(desc.boneIndex);
    const boneNode = (Number.isInteger(boneIdx) && (boneByName.get(`bone_${boneIdx}`) || boneByIndex.get(boneIdx)))
      || (desc.boneName && (boneByName.get(desc.boneName) || boneByName.get(String(desc.boneName).toLowerCase())))
      || model;

    const rawPos = Array.isArray(desc.pos) && desc.pos.length >= 3 ? desc.pos : [0, 0, 0];
    const color = normalizeRGB(desc.color, rimFallback, THREE);
    const midColor = desc.midColor ? normalizeRGB(desc.midColor, fillFallback, THREE) : color;
    const lifespan = clamp(Number(desc.lifespan) || 1.25, 0.35, 3.2);
    const rate = clamp(Number(desc.rate) || 12, 2, 28);
    const rawSpeed = Number(desc.speed);
    const worldSpeed = Number.isFinite(rawSpeed)
      ? clamp(Math.abs(rawSpeed) * normScale, 0.14, 1.35)
      : 0.42;
    const rawScale = Number(desc.scale);
    const worldScale = Number.isFinite(rawScale)
      ? clamp(Math.abs(rawScale) * normScale, 0.05, 0.34)
      : 0.13;

    emitters.push({
      boneNode,
      localPos: new THREE.Vector3(Number(rawPos[0]) || 0, Number(rawPos[1]) || 0, Number(rawPos[2]) || 0),
      color,
      midColor,
      lifespan,
      rate,
      speed: worldSpeed,
      scale: worldScale,
      blendType: desc.blendType || 'add',
      accumulator: 0,
      isAura: false,
    });
  }

  // Synthesize subtle atmospheric boss aura embers/sparks when additive FX or M2 emitters exist
  if (hasAdditiveMaterials || emitters.length > 0) {
    const rimRgb = normalizeRGB(null, rimFallback, THREE);
    const fillRgb = normalizeRGB(null, fillFallback, THREE);
    const spreadX = Math.max(0.35, normSize.x * 0.44);
    const spreadZ = Math.max(0.35, normSize.z * 0.44);
    const baseY = normBox.min.y + normSize.y * 0.16;
    const spanY = Math.max(0.4, normSize.y * 0.72);
    emitters.push({
      boneNode: null,
      localPos: new THREE.Vector3(normCenter.x, baseY, normCenter.z),
      spread: [spreadX, spanY, spreadZ],
      color: rimRgb,
      midColor: fillRgb,
      lifespan: 2.2,
      rate: emitters.length > 0 ? 7 : 13,
      speed: 0.36,
      scale: 0.095,
      blendType: 'add',
      accumulator: 0,
      isAura: true,
    });
  }

  const MAX_PARTICLES = Math.min(360, Math.max(96, emitters.length * 42));
  const positions = new Float32Array(MAX_PARTICLES * 3);
  const colors = new Float32Array(MAX_PARTICLES * 3);
  const sizes = new Float32Array(MAX_PARTICLES);
  const alphas = new Float32Array(MAX_PARTICLES);

  const pool = new Array(MAX_PARTICLES);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    pool[i] = {
      active: false,
      age: 0,
      life: 1,
      px: 0, py: 0, pz: 0,
      vx: 0, vy: 0, vz: 0,
      r0: 1, g0: 0.85, b0: 0.5,
      r1: 1, g1: 0.6, b1: 0.2,
      baseSize: 0.1,
      swayPhase: Math.random() * Math.PI * 2,
      isAura: false,
    };
  }

  // Access BufferGeometry & BufferAttribute even in tree-shaken vendor bundles
  const BufferGeometryCtor = THREE.BufferGeometry || Object.getPrototypeOf(THREE.CircleGeometry);
  const probeGeom = new THREE.CircleGeometry(0.1, 3);
  const BufferAttributeCtor = THREE.BufferAttribute || probeGeom.attributes.position.constructor;
  probeGeom.dispose();

  const geometry = new BufferGeometryCtor();
  const posAttr = new BufferAttributeCtor(positions, 3);
  const colAttr = new BufferAttributeCtor(colors, 3);
  const sizeAttr = new BufferAttributeCtor(sizes, 1);
  const alphaAttr = new BufferAttributeCtor(alphas, 1);
  geometry.setAttribute('position', posAttr);
  geometry.setAttribute('aColor', colAttr);
  geometry.setAttribute('aSize', sizeAttr);
  geometry.setAttribute('aAlpha', alphaAttr);

  const spriteTexture = createSoftGlowSpriteTexture(THREE);
  const uniforms = {
    uPixelRatio: { value: pixelRatio },
  };
  if (spriteTexture) {
    uniforms.uSprite = { value: spriteTexture };
  }

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = aColor;
        vAlpha = aAlpha;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(-mvPosition.z, 0.25);
        gl_PointSize = aAlpha > 0.002 ? clamp((aSize * uPixelRatio * 290.0) / dist, 1.5, 84.0) : 0.0;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: spriteTexture
      ? `
        uniform sampler2D uSprite;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.002) discard;
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          float alpha = tex.a * vAlpha;
          if (alpha < 0.004) discard;
          vec3 col = vColor * (0.85 + tex.a * 0.55);
          gl_FragColor = vec4(col, alpha);
        }
      `
      : `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.002) discard;
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;
          float core = exp(-d * d * 5.0);
          float halo = pow(max(0.0, 1.0 - d), 2.1) * 0.52;
          float mask = clamp(core + halo, 0.0, 1.0);
          float alpha = mask * vAlpha;
          if (alpha < 0.004) discard;
          vec3 col = vColor * (0.85 + core * 0.65);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });

  const Object3DCtor = THREE.Object3D || Object.getPrototypeOf(THREE.Group);
  const points = THREE.Points
    ? new THREE.Points(geometry, material)
    : Object.assign(new Object3DCtor(), {
      isPoints: true,
      type: 'Points',
      geometry,
      material,
    });
  points.name = 'wowcosmos_m2_particles';
  points.frustumCulled = false;
  points.renderOrder = 10;

  let nextSlot = 0;
  const tmpVec = new THREE.Vector3();

  function spawnFromEmitter(em) {
    let slot = null;
    for (let k = 0; k < MAX_PARTICLES; k++) {
      const idx = (nextSlot + k) % MAX_PARTICLES;
      if (!pool[idx].active) {
        slot = pool[idx];
        nextSlot = (idx + 1) % MAX_PARTICLES;
        break;
      }
    }
    if (!slot) {
      slot = pool[nextSlot];
      nextSlot = (nextSlot + 1) % MAX_PARTICLES;
    }

    if (em.isAura) {
      const theta = Math.random() * Math.PI * 2;
      const rad = 0.45 + Math.random() * 0.65;
      slot.px = em.localPos.x + Math.cos(theta) * em.spread[0] * rad;
      slot.py = em.localPos.y + Math.random() * em.spread[1];
      slot.pz = em.localPos.z + Math.sin(theta) * em.spread[2] * rad;
      slot.vx = (Math.random() - 0.5) * 0.14;
      slot.vy = em.speed * (0.65 + Math.random() * 0.7);
      slot.vz = (Math.random() - 0.5) * 0.14;
    } else {
      tmpVec.copy(em.localPos);
      if (em.boneNode?.matrixWorld) {
        tmpVec.applyMatrix4(em.boneNode.matrixWorld);
      }
      const jitter = em.scale * 0.45;
      slot.px = tmpVec.x + (Math.random() - 0.5) * jitter;
      slot.py = tmpVec.y + (Math.random() - 0.5) * jitter;
      slot.pz = tmpVec.z + (Math.random() - 0.5) * jitter;
      const dirTheta = Math.random() * Math.PI * 2;
      const horiz = em.speed * (0.18 + Math.random() * 0.32);
      slot.vx = Math.cos(dirTheta) * horiz;
      slot.vy = em.speed * (0.55 + Math.random() * 0.65);
      slot.vz = Math.sin(dirTheta) * horiz;
    }

    slot.active = true;
    slot.age = 0;
    slot.life = em.lifespan * (0.72 + Math.random() * 0.56);
    slot.r0 = em.color[0];
    slot.g0 = em.color[1];
    slot.b0 = em.color[2];
    slot.r1 = em.midColor[0];
    slot.g1 = em.midColor[1];
    slot.b1 = em.midColor[2];
    slot.baseSize = em.scale * (0.72 + Math.random() * 0.58);
    slot.swayPhase = Math.random() * Math.PI * 2;
    slot.isAura = em.isAura;
  }

  function update(dt) {
    const step = Math.min(Math.max(dt, 0), 0.06);
    for (const em of emitters) {
      em.accumulator += em.rate * step;
      const count = Math.min(6, Math.floor(em.accumulator));
      if (count > 0) {
        em.accumulator -= count;
        for (let i = 0; i < count; i++) spawnFromEmitter(em);
      }
    }

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = pool[i];
      if (!p.active) {
        alphas[i] = 0;
        sizes[i] = 0;
        continue;
      }
      p.age += step;
      if (p.age >= p.life) {
        p.active = false;
        alphas[i] = 0;
        sizes[i] = 0;
        continue;
      }

      const t = p.age / p.life;
      const sway = Math.sin(p.age * 3.1 + p.swayPhase) * 0.08 * step;
      p.px += p.vx * step + sway;
      p.py += p.vy * step;
      p.pz += p.vz * step - sway * 0.6;
      const drag = Math.max(0, 1 - 0.55 * step);
      p.vx *= drag;
      p.vz *= drag;

      const fadeIn = Math.min(1, t * 5.0);
      const fadeOut = Math.pow(1 - t, 1.55);
      const peakAlpha = p.isAura ? 0.52 : 0.78;
      alphas[i] = fadeIn * fadeOut * peakAlpha;
      sizes[i] = p.baseSize * (0.7 + Math.sin(t * Math.PI) * 0.55);

      const i3 = i * 3;
      positions[i3] = p.px;
      positions[i3 + 1] = p.py;
      positions[i3 + 2] = p.pz;
      colors[i3] = p.r0 + (p.r1 - p.r0) * t;
      colors[i3 + 1] = p.g0 + (p.g1 - p.g0) * t;
      colors[i3 + 2] = p.b0 + (p.b1 - p.b0) * t;
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  }

  function setAuraColor(rimHex, fillHex) {
    const rimRgb = normalizeRGB(null, rimHex, THREE);
    const fillRgb = normalizeRGB(null, fillHex, THREE);
    for (const em of emitters) {
      if (em.isAura) {
        em.color = rimRgb;
        em.midColor = fillRgb;
      }
    }
  }

  function setPixelRatio(pr) {
    uniforms.uPixelRatio.value = pr;
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
    spriteTexture?.dispose?.();
  }

  // Pre-warm so particles glow immediately on frame 1 (including Borderlands Splash Freeze Pose)
  for (let s = 0; s < 16; s++) {
    update(0.05);
  }

  return {
    points,
    emitterCount: emitters.length,
    m2EmitterCount: validRaw.length,
    update,
    setAuraColor,
    setPixelRatio,
    dispose,
  };
}

function createOutlineMaterial(THREE, thickness = 0.018, { map = null, alphaTest = 0 } = {}) {
  const useAlphaMask = Boolean(map && alphaTest > 0);
  const uniforms = {
    uThickness: { value: thickness },
    uColor: { value: new THREE.Color(0x09070f) },
    uOpacity: { value: 0.92 },
  };
  if (useAlphaMask) {
    uniforms.uMap = { value: map };
    uniforms.uAlphaCutoff = { value: Math.max(0.55, alphaTest) };
  }
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      uniform float uThickness;
      ${useAlphaMask ? 'varying vec2 vUv;' : ''}
      void main() {
        ${useAlphaMask ? 'vUv = uv;' : ''}
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec3 outlinePos = transformed + normalize(objectNormal) * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(outlinePos, 1.0);
      }
    `,
    fragmentShader: useAlphaMask
      ? `
        uniform sampler2D uMap;
        uniform float uAlphaCutoff;
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          if (texture2D(uMap, vUv).a < uAlphaCutoff) discard;
          gl_FragColor = vec4(uColor, uOpacity);
        }
      `
      : `
        uniform vec3 uColor;
        uniform float uOpacity;
        void main() {
          gl_FragColor = vec4(uColor, uOpacity);
        }
      `,
    side: THREE.BackSide,
    transparent: false,
    depthWrite: true,
  });
}

function isOutlineSkippedMaterial(mat, node, normalBlending) {
  if (!mat) return true;
  if (mat.transparent === true) return true;
  if (mat.blending !== undefined && mat.blending !== normalBlending) return true;
  if (mat.userData?.m2Blend === 'add' || node?.userData?.m2Blend === 'add') return true;
  if (typeof mat.opacity === 'number' && mat.opacity < 0.98) return true;
  if (mat.depthWrite === false) return true;
  return false;
}

function computeSkinnedBounds(root, THREE) {
  root.updateMatrixWorld(true);
  const fullBox = new THREE.Box3();
  const solidBox = new THREE.Box3();
  const v = new THREE.Vector3();

  root.traverse(node => {
    if (!node.isMesh || !node.visible || node.userData?._isOutline) return;
    const geom = node.geometry;
    const pos = geom?.attributes?.position;
    if (!pos || pos.count === 0) return;

    const mats = Array.isArray(node.material) ? node.material : [node.material];
    const isFxOnly = mats.length > 0 && mats.every(m =>
      !m
      || m.userData?.m2Blend === 'add'
      || node.userData?.m2Blend === 'add'
      || (m.transparent && m.depthWrite === false),
    );

    if (node.isSkinnedMesh && node.skeleton) {
      node.skeleton.update();
    }
    const useSkinned = Boolean(node.isSkinnedMesh && typeof node.getVertexPosition === 'function');
    const idx = geom.index;
    const count = idx && idx.count > 0 ? idx.count : pos.count;
    const stride = Math.max(1, Math.floor(count / 2500));

    for (let i = 0; i < count; i += stride) {
      const vi = idx && idx.count > 0 ? idx.getX(i) : i;
      if (useSkinned) node.getVertexPosition(vi, v);
      else v.fromBufferAttribute(pos, vi);
      v.applyMatrix4(node.matrixWorld);
      if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z)) continue;
      fullBox.expandByPoint(v);
      if (!isFxOnly) solidBox.expandByPoint(v);
    }
  });

  if (!solidBox.isEmpty()) return solidBox;
  if (!fullBox.isEmpty()) return fullBox;
  return new THREE.Box3().setFromObject(root);
}

// Procedural 3D frustum/bevel cylinder side-wall using exported BufferGeometry (zero extra bundle weight).
function createBeveledSkirtGeometry(THREE, topRadius, bottomRadius, topY, bottomY, segments = 64) {
  const BufferGeometryCtor = THREE.BufferGeometry || Object.getPrototypeOf(THREE.CircleGeometry);
  const probeGeom = new THREE.CircleGeometry(0.1, 3);
  const BufferAttributeCtor = THREE.BufferAttribute || probeGeom.attributes.position.constructor;
  probeGeom.dispose();

  const vertCount = (segments + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  const dr = bottomRadius - topRadius;
  const dy = topY - bottomY;
  const slopeLen = Math.hypot(dr, dy) || 1;
  const ny = dr / slopeLen;
  const nr = dy / slopeLen;

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const theta = u * Math.PI * 2;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);

    const topIdx = i * 2;
    positions[topIdx * 3] = cos * topRadius;
    positions[topIdx * 3 + 1] = topY;
    positions[topIdx * 3 + 2] = sin * topRadius;
    normals[topIdx * 3] = cos * nr;
    normals[topIdx * 3 + 1] = ny;
    normals[topIdx * 3 + 2] = sin * nr;
    uvs[topIdx * 2] = u * 8;
    uvs[topIdx * 2 + 1] = 1;

    const botIdx = topIdx + 1;
    positions[botIdx * 3] = cos * bottomRadius;
    positions[botIdx * 3 + 1] = bottomY;
    positions[botIdx * 3 + 2] = sin * bottomRadius;
    normals[botIdx * 3] = cos * nr;
    normals[botIdx * 3 + 1] = ny;
    normals[botIdx * 3 + 2] = sin * nr;
    uvs[botIdx * 2] = u * 8;
    uvs[botIdx * 2 + 1] = 0;

    if (i < segments) {
      const a = topIdx;
      const b = botIdx;
      const c = topIdx + 2;
      const d = botIdx + 2;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geom = new BufferGeometryCtor();
  geom.setAttribute('position', new BufferAttributeCtor(positions, 3));
  geom.setAttribute('normal', new BufferAttributeCtor(normals, 3));
  geom.setAttribute('uv', new BufferAttributeCtor(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

// Draws an angular Warcraft/Titan glyph centered at (0, 0) in a ±size box.
function strokeTitanRune(ctx, variant, size) {
  const s = size;
  ctx.beginPath();
  switch (variant % 8) {
    case 0: // Diamond eye
      ctx.moveTo(0, -s); ctx.lineTo(s * 0.72, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.72, 0); ctx.closePath();
      ctx.moveTo(0, -s * 0.48); ctx.lineTo(0, s * 0.48);
      break;
    case 1: // Twin chevron spear
      ctx.moveTo(0, -s); ctx.lineTo(0, s);
      ctx.moveTo(-s * 0.68, -s * 0.25); ctx.lineTo(0, -s * 0.9); ctx.lineTo(s * 0.68, -s * 0.25);
      ctx.moveTo(-s * 0.52, s * 0.42); ctx.lineTo(0, -s * 0.12); ctx.lineTo(s * 0.52, s * 0.42);
      break;
    case 2: // Titan hourglass
      ctx.moveTo(-s * 0.65, -s * 0.85); ctx.lineTo(s * 0.65, -s * 0.85);
      ctx.lineTo(-s * 0.65, s * 0.85); ctx.lineTo(s * 0.65, s * 0.85); ctx.closePath();
      ctx.moveTo(-s * 0.45, 0); ctx.lineTo(s * 0.45, 0);
      break;
    case 3: // Runic trident
      ctx.moveTo(0, -s); ctx.lineTo(0, s);
      ctx.moveTo(-s * 0.65, -s * 0.65); ctx.lineTo(-s * 0.65, 0); ctx.lineTo(s * 0.65, 0); ctx.lineTo(s * 0.65, -s * 0.65);
      ctx.moveTo(-s * 0.42, s * 0.62); ctx.lineTo(s * 0.42, s * 0.62);
      break;
    case 4: // Hexagonal seal
      ctx.moveTo(0, -s * 0.92); ctx.lineTo(s * 0.7, -s * 0.42); ctx.lineTo(s * 0.7, s * 0.42);
      ctx.lineTo(0, s * 0.92); ctx.lineTo(-s * 0.7, s * 0.42); ctx.lineTo(-s * 0.7, -s * 0.42); ctx.closePath();
      ctx.moveTo(-s * 0.36, -s * 0.2); ctx.lineTo(s * 0.36, s * 0.2);
      break;
    case 5: // Arcane branch
      ctx.moveTo(-s * 0.5, -s * 0.92); ctx.lineTo(-s * 0.5, s * 0.92);
      ctx.moveTo(-s * 0.5, -s * 0.5); ctx.lineTo(s * 0.62, -s * 0.85);
      ctx.moveTo(-s * 0.5, 0.0); ctx.lineTo(s * 0.62, -s * 0.25);
      ctx.moveTo(-s * 0.5, s * 0.38); ctx.lineTo(s * 0.52, s * 0.82);
      break;
    case 6: // Astral compass
      ctx.moveTo(0, -s); ctx.lineTo(0, s);
      ctx.moveTo(-s * 0.75, 0); ctx.lineTo(s * 0.75, 0);
      ctx.moveTo(-s * 0.46, -s * 0.46); ctx.lineTo(s * 0.46, s * 0.46);
      ctx.moveTo(s * 0.46, -s * 0.46); ctx.lineTo(-s * 0.46, s * 0.46);
      break;
    default: // Split obelisk
      ctx.moveTo(-s * 0.45, -s * 0.9); ctx.lineTo(s * 0.45, -s * 0.9);
      ctx.moveTo(0, -s * 0.9); ctx.lineTo(0, -s * 0.15);
      ctx.moveTo(-s * 0.68, s * 0.2); ctx.lineTo(0, -s * 0.15); ctx.lineTo(s * 0.68, s * 0.2);
      ctx.moveTo(-s * 0.45, s * 0.88); ctx.lineTo(0, s * 0.35); ctx.lineTo(s * 0.45, s * 0.88);
      break;
  }
  ctx.stroke();
}

function createSanctuaryDaisTextures(THREE) {
  if (!THREE.CanvasTexture || typeof document === 'undefined') return { stoneTex: null, runeTex: null };

  const size = 1024;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const maxR = size * 0.492;

  // Deterministic PRNG for chiseled stone grain
  let seed = 0x51a7c9e3;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  // 1) Stone & antique-bronze inlaid dais surface texture
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = size;
  stoneCanvas.height = size;
  const ctx = stoneCanvas.getContext?.('2d');
  if (!ctx) return { stoneTex: null, runeTex: null };

  // Base obsidian-slate stone disc
  const baseGrad = ctx.createRadialGradient(cx, cy, 24, cx, cy, maxR);
  baseGrad.addColorStop(0.0, '#2e2d3b');
  baseGrad.addColorStop(0.38, '#242432');
  baseGrad.addColorStop(0.76, '#1c1d28');
  baseGrad.addColorStop(0.94, '#14151e');
  baseGrad.addColorStop(1.0, '#0e0f17');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Radial flagstone blocks with subtle tonal variation & beveled mortar seams
  const ringRadii = [0.22, 0.44, 0.66, 0.85, 0.93];
  const spokeCounts = [8, 12, 16, 16];
  for (let rIdx = 0; rIdx < spokeCounts.length; rIdx++) {
    const r0 = ringRadii[rIdx] * maxR;
    const r1 = ringRadii[rIdx + 1] * maxR;
    const spokes = spokeCounts[rIdx];
    const phase = (rIdx % 2) * (Math.PI / spokes);
    for (let s = 0; s < spokes; s++) {
      const a0 = phase + (s / spokes) * Math.PI * 2;
      const a1 = phase + ((s + 1) / spokes) * Math.PI * 2;
      const shade = Math.round((rand() - 0.5) * 14);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r1, a0, a1);
      ctx.arc(cx, cy, r0, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = shade >= 0
        ? `rgba(210, 218, 245, ${0.014 + shade * 0.0022})`
        : `rgba(8, 9, 16, ${0.05 + (-shade) * 0.004})`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(7, 8, 14, 0.72)';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(195, 206, 238, 0.08)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Fine chiseled stone speckle grain
  for (let i = 0; i < 6500; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * maxR * 0.94;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    const sz = 1 + rand() * 2.2;
    const light = rand() > 0.5;
    ctx.fillStyle = light
      ? `rgba(215, 222, 242, ${0.025 + rand() * 0.035})`
      : `rgba(6, 7, 12, ${0.06 + rand() * 0.09})`;
    ctx.fillRect(x, y, sz, sz);
  }

  // Carved inner medallion & antique-gold/bronze inlaid border rings
  const drawMetallicRing = (radiusRatio, width, outerCol, innerCol) => {
    const r = radiusRatio * maxR;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(6, 7, 12, 0.85)';
    ctx.lineWidth = width + 5;
    ctx.stroke();

    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0.0, outerCol);
    grad.addColorStop(0.32, innerCol);
    grad.addColorStop(0.55, '#8c6936');
    grad.addColorStop(0.8, innerCol);
    grad.addColorStop(1.0, outerCol);
    ctx.strokeStyle = grad;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.restore();
  };

  drawMetallicRing(0.955, 24, '#7d5f32', '#d7b06b');
  drawMetallicRing(0.912, 5, '#6d5027', '#c79f59');
  drawMetallicRing(0.848, 7, '#6f532a', '#d2ab64');
  drawMetallicRing(0.658, 6, '#5c4524', '#b8914f');
  drawMetallicRing(0.44, 4, '#4e3c22', '#9d7c45');
  drawMetallicRing(0.22, 3.5, '#544024', '#a88449');

  // Subtle geometric Titan compass lines in the bronze inlay
  ctx.save();
  ctx.strokeStyle = 'rgba(206, 168, 102, 0.24)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rStart = (i % 2 === 0 ? 0.22 : 0.44) * maxR;
    const rEnd = 0.848 * maxR;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rStart, cy + Math.sin(a) * rStart);
    ctx.lineTo(cx + Math.cos(a) * rEnd, cy + Math.sin(a) * rEnd);
    ctx.stroke();
  }
  ctx.restore();

  // Embossed bronze rivets & 8 cardinal compass notches along the outer bronze rim
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const isCardinal = i % 3 === 0;
    const rr = 0.955 * maxR;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    if (isCardinal) {
      // Warcraft compass diamond bracket
      ctx.fillStyle = '#302313';
      ctx.beginPath();
      ctx.moveTo(15, 0); ctx.lineTo(0, 11); ctx.lineTo(-15, 0); ctx.lineTo(0, -11); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e7c686';
      ctx.beginPath();
      ctx.moveTo(11, 0); ctx.lineTo(0, 7.5); ctx.lineTo(-11, 0); ctx.lineTo(0, -7.5); ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#2b2012';
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d4ae68';
      ctx.beginPath();
      ctx.arc(-1, -1, 4.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Engraved recessed rune channel & dark carved glyph grooves
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2;
    const rr = 0.752 * maxR;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    ctx.rotate(a + Math.PI / 2);
    ctx.strokeStyle = 'rgba(8, 9, 15, 0.85)';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    strokeTitanRune(ctx, i, 22);
    ctx.strokeStyle = 'rgba(218, 184, 118, 0.42)';
    ctx.lineWidth = 2.0;
    strokeTitanRune(ctx, i, 22);
    ctx.restore();
  }
  ctx.restore();

  // Soft grounded ambient occlusion shadow right in the center beneath the character's feet
  const aoGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, maxR * 0.52);
  aoGrad.addColorStop(0.0, 'rgba(4, 5, 10, 0.66)');
  aoGrad.addColorStop(0.36, 'rgba(5, 6, 12, 0.42)');
  aoGrad.addColorStop(0.72, 'rgba(6, 7, 14, 0.14)');
  aoGrad.addColorStop(1.0, 'rgba(6, 7, 14, 0.0)');
  ctx.fillStyle = aoGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.52, 0, Math.PI * 2);
  ctx.fill();

  const stoneTex = new THREE.CanvasTexture(stoneCanvas);
  stoneTex.colorSpace = THREE.SRGBColorSpace;
  stoneTex.anisotropy = 4;
  stoneTex.needsUpdate = true;

  // 2) Tinted glowing Titan rune overlay texture (drawn in crisp white so material.color tints per preset)
  const runeCanvas = document.createElement('canvas');
  runeCanvas.width = size;
  runeCanvas.height = size;
  const rctx = runeCanvas.getContext?.('2d');
  if (!rctx) return { stoneTex, runeTex: null };

  // Delicate luminous arcane perimeter rings
  rctx.save();
  rctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  rctx.lineWidth = 2.2;
  rctx.beginPath();
  rctx.arc(cx, cy, 0.848 * maxR, 0, Math.PI * 2);
  rctx.stroke();

  rctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  rctx.lineWidth = 1.8;
  rctx.beginPath();
  rctx.arc(cx, cy, 0.658 * maxR, 0, Math.PI * 2);
  rctx.stroke();

  rctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  rctx.lineWidth = 1.5;
  rctx.beginPath();
  rctx.arc(cx, cy, 0.44 * maxR, 0, Math.PI * 2);
  rctx.stroke();

  // Glowing Titan glyphs with soft radial aura
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2;
    const rr = 0.752 * maxR;
    const gx = cx + Math.cos(a) * rr;
    const gy = cy + Math.sin(a) * rr;

    const glow = rctx.createRadialGradient(gx, gy, 2, gx, gy, 34);
    glow.addColorStop(0.0, 'rgba(255, 255, 255, 0.32)');
    glow.addColorStop(0.5, 'rgba(255, 255, 255, 0.10)');
    glow.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    rctx.fillStyle = glow;
    rctx.beginPath();
    rctx.arc(gx, gy, 34, 0, Math.PI * 2);
    rctx.fill();

    rctx.save();
    rctx.translate(gx, gy);
    rctx.rotate(a + Math.PI / 2);
    rctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    rctx.lineWidth = 2.8;
    rctx.lineCap = 'round';
    rctx.lineJoin = 'round';
    strokeTitanRune(rctx, i, 22);
    rctx.restore();
  }

  // Subtle glowing cardinal pips on the outer compass markers
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = 0.955 * maxR;
    const gx = cx + Math.cos(a) * rr;
    const gy = cy + Math.sin(a) * rr;
    const pip = rctx.createRadialGradient(gx, gy, 1, gx, gy, 14);
    pip.addColorStop(0.0, 'rgba(255, 255, 255, 0.9)');
    pip.addColorStop(0.45, 'rgba(255, 255, 255, 0.25)');
    pip.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    rctx.fillStyle = pip;
    rctx.beginPath();
    rctx.arc(gx, gy, 14, 0, Math.PI * 2);
    rctx.fill();
  }
  rctx.restore();

  const runeTex = new THREE.CanvasTexture(runeCanvas);
  runeTex.colorSpace = THREE.SRGBColorSpace;
  runeTex.anisotropy = 4;
  runeTex.needsUpdate = true;

  return { stoneTex, runeTex };
}

function createSanctuaryPedestal(THREE, initialColor = 0xefc98e) {
  const group = new THREE.Group();
  group.name = 'wowcosmos_sanctuary_pedestal';
  const disposables = { geometries: [], materials: [], textures: [] };

  const { stoneTex, runeTex } = createSanctuaryDaisTextures(THREE);
  if (stoneTex) disposables.textures.push(stoneTex);
  if (runeTex) disposables.textures.push(runeTex);

  // Top carved stone & inlaid bronze dais surface (flush at y = 0)
  const topDiscGeom = new THREE.CircleGeometry(1.24, 72);
  const topDiscMat = stoneTex
    ? new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.74,
      metalness: 0.24,
    })
    : new THREE.MeshStandardMaterial({
      color: 0x20202e,
      roughness: 0.78,
      metalness: 0.2,
    });
  const topDisc = new THREE.Mesh(topDiscGeom, topDiscMat);
  topDisc.rotation.x = -Math.PI / 2;
  topDisc.position.y = -0.001;
  group.add(topDisc);
  disposables.geometries.push(topDiscGeom);
  disposables.materials.push(topDiscMat);

  // Tier 1 beveled obsidian-slate stone skirt
  const upperSkirtGeom = createBeveledSkirtGeometry(THREE, 1.24, 1.32, -0.001, -0.105, 64);
  const upperSkirtMat = new THREE.MeshStandardMaterial({
    color: 0x1e202c,
    roughness: 0.76,
    metalness: 0.22,
  });
  const upperSkirt = new THREE.Mesh(upperSkirtGeom, upperSkirtMat);
  group.add(upperSkirt);
  disposables.geometries.push(upperSkirtGeom);
  disposables.materials.push(upperSkirtMat);

  // Antique-gold/bronze chamfered collar rim around the upper lip
  const bronzeRimGeom = createBeveledSkirtGeometry(THREE, 1.245, 1.262, 0.002, -0.022, 64);
  const bronzeRimMat = new THREE.MeshStandardMaterial({
    color: 0xb99252,
    roughness: 0.42,
    metalness: 0.68,
  });
  const bronzeRim = new THREE.Mesh(bronzeRimGeom, bronzeRimMat);
  group.add(bronzeRim);
  disposables.geometries.push(bronzeRimGeom);
  disposables.materials.push(bronzeRimMat);

  // Tier 2 lower stepped stone foundation ledge + beveled base
  const stepLedgeGeom = new THREE.RingGeometry(1.31, 1.40, 64);
  const stepLedgeMat = new THREE.MeshStandardMaterial({
    color: 0x181924,
    roughness: 0.82,
    metalness: 0.18,
  });
  const stepLedge = new THREE.Mesh(stepLedgeGeom, stepLedgeMat);
  stepLedge.rotation.x = -Math.PI / 2;
  stepLedge.position.y = -0.104;
  group.add(stepLedge);
  disposables.geometries.push(stepLedgeGeom);
  disposables.materials.push(stepLedgeMat);

  const lowerSkirtGeom = createBeveledSkirtGeometry(THREE, 1.40, 1.48, -0.104, -0.185, 64);
  const lowerSkirtMat = new THREE.MeshStandardMaterial({
    color: 0x14151f,
    roughness: 0.84,
    metalness: 0.16,
  });
  const lowerSkirt = new THREE.Mesh(lowerSkirtGeom, lowerSkirtMat);
  group.add(lowerSkirt);
  disposables.geometries.push(lowerSkirtGeom);
  disposables.materials.push(lowerSkirtMat);

  // Thin bronze trim accent on the lower tier step
  const lowerTrimGeom = new THREE.RingGeometry(1.375, 1.402, 64);
  const lowerTrimMat = new THREE.MeshStandardMaterial({
    color: 0x997740,
    roughness: 0.46,
    metalness: 0.62,
  });
  const lowerTrim = new THREE.Mesh(lowerTrimGeom, lowerTrimMat);
  lowerTrim.rotation.x = -Math.PI / 2;
  lowerTrim.position.y = -0.102;
  group.add(lowerTrim);
  disposables.geometries.push(lowerTrimGeom);
  disposables.materials.push(lowerTrimMat);

  // Glowing Titan rune overlay on the top face (dynamically tinted by active lighting preset)
  const runeGlowMats = [];
  if (runeTex) {
    const runeDiscGeom = new THREE.CircleGeometry(1.235, 72);
    const runeDiscMat = new THREE.MeshBasicMaterial({
      map: runeTex,
      color: initialColor,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    });
    const runeDisc = new THREE.Mesh(runeDiscGeom, runeDiscMat);
    runeDisc.rotation.x = -Math.PI / 2;
    runeDisc.position.y = 0.0025;
    group.add(runeDisc);
    disposables.geometries.push(runeDiscGeom);
    disposables.materials.push(runeDiscMat);
    runeGlowMats.push(runeDiscMat);
  }

  // Subtle hovering concentric arcane rune halo floating slightly above the stone rim
  const haloGroup = new THREE.Group();
  haloGroup.position.y = 0.026;
  const outerHaloGeom = new THREE.RingGeometry(1.19, 1.225, 72);
  const outerHaloMat = new THREE.MeshBasicMaterial({
    color: initialColor,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const outerHalo = new THREE.Mesh(outerHaloGeom, outerHaloMat);
  outerHalo.rotation.x = -Math.PI / 2;
  haloGroup.add(outerHalo);
  disposables.geometries.push(outerHaloGeom);
  disposables.materials.push(outerHaloMat);
  runeGlowMats.push(outerHaloMat);

  const innerHaloGeom = new THREE.RingGeometry(0.84, 0.858, 64);
  const innerHaloMat = new THREE.MeshBasicMaterial({
    color: initialColor,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const innerHalo = new THREE.Mesh(innerHaloGeom, innerHaloMat);
  innerHalo.rotation.x = -Math.PI / 2;
  innerHalo.position.y = -0.012;
  haloGroup.add(innerHalo);
  disposables.geometries.push(innerHaloGeom);
  disposables.materials.push(innerHaloMat);
  runeGlowMats.push(innerHaloMat);

  group.add(haloGroup);

  function setAccentColor(hex) {
    for (const mat of runeGlowMats) {
      mat.color.setHex(hex);
    }
  }

  function update(dt) {
    haloGroup.rotation.y += dt * 0.14;
  }

  function dispose() {
    for (const g of disposables.geometries) g.dispose();
    for (const m of disposables.materials) m.dispose();
    for (const t of disposables.textures) t.dispose();
  }

  return { group, setAccentColor, update, dispose };
}

function applyRimShader(mat, THREE, rimHex) {
  if (!mat || mat.userData._wowRimInjected || !(mat instanceof THREE.MeshStandardMaterial)) return;
  mat.userData._wowRimInjected = true;
  const uniforms = {
    uRimStrength: { value: 0.0 },
    uRimColor: { value: new THREE.Color(rimHex || 0xf5c14a) },
    uCelStrength: { value: 0.0 },
  };
  mat.userData._wowRimUniforms = uniforms;
  mat.onBeforeCompile = shader => {
    shader.uniforms.uRimStrength = uniforms.uRimStrength;
    shader.uniforms.uRimColor = uniforms.uRimColor;
    shader.uniforms.uCelStrength = uniforms.uCelStrength;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uRimStrength;
        uniform vec3 uRimColor;
        uniform float uCelStrength;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `if (uCelStrength > 0.01) {
          float lum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
          float stepped = floor(lum * 4.5 + 0.35) / 4.5;
          float boost = lum > 0.001 ? mix(1.0, clamp(stepped / lum, 0.72, 1.32), uCelStrength * 0.42) : 1.0;
          gl_FragColor.rgb *= boost;
        }
        if (uRimStrength > 0.01) {
          vec3 nrm = normalize(vNormal);
          vec3 viewDir = normalize(vViewPosition);
          float fresnel = pow(1.0 - clamp(abs(dot(nrm, viewDir)), 0.0, 1.0), 2.4);
          gl_FragColor.rgb += uRimColor * fresnel * uRimStrength * gl_FragColor.a;
        }
        #include <dithering_fragment>`,
      );
  };
  mat.needsUpdate = true;
}

function findMatchingClip(clips, preferredNames) {
  if (!clips?.length) return null;
  for (const name of preferredNames) {
    if (!name) continue;
    const low = String(name).toLowerCase();
    const exact = clips.find(c => c.name.toLowerCase() === low);
    if (exact) return exact;
    const partial = clips.find(c => c.name.toLowerCase().includes(low));
    if (partial) return partial;
  }
  return null;
}

function pickPreferredClip(clips, preferredNames) {
  if (!clips?.length) return null;
  return findMatchingClip(clips, preferredNames) || clips[0];
}

export async function createBoss3DStage(container, options = {}) {
  const THREE = await load3DEngine();
  const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 250);
  camera.position.set(0, 1.4, 4.2);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    throw new Error(`WebGL unavailable: ${error?.message || error}`);
  }
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const canvas = renderer.domElement;
  canvas.className = 'boss-3d-canvas';
  container.innerHTML = '';
  container.appendChild(canvas);

  const controls = new THREE.OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.enablePan = true;
  controls.minDistance = 0.8;
  controls.maxDistance = 14;
  controls.maxPolarAngle = Math.PI * 0.92;
  controls.autoRotate = Boolean(options.turntable) && !reducedMotion;
  controls.autoRotateSpeed = 1.35;

  // Neutral studio lighting rig (defaults to Azeroth Gold neutral white key)
  const initialPreset = LIGHTING_PRESETS[options.lighting] || LIGHTING_PRESETS.gold;
  const ambient = new THREE.AmbientLight(initialPreset.ambient, initialPreset.ambientIntensity);
  const hemi = new THREE.HemisphereLight(initialPreset.hemiSky, initialPreset.hemiGround, initialPreset.hemiIntensity);
  const keyLight = new THREE.DirectionalLight(initialPreset.keyColor, initialPreset.keyIntensity);
  keyLight.position.set(3.8, 6.2, 5.4);
  const fillLight = new THREE.DirectionalLight(initialPreset.fillColor, initialPreset.fillIntensity);
  fillLight.position.set(-4.5, 2.8, 3.2);
  const rimLight = new THREE.DirectionalLight(initialPreset.rimColor, initialPreset.rimIntensity);
  rimLight.position.set(-2.2, 4.4, -5.2);
  scene.add(ambient, hemi, keyLight, fillLight, rimLight);

  // Carved Titan / Runic Sanctuary Plinth (hidden automatically in transparent floating overlay mode)
  const pedestal = createSanctuaryPedestal(THREE, initialPreset.pedestalColor);
  const pedestalGroup = pedestal.group;
  let pedestalEnabled = options.pedestal !== false;
  pedestalGroup.visible = pedestalEnabled && !options.transparent;
  scene.add(pedestalGroup);

  const loader = new THREE.GLTFLoader();
  if (THREE.MeshoptDecoder) {
    loader.setMeshoptDecoder(THREE.MeshoptDecoder);
  }

  let disposed = false;
  let suspended = false;
  let rafId = 0;
  let rootGroup = null;
  let mixer = null;
  let mixerFinishedHandler = null;
  let clips = [];
  let activeAction = null;
  let activeClipName = '';
  let paused = false;
  let timeScale = 1;
  let styleMode = options.styleMode || 'classic'; // 'classic' | 'comic' | 'wireframe'
  let lightingKey = options.lighting || 'gold';
  let transparentMode = Boolean(options.transparent);
  let particlesEnabled = options.particles !== false;
  let particleSystem = null;
  let outlineMeshes = [];
  let rimMaterials = [];
  let baseMaterials = [];
  let defaultCamPos = new THREE.Vector3(0, 1.4, 4.0);
  let defaultTarget = new THREE.Vector3(0, 0.95, 0);
  let defaultYaw = 0.14;
  let defaultPitch = 0.08;
  let defaultDist = 4.0;
  let splashTimer = 0;
  let clipGroundTimer = 0;
  let currentEntry = null;
  let loadToken = 0;
  const clock = new THREE.Clock();

  const onStateChange = typeof options.onStateChange === 'function' ? options.onStateChange : null;

  function emitState() {
    if (!onStateChange || disposed) return;
    const duration = activeAction?.getClip()?.duration || 0;
    const time = activeAction ? (activeAction.time % Math.max(duration, 0.0001)) : 0;
    onStateChange({
      clips: clips.map(c => ({ name: c.name, duration: c.duration })),
      activeClip: activeClipName,
      paused,
      time,
      duration,
      timeScale,
      styleMode,
      lighting: lightingKey,
      transparent: transparentMode,
      turntable: controls.autoRotate,
      particlesEnabled,
      emitterCount: particleSystem?.emitterCount || 0,
    });
  }

  function applyLighting(key) {
    const preset = LIGHTING_PRESETS[key] || LIGHTING_PRESETS.gold;
    lightingKey = LIGHTING_PRESETS[key] ? key : 'gold';
    ambient.color.setHex(preset.ambient);
    ambient.intensity = preset.ambientIntensity;
    hemi.color.setHex(preset.hemiSky);
    hemi.groundColor.setHex(preset.hemiGround);
    hemi.intensity = preset.hemiIntensity;
    keyLight.color.setHex(preset.keyColor);
    keyLight.intensity = preset.keyIntensity;
    fillLight.color.setHex(preset.fillColor);
    fillLight.intensity = preset.fillIntensity;
    rimLight.color.setHex(preset.rimColor);
    rimLight.intensity = preset.rimIntensity;
    pedestal.setAccentColor(preset.pedestalColor);
    for (const mat of rimMaterials) {
      if (mat.userData._wowRimUniforms) {
        mat.userData._wowRimUniforms.uRimColor.value.setHex(preset.rimColor);
      }
    }
    particleSystem?.setAuraColor(preset.rimColor, preset.fillColor);
    emitState();
  }

  function applyStyleMode(mode) {
    styleMode = ['classic', 'comic', 'wireframe'].includes(mode) ? mode : 'classic';
    const isComic = styleMode === 'comic';
    const isWire = styleMode === 'wireframe';
    for (const outline of outlineMeshes) {
      outline.visible = isComic;
    }
    for (const mat of baseMaterials) {
      if ('wireframe' in mat) mat.wireframe = isWire;
    }
    for (const mat of rimMaterials) {
      const u = mat.userData._wowRimUniforms;
      if (u) {
        u.uRimStrength.value = isComic ? 0.42 : (isWire ? 0.0 : 0.12);
        u.uCelStrength.value = isComic ? 1.0 : 0.0;
      }
    }
    emitState();
  }

  function setTransparent(flag) {
    transparentMode = Boolean(flag);
    pedestalGroup.visible = pedestalEnabled && !transparentMode;
    emitState();
  }

  function setPedestalVisible(flag) {
    pedestalEnabled = Boolean(flag);
    pedestalGroup.visible = pedestalEnabled && !transparentMode;
    emitState();
  }

  function setTurntable(flag) {
    controls.autoRotate = Boolean(flag) && !reducedMotion;
    emitState();
  }

  function setParticlesEnabled(flag) {
    particlesEnabled = Boolean(flag);
    if (particleSystem?.points) {
      particleSystem.points.visible = particlesEnabled;
    }
    emitState();
  }

  function setSpeed(speed) {
    const val = Number(speed);
    if (!Number.isFinite(val) || val <= 0) return;
    timeScale = val;
    if (mixer) mixer.timeScale = timeScale;
    emitState();
  }

  function setPaused(flag) {
    paused = Boolean(flag);
    if (activeAction) activeAction.paused = paused;
    emitState();
  }

  function scrubTo(seconds) {
    if (!activeAction || !mixer) return;
    const clip = activeAction.getClip();
    const dur = clip?.duration || 0;
    const clamped = Math.max(0, Math.min(Number(seconds) || 0, Math.max(0, dur - 0.001)));
    paused = true;
    activeAction.paused = true;
    activeAction.time = clamped;
    mixer.update(0);
    emitState();
  }

  function clearMixerFinished() {
    if (mixer && mixerFinishedHandler) {
      mixer.removeEventListener('finished', mixerFinishedHandler);
      mixerFinishedHandler = null;
    }
  }

  function regroundActivePose() {
    if (!rootGroup) return;
    rootGroup.position.y = 0;
    const box = computeSkinnedBounds(rootGroup, THREE);
    if (Number.isFinite(box.min.y) && Math.abs(box.min.y) > 0.14) {
      rootGroup.position.y = -box.min.y;
      rootGroup.updateMatrixWorld(true);
    }
  }

  function playClip(name, { fade = 0.28, startTime = 0, freezeAt = null, loopOnce = false, onFinished = null } = {}) {
    if (!mixer || !clips.length) return;
    clearMixerFinished();
    clipGroundTimer = 0;
    const target = clips.find(c => c.name === name)
      || clips.find(c => c.name.toLowerCase() === String(name || '').toLowerCase())
      || clips[0];
    if (!target) return;
    const nextAction = mixer.clipAction(target);
    nextAction.reset();
    if (loopOnce) {
      nextAction.setLoop(THREE.LoopOnce, 1);
      nextAction.clampWhenFinished = true;
    } else {
      nextAction.setLoop(THREE.LoopRepeat, Infinity);
      nextAction.clampWhenFinished = false;
    }
    nextAction.time = Math.max(0, Math.min(startTime, Math.max(0, target.duration - 0.001)));
    nextAction.play();

    if (activeAction && activeAction !== nextAction && fade > 0) {
      activeAction.crossFadeTo(nextAction, fade, true);
    } else if (activeAction && activeAction !== nextAction) {
      activeAction.stop();
    }

    activeAction = nextAction;
    activeClipName = target.name;
    if (freezeAt != null) {
      paused = true;
      activeAction.paused = true;
      activeAction.time = Math.max(0, Math.min(freezeAt, Math.max(0, target.duration - 0.001)));
      mixer.update(0);
      regroundActivePose();
    } else {
      paused = false;
      activeAction.paused = false;
      if (fade > 0) {
        clipGroundTimer = fade + 0.05;
      } else {
        mixer.update(0);
        regroundActivePose();
      }
      if (loopOnce && typeof onFinished === 'function') {
        mixerFinishedHandler = e => {
          if (e.action !== nextAction) return;
          clearMixerFinished();
          onFinished();
        };
        mixer.addEventListener('finished', mixerFinishedHandler);
      }
    }
    emitState();
  }

  function playEntranceThenIdle(entranceName = 'Roar', idleName = 'Stand', { fade = 0.38 } = {}) {
    if (!mixer || !clips.length) return;
    const idleClip = pickPreferredClip(clips, [String(idleName || 'stand').toLowerCase(), 'stand', 'ready', 'idle']);
    if (reducedMotion) {
      if (idleClip) playClip(idleClip.name, { fade: 0, freezeAt: 0 });
      return;
    }
    const entranceClip = entranceName ? findMatchingClip(clips, [entranceName]) : null;
    if (entranceClip && idleClip && entranceClip !== idleClip) {
      playClip(entranceClip.name, {
        fade: 0.14,
        loopOnce: true,
        onFinished: () => {
          if (disposed || activeAction?.getClip() !== entranceClip) return;
          playClip(idleClip.name, { fade });
        },
      });
    } else if (idleClip) {
      playClip(idleClip.name, { fade: 0.2 });
    }
  }

  function computeCameraPosition(yaw, pitch, dist, out) {
    const cosPitch = Math.cos(pitch);
    out.set(
      defaultTarget.x + Math.sin(yaw) * cosPitch * dist,
      defaultTarget.y + Math.sin(pitch) * dist,
      defaultTarget.z + Math.cos(yaw) * cosPitch * dist,
    );
    return out;
  }

  function resetCamera() {
    camera.fov = 36;
    camera.updateProjectionMatrix();
    camera.position.copy(defaultCamPos);
    controls.target.copy(defaultTarget);
    controls.update();
  }

  function setCameraAngle({ yaw = defaultYaw, pitch = defaultPitch, distScale = 1, targetYOffset = 0, fov = 36 } = {}) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
    const targetY = defaultTarget.y + targetYOffset;
    const dist = Math.max(0.6, defaultDist * distScale);
    const cosPitch = Math.cos(pitch);
    controls.target.set(defaultTarget.x, targetY, defaultTarget.z);
    camera.position.set(
      defaultTarget.x + Math.sin(yaw) * cosPitch * dist,
      targetY + Math.sin(pitch) * dist,
      defaultTarget.z + Math.cos(yaw) * cosPitch * dist,
    );
    controls.update();
    renderer.render(scene, camera);
  }

  function playBorderlandsSplash({ holdMs = 1550, onSplashStart, onSplashEnd } = {}) {
    clearTimeout(splashTimer);
    if (!rootGroup) return;
    const splashClip = currentEntry?.splashClip
      ? pickPreferredClip(clips, [currentEntry.splashClip.toLowerCase(), 'roar', 'attack', 'cast', 'stand'])
      : pickPreferredClip(clips, ['roar', 'battleroar', 'attack', 'cast', 'ready', 'stand']);

    applyStyleMode('comic');
    controls.autoRotate = false;

    // Dramatic low-angle Borderlands hero shot honoring curated cameraYaw, cameraPitch, and zoomScale
    const heroYaw = defaultYaw + 0.14;
    const heroPitch = clamp(defaultPitch - 0.11, -0.35, 0.65);
    const heroDist = defaultDist * 1.04;
    const heroPos = computeCameraPosition(heroYaw, heroPitch, heroDist, new THREE.Vector3());
    heroPos.y = Math.max(0.45, heroPos.y);
    camera.fov = 34;
    camera.updateProjectionMatrix();
    camera.position.copy(heroPos);
    controls.target.set(defaultTarget.x, defaultTarget.y, defaultTarget.z);
    controls.update();

    if (splashClip) {
      const targetTime = typeof currentEntry?.splashTime === 'number'
        ? currentEntry.splashTime
        : Math.min(splashClip.duration * 0.44, 0.55);
      playClip(splashClip.name, { fade: 0, freezeAt: targetTime });
    }
    onSplashStart?.();

    const settle = () => {
      if (disposed) return;
      resetCamera();
      const idleClip = pickPreferredClip(clips, ['stand', 'ready', 'idle']);
      if (idleClip && !reducedMotion) {
        paused = false;
        if (activeAction) activeAction.paused = false;
        playClip(idleClip.name, { fade: 0.42 });
      }
      onSplashEnd?.();
    };

    const onUserInteract = () => {
      clearTimeout(splashTimer);
      canvas.removeEventListener('pointerdown', onUserInteract);
      if (paused) settle();
    };
    canvas.addEventListener('pointerdown', onUserInteract, { once: true });
    splashTimer = setTimeout(() => {
      canvas.removeEventListener('pointerdown', onUserInteract);
      settle();
    }, reducedMotion ? 900 : holdMs);
  }

  function captureDataURL(mimeType = 'image/png') {
    renderer.render(scene, camera);
    return canvas.toDataURL(mimeType);
  }

  function snapshotPNG(filename = 'wowcosmos-boss.png') {
    const dataUrl = captureDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return dataUrl;
  }

  function clearCurrentModel() {
    clearTimeout(splashTimer);
    clipGroundTimer = 0;
    clearMixerFinished();
    if (mixer) {
      mixer.stopAllAction();
      mixer = null;
    }
    if (particleSystem) {
      scene.remove(particleSystem.points);
      particleSystem.dispose();
      particleSystem = null;
    }
    activeAction = null;
    activeClipName = '';
    clips = [];
    outlineMeshes = [];
    rimMaterials = [];
    baseMaterials = [];
    if (rootGroup) {
      scene.remove(rootGroup);
      rootGroup.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        for (const m of mats) {
          for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap']) {
            if (m[key]?.dispose) m[key].dispose();
          }
          m.dispose?.();
        }
      });
      rootGroup = null;
    }
  }

  async function loadModel(entry, { triggerSplash = false, lighting, onSplashStart, onSplashEnd } = {}) {
    const token = ++loadToken;
    clearCurrentModel();
    currentEntry = entry;
    if (!entry?.url) throw new Error('Missing 3D model URL');

    const gltf = await new Promise((resolve, reject) => {
      loader.load(entry.url, resolve, undefined, reject);
    });
    if (disposed || token !== loadToken) return null;

    // Honor curated lighting from explicit option or manifest entry
    if (lighting && LIGHTING_PRESETS[lighting]) {
      lightingKey = lighting;
    } else if (entry.lighting && LIGHTING_PRESETS[entry.lighting]) {
      lightingKey = entry.lighting;
    }

    const model = gltf.scene;
    const wrapper = new THREE.Group();
    wrapper.add(model);

    // Setup AnimationMixer & evaluate the live Stand idle pose BEFORE measuring bounds,
    // so skinned/animated models (like Queen Azshara's coiled tail) are grounded accurately on y = 0.
    clips = gltf.animations || [];
    const idleClip = clips.length ? pickPreferredClip(clips, ['stand', 'ready', 'idle']) : null;
    if (clips.length) {
      mixer = new THREE.AnimationMixer(model);
      mixer.timeScale = timeScale;
      if (idleClip) {
        const probeAction = mixer.clipAction(idleClip);
        probeAction.reset();
        probeAction.setLoop(THREE.LoopRepeat, Infinity);
        probeAction.play();
        mixer.update(0.05);
      }
    }

    // Normalize true animated bounding box to a clean ~2.15-unit hero height resting squarely on y = 0
    const rawBox = computeSkinnedBounds(model, THREE);
    const rawSize = new THREE.Vector3();
    const rawCenter = new THREE.Vector3();
    rawBox.getSize(rawSize);
    rawBox.getCenter(rawCenter);
    const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
    const targetSpan = 2.15;
    const normScale = targetSpan / maxDim;

    model.scale.setScalar(normScale);
    model.position.set(
      -rawCenter.x * normScale,
      -rawBox.min.y * normScale,
      -rawCenter.z * normScale,
    );
    wrapper.updateMatrixWorld(true);

    let normBox = computeSkinnedBounds(wrapper, THREE);
    if (Number.isFinite(normBox.min.y) && Math.abs(normBox.min.y) > 0.001) {
      model.position.y -= normBox.min.y;
      wrapper.updateMatrixWorld(true);
      normBox = computeSkinnedBounds(wrapper, THREE);
    }
    const normSize = new THREE.Vector3();
    const normCenter = new THREE.Vector3();
    normBox.getSize(normSize);
    normBox.getCenter(normCenter);

    const preset = LIGHTING_PRESETS[lightingKey] || LIGHTING_PRESETS.gold;
    const normalBlending = THREE.NormalBlending ?? 1;
    const outlineThickness = Math.max(0.008, maxDim * 0.0055);
    const opaqueOutlineMat = createOutlineMaterial(THREE, outlineThickness);
    const alphaOutlineMats = new Map();
    const toAttachOutlines = [];
    let hasAdditiveMaterials = false;

    model.traverse(node => {
      if (!node.isMesh) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      let skipOutline = false;
      let alphaMaskMat = null;
      for (const mat of mats) {
        if (!mat) {
          skipOutline = true;
          continue;
        }
        baseMaterials.push(mat);
        if (mat.userData?.m2Blend === 'add' || node.userData?.m2Blend === 'add') {
          skipOutline = true;
          hasAdditiveMaterials = true;
          mat.transparent = true;
          mat.depthWrite = false;
          mat.blending = THREE.CustomBlending;
          mat.blendEquation = THREE.AddEquation;
          mat.blendSrc = THREE.SrcAlphaFactor;
          mat.blendDst = THREE.OneFactor;
          mat.blendSrcAlpha = THREE.ZeroFactor;
          mat.blendDstAlpha = THREE.OneFactor;
          mat.needsUpdate = true;
        } else {
          if (mat.alphaTest > 0) mat.side = THREE.DoubleSide;
          applyRimShader(mat, THREE, preset.rimColor);
          rimMaterials.push(mat);
          if (isOutlineSkippedMaterial(mat, node, normalBlending)) {
            skipOutline = true;
          } else if (mat.alphaTest > 0) {
            if (mat.map && node.geometry?.attributes?.uv) {
              alphaMaskMat = mat;
            } else {
              skipOutline = true;
            }
          }
        }
      }
      if (!skipOutline) {
        toAttachOutlines.push({ node, alphaMaskMat });
      }
    });

    // Inverted-hull skinned ink outlines sharing the live skeleton for Borderlands Comic look
    // Strictly skips transparent gradients / additive FX and alpha-discards MASK cutouts along true silhouette.
    let usedOpaqueOutline = false;
    for (const { node: mesh, alphaMaskMat } of toAttachOutlines) {
      let chosenOutlineMat = opaqueOutlineMat;
      if (alphaMaskMat) {
        const key = alphaMaskMat.map;
        chosenOutlineMat = alphaOutlineMats.get(key);
        if (!chosenOutlineMat) {
          chosenOutlineMat = createOutlineMaterial(THREE, outlineThickness, {
            map: alphaMaskMat.map,
            alphaTest: alphaMaskMat.alphaTest,
          });
          alphaOutlineMats.set(key, chosenOutlineMat);
        }
      } else {
        usedOpaqueOutline = true;
      }

      let outline;
      if (mesh.isSkinnedMesh && mesh.skeleton) {
        outline = new THREE.SkinnedMesh(mesh.geometry, chosenOutlineMat);
        outline.bind(mesh.skeleton, mesh.bindMatrix);
      } else {
        outline = new THREE.Mesh(mesh.geometry, chosenOutlineMat);
      }
      outline.name = `${mesh.name || 'mesh'}__outline`;
      outline.userData._isOutline = true;
      outline.frustumCulled = false;
      outline.visible = styleMode === 'comic';
      outline.position.copy(mesh.position);
      outline.quaternion.copy(mesh.quaternion);
      outline.scale.copy(mesh.scale);
      mesh.parent?.add(outline);
      outlineMeshes.push(outline);
    }
    if (!usedOpaqueOutline) {
      opaqueOutlineMat.dispose();
    }

    rootGroup = wrapper;
    scene.add(wrapper);

    // Phase 3: Live M2 bone-attached particle emitter replay + atmospheric aura embers
    const rawEmitters = gltf.userData?.m2Emitters
      || gltf.scene?.userData?.m2Emitters
      || gltf.parser?.json?.extras?.m2Emitters
      || [];
    particleSystem = createBossParticleSystem(THREE, {
      model,
      normScale,
      normBox,
      normSize,
      normCenter,
      rawEmitters,
      hasAdditiveMaterials,
      preset,
      pixelRatio,
    });
    if (particleSystem) {
      particleSystem.points.visible = particlesEnabled;
      scene.add(particleSystem.points);
    }

    // Frame camera generously based on actual animated normalized bounds + optional curated framing overrides
    const radius = Math.max(normSize.length() * 0.5, 0.8);
    const fovRad = (camera.fov * Math.PI) / 180;
    const zoomScale = typeof entry.zoomScale === 'number' && Number.isFinite(entry.zoomScale) && entry.zoomScale > 0
      ? clamp(entry.zoomScale, 0.4, 2.5)
      : 1;
    const baseDist = Math.max(2.5, (radius / Math.sin(fovRad / 2)) * 1.15);
    defaultDist = Math.max(1.5, baseDist / zoomScale);
    defaultTarget.set(normCenter.x, normCenter.y * 0.94, normCenter.z);
    const fallbackPitch = Math.atan2(normSize.y * 0.12 + normCenter.y * 0.06, defaultDist);
    defaultYaw = toRadians(entry.cameraYaw, 0.14);
    defaultPitch = clamp(toRadians(entry.cameraPitch, fallbackPitch), -1.05, 1.05);
    computeCameraPosition(defaultYaw, defaultPitch, defaultDist, defaultCamPos);
    controls.minDistance = Math.max(0.7, radius * 0.65);
    controls.maxDistance = Math.max(9, defaultDist * 3.2);
    resetCamera();

    // Scale studio sanctuary plinth to boss footprint
    const footRadius = Math.max(0.76, Math.min(1.85, Math.max(normSize.x, normSize.z) * 0.64));
    pedestalGroup.scale.set(footRadius, clamp(footRadius, 0.85, 1.15), footRadius);

    applyLighting(lightingKey);
    applyStyleMode(styleMode);

    if (mixer) {
      mixer.stopAllAction();
    }
    if (triggerSplash && clips.length) {
      playBorderlandsSplash({ onSplashStart, onSplashEnd });
    } else if (idleClip) {
      playClip(idleClip.name, { fade: 0, startTime: reducedMotion ? 0 : 0.05, freezeAt: reducedMotion ? 0 : null });
    } else {
      emitState();
    }

    return {
      clips: clips.map(c => c.name),
      size: normSize,
      emitterCount: particleSystem?.emitterCount || 0,
    };
  }

  function resize() {
    if (disposed) return;
    const rect = container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    particleSystem?.setPixelRatio(pr);
  }

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(container);
  resize();

  let frameCounter = 0;
  function tick() {
    if (disposed || suspended) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (mixer && !paused) {
      mixer.update(dt);
      if (clipGroundTimer > 0) {
        clipGroundTimer -= dt;
        if (clipGroundTimer <= 0) {
          clipGroundTimer = 0;
          regroundActivePose();
        }
      }
    }
    if (!paused && !reducedMotion && pedestalGroup.visible) {
      pedestal.update(dt);
    }
    if (particleSystem) {
      particleSystem.points.visible = particlesEnabled;
      if (particlesEnabled && !paused && !reducedMotion) {
        rootGroup?.updateMatrixWorld(false);
        particleSystem.update(dt);
      }
    }
    controls.update();
    renderer.render(scene, camera);
    if (++frameCounter % 4 === 0 && activeAction && !paused) {
      emitState();
    }
  }

  function setSuspended(flag) {
    const next = Boolean(flag);
    if (suspended === next) return;
    suspended = next;
    if (suspended) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else if (!disposed && !rafId) {
      clock.getDelta();
      tick();
    }
  }

  tick();

  function dispose() {
    disposed = true;
    suspended = true;
    clearTimeout(splashTimer);
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    ro?.disconnect();
    clearCurrentModel();
    controls.dispose();
    pedestal.dispose();
    renderer.dispose();
    canvas.remove();
  }

  return {
    loadModel,
    playClip,
    playEntranceThenIdle,
    setPaused,
    setSuspended,
    setParticlesEnabled,
    scrubTo,
    setSpeed,
    applyStyleMode,
    applyLighting,
    setTransparent,
    setPedestalVisible,
    setTurntable,
    resetCamera,
    setCameraAngle,
    playBorderlandsSplash,
    captureDataURL,
    snapshotPNG,
    resize,
    dispose,
  };
}
