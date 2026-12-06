/**
 * Pure Node.js Blizzard CASC IFF Terrain Parser (WDT, ADT Root, _tex0.adt, _obj0.adt).
 *
 * Extracts authentic World of Warcraft terrain elevation (MCVT), water surfaces (MH2O/MCLQ),
 * vertex normals & colors (MCNR/MCCV), diffuse ground textures & alpha splat maps
 * (MDID/MTEX/MCLY/MCAL), and doodad/WMO placements (MDDF/MODF) directly from CASC buffers.
 */

import fs from 'node:fs';
import readline from 'node:readline';

// ---------------------------------------------------------------------------
// WoW World / Tile Coordinate Constants & Helpers
// ---------------------------------------------------------------------------

/** Size of one ADT tile in WoW yards (1600 / 3). */
export const TILE_SIZE = 533.3333333333334;
/** Size of one MCNK chunk in WoW yards (TILE_SIZE / 16). */
export const CHUNK_SIZE = TILE_SIZE / 16;
/** Size of one MCVT outer grid cell in WoW yards (CHUNK_SIZE / 8). */
export const UNIT_SIZE = CHUNK_SIZE / 8;
/** Half-extent of the 64x64 WoW map grid in WoW yards (32 * TILE_SIZE). */
export const MAP_HALF = 32 * TILE_SIZE;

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
  return {
    tx,
    ty,
    fx: txFloat - tx,
    fy: tyFloat - ty,
  };
}

/**
 * Convert ADT tile indices (tx, ty) to WoW world coordinates of the tile's
 * North-West corner (matching MCNK[0,0].posX / posY).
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

// ---------------------------------------------------------------------------
// IFF Chunk Scanner (Blizzard Little-Endian Reversed 4CC)
// ---------------------------------------------------------------------------

function readReversedFourCC(buf, offset) {
  return String.fromCharCode(
    buf[offset + 3],
    buf[offset + 2],
    buf[offset + 1],
    buf[offset],
  );
}

/**
 * Generator iterating top-level IFF chunks inside a Buffer slice.
 */
export function* iterateIFFChunks(buf, start = 0, end = buf.length) {
  let off = start;
  const limit = Math.min(end, buf.length);
  while (off + 8 <= limit) {
    const tag = readReversedFourCC(buf, off);
    const size = buf.readUInt32LE(off + 4);
    const dataOffset = off + 8;
    const nextOffset = Math.min(limit, dataOffset + size);
    yield { tag, size, offset: off, dataOffset, nextOffset };
    if (nextOffset <= off) break;
    off = nextOffset;
  }
}

// ---------------------------------------------------------------------------
// Community Listfile Lookup (Fallback when WDT lacks MAID or to locate WDTs)
// ---------------------------------------------------------------------------

const DEFAULT_LISTFILE = '/tmp/wow-casc-cache/community-listfile.csv';
const listfileMapCache = new Map();

/**
 * Scan community-listfile.csv for a map directory (`world/maps/<mapDir>/...`)
 * returning its WDT FileDataID and ADT FileDataIDs keyed by `"tx_ty"`.
 */
export async function findMapFilesInListfile(mapDir, listfilePath = DEFAULT_LISTFILE) {
  const key = `${listfilePath}::${mapDir.toLowerCase()}`;
  if (listfileMapCache.has(key)) return listfileMapCache.get(key);

  const result = {
    mapDir,
    wdtFid: null,
    tiles: new Map(), // "tx_ty" -> { tx, ty, rootADT, tex0ADT, obj0ADT }
  };
  if (!fs.existsSync(listfilePath)) return result;

  const dirLower = mapDir.toLowerCase();
  const prefix = `world/maps/${dirLower}/${dirLower}`;
  const wdtTarget = `${prefix}.wdt`;
  const adtRe = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}_(\\d+)_(\\d+)(?:_(tex0|obj0|obj1|tex1))?\\.adt$`);

  const rl = readline.createInterface({
    input: fs.createReadStream(listfilePath, { encoding: 'utf8', highWaterMark: 256 * 1024 }),
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    const semi = line.indexOf(';');
    if (semi < 1) continue;
    const rawPath = line.slice(semi + 1).trim().toLowerCase();
    if (!rawPath.startsWith(prefix)) continue;

    const fid = Number(line.slice(0, semi));
    if (!Number.isFinite(fid) || fid <= 0) continue;

    if (rawPath === wdtTarget) {
      result.wdtFid = fid;
      continue;
    }

    const m = adtRe.exec(rawPath);
    if (!m) continue;
    const tx = Number(m[1]);
    const ty = Number(m[2]);
    const suffix = m[3] || 'root';
    const tileKey = `${tx}_${ty}`;
    let entry = result.tiles.get(tileKey);
    if (!entry) {
      entry = { tx, ty, rootADT: 0, tex0ADT: 0, obj0ADT: 0 };
      result.tiles.set(tileKey, entry);
    }
    if (suffix === 'root') entry.rootADT = fid;
    else if (suffix === 'tex0') entry.tex0ADT = fid;
    else if (suffix === 'obj0') entry.obj0ADT = fid;
  }

  listfileMapCache.set(key, result);
  return result;
}

/**
 * Resolve a set of lowercase file paths to FileDataIDs via community-listfile.csv.
 */
export async function lookupPathsInListfile(paths, listfilePath = DEFAULT_LISTFILE) {
  const out = new Map();
  if (!paths || paths.length === 0 || !fs.existsSync(listfilePath)) return out;
  const targets = new Set(paths.map((p) => p.replace(/\\/g, '/').toLowerCase()));

  const rl = readline.createInterface({
    input: fs.createReadStream(listfilePath, { encoding: 'utf8', highWaterMark: 256 * 1024 }),
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    const semi = line.indexOf(';');
    if (semi < 1) continue;
    const rawPath = line.slice(semi + 1).trim().toLowerCase();
    if (!targets.has(rawPath)) continue;
    const fid = Number(line.slice(0, semi));
    if (Number.isFinite(fid) && fid > 0) {
      out.set(rawPath, fid);
      if (out.size === targets.size) {
        rl.close();
        break;
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// WDT Parser (MVER, MPHD, MAIN, MAID)
// ---------------------------------------------------------------------------

/**
 * Parse a Blizzard WDT buffer.
 * Supports MAIN (64x64 tile existence flags) and modern MAID (64x64 FileDataID table).
 */
export function parseWDT(buf) {
  if (!buf || buf.length < 16) {
    throw new Error('WDT buffer too small');
  }

  let version = 18;
  let mphdFlags = 0;
  let mainOff = -1;
  let maidOff = -1;

  for (const c of iterateIFFChunks(buf)) {
    if (c.tag === 'MVER' && c.size >= 4) {
      version = buf.readUInt32LE(c.dataOffset);
    } else if (c.tag === 'MPHD' && c.size >= 4) {
      mphdFlags = buf.readUInt32LE(c.dataOffset);
    } else if (c.tag === 'MAIN' && c.size >= 64 * 64 * 8) {
      mainOff = c.dataOffset;
    } else if (c.tag === 'MAID' && c.size >= 64 * 64 * 32) {
      maidOff = c.dataOffset;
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
        mainFlags = buf.readUInt32LE(mainOff + idx * 8);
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
        rootADT = buf.readUInt32LE(base);
        obj0ADT = buf.readUInt32LE(base + 4);
        obj1ADT = buf.readUInt32LE(base + 8);
        tex0ADT = buf.readUInt32LE(base + 12);
        lodADT = buf.readUInt32LE(base + 16);
        mapTexture = buf.readUInt32LE(base + 20);
        mapTextureN = buf.readUInt32LE(base + 24);
        minimapTexture = buf.readUInt32LE(base + 28);
        if (rootADT > 0) exists = true;
      }

      if (!exists) continue;

      const entry = {
        tx,
        ty,
        flags: mainFlags,
        rootADT,
        obj0ADT,
        obj1ADT,
        tex0ADT,
        lodADT,
        mapTexture,
        mapTextureN,
        minimapTexture,
      };
      tiles.set(`${tx}_${ty}`, entry);
      tileList.push(entry);

      if (tx < minX) minX = tx;
      if (tx > maxX) maxX = tx;
      if (ty < minY) minY = ty;
      if (ty > maxY) maxY = ty;
    }
  }

  return {
    version,
    mphdFlags,
    hasBigAlpha,
    hasMaid,
    tiles,
    tileList,
    bounds: tileList.length > 0
      ? { minX, maxX, minY, maxY }
      : { minX: 0, maxX: 0, minY: 0, maxY: 0 },
  };
}

/**
 * Resolve all available tiles for a map directory using its WDT (preferred, instant via MAID)
 * with automatic fallback to community-listfile.csv if WDT lacks MAID or wdtFid is unknown.
 */
export async function resolveMapTiles(mapDir, { wdtFid = null, fetchCASC, listfilePath = DEFAULT_LISTFILE } = {}) {
  let resolvedWdtFid = wdtFid;
  let listfileInfo = null;

  if (!resolvedWdtFid) {
    listfileInfo = await findMapFilesInListfile(mapDir, listfilePath);
    resolvedWdtFid = listfileInfo.wdtFid;
  }

  let wdt = null;
  if (resolvedWdtFid && fetchCASC) {
    const wdtBuf = await fetchCASC(resolvedWdtFid);
    if (wdtBuf && wdtBuf.length >= 16) {
      wdt = parseWDT(wdtBuf);
    }
  }

  if (wdt && wdt.hasMaid && wdt.tileList.length > 0) {
    return { wdtFid: resolvedWdtFid, ...wdt };
  }

  // Fallback / augment from listfile if WDT missing or lacks MAID
  if (!listfileInfo) {
    listfileInfo = await findMapFilesInListfile(mapDir, listfilePath);
  }

  const tiles = new Map();
  const tileList = [];
  let minX = 64;
  let maxX = -1;
  let minY = 64;
  let maxY = -1;

  for (const [key, lfTile] of listfileInfo.tiles.entries()) {
    const wdtTile = wdt?.tiles.get(key);
    const entry = {
      tx: lfTile.tx,
      ty: lfTile.ty,
      flags: wdtTile?.flags || 1,
      rootADT: wdtTile?.rootADT || lfTile.rootADT,
      obj0ADT: wdtTile?.obj0ADT || lfTile.obj0ADT,
      obj1ADT: wdtTile?.obj1ADT || 0,
      tex0ADT: wdtTile?.tex0ADT || lfTile.tex0ADT,
      lodADT: wdtTile?.lodADT || 0,
      mapTexture: wdtTile?.mapTexture || 0,
      mapTextureN: wdtTile?.mapTextureN || 0,
      minimapTexture: wdtTile?.minimapTexture || 0,
    };
    if (!entry.rootADT) continue;
    tiles.set(key, entry);
    tileList.push(entry);
    if (entry.tx < minX) minX = entry.tx;
    if (entry.tx > maxX) maxX = entry.tx;
    if (entry.ty < minY) minY = entry.ty;
    if (entry.ty > maxY) maxY = entry.ty;
  }

  return {
    wdtFid: resolvedWdtFid,
    version: wdt?.version || 18,
    mphdFlags: wdt?.mphdFlags || 0,
    hasBigAlpha: wdt ? wdt.hasBigAlpha : true,
    hasMaid: Boolean(wdt?.hasMaid),
    tiles,
    tileList,
    bounds: tileList.length > 0
      ? { minX, maxX, minY, maxY }
      : { minX: 0, maxX: 0, minY: 0, maxY: 0 },
  };
}

// ---------------------------------------------------------------------------
// MH2O Water Chunk Parser (WotLK+ Liquid Data)
// ---------------------------------------------------------------------------

function parseMH2O(buf, chunkStart, chunkSize) {
  const result = new Array(256).fill(null);
  if (chunkSize < 256 * 12) return result;

  const chunkEnd = Math.min(buf.length, chunkStart + chunkSize);

  for (let i = 0; i < 256; i++) {
    const hdrOff = chunkStart + i * 12;
    const offsetInstances = buf.readUInt32LE(hdrOff);
    const layerCount = buf.readUInt32LE(hdrOff + 4);
    if (layerCount === 0 || offsetInstances === 0) continue;

    const layers = [];
    for (let l = 0; l < Math.min(layerCount, 8); l++) {
      const instOff = chunkStart + offsetInstances + l * 24;
      if (instOff + 24 > chunkEnd) break;

      const liquidType = buf.readUInt16LE(instOff);
      const liquidObjectOrLVF = buf.readUInt16LE(instOff + 2);
      const minHeightLevel = buf.readFloatLE(instOff + 4);
      const maxHeightLevel = buf.readFloatLE(instOff + 8);
      const xOffset = buf[instOff + 12];
      const yOffset = buf[instOff + 13];
      const width = buf[instOff + 14];
      const height = buf[instOff + 15];
      const offsetExistsBitmap = buf.readUInt32LE(instOff + 16);

      if (!Number.isFinite(minHeightLevel) || !Number.isFinite(maxHeightLevel)) continue;
      if (width === 0 || height === 0 || xOffset > 8 || yOffset > 8) continue;

      let existsBitmap = null;
      if (offsetExistsBitmap > 0) {
        const bmBytes = Math.ceil((width * height) / 8);
        const bmStart = chunkStart + offsetExistsBitmap;
        if (bmStart + bmBytes <= chunkEnd) {
          existsBitmap = buf.subarray(bmStart, bmStart + bmBytes);
        }
      }

      layers.push({
        liquidType,
        liquidObjectOrLVF,
        minHeight: minHeightLevel,
        maxHeight: maxHeightLevel,
        avgHeight: 0.5 * (minHeightLevel + maxHeightLevel),
        xOffset,
        yOffset,
        width: Math.min(width, 8 - xOffset),
        height: Math.min(height, 8 - yOffset),
        existsBitmap,
      });
    }

    if (layers.length > 0) {
      result[i] = layers;
    }
  }

  return result;
}

// ---------------------------------------------------------------------------
// ADT Root Terrain Parser (MCNK + MCVT + MCNR + MCCV + MH2O/MCLQ)
// ---------------------------------------------------------------------------

/**
 * Parse a root ADT buffer into 256 MCNK chunks plus a stitched 129x129 outer
 * elevation grid (WoW yards), 129x129 water mask, and 129x129 water height grid.
 */
export function parseADTRoot(buf) {
  if (!buf || buf.length < 32) {
    throw new Error('ADT buffer too small');
  }

  let version = 18;
  let mh2o = null;
  const chunks = new Array(256).fill(null);
  let mcnkSeq = 0;

  for (const c of iterateIFFChunks(buf)) {
    if (c.tag === 'MVER' && c.size >= 4) {
      version = buf.readUInt32LE(c.dataOffset);
    } else if (c.tag === 'MH2O') {
      mh2o = parseMH2O(buf, c.dataOffset, c.size);
    } else if (c.tag === 'MCNK' && c.size >= 128) {
      const p = c.dataOffset;
      const flags = buf.readUInt32LE(p);
      const indexX = buf.readUInt32LE(p + 4);
      const indexY = buf.readUInt32LE(p + 8);
      const nLayers = buf.readUInt32LE(p + 12);
      const nDoodadRefs = buf.readUInt32LE(p + 16);
      const areaId = buf.readUInt32LE(p + 56);
      const holesLowRes = buf.readUInt16LE(p + 60);
      const hasHighResHoles = (flags & 0x10000) !== 0;
      const holesHighResLo = hasHighResHoles ? buf.readUInt32LE(p + 20) : 0;
      const holesHighResHi = hasHighResHoles ? buf.readUInt32LE(p + 24) : 0;
      const posX = buf.readFloatLE(p + 104);
      const posY = buf.readFloatLE(p + 108);
      const posZ = buf.readFloatLE(p + 112);

      const ix = indexX < 16 ? indexX : (mcnkSeq % 16);
      const iy = indexY < 16 ? indexY : Math.floor(mcnkSeq / 16);
      const slot = iy * 16 + ix;

      let mcvt = null;
      let outer9x9 = null;
      let inner8x8 = null;
      let normals = null;
      let vertexColors = null;
      let mclqWaterHeight = null;

      for (const sub of iterateIFFChunks(buf, p + 128, c.nextOffset)) {
        if (sub.tag === 'MCVT' && sub.size >= 145 * 4) {
          mcvt = new Float32Array(145);
          outer9x9 = new Float32Array(81);
          inner8x8 = new Float32Array(64);
          let oi = 0;
          let ii = 0;
          let vi = 0;
          for (let row = 0; row < 17; row++) {
            const count = (row & 1) === 0 ? 9 : 8;
            for (let col = 0; col < count; col++) {
              const h = posZ + buf.readFloatLE(sub.dataOffset + vi * 4);
              mcvt[vi] = h;
              if ((row & 1) === 0) outer9x9[oi++] = h;
              else inner8x8[ii++] = h;
              vi++;
            }
          }
        } else if (sub.tag === 'MCNR' && sub.size >= 145 * 3) {
          normals = new Int8Array(145 * 3);
          for (let k = 0; k < 145 * 3; k++) {
            normals[k] = buf.readInt8(sub.dataOffset + k);
          }
        } else if (sub.tag === 'MCCV' && sub.size >= 145 * 4) {
          vertexColors = new Uint8Array(buf.subarray(sub.dataOffset, sub.dataOffset + 145 * 4));
        } else if (sub.tag === 'MCLQ' && sub.size >= 8) {
          const minH = buf.readFloatLE(sub.dataOffset);
          const maxH = buf.readFloatLE(sub.dataOffset + 4);
          if (Number.isFinite(minH) && Number.isFinite(maxH) && Math.abs(maxH) < 50000) {
            mclqWaterHeight = 0.5 * (minH + maxH);
          }
        }
      }

      const waterLayers = mh2o ? mh2o[slot] : null;
      const hasWater = Boolean((waterLayers && waterLayers.length > 0) || mclqWaterHeight !== null);

      chunks[slot] = {
        indexX: ix,
        indexY: iy,
        flags,
        nLayers,
        nDoodadRefs,
        areaId,
        holesLowRes,
        hasHighResHoles,
        holesHighResLo,
        holesHighResHi,
        posX,
        posY,
        posZ,
        mcvt,
        outer9x9,
        inner8x8,
        normals,
        vertexColors,
        waterLayers,
        mclqWaterHeight,
        hasWater,
      };
      mcnkSeq++;
    }
  }

  // Stitch into a clean 129x129 outer elevation grid (North->South = row, West->East = col)
  const heightGrid129 = new Float32Array(129 * 129);
  heightGrid129.fill(NaN);
  const waterGrid129 = new Uint8Array(129 * 129);
  const waterHeightGrid129 = new Float32Array(129 * 129);
  waterHeightGrid129.fill(-99999);
  const holesGrid128 = new Uint8Array(128 * 128);
  let hasHoles = false;

  let minZ = Infinity;
  let maxZ = -Infinity;
  let validChunks = 0;
  let waterChunks = 0;

  for (let cy = 0; cy < 16; cy++) {
    for (let cx = 0; cx < 16; cx++) {
      const ch = chunks[cy * 16 + cx];
      if (!ch || !ch.outer9x9) continue;
      validChunks++;

      for (let vy = 0; vy < 9; vy++) {
        const gy = cy * 8 + vy;
        for (let vx = 0; vx < 9; vx++) {
          const gx = cx * 8 + vx;
          const h = ch.outer9x9[vy * 9 + vx];
          if (!Number.isFinite(h)) continue;
          heightGrid129[gy * 129 + gx] = h;
          if (h < minZ) minZ = h;
          if (h > maxZ) maxZ = h;
        }
      }

      // Mark terrain holes (cave entrances, Ironforge gate, tunnels, basements)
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

      // Mark water presence from MH2O (or legacy MCLQ)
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
    waterGrid129,
    waterHeightGrid129,
    holesGrid128,
    hasHoles,
    validChunks,
    waterChunks,
    hasWater: waterChunks > 0,
    minZ: Number.isFinite(minZ) ? minZ : 0,
    maxZ: Number.isFinite(maxZ) ? maxZ : 0,
  };
}

/**
 * Bilinearly sample terrain elevation (WoW yards) at fractional tile coordinates (fx, fy in [0, 1]).
 */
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
// ADT Texture Parser (_tex0.adt: MDID, MHID, MTEX, MCLY, MCAL)
// ---------------------------------------------------------------------------

function decodeMCALAlpha(buf, start, end, layerFlags, hasBigAlpha) {
  const out = new Uint8Array(64 * 64);
  if (start >= end || start < 0 || start >= buf.length) return out;
  const avail = Math.min(buf.length, end) - start;

  // Mode 1: RLE compressed (MCLY flag 0x200)
  if ((layerFlags & 0x200) !== 0) {
    let src = start;
    let dst = 0;
    const srcLimit = Math.min(buf.length, end);
    while (dst < 4096 && src < srcLimit) {
      const ctrl = buf[src++];
      const fill = (ctrl & 0x80) !== 0;
      const count = ctrl & 0x7f;
      if (count === 0) continue;
      if (fill) {
        if (src >= srcLimit) break;
        const val = buf[src++];
        const n = Math.min(count, 4096 - dst);
        out.fill(val, dst, dst + n);
        dst += n;
      } else {
        const n = Math.min(count, 4096 - dst, srcLimit - src);
        for (let k = 0; k < n; k++) out[dst++] = buf[src++];
      }
    }
    return out;
  }

  // Mode 2: Uncompressed 8-bit 64x64 big alpha (4096 bytes)
  if ((hasBigAlpha && avail >= 4096) || avail >= 4096) {
    out.set(buf.subarray(start, start + 4096));
    return out;
  }

  // Mode 3: Uncompressed 4-bit packed alpha (2048 bytes)
  if (avail >= 2048) {
    for (let i = 0; i < 2048; i++) {
      const b = buf[start + i];
      out[i * 2] = (b & 0x0f) * 17;
      out[i * 2 + 1] = ((b >> 4) & 0x0f) * 17;
    }
    return out;
  }

  return out;
}

/**
 * Parse a `_tex0.adt` buffer for diffuse texture FileDataIDs (MDID) / legacy paths (MTEX)
 * and per-chunk MCLY layers + decoded 64x64 MCAL alpha blend maps.
 */
export function parseADTTex0(buf, { hasBigAlpha = true } = {}) {
  if (!buf || buf.length < 16) {
    throw new Error('tex0 ADT buffer too small');
  }

  const mdid = [];
  const mhid = [];
  const mtex = [];
  const chunks = [];

  for (const c of iterateIFFChunks(buf)) {
    if (c.tag === 'MDID') {
      for (let i = 0; i + 4 <= c.size; i += 4) {
        mdid.push(buf.readUInt32LE(c.dataOffset + i));
      }
    } else if (c.tag === 'MHID') {
      for (let i = 0; i + 4 <= c.size; i += 4) {
        mhid.push(buf.readUInt32LE(c.dataOffset + i));
      }
    } else if (c.tag === 'MTEX') {
      const raw = buf.subarray(c.dataOffset, c.nextOffset).toString('utf8');
      for (const s of raw.split('\0')) {
        if (s) mtex.push(s.replace(/\\/g, '/').toLowerCase());
      }
    } else if (c.tag === 'MCNK') {
      const rawLayers = [];
      let mcalStart = -1;
      let mcalEnd = -1;

      for (const sub of iterateIFFChunks(buf, c.dataOffset, c.nextOffset)) {
        if (sub.tag === 'MCLY') {
          for (let i = 0; i + 16 <= sub.size; i += 16) {
            rawLayers.push({
              textureId: buf.readUInt32LE(sub.dataOffset + i),
              flags: buf.readUInt32LE(sub.dataOffset + i + 4),
              offsetInMCAL: buf.readUInt32LE(sub.dataOffset + i + 8),
              effectId: buf.readUInt32LE(sub.dataOffset + i + 12),
            });
          }
        } else if (sub.tag === 'MCAL') {
          mcalStart = sub.dataOffset;
          mcalEnd = sub.nextOffset;
        }
      }

      const layers = rawLayers.map((layer, idx) => {
        let alpha64 = null;
        if (idx > 0 && (layer.flags & 0x100) !== 0 && mcalStart >= 0) {
          const nextLayer = rawLayers[idx + 1];
          const aStart = mcalStart + layer.offsetInMCAL;
          const aEnd = nextLayer ? (mcalStart + nextLayer.offsetInMCAL) : mcalEnd;
          alpha64 = decodeMCALAlpha(buf, aStart, Math.min(mcalEnd, Math.max(aStart, aEnd)), layer.flags, hasBigAlpha);
        }
        return {
          ...layer,
          diffuseFid: mdid[layer.textureId] || 0,
          texturePath: mtex[layer.textureId] || null,
          alpha64,
        };
      });

      chunks.push({ index: chunks.length, layers });
    }
  }

  return { mdid, mhid, mtex, chunks };
}

// ---------------------------------------------------------------------------
// ADT Object Parser (_obj0.adt: MDDF doodads + MODF WMOs)
// ---------------------------------------------------------------------------

function parseNullTerminatedList(buf, start, end) {
  const names = new Map();
  let cur = start;
  while (cur < end) {
    let nul = buf.indexOf(0, cur);
    if (nul < 0 || nul >= end) nul = end;
    if (nul > cur) {
      names.set(cur - start, buf.subarray(cur, nul).toString('utf8').replace(/\\/g, '/'));
    }
    cur = nul + 1;
  }
  return names;
}

/**
 * Parse an `_obj0.adt` buffer for M2 doodad placements (MDDF) and WMO building
 * placements (MODF), converting Blizzard placement coordinates into WoW world coords.
 */
export function parseADTObj0(buf) {
  if (!buf || buf.length < 16) {
    throw new Error('obj0 ADT buffer too small');
  }

  let mmdxMap = new Map();
  let mmid = [];
  let mwmoMap = new Map();
  let mwid = [];
  const doodads = [];
  const wmos = [];

  for (const c of iterateIFFChunks(buf)) {
    if (c.tag === 'MMDX') {
      mmdxMap = parseNullTerminatedList(buf, c.dataOffset, c.nextOffset);
    } else if (c.tag === 'MMID') {
      for (let i = 0; i + 4 <= c.size; i += 4) mmid.push(buf.readUInt32LE(c.dataOffset + i));
    } else if (c.tag === 'MWMO') {
      mwmoMap = parseNullTerminatedList(buf, c.dataOffset, c.nextOffset);
    } else if (c.tag === 'MWID') {
      for (let i = 0; i + 4 <= c.size; i += 4) mwid.push(buf.readUInt32LE(c.dataOffset + i));
    } else if (c.tag === 'MDDF') {
      for (let i = 0; i + 36 <= c.size; i += 36) {
        const p = c.dataOffset + i;
        const nameId = buf.readUInt32LE(p);
        const uniqueId = buf.readUInt32LE(p + 4);
        const rawX = buf.readFloatLE(p + 8);
        const rawY = buf.readFloatLE(p + 12);
        const rawZ = buf.readFloatLE(p + 16);
        const rotX = buf.readFloatLE(p + 20);
        const rotY = buf.readFloatLE(p + 24);
        const rotZ = buf.readFloatLE(p + 28);
        const scale = buf.readUInt16LE(p + 32) / 1024;
        const flags = buf.readUInt16LE(p + 34);
        const isFileDataId = (flags & 0x40) !== 0;

        doodads.push({
          nameId,
          fileDataId: isFileDataId ? nameId : 0,
          name: !isFileDataId && mmid[nameId] !== undefined ? (mmdxMap.get(mmid[nameId]) || null) : null,
          uniqueId,
          worldX: MAP_HALF - rawZ,
          worldY: MAP_HALF - rawX,
          worldZ: rawY,
          rot: [rotX, rotY, rotZ],
          scale,
          flags,
          isFileDataId,
        });
      }
    } else if (c.tag === 'MODF') {
      for (let i = 0; i + 64 <= c.size; i += 64) {
        const p = c.dataOffset + i;
        const nameId = buf.readUInt32LE(p);
        const uniqueId = buf.readUInt32LE(p + 4);
        const rawX = buf.readFloatLE(p + 8);
        const rawY = buf.readFloatLE(p + 12);
        const rawZ = buf.readFloatLE(p + 16);
        const rotX = buf.readFloatLE(p + 20);
        const rotY = buf.readFloatLE(p + 24);
        const rotZ = buf.readFloatLE(p + 28);
        const bMinX = buf.readFloatLE(p + 32);
        const bMinY = buf.readFloatLE(p + 36);
        const bMinZ = buf.readFloatLE(p + 40);
        const bMaxX = buf.readFloatLE(p + 44);
        const bMaxY = buf.readFloatLE(p + 48);
        const bMaxZ = buf.readFloatLE(p + 52);
        const flags = buf.readUInt16LE(p + 56);
        const doodadSet = buf.readUInt16LE(p + 58);
        const nameSet = buf.readUInt16LE(p + 60);
        const rawScale = buf.readUInt16LE(p + 62);
        const scale = rawScale > 0 ? rawScale / 1024 : 1;
        const isFileDataId = (flags & 0x8) !== 0;

        const wMinX = MAP_HALF - bMaxZ;
        const wMaxX = MAP_HALF - bMinZ;
        const wMinY = MAP_HALF - bMaxX;
        const wMaxY = MAP_HALF - bMinX;

        wmos.push({
          nameId,
          fileDataId: isFileDataId ? nameId : 0,
          name: !isFileDataId && mwid[nameId] !== undefined ? (mwmoMap.get(mwid[nameId]) || null) : null,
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
          nameSet,
          isFileDataId,
        });
      }
    }
  }

  return { doodads, wmos };
}
