// Pure Browser & Node Blizzard CASC Binary Parser (WDT, ADT Root, _tex0, _obj0, WMO, M2, BLP2).
// Zero external or Node-only dependencies — uses ArrayBuffer / Uint8Array / DataView exclusively.
// Coordinate convention (right-handed cyclic permutation, det = +1, CCW preserved):
//   WoW world (worldX=North, worldY=West, worldZ=Up) -> Three.js (x = originY - worldY, y = worldZ, z = originX - worldX)
//   WoW local (wx, wy, wz) -> Three.js local (wy, wz, wx)

export const TILE_SIZE = 533.3333333333334;
export const CHUNK_SIZE = TILE_SIZE / 16;
export const UNIT_SIZE = CHUNK_SIZE / 8;
export const MAP_HALF = 32 * TILE_SIZE;

function toBytes(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  throw new Error('Expected ArrayBuffer or Uint8Array');
}

function makeView(bytes) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

function readAscii(bytes, start, end) {
  let s = '';
  const lim = Math.min(bytes.length, end);
  for (let i = start; i < lim; i++) {
    const ch = bytes[i];
    if (ch === 0) break;
    s += String.fromCharCode(ch);
  }
  return s;
}

function readReversedFourCC(bytes, offset) {
  return String.fromCharCode(
    bytes[offset + 3],
    bytes[offset + 2],
    bytes[offset + 1],
    bytes[offset],
  );
}

/**
 * Convert WoW world coordinates (worldX = North-South, worldY = West-East)
 * to ADT tile indices (tx = West->East 0..63, ty = North->South 0..63)
 * and fractional coordinates (fx, fy in [0, 1)) within that tile.
 */
export function worldToTile(worldX, worldY) {
  const txFloat = (MAP_HALF - worldY) / TILE_SIZE;
  const tyFloat = (MAP_HALF - worldX) / TILE_SIZE;
  const tx = Math.floor(txFloat);
  const ty = Math.floor(tyFloat);
  return { tx, ty, fx: txFloat - tx, fy: tyFloat - ty };
}

/**
 * Convert ADT tile indices (tx, ty) to WoW world coordinates of the tile's North-West corner.
 */
export function tileToWorld(tx, ty) {
  return {
    worldX: MAP_HALF - ty * TILE_SIZE,
    worldY: MAP_HALF - tx * TILE_SIZE,
  };
}

/**
 * Convert ADT tile indices (tx, ty) to WoW world coordinates of the tile center.
 */
export function tileCenterToWorld(tx, ty) {
  return {
    worldX: MAP_HALF - (ty + 0.5) * TILE_SIZE,
    worldY: MAP_HALF - (tx + 0.5) * TILE_SIZE,
  };
}

/**
 * Iterate top-level Blizzard IFF chunks (little-endian reversed 4CC).
 */
export function* iterateIFFChunks(input, start = 0, end = null) {
  const bytes = toBytes(input);
  const dv = makeView(bytes);
  let off = start;
  const limit = Math.min(end ?? bytes.length, bytes.length);
  while (off + 8 <= limit) {
    const tag = readReversedFourCC(bytes, off);
    const size = dv.getUint32(off + 4, true);
    const dataOffset = off + 8;
    const nextOffset = Math.min(limit, dataOffset + size);
    yield { tag, size, offset: off, dataOffset, nextOffset };
    if (nextOffset <= off) break;
    off = nextOffset;
  }
}

// ---------------------------------------------------------------------------
// 1. WDT Parser (MVER, MPHD, MAIN, MAID)
// ---------------------------------------------------------------------------

export function parseWDT(input) {
  const bytes = toBytes(input);
  if (bytes.length < 16) throw new Error('WDT buffer too small');
  const dv = makeView(bytes);

  let version = 18;
  let mphdFlags = 0;
  let mainOff = -1;
  let maidOff = -1;
  const globalWmos = [];

  for (const c of iterateIFFChunks(bytes)) {
    if (c.tag === 'MVER' && c.size >= 4) version = dv.getUint32(c.dataOffset, true);
    else if (c.tag === 'MPHD' && c.size >= 4) mphdFlags = dv.getUint32(c.dataOffset, true);
    else if (c.tag === 'MAIN' && c.size >= 64 * 64 * 8) mainOff = c.dataOffset;
    else if (c.tag === 'MAID' && c.size >= 64 * 64 * 32) maidOff = c.dataOffset;
    else if (c.tag === 'MODF' && c.size >= 64) {
      for (let i = 0; i + 64 <= c.size; i += 64) {
        const p = c.dataOffset + i;
        const nameId = dv.getUint32(p, true);
        const uniqueId = dv.getUint32(p + 4, true);
        const rawX = dv.getFloat32(p + 8, true);
        const rawY = dv.getFloat32(p + 12, true);
        const rawZ = dv.getFloat32(p + 16, true);
        const rotX = dv.getFloat32(p + 20, true);
        const rotY = dv.getFloat32(p + 24, true);
        const rotZ = dv.getFloat32(p + 28, true);
        const bMinX = dv.getFloat32(p + 32, true);
        const bMinY = dv.getFloat32(p + 36, true);
        const bMinZ = dv.getFloat32(p + 40, true);
        const bMaxX = dv.getFloat32(p + 44, true);
        const bMaxY = dv.getFloat32(p + 48, true);
        const bMaxZ = dv.getFloat32(p + 52, true);
        const flags = dv.getUint16(p + 56, true);
        const doodadSet = dv.getUint16(p + 58, true);
        const rawScale = dv.getUint16(p + 62, true);
        const scale = rawScale > 0 ? rawScale / 1024 : 1;
        const isFileDataId = (flags & 0x8) !== 0;

        // WMO-only WDTs store placement directly in WoW world coordinates (or MAP_HALF-relative)
        const usesMapHalf = Math.abs(rawX) > 4000 || Math.abs(rawZ) > 4000;
        const worldX = usesMapHalf ? (MAP_HALF - rawZ) : rawZ;
        const worldY = usesMapHalf ? (MAP_HALF - rawX) : rawX;
        const worldZ = rawY;
        const wMinX = usesMapHalf ? (MAP_HALF - bMaxZ) : bMinZ;
        const wMaxX = usesMapHalf ? (MAP_HALF - bMinZ) : bMaxZ;
        const wMinY = usesMapHalf ? (MAP_HALF - bMaxX) : bMinX;
        const wMaxY = usesMapHalf ? (MAP_HALF - bMinX) : bMaxX;

        globalWmos.push({
          fileDataId: isFileDataId ? nameId : 0,
          nameId,
          uniqueId,
          worldX,
          worldY,
          worldZ,
          rot: [rotX, rotY, rotZ],
          boundsWorld: {
            minX: Math.min(wMinX, wMaxX),
            maxX: Math.max(wMinX, wMaxX),
            minY: Math.min(wMinY, wMaxY),
            maxY: Math.max(wMinY, wMaxY),
            minZ: Math.min(bMinY, bMaxY),
            maxZ: Math.max(bMinY, bMaxY),
          },
          scale,
          flags,
          doodadSet,
        });
      }
    }
  }

  const hasBigAlpha = Boolean(mphdFlags & 0x4) || Boolean(mphdFlags & 0x80);
  const hasMaid = maidOff >= 0;
  const tiles = new Map();
  const tileList = [];
  let minX = 64;
  let maxX = -1;
  let minY = 64;
  let maxY = -1;

  for (let ty = 0; ty < 64; ty++) {
    for (let tx = 0; tx < 64; tx++) {
      const idx = ty * 64 + tx;
      let exists = false;
      let mainFlags = 0;
      if (mainOff >= 0) {
        mainFlags = dv.getUint32(mainOff + idx * 8, true);
        exists = Boolean(mainFlags & 1);
      }

      let rootADT = 0;
      let obj0ADT = 0;
      let obj1ADT = 0;
      let tex0ADT = 0;
      let lodADT = 0;
      let mapTexture = 0;
      let mapTextureN = 0;
      let minimapTexture = 0;

      if (maidOff >= 0) {
        const base = maidOff + idx * 32;
        rootADT = dv.getUint32(base, true);
        obj0ADT = dv.getUint32(base + 4, true);
        obj1ADT = dv.getUint32(base + 8, true);
        tex0ADT = dv.getUint32(base + 12, true);
        lodADT = dv.getUint32(base + 16, true);
        mapTexture = dv.getUint32(base + 20, true);
        mapTextureN = dv.getUint32(base + 24, true);
        minimapTexture = dv.getUint32(base + 28, true);
        if (rootADT > 0) exists = true;
      }

      if (!exists) continue;
      const entry = { tx, ty, flags: mainFlags, rootADT, obj0ADT, obj1ADT, tex0ADT, lodADT, mapTexture, mapTextureN, minimapTexture };
      tiles.set(`${tx}_${ty}`, entry);
      tileList.push(entry);
      if (tx < minX) minX = tx;
      if (tx > maxX) maxX = tx;
      if (ty < minY) minY = ty;
      if (ty > maxY) maxY = ty;
    }
  }

  const isWmoOnly = Boolean((mphdFlags & 0x1) || (tiles.size === 0 && globalWmos.length > 0));

  return {
    version,
    mphdFlags,
    hasBigAlpha,
    hasMaid,
    isWmoOnly,
    globalWmos,
    tiles,
    tileList,
    bounds: tileList.length > 0 ? { minX, maxX, minY, maxY } : { minX: 0, maxX: 0, minY: 0, maxY: 0 },
  };
}

// ---------------------------------------------------------------------------
// 2. ADT Root Parser (MCNK, MCVT, MCNR, MCCV, MH2O, MCLQ, Holes)
// ---------------------------------------------------------------------------

function parseMH2O(bytes, dv, chunkStart, chunkSize) {
  const result = new Array(256).fill(null);
  if (chunkSize < 256 * 12) return result;
  const chunkEnd = Math.min(bytes.length, chunkStart + chunkSize);

  for (let i = 0; i < 256; i++) {
    const hdrOff = chunkStart + i * 12;
    const offsetInstances = dv.getUint32(hdrOff, true);
    const layerCount = dv.getUint32(hdrOff + 4, true);
    if (layerCount === 0 || offsetInstances === 0) continue;

    const layers = [];
    for (let l = 0; l < Math.min(layerCount, 8); l++) {
      const instOff = chunkStart + offsetInstances + l * 24;
      if (instOff + 24 > chunkEnd) break;
      const liquidType = dv.getUint16(instOff, true);
      const minHeight = dv.getFloat32(instOff + 4, true);
      const maxHeight = dv.getFloat32(instOff + 8, true);
      const xOffset = bytes[instOff + 12];
      const yOffset = bytes[instOff + 13];
      const width = bytes[instOff + 14];
      const height = bytes[instOff + 15];
      const offsetExistsBitmap = dv.getUint32(instOff + 16, true);

      if (!Number.isFinite(minHeight) || !Number.isFinite(maxHeight)) continue;
      if (width === 0 || height === 0 || xOffset > 8 || yOffset > 8) continue;

      let existsBitmap = null;
      if (offsetExistsBitmap > 0) {
        const bmBytes = Math.ceil((width * height) / 8);
        const bmStart = chunkStart + offsetExistsBitmap;
        if (bmStart + bmBytes <= chunkEnd) {
          existsBitmap = bytes.subarray(bmStart, bmStart + bmBytes);
        }
      }

      layers.push({
        liquidType,
        minHeight,
        maxHeight,
        avgHeight: 0.5 * (minHeight + maxHeight),
        xOffset,
        yOffset,
        width: Math.min(width, 8 - xOffset),
        height: Math.min(height, 8 - yOffset),
        existsBitmap,
      });
    }
    if (layers.length > 0) result[i] = layers;
  }
  return result;
}

const MAGMA_LIQUID_TYPES = new Set([3, 6, 7, 19, 141, 412]);
const SLIME_LIQUID_TYPES = new Set([4, 8, 15, 20, 21, 356]);
const OCEAN_LIQUID_TYPES = new Set([2, 14, 100, 947]);

export function classifyLiquidType(liquidType) {
  if (MAGMA_LIQUID_TYPES.has(liquidType)) return 'magma';
  if (SLIME_LIQUID_TYPES.has(liquidType)) return 'slime';
  if (OCEAN_LIQUID_TYPES.has(liquidType)) return 'ocean';
  return 'water';
}

export function parseADTRoot(input) {
  const bytes = toBytes(input);
  if (bytes.length < 32) throw new Error('ADT buffer too small');
  const dv = makeView(bytes);

  let version = 18;
  let mh2o = null;
  const chunks = new Array(256).fill(null);
  let mcnkSeq = 0;

  for (const c of iterateIFFChunks(bytes)) {
    if (c.tag === 'MVER' && c.size >= 4) {
      version = dv.getUint32(c.dataOffset, true);
    } else if (c.tag === 'MH2O') {
      mh2o = parseMH2O(bytes, dv, c.dataOffset, c.size);
    } else if (c.tag === 'MCNK' && c.size >= 128) {
      const p = c.dataOffset;
      const flags = dv.getUint32(p, true);
      const indexX = dv.getUint32(p + 4, true);
      const indexY = dv.getUint32(p + 8, true);
      const areaId = dv.getUint32(p + 56, true);
      const holesLowRes = dv.getUint16(p + 60, true);
      const hasHighResHoles = (flags & 0x10000) !== 0;
      const holesHighResLo = hasHighResHoles ? dv.getUint32(p + 20, true) : 0;
      const holesHighResHi = hasHighResHoles ? dv.getUint32(p + 24, true) : 0;
      const posX = dv.getFloat32(p + 104, true);
      const posY = dv.getFloat32(p + 108, true);
      const posZ = dv.getFloat32(p + 112, true);

      const ix = indexX < 16 ? indexX : (mcnkSeq % 16);
      const iy = indexY < 16 ? indexY : Math.floor(mcnkSeq / 16);
      const slot = iy * 16 + ix;

      let outer9x9 = null;
      let outerNormals9x9 = null;
      let outerColors9x9 = null;
      let mclqWaterHeight = null;

      for (const sub of iterateIFFChunks(bytes, p + 128, c.nextOffset)) {
        if (sub.tag === 'MCVT' && sub.size >= 145 * 4) {
          outer9x9 = new Float32Array(81);
          let oi = 0;
          let vi = 0;
          for (let row = 0; row < 17; row++) {
            const count = (row & 1) === 0 ? 9 : 8;
            for (let col = 0; col < count; col++) {
              if ((row & 1) === 0) {
                outer9x9[oi++] = posZ + dv.getFloat32(sub.dataOffset + vi * 4, true);
              }
              vi++;
            }
          }
        } else if (sub.tag === 'MCNR' && sub.size >= 145 * 3) {
          outerNormals9x9 = new Int8Array(81 * 3);
          let oi = 0;
          let vi = 0;
          for (let row = 0; row < 17; row++) {
            const count = (row & 1) === 0 ? 9 : 8;
            for (let col = 0; col < count; col++) {
              if ((row & 1) === 0) {
                const so = sub.dataOffset + vi * 3;
                // MCNR stores (X=West?, Z=North?, Y=Up) signed int8 [-127..127]
                outerNormals9x9[oi * 3] = dv.getInt8(so);
                outerNormals9x9[oi * 3 + 1] = dv.getInt8(so + 1);
                outerNormals9x9[oi * 3 + 2] = dv.getInt8(so + 2);
                oi++;
              }
              vi++;
            }
          }
        } else if (sub.tag === 'MCCV' && sub.size >= 145 * 4) {
          outerColors9x9 = new Uint8Array(81 * 3);
          let oi = 0;
          let vi = 0;
          for (let row = 0; row < 17; row++) {
            const count = (row & 1) === 0 ? 9 : 8;
            for (let col = 0; col < count; col++) {
              if ((row & 1) === 0) {
                const so = sub.dataOffset + vi * 4;
                // MCCV is BGRA with 127 = 1.0 neutral
                outerColors9x9[oi * 3] = bytes[so + 2];     // R
                outerColors9x9[oi * 3 + 1] = bytes[so + 1]; // G
                outerColors9x9[oi * 3 + 2] = bytes[so];     // B
                oi++;
              }
              vi++;
            }
          }
        } else if (sub.tag === 'MCLQ' && sub.size >= 8) {
          const minH = dv.getFloat32(sub.dataOffset, true);
          const maxH = dv.getFloat32(sub.dataOffset + 4, true);
          if (Number.isFinite(minH) && Number.isFinite(maxH) && Math.abs(maxH) < 50000) {
            mclqWaterHeight = 0.5 * (minH + maxH);
          }
        }
      }

      const waterLayers = mh2o ? mh2o[slot] : null;
      chunks[slot] = {
        indexX: ix,
        indexY: iy,
        flags,
        areaId,
        holesLowRes,
        hasHighResHoles,
        holesHighResLo,
        holesHighResHi,
        posX,
        posY,
        posZ,
        outer9x9,
        outerNormals9x9,
        outerColors9x9,
        waterLayers,
        mclqWaterHeight,
      };
      mcnkSeq++;
    }
  }

  const heightGrid129 = new Float32Array(129 * 129);
  heightGrid129.fill(NaN);
  const normalGrid129 = new Float32Array(129 * 129 * 3);
  for (let i = 0; i < 129 * 129; i++) normalGrid129[i * 3 + 1] = 1;
  const colorGrid129 = new Uint8Array(129 * 129 * 3);
  colorGrid129.fill(127);
  const waterGrid129 = new Uint8Array(129 * 129);
  const waterHeightGrid129 = new Float32Array(129 * 129);
  waterHeightGrid129.fill(-99999);
  const liquidTypeGrid129 = new Uint16Array(129 * 129);
  const holesGrid128 = new Uint8Array(128 * 128);
  let hasHoles = false;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let validChunks = 0;
  let normalChunks = 0;
  let waterChunks = 0;

  for (let cy = 0; cy < 16; cy++) {
    for (let cx = 0; cx < 16; cx++) {
      const ch = chunks[cy * 16 + cx];
      if (!ch || !ch.outer9x9) continue;
      validChunks++;
      if (ch.outerNormals9x9) normalChunks++;

      for (let vy = 0; vy < 9; vy++) {
        const gy = cy * 8 + vy;
        for (let vx = 0; vx < 9; vx++) {
          const gx = cx * 8 + vx;
          const gi = gy * 129 + gx;
          const li = vy * 9 + vx;
          const h = ch.outer9x9[li];
          if (Number.isFinite(h)) {
            heightGrid129[gi] = h;
            if (h < minZ) minZ = h;
            if (h > maxZ) maxZ = h;
          }
          if (ch.outerNormals9x9) {
            const b0 = ch.outerNormals9x9[li * 3];
            const b1 = ch.outerNormals9x9[li * 3 + 1];
            const b2 = ch.outerNormals9x9[li * 3 + 2];
            const nx = -b1;
            const ny = b2;
            const nz = -b0;
            const len = Math.hypot(nx, ny, nz);
            if (len > 0) {
              normalGrid129[gi * 3] = nx / len;
              normalGrid129[gi * 3 + 1] = ny / len;
              normalGrid129[gi * 3 + 2] = nz / len;
            } else {
              normalGrid129[gi * 3] = 0;
              normalGrid129[gi * 3 + 1] = 1;
              normalGrid129[gi * 3 + 2] = 0;
            }
          }
          if (ch.outerColors9x9) {
            colorGrid129[gi * 3] = ch.outerColors9x9[li * 3];
            colorGrid129[gi * 3 + 1] = ch.outerColors9x9[li * 3 + 1];
            colorGrid129[gi * 3 + 2] = ch.outerColors9x9[li * 3 + 2];
          }
        }
      }

      if (ch.hasHighResHoles && (ch.holesHighResLo !== 0 || ch.holesHighResHi !== 0)) {
        hasHoles = true;
        for (let hy = 0; hy < 8; hy++) {
          const word = hy < 4 ? ch.holesHighResLo : ch.holesHighResHi;
          const rowByte = (word >>> ((hy & 3) * 8)) & 0xff;
          if (rowByte === 0) continue;
          for (let hx = 0; hx < 8; hx++) {
            if ((rowByte >>> hx) & 1) {
              holesGrid128[(cy * 8 + hy) * 128 + (cx * 8 + hx)] = 1;
            }
          }
        }
      } else if (!ch.hasHighResHoles && ch.holesLowRes !== 0) {
        hasHoles = true;
        for (let hy = 0; hy < 8; hy++) {
          for (let hx = 0; hx < 8; hx++) {
            const bit = ((hy >> 1) * 4) + (hx >> 1);
            if ((ch.holesLowRes >>> bit) & 1) {
              holesGrid128[(cy * 8 + hy) * 128 + (cx * 8 + hx)] = 1;
            }
          }
        }
      }

      if (ch.waterLayers && ch.waterLayers.length > 0) {
        waterChunks++;
        for (const layer of ch.waterLayers) {
          for (let ly = 0; ly < layer.height; ly++) {
            for (let lx = 0; lx < layer.width; lx++) {
              if (layer.existsBitmap) {
                const bitIdx = ly * layer.width + lx;
                const byteVal = layer.existsBitmap[bitIdx >> 3] ?? 0xff;
                if (((byteVal >> (bitIdx & 7)) & 1) === 0) continue;
              }
              const wy0 = cy * 8 + layer.yOffset + ly;
              const wx0 = cx * 8 + layer.xOffset + lx;
              for (let dy = 0; dy <= 1; dy++) {
                for (let dx = 0; dx <= 1; dx++) {
                  const gy = Math.min(128, wy0 + dy);
                  const gx = Math.min(128, wx0 + dx);
                  const gi = gy * 129 + gx;
                  waterGrid129[gi] = 255;
                  if (layer.avgHeight >= waterHeightGrid129[gi] || liquidTypeGrid129[gi] === 0) {
                    liquidTypeGrid129[gi] = layer.liquidType;
                  }
                  if (layer.avgHeight > waterHeightGrid129[gi]) {
                    waterHeightGrid129[gi] = layer.avgHeight;
                  }
                }
              }
            }
          }
        }
      } else if (ch.mclqWaterHeight !== null) {
        waterChunks++;
        for (let vy = 0; vy < 9; vy++) {
          for (let vx = 0; vx < 9; vx++) {
            const gi = (cy * 8 + vy) * 129 + (cx * 8 + vx);
            if (heightGrid129[gi] <= ch.mclqWaterHeight + 0.5) {
              waterGrid129[gi] = 255;
              waterHeightGrid129[gi] = ch.mclqWaterHeight;
              if (liquidTypeGrid129[gi] === 0) liquidTypeGrid129[gi] = 1;
            }
          }
        }
      }
    }
  }

  return {
    version,
    chunks,
    heightGrid129,
    normalGrid129,
    hasNormals: Boolean(normalChunks > 0),
    colorGrid129,
    waterGrid129,
    waterHeightGrid129,
    liquidTypeGrid129,
    holesGrid128,
    hasHoles,
    validChunks,
    waterChunks,
    hasWater: waterChunks > 0,
    minZ: Number.isFinite(minZ) ? minZ : 0,
    maxZ: Number.isFinite(maxZ) ? maxZ : 0,
  };
}

export function sampleTileHeight(parsedAdt, fx, fy) {
  if (!parsedAdt?.heightGrid129) return 0;
  const g = parsedAdt.heightGrid129;
  const x = Math.max(0, Math.min(128, fx * 128));
  const y = Math.max(0, Math.min(128, fy * 128));
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(128, x0 + 1);
  const y1 = Math.min(128, y0 + 1);
  const tx = x - x0;
  const ty = y - y0;

  const h00 = g[y0 * 129 + x0];
  const h10 = g[y0 * 129 + x1];
  const h01 = g[y1 * 129 + x0];
  const h11 = g[y1 * 129 + x1];
  const vals = [h00, h10, h01, h11].filter(Number.isFinite);
  if (vals.length === 0) return 0;
  const fallback = vals[0];
  const a = Number.isFinite(h00) ? h00 : fallback;
  const b = Number.isFinite(h10) ? h10 : fallback;
  const c = Number.isFinite(h01) ? h01 : fallback;
  const d = Number.isFinite(h11) ? h11 : fallback;
  return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
}

// ---------------------------------------------------------------------------
// 3. ADT Texture Parser (_tex0.adt: MDID, MHID, MCLY, MCAL) + Packed GPU Splat
// ---------------------------------------------------------------------------

function decodeMCALAlpha(bytes, start, end, layerFlags, hasBigAlpha) {
  const out = new Uint8Array(64 * 64);
  if (start >= end || start < 0 || start >= bytes.length) return out;
  const avail = Math.min(bytes.length, end) - start;

  if ((layerFlags & 0x200) !== 0) {
    let src = start;
    let dst = 0;
    const srcLimit = Math.min(bytes.length, end);
    while (dst < 4096 && src < srcLimit) {
      const ctrl = bytes[src++];
      const fill = (ctrl & 0x80) !== 0;
      const count = ctrl & 0x7f;
      if (count === 0) continue;
      if (fill) {
        if (src >= srcLimit) break;
        const val = bytes[src++];
        const n = Math.min(count, 4096 - dst);
        out.fill(val, dst, dst + n);
        dst += n;
      } else {
        const n = Math.min(count, 4096 - dst, srcLimit - src);
        for (let k = 0; k < n; k++) out[dst++] = bytes[src++];
      }
    }
    return out;
  }

  if (hasBigAlpha && avail >= 4096) {
    out.set(bytes.subarray(start, start + 4096));
    return out;
  }

  if (avail >= 2048) {
    for (let i = 0; i < 2048; i++) {
      const b = bytes[start + i];
      out[i * 2] = (b & 0x0f) * 17;
      out[i * 2 + 1] = ((b >> 4) & 0x0f) * 17;
    }
    return out;
  }

  return out;
}

export function parseADTTex0(input, { hasBigAlpha = true } = {}) {
  const bytes = toBytes(input);
  if (bytes.length < 16) throw new Error('tex0 ADT buffer too small');
  const dv = makeView(bytes);

  const mdid = [];
  const mhid = [];
  const chunks = [];

  for (const c of iterateIFFChunks(bytes)) {
    if (c.tag === 'MDID') {
      for (let i = 0; i + 4 <= c.size; i += 4) mdid.push(dv.getUint32(c.dataOffset + i, true));
    } else if (c.tag === 'MHID') {
      for (let i = 0; i + 4 <= c.size; i += 4) mhid.push(dv.getUint32(c.dataOffset + i, true));
    } else if (c.tag === 'MCNK') {
      const rawLayers = [];
      let mcalStart = -1;
      let mcalEnd = -1;

      for (const sub of iterateIFFChunks(bytes, c.dataOffset, c.nextOffset)) {
        if (sub.tag === 'MCLY') {
          for (let i = 0; i + 16 <= sub.size; i += 16) {
            rawLayers.push({
              textureId: dv.getUint32(sub.dataOffset + i, true),
              flags: dv.getUint32(sub.dataOffset + i + 4, true),
              offsetInMCAL: dv.getUint32(sub.dataOffset + i + 8, true),
              effectId: dv.getUint32(sub.dataOffset + i + 12, true),
            });
          }
        } else if (sub.tag === 'MCAL') {
          mcalStart = sub.dataOffset;
          mcalEnd = sub.nextOffset;
        }
      }

      const layers = rawLayers.slice(0, 4).map((layer, idx) => {
        let alpha64 = null;
        if (idx > 0 && (layer.flags & 0x100) !== 0 && mcalStart >= 0) {
          const aStart = mcalStart + layer.offsetInMCAL;
          let aEnd = mcalEnd;
          for (let j = idx + 1; j < rawLayers.length; j++) {
            const nxt = rawLayers[j];
            if ((nxt.flags & 0x100) !== 0 && nxt.offsetInMCAL > layer.offsetInMCAL) {
              aEnd = mcalStart + nxt.offsetInMCAL;
              break;
            }
          }
          alpha64 = decodeMCALAlpha(bytes, aStart, Math.min(mcalEnd, Math.max(aStart, aEnd)), layer.flags, hasBigAlpha);
        }
        return {
          ...layer,
          diffuseFid: mdid[layer.textureId] || 0,
          alpha64,
        };
      });

      chunks.push({ index: chunks.length, layers });
    }
  }

  return { mdid, mhid, chunks };
}

/**
 * Pack all 16x16 MCNK chunk MCAL alpha maps into a single 1024x1024 RGBA Uint8Array
 * (R = layer 1 alpha, G = layer 2 alpha, B = layer 3 alpha, A = 255) for razor-sharp
 * GPU multi-layer terrain splatting without cross-chunk bleeding.
 */
export function buildTileAlphaSplatRGBA(tex0) {
  const width = 1024;
  const height = 1024;
  const rgba = new Uint8Array(width * height * 4);
  if (!tex0?.chunks?.length) return { width, height, rgba };

  for (let cy = 0; cy < 16; cy++) {
    for (let cx = 0; cx < 16; cx++) {
      const ch = tex0.chunks[cy * 16 + cx];
      if (!ch?.layers?.length) continue;
      const a1 = ch.layers[1]?.alpha64 || null;
      const a2 = ch.layers[2]?.alpha64 || null;
      const a3 = ch.layers[3]?.alpha64 || null;
      const xBase = cx * 64;
      const yBase = cy * 64;

      for (let py = 0; py < 64; py++) {
        const dstRow = (yBase + py) * width + xBase;
        const srcRow = py * 64;
        for (let px = 0; px < 64; px++) {
          const s = srcRow + px;
          const d = (dstRow + px) * 4;
          rgba[d] = a1 ? a1[s] : 0;
          rgba[d + 1] = a2 ? a2[s] : 0;
          rgba[d + 2] = a3 ? a3[s] : 0;
          rgba[d + 3] = 255;
        }
      }
    }
  }
  return { width, height, rgba };
}

// ---------------------------------------------------------------------------
// 4. ADT Object Parser (_obj0.adt: MDDF doodads + MODF WMOs)
// ---------------------------------------------------------------------------

export function parseADTObj0(input) {
  const bytes = toBytes(input);
  if (bytes.length < 16) throw new Error('obj0 ADT buffer too small');
  const dv = makeView(bytes);

  const doodads = [];
  const wmos = [];

  for (const c of iterateIFFChunks(bytes)) {
    if (c.tag === 'MDDF') {
      for (let i = 0; i + 36 <= c.size; i += 36) {
        const p = c.dataOffset + i;
        const nameId = dv.getUint32(p, true);
        const uniqueId = dv.getUint32(p + 4, true);
        const rawX = dv.getFloat32(p + 8, true);
        const rawY = dv.getFloat32(p + 12, true);
        const rawZ = dv.getFloat32(p + 16, true);
        const rotX = dv.getFloat32(p + 20, true);
        const rotY = dv.getFloat32(p + 24, true);
        const rotZ = dv.getFloat32(p + 28, true);
        const scale = dv.getUint16(p + 32, true) / 1024;
        const flags = dv.getUint16(p + 34, true);
        const isFileDataId = (flags & 0x40) !== 0;

        doodads.push({
          fileDataId: isFileDataId ? nameId : 0,
          uniqueId,
          worldX: MAP_HALF - rawZ,
          worldY: MAP_HALF - rawX,
          worldZ: rawY,
          rot: [rotX, rotY, rotZ],
          scale,
          flags,
        });
      }
    } else if (c.tag === 'MODF') {
      for (let i = 0; i + 64 <= c.size; i += 64) {
        const p = c.dataOffset + i;
        const nameId = dv.getUint32(p, true);
        const uniqueId = dv.getUint32(p + 4, true);
        const rawX = dv.getFloat32(p + 8, true);
        const rawY = dv.getFloat32(p + 12, true);
        const rawZ = dv.getFloat32(p + 16, true);
        const rotX = dv.getFloat32(p + 20, true);
        const rotY = dv.getFloat32(p + 24, true);
        const rotZ = dv.getFloat32(p + 28, true);
        const bMinX = dv.getFloat32(p + 32, true);
        const bMinY = dv.getFloat32(p + 36, true);
        const bMinZ = dv.getFloat32(p + 40, true);
        const bMaxX = dv.getFloat32(p + 44, true);
        const bMaxY = dv.getFloat32(p + 48, true);
        const bMaxZ = dv.getFloat32(p + 52, true);
        const flags = dv.getUint16(p + 56, true);
        const doodadSet = dv.getUint16(p + 58, true);
        const rawScale = dv.getUint16(p + 62, true);
        const scale = rawScale > 0 ? rawScale / 1024 : 1;
        const isFileDataId = (flags & 0x8) !== 0;

        const wMinX = MAP_HALF - bMaxZ;
        const wMaxX = MAP_HALF - bMinZ;
        const wMinY = MAP_HALF - bMaxX;
        const wMaxY = MAP_HALF - bMinX;

        wmos.push({
          fileDataId: isFileDataId ? nameId : 0,
          uniqueId,
          worldX: MAP_HALF - rawZ,
          worldY: MAP_HALF - rawX,
          worldZ: rawY,
          rot: [rotX, rotY, rotZ],
          boundsWorld: {
            minX: Math.min(wMinX, wMaxX),
            maxX: Math.max(wMinX, wMaxX),
            minY: Math.min(wMinY, wMaxY),
            maxY: Math.max(wMinY, wMaxY),
            minZ: Math.min(bMinY, bMaxY),
            maxZ: Math.max(bMinY, bMaxY),
          },
          scale,
          flags,
          doodadSet,
        });
      }
    }
  }

  return { doodads, wmos };
}

// ---------------------------------------------------------------------------
// 5. WMO Root & Group Parsers
// ---------------------------------------------------------------------------

export function parseWMORoot(input) {
  const bytes = toBytes(input);
  if (bytes.length < 32) throw new Error('WMO root buffer too small');
  const dv = makeView(bytes);

  let nMaterials = 0;
  let nGroups = 0;
  let nLights = 0;
  let nDoodadSets = 0;
  let bbMin = [0, 0, 0];
  let bbMax = [0, 0, 0];
  const materials = [];
  const groups = [];
  const gfid = [];
  const lights = [];
  const doodadSets = [];
  const modi = [];
  let moddStart = -1;
  let moddSize = 0;

  for (const c of iterateIFFChunks(bytes)) {
    if (c.tag === 'MOHD' && c.size >= 60) {
      const o = c.dataOffset;
      nMaterials = dv.getUint32(o, true);
      nGroups = dv.getUint32(o + 4, true);
      nLights = dv.getUint32(o + 12, true);
      nDoodadSets = dv.getUint32(o + 20, true);
      bbMin = [dv.getFloat32(o + 36, true), dv.getFloat32(o + 40, true), dv.getFloat32(o + 44, true)];
      bbMax = [dv.getFloat32(o + 48, true), dv.getFloat32(o + 52, true), dv.getFloat32(o + 56, true)];
    } else if (c.tag === 'MOMT') {
      for (let i = 0; i + 64 <= c.size; i += 64) {
        const o = c.dataOffset + i;
        const flags = dv.getUint32(o, true);
        const shader = dv.getUint32(o + 4, true);
        const blendMode = dv.getUint32(o + 8, true);
        const tex1 = dv.getUint32(o + 12, true);
        // sidnColor (CImVector BGRA at +0x10): self-illuminated day/night emissive tint
        const sidnColor = [bytes[o + 18] / 255, bytes[o + 17] / 255, bytes[o + 16] / 255];
        const tex2 = dv.getUint32(o + 24, true);
        const tex3 = dv.getUint32(o + 36, true);
        // Retail WoW WMOs frequently place blank 0x00000000 placeholder BLPs (987458 64x64,
        // 903711 128x128) in unused tex1/tex2 slots on Dragonflight/Legion/TWW materials.
        const isDummyTex = fid => fid === 987458 || fid === 903711;
        const pickDiffuse = (a, b, c) => {
          for (const cand of [a, b, c]) {
            if (cand > 0 && !isDummyTex(cand)) return cand;
          }
          return a || b || c || 0;
        };
        // Modern Retail WMO shaders >= 22 (22 MapObjParallax, 23 MapObj2LayerEnv / UnkDFShader,
        // 24..28 TWW/Midnight) store an optional env/height/parallax/dummy map in tex1 and the
        // true primary diffuse texture in tex2 (with secondary blend diffuse in tex3).
        const diffuseTexFid = shader >= 22
          ? pickDiffuse(tex2, tex3, tex1)
          : pickDiffuse(tex1, tex2, tex3);
        let overlayTexFid = 0;
        if (shader >= 23) {
          overlayTexFid = (tex3 > 0 && tex3 !== diffuseTexFid && !isDummyTex(tex3)) ? tex3 : 0;
        } else if (shader === 6 || shader === 7 || shader === 8 || shader === 13 || shader === 18) {
          overlayTexFid = (tex2 > 0 && tex2 !== diffuseTexFid && !isDummyTex(tex2)) ? tex2 : 0;
        }
        // WoW MapObjPS blend polarity: shader 6 (TwoLayerDiffuse) uses vColor2.a = 0 -> tex1, 1 -> tex2;
        // shaders 7 (TwoLayerEnvMetal), 8 (TwoLayerTerrain), 13 (TwoLayerDiffuseOpaque),
        // 18 (TwoLayerDiffuseEmf), and 23+ (DF/TWW/Midnight) use vColor2.a = 1 -> primary, 0 -> overlay.
        const invertLayerBlend = shader === 7 || shader === 8 || shader === 13 || shader === 18 || shader >= 23;
        const brightAtNight = (flags & 0x10) !== 0;
        const isWindow = (flags & 0x20) !== 0;
        const emissiveStrength = shader === 9 ? 0.65 : (brightAtNight ? 0.45 : 0);
        materials.push({
          flags,
          shader,
          blendMode,
          tex1,
          tex2,
          tex3,
          diffuseTexFid,
          overlayTexFid,
          isTwoLayer: Boolean(overlayTexFid > 0),
          invertLayerBlend,
          sidnColor,
          emissiveStrength,
          unlit: (flags & 0x01) !== 0 || shader === 9,
          noFog: (flags & 0x02) !== 0,
          twoSided: (flags & 0x04) !== 0,
          useExteriorLight: (flags & 0x08) !== 0,
          brightAtNight,
          isWindow,
          clampS: (flags & 0x40) !== 0,
          clampT: (flags & 0x80) !== 0,
        });
      }
    } else if (c.tag === 'MOLT' && c.size >= 48) {
      // SMOLight is 48 bytes (verified across Retail WMO v17):
      //   +0x00 type (u8: 0=Omni, 1=Spot, 2=Direct, 3=Ambient), +0x01 useAtten (u8), +0x02 pad[2]
      //   +0x04 color (BGRA u8[4]), +0x08 pos (3xf32 WoW local), +0x14 intensity (f32)
      //   +0x18 rotation (4xf32 quat), +0x28 attenStart (f32), +0x2C attenEnd (f32)
      const rawCount = Math.floor(c.size / 48);
      for (let i = 0; i < rawCount; i++) {
        const o = c.dataOffset + i * 48;
        const type = bytes[o];
        if (type !== 0 && type !== 1) continue; // Keep Omni (0) & Spot (1) local point/spot lights
        const useAtten = bytes[o + 1] !== 0;
        const b = bytes[o + 4];
        const g = bytes[o + 5];
        const r = bytes[o + 6];
        if (r === 0 && g === 0 && b === 0) continue;
        const px = dv.getFloat32(o + 8, true);
        const py = dv.getFloat32(o + 12, true);
        const pz = dv.getFloat32(o + 16, true);
        const intensity = dv.getFloat32(o + 20, true);
        const attenStart = dv.getFloat32(o + 40, true);
        const attenEnd = dv.getFloat32(o + 44, true);
        if (
          !Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz) ||
          !Number.isFinite(intensity) || !Number.isFinite(attenEnd) ||
          intensity <= 0.05 || attenEnd <= 1 || attenEnd > 500
        ) {
          continue;
        }
        lights.push({
          type,
          useAtten,
          color: [r / 255, g / 255, b / 255],
          // Convert WoW WMO local (wx, wy, wz) -> Three.js local (wy, wz, wx) matching parseWMOGroup
          pos: [py, pz, px],
          intensity,
          attenStart: Number.isFinite(attenStart) ? Math.max(0, Math.min(attenStart, attenEnd)) : 0,
          attenEnd,
        });
      }
    } else if (c.tag === 'MOGI') {
      for (let i = 0; i + 32 <= c.size; i += 32) {
        const o = c.dataOffset + i;
        const flags = dv.getUint32(o, true);
        groups.push({
          index: groups.length,
          flags,
          bbMin: [dv.getFloat32(o + 4, true), dv.getFloat32(o + 8, true), dv.getFloat32(o + 12, true)],
          bbMax: [dv.getFloat32(o + 16, true), dv.getFloat32(o + 20, true), dv.getFloat32(o + 24, true)],
          isInterior: (flags & 0x2000) !== 0 && (flags & 0x08) === 0,
          fileDataId: 0,
        });
      }
    } else if (c.tag === 'GFID') {
      for (let i = 0; i + 4 <= c.size; i += 4) gfid.push(dv.getUint32(c.dataOffset + i, true));
    } else if (c.tag === 'MODS') {
      for (let i = 0; i + 32 <= c.size; i += 32) {
        const o = c.dataOffset + i;
        doodadSets.push({
          name: readAscii(bytes, o, o + 20),
          startIndex: dv.getUint32(o + 20, true),
          count: dv.getUint32(o + 24, true),
        });
      }
    } else if (c.tag === 'MODI') {
      for (let i = 0; i + 4 <= c.size; i += 4) modi.push(dv.getUint32(c.dataOffset + i, true));
    } else if (c.tag === 'MODD') {
      moddStart = c.dataOffset;
      moddSize = c.size;
    }
  }

  for (let i = 0; i < groups.length; i++) {
    groups[i].fileDataId = gfid[i] || 0;
  }

  const doodads = [];
  if (moddStart >= 0 && moddSize >= 40) {
    const count = Math.floor(moddSize / 40);
    for (let i = 0; i < count; i++) {
      const o = moddStart + i * 40;
      const nameAndFlags = dv.getUint32(o, true);
      const nameIdx = nameAndFlags & 0x00ffffff;
      const px = dv.getFloat32(o + 4, true);
      const py = dv.getFloat32(o + 8, true);
      const pz = dv.getFloat32(o + 12, true);
      const qx = dv.getFloat32(o + 16, true);
      const qy = dv.getFloat32(o + 20, true);
      const qz = dv.getFloat32(o + 24, true);
      const qw = dv.getFloat32(o + 28, true);
      const scale = dv.getFloat32(o + 32, true);
      if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz) || !Number.isFinite(scale) || scale <= 0.01) continue;
      const fid = modi.length > 0 ? (modi[nameIdx] || 0) : 0;
      if (!fid) continue;
      doodads.push({
        index: i,
        fileDataId: fid,
        pos: [py, pz, px],
        quat: [qy, qz, qx, qw],
        scale,
      });
    }
  }

  const cappedLights = lights.length > 64
    ? lights
      .slice()
      .sort((a, b) => (b.intensity * b.attenEnd) - (a.intensity * a.attenEnd))
      .slice(0, 64)
    : lights;

  return {
    nMaterials,
    nGroups: Math.max(nGroups, groups.length),
    nLights: Math.max(nLights, lights.length),
    nDoodadSets,
    bbMin,
    bbMax,
    materials,
    groups,
    gfid,
    lights: cappedLights,
    doodadSets,
    doodads,
  };
}

export function parseWMOGroup(input) {
  const bytes = toBytes(input);
  if (bytes.length < 84) return null;
  const dv = makeView(bytes);

  let mogp = null;
  for (const c of iterateIFFChunks(bytes)) {
    if (c.tag === 'MOGP' && c.size > 68) {
      mogp = c;
      break;
    }
  }
  if (!mogp) return null;

  const groupFlags = dv.getUint32(mogp.dataOffset + 8, true);
  let movt = null;
  let monr = null;
  const motvs = [];
  let movi = null;
  let moba = null;
  const mocvs = [];

  for (const sub of iterateIFFChunks(bytes, mogp.dataOffset + 68, mogp.nextOffset)) {
    if (sub.tag === 'MOVT' && !movt) movt = sub;
    else if (sub.tag === 'MONR' && !monr) monr = sub;
    else if (sub.tag === 'MOTV') motvs.push(sub);
    else if (sub.tag === 'MOVI' && !movi) movi = sub;
    else if (sub.tag === 'MOBA' && !moba) moba = sub;
    else if (sub.tag === 'MOCV') mocvs.push(sub);
  }

  if (!movt || !movi || !moba) return null;
  const vertCount = Math.floor(movt.size / 12);
  const indexCount = Math.floor(movi.size / 2);
  if (vertCount < 3 || indexCount < 3) return null;

  const positions = new Float32Array(vertCount * 3);
  for (let i = 0; i < vertCount; i++) {
    const o = movt.dataOffset + i * 12;
    positions[i * 3] = dv.getFloat32(o + 4, true);     // wy -> lx
    positions[i * 3 + 1] = dv.getFloat32(o + 8, true); // wz -> ly
    positions[i * 3 + 2] = dv.getFloat32(o, true);     // wx -> lz
  }

  const normals = new Float32Array(vertCount * 3);
  if (monr && monr.size >= vertCount * 12) {
    for (let i = 0; i < vertCount; i++) {
      const o = monr.dataOffset + i * 12;
      normals[i * 3] = dv.getFloat32(o + 4, true);
      normals[i * 3 + 1] = dv.getFloat32(o + 8, true);
      normals[i * 3 + 2] = dv.getFloat32(o, true);
    }
  } else {
    for (let i = 0; i < vertCount; i++) normals[i * 3 + 1] = 1;
  }

  const uvs = new Float32Array(vertCount * 2);
  const motv0 = motvs[0] || null;
  if (motv0 && motv0.size >= vertCount * 8) {
    for (let i = 0; i < vertCount; i++) {
      const o = motv0.dataOffset + i * 8;
      uvs[i * 2] = dv.getFloat32(o, true);
      uvs[i * 2 + 1] = dv.getFloat32(o + 4, true);
    }
  }

  let uvs2 = null;
  const motv1 = motvs[1] || null;
  if (motv1 && motv1.size >= vertCount * 8) {
    uvs2 = new Float32Array(vertCount * 2);
    for (let i = 0; i < vertCount; i++) {
      const o = motv1.dataOffset + i * 8;
      uvs2[i * 2] = dv.getFloat32(o, true);
      uvs2[i * 2 + 1] = dv.getFloat32(o + 4, true);
    }
  }

  const indices = new Uint16Array(indexCount);
  for (let i = 0; i < indexCount; i++) {
    indices[i] = dv.getUint16(movi.dataOffset + i * 2, true);
  }

  const batches = [];
  const batchCount = Math.floor(moba.size / 24);
  for (let i = 0; i < batchCount; i++) {
    const o = moba.dataOffset + i * 24;
    const flags = bytes[o + 22];
    const isLargeMat = (flags & 0x02) !== 0;
    const matId = isLargeMat ? dv.getUint16(o + 10, true) : bytes[o + 23];
    const startIndex = dv.getUint32(o + 12, true);
    const count = dv.getUint16(o + 16, true);
    if ((!isLargeMat && matId === 0xff) || (isLargeMat && matId === 0xffff) || count < 3 || startIndex + count > indexCount) continue;
    batches.push({ matId, startIndex, count });
  }

  let colors = null;
  const mocv0 = mocvs[0] || null;
  // In WoW, exterior (0x08) and exterior-lit (0x40) WMO groups store (0,0,0,255) in MOCV[0]
  // to mean "zero local interior light, use full outdoor sun + sky ambient" (e.g. Valdrakken's
  // Seat of the Aspects has 100% zero RGB on all 54 visible MOBA batches, with only unreferenced
  // LOD vertices non-zero). Never multiply exterior groups by MOCV[0] dark/zero values!
  const isExteriorGroup = (groupFlags & 0x08) !== 0 || (groupFlags & 0x40) !== 0;
  if (!isExteriorGroup && (groupFlags & 0x04) !== 0 && mocv0 && mocv0.size >= vertCount * 4) {
    let hasNonZeroRgb = false;
    if (batches.length > 0) {
      outer: for (let bi = 0; bi < batches.length; bi++) {
        const b = batches[bi];
        for (let k = b.startIndex; k < b.startIndex + b.count; k++) {
          const v = indices[k];
          if (v >= vertCount) continue;
          const o = mocv0.dataOffset + v * 4;
          if (bytes[o] > 0 || bytes[o + 1] > 0 || bytes[o + 2] > 0) {
            hasNonZeroRgb = true;
            break outer;
          }
        }
      }
    } else {
      for (let i = 0; i < vertCount; i++) {
        const o = mocv0.dataOffset + i * 4;
        if (bytes[o] > 0 || bytes[o + 1] > 0 || bytes[o + 2] > 0) {
          hasNonZeroRgb = true;
          break;
        }
      }
    }
    if (hasNonZeroRgb) {
      colors = new Float32Array(vertCount * 3);
      for (let i = 0; i < vertCount; i++) {
        const o = mocv0.dataOffset + i * 4;
        const b = bytes[o] / 255;
        const g = bytes[o + 1] / 255;
        const r = bytes[o + 2] / 255;
        colors[i * 3] = 0.45 + 0.55 * Math.min(1.0, r * 1.35);
        colors[i * 3 + 1] = 0.45 + 0.55 * Math.min(1.0, g * 1.35);
        colors[i * 3 + 2] = 0.45 + 0.55 * Math.min(1.0, b * 1.35);
      }
    }
  }

  let blendAlphas = null;
  const alphaMocv = (mocvs.length >= 2 && mocvs[1].size >= vertCount * 4)
    ? mocvs[1]
    : (mocv0 && mocv0.size >= vertCount * 4 ? mocv0 : null);
  if (alphaMocv) {
    blendAlphas = new Float32Array(vertCount);
    for (let i = 0; i < vertCount; i++) {
      blendAlphas[i] = bytes[alphaMocv.dataOffset + i * 4 + 3] / 255;
    }
  }

  return { groupFlags, vertCount, positions, normals, uvs, uvs2, colors, blendAlphas, indices, batches };
}

// ---------------------------------------------------------------------------
// 6. Lightweight Static M2 + SKIN Parser (Trees, Statues, Lamps, Props)
// ---------------------------------------------------------------------------

const M2_ENV_MAP_SHADERS = new Set([
  0x8000, // Diffuse_T1_Env
  0x8001, // Diffuse_T1_Env_T2
  0x8003, // Diffuse_T1_Env_T2 (3-tex glow)
  0x8008, // Diffuse_T1_Env_Metal
  0x800a, // Diffuse_T1_Env_T2
  0x800b,
  0x800c,
  0x8011, // Diffuse_T1_Env_T2 (3-tex glow)
  0x000e, // Classic Diffuse_T1_Env
  0x001e, // Classic Diffuse_T1_Env
]);

function clampNum(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function round4(v) {
  if (!Number.isFinite(v) || Math.abs(v) < 1e-4) return 0;
  return Math.round(v * 10000) / 10000;
}

export function parseM2Header(input) {
  const bytes = toBytes(input);
  if (bytes.length < 64) return null;
  const dv = makeView(bytes);

  let md20Base = 0;
  let md20End = bytes.length;
  let sfid = [];
  let txid = [];

  const topMagic = readAscii(bytes, 0, 4);
  if (topMagic === 'MD21') {
    let off = 0;
    while (off + 8 <= bytes.length) {
      const id = readAscii(bytes, off, off + 4);
      const sz = dv.getUint32(off + 4, true);
      const dataStart = off + 8;
      const dataEnd = Math.min(bytes.length, dataStart + sz);
      if (id === 'MD21') {
        md20Base = dataStart;
        md20End = dataEnd;
      } else if (id === 'SFID') {
        for (let i = 0; i + 4 <= dataEnd - dataStart; i += 4) {
          sfid.push(dv.getUint32(dataStart + i, true));
        }
      } else if (id === 'TXID') {
        for (let i = 0; i + 4 <= dataEnd - dataStart; i += 4) {
          txid.push(dv.getUint32(dataStart + i, true));
        }
      }
      if (dataEnd <= off) break;
      off = dataEnd;
    }
  } else if (topMagic !== 'MD20') {
    return null;
  }

  if (readAscii(bytes, md20Base, md20Base + 4) !== 'MD20') return null;
  const headerAvail = md20End - md20Base;
  const readArr = rel => (rel + 8 <= headerAvail
    ? {
        count: dv.getUint32(md20Base + rel, true),
        offset: dv.getUint32(md20Base + rel + 4, true),
      }
    : { count: 0, offset: 0 });

  // Verified Retail MD20 header layout (WotLK+ / Legion / Retail v272-274):
  //   0x14 globalLoops, 0x2C bones, 0x3C vertices, 0x48 colors, 0x50 textures,
  //   0x58 textureWeights, 0x60 textureTransforms, 0x70 materials,
  //   0x80 textureCombos, 0x88 textureCoordCombos, 0x90 transparencyLookup,
  //   0x98 textureTransformLookup, 0xA0 boundingBox (24B), 0xB8 boundingRadius (4B)
  const globalLoopsArr = readArr(0x14);
  const bonesArr = readArr(0x2c);
  const vertArr = readArr(0x3c);
  const colorArr = readArr(0x48);
  const texArr = readArr(0x50);
  const texWeightArr = readArr(0x58);
  const texTransArr = readArr(0x60);
  const matArr = readArr(0x70);
  const texComboArr = readArr(0x80);
  const texCoordComboArr = readArr(0x88);
  const transpLookupArr = readArr(0x90);
  const texTransLookupArr = readArr(0x98);

  if (vertArr.count < 3 || vertArr.count > 200000) return null;
  const vertBase = md20Base + vertArr.offset;
  if (vertBase + vertArr.count * 48 > md20End) return null;

  const globalLoops = [];
  if (globalLoopsArr.count > 0 && globalLoopsArr.count <= 1024 && md20Base + globalLoopsArr.offset + globalLoopsArr.count * 4 <= md20End) {
    for (let i = 0; i < globalLoopsArr.count; i++) {
      globalLoops.push(dv.getUint32(md20Base + globalLoopsArr.offset + i * 4, true));
    }
  }

  // Helper: find first M2Track sequence with >= 2 keyframes (timestamps + values in bounds)
  const findTrackKeySeq = (trackOff, elemBytes) => {
    if (trackOff + 20 > md20End) return null;
    const globalSeq = dv.getInt16(trackOff + 2, true);
    const tsCount = dv.getUint32(trackOff + 4, true);
    const tsOff = dv.getUint32(trackOff + 8, true);
    const valCount = dv.getUint32(trackOff + 12, true);
    const valOff = dv.getUint32(trackOff + 16, true);
    const nSeq = Math.min(tsCount, valCount, 64);
    if (nSeq === 0) return null;
    if (md20Base + tsOff + nSeq * 8 > md20End || md20Base + valOff + nSeq * 8 > md20End) return null;
    for (let s = 0; s < nSeq; s++) {
      const innerTsN = dv.getUint32(md20Base + tsOff + s * 8, true);
      const innerTsO = dv.getUint32(md20Base + tsOff + s * 8 + 4, true);
      const innerValN = dv.getUint32(md20Base + valOff + s * 8, true);
      const innerValO = dv.getUint32(md20Base + valOff + s * 8 + 4, true);
      const kCount = Math.min(innerTsN, innerValN);
      if (kCount < 2 || kCount > 4096) continue;
      const kto = md20Base + innerTsO;
      const kvo = md20Base + innerValO;
      if (kto + kCount * 4 > md20End || kvo + kCount * elemBytes > md20End) continue;
      return { globalSeq, kCount, kto, kvo };
    }
    return null;
  };

  const textures = [];
  for (let i = 0; i < texArr.count; i++) {
    const o = md20Base + texArr.offset + i * 16;
    if (o + 16 > md20End) break;
    textures.push({
      type: dv.getUint32(o, true),
      flags: dv.getUint32(o + 4, true),
    });
  }

  const materials = [];
  for (let i = 0; i < matArr.count; i++) {
    const o = md20Base + matArr.offset + i * 4;
    if (o + 4 > md20End) break;
    const flags = dv.getUint16(o, true);
    const blendingMode = dv.getUint16(o + 2, true);
    materials.push({
      flags,
      blendingMode,
      unlit: (flags & 0x01) !== 0,
      noFog: (flags & 0x02) !== 0,
      twoSided: (flags & 0x04) !== 0,
      depthTestOff: (flags & 0x08) !== 0,
      depthWriteOff: (flags & 0x10) !== 0,
    });
  }

  const textureCombos = new Uint16Array(texComboArr.count);
  for (let i = 0; i < texComboArr.count; i++) {
    const o = md20Base + texComboArr.offset + i * 2;
    if (o + 2 > md20End) break;
    textureCombos[i] = dv.getUint16(o, true);
  }

  const textureCoordCombos = (texCoordComboArr.count > 0 && texCoordComboArr.count <= 4096 && md20Base + texCoordComboArr.offset + texCoordComboArr.count * 2 <= md20End)
    ? new Int16Array(texCoordComboArr.count)
    : new Int16Array(0);
  for (let i = 0; i < textureCoordCombos.length; i++) {
    textureCoordCombos[i] = dv.getInt16(md20Base + texCoordComboArr.offset + i * 2, true);
  }

  const transparencyLookup = (transpLookupArr.count > 0 && transpLookupArr.count <= 4096 && md20Base + transpLookupArr.offset + transpLookupArr.count * 2 <= md20End)
    ? new Uint16Array(transpLookupArr.count)
    : new Uint16Array(0);
  for (let i = 0; i < transparencyLookup.length; i++) {
    transparencyLookup[i] = dv.getUint16(md20Base + transpLookupArr.offset + i * 2, true);
  }

  const textureTransformLookup = (texTransLookupArr.count > 0 && texTransLookupArr.count <= 4096 && md20Base + texTransLookupArr.offset + texTransLookupArr.count * 2 <= md20End)
    ? new Int16Array(texTransLookupArr.count)
    : new Int16Array(0);
  for (let i = 0; i < textureTransformLookup.length; i++) {
    textureTransformLookup[i] = dv.getInt16(md20Base + texTransLookupArr.offset + i * 2, true);
  }

  // Parse M2TextureTransform entries (60 bytes each: translation<C3Vector> + rotation<C4Quaternion> + scaling<C3Vector>)
  const textureTransforms = [];
  if (texTransArr.count > 0 && texTransArr.count <= 512 && md20Base + texTransArr.offset + texTransArr.count * 60 <= md20End) {
    for (let i = 0; i < texTransArr.count; i++) {
      const to = md20Base + texTransArr.offset + i * 60;
      let scrollU = 0;
      let scrollV = 0;
      let hasUvAnim = false;
      let hasUvRot = false;
      let hasUvScale = false;

      const tr = findTrackKeySeq(to, 12);
      if (tr) {
        const t0 = dv.getUint32(tr.kto, true);
        const tLast = dv.getUint32(tr.kto + (tr.kCount - 1) * 4, true);
        const x0 = dv.getFloat32(tr.kvo, true);
        const y0 = dv.getFloat32(tr.kvo + 4, true);
        const xL = dv.getFloat32(tr.kvo + (tr.kCount - 1) * 12, true);
        const yL = dv.getFloat32(tr.kvo + (tr.kCount - 1) * 12 + 4, true);
        let dtMs = tLast - t0;
        if (dtMs <= 0 && tr.globalSeq >= 0 && tr.globalSeq < globalLoops.length && globalLoops[tr.globalSeq] > 0) {
          dtMs = globalLoops[tr.globalSeq];
        }
        if (dtMs > 0 && Number.isFinite(x0) && Number.isFinite(y0) && Number.isFinite(xL) && Number.isFinite(yL)) {
          const du = xL - x0;
          const dvVal = yL - y0;
          const dtSec = dtMs / 1000;
          if (Math.hypot(du, dvVal) > 1e-4) {
            scrollU = round4(clampNum(du / dtSec, -4, 4));
            scrollV = round4(clampNum(dvVal / dtSec, -4, 4));
            hasUvAnim = true;
          } else if (tr.kCount >= 3) {
            // Loopback / oscillating UV track: find peak excursion from start keyframe
            let bestDist = 0;
            let bestDu = 0;
            let bestDv = 0;
            const scanLim = Math.min(tr.kCount - 1, 32);
            for (let k = 1; k < scanLim; k++) {
              const xk = dv.getFloat32(tr.kvo + k * 12, true);
              const yk = dv.getFloat32(tr.kvo + k * 12 + 4, true);
              if (!Number.isFinite(xk) || !Number.isFinite(yk)) continue;
              const d = Math.hypot(xk - x0, yk - y0);
              if (d > bestDist) {
                bestDist = d;
                bestDu = xk - x0;
                bestDv = yk - y0;
              }
            }
            if (bestDist > 1e-4) {
              scrollU = round4(clampNum(bestDu / dtSec, -4, 4));
              scrollV = round4(clampNum(bestDv / dtSec, -4, 4));
              hasUvAnim = true;
            }
          }
        }
      }

      const ro = findTrackKeySeq(to + 20, 16);
      if (ro) {
        const q0x = dv.getFloat32(ro.kvo, true);
        const q0y = dv.getFloat32(ro.kvo + 4, true);
        const q0z = dv.getFloat32(ro.kvo + 8, true);
        const q0w = dv.getFloat32(ro.kvo + 12, true);
        const lastOff = ro.kvo + (ro.kCount - 1) * 16;
        const dRot = Math.abs(dv.getFloat32(lastOff, true) - q0x)
          + Math.abs(dv.getFloat32(lastOff + 4, true) - q0y)
          + Math.abs(dv.getFloat32(lastOff + 8, true) - q0z)
          + Math.abs(dv.getFloat32(lastOff + 12, true) - q0w);
        if (Number.isFinite(dRot) && dRot > 1e-3) {
          hasUvRot = true;
          hasUvAnim = true;
        }
      }

      const sc = findTrackKeySeq(to + 40, 12);
      if (sc) {
        const s0x = dv.getFloat32(sc.kvo, true);
        const s0y = dv.getFloat32(sc.kvo + 4, true);
        const lastOff = sc.kvo + (sc.kCount - 1) * 12;
        const dScale = Math.abs(dv.getFloat32(lastOff, true) - s0x) + Math.abs(dv.getFloat32(lastOff + 4, true) - s0y);
        if (Number.isFinite(dScale) && dScale > 1e-3) {
          hasUvScale = true;
          hasUvAnim = true;
        }
      }

      textureTransforms.push({ scrollU, scrollV, hasUvAnim, hasUvRot, hasUvScale });
    }
  }

  // Parse M2Color animation summaries (40 bytes each: M2Track<C3Vector> color + M2Track<int16> alpha)
  const colors = [];
  if (colorArr.count > 0 && colorArr.count <= 1024 && md20Base + colorArr.offset + colorArr.count * 40 <= md20End) {
    for (let i = 0; i < colorArr.count; i++) {
      const co = md20Base + colorArr.offset + i * 40;
      const cTrack = findTrackKeySeq(co, 12);
      const aTrack = findTrackKeySeq(co + 20, 2);
      colors.push({
        hasColorAnim: Boolean(cTrack),
        hasAlphaAnim: Boolean(aTrack),
      });
    }
  }

  // Parse M2TextureWeight (transparency) summaries (20 bytes each: M2Track<int16>)
  const textureWeights = [];
  if (texWeightArr.count > 0 && texWeightArr.count <= 1024 && md20Base + texWeightArr.offset + texWeightArr.count * 20 <= md20End) {
    for (let i = 0; i < texWeightArr.count; i++) {
      const wo = md20Base + texWeightArr.offset + i * 20;
      const wTrack = findTrackKeySeq(wo, 2);
      let hasAlphaAnim = false;
      if (wTrack) {
        const a0 = dv.getInt16(wTrack.kvo, true);
        for (let k = 1; k < Math.min(wTrack.kCount, 16); k++) {
          if (Math.abs(dv.getInt16(wTrack.kvo + k * 2, true) - a0) > 64) {
            hasAlphaAnim = true;
            break;
          }
        }
      }
      textureWeights.push({ hasAlphaAnim });
    }
  }

  // Read MD20 boundingBox (0xA0..0xB7, WoW local) & boundingRadius (0xB8..0xBB)
  // Convert bounds to Three.js local (wy, wz, wx) matching vertex permutation
  let boundsMin = [0, 0, 0];
  let boundsMax = [0, 0, 0];
  let boundingRadius = 0;
  if (headerAvail >= 0xbc) {
    const bMinX = dv.getFloat32(md20Base + 0xa0, true);
    const bMinY = dv.getFloat32(md20Base + 0xa4, true);
    const bMinZ = dv.getFloat32(md20Base + 0xa8, true);
    const bMaxX = dv.getFloat32(md20Base + 0xac, true);
    const bMaxY = dv.getFloat32(md20Base + 0xb0, true);
    const bMaxZ = dv.getFloat32(md20Base + 0xb4, true);
    const bRad = dv.getFloat32(md20Base + 0xb8, true);
    const finiteBox = [bMinX, bMinY, bMinZ, bMaxX, bMaxY, bMaxZ].every(v => Number.isFinite(v) && Math.abs(v) < 100000);
    const nonDegenerate = finiteBox && (bMaxX > bMinX || bMaxY > bMinY || bMaxZ > bMinZ);
    if (nonDegenerate) {
      boundsMin = [Math.min(bMinY, bMaxY), Math.min(bMinZ, bMaxZ), Math.min(bMinX, bMaxX)];
      boundsMax = [Math.max(bMinY, bMaxY), Math.max(bMinZ, bMaxZ), Math.max(bMinX, bMaxX)];
    }
    if (Number.isFinite(bRad) && bRad > 0 && bRad < 100000) {
      boundingRadius = bRad;
    } else if (nonDegenerate) {
      boundingRadius = 0.5 * Math.hypot(
        boundsMax[0] - boundsMin[0],
        boundsMax[1] - boundsMin[1],
        boundsMax[2] - boundsMin[2],
      );
    }
  }

  // Lightweight bone track scan for ambient animation hints (banner sway, floating crystal bob)
  let hasBoneRotationAnim = false;
  let hasVerticalBobAnim = false;
  if (bonesArr.count > 0 && bonesArr.count <= 256 && md20Base + bonesArr.offset + bonesArr.count * 88 <= md20End) {
    const scanBones = Math.min(bonesArr.count, 32);
    for (let i = 0; i < scanBones; i++) {
      const bo = md20Base + bonesArr.offset + i * 88;
      if (!hasBoneRotationAnim && findTrackKeySeq(bo + 0x24, 8)) {
        hasBoneRotationAnim = true;
      }
      if (!hasVerticalBobAnim) {
        const tr = findTrackKeySeq(bo + 0x10, 12);
        if (tr) {
          let minZ = Infinity;
          let maxZ = -Infinity;
          for (let k = 0; k < Math.min(tr.kCount, 16); k++) {
            const z = dv.getFloat32(tr.kvo + k * 12 + 8, true);
            if (!Number.isFinite(z)) continue;
            if (z < minZ) minZ = z;
            if (z > maxZ) maxZ = z;
          }
          if (Number.isFinite(minZ) && maxZ - minZ > 0.05) hasVerticalBobAnim = true;
        }
      }
      if (hasBoneRotationAnim && hasVerticalBobAnim) break;
    }
  }

  // Derive clean ambient animation hints from actual M2 tracks, material flags, and bounds
  const hasUvAnim = textureTransforms.some(t => t.hasUvAnim);
  const hasUvScroll = textureTransforms.some(t => Math.hypot(t.scrollU, t.scrollV) >= 0.015);
  const hasColorAnim = colors.some(c => c.hasColorAnim);
  const hasAlphaAnim = colors.some(c => c.hasAlphaAnim) || textureWeights.some(w => w.hasAlphaAnim);

  let alphaLiquidMatCount = 0;
  let additiveUnlitCount = 0;
  let opaqueCoreCount = 0;
  let twoSidedCutoutCount = 0;
  for (const m of materials) {
    if (m.blendingMode === 2 && m.depthWriteOff) alphaLiquidMatCount++;
    if ((m.blendingMode === 3 || m.blendingMode === 4) && m.unlit && m.depthWriteOff) additiveUnlitCount++;
    if (m.blendingMode === 0 || m.blendingMode === 1) opaqueCoreCount++;
    if (m.twoSided && m.blendingMode <= 1) twoSidedCutoutCount++;
  }

  const sizeX = boundsMax[0] - boundsMin[0];
  const sizeY = boundsMax[1] - boundsMin[1];
  const sizeZ = boundsMax[2] - boundsMin[2];
  const minHoriz = Math.min(sizeX, sizeZ);
  const isTallSlender = sizeY >= 1.5 && sizeY <= 25 && minHoriz > 0 && sizeY > 1.35 * minHoriz;

  const isWaterfall = hasUvScroll && alphaLiquidMatCount > 0 && additiveUnlitCount === 0;
  const isPortal = !isWaterfall
    && (additiveUnlitCount >= 2 || (additiveUnlitCount >= 1 && opaqueCoreCount === 0))
    && (hasUvAnim || hasColorAnim || hasAlphaAnim)
    && (boundingRadius === 0 || boundingRadius > 12 || opaqueCoreCount === 0);
  const isBanner = !hasUvAnim && !isPortal && hasBoneRotationAnim && twoSidedCutoutCount > 0 && isTallSlender;
  const isFloatingCrystal = !isWaterfall && !isPortal && !isBanner && (
    (hasVerticalBobAnim && opaqueCoreCount > 0 && (additiveUnlitCount > 0 || hasColorAnim || hasUvAnim))
    || (opaqueCoreCount > 0 && additiveUnlitCount >= 1 && (hasColorAnim || hasUvAnim || hasBoneRotationAnim) && (boundingRadius === 0 || boundingRadius <= 16))
  );

  const nParticles = (md20Base + 0x130 <= md20End) ? dv.getUint32(md20Base + 0x128, true) : 0;

  return {
    bytes,
    dv,
    md20Base,
    md20End,
    vertCount: vertArr.count,
    nParticles,
    vertBase,
    globalLoops,
    textures,
    materials,
    colors,
    textureWeights,
    textureTransforms,
    textureCombos,
    textureLookup: textureCombos,
    textureCoordCombos,
    transparencyLookup,
    textureTransformLookup,
    boundsMin,
    boundsMax,
    boundingRadius,
    hasUvAnim,
    hasColorAnim,
    hasAlphaAnim,
    isWaterfall,
    isPortal,
    isBanner,
    isFloatingCrystal,
    sfid,
    txid,
  };
}

export function buildStaticM2Submeshes(m2, skinInput, { maxTriangles = 18000 } = {}) {
  if (!m2 || !skinInput) return null;
  const sBytes = toBytes(skinInput);
  if (sBytes.length < 48 || readAscii(sBytes, 0, 4) !== 'SKIN') return null;
  const sdv = makeView(sBytes);

  const nVerts = sdv.getUint32(4, true);
  const oVerts = sdv.getUint32(8, true);
  const nIdx = sdv.getUint32(12, true);
  const oIdx = sdv.getUint32(16, true);
  const nSub = sdv.getUint32(28, true);
  const oSub = sdv.getUint32(32, true);
  const nBat = sdv.getUint32(36, true);
  const oBat = sdv.getUint32(40, true);

  if (oVerts + nVerts * 2 > sBytes.length || oIdx + nIdx * 2 > sBytes.length) return null;

  const vertexLookup = new Uint16Array(nVerts);
  for (let i = 0; i < nVerts; i++) vertexLookup[i] = sdv.getUint16(oVerts + i * 2, true);

  const triangleIndices = new Uint16Array(nIdx);
  for (let i = 0; i < nIdx; i++) triangleIndices[i] = sdv.getUint16(oIdx + i * 2, true);

  const submeshesMeta = [];
  for (let i = 0; i < nSub; i++) {
    const o = oSub + i * 48;
    if (o + 48 > sBytes.length) break;
    const level = sdv.getUint16(o + 2, true);
    submeshesMeta.push({
      indexStart: sdv.getUint16(o + 8, true) + level * 65536,
      indexCount: sdv.getUint16(o + 10, true),
    });
  }

  const batches = [];
  for (let i = 0; i < nBat; i++) {
    const o = oBat + i * 24;
    if (o + 24 > sBytes.length) break;
    batches.push({
      flags: sBytes[o],
      shaderId: sdv.getUint16(o + 2, true),
      skinSectionIndex: sdv.getUint16(o + 4, true),
      colorIndex: sdv.getInt16(o + 8, true),
      materialIndex: sdv.getUint16(o + 10, true),
      textureCount: sdv.getUint16(o + 14, true),
      textureComboIndex: sdv.getUint16(o + 16, true),
      textureCoordComboIndex: sdv.getUint16(o + 18, true),
      textureWeightComboIndex: sdv.getUint16(o + 20, true),
      textureTransformComboIndex: sdv.getUint16(o + 22, true),
    });
  }

  const vCount = m2.vertCount;
  const allPos = new Float32Array(vCount * 3);
  const allNrm = new Float32Array(vCount * 3);
  const allUv = new Float32Array(vCount * 2);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < vCount; i++) {
    const vo = m2.vertBase + i * 48;
    const wx = m2.dv.getFloat32(vo, true);
    const wy = m2.dv.getFloat32(vo + 4, true);
    const wz = m2.dv.getFloat32(vo + 8, true);
    const nx = m2.dv.getFloat32(vo + 20, true);
    const ny = m2.dv.getFloat32(vo + 24, true);
    const nz = m2.dv.getFloat32(vo + 28, true);
    allPos[i * 3] = wy;
    allPos[i * 3 + 1] = wz;
    allPos[i * 3 + 2] = wx;
    allNrm[i * 3] = ny;
    allNrm[i * 3 + 1] = nz;
    allNrm[i * 3 + 2] = nx;
    allUv[i * 2] = m2.dv.getFloat32(vo + 32, true);
    allUv[i * 2 + 1] = m2.dv.getFloat32(vo + 36, true);
    if (wy < minX) minX = wy;
    if (wy > maxX) maxX = wy;
    if (wz < minY) minY = wz;
    if (wz > maxY) maxY = wz;
    if (wx < minZ) minZ = wx;
    if (wx > maxZ) maxZ = wx;
  }

  const grouped = new Map();
  let totalTris = 0;
  const texTransforms = m2.textureTransforms || [];
  const texTransLookup = m2.textureTransformLookup || [];
  const texCoordCombos = m2.textureCoordCombos || [];
  const transpLookup = m2.transparencyLookup || [];
  const m2Colors = m2.colors || [];
  const m2Weights = m2.textureWeights || [];

  for (const batch of batches) {
    const sub = submeshesMeta[batch.skinSectionIndex];
    if (!sub || sub.indexCount < 3) continue;
    const mat = m2.materials[batch.materialIndex];
    const blendMode = mat ? mat.blendingMode : 0;
    const matFlags = mat ? mat.flags : 0;
    if (blendMode > 7) continue;

    let selectedTexOffset = 0;
    let texSlot = m2.textureCombos[batch.textureComboIndex];
    let texFid = (texSlot !== undefined && texSlot < m2.textures.length) ? (m2.txid[texSlot] || 0) : 0;
    // Skip invisible WoW particle-emitter anchor proxy quads (e.g. Black32/Black64 2-tri cards
    // on fire/lava/smoke emitter-only M2s that have no valid UV combo or use pure-black dummy BLPs)
    if (
      m2.nParticles > 0
      && m2.vertCount <= 4
      && sub.indexCount <= 6
      && blendMode === 0
      && (batch.textureCoordComboIndex === 65535 || texFid === 8199854 || texFid === 124154)
    ) {
      continue;
    }
    if (!texFid && batch.textureCount > 1) {
      for (let t = 1; t < batch.textureCount; t++) {
        const altSlot = m2.textureCombos[batch.textureComboIndex + t];
        if (altSlot !== undefined && altSlot < m2.textures.length && m2.txid[altSlot]) {
          texSlot = altSlot;
          texFid = m2.txid[altSlot];
          selectedTexOffset = t;
          break;
        }
      }
    }
    if (!texFid || texSlot === undefined || texSlot >= m2.textures.length) continue;
    const texDef = m2.textures[texSlot];

    const unlit = (matFlags & 0x01) !== 0;
    const noFog = (matFlags & 0x02) !== 0;
    const twoSided = (matFlags & 0x04) !== 0 || blendMode === 1;
    const depthTestOff = (matFlags & 0x08) !== 0;
    const depthWriteOff = (matFlags & 0x10) !== 0;
    const depthWrite = !depthWriteOff && blendMode < 2;
    const clampS = (texDef.flags & 0x01) === 0;
    const clampT = (texDef.flags & 0x02) === 0;

    // Resolve per-batch UV scroll transform via textureTransformLookup -> textureTransforms
    let scrollU = 0;
    let scrollV = 0;
    let hasUvAnim = false;
    const ttComboSlot = batch.textureTransformComboIndex + selectedTexOffset;
    if (ttComboSlot < texTransLookup.length) {
      const ttIdx = texTransLookup[ttComboSlot];
      if (ttIdx >= 0 && ttIdx < texTransforms.length) {
        const tr = texTransforms[ttIdx];
        scrollU = tr.scrollU;
        scrollV = tr.scrollV;
        hasUvAnim = tr.hasUvAnim;
      }
    }

    // Resolve envMap / sphereMap from textureCoordCombos (-1 = sphere map) & Retail shaderId
    const primaryCoordIdx = batch.textureCoordComboIndex + selectedTexOffset;
    const sphereMap = primaryCoordIdx < texCoordCombos.length && texCoordCombos[primaryCoordIdx] < 0;
    const secondaryEnvCoord = batch.textureCount >= 2
      && (batch.textureCoordComboIndex + 1) < texCoordCombos.length
      && texCoordCombos[batch.textureCoordComboIndex + 1] < 0;
    const envMap = sphereMap || secondaryEnvCoord || (batch.textureCount >= 2 && M2_ENV_MAP_SHADERS.has(batch.shaderId));

    // Resolve color/transparency animation flags
    const colorEntry = batch.colorIndex >= 0 && batch.colorIndex < m2Colors.length ? m2Colors[batch.colorIndex] : null;
    const wtIdx = batch.textureWeightComboIndex < transpLookup.length ? transpLookup[batch.textureWeightComboIndex] : -1;
    const weightEntry = wtIdx >= 0 && wtIdx < m2Weights.length ? m2Weights[wtIdx] : null;
    const hasColorAnim = Boolean(colorEntry?.hasColorAnim);
    const hasAlphaAnim = Boolean(colorEntry?.hasAlphaAnim || weightEntry?.hasAlphaAnim);

    const triCount = Math.floor(sub.indexCount / 3);
    if (totalTris + triCount > maxTriangles) continue;

    const key = `${texFid}|${blendMode}|${twoSided ? 1 : 0}|${unlit ? 1 : 0}|${noFog ? 1 : 0}|${depthWrite ? 1 : 0}|${clampS ? 1 : 0}|${clampT ? 1 : 0}|${envMap ? 1 : 0}|${scrollU}|${scrollV}`;
    let acc = grouped.get(key);
    if (!acc) {
      acc = {
        texFid,
        blendMode,
        twoSided,
        unlit,
        noFog,
        depthTestOff,
        depthWriteOff,
        depthWrite,
        envMap,
        sphereMap,
        clampS,
        clampT,
        uvScroll: [scrollU, scrollV],
        hasUvAnim,
        hasColorAnim,
        hasAlphaAnim,
        positions: [],
        normals: [],
        uvs: [],
        indices: [],
        vertMap: new Map(),
        vertCursor: 0,
      };
      grouped.set(key, acc);
    } else {
      if (hasUvAnim) acc.hasUvAnim = true;
      if (hasColorAnim) acc.hasColorAnim = true;
      if (hasAlphaAnim) acc.hasAlphaAnim = true;
    }

    const endIdx = Math.min(triangleIndices.length, sub.indexStart + sub.indexCount);
    for (let k = sub.indexStart; k < endIdx; k++) {
      const srcV = vertexLookup[triangleIndices[k]];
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

  const modelMinY = Number.isFinite(minY) ? minY : 0;
  const fallbackMin = Number.isFinite(minX) ? [minX, modelMinY, minZ] : [0, 0, 0];
  const fallbackMax = Number.isFinite(maxX) ? [maxX, Number.isFinite(maxY) ? maxY : 0, maxZ] : [0, 0, 0];
  const hasHdrBounds = m2.boundsMax && m2.boundsMin && (
    m2.boundsMax[0] > m2.boundsMin[0] || m2.boundsMax[1] > m2.boundsMin[1] || m2.boundsMax[2] > m2.boundsMin[2]
  );
  const boundsMin = hasHdrBounds ? m2.boundsMin : fallbackMin;
  const boundsMax = hasHdrBounds ? m2.boundsMax : fallbackMax;
  const boundingRadius = m2.boundingRadius > 0
    ? m2.boundingRadius
    : 0.5 * Math.hypot(boundsMax[0] - boundsMin[0], boundsMax[1] - boundsMin[1], boundsMax[2] - boundsMin[2]);

  const submeshes = [];
  for (const acc of grouped.values()) {
    if (acc.indices.length < 3) continue;
    submeshes.push({
      texFid: acc.texFid,
      blendMode: acc.blendMode,
      twoSided: acc.twoSided,
      unlit: acc.unlit,
      noFog: acc.noFog,
      depthTestOff: acc.depthTestOff,
      depthWriteOff: acc.depthWriteOff,
      depthWrite: acc.depthWrite,
      envMap: acc.envMap,
      sphereMap: acc.sphereMap,
      clampS: acc.clampS,
      clampT: acc.clampT,
      uvScroll: acc.uvScroll,
      hasUvAnim: acc.hasUvAnim,
      hasColorAnim: acc.hasColorAnim,
      hasAlphaAnim: acc.hasAlphaAnim,
      minY: modelMinY,
      positions: new Float32Array(acc.positions),
      normals: new Float32Array(acc.normals),
      uvs: new Float32Array(acc.uvs),
      indices: acc.vertCursor > 65535 ? new Uint32Array(acc.indices) : new Uint16Array(acc.indices),
    });
  }
  return submeshes.length > 0
    ? {
        height: maxY - minY,
        minY: modelMinY,
        boundsMin,
        boundsMax,
        boundingRadius,
        hasUvAnim: Boolean(m2.hasUvAnim),
        isWaterfall: Boolean(m2.isWaterfall),
        isPortal: Boolean(m2.isPortal),
        isBanner: Boolean(m2.isBanner),
        isFloatingCrystal: Boolean(m2.isFloatingCrystal),
        totalTriangles: totalTris,
        submeshes,
      }
    : null;
}

// ---------------------------------------------------------------------------
// 7. BLP2 Texture Decoder (Palette, DXT1, DXT3, DXT5, BGRA -> RGBA8)
// ---------------------------------------------------------------------------

function unpackRGB565(c) {
  const r = (c >> 11) & 31;
  const g = (c >> 5) & 63;
  const b = c & 31;
  return [(r << 3) | (r >> 2), (g << 2) | (g >> 4), (b << 3) | (b >> 2)];
}

function decodeDXTColorBlock(bytes, dv, off, colors, forceFourColor, dxt1Alpha) {
  const c0 = dv.getUint16(off, true);
  const c1 = dv.getUint16(off + 2, true);
  const [r0, g0, b0] = unpackRGB565(c0);
  const [r1, g1, b1] = unpackRGB565(c1);

  colors[0] = r0; colors[1] = g0; colors[2] = b0; colors[3] = 255;
  colors[4] = r1; colors[5] = g1; colors[6] = b1; colors[7] = 255;

  if (forceFourColor || c0 > c1) {
    colors[8] = Math.round((2 * r0 + r1) / 3);
    colors[9] = Math.round((2 * g0 + g1) / 3);
    colors[10] = Math.round((2 * b0 + b1) / 3);
    colors[11] = 255;
    colors[12] = Math.round((r0 + 2 * r1) / 3);
    colors[13] = Math.round((g0 + 2 * g1) / 3);
    colors[14] = Math.round((b0 + 2 * b1) / 3);
    colors[15] = 255;
  } else {
    colors[8] = (r0 + r1) >> 1;
    colors[9] = (g0 + g1) >> 1;
    colors[10] = (b0 + b1) >> 1;
    colors[11] = 255;
    colors[12] = 0;
    colors[13] = 0;
    colors[14] = 0;
    colors[15] = dxt1Alpha ? 0 : 255;
  }

  return dv.getUint32(off + 4, true);
}

export function decodeBLP2(input, { maxDim = 512 } = {}) {
  const bytes = toBytes(input);
  if (bytes.length < 148 || readAscii(bytes, 0, 4) !== 'BLP2') {
    throw new Error('Invalid BLP2 header');
  }
  const dv = makeView(bytes);
  if (dv.getUint32(4, true) !== 1) throw new Error('Unsupported BLP2 type');

  const colorEncoding = bytes[8];
  const alphaSize = bytes[9];
  const alphaEncoding = bytes[10];
  let width = dv.getUint32(12, true);
  let height = dv.getUint32(16, true);

  // Pick a mip level <= maxDim when available so browser memory stays lean & crisp
  let mipIdx = 0;
  while (mipIdx < 15 && Math.max(width, height) > maxDim) {
    const nextOff = dv.getUint32(20 + (mipIdx + 1) * 4, true);
    const nextSize = dv.getUint32(84 + (mipIdx + 1) * 4, true);
    if (nextOff === 0 || nextSize === 0 || nextOff + nextSize > bytes.length) break;
    mipIdx++;
    width = Math.max(1, width >> 1);
    height = Math.max(1, height >> 1);
  }

  const mipOff = dv.getUint32(20 + mipIdx * 4, true);
  const mipSize = dv.getUint32(84 + mipIdx * 4, true);
  if (width === 0 || height === 0 || mipOff === 0 || mipSize === 0 || mipOff + mipSize > bytes.length) {
    throw new Error('Invalid BLP2 mip dimensions');
  }

  const rgba = new Uint8Array(width * height * 4);

  if (colorEncoding === 1) {
    const palOff = 148;
    const pixelCount = width * height;
    const alphaOff = mipOff + pixelCount;
    for (let i = 0; i < pixelCount; i++) {
      const po = palOff + bytes[mipOff + i] * 4;
      const dst = i * 4;
      rgba[dst] = bytes[po + 2];
      rgba[dst + 1] = bytes[po + 1];
      rgba[dst + 2] = bytes[po];
      let a = 255;
      if (alphaSize === 8) a = bytes[alphaOff + i] ?? 255;
      else if (alphaSize === 4) {
        const b = bytes[alphaOff + (i >> 1)] ?? 255;
        const nib = (i & 1) ? (b >> 4) : (b & 0x0f);
        a = (nib << 4) | nib;
      } else if (alphaSize === 1) {
        const b = bytes[alphaOff + (i >> 3)] ?? 255;
        a = ((b >> (i & 7)) & 1) ? 255 : 0;
      }
      rgba[dst + 3] = a;
    }
  } else if (colorEncoding === 2) {
    const bxCount = Math.max(1, Math.ceil(width / 4));
    const byCount = Math.max(1, Math.ceil(height / 4));
    const colors = new Uint8Array(16);
    const alphas = new Uint8Array(8);
    const blockBytes = alphaEncoding === 0 ? 8 : 16;
    let ptr = mipOff;

    for (let by = 0; by < byCount; by++) {
      for (let bx = 0; bx < bxCount; bx++) {
        if (ptr + blockBytes > bytes.length) break;
        let colorBits;
        let alphaBlockOff = -1;
        if (alphaEncoding === 0) {
          colorBits = decodeDXTColorBlock(bytes, dv, ptr, colors, false, alphaSize > 0);
        } else if (alphaEncoding === 1) {
          alphaBlockOff = ptr;
          colorBits = decodeDXTColorBlock(bytes, dv, ptr + 8, colors, true, false);
        } else {
          const a0 = bytes[ptr];
          const a1 = bytes[ptr + 1];
          alphas[0] = a0;
          alphas[1] = a1;
          if (a0 > a1) {
            alphas[2] = Math.round((6 * a0 + a1) / 7);
            alphas[3] = Math.round((5 * a0 + 2 * a1) / 7);
            alphas[4] = Math.round((4 * a0 + 3 * a1) / 7);
            alphas[5] = Math.round((3 * a0 + 4 * a1) / 7);
            alphas[6] = Math.round((2 * a0 + 5 * a1) / 7);
            alphas[7] = Math.round((a0 + 6 * a1) / 7);
          } else {
            alphas[2] = Math.round((4 * a0 + a1) / 5);
            alphas[3] = Math.round((3 * a0 + 2 * a1) / 5);
            alphas[4] = Math.round((2 * a0 + 3 * a1) / 5);
            alphas[5] = Math.round((a0 + 4 * a1) / 5);
            alphas[6] = 0;
            alphas[7] = 255;
          }
          alphaBlockOff = ptr + 2;
          colorBits = decodeDXTColorBlock(bytes, dv, ptr + 8, colors, true, false);
        }

        let aLo = 0;
        let aHi = 0;
        if (alphaEncoding === 7) {
          aLo = bytes[alphaBlockOff] | (bytes[alphaBlockOff + 1] << 8) | (bytes[alphaBlockOff + 2] << 16);
          aHi = bytes[alphaBlockOff + 3] | (bytes[alphaBlockOff + 4] << 8) | (bytes[alphaBlockOff + 5] << 16);
        }

        for (let py = 0; py < 4; py++) {
          const y = by * 4 + py;
          if (y >= height) continue;
          for (let px = 0; px < 4; px++) {
            const x = bx * 4 + px;
            if (x >= width) continue;
            const pIdx = py * 4 + px;
            const cIdx = ((colorBits >>> (pIdx * 2)) & 0x3) * 4;
            const dst = (y * width + x) * 4;
            rgba[dst] = colors[cIdx];
            rgba[dst + 1] = colors[cIdx + 1];
            rgba[dst + 2] = colors[cIdx + 2];
            if (alphaEncoding === 0) {
              rgba[dst + 3] = colors[cIdx + 3];
            } else if (alphaEncoding === 1) {
              const bv = bytes[alphaBlockOff + (pIdx >> 1)];
              const nib = (pIdx & 1) ? (bv >> 4) : (bv & 0x0f);
              rgba[dst + 3] = (nib << 4) | nib;
            } else {
              const bitPos = pIdx * 3;
              const aIdx = bitPos < 24 ? ((aLo >>> bitPos) & 0x7) : ((aHi >>> (bitPos - 24)) & 0x7);
              rgba[dst + 3] = alphas[aIdx];
            }
          }
        }
        ptr += blockBytes;
      }
    }
  } else if (colorEncoding === 3) {
    const pixelCount = width * height;
    for (let i = 0; i < pixelCount; i++) {
      const src = mipOff + i * 4;
      const dst = i * 4;
      rgba[dst] = bytes[src + 2];
      rgba[dst + 1] = bytes[src + 1];
      rgba[dst + 2] = bytes[src];
      rgba[dst + 3] = bytes[src + 3];
    }
  } else {
    throw new Error(`Unsupported BLP2 encoding: ${colorEncoding}`);
  }

  return { width, height, rgba };
}

/**
 * Zero-CPU hardware S3TC/DXT extractor for BLP2 textures (`colorEncoding === 2`).
 * Returns `{ width, height, dxtFormat: 'dxt1'|'dxt1a'|'dxt3'|'dxt5', mipmaps: [{ data, width, height }], hasFullMipChain }`
 * or `null` if the BLP2 is paletted/raw/invalid so callers seamlessly fall back to `decodeBLP2`.
 * Cuts GPU VRAM by 4-8x and eliminates main-thread JS pixel decompression.
 */
export function extractBLP2Compressed(input, { maxDim = 512 } = {}) {
  const bytes = toBytes(input);
  if (bytes.length < 148) return null;
  if (bytes[0] !== 0x42 || bytes[1] !== 0x4c || bytes[2] !== 0x50 || bytes[3] !== 0x32) return null;

  const dv = makeView(bytes);
  const colorEncoding = bytes[8];
  if (colorEncoding !== 2) return null; // Only DXT1/DXT3/DXT5 can bypass CPU decode

  const alphaSize = bytes[9];
  const alphaEncoding = bytes[10];
  let dxtFormat = null;
  let blockBytes = 16;
  if (alphaEncoding === 0) {
    dxtFormat = alphaSize > 0 ? 'dxt1a' : 'dxt1';
    blockBytes = 8;
  } else if (alphaEncoding === 1) {
    dxtFormat = 'dxt3';
    blockBytes = 16;
  } else if (alphaEncoding === 7) {
    dxtFormat = 'dxt5';
    blockBytes = 16;
  } else {
    return null;
  }

  let width = dv.getUint32(12, true);
  let height = dv.getUint32(16, true);
  if (!width || !height) return null;

  // Power-of-two + multiple-of-4 guard for universal WebGL S3TC compatibility
  const isPow2 = n => n > 0 && (n & (n - 1)) === 0;
  if (!isPow2(width) || !isPow2(height)) return null;

  let startMip = 0;
  while (startMip < 15 && Math.max(width, height) > maxDim) {
    const nextOff = dv.getUint32(20 + (startMip + 1) * 4, true);
    const nextSize = dv.getUint32(84 + (startMip + 1) * 4, true);
    if (nextOff === 0 || nextSize === 0 || nextOff + nextSize > bytes.length) break;
    startMip++;
    width = Math.max(1, width >> 1);
    height = Math.max(1, height >> 1);
  }

  const topWidth = width;
  const topHeight = height;
  const mipmaps = [];
  let mw = topWidth;
  let mh = topHeight;

  for (let m = startMip; m < 16; m++) {
    const off = dv.getUint32(20 + m * 4, true);
    const size = dv.getUint32(84 + m * 4, true);
    const expected = Math.max(1, Math.ceil(mw / 4)) * Math.max(1, Math.ceil(mh / 4)) * blockBytes;
    if (off === 0 || size < expected || off + expected > bytes.length) break;
    // Slice to own tight ArrayBuffer so we don't pin the whole BLP file in JS heap!
    mipmaps.push({
      data: bytes.slice(off, off + expected),
      width: mw,
      height: mh,
    });
    if (mw === 1 && mh === 1) break;
    mw = Math.max(1, mw >> 1);
    mh = Math.max(1, mh >> 1);
  }

  if (mipmaps.length === 0) return null;
  const lastMip = mipmaps[mipmaps.length - 1];
  const hasFullMipChain = lastMip.width === 1 && lastMip.height === 1;

  return {
    width: topWidth,
    height: topHeight,
    dxtFormat,
    mipmaps,
    hasFullMipChain,
  };
}
