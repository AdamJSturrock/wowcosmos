import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { BOSS_3D_BASE_URL, BOSS_3D_MANIFEST_URL, boss3DManifest, getBoss3DEntry, hasBoss3DModel } from '../src/boss-3d-manifest.js';
import { SHOWCASE_3D_BASE_URL, showcase3DManifest, getShowcase3DEntry } from '../src/showcase-3d-manifest.js';
import { defaultLightingForExpansion, LIGHTING_PRESETS, resolveBoss3DModel, resolveShowcase3DModel } from '../src/boss-viewer-3d.js';
import { getEmissiveTextureInfo, getMaskTextureInfo, parsePhys } from '../scripts/wow-m2-to-glb.mjs';
import { instanceModelCatalog } from '../src/instances-data.js';

test('3D boss manifest covers all 1,095 encounters + council sub-models on live R2 with valid metadata', async () => {
  assert.equal(BOSS_3D_BASE_URL, 'https://models.wowcosmos.com');
  assert.equal(BOSS_3D_MANIFEST_URL, 'https://models.wowcosmos.com/manifest.json');

  const allBossIds = new Set();
  for (const inst of instanceModelCatalog) {
    for (const boss of inst.bosses || []) allBossIds.add(String(boss.id));
  }

  const keys = Object.keys(boss3DManifest);
  assert.equal(keys.length, allBossIds.size, `Expected all ${allBossIds.size} encounters in boss3DManifest, got ${keys.length}`);
  let animatedCount = 0;
  let councilSubCount = 0;
  for (const id of keys) {
    assert.ok(allBossIds.has(id), `3D manifest boss ID ${id} does not exist in instances-data.js`);
    const entry = getBoss3DEntry(id);
    assert.ok(entry && hasBoss3DModel(id), `getBoss3DEntry failed for ${id}`);
    assert.match(entry.file, /^bosses\/\d+\.glb$/);
    assert.ok(entry.sizeBytes > 10_000, `Suspiciously small GLB for ${id}: ${entry.sizeBytes}`);
    assert.ok(Array.isArray(entry.animations), `Missing animations array for ${id}`);
    if (entry.animations.length >= 1) animatedCount++;
    assert.ok(typeof entry.splashClip === 'string' && entry.splashClip.length > 0, `Missing splashClip for ${id}`);
    assert.ok(typeof entry.splashTime === 'number' && entry.splashTime >= 0, `Invalid splashTime for ${id}`);
    if (Array.isArray(entry.models)) {
      for (const sub of entry.models) {
        assert.match(sub.file, /^bosses\/\d+(?:-\d+)?\.glb$/);
        if (sub.index > 0) councilSubCount++;
      }
    }
  }
  assert.ok(animatedCount >= 1090, `Expected >=1090 animated bosses, got ${animatedCount}`);
  assert.ok(councilSubCount >= 400, `Expected >=400 council sub-models, got ${councilSubCount}`);

  // Council sub-model resolution (Four Horsemen #1609)
  const horsemen1 = await resolveBoss3DModel(1609, 1);
  assert.ok(horsemen1?.url?.endsWith('/bosses/1609-1.glb'), `Expected council sub-model URL, got ${horsemen1?.url}`);
});

test('3D showcase manifest resolves Character Saga heroes, era variants, Starships, and Monuments via canonical slugs and aliases', async () => {
  assert.equal(SHOWCASE_3D_BASE_URL, 'https://models.wowcosmos.com');
  assert.ok(Object.keys(showcase3DManifest).length >= 60, `Expected >=60 showcase entries, got ${Object.keys(showcase3DManifest).length}`);
  const requiredSlugs = [
    'arthas-paladin', 'arthas-death-knight', 'arthas-lich-king',
    'anduin-boy-king', 'anduin-high-king', 'anduin-domination', 'anduin-tww',
    'jaina-young', 'jaina-archmage', 'jaina-lord-admiral',
    'sylvanas-ranger-general', 'sylvanas-banshee-queen', 'sylvanas-warchief', 'sylvanas-mawsworn', 'sylvanas-restored',
    'thrall-warchief', 'thrall-world-shaman', 'thrall-modern',
    'illidan-kaldorei', 'illidan-tbc', 'illidan-legion',
    'medivh-classic', 'medivh-legion', 'medivh-raven',
    'kaelthas-tempest-keep', 'kaelthas-fel', 'kaelthas-revendreth',
    'azshara-highborne', 'azshara-naga',
    'deathwing-neltharion', 'deathwing-cataclysm', 'deathwing-madness',
    'magni-king', 'magni-diamond', 'muradin', 'brann',
    'xalatath-blade', 'xalatath-harbinger', 'khadgar-archmage',
    'arthas', 'illidan', 'sylvanas', 'thrall', 'jaina', 'anduin', 'xalatath',
    'vindicaar', 'exodar', 'genedar', 'xenedar', 'tempest-keep', 'fel-hammer', 'dalaran', 'dark-portal',
  ];
  for (const slug of requiredSlugs) {
    const direct = getShowcase3DEntry(slug);
    assert.ok(direct?.url?.startsWith('https://models.wowcosmos.com/'), `Missing direct showcase entry for ${slug}`);
    const resolved = await resolveShowcase3DModel(slug);
    assert.ok(resolved?.url?.startsWith('https://models.wowcosmos.com/'), `resolveShowcase3DModel failed for ${slug}`);
  }
});

test('3D boss viewer keeps initial page load 0 KB and wires vendor engine, overlay dialog, and R2 static rules', () => {
  assert.ok(existsSync(new URL('../src/vendor/boss-3d-engine.min.js', import.meta.url)), 'Missing bundled Three.js ESM engine');

  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const appJs = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const wrangler = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');

  assert.match(html, /href="\/src\/boss-viewer-3d\.css"/);
  assert.match(html, /id="boss-3d-overlay" class="boss-3d-overlay" closedby="any"/);
  assert.match(html, /data-3d-action="splash"[^>]*aria-pressed="false"/, 'overlay Splash button exposes toggleable aria-pressed state');
  assert.doesNotMatch(html, /boss-3d-engine\.min\.js/, 'Three.js engine must stay lazy-loaded, not in index.html');
  assert.doesNotMatch(appJs, /boss-3d-engine\.min\.js/, 'Three.js engine must stay lazy-loaded, not in app.js');
  assert.match(wrangler, /"!\/src\/vendor\/\*"/);

  const viewerJs = readFileSync(new URL('../src/boss-viewer-3d.js', import.meta.url), 'utf8');
  assert.match(viewerJs, /function enterSplash\(/);
  assert.match(viewerJs, /function exitSplash\(/);
  assert.match(viewerJs, /function setSplash\(/);
  assert.match(viewerJs, /splashing:\s*splashActive/);

  const modelsPageJs = readFileSync(new URL('../src/models-page.js', import.meta.url), 'utf8');
  assert.match(modelsPageJs, /playBtn\.dataset\.pausedState !== pausedKey/, 'avoids rebuilding play/pause SVG on every animation tick');
  assert.match(modelsPageJs, /data-splash-toggle/);

  const modelsEmbedJs = readFileSync(new URL('../src/models-embed.js', import.meta.url), 'utf8');
  assert.match(modelsEmbedJs, /btn\.dataset\.pausedState !== pausedKey/, 'embed play/pause button avoids rebuilding SVG on every tick');

  assert.ok(LIGHTING_PRESETS[defaultLightingForExpansion('wrath', 'raid')]);
  assert.ok(LIGHTING_PRESETS[defaultLightingForExpansion('burning-crusade', 'raid')]);
  assert.ok(LIGHTING_PRESETS[defaultLightingForExpansion('cataclysm', 'raid')]);
  assert.ok(LIGHTING_PRESETS[defaultLightingForExpansion('midnight', 'raid')]);
});

test('all 227 raid audio tour boss portraits are packaged as transparent cutout WebP assets', () => {
  const dir = new URL('../src/audio-tours/art/', import.meta.url);
  const bossFiles = readdirSync(dir).filter(f => f.startsWith('boss-') && f.endsWith('.webp'));
  assert.ok(bossFiles.length >= 227, `Expected >=227 raid boss cutout assets, found ${bossFiles.length}`);
  const cuesSrc = readFileSync(new URL('../src/audio-tours-boss-cues.js', import.meta.url), 'utf8');
  assert.match(cuesSrc, /"kind":\s*"boss-cutout"/);
});

test('M2 glow combiner detection, PHYS gravity chain parsing, and viewer VFX/bloom/physics hooks', () => {
  // Dedicated glow shaders map to their emissive texture slot
  assert.deepEqual(getEmissiveTextureInfo({ shaderId: 7, textureCount: 2, textureCoordComboIndex: 0 }), { slot: 1, premultiplyAlpha: false });
  assert.deepEqual(getEmissiveTextureInfo({ shaderId: 19, textureCount: 2, textureCoordComboIndex: 0 }), { slot: 1, premultiplyAlpha: true });
  assert.deepEqual(getEmissiveTextureInfo({ shaderId: 32771, textureCount: 3, textureCoordComboIndex: 0 }), { slot: 2, premultiplyAlpha: true });
  assert.deepEqual(getEmissiveTextureInfo({ shaderId: 32774, textureCount: 2, textureCoordComboIndex: 0 }), { slot: 1, premultiplyAlpha: true });
  // Environment reflection shaders must NOT be treated as emissive glow maps
  assert.equal(getEmissiveTextureInfo({ shaderId: 32768, textureCount: 2, textureCoordComboIndex: 0 }), null);
  assert.equal(getEmissiveTextureInfo({ shaderId: 14, textureCount: 2, textureCoordComboIndex: 0 }), null);
  assert.equal(getEmissiveTextureInfo({ shaderId: 7, textureCount: 1, textureCoordComboIndex: 0 }), null);

  // Synthetic PFDC/PHYS buffer with 1 kinematic capsule body + 2 dynamic cape chain bodies + 2 joints
  const makeChunk = (tag, payload) => {
    const rev = tag.split('').reverse().join('');
    const hdr = Buffer.alloc(8);
    hdr.write(rev, 0, 4, 'ascii');
    hdr.writeUInt32LE(payload.length, 4);
    return Buffer.concat([hdr, payload]);
  };
  const caps = Buffer.alloc(28);
  caps.writeFloatLE(0, 0); caps.writeFloatLE(0, 4); caps.writeFloatLE(-0.1, 8);
  caps.writeFloatLE(0, 12); caps.writeFloatLE(0, 16); caps.writeFloatLE(0.2, 20);
  caps.writeFloatLE(0.15, 24);
  const shp2 = Buffer.alloc(32);
  shp2.writeInt16LE(1, 0); // capsule
  shp2.writeInt16LE(0, 2); // CAPS[0]
  const bdy4 = Buffer.alloc(48 * 3);
  // Body 0: kinematic bone 0 with capsule collider
  bdy4.writeUInt16LE(0, 0); bdy4.writeUInt16LE(0, 2);
  bdy4.writeUInt16LE(0, 16); bdy4.writeUInt16LE(1, 18);
  // Body 1: dynamic bone 1
  bdy4.writeUInt16LE(1, 48); bdy4.writeUInt16LE(1, 50);
  bdy4.writeFloatLE(0.7, 48 + 24); bdy4.writeFloatLE(1.0, 48 + 28); bdy4.writeFloatLE(6.0, 48 + 32); bdy4.writeFloatLE(6.0, 48 + 36);
  // Body 2: dynamic bone 2
  bdy4.writeUInt16LE(1, 96); bdy4.writeUInt16LE(2, 98);
  bdy4.writeFloatLE(0.6, 96 + 24); bdy4.writeFloatLE(1.0, 96 + 28); bdy4.writeFloatLE(6.0, 96 + 32); bdy4.writeFloatLE(6.0, 96 + 36);
  const join = Buffer.alloc(16 * 2);
  join.writeUInt32LE(0, 0); join.writeUInt32LE(1, 4); join.writeUInt16LE(1, 12); join.writeUInt16LE(0, 14);
  join.writeUInt32LE(1, 16); join.writeUInt32LE(2, 20); join.writeUInt16LE(1, 28); join.writeUInt16LE(0, 30);
  const shj2 = Buffer.alloc(124);
  shj2.writeFloatLE(42, 104); // maxConeAngle = 42 deg

  const physBuf = Buffer.concat([
    makeChunk('CAPS', caps),
    makeChunk('SHP2', shp2),
    makeChunk('BDY4', bdy4),
    makeChunk('JOIN', join),
    makeChunk('SHJ2', shj2),
  ]);
  const fakeM2 = {
    bones: [
      { index: 0, parentBone: -1, pivot: [0, 1.5, 0] },
      { index: 1, parentBone: 0, pivot: [0, 1.3, -0.2] },
      { index: 2, parentBone: 1, pivot: [0, 1.0, -0.5] },
    ],
    vertCount: 0,
  };
  const parsed = parsePhys(physBuf, fakeM2);
  assert.ok(parsed, 'parsePhys must parse valid PHYS/PFDC data');
  assert.equal(parsed.bones.length, 2);
  assert.equal(parsed.bones[0].boneName, 'bone_1');
  assert.equal(parsed.bones[0].maxAngleDeg, 42);
  assert.equal(parsed.bones[1].boneName, 'bone_2');
  assert.equal(parsed.colliders.length, 1);
  assert.equal(parsed.colliders[0].kind, 'capsule');
  assert.equal(parsed.colliders[0].radius, 0.15);

  // Verify viewer integrates quad-batch M2 particles, billboard bones, PHYS gravity, and transparent HDR bloom
  const viewerJs = readFileSync(new URL('../src/boss-viewer-3d.js', import.meta.url), 'utf8');
  assert.match(viewerJs, /function createBillboardBoneController\(/);
  assert.match(viewerJs, /function createM2PhysicsSystem\(/);
  assert.match(viewerJs, /function createTransparentBloomRenderer\(/);
  assert.match(viewerJs, /boneInverseByIndex/);
  assert.match(viewerJs, /m2Emissive === 'glowMap'/);
});

test('comic outline shader extrudes in view space using normalized thickness so bone-scaled weapon attachments do not turn black', () => {
  const viewerJs = readFileSync(new URL('../src/boss-viewer-3d.js', import.meta.url), 'utf8');
  assert.match(viewerJs, /normalMatrix \* objectNormal/);
  assert.match(viewerJs, /mvPosition\.xyz \+= viewNormal \* \(uThickness \* skinScale\)/);
  assert.match(viewerJs, /const outlineThickness = targetSpan \* 0\.0055;/);
  assert.match(viewerJs, /const outlineThickness = baseSpan \* 0\.0055;/);
  assert.doesNotMatch(viewerJs, /const outlineThickness = Math\.max\(0\.008, maxDim \* 0\.0055\);/);
});

test('3D overlay stage stays full-bleed absolute so the plinth and canvas are never clipped above the topbar', () => {
  const uiJs = readFileSync(new URL('../src/boss-viewer-3d-ui.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/boss-viewer-3d.css', import.meta.url), 'utf8');
  assert.doesNotMatch(
    uiJs,
    /stageHost\.style\.position\s*=/,
    'must not overwrite .boss-3d-overlay-stage position: absolute with inline position: relative',
  );
  assert.match(css, /\.boss-3d-overlay-stage\s*\{[^}]*position:\s*absolute;[^}]*inset:\s*0;/s);
  assert.match(css, /\.boss-3d-overlay-shell\s*\{[^}]*z-index:\s*1;/s);
});

test('M2 dual-texture mask combiners (m2Tex2) and opaque alpha stripping prevent wing quad & black-block artifacts', () => {
  // Dual-UV multiplicative combiners (Alysrazor wings 0x4014, Beledar runes 0x4011, Mod2xNA 0x4016, EdgeFade 0x8015 / 0x8021)
  assert.deepEqual(
    getMaskTextureInfo({ shaderId: 0x4014, textureCount: 2, textureCoordComboIndex: 0 }, { textureCoordCombos: [] }),
    { slot: 1, scale: 2.0, multiplyAlpha: true, uvSlot: 1 },
  );
  assert.deepEqual(
    getMaskTextureInfo({ shaderId: 0x4011, textureCount: 2, textureCoordComboIndex: 0 }, { textureCoordCombos: [] }),
    { slot: 1, scale: 1.0, multiplyAlpha: true, uvSlot: 1 },
  );
  assert.deepEqual(
    getMaskTextureInfo({ shaderId: 0x4016, textureCount: 2, textureCoordComboIndex: 0 }, { textureCoordCombos: [] }),
    { slot: 1, scale: 2.0, multiplyAlpha: false, uvSlot: 1 },
  );
  assert.deepEqual(
    getMaskTextureInfo({ shaderId: 0x8015, textureCount: 2, textureCoordComboIndex: 0 }, { textureCoordCombos: [] }),
    { slot: 1, scale: 2.0, multiplyAlpha: true, uvSlot: 1 },
  );
  assert.deepEqual(
    getMaskTextureInfo({ shaderId: 0x8021, textureCount: 2, textureCoordComboIndex: 0 }, { textureCoordCombos: [] }),
    { slot: 1, scale: 1.0, multiplyAlpha: true, uvSlot: 1 },
  );
  // Environment-map and single-texture batches must NOT be treated as dual-texture masks
  assert.equal(getMaskTextureInfo({ shaderId: 0x8000, textureCount: 2, textureCoordComboIndex: 0 }, { textureCoordCombos: [] }), null);
  assert.equal(getMaskTextureInfo({ shaderId: 0x8003, textureCount: 3, textureCoordComboIndex: 0 }, { textureCoordCombos: [] }), null);
  assert.equal(getMaskTextureInfo({ shaderId: 0x4014, textureCount: 1, textureCoordComboIndex: 0 }, { textureCoordCombos: [] }), null);
  assert.equal(
    getMaskTextureInfo({ shaderId: 0x4014, textureCount: 2, textureCoordComboIndex: 0 }, { textureCoordCombos: [0, -1] }),
    null,
  );

  // Viewer resolves & binds m2Tex2 on both standard and additive materials
  const viewerJs = readFileSync(new URL('../src/boss-viewer-3d.js', import.meta.url), 'utf8');
  assert.match(viewerJs, /async function resolveM2Tex2Materials\(/);
  assert.match(viewerJs, /uniform sampler2D uM2Tex2;/);
  assert.match(viewerJs, /diffuseColor\.a \*= clamp\(m2T2Sample\.a \* uM2Tex2Scale/);
  assert.match(viewerJs, /totalEmissiveRadiance \*= m2T2Rgb;/);

  // Converter strips alpha for opaque BLP2 materials and uses the golden Hallowfall Beledar skybox crystal (5151911)
  const converterJs = readFileSync(new URL('../scripts/wow-m2-to-glb.mjs', import.meta.url), 'utf8');
  assert.match(converterJs, /stripAlpha = false/);
  const showcaseManifest = readFileSync(new URL('../src/showcase-3d-manifest.js', import.meta.url), 'utf8');
  assert.match(showcaseManifest, /"beledar":\s*\{[^}]*"m2FileDataId":5151911/);
});

test('visual audit regressions: comic thin-sheet discard, bloom/particle safety, framing, plinth yaw/uplight, and embed lighting', () => {
  const viewerJs = readFileSync(new URL('../src/boss-viewer-3d.js', import.meta.url), 'utf8');
  const plinthRendererJs = readFileSync(new URL('../src/plinth-renderer.js', import.meta.url), 'utf8');
  const plinthManifestJs = readFileSync(new URL('../src/plinths-manifest.js', import.meta.url), 'utf8');
  const embedJs = readFileSync(new URL('../src/models-embed.js', import.meta.url), 'utf8');

  // Comic outline discards inverted-normal back-facing sheets (dragon wing membranes / hair cards) & clamps Z
  assert.match(viewerJs, /if \(vFrontFacingNormal > 0\.12\) discard;/);
  assert.match(viewerJs, /viewNormal\.z = min\(viewNormal\.z, -0\.15\);/);

  // Particle color linearization & alpha-blended SrcAlpha=OneFactor (prevents bloom blow-out on smoke)
  assert.match(viewerJs, /function srgbChannelToLinear\(/);
  assert.match(viewerJs, /blendSrcAlpha:\s*bInfo\.isAlphaBlend\s*\?\s*THREE\.OneFactor\s*:\s*THREE\.ZeroFactor/);

  // Transparent bloom WebGL2 float guard & capped premultiplied surface recovery
  assert.match(viewerJs, /EXT_color_buffer_float/);
  assert.match(viewerJs, /min\(sc\.rgb,\s*vec3\(a \* 1\.8\)\)/);

  // Aspect-aware framing, weapon/quadruped auto-yaw, grounded pedestal foot spans, and rim shader normal/typo fixes
  assert.match(viewerJs, /const isWeaponShape =/);
  assert.match(viewerJs, /const isLongCreature =/);
  assert.match(viewerJs, /const halfTanH = halfTanV \* aspect;/);
  assert.match(viewerJs, /footSpanX/);
  assert.match(viewerJs, /vec3 nrm = normalize\(normal\);/);
  assert.doesNotMatch(viewerJs, /mat\.userData\?\._rimUniforms/);

  // Plinth contact shadow behind glow rings, yawOffset rotation, additive color zeroing, and Horde spike clearance
  assert.match(plinthRendererJs, /contactShadow\.renderOrder = -1;/);
  assert.match(plinthRendererJs, /spec\.yawOffset/);
  assert.match(plinthRendererJs, /m2Blend === 'add'[\s\S]{0,200}mat\.color\.setRGB\(0, 0, 0\)/);
  assert.match(plinthManifestJs, /id:\s*'horde-citadel'[\s\S]{0,200}yawOffset:\s*-0\.42/);

  // Embed preserves curated lighting when &lighting= is omitted
  assert.match(embedJs, /const lightingExplicit = params\.has\('lighting'\);/);
});

test('calibrated model heights: starships, monuments, Titan Pantheon, and DB2-scaled bosses reflect true in-game scale and survive stale remote manifest merges', async () => {
  const { mergeRemoteManifestEntries } = await import('../src/boss-viewer-3d.js');

  // Starships & colossal monuments must never report miniature pet/prop M2 heights (<50m)
  for (const slug of ['the-fel-hammer', 'the-exodar', 'the-genedar', 'tempest-keep', 'the-vindicaar', 'the-xenedar']) {
    const entry = showcase3DManifest[slug];
    assert.ok(entry?.height >= 150, `${slug} starship should be >= 150m tall, got ${entry?.height}`);
    assert.ok(entry?.hv >= 2, `${slug} should carry calibrated height version marker`);
  }
  assert.ok(showcase3DManifest['acherus'].height >= 100, 'Acherus necropolis should be >= 100m tall');
  assert.ok(showcase3DManifest['dark-portal'].height >= 50, 'The Dark Portal should be >= 50m tall');
  assert.ok(showcase3DManifest['naxxramas'].height >= 100, 'Naxxramas should be >= 100m tall');

  // Titan Pantheon & Sargeras share consistent colossal scale (>= 20m)
  for (const titan of ['amanthul', 'eonar', 'norgannon', 'khazgoroth', 'golganneth', 'aggramar', 'sargeras']) {
    assert.ok(showcase3DManifest[titan].height >= 20, `${titan} should be >= 20m tall, got ${showcase3DManifest[titan].height}`);
  }

  // DB2-scaled iconic raid/dungeon bosses (Archimonde, Mana Devourer, Tortos, Lich King, Vexamus, Corborus)
  assert.ok(boss3DManifest['1581'].height >= 30, 'Archimonde (Hyjal) should be >= 30m tall');
  assert.ok(boss3DManifest['1818'].height >= 9, 'Mana Devourer should be >= 9m tall (not 0.5m)');
  assert.ok(boss3DManifest['825'].height >= 30, 'Tortos should be >= 30m tall');
  assert.ok(boss3DManifest['1636'].height >= 5, 'The Lich King should be >= 5m tall');
  assert.ok(boss3DManifest['2509'].height < 10, 'Vexamus should be scaled down by ModelScale=0.2 (< 10m)');
  assert.ok(boss3DManifest['110'].height >= 8, 'Corborus should not be shrunk to 0.6m');

  // Stale remote R2 manifest without hv must NOT overwrite local calibrated heights/radii
  const local = {
    'the-fel-hammer': { file: 'showcase/the-fel-hammer.glb', height: 160, radius: 293.543, hv: 2, sizeBytes: 218816 },
    '1581': {
      file: 'bosses/1581.glb',
      height: 32.352,
      radius: 21.1,
      hv: 2,
      models: [{ index: 1, height: 12.5, radius: 7.2 }],
    },
  };
  mergeRemoteManifestEntries(local, {
    'the-fel-hammer': { file: 'showcase/the-fel-hammer.glb', height: 0.762, radius: 1.398, sizeBytes: 218816, lighting: 'fel' },
    '1581': {
      file: 'bosses/1581.glb',
      height: 2.696,
      radius: 1.758,
      models: [{ index: 1, height: 2.5, radius: 1.44 }],
    },
    'new-remote-ship': { file: 'showcase/new-remote-ship.glb', height: 180, radius: 120 },
  });
  assert.equal(local['the-fel-hammer'].height, 160);
  assert.equal(local['the-fel-hammer'].radius, 293.543);
  assert.equal(local['the-fel-hammer'].lighting, 'fel');
  assert.equal(local['1581'].height, 32.352);
  assert.equal(local['1581'].models[0].height, 12.5);
  assert.equal(local['new-remote-ship'].height, 180);

  // Newer remote manifest with hv >= 2 updates cleanly
  mergeRemoteManifestEntries(local, {
    'the-fel-hammer': { file: 'showcase/the-fel-hammer.glb', height: 175, radius: 310, hv: 2 },
  });
  assert.equal(local['the-fel-hammer'].height, 175);
});

test('parsePhys preserves >85° SHJ2/SHOJ cones, 116B SHOJ stride, REV2 hinges, zero-spring gravity & skips PRS2', async () => {
  const { parsePhys } = await import('../scripts/wow-m2-to-glb.mjs');

  const makeChunk = (tag, payload) => {
    const hdr = Buffer.alloc(8);
    hdr.write(tag.split('').reverse().join(''), 0, 4, 'ascii');
    hdr.writeUInt32LE(payload.length, 4);
    return Buffer.concat([hdr, payload]);
  };

  // Build 6 bodies: 0=kinematic head, 1=SHJ2 hair root (120° cone, 0Hz), 2=SHJ2 hair child (80°, 0Hz),
  // 3=REV2 coat flap (-90..0°, 0Hz), 4=WLJ3 spring tendril (5Hz), 5=PRS2 prismatic stone plate (must skip)
  const bdyBuf = Buffer.alloc(6 * 48);
  const writeBody = (idx, type, boneIdx) => {
    const o = idx * 48;
    bdyBuf.writeUInt16LE(type, o);
    bdyBuf.writeUInt16LE(boneIdx, o + 2);
    bdyBuf.writeFloatLE(1.0, o + 24); // drag
    bdyBuf.writeFloatLE(1.0, o + 28); // gravityScale
    bdyBuf.writeFloatLE(6.0, o + 32); // linearDamping
    bdyBuf.writeFloatLE(6.0, o + 36); // angularDamping
    bdyBuf.writeFloatLE(0.5, o + 40); // windScale
  };
  writeBody(0, 0, 0);
  writeBody(1, 1, 1);
  writeBody(2, 1, 2);
  writeBody(3, 1, 3);
  writeBody(4, 1, 4);
  writeBody(5, 1, 5);

  // 2 SHOJ records at exact 116-byte stride (verifying stride 116, not 120)
  const shojBuf = Buffer.alloc(2 * 116);
  shojBuf.writeFloatLE(120, 0 * 116 + 104); // cone=120°
  shojBuf.writeFloatLE(0, 0 * 116 + 112);   // motorFrequencyHz=0
  shojBuf.writeFloatLE(90, 1 * 116 + 104);  // cone=90° on 2nd entry (would corrupt if stride were 120)
  shojBuf.writeFloatLE(0, 1 * 116 + 112);

  // 1 REV2 record (120B): lower=-90°, upper=0°, hz=0
  const rev2Buf = Buffer.alloc(120);
  rev2Buf.writeFloatLE(-90, 96);
  rev2Buf.writeFloatLE(0, 100);
  rev2Buf.writeFloatLE(0, 108);

  // 1 WLJ3 record (116B): freq=5Hz
  const wlj3Buf = Buffer.alloc(116);
  wlj3Buf.writeFloatLE(5, 96);

  // 5 JOIN records (16B each)
  const joinBuf = Buffer.alloc(5 * 16);
  const writeJoin = (idx, b1, b2, jType, jIdx) => {
    const o = idx * 16;
    joinBuf.writeUInt32LE(b1, o);
    joinBuf.writeUInt32LE(b2, o + 4);
    joinBuf.writeUInt16LE(jType, o + 12);
    joinBuf.writeUInt16LE(jIdx, o + 14);
  };
  writeJoin(0, 0, 1, 1, 0); // SHOJ #0 -> bone 1 (120°)
  writeJoin(1, 1, 2, 1, 1); // SHOJ #1 -> bone 2 (90°)
  writeJoin(2, 0, 3, 3, 0); // REV2 #0 -> bone 3 (90°)
  writeJoin(3, 0, 4, 2, 0); // WLJ3 #0 -> bone 4 (spring 5Hz)
  writeJoin(4, 0, 5, 4, 0); // PRS2 #0 -> bone 5 (prismatic -> skipped)

  const physBuf = Buffer.concat([
    makeChunk('BDY4', bdyBuf),
    makeChunk('SHOJ', shojBuf),
    makeChunk('REV2', rev2Buf),
    makeChunk('WLJ3', wlj3Buf),
    makeChunk('JOIN', joinBuf),
  ]);

  const fakeM2 = {
    vertCount: 0,
    bones: [
      { parentBone: -1, pivot: [0, 1.9, 0.08] },
      { parentBone: 0, pivot: [0, 2.23, -0.07] },
      { parentBone: 1, pivot: [0, 2.37, -0.15] },
      { parentBone: 0, pivot: [0.1, 1.0, 0] },
      { parentBone: 0, pivot: [-0.1, 1.5, 0] },
      { parentBone: 0, pivot: [0, 2.5, 0] },
    ],
  };

  const parsed = parsePhys(physBuf, fakeM2);
  assert.ok(parsed && Array.isArray(parsed.bones));
  const byBone = new Map(parsed.bones.map(b => [b.boneIndex, b]));

  assert.equal(byBone.get(1)?.maxAngleDeg, 120, 'Hair root SHOJ 120° cone must not be clamped to 85°');
  assert.equal(byBone.get(1)?.stiffness, 0, 'Zero-Hz SHOJ must have 0 return-to-bind-pose stiffness');
  assert.equal(byBone.get(2)?.maxAngleDeg, 90, 'Second SHOJ record must read cleanly at 116-byte stride');
  assert.equal(byBone.get(3)?.maxAngleDeg, 90, 'REV2 hinge [-90°, 0°] must parse full 90° swing');
  assert.equal(byBone.get(3)?.stiffness, 0, 'Zero-Hz REV2 hinge must have 0 return spring');
  assert.ok((byBone.get(4)?.stiffness ?? 0) > 0.5, 'WLJ3 5Hz spring weld must preserve spring stiffness');
  assert.equal(byBone.has(5), false, 'PRS2 prismatic linear-slide joint must be excluded from rotational pendulum solver');
});

test('boss-viewer-3d physics solver preserves paused gravity poses, full cone limits, and pre-bounds settling', () => {
  const src = readFileSync(new URL('../src/boss-viewer-3d.js', import.meta.url), 'utf8');
  assert.match(src, /clamp\(Number\.isFinite\(rawMaxDeg\) \? rawMaxDeg : 48, 0, 175\)/, 'Cone limit must support up to 175°');
  assert.match(src, /Number\.isFinite\(rawStiff\) \? clamp\(rawStiff, 0, 0\.65\) : 0\.0/, 'Zero stiffness must not fall back to 0.14');
  assert.match(src, /applyLastSolved\(\)/, 'Paused / reduced-motion frames must re-apply settled gravity pose');
  assert.match(src, /clampDirToCone\(/, 'Anti-parallel straight-up hair must clamp cleanly via deterministic axis');
});

test('Compare Mode supports True 1:1 / Fitted scale, In-Game / Natural heights, 3D ruler, symmetric plinths, animation sync & URL deep-links', () => {
  const viewerSrc = readFileSync(new URL('../src/boss-viewer-3d.js', import.meta.url), 'utf8');
  const pageJs = readFileSync(new URL('../src/models-page.js', import.meta.url), 'utf8');
  const pageHtml = readFileSync(new URL('../scripts/models-page.js', import.meta.url), 'utf8');
  const cssSrc = readFileSync(new URL('../src/models.css', import.meta.url), 'utf8');

  // Viewer Compare Mode engine guarantees
  assert.match(viewerSrc, /function createCompareHeightRuler\(/, '3D studio height ruler helper must exist');
  assert.match(viewerSrc, /function setCompareScaleMode\(/, 'True 1:1 / Fitted toggle must be exposed');
  assert.match(viewerSrc, /function setCompareHeightSource\(/, 'In-Game / Natural height source toggle must be exposed');
  assert.match(viewerSrc, /function setCompareRulerVisible\(/, '3D height ruler visibility toggle must be exposed');
  assert.match(viewerSrc, /function syncCompareClip\(/, 'Compare model animations must sync with primary clip changes');
  assert.match(viewerSrc, /particleSystem\?\.setWorldTransform\(pScale, x1\)/, 'Primary particles must rescale & track offset in Compare Mode');
  assert.match(viewerSrc, /primaryFootSpan \* pScale \* 0\.54/, 'Primary and compare plinths must use symmetric footSpan math');
  assert.match(viewerSrc, /compareFootSpan \* cScale \* 0\.54/, 'Compare plinth must use identical footSpan math');

  // Models page UI & accessible toolbar + URL deep-links
  assert.match(pageHtml, /role="toolbar" focusgroup="toolbar wrap"/, 'Compare toolbar must use role="toolbar" with focusgroup');
  assert.match(pageHtml, /data-compare-scale="true"/, 'Compare toolbar must include True 1:1 toggle');
  assert.match(pageHtml, /data-compare-hsrc="natural"/, 'Compare toolbar must include Natural mesh scale toggle');
  assert.match(pageHtml, /data-compare-ruler-toggle/, 'Compare toolbar must include 3D Ruler toggle');
  assert.match(pageJs, /writeComparison\(url\.searchParams, state\)/, 'Location and shared links use the same comparison settings');
  assert.match(pageJs, /focusGroup' in HTMLElement\.prototype/, 'Compare toolbar must guard roving-tabindex fallback behind focusGroup feature detection');
  assert.match(cssSrc, /\.models-compare-actions \.models-chip-btn\[aria-pressed="true"\]/, 'Toggled toolbar state must be styled from aria-pressed');
});

test('3D turntable models default to Ready stance with Stand/Idle fallback and expose mobile collapsible controls', async () => {
  const { DEFAULT_TURNTABLE_CLIPS, pickDefaultTurntableClip } = await import('../src/boss-viewer-3d.js');
  assert.deepEqual(DEFAULT_TURNTABLE_CLIPS, ['ready', 'stand', 'idle']);

  // Prefers Ready over Stand when both exist
  assert.equal(
    pickDefaultTurntableClip([{ name: 'Stand' }, { name: 'Attack' }, { name: 'Ready' }])?.name,
    'Ready',
  );
  // Falls back to Stand when Ready is absent (e.g. starships, weapons, monuments)
  assert.equal(
    pickDefaultTurntableClip([{ name: 'Attack' }, { name: 'Stand' }])?.name,
    'Stand',
  );
  // Falls back to Idle or first clip
  assert.equal(
    pickDefaultTurntableClip([{ name: 'Walk' }, { name: 'IdleLoop' }])?.name,
    'IdleLoop',
  );
  assert.equal(
    pickDefaultTurntableClip([{ name: 'Roar' }])?.name,
    'Roar',
  );
  assert.equal(pickDefaultTurntableClip([]), null);

  // Overlay dialog mobile UI hooks in index.html, boss-viewer-3d-ui.js, and boss-viewer-3d.css
  const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(indexHtml, /id="boss-3d-dock"/);
  assert.match(indexHtml, /data-3d-action="toggle-controls"[^>]*aria-expanded="false"[^>]*aria-controls="boss-3d-dock"/);
  assert.match(indexHtml, /data-3d-action="close-controls"/);
  assert.match(indexHtml, /class="boss-3d-mobile-bar"/);

  const uiJs = readFileSync(new URL('../src/boss-viewer-3d-ui.js', import.meta.url), 'utf8');
  assert.match(uiJs, /overlayDialog\.dataset\.mobileControls\s*=\s*openState\s*\?\s*'open'\s*:\s*'closed'/);
  assert.match(uiJs, /setMobileControlsOpen\(false\)/);
  assert.match(uiJs, /entranceClip\s*=\s*'Ready'/);
  assert.match(uiJs, /idleClip\s*=\s*'Ready'/);

  const css = readFileSync(new URL('../src/boss-viewer-3d.css', import.meta.url), 'utf8');
  assert.match(css, /\.boss-3d-mobile-bar/);
  assert.match(css, /\[data-mobile-controls="open"\]/);
});
