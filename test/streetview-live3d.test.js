import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CASC_API_RE, handleCascProxyRequest } from '../server/casc-proxy.js';
import {
  MAP_HALF,
  TILE_SIZE,
  buildStaticM2Submeshes,
  buildTileAlphaSplatRGBA,
  classifyLiquidType,
  decodeBLP2,
  extractBLP2Compressed,
  parseADTObj0,
  parseADTRoot,
  parseADTTex0,
  parseM2Header,
  parseWDT,
  parseWMOGroup,
  parseWMORoot,
  sampleTileHeight,
  tileToWorld,
  worldToTile,
} from '../src/streetview-casc-parser.js';
import {
  ATMOSPHERE_PRESETS,
  CASC_WORLD_REGIONS,
  TIME_OF_DAY_PRESETS,
  WEATHER_PRESETS,
  applyTimeOfDayToAtmosphere,
  cascWorldToContinentUv,
  continentUvToCascWorld,
  decodeStreetView3DParam,
  encodeStreetView3DParam,
  inferAtmosphereForPoint,
  inferWeatherForBiome,
  resolveGlobeUvToCascWorld,
  resolveLiveZoneInfo,
  resolveNodeCascMeta,
} from '../src/streetview-world-coords.js';
import { FALLBACK_STREETVIEW_CATALOG, mergeCatalogWithManifest, resolveAnyStreetViewEntry, resolveInstanceStreetViewEntry } from '../src/streetview-data.js';
import { retailInstanceCharts } from '../src/instances.js';
import { expansionById } from '../src/expansion-timeline.js';
import { VERIFIED_SKYBOX_FIDS, BIOME_SKYBOX_CATALOG, getWowSkyPreset } from '../src/streetview-skybox.js';
import { STREETVIEW_INSTANCES, RAVENS_VIEW_PRESETS, getStreetViewInstance, computeRavensViewTarget } from '../src/streetview-instances.js';
import { ICONIC_STREETVIEW_NPCS, ICONIC_STREETVIEW_CHESTS_AND_RESOURCES, queryNearbyStreetViewPois } from '../src/streetview-pois.js';
import workerEntry from '../server/worker.js';
import { calibrateCascRegionRect } from '../src/terrain-3d.js';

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

  assert.ok(workerSrc.includes('casc_local_only') && workerSrc.includes('status: 410'), 'worker.js should retire public /api/casc/:fid proxy with 410 casc_local_only');
  assert.ok(serveSrc.includes('handleCascProxyRequest'), 'serve.js should keep local dev /api/casc/:fid proxy');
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

test('Parser & coords upgrades: MCNR normals, MH2O magma/slime, dual-MOCV/uvs2/16-bit MOBA, M2 additive blendMode 4, and spawnHintZ/Silvermoon routing', async () => {
  // 1. Liquid classification (water, ocean, magma, slime)
  assert.equal(classifyLiquidType(1), 'water');
  assert.equal(classifyLiquidType(5), 'water');
  assert.equal(classifyLiquidType(2), 'ocean');
  assert.equal(classifyLiquidType(947), 'ocean');
  assert.equal(classifyLiquidType(7), 'magma');
  assert.equal(classifyLiquidType(3), 'magma');
  assert.equal(classifyLiquidType(4), 'slime');
  assert.equal(classifyLiquidType(20), 'slime');

  // 2. ADT MCNR normalGrid129 (-b1, +b2, -b0) + MH2O liquidTypeGrid129
  const mver = new Uint8Array(4);
  new DataView(mver.buffer).setUint32(0, 18, true);
  const mcnkHeader = new Uint8Array(128);
  new DataView(mcnkHeader.buffer).setFloat32(112, 10.0, true);
  const mcvt = new Uint8Array(145 * 4);
  const mcnr = new Uint8Array(145 * 3);
  const mcnrDv = new DataView(mcnr.buffer);
  for (let i = 0; i < 145; i++) {
    mcnrDv.setInt8(i * 3, 0);     // b0
    mcnrDv.setInt8(i * 3 + 1, -60); // b1 -> nx = +60
    mcnrDv.setInt8(i * 3 + 2, 110); // b2 -> ny = +110
  }
  // MH2O chunk with 1 magma layer (liquidType = 7) on chunk 0
  const mh2o = new Uint8Array(256 * 12 + 24);
  const mh2oDv = new DataView(mh2o.buffer);
  mh2oDv.setUint32(0, 256 * 12, true); // offsetInstances
  mh2oDv.setUint32(4, 1, true);        // layerCount
  const instOff = 256 * 12;
  mh2oDv.setUint16(instOff, 7, true);      // liquidType = 7 (Magma)
  mh2oDv.setFloat32(instOff + 4, 12, true);
  mh2oDv.setFloat32(instOff + 8, 12, true);
  mh2o[instOff + 12] = 0; mh2o[instOff + 13] = 0;
  mh2o[instOff + 14] = 8; mh2o[instOff + 15] = 8;
  const adt = parseADTRoot(concatBytes([
    makeIffChunk('MVER', mver),
    makeIffChunk('MH2O', mh2o),
    makeIffChunk('MCNK', concatBytes([mcnkHeader, makeIffChunk('MCVT', mcvt), makeIffChunk('MCNR', mcnr)])),
  ]));
  assert.equal(adt.hasNormals, true);
  assert.ok(adt.normalGrid129[0] > 0.45 && adt.normalGrid129[1] > 0.85, 'MCNR (-b1, +b2, -b0) should produce +X, +Y normal');
  assert.equal(adt.liquidTypeGrid129[0], 7);

  // 3. WMO root 2-layer overlayTexFid + emissive shader 9
  const mohd = new Uint8Array(64);
  new DataView(mohd.buffer).setUint32(0, 3, true);
  const momt = new Uint8Array(64 * 3);
  const momtDv = new DataView(momt.buffer);
  // Mat 0: shader 23 -> diffuse=tex2, overlay=tex3
  momtDv.setUint32(4, 23, true);
  momtDv.setUint32(12, 111, true);
  momtDv.setUint32(24, 222, true);
  momtDv.setUint32(36, 333, true);
  // Mat 1: shader 13 -> diffuse=tex1, overlay=tex2
  momtDv.setUint32(64 + 4, 13, true);
  momtDv.setUint32(64 + 12, 444, true);
  momtDv.setUint32(64 + 24, 555, true);
  // Mat 2: shader 9 -> emissive glow
  momtDv.setUint32(128 + 4, 9, true);
  momtDv.setUint32(128 + 12, 666, true);
  const wmoRoot = parseWMORoot(concatBytes([makeIffChunk('MOHD', mohd), makeIffChunk('MOMT', momt)]));
  assert.equal(wmoRoot.materials[0].isTwoLayer, true);
  assert.equal(wmoRoot.materials[0].overlayTexFid, 333);
  assert.equal(wmoRoot.materials[1].isTwoLayer, true);
  assert.equal(wmoRoot.materials[1].overlayTexFid, 555);
  assert.equal(wmoRoot.materials[2].unlit, true);
  assert.ok(wmoRoot.materials[2].emissiveStrength > 0);

  // 4. WMO group dual-MOCV, all-zero RGB MOCV guard, 2nd MOTV (uvs2), and 16-bit MOBA matId=255
  const mogpHdr = new Uint8Array(68);
  new DataView(mogpHdr.buffer).setUint32(8, 0x04, true); // HAS_VERTEX_COLORS
  const movt = new Uint8Array(3 * 12);
  const movi = new Uint8Array(3 * 2);
  const moviDv = new DataView(movi.buffer);
  moviDv.setUint16(0, 0, true); moviDv.setUint16(2, 1, true); moviDv.setUint16(4, 2, true);
  const motv1 = new Uint8Array(3 * 8);
  const motv2 = new Uint8Array(3 * 8);
  new DataView(motv2.buffer).setFloat32(0, 0.75, true);
  // MOCV[0]: all-zero RGB (blend-alpha-only chunk -> colors must stay null so walls aren't darkened!)
  const mocv0 = new Uint8Array(3 * 4);
  mocv0[3] = 255; mocv0[7] = 255; mocv0[11] = 255;
  // MOCV[1]: blend alpha = 128 (~0.5)
  const mocv1 = new Uint8Array(3 * 4);
  mocv1[3] = 128; mocv1[7] = 64; mocv1[11] = 0;
  // MOBA with 16-bit matId = 255 (flags & 0x02) -> MUST NOT be skipped!
  const moba = new Uint8Array(24);
  const mobaDv = new DataView(moba.buffer);
  mobaDv.setUint16(10, 255, true); // large matId = 255
  mobaDv.setUint32(12, 0, true);   // startIndex
  mobaDv.setUint16(16, 3, true);   // count
  moba[22] = 0x02;                 // flag_use_material_id_large
  const wmoGrp = parseWMOGroup(makeIffChunk('MOGP', concatBytes([
    mogpHdr,
    makeIffChunk('MOVT', movt),
    makeIffChunk('MOVI', movi),
    makeIffChunk('MOTV', motv1),
    makeIffChunk('MOTV', motv2),
    makeIffChunk('MOCV', mocv0),
    makeIffChunk('MOCV', mocv1),
    makeIffChunk('MOBA', moba),
  ])));
  assert.ok(wmoGrp);
  assert.equal(wmoGrp.colors, null, 'All-zero RGB MOCV must not darken WMO geometry');
  assert.ok(wmoGrp.uvs2 && Math.abs(wmoGrp.uvs2[0] - 0.75) < 1e-5, '2nd MOTV chunk should decode into uvs2');
  assert.ok(wmoGrp.blendAlphas && Math.abs(wmoGrp.blendAlphas[0] - 128 / 255) < 1e-3, '2nd MOCV alpha should populate blendAlphas');
  assert.equal(wmoGrp.batches.length, 1);
  assert.equal(wmoGrp.batches[0].matId, 255, '16-bit MOBA matId=255 must be preserved');

  // 5. M2 additive blendMode 4 preservation + minY
  const md20 = new Uint8Array(0x100 + 3 * 48 + 16 + 4 + 2);
  md20[0] = 0x4d; md20[1] = 0x44; md20[2] = 0x32; md20[3] = 0x30; // 'MD20'
  const m2dv = new DataView(md20.buffer);
  const vOff = 0x100;
  const tOff = vOff + 3 * 48;
  const mOff = tOff + 16;
  const cOff = mOff + 4;
  m2dv.setUint32(0x3c, 3, true); m2dv.setUint32(0x40, vOff, true);
  m2dv.setUint32(0x50, 1, true); m2dv.setUint32(0x54, tOff, true);
  m2dv.setUint32(0x70, 1, true); m2dv.setUint32(0x74, mOff, true);
  m2dv.setUint32(0x80, 1, true); m2dv.setUint32(0x84, cOff, true);
  // Vertex Z = 2.5, 4.0, 5.5 -> minY = 2.5
  m2dv.setFloat32(vOff + 8, 2.5, true);
  m2dv.setFloat32(vOff + 48 + 8, 4.0, true);
  m2dv.setFloat32(vOff + 96 + 8, 5.5, true);
  m2dv.setUint16(mOff + 2, 4, true); // blendMode = 4 (AddAlpha)
  m2dv.setUint16(cOff, 0, true);
  // Wrap in MD21 + TXID
  const md21 = new Uint8Array(8 + md20.length + 8 + 4);
  md21.set([0x4d, 0x44, 0x32, 0x31], 0);
  const md21dv = new DataView(md21.buffer);
  md21dv.setUint32(4, md20.length, true);
  md21.set(md20, 8);
  const txidPos = 8 + md20.length;
  md21.set([0x54, 0x58, 0x49, 0x44], txidPos);
  md21dv.setUint32(txidPos + 4, 4, true);
  md21dv.setUint32(txidPos + 8, 987654, true);
  const m2Hdr = parseM2Header(md21);
  assert.ok(m2Hdr);
  const skin = new Uint8Array(48 + 6 + 6 + 48 + 24);
  skin.set([0x53, 0x4b, 0x49, 0x4e], 0); // 'SKIN'
  const sdv = new DataView(skin.buffer);
  sdv.setUint32(4, 3, true); sdv.setUint32(8, 48, true);
  sdv.setUint32(12, 3, true); sdv.setUint32(16, 54, true);
  sdv.setUint32(28, 1, true); sdv.setUint32(32, 60, true);
  sdv.setUint32(36, 1, true); sdv.setUint32(40, 108, true);
  sdv.setUint16(48, 0, true); sdv.setUint16(50, 1, true); sdv.setUint16(52, 2, true);
  sdv.setUint16(54, 0, true); sdv.setUint16(56, 1, true); sdv.setUint16(58, 2, true);
  sdv.setUint16(60 + 10, 3, true); // submesh indexCount = 3
  sdv.setUint16(108 + 14, 1, true); // textureCount = 1
  const builtM2 = buildStaticM2Submeshes(m2Hdr, skin);
  assert.ok(builtM2 && builtM2.submeshes.length === 1);
  assert.equal(builtM2.submeshes[0].blendMode, 4);
  assert.equal(builtM2.minY, 2.5);

  // 6. spawnHintZ + Silvermoon mapId: 530 & ?sv3d= expansion01 routing
  const smMeta = resolveNodeCascMeta({ id: 'ek-silvermoon-bazaar', regionId: 'eastern-kingdoms', mapId: 530, worldPos: [9664, -7189, 14] });
  assert.equal(smMeta.wdtFid, 828395);
  assert.equal(smMeta.mapDir, 'expansion01');
  assert.equal(smMeta.spawnHintZ, 14);
  const dropMeta = resolveNodeCascMeta({ regionId: 'eastern-kingdoms', worldX: -9462, worldY: 46 });
  assert.equal(dropMeta.spawnHintZ, null, 'Arbitrary drop without worldPos[2] must not fabricate spawnHintZ=0');
  const smDecoded = decodeStreetView3DParam('eastern-kingdoms,9664,-7189,15,0,19.4,70,walk');
  assert.equal(smDecoded?.reg?.wdtFid, 828395);

  // 7. 3D world engine wiring for GPU instancing, self-healing M2 pool, & elevated city floor snapping
  const worldSrc = await fs.readFile(path.join(ROOT, 'src/streetview-3d-world.js'), 'utf8');
  assert.ok(worldSrc.includes('InstancedMesh') && worldSrc.includes('USE_INSTANCING'), '3D world should use GPU InstancedMesh for dense trees/props');
  assert.ok(worldSrc.includes('ensureM2PartTexturesBound'), '3D world should self-heal pooled M2 textures');
  assert.ok(worldSrc.includes('findSpawnFloorZ') && worldSrc.includes('containsCam2D'), '3D world should support elevated/underground city street walking');
});

test('Top-10 Street View upgrades: Time-of-Day modulation, continentUv inverse, live zone discovery, and HUD/Engine/CSS wiring', async () => {
  // 1. TIME_OF_DAY_PRESETS + applyTimeOfDayToAtmosphere
  assert.deepEqual(Object.keys(TIME_OF_DAY_PRESETS), ['day', 'sunset', 'night', 'dawn']);
  const baseElwynn = ATMOSPHERE_PRESETS.elwynn;
  const day = applyTimeOfDayToAtmosphere(baseElwynn, 'day');
  assert.equal(day.skyZenith, baseElwynn.skyZenith);
  const sunset = applyTimeOfDayToAtmosphere(baseElwynn, 'sunset');
  assert.ok(/^#[0-9a-f]{6}$/i.test(sunset.skyHorizon) && sunset.stars >= 0.2);
  const night = applyTimeOfDayToAtmosphere(baseElwynn, 'night');
  assert.ok(/^#[0-9a-f]{6}$/i.test(night.skyZenith) && night.stars >= 0.9);
  const dawn = applyTimeOfDayToAtmosphere(baseElwynn, 'dawn');
  assert.ok(/^#[0-9a-f]{6}$/i.test(dawn.sunColor) && dawn.sunDir[0] > 0.5);

  // 2. continentUvToCascWorld round-trip with cascWorldToContinentUv
  const [cu, cv] = cascWorldToContinentUv('eastern-kingdoms', -9045, 442);
  const back = continentUvToCascWorld('eastern-kingdoms', cu, cv);
  assert.ok(Math.abs(back.worldX - (-9045)) < 1e-2, `worldX mismatch: ${back.worldX}`);
  assert.ok(Math.abs(back.worldY - 442) < 1e-2, `worldY mismatch: ${back.worldY}`);
  const originCorner = continentUvToCascWorld('eastern-kingdoms', 0, 0);
  assert.equal(originCorner.worldX, CASC_WORLD_REGIONS['eastern-kingdoms'].worldBounds.northX);
  assert.equal(originCorner.worldY, CASC_WORLD_REGIONS['eastern-kingdoms'].worldBounds.westY);

  // 3. resolveLiveZoneInfo across curated proximity, zone box, and continent fallback
  const sampleNodes = [
    { id: 'ek-stormwind-gates', name: 'Stormwind Gates', subzone: 'Valley of Heroes', zoneId: 'stormwind-city', regionId: 'eastern-kingdoms', worldPos: [-9045, 442, 93] },
    { id: 'ek-ironforge-commons', name: 'Ironforge Commons', subzone: 'The Commons', zoneId: 'ironforge', regionId: 'eastern-kingdoms', worldPos: [-4918, -942, 502] },
  ];
  const nearSw = resolveLiveZoneInfo('eastern-kingdoms', -9030, 450, sampleNodes);
  assert.equal(nearSw.subzoneName, 'Valley of Heroes');
  assert.ok(/Stormwind/i.test(nearSw.zoneName));
  const inDunMorogh = resolveLiveZoneInfo('eastern-kingdoms', -5600, -500, []);
  assert.ok(/Dun Morogh/i.test(inDunMorogh.zoneName));
  assert.equal(inDunMorogh.atmosphere, 'dunmorogh');

  // 4. Engine, Viewer, and CSS wiring for all 10 features
  const [worldSrc, viewerSrc, cssSrc] = await Promise.all([
    fs.readFile(path.join(ROOT, 'src/streetview-3d-world.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src/streetview-viewer.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src/streetview-viewer.css'), 'utf8'),
  ]);
  for (const sym of ['setTimeOfDay', 'getTimeOfDay', 'setGyroEnabled', 'setVirtualMove', 'triggerJump', 'captureSnapshot', 'teleportToWorld', 'getMinimapTiles', 'acesFilm', 'uIsInterior', 'uFade', 'headingPriorityBias']) {
    assert.ok(worldSrc.includes(sym), `streetview-3d-world.js should wire ${sym}`);
  }
  for (const sym of ['data-sv-action="time-of-day"', 'data-sv-zone-banner', 'data-sv-action="teleport"', 'sv-teleport-panel', 'data-sv-action="snapshot"', 'data-sv-action="hide-hud"', 'sv-touch-controls', 'getMinimapTiles', 'teleportToWorld']) {
    assert.ok(viewerSrc.includes(sym), `streetview-viewer.js should wire ${sym}`);
  }
  for (const sel of ['.sv-tod-btn', '.sv-zone-banner', '.sv-teleport-panel', '.is-hud-hidden', '.sv-hud-restore-btn', '.sv-touch-controls', '.sv-joystick-pad', '.sv-minimap-coords']) {
    assert.ok(cssSrc.includes(sel), `streetview-viewer.css should style ${sel}`);
  }
});

test('Weather presets, underground drop spawnHintZ, recalibrated curated vistas, and visual/HUD wiring', async () => {
  // 1. WEATHER_PRESETS and inferWeatherForBiome resolution
  assert.deepEqual(Object.keys(WEATHER_PRESETS), ['auto', 'clear', 'snow', 'rain', 'embers', 'arcane']);
  assert.equal(inferWeatherForBiome('dunmorogh', 'dun-morogh'), 'snow');
  assert.equal(inferWeatherForBiome('icecrown', 'icecrown'), 'snow');
  assert.equal(inferWeatherForBiome('outland', 'hellfire-peninsula'), 'embers');
  assert.equal(inferWeatherForBiome('volcanic', 'blackrock-mountain'), 'embers');
  assert.equal(inferWeatherForBiome('suramar', 'dalaran-northrend'), 'arcane');
  assert.equal(inferWeatherForBiome('dragonisles', 'valdrakken'), 'arcane');
  assert.equal(inferWeatherForBiome('tropical', 'booty-bay'), 'rain');
  assert.equal(inferWeatherForBiome('tirisfal', 'duskwood'), 'rain');
  assert.equal(inferWeatherForBiome('elwynn', 'elwynn-forest'), 'clear');

  // 2. resolveGlobeUvToCascWorld attaches spawnHintZ inside Ironforge (507) & Undercity (-41)
  const ekRect = [0.797, 0.302, 0.163, 0.486];
  const ekCal = calibrateCascRegionRect('eastern-kingdoms', ekRect);
  const [ifCu, ifCv] = cascWorldToContinentUv('eastern-kingdoms', -4918, -942);
  const ifDrop = resolveGlobeUvToCascWorld(
    [ekCal[0] + ekCal[2] * ifCu, ekCal[1] + ekCal[3] * ifCv],
    [{ regionId: 'eastern-kingdoms', rect: ekRect }],
    'azeroth',
  );
  assert.ok(ifDrop, 'Ironforge drop should resolve');
  assert.equal(ifDrop.spawnHintZ, 507);

  const [ucCu, ucCv] = cascWorldToContinentUv('eastern-kingdoms', 1600, 238);
  const ucDrop = resolveGlobeUvToCascWorld(
    [ekCal[0] + ekCal[2] * ucCu, ekCal[1] + ekCal[3] * ucCv],
    [{ regionId: 'eastern-kingdoms', rect: ekRect }],
    'azeroth',
  );
  assert.ok(ucDrop, 'Undercity drop should resolve');
  assert.equal(ucDrop.spawnHintZ, -41);

  // 3. Recalibrated curated vistas have valid world coordinates & yaw
  const catalogList = Array.isArray(FALLBACK_STREETVIEW_CATALOG)
    ? FALLBACK_STREETVIEW_CATALOG
    : (FALLBACK_STREETVIEW_CATALOG?.nodes || []);
  const catalogById = new Map(catalogList.map(n => [n.id, n]));
  const recalibratedIds = [
    'ek-goldshire-crossroads',
    'ek-booty-bay-harbor',
    'kal-thunder-bluff-high-rise',
    'nor-dalaran-runeweaver',
    'nor-icecrown-citadel-gates',
    'out-stair-of-destiny',
  ];
  for (const id of recalibratedIds) {
    const node = catalogById.get(id);
    assert.ok(node, `Recalibrated node ${id} should exist in FALLBACK_STREETVIEW_CATALOG`);
    assert.ok(Array.isArray(node.worldPos) && node.worldPos.length === 3, `${id} should have 3D worldPos`);
    assert.ok(node.worldPos.every(Number.isFinite), `${id} worldPos entries must be finite`);
    assert.ok(Number.isFinite(node.defaultYawDeg) && node.defaultYawDeg >= 0 && node.defaultYawDeg < 360, `${id} defaultYawDeg must be in [0, 360)`);
  }

  // 4. Engine & Viewer wiring for weather, water depth, texture fallback, minimap callback, and collapsible HUD
  const [worldSrc, viewerSrc] = await Promise.all([
    fs.readFile(path.join(ROOT, 'src/streetview-3d-world.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src/streetview-viewer.js'), 'utf8'),
  ]);
  for (const sym of ['uTexFailed', 'aWaterDepth', 'onMinimapUpdate', 'setWeather', 'blendMode === 7']) {
    assert.ok(worldSrc.includes(sym), `streetview-3d-world.js should include ${sym}`);
  }
  for (const sym of ['data-sv-action="weather"', 'data-sv-action="toggle-header"', 'onMinimapUpdate']) {
    assert.ok(viewerSrc.includes(sym), `streetview-viewer.js should wire ${sym}`);
  }
});

test('Hybrid Local CASC, S3TC pass-through, Frustum Culling, 4K panos-v3 manifest merge, and Worker 410 gate', async () => {
  // 1. Production Worker /api/casc/:fid returns 410 Gone JSON (no raw binary proxying)
  const cascRes = await workerEntry.fetch(new Request('https://wowcosmos.com/api/casc/775971'), {}, {});
  assert.equal(cascRes.status, 410);
  assert.equal(cascRes.headers.get('Access-Control-Allow-Origin'), '*');
  const cascBody = await cascRes.json();
  assert.equal(cascBody.error, 'casc_local_only');

  // 2. extractBLP2Compressed extracts DXT5 mip chain without CPU decompression & rejects uncompressed BLP
  const dxtBlp = new Uint8Array(148 + 64 + 16); // 8x8 (4 blocks * 16B = 64B) + 4x4 (1 block * 16B = 16B)
  dxtBlp[0] = 0x42; dxtBlp[1] = 0x4c; dxtBlp[2] = 0x50; dxtBlp[3] = 0x32; // 'BLP2'
  const dv = new DataView(dxtBlp.buffer);
  dv.setUint32(4, 1, true);   // type = 1
  dxtBlp[8] = 2;              // colorEncoding = 2 (DXTC)
  dxtBlp[9] = 8;              // alphaDepth = 8
  dxtBlp[10] = 7;             // alphaEncoding = 7 (DXT5)
  dv.setUint32(12, 8, true);  // width = 8
  dv.setUint32(16, 8, true);  // height = 8
  dv.setUint32(20, 148, true);       // mip0 offset
  dv.setUint32(24, 148 + 64, true);  // mip1 offset
  dv.setUint32(84, 64, true);        // mip0 size
  dv.setUint32(88, 16, true);        // mip1 size
  dxtBlp[148] = 0xaa;
  dxtBlp[148 + 64] = 0x55;
  const compressed = extractBLP2Compressed(dxtBlp, { maxDim: 512 });
  assert.ok(compressed, 'Should extract compressed DXT5 BLP2');
  assert.equal(compressed.dxtFormat, 'dxt5');
  assert.equal(compressed.width, 8);
  assert.equal(compressed.height, 8);
  assert.equal(compressed.mipmaps.length, 2);
  assert.equal(compressed.mipmaps[0].data.byteLength, 64);
  assert.equal(compressed.mipmaps[0].data.buffer.byteLength, 64, 'Mip slice must own a tight ArrayBuffer');
  assert.equal(compressed.mipmaps[0].data[0], 0xaa);
  assert.equal(compressed.mipmaps[1].data[0], 0x55);

  // Uncompressed BGRA BLP returns null so caller falls back to decodeBLP2
  const rawBlp = new Uint8Array(148 + 16);
  rawBlp[0] = 0x42; rawBlp[1] = 0x4c; rawBlp[2] = 0x50; rawBlp[3] = 0x32;
  new DataView(rawBlp.buffer).setUint32(4, 1, true);
  rawBlp[8] = 3;
  new DataView(rawBlp.buffer).setUint32(12, 2, true);
  new DataView(rawBlp.buffer).setUint32(16, 2, true);
  new DataView(rawBlp.buffer).setUint32(20, 148, true);
  new DataView(rawBlp.buffer).setUint32(84, 16, true);
  assert.equal(extractBLP2Compressed(rawBlp), null);

  // 3. mergeCatalogWithManifest upgrades curated nodes via canonical panos-v3 IDs and legacy cascPanoId aliases
  const merged = mergeCatalogWithManifest(FALLBACK_STREETVIEW_CATALOG, {
    version: 3,
    nodes: [
      {
        id: 'ek-goldshire-crossroads',
        version: 3,
        url: 'https://models.wowcosmos.com/streetview/panos-v3/ek-goldshire-crossroads-full.webp',
        midUrl: 'https://models.wowcosmos.com/streetview/panos-v3/ek-goldshire-crossroads-mid.webp',
        thumbUrl: 'https://models.wowcosmos.com/streetview/panos-v3/ek-goldshire-crossroads-thumb.webp',
      },
    ],
  });
  const goldshire = merged.get('ek-goldshire-crossroads');
  assert.ok(goldshire);
  assert.equal(goldshire.hasLivePano, true);
  assert.match(goldshire.assets.full, /panos-v3\/ek-goldshire-crossroads-full\.webp$/);
  assert.match(goldshire.assets.mid, /panos-v3\/ek-goldshire-crossroads-mid\.webp$/);

  // 4. Engine, Viewer, CSS, Local CASC reader & 4K v3 Baker wiring
  const [worldSrc, viewerSrc, cssSrc, localCascSrc, bakerV3Src] = await Promise.all([
    fs.readFile(path.join(ROOT, 'src/streetview-3d-world.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src/streetview-viewer.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src/streetview-viewer.css'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src/streetview-local-casc.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'scripts/bake-streetview-panos-v3.mjs'), 'utf8'),
  ]);
  for (const sym of [
    'CameraFrustum',
    'WEBGL_compressed_texture_s3tc',
    'extractBLP2Compressed',
    'renderEquirectangular360',
    'setCascFileProvider',
    'waitUntilIdle',
    'getStreamingMetrics',
    'trimRuntimeCaches',
    'proximityPassAbort',
  ]) {
    assert.ok(worldSrc.includes(sym), `streetview-3d-world.js should include ${sym}`);
  }
  for (const sym of [
    'sv-local-connect-overlay',
    'sv-local-status-pill',
    'pickAndConnectLocalCasc',
    'reconnectSavedLocalCasc',
    'switchLocalCascProduct',
    '__wowStreetViewLiveStage',
  ]) {
    assert.ok(viewerSrc.includes(sym), `streetview-viewer.js should wire ${sym}`);
  }
  for (const sel of ['.sv-local-connect-overlay', '.sv-local-connect-card', '.sv-local-status-pill', '.sv-local-flavor-menu']) {
    assert.ok(cssSrc.includes(sel), `streetview-viewer.css should style ${sel}`);
  }
  for (const sym of ['parseBuildInfo', 'parseIdxFile', 'decodeBLTE', 'parseEncodingTable', 'parseRootFile', 'fetchLocalCascFile']) {
    assert.ok(localCascSrc.includes(sym), `streetview-local-casc.js should export ${sym}`);
  }
  assert.ok(bakerV3Src.includes('renderEquirectangular360') && bakerV3Src.includes('panos-v3'), 'bake-streetview-panos-v3.mjs should bake panos-v3 via renderEquirectangular360');
});

test('WoW-identical Skyboxes, M2 UV-scroll & MOLT lights, WMO-only Dungeons/Raids, Raven View & World POIs', async () => {
  // 1. Real Blizzard CASC Skybox catalog & 6-band presets
  assert.ok(Object.keys(VERIFIED_SKYBOX_FIDS).length >= 40, 'Should catalog 40+ verified Blizzard LightSkybox M2 FIDs');
  assert.ok(Object.keys(BIOME_SKYBOX_CATALOG).length >= 30, 'Should cover 30+ WoW biomes');
  const outlandSky = getWowSkyPreset('outland', 'day');
  assert.equal(outlandSky.isAzeroth, false);
  assert.equal(outlandSky.skyboxM2?.fileDataId, 130525, 'Outland should use verified Hellfire skybox M2 130525');
  const elwynnNight = getWowSkyPreset('elwynn', 'night');
  assert.equal(elwynnNight.isAzeroth, true);
  assert.ok(elwynnNight.moonVisibility > 0.5, 'Azeroth night sky should display Twin Moons');

  // 2. Synthetic WMO-only WDT (e.g. Molten Core) parses isWmoOnly & globalWmos
  const mver = new Uint8Array(4);
  new DataView(mver.buffer).setUint32(0, 18, true);
  const mphd = new Uint8Array(32);
  new DataView(mphd.buffer).setUint32(0, 0x241, true); // bit 0x1 = global WMO
  const modf = new Uint8Array(64);
  const modfDv = new DataView(modf.buffer);
  modfDv.setUint32(0, 108286, true); // Molten Core WMO FID
  modfDv.setUint16(56, 0x8, true);   // isFileDataId
  modfDv.setUint16(62, 1024, true);  // scale 1.0
  const wmoOnlyWdt = parseWDT(concatBytes([
    makeIffChunk('MVER', mver),
    makeIffChunk('MPHD', mphd),
    makeIffChunk('MODF', modf),
  ]));
  assert.equal(wmoOnlyWdt.isWmoOnly, true);
  assert.equal(wmoOnlyWdt.globalWmos.length, 1);
  assert.equal(wmoOnlyWdt.globalWmos[0].fileDataId, 108286);

  // 3. Synthetic WMO MOLT 48-byte Omni light parsing
  const mohd = new Uint8Array(64);
  new DataView(mohd.buffer).setUint32(8, 1, true); // nLights = 1
  const molt = new Uint8Array(48);
  const moltDv = new DataView(molt.buffer);
  molt[0] = 0; // Omni
  molt[1] = 1; // useAtten
  molt[4] = 38; molt[5] = 140; molt[6] = 255; molt[7] = 255; // BGRA warm forge orange
  moltDv.setFloat32(8, 10, true);
  moltDv.setFloat32(12, 20, true);
  moltDv.setFloat32(16, 5, true);
  moltDv.setFloat32(20, 1.5, true); // intensity
  moltDv.setFloat32(40, 2.0, true); // attenStart
  moltDv.setFloat32(44, 18.0, true); // attenEnd
  const litWmo = parseWMORoot(concatBytes([makeIffChunk('MOHD', mohd), makeIffChunk('MOLT', molt)]));
  assert.equal(litWmo.lights.length, 1);
  assert.equal(litWmo.lights[0].type, 0);
  assert.deepEqual(litWmo.lights[0].pos, [20, 5, 10]);
  assert.equal(litWmo.lights[0].attenEnd, 18);

  // 4. Dungeons/Raids/Caves, Raven's View & World POIs/NPCs/Chests
  assert.ok(STREETVIEW_INSTANCES.length >= 26, 'Should include 26+ verified Dungeons, Raids & Caves');
  assert.ok(RAVENS_VIEW_PRESETS.length >= 25, 'Should include 25+ Raven View aerial presets');
  const mc = getStreetViewInstance('molten-core');
  assert.ok(mc && mc.wdtFid === 788659 && mc.isWmoOnly === true);
  assert.ok(resolveAnyStreetViewEntry('molten-core'), 'resolveAnyStreetViewEntry should resolve raid IDs');
  assert.ok(resolveAnyStreetViewEntry('raven-stormwind-city'), 'resolveAnyStreetViewEntry should resolve Raven View IDs');
  const ravenTarget = computeRavensViewTarget([-9458, 62, 60], 57);
  assert.ok(ravenTarget.worldPos[2] >= 200 && ravenTarget.pitchDeg <= -25);

  assert.ok(ICONIC_STREETVIEW_NPCS.length >= 40, 'Should include 40+ iconic Warcraft NPCs');
  assert.ok(ICONIC_STREETVIEW_CHESTS_AND_RESOURCES.length >= 30, 'Should include 30+ treasure chests/resources');
  const goldshirePois = queryNearbyStreetViewPois({
    regionId: 'eastern-kingdoms',
    worldX: -9458,
    worldY: 62,
    worldZ: 60,
    maxYards: 650,
    instances: STREETVIEW_INSTANCES,
    catalogNodes: FALLBACK_STREETVIEW_CATALOG,
  });
  assert.ok(goldshirePois.some(p => p.category === 'npc'), 'Goldshire should surface nearby iconic NPCs');

  // 5. Wiring assertions in 3D world engine & viewer
  const [worldSrc, viewerSrc] = await Promise.all([
    fs.readFile(path.join(ROOT, 'src/streetview-3d-world.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src/streetview-viewer.js'), 'utf8'),
  ]);
  for (const sym of ['createWowSkyboxController', 'uUvScroll', 'uPointLightPos', 'computeLocalPointLights', 'setRavensView', 'isRavensView', 'getActiveSkyboxFids', 'globalWmoPlacements']) {
    assert.ok(worldSrc.includes(sym), `streetview-3d-world.js should wire ${sym}`);
  }
  for (const sym of ['createStreetViewPoiLayer', 'data-sv-action="pins"', 'data-sv-action="ravens-view"', 'STREETVIEW_INSTANCES', 'RAVENS_VIEW_PRESETS']) {
    assert.ok(viewerSrc.includes(sym), `streetview-viewer.js should wire ${sym}`);
  }
});

test('instance maps resolve their verified Retail scenes by specific chart and era', () => {
  const retail = { edition: 'retail', expansion: expansionById.get('midnight') };
  const chartFor = id => {
    const chart = retailInstanceCharts.find(chart => chart.id === id);
    assert.ok(chart, `Missing atlas chart for ${id}`);
    return chart;
  };
  const scene = id => resolveInstanceStreetViewEntry(chartFor(id), retail);

  assert.equal(scene('deadmines-dungeon')?.mapId, 36);
  assert.equal(scene('scarlet-monastery-dungeon')?.mapId, 1004);
  assert.equal(scene('stratholme-main-gate')?.mapId, 329);
  assert.equal(scene('zulfarrak')?.mapId, 209);
  assert.equal(scene('onyxias-lair')?.mapId, 249);
  assert.equal(scene('blackrock-depths')?.mapId, 230);

  for (const id of ['deadmines', 'scarlet-monastery', 'stratholme-service-entrance', 'zulgurub-classic', 'blackrock-depths-raid', 'naxxramas-classic', 'onyxias-lair-classic']) {
    assert.equal(scene(id), null, `${id} has a distinct version or entrance`);
  }
  assert.equal(resolveInstanceStreetViewEntry(chartFor('molten-core'), { edition: 'forever', expansion: 'forever' }), null);
  assert.equal(resolveInstanceStreetViewEntry(chartFor('algethar-academy'), { edition: 'retail', expansion: 'cataclysm' }), null);
});

test('Ironforge & mega-WMO interior completeness, universal 429 retry, and CDN cache-busting', async () => {
  const [worldSrc, proxySrc, bakerSrc] = await Promise.all([
    fs.readFile(path.join(ROOT, 'src/streetview-3d-world.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'server/casc-proxy.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'scripts/bake-streetview-panos-v3.mjs'), 'utf8'),
  ]);

  // 1. Inside-WMO interior priority & idle completeness tracking
  for (const sym of ['camInsideWmo', 'pendingAssetTexTokens', 'pendingWmoGroupFetches', 'pendingAssetTextures', 'pendingWmoGroups', 'groupRetryPasses']) {
    assert.ok(worldSrc.includes(sym), `streetview-3d-world.js should wire ${sym}`);
  }
  // Never short-circuit drop priority > 1.5 before fetch()
  assert.ok(!worldSrc.includes('if (entry.priority > 1.5 && this.rateLimitedUntil > Date.now())'),
    'CascFetcher must not drop priority > 1.5 WMO rooms/textures before fetch()');

  // 2. Local casc-proxy upstream coalescing + concurrency cap + Retry-After 429 retry
  for (const sym of ['MAX_LOCAL_UPSTREAM_CONCURRENCY', 'inflightUpstreamByFid', 'acquireUpstreamSlot', 'releaseUpstreamSlot']) {
    assert.ok(proxySrc.includes(sym), `server/casc-proxy.js should wire ${sym}`);
  }

  // Verify casc-proxy retries 429 up to success and bypasses semaphore on localCache hits
  let upstreamCalls = 0;
  const mockPayload = new Uint8Array([0x42, 0x4c, 0x50, 0x32, 1, 2, 3, 4]);
  const stored = new Map();
  const localCache = {
    async get(fid) { return stored.get(fid) || null; },
    async set(fid, bytes) { stored.set(fid, bytes); },
  };
  const retryFetch = async () => {
    upstreamCalls++;
    if (upstreamCalls < 3) {
      return new Response('rate limited', { status: 429, headers: { 'Retry-After': '0' } });
    }
    return new Response(mockPayload, { status: 200 });
  };
  const r1 = await handleCascProxyRequest(new Request('http://localhost/api/casc/113992'), {
    fetchImpl: retryFetch,
    localCache,
  });
  assert.equal(r1.status, 200);
  assert.equal(upstreamCalls, 3);
  const r2 = await handleCascProxyRequest(new Request('http://localhost/api/casc/113992'), {
    fetchImpl: retryFetch,
    localCache,
  });
  assert.equal(r2.status, 200);
  assert.equal(r2.headers.get('X-CASC-Source'), 'local-cache');
  assert.equal(upstreamCalls, 3);

  // 3. Baker cache-busts immutable CDN assets with ?v=<rev> in manifest.json
  assert.ok(bakerSrc.includes('-full.webp?v=${rev}'), 'manifest fullUrl must include ?v=<rev> cache-buster');
  assert.ok(bakerSrc.includes('-mid.webp?v=${rev}'), 'manifest midUrl must include ?v=<rev> cache-buster');
  assert.ok(bakerSrc.includes('--force-sync'), 'baker should support --force-sync for CDN rebakes');
});
