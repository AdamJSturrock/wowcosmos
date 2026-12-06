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
    ambient: 0x3b3348,
    ambientIntensity: 1.05,
    hemiSky: 0xffe9c4,
    hemiGround: 0x1a1524,
    hemiIntensity: 0.95,
    keyColor: 0xfff0d2,
    keyIntensity: 2.35,
    fillColor: 0x7aa2f7,
    fillIntensity: 1.05,
    rimColor: 0xf5b851,
    rimIntensity: 1.9,
    pedestalColor: 0xefc98e,
  },
  frost: {
    label: 'Icecrown Frost',
    ambient: 0x1e2c44,
    ambientIntensity: 1.05,
    hemiSky: 0xbfeaff,
    hemiGround: 0x0f172a,
    hemiIntensity: 1.0,
    keyColor: 0xdff6ff,
    keyIntensity: 2.25,
    fillColor: 0x38bdf8,
    fillIntensity: 1.35,
    rimColor: 0x7dd3fc,
    rimIntensity: 2.3,
    pedestalColor: 0x38bdf8,
  },
  fel: {
    label: 'Fel Emerald',
    ambient: 0x162b1f,
    ambientIntensity: 1.0,
    hemiSky: 0x86efac,
    hemiGround: 0x14111c,
    hemiIntensity: 0.95,
    keyColor: 0xdcfce7,
    keyIntensity: 2.1,
    fillColor: 0x22c55e,
    fillIntensity: 1.45,
    rimColor: 0x4ade80,
    rimIntensity: 2.35,
    pedestalColor: 0x4ade80,
  },
  ember: {
    label: 'Firelands Ember',
    ambient: 0x361c17,
    ambientIntensity: 1.05,
    hemiSky: 0xffd2a1,
    hemiGround: 0x1c0d0a,
    hemiIntensity: 0.95,
    keyColor: 0xffe4c4,
    keyIntensity: 2.2,
    fillColor: 0xf97316,
    fillIntensity: 1.4,
    rimColor: 0xfb923c,
    rimIntensity: 2.35,
    pedestalColor: 0xf97316,
  },
  void: {
    label: 'Void Amethyst',
    ambient: 0x241738,
    ambientIntensity: 1.05,
    hemiSky: 0xe9d5ff,
    hemiGround: 0x10091c,
    hemiIntensity: 0.95,
    keyColor: 0xf3e8ff,
    keyIntensity: 2.15,
    fillColor: 0xa855f7,
    fillIntensity: 1.45,
    rimColor: 0xc084fc,
    rimIntensity: 2.4,
    pedestalColor: 0xc084fc,
  },
};

export function defaultLightingForExpansion(expansionId, instanceKind) {
  switch (expansionId) {
    case 'wrath': return 'frost';
    case 'burning-crusade':
    case 'legion': return 'fel';
    case 'cataclysm': return 'ember';
    case 'shadowlands':
    case 'the-war-within':
    case 'midnight': return 'void';
    default: return instanceKind === 'raid' ? 'gold' : 'gold';
  }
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

function createOutlineMaterial(THREE, thickness = 0.018) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(0x09070f) },
      uOpacity: { value: 0.92 },
    },
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      uniform float uThickness;
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec3 outlinePos = transformed + normalize(objectNormal) * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(outlinePos, 1.0);
      }
    `,
    fragmentShader: `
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

  // Lighting rig
  const ambient = new THREE.AmbientLight(0x3b3348, 1.05);
  const hemi = new THREE.HemisphereLight(0xffe9c4, 0x1a1524, 0.95);
  const keyLight = new THREE.DirectionalLight(0xfff0d2, 2.35);
  keyLight.position.set(3.8, 6.2, 5.4);
  const fillLight = new THREE.DirectionalLight(0x7aa2f7, 1.05);
  fillLight.position.set(-4.5, 2.8, 3.2);
  const rimLight = new THREE.DirectionalLight(0xf5b851, 1.9);
  rimLight.position.set(-2.2, 4.4, -5.2);
  scene.add(ambient, hemi, keyLight, fillLight, rimLight);

  // Subtle Warcraft studio pedestal (hidden automatically in transparent Borderlands overlay mode)
  const pedestalGroup = new THREE.Group();
  const discMat = new THREE.MeshBasicMaterial({
    color: 0x130f1e,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.18, 48), discMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.002;
  const outerRingMat = new THREE.MeshBasicMaterial({
    color: 0xefc98e,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(1.13, 1.18, 64), outerRingMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.004;
  const innerRingMat = new THREE.MeshBasicMaterial({
    color: 0xefc98e,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.77, 48), innerRingMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.003;
  pedestalGroup.add(disc, outerRing, innerRing);
  pedestalGroup.visible = !options.transparent;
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
    outerRingMat.color.setHex(preset.pedestalColor);
    innerRingMat.color.setHex(preset.pedestalColor);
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
        u.uRimStrength.value = isComic ? 0.85 : 0.16;
        u.uCelStrength.value = isComic ? 1.0 : 0.0;
      }
    }
    emitState();
  }

  function setTransparent(flag) {
    transparentMode = Boolean(flag);
    pedestalGroup.visible = !transparentMode;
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

  function playClip(name, { fade = 0.28, startTime = 0, freezeAt = null, loopOnce = false, onFinished = null } = {}) {
    if (!mixer || !clips.length) return;
    clearMixerFinished();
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
    } else {
      paused = false;
      activeAction.paused = false;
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

  function snapshotPNG(filename = 'wowcosmos-boss.png') {
    renderer.render(scene, camera);
    const dataUrl = canvas.toDataURL('image/png');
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

    // Normalize bounding box to a clean ~2.15-unit hero height resting on y = 0
    model.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(model);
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

    const normBox = new THREE.Box3().setFromObject(wrapper);
    const normSize = new THREE.Vector3();
    const normCenter = new THREE.Vector3();
    normBox.getSize(normSize);
    normBox.getCenter(normCenter);

    const preset = LIGHTING_PRESETS[lightingKey] || LIGHTING_PRESETS.gold;
    const outlineMat = createOutlineMaterial(THREE, Math.max(0.008, maxDim * 0.0055));
    const toAttachOutlines = [];
    let hasAdditiveMaterials = false;

    model.traverse(node => {
      if (!node.isMesh) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      let hasAdditive = false;
      for (const mat of mats) {
        if (!mat) continue;
        baseMaterials.push(mat);
        if (mat.userData?.m2Blend === 'add' || node.userData?.m2Blend === 'add') {
          hasAdditive = true;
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
        }
      }
      if (!hasAdditive) {
        toAttachOutlines.push(node);
      }
    });

    // Inverted-hull skinned ink outlines sharing the live skeleton for Borderlands Comic look
    for (const mesh of toAttachOutlines) {
      let outline;
      if (mesh.isSkinnedMesh && mesh.skeleton) {
        outline = new THREE.SkinnedMesh(mesh.geometry, outlineMat);
        outline.bind(mesh.skeleton, mesh.bindMatrix);
      } else {
        outline = new THREE.Mesh(mesh.geometry, outlineMat);
      }
      outline.name = `${mesh.name || 'mesh'}__outline`;
      outline.frustumCulled = false;
      outline.visible = styleMode === 'comic';
      outline.position.copy(mesh.position);
      outline.quaternion.copy(mesh.quaternion);
      outline.scale.copy(mesh.scale);
      mesh.parent?.add(outline);
      outlineMeshes.push(outline);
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

    // Frame camera generously based on actual normalized bounds + optional curated framing overrides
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

    // Scale studio pedestal to boss footprint
    const footRadius = Math.max(0.7, Math.min(1.8, Math.max(normSize.x, normSize.z) * 0.62));
    pedestalGroup.scale.setScalar(footRadius);

    // Setup AnimationMixer
    clips = gltf.animations || [];
    if (clips.length) {
      mixer = new THREE.AnimationMixer(model);
      mixer.timeScale = timeScale;
    }

    applyLighting(lightingKey);
    applyStyleMode(styleMode);

    if (triggerSplash && clips.length) {
      playBorderlandsSplash({ onSplashStart, onSplashEnd });
    } else if (clips.length) {
      const idle = pickPreferredClip(clips, ['stand', 'ready', 'idle']);
      playClip(idle.name, { fade: 0, freezeAt: reducedMotion ? 0 : null });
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
    disc.geometry.dispose();
    discMat.dispose();
    outerRing.geometry.dispose();
    outerRingMat.dispose();
    innerRing.geometry.dispose();
    innerRingMat.dispose();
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
    setTurntable,
    resetCamera,
    playBorderlandsSplash,
    snapshotPNG,
    resize,
    dispose,
  };
}
