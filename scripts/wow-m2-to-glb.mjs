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

async function encodeBlpToWebp(blpBuf, maxDim = 1024, quality = 86, { premultiplyAlphaForEmissive = false, stripAlpha = false } = {}) {
  const { width, height, rgba } = decodeBLP2(blpBuf);
  let transparentPixels = 0;
  let litPixels = 0;
  const totalPixels = width * height;
  for (let i = 0; i < rgba.length; i += 4) {
    const a = rgba[i + 3];
    if (a < 245) transparentPixels++;
    if (rgba[i] > 10 || rgba[i + 1] > 10 || rgba[i + 2] > 10) litPixels++;
  }
  const hasTransparency = !stripAlpha && totalPixels > 0 && (transparentPixels / totalPixels) > 0.005;
  const hasGlowPixels = totalPixels > 0 && (litPixels / totalPixels) > 0.0004;

  let pipeline;
  if (stripAlpha) {
    // Opaque WoW BLPs often store gloss/spec/env masks in alpha.
    // Dropping alpha BEFORE resize & WebP prevents sharp premultiplication darkening
    // and libwebp transparent-pixel RGB zeroing (black 16x16 macroblocks).
    const rgb = new Uint8Array(totalPixels * 3);
    for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
      rgb[j] = rgba[i];
      rgb[j + 1] = rgba[i + 1];
      rgb[j + 2] = rgba[i + 2];
    }
    pipeline = sharp(Buffer.from(rgb.buffer, rgb.byteOffset, rgb.byteLength), {
      raw: { width, height, channels: 3 },
    });
  } else {
    let outRgba = rgba;
    if (premultiplyAlphaForEmissive && hasTransparency) {
      outRgba = new Uint8Array(rgba.length);
      let premulLit = 0;
      for (let i = 0; i < rgba.length; i += 4) {
        const a = rgba[i + 3] / 255;
        const r = Math.round(rgba[i] * a);
        const g = Math.round(rgba[i + 1] * a);
        const b = Math.round(rgba[i + 2] * a);
        outRgba[i] = r;
        outRgba[i + 1] = g;
        outRgba[i + 2] = b;
        outRgba[i + 3] = 255;
        if (r > 10 || g > 10 || b > 10) premulLit++;
      }
      if (totalPixels === 0 || (premulLit / totalPixels) <= 0.0004) {
        return { buffer: null, width: 0, height: 0, hasTransparency: false, hasGlowPixels: false };
      }
    }

    pipeline = sharp(Buffer.from(outRgba.buffer, outRgba.byteOffset, outRgba.byteLength), {
      raw: { width, height, channels: 4 },
    });
  }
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
    hasGlowPixels,
  };
}

/**
 * Determine whether a multi-texture M2 batch uses a 2nd texture as a multiplicative color/alpha mask
 * (e.g. Alysrazor's flame wings shaderId 0x4014 Combiners_Mod_Mod2x, Beledar's glowing runes 0x4011
 * Combiners_Mod_Mod, EdgeFade dual-UV VFX 0x8015 / 0x8021).
 * Returns `{ slot, scale, multiplyAlpha, uvSlot }` or `null`.
 */
export function getMaskTextureInfo(batch, m2) {
  const tc = batch?.textureCount || 0;
  if (tc < 2) return null;
  const sid = batch.shaderId || 0;
  let scale = 1.0;
  let multiplyAlpha = true;
  let defaultUvSlot = 1;

  if (sid & 0x8000) {
    // Modern shader table IDs that modulate T1 * T2 on dual UVs (NOT T1_Env reflections)
    if (sid === 32789) {
      // 0x8015: Diffuse_EdgeFade_T1_T2 / Mod_Mod2x
      scale = 2.0;
      multiplyAlpha = true;
      defaultUvSlot = 1;
    } else if (sid === 32801) {
      // 0x8021: Diffuse_T1_T2 / Mod_Mod
      scale = 1.0;
      multiplyAlpha = true;
      defaultUvSlot = 1;
    } else {
      return null;
    }
  } else {
    // Bit-encoded M2 shader_id: low 3 bits = T2 combiner op; 0x4000 = dual-UV T1_T2
    const t2Op = sid & 0x07;
    if (t2Op === 1) {
      // Combiners_*_Mod (0x4011, 0x4001)
      scale = 1.0;
      multiplyAlpha = true;
    } else if (t2Op === 4) {
      // Combiners_*_Mod2x (0x4014, 0x4004)
      scale = 2.0;
      multiplyAlpha = true;
    } else if (t2Op === 6) {
      // Combiners_*_Mod2xNA (0x4016, 0x4006)
      scale = 2.0;
      multiplyAlpha = false;
    } else {
      return null;
    }
    const hasExplicitCoord = m2?.textureCoordCombos?.length > (batch.textureCoordComboIndex + 1);
    if (!(sid & 0x4000) && !hasExplicitCoord) {
      return null;
    }
    defaultUvSlot = (sid & 0x4000) ? 1 : 0;
  }

  let uvSlot = defaultUvSlot;
  if (
    m2?.textureCoordCombos?.length > 0 &&
    batch.textureCoordComboIndex + 1 < m2.textureCoordCombos.length
  ) {
    const raw = m2.textureCoordCombos[batch.textureCoordComboIndex + 1];
    if (raw < 0) return null; // env-mapped slot
    uvSlot = raw === 1 ? 1 : 0;
  }
  return { slot: 1, scale, multiplyAlpha, uvSlot };
}

/**
 * Determine whether a multi-texture M2 batch carries a dedicated emissive glow texture
 * (as opposed to an environment reflection map like shaderId 32768 / 14 / 30).
 * Returns `{ slot, premultiplyAlpha }` or `null`.
 */
export function getEmissiveTextureInfo(batch, m2) {
  const tc = batch?.textureCount || 0;
  if (tc < 2) return null;
  const sid = batch.shaderId || 0;
  let slot = -1;
  let premultiplyAlpha = true;

  if (sid & 0x8000) {
    // Modern M2 shader table IDs (WoWDev M2/Rendering#Shaders):
    // 0x8003 (32771), 0x8011 (32785): 3-tex (diffuse + envmap + additive glow in slot 2)
    if ((sid === 32771 || sid === 32785) && tc >= 3) {
      slot = 2;
      premultiplyAlpha = true;
    } else if (
      // 2-tex additive glow combiners: Opaque_AddAlpha, Mod_AddAlpha, Opaque_AddAlpha_Alpha, etc.
      sid === 32773 || sid === 32774 || sid === 32778 || sid === 32782 || sid === 32783
    ) {
      slot = 1;
      premultiplyAlpha = true;
    } else {
      return null;
    }
  } else {
    // Classic bit-encoded M2 shader_id (e.g. shaderId 7 = Opaque_AddNA -> boneguardglow.blp,
    // shaderId 19 = Mod_Add -> *_glow.blp, shaderId 23 = Mod_AddNA).
    const t2Op = sid & 0x07;
    if (!(sid & 0x4000) && (t2Op === 7 || t2Op === 3)) {
      slot = 1;
      premultiplyAlpha = t2Op === 3;
    } else {
      return null;
    }
  }

  if (slot < 0) return null;
  // Never treat environment-mapped UV slots (-1) as emissive maps
  if (
    m2?.textureCoordCombos?.length > 0 &&
    batch.textureCoordComboIndex + slot < m2.textureCoordCombos.length &&
    m2.textureCoordCombos[batch.textureCoordComboIndex + slot] < 0
  ) {
    return null;
  }
  return { slot, premultiplyAlpha };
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

      const readFBlockU16 = (emOff, relOff) => {
        if (emOff + relOff + 16 > md20End) return [];
        const nVal = buf.readUInt32LE(emOff + relOff + 8);
        const oVal = buf.readUInt32LE(emOff + relOff + 12);
        if (nVal === 0 || nVal > 32 || md20Base + oVal + nVal * 2 > md20End) return [];
        const out = [];
        for (let k = 0; k < nVal; k++) {
          out.push(buf.readUInt16LE(md20Base + oVal + k * 2) / 32767);
        }
        return out;
      };

      for (let i = 0; i < prtArr.count; i++) {
        const o = md20Base + prtArr.offset + i * stride;
        if (o + Math.min(stride, 320) > md20End) break;
        const pFlags = buf.readUInt32LE(o + 4);
        const px = buf.readFloatLE(o + 8);
        const py = buf.readFloatLE(o + 12);
        const pz = buf.readFloatLE(o + 16);
        const bone = buf.readUInt16LE(o + 20);
        const rawTexIndex = buf.readUInt16LE(o + 22);
        // Modern M2 multi-texture particles (flags & 0x10000000) pack 3 x 5-bit texture indices in uint16
        const textureIndex = ((pFlags & 0x10000000) || rawTexIndex >= textures.length)
          ? (rawTexIndex & 0x1f)
          : rawTexIndex;
        const blendType = buf.readUInt8(o + 40);
        const emitterType = buf.readUInt8(o + 41);
        const tileRows = Math.max(1, Math.min(16, buf.readUInt16LE(o + 48) || 1));
        const tileCols = Math.max(1, Math.min(16, buf.readUInt16LE(o + 50) || 1));
        if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz)) continue;
        if (Math.abs(px) > 500 || Math.abs(py) > 500 || Math.abs(pz) > 500) continue;

        const speed = readTrackFirstFloat(o + 0, 0x034, 0.0);
        const speedVary = readTrackFirstFloat(o + 0, 0x048, 0.0);
        const verticalRange = readTrackFirstFloat(o + 0, 0x05c, 0.0);
        const horizontalRange = readTrackFirstFloat(o + 0, 0x070, 0.0);
        const gravity = readTrackFirstFloat(o + 0, 0x084, 0.0);
        const lifespan = readTrackFirstFloat(o + 0, 0x098, 1.0);
        const rate = readTrackFirstFloat(o + 0, 0x0b0, 6.0);
        const areaLength = readTrackFirstFloat(o + 0, 0x0c8, 0.0);
        const areaWidth = readTrackFirstFloat(o + 0, 0x0dc, 0.0);
        const colorsRaw = readFBlockVec3(o, 0x104);
        const alphasRaw = readFBlockU16(o, 0x114);
        const scalesRaw = readFBlockVec2(o, 0x124);
        const drag = o + 0x178 <= md20End ? buf.readFloatLE(o + 0x174) : 0;
        const baseSpin = o + 0x17c <= md20End ? buf.readFloatLE(o + 0x178) : 0;
        const spin = o + 0x184 <= md20End ? buf.readFloatLE(o + 0x180) : 0;
        const enabledIn = o + 0x1dc <= md20End ? readTrackHeaderAt(o + 0x1c8) : null;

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
        const endColor = colorsRaw.length > 2 ? normColor(colorsRaw[2]) : midColor;

        const normScalePair = (s) => {
          const v = (Math.abs(s[0]) + Math.abs(s[1])) * 0.5;
          return Number.isFinite(v) && v > 0 ? Number(Math.max(0.01, Math.min(6.0, v)).toFixed(4)) : 0.15;
        };
        const scaleStart = scalesRaw.length > 0 ? normScalePair(scalesRaw[0]) : 0.15;
        const scaleMid = scalesRaw.length > 1 ? normScalePair(scalesRaw[1]) : scaleStart;
        const scaleEnd = scalesRaw.length > 2 ? normScalePair(scalesRaw[2]) : scaleMid;
        const rawScale = scaleMid;

        // WoW BlendAdd (blendType=4) uses alpha=0 for pure additive glow and alpha=1 for luminous smoke
        const maxAlpha = alphasRaw.length > 0 ? Math.max(...alphasRaw) : 0;
        const pureAdditiveAlpha = maxAlpha <= 0.01 && blendType >= 3;
        const alphaCurve = pureAdditiveAlpha
          ? [0.0, 0.92, 0.0]
          : alphasRaw.length >= 3
            ? [
                Number(Math.max(0, Math.min(1, alphasRaw[0])).toFixed(3)),
                Number(Math.max(0, Math.min(1, alphasRaw[1])).toFixed(3)),
                Number(Math.max(0, Math.min(1, alphasRaw[2])).toFixed(3)),
              ]
            : alphasRaw.length === 2
              ? [
                  Number(Math.max(0, Math.min(1, alphasRaw[0])).toFixed(3)),
                  Number(Math.max(0, Math.min(1, (alphasRaw[0] + alphasRaw[1]) * 0.5)).toFixed(3)),
                  Number(Math.max(0, Math.min(1, alphasRaw[1])).toFixed(3)),
                ]
              : [0.0, 0.85, 0.0];

        particleEmitters.push({
          flags: pFlags,
          boneIndex: bone,
          textureIndex,
          posWow: [px, py, pz],
          pos: wowVecToGltf(px, py, pz),
          color,
          midColor,
          endColor,
          alphas: alphaCurve,
          pureAdditive: pureAdditiveAlpha,
          lifespan: Number(Math.max(0.15, Math.min(8.0, Math.abs(lifespan))).toFixed(3)),
          rate: Number(Math.max(0.5, Math.min(60.0, Math.abs(rate))).toFixed(2)),
          speed: Number(Math.max(-25.0, Math.min(25.0, speed)).toFixed(3)),
          speedVary: Number(Math.max(0, Math.min(20.0, Math.abs(speedVary))).toFixed(3)),
          verticalRange: Number(Math.max(0, Math.min(Math.PI * 2, Math.abs(verticalRange))).toFixed(3)),
          horizontalRange: Number(Math.max(0, Math.min(Math.PI * 2, Math.abs(horizontalRange))).toFixed(3)),
          gravity: Number(Math.max(-40.0, Math.min(40.0, gravity)).toFixed(3)),
          area: [
            Number(Math.max(0, Math.min(12.0, Math.abs(areaLength))).toFixed(3)),
            Number(Math.max(0, Math.min(12.0, Math.abs(areaWidth))).toFixed(3)),
          ],
          scale: rawScale,
          scales: [scaleStart, scaleMid, scaleEnd],
          drag: Number.isFinite(drag) ? Number(Math.max(0, Math.min(20, Math.abs(drag))).toFixed(3)) : 0,
          baseSpin: Number.isFinite(baseSpin) ? Number(Math.max(-20, Math.min(20, baseSpin)).toFixed(3)) : 0,
          spin: Number.isFinite(spin) ? Number(Math.max(-20, Math.min(20, spin)).toFixed(3)) : 0,
          blendType,
          emitterType,
          rows: tileRows,
          cols: tileCols,
          enabledIn,
        });
      }
    }
  }

  // Chunks: SFID, TXID, AFID, SKID, PFID, PFDC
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
  const pfid = chunks.PFID && chunks.PFID.size >= 4 ? buf.readUInt32LE(chunks.PFID.start) : 0;
  const pfdcBuf = chunks.PFDC && chunks.PFDC.size >= 16
    ? buf.subarray(chunks.PFDC.start, chunks.PFDC.start + chunks.PFDC.size)
    : null;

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
    pfid,
    pfdcBuf,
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

/**
 * Parse WoW M2 physics data (embedded `PFDC` chunk or external `PFID` `.phys` file)
 * into glTF-space dynamic gravity/spring bone chains + kinematic capsule/sphere colliders.
 * Drives realistic in-game gravity, inertia, and body collision for hair, cloaks, tabards, and chains.
 */
export function parsePhys(physBuf, m2) {
  if (!physBuf || physBuf.length < 16 || !m2?.bones?.length) return null;

  const chunks = {};
  let off = 0;
  while (off + 8 <= physBuf.length) {
    const rawId = physBuf.toString('ascii', off, off + 4);
    const sz = physBuf.readUInt32LE(off + 4);
    const start = off + 8;
    const end = Math.min(physBuf.length, start + sz);
    if (rawId !== '\0\0\0\0') {
      // PHYS files store reversed FourCC tags (e.g. "4YDB" -> "BDY4", "NIOJ" -> "JOIN", "SPAC" -> "CAPS")
      const id = rawId.split('').reverse().join('');
      chunks[id] = { start, size: end - start, end };
    }
    if (sz === 0 && rawId === '\0\0\0\0') break;
    off = start + sz;
  }

  // 1. Parse rigid bodies (BDY4=48B, BDY3=44B, BDY2=40B, BODY=36B)
  const bdySpec = chunks.BDY4
    ? { chunk: chunks.BDY4, stride: 48 }
    : chunks.BDY3
      ? { chunk: chunks.BDY3, stride: 44 }
      : chunks.BDY2
        ? { chunk: chunks.BDY2, stride: 40 }
        : chunks.BODY
          ? { chunk: chunks.BODY, stride: 36 }
          : null;
  if (!bdySpec || bdySpec.chunk.size < bdySpec.stride) return null;

  const bodies = [];
  const bdyCount = Math.floor(bdySpec.chunk.size / bdySpec.stride);
  for (let i = 0; i < bdyCount; i++) {
    const o = bdySpec.chunk.start + i * bdySpec.stride;
    const type = physBuf.readUInt16LE(o); // 0 = kinematic collider/anchor, 1 = dynamic physics bone
    const boneIndex = physBuf.readUInt16LE(o + 2);
    const px = physBuf.readFloatLE(o + 4);
    const py = physBuf.readFloatLE(o + 8);
    const pz = physBuf.readFloatLE(o + 12);
    const shapeIndex = physBuf.readUInt16LE(o + 16);
    const shapeCount = physBuf.readUInt16LE(o + 18);
    const drag = bdySpec.stride >= 28 ? physBuf.readFloatLE(o + 24) : 0.6;
    const gravityScale = bdySpec.stride >= 32 ? physBuf.readFloatLE(o + 28) : 1.0;
    const linearDamping = bdySpec.stride >= 36 ? physBuf.readFloatLE(o + 32) : 6.0;
    const angularDamping = bdySpec.stride >= 40 ? physBuf.readFloatLE(o + 36) : linearDamping;
    const windScale = bdySpec.stride >= 44 ? physBuf.readFloatLE(o + 40) : 0.05;
    bodies.push({
      index: i,
      type,
      boneIndex,
      posWow: [px, py, pz],
      shapeIndex,
      shapeCount,
      drag: Number.isFinite(drag) ? Math.max(0.05, Math.min(5, drag)) : 0.6,
      gravityScale: Number.isFinite(gravityScale) ? Math.max(-2, Math.min(4, gravityScale)) : 1.0,
      damping: Number.isFinite(angularDamping) ? Math.max(0.5, Math.min(25, angularDamping)) : 6.0,
      windScale: Number.isFinite(windScale) ? Math.max(0, Math.min(2, windScale)) : 0.05,
    });
  }

  // 2. Parse shapes (SHP2=32B, SHAP=28B), capsules (CAPS=28B), spheres (SPHS=16B)
  const shpSpec = chunks.SHP2
    ? { chunk: chunks.SHP2, stride: 32 }
    : chunks.SHAP
      ? { chunk: chunks.SHAP, stride: 28 }
      : null;
  const shapes = [];
  if (shpSpec) {
    const cnt = Math.floor(shpSpec.chunk.size / shpSpec.stride);
    for (let i = 0; i < cnt; i++) {
      const o = shpSpec.chunk.start + i * shpSpec.stride;
      shapes.push({
        shapeType: physBuf.readInt16LE(o), // 0=box, 1=capsule, 2=sphere, 3=polytope
        shapeIndex: physBuf.readInt16LE(o + 2),
      });
    }
  }

  const capsules = [];
  if (chunks.CAPS && chunks.CAPS.size >= 28) {
    const cnt = Math.floor(chunks.CAPS.size / 28);
    for (let i = 0; i < cnt; i++) {
      const o = chunks.CAPS.start + i * 28;
      const p1Wow = [physBuf.readFloatLE(o), physBuf.readFloatLE(o + 4), physBuf.readFloatLE(o + 8)];
      const p2Wow = [physBuf.readFloatLE(o + 12), physBuf.readFloatLE(o + 16), physBuf.readFloatLE(o + 20)];
      const r = physBuf.readFloatLE(o + 24);
      if (p1Wow.every(Number.isFinite) && p2Wow.every(Number.isFinite) && Number.isFinite(r) && r > 0.002 && r < 5) {
        capsules.push({ p1: wowVecToGltf(...p1Wow), p2: wowVecToGltf(...p2Wow), radius: r });
      } else {
        capsules.push(null);
      }
    }
  }

  const spheres = [];
  if (chunks.SPHS && chunks.SPHS.size >= 16) {
    const cnt = Math.floor(chunks.SPHS.size / 16);
    for (let i = 0; i < cnt; i++) {
      const o = chunks.SPHS.start + i * 16;
      const cWow = [physBuf.readFloatLE(o), physBuf.readFloatLE(o + 4), physBuf.readFloatLE(o + 8)];
      const r = physBuf.readFloatLE(o + 12);
      if (cWow.every(Number.isFinite) && Number.isFinite(r) && r > 0.002 && r < 5) {
        spheres.push({ center: wowVecToGltf(...cWow), radius: r });
      } else {
        spheres.push(null);
      }
    }
  }

  // Extract kinematic capsule & sphere colliders (up to 24 per model)
  const colliders = [];
  const seenColliderKeys = new Set();
  for (const body of bodies) {
    if (body.type !== 0 || body.boneIndex >= m2.bones.length) continue;
    const count = Math.max(1, body.shapeCount || 1);
    for (let s = 0; s < count; s++) {
      const sh = shapes[body.shapeIndex + s];
      if (!sh) continue;
      if (sh.shapeType === 1 && capsules[sh.shapeIndex]) {
        const cap = capsules[sh.shapeIndex];
        const key = `c:${body.boneIndex}:${sh.shapeIndex}`;
        if (seenColliderKeys.has(key)) continue;
        seenColliderKeys.add(key);
        colliders.push({
          boneIndex: body.boneIndex,
          boneName: `bone_${body.boneIndex}`,
          kind: 'capsule',
          p1: cap.p1.map((n) => Number(n.toFixed(4))),
          p2: cap.p2.map((n) => Number(n.toFixed(4))),
          radius: Number(cap.radius.toFixed(4)),
        });
      } else if (sh.shapeType === 2 && spheres[sh.shapeIndex]) {
        const sph = spheres[sh.shapeIndex];
        const key = `s:${body.boneIndex}:${sh.shapeIndex}`;
        if (seenColliderKeys.has(key)) continue;
        seenColliderKeys.add(key);
        colliders.push({
          boneIndex: body.boneIndex,
          boneName: `bone_${body.boneIndex}`,
          kind: 'sphere',
          p1: sph.center.map((n) => Number(n.toFixed(4))),
          radius: Number(sph.radius.toFixed(4)),
        });
      }
      if (colliders.length >= 24) break;
    }
    if (colliders.length >= 24) break;
  }

  // 3. Parse joints (JOIN=16B, SHJ2=124B / SHOJ=116B, WLJ3=116B / WLJ2=112B / WELJ=108B, REV2=120B / REVJ=112B)
  const shjSpec = chunks.SHJ2
    ? { chunk: chunks.SHJ2, stride: 124, coneOff: 104, freqOff: 112 }
    : chunks.SHOJ
      ? { chunk: chunks.SHOJ, stride: 116, coneOff: 104, freqOff: 112 }
      : null;
  const wljSpec = chunks.WLJ3
    ? { chunk: chunks.WLJ3, stride: 116, freqOff: 96 }
    : chunks.WLJ2
      ? { chunk: chunks.WLJ2, stride: 112, freqOff: 96 }
      : chunks.WELJ
        ? { chunk: chunks.WELJ, stride: 108, freqOff: 96 }
        : null;
  const revSpec = chunks.REV2
    ? { chunk: chunks.REV2, stride: 120, loOff: 96, hiOff: 100, freqOff: 108 }
    : chunks.REVJ
      ? { chunk: chunks.REVJ, stride: 112, loOff: 96, hiOff: 100, freqOff: 108 }
      : null;

  const jointByChildBody = new Map();
  if (chunks.JOIN && chunks.JOIN.size >= 16) {
    const jCnt = Math.floor(chunks.JOIN.size / 16);
    for (let i = 0; i < jCnt; i++) {
      const o = chunks.JOIN.start + i * 16;
      const b1 = physBuf.readUInt32LE(o);
      const b2 = physBuf.readUInt32LE(o + 4);
      const jType = physBuf.readUInt16LE(o + 12);
      const jIdx = physBuf.readUInt16LE(o + 14);
      if (b1 >= bodies.length || b2 >= bodies.length) continue;

      let maxAngleDeg = 48;
      let stiffness = 0;
      let skipRotational = false;
      if (jType === 1 && shjSpec && (jIdx + 1) * shjSpec.stride <= shjSpec.chunk.size) {
        const so = shjSpec.chunk.start + jIdx * shjSpec.stride;
        const cone = physBuf.readFloatLE(so + shjSpec.coneOff);
        if (Number.isFinite(cone)) {
          if (cone <= 0.1) {
            maxAngleDeg = 0;
            skipRotational = true;
          } else {
            // Preserve authentic Blizzard cone limits up to 175° (e.g. Lor'themar's 120° ponytail root)
            maxAngleDeg = Math.max(5, Math.min(175, cone));
          }
        }
        const freq = shjSpec.freqOff + 4 <= shjSpec.stride ? physBuf.readFloatLE(so + shjSpec.freqOff) : 0;
        if (Number.isFinite(freq) && freq > 0.001 && freq < 100) {
          stiffness = Math.max(0.04, Math.min(0.65, freq * 0.14));
        } else {
          // Pure gravity-driven spherical joint (motorFrequencyHz === 0): no artificial upward return spring
          stiffness = 0;
        }
      } else if (jType === 2 && wljSpec && (jIdx + 1) * wljSpec.stride <= wljSpec.chunk.size) {
        const freq = physBuf.readFloatLE(wljSpec.chunk.start + jIdx * wljSpec.stride + wljSpec.freqOff);
        if (Number.isFinite(freq) && freq > 0 && freq < 100) {
          // Soft weld spring: higher frequency -> tighter return-to-rest stiffness
          stiffness = Math.max(0.08, Math.min(0.65, freq * 0.18));
          maxAngleDeg = Math.max(15, Math.min(65, 58 - freq * 3.5));
        } else {
          stiffness = 0.14;
        }
      } else if (jType === 3 && revSpec && (jIdx + 1) * revSpec.stride <= revSpec.chunk.size) {
        const so = revSpec.chunk.start + jIdx * revSpec.stride;
        const lo = physBuf.readFloatLE(so + revSpec.loOff);
        const hi = physBuf.readFloatLE(so + revSpec.hiOff);
        const span = Math.max(
          Number.isFinite(lo) ? Math.abs(lo) : 0,
          Number.isFinite(hi) ? Math.abs(hi) : 0,
        );
        if (span <= 0.1) {
          maxAngleDeg = 0;
          skipRotational = true;
        } else {
          maxAngleDeg = Math.max(5, Math.min(175, span));
        }
        const freq = revSpec.freqOff + 4 <= revSpec.stride ? physBuf.readFloatLE(so + revSpec.freqOff) : 0;
        if (Number.isFinite(freq) && freq > 0.001 && freq < 100) {
          stiffness = Math.max(0.04, Math.min(0.65, freq * 0.14));
        } else {
          stiffness = 0;
        }
      } else if (jType === 4) {
        // Prismatic (linear-slide) joint (e.g. Iridikron's floating stone plates): 0 rotational DOF
        maxAngleDeg = 0;
        skipRotational = true;
      }
      jointByChildBody.set(b2, { parentBody: b1, jType, maxAngleDeg, stiffness, skipRotational });
    }
  }

  // Build weighted vertex centroids for dynamic leaf bones so tip segments know their exact drape length/direction
  const dynamicBodyByBone = new Map();
  for (const body of bodies) {
    if (body.type === 1 && body.boneIndex < m2.bones.length) {
      dynamicBodyByBone.set(body.boneIndex, body);
    }
  }
  if (dynamicBodyByBone.size === 0) return null;

  const boneVertSum = new Map();
  if (m2.vertCount > 0 && m2.buf) {
    const maxBoneIdx = m2.bones.length - 1;
    for (let vi = 0; vi < m2.vertCount; vi++) {
      const vo = m2.vertBase + vi * 48;
      for (let k = 0; k < 4; k++) {
        const w = m2.buf.readUInt8(vo + 12 + k);
        if (w < 64) continue;
        const bi = Math.min(maxBoneIdx, m2.buf.readUInt8(vo + 16 + k));
        if (!dynamicBodyByBone.has(bi)) continue;
        const px = m2.buf.readFloatLE(vo);
        const py = m2.buf.readFloatLE(vo + 4);
        const pz = m2.buf.readFloatLE(vo + 8);
        const [gx, gy, gz] = wowVecToGltf(px, py, pz);
        let acc = boneVertSum.get(bi);
        if (!acc) {
          acc = { x: 0, y: 0, z: 0, w: 0 };
          boneVertSum.set(bi, acc);
        }
        const wf = w / 255;
        acc.x += gx * wf;
        acc.y += gy * wf;
        acc.z += gz * wf;
        acc.w += wf;
      }
    }
  }

  // Group dynamic bones into parent -> child chains ordered top-down
  const childDynByParentBone = new Map();
  const dynNodes = [];
  for (const body of bodies) {
    if (body.type !== 1 || body.boneIndex >= m2.bones.length) continue;
    const bone = m2.bones[body.boneIndex];
    const joint = jointByChildBody.get(body.index);
    if (joint?.skipRotational) continue;
    const parentBody = joint ? bodies[joint.parentBody] : null;
    const parentBoneIndex = parentBody && parentBody.boneIndex < m2.bones.length
      ? parentBody.boneIndex
      : bone.parentBone;
    if (parentBoneIndex < 0 || parentBoneIndex >= m2.bones.length || parentBoneIndex === body.boneIndex) continue;

    if (!childDynByParentBone.has(parentBoneIndex)) childDynByParentBone.set(parentBoneIndex, []);
    childDynByParentBone.get(parentBoneIndex).push(body.boneIndex);

    dynNodes.push({
      body,
      boneIndex: body.boneIndex,
      parentBoneIndex,
      maxAngleDeg: joint?.maxAngleDeg ?? 48,
      stiffness: joint?.stiffness ?? 0,
    });
  }

  const dynNodeByBone = new Map(dynNodes.map((n) => [n.boneIndex, n]));
  const roots = dynNodes.filter((n) => !dynNodeByBone.has(n.parentBoneIndex));
  const visited = new Set();
  const orderedNodes = [];

  function walkChain(node) {
    if (!node || visited.has(node.boneIndex)) return;
    visited.add(node.boneIndex);
    const bone = m2.bones[node.boneIndex];
    const kids = childDynByParentBone.get(node.boneIndex) || [];

    // Compute segment vector (bone pivot -> child bone pivot, or weighted vertex centroid for leaf tips)
    let dx = 0;
    let dy = -0.18;
    let dz = 0;
    if (kids.length > 0) {
      let sx = 0;
      let sy = 0;
      let sz = 0;
      for (const kIdx of kids) {
        const kp = m2.bones[kIdx].pivot;
        sx += kp[0] - bone.pivot[0];
        sy += kp[1] - bone.pivot[1];
        sz += kp[2] - bone.pivot[2];
      }
      dx = sx / kids.length;
      dy = sy / kids.length;
      dz = sz / kids.length;
    } else {
      const cent = boneVertSum.get(node.boneIndex);
      if (cent && cent.w > 0.5) {
        dx = cent.x / cent.w - bone.pivot[0];
        dy = cent.y / cent.w - bone.pivot[1];
        dz = cent.z / cent.w - bone.pivot[2];
      } else {
        const pp = m2.bones[node.parentBoneIndex].pivot;
        dx = (bone.pivot[0] - pp[0]) * 0.75;
        dy = (bone.pivot[1] - pp[1]) * 0.75;
        dz = (bone.pivot[2] - pp[2]) * 0.75;
      }
    }
    const len = Math.hypot(dx, dy, dz);
    const boneLength = Number(Math.max(0.05, Math.min(2.5, len > 1e-4 ? len : 0.18)).toFixed(4));
    const restDir = len > 1e-4
      ? [Number((dx / len).toFixed(4)), Number((dy / len).toFixed(4)), Number((dz / len).toFixed(4))]
      : [0, -1, 0];

    orderedNodes.push({
      boneIndex: node.boneIndex,
      boneName: `bone_${node.boneIndex}`,
      parentBoneIndex: node.parentBoneIndex,
      parentBoneName: `bone_${node.parentBoneIndex}`,
      gravityScale: Number(node.body.gravityScale.toFixed(3)),
      damping: Number(node.body.damping.toFixed(2)),
      drag: Number(node.body.drag.toFixed(3)),
      windScale: Number(node.body.windScale.toFixed(3)),
      maxAngleDeg: Number(node.maxAngleDeg.toFixed(1)),
      stiffness: Number(node.stiffness.toFixed(3)),
      boneLength,
      restDir,
      isRoot: !dynNodeByBone.has(node.parentBoneIndex),
    });

    for (const kIdx of kids) {
      walkChain(dynNodeByBone.get(kIdx));
    }
  }

  for (const r of roots) walkChain(r);
  for (const n of dynNodes) walkChain(n);
  if (orderedNodes.length === 0) return null;

  return {
    bones: orderedNodes,
    colliders,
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

// Optional character customization groups that default to OFF (0) on playable-race humanoids
// unless explicitly selected via CreatureDisplayInfoOption or CreatureDisplayInfoGeosetData.
const HUMANOID_OPT_IN_GROUPS = new Set([
  1, 2, 3,    // Facial hair / beards / mustaches / tusks
  16,         // Nose/ear accessories / tusks
  17,         // Class/race eye glow (Death Knight cyan, Demon Hunter fel, etc.)
  35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 47, // Shadowlands+ jewelry, piercings, vines, blindfolds, Allied details (46 = Dracthyr wings!)
]);

// Equipment & race-specific optional groups on playable-race humanoids whose "bare/none" state is v=1
// (absent in HD M2s — must NOT fall back to minV like 802/902/1002/1102/1202/1502 or Night Elf 1902 DH blindfold).
const HUMANOID_EQUIP_V1_ONLY_GROUPS = new Set([8, 9, 10, 11, 12, 15, 19]);

export function filterGeosetSubmeshes(submeshes, geosetOverrides, opts = {}) {
  // geosetOverrides: Map<group (0 for hair, or GeosetIndex + 1), variation (GeosetValue)>
  const { isHumanoid = false, hasEyeTexture = true } = opts;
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
    // Group 51 on HD character models is a zero-UV sphere-mapped eye reflection layer
    if (isHumanoid && g === 51) {
      continue;
    }
    if (geosetOverrides && geosetOverrides.has(g)) {
      if (v === geosetOverrides.get(g)) allowed.add(s.index);
      continue;
    }
    const vars = groups.get(g);
    if (isHumanoid) {
      // Group 32 = Shadowlands+ HD Face: 3201 is the headless neck stump (~100 tris),
      // while 3202 is the default full HD head/face (~1800 tris).
      if (g === 32) {
        if (vars && vars.has(2)) {
          if (v === 2) allowed.add(s.index);
        } else if (vars && vars.has(1)) {
          if (v === 1) allowed.add(s.index);
        } else if (vars) {
          if (v === Math.min(...vars)) allowed.add(s.index);
        }
        continue;
      }
      // Group 7 = Ears: 702 is standard ears when present (701 is hidden/short)
      if (g === 7) {
        if (vars && vars.has(2)) {
          if (v === 2) allowed.add(s.index);
        } else if (vars && vars.has(1)) {
          if (v === 1) allowed.add(s.index);
        }
        continue;
      }
      // Group 33 = HD Eyes: only render when an actual eye texture (texType=19) was resolved
      if (g === 33) {
        if (hasEyeTexture && v === 1) allowed.add(s.index);
        continue;
      }
      // Optional customization groups (beards, jewelry, DK eye glow, etc.) stay OFF unless chosen
      if (HUMANOID_OPT_IN_GROUPS.has(g)) {
        continue;
      }
      // Optional armor groups (sleeves, kneepads, collar, pants, tabard, cape) default strictly to v=1
      if (HUMANOID_EQUIP_V1_ONLY_GROUPS.has(g)) {
        if (v === 1) allowed.add(s.index);
        continue;
      }
    }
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

const FLIGHT_CLIP_CATEGORIES = [
  { name: 'FlyStand', ids: [229, 548, 148, 38] },
  { name: 'FlyForward', ids: [233, 234, 551, 552, 553, 554, 42] },
  { name: 'FlyFast', ids: [234, 233, 555, 556, 5] },
  { name: 'Run', ids: [5, 4] },
];

function resolveAliasSequence(sequences, seq) {
  let curr = seq;
  let guard = 0;
  while ((curr.flags & 0x40) && curr.aliasNext < sequences.length && guard++ < 8) {
    curr = sequences[curr.aliasNext];
  }
  return curr;
}

function selectCuratedSequences(m2, { includeFlightAnims = false } = {}) {
  const chosen = [];
  const usedSeqIndices = new Set();
  const categories = includeFlightAnims
    ? [...CURATED_CLIP_CATEGORIES, ...FLIGHT_CLIP_CATEGORIES]
    : CURATED_CLIP_CATEGORIES;

  for (const cat of categories) {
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
  if (!modelFid || modelFid <= 0) return { meshIdx: -1, emitters: [] };
  try {
    const attM2Buf = await fetchCASC(modelFid);
    if (!attM2Buf) return { meshIdx: -1, emitters: [] };
    const attM2 = parseM2(attM2Buf);
    if (!attM2.sfid.length) return { meshIdx: -1, emitters: [] };
    const attSkinBuf = await fetchCASC(attM2.sfid[0]);
    if (!attSkinBuf) return { meshIdx: -1, emitters: [] };
    const attSkin = parseSkin(attSkinBuf);
    if (!attSkin.batches.length) return { meshIdx: -1, emitters: [] };

    const resolveAttTexFid = (texIdx) => {
      const t = attM2.textures[texIdx];
      if (!t) return textureFid || 0;
      if (t.type === 2 || t.type === 11 || t.type === 12) return textureFid || attM2.txid[texIdx] || 0;
      if (t.type === 0) return attM2.txid[texIdx] || textureFid || 0;
      return attM2.txid[texIdx] || textureFid || 0;
    };

    const attCandidates = attSkin.batches.filter((b) => {
      const sub = attSkin.submeshes[b.skinSectionIndex];
      return Boolean(sub && sub.indexCount >= 3);
    });
    const { batches: attVisibleBatches } = await filterStandVisibleBatches(attM2, attSkin, attCandidates, fetchCASC);

    const attBaseSubmeshes = new Set();
    for (const b of attVisibleBatches) {
      if (b.materialLayer === 0) attBaseSubmeshes.add(b.skinSectionIndex);
    }

    const usedTexKeys = new Map();
    const usedEmissiveFids = new Map();
    const attBatchInfo = [];
    for (const b of attVisibleBatches) {
      const sub = attSkin.submeshes[b.skinSectionIndex];
      if (!sub || sub.indexCount < 3) continue;
      const matDef = attM2.materials[b.materialIndex] || { flags: 0, blendingMode: 0 };
      if (b.materialLayer > 0 && attBaseSubmeshes.has(b.skinSectionIndex) && (matDef.blendingMode === 5 || matDef.blendingMode === 6)) {
        continue;
      }
      const texIdx = b.textureComboIndex < attM2.textureCombos.length ? attM2.textureCombos[b.textureComboIndex] : 0;
      const texDef = attM2.textures[texIdx] || { type: 0, flags: 3 };
      const fid = resolveAttTexFid(texIdx);
      let emissiveFid = 0;
      let emissivePremul = true;
      const emInfo = getEmissiveTextureInfo(b, attM2);
      if (emInfo && b.textureComboIndex + emInfo.slot < attM2.textureCombos.length) {
        const emTexIdx = attM2.textureCombos[b.textureComboIndex + emInfo.slot];
        const resolvedEm = resolveAttTexFid(emTexIdx);
        if (resolvedEm > 0 && resolvedEm !== fid) {
          emissiveFid = resolvedEm;
          emissivePremul = emInfo.premultiplyAlpha;
          usedEmissiveFids.set(`${emissiveFid}:${emissivePremul ? 1 : 0}`, { fid: emissiveFid, premul: emissivePremul });
        }
      }
      let maskFid = 0;
      let maskScale = 1.0;
      let maskAlpha = true;
      let maskUvSlot = 1;
      let maskTexDef = texDef;
      if (emissiveFid === 0) {
        const mInfo = getMaskTextureInfo(b, attM2);
        if (mInfo && b.textureComboIndex + mInfo.slot < attM2.textureCombos.length) {
          const mTexIdx = attM2.textureCombos[b.textureComboIndex + mInfo.slot];
          const resolvedMask = resolveAttTexFid(mTexIdx);
          if (resolvedMask > 0) {
            maskFid = resolvedMask;
            maskScale = mInfo.scale;
            maskAlpha = mInfo.multiplyAlpha;
            maskUvSlot = mInfo.uvSlot;
            maskTexDef = attM2.textures[mTexIdx] || texDef;
          }
        }
      }
      const isOpaque = matDef.blendingMode === 0;
      attBatchInfo.push({ batch: b, sub, texDef, fid, emissiveFid, emissivePremul, maskFid, maskScale, maskAlpha, maskUvSlot, maskTexDef, matDef });
      if (fid > 0) usedTexKeys.set(`${fid}:${isOpaque ? 1 : 0}`, { fid, stripAlpha: isOpaque });
      if (maskFid > 0) {
        const maskOpaque = isOpaque || !maskAlpha;
        usedTexKeys.set(`${maskFid}:${maskOpaque ? 1 : 0}`, { fid: maskFid, stripAlpha: maskOpaque });
      }
    }
    if (!attBatchInfo.length) return { meshIdx: -1, emitters: [] };

    const fidToWebp = new Map();
    const emKeyToWebp = new Map();
    await Promise.all([
      ...[...usedTexKeys.entries()].map(async ([key, { fid, stripAlpha }]) => {
        const blp = await fetchCASC(fid);
        if (!blp) return;
        try {
          fidToWebp.set(key, await encodeBlpToWebp(blp, Math.min(maxTextureSize, 512), webpQuality, { stripAlpha }));
        } catch { /* skip bad blp */ }
      }),
      ...[...usedEmissiveFids.entries()].map(async ([key, { fid, premul }]) => {
        const blp = await fetchCASC(fid);
        if (!blp) return;
        try {
          const enc = await encodeBlpToWebp(blp, Math.min(maxTextureSize, 512), webpQuality, {
            premultiplyAlphaForEmissive: premul,
          });
          if (enc.buffer && enc.hasGlowPixels) emKeyToWebp.set(key, enc);
        } catch { /* skip bad blp */ }
      }),
    ]);

    const vMap = new Map();
    const pos = [];
    const norm = [];
    const uv0 = [];
    const uv1 = [];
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
      uv1.push(attM2.buf.readFloatLE(vo + 40), attM2.buf.readFloatLE(vo + 44));
      return ni;
    };

    const primsByMat = new Map();
    for (const info of attBatchInfo) {
      const blend = info.matDef.blendingMode;
      const isOpaque = blend === 0;
      const matFlags = info.matDef.flags;
      const wrapS = (info.texDef.flags & 0x01) ? 10497 : 33071;
      const wrapT = (info.texDef.flags & 0x02) ? 10497 : 33071;
      const emKey = info.emissiveFid > 0 ? `${info.emissiveFid}:${info.emissivePremul ? 1 : 0}` : '';
      const baseTexMapKey = `${info.fid}:${isOpaque ? 1 : 0}`;
      const maskOpaque = isOpaque || !info.maskAlpha;
      const maskTexMapKey = info.maskFid > 0 ? `${info.maskFid}:${maskOpaque ? 1 : 0}` : '';
      const maskKey = info.maskFid > 0 ? `${maskTexMapKey}:${info.maskUvSlot}:${info.maskScale}:${info.maskAlpha ? 1 : 0}` : '';
      const matKey = `att:${baseTexMapKey}:${emKey}:${maskKey}:${blend}:${matFlags}:${wrapS}:${wrapT}`;
      let matIdx = matCache.get(matKey);
      if (matIdx === undefined) {
        let gltfTexIdx = -1;
        if (fidToWebp.has(baseTexMapKey)) {
          const tKey = `${baseTexMapKey}:${wrapS}:${wrapT}`;
          gltfTexIdx = texCache.get(tKey);
          if (gltfTexIdx === undefined) {
            gltfTexIdx = glb.addWebpTexture(fidToWebp.get(baseTexMapKey).buffer, wrapS, wrapT);
            texCache.set(tKey, gltfTexIdx);
          }
        }
        let maskGltfTexIdx = -1;
        if (maskTexMapKey && fidToWebp.has(maskTexMapKey)) {
          const mWrapS = (info.maskTexDef?.flags & 0x01) ? 10497 : 33071;
          const mWrapT = (info.maskTexDef?.flags & 0x02) ? 10497 : 33071;
          const mTexKey = `${maskTexMapKey}:${mWrapS}:${mWrapT}`;
          maskGltfTexIdx = texCache.get(mTexKey);
          if (maskGltfTexIdx === undefined) {
            maskGltfTexIdx = glb.addWebpTexture(fidToWebp.get(maskTexMapKey).buffer, mWrapS, mWrapT);
            texCache.set(mTexKey, maskGltfTexIdx);
          }
        }
        let emGltfTexIdx = -1;
        if (emKey && emKeyToWebp.has(emKey)) {
          const tKey = `em:${emKey}:${wrapS}:${wrapT}`;
          emGltfTexIdx = texCache.get(tKey);
          if (emGltfTexIdx === undefined) {
            emGltfTexIdx = glb.addWebpTexture(emKeyToWebp.get(emKey).buffer, wrapS, wrapT);
            texCache.set(tKey, emGltfTexIdx);
          }
        }
        const isAdd = blend === 3 || blend === 4 || blend === 7;
        const texInfo = fidToWebp.get(baseTexMapKey);
        const maskTexInfo = maskTexMapKey ? fidToWebp.get(maskTexMapKey) : null;
        const hasAnyTransparency = Boolean(
          (texInfo && texInfo.hasTransparency) ||
          (maskTexInfo && info.maskAlpha && maskTexInfo.hasTransparency)
        );
        const alphaMode = isAdd ? 'BLEND' : blend === 0 ? 'OPAQUE' : blend === 1 ? 'MASK' : (hasAnyTransparency ? 'BLEND' : 'OPAQUE');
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
        } else if (emGltfTexIdx >= 0) {
          matObj.extras = { m2Emissive: 'glowMap' };
          matObj.emissiveFactor = [1, 1, 1];
          matObj.emissiveTexture = { index: emGltfTexIdx, texCoord: 0 };
        } else if (matFlags & 0x01) {
          matObj.extras = { m2Emissive: 'unlit' };
          matObj.emissiveFactor = [0.65, 0.65, 0.65];
          if (gltfTexIdx >= 0) matObj.emissiveTexture = { index: gltfTexIdx, texCoord: 0 };
        }
        if (maskGltfTexIdx >= 0) {
          matObj.extras = {
            ...(matObj.extras || {}),
            m2Tex2: {
              index: maskGltfTexIdx,
              texCoord: info.maskUvSlot,
              scale: info.maskScale,
              alpha: info.maskAlpha,
            },
          };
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

    if (vMap.size === 0) return { meshIdx: -1, emitters: [] };
    const posAcc = glb.addAccessor(new Float32Array(pos), 5126, 'VEC3', { target: 34962, computeMinMax: true });
    const normAcc = glb.addAccessor(new Float32Array(norm), 5126, 'VEC3', { target: 34962 });
    const uv0Acc = glb.addAccessor(new Float32Array(uv0), 5126, 'VEC2', { target: 34962 });
    const hasAttUv1 = attBatchInfo.some((b) => b.maskFid > 0 && b.maskUvSlot === 1);
    const uv1Acc = hasAttUv1 ? glb.addAccessor(new Float32Array(uv1), 5126, 'VEC2', { target: 34962 }) : -1;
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
      const attributes = { POSITION: posAcc, NORMAL: normAcc, TEXCOORD_0: uv0Acc };
      if (hasAttUv1) attributes.TEXCOORD_1 = uv1Acc;
      prims.push({
        attributes,
        indices: idxAcc,
        material: matIdx,
        mode: 4,
      });
    }
    if (!prims.length) return { meshIdx: -1, emitters: [] };
    const meshIdx = glb.meshes.length;
    glb.meshes.push({ name: label, primitives: prims });

    // Extract weapon/shoulder particle emitters (e.g. Bryntroll, Frostmourne, Sulfuras, Warglaives)
    const emitters = [];
    if (attM2.particleEmitters?.length) {
      for (const em of attM2.particleEmitters.slice(0, 6)) {
        const texFid = attM2.txid[em.textureIndex] || 0;
        emitters.push({
          ...em,
          boneName: label,
          texFid,
          isAttachmentEmitter: true,
        });
      }
    }
    return { meshIdx, emitters };
  } catch {
    return { meshIdx: -1, emitters: [] };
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
 * @param {boolean} [opts.includeFlightAnims=false]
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
    uprightWeapon = false,
    rotateYDeg = 0,
    fetchCASC,
    maxTextureSize = 1024,
    webpQuality = 85,
    includeFlightAnims = false,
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

  const isHumanoid = Boolean(humanoidInfo && (humanoidInfo.extId > 0 || humanoidInfo.bakedSkinFid > 0));
  const customTextures = humanoidInfo?.customTextures || null;
  const hasEyeTexture = Boolean(customTextures && customTextures.get(19) > 0);

  // Merge humanoid equipment & customization geoset overrides with CreatureDisplayInfoGeosetData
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

  // Filter submeshes by CreatureDisplayInfoGeosetData + humanoid equipment/customization geosets
  const allowedSubmeshes = filterGeosetSubmeshes(skin.submeshes, effectiveGeosets, {
    isHumanoid,
    hasEyeTexture,
  });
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

  // Resolve required BLP texture FileDataIDs (with humanoid baked skin, customization textures & DF/TWW skin 4)
  const bakedSkinFid = humanoidInfo?.bakedSkinFid || 0;
  const capeTextureFid = humanoidInfo?.capeTextureFid || 0;
  const hairTextureFid = humanoidInfo?.hairTextureFid || 0;
  function resolveTextureFid(texIdx) {
    const tex = m2.textures[texIdx];
    if (!tex) return bakedSkinFid || 0;
    if (tex.type === 0) return m2.txid[texIdx] || textureVariations[texIdx] || 0;
    if (tex.type === 1) return bakedSkinFid || textureVariations[0] || m2.txid[texIdx] || 0;
    if (tex.type === 2) return capeTextureFid || (uprightWeapon && textureVariations[0]) || m2.txid[texIdx] || (!isHumanoid ? textureVariations[0] : 0) || 0;
    // Type 5 = MonsterSkin4 (Dragonflight/TWW/Midnight 4th TextureVariationFileDataID_3)
    if (tex.type === 5) return textureVariations[3] || m2.txid[texIdx] || 0;
    // Character customization texture slots (Hair=6, Fur/Extra=8, Eyes=19, Jewelry=20, Tattoos/Dracthyr=7,9,10,25,26)
    // NEVER fall back to bakedSkinFid (body/armor atlas), which would splatter armor onto hair/eyes/face!
    if (tex.type === 6) return (customTextures?.get(6) || 0) || hairTextureFid || m2.txid[texIdx] || 0;
    if (tex.type === 7 || tex.type === 8 || tex.type === 9 || tex.type === 10 || tex.type === 19 || tex.type === 20 || tex.type === 25 || tex.type === 26) {
      return (customTextures?.get(tex.type) || 0) || m2.txid[texIdx] || 0;
    }
    if (tex.type === 11) return textureVariations[0] || m2.txid[texIdx] || 0;
    if (tex.type === 12) return textureVariations[1] || m2.txid[texIdx] || textureVariations[0] || 0;
    if (tex.type === 13) return textureVariations[2] || m2.txid[texIdx] || textureVariations[0] || 0;
    if (tex.type === 14) return textureVariations[3] || m2.txid[texIdx] || textureVariations[0] || 0;
    return (customTextures?.get(tex.type) || 0) || m2.txid[texIdx] || (!isHumanoid ? textureVariations[0] : 0) || 0;
  }

  // Track base (materialLayer === 0) batches per submesh to prune non-emissive Mod/Mod2x reflection overlays
  // and identical-texture duplicate layers that z-fight in glTF.
  const baseLayerFidBySub = new Map();
  for (const b of activeBatches) {
    if (b.materialLayer === 0) {
      const texIdx = b.textureComboIndex < m2.textureCombos.length ? m2.textureCombos[b.textureComboIndex] : 0;
      const fid = resolveTextureFid(texIdx);
      if (fid > 0 && !baseLayerFidBySub.has(b.skinSectionIndex)) {
        baseLayerFidBySub.set(b.skinSectionIndex, fid);
      }
    }
  }

  // Gather unique (fid, wrapS, wrapT) textures & multi-texture glow maps referenced by active batches
  const usedTexKeys = new Map();
  const usedEmissiveKeys = new Map();
  const rawBatchInfo = [];
  for (const b of activeBatches) {
    const texIdx = b.textureComboIndex < m2.textureCombos.length ? m2.textureCombos[b.textureComboIndex] : 0;
    const texDef = m2.textures[texIdx] || { type: 0, flags: 3 };
    const fid = resolveTextureFid(texIdx);
    const matDef = m2.materials[b.materialIndex] || { flags: 0, blendingMode: 0 };
    const blend = matDef.blendingMode;
    // Skip materialLayer > 0 sphere-mapped Mod/Mod2x (5/6) overlays and exact-duplicate same-texture alpha passes
    // on submeshes that already have a textured base layer.
    if (b.materialLayer > 0 && baseLayerFidBySub.has(b.skinSectionIndex)) {
      if (blend === 5 || blend === 6) continue;
      if ((blend === 0 || blend === 2) && fid > 0 && fid === baseLayerFidBySub.get(b.skinSectionIndex)) continue;
    }
    const uvSlot = b.textureCoordComboIndex < m2.textureCoordCombos.length
      ? m2.textureCoordCombos[b.textureCoordComboIndex]
      : 0;

    // Detect dedicated 2nd/3rd-slot M2 emissive glow texture (e.g. shaderId=7 boneguardglow.blp)
    let emissiveFid = 0;
    let emissivePremul = true;
    let emissiveUvSlot = uvSlot === 1 ? 1 : 0;
    let emissiveTexDef = texDef;
    const emInfo = getEmissiveTextureInfo(b, m2);
    if (emInfo && b.textureComboIndex + emInfo.slot < m2.textureCombos.length) {
      const emTexIdx = m2.textureCombos[b.textureComboIndex + emInfo.slot];
      const resolvedEm = resolveTextureFid(emTexIdx);
      if (resolvedEm > 0 && resolvedEm !== fid) {
        emissiveFid = resolvedEm;
        emissivePremul = emInfo.premultiplyAlpha;
        emissiveTexDef = m2.textures[emTexIdx] || texDef;
        if (b.textureCoordComboIndex + emInfo.slot < m2.textureCoordCombos.length) {
          const rawEmUv = m2.textureCoordCombos[b.textureCoordComboIndex + emInfo.slot];
          emissiveUvSlot = rawEmUv === 1 ? 1 : 0;
        }
      }
    }

    // Detect 2nd-slot multiplicative color/alpha mask texture (e.g. Alysrazor wings 0x4014, Beledar runes 0x4011)
    let maskFid = 0;
    let maskScale = 1.0;
    let maskAlpha = true;
    let maskUvSlot = 1;
    let maskTexDef = texDef;
    if (emissiveFid === 0) {
      const mInfo = getMaskTextureInfo(b, m2);
      if (mInfo && b.textureComboIndex + mInfo.slot < m2.textureCombos.length) {
        const maskTexIdx = m2.textureCombos[b.textureComboIndex + mInfo.slot];
        const resolvedMask = resolveTextureFid(maskTexIdx);
        if (resolvedMask > 0) {
          maskFid = resolvedMask;
          maskScale = mInfo.scale;
          maskAlpha = mInfo.multiplyAlpha;
          maskUvSlot = mInfo.uvSlot;
          maskTexDef = m2.textures[maskTexIdx] || texDef;
        }
      }
    }

    rawBatchInfo.push({
      batch: b,
      texIdx,
      texDef,
      fid,
      emissiveFid,
      emissivePremul,
      emissiveUvSlot,
      emissiveTexDef,
      maskFid,
      maskScale,
      maskAlpha,
      maskUvSlot,
      maskTexDef,
      matDef,
      uvSlot: uvSlot === 1 ? 1 : 0,
    });
  }

  // Drop untextured dynamic-texture batches (fid === 0) whenever textured batches exist,
  // preventing blank white plastic artifacts or unresolved optional customization layers.
  const texturedBatches = rawBatchInfo.filter((info) => info.fid > 0);
  const batchInfo = texturedBatches.length > 0 ? texturedBatches : rawBatchInfo;
  for (const info of batchInfo) {
    const isOpaque = info.matDef.blendingMode === 0;
    if (info.fid > 0) {
      const tKey = `${info.fid}:${isOpaque ? 1 : 0}`;
      usedTexKeys.set(tKey, { fid: info.fid, stripAlpha: isOpaque, flags: info.texDef.flags });
    }
    if (info.maskFid > 0) {
      const maskOpaque = isOpaque || !info.maskAlpha;
      const mKey = `${info.maskFid}:${maskOpaque ? 1 : 0}`;
      usedTexKeys.set(mKey, { fid: info.maskFid, stripAlpha: maskOpaque, flags: info.maskTexDef.flags });
    }
    if (info.emissiveFid > 0) {
      const key = `${info.emissiveFid}:${info.emissivePremul ? 1 : 0}`;
      usedEmissiveKeys.set(key, { fid: info.emissiveFid, premul: info.emissivePremul });
    }
  }

  // Choose texture cap based on unique texture count so GLBs stay lean (<1.5MB target)
  const uniqueFidCount = new Set([...usedTexKeys.values()].map((v) => v.fid)).size;
  const effectiveMaxTex = uniqueFidCount >= 4 ? Math.min(maxTextureSize, 512) : maxTextureSize;

  // Fetch & decode BLPs -> WebP in parallel (base diffuse, 2nd-slot masks, dedicated emissive glow maps)
  const glb = new GlbBuilder();
  const fidToWebp = new Map();
  const emKeyToWebp = new Map();
  await Promise.all([
    ...[...usedTexKeys.entries()].map(async ([key, { fid, stripAlpha }]) => {
      const blpBuf = await fetchCASC(fid);
      if (!blpBuf) return;
      try {
        const encoded = await encodeBlpToWebp(blpBuf, effectiveMaxTex, webpQuality, { stripAlpha });
        fidToWebp.set(key, encoded);
      } catch {
        // Skip malformed/unsupported BLP gracefully
      }
    }),
    ...[...usedEmissiveKeys.entries()].map(async ([key, { fid, premul }]) => {
      const blpBuf = await fetchCASC(fid);
      if (!blpBuf) return;
      try {
        const encoded = await encodeBlpToWebp(blpBuf, Math.min(effectiveMaxTex, 512), webpQuality, {
          premultiplyAlphaForEmissive: premul,
        });
        if (encoded.buffer && encoded.hasGlowPixels) {
          emKeyToWebp.set(key, encoded);
        }
      } catch {
        // Skip malformed/unsupported glow BLP gracefully
      }
    }),
  ]);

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

  // Sample static/Stand RGB pigment from M2Colors[colorIndex] for tinted alpha/additive FX meshes
  // (e.g., grayscale void smoke tinted to black/purple/cyan via M2Colors).
  const standSeqForColor = findStandSequence(m2);
  const sampleBatchRgb = (colorIndex) => {
    if (colorIndex < 0 || !m2.colors || colorIndex >= m2.colors.length) return null;
    const tr = m2.colors[colorIndex].color;
    if (!tr || tr.valuesCount === 0) return null;
    const tIdx = tr.globalSequence >= 0 ? 0 : (standSeqForColor ? standSeqForColor.index : 0);
    const useIdx = tIdx >= 0 && tIdx < tr.valuesCount ? tIdx : 0;
    const arrOff = m2.md20Base + tr.valuesOffset + useIdx * 8;
    if (arrOff + 8 > m2.md20End) return null;
    const cnt = m2.buf.readUInt32LE(arrOff);
    const off = m2.buf.readUInt32LE(arrOff + 4);
    if (cnt === 0 || m2.md20Base + off + 12 > m2.md20End) return null;
    const r = m2.buf.readFloatLE(m2.md20Base + off);
    const g = m2.buf.readFloatLE(m2.md20Base + off + 4);
    const b = m2.buf.readFloatLE(m2.md20Base + off + 8);
    if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return null;
    const cr = Math.max(0, Math.min(1, r));
    const cg = Math.max(0, Math.min(1, g));
    const cb = Math.max(0, Math.min(1, b));
    if (cr > 0.99 && cg > 0.99 && cb > 0.99) return null;
    return [Number(cr.toFixed(3)), Number(cg.toFixed(3)), Number(cb.toFixed(3))];
  };

  for (const info of batchInfo) {
    const sub = skin.submeshes[info.batch.skinSectionIndex];
    const blend = info.matDef.blendingMode;
    const isOpaque = blend === 0;
    const matFlags = info.matDef.flags;
    const wrapS = (info.texDef.flags & 0x01) ? 10497 : 33071;
    const wrapT = (info.texDef.flags & 0x02) ? 10497 : 33071;
    const fxRgb = blend >= 2 ? sampleBatchRgb(info.batch.colorIndex) : null;
    const fxKey = fxRgb ? `${fxRgb[0]},${fxRgb[1]},${fxRgb[2]}` : '';
    const emKey = info.emissiveFid > 0 ? `${info.emissiveFid}:${info.emissivePremul ? 1 : 0}` : '';
    const baseTexMapKey = `${info.fid}:${isOpaque ? 1 : 0}`;
    const maskOpaque = isOpaque || !info.maskAlpha;
    const maskTexMapKey = info.maskFid > 0 ? `${info.maskFid}:${maskOpaque ? 1 : 0}` : '';
    const maskKey = info.maskFid > 0 ? `${maskTexMapKey}:${info.maskUvSlot}:${info.maskScale}:${info.maskAlpha ? 1 : 0}` : '';
    const matKey = `${baseTexMapKey}:${emKey}:${maskKey}:${blend}:${matFlags}:${wrapS}:${wrapT}:${info.uvSlot}:${info.emissiveUvSlot}:${fxKey}`;

    let matIdx = matCache.get(matKey);
    if (matIdx === undefined) {
      let gltfTexIdx = -1;
      if (fidToWebp.has(baseTexMapKey)) {
        const texKey = `${baseTexMapKey}:${wrapS}:${wrapT}`;
        gltfTexIdx = texCache.get(texKey);
        if (gltfTexIdx === undefined) {
          gltfTexIdx = glb.addWebpTexture(fidToWebp.get(baseTexMapKey).buffer, wrapS, wrapT);
          texCache.set(texKey, gltfTexIdx);
        }
      }
      let maskGltfTexIdx = -1;
      if (maskTexMapKey && fidToWebp.has(maskTexMapKey)) {
        const mWrapS = (info.maskTexDef?.flags & 0x01) ? 10497 : 33071;
        const mWrapT = (info.maskTexDef?.flags & 0x02) ? 10497 : 33071;
        const mTexKey = `${maskTexMapKey}:${mWrapS}:${mWrapT}`;
        maskGltfTexIdx = texCache.get(mTexKey);
        if (maskGltfTexIdx === undefined) {
          maskGltfTexIdx = glb.addWebpTexture(fidToWebp.get(maskTexMapKey).buffer, mWrapS, mWrapT);
          texCache.set(mTexKey, maskGltfTexIdx);
        }
      }
      let emGltfTexIdx = -1;
      if (emKey && emKeyToWebp.has(emKey)) {
        const emWrapS = (info.emissiveTexDef?.flags & 0x01) ? 10497 : wrapS;
        const emWrapT = (info.emissiveTexDef?.flags & 0x02) ? 10497 : wrapT;
        const emTexKey = `em:${emKey}:${emWrapS}:${emWrapT}`;
        emGltfTexIdx = texCache.get(emTexKey);
        if (emGltfTexIdx === undefined) {
          emGltfTexIdx = glb.addWebpTexture(emKeyToWebp.get(emKey).buffer, emWrapS, emWrapT);
          texCache.set(emTexKey, emGltfTexIdx);
        }
      }

      const isAdditive = blend === 3 || blend === 4 || blend === 7;
      const texInfo = fidToWebp.get(baseTexMapKey);
      const maskTexInfo = maskTexMapKey ? fidToWebp.get(maskTexMapKey) : null;
      const hasAnyTransparency = Boolean(
        (texInfo && texInfo.hasTransparency) ||
        (maskTexInfo && info.maskAlpha && maskTexInfo.hasTransparency)
      );
      const alphaMode = isAdditive
        ? 'BLEND'
        : blend === 0
          ? 'OPAQUE'
          : blend === 1
            ? 'MASK'
            : (hasAnyTransparency ? 'BLEND' : 'OPAQUE');
      const tintRgb = fxRgb || [1, 1, 1];
      const pbr = {
        baseColorFactor: [tintRgb[0], tintRgb[1], tintRgb[2], 1],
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
        matObj.emissiveFactor = [tintRgb[0], tintRgb[1], tintRgb[2]];
        if (gltfTexIdx >= 0) {
          matObj.emissiveTexture = { index: gltfTexIdx, texCoord: info.uvSlot };
        }
      } else if (emGltfTexIdx >= 0) {
        // Dedicated M2 multi-texture glow pass (e.g. boneguardglow.blp on shaderId=7)
        matObj.extras = { m2Emissive: 'glowMap' };
        matObj.emissiveFactor = [1, 1, 1];
        matObj.emissiveTexture = { index: emGltfTexIdx, texCoord: info.emissiveUvSlot };
      } else if (matFlags & 0x01) {
        // Unlit non-additive glow (eyes, magical surfaces)
        matObj.extras = { m2Emissive: 'unlit' };
        matObj.emissiveFactor = [
          Number((tintRgb[0] * 0.65).toFixed(3)),
          Number((tintRgb[1] * 0.65).toFixed(3)),
          Number((tintRgb[2] * 0.65).toFixed(3)),
        ];
        if (gltfTexIdx >= 0) {
          matObj.emissiveTexture = { index: gltfTexIdx, texCoord: info.uvSlot };
        }
      }
      if (maskGltfTexIdx >= 0) {
        matObj.extras = {
          ...(matObj.extras || {}),
          m2Tex2: {
            index: maskGltfTexIdx,
            texCoord: info.maskUvSlot,
            scale: info.maskScale,
            alpha: info.maskAlpha,
          },
        };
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

  // Optional upright orientation for standalone weapon M2s authored horizontally in grip space
  let uprightRotVec = null;
  let uprightQuat = null; // [qx, qy, qz, qw]
  if (uprightWeapon) {
    const rawW = maxX - minX;
    const rawH = maxY - minY;
    const rawD = maxZ - minZ;
    const s = Math.SQRT1_2;
    if (rawD > rawH * 1.15 && rawD >= rawW) {
      if (Math.abs(minZ) > Math.abs(maxZ) * 1.2) {
        // Long blade points along -Z: rotate +90deg around X so -Z -> +Y
        uprightRotVec = (x, y, z) => [x, -z, y];
        uprightQuat = [s, 0, 0, s];
      } else {
        // Long blade points along +Z: rotate -90deg around X so +Z -> +Y
        uprightRotVec = (x, y, z) => [x, z, -y];
        uprightQuat = [-s, 0, 0, s];
      }
    } else if (rawW > rawH * 1.15 && rawW > rawD) {
      if (Math.abs(minX) > Math.abs(maxX) * 1.2) {
        // Long blade points along -X: rotate -90deg around Z so -X -> +Y
        uprightRotVec = (x, y, z) => [y, -x, z];
        uprightQuat = [0, 0, -s, s];
      } else {
        // Long blade points along +X: rotate +90deg around Z so +X -> +Y
        uprightRotVec = (x, y, z) => [-y, x, z];
        uprightQuat = [0, 0, s, s];
      }
    }

    if (uprightRotVec) {
      minX = Infinity; minY = Infinity; minZ = Infinity;
      maxX = -Infinity; maxY = -Infinity; maxZ = -Infinity;
      for (let i = 0; i < posList.length; i += 3) {
        const [rx, ry, rz] = uprightRotVec(posList[i], posList[i + 1], posList[i + 2]);
        posList[i] = rx; posList[i + 1] = ry; posList[i + 2] = rz;
        if (rx < minX) minX = rx; if (rx > maxX) maxX = rx;
        if (ry < minY) minY = ry; if (ry > maxY) maxY = ry;
        if (rz < minZ) minZ = rz; if (rz > maxZ) maxZ = rz;

        const [nx, ny, nz] = uprightRotVec(normList[i], normList[i + 1], normList[i + 2]);
        normList[i] = nx; normList[i + 1] = ny; normList[i + 2] = nz;
      }
      for (const bone of m2.bones) {
        bone.pivot = uprightRotVec(bone.pivot[0], bone.pivot[1], bone.pivot[2]);
      }
      for (const em of m2.particleEmitters || []) {
        em.pos = uprightRotVec(em.pos[0], em.pos[1], em.pos[2]);
      }
    }
  }

  // Optional baked Y-axis reorientation so non-standard M2s (e.g. airships, helmets) face +Z
  let rotYVec = null;
  if (typeof rotateYDeg === 'number' && Number.isFinite(rotateYDeg) && Math.abs(rotateYDeg % 360) > 0.01) {
    const rad = (rotateYDeg * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    rotYVec = (x, y, z) => [x * c + z * s, y, -x * s + z * c];
    minX = Infinity; minY = Infinity; minZ = Infinity;
    maxX = -Infinity; maxY = -Infinity; maxZ = -Infinity;
    for (let i = 0; i < posList.length; i += 3) {
      const [rx, ry, rz] = rotYVec(posList[i], posList[i + 1], posList[i + 2]);
      posList[i] = rx; posList[i + 1] = ry; posList[i + 2] = rz;
      if (rx < minX) minX = rx; if (rx > maxX) maxX = rx;
      if (ry < minY) minY = ry; if (ry > maxY) maxY = ry;
      if (rz < minZ) minZ = rz; if (rz > maxZ) maxZ = rz;

      const [nx, ny, nz] = rotYVec(normList[i], normList[i + 1], normList[i + 2]);
      normList[i] = nx; normList[i + 1] = ny; normList[i + 2] = nz;
    }
    for (const bone of m2.bones) {
      bone.pivot = rotYVec(bone.pivot[0], bone.pivot[1], bone.pivot[2]);
    }
    for (const em of m2.particleEmitters || []) {
      em.pos = rotYVec(em.pos[0], em.pos[1], em.pos[2]);
    }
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
  const hasUv1 = batchInfo.some((b) => b.uvSlot === 1 || b.emissiveUvSlot === 1 || (b.maskFid > 0 && b.maskUvSlot === 1));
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
  const attachedEmitters = [];
  if (hasBones && humanoidInfo?.attachments?.length && m2.attachments?.length) {
    const attById = new Map();
    for (const a of m2.attachments) {
      if (!attById.has(a.id)) attById.set(a.id, a);
    }
    for (const eq of humanoidInfo.attachments) {
      const m2Att = attById.get(eq.attachmentId);
      if (!m2Att || m2Att.bone >= m2.bones.length) continue;
      const attLabel = eq.label || `attachment_${eq.attachmentId}`;
      const attRes = await buildAttachmentMesh(glb, {
        modelFid: eq.modelFid,
        textureFid: eq.textureFid || 0,
        label: attLabel,
        fetchCASC,
        maxTextureSize: Math.min(maxTextureSize, 512),
        webpQuality,
        texCache,
        matCache,
      });
      if (!attRes || attRes.meshIdx < 0) continue;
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
        name: attLabel,
        mesh: attRes.meshIdx,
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
      if (attRes.emitters?.length) {
        for (const aem of attRes.emitters) {
          attachedEmitters.push({ ...aem, boneName: attLabel, attScale: eq.scale || 1 });
        }
      }
    }
  }

  // Curated Skeletal Animations (parallel external .anim pre-fetch)
  // For upright-reoriented static weapons, skip skeletal tracks that would undo the axis rotation
  const animationMeta = [];
  const selectedSeqSlices = [];
  if (hasBones && m2.sequences.length > 0 && !uprightQuat) {
    const selected = selectCuratedSequences(m2, { includeFlightAnims });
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
      let m2AnimSlice = null;
      if (!sel.isInline && sel.afidFid > 0) {
        const extBuf = extAnimBufs.get(sel.afidFid);
        if (extBuf) {
          animSlice = getAnimPayloadSlice(extBuf, m2.usesExternalSkel);
          m2AnimSlice = getAnimPayloadSlice(extBuf, false);
        }
      }
      if (!sel.isInline && !animSlice) continue;
      selectedSeqSlices.push({ clipName: sel.clipName, seq: sel.seq, isInline: sel.isInline, m2AnimSlice });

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
              const tv = rotYVec
                ? rotYVec(clean.values[k][0], clean.values[k][1], clean.values[k][2])
                : clean.values[k];
              flat[k * 3 + 0] = restPos[0] + tv[0];
              flat[k * 3 + 1] = restPos[1] + tv[1];
              flat[k * 3 + 2] = restPos[2] + tv[2];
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
              const qv = rotYVec
                ? rotYVec(clean.values[k][0], clean.values[k][1], clean.values[k][2])
                : clean.values[k];
              flat[k * 4 + 0] = qv[0];
              flat[k * 4 + 1] = qv[1];
              flat[k * 4 + 2] = qv[2];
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

  // Phase 3: Extract full-fidelity v2 M2 Particle Emitters (up to 48 per model, true bone-local coords,
  // real M2 particle BLP sprite-sheet textures, flipbooks, XYQUAD flags, per-clip enabledIn, + weapon emitters).
  const evalEnabledInForSeq = (track, seqIdx, isInline, m2AnimSlice, defaultOn) => {
    if (!track || track.valuesCount === 0) return defaultOn;
    const isGlobal = track.globalSequence >= 0;
    const tIdx = isGlobal ? 0 : seqIdx;
    if (tIdx < 0 || tIdx >= track.valuesCount) return defaultOn;
    const valArrOff = m2.md20Base + track.valuesOffset + tIdx * 8;
    if (valArrOff + 8 > m2.md20End) return defaultOn;
    const valCount = m2.buf.readUInt32LE(valArrOff);
    const valOff = m2.buf.readUInt32LE(valArrOff + 4);
    if (valCount === 0 || valCount > 10000) return defaultOn;
    const useExt = !isGlobal && !isInline && m2AnimSlice;
    const srcBuf = useExt ? m2AnimSlice.buf : m2.buf;
    const srcBase = useExt ? m2AnimSlice.base : m2.md20Base;
    const srcEnd = useExt ? m2AnimSlice.end : m2.md20End;
    if (srcBase + valOff + valCount > srcEnd) return defaultOn;
    for (let k = 0; k < valCount; k++) {
      if (srcBuf.readUInt8(srcBase + valOff + k) > 0) return true;
    }
    return false;
  };

  const inferEmitterDefaultOn = (track) => {
    if (!track || track.valuesCount === 0 || track.globalSequence >= 0) return true;
    let sawBurstFromZero = false;
    let sawStartsOn = false;
    for (let si = 0; si < Math.min(track.valuesCount, m2.sequences.length); si++) {
      const seq = m2.sequences[si];
      if (!seq || !(seq.flags & 0x20)) continue;
      const valArrOff = m2.md20Base + track.valuesOffset + si * 8;
      if (valArrOff + 8 > m2.md20End) continue;
      const valCount = m2.buf.readUInt32LE(valArrOff);
      const valOff = m2.buf.readUInt32LE(valArrOff + 4);
      if (valCount === 0 || m2.md20Base + valOff + valCount > m2.md20End) continue;
      const first = m2.buf.readUInt8(m2.md20Base + valOff);
      if (first > 0) sawStartsOn = true;
      else {
        for (let k = 1; k < valCount; k++) {
          if (m2.buf.readUInt8(m2.md20Base + valOff + k) > 0) {
            sawBurstFromZero = true;
            break;
          }
        }
      }
    }
    return sawStartsOn || !sawBurstFromZero;
  };

  const rawEmitterCandidates = [];
  if (m2.particleEmitters?.length) {
    const maxCoord = Math.max(radius * 3.0, 20.0);
    for (const em of m2.particleEmitters) {
      if (rawEmitterCandidates.length >= 48) break;
      const boneIndex = hasBones
        ? Math.max(0, Math.min(m2.bones.length - 1, em.boneIndex))
        : 0;
      const hostPivot = hasBones ? m2.bones[boneIndex].pivot : [0, 0, 0];
      // TRUE bone-local offset (em.pos - hostPivot) so boneNode.matrixWorld never double-translates!
      const lx = hasBones ? (em.pos[0] - hostPivot[0]) : (em.pos[0] + groundOffsetX);
      const ly = hasBones ? (em.pos[1] - hostPivot[1]) : (em.pos[1] + groundOffsetY);
      const lz = hasBones ? (em.pos[2] - hostPivot[2]) : (em.pos[2] + groundOffsetZ);
      if (!Number.isFinite(lx) || !Number.isFinite(ly) || !Number.isFinite(lz)) continue;
      if (Math.abs(lx) > maxCoord || Math.abs(ly) > maxCoord * 2 || Math.abs(lz) > maxCoord) continue;

      // Determine which curated clips enable this emitter (prevents combat-only bursts firing in Stand)
      const defaultOn = inferEmitterDefaultOn(em.enabledIn);
      let enabledClips = null;
      if (selectedSeqSlices.length > 0 && em.enabledIn && em.enabledIn.valuesCount > 0) {
        const activeClips = [];
        for (const s of selectedSeqSlices) {
          if (evalEnabledInForSeq(em.enabledIn, s.seq.index, s.isInline, s.m2AnimSlice, defaultOn)) {
            activeClips.push(s.clipName);
          }
        }
        if (activeClips.length === 0) continue; // never active in any curated clip
        if (activeClips.length < selectedSeqSlices.length) {
          enabledClips = activeClips;
        }
      }

      const texFid = em.textureIndex < m2.txid.length ? (m2.txid[em.textureIndex] || 0) : 0;
      rawEmitterCandidates.push({
        em,
        boneIndex,
        boneName: `bone_${boneIndex}`,
        localPos: [Number(lx.toFixed(4)), Number(ly.toFixed(4)), Number(lz.toFixed(4))],
        texFid,
        enabledClips,
      });
    }
  }
  for (const aem of attachedEmitters) {
    if (rawEmitterCandidates.length >= 54) break;
    rawEmitterCandidates.push({
      em: aem,
      boneIndex: -1,
      boneName: aem.boneName,
      localPos: [
        Number((aem.pos[0] || 0).toFixed(4)),
        Number((aem.pos[1] || 0).toFixed(4)),
        Number((aem.pos[2] || 0).toFixed(4)),
      ],
      texFid: aem.texFid || 0,
      enabledClips: null,
    });
  }

  // Fetch & embed unique M2 particle BLP sprite-sheet textures (128x128 WebP, tiny ~2-4 KB each)
  const particleTexFids = new Set();
  for (const cand of rawEmitterCandidates) {
    if (cand.texFid > 0) particleTexFids.add(cand.texFid);
  }
  const particleTexGltfIdxByFid = new Map();
  if (particleTexFids.size > 0) {
    const encodedParts = await Promise.all([...particleTexFids].map(async (fid) => {
      const blp = await fetchCASC(fid);
      if (!blp) return null;
      try {
        const enc = await encodeBlpToWebp(blp, 128, 82);
        return enc.buffer ? { fid, buffer: enc.buffer } : null;
      } catch {
        return null;
      }
    }));
    for (const item of encodedParts) {
      if (!item) continue;
      // Clamp-to-edge (33071) so flipbook sprite-sheet tiles never bleed across edges
      const gIdx = glb.addWebpTexture(item.buffer, 33071, 33071);
      particleTexGltfIdxByFid.set(item.fid, gIdx);
    }
  }

  const m2Emitters = [];
  const maxEmitterScale = Math.max(0.15, Math.min(5.0, height * 0.55));
  for (const cand of rawEmitterCandidates) {
    const { em, boneIndex, boneName, localPos, texFid, enabledClips } = cand;
    const clampS = (v) => Number(Math.max(0.01, Math.min(maxEmitterScale, v)).toFixed(4));
    const desc = {
      v: 2,
      boneIndex,
      boneName,
      pos: localPos,
      color: em.color,
      midColor: em.midColor,
      endColor: em.endColor || em.midColor,
      alphas: em.alphas || [0, 0.85, 0],
      lifespan: em.lifespan,
      rate: em.rate,
      speed: em.speed,
      speedVary: em.speedVary || 0,
      vRange: em.verticalRange || 0,
      hRange: em.horizontalRange || 0,
      gravity: em.gravity || 0,
      area: em.area || [0, 0],
      scale: clampS(em.scale),
      scales: (em.scales || [em.scale, em.scale, em.scale]).map(clampS),
      drag: em.drag || 0,
      baseSpin: em.baseSpin || 0,
      spin: em.spin || 0,
      blendType: em.blendType,
      emitterType: em.emitterType || 2,
      flags: em.flags || 0,
      rows: em.rows || 1,
      cols: em.cols || 1,
    };
    if (em.pureAdditive) desc.pureAdd = true;
    if (particleTexGltfIdxByFid.has(texFid)) {
      desc.texIndex = particleTexGltfIdxByFid.get(texFid);
    }
    if (enabledClips) {
      desc.clips = enabledClips;
    }
    m2Emitters.push(desc);
  }

  // Extract M2 billboard bones (flags & 0x78: spherical/cylindrical camera-facing glow planes)
  const m2BillboardBones = [];
  if (hasBones) {
    for (let i = 0; i < m2.bones.length; i++) {
      const bf = m2.bones[i].flags & 0x78;
      if (bf !== 0) {
        m2BillboardBones.push({
          boneIndex: i,
          boneName: `bone_${i}`,
          flags: bf,
        });
      }
    }
  }

  // Extract M2 PHYS gravity & cloth/hair/cloak/chain simulation (embedded PFDC or external PFID)
  let m2Physics = null;
  if (hasBones && !uprightQuat) {
    let physBuf = m2.pfdcBuf;
    if (!physBuf && m2.pfid > 0) {
      try {
        physBuf = await fetchCASC(m2.pfid);
      } catch { /* non-fatal */ }
    }
    if (physBuf) {
      try {
        m2Physics = parsePhys(physBuf, m2);
      } catch { /* non-fatal */ }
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
  if (m2BillboardBones.length > 0) {
    assetExtras.m2BillboardBones = m2BillboardBones;
    rootExtras.m2BillboardBones = m2BillboardBones;
  }
  if (m2Physics) {
    assetExtras.m2Physics = m2Physics;
    rootExtras.m2Physics = m2Physics;
  }

  const glbBuffer = glb.build([rootNodeIdx], assetExtras, rootExtras);

  // Exclude upward-modeled free-hanging physics hair/chains (e.g. Lor'themar's +60° bind ponytail)
  // from inflating reported height before gravity drapes them down at runtime.
  let reportedHeight = height;
  let reportedRadius = radius;
  if (m2Physics?.bones?.length && hasBones && jointsList.length === (posList.length / 3) * 4) {
    const upwardPhysBones = new Set();
    for (const pb of m2Physics.bones) {
      if (
        (pb.restDir?.[1] > 0.35 && pb.stiffness < 0.08 && pb.gravityScale > 0 && pb.maxAngleDeg >= 50)
        || upwardPhysBones.has(pb.parentBoneIndex)
      ) {
        upwardPhysBones.add(pb.boneIndex);
      }
    }
    if (upwardPhysBones.size > 0) {
      let bodyMaxY = 0;
      const vCount = posList.length / 3;
      for (let vi = 0; vi < vCount; vi++) {
        const jOff = vi * 4;
        let physW = 0;
        for (let k = 0; k < 4; k++) {
          if (upwardPhysBones.has(jointsList[jOff + k])) {
            physW += weightsList[jOff + k];
          }
        }
        if (physW < 0.5) {
          const vy = posList[vi * 3 + 1];
          if (vy > bodyMaxY) bodyMaxY = vy;
        }
      }
      if (bodyMaxY > 0.25 && bodyMaxY < height) {
        reportedHeight = bodyMaxY;
        reportedRadius = Math.max(0.1, Math.hypot(widthX / 2, reportedHeight / 2, depthZ / 2));
      }
    }
  }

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
      emissiveMaterials: glb.materials.filter((m) => m.extras?.m2Emissive).length,
      hiddenBatches: standVis.hiddenCount,
      attachedMeshes: attachedCount,
      m2Emitters: m2Emitters.length,
      m2BillboardBones: m2BillboardBones.length,
      m2PhysicsBones: m2Physics?.bones?.length || 0,
      animations: animationMeta.map((a) => a.name),
      animationDetails: animationMeta,
      splashClip,
      splashTime,
      height: Number(reportedHeight.toFixed(3)),
      radius: Number(reportedRadius.toFixed(3)),
      yOffset: 0,
    },
  };
}

// ---------------------------------------------------------------------------
// WoW Modern WMO (Root + Group) -> glTF 2.0 (.glb) Converter
// Supports modern Legion+ WMOs with FileDataIDs in MOMT and GFID (e.g. Sword of Sargeras)
// ---------------------------------------------------------------------------

function readIffChunks(buf, start = 0, end = buf.length) {
  const out = [];
  let off = start;
  while (off + 8 <= end) {
    const id = buf.toString('ascii', off, off + 4).split('').reverse().join('');
    const size = buf.readUInt32LE(off + 4);
    const dataStart = off + 8;
    const dataEnd = Math.min(end, dataStart + size);
    out.push({ id, start: dataStart, size: dataEnd - dataStart, end: dataEnd });
    off = dataStart + size;
  }
  return out;
}

export async function convertWmoToGlb(opts) {
  const {
    bossName = 'WMO Monument',
    wmoFileDataId,
    groupFileDataIds = null,
    wmoLod = 0,
    rotateYDeg = 0,
    fetchCASC,
    maxTextureSize = 1024,
    webpQuality = 84,
  } = opts;

  const rootBuf = await fetchCASC(wmoFileDataId);
  if (!rootBuf) throw new Error(`Failed to fetch WMO root FileDataID ${wmoFileDataId}`);

  const rootChunks = readIffChunks(rootBuf);
  const mohd = rootChunks.find((c) => c.id === 'MOHD');
  const momt = rootChunks.find((c) => c.id === 'MOMT');
  const gfid = rootChunks.find((c) => c.id === 'GFID');
  if (!momt) throw new Error(`WMO ${wmoFileDataId} missing MOMT chunk`);

  // Parse materials (64 bytes each; tex1 at offset +12 is BLP FileDataID on Legion+ WMOs)
  const wmoMaterials = [];
  const matCount = Math.floor(momt.size / 64);
  for (let i = 0; i < matCount; i++) {
    const o = momt.start + i * 64;
    const flags = rootBuf.readUInt32LE(o);
    const shader = rootBuf.readUInt32LE(o + 4);
    const blendMode = rootBuf.readUInt32LE(o + 8);
    const tex1 = rootBuf.readUInt32LE(o + 12);
    wmoMaterials.push({ flags, shader, blendMode, tex1 });
  }

  // Group FileDataIDs from GFID chunk (sliced to a single LOD using MOHD.nGroups so LOD1/LOD2
  // meshes are never stacked on top of LOD0), or explicit override.
  let groupFids = [];
  if (Array.isArray(groupFileDataIds) && groupFileDataIds.length > 0) {
    groupFids = groupFileDataIds;
  } else if (gfid) {
    const totalGfid = Math.floor(gfid.size / 4);
    const mohdGroups = mohd && mohd.size >= 8 ? rootBuf.readUInt32LE(mohd.start + 4) : 0;
    const stride = mohdGroups > 0 && mohdGroups <= totalGfid ? mohdGroups : totalGfid;
    const lodStart = Math.max(0, wmoLod) * stride;
    const lodEnd = Math.min(totalGfid, lodStart + stride);
    for (let i = lodStart; i < lodEnd; i++) {
      const fid = rootBuf.readUInt32LE(gfid.start + i * 4);
      if (fid > 0) groupFids.push(fid);
    }
  }
  if (groupFids.length === 0) throw new Error(`WMO ${wmoFileDataId} has no group FileDataIDs`);

  // Decode all referenced group geometries
  const rawPos = [];
  const rawNorm = [];
  const rawUv = [];
  const primsByMat = new Map();
  const usedTexFids = new Set();

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (const gFid of groupFids) {
    const gBuf = await fetchCASC(gFid);
    if (!gBuf) continue;
    const topChunks = readIffChunks(gBuf);
    const mogp = topChunks.find((c) => c.id === 'MOGP');
    if (!mogp || mogp.size < 68) continue;

    const subChunks = readIffChunks(gBuf, mogp.start + 68, mogp.end);
    const movt = subChunks.find((c) => c.id === 'MOVT');
    const monr = subChunks.find((c) => c.id === 'MONR');
    const motv = subChunks.find((c) => c.id === 'MOTV');
    const movi = subChunks.find((c) => c.id === 'MOVI');
    const moba = subChunks.find((c) => c.id === 'MOBA');
    if (!movt || !movi || !moba) continue;

    const vCount = Math.floor(movt.size / 12);
    const baseVert = rawPos.length / 3;
    const hasRotY = typeof rotateYDeg === 'number' && Number.isFinite(rotateYDeg) && Math.abs(rotateYDeg % 360) > 0.01;
    const rotRad = hasRotY ? (rotateYDeg * Math.PI) / 180 : 0;
    const rotCos = hasRotY ? Math.cos(rotRad) : 1;
    const rotSin = hasRotY ? Math.sin(rotRad) : 0;
    for (let i = 0; i < vCount; i++) {
      const vo = movt.start + i * 12;
      let [gx, gy, gz] = wowVecToGltf(
        gBuf.readFloatLE(vo),
        gBuf.readFloatLE(vo + 4),
        gBuf.readFloatLE(vo + 8),
      );
      if (hasRotY) {
        const rx = gx * rotCos + gz * rotSin;
        const rz = -gx * rotSin + gz * rotCos;
        gx = rx;
        gz = rz;
      }
      rawPos.push(gx, gy, gz);
      if (gx < minX) minX = gx; if (gx > maxX) maxX = gx;
      if (gy < minY) minY = gy; if (gy > maxY) maxY = gy;
      if (gz < minZ) minZ = gz; if (gz > maxZ) maxZ = gz;

      if (monr && i * 12 + 12 <= monr.size) {
        const no = monr.start + i * 12;
        let [nx, ny, nz] = wowVecToGltf(
          gBuf.readFloatLE(no),
          gBuf.readFloatLE(no + 4),
          gBuf.readFloatLE(no + 8),
        );
        if (hasRotY) {
          const rnx = nx * rotCos + nz * rotSin;
          const rnz = -nx * rotSin + nz * rotCos;
          nx = rnx;
          nz = rnz;
        }
        const nl = Math.hypot(nx, ny, nz) || 1;
        rawNorm.push(nx / nl, ny / nl, nz / nl);
      } else {
        rawNorm.push(0, 1, 0);
      }

      if (motv && i * 8 + 8 <= motv.size) {
        const uo = motv.start + i * 8;
        rawUv.push(gBuf.readFloatLE(uo), gBuf.readFloatLE(uo + 4));
      } else {
        rawUv.push(0, 0);
      }
    }

    const totalIdx = Math.floor(movi.size / 2);
    const batchCount = Math.floor(moba.size / 24);
    for (let bi = 0; bi < batchCount; bi++) {
      const bo = moba.start + bi * 24;
      const startIndex = gBuf.readUInt32LE(bo + 12);
      const count = gBuf.readUInt16LE(bo + 16);
      const flags = gBuf.readUInt8(bo + 22);
      const matId = (flags & 0x02) ? gBuf.readUInt16LE(bo + 10) : gBuf.readUInt8(bo + 23);
      if (matId >= wmoMaterials.length) continue;

      const matDef = wmoMaterials[matId];
      if (matDef.tex1 > 0) usedTexFids.add(matDef.tex1);
      if (!primsByMat.has(matId)) primsByMat.set(matId, []);
      const idxList = primsByMat.get(matId);

      const endIdx = Math.min(totalIdx, startIndex + count);
      for (let k = startIndex; k + 2 < endIdx; k += 3) {
        const i0 = gBuf.readUInt16LE(movi.start + k * 2);
        const i1 = gBuf.readUInt16LE(movi.start + (k + 1) * 2);
        const i2 = gBuf.readUInt16LE(movi.start + (k + 2) * 2);
        if (i0 >= vCount || i1 >= vCount || i2 >= vCount) continue;
        if (i0 === i1 || i1 === i2 || i2 === i0) continue;
        idxList.push(baseVert + i0, baseVert + i1, baseVert + i2);
      }
    }
  }

  const finalVertCount = rawPos.length / 3;
  if (finalVertCount === 0) throw new Error(`No geometry vertices in WMO ${wmoFileDataId}`);

  // Ground & center
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  for (let i = 0; i < rawPos.length; i += 3) {
    rawPos[i + 0] -= cx;
    rawPos[i + 1] -= minY;
    rawPos[i + 2] -= cz;
  }
  const height = Math.max(0.1, maxY - minY);
  const radius = Math.max(0.1, Math.hypot((maxX - minX) / 2, height / 2, (maxZ - minZ) / 2));

  // Fetch & encode BLP textures in parallel (keyed by fid + opaque flag to avoid alpha-mask corruption)
  const wmoTexKeys = new Map();
  for (const [matId, indices] of primsByMat) {
    if (indices.length < 3) continue;
    const matDef = wmoMaterials[matId];
    if (matDef?.tex1 > 0) {
      const isOpaque = matDef.blendMode === 0;
      wmoTexKeys.set(`${matDef.tex1}:${isOpaque ? 1 : 0}`, { fid: matDef.tex1, stripAlpha: isOpaque });
    }
  }
  const effectiveMaxTex = usedTexFids.size >= 5 ? Math.min(maxTextureSize, 512) : maxTextureSize;
  const fidToWebp = new Map();
  await Promise.all([...wmoTexKeys.entries()].map(async ([key, { fid, stripAlpha }]) => {
    const blpBuf = await fetchCASC(fid);
    if (!blpBuf) return;
    try {
      fidToWebp.set(key, await encodeBlpToWebp(blpBuf, effectiveMaxTex, webpQuality, { stripAlpha }));
    } catch { /* skip bad blp */ }
  }));

  const glb = new GlbBuilder();
  const texCache = new Map();
  const posAcc = glb.addAccessor(new Float32Array(rawPos), 5126, 'VEC3', { target: 34962, computeMinMax: true });
  const normAcc = glb.addAccessor(new Float32Array(rawNorm), 5126, 'VEC3', { target: 34962 });
  const uvAcc = glb.addAccessor(new Float32Array(rawUv), 5126, 'VEC2', { target: 34962 });

  const primitives = [];
  let totalTriangles = 0;
  for (const [matId, indices] of primsByMat) {
    if (indices.length < 3) continue;
    const matDef = wmoMaterials[matId];
    const blend = matDef.blendMode;
    const tKey = `${matDef.tex1}:${blend === 0 ? 1 : 0}`;
    let gltfTexIdx = -1;
    if (fidToWebp.has(tKey)) {
      gltfTexIdx = texCache.get(tKey);
      if (gltfTexIdx === undefined) {
        gltfTexIdx = glb.addWebpTexture(fidToWebp.get(tKey).buffer, 10497, 10497);
        texCache.set(tKey, gltfTexIdx);
      }
    }

    const texInfo = fidToWebp.get(tKey);
    const alphaMode = blend === 0 ? 'OPAQUE' : blend === 1 ? 'MASK' : (texInfo?.hasTransparency ? 'BLEND' : 'OPAQUE');
    const pbr = {
      baseColorFactor: [1, 1, 1, 1],
      metallicFactor: 0.16,
      roughnessFactor: 0.72,
    };
    if (gltfTexIdx >= 0) pbr.baseColorTexture = { index: gltfTexIdx, texCoord: 0 };
    const matObj = {
      name: `wmo_mat_${matId}`,
      pbrMetallicRoughness: pbr,
      alphaMode,
      doubleSided: Boolean((matDef.flags & 0x04) || blend >= 1),
    };
    if (alphaMode === 'MASK') matObj.alphaCutoff = 0.5;
    const matIdx = glb.materials.length;
    glb.materials.push(matObj);

    const useU32 = finalVertCount > 65535;
    const idxAcc = glb.addAccessor(
      useU32 ? new Uint32Array(indices) : new Uint16Array(indices),
      useU32 ? 5125 : 5123,
      'SCALAR',
      { target: 34963 },
    );
    totalTriangles += indices.length / 3;
    primitives.push({
      attributes: { POSITION: posAcc, NORMAL: normAcc, TEXCOORD_0: uvAcc },
      indices: idxAcc,
      material: matIdx,
      mode: 4,
    });
  }

  const meshIdx = glb.meshes.length;
  glb.meshes.push({ name: `${bossName}_WMO`, primitives });
  const rootNodeIdx = glb.nodes.length;
  glb.nodes.push({ name: 'BossRoot', children: [rootNodeIdx + 1] });
  glb.nodes.push({ name: bossName, mesh: meshIdx });

  const glbBuffer = glb.build([rootNodeIdx], { bossName, wmoFileDataId }, {});
  return {
    glbBuffer,
    stats: {
      bossId: 0,
      bossName,
      sizeBytes: glbBuffer.byteLength,
      vertices: finalVertCount,
      triangles: Math.round(totalTriangles),
      bones: 0,
      materials: glb.materials.length,
      textures: glb.images.length,
      additiveMaterials: 0,
      hiddenBatches: 0,
      attachedMeshes: 0,
      m2Emitters: 0,
      animations: [],
      animationDetails: [],
      splashClip: 'Stand',
      splashTime: 0.5,
      height: Number(height.toFixed(3)),
      radius: Number(radius.toFixed(3)),
      yOffset: 0,
    },
  };
}
