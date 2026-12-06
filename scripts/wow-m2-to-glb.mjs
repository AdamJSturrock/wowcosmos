import sharp from 'sharp';

/**
 * Pure-JS World of Warcraft M2 (+ SKIN + BLP2 + AFM2/ANIM) -> glTF 2.0 (.glb) converter.
 *
 * Coordinate conversion (proper right-handed cyclic permutation, det = +1):
 *   WoW (+X forward, +Y left, +Z up) -> glTF (+X left, +Y up, +Z forward toward viewer)
 *   x_gltf = y_wow
 *   y_gltf = z_wow
 *   z_gltf = x_wow
 *   Quaternion: (qx, qy, qz, qw) -> (qy, qz, qx, qw)
 *   Triangle winding: preserved (CCW).
 */

// ---------------------------------------------------------------------------
// BLP2 Decoder (Palettized, DXT1/BC1, DXT3/BC2, DXT5/BC3, Uncompressed BGRA)
// ---------------------------------------------------------------------------

function unpackRGB565(c) {
  const r = ((c >> 11) & 0x1f) * 255 / 31;
  const g = ((c >> 5) & 0x3f) * 255 / 63;
  const b = (c & 0x1f) * 255 / 31;
  return [Math.round(r), Math.round(g), Math.round(b)];
}

function decodeDXTColorBlock(buf, off, outColors, force4Color, hasAlpha) {
  const c0 = buf.readUInt16LE(off);
  const c1 = buf.readUInt16LE(off + 2);
  const [r0, g0, b0] = unpackRGB565(c0);
  const [r1, g1, b1] = unpackRGB565(c1);

  outColors[0] = r0; outColors[1] = g0; outColors[2] = b0; outColors[3] = 255;
  outColors[4] = r1; outColors[5] = g1; outColors[6] = b1; outColors[7] = 255;

  if (force4Color || c0 > c1) {
    outColors[8] = Math.round((2 * r0 + r1) / 3);
    outColors[9] = Math.round((2 * g0 + g1) / 3);
    outColors[10] = Math.round((2 * b0 + b1) / 3);
    outColors[11] = 255;

    outColors[12] = Math.round((r0 + 2 * r1) / 3);
    outColors[13] = Math.round((g0 + 2 * g1) / 3);
    outColors[14] = Math.round((b0 + 2 * b1) / 3);
    outColors[15] = 255;
  } else {
    outColors[8] = Math.round((r0 + r1) / 2);
    outColors[9] = Math.round((g0 + g1) / 2);
    outColors[10] = Math.round((b0 + b1) / 2);
    outColors[11] = 255;

    outColors[12] = 0;
    outColors[13] = 0;
    outColors[14] = 0;
    outColors[15] = hasAlpha ? 0 : 255;
  }

  return buf.readUInt32LE(off + 4);
}

export function decodeBLP2(buf) {
  if (!buf || buf.length < 148) {
    throw new Error('BLP2 buffer too small');
  }
  const magic = buf.toString('ascii', 0, 4);
  if (magic !== 'BLP2') {
    throw new Error(`Invalid BLP magic: ${magic}`);
  }
  const type = buf.readUInt32LE(4);
  if (type !== 1) {
    throw new Error(`Unsupported BLP2 type: ${type}`);
  }
  const colorEncoding = buf.readUInt8(8); // 1=palette, 2=DXTC, 3=uncompressed BGRA
  const alphaSize = buf.readUInt8(9);     // 0, 1, 4, 8
  const alphaEncoding = buf.readUInt8(10); // 0=DXT1, 1=DXT3, 7=DXT5
  const width = buf.readUInt32LE(12);
  const height = buf.readUInt32LE(16);
  const mip0Off = buf.readUInt32LE(20);
  const mip0Size = buf.readUInt32LE(84);

  if (width === 0 || height === 0 || mip0Off + mip0Size > buf.length) {
    throw new Error(`Invalid BLP2 dimensions/mip0 (${width}x${height}, off=${mip0Off}, sz=${mip0Size})`);
  }

  const rgba = new Uint8Array(width * height * 4);

  if (colorEncoding === 1) {
    // Palettized: 256 BGRA entries at offset 148
    const palOff = 148;
    const pixelCount = width * height;
    const alphaOff = mip0Off + pixelCount;
    for (let i = 0; i < pixelCount; i++) {
      const idx = buf[mip0Off + i];
      const po = palOff + idx * 4;
      const dst = i * 4;
      rgba[dst] = buf[po + 2];
      rgba[dst + 1] = buf[po + 1];
      rgba[dst + 2] = buf[po];
      let a = 255;
      if (alphaSize === 8) {
        a = buf[alphaOff + i] ?? 255;
      } else if (alphaSize === 4) {
        const byteVal = buf[alphaOff + (i >> 1)] ?? 255;
        const nib = (i & 1) ? (byteVal >> 4) : (byteVal & 0x0f);
        a = (nib << 4) | nib;
      } else if (alphaSize === 1) {
        const byteVal = buf[alphaOff + (i >> 3)] ?? 255;
        a = ((byteVal >> (i & 7)) & 1) ? 255 : 0;
      }
      rgba[dst + 3] = a;
    }
  } else if (colorEncoding === 2) {
    // DXTC (BC1 / BC2 / BC3)
    const bxCount = Math.max(1, Math.ceil(width / 4));
    const byCount = Math.max(1, Math.ceil(height / 4));
    const colors = new Uint8Array(16);
    const alphas = new Uint8Array(8);
    const blockBytes = alphaEncoding === 0 ? 8 : 16;

    let ptr = mip0Off;
    for (let by = 0; by < byCount; by++) {
      for (let bx = 0; bx < bxCount; bx++) {
        if (ptr + blockBytes > buf.length) break;

        let colorBits;
        let alphaBlockOff = -1;
        if (alphaEncoding === 0) {
          // DXT1
          colorBits = decodeDXTColorBlock(buf, ptr, colors, false, alphaSize > 0);
        } else if (alphaEncoding === 1) {
          // DXT3
          alphaBlockOff = ptr;
          colorBits = decodeDXTColorBlock(buf, ptr + 8, colors, true, false);
        } else {
          // DXT5 (alphaEncoding === 7)
          const a0 = buf[ptr];
          const a1 = buf[ptr + 1];
          alphas[0] = a0;
          alphas[1] = a1;
          if (a0 > a1) {
            alphas[2] = Math.round((6 * a0 + 1 * a1) / 7);
            alphas[3] = Math.round((5 * a0 + 2 * a1) / 7);
            alphas[4] = Math.round((4 * a0 + 3 * a1) / 7);
            alphas[5] = Math.round((3 * a0 + 4 * a1) / 7);
            alphas[6] = Math.round((2 * a0 + 5 * a1) / 7);
            alphas[7] = Math.round((1 * a0 + 6 * a1) / 7);
          } else {
            alphas[2] = Math.round((4 * a0 + 1 * a1) / 5);
            alphas[3] = Math.round((3 * a0 + 2 * a1) / 5);
            alphas[4] = Math.round((2 * a0 + 3 * a1) / 5);
            alphas[5] = Math.round((1 * a0 + 4 * a1) / 5);
            alphas[6] = 0;
            alphas[7] = 255;
          }
          alphaBlockOff = ptr + 2;
          colorBits = decodeDXTColorBlock(buf, ptr + 8, colors, true, false);
        }

        // Read 48-bit alpha lookup for DXT5
        let aLo = 0;
        let aHi = 0;
        if (alphaEncoding === 7) {
          aLo = buf[alphaBlockOff] | (buf[alphaBlockOff + 1] << 8) | (buf[alphaBlockOff + 2] << 16);
          aHi = buf[alphaBlockOff + 3] | (buf[alphaBlockOff + 4] << 8) | (buf[alphaBlockOff + 5] << 16);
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
              const byteVal = buf[alphaBlockOff + (pIdx >> 1)];
              const nib = (pIdx & 1) ? (byteVal >> 4) : (byteVal & 0x0f);
              rgba[dst + 3] = (nib << 4) | nib;
            } else {
              const bitPos = pIdx * 3;
              const aIdx = bitPos < 24
                ? ((aLo >>> bitPos) & 0x7)
                : ((aHi >>> (bitPos - 24)) & 0x7);
              rgba[dst + 3] = alphas[aIdx];
            }
          }
        }
        ptr += blockBytes;
      }
    }
  } else if (colorEncoding === 3) {
    // Uncompressed BGRA
    const pixelCount = width * height;
    for (let i = 0; i < pixelCount; i++) {
      const src = mip0Off + i * 4;
      const dst = i * 4;
      rgba[dst] = buf[src + 2];
      rgba[dst + 1] = buf[src + 1];
      rgba[dst + 2] = buf[src];
      rgba[dst + 3] = buf[src + 3];
    }
  } else {
    throw new Error(`Unsupported BLP2 colorEncoding: ${colorEncoding}`);
  }

  return { width, height, rgba };
}

async function encodeBlpToWebp(blpBuf, maxDim = 1024, quality = 86) {
  const { width, height, rgba } = decodeBLP2(blpBuf);
  let transparentPixels = 0;
  const totalPixels = width * height;
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] < 245) transparentPixels++;
  }
  const hasTransparency = totalPixels > 0 && (transparentPixels / totalPixels) > 0.005;

  let pipeline = sharp(Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength), {
    raw: { width, height, channels: 4 },
  });
  if (width > maxDim || height > maxDim) {
    pipeline = pipeline.resize({
      width: maxDim,
      height: maxDim,
      fit: 'inside',
      withoutEnlargement: true,
    });
  }
  const webpBuf = await pipeline.webp({ quality, alphaQuality: 92, effort: 4 }).toBuffer();
  return {
    buffer: webpBuf,
    width: Math.min(width, maxDim),
    height: Math.min(height, maxDim),
    hasTransparency,
  };
}

// ---------------------------------------------------------------------------
// WoW M2 / SKIN / ANIM Binary Parsers
// ---------------------------------------------------------------------------

function readM2Array(buf, base, relOff) {
  return {
    count: buf.readUInt32LE(base + relOff),
    offset: buf.readUInt32LE(base + relOff + 4),
  };
}

function decodeCompQuat16(v) {
  return (v < 0 ? v + 32768 : v - 32767) / 32767;
}

function wowVecToGltf(x, y, z) {
  return [y, z, x];
}

function wowQuatToGltf(qx, qy, qz, qw) {
  // Cyclic axis permutation (x,y,z)->(y,z,x) with det +1
  const gx = qy;
  const gy = qz;
  const gz = qx;
  const gw = qw;
  const len = Math.hypot(gx, gy, gz, gw);
  if (len < 1e-6) return [0, 0, 0, 1];
  return [gx / len, gy / len, gz / len, gw / len];
}

function wowScaleToGltf(sx, sy, sz) {
  return [sy, sz, sx];
}

export function parseM2(buf) {
  const chunks = {};
  let md20Base = 0;
  let md20End = buf.length;

  const topMagic = buf.toString('ascii', 0, 4);
  if (topMagic === 'MD21') {
    let off = 0;
    while (off + 8 <= buf.length) {
      const id = buf.toString('ascii', off, off + 4);
      const sz = buf.readUInt32LE(off + 4);
      const dataStart = off + 8;
      const dataEnd = Math.min(buf.length, dataStart + sz);
      chunks[id] = { start: dataStart, size: dataEnd - dataStart };
      if (id === 'MD21') {
        md20Base = dataStart;
        md20End = dataEnd;
      }
      off = dataStart + sz;
    }
  } else if (topMagic !== 'MD20') {
    throw new Error(`Unsupported M2 top magic: ${topMagic}`);
  }

  const magic = buf.toString('ascii', md20Base, md20Base + 4);
  if (magic !== 'MD20') {
    throw new Error(`Expected MD20 header, got ${magic}`);
  }
  const version = buf.readUInt32LE(md20Base + 4);

  const globalLoopsArr = readM2Array(buf, md20Base, 0x14);
  const globalLoops = [];
  for (let i = 0; i < globalLoopsArr.count; i++) {
    globalLoops.push(buf.readUInt32LE(md20Base + globalLoopsArr.offset + i * 4));
  }

  // Sequences (64 bytes each)
  const seqArr = readM2Array(buf, md20Base, 0x1c);
  const sequences = [];
  for (let i = 0; i < seqArr.count; i++) {
    const o = md20Base + seqArr.offset + i * 64;
    sequences.push({
      index: i,
      id: buf.readUInt16LE(o),
      subAnimId: buf.readUInt16LE(o + 2),
      duration: buf.readUInt32LE(o + 4),
      movingSpeed: buf.readFloatLE(o + 8),
      flags: buf.readUInt32LE(o + 12),
      aliasNext: buf.readUInt16LE(o + 60),
    });
  }

  // Bones (88 bytes each)
  const boneArr = readM2Array(buf, md20Base, 0x2c);
  const bones = [];
  for (let i = 0; i < boneArr.count; i++) {
    const o = md20Base + boneArr.offset + i * 88;
    const readTrackHeader = (tOff) => ({
      interpolationType: buf.readUInt16LE(tOff),
      globalSequence: buf.readInt16LE(tOff + 2),
      timestampsCount: buf.readUInt32LE(tOff + 4),
      timestampsOffset: buf.readUInt32LE(tOff + 8),
      valuesCount: buf.readUInt32LE(tOff + 12),
      valuesOffset: buf.readUInt32LE(tOff + 16),
    });
    const px = buf.readFloatLE(o + 0x4c);
    const py = buf.readFloatLE(o + 0x50);
    const pz = buf.readFloatLE(o + 0x54);
    bones.push({
      index: i,
      keyBoneId: buf.readInt32LE(o),
      flags: buf.readUInt32LE(o + 4),
      parentBone: buf.readInt16LE(o + 8),
      submeshId: buf.readUInt16LE(o + 10),
      translation: readTrackHeader(o + 0x10),
      rotation: readTrackHeader(o + 0x24),
      scale: readTrackHeader(o + 0x38),
      pivotWow: [px, py, pz],
      pivot: wowVecToGltf(px, py, pz),
    });
  }

  // Vertices (48 bytes each)
  const vertArr = readM2Array(buf, md20Base, 0x3c);
  const vertCount = vertArr.count;
  const vertBase = md20Base + vertArr.offset;

  // Textures (16 bytes each)
  const texArr = readM2Array(buf, md20Base, 0x50);
  const textures = [];
  for (let i = 0; i < texArr.count; i++) {
    const o = md20Base + texArr.offset + i * 16;
    const type = buf.readUInt32LE(o);
    const flags = buf.readUInt32LE(o + 4);
    const fnArr = readM2Array(buf, md20Base, texArr.offset + i * 16 + 8);
    let filename = '';
    if (fnArr.count > 1 && md20Base + fnArr.offset + fnArr.count <= md20End) {
      filename = buf.toString('ascii', md20Base + fnArr.offset, md20Base + fnArr.offset + fnArr.count - 1);
    }
    textures.push({ type, flags, filename });
  }

  // Materials (4 bytes each)
  const matArr = readM2Array(buf, md20Base, 0x70);
  const materials = [];
  for (let i = 0; i < matArr.count; i++) {
    const o = md20Base + matArr.offset + i * 4;
    materials.push({
      flags: buf.readUInt16LE(o),
      blendingMode: buf.readUInt16LE(o + 2),
    });
  }

  // Lookup tables
  const readU16Array = (relOff) => {
    const a = readM2Array(buf, md20Base, relOff);
    const out = new Uint16Array(a.count);
    for (let i = 0; i < a.count; i++) {
      out[i] = buf.readUInt16LE(md20Base + a.offset + i * 2);
    }
    return out;
  };
  const readI16Array = (relOff) => {
    const a = readM2Array(buf, md20Base, relOff);
    const out = new Int16Array(a.count);
    for (let i = 0; i < a.count; i++) {
      out[i] = buf.readInt16LE(md20Base + a.offset + i * 2);
    }
    return out;
  };

  const boneCombos = readU16Array(0x78);
  const textureCombos = readU16Array(0x80);
  const textureCoordCombos = readI16Array(0x88);

  // Chunks: SFID, TXID, AFID, SKID
  const sfid = [];
  if (chunks.SFID) {
    for (let i = 0; i + 4 <= chunks.SFID.size; i += 4) {
      sfid.push(buf.readUInt32LE(chunks.SFID.start + i));
    }
  }
  const txid = [];
  if (chunks.TXID) {
    for (let i = 0; i + 4 <= chunks.TXID.size; i += 4) {
      txid.push(buf.readUInt32LE(chunks.TXID.start + i));
    }
  }
  const afid = new Map();
  if (chunks.AFID) {
    for (let i = 0; i + 8 <= chunks.AFID.size; i += 8) {
      const animId = buf.readUInt16LE(chunks.AFID.start + i);
      const subAnimId = buf.readUInt16LE(chunks.AFID.start + i + 2);
      const fileDataId = buf.readUInt32LE(chunks.AFID.start + i + 4);
      afid.set(`${animId}:${subAnimId}`, fileDataId);
    }
  }
  const skid = chunks.SKID && chunks.SKID.size >= 4 ? buf.readUInt32LE(chunks.SKID.start) : 0;

  return {
    buf,
    md20Base,
    md20End,
    version,
    globalLoops,
    sequences,
    bones,
    vertCount,
    vertBase,
    textures,
    materials,
    boneCombos,
    textureCombos,
    textureCoordCombos,
    sfid,
    txid,
    afid,
    skid,
  };
}

export function parseSkin(buf) {
  const magic = buf.toString('ascii', 0, 4);
  if (magic !== 'SKIN') {
    throw new Error(`Invalid SKIN magic: ${magic}`);
  }
  const nVerts = buf.readUInt32LE(4);
  const oVerts = buf.readUInt32LE(8);
  const nIdx = buf.readUInt32LE(12);
  const oIdx = buf.readUInt32LE(16);
  const nBones = buf.readUInt32LE(20);
  const oBones = buf.readUInt32LE(24);
  const nSub = buf.readUInt32LE(28);
  const oSub = buf.readUInt32LE(32);
  const nBat = buf.readUInt32LE(36);
  const oBat = buf.readUInt32LE(40);

  const vertexLookup = new Uint16Array(nVerts);
  for (let i = 0; i < nVerts; i++) vertexLookup[i] = buf.readUInt16LE(oVerts + i * 2);

  const triangleIndices = new Uint16Array(nIdx);
  for (let i = 0; i < nIdx; i++) triangleIndices[i] = buf.readUInt16LE(oIdx + i * 2);

  const submeshes = [];
  for (let i = 0; i < nSub; i++) {
    const o = oSub + i * 48;
    const skinSectionId = buf.readUInt16LE(o);
    const level = buf.readUInt16LE(o + 2);
    const vertexStart = buf.readUInt16LE(o + 4);
    const vertexCount = buf.readUInt16LE(o + 6);
    const indexStart = buf.readUInt16LE(o + 8) + level * 65536;
    const indexCount = buf.readUInt16LE(o + 10);
    const boneCount = buf.readUInt16LE(o + 12);
    const boneComboIndex = buf.readUInt16LE(o + 14);
    submeshes.push({
      index: i,
      skinSectionId,
      level,
      vertexStart,
      vertexCount,
      indexStart,
      indexCount,
      boneCount,
      boneComboIndex,
    });
  }

  const batches = [];
  for (let i = 0; i < nBat; i++) {
    const o = oBat + i * 24;
    batches.push({
      flags: buf.readUInt8(o),
      priorityPlane: buf.readInt8(o + 1),
      shaderId: buf.readUInt16LE(o + 2),
      skinSectionIndex: buf.readUInt16LE(o + 4),
      geosetIndex: buf.readUInt16LE(o + 6),
      colorIndex: buf.readInt16LE(o + 8),
      materialIndex: buf.readUInt16LE(o + 10),
      materialLayer: buf.readUInt16LE(o + 12),
      textureCount: buf.readUInt16LE(o + 14),
      textureComboIndex: buf.readUInt16LE(o + 16),
      textureCoordComboIndex: buf.readUInt16LE(o + 18),
      textureWeightComboIndex: buf.readUInt16LE(o + 20),
      textureTransformComboIndex: buf.readUInt16LE(o + 22),
    });
  }

  return { vertexLookup, triangleIndices, submeshes, batches, nBones, oBones };
}

function getAnimPayloadSlice(animBuf) {
  if (!animBuf || animBuf.length < 8) return { buf: animBuf, base: 0 };
  const magic = animBuf.toString('ascii', 0, 4);
  if (magic === 'AFM2' || magic === 'AFSA' || magic === 'AFSB') {
    let off = 0;
    while (off + 8 <= animBuf.length) {
      const id = animBuf.toString('ascii', off, off + 4);
      const sz = animBuf.readUInt32LE(off + 4);
      if (id === 'AFM2') {
        return { buf: animBuf, base: off + 8, end: Math.min(animBuf.length, off + 8 + sz) };
      }
      off += 8 + sz;
    }
    return { buf: animBuf, base: 8, end: animBuf.length };
  }
  return { buf: animBuf, base: 0, end: animBuf.length };
}

function readTrackKeyframes(m2, track, seqIdx, animSlice, valueType) {
  const isGlobal = track.globalSequence >= 0;
  const tIdx = isGlobal ? 0 : seqIdx;
  if (tIdx < 0 || tIdx >= track.timestampsCount || tIdx >= track.valuesCount) {
    return null;
  }

  const tsArrOff = m2.md20Base + track.timestampsOffset + tIdx * 8;
  const valArrOff = m2.md20Base + track.valuesOffset + tIdx * 8;
  if (tsArrOff + 8 > m2.md20End || valArrOff + 8 > m2.md20End) return null;

  const tsCount = m2.buf.readUInt32LE(tsArrOff);
  const tsOff = m2.buf.readUInt32LE(tsArrOff + 4);
  const valCount = m2.buf.readUInt32LE(valArrOff);
  const valOff = m2.buf.readUInt32LE(valArrOff + 4);

  const count = Math.min(tsCount, valCount);
  if (count === 0) return null;

  const srcBuf = (!isGlobal && animSlice) ? animSlice.buf : m2.buf;
  const srcBase = (!isGlobal && animSlice) ? animSlice.base : m2.md20Base;
  const srcEnd = (!isGlobal && animSlice) ? animSlice.end : m2.md20End;

  const elemSize = valueType === 'quat' ? 8 : 12;
  if (srcBase + tsOff + count * 4 > srcEnd || srcBase + valOff + count * elemSize > srcEnd) {
    return null;
  }

  const times = [];
  const values = [];
  for (let k = 0; k < count; k++) {
    const tMs = srcBuf.readUInt32LE(srcBase + tsOff + k * 4);
    times.push(tMs / 1000);
    const vo = srcBase + valOff + k * elemSize;
    if (valueType === 'quat') {
      const qx = decodeCompQuat16(srcBuf.readInt16LE(vo));
      const qy = decodeCompQuat16(srcBuf.readInt16LE(vo + 2));
      const qz = decodeCompQuat16(srcBuf.readInt16LE(vo + 4));
      const qw = decodeCompQuat16(srcBuf.readInt16LE(vo + 6));
      values.push(wowQuatToGltf(qx, qy, qz, qw));
    } else if (valueType === 'vec3') {
      const vx = srcBuf.readFloatLE(vo);
      const vy = srcBuf.readFloatLE(vo + 4);
      const vz = srcBuf.readFloatLE(vo + 8);
      values.push(wowVecToGltf(vx, vy, vz));
    } else {
      const sx = srcBuf.readFloatLE(vo);
      const sy = srcBuf.readFloatLE(vo + 4);
      const sz = srcBuf.readFloatLE(vo + 8);
      values.push(wowScaleToGltf(sx, sy, sz));
    }
  }

  return { times, values, isGlobal };
}

function filterGeosetSubmeshes(submeshes, geosetOverrides) {
  // geosetOverrides: Map<group (GeosetIndex + 1), variation (GeosetValue)>
  const groups = new Map();
  for (const s of submeshes) {
    if (s.skinSectionId === 0) continue;
    const g = Math.floor(s.skinSectionId / 100);
    const v = s.skinSectionId % 100;
    if (g === 0) continue;
    if (!groups.has(g)) groups.set(g, new Set());
    groups.get(g).add(v);
  }

  const allowed = new Set();
  for (const s of submeshes) {
    if (s.skinSectionId === 0) {
      allowed.add(s.index);
      continue;
    }
    const g = Math.floor(s.skinSectionId / 100);
    const v = s.skinSectionId % 100;
    if (g === 0) {
      allowed.add(s.index);
      continue;
    }
    if (geosetOverrides && geosetOverrides.has(g)) {
      if (v === geosetOverrides.get(g)) allowed.add(s.index);
      continue;
    }
    const vars = groups.get(g);
    if (!vars || vars.size <= 1) {
      allowed.add(s.index);
    } else if (vars.has(1)) {
      if (v === 1) allowed.add(s.index);
    } else {
      const minV = Math.min(...vars);
      if (v === minV) allowed.add(s.index);
    }
  }
  return allowed;
}

// ---------------------------------------------------------------------------
// Curated Animation Selection
// ---------------------------------------------------------------------------

const CURATED_CLIP_CATEGORIES = [
  { name: 'Stand', ids: [0] },
  { name: 'Ready', ids: [26, 27, 25, 28, 125] },
  { name: 'Attack', ids: [16, 17, 18, 19, 36, 37, 57, 58] },
  { name: 'Cast', ids: [52, 53, 51, 55, 56] },
  { name: 'Roar', ids: [54, 74, 15, 73] },
  { name: 'Death', ids: [1] },
];

function resolveAliasSequence(sequences, seq) {
  let curr = seq;
  let guard = 0;
  while ((curr.flags & 0x40) && curr.aliasNext < sequences.length && guard++ < 8) {
    curr = sequences[curr.aliasNext];
  }
  return curr;
}

function selectCuratedSequences(m2) {
  const chosen = [];
  const usedSeqIndices = new Set();

  for (const cat of CURATED_CLIP_CATEGORIES) {
    let best = null;
    for (const animId of cat.ids) {
      const candidates = m2.sequences
        .filter((s) => s.id === animId && s.duration >= 150 && s.duration <= 20000)
        .sort((a, b) => a.subAnimId - b.subAnimId);
      for (const cand of candidates) {
        const resolved = resolveAliasSequence(m2.sequences, cand);
        if (usedSeqIndices.has(resolved.index)) continue;
        // Prefer inline (flags & 0x20) OR available in AFID
        const isInline = Boolean(resolved.flags & 0x20);
        const afidKey = `${resolved.id}:${resolved.subAnimId}`;
        const hasExternal = m2.afid.has(afidKey);
        if (isInline || hasExternal) {
          best = { clipName: cat.name, seq: resolved, isInline, afidFid: hasExternal ? m2.afid.get(afidKey) : 0 };
          break;
        }
      }
      if (best) break;
    }
    if (best) {
      usedSeqIndices.add(best.seq.index);
      chosen.push(best);
    }
  }
  return chosen;
}

// ---------------------------------------------------------------------------
// GLB 2.0 Builder (Zero external glTF libs required, EXT_texture_webp)
// ---------------------------------------------------------------------------

class GlbBuilder {
  constructor() {
    this.chunks = [];
    this.byteLength = 0;
    this.bufferViews = [];
    this.accessors = [];
    this.images = [];
    this.samplers = [];
    this.textures = [];
    this.materials = [];
    this.meshes = [];
    this.nodes = [];
    this.skins = [];
    this.animations = [];
    this.samplerCache = new Map();
  }

  appendBuffer(typedOrBuf, target = undefined) {
    const raw = Buffer.isBuffer(typedOrBuf)
      ? typedOrBuf
      : Buffer.from(typedOrBuf.buffer, typedOrBuf.byteOffset, typedOrBuf.byteLength);
    // 4-byte align
    const pad = (4 - (this.byteLength % 4)) % 4;
    if (pad > 0) {
      this.chunks.push(Buffer.alloc(pad));
      this.byteLength += pad;
    }
    const byteOffset = this.byteLength;
    this.chunks.push(raw);
    this.byteLength += raw.byteLength;

    const bv = { buffer: 0, byteOffset, byteLength: raw.byteLength };
    if (target !== undefined) bv.target = target;
    const idx = this.bufferViews.length;
    this.bufferViews.push(bv);
    return idx;
  }

  addAccessor(typedArray, componentType, type, { target, normalized, computeMinMax } = {}) {
    const bufferView = this.appendBuffer(typedArray, target);
    const comps = type === 'SCALAR' ? 1 : type === 'VEC2' ? 2 : type === 'VEC3' ? 3 : type === 'VEC4' ? 4 : 16;
    const count = Math.floor(typedArray.length / comps);
    const acc = { bufferView, componentType, count, type };
    if (normalized) acc.normalized = true;
    if (computeMinMax && count > 0) {
      const min = new Array(comps).fill(Infinity);
      const max = new Array(comps).fill(-Infinity);
      for (let i = 0; i < count; i++) {
        for (let c = 0; c < comps; c++) {
          const v = typedArray[i * comps + c];
          if (v < min[c]) min[c] = v;
          if (v > max[c]) max[c] = v;
        }
      }
      acc.min = min;
      acc.max = max;
    }
    const idx = this.accessors.length;
    this.accessors.push(acc);
    return idx;
  }

  getSampler(wrapS, wrapT) {
    const key = `${wrapS}:${wrapT}`;
    if (this.samplerCache.has(key)) return this.samplerCache.get(key);
    const idx = this.samplers.length;
    this.samplers.push({
      magFilter: 9729, // LINEAR
      minFilter: 9987, // LINEAR_MIPMAP_LINEAR
      wrapS,
      wrapT,
    });
    this.samplerCache.set(key, idx);
    return idx;
  }

  addWebpTexture(webpBuf, wrapS = 10497, wrapT = 10497) {
    const bufferView = this.appendBuffer(webpBuf);
    const imgIdx = this.images.length;
    this.images.push({ bufferView, mimeType: 'image/webp' });
    const sampler = this.getSampler(wrapS, wrapT);
    const texIdx = this.textures.length;
    this.textures.push({
      sampler,
      extensions: {
        EXT_texture_webp: { source: imgIdx },
      },
    });
    return texIdx;
  }

  build(sceneNodes, extras = {}) {
    const binPad = (4 - (this.byteLength % 4)) % 4;
    if (binPad > 0) {
      this.chunks.push(Buffer.alloc(binPad));
      this.byteLength += binPad;
    }
    const binBuf = Buffer.concat(this.chunks);

    const gltf = {
      asset: {
        version: '2.0',
        generator: 'WoWCosmos M2-to-GLB Pipeline',
        extras,
      },
      scene: 0,
      scenes: [{ name: 'BossScene', nodes: sceneNodes }],
      nodes: this.nodes,
      meshes: this.meshes,
      materials: this.materials,
      accessors: this.accessors,
      bufferViews: this.bufferViews,
      buffers: [{ byteLength: binBuf.byteLength }],
    };

    if (this.skins.length) gltf.skins = this.skins;
    if (this.animations.length) gltf.animations = this.animations;
    if (this.samplers.length) gltf.samplers = this.samplers;
    if (this.images.length) gltf.images = this.images;
    if (this.textures.length) {
      gltf.textures = this.textures;
      gltf.extensionsUsed = ['EXT_texture_webp'];
      gltf.extensionsRequired = ['EXT_texture_webp'];
    }

    let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
    const jsonPad = (4 - (jsonBuf.byteLength % 4)) % 4;
    if (jsonPad > 0) {
      jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
    }

    const totalLength = 12 + 8 + jsonBuf.byteLength + 8 + binBuf.byteLength;
    const header = Buffer.alloc(12);
    header.writeUInt32LE(0x46546c67, 0); // "glTF"
    header.writeUInt32LE(2, 4);
    header.writeUInt32LE(totalLength, 8);

    const jsonHeader = Buffer.alloc(8);
    jsonHeader.writeUInt32LE(jsonBuf.byteLength, 0);
    jsonHeader.writeUInt32LE(0x4e4f534a, 4); // "JSON"

    const binHeader = Buffer.alloc(8);
    binHeader.writeUInt32LE(binBuf.byteLength, 0);
    binHeader.writeUInt32LE(0x004e4942, 4); // "BIN\0"

    return Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binBuf]);
  }
}

// ---------------------------------------------------------------------------
// High-Level Boss M2 -> GLB Conversion
// ---------------------------------------------------------------------------

function sanitizeTrackSamples(times, values, durationSec, valueType, maxFps = 30) {
  if (!times || times.length === 0) return null;
  const minStep = 1 / maxFps;
  const outT = [];
  const outV = [];
  let lastT = -1;

  for (let i = 0; i < times.length; i++) {
    const t = Math.max(0, Math.min(durationSec, times[i]));
    const isEdge = i === 0 || i === times.length - 1;
    if (!isEdge && lastT >= 0 && t - lastT < minStep) continue;
    if (lastT >= 0 && t <= lastT + 1e-5) {
      if (isEdge && outT.length > 0) {
        outT[outT.length - 1] = Math.max(lastT + 1e-4, t);
        outV[outV.length - 1] = values[i];
      }
      continue;
    }
    outT.push(t);
    outV.push(values[i]);
    lastT = t;
  }

  if (outT.length === 0) return null;

  // Enforce quaternion hemisphere continuity
  if (valueType === 'quat') {
    for (let i = 1; i < outV.length; i++) {
      const prev = outV[i - 1];
      const curr = outV[i];
      const dot = prev[0] * curr[0] + prev[1] * curr[1] + prev[2] * curr[2] + prev[3] * curr[3];
      if (dot < 0) {
        outV[i] = [-curr[0], -curr[1], -curr[2], -curr[3]];
      }
    }
  }

  // Check if all values are practically constant
  const v0 = outV[0];
  let allSame = true;
  for (let i = 1; i < outV.length; i++) {
    const vi = outV[i];
    for (let c = 0; c < v0.length; c++) {
      if (Math.abs(vi[c] - v0[c]) > 1e-4) {
        allSame = false;
        break;
      }
    }
    if (!allSame) break;
  }
  if (allSame) {
    return { times: [outT[0]], values: [v0], isConstant: true };
  }

  return { times: outT, values: outV, isConstant: false };
}

function isNearIdentity(val, kind) {
  if (kind === 'vec3') {
    return Math.abs(val[0]) < 1e-4 && Math.abs(val[1]) < 1e-4 && Math.abs(val[2]) < 1e-4;
  }
  if (kind === 'scale') {
    return Math.abs(val[0] - 1) < 1e-4 && Math.abs(val[1] - 1) < 1e-4 && Math.abs(val[2] - 1) < 1e-4;
  }
  // quat
  return Math.abs(val[0]) < 1e-4 && Math.abs(val[1]) < 1e-4 && Math.abs(val[2]) < 1e-4 && Math.abs(Math.abs(val[3]) - 1) < 1e-4;
}

/**
 * Convert a WoW Boss M2 model to a self-contained web-ready glTF 2.0 (.glb) buffer.
 *
 * @param {object} opts
 * @param {number} opts.bossId
 * @param {string} opts.bossName
 * @param {number} opts.m2FileDataId
 * @param {number[]} opts.textureVariations - [TextureVariationFileDataID_0..3]
 * @param {Map<number, number>} opts.geosetOverrides - Map<group, variation>
 * @param {(fileDataId: number) => Promise<Buffer|null>} opts.fetchCASC
 * @param {number} [opts.maxTextureSize=1024]
 * @param {number} [opts.webpQuality=85]
 */
export async function convertBossM2ToGlb(opts) {
  const {
    bossId,
    bossName,
    m2FileDataId,
    textureVariations = [],
    geosetOverrides = new Map(),
    fetchCASC,
    maxTextureSize = 1024,
    webpQuality = 85,
  } = opts;

  const m2Buf = await fetchCASC(m2FileDataId);
  if (!m2Buf) throw new Error(`Failed to fetch M2 FileDataID ${m2FileDataId}`);
  const m2 = parseM2(m2Buf);

  if (!m2.sfid.length) {
    throw new Error(`M2 ${m2FileDataId} has no SFID skin entries`);
  }

  // Pick LOD0 skin (or LOD1 if LOD0 has > 35000 vertices and LOD1 exists for huge modern bosses)
  let skinBuf = await fetchCASC(m2.sfid[0]);
  if (!skinBuf) throw new Error(`Failed to fetch SKIN FileDataID ${m2.sfid[0]}`);
  let skin = parseSkin(skinBuf);
  if (skin.vertexLookup.length > 26000 && m2.sfid.length > 1) {
    const lod1Buf = await fetchCASC(m2.sfid[1]);
    if (lod1Buf) {
      const lod1 = parseSkin(lod1Buf);
      if (lod1.vertexLookup.length >= 4000 && lod1.submeshes.length > 0 && lod1.batches.length > 0) {
        skin = lod1;
      }
    }
  }

  // Filter submeshes by CreatureDisplayInfoGeosetData
  const allowedSubmeshes = filterGeosetSubmeshes(skin.submeshes, geosetOverrides);

  // Collect active batches
  const activeBatches = skin.batches.filter((b) => {
    if (!allowedSubmeshes.has(b.skinSectionIndex)) return false;
    const sub = skin.submeshes[b.skinSectionIndex];
    if (!sub || sub.indexCount < 3) return false;
    return true;
  });

  if (activeBatches.length === 0) {
    throw new Error(`No renderable batches after geoset filtering for ${bossName}`);
  }

  // Resolve required BLP texture FileDataIDs
  function resolveTextureFid(texIdx) {
    const tex = m2.textures[texIdx];
    if (!tex) return 0;
    if (tex.type === 11) return textureVariations[0] || m2.txid[texIdx] || 0;
    if (tex.type === 12) return textureVariations[1] || textureVariations[0] || m2.txid[texIdx] || 0;
    if (tex.type === 13) return textureVariations[2] || textureVariations[0] || m2.txid[texIdx] || 0;
    if (tex.type === 14) return textureVariations[3] || m2.txid[texIdx] || 0;
    if (tex.type === 0) return m2.txid[texIdx] || 0;
    return m2.txid[texIdx] || textureVariations[0] || 0;
  }

  // Gather unique (fid, wrapS, wrapT) textures referenced by active batches
  const usedTexKeys = new Map();
  const batchInfo = [];
  for (const b of activeBatches) {
    const texIdx = b.textureComboIndex < m2.textureCombos.length ? m2.textureCombos[b.textureComboIndex] : 0;
    const texDef = m2.textures[texIdx] || { type: 0, flags: 3 };
    const fid = resolveTextureFid(texIdx);
    const matDef = m2.materials[b.materialIndex] || { flags: 0, blendingMode: 0 };
    const uvSlot = b.textureCoordComboIndex < m2.textureCoordCombos.length
      ? m2.textureCoordCombos[b.textureCoordComboIndex]
      : 0;
    batchInfo.push({ batch: b, texIdx, texDef, fid, matDef, uvSlot: uvSlot === 1 ? 1 : 0 });
    if (fid > 0) {
      usedTexKeys.set(fid, { fid, flags: texDef.flags });
    }
  }

  // Choose texture cap based on unique texture count so GLBs stay lean (<1.5MB target)
  const effectiveMaxTex = usedTexKeys.size >= 4 ? Math.min(maxTextureSize, 512) : maxTextureSize;

  // Fetch & decode BLPs -> WebP
  const glb = new GlbBuilder();
  const fidToWebp = new Map();
  for (const [fid] of usedTexKeys) {
    const blpBuf = await fetchCASC(fid);
    if (!blpBuf) continue;
    try {
      const encoded = await encodeBlpToWebp(blpBuf, effectiveMaxTex, webpQuality);
      fidToWebp.set(fid, encoded);
    } catch {
      // Skip malformed/unsupported BLP gracefully
    }
  }

  // Build compacted vertex list for only referenced vertices across kept batches
  const m2VertToNew = new Map();
  const posList = [];
  const normList = [];
  const uv0List = [];
  const uv1List = [];
  const jointsList = [];
  const weightsList = [];

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  let uvOutOfBounds = false;

  const hasBones = m2.bones.length > 0;
  const maxBoneIdx = Math.max(0, m2.bones.length - 1);

  function internVertex(m2VertIdx) {
    const existing = m2VertToNew.get(m2VertIdx);
    if (existing !== undefined) return existing;
    const newIdx = m2VertToNew.size;
    m2VertToNew.set(m2VertIdx, newIdx);

    const vo = m2.vertBase + m2VertIdx * 48;
    const px = m2.buf.readFloatLE(vo);
    const py = m2.buf.readFloatLE(vo + 4);
    const pz = m2.buf.readFloatLE(vo + 8);
    const [gx, gy, gz] = wowVecToGltf(px, py, pz);
    posList.push(gx, gy, gz);
    if (gx < minX) minX = gx; if (gx > maxX) maxX = gx;
    if (gy < minY) minY = gy; if (gy > maxY) maxY = gy;
    if (gz < minZ) minZ = gz; if (gz > maxZ) maxZ = gz;

    const w0 = m2.buf.readUInt8(vo + 12);
    const w1 = m2.buf.readUInt8(vo + 13);
    const w2 = m2.buf.readUInt8(vo + 14);
    const w3 = m2.buf.readUInt8(vo + 15);
    const b0 = Math.min(maxBoneIdx, m2.buf.readUInt8(vo + 16));
    const b1 = Math.min(maxBoneIdx, m2.buf.readUInt8(vo + 17));
    const b2 = Math.min(maxBoneIdx, m2.buf.readUInt8(vo + 18));
    const b3 = Math.min(maxBoneIdx, m2.buf.readUInt8(vo + 19));

    const wSum = w0 + w1 + w2 + w3;
    if (wSum > 0) {
      jointsList.push(b0, b1, b2, b3);
      weightsList.push(w0 / wSum, w1 / wSum, w2 / wSum, w3 / wSum);
    } else {
      jointsList.push(0, 0, 0, 0);
      weightsList.push(1, 0, 0, 0);
    }

    const nx = m2.buf.readFloatLE(vo + 20);
    const ny = m2.buf.readFloatLE(vo + 24);
    const nz = m2.buf.readFloatLE(vo + 28);
    const [gnx, gny, gnz] = wowVecToGltf(nx, ny, nz);
    const nLen = Math.hypot(gnx, gny, gnz) || 1;
    normList.push(gnx / nLen, gny / nLen, gnz / nLen);

    const u0 = m2.buf.readFloatLE(vo + 32);
    const v0 = m2.buf.readFloatLE(vo + 36);
    const u1 = m2.buf.readFloatLE(vo + 40);
    const v1 = m2.buf.readFloatLE(vo + 44);
    if (u0 < -0.02 || u0 > 1.02 || v0 < -0.02 || v0 > 1.02) uvOutOfBounds = true;
    uv0List.push(u0, v0);
    uv1List.push(u1, v1);

    return newIdx;
  }

  // Group triangles by material signature
  const matCache = new Map();
  const texCache = new Map();
  const primitivesByMat = new Map();

  for (const info of batchInfo) {
    const sub = skin.submeshes[info.batch.skinSectionIndex];
    const blend = info.matDef.blendingMode;
    const matFlags = info.matDef.flags;
    const wrapS = (info.texDef.flags & 0x01) ? 10497 : 33071;
    const wrapT = (info.texDef.flags & 0x02) ? 10497 : 33071;
    const matKey = `${info.fid}:${blend}:${matFlags}:${wrapS}:${wrapT}:${info.uvSlot}`;

    let matIdx = matCache.get(matKey);
    if (matIdx === undefined) {
      let gltfTexIdx = -1;
      if (fidToWebp.has(info.fid)) {
        const texKey = `${info.fid}:${wrapS}:${wrapT}`;
        gltfTexIdx = texCache.get(texKey);
        if (gltfTexIdx === undefined) {
          gltfTexIdx = glb.addWebpTexture(fidToWebp.get(info.fid).buffer, wrapS, wrapT);
          texCache.set(texKey, gltfTexIdx);
        }
      }

      const isAdditive = blend >= 3;
      const texInfo = fidToWebp.get(info.fid);
      const alphaMode = isAdditive
        ? 'BLEND'
        : blend === 0
          ? 'OPAQUE'
          : blend === 1
            ? 'MASK'
            : (texInfo && !texInfo.hasTransparency ? 'OPAQUE' : 'BLEND');
      const pbr = {
        baseColorFactor: [1, 1, 1, 1],
        metallicFactor: isAdditive ? 0.0 : 0.14,
        roughnessFactor: isAdditive ? 1.0 : 0.72,
      };
      if (gltfTexIdx >= 0) {
        pbr.baseColorTexture = { index: gltfTexIdx, texCoord: info.uvSlot };
      }

      const matObj = {
        name: `m2_mat_${glb.materials.length}_b${blend}`,
        pbrMetallicRoughness: pbr,
        alphaMode,
        doubleSided: Boolean((matFlags & 0x04) || blend >= 1),
      };
      if (alphaMode === 'MASK') {
        matObj.alphaCutoff = 0.5;
      }
      if (isAdditive) {
        matObj.extras = { m2Blend: 'add' };
        matObj.emissiveFactor = [1, 1, 1];
        if (gltfTexIdx >= 0) {
          matObj.emissiveTexture = { index: gltfTexIdx, texCoord: info.uvSlot };
        }
      } else if (matFlags & 0x01) {
        // Unlit non-additive glow (eyes, magical surfaces)
        matObj.emissiveFactor = [0.65, 0.65, 0.65];
        if (gltfTexIdx >= 0) {
          matObj.emissiveTexture = { index: gltfTexIdx, texCoord: info.uvSlot };
        }
      }

      matIdx = glb.materials.length;
      glb.materials.push(matObj);
      matCache.set(matKey, matIdx);
    }

    if (!primitivesByMat.has(matIdx)) {
      primitivesByMat.set(matIdx, { matIdx, uvSlot: info.uvSlot, indices: [] });
    }
    const bucket = primitivesByMat.get(matIdx);
    const start = sub.indexStart;
    const end = Math.min(skin.triangleIndices.length, start + sub.indexCount);
    for (let i = start; i + 2 < end; i += 3) {
      const sv0 = skin.triangleIndices[i];
      const sv1 = skin.triangleIndices[i + 1];
      const sv2 = skin.triangleIndices[i + 2];
      const m0 = skin.vertexLookup[sv0];
      const m1 = skin.vertexLookup[sv1];
      const m2v = skin.vertexLookup[sv2];
      if (m0 >= m2.vertCount || m1 >= m2.vertCount || m2v >= m2.vertCount) continue;
      const v0 = internVertex(m0);
      const v1 = internVertex(m1);
      const v2 = internVertex(m2v);
      if (v0 === v1 || v1 === v2 || v2 === v0) continue;
      bucket.indices.push(v0, v1, v2);
    }
  }

  const finalVertCount = m2VertToNew.size;
  if (finalVertCount === 0) {
    throw new Error(`No geometry vertices produced for ${bossName}`);
  }

  // Grounding & centering offset baked directly into vertices & bone pivots
  // so BossRoot and MeshNode stay at identity (zero SkinnedMesh double-transform!).
  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;
  const groundOffsetX = -centerX;
  const groundOffsetY = -minY;
  const groundOffsetZ = -centerZ;
  const height = Math.max(0.1, maxY - minY);
  const widthX = maxX - minX;
  const depthZ = maxZ - minZ;
  const radius = Math.max(0.1, Math.hypot(widthX / 2, height / 2, depthZ / 2));

  for (let i = 0; i < posList.length; i += 3) {
    posList[i + 0] += groundOffsetX;
    posList[i + 1] += groundOffsetY;
    posList[i + 2] += groundOffsetZ;
  }

  // Create shared vertex attribute accessors
  const posAcc = glb.addAccessor(new Float32Array(posList), 5126, 'VEC3', { target: 34962, computeMinMax: true });
  const normAcc = glb.addAccessor(new Float32Array(normList), 5126, 'VEC3', { target: 34962 });
  const uv0Acc = glb.addAccessor(new Float32Array(uv0List), 5126, 'VEC2', { target: 34962 });
  const hasUv1 = batchInfo.some((b) => b.uvSlot === 1);
  const uv1Acc = hasUv1 ? glb.addAccessor(new Float32Array(uv1List), 5126, 'VEC2', { target: 34962 }) : -1;

  let jointsAcc = -1;
  let weightsAcc = -1;
  if (hasBones) {
    const useU16Joints = m2.bones.length > 255;
    jointsAcc = glb.addAccessor(
      useU16Joints ? new Uint16Array(jointsList) : new Uint8Array(jointsList),
      useU16Joints ? 5123 : 5121,
      'VEC4',
      { target: 34962 },
    );
    weightsAcc = glb.addAccessor(new Float32Array(weightsList), 5126, 'VEC4', { target: 34962 });
  }

  // Build mesh primitives
  const primitives = [];
  let totalTriangles = 0;
  for (const bucket of primitivesByMat.values()) {
    if (bucket.indices.length < 3) continue;
    totalTriangles += bucket.indices.length / 3;
    const useU32 = finalVertCount > 65535;
    const idxAcc = glb.addAccessor(
      useU32 ? new Uint32Array(bucket.indices) : new Uint16Array(bucket.indices),
      useU32 ? 5125 : 5123,
      'SCALAR',
      { target: 34963 },
    );
    const attributes = {
      POSITION: posAcc,
      NORMAL: normAcc,
      TEXCOORD_0: uv0Acc,
    };
    if (hasUv1) attributes.TEXCOORD_1 = uv1Acc;
    if (hasBones) {
      attributes.JOINTS_0 = jointsAcc;
      attributes.WEIGHTS_0 = weightsAcc;
    }
    primitives.push({
      attributes,
      indices: idxAcc,
      material: bucket.matIdx,
      mode: 4, // TRIANGLES
    });
  }

  const meshIdx = glb.meshes.length;
  glb.meshes.push({ name: `${bossName}_Mesh`, primitives });

  // Node 0: Root node (identity transform — grounding already baked into mesh & pivots)
  const rootNodeIdx = glb.nodes.length;
  const rootChildren = [];
  glb.nodes.push({
    name: 'BossRoot',
    children: rootChildren,
  });

  // Node 1: Skinned mesh node
  const meshNodeIdx = glb.nodes.length;
  const meshNode = { name: bossName, mesh: meshIdx };
  glb.nodes.push(meshNode);
  rootChildren.push(meshNodeIdx);

  // Skeleton joint nodes + inverseBindMatrices
  const boneNodeIndices = [];
  const boneRestLocalPos = [];
  if (hasBones) {
    const ibmData = new Float32Array(m2.bones.length * 16);
    const childrenMap = new Map();

    for (let i = 0; i < m2.bones.length; i++) {
      const bone = m2.bones[i];
      const nodeIdx = glb.nodes.length;
      boneNodeIndices.push(nodeIdx);

      const p = [
        bone.pivot[0] + groundOffsetX,
        bone.pivot[1] + groundOffsetY,
        bone.pivot[2] + groundOffsetZ,
      ];
      let restPos = [p[0], p[1], p[2]];
      if (bone.parentBone >= 0 && bone.parentBone < m2.bones.length && bone.parentBone !== i) {
        const rawParent = m2.bones[bone.parentBone].pivot;
        const pp = [
          rawParent[0] + groundOffsetX,
          rawParent[1] + groundOffsetY,
          rawParent[2] + groundOffsetZ,
        ];
        restPos = [p[0] - pp[0], p[1] - pp[1], p[2] - pp[2]];
        if (!childrenMap.has(bone.parentBone)) childrenMap.set(bone.parentBone, []);
        childrenMap.get(bone.parentBone).push(nodeIdx);
      } else {
        rootChildren.push(nodeIdx);
      }
      boneRestLocalPos.push(restPos);

      glb.nodes.push({
        name: `bone_${i}`,
        translation: restPos,
      });

      // Column-major Translate(-P'_b)
      const o = i * 16;
      ibmData[o + 0] = 1; ibmData[o + 5] = 1; ibmData[o + 10] = 1; ibmData[o + 15] = 1;
      ibmData[o + 12] = -p[0];
      ibmData[o + 13] = -p[1];
      ibmData[o + 14] = -p[2];
    }

    for (const [parentBoneIdx, childNodes] of childrenMap) {
      glb.nodes[boneNodeIndices[parentBoneIdx]].children = childNodes;
    }

    const ibmAcc = glb.addAccessor(ibmData, 5126, 'MAT4');
    const skinIdx = glb.skins.length;
    glb.skins.push({
      name: `${bossName}_Skeleton`,
      inverseBindMatrices: ibmAcc,
      joints: boneNodeIndices,
      skeleton: rootNodeIdx,
    });
    meshNode.skin = skinIdx;
  }

  // Curated Skeletal Animations
  const animationMeta = [];
  if (hasBones && m2.sequences.length > 0) {
    const selected = selectCuratedSequences(m2);
    for (const sel of selected) {
      let animSlice = null;
      if (!sel.isInline && sel.afidFid > 0) {
        const extBuf = await fetchCASC(sel.afidFid);
        if (extBuf) animSlice = getAnimPayloadSlice(extBuf);
      }
      if (!sel.isInline && !animSlice) continue;

      const durationSec = Math.max(0.1, sel.seq.duration / 1000);
      const samplers = [];
      const channels = [];
      const timeAccCache = new Map();

      const getTimeAcc = (timesArr) => {
        const key = timesArr.map((t) => Math.round(t * 10000)).join(',');
        if (timeAccCache.has(key)) return timeAccCache.get(key);
        const acc = glb.addAccessor(new Float32Array(timesArr), 5126, 'SCALAR', { computeMinMax: true });
        timeAccCache.set(key, acc);
        return acc;
      };

      for (let bi = 0; bi < m2.bones.length; bi++) {
        const bone = m2.bones[bi];
        const targetNode = boneNodeIndices[bi];
        const restPos = boneRestLocalPos[bi];

        // Translation
        const tRaw = readTrackKeyframes(m2, bone.translation, sel.seq.index, animSlice, 'vec3');
        if (tRaw) {
          const clean = sanitizeTrackSamples(tRaw.times, tRaw.values, durationSec, 'vec3');
          if (clean && !(clean.isConstant && isNearIdentity(clean.values[0], 'vec3'))) {
            const input = getTimeAcc(clean.times);
            const flat = new Float32Array(clean.values.length * 3);
            for (let k = 0; k < clean.values.length; k++) {
              flat[k * 3 + 0] = restPos[0] + clean.values[k][0];
              flat[k * 3 + 1] = restPos[1] + clean.values[k][1];
              flat[k * 3 + 2] = restPos[2] + clean.values[k][2];
            }
            const output = glb.addAccessor(flat, 5126, 'VEC3');
            const sIdx = samplers.length;
            samplers.push({ input, output, interpolation: 'LINEAR' });
            channels.push({ sampler: sIdx, target: { node: targetNode, path: 'translation' } });
          }
        }

        // Rotation
        const rRaw = readTrackKeyframes(m2, bone.rotation, sel.seq.index, animSlice, 'quat');
        if (rRaw) {
          const clean = sanitizeTrackSamples(rRaw.times, rRaw.values, durationSec, 'quat');
          if (clean && !(clean.isConstant && isNearIdentity(clean.values[0], 'quat'))) {
            const input = getTimeAcc(clean.times);
            const flat = new Float32Array(clean.values.length * 4);
            for (let k = 0; k < clean.values.length; k++) {
              flat[k * 4 + 0] = clean.values[k][0];
              flat[k * 4 + 1] = clean.values[k][1];
              flat[k * 4 + 2] = clean.values[k][2];
              flat[k * 4 + 3] = clean.values[k][3];
            }
            const output = glb.addAccessor(flat, 5126, 'VEC4');
            const sIdx = samplers.length;
            samplers.push({ input, output, interpolation: 'LINEAR' });
            channels.push({ sampler: sIdx, target: { node: targetNode, path: 'rotation' } });
          }
        }

        // Scale
        const sRaw = readTrackKeyframes(m2, bone.scale, sel.seq.index, animSlice, 'scale');
        if (sRaw) {
          const clean = sanitizeTrackSamples(sRaw.times, sRaw.values, durationSec, 'scale');
          if (clean && !(clean.isConstant && isNearIdentity(clean.values[0], 'scale'))) {
            const input = getTimeAcc(clean.times);
            const flat = new Float32Array(clean.values.length * 3);
            for (let k = 0; k < clean.values.length; k++) {
              flat[k * 3 + 0] = clean.values[k][0];
              flat[k * 3 + 1] = clean.values[k][1];
              flat[k * 3 + 2] = clean.values[k][2];
            }
            const output = glb.addAccessor(flat, 5126, 'VEC3');
            const sIdx = samplers.length;
            samplers.push({ input, output, interpolation: 'LINEAR' });
            channels.push({ sampler: sIdx, target: { node: targetNode, path: 'scale' } });
          }
        }
      }

      if (channels.length > 0) {
        glb.animations.push({
          name: sel.clipName,
          samplers,
          channels,
        });
        animationMeta.push({
          name: sel.clipName,
          animId: sel.seq.id,
          duration: Number(durationSec.toFixed(3)),
          channels: channels.length,
        });
      }
    }
  }

  // Pick curated Borderlands freeze-frame splash clip & timestamp
  const splashPreference = [
    { name: 'Roar', ratio: 0.42 },
    { name: 'Attack', ratio: 0.45 },
    { name: 'Cast', ratio: 0.50 },
    { name: 'Ready', ratio: 0.30 },
    { name: 'Stand', ratio: 0.25 },
  ];
  let splashClip = 'Stand';
  let splashTime = 0.5;
  for (const pref of splashPreference) {
    const found = animationMeta.find((a) => a.name === pref.name);
    if (found) {
      splashClip = found.name;
      splashTime = Number((found.duration * pref.ratio).toFixed(3));
      break;
    }
  }

  const glbBuffer = glb.build([rootNodeIdx], {
    bossId,
    bossName,
    m2FileDataId,
    m2Version: m2.version,
  });

  return {
    glbBuffer,
    stats: {
      bossId,
      bossName,
      sizeBytes: glbBuffer.byteLength,
      vertices: finalVertCount,
      triangles: Math.round(totalTriangles),
      bones: m2.bones.length,
      materials: glb.materials.length,
      textures: glb.images.length,
      additiveMaterials: glb.materials.filter((m) => m.extras?.m2Blend === 'add').length,
      animations: animationMeta.map((a) => a.name),
      animationDetails: animationMeta,
      splashClip,
      splashTime,
      height: Number(height.toFixed(3)),
      radius: Number(radius.toFixed(3)),
      yOffset: 0,
    },
  };
}
