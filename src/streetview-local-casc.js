/**
 * Zero-dependency Browser & Node Local World of Warcraft CASC Reader.
 *
 * Reads a user's locally installed World of Warcraft CASC storage directly in
 * the browser via the File System Access API (`window.showDirectoryPicker`),
 * IndexedDB handle + compact index persistence, and native
 * `DecompressionStream('deflate')` — no uploads, no backend proxy required.
 *
 * Supported binary formats:
 *   - `.build.info` (BPSV typed pipe-delimited product manifest)
 *   - `Data/config/XX/YY/<hash>` (Build / CDN key-value configs)
 *   - `Data/data/*.idx` (v7, v8, and legacy v5 local CASC index files)
 *   - `Data/data/data.XXX` (30-byte local CASC block header + BLTE frames)
 *   - `BLTE` (single-chunk and multi-chunk, 'N' raw, 'Z' zlib, 'F' recursive, 'E' encrypted)
 *   - `encoding` ('EN' header + binary-searched CKey -> EKey page table)
 *   - `root` ('TSFM' / MFST v0/v1/v2+ and pre-8.2 headerless legacy format)
 */

// ---------------------------------------------------------------------------
// Constants & Low-Level Binary Helpers
// ---------------------------------------------------------------------------

export const LOCAL_CASC_HEADER_SIZE = 30;

const DB_NAME = 'wowcosmos-local-casc-v1';
const DB_VERSION = 1;
const STORE_HANDLES = 'handles';
const STORE_CACHE = 'cache';
const HANDLE_RECORD_KEY = 'primary';

const BLTE_MAGIC = 0x424c5445; // 'BLTE' big-endian
const TSFM_MAGIC_LE = 0x4d465354; // 'TSFM' bytes -> 'MFST' little-endian
const LOCALE_ENUS = 0x02;
const LOCALE_ALL = 0xffffffff;
const CONTENT_FLAG_LOW_VIOLENCE = 0x80;
const CONTENT_FLAG_NO_NAME_HASH = 0x10000000;
const STREAMING_ENCODING_THRESHOLD_BYTES = 4 * 1024 * 1024;

const LOCALE_TAG_FLAGS = {
  enus: 0x02,
  kokr: 0x04,
  frfr: 0x10,
  dede: 0x20,
  zhcn: 0x40,
  eses: 0x80,
  zhtw: 0x100,
  engb: 0x200,
  encn: 0x400,
  entw: 0x800,
  esmx: 0x1000,
  ruru: 0x2000,
  ptbr: 0x4000,
  itit: 0x8000,
  ptpt: 0x10000,
};

const PRODUCT_LABELS = {
  wow: 'Retail',
  wow_classic: 'Classic',
  wow_classic_era: 'Classic Era',
  wow_classic_titan: 'Classic Titan',
  wow_anniversary: 'Classic Anniversary',
  wowt: 'PTR',
  wowxptr: 'PTR 2',
  wow_beta: 'Beta',
  wow_classic_ptr: 'Classic PTR',
  wow_classic_beta: 'Classic Beta',
  wow_classic_era_ptr: 'Classic Era PTR',
};

const HEX_TABLE = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));
const TEXT_DECODER = new TextDecoder('utf-8');

function toBytes(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  throw new TypeError('Expected Uint8Array or ArrayBuffer');
}

function makeView(bytes) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

function bytesToHex(bytes, offset = 0, length = bytes.length - offset) {
  let out = '';
  const end = offset + length;
  for (let i = offset; i < end; i++) {
    out += HEX_TABLE[bytes[i]];
  }
  return out;
}

function hexToBytes(hex) {
  if (typeof hex !== 'string') return null;
  const clean = hex.trim();
  if (clean.length === 0 || (clean.length & 1) !== 0) return null;
  const out = new Uint8Array(clean.length >>> 1);
  for (let i = 0; i < out.length; i++) {
    const hi = parseHexNibble(clean.charCodeAt(i * 2));
    const lo = parseHexNibble(clean.charCodeAt(i * 2 + 1));
    if (hi < 0 || lo < 0) return null;
    out[i] = (hi << 4) | lo;
  }
  return out;
}

function parseHexNibble(code) {
  if (code >= 48 && code <= 57) return code - 48; // 0-9
  if (code >= 97 && code <= 102) return code - 87; // a-f
  if (code >= 65 && code <= 70) return code - 55; // A-F
  return -1;
}

function compareBytes(a, aOff, b, bOff, len) {
  for (let i = 0; i < len; i++) {
    const diff = a[aOff + i] - b[bOff + i];
    if (diff !== 0) return diff;
  }
  return 0;
}

function isAllZero(bytes, offset, len) {
  for (let i = 0; i < len; i++) {
    if (bytes[offset + i] !== 0) return false;
  }
  return true;
}

function formatProductLabel(product) {
  if (!product) return 'World of Warcraft';
  const key = product.toLowerCase();
  if (PRODUCT_LABELS[key]) return PRODUCT_LABELS[key];
  return key
    .replace(/^wow[_-]?/, '')
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ') || product;
}

function hasBlteMagicAt(bytes, offset) {
  if (offset < 0 || offset + 4 > bytes.length) return false;
  return (
    bytes[offset] === 0x42 &&
    bytes[offset + 1] === 0x4c &&
    bytes[offset + 2] === 0x54 &&
    bytes[offset + 3] === 0x45
  );
}

function detectLocaleFromTags(tags) {
  if (typeof tags !== 'string' || !tags) return LOCALE_ENUS;
  const matches = tags.match(/\b(enUS|enGB|deDE|frFR|esES|esMX|ptBR|ptPT|itIT|ruRU|koKR|zhCN|zhTW|enCN|enTW)\b/gi);
  if (!matches || matches.length === 0) return LOCALE_ENUS;
  let mask = 0;
  for (const m of matches) {
    const bit = LOCALE_TAG_FLAGS[m.toLowerCase()];
    if (bit) mask |= bit;
  }
  return mask || LOCALE_ENUS;
}

/**
 * Strip the 30-byte local CASC `data.XXX` block header if present, returning a
 * `Uint8Array` view beginning at the `'BLTE'` magic bytes (or `null` if invalid).
 *
 * Local `data.XXX` 30-byte header layout:
 *   [0..15]  16-byte reversed EKey
 *   [16..19] 4-byte LE encodedSize (includes this 30-byte header)
 *   [20..21] 2-byte flags
 *   [22..29] 8-byte checksums
 *   [30..]   'BLTE' frame
 */
export function stripLocalCascHeader(input) {
  const bytes = toBytes(input);
  if (bytes.length >= LOCAL_CASC_HEADER_SIZE + 8 && hasBlteMagicAt(bytes, LOCAL_CASC_HEADER_SIZE)) {
    const view = makeView(bytes);
    const headerEncodedSize = view.getUint32(16, true);
    if (headerEncodedSize >= LOCAL_CASC_HEADER_SIZE + 8 && headerEncodedSize <= bytes.length) {
      return bytes.subarray(LOCAL_CASC_HEADER_SIZE, headerEncodedSize);
    }
    return bytes.subarray(LOCAL_CASC_HEADER_SIZE);
  }
  if (bytes.length >= 8 && hasBlteMagicAt(bytes, 0)) {
    return bytes;
  }
  return null;
}

// ---------------------------------------------------------------------------
// 1. Pure Binary & Text Parsers
// ---------------------------------------------------------------------------

/**
 * Parse Blizzard's pipe-delimited `.build.info` BPSV file.
 * Supports real Blizzard column headers (`Branch!STRING:0`, `Active!DEC:1`,
 * `Build Key!HEX:16`, `CDN Key!HEX:16`, `Product!STRING:0`, `Version!STRING:0`,
 * `Tags!STRING:0`) and multi-product installs (`wow`, `wow_classic`,
 * `wow_classic_era`, `wowt`, `wow_beta`, `wowxptr`, etc.).
 * Returns installed active products with `{ product, label, version, buildKey, cdnKey, active }`.
 */
export function parseBuildInfo(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const cleanText = text.replace(/^\uFEFF/, '');
  const lines = cleanText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));
  if (lines.length < 2) return [];

  const rawHeaders = lines[0].split('|').map((col) => col.split('!')[0].trim());
  const normHeaders = rawHeaders.map((h) => h.toLowerCase().replace(/\s+/g, ''));
  const hasActiveCol = normHeaders.includes('active');

  const allEntries = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split('|');
    const row = {};
    for (let j = 0; j < normHeaders.length; j++) {
      row[normHeaders[j]] = (cols[j] ?? '').trim();
    }

    const buildKey = (row.buildkey || '').toLowerCase();
    if (!/^[0-9a-f]{32}$/.test(buildKey)) continue;
    const cdnKey = (row.cdnkey || '').toLowerCase();
    // Note: `Branch` is region ('us'/'eu'/...), never product; default to 'wow' when Product is omitted.
    const product = (row.product || 'wow').trim();
    const version = (row.version || '').trim();
    const active = hasActiveCol ? row.active === '1' : true;
    const tags = (row.tags || '').trim();

    const entry = {
      product,
      label: formatProductLabel(product),
      version,
      buildKey,
      cdnKey,
      active,
    };
    if (tags) {
      entry.tags = tags;
    }

    allEntries.push(entry);
  }

  const activeEntries = allEntries.filter((entry) => entry.active);
  const chosen = activeEntries.length > 0 ? activeEntries : allEntries;

  // Deduplicate by product code, keeping the latest entry
  const byProduct = new Map();
  for (const entry of chosen) {
    byProduct.set(entry.product, entry);
  }
  return Array.from(byProduct.values());
}

/**
 * Parse Blizzard `Data/config/XX/YY/<hash>` key-value configuration files.
 */
export function parseKeyValueConfig(text) {
  const out = {};
  if (typeof text !== 'string') return out;
  const cleanText = text.replace(/^\uFEFF/, '');
  for (const rawLine of cleanText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim();
    if (key) out[key] = val;
  }
  return out;
}

/**
 * Internal helper that parses a `.idx` header and invokes `onEntry` for every
 * valid entry. Supports local CASC `.idx` v7 & v8 guarded headers (including
 * uncompacted 0x1000 journal pages) and legacy v5 (`FILE_INDEX_HEADER_V1`) headers.
 */
function iterateIdxEntries(input, onEntry) {
  const bytes = toBytes(input);
  if (bytes.length < 24) return 0;
  const view = makeView(bytes);

  let version = 0;
  let encodedSizeLength = 4;
  let storageOffsetLength = 5;
  let ekeyLength = 9;
  let fileOffsetBits = 30;
  let entriesStart = 0;
  let entriesSize = 0;
  let isPagedJournal = false;

  const firstU32 = view.getUint32(0, true);
  const guardedVersion = bytes.length >= 16 ? view.getUint16(8, true) : 0;

  if (firstU32 >= 16 && firstU32 <= 64 && guardedVersion >= 6 && guardedVersion <= 10) {
    // Guarded v7 / v8 header: [headerHashSize(4)][headerHash(4)][headerPayload(headerHashSize)]
    const headerHashSize = firstU32;
    version = guardedVersion;
    encodedSizeLength = bytes[12] || 4;
    storageOffsetLength = bytes[13] || 5;
    ekeyLength = bytes[14] || 9;
    fileOffsetBits = bytes[15] || 30;

    if (
      encodedSizeLength < 1 || encodedSizeLength > 8 ||
      storageOffsetLength < 1 || storageOffsetLength > 8 ||
      ekeyLength < 1 || ekeyLength > 16 ||
      fileOffsetBits < 1 || fileOffsetBits > 40
    ) {
      return 0;
    }

    const entrySize = ekeyLength + storageOffsetLength + encodedSizeLength;
    const rawAfterHeader = 8 + headerHashSize;
    const alignedAfterHeader = (rawAfterHeader + 0x0f) & ~0x0f;

    // Prefer 16-byte-aligned guarded entries block (standard v7/v8)
    let blockHeaderOff = -1;
    if (alignedAfterHeader + 8 <= bytes.length) {
      const candidateSize = view.getUint32(alignedAfterHeader, true);
      if (
        candidateSize > 0 &&
        candidateSize % entrySize === 0 &&
        alignedAfterHeader + 8 + candidateSize <= bytes.length
      ) {
        blockHeaderOff = alignedAfterHeader;
      }
    }
    // Fallback: unpadded entries block immediately after header payload
    if (blockHeaderOff < 0 && rawAfterHeader !== alignedAfterHeader && rawAfterHeader + 8 <= bytes.length) {
      const candidateSize = view.getUint32(rawAfterHeader, true);
      if (
        candidateSize > 0 &&
        candidateSize % entrySize === 0 &&
        rawAfterHeader + 8 + candidateSize <= bytes.length
      ) {
        blockHeaderOff = rawAfterHeader;
      }
    }

    if (blockHeaderOff >= 0) {
      entriesSize = view.getUint32(blockHeaderOff, true);
      entriesStart = blockHeaderOff + 8;
    } else if (bytes.length >= 0x1200) {
      // Uncompacted v7/v8 `.idx` with empty main block and 512-byte journal pages at 0x1000
      isPagedJournal = true;
    } else {
      return 0;
    }
  } else {
    // Legacy unguarded v5 header (`FILE_INDEX_HEADER_V1`, 48 bytes)
    version = view.getUint16(0, true);
    if (version < 4 || version > 7 || bytes.length < 48) return 0;

    const v5SizeLen = bytes[24];
    const v5OffLen = bytes[25];
    const v5KeyLen = bytes[26];
    const v5OffBits = bytes[27];

    if (
      v5SizeLen >= 1 && v5SizeLen <= 8 &&
      v5OffLen >= 1 && v5OffLen <= 8 &&
      v5KeyLen >= 1 && v5KeyLen <= 16 &&
      v5OffBits >= 1 && v5OffBits <= 40
    ) {
      encodedSizeLength = v5SizeLen;
      storageOffsetLength = v5OffLen;
      ekeyLength = v5KeyLen;
      fileOffsetBits = v5OffBits;
      const entrySize = ekeyLength + storageOffsetLength + encodedSizeLength;
      const eKeyCount1 = view.getUint32(28, true);
      const eKeyCount2 = view.getUint32(32, true);
      const totalCount = eKeyCount1 + eKeyCount2;
      entriesStart = 48;
      if (totalCount > 0 && entriesStart + totalCount * entrySize <= bytes.length) {
        entriesSize = totalCount * entrySize;
      } else {
        entriesSize = Math.floor((bytes.length - entriesStart) / entrySize) * entrySize;
      }
    } else {
      return 0;
    }
  }

  const entrySize = ekeyLength + storageOffsetLength + encodedSizeLength;
  if (entrySize <= 0) return 0;

  const useFast30Bit =
    storageOffsetLength === 5 && fileOffsetBits === 30 && encodedSizeLength === 4;
  const shift = useFast30Bit ? 0n : BigInt(fileOffsetBits);
  const offsetMask = useFast30Bit ? 0n : (1n << shift) - 1n;

  function emitEntryAt(pos) {
    if (isAllZero(bytes, pos, ekeyLength)) return false;

    const offStart = pos + ekeyLength;
    const sizeStart = offStart + storageOffsetLength;
    let archiveIndex;
    let offset;
    let size;

    if (useFast30Bit) {
      const idxHigh = bytes[offStart];
      const idxLow =
        ((bytes[offStart + 1] << 24) |
          (bytes[offStart + 2] << 16) |
          (bytes[offStart + 3] << 8) |
          bytes[offStart + 4]) >>>
        0;
      archiveIndex = (idxHigh << 2) | (idxLow >>> 30);
      offset = idxLow & 0x3fffffff;
      size = view.getUint32(sizeStart, true);
    } else {
      let rawOff = 0n;
      for (let b = 0; b < storageOffsetLength; b++) {
        rawOff = (rawOff << 8n) | BigInt(bytes[offStart + b]);
      }
      archiveIndex = Number(rawOff >> shift);
      offset = Number(rawOff & offsetMask);

      size = 0;
      for (let b = 0; b < encodedSizeLength; b++) {
        size += bytes[sizeStart + b] * 2 ** (b * 8);
      }
    }

    if (size === 0) return false;
    onEntry(bytes, pos, ekeyLength, archiveIndex, offset, size);
    return true;
  }

  let count = 0;
  if (isPagedJournal) {
    const PAGE_SIZE = 0x200;
    const alignedEntrySize = (entrySize + 3) & ~3;
    for (let pageStart = 0x1000; pageStart < bytes.length; pageStart += PAGE_SIZE) {
      const pageEnd = Math.min(bytes.length, pageStart + PAGE_SIZE);
      let pos = pageStart;
      while (pos + 4 + entrySize <= pageEnd) {
        const guardHash = view.getUint32(pos, true);
        if (guardHash === 0 || (guardHash & 0x80000000) === 0) break;
        if (emitEntryAt(pos + 4)) count++;
        pos += 4 + alignedEntrySize;
      }
    }
    return count;
  }

  if (entriesStart + entrySize > bytes.length) return 0;
  const maxEnd = Math.min(bytes.length, entriesStart + entriesSize);
  for (let pos = entriesStart; pos + entrySize <= maxEnd; pos += entrySize) {
    if (emitEntryAt(pos)) count++;
  }

  return count;
}

/**
 * Parse a Blizzard local CASC `Data/data/*.idx` binary file.
 * Returns a `Map` mapping 9-byte truncated EKey (18-char lowercase hex)
 * to `{ archiveIndex, offset, size }`.
 */
export function parseIdxFile(input, targetMap = new Map()) {
  iterateIdxEntries(input, (bytes, keyOff, keyLen, archiveIndex, offset, size) => {
    const prefixLen = Math.min(9, keyLen);
    const keyHex = bytesToHex(bytes, keyOff, prefixLen);
    targetMap.set(keyHex, { archiveIndex, offset, size });
  });
  return targetMap;
}

/**
 * Compact 256-bucket sorted binary index for all local `.idx` files.
 * Stores 9-byte truncated EKeys in a flat `Uint8Array` + typed metadata arrays
 * (~19 bytes per entry -> ~38 MB for 2M Retail files with near-zero GC overhead).
 */
class CompactIdxTable {
  constructor(keys, archiveIndices, offsets, sizes, bucketOffsets) {
    this.keys = keys; // Uint8Array (count * 9)
    this.archiveIndices = archiveIndices; // Uint16Array (count)
    this.offsets = offsets; // Uint32Array (count)
    this.sizes = sizes; // Uint32Array (count)
    this.bucketOffsets = bucketOffsets; // Uint32Array (257)
    this.count = archiveIndices.length;
  }

  static fromIdxBuffers(buffers) {
    const bucketCounts = new Uint32Array(256);
    let totalRaw = 0;

    // Pass 1: count entries per first-byte bucket
    for (const buf of buffers) {
      iterateIdxEntries(buf, (bytes, keyOff) => {
        bucketCounts[bytes[keyOff]]++;
        totalRaw++;
      });
    }

    const bucketOffsets = new Uint32Array(257);
    for (let b = 0; b < 256; b++) {
      bucketOffsets[b + 1] = bucketOffsets[b] + bucketCounts[b];
    }

    const keys = new Uint8Array(totalRaw * 9);
    const archiveIndices = new Uint16Array(totalRaw);
    const offsets = new Uint32Array(totalRaw);
    const sizes = new Uint32Array(totalRaw);
    const cursors = bucketOffsets.slice(0, 256);

    // Pass 2: scatter into buckets
    for (const buf of buffers) {
      iterateIdxEntries(buf, (bytes, keyOff, keyLen, archiveIndex, offset, size) => {
        const b0 = bytes[keyOff];
        const idx = cursors[b0]++;
        const copyLen = Math.min(9, keyLen);
        keys.set(bytes.subarray(keyOff, keyOff + copyLen), idx * 9);
        archiveIndices[idx] = archiveIndex;
        offsets[idx] = offset;
        sizes[idx] = size;
      });
    }

    // Pass 3: sort each bucket by 9-byte key (preserving insertion order for duplicates)
    for (let b = 0; b < 256; b++) {
      const start = bucketOffsets[b];
      const end = bucketOffsets[b + 1];
      const len = end - start;
      if (len <= 1) continue;

      const order = new Uint32Array(len);
      for (let i = 0; i < len; i++) order[i] = start + i;
      order.sort((ia, ib) => {
        const cmp = compareBytes(keys, ia * 9, keys, ib * 9, 9);
        return cmp !== 0 ? cmp : ia - ib;
      });

      const tmpKeys = new Uint8Array(len * 9);
      const tmpArch = new Uint16Array(len);
      const tmpOff = new Uint32Array(len);
      const tmpSize = new Uint32Array(len);
      for (let i = 0; i < len; i++) {
        const src = order[i];
        tmpKeys.set(keys.subarray(src * 9, src * 9 + 9), i * 9);
        tmpArch[i] = archiveIndices[src];
        tmpOff[i] = offsets[src];
        tmpSize[i] = sizes[src];
      }
      keys.set(tmpKeys, start * 9);
      archiveIndices.set(tmpArch, start);
      offsets.set(tmpOff, start);
      sizes.set(tmpSize, start);
    }

    return new CompactIdxTable(keys, archiveIndices, offsets, sizes, bucketOffsets);
  }

  lookupBytes(ekeyBytes) {
    if (!ekeyBytes || ekeyBytes.length < 9 || this.count === 0) return null;
    const b0 = ekeyBytes[0];
    let lo = this.bucketOffsets[b0];
    const bucketEnd = this.bucketOffsets[b0 + 1];
    let hi = bucketEnd - 1;
    const keys = this.keys;

    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const cmp = compareBytes(keys, mid * 9, ekeyBytes, 0, 9);
      if (cmp === 0) {
        // Advance to the latest entry if duplicate keys exist in this bucket
        let best = mid;
        while (best + 1 < bucketEnd && compareBytes(keys, (best + 1) * 9, ekeyBytes, 0, 9) === 0) {
          best++;
        }
        return {
          archiveIndex: this.archiveIndices[best],
          offset: this.offsets[best],
          size: this.sizes[best],
        };
      }
      if (cmp < 0) lo = mid + 1;
      else hi = mid - 1;
    }
    return null;
  }

  lookupHex(ekeyHex) {
    if (typeof ekeyHex !== 'string' || ekeyHex.length < 18) return null;
    const bytes = hexToBytes(ekeyHex.slice(0, 18));
    if (!bytes) return null;
    return this.lookupBytes(bytes);
  }
}

// ---------------------------------------------------------------------------
// BLTE Async Decompressor (Native DecompressionStream('deflate'))
// ---------------------------------------------------------------------------

async function inflateZlib(compressedBytes) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('DecompressionStream("deflate") is not available in this browser/runtime');
  }

  const ds = new DecompressionStream('deflate');
  const writer = ds.writable.getWriter();
  const reader = ds.readable.getReader();

  // Attach error handler to write promise so corrupt streams never emit unhandled rejections
  let writeError = null;
  const writeDone = writer
    .write(compressedBytes)
    .then(() => writer.close())
    .catch((err) => {
      writeError = err;
    });

  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }

  await writeDone;
  if (writeError) throw writeError;

  if (chunks.length === 0) return new Uint8Array(0);
  if (chunks.length === 1) return chunks[0];
  const out = new Uint8Array(total);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk, pos);
    pos += chunk.byteLength;
  }
  return out;
}

async function decodeBLTEChunk(chunkBytes, expectedDecompSize = 0) {
  if (!chunkBytes || chunkBytes.length === 0) {
    return new Uint8Array(0);
  }
  const mode = chunkBytes[0];
  const payload = chunkBytes.subarray(1);

  if (mode === 0x4e) {
    // 'N' - uncompressed raw bytes
    return payload;
  }
  if (mode === 0x5a) {
    // 'Z' - zlib compressed
    return inflateZlib(payload);
  }
  if (mode === 0x46) {
    // 'F' - recursive BLTE frame
    return decodeBLTE(payload);
  }
  if (mode === 0x45) {
    // 'E' - encrypted chunk: fill zeros gracefully without crashing
    return new Uint8Array(expectedDecompSize > 0 ? expectedDecompSize : 0);
  }
  throw new Error(`Unsupported BLTE chunk mode: 0x${mode.toString(16)}`);
}

/**
 * Decode a Blizzard BLTE frame into raw uncompressed bytes.
 * Supports single-chunk (`headerSize === 0`) and chunked frames with modes
 * `'N'` (raw), `'Z'` (zlib via native `DecompressionStream('deflate')`),
 * `'F'` (recursive BLTE), and `'E'` (encrypted -> zero-filled).
 */
export async function decodeBLTE(input) {
  const bytes = toBytes(input);
  if (bytes.length < 8) {
    throw new Error(`BLTE buffer too small (${bytes.length} bytes)`);
  }
  const view = makeView(bytes);
  const magic = view.getUint32(0, false);
  if (magic !== BLTE_MAGIC) {
    throw new Error(`Invalid BLTE magic: 0x${magic.toString(16).padStart(8, '0')}`);
  }

  const headerSize = view.getUint32(4, false);
  if (headerSize === 0) {
    return decodeBLTEChunk(bytes.subarray(8), 0);
  }

  if (headerSize < 12 || headerSize > bytes.length) {
    throw new Error(`Invalid BLTE headerSize: ${headerSize} (buffer length ${bytes.length})`);
  }

  const chunkCount = (bytes[9] << 16) | (bytes[10] << 8) | bytes[11];
  if (chunkCount === 0) return new Uint8Array(0);

  const chunkSpecs = new Array(chunkCount);
  let dataPos = headerSize;
  for (let i = 0; i < chunkCount; i++) {
    const entryOff = 12 + i * 24;
    if (entryOff + 24 > headerSize) {
      throw new Error(`BLTE chunk table truncated at chunk ${i}/${chunkCount}`);
    }
    const compSize = view.getUint32(entryOff, false);
    const decompSize = view.getUint32(entryOff + 4, false);
    if (dataPos + compSize > bytes.length) {
      throw new Error(`BLTE chunk ${i} out of bounds (${dataPos} + ${compSize} > ${bytes.length})`);
    }
    chunkSpecs[i] = {
      slice: bytes.subarray(dataPos, dataPos + compSize),
      decompSize,
    };
    dataPos += compSize;
  }

  if (chunkCount === 1) {
    return decodeBLTEChunk(chunkSpecs[0].slice, chunkSpecs[0].decompSize);
  }

  // Decode multi-chunk frames in bounded concurrent batches for fast large-file decoding
  const decoded = new Array(chunkCount);
  const BATCH_SIZE = 16;
  for (let start = 0; start < chunkCount; start += BATCH_SIZE) {
    const end = Math.min(chunkCount, start + BATCH_SIZE);
    const batch = [];
    for (let i = start; i < end; i++) {
      batch.push(
        decodeBLTEChunk(chunkSpecs[i].slice, chunkSpecs[i].decompSize).then((out) => {
          decoded[i] = out;
        }),
      );
    }
    await Promise.all(batch);
  }

  let totalLength = 0;
  for (let i = 0; i < chunkCount; i++) {
    totalLength += decoded[i].byteLength;
  }

  const combined = new Uint8Array(totalLength);
  let writePos = 0;
  for (let i = 0; i < chunkCount; i++) {
    combined.set(decoded[i], writePos);
    writePos += decoded[i].byteLength;
  }
  return combined;
}

// ---------------------------------------------------------------------------
// Encoding Table Parser ('EN' CKey -> EKey binary search)
// ---------------------------------------------------------------------------

function createEncodingLookup({ version, cKeyLen, eKeyLen, pageSizeKb, pageCount, cKeySection }) {
  const pageSize = pageSizeKb * 1024;
  const indexEntrySize = cKeyLen + 16; // firstCKey + 16-byte page MD5
  const pagesOffset = pageCount * indexEntrySize;

  function findEntrySpan(cKeyBytes) {
    if (!cKeyBytes || cKeyBytes.length < cKeyLen || pageCount === 0) return null;

    // Binary search page index for last page with firstCKey <= target
    let lo = 0;
    let hi = pageCount - 1;
    let pageIdx = -1;

    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const off = mid * indexEntrySize;
      const cmp = compareBytes(cKeySection, off, cKeyBytes, 0, cKeyLen);
      if (cmp <= 0) {
        pageIdx = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (pageIdx < 0) return null;

    const pageStart = pagesOffset + pageIdx * pageSize;
    const pageEnd = Math.min(cKeySection.length, pageStart + pageSize);
    let pos = pageStart;

    while (pos + 6 + cKeyLen <= pageEnd) {
      const keyCount = cKeySection[pos];
      if (keyCount === 0) break;
      // Bytes pos+1..pos+5 are 5-byte big-endian decoded file size
      const cOff = pos + 6;
      const cmp = compareBytes(cKeySection, cOff, cKeyBytes, 0, cKeyLen);
      if (cmp === 0) {
        const eOff = cOff + cKeyLen;
        if (eOff + eKeyLen <= pageEnd) {
          const maxKeys = Math.min(keyCount, Math.floor((pageEnd - eOff) / eKeyLen));
          return { eOff, keyCount: maxKeys };
        }
        return null;
      }
      if (cmp > 0) return null;
      pos = cOff + cKeyLen + keyCount * eKeyLen;
    }

    return null;
  }

  function findEKeyBytes(cKeyBytes) {
    const span = findEntrySpan(cKeyBytes);
    if (!span) return null;
    return cKeySection.subarray(span.eOff, span.eOff + eKeyLen);
  }

  function findAllEKeyBytes(cKeyBytes) {
    const span = findEntrySpan(cKeyBytes);
    if (!span) return [];
    const out = new Array(span.keyCount);
    for (let i = 0; i < span.keyCount; i++) {
      const off = span.eOff + i * eKeyLen;
      out[i] = cKeySection.subarray(off, off + eKeyLen);
    }
    return out;
  }

  function findEKey(cKey) {
    const keyBytes = typeof cKey === 'string' ? hexToBytes(cKey) : toBytes(cKey);
    if (!keyBytes) return null;
    const found = findEKeyBytes(keyBytes);
    return found ? bytesToHex(found, 0, eKeyLen) : null;
  }

  function findAllEKeys(cKey) {
    const keyBytes = typeof cKey === 'string' ? hexToBytes(cKey) : toBytes(cKey);
    if (!keyBytes) return [];
    return findAllEKeyBytes(keyBytes).map((ek) => bytesToHex(ek, 0, eKeyLen));
  }

  return {
    version,
    cKeyLen,
    eKeyLen,
    pageSizeKb,
    pageCount,
    cKeySection,
    findEKey,
    findEKeyBytes,
    findAllEKeys,
    findAllEKeyBytes,
  };
}

function parseEncodingHeader(bytes) {
  if (bytes.length < 22) {
    throw new Error(`Encoding buffer too small (${bytes.length} bytes)`);
  }
  if (bytes[0] !== 0x45 || bytes[1] !== 0x4e) {
    throw new Error(`Invalid encoding magic: ${String.fromCharCode(bytes[0], bytes[1])}`);
  }

  const view = makeView(bytes);
  const version = bytes[2];
  const cKeyLen = bytes[3];
  const eKeyLen = bytes[4];
  const pageSizeKb = view.getUint16(5, false);
  // view.getUint16(7, false) = eKeyPageSizeKb
  const pageCount = view.getUint32(9, false);
  // view.getUint32(13, false) = eKeyPageCount
  // bytes[17] = unk
  const eSpecSize = view.getUint32(18, false);

  if (cKeyLen === 0 || eKeyLen === 0 || pageSizeKb === 0) {
    throw new Error('Invalid encoding table dimensions');
  }

  const cKeyIndexOffset = 22 + eSpecSize;
  const indexBytes = pageCount * (cKeyLen + 16);
  const pagesBytes = pageCount * pageSizeKb * 1024;
  return {
    version,
    cKeyLen,
    eKeyLen,
    pageSizeKb,
    pageCount,
    eSpecSize,
    cKeyIndexOffset,
    indexBytes,
    pagesBytes,
    cKeySectionSize: indexBytes + pagesBytes,
  };
}

/**
 * Parse a decoded Blizzard `'EN'` encoding table.
 * Retains only the compact CKey page index + CKey pages and performs binary
 * search lookups via `findEKey(cKeyHex)` / `findEKeyBytes(cKeyUint8)` (plus
 * `findAllEKeys` / `findAllEKeyBytes` for multi-EKey `keyCount > 1` entries).
 */
export function parseEncodingTable(input) {
  const bytes = toBytes(input);
  const hdr = parseEncodingHeader(bytes);
  const cKeySectionEnd = Math.min(bytes.length, hdr.cKeyIndexOffset + hdr.cKeySectionSize);

  if (hdr.cKeyIndexOffset + hdr.indexBytes > bytes.length) {
    throw new Error('Encoding table truncated before CKey page index');
  }

  // Copy only the CKey section when the unused ESpec/EKeySpec tail is substantial
  // so the full ~200 MB decoded encoding buffer can be garbage-collected.
  const sectionLen = cKeySectionEnd - hdr.cKeyIndexOffset;
  const cKeySection =
    bytes.length - sectionLen > 1024 * 1024
      ? bytes.slice(hdr.cKeyIndexOffset, cKeySectionEnd)
      : bytes.subarray(hdr.cKeyIndexOffset, cKeySectionEnd);

  return createEncodingLookup({
    version: hdr.version,
    cKeyLen: hdr.cKeyLen,
    eKeyLen: hdr.eKeyLen,
    pageSizeKb: hdr.pageSizeKb,
    pageCount: hdr.pageCount,
    cKeySection,
  });
}

// ---------------------------------------------------------------------------
// Root File Parser (MFST / TSFM v0/v1/v2+ and pre-8.2 legacy format)
// ---------------------------------------------------------------------------

function createRootLookup(fids, ckeys, meta = {}) {
  const count = fids.length;

  function findIndex(fileDataId) {
    const target = Number(fileDataId);
    if (!Number.isFinite(target) || target < 0 || count === 0) return -1;
    let lo = 0;
    let hi = count - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const v = fids[mid];
      if (v === target) return mid;
      if (v < target) lo = mid + 1;
      else hi = mid - 1;
    }
    return -1;
  }

  function findCKeyBytes(fileDataId) {
    const idx = findIndex(fileDataId);
    if (idx < 0) return null;
    const off = idx * 16;
    return ckeys.subarray(off, off + 16);
  }

  function findCKey(fileDataId) {
    const idx = findIndex(fileDataId);
    if (idx < 0) return null;
    return bytesToHex(ckeys, idx * 16, 16);
  }

  function has(fileDataId) {
    return findIndex(fileDataId) >= 0;
  }

  return {
    version: meta.version ?? 0,
    blocksParsed: meta.blocksParsed ?? 0,
    fileCount: count,
    fids,
    ckeys,
    findCKey,
    findCKeyBytes,
    has,
  };
}

function scoreRootBlock(localeFlags, contentFlags, preferredLocale = LOCALE_ENUS) {
  const targetLocale = preferredLocale || LOCALE_ENUS;
  const matchesPreferred =
    (localeFlags & targetLocale) !== 0 ||
    localeFlags === LOCALE_ALL ||
    localeFlags === 0;
  const isEnUsFallback = (localeFlags & LOCALE_ENUS) !== 0;
  const isLowViolence = (contentFlags & CONTENT_FLAG_LOW_VIOLENCE) !== 0;
  return (
    (matchesPreferred ? 10 : isEnUsFallback ? 5 : 1) +
    (isLowViolence ? 0 : 5) +
    (localeFlags === LOCALE_ALL ? 2 : 0)
  );
}

/**
 * Parse a decoded WoW `root` file (`TSFM` / MFST v0/v1/v2+ or pre-8.2 headerless
 * legacy format) into a compact sorted `(fids: Uint32Array, ckeys: Uint8Array)`
 * lookup structure.
 *
 * Supported headers:
 *   - WoW 10.1.7+ / 11.x / 12.x MFST v1 & v2:
 *       magic('TSFM', 4B), headerSize(4B, typically 24), version(4B: 1 or 2),
 *       totalFileCount(4B), namedFileCount(4B), [padding(4B)]
 *     - version 1 block header (12B): numRecords(4B), contentFlags(4B), localeFlags(4B)
 *     - version 2 block header (17B): numRecords(4B), localeFlags(4B),
 *         contentFlags1(4B), contentFlags2(4B), contentFlags3(1B)
 *         -> contentFlags = (cf1 | cf2 | (cf3 << 17)) >>> 0
 *   - WoW 8.2 - 10.1.5 MFST v0:
 *       magic('TSFM', 4B), totalFileCount(4B), namedFileCount(4B) (12B header)
 *   - Pre-8.2 headerless legacy:
 *       interleaved [16B CKey, 8B NameHash] records
 */
export function parseRootFile(input, { localeFlags: preferredLocale = LOCALE_ENUS } = {}) {
  const bytes = toBytes(input);
  if (bytes.length < 12) {
    throw new Error(`Root buffer too small (${bytes.length} bytes)`);
  }
  const view = makeView(bytes);
  const magicLE = view.getUint32(0, true);

  let off = 0;
  let version = 0;
  let totalFileCount = 0;
  let namedFileCount = 0;
  let isLegacyInterleaved = false;

  if (magicLE === TSFM_MAGIC_LE) {
    const firstU32 = view.getUint32(4, true);
    const secondU32 = view.getUint32(8, true);

    // WoW 10.1.7+ / 11.x / 12.x MFST header:
    // headerSize (20..64, typically 24), version (1 or 2), totalFileCount, namedFileCount
    const looksLikeModernHeader =
      firstU32 >= 20 &&
      firstU32 <= 64 &&
      (firstU32 & 3) === 0 &&
      (secondU32 === 1 || secondU32 === 2) &&
      bytes.length >= firstU32 &&
      view.getUint32(16, true) <= view.getUint32(12, true);

    if (looksLikeModernHeader) {
      version = secondU32;
      totalFileCount = view.getUint32(12, true);
      namedFileCount = view.getUint32(16, true);
      off = firstU32;
    } else {
      // WoW 8.2 - 10.1.6 TSFM v0 header: totalFileCount, namedFileCount (12 bytes)
      version = 0;
      totalFileCount = firstU32;
      namedFileCount = secondU32;
      off = 12;
    }
  } else {
    // Pre-8.2 headerless legacy root: interleaved [16B CKey, 8B NameHash] records
    isLegacyInterleaved = true;
    version = -1;
    off = 0;
  }

  const allowNamelessFiles = totalFileCount === 0 || totalFileCount !== namedFileCount;

  const fidToOffset = new Map();
  const fidToScore = new Map();
  let blocksParsed = 0;

  while (off + 12 <= bytes.length) {
    const numRecords = view.getUint32(off, true);
    let contentFlags = 0;
    let localeFlags = 0;

    if (!isLegacyInterleaved && version >= 2) {
      if (off + 17 > bytes.length) break;
      localeFlags = view.getUint32(off + 4, true);
      const cf1 = view.getUint32(off + 8, true);
      const cf2 = view.getUint32(off + 12, true);
      const cf3 = bytes[off + 16];
      contentFlags = (cf1 | cf2 | (cf3 << 17)) >>> 0;
      off += 17;
    } else {
      contentFlags = view.getUint32(off + 4, true);
      localeFlags = view.getUint32(off + 8, true);
      off += 12;
    }

    if (numRecords > 5_000_000) {
      throw new Error(`Root block ${blocksParsed} has implausible numRecords=${numRecords}`);
    }

    const deltasOff = off;
    const deltasBytes = numRecords * 4;

    if (isLegacyInterleaved) {
      const recordsBytes = numRecords * 24;
      if (off + deltasBytes + recordsBytes > bytes.length) break;

      const recordsOff = off + deltasBytes;
      const score = scoreRootBlock(localeFlags, contentFlags, preferredLocale);
      let fid = 0;
      for (let i = 0; i < numRecords; i++) {
        const delta = view.getInt32(deltasOff + i * 4, true);
        fid = i === 0 ? delta : (fid + 1 + delta);
        if (fid < 0) continue;
        const prevScore = fidToScore.get(fid);
        if (prevScore === undefined || score > prevScore) {
          fidToOffset.set(fid, recordsOff + i * 24);
          fidToScore.set(fid, score);
        }
      }
      off += deltasBytes + recordsBytes;
    } else {
      const hasNameHashes = !(allowNamelessFiles && (contentFlags & CONTENT_FLAG_NO_NAME_HASH) !== 0);
      const ckeysBytes = numRecords * 16;
      const hashesBytes = hasNameHashes ? numRecords * 8 : 0;
      if (off + deltasBytes + ckeysBytes + hashesBytes > bytes.length) break;

      const ckeysOff = off + deltasBytes;
      const score = scoreRootBlock(localeFlags, contentFlags, preferredLocale);
      let fid = 0;
      for (let i = 0; i < numRecords; i++) {
        const delta = view.getInt32(deltasOff + i * 4, true);
        fid = i === 0 ? delta : (fid + 1 + delta);
        if (fid < 0) continue;
        const prevScore = fidToScore.get(fid);
        if (prevScore === undefined || score > prevScore) {
          fidToOffset.set(fid, ckeysOff + i * 16);
          fidToScore.set(fid, score);
        }
      }
      off += deltasBytes + ckeysBytes + hashesBytes;
    }

    blocksParsed++;
  }

  // Pack into compact sorted TypedArrays so the raw root buffer can be freed
  const count = fidToOffset.size;
  const fids = new Uint32Array(count);
  let cursor = 0;
  for (const fid of fidToOffset.keys()) {
    fids[cursor++] = fid >>> 0;
  }
  fids.sort();

  const ckeys = new Uint8Array(count * 16);
  for (let i = 0; i < count; i++) {
    const srcOff = fidToOffset.get(fids[i]);
    ckeys.set(bytes.subarray(srcOff, srcOff + 16), i * 16);
  }

  return createRootLookup(fids, ckeys, { version, blocksParsed });
}

// ---------------------------------------------------------------------------
// 2. IndexedDB Persistence Helpers (Graceful No-Op When Unavailable)
// ---------------------------------------------------------------------------

function openCascDB() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_HANDLES)) {
          db.createObjectStore(STORE_HANDLES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_CACHE)) {
          db.createObjectStore(STORE_CACHE, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet(storeName, key) {
  const db = await openCascDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
      tx.onabort = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function idbPut(storeName, record) {
  const db = await openCascDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

async function idbDelete(storeName, key) {
  const db = await openCascDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

// ---------------------------------------------------------------------------
// 3. File System Access Directory Traversal Helpers
// ---------------------------------------------------------------------------

async function getDirectoryCaseInsensitive(parentHandle, name) {
  try {
    return await parentHandle.getDirectoryHandle(name);
  } catch {
    // Fall back to case-insensitive scan (macOS/Linux/custom folder casing)
    const lower = name.toLowerCase();
    if (typeof parentHandle.entries === 'function') {
      for await (const [entryName, handle] of parentHandle.entries()) {
        if (handle.kind === 'directory' && entryName.toLowerCase() === lower) {
          return handle;
        }
      }
    }
    return null;
  }
}

async function getFileCaseInsensitive(parentHandle, name) {
  try {
    return await parentHandle.getFileHandle(name);
  } catch {
    const lower = name.toLowerCase();
    if (typeof parentHandle.entries === 'function') {
      for await (const [entryName, handle] of parentHandle.entries()) {
        if (handle.kind === 'file' && entryName.toLowerCase() === lower) {
          return handle;
        }
      }
    }
    return null;
  }
}

async function readTextFromHandle(fileHandle) {
  const file = await fileHandle.getFile();
  if (typeof file.text === 'function') return file.text();
  const ab = await file.arrayBuffer();
  return TEXT_DECODER.decode(new Uint8Array(ab));
}

async function readBytesFromHandle(fileHandle) {
  const file = await fileHandle.getFile();
  return new Uint8Array(await file.arrayBuffer());
}

/**
 * Resolve either the top-level `World of Warcraft` directory or its `Data`
 * subfolder into `{ dataDir, configDir, buildInfoText }`.
 */
async function resolveWowLayout(rootHandle) {
  const buildInfoHandle = await getFileCaseInsensitive(rootHandle, '.build.info');

  // Case 1: User picked the `Data` subfolder directly (contains both `data/` and `config/`)
  const directData = await getDirectoryCaseInsensitive(rootHandle, 'data');
  const directConfig = await getDirectoryCaseInsensitive(rootHandle, 'config');
  if (directData && directConfig) {
    return {
      dataDir: directData,
      configDir: directConfig,
      buildInfoText: buildInfoHandle ? await readTextFromHandle(buildInfoHandle) : null,
    };
  }

  // Case 2: User picked top-level `World of Warcraft` folder (contains `Data/data/` & `Data/config/`)
  const dataRoot = directData || (await getDirectoryCaseInsensitive(rootHandle, 'Data'));
  if (!dataRoot) return null;

  const dataDir = await getDirectoryCaseInsensitive(dataRoot, 'data');
  const configDir = await getDirectoryCaseInsensitive(dataRoot, 'config');
  if (!dataDir || !configDir) return null;

  const buildInfoText = buildInfoHandle ? await readTextFromHandle(buildInfoHandle) : null;
  return { dataDir, configDir, buildInfoText };
}

function extractBuildNumber(buildName) {
  if (typeof buildName !== 'string') return 0;
  const m = /WOW-(\d+)/i.exec(buildName) || /(\d{4,6})/.exec(buildName);
  return m ? parseInt(m[1], 10) : 0;
}

/**
 * Fallback discovery when a user picks `Data/` directly (so `.build.info` in
 * the parent folder isn't accessible): scans `Data/config/XX/YY/<hash>` for
 * valid build config files containing `root` and `encoding`. When `idxTable`
 * is provided, prefers configs whose `encoding` EKey exists in local `.idx`
 * archives and chooses the highest build number per product.
 */
async function discoverProductsFromConfigDir(configDir, idxTable = null) {
  const found = [];
  if (typeof configDir.entries !== 'function') return found;

  for await (const [xxName, xxHandle] of configDir.entries()) {
    if (xxHandle.kind !== 'directory' || xxName.length !== 2) continue;
    for await (const [yyName, yyHandle] of xxHandle.entries()) {
      if (yyHandle.kind !== 'directory' || yyName.length !== 2) continue;
      for await (const [hashName, fileHandle] of yyHandle.entries()) {
        if (fileHandle.kind !== 'file' || !/^[0-9a-f]{32}$/i.test(hashName)) continue;
        try {
          const text = await readTextFromHandle(fileHandle);
          const cfg = parseKeyValueConfig(text);
          if (cfg.root && cfg.encoding) {
            const product = (cfg['build-uid'] || 'wow').trim();
            const version = (cfg['build-name'] || '').trim();
            const encParts = cfg.encoding.trim().split(/\s+/).filter(Boolean);
            const encEKey = (encParts[1] || encParts[0] || '').toLowerCase();
            const hasLocalEncoding = idxTable ? Boolean(idxTable.lookupHex(encEKey)) : true;
            found.push({
              product,
              label: formatProductLabel(product),
              version,
              buildKey: hashName.toLowerCase(),
              cdnKey: '',
              active: true,
              _hasLocalEncoding: hasLocalEncoding,
              _buildNum: extractBuildNumber(version),
            });
          }
        } catch {
          // Ignore unreadable config entries
        }
      }
    }
  }

  const byProduct = new Map();
  for (const item of found) {
    const prev = byProduct.get(item.product);
    if (
      !prev ||
      (item._hasLocalEncoding && !prev._hasLocalEncoding) ||
      (item._hasLocalEncoding === prev._hasLocalEncoding && item._buildNum >= prev._buildNum)
    ) {
      byProduct.set(item.product, item);
    }
  }
  return Array.from(byProduct.values()).map(({ _hasLocalEncoding, _buildNum, ...entry }) => entry);
}

async function readConfigFileByHash(configDir, hashHex) {
  const hash = hashHex.toLowerCase();
  const d1 = await getDirectoryCaseInsensitive(configDir, hash.slice(0, 2));
  if (!d1) return null;
  const d2 = await getDirectoryCaseInsensitive(d1, hash.slice(2, 4));
  if (!d2) return null;
  const fh = await getFileCaseInsensitive(d2, hash);
  if (!fh) return null;
  return readTextFromHandle(fh);
}

// ---------------------------------------------------------------------------
// 4. Local CASC Reader Runtime Manager
// ---------------------------------------------------------------------------

function createRuntimeState() {
  return {
    connected: false,
    indexing: false,
    progress: 0,
    product: null,
    products: [],
    buildKey: null,
    buildVersion: '',
    fileCount: 0,
    idxCount: 0,
    idxEntryCount: 0,
    archiveCount: 0,
    folderName: '',
    dirHandle: null,
    dataDir: null,
    configDir: null,
    dataFileHandles: new Map(), // archiveIndex -> FileSystemFileHandle
    dataFiles: new Map(), // archiveIndex -> cached File
    idxTable: null, // CompactIdxTable
    encoding: null, // createEncodingLookup result
    root: null, // createRootLookup result
  };
}

let state = createRuntimeState();
let operationId = 0;
let savedHandleWrite = Promise.resolve();

function persistLocalHandle(record) {
  savedHandleWrite = savedHandleWrite.then(() => record
    ? idbPut(STORE_HANDLES, record)
    : idbDelete(STORE_HANDLES, HANDLE_RECORD_KEY));
  return savedHandleWrite;
}

function supersededOperation() {
  return { ok: false, cancelled: true, status: getLocalCascStatus(), error: null };
}

function beginLocalOperation(onProgress, initialProgress = 0, signal) {
  const id = ++operationId;
  const isCurrent = () => id === operationId && !signal?.aborted;
  const resetProgress = () => {
    if (id !== operationId) return;
    state.indexing = false;
    state.progress = state.connected ? 1 : 0;
  };
  state.indexing = true;
  state.progress = initialProgress;
  signal?.addEventListener('abort', resetProgress, { once: true });
  return {
    isCurrent,
    assertCurrent() {
      if (!isCurrent()) throw new DOMException('The local folder operation was cancelled.', 'AbortError');
    },
    dispose() {
      signal?.removeEventListener('abort', resetProgress);
    },
    progress(text, fraction) {
      if (!isCurrent()) return;
      state.progress = fraction;
      onProgress?.(text, fraction);
    },
    fail(error) {
      if (!isCurrent()) return supersededOperation();
      resetProgress();
      return { ok: false, status: getLocalCascStatus(), error };
    },
  };
}

function reportProgress(onProgress, text, fraction) {
  const clamped = Math.max(0, Math.min(1, Number(fraction) || 0));
  if (typeof onProgress === 'function') {
    try {
      onProgress(text, clamped);
    } catch {
      // Never let UI callback errors abort indexing
    }
  }
}

async function getArchiveFile(runtime, archiveIndex) {
  let file = runtime.dataFiles.get(archiveIndex);
  if (file) return file;
  const handle = runtime.dataFileHandles.get(archiveIndex);
  if (!handle) return null;
  file = await handle.getFile();
  runtime.dataFiles.set(archiveIndex, file);
  return file;
}

async function readAndDecodeByEKeyBytes(runtime, ekeyBytes) {
  if (!runtime.idxTable || !ekeyBytes) return null;
  const loc = runtime.idxTable.lookupBytes(ekeyBytes);
  if (!loc || loc.size <= 0) return null;
  const file = await getArchiveFile(runtime, loc.archiveIndex);
  if (!file) return null;

  const ab = await file.slice(loc.offset, loc.offset + loc.size).arrayBuffer();
  const raw = new Uint8Array(ab);
  const blteSlice = stripLocalCascHeader(raw);
  if (!blteSlice) {
    const allZero = isAllZero(raw, 0, Math.min(raw.length, 64));
    const magicAt30 =
      raw.length >= LOCAL_CASC_HEADER_SIZE + 4
        ? bytesToHex(raw, LOCAL_CASC_HEADER_SIZE, 4)
        : 'n/a';
    console.warn(
      `[LocalCASC] Invalid BLTE block in data.${String(loc.archiveIndex).padStart(3, '0')} @ ${loc.offset} (${loc.size}B, read=${raw.length}B, ${allZero ? 'zero-filled/not downloaded locally' : `magic@30=0x${magicAt30}`})`,
    );
    return null;
  }
  return decodeBLTE(blteSlice);
}

async function readAndDecodeByEKeyHex(runtime, ekeyHex) {
  const bytes = hexToBytes(ekeyHex);
  if (!bytes) return null;
  return readAndDecodeByEKeyBytes(runtime, bytes);
}

/**
 * Read and parse the local CASC `encoding` table efficiently.
 * For large multi-chunk Retail/Classic encoding tables (> 4 MB, up to ~200 MB in
 * WoW 11.x/12.x), reads ONLY the BLTE header, the 22-byte 'EN' header chunk,
 * and the chunks overlapping the CKey index + CKey pages — skipping the huge
 * zlib ESpec string block and the ~73 MB EKey pages entirely.
 */
async function readAndParseEncodingFromLocalCasc(runtime, encodingEKeyHex) {
  const keyBytes = hexToBytes(encodingEKeyHex);
  if (!runtime.idxTable || !keyBytes) return null;
  const loc = runtime.idxTable.lookupBytes(keyBytes);
  if (!loc || loc.size <= 0) return null;
  const file = await getArchiveFile(runtime, loc.archiveIndex);
  if (!file) return null;

  // Small encoding files (<= 4 MB, including unit tests): single slice read
  if (loc.size <= STREAMING_ENCODING_THRESHOLD_BYTES) {
    const ab = await file.slice(loc.offset, loc.offset + loc.size).arrayBuffer();
    const blteSlice = stripLocalCascHeader(new Uint8Array(ab));
    if (!blteSlice) return null;
    const decoded = await decodeBLTE(blteSlice);
    return parseEncodingTable(decoded);
  }

  // Large multi-chunk encoding file: inspect 30-byte local header + BLTE header first
  const probeLen = Math.min(loc.size, 4096);
  const probeRaw = new Uint8Array(await file.slice(loc.offset, loc.offset + probeLen).arrayBuffer());
  let blteRelOff = -1;
  if (probeRaw.length >= LOCAL_CASC_HEADER_SIZE + 8 && hasBlteMagicAt(probeRaw, LOCAL_CASC_HEADER_SIZE)) {
    blteRelOff = LOCAL_CASC_HEADER_SIZE;
  } else if (probeRaw.length >= 8 && hasBlteMagicAt(probeRaw, 0)) {
    blteRelOff = 0;
  }
  if (blteRelOff < 0) return null;

  const probeView = makeView(probeRaw);
  const blteHeaderSize = probeView.getUint32(blteRelOff + 4, false);
  if (blteHeaderSize === 0) {
    // Single-chunk BLTE: fall back to full read + decode
    const ab = await file.slice(loc.offset, loc.offset + loc.size).arrayBuffer();
    const blteSlice = stripLocalCascHeader(new Uint8Array(ab));
    if (!blteSlice) return null;
    return parseEncodingTable(await decodeBLTE(blteSlice));
  }
  if (blteHeaderSize < 12 || blteRelOff + blteHeaderSize > loc.size) {
    throw new Error(`Invalid encoding BLTE headerSize: ${blteHeaderSize}`);
  }

  let headerBuf = probeRaw;
  if (blteRelOff + blteHeaderSize > headerBuf.length) {
    headerBuf = new Uint8Array(
      await file.slice(loc.offset, loc.offset + blteRelOff + blteHeaderSize).arrayBuffer(),
    );
  }
  const hView = makeView(headerBuf);
  const chunkCount =
    (headerBuf[blteRelOff + 9] << 16) |
    (headerBuf[blteRelOff + 10] << 8) |
    headerBuf[blteRelOff + 11];
  if (chunkCount === 0) {
    throw new Error('Encoding BLTE frame has 0 chunks');
  }

  const chunks = new Array(chunkCount);
  let filePos = loc.offset + blteRelOff + blteHeaderSize;
  let decompPos = 0;
  for (let i = 0; i < chunkCount; i++) {
    const entryOff = blteRelOff + 12 + i * 24;
    if (entryOff + 24 > blteRelOff + blteHeaderSize) {
      throw new Error(`Encoding BLTE chunk table truncated at chunk ${i}/${chunkCount}`);
    }
    const compSize = hView.getUint32(entryOff, false);
    const decompSize = hView.getUint32(entryOff + 4, false);
    chunks[i] = {
      filePos,
      compSize,
      decompSize,
      decompStart: decompPos,
      decompEnd: decompPos + decompSize,
    };
    filePos += compSize;
    decompPos += decompSize;
  }

  // Decode only the chunks overlapping [0, 22) to read the 22-byte 'EN' header
  const enHeaderBuf = new Uint8Array(22);
  for (const ch of chunks) {
    if (ch.decompStart >= 22) break;
    const rawChunk = new Uint8Array(await file.slice(ch.filePos, ch.filePos + ch.compSize).arrayBuffer());
    const dec = await decodeBLTEChunk(rawChunk, ch.decompSize);
    const copyLen = Math.min(dec.length, 22 - ch.decompStart);
    enHeaderBuf.set(dec.subarray(0, copyLen), ch.decompStart);
  }

  const hdr = parseEncodingHeader(enHeaderBuf);
  const cKeyStart = hdr.cKeyIndexOffset;
  const cKeyEnd = Math.min(decompPos, hdr.cKeyIndexOffset + hdr.cKeySectionSize);
  if (cKeyStart + hdr.indexBytes > decompPos) {
    throw new Error('Encoding table truncated before CKey page index');
  }

  // Allocate a single tight buffer for ONLY the CKey index + CKey pages
  const cKeySection = new Uint8Array(cKeyEnd - cKeyStart);
  for (const ch of chunks) {
    if (ch.decompEnd <= cKeyStart) continue;
    if (ch.decompStart >= cKeyEnd) break;
    const rawChunk = new Uint8Array(await file.slice(ch.filePos, ch.filePos + ch.compSize).arrayBuffer());
    const dec = await decodeBLTEChunk(rawChunk, ch.decompSize);
    const sliceStart = Math.max(0, cKeyStart - ch.decompStart);
    const sliceEnd = Math.min(dec.length, cKeyEnd - ch.decompStart);
    if (sliceEnd > sliceStart) {
      const destOff = Math.max(0, ch.decompStart - cKeyStart);
      cKeySection.set(dec.subarray(sliceStart, sliceEnd), destOff);
    }
  }

  return createEncodingLookup({
    version: hdr.version,
    cKeyLen: hdr.cKeyLen,
    eKeyLen: hdr.eKeyLen,
    pageSizeKb: hdr.pageSizeKb,
    pageCount: hdr.pageCount,
    cKeySection,
  });
}

async function indexDataDirectory(dataDir, onProgress, assertCurrent) {
  const dataFileHandles = new Map();
  const bucketedIdx = new Map(); // bucketHex -> { gen, name, handle }
  const extraIdx = [];

  for await (const [name, handle] of dataDir.entries()) {
    assertCurrent();
    if (handle.kind !== 'file') continue;
    const dataMatch = /^data\.(\d+)$/i.exec(name);
    if (dataMatch) {
      dataFileHandles.set(parseInt(dataMatch[1], 10), handle);
      continue;
    }
    if (!name.toLowerCase().endsWith('.idx')) continue;

    const idxMatch = /^([0-9a-f]{2})([0-9a-f]{8})\.idx$/i.exec(name);
    if (idxMatch) {
      const bucket = idxMatch[1].toLowerCase();
      const gen = parseInt(idxMatch[2], 16);
      const prev = bucketedIdx.get(bucket);
      if (!prev || gen > prev.gen) {
        bucketedIdx.set(bucket, { gen, name, handle });
      }
    } else {
      extraIdx.push({ name, handle });
    }
  }

  // Deterministic order by bucket 00..0f, loading only the highest version per bucket
  const sortedBuckets = Array.from(bucketedIdx.entries())
    .sort(([a], [b]) => parseInt(a, 16) - parseInt(b, 16))
    .map(([, v]) => v);
  const idxItems = [...sortedBuckets, ...extraIdx];

  if (idxItems.length === 0 || dataFileHandles.size === 0) {
    throw new Error('WoW Data/data folder is missing CASC .idx or data.XXX archive files.');
  }

  const idxBuffers = [];
  for (let i = 0; i < idxItems.length; i++) {
    assertCurrent();
    reportProgress(
      onProgress,
      `Indexing local CASC archives (${i + 1}/${idxItems.length})...`,
      0.15 + (0.25 * (i + 1)) / idxItems.length,
    );
    idxBuffers.push(await readBytesFromHandle(idxItems[i].handle));
  }

  assertCurrent();
  const idxTable = CompactIdxTable.fromIdxBuffers(idxBuffers);
  if (idxTable.count === 0) {
    throw new Error(
      `Loaded ${idxItems.length} .idx file(s) from Data/data, but found 0 valid CASC index entries.`,
    );
  }

  return {
    dataFileHandles,
    idxTable,
    idxCount: idxItems.length,
    archiveCount: dataFileHandles.size,
  };
}

async function loadProductTables(runtime, selectedProduct, { onProgress, assertCurrent, useCache = true }) {
  const buildKey = selectedProduct.buildKey;
  const preferredLocale = detectLocaleFromTags(selectedProduct.tags);
  reportProgress(onProgress, `Reading build config (${selectedProduct.label})...`, 0.42);

  const buildCfgText = await readConfigFileByHash(runtime.configDir, buildKey);
  assertCurrent();
  if (!buildCfgText) {
    throw new Error(
      `Build config Data/config/${buildKey.slice(0, 2)}/${buildKey.slice(2, 4)}/${buildKey} not found for ${selectedProduct.label}.`,
    );
  }
  const buildCfg = parseKeyValueConfig(buildCfgText);
  const encParts = (buildCfg.encoding || '').trim().split(/\s+/).filter(Boolean);
  const rootParts = (buildCfg.root || '').trim().split(/\s+/).filter(Boolean);
  const encodingEKey = (encParts[1] || encParts[0] || '').toLowerCase();
  const rootCKey = (rootParts[0] || '').toLowerCase();
  const rootEKeyHint = (rootParts[1] || '').toLowerCase();

  if (!encodingEKey || !rootCKey) {
    throw new Error(`Build config ${buildKey.slice(0, 12)}... is missing encoding or root keys.`);
  }

  // 1. Encoding table (try IndexedDB cache first)
  let encoding = null;
  const encCacheKey = `enc:${buildKey}`;
  if (useCache) {
    const cachedEnc = await idbGet(STORE_CACHE, encCacheKey);
    assertCurrent();
    if (cachedEnc && cachedEnc.cKeySection instanceof Uint8Array) {
      encoding = createEncodingLookup(cachedEnc);
      reportProgress(onProgress, 'Loaded encoding table from browser cache...', 0.68);
    }
  }

  if (!encoding) {
    reportProgress(onProgress, 'Decoding local CASC encoding table...', 0.5);
    encoding = await readAndParseEncodingFromLocalCasc(runtime, encodingEKey);
    assertCurrent();
    if (!encoding) {
      throw new Error(
        `Could not read encoding file (${encodingEKey.slice(0, 12)}...) from local CASC (${runtime.idxTable?.count ?? 0} indexed entries across ${runtime.idxCount} .idx files).`,
      );
    }
    reportProgress(onProgress, 'Parsed encoding table...', 0.68);
    if (useCache) {
      await idbPut(STORE_CACHE, {
        key: encCacheKey,
        buildKey,
        version: encoding.version,
        cKeyLen: encoding.cKeyLen,
        eKeyLen: encoding.eKeyLen,
        pageSizeKb: encoding.pageSizeKb,
        pageCount: encoding.pageCount,
        cKeySection: encoding.cKeySection,
        cachedAt: Date.now(),
      });
    }
  }

  // 2. Root table (try IndexedDB cache first)
  let root = null;
  const rootCacheKey =
    preferredLocale === LOCALE_ENUS
      ? `root:${buildKey}`
      : `root:${buildKey}:${preferredLocale}`;
  if (useCache) {
    const cachedRoot = await idbGet(STORE_CACHE, rootCacheKey);
    assertCurrent();
    if (
      cachedRoot &&
      cachedRoot.fids instanceof Uint32Array &&
      cachedRoot.ckeys instanceof Uint8Array &&
      cachedRoot.ckeys.length === cachedRoot.fids.length * 16
    ) {
      root = createRootLookup(cachedRoot.fids, cachedRoot.ckeys, cachedRoot);
      reportProgress(onProgress, `Loaded ${root.fileCount.toLocaleString()} FileDataIDs from cache!`, 0.96);
    }
  }

  if (!root) {
    reportProgress(onProgress, 'Decoding local CASC root manifest...', 0.74);
    const candidateRootEKeys = encoding.findAllEKeys(rootCKey);
    if (rootEKeyHint && !candidateRootEKeys.includes(rootEKeyHint)) {
      candidateRootEKeys.push(rootEKeyHint);
    }
    if (candidateRootEKeys.length === 0) {
      throw new Error(`Root CKey ${rootCKey.slice(0, 12)}... not found in encoding table.`);
    }

    let rootBytes = null;
    for (const candidateEKey of candidateRootEKeys) {
      assertCurrent();
      try {
        const decoded = await readAndDecodeByEKeyHex(runtime, candidateEKey);
        if (decoded) {
          rootBytes = decoded;
          break;
        }
      } catch (err) {
        console.warn(`[LocalCASC] Failed decoding root EKey ${candidateEKey.slice(0, 12)}...:`, err);
      }
    }
    assertCurrent();
    if (!rootBytes) {
      throw new Error(
        `Could not read root file (${candidateRootEKeys[0].slice(0, 12)}...) from local CASC.`,
      );
    }
    reportProgress(onProgress, 'Indexing WoW FileDataIDs...', 0.88);
    root = parseRootFile(rootBytes, { localeFlags: preferredLocale });
    if (useCache) {
      await idbPut(STORE_CACHE, {
        key: rootCacheKey,
        buildKey,
        version: root.version,
        blocksParsed: root.blocksParsed,
        fids: root.fids,
        ckeys: root.ckeys,
        cachedAt: Date.now(),
      });
    }
  }

  return {
    encoding,
    root,
    buildVersion: selectedProduct.version || buildCfg['build-name'] || '',
  };
}

/**
 * Connect directly to a `FileSystemDirectoryHandle` (used by `pickAndConnectLocalCasc`,
 * `reconnectSavedLocalCasc`, and automated tests).
 */
export async function connectLocalCascDirectory(
  dirHandle,
  { onProgress, product, persist = false, useCache = true, signal } = {},
) {
  if (signal?.aborted) return supersededOperation();
  if (!dirHandle) {
    return { ok: false, status: getLocalCascStatus(), error: 'No directory handle provided.' };
  }

  const operation = beginLocalOperation(onProgress, 0, signal);
  try {
    reportProgress(operation.progress, 'Validating World of Warcraft folder...', 0.05);
    const layout = await resolveWowLayout(dirHandle);
    if (!operation.isCurrent()) return supersededOperation();
    if (!layout) {
      return operation.fail(
        'Select the top-level "World of Warcraft" folder (containing .build.info and Data) or its "Data" subfolder.',
      );
    }

    let products = layout.buildInfoText ? parseBuildInfo(layout.buildInfoText) : null;
    let indexed = null;
    if (!products) {
      // For Data/ selections, discover build configs using the local archives.
      indexed = await indexDataDirectory(layout.dataDir, operation.progress, operation.assertCurrent);
      products = await discoverProductsFromConfigDir(layout.configDir, indexed.idxTable);
    }
    if (!operation.isCurrent()) return supersededOperation();
    if (products.length === 0) {
      return operation.fail('No active World of Warcraft installations found in .build.info or Data/config.');
    }

    const selected = products.find(p => p.product === product)
      || products.find(p => p.product === 'wow') || products[0];
    reportProgress(operation.progress, `Found ${selected.label} (${selected.version || selected.buildKey.slice(0, 8)})...`, 0.12);
    indexed ??= await indexDataDirectory(layout.dataDir, operation.progress, operation.assertCurrent);
    if (!operation.isCurrent()) return supersededOperation();

    // Keep the active reader available until the replacement build is validated.
    const next = {
      ...createRuntimeState(),
      ...indexed,
      dirHandle,
      dataDir: layout.dataDir,
      configDir: layout.configDir,
      idxEntryCount: indexed.idxTable.count,
    };
    const { encoding, root, buildVersion } = await loadProductTables(next, selected, {
      onProgress: operation.progress,
      assertCurrent: operation.assertCurrent,
      useCache,
    });
    if (!operation.isCurrent()) return supersededOperation();

    state = {
      ...next, encoding, root, buildVersion, products,
      product: selected.product,
      buildKey: selected.buildKey,
      fileCount: root.fileCount,
      folderName: dirHandle.name || 'World of Warcraft',
      connected: true,
    };
    reportProgress(operation.progress, `Connected to local WoW (${root.fileCount.toLocaleString()} files ready)`, 1);
    if (!operation.isCurrent()) return supersededOperation();
    if (persist) {
      await persistLocalHandle({ id: HANDLE_RECORD_KEY, dirHandle, product: selected.product, savedAt: Date.now() });
    }
    return operation.isCurrent()
      ? { ok: true, status: getLocalCascStatus(), error: null } : supersededOperation();
  } catch (err) {
    if (!operation.isCurrent()) return supersededOperation();
    const message = err instanceof Error ? err.message : String(err);
    console.error('[LocalCASC] Failed to connect local WoW folder:', message);
    return operation.fail(message);
  } finally {
    operation.dispose();
  }
}

/**
 * Returns true if the current browser supports the File System Access API
 * (`window.showDirectoryPicker`).
 */
export function isLocalCascSupported() {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

/**
 * Checks whether a persisted WoW directory handle exists in IndexedDB.
 */
export async function hasSavedLocalCascHandle() {
  const rec = await idbGet(STORE_HANDLES, HANDLE_RECORD_KEY);
  return Boolean(rec && rec.dirHandle);
}

/**
 * Returns a snapshot of the current local CASC connection status.
 */
export function getLocalCascStatus() {
  return {
    connected: state.connected,
    product: state.product,
    productLabel: state.product ? formatProductLabel(state.product) : '',
    products: state.products.map((p) => ({ ...p })),
    version: state.buildVersion,
    buildVersion: state.buildVersion,
    fileCount: state.fileCount,
    idxCount: state.idxCount,
    idxEntryCount: state.idxEntryCount,
    archiveCount: state.archiveCount,
    rootVersion: state.root ? state.root.version : null,
    folderName: state.folderName,
    indexing: state.indexing,
    progress: state.progress,
  };
}

/**
 * Opens the browser folder picker (`showDirectoryPicker`), validates the WoW
 * install, persists the handle in IndexedDB, and builds the local CASC index.
 */
export async function pickAndConnectLocalCasc({ onProgress, product, signal } = {}) {
  if (signal?.aborted) return supersededOperation();
  if (!isLocalCascSupported()) {
    return {
      ok: false,
      status: getLocalCascStatus(),
      error:
        'Local WoW folder reading requires a Chromium browser (Chrome, Edge, or Brave) with the File System Access API.',
    };
  }

  const id = operationId;
  let dirHandle;
  try {
    dirHandle = await window.showDirectoryPicker({
      id: 'wow-casc-install',
      mode: 'read',
    });
  } catch (err) {
    if (signal?.aborted || id !== operationId || err?.name === 'AbortError') {
      return supersededOperation();
    }
    return {
      ok: false,
      status: getLocalCascStatus(),
      error: err instanceof Error ? err.message : String(err),
    };
  }

  if (signal?.aborted || id !== operationId) return supersededOperation();
  return connectLocalCascDirectory(dirHandle, { onProgress, product, persist: true, signal });
}

/**
 * Reconnects to a previously persisted WoW directory handle stored in IndexedDB.
 * Checks `queryPermission({ mode: 'read' })` and, when `interactive` is true,
 * prompts via `requestPermission({ mode: 'read' })`.
 */
export async function reconnectSavedLocalCasc({ onProgress, product, interactive = true, signal } = {}) {
  if (signal?.aborted) return supersededOperation();
  const id = operationId;
  const saved = await idbGet(STORE_HANDLES, HANDLE_RECORD_KEY);
  if (signal?.aborted || id !== operationId) return supersededOperation();
  if (!saved || !saved.dirHandle) {
    return {
      ok: false,
      status: getLocalCascStatus(),
      needsPermission: false,
      error: 'No saved local World of Warcraft folder found.',
    };
  }

  const dirHandle = saved.dirHandle;
  try {
    let perm =
      typeof dirHandle.queryPermission === 'function'
        ? await dirHandle.queryPermission({ mode: 'read' })
        : 'granted';

    if (signal?.aborted || id !== operationId) return supersededOperation();
    if (perm !== 'granted') {
      if (!interactive) {
        return {
          ok: false,
          status: getLocalCascStatus(),
          needsPermission: true,
          error: null,
        };
      }
      perm =
        typeof dirHandle.requestPermission === 'function'
          ? await dirHandle.requestPermission({ mode: 'read' })
          : 'denied';
      if (signal?.aborted || id !== operationId) return supersededOperation();
      if (perm !== 'granted') {
        return {
          ok: false,
          status: getLocalCascStatus(),
          needsPermission: true,
          error: 'Read permission was not granted for the saved World of Warcraft folder.',
        };
      }
    }
  } catch (err) {
    if (signal?.aborted || id !== operationId) return supersededOperation();
    return {
      ok: false,
      status: getLocalCascStatus(),
      needsPermission: true,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  if (signal?.aborted || id !== operationId) return supersededOperation();
  const res = await connectLocalCascDirectory(dirHandle, {
    onProgress,
    product: product || saved.product,
    persist: true,
    signal,
  });
  return { ...res, needsPermission: false };
}

/**
 * Switch between installed WoW flavors (e.g., Retail `wow`, Classic `wow_classic`,
 * Classic Era `wow_classic_era`) within the currently connected folder without
 * re-indexing `.idx` files.
 */
export async function switchLocalCascProduct(product, { onProgress, signal } = {}) {
  if (signal?.aborted) return supersededOperation();
  if (!state.connected || !state.dirHandle || !state.configDir || !state.idxTable) {
    return {
      ok: false,
      status: getLocalCascStatus(),
      error: 'No local World of Warcraft folder is currently connected.',
    };
  }

  const target = state.products.find((p) => p.product === product);
  if (!target) {
    return {
      ok: false,
      status: getLocalCascStatus(),
      error: `Product "${product}" is not installed in this World of Warcraft folder.`,
    };
  }

  if (target.product === state.product && target.buildKey === state.buildKey) {
    return { ok: true, status: getLocalCascStatus(), error: null };
  }

  const current = state;
  const operation = beginLocalOperation(onProgress, 0.4, signal);
  try {
    const { encoding, root, buildVersion } = await loadProductTables(current, target, {
      onProgress: operation.progress,
      assertCurrent: operation.assertCurrent,
      useCache: true,
    });
    if (!operation.isCurrent()) return supersededOperation();
    state = {
      ...current, encoding, root, buildVersion,
      product: target.product,
      buildKey: target.buildKey,
      fileCount: root.fileCount,
      indexing: false,
    };
    reportProgress(operation.progress, `Switched to ${target.label} (${root.fileCount.toLocaleString()} files)`, 1);
    if (!operation.isCurrent()) return supersededOperation();
    await persistLocalHandle({
      id: HANDLE_RECORD_KEY,
      dirHandle: current.dirHandle,
      product: target.product,
      savedAt: Date.now(),
    });
    return operation.isCurrent()
      ? { ok: true, status: getLocalCascStatus(), error: null } : supersededOperation();
  } catch (err) {
    if (!operation.isCurrent()) return supersededOperation();
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[LocalCASC] Failed switching to product "${product}":`, message);
    return operation.fail(message);
  } finally {
    operation.dispose();
  }
}

/**
 * Disconnects the active local CASC session and removes the persisted folder
 * handle from IndexedDB.
 */
export async function disconnectLocalCasc() {
  ++operationId;
  state = createRuntimeState();
  await persistLocalHandle(null);
}

/**
 * Returns true if the connected local CASC root manifest contains `fileDataId`.
 */
export function hasLocalCascFile(fileDataId) {
  if (!state.connected || !state.root) return false;
  return state.root.has(fileDataId);
}

/**
 * Fetches and decodes a WoW file by FileDataID directly from the user's local
 * `Data/data/data.XXX` archives. Reads only the exact byte slice needed.
 * Returns `Uint8Array` or `null` if unavailable.
 */
export async function fetchLocalCascFile(fileDataId) {
  const runtime = state;
  if (!runtime.connected || !runtime.root || !runtime.encoding || !runtime.idxTable) {
    return null;
  }
  const fid = Number(fileDataId);
  if (!Number.isFinite(fid) || fid < 0) return null;

  const cKeyBytes = runtime.root.findCKeyBytes(fid);
  if (!cKeyBytes) return null;

  const eKeys = runtime.encoding.findAllEKeyBytes
    ? runtime.encoding.findAllEKeyBytes(cKeyBytes)
    : (() => {
        const single = runtime.encoding.findEKeyBytes(cKeyBytes);
        return single ? [single] : [];
      })();
  if (eKeys.length === 0) return null;

  for (const eKeyBytes of eKeys) {
    try {
      const decoded = await readAndDecodeByEKeyBytes(runtime, eKeyBytes);
      if (runtime !== state) return null;
      if (decoded) return decoded;
    } catch (err) {
      console.warn(`[LocalCASC] Failed decoding FID ${fid}:`, err);
    }
  }
  return null;
}
