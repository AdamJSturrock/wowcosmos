/**
 * Pure Node.js Blizzard CASC WMO (Root + Group) and Static M2 Parser
 * for 360° Warcraft Street View panorama baking.
 *
 * Coordinate convention (right-handed cyclic permutation, det = +1, CCW preserved):
 *   WoW local (wx, wy, wz) -> Baker Three.js local (lx, ly, lz) = (wy, wz, wx)
 *   Placement in Three.js camera-relative world:
 *     position = (vp.worldY - worldY, worldZ - eyeZ, vp.worldX - worldX)
 *     rotation.order = 'YXZ'
 *     rotation = (rotX * DEG2RAD, rotY * DEG2RAD, rotZ * DEG2RAD)
 *     scale = placement.scale
 *   Verified to 0.008 yd against live Retail 12.1.7 MODF world bounding boxes.
 */

import { iterateIFFChunks } from './casc-terrain-parser.mjs';
import { parseM2, parseSkin } from './wow-m2-to-glb.mjs';

const DEG2RAD = Math.PI / 180;

// ---------------------------------------------------------------------------
// WMO Root Parser (MOHD, MOMT, MOTX, MOGI, GFID, MODS, MODI, MODN, MODD)
// ---------------------------------------------------------------------------

function readNullString(buf, start, end) {
  let nul = buf.indexOf(0, start);
  if (nul < 0 || nul > end) nul = end;
  return buf.subarray(start, nul).toString('utf8').replace(/\\/g, '/').toLowerCase();
}

export function parseWMORoot(buf) {
  if (!buf || buf.length < 32) {
    throw new Error('WMO root buffer too small');
  }

  let nMaterials = 0;
  let nGroups = 0;
  let nDoodadSets = 0;
  let bbMin = [0, 0, 0];
  let bbMax = [0, 0, 0];

  const materials = [];
  const groups = [];
  const gfid = [];
  const doodadSets = [];
  const modi = [];
  let motxSlice = null;
  let modnSlice = null;
  let moddSlice = null;

  for (const c of iterateIFFChunks(buf)) {
    if (c.tag === 'MOHD' && c.size >= 60) {
      const o = c.dataOffset;
      nMaterials = buf.readUInt32LE(o);
      nGroups = buf.readUInt32LE(o + 4);
      nDoodadSets = buf.readUInt32LE(o + 20);
      bbMin = [buf.readFloatLE(o + 36), buf.readFloatLE(o + 40), buf.readFloatLE(o + 44)];
      bbMax = [buf.readFloatLE(o + 48), buf.readFloatLE(o + 52), buf.readFloatLE(o + 56)];
    } else if (c.tag === 'MOTX') {
      motxSlice = buf.subarray(c.dataOffset, c.nextOffset);
    } else if (c.tag === 'MOMT') {
      for (let i = 0; i + 64 <= c.size; i += 64) {
        const o = c.dataOffset + i;
        const flags = buf.readUInt32LE(o);
        const shader = buf.readUInt32LE(o + 4);
        const blendMode = buf.readUInt32LE(o + 8);
        const tex1 = buf.readUInt32LE(o + 12);
        const tex2 = buf.readUInt32LE(o + 24);
        materials.push({
          flags,
          shader,
          blendMode,
          tex1,
          tex2,
          unlit: (flags & 0x01) !== 0,
          twoSided: (flags & 0x04) !== 0,
          clampS: (flags & 0x40) !== 0,
          clampT: (flags & 0x80) !== 0,
        });
      }
    } else if (c.tag === 'MOGI') {
      for (let i = 0; i + 32 <= c.size; i += 32) {
        const o = c.dataOffset + i;
        const flags = buf.readUInt32LE(o);
        const gMin = [buf.readFloatLE(o + 4), buf.readFloatLE(o + 8), buf.readFloatLE(o + 12)];
        const gMax = [buf.readFloatLE(o + 16), buf.readFloatLE(o + 20), buf.readFloatLE(o + 24)];
        groups.push({
          index: groups.length,
          flags,
          bbMin: gMin,
          bbMax: gMax,
          isInterior: (flags & 0x2000) !== 0 && (flags & 0x08) === 0,
        });
      }
    } else if (c.tag === 'GFID') {
      for (let i = 0; i + 4 <= c.size; i += 4) {
        gfid.push(buf.readUInt32LE(c.dataOffset + i));
      }
    } else if (c.tag === 'MODS') {
      for (let i = 0; i + 32 <= c.size; i += 32) {
        const o = c.dataOffset + i;
        const name = buf.subarray(o, o + 20).toString('ascii').replace(/\0.*$/, '');
        doodadSets.push({
          name,
          startIndex: buf.readUInt32LE(o + 20),
          count: buf.readUInt32LE(o + 24),
        });
      }
    } else if (c.tag === 'MODI') {
      for (let i = 0; i + 4 <= c.size; i += 4) {
        modi.push(buf.readUInt32LE(c.dataOffset + i));
      }
    } else if (c.tag === 'MODN') {
      modnSlice = buf.subarray(c.dataOffset, c.nextOffset);
    } else if (c.tag === 'MODD') {
      moddSlice = buf.subarray(c.dataOffset, c.nextOffset);
    }
  }

  // If MOTX is present (legacy path-based WMO), annotate texPath for fallback
  if (motxSlice && motxSlice.length > 0) {
    for (const m of materials) {
      if (m.tex1 < motxSlice.length) {
        const str = readNullString(motxSlice, m.tex1, motxSlice.length);
        if (str.endsWith('.blp')) {
          m.texPath = str;
          m.tex1 = 0;
        }
      }
    }
  }

  // Parse MODD doodad placements (40 bytes each)
  const doodads = [];
  if (moddSlice && moddSlice.length >= 40) {
    const count = Math.floor(moddSlice.length / 40);
    for (let i = 0; i < count; i++) {
      const o = i * 40;
      const nameAndFlags = moddSlice.readUInt32LE(o);
      const nameIdx = nameAndFlags & 0x00ffffff;
      const flags = (nameAndFlags >>> 24) & 0xff;
      const px = moddSlice.readFloatLE(o + 4);
      const py = moddSlice.readFloatLE(o + 8);
      const pz = moddSlice.readFloatLE(o + 12);
      const qx = moddSlice.readFloatLE(o + 16);
      const qy = moddSlice.readFloatLE(o + 20);
      const qz = moddSlice.readFloatLE(o + 24);
      const qw = moddSlice.readFloatLE(o + 28);
      const scale = moddSlice.readFloatLE(o + 32);
      if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz) || !Number.isFinite(scale) || scale <= 0.01) {
        continue;
      }
      const fid = modi.length > 0 ? (modi[nameIdx] || 0) : 0;
      doodads.push({
        index: i,
        fileDataId: fid,
        flags,
        // Converted to Baker local right-handed (wy, wz, wx)
        pos: [py, pz, px],
        quat: [qy, qz, qx, qw],
        scale,
      });
    }
  }

  // Attach LOD0 FileDataID to each group
  for (let i = 0; i < groups.length; i++) {
    groups[i].fileDataId = gfid[i] || 0;
  }

  return {
    nMaterials,
    nGroups: Math.max(nGroups, groups.length),
    nDoodadSets,
    bbMin,
    bbMax,
    materials,
    groups,
    gfid,
    doodadSets,
    doodads,
  };
}

// ---------------------------------------------------------------------------
// WMO Group Parser (MOGP -> MOVT, MONR, MOTV, MOVI, MOBA, MOCV)
// ---------------------------------------------------------------------------

export function parseWMOGroup(buf) {
  if (!buf || buf.length < 84) return null;

  let mogp = null;
  for (const c of iterateIFFChunks(buf)) {
    if (c.tag === 'MOGP' && c.size > 68) {
      mogp = c;
      break;
    }
  }
  if (!mogp) return null;

  const groupFlags = buf.readUInt32LE(mogp.dataOffset + 8);
  let movtSlice = null;
  let monrSlice = null;
  let motvSlice = null;
  let moviSlice = null;
  let mobaSlice = null;
  let mocvSlice = null;

  for (const sub of iterateIFFChunks(buf, mogp.dataOffset + 68, mogp.nextOffset)) {
    if (sub.tag === 'MOVT' && !movtSlice) movtSlice = buf.subarray(sub.dataOffset, sub.nextOffset);
    else if (sub.tag === 'MONR' && !monrSlice) monrSlice = buf.subarray(sub.dataOffset, sub.nextOffset);
    else if (sub.tag === 'MOTV' && !motvSlice) motvSlice = buf.subarray(sub.dataOffset, sub.nextOffset);
    else if (sub.tag === 'MOVI' && !moviSlice) moviSlice = buf.subarray(sub.dataOffset, sub.nextOffset);
    else if (sub.tag === 'MOBA' && !mobaSlice) mobaSlice = buf.subarray(sub.dataOffset, sub.nextOffset);
    else if (sub.tag === 'MOCV' && !mocvSlice) mocvSlice = buf.subarray(sub.dataOffset, sub.nextOffset);
  }

  if (!movtSlice || !moviSlice || !mobaSlice) return null;

  const vertCount = Math.floor(movtSlice.length / 12);
  const indexCount = Math.floor(moviSlice.length / 2);
  if (vertCount < 3 || indexCount < 3) return null;

  // Convert MOVT (wx, wy, wz) -> Baker local (wy, wz, wx)
  const positions = new Float32Array(vertCount * 3);
  for (let i = 0; i < vertCount; i++) {
    const o = i * 12;
    const wx = movtSlice.readFloatLE(o);
    const wy = movtSlice.readFloatLE(o + 4);
    const wz = movtSlice.readFloatLE(o + 8);
    positions[i * 3] = wy;
    positions[i * 3 + 1] = wz;
    positions[i * 3 + 2] = wx;
  }

  const normals = new Float32Array(vertCount * 3);
  if (monrSlice && monrSlice.length >= vertCount * 12) {
    for (let i = 0; i < vertCount; i++) {
      const o = i * 12;
      const nx = monrSlice.readFloatLE(o);
      const ny = monrSlice.readFloatLE(o + 4);
      const nz = monrSlice.readFloatLE(o + 8);
      normals[i * 3] = ny;
      normals[i * 3 + 1] = nz;
      normals[i * 3 + 2] = nx;
    }
  } else {
    for (let i = 0; i < vertCount; i++) {
      normals[i * 3 + 1] = 1;
    }
  }

  const uvs = new Float32Array(vertCount * 2);
  if (motvSlice && motvSlice.length >= vertCount * 8) {
    for (let i = 0; i < vertCount; i++) {
      const o = i * 8;
      uvs[i * 2] = motvSlice.readFloatLE(o);
      uvs[i * 2 + 1] = motvSlice.readFloatLE(o + 4);
    }
  }

  // Optional baked WMO vertex color/AO (BGRA). Lift dark interior shadows slightly so buildings read warmly.
  let colors = null;
  if (mocvSlice && mocvSlice.length >= vertCount * 4) {
    colors = new Float32Array(vertCount * 3);
    for (let i = 0; i < vertCount; i++) {
      const o = i * 4;
      const b = mocvSlice[o] / 255;
      const g = mocvSlice[o + 1] / 255;
      const r = mocvSlice[o + 2] / 255;
      // WoW MOCV is often subtle tint/AO around 0.5-1.0; blend gently toward white so daylight reads cleanly
      colors[i * 3] = 0.45 + 0.55 * Math.min(1.0, r * 1.35);
      colors[i * 3 + 1] = 0.45 + 0.55 * Math.min(1.0, g * 1.35);
      colors[i * 3 + 2] = 0.45 + 0.55 * Math.min(1.0, b * 1.35);
    }
  }

  const indices = new Uint16Array(indexCount);
  for (let i = 0; i < indexCount; i++) {
    indices[i] = moviSlice.readUInt16LE(i * 2);
  }

  const batches = [];
  const batchCount = Math.floor(mobaSlice.length / 24);
  for (let i = 0; i < batchCount; i++) {
    const o = i * 24;
    const flags = mobaSlice.readUInt8(o + 22);
    const matId = (flags & 0x02) ? mobaSlice.readUInt16LE(o + 10) : mobaSlice.readUInt8(o + 23);
    const startIndex = mobaSlice.readUInt32LE(o + 12);
    const count = mobaSlice.readUInt16LE(o + 16);
    if (matId === 0xff || count < 3 || startIndex + count > indexCount) continue;
    batches.push({ matId, startIndex, count });
  }

  return { groupFlags, vertCount, positions, normals, uvs, colors, indices, batches };
}

// ---------------------------------------------------------------------------
// Distance Culling Helper for WMO Groups in World Space
// ---------------------------------------------------------------------------

function rotatePointYXZ(lx, ly, lz, rotDeg) {
  const rx = rotDeg[0] * DEG2RAD;
  const ry = rotDeg[1] * DEG2RAD;
  const rz = rotDeg[2] * DEG2RAD;
  // Intrinsic YXZ = apply Z, then X, then Y
  let x = lx;
  let y = ly;
  let z = lz;
  if (rz !== 0) {
    const c = Math.cos(rz);
    const s = Math.sin(rz);
    const nx = x * c - y * s;
    const ny = x * s + y * c;
    x = nx; y = ny;
  }
  if (rx !== 0) {
    const c = Math.cos(rx);
    const s = Math.sin(rx);
    const ny = y * c - z * s;
    const nz = y * s + z * c;
    y = ny; z = nz;
  }
  if (ry !== 0) {
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const nx = x * c + z * s;
    const nz = -x * s + z * c;
    x = nx; z = nz;
  }
  return [x, y, z];
}

/**
 * Compute shortest 3D distance from camera (origin in camera-relative space)
 * to a WMO group's local bounding box given the WMO placement.
 */
export function distanceToWMOGroup(group, placement, vp, eyeZ) {
  const cx = (group.bbMin[0] + group.bbMax[0]) * 0.5;
  const cy = (group.bbMin[1] + group.bbMax[1]) * 0.5;
  const cz = (group.bbMin[2] + group.bbMax[2]) * 0.5;
  const radius = 0.5 * Math.hypot(
    group.bbMax[0] - group.bbMin[0],
    group.bbMax[1] - group.bbMin[1],
    group.bbMax[2] - group.bbMin[2],
  ) * (placement.scale || 1);

  const [rx, ry, rz] = rotatePointYXZ(
    cy * (placement.scale || 1),
    cz * (placement.scale || 1),
    cx * (placement.scale || 1),
    placement.rot,
  );
  const px = (vp.worldY - placement.worldY) + rx;
  const py = (placement.worldZ - eyeZ) + ry;
  const pz = (vp.worldX - placement.worldX) + rz;
  return Math.max(0, Math.hypot(px, py, pz) - radius);
}

// ---------------------------------------------------------------------------
// Load & Merge WMO Submeshes (Grouped by Material -> Compact Binary Ready)
// ---------------------------------------------------------------------------

/**
 * Load a Blizzard WMO root + relevant groups within `maxGroupDist` of the camera,
 * merging geometry by material into a clean list of renderable submeshes.
 */
export async function loadWMOMesh(wmoFid, fetchFn, {
  placement = null,
  vp = null,
  eyeZ = 0,
  maxGroupDist = 680,
  maxGroups = 96,
  maxTriangles = 180000,
  rootCache = null,
  groupCache = null,
} = {}) {
  let root = rootCache?.get(wmoFid);
  if (!root) {
    const rootBuf = await fetchFn(wmoFid);
    if (!rootBuf) return null;
    root = parseWMORoot(rootBuf);
    rootCache?.set(wmoFid, root);
  }

  // Pick groups sorted by distance from camera (if placement given)
  const candidates = [];
  for (const g of root.groups) {
    if (!g.fileDataId) continue;
    const dist = placement && vp ? distanceToWMOGroup(g, placement, vp, eyeZ) : 0;
    if (dist > maxGroupDist) continue;
    // Skip pure-interior deep dungeon rooms far from camera (keep exterior + near interiors)
    if (g.isInterior && dist > 110) continue;
    candidates.push({ g, dist });
  }
  candidates.sort((a, b) => a.dist - b.dist);
  const selected = candidates.slice(0, maxGroups);

  // Fetch & parse groups in bounded parallel chunks
  const parsedGroups = [];
  const CONCURRENCY = 8;
  for (let i = 0; i < selected.length; i += CONCURRENCY) {
    const slice = selected.slice(i, i + CONCURRENCY);
    const res = await Promise.all(
      slice.map(async ({ g }) => {
        let pg = groupCache?.get(g.fileDataId);
        if (pg === undefined) {
          try {
            const gb = await fetchFn(g.fileDataId);
            pg = gb ? parseWMOGroup(gb) : null;
          } catch {
            pg = null;
          }
          groupCache?.set(g.fileDataId, pg);
        }
        return pg;
      }),
    );
    for (const pg of res) {
      if (pg) parsedGroups.push(pg);
    }
  }

  // Accumulate geometry grouped by materialId
  const byMat = new Map();
  let totalTris = 0;

  for (const pg of parsedGroups) {
    for (const batch of pg.batches) {
      const triCount = Math.floor(batch.count / 3);
      if (triCount <= 0) continue;
      if (totalTris + triCount > maxTriangles) break;

      const mat = root.materials[batch.matId];
      if (!mat) continue;
      const texFid = mat.tex1 || 0;
      if (!texFid) continue;
      // Skip purely additive/glow-only transparent planes that can clutter without shaders
      if (mat.blendMode >= 3) continue;

      let acc = byMat.get(batch.matId);
      if (!acc) {
        acc = {
          matId: batch.matId,
          texFid,
          blendMode: mat.blendMode,
          twoSided: mat.twoSided || mat.blendMode === 1,
          unlit: mat.unlit,
          clampS: mat.clampS,
          clampT: mat.clampT,
          positions: [],
          normals: [],
          uvs: [],
          colors: [],
          indices: [],
          vertMap: new Map(),
          vertCursor: 0,
        };
        byMat.set(batch.matId, acc);
      }

      // Local remap per group+batch so vertices stay compact
      const localRemap = new Map();
      for (let k = 0; k < batch.count; k++) {
        const srcV = pg.indices[batch.startIndex + k];
        if (srcV >= pg.vertCount) continue;
        let dstV = localRemap.get(srcV);
        if (dstV === undefined) {
          dstV = acc.vertCursor++;
          localRemap.set(srcV, dstV);
          acc.positions.push(pg.positions[srcV * 3], pg.positions[srcV * 3 + 1], pg.positions[srcV * 3 + 2]);
          acc.normals.push(pg.normals[srcV * 3], pg.normals[srcV * 3 + 1], pg.normals[srcV * 3 + 2]);
          acc.uvs.push(pg.uvs[srcV * 2], pg.uvs[srcV * 2 + 1]);
          if (pg.colors) {
            acc.colors.push(pg.colors[srcV * 3], pg.colors[srcV * 3 + 1], pg.colors[srcV * 3 + 2]);
          } else {
            acc.colors.push(1, 1, 1);
          }
        }
        acc.indices.push(dstV);
      }
      totalTris += triCount;
    }
    if (totalTris >= maxTriangles) break;
  }

  const submeshes = [];
  for (const acc of byMat.values()) {
    if (acc.indices.length < 3) continue;
    submeshes.push({
      texFid: acc.texFid,
      blendMode: acc.blendMode,
      twoSided: acc.twoSided,
      unlit: acc.unlit,
      clampS: acc.clampS,
      clampT: acc.clampT,
      positions: new Float32Array(acc.positions),
      normals: new Float32Array(acc.normals),
      uvs: new Float32Array(acc.uvs),
      colors: new Float32Array(acc.colors),
      indices: new Uint32Array(acc.indices),
    });
  }

  // Collect WMO-internal doodads for the placement's active doodadSet + default set 0
  const doodads = [];
  if (root.doodads.length > 0 && root.doodadSets.length > 0) {
    const setIds = new Set([0]);
    if (placement?.doodadSet > 0 && placement.doodadSet < root.doodadSets.length) {
      setIds.add(placement.doodadSet);
    }
    for (const sid of setIds) {
      const ds = root.doodadSets[sid];
      if (!ds) continue;
      const end = Math.min(root.doodads.length, ds.startIndex + ds.count);
      for (let i = ds.startIndex; i < end; i++) {
        const d = root.doodads[i];
        if (d && d.fileDataId > 0) doodads.push(d);
      }
    }
  }

  return {
    wmoFid,
    groupCount: selected.length,
    totalTriangles: totalTris,
    submeshes,
    doodads,
  };
}

// ---------------------------------------------------------------------------
// Static M2 Parser (MD21/MD20 + LOD0 .skin -> Compact Submeshes)
// ---------------------------------------------------------------------------

/**
 * Load a Blizzard M2 + LOD0 `.skin` into compact static submeshes ready for
 * Three.js rendering (trees, statues, bridges, lanterns, banners, rocks, buildings).
 */
export async function loadStaticM2(m2Fid, fetchFn, {
  cache = null,
  minHeight = 0.85,
  maxTriangles = 45000,
} = {}) {
  if (cache?.has(m2Fid)) return cache.get(m2Fid);

  let result = null;
  try {
    const m2Buf = await fetchFn(m2Fid);
    if (!m2Buf || m2Buf.length < 160) {
      cache?.set(m2Fid, null);
      return null;
    }

    const m2 = parseM2(m2Buf);
    if (!m2 || m2.vertCount < 3 || !m2.sfid || m2.sfid.length === 0) {
      cache?.set(m2Fid, null);
      return null;
    }

    const skinFid = m2.sfid[0];
    if (!skinFid) {
      cache?.set(m2Fid, null);
      return null;
    }
    const skinBuf = await fetchFn(skinFid);
    if (!skinBuf || skinBuf.length < 48) {
      cache?.set(m2Fid, null);
      return null;
    }
    const skin = parseSkin(skinBuf);

    // Read all static bind-pose vertices (48 bytes each in MD20)
    const vCount = m2.vertCount;
    const allPos = new Float32Array(vCount * 3);
    const allNrm = new Float32Array(vCount * 3);
    const allUv = new Float32Array(vCount * 2);

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    for (let i = 0; i < vCount; i++) {
      const vo = m2.vertBase + i * 48;
      if (vo + 48 > m2.md20End) break;
      const wx = m2.buf.readFloatLE(vo);
      const wy = m2.buf.readFloatLE(vo + 4);
      const wz = m2.buf.readFloatLE(vo + 8);
      const nx = m2.buf.readFloatLE(vo + 20);
      const ny = m2.buf.readFloatLE(vo + 24);
      const nz = m2.buf.readFloatLE(vo + 28);
      const u = m2.buf.readFloatLE(vo + 32);
      const v = m2.buf.readFloatLE(vo + 36);

      // Cyclic permutation (wx, wy, wz) -> (wy, wz, wx) matching Baker local space
      const lx = wy;
      const ly = wz;
      const lz = wx;
      allPos[i * 3] = lx;
      allPos[i * 3 + 1] = ly;
      allPos[i * 3 + 2] = lz;
      allNrm[i * 3] = ny;
      allNrm[i * 3 + 1] = nz;
      allNrm[i * 3 + 2] = nx;
      allUv[i * 2] = u;
      allUv[i * 2 + 1] = v;

      if (lx < minX) minX = lx; if (lx > maxX) maxX = lx;
      if (ly < minY) minY = ly; if (ly > maxY) maxY = ly;
      if (lz < minZ) minZ = lz; if (lz > maxZ) maxZ = lz;
    }

    const height = maxY - minY;
    const span = Math.max(maxX - minX, maxZ - minZ);
    if (!Number.isFinite(height) || (height < minHeight && span < minHeight * 1.5)) {
      cache?.set(m2Fid, null);
      return null;
    }

    // Group skin batches by (texFid, blendMode, twoSided, clampS, clampT)
    const grouped = new Map();
    let totalTris = 0;

    for (const batch of skin.batches) {
      const sub = skin.submeshes[batch.skinSectionIndex];
      if (!sub || sub.indexCount < 3) continue;
      // Skip non-base geoset variants if standard static prop has hidden collision/alternate geosets?
      // Actually world doodad M2s often use multiple submeshes (trunk + canopy + branches) with geosetId 0..N.
      const mat = m2.materials[batch.materialIndex];
      const blendMode = mat ? mat.blendingMode : 0;
      const matFlags = mat ? mat.flags : 0;

      // Skip purely additive VFX glows/light beams/invisible boxes (blendMode 3=Add, 4=AddAlpha, 5=Mod, 6=Mod2x)
      if (blendMode >= 3) continue;

      // Resolve primary diffuse texture FileDataID via textureCombos -> textures -> txid
      const texSlot = m2.textureCombos[batch.textureComboIndex];
      if (texSlot === undefined || texSlot >= m2.textures.length) continue;
      const texDef = m2.textures[texSlot];
      const texFid = (m2.txid && m2.txid[texSlot]) || 0;
      if (!texFid) continue;

      const twoSided = (matFlags & 0x04) !== 0 || blendMode === 1;
      const unlit = (matFlags & 0x01) !== 0;
      const clampS = (texDef.flags & 0x01) === 0; // In M2: flag 1 = wrapS, flag 2 = wrapT!
      const clampT = (texDef.flags & 0x02) === 0;

      const triCount = Math.floor(sub.indexCount / 3);
      if (totalTris + triCount > maxTriangles) continue;

      const key = `${texFid}|${blendMode}|${twoSided ? 1 : 0}|${unlit ? 1 : 0}|${clampS ? 1 : 0}|${clampT ? 1 : 0}`;
      let acc = grouped.get(key);
      if (!acc) {
        acc = {
          texFid,
          blendMode,
          twoSided,
          unlit,
          clampS,
          clampT,
          positions: [],
          normals: [],
          uvs: [],
          indices: [],
          vertMap: new Map(),
          vertCursor: 0,
        };
        grouped.set(key, acc);
      }

      const endIdx = Math.min(skin.triangleIndices.length, sub.indexStart + sub.indexCount);
      for (let k = sub.indexStart; k < endIdx; k++) {
        const lookupIdx = skin.triangleIndices[k];
        const srcV = skin.vertexLookup[lookupIdx];
        if (srcV === undefined || srcV >= vCount) continue;
        let dstV = acc.vertMap.get(srcV);
        if (dstV === undefined) {
          dstV = acc.vertCursor++;
          acc.vertMap.set(srcV, dstV);
          acc.positions.push(allPos[srcV * 3], allPos[srcV * 3 + 1], allPos[srcV * 3 + 2]);
          acc.normals.push(allNrm[srcV * 3], allNrm[srcV * 3 + 1], allNrm[srcV * 3 + 2]);
          acc.uvs.push(allUv[srcV * 2], allUv[srcV * 2 + 1]);
        }
        acc.indices.push(dstV);
      }
      totalTris += triCount;
    }

    const submeshes = [];
    for (const acc of grouped.values()) {
      if (acc.indices.length < 3) continue;
      submeshes.push({
        texFid: acc.texFid,
        blendMode: acc.blendMode,
        twoSided: acc.twoSided,
        unlit: acc.unlit,
        clampS: acc.clampS,
        clampT: acc.clampT,
        positions: new Float32Array(acc.positions),
        normals: new Float32Array(acc.normals),
        uvs: new Float32Array(acc.uvs),
        colors: null,
        indices: new Uint32Array(acc.indices),
      });
    }

    if (submeshes.length === 0) {
      cache?.set(m2Fid, null);
      return null;
    }

    result = {
      m2Fid,
      height,
      span,
      radius: 0.5 * Math.hypot(maxX - minX, maxY - minY, maxZ - minZ),
      totalTriangles: totalTris,
      submeshes,
    };
  } catch {
    result = null;
  }

  cache?.set(m2Fid, result);
  return result;
}

// ---------------------------------------------------------------------------
// Compact Binary Serializer for Fast Localhost Transfer to Headless Chrome
// Layout:
//   [4B uint32 headerJsonLen] [headerJson padded to 4B] [concatenated typed arrays]
// ---------------------------------------------------------------------------

export function packSubmeshesBinary(submeshes) {
  const meta = [];
  const buffers = [];
  let byteOffset = 0;

  for (const sm of submeshes) {
    const posBuf = Buffer.from(sm.positions.buffer, sm.positions.byteOffset, sm.positions.byteLength);
    const nrmBuf = Buffer.from(sm.normals.buffer, sm.normals.byteOffset, sm.normals.byteLength);
    const uvBuf = Buffer.from(sm.uvs.buffer, sm.uvs.byteOffset, sm.uvs.byteLength);
    const colBuf = sm.colors
      ? Buffer.from(sm.colors.buffer, sm.colors.byteOffset, sm.colors.byteLength)
      : null;
    const idxBuf = Buffer.from(sm.indices.buffer, sm.indices.byteOffset, sm.indices.byteLength);

    const entry = {
      texFid: sm.texFid,
      blendMode: sm.blendMode,
      twoSided: sm.twoSided,
      unlit: sm.unlit,
      clampS: sm.clampS,
      clampT: sm.clampT,
      vertCount: sm.positions.length / 3,
      indexCount: sm.indices.length,
      hasColors: Boolean(colBuf),
      posOffset: byteOffset,
      nrmOffset: byteOffset + posBuf.length,
      uvOffset: byteOffset + posBuf.length + nrmBuf.length,
      colOffset: colBuf ? byteOffset + posBuf.length + nrmBuf.length + uvBuf.length : -1,
      idxOffset: byteOffset + posBuf.length + nrmBuf.length + uvBuf.length + (colBuf ? colBuf.length : 0),
    };
    meta.push(entry);

    buffers.push(posBuf, nrmBuf, uvBuf);
    byteOffset += posBuf.length + nrmBuf.length + uvBuf.length;
    if (colBuf) {
      buffers.push(colBuf);
      byteOffset += colBuf.length;
    }
    buffers.push(idxBuf);
    byteOffset += idxBuf.length;
  }

  const headerStr = JSON.stringify({ submeshes: meta });
  const headerRaw = Buffer.from(headerStr, 'utf8');
  const padLen = (4 - (headerRaw.length % 4)) % 4;
  // Pad with ASCII space (0x20), NOT NUL (0x00), so JSON.parse() succeeds cleanly!
  const headerPadded = padLen > 0 ? Buffer.concat([headerRaw, Buffer.alloc(padLen, 0x20)]) : headerRaw;
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32LE(headerPadded.length, 0);

  return Buffer.concat([lenBuf, headerPadded, ...buffers]);
}

/**
 * Raycast vertically at `(vp.worldX, vp.worldY)` against a loaded WMO's submeshes
 * to find all walkable upward-facing floor Z heights (bridges, plazas, ramps, stairs).
 */
export function sampleWmoFloorsAtPoint(submeshes, placement, vp) {
  const bw = placement?.boundsWorld;
  if (bw && (vp.worldX < bw.minX - 2 || vp.worldX > bw.maxX + 2 || vp.worldY < bw.minY - 2 || vp.worldY > bw.maxY + 2)) {
    return [];
  }
  const s = placement.scale || 1;
  const baseX = vp.worldY - placement.worldY;
  const baseY = placement.worldZ;
  const baseZ = vp.worldX - placement.worldX;
  const rx = (placement.rot?.[0] || 0) * DEG2RAD;
  const ry = (placement.rot?.[1] || 0) * DEG2RAD;
  const rz = (placement.rot?.[2] || 0) * DEG2RAD;
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);

  function toWorldRel(lx, ly, lz) {
    let x = lx * s, y = ly * s, z = lz * s;
    if (rz !== 0) { const nx = x * cz - y * sz; const ny = x * sz + y * cz; x = nx; y = ny; }
    if (rx !== 0) { const ny = y * cx - z * sx; const nz = y * sx + z * cx; y = ny; z = nz; }
    if (ry !== 0) { const nx = x * cy + z * sy; const nz = -x * sy + z * cy; x = nx; z = nz; }
    return [baseX + x, baseY + y, baseZ + z];
  }

  const hits = [];
  for (const sm of submeshes) {
    const pos = sm.positions;
    const idx = sm.indices;
    for (let i = 0; i + 2 < idx.length; i += 3) {
      const i0 = idx[i] * 3;
      const i1 = idx[i + 1] * 3;
      const i2 = idx[i + 2] * 3;
      const p0 = toWorldRel(pos[i0], pos[i0 + 1], pos[i0 + 2]);
      const p1 = toWorldRel(pos[i1], pos[i1 + 1], pos[i1 + 2]);
      const p2 = toWorldRel(pos[i2], pos[i2 + 1], pos[i2 + 2]);

      // Quick 2D AABB reject around (0, 0) in XZ
      if (Math.max(p0[0], p1[0], p2[0]) < 0 || Math.min(p0[0], p1[0], p2[0]) > 0) continue;
      if (Math.max(p0[2], p1[2], p2[2]) < 0 || Math.min(p0[2], p1[2], p2[2]) > 0) continue;

      // Barycentric test at (0, 0) in XZ
      const dX = -p2[0];
      const dZ = -p2[2];
      const dX21 = p2[0] - p1[0];
      const dZ12 = p1[2] - p2[2];
      const denom = dZ12 * (p0[0] - p2[0]) + dX21 * (p0[2] - p2[2]);
      if (Math.abs(denom) < 1e-6) continue;
      const w0 = (dZ12 * dX + dX21 * dZ) / denom;
      const w1 = ((p2[2] - p0[2]) * dX + (p0[0] - p2[0]) * dZ) / denom;
      const w2 = 1 - w0 - w1;
      if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;

      // Check face normal Y (walkable upward surface)
      const e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e1z = p1[2] - p0[2];
      const e2x = p2[0] - p0[0], e2y = p2[1] - p0[1], e2z = p2[2] - p0[2];
      const nx = e1y * e2z - e1z * e2y;
      const ny = e1z * e2x - e1x * e2z;
      const nz = e1x * e2y - e1y * e2x;
      const nLen = Math.hypot(nx, ny, nz);
      if (nLen < 1e-6) continue;
      if (ny / nLen > 0.65) {
        const hitZ = w0 * p0[1] + w1 * p1[1] + w2 * p2[1];
        if (Number.isFinite(hitZ)) hits.push(hitZ);
      }
    }
  }
  return hits;
}
