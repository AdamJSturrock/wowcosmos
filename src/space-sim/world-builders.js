/**
 * Great Dark Beyond — Procedural 3D World & Celestial Architecture Builders
 * Supports every Warcraft Atlas renderStyle:
 * - 'sphere'          (equirectangular worlds, 3D floating cloud decks, dual halos, Cassini rings)
 * - 'argus-shattered' (molten emerald fel-core + torn-open outer crust + 42 exploding basalt plates)
 * - 'slab-outland'    (extruded Atlas SVG continent slabs + craggy cliffs + Twisting Nether vortex)
 * - 'slab-fel'        (extruded Legion fragment slabs or jagged rocky clusters + fel fissures)
 * - 'slab-void'       (shattered multi-plate ethereal continents + Dimensius Void Singularity + crystals)
 * - 'cleaved-world'   (two tilted hemispheres split along Sargeras's diagonal blade cut + cleft debris)
 * - 'titan-dais'      (Pantheon marble dais + 7 golden throne monoliths + 3 armillary rings + beacon)
 * - 'sanctuary-isle'  (sculpted floating sanctuary terrace + crystalline keel + twin energy halos)
 * - 'station'         (orbital citadel GLB loader + counter-rotating arcane/gold beacon rings)
 * Also exports `createCosmicAnomaly` for exploration side-quest relics in every star system.
 */

import { mapFragments } from '../worlds-fragments.js';
import {
  argusCrustMesh,
  argusCrustRadius,
  argusCrustShader,
} from '../argus-crust.js';
import {
  createAtmosphereHalo,
  createCloudDeckMaterial,
  createPlanetMaterial,
  createPlanetaryRingTexture,
} from './shaders.js';

// ── SHARED GLSL NOISE SNIPPET FOR WORLD SHADERS ──────────────────────────────
const GLSL_WORLD_NOISE = /* glsl */ `
float wHash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float wNoise3D(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = wHash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = wHash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = wHash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = wHash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = wHash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = wHash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = wHash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = wHash31(i + vec3(1.0, 1.0, 1.0));
  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);
  float nxy0 = mix(nx00, nx10, f.y);
  float nxy1 = mix(nx01, nx11, f.y);
  return mix(nxy0, nxy1, f.z);
}

float wFbm3D(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * wNoise3D(p);
    p = p * 2.05 + vec3(11.3, -6.7, 4.9);
    a *= 0.5;
  }
  return v;
}

float wRidged3D(vec3 p) {
  float v = 0.0;
  float a = 0.55;
  for (int i = 0; i < 4; i++) {
    float n = 1.0 - abs(wNoise3D(p) * 2.0 - 1.0);
    v += a * n * n;
    p = p * 2.12 + vec3(-7.4, 5.1, 9.8);
    a *= 0.48;
  }
  return v;
}
`;

// ── DETERMINISTIC SEEDED RANDOM ──────────────────────────────────────────────
function hashString(str) {
  let h = 2166136261;
  const s = String(str || 'cosmos');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seedStr) {
  let state = hashString(seedStr) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise3(x, y, z) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

function smoothNoise3(x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const lerp = (a, b, t) => a + (b - a) * t;
  const n000 = valueNoise3(ix, iy, iz);
  const n100 = valueNoise3(ix + 1, iy, iz);
  const n010 = valueNoise3(ix, iy + 1, iz);
  const n110 = valueNoise3(ix + 1, iy + 1, iz);
  const n001 = valueNoise3(ix, iy, iz + 1);
  const n101 = valueNoise3(ix + 1, iy, iz + 1);
  const n011 = valueNoise3(ix, iy + 1, iz + 1);
  const n111 = valueNoise3(ix + 1, iy + 1, iz + 1);

  return lerp(
    lerp(lerp(n000, n100, ux), lerp(n010, n110, ux), uy),
    lerp(lerp(n001, n101, ux), lerp(n011, n111, ux), uy),
    uz,
  );
}

function fbmCPU(x, y, z) {
  return (
    smoothNoise3(x, y, z) * 0.55 +
    smoothNoise3(x * 2.1 + 4.3, y * 2.1 - 1.7, z * 2.1 + 3.1) * 0.30 +
    smoothNoise3(x * 4.4 - 2.9, y * 4.4 + 5.2, z * 4.4 - 1.4) * 0.15
  );
}

// ── PROCEDURAL SOFT GLOW SPRITE TEXTURE ──────────────────────────────────────
function createSoftGlowTexture(THREE, innerHex = '#ffffff', midHex = '#52ff94', outerHex = '#0a4020') {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
  g.addColorStop(0.0, innerHex);
  g.addColorStop(0.28, midHex);
  g.addColorStop(0.68, outerHex);
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ── SVG POLYGON PARSER & EAR-CLIPPING TRIANGULATOR (NO THREE.Shape NEEDED) ───
function parseSvgPolygon(pathStr) {
  const nums = String(pathStr || '').match(/[-+]?(?:\d+\.?\d*|\.\d+)/g);
  if (!nums || nums.length < 6) return [];
  const pts = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = parseFloat(nums[i]);
    const y = parseFloat(nums[i + 1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (pts.length > 0) {
      const prev = pts[pts.length - 1];
      if (Math.hypot(x - prev[0], y - prev[1]) < 0.35) continue;
    }
    pts.push([x, y]);
  }
  if (pts.length > 2) {
    const first = pts[0];
    const last = pts[pts.length - 1];
    if (Math.hypot(last[0] - first[0], last[1] - first[1]) < 0.35) {
      pts.pop();
    }
  }
  return pts;
}

function pointInTri2D(px, py, ax, ay, bx, by, cx, cy) {
  const v0x = cx - ax;
  const v0y = cy - ay;
  const v1x = bx - ax;
  const v1y = by - ay;
  const v2x = px - ax;
  const v2y = py - ay;

  const dot00 = v0x * v0x + v0y * v0y;
  const dot01 = v0x * v1x + v0y * v1y;
  const dot02 = v0x * v2x + v0y * v2y;
  const dot11 = v1x * v1x + v1y * v1y;
  const dot12 = v1x * v2x + v1y * v2y;

  const denom = dot00 * dot11 - dot01 * dot01;
  if (Math.abs(denom) < 1e-10) return false;
  const inv = 1 / denom;
  const u = (dot11 * dot02 - dot01 * dot12) * inv;
  const v = (dot00 * dot12 - dot01 * dot02) * inv;
  return u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6;
}

function triangulatePolygon2D(pts) {
  const n = pts.length;
  if (n < 3) return [];
  if (n === 3) return [0, 1, 2];

  // Signed area in 2D to orient working indices CCW
  let area2 = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    area2 += a[0] * b[1] - b[0] * a[1];
  }

  const poly = [];
  if (area2 >= 0) {
    for (let i = 0; i < n; i++) poly.push(i);
  } else {
    for (let i = n - 1; i >= 0; i--) poly.push(i);
  }

  const triangles = [];
  let guard = n * n + 16;

  while (poly.length > 3 && guard-- > 0) {
    let earFound = false;
    const m = poly.length;

    for (let i = 0; i < m; i++) {
      const prevIdx = poly[(i - 1 + m) % m];
      const currIdx = poly[i];
      const nextIdx = poly[(i + 1) % m];

      const a = pts[prevIdx];
      const b = pts[currIdx];
      const c = pts[nextIdx];

      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (cross <= 1e-6) continue;

      let containsAny = false;
      for (let j = 0; j < m; j++) {
        const testIdx = poly[j];
        if (testIdx === prevIdx || testIdx === currIdx || testIdx === nextIdx) continue;
        const p = pts[testIdx];
        if (pointInTri2D(p[0], p[1], a[0], a[1], b[0], b[1], c[0], c[1])) {
          containsAny = true;
          break;
        }
      }

      if (!containsAny) {
        triangles.push(prevIdx, currIdx, nextIdx);
        poly.splice(i, 1);
        earFound = true;
        break;
      }
    }

    if (!earFound) {
      // Fallback for mildly self-touching/collinear SVG contours: clip sharpest positive corner
      let bestI = 0;
      let bestCross = -Infinity;
      for (let i = 0; i < m; i++) {
        const a = pts[poly[(i - 1 + m) % m]];
        const b = pts[poly[i]];
        const c = pts[poly[(i + 1) % m]];
        const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (cr > bestCross) {
          bestCross = cr;
          bestI = i;
        }
      }
      const prevIdx = poly[(bestI - 1 + m) % m];
      const currIdx = poly[bestI];
      const nextIdx = poly[(bestI + 1) % m];
      triangles.push(prevIdx, currIdx, nextIdx);
      poly.splice(bestI, 1);
    }
  }

  if (poly.length === 3) {
    triangles.push(poly[0], poly[1], poly[2]);
  }
  return triangles;
}

/**
 * Builds two BufferGeometries for a set of 2D polygons:
 * 1) `topGeo`: crisp upward-facing top cap with exact planar UVs matching `[0..imgWidth, 0..imgHeight]`
 * 2) `cliffGeo`: 3-tier tapered craggy underside basalt cliff skirts + jagged keel roots
 */
function buildFloatingSlabGeometries(THREE, polygons, {
  imgWidth,
  imgHeight,
  crop,
  targetRadius,
  depthScale = 0.42,
  seed = 'slab',
}) {
  const [cx0, cy0, cw, ch] = crop || [0, 0, imgWidth, imgHeight];
  const centerPx = cx0 + cw * 0.5;
  const centerPy = cy0 + ch * 0.5;
  const worldScale = (targetRadius * 2.0) / Math.max(cw, ch, 1);
  const rng = createRng(seed);

  const topPositions = [];
  const topNormals = [];
  const topUvs = [];

  const cliffPositions = [];
  const cliffDepths = [];

  for (let pIdx = 0; pIdx < polygons.length; pIdx++) {
    const pts = polygons[pIdx];
    if (pts.length < 3) continue;

    // Compute centroid & average span for proportional underside crag depth
    let sumX = 0;
    let sumY = 0;
    for (let i = 0; i < pts.length; i++) {
      sumX += pts[i][0];
      sumY += pts[i][1];
    }
    const avgPx = sumX / pts.length;
    const avgPy = sumY / pts.length;
    const centX = (avgPx - centerPx) * worldScale;
    const centZ = (avgPy - centerPy) * worldScale;

    let maxSpan = 10;
    const rim3D = [];
    for (let i = 0; i < pts.length; i++) {
      const px = pts[i][0];
      const py = pts[i][1];
      const x = (px - centerPx) * worldScale;
      const z = (py - centerPy) * worldScale;
      const dist = Math.hypot(x - centX, z - centZ);
      if (dist > maxSpan) maxSpan = dist;
      // Subtle organic vertical lip variation along floating archipelago edge
      const y = (fbmCPU(x * 0.008, 0.5, z * 0.008) - 0.5) * targetRadius * 0.028;
      rim3D.push([x, y, z, px / imgWidth, 1.0 - py / imgHeight]);
    }

    // 1. Top Cap Triangulation (explicitly verified +Y upward normals)
    const tris = triangulatePolygon2D(pts);
    for (let t = 0; t + 2 < tris.length; t += 3) {
      let a = rim3D[tris[t]];
      let b = rim3D[tris[t + 1]];
      let c = rim3D[tris[t + 2]];

      // Enforce +Y normal: cross(b - a, c - a).y = (bz - az)*(cx - ax) - (bx - ax)*(cz - az)
      const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      if (ny < 0) {
        const tmp = b;
        b = c;
        c = tmp;
      }

      topPositions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      topNormals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      topUvs.push(a[3], a[4], b[3], b[4], c[3], c[4]);
    }

    // 2. Multi-tier Tapered Craggy Underside Cliff Skirts & Keel
    const slabDepth = Math.max(
      targetRadius * 0.08,
      Math.sqrt(Math.max(1, maxSpan / targetRadius)) * targetRadius * depthScale * (0.85 + rng() * 0.35),
    );
    const tierInset = [1.0, 0.92, 0.60, 0.16];
    const tierDrop = [0.0, 0.32, 0.72, 1.0];
    const ringCount = rim3D.length;
    const tiers = [];

    for (let ti = 0; ti < tierInset.length; ti++) {
      const inset = tierInset[ti];
      const drop = tierDrop[ti];
      const ring = [];
      for (let i = 0; i < ringCount; i++) {
        const base = rim3D[i];
        const rx = base[0] - centX;
        const rz = base[2] - centZ;
        const nVal = fbmCPU(base[0] * 0.011 + ti * 2.1, ti * 1.7, base[2] * 0.011 - pIdx);
        const jaggedR = ti === 0 ? 1.0 : inset * (0.86 + nVal * 0.28);
        const cragDrop = ti === 0 ? 0.0 : slabDepth * drop * (0.78 + nVal * 0.44);
        ring.push([
          centX + rx * jaggedR,
          base[1] - cragDrop,
          centZ + rz * jaggedR,
          drop,
        ]);
      }
      tiers.push(ring);
    }

    const pushCliffTri = (p0, p1, p2) => {
      cliffPositions.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
      cliffDepths.push(p0[3], p1[3], p2[3]);
    };

    for (let ti = 0; ti < tiers.length - 1; ti++) {
      const upper = tiers[ti];
      const lower = tiers[ti + 1];
      for (let i = 0; i < ringCount; i++) {
        const next = (i + 1) % ringCount;
        const u0 = upper[i];
        const u1 = upper[next];
        const l0 = lower[i];
        const l1 = lower[next];
        pushCliffTri(u0, l0, u1);
        pushCliffTri(u1, l0, l1);
      }
    }

    // Close bottom keel into tapered craggy apex spire
    const keelApex = [centX, -slabDepth * 1.14, centZ, 1.0];
    const lowest = tiers[tiers.length - 1];
    for (let i = 0; i < ringCount; i++) {
      const next = (i + 1) % ringCount;
      pushCliffTri(lowest[i], keelApex, lowest[next]);
    }
  }

  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPositions, 3));
  topGeo.setAttribute('normal', new THREE.Float32BufferAttribute(topNormals, 3));
  topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUvs, 2));
  topGeo.computeBoundingSphere();

  const cliffGeo = new THREE.BufferGeometry();
  cliffGeo.setAttribute('position', new THREE.Float32BufferAttribute(cliffPositions, 3));
  cliffGeo.setAttribute('aDepth', new THREE.Float32BufferAttribute(cliffDepths, 1));
  cliffGeo.computeVertexNormals();
  cliffGeo.computeBoundingSphere();

  return { topGeo, cliffGeo };
}

/**
 * Generates organic irregular rocky island polygons (in normalized 0..1000 space)
 * when a floating world (`slab-fel` or `slab-void`) has no explicit `mapFragments` SVG.
 */
function generateOrganicPlatePolygons(plateSpecs, seed = 'plates') {
  const rng = createRng(seed);
  const polygons = [];

  for (let p = 0; p < plateSpecs.length; p++) {
    const spec = plateSpecs[p];
    const verts = spec.verts || 28;
    const pts = [];
    const phaseA = rng() * Math.PI * 2;
    const phaseB = rng() * Math.PI * 2;
    const phaseC = rng() * Math.PI * 2;

    for (let i = 0; i < verts; i++) {
      const a = (i / verts) * Math.PI * 2;
      const jag =
        1.0 +
        Math.sin(a * 3.0 + phaseA) * 0.16 +
        Math.cos(a * 5.0 + phaseB) * 0.11 +
        Math.sin(a * 9.0 + phaseC) * 0.065;
      const rx = spec.rx * jag;
      const ry = spec.ry * jag;
      const px = Math.max(8, Math.min(992, spec.cx + Math.cos(a) * rx));
      const py = Math.max(8, Math.min(992, spec.cy + Math.sin(a) * ry));
      pts.push([px, py]);
    }
    polygons.push(pts);
  }
  return polygons;
}

// ── SPECIALIZED WORLD SHADER MATERIALS ───────────────────────────────────────

function createSlabTopMaterial(THREE, { sunDir, atmosphereColor = '#a66eff', accentColor = '#66ff99', tintMix = 0.0 }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: null },
      uHasMap: { value: 0.0 },
      uSunDir: { value: sunDir.clone() },
      uTime: { value: 0 },
      uAtmosphereColor: { value: new THREE.Color(atmosphereColor) },
      uAccentColor: { value: new THREE.Color(accentColor) },
      uTintMix: { value: tintMix },
      uScanPulse: { value: 0.0 },
    },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      void main() {
        vUv = uv;
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform vec3 uAtmosphereColor;
      uniform vec3 uAccentColor;
      uniform float uTintMix;
      uniform float uScanPulse;

      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;

      ${GLSL_WORLD_NOISE}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vWorldPos);

        vec3 albedo;
        if (uHasMap > 0.5) {
          albedo = texture2D(uMap, vUv).rgb;
        } else {
          float n = wFbm3D(vLocalPos * 0.008);
          albedo = mix(vec3(0.14, 0.12, 0.18), uAtmosphereColor * 0.55, smoothstep(0.3, 0.8, n));
        }

        // Rich top-down cosmic sunlight + atmospheric rim bounce so Atlas terrain pops clearly
        float NdotL = dot(N, L);
        float diffuse = 0.42 + 0.78 * smoothstep(-0.25, 0.85, NdotL);
        vec3 col = albedo * diffuse;

        // Subtle animated energy sheen & rim glow along viewing horizon
        float fresnel = pow(1.0 - abs(dot(N, V)), 3.2);
        col += uAtmosphereColor * fresnel * 0.34;
        if (uTintMix > 0.01) {
          float pulse = 0.5 + 0.5 * sin(uTime * 1.6 + length(vLocalPos.xz) * 0.01);
          col += uAccentColor * uTintMix * pulse * 0.14;
        }

        // Orbital Scan [F] holographic pulse compatibility
        if (uScanPulse > 0.001) {
          float wave = sin(length(vLocalPos.xz) * 0.055 - uTime * 8.0) * 0.5 + 0.5;
          col += vec3(0.32, 0.96, 1.0) * (0.28 + 0.45 * wave) * uScanPulse;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createSlabCliffMaterial(THREE, {
  sunDir,
  baseColor = '#1c1824',
  glowColor = '#3eff74',
  secondaryGlow = '#9c54ff',
  glowStrength = 1.0,
}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir.clone() },
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(baseColor) },
      uGlowColor: { value: new THREE.Color(glowColor) },
      uSecondaryGlow: { value: new THREE.Color(secondaryGlow) },
      uGlowStrength: { value: glowStrength },
    },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aDepth;
      varying float vDepth;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      void main() {
        vDepth = aDepth;
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uGlowColor;
      uniform vec3 uSecondaryGlow;
      uniform float uGlowStrength;

      varying float vDepth;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;

      ${GLSL_WORLD_NOISE}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Stratified dark basalt rock texture
        float strata = wFbm3D(vec3(vLocalPos.x * 0.008, vLocalPos.y * 0.032, vLocalPos.z * 0.008));
        float rock = wFbm3D(vLocalPos * 0.018);
        vec3 albedo = uBaseColor * (0.55 + strata * 0.65 + rock * 0.35);

        float diff = 0.24 + 0.78 * max(dot(N, L), 0.0);
        vec3 col = albedo * diff;

        // Glowing fel-magma / nether / void fissures carving through the rocky underside
        float crack = wRidged3D(vLocalPos * 0.015 + vec3(0.0, uTime * 0.04, 0.0));
        float vein = smoothstep(0.76, 0.94, crack) * (0.28 + 0.85 * vDepth);
        float pulse = 0.78 + 0.26 * sin(uTime * 2.0 + vDepth * 5.0 + crack * 8.0);
        vec3 energyCol = mix(uGlowColor, uSecondaryGlow, smoothstep(0.25, 0.85, strata));

        // Underbelly rim scatter from the cosmic vortex beneath
        float keelGlow = pow(clamp(vDepth, 0.0, 1.0), 1.9) * 0.35;
        float rim = pow(1.0 - abs(dot(N, V)), 3.0) * 0.25;

        col += energyCol * (vein * 1.45 * pulse + keelGlow) * uGlowStrength;
        col += uSecondaryGlow * rim * 0.45 * uGlowStrength;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Swirling translucent Twisting Nether / Fel Abyss / Dimensius Void Singularity vortex disc.
 */
function createVortexDiscMaterial(THREE, {
  colorA = '#8e38ff',
  colorB = '#2cffb2',
  coreColor = '#e8b5ff',
  darkCore = 0.0,
  opacity = 0.82,
}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uDarkCore: { value: darkCore },
      uOpacity: { value: opacity },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: darkCore > 0.5 ? THREE.NormalBlending : THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uCoreColor;
      uniform float uDarkCore;
      uniform float uOpacity;
      varying vec2 vUv;

      ${GLSL_WORLD_NOISE}

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float angle = atan(p.y, p.x);
        float twist = angle + log(r + 0.09) * 4.4 - uTime * 0.36;
        vec3 coord = vec3(cos(twist) * r * 3.6, sin(twist) * r * 3.6, uTime * 0.14);

        float swirl1 = wFbm3D(coord);
        float swirl2 = wRidged3D(coord * 1.85 - vec3(0.0, 0.0, uTime * 0.22));
        float arms = 0.5 + 0.5 * sin(twist * 3.0 + swirl1 * 3.5);
        float filaments = pow(clamp(swirl2, 0.0, 1.0), 2.1);

        float edgeFade = smoothstep(1.0, 0.24, r);
        vec3 col = mix(uColorA, uColorB, smoothstep(0.25, 0.82, swirl1));
        col += uCoreColor * filaments * 0.85;

        float intensity = (0.35 + arms * 0.48 + filaments * 0.72) * edgeFade;

        if (uDarkCore > 0.5) {
          // Dimensius Void Singularity: pitch-black event horizon + controlled violet accretion ring
          float horizon = smoothstep(0.26, 0.12, r);
          float photonRing = exp(-pow((r - 0.28) * 11.5, 2.0));
          col = mix(col * (0.68 + arms * 0.45) + uCoreColor * photonRing * 0.92, vec3(0.012, 0.003, 0.03), horizon);
          float alpha = clamp((intensity * 0.78 + photonRing * 0.76 + horizon * 0.94) * edgeFade * uOpacity, 0.0, 0.92);
          gl_FragColor = vec4(col, alpha);
        } else {
          float centerGlow = exp(-r * 3.4) * 0.42;
          col += uCoreColor * centerGlow;
          float alpha = clamp((intensity * 0.85 + centerGlow * 0.48) * uOpacity, 0.0, 0.84);
          gl_FragColor = vec4(col * alpha, alpha);
        }
      }
    `,
  });
}

/**
 * Molten golden-amber & emerald fel-core for Argus's exposed planetary heart,
 * matching the official WoW Legion in-game Argus skybox palette.
 */
function createArgusCoreMaterial(THREE) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFelColor: { value: new THREE.Color('#1ed960') },
      uAmberColor: { value: new THREE.Color('#ff9d22') },
      uHotColor: { value: new THREE.Color('#fff199') },
      uDeepColor: { value: new THREE.Color('#091a12') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vLocalPos = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uFelColor;
      uniform vec3 uAmberColor;
      uniform vec3 uHotColor;
      uniform vec3 uDeepColor;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      ${GLSL_WORLD_NOISE}

      void main() {
        float t = uTime * 0.18;
        float n1 = wFbm3D(vLocalPos * 4.4 + vec3(t, -t * 0.6, t * 0.4));
        float n2 = wRidged3D(vLocalPos * 8.2 - vec3(t * 0.7, t * 0.4, -t * 0.5));
        float crustPlates = smoothstep(0.32, 0.68, wFbm3D(vLocalPos * 6.5 + vec3(2.4, -1.8, 0.9)));
        float pulse = 0.86 + 0.14 * sin(uTime * 2.0 + n1 * 5.5);

        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);

        // Deep charred core crust streaked with blazing amber-gold & emerald fel plasma
        vec3 magma = mix(uFelColor, uAmberColor, smoothstep(0.28, 0.74, n1));
        vec3 col = mix(uDeepColor, magma, smoothstep(0.22, 0.78, n2) * (0.45 + 0.55 * crustPlates));
        col = mix(col, uHotColor, smoothstep(0.76, 0.97, n2) * 0.68);
        col += mix(uFelColor, uAmberColor, 0.45) * fresnel * 0.42;
        gl_FragColor = vec4(col * 0.94 * pulse, 1.0);
      }
    `,
  });
}

/**
 * Authentic Legion in-game Argus crust shader: unprojects `/src/argus-skybox.webp`
 * onto the precision-sculpted fractured `argusCrustMesh()` with beveled basalt
 * breach walls, detached tectonic plates, glowing fel/amber veins, and dual
 * emerald/cyan atmospheric limb scatter.
 */
function createArgusCrustMaterial(THREE, sunDir) {
  return new THREE.ShaderMaterial({
    uniforms: {
      skin: { value: null },
      hasSkin: { value: 0.0 },
      uSunDir: { value: sunDir.clone() },
      uTime: { value: 0 },
      uScanPulse: { value: 0.0 },
    },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 aModelPoint;
      attribute vec4 aMaterial;
      varying vec3 vModelPoint;
      varying vec4 vMaterial;
      varying vec3 vWorldNormal;
      varying vec3 vViewNormal;
      varying vec3 vWorldPos;
      void main() {
        vModelPoint = aModelPoint;
        vMaterial = aMaterial;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uScanPulse;
      varying vec3 vModelPoint;
      varying vec4 vMaterial;
      varying vec3 vWorldNormal;
      varying vec3 vViewNormal;
      varying vec3 vWorldPos;

      ${argusCrustShader}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 viewN = normalize(vViewNormal);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vWorldPos);

        float NdotL = dot(N, L);
        float shade = clamp(NdotL * 0.68 + 0.42, 0.14, 1.12);
        float face = vMaterial.w;
        vec3 source = face > 5.5 ? vMaterial.xyz : vModelPoint;
        vec3 stone = argusRock(source, viewN, shade, abs(face - 4.0) < 0.4 ? 1.0 : 0.0);

        // Stratified basalt fracture cliff walls descending into the breach (faces 5 & 7)
        if (abs(face - 5.0) < 0.4 || face > 6.5) {
          float radius = length(vModelPoint);
          float seams = crustNoise(source * 42.0);
          float bedding = 0.54 + 0.46 * sin(radius * 105.0 + seams * 7.0);
          float veins = 1.0 - smoothstep(0.012, 0.058, abs(crustNoise(source * 34.0 + seams) - 0.51));
          float pulse = 0.84 + 0.18 * sin(uTime * 2.1 + seams * 8.0);
          vec3 basalt = mix(vec3(0.060, 0.052, 0.082), stone * 0.72, 0.28) * (0.44 + shade * 0.48 + 0.24 * bedding);
          vec3 glowHue = mix(vec3(0.24, 0.68, 0.10), vec3(0.95, 0.54, 0.12), smoothstep(0.45, 0.82, seams));
          stone = basalt + glowHue * veins * (0.28 + 0.46 * bedding) * pulse;
        }

        // Detached breach plate tops & outer debris shards: darken slightly into Argus's charred-basalt silhouette
        if (abs(face - 6.0) < 0.4 || abs(face - 4.0) < 0.4) {
          stone = mix(vec3(0.08, 0.09, 0.11), stone, 0.70) * 0.78;
        }

        // Subtle animated glow along molten amber/fel wounds on the main shell
        if (face < 3.5 || abs(face - 6.0) < 0.4) {
          float glowLuma = max(stone.g - stone.b * 0.7, stone.r - stone.b * 0.9);
          float pulse = 1.0 + 0.08 * sin(uTime * 2.2 + vModelPoint.x * 6.0 + vModelPoint.y * 5.0);
          stone += stone * smoothstep(0.32, 0.72, glowLuma) * 0.16 * pulse;
        }

        // Dual emerald-fel & cyan-teal atmospheric limb scatter matching argus-skybox.webp
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        float cyanSide = smoothstep(-0.25, 0.62, -vModelPoint.x * 0.75 - vModelPoint.y * 0.55);
        vec3 limbCol = mix(vec3(0.22, 0.94, 0.36), vec3(0.14, 0.80, 0.94), cyanSide);
        stone += limbCol * fresnel * 0.36;

        if (uScanPulse > 0.001) {
          float scanBand = sin(vModelPoint.y * 42.0 - uTime * 8.0) * 0.5 + 0.5;
          stone += vec3(0.32, 0.96, 1.0) * (0.24 + 0.42 * scanBand) * uScanPulse;
        }

        gl_FragColor = vec4(stone, 1.0);
      }
    `,
  });
}

/**
 * Cleaved World interior sword-cut face: blends cleaved-world-core.webp with
 * intense violet-magenta Void-corrupted magma radiating from the planetary center.
 */
function createCleavedCutMaterial(THREE, sunDir) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uCoreMap: { value: null },
      uHasCoreMap: { value: 0.0 },
      uTime: { value: 0 },
      uSunDir: { value: sunDir.clone() },
      uScanPulse: { value: 0.0 },
    },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vLocalPos = position;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uCoreMap;
      uniform float uHasCoreMap;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uScanPulse;
      varying vec2 vUv;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;

      ${GLSL_WORLD_NOISE}

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);

        vec3 base = vec3(0.08, 0.03, 0.12);
        if (uHasCoreMap > 0.5) {
          base = texture2D(uCoreMap, vUv).rgb;
        }

        float t = uTime * 0.25;
        float veins = wRidged3D(vec3(p * 4.5, t));
        float swirl = wFbm3D(vec3(p * 3.0 - vec2(t * 0.3), t * 0.5));
        float coreHeat = exp(-r * 2.1);
        float magmaMask = smoothstep(0.60, 0.94, veins) * (1.0 - smoothstep(0.75, 1.0, r));
        float pulse = 0.85 + 0.18 * sin(uTime * 2.6 - r * 7.0);

        vec3 voidViolet = vec3(0.76, 0.28, 1.0);
        vec3 emberMagma = vec3(1.0, 0.36, 0.18);
        vec3 hotCore = mix(voidViolet, emberMagma, smoothstep(0.25, 0.78, swirl));

        // Charred obsidian rim transitioning to glowing Void-corrupted planetary core
        float crustRim = smoothstep(0.78, 0.98, r);
        vec3 col = mix(base * 0.65, vec3(0.06, 0.03, 0.08), crustRim * 0.72);
        col += hotCore * (coreHeat * 1.35 + magmaMask * 1.4) * pulse;
        col += vec3(1.0, 0.82, 1.0) * exp(-r * 5.2) * 0.95 * pulse;

        if (uScanPulse > 0.001) {
          col += vec3(0.35, 0.96, 1.0) * 0.45 * uScanPulse;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Rising crimson-gold Sargeras Star energy pillar for Seat of the Pantheon.
 */
function createTitanBeaconMaterial(THREE, colorA = '#ff4f38', colorB = '#ffe07d') {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float y = vUv.y;
        float vFade = smoothstep(0.0, 0.14, y) * smoothstep(1.0, 0.18, y);
        float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.75);
        float bands = 0.65 + 0.35 * sin(y * 24.0 - uTime * 5.2) * cos(vUv.x * 18.84 + uTime * 2.1);
        vec3 col = mix(uColorA, uColorB, smoothstep(0.15, 0.85, y) * 0.75 + 0.25 * bands);
        float alpha = clamp(vFade * edge * bands * 0.85, 0.0, 0.95);
        gl_FragColor = vec4(col * 1.4 * alpha, alpha);
      }
    `,
  });
}

// ── SHARED CELESTIAL ATTACHMENTS ─────────────────────────────────────────────

function buildPlanetaryRings(THREE, cfg, sunDir, quality, castPlanetShadow = true) {
  if (!cfg.ringColor && !cfg.rings) return null;

  const ringColor = cfg.rings?.color || cfg.ringColor || cfg.atmosphereColor || '#e8d79b';
  const innerR = cfg.radius * (cfg.rings?.inner || cfg.ringInnerScale || 1.38);
  const outerR = cfg.radius * (cfg.rings?.outer || cfg.ringOuterScale || 2.18);
  const opacity = cfg.rings?.opacity ?? 0.86;
  const tilt = cfg.rings?.tilt ?? (cfg.axialTilt ? cfg.axialTilt * 0.85 : 0.24);
  const segs = quality === 'mobile' ? 72 : 128;

  const ringGeo = new THREE.RingGeometry(innerR, outerR, segs, 4);
  const posAttr = ringGeo.attributes.position;
  const uvAttr = ringGeo.attributes.uv;

  // Override RingGeometry UVs strictly radially from innerR (u=0) to outerR (u=1)
  const denom = Math.max(0.001, outerR - innerR);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const r = Math.hypot(x, y);
    const u = Math.max(0, Math.min(1, (r - innerR) / denom));
    const v = (Math.atan2(y, x) + Math.PI) / (Math.PI * 2);
    uvAttr.setXY(i, u, v);
  }
  uvAttr.needsUpdate = true;
  ringGeo.rotateX(Math.PI / 2);

  const ringTex = createPlanetaryRingTexture(THREE, ringColor);
  const ringMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: ringTex },
      uSunDir: { value: sunDir.clone() },
      uPlanetRadius: { value: cfg.radius },
      uCastShadow: { value: castPlanetShadow ? 1.0 : 0.0 },
      uOpacity: { value: opacity },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vLocalPos = position;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uSunDir;
      uniform float uPlanetRadius;
      uniform float uCastShadow;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;

      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float alpha = tex.a * uOpacity;
        if (alpha < 0.01) discard;

        // Subtle cylindrical planet shadow cast onto the night-side of the rings
        float shadow = 1.0;
        if (uCastShadow > 0.5) {
          vec3 L = normalize(uSunDir);
          float along = dot(vLocalPos, L);
          if (along < 0.0) {
            vec3 perp = vLocalPos - L * along;
            float d = length(perp) / max(1.0, uPlanetRadius);
            shadow = mix(0.18, 1.0, smoothstep(0.92, 1.08, d));
          }
        }

        gl_FragColor = vec4(tex.rgb * shadow, alpha);
      }
    `,
  });

  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.z = tilt;
  return { mesh: ringMesh, material: ringMat };
}

function attachDualAtmosphereHalo(THREE, holder, cfg, sunDir, segs) {
  if (!cfg.atmosphereColor || (cfg.atmosphereIntensity ?? 1.0) <= 0.05) {
    return { atmoMat: null, outerAtmoMat: null };
  }

  const intensity = cfg.atmosphereIntensity || 1.0;
  const atmoMat = createAtmosphereHalo(THREE, cfg.atmosphereColor, intensity);
  if (atmoMat.uniforms?.uSunDir) atmoMat.uniforms.uSunDir.value.copy(sunDir);

  const innerHalo = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.radius * 1.032, segs, Math.round(segs * 0.75)),
    atmoMat,
  );
  holder.add(innerHalo);

  // Ultra-soft wide outer corona halo for monumental planetary curvature
  const outerAtmoMat = createAtmosphereHalo(THREE, cfg.atmosphereColor, intensity * 0.36);
  if (outerAtmoMat.uniforms?.uSunDir) outerAtmoMat.uniforms.uSunDir.value.copy(sunDir);

  const outerHalo = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.radius * 1.09, Math.max(24, Math.round(segs * 0.75)), Math.max(18, Math.round(segs * 0.55))),
    outerAtmoMat,
  );
  holder.add(outerHalo);

  return { atmoMat, outerAtmoMat };
}

function createOrbitingShatteredShards(THREE, cfg, quality, {
  countOverride = null,
  color = null,
  emissive = null,
  minDistScale = 1.14,
  maxDistScale = 1.52,
  flatBelt = false,
} = {}) {
  const shardCount = countOverride || (quality === 'mobile' ? 20 : 32);
  const isVoidWorld = Boolean(cfg.voidTorn) && !cfg.crackedFel;
  const shardGeo = new THREE.IcosahedronGeometry(1, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: color ?? (isVoidWorld ? 0x1e1630 : 0x1e1d22),
    emissive: emissive ?? (isVoidWorld ? 0x2c1452 : 0x0f3618),
    emissiveIntensity: 0.16,
    roughness: 0.9,
    metalness: 0.16,
  });

  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  const dummy = new THREE.Object3D();
  const rng = createRng(`${cfg.id}-shards`);

  for (let i = 0; i < shardCount; i++) {
    const a = (i / shardCount) * Math.PI * 2 + (rng() - 0.5) * 0.26;
    const elev = flatBelt ? (rng() - 0.5) * 0.32 : (rng() - 0.5) * 0.95;
    const dist = cfg.radius * (minDistScale + rng() * (maxDistScale - minDistScale));
    dummy.position.set(
      Math.cos(a) * Math.cos(elev) * dist,
      Math.sin(elev) * dist * (flatBelt ? 0.45 : 0.65),
      Math.sin(a) * Math.cos(elev) * dist,
    );
    dummy.rotation.set(rng() * 6.28, rng() * 6.28, rng() * 6.28);
    const sx = cfg.radius * (0.014 + rng() * 0.028);
    const sy = sx * (0.45 + rng() * 0.48);
    const sz = sx * (0.55 + rng() * 0.55);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    shardInst.setMatrixAt(i, dummy.matrix);
  }
  shardInst.instanceMatrix.needsUpdate = true;
  return shardInst;
}

function loadTextureSafe(THREE, texLoader, url, isSystemActive, onLoad, wrapRepeat = false) {
  if (!url || !texLoader) return;
  texLoader.load(
    url,
    (tex) => {
      if (isSystemActive && !isSystemActive()) return;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = wrapRepeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      onLoad(tex);
    },
    undefined,
    () => {},
  );
}

// ── SPECIALIZED RENDER-STYLE BUILDERS ────────────────────────────────────────

function buildArgusShattered({
  THREE,
  holder,
  cfg,
  sunDir,
  segs,
  quality,
  texLoader,
  isSystemActive,
}) {
  const animParts = {
    coreMat: null,
    coreMesh: null,
    debrisGroup: null,
    ringMat: null,
    hazeSprite: null,
  };

  // Orient Argus so the iconic Blizzard in-game skybox hemisphere (+Z) AND the sculpted upper-right breach face arriving ships!
  const argusGroup = new THREE.Group();
  argusGroup.rotation.set(0.16, -0.18, 0.06);
  holder.add(argusGroup);

  // 1. Inner molten golden-amber & emerald fel-core sphere seated inside the sculpted breach
  const coreMat = createArgusCoreMaterial(THREE);
  const coreMesh = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.radius * 0.69, Math.max(28, Math.round(segs * 0.7)), Math.max(20, Math.round(segs * 0.5))),
    coreMat,
  );
  argusGroup.add(coreMesh);
  animParts.coreMat = coreMat;
  animParts.coreMesh = coreMesh;

  // 2. Authentic sculpted Argus fractured crust mesh from src/argus-crust.js
  // (smooth harmonic breach contour + 3-band beveled basalt cliff walls + 3 detached plates + 14 faceted breach rocks)
  const rawVerts = argusCrustMesh();
  const vertCount = Math.floor(rawVerts.length / 10);
  const scale = cfg.radius / argusCrustRadius;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const modelPoints = new Float32Array(vertCount * 3);
  const materials = new Float32Array(vertCount * 4);

  for (let i = 0; i < vertCount; i++) {
    const src = i * 10;
    const p3 = i * 3;
    const p4 = i * 4;
    const px = rawVerts[src];
    const py = rawVerts[src + 1];
    const pz = rawVerts[src + 2];
    positions[p3] = px * scale;
    positions[p3 + 1] = py * scale;
    positions[p3 + 2] = pz * scale;
    normals[p3] = rawVerts[src + 3];
    normals[p3 + 1] = rawVerts[src + 4];
    normals[p3 + 2] = rawVerts[src + 5];
    modelPoints[p3] = px;
    modelPoints[p3 + 1] = py;
    modelPoints[p3 + 2] = pz;
    materials[p4] = rawVerts[src + 6];
    materials[p4 + 1] = rawVerts[src + 7];
    materials[p4 + 2] = rawVerts[src + 8];
    materials[p4 + 3] = rawVerts[src + 9];
  }

  const crustGeo = new THREE.BufferGeometry();
  crustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  crustGeo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  crustGeo.setAttribute('aModelPoint', new THREE.BufferAttribute(modelPoints, 3));
  crustGeo.setAttribute('aMaterial', new THREE.BufferAttribute(materials, 4));
  crustGeo.computeBoundingSphere();

  const planetMat = createArgusCrustMaterial(THREE, sunDir);
  const skyboxUrl = cfg.skyboxTexture || '/src/argus-skybox.webp';
  loadTextureSafe(THREE, texLoader, skyboxUrl, isSystemActive, (tex) => {
    // Match argus-crust.js raw WebGL skyUV vertical orientation (v=0 at top)
    tex.flipY = false;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    planetMat.uniforms.skin.value = tex;
    planetMat.uniforms.hasSkin.value = 1.0;
  }, false);

  const crustMesh = new THREE.Mesh(crustGeo, planetMat);
  argusGroup.add(crustMesh);

  // 3. Dual-layer emerald-teal orbital atmosphere halo
  const { atmoMat } = attachDualAtmosphereHalo(THREE, holder, cfg, sunDir, segs);

  // 4. Subtle outer charred basalt orbital shards drifting well beyond the breach for deep parallax
  const plateCount = 22;
  const debrisGroup = new THREE.Group();
  const plateGeo = new THREE.IcosahedronGeometry(1, 0);
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x1a1822,
    emissive: 0x0f381a,
    emissiveIntensity: 0.14,
    roughness: 0.92,
    metalness: 0.16,
  });
  const plateInst = new THREE.InstancedMesh(plateGeo, plateMat, plateCount);
  const dummy = new THREE.Object3D();
  const rng = createRng('argus-outer-shards');
  const breachDir = new THREE.Vector3(0.699, 0.711, 0.075).normalize();
  const upRef = new THREE.Vector3(0, 0, 1);
  const tangentA = new THREE.Vector3().crossVectors(upRef, breachDir).normalize();
  const tangentB = new THREE.Vector3().crossVectors(breachDir, tangentA).normalize();
  const dirVec = new THREE.Vector3();

  for (let i = 0; i < plateCount; i++) {
    const ringAngle = (i / plateCount) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const spread = 0.55 + rng() * 0.55;
    dirVec
      .copy(breachDir)
      .addScaledVector(tangentA, Math.cos(ringAngle) * spread)
      .addScaledVector(tangentB, Math.sin(ringAngle) * spread)
      .normalize();

    const dist = cfg.radius * (1.14 + rng() * 0.34);
    dummy.position.copy(dirVec).multiplyScalar(dist);
    dummy.lookAt(0, 0, 0);
    dummy.rotateX((rng() - 0.5) * 1.4);
    dummy.rotateY((rng() - 0.5) * 1.4);
    dummy.rotateZ(rng() * Math.PI * 2);

    const sx = cfg.radius * (0.012 + rng() * 0.022);
    const sy = sx * (0.55 + rng() * 0.45);
    const sz = sx * (0.42 + rng() * 0.38);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    plateInst.setMatrixAt(i, dummy.matrix);
  }
  plateInst.instanceMatrix.needsUpdate = true;
  debrisGroup.add(plateInst);
  argusGroup.add(debrisGroup);
  animParts.debrisGroup = debrisGroup;

  // 5. Subtle golden-emerald volumetric haze breathing out of the sculpted breach
  const hazeTex = createSoftGlowTexture(THREE, 'rgba(255, 214, 118, 0.44)', 'rgba(48, 224, 108, 0.22)', 'rgba(10, 48, 24, 0.0)');
  const hazeSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: hazeTex,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  hazeSprite.position.copy(breachDir).multiplyScalar(cfg.radius * 0.96);
  hazeSprite.scale.setScalar(cfg.radius * 1.18);
  argusGroup.add(hazeSprite);
  animParts.hazeSprite = hazeSprite;

  // 6. Optional planetary debris ring
  const ringObj = buildPlanetaryRings(THREE, cfg, sunDir, quality, true);
  if (ringObj) {
    holder.add(ringObj.mesh);
    animParts.ringMat = ringObj.material;
  }

  return {
    planetMat,
    atmoMat,
    cloudMesh: null,
    animParts,
    update(dt, elapsed) {
      planetMat.uniforms.uTime.value = elapsed;
      coreMat.uniforms.uTime.value = elapsed;
      coreMesh.rotation.y -= dt * 0.04;
      debrisGroup.rotation.y += dt * 0.006;
      const s = cfg.radius * (1.14 + Math.sin(elapsed * 1.4) * 0.06);
      hazeSprite.scale.setScalar(s);
    },
  };
}

function buildSlabOutland({
  THREE,
  holder,
  cfg,
  sunDir,
  quality,
  texLoader,
  isSystemActive,
}) {
  const animParts = {
    vortexMat: null,
    vortexMesh: null,
    cliffMat: null,
    outerRocks: null,
    ringMat: null,
  };

  const frag = mapFragments.outland;
  const polygons = frag.paths.map(parseSvgPolygon).filter((pts) => pts.length >= 3);
  const { topGeo, cliffGeo } = buildFloatingSlabGeometries(THREE, polygons, {
    imgWidth: frag.width,
    imgHeight: frag.height,
    crop: frag.crop,
    targetRadius: cfg.radius,
    depthScale: 0.44,
    seed: 'outland-slabs',
  });

  const slabRoot = new THREE.Group();
  // Tilt archipelago toward arriving camera so Hellfire, Zangarmarsh, Nagrand, Shadowmoon & Netherstorm display majestically
  slabRoot.rotation.x = 0.28;
  slabRoot.rotation.z = cfg.axialTilt || 0.14;
  holder.add(slabRoot);

  const planetMat = createSlabTopMaterial(THREE, {
    sunDir,
    atmosphereColor: cfg.atmosphereColor || '#a66eff',
    accentColor: '#52ffbe',
    tintMix: 0.25,
  });
  loadTextureSafe(THREE, texLoader, cfg.texture || '/src/adventure-outland.webp', isSystemActive, (tex) => {
    planetMat.uniforms.uMap.value = tex;
    planetMat.uniforms.uHasMap.value = 1.0;
  });

  const topMesh = new THREE.Mesh(topGeo, planetMat);
  slabRoot.add(topMesh);

  const cliffMat = createSlabCliffMaterial(THREE, {
    sunDir,
    baseColor: '#231932',
    glowColor: '#a85cff',
    secondaryGlow: '#32ffb2',
    glowStrength: 1.05,
  });
  const cliffMesh = new THREE.Mesh(cliffGeo, cliffMat);
  slabRoot.add(cliffMesh);
  animParts.cliffMat = cliffMat;

  // Floating outer archipelago rocks drifting around Outland's shattered perimeter
  const outerRocks = createOrbitingShatteredShards(THREE, cfg, quality, {
    countOverride: quality === 'mobile' ? 24 : 38,
    color: 0x322444,
    emissive: 0x5c2da6,
    minDistScale: 1.02,
    maxDistScale: 1.48,
    flatBelt: true,
  });
  slabRoot.add(outerRocks);
  animParts.outerRocks = outerRocks;

  // Massive swirling translucent Twisting Nether violet-emerald vortex disc billowing beneath Outland
  const vortexMat = createVortexDiscMaterial(THREE, {
    colorA: '#7c28e8',
    colorB: '#1ee6a8',
    coreColor: '#e0a6ff',
    darkCore: 0.0,
    opacity: 0.84,
  });
  const vortexMesh = new THREE.Mesh(new THREE.CircleGeometry(cfg.radius * 2.15, 72), vortexMat);
  vortexMesh.rotation.x = -Math.PI / 2;
  vortexMesh.position.y = -cfg.radius * 0.44;
  slabRoot.add(vortexMesh);
  animParts.vortexMat = vortexMat;
  animParts.vortexMesh = vortexMesh;

  const ringObj = buildPlanetaryRings(THREE, cfg, sunDir, quality, false);
  if (ringObj) {
    slabRoot.add(ringObj.mesh);
    animParts.ringMat = ringObj.material;
  }

  return {
    planetMat,
    atmoMat: null,
    cloudMesh: null,
    animParts,
    update(dt, elapsed) {
      vortexMat.uniforms.uTime.value = elapsed;
      cliffMat.uniforms.uTime.value = elapsed;
      vortexMesh.rotation.z += dt * 0.055;
      outerRocks.rotation.y += dt * 0.012;
      slabRoot.position.y = Math.sin(elapsed * 0.45) * (cfg.radius * 0.012);
    },
  };
}

function buildSlabFel({
  THREE,
  holder,
  cfg,
  sunDir,
  quality,
  texLoader,
  isSystemActive,
}) {
  const animParts = {
    cliffMat: null,
    vortexMat: null,
    vortexMesh: null,
    shards: null,
    ringMat: null,
  };

  const frag = cfg.fragmentKey ? mapFragments[cfg.fragmentKey] : null;
  let polygons;
  let imgWidth = 1000;
  let imgHeight = 1000;
  let crop = [40, 40, 920, 920];

  if (frag) {
    polygons = frag.paths.map(parseSvgPolygon).filter((pts) => pts.length >= 3);
    imgWidth = frag.width;
    imgHeight = frag.height;
    crop = frag.crop;
  } else {
    // Dramatic irregular jagged floating rocky island cluster (e.g. Highlord Kruul's Domain)
    polygons = generateOrganicPlatePolygons(
      [
        { cx: 500, cy: 500, rx: 330, ry: 275, verts: 32 },
        { cx: 190, cy: 320, rx: 95, ry: 78, verts: 16 },
        { cx: 825, cy: 360, rx: 92, ry: 80, verts: 16 },
        { cx: 245, cy: 745, rx: 88, ry: 72, verts: 16 },
        { cx: 770, cy: 730, rx: 105, ry: 76, verts: 16 },
        { cx: 515, cy: 170, rx: 82, ry: 58, verts: 14 },
      ],
      cfg.id,
    );
  }

  const { topGeo, cliffGeo } = buildFloatingSlabGeometries(THREE, polygons, {
    imgWidth,
    imgHeight,
    crop,
    targetRadius: cfg.radius,
    depthScale: 0.48,
    seed: `${cfg.id}-fel`,
  });

  const slabRoot = new THREE.Group();
  slabRoot.rotation.x = 0.24;
  slabRoot.rotation.z = cfg.axialTilt || 0.16;
  holder.add(slabRoot);

  const planetMat = createSlabTopMaterial(THREE, {
    sunDir,
    atmosphereColor: cfg.atmosphereColor || '#48ff74',
    accentColor: '#3eff74',
    tintMix: 0.35,
  });
  loadTextureSafe(THREE, texLoader, cfg.texture, isSystemActive, (tex) => {
    planetMat.uniforms.uMap.value = tex;
    planetMat.uniforms.uHasMap.value = 1.0;
  });

  const topMesh = new THREE.Mesh(topGeo, planetMat);
  slabRoot.add(topMesh);

  const cliffMat = createSlabCliffMaterial(THREE, {
    sunDir,
    baseColor: '#171c19',
    glowColor: '#3eff74',
    secondaryGlow: '#ff8a28',
    glowStrength: 1.35,
  });
  const cliffMesh = new THREE.Mesh(cliffGeo, cliffMat);
  slabRoot.add(cliffMesh);
  animParts.cliffMat = cliffMat;

  // Swirling emerald fel-abyssal energy beneath the shattered island
  const vortexMat = createVortexDiscMaterial(THREE, {
    colorA: '#139c44',
    colorB: '#58ff74',
    coreColor: '#d9ff70',
    darkCore: 0.0,
    opacity: 0.62,
  });
  const vortexMesh = new THREE.Mesh(new THREE.CircleGeometry(cfg.radius * 1.65, 64), vortexMat);
  vortexMesh.rotation.x = -Math.PI / 2;
  vortexMesh.position.y = -cfg.radius * 0.48;
  slabRoot.add(vortexMesh);
  animParts.vortexMat = vortexMat;
  animParts.vortexMesh = vortexMesh;

  if (cfg.shatteredShards) {
    const shards = createOrbitingShatteredShards(THREE, cfg, quality, {
      countOverride: quality === 'mobile' ? 18 : 28,
      color: 0x191f1c,
      emissive: 0x10401d,
      minDistScale: 1.06,
      maxDistScale: 1.46,
      flatBelt: true,
    });
    slabRoot.add(shards);
    animParts.shards = shards;
  }

  const ringObj = buildPlanetaryRings(THREE, cfg, sunDir, quality, false);
  if (ringObj) {
    slabRoot.add(ringObj.mesh);
    animParts.ringMat = ringObj.material;
  }

  return {
    planetMat,
    atmoMat: null,
    cloudMesh: null,
    animParts,
    update(dt, elapsed) {
      cliffMat.uniforms.uTime.value = elapsed;
      vortexMat.uniforms.uTime.value = elapsed;
      vortexMesh.rotation.z -= dt * 0.07;
      if (animParts.shards) animParts.shards.rotation.y += dt * 0.015;
    },
  };
}

function buildSlabVoid({
  THREE,
  holder,
  cfg,
  sunDir,
  quality,
  texLoader,
  isSystemActive,
}) {
  const animParts = {
    cliffMat: null,
    vortexMat: null,
    vortexMesh: null,
    crystalGroup: null,
    ringMat: null,
  };

  // Dramatic multi-plate shattered ethereal landmass (K'aresh & Telogrus Rift)
  const plateSpecs = [
    { cx: 500, cy: 495, rx: 245, ry: 215, verts: 28 }, // Central fractured continent
    { cx: 215, cy: 345, rx: 142, ry: 122, verts: 20 }, // Northwest broken plate
    { cx: 790, cy: 330, rx: 138, ry: 118, verts: 20 }, // Northeast broken plate
    { cx: 240, cy: 715, rx: 132, ry: 115, verts: 20 }, // Southwest broken plate
    { cx: 775, cy: 705, rx: 148, ry: 120, verts: 20 }, // Southeast broken plate
    { cx: 505, cy: 170, rx: 112, ry: 78, verts: 16 },  // Northern shard
    { cx: 495, cy: 830, rx: 105, ry: 72, verts: 16 },  // Southern shard
  ];
  const polygons = generateOrganicPlatePolygons(plateSpecs, `${cfg.id}-void-plates`);
  const { topGeo, cliffGeo } = buildFloatingSlabGeometries(THREE, polygons, {
    imgWidth: 1000,
    imgHeight: 1000,
    crop: [55, 75, 890, 850],
    targetRadius: cfg.radius,
    depthScale: 0.42,
    seed: `${cfg.id}-void`,
  });

  const slabRoot = new THREE.Group();
  slabRoot.rotation.x = 0.28;
  slabRoot.rotation.z = cfg.axialTilt || 0.14;
  holder.add(slabRoot);

  const planetMat = createSlabTopMaterial(THREE, {
    sunDir,
    atmosphereColor: cfg.atmosphereColor || '#9862ff',
    accentColor: '#c480ff',
    tintMix: 0.42,
  });
  loadTextureSafe(THREE, texLoader, cfg.texture, isSystemActive, (tex) => {
    planetMat.uniforms.uMap.value = tex;
    planetMat.uniforms.uHasMap.value = 1.0;
  });

  const topMesh = new THREE.Mesh(topGeo, planetMat);
  slabRoot.add(topMesh);

  const cliffMat = createSlabCliffMaterial(THREE, {
    sunDir,
    baseColor: '#19102b',
    glowColor: '#9c52ff',
    secondaryGlow: '#df8cff',
    glowStrength: 1.35,
  });
  const cliffMesh = new THREE.Mesh(cliffGeo, cliffMat);
  slabRoot.add(cliffMesh);
  animParts.cliffMat = cliffMat;

  // Swirling dark-violet Dimensius Void Singularity Vortex disc hovering beneath the broken plates
  const vortexMat = createVortexDiscMaterial(THREE, {
    colorA: '#3c0f7d',
    colorB: '#a44dff',
    coreColor: '#f0b8ff',
    darkCore: 1.0,
    opacity: 0.94,
  });
  const vortexMesh = new THREE.Mesh(new THREE.CircleGeometry(cfg.radius * 1.92, 72), vortexMat);
  vortexMesh.rotation.x = -Math.PI / 2;
  vortexMesh.position.y = -cfg.radius * 0.44;
  slabRoot.add(vortexMesh);
  animParts.vortexMat = vortexMat;
  animParts.vortexMesh = vortexMesh;

  // 32 orbiting dark obsidian-amethyst Void crystal shards
  const crystalCount = 32;
  const crystalGroup = new THREE.Group();
  const crystalGeo = new THREE.OctahedronGeometry(1, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x4b247c,
    emissive: 0x5c1ed4,
    emissiveIntensity: 0.38,
    roughness: 0.34,
    metalness: 0.72,
  });
  const crystalInst = new THREE.InstancedMesh(crystalGeo, crystalMat, crystalCount);
  const dummy = new THREE.Object3D();
  const rng = createRng(`${cfg.id}-amethyst-crystals`);

  for (let i = 0; i < crystalCount; i++) {
    const a = (i / crystalCount) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const dist = cfg.radius * (1.06 + rng() * 0.56);
    const yOff = (rng() - 0.45) * cfg.radius * 0.62;
    dummy.position.set(Math.cos(a) * dist, yOff, Math.sin(a) * dist);
    dummy.rotation.set((rng() - 0.5) * 0.8, rng() * Math.PI * 2, (rng() - 0.5) * 0.8);
    const s = cfg.radius * (0.022 + rng() * 0.036);
    dummy.scale.set(s * 0.48, s * 1.55, s * 0.48);
    dummy.updateMatrix();
    crystalInst.setMatrixAt(i, dummy.matrix);
  }
  crystalInst.instanceMatrix.needsUpdate = true;
  crystalGroup.add(crystalInst);
  slabRoot.add(crystalGroup);
  animParts.crystalGroup = crystalGroup;

  const ringObj = buildPlanetaryRings(THREE, cfg, sunDir, quality, false);
  if (ringObj) {
    slabRoot.add(ringObj.mesh);
    animParts.ringMat = ringObj.material;
  }

  return {
    planetMat,
    atmoMat: null,
    cloudMesh: null,
    animParts,
    update(dt, elapsed) {
      cliffMat.uniforms.uTime.value = elapsed;
      vortexMat.uniforms.uTime.value = elapsed;
      vortexMesh.rotation.z -= dt * 0.085;
      crystalGroup.rotation.y += dt * 0.045;
      crystalGroup.position.y = Math.sin(elapsed * 0.7) * (cfg.radius * 0.018);
    },
  };
}

function buildCleavedWorld({
  THREE,
  holder,
  cfg,
  sunDir,
  segs,
  quality,
  texLoader,
  isSystemActive,
}) {
  const animParts = {
    cutMat: null,
    chasmCore: null,
    cleftFragments: null,
    ringMat: null,
  };

  // Tilted diagonal sword-cut assembly (Sargeras's fateful blade strike)
  const cleavedGroup = new THREE.Group();
  cleavedGroup.rotation.z = 0.56;
  cleavedGroup.rotation.x = 0.18;
  holder.add(cleavedGroup);

  const planetMat = createPlanetMaterial(THREE, { ...cfg, hasClouds: false, voidTorn: true }, null);
  if (planetMat.uniforms?.uSunDir) planetMat.uniforms.uSunDir.value.copy(sunDir);
  loadTextureSafe(THREE, texLoader, cfg.texture, isSystemActive, (tex) => {
    planetMat.uniforms.uMap.value = tex;
    planetMat.uniforms.uHasMap.value = 1.0;
  }, true);

  const cutMat = createCleavedCutMaterial(THREE, sunDir);
  loadTextureSafe(THREE, texLoader, cfg.coreTexture || '/src/cleaved-world-core.webp', isSystemActive, (tex) => {
    cutMat.uniforms.uCoreMap.value = tex;
    cutMat.uniforms.uHasCoreMap.value = 1.0;
  });
  animParts.cutMat = cutMat;

  const halfSep = cfg.radius * 0.12; // Total separation between hemispheres = radius * 0.24
  const halfSegsY = Math.max(16, Math.round(segs * 0.42));

  // Helper to build a craggy displaced circular cut-face cap
  const buildJaggedCutFace = (faceDirY, seedTag) => {
    const capGeo = new THREE.RingGeometry(0.01, cfg.radius * 0.996, segs, 10);
    const p = capGeo.attributes.position;
    const uv = capGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const rNorm = Math.hypot(x, y) / cfg.radius;
      const n = fbmCPU(x * 0.009 + seedTag, y * 0.009 - seedTag, seedTag * 2.1);
      // Interior jagged sword-shear relief that tapers smoothly to 0 at the outer rim
      const relief = (n - 0.5) * cfg.radius * 0.085 * (1.0 - Math.pow(rNorm, 3.0));
      p.setZ(i, relief * faceDirY);
      uv.setXY(i, x / (cfg.radius * 2) + 0.5, y / (cfg.radius * 2) + 0.5);
    }
    p.needsUpdate = true;
    uv.needsUpdate = true;
    capGeo.rotateX(faceDirY > 0 ? -Math.PI / 2 : Math.PI / 2);
    capGeo.computeVertexNormals();
    return new THREE.Mesh(capGeo, cutMat);
  };

  // Upper Hemisphere (pushed +halfSep along local Y)
  const upperHalf = new THREE.Group();
  upperHalf.position.y = halfSep;
  const upperShell = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.radius, segs, halfSegsY, 0, Math.PI * 2, 0, Math.PI * 0.5),
    planetMat,
  );
  const upperCap = buildJaggedCutFace(-1, 1.7);
  upperHalf.add(upperShell, upperCap);
  cleavedGroup.add(upperHalf);

  // Lower Hemisphere (pushed -halfSep along local Y)
  const lowerHalf = new THREE.Group();
  lowerHalf.position.y = -halfSep;
  const lowerShell = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.radius, segs, halfSegsY, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
    planetMat,
  );
  const lowerCap = buildJaggedCutFace(1, 5.3);
  lowerHalf.add(lowerShell, lowerCap);
  cleavedGroup.add(lowerHalf);

  // Glowing Void-magma chasm plasma core between the two separated hemispheres
  const chasmCoreMat = createVortexDiscMaterial(THREE, {
    colorA: '#b538ff',
    colorB: '#ff5230',
    coreColor: '#ffd4ff',
    darkCore: 0.0,
    opacity: 0.72,
  });
  const chasmCore = new THREE.Mesh(new THREE.CircleGeometry(cfg.radius * 0.94, 56), chasmCoreMat);
  chasmCore.rotation.x = -Math.PI / 2;
  cleavedGroup.add(chasmCore);
  animParts.chasmCore = chasmCore;

  // 36 tumbling dark basalt rock fragments floating right inside the equatorial cleft!
  const cleftCount = 36;
  const cleftGroup = new THREE.Group();
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x1b1424,
    emissive: 0x3b125c,
    emissiveIntensity: 0.22,
    roughness: 0.9,
    metalness: 0.16,
  });
  const rng = createRng('cleaved-cleft-fragments');
  const cleftRocks = [];

  for (let i = 0; i < cleftCount; i++) {
    const a = (i / cleftCount) * Math.PI * 2 + (rng() - 0.5) * 0.3;
    const rad = cfg.radius * (0.34 + rng() * 0.82);
    const yOff = (rng() - 0.5) * (halfSep * 1.42);
    const mesh = new THREE.Mesh(rockGeo, rockMat);
    mesh.position.set(Math.cos(a) * rad, yOff, Math.sin(a) * rad);
    mesh.rotation.set(rng() * 6.28, rng() * 6.28, rng() * 6.28);
    const s = cfg.radius * (0.012 + rng() * 0.025);
    mesh.scale.set(s * (0.7 + rng() * 0.55), s * (0.45 + rng() * 0.45), s * (0.6 + rng() * 0.55));
    cleftGroup.add(mesh);
    cleftRocks.push({
      mesh,
      spinX: (rng() - 0.5) * 0.5,
      spinY: (rng() - 0.5) * 0.6,
    });
  }
  cleavedGroup.add(cleftGroup);
  animParts.cleftFragments = cleftGroup;

  // Subtle violet-crimson outer atmospheric halo
  const { atmoMat } = attachDualAtmosphereHalo(THREE, holder, cfg, sunDir, segs);

  const ringObj = buildPlanetaryRings(THREE, cfg, sunDir, quality, false);
  if (ringObj) {
    cleavedGroup.add(ringObj.mesh);
    animParts.ringMat = ringObj.material;
  }

  return {
    planetMat,
    atmoMat,
    cloudMesh: null,
    animParts,
    update(dt, elapsed) {
      cutMat.uniforms.uTime.value = elapsed;
      if (planetMat.uniforms?.uScanPulse) {
        cutMat.uniforms.uScanPulse.value = planetMat.uniforms.uScanPulse.value;
      }
      chasmCoreMat.uniforms.uTime.value = elapsed;
      chasmCore.rotation.z += dt * 0.14;
      cleftGroup.rotation.y += dt * 0.025;
      for (let i = 0; i < cleftRocks.length; i++) {
        const r = cleftRocks[i];
        r.mesh.rotation.x += r.spinX * dt;
        r.mesh.rotation.y += r.spinY * dt;
      }
    },
  };
}

function buildTitanDais({
  THREE,
  holder,
  cfg,
  sunDir,
  quality,
  texLoader,
  isSystemActive,
}) {
  const animParts = {
    armillaryRings: [],
    beaconMat: null,
    beaconCrown: null,
    ringMat: null,
  };

  const daisRoot = new THREE.Group();
  // Tilt slightly so the circular Titan floor, 7 thrones, and Sargeras beacon greet the arriving ship
  daisRoot.rotation.x = 0.22;
  daisRoot.rotation.z = cfg.axialTilt || 0.06;
  holder.add(daisRoot);

  const R = cfg.radius;
  const daisH = R * 0.22;

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xe6dcc4,
    emissive: 0x262014,
    emissiveIntensity: 0.34,
    roughness: 0.34,
    metalness: 0.26,
  });
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x262b3a,
    emissive: 0x101828,
    emissiveIntensity: 0.32,
    roughness: 0.42,
    metalness: 0.65,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd56e,
    emissive: 0x7c5514,
    emissiveIntensity: 0.46,
    roughness: 0.22,
    metalness: 0.88,
  });
  const arcaneGoldMat = new THREE.MeshBasicMaterial({
    color: 0x9cf4ff,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
  });

  // 1. Monumental circular Titan marble dais pedestal
  const daisBase = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R * 0.62, daisH, 64),
    marbleMat,
  );
  daisRoot.add(daisBase);

  // Tapered stepped golden-marble underside spire
  const underSpire = new THREE.Mesh(
    new THREE.ConeGeometry(R * 0.60, R * 0.56, 32),
    marbleMat,
  );
  underSpire.rotation.x = Math.PI;
  underSpire.position.y = -daisH * 0.5 - R * 0.28;
  daisRoot.add(underSpire);

  // Ornate gilded rim collar around the dais perimeter
  const rimCollar = new THREE.Mesh(
    new THREE.TorusGeometry(R * 1.005, R * 0.028, 12, 72),
    goldMat,
  );
  rimCollar.rotation.x = Math.PI / 2;
  rimCollar.position.y = daisH * 0.48;
  daisRoot.add(rimCollar);

  // Top circular floor mapped cleanly with seat-of-the-pantheon-map.webp!
  const planetMat = createSlabTopMaterial(THREE, {
    sunDir,
    atmosphereColor: cfg.atmosphereColor || '#ffd978',
    accentColor: '#ffe082',
    tintMix: 0.22,
  });
  loadTextureSafe(THREE, texLoader, cfg.texture || '/src/seat-of-the-pantheon-map.webp', isSystemActive, (tex) => {
    planetMat.uniforms.uMap.value = tex;
    planetMat.uniforms.uHasMap.value = 1.0;
  });

  const floorDisc = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 64), planetMat);
  floorDisc.rotation.x = -Math.PI / 2;
  floorDisc.position.y = daisH * 0.5 + 1.5;
  daisRoot.add(floorDisc);

  // 2. 7 sculpted gilded-alabaster & obsidian Titan throne alcoves around the outer rim
  const throneCount = 7;
  const plinthBaseGeo = new THREE.CylinderGeometry(R * 0.115, R * 0.135, R * 0.05, 8);
  const plinthStepGeo = new THREE.BoxGeometry(R * 0.15, R * 0.045, R * 0.12);
  const seatBackGeo = new THREE.BoxGeometry(R * 0.105, R * 0.28, R * 0.036);
  const pillarGeo = new THREE.CylinderGeometry(R * 0.017, R * 0.025, R * 0.34, 8);
  const wingTrimGeo = new THREE.BoxGeometry(R * 0.032, R * 0.22, R * 0.028);
  const archHaloGeo = new THREE.TorusGeometry(R * 0.072, R * 0.011, 8, 24, Math.PI);
  const orbGeo = new THREE.OctahedronGeometry(R * 0.026, 1);

  for (let i = 0; i < throneCount; i++) {
    const angle = (i / throneCount) * Math.PI * 2;
    const throne = new THREE.Group();
    const tr = R * 0.84;
    throne.position.set(Math.cos(angle) * tr, daisH * 0.5, Math.sin(angle) * tr);
    throne.lookAt(0, daisH * 0.5, 0);

    // Tiered alabaster & obsidian seat pedestal
    const plinthBase = new THREE.Mesh(plinthBaseGeo, marbleMat);
    plinthBase.position.y = R * 0.025;
    throne.add(plinthBase);

    const plinthStep = new THREE.Mesh(plinthStepGeo, obsidianMat);
    plinthStep.position.set(0, R * 0.068, -R * 0.01);
    throne.add(plinthStep);

    // Sculpted dark-obsidian throne back bordered by twin fluted alabaster-gold pillars
    const seatBack = new THREE.Mesh(seatBackGeo, obsidianMat);
    seatBack.position.set(0, R * 0.21, -R * 0.044);
    throne.add(seatBack);

    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, marbleMat);
      pillar.position.set(side * R * 0.068, R * 0.215, -R * 0.034);
      throne.add(pillar);

      const wingTrim = new THREE.Mesh(wingTrimGeo, goldMat);
      wingTrim.position.set(side * R * 0.082, R * 0.28, -R * 0.038);
      wingTrim.rotation.z = -side * 0.24;
      throne.add(wingTrim);
    }

    // Gilded Titan arch crown + luminous constellation orb suspended at throne apex
    const archHalo = new THREE.Mesh(archHaloGeo, goldMat);
    archHalo.position.set(0, R * 0.34, -R * 0.036);
    throne.add(archHalo);

    const orb = new THREE.Mesh(orbGeo, arcaneGoldMat);
    orb.position.set(0, R * 0.355, -R * 0.024);
    throne.add(orb);

    daisRoot.add(throne);
  }

  // 3. 3 sleek counter-rotating golden Titan astrolabe armillary rings (refined thin profile so thrones stay unobstructed)
  const armillarySpecs = [
    { radius: R * 1.26, tube: R * 0.010, tiltX: 0.36, tiltZ: 0.22, speedY: 0.14, speedX: 0.05 },
    { radius: R * 1.50, tube: R * 0.009, tiltX: -0.52, tiltZ: 0.42, speedY: -0.11, speedX: 0.07 },
    { radius: R * 1.74, tube: R * 0.008, tiltX: 0.72, tiltZ: -0.32, speedY: 0.08, speedX: -0.06 },
  ];

  for (let i = 0; i < armillarySpecs.length; i++) {
    const s = armillarySpecs[i];
    const ringGroup = new THREE.Group();
    ringGroup.rotation.set(s.tiltX, i * 0.9, s.tiltZ);

    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(s.radius, s.tube, 12, quality === 'mobile' ? 56 : 96),
      goldMat,
    );
    ringGroup.add(torus);

    // 4 luminous astral marker orbs mounted on each armillary ring
    const nodeGeo = new THREE.OctahedronGeometry(s.tube * 2.4, 0);
    for (let n = 0; n < 4; n++) {
      const a = (n / 4) * Math.PI * 2;
      const node = new THREE.Mesh(nodeGeo, arcaneGoldMat);
      node.position.set(Math.cos(a) * s.radius, Math.sin(a) * s.radius, 0);
      ringGroup.add(node);
    }

    daisRoot.add(ringGroup);
    animParts.armillaryRings.push({ group: ringGroup, speedY: s.speedY, speedX: s.speedX });
  }

  // 4. Blazing crimson-gold Sargeras Star beacon pillar rising from the center
  const beaconMat = createTitanBeaconMaterial(THREE, '#ff4530', '#ffe280');
  const beaconH = R * 2.15;
  const beaconMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(R * 0.038, R * 0.14, beaconH, 24, 1, true),
    beaconMat,
  );
  beaconMesh.position.y = daisH * 0.5 + beaconH * 0.5;
  daisRoot.add(beaconMesh);
  animParts.beaconMat = beaconMat;

  // Crimson-gold Sargeras Star orb crown hovering atop the beacon
  const starTex = createSoftGlowTexture(THREE, '#fff8d4', 'rgba(255, 118, 62, 0.85)', 'rgba(180, 24, 24, 0.18)');
  const beaconCrown = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: starTex,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  beaconCrown.position.y = daisH * 0.5 + beaconH * 0.72;
  beaconCrown.scale.setScalar(R * 0.78);
  daisRoot.add(beaconCrown);
  animParts.beaconCrown = beaconCrown;

  const ringObj = buildPlanetaryRings(THREE, cfg, sunDir, quality, false);
  if (ringObj) {
    daisRoot.add(ringObj.mesh);
    animParts.ringMat = ringObj.material;
  }

  return {
    planetMat,
    atmoMat: null,
    cloudMesh: null,
    animParts,
    update(dt, elapsed) {
      beaconMat.uniforms.uTime.value = elapsed;
      for (let i = 0; i < animParts.armillaryRings.length; i++) {
        const ar = animParts.armillaryRings[i];
        ar.group.rotation.y += ar.speedY * dt;
        ar.group.rotation.x += ar.speedX * dt;
      }
      const pulse = 0.72 + Math.sin(elapsed * 2.6) * 0.10;
      beaconCrown.scale.setScalar(R * pulse);
    },
  };
}

function buildSanctuaryIsle({
  THREE,
  holder,
  cfg,
  sunDir,
  texLoader,
  isSystemActive,
}) {
  const animParts = {
    haloA: null,
    haloB: null,
    keelMat: null,
  };

  const isleRoot = new THREE.Group();
  isleRoot.rotation.x = 0.24;
  isleRoot.rotation.z = cfg.axialTilt || 0.06;
  holder.add(isleRoot);

  const R = cfg.radius;
  const accentHex = cfg.atmosphereColor || '#ffe494';

  // Sculpted stone terrace rim
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd2cbb8,
    roughness: 0.42,
    metalness: 0.45,
  });
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R * 0.86, R * 0.16, 48),
    rimMat,
  );
  isleRoot.add(platform);

  // Top sanctuary map artwork
  const planetMat = createSlabTopMaterial(THREE, {
    sunDir,
    atmosphereColor: accentHex,
    accentColor: accentHex,
    tintMix: 0.25,
  });
  loadTextureSafe(THREE, texLoader, cfg.texture, isSystemActive, (tex) => {
    planetMat.uniforms.uMap.value = tex;
    planetMat.uniforms.uHasMap.value = 1.0;
  });

  const topDisc = new THREE.Mesh(new THREE.CircleGeometry(R * 0.97, 48), planetMat);
  topDisc.rotation.x = -Math.PI / 2;
  topDisc.position.y = R * 0.082;
  isleRoot.add(topDisc);

  // Glowing translucent crystalline keel underneath
  const keelMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.78,
    roughness: 0.16,
    metalness: 0.35,
  });
  const mainKeel = new THREE.Mesh(new THREE.ConeGeometry(R * 0.84, R * 0.92, 9), keelMat);
  mainKeel.rotation.x = Math.PI;
  mainKeel.position.y = -R * 0.08 - R * 0.46;
  isleRoot.add(mainKeel);

  // Secondary surrounding crystal spires under the rim
  const subKeelGeo = new THREE.ConeGeometry(R * 0.22, R * 0.56, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sub = new THREE.Mesh(subKeelGeo, keelMat);
    sub.rotation.x = Math.PI;
    sub.position.set(Math.cos(a) * R * 0.62, -R * 0.32, Math.sin(a) * R * 0.62);
    isleRoot.add(sub);
  }
  animParts.keelMat = keelMat;

  // Twin delicate counter-rotating energy halo rings
  const haloMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const haloA = new THREE.Mesh(new THREE.TorusGeometry(R * 1.18, R * 0.015, 8, 64), haloMat);
  haloA.rotation.set(Math.PI * 0.42, 0.25, 0);
  const haloB = new THREE.Mesh(new THREE.TorusGeometry(R * 1.38, R * 0.012, 8, 64), haloMat);
  haloB.rotation.set(-Math.PI * 0.36, -0.4, 0.3);
  isleRoot.add(haloA, haloB);
  animParts.haloA = haloA;
  animParts.haloB = haloB;

  return {
    planetMat,
    atmoMat: null,
    cloudMesh: null,
    animParts,
    update(dt, elapsed) {
      haloA.rotation.z += dt * 0.24;
      haloB.rotation.z -= dt * 0.19;
      haloB.rotation.y += dt * 0.11;
      keelMat.emissiveIntensity = 0.65 + Math.sin(elapsed * 1.8) * 0.18;
    },
  };
}

function buildStation({
  THREE,
  holder,
  cfg,
  gltfLoader,
  meshoptReady,
  isSystemActive,
  cloneSkinnedScene,
  computeVisualBounds,
}) {
  const animParts = {
    beaconRingA: null,
    beaconRingB: null,
  };

  const accentHex = cfg.atmosphereColor || '#b97aff';
  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(cfg.radius * 0.52, 1),
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.72,
      metalness: 0.75,
      roughness: 0.22,
    }),
  );

  const ringMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const beaconRingA = new THREE.Mesh(
    new THREE.TorusGeometry(cfg.radius * 0.94, cfg.radius * 0.036, 8, 48),
    ringMat,
  );
  beaconRingA.rotation.x = Math.PI * 0.38;

  const beaconRingB = new THREE.Mesh(
    new THREE.TorusGeometry(cfg.radius * 1.18, cfg.radius * 0.022, 8, 48),
    ringMat,
  );
  beaconRingB.rotation.set(-Math.PI * 0.32, 0.45, 0);

  holder.add(beacon, beaconRingA, beaconRingB);
  animParts.beaconRingA = beaconRingA;
  animParts.beaconRingB = beaconRingB;

  if (cfg.modelUrl && gltfLoader) {
    Promise.resolve(meshoptReady).then(() => {
      gltfLoader.load(
        cfg.modelUrl,
        (gltf) => {
          if (!gltf?.scene || (isSystemActive && !isSystemActive())) return;
          const m = cloneSkinnedScene ? cloneSkinnedScene(THREE, gltf.scene) : gltf.scene.clone(true);
          const b = computeVisualBounds
            ? computeVisualBounds(THREE, m)
            : new THREE.Box3().setFromObject(m);
          const sz = b.getSize(new THREE.Vector3());
          const c = b.getCenter(new THREE.Vector3());
          const sf = (cfg.radius * 2.1) / Math.max(sz.x, sz.y, sz.z, 0.01);
          m.position.sub(c);
          m.traverse((ch) => {
            if (ch.isMesh) ch.frustumCulled = false;
          });
          const pivot = new THREE.Group();
          pivot.scale.setScalar(sf);
          pivot.add(m);
          holder.remove(beacon);
          holder.add(pivot);
        },
        undefined,
        () => {},
      );
    });
  }

  return {
    planetMat: null,
    atmoMat: null,
    cloudMesh: null,
    animParts,
    update(dt) {
      beaconRingA.rotation.z += dt * 0.35;
      beaconRingB.rotation.z -= dt * 0.24;
      beaconRingB.rotation.y += dt * 0.14;
    },
  };
}

function buildSphereWorld({
  THREE,
  holder,
  cfg,
  sunDir,
  segs,
  quality,
  texLoader,
  gltfLoader,
  meshoptReady,
  isSystemActive,
  cloneSkinnedScene,
  computeVisualBounds,
  createAzerothSurfaceTexture,
  createAtlasClippedWorldTexture,
  rgbSurfaceToTexture,
  loadMoonSurface,
  loadOrbTexture,
}) {
  const animParts = {
    cloudMat: null,
    shards: null,
    ringMat: null,
  };

  // Disable surface-baked clouds when we mount a real separate 3D floating cloud shell;
  // Enable warm golden/arcane night-side city lights for Azeroth & pristine inhabited worlds
  const isInhabitedWorld = cfg.id === 'azeroth'
    || (cfg.type === 'pristine' && !cfg.crackedFel && !cfg.voidTorn);
  const cityLightsConfig = cfg.cityLights !== undefined
    ? { cityLights: cfg.cityLights }
    : (isInhabitedWorld
      ? {
          cityLights: cfg.id === 'azeroth' ? 1.0 : (cfg.hasOceans ? 0.85 : 0.62),
          cityColor: cfg.cityColor || '#ffbc58',
          cityAccent: cfg.cityAccent || (cfg.id === 'azeroth' ? '#8ce0ff' : '#ffe39a'),
        }
      : { cityLights: 0.0 });
  const planetMat = createPlanetMaterial(THREE, { ...cfg, ...cityLightsConfig, hasClouds: false }, null);
  if (planetMat.uniforms?.uSunDir) {
    planetMat.uniforms.uSunDir.value.copy(sunDir);
  }

  const planetMesh = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.radius, segs, Math.round(segs * 0.75)),
    planetMat,
  );
  planetMesh.rotation.z = cfg.axialTilt || 0;
  if (cfg.id === 'azeroth') {
    // Orient Kalimdor (Burning Teldrassil + Sword of Sargeras), Maelstrom & Eastern Kingdoms toward player spawn
    planetMesh.rotation.y = -Math.PI * 0.30;
  }
  holder.add(planetMesh);

  const applyPlanetTexture = (tex) => {
    if (!tex || !planetMat?.uniforms?.uMap) return;
    planetMat.uniforms.uMap.value = tex;
    planetMat.uniforms.uHasMap.value = 1.0;
  };

  if ((cfg.atlasSurface === 'azeroth' || cfg.proceduralSurface === 'azeroth') && createAzerothSurfaceTexture) {
    applyPlanetTexture(createAzerothSurfaceTexture(THREE));
  } else if (cfg.atlasSurface && cfg.texture && createAtlasClippedWorldTexture) {
    applyPlanetTexture(createAtlasClippedWorldTexture(THREE, cfg.atlasSurface, cfg.texture));
  } else if (cfg.atlasMoon && loadMoonSurface) {
    loadMoonSurface(cfg.atlasMoon)
      .then((surface) => {
        if (isSystemActive && !isSystemActive()) return;
        const moonTex = rgbSurfaceToTexture?.(THREE, surface);
        if (moonTex) applyPlanetTexture(moonTex);
      })
      .catch(() => {});
  } else if (cfg.atlasOrb && loadOrbTexture) {
    loadOrbTexture(cfg.atlasOrb)
      .then((surface) => {
        if (isSystemActive && !isSystemActive()) return;
        const orbTex = rgbSurfaceToTexture?.(THREE, surface);
        if (orbTex) applyPlanetTexture(orbTex);
      })
      .catch(() => {});
  } else if (cfg.texture) {
    loadTextureSafe(THREE, texLoader, cfg.texture, isSystemActive, applyPlanetTexture, true);
  }

  // Dedicated floating 3D rotating cloud deck shell (radius * 1.016)
  let cloudMesh = null;
  if (cfg.hasClouds) {
    const cloudTint = new THREE.Color('#ffffff');
    if (cfg.atmosphereColor) {
      cloudTint.lerp(new THREE.Color(cfg.atmosphereColor), 0.18);
    }
    const cloudMat = createCloudDeckMaterial(THREE, `#${cloudTint.getHexString()}`);
    if (cloudMat.uniforms?.uSunDir) {
      cloudMat.uniforms.uSunDir.value.copy(sunDir);
    }
    cloudMesh = new THREE.Mesh(
      new THREE.SphereGeometry(cfg.radius * 1.016, segs, Math.round(segs * 0.75)),
      cloudMat,
    );
    cloudMesh.rotation.z = cfg.axialTilt || 0;
    holder.add(cloudMesh);
    animParts.cloudMat = cloudMat;
  }

  // Double-layer atmospheric glow (inner crisp radius * 1.032 + outer soft corona radius * 1.09)
  const { atmoMat } = attachDualAtmosphereHalo(THREE, holder, cfg, sunDir, segs);

  // Textured radial Cassini planetary rings
  const ringObj = buildPlanetaryRings(THREE, cfg, sunDir, quality, true);
  if (ringObj) {
    holder.add(ringObj.mesh);
    animParts.ringMat = ringObj.material;
  }

  // Orbiting shattered basalt/void shards
  if (cfg.shatteredShards) {
    const shards = createOrbitingShatteredShards(THREE, cfg, quality);
    holder.add(shards);
    animParts.shards = shards;
  }

  // Iconic Azeroth 3D orbital landmarks (Burning Teldrassil world-tree fire/smoke plume + Giant Sword of Sargeras in Silithus)
  let azerothLandmarks = null;
  if (cfg.id === 'azeroth') {
    azerothLandmarks = attachAzerothIconicLandmarks(THREE, planetMesh, cfg.radius, {
      gltfLoader,
      meshoptReady,
      isSystemActive,
      cloneSkinnedScene,
      computeVisualBounds,
    });
  }

  return {
    planetMat,
    atmoMat,
    cloudMesh,
    animParts,
    update(dt, elapsed) {
      if (cloudMesh && animParts.cloudMat) {
        animParts.cloudMat.uniforms.uTime.value = elapsed;
        cloudMesh.rotation.y += dt * 0.011;
      }
      if (animParts.shards) {
        animParts.shards.rotation.y += dt * 0.009;
      }
      if (azerothLandmarks) {
        azerothLandmarks.update(dt, elapsed);
      }
    },
  };
}

/**
 * Converts equirectangular canvas UV (u in [0..1] W->E, v in [0..1] N->S)
 * to local 3D surface position on Three.js SphereGeometry(radius).
 */
function uvToSphereSurface(THREE, u, v, radius) {
  const phi = u * Math.PI * 2;
  const theta = v * Math.PI;
  const sinT = Math.sin(theta);
  return new THREE.Vector3(
    -radius * Math.cos(phi) * sinT,
    radius * Math.cos(theta),
    radius * Math.sin(phi) * sinT,
  );
}

/**
 * Mounts animated 3D Burning Teldrassil (ember crown + rising flames & smoke wisps)
 * and 3D Sword of Sargeras / Gorribal (obsidian-crimson titan greatsword + molten wound)
 * directly onto Azeroth's spinning planetMesh at their exact Atlas UVs.
 */
function attachAzerothIconicLandmarks(THREE, planetMesh, radius, glbOpts = {}) {
  const { gltfLoader, meshoptReady, isSystemActive = () => true, cloneSkinnedScene, computeVisualBounds } = glbOpts;
  const upAxis = new THREE.Vector3(0, 1, 0);

  // 1. BURNING TELDRASSIL (Northern Kalimdor: u=0.296, v=0.398)
  const telPos = uvToSphereSurface(THREE, 0.296, 0.398, radius * 1.002);
  const telNormal = telPos.clone().normalize();
  const telGroup = new THREE.Group();
  telGroup.name = 'Azeroth_BurningTeldrassil';
  telGroup.position.copy(telPos);
  telGroup.quaternion.setFromUnitVectors(upAxis, telNormal);
  planetMesh.add(telGroup);

  const emberGlowTex = createSoftGlowTexture(THREE, '#fff3b8', 'rgba(255, 108, 28, 0.85)', 'rgba(120, 22, 4, 0)');
  const emberDisc = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: emberGlowTex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  emberDisc.position.y = radius * 0.012;
  emberDisc.scale.setScalar(radius * 0.072);
  telGroup.add(emberDisc);

  // Async load actual 3D World Tree GLB for Burning Teldrassil silhouette bathed in rising flames
  if (gltfLoader && typeof gltfLoader.loadAsync === 'function') {
    Promise.resolve(meshoptReady)
      .then(() => gltfLoader.loadAsync('https://models.wowcosmos.com/showcase/nordrassil.glb'))
      .then((gltf) => {
        if (!isSystemActive() || !gltf?.scene) return;
        const treeRoot = cloneSkinnedScene ? cloneSkinnedScene(THREE, gltf.scene) : gltf.scene.clone(true);
        treeRoot.name = 'Teldrassil_WorldTree_GLB';
        const box = computeVisualBounds ? computeVisualBounds(THREE, treeRoot) : new THREE.Box3().setFromObject(treeRoot);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const targetH = radius * 0.072;
        const sc = targetH / maxDim;
        treeRoot.scale.setScalar(sc);
        treeRoot.position.set(-center.x * sc, -box.min.y * sc - radius * 0.006, -center.z * sc);
        treeRoot.traverse((child) => {
          if (!child.isMesh) return;
          child.frustumCulled = false;
          if (!child.material) return;
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          for (const m of mats) {
            if (m.emissive) {
              m.emissive.setHex(0x8a2c08);
              m.emissiveIntensity = Math.max(m.emissiveIntensity || 0, 0.58);
            }
          }
        });
        telGroup.add(treeRoot);
      })
      .catch(() => {});
  }

  // Animated flame tongues + drifting ash smoke puffs rising into upper atmosphere
  const flamePuffs = [];
  const smokePuffs = [];
  const puffGeo = new THREE.IcosahedronGeometry(radius * 0.011, 1);
  for (let i = 0; i < 6; i++) {
    const fMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xffa62b : 0xff4512,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const fMesh = new THREE.Mesh(puffGeo, fMat);
    telGroup.add(fMesh);
    flamePuffs.push({ mesh: fMesh, phase: i / 6, angle: i * 1.15 });
  }
  for (let i = 0; i < 8; i++) {
    const sMat = new THREE.MeshBasicMaterial({
      color: 0x3b2c2a,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const sMesh = new THREE.Mesh(puffGeo, sMat);
    telGroup.add(sMesh);
    smokePuffs.push({ mesh: sMesh, phase: i / 8, drift: (i % 3) * 0.35 });
  }

  // 2. GIANT SWORD OF SARGERAS — GORRIBAL (Silithus Wound: u=0.292, v=0.650)
  const silPos = uvToSphereSurface(THREE, 0.292, 0.650, radius * 0.968);
  const silNormal = silPos.clone().normalize();
  const swordAnchor = new THREE.Group();
  swordAnchor.name = 'Azeroth_SwordOfSargeras';
  swordAnchor.position.copy(silPos);
  swordAnchor.quaternion.setFromUnitVectors(upAxis, silNormal);
  // Iconic heroic tilt leaning slightly northeast out of the Silithus crater
  const swordTilt = new THREE.Group();
  swordTilt.rotation.set(0.20, 0.42, -0.22);
  swordAnchor.add(swordTilt);
  planetMesh.add(swordAnchor);

  const sH = radius * 0.23;
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x3b3348,
    roughness: 0.48,
    metalness: 0.46,
    emissive: 0x5c1a0a,
    emissiveIntensity: 0.42,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xd49d4f,
    roughness: 0.42,
    metalness: 0.54,
    emissive: 0x4d2a0a,
    emissiveIntensity: 0.30,
  });
  const magmaMat = new THREE.MeshBasicMaterial({
    color: 0xff6b24,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Glowing Silithus impact crater magma aura (soft billboard sprite so it never shows hard edges on the limb)
  const craterGlowTex = createSoftGlowTexture(THREE, '#fff0b2', 'rgba(255, 98, 28, 0.82)', 'rgba(110, 18, 6, 0)');
  const craterGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: craterGlowTex,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  craterGlow.position.y = radius * 0.036;
  craterGlow.scale.setScalar(radius * 0.105);
  swordAnchor.add(craterGlow);

  // Procedural fallback Gorribal geometry (shown immediately, swapped out seamlessly once real 3D GLB loads)
  const proceduralSwordGroup = new THREE.Group();
  proceduralSwordGroup.name = 'SwordOfSargeras_Fallback';
  swordTilt.add(proceduralSwordGroup);

  // Broad jagged blade shaft deeply impaled into Silithus
  const bladeMesh = new THREE.Mesh(new THREE.BoxGeometry(sH * 0.16, sH * 0.78, sH * 0.055), obsidianMat);
  bladeMesh.position.y = sH * 0.21;
  proceduralSwordGroup.add(bladeMesh);

  // Glowing molten fuller spine extending straight down into the wound
  const spineMesh = new THREE.Mesh(new THREE.BoxGeometry(sH * 0.045, sH * 0.70, sH * 0.068), magmaMat);
  spineMesh.position.y = sH * 0.23;
  proceduralSwordGroup.add(spineMesh);

  // Sweeping twin demonic crossguard wings
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(sH * 0.28, sH * 0.075, sH * 0.075), bronzeMat);
    wing.position.set(side * sH * 0.17, sH * 0.56, 0);
    wing.rotation.z = side * 0.42;
    proceduralSwordGroup.add(wing);
  }

  // Ribbed grip + blazing horned pommel crown
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(sH * 0.036, sH * 0.044, sH * 0.28, 8), obsidianMat);
  grip.position.y = sH * 0.72;
  proceduralSwordGroup.add(grip);

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(sH * 0.065, 0), bronzeMat);
  pommel.position.y = sH * 0.89;
  proceduralSwordGroup.add(pommel);

  const pommelCore = new THREE.Mesh(new THREE.OctahedronGeometry(sH * 0.038, 0), magmaMat);
  pommelCore.position.y = sH * 0.94;
  proceduralSwordGroup.add(pommelCore);

  // Async mount the ACTUAL Blizzard 3D Sword of Sargeras model (https://models.wowcosmos.com/showcase/sword-of-sargeras.glb)
  if (gltfLoader && typeof gltfLoader.loadAsync === 'function') {
    Promise.resolve(meshoptReady)
      .then(() => gltfLoader.loadAsync('https://models.wowcosmos.com/showcase/sword-of-sargeras.glb'))
      .then((gltf) => {
        if (!isSystemActive() || !gltf?.scene) return;
        const glbSword = cloneSkinnedScene ? cloneSkinnedScene(THREE, gltf.scene) : gltf.scene.clone(true);
        glbSword.name = 'SwordOfSargeras_GLB';
        const box = computeVisualBounds ? computeVisualBounds(THREE, glbSword) : new THREE.Box3().setFromObject(glbSword);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const targetH = radius * 0.34;
        const sc = targetH / maxDim;
        glbSword.scale.setScalar(sc);
        // Sink blade base beneath Silithus crust so the colossal Blizzard 3D blade towers monumentally into orbit
        glbSword.position.set(-center.x * sc, -box.min.y * sc - radius * 0.024, -center.z * sc);
        glbSword.traverse((child) => {
          if (!child.isMesh) return;
          child.frustumCulled = false;
          if (!child.material) return;
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          for (const m of mats) {
            if ('roughness' in m && typeof m.roughness === 'number') m.roughness = Math.min(0.64, Math.max(0.28, m.roughness));
            if (m.emissive) {
              // Subtle warm volcanic/obsidian bounce so the colossal blade silhouette pops crisply from space
              if (m.emissive.getHex() === 0x000000) {
                m.emissive.setHex(0x4a190a);
              }
              m.emissiveIntensity = Math.max(m.emissiveIntensity || 0, 0.48);
            }
          }
        });
        swordTilt.add(glbSword);
        proceduralSwordGroup.visible = false;
      })
      .catch(() => {});
  }

  return {
    update(_dt, elapsed) {
      const flicker = 0.86 + Math.sin(elapsed * 9.3) * 0.10 + Math.cos(elapsed * 15.1) * 0.06;
      emberDisc.scale.setScalar(radius * 0.068 * flicker);
      craterGlow.scale.setScalar(radius * (0.105 + Math.sin(elapsed * 3.1) * 0.011));
      for (const f of flamePuffs) {
        const t = (elapsed * 0.55 + f.phase) % 1;
        f.mesh.position.set(
          Math.cos(f.angle + elapsed * 1.4) * radius * 0.011 * (1 - t * 0.4),
          radius * (0.005 + t * 0.042),
          Math.sin(f.angle + elapsed * 1.4) * radius * 0.011 * (1 - t * 0.4),
        );
        const s = (1 - t * 0.65) * (0.85 + Math.sin(elapsed * 8 + f.angle) * 0.2);
        f.mesh.scale.setScalar(Math.max(0.15, s));
        f.mesh.material.opacity = (1 - t) * 0.85;
      }
      for (const sm of smokePuffs) {
        const t = (elapsed * 0.22 + sm.phase) % 1;
        sm.mesh.position.set(
          radius * (0.008 + t * 0.048) * Math.cos(sm.drift + 0.5),
          radius * (0.022 + t * 0.085),
          radius * (0.006 + t * 0.032) * Math.sin(sm.drift + 0.8),
        );
        sm.mesh.scale.setScalar(0.75 + t * 1.9);
        sm.mesh.material.opacity = Math.sin(t * Math.PI) * 0.36;
      }
    },
  };
}

// ── MAIN CELESTIAL BODY FACTORY ──────────────────────────────────────────────

/**
 * Builds a complete 3D celestial body matching `cfg.renderStyle`.
 * Returns `{ holder, planetMat, atmoMat, cloudMesh, animParts, update(dt, elapsed) }`.
 */
export function createCelestialBody3D({
  THREE,
  cfg,
  sunDir,
  quality = 'high',
  texLoader,
  gltfLoader,
  meshoptReady,
  isSystemActive = () => true,
  createAzerothSurfaceTexture,
  createAtlasClippedWorldTexture,
  rgbSurfaceToTexture,
  loadMoonSurface,
  loadOrbTexture,
  cloneSkinnedScene,
  computeVisualBounds,
}) {
  const holder = new THREE.Group();
  holder.name = `CelestialBody_${cfg.id || 'unknown'}`;
  if (Array.isArray(cfg.pos)) {
    holder.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
  }

  const resolvedSunDir = sunDir ? sunDir.clone().normalize() : new THREE.Vector3(0.65, 0.25, 0.72).normalize();
  const segs = quality === 'mobile' ? 36 : 56;
  const style = cfg.renderStyle || (cfg.type === 'station' ? 'station' : 'sphere');

  let built;
  switch (style) {
    case 'argus-shattered':
      built = buildArgusShattered({
        THREE,
        holder,
        cfg,
        sunDir: resolvedSunDir,
        segs,
        quality,
        createAtlasClippedWorldTexture,
        texLoader,
        isSystemActive,
      });
      break;
    case 'slab-outland':
      built = buildSlabOutland({
        THREE,
        holder,
        cfg,
        sunDir: resolvedSunDir,
        quality,
        texLoader,
        isSystemActive,
      });
      break;
    case 'slab-fel':
      built = buildSlabFel({
        THREE,
        holder,
        cfg,
        sunDir: resolvedSunDir,
        quality,
        texLoader,
        isSystemActive,
      });
      break;
    case 'slab-void':
      built = buildSlabVoid({
        THREE,
        holder,
        cfg,
        sunDir: resolvedSunDir,
        quality,
        texLoader,
        isSystemActive,
      });
      break;
    case 'cleaved-world':
      built = buildCleavedWorld({
        THREE,
        holder,
        cfg,
        sunDir: resolvedSunDir,
        segs,
        quality,
        texLoader,
        isSystemActive,
      });
      break;
    case 'titan-dais':
      built = buildTitanDais({
        THREE,
        holder,
        cfg,
        sunDir: resolvedSunDir,
        quality,
        texLoader,
        isSystemActive,
      });
      break;
    case 'sanctuary-isle':
      built = buildSanctuaryIsle({
        THREE,
        holder,
        cfg,
        sunDir: resolvedSunDir,
        texLoader,
        isSystemActive,
      });
      break;
    case 'station':
      built = buildStation({
        THREE,
        holder,
        cfg,
        gltfLoader,
        meshoptReady,
        isSystemActive,
        cloneSkinnedScene,
        computeVisualBounds,
      });
      break;
    case 'sphere':
    default:
      built = buildSphereWorld({
        THREE,
        holder,
        cfg,
        sunDir: resolvedSunDir,
        segs,
        quality,
        texLoader,
        gltfLoader,
        meshoptReady,
        isSystemActive,
        cloneSkinnedScene,
        computeVisualBounds,
        createAzerothSurfaceTexture,
        createAtlasClippedWorldTexture,
        rgbSurfaceToTexture,
        loadMoonSurface,
        loadOrbTexture,
      });
      break;
  }

  let localElapsed = 0;

  return {
    holder,
    planetMat: built.planetMat || null,
    atmoMat: built.atmoMat || null,
    cloudMesh: built.cloudMesh || null,
    animParts: built.animParts || {},
    update(dt = 0.016, elapsed = null) {
      const delta = dt || 0.016;
      localElapsed = typeof elapsed === 'number' ? elapsed : localElapsed + delta;
      if (built.planetMat?.uniforms?.uTime) {
        built.planetMat.uniforms.uTime.value = localElapsed;
      }
      built.update?.(delta, localElapsed);
    },
  };
}

// ── EXPLORATION SIDE-QUEST COSMIC ANOMALY RELIC BUILDER ──────────────────────

const ANOMALY_DEFAULT_COLORS = {
  titan: '#ffd978',
  naaru: '#78f2ff',
  void: '#b66eff',
  fel: '#4eff78',
  arcane: '#d28aff',
  astral: '#6eeeff',
};

/**
 * Builds a glowing rotating 3D collectible/scannable cosmic relic crystal + orbital
 * pulse rings for exploration side-quests in every star system.
 */
export function createCosmicAnomaly(THREE, {
  position = [0, 0, 0],
  kind = 'astral',
  id = 'anomaly',
  name = 'Cosmic Relic',
  color = null,
} = {}) {
  const resolvedColor = color || ANOMALY_DEFAULT_COLORS[kind] || '#72f2ff';
  const accent = new THREE.Color(resolvedColor);

  const group = new THREE.Group();
  group.name = `CosmicAnomaly_${id}`;
  if (Array.isArray(position)) {
    group.position.set(position[0], position[1], position[2]);
  } else if (position) {
    group.position.copy(position);
  }
  group.userData = { id, name, kind, color: resolvedColor, isCosmicAnomaly: true };

  // Central faceted elongated relic crystal
  const crystalGeo = new THREE.OctahedronGeometry(14, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: accent.clone().lerp(new THREE.Color('#ffffff'), 0.25),
    emissive: accent,
    emissiveIntensity: 1.25,
    roughness: 0.14,
    metalness: 0.72,
    transparent: true,
    opacity: 0.92,
  });
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.scale.set(0.65, 1.55, 0.65);
  group.add(crystal);

  // Inner counter-rotating incandescent core crystal
  const coreGeo = new THREE.OctahedronGeometry(7.2, 0);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.scale.set(0.75, 1.25, 0.75);
  group.add(core);

  // Twin tilted counter-rotating orbital pulse rings
  const ringMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(24, 0.85, 8, 48), ringMat);
  ringA.rotation.set(Math.PI * 0.36, 0.2, 0);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(33, 0.55, 8, 48), ringMat);
  ringB.rotation.set(-Math.PI * 0.28, -0.45, 0.3);
  group.add(ringA, ringB);

  // Expanding pulse wave ring
  const pulseGeo = new THREE.RingGeometry(18, 21, 40);
  const pulseMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
  pulseRing.rotation.x = Math.PI / 2;
  group.add(pulseRing);

  // 6 tiny orbiting energy motes
  const moteGroup = new THREE.Group();
  const moteGeo = new THREE.OctahedronGeometry(2.3, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const mote = new THREE.Mesh(moteGeo, coreMat);
    mote.position.set(Math.cos(a) * 28, Math.sin(a * 2) * 8, Math.sin(a) * 28);
    moteGroup.add(mote);
  }
  group.add(moteGroup);

  // Long-range volumetric beacon sprite so pilots spot anomalies across the star system
  const glowTex = createSoftGlowTexture(THREE, '#ffffff', `#${accent.getHexString()}`, 'rgba(0,0,0,0)');
  const beaconMat = new THREE.SpriteMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beacon = new THREE.Sprite(beaconMat);
  beacon.scale.setScalar(115);
  group.add(beacon);

  let collected = false;
  let localTime = 0;

  function setCollected(flag) {
    collected = Boolean(flag);
    group.visible = !collected;
  }

  function update(dt = 0.016, elapsed = null) {
    if (collected) return;
    const delta = dt || 0.016;
    localTime = typeof elapsed === 'number' ? elapsed : localTime + delta;

    crystal.rotation.y += delta * 1.15;
    crystal.position.y = Math.sin(localTime * 2.2) * 3.5;
    core.rotation.y -= delta * 2.0;
    core.rotation.x += delta * 0.85;
    core.position.y = crystal.position.y;

    ringA.rotation.z += delta * 1.3;
    ringB.rotation.z -= delta * 0.95;
    ringB.rotation.y += delta * 0.55;
    moteGroup.rotation.y += delta * 0.8;

    const pCycle = (localTime * 0.65) % 1.0;
    const pScale = 0.8 + pCycle * 2.4;
    pulseRing.scale.setScalar(pScale);
    pulseMat.opacity = (1.0 - pCycle) * 0.62;

    const beaconScale = 105 + Math.sin(localTime * 3.1) * 16;
    beacon.scale.setScalar(beaconScale);
  }

  function dispose() {
    crystalGeo.dispose();
    crystalMat.dispose();
    coreGeo.dispose();
    coreMat.dispose();
    ringA.geometry.dispose();
    ringB.geometry.dispose();
    ringMat.dispose();
    pulseGeo.dispose();
    pulseMat.dispose();
    moteGeo.dispose();
    glowTex.dispose();
    beaconMat.dispose();
  }

  return {
    group,
    id,
    name,
    kind,
    color: resolvedColor,
    position: group.position,
    setCollected,
    isCollected: () => collected,
    update,
    dispose,
  };
}

// ── INTERACTIVE AETHERIC LEY-LINE BOOST GATE BUILDER ─────────────────────────

/**
 * Floating Draenei/Titan circular warp-ring boost gate:
 * Sculpted golden-obsidian outer ring + inner counter-rotating runic energy ring +
 * shimmering translucent aetheric portal disc shader + 4 floating crystal pylons.
 * Returns `{ group, id, name, pos, radius: 52, dir, cooldown, triggerFlash(), update(dt, elapsed), dispose() }`.
 */
export function createLeyLineGate(THREE, {
  pos = [0, 0, 0],
  dir = [0, 0, -1],
  colorHex = '#62e8ff',
  id = 'ley-gate',
  name = 'Aetheric Ley-Line Gate',
} = {}) {
  const GATE_RADIUS = 52;
  const accent = new THREE.Color(colorHex);
  const accentWarm = accent.clone().lerp(new THREE.Color('#ffe28a'), 0.35);

  const group = new THREE.Group();
  group.name = `LeyLineGate_${id}`;

  const posVec = Array.isArray(pos)
    ? new THREE.Vector3(pos[0], pos[1], pos[2])
    : (pos ? pos.clone() : new THREE.Vector3());
  group.position.copy(posVec);

  const dirVec = Array.isArray(dir)
    ? new THREE.Vector3(dir[0], dir[1], dir[2])
    : (dir ? dir.clone() : new THREE.Vector3(0, 0, -1));
  if (dirVec.lengthSq() < 1e-6) dirVec.set(0, 0, -1);
  dirVec.normalize();

  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dirVec);
  group.userData = { id, name, colorHex, isLeyLineGate: true, radius: GATE_RADIUS };

  // 1. Sculpted Golden-Obsidian Outer Ring Architecture
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d2b,
    emissive: 0x0b1022,
    emissiveIntensity: 0.38,
    roughness: 0.38,
    metalness: 0.72,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf2c96b,
    emissive: 0x704d12,
    emissiveIntensity: 0.44,
    roughness: 0.24,
    metalness: 0.88,
  });

  const outerRingGeo = new THREE.TorusGeometry(56.5, 3.8, 12, 64);
  const outerRing = new THREE.Mesh(outerRingGeo, obsidianMat);
  group.add(outerRing);

  const trimOuterGeo = new THREE.TorusGeometry(60.4, 1.15, 8, 64);
  const trimOuter = new THREE.Mesh(trimOuterGeo, goldMat);
  group.add(trimOuter);

  const trimInnerGeo = new THREE.TorusGeometry(52.4, 1.05, 8, 64);
  const trimInner = new THREE.Mesh(trimInnerGeo, goldMat);
  group.add(trimInner);

  // 8 ornate Titan/Draenei gilded structural rib clamps around the torus
  const ribGeo = new THREE.BoxGeometry(3.4, 10.6, 8.8);
  const ribGroup = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, goldMat);
    rib.position.set(Math.cos(a) * 56.5, Math.sin(a) * 56.5, 0);
    rib.rotation.z = a - Math.PI / 2;
    ribGroup.add(rib);
  }
  group.add(ribGroup);

  // 2. Inner Rotating Runic Energy Ring
  const runeRingGeo = new THREE.RingGeometry(43.5, 52.2, 72, 1);
  const runeRingMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: accent.clone() },
      uAccent: { value: accentWarm.clone() },
      uFlash: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vLocal;
      void main() {
        vLocal = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uAccent;
      uniform float uFlash;
      varying vec2 vLocal;

      float hash21g(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        float r = length(vLocal);
        float rad = clamp((r - 43.5) / 8.7, 0.0, 1.0);
        float angle = atan(vLocal.y, vLocal.x);
        float normA = (angle + 3.14159265) / 6.2831853;

        float innerEdge = exp(-pow((rad - 0.10) * 15.0, 2.0));
        float outerEdge = exp(-pow((rad - 0.90) * 15.0, 2.0));
        float rim = innerEdge + outerEdge * 0.9;

        // Draenei/Titan procedural geometric glyph band
        float segCount = 32.0;
        float segId = floor(normA * segCount);
        float segU = fract(normA * segCount);
        float segV = clamp((rad - 0.18) / 0.64, 0.0, 1.0);
        float seed = hash21g(vec2(segId, 7.13));

        float glyph = 0.0;
        if (rad > 0.18 && rad < 0.82) {
          float barH = smoothstep(0.16, 0.03, abs(segV - (0.28 + 0.44 * fract(seed * 5.7))));
          float barV = smoothstep(0.16, 0.03, abs(segU - (0.28 + 0.44 * fract(seed * 3.1))));
          float diag = smoothstep(0.14, 0.025, abs((segU - 0.5) - (segV - 0.5) * (seed > 0.5 ? 1.0 : -1.0)));
          float cellMask = smoothstep(0.08, 0.18, segU) * smoothstep(0.92, 0.82, segU);
          glyph = clamp((barH * 0.72 + barV * 0.82 + diag * 0.75) * cellMask, 0.0, 1.0);
        }

        float pulse = 0.76 + 0.24 * sin(angle * 8.0 - uTime * 3.4);
        float intensity = (rim * 1.05 + glyph * 1.15) * pulse * (1.0 + uFlash * 1.45);
        vec3 col = mix(uColor, uAccent, clamp(rim * 0.45 + uFlash * 0.45, 0.0, 1.0));
        col = mix(col, vec3(1.0), uFlash * 0.5);

        gl_FragColor = vec4(col * intensity, clamp(intensity * 0.9, 0.0, 0.95));
      }
    `,
  });
  const runeRingMesh = new THREE.Mesh(runeRingGeo, runeRingMat);
  group.add(runeRingMesh);

  // 3. Shimmering Translucent Aetheric Energy Portal Disc Shader
  const portalGeo = new THREE.CircleGeometry(46.5, 64);
  const portalMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: accent.clone() },
      uAccent: { value: accentWarm.clone() },
      uFlash: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uAccent;
      uniform float uFlash;
      varying vec2 vUv;

      ${GLSL_WORLD_NOISE}

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float angle = atan(p.y, p.x);
        float swirlAngle = angle + r * 3.8 - uTime * 1.65;
        vec3 coord = vec3(cos(swirlAngle) * r * 3.2, sin(swirlAngle) * r * 3.2, uTime * 0.42);
        float energy = wFbm3D(coord);
        float filaments = pow(clamp(wRidged3D(coord * 1.6), 0.0, 1.0), 2.1);

        // Subtle concentric ley-line ripples flowing inward
        float ripples = 0.5 + 0.5 * sin(r * 18.0 - uTime * 4.8 + energy * 2.5);
        float rimGlow = smoothstep(0.45, 0.96, r) * smoothstep(1.0, 0.92, r);
        float centerClear = 0.24 + 0.76 * smoothstep(0.05, 0.85, r);
        float outerSoft = smoothstep(1.0, 0.86, r);

        // Expanding radial surge ring during pass-through flash
        float surgeRing = exp(-pow((r - (1.0 - uFlash)) * 9.0, 2.0)) * uFlash;

        vec3 col = mix(uColor, uAccent, smoothstep(0.35, 0.85, filaments));
        col += vec3(0.95, 0.99, 1.0) * (surgeRing * 1.2 + uFlash * 0.42);

        float baseAlpha = (filaments * 0.34 + ripples * 0.16 + rimGlow * 0.52) * centerClear * outerSoft;
        float flashAlpha = (uFlash * 0.42 + surgeRing * 0.75) * outerSoft;
        float alpha = clamp(baseAlpha + flashAlpha, 0.0, 0.86);

        gl_FragColor = vec4(col * alpha * (1.15 + uFlash * 0.9), alpha);
      }
    `,
  });
  const portalMesh = new THREE.Mesh(portalGeo, portalMat);
  group.add(portalMesh);

  // 4. 4 Floating Draenei/Titan Crystal Pylons orbiting the outer frame
  const crystalGeo = new THREE.OctahedronGeometry(5.6, 0);
  const capstoneGeo = new THREE.OctahedronGeometry(2.6, 0);
  const collarGeo = new THREE.TorusGeometry(4.4, 0.65, 6, 20);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: accent.clone().lerp(new THREE.Color('#ffffff'), 0.22),
    emissive: accent.clone(),
    emissiveIntensity: 1.15,
    roughness: 0.16,
    metalness: 0.42,
    transparent: true,
    opacity: 0.92,
  });

  const pylons = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pylonGroup = new THREE.Group();
    const baseDist = 69.5;
    pylonGroup.position.set(Math.cos(a) * baseDist, Math.sin(a) * baseDist, 0);
    pylonGroup.rotation.z = a - Math.PI / 2;

    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    crystal.scale.set(0.72, 2.15, 0.72);
    pylonGroup.add(crystal);

    const collar = new THREE.Mesh(collarGeo, goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -2.2;
    pylonGroup.add(collar);

    const capstone = new THREE.Mesh(capstoneGeo, crystalMat);
    capstone.position.y = 14.5;
    capstone.scale.set(0.65, 1.35, 0.65);
    pylonGroup.add(capstone);

    group.add(pylonGroup);
    pylons.push({
      group: pylonGroup,
      crystal,
      capstone,
      angle: a,
      baseDist,
      phase: i * 1.57,
    });
  }

  let flash = 0;
  let localElapsed = 0;

  const gateApi = {
    group,
    id,
    name,
    pos: posVec,
    radius: GATE_RADIUS,
    dir: dirVec,
    cooldown: 0,
    triggerFlash() {
      flash = 1.0;
      runeRingMat.uniforms.uFlash.value = 1.0;
      portalMat.uniforms.uFlash.value = 1.0;
      crystalMat.emissiveIntensity = 2.6;
    },
    update(dt = 0.016, elapsed = null) {
      const delta = Math.min(0.1, dt || 0.016);
      localElapsed = typeof elapsed === 'number' ? elapsed : localElapsed + delta;

      if (gateApi.cooldown > 0) {
        gateApi.cooldown = Math.max(0, gateApi.cooldown - delta);
      }

      if (flash > 0.001) {
        flash = Math.max(0, flash - delta * 1.35);
      } else {
        flash = 0;
      }

      runeRingMat.uniforms.uTime.value = localElapsed;
      runeRingMat.uniforms.uFlash.value = flash;
      portalMat.uniforms.uTime.value = localElapsed;
      portalMat.uniforms.uFlash.value = flash;

      runeRingMesh.rotation.z += delta * (0.42 + flash * 1.85);
      const kickScale = 1.0 + flash * 0.075;
      group.scale.setScalar(kickScale);

      crystalMat.emissiveIntensity = 1.05 + Math.sin(localElapsed * 2.8) * 0.22 + flash * 1.65;

      for (let i = 0; i < pylons.length; i++) {
        const p = pylons[i];
        const bob = Math.sin(localElapsed * 2.1 + p.phase) * 2.6 + flash * 4.5;
        const d = p.baseDist + bob;
        p.group.position.x = Math.cos(p.angle) * d;
        p.group.position.y = Math.sin(p.angle) * d;
        p.crystal.rotation.y += delta * (0.9 + flash * 2.2);
        p.capstone.rotation.y -= delta * 1.6;
        p.capstone.position.y = 14.5 + Math.sin(localElapsed * 3.4 + p.phase) * 1.4;
      }
    },
    dispose() {
      outerRingGeo.dispose();
      trimOuterGeo.dispose();
      trimInnerGeo.dispose();
      ribGeo.dispose();
      runeRingGeo.dispose();
      portalGeo.dispose();
      crystalGeo.dispose();
      capstoneGeo.dispose();
      collarGeo.dispose();
      obsidianMat.dispose();
      goldMat.dispose();
      runeRingMat.dispose();
      portalMat.dispose();
      crystalMat.dispose();
    },
  };

  return gateApi;
}

// ── SHOOTING COSMIC COMET BUILDER ────────────────────────────────────────────

/**
 * Rocky glowing icy/arcane comet nucleus with dual volumetric additive ion & dust tails
 * streaking gracefully across the star system on an inclined elliptical orbit.
 * Returns `{ group, position, update(dt, elapsed), dispose() }`.
 */
export function createCosmicComet(THREE, {
  orbitRadius = 4200,
  colorHex = '#7cf0ff',
  speed = 0.045,
  inclination = 0.24,
} = {}) {
  const accent = new THREE.Color(colorHex);
  const dustTint = accent.clone().lerp(new THREE.Color('#fff2cc'), 0.55);

  const group = new THREE.Group();
  group.name = 'CosmicComet';

  // 1. Irregular craggy icy-arcane rocky nucleus
  const seedKey = `comet-${orbitRadius}-${colorHex}-${speed}-${inclination}`;
  const rng = createRng(seedKey);
  const nucleusGeo = new THREE.IcosahedronGeometry(14, 1);
  const nPos = nucleusGeo.attributes.position;
  for (let i = 0; i < nPos.count; i++) {
    const x = nPos.getX(i);
    const y = nPos.getY(i);
    const z = nPos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const crag = 0.78 + fbmCPU(x * 0.14 + 3.1, y * 0.14 - 1.7, z * 0.14 + 2.4) * 0.46;
    nPos.setXYZ(i, (x / len) * 14 * crag, (y / len) * 11.5 * crag, (z / len) * 16.5 * crag);
  }
  nucleusGeo.computeVertexNormals();

  const nucleusMat = new THREE.MeshStandardMaterial({
    color: accent.clone().lerp(new THREE.Color('#222a38'), 0.58),
    emissive: accent.clone(),
    emissiveIntensity: 0.92,
    roughness: 0.62,
    metalness: 0.28,
  });
  const nucleusMesh = new THREE.Mesh(nucleusGeo, nucleusMat);
  group.add(nucleusMesh);

  // Soft glowing coma sprite hugging the comet head
  const comaTex = createSoftGlowTexture(
    THREE,
    '#ffffff',
    `#${accent.getHexString()}`,
    'rgba(0, 0, 0, 0)',
  );
  const comaMat = new THREE.SpriteMaterial({
    map: comaTex,
    color: accent.clone().lerp(new THREE.Color('#ffffff'), 0.35),
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const comaSprite = new THREE.Sprite(comaMat);
  comaSprite.scale.setScalar(108);
  group.add(comaSprite);

  // 2. Elongated Volumetric Additive Ion Tail + Soft Secondary Dust Tail
  // Cone apex positioned at (0,0,0) with wide trailing plume extending along +Z
  const tailGroup = new THREE.Group();
  group.add(tailGroup);

  const ionTailGeo = new THREE.ConeGeometry(34, 460, 24, 12, true);
  ionTailGeo.translate(0, -230, 0);
  ionTailGeo.rotateX(-Math.PI / 2);

  const ionTailMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: accent.clone() },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        // vUv.y = 1 near comet head, 0 at far dissipating tail tip
        float headProx = clamp(vUv.y, 0.0, 1.0);
        float lengthFade = pow(headProx, 1.75) * smoothstep(1.0, 0.94, headProx);

        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(vViewDir);
        float edgeSoft = pow(abs(dot(N, V)), 0.72);

        float angle = vUv.x * 6.2831853;
        float streamA = 0.65 + 0.35 * sin(angle * 7.0 + headProx * 12.0 - uTime * 7.5);
        float streamB = 0.72 + 0.28 * cos(angle * 13.0 - headProx * 18.0 + uTime * 11.2);
        float plasma = streamA * streamB;

        vec3 col = mix(uColor, vec3(1.0, 0.99, 0.96), pow(headProx, 2.6) * 0.78);
        float alpha = clamp(lengthFade * edgeSoft * plasma * 0.88, 0.0, 0.88);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * alpha * 1.25, alpha);
      }
    `,
  });
  const ionTailMesh = new THREE.Mesh(ionTailGeo, ionTailMat);
  ionTailMesh.frustumCulled = false;
  tailGroup.add(ionTailMesh);

  // Wider, softer secondary dust tail slightly splayed from the ion stream
  const dustTailGeo = new THREE.ConeGeometry(58, 340, 18, 6, true);
  dustTailGeo.translate(0, -170, 0);
  dustTailGeo.rotateX(-Math.PI / 2);

  const dustTailMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: dustTint },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        float headProx = clamp(vUv.y, 0.0, 1.0);
        float lengthFade = pow(headProx, 2.05) * smoothstep(1.0, 0.92, headProx);
        float edgeSoft = pow(abs(dot(normalize(vWorldNormal), normalize(vViewDir))), 0.95);
        float shimmer = 0.82 + 0.18 * sin(vUv.x * 18.84 + headProx * 8.0 - uTime * 4.2);
        float alpha = clamp(lengthFade * edgeSoft * shimmer * 0.44, 0.0, 0.48);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor * alpha, alpha);
      }
    `,
  });
  const dustTailMesh = new THREE.Mesh(dustTailGeo, dustTailMat);
  dustTailMesh.rotation.y = 0.11;
  dustTailMesh.frustumCulled = false;
  tailGroup.add(dustTailMesh);

  // Elliptical orbital parameters + zero-allocation scratch vectors
  const semiMajor = Math.max(400, Number(orbitRadius) || 4200);
  const semiMinor = semiMajor * 0.76;
  const focalOffset = semiMajor * 0.28;
  const orbitSpeed = Number(speed) || 0.045;
  const inc = Number.isFinite(inclination) ? inclination : 0.24;
  const cosInc = Math.cos(inc);
  const sinInc = Math.sin(inc);
  const ascendingNode = rng() * Math.PI * 2;
  const cosNode = Math.cos(ascendingNode);
  const sinNode = Math.sin(ascendingNode);
  const phase0 = rng() * Math.PI * 2;

  const _pos = new THREE.Vector3();
  const _vel = new THREE.Vector3();
  const _tailDir = new THREE.Vector3();
  const _zAxis = new THREE.Vector3(0, 0, 1);

  let localElapsed = 0;

  function evalOrbit(angle, outPos, outVel) {
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);

    // Local orbital plane coordinates (elliptical with focal offset)
    const lx = ca * semiMajor - focalOffset;
    const lz = sa * semiMinor;
    const vlx = -sa * semiMajor * orbitSpeed;
    const vlz = ca * semiMinor * orbitSpeed;

    // Apply inclination around X, then ascending node yaw around Y
    const iy = lz * sinInc;
    const iz = lz * cosInc;
    const viy = vlz * sinInc;
    const viz = vlz * cosInc;

    outPos.set(
      lx * cosNode - iz * sinNode,
      iy,
      lx * sinNode + iz * cosNode,
    );
    outVel.set(
      vlx * cosNode - viz * sinNode,
      viy,
      vlx * sinNode + viz * cosNode,
    );
  }

  // Initialize starting orbital pose
  evalOrbit(phase0, _pos, _vel);
  group.position.copy(_pos);
  if (_vel.lengthSq() > 1e-6) {
    _tailDir.copy(_vel).normalize().negate();
    tailGroup.quaternion.setFromUnitVectors(_zAxis, _tailDir);
  }

  function update(dt = 0.016, elapsed = null) {
    const delta = Math.min(0.1, dt || 0.016);
    localElapsed = typeof elapsed === 'number' ? elapsed : localElapsed + delta;

    const theta = phase0 + localElapsed * orbitSpeed;
    evalOrbit(theta, _pos, _vel);
    group.position.copy(_pos);

    if (_vel.lengthSq() > 1e-6) {
      _tailDir.copy(_vel).normalize().negate();
      tailGroup.quaternion.setFromUnitVectors(_zAxis, _tailDir);
    }

    nucleusMesh.rotation.x += delta * 0.85;
    nucleusMesh.rotation.y += delta * 1.15;

    ionTailMat.uniforms.uTime.value = localElapsed;
    dustTailMat.uniforms.uTime.value = localElapsed;

    const comaPulse = 104 + Math.sin(localElapsed * 4.2 + phase0) * 10;
    comaSprite.scale.setScalar(comaPulse);
  }

  function dispose() {
    nucleusGeo.dispose();
    nucleusMat.dispose();
    comaTex?.dispose();
    comaMat.dispose();
    ionTailGeo.dispose();
    ionTailMat.dispose();
    dustTailGeo.dispose();
    dustTailMat.dispose();
  }

  return {
    group,
    position: group.position,
    update,
    dispose,
  };
}
