import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';

import {
  LOCAL_CASC_HEADER_SIZE,
  connectLocalCascDirectory,
  decodeBLTE,
  disconnectLocalCasc,
  fetchLocalCascFile,
  getLocalCascStatus,
  hasLocalCascFile,
  hasSavedLocalCascHandle,
  isLocalCascSupported,
  parseBuildInfo,
  parseEncodingTable,
  parseIdxFile,
  parseKeyValueConfig,
  parseRootFile,
  pickAndConnectLocalCasc,
  reconnectSavedLocalCasc,
  stripLocalCascHeader,
  switchLocalCascProduct,
} from '../src/streetview-local-casc.js';

// ---------------------------------------------------------------------------
// Synthetic Binary Builders for Tests
// ---------------------------------------------------------------------------

function concatBytes(parts) {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function makeBLTEChunk(mode, payloadBytes) {
  const out = new Uint8Array(1 + payloadBytes.length);
  out[0] = mode.charCodeAt(0);
  out.set(payloadBytes, 1);
  return out;
}

function buildBLTESingle(mode, payloadBytes) {
  const chunk = makeBLTEChunk(mode, payloadBytes);
  const out = new Uint8Array(8 + chunk.length);
  out.set([0x42, 0x4c, 0x54, 0x45], 0); // 'BLTE'
  // headerSize = 0 (BE)
  out.set(chunk, 8);
  return out;
}

function buildBLTEChunked(chunks) {
  // chunks: Array<{ mode: 'N'|'Z'|'F'|'E', payload: Uint8Array, decompSize: number }>
  const encodedChunks = chunks.map((c) => makeBLTEChunk(c.mode, c.payload));
  const headerSize = 12 + chunks.length * 24;
  const header = new Uint8Array(headerSize);
  const view = new DataView(header.buffer);
  header.set([0x42, 0x4c, 0x54, 0x45], 0); // 'BLTE'
  view.setUint32(4, headerSize, false);
  header[8] = 0x0f; // flags
  header[9] = (chunks.length >>> 16) & 0xff;
  header[10] = (chunks.length >>> 8) & 0xff;
  header[11] = chunks.length & 0xff;

  for (let i = 0; i < chunks.length; i++) {
    const off = 12 + i * 24;
    view.setUint32(off, encodedChunks[i].length, false);
    view.setUint32(off + 4, chunks[i].decompSize, false);
    // 16-byte checksum left zero
  }

  return concatBytes([header, ...encodedChunks]);
}

function wrapLocalCascBlock(ekeyHex, blteBytes) {
  const ekey = hexToBytes(ekeyHex);
  const totalSize = LOCAL_CASC_HEADER_SIZE + blteBytes.length;
  const block = new Uint8Array(totalSize);
  const view = new DataView(block.buffer);
  // 16-byte reversed EKey
  for (let i = 0; i < 16; i++) {
    block[i] = ekey[15 - i];
  }
  view.setUint32(16, totalSize, true); // size LE
  view.setUint16(20, 0, true); // flags
  // 8-byte checksum at 22..29 left zero
  block.set(blteBytes, LOCAL_CASC_HEADER_SIZE);
  return block;
}

function buildIdxV7(entries, { version = 7, fileOffsetBits = 30 } = {}) {
  // entries: Array<{ ekeyHex: string, archiveIndex: number, offset: number, size: number }>
  const entrySize = 9 + 5 + 4;
  const entriesSize = entries.length * entrySize;
  const totalLen = 32 + 8 + entriesSize;
  const buf = new Uint8Array(totalLen);
  const view = new DataView(buf.buffer);

  // Header guard
  view.setUint32(0, 16, true); // headerHashSize = 16
  view.setUint32(4, 0x12345678, true); // headerHash
  // Header payload (16 bytes at offset 8..23)
  view.setUint16(8, version, true);
  buf[10] = 0; // bucketIndex
  buf[11] = 0; // extraBytes
  buf[12] = 4; // encodedSizeLength
  buf[13] = 5; // storageOffsetLength
  buf[14] = 9; // ekeyLength
  buf[15] = fileOffsetBits;
  view.setBigUint64(16, 0x40000000n, true);
  // Bytes 24..31: 8-byte zero alignment padding to offset 32

  // Entries guard at offset 32
  view.setUint32(32, entriesSize, true);
  view.setUint32(36, 0x87654321, true);

  let pos = 40;
  for (const e of entries) {
    const keyBytes = hexToBytes(e.ekeyHex.slice(0, 18));
    buf.set(keyBytes, pos);

    // 5-byte big-endian storageOffset
    const packed = (BigInt(e.archiveIndex) << BigInt(fileOffsetBits)) | BigInt(e.offset);
    for (let b = 4; b >= 0; b--) {
      buf[pos + 9 + (4 - b)] = Number((packed >> BigInt(b * 8)) & 0xffn);
    }

    // 4-byte little-endian encodedSize
    view.setUint32(pos + 14, e.size, true);
    pos += entrySize;
  }

  return buf;
}

function buildEncodingTable(pages, { pageSizeKb = 4, eSpecText = 'z' } = {}) {
  // pages: Array<Array<{ cKeyHex: string, eKeysHex: string[], fileSize?: number }>>
  // Entries must be sorted by cKeyHex across and within pages.
  const cKeyLen = 16;
  const eKeyLen = 16;
  const pageSize = pageSizeKb * 1024;
  const eSpecBytes = new TextEncoder().encode(eSpecText);

  const header = new Uint8Array(22);
  const hView = new DataView(header.buffer);
  header[0] = 0x45; // 'E'
  header[1] = 0x4e; // 'N'
  header[2] = 1; // version
  header[3] = cKeyLen;
  header[4] = eKeyLen;
  hView.setUint16(5, pageSizeKb, false);
  hView.setUint16(7, pageSizeKb, false);
  hView.setUint32(9, pages.length, false);
  hView.setUint32(13, 0, false); // eKeyPageCount
  header[17] = 0;
  hView.setUint32(18, eSpecBytes.length, false);

  const indexEntrySize = cKeyLen + 16;
  const indexBuf = new Uint8Array(pages.length * indexEntrySize);
  const pagesBuf = new Uint8Array(pages.length * pageSize);

  for (let p = 0; p < pages.length; p++) {
    const entries = pages[p];
    const firstCKey = hexToBytes(entries[0].cKeyHex);
    indexBuf.set(firstCKey, p * indexEntrySize);

    let pos = p * pageSize;
    for (const entry of entries) {
      pagesBuf[pos] = entry.eKeysHex.length;
      const fsize = BigInt(entry.fileSize ?? 1234);
      for (let b = 0; b < 5; b++) {
        pagesBuf[pos + 1 + b] = Number((fsize >> BigInt((4 - b) * 8)) & 0xffn);
      }
      pagesBuf.set(hexToBytes(entry.cKeyHex), pos + 6);
      pos += 6 + cKeyLen;
      for (const ek of entry.eKeysHex) {
        pagesBuf.set(hexToBytes(ek), pos);
        pos += eKeyLen;
      }
    }
  }

  return concatBytes([header, eSpecBytes, indexBuf, pagesBuf]);
}

function buildRootMFSTv2(blocks) {
  // blocks: Array<{ localeFlags: number, contentFlags: number, records: Array<{ fid: number, cKeyHex: string }> }>
  const totalFiles = blocks.reduce((acc, b) => acc + b.records.length, 0);
  const header = new Uint8Array(24);
  const hView = new DataView(header.buffer);
  header.set([0x54, 0x53, 0x46, 0x4d], 0); // 'TSFM' (LE 'MFST')
  hView.setUint32(4, 24, true); // headerSize
  hView.setUint32(8, 2, true); // version 2
  hView.setUint32(12, totalFiles, true);
  hView.setUint32(16, 0, true);

  const parts = [header];
  for (const block of blocks) {
    const numRecords = block.records.length;
    const hasHashes = (block.contentFlags & 0x10000000) === 0;
    const bh = new Uint8Array(17);
    const bhView = new DataView(bh.buffer);
    bhView.setUint32(0, numRecords, true);
    bhView.setUint32(4, block.localeFlags >>> 0, true);
    // Encode contentFlags across cf1/cf2/cf3 matching parser: (cf1 | cf2 | (cf3 << 17))
    bhView.setUint32(8, block.contentFlags & 0x0001ffff, true);
    bhView.setUint32(12, block.contentFlags & 0xfe000000, true);
    bh[16] = (block.contentFlags >>> 17) & 0xff;

    const deltas = new Uint8Array(numRecords * 4);
    const dView = new DataView(deltas.buffer);
    const ckeys = new Uint8Array(numRecords * 16);
    let prevFid = -1;
    for (let i = 0; i < numRecords; i++) {
      const rec = block.records[i];
      const delta = i === 0 ? rec.fid : rec.fid - prevFid - 1;
      dView.setInt32(i * 4, delta, true);
      prevFid = rec.fid;
      ckeys.set(hexToBytes(rec.cKeyHex), i * 16);
    }

    parts.push(bh, deltas, ckeys);
    if (hasHashes) {
      parts.push(new Uint8Array(numRecords * 8));
    }
  }

  return concatBytes(parts);
}

function buildRootLegacyHeaderless(blocks) {
  const parts = [];
  for (const block of blocks) {
    const numRecords = block.records.length;
    const bh = new Uint8Array(12);
    const bhView = new DataView(bh.buffer);
    bhView.setUint32(0, numRecords, true);
    bhView.setUint32(4, block.contentFlags >>> 0, true);
    bhView.setUint32(8, block.localeFlags >>> 0, true);

    const deltas = new Uint8Array(numRecords * 4);
    const dView = new DataView(deltas.buffer);
    const interleaved = new Uint8Array(numRecords * 24);
    let prevFid = -1;
    for (let i = 0; i < numRecords; i++) {
      const rec = block.records[i];
      const delta = i === 0 ? rec.fid : rec.fid - prevFid - 1;
      dView.setInt32(i * 4, delta, true);
      prevFid = rec.fid;
      interleaved.set(hexToBytes(rec.cKeyHex), i * 24);
    }
    parts.push(bh, deltas, interleaved);
  }
  return concatBytes(parts);
}

// ---------------------------------------------------------------------------
// Synthetic Mock FileSystemDirectoryHandle / FileSystemFileHandle
// ---------------------------------------------------------------------------

function makeMockFileHandle(name, content, sliceCalls = null) {
  const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content;
  const mockFile = {
    name,
    size: bytes.length,
    async text() {
      return new TextDecoder().decode(bytes);
    },
    async arrayBuffer() {
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    },
    slice(start, end) {
      if (sliceCalls) sliceCalls.push({ name, start, end });
      const sub = bytes.subarray(start, end);
      return {
        async arrayBuffer() {
          return sub.buffer.slice(sub.byteOffset, sub.byteOffset + sub.byteLength);
        },
      };
    },
  };
  return {
    kind: 'file',
    name,
    async getFile() {
      return mockFile;
    },
  };
}

function makeMockDirHandle(name, tree, sliceCalls = null) {
  const children = new Map();
  for (const [childName, value] of Object.entries(tree)) {
    if (value instanceof Uint8Array || typeof value === 'string') {
      children.set(childName, makeMockFileHandle(childName, value, sliceCalls));
    } else if (value && typeof value === 'object' && (value.kind === 'file' || value.kind === 'directory')) {
      children.set(childName, value);
    } else {
      children.set(childName, makeMockDirHandle(childName, value, sliceCalls));
    }
  }

  return {
    kind: 'directory',
    name,
    async getDirectoryHandle(childName) {
      const h = children.get(childName);
      if (!h || h.kind !== 'directory') {
        const err = new Error(`Directory not found: ${childName}`);
        err.name = 'NotFoundError';
        throw err;
      }
      return h;
    },
    async getFileHandle(childName) {
      const h = children.get(childName);
      if (!h || h.kind !== 'file') {
        const err = new Error(`File not found: ${childName}`);
        err.name = 'NotFoundError';
        throw err;
      }
      return h;
    },
    async *entries() {
      for (const pair of children.entries()) {
        yield pair;
      }
    },
    async queryPermission() {
      return 'granted';
    },
    async requestPermission() {
      return 'granted';
    },
  };
}

// ---------------------------------------------------------------------------
// 1. Unit Tests: Pure Parsers
// ---------------------------------------------------------------------------

test('parseBuildInfo parses active Retail/Classic/PTR/Beta products and ignores inactive rows', () => {
  const sample = [
    'Branch!STRING:0|Active!DEC:1|Build Key!HEX:16|CDN Key!HEX:16|Install Key!HEX:16|Version!STRING:0|Product!STRING:0',
    'us|0|00000000000000000000000000000001|11111111111111111111111111111111|aaaa|10.2.7.54000|wow',
    'us|1|AABBCCDDEEFF00112233445566778899|11223344556677889900aabbccddeeff|bbbb|11.1.0.59442|wow',
    'us|1|11112222333344445555666677778888|9999aaaabbbbccccddddeeeeffff0000|cccc|4.4.2.59185|wow_classic',
    'us|1|22223333444455556666777788889999|aaaa0000bbbb1111cccc2222dddd3333|dddd|1.15.6.59000|wow_classic_era',
    'us|1|33334444555566667777888899990000|bbbb1111cccc2222dddd3333eeee4444|eeee|11.1.5.59800|wowt',
    'us|1|44445555666677778888999900001111|cccc2222dddd3333eeee4444ffff5555|ffff|12.0.0.60000|wow_beta',
  ].join('\n');

  const products = parseBuildInfo(sample);
  assert.equal(products.length, 5);

  const retail = products.find((p) => p.product === 'wow');
  assert.deepEqual(retail, {
    product: 'wow',
    label: 'Retail',
    version: '11.1.0.59442',
    buildKey: 'aabbccddeeff00112233445566778899',
    cdnKey: '11223344556677889900aabbccddeeff',
    active: true,
  });

  assert.equal(products.find((p) => p.product === 'wow_classic')?.label, 'Classic');
  assert.equal(products.find((p) => p.product === 'wow_classic_era')?.label, 'Classic Era');
  assert.equal(products.find((p) => p.product === 'wowt')?.label, 'PTR');
  assert.equal(products.find((p) => p.product === 'wow_beta')?.label, 'Beta');
});

test('parseKeyValueConfig parses Blizzard config key-value lines and ignores comments', () => {
  const cfg = parseKeyValueConfig(`
    # Build Configuration
    root = 0123456789abcdef0123456789abcdef
    encoding = aaaaaaaaaaaaaaaa1111111111111111 bbbbbbbbbbbbbbbb2222222222222222
    build-name = WOW-59442patch11.1.0_Retail

    # trailing comment
  `);

  assert.equal(cfg.root, '0123456789abcdef0123456789abcdef');
  assert.equal(cfg.encoding, 'aaaaaaaaaaaaaaaa1111111111111111 bbbbbbbbbbbbbbbb2222222222222222');
  assert.equal(cfg['build-name'], 'WOW-59442patch11.1.0_Retail');
});

test('parseIdxFile decodes v7 and v8 .idx entries with 9B EKey, 5B BE storageOffset, and 4B LE size', () => {
  const idxV7 = buildIdxV7([
    { ekeyHex: '010203040506070809aabbccddeeff00', archiveIndex: 0, offset: 64, size: 512 },
    { ekeyHex: 'ffeeddccbbaa99887766554433221100', archiveIndex: 42, offset: 0x123456, size: 98765 },
    { ekeyHex: '00000000000000000000000000000000', archiveIndex: 1, offset: 0, size: 100 }, // zero key ignored
    { ekeyHex: '11223344556677889900000000000000', archiveIndex: 2, offset: 128, size: 0 }, // zero size ignored
  ]);

  const mapV7 = parseIdxFile(idxV7);
  assert.equal(mapV7.size, 2);
  assert.deepEqual(mapV7.get('010203040506070809'), { archiveIndex: 0, offset: 64, size: 512 });
  assert.deepEqual(mapV7.get('ffeeddccbbaa998877'), { archiveIndex: 42, offset: 0x123456, size: 98765 });

  // Also test v8 variant
  const idxV8 = buildIdxV7(
    [{ ekeyHex: 'abcdef0123456789ab00000000000000', archiveIndex: 7, offset: 4096, size: 2048 }],
    { version: 8 },
  );
  const mapV8 = parseIdxFile(idxV8);
  assert.deepEqual(mapV8.get('abcdef0123456789ab'), { archiveIndex: 7, offset: 4096, size: 2048 });
});

test('decodeBLTE decodes N raw, Z zlib, multi-chunk, recursive F, and E encrypted chunks', async () => {
  const rawText = new TextEncoder().encode('Hello Azeroth raw BLTE!');
  const singleRaw = buildBLTESingle('N', rawText);
  assert.deepEqual(await decodeBLTE(singleRaw), rawText);

  const zInput = new TextEncoder().encode('For the Alliance and the Horde! '.repeat(40));
  const zCompressed = new Uint8Array(zlib.deflateSync(zInput));
  const singleZlib = buildBLTESingle('Z', zCompressed);
  assert.deepEqual(await decodeBLTE(singleZlib), zInput);

  // Multi-chunk: N + Z + E (encrypted zero-fill) + F (recursive BLTE)
  const part1 = new TextEncoder().encode('Part1-');
  const part2 = new TextEncoder().encode('Part2-Zlib-Compressed-Payload-');
  const part2Z = new Uint8Array(zlib.deflateSync(part2));
  const part4Inner = new TextEncoder().encode('-Part4-Recursive');
  const part4Frame = buildBLTESingle('N', part4Inner);

  const multi = buildBLTEChunked([
    { mode: 'N', payload: part1, decompSize: part1.length },
    { mode: 'Z', payload: part2Z, decompSize: part2.length },
    { mode: 'E', payload: new Uint8Array([0xde, 0xad, 0xbe, 0xef]), decompSize: 4 },
    { mode: 'F', payload: part4Frame, decompSize: part4Inner.length },
  ]);

  const decoded = await decodeBLTE(multi);
  const expected = concatBytes([part1, part2, new Uint8Array(4), part4Inner]);
  assert.deepEqual(decoded, expected);

  // Invalid magic throws
  await assert.rejects(() => decodeBLTE(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7])), /Invalid BLTE magic/);
});

test('stripLocalCascHeader skips 30-byte local header and accepts raw BLTE', () => {
  const blte = buildBLTESingle('N', new Uint8Array([1, 2, 3]));
  const wrapped = wrapLocalCascBlock('0102030405060708090a0b0c0d0e0f10', blte);

  assert.deepEqual(stripLocalCascHeader(wrapped), blte);
  assert.deepEqual(stripLocalCascHeader(blte), blte);
  assert.equal(stripLocalCascHeader(new Uint8Array(64)), null);
});

test('parseEncodingTable binary-searches CKey -> EKey across multiple pages', () => {
  const c1 = '01000000000000000000000000000001';
  const e1 = 'aa000000000000000000000000000001';
  const c2 = '05000000000000000000000000000002';
  const e2 = 'bb000000000000000000000000000002';
  const e2b = 'bb000000000000000000000000000099';
  const c3 = '40000000000000000000000000000003';
  const e3 = 'cc000000000000000000000000000003';
  const c4 = 'f0000000000000000000000000000004';
  const e4 = 'dd000000000000000000000000000004';

  const buf = buildEncodingTable([
    [
      { cKeyHex: c1, eKeysHex: [e1] },
      { cKeyHex: c2, eKeysHex: [e2, e2b] },
    ],
    [
      { cKeyHex: c3, eKeysHex: [e3] },
      { cKeyHex: c4, eKeysHex: [e4] },
    ],
  ]);

  const enc = parseEncodingTable(buf);
  assert.equal(enc.pageCount, 2);
  assert.equal(enc.pageSizeKb, 4);
  assert.equal(enc.cKeyLen, 16);
  assert.equal(enc.eKeyLen, 16);

  assert.equal(enc.findEKey(c1), e1);
  assert.equal(enc.findEKey(c2.toUpperCase()), e2);
  assert.equal(enc.findEKey(c3), e3);
  assert.equal(enc.findEKey(c4), e4);

  // Missing keys: before page 0, between entries, after last
  assert.equal(enc.findEKey('00000000000000000000000000000000'), null);
  assert.equal(enc.findEKey('20000000000000000000000000000000'), null);
  assert.equal(enc.findEKey('ffffffffffffffffffffffffffffffff'), null);
});

test('parseRootFile decodes MFST v2 delta-encoded FIDs, NO_NAME_HASH blocks, and enUS/ALL locale preference', () => {
  const ckDe = '11111111111111111111111111111111';
  const ckEnUs = '22222222222222222222222222222222';
  const ckLowViolence = '33333333333333333333333333333333';
  const ckAll = '44444444444444444444444444444444';
  const ckUnique = '55555555555555555555555555555555';

  const rootBytes = buildRootMFSTv2([
    {
      // deDE locale (0x20), WITH name hashes
      localeFlags: 0x20,
      contentFlags: 0,
      records: [
        { fid: 100, cKeyHex: ckDe },
        { fid: 101, cKeyHex: ckDe },
      ],
    },
    {
      // enUS locale (0x02) + LowViolence (0x80), NO_NAME_HASH (0x10000000)
      localeFlags: 0x02,
      contentFlags: 0x10000000 | 0x80,
      records: [{ fid: 100, cKeyHex: ckLowViolence }],
    },
    {
      // enUS locale (0x02), normal violence, NO_NAME_HASH -> should beat deDE and LowViolence for fid 100
      localeFlags: 0x02,
      contentFlags: 0x10000000,
      records: [
        { fid: 100, cKeyHex: ckEnUs },
        { fid: 5000, cKeyHex: ckUnique },
      ],
    },
    {
      // ALL locale (0xFFFFFFFF), NO_NAME_HASH -> should beat deDE for fid 101
      localeFlags: 0xffffffff,
      contentFlags: 0x10000000,
      records: [{ fid: 101, cKeyHex: ckAll }],
    },
  ]);

  const root = parseRootFile(rootBytes);
  assert.equal(root.version, 2);
  assert.equal(root.blocksParsed, 4);
  assert.equal(root.fileCount, 3);
  assert.ok(root.fids instanceof Uint32Array);
  assert.ok(root.ckeys instanceof Uint8Array);
  assert.deepEqual(Array.from(root.fids), [100, 101, 5000]);

  assert.equal(root.findCKey(100), ckEnUs);
  assert.equal(root.findCKey(101), ckAll);
  assert.equal(root.findCKey(5000), ckUnique);
  assert.equal(root.findCKey(999999), null);
  assert.equal(root.has(5000), true);
  assert.equal(root.has(999999), false);
});

test('parseRootFile also supports pre-8.2 headerless legacy root format', () => {
  const ckA = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
  const ckB = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
  const legacyBytes = buildRootLegacyHeaderless([
    {
      localeFlags: 0xffffffff,
      contentFlags: 0,
      records: [
        { fid: 42, cKeyHex: ckA },
        { fid: 43, cKeyHex: ckB },
      ],
    },
  ]);

  const root = parseRootFile(legacyBytes);
  assert.equal(root.version, -1);
  assert.equal(root.fileCount, 2);
  assert.equal(root.findCKey(42), ckA);
  assert.equal(root.findCKey(43), ckB);
});

// ---------------------------------------------------------------------------
// 2. End-to-End Mock FileSystemDirectoryHandle Tests
// ---------------------------------------------------------------------------

function createSyntheticWowInstall(sliceCalls = []) {
  // Retail build artifacts
  const retailBuildKey = '11223344556677889900aabbccddeeff';
  const retailEncEKey = '10000000000000000000000000000001';
  const retailRootCKey = '20000000000000000000000000000002';
  const retailRootEKey = '21000000000000000000000000000002';
  const retailAdtCKey = '30000000000000000000000000000003';
  const retailAdtEKey = '31000000000000000000000000000003';
  const retailM2CKey = '40000000000000000000000000000004';
  const retailM2EKey = '41000000000000000000000000000004';

  const retailAdtPayload = new TextEncoder().encode('RETAIL_ADT_STORMWIND_TILE_DATA_1234567890');
  const retailM2Payload = new TextEncoder().encode('MD20_STORMWIND_STATUE_MESH');

  // Classic build artifacts
  const classicBuildKey = 'ffeeddccbbaa00998877665544332211';
  const classicEncEKey = '50000000000000000000000000000005';
  const classicRootCKey = '60000000000000000000000000000006';
  const classicRootEKey = '61000000000000000000000000000006';
  const classicAdtCKey = '70000000000000000000000000000007';
  const classicAdtEKey = '71000000000000000000000000000007';
  const classicAdtPayload = new TextEncoder().encode('CLASSIC_VANILLA_ELWYNN_ADT');

  // Build Retail encoding & root
  const retailEncRaw = buildEncodingTable([
    [
      { cKeyHex: retailRootCKey, eKeysHex: [retailRootEKey] },
      { cKeyHex: retailAdtCKey, eKeysHex: [retailAdtEKey] },
      { cKeyHex: retailM2CKey, eKeysHex: [retailM2EKey] },
    ],
  ]);
  const retailRootRaw = buildRootMFSTv2([
    {
      localeFlags: 0xffffffff,
      contentFlags: 0x10000000,
      records: [
        { fid: 775971, cKeyHex: retailAdtCKey },
        { fid: 900001, cKeyHex: retailM2CKey },
      ],
    },
  ]);

  // Build Classic encoding & root
  const classicEncRaw = buildEncodingTable([
    [
      { cKeyHex: classicRootCKey, eKeysHex: [classicRootEKey] },
      { cKeyHex: classicAdtCKey, eKeysHex: [classicAdtEKey] },
    ],
  ]);
  const classicRootRaw = buildRootMFSTv2([
    {
      localeFlags: 0xffffffff,
      contentFlags: 0x10000000,
      records: [{ fid: 775971, cKeyHex: classicAdtCKey }],
    },
  ]);

  // Pack blocks into data.000 and data.001 with 30-byte local headers
  const d0Blocks = [];
  let d0Off = 64; // leading padding to verify non-zero offsets
  const idxEntries = [];

  function addToArchive(archiveArr, archiveIdx, currentOffRef, ekeyHex, blteBytes) {
    const wrapped = wrapLocalCascBlock(ekeyHex, blteBytes);
    const offset = currentOffRef.off;
    archiveArr.push(wrapped);
    currentOffRef.off += wrapped.length;
    idxEntries.push({ ekeyHex, archiveIndex: archiveIdx, offset, size: wrapped.length });
  }

  const d0Ref = { off: d0Off };
  d0Blocks.push(new Uint8Array(d0Off));
  addToArchive(d0Blocks, 0, d0Ref, retailEncEKey, buildBLTESingle('Z', new Uint8Array(zlib.deflateSync(retailEncRaw))));
  addToArchive(d0Blocks, 0, d0Ref, retailRootEKey, buildBLTESingle('Z', new Uint8Array(zlib.deflateSync(retailRootRaw))));
  addToArchive(d0Blocks, 0, d0Ref, classicEncEKey, buildBLTESingle('N', classicEncRaw));
  addToArchive(d0Blocks, 0, d0Ref, classicRootEKey, buildBLTESingle('N', classicRootRaw));

  const d1Blocks = [new Uint8Array(128)];
  const d1Ref = { off: 128 };
  addToArchive(
    d1Blocks,
    1,
    d1Ref,
    retailAdtEKey,
    buildBLTEChunked([
      {
        mode: 'Z',
        payload: new Uint8Array(zlib.deflateSync(retailAdtPayload)),
        decompSize: retailAdtPayload.length,
      },
    ]),
  );
  addToArchive(d1Blocks, 1, d1Ref, retailM2EKey, buildBLTESingle('N', retailM2Payload));
  addToArchive(d1Blocks, 1, d1Ref, classicAdtEKey, buildBLTESingle('Z', new Uint8Array(zlib.deflateSync(classicAdtPayload))));

  const data000 = concatBytes(d0Blocks);
  const data001 = concatBytes(d1Blocks);

  // Older generation idx (0000000000.idx) with bogus offset should be superseded by 0000000002.idx
  const staleIdx = buildIdxV7([
    { ekeyHex: retailAdtEKey, archiveIndex: 99, offset: 999999, size: 123 },
  ]);
  const activeIdx = buildIdxV7(idxEntries);

  const buildInfo = [
    'Branch!STRING:0|Active!DEC:1|Build Key!HEX:16|CDN Key!HEX:16|Version!STRING:0|Product!STRING:0',
    `us|1|${retailBuildKey}|aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa|11.1.0.59442|wow`,
    `us|1|${classicBuildKey}|bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb|4.4.2.59185|wow_classic`,
  ].join('\n');

  const retailCfg = [
    '# Build Configuration',
    `root = ${retailRootCKey}`,
    `encoding = 00000000000000000000000000000000 ${retailEncEKey}`,
    'build-uid = wow',
    'build-name = WOW-59442patch11.1.0_Retail',
  ].join('\n');

  const classicCfg = [
    '# Build Configuration',
    `root = ${classicRootCKey}`,
    `encoding = 00000000000000000000000000000000 ${classicEncEKey}`,
    'build-uid = wow_classic',
    'build-name = WOW-59185patch4.4.2_Classic',
  ].join('\n');

  const dataFolderTree = {
    config: {
      '11': { '22': { [retailBuildKey]: retailCfg } },
      ff: { ee: { [classicBuildKey]: classicCfg } },
    },
    data: {
      '0000000000.idx': staleIdx,
      '0000000002.idx': activeIdx,
      'data.000': data000,
      'data.001': data001,
    },
  };

  const rootDirHandle = makeMockDirHandle(
    'World of Warcraft',
    {
      '.build.info': buildInfo,
      Data: dataFolderTree,
    },
    sliceCalls,
  );

  const dataOnlyHandle = makeMockDirHandle('Data', dataFolderTree, sliceCalls);

  return {
    rootDirHandle,
    dataOnlyHandle,
    retailAdtPayload,
    retailM2Payload,
    classicAdtPayload,
  };
}

test('end-to-end: connect, slice-read & decode files, switch Retail <-> Classic, and disconnect', async () => {
  await disconnectLocalCasc();
  assert.equal(await hasSavedLocalCascHandle(), false);

  const sliceCalls = [];
  const { rootDirHandle, retailAdtPayload, retailM2Payload, classicAdtPayload } =
    createSyntheticWowInstall(sliceCalls);

  const progressEvents = [];
  const res = await connectLocalCascDirectory(rootDirHandle, {
    onProgress: (text, frac) => progressEvents.push({ text, frac }),
  });

  assert.equal(res.ok, true);
  assert.equal(res.error, null);
  assert.ok(progressEvents.length >= 4);
  assert.equal(progressEvents[progressEvents.length - 1].frac, 1);

  const status = getLocalCascStatus();
  assert.equal(status.connected, true);
  assert.equal(status.product, 'wow');
  assert.equal(status.products.length, 2);
  assert.equal(status.buildVersion, '11.1.0.59442');
  assert.equal(status.fileCount, 2);
  assert.equal(status.folderName, 'World of Warcraft');
  assert.equal(status.indexing, false);

  // Verify FID presence & exact byte-range slice reads on data.001
  assert.equal(hasLocalCascFile(775971), true);
  assert.equal(hasLocalCascFile(900001), true);
  assert.equal(hasLocalCascFile(123456), false);

  const beforeSlices = sliceCalls.length;
  const adtBytes = await fetchLocalCascFile(775971);
  assert.deepEqual(adtBytes, retailAdtPayload);
  assert.equal(sliceCalls.length, beforeSlices + 1);
  assert.equal(sliceCalls[sliceCalls.length - 1].name, 'data.001');
  assert.ok(sliceCalls[sliceCalls.length - 1].start >= 128);

  const m2Bytes = await fetchLocalCascFile(900001);
  assert.deepEqual(m2Bytes, retailM2Payload);
  assert.equal(await fetchLocalCascFile(123456), null);

  // Switch product to Classic in the same WoW folder
  const switchRes = await switchLocalCascProduct('wow_classic');
  assert.equal(switchRes.ok, true);
  assert.equal(switchRes.status.product, 'wow_classic');
  assert.equal(switchRes.status.buildVersion, '4.4.2.59185');
  assert.equal(switchRes.status.fileCount, 1);

  const classicBytes = await fetchLocalCascFile(775971);
  assert.deepEqual(classicBytes, classicAdtPayload);
  assert.equal(await fetchLocalCascFile(900001), null);

  // Disconnect resets everything cleanly
  await disconnectLocalCasc();
  assert.equal(getLocalCascStatus().connected, false);
  assert.equal(await fetchLocalCascFile(775971), null);
});

test('a failed replacement folder leaves the current local CASC files available', async () => {
  const connected = createSyntheticWowInstall();
  const replacement = createSyntheticWowInstall();
  const config = await (await replacement.rootDirHandle.getDirectoryHandle('Data')).getDirectoryHandle('config');
  const firstLevel = await config.getDirectoryHandle('11');
  const secondLevel = await firstLevel.getDirectoryHandle('22');
  for await (const [name, handle] of secondLevel.entries()) {
    handle.getFile = () => makeMockFileHandle(name, 'build-uid = wow').getFile();
  }
  try {
    assert.equal((await connectLocalCascDirectory(connected.rootDirHandle, { useCache: false })).ok, true);
    const result = await connectLocalCascDirectory(replacement.rootDirHandle, { useCache: false });
    assert.equal(result.ok, false);
    assert.match(result.error, /missing encoding or root keys/i);
    assert.equal(result.status.connected, true);
    assert.equal(result.status.indexing, false);
    assert.deepEqual(await fetchLocalCascFile(775971), connected.retailAdtPayload);
  } finally {
    await disconnectLocalCasc();
  }
});

for (const disconnect of [false, true]) test(disconnect
  ? 'disconnect cancels a pending CASC switch and removes its saved folder'
  : 'abandoning a CASC switch preserves the original reader and saved product', async () => {
  const previous = globalThis.indexedDB;
  globalThis.indexedDB = createMockIndexedDB();
  const install = createSyntheticWowInstall();
  const config = await (await install.rootDirHandle.getDirectoryHandle('Data')).getDirectoryHandle('config');
  const firstLevel = await config.getDirectoryHandle('ff');
  const secondLevel = await firstLevel.getDirectoryHandle('ee');
  let started;
  const readStarted = new Promise(resolve => { started = resolve; });
  let release;
  const readAllowed = new Promise(resolve => { release = resolve; });
  for await (const [, handle] of secondLevel.entries()) {
    const getFile = handle.getFile;
    handle.getFile = async () => {
      started();
      await readAllowed;
      return getFile();
    };
  }
  try {
    assert.equal((await connectLocalCascDirectory(install.rootDirHandle, { persist: true, useCache: false })).ok, true);
    const controller = new AbortController();
    const pending = switchLocalCascProduct('wow_classic', { signal: controller.signal });
    await readStarted;
    assert.deepEqual(await fetchLocalCascFile(775971), install.retailAdtPayload);
    if (disconnect) await disconnectLocalCasc();
    else controller.abort();
    assert.equal(getLocalCascStatus().indexing, false);
    release();
    const result = await pending;
    assert.equal(result.cancelled, true);
    assert.equal(getLocalCascStatus().connected, !disconnect);
    assert.equal(getLocalCascStatus().product, disconnect ? null : 'wow');
    assert.equal(await hasSavedLocalCascHandle(), !disconnect);
    assert.deepEqual(await fetchLocalCascFile(775971), disconnect ? null : install.retailAdtPayload);
    if (!disconnect) {
      const restored = await reconnectSavedLocalCasc({ interactive: false });
      assert.equal(restored.status.product, 'wow');
    }
  } finally {
    release();
    await disconnectLocalCasc();
    globalThis.indexedDB = previous;
  }
});

test('supports selecting the Data subfolder directly and returns helpful error for wrong folder', async () => {
  await disconnectLocalCasc();
  const { dataOnlyHandle, retailAdtPayload } = createSyntheticWowInstall();

  const okRes = await connectLocalCascDirectory(dataOnlyHandle);
  assert.equal(okRes.ok, true);
  assert.deepEqual(await fetchLocalCascFile(775971), retailAdtPayload);

  await disconnectLocalCasc();

  // Wrong folder (e.g., user picked _retail_ instead of World of Warcraft)
  const wrongDir = makeMockDirHandle('_retail_', {
    WTF: {},
    Interface: {},
    'Wow.exe': new Uint8Array([0x4d, 0x5a]),
  });
  const badRes = await connectLocalCascDirectory(wrongDir);
  assert.equal(badRes.ok, false);
  assert.match(badRes.error, /World of Warcraft/i);
  assert.equal(getLocalCascStatus().connected, false);
});

test('isLocalCascSupported and pickAndConnectLocalCasc integrate with window.showDirectoryPicker', async () => {
  await disconnectLocalCasc();
  const prevWindow = globalThis.window;

  try {
    // Without window.showDirectoryPicker
    globalThis.window = {};
    assert.equal(isLocalCascSupported(), false);
    const unsupported = await pickAndConnectLocalCasc();
    assert.equal(unsupported.ok, false);
    assert.match(unsupported.error, /File System Access/i);

    // User cancels dialog (AbortError)
    globalThis.window = {
      async showDirectoryPicker() {
        const err = new Error('User cancelled');
        err.name = 'AbortError';
        throw err;
      },
    };
    assert.equal(isLocalCascSupported(), true);
    const cancelled = await pickAndConnectLocalCasc();
    assert.equal(cancelled.ok, false);
    assert.equal(cancelled.cancelled, true);
    assert.equal(cancelled.error, null);

    // User picks valid WoW folder
    const { rootDirHandle, retailM2Payload } = createSyntheticWowInstall();
    let finishPicker;
    globalThis.window.showDirectoryPicker = () => new Promise(resolve => { finishPicker = resolve; });
    const cancelPicker = new AbortController();
    const abandoned = pickAndConnectLocalCasc({ signal: cancelPicker.signal });
    cancelPicker.abort();
    finishPicker(rootDirHandle);
    assert.equal((await abandoned).cancelled, true);
    assert.equal(getLocalCascStatus().connected, false);
    assert.equal(getLocalCascStatus().indexing, false);

    globalThis.window = {
      async showDirectoryPicker(opts) {
        assert.equal(opts.mode, 'read');
        return rootDirHandle;
      },
    };
    const picked = await pickAndConnectLocalCasc();
    assert.equal(picked.ok, true);
    assert.deepEqual(await fetchLocalCascFile(900001), retailM2Payload);
  } finally {
    await disconnectLocalCasc();
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

function createMockIndexedDB() {
  const stores = new Map();
  return {
    open() {
      const req = {};
      const db = {
        objectStoreNames: {
          contains: (name) => stores.has(name),
        },
        createObjectStore(name, { keyPath }) {
          stores.set(name, { keyPath, map: new Map() });
        },
        transaction(storeName) {
          const tx = {};
          const store = stores.get(storeName);
          const finish = () => queueMicrotask(() => tx.oncomplete?.());
          return Object.assign(tx, {
            objectStore() {
              return {
                get(key) {
                  const getReq = {};
                  queueMicrotask(() => {
                    getReq.result = store.map.get(key);
                    getReq.onsuccess?.();
                    finish();
                  });
                  return getReq;
                },
                put(record) {
                  queueMicrotask(() => {
                    store.map.set(record[store.keyPath], record);
                    finish();
                  });
                },
                delete(key) {
                  queueMicrotask(() => {
                    store.map.delete(key);
                    finish();
                  });
                },
              };
            },
          });
        },
        close() {},
      };
      queueMicrotask(() => {
        req.result = db;
        req.onupgradeneeded?.();
        req.onsuccess?.();
      });
      return req;
    },
  };
}

test('IndexedDB handle persistence, reconnectSavedLocalCasc permissions, and compact root/encoding cache hit', async () => {
  const prevIDB = globalThis.indexedDB;
  const prevWindow = globalThis.window;

  try {
    globalThis.indexedDB = createMockIndexedDB();
    await disconnectLocalCasc();
    assert.equal(await hasSavedLocalCascHandle(), false);

    const sliceCalls = [];
    const { rootDirHandle, retailAdtPayload } = createSyntheticWowInstall(sliceCalls);
    let permState = 'prompt';
    rootDirHandle.queryPermission = async () => permState;
    rootDirHandle.requestPermission = async () => {
      permState = 'granted';
      return permState;
    };

    globalThis.window = {
      async showDirectoryPicker() {
        return rootDirHandle;
      },
    };

    const first = await pickAndConnectLocalCasc();
    assert.equal(first.ok, true);
    assert.equal(await hasSavedLocalCascHandle(), true);

    // First boot had to slice data.000 to read encoding + root
    const data000SlicesFirst = sliceCalls.filter((c) => c.name === 'data.000').length;
    assert.equal(data000SlicesFirst, 2);

    // Non-interactive reconnect when permission is still 'prompt' reports needsPermission
    permState = 'prompt';
    const nonInteractive = await reconnectSavedLocalCasc({ interactive: false });
    assert.equal(nonInteractive.ok, false);
    assert.equal(nonInteractive.needsPermission, true);

    // Interactive reconnect requests permission and boots from IndexedDB root/encoding cache
    // without touching data.000 again!
    sliceCalls.length = 0;
    const reconnected = await reconnectSavedLocalCasc({ interactive: true });
    assert.equal(reconnected.ok, true);
    assert.equal(reconnected.needsPermission, false);
    assert.equal(
      sliceCalls.filter((c) => c.name === 'data.000').length,
      0,
      'repeat boot should reuse cached encoding & root from IndexedDB without reading data.000',
    );
    assert.deepEqual(await fetchLocalCascFile(775971), retailAdtPayload);

    await disconnectLocalCasc();
    assert.equal(await hasSavedLocalCascHandle(), false);
  } finally {
    await disconnectLocalCasc();
    if (prevIDB === undefined) delete globalThis.indexedDB;
    else globalThis.indexedDB = prevIDB;
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

// ---------------------------------------------------------------------------
// 3. Real Blizzard Live Spec Coverage (10.1.7+ / 11.x / 12.x, Multi-Bucket .idx,
//    Legacy v5 .idx, Multi-EKey, Streaming Encoding, Locale Tags, Diagnostics)
// ---------------------------------------------------------------------------

function buildIdxV5(entries, { fileOffsetBits = 30 } = {}) {
  // Real Blizzard FILE_INDEX_HEADER_V1 (48 bytes) + contiguous 18-byte entries
  const entrySize = 9 + 5 + 4;
  const buf = new Uint8Array(48 + entries.length * entrySize);
  const view = new DataView(buf.buffer);
  view.setUint16(0, 5, true); // Revision = 5
  buf[2] = 0; // BucketIndex
  view.setBigUint64(16, 0x40000000n, true); // MaxFileOffset
  buf[24] = 4; // SpanSizeBytes
  buf[25] = 5; // SpanOffsetBytes
  buf[26] = 9; // KeyBytes
  buf[27] = fileOffsetBits; // SegmentBits
  view.setUint32(28, entries.length, true); // EKeyCount1
  view.setUint32(32, 0, true); // EKeyCount2

  let pos = 48;
  for (const e of entries) {
    buf.set(hexToBytes(e.ekeyHex.slice(0, 18)), pos);
    const packed = (BigInt(e.archiveIndex) << BigInt(fileOffsetBits)) | BigInt(e.offset);
    for (let b = 4; b >= 0; b--) {
      buf[pos + 9 + (4 - b)] = Number((packed >> BigInt(b * 8)) & 0xffn);
    }
    view.setUint32(pos + 14, e.size, true);
    pos += entrySize;
  }
  return buf;
}

function buildIdxV7Journaled(entries, { fileOffsetBits = 30 } = {}) {
  // Uncompacted v7 .idx: empty main block at 0x20, 512-byte journal pages starting at 0x1000
  const buf = new Uint8Array(0x1200);
  const view = new DataView(buf.buffer);
  view.setUint32(0, 16, true);
  view.setUint16(8, 7, true);
  buf[12] = 4;
  buf[13] = 5;
  buf[14] = 9;
  buf[15] = fileOffsetBits;
  view.setBigUint64(16, 0x40000000n, true);
  // Offset 32: entriesSize = 0 (uncompacted)

  let pos = 0x1000;
  for (const e of entries) {
    view.setUint32(pos, 0x80001234, true); // MSB 0x80000000 guard hash
    buf.set(hexToBytes(e.ekeyHex.slice(0, 18)), pos + 4);
    const packed = (BigInt(e.archiveIndex) << BigInt(fileOffsetBits)) | BigInt(e.offset);
    for (let b = 4; b >= 0; b--) {
      buf[pos + 4 + 9 + (4 - b)] = Number((packed >> BigInt(b * 8)) & 0xffn);
    }
    view.setUint32(pos + 4 + 14, e.size, true);
    pos += 4 + 20; // 4B hash + 4-byte-aligned 18B entry (20B)
  }
  return buf;
}

function buildRootMFSTv0(blocks) {
  // WoW 8.2 - 10.1.5: 12-byte TSFM header + 12-byte block headers (numRecords, contentFlags, localeFlags)
  const totalFiles = blocks.reduce((acc, b) => acc + b.records.length, 0);
  const namedFiles = blocks.reduce(
    (acc, b) => acc + ((b.contentFlags & 0x10000000) === 0 ? b.records.length : 0),
    0,
  );
  const header = new Uint8Array(12);
  const hView = new DataView(header.buffer);
  header.set([0x54, 0x53, 0x46, 0x4d], 0); // 'TSFM'
  hView.setUint32(4, totalFiles, true);
  hView.setUint32(8, namedFiles, true);

  const parts = [header];
  for (const block of blocks) {
    const numRecords = block.records.length;
    const hasHashes = (block.contentFlags & 0x10000000) === 0;
    const bh = new Uint8Array(12);
    const bhView = new DataView(bh.buffer);
    bhView.setUint32(0, numRecords, true);
    bhView.setUint32(4, block.contentFlags >>> 0, true);
    bhView.setUint32(8, block.localeFlags >>> 0, true);

    const deltas = new Uint8Array(numRecords * 4);
    const dView = new DataView(deltas.buffer);
    const ckeys = new Uint8Array(numRecords * 16);
    let prevFid = -1;
    for (let i = 0; i < numRecords; i++) {
      const rec = block.records[i];
      dView.setInt32(i * 4, i === 0 ? rec.fid : rec.fid - prevFid - 1, true);
      prevFid = rec.fid;
      ckeys.set(hexToBytes(rec.cKeyHex), i * 16);
    }
    parts.push(bh, deltas, ckeys);
    if (hasHashes) parts.push(new Uint8Array(numRecords * 8));
  }
  return concatBytes(parts);
}

function buildRootMFSTv1(blocks) {
  // WoW 10.1.7: 24-byte TSFM header (headerSize=24, version=1) + 12-byte block headers
  const totalFiles = blocks.reduce((acc, b) => acc + b.records.length, 0);
  const namedFiles = blocks.reduce(
    (acc, b) => acc + ((b.contentFlags & 0x10000000) === 0 ? b.records.length : 0),
    0,
  );
  const header = new Uint8Array(24);
  const hView = new DataView(header.buffer);
  header.set([0x54, 0x53, 0x46, 0x4d], 0);
  hView.setUint32(4, 24, true); // headerSize
  hView.setUint32(8, 1, true); // version 1
  hView.setUint32(12, totalFiles, true);
  hView.setUint32(16, namedFiles, true);
  hView.setUint32(20, 0, true); // padding

  const parts = [header];
  for (const block of blocks) {
    const numRecords = block.records.length;
    const hasHashes = (block.contentFlags & 0x10000000) === 0;
    const bh = new Uint8Array(12);
    const bhView = new DataView(bh.buffer);
    bhView.setUint32(0, numRecords, true);
    bhView.setUint32(4, block.contentFlags >>> 0, true);
    bhView.setUint32(8, block.localeFlags >>> 0, true);

    const deltas = new Uint8Array(numRecords * 4);
    const dView = new DataView(deltas.buffer);
    const ckeys = new Uint8Array(numRecords * 16);
    let prevFid = -1;
    for (let i = 0; i < numRecords; i++) {
      const rec = block.records[i];
      dView.setInt32(i * 4, i === 0 ? rec.fid : rec.fid - prevFid - 1, true);
      prevFid = rec.fid;
      ckeys.set(hexToBytes(rec.cKeyHex), i * 16);
    }
    parts.push(bh, deltas, ckeys);
    if (hasHashes) parts.push(new Uint8Array(numRecords * 8));
  }
  return concatBytes(parts);
}

test('parseBuildInfo handles real Blizzard 15-column .build.info with BOM, Tags, wowxptr, and missing Product column', () => {
  const realSample =
    '\uFEFF' +
    [
      'Branch!STRING:0|Active!DEC:1|Build Key!HEX:16|CDN Key!HEX:16|Install Key!HEX:16|IM Size!DEC:4|CDN Path!STRING:0|CDN Hosts!STRING:0|CDN Servers!STRING:0|Tags!STRING:0|Armadillo!STRING:0|Last Activated!STRING:0|Version!STRING:0|KeyRing!HEX:16|Product!STRING:0',
      'us|1|b4ffa2b837987b0fd448e0fcf2c1174b|4fd519f688cc64c35a189bcf4f52eb1c|47872048bd6a4c29647a8340e40becf2||tpr/wow|level3.blizzard.com|https://level3.ssl.blizzard.com/|Windows x86_64 US? enUS speech?:Windows x86_64 US? enUS text?|||12.1.7.71319|3ca57fe7319a297346440e4d2a03a0cd|wow',
      'eu|1|47418fd41c2effcc01b3bfca585571c4|4fd519f688cc64c35a189bcf4f52eb1c|11112222333344445555666677778888||tpr/wow|level3.blizzard.com|https://level3.ssl.blizzard.com/|OSX arm64 EU? deDE speech?:OSX arm64 EU? deDE text?|||5.5.4.71317||wow_classic',
      'us|1|f2bf66950c0915c656746ace89f91bd6|4fd519f688cc64c35a189bcf4f52eb1c|aaaa2222333344445555666677778888||tpr/wow|level3.blizzard.com|https://level3.ssl.blizzard.com/|Windows x86_64 US? enUS text?|||12.1.7.71238||wowxptr',
    ].join('\r\n');

  const products = parseBuildInfo(realSample);
  assert.equal(products.length, 3);
  const retail = products.find((p) => p.product === 'wow');
  assert.equal(retail.version, '12.1.7.71319');
  assert.equal(retail.buildKey, 'b4ffa2b837987b0fd448e0fcf2c1174b');
  assert.match(retail.tags, /enUS/);

  const xptr = products.find((p) => p.product === 'wowxptr');
  assert.equal(xptr.label, 'PTR 2');

  // Legacy single-flavor .build.info without a Product column should default to 'wow', NOT Branch ('us')
  const noProductCol = [
    'Branch!STRING:0|Active!DEC:1|Build Key!HEX:16|CDN Key!HEX:16|Version!STRING:0',
    'us|1|b4ffa2b837987b0fd448e0fcf2c1174b|4fd519f688cc64c35a189bcf4f52eb1c|8.3.7.35662',
  ].join('\n');
  const legacyProducts = parseBuildInfo(noProductCol);
  assert.equal(legacyProducts.length, 1);
  assert.equal(legacyProducts[0].product, 'wow');
});

test('parseIdxFile supports legacy v5 (48B header), journaled v7 (0x1000 pages), and high archive indices', () => {
  const v5 = buildIdxV5([
    { ekeyHex: '123456789abcdef01200000000000000', archiveIndex: 312, offset: 0x3fffff00, size: 4096 },
  ]);
  const mapV5 = parseIdxFile(v5);
  assert.equal(mapV5.size, 1);
  assert.deepEqual(mapV5.get('123456789abcdef012'), {
    archiveIndex: 312,
    offset: 0x3fffff00,
    size: 4096,
  });

  const journaled = buildIdxV7Journaled([
    { ekeyHex: 'fedcba9876543210fe00000000000000', archiveIndex: 999, offset: 8192, size: 1234 },
  ]);
  const mapJ = parseIdxFile(journaled);
  assert.equal(mapJ.size, 1);
  assert.deepEqual(mapJ.get('fedcba9876543210fe'), {
    archiveIndex: 999,
    offset: 8192,
    size: 1234,
  });
});

test('parseRootFile decodes MFST v0 (12B), v1 (24B + 12B blocks), v2 (24B + 17B blocks with cf1/cf2/cf3), and custom locale', () => {
  const ck1 = '11111111111111111111111111111111';
  const ck2 = '22222222222222222222222222222222';
  const ck3 = '33333333333333333333333333333333';

  // v0 (WoW 8.2 - 10.1.5)
  const v0 = buildRootMFSTv0([
    { localeFlags: 0xffffffff, contentFlags: 0x10000000, records: [{ fid: 10, cKeyHex: ck1 }, { fid: 25, cKeyHex: ck2 }] },
  ]);
  const parsedV0 = parseRootFile(v0);
  assert.equal(parsedV0.version, 0);
  assert.equal(parsedV0.fileCount, 2);
  assert.equal(parsedV0.findCKey(10), ck1);
  assert.equal(parsedV0.findCKey(25), ck2);

  // v1 (WoW 10.1.7)
  const v1 = buildRootMFSTv1([
    { localeFlags: 0x02, contentFlags: 0, records: [{ fid: 500, cKeyHex: ck1 }] },
    { localeFlags: 0xffffffff, contentFlags: 0x10000000, records: [{ fid: 501, cKeyHex: ck3 }] },
  ]);
  const parsedV1 = parseRootFile(v1);
  assert.equal(parsedV1.version, 1);
  assert.equal(parsedV1.blocksParsed, 2);
  assert.equal(parsedV1.findCKey(500), ck1);
  assert.equal(parsedV1.findCKey(501), ck3);

  // v2 (WoW 11.x/12.x Midnight) with exact real Blizzard cf1=0x80, cf2=0x12000000, cf3=0x04 split & deDE preference
  const v2 = buildRootMFSTv2([
    { localeFlags: 0x02, contentFlags: 0x10000000 | (0x04 << 17), records: [{ fid: 900, cKeyHex: ck1 }] },
    { localeFlags: 0x20, contentFlags: 0x10000000 | (0x04 << 17), records: [{ fid: 900, cKeyHex: ck2 }] },
  ]);
  assert.equal(parseRootFile(v2).findCKey(900), ck1); // default enUS
  assert.equal(parseRootFile(v2, { localeFlags: 0x20 }).findCKey(900), ck2); // deDE preference
});

test('multi-bucket .idx hex version selection, multi-EKey fallback, large streaming encoding, and status diagnostics', async () => {
  await disconnectLocalCasc();

  const buildKey = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
  const encEKey = 'aa110000000000000000000000000001';
  const rootCKey = 'bb220000000000000000000000000002';
  const rootEKey = 'bb221111000000000000000000000002';
  const assetCKey = 'cc330000000000000000000000000003';
  const missingFirstEKey = 'cc330000000000000000000000000000'; // NOT in local .idx
  const presentSecondEKey = 'cc332222000000000000000000000003'; // Present in bucket 0f -> data.127!
  const assetPayload = new TextEncoder().encode('MIDNIGHT_SILVERMOON_ADT_MULTI_EKEY_OK');

  // Build a > 4 MB multi-chunk encoding table (with large ESpec chunk + trailing EKey chunk)
  // to exercise chunk-selective streaming reader (`readAndParseEncodingFromLocalCasc`)
  const bigESpec = new Uint8Array(2 * 1024 * 1024);
  bigESpec.fill(0x7a); // 'z'
  const cKeyPageSizeKb = 4;
  const cKeyPageSize = cKeyPageSizeKb * 1024;
  const enHeader = new Uint8Array(22);
  const enView = new DataView(enHeader.buffer);
  enHeader[0] = 0x45;
  enHeader[1] = 0x4e;
  enHeader[2] = 1;
  enHeader[3] = 16;
  enHeader[4] = 16;
  enView.setUint16(5, cKeyPageSizeKb, false);
  enView.setUint16(7, cKeyPageSizeKb, false);
  enView.setUint32(9, 1, false); // 1 CKey page
  enView.setUint32(13, 1, false); // 1 dummy EKey page
  enView.setUint32(18, bigESpec.length, false);

  const cKeyIndex = new Uint8Array(32);
  cKeyIndex.set(hexToBytes(rootCKey), 0);

  const cKeyPage = new Uint8Array(cKeyPageSize);
  let p = 0;
  // Entry 1: rootCKey -> [rootEKey]
  cKeyPage[p] = 1;
  cKeyPage.set(hexToBytes(rootCKey), p + 6);
  cKeyPage.set(hexToBytes(rootEKey), p + 22);
  p += 22 + 16;
  // Entry 2: assetCKey -> [missingFirstEKey, presentSecondEKey] (keyCount = 2!)
  cKeyPage[p] = 2;
  cKeyPage.set(hexToBytes(assetCKey), p + 6);
  cKeyPage.set(hexToBytes(missingFirstEKey), p + 22);
  cKeyPage.set(hexToBytes(presentSecondEKey), p + 38);

  const dummyUnusedEKeyTail = new Uint8Array(2.5 * 1024 * 1024);
  const encBlte = buildBLTEChunked([
    { mode: 'N', payload: enHeader, decompSize: enHeader.length },
    { mode: 'N', payload: bigESpec, decompSize: bigESpec.length },
    { mode: 'N', payload: cKeyIndex, decompSize: cKeyIndex.length },
    { mode: 'N', payload: cKeyPage, decompSize: cKeyPage.length },
    { mode: 'N', payload: dummyUnusedEKeyTail, decompSize: dummyUnusedEKeyTail.length },
  ]);

  const rootRaw = buildRootMFSTv2([
    {
      localeFlags: 0xffffffff,
      contentFlags: 0x10000000,
      records: [{ fid: 424242, cKeyHex: assetCKey }],
    },
  ]);

  const encBlock = wrapLocalCascBlock(encEKey, encBlte);
  const rootBlock = wrapLocalCascBlock(rootEKey, buildBLTESingle('Z', new Uint8Array(zlib.deflateSync(rootRaw))));
  const assetBlock = wrapLocalCascBlock(presentSecondEKey, buildBLTESingle('N', assetPayload));

  const data000 = concatBytes([new Uint8Array(32), encBlock, rootBlock]);
  const data127 = concatBytes([new Uint8Array(256), assetBlock]);

  // Bucket 00: 0000000001.idx (old bogus) vs 000000000a.idx (highest hex gen!)
  const bucket00Old = buildIdxV7([{ ekeyHex: encEKey, archiveIndex: 99, offset: 0, size: 50 }]);
  const bucket00New = buildIdxV7([
    { ekeyHex: encEKey, archiveIndex: 0, offset: 32, size: encBlock.length },
    { ekeyHex: rootEKey, archiveIndex: 0, offset: 32 + encBlock.length, size: rootBlock.length },
  ]);
  // Bucket 0f: 0f00000009.idx (old bogus) vs 0f00000010.idx (highest hex gen!)
  const bucket0fOld = buildIdxV7([{ ekeyHex: presentSecondEKey, archiveIndex: 88, offset: 0, size: 50 }]);
  const bucket0fNew = buildIdxV7([
    { ekeyHex: presentSecondEKey, archiveIndex: 127, offset: 256, size: assetBlock.length },
  ]);

  const sliceCalls = [];
  const rootDir = makeMockDirHandle(
    'World of Warcraft',
    {
      '.build.info': [
        'Branch!STRING:0|Active!DEC:1|Build Key!HEX:16|CDN Key!HEX:16|Tags!STRING:0|Version!STRING:0|Product!STRING:0',
        `us|1|${buildKey}|00000000000000000000000000000000|Windows x86_64 US? enUS text?|12.1.7.71319|wow`,
      ].join('\n'),
      Data: {
        config: {
          a1: {
            b2: {
              [buildKey]: [
                `root = ${rootCKey}`,
                `encoding = 00000000000000000000000000000000 ${encEKey}`,
                'build-uid = wow',
                'build-name = WOW-71319patch12.1.7_Retail',
              ].join('\n'),
            },
          },
        },
        data: {
          '0000000001.idx': bucket00Old,
          '000000000a.idx': bucket00New,
          '0f00000009.idx': bucket0fOld,
          '0f00000010.idx': bucket0fNew,
          'data.000': data000,
          'data.127': data127,
        },
      },
    },
    sliceCalls,
  );

  const res = await connectLocalCascDirectory(rootDir, { useCache: false });
  assert.equal(res.ok, true, res.error || 'connect failed');
  assert.equal(res.status.product, 'wow');
  assert.equal(res.status.productLabel, 'Retail');
  assert.equal(res.status.version, '12.1.7.71319');
  assert.equal(res.status.buildVersion, '12.1.7.71319');
  assert.equal(res.status.fileCount, 1);
  assert.equal(res.status.idxCount, 2, 'should only load highest version per bucket (00 and 0f)');
  assert.equal(res.status.idxEntryCount, 3);
  assert.equal(res.status.archiveCount, 2);
  assert.equal(res.status.rootVersion, 2);

  // Verify streaming encoding skipped both the 2 MB ESpec chunk and the 2.5 MB EKey tail!
  const encBytesSliced = sliceCalls
    .filter((c) => c.name === 'data.000' && c.start < 32 + encBlock.length)
    .reduce((acc, c) => acc + (c.end - c.start), 0);
  assert.ok(
    encBytesSliced < 64 * 1024,
    `expected chunk-selective encoding read (<64KB), got ${encBytesSliced} bytes`,
  );

  // Verify multi-EKey fallback (keyCount=2) skips missing first EKey and reads second EKey from data.127!
  const decodedAsset = await fetchLocalCascFile(424242);
  assert.deepEqual(decodedAsset, assetPayload);

  await disconnectLocalCasc();
});

test('stripLocalCascHeader honors 30-byte header encodedSize when trailing slack bytes exist', () => {
  const payload = new TextEncoder().encode('EXACT_SINGLE_CHUNK');
  const blte = buildBLTESingle('N', payload);
  const wrapped = wrapLocalCascBlock('0102030405060708090a0b0c0d0e0f10', blte);
  const withSlack = concatBytes([wrapped, new Uint8Array([0xde, 0xad, 0xbe, 0xef])]);
  const stripped = stripLocalCascHeader(withSlack);
  assert.deepEqual(stripped, blte);
});


