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

  // Colors (40 bytes each: M2Track<C3Vector> color + M2Track<int16> alpha, header offset 0x48)
  const readTrackHeaderAt = (tOff) => ({
    interpolationType: buf.readUInt16LE(tOff),
    globalSequence: buf.readInt16LE(tOff + 2),
    timestampsCount: buf.readUInt32LE(tOff + 4),
    timestampsOffset: buf.readUInt32LE(tOff + 8),
    valuesCount: buf.readUInt32LE(tOff + 12),
    valuesOffset: buf.readUInt32LE(tOff + 16),
  });

  const colors = [];
  if (md20Base + 0x50 <= md20End) {
    const colArr = readM2Array(buf, md20Base, 0x48);
    if (colArr.count > 0 && colArr.count < 4096 && md20Base + colArr.offset + colArr.count * 40 <= md20End) {
      for (let i = 0; i < colArr.count; i++) {
        const o = md20Base + colArr.offset + i * 40;
        colors.push({
          color: readTrackHeaderAt(o),
          alpha: readTrackHeaderAt(o + 20),
        });
      }
    }
  }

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

  // Texture Weights / Transparency tracks (20 bytes each: M2Track<int16>, header offset 0x58)
  const textureWeights = [];
  if (md20Base + 0x60 <= md20End) {
    const twArr = readM2Array(buf, md20Base, 0x58);
    if (twArr.count > 0 && twArr.count < 4096 && md20Base + twArr.offset + twArr.count * 20 <= md20End) {
      for (let i = 0; i < twArr.count; i++) {
        textureWeights.push(readTrackHeaderAt(md20Base + twArr.offset + i * 20));
      }
    }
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
  const transparencyLookup = readU16Array(0x90);

  // Attachments (40 bytes each, header offset 0xf0)
  const attachments = [];
  if (md20Base + 0xf8 <= md20End) {
    const attArr = readM2Array(buf, md20Base, 0xf0);
    if (attArr.count > 0 && attArr.count < 512 && md20Base + attArr.offset + attArr.count * 40 <= md20End) {
      for (let i = 0; i < attArr.count; i++) {
        const o = md20Base + attArr.offset + i * 40;
        const id = buf.readUInt32LE(o);
        const bone = buf.readUInt16LE(o + 4);
        const px = buf.readFloatLE(o + 8);
        const py = buf.readFloatLE(o + 12);
        const pz = buf.readFloatLE(o + 16);
        if (Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz)) {
          attachments.push({
            id,
            bone,
            posWow: [px, py, pz],
            pos: wowVecToGltf(px, py, pz),
          });
        }
      }
    }
  }

  // Particle Emitters (modern M2 struct = 492 bytes; older = 476 bytes, header offset 0x128)
  const particleEmitters = [];
  if (md20Base + 0x130 <= md20End) {
    const prtArr = readM2Array(buf, md20Base, 0x128);
    if (prtArr.count > 0 && prtArr.count <= 256) {
      // Determine struct stride (492 for modern M2 v272+, fallback to 476 if needed)
      let stride = version >= 272 ? 492 : 476;
      if (md20Base + prtArr.offset + prtArr.count * stride > md20End) {
        if (md20Base + prtArr.offset + prtArr.count * 476 <= md20End) {
          stride = 476;
        }
      } else if (prtArr.count >= 2 && stride === 492) {
        // Sanity-check second emitter pos/bone; fallback to 476 if 492 yields NaN
        const o1 = md20Base + prtArr.offset + 492;
        const p1x = buf.readFloatLE(o1 + 8);
        const p1y = buf.readFloatLE(o1 + 12);
        const p1z = buf.readFloatLE(o1 + 16);
        if (!Number.isFinite(p1x) || !Number.isFinite(p1y) || !Number.isFinite(p1z) || Math.abs(p1x) > 1000) {
          stride = 476;
        }
      }

      const readTrackFirstFloat = (emOff, relOff, fallback) => {
        if (emOff + relOff + 20 > md20End) return fallback;
        const nVal = buf.readUInt32LE(emOff + relOff + 12);
        const oVal = buf.readUInt32LE(emOff + relOff + 16);
        if (nVal === 0 || nVal > 10000 || md20Base + oVal + 8 > md20End) return fallback;
        const innerN = buf.readUInt32LE(md20Base + oVal);
        const innerO = buf.readUInt32LE(md20Base + oVal + 4);
        if (innerN === 0 || innerN > 10000 || md20Base + innerO + 4 > md20End) return fallback;
        const v = buf.readFloatLE(md20Base + innerO);
        return Number.isFinite(v) ? v : fallback;
      };

      const readFBlockVec3 = (emOff, relOff) => {
        if (emOff + relOff + 16 > md20End) return [];
        const nVal = buf.readUInt32LE(emOff + relOff + 8);
        const oVal = buf.readUInt32LE(emOff + relOff + 12);
        if (nVal === 0 || nVal > 32 || md20Base + oVal + nVal * 12 > md20End) return [];
        const out = [];
        for (let k = 0; k < nVal; k++) {
          const vo = md20Base + oVal + k * 12;
          const x = buf.readFloatLE(vo);
          const y = buf.readFloatLE(vo + 4);
          const z = buf.readFloatLE(vo + 8);
          if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
            out.push([x, y, z]);
          }
        }
        return out;
      };

      const readFBlockVec2 = (emOff, relOff) => {
        if (emOff + relOff + 16 > md20End) return [];
        const nVal = buf.readUInt32LE(emOff + relOff + 8);
        const oVal = buf.readUInt32LE(emOff + relOff + 12);
        if (nVal === 0 || nVal > 32 || md20Base + oVal + nVal * 8 > md20End) return [];
        const out = [];
        for (let k = 0; k < nVal; k++) {
          const vo = md20Base + oVal + k * 8;
          const x = buf.readFloatLE(vo);
          const y = buf.readFloatLE(vo + 4);
          if (Number.isFinite(x) && Number.isFinite(y)) {
            out.push([x, y]);
          }
        }
        return out;
      };

      for (let i = 0; i < prtArr.count; i++) {
        const o = md20Base + prtArr.offset + i * stride;
        if (o + Math.min(stride, 320) > md20End) break;
        const px = buf.readFloatLE(o + 8);
        const py = buf.readFloatLE(o + 12);
        const pz = buf.readFloatLE(o + 16);
        const bone = buf.readUInt16LE(o + 20);
        const blendType = buf.readUInt8(o + 40);
        if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz)) continue;
        if (Math.abs(px) > 500 || Math.abs(py) > 500 || Math.abs(pz) > 500) continue;

        const speed = readTrackFirstFloat(o + 0, 0x034, 0.6);
        const lifespan = readTrackFirstFloat(o + 0, 0x098, 1.0);
        const rate = readTrackFirstFloat(o + 0, 0x0b0, 6.0);
        const colorsRaw = readFBlockVec3(o, 0x104);
        const scalesRaw = readFBlockVec2(o, 0x124);

        const normColor = (c) => {
          const maxC = Math.max(c[0], c[1], c[2]);
          const div = maxC > 1.01 ? 255 : 1;
          return [
            Number(Math.max(0, Math.min(1, c[0] / div)).toFixed(3)),
            Number(Math.max(0, Math.min(1, c[1] / div)).toFixed(3)),
            Number(Math.max(0, Math.min(1, c[2] / div)).toFixed(3)),
          ];
        };

        const color = colorsRaw.length > 0 ? normColor(colorsRaw[0]) : [1, 0.85, 0.55];
        const midColor = colorsRaw.length > 1 ? normColor(colorsRaw[1]) : color;
        let rawScale = 0.15;
        if (scalesRaw.length > 0) {
          const s0 = scalesRaw[Math.min(1, scalesRaw.length - 1)];
          rawScale = (Math.abs(s0[0]) + Math.abs(s0[1])) * 0.5;
          if (!Number.isFinite(rawScale) || rawScale <= 0) rawScale = 0.15;
        }

        particleEmitters.push({
          boneIndex: bone,
          posWow: [px, py, pz],
          pos: wowVecToGltf(px, py, pz),
          color,
          midColor,
          lifespan: Number(Math.max(0.15, Math.min(8.0, Math.abs(lifespan))).toFixed(3)),
          rate: Number(Math.max(0.5, Math.min(60.0, Math.abs(rate))).toFixed(2)),
          speed: Number(Math.max(-25.0, Math.min(25.0, speed)).toFixed(3)),
          scale: Number(Math.max(0.01, Math.min(4.0, rawScale)).toFixed(4)),
          blendType,
        });
      }
    }
  }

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
    boneSrcBuf: buf,
    boneSrcBase: md20Base,
    boneSrcEnd: md20End,
    usesExternalSkel: false,
    version,
    globalLoops,
    sequences,
    bones,
    attachments,
    particleEmitters,
    vertCount,
    vertBase,
    colors,
    textures,
    textureWeights,
    materials,
    boneCombos,
    textureCombos,
    textureCoordCombos,
    transparencyLookup,
    sfid,
    txid,
    afid,
    skid,
  };
}

export function parseSkel(buf) {
  const chunks = {};
  let off = 0;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const sz = buf.readUInt32LE(off + 4);
    const start = off + 8;
    const end = Math.min(buf.length, start + sz);
    chunks[id] = { start, size: end - start, end };
    off = start + sz;
  }

  const globalLoops = [];
  const sequences = [];
  if (chunks.SKS1 && chunks.SKS1.size >= 16) {
    const base = chunks.SKS1.start;
    const end = chunks.SKS1.end;
    const nGlobal = buf.readUInt32LE(base);
    const oGlobal = buf.readUInt32LE(base + 4);
    const nSeq = buf.readUInt32LE(base + 8);
    const oSeq = buf.readUInt32LE(base + 12);
    if (base + oGlobal + nGlobal * 4 <= end) {
      for (let i = 0; i < nGlobal; i++) {
        globalLoops.push(buf.readUInt32LE(base + oGlobal + i * 4));
      }
    }
    if (base + oSeq + nSeq * 64 <= end) {
      for (let i = 0; i < nSeq; i++) {
        const o = base + oSeq + i * 64;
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
    }
  }

  const bones = [];
  let boneSrcBase = 0;
  let boneSrcEnd = 0;
  if (chunks.SKB1 && chunks.SKB1.size >= 8) {
    const base = chunks.SKB1.start;
    const end = chunks.SKB1.end;
    boneSrcBase = base;
    boneSrcEnd = end;
    const nBones = buf.readUInt32LE(base);
    const oBones = buf.readUInt32LE(base + 4);
    if (base + oBones + nBones * 88 <= end) {
      for (let i = 0; i < nBones; i++) {
        const o = base + oBones + i * 88;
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
    }
  }

  const attachments = [];
  if (chunks.SKA1 && chunks.SKA1.size >= 8) {
    const base = chunks.SKA1.start;
    const end = chunks.SKA1.end;
    const nAtt = buf.readUInt32LE(base);
    const oAtt = buf.readUInt32LE(base + 4);
    if (nAtt > 0 && nAtt < 512 && base + oAtt + nAtt * 40 <= end) {
      for (let i = 0; i < nAtt; i++) {
        const o = base + oAtt + i * 40;
        const id = buf.readUInt32LE(o);
        const bone = buf.readUInt16LE(o + 4);
        const px = buf.readFloatLE(o + 8);
        const py = buf.readFloatLE(o + 12);
        const pz = buf.readFloatLE(o + 16);
        if (Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz)) {
          attachments.push({
            id,
            bone,
            posWow: [px, py, pz],
            pos: wowVecToGltf(px, py, pz),
          });
        }
      }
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

  let parentSkelFid = 0;
  if (chunks.SKPD && chunks.SKPD.size >= 12) {
    parentSkelFid = buf.readUInt32LE(chunks.SKPD.start + 8);
  }

  return { buf, globalLoops, sequences, bones, attachments, afid, boneSrcBase, boneSrcEnd, parentSkelFid };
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

function getAnimPayloadSlice(animBuf, preferSkelBones = false) {
  if (!animBuf || animBuf.length < 8) return { buf: animBuf, base: 0, end: animBuf?.length || 0 };
  const magic = animBuf.toString('ascii', 0, 4);
  if (magic === 'AFM2' || magic === 'AFSA' || magic === 'AFSB') {
    let afm2 = null;
    let afsb = null;
    let off = 0;
    while (off + 8 <= animBuf.length) {
      const id = animBuf.toString('ascii', off, off + 4);
      const sz = animBuf.readUInt32LE(off + 4);
      const slice = { buf: animBuf, base: off + 8, end: Math.min(animBuf.length, off + 8 + sz) };
      if (id === 'AFM2') afm2 = slice;
      else if (id === 'AFSB') afsb = slice;
      off += 8 + sz;
    }
    if (preferSkelBones && afsb) return afsb;
    if (afm2) return afm2;
    if (afsb) return afsb;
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

  const hdrBuf = m2.boneSrcBuf || m2.buf;
  const hdrBase = m2.boneSrcBase ?? m2.md20Base;
  const hdrEnd = m2.boneSrcEnd ?? m2.md20End;

  const tsArrOff = hdrBase + track.timestampsOffset + tIdx * 8;
  const valArrOff = hdrBase + track.valuesOffset + tIdx * 8;
  if (tsArrOff + 8 > hdrEnd || valArrOff + 8 > hdrEnd) return null;

  const tsCount = hdrBuf.readUInt32LE(tsArrOff);
  const tsOff = hdrBuf.readUInt32LE(tsArrOff + 4);
  const valCount = hdrBuf.readUInt32LE(valArrOff);
  const valOff = hdrBuf.readUInt32LE(valArrOff + 4);

  const count = Math.min(tsCount, valCount);
  if (count === 0) return null;

  const srcBuf = (!isGlobal && animSlice) ? animSlice.buf : hdrBuf;
  const srcBase = (!isGlobal && animSlice) ? animSlice.base : hdrBase;
  const srcEnd = (!isGlobal && animSlice) ? animSlice.end : hdrEnd;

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

function readScalarShortTrack(m2, track, seqIdx, animSlice) {
  if (!track) return null;
  const isGlobal = track.globalSequence >= 0;
  const tIdx = isGlobal ? 0 : seqIdx;
  if (tIdx < 0 || tIdx >= track.valuesCount) return null;

  const hdrBuf = m2.buf;
  const hdrBase = m2.md20Base;
  const hdrEnd = m2.md20End;

  const valArrOff = hdrBase + track.valuesOffset + tIdx * 8;
  if (valArrOff + 8 > hdrEnd) return null;

  const valCount = hdrBuf.readUInt32LE(valArrOff);
  const valOff = hdrBuf.readUInt32LE(valArrOff + 4);
  if (valCount === 0 || valCount > 100000) return null;

  const srcBuf = (!isGlobal && animSlice) ? animSlice.buf : hdrBuf;
  const srcBase = (!isGlobal && animSlice) ? animSlice.base : hdrBase;
  const srcEnd = (!isGlobal && animSlice) ? animSlice.end : hdrEnd;

  if (srcBase + valOff + valCount * 2 > srcEnd) return null;

  const values = [];
  for (let k = 0; k < valCount; k++) {
    values.push(srcBuf.readInt16LE(srcBase + valOff + k * 2) / 32767);
  }
  return { values, isGlobal };
}

export function findStandSequence(m2) {
  if (!m2.sequences || m2.sequences.length === 0) return null;
  const standCandidates = m2.sequences
    .filter((s) => s.id === 0)
    .sort((a, b) => a.subAnimId - b.subAnimId);
  const chosen = standCandidates[0] || m2.sequences[0];
  return resolveAliasSequence(m2.sequences, chosen);
}

/**
 * Filter out M2 batches that are hidden during the model's `Stand` animation via:
 *   1. `M2Colors[batch.colorIndex].alpha` max <= 0.02
 *   2. `M2TextureWeights[transparencyLookup[batch.textureWeightComboIndex]]` max <= 0.02
 *   3. All vertices of the batch's submesh bound exclusively to bones with zero scale in `Stand`
 *
 * Always falls back to `candidateBatches` if filtering would leave 0 batches.
 */
export async function filterStandVisibleBatches(m2, skin, candidateBatches, fetchCASC) {
  if (!candidateBatches || candidateBatches.length === 0) return { batches: [], hiddenCount: 0, reasons: {} };
  const standSeq = findStandSequence(m2);
  if (!standSeq) return { batches: candidateBatches, hiddenCount: 0, reasons: {} };

  const isInline = Boolean(standSeq.flags & 0x20);
  let m2AnimSlice = null;
  let boneAnimSlice = null;
  if (!isInline && fetchCASC) {
    const afidFid = m2.afid?.get(`${standSeq.id}:${standSeq.subAnimId}`) || 0;
    if (afidFid > 0) {
      try {
        const extBuf = await fetchCASC(afidFid);
        if (extBuf) {
          m2AnimSlice = getAnimPayloadSlice(extBuf, false);
          boneAnimSlice = getAnimPayloadSlice(extBuf, m2.usesExternalSkel);
        }
      } catch { /* ignore external anim fetch failure */ }
    }
  }

  // Precompute zero-scale bones in Stand (and propagate down child bones)
  const zeroScaleBones = new Set();
  if (m2.bones && m2.bones.length > 0) {
    for (let bi = 0; bi < m2.bones.length; bi++) {
      const bone = m2.bones[bi];
      const isGlobalScale = bone.scale.globalSequence >= 0;
      if (!isGlobalScale && !isInline && !boneAnimSlice) continue;
      const sRaw = readTrackKeyframes(m2, bone.scale, standSeq.index, boneAnimSlice, 'scale');
      if (!sRaw || sRaw.values.length === 0) continue;
      let maxComp = 0;
      for (const v of sRaw.values) {
        const m = Math.max(Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2]));
        if (m > maxComp) maxComp = m;
      }
      if (maxComp <= 0.01) {
        zeroScaleBones.add(bi);
      }
    }
    if (zeroScaleBones.size > 0) {
      let changed = true;
      let guard = 0;
      while (changed && guard++ < 16) {
        changed = false;
        for (let bi = 0; bi < m2.bones.length; bi++) {
          if (zeroScaleBones.has(bi)) continue;
          const p = m2.bones[bi].parentBone;
          if (p >= 0 && zeroScaleBones.has(p)) {
            zeroScaleBones.add(bi);
            changed = true;
          }
        }
      }
    }
  }

  const maxBoneIdx = Math.max(0, (m2.bones?.length || 1) - 1);
  const subZeroScaleCache = new Map();
  const isSubmeshZeroScaled = (subIdx) => {
    if (zeroScaleBones.size === 0 || !m2.bones?.length) return false;
    if (subZeroScaleCache.has(subIdx)) return subZeroScaleCache.get(subIdx);
    const sub = skin.submeshes[subIdx];
    if (!sub || sub.indexCount < 3) {
      subZeroScaleCache.set(subIdx, false);
      return false;
    }
    let checkedVerts = 0;
    let allZero = true;
    const end = Math.min(skin.triangleIndices.length, sub.indexStart + sub.indexCount);
    for (let i = sub.indexStart; i < end; i++) {
      const mIdx = skin.vertexLookup[skin.triangleIndices[i]];
      if (mIdx >= m2.vertCount) continue;
      const vo = m2.vertBase + mIdx * 48;
      let hasWeight = false;
      for (let k = 0; k < 4; k++) {
        const w = m2.buf.readUInt8(vo + 12 + k);
        if (w > 0) {
          hasWeight = true;
          const bi = Math.min(maxBoneIdx, m2.buf.readUInt8(vo + 16 + k));
          if (!zeroScaleBones.has(bi)) {
            allZero = false;
            break;
          }
        }
      }
      if (!allZero) break;
      if (hasWeight) checkedVerts++;
    }
    const res = checkedVerts > 0 && allZero;
    subZeroScaleCache.set(subIdx, res);
    return res;
  };

  const kept = [];
  const reasons = { colorAlpha: 0, texWeight: 0, zeroScaleBone: 0 };
  for (const b of candidateBatches) {
    // 1. M2Colors.alpha check
    if (b.colorIndex >= 0 && m2.colors && b.colorIndex < m2.colors.length) {
      const alphaTr = m2.colors[b.colorIndex].alpha;
      if (alphaTr.globalSequence >= 0 || isInline || m2AnimSlice) {
        const aTrack = readScalarShortTrack(m2, alphaTr, standSeq.index, m2AnimSlice);
        if (aTrack && aTrack.values.length > 0 && Math.max(...aTrack.values) <= 0.02) {
          reasons.colorAlpha++;
          continue;
        }
      }
    }
    // 2. M2TextureWeights check
    if (
      b.textureWeightComboIndex >= 0 &&
      m2.transparencyLookup &&
      b.textureWeightComboIndex < m2.transparencyLookup.length
    ) {
      const twIdx = m2.transparencyLookup[b.textureWeightComboIndex];
      if (m2.textureWeights && twIdx < m2.textureWeights.length) {
        const twTr = m2.textureWeights[twIdx];
        if (twTr.globalSequence >= 0 || isInline || m2AnimSlice) {
          const twTrack = readScalarShortTrack(m2, twTr, standSeq.index, m2AnimSlice);
          if (twTrack && twTrack.values.length > 0 && Math.max(...twTrack.values) <= 0.02) {
            reasons.texWeight++;
            continue;
          }
        }
      }
    }
    // 3. Zero-scale bone check
    if (isSubmeshZeroScaled(b.skinSectionIndex)) {
      reasons.zeroScaleBone++;
      continue;
    }
    kept.push(b);
  }

  if (kept.length === 0) {
    return { batches: candidateBatches, hiddenCount: 0, reasons: { colorAlpha: 0, texWeight: 0, zeroScaleBone: 0 } };
  }
  return { batches: kept, hiddenCount: candidateBatches.length - kept.length, reasons };
}

export function filterGeosetSubmeshes(submeshes, geosetOverrides) {
  // geosetOverrides: Map<group (0 for hair, or GeosetIndex + 1), variation (GeosetValue)>
  const groups = new Map();
  const g0Vars = new Set();
  for (const s of submeshes) {
    if (s.skinSectionId === 0) continue;
    const g = Math.floor(s.skinSectionId / 100);
    const v = s.skinSectionId % 100;
    if (g === 0) {
      if (v > 0) g0Vars.add(v);
      continue;
    }
    if (!groups.has(g)) groups.set(g, new Set());
    groups.get(g).add(v);
  }

  const defaultG0Hair = g0Vars.size > 0 ? (g0Vars.has(1) ? 1 : Math.min(...g0Vars)) : 0;

  const allowed = new Set();
  for (const s of submeshes) {
    if (s.skinSectionId === 0) {
      allowed.add(s.index);
      continue;
    }
    const g = Math.floor(s.skinSectionId / 100);
    const v = s.skinSectionId % 100;
    if (g === 0) {
      if (geosetOverrides && geosetOverrides.has(0)) {
        // Explicit hair override (0 hides all hairstyles, e.g. closed helm)
        if (v === geosetOverrides.get(0)) allowed.add(s.index);
      } else if (g0Vars.size > 2) {
        // Playable-race hairstyle list: keep ONLY ONE hairstyle variation
        if (v === defaultG0Hair) allowed.add(s.index);
      } else {
        allowed.add(s.index);
      }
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

  build(sceneNodes, extras = {}, rootExtras = null) {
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

    if (rootExtras && Object.keys(rootExtras).length > 0) {
      gltf.extras = rootExtras;
    }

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
 * Build a rigid glTF mesh for an attached weapon/shoulder M2 (in its own local
 * grip/mount coordinate space) so it can be parented onto a skeleton bone node.
 */
async function buildAttachmentMesh(glb, {
  modelFid,
  textureFid = 0,
  label = 'Attachment',
  fetchCASC,
  maxTextureSize = 512,
  webpQuality = 82,
  texCache,
  matCache,
}) {
  if (!modelFid || modelFid <= 0) return -1;
  try {
    const attM2Buf = await fetchCASC(modelFid);
    if (!attM2Buf) return -1;
    const attM2 = parseM2(attM2Buf);
    if (!attM2.sfid.length) return -1;
    const attSkinBuf = await fetchCASC(attM2.sfid[0]);
    if (!attSkinBuf) return -1;
    const attSkin = parseSkin(attSkinBuf);
    if (!attSkin.batches.length) return -1;

    const resolveAttTexFid = (texIdx) => {
      const t = attM2.textures[texIdx];
      if (!t) return textureFid || 0;
      if (t.type === 2) return textureFid || attM2.txid[texIdx] || 0;
      if (t.type === 0) return attM2.txid[texIdx] || textureFid || 0;
      return attM2.txid[texIdx] || textureFid || 0;
    };

    const attCandidates = attSkin.batches.filter((b) => {
      const sub = attSkin.submeshes[b.skinSectionIndex];
      return Boolean(sub && sub.indexCount >= 3);
    });
    const { batches: attVisibleBatches } = await filterStandVisibleBatches(attM2, attSkin, attCandidates, fetchCASC);

    const usedFids = new Set();
    const attBatchInfo = [];
    for (const b of attVisibleBatches) {
      const sub = attSkin.submeshes[b.skinSectionIndex];
      if (!sub || sub.indexCount < 3) continue;
      const texIdx = b.textureComboIndex < attM2.textureCombos.length ? attM2.textureCombos[b.textureComboIndex] : 0;
      const texDef = attM2.textures[texIdx] || { type: 0, flags: 3 };
      const fid = resolveAttTexFid(texIdx);
      const matDef = attM2.materials[b.materialIndex] || { flags: 0, blendingMode: 0 };
      attBatchInfo.push({ batch: b, sub, texDef, fid, matDef });
      if (fid > 0) usedFids.add(fid);
    }
    if (!attBatchInfo.length) return -1;

    const fidToWebp = new Map();
    await Promise.all([...usedFids].map(async (fid) => {
      const blp = await fetchCASC(fid);
      if (!blp) return;
      try {
        fidToWebp.set(fid, await encodeBlpToWebp(blp, Math.min(maxTextureSize, 512), webpQuality));
      } catch { /* skip bad blp */ }
    }));

    const vMap = new Map();
    const pos = [];
    const norm = [];
    const uv0 = [];
    const intern = (mIdx) => {
      const ex = vMap.get(mIdx);
      if (ex !== undefined) return ex;
      const ni = vMap.size;
      vMap.set(mIdx, ni);
      const vo = attM2.vertBase + mIdx * 48;
      const [gx, gy, gz] = wowVecToGltf(attM2.buf.readFloatLE(vo), attM2.buf.readFloatLE(vo + 4), attM2.buf.readFloatLE(vo + 8));
      pos.push(gx, gy, gz);
      const [gnx, gny, gnz] = wowVecToGltf(attM2.buf.readFloatLE(vo + 20), attM2.buf.readFloatLE(vo + 24), attM2.buf.readFloatLE(vo + 28));
      const nl = Math.hypot(gnx, gny, gnz) || 1;
      norm.push(gnx / nl, gny / nl, gnz / nl);
      uv0.push(attM2.buf.readFloatLE(vo + 32), attM2.buf.readFloatLE(vo + 36));
      return ni;
    };

    const primsByMat = new Map();
    for (const info of attBatchInfo) {
      const blend = info.matDef.blendingMode;
      const matFlags = info.matDef.flags;
      const wrapS = (info.texDef.flags & 0x01) ? 10497 : 33071;
      const wrapT = (info.texDef.flags & 0x02) ? 10497 : 33071;
      const matKey = `att:${info.fid}:${blend}:${matFlags}:${wrapS}:${wrapT}`;
      let matIdx = matCache.get(matKey);
      if (matIdx === undefined) {
        let gltfTexIdx = -1;
        if (fidToWebp.has(info.fid)) {
          const tKey = `${info.fid}:${wrapS}:${wrapT}`;
          gltfTexIdx = texCache.get(tKey);
          if (gltfTexIdx === undefined) {
            gltfTexIdx = glb.addWebpTexture(fidToWebp.get(info.fid).buffer, wrapS, wrapT);
            texCache.set(tKey, gltfTexIdx);
          }
        }
        const isAdd = blend >= 3;
        const texInfo = fidToWebp.get(info.fid);
        const alphaMode = isAdd ? 'BLEND' : blend === 0 ? 'OPAQUE' : blend === 1 ? 'MASK' : (texInfo && !texInfo.hasTransparency ? 'OPAQUE' : 'BLEND');
        const pbr = {
          baseColorFactor: [1, 1, 1, 1],
          metallicFactor: isAdd ? 0.0 : 0.22,
          roughnessFactor: isAdd ? 1.0 : 0.58,
        };
        if (gltfTexIdx >= 0) pbr.baseColorTexture = { index: gltfTexIdx, texCoord: 0 };
        const matObj = {
          name: `att_mat_${glb.materials.length}_b${blend}`,
          pbrMetallicRoughness: pbr,
          alphaMode,
          doubleSided: Boolean((matFlags & 0x04) || blend >= 1),
        };
        if (alphaMode === 'MASK') matObj.alphaCutoff = 0.5;
        if (isAdd) {
          matObj.extras = { m2Blend: 'add' };
          matObj.emissiveFactor = [1, 1, 1];
          if (gltfTexIdx >= 0) matObj.emissiveTexture = { index: gltfTexIdx, texCoord: 0 };
        }
        matIdx = glb.materials.length;
        glb.materials.push(matObj);
        matCache.set(matKey, matIdx);
      }
      if (!primsByMat.has(matIdx)) primsByMat.set(matIdx, []);
      const idxList = primsByMat.get(matIdx);
      const start = info.sub.indexStart;
      const end = Math.min(attSkin.triangleIndices.length, start + info.sub.indexCount);
      for (let i = start; i + 2 < end; i += 3) {
        const m0 = attSkin.vertexLookup[attSkin.triangleIndices[i]];
        const m1 = attSkin.vertexLookup[attSkin.triangleIndices[i + 1]];
        const m2v = attSkin.vertexLookup[attSkin.triangleIndices[i + 2]];
        if (m0 >= attM2.vertCount || m1 >= attM2.vertCount || m2v >= attM2.vertCount) continue;
        const v0 = intern(m0), v1 = intern(m1), v2 = intern(m2v);
        if (v0 === v1 || v1 === v2 || v2 === v0) continue;
        idxList.push(v0, v1, v2);
      }
    }

    if (vMap.size === 0) return -1;
    const posAcc = glb.addAccessor(new Float32Array(pos), 5126, 'VEC3', { target: 34962, computeMinMax: true });
    const normAcc = glb.addAccessor(new Float32Array(norm), 5126, 'VEC3', { target: 34962 });
    const uv0Acc = glb.addAccessor(new Float32Array(uv0), 5126, 'VEC2', { target: 34962 });
    const prims = [];
    for (const [matIdx, indices] of primsByMat) {
      if (indices.length < 3) continue;
      const useU32 = vMap.size > 65535;
      const idxAcc = glb.addAccessor(
        useU32 ? new Uint32Array(indices) : new Uint16Array(indices),
        useU32 ? 5125 : 5123,
        'SCALAR',
        { target: 34963 },
      );
      prims.push({
        attributes: { POSITION: posAcc, NORMAL: normAcc, TEXCOORD_0: uv0Acc },
        indices: idxAcc,
        material: matIdx,
        mode: 4,
      });
    }
    if (!prims.length) return -1;
    const meshIdx = glb.meshes.length;
    glb.meshes.push({ name: label, primitives: prims });
    return meshIdx;
  } catch {
    return -1;
  }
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
 * @param {object|null} [opts.humanoidInfo] - Phase 2 humanoid baked skin, cape, equipment & weapons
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
    humanoidInfo = null,
    skipSubmeshes = null,
    fetchCASC,
    maxTextureSize = 1024,
    webpQuality = 85,
  } = opts;

  const m2Buf = await fetchCASC(m2FileDataId);
  if (!m2Buf) throw new Error(`Failed to fetch M2 FileDataID ${m2FileDataId}`);
  const m2 = parseM2(m2Buf);

  // Phase 2: Load external `.skel` (SKID) for modern HD playable-race humanoid bosses
  if (m2.skid > 0 && (m2.bones.length === 0 || m2.sequences.length === 0 || m2.attachments.length === 0)) {
    try {
      const skelBuf = await fetchCASC(m2.skid);
      if (skelBuf && skelBuf.length >= 16) {
        const skel = parseSkel(skelBuf);
        if (m2.bones.length === 0 && skel.bones.length > 0) {
          m2.bones = skel.bones;
          m2.boneSrcBuf = skel.buf;
          m2.boneSrcBase = skel.boneSrcBase;
          m2.boneSrcEnd = skel.boneSrcEnd;
          m2.usesExternalSkel = true;
        }
        if (m2.sequences.length === 0 && skel.sequences.length > 0) {
          m2.sequences = skel.sequences;
          m2.globalLoops = skel.globalLoops;
        }
        if (m2.attachments.length === 0 && skel.attachments.length > 0) {
          m2.attachments = skel.attachments;
        }
        for (const [k, v] of skel.afid) {
          if (!m2.afid.has(k)) m2.afid.set(k, v);
        }
        // If child .skel delegates animations to a parent skeleton via SKPD, follow once
        if (skel.parentSkelFid > 0 && (m2.sequences.length === 0 || m2.afid.size === 0)) {
          const parentBuf = await fetchCASC(skel.parentSkelFid);
          if (parentBuf && parentBuf.length >= 16) {
            const pSkel = parseSkel(parentBuf);
            if (m2.sequences.length === 0 && pSkel.sequences.length > 0) {
              m2.sequences = pSkel.sequences;
              m2.globalLoops = pSkel.globalLoops;
            }
            if (m2.attachments.length === 0 && pSkel.attachments.length > 0) {
              m2.attachments = pSkel.attachments;
            }
            for (const [k, v] of pSkel.afid) {
              if (!m2.afid.has(k)) m2.afid.set(k, v);
            }
          }
        }
      }
    } catch {
      // Non-fatal: proceed with whatever bones/attachments are available
    }
  }

  if (!m2.sfid.length) {
    throw new Error(`M2 ${m2FileDataId} has no SFID skin entries`);
  }

  // ALWAYS use LOD0 skin (`sfid[0]`): switching to `sfid[1]` on high-poly HD humanoids
  // causes misaligned vertex indices and exploded triangles!
  const skinBuf = await fetchCASC(m2.sfid[0]);
  if (!skinBuf) throw new Error(`Failed to fetch SKIN FileDataID ${m2.sfid[0]}`);
  const skin = parseSkin(skinBuf);

  // Merge humanoid equipment geoset overrides with CreatureDisplayInfoGeosetData
  const effectiveGeosets = new Map();
  if (humanoidInfo?.equipmentGeosets) {
    for (const [g, v] of humanoidInfo.equipmentGeosets) effectiveGeosets.set(g, v);
  }
  if (geosetOverrides) {
    for (const [g, v] of geosetOverrides) effectiveGeosets.set(g, v);
  }
  // Skip hair when a closed helm attachment (attachmentId 11) is present unless explicitly overridden
  if (
    !effectiveGeosets.has(0) &&
    humanoidInfo?.attachments?.some((a) => a.attachmentId === 11 && a.hidesHair)
  ) {
    effectiveGeosets.set(0, 0);
  }

  // Filter submeshes by CreatureDisplayInfoGeosetData + humanoid equipment geosets (and deduplicated hair)
  const allowedSubmeshes = filterGeosetSubmeshes(skin.submeshes, effectiveGeosets);
  const skipSet = skipSubmeshes ? new Set(skipSubmeshes) : null;

  // Collect geoset-allowed batches
  const geosetBatches = skin.batches.filter((b) => {
    if (!allowedSubmeshes.has(b.skinSectionIndex)) return false;
    if (skipSet && skipSet.has(b.skinSectionIndex)) return false;
    const sub = skin.submeshes[b.skinSectionIndex];
    if (!sub || sub.indexCount < 3) return false;
    return true;
  });

  if (geosetBatches.length === 0) {
    throw new Error(`No renderable batches after geoset filtering for ${bossName}`);
  }

  // Filter out batches hidden during Stand via M2Colors.alpha, M2TextureWeights, or zero-scale bones
  const standVis = await filterStandVisibleBatches(m2, skin, geosetBatches, fetchCASC);
  const activeBatches = standVis.batches;

  // Resolve required BLP texture FileDataIDs (with Phase 2 humanoid baked skin & cape support)
  const bakedSkinFid = humanoidInfo?.bakedSkinFid || 0;
  const capeTextureFid = humanoidInfo?.capeTextureFid || 0;
  function resolveTextureFid(texIdx) {
    const tex = m2.textures[texIdx];
    if (!tex) return bakedSkinFid || 0;
    if (tex.type === 1) return bakedSkinFid || textureVariations[0] || m2.txid[texIdx] || 0;
    if (tex.type === 2) return capeTextureFid || m2.txid[texIdx] || textureVariations[0] || bakedSkinFid || 0;
    if (tex.type === 6) return m2.txid[texIdx] || bakedSkinFid || 0;
    if (tex.type === 8) return bakedSkinFid || m2.txid[texIdx] || 0;
    if (tex.type === 11) return textureVariations[0] || bakedSkinFid || m2.txid[texIdx] || 0;
    if (tex.type === 12) return textureVariations[1] || textureVariations[0] || bakedSkinFid || m2.txid[texIdx] || 0;
    if (tex.type === 13) return textureVariations[2] || textureVariations[0] || bakedSkinFid || m2.txid[texIdx] || 0;
    if (tex.type === 14) return textureVariations[3] || m2.txid[texIdx] || 0;
    if (tex.type === 0) return m2.txid[texIdx] || 0;
    return m2.txid[texIdx] || bakedSkinFid || textureVariations[0] || 0;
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

  // Fetch & decode BLPs -> WebP in parallel
  const glb = new GlbBuilder();
  const fidToWebp = new Map();
  await Promise.all([...usedTexKeys.keys()].map(async (fid) => {
    const blpBuf = await fetchCASC(fid);
    if (!blpBuf) return;
    try {
      const encoded = await encodeBlpToWebp(blpBuf, effectiveMaxTex, webpQuality);
      fidToWebp.set(fid, encoded);
    } catch {
      // Skip malformed/unsupported BLP gracefully
    }
  }));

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

  // Phase 2: Merge attached weapon / shoulder M2 meshes onto their attachment bones
  let attachedCount = 0;
  if (hasBones && humanoidInfo?.attachments?.length && m2.attachments?.length) {
    const attById = new Map();
    for (const a of m2.attachments) {
      if (!attById.has(a.id)) attById.set(a.id, a);
    }
    for (const eq of humanoidInfo.attachments) {
      const m2Att = attById.get(eq.attachmentId);
      if (!m2Att || m2Att.bone >= m2.bones.length) continue;
      const attMeshIdx = await buildAttachmentMesh(glb, {
        modelFid: eq.modelFid,
        textureFid: eq.textureFid || 0,
        label: eq.label || `Att_${eq.attachmentId}`,
        fetchCASC,
        maxTextureSize: Math.min(maxTextureSize, 512),
        webpQuality,
        texCache,
        matCache,
      });
      if (attMeshIdx < 0) continue;
      const hostBone = m2.bones[m2Att.bone];
      const hostBoneNodeIdx = boneNodeIndices[m2Att.bone];
      // Local offset relative to host bone pivot in glTF space
      const localTx = [
        m2Att.pos[0] - hostBone.pivot[0],
        m2Att.pos[1] - hostBone.pivot[1],
        m2Att.pos[2] - hostBone.pivot[2],
      ];
      const attNodeIdx = glb.nodes.length;
      const attNode = {
        name: eq.label || `attachment_${eq.attachmentId}`,
        mesh: attMeshIdx,
        translation: localTx,
      };
      if (typeof eq.scale === 'number' && Number.isFinite(eq.scale) && eq.scale > 0 && Math.abs(eq.scale - 1) > 1e-4) {
        attNode.scale = [eq.scale, eq.scale, eq.scale];
      }
      glb.nodes.push(attNode);
      const hostNode = glb.nodes[hostBoneNodeIdx];
      if (!hostNode.children) hostNode.children = [];
      hostNode.children.push(attNodeIdx);
      attachedCount++;
    }
  }

  // Curated Skeletal Animations (parallel external .anim pre-fetch)
  const animationMeta = [];
  if (hasBones && m2.sequences.length > 0) {
    const selected = selectCuratedSequences(m2);
    const extAnimBufs = new Map();
    await Promise.all(
      selected
        .filter((sel) => !sel.isInline && sel.afidFid > 0)
        .map(async (sel) => {
          const buf = await fetchCASC(sel.afidFid);
          if (buf) extAnimBufs.set(sel.afidFid, buf);
        }),
    );

    for (const sel of selected) {
      let animSlice = null;
      if (!sel.isInline && sel.afidFid > 0) {
        const extBuf = extAnimBufs.get(sel.afidFid);
        if (extBuf) animSlice = getAnimPayloadSlice(extBuf, m2.usesExternalSkel);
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

  // Phase 3: Extract lightweight M2 Particle Emitter descriptors (up to 16 per model, grounded & clamped)
  const m2Emitters = [];
  if (m2.particleEmitters?.length) {
    const maxScale = Math.max(0.08, Math.min(4.0, height * 0.25));
    const maxCoord = Math.max(radius * 3.0, 20.0);
    for (const em of m2.particleEmitters) {
      if (m2Emitters.length >= 16) break;
      const boneIndex = hasBones
        ? Math.max(0, Math.min(m2.bones.length - 1, em.boneIndex))
        : 0;
      const gx = em.pos[0] + groundOffsetX;
      const gy = em.pos[1] + groundOffsetY;
      const gz = em.pos[2] + groundOffsetZ;
      if (!Number.isFinite(gx) || !Number.isFinite(gy) || !Number.isFinite(gz)) continue;
      if (Math.abs(gx) > maxCoord || Math.abs(gy) > maxCoord * 2 || Math.abs(gz) > maxCoord) continue;
      m2Emitters.push({
        boneIndex,
        boneName: `bone_${boneIndex}`,
        pos: [Number(gx.toFixed(4)), Number(gy.toFixed(4)), Number(gz.toFixed(4))],
        color: em.color,
        midColor: em.midColor,
        lifespan: em.lifespan,
        rate: em.rate,
        speed: em.speed,
        scale: Number(Math.max(0.01, Math.min(maxScale, em.scale)).toFixed(4)),
        blendType: em.blendType,
      });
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

  const assetExtras = {
    bossId,
    bossName,
    m2FileDataId,
    m2Version: m2.version,
  };
  const rootExtras = {};
  if (m2Emitters.length > 0) {
    assetExtras.m2Emitters = m2Emitters;
    rootExtras.m2Emitters = m2Emitters;
  }

  const glbBuffer = glb.build([rootNodeIdx], assetExtras, rootExtras);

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
      hiddenBatches: standVis.hiddenCount,
      attachedMeshes: attachedCount,
      m2Emitters: m2Emitters.length,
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
