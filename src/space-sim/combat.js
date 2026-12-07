// Space Combat, AI Squadrons, Authentic WoW glTF Animations & AAA 10/10 Shattering VFX
// for Great Dark Beyond.

// Reusable glTF AnimationMixer controller supporting authentic WoW clips:
// Stand (loop), Attack, Cast, Roar, Death (one-shots with clean crossfade back to Stand).
export function createModelAnimController(THREE, root, animations = []) {
  if (!root || !Array.isArray(animations) || animations.length === 0) {
    return {
      hasAnimations: false,
      clips: {},
      playStand() {},
      playOneShot() { return false; },
      update() {},
      dispose() {},
    };
  }

  const mixer = new THREE.AnimationMixer(root);
  const actions = {};
  const clips = {};

  function findClip(patterns) {
    for (const pat of patterns) {
      const exact = animations.find(c => c.name && c.name.toLowerCase() === pat);
      if (exact) return exact;
    }
    for (const pat of patterns) {
      const partial = animations.find(c => c.name && c.name.toLowerCase().includes(pat));
      if (partial) return partial;
    }
    return null;
  }

  const bindings = {
    Stand: ['stand', 'flyforward', 'flystand', 'idle'],
    Attack: ['attack', 'attack1h', 'attack2h', 'attackunarmed', 'ready'],
    Cast: ['cast', 'spellcast', 'channelcast', 'spellcastdirected', 'spellcastomni'],
    Roar: ['roar', 'battleroar', 'flyfast', 'run'],
    Death: ['death', 'dead'],
  };

  for (const [key, patterns] of Object.entries(bindings)) {
    const clip = findClip(patterns);
    if (clip) {
      clips[key] = clip;
      actions[key] = mixer.clipAction(clip);
    }
  }

  // Fallback: if no named Stand clip exists, loop first animation
  if (!actions.Stand && animations[0]) {
    clips.Stand = animations[0];
    actions.Stand = mixer.clipAction(animations[0]);
  }

  let currentAction = null;
  let activeOneShot = null;

  function playStand(fade = 0.22) {
    const stand = actions.Stand;
    if (!stand) return;
    stand.enabled = true;
    stand.setLoop(THREE.LoopRepeat, Infinity);
    stand.clampWhenFinished = false;
    if (currentAction && currentAction !== stand) {
      stand.reset().play();
      currentAction.crossFadeTo(stand, fade, false);
    } else if (!stand.isRunning()) {
      stand.reset().play();
    }
    currentAction = stand;
    activeOneShot = null;
  }

  mixer.addEventListener('finished', (event) => {
    if (activeOneShot && event.action === activeOneShot && !activeOneShot.clampWhenFinished) {
      playStand(0.2);
    }
  });

  function playOneShot(name, { fade = 0.14, holdEnd = false, timeScale = 1.0 } = {}) {
    const action = actions[name] || (name === 'Cast' ? actions.Attack : null) || (name === 'Roar' ? actions.Attack : null);
    if (!action) return false;
    action.enabled = true;
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = Boolean(holdEnd);
    action.timeScale = timeScale;
    action.reset().play();
    if (currentAction && currentAction !== action) {
      currentAction.crossFadeTo(action, fade, false);
    }
    currentAction = action;
    activeOneShot = action;
    return true;
  }

  playStand(0.01);

  return {
    hasAnimations: true,
    clips,
    playStand,
    playOneShot,
    update(dt) {
      mixer.update(dt);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
  };
}

// Custom GLSL Shader for Dual Tilted Expanding Shockwave Energy Rings
function createShockwaveMaterial(THREE, colorHex) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uProgress: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uProgress;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float angle = atan(p.y, p.x);
        float band = smoothstep(0.89, 0.94, r) * (1.0 - smoothstep(0.955, 0.995, r));
        float innerHalo = smoothstep(0.80, 0.92, r) * (1.0 - smoothstep(0.93, 0.98, r)) * 0.16;
        float ripple = 0.88 + 0.12 * sin(angle * 16.0 + uProgress * 9.0);
        float alpha = (band + innerHalo) * ripple * uOpacity * 0.64;
        vec3 col = mix(uColor, vec3(1.0, 0.95, 0.78), band * 0.35) * 1.12;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

// Custom GLSL Shader for Volumetric Turbulent Fel-Plasma / Fire Expansion Cloud
function createPlasmaCloudMaterial(THREE, innerHex, outerHex) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uInnerColor: { value: new THREE.Color(innerHex) },
      uOuterColor: { value: new THREE.Color(outerHex) },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vPos;
      uniform float uTime;
      uniform float uProgress;
      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }
      void main() {
        float n = noise(position * 2.2 + vec3(uTime * 1.4));
        vec3 displaced = position * (1.0 + n * 0.38 * (0.4 + uProgress));
        vPos = displaced;
        vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vPos;
      uniform float uTime;
      uniform float uProgress;
      uniform vec3 uInnerColor;
      uniform vec3 uOuterColor;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }
      void main() {
        float fbm = noise(vPos * 2.8 + uTime * 1.9) * 0.62 + noise(vPos * 6.4 - uTime * 2.4) * 0.38;
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 1.35);
        float erode = smoothstep(uProgress * 0.92, uProgress * 0.92 + 0.28, fbm + (1.0 - uProgress) * 0.22);
        float fade = pow(max(0.0, 1.0 - uProgress), 1.35);
        float alpha = clamp(erode * fade * (0.68 + fresnel * 0.26), 0.0, 0.88);
        // Cinematic fireball color ramp: dark charred smoke -> fiery crimson-orange -> hot incandescent core
        vec3 darkSmoke = vec3(0.06, 0.04, 0.05);
        vec3 fieryMid = mix(vec3(0.88, 0.24, 0.06), uOuterColor, 0.42);
        vec3 hotCol = mix(fieryMid, uInnerColor, smoothstep(0.56, 0.90, fbm));
        float heatMask = smoothstep(0.32 + uProgress * 0.32, 0.78, fbm) * (1.0 - uProgress * 0.55);
        vec3 col = mix(darkSmoke, hotCol * (1.28 - uProgress * 0.55), heatMask);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

// Procedural Fresnel Shield Bubble Material (flashes cleanly on impact)
function createShieldBubbleMaterial(THREE, colorHex) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: 0.22 },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.6);
        float pulse = 0.88 + 0.12 * sin(uTime * 5.0);
        float alpha = fresnel * uIntensity * pulse;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor * 2.1, alpha);
      }
    `,
  });
}

// Build rich procedural fallback ships if GLB fails or while loading
function buildProceduralEnemyMesh(THREE, type) {
  const group = new THREE.Group();
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1a1f24,
    metalness: 0.85,
    roughness: 0.34,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x3b4942,
    emissive: 0x0e3b1c,
    metalness: 0.78,
    roughness: 0.3,
  });
  const felMat = new THREE.MeshBasicMaterial({ color: 0x4eff7b });

  if (type === 'battleship') {
    const core = new THREE.Mesh(new THREE.BoxGeometry(16, 10, 48), obsidianMat);
    group.add(core);
    const prow = new THREE.Mesh(new THREE.ConeGeometry(9.5, 22, 4), obsidianMat);
    prow.rotation.x = -Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.position.z = -34;
    group.add(prow);
    // Flanking demonic citadel blades
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(18, 4, 28), trimMat);
      wing.position.set(s * 16, 1, 2);
      wing.rotation.z = s * 0.2;
      group.add(wing);
      // Glowing green engine ring
      const engRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.85, 8, 20), felMat);
      engRing.position.set(s * 11, 0, 24);
      group.add(engRing);
    }
    const centerRing = new THREE.Mesh(new THREE.TorusGeometry(5.6, 1.0, 10, 24), felMat);
    centerRing.position.set(0, 0, 25);
    group.add(centerRing);
    const reactor = new THREE.Mesh(new THREE.SphereGeometry(5.2, 16, 14), felMat);
    reactor.position.set(0, 2, -6);
    group.add(reactor);
  } else if (type === 'corvette') {
    const hull = new THREE.Mesh(new THREE.ConeGeometry(3.8, 16, 5), obsidianMat);
    hull.rotation.x = -Math.PI / 2;
    group.add(hull);
    for (const s of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.1, 7.5), trimMat);
      fin.position.set(s * 5.2, -0.4, 2.4);
      fin.rotation.z = -s * 0.25;
      group.add(fin);
      const pod = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), felMat);
      pod.position.set(s * 6.5, 0, 4.5);
      group.add(pod);
    }
  } else {
    // Immortal Squadron Fighter
    const body = new THREE.Mesh(new THREE.ConeGeometry(2.2, 11, 4), obsidianMat);
    body.rotation.x = -Math.PI / 2;
    body.rotation.y = Math.PI / 4;
    group.add(body);
    for (const s of [-1, 1]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 3.6), trimMat);
      blade.position.set(s * 3.8, 0, 1.2);
      blade.rotation.y = s * 0.35;
      blade.rotation.z = -s * 0.18;
      group.add(blade);
    }
    const engine = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8), felMat);
    engine.position.z = 5.2;
    group.add(engine);
  }
  return group;
}

const ENEMY_SPECS = {
  fighter: {
    name: 'Immortal Squadron Fighter',
    modelUrl: '/src/models/immortal-squadron-fighter.glb',
    fallbackUrl: null,
    targetScale: 13.5,
    rotationY: Math.PI,
    radius: 7.5,
    maxHp: 58,
    maxShield: 25,
    speed: 105,
    turnRate: 2.35,
    fireRate: 1.55,
    projectileSpeed: 290,
    damage: 7,
    score: 150,
    debrisCount: 14,
  },
  corvette: {
    name: 'Legion Fel Corvette',
    modelUrl: '/src/models/immortal-squadron-fighter.glb',
    fallbackUrl: null,
    targetScale: 21,
    rotationY: Math.PI,
    radius: 12.5,
    maxHp: 135,
    maxShield: 65,
    speed: 78,
    turnRate: 1.45,
    fireRate: 1.2,
    projectileSpeed: 270,
    damage: 11,
    score: 350,
    debrisCount: 16,
  },
  battleship: {
    name: 'Legion Command Battleship',
    modelUrl: 'https://models.wowcosmos.com/showcase/the-fel-hammer.glb',
    fallbackUrl: '/src/models/legion-destroyer.glb',
    targetScale: 105,
    rotationY: Math.PI,
    radius: 44,
    maxHp: 560,
    maxShield: 240,
    speed: 26,
    turnRate: 0.38,
    fireRate: 2.8,
    projectileSpeed: 210,
    damage: 18,
    score: 1250,
    debrisCount: 28,
  },
};

export function createCombatSystem({
  THREE,
  scene,
  audio,
  loader,
  onCameraTrauma,
  onExplosionFlash,
  onEnemyDestroyed,
  onPlayerDamaged,
} = {}) {
  const enemies = [];
  const projectiles = [];
  const missiles = [];
  const explosions = [];
  const debrisPieces = [];
  const embers = [];
  const ultimates = [];
  const warpRings = [];

  let nextEnemyId = 1;
  let lockedTargetId = null;

  // Shared geometries & materials for pooled VFX
  const boltGeo = new THREE.CylinderGeometry(0.28, 0.28, 12, 6);
  boltGeo.rotateX(Math.PI / 2);
  const boltHaloGeo = new THREE.CylinderGeometry(0.72, 0.72, 14, 6);
  boltHaloGeo.rotateX(Math.PI / 2);

  const meteorGeo = new THREE.IcosahedronGeometry(2.6, 1);
  const missileGeo = new THREE.ConeGeometry(0.65, 4.8, 6);
  missileGeo.rotateX(-Math.PI / 2);

  const shockRingGeo = new THREE.PlaneGeometry(2, 2);
  const cloudGeo = new THREE.IcosahedronGeometry(1, 3);
  const coreFlashGeo = new THREE.SphereGeometry(1, 16, 14);
  const emberGeo = new THREE.BoxGeometry(0.22, 0.22, 3.8);

  // 4 distinct faceted metallic hull-plate geometries for physical shattering
  const shardGeos = [
    new THREE.BoxGeometry(2.6, 0.36, 1.85),
    new THREE.BoxGeometry(1.9, 0.48, 2.35),
    new THREE.ConeGeometry(1.15, 2.4, 4),
    new THREE.OctahedronGeometry(1.15, 0),
  ];

  // Cached GLB templates (loaded once & cloned cleanly with SkeletonUtils/clone fallback)
  const templateCache = new Map();

  async function loadEnemyTemplate(type) {
    if (!loader) return null;
    if (templateCache.has(type)) return templateCache.get(type);
    const spec = ENEMY_SPECS[type];
    const promise = (async () => {
      const urls = [spec.modelUrl, spec.fallbackUrl].filter(Boolean);
      for (const url of urls) {
        try {
          const gltf = await new Promise((resolve, reject) => {
            loader.load(url, resolve, undefined, reject);
          });
          if (gltf?.scene) return gltf;
        } catch {
          // Try next fallback URL
        }
      }
      return null;
    })();
    templateCache.set(type, promise);
    return promise;
  }

  // Reusable scratch vectors
  const tmpV1 = new THREE.Vector3();
  const tmpV2 = new THREE.Vector3();
  const tmpV3 = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const upAxis = new THREE.Vector3(0, 1, 0);
  const forwardAxis = new THREE.Vector3(0, 0, -1);

  // ── WARP RING PORTAL VFX ──────────────────────────────────────────────
  function spawnWarpRing(position, radius = 34, colorHex = 0x42ff76) {
    const group = new THREE.Group();
    group.position.copy(position);
    const mat = createShockwaveMaterial(THREE, colorHex);
    const ring = new THREE.Mesh(shockRingGeo, mat);
    ring.scale.setScalar(radius);
    group.add(ring);

    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.72, radius * 0.045, 10, 32),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    group.add(torus);
    scene.add(group);
    warpRings.push({ group, mat, torus, age: 0, maxAge: 2.1, radius });
  }

  // Properly clone glTF scenes with SkinnedMesh + Skeleton bones so enemies never vanish at world origin!
  function cloneSkinnedEnemyScene(source) {
    const sourceLookup = new Map();
    const cloneLookup = new Map();
    const clone = source.clone(true);
    const pair = (a, b) => {
      sourceLookup.set(b, a);
      cloneLookup.set(a, b);
      for (let i = 0; i < a.children.length; i++) pair(a.children[i], b.children[i]);
    };
    pair(source, clone);
    clone.traverse((node) => {
      if (!node.isSkinnedMesh) return;
      const srcMesh = sourceLookup.get(node);
      const srcSkel = srcMesh?.skeleton;
      if (!srcSkel) return;
      const bones = srcSkel.bones.map((b) => cloneLookup.get(b) || b);
      const invs = srcSkel.boneInverses.map((m) => m.clone());
      const SkeletonCtor = THREE.Skeleton || srcSkel.constructor;
      node.bind(new SkeletonCtor(bones, invs), srcMesh.bindMatrix.clone());
    });
    return clone;
  }

  // ── PHYSICAL FRACTURING INTO TUMBLING 3D PIECES ───────────────────────
  function spawnFracturedDebris(origin, count, scale, isCapital) {
    const moltenColor = isCapital ? 0xff7c2a : 0xff9434;

    for (let i = 0; i < count; i++) {
      const pieceGroup = new THREE.Group();
      pieceGroup.position.copy(origin);
      if (isCapital) {
        pieceGroup.position.x += (Math.random() - 0.5) * 18;
        pieceGroup.position.y += (Math.random() - 0.5) * 12;
        pieceGroup.position.z += (Math.random() - 0.5) * 22;
      }

      const geo = shardGeos[i % shardGeos.length];
      // Charred forged-metal armor chunks (dark silhouette with hot molten fracture glint — never flat pastel boxes!)
      const armorMat = new THREE.MeshStandardMaterial({
        color: 0x181f29,
        emissive: i % 3 === 0 ? 0x9e3b12 : 0x1a3024,
        emissiveIntensity: i % 3 === 0 ? 0.28 : 0.14,
        metalness: 0.90,
        roughness: 0.34,
        transparent: true,
        opacity: 1,
      });

      const chunk = new THREE.Mesh(geo, armorMat);
      const chunkScale = scale * (0.28 + Math.random() * 0.40);
      chunk.scale.set(
        chunkScale * (0.75 + Math.random() * 0.55),
        chunkScale * (0.22 + Math.random() * 0.28),
        chunkScale * (0.75 + Math.random() * 0.60),
      );
      pieceGroup.add(chunk);

      // Subtle glowing ember pinpoint on severed hull edge (NOT a big flat box!)
      const seamMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xff9b38 : 0x52ff7d,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const seam = new THREE.Mesh(coreFlashGeo, seamMat);
      seam.scale.setScalar(0.18 * chunkScale);
      seam.position.set(0.45 * chunkScale, 0.04 * chunkScale, 0);
      pieceGroup.add(seam);

      scene.add(pieceGroup);

      // Outward radial blast velocity + random 3-axis angular tumble
      const dir = new THREE.Vector3(
        Math.random() - 0.5,
        Math.random() - 0.5,
        Math.random() - 0.5,
      ).normalize();
      const speed = (isCapital ? 48 : 34) + Math.random() * (isCapital ? 88 : 65);

      debrisPieces.push({
        group: pieceGroup,
        armorMat,
        seamMat,
        vel: dir.multiplyScalar(speed),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 5.2,
          (Math.random() - 0.5) * 5.2,
          (Math.random() - 0.5) * 5.2,
        ),
        age: 0,
        maxAge: 4.2 + Math.random() * 1.9,
        emberCooldown: Math.random() * 0.08,
        emberColor: i % 2 === 0 ? moltenColor : 0xff9436,
      });
    }
  }

  // ── STREAKING SPARKS / EMBERS ─────────────────────────────────────────
  function spawnEmberBurst(origin, count, speedRange, colorA = 0x7eff96, colorB = 0xffae42, maxLife = 1.4) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : (i % 2 === 0 ? colorA : colorB),
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(emberGeo, mat);
      mesh.position.copy(origin);
      const dir = new THREE.Vector3(
        Math.random() - 0.5,
        Math.random() - 0.5,
        Math.random() - 0.5,
      ).normalize();
      const spd = speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);
      const vel = dir.multiplyScalar(spd);
      mesh.lookAt(tmpV1.copy(origin).add(vel));
      const s = 0.45 + Math.random() * 1.05;
      mesh.scale.set(s, s, s * (1.2 + Math.random() * 1.8));
      scene.add(mesh);
      embers.push({
        mesh,
        mat,
        vel,
        age: 0,
        maxAge: maxLife * (0.55 + Math.random() * 0.75),
      });
    }
  }

  // ── AAA MULTI-LAYERED EXPLOSION VFX ───────────────────────────────────
  function spawnExplosion({
    position,
    scale = 1.0,
    isCapital = false,
    debrisCount = 0,
    innerColor = 0xd8ff9c,
    outerColor = 0x35e86a,
    ringColor = 0x6dff8e,
    playerPos = null,
    silent = false,
  }) {
    const group = new THREE.Group();
    group.position.copy(position);

    // 1. Brief controlled HDR contact flash (fast 0.20s decay — preserves hull & debris readability!)
    const coreMat = new THREE.MeshBasicMaterial({
      color: innerColor,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreFlash = new THREE.Mesh(coreFlashGeo, coreMat);
    coreFlash.scale.setScalar(1.8 * scale);
    group.add(coreFlash);

    // 2. Single crisp expanding shockwave ring with fast falloff (never atom-logo hoops!)
    const ringMatA = createShockwaveMaterial(THREE, ringColor);
    const ringA = new THREE.Mesh(shockRingGeo, ringMatA);
    ringA.rotation.set(0.35 + Math.random() * 0.4, Math.random() * 0.5, 0);
    group.add(ringA);

    const ringMatB = createShockwaveMaterial(THREE, isCapital ? 0xffb84d : outerColor);
    ringMatB.uniforms.uProgress.value = 1.0;
    const ringB = new THREE.Mesh(shockRingGeo, ringMatB);
    ringB.visible = false;
    group.add(ringB);

    // 3. Volumetric turbulent fiery-orange + molten-core + dark-smoke expansion cloud
    const cloudMat = createPlasmaCloudMaterial(THREE, 0xfff0b0, outerColor);
    const cloud = new THREE.Mesh(cloudGeo, cloudMat);
    cloud.scale.setScalar(3.4 * scale);
    group.add(cloud);

    // 4. Transient explosion PointLight illuminating nearby hulls & cockpit
    const light = new THREE.PointLight(ringColor, (isCapital ? 14 : 8) * scale, 220 * scale, 1.5);
    group.add(light);

    scene.add(group);

    explosions.push({
      group,
      coreFlash,
      coreMat,
      ringA,
      ringMatA,
      ringB,
      ringMatB,
      cloud,
      cloudMat,
      light,
      scale,
      isCapital,
      age: 0,
      maxAge: isCapital ? 2.4 : 1.45,
    });

    // 5. Burst of 90+ streaking hot sparks/embers
    const sparkCount = isCapital ? 140 : Math.max(92, Math.round(92 * scale));
    spawnEmberBurst(
      position,
      sparkCount,
      isCapital ? [55, 240] : [35, 145],
      ringColor,
      0xffb44c,
      isCapital ? 2.2 : 1.35,
    );

    // 6. Physical shattering into tumbling 3D fractured debris pieces
    if (debrisCount > 0) {
      spawnFracturedDebris(position, debrisCount, isCapital ? 4.4 : 1.65, isCapital);
    }

    // 7. Distance-attenuated camera trauma shake + cockpit interior flash + sub-bass audio
    const dist = playerPos ? position.distanceTo(playerPos) : 120;
    const atten = Math.max(0.08, Math.min(1.0, 1.0 - dist / (isCapital ? 1100 : 520)));
    if (onCameraTrauma) {
      onCameraTrauma((isCapital ? 0.95 : 0.42) * atten);
    }
    if (onExplosionFlash) {
      onExplosionFlash(ringColor, (isCapital ? 1.35 : 0.72) * atten);
    }
    if (!silent && audio) {
      audio.playExplosion?.(Boolean(isCapital));
    }
  }

  // ── SPAWN ENEMY VESSEL ────────────────────────────────────────────────
  function spawnEnemy(type = 'fighter', position = new THREE.Vector3(0, 0, -240), { withWarp = false } = {}) {
    const spec = ENEMY_SPECS[type] || ENEMY_SPECS.fighter;
    const root = new THREE.Group();
    root.position.copy(position);

    const visualHolder = new THREE.Group();
    root.add(visualHolder);

    // Start immediately with sculpted procedural hero mesh so enemies appear instantaneously
    const fallbackMesh = buildProceduralEnemyMesh(THREE, type);
    visualHolder.add(fallbackMesh);

    // Fresnel shield bubble around enemy (flashes bright on shield impacts!)
    const shieldMat = createShieldBubbleMaterial(THREE, type === 'battleship' ? 0x4dff7d : 0x62d6ff);
    const shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(spec.radius * 1.15, 20, 16),
      shieldMat,
    );
    shieldMesh.visible = spec.maxShield > 0;
    root.add(shieldMesh);

    scene.add(root);

    if (withWarp) {
      spawnWarpRing(position, spec.radius * 1.45, 0x42ff76);
    }

    const enemy = {
      id: nextEnemyId++,
      type,
      name: spec.name,
      root,
      visualHolder,
      shieldMesh,
      shieldMat,
      shieldFlash: 0,
      position: root.position,
      quaternion: root.quaternion,
      velocity: new THREE.Vector3(),
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      shield: spec.maxShield,
      maxShield: spec.maxShield,
      radius: spec.radius,
      speed: spec.speed,
      turnRate: spec.turnRate,
      fireRate: spec.fireRate,
      fireCooldown: 0.9 + Math.random() * 1.4,
      barrageCooldown: 4.5 + Math.random() * 2.5,
      projectileSpeed: spec.projectileSpeed,
      damage: spec.damage,
      score: spec.score,
      debrisCount: spec.debrisCount,
      alive: true,
      state: 'active', // 'active' | 'dying' | 'dead'
      deathTimer: 0,
      nextChainBlast: 0,
      strafeSeed: Math.random() * Math.PI * 2,
      animController: null,
    };

    // Asynchronously upgrade visual to real extracted WoW GLB + authentic animations
    loadEnemyTemplate(type).then((gltf) => {
      if (!gltf || enemy.state === 'dead') return;
      // Center raw mesh geometry INSIDE a clean local pivot wrapper BEFORE scaling/rotating!
      // Use cloneSkinnedEnemyScene() so SkinnedMesh skeletons remain bound to cloned bones!
      const model = cloneSkinnedEnemyScene(gltf.scene);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      const scaleFactor = spec.targetScale / maxDim;
      model.position.sub(center);
      model.traverse((child) => {
        if (child.isMesh && child.material) {
          child.frustumCulled = false;
        }
      });

      const pivot = new THREE.Group();
      pivot.scale.setScalar(scaleFactor);
      pivot.rotation.y = spec.rotationY;
      pivot.add(model);

      if (type === 'battleship') {
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x4eff7b,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
        });
        for (const s of [-1, 0, 1]) {
          const r = new THREE.Mesh(new THREE.TorusGeometry(s === 0 ? 5.8 : 3.8, 0.7, 8, 22), ringMat);
          r.position.set(s * 12, 0, spec.radius * 0.72);
          visualHolder.add(r);
        }
      }

      visualHolder.remove(fallbackMesh);
      visualHolder.add(pivot);

      if (gltf.animations && gltf.animations.length > 0) {
        enemy.animController = createModelAnimController(THREE, model, gltf.animations);
      }
    }).catch(() => {});

    enemies.push(enemy);
    return enemy;
  }

  function spawnWave({ center, count = 4, includeBattleship = false, includeCorvette = true } = {}) {
    const origin = center ? center.clone() : new THREE.Vector3(0, 0, -280);
    const spawned = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 160 + Math.random() * 140;
      const pos = new THREE.Vector3(
        origin.x + Math.cos(angle) * dist,
        origin.y + (Math.random() - 0.5) * 90,
        origin.z + Math.sin(angle) * dist,
      );
      const type = includeCorvette && i === 0 && count >= 3 ? 'corvette' : 'fighter';
      spawned.push(spawnEnemy(type, pos, { withWarp: true }));
    }
    if (includeBattleship) {
      const capPos = origin.clone().add(new THREE.Vector3(0, 32, -160));
      spawned.push(spawnEnemy('battleship', capPos, { withWarp: true }));
    }
    return spawned;
  }

  // ── PLAYER WEAPONS ────────────────────────────────────────────────────
  function fireProjectile({
    origin,
    direction,
    speed = 540,
    damage = 22,
    color = 0xffd76e,
    fromPlayer = true,
    isMeteor = false,
  }) {
    const group = new THREE.Group();
    group.position.copy(origin);

    if (isMeteor) {
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xbaff96 });
      const shellMat = new THREE.MeshBasicMaterial({
        color: 0x3eff6c,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const core = new THREE.Mesh(meteorGeo, coreMat);
      const shell = new THREE.Mesh(meteorGeo, shellMat);
      shell.scale.setScalar(1.48);
      group.add(core, shell);
    } else {
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const haloMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      group.add(new THREE.Mesh(boltGeo, coreMat), new THREE.Mesh(boltHaloGeo, haloMat));
      group.lookAt(tmpV1.copy(origin).add(direction));
    }

    scene.add(group);
    projectiles.push({
      group,
      velocity: direction.clone().normalize().multiplyScalar(speed),
      damage,
      fromPlayer,
      isMeteor,
      color,
      age: 0,
      maxAge: isMeteor ? 4.2 : 2.3,
    });
  }

  function firePrimary({ shipPos, shipQuat, color = 0xffd76e, damage = 24, dual = true }) {
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(shipQuat);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(shipQuat);
    const offsets = dual ? [-3.4, 3.4] : [0];
    for (const ox of offsets) {
      const origin = shipPos.clone().addScaledVector(forward, 7.5).addScaledVector(right, ox);
      fireProjectile({
        origin,
        direction: forward,
        speed: 580,
        damage: dual ? damage * 0.62 : damage,
        color,
        fromPlayer: true,
      });
    }
    (audio?.playWeaponFire || audio?.playLaser)?.();
  }

  function fireHomingMissile({ shipPos, shipQuat, target, color = 0xffc857, damage = 78 }) {
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(shipQuat);
    const origin = shipPos.clone().addScaledVector(forward, 8.5);
    const group = new THREE.Group();
    group.position.copy(origin);
    const body = new THREE.Mesh(
      missileGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(1.3, 10, 8),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glow.position.z = 2.4;
    group.add(body, glow);
    group.lookAt(tmpV1.copy(origin).add(forward));
    scene.add(group);

    missiles.push({
      group,
      velocity: forward.clone().multiplyScalar(250),
      target: target && target.alive ? target : findNearestEnemy(shipPos, forward),
      color,
      damage,
      age: 0,
      maxAge: 5.2,
      trailTimer: 0,
    });
    (audio?.playMissileLaunch || audio?.playMissile)?.();
  }

  // ── 4 SIGNATURE ULTIMATES [E] ─────────────────────────────────────────
  function triggerUltimate({ type = 'lights-judgment', shipPos, shipQuat, color = 0xffdf70 }) {
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(shipQuat);
    audio?.playUltimate?.(type);

    if (type === 'lights-judgment') {
      // Massive blinding golden orbital laser beam slicing across space from prow!
      const length = 760;
      const group = new THREE.Group();
      group.position.copy(shipPos).addScaledVector(forward, 12);
      group.quaternion.copy(shipQuat);

      const coreGeo = new THREE.CylinderGeometry(2.6, 4.2, length, 12, 1, true);
      coreGeo.rotateX(Math.PI / 2);
      coreGeo.translate(0, 0, -length / 2);
      const coreMesh = new THREE.Mesh(
        coreGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfffce0,
          transparent: true,
          opacity: 0.96,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      const sheathGeo = new THREE.CylinderGeometry(7.8, 12.5, length, 14, 1, true);
      sheathGeo.rotateX(Math.PI / 2);
      sheathGeo.translate(0, 0, -length / 2);
      const sheathMesh = new THREE.Mesh(
        sheathGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffc845,
          transparent: true,
          opacity: 0.58,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      group.add(coreMesh, sheathMesh);

      // Pulsing golden shockwave rings spaced along the beam
      for (let i = 1; i <= 5; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(11 + i * 2.2, 0.9, 8, 24),
          new THREE.MeshBasicMaterial({
            color: 0xffe484,
            transparent: true,
            opacity: 0.82,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        ring.position.z = -i * 115;
        group.add(ring);
      }

      scene.add(group);
      onCameraTrauma?.(0.55);
      onExplosionFlash?.(0xffdf70, 1.0);
      ultimates.push({
        type,
        group,
        age: 0,
        maxAge: 2.3,
        damageTick: 0,
        length,
      });
    } else if (type === 'fel-nova') {
      // Expanding emerald-gold chaos blast wave incinerating nearby fighters!
      const group = new THREE.Group();
      group.position.copy(shipPos);

      const sphereMat = createPlasmaCloudMaterial(THREE, 0xfff08a, 0x35ff6c);
      const sphere = new THREE.Mesh(cloudGeo, sphereMat);
      sphere.scale.setScalar(18);
      group.add(sphere);

      const ringMat = createShockwaveMaterial(THREE, 0x4dff78);
      const ring = new THREE.Mesh(shockRingGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      group.add(ring);

      scene.add(group);
      onCameraTrauma?.(0.75);
      onExplosionFlash?.(0x4dff78, 1.15);
      spawnEmberBurst(shipPos, 110, [80, 260], 0x52ff7d, 0xffe169, 1.8);

      // Instant heavy radial damage blast
      for (const e of enemies) {
        if (!e.alive) continue;
        const d = e.position.distanceTo(shipPos);
        if (d < 360) {
          damageEnemy(e, 220 * (1 - d / 440), shipPos);
        }
      }
      ultimates.push({ type, group, sphere, sphereMat, ring, ringMat, age: 0, maxAge: 1.85 });
    } else if (type === 'arcane-singularity') {
      // Gravity-pulling violet vortex orb that implodes enemies!
      const center = shipPos.clone().addScaledVector(forward, 170);
      const group = new THREE.Group();
      group.position.copy(center);

      const core = new THREE.Mesh(
        new THREE.SphereGeometry(12, 20, 16),
        new THREE.MeshBasicMaterial({ color: 0x16072b }),
      );
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(18, 20, 16),
        createShieldBubbleMaterial(THREE, 0xb874ff),
      );
      const disk = new THREE.Mesh(
        new THREE.TorusGeometry(28, 2.6, 10, 36),
        new THREE.MeshBasicMaterial({
          color: 0x76e8ff,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      disk.rotation.x = Math.PI * 0.42;
      group.add(core, halo, disk);
      scene.add(group);
      ultimates.push({ type, group, disk, center, age: 0, maxAge: 3.1, imploded: false });
    } else {
      // phase-barrage: Rapid-fire 8-missile lock-on swarm!
      const liveEnemies = enemies.filter(e => e.alive);
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(shipQuat);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(shipQuat);
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const spreadDir = forward.clone()
          .addScaledVector(right, Math.cos(angle) * 0.34)
          .addScaledVector(up, Math.sin(angle) * 0.26)
          .normalize();
        const origin = shipPos.clone()
          .addScaledVector(forward, 9)
          .addScaledVector(right, Math.cos(angle) * 5)
          .addScaledVector(up, Math.sin(angle) * 3);
        const tgt = liveEnemies.length ? liveEnemies[i % liveEnemies.length] : null;
        const group = new THREE.Group();
        group.position.copy(origin);
        group.add(
          new THREE.Mesh(missileGeo, new THREE.MeshBasicMaterial({ color: 0xffffff })),
          new THREE.Mesh(
            new THREE.SphereGeometry(1.25, 8, 8),
            new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
          ),
        );
        scene.add(group);
        missiles.push({
          group,
          velocity: spreadDir.multiplyScalar(225 + (i % 3) * 20),
          target: tgt,
          color,
          damage: 62,
          age: -i * 0.05,
          maxAge: 5.5,
          trailTimer: 0,
        });
      }
      onCameraTrauma?.(0.32);
    }
  }

  // ── DAMAGE & DEATH / CHAIN-DETONATION ─────────────────────────────────
  function damageEnemy(enemy, amount, playerPos) {
    if (!enemy || !enemy.alive || enemy.state !== 'active') return;
    let remaining = amount;

    if (enemy.shield > 0) {
      const absorbed = Math.min(enemy.shield, remaining);
      enemy.shield -= absorbed;
      remaining -= absorbed;
      enemy.shieldFlash = 1.0;
      if (enemy.shield <= 0) {
        enemy.shieldMesh.visible = false;
      }
    }
    if (remaining > 0) {
      enemy.hp -= remaining;
    }

    if (enemy.hp <= 0) {
      enemy.hp = 0;
      if (enemy.type === 'battleship') {
        // Capital Ship 1.6s dramatic Chain-Detonation Sequence + Death glTF animation!
        enemy.state = 'dying';
        enemy.deathTimer = 0;
        enemy.nextChainBlast = 0.05;
        enemy.animController?.playOneShot('Death', { holdEnd: true, fade: 0.12 });
        if (lockedTargetId === enemy.id) lockedTargetId = null;
      } else {
        // Fighter / Corvette immediate physical shattering into 12–16 tumbling 3D pieces!
        enemy.alive = false;
        enemy.state = 'dead';
        enemy.animController?.playOneShot('Death', { holdEnd: true, fade: 0.06 });
        spawnExplosion({
          position: enemy.position.clone(),
          scale: enemy.type === 'corvette' ? 1.55 : 1.05,
          isCapital: false,
          debrisCount: enemy.debrisCount,
          playerPos,
        });
        cleanupEnemy(enemy);
        onEnemyDestroyed?.(enemy);
      }
    }
  }

  function cleanupEnemy(enemy) {
    scene.remove(enemy.root);
    enemy.animController?.dispose?.();
    if (lockedTargetId === enemy.id) lockedTargetId = null;
  }

  // ── TARGET LOCKING & PREDICTIVE LEAD PIP ──────────────────────────────
  function findNearestEnemy(origin, forwardDir = null) {
    let best = null;
    let bestScore = Infinity;
    for (const e of enemies) {
      if (!e.alive || e.state !== 'active') continue;
      const dist = e.position.distanceTo(origin);
      let score = dist;
      if (forwardDir) {
        tmpV1.copy(e.position).sub(origin).normalize();
        const dot = tmpV1.dot(forwardDir);
        score *= (1.45 - dot * 0.55);
      }
      if (score < bestScore) {
        bestScore = score;
        best = e;
      }
    }
    return best;
  }

  function cycleTarget(playerPos, forwardDir) {
    const live = enemies.filter(e => e.alive && e.state === 'active');
    if (live.length === 0) {
      lockedTargetId = null;
      return null;
    }
    live.sort((a, b) => a.position.distanceTo(playerPos) - b.position.distanceTo(playerPos));
    const idx = live.findIndex(e => e.id === lockedTargetId);
    const next = live[(idx + 1) % live.length] || findNearestEnemy(playerPos, forwardDir);
    lockedTargetId = next ? next.id : null;
    return next;
  }

  function getActiveTarget(playerPos, forwardDir) {
    let target = enemies.find(e => e.id === lockedTargetId && e.alive && e.state === 'active');
    if (!target) {
      target = findNearestEnemy(playerPos, forwardDir);
      lockedTargetId = target ? target.id : null;
    }
    return target || null;
  }

  function projectToScreen(worldPos, camera, width, height) {
    tmpV3.copy(worldPos).project(camera);
    const inFront = tmpV3.z < 1.0;
    const x = (tmpV3.x * 0.5 + 0.5) * width;
    const y = (-tmpV3.y * 0.5 + 0.5) * height;
    return {
      x,
      y,
      inFront,
      onScreen: inFront && x >= 16 && x <= width - 16 && y >= 16 && y <= height - 16,
    };
  }

  function getHudTelemetry({ camera, playerPos, playerQuat, width, height }) {
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(playerQuat);
    const target = getActiveTarget(playerPos, forward);
    const markers = [];

    for (const e of enemies) {
      if (!e.alive || e.state === 'dead') continue;
      const proj = projectToScreen(e.position, camera, width, height);
      const dist = e.position.distanceTo(playerPos);
      const isLocked = target && e.id === target.id;
      let lead = null;
      if (isLocked && e.state === 'active') {
        const flightTime = Math.min(1.8, dist / 580);
        const leadPos = tmpV2.copy(e.position).addScaledVector(e.velocity, flightTime);
        lead = projectToScreen(leadPos, camera, width, height);
      }
      markers.push({
        id: e.id,
        name: e.name,
        type: e.type,
        dist,
        hpPct: e.hp / e.maxHp,
        shieldPct: e.maxShield > 0 ? e.shield / e.maxShield : 0,
        isLocked,
        screen: proj,
        lead,
      });
    }

    return {
      target,
      targetDistance: target ? target.position.distanceTo(playerPos) : null,
      markers,
      hostileCount: enemies.filter(e => e.alive && e.state !== 'dead').length,
    };
  }

  // ── MAIN COMBAT UPDATE LOOP ───────────────────────────────────────────
  function update(dt, { playerPos, playerQuat, playerRadius = 9, paused = false } = {}) {
    if (paused) return;
    const safeDt = Math.min(0.05, Math.max(0.001, dt));

    // 1. Update Enemies & AI Squadrons
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.state === 'dead') {
        enemies.splice(i, 1);
        continue;
      }

      e.animController?.update(safeDt);

      // Shield hit Fresnel decay
      if (e.shieldMat) {
        e.shieldMat.uniforms.uTime.value += safeDt;
        e.shieldFlash = Math.max(0, e.shieldFlash - safeDt * 3.8);
        e.shieldMat.uniforms.uIntensity.value = 0.14 + e.shieldFlash * 1.15;
      }

      // Capital Ship 1.6s Chain-Detonation Sequence!
      if (e.state === 'dying') {
        e.deathTimer += safeDt;
        e.nextChainBlast -= safeDt;
        // List and roll wildly during death throes
        e.root.rotation.z += safeDt * 0.42;
        e.root.rotation.x += safeDt * 0.18;
        e.position.y -= safeDt * 4.5;

        if (e.nextChainBlast <= 0 && e.deathTimer < 1.52) {
          e.nextChainBlast = 0.24 + Math.random() * 0.12;
          const blastPos = e.position.clone().add(new THREE.Vector3(
            (Math.random() - 0.5) * e.radius * 1.1,
            (Math.random() - 0.5) * e.radius * 0.55,
            (Math.random() - 0.5) * e.radius * 1.35,
          ));
          spawnExplosion({
            position: blastPos,
            scale: 0.95 + Math.random() * 0.55,
            isCapital: false,
            debrisCount: 3,
            innerColor: 0xffe98a,
            outerColor: 0x3eff6c,
            ringColor: 0x5eff88,
            playerPos,
          });
        }

        if (e.deathTimer >= 1.6) {
          e.alive = false;
          e.state = 'dead';
          // Colossal central reactor detonation + shattering into 28 tumbling pieces!
          spawnExplosion({
            position: e.position.clone(),
            scale: 3.1,
            isCapital: true,
            debrisCount: e.debrisCount,
            innerColor: 0xfff8b8,
            outerColor: 0x32ff66,
            ringColor: 0x6dff92,
            playerPos,
          });
          cleanupEnemy(e);
          onEnemyDestroyed?.(e);
          enemies.splice(i, 1);
        }
        continue;
      }

      // Active AI Flight Behavior
      if (playerPos) {
        tmpV1.copy(playerPos).sub(e.position);
        const dist = tmpV1.length();
        const dirToPlayer = tmpV1.normalize();

        if (e.type === 'battleship') {
          // Capital ship circles majestically at broadside range & launches Fel Meteor bombardments
          const desiredDir = dirToPlayer.clone();
          if (dist < 260) {
            desiredDir.cross(upAxis).normalize();
          }
          tmpQuat.setFromUnitVectors(forwardAxis, desiredDir);
          e.quaternion.slerp(tmpQuat, 1 - Math.exp(-e.turnRate * safeDt));
          const fwd = tmpV2.set(0, 0, -1).applyQuaternion(e.quaternion);
          e.velocity.copy(fwd).multiplyScalar(e.speed);
          e.position.addScaledVector(e.velocity, safeDt);

          // Heavy Fel Meteor Bombardment (triggers authentic WoW `Cast` animation!)
          e.barrageCooldown -= safeDt;
          if (e.barrageCooldown <= 0 && dist < 900) {
            e.barrageCooldown = 4.6 + Math.random() * 1.8;
            e.animController?.playOneShot('Cast', { fade: 0.16 });
            for (let m = 0; m < 4; m++) {
              const spread = new THREE.Vector3(
                (Math.random() - 0.5) * 0.16,
                (Math.random() - 0.5) * 0.14,
                (Math.random() - 0.5) * 0.16,
              );
              const origin = e.position.clone().add(new THREE.Vector3((m - 1.5) * 14, 4, 0));
              fireProjectile({
                origin,
                direction: dirToPlayer.clone().add(spread).normalize(),
                speed: e.projectileSpeed,
                damage: e.damage,
                color: 0x4eff78,
                fromPlayer: false,
                isMeteor: true,
              });
            }
          }
        } else {
          // Fighter & Corvette swarming dogfight AI (dive, strafe, break away when close)
          e.strafeSeed += safeDt * 1.3;
          const desiredDir = dirToPlayer.clone();
          if (dist < 115) {
            // Break off into dramatic banking evasion weave
            desiredDir.negate();
            desiredDir.x += Math.cos(e.strafeSeed) * 0.75;
            desiredDir.y += Math.sin(e.strafeSeed * 1.3) * 0.55;
            desiredDir.normalize();
          } else {
            desiredDir.x += Math.sin(e.strafeSeed) * 0.24;
            desiredDir.y += Math.cos(e.strafeSeed * 0.9) * 0.18;
            desiredDir.normalize();
          }

          tmpQuat.setFromUnitVectors(forwardAxis, desiredDir);
          e.quaternion.slerp(tmpQuat, 1 - Math.exp(-e.turnRate * safeDt));
          const fwd = tmpV2.set(0, 0, -1).applyQuaternion(e.quaternion);
          e.velocity.copy(fwd).multiplyScalar(e.speed);
          e.position.addScaledVector(e.velocity, safeDt);

          // Fire emerald fel bolts when facing player
          e.fireCooldown -= safeDt;
          if (e.fireCooldown <= 0 && dist < 560 && fwd.dot(dirToPlayer) > 0.72) {
            e.fireCooldown = e.fireRate * (0.8 + Math.random() * 0.5);
            const shots = e.type === 'corvette' ? [-4, 4] : [0];
            for (const offset of shots) {
              fireProjectile({
                origin: e.position.clone().add(new THREE.Vector3(offset, 0, 0)),
                direction: dirToPlayer.clone().add(new THREE.Vector3(
                  (Math.random() - 0.5) * 0.05,
                  (Math.random() - 0.5) * 0.05,
                  (Math.random() - 0.5) * 0.05,
                )).normalize(),
                speed: e.projectileSpeed,
                damage: e.damage,
                color: 0x4eff78,
                fromPlayer: false,
              });
            }
          }
        }
      }
    }

    // 2. Update Projectiles & Hit Detection
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.age += safeDt;
      p.group.position.addScaledVector(p.velocity, safeDt);
      if (p.isMeteor) {
        p.group.rotation.x += safeDt * 3.5;
        p.group.rotation.y += safeDt * 2.8;
      }

      let hit = false;
      if (p.fromPlayer) {
        for (const e of enemies) {
          if (!e.alive || e.state !== 'active') continue;
          if (p.group.position.distanceTo(e.position) <= e.radius + 5.5) {
            damageEnemy(e, p.damage, playerPos);
            spawnEmberBurst(p.group.position, 10, [18, 65], p.color, 0xffffff, 0.45);
            hit = true;
            break;
          }
        }
      } else if (playerPos) {
        const hitRad = p.isMeteor ? playerRadius + 5.5 : playerRadius + 2.5;
        if (p.group.position.distanceTo(playerPos) <= hitRad) {
          onPlayerDamaged?.(p.damage);
          spawnEmberBurst(p.group.position, 14, [20, 75], 0x4eff78, 0xffae42, 0.5);
          hit = true;
        }
      }

      if (hit || p.age >= p.maxAge) {
        scene.remove(p.group);
        projectiles.splice(i, 1);
      }
    }

    // 3. Update Homing Missiles & Particle Exhaust Ribbon
    for (let i = missiles.length - 1; i >= 0; i--) {
      const m = missiles[i];
      m.age += safeDt;
      if (m.age < 0) continue;

      if (m.target && m.target.alive && m.target.state === 'active') {
        const desired = tmpV1.copy(m.target.position).sub(m.group.position).normalize();
        const curDir = m.velocity.clone().normalize();
        curDir.lerp(desired, 1 - Math.exp(-5.8 * safeDt)).normalize();
        m.velocity.copy(curDir).multiplyScalar(340);
      }
      m.group.position.addScaledVector(m.velocity, safeDt);
      m.group.lookAt(tmpV2.copy(m.group.position).add(m.velocity));

      // Glowing exhaust ribbon particles
      m.trailTimer -= safeDt;
      if (m.trailTimer <= 0) {
        m.trailTimer = 0.025;
        spawnEmberBurst(m.group.position, 2, [4, 16], m.color, 0xffffff, 0.42);
      }

      let hit = false;
      for (const e of enemies) {
        if (!e.alive || e.state !== 'active') continue;
        if (m.group.position.distanceTo(e.position) <= e.radius + 7.5) {
          damageEnemy(e, m.damage, playerPos);
          spawnExplosion({
            position: m.group.position.clone(),
            scale: 0.65,
            isCapital: false,
            debrisCount: 0,
            innerColor: 0xfff5c0,
            outerColor: m.color,
            ringColor: m.color,
            playerPos,
          });
          hit = true;
          break;
        }
      }

      if (hit || m.age >= m.maxAge) {
        scene.remove(m.group);
        missiles.splice(i, 1);
      }
    }

    // 4. Update Signature Ultimates
    for (let i = ultimates.length - 1; i >= 0; i--) {
      const u = ultimates[i];
      u.age += safeDt;
      const t = Math.min(1, u.age / u.maxAge);

      if (u.type === 'lights-judgment' && playerPos && playerQuat) {
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(playerQuat);
        u.group.position.copy(playerPos).addScaledVector(fwd, 12);
        u.group.quaternion.copy(playerQuat);
        const pulse = (1 - t * 0.7) * (0.9 + Math.sin(u.age * 42) * 0.14);
        u.group.scale.set(pulse, pulse, 1);

        u.damageTick -= safeDt;
        if (u.damageTick <= 0) {
          u.damageTick = 0.12;
          for (const e of enemies) {
            if (!e.alive || e.state !== 'active') continue;
            tmpV1.copy(e.position).sub(playerPos);
            const along = tmpV1.dot(fwd);
            if (along > 0 && along < u.length) {
              tmpV2.copy(fwd).multiplyScalar(along);
              const perpDist = tmpV1.sub(tmpV2).length();
              if (perpDist < e.radius + 26) {
                damageEnemy(e, 46, playerPos);
                spawnEmberBurst(e.position, 8, [25, 95], 0xffe484, 0xffffff, 0.5);
              }
            }
          }
        }
      } else if (u.type === 'fel-nova') {
        u.sphere.scale.setScalar(18 + t * 240);
        u.sphereMat.uniforms.uTime.value = u.age;
        u.sphereMat.uniforms.uProgress.value = t;
        u.ring.scale.setScalar(26 + t * 340);
        u.ringMat.uniforms.uProgress.value = t;
        u.ringMat.uniforms.uOpacity.value = Math.max(0, 1 - t);
      } else if (u.type === 'arcane-singularity') {
        u.disk.rotation.z += safeDt * 5.2;
        u.group.scale.setScalar(1 + Math.sin(u.age * 8) * 0.08);
        for (const e of enemies) {
          if (!e.alive || e.state !== 'active') continue;
          const pullVec = tmpV1.copy(u.center).sub(e.position);
          const dist = pullVec.length();
          if (dist < 320 && dist > 16) {
            e.position.addScaledVector(pullVec.normalize(), (e.type === 'battleship' ? 28 : 95) * safeDt);
          }
        }
        if (!u.imploded && t > 0.85) {
          u.imploded = true;
          spawnExplosion({
            position: u.center.clone(),
            scale: 2.2,
            isCapital: true,
            debrisCount: 0,
            innerColor: 0xe6c8ff,
            outerColor: 0x7a4dff,
            ringColor: 0x76e8ff,
            playerPos,
          });
          for (const e of enemies) {
            if (!e.alive || e.state !== 'active') continue;
            if (e.position.distanceTo(u.center) < 260) {
              damageEnemy(e, 210, playerPos);
            }
          }
        }
      }

      if (u.age >= u.maxAge) {
        scene.remove(u.group);
        ultimates.splice(i, 1);
      }
    }

    // 5. Update Multi-Layered Explosions
    for (let i = explosions.length - 1; i >= 0; i--) {
      const ex = explosions[i];
      ex.age += safeDt;
      const t = Math.min(1, ex.age / ex.maxAge);

      // Fast crisp core flash spike & decay over 0.24s (never covers viewport in flat white!)
      const flashT = Math.min(1, ex.age / 0.24);
      const coreScale = (2.4 + flashT * (ex.isCapital ? 10.5 : 6.2)) * ex.scale;
      ex.coreFlash.scale.setScalar(coreScale);
      ex.coreMat.opacity = Math.max(0, 0.82 * (1 - flashT * flashT));

      // Dual tilted razor-sharp shockwave rings expanding crisply
      const ringRadius = (5 + Math.pow(t, 0.56) * (ex.isCapital ? 92 : 42)) * ex.scale;
      ex.ringA.scale.setScalar(ringRadius);
      ex.ringMatA.uniforms.uProgress.value = t;
      ex.ringMatA.uniforms.uOpacity.value = Math.max(0, 1 - t * 1.12);

      ex.ringB.scale.setScalar(ringRadius * 0.82);
      ex.ringMatB.uniforms.uProgress.value = t;
      ex.ringMatB.uniforms.uOpacity.value = Math.max(0, 1 - t * 1.22);

      // Volumetric turbulent plasma cloud (fiery emerald & molten orange, controlled radius)
      ex.cloud.scale.setScalar((4.2 + Math.pow(t, 0.6) * (ex.isCapital ? 28 : 15)) * ex.scale);
      ex.cloudMat.uniforms.uTime.value = ex.age;
      ex.cloudMat.uniforms.uProgress.value = t;

      // Transient PointLight flash decay
      ex.light.intensity = (ex.isCapital ? 14 : 8) * ex.scale * Math.pow(1 - t, 2.2);

      if (ex.age >= ex.maxAge) {
        scene.remove(ex.group);
        ex.coreMat.dispose();
        ex.ringMatA.dispose();
        ex.ringMatB.dispose();
        ex.cloudMat.dispose();
        explosions.splice(i, 1);
      }
    }

    // 6. Update Tumbling 3D Fractured Hull Debris Pieces + Trailing Embers
    for (let i = debrisPieces.length - 1; i >= 0; i--) {
      const d = debrisPieces[i];
      d.age += safeDt;
      const t = Math.min(1, d.age / d.maxAge);

      d.group.position.addScaledVector(d.vel, safeDt);
      d.vel.multiplyScalar(1 - safeDt * 0.28);
      d.group.rotation.x += d.rotVel.x * safeDt;
      d.group.rotation.y += d.rotVel.y * safeDt;
      d.group.rotation.z += d.rotVel.z * safeDt;

      // Cooling molten glow & clean fade-out near end of life
      d.armorMat.emissiveIntensity = Math.max(0.05, 1.55 * (1 - t * 1.15));
      d.seamMat.opacity = Math.max(0, 0.95 * (1 - t * 1.2));
      if (t > 0.72) {
        d.armorMat.opacity = Math.max(0, (1 - t) / 0.28);
      }

      // Emit persistent glowing ember trails while hot
      if (t < 0.75) {
        d.emberCooldown -= safeDt;
        if (d.emberCooldown <= 0) {
          d.emberCooldown = 0.11 + Math.random() * 0.09;
          spawnEmberBurst(d.group.position, 1, [2, 14], d.emberColor, 0xffaa44, 0.55);
        }
      }

      if (d.age >= d.maxAge) {
        scene.remove(d.group);
        d.armorMat.dispose();
        d.seamMat.dispose();
        debrisPieces.splice(i, 1);
      }
    }

    // 7. Update Streaking Embers / Sparks
    for (let i = embers.length - 1; i >= 0; i--) {
      const em = embers[i];
      em.age += safeDt;
      const t = Math.min(1, em.age / em.maxAge);
      em.mesh.position.addScaledVector(em.vel, safeDt);
      em.vel.multiplyScalar(1 - safeDt * 1.15);
      em.mat.opacity = Math.max(0, 1 - t * t);
      if (em.age >= em.maxAge) {
        scene.remove(em.mesh);
        em.mat.dispose();
        embers.splice(i, 1);
      }
    }

    // 8. Update Warp Rings
    for (let i = warpRings.length - 1; i >= 0; i--) {
      const w = warpRings[i];
      w.age += safeDt;
      const t = Math.min(1, w.age / w.maxAge);
      w.torus.rotation.z += safeDt * 2.2;
      w.group.scale.setScalar(1 + t * 0.45);
      w.mat.uniforms.uProgress.value = t;
      w.mat.uniforms.uOpacity.value = Math.sin(t * Math.PI);
      w.torus.material.opacity = Math.sin(t * Math.PI) * 0.9;
      if (w.age >= w.maxAge) {
        scene.remove(w.group);
        w.mat.dispose();
        w.torus.material.dispose();
        warpRings.splice(i, 1);
      }
    }
  }

  function clearAll() {
    for (const e of enemies) cleanupEnemy(e);
    enemies.length = 0;
    for (const p of projectiles) scene.remove(p.group);
    projectiles.length = 0;
    for (const m of missiles) scene.remove(m.group);
    missiles.length = 0;
    for (const u of ultimates) scene.remove(u.group);
    ultimates.length = 0;
    for (const ex of explosions) scene.remove(ex.group);
    explosions.length = 0;
    for (const d of debrisPieces) scene.remove(d.group);
    debrisPieces.length = 0;
    for (const em of embers) scene.remove(em.mesh);
    embers.length = 0;
    for (const wr of warpRings) scene.remove(wr.group);
    warpRings.length = 0;
    lockedTargetId = null;
  }

  return {
    enemies,
    spawnEnemy,
    spawnWave,
    spawnWarpRing,
    spawnExplosion,
    firePrimary,
    fireHomingMissile,
    triggerUltimate,
    damageEnemy,
    cycleTarget,
    getActiveTarget,
    getHudTelemetry,
    update,
    clearAll,
  };
}
