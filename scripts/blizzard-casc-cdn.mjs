/**
 * Direct Blizzard Public TACT/CASC CDN Client (Pure Node.js).
 *
 * Reads WoW Retail TACT versions/cdns/configs, encoding table, MFST/TSFM root
 * mapping (FileDataID -> ContentKey -> EncodingKey), and archive `.index` tables,
 * then fetches files directly via concurrent HTTP Range requests with BLTE
 * decompression and persistent disk caching in `/tmp/wow-casc-cache`.
 *
 * Falls back transparently to `wago.tools/api/casc/<fid>?download` if a file is
 * not present in the active Retail build or cannot be decoded from Blizzard CDN.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const CACHE_ROOT = process.env.WOW_CASC_CACHE || '/tmp/wow-casc-cache';
const TACT_DIR = path.join(CACHE_ROOT, 'tact');
const FILES_DIR = path.join(CACHE_ROOT, 'files');

const VERSIONS_URL = 'https://us.version.battle.net/v2/products/wow/versions';
const CDNS_URL = 'https://us.version.battle.net/v2/products/wow/cdns';

// ---------------------------------------------------------------------------
// Concurrency Limiter
// ---------------------------------------------------------------------------

class ConcurrencyLimiter {
  constructor(limit = 20) {
    this.limit = limit;
    this.active = 0;
    this.queue = [];
  }

  run(fn) {
    return new Promise((resolve, reject) => {
      const task = async () => {
        this.active++;
        try {
          resolve(await fn());
        } catch (err) {
          reject(err);
        } finally {
          this.active--;
          if (this.queue.length > 0) this.queue.shift()();
        }
      };
      if (this.active < this.limit) task();
      else this.queue.push(task);
    });
  }
}

// ---------------------------------------------------------------------------
// BLTE Decompressor
// ---------------------------------------------------------------------------

export class EncryptedBLTEError extends Error {
  constructor(msg = 'Encrypted BLTE chunk') {
    super(msg);
    this.name = 'EncryptedBLTEError';
  }
}

export function decodeBLTE(buf) {
  if (!buf || buf.length < 8) {
    throw new Error('BLTE buffer too small');
  }
  const magic = buf.toString('ascii', 0, 4);
  if (magic !== 'BLTE') {
    throw new Error(`Invalid BLTE magic: ${magic}`);
  }
  const headerSize = buf.readUInt32BE(4);

  if (headerSize === 0) {
    return decodeBLTEChunk(buf.subarray(8));
  }

  if (headerSize > buf.length || headerSize < 12) {
    throw new Error(`Invalid BLTE headerSize: ${headerSize} (len=${buf.length})`);
  }

  const chunkCount = (buf[9] << 16) | (buf[10] << 8) | buf[11];
  const outputs = [];
  let dataPos = headerSize;

  for (let i = 0; i < chunkCount; i++) {
    const entryOff = 12 + i * 24;
    if (entryOff + 24 > headerSize) {
      throw new Error(`BLTE chunk table truncated at chunk ${i}/${chunkCount}`);
    }
    const compSize = buf.readUInt32BE(entryOff);
    // const decompSize = buf.readUInt32BE(entryOff + 4);
    if (dataPos + compSize > buf.length) {
      throw new Error(`BLTE chunk ${i} out of bounds (${dataPos}+${compSize} > ${buf.length})`);
    }
    const chunkSlice = buf.subarray(dataPos, dataPos + compSize);
    dataPos += compSize;
    outputs.push(decodeBLTEChunk(chunkSlice));
  }

  return outputs.length === 1 ? outputs[0] : Buffer.concat(outputs);
}

function decodeBLTEChunk(chunk) {
  if (!chunk || chunk.length < 1) return Buffer.alloc(0);
  const mode = chunk[0];
  const payload = chunk.subarray(1);
  if (mode === 0x4e) { // 'N' - raw
    return payload;
  }
  if (mode === 0x5a) { // 'Z' - zlib
    return zlib.inflateSync(payload);
  }
  if (mode === 0x45) { // 'E' - encrypted
    throw new EncryptedBLTEError();
  }
  if (mode === 0x46) { // 'F' - recursive frame
    return decodeBLTE(payload);
  }
  throw new Error(`Unsupported BLTE chunk mode: 0x${mode.toString(16)}`);
}

// ---------------------------------------------------------------------------
// BPSV & Config Parsers
// ---------------------------------------------------------------------------

function parseBPSV(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
  if (lines.length < 2) return [];
  const headers = lines[0].split('|').map((h) => h.split('!')[0].trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split('|');
    const obj = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j]] = (cols[j] ?? '').trim();
    }
    rows.push(obj);
  }
  return rows;
}

function parseKeyValConfig(text) {
  const map = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim();
    map[k] = v;
  }
  return map;
}

// ---------------------------------------------------------------------------
// Encoding File Reader (Disk-backed page lookups, ~2.5 MB RAM)
// ---------------------------------------------------------------------------

class EncodingIndex {
  constructor(filePath) {
    this.fd = fs.openSync(filePath, 'r');
    const hdr = Buffer.alloc(22);
    fs.readSync(this.fd, hdr, 0, 22, 0);
    if (hdr.toString('ascii', 0, 2) !== 'EN') {
      throw new Error(`Invalid encoding magic: ${hdr.toString('ascii', 0, 2)}`);
    }
    this.version = hdr[2];
    this.ckeySize = hdr[3];
    this.ekeySize = hdr[4];
    this.cePageSize = hdr.readUInt16BE(5) * 1024;
    this.esPageSize = hdr.readUInt16BE(7) * 1024;
    this.cePageCount = hdr.readUInt32BE(9);
    this.esPageCount = hdr.readUInt32BE(13);
    // hdr[17] = unk
    const especSize = hdr.readUInt32BE(18);
    this.ceIndexOffset = 22 + especSize;
    this.ceIndexEntrySize = this.ckeySize + 16; // firstCKey + pageHash
    this.cePagesOffset = this.ceIndexOffset + this.cePageCount * this.ceIndexEntrySize;

    // Load only the compact page-index table into memory
    this.ceIndexBuf = Buffer.alloc(this.cePageCount * this.ceIndexEntrySize);
    fs.readSync(this.fd, this.ceIndexBuf, 0, this.ceIndexBuf.length, this.ceIndexOffset);
    this.pageScratch = Buffer.alloc(this.cePageSize);
  }

  /**
   * Look up 16-byte CKey Buffer -> returns first 16-byte EKey Buffer or null.
   */
  lookupEKey(ckeyBuf) {
    const kSize = this.ckeySize;
    const entrySize = this.ceIndexEntrySize;
    let lo = 0;
    let hi = this.cePageCount - 1;
    let pageIdx = -1;

    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const off = mid * entrySize;
      const cmp = Buffer.compare(this.ceIndexBuf.subarray(off, off + kSize), ckeyBuf);
      if (cmp <= 0) {
        pageIdx = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (pageIdx < 0) return null;

    const pageFileOff = this.cePagesOffset + pageIdx * this.cePageSize;
    const nRead = fs.readSync(this.fd, this.pageScratch, 0, this.cePageSize, pageFileOff);
    const page = this.pageScratch;
    let pos = 0;
    const eSize = this.ekeySize;

    while (pos + 6 + kSize <= nRead) {
      const keyCount = page[pos];
      if (keyCount === 0) break;
      // 5-byte big-endian file size at pos+1..pos+5
      const cOff = pos + 6;
      const cmp = Buffer.compare(page.subarray(cOff, cOff + kSize), ckeyBuf);
      if (cmp === 0) {
        const eOff = cOff + kSize;
        if (eOff + eSize <= nRead) {
          return Buffer.from(page.subarray(eOff, eOff + eSize));
        }
        return null;
      }
      if (cmp > 0) return null;
      pos = cOff + kSize + keyCount * eSize;
    }
    return null;
  }
}

// ---------------------------------------------------------------------------
// Root File Parser (Modern WoW MFST / TSFM v1 & v2)
// ---------------------------------------------------------------------------

const LOCALE_ENUS = 0x2;
const LOCALE_ALL = 0xffffffff;
const CONTENT_FLAG_LOW_VIOLENCE = 0x80;
const CONTENT_FLAG_NO_NAME_HASH = 0x10000000;

function parseRootToFidMap(rootBuf) {
  const magic = rootBuf.toString('ascii', 0, 4);
  if (magic !== 'TSFM') {
    throw new Error(`Unsupported root magic: ${magic} (expected TSFM)`);
  }

  let off = 4;
  let version = 0;
  const firstU32 = rootBuf.readUInt32LE(4);
  const secondU32 = rootBuf.readUInt32LE(8);

  // Detect WoW 10.1.7+ header (headerSize=24, version=1 or 2) vs legacy 8.2 header
  if (firstU32 >= 16 && firstU32 <= 64 && (secondU32 === 1 || secondU32 === 2)) {
    const headerSize = firstU32;
    version = secondU32;
    off = headerSize;
  } else {
    // Legacy TSFM (totalFileCount, namedFileCount)
    version = 0;
    off = 12;
  }

  // Map<fid, { ckey: Buffer, score: number }>
  // Compact storage: we store fid -> 16-byte offset in rootBuf to avoid millions of Buffer allocations!
  const fidToOffset = new Map();
  const fidToScore = new Map();

  let blocksParsed = 0;
  while (off + 12 <= rootBuf.length) {
    const numRecords = rootBuf.readUInt32LE(off);
    let contentFlags = 0;
    let localeFlags = 0;

    if (version >= 2) {
      if (off + 17 > rootBuf.length) break;
      localeFlags = rootBuf.readUInt32LE(off + 4);
      const cf1 = rootBuf.readUInt32LE(off + 8);
      const cf2 = rootBuf.readUInt32LE(off + 12);
      const cf3 = rootBuf[off + 16];
      contentFlags = (cf1 | cf2 | (cf3 << 17)) >>> 0;
      off += 17;
    } else {
      contentFlags = rootBuf.readUInt32LE(off + 4);
      localeFlags = rootBuf.readUInt32LE(off + 8);
      off += 12;
    }

    if (numRecords > 5_000_000) {
      throw new Error(`Root block ${blocksParsed} implausible numRecords=${numRecords} at offset ${off}`);
    }

    const hasNameHashes = (contentFlags & CONTENT_FLAG_NO_NAME_HASH) === 0;
    const deltasBytes = numRecords * 4;
    const ckeysBytes = numRecords * 16;
    const hashesBytes = hasNameHashes ? numRecords * 8 : 0;

    if (off + deltasBytes + ckeysBytes + hashesBytes > rootBuf.length) {
      break;
    }

    // Score block preference: prefer enUS / All locale and non-LowViolence
    const isEnUs = (localeFlags & LOCALE_ENUS) !== 0 || localeFlags === LOCALE_ALL || localeFlags === 0;
    const isLowViolence = (contentFlags & CONTENT_FLAG_LOW_VIOLENCE) !== 0;
    const score = (isEnUs ? 10 : 1) + (isLowViolence ? 0 : 5) + (localeFlags === LOCALE_ALL ? 2 : 0);

    const deltasOff = off;
    const ckeysOff = off + deltasBytes;
    let fid = 0;
    for (let i = 0; i < numRecords; i++) {
      const delta = rootBuf.readInt32LE(deltasOff + i * 4);
      fid = i === 0 ? delta : (fid + 1 + delta);
      const prevScore = fidToScore.get(fid);
      if (prevScore === undefined || score > prevScore) {
        fidToOffset.set(fid, ckeysOff + i * 16);
        fidToScore.set(fid, score);
      }
    }

    off += deltasBytes + ckeysBytes + hashesBytes;
    blocksParsed++;
  }

  return { rootBuf, fidToOffset, blocksParsed, version };
}

// ---------------------------------------------------------------------------
// Consolidated Archive Index (256-bucket sorted binary buffer in RAM/Disk)
// Entry format (26 bytes): ekey[16] | archiveIdx[u16] | size[u32] | offset[u32]
// ---------------------------------------------------------------------------

const ARCH_ENTRY_BYTES = 26;
const ARCH_HEADER_MAGIC = 'WIDX';

function parseSingleArchiveIndex(buf, archiveIdx, buckets) {
  if (buf.length < 28) return 0;
  const f = buf.subarray(buf.length - 28);
  const pageSizeKB = f[11] || 4;
  const offsetBytes = f[12] || 4;
  const sizeBytes = f[13] || 4;
  const keyBytes = f[14] || 16;
  const numElements = f.readUInt32LE(16);

  if (keyBytes !== 16 || sizeBytes !== 4 || offsetBytes !== 4 || numElements === 0) {
    return 0;
  }

  const pageSize = pageSizeKB * 1024;
  const entrySize = keyBytes + sizeBytes + offsetBytes; // 24
  const entriesPerPage = Math.floor(pageSize / entrySize);
  const totalPages = Math.ceil(numElements / entriesPerPage);

  let count = 0;
  for (let p = 0; p < totalPages; p++) {
    const pageOff = p * pageSize;
    if (pageOff + pageSize > buf.length) break;
    const limit = Math.min(entriesPerPage, numElements - count);
    for (let i = 0; i < limit; i++) {
      const eo = pageOff + i * entrySize;
      // Check non-zero key
      const b0 = buf[eo];
      const size = buf.readUInt32BE(eo + 16);
      const offset = buf.readUInt32BE(eo + 20);
      if (size === 0) continue;
      buckets[b0].push({
        buf,
        eo,
        archiveIdx,
        size,
        offset,
      });
      count++;
    }
  }
  return count;
}

function buildConsolidatedArchiveBuffer(indexBufs) {
  const buckets = Array.from({ length: 256 }, () => []);
  let total = 0;
  for (let aIdx = 0; aIdx < indexBufs.length; aIdx++) {
    total += parseSingleArchiveIndex(indexBufs[aIdx], aIdx, buckets);
  }

  // Header: 'WIDX' (4) + totalEntries (4) + 256 bucket start indices (257 * 4 = 1028) = 1036 bytes
  const headerSize = 4 + 4 + 257 * 4;
  const out = Buffer.allocUnsafe(headerSize + total * ARCH_ENTRY_BYTES);
  out.write(ARCH_HEADER_MAGIC, 0, 'ascii');
  out.writeUInt32LE(total, 4);

  let cursor = 0;
  for (let b = 0; b < 256; b++) {
    out.writeUInt32LE(cursor, 8 + b * 4);
    const list = buckets[b];
    // Sort bucket by full 16-byte ekey
    list.sort((x, y) => Buffer.compare(
      x.buf.subarray(x.eo, x.eo + 16),
      y.buf.subarray(y.eo, y.eo + 16),
    ));
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const dst = headerSize + cursor * ARCH_ENTRY_BYTES;
      item.buf.copy(out, dst, item.eo, item.eo + 16);
      out.writeUInt16LE(item.archiveIdx, dst + 16);
      out.writeUInt32LE(item.size, dst + 18);
      out.writeUInt32LE(item.offset, dst + 22);
      cursor++;
    }
    // Free bucket references early
    buckets[b] = null;
  }
  out.writeUInt32LE(cursor, 8 + 256 * 4);
  return out;
}

class ConsolidatedArchiveIndex {
  constructor(buf) {
    if (buf.toString('ascii', 0, 4) !== ARCH_HEADER_MAGIC) {
      throw new Error('Invalid consolidated archive index magic');
    }
    this.buf = buf;
    this.total = buf.readUInt32LE(4);
    this.bucketOffsets = new Uint32Array(257);
    for (let i = 0; i < 257; i++) {
      this.bucketOffsets[i] = buf.readUInt32LE(8 + i * 4);
    }
    this.dataStart = 4 + 4 + 257 * 4;
  }

  lookup(ekeyBuf) {
    const b0 = ekeyBuf[0];
    let lo = this.bucketOffsets[b0];
    let hi = this.bucketOffsets[b0 + 1] - 1;
    const base = this.dataStart;
    const buf = this.buf;

    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const off = base + mid * ARCH_ENTRY_BYTES;
      const cmp = Buffer.compare(buf.subarray(off, off + 16), ekeyBuf);
      if (cmp === 0) {
        return {
          archiveIdx: buf.readUInt16LE(off + 16),
          size: buf.readUInt32LE(off + 18),
          offset: buf.readUInt32LE(off + 22),
        };
      }
      if (cmp < 0) lo = mid + 1;
      else hi = mid - 1;
    }
    return null;
  }
}

// ---------------------------------------------------------------------------
// Main Blizzard TACT/CASC Client Singleton
// ---------------------------------------------------------------------------

const cdnLimiter = new ConcurrencyLimiter(24);
const wagoLimiter = new ConcurrencyLimiter(2);
const inflightFids = new Map();
let lastWagoAt = 0;

const state = {
  initPromise: null,
  ready: false,
  failed: false,
  cdnBaseUrls: [],
  cdnPath: 'tpr/wow',
  buildName: '',
  archives: [],
  encoding: null,
  root: null,
  archiveIndex: null,
  stats: {
    diskCacheHits: 0,
    cdnHits: 0,
    cdnLooseHits: 0,
    wagoFallbacks: 0,
    encryptedSkipped: 0,
    misses: 0,
    bytesDownloaded: 0,
  },
};

function cdnUrlFor(baseUrl, subPath, hash) {
  return `${baseUrl}/${subPath}/${hash.slice(0, 2)}/${hash.slice(2, 4)}/${hash}`;
}

async function fetchFromCDN(relSubPath, hash, { range = null, suffix = '', retries = 4 } = {}) {
  const hosts = state.cdnBaseUrls;
  let lastErr = null;
  for (let attempt = 0; attempt < retries; attempt++) {
    const baseUrl = hosts[attempt % hosts.length];
    const url = cdnUrlFor(baseUrl, relSubPath, hash) + suffix;
    try {
      const headers = { 'User-Agent': 'WoWCosmos-CASC/2.0' };
      if (range) headers.Range = range;
      const res = await fetch(url, { headers });
      if (res.status === 404) return null;
      if (!res.ok && res.status !== 206) {
        throw new Error(`HTTP ${res.status} on ${url}`);
      }
      const buf = Buffer.from(await res.arrayBuffer());
      state.stats.bytesDownloaded += buf.length;
      return buf;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
    }
  }
  throw lastErr || new Error(`CDN fetch failed for ${hash}`);
}

async function fetchWagoFallback(fid, retries = 5) {
  return wagoLimiter.run(async () => {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const now = Date.now();
        const waitGap = Math.max(0, 350 - (now - lastWagoAt));
        if (waitGap > 0) await new Promise((r) => setTimeout(r, waitGap));
        lastWagoAt = Date.now();

        const res = await fetch(`https://wago.tools/api/casc/${fid}?download`, {
          headers: { 'User-Agent': 'WoWCosmos-Atlas-AssetPipeline/2.0' },
        });
        if (res.status === 404) return null;
        if (res.status === 429) {
          const retryAfter = Number(res.headers.get('retry-after'));
          const delayMs = Number.isFinite(retryAfter) && retryAfter > 0
            ? retryAfter * 1000
            : Math.min(20000, 2500 * Math.pow(1.8, attempt - 1));
          if (attempt === retries) return null;
          await new Promise((r) => setTimeout(r, delayMs));
          continue;
        }
        if (!res.ok) throw new Error(`wago HTTP ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        // Guard against JSON/HTML error payloads returned with HTTP 200
        if (buf.length < 4) return null;
        if (buf[0] === 0x7b && buf.subarray(0, Math.min(64, buf.length)).toString('utf8').includes('"error"')) {
          return null;
        }
        if (buf[0] === 0x3c && buf.subarray(0, Math.min(32, buf.length)).toString('utf8').toLowerCase().includes('<html')) {
          return null;
        }
        state.stats.wagoFallbacks++;
        return buf;
      } catch {
        if (attempt === retries) return null;
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }
    return null;
  });
}

async function readOrFetchText(cacheFile, url, maxAgeMs = 12 * 3600 * 1000) {
  if (fs.existsSync(cacheFile)) {
    const stat = fs.statSync(cacheFile);
    if (stat.size > 0 && Date.now() - stat.mtimeMs < maxAgeMs) {
      return fs.readFileSync(cacheFile, 'utf8');
    }
  }
  const res = await fetch(url, { headers: { 'User-Agent': 'WoWCosmos-CASC/2.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  const text = await res.text();
  fs.writeFileSync(cacheFile, text);
  return text;
}

export async function initCASC({ quiet = false } = {}) {
  if (state.ready) return state;
  if (state.initPromise) return state.initPromise;

  state.initPromise = (async () => {
    const t0 = Date.now();
    fs.mkdirSync(TACT_DIR, { recursive: true });
    fs.mkdirSync(FILES_DIR, { recursive: true });

    const versionsText = await readOrFetchText(path.join(TACT_DIR, 'versions.txt'), VERSIONS_URL);
    const cdnsText = await readOrFetchText(path.join(TACT_DIR, 'cdns.txt'), CDNS_URL);

    const versions = parseBPSV(versionsText);
    const cdns = parseBPSV(cdnsText);
    const verRow = versions.find((r) => r.Region === 'us') || versions[0];
    const cdnRow = cdns.find((r) => r.Name === 'us') || cdns[0];
    if (!verRow || !cdnRow) throw new Error('Could not parse Blizzard versions/cdns');

    state.cdnPath = cdnRow.Path || 'tpr/wow';
    // Prefer reliable HTTPS Blizzard CDN hosts
    const rawHosts = (cdnRow.Hosts || '').split(/\s+/).filter(Boolean);
    const preferred = [
      'https://level3.ssl.blizzard.com',
      'https://us.cdn.blizzard.com',
      ...rawHosts.map((h) => `https://${h}`),
    ];
    state.cdnBaseUrls = [...new Set(preferred)].map((h) => `${h}/${state.cdnPath}`);

    const buildConfigHash = verRow.BuildConfig;
    const cdnConfigHash = verRow.CDNConfig;
    const bcPath = path.join(TACT_DIR, `build-${buildConfigHash}.txt`);
    const ccPath = path.join(TACT_DIR, `cdn-${cdnConfigHash}.txt`);

    const buildConfigText = fs.existsSync(bcPath)
      ? fs.readFileSync(bcPath, 'utf8')
      : (await fetchFromCDN('config', buildConfigHash)).toString('utf8');
    if (!fs.existsSync(bcPath)) fs.writeFileSync(bcPath, buildConfigText);

    const cdnConfigText = fs.existsSync(ccPath)
      ? fs.readFileSync(ccPath, 'utf8')
      : (await fetchFromCDN('config', cdnConfigHash)).toString('utf8');
    if (!fs.existsSync(ccPath)) fs.writeFileSync(ccPath, cdnConfigText);

    const buildCfg = parseKeyValConfig(buildConfigText);
    const cdnCfg = parseKeyValConfig(cdnConfigText);
    state.buildName = buildCfg['build-name'] || verRow.VersionsName || 'unknown';
    state.archives = (cdnCfg.archives || '').split(/\s+/).filter(Boolean);

    if (!quiet) {
      console.log(`[casc-cdn] Build ${state.buildName} (${state.archives.length} archives, hosts=${state.cdnBaseUrls.slice(0, 2).join(', ')})`);
    }

    // 1. Encoding file
    const encodingParts = (buildCfg.encoding || '').split(/\s+/);
    const encodingEKey = encodingParts[1] || encodingParts[0];
    const encDecodedPath = path.join(TACT_DIR, `encoding-${encodingEKey}.bin`);
    if (!fs.existsSync(encDecodedPath) || fs.statSync(encDecodedPath).size === 0) {
      if (!quiet) console.log(`[casc-cdn] Downloading & decoding encoding (${encodingEKey.slice(0, 10)}...)...`);
      const encRaw = await fetchFromCDN('data', encodingEKey);
      const encDecoded = decodeBLTE(encRaw);
      fs.writeFileSync(encDecodedPath, encDecoded);
      if (!quiet) console.log(`[casc-cdn] Cached encoding (${(encDecoded.length / 1024 / 1024).toFixed(1)} MB)`);
    }
    state.encoding = new EncodingIndex(encDecodedPath);

    // 2. Root file
    const rootCKeyHex = (buildCfg.root || '').split(/\s+/)[0];
    const rootDecodedPath = path.join(TACT_DIR, `root-${rootCKeyHex}.bin`);
    let rootBuf;
    if (fs.existsSync(rootDecodedPath) && fs.statSync(rootDecodedPath).size > 0) {
      rootBuf = fs.readFileSync(rootDecodedPath);
    } else {
      const rootEKeyBuf = state.encoding.lookupEKey(Buffer.from(rootCKeyHex, 'hex'));
      if (!rootEKeyBuf) throw new Error(`Root CKey ${rootCKeyHex} not found in encoding`);
      const rootEKeyHex = rootEKeyBuf.toString('hex');
      if (!quiet) console.log(`[casc-cdn] Downloading & decoding root (${rootEKeyHex.slice(0, 10)}...)...`);
      const rootRaw = await fetchFromCDN('data', rootEKeyHex);
      rootBuf = decodeBLTE(rootRaw);
      fs.writeFileSync(rootDecodedPath, rootBuf);
      if (!quiet) console.log(`[casc-cdn] Cached root (${(rootBuf.length / 1024 / 1024).toFixed(1)} MB)`);
    }
    state.root = parseRootToFidMap(rootBuf);
    if (!quiet) {
      console.log(`[casc-cdn] Root v${state.root.version}: ${state.root.fidToOffset.size.toLocaleString()} FileDataIDs (${state.root.blocksParsed} blocks)`);
    }

    // 3. Consolidated archive index
    const consolidatedPath = path.join(TACT_DIR, `archives-${cdnConfigHash}.widx`);
    if (fs.existsSync(consolidatedPath) && fs.statSync(consolidatedPath).size > 1036) {
      state.archiveIndex = new ConsolidatedArchiveIndex(fs.readFileSync(consolidatedPath));
    } else {
      const idxDir = path.join(TACT_DIR, 'indices');
      fs.mkdirSync(idxDir, { recursive: true });
      if (!quiet) {
        console.log(`[casc-cdn] Downloading ${state.archives.length} archive .index files (24x concurrent)...`);
      }
      const idxT0 = Date.now();
      let done = 0;
      const indexBufs = new Array(state.archives.length);
      await Promise.all(
        state.archives.map((hash, i) => cdnLimiter.run(async () => {
          const p = path.join(idxDir, `${hash}.index`);
          let b;
          if (fs.existsSync(p) && fs.statSync(p).size >= 28) {
            b = fs.readFileSync(p);
          } else {
            b = await fetchFromCDN('data', hash, { suffix: '.index' });
            if (b && b.length >= 28) fs.writeFileSync(p, b);
          }
          indexBufs[i] = b || Buffer.alloc(0);
          done++;
          if (!quiet && done % 300 === 0) {
            console.log(`[casc-cdn]   indices ${done}/${state.archives.length} (${((Date.now() - idxT0) / 1000).toFixed(1)}s)`);
          }
        })),
      );
      if (!quiet) console.log(`[casc-cdn] Merging archive indices into ${consolidatedPath}...`);
      const merged = buildConsolidatedArchiveBuffer(indexBufs);
      fs.writeFileSync(consolidatedPath, merged);
      state.archiveIndex = new ConsolidatedArchiveIndex(merged);
    }

    state.ready = true;
    if (!quiet) {
      console.log(
        `[casc-cdn] Ready in ${((Date.now() - t0) / 1000).toFixed(2)}s — ` +
        `${state.archiveIndex.total.toLocaleString()} archived EKeys indexed.`,
      );
    }
    return state;
  })().catch((err) => {
    state.failed = true;
    state.initPromise = null;
    console.warn(`[casc-cdn] Init failed (${err.message}), will use wago.tools fallback`);
    return null;
  });

  return state.initPromise;
}

export function hasFileDataId(fileDataId) {
  if (!state.ready || !state.root) return false;
  return state.root.fidToOffset.has(Number(fileDataId));
}

export function getCASCStats() {
  return { ...state.stats, ready: state.ready, buildName: state.buildName };
}

/**
 * Fetch raw decoded file bytes for a WoW FileDataID.
 * Checks persistent disk cache -> Direct Blizzard CASC CDN -> wago.tools fallback.
 */
export async function fetchCASC(fileDataId, { allowWagoFallback = true } = {}) {
  const fid = Number(fileDataId);
  if (!Number.isFinite(fid) || fid <= 0) return null;

  fs.mkdirSync(FILES_DIR, { recursive: true });
  const cachePath = path.join(FILES_DIR, `${fid}.bin`);
  if (fs.existsSync(cachePath)) {
    const st = fs.statSync(cachePath);
    if (st.size > 0) {
      state.stats.diskCacheHits++;
      return fs.readFileSync(cachePath);
    }
  }

  if (inflightFids.has(fid)) return inflightFids.get(fid);

  const promise = (async () => {
    if (!state.ready && !state.failed) {
      await initCASC();
    }

    if (state.ready && state.root) {
      const ckeyOff = state.root.fidToOffset.get(fid);
      if (ckeyOff !== undefined) {
        const ckeyBuf = state.root.rootBuf.subarray(ckeyOff, ckeyOff + 16);
        const ekeyBuf = state.encoding.lookupEKey(ckeyBuf);
        if (ekeyBuf) {
          const loc = state.archiveIndex.lookup(ekeyBuf);
          let blteBuf = null;
          let wasLoose = false;

          if (loc) {
            const archiveHash = state.archives[loc.archiveIdx];
            const range = `bytes=${loc.offset}-${loc.offset + loc.size - 1}`;
            blteBuf = await cdnLimiter.run(() => fetchFromCDN('data', archiveHash, { range }));
          } else {
            wasLoose = true;
            blteBuf = await cdnLimiter.run(() => fetchFromCDN('data', ekeyBuf.toString('hex')));
          }

          if (blteBuf && blteBuf.length >= 8) {
            try {
              const decoded = decodeBLTE(blteBuf);
              if (decoded && decoded.length > 0) {
                fs.writeFileSync(cachePath, decoded);
                if (wasLoose) state.stats.cdnLooseHits++;
                else state.stats.cdnHits++;
                return decoded;
              }
            } catch (err) {
              if (err instanceof EncryptedBLTEError) {
                state.stats.encryptedSkipped++;
                // Encrypted on Blizzard CDN; don't hammer wago either since wago uses same keys unless decrypted
                if (!allowWagoFallback) return null;
              }
            }
          }
        }
      }
    }

    if (allowWagoFallback) {
      const wagoBuf = await fetchWagoFallback(fid);
      if (wagoBuf && wagoBuf.length > 0) {
        fs.writeFileSync(cachePath, wagoBuf);
        return wagoBuf;
      }
    }

    state.stats.misses++;
    return null;
  })().finally(() => inflightFids.delete(fid));

  inflightFids.set(fid, promise);
  return promise;
}

export async function fetchCASCBatch(fileDataIds) {
  const unique = [...new Set(fileDataIds.map(Number).filter((n) => Number.isFinite(n) && n > 0))];
  const results = await Promise.all(unique.map(async (fid) => [fid, await fetchCASC(fid)]));
  return new Map(results);
}
