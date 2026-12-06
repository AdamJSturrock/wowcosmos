// AAA 3D Plinth Renderer for WoWCosmos Model Viewer.
// Supports 3 modes:
//   - 'none':   Clean floating model (no base geometry, no bounce light)
//   - 'simple': Precision-machined architectural turntable disc with 9 curated finishes
//   - 'themed': 29 visually-vetted Blizzard WoW HD M2 GLB plinths + 3 bespoke GLSL shader plinths
//               (Celestial Starfield, Molten Crucible, Obsidian Mirror), grounded with soft radial
//               contact AO shadow and subtle colored bounce uplight.

import {
  SIMPLE_FINISH_BY_ID,
  THEMED_PLINTH_BY_ID,
  getThemedPlinth,
} from './plinths-manifest.js';

const glbTemplateCache = new Map();

function createBeveledSkirtGeometry(THREE, topRadius, bottomRadius, topY, bottomY, segments = 64, jitterAmp = 0) {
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
    const j = jitterAmp > 0
      ? 1 + jitterAmp * (Math.sin(theta * 7) * 0.5 + Math.cos(theta * 13) * 0.35 + Math.sin(theta * 19) * 0.15)
      : 1;
    const tr = topRadius * j;
    const br = bottomRadius * (jitterAmp > 0 ? 1 + (j - 1) * 1.35 : 1);

    const topIdx = i * 2;
    positions[topIdx * 3] = cos * tr;
    positions[topIdx * 3 + 1] = topY;
    positions[topIdx * 3 + 2] = sin * tr;
    normals[topIdx * 3] = cos * nr;
    normals[topIdx * 3 + 1] = ny;
    normals[topIdx * 3 + 2] = sin * nr;
    uvs[topIdx * 2] = u * 6;
    uvs[topIdx * 2 + 1] = 1;

    const botIdx = topIdx + 1;
    positions[botIdx * 3] = cos * br;
    positions[botIdx * 3 + 1] = bottomY;
    positions[botIdx * 3 + 2] = sin * br;
    normals[botIdx * 3] = cos * nr;
    normals[botIdx * 3 + 1] = ny;
    normals[botIdx * 3 + 2] = sin * nr;
    uvs[botIdx * 2] = u * 6;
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

function createRadialTexture(THREE, size, painter) {
  if (!THREE.CanvasTexture || typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return null;
  painter(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(THREE) {
  return createRadialTexture(THREE, 256, (ctx, size) => {
    const half = size * 0.5;
    const g = ctx.createRadialGradient(half, half, 4, half, half, half);
    g.addColorStop(0.0, 'rgba(3, 4, 9, 0.72)');
    g.addColorStop(0.32, 'rgba(4, 5, 11, 0.46)');
    g.addColorStop(0.66, 'rgba(4, 5, 11, 0.16)');
    g.addColorStop(1.0, 'rgba(4, 5, 11, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  });
}

function createSimpleStudioTexture(THREE) {
  return createRadialTexture(THREE, 512, (ctx, size) => {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const r = size * 0.49;

    // Neutral brushed satin base (tinted via material.color)
    const base = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
    base.addColorStop(0.0, '#ffffff');
    base.addColorStop(0.58, '#e6e8f0');
    base.addColorStop(0.88, '#c8ccd8');
    base.addColorStop(1.0, '#9fa5b5');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric machined lathe rings
    ctx.save();
    for (let i = 1; i <= 42; i++) {
      const rr = (i / 42) * r * 0.96;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.038)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    // Delicate architectural hairline bezel groove
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.89, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.89, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  });
}

function createSimpleDiscAssembly(THREE, initialAccentHex) {
  const group = new THREE.Group();
  group.name = 'wowcosmos_plinth_simple';
  const disposables = { geometries: [], materials: [], textures: [] };

  const tex = createSimpleStudioTexture(THREE);
  if (tex) disposables.textures.push(tex);

  // Top satin circular surface flush at y = 0
  const topGeom = new THREE.CircleGeometry(1.18, 80);
  const topMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c26,
    map: tex || null,
    roughness: 0.34,
    metalness: 0.42,
  });
  const topMesh = new THREE.Mesh(topGeom, topMat);
  topMesh.rotation.x = -Math.PI / 2;
  topMesh.position.y = -0.001;
  group.add(topMesh);
  disposables.geometries.push(topGeom);
  disposables.materials.push(topMat);

  // Chamfered metallic bezel collar
  const bevelGeom = createBeveledSkirtGeometry(THREE, 1.175, 1.225, 0.003, -0.032, 80);
  const bevelMat = new THREE.MeshStandardMaterial({
    color: initialAccentHex,
    roughness: 0.26,
    metalness: 0.8,
  });
  const bevelMesh = new THREE.Mesh(bevelGeom, bevelMat);
  group.add(bevelMesh);
  disposables.geometries.push(bevelGeom);
  disposables.materials.push(bevelMat);

  // Tapered matte dark architectural skirt
  const skirtGeom = createBeveledSkirtGeometry(THREE, 1.225, 1.285, -0.032, -0.125, 80);
  const skirtMat = new THREE.MeshStandardMaterial({
    color: 0x11131b,
    roughness: 0.52,
    metalness: 0.32,
  });
  const skirtMesh = new THREE.Mesh(skirtGeom, skirtMat);
  group.add(skirtMesh);
  disposables.geometries.push(skirtGeom);
  disposables.materials.push(skirtMat);

  // Thin luminous recessed rim ring just inside the bevel
  const glowRingGeom = new THREE.RingGeometry(1.045, 1.072, 80);
  const glowRingMat = new THREE.MeshBasicMaterial({
    color: initialAccentHex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const glowRing = new THREE.Mesh(glowRingGeom, glowRingMat);
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = 0.002;
  group.add(glowRing);
  disposables.geometries.push(glowRingGeom);
  disposables.materials.push(glowRingMat);

  // Subtle floor rim highlight at base
  const baseRingGeom = new THREE.RingGeometry(1.275, 1.32, 80);
  const baseRingMat = new THREE.MeshBasicMaterial({
    color: initialAccentHex,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const baseRing = new THREE.Mesh(baseRingGeom, baseRingMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = -0.123;
  group.add(baseRing);
  disposables.geometries.push(baseRingGeom);
  disposables.materials.push(baseRingMat);

  function applyFinish(finishId, lightingHex) {
    const fin = SIMPLE_FINISH_BY_ID.get(finishId) || SIMPLE_FINISH_BY_ID.get('lighting');
    const rimHex = fin.rimColor ?? lightingHex ?? 0xefc98e;
    const accHex = fin.accentColor ?? lightingHex ?? 0xefc98e;
    topMat.color.setHex(fin.topColor);
    topMat.roughness = fin.roughness;
    topMat.metalness = fin.metalness;
    skirtMat.color.setHex(fin.skirtColor);
    bevelMat.color.setHex(rimHex);
    bevelMat.roughness = fin.rimRoughness;
    bevelMat.metalness = fin.rimMetalness;
    glowRingMat.color.setHex(accHex);
    baseRingMat.color.setHex(accHex);
    return accHex;
  }

  function dispose() {
    for (const g of disposables.geometries) g.dispose();
    for (const m of disposables.materials) m.dispose();
    for (const t of disposables.textures) t.dispose();
  }

  return { group, applyFinish, dispose };
}

// ---------------------------------------------------------------------------
// Custom Bespoke GLSL Shader Plinths (Hybrid AAA Showcase Tier)
// ---------------------------------------------------------------------------

function createCelestialStarfieldPlinth(THREE) {
  const group = new THREE.Group();
  group.name = 'wowcosmos_plinth_celestial_starfield';
  const disposables = { geometries: [], materials: [] };

  const uniforms = { uTime: { value: 0 } };

  // Recessed cosmic nebula + multi-layer parallax starfield core
  const coreGeom = new THREE.CircleGeometry(1.18, 84);
  const coreMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.04 + vec2(13.1, 7.7);
          a *= 0.5;
        }
        return v;
      }

      float starLayer(vec2 uv, float scale, float t) {
        vec2 gv = fract(uv * scale) - 0.5;
        vec2 id = floor(uv * scale);
        float rnd = hash(id);
        vec2 off = vec2(rnd - 0.5, fract(rnd * 37.1) - 0.5) * 0.65;
        float d = length(gv - off);
        float twinkle = 0.55 + 0.45 * sin(t * (1.8 + rnd * 3.5) + rnd * 6.283);
        float star = smoothstep(0.085, 0.008, d) * step(0.72, rnd) * twinkle;
        return star;
      }

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float ang = atan(p.y, p.x);

        // Slow celestial rotation
        float c = cos(uTime * 0.06);
        float s = sin(uTime * 0.06);
        vec2 rp = mat2(c, -s, s, c) * p;

        // Layered cosmic nebula
        float n1 = fbm(rp * 2.4 + vec2(uTime * 0.025, -uTime * 0.018));
        float n2 = fbm(rp * 4.2 - vec2(uTime * 0.03, uTime * 0.02));
        vec3 deepSpace = vec3(0.022, 0.036, 0.095);
        vec3 nebulaBlue = vec3(0.11, 0.34, 0.72) * pow(n1, 1.55);
        vec3 nebulaViolet = vec3(0.36, 0.16, 0.62) * pow(n2, 2.0) * 0.75;
        vec3 nebulaCyan = vec3(0.24, 0.72, 0.96) * smoothstep(0.52, 0.88, n1 * n2 * 1.9) * 0.85;

        vec3 col = deepSpace + nebulaBlue + nebulaViolet + nebulaCyan;

        // Multi-scale stars
        float stars = starLayer(rp + 0.5, 16.0, uTime) * 1.1
          + starLayer(rp * 1.18 + 0.3, 28.0, uTime * 1.3) * 0.75
          + starLayer(rp * 0.82 + 0.7, 9.0, uTime * 0.8) * 1.35;
        col += vec3(0.84, 0.94, 1.0) * stars;

        // Engraved golden constellation rings & cardinal astrolabe lines
        float ring1 = smoothstep(0.011, 0.002, abs(r - 0.84));
        float ring2 = smoothstep(0.009, 0.002, abs(r - 0.58));
        float ring3 = smoothstep(0.008, 0.002, abs(r - 0.32));
        float ticks = smoothstep(0.992, 0.999, cos(ang * 24.0)) * smoothstep(0.76, 0.79, r) * smoothstep(0.89, 0.86, r);
        float spokes = smoothstep(0.996, 0.9998, abs(cos(ang * 4.0))) * smoothstep(0.32, 0.34, r) * smoothstep(0.84, 0.82, r) * 0.45;
        vec3 goldGlow = vec3(0.95, 0.80, 0.48);
        col += goldGlow * (ring1 * 0.75 + ring2 * 0.52 + ring3 * 0.4 + ticks * 0.7 + spokes);

        // Edge vignette + soft core luster
        col *= smoothstep(1.04, 0.78, r) * 0.88 + 0.12;
        col += vec3(0.28, 0.65, 1.0) * smoothstep(0.95, 0.995, r) * 0.55;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const coreMesh = new THREE.Mesh(coreGeom, coreMat);
  coreMesh.rotation.x = -Math.PI / 2;
  coreMesh.position.y = -0.001;
  group.add(coreMesh);
  disposables.geometries.push(coreGeom);
  disposables.materials.push(coreMat);

  // Gilded Titan brass outer bezel & tiered foundation
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd6b066, roughness: 0.28, metalness: 0.86 });
  const darkBronzeMat = new THREE.MeshStandardMaterial({ color: 0x172038, roughness: 0.42, metalness: 0.58 });
  const trimGeom = createBeveledSkirtGeometry(THREE, 1.18, 1.26, 0.012, -0.036, 72);
  const skirtGeom = createBeveledSkirtGeometry(THREE, 1.26, 1.38, -0.036, -0.15, 72);
  const baseTrimGeom = new THREE.RingGeometry(1.34, 1.385, 72);
  const baseTrim = new THREE.Mesh(baseTrimGeom, goldMat);
  baseTrim.rotation.x = -Math.PI / 2;
  baseTrim.position.y = -0.146;

  group.add(new THREE.Mesh(trimGeom, goldMat), new THREE.Mesh(skirtGeom, darkBronzeMat), baseTrim);
  disposables.geometries.push(trimGeom, skirtGeom, baseTrimGeom);
  disposables.materials.push(goldMat, darkBronzeMat);

  // Floating counter-rotating golden astral halo ring
  const haloGroup = new THREE.Group();
  haloGroup.position.y = 0.022;
  const haloGeom = new THREE.RingGeometry(1.22, 1.255, 72);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const halo = new THREE.Mesh(haloGeom, haloMat);
  halo.rotation.x = -Math.PI / 2;
  haloGroup.add(halo);
  group.add(haloGroup);
  disposables.geometries.push(haloGeom);
  disposables.materials.push(haloMat);

  return {
    group,
    update(dt) {
      uniforms.uTime.value += dt;
      haloGroup.rotation.y += dt * 0.22;
    },
    dispose() {
      for (const g of disposables.geometries) g.dispose();
      for (const m of disposables.materials) m.dispose();
    },
  };
}

function createMoltenCruciblePlinth(THREE) {
  const group = new THREE.Group();
  group.name = 'wowcosmos_plinth_molten_crucible';
  const disposables = { geometries: [], materials: [] };

  const uniforms = { uTime: { value: 0 } };

  // Animated domain-warped volcanic magma & cracked basalt core
  const coreGeom = new THREE.CircleGeometry(1.22, 72);
  const coreMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = p * 2.02 + vec2(5.2, 1.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);

        vec2 q = vec2(fbm(p * 2.6 + vec2(0.0, uTime * 0.08)), fbm(p * 2.6 + vec2(4.2, -uTime * 0.07)));
        float n = fbm(p * 3.4 + q * 1.45 + vec2(uTime * 0.04, 0.0));

        // Basalt crust islands vs incandescent magma fissures
        float crack = smoothstep(0.42, 0.68, n);
        float hotCore = smoothstep(0.58, 0.86, n);
        float rimCrust = smoothstep(0.68, 0.96, r);
        float heat = clamp(crack * (1.0 - rimCrust * 0.65) + smoothstep(0.84, 0.91, r) * smoothstep(0.98, 0.91, r) * 0.72, 0.0, 1.0);

        vec3 basalt = vec3(0.075, 0.062, 0.068) * (0.75 + 0.5 * noise(p * 14.0));
        vec3 deepRed = vec3(0.52, 0.06, 0.02);
        vec3 orangeLava = vec3(1.0, 0.36, 0.04);
        vec3 whiteHot = vec3(1.0, 0.90, 0.42);

        vec3 col = mix(basalt, deepRed, smoothstep(0.12, 0.45, heat));
        col = mix(col, orangeLava, smoothstep(0.38, 0.74, heat));
        col = mix(col, whiteHot, smoothstep(0.68, 0.96, hotCore * heat * 1.25));

        // Subtle pulse
        col *= 0.94 + 0.08 * sin(uTime * 2.1 + r * 3.0);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const coreMesh = new THREE.Mesh(coreGeom, coreMat);
  coreMesh.rotation.x = -Math.PI / 2;
  coreMesh.position.y = -0.001;
  group.add(coreMesh);
  disposables.geometries.push(coreGeom);
  disposables.materials.push(coreMat);

  // Jagged sculpted volcanic obsidian rim & tiered basalt skirt
  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x1b1518, roughness: 0.82, metalness: 0.22 });
  const charredBronzeMat = new THREE.MeshStandardMaterial({ color: 0x5c2b16, roughness: 0.48, metalness: 0.65 });
  const rimGeom = createBeveledSkirtGeometry(THREE, 1.20, 1.28, 0.032, -0.03, 48, 0.035);
  const skirtGeom = createBeveledSkirtGeometry(THREE, 1.28, 1.44, -0.03, -0.19, 48, 0.042);
  const ringGeom = new THREE.RingGeometry(1.16, 1.23, 48);
  const ringMesh = new THREE.Mesh(ringGeom, charredBronzeMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.005;

  group.add(new THREE.Mesh(rimGeom, basaltMat), new THREE.Mesh(skirtGeom, basaltMat), ringMesh);
  disposables.geometries.push(rimGeom, skirtGeom, ringGeom);
  disposables.materials.push(basaltMat, charredBronzeMat);

  // Warm heat aura ring hugging the caldera
  const auraGeom = new THREE.RingGeometry(1.12, 1.28, 64);
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const auraMesh = new THREE.Mesh(auraGeom, auraMat);
  auraMesh.rotation.x = -Math.PI / 2;
  auraMesh.position.y = 0.025;
  group.add(auraMesh);
  disposables.geometries.push(auraGeom);
  disposables.materials.push(auraMat);

  return {
    group,
    update(dt) {
      uniforms.uTime.value += dt;
      auraMat.opacity = 0.28 + Math.sin(uniforms.uTime.value * 2.2) * 0.08;
    },
    dispose() {
      for (const g of disposables.geometries) g.dispose();
      for (const m of disposables.materials) m.dispose();
    },
  };
}

function createObsidianMirrorPlinth(THREE, initialAccentHex = 0xefc98e) {
  const group = new THREE.Group();
  group.name = 'wowcosmos_plinth_obsidian_mirror';
  const disposables = { geometries: [], materials: [] };

  const uniforms = {
    uTime: { value: 0 },
    uAccent: { value: new THREE.Color(initialAccentHex) },
  };

  // Smoked obsidian mirror slab with animated subtle specular sheen & recessed geometric reflection lines
  const topGeom = new THREE.CircleGeometry(1.22, 84);
  const topMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uAccent;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float ang = atan(p.y, p.x);

        // Smoked obsidian glass gradient
        vec3 col = mix(vec3(0.068, 0.075, 0.105), vec3(0.022, 0.025, 0.038), smoothstep(0.0, 1.0, r));

        // Soft animated diagonal glass sheen sweep
        float diag = dot(p, normalize(vec2(0.75, 0.66)));
        float sweep = exp(-pow((diag - sin(uTime * 0.35) * 0.65) * 3.8, 2.0)) * 0.11;
        col += vec3(0.85, 0.90, 1.0) * sweep * smoothstep(1.0, 0.15, r);

        // Delicate brushed concentric rings & hairline accent inlay
        float fineRings = sin(r * 90.0) * 0.008;
        col += fineRings;

        float outerInlay = smoothstep(0.012, 0.002, abs(r - 0.90));
        float innerInlay = smoothstep(0.007, 0.001, abs(r - 0.62));
        float sheenPulse = 0.78 + 0.22 * cos(ang * 2.0 - uTime * 0.7);
        col += uAccent * (outerInlay * 0.78 * sheenPulse + innerInlay * 0.24);

        // Edge polish highlight
        col += mix(vec3(0.55, 0.62, 0.75), uAccent, 0.45) * smoothstep(0.95, 0.995, r) * 0.36;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const topMesh = new THREE.Mesh(topGeom, topMat);
  topMesh.rotation.x = -Math.PI / 2;
  topMesh.position.y = -0.001;
  group.add(topMesh);
  disposables.geometries.push(topGeom);
  disposables.materials.push(topMat);

  // Double-beveled gunmetal chrome frame
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0x3a4052, roughness: 0.2, metalness: 0.92 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x10121a, roughness: 0.35, metalness: 0.72 });
  const upperBevel = createBeveledSkirtGeometry(THREE, 1.22, 1.27, 0.006, -0.032, 84);
  const lowerSkirt = createBeveledSkirtGeometry(THREE, 1.27, 1.35, -0.032, -0.14, 84);
  const footTrimGeom = new THREE.RingGeometry(1.33, 1.36, 84);
  const footTrimMat = new THREE.MeshBasicMaterial({
    color: initialAccentHex,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const footTrim = new THREE.Mesh(footTrimGeom, footTrimMat);
  footTrim.rotation.x = -Math.PI / 2;
  footTrim.position.y = -0.138;

  group.add(new THREE.Mesh(upperBevel, chromeMat), new THREE.Mesh(lowerSkirt, darkMetalMat), footTrim);
  disposables.geometries.push(upperBevel, lowerSkirt, footTrimGeom);
  disposables.materials.push(chromeMat, darkMetalMat, footTrimMat);

  return {
    group,
    setAccentColor(hex) {
      uniforms.uAccent.value.setHex(hex);
      footTrimMat.color.setHex(hex);
    },
    update(dt) {
      uniforms.uTime.value += dt;
    },
    dispose() {
      for (const g of disposables.geometries) g.dispose();
      for (const m of disposables.materials) m.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// Blizzard GLB Plinth Loader & Normalizer (with Shared In-Memory Template Cache)
// ---------------------------------------------------------------------------

function loadPlinthGlbTemplate(loader, url) {
  if (!glbTemplateCache.has(url)) {
    const promise = new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, err => {
        glbTemplateCache.delete(url);
        reject(err);
      });
    });
    glbTemplateCache.set(url, promise);
  }
  return glbTemplateCache.get(url);
}

function cloneAndNormalizeBlizzardPlinth(THREE, gltf, spec) {
  const wrapper = new THREE.Group();
  wrapper.name = `wowcosmos_plinth_glb_${spec.id}`;
  const hasAnimations = Array.isArray(gltf.animations) && gltf.animations.length > 0;
  const clone = gltf.scene.clone(true);
  const clonedMaterials = [];

  // Map original nodes -> cloned nodes by traversal order so SkinnedMeshes rebind cleanly
  // to the cloned skeleton (otherwise Three.js Object3D.clone leaves skeleton.bones pointing
  // at the un-scaled template scene!).
  const origNodes = [];
  const cloneNodes = [];
  gltf.scene.traverse(n => origNodes.push(n));
  clone.traverse(n => cloneNodes.push(n));
  const nodeMap = new Map();
  for (let i = 0; i < origNodes.length && i < cloneNodes.length; i++) {
    nodeMap.set(origNodes[i], cloneNodes[i]);
  }

  const staticReplacements = [];

  clone.traverse(node => {
    if (!node.isMesh) return;
    const srcMats = Array.isArray(node.material) ? node.material : [node.material];
    const nextMats = srcMats.map(m => {
      if (!m) return m;
      const mat = m.clone();
      clonedMaterials.push(mat);
      if (mat.userData?.m2Blend === 'add' || node.userData?.m2Blend === 'add') {
        mat.transparent = true;
        mat.depthWrite = false;
        mat.blending = THREE.CustomBlending;
        mat.blendEquation = THREE.AddEquation;
        mat.blendSrc = THREE.SrcAlphaFactor;
        mat.blendDst = THREE.OneFactor;
        mat.blendSrcAlpha = THREE.ZeroFactor;
        mat.blendDstAlpha = THREE.OneFactor;
      } else {
        if (mat.alphaTest > 0) mat.side = THREE.DoubleSide;
        if (typeof mat.roughness === 'number') {
          mat.roughness = Math.min(mat.roughness, 0.72);
        }
      }
      mat.needsUpdate = true;
      return mat;
    });
    const finalMat = Array.isArray(node.material) ? nextMats : nextMats[0];
    node.material = finalMat;

    if (node.isSkinnedMesh && node.skeleton) {
      if (hasAnimations && node.skeleton.constructor) {
        const SkeletonCtor = node.skeleton.constructor;
        const reboundBones = node.skeleton.bones.map(b => nodeMap.get(b) || b);
        const clonedInverses = node.skeleton.boneInverses.map(inv => inv.clone());
        node.bind(new SkeletonCtor(reboundBones, clonedInverses), node.bindMatrix.clone());
      } else {
        // Static rigid plinth: convert to plain Mesh so vertex positions follow parent transform directly
        const plain = new THREE.Mesh(node.geometry, finalMat);
        plain.name = node.name;
        plain.position.copy(node.position);
        plain.quaternion.copy(node.quaternion);
        plain.scale.copy(node.scale);
        plain.userData = { ...node.userData };
        staticReplacements.push({ parent: node.parent, oldNode: node, newNode: plain });
      }
    }
  });

  for (const { parent, oldNode, newNode } of staticReplacements) {
    if (parent) {
      parent.remove(oldNode);
      parent.add(newNode);
    }
  }

  // Align calibrated standing plane flush to y = 0 and normalize horizontal radius to 1.22 * scaleBias
  const cal = spec.cal || { cx: 0, cz: 0, standTopY: 0, radius: 1 };
  const targetRadius = 1.22 * (spec.scaleBias || 1.1);
  const horizScale = cal.radius > 0.001 ? targetRadius / cal.radius : 1;
  const vertScale = horizScale * (spec.ySquash || 1);

  clone.scale.set(horizScale, vertScale, horizScale);
  clone.position.set(
    -(cal.cx || 0) * horizScale,
    -(cal.standTopY || 0) * vertScale,
    -(cal.cz || 0) * horizScale,
  );
  wrapper.add(clone);

  // Play built-in Blizzard M2 idle animations (rotating arcane rings, pulsing runes, etc.)
  let mixer = null;
  if (hasAnimations && THREE.AnimationMixer) {
    const clip = gltf.animations.find(c => /stand|idle/i.test(c.name)) || gltf.animations[0];
    if (clip && clip.duration > 0.01) {
      mixer = new THREE.AnimationMixer(clone);
      const act = mixer.clipAction(clip);
      act.setLoop(THREE.LoopRepeat, Infinity);
      act.play();
    }
  }

  // Subtle ambient rim halo hovering softly near the base so sculpted stone floats cleanly in dark chambers
  const glowColor = new THREE.Color(spec.accent || '#efc98e');
  const floorHaloGeom = new THREE.RingGeometry(targetRadius * 0.78, targetRadius * 1.04, 64);
  const floorHaloMat = new THREE.MeshBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const floorHalo = new THREE.Mesh(floorHaloGeom, floorHaloMat);
  floorHalo.rotation.x = -Math.PI / 2;
  const bottomY = Math.min(-0.04, -(cal.standTopY || 0.2) * vertScale + 0.01);
  floorHalo.position.y = bottomY;
  wrapper.add(floorHalo);

  return {
    group: wrapper,
    update(dt) {
      if (mixer) mixer.update(dt);
    },
    dispose() {
      if (mixer) mixer.stopAllAction();
      floorHaloGeom.dispose();
      floorHaloMat.dispose();
      for (const m of clonedMaterials) m.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// Unified Plinth Controller (`createPlinthController`)
// ---------------------------------------------------------------------------

export function createPlinthController(THREE, {
  loader,
  initialMode = 'themed',
  initialSimpleFinish = 'lighting',
  initialThemedId = 'titan-sanctuary',
  initialAccentColor = 0xefc98e,
  enableUplight = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'wowcosmos_plinth_root';

  let mode = ['none', 'simple', 'themed'].includes(initialMode) ? initialMode : 'themed';
  let simpleFinish = SIMPLE_FINISH_BY_ID.has(initialSimpleFinish) ? initialSimpleFinish : 'lighting';
  let themedId = THEMED_PLINTH_BY_ID.has(initialThemedId) ? initialThemedId : 'titan-sanctuary';
  let accentHex = initialAccentColor;
  let loadSeq = 0;
  let disposed = false;

  // Shared grounding contact shadow disc right under the character's feet (y = 0.0025)
  const contactTex = createContactShadowTexture(THREE);
  const contactGeom = new THREE.CircleGeometry(0.92, 48);
  const contactMat = new THREE.MeshBasicMaterial({
    map: contactTex || null,
    color: 0x05060c,
    transparent: true,
    opacity: contactTex ? 0.86 : 0.0,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(contactGeom, contactMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.003;
  contactShadow.renderOrder = 2;
  root.add(contactShadow);

  // Subtle colored bounce uplight illuminating boots, robes, hooves & undersides of wings
  const uplight = (enableUplight && THREE.PointLight)
    ? new THREE.PointLight(accentHex, 0.9, 3.6, 2.0)
    : null;
  if (uplight) {
    uplight.position.set(0, 0.16, 0.12);
    root.add(uplight);
  }

  // Always keep Simple disc pre-built (0 KB, instant toggle, and clean fallback while a GLB plinth downloads)
  const simpleDisc = createSimpleDiscAssembly(THREE, accentHex);
  simpleDisc.group.visible = false;
  root.add(simpleDisc.group);

  let activeThemed = null;
  let activeThemedId = null;

  function disposeActiveThemed() {
    if (!activeThemed) return;
    root.remove(activeThemed.group);
    activeThemed.dispose();
    activeThemed = null;
    activeThemedId = null;
  }

  function syncVisibilityAndUplight() {
    const showAny = mode !== 'none';
    contactShadow.visible = showAny;

    if (mode === 'none') {
      simpleDisc.group.visible = false;
      if (activeThemed) activeThemed.group.visible = false;
      if (uplight) uplight.intensity = 0;
      return;
    }

    if (mode === 'simple') {
      const resolvedHex = simpleDisc.applyFinish(simpleFinish, accentHex);
      simpleDisc.group.visible = true;
      if (activeThemed) activeThemed.group.visible = false;
      if (uplight) {
        uplight.color.setHex(resolvedHex);
        uplight.intensity = 0.65;
      }
      return;
    }

    // mode === 'themed'
    const spec = getThemedPlinth(themedId);
    const hasLoadedThemed = Boolean(activeThemed && activeThemedId === spec.id);
    simpleDisc.group.visible = !hasLoadedThemed;
    if (!hasLoadedThemed) {
      simpleDisc.applyFinish('lighting', accentHex);
    }
    if (activeThemed) activeThemed.group.visible = hasLoadedThemed;
    if (uplight) {
      if (spec.id === 'obsidian-mirror') {
        uplight.color.setHex(accentHex);
        uplight.intensity = 0.72;
      } else {
        uplight.color.set(spec.uplight || spec.accent || '#efc98e');
        uplight.intensity = spec.uplightIntensity ?? 1.05;
      }
    }
  }

  async function mountThemedPlinth(id) {
    const spec = getThemedPlinth(id);
    themedId = spec.id;
    const seq = ++loadSeq;

    if (activeThemed && activeThemedId === spec.id) {
      syncVisibilityAndUplight();
      return;
    }

    // Custom GLSL shader plinths mount synchronously in 0 ms
    if (spec.kind === 'shader') {
      disposeActiveThemed();
      if (spec.id === 'celestial-starfield') {
        activeThemed = createCelestialStarfieldPlinth(THREE);
      } else if (spec.id === 'molten-crucible') {
        activeThemed = createMoltenCruciblePlinth(THREE);
      } else {
        activeThemed = createObsidianMirrorPlinth(THREE, accentHex);
      }
      activeThemedId = spec.id;
      root.add(activeThemed.group);
      syncVisibilityAndUplight();
      return;
    }

    // Real Blizzard GLB plinth from R2 (show sleek Simple disc subtly until first download completes)
    if (!loader || !spec.url) {
      syncVisibilityAndUplight();
      return;
    }
    syncVisibilityAndUplight();

    try {
      const gltf = await loadPlinthGlbTemplate(loader, spec.url);
      if (disposed || seq !== loadSeq) return;
      disposeActiveThemed();
      activeThemed = cloneAndNormalizeBlizzardPlinth(THREE, gltf, spec);
      activeThemedId = spec.id;
      root.add(activeThemed.group);
      syncVisibilityAndUplight();
    } catch {
      // Graceful fallback: keep sleek Simple disc visible if offline/network error
      if (!disposed && seq === loadSeq) {
        syncVisibilityAndUplight();
      }
    }
  }

  function setConfig({ mode: nextMode, simpleFinish: nextFinish, themedId: nextThemedId } = {}) {
    if (nextMode && ['none', 'simple', 'themed'].includes(nextMode)) {
      mode = nextMode;
    }
    if (nextFinish && SIMPLE_FINISH_BY_ID.has(nextFinish)) {
      simpleFinish = nextFinish;
    }
    if (nextThemedId && THEMED_PLINTH_BY_ID.has(nextThemedId)) {
      themedId = nextThemedId;
    }
    if (mode === 'themed') {
      return mountThemedPlinth(themedId);
    }
    ++loadSeq;
    syncVisibilityAndUplight();
    return Promise.resolve();
  }

  function setAccentColor(colorOrHex) {
    if (typeof colorOrHex === 'number') {
      accentHex = colorOrHex;
    } else if (colorOrHex && typeof colorOrHex.getHex === 'function') {
      accentHex = colorOrHex.getHex();
    } else {
      accentHex = new THREE.Color(colorOrHex || 0xefc98e).getHex();
    }
    if (activeThemed?.setAccentColor) {
      activeThemed.setAccentColor(accentHex);
    }
    syncVisibilityAndUplight();
  }

  function setContactRadius(r) {
    const s = Math.max(0.55, Math.min(1.45, Number(r) || 1));
    contactShadow.scale.set(s, s, 1);
  }

  function update(dt) {
    if (mode === 'themed' && activeThemed?.update) {
      activeThemed.update(dt);
    }
  }

  function getState() {
    return { mode, simpleFinish, themedId };
  }

  function dispose() {
    disposed = true;
    ++loadSeq;
    disposeActiveThemed();
    simpleDisc.dispose();
    contactGeom.dispose();
    contactMat.dispose();
    contactTex?.dispose?.();
  }

  // Kick off initial state
  void setConfig({ mode, simpleFinish, themedId });

  return {
    group: root,
    setConfig,
    setAccentColor,
    setContactRadius,
    update,
    getState,
    dispose,
  };
}
