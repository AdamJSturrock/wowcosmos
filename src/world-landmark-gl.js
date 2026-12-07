import { projectSphere } from './sphere.js';
import { perspectiveInvDistance } from './terrain-3d.js';

export const SHOWCASE_GLB_BASE = 'https://models.wowcosmos.com/showcase';

const TEXTURE_UNIT_INDEX = 7; // WebGL1 guarantees >= 8 units; sphere uses 0..6, slab uses 0..3.
const FADE_IN_MS = 260;

const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = ([ax, ay, az], [bx, by, bz]) => [
  ay * bz - az * by,
  az * bx - ax * bz,
  ax * by - ay * bx,
];
const unit = ([x, y, z]) => {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
};
const isPowerOfTwo = n => n > 0 && (n & (n - 1)) === 0;
const nextPowerOfTwo = n => {
  let p = 1;
  while (p < n && p < 1024) p <<= 1;
  return p;
};

const COMPONENT_SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const TYPE_COMPONENTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function readAccessorFloat32(gltf, bin, accessorIndex) {
  const acc = gltf.accessors?.[accessorIndex];
  if (!acc) return null;
  const bv = gltf.bufferViews[acc.bufferView];
  const compCount = TYPE_COMPONENTS[acc.type] || 1;
  const compSize = COMPONENT_SIZE[acc.componentType] || 4;
  const stride = bv.byteStride || compCount * compSize;
  const base = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const out = new Float32Array(acc.count * compCount);
  const view = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  for (let i = 0; i < acc.count; i++) {
    const off = base + i * stride;
    for (let c = 0; c < compCount; c++) {
      const p = off + c * compSize;
      out[i * compCount + c] = acc.componentType === 5126
        ? view.getFloat32(p, true)
        : acc.componentType === 5123
          ? view.getUint16(p, true)
          : view.getUint8(p);
    }
  }
  return out;
}

function readAccessorIndices(gltf, bin, accessorIndex) {
  const acc = gltf.accessors?.[accessorIndex];
  if (!acc) return null;
  const bv = gltf.bufferViews[acc.bufferView];
  const base = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const view = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const useUint16 = acc.componentType === 5123 || acc.componentType === 5121;
  const out = useUint16 ? new Uint16Array(acc.count) : new Uint32Array(acc.count);
  const step = COMPONENT_SIZE[acc.componentType] || 2;
  for (let i = 0; i < acc.count; i++) {
    const p = base + i * step;
    out[i] = acc.componentType === 5123
      ? view.getUint16(p, true)
      : acc.componentType === 5121
        ? view.getUint8(p)
        : view.getUint32(p, true);
  }
  return out;
}

/**
 * Pure glTF 2.0 binary (.glb) parser for static Blizzard CASC monuments.
 * Normalizes vertex coordinates into canonical unit-height space: centered on X/Z, Y in [0, 1].
 */
export function parseGlbMonument(arrayBuffer) {
  const bytes = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) {
    throw new Error('Invalid GLB header');
  }
  const jsonLen = view.getUint32(12, true);
  const jsonText = new TextDecoder().decode(bytes.subarray(20, 20 + jsonLen));
  const gltf = JSON.parse(jsonText);

  const binHeader = 20 + jsonLen;
  const binLen = view.getUint32(binHeader, true);
  const bin = bytes.subarray(binHeader + 8, binHeader + 8 + binLen);

  const rawImages = (gltf.images || []).map(img => {
    const bv = gltf.bufferViews[img.bufferView];
    const start = bv.byteOffset || 0;
    return {
      mimeType: img.mimeType || 'image/webp',
      bytes: bin.slice(start, start + bv.byteLength),
    };
  });

  const textures = (gltf.textures || []).map(tex => {
    const imageIndex = tex.extensions?.EXT_texture_webp?.source ?? tex.source ?? -1;
    const sampler = gltf.samplers?.[tex.sampler] || {};
    return {
      imageIndex,
      wrapS: sampler.wrapS || 10497,
      wrapT: sampler.wrapT || 10497,
    };
  });

  const materials = (gltf.materials || []).map(mat => {
    const pbr = mat.pbrMetallicRoughness || {};
    const extras = mat.extras || {};
    const alphaMode = mat.alphaMode || 'OPAQUE';
    const additive = extras.m2Blend === 'add' || /_b4$/i.test(mat.name || '');
    const unlit = extras.m2Emissive === 'unlit';
    const baseTexIndex = pbr.baseColorTexture?.index ?? -1;
    const emissiveTexIndex = mat.emissiveTexture?.index ?? -1;
    const texIndex = baseTexIndex >= 0 ? baseTexIndex : emissiveTexIndex;
    const baseColor = pbr.baseColorFactor ? [...pbr.baseColorFactor] : [1, 1, 1, 1];
    const emissiveFactor = mat.emissiveFactor ? [...mat.emissiveFactor] : [0, 0, 0];
    const hasEmissive = emissiveTexIndex >= 0 || emissiveFactor.some(v => v > 0.01);
    return {
      name: mat.name || '',
      alphaMode,
      alphaCutoff: mat.alphaCutoff ?? 0.5,
      doubleSided: Boolean(mat.doubleSided),
      additive,
      unlit,
      texIndex,
      baseColor,
      emissiveFactor: hasEmissive && emissiveFactor.every(v => v === 0) ? [1, 1, 1] : emissiveFactor,
      hasEmissive,
    };
  });

  // Collect shared or per-primitive vertex buffers & compute overall bounding box.
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  const attributeGroups = new Map();
  const primitives = [];

  for (const mesh of gltf.meshes || []) {
    for (const prim of mesh.primitives || []) {
      const posAcc = prim.attributes?.POSITION;
      const normAcc = prim.attributes?.NORMAL;
      const uvAcc = prim.attributes?.TEXCOORD_0;
      if (posAcc === undefined) continue;
      const groupKey = `${posAcc}:${normAcc ?? -1}:${uvAcc ?? -1}`;
      let group = attributeGroups.get(groupKey);
      if (!group) {
        const positions = readAccessorFloat32(gltf, bin, posAcc);
        const normals = normAcc !== undefined
          ? readAccessorFloat32(gltf, bin, normAcc)
          : new Float32Array(positions.length);
        const uvs = uvAcc !== undefined
          ? readAccessorFloat32(gltf, bin, uvAcc)
          : new Float32Array((positions.length / 3) * 2);
        for (let i = 0; i < positions.length; i += 3) {
          const x = positions[i], y = positions[i + 1], z = positions[i + 2];
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
        }
        group = { id: attributeGroups.size, positions, normals, uvs, vertexCount: positions.length / 3 };
        attributeGroups.set(groupKey, group);
      }
      const indices = prim.indices !== undefined ? readAccessorIndices(gltf, bin, prim.indices) : null;
      const mat = materials[prim.material] || {
        alphaMode: 'OPAQUE',
        alphaCutoff: 0.5,
        doubleSided: false,
        additive: false,
        unlit: false,
        texIndex: -1,
        baseColor: [1, 1, 1, 1],
        emissiveFactor: [0, 0, 0],
        hasEmissive: false,
      };
      primitives.push({
        groupId: group.id,
        indices,
        count: indices ? indices.length : group.vertexCount,
        material: mat,
      });
    }
  }

  const height = Math.max(1e-5, maxY - minY);
  const centerX = (minX + maxX) * 0.5;
  const centerZ = (minZ + maxZ) * 0.5;
  const invH = 1 / height;

  // Build interleaved Float32Array (pos3 + norm3 + uv2 = 8 floats / vertex) normalized to y in [0, 1].
  const groups = [...attributeGroups.values()].map(group => {
    const interleaved = new Float32Array(group.vertexCount * 8);
    const { positions, normals, uvs } = group;
    for (let i = 0; i < group.vertexCount; i++) {
      const o = i * 8;
      const p = i * 3;
      const t = i * 2;
      interleaved[o] = (positions[p] - centerX) * invH;
      interleaved[o + 1] = (positions[p + 1] - minY) * invH;
      interleaved[o + 2] = (positions[p + 2] - centerZ) * invH;
      const nx = normals[p], ny = normals[p + 1], nz = normals[p + 2];
      const nl = Math.hypot(nx, ny, nz) || 1;
      interleaved[o + 3] = nx / nl;
      interleaved[o + 4] = ny / nl;
      interleaved[o + 5] = nz / nl;
      interleaved[o + 6] = uvs[t] || 0;
      interleaved[o + 7] = uvs[t + 1] || 0;
    }
    return { id: group.id, interleaved, vertexCount: group.vertexCount };
  });

  // Sort primitives: opaque & alpha-mask first, then alpha-blend, then additive VFX last.
  const opaquePrims = primitives.filter(p => p.material.alphaMode !== 'BLEND' && !p.material.additive);
  const blendPrims = primitives.filter(p => p.material.alphaMode === 'BLEND' && !p.material.additive);
  const additivePrims = primitives.filter(p => p.material.additive);

  return {
    groups,
    opaquePrims,
    blendPrims,
    additivePrims,
    textures,
    rawImages,
    decodedImages: null,
    aspectX: (maxX - minX) * invH,
    aspectZ: (maxZ - minZ) * invH,
    rawHeight: height,
    loadedAt: 0,
  };
}

async function decodeImageBytes(bytes, mimeType) {
  const blob = new Blob([bytes], { type: mimeType });
  if (typeof createImageBitmap === 'function') {
    try {
      // CRITICAL for WoW M2/WMO 4-channel WebP textures: Blizzard packs specular/gloss masks
      // into the alpha channel on OPAQUE materials (alpha = 0 where matte). Default premultiplication
      // would zero out RGB and turn stone/metal/obsidian pitch black.
      return await createImageBitmap(blob, {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
    } catch {
      // Fallback to HTMLImageElement below.
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

const modelCache = new Map();
const pendingLoads = new Map();
const failedLoads = new Set();
let monumentManifestPromise = null;

function loadMonumentManifest() {
  if (!monumentManifestPromise) {
    monumentManifestPromise = import('./showcase-3d-manifest.js')
      .then(mod => mod.showcase3DManifest || mod.default || {})
      .catch(() => ({}));
  }
  return monumentManifestPromise;
}

export function resolveMonumentGlbUrl(slug, manifest = null) {
  const file = manifest?.[slug]?.file;
  const origin = SHOWCASE_GLB_BASE.replace(/\/showcase\/?$/, '');
  const base = file
    ? `${origin}/${String(file).replace(/^\/+/, '')}`
    : `${SHOWCASE_GLB_BASE}/${slug}.glb`;
  const ver = manifest?.[slug]?.sizeBytes;
  return Number.isFinite(ver) && ver > 0 ? `${base}?v=${ver}` : base;
}

export function getMonumentModel(slug) {
  return modelCache.get(slug) || null;
}

export function requestMonumentModel(slug, onReady) {
  if (!slug || typeof fetch !== 'function') return null;
  const cached = modelCache.get(slug);
  if (cached) return cached;
  if (failedLoads.has(slug)) return null;
  let entry = pendingLoads.get(slug);
  if (entry) {
    if (onReady) entry.callbacks.add(onReady);
    return null;
  }
  const callbacks = new Set();
  if (onReady) callbacks.add(onReady);
  const promise = loadMonumentManifest()
    .then(manifest => fetch(resolveMonumentGlbUrl(slug, manifest), { mode: 'cors', credentials: 'omit' }))
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then(async buf => {
      const parsed = parseGlbMonument(buf);
      parsed.decodedImages = await Promise.all(
        parsed.rawImages.map(img => decodeImageBytes(img.bytes, img.mimeType).catch(() => null)),
      );
      parsed.rawImages = null; // Free raw encoded bytes once decoded.
      parsed.loadedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
      modelCache.set(slug, parsed);
      pendingLoads.delete(slug);
      for (const cb of callbacks) {
        try { cb(slug, parsed); } catch { /* ignore */ }
      }
      return parsed;
    })
    .catch(() => {
      failedLoads.add(slug);
      pendingLoads.delete(slug);
      return null;
    });
  entry = { promise, callbacks };
  pendingLoads.set(slug, entry);
  return null;
}

function scaleForZoom(baseHeight, zoomDamp, scale) {
  const s = Math.max(1, Number(scale) || 1);
  return baseHeight / Math.pow(s, zoomDamp ?? 0.32);
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Compute world-space 3D frame on the Azeroth unit sphere for a monument at chart point `site`.
 */
export function monumentFrameOnSphere(site, view, placement = {}, timeMs = 0) {
  if (!site) return null;
  const [x, y] = site;
  const radial = projectSphere(x, y, view);
  const cullZ = placement.cullZ ?? -0.18;
  if (radial[2] < cullZ) return null;

  const eastRaw = subtract(projectSphere(x + 0.05, y, view), radial);
  const north = unit(cross(radial, eastRaw));
  const east = unit(cross(north, radial));

  // Stand upright monuments flush/perpendicular to the curved globe near the horizon or
  // during tilted side-view / 3D / flight-sim inspection; apply viewing tilt smoothly only when looking straight down.
  const topDownScale = placement.preserveTilt ? 1 : (placement.topDownBlendScale ?? 1);
  const topDownBlend = placement.preserveTilt ? 1 : smoothstep(0.48, 0.94, radial[2]) * topDownScale;
  const tiltNorth = (placement.tiltNorth ?? 0.56) * topDownBlend;
  const tiltEast = (placement.tiltEast ?? 0) * topDownBlend;
  let leanNorth = north;
  let leanEast = east;
  if (!placement.preserveTilt && placement.tiltBearing) {
    // When rotating compass bearing in flat 2D view (tilt ≈ 0), lean toward screen-up rather than sideways.
    const cb = Math.cos(placement.tiltBearing);
    const sb = Math.sin(placement.tiltBearing);
    leanNorth = [
      north[0] * cb + east[0] * sb,
      north[1] * cb + east[1] * sb,
      north[2] * cb + east[2] * sb,
    ];
    leanEast = [
      east[0] * cb - north[0] * sb,
      east[1] * cb - north[1] * sb,
      east[2] * cb - north[2] * sb,
    ];
  }
  const up = unit([
    radial[0] + tiltNorth * leanNorth[0] + tiltEast * leanEast[0],
    radial[1] + tiltNorth * leanNorth[1] + tiltEast * leanEast[1],
    radial[2] + tiltNorth * leanNorth[2] + tiltEast * leanEast[2],
  ]);

  // Orthonormal right-handed basis where +X ≈ east, +Y = up, +Z ≈ south (toward viewer).
  const baseRight = unit(cross(north, up));
  const baseForward = unit(cross(baseRight, up));

  const spin = placement.spinSpeed ? timeMs * placement.spinSpeed : 0;
  let facingYaw = placement.yaw ?? 0;
  if (placement.headingAhead && placement.headingBehind) {
    // Face the direction of travel as it actually appears on the globe: project the chart points just
    // ahead of and behind the monument and measure that vector in its local right/forward plane.
    const a = projectSphere(placement.headingAhead[0], placement.headingAhead[1], view);
    const b = projectSphere(placement.headingBehind[0], placement.headingBehind[1], view);
    const d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const dRight = d[0] * baseRight[0] + d[1] * baseRight[1] + d[2] * baseRight[2];
    const dForward = d[0] * baseForward[0] + d[1] * baseForward[1] + d[2] * baseForward[2];
    if (Math.hypot(dRight, dForward) > 1e-6) {
      // Models face local +Z (toward the viewer at yaw 0), so +Z must point along the travel vector.
      facingYaw = Math.atan2(-dRight, dForward) + (placement.headingOffset ?? 0);
    }
  }
  const yaw = facingYaw + spin;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const right = [
    baseRight[0] * cy + baseForward[0] * sy,
    baseRight[1] * cy + baseForward[1] * sy,
    baseRight[2] * cy + baseForward[2] * sy,
  ];
  const forward = [
    baseForward[0] * cy - baseRight[0] * sy,
    baseForward[1] * cy - baseRight[1] * sy,
    baseForward[2] * cy - baseRight[2] * sy,
  ];

  const focusScale = placement.focusScale ?? 1;
  const clipMinY = Math.max(0, Math.min(0.9, placement.clipMinY ?? 0));
  const visibleSpan = Math.max(0.05, 1 - clipMinY);
  const visibleHeight = scaleForZoom(placement.baseHeight ?? 0.056, placement.zoomDamp ?? 0.32, view.scale) * focusScale;
  const height = visibleHeight / visibleSpan;
  const bob = placement.bobAmp
    ? Math.sin(timeMs * (placement.bobSpeed ?? 0.0014) + (placement.bobPhase ?? 0)) * placement.bobAmp
    : 0;
  const hover = placement.hover
    ? scaleForZoom(placement.hover, placement.zoomDamp ?? 0.32, view.scale) * focusScale + bob * (visibleHeight / (placement.baseHeight || 0.056))
    : 0;
  const sink = (clipMinY + (placement.sink ?? 0) * visibleSpan) * height;

  const origin = [
    radial[0] + radial[0] * hover - up[0] * sink,
    radial[1] + radial[1] * hover - up[1] * sink,
    radial[2] + radial[2] * hover - up[2] * sink,
  ];

  // Surface contact/drop shadow sits flush just above the unit sphere at every zoom level.
  const shadowLift = 0.0018 / Math.pow(Math.max(1, Number(view.scale) || 1), 0.65);
  const shadowRadius = scaleForZoom(placement.shadowRadius ?? (placement.baseHeight ?? 0.056) * 0.58, placement.zoomDamp ?? 0.32, view.scale) * focusScale;
  const shadowOrigin = [
    radial[0] * (1 + shadowLift),
    radial[1] * (1 + shadowLift),
    radial[2] * (1 + shadowLift),
  ];

  return {
    origin,
    radial,
    right,
    up,
    forward,
    height,
    clipMinY,
    depth: radial[2],
    grounded: !placement.hover,
    shadowOrigin,
    shadowEast: east,
    shadowNorth: north,
    shadowRadius,
    shadowOpacity: placement.shadowOpacity ?? (placement.hover ? 0.40 : 0.36),
    flap: monumentFlap(placement, timeMs),
  };
}

/**
 * Monument frame for the Google-Earth style 3D terrain camera & Flight Simulator (tilt + bearing + perspective + relief).
 * Carries the monument's true 3D frame into tilted camera space (`q`) so the vertex shader performs exact
 * per-vertex perspective projection and depth-buffer matching with `TERRAIN_VS_BASE`.
 * Upright monuments stand strictly perpendicular to the curved globe (`up = radial`) once tilted, while
 * `preserveTilt` landmarks (e.g. Sword of Sargeras) preserve their physical slant in world space.
 *
 * @param {object} pose `{ tilt, bearing, radius, height, elevation, elevationScale }` where radius/height
 *   are CSS pixels (globe radius and viewport height) and elevation is the normalized DEM sample.
 */
export function monumentFrameOnPose(site, view, pose, placement = {}, timeMs = 0) {
  const tilt = Math.max(0, Number(pose.tilt) || 0);
  const bearing = Number(pose.bearing) || 0;
  // Smoothly stand upright monuments truly vertical (perpendicular to the curved globe) as camera tilts into 3D/flight view.
  const topDownBlendScale = 1 - smoothstep(0.05, 0.45, tilt);
  const base = monumentFrameOnSphere(site, view, {
    ...placement,
    cullZ: -1,
    topDownBlendScale,
    tiltBearing: bearing,
  }, timeMs);
  if (!base) return null;
  const cb = Math.cos(bearing);
  const sb = Math.sin(bearing);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const rot = v => {
    const bx = v[0] * cb - v[1] * sb;
    const by = v[0] * sb + v[1] * cb;
    return [bx, by * ct + v[2] * st, -by * st + v[2] * ct];
  };
  const k = (Number(pose.radius) || 1) * perspectiveInvDistance(pose.height, tilt);
  const elevDelta = (Number(pose.elevation) || 0) * (Number(pose.elevationScale) || 0);
  const toCameraQ = p => rot([
    p[0] + base.radial[0] * elevDelta,
    p[1] + base.radial[1] * elevDelta,
    p[2] + base.radial[2] * elevDelta - 1,
  ]);
  const groundQ = toCameraQ(base.radial);
  const denom = 1 - groundQ[2] * k;
  if (denom <= 0.10) return null;
  // Visibility: outward normal dotted with the camera ray, matching projectTiltedPoint's depth.
  const n = rot(base.radial);
  const vx = -k * groundQ[0];
  const vy = -k * groundQ[1];
  const vLen = Math.hypot(vx, vy, denom) || 1;
  const depth = (n[0] * vx + n[1] * vy + n[2] * denom) / vLen;
  if (depth < (placement.cullZ ?? -0.18)) return null;
  const originQ = toCameraQ(base.origin);
  const shadowQ = toCameraQ(base.shadowOrigin);
  return {
    ...base,
    origin: originQ,
    radial: [groundQ[0] / denom, groundQ[1] / denom, depth],
    right: rot(base.right),
    up: rot(base.up),
    forward: rot(base.forward),
    height: base.height,
    screenHeight: base.height / denom,
    perspK: k,
    depth,
    shadowOrigin: shadowQ,
    shadowEast: rot(base.shadowEast),
    shadowNorth: rot(base.shadowNorth),
    shadowRadius: base.shadowRadius,
  };
}

/**
 * Monument frame in unified true-3D Flight Simulator ship-centered coordinates (`+X` starboard,
 * `+Y` local up, `-Z` forward along ship heading, planet center at `(0, -(R + H), 0)`).
 * Projects through the exact same `viewProj` matrix as `TERRAIN_VS_BASE` and the Three.js aircraft.
 */
export function monumentFrameOnFlight(site, view, flightCamera, placement = {}, timeMs = 0) {
  if (!flightCamera?.viewProj) return null;
  const base = monumentFrameOnSphere(site, view, {
    ...placement,
    cullZ: -1,
    topDownBlendScale: 0,
  }, timeMs);
  if (!base) return null;

  const heading = Number(flightCamera.heading) || 0;
  const planetR = Math.max(1, Number(flightCamera.planetRadius) || 240);
  const altH = Math.max(0.2, Number(flightCamera.altitudeWorld) || 10);
  const camPos = Array.isArray(flightCamera.cameraPos) ? flightCamera.cameraPos : [0, 0.3, 2.0];
  const elevDelta = (Number(flightCamera.elevation) || 0) * (Number(flightCamera.elevationScale) || 0);

  const cb = Math.cos(heading);
  const sb = Math.sin(heading);
  const toShipDir = ([vx, vy, vz]) => [
    vx * cb - vy * sb,
    vz,
    -(vx * sb + vy * cb),
  ];
  const toShipPos = p => {
    const px = p[0] + base.radial[0] * elevDelta;
    const py = p[1] + base.radial[1] * elevDelta;
    const pz = p[2] + base.radial[2] * elevDelta;
    const bx = px * cb - py * sb;
    const by = px * sb + py * cb;
    return [
      bx * planetR,
      (pz - 1) * planetR - altH,
      -by * planetR,
    ];
  };

  const groundShip = toShipPos(base.radial);
  const nShip = toShipDir(base.radial);
  const vx = camPos[0] - groundShip[0];
  const vy = camPos[1] - groundShip[1];
  const vz = camPos[2] - groundShip[2];
  const vLen = Math.hypot(vx, vy, vz) || 1;
  const depth = (nShip[0] * vx + nShip[1] * vy + nShip[2] * vz) / vLen;
  if (depth < (placement.cullZ ?? -0.18)) return null;

  // Clip-space frustum check using the shared 4x4 column-major viewProj matrix.
  const m = flightCamera.viewProj;
  const ox = groundShip[0], oy = groundShip[1], oz = groundShip[2];
  const clipX = m[0] * ox + m[4] * oy + m[8] * oz + m[12];
  const clipY = m[1] * ox + m[5] * oy + m[9] * oz + m[13];
  const clipW = m[3] * ox + m[7] * oy + m[11] * oz + m[15];
  const hWorld = base.height * planetR;
  if (clipW <= -hWorld * 1.6) return null;
  if (clipW > 0.05) {
    const padNdc = 1.45 + (hWorld * 2.2) / clipW;
    if (Math.abs(clipX / clipW) > padNdc || Math.abs(clipY / clipW) > padNdc) return null;
  }

  return {
    ...base,
    origin: toShipPos(base.origin),
    radial: groundShip,
    right: toShipDir(base.right),
    up: toShipDir(base.up),
    forward: toShipDir(base.forward),
    height: hWorld,
    screenHeight: hWorld,
    perspK: 0,
    depth,
    shadowOrigin: toShipPos(base.shadowOrigin),
    shadowEast: toShipDir(base.shadowEast),
    shadowNorth: toShipDir(base.shadowNorth),
    shadowRadius: base.shadowRadius * planetR,
  };
}

/**
 * Wing-flap parameters `[amplitudeRad, phaseRad, pivotY, hingeSpan]` for flying monuments, or null.
 * Wings (|x| beyond the body) rotate about a spanwise hinge in the vertex shader.
 */
function monumentFlap(placement, timeMs) {
  const flap = placement.flap;
  if (!flap || !(flap.amp > 0)) return null;
  return [flap.amp, timeMs * (flap.speed ?? 0.006) + (flap.phase ?? 0), flap.pivot ?? 0.5, flap.hinge ?? 0.5];
}

/**
 * Compute rotated 3D frame on a tilted planar slab (e.g., Outland Hellfire Peninsula).
 */
export function monumentFrameOnSlab(slabPoint, rotation, scale, placement = {}, timeMs = 0) {
  if (!slabPoint || !rotation) return null;
  const [sy, cy, sp, cp] = rotation;
  const rot = ([x, y, z]) => {
    const d = x * sy + z * cy;
    return [x * cy - z * sy, y * cp - d * sp, y * sp + d * cp];
  };
  const radial = rot([0, 0, 1]);
  if (radial[2] < 0.025) return null;
  const east = rot([1, 0, 0]);
  const north = rot([0, 1, 0]);
  const originBase = rot(slabPoint);

  const topDownBlend = placement.preserveTilt ? 1 : smoothstep(0.76, 0.97, radial[2]);
  const tiltNorth = (placement.tiltNorth ?? 0.56) * 0.55 * topDownBlend;
  const tiltEast = (placement.tiltEast ?? 0) * 0.55 * topDownBlend;
  const up = unit([
    radial[0] + tiltNorth * north[0] + tiltEast * east[0],
    radial[1] + tiltNorth * north[1] + tiltEast * east[1],
    radial[2] + tiltNorth * north[2] + tiltEast * east[2],
  ]);
  const baseRight = unit(cross(north, up));
  const baseForward = unit(cross(baseRight, up));

  const yaw = (placement.yaw ?? 0) + (placement.spinSpeed ? timeMs * placement.spinSpeed : 0);
  const cyaw = Math.cos(yaw);
  const syaw = Math.sin(yaw);
  const right = [
    baseRight[0] * cyaw + baseForward[0] * syaw,
    baseRight[1] * cyaw + baseForward[1] * syaw,
    baseRight[2] * cyaw + baseForward[2] * syaw,
  ];
  const forward = [
    baseForward[0] * cyaw - baseRight[0] * syaw,
    baseForward[1] * cyaw - baseRight[1] * syaw,
    baseForward[2] * cyaw - baseRight[2] * syaw,
  ];

  const focusScale = placement.focusScale ?? 1;
  const baseH = placement.slabHeight ?? (placement.baseHeight ?? 0.056) * 1.45;
  const height = scaleForZoom(baseH, placement.zoomDamp ?? 0.28, scale) * focusScale;
  const bob = placement.bobAmp
    ? Math.sin(timeMs * (placement.bobSpeed ?? 0.0014) + (placement.bobPhase ?? 0)) * placement.bobAmp
    : 0;
  const hover = placement.hover
    ? scaleForZoom(placement.hover, placement.zoomDamp ?? 0.28, scale) * focusScale + bob * (height / (baseH || 0.08))
    : 0;
  const sink = (placement.sink ?? 0.03) * height;
  const origin = [
    originBase[0] + radial[0] * hover - up[0] * sink,
    originBase[1] + radial[1] * hover - up[1] * sink,
    originBase[2] + radial[2] * hover - up[2] * sink,
  ];
  const shadowRadius = height * 0.62;
  const shadowOrigin = [
    originBase[0] + radial[0] * 0.002,
    originBase[1] + radial[1] * 0.002,
    originBase[2] + radial[2] * 0.002,
  ];

  return {
    origin,
    radial,
    right,
    up,
    forward,
    height,
    depth: radial[2],
    grounded: !placement.hover,
    shadowOrigin,
    shadowEast: east,
    shadowNorth: north,
    shadowRadius,
    shadowOpacity: placement.shadowOpacity ?? 0.42,
  };
}

/**
 * Project a 3D monument frame into 2D screen hit coordinates for transparent click targets.
 */
export function projectMonumentHit(frame, [cx, cy], radius, width, height, aspectX = 0.72) {
  if (!frame) return null;
  const { origin, right, up, forward, height: h, depth } = frame;
  const perspK = Number(frame.perspK) || 0;
  const y0 = frame.clipMinY || 0;
  const yAt = t => y0 + (1 - y0) * t;
  const toScreen = (lx, ly, lz) => {
    const wx = origin[0] + h * (lx * right[0] + ly * up[0] + lz * forward[0]);
    const wy = origin[1] + h * (lx * right[1] + ly * up[1] + lz * forward[1]);
    const wz = origin[2] + h * (lx * right[2] + ly * up[2] + lz * forward[2]);
    const denom = perspK > 0 ? Math.max(0.05, 1 - wz * perspK) : 1;
    return [cx + (wx / denom) * radius, cy - (wy / denom) * radius, wz];
  };
  const base = toScreen(0, yAt(0.04), 0);
  const mid = toScreen(0, yAt(0.48), 0);
  const hilt = toScreen(0, yAt(0.58), 0);
  const top = toScreen(0, yAt(0.98), 0);
  const hw = aspectX * 0.5 * (1 - y0);
  const samples = [
    base, top, mid,
    toScreen(-hw, yAt(0.35), 0), toScreen(hw, yAt(0.35), 0),
    toScreen(-hw, yAt(0.72), 0), toScreen(hw, yAt(0.72), 0),
    toScreen(0, yAt(0.5), hw), toScreen(0, yAt(0.5), -hw),
  ];
  if (perspK === 0 && base[2] <= -0.15 && top[2] <= 0) return null;
  if (perspK > 0 && depth <= -0.18) return null;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [sx, sy] of samples) {
    if (sx < minX) minX = sx;
    if (sx > maxX) maxX = sx;
    if (sy < minY) minY = sy;
    if (sy > maxY) maxY = sy;
  }
  if (maxX < -30 || minX > width + 30 || maxY < -30 || minY > height + 30) return null;
  const widthPx = Math.max(24, maxX - minX);
  const heightPx = Math.max(24, maxY - minY);
  return {
    visible: true,
    depth,
    cx: (minX + maxX) * 0.5,
    cy: (minY + maxY) * 0.5,
    rx: widthPx * 0.5,
    ry: heightPx * 0.5,
    widthPx,
    heightPx,
    base,
    mid,
    hilt,
    pommel: top,
    top,
    lengthPx: Math.hypot(top[0] - base[0], top[1] - base[1]),
  };
}

// ---------------------------------------------------------------------------
// WebGL1 Shaders & GPU Pass
// ---------------------------------------------------------------------------

const MONUMENT_VS = `
  attribute vec3 aPosition;
  attribute vec3 aNormal;
  attribute vec2 aUv;
  uniform vec3 uOrigin;
  uniform vec3 uRight;
  uniform vec3 uUp;
  uniform vec3 uForward;
  uniform float uScale;
  uniform vec4 uFlap;
  uniform vec2 uScreenOrigin;
  uniform vec2 uScreenScale;
  uniform float uZScale;
  uniform float uPerspK;
  uniform float uUseViewProj;
  uniform mat4 uViewProj;
  varying highp vec3 vWorldPos;
  varying highp vec3 vWorldNormal;
  varying highp vec2 vUv;
  varying highp float vLocalY;
  void main() {
    vec3 pos = aPosition;
    vec3 nrm = aNormal;
    if (uFlap.x > 0.0001) {
      // Blend out from the shoulders and above the legs so the body stays put.
      float side = aPosition.x >= 0.0 ? 1.0 : -1.0;
      float reach = smoothstep(0.14, max(uFlap.w, 0.15), abs(aPosition.x));
      reach *= smoothstep(uFlap.z - 0.09, uFlap.z, aPosition.y);
      float stroke = sin(uFlap.y) + 0.24 * sin(2.0 * uFlap.y + 0.9);
      float ang = side * uFlap.x * reach * stroke;
      float ca = cos(ang);
      float sa = sin(ang);
      float pivotX = side * 0.06;
      float px = aPosition.x - pivotX;
      float py = aPosition.y - uFlap.z;
      pos.x = px * ca - py * sa + pivotX;
      pos.y = py * ca + px * sa + uFlap.z;
      nrm.x = aNormal.x * ca - aNormal.y * sa;
      nrm.y = aNormal.y * ca + aNormal.x * sa;
    }
    vec3 worldPos = uOrigin + uScale * (pos.x * uRight + pos.y * uUp + pos.z * uForward);
    vWorldPos = worldPos;
    vWorldNormal = nrm.x * uRight + nrm.y * uUp + nrm.z * uForward;
    vUv = aUv;
    vLocalY = aPosition.y;
    if (uUseViewProj > 0.5) {
      gl_Position = uViewProj * vec4(worldPos, 1.0);
    } else {
      float w = 1.0 - worldPos.z * uPerspK;
      vec2 clipXY = uScreenOrigin * w + worldPos.xy * uScreenScale;
      float ndcZ = clamp(-worldPos.z * uZScale, -0.98, 0.98);
      gl_Position = vec4(clipXY, ndcZ * w, w);
    }
  }
`;

const MONUMENT_FS = `
  precision highp float;
  uniform sampler2D uMap;
  uniform float uHasTexture;
  uniform vec4 uBaseColor;
  uniform vec3 uEmissiveFactor;
  uniform vec4 uEmissiveTint;
  uniform vec3 uBaseGlow;
  uniform float uAlphaMode;
  uniform float uAlphaCutoff;
  uniform float uAdditive;
  uniform float uAdditiveBase;
  uniform float uUnlit;
  uniform float uGrounded;
  uniform float uClipMinY;
  uniform float uOpacity;
  uniform float uHover;
  uniform float uSphereClip;
  uniform float uPremultiplied;
  uniform float uPerspK;
  uniform float uUseViewProj;
  uniform vec3 uCameraPos;
  uniform vec3 uSun;
  varying highp vec3 vWorldPos;
  varying highp vec3 vWorldNormal;
  varying highp vec2 vUv;
  varying highp float vLocalY;

  void main() {
    if (vLocalY < uClipMinY) discard;
    if (uSphereClip > 0.5) {
      float r2 = dot(vWorldPos.xy, vWorldPos.xy);
      if (r2 <= 1.0 && vWorldPos.z <= sqrt(1.0 - r2)) discard;
    }

    vec4 texel = uHasTexture > 0.5 ? texture2D(uMap, vUv) : vec4(1.0);
    vec4 base = texel * uBaseColor;

    if (uAlphaMode > 0.5 && uAlphaMode < 1.5 && base.a < uAlphaCutoff) discard;

    vec3 n = normalize(vWorldNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 sun = normalize(uSun);
    vec3 viewDir = uUseViewProj > 0.5
      ? normalize(uCameraPos - vWorldPos)
      : (uPerspK > 0.0001
          ? normalize(vec3(-vWorldPos.xy * uPerspK, max(0.05, 1.0 - vWorldPos.z * uPerspK)))
          : vec3(0.0, 0.0, 1.0));
    float ndl = dot(n, sun);
    float diffuse = max(0.0, ndl);
    float wrap = max(0.0, ndl * 0.5 + 0.5);
    float ndv = abs(dot(n, viewDir));
    float camFill = 0.5 + 0.5 * ndv;
    float rim = pow(1.0 - min(1.0, ndv), 2.4);

    if (uAdditiveBase > 0.5) {
      // Translucent deep-toned architectural core for additive-only arcane models (e.g. Dalaran)
      // so spires read crisply with rich royal saturation over bright parchment & snow maps.
      float lum = dot(texel.rgb, vec3(0.299, 0.587, 0.114));
      float alpha = clamp(max(lum, base.a) * 0.86, 0.0, 0.92) * uOpacity;
      if (alpha < 0.04) discard;
      vec3 bodyCol = mix(uBaseColor.rgb * 0.34, base.rgb * 0.72, 0.55) * (0.68 + 0.34 * diffuse + 0.22 * rim);
      bodyCol += vec3(0.55, 0.36, 0.85) * rim * (0.22 + 0.30 * uHover);
      gl_FragColor = vec4(uPremultiplied > 0.5 ? bodyCol * alpha : bodyCol, alpha);
      return;
    }

    if (uAdditive > 0.5) {
      vec3 emTex = texel.rgb;
      if (uEmissiveTint.a > 0.01) {
        float lum = dot(emTex, vec3(0.299, 0.587, 0.114));
        emTex = mix(emTex, vec3(lum * 1.55) * uEmissiveTint.rgb, uEmissiveTint.a);
      }
      vec3 rawGlow = emTex * base.a * uEmissiveFactor * (0.96 + uHover * 0.34) * uOpacity;
      // Soft filmic shoulder keeps vortex veins & arcane spires vividly saturated instead of clipping white.
      vec3 glow = rawGlow / (vec3(1.0) + rawGlow * 0.38);
      float peak = max(glow.r, max(glow.g, glow.b));
      if (peak < 0.02) discard;
      gl_FragColor = vec4(glow, clamp(peak, 0.0, 1.0));
      return;
    }

    vec3 halfVec = normalize(sun + viewDir);
    float spec = pow(max(0.0, dot(n, halfVec)), 18.0) * 0.24;
    float hasBaseGlow = step(0.01, uBaseGlow.r + uBaseGlow.g + uBaseGlow.b);
    float normLocalY = (vLocalY - uClipMinY) / max(0.05, 1.0 - uClipMinY);
    float ao = (uGrounded > 0.5 && hasBaseGlow < 0.5) ? mix(0.80, 1.0, smoothstep(0.0, 0.12, normLocalY)) : 1.0;
    float woundBounce = (1.0 - smoothstep(0.0, 0.26, normLocalY)) * hasBaseGlow;

    vec3 lit;
    if (uUnlit > 0.5) {
      vec3 unlitCol = base.rgb;
      if (uEmissiveTint.a > 0.01) {
        float lum = dot(unlitCol, vec3(0.299, 0.587, 0.114));
        unlitCol = mix(unlitCol, vec3(lum * 1.35) * uEmissiveTint.rgb, uEmissiveTint.a);
      }
      // Gentle sculptural facet shading preserves crystal detail (e.g. Beledar, Frozen Throne ice) without clipping white.
      float crystalShade = 0.76 + 0.24 * diffuse + 0.08 * wrap;
      vec3 rimGlow = mix(vec3(0.22, 0.18, 0.10), vec3(0.55, 0.44, 0.24), uHover) * rim;
      lit = unlitCol * crystalShade * (1.0 + uHover * 0.16) + rimGlow;
    } else {
      float shade = (0.56 + 0.44 * diffuse + 0.16 * wrap + 0.14 * camFill) * ao;
      vec3 rimCol = mix(vec3(0.36, 0.30, 0.24), vec3(1.0, 0.88, 0.58), uHover);
      float rimAmt = 0.16 + 0.38 * uHover;
      lit = base.rgb * shade + vec3(1.0, 0.94, 0.84) * spec + rimCol * rim * rimAmt;
      lit += uBaseGlow * woundBounce;
      lit += texel.rgb * uEmissiveFactor * 0.55;
    }

    float outAlpha = uAlphaMode > 1.5 ? base.a * uOpacity : uOpacity;
    if (outAlpha < 0.01) discard;
    gl_FragColor = vec4(uPremultiplied > 0.5 ? lit * outAlpha : lit, outAlpha);
  }
`;

const SHADOW_VS = `
  attribute vec2 aQuad;
  uniform vec3 uOrigin;
  uniform vec3 uEast;
  uniform vec3 uNorth;
  uniform float uRadius;
  uniform vec2 uScreenOrigin;
  uniform vec2 uScreenScale;
  uniform float uZScale;
  uniform float uPerspK;
  uniform float uDepthBias;
  uniform float uUseViewProj;
  uniform mat4 uViewProj;
  varying highp vec3 vWorldPos;
  varying highp vec2 vQuad;
  void main() {
    vec3 worldPos = uOrigin + uRadius * (aQuad.x * uEast + aQuad.y * uNorth);
    vWorldPos = worldPos;
    vQuad = aQuad;
    if (uUseViewProj > 0.5) {
      vec4 clip = uViewProj * vec4(worldPos, 1.0);
      clip.z -= uDepthBias * clip.w;
      gl_Position = clip;
    } else {
      float w = 1.0 - worldPos.z * uPerspK;
      vec2 clipXY = uScreenOrigin * w + worldPos.xy * uScreenScale;
      float ndcZ = clamp(-worldPos.z * uZScale - uDepthBias, -0.98, 0.98);
      gl_Position = vec4(clipXY, ndcZ * w, w);
    }
  }
`;

const SHADOW_FS = `
  precision highp float;
  uniform float uOpacity;
  uniform float uSphereClip;
  uniform float uPremultiplied;
  varying highp vec3 vWorldPos;
  varying highp vec2 vQuad;
  void main() {
    if (uSphereClip > 0.5) {
      float r2 = dot(vWorldPos.xy, vWorldPos.xy);
      if (r2 > 1.0) discard;
    }
    float d = length(vQuad);
    if (d >= 1.0) discard;
    float falloff = exp(-3.4 * d * d) * smoothstep(1.0, 0.45, d);
    float a = uOpacity * falloff;
    vec3 col = vec3(0.04, 0.025, 0.055);
    gl_FragColor = vec4(uPremultiplied > 0.5 ? col * a : col, a);
  }
`;

function prepareWebGL1Image(img, wantsRepeat) {
  const w = img.width || img.naturalWidth || 0;
  const h = img.height || img.naturalHeight || 0;
  if (!w || !h) return { source: img, pot: false };
  if (isPowerOfTwo(w) && isPowerOfTwo(h)) return { source: img, pot: true };
  if (!wantsRepeat || typeof document === 'undefined') return { source: img, pot: false };
  const pw = nextPowerOfTwo(w);
  const ph = nextPowerOfTwo(h);
  const canvas = document.createElement('canvas');
  canvas.width = pw;
  canvas.height = ph;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { source: img, pot: false };
  ctx.drawImage(img, 0, 0, pw, ph);
  return { source: canvas, pot: true };
}

function uploadMonumentToGl(gl, model) {
  const groupBuffers = model.groups.map(g => {
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, g.interleaved, gl.STATIC_DRAW);
    return { vbo, vertexCount: g.vertexCount };
  });

  const makePrim = prim => {
    let ibo = null;
    let indexType = gl.UNSIGNED_SHORT;
    if (prim.indices) {
      ibo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, prim.indices, gl.STATIC_DRAW);
      indexType = prim.indices instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    }
    return { ...prim, ibo, indexType };
  };

  const opaquePrims = model.opaquePrims.map(makePrim);
  const blendPrims = model.blendPrims.map(makePrim);
  const additivePrims = model.additivePrims.map(makePrim);

  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT_INDEX);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

  const glTextures = model.textures.map(texSpec => {
    const img = model.decodedImages?.[texSpec.imageIndex];
    if (!img) return null;
    const wantsRepeat = texSpec.wrapS === 10497 || texSpec.wrapT === 10497;
    const { source, pot } = prepareWebGL1Image(img, wantsRepeat);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (pot) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, texSpec.wrapS === 33071 ? gl.CLAMP_TO_EDGE : gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, texSpec.wrapT === 33071 ? gl.CLAMP_TO_EDGE : gl.REPEAT);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  });

  return { groupBuffers, opaquePrims, blendPrims, additivePrims, glTextures, loadedAt: model.loadedAt };
}

/**
 * Create a self-contained WebGL1 pass that renders real Blizzard CASC GLB monuments
 * plus soft surface drop-shadows directly inside the globe or planar slab WebGL context.
 */
const NO_FLAP = new Float32Array(4);

export function createMonumentPass(gl, compile, { sphereClip = true, zScale = 0.55, premultiplied = false } = {}) {
  // Enable 32-bit element indices in WebGL1 so large WMO monuments (>65k verts, e.g. Icecrown Citadel) render cleanly.
  gl.getExtension?.('OES_element_index_uint');
  const link = (vs, fs) => {
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || 'Monument shader could not link');
    }
    return prog;
  };

  const meshProg = link(MONUMENT_VS, MONUMENT_FS);
  const shadowProg = link(SHADOW_VS, SHADOW_FS);

  const mAttr = {
    pos: gl.getAttribLocation(meshProg, 'aPosition'),
    norm: gl.getAttribLocation(meshProg, 'aNormal'),
    uv: gl.getAttribLocation(meshProg, 'aUv'),
  };
  const mUni = Object.fromEntries([
    'uOrigin', 'uRight', 'uUp', 'uForward', 'uScale', 'uFlap',
    'uScreenOrigin', 'uScreenScale', 'uZScale', 'uPerspK', 'uUseViewProj', 'uViewProj', 'uCameraPos',
    'uMap', 'uHasTexture', 'uBaseColor', 'uEmissiveFactor', 'uEmissiveTint', 'uBaseGlow',
    'uAlphaMode', 'uAlphaCutoff', 'uAdditive', 'uAdditiveBase', 'uUnlit', 'uGrounded', 'uClipMinY',
    'uOpacity', 'uHover', 'uSphereClip', 'uPremultiplied', 'uSun',
  ].map(name => [name, gl.getUniformLocation(meshProg, name)]));

  const sAttrPos = gl.getAttribLocation(shadowProg, 'aQuad');
  const sUni = Object.fromEntries([
    'uOrigin', 'uEast', 'uNorth', 'uRadius',
    'uScreenOrigin', 'uScreenScale', 'uZScale', 'uPerspK', 'uDepthBias', 'uUseViewProj', 'uViewProj',
    'uOpacity', 'uSphereClip', 'uPremultiplied',
  ].map(name => [name, gl.getUniformLocation(shadowProg, name)]));

  const shadowQuad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, shadowQuad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const gpuCache = new Map();

  function getGpuModel(slug, onReady) {
    const existing = gpuCache.get(slug);
    if (existing) return existing;
    const cpu = requestMonumentModel(slug, onReady);
    if (!cpu) return null;
    const gpu = uploadMonumentToGl(gl, cpu);
    gpuCache.set(slug, gpu);
    return gpu;
  }

  function bindGroup(gpu, groupId, state) {
    if (state.boundGroup === groupId && state.boundGpu === gpu) return;
    const { vbo } = gpu.groupBuffers[groupId];
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.vertexAttribPointer(mAttr.pos, 3, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(mAttr.norm, 3, gl.FLOAT, false, 32, 12);
    gl.vertexAttribPointer(mAttr.uv, 2, gl.FLOAT, false, 32, 24);
    state.boundGroup = groupId;
    state.boundGpu = gpu;
  }

  function drawPrimList(gpu, prims, opacity, emissiveTint, state, additiveBase = false) {
    for (let i = 0; i < prims.length; i++) {
      const prim = prims[i];
      const mat = prim.material;
      bindGroup(gpu, prim.groupId, state);

      if (mat.doubleSided) gl.disable(gl.CULL_FACE);
      else {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
      }

      const tex = mat.texIndex >= 0 ? gpu.glTextures[mat.texIndex] : null;
      if (tex) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1f(mUni.uHasTexture, 1);
      } else {
        gl.uniform1f(mUni.uHasTexture, 0);
      }

      gl.uniform4fv(mUni.uBaseColor, mat.baseColor);
      gl.uniform3fv(mUni.uEmissiveFactor, mat.emissiveFactor);
      gl.uniform4fv(mUni.uEmissiveTint, emissiveTint || [1, 1, 1, 0]);
      gl.uniform1f(mUni.uAlphaMode, mat.alphaMode === 'MASK' ? 1 : mat.alphaMode === 'BLEND' ? 2 : 0);
      gl.uniform1f(mUni.uAlphaCutoff, mat.alphaCutoff);
      gl.uniform1f(mUni.uAdditive, mat.additive && !additiveBase ? 1 : 0);
      gl.uniform1f(mUni.uAdditiveBase, additiveBase ? 1 : 0);
      gl.uniform1f(mUni.uUnlit, mat.unlit ? 1 : 0);
      gl.uniform1f(mUni.uOpacity, opacity);

      if (prim.ibo) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, prim.ibo);
        gl.drawElements(gl.TRIANGLES, prim.count, prim.indexType, 0);
      } else {
        gl.drawArrays(gl.TRIANGLES, 0, prim.count);
      }
    }
  }

  return function drawMonuments(items, [cx, cy], radius, pixelWidth, pixelHeight, sun, nowMs = 0, hoveredId = null, onReady = null, flightCamera = null) {
    if (!items || !items.length) return { renderedCount: 0, animatingFade: false };

    const useFlightVP = Boolean(
      flightCamera?.viewProj
      && flightCamera.viewProj.length === 16
      && typeof gl.uniformMatrix4fv === 'function'
    );
    const flightCamPos = useFlightVP && Array.isArray(flightCamera.cameraPos) ? flightCamera.cameraPos : [0, 0.3, 2.0];

    const ready = [];
    let animatingFade = false;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item?.frame || !item.showcaseId) continue;
      const gpu = getGpuModel(item.showcaseId, onReady);
      if (!gpu) continue;
      const age = Math.max(0, nowMs - gpu.loadedAt);
      const t = Math.min(1, age / FADE_IN_MS);
      const opacity = t * t * (3 - 2 * t);
      if (t < 1) animatingFade = true;
      ready.push({ item, gpu, opacity });
    }
    if (!ready.length) return { renderedCount: 0, animatingFade };

    const originX = (2 * cx) / pixelWidth - 1;
    const originY = 1 - (2 * cy) / pixelHeight;
    const scaleX = (2 * radius) / pixelWidth;
    const scaleY = (2 * radius) / pixelHeight;

    // 1. Soft feathered contact / floating shadows directly on the surface.
    gl.useProgram(shadowProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, shadowQuad);
    gl.enableVertexAttribArray(sAttrPos);
    gl.vertexAttribPointer(sAttrPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(sUni.uScreenOrigin, originX, originY);
    gl.uniform2f(sUni.uScreenScale, scaleX, scaleY);
    gl.uniform1f(sUni.uZScale, zScale);
    gl.uniform1f(sUni.uDepthBias, useFlightVP ? 0.00025 : (sphereClip ? 0 : 0.0012));
    gl.uniform1f(sUni.uSphereClip, sphereClip ? 1 : 0);
    gl.uniform1f(sUni.uPremultiplied, premultiplied ? 1 : 0);
    gl.uniform1f(sUni.uUseViewProj, useFlightVP ? 1 : 0);
    if (useFlightVP) gl.uniformMatrix4fv?.(sUni.uViewProj, false, flightCamera.viewProj);

    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(
      premultiplied ? gl.ONE : gl.SRC_ALPHA,
      gl.ONE_MINUS_SRC_ALPHA,
      gl.ONE,
      gl.ONE_MINUS_SRC_ALPHA,
    );
    if (sphereClip) {
      gl.disable(gl.DEPTH_TEST);
    } else {
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(false);
    }

    for (let i = 0; i < ready.length; i++) {
      const { item, opacity } = ready[i];
      const f = item.frame;
      if (!f.shadowRadius || !f.shadowOpacity) continue;
      gl.uniform3fv(sUni.uOrigin, f.shadowOrigin);
      gl.uniform3fv(sUni.uEast, f.shadowEast);
      gl.uniform3fv(sUni.uNorth, f.shadowNorth);
      gl.uniform1f(sUni.uRadius, f.shadowRadius);
      gl.uniform1f(sUni.uPerspK, f.perspK || 0);
      gl.uniform1f(sUni.uOpacity, f.shadowOpacity * opacity);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disableVertexAttribArray(sAttrPos);

    // 2. Textured 3D monuments (opaque/mask first, then alpha-blend, then additive VFX).
    gl.useProgram(meshProg);
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT_INDEX);
    gl.uniform1i(mUni.uMap, TEXTURE_UNIT_INDEX);
    gl.uniform2f(mUni.uScreenOrigin, originX, originY);
    gl.uniform2f(mUni.uScreenScale, scaleX, scaleY);
    gl.uniform1f(mUni.uZScale, zScale);
    gl.uniform1f(mUni.uSphereClip, sphereClip ? 1 : 0);
    gl.uniform1f(mUni.uPremultiplied, premultiplied ? 1 : 0);
    gl.uniform1f(mUni.uUseViewProj, useFlightVP ? 1 : 0);
    if (useFlightVP) {
      gl.uniformMatrix4fv?.(mUni.uViewProj, false, flightCamera.viewProj);
      gl.uniform3f(mUni.uCameraPos, flightCamPos[0] || 0, flightCamPos[1] || 0, flightCamPos[2] || 0);
    }
    gl.uniform3fv(mUni.uSun, sun || [-0.48, 0.62, 0.76]);

    gl.enableVertexAttribArray(mAttr.pos);
    gl.enableVertexAttribArray(mAttr.norm);
    gl.enableVertexAttribArray(mAttr.uv);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    if (sphereClip) {
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
    }

    const bindState = { boundGroup: -1, boundGpu: null };

    // Pass 2a: Opaque & alpha-mask geometry (writes depth).
    for (let i = 0; i < ready.length; i++) {
      const { item, gpu, opacity } = ready[i];
      if (!gpu.opaquePrims.length) continue;
      const f = item.frame;
      const fading = opacity < 0.999;
      gl.depthMask(true);
      if (fading) {
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(
          premultiplied ? gl.ONE : gl.SRC_ALPHA,
          gl.ONE_MINUS_SRC_ALPHA,
          gl.ONE,
          gl.ONE_MINUS_SRC_ALPHA,
        );
      } else {
        gl.disable(gl.BLEND);
      }
      gl.uniform3fv(mUni.uOrigin, f.origin);
      gl.uniform3fv(mUni.uRight, f.right);
      gl.uniform3fv(mUni.uUp, f.up);
      gl.uniform3fv(mUni.uForward, f.forward);
      gl.uniform4fv(mUni.uFlap, f.flap || NO_FLAP);
      gl.uniform1f(mUni.uScale, f.height);
      gl.uniform1f(mUni.uPerspK, f.perspK || 0);
      gl.uniform1f(mUni.uGrounded, f.grounded ? 1 : 0);
      gl.uniform1f(mUni.uClipMinY, f.clipMinY || 0);
      gl.uniform3fv(mUni.uBaseGlow, item.placement?.baseGlow || [0, 0, 0]);
      gl.uniform1f(mUni.uHover, hoveredId && item.id === hoveredId ? 1 : 0);
      drawPrimList(gpu, gpu.opaquePrims, opacity, item.emissiveTint, bindState);
    }

    // Pass 2b: Translucent alpha-blend geometry (reads depth, does not write depth),
    // plus a rich translucent core pass for additive-only arcane models (e.g. Dalaran)
    // so they never wash out to white over bright parchment/snow maps.
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(
      premultiplied ? gl.ONE : gl.SRC_ALPHA,
      gl.ONE_MINUS_SRC_ALPHA,
      gl.ONE,
      gl.ONE_MINUS_SRC_ALPHA,
    );
    for (let i = 0; i < ready.length; i++) {
      const { item, gpu, opacity } = ready[i];
      const additiveOnly = !gpu.opaquePrims.length && !gpu.blendPrims.length && gpu.additivePrims.length > 0;
      if (!gpu.blendPrims.length && !additiveOnly) continue;
      const f = item.frame;
      gl.uniform3fv(mUni.uOrigin, f.origin);
      gl.uniform3fv(mUni.uRight, f.right);
      gl.uniform3fv(mUni.uUp, f.up);
      gl.uniform3fv(mUni.uForward, f.forward);
      gl.uniform4fv(mUni.uFlap, f.flap || NO_FLAP);
      gl.uniform1f(mUni.uScale, f.height);
      gl.uniform1f(mUni.uPerspK, f.perspK || 0);
      gl.uniform1f(mUni.uGrounded, f.grounded ? 1 : 0);
      gl.uniform1f(mUni.uClipMinY, f.clipMinY || 0);
      gl.uniform3fv(mUni.uBaseGlow, item.placement?.baseGlow || [0, 0, 0]);
      gl.uniform1f(mUni.uHover, hoveredId && item.id === hoveredId ? 1 : 0);
      if (gpu.blendPrims.length) {
        drawPrimList(gpu, gpu.blendPrims, opacity, item.emissiveTint, bindState, false);
      }
      if (additiveOnly) {
        drawPrimList(gpu, gpu.additivePrims, opacity, item.emissiveTint, bindState, true);
      }
    }

    // Pass 2c: Additive WoW M2 VFX glow geometry (Dalaran arcane spire, Dark Portal vortex, Acherus runes).
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (let i = 0; i < ready.length; i++) {
      const { item, gpu, opacity } = ready[i];
      if (!gpu.additivePrims.length) continue;
      const additiveOnly = !gpu.opaquePrims.length && !gpu.blendPrims.length;
      const f = item.frame;
      gl.uniform3fv(mUni.uOrigin, f.origin);
      gl.uniform3fv(mUni.uRight, f.right);
      gl.uniform3fv(mUni.uUp, f.up);
      gl.uniform3fv(mUni.uForward, f.forward);
      gl.uniform4fv(mUni.uFlap, f.flap || NO_FLAP);
      gl.uniform1f(mUni.uScale, f.height);
      gl.uniform1f(mUni.uPerspK, f.perspK || 0);
      gl.uniform1f(mUni.uGrounded, 0);
      gl.uniform1f(mUni.uClipMinY, f.clipMinY || 0);
      gl.uniform1f(mUni.uHover, hoveredId && item.id === hoveredId ? 1 : 0);
      drawPrimList(gpu, gpu.additivePrims, additiveOnly ? opacity * 0.56 : opacity, item.emissiveTint, bindState, false);
    }

    // Restore clean WebGL state for caller.
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disableVertexAttribArray(mAttr.pos);
    gl.disableVertexAttribArray(mAttr.norm);
    gl.disableVertexAttribArray(mAttr.uv);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    gl.activeTexture(gl.TEXTURE0);

    return { renderedCount: ready.length, animatingFade };
  };
}
