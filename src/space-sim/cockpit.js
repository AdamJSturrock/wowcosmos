// Diegetic AAA 3D Interior Cockpit, Per-Archetype Warcraft Bridge Architecture,
// Custom GLSL Curved Canopy Shader, Diegetic Holographic Canopy HUD & Dynamic Camera Rig.
// 4 Distinct Canonical Warcraft Bridge Archetypes (pre-allocated for zero-hitch ship swaps):
// - 'draenei' : The Vindicaar / Xenedar / Micronax — Oculus Cathedral Bridge
// - 'naaru'   : The Exodar / Tempest Keep / Genedar — Vault of Lights Harmonic Sanctum
// - 'legion'  : The Fel Hammer / Immortal Squadron — Demonic Brutalist Dreadnought Bridge
// - 'gunship' : The Skybreaker / Orgrim's Hammer — Icecrown Citadel Armored Sky-Gunship Helm

import { createFactionPBRMaps, createAnalogGaugeTexture } from './cockpit-textures.js';

const FACTION_THEMES = {
  lightforged: {
    id: 'lightforged',
    archetype: 'draenei',
    hullColor: 0x9aa4b8,
    hullEmissive: 0x58d4ff,
    trimColor: 0xc8a454,
    trimEmissive: 0x4a330c,
    accentHex: '#ffd76e',
    accentSoft: 'rgba(255, 215, 110, 0.24)',
    secondaryHex: '#6ce2ff',
    glowColor: 0xffd56b,
    shieldColor: 0x6ce6ff,
    indicatorColor: 0x6ce2ff,
    muzzleColor: 0xffe48a,
    glassTint: 0x8ad8ff,
    talisman: 'naaru-gold',
    mfdBg: '#0a101b',
  },
  naaru: {
    id: 'naaru',
    archetype: 'naaru',
    hullColor: 0x9486b8,
    hullEmissive: 0x76e6ff,
    trimColor: 0xb6a8e8,
    trimEmissive: 0x2a1f4a,
    accentHex: '#76e8ff',
    accentSoft: 'rgba(118, 232, 255, 0.24)',
    secondaryHex: '#d59bff',
    glowColor: 0x76e8ff,
    shieldColor: 0x9b8aff,
    indicatorColor: 0xd496ff,
    muzzleColor: 0xa4ecff,
    glassTint: 0xa892ff,
    talisman: 'naaru-cyan',
    mfdBg: '#0b0a1b',
  },
  legion: {
    id: 'legion',
    archetype: 'legion',
    hullColor: 0x86909c,
    hullEmissive: 0x35e870,
    trimColor: 0x424a54,
    trimEmissive: 0x104a22,
    accentHex: '#42e878',
    accentSoft: 'rgba(66, 232, 120, 0.22)',
    secondaryHex: '#ff9a3e',
    glowColor: 0x42e878,
    shieldColor: 0x42f07c,
    indicatorColor: 0x42e878,
    muzzleColor: 0x5eff7a,
    glassTint: 0x4ae880,
    talisman: 'fel-rune',
    mfdBg: '#06110c',
  },
  illidari: {
    id: 'illidari',
    archetype: 'legion',
    hullColor: 0x848b98,
    hullEmissive: 0x38ec76,
    trimColor: 0x494258,
    trimEmissive: 0x124c26,
    accentHex: '#42e878',
    accentSoft: 'rgba(66, 232, 120, 0.22)',
    secondaryHex: '#c87aff',
    glowColor: 0x42e878,
    shieldColor: 0x52f288,
    indicatorColor: 0x42e878,
    muzzleColor: 0x54ff84,
    glassTint: 0x4ee888,
    talisman: 'fel-rune',
    mfdBg: '#071012',
  },
  gunship: {
    id: 'gunship',
    archetype: 'gunship',
    hullColor: 0x8b929c,
    hullEmissive: 0xd47e38,
    trimColor: 0xa38048,
    trimEmissive: 0x2b1b08,
    accentHex: '#e8bc66',
    accentSoft: 'rgba(232, 188, 102, 0.24)',
    secondaryHex: '#e8554d',
    glowColor: 0xe86c42,
    shieldColor: 0xff9254,
    indicatorColor: 0xe85a3c,
    muzzleColor: 0xffa652,
    glassTint: 0xffc688,
    talisman: 'gunship-crest',
    mfdBg: '#120e0d',
    gunshipVariant: 'horde',
  },
  gunshipAlliance: {
    id: 'gunshipAlliance',
    archetype: 'gunship',
    hullColor: 0x8692a4,
    hullEmissive: 0x58a6ff,
    trimColor: 0xb4904f,
    trimEmissive: 0x261d0a,
    accentHex: '#7ac4ff',
    accentSoft: 'rgba(122, 196, 255, 0.24)',
    secondaryHex: '#ffd36b',
    glowColor: 0x5ca6ff,
    shieldColor: 0x5eb8ff,
    indicatorColor: 0x4c9cff,
    muzzleColor: 0x88ccff,
    glassTint: 0x88c4ff,
    talisman: 'gunship-crest',
    mfdBg: '#0b101b',
    gunshipVariant: 'alliance',
  },
};

function resolveArchetype(shipOrFaction = 'lightforged') {
  const id = typeof shipOrFaction === 'object' && shipOrFaction
    ? String(shipOrFaction.id || '').toLowerCase()
    : '';
  const faction = typeof shipOrFaction === 'object' && shipOrFaction
    ? String(shipOrFaction.faction || shipOrFaction.name || '').toLowerCase()
    : String(shipOrFaction || '').toLowerCase();

  if (
    id.includes('fel-hammer') ||
    id.includes('legion-cruiser') ||
    id.includes('immortal-squadron') ||
    faction.includes('legion') ||
    faction.includes('illidari') ||
    faction.includes('fel') ||
    faction.includes('demon')
  ) {
    return 'legion';
  }
  if (
    id.includes('skybreaker') ||
    id.includes('orgrims-hammer') ||
    id.includes('orgrim') ||
    id.includes('gunship') ||
    faction.includes('alliance') ||
    faction.includes('horde') ||
    faction.includes('gunship')
  ) {
    return 'gunship';
  }
  if (
    id.includes('exodar') ||
    id.includes('tempest-keep') ||
    id.includes('genedar') ||
    faction.includes('naaru') ||
    faction.includes('arcane')
  ) {
    return 'naaru';
  }
  return 'draenei';
}

function resolveTheme(shipOrFaction = 'lightforged') {
  const id = typeof shipOrFaction === 'object' && shipOrFaction
    ? String(shipOrFaction.id || '').toLowerCase()
    : '';
  const faction = typeof shipOrFaction === 'object' && shipOrFaction
    ? String(shipOrFaction.faction || shipOrFaction.name || '').toLowerCase()
    : String(shipOrFaction || '').toLowerCase();
  const archetype = resolveArchetype(shipOrFaction);

  if (archetype === 'legion') {
    if (id.includes('fel-hammer') || faction.includes('illidari') || faction.includes('demon')) {
      return FACTION_THEMES.illidari;
    }
    return FACTION_THEMES.legion;
  }
  if (archetype === 'gunship') {
    if (id.includes('skybreaker') || faction.includes('alliance')) {
      return FACTION_THEMES.gunshipAlliance;
    }
    return FACTION_THEMES.gunship;
  }
  if (archetype === 'naaru') {
    return FACTION_THEMES.naaru;
  }
  return FACTION_THEMES.lightforged;
}

/**
 * Build a smoothly curved rectangular dome patch with clean (0..1, 0..1) UVs (zero pole pinch!).
 */
function createCurvedPatchGeometry(THREE, width, height, segX, segY, curveDepthX, curveDepthY) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY;
    const ny = (v - 0.5) * 2; // -1..1
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const nx = (u - 0.5) * 2; // -1..1
      const x = nx * (width * 0.5);
      const y = ny * (height * 0.5);
      // Curves smoothly toward the pilot (+z) at the outer horizontal and vertical edges
      const z = (nx * nx) * curveDepthX + (ny * ny) * curveDepthY;
      positions.push(x, y, z);

      // Analytical inward-facing normal
      const dZdX = (2 * nx * curveDepthX) / (width * 0.5);
      const dZdY = (2 * ny * curveDepthY) / (height * 0.5);
      const len = Math.hypot(-dZdX, -dZdY, 1);
      normals.push(-dZdX / len, -dZdY / len, 1 / len);
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * (segX + 1) + ix;
      const b = a + 1;
      const c = a + (segX + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Custom GLSL Curved Canopy Glass Shader:
 * - Subtle edge Fresnel + micro-scratch specular sheen (100% clear center view!)
 * - Dynamic Hexagonal Voronoi Energy Shield Impact Ripple on shield hits
 * - Procedural Branching Low-Hull Glass Fracture Cracks along outer canopy corners (< 35% hull)
 */
function createCanopyGlassMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uShieldColor: { value: new THREE.Color(0x6ce6ff) },
      uGlassTint: { value: new THREE.Color(0x8ad8ff) },
      uHitTime: { value: 10.0 },
      uHitIntensity: { value: 0.0 },
      uHitOrigin: { value: new THREE.Vector2(0.5, 0.5) },
      uHullPct: { value: 1.0 },
      uAlertPulse: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uShieldColor;
      uniform vec3 uGlassTint;
      uniform float uHitTime;
      uniform float uHitIntensity;
      uniform vec2 uHitOrigin;
      uniform float uHullPct;
      uniform float uAlertPulse;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      // Fast hexagonal grid distance (edge distance & cell center)
      float hexEdgeDist(vec2 p) {
        p *= 1.0;
        vec2 r = vec2(1.0, 1.7320508);
        vec2 h = r * 0.5;
        vec2 a = mod(p, r) - h;
        vec2 b = mod(p - h, r) - h;
        vec2 gv = dot(a, a) < dot(b, b) ? a : b;
        float ed = max(abs(gv.x), dot(abs(gv), normalize(r)));
        return 0.5 - ed;
      }

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      // Procedural angular fracture crack pattern radiating from a corner anchor
      float cornerCrack(vec2 uv, vec2 anchor, float seed) {
        vec2 d = uv - anchor;
        float dist = length(d);
        float ang = atan(d.y, d.x);
        // Jagged angular distortion
        float jag = sin(dist * 34.0 + seed * 11.0) * 0.09 + sin(dist * 72.0 - seed * 5.0) * 0.04;
        float spokes = abs(sin((ang + jag) * 5.5 + seed * 3.1));
        float mainCrack = smoothstep(0.045, 0.006, spokes * (0.35 + dist * 1.65));
        // Secondary concentric spiderweb ring fracture
        float ringDist = abs(fract(dist * 6.5 + sin(ang * 4.0 + seed) * 0.14) - 0.5);
        float webRing = smoothstep(0.032, 0.004, ringDist) * smoothstep(0.08, 0.24, dist);
        float reach = smoothstep(0.42, 0.06, dist);
        return (mainCrack + webRing * 0.55) * reach;
      }

      void main() {
        vec2 centered = (vUv - 0.5) * vec2(1.75, 1.0);
        float radial = length(centered);

        // 1. Subtle edge Fresnel & micro-scratch rim sheen (zero center haze!)
        float fresnel = pow(1.0 - max(0.0, abs(dot(vNormalView, vViewDir))), 2.6);
        float edgeZone = smoothstep(0.46, 0.96, radial);
        // Faint diagonal micro-scratches visible only near glass perimeter
        float scratchA = pow(max(0.0, sin((vUv.x * 160.0 + vUv.y * 95.0) + hash21(floor(vUv * 40.0)) * 6.28)), 28.0);
        float scratchB = pow(max(0.0, sin((vUv.x * 110.0 - vUv.y * 140.0))), 32.0);
        float microScratches = (scratchA * 0.55 + scratchB * 0.45) * edgeZone * 0.10;

        vec3 col = uGlassTint * (0.38 + fresnel * 0.65);
        float alpha = edgeZone * (0.045 + fresnel * 0.065) + microScratches;

        // 2. Dynamic Hexagonal Energy Shield Impact Ripple
        if (uHitIntensity > 0.004) {
          vec2 hp = (vUv - uHitOrigin) * vec2(1.75, 1.0);
          float hDist = length(hp);
          float waveRadius = uHitTime * 1.45;
          float ringBand = exp(-pow((hDist - waveRadius) * 6.8, 2.0));
          float innerGlow = exp(-pow((hDist - waveRadius * 0.72) * 3.8, 2.0)) * 0.45;
          float hexEdge = hexEdgeDist(vUv * vec2(26.0, 15.0));
          float hexLine = smoothstep(0.075, 0.012, hexEdge);
          float hexFill = smoothstep(0.18, 0.0, hexEdge) * 0.22;

          float shieldWave = (ringBand * (0.45 + hexLine * 1.15) + innerGlow * (hexLine * 0.75 + hexFill)) * uHitIntensity;
          col = mix(col, uShieldColor * 1.18, clamp(shieldWave * 1.35, 0.0, 1.0));
          alpha += clamp(shieldWave * 0.56, 0.0, 0.64);
        }

        // 3. Dynamic Low-Hull Glass Fracture Cracks (strictly outer corners when hull < 35%)
        float crackSeverity = smoothstep(0.35, 0.08, uHullPct);
        if (crackSeverity > 0.005) {
          // Strict center-protection mask so cracks NEVER obscure crosshair or MFDs
          float safeCornerMask = smoothstep(0.42, 0.74, radial);
          float c1 = cornerCrack(vUv, vec2(0.03, 0.94), 1.3);
          float c2 = cornerCrack(vUv, vec2(0.97, 0.92), 2.7);
          float c3 = cornerCrack(vUv, vec2(0.04, 0.14), 4.1) * smoothstep(0.24, 0.10, uHullPct);
          float c4 = cornerCrack(vUv, vec2(0.96, 0.16), 5.6) * smoothstep(0.24, 0.10, uHullPct);
          float crack = clamp((c1 + c2 + c3 + c4) * safeCornerMask * crackSeverity, 0.0, 1.0);

          vec3 crackColor = mix(vec3(0.76, 0.90, 1.0), vec3(1.0, 0.36, 0.24), uAlertPulse * 0.65);
          col = mix(col, crackColor, clamp(crack * 0.92, 0.0, 1.0));
          alpha += crack * 0.52;
        }

        // Subtle emergency red/amber corner reflection strobe at critical hull
        if (uAlertPulse > 0.01 && crackSeverity > 0.01) {
          float strobe = edgeZone * crackSeverity * uAlertPulse * 0.11;
          col = mix(col, vec3(1.0, 0.26, 0.18), 0.7);
          alpha += strobe;
        }

        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.76));
      }
    `,
  });
}

function makeCanvas2D(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Format Warcraft capital boss subsystem names cleanly into 1-2 short non-clipped lines.
 */
function formatSubsystemLines(sub, idx) {
  const raw = String(sub?.shortName || sub?.label || sub?.name || `SYS-${idx + 1}`).trim().toUpperCase();
  const mapped = {
    'PORT SHIELD GENERATOR': ['PORT', 'SHIELD GEN'],
    'STARBOARD SHIELD GENERATOR': ['STBD', 'SHIELD GEN'],
    'FEL CORE CONDUIT': ['FEL CORE', 'CONDUIT'],
    'VOID ANCHOR ALPHA': ['VOID ANCHOR', 'ALPHA'],
    'VOID ANCHOR BETA': ['VOID ANCHOR', 'BETA'],
    'SINGULARITY HEART': ['SINGULARITY', 'HEART'],
    'HANGAR LAUNCH BAY': ['HANGAR', 'LAUNCH BAY'],
    'FEL ARTILLERY BATTERY': ['FEL', 'ARTILLERY'],
    'COMMAND BRIDGE': ['COMMAND', 'BRIDGE'],
    'AEGIS SHIELD PYLON': ['AEGIS', 'SHIELD'],
    'BROADSIDE BATTERY': ['BROADSIDE', 'BATTERY'],
    'COMMAND CORE': ['COMMAND', 'CORE'],
  };
  if (mapped[raw]) return mapped[raw];

  const words = raw.split(/\s+/).filter(Boolean);
  if (words.length <= 1) return [raw.slice(0, 11), ''];
  const first = words[0].replace('STARBOARD', 'STBD').replace('GENERATOR', 'GEN').slice(0, 11);
  const rest = words.slice(1).join(' ').replace('GENERATOR', 'GEN').replace('BATTERY', 'BATT').slice(0, 11);
  return [first, rest];
}

export function createCockpitAndCamera({ THREE, scene, camera }) {
  let mode = 'third'; // 'third' | 'first'
  let theme = FACTION_THEMES.lightforged;
  let shipFaction = 'lightforged';
  let canopyArchetype = 'draenei'; // 'draenei' | 'naaru' | 'legion' | 'gunship'
  let hangarPreview = false;

  // Camera rig state
  let shipRadius = 5.2;
  const chasePos = new THREE.Vector3(0, 3.2, 13);
  const chaseLook = new THREE.Vector3();
  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();
  const photoPos = new THREE.Vector3();
  const photoLook = new THREE.Vector3();
  let wasPhotoMode = false;
  const tmpForward = new THREE.Vector3();
  const tmpUp = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpOffset = new THREE.Vector3();
  const tmpVec = new THREE.Vector3();
  const invShipQuat = new THREE.Quaternion();

  // Mouse-drag tactical camera orbit (3rd-person) & cockpit head-look (1st-person)
  let orbitActive = false;
  let orbitHoldTimer = 0;
  let orbitYaw = 0;
  let orbitPitch = 0.22;
  let orbitDistanceScale = 1.0;
  let headYaw = 0;
  let headPitch = 0;
  const headEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const headQuat = new THREE.Quaternion();

  // Camera trauma / screen shake / combat reactivity
  let trauma = 0;
  let shakeTime = 0;
  let elapsed = 0;
  let lastShieldPct = 1.0;
  let lastHullPct = 1.0;

  // Inertial cockpit sway + weapon recoil + barrel alternating recoil
  const swayPos = new THREE.Vector3();
  const swayRot = new THREE.Vector3();
  let recoilZ = 0;
  let barrelRecoilL = 0;
  let barrelRecoilR = 0;
  let barrelMuzzleL = 0;
  let barrelMuzzleR = 0;
  let nextBarrelSide = 0;
  let gunshipBarrelSpin = 0;
  let damageFlash = 0;
  let evadeCalloutTimer = 0;
  let weaponFlash = 0;
  let explosionFlash = 0;
  const explosionFlashColor = new THREE.Color(0x55ff88);

  // 2-axis damped pendulum state for the hanging faction talisman & Legion war-chains
  let talismanAngleX = 0;
  let talismanAngleZ = 0;
  let talismanVelX = 0;
  let talismanVelZ = 0;
  let talismanSpin = 0;

  // Root cockpit group attached to camera
  const cockpitRoot = new THREE.Group();
  cockpitRoot.name = 'CockpitInteriorRig';
  cockpitRoot.visible = false;
  camera.add(cockpitRoot);
  if (!camera.parent) {
    scene.add(camera);
  }

  const rigSwayGroup = new THREE.Group();
  cockpitRoot.add(rigSwayGroup);

  const structureGroup = new THREE.Group();
  rigSwayGroup.add(structureGroup);

  // Dynamic interior lights (balanced carefully so UnrealBloomPass @ 0.85 NEVER blows out!)
  const ambientDashLight = new THREE.PointLight(theme.glowColor, 0.72, 3.2, 1.8);
  ambientDashLight.position.set(0, -0.14, -0.68);
  rigSwayGroup.add(ambientDashLight);

  const rimFillLight = new THREE.PointLight(0xa8ccff, 0.44, 4.2, 1.6);
  rimFillLight.position.set(0, 0.44, -0.32);
  rigSwayGroup.add(rimFillLight);

  const keySideLightL = new THREE.PointLight(0xd8e8ff, 0.28, 3.5, 1.8);
  keySideLightL.position.set(-0.92, 0.12, -0.58);
  rigSwayGroup.add(keySideLightL);

  const keySideLightR = new THREE.PointLight(0xd8e8ff, 0.28, 3.5, 1.8);
  keySideLightR.position.set(0.92, 0.12, -0.58);
  rigSwayGroup.add(keySideLightR);

  const reactiveFlashLight = new THREE.PointLight(0xffd56b, 0, 5.5, 1.25);
  reactiveFlashLight.position.set(0, 0.18, -0.45);
  rigSwayGroup.add(reactiveFlashLight);

  // ── 1. MULTI-CHANNEL PBR MATERIAL SUITE PER ARCHETYPE ─────────────────
  const pbrMaps = {
    draenei: createFactionPBRMaps(THREE, 'draenei'),
    naaru: createFactionPBRMaps(THREE, 'naaru'),
    legion: createFactionPBRMaps(THREE, 'legion'),
    gunship: createFactionPBRMaps(THREE, 'gunship'),
  };

  function makeArchHullMat(arch, opts = {}) {
    const maps = pbrMaps[arch];
    return new THREE.MeshStandardMaterial({
      color: opts.color ?? 0xd6dce8,
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(opts.normalScale ?? 0.9, opts.normalScale ?? 0.9),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0, // roughnessMap carries calibrated 0.44..0.80 anti-glare range
      metalness: opts.metalness ?? 0.42,
      emissive: opts.emissive ?? 0xffffff,
      emissiveMap: maps.emissiveMap,
      emissiveIntensity: Math.min(0.35, opts.emissiveIntensity ?? 0.30),
    });
  }

  function makeArchTrimMat(arch, { color, emissive = 0x111111, emissiveIntensity = 0.16, metalness = 0.48, roughness = 0.56 } = {}) {
    const maps = pbrMaps[arch];
    return new THREE.MeshStandardMaterial({
      color,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: maps.roughnessMap,
      roughness,
      metalness,
      emissive,
      emissiveIntensity: Math.min(0.32, emissiveIntensity),
    });
  }

  // Per-archetype calibrated PBR materials (zero bloom glare!)
  const archMats = {
    draenei: {
      hull: makeArchHullMat('draenei', { color: 0xccd4e4, metalness: 0.42, emissive: 0x72dcff, emissiveIntensity: 0.30 }),
      silver: makeArchTrimMat('draenei', { color: 0x8e99ae, emissive: 0x162034, emissiveIntensity: 0.12, metalness: 0.46, roughness: 0.54 }),
      gold: makeArchTrimMat('draenei', { color: 0xc29e52, emissive: 0x422d09, emissiveIntensity: 0.18, metalness: 0.50, roughness: 0.52 }),
      crystal: new THREE.MeshStandardMaterial({
        color: 0x52c2e8,
        emissive: 0x62dcff,
        emissiveIntensity: 0.34,
        metalness: 0.18,
        roughness: 0.46,
        transparent: true,
        opacity: 0.88,
      }),
      holoCone: new THREE.MeshBasicMaterial({
        color: 0x6adfff,
        transparent: true,
        opacity: 0.11,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    },
    naaru: {
      hull: makeArchHullMat('naaru', { color: 0xd0c6e8, metalness: 0.38, emissive: 0x8ce8ff, emissiveIntensity: 0.30 }),
      pearl: makeArchTrimMat('naaru', { color: 0xb6b0d8, emissive: 0x262048, emissiveIntensity: 0.16, metalness: 0.44, roughness: 0.50 }),
      gold: makeArchTrimMat('naaru', { color: 0xc8b27c, emissive: 0x3a2e16, emissiveIntensity: 0.15, metalness: 0.48, roughness: 0.54 }),
      crystal: new THREE.MeshStandardMaterial({
        color: 0x9b74ea,
        emissive: 0x76e8ff,
        emissiveIntensity: 0.34,
        metalness: 0.16,
        roughness: 0.45,
        transparent: true,
        opacity: 0.86,
      }),
      holoCone: new THREE.MeshBasicMaterial({
        color: 0x9d86ff,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    },
    legion: {
      hull: makeArchHullMat('legion', { color: 0xbec8d2, metalness: 0.44, emissive: 0x3cf074, emissiveIntensity: 0.32 }),
      iron: makeArchTrimMat('legion', { color: 0x2c333c, emissive: 0x09160d, emissiveIntensity: 0.14, metalness: 0.48, roughness: 0.60 }),
      chain: new THREE.MeshStandardMaterial({ color: 0x3b414a, metalness: 0.52, roughness: 0.58 }),
      fel: new THREE.MeshStandardMaterial({
        color: 0x28964e,
        emissive: 0x42f078,
        emissiveIntensity: 0.34,
        metalness: 0.18,
        roughness: 0.48,
      }),
      holoCone: new THREE.MeshBasicMaterial({
        color: 0x38e872,
        transparent: true,
        opacity: 0.11,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    },
    gunship: {
      hull: makeArchHullMat('gunship', { color: 0xc4ccd6, metalness: 0.42, emissive: 0xd48036, emissiveIntensity: 0.20 }),
      steel: makeArchTrimMat('gunship', { color: 0x38404b, emissive: 0x0a0d12, emissiveIntensity: 0.08, metalness: 0.46, roughness: 0.64 }),
      brass: makeArchTrimMat('gunship', { color: 0xa68348, emissive: 0x281a08, emissiveIntensity: 0.14, metalness: 0.50, roughness: 0.52 }),
      timber: new THREE.MeshStandardMaterial({ color: 0x3a2619, metalness: 0.12, roughness: 0.72 }),
      indicator: new THREE.MeshStandardMaterial({
        color: 0xd9663c,
        emissive: 0xe85a3c,
        emissiveIntensity: 0.30,
        metalness: 0.22,
        roughness: 0.58,
      }),
      tubeLamp: new THREE.MeshStandardMaterial({
        color: 0xffc876,
        emissive: 0xff9f44,
        emissiveIntensity: 0.34,
        metalness: 0.10,
        roughness: 0.48,
      }),
    },
  };

  // Shared neutral dark accent for subtle mechanical joints
  const darkJointMat = new THREE.MeshStandardMaterial({ color: 0x151922, metalness: 0.42, roughness: 0.70 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: theme.trimColor,
    emissive: theme.trimEmissive,
    emissiveIntensity: 0.16,
    metalness: 0.46,
    roughness: 0.58,
  });

  // Geometry helper builders
  function addBox(parent, w, h, d, mat, pos, rot) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(mesh);
    return mesh;
  }

  function addTube(parent, pts, radius, mat, tubularSegs = 22, radialSegs = 8) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
    const mesh = new THREE.Mesh(geo, mat);
    parent.add(mesh);
    return mesh;
  }

  // Dynamic animation registries per archetype
  const animRefs = {
    draenei: {
      astrolabe: null,
      pylons: [],
      orb: null,
      orbGimbal: null,
      orbCoreMat: null,
      throttleRings: [],
      throttleShuttle: null,
      barrels: [null, null],
      muzzles: [null, null],
    },
    naaru: {
      floatingNodes: [],
      chimeGroups: [],
      gyroOuter: null,
      gyroInner: null,
      gyroCoreMat: null,
      sliderShuttle: null,
      sliderNodes: [],
      barrels: [null, null],
      muzzles: [null, null],
    },
    legion: {
      chains: [],
      brazierCores: [],
      embers: [],
      warStickPivot: null,
      warStickGemMat: null,
      furnaceSlider: null,
      furnacePips: [],
      barrels: [null, null],
      muzzles: [null, null],
    },
    gunship: {
      gaugeFaces: [],
      gaugeNeedles: [],
      helmWheel: null,
      helmPivot: null,
      telegraphLevers: null,
      telegraphPips: [],
      barrels: [null, null],
      rotaryClusters: [null, null],
      muzzles: [null, null],
    },
  };

  // Pre-allocated bridge architecture rigs (100% separate, toggled via .visible with zero hitch!)
  const bridgeRigs = {
    draenei: new THREE.Group(),
    naaru: new THREE.Group(),
    legion: new THREE.Group(),
    gunship: new THREE.Group(),
  };
  for (const [key, grp] of Object.entries(bridgeRigs)) {
    grp.name = `BridgeRig_${key}`;
    grp.visible = key === canopyArchetype;
    structureGroup.add(grp);
  }

  // Helper: build an exterior weapon muzzle flash cone at the tip of a barrel
  function addMuzzleFlash(parent, pos, colorHex) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 8, 1, true), mat);
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(pos[0], pos[1], pos[2]);
    parent.add(cone);
    return { mesh: cone, mat };
  }

  // ── 2A. ARCHETYPE A: DRAENEI OCULUS CATHEDRAL BRIDGE (VINDICAAR / XENEDAR / MICRONAX) ──
  (function buildDraeneiBridge() {
    const root = bridgeRigs.draenei;
    const m = archMats.draenei;

    // 1. Sweeping Curved Oculus Cathedral Viewport Arches (TubeGeometry along CatmullRomCurve3!)
    for (const side of [-1, 1]) {
      // Main silvery-white cathedral bulkhead arch rib
      addTube(root, [
        [side * 1.14, -0.58, -0.88],
        [side * 1.07, -0.10, -1.03],
        [side * 0.96, 0.36, -1.06],
        [side * 0.62, 0.62, -1.06],
        [0, 0.675, -1.07],
      ], 0.044, m.hull, 28, 8);

      // Inner hammered champagne-gold gothic filigree molding arch
      addTube(root, [
        [side * 1.08, -0.54, -0.86],
        [side * 1.01, -0.08, -1.00],
        [side * 0.90, 0.34, -1.03],
        [side * 0.58, 0.59, -1.03],
        [0, 0.642, -1.035],
      ], 0.017, m.gold, 26, 8);

      // Thin luminous cyan-gold Light conduit tucked inside the bulkhead seam
      addTube(root, [
        [side * 1.04, -0.46, -0.87],
        [side * 0.99, -0.06, -0.99],
        [side * 0.89, 0.32, -1.02],
        [side * 0.62, 0.56, -1.02],
      ], 0.0065, m.crystal, 20, 6);

      // Cathedral pillar diamond keystones & golden crown wing-fins
      const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), m.gold);
      keystone.scale.set(0.75, 1.45, 0.65);
      keystone.position.set(side * 1.00, 0.14, -1.00);
      root.add(keystone);

      const upperFin = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), m.gold);
      upperFin.scale.set(2.4, 0.32, 0.45);
      upperFin.position.set(side * 0.48, 0.635, -1.02);
      upperFin.rotation.z = -side * 0.18;
      root.add(upperFin);

      // Sculpted lower side wing-altar console sill
      addBox(root, 0.48, 0.18, 0.74, m.hull, [side * 0.76, -0.57, -0.78], [-0.14, -side * 0.25, side * 0.12]);
      addBox(root, 0.44, 0.022, 0.66, m.silver, [side * 0.74, -0.468, -0.77], [-0.14, -side * 0.25, side * 0.12]);
      addBox(root, 0.022, 0.024, 0.66, m.gold, [side * 0.54, -0.460, -0.77], [-0.14, -side * 0.25, side * 0.12]);

      // Flanking Matrix Core Glowing Light Pylons on left & right console sills!
      const pylonGroup = new THREE.Group();
      pylonGroup.position.set(side * 0.78, -0.37, -0.86);
      pylonGroup.rotation.set(-0.08, -side * 0.28, side * 0.12);
      root.add(pylonGroup);

      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.064, 0.045, 6), m.gold);
      pylonGroup.add(plinth);
      const cradleRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.007, 8, 18), m.gold);
      cradleRing.position.y = 0.075;
      cradleRing.rotation.x = Math.PI / 2 + 0.25;
      pylonGroup.add(cradleRing);

      const pylonCrystalMat = m.crystal.clone();
      const crystalSpire = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), pylonCrystalMat);
      crystalSpire.scale.set(0.72, 2.3, 0.72);
      crystalSpire.position.y = 0.095;
      pylonGroup.add(crystalSpire);
      animRefs.draenei.pylons.push({ spire: crystalSpire, ring: cradleRing, mat: pylonCrystalMat, side });
    }

    // 2. Sculpted Angled Cathedral Console Desk (recessed cleanly below MFDs!)
    addBox(root, 1.54, 0.20, 0.38, m.hull, [0, -0.61, -1.14], [-0.22, 0, 0]);
    addBox(root, 1.42, 0.032, 0.32, m.silver, [0, -0.505, -1.16], [-0.14, 0, 0]);
    // Sweeping golden filigree brow rail
    addTube(root, [
      [-0.64, -0.48, -1.02],
      [-0.28, -0.455, -1.03],
      [0, -0.448, -1.035],
      [0.28, -0.455, -1.03],
      [0.64, -0.48, -1.02],
    ], 0.012, m.gold, 20, 8);

    // 3. Overhead Rotating Golden-Brass Lightforged Naaru Astrolabe Crest (clear of top compass!)
    const astrolabe = new THREE.Group();
    astrolabe.position.set(0, 0.655, -1.045);
    astrolabe.rotation.x = 0.22;
    root.add(astrolabe);
    const astroOuter = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.0085, 8, 32, Math.PI), m.gold);
    astroOuter.rotation.z = Math.PI;
    astrolabe.add(astroOuter);
    const astroInner = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.006, 8, 28), m.gold);
    astroInner.scale.set(1.0, 0.45, 1.0);
    astrolabe.add(astroInner);
    const astroGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), m.crystal);
    astroGem.scale.set(1.4, 0.55, 0.55);
    astroGem.position.y = -0.015;
    astrolabe.add(astroGem);
    animRefs.draenei.astrolabe = astroInner;

    // 4. Bespoke Lightforged Controls:
    // Right-hand: Levitating Faceted Light-Crystal Steering Orb inside Golden Dual-Gimbal Cradle
    const orbBase = new THREE.Group();
    orbBase.position.set(0.575, -0.445, -0.66);
    root.add(orbBase);
    const orbPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.074, 0.044, 8), m.silver);
    orbBase.add(orbPedestal);
    const orbCollar = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.0085, 8, 22), m.gold);
    orbCollar.rotation.x = Math.PI / 2;
    orbCollar.position.y = 0.024;
    orbBase.add(orbCollar);

    const orbGimbal = new THREE.Group();
    orbGimbal.position.y = 0.115;
    orbBase.add(orbGimbal);
    const gimbalRingA = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0065, 8, 24), m.gold);
    orbGimbal.add(gimbalRingA);
    const gimbalRingB = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.0055, 8, 24), m.gold);
    gimbalRingB.rotation.y = Math.PI / 2;
    orbGimbal.add(gimbalRingB);

    const orbCoreMat = new THREE.MeshStandardMaterial({
      color: 0xffe48a,
      emissive: 0x72e2ff,
      emissiveIntensity: 0.34,
      metalness: 0.2,
      roughness: 0.38,
    });
    const steeringOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.036, 0), orbCoreMat);
    orbGimbal.add(steeringOrb);
    animRefs.draenei.orb = steeringOrb;
    animRefs.draenei.orbGimbal = orbGimbal;
    animRefs.draenei.orbCoreMat = orbCoreMat;

    // Left-hand: Aetheric Crystal Conduit Throttle with Rising Illuminated Crystal Rings
    const thrBase = new THREE.Group();
    thrBase.position.set(-0.565, -0.445, -0.66);
    thrBase.rotation.y = 0.22;
    root.add(thrBase);
    addBox(thrBase, 0.12, 0.030, 0.24, m.silver, [0, 0, 0]);
    addBox(thrBase, 0.014, 0.014, 0.22, m.gold, [-0.044, 0.018, 0]);
    addBox(thrBase, 0.014, 0.014, 0.22, m.gold, [0.044, 0.018, 0]);
    // Central crystal conduit rail
    const railRod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.20, 6), m.crystal);
    railRod.rotation.x = Math.PI / 2;
    railRod.position.set(0, 0.022, 0);
    thrBase.add(railRod);

    for (let i = 0; i < 6; i++) {
      const rMat = new THREE.MeshStandardMaterial({
        color: 0xc29e52,
        emissive: 0x6ce2ff,
        emissiveIntensity: 0.28,
        transparent: true,
        opacity: 0.28,
        roughness: 0.52,
        metalness: 0.28,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0045, 6, 12), rMat);
      ring.position.set(0, 0.028 + i * 0.004, 0.082 - i * 0.033);
      thrBase.add(ring);
      animRefs.draenei.throttleRings.push(rMat);
    }

    const shuttle = new THREE.Group();
    shuttle.position.set(0, 0.042, 0);
    thrBase.add(shuttle);
    const shuttleCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), m.crystal);
    shuttleCore.scale.set(1.45, 0.65, 0.9);
    shuttleCore.position.y = 0.045;
    shuttle.add(shuttleCore);
    const shuttleBand = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.006, 6, 16), m.gold);
    shuttleBand.rotation.x = Math.PI / 2;
    shuttleBand.position.y = 0.045;
    shuttle.add(shuttleBand);
    animRefs.draenei.throttleShuttle = shuttle;

    // 5. Exterior Bow / Prow Spurs & Twin Lightforged Golden Plasma Lances (outside the glass!)
    const bowGroup = new THREE.Group();
    bowGroup.name = 'ExteriorBow_draenei';
    root.add(bowGroup);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      // Swept forward cathedral wing-spur framing lower outer window corner
      addBox(bowGroup, 0.34, 0.11, 1.05, m.hull, [side * 1.24, -0.56, -2.25], [0.06, -side * 0.18, side * 0.16]);
      addBox(bowGroup, 0.045, 0.055, 1.12, m.gold, [side * 1.09, -0.50, -2.30], [0.06, -side * 0.18, side * 0.16]);

      // Recoiling Twin Lightforged Golden Plasma Lance Barrel
      const barrel = new THREE.Group();
      barrel.position.set(side * 1.04, -0.48, -2.22);
      barrel.rotation.set(0.03, -side * 0.07, 0);
      bowGroup.add(barrel);

      const lanceShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.044, 0.92, 8), m.gold);
      lanceShaft.rotation.x = Math.PI / 2;
      lanceShaft.position.z = -0.35;
      barrel.add(lanceShaft);

      for (const rz of [-0.18, -0.42, -0.66]) {
        const accelRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.007, 6, 12), m.crystal);
        accelRing.position.z = rz;
        barrel.add(accelRing);
      }

      const muzzle = addMuzzleFlash(barrel, [0, 0, -0.92], 0xffe48a);
      animRefs.draenei.barrels[i] = barrel;
      animRefs.draenei.muzzles[i] = muzzle;
    }
  })();

  // ── 2B. ARCHETYPE B: NAARU HARMONIC SANCTUM BRIDGE (EXODAR / TEMPEST KEEP / GENEDAR) ──
  (function buildNaaruBridge() {
    const root = bridgeRigs.naaru;
    const m = archMats.naaru;

    // 1. Sweeping Pearlescent-Amethyst Double-Ribbon Arches + Floating Crystal Nodes
    for (const side of [-1, 1]) {
      // Primary violet-amethyst crystal marble ribbon arch
      addTube(root, [
        [side * 1.14, -0.58, -0.88],
        [side * 1.06, -0.06, -1.03],
        [side * 0.92, 0.40, -1.06],
        [side * 0.56, 0.63, -1.06],
        [0, 0.672, -1.065],
      ], 0.038, m.hull, 28, 8);

      // Interwoven secondary pearlescent silver filigree ribbon arch
      addTube(root, [
        [side * 1.04, -0.52, -0.86],
        [side * 1.00, 0.02, -0.99],
        [side * 0.86, 0.42, -1.02],
        [side * 0.50, 0.60, -1.03],
        [0, 0.636, -1.035],
      ], 0.015, m.pearl, 26, 8);

      // Floating faceted amethyst crystal nodes hovering beside the A-pillars
      for (let n = 0; n < 2; n++) {
        const node = new THREE.Mesh(new THREE.OctahedronGeometry(n === 0 ? 0.032 : 0.024, 0), m.crystal);
        const baseY = n === 0 ? 0.06 : 0.34;
        const baseX = side * (n === 0 ? 0.91 : 0.84);
        node.scale.set(0.68, 1.55, 0.68);
        node.position.set(baseX, baseY, -0.98);
        root.add(node);
        animRefs.naaru.floatingNodes.push({ mesh: node, baseY, phase: n * 2.1 + (side > 0 ? 1.4 : 0) });
      }

      // Flanking Levitating Naaru Chime Rings on left & right sills!
      const chimeGrp = new THREE.Group();
      chimeGrp.position.set(side * 0.78, -0.33, -0.85);
      root.add(chimeGrp);
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.060, 0.036, 6), m.hull);
      pedestal.position.y = -0.06;
      chimeGrp.add(pedestal);

      const outerChime = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.006, 8, 22), m.gold);
      chimeGrp.add(outerChime);
      const innerChime = new THREE.Mesh(new THREE.TorusGeometry(0.040, 0.005, 8, 18), m.pearl);
      innerChime.rotation.x = Math.PI / 3;
      chimeGrp.add(innerChime);
      const chimeShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), m.crystal);
      chimeShard.scale.set(0.65, 1.65, 0.65);
      chimeGrp.add(chimeShard);
      animRefs.naaru.chimeGroups.push({ outer: outerChime, inner: innerChime, shard: chimeShard, side });

      // Wing console marble sills
      addBox(root, 0.46, 0.17, 0.72, m.hull, [side * 0.76, -0.57, -0.78], [-0.14, -side * 0.26, side * 0.12]);
      addBox(root, 0.020, 0.022, 0.64, m.pearl, [side * 0.54, -0.462, -0.77], [-0.14, -side * 0.26, side * 0.12]);
    }

    // Apex Naaru harmonic crown jewel
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.007, 8, 24), m.pearl);
    crownRing.position.set(0, 0.645, -1.03);
    crownRing.scale.set(1.6, 0.45, 1.0);
    root.add(crownRing);

    // Sculpted Amethyst Console Desk
    addBox(root, 1.52, 0.20, 0.38, m.hull, [0, -0.61, -1.14], [-0.22, 0, 0]);
    addBox(root, 1.38, 0.026, 0.30, m.pearl, [0, -0.506, -1.16], [-0.14, 0, 0]);

    // Bespoke Naaru Controls:
    // Right-hand: Floating Harmonic Prism Gyro-Orb
    const gyroBase = new THREE.Group();
    gyroBase.position.set(0.575, -0.445, -0.66);
    root.add(gyroBase);
    const gPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.070, 0.038, 6), m.hull);
    gyroBase.add(gPlinth);

    const gyroOuter = new THREE.Group();
    gyroOuter.position.y = 0.115;
    gyroBase.add(gyroOuter);
    const gRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.006, 8, 24), m.pearl);
    gyroOuter.add(gRing1);

    const gyroInner = new THREE.Group();
    gyroOuter.add(gyroInner);
    const gRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.0055, 8, 20), m.gold);
    gRing2.rotation.y = Math.PI / 2;
    gyroInner.add(gRing2);

    const gyroCoreMat = new THREE.MeshStandardMaterial({
      color: 0xc298ff,
      emissive: 0x76e8ff,
      emissiveIntensity: 0.34,
      metalness: 0.18,
      roughness: 0.38,
    });
    const gyroCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), gyroCoreMat);
    gyroCrystal.scale.set(0.85, 1.35, 0.85);
    gyroInner.add(gyroCrystal);
    animRefs.naaru.gyroOuter = gyroOuter;
    animRefs.naaru.gyroInner = gyroInner;
    animRefs.naaru.gyroCoreMat = gyroCoreMat;

    // Left-hand: Resonance Crystal Slider
    const slBase = new THREE.Group();
    slBase.position.set(-0.565, -0.445, -0.66);
    slBase.rotation.y = 0.22;
    root.add(slBase);
    addBox(slBase, 0.12, 0.028, 0.24, m.hull, [0, 0, 0]);
    addBox(slBase, 0.012, 0.012, 0.22, m.pearl, [-0.042, 0.018, 0]);
    addBox(slBase, 0.012, 0.012, 0.22, m.pearl, [0.042, 0.018, 0]);

    for (let i = 0; i < 6; i++) {
      const nMat = new THREE.MeshStandardMaterial({
        color: 0xb6a8e8,
        emissive: 0x76e8ff,
        emissiveIntensity: 0.30,
        transparent: true,
        opacity: 0.25,
        roughness: 0.48,
      });
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.011, 0), nMat);
      node.position.set(0.056, 0.028, 0.082 - i * 0.033);
      slBase.add(node);
      animRefs.naaru.sliderNodes.push(nMat);
    }

    const slShuttle = new THREE.Group();
    slShuttle.position.set(0, 0.045, 0);
    slBase.add(slShuttle);
    const prismHandle = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), m.crystal);
    prismHandle.scale.set(1.5, 0.55, 0.72);
    prismHandle.position.y = 0.042;
    slShuttle.add(prismHandle);
    animRefs.naaru.sliderShuttle = slShuttle;

    // Exterior Bow Prow Vanes & Twin Naaru Crystalline Harmonic Emitters
    const bowGroup = new THREE.Group();
    bowGroup.name = 'ExteriorBow_naaru';
    root.add(bowGroup);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      addTube(bowGroup, [
        [side * 1.38, -0.60, -1.85],
        [side * 1.18, -0.52, -2.35],
        [side * 0.96, -0.46, -2.85],
      ], 0.058, m.hull, 14, 6);

      const barrel = new THREE.Group();
      barrel.position.set(side * 1.05, -0.48, -2.22);
      barrel.rotation.set(0.03, -side * 0.06, 0);
      bowGroup.add(barrel);

      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), m.crystal);
      shard.scale.set(0.75, 0.75, 6.2);
      shard.position.z = -0.38;
      barrel.add(shard);
      const emitterRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.008, 6, 16), m.pearl);
      emitterRing.position.z = -0.52;
      barrel.add(emitterRing);

      const muzzle = addMuzzleFlash(barrel, [0, 0, -0.90], 0xa4ecff);
      animRefs.naaru.barrels[i] = barrel;
      animRefs.naaru.muzzles[i] = muzzle;
    }
  })();

  // ── 2C. ARCHETYPE C: LEGION / ILLIDARI DREADNOUGHT BRIDGE (THE FEL HAMMER / IMMORTAL SQUADRON) ──
  (function buildLegionBridge() {
    const root = bridgeRigs.legion;
    const m = archMats.legion;

    // 1. Brutalist Forged-Obsidian Curved Demonic Horn Stanchions + Hanging Peripheral Iron War-Chains
    for (const side of [-1, 1]) {
      // Heavy sweeping demonic horn rib
      addTube(root, [
        [side * 1.16, -0.58, -0.86],
        [side * 1.07, -0.06, -1.03],
        [side * 0.96, 0.36, -1.05],
        [side * 0.64, 0.61, -1.05],
        [0, 0.662, -1.06],
      ], 0.048, m.hull, 24, 5);

      // Serrated overlapping forged-iron brutalist armor plates along A-pillars
      addBox(root, 0.062, 0.24, 0.040, m.iron, [side * 1.03, -0.14, -1.01], [0.08, -side * 0.18, side * 0.30]);
      addBox(root, 0.058, 0.22, 0.038, m.iron, [side * 0.98, 0.24, -1.02], [0.10, -side * 0.16, side * 0.34]);

      // Deeply recessed bioluminescent emerald fel-energy conduit strips
      addTube(root, [
        [side * 1.05, -0.44, -0.88],
        [side * 1.00, -0.04, -0.99],
        [side * 0.90, 0.34, -1.01],
      ], 0.007, m.fel, 16, 5);

      // Menacing upper demonic horn mandibles framing top corners
      const hornOuter = new THREE.Mesh(new THREE.ConeGeometry(0.040, 0.28, 4), m.hull);
      hornOuter.position.set(side * 0.86, 0.56, -1.01);
      hornOuter.rotation.set(0.14, 0, side * 0.94);
      root.add(hornOuter);

      const hornInner = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.16, 4), m.iron);
      hornInner.position.set(side * 0.58, 0.61, -1.00);
      hornInner.rotation.set(0.12, 0, side * 0.66);
      root.add(hornInner);

      // Peripheral Hanging Iron War-Chains on outer A-pillars (sway subtly with G-force, never block center!)
      const chainPivot = new THREE.Group();
      chainPivot.position.set(side * 0.94, 0.45, -0.97);
      root.add(chainPivot);
      for (let lk = 0; lk < 8; lk++) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0042, 5, 10), m.chain);
        link.scale.set(0.72, 1.28, 1.0);
        link.position.y = -lk * 0.028 - 0.016;
        link.rotation.y = (lk % 2) * (Math.PI / 2);
        chainPivot.add(link);
      }
      const chainHook = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.042, 4), m.iron);
      chainHook.rotation.z = Math.PI;
      chainHook.position.y = -8 * 0.028 - 0.028;
      chainPivot.add(chainHook);
      animRefs.legion.chains.push({ pivot: chainPivot, side });

      // Flanking Glowing Emerald Fel-Fire Braziers / Soul-Containment Coils on console wings!
      const brazier = new THREE.Group();
      brazier.position.set(side * 0.78, -0.36, -0.85);
      brazier.rotation.set(-0.08, -side * 0.25, side * 0.10);
      root.add(brazier);

      const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.072, 0.048, 6), m.iron);
      brazier.add(bBase);
      const felCoreMat = m.fel.clone();
      const felCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), felCoreMat);
      felCore.scale.set(0.85, 1.45, 0.85);
      felCore.position.y = 0.082;
      brazier.add(felCore);
      animRefs.legion.brazierCores.push({ mesh: felCore, mat: felCoreMat, side });

      // 4 Curved Blackened Iron Containment Claws around the soul-crystal
      for (let c = 0; c < 4; c++) {
        const ang = (c / 4) * Math.PI * 2 + Math.PI / 4;
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.12, 4), m.iron);
        claw.position.set(Math.cos(ang) * 0.046, 0.074, Math.sin(ang) * 0.046);
        claw.rotation.set(Math.sin(ang) * 0.34, 0, -Math.cos(ang) * 0.34);
        brazier.add(claw);
      }

      // Subtle Rising Additive Fel-Ember Wisps above each brazier
      for (let e = 0; e < 4; e++) {
        const eMat = new THREE.MeshBasicMaterial({
          color: 0x52ff84,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.0085, 0), eMat);
        brazier.add(ember);
        animRefs.legion.embers.push({
          mesh: ember,
          mat: eMat,
          phase: e * 0.25 + (side > 0 ? 0.5 : 0),
          radius: 0.018 + (e % 2) * 0.014,
        });
      }

      // Jagged Obsidian Wing Console Sills
      addBox(root, 0.48, 0.18, 0.74, m.hull, [side * 0.76, -0.57, -0.78], [-0.14, -side * 0.26, side * 0.14]);
      addBox(root, 0.028, 0.028, 0.66, m.iron, [side * 0.54, -0.458, -0.77], [-0.14, -side * 0.26, side * 0.14]);
    }

    // Center upper demonic beak crest
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.105, 4), m.iron);
    beak.position.set(0, 0.625, -1.015);
    beak.rotation.z = Math.PI;
    root.add(beak);
    addBox(root, 0.16, 0.010, 0.016, m.fel, [0, 0.642, -1.00], [0.14, 0, 0]);

    // Beveled Jagged Obsidian War-Altar Console Desk
    addBox(root, 1.56, 0.21, 0.38, m.hull, [0, -0.61, -1.14], [-0.22, 0, 0]);
    addBox(root, 1.44, 0.032, 0.32, m.iron, [0, -0.502, -1.16], [-0.14, 0, 0]);

    // Bespoke Legion/Illidari Controls:
    // Right-hand: Clawed Forged-Iron War-Stick with Glowing Emerald Soul-Gem Pommel
    const wsBase = new THREE.Group();
    wsBase.position.set(0.575, -0.445, -0.66);
    root.add(wsBase);
    const wsSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.072, 0.052, 6), m.iron);
    wsBase.add(wsSocket);

    const wsPivot = new THREE.Group();
    wsPivot.position.y = 0.036;
    wsBase.add(wsPivot);
    const wsShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.155, 5), m.hull);
    wsShaft.position.y = 0.078;
    wsShaft.rotation.x = 0.14;
    wsPivot.add(wsShaft);

    // 3 Forged-iron claws gripping the glowing emerald soul-gem pommel
    for (let c = 0; c < 3; c++) {
      const ang = (c / 3) * Math.PI * 2;
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.058, 4), m.iron);
      claw.position.set(Math.cos(ang) * 0.022, 0.166, 0.016 + Math.sin(ang) * 0.022);
      claw.rotation.set(Math.sin(ang) * 0.28, 0, -Math.cos(ang) * 0.28);
      wsPivot.add(claw);
    }
    const wsGemMat = new THREE.MeshStandardMaterial({
      color: 0x38e872,
      emissive: 0x48ff82,
      emissiveIntensity: 0.34,
      roughness: 0.40,
      metalness: 0.18,
    });
    const wsGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), wsGemMat);
    wsGem.position.set(0, 0.182, 0.018);
    wsPivot.add(wsGem);
    // Crimson/emerald trigger blade
    addBox(wsPivot, 0.012, 0.034, 0.018, new THREE.MeshBasicMaterial({ color: 0xff4c4c }), [0, 0.138, -0.016]);
    animRefs.legion.warStickPivot = wsPivot;
    animRefs.legion.warStickGemMat = wsGemMat;

    // Left-hand: Heavy Spiked Dual Fel-Furnace Lever on Glowing Molten Rune Rails
    const fBase = new THREE.Group();
    fBase.position.set(-0.565, -0.445, -0.66);
    fBase.rotation.y = 0.22;
    root.add(fBase);
    addBox(fBase, 0.13, 0.034, 0.25, m.hull, [0, 0, 0]);
    addBox(fBase, 0.014, 0.012, 0.22, m.fel, [-0.042, 0.020, 0]);
    addBox(fBase, 0.014, 0.012, 0.22, m.fel, [0.042, 0.020, 0]);

    for (let i = 0; i < 6; i++) {
      const pMat = new THREE.MeshStandardMaterial({
        color: 0x2a7a42,
        emissive: 0x42f078,
        emissiveIntensity: 0.30,
        transparent: true,
        opacity: 0.26,
        roughness: 0.56,
      });
      const pip = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.008, 0.018), pMat);
      pip.position.set(0.062, 0.022, 0.084 - i * 0.033);
      fBase.add(pip);
      animRefs.legion.furnacePips.push(pMat);
    }

    const fSlider = new THREE.Group();
    fSlider.position.set(0, 0.028, 0);
    fBase.add(fSlider);
    addBox(fSlider, 0.022, 0.095, 0.032, m.iron, [-0.030, 0.046, 0], [-0.24, 0, 0]);
    addBox(fSlider, 0.022, 0.095, 0.032, m.iron, [0.030, 0.046, 0], [-0.24, 0, 0]);
    const fBar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.115, 6), m.hull);
    fBar.rotation.z = Math.PI / 2;
    fBar.position.set(0, 0.096, -0.014);
    fSlider.add(fBar);
    for (const s of [-1, 1]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.048, 4), m.iron);
      spike.rotation.z = -s * Math.PI / 2;
      spike.position.set(s * 0.078, 0.096, -0.014);
      fSlider.add(spike);
    }
    addBox(fSlider, 0.072, 0.009, 0.010, m.fel, [0, 0.116, -0.014]);
    animRefs.legion.furnaceSlider = fSlider;

    // Exterior Bow Ramming Tusks & Twin Jagged Fel-Cannons
    const bowGroup = new THREE.Group();
    bowGroup.name = 'ExteriorBow_legion';
    root.add(bowGroup);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.25, 4), m.hull);
      tusk.rotation.set(-Math.PI / 2 + 0.05, 0, side * 0.18);
      tusk.position.set(side * 1.26, -0.56, -2.35);
      bowGroup.add(tusk);

      const barrel = new THREE.Group();
      barrel.position.set(side * 1.04, -0.49, -2.22);
      barrel.rotation.set(0.03, -side * 0.07, 0);
      bowGroup.add(barrel);

      addBox(barrel, 0.088, 0.082, 0.94, m.iron, [0, 0, -0.36]);
      addBox(barrel, 0.094, 0.016, 0.72, m.fel, [0, 0.028, -0.34]);
      const muzzleClawTop = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.22, 4), m.hull);
      muzzleClawTop.rotation.x = -Math.PI / 2;
      muzzleClawTop.position.set(0, 0.048, -0.84);
      barrel.add(muzzleClawTop);

      const muzzle = addMuzzleFlash(barrel, [0, 0, -0.94], 0x5eff7a);
      animRefs.legion.barrels[i] = barrel;
      animRefs.legion.muzzles[i] = muzzle;
    }
  })();

  // ── 2D. ARCHETYPE D: AZEROTHIAN SKY-GUNSHIP HELM (THE SKYBREAKER / ORGRIM'S HAMMER) ──
  (function buildGunshipBridge() {
    const root = bridgeRigs.gunship;
    const m = archMats.gunship;

    // Overhead heavy riveted steel girder & antique brass flange
    addBox(root, 1.98, 0.096, 0.13, m.hull, [0, 0.674, -1.05], [0.12, 0, 0]);
    addBox(root, 1.88, 0.024, 0.048, m.brass, [0, 0.622, -1.005], [0.12, 0, 0]);
    for (let i = -4; i <= 4; i++) {
      const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.018, 6), m.steel);
      rivet.rotation.x = Math.PI / 2;
      rivet.position.set(i * 0.20, 0.674, -0.982);
      root.add(rivet);
    }

    const gaugeTexDefault = createAnalogGaugeTexture(THREE, 'horde');

    for (const side of [-1, 1]) {
      // Heavy riveted steel outer mullion + hammered brass pressure pipe alongside A-pillar!
      addBox(root, 0.072, 1.28, 0.092, m.hull, [side * 1.07, 0.04, -1.06], [0.08, -side * 0.14, side * 0.09]);
      addTube(root, [
        [side * 1.03, -0.56, -0.94],
        [side * 1.00, 0.02, -1.01],
        [side * 0.94, 0.54, -1.02],
        [side * 0.56, 0.625, -1.00],
      ], 0.024, m.brass, 20, 10);

      // Bolted iron mounting collar clamps along brass pressure pipe
      for (const cy of [-0.34, 0.08, 0.46]) {
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.034, 10), m.steel);
        collar.position.set(side * (1.01 - (cy + 0.34) * 0.08), cy, -1.01);
        collar.rotation.set(0.08, -side * 0.14, side * 0.09);
        root.add(collar);
      }

      // Warm glowing Vacuum-Tube Bridge Lamps tucked under overhead brow
      const lampHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.024, 0.056, 8), m.brass);
      lampHousing.rotation.z = Math.PI / 2;
      lampHousing.position.set(side * 0.36, 0.620, -0.985);
      root.add(lampHousing);
      const lampBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.042, 8), m.tubeLamp);
      lampBulb.rotation.z = Math.PI / 2;
      lampBulb.position.set(side * 0.36, 0.614, -0.978);
      root.add(lampBulb);

      // Faction indicator lamp bar on A-pillar
      addBox(root, 0.018, 0.048, 0.018, m.indicator, [side * 0.96, 0.12, -0.988], [0.08, -side * 0.14, side * 0.09]);

      // Heavy bolted corner gussets
      addBox(root, 0.34, 0.088, 0.086, m.hull, [side * 0.80, 0.602, -1.03], [0.12, -side * 0.12, -side * 0.12]);
      addBox(root, 0.30, 0.020, 0.038, m.brass, [side * 0.78, 0.560, -1.005], [0.12, -side * 0.12, -side * 0.12]);

      // Flanking Analog Brass Pressure Gauges on Left & Right Console Sills!
      const gaugeGrp = new THREE.Group();
      gaugeGrp.position.set(side * 0.76, -0.38, -0.84);
      gaugeGrp.rotation.set(-0.26, -side * 0.42, side * 0.06);
      root.add(gaugeGrp);

      const gBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.036, 18), m.brass);
      gBezel.rotation.x = Math.PI / 2;
      gaugeGrp.add(gBezel);

      const faceMat = new THREE.MeshBasicMaterial({ map: gaugeTexDefault });
      const gFace = new THREE.Mesh(new THREE.CircleGeometry(0.058, 18), faceMat);
      gFace.position.z = 0.020;
      gaugeGrp.add(gFace);
      animRefs.gunship.gaugeFaces.push(faceMat);

      const needlePivot = new THREE.Group();
      needlePivot.position.z = 0.023;
      gaugeGrp.add(needlePivot);
      addBox(needlePivot, 0.006, 0.044, 0.004, new THREE.MeshBasicMaterial({ color: 0xff5a3c }), [0, 0.016, 0]);
      animRefs.gunship.gaugeNeedles.push(needlePivot);

      // Wing Armored Steel & Naval Timber Console Sills
      addBox(root, 0.48, 0.18, 0.74, m.hull, [side * 0.76, -0.57, -0.78], [-0.14, -side * 0.25, side * 0.12]);
      addBox(root, 0.42, 0.024, 0.64, m.timber, [side * 0.74, -0.468, -0.77], [-0.14, -side * 0.25, side * 0.12]);
      addBox(root, 0.026, 0.026, 0.66, m.brass, [side * 0.54, -0.458, -0.77], [-0.14, -side * 0.25, side * 0.12]);
    }

    // Armored Bolted Steel & Timber Console Desk
    addBox(root, 1.56, 0.20, 0.38, m.hull, [0, -0.61, -1.14], [-0.22, 0, 0]);
    addBox(root, 1.44, 0.034, 0.32, m.timber, [0, -0.504, -1.16], [-0.14, 0, 0]);
    addBox(root, 1.44, 0.016, 0.028, m.brass, [0, -0.486, -1.01], [0, 0, 0]);

    // Bespoke Gunship Controls:
    // Right-hand: Nautical Brass-Spoked Naval Helm Wheel Grip
    const helmBase = new THREE.Group();
    helmBase.position.set(0.575, -0.445, -0.66);
    root.add(helmBase);
    const binnacle = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.068, 0.056, 12), m.steel);
    helmBase.add(binnacle);

    const helmPivot = new THREE.Group();
    helmPivot.position.y = 0.042;
    helmBase.add(helmPivot);
    const helmPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.115, 10), m.brass);
    helmPost.position.y = 0.055;
    helmPost.rotation.x = 0.24;
    helmPivot.add(helmPost);

    const helmWheel = new THREE.Group();
    helmWheel.position.set(0, 0.122, 0.026);
    helmWheel.rotation.x = -0.35;
    helmPivot.add(helmWheel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.010, 8, 22), m.brass);
    helmWheel.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.022, 10), m.steel);
    hub.rotation.x = Math.PI / 2;
    helmWheel.add(hub);
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.165, 6), m.timber);
      spoke.rotation.z = ang;
      helmWheel.add(spoke);
    }
    animRefs.gunship.helmPivot = helmPivot;
    animRefs.gunship.helmWheel = helmWheel;

    // Left-hand: Twin Antique-Brass Engine-Order Telegraph Levers
    const tBase = new THREE.Group();
    tBase.position.set(-0.565, -0.445, -0.66);
    tBase.rotation.y = 0.22;
    root.add(tBase);
    addBox(tBase, 0.13, 0.036, 0.24, m.steel, [0, 0, 0]);
    // Notched brass telegraph quadrant arc
    const quad = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.010, 6, 16, Math.PI), m.brass);
    quad.rotation.y = Math.PI / 2;
    quad.position.set(0, 0.018, 0);
    tBase.add(quad);

    for (let i = 0; i < 6; i++) {
      const pMat = new THREE.MeshStandardMaterial({
        color: 0xa68348,
        emissive: 0xe85a3c,
        emissiveIntensity: 0.28,
        transparent: true,
        opacity: 0.25,
        roughness: 0.56,
      });
      const pip = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.008, 0.016), pMat);
      pip.position.set(0.062, 0.024, 0.082 - i * 0.033);
      tBase.add(pip);
      animRefs.gunship.telegraphPips.push(pMat);
    }

    const tLevers = new THREE.Group();
    tLevers.position.set(0, 0.025, 0);
    tBase.add(tLevers);
    for (const lx of [-0.030, 0.030]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.125, 8), m.brass);
      arm.position.set(lx, 0.062, 0);
      tLevers.add(arm);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), m.timber);
      knob.position.set(lx, 0.126, 0);
      tLevers.add(knob);
    }
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.072, 8), m.brass);
    crossBar.rotation.z = Math.PI / 2;
    crossBar.position.set(0, 0.126, 0);
    tLevers.add(crossBar);
    animRefs.gunship.telegraphLevers = tLevers;

    // Exterior Armored Bow Sponsons & Twin Rotary Brass-Iron Cannon Barrels
    const bowGroup = new THREE.Group();
    bowGroup.name = 'ExteriorBow_gunship';
    root.add(bowGroup);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      addBox(bowGroup, 0.36, 0.14, 0.98, m.hull, [side * 1.26, -0.56, -2.24], [0.05, -side * 0.16, side * 0.10]);
      addBox(bowGroup, 0.06, 0.15, 0.92, m.brass, [side * 1.09, -0.55, -2.26], [0.05, -side * 0.16, side * 0.10]);

      const barrel = new THREE.Group();
      barrel.position.set(side * 1.04, -0.49, -2.22);
      barrel.rotation.set(0.03, -side * 0.06, 0);
      bowGroup.add(barrel);

      const cluster = new THREE.Group();
      barrel.add(cluster);
      for (let b = 0; b < 3; b++) {
        const ang = (b / 3) * Math.PI * 2;
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.92, 8), m.steel);
        tube.rotation.x = Math.PI / 2;
        tube.position.set(Math.cos(ang) * 0.024, Math.sin(ang) * 0.024, -0.38);
        cluster.add(tube);
      }
      const clampRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.009, 6, 12), m.brass);
      clampRing.position.z = -0.62;
      cluster.add(clampRing);

      const muzzle = addMuzzleFlash(barrel, [0, 0, -0.90], 0xffa652);
      animRefs.gunship.barrels[i] = barrel;
      animRefs.gunship.rotaryClusters[i] = cluster;
      animRefs.gunship.muzzles[i] = muzzle;
    }
  })();

  // ── 3. CUSTOM GLSL CURVED CANOPY GLASS + 3D ELECTRICAL ARC SPARKS ─────
  const canopyGlassMat = createCanopyGlassMaterial(THREE);
  const canopyGlassMesh = new THREE.Mesh(
    createCurvedPatchGeometry(THREE, 2.36, 1.38, 28, 16, 0.24, 0.09),
    canopyGlassMat,
  );
  canopyGlassMesh.position.set(0, 0.06, -1.03);
  canopyGlassMesh.renderOrder = 2;
  structureGroup.add(canopyGlassMesh);

  // Intermittent 3D Jagged Electrical Arc Sparks in outer canopy corners (low hull / heavy hit)
  function createArcSpark(pos) {
    const pts = new Float32Array(7 * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0x8ef5ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const line = new THREE.Line(geo, mat);
    line.position.set(pos[0], pos[1], pos[2]);
    structureGroup.add(line);
    return { line, geo, mat, pts };
  }
  const arcSparkLeft = createArcSpark([-0.82, 0.34, -0.96]);
  const arcSparkRight = createArcSpark([0.82, -0.18, -0.96]);

  function randomizeArc(arc, radius = 0.14) {
    const p = arc.pts;
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      p[i * 3] = (t - 0.5) * radius * 1.4 + (Math.random() - 0.5) * 0.04;
      p[i * 3 + 1] = (Math.random() - 0.5) * radius * 0.9;
      p[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
    }
    arc.geo.attributes.position.needsUpdate = true;
  }

  // ── 4. DIEGETIC 3D HOLOGRAPHIC CANOPY HUD PROJECTION ──────────────────
  const holoHudCanvas = makeCanvas2D(1024, 576);
  const holoHudCtx = holoHudCanvas ? holoHudCanvas.getContext('2d') : null;
  const holoHudTex = holoHudCanvas
    ? new THREE.CanvasTexture(holoHudCanvas)
    : new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  if (THREE.SRGBColorSpace && holoHudCanvas) holoHudTex.colorSpace = THREE.SRGBColorSpace;
  holoHudTex.anisotropy = 4;

  const holoHudMesh = new THREE.Mesh(
    createCurvedPatchGeometry(THREE, 1.04, 0.585, 20, 12, 0.075, 0.03),
    new THREE.MeshBasicMaterial({
      map: holoHudTex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  holoHudMesh.position.set(0, 0.055, -0.94);
  holoHudMesh.renderOrder = 3;
  structureGroup.add(holoHudMesh);

  let holoHudTimer = 0;

  function drawHoloCanopyHud(state) {
    if (!holoHudCtx || !holoHudCanvas) return;
    const ctx = holoHudCtx;
    const w = holoHudCanvas.width;
    const h = holoHudCanvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;

    ctx.clearRect(0, 0, w, h);

    const shieldPct = Math.max(0, Math.min(1, state.shieldPct ?? 1));
    const hullPct = Math.max(0, Math.min(1, state.hullPct ?? 1));
    const boostPct = Math.max(0, Math.min(1, state.boostEnergy ?? 1));
    const heatPct = Math.max(0, Math.min(1, state.weaponHeat ?? 0));
    const boosting = Boolean(state.boosting);

    // Extract clean pitch & roll from shipQuaternion (fallback to flight inputs in hangar preview)
    let pitchRad = 0;
    let rollRad = 0;
    if (state.shipQuaternion) {
      tmpForward.set(0, 0, -1).applyQuaternion(state.shipQuaternion);
      tmpRight.set(1, 0, 0).applyQuaternion(state.shipQuaternion);
      tmpUp.set(0, 1, 0).applyQuaternion(state.shipQuaternion);
      pitchRad = Math.asin(THREE.MathUtils.clamp(tmpForward.y, -0.98, 0.98));
      rollRad = Math.atan2(tmpRight.y, tmpUp.y);
    } else {
      pitchRad = Math.sin(elapsed * 0.6) * 0.04;
      rollRad = Math.cos(elapsed * 0.45) * 0.05;
    }

    const accent = theme.accentHex;
    const secondary = theme.secondaryHex;

    // 1. Live Artificial Horizon & Pitch Ladder (clipped strictly to central window!)
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - 190, cy - 145, 380, 290);
    ctx.clip();

    ctx.translate(cx, cy);
    ctx.rotate(-rollRad);
    const pxPerRad = 320;
    const pitchOffsetY = pitchRad * pxPerRad;

    ctx.strokeStyle = accent;
    ctx.fillStyle = accent;
    ctx.font = 'bold 16px monospace';

    for (const deg of [-30, -15, 0, 15, 30]) {
      const y = pitchOffsetY - (deg * Math.PI / 180) * pxPerRad;
      if (y < -170 || y > 170) continue;

      const isHorizon = deg === 0;
      const halfSpan = isHorizon ? 128 : 74;
      const gap = 36;
      ctx.globalAlpha = isHorizon ? 0.62 : 0.42;
      ctx.lineWidth = isHorizon ? 2.4 : 1.8;
      ctx.setLineDash(deg < 0 ? [8, 6] : []);

      // Left rung
      ctx.beginPath();
      ctx.moveTo(-halfSpan, y);
      ctx.lineTo(-gap, y);
      ctx.lineTo(-gap, y + (deg >= 0 ? 8 : -8));
      // Right rung
      ctx.moveTo(halfSpan, y);
      ctx.lineTo(gap, y);
      ctx.lineTo(gap, y + (deg >= 0 ? 8 : -8));
      ctx.stroke();

      if (!isHorizon) {
        ctx.setLineDash([]);
        ctx.textAlign = 'right';
        ctx.fillText(`${deg > 0 ? '+' : ''}${deg}`, -halfSpan - 8, y + 5);
        ctx.textAlign = 'left';
        ctx.fillText(`${deg > 0 ? '+' : ''}${deg}`, halfSpan + 8, y + 5);
      }
    }
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Minimal Crisp Boresight Chevron + Prograde Velocity Vector Pip
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy);
    ctx.lineTo(cx - 10, cy);
    ctx.lineTo(cx, cy + 9);
    ctx.lineTo(cx + 10, cy);
    ctx.lineTo(cx + 26, cy);
    ctx.stroke();

    // Prograde velocity drift pip
    const driftX = THREE.MathUtils.clamp(-(state.yawInput || 0) * 34, -46, 46);
    const driftY = THREE.MathUtils.clamp((state.pitchInput || 0) * 28, -36, 36);
    ctx.strokeStyle = secondary;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + driftX, cy + driftY, 7, 0, Math.PI * 2);
    ctx.moveTo(cx + driftX - 15, cy + driftY);
    ctx.lineTo(cx + driftX - 7, cy + driftY);
    ctx.moveTo(cx + driftX + 7, cy + driftY);
    ctx.lineTo(cx + driftX + 15, cy + driftY);
    ctx.moveTo(cx + driftX, cy + driftY - 13);
    ctx.lineTo(cx + driftX, cy + driftY - 7);
    ctx.stroke();
    ctx.restore();

    // 3. Curved Left & Right Wing Arcs framing the center reticle
    const drawWingArc = (radius, startA, endA, fillPct, color, bgAlpha, lw) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = lw;
      ctx.strokeStyle = color;
      ctx.globalAlpha = bgAlpha;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startA, endA, endA < startA);
      ctx.stroke();

      if (fillPct > 0.005) {
        const curA = startA + (endA - startA) * fillPct;
        ctx.globalAlpha = 0.84;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startA, curA, endA < startA);
        ctx.stroke();
      }
      ctx.restore();
    };

    // Left Curved Wing Arcs: Outer = SHIELD (bottom->top), Inner = HULL
    const leftStart = Math.PI * 0.78;
    const leftEnd = Math.PI * 1.22;
    drawWingArc(242, leftStart, leftEnd, shieldPct, shieldPct < 0.25 ? '#ff5566' : '#58d8ff', 0.16, 7);
    drawWingArc(224, leftStart + 0.03, leftEnd - 0.03, hullPct, hullPct < 0.35 ? '#ff4444' : accent, 0.15, 5);

    // Right Curved Wing Arcs: Outer = BOOST/SPEED (bottom->top), Inner = WEAPON HEAT
    const rightStart = Math.PI * 0.22;
    const rightEnd = -Math.PI * 0.22;
    drawWingArc(242, rightStart, rightEnd, boostPct, boosting ? '#ffe47a' : secondary, 0.16, 7);
    drawWingArc(224, rightStart - 0.03, rightEnd + 0.03, heatPct, heatPct > 0.78 ? '#ff4848' : '#ffad4d', 0.15, 5);

    // Subtle Crisp Arc Labels
    ctx.save();
    ctx.font = 'bold 15px monospace';
    ctx.globalAlpha = 0.74;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7be4ff';
    ctx.fillText(`SHD ${Math.round(shieldPct * 100)}`, cx - 208, cy - 156);
    ctx.fillStyle = hullPct < 0.35 ? '#ff5555' : accent;
    ctx.fillText(`HUL ${Math.round(hullPct * 100)}`, cx - 208, cy + 170);

    ctx.textAlign = 'left';
    ctx.fillStyle = boosting ? '#ffe47a' : secondary;
    ctx.fillText(`BST ${Math.round(boostPct * 100)}`, cx + 208, cy - 156);
    ctx.fillStyle = heatPct > 0.78 ? '#ff5555' : '#ffbe6b';
    ctx.fillText(`SPD ${Math.round(state.speed || 0)}`, cx + 208, cy + 170);
    ctx.restore();

    // 4. Diegetic Glass Callout (EVADE / OVERDRIVE / LOW HULL / PULL UP)
    let callout = '';
    let calloutColor = accent;
    if (state.proximityWarning?.active) {
      callout = state.proximityWarning.solarHeat ? '▲ SOLAR HEAT ▲' : '▲ PULL UP ▲';
      calloutColor = '#ff5a4a';
    } else if (evadeCalloutTimer > 0.05) {
      callout = '◄ EVADE ►';
      calloutColor = '#ff6b5a';
    } else if (hullPct < 0.35) {
      callout = 'LOW HULL INTEGRITY';
      calloutColor = '#ff4b58';
    } else if (boosting) {
      callout = 'OVERDRIVE ENGAGED';
      calloutColor = '#ffe278';
    }

    if (callout) {
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 9);
      ctx.save();
      ctx.globalAlpha = pulse * 0.9;
      ctx.fillStyle = calloutColor;
      ctx.font = 'bold 20px "DM Sans", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(callout, cx, cy - 168);
      ctx.restore();
    }

    holoHudTex.needsUpdate = true;
  }

  // ── 5. 3D PHYSICS-SWINGING FACTION TALISMAN (COMPACT & BELOW COMPASS) ─
  const talismanAnchor = new THREE.Group();
  talismanAnchor.position.set(0, 0.625, -0.99);
  rigSwayGroup.add(talismanAnchor);

  addBox(talismanAnchor, 0.062, 0.020, 0.040, darkJointMat, [0, 0.012, 0]);
  const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.015, 0.018, 8), trimMat);
  talismanAnchor.add(clasp);

  const talismanPendulum = new THREE.Group();
  talismanAnchor.add(talismanPendulum);

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.080, 6), trimMat);
  cord.position.y = -0.041;
  talismanPendulum.add(cord);

  const talismanCharmGroup = new THREE.Group();
  talismanCharmGroup.position.y = -0.092;
  talismanCharmGroup.scale.setScalar(0.72);
  talismanPendulum.add(talismanCharmGroup);

  function buildNaaruTalisman(primaryColor, secondaryColor) {
    const grp = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.026, 0),
      new THREE.MeshBasicMaterial({ color: secondaryColor }),
    );
    core.scale.set(0.65, 1.6, 0.65);
    grp.add(core);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.018, 0),
        new THREE.MeshBasicMaterial({ color: primaryColor }),
      );
      wing.scale.set(0.42, 1.35, 0.42);
      wing.position.set(side * 0.034, 0.005, 0);
      wing.rotation.z = -side * 0.32;
      grp.add(wing);
    }
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.036, 0.043, 24),
      new THREE.MeshBasicMaterial({
        color: primaryColor,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    grp.add(aura);
    return grp;
  }

  function buildFelTalisman() {
    const grp = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.028, 0),
      new THREE.MeshBasicMaterial({ color: 0x42e878 }),
    );
    core.scale.set(0.75, 1.55, 0.75);
    grp.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0045, 6, 6), archMats.legion.iron);
    ring.rotation.y = Math.PI / 6;
    grp.add(ring);
    const halo = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.038, 0),
      new THREE.MeshBasicMaterial({
        color: 0x42e878,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.scale.set(0.95, 1.65, 0.95);
    grp.add(halo);
    return grp;
  }

  function buildGunshipTalisman() {
    const grp = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 8, 16), archMats.gunship.brass);
    grp.add(ring);
    addBox(grp, 0.056, 0.012, 0.012, archMats.gunship.steel, [0, 0, 0]);
    addBox(grp, 0.012, 0.056, 0.012, archMats.gunship.steel, [0, 0, 0]);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), archMats.gunship.indicator);
    grp.add(core);
    return grp;
  }

  const talismanVariants = {
    'naaru-gold': buildNaaruTalisman(0xffe07d, 0xfff5cc),
    'naaru-cyan': buildNaaruTalisman(0x8df0ff, 0xcfa3ff),
    'fel-rune': buildFelTalisman(),
    'gunship-crest': buildGunshipTalisman(),
  };
  for (const [key, grp] of Object.entries(talismanVariants)) {
    grp.visible = key === theme.talisman;
    talismanCharmGroup.add(grp);
  }

  // ── 6. THREE SCULPTED FACTION-FRAMED HIGH-DPI 20 HZ HOLO-MFDs ─────────
  const mfdArchFrames = [];

  function createMFD(width3D, height3D, canvasW, canvasH, pos, rot) {
    const canvas = makeCanvas2D(canvasW, canvasH);
    const ctx = canvas ? canvas.getContext('2d') : null;
    const texture = canvas
      ? new THREE.CanvasTexture(canvas)
      : new THREE.DataTexture(new Uint8Array([10, 14, 22, 255]), 1, 1);
    if (THREE.SRGBColorSpace && canvas) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;

    const group = new THREE.Group();
    group.position.set(pos[0], pos[1], pos[2]);
    group.rotation.set(rot[0], rot[1], rot[2]);
    rigSwayGroup.add(group);

    // Pre-allocated per-archetype holographic emitter pedestals & beveled crystal/obsidian/brass frames
    const frames = {
      draenei: new THREE.Group(),
      naaru: new THREE.Group(),
      legion: new THREE.Group(),
      gunship: new THREE.Group(),
    };

    const hw = width3D * 0.5;
    const hh = height3D * 0.5;

    // A. Draenei Matrix Core Crystal Pane Frame + Faceted Crystal Emitter Pedestal + Light Cone
    {
      const f = frames.draenei;
      const m = archMats.draenei;
      // Slim beveled gold top/bottom rails & angled crystal corner bars (not bulky grey box!)
      addBox(f, width3D + 0.026, 0.012, 0.016, m.gold, [0, hh + 0.009, -0.006]);
      addBox(f, width3D + 0.034, 0.016, 0.022, m.gold, [0, -hh - 0.010, -0.008]);
      for (const s of [-1, 1]) {
        addBox(f, 0.010, height3D + 0.012, 0.014, m.crystal, [s * (hw + 0.008), 0, -0.006]);
        const corner = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 0), m.gold);
        corner.position.set(s * (hw + 0.012), hh + 0.008, -0.003);
        f.add(corner);
      }
      // Faceted hexagonal crystal holo-emitter pedestal + crisp recessed upward light fan (never clips screen)
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.024, 6), m.gold);
      ped.position.set(0, -hh - 0.028, -0.012);
      f.add(ped);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(width3D * 0.40, 0.036, 6, 1, true), m.holoCone);
      cone.rotation.x = Math.PI;
      cone.scale.set(1, 1, 0.06);
      cone.position.set(0, -hh - 0.013, -0.016);
      f.add(cone);
    }

    // B. Naaru Translucent Crystalline Prism Frame + Carved Amethyst Rune Pedestal
    {
      const f = frames.naaru;
      const m = archMats.naaru;
      addBox(f, width3D + 0.020, 0.010, 0.014, m.pearl, [0, hh + 0.008, -0.006]);
      addBox(f, width3D + 0.026, 0.014, 0.018, m.pearl, [0, -hh - 0.009, -0.008]);
      for (const s of [-1, 1]) {
        addBox(f, 0.010, height3D + 0.008, 0.012, m.crystal, [s * (hw + 0.008), 0, -0.006]);
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 0), m.crystal);
        gem.scale.set(0.7, 1.5, 0.7);
        gem.position.set(s * (hw + 0.012), 0, -0.002);
        f.add(gem);
      }
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.064, 0.022, 6), m.hull);
      ped.position.set(0, -hh - 0.026, -0.012);
      f.add(ped);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(width3D * 0.38, 0.036, 6, 1, true), m.holoCone);
      cone.rotation.x = Math.PI;
      cone.scale.set(1, 1, 0.06);
      cone.position.set(0, -hh - 0.013, -0.016);
      f.add(cone);
    }

    // C. Legion Horned Fel-Iron Display Frame + Emerald Rune Corner Brackets
    {
      const f = frames.legion;
      const m = archMats.legion;
      addBox(f, width3D + 0.032, 0.016, 0.022, m.iron, [0, hh + 0.011, -0.009]);
      addBox(f, width3D + 0.036, 0.020, 0.024, m.hull, [0, -hh - 0.012, -0.010]);
      for (const s of [-1, 1]) {
        addBox(f, 0.014, height3D + 0.020, 0.020, m.iron, [s * (hw + 0.010), 0, -0.009]);
        // Glowing emerald rune corner brackets & mini upper horn spikes
        addBox(f, 0.028, 0.008, 0.010, m.fel, [s * (hw - 0.004), hh + 0.010, 0.001]);
        addBox(f, 0.028, 0.008, 0.010, m.fel, [s * (hw - 0.004), -hh - 0.010, 0.001]);
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.044, 4), m.iron);
        horn.position.set(s * (hw + 0.016), hh + 0.024, -0.006);
        horn.rotation.z = -s * 0.45;
        f.add(horn);
      }
      const cone = new THREE.Mesh(new THREE.ConeGeometry(width3D * 0.38, 0.034, 4, 1, true), m.holoCone);
      cone.rotation.x = Math.PI;
      cone.scale.set(1, 1, 0.06);
      cone.position.set(0, -hh - 0.014, -0.016);
      f.add(cone);
    }

    // D. Gunship Riveted Steel & Bolted Brass Armored Console Bezel
    {
      const f = frames.gunship;
      const m = archMats.gunship;
      addBox(f, width3D + 0.038, height3D + 0.038, 0.024, m.steel, [0, 0, -0.015]);
      addBox(f, width3D + 0.046, 0.016, 0.016, m.brass, [0, hh + 0.014, -0.006]);
      addBox(f, width3D + 0.046, 0.016, 0.016, m.brass, [0, -hh - 0.014, -0.006]);
      for (const sx of [-1, 1]) {
        addBox(f, 0.016, height3D + 0.024, 0.016, m.brass, [sx * (hw + 0.014), 0, -0.006]);
        for (const sy of [-1, 1]) {
          const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 6), m.steel);
          bolt.rotation.x = Math.PI / 2;
          bolt.position.set(sx * (hw + 0.014), sy * (hh + 0.014), 0.004);
          f.add(bolt);
        }
      }
      addBox(f, width3D * 0.35, 0.007, 0.008, m.indicator, [0, -hh - 0.014, 0.004]);
    }

    for (const [archKey, grp] of Object.entries(frames)) {
      grp.visible = archKey === canopyArchetype;
      group.add(grp);
    }
    mfdArchFrames.push(frames);

    // Translucent crisp holographic screen pane
    const screenMat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0.94,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(width3D, height3D), screenMat);
    group.add(screen);

    return { canvas, ctx, texture, group, screenMat };
  }

  // Exact battle-tested positions clear of bottom DOM HUD bar & center scan prompt
  const centerMFD = createMFD(0.43, 0.28, 896, 584, [0, -0.315, -0.90], [-0.22, 0, 0]);
  const leftMFD = createMFD(0.36, 0.25, 720, 520, [-0.415, -0.305, -0.84], [-0.20, 0.34, 0.04]);
  const rightMFD = createMFD(0.36, 0.25, 720, 520, [0.415, -0.305, -0.84], [-0.20, -0.34, -0.04]);

  let mfdTimer = 0;
  let radarSweep = 0;

  function applyLowHullGlitch(ctx, w, h, hullPct) {
    if (hullPct >= 0.30) return;
    const severity = (0.30 - hullPct) / 0.30;
    // Subtle horizontal scanline interference ONLY below 30% hull!
    ctx.save();
    ctx.fillStyle = `rgba(255, 72, 72, ${0.06 + severity * 0.08})`;
    const bandCount = 3 + Math.floor(severity * 4);
    for (let i = 0; i < bandCount; i++) {
      const y = ((elapsed * (140 + i * 75) + i * 137) % h);
      ctx.fillRect(0, y, w, 4 + (i % 3) * 3);
    }
    ctx.restore();
  }

  function formatShortTargetName(target) {
    if (!target) return 'HOSTILE';
    const type = String(target.type || '').toLowerCase();
    if (type === 'battleship') return 'LEGION CRUISER';
    if (type === 'corvette') return 'LEGION CORVETTE';
    if (type === 'fighter') return 'LEGION FIGHTER';
    return String(target.name || 'HOSTILE').toUpperCase().slice(0, 18);
  }

  function formatMfdDist(m) {
    if (m == null) return '---';
    if (m < 1000) return `${Math.round(m)} M`;
    const au = m / 12000;
    return au >= 10 ? `${au.toFixed(1)} AU` : `${Math.max(0.01, au).toFixed(2)} AU`;
  }

  function drawCenterRadar(state) {
    if (!centerMFD.ctx || !centerMFD.canvas) return;
    const { ctx, canvas } = centerMFD;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w * 0.5;
    const cy = h * 0.54;
    const rx = w * 0.41;
    const ry = h * 0.32;

    ctx.fillStyle = theme.mfdBg;
    ctx.fillRect(0, 0, w, h);

    // Subtle holographic radial glow
    const bg = ctx.createRadialGradient(cx, cy, 16, cx, cy, rx * 1.15);
    bg.addColorStop(0, theme.accentSoft);
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle holographic border brackets
    ctx.strokeStyle = theme.accentSoft;
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Header bar
    ctx.fillStyle = theme.accentHex;
    ctx.font = 'bold 24px "DM Sans", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TACTICAL HOLO-RADAR', 24, 38);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#d8e4f8';
    ctx.fillText(String(state.systemName || 'GREAT DARK').toUpperCase().slice(0, 18), w - 24, 38);

    // Concentric tilted perspective range rings
    ctx.save();
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, (rx * i) / 3, (ry * i) / 3, 0, 0, Math.PI * 2);
      ctx.strokeStyle = i === 3 ? theme.accentHex : 'rgba(180, 210, 255, 0.26)';
      ctx.lineWidth = i === 3 ? 3 : 2;
      ctx.stroke();
    }

    // Crosshairs & forward FOV cone
    ctx.strokeStyle = 'rgba(180, 210, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - rx, cy);
    ctx.lineTo(cx + rx, cy);
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx, cy + ry);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - rx * 0.44, cy - ry * 0.9);
    ctx.lineTo(cx + rx * 0.44, cy - ry * 0.9);
    ctx.closePath();
    ctx.fillStyle = theme.accentSoft;
    ctx.fill();

    // Sweeping scanner spoke
    const sx = cx + Math.cos(radarSweep) * rx;
    const sy = cy + Math.sin(radarSweep) * ry;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(sx, sy);
    ctx.strokeStyle = theme.accentHex;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Plot 3D-projected radar contacts relative to player ship orientation
    const shipPos = state.shipPosition;
    const shipQuat = state.shipQuaternion;
    const radarRange = 1200;

    if (shipPos && shipQuat) {
      invShipQuat.copy(shipQuat).invert();

      const plotContact = (worldPos, color, shape, size = 8, isTarget = false) => {
        tmpVec.copy(worldPos).sub(shipPos).applyQuaternion(invShipQuat);
        const nx = Math.max(-1, Math.min(1, tmpVec.x / radarRange));
        const nz = Math.max(-1, Math.min(1, tmpVec.z / radarRange));
        const ny = Math.max(-1, Math.min(1, tmpVec.y / (radarRange * 0.65)));
        const r2 = nx * nx + nz * nz;
        const clampR = r2 > 0.94 ? Math.sqrt(0.94 / r2) : 1;
        const px = cx + nx * clampR * rx;
        const baseY = cy + nz * clampR * ry;
        const elev = ny * 68;
        const py = baseY - elev;

        // Elevation stalk (Elite Dangerous style)
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(px, baseY);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, baseY, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        if (isTarget) {
          ctx.strokeStyle = '#fff5b8';
          ctx.lineWidth = 3.2;
          ctx.strokeRect(px - size - 6, py - size - 6, (size + 6) * 2, (size + 6) * 2);
        }

        ctx.fillStyle = color;
        if (shape === 'planet') {
          ctx.beginPath();
          ctx.arc(px, py, size, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (shape === 'capital') {
          ctx.beginPath();
          ctx.moveTo(px, py - size * 1.4);
          ctx.lineTo(px + size * 1.3, py);
          ctx.lineTo(px, py + size * 1.4);
          ctx.lineTo(px - size * 1.3, py);
          ctx.closePath();
          ctx.fill();
        } else if (shape === 'wingman') {
          // Friendly Allied Wingman gold/cyan chevron!
          ctx.beginPath();
          ctx.moveTo(px, py - size * 1.35);
          ctx.lineTo(px + size * 1.1, py + size * 0.95);
          ctx.lineTo(px, py + size * 0.35);
          ctx.lineTo(px - size * 1.1, py + size * 0.95);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else if (shape === 'beacon') {
          ctx.beginPath();
          ctx.moveTo(px, py - size * 1.2);
          ctx.lineTo(px + size, py + size);
          ctx.lineTo(px - size, py + size);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(px - size * 0.75, py - size * 0.75, size * 1.5, size * 1.5);
        }
      };

      if (Array.isArray(state.planets)) {
        for (const p of state.planets) {
          if (!p?.position) continue;
          tmpVec.copy(p.position).sub(shipPos).multiplyScalar(0.15).add(shipPos);
          plotContact(tmpVec, p.color || '#68b8ff', 'planet', 9, false);
        }
      }
      if (state.missionBeacon) {
        plotContact(state.missionBeacon, '#ffe156', 'beacon', 9, false);
      }
      // Plot friendly Allied Wingmen blips (gold/cyan chevrons!)
      const wingmenList = state.wingmen || state.allies || state.hudTelemetry?.wingmen;
      if (Array.isArray(wingmenList)) {
        for (const ally of wingmenList) {
          if (ally?.alive === false) continue;
          const pos = ally?.position || ally?.worldPos;
          if (!pos) continue;
          plotContact(pos, ally.color || '#6ce8ff', 'wingman', 9, false);
        }
      }
      if (Array.isArray(state.enemies)) {
        for (const enemy of state.enemies) {
          if (!enemy?.alive || !enemy.position) continue;
          const isCap = enemy.type === 'battleship' || enemy.isBoss;
          const isLocked = state.target && state.target.id === enemy.id;
          plotContact(
            enemy.position,
            isCap ? '#ff3b57' : '#ff6b4a',
            isCap ? 'capital' : 'fighter',
            isCap ? 11 : 7,
            isLocked,
          );
        }
      }
    }

    // Center player ship chevron
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 16);
    ctx.lineTo(cx + 12, cy + 10);
    ctx.lineTo(cx, cy + 4);
    ctx.lineTo(cx - 12, cy + 10);
    ctx.closePath();
    ctx.fill();

    // Footer status
    ctx.fillStyle = 'rgba(220, 236, 255, 0.88)';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'left';
    const hostiles = state.enemies ? state.enemies.filter((e) => e.alive).length : 0;
    const allies = Array.isArray(state.wingmen || state.allies)
      ? (state.wingmen || state.allies).filter((a) => a?.alive !== false).length
      : 0;
    ctx.fillText(allies > 0 ? `HST ${hostiles} · ALLY ${allies}` : `HOSTILES: ${hostiles}`, 24, h - 20);
    ctx.textAlign = 'right';
    ctx.fillText(`SPD ${Math.round(state.speed || 0)} M/S`, w - 24, h - 20);
    ctx.restore();

    applyLowHullGlitch(ctx, w, h, state.hullPct ?? 1);
    centerMFD.texture.needsUpdate = true;
  }

  function resolveBossPhase(boss) {
    if (boss.phaseLabel) return String(boss.phaseLabel).toUpperCase().slice(0, 24);
    const p = boss.phase;
    if (typeof p === 'string' && p.trim()) return p.toUpperCase().slice(0, 24);
    const num = Number(p) || 1;
    if (num >= 3) return 'PHASE 3: MELTDOWN';
    if (num === 2) return 'PHASE 2: CORE EXPOSED';
    return 'PHASE 1: SHIELDS';
  }

  function drawLeftShipMFD(data) {
    if (!leftMFD.ctx || !leftMFD.canvas) return;
    const { ctx, canvas } = leftMFD;
    const w = canvas.width;
    const h = canvas.height;
    const shieldPct = Math.max(0, Math.min(1, data.shieldPct ?? 1));
    const hullPct = Math.max(0, Math.min(1, data.hullPct ?? 1));

    ctx.fillStyle = theme.mfdBg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = theme.accentSoft;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Top Header OR Proximity / Solar Heat Warning Strip
    const prox = data.proximityWarning;
    if (prox && prox.active) {
      const proxType = String(prox.type || prox.kind || '').toLowerCase();
      const rawMsg = prox.message || prox.label || '';
      const isSolar = proxType.includes('solar') || proxType.includes('heat') || Boolean(prox.solarHeat) || String(rawMsg).toUpperCase().includes('SOLAR');
      const isCritical = isSolar || prox.severity === 'critical' || Boolean(prox.critical);
      let warnText = '';
      if (rawMsg) {
        warnText = String(rawMsg).toUpperCase().slice(0, 26);
      } else if (isSolar) {
        warnText = 'SOLAR HEAT';
      } else {
        const bodyLabel = String(prox.bodyName || prox.name || 'PROXIMITY').toUpperCase().slice(0, 14);
        warnText = `PULL UP · ${bodyLabel}`;
      }
      const pulse = 0.84 + 0.16 * Math.sin(radarSweep * 4);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = isCritical ? 'rgba(218, 42, 52, 0.90)' : 'rgba(218, 132, 22, 0.90)';
      ctx.fillRect(16, 14, w - 32, 42);
      ctx.strokeStyle = isCritical ? '#ff8a92' : '#ffe082';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(16, 14, w - 32, 42);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px "DM Sans", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`▲  ${warnText}  ▲`, w * 0.5, 43);
      ctx.restore();
    } else {
      ctx.fillStyle = theme.accentHex;
      ctx.font = 'bold 24px "DM Sans", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('VESSEL INTEGRITY', 26, 44);
    }

    // Holographic wireframe ship silhouette + Shield & Hull arc meters
    const cx = w * 0.31;
    const cy = h * 0.54;

    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(85, 190, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(cx, cy, 116, -Math.PI * 0.75, Math.PI * 0.75);
    ctx.stroke();

    ctx.strokeStyle = shieldPct < 0.25 ? '#ff5566' : '#58d2ff';
    ctx.beginPath();
    ctx.arc(cx, cy, 116, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.5 * shieldPct);
    ctx.stroke();

    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(255, 210, 110, 0.15)';
    ctx.beginPath();
    ctx.arc(cx, cy, 92, -Math.PI * 0.75, Math.PI * 0.75);
    ctx.stroke();

    ctx.strokeStyle = hullPct < 0.35 ? '#ff4444' : theme.accentHex;
    ctx.beginPath();
    ctx.arc(cx, cy, 92, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.5 * hullPct);
    ctx.stroke();

    // Faction-distinct wireframe ship silhouette
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = theme.accentHex;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    if (canopyArchetype === 'legion') {
      // Twin-pronged horned Legion dreadnought silhouette
      ctx.moveTo(-26, -64);
      ctx.lineTo(-10, -24);
      ctx.lineTo(10, -24);
      ctx.lineTo(26, -64);
      ctx.lineTo(54, 18);
      ctx.lineTo(24, 54);
      ctx.lineTo(0, 34);
      ctx.lineTo(-24, 54);
      ctx.lineTo(-54, 18);
      ctx.closePath();
    } else if (canopyArchetype === 'gunship') {
      // Broadside armored sky-gunship hull silhouette
      ctx.moveTo(0, -64);
      ctx.lineTo(32, -26);
      ctx.lineTo(42, 34);
      ctx.lineTo(20, 56);
      ctx.lineTo(-20, 56);
      ctx.lineTo(-42, 34);
      ctx.lineTo(-32, -26);
      ctx.closePath();
    } else if (canopyArchetype === 'naaru') {
      // Crystalline Naaru diamond ark silhouette
      ctx.moveTo(0, -68);
      ctx.lineTo(56, 0);
      ctx.lineTo(0, 62);
      ctx.lineTo(-56, 0);
      ctx.closePath();
    } else {
      // Lightforged Vindicaar cathedral cruiser silhouette
      ctx.moveTo(0, -64);
      ctx.lineTo(24, -12);
      ctx.lineTo(60, 30);
      ctx.lineTo(26, 26);
      ctx.lineTo(17, 52);
      ctx.lineTo(0, 38);
      ctx.lineTo(-17, 52);
      ctx.lineTo(-26, 26);
      ctx.lineTo(-60, 30);
      ctx.lineTo(-24, -12);
      ctx.closePath();
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(0, 38);
    ctx.moveTo(-26, -8);
    ctx.lineTo(26, -8);
    ctx.stroke();
    ctx.restore();

    // Right column: Shield/Hull Readouts + Interactive 8-Pip Power Triangle (WEP / ENG / SHD)
    const rx = 408;
    const colW = 276;
    ctx.textAlign = 'left';
    ctx.font = 'bold 23px monospace';
    ctx.fillStyle = '#7adfff';
    ctx.fillText(`SHD  ${Math.round(shieldPct * 100)}%`, rx, 102);
    ctx.fillStyle = theme.accentHex;
    ctx.fillText(`HULL ${Math.round(hullPct * 100)}%`, rx, 136);

    ctx.strokeStyle = 'rgba(180, 210, 255, 0.20)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx, 154);
    ctx.lineTo(rx + colW, 154);
    ctx.stroke();

    const powerState = data.powerState || null;
    const activePowerMode = String(powerState?.mode || 'balanced').toLowerCase();
    const rawPips = powerState?.pips || null;
    const pipCounts = rawPips
      ? {
          wep: Math.max(0, Math.min(8, Math.round(rawPips.wep ?? 4))),
          eng: Math.max(0, Math.min(8, Math.round(rawPips.eng ?? 4))),
          shd: Math.max(0, Math.min(8, Math.round(rawPips.shd ?? 4))),
        }
      : {
          wep: data.firing ? 6 : 4,
          eng: data.boosting ? 7 : Math.max(2, Math.min(6, Math.round(3 + (data.throttle || 0) * 3))),
          shd: Math.max(2, Math.min(6, Math.round(2 + shieldPct * 4))),
        };

    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = 'rgba(210, 228, 252, 0.78)';
    ctx.textAlign = 'left';
    ctx.fillText('POWER DIST', rx, 182);
    ctx.textAlign = 'right';
    ctx.fillStyle = activePowerMode === 'balanced' ? theme.accentHex : '#ffffff';
    ctx.fillText(activePowerMode.toUpperCase(), rx + colW, 182);
    ctx.textAlign = 'left';

    const channels = [
      { key: 'wep', label: 'WEP', pips: pipCounts.wep, color: '#ff8e47', soft: 'rgba(255, 142, 71, 0.16)' },
      { key: 'eng', label: 'ENG', pips: pipCounts.eng, color: theme.accentHex, soft: theme.accentSoft },
      { key: 'shd', label: 'SHD', pips: pipCounts.shd, color: '#58d2ff', soft: 'rgba(88, 210, 255, 0.16)' },
    ];

    const pipCountMax = 8;
    const pipGap = 6;
    const pipW = Math.floor((colW - pipGap * (pipCountMax - 1)) / pipCountMax);

    channels.forEach((ch, idx) => {
      const rowTop = 198 + idx * 72;
      const isFocused = activePowerMode === ch.key;

      if (isFocused) {
        const bx = rx - 10;
        const bw = colW + 20;
        const bh = 60;
        ctx.fillStyle = ch.soft;
        ctx.fillRect(bx, rowTop, bw, bh);
        ctx.strokeStyle = ch.color;
        ctx.lineWidth = 3;
        const corner = 12;
        ctx.beginPath();
        ctx.moveTo(bx + corner, rowTop);
        ctx.lineTo(bx, rowTop);
        ctx.lineTo(bx, rowTop + bh);
        ctx.lineTo(bx + corner, rowTop + bh);
        ctx.moveTo(bx + bw - corner, rowTop);
        ctx.lineTo(bx + bw, rowTop);
        ctx.lineTo(bx + bw, rowTop + bh);
        ctx.lineTo(bx + bw - corner, rowTop + bh);
        ctx.stroke();
      }

      ctx.font = 'bold 19px monospace';
      ctx.fillStyle = isFocused ? '#ffffff' : '#d4e2fa';
      ctx.textAlign = 'left';
      ctx.fillText(isFocused ? `▸ ${ch.label}` : ch.label, rx, rowTop + 22);
      ctx.textAlign = 'right';
      ctx.fillStyle = isFocused ? ch.color : 'rgba(205, 222, 248, 0.78)';
      ctx.fillText(`${ch.pips}/8`, rx + colW, rowTop + 22);
      ctx.textAlign = 'left';

      const barY = rowTop + 32;
      for (let i = 0; i < pipCountMax; i++) {
        const px = rx + i * (pipW + pipGap);
        if (i < ch.pips) {
          ctx.fillStyle = ch.color;
          ctx.fillRect(px, barY, pipW, 18);
          if (isFocused) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.fillRect(px, barY, pipW, 4);
          }
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.fillRect(px, barY, pipW, 18);
          ctx.strokeStyle = 'rgba(200, 220, 255, 0.16)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, barY + 0.5, pipW - 1, 17);
        }
      }
    });

    // Bottom footer
    ctx.fillStyle = 'rgba(220, 236, 255, 0.85)';
    ctx.font = 'bold 19px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(String(data.shipName || 'STARSHIP').toUpperCase().slice(0, 18), 26, h - 22);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(200, 224, 255, 0.68)';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('[1/2/3/4] PWR', w - 26, h - 22);
    ctx.textAlign = 'left';

    applyLowHullGlitch(ctx, w, h, hullPct);
    leftMFD.texture.needsUpdate = true;
  }

  function drawRightTargetMFD(data) {
    if (!rightMFD.ctx || !rightMFD.canvas) return;
    const { ctx, canvas } = rightMFD;
    const w = canvas.width;
    const h = canvas.height;
    const rightEdge = w - 42;
    const barW = w - 68;

    ctx.fillStyle = theme.mfdBg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = theme.accentSoft;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    const boss = data.boss && data.boss.alive !== false ? data.boss : null;

    if (boss) {
      ctx.fillStyle = '#ff6b6b';
      ctx.font = 'bold 22px "DM Sans", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('CAPITAL BOSS', 26, 38);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffe17a';
      ctx.font = 'bold 19px monospace';
      const bossDist = boss.distance ?? boss.dist;
      const bossDistText = bossDist != null ? formatMfdDist(bossDist) : 'DREADNOUGHT';
      ctx.fillText(bossDistText, rightEdge, 38);
      ctx.textAlign = 'left';

      const bShd = Number.isFinite(boss.shieldPct)
        ? Math.max(0, Math.min(1, boss.shieldPct))
        : (boss.maxShield > 0 ? Math.max(0, Math.min(1, (boss.shield ?? 0) / boss.maxShield)) : 0);
      const bHull = Number.isFinite(boss.hullPct)
        ? Math.max(0, Math.min(1, boss.hullPct))
        : Number.isFinite(boss.hpPct)
          ? Math.max(0, Math.min(1, boss.hpPct))
          : (boss.maxHp > 0 ? Math.max(0, Math.min(1, (boss.hp ?? 0) / boss.maxHp)) : 0);

      ctx.fillStyle = '#ffd580';
      ctx.font = 'bold 22px "DM Sans", sans-serif';
      ctx.fillText(String(boss.name || 'LEGION DREADNOUGHT').toUpperCase().slice(0, 22), 26, 70);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ff7b82';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(`${Math.round(bHull * 100)}%`, rightEdge, 70);
      ctx.textAlign = 'left';

      const phaseText = resolveBossPhase(boss);
      const phaseNum = Number(boss.phase) || (phaseText.includes('3') || phaseText.includes('MELT') ? 3 : phaseText.includes('2') || phaseText.includes('CORE') ? 2 : 1);
      ctx.fillStyle = phaseNum >= 3 ? '#ff5263' : phaseNum === 2 ? '#ffbe55' : '#6ce2ff';
      ctx.font = 'bold 17px monospace';
      ctx.fillText(phaseText, 26, 95);

      // Boss Shield & Hull bars
      ctx.fillStyle = 'rgba(90, 200, 255, 0.16)';
      ctx.fillRect(26, 106, barW, 13);
      ctx.fillStyle = '#58d2ff';
      ctx.fillRect(26, 106, barW * bShd, 13);

      ctx.fillStyle = 'rgba(255, 85, 85, 0.18)';
      ctx.fillRect(26, 125, barW, 16);
      ctx.fillStyle = '#ff4f5e';
      ctx.fillRect(26, 125, barW * bHull, 16);

      // 3 Crisp Non-Clipped 2-Line Sub-System Tiles
      const rawSubs = boss.subsystems || boss.subSystems || boss.systems;
      const defaultSubs = [
        { name: 'Port Shield Generator', hpPct: bShd, alive: bShd > 0.01 },
        { name: 'Fel Artillery Battery', hpPct: bHull, alive: bHull > 0.01 },
        { name: 'Fel Core Conduit', hpPct: bHull, alive: bHull > 0.01 },
      ];
      const subs = Array.isArray(rawSubs) && rawSubs.length > 0 ? rawSubs.slice(0, 3) : defaultSubs;
      while (subs.length < 3) {
        subs.push({ name: `SUB-${subs.length + 1}`, hpPct: 0, alive: false });
      }

      const subGap = 12;
      const colW = Math.floor((barW - subGap * 2) / 3);
      const subY = 152;
      const subH = 78;

      subs.forEach((sub, idx) => {
        const sx = 26 + idx * (colW + subGap);
        const subPct = Number.isFinite(sub?.hpPct)
          ? Math.max(0, Math.min(1, sub.hpPct))
          : (sub?.maxHp > 0 ? Math.max(0, Math.min(1, (sub.hp ?? 0) / sub.maxHp)) : (sub?.alive === false || sub?.destroyed ? 0 : 1));
        const online = sub?.alive !== false && !sub?.destroyed && subPct > 0.001;

        ctx.fillStyle = online ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 50, 65, 0.09)';
        ctx.fillRect(sx, subY, colW, subH);
        ctx.strokeStyle = online ? 'rgba(180, 210, 255, 0.26)' : 'rgba(255, 75, 90, 0.36)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx, subY, colW, subH);

        // Live status dot
        const dotColor = !online ? '#525866' : subPct > 0.5 ? '#42e878' : subPct > 0.2 ? '#ffbe44' : '#ff4b5c';
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(sx + 15, subY + 20, 5.5, 0, Math.PI * 2);
        ctx.fill();

        // Clean 2-line subsystem title (zero mid-word clipping!)
        const [line1, line2] = formatSubsystemLines(sub, idx);
        ctx.fillStyle = online ? '#eaf2ff' : 'rgba(255, 135, 145, 0.74)';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(line1, sx + 26, subY + 24);
        if (line2) {
          ctx.fillStyle = online ? 'rgba(195, 218, 250, 0.88)' : 'rgba(255, 120, 130, 0.65)';
          ctx.font = 'bold 13px monospace';
          ctx.fillText(line2, sx + 12, subY + 42);
        }

        // Mini integrity bar
        const mbX = sx + 12;
        const mbY = subY + 54;
        const mbW = colW - 24;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.fillRect(mbX, mbY, mbW, 12);
        if (online) {
          ctx.fillStyle = dotColor;
          ctx.fillRect(mbX, mbY, mbW * subPct, 12);
        } else {
          ctx.fillStyle = 'rgba(255, 110, 120, 0.82)';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('OFFLINE', sx + colW * 0.5, mbY + 10);
          ctx.textAlign = 'left';
        }
      });
    } else {
      ctx.fillStyle = theme.accentHex;
      ctx.font = 'bold 24px "DM Sans", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('TARGET & WEAPONS', 26, 44);

      const target = data.target;
      if (target && target.alive) {
        ctx.fillStyle = '#ff6b6b';
        ctx.font = 'bold 26px "DM Sans", sans-serif';
        ctx.fillText(formatShortTargetName(target), 26, 92);

        ctx.fillStyle = '#c8d6ee';
        ctx.font = 'bold 21px monospace';
        const dist = formatMfdDist(data.targetDistance);
        ctx.fillText(`LOCK: ${String(target.type || 'FIGHTER').toUpperCase()}`, 26, 130);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffe17a';
        ctx.fillText(dist, rightEdge, 130);
        ctx.textAlign = 'left';

        const tShd = target.maxShield > 0 ? Math.max(0, target.shield / target.maxShield) : 0;
        const tHull = target.maxHp > 0 ? Math.max(0, target.hp / target.maxHp) : 0;

        ctx.fillStyle = 'rgba(90, 200, 255, 0.16)';
        ctx.fillRect(26, 152, barW, 20);
        ctx.fillStyle = '#58d2ff';
        ctx.fillRect(26, 152, barW * tShd, 20);

        ctx.fillStyle = 'rgba(255, 85, 85, 0.18)';
        ctx.fillRect(26, 184, barW, 24);
        ctx.fillStyle = '#ff4f5e';
        ctx.fillRect(26, 184, barW * tHull, 24);
      } else {
        ctx.fillStyle = 'rgba(200, 218, 245, 0.72)';
        ctx.font = 'bold 24px monospace';
        ctx.fillText('NO HOSTILE LOCK [T]', 26, 124);
        ctx.fillStyle = 'rgba(180, 200, 235, 0.45)';
        ctx.font = '20px monospace';
        ctx.fillText('SCANNING SECTOR...', 26, 166);
      }
    }

    // Divider
    ctx.strokeStyle = 'rgba(180, 210, 255, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 242);
    ctx.lineTo(rightEdge, 242);
    ctx.stroke();

    // Throttle, Boost & Weapon Heat Gauges
    const gauges = [
      { label: 'THROTTLE', val: data.throttle ?? 0.3, color: theme.accentHex },
      { label: 'BOOST CAP', val: data.boostEnergy ?? 1, color: '#5be2ff' },
      { label: 'WPN HEAT', val: data.weaponHeat ?? 0, color: (data.weaponHeat || 0) > 0.78 ? '#ff4444' : '#ffad4d' },
    ];
    gauges.forEach((g, idx) => {
      const y = 280 + idx * 62;
      ctx.fillStyle = '#d4e2fa';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(g.label, 26, y);
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(Math.max(0, Math.min(1, g.val)) * 100)}%`, rightEdge, y);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(26, y + 10, barW, 16);
      ctx.fillStyle = g.color;
      ctx.fillRect(26, y + 10, barW * Math.max(0, Math.min(1, g.val)), 16);
    });

    applyLowHullGlitch(ctx, w, h, data.hullPct ?? 1);
    rightMFD.texture.needsUpdate = true;
  }

  function syncArchetypeVisibility() {
    for (const [key, grp] of Object.entries(bridgeRigs)) {
      grp.visible = key === canopyArchetype;
    }
    for (const frameSet of mfdArchFrames) {
      for (const [key, grp] of Object.entries(frameSet)) {
        grp.visible = key === canopyArchetype;
      }
    }
    for (const [key, grp] of Object.entries(talismanVariants)) {
      grp.visible = key === theme.talisman;
    }
  }

  function setShipTheme(ship) {
    const input = ship || 'lightforged';
    shipFaction = typeof input === 'object' ? (input.faction || input.id || 'lightforged') : String(input);
    canopyArchetype = resolveArchetype(input);
    theme = resolveTheme(input);

    // Sync shared accents, canopy shader tints & interior lighting
    trimMat.color.setHex(theme.trimColor);
    trimMat.emissive.setHex(theme.trimEmissive);
    ambientDashLight.color.setHex(theme.glowColor);
    canopyGlassMat.uniforms.uShieldColor.value.setHex(theme.shieldColor);
    canopyGlassMat.uniforms.uGlassTint.value.setHex(theme.glassTint);

    // Alliance vs Horde Gunship accent tinting (Skybreaker cobalt-gold vs Orgrim's Hammer crimson-iron)
    if (canopyArchetype === 'gunship') {
      const variant = theme.gunshipVariant === 'alliance' ? 'alliance' : 'horde';
      const indColor = theme.indicatorColor ?? 0xe85a3c;
      archMats.gunship.indicator.color.setHex(indColor);
      archMats.gunship.indicator.emissive.setHex(indColor);
      archMats.gunship.hull.emissive.setHex(theme.hullEmissive);
      archMats.gunship.brass.color.setHex(variant === 'alliance' ? 0xc09b52 : 0x9b7944);
      const gaugeTex = createAnalogGaugeTexture(THREE, variant);
      for (const faceMat of animRefs.gunship.gaugeFaces) {
        faceMat.map = gaugeTex;
        faceMat.needsUpdate = true;
      }
      for (const pipMat of animRefs.gunship.telegraphPips) {
        pipMat.emissive.setHex(indColor);
      }
    }

    syncArchetypeVisibility();
    mfdTimer = 0.06;
    holoHudTimer = 0.05;
    return canopyArchetype;
  }

  function setShipStyle(ship) {
    return setShipTheme(ship);
  }

  function setFaction(faction) {
    return setShipTheme(faction || 'lightforged');
  }

  setShipTheme('lightforged');

  function setMode(nextMode) {
    mode = nextMode === 'first' ? 'first' : 'third';
    cockpitRoot.visible = hangarPreview || (!wasPhotoMode && mode === 'first');
    return mode;
  }

  function getMode() {
    return mode;
  }

  function setHangarPreview(active) {
    hangarPreview = Boolean(active);
    cockpitRoot.visible = hangarPreview || (!wasPhotoMode && mode === 'first');
    if (hangarPreview) {
      mfdTimer = 0.06;
      holoHudTimer = 0.05;
    }
    return hangarPreview;
  }

  function getCockpitRoot() {
    return cockpitRoot;
  }

  function addTrauma(amount) {
    trauma = Math.min(1.0, trauma + amount);
  }

  function triggerWeaponFire(strength = 0.035) {
    recoilZ = Math.min(0.08, recoilZ + strength);
    weaponFlash = Math.min(1.0, weaponFlash + 0.65);
    talismanVelX += strength * 12;

    // Alternating snappy physical barrel recoil & muzzle flash outside the canopy!
    if (nextBarrelSide === 0) {
      barrelRecoilL = Math.min(0.18, barrelRecoilL + 0.13);
      barrelMuzzleL = 1.0;
    } else {
      barrelRecoilR = Math.min(0.18, barrelRecoilR + 0.13);
      barrelMuzzleR = 1.0;
    }
    nextBarrelSide = 1 - nextBarrelSide;
    if (canopyArchetype === 'gunship') {
      gunshipBarrelSpin += 1.45;
    }
  }

  function triggerRecoil(strength = 0.035) {
    triggerWeaponFire(strength);
  }

  function triggerDamage(intensity = 0.5, isShield = true) {
    const clamped = Math.max(0.1, Math.min(1.5, intensity));
    damageFlash = Math.min(1.0, damageFlash + clamped);
    evadeCalloutTimer = Math.max(evadeCalloutTimer, 1.35 * clamped);
    addTrauma(0.32 * clamped);
    talismanVelZ += (Math.random() - 0.5) * 14 * clamped;
    talismanVelX += (Math.random() - 0.5) * 10 * clamped;

    // Trigger curved canopy GLSL Hexagonal Shield Impact Ripple!
    if (isShield) {
      canopyGlassMat.uniforms.uHitTime.value = 0.0;
      canopyGlassMat.uniforms.uHitIntensity.value = Math.min(1.2, 0.55 + clamped * 0.65);
      canopyGlassMat.uniforms.uHitOrigin.value.set(
        0.22 + Math.random() * 0.56,
        0.25 + Math.random() * 0.50,
      );
    } else {
      // Direct hull impact sparks & stronger camera jolt
      canopyGlassMat.uniforms.uHitTime.value = 0.0;
      canopyGlassMat.uniforms.uHitIntensity.value = Math.min(0.55, clamped * 0.45);
      canopyGlassMat.uniforms.uHitOrigin.value.set(
        Math.random() > 0.5 ? 0.14 : 0.86,
        0.22 + Math.random() * 0.56,
      );
      randomizeArc(arcSparkLeft, 0.18);
      randomizeArc(arcSparkRight, 0.16);
    }
  }

  function triggerDamageFlash(intensity = 0.85, isShield) {
    const inferredShield = typeof isShield === 'boolean'
      ? isShield
      : (lastShieldPct > 0.02 && intensity < 0.95);
    triggerDamage(intensity, inferredShield);
  }

  function triggerExplosionFlash(colorHex = 0x62ff88, intensity = 1.0) {
    explosionFlashColor.setHex(colorHex);
    explosionFlash = Math.min(1.4, Math.max(explosionFlash, intensity));
  }

  function handleOrbitPointer(dx, dy, active) {
    orbitActive = Boolean(active);
    if (orbitActive) {
      orbitHoldTimer = 2.8;
      if (mode === 'third') {
        orbitYaw -= dx * 0.0068;
        orbitPitch = THREE.MathUtils.clamp(orbitPitch + dy * 0.0055, -0.55, 0.95);
      } else {
        headYaw = THREE.MathUtils.clamp(headYaw - dx * 0.0045, -0.34, 0.34);
        headPitch = THREE.MathUtils.clamp(headPitch - dy * 0.0038, -0.22, 0.24);
      }
    }
  }

  function setOrbitInput(dx, dy, active) {
    handleOrbitPointer(dx, dy, active);
  }

  function handleOrbitZoom(deltaY) {
    if (mode === 'third') {
      orbitDistanceScale = THREE.MathUtils.clamp(orbitDistanceScale + deltaY * 0.0008, 0.62, 1.85);
    }
  }

  function setOrbitZoom(deltaY) {
    handleOrbitZoom(deltaY);
  }

  function setHeadLook(yaw = 0, pitch = 0) {
    headYaw = THREE.MathUtils.clamp(yaw, -0.38, 0.38);
    headPitch = THREE.MathUtils.clamp(pitch, -0.26, 0.28);
    orbitHoldTimer = 2.4;
  }

  function resetHeadLook() {
    headYaw = 0;
    headPitch = 0;
    orbitHoldTimer = 0;
  }

  function setShipRadius(r) {
    if (Number.isFinite(r) && r > 0.5) {
      shipRadius = THREE.MathUtils.clamp(r, 2.8, 12.0);
    }
  }

  function snapToShip(shipPos, shipQuat) {
    if (!shipPos || !shipQuat) return;
    tmpForward.set(0, 0, -1).applyQuaternion(shipQuat);
    tmpUp.set(0, 1, 0).applyQuaternion(shipQuat);
    const dist = shipRadius * 2.45;
    const height = shipRadius * 0.54;
    chasePos.copy(shipPos).addScaledVector(tmpForward, -dist).addScaledVector(tmpUp, height);
    chaseLook.copy(shipPos).addScaledVector(tmpForward, 32).addScaledVector(tmpUp, 0.7);
    camera.position.copy(chasePos);
    camera.up.copy(tmpUp);
    camera.lookAt(chaseLook);
  }

  function animateCockpitInterior(safeDt, state) {
    const pitchIn = state.pitchInput || 0;
    const yawIn = state.yawInput || 0;
    const rollIn = state.rollInput || 0;
    const throttle = state.throttle ?? 0.35;
    const boosting = Boolean(state.boosting);
    const firing = Boolean(state.firing);
    const shieldPct = Math.max(0, Math.min(1, state.shieldPct ?? 1));
    const hullPct = Math.max(0, Math.min(1, state.hullPct ?? 1));
    lastShieldPct = shieldPct;
    lastHullPct = hullPct;

    // Inertial cockpit G-force sway & recoil (gentle ambient breathing in hangar preview)
    const idleX = hangarPreview ? Math.sin(elapsed * 0.55) * 0.012 : 0;
    const idleY = hangarPreview ? Math.cos(elapsed * 0.72) * 0.008 : 0;
    const targetSwayX = -yawIn * 0.045 - rollIn * 0.032 + idleX;
    const targetSwayY = -pitchIn * 0.035 + idleY;
    const targetSwayZ = (boosting ? 0.048 : 0) + recoilZ;
    const kSway = 1 - Math.exp(-8.5 * safeDt);
    swayPos.x = THREE.MathUtils.lerp(swayPos.x, targetSwayX, kSway);
    swayPos.y = THREE.MathUtils.lerp(swayPos.y, targetSwayY, kSway);
    swayPos.z = THREE.MathUtils.lerp(swayPos.z, targetSwayZ, kSway);

    swayRot.x = THREE.MathUtils.lerp(swayRot.x, pitchIn * 0.042, kSway);
    swayRot.y = THREE.MathUtils.lerp(swayRot.y, -yawIn * 0.052 + (hangarPreview ? Math.sin(elapsed * 0.35) * 0.02 : 0), kSway);
    swayRot.z = THREE.MathUtils.lerp(swayRot.z, rollIn * 0.068, kSway);

    rigSwayGroup.position.copy(swayPos);
    rigSwayGroup.rotation.set(swayRot.x, swayRot.y, swayRot.z);

    // Snappy spring-damped exterior weapon barrel recoil & muzzle flash decay
    const kBarrel = 1 - Math.exp(-16 * safeDt);
    barrelRecoilL = THREE.MathUtils.lerp(barrelRecoilL, 0, kBarrel);
    barrelRecoilR = THREE.MathUtils.lerp(barrelRecoilR, 0, kBarrel);
    barrelMuzzleL = Math.max(0, barrelMuzzleL - safeDt * 13);
    barrelMuzzleR = Math.max(0, barrelMuzzleR - safeDt * 13);

    const activeRefs = animRefs[canopyArchetype];
    if (activeRefs?.barrels) {
      if (activeRefs.barrels[0]) activeRefs.barrels[0].position.z = -2.22 + barrelRecoilL;
      if (activeRefs.barrels[1]) activeRefs.barrels[1].position.z = -2.22 + barrelRecoilR;
      if (activeRefs.muzzles[0]) {
        activeRefs.muzzles[0].mat.opacity = barrelMuzzleL * 0.85;
        activeRefs.muzzles[0].mesh.scale.setScalar(0.75 + barrelMuzzleL * 0.6);
      }
      if (activeRefs.muzzles[1]) {
        activeRefs.muzzles[1].mat.opacity = barrelMuzzleR * 0.85;
        activeRefs.muzzles[1].mesh.scale.setScalar(0.75 + barrelMuzzleR * 0.6);
      }
    }

    // Per-archetype bespoke controls & signature interior bridge animations
    const kHotas = 1 - Math.exp(-15 * safeDt);
    const effThrottle = boosting ? 1.15 : throttle;
    const targetSliderZ = 0.082 - effThrottle * 0.160;

    if (canopyArchetype === 'draenei') {
      const r = animRefs.draenei;
      if (r.astrolabe) r.astrolabe.rotation.z = elapsed * 0.35;
      for (const p of r.pylons) {
        p.spire.position.y = 0.095 + Math.sin(elapsed * 2.2 + p.side) * 0.008;
        p.spire.rotation.y = elapsed * 0.65 * p.side;
        p.ring.rotation.z = elapsed * 0.9 * p.side;
        p.mat.emissiveIntensity = 0.24 + effThrottle * 0.11;
      }
      if (r.orbGimbal && r.orb) {
        r.orbGimbal.rotation.x = THREE.MathUtils.lerp(r.orbGimbal.rotation.x, -pitchIn * 0.48, kHotas);
        r.orbGimbal.rotation.z = THREE.MathUtils.lerp(r.orbGimbal.rotation.z, -(rollIn * 0.45 + yawIn * 0.32), kHotas);
        r.orb.rotation.y += safeDt * (1.2 + (firing ? 4.5 : 0));
        r.orb.position.y = Math.sin(elapsed * 3.1) * 0.005;
        r.orbCoreMat.emissiveIntensity = firing ? 0.55 : 0.30;
      }
      if (r.throttleShuttle) {
        r.throttleShuttle.position.z = THREE.MathUtils.lerp(r.throttleShuttle.position.z, targetSliderZ, kHotas);
      }
      r.throttleRings.forEach((mat, idx) => {
        const active = effThrottle >= (idx + 0.5) / r.throttleRings.length;
        mat.opacity = active ? (boosting ? 0.96 : 0.80) : 0.16;
      });
    } else if (canopyArchetype === 'naaru') {
      const r = animRefs.naaru;
      for (const n of r.floatingNodes) {
        n.mesh.position.y = n.baseY + Math.sin(elapsed * 1.8 + n.phase) * 0.014;
        n.mesh.rotation.y = elapsed * 0.7 + n.phase;
      }
      for (const ch of r.chimeGroups) {
        ch.outer.rotation.y = elapsed * 0.85 * ch.side;
        ch.inner.rotation.z = -elapsed * 1.25 * ch.side;
        ch.shard.position.y = Math.sin(elapsed * 2.6 + ch.side) * 0.008;
      }
      if (r.gyroOuter && r.gyroInner) {
        r.gyroOuter.rotation.x = THREE.MathUtils.lerp(r.gyroOuter.rotation.x, -pitchIn * 0.46, kHotas);
        r.gyroOuter.rotation.z = THREE.MathUtils.lerp(r.gyroOuter.rotation.z, -(rollIn * 0.44 + yawIn * 0.30), kHotas);
        r.gyroInner.rotation.y += safeDt * (1.4 + (firing ? 5.0 : 0));
        r.gyroCoreMat.emissiveIntensity = firing ? 0.54 : 0.30;
      }
      if (r.sliderShuttle) {
        r.sliderShuttle.position.z = THREE.MathUtils.lerp(r.sliderShuttle.position.z, targetSliderZ, kHotas);
      }
      r.sliderNodes.forEach((mat, idx) => {
        const active = effThrottle >= (idx + 0.5) / r.sliderNodes.length;
        mat.opacity = active ? (boosting ? 0.96 : 0.82) : 0.16;
      });
    } else if (canopyArchetype === 'legion') {
      const r = animRefs.legion;
      for (const ch of r.chains) {
        ch.pivot.rotation.z = talismanAngleZ * 0.55 + Math.sin(elapsed * 1.4 + ch.side) * 0.025;
        ch.pivot.rotation.x = talismanAngleX * 0.45;
      }
      for (const bc of r.brazierCores) {
        bc.mesh.rotation.y = elapsed * 0.9 * bc.side;
        bc.mat.emissiveIntensity = 0.25 + 0.09 * Math.sin(elapsed * 4.5 + bc.side);
      }
      for (const em of r.embers) {
        const cyc = (elapsed * 0.55 + em.phase) % 1.0;
        const ang = cyc * Math.PI * 3 + em.phase * 6.28;
        em.mesh.position.set(
          Math.cos(ang) * em.radius * (0.6 + cyc),
          0.08 + cyc * 0.14,
          Math.sin(ang) * em.radius * (0.6 + cyc),
        );
        em.mat.opacity = Math.sin(cyc * Math.PI) * 0.65;
      }
      if (r.warStickPivot) {
        r.warStickPivot.rotation.x = THREE.MathUtils.lerp(r.warStickPivot.rotation.x, -pitchIn * 0.40, kHotas);
        r.warStickPivot.rotation.z = THREE.MathUtils.lerp(r.warStickPivot.rotation.z, -(rollIn * 0.36 + yawIn * 0.26), kHotas);
        r.warStickGemMat.emissiveIntensity = firing ? 0.55 : 0.30;
      }
      if (r.furnaceSlider) {
        r.furnaceSlider.position.z = THREE.MathUtils.lerp(r.furnaceSlider.position.z, targetSliderZ, kHotas);
        r.furnaceSlider.rotation.x = THREE.MathUtils.lerp(r.furnaceSlider.rotation.x, -effThrottle * 0.20, kHotas);
      }
      r.furnacePips.forEach((mat, idx) => {
        const active = effThrottle >= (idx + 0.5) / r.furnacePips.length;
        mat.opacity = active ? (boosting ? 0.96 : 0.80) : 0.14;
      });
    } else if (canopyArchetype === 'gunship') {
      const r = animRefs.gunship;
      if (r.helmPivot && r.helmWheel) {
        r.helmPivot.rotation.x = THREE.MathUtils.lerp(r.helmPivot.rotation.x, -pitchIn * 0.32, kHotas);
        r.helmWheel.rotation.z = THREE.MathUtils.lerp(r.helmWheel.rotation.z, -(rollIn * 0.72 + yawIn * 0.48), kHotas);
      }
      if (r.telegraphLevers) {
        r.telegraphLevers.rotation.x = THREE.MathUtils.lerp(r.telegraphLevers.rotation.x, 0.55 - effThrottle * 1.15, kHotas);
      }
      r.telegraphPips.forEach((mat, idx) => {
        const active = effThrottle >= (idx + 0.5) / r.telegraphPips.length;
        mat.opacity = active ? (boosting ? 0.96 : 0.80) : 0.15;
      });
      // Live analog brass pressure gauge needles reacting to throttle & weapon heat!
      if (r.gaugeNeedles[0]) {
        const targetAngL = 2.1 - THREE.MathUtils.clamp(effThrottle, 0, 1.1) * 3.8;
        r.gaugeNeedles[0].rotation.z = THREE.MathUtils.lerp(r.gaugeNeedles[0].rotation.z, targetAngL, kHotas);
      }
      if (r.gaugeNeedles[1]) {
        const targetAngR = 2.1 - THREE.MathUtils.clamp(state.weaponHeat ?? (effThrottle * 0.65), 0, 1) * 3.8;
        r.gaugeNeedles[1].rotation.z = THREE.MathUtils.lerp(r.gaugeNeedles[1].rotation.z, targetAngR, kHotas);
      }
      // Subtle rotary cannon barrel spin on weapon fire
      for (const cl of r.rotaryClusters) {
        if (cl) cl.rotation.z = THREE.MathUtils.lerp(cl.rotation.z, gunshipBarrelSpin, kBarrel);
      }
    }

    // 3D Physics-Swinging Faction Talisman (cleanly restrained below compass)
    const accelZ = -yawIn * 2.8 - rollIn * 3.4;
    const accelX = pitchIn * 2.4 + (boosting ? 2.6 : 0);
    const stiffness = 28;
    const damping = 5.2;
    talismanVelZ += (accelZ - stiffness * talismanAngleZ - damping * talismanVelZ) * safeDt;
    talismanVelX += (accelX - stiffness * talismanAngleX - damping * talismanVelX) * safeDt;
    talismanAngleZ = THREE.MathUtils.clamp(talismanAngleZ + talismanVelZ * safeDt, -0.28, 0.28);
    talismanAngleX = THREE.MathUtils.clamp(talismanAngleX + talismanVelX * safeDt, -0.22, 0.24);
    talismanPendulum.rotation.z = talismanAngleZ;
    talismanPendulum.rotation.x = talismanAngleX;
    talismanSpin += safeDt * (1.1 + (boosting ? 1.8 : 0));
    talismanCharmGroup.rotation.y = talismanSpin;

    // Update Custom GLSL Curved Canopy Glass Shader Uniforms
    const lowHull = hullPct < 0.35;
    const alertPulse = lowHull ? (0.5 + 0.5 * Math.sin(elapsed * 6.5)) : 0;
    canopyGlassMat.uniforms.uTime.value = elapsed;
    canopyGlassMat.uniforms.uHullPct.value = hullPct;
    canopyGlassMat.uniforms.uAlertPulse.value = alertPulse;
    if (canopyGlassMat.uniforms.uHitIntensity.value > 0.002) {
      canopyGlassMat.uniforms.uHitTime.value += safeDt * 1.45;
      canopyGlassMat.uniforms.uHitIntensity.value = Math.max(0, canopyGlassMat.uniforms.uHitIntensity.value - safeDt * 1.45);
    }

    // Reactive interior flash lighting + low-hull emergency cockpit strobe pulse
    if (explosionFlash > 0.05) {
      reactiveFlashLight.color.copy(explosionFlashColor);
      reactiveFlashLight.intensity = explosionFlash * 3.4;
    } else if (damageFlash > 0.05) {
      reactiveFlashLight.color.setHex(0xff384c);
      reactiveFlashLight.intensity = damageFlash * 2.8;
    } else if (weaponFlash > 0.02) {
      reactiveFlashLight.color.setHex(theme.muzzleColor ?? theme.glowColor);
      reactiveFlashLight.intensity = weaponFlash * 1.65;
    } else if (lowHull) {
      reactiveFlashLight.color.setHex(0xff3628);
      reactiveFlashLight.intensity = alertPulse * 0.95;
    } else {
      reactiveFlashLight.intensity = 0;
    }

    // Intermittent 3D Electrical Arc Sparks on low hull or heavy damage
    const sparkTrigger = (lowHull && Math.random() < 0.14) || (damageFlash > 0.25 && Math.random() < 0.45);
    if (sparkTrigger) {
      randomizeArc(arcSparkLeft, 0.16);
      randomizeArc(arcSparkRight, 0.15);
      arcSparkLeft.mat.opacity = 0.72;
      arcSparkRight.mat.opacity = Math.random() > 0.4 ? 0.68 : 0.15;
    } else {
      arcSparkLeft.mat.opacity = Math.max(0, arcSparkLeft.mat.opacity - safeDt * 8.5);
      arcSparkRight.mat.opacity = Math.max(0, arcSparkRight.mat.opacity - safeDt * 8.5);
    }

    // Refresh Diegetic Canopy Holo-HUD at ~30 Hz
    holoHudTimer += safeDt;
    if (holoHudTimer >= 0.033) {
      holoHudTimer = 0;
      drawHoloCanopyHud(state);
    }

    // Refresh 3 Canvas MFDs at ~20 Hz
    mfdTimer += safeDt;
    radarSweep = (radarSweep + safeDt * 2.1) % (Math.PI * 2);
    if (mfdTimer >= 0.05) {
      mfdTimer = 0;
      drawCenterRadar(state);
      drawLeftShipMFD(state);
      drawRightTargetMFD(state);
    }
  }

  function update(dt, state = {}) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    elapsed += safeDt;

    const shipPos = state.shipPosition;
    const shipQuat = state.shipQuaternion;
    const pitchIn = state.pitchInput || 0;
    const yawIn = state.yawInput || 0;
    const rollIn = state.rollInput || 0;
    const boosting = Boolean(state.boosting);
    const photoMode = state.photoMode;

    // Cinematic Free-Orbit Photo Mode Camera
    if (photoMode?.active) {
      cockpitRoot.visible = false;
      const photoFov = Number.isFinite(photoMode.fov)
        ? THREE.MathUtils.clamp(photoMode.fov, 20, 110)
        : 58;
      if (Math.abs(camera.fov - photoFov) > 0.01) {
        camera.fov = photoFov;
        camera.updateProjectionMatrix();
      }
      if (shipPos) {
        const yaw = Number.isFinite(photoMode.yaw) ? photoMode.yaw : 0;
        const pitch = THREE.MathUtils.clamp(
          Number.isFinite(photoMode.pitch) ? photoMode.pitch : 0.22,
          -Math.PI * 0.48,
          Math.PI * 0.48,
        );
        const dist = Number.isFinite(photoMode.distance) && photoMode.distance > 0.5
          ? photoMode.distance
          : shipRadius * 2.8;
        const roll = Number.isFinite(photoMode.roll) ? photoMode.roll : 0;

        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        tmpOffset.set(
          sinY * cosP * dist,
          sinP * dist,
          cosY * cosP * dist,
        );
        desiredPos.copy(shipPos).add(tmpOffset);
        desiredLook.copy(shipPos);

        if (!wasPhotoMode) {
          photoPos.copy(camera.position);
          photoLook.copy(shipPos);
          wasPhotoMode = true;
        }
        const kPhoto = 1 - Math.exp(-12 * safeDt);
        photoPos.lerp(desiredPos, kPhoto);
        photoLook.lerp(desiredLook, kPhoto);

        camera.position.copy(photoPos);
        camera.up.set(0, 1, 0);
        camera.lookAt(photoLook);
        if (Math.abs(roll) > 1e-5) {
          camera.rotateZ(roll);
        }
      } else {
        wasPhotoMode = true;
      }
      return;
    }

    // Seamless transition when exiting Photo Mode
    const exitingPhotoMode = wasPhotoMode;
    if (exitingPhotoMode) {
      wasPhotoMode = false;
      cockpitRoot.visible = hangarPreview || mode === 'first';
      if (shipPos && shipQuat) {
        tmpUp.set(0, 1, 0).applyQuaternion(shipQuat);
        camera.up.copy(tmpUp);
        if (mode === 'third') {
          chasePos.copy(camera.position);
          chaseLook.copy(shipPos);
        }
      }
    }

    // Decay trauma & flashes
    trauma = Math.max(0, trauma - safeDt * 1.45);
    shakeTime += safeDt * 38;
    recoilZ = THREE.MathUtils.lerp(recoilZ, 0, 1 - Math.exp(-14 * safeDt));
    damageFlash = Math.max(0, damageFlash - safeDt * 2.4);
    evadeCalloutTimer = Math.max(0, evadeCalloutTimer - safeDt);
    weaponFlash = Math.max(0, weaponFlash - safeDt * 9.5);
    explosionFlash = Math.max(0, explosionFlash - safeDt * 3.2);

    // Hangar live 1st-person cockpit preview mode (no ship physics required!)
    if (hangarPreview && (!shipPos || !shipQuat)) {
      cockpitRoot.visible = true;
      animateCockpitInterior(safeDt, state);
      return;
    }

    // Dynamic FOV widening on afterburner boost
    const targetFov = mode === 'first'
      ? (boosting ? 73 : 66)
      : (boosting ? 70 : 64);
    if (exitingPhotoMode && Math.abs(camera.fov - targetFov) > 0.01) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    } else if (Math.abs(camera.fov - targetFov) > 0.04) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6.5 * safeDt));
      camera.updateProjectionMatrix();
    }

    if (shipPos && shipQuat) {
      tmpForward.set(0, 0, -1).applyQuaternion(shipQuat);
      tmpUp.set(0, 1, 0).applyQuaternion(shipQuat);
      tmpRight.set(1, 0, 0).applyQuaternion(shipQuat);

      if (mode === 'first' || hangarPreview) {
        cockpitRoot.visible = true;
        if (!orbitActive) {
          orbitHoldTimer = Math.max(0, orbitHoldTimer - safeDt);
          if (orbitHoldTimer <= 0) {
            const kHead = 1 - Math.exp(-4.0 * safeDt);
            headYaw = THREE.MathUtils.lerp(headYaw, 0, kHead);
            headPitch = THREE.MathUtils.lerp(headPitch, 0, kHead);
          }
        }
        camera.position.copy(shipPos)
          .addScaledVector(tmpUp, 1.15)
          .addScaledVector(tmpForward, 1.85);
        headEuler.set(headPitch, headYaw, 0, 'YXZ');
        headQuat.setFromEuler(headEuler);
        camera.quaternion.copy(shipQuat).multiply(headQuat);

        if (trauma > 0.002) {
          const shake = trauma * trauma;
          camera.position.addScaledVector(tmpRight, Math.sin(shakeTime * 1.3) * 0.22 * shake);
          camera.position.addScaledVector(tmpUp, Math.cos(shakeTime * 1.7) * 0.22 * shake);
        }

        animateCockpitInterior(safeDt, state);
      } else {
        // 3rd-Person Dynamic Spring-Damped Chase Camera
        cockpitRoot.visible = false;
        if (!orbitActive) {
          orbitHoldTimer = Math.max(0, orbitHoldTimer - safeDt);
          if (orbitHoldTimer <= 0) {
            const kReturn = 1 - Math.exp(-2.6 * safeDt);
            orbitYaw = THREE.MathUtils.lerp(orbitYaw, 0, kReturn);
            orbitPitch = THREE.MathUtils.lerp(orbitPitch, 0.22, kReturn);
          }
        }

        const isOrbiting = orbitActive || orbitHoldTimer > 0.05 || Math.abs(orbitYaw) > 0.04;
        const isPortrait = camera.aspect < 0.85;
        const portraitScale = isPortrait ? 1.25 : 1.0;
        const baseDist = shipRadius * (boosting ? 2.58 : 2.42) * orbitDistanceScale * portraitScale;
        const baseHeight = shipRadius * 0.54 * orbitDistanceScale;

        const sinY = Math.sin(orbitYaw);
        const cosY = Math.cos(orbitYaw);
        const cosP = Math.cos(orbitPitch);
        const sinP = Math.sin(orbitPitch);

        const leadScale = shipRadius / 7.8;
        tmpOffset.set(
          sinY * cosP * baseDist + yawIn * 2.1 * leadScale - rollIn * 1.4 * leadScale,
          sinP * baseDist + baseHeight * (isPortrait ? 0.42 : 0.24) - pitchIn * 1.35 * leadScale,
          cosY * cosP * baseDist,
        );
        tmpOffset.applyQuaternion(shipQuat);
        desiredPos.copy(shipPos).add(tmpOffset);

        desiredLook.copy(shipPos)
          .addScaledVector(tmpForward, isOrbiting ? 1.2 : 34.0)
          .addScaledVector(tmpRight, isOrbiting ? 0 : -yawIn * 2.0 * leadScale)
          .addScaledVector(tmpUp, isOrbiting ? 0.45 : ((isPortrait ? 1.7 : 0.78) + pitchIn * 1.3 * leadScale));

        const kPos = 1 - Math.exp(-(orbitActive ? 15 : 10.5) * safeDt);
        const kLook = 1 - Math.exp(-14.5 * safeDt);
        chasePos.lerp(desiredPos, kPos);
        chaseLook.lerp(desiredLook, kLook);

        camera.position.copy(chasePos);
        if (trauma > 0.002) {
          const shake = trauma * trauma;
          camera.position.addScaledVector(tmpRight, Math.sin(shakeTime * 1.2) * 0.85 * shake);
          camera.position.addScaledVector(tmpUp, Math.cos(shakeTime * 1.6) * 0.85 * shake);
        }

        camera.up.lerp(tmpUp, 1 - Math.exp(-6.5 * safeDt)).normalize();
        camera.lookAt(chaseLook);
      }
    }
  }

  return {
    get mode() { return mode; },
    get archetype() { return canopyArchetype; },
    cockpitRoot,
    setMode,
    getMode,
    toggleMode() { return setMode(mode === 'first' ? 'third' : 'first'); },
    setShipTheme,
    setShipStyle,
    setFaction,
    setShipRadius,
    setOrbitInput,
    handleOrbitPointer,
    setOrbitZoom,
    handleOrbitZoom,
    setHeadLook,
    resetHeadLook,
    addTrauma,
    triggerDamage,
    triggerDamageFlash,
    triggerWeaponFire,
    triggerRecoil,
    triggerExplosionFlash,
    setHangarPreview,
    getCockpitRoot,
    snapToShip,
    update,
  };
}
