// Lazy-loaded In-Browser 3D Boss Model Viewer (Three.js + GLTFLoader + MeshoptDecoder).
// Supports both studio-backdrop inspection and transparent-canvas Borderlands-style boss splash intros
// with frame-accurate pose freezing, skeletal animation scrubbing, lighting presets, and PNG snapshot export.

let enginePromise = null;
let manifestPromise = null;

export function load3DEngine() {
  if (!enginePromise) {
    enginePromise = import('./vendor/boss-3d-engine.min.js');
  }
  return enginePromise;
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
      // Best-effort live manifest refresh from R2 so newly extracted bosses appear automatically.
      if (base && typeof fetch === 'function') {
        try {
          const res = await fetch(`${base.replace(/\/$/, '')}/manifest.json`, { mode: 'cors' });
          if (res.ok) {
            const remote = await res.json();
            const remoteEntries = remote?.bosses || remote?.entries || remote;
            if (remoteEntries && typeof remoteEntries === 'object') {
              entries = { ...entries, ...remoteEntries };
            }
          }
        } catch {
          /* Keep bundled local manifest fallback cleanly. */
        }
      }
      return { baseUrl: base.replace(/\/$/, ''), entries };
    })();
  }
  return manifestPromise;
}

export async function resolveBoss3DModel(bossId) {
  if (bossId == null) return null;
  const manifest = await loadBoss3DManifest();
  const entry = manifest.entries[String(bossId)] || manifest.entries[Number(bossId)];
  if (!entry) return null;
  const url = entry.url
    || (entry.file && manifest.baseUrl ? `${manifest.baseUrl}/${entry.file.replace(/^\//, '')}` : null);
  if (!url) return null;
  return { ...entry, id: Number(bossId), url };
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

function pickPreferredClip(clips, preferredNames) {
  if (!clips?.length) return null;
  for (const name of preferredNames) {
    const exact = clips.find(c => c.name.toLowerCase() === name);
    if (exact) return exact;
    const partial = clips.find(c => c.name.toLowerCase().includes(name));
    if (partial) return partial;
  }
  return clips[0];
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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
  controls.autoRotate = Boolean(options.turntable);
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
  let rafId = 0;
  let rootGroup = null;
  let mixer = null;
  let clips = [];
  let activeAction = null;
  let activeClipName = '';
  let paused = false;
  let timeScale = 1;
  let styleMode = options.styleMode || 'classic'; // 'classic' | 'comic' | 'wireframe'
  let lightingKey = options.lighting || 'gold';
  let transparentMode = Boolean(options.transparent);
  let outlineMeshes = [];
  let rimMaterials = [];
  let baseMaterials = [];
  let defaultCamPos = new THREE.Vector3(0, 1.4, 4.0);
  let defaultTarget = new THREE.Vector3(0, 0.95, 0);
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

  function playClip(name, { fade = 0.28, startTime = 0, freezeAt = null } = {}) {
    if (!mixer || !clips.length) return;
    const target = clips.find(c => c.name === name)
      || clips.find(c => c.name.toLowerCase() === String(name || '').toLowerCase())
      || clips[0];
    if (!target) return;
    const nextAction = mixer.clipAction(target);
    nextAction.reset();
    nextAction.setLoop(THREE.LoopRepeat, Infinity);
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
    }
    emitState();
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

    // Dramatic low-angle Borderlands hero shot with full head-to-toe framing
    const heroPos = defaultCamPos.clone();
    heroPos.x = defaultTarget.x + (defaultCamPos.z * 0.22);
    heroPos.y = Math.max(0.45, defaultTarget.y * 0.82);
    heroPos.z = defaultCamPos.z * 1.05;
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
    if (mixer) {
      mixer.stopAllAction();
      mixer = null;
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

  async function loadModel(entry, { triggerSplash = false, onSplashStart, onSplashEnd } = {}) {
    const token = ++loadToken;
    clearCurrentModel();
    currentEntry = entry;
    if (!entry?.url) throw new Error('Missing 3D model URL');

    const gltf = await new Promise((resolve, reject) => {
      loader.load(entry.url, resolve, undefined, reject);
    });
    if (disposed || token !== loadToken) return null;

    const model = gltf.scene;
    const wrapper = new THREE.Group();
    wrapper.add(model);

    // Normalize bounding box to a clean ~2.1-unit hero height resting on y = 0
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

    model.traverse(node => {
      if (!node.isMesh) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      let hasAdditive = false;
      for (const mat of mats) {
        if (!mat) continue;
        baseMaterials.push(mat);
        if (mat.userData?.m2Blend === 'add' || node.userData?.m2Blend === 'add') {
          hasAdditive = true;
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

    // Frame camera generously based on actual normalized bounds (leaving headroom above the floating bottom dock)
    const radius = Math.max(normSize.length() * 0.5, 0.8);
    const fovRad = (camera.fov * Math.PI) / 180;
    const dist = Math.max(2.5, (radius / Math.sin(fovRad / 2)) * 1.15);
    defaultTarget.set(normCenter.x, normCenter.y * 0.94, normCenter.z);
    defaultCamPos.set(normCenter.x + dist * 0.14, normCenter.y + normSize.y * 0.12, normCenter.z + dist);
    controls.minDistance = Math.max(0.7, radius * 0.65);
    controls.maxDistance = Math.max(9, dist * 3.2);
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
  }

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(container);
  resize();

  let frameCounter = 0;
  function tick() {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (mixer && !paused) {
      mixer.update(dt);
    }
    controls.update();
    renderer.render(scene, camera);
    if (++frameCounter % 4 === 0 && activeAction && !paused) {
      emitState();
    }
  }
  tick();

  function dispose() {
    disposed = true;
    clearTimeout(splashTimer);
    cancelAnimationFrame(rafId);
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
    setPaused,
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
