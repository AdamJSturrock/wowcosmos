import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CASC_API_RE, handleCascProxyRequest } from '../server/casc-proxy.js';
import {
  MAP_HALF,
  TILE_SIZE,
  buildTileAlphaSplatRGBA,
  decodeBLP2,
  parseADTObj0,
  parseADTRoot,
  parseADTTex0,
  parseWDT,
  parseWMORoot,
  sampleTileHeight,
  tileToWorld,
  worldToTile,
} from '../src/streetview-casc-parser.js';
import {
  ATMOSPHERE_PRESETS,
  CASC_WORLD_REGIONS,
  cascWorldToContinentUv,
  decodeStreetView3DParam,
  encodeStreetView3DParam,
  inferAtmosphereForPoint,
  resolveGlobeUvToCascWorld,
  resolveNodeCascMeta,
} from '../src/streetview-world-coords.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function makeIffChunk(tag, payloadBytes) {
  const out = new Uint8Array(8 + payloadBytes.length);
  // Blizzard reversed 4CC
  out[0] = tag.charCodeAt(3);
  out[1] = tag.charCodeAt(2);
  out[2] = tag.charCodeAt(1);
  out[3] = tag.charCodeAt(0);
  new DataView(out.buffer).setUint32(4, payloadBytes.length, true);
  out.set(payloadBytes, 8);
  return out;
}

function concatBytes(parts) {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

test('server/casc-proxy.js validates FileDataID, handles CORS/HEAD, caches locally, and proxies upstream', async () => {
  assert.ok(CASC_API_RE.test('/api/casc/775971'));
  assert.ok(!CASC_API_RE.test('/api/casc/abc'));
  assert.ok(!CASC_API_RE.test('/api/casc/123456789'));

  const optRes = await handleCascProxyRequest(new Request('https://wowcosmos.com/api/casc/775971', { method: 'OPTIONS' }));
  assert.equal(optRes.status, 204);
  assert.equal(optRes.headers.get('Access-Control-Allow-Origin'), '*');

  const badMethod = await handleCascProxyRequest(new Request('https://wowcosmos.com/api/casc/775971', { method: 'POST' }));
  assert.equal(badMethod.status, 405);

  const store = new Map();
  let upstreamCalls = 0;
  const mockFetch = async () => {
    upstreamCalls++;
    return new Response(new Uint8Array([0x42, 0x4c, 0x50, 0x32, 1, 2, 3, 4]), { status: 200 });
  };
  const localCache = {
    get: fid => store.get(fid) || null,
    set: (fid, bytes) => { store.set(fid, bytes); },
  };

  // First call hits upstream and populates cache
  const res1 = await handleCascProxyRequest(new Request('https://wowcosmos.com/api/casc/775971'), {
    fetchImpl: mockFetch,
    localCache,
  });
  assert.equal(res1.status, 200);
  assert.equal(res1.headers.get('X-CASC-Source'), 'wago-casc');
  assert.equal((await res1.arrayBuffer()).byteLength, 8);
  assert.equal(upstreamCalls, 1);

  // Second call hits local cache with zero upstream traffic
  const res2 = await handleCascProxyRequest(new Request('https://wowcosmos.com/api/casc/775971', { method: 'HEAD' }), {
    fetchImpl: mockFetch,
    localCache,
  });
  assert.equal(res2.status, 200);
  assert.equal(res2.headers.get('X-CASC-Source'), 'local-cache');
  assert.equal((await res2.arrayBuffer()).byteLength, 0);
  assert.equal(upstreamCalls, 1);

  // Upstream 404 propagates cleanly
  const res404 = await handleCascProxyRequest(new Request('https://wowcosmos.com/api/casc/999999'), {
    fetchImpl: async () => new Response('Not found', { status: 404 }),
  });
  assert.equal(res404.status, 404);
});

test('src/streetview-casc-parser.js round-trips coordinates and parses WDT, ADT root/tex0/obj0, and BLP2', () => {
  // World <-> tile math
  const sw = worldToTile(-9045, 442);
  assert.equal(sw.tx, 31);
  assert.equal(sw.ty, 48);
  const corner = tileToWorld(sw.tx, sw.ty);
  assert.ok(Math.abs((corner.worldX - sw.fy * TILE_SIZE) - (-9045)) < 1e-4);
  assert.ok(Math.abs((corner.worldY - sw.fx * TILE_SIZE) - 442) < 1e-4);

  // Synthetic WDT with MPHD bigAlpha + MAID tile (31, 48)
  const mver = new Uint8Array(4);
  new DataView(mver.buffer).setUint32(0, 18, true);
  const mphd = new Uint8Array(32);
  new DataView(mphd.buffer).setUint32(0, 0x84, true);
  const maid = new Uint8Array(64 * 64 * 32);
  const maidDv = new DataView(maid.buffer);
  const slot = (48 * 64 + 31) * 32;
  maidDv.setUint32(slot, 100001, true);     // rootADT
  maidDv.setUint32(slot + 4, 100002, true); // obj0ADT
  maidDv.setUint32(slot + 12, 100003, true); // tex0ADT
  const wdt = parseWDT(concatBytes([makeIffChunk('MVER', mver), makeIffChunk('MPHD', mphd), makeIffChunk('MAID', maid)]));
  assert.equal(wdt.hasBigAlpha, true);
  assert.equal(wdt.hasMaid, true);
  assert.equal(wdt.tiles.get('31_48')?.rootADT, 100001);
  assert.equal(wdt.tiles.get('31_48')?.tex0ADT, 100003);

  // Synthetic ADT root with chunk (0, 0) height = 42.5 + MCCV
  const mcnkHeader = new Uint8Array(128);
  new DataView(mcnkHeader.buffer).setFloat32(112, 40.0, true); // posZ = 40
  const mcvt = new Uint8Array(145 * 4);
  const mcvtDv = new DataView(mcvt.buffer);
  for (let i = 0; i < 145; i++) mcvtDv.setFloat32(i * 4, 2.5, true);
  const mccv = new Uint8Array(145 * 4).fill(140);
  const mcnkPayload = concatBytes([mcnkHeader, makeIffChunk('MCVT', mcvt), makeIffChunk('MCCV', mccv)]);
  const adtRoot = parseADTRoot(concatBytes([makeIffChunk('MVER', mver), makeIffChunk('MCNK', mcnkPayload)]));
  assert.equal(adtRoot.validChunks, 1);
  assert.ok(Math.abs(sampleTileHeight(adtRoot, 0.01, 0.01) - 42.5) < 1e-4);

  // Synthetic _tex0.adt with MDID + 2 MCLY layers + 8-bit MCAL alpha splat
  const mdid = new Uint8Array(8);
  new DataView(mdid.buffer).setUint32(0, 5001, true);
  new DataView(mdid.buffer).setUint32(4, 5002, true);
  const mcly = new Uint8Array(32);
  const mclyDv = new DataView(mcly.buffer);
  mclyDv.setUint32(0, 0, true);
  mclyDv.setUint32(16, 1, true);
  mclyDv.setUint32(20, 0x100, true); // useAlpha
  mclyDv.setUint32(24, 0, true);     // offsetInMCAL
  const mcal = new Uint8Array(4096).fill(180);
  const tex0 = parseADTTex0(concatBytes([
    makeIffChunk('MDID', mdid),
    makeIffChunk('MCNK', concatBytes([makeIffChunk('MCLY', mcly), makeIffChunk('MCAL', mcal)])),
  ]), { hasBigAlpha: true });
  assert.equal(tex0.chunks[0].layers.length, 2);
  assert.equal(tex0.chunks[0].layers[1].diffuseFid, 5002);
  const splat = buildTileAlphaSplatRGBA(tex0);
  assert.equal(splat.width, 1024);
  assert.equal(splat.rgba[0], 180);
  assert.equal(splat.rgba[3], 255);

  // Synthetic _obj0.adt with 1 MODF WMO placement
  const modf = new Uint8Array(64);
  const modfDv = new DataView(modf.buffer);
  modfDv.setUint32(0, 777777, true);
  modfDv.setUint32(4, 42, true);
  modfDv.setFloat32(8, MAP_HALF - 442, true);
  modfDv.setFloat32(12, 85, true);
  modfDv.setFloat32(16, MAP_HALF - (-9045), true);
  modfDv.setUint16(56, 0x8, true); // isFileDataId
  modfDv.setUint16(62, 1024, true); // scale 1.0
  const obj0 = parseADTObj0(makeIffChunk('MODF', modf));
  assert.equal(obj0.wmos.length, 1);
  assert.equal(obj0.wmos[0].fileDataId, 777777);
  assert.ok(Math.abs(obj0.wmos[0].worldX - (-9045)) < 1e-2);
  assert.ok(Math.abs(obj0.wmos[0].worldY - 442) < 1e-2);

  // Synthetic uncompressed BGRA BLP2 (2x2)
  const blp = new Uint8Array(148 + 16);
  blp[0] = 0x42; blp[1] = 0x4c; blp[2] = 0x50; blp[3] = 0x32; // 'BLP2'
  const blpDv = new DataView(blp.buffer);
  blpDv.setUint32(4, 1, true);   // type = 1
  blp[8] = 3;                    // uncompressed BGRA
  blp[9] = 8;
  blpDv.setUint32(12, 2, true);  // width
  blpDv.setUint32(16, 2, true);  // height
  blpDv.setUint32(20, 148, true); // mip0Off
  blpDv.setUint32(84, 16, true);  // mip0Size
  // Pixel 0: BGRA = (10, 20, 30, 255) -> RGBA = (30, 20, 10, 255)
  blp[148] = 10; blp[149] = 20; blp[150] = 30; blp[151] = 255;
  const decoded = decodeBLP2(blp);
  assert.equal(decoded.width, 2);
  assert.equal(decoded.height, 2);
  assert.deepEqual([...decoded.rgba.slice(0, 4)], [30, 20, 10, 255]);
});

test('src/streetview-world-coords.js maps all 30 CASC continents, atmospheres, and arbitrary globe drops', () => {
  assert.ok(Object.keys(CASC_WORLD_REGIONS).length >= 30);
  for (const reg of Object.values(CASC_WORLD_REGIONS)) {
    assert.ok(reg.wdtFid > 0, `${reg.regionId} must have wdtFid`);
    assert.ok(ATMOSPHERE_PRESETS[reg.atmosphere], `${reg.regionId} must reference a valid atmosphere preset`);
  }

  // Stormwind Gates round-trip into [0..1, 0..1]
  const [cu, cv] = cascWorldToContinentUv('eastern-kingdoms', -9045, 442);
  assert.ok(cu > 0.2 && cu < 0.5, `Expected Stormwind cu in (0.2, 0.5), got ${cu}`);
  assert.ok(cv > 0.7 && cv < 0.85, `Expected Stormwind cv in (0.7, 0.85), got ${cv}`);

  // Arbitrary globe drop on Eastern Kingdoms resolves cleanly
  const drop = resolveGlobeUvToCascWorld(
    [0.88, 0.62],
    [
      { regionId: 'eastern-kingdoms', rect: [0.797, 0.302, 0.163, 0.486] },
      { regionId: 'quelthalas', rect: [0.862, 0.303, 0.081, 0.164] },
    ],
    'azeroth',
  );
  assert.ok(drop, 'Should resolve drop inside Eastern Kingdoms');
  assert.equal(drop.regionId, 'eastern-kingdoms');
  assert.equal(drop.wdtFid, 775971);
  assert.ok(Number.isFinite(drop.worldX) && Number.isFinite(drop.worldY));

  assert.equal(inferAtmosphereForPoint('eastern-kingdoms', -5025, -810), 'dunmorogh');
  assert.equal(inferAtmosphereForPoint('eastern-kingdoms', 8000, -7000), 'eversong');
  assert.equal(inferAtmosphereForPoint('northrend', 6500, 2000), 'icecrown');

  const meta = resolveNodeCascMeta({ id: 'ek-stormwind-gates', regionId: 'eastern-kingdoms', worldPos: [-9045, 442, 99], defaultYawDeg: 325 });
  assert.equal(meta.wdtFid, 775971);
  assert.equal(meta.headingDeg, 325);
});

test('Live 3D Street View is wired across Worker, dev server, Globe, Pegman, Viewer, and WoWGuesser', async () => {
  const [workerSrc, serveSrc, globeSrc, pegmanSrc, viewerSrc, guesserSrc, bakerSrc] = await Promise.all([
    fs.readFile(path.join(ROOT, 'server/worker.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'serve.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src/globe.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src/streetview-pegman.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src/streetview-viewer.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src/wowguesser.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'scripts/bake-streetview-panos.mjs'), 'utf8'),
  ]);

  assert.ok(workerSrc.includes('handleCascProxyRequest'), 'worker.js should serve /api/casc/:fid');
  assert.ok(serveSrc.includes('handleCascProxyRequest'), 'serve.js should serve /api/casc/:fid');
  assert.ok(globeSrc.includes('resolveCascDropAtScreen') && globeSrc.includes('getStreetViewLandShapes'), 'globe.js should expose resolveCascDropAtScreen and getStreetViewLandShapes');
  assert.ok(pegmanSrc.includes('resolveAnywhereDrop') && pegmanSrc.includes('getLandShapes'), 'streetview-pegman.js should support anywhere drops and blue land coverage');
  assert.ok(viewerSrc.includes("import('./streetview-3d-world.js')"), 'streetview-viewer.js should lazy-load Live 3D engine');
  assert.ok(viewerSrc.includes('data-sv-mode="live3d"') && viewerSrc.includes('data-sv-nav="fly"'), 'Viewer should expose Live 3D/Pano and Walk/Fly controls');
  assert.ok(viewerSrc.includes('encodeStreetView3DParam') && viewerSrc.includes('Copy Link'), 'Viewer should copy exact spot + camera angle URL');
  assert.ok(guesserSrc.includes("import('./streetview-3d-world.js')") && guesserSrc.includes('allowMovement: false'), 'WoWGuesser should use stationary Live 3D for unbaked nodes');
  assert.ok(bakerSrc.includes('outWidth = 4096') && bakerSrc.includes('texRes = job.isCenter ? 2048 : 512'), 'Panorama baker should support 4K + 2048px center ground splat');

  const [cssSrc, coverageSrc] = await Promise.all([
    fs.readFile(path.join(ROOT, 'src/streetview-viewer.css'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src/streetview-coverage.js'), 'utf8'),
  ]);
  assert.ok(cssSrc.includes('body.sv-pegman-carrying .map-target:hover .hit'), 'CSS should suppress yellow zone hover highlight during Pegman drag');
  assert.ok(coverageSrc.includes('clipProjectedRingFrontHemisphere') && coverageSrc.includes('appendLimbArc'), 'Coverage layer should highlight explorable continents in blue with curved sphere limb clipping');
});

test('parseWMORoot resolves modern Retail shader 22/23 primary diffuse from tex2 and URL codec round-trips exact spot & camera angle', () => {
  // Synthetic WMO root with shader 0 (classic tex1) and shader 23 (Dragonflight/TWW/Midnight tex2 diffuse)
  const mohd = new Uint8Array(64);
  new DataView(mohd.buffer).setUint32(0, 2, true);
  const momt = new Uint8Array(128);
  const dv = new DataView(momt.buffer);
  // Material 0: classic shader 0, tex1=1001, tex2=1002
  dv.setUint32(4, 0, true);
  dv.setUint32(12, 1001, true);
  dv.setUint32(24, 1002, true);
  // Material 1: modern shader 23, tex1=312518 (env), tex2=5150113 (diffuse), tex3=4919273 (blend)
  dv.setUint32(64 + 4, 23, true);
  dv.setUint32(64 + 12, 312518, true);
  dv.setUint32(64 + 24, 5150113, true);
  dv.setUint32(64 + 36, 4919273, true);

  const wmo = parseWMORoot(concatBytes([makeIffChunk('MOHD', mohd), makeIffChunk('MOMT', momt)]));
  assert.equal(wmo.materials.length, 2);
  assert.equal(wmo.materials[0].diffuseTexFid, 1001);
  assert.equal(wmo.materials[1].diffuseTexFid, 5150113);
  assert.equal(wmo.materials[1].tex3, 4919273);

  // Exact spot + camera angle URL round-trip
  const encoded = encodeStreetView3DParam({
    regionId: 'eastern-kingdoms',
    worldX: -9462.4,
    worldY: 46.2,
    yawDeg: 115.5,
    pitchDeg: -22.3,
    worldZ: 89.3,
    fov: 64,
    navMode: 'fly',
  });
  assert.equal(encoded, 'eastern-kingdoms,-9462.4,46.2,115.5,-22.3,89.3,64,fly');
  const decoded = decodeStreetView3DParam(encoded);
  assert.ok(decoded);
  assert.equal(decoded.regionId, 'eastern-kingdoms');
  assert.equal(decoded.worldX, -9462.4);
  assert.equal(decoded.worldY, 46.2);
  assert.equal(decoded.yawDeg, 115.5);
  assert.equal(decoded.pitchDeg, -22.3);
  assert.equal(decoded.worldZ, 89.3);
  assert.equal(decoded.fov, 64);
  assert.equal(decoded.navMode, 'fly');

  // Backward-compatible 4-part legacy ?sv3d= link
  const legacy = decodeStreetView3DParam('kalimdor,1372,-4374,355');
  assert.ok(legacy);
  assert.equal(legacy.regionId, 'kalimdor');
  assert.equal(legacy.yawDeg, 355);
  assert.equal(legacy.pitchDeg, 0);
  assert.equal(legacy.worldZ, null);
  assert.equal(legacy.navMode, null);
});
