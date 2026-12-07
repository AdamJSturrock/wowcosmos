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

