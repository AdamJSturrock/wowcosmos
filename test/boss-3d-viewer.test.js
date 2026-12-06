import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { BOSS_3D_BASE_URL, BOSS_3D_MANIFEST_URL, boss3DManifest, getBoss3DEntry, hasBoss3DModel } from '../src/boss-3d-manifest.js';
import { SHOWCASE_3D_BASE_URL, showcase3DManifest, getShowcase3DEntry } from '../src/showcase-3d-manifest.js';
import { defaultLightingForExpansion, LIGHTING_PRESETS, resolveBoss3DModel, resolveShowcase3DModel } from '../src/boss-viewer-3d.js';
import { getEmissiveTextureInfo, parsePhys } from '../scripts/wow-m2-to-glb.mjs';
import { instanceCatalog } from '../src/instances-data.js';

test('3D boss manifest covers all 1,095 encounters + council sub-models on live R2 with valid metadata', async () => {
  assert.equal(BOSS_3D_BASE_URL, 'https://models.wowcosmos.com');
  assert.equal(BOSS_3D_MANIFEST_URL, 'https://models.wowcosmos.com/manifest.json');

  const allBossIds = new Set();
  for (const inst of instanceCatalog) {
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
