// Space Combat, AI Squadrons, Authentic WoW glTF Animations & AAA 10/10 Shattering VFX
// for Great Dark Beyond.

import { computeLeadPosition } from './flight-physics.js';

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
      uIntensity: { value: 0.15 },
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
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.8);
        float pulse = 0.88 + 0.12 * sin(uTime * 5.0);
        float alpha = fresnel * uIntensity * pulse;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor * 1.25, alpha);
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

const CAPITAL_BOSS_SPECS = {
  'legion-dreadnought': {
    bossType: 'legion-dreadnought',
    bossName: "Kil'jaeden's Wrath",
    bossTitle: 'Burning Legion Command Dreadnought',
    maxHp: 2200,
    maxShield: 900,
    radius: 92,
    shieldScale: [1.18, 0.72, 1.38],
    speed: 22,
    turnRate: 0.28,
    orbitRadius: 420,
    salvoCooldown: 3.1,
    projectileSpeed: 245,
    damage: 18,
    score: 4500,
    debrisCount: 36,
    primaryColor: 0x4eff7b,
    secondaryColor: 0xff8c2a,
    shieldColor: 0x4dff7d,
    boltColor: 0x4eff78,
    subsystems: [
      { key: 'port-shield', name: 'Port Shield Generator', role: 'shield', maxHp: 440, localOffset: [-62, 10, 8], hitRadius: 30, color: 0x4dff9e },
      { key: 'starboard-shield', name: 'Starboard Shield Generator', role: 'shield', maxHp: 440, localOffset: [62, 10, 8], hitRadius: 30, color: 0x4dff9e },
      { key: 'fel-core', name: 'Fel Core Conduit', role: 'core', maxHp: 850, localOffset: [0, 14, -18], hitRadius: 34, color: 0xffb838 },
    ],
  },
  'void-leviathan': {
    bossType: 'void-leviathan',
    bossName: "Dimensius's Herald",
    bossTitle: 'Void Singularity Leviathan',
    maxHp: 2400,
    maxShield: 1050,
    radius: 96,
    shieldScale: [1.08, 1.16, 1.18],
    speed: 20,
    turnRate: 0.26,
    orbitRadius: 440,
    salvoCooldown: 2.9,
    projectileSpeed: 255,
    damage: 19,
    score: 5000,
    debrisCount: 36,
    primaryColor: 0xd94cff,
    secondaryColor: 0x6236ff,
    shieldColor: 0xb866ff,
    boltColor: 0xe05cff,
    subsystems: [
      { key: 'void-anchor-alpha', name: 'Void Anchor Alpha', role: 'shield', maxHp: 480, localOffset: [-58, 16, -6], hitRadius: 30, color: 0xd966ff },
      { key: 'void-anchor-beta', name: 'Void Anchor Beta', role: 'shield', maxHp: 480, localOffset: [58, -12, -6], hitRadius: 30, color: 0xd966ff },
      { key: 'singularity-heart', name: 'Singularity Heart', role: 'core', maxHp: 920, localOffset: [0, 4, -22], hitRadius: 34, color: 0xff4ad9 },
    ],
  },
  'fel-carrier': {
    bossType: 'fel-carrier',
    bossName: "Inquisitor's Bastion",
    bossTitle: 'Shattered Abyss Orbital Carrier',
    maxHp: 2100,
    maxShield: 800,
    radius: 90,
    shieldScale: [1.24, 0.74, 1.32],
    speed: 20,
    turnRate: 0.25,
    orbitRadius: 430,
    salvoCooldown: 3.3,
    projectileSpeed: 240,
    damage: 17,
    score: 4200,
    debrisCount: 36,
    hangarInterval: 18,
    hangarWaveCap: 10,
    primaryColor: 0x4dff78,
    secondaryColor: 0xff6e2e,
    shieldColor: 0x52ff92,
    boltColor: 0x5eff72,
    subsystems: [
      { key: 'hangar-bay', name: 'Hangar Launch Bay', role: 'hangar', maxHp: 460, localOffset: [0, -18, 22], hitRadius: 32, color: 0xff9d38 },
      { key: 'fel-artillery', name: 'Fel Artillery Battery', role: 'weapon', maxHp: 440, localOffset: [50, 16, -12], hitRadius: 28, color: 0x54ff7a },
      { key: 'command-bridge', name: 'Command Bridge', role: 'core', maxHp: 820, localOffset: [0, 26, -30], hitRadius: 32, color: 0xffe066 },
    ],
  },
  'tempest-keep': {
    bossType: 'tempest-keep',
    bossName: 'TEMPEST KEEP: THE EYE',
    bossTitle: "Kael'thas Sunfury Dimensional Citadel",
    modelUrl: 'https://models.wowcosmos.com/showcase/tempest-keep.glb',
    targetScale: 188,
    rotationY: Math.PI,
    maxHp: 2500,
    maxShield: 1100,
    radius: 96,
    shieldScale: [1.22, 0.98, 1.22],
    speed: 18,
    turnRate: 0.24,
    orbitRadius: 440,
    salvoCooldown: 2.8,
    projectileSpeed: 260,
    damage: 19,
    score: 5200,
    debrisCount: 36,
    hangarInterval: 16,
    hangarWaveCap: 10,
    primaryColor: 0xf294ff,
    secondaryColor: 0xffb066,
    shieldColor: 0x7ce2ff,
    boltColor: 0xf294ff,
    subsystems: [
      { key: 'mechanar-shield', name: 'The Mechanar Shield Array', role: 'shield', maxHp: 500, localOffset: [-64, 8, 6], hitRadius: 32, color: 0x7ce2ff },
      { key: 'botanica-conduit', name: 'The Botanica Mana Conduit', role: 'weapon', maxHp: 500, localOffset: [64, 8, 6], hitRadius: 32, color: 0xf294ff },
      { key: 'arcatraz-vault', name: 'The Arcatraz Void Vault', role: 'core', maxHp: 960, localOffset: [0, 32, -10], hitRadius: 36, color: 0xffb066 },
    ],
  },
  'legion-flagship': {
    bossType: 'legion-flagship',
    bossName: 'Doombringer Command Ship',
    bossTitle: 'Legion Orbital Flagship',
    maxHp: 1900,
    maxShield: 750,
    radius: 86,
    shieldScale: [1.16, 0.76, 1.34],
    speed: 24,
    turnRate: 0.30,
    orbitRadius: 400,
    salvoCooldown: 3.2,
    projectileSpeed: 240,
    damage: 16,
    score: 3800,
    debrisCount: 36,
    primaryColor: 0x4eff7b,
    secondaryColor: 0xff9b38,
    shieldColor: 0x54e8ff,
    boltColor: 0x4eff78,
    subsystems: [
      { key: 'aegis-pylon', name: 'Aegis Shield Pylon', role: 'shield', maxHp: 420, localOffset: [-52, 14, 6], hitRadius: 28, color: 0x58e2ff },
      { key: 'broadside-battery', name: 'Broadside Battery', role: 'weapon', maxHp: 420, localOffset: [52, 8, -10], hitRadius: 28, color: 0xff8c38 },
      { key: 'command-core', name: 'Command Core', role: 'core', maxHp: 780, localOffset: [0, 18, -24], hitRadius: 32, color: 0xffd75e },
    ],
  },
};

function resolveBossType(systemId, explicitType) {
  if (explicitType && CAPITAL_BOSS_SPECS[explicitType]) return explicitType;
  const sys = String(systemId || '').toLowerCase();
  if (sys === 'outland-nether' || sys.includes('outland') || sys.includes('nether') || sys.includes('tempest')) {
    return 'tempest-keep';
  }
  if (sys.includes('argus') || sys.includes('cleaved') || sys.includes('pantheon')) {
    return 'legion-dreadnought';
  }
  if (sys.includes('void') || sys.includes('karesh')) {
    return 'void-leviathan';
  }
  if (sys.includes('mardum') || sys.includes('nathrezim')) {
    return 'fel-carrier';
  }
  return 'legion-flagship';
}

function getBossPhaseLabel(phase) {
  if (phase >= 3) return 'PHASE III · CRITICAL MELTDOWN';
  if (phase === 2) return 'PHASE II · CORE EXPOSED';
  return 'PHASE I · SHIELDS ACTIVE';
}

// Procedural multi-deck Cosmic Capital Boss 3D Hulls (dramatic silhouettes + animated rings/cores)
function buildCapitalBossMesh(THREE, spec) {
  const group = new THREE.Group();
  const animatedParts = { riftRings: [], spinCores: [] };
  const bossType = spec.bossType;

  if (bossType === 'void-leviathan') {
    const indigoMat = new THREE.MeshStandardMaterial({
      color: 0x160f2b,
      emissive: 0x260c4d,
      emissiveIntensity: 0.45,
      metalness: 0.82,
      roughness: 0.26,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x3b1b6e,
      emissive: 0x8b2be2,
      emissiveIntensity: 0.55,
      metalness: 0.65,
      roughness: 0.2,
    });
    const magentaGlow = new THREE.MeshBasicMaterial({ color: 0xf05cff });
    const voidCoreMat = new THREE.MeshBasicMaterial({ color: 0x12021f });

    // Colossal central faceted obelisk monolith
    const obelisk = new THREE.Mesh(new THREE.OctahedronGeometry(46, 0), indigoMat);
    obelisk.scale.set(0.85, 1.45, 1.85);
    group.add(obelisk);

    // Forward crystalline spire & lower inverted spire
    const upperSpire = new THREE.Mesh(new THREE.ConeGeometry(22, 82, 6), crystalMat);
    upperSpire.rotation.x = -Math.PI / 2;
    upperSpire.position.set(0, 6, -78);
    group.add(upperSpire);

    const dorsalFin = new THREE.Mesh(new THREE.ConeGeometry(16, 68, 4), indigoMat);
    dorsalFin.position.set(0, 52, 8);
    group.add(dorsalFin);

    const ventralFin = new THREE.Mesh(new THREE.ConeGeometry(14, 58, 4), indigoMat);
    ventralFin.rotation.x = Math.PI;
    ventralFin.position.set(0, -48, 8);
    group.add(ventralFin);

    // Floating side crystal pylons
    for (const s of [-1, 1]) {
      const pylon = new THREE.Mesh(new THREE.OctahedronGeometry(22, 0), crystalMat);
      pylon.scale.set(0.65, 1.5, 1.35);
      pylon.position.set(s * 54, s * 6, -4);
      pylon.rotation.z = s * 0.22;
      group.add(pylon);

      const fissure = new THREE.Mesh(new THREE.BoxGeometry(3.5, 36, 44), magentaGlow);
      fissure.position.set(s * 34, 0, -6);
      group.add(fissure);
    }

    // Dark singularity core orb with luminous halo
    const singCore = new THREE.Mesh(new THREE.SphereGeometry(18, 18, 14), voidCoreMat);
    singCore.position.set(0, 4, -22);
    group.add(singCore);

    // Orbiting Rift Rings (animated in update loop!)
    const ringConfigs = [
      { r: 78, tube: 2.2, rot: [Math.PI * 0.36, 0.25, 0], speed: 0.55, color: 0xd94cff },
      { r: 94, tube: 1.8, rot: [-Math.PI * 0.32, -0.4, 0.3], speed: -0.42, color: 0x7b52ff },
      { r: 64, tube: 2.4, rot: [Math.PI * 0.14, Math.PI * 0.45, 0.2], speed: 0.72, color: 0xff6ee0 },
    ];
    for (const rc of ringConfigs) {
      const ringHolder = new THREE.Group();
      ringHolder.rotation.set(rc.rot[0], rc.rot[1], rc.rot[2]);
      const ringMesh = new THREE.Mesh(
        new THREE.TorusGeometry(rc.r, rc.tube, 10, 42),
        new THREE.MeshBasicMaterial({
          color: rc.color,
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      ringHolder.add(ringMesh);
      // Floating rift shard beads along each ring
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        const bead = new THREE.Mesh(new THREE.OctahedronGeometry(4.5, 0), magentaGlow);
        bead.position.set(Math.cos(a) * rc.r, Math.sin(a) * rc.r, 0);
        ringHolder.add(bead);
      }
      group.add(ringHolder);
      animatedParts.riftRings.push({ node: ringHolder, speed: rc.speed });
    }
    return { group, animatedParts };
  }

  if (bossType === 'tempest-keep') {
    // Tempest Keep: The Eye — Iconic Crystalline Naaru Dimensional Citadel (procedural hero fallback while GLB loads)
    const naaruAlloyMat = new THREE.MeshStandardMaterial({
      color: 0xd8c6e8,
      emissive: 0x3a1858,
      emissiveIntensity: 0.45,
      metalness: 0.72,
      roughness: 0.24,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xffc46b,
      emissive: 0x6b3a0e,
      emissiveIntensity: 0.48,
      metalness: 0.78,
      roughness: 0.26,
    });
    const magentaCrystalMat = new THREE.MeshStandardMaterial({
      color: 0xf294ff,
      emissive: 0xb838e8,
      emissiveIntensity: 0.65,
      metalness: 0.45,
      roughness: 0.18,
    });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x7ce2ff });
    const phoenixGoldGlow = new THREE.MeshBasicMaterial({ color: 0xffb066 });
    const magentaGlow = new THREE.MeshBasicMaterial({ color: 0xf294ff });

    // Central crystalline Eye sanctum dome & faceted lower keel
    const sanctumDome = new THREE.Mesh(new THREE.OctahedronGeometry(42, 1), naaruAlloyMat);
    sanctumDome.scale.set(1.18, 0.76, 1.18);
    group.add(sanctumDome);

    const eyeCore = new THREE.Mesh(new THREE.SphereGeometry(20, 20, 16), phoenixGoldGlow);
    eyeCore.position.set(0, 6, 0);
    group.add(eyeCore);

    // Tall dorsal Arcatraz Void Vault spire & ventral crystalline anchor
    const dorsalSpire = new THREE.Mesh(new THREE.ConeGeometry(18, 68, 6), magentaCrystalMat);
    dorsalSpire.position.set(0, 44, -8);
    group.add(dorsalSpire);

    const ventralSpire = new THREE.Mesh(new THREE.ConeGeometry(16, 56, 6), naaruAlloyMat);
    ventralSpire.rotation.x = Math.PI;
    ventralSpire.position.set(0, -40, 0);
    group.add(ventralSpire);

    // Flanking Mechanar (port) & Botanica (starboard) crystalline wing cathedrals
    for (const s of [-1, 1]) {
      const bridgeArm = new THREE.Mesh(new THREE.BoxGeometry(44, 10, 18), goldTrimMat);
      bridgeArm.position.set(s * 38, 4, 4);
      bridgeArm.rotation.z = s * 0.12;
      group.add(bridgeArm);

      const wingSpire = new THREE.Mesh(new THREE.OctahedronGeometry(22, 0), s < 0 ? naaruAlloyMat : magentaCrystalMat);
      wingSpire.scale.set(0.75, 1.65, 1.15);
      wingSpire.position.set(s * 64, 8, 6);
      group.add(wingSpire);

      const conduit = new THREE.Mesh(new THREE.BoxGeometry(36, 3.2, 4.5), s < 0 ? cyanGlow : magentaGlow);
      conduit.position.set(s * 38, 9, 4);
      group.add(conduit);

      const crownFin = new THREE.Mesh(new THREE.ConeGeometry(8, 34, 4), goldTrimMat);
      crownFin.position.set(s * 64, 34, 6);
      group.add(crownFin);
    }

    // Twin golden-magenta orbiting Naaru dimensional halo rings (animated in update loop!)
    const ringConfigs = [
      { r: 82, tube: 2.3, rot: [Math.PI * 0.46, 0.12, 0], speed: 0.45, color: 0xf294ff },
      { r: 96, tube: 1.9, rot: [Math.PI * 0.34, -0.28, 0.22], speed: -0.34, color: 0x7ce2ff },
      { r: 66, tube: 2.0, rot: [Math.PI * 0.5, 0, 0], speed: 0.62, color: 0xffb066 },
    ];
    for (const rc of ringConfigs) {
      const ringHolder = new THREE.Group();
      ringHolder.rotation.set(rc.rot[0], rc.rot[1], rc.rot[2]);
      const ringMesh = new THREE.Mesh(
        new THREE.TorusGeometry(rc.r, rc.tube, 10, 44),
        new THREE.MeshBasicMaterial({
          color: rc.color,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      ringHolder.add(ringMesh);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(4.2, 0), phoenixGoldGlow);
        crystal.position.set(Math.cos(a) * rc.r, Math.sin(a) * rc.r, 0);
        ringHolder.add(crystal);
      }
      group.add(ringHolder);
      animatedParts.riftRings.push({ node: ringHolder, speed: rc.speed });
    }
    return { group, animatedParts };
  }

  // Shared dark obsidian-steel / bronze-iron / fel materials for Legion capital hulls (readable PBR without IBL)
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x3b4858,
    emissive: 0x162230,
    emissiveIntensity: 0.42,
    metalness: 0.42,
    roughness: 0.46,
  });
  const ironTrimMat = new THREE.MeshStandardMaterial({
    color: 0x62786d,
    emissive: 0x194a2a,
    emissiveIntensity: 0.48,
    metalness: 0.46,
    roughness: 0.38,
  });
  const felGlowMat = new THREE.MeshBasicMaterial({ color: spec.primaryColor });
  const accentGlowMat = new THREE.MeshBasicMaterial({ color: spec.secondaryColor });

  if (bossType === 'legion-dreadnought') {
    // Multi-deck obsidian & fel-green Legion Command Dreadnought
    const lowerKeel = new THREE.Mesh(new THREE.BoxGeometry(44, 18, 134), obsidianMat);
    lowerKeel.position.set(0, -10, 4);
    group.add(lowerKeel);

    const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(58, 16, 118), obsidianMat);
    mainDeck.position.set(0, 4, 0);
    group.add(mainDeck);

    const citadelDeck = new THREE.Mesh(new THREE.BoxGeometry(34, 18, 74), ironTrimMat);
    citadelDeck.position.set(0, 18, 12);
    group.add(citadelDeck);

    // Tapered spearhead prow + dual demonic prow mandibles
    const prow = new THREE.Mesh(new THREE.ConeGeometry(28, 62, 4), obsidianMat);
    prow.rotation.x = -Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.position.set(0, 0, -88);
    group.add(prow);

    for (const s of [-1, 1]) {
      const mandible = new THREE.Mesh(new THREE.BoxGeometry(10, 12, 48), ironTrimMat);
      mandible.position.set(s * 24, -2, -74);
      mandible.rotation.y = s * 0.14;
      group.add(mandible);

      // Swept side wing nacelles + armored bridge struts
      const strut = new THREE.Mesh(new THREE.BoxGeometry(40, 8, 28), obsidianMat);
      strut.position.set(s * 42, 4, 8);
      strut.rotation.z = s * 0.12;
      group.add(strut);

      const nacelle = new THREE.Mesh(new THREE.BoxGeometry(20, 18, 84), ironTrimMat);
      nacelle.position.set(s * 62, 6, 14);
      nacelle.rotation.z = s * 0.18;
      group.add(nacelle);

      const nacelleBlade = new THREE.Mesh(new THREE.ConeGeometry(11, 34, 4), obsidianMat);
      nacelleBlade.rotation.x = -Math.PI / 2;
      nacelleBlade.position.set(s * 62, 6, -42);
      group.add(nacelleBlade);

      // Twin glowing wing engine rings
      const wingThruster = new THREE.Mesh(new THREE.TorusGeometry(9.5, 1.8, 8, 22), felGlowMat);
      wingThruster.position.set(s * 62, 6, 58);
      group.add(wingThruster);
    }

    // Glowing dorsal fel spine core conduit
    const spineBar = new THREE.Mesh(new THREE.BoxGeometry(8, 7, 92), felGlowMat);
    spineBar.position.set(0, 14, -18);
    group.add(spineBar);
    for (let r = 0; r < 5; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(13, 1.6, 8, 16, Math.PI), ironTrimMat);
      rib.position.set(0, 13, -46 + r * 18);
      group.add(rib);
    }

    // Main stern reactor thruster rings
    const mainThruster = new THREE.Mesh(new THREE.TorusGeometry(16, 2.6, 10, 28), felGlowMat);
    mainThruster.position.set(0, 2, 72);
    group.add(mainThruster);
  } else if (bossType === 'fel-carrier') {
    // Heavy armored orbital carrier with illuminated hangar bay
    const hull = new THREE.Mesh(new THREE.BoxGeometry(74, 24, 126), obsidianMat);
    group.add(hull);

    const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(52, 14, 98), ironTrimMat);
    upperDeck.position.set(0, 16, -6);
    group.add(upperDeck);

    // Asymmetric Command Bridge Tower
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(24, 22, 34), obsidianMat);
    bridge.position.set(0, 28, -28);
    group.add(bridge);
    const bridgeVisor = new THREE.Mesh(new THREE.BoxGeometry(20, 4.5, 4), accentGlowMat);
    bridgeVisor.position.set(0, 31, -46);
    group.add(bridgeVisor);

    // Side Armored Sponsons & Artillery Deck
    for (const s of [-1, 1]) {
      const sponson = new THREE.Mesh(new THREE.BoxGeometry(22, 18, 92), ironTrimMat);
      sponson.position.set(s * 48, 4, 2);
      group.add(sponson);

      const prowArm = new THREE.Mesh(new THREE.BoxGeometry(16, 16, 38), obsidianMat);
      prowArm.position.set(s * 30, 0, -76);
      group.add(prowArm);

      const thruster = new THREE.Mesh(new THREE.TorusGeometry(11, 2.0, 8, 22), felGlowMat);
      thruster.position.set(s * 28, 2, 66);
      group.add(thruster);
    }

    // Illuminated Hangar Launch Bay (ventral/aft glowing containment field + runway lights)
    const hangarFrame = new THREE.Mesh(new THREE.BoxGeometry(44, 16, 46), ironTrimMat);
    hangarFrame.position.set(0, -16, 20);
    group.add(hangarFrame);

    const hangarField = new THREE.Mesh(
      new THREE.BoxGeometry(36, 10, 42),
      new THREE.MeshBasicMaterial({
        color: 0xffa43b,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    hangarField.position.set(0, -17, 22);
    group.add(hangarField);

    for (const s of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 46), felGlowMat);
      strip.position.set(s * 19, -20, 22);
      group.add(strip);
    }
  } else {
    // 'legion-flagship': Doombringer Command Ship
    const coreHull = new THREE.Mesh(new THREE.BoxGeometry(48, 22, 124), obsidianMat);
    group.add(coreHull);

    const prow = new THREE.Mesh(new THREE.ConeGeometry(26, 56, 4), obsidianMat);
    prow.rotation.x = -Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.position.set(0, 0, -86);
    group.add(prow);

    const commandSpire = new THREE.Mesh(new THREE.BoxGeometry(26, 24, 46), ironTrimMat);
    commandSpire.position.set(0, 20, -12);
    group.add(commandSpire);

    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(36, 12, 64), ironTrimMat);
      wing.position.set(s * 42, 4, 4);
      wing.rotation.z = s * 0.16;
      group.add(wing);

      const horn = new THREE.Mesh(new THREE.ConeGeometry(8, 36, 4), ironTrimMat);
      horn.rotation.x = -Math.PI / 2;
      horn.position.set(s * 32, 6, -68);
      group.add(horn);

      const thruster = new THREE.Mesh(new THREE.TorusGeometry(10, 1.9, 8, 22), felGlowMat);
      thruster.position.set(s * 34, 2, 64);
      group.add(thruster);
    }

    const centerThruster = new THREE.Mesh(new THREE.TorusGeometry(14, 2.4, 10, 26), felGlowMat);
    centerThruster.position.set(0, 0, 66);
    group.add(centerThruster);

    const reactorDome = new THREE.Mesh(new THREE.SphereGeometry(12, 16, 12), accentGlowMat);
    reactorDome.position.set(0, 16, -24);
    group.add(reactorDome);
  }

  return { group, animatedParts };
}

// Build a live 3D glowing hardpoint mesh for each destructible Boss Sub-System
function buildBossSubsystemNode(THREE, subSpec) {
  const holder = new THREE.Group();
  holder.position.set(subSpec.localOffset[0], subSpec.localOffset[1], subSpec.localOffset[2]);

  const mountMat = new THREE.MeshStandardMaterial({
    color: 0x262d36,
    metalness: 0.85,
    roughness: 0.32,
  });
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 12.5, 7, 8), mountMat);
  holder.add(mount);

  const coreMat = new THREE.MeshBasicMaterial({
    color: subSpec.color,
  });
  const coreGeo = subSpec.role === 'core'
    ? new THREE.OctahedronGeometry(10.5, 1)
    : subSpec.role === 'shield'
      ? new THREE.IcosahedronGeometry(8.8, 1)
      : new THREE.BoxGeometry(13, 9, 13);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.y = 4.5;
  holder.add(coreMesh);

  const ringMat = new THREE.MeshBasicMaterial({
    color: subSpec.color,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(13.5, 1.35, 8, 24), ringMat);
  ringMesh.position.y = 4.5;
  ringMesh.rotation.x = Math.PI / 2;
  holder.add(ringMesh);

  return { holder, coreMesh, coreMat, ringMesh, ringMat, baseColor: subSpec.color };
}

// ── ALLIED WINGMEN SQUADRON PROFILES & PROCEDURAL FACTION INTERCEPTORS ────────
function normalizeWingmanFaction(faction) {
  const f = String(faction || 'lightforged').toLowerCase();
  if (f.includes('legion') || f.includes('illidari') || f.includes('fel') || f.includes('demon')) {
    return 'illidari';
  }
  if (f.includes('horde') || f.includes('korkron')) {
    return 'horde';
  }
  if (f.includes('gunship') || f.includes('sky') || f.includes('alliance')) {
    return 'gunship';
  }
  return 'lightforged';
}

function getFlarePalette(faction) {
  const key = normalizeWingmanFaction(faction);
  if (key === 'illidari') {
    return { core: 0xeaffd4, halo: 0x52ff7d, spark: 0xc970ff };
  }
  if (key === 'horde') {
    return { core: 0xffe4c4, halo: 0xff5a36, spark: 0xffb84d };
  }
  if (key === 'gunship') {
    return { core: 0xfff5d6, halo: 0xffa838, spark: 0xffe484 };
  }
  return { core: 0xfffce0, halo: 0xffd75e, spark: 0x6eeeff };
}

const WINGMAN_SQUADRONS = {
  lightforged: {
    faction: 'lightforged',
    boltColor: 0x72f0ff,
    plumeColor: 0x6eeeff,
    trailColor: 0xffe07a,
    warpColor: 0xffdf78,
    pilots: [
      {
        name: 'Exarch Maladaar',
        side: -1,
        spawnLine: 'Exarch Maladaar on your port wing. The Army of the Light stands with you!',
        killLines: [
          'Target purified in the Light!',
          'Another demon craft shattered!',
          'Flank secured — pressing the assault!',
        ],
      },
      {
        name: 'Vindicator Boros',
        side: 1,
        spawnLine: 'Vindicator Boros locked in formation. Point us at the Legion!',
        killLines: [
          'Hostile neutralized — keeping your wing clear!',
          'For the Army of the Light!',
          'Direct hit — target vaporized!',
        ],
      },
    ],
  },
  illidari: {
    faction: 'illidari',
    boltColor: 0x52ff7d,
    plumeColor: 0x4eff78,
    trailColor: 0xc66eff,
    warpColor: 0x4eff7b,
    pilots: [
      {
        name: 'Kayn Sunfury',
        side: -1,
        spawnLine: 'Kayn Sunfury on port flank. The Illidari vanguard hunts at your side!',
        killLines: [
          'Prey eliminated. Who is next?',
          'Fel fire claims another!',
          'Their fleet crumbles before us!',
        ],
      },
      {
        name: "Kor'vas Bloodthorn",
        side: 1,
        spawnLine: "Kor'vas locked on starboard. Let's tear their squadron apart!",
        killLines: [
          'Burned to ash!',
          'We have sacrificed everything — they will fall!',
          'Scratch one hostile — pushing forward!',
        ],
      },
    ],
  },
  gunship: {
    faction: 'gunship',
    boltColor: 0xffc652,
    plumeColor: 0xff9a38,
    trailColor: 0x7ed8ff,
    warpColor: 0xffc24d,
    pilots: [
      {
        name: 'Sky-Captain Rogers',
        side: -1,
        spawnLine: 'Sky-Captain Rogers on your port wing. All cannons primed!',
        killLines: [
          'Scratch one bogey! These skies are ours!',
          'Direct hit — hostile going down in flames!',
          'Target neutralized — staying on your wing!',
        ],
      },
      {
        name: 'Gnomeregan Gyro-Ace',
        side: 1,
        spawnLine: 'Gyro-Ace locked on starboard — twin repeaters calibrated!',
        killLines: [
          'For the Alliance! Target obliterated!',
          'Boom! Right on the telemetry!',
          'Gears and thunder — hostile shredded!',
        ],
      },
    ],
  },
  horde: {
    faction: 'horde',
    boltColor: 0xff6b3d,
    plumeColor: 0xff5a2c,
    trailColor: 0xffb347,
    warpColor: 0xff6b3d,
    pilots: [
      {
        name: "Kor'kron Ace",
        side: -1,
        spawnLine: "Lok'tar! Kor'kron Ace on port wing — show them no mercy!",
        killLines: [
          'For the Horde! Target obliterated!',
          'Iron and thunder — hostile shredded!',
          'Boom! Send me another!',
        ],
      },
      {
        name: 'Sky-Reaver Korm',
        side: 1,
        spawnLine: 'Sky-Reaver Korm on starboard flank. Cannons hot!',
        killLines: [
          'Blood and thunder! Scratch one bogey!',
          'Direct hit — nothing left but scrap!',
          'Hostile crushed — pressing forward!',
        ],
      },
    ],
  },
};

function buildWingmanMesh(THREE, styleKey) {
  const visual = new THREE.Group();
  const plumeGeo = new THREE.ConeGeometry(0.62, 4.6, 10, 1, true);
  plumeGeo.rotateX(Math.PI / 2);
  plumeGeo.translate(0, 0, 2.3);

  let plumeColor = 0x6eeeff;
  let wingtipOffsets = [[-4.8, 0, 1.8], [4.8, 0, 1.8]];

  if (styleKey === 'illidari') {
    plumeColor = 0x4eff78;
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x262d38,
      emissive: 0x0d1b18,
      emissiveIntensity: 0.42,
      metalness: 0.72,
      roughness: 0.34,
    });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x3b4942,
      emissive: 0x164a28,
      emissiveIntensity: 0.55,
      metalness: 0.68,
      roughness: 0.28,
    });
    const felGlow = new THREE.MeshBasicMaterial({ color: 0x52ff7d });
    const violetGlow = new THREE.MeshBasicMaterial({ color: 0xc96eff });

    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.45, 7.2, 4), obsidianMat);
    nose.rotation.x = -Math.PI / 2;
    nose.rotation.y = Math.PI / 4;
    nose.position.z = -1.6;
    visual.add(nose);

    const spine = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.95, 5.2), obsidianMat);
    spine.position.z = 1.6;
    visual.add(spine);

    const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), violetGlow);
    coreCrystal.scale.set(0.8, 0.65, 1.9);
    coreCrystal.position.set(0, 0.62, -0.4);
    visual.add(coreCrystal);

    // Jagged forward-swept Illidari warglaive wing-blades
    for (const s of [-1, 1]) {
      const glaive = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.28, 2.1), bladeMat);
      glaive.position.set(s * 3.1, 0, 0.4);
      glaive.rotation.y = -s * 0.42;
      glaive.rotation.z = s * 0.14;
      visual.add(glaive);

      const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 0.35), felGlow);
      runeStrip.position.set(s * 3.2, 0.14, -0.2);
      runeStrip.rotation.y = -s * 0.42;
      runeStrip.rotation.z = s * 0.14;
      visual.add(runeStrip);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.2, 4), bladeMat);
      tip.rotation.x = -Math.PI / 2;
      tip.position.set(s * 5.2, 0.15, -1.5);
      visual.add(tip);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), felGlow);
      beacon.position.set(s * 5.2, 0.15, -2.6);
      visual.add(beacon);
    }
    wingtipOffsets = [[-5.2, 0.15, 0.6], [5.2, 0.15, 0.6]];
  } else if (styleKey === 'gunship' || styleKey === 'horde') {
    const isHorde = styleKey === 'horde';
    plumeColor = isHorde ? 0xff5a2c : 0xff9a38;
    const steelMat = new THREE.MeshStandardMaterial({
      color: isHorde ? 0x453a3c : 0x5c6876,
      emissive: isHorde ? 0x260c0a : 0x1a222c,
      emissiveIntensity: 0.38,
      metalness: 0.66,
      roughness: 0.38,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: isHorde ? 0xa83828 : 0xc99a4a,
      emissive: isHorde ? 0x3b1008 : 0x3b260c,
      emissiveIntensity: 0.36,
      metalness: 0.72,
      roughness: 0.32,
    });
    const amberGlow = new THREE.MeshBasicMaterial({ color: isHorde ? 0xff6b3d : 0xffc857 });
    const blueGlow = new THREE.MeshBasicMaterial({ color: isHorde ? 0xffa838 : 0x6ce0ff });

    const fuselage = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 7.6), steelMat);
    visual.add(fuselage);

    const prow = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.6, 6), brassMat);
    prow.rotation.x = -Math.PI / 2;
    prow.position.z = -5.4;
    visual.add(prow);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.65, 2.4), blueGlow);
    canopy.position.set(0, 0.85, -1.2);
    visual.add(canopy);

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.9, 2.4), brassMat);
    tailFin.position.set(0, 1.35, 2.4);
    visual.add(tailFin);

    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.42, 2.6), brassMat);
      wing.position.set(s * 3.3, -0.1, 0.6);
      wing.rotation.y = s * 0.18;
      visual.add(wing);

      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 3.4, 8), steelMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(s * 4.4, -0.35, -0.4);
      visual.add(pod);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), amberGlow);
      beacon.position.set(s * 5.6, -0.1, 1.2);
      visual.add(beacon);
    }
    wingtipOffsets = [[-5.6, -0.1, 1.2], [5.6, -0.1, 1.2]];
  } else {
    // 'lightforged' / 'naaru': sleek gold-and-cyan Lightforged star-dart
    plumeColor = 0x6eeeff;
    const ivoryGoldMat = new THREE.MeshStandardMaterial({
      color: 0xf0e4c8,
      emissive: 0x3b2f16,
      emissiveIntensity: 0.32,
      metalness: 0.68,
      roughness: 0.26,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xffd56a,
      emissive: 0x5c3f0c,
      emissiveIntensity: 0.45,
      metalness: 0.78,
      roughness: 0.24,
    });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x72f2ff });

    const dart = new THREE.Mesh(new THREE.ConeGeometry(1.55, 8.6, 6), ivoryGoldMat);
    dart.rotation.x = -Math.PI / 2;
    dart.position.z = -1.2;
    visual.add(dart);

    const canopy = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), cyanGlow);
    canopy.scale.set(0.85, 0.55, 2.1);
    canopy.position.set(0, 0.65, -0.6);
    visual.add(canopy);

    const dorsalCrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.5, 3.4), goldTrimMat);
    dorsalCrest.position.set(0, 1.05, 1.4);
    visual.add(dorsalCrest);

    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 2.6), ivoryGoldMat);
      wing.position.set(s * 3.1, -0.1, 1.1);
      wing.rotation.y = s * 0.36;
      wing.rotation.z = -s * 0.14;
      visual.add(wing);

      const crystalEdge = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 0.45), cyanGlow);
      crystalEdge.position.set(s * 3.2, 0.06, 0.1);
      crystalEdge.rotation.y = s * 0.36;
      crystalEdge.rotation.z = -s * 0.14;
      visual.add(crystalEdge);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), cyanGlow);
      beacon.position.set(s * 5.4, -0.35, 2.0);
      visual.add(beacon);
    }
    wingtipOffsets = [[-5.4, -0.35, 2.0], [5.4, -0.35, 2.0]];
  }

  const plumeMat = new THREE.MeshBasicMaterial({
    color: plumeColor,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const plumeMesh = new THREE.Mesh(plumeGeo, plumeMat);
  plumeMesh.position.set(0, 0, 3.6);
  visual.add(plumeMesh);

  return { visual, plumeMesh, plumeMat, wingtipOffsets };
}

const SLAB_RENDER_STYLES = new Set([
  'slab-outland',
  'slab-fel',
  'slab-void',
  'titan-dais',
  'sanctuary-isle',
]);

function isSlabObstacle(obs) {
  if (!obs) return false;
  if (obs.isSlab === true || obs.shape === 'slab') return true;
  if (typeof obs.yScale === 'number' && obs.yScale > 0 && obs.yScale < 0.95) return true;
  return Boolean(obs.renderStyle && SLAB_RENDER_STYLES.has(obs.renderStyle));
}

function getObstacleCenter(obs, outVec) {
  if (!obs || !Number.isFinite(obs.radius) || obs.radius <= 0) return null;
  const p = obs.position || obs.center;
  if (p && typeof p.x === 'number') {
    return outVec.set(p.x, p.y, p.z);
  }
  if (Array.isArray(obs.pos) && obs.pos.length >= 3) {
    return outVec.set(obs.pos[0], obs.pos[1], obs.pos[2]);
  }
  return null;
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
  onBossEvent,
  onHitmarker,
  onIncomingThreat,
  onWingmanChatter,
  callbacks = null,
} = {}) {
  const hitmarkerCb = onHitmarker || callbacks?.onHitmarker || null;
  const incomingThreatCb = onIncomingThreat || callbacks?.onIncomingThreat || null;
  const wingmanChatterCb = onWingmanChatter || callbacks?.onWingmanChatter || null;

  const enemies = [];
  const projectiles = [];
  const missiles = [];
  const explosions = [];
  const debrisPieces = [];
  const embers = [];
  const ultimates = [];
  const warpRings = [];
  const flares = [];
  const wingmen = [];

  let elapsedCombat = 0;
  let nextEnemyId = 1;
  let lockedTargetId = null;

  // Micro-hitstop / slow-mo pulse state on epic kills (Capital Boss / Battleship / Ace)
  let killSlowMoTimer = 0;
  let killSlowMoDuration = 0.11;
  let killSlowMoScale = 0.38;
  let wingmanChatterCooldown = 0;

  function triggerKillSlowMo(duration = 0.11, scale = 0.38) {
    if (duration > killSlowMoTimer) {
      killSlowMoTimer = duration;
      killSlowMoDuration = Math.max(0.04, duration);
      killSlowMoScale = Math.max(0.2, Math.min(0.95, scale));
    }
  }

  function getTimeScale() {
    if (killSlowMoTimer <= 0) return 1.0;
    const remainingRatio = Math.max(0, Math.min(1, killSlowMoTimer / killSlowMoDuration));
    // Hold crisp slow-mo for first 65%, then smoothly ease back to 1.0
    if (remainingRatio >= 0.35) return killSlowMoScale;
    const easeOut = 1 - remainingRatio / 0.35;
    return killSlowMoScale + (1.0 - killSlowMoScale) * easeOut * easeOut;
  }

  // Shared geometries & materials for pooled VFX
  const boltGeo = new THREE.CylinderGeometry(0.28, 0.28, 12, 6);
  boltGeo.rotateX(Math.PI / 2);
  const boltHaloGeo = new THREE.CylinderGeometry(0.72, 0.72, 14, 6);
  boltHaloGeo.rotateX(Math.PI / 2);

  const heavyPlasmaCoreGeo = new THREE.CylinderGeometry(1.15, 1.15, 22, 8);
  heavyPlasmaCoreGeo.rotateX(Math.PI / 2);
  const heavyPlasmaHaloGeo = new THREE.CylinderGeometry(2.85, 2.85, 26, 8);
  heavyPlasmaHaloGeo.rotateX(Math.PI / 2);

  const meteorGeo = new THREE.IcosahedronGeometry(2.6, 1);
  const missileGeo = new THREE.ConeGeometry(0.65, 4.8, 6);
  missileGeo.rotateX(-Math.PI / 2);

  const shockRingGeo = new THREE.PlaneGeometry(2, 2);
  const cloudGeo = new THREE.IcosahedronGeometry(1, 3);
  const coreFlashGeo = new THREE.SphereGeometry(1, 16, 14);
  const emberGeo = new THREE.BoxGeometry(0.22, 0.22, 3.8);
  const flareCoreGeo = new THREE.SphereGeometry(1.05, 10, 8);
  const flareHaloGeo = new THREE.SphereGeometry(2.85, 10, 8);
  const flareStarGeo = new THREE.OctahedronGeometry(2.1, 0);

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

  async function loadBossTemplate(spec) {
    if (!loader || !spec?.modelUrl) return null;
    const cacheKey = `boss::${spec.bossType}`;
    if (templateCache.has(cacheKey)) return templateCache.get(cacheKey);
    const promise = (async () => {
      try {
        const gltf = await new Promise((resolve, reject) => {
          loader.load(spec.modelUrl, resolve, undefined, reject);
        });
        if (gltf?.scene) return gltf;
      } catch {
        // Fallback procedural boss hull remains active seamlessly
      }
      return null;
    })();
    templateCache.set(cacheKey, promise);
    return promise;
  }

  // Reusable scratch vectors (zero per-frame allocations)
  const tmpV1 = new THREE.Vector3();
  const tmpV2 = new THREE.Vector3();
  const tmpV3 = new THREE.Vector3();
  const tmpV4 = new THREE.Vector3();
  const tmpV5 = new THREE.Vector3();
  const tmpV6 = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpQuat2 = new THREE.Quaternion();
  const obsCenter = new THREE.Vector3();
  const obsOffset = new THREE.Vector3();
  const obsNormal = new THREE.Vector3();
  const obsTangent = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);
  const forwardAxis = new THREE.Vector3(0, 0, -1);

  // ── POOLED 3D WORLD-SPACE FLOATING DAMAGE CALLOUTS (16 REUSABLE SPRITES, 0 PER-FRAME ALLOC) ──
  const CALLOUT_POOL_SIZE = 16;
  const calloutPool = [];
  const canCreateCallouts = typeof document !== 'undefined'
    && typeof THREE.Sprite === 'function'
    && typeof THREE.SpriteMaterial === 'function'
    && typeof THREE.CanvasTexture === 'function';

  if (canCreateCallouts) {
    for (let i = 0; i < CALLOUT_POOL_SIZE; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 76;
      const ctx = canvas.getContext('2d');
      const texture = new THREE.CanvasTexture(canvas);
      if (THREE.SRGBColorSpace) {
        texture.colorSpace = THREE.SRGBColorSpace;
      }
      const mat = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        opacity: 0,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 12;
      sprite.frustumCulled = false;
      scene.add(sprite);
      calloutPool.push({
        canvas,
        ctx,
        texture,
        mat,
        sprite,
        vel: new THREE.Vector3(),
        age: 0,
        maxAge: 0.9,
        baseScaleX: 24,
        baseScaleY: 7.2,
        priority: 0,
        active: false,
      });
    }
  }

  function spawnDamageCallout({ text, worldPos, kind = 'hull', scaleMult = 1.0 } = {}) {
    if (!calloutPool.length || !worldPos || !text) return;
    const priority = kind === 'kill' ? 2 : kind === 'crit' ? 1 : 0;

    // Pick first inactive slot, or recycle oldest lower-priority slot
    let slot = null;
    let bestScore = -1;
    for (let i = 0; i < calloutPool.length; i++) {
      const s = calloutPool[i];
      if (!s.active) {
        slot = s;
        break;
      }
      const ageRatio = s.age / Math.max(0.01, s.maxAge);
      const priorityBias = s.priority > priority ? -1.5 : 0;
      const score = ageRatio + priorityBias;
      if (score > bestScore) {
        bestScore = score;
        slot = s;
      }
    }
    if (!slot || !slot.ctx) return;

    const { ctx, canvas, texture, sprite, mat } = slot;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const isBig = kind === 'kill' || kind === 'crit';
    const fontSize = text.length > 11 ? (isBig ? 28 : 24) : (isBig ? 36 : 30);
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;

    let strokeColor = 'rgba(28, 14, 6, 0.92)';
    let glowColor = 'rgba(255, 210, 130, 0.55)';
    let fillStyle = '#fff2d6';

    if (kind === 'shield') {
      strokeColor = 'rgba(4, 32, 54, 0.95)';
      glowColor = 'rgba(72, 232, 255, 0.8)';
      fillStyle = '#7bf2ff';
    } else if (kind === 'crit') {
      strokeColor = 'rgba(62, 26, 0, 0.95)';
      glowColor = 'rgba(255, 214, 74, 0.9)';
      const grad = ctx.createLinearGradient(0, 14, 0, 62);
      grad.addColorStop(0, '#fff9cc');
      grad.addColorStop(0.55, '#ffe066');
      grad.addColorStop(1, '#ff9f2e');
      fillStyle = grad;
    } else if (kind === 'kill') {
      strokeColor = 'rgba(54, 6, 0, 0.96)';
      glowColor = 'rgba(255, 92, 42, 0.95)';
      const grad = ctx.createLinearGradient(0, 12, 0, 64);
      grad.addColorStop(0, '#fff5b8');
      grad.addColorStop(0.45, '#ff9438');
      grad.addColorStop(1, '#ff3e24');
      fillStyle = grad;
    }

    ctx.shadowColor = glowColor;
    ctx.shadowBlur = isBig ? 14 : 8;
    ctx.lineJoin = 'round';
    ctx.lineWidth = isBig ? 7 : 5.5;
    ctx.strokeStyle = strokeColor;
    ctx.strokeText(text, canvas.width * 0.5, canvas.height * 0.52);
    ctx.fillStyle = fillStyle;
    ctx.fillText(text, canvas.width * 0.5, canvas.height * 0.52);
    ctx.restore();
    texture.needsUpdate = true;

    const jitterX = (Math.random() - 0.5) * 14;
    const jitterY = 6 + Math.random() * 8;
    const jitterZ = (Math.random() - 0.5) * 14;
    sprite.position.set(worldPos.x + jitterX, worldPos.y + jitterY, worldPos.z + jitterZ);
    slot.vel.set((Math.random() - 0.5) * 10, 22 + Math.random() * 12, (Math.random() - 0.5) * 10);
    slot.age = 0;
    slot.maxAge = kind === 'kill' ? 1.25 : kind === 'crit' ? 1.05 : 0.85;
    slot.baseScaleX = (isBig ? 28 : 22) * scaleMult;
    slot.baseScaleY = (isBig ? 8.4 : 6.6) * scaleMult;
    slot.priority = priority;
    slot.active = true;
    mat.opacity = 1;
    sprite.scale.set(slot.baseScaleX * 0.65, slot.baseScaleY * 0.65, 1);
    sprite.visible = true;
  }

  function updateDamageCallouts(safeDt, playerPos) {
    for (let i = 0; i < calloutPool.length; i++) {
      const s = calloutPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const t = s.age / s.maxAge;
      if (t >= 1) {
        s.active = false;
        s.sprite.visible = false;
        continue;
      }
      s.sprite.position.addScaledVector(s.vel, safeDt);
      s.vel.multiplyScalar(1 - safeDt * 1.4);

      // Crisp pop-in then gentle distance-proportional scale for readability near & far
      const pop = t < 0.14 ? (0.65 + (t / 0.14) * 0.52) : (1.17 - Math.min(0.17, (t - 0.14) * 0.4));
      let distFactor = 1.0;
      if (playerPos) {
        const d = s.sprite.position.distanceTo(playerPos);
        distFactor = Math.max(0.75, Math.min(3.4, d / 165));
      }
      s.sprite.scale.set(s.baseScaleX * pop * distFactor, s.baseScaleY * pop * distFactor, 1);
      s.mat.opacity = t > 0.52 ? Math.max(0, 1 - (t - 0.52) / 0.48) : 1.0;
    }
  }

  function resetDamageCallouts() {
    for (let i = 0; i < calloutPool.length; i++) {
      calloutPool[i].active = false;
      calloutPool[i].sprite.visible = false;
      calloutPool[i].mat.opacity = 0;
    }
  }

  // ── OBSTACLE / PLANET COLLISION & AVOIDANCE HELPERS ───────────────────
  function hitsObstacle(pos, obstacles, pad = 2.0) {
    if (!Array.isArray(obstacles) || obstacles.length === 0) return null;
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const c = getObstacleCenter(obs, obsCenter);
      if (!c) continue;
      const effR = obs.radius + pad;
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      let dy = pos.y - c.y;
      if (isSlabObstacle(obs)) {
        const yScale = typeof obs.yScale === 'number' && obs.yScale > 0 ? obs.yScale : 0.36;
        dy /= yScale;
      }
      if (dx * dx + dy * dy + dz * dz <= effR * effR) {
        return obs;
      }
    }
    return null;
  }

  function applyObstacleAvoidanceToDir(pos, desiredDir, obstacles, shipRadius = 0) {
    if (!Array.isArray(obstacles) || obstacles.length === 0) return desiredDir;
    const shipPad = shipRadius > 20 ? shipRadius * 0.45 : 0;
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const c = getObstacleCenter(obs, obsCenter);
      if (!c) continue;
      const obsR = obs.radius;
      const avoidR = obsR * 1.18 + 90 + shipPad;
      const clampR = obsR * 1.04 + 24 + shipPad;

      const slab = isSlabObstacle(obs);
      const yScale = slab ? (typeof obs.yScale === 'number' && obs.yScale > 0 ? obs.yScale : 0.36) : 1.0;

      const dx = pos.x - c.x;
      const dy = (pos.y - c.y) / yScale;
      const dz = pos.z - c.z;
      const effDist = Math.hypot(dx, dy, dz);

      if (effDist < avoidR) {
        if (effDist > 1e-4) {
          obsNormal.set(dx, dy / yScale, dz).normalize();
        } else {
          obsNormal.set(0, 1, 0);
        }
        const urgency = Math.min(2.4, Math.max(0, (avoidR - effDist) / Math.max(1, avoidR - clampR)));
        // Blend radial repulsion + tangential flow around the planet so ships arc cleanly
        obsTangent.copy(desiredDir).addScaledVector(obsNormal, -desiredDir.dot(obsNormal));
        if (obsTangent.lengthSq() > 1e-4) {
          obsTangent.normalize();
          desiredDir.addScaledVector(obsTangent, urgency * 0.75);
        }
        desiredDir.addScaledVector(obsNormal, urgency * 1.65);
        if (desiredDir.lengthSq() > 1e-6) {
          desiredDir.normalize();
        } else {
          desiredDir.copy(obsNormal);
        }
      }
    }
    return desiredDir;
  }

  function clampOutsideObstacles(pos, velocity, obstacles, shipRadius = 0) {
    if (!Array.isArray(obstacles) || obstacles.length === 0) return false;
    const shipPad = shipRadius > 20 ? shipRadius * 0.45 : 0;
    let clamped = false;
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const c = getObstacleCenter(obs, obsCenter);
      if (!c) continue;
      const clampR = obs.radius * 1.04 + 24 + shipPad;
      const slab = isSlabObstacle(obs);
      const yScale = slab ? (typeof obs.yScale === 'number' && obs.yScale > 0 ? obs.yScale : 0.36) : 1.0;

      const dx = pos.x - c.x;
      const dy = (pos.y - c.y) / yScale;
      const dz = pos.z - c.z;
      const effDist = Math.hypot(dx, dy, dz);

      if (effDist < clampR) {
        clamped = true;
        if (effDist > 1e-4) {
          const s = clampR / effDist;
          pos.set(c.x + dx * s, c.y + dy * s * yScale, c.z + dz * s);
          obsNormal.set(dx, dy / yScale, dz).normalize();
        } else {
          pos.set(c.x, c.y + clampR * yScale, c.z);
          obsNormal.set(0, 1, 0);
        }
        if (velocity) {
          const vn = velocity.dot(obsNormal);
          if (vn < 0) {
            velocity.addScaledVector(obsNormal, -vn);
          }
        }
      }
    }
    return clamped;
  }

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
  function spawnEnemy(type = 'fighter', position = new THREE.Vector3(0, 0, -240), { withWarp = false, threat = null } = {}) {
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
      patrol: threat ? { threat, home: position.clone(), engaged: false } : null,
      wingPair: null,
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

  function spawnWave({ center, count = 4, includeBattleship = false, includeCorvette = true, threat = null } = {}) {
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
      spawned.push(spawnEnemy(type, pos, { withWarp: true, threat }));
    }
    if (includeBattleship) {
      const capPos = origin.clone().add(new THREE.Vector3(0, 32, -160));
      spawned.push(spawnEnemy('battleship', capPos, { withWarp: true, threat }));
    }
    if (threat?.attackRun) {
      const fighters = spawned.filter(enemy => enemy.type === 'fighter');
      for (let i = 0; i + 1 < fighters.length; i += 2) {
        const first = fighters[i];
        const second = fighters[i + 1];
        const pair = { first, second, startedAt: null };
        first.wingPair = pair;
        second.wingPair = pair;
      }
    }
    return spawned;
  }

  // ── MULTI-PHASE CAPITAL SHIP BOSS ENCOUNTERS ──────────────────────────
  function syncBossSubsystemsWorldPos(boss) {
    if (!boss || !boss.subsystems) return;
    for (const sub of boss.subsystems) {
      sub.worldPos.copy(sub.localOffset).applyQuaternion(boss.quaternion).add(boss.position);
    }
  }

  function spawnCapitalBoss({ systemId = null, center = null, type = null } = {}) {
    const bossType = resolveBossType(systemId, type);
    const spec = CAPITAL_BOSS_SPECS[bossType] || CAPITAL_BOSS_SPECS['legion-flagship'];

    const origin = Array.isArray(center)
      ? new THREE.Vector3(center[0] || 0, center[1] || 0, center[2] || 0)
      : center && typeof center.x === 'number'
        ? new THREE.Vector3(center.x, center.y, center.z)
        : new THREE.Vector3(0, 60, -480);

    const root = new THREE.Group();
    root.position.copy(origin);

    const visualHolder = new THREE.Group();
    root.add(visualHolder);

    const { group: hullMesh, animatedParts } = buildCapitalBossMesh(THREE, spec);
    visualHolder.add(hullMesh);

    // Translucent Fresnel Energy Shield Shell (drops dramatically in Phase 2!)
    const shieldMat = createShieldBubbleMaterial(THREE, spec.shieldColor);
    const shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(spec.radius * 1.15, 28, 20),
      shieldMat,
    );
    if (spec.shieldScale) {
      shieldMesh.scale.set(spec.shieldScale[0], spec.shieldScale[1], spec.shieldScale[2]);
    }
    shieldMesh.visible = spec.maxShield > 0;
    root.add(shieldMesh);

    const bossId = nextEnemyId++;
    const boss = {
      id: bossId,
      isBoss: true,
      type: 'boss',
      bossType: spec.bossType,
      bossName: spec.bossName,
      bossTitle: spec.bossTitle,
      name: spec.bossName,
      title: spec.bossTitle,
      root,
      visualHolder,
      shieldMesh,
      shieldMat,
      shieldFlash: 0,
      animatedParts,
      position: root.position,
      quaternion: root.quaternion,
      velocity: new THREE.Vector3(),
      anchor: origin.clone(),
      orbitAngle: Math.random() * Math.PI * 2,
      orbitRadius: spec.orbitRadius,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      shield: spec.maxShield,
      maxShield: spec.maxShield,
      phase: 1,
      radius: spec.radius,
      speed: spec.speed,
      turnRate: spec.turnRate,
      fireRate: spec.salvoCooldown,
      fireCooldown: 2.2,
      barrageCooldown: 5.5,
      hangarTimer: spec.hangarInterval ? 6.5 : 0,
      hangarInterval: spec.hangarInterval || 18,
      hangarWaveCap: spec.hangarWaveCap || 10,
      projectileSpeed: spec.projectileSpeed,
      damage: spec.damage,
      score: spec.score,
      debrisCount: spec.debrisCount,
      primaryColor: spec.primaryColor,
      secondaryColor: spec.secondaryColor,
      shieldColor: spec.shieldColor,
      boltColor: spec.boltColor,
      alive: true,
      state: 'active', // 'active' | 'dying' | 'dead'
      deathTimer: 0,
      nextChainBlast: 0,
      chainStage: 0,
      meltdownSparkTimer: 0,
      strafeSeed: Math.random() * Math.PI * 2,
      animController: null,
      subsystems: [],
    };

    // Build live 3D glowing destructible sub-system hardpoints attached to the boss group
    boss.subsystems = spec.subsystems.map((subSpec, idx) => {
      const node = buildBossSubsystemNode(THREE, subSpec);
      root.add(node.holder);
      const localOffset = new THREE.Vector3(
        subSpec.localOffset[0],
        subSpec.localOffset[1],
        subSpec.localOffset[2],
      );
      const worldPos = localOffset.clone().add(origin);
      const sub = {
        id: `boss-${bossId}-sub-${idx}-${subSpec.key}`,
        key: subSpec.key,
        name: subSpec.name,
        role: subSpec.role,
        type: 'subsystem',
        isSubsystem: true,
        bossId,
        boss,
        hp: subSpec.maxHp,
        maxHp: subSpec.maxHp,
        shield: 0,
        maxShield: 0,
        alive: true,
        localOffset,
        worldPos,
        position: worldPos,
        velocity: boss.velocity,
        hitRadius: subSpec.hitRadius,
        radius: subSpec.hitRadius,
        holder: node.holder,
        coreMesh: node.coreMesh,
        coreMat: node.coreMat,
        ringMesh: node.ringMesh,
        ringMat: node.ringMat,
        baseColor: node.baseColor,
        hitFlash: 0,
        smokeTimer: 0,
        get state() {
          return this.alive && boss.alive && boss.state === 'active' ? 'active' : 'dead';
        },
      };
      return sub;
    });

    scene.add(root);
    syncBossSubsystemsWorldPos(boss);
    spawnWarpRing(origin, spec.radius * 1.85, spec.primaryColor);
    enemies.push(boss);

    // Asynchronously upgrade Tempest Keep: The Eye (or any GLB-backed capital boss) to its real 3D fortress GLB!
    if (spec.modelUrl) {
      loadBossTemplate(spec).then((gltf) => {
        if (!gltf?.scene || boss.state === 'dead') return;
        const model = cloneSkinnedEnemyScene(gltf.scene);
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const centerVec = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scaleFactor = (spec.targetScale || spec.radius * 2) / maxDim;
        model.position.sub(centerVec);
        model.traverse((child) => {
          if (child.isMesh && child.material) {
            child.frustumCulled = false;
          }
        });

        const pivot = new THREE.Group();
        pivot.scale.setScalar(scaleFactor);
        pivot.rotation.y = spec.rotationY ?? Math.PI;
        pivot.add(model);

        // Preserve animated orbiting Naaru / Rift rings even after swapping hull to GLB!
        const preservedRings = (boss.animatedParts?.riftRings || []).map((r) => r.node);
        visualHolder.remove(hullMesh);
        visualHolder.add(pivot);
        for (const ringNode of preservedRings) {
          visualHolder.add(ringNode);
        }

        if (gltf.animations && gltf.animations.length > 0) {
          boss.animController = createModelAnimController(THREE, model, gltf.animations);
        }
      }).catch(() => {});
    }

    onBossEvent?.('boss-spawned', boss);
    return boss;
  }

  function getActiveBoss() {
    return enemies.find((e) => e.isBoss && e.alive && e.state !== 'dead') || null;
  }

  // ── PLAYER, WINGMAN & ENEMY WEAPONS ──────────────────────────────────
  function fireProjectile({
    origin,
    direction,
    speed = 540,
    damage = 22,
    color = 0xffd76e,
    fromPlayer = true,
    fromWingman = false,
    wingman = null,
    shooter = null,
    isMeteor = false,
    isHeavyPlasma = false,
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
    } else if (isHeavyPlasma) {
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const haloMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.84,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      group.add(new THREE.Mesh(heavyPlasmaCoreGeo, coreMat), new THREE.Mesh(heavyPlasmaHaloGeo, haloMat));
      group.lookAt(tmpV1.copy(origin).add(direction));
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
      speed,
      damage,
      fromPlayer,
      fromWingman,
      wingman,
      shooter,
      sourcePos: origin.clone(),
      isMeteor,
      isHeavyPlasma,
      color,
      age: 0,
      maxAge: isMeteor ? 4.2 : isHeavyPlasma ? 4.8 : 2.3,
      tracerTimer: 0,
    });
  }

  function firePrimary({ shipPos, shipQuat, color = 0xffd76e, damage = 24, dual = true, damageMultiplier = 1 }) {
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(shipQuat);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(shipQuat);
    const mult = Number.isFinite(damageMultiplier) ? damageMultiplier : 1;
    const boltDamage = (dual ? damage * 0.62 : damage) * mult;
    const offsets = dual ? [-3.4, 3.4] : [0];
    for (const ox of offsets) {
      const origin = shipPos.clone().addScaledVector(forward, 7.5).addScaledVector(right, ox);
      fireProjectile({
        origin,
        direction: forward,
        speed: 580,
        damage: boltDamage,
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
      fromPlayer: true,
      color,
      damage,
      age: 0,
      maxAge: 5.2,
      trailTimer: 0,
    });
    (audio?.playMissileLaunch || audio?.playMissile)?.();
  }

  function fireEnemySeekerMissile({ origin, direction, color = 0xff5a42, damage = 22, shooter = null, speed = 235 }) {
    const group = new THREE.Group();
    group.position.copy(origin);
    const body = new THREE.Mesh(
      missileGeo,
      new THREE.MeshBasicMaterial({ color: 0xffd0b8 }),
    );
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 10, 8),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glow.position.z = 2.4;
    group.add(body, glow);
    group.lookAt(tmpV1.copy(origin).add(direction));
    scene.add(group);

    missiles.push({
      group,
      velocity: direction.clone().normalize().multiplyScalar(speed),
      speed,
      target: null,
      fromPlayer: false,
      shooter,
      sourcePos: origin.clone(),
      color,
      damage,
      age: 0,
      maxAge: 5.8,
      trailTimer: 0,
    });
  }

  // ── CHAFF / LIGHTFORGED FLARE COUNTERMEASURES ─────────────────────────
  function deployFlares(shipPos, shipQuat, shipVel, faction = 'lightforged') {
    let pos = shipPos;
    let quat = shipQuat;
    let vel = shipVel;
    let fac = faction;
    if (shipPos && typeof shipPos === 'object' && !('x' in shipPos) && shipPos.shipPos) {
      pos = shipPos.shipPos;
      quat = shipPos.shipQuat;
      vel = shipPos.shipVel;
      fac = shipPos.faction || faction;
    }
    if (!pos) return { deployed: 0, duration: 3.5, flaresActive: flares.length };

    const palette = getFlarePalette(fac);
    const forward = tmpV1.set(0, 0, -1);
    const right = tmpV2.set(1, 0, 0);
    const up = tmpV3.set(0, 1, 0);
    if (quat) {
      forward.applyQuaternion(quat);
      right.applyQuaternion(quat);
      up.applyQuaternion(quat);
    }

    const baseVelX = vel && typeof vel.x === 'number' ? vel.x * 0.42 : 0;
    const baseVelY = vel && typeof vel.y === 'number' ? vel.y * 0.42 : 0;
    const baseVelZ = vel && typeof vel.z === 'number' ? vel.z * 0.42 : 0;

    // 6 dazzling incandescent flare orbs fanning out port & starboard behind the ship
    const flarePatterns = [
      { side: -1, out: 0.72, back: 0.65, elev: 0.18, spd: 86 },
      { side: 1, out: 0.72, back: 0.65, elev: 0.18, spd: 86 },
      { side: -1, out: 0.96, back: 0.46, elev: -0.22, spd: 108 },
      { side: 1, out: 0.96, back: 0.46, elev: -0.22, spd: 108 },
      { side: -1, out: 0.44, back: 0.88, elev: -0.36, spd: 72 },
      { side: 1, out: 0.44, back: 0.88, elev: -0.36, spd: 72 },
    ];

    for (let i = 0; i < flarePatterns.length; i++) {
      const pat = flarePatterns[i];
      const group = new THREE.Group();
      group.position.set(
        pos.x - forward.x * 7 + right.x * (pat.side * 4.5),
        pos.y - forward.y * 7 + right.y * (pat.side * 4.5),
        pos.z - forward.z * 7 + right.z * (pat.side * 4.5),
      );

      const coreMat = new THREE.MeshBasicMaterial({
        color: palette.core,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const haloMat = new THREE.MeshBasicMaterial({
        color: palette.halo,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const starMat = new THREE.MeshBasicMaterial({
        color: palette.spark,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const coreMesh = new THREE.Mesh(flareCoreGeo, coreMat);
      const haloMesh = new THREE.Mesh(flareHaloGeo, haloMat);
      const starMesh = new THREE.Mesh(flareStarGeo, starMat);
      group.add(coreMesh, haloMesh, starMesh);
      scene.add(group);

      const ejectDir = new THREE.Vector3(
        right.x * pat.side * pat.out - forward.x * pat.back + up.x * pat.elev,
        right.y * pat.side * pat.out - forward.y * pat.back + up.y * pat.elev,
        right.z * pat.side * pat.out - forward.z * pat.back + up.z * pat.elev,
      ).normalize();

      const flareVel = ejectDir.multiplyScalar(pat.spd);
      flareVel.x += baseVelX;
      flareVel.y += baseVelY;
      flareVel.z += baseVelZ;

      flares.push({
        group,
        coreMat,
        haloMat,
        starMat,
        haloMesh,
        starMesh,
        position: group.position,
        velocity: flareVel,
        age: 0,
        maxAge: 3.35 + (i % 3) * 0.16,
        emberTimer: 0.02 * i,
        haloColor: palette.halo,
        sparkColor: palette.spark,
        alive: true,
      });
    }

    // Immediate aft burst of sparkling countermeasure chaff
    const aftPos = tmpV4.copy(pos).addScaledVector(forward, -9);
    spawnEmberBurst(aftPos, 36, [32, 125], palette.halo, palette.spark, 1.15);
    onCameraTrauma?.(0.14);
    onExplosionFlash?.(palette.halo, 0.34);
    (audio?.playFlareDeploy || audio?.playCountermeasure)?.();

    return { deployed: flarePatterns.length, duration: 3.5, flaresActive: flares.length };
  }

  // ── AUTONOMOUS ALLIED WINGMEN ESCORT SQUADRON ─────────────────────────
  function emitWingmanChatter(name, text, faction) {
    if (!wingmanChatterCb || !text) return;
    wingmanChatterCb({ name, text, faction });
  }

  function emitWingmanKillChatter(wingman) {
    if (!wingman || wingmanChatterCooldown > 0) return;
    wingmanChatterCooldown = 7.5;
    const lines = wingman.killLines || ['Hostile eliminated!'];
    const line = lines[Math.floor(Math.random() * lines.length)];
    emitWingmanChatter(wingman.name, line, wingman.faction);
  }

  function clearWingmen() {
    for (let i = 0; i < wingmen.length; i++) {
      const w = wingmen[i];
      scene.remove(w.root);
      w.root.traverse?.((child) => {
        if (child.isMesh) {
          child.geometry?.dispose?.();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m?.dispose?.());
          } else {
            child.material?.dispose?.();
          }
        }
      });
    }
    wingmen.length = 0;
  }

  function spawnWingmen(shipPos, shipQuat, faction = 'lightforged') {
    let pos = shipPos;
    let quat = shipQuat;
    let fac = faction;
    if (shipPos && typeof shipPos === 'object' && !('x' in shipPos) && shipPos.shipPos) {
      pos = shipPos.shipPos;
      quat = shipPos.shipQuat;
      fac = shipPos.faction || faction;
    }

    clearWingmen();

    const styleKey = normalizeWingmanFaction(fac);
    const squadron = WINGMAN_SQUADRONS[styleKey] || WINGMAN_SQUADRONS.lightforged;
    const origin = pos ? new THREE.Vector3(pos.x, pos.y, pos.z) : new THREE.Vector3(0, 0, 0);
    const baseQuat = quat ? quat.clone() : new THREE.Quaternion();
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(baseQuat);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(baseQuat);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(baseQuat);

    for (let i = 0; i < squadron.pilots.length; i++) {
      const pilot = squadron.pilots[i];
      const root = new THREE.Group();
      const spawnPos = origin.clone()
        .addScaledVector(right, pilot.side * 54)
        .addScaledVector(forward, -28)
        .addScaledVector(up, pilot.side * 4);
      root.position.copy(spawnPos);
      root.quaternion.copy(baseQuat);

      const { visual, plumeMesh, plumeMat, wingtipOffsets } = buildWingmanMesh(THREE, styleKey);
      root.add(visual);
      scene.add(root);

      spawnWarpRing(spawnPos, 16, squadron.warpColor);

      wingmen.push({
        id: `wingman-${i + 1}`,
        name: pilot.name,
        faction: squadron.faction,
        styleKey,
        side: pilot.side,
        root,
        visual,
        plumeMesh,
        plumeMat,
        wingtipOffsets,
        position: root.position,
        quaternion: root.quaternion,
        velocity: forward.clone().multiplyScalar(140),
        speed: 140,
        hp: 420,
        maxHp: 420,
        status: 'formation',
        boltColor: squadron.boltColor,
        trailColor: squadron.trailColor,
        fireCooldown: 0.6 + i * 0.35,
        trailTimer: 0.05 * i,
        bankAngle: 0,
        seed: Math.random() * Math.PI * 2,
        targetId: null,
        killLines: pilot.killLines,
      });
    }

    // Crisp squadron arrival radio callout from wing leader
    const leader = squadron.pilots[0];
    if (leader) {
      wingmanChatterCooldown = 4.5;
      emitWingmanChatter(leader.name, leader.spawnLine, squadron.faction);
    }

    return getWingmen();
  }

  function getWingmen() {
    return wingmen.map((w) => ({
      id: w.id,
      name: w.name,
      faction: w.faction,
      worldPos: w.position.clone(),
      hpPct: w.maxHp > 0 ? Math.max(0, Math.min(1, w.hp / w.maxHp)) : 0,
      status: w.status,
    }));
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
        if (!e.alive || e.state !== 'active') continue;
        const d = e.position.distanceTo(shipPos);
        if (d < 360 + (e.isBoss ? e.radius : 0)) {
          if (e.isBoss && e.subsystems) {
            for (const sub of e.subsystems) {
              if (!sub.alive) continue;
              const sd = sub.worldPos.distanceTo(shipPos);
              if (sd < 380) {
                damageBossSubsystem(e, sub, 145 * Math.max(0.25, 1 - sd / 460), shipPos, { fromPlayer: true, isCrit: true, isUltimate: true, hitPos: sub.worldPos });
              }
            }
          }
          damageEnemy(e, 220 * Math.max(0.2, 1 - d / (440 + (e.isBoss ? e.radius : 0))), shipPos, { fromPlayer: true, isCrit: true, isUltimate: true, hitPos: e.position });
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
      // phase-barrage: Rapid-fire 8-missile lock-on swarm (targets boss sub-systems + fighters!)
      const liveTargets = getLockableTargets();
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
        const tgt = liveTargets.length ? liveTargets[i % liveTargets.length] : null;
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
          fromPlayer: true,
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

  // ── DAMAGE, MULTI-PHASE BOSS TRANSITIONS & CHAIN-DETONATION ──────────
  function clearBossLocks(boss) {
    if (!boss) return;
    if (lockedTargetId === boss.id) {
      lockedTargetId = null;
    }
    if (boss.subsystems) {
      for (const sub of boss.subsystems) {
        if (lockedTargetId === sub.id) lockedTargetId = null;
      }
    }
  }

  function triggerBossPhase2(boss, playerPos) {
    if (!boss || !boss.isBoss || boss.phase >= 2) return;
    boss.phase = 2;
    boss.shield = 0;
    if (boss.shieldMesh) {
      boss.shieldMesh.visible = false;
    }
    spawnExplosion({
      position: boss.position.clone(),
      scale: 2.8,
      isCapital: true,
      debrisCount: 0,
      innerColor: 0xe6fbff,
      outerColor: boss.shieldColor,
      ringColor: boss.shieldColor,
      playerPos,
    });
    spawnDamageCallout({
      text: 'SHIELD DOWN!',
      worldPos: boss.position,
      kind: 'shield',
      scaleMult: 1.55,
    });
    onBossEvent?.('phase2', boss);
  }

  function checkBossPhaseAndDeath(boss, playerPos) {
    if (!boss || !boss.isBoss || !boss.alive || boss.state !== 'active') return;

    const nonCoreAlive = boss.subsystems.some((s) => s.alive && s.role !== 'core');
    if (boss.phase < 2 && (!nonCoreAlive || boss.shield <= 0)) {
      triggerBossPhase2(boss, playerPos);
    }

    if (boss.hp > 0 && boss.hp / boss.maxHp < 0.30 && boss.phase < 3) {
      if (boss.phase < 2) {
        triggerBossPhase2(boss, playerPos);
      }
      boss.phase = 3;
      spawnExplosion({
        position: boss.position.clone(),
        scale: 2.1,
        isCapital: false,
        debrisCount: 8,
        innerColor: 0xfff0b0,
        outerColor: boss.secondaryColor,
        ringColor: 0xff6e38,
        playerPos,
      });
      onBossEvent?.('phase3', boss);
    }

    if (boss.hp <= 0) {
      boss.hp = 0;
      boss.state = 'dying';
      boss.deathTimer = 0;
      boss.chainStage = 0;
      boss.nextChainBlast = 0.08;
      if (boss.shieldMesh) {
        boss.shieldMesh.visible = false;
      }
      clearBossLocks(boss);
      triggerKillSlowMo(0.14, 0.36);
    }
  }

  function damageBossSubsystem(boss, sub, amount, playerPos, meta = {}) {
    if (!boss || !boss.isBoss || !boss.alive || boss.state !== 'active') return;
    if (!sub || !sub.alive) return;

    const fromPlayer = meta.fromPlayer !== false;
    const hasShieldGens = boss.subsystems.some((s) => s.role === 'shield');
    const aliveShieldGens = boss.subsystems.filter((s) => s.alive && s.role === 'shield').length;
    const aliveNonCore = boss.subsystems.filter((s) => s.alive && s.role !== 'core').length;

    let dmgMult = 1.0;
    let mitigated = false;
    if (sub.role === 'core') {
      const coreMitigated = hasShieldGens
        ? aliveShieldGens > 0
        : (boss.phase === 1 && aliveNonCore > 0);
      if (coreMitigated) {
        dmgMult = 0.25;
        mitigated = true;
        boss.shieldFlash = Math.max(boss.shieldFlash, 0.85);
      }
    }

    const effective = amount * dmgMult;
    sub.hp = Math.max(0, sub.hp - effective);
    sub.hitFlash = 1.0;

    if (sub.role === 'core') {
      boss.hp = Math.max(0, boss.hp - effective);
    } else {
      if (boss.shield > 0) {
        boss.shield = Math.max(0, boss.shield - effective * 0.45);
        boss.shieldFlash = 1.0;
      }
      boss.hp = Math.max(0, boss.hp - effective * 0.45);
    }

    const hitWorldPos = meta.hitPos ? meta.hitPos.clone() : sub.worldPos.clone();
    const roundedDmg = Math.max(1, Math.round(effective));
    let subDestroyed = false;

    if (sub.hp <= 0 && sub.alive) {
      subDestroyed = true;
      sub.alive = false;
      sub.hp = 0;
      if (sub.coreMat) {
        sub.coreMat.color.setHex(0x281e1a);
      }
      if (sub.ringMesh) {
        sub.ringMesh.visible = false;
      }
      spawnExplosion({
        position: sub.worldPos.clone(),
        scale: 1.75,
        isCapital: false,
        debrisCount: 10,
        innerColor: 0xfff0a8,
        outerColor: boss.secondaryColor,
        ringColor: boss.primaryColor,
        playerPos,
      });
      if (lockedTargetId === sub.id) {
        lockedTargetId = null;
      }
      if (sub.role === 'core' && boss.hp > 0) {
        // Destroying the exposed core ruptures the capital reactor!
        boss.hp = Math.max(0, boss.hp - boss.maxHp * 0.35);
      }
      triggerKillSlowMo(0.11, 0.38);
      onBossEvent?.('subsystem-destroyed', boss, sub);
    }

    if (fromPlayer) {
      const hitKind = subDestroyed ? 'kill' : (mitigated ? 'shield' : 'crit');
      hitmarkerCb?.({
        kind: hitKind,
        damage: roundedDmg,
        worldPos: hitWorldPos,
        isBoss: true,
      });
      spawnDamageCallout({
        text: subDestroyed
          ? 'SUBSYSTEM DOWN!'
          : (mitigated ? `-${roundedDmg}` : `CRIT -${roundedDmg}!`),
        worldPos: hitWorldPos,
        kind: hitKind,
        scaleMult: subDestroyed ? 1.45 : (mitigated ? 0.95 : 1.18),
      });
    } else if (meta.fromWingman && subDestroyed) {
      emitWingmanKillChatter(meta.wingman);
    }

    checkBossPhaseAndDeath(boss, playerPos);
  }

  function damageEnemy(enemy, amount, playerPos, meta = {}) {
    if (!enemy || !enemy.alive || enemy.state !== 'active') return;

    const fromPlayer = meta.fromPlayer !== false;
    const hitWorldPos = meta.hitPos ? meta.hitPos.clone() : enemy.position.clone();

    if (enemy.isBoss) {
      let remaining = amount;
      const hadShield = enemy.shield > 0;
      let absorbed = 0;
      if (enemy.shield > 0) {
        absorbed = Math.min(enemy.shield, remaining);
        enemy.shield -= absorbed;
        remaining -= absorbed;
        enemy.shieldFlash = 1.0;
        if (enemy.shield <= 0 && enemy.shieldMesh) {
          enemy.shieldMesh.visible = false;
        }
      }
      const shieldJustBroke = hadShield && enemy.shield <= 0;
      let hullDealt = 0;
      if (remaining > 0) {
        const nonCoreAlive = enemy.subsystems.some((s) => s.alive && s.role !== 'core');
        const hullScale = enemy.phase === 1 && nonCoreAlive ? 0.35 : 1.0;
        hullDealt = remaining * hullScale;
        enemy.hp = Math.max(0, enemy.hp - hullDealt);
      }
      const totalDealt = Math.max(1, Math.round(absorbed + hullDealt));
      const killed = enemy.hp <= 0;
      const isCrit = !killed && hullDealt > 0 && (enemy.phase >= 2 || Boolean(meta.isCrit) || Boolean(meta.isMissile));

      if (fromPlayer) {
        const kind = killed ? 'kill' : (shieldJustBroke || (absorbed > 0 && hullDealt <= 0) ? 'shield' : (isCrit ? 'crit' : 'hull'));
        hitmarkerCb?.({
          kind,
          damage: totalDealt,
          worldPos: hitWorldPos,
          isBoss: true,
        });
        spawnDamageCallout({
          text: killed
            ? 'BOSS DOWN!'
            : shieldJustBroke
              ? 'SHIELD DOWN!'
              : isCrit
                ? `CRIT -${totalDealt}!`
                : `-${totalDealt}`,
          worldPos: hitWorldPos,
          kind,
          scaleMult: killed ? 1.55 : (isCrit || shieldJustBroke ? 1.2 : 1.0),
        });
      }

      checkBossPhaseAndDeath(enemy, playerPos);
      return;
    }

    let remaining = amount;
    const hadShield = enemy.shield > 0;
    let absorbed = 0;
    if (enemy.shield > 0) {
      absorbed = Math.min(enemy.shield, remaining);
      enemy.shield -= absorbed;
      remaining -= absorbed;
      enemy.shieldFlash = 1.0;
      if (enemy.shield <= 0) {
        enemy.shieldMesh.visible = false;
      }
    }
    const shieldJustBroke = hadShield && enemy.shield <= 0;

    // Subtle weakpoint crit bonus on unshielded hull shots from player for crisp combat feel
    let isCrit = false;
    let hullDealt = 0;
    if (remaining > 0) {
      if (fromPlayer && (meta.isCrit || meta.isMissile || Math.random() < 0.16)) {
        isCrit = true;
        hullDealt = meta.isMissile ? remaining : remaining * 1.3;
      } else {
        hullDealt = remaining;
      }
      enemy.hp -= hullDealt;
    }

    const totalDealt = Math.max(1, Math.round(absorbed + hullDealt));
    const killed = enemy.hp <= 0;

    if (fromPlayer) {
      const kind = killed
        ? 'kill'
        : (shieldJustBroke || (absorbed > 0 && hullDealt <= 0))
          ? 'shield'
          : isCrit
            ? 'crit'
            : 'hull';
      hitmarkerCb?.({
        kind,
        damage: totalDealt,
        worldPos: hitWorldPos,
        isBoss: false,
      });
      spawnDamageCallout({
        text: killed
          ? `-${totalDealt}`
          : shieldJustBroke
            ? 'SHIELD DOWN!'
            : isCrit
              ? `CRIT -${totalDealt}!`
              : `-${totalDealt}`,
        worldPos: hitWorldPos,
        kind,
        scaleMult: killed ? 1.28 : (isCrit || shieldJustBroke ? 1.15 : 0.95),
      });
    }

    if (killed) {
      enemy.hp = 0;
      if (meta.fromWingman) {
        emitWingmanKillChatter(meta.wingman);
      }
      if (enemy.type === 'battleship') {
        // Capital Ship 1.6s dramatic Chain-Detonation Sequence + Death glTF animation!
        enemy.state = 'dying';
        enemy.deathTimer = 0;
        enemy.nextChainBlast = 0.05;
        enemy.animController?.playOneShot('Death', { holdEnd: true, fade: 0.12 });
        if (lockedTargetId === enemy.id) lockedTargetId = null;
        if (fromPlayer) triggerKillSlowMo(0.11, 0.38);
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
        if (fromPlayer && enemy.type === 'corvette') {
          triggerKillSlowMo(0.09, 0.42);
        }
        cleanupEnemy(enemy);
        onEnemyDestroyed?.(enemy);
      }
    }
  }

  function cleanupEnemy(enemy) {
    scene.remove(enemy.root);
    enemy.animController?.dispose?.();
    if (enemy.isBoss) {
      clearBossLocks(enemy);
    } else if (lockedTargetId === enemy.id) {
      lockedTargetId = null;
    }
  }

  // ── TARGET LOCKING & PREDICTIVE LEAD PIP ──────────────────────────────
  function getSubsystemRolePriority(role) {
    if (role === 'shield') return 0;
    if (role === 'hangar' || role === 'weapon') return 1;
    return 2; // 'core'
  }

  function getLockableTargets() {
    const targets = [];
    for (const e of enemies) {
      if (!e.alive || e.state !== 'active') continue;
      if (e.isBoss) {
        const aliveSubs = (e.subsystems || []).filter((s) => s.alive);
        if (aliveSubs.length > 0) {
          aliveSubs.sort((a, b) => getSubsystemRolePriority(a.role) - getSubsystemRolePriority(b.role));
          for (const sub of aliveSubs) targets.push(sub);
        } else {
          targets.push(e);
        }
      } else {
        targets.push(e);
      }
    }
    return targets;
  }

  function findNearestEnemy(origin, forwardDir = null) {
    const candidates = getLockableTargets();
    let best = null;
    let bestScore = Infinity;
    for (const t of candidates) {
      const dist = origin ? t.position.distanceTo(origin) : 0;
      let score = dist;
      if (forwardDir && origin) {
        tmpV1.copy(t.position).sub(origin);
        if (tmpV1.lengthSq() > 1e-6) {
          tmpV1.normalize();
          const dot = tmpV1.dot(forwardDir);
          score *= (1.45 - dot * 0.55);
        }
      }
      // Prioritize alive Boss sub-systems (shield generators -> hangar/weapon -> exposed core)
      if (t.isSubsystem && t.boss) {
        const bossHasShieldGens = t.boss.subsystems.some((s) => s.alive && s.role === 'shield');
        if (t.role === 'shield') {
          score *= 0.42;
        } else if (t.role === 'hangar' || t.role === 'weapon') {
          score *= 0.54;
        } else if (t.role === 'core') {
          score *= bossHasShieldGens ? 1.18 : 0.48;
        }
      }
      if (score < bestScore) {
        bestScore = score;
        best = t;
      }
    }
    return best;
  }

  function cycleTarget(playerPos, forwardDir) {
    const live = getLockableTargets();
    if (live.length === 0) {
      lockedTargetId = null;
      return null;
    }
    live.sort((a, b) => {
      const aSub = a.isSubsystem ? 0 : 1;
      const bSub = b.isSubsystem ? 0 : 1;
      if (aSub !== bSub) return aSub - bSub;
      if (a.isSubsystem && b.isSubsystem) {
        const pr = getSubsystemRolePriority(a.role) - getSubsystemRolePriority(b.role);
        if (pr !== 0) return pr;
      }
      const da = playerPos ? a.position.distanceTo(playerPos) : 0;
      const db = playerPos ? b.position.distanceTo(playerPos) : 0;
      return da - db;
    });
    const idx = live.findIndex((t) => t.id === lockedTargetId);
    const next = live[(idx + 1) % live.length] || findNearestEnemy(playerPos, forwardDir);
    lockedTargetId = next ? next.id : null;
    return next;
  }

  function getActiveTarget(playerPos, forwardDir) {
    const live = getLockableTargets();
    let target = live.find((t) => t.id === lockedTargetId);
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
    const forward = playerQuat
      ? new THREE.Vector3(0, 0, -1).applyQuaternion(playerQuat)
      : new THREE.Vector3(0, 0, -1);
    const target = getActiveTarget(playerPos, forward);
    const markers = [];

    for (const e of enemies) {
      if (!e.alive || e.state === 'dead') continue;

      if (e.isBoss) {
        const aliveSubs = (e.subsystems || []).filter((s) => s.alive);
        if (aliveSubs.length > 0 && e.state === 'active') {
          for (const sub of aliveSubs) {
            const proj = projectToScreen(sub.worldPos, camera, width, height);
            const dist = playerPos ? sub.worldPos.distanceTo(playerPos) : 0;
            const isLocked = Boolean(target && sub.id === target.id);
            let lead = null;
            if (isLocked) {
              const flightTime = Math.min(1.8, dist / 580);
              const leadPos = tmpV2.copy(sub.worldPos).addScaledVector(e.velocity, flightTime);
              lead = projectToScreen(leadPos, camera, width, height);
            }
            markers.push({
              id: sub.id,
              name: sub.name,
              type: 'subsystem',
              role: sub.role,
              isSubsystem: true,
              bossId: e.id,
              dist,
              hpPct: sub.maxHp > 0 ? sub.hp / sub.maxHp : 0,
              shieldPct: 0,
              isLocked,
              screen: proj,
              lead,
            });
          }
        } else {
          const proj = projectToScreen(e.position, camera, width, height);
          const dist = playerPos ? e.position.distanceTo(playerPos) : 0;
          const isLocked = Boolean(target && e.id === target.id);
          let lead = null;
          if (isLocked && e.state === 'active') {
            const flightTime = Math.min(1.8, dist / 580);
            const leadPos = tmpV2.copy(e.position).addScaledVector(e.velocity, flightTime);
            lead = projectToScreen(leadPos, camera, width, height);
          }
          markers.push({
            id: e.id,
            name: e.bossName,
            type: 'boss',
            isBoss: true,
            dist,
            hpPct: e.maxHp > 0 ? e.hp / e.maxHp : 0,
            shieldPct: e.maxShield > 0 ? e.shield / e.maxShield : 0,
            isLocked,
            screen: proj,
            lead,
          });
        }
        continue;
      }

      const proj = projectToScreen(e.position, camera, width, height);
      const dist = playerPos ? e.position.distanceTo(playerPos) : 0;
      const isLocked = Boolean(target && e.id === target.id);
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

    const activeBoss = getActiveBoss();
    const boss = activeBoss
      ? {
          id: activeBoss.id,
          bossType: activeBoss.bossType,
          name: activeBoss.bossName,
          title: activeBoss.bossTitle,
          hpPct: activeBoss.maxHp > 0 ? Math.max(0, activeBoss.hp / activeBoss.maxHp) : 0,
          shieldPct: activeBoss.maxShield > 0 ? Math.max(0, activeBoss.shield / activeBoss.maxShield) : 0,
          phase: activeBoss.phase,
          phaseLabel: getBossPhaseLabel(activeBoss.phase),
          dist: playerPos ? activeBoss.position.distanceTo(playerPos) : 0,
          screen: projectToScreen(activeBoss.position, camera, width, height),
          subsystems: activeBoss.subsystems.map((sub) => ({
            id: sub.id,
            name: sub.name,
            role: sub.role,
            hpPct: sub.maxHp > 0 ? Math.max(0, sub.hp / sub.maxHp) : 0,
            alive: sub.alive,
            isLocked: Boolean(target && target.id === sub.id),
            screen: projectToScreen(sub.worldPos, camera, width, height),
            dist: playerPos ? sub.worldPos.distanceTo(playerPos) : 0,
          })),
        }
      : null;

    const enemyCount = enemies.filter((e) => e.alive && e.state !== 'dead').length;
    return {
      target,
      targetDistance: target && playerPos ? target.position.distanceTo(playerPos) : null,
      markers,
      hostileCount: enemyCount,
      enemyCount,
      boss,
      wingmen: getWingmen(),
      activeFlares: flares.length,
      incomingMissiles: missiles.filter((m) => m.fromPlayer === false).length,
    };
  }

  function findNearestFlare(pos, maxDist = 420) {
    if (flares.length === 0) return null;
    const maxSq = maxDist * maxDist;
    let best = null;
    let bestSq = maxSq;
    for (let i = 0; i < flares.length; i++) {
      const f = flares[i];
      if (!f.alive) continue;
      const dSq = pos.distanceToSquared(f.position);
      if (dSq < bestSq) {
        bestSq = dSq;
        best = f;
      }
    }
    return best;
  }

  function handleIncomingPlayerHit(damage, sourceWorldPos, playerShield) {
    const dmgRes = onPlayerDamaged?.(damage);
    const shieldBroken = typeof dmgRes === 'object' && dmgRes !== null && 'shieldBroken' in dmgRes
      ? Boolean(dmgRes.shieldBroken)
      : (typeof playerShield === 'number' && playerShield > 0 && damage >= playerShield);
    if (incomingThreatCb && sourceWorldPos) {
      incomingThreatCb({
        worldPos: sourceWorldPos.clone(),
        damage: Math.round(damage),
        shieldBroken,
      });
    }
  }

  // ── MAIN COMBAT UPDATE LOOP ───────────────────────────────────────────
  function advanceEnemy(e, desiredDir, dt, speed, obstacles) {
    if (obstacles) {
      applyObstacleAvoidanceToDir(e.position, desiredDir, obstacles, e.radius);
    }
    if (forwardAxis.dot(desiredDir) < -0.999) {
      tmpQuat.setFromAxisAngle(upAxis, Math.PI);
    } else {
      tmpQuat.setFromUnitVectors(forwardAxis, desiredDir);
    }
    e.quaternion.slerp(tmpQuat, 1 - Math.exp(-e.turnRate * (e.patrol?.threat.turnBoost ?? 1) * dt));
    const forward = tmpV2.set(0, 0, -1).applyQuaternion(e.quaternion);
    e.velocity.copy(forward).multiplyScalar(speed);
    e.position.addScaledVector(e.velocity, dt);
    if (obstacles) {
      clampOutsideObstacles(e.position, e.velocity, obstacles, e.radius);
    }
    return forward;
  }

  function update(dt, {
    playerPos,
    playerQuat,
    playerVelocity = null,
    playerRadius = 9,
    paused = false,
    obstacles = [],
    playerShield = null,
    rawDt = null,
  } = {}) {
    if (paused) return;
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const realDt = typeof rawDt === 'number' && Number.isFinite(rawDt)
      ? Math.min(0.05, Math.max(0.001, rawDt))
      : safeDt;
    const hasObstacles = Array.isArray(obstacles) && obstacles.length > 0;
    const flightObstacles = hasObstacles ? obstacles : null;
    elapsedCombat += safeDt;

    if (killSlowMoTimer > 0) {
      killSlowMoTimer = Math.max(0, killSlowMoTimer - realDt);
    }
    if (wingmanChatterCooldown > 0) {
      wingmanChatterCooldown = Math.max(0, wingmanChatterCooldown - safeDt);
    }

    // 1. Update Enemies, Capital Bosses & AI Squadrons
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
        e.shieldMat.uniforms.uIntensity.value = (e.isBoss ? 0.22 : 0.14) + e.shieldFlash * 1.15;
      }

      // Choreographed Capital Boss Multi-Stage Chain Detonation (3 staggered blasts + huge shockwave + 36 debris!)
      if (e.isBoss && e.state === 'dying') {
        e.deathTimer += safeDt;
        e.root.rotation.z += safeDt * 0.22;
        e.root.rotation.x += safeDt * 0.11;
        e.position.y -= safeDt * 3.2;
        syncBossSubsystemsWorldPos(e);

        const stageTimes = [0.08, 0.65, 1.22];
        const stageOffsets = [
          [-e.radius * 0.62, 12, 18],
          [e.radius * 0.64, -10, -24],
          [0, 22, -12],
        ];
        if (e.chainStage < 3 && e.deathTimer >= stageTimes[e.chainStage]) {
          const off = stageOffsets[e.chainStage];
          const blastPos = new THREE.Vector3(off[0], off[1], off[2])
            .applyQuaternion(e.quaternion)
            .add(e.position);
          spawnExplosion({
            position: blastPos,
            scale: 1.85 + e.chainStage * 0.35,
            isCapital: false,
            debrisCount: 6,
            innerColor: 0xfff0b0,
            outerColor: e.secondaryColor,
            ringColor: e.primaryColor,
            playerPos,
          });
          e.chainStage += 1;
        }

        if (e.deathTimer >= 1.85) {
          e.alive = false;
          e.state = 'dead';
          spawnExplosion({
            position: e.position.clone(),
            scale: 3.8,
            isCapital: true,
            debrisCount: 36,
            innerColor: 0xfff8c2,
            outerColor: e.secondaryColor,
            ringColor: e.primaryColor,
            playerPos,
          });
          triggerKillSlowMo(0.15, 0.35);
          cleanupEnemy(e);
          onBossEvent?.('boss-defeated', e);
          onEnemyDestroyed?.(e);
          enemies.splice(i, 1);
        }
        continue;
      }

      // Standard Capital Battleship 1.6s Chain-Detonation Sequence!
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
          triggerKillSlowMo(0.12, 0.38);
          cleanupEnemy(e);
          onEnemyDestroyed?.(e);
          enemies.splice(i, 1);
        }
        continue;
      }

      // Active Capital Boss AI, Orbit, Sub-System Animation, Dual Plasma Salvos & Hangar Bay
      if (e.isBoss) {
        // Animate Void Leviathan / Tempest Keep orbiting rings
        if (e.animatedParts?.riftRings) {
          for (const rr of e.animatedParts.riftRings) {
            rr.node.rotation.z += rr.speed * safeDt;
          }
        }

        // Slow majestic broadside orbit around anchor
        const angularStep = (e.speed / Math.max(120, e.orbitRadius)) * safeDt;
        e.orbitAngle += angularStep;
        const targetX = e.anchor.x + Math.cos(e.orbitAngle) * e.orbitRadius;
        const targetY = e.anchor.y + Math.sin(e.orbitAngle * 2.0) * 28;
        const targetZ = e.anchor.z + Math.sin(e.orbitAngle) * e.orbitRadius;
        const desiredDir = new THREE.Vector3(targetX - e.position.x, targetY - e.position.y, targetZ - e.position.z);
        if (desiredDir.lengthSq() > 1e-4) {
          desiredDir.normalize();
        } else {
          desiredDir.set(0, 0, -1);
        }
        if (hasObstacles) {
          applyObstacleAvoidanceToDir(e.position, desiredDir, obstacles, e.radius);
        }
        if (forwardAxis.dot(desiredDir) < -0.999) {
          tmpQuat.setFromAxisAngle(upAxis, Math.PI);
        } else {
          tmpQuat.setFromUnitVectors(forwardAxis, desiredDir);
        }
        e.quaternion.slerp(tmpQuat, 1 - Math.exp(-e.turnRate * safeDt));
        const fwd = tmpV2.set(0, 0, -1).applyQuaternion(e.quaternion);
        e.velocity.copy(fwd).multiplyScalar(e.speed);
        e.position.addScaledVector(e.velocity, safeDt);
        if (hasObstacles) {
          clampOutsideObstacles(e.position, e.velocity, obstacles, e.radius);
        }
        syncBossSubsystemsWorldPos(e);

        // Animate Sub-System hardpoint rings, hit flashes & ruined smoke embers
        for (const sub of e.subsystems) {
          if (sub.alive) {
            if (sub.ringMesh) {
              sub.ringMesh.rotation.z += safeDt * 1.85;
            }
            if (sub.coreMesh) {
              sub.coreMesh.rotation.y += safeDt * 1.1;
              const pulse = 1.0 + Math.sin((e.shieldMat?.uniforms?.uTime?.value || 0) * 4.2 + sub.hitRadius) * 0.08 + sub.hitFlash * 0.25;
              sub.coreMesh.scale.setScalar(pulse);
            }
            if (sub.hitFlash > 0) {
              sub.hitFlash = Math.max(0, sub.hitFlash - safeDt * 5.0);
              if (sub.coreMat) {
                sub.coreMat.color.setHex(sub.hitFlash > 0.35 ? 0xffffff : sub.baseColor);
              }
            }
          } else {
            sub.smokeTimer -= safeDt;
            if (sub.smokeTimer <= 0) {
              sub.smokeTimer = 0.35 + Math.random() * 0.25;
              spawnEmberBurst(sub.worldPos, 2, [6, 26], 0xff8c2a, 0xff4518, 0.65);
            }
          }
        }

        // Phase 3 Critical Meltdown hull spark venting
        if (e.phase >= 3) {
          e.meltdownSparkTimer -= safeDt;
          if (e.meltdownSparkTimer <= 0) {
            e.meltdownSparkTimer = 0.28 + Math.random() * 0.22;
            const ventPos = e.position.clone().add(new THREE.Vector3(
              (Math.random() - 0.5) * e.radius * 0.9,
              (Math.random() - 0.5) * e.radius * 0.4,
              (Math.random() - 0.5) * e.radius * 1.1,
            ));
            spawnEmberBurst(ventPos, 5, [14, 52], e.secondaryColor, 0xffc84a, 0.75);
          }
        }

        // Fel Carrier Hangar Launch Bay: spawns a pair of Legion fighters every 18s while alive
        if (e.bossType === 'fel-carrier') {
          const hangarSub = e.subsystems.find((s) => s.role === 'hangar');
          if (hangarSub && hangarSub.alive) {
            e.hangarTimer -= safeDt;
            if (e.hangarTimer <= 0) {
              e.hangarTimer = e.hangarInterval || 18;
              const activeMinions = enemies.filter((en) => en.alive && !en.isBoss).length;
              const cap = e.hangarWaveCap || 10;
              if (activeMinions < cap) {
                const launchCount = Math.min(2, cap - activeMinions);
                const rightVec = new THREE.Vector3(1, 0, 0).applyQuaternion(e.quaternion);
                for (let k = 0; k < launchCount; k++) {
                  const side = k === 0 ? -1 : 1;
                  const spawnPos = hangarSub.worldPos.clone()
                    .addScaledVector(rightVec, side * 24)
                    .add(new THREE.Vector3(0, -14, 0));
                  spawnEnemy('fighter', spawnPos, { withWarp: true });
                }
                onBossEvent?.('hangar-launch', e, hangarSub);
              }
            }
          }
        }

        // Tempest Keep: The Eye — launches Sunfury Phoenix / Tempest Fighter defenders!
        if (e.bossType === 'tempest-keep') {
          const conduitSub = e.subsystems.find((s) => s.key === 'botanica-conduit') || e.subsystems.find((s) => s.alive);
          if (conduitSub && conduitSub.alive) {
            e.hangarTimer -= safeDt;
            if (e.hangarTimer <= 0) {
              e.hangarTimer = e.hangarInterval || 16;
              const activeMinions = enemies.filter((en) => en.alive && !en.isBoss).length;
              const cap = e.hangarWaveCap || 10;
              if (activeMinions < cap) {
                const launchCount = Math.min(2, cap - activeMinions);
                const rightVec = new THREE.Vector3(1, 0, 0).applyQuaternion(e.quaternion);
                for (let k = 0; k < launchCount; k++) {
                  const side = k === 0 ? -1 : 1;
                  const spawnPos = conduitSub.worldPos.clone()
                    .addScaledVector(rightVec, side * 26)
                    .add(new THREE.Vector3(0, 10, 0));
                  const defender = spawnEnemy('fighter', spawnPos, { withWarp: false });
                  defender.name = k === 0 ? 'Sunfury Phoenix Interceptor' : 'Tempest Keep Defender';
                  if (defender.shieldMat?.uniforms?.uColor) {
                    defender.shieldMat.uniforms.uColor.value.setHex(0xf294ff);
                  }
                  spawnWarpRing(spawnPos, 16, k === 0 ? 0xffb066 : 0xf294ff);
                }
                onBossEvent?.('hangar-launch', e, conduitSub);
              }
            }
          }
        }

        // Heavy Dual Plasma Salvos + occasional Homing Seeker Missiles (counterable by Flares!)
        if (playerPos) {
          tmpV1.copy(playerPos).sub(e.position);
          const dist = tmpV1.length();
          if (dist > 1e-4 && dist < 1650) {
            const dirToPlayer = tmpV1.normalize();
            e.fireCooldown -= safeDt;
            if (e.fireCooldown <= 0) {
              const weaponSub = e.subsystems.find((s) => s.role === 'weapon');
              const weaponPenalty = weaponSub && !weaponSub.alive ? 1.35 : 1.0;
              const phaseSpeedup = e.phase >= 3 ? 0.72 : e.phase === 2 ? 0.86 : 1.0;
              e.fireCooldown = e.fireRate * phaseSpeedup * weaponPenalty;

              const rightVec = new THREE.Vector3(1, 0, 0).applyQuaternion(e.quaternion);
              const upVec = new THREE.Vector3(0, 1, 0).applyQuaternion(e.quaternion);
              const salvoOffsets = e.phase >= 2
                ? [[-46, 6], [46, 6], [-24, -10], [24, -10]]
                : [[-46, 6], [46, 6]];
              for (let sIdx = 0; sIdx < salvoOffsets.length; sIdx++) {
                const [ox, oy] = salvoOffsets[sIdx];
                const emitterPos = e.position.clone()
                  .addScaledVector(rightVec, ox)
                  .addScaledVector(upVec, oy);
                const aimDir = playerPos.clone().sub(emitterPos).normalize();
                aimDir.x += (Math.random() - 0.5) * 0.04;
                aimDir.y += (Math.random() - 0.5) * 0.04;
                aimDir.z += (Math.random() - 0.5) * 0.04;
                aimDir.normalize();
                const boltCol = e.bossType === 'tempest-keep'
                  ? (sIdx % 2 === 0 ? 0xf294ff : 0xffb066)
                  : e.boltColor;
                fireProjectile({
                  origin: emitterPos,
                  direction: aimDir,
                  speed: e.projectileSpeed,
                  damage: e.damage,
                  color: boltCol,
                  fromPlayer: false,
                  shooter: e,
                  isHeavyPlasma: true,
                });
              }
            }

            // Occasional Capital Boss Homing Seeker (divertable by Flares!)
            e.barrageCooldown -= safeDt;
            if (e.barrageCooldown <= 0 && dist < 1350) {
              e.barrageCooldown = e.phase >= 2 ? 6.5 : 8.5;
              const launchOrigin = e.position.clone().add(new THREE.Vector3(0, 18, 0));
              fireEnemySeekerMissile({
                origin: launchOrigin,
                direction: dirToPlayer.clone(),
                color: e.bossType === 'tempest-keep' ? 0xffb066 : e.secondaryColor || 0xff5a42,
                damage: Math.round(e.damage * 1.25),
                shooter: e,
                speed: 235,
              });
            }
          }
        }
        continue;
      }

      // Active AI Flight Behavior (Battleship, Corvette, Fighter)
      if (playerPos) {
        const dirToPlayer = tmpV5.copy(playerPos).sub(e.position);
        const dist = dirToPlayer.length();
        if (dist > 1e-4) dirToPlayer.divideScalar(dist);
        else dirToPlayer.set(0, 0, -1);

        const patrol = e.patrol;
        const threat = patrol?.threat;
        if (patrol) {
          const range = patrol.engaged ? threat.pursuitRange : threat.detectionRange;
          patrol.engaged = playerPos.distanceToSquared(patrol.home) <= range * range;
          if (!patrol.engaged) {
            const angle = elapsedCombat * 0.31 + e.strafeSeed;
            const course = tmpV3.set(Math.cos(angle) * 145, Math.sin(angle * 0.5) * 30, Math.sin(angle) * 145)
              .add(patrol.home).sub(e.position).normalize();
            advanceEnemy(e, course, safeDt, e.speed * 0.55, flightObstacles);
            continue;
          }
        }

        if (e.type === 'battleship') {
          // Capital ship circles majestically at broadside range & launches Fel Meteor bombardments
          const desiredDir = dirToPlayer.clone();
          if (dist < 260) {
            desiredDir.cross(upAxis);
            if (desiredDir.lengthSq() > 1e-4) desiredDir.normalize();
            else desiredDir.set(1, 0, 0);
          }
          if (hasObstacles) {
            applyObstacleAvoidanceToDir(e.position, desiredDir, obstacles, e.radius);
          }
          if (forwardAxis.dot(desiredDir) < -0.999) {
            tmpQuat.setFromAxisAngle(upAxis, Math.PI);
          } else {
            tmpQuat.setFromUnitVectors(forwardAxis, desiredDir);
          }
          e.quaternion.slerp(tmpQuat, 1 - Math.exp(-e.turnRate * safeDt));
          const fwd = tmpV2.set(0, 0, -1).applyQuaternion(e.quaternion);
          e.velocity.copy(fwd).multiplyScalar(e.speed);
          e.position.addScaledVector(e.velocity, safeDt);
          if (hasObstacles) {
            clampOutsideObstacles(e.position, e.velocity, obstacles, e.radius);
          }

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
                shooter: e,
                isMeteor: true,
              });
            }
            if (Math.random() < 0.55) {
              fireEnemySeekerMissile({
                origin: e.position.clone().add(new THREE.Vector3(0, 10, 0)),
                direction: dirToPlayer.clone(),
                color: 0xff6b38,
                damage: 20,
                shooter: e,
                speed: 225,
              });
            }
          }
        } else {
          const pair = e.wingPair;
          let flanking = false;
          if (pair?.first.alive && pair?.second.alive) {
            pair.startedAt ??= elapsedCombat;
            const run = (elapsedCombat - pair.startedAt) / threat.attackRun;
            const firstAttacks = Math.floor(run) % 2 === 0;
            flanking = (e === pair.first) !== firstAttacks && run % 1 < 0.42;
          }

          const fireRange = threat?.fireRange ?? 560;
          const aimDir = tmpV4.copy(dirToPlayer);
          if (threat?.aimLead && playerVelocity && dist < fireRange) {
            const lead = computeLeadPosition(e.position, e.projectileSpeed, playerPos, playerVelocity);
            aimDir.set(lead.x, lead.y, lead.z).lerp(playerPos, 1 - threat.aimLead).sub(e.position).normalize();
          }

          e.strafeSeed += safeDt * 1.3;
          const desiredDir = tmpV3.copy(aimDir);
          if (flanking) {
            const side = e === pair.first ? -1 : 1;
            desiredDir.set(side * 250, 30, 230);
            if (playerQuat) desiredDir.applyQuaternion(playerQuat);
            desiredDir.add(playerPos).sub(e.position).normalize();
          } else if (dist < (threat?.breakRange ?? 115)) {
            desiredDir.copy(dirToPlayer);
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
          const fwd = advanceEnemy(e, desiredDir, safeDt, e.speed, flightObstacles);

          // The flanking ship holds fire while it moves into position for the second pass.
          e.fireCooldown -= safeDt;
          if (!flanking && e.fireCooldown <= 0 && dist < fireRange && fwd.dot(aimDir) > 0.72) {
            e.fireCooldown = e.fireRate * (threat?.fireInterval ?? 1) * (0.8 + Math.random() * 0.5);
            const shots = e.type === 'corvette' ? [-4, 4] : [0];
            const isSunfury = e.name && (e.name.includes('Sunfury') || e.name.includes('Tempest'));
            const boltColor = isSunfury ? 0xf294ff : 0x4eff78;
            for (const offset of shots) {
              fireProjectile({
                origin: e.position.clone().add(new THREE.Vector3(offset, 0, 0)),
                direction: aimDir.clone().add(new THREE.Vector3(
                  (Math.random() - 0.5) * 0.05,
                  (Math.random() - 0.5) * 0.05,
                  (Math.random() - 0.5) * 0.05,
                )).normalize(),
                speed: e.projectileSpeed,
                damage: e.damage,
                color: boltColor,
                fromPlayer: false,
                shooter: e,
              });
            }
          }

          // Corvettes occasionally launch a dodgeable/flare-divertable homing seeker
          if (e.type === 'corvette') {
            e.barrageCooldown -= safeDt;
            if (e.barrageCooldown <= 0 && dist < 680 && fwd.dot(dirToPlayer) > 0.6) {
              e.barrageCooldown = (7.5 + Math.random() * 3.5) * (threat?.missileInterval ?? 1);
              fireEnemySeekerMissile({
                origin: e.position.clone(),
                direction: dirToPlayer.clone(),
                color: 0xff6440,
                damage: 16,
                shooter: e,
                speed: 230,
              });
            }
          }
        }
      } else if (hasObstacles) {
        clampOutsideObstacles(e.position, e.velocity, obstacles, e.radius);
      }
    }

    // 1B. Update Active Chaff / Lightforged Countermeasure Flares (~3.5s incandescent trails)
    for (let i = flares.length - 1; i >= 0; i--) {
      const f = flares[i];
      f.age += safeDt;
      const t = Math.min(1, f.age / f.maxAge);
      f.position.addScaledVector(f.velocity, safeDt);
      f.velocity.multiplyScalar(1 - safeDt * 0.85);
      f.starMesh.rotation.x += safeDt * 7.5;
      f.starMesh.rotation.y += safeDt * 9.2;
      const flicker = 0.85 + Math.sin(f.age * 38 + i * 2.1) * 0.22;
      const fade = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1.0;
      f.haloMesh.scale.setScalar((0.9 + Math.sin(f.age * 24 + i) * 0.16) * (0.45 + fade * 0.65));
      f.coreMat.opacity = 0.98 * fade;
      f.haloMat.opacity = 0.78 * flicker * fade;
      f.starMat.opacity = 0.72 * flicker * fade;

      f.emberTimer -= safeDt;
      if (f.emberTimer <= 0 && t < 0.88) {
        f.emberTimer = 0.055;
        spawnEmberBurst(f.position, 2, [8, 32], f.haloColor, f.sparkColor, 0.52);
      }

      if (f.age >= f.maxAge) {
        f.alive = false;
        scene.remove(f.group);
        f.coreMat.dispose();
        f.haloMat.dispose();
        f.starMat.dispose();
        flares.splice(i, 1);
      }
    }

    // 1C. Update Autonomous Allied Wingmen Escort Squadron AI
    if (wingmen.length > 0 && playerPos) {
      // Collect active hostile targets within 1400m of player
      const nearbyHostiles = [];
      const engageRangeSq = 1400 * 1400;
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive || e.state !== 'active') continue;
        if (e.isBoss && e.subsystems) {
          const bossDistSq = e.position.distanceToSquared(playerPos);
          if (bossDistSq <= engageRangeSq) {
            const aliveSub = e.subsystems.find((s) => s.alive && s.role === 'shield')
              || e.subsystems.find((s) => s.alive);
            nearbyHostiles.push(aliveSub || e);
          }
        } else if (e.position.distanceToSquared(playerPos) <= engageRangeSq) {
          nearbyHostiles.push(e);
        }
      }

      const pFwd = tmpV4.set(0, 0, -1);
      const pRight = tmpV5.set(1, 0, 0);
      const pUp = tmpV6.set(0, 1, 0);
      if (playerQuat) {
        pFwd.applyQuaternion(playerQuat);
        pRight.applyQuaternion(playerQuat);
        pUp.applyQuaternion(playerQuat);
      }

      for (let i = 0; i < wingmen.length; i++) {
        const w = wingmen[i];
        w.seed += safeDt * 1.45;
        w.fireCooldown = Math.max(0, w.fireCooldown - safeDt);

        const distToPlayer = w.position.distanceTo(playerPos);
        let target = null;
        if (nearbyHostiles.length > 0 && distToPlayer < 2100) {
          target = nearbyHostiles[i % nearbyHostiles.length];
        }

        const desiredDir = tmpV1;
        let targetSpeed = 165;

        if (target) {
          const targetPos = target.worldPos || target.position;
          const isCapitalTarget = Boolean(target.isBoss || target.isSubsystem || target.type === 'battleship');
          w.status = isCapitalTarget ? 'strafing' : 'engaging';

          desiredDir.copy(targetPos).sub(w.position);
          const distToTarget = desiredDir.length();
          if (distToTarget > 1e-4) {
            desiredDir.divideScalar(distToTarget);
          } else {
            desiredDir.copy(pFwd);
          }

          const breakOffDist = isCapitalTarget ? 155 : 85;
          if (distToTarget < breakOffDist) {
            // Sweeping ace break-off banking weave
            desiredDir.negate();
            desiredDir.x += Math.cos(w.seed + w.side) * 0.85;
            desiredDir.y += Math.sin(w.seed * 1.2) * 0.55;
            desiredDir.normalize();
            targetSpeed = 290;
          } else {
            // Predictive lead + slight flanking offset so wingmen carve cinematic dogfight arcs
            if (target.velocity && distToTarget < 700) {
              const leadT = Math.min(1.1, distToTarget / 560);
              tmpV2.copy(targetPos).addScaledVector(target.velocity, leadT).sub(w.position);
              if (tmpV2.lengthSq() > 1e-4) desiredDir.copy(tmpV2).normalize();
            }
            desiredDir.x += Math.sin(w.seed * 1.15 + w.side) * 0.14;
            desiredDir.y += Math.cos(w.seed * 0.85) * 0.11;
            desiredDir.normalize();
            targetSpeed = distToTarget > 480 ? 330 : 255;
          }

          // Fire twin faction plasma bolts when lined up cleanly!
          const curFwd = tmpV3.set(0, 0, -1).applyQuaternion(w.quaternion);
          if (w.fireCooldown <= 0 && distToTarget < 600 && distToTarget > 45 && curFwd.dot(desiredDir) > 0.82) {
            w.fireCooldown = 0.64 + Math.random() * 0.34;
            const wRight = tmpV2.set(1, 0, 0).applyQuaternion(w.quaternion);
            for (const gunSide of [-2.4, 2.4]) {
              const muzzle = w.position.clone()
                .addScaledVector(curFwd, 4.5)
                .addScaledVector(wRight, gunSide);
              fireProjectile({
                origin: muzzle,
                direction: desiredDir.clone(),
                speed: 560,
                damage: 10,
                color: w.boltColor,
                fromPlayer: false,
                fromWingman: true,
                wingman: w,
              });
            }
          }
        } else {
          // Crisp V-formation cruise (~54u flanking left/right & 26u aft of player)
          w.hp = Math.min(w.maxHp, w.hp + safeDt * 18);
          const slotPos = tmpV2.copy(playerPos)
            .addScaledVector(pRight, w.side * 54)
            .addScaledVector(pFwd, -26)
            .addScaledVector(pUp, w.side * 4 + Math.sin(w.seed) * 3.0);

          desiredDir.copy(slotPos).sub(w.position);
          const distToSlot = desiredDir.length();
          w.status = distToSlot > 260 ? 'regrouping' : 'formation';

          if (distToSlot > 18) {
            desiredDir.divideScalar(distToSlot);
            // Smoothly blend toward player's forward heading as wingman settles into the slot
            if (distToSlot < 75) {
              const alignBlend = 1 - (distToSlot - 18) / 57;
              desiredDir.lerp(pFwd, alignBlend * 0.72).normalize();
            }
            targetSpeed = Math.min(440, 120 + distToSlot * 1.65);
          } else {
            desiredDir.copy(pFwd);
            // Gently glide straight onto exact formation point
            w.position.lerp(slotPos, 1 - Math.exp(-3.6 * safeDt));
            targetSpeed = 95;
          }
        }

        if (hasObstacles) {
          applyObstacleAvoidanceToDir(w.position, desiredDir, obstacles, 10);
        }

        if (forwardAxis.dot(desiredDir) < -0.999) {
          tmpQuat.setFromAxisAngle(upAxis, Math.PI);
        } else {
          tmpQuat.setFromUnitVectors(forwardAxis, desiredDir);
        }

        // Compute dynamic banking roll into turns for authentic ace fighter feel
        const prevRight = tmpV2.set(1, 0, 0).applyQuaternion(w.quaternion);
        const turnSide = prevRight.dot(desiredDir);
        const targetBank = Math.max(-0.95, Math.min(0.95, -turnSide * 1.45));
        w.bankAngle += (targetBank - w.bankAngle) * (1 - Math.exp(-6.5 * safeDt));
        w.visual.rotation.z = w.bankAngle;

        const turnRate = target ? 3.2 : 3.8;
        w.quaternion.slerp(tmpQuat, 1 - Math.exp(-turnRate * safeDt));
        w.speed += (targetSpeed - w.speed) * (1 - Math.exp(-4.2 * safeDt));

        const moveFwd = tmpV3.set(0, 0, -1).applyQuaternion(w.quaternion);
        w.velocity.copy(moveFwd).multiplyScalar(w.speed);
        w.position.addScaledVector(w.velocity, safeDt);
        if (hasObstacles) {
          clampOutsideObstacles(w.position, w.velocity, obstacles, 10);
        }

        // Dynamic glowing engine plume pulse + sleek wingtip spark trails
        const plumeLen = 0.75 + (w.speed / 320) * 0.95 + Math.sin(w.seed * 12) * 0.12;
        w.plumeMesh.scale.set(1, 1, plumeLen);
        w.trailTimer -= safeDt;
        if (w.trailTimer <= 0 && w.speed > 130) {
          w.trailTimer = 0.095;
          for (let tIdx = 0; tIdx < w.wingtipOffsets.length; tIdx++) {
            const off = w.wingtipOffsets[tIdx];
            tmpV2.set(off[0], off[1], off[2]).applyQuaternion(w.quaternion).add(w.position);
            spawnEmberBurst(tmpV2, 1, [2, 8], w.trailColor, w.boltColor, 0.32);
          }
        }
      }
    }

    // 2. Update Projectiles & Hit Detection (Sub-Systems, Hulls, Flares, Player & Solid Planet Obstacles)
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.age += safeDt;

      // Enemy projectiles within 420u of an active Flare divert steering toward the flare and detonate harmlessly!
      let flaredOut = false;
      if (!p.fromPlayer && !p.fromWingman && flares.length > 0) {
        const decoy = findNearestFlare(p.group.position, 420);
        if (decoy) {
          const toFlare = tmpV1.copy(decoy.position).sub(p.group.position);
          const distToFlare = toFlare.length();
          if (distToFlare <= 20) {
            spawnEmberBurst(p.group.position, 14, [24, 95], decoy.haloColor, decoy.sparkColor, 0.55);
            flaredOut = true;
          } else if (distToFlare > 1e-4) {
            toFlare.divideScalar(distToFlare);
            const curSpd = p.speed || p.velocity.length() || 240;
            tmpV2.copy(p.velocity).divideScalar(Math.max(1e-4, curSpd));
            tmpV2.lerp(toFlare, 1 - Math.exp(-8.5 * safeDt)).normalize();
            p.velocity.copy(tmpV2).multiplyScalar(curSpd);
            if (!p.isMeteor) {
              p.group.lookAt(tmpV3.copy(p.group.position).add(p.velocity));
            }
          }
        }
      }

      if (!flaredOut) {
        p.group.position.addScaledVector(p.velocity, safeDt);
      }

      if (p.isMeteor) {
        p.group.rotation.x += safeDt * 3.5;
        p.group.rotation.y += safeDt * 2.8;
      } else if (p.isHeavyPlasma) {
        p.tracerTimer = (p.tracerTimer || 0) - safeDt;
        if (p.tracerTimer <= 0) {
          p.tracerTimer = 0.045;
          spawnEmberBurst(p.group.position, 1, [4, 14], p.color, 0xffffff, 0.36);
        }
      }

      let hit = flaredOut;
      if (!hit && (p.fromPlayer || p.fromWingman)) {
        const hitMeta = p.fromPlayer
          ? { fromPlayer: true, hitPos: p.group.position }
          : { fromPlayer: false, fromWingman: true, wingman: p.wingman, hitPos: p.group.position };
        for (const e of enemies) {
          if (!e.alive || e.state !== 'active') continue;
          if (e.isBoss && e.subsystems) {
            for (const sub of e.subsystems) {
              if (!sub.alive) continue;
              if (p.group.position.distanceTo(sub.worldPos) <= sub.hitRadius + 5.5) {
                damageBossSubsystem(e, sub, p.damage, playerPos, hitMeta);
                spawnEmberBurst(p.group.position, 12, [20, 72], p.color, 0xffffff, 0.48);
                hit = true;
                break;
              }
            }
            if (hit) break;
          }
          if (p.group.position.distanceTo(e.position) <= e.radius + 5.5) {
            damageEnemy(e, p.damage, playerPos, hitMeta);
            spawnEmberBurst(p.group.position, 10, [18, 65], p.color, 0xffffff, 0.45);
            hit = true;
            break;
          }
        }
      } else if (!hit && playerPos) {
        const hitRad = p.isMeteor ? playerRadius + 5.5 : p.isHeavyPlasma ? playerRadius + 4.2 : playerRadius + 2.5;
        if (p.group.position.distanceTo(playerPos) <= hitRad) {
          const threatOrigin = (p.shooter && p.shooter.alive ? p.shooter.position : p.sourcePos) || p.group.position;
          handleIncomingPlayerHit(p.damage, threatOrigin, playerShield);
          spawnEmberBurst(p.group.position, 14, [20, 75], p.color || 0x4eff78, 0xffae42, 0.5);
          hit = true;
        }
      }

      // Terminate projectiles that impact planets, suns, or oblate slabs
      if (!hit && hasObstacles) {
        const obsPad = p.isMeteor ? 4.5 : p.isHeavyPlasma ? 3.5 : 2.0;
        if (hitsObstacle(p.group.position, obstacles, obsPad)) {
          spawnEmberBurst(p.group.position, 8, [14, 52], p.color, 0xffd28a, 0.38);
          hit = true;
        }
      }

      if (hit || p.age >= p.maxAge) {
        scene.remove(p.group);
        projectiles.splice(i, 1);
      }
    }

    // 3. Update Homing Missiles (Player & Enemy Seekers) + Flare Countermeasure Diversion
    for (let i = missiles.length - 1; i >= 0; i--) {
      const m = missiles[i];
      m.age += safeDt;
      if (m.age < 0) continue;

      const isPlayerMissile = m.fromPlayer !== false;
      let hit = false;

      if (isPlayerMissile) {
        if (m.target && m.target.alive && m.target.state === 'active') {
          const desired = tmpV1.copy(m.target.position).sub(m.group.position).normalize();
          const curDir = tmpV2.copy(m.velocity).normalize();
          curDir.lerp(desired, 1 - Math.exp(-5.8 * safeDt)).normalize();
          m.velocity.copy(curDir).multiplyScalar(340);
        }
      } else {
        // Enemy homing seeker: divert aggressively toward any active Flare within 420 units!
        const decoy = findNearestFlare(m.group.position, 420);
        const spd = m.speed || 235;
        if (decoy) {
          const toFlare = tmpV1.copy(decoy.position).sub(m.group.position);
          const distF = toFlare.length();
          if (distF <= 22) {
            // Harmlessly detonated in a dazzling flare interception flash!
            spawnExplosion({
              position: m.group.position.clone(),
              scale: 0.55,
              isCapital: false,
              debrisCount: 0,
              innerColor: 0xfffce0,
              outerColor: decoy.haloColor,
              ringColor: decoy.sparkColor,
              playerPos,
              silent: false,
            });
            hit = true;
          } else if (distF > 1e-4) {
            toFlare.divideScalar(distF);
            const curDir = tmpV2.copy(m.velocity).normalize();
            curDir.lerp(toFlare, 1 - Math.exp(-9.5 * safeDt)).normalize();
            m.velocity.copy(curDir).multiplyScalar(spd * 1.15);
          }
        } else if (playerPos) {
          const desired = tmpV1.copy(playerPos).sub(m.group.position);
          if (desired.lengthSq() > 1e-4) {
            desired.normalize();
            const curDir = tmpV2.copy(m.velocity).normalize();
            curDir.lerp(desired, 1 - Math.exp(-2.6 * safeDt)).normalize();
            m.velocity.copy(curDir).multiplyScalar(spd);
          }
        }
      }

      if (!hit) {
        m.group.position.addScaledVector(m.velocity, safeDt);
        m.group.lookAt(tmpV2.copy(m.group.position).add(m.velocity));
      }

      // Glowing exhaust ribbon particles
      m.trailTimer -= safeDt;
      if (!hit && m.trailTimer <= 0) {
        m.trailTimer = 0.025;
        spawnEmberBurst(m.group.position, 2, [4, 16], m.color, 0xffffff, 0.42);
      }

      if (!hit && isPlayerMissile) {
        const hitMeta = { fromPlayer: true, isMissile: true, hitPos: m.group.position };
        for (const e of enemies) {
          if (!e.alive || e.state !== 'active') continue;
          if (e.isBoss && e.subsystems) {
            for (const sub of e.subsystems) {
              if (!sub.alive) continue;
              if (m.group.position.distanceTo(sub.worldPos) <= sub.hitRadius + 8.5) {
                damageBossSubsystem(e, sub, m.damage, playerPos, hitMeta);
                spawnExplosion({
                  position: m.group.position.clone(),
                  scale: 0.72,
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
            if (hit) break;
          }
          if (m.group.position.distanceTo(e.position) <= e.radius + 7.5) {
            damageEnemy(e, m.damage, playerPos, hitMeta);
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
      } else if (!hit && playerPos) {
        if (m.group.position.distanceTo(playerPos) <= playerRadius + 5.0) {
          const threatOrigin = (m.shooter && m.shooter.alive ? m.shooter.position : m.sourcePos) || m.group.position;
          handleIncomingPlayerHit(m.damage, threatOrigin, playerShield);
          spawnExplosion({
            position: m.group.position.clone(),
            scale: 0.65,
            isCapital: false,
            debrisCount: 0,
            innerColor: 0xffe4b8,
            outerColor: m.color,
            ringColor: m.color,
            playerPos,
          });
          hit = true;
        }
      }

      if (!hit && hasObstacles && hitsObstacle(m.group.position, obstacles, 3.0)) {
        spawnEmberBurst(m.group.position, 10, [16, 60], m.color, 0xffd28a, 0.42);
        hit = true;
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
            let hitSub = false;
            if (e.isBoss && e.subsystems) {
              for (const sub of e.subsystems) {
                if (!sub.alive) continue;
                tmpV1.copy(sub.worldPos).sub(playerPos);
                const alongSub = tmpV1.dot(fwd);
                if (alongSub > 0 && alongSub < u.length) {
                  tmpV2.copy(fwd).multiplyScalar(alongSub);
                  const perpSub = tmpV1.sub(tmpV2).length();
                  if (perpSub < sub.hitRadius + 24) {
                    damageBossSubsystem(e, sub, 46, playerPos, { fromPlayer: true, isUltimate: true, hitPos: sub.worldPos });
                    spawnEmberBurst(sub.worldPos, 8, [25, 95], 0xffe484, 0xffffff, 0.5);
                    hitSub = true;
                  }
                }
              }
            }
            if (!hitSub) {
              tmpV1.copy(e.position).sub(playerPos);
              const along = tmpV1.dot(fwd);
              if (along > 0 && along < u.length) {
                tmpV2.copy(fwd).multiplyScalar(along);
                const perpDist = tmpV1.sub(tmpV2).length();
                if (perpDist < e.radius + 26) {
                  damageEnemy(e, 46, playerPos, { fromPlayer: true, isUltimate: true, hitPos: e.position });
                  spawnEmberBurst(e.position, 8, [25, 95], 0xffe484, 0xffffff, 0.5);
                }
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
            const pullSpeed = e.isBoss ? 8 : e.type === 'battleship' ? 28 : 95;
            e.position.addScaledVector(pullVec.normalize(), pullSpeed * safeDt);
            if (e.isBoss) syncBossSubsystemsWorldPos(e);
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
            if (e.isBoss && e.subsystems) {
              for (const sub of e.subsystems) {
                if (sub.alive && sub.worldPos.distanceTo(u.center) < 280) {
                  damageBossSubsystem(e, sub, 160, playerPos, { fromPlayer: true, isCrit: true, isUltimate: true, hitPos: sub.worldPos });
                }
              }
            }
            if (e.position.distanceTo(u.center) < 260 + (e.isBoss ? e.radius : 0)) {
              damageEnemy(e, 210, playerPos, { fromPlayer: true, isCrit: true, isUltimate: true, hitPos: e.position });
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

    // 9. Update Pooled 3D World-Space Floating Damage Callouts (0 allocations!)
    updateDamageCallouts(safeDt, playerPos);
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
    for (const f of flares) {
      f.alive = false;
      scene.remove(f.group);
      f.coreMat.dispose();
      f.haloMat.dispose();
      f.starMat.dispose();
    }
    flares.length = 0;
    clearWingmen();
    resetDamageCallouts();
    killSlowMoTimer = 0;
    elapsedCombat = 0;
    wingmanChatterCooldown = 0;
    lockedTargetId = null;
  }

  return {
    enemies,
    spawnEnemy,
    spawnWave,
    spawnCapitalBoss,
    getActiveBoss,
    spawnWarpRing,
    spawnExplosion,
    firePrimary,
    fireHomingMissile,
    triggerUltimate,
    damageEnemy,
    damageBossSubsystem,
    cycleTarget,
    getActiveTarget,
    getHudTelemetry,
    getTimeScale,
    deployFlares,
    spawnWingmen,
    clearWingmen,
    getWingmen,
    spawnDamageCallout,
    update,
    clearAll,
  };
}
