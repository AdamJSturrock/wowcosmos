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

/**
 * Strip the 30-byte local CASC `data.XXX` block header if present, returning a
 * `Uint8Array` view beginning at the `'BLTE'` magic bytes (or `null` if invalid).
 */
export function stripLocalCascHeader(input) {
  const bytes = toBytes(input);
  if (bytes.length >= LOCAL_CASC_HEADER_SIZE + 8 && hasBlteMagicAt(bytes, LOCAL_CASC_HEADER_SIZE)) {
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
 * Returns installed active products with `{ product, label, version, buildKey, cdnKey, active }`.
 */
export function parseBuildInfo(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));
  if (lines.length < 2) return [];

  const headers = lines[0].split('|').map((col) => col.split('!')[0].trim());
  const hasActiveCol = headers.some((h) => h.toLowerCase() === 'active');

  const allEntries = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split('|');
    const row = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = (cols[j] ?? '').trim();
    }

    const buildKey = (row['Build Key'] || row.BuildKey || '').toLowerCase();
    if (!buildKey) continue;
    const cdnKey = (row['CDN Key'] || row.CDNKey || '').toLowerCase();
    const product = (row.Product || row.Branch || 'wow').trim();
    const version = (row.Version || '').trim();
    const active = hasActiveCol ? row.Active === '1' : true;

    allEntries.push({
      product,
      label: formatProductLabel(product),
      version,
      buildKey,
      cdnKey,
      active,
    });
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
  for (const rawLine of text.split(/\r?\n/)) {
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
 * valid entry. Supports local CASC `.idx` v7, v8, and legacy v5 formats.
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
    if (blockHeaderOff < 0) return 0;

    entriesSize = view.getUint32(blockHeaderOff, true);
    entriesStart = blockHeaderOff + 8;
  } else {
    // Legacy unguarded v5 header
    version = view.getUint16(0, true);
    if (version < 4 || version > 7) return 0;
    encodedSizeLength = bytes[4] || 4;
    storageOffsetLength = bytes[5] || 5;
    ekeyLength = bytes[6] || 9;
    fileOffsetBits = bytes[7] || 30;

    const entrySize = ekeyLength + storageOffsetLength + encodedSizeLength;
    if (bytes.length < 24) return 0;
    const candidateSize = view.getUint32(16, true);
    if (candidateSize > 0 && candidateSize % entrySize === 0 && 24 + candidateSize <= bytes.length) {
      entriesSize = candidateSize;
      entriesStart = 24;
    } else {
      entriesStart = 16;
      entriesSize = Math.floor((bytes.length - entriesStart) / entrySize) * entrySize;
    }
  }

  const entrySize = ekeyLength + storageOffsetLength + encodedSizeLength;
  if (entrySize <= 0 || entriesStart + entrySize > bytes.length) return 0;

  const maxEnd = Math.min(bytes.length, entriesStart + entriesSize);
  const shift = BigInt(fileOffsetBits);
  const offsetMask = (1n << shift) - 1n;

  let count = 0;
  for (let pos = entriesStart; pos + entrySize <= maxEnd; pos += entrySize) {
    if (isAllZero(bytes, pos, ekeyLength)) continue;

    // StorageOffset: big-endian integer of `storageOffsetLength` bytes
    let rawOff = 0n;
    const offStart = pos + ekeyLength;
    for (let b = 0; b < storageOffsetLength; b++) {
      rawOff = (rawOff << 8n) | BigInt(bytes[offStart + b]);
    }
    const archiveIndex = Number(rawOff >> shift);
    const offset = Number(rawOff & offsetMask);

    // EncodedSize: little-endian integer of `encodedSizeLength` bytes
    let size = 0;
    const sizeStart = offStart + storageOffsetLength;
    for (let b = 0; b < encodedSizeLength; b++) {
      size += bytes[sizeStart + b] * (2 ** (b * 8));
    }
    if (size === 0) continue;

    onEntry(bytes, pos, ekeyLength, archiveIndex, offset, size);
    count++;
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

  function findEKeyBytes(cKeyBytes) {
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
          return cKeySection.subarray(eOff, eOff + eKeyLen);
        }
        return null;
      }
      if (cmp > 0) return null;
      pos = cOff + cKeyLen + keyCount * eKeyLen;
    }

    return null;
  }

  function findEKey(cKey) {
    const keyBytes = typeof cKey === 'string' ? hexToBytes(cKey) : toBytes(cKey);
    if (!keyBytes) return null;
    const found = findEKeyBytes(keyBytes);
    return found ? bytesToHex(found, 0, eKeyLen) : null;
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
  };
}

/**
 * Parse a decoded Blizzard `'EN'` encoding table.
 * Retains only the compact CKey page index + CKey pages and performs binary
 * search lookups via `findEKey(cKeyHex)` / `findEKeyBytes(cKeyUint8)`.
 */
export function parseEncodingTable(input) {
  const bytes = toBytes(input);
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
  const cKeySectionEnd = Math.min(bytes.length, cKeyIndexOffset + indexBytes + pagesBytes);

  if (cKeyIndexOffset + indexBytes > bytes.length) {
    throw new Error('Encoding table truncated before CKey page index');
  }

  // Copy only the CKey section when the unused ESpec/EKeySpec tail is substantial
  // so the full ~200 MB decoded encoding buffer can be garbage-collected.
  const sectionLen = cKeySectionEnd - cKeyIndexOffset;
  const cKeySection =
    bytes.length - sectionLen > 1024 * 1024
      ? bytes.slice(cKeyIndexOffset, cKeySectionEnd)
      : bytes.subarray(cKeyIndexOffset, cKeySectionEnd);

  return createEncodingLookup({
    version,
    cKeyLen,
    eKeyLen,
    pageSizeKb,
    pageCount,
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

function scoreRootBlock(localeFlags, contentFlags) {
  const isEnUs =
    (localeFlags & LOCALE_ENUS) !== 0 ||
    localeFlags === LOCALE_ALL ||
    localeFlags === 0;
  const isLowViolence = (contentFlags & CONTENT_FLAG_LOW_VIOLENCE) !== 0;
  return (isEnUs ? 10 : 1) + (isLowViolence ? 0 : 5) + (localeFlags === LOCALE_ALL ? 2 : 0);
}

/**
 * Parse a decoded WoW `root` file (`TSFM` / MFST v0/v1/v2+ or pre-8.2 headerless
 * legacy format) into a compact sorted `(fids: Uint32Array, ckeys: Uint8Array)`
 * lookup structure.
 */
export function parseRootFile(input) {
  const bytes = toBytes(input);
  if (bytes.length < 12) {
    throw new Error(`Root buffer too small (${bytes.length} bytes)`);
  }
  const view = makeView(bytes);
  const magicLE = view.getUint32(0, true);

  let off = 0;
  let version = 0;
  let isLegacyInterleaved = false;

  if (magicLE === TSFM_MAGIC_LE) {
    const firstU32 = view.getUint32(4, true);
    const secondU32 = view.getUint32(8, true);

    // WoW 10.1.7+ MFST header: headerSize (16..64, typically 24) + version (1..4)
    if (firstU32 >= 16 && firstU32 <= 64 && secondU32 >= 1 && secondU32 <= 4 && firstU32 <= bytes.length) {
      version = secondU32;
      off = firstU32;
    } else {
      // WoW 8.2 - 10.1.6 TSFM header: totalFileCount, namedFileCount
      version = 0;
      off = 12;
    }
  } else {
    // Pre-8.2 headerless legacy root: interleaved [16B CKey, 8B NameHash] records
    isLegacyInterleaved = true;
    version = -1;
    off = 0;
  }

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
      const score = scoreRootBlock(localeFlags, contentFlags);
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
      const hasNameHashes = (contentFlags & CONTENT_FLAG_NO_NAME_HASH) === 0;
      const ckeysBytes = numRecords * 16;
      const hashesBytes = hasNameHashes ? numRecords * 8 : 0;
      if (off + deltasBytes + ckeysBytes + hashesBytes > bytes.length) break;

      const ckeysOff = off + deltasBytes;
      const score = scoreRootBlock(localeFlags, contentFlags);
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

/**
 * Fallback discovery when a user picks `Data/` directly (so `.build.info` in
 * the parent folder isn't accessible): scans `Data/config/XX/YY/<hash>` for
 * valid build config files containing `root` and `encoding`.
 */
async function discoverProductsFromConfigDir(configDir) {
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
            found.push({
              product,
              label: formatProductLabel(product),
              version,
              buildKey: hashName.toLowerCase(),
              cdnKey: '',
              active: true,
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
    byProduct.set(item.product, item);
  }
  return Array.from(byProduct.values());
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

const state = {
  connected: false,
  indexing: false,
  progress: 0,
  product: null,
  products: [],
  buildKey: null,
  buildVersion: '',
  fileCount: 0,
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

function resetRuntimeState() {
  state.connected = false;
  state.indexing = false;
  state.progress = 0;
  state.product = null;
  state.products = [];
  state.buildKey = null;
  state.buildVersion = '';
  state.fileCount = 0;
  state.folderName = '';
  state.dirHandle = null;
  state.dataDir = null;
  state.configDir = null;
  state.dataFileHandles = new Map();
  state.dataFiles = new Map();
  state.idxTable = null;
  state.encoding = null;
  state.root = null;
}

function reportProgress(onProgress, text, fraction) {
  const clamped = Math.max(0, Math.min(1, Number(fraction) || 0));
  state.progress = clamped;
  if (typeof onProgress === 'function') {
    try {
      onProgress(text, clamped);
    } catch {
      // Never let UI callback errors abort indexing
    }
  }
}

async function getArchiveFile(archiveIndex) {
  let file = state.dataFiles.get(archiveIndex);
  if (file) return file;
  const handle = state.dataFileHandles.get(archiveIndex);
  if (!handle) return null;
  file = await handle.getFile();
  state.dataFiles.set(archiveIndex, file);
  return file;
}

async function readAndDecodeByEKeyBytes(ekeyBytes) {
  if (!state.idxTable || !ekeyBytes) return null;
  const loc = state.idxTable.lookupBytes(ekeyBytes);
  if (!loc) return null;
  const file = await getArchiveFile(loc.archiveIndex);
  if (!file) return null;

  const ab = await file.slice(loc.offset, loc.offset + loc.size).arrayBuffer();
  const blteSlice = stripLocalCascHeader(new Uint8Array(ab));
  if (!blteSlice) return null;
  return decodeBLTE(blteSlice);
}

async function readAndDecodeByEKeyHex(ekeyHex) {
  const bytes = hexToBytes(ekeyHex);
  if (!bytes) return null;
  return readAndDecodeByEKeyBytes(bytes);
}

async function indexDataDirectory(dataDir, onProgress) {
  const dataFileHandles = new Map();
  const bucketedIdx = new Map(); // bucketHex -> { gen, handle }
  const extraIdx = [];

  for await (const [name, handle] of dataDir.entries()) {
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
        bucketedIdx.set(bucket, { gen, handle });
      }
    } else {
      extraIdx.push(handle);
    }
  }

  const idxHandles = [...Array.from(bucketedIdx.values()).map((v) => v.handle), ...extraIdx];
  if (idxHandles.length === 0 || dataFileHandles.size === 0) {
    throw new Error('WoW Data/data folder is missing CASC .idx or data.XXX archive files.');
  }

  const idxBuffers = [];
  for (let i = 0; i < idxHandles.length; i++) {
    reportProgress(
      onProgress,
      `Indexing local CASC archives (${i + 1}/${idxHandles.length})...`,
      0.15 + (0.25 * (i + 1)) / idxHandles.length,
    );
    idxBuffers.push(await readBytesFromHandle(idxHandles[i]));
  }

  const idxTable = CompactIdxTable.fromIdxBuffers(idxBuffers);
  return { dataFileHandles, idxTable };
}

async function loadProductTables(selectedProduct, configDir, { onProgress, useCache = true } = {}) {
  const buildKey = selectedProduct.buildKey;
  reportProgress(onProgress, `Reading build config (${selectedProduct.label})...`, 0.42);

  const buildCfgText = await readConfigFileByHash(configDir, buildKey);
  if (!buildCfgText) {
    throw new Error(`Build config ${buildKey.slice(0, 12)}... not found in Data/config.`);
  }
  const buildCfg = parseKeyValueConfig(buildCfgText);
  const encParts = (buildCfg.encoding || '').trim().split(/\s+/).filter(Boolean);
  const rootParts = (buildCfg.root || '').trim().split(/\s+/).filter(Boolean);
  const encodingEKey = (encParts[1] || encParts[0] || '').toLowerCase();
  const rootCKey = (rootParts[0] || '').toLowerCase();
  const rootEKeyHint = (rootParts[1] || '').toLowerCase();

  if (!encodingEKey || !rootCKey) {
    throw new Error('Build config is missing encoding or root keys.');
  }

  // 1. Encoding table (try IndexedDB cache first)
  let encoding = null;
  const encCacheKey = `enc:${buildKey}`;
  if (useCache) {
    const cachedEnc = await idbGet(STORE_CACHE, encCacheKey);
    if (cachedEnc && cachedEnc.cKeySection instanceof Uint8Array) {
      encoding = createEncodingLookup(cachedEnc);
      reportProgress(onProgress, 'Loaded encoding table from browser cache...', 0.68);
    }
  }

  if (!encoding) {
    reportProgress(onProgress, 'Decoding local CASC encoding table...', 0.5);
    const encBytes = await readAndDecodeByEKeyHex(encodingEKey);
    if (!encBytes) {
      throw new Error(`Could not read encoding file (${encodingEKey.slice(0, 12)}...) from local CASC.`);
    }
    encoding = parseEncodingTable(encBytes);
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
  const rootCacheKey = `root:${buildKey}`;
  if (useCache) {
    const cachedRoot = await idbGet(STORE_CACHE, rootCacheKey);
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
    const rootEKey = encoding.findEKey(rootCKey) || rootEKeyHint;
    if (!rootEKey) {
      throw new Error(`Root CKey ${rootCKey.slice(0, 12)}... not found in encoding table.`);
    }
    const rootBytes = await readAndDecodeByEKeyHex(rootEKey);
    if (!rootBytes) {
      throw new Error(`Could not read root file (${rootEKey.slice(0, 12)}...) from local CASC.`);
    }
    reportProgress(onProgress, 'Indexing WoW FileDataIDs...', 0.88);
    root = parseRootFile(rootBytes);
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
  { onProgress, product, persist = false, useCache = true } = {},
) {
  if (!dirHandle) {
    return { ok: false, status: getLocalCascStatus(), error: 'No directory handle provided.' };
  }

  state.indexing = true;
  state.progress = 0;

  try {
    reportProgress(onProgress, 'Validating World of Warcraft folder...', 0.05);
    const layout = await resolveWowLayout(dirHandle);
    if (!layout) {
      state.indexing = false;
      state.progress = 0;
      return {
        ok: false,
        status: getLocalCascStatus(),
        error:
          'Not a World of Warcraft install folder. Select your top-level "World of Warcraft" folder (containing .build.info and Data) or its "Data" subfolder — not "_retail_".',
      };
    }

    const products = layout.buildInfoText
      ? parseBuildInfo(layout.buildInfoText)
      : await discoverProductsFromConfigDir(layout.configDir);

    if (products.length === 0) {
      state.indexing = false;
      state.progress = 0;
      return {
        ok: false,
        status: getLocalCascStatus(),
        error: 'No active World of Warcraft installations found in .build.info or Data/config.',
      };
    }

    const selected =
      (product && products.find((p) => p.product === product)) ||
      products.find((p) => p.product === 'wow') ||
      products[0];

    reportProgress(onProgress, `Found ${selected.label} (${selected.version || selected.buildKey.slice(0, 8)})...`, 0.12);

    const { dataFileHandles, idxTable } = await indexDataDirectory(layout.dataDir, onProgress);

    // Stage handles & idx table so `loadProductTables` can read encoding/root from data.XXX
    state.dirHandle = dirHandle;
    state.dataDir = layout.dataDir;
    state.configDir = layout.configDir;
    state.dataFileHandles = dataFileHandles;
    state.dataFiles = new Map();
    state.idxTable = idxTable;

    const { encoding, root, buildVersion } = await loadProductTables(selected, layout.configDir, {
      onProgress,
      useCache,
    });

    state.encoding = encoding;
    state.root = root;
    state.products = products;
    state.product = selected.product;
    state.buildKey = selected.buildKey;
    state.buildVersion = buildVersion;
    state.fileCount = root.fileCount;
    state.folderName = dirHandle.name || 'World of Warcraft';
    state.connected = true;
    state.indexing = false;
    reportProgress(onProgress, `Connected to local WoW (${root.fileCount.toLocaleString()} files ready)`, 1);

    if (persist) {
      await idbPut(STORE_HANDLES, {
        id: HANDLE_RECORD_KEY,
        dirHandle,
        product: selected.product,
        savedAt: Date.now(),
      });
    }

    return { ok: true, status: getLocalCascStatus(), error: null };
  } catch (err) {
    resetRuntimeState();
    return {
      ok: false,
      status: getLocalCascStatus(),
      error: err instanceof Error ? err.message : String(err),
    };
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
    products: state.products.map((p) => ({ ...p })),
    buildVersion: state.buildVersion,
    fileCount: state.fileCount,
    folderName: state.folderName,
    indexing: state.indexing,
    progress: state.progress,
  };
}

/**
 * Opens the browser folder picker (`showDirectoryPicker`), validates the WoW
 * install, persists the handle in IndexedDB, and builds the local CASC index.
 */
export async function pickAndConnectLocalCasc({ onProgress, product } = {}) {
  if (!isLocalCascSupported()) {
    return {
      ok: false,
      status: getLocalCascStatus(),
      error:
        'Local WoW folder reading requires a Chromium browser (Chrome, Edge, or Brave) with the File System Access API.',
    };
  }

  let dirHandle;
  try {
    dirHandle = await window.showDirectoryPicker({
      id: 'wow-casc-install',
      mode: 'read',
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return { ok: false, cancelled: true, status: getLocalCascStatus(), error: null };
    }
    return {
      ok: false,
      status: getLocalCascStatus(),
      error: err instanceof Error ? err.message : String(err),
    };
  }

  return connectLocalCascDirectory(dirHandle, { onProgress, product, persist: true });
}

/**
 * Reconnects to a previously persisted WoW directory handle stored in IndexedDB.
 * Checks `queryPermission({ mode: 'read' })` and, when `interactive` is true,
 * prompts via `requestPermission({ mode: 'read' })`.
 */
export async function reconnectSavedLocalCasc({ onProgress, product, interactive = true } = {}) {
  const saved = await idbGet(STORE_HANDLES, HANDLE_RECORD_KEY);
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
    return {
      ok: false,
      status: getLocalCascStatus(),
      needsPermission: true,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  const res = await connectLocalCascDirectory(dirHandle, {
    onProgress,
    product: product || saved.product,
    persist: true,
  });
  return { ...res, needsPermission: false };
}

/**
 * Switch between installed WoW flavors (e.g., Retail `wow`, Classic `wow_classic`,
 * Classic Era `wow_classic_era`) within the currently connected folder without
 * re-indexing `.idx` files.
 */
export async function switchLocalCascProduct(product, { onProgress } = {}) {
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

  state.indexing = true;
  state.progress = 0.4;
  try {
    const { encoding, root, buildVersion } = await loadProductTables(target, state.configDir, {
      onProgress,
      useCache: true,
    });
    state.encoding = encoding;
    state.root = root;
    state.product = target.product;
    state.buildKey = target.buildKey;
    state.buildVersion = buildVersion;
    state.fileCount = root.fileCount;
    state.indexing = false;
    reportProgress(onProgress, `Switched to ${target.label} (${root.fileCount.toLocaleString()} files)`, 1);

    await idbPut(STORE_HANDLES, {
      id: HANDLE_RECORD_KEY,
      dirHandle: state.dirHandle,
      product: target.product,
      savedAt: Date.now(),
    });

    return { ok: true, status: getLocalCascStatus(), error: null };
  } catch (err) {
    state.indexing = false;
    state.progress = 0;
    return {
      ok: false,
      status: getLocalCascStatus(),
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Disconnects the active local CASC session and removes the persisted folder
 * handle from IndexedDB.
 */
export async function disconnectLocalCasc() {
  resetRuntimeState();
  await idbDelete(STORE_HANDLES, HANDLE_RECORD_KEY);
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
  if (!state.connected || !state.root || !state.encoding || !state.idxTable) {
    return null;
  }
  const fid = Number(fileDataId);
  if (!Number.isFinite(fid) || fid < 0) return null;

  const cKeyBytes = state.root.findCKeyBytes(fid);
  if (!cKeyBytes) return null;

  const eKeyBytes = state.encoding.findEKeyBytes(cKeyBytes);
  if (!eKeyBytes) return null;

  try {
    return await readAndDecodeByEKeyBytes(eKeyBytes);
  } catch {
    return null;
  }
}
