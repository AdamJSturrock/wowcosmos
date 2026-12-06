import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { BOSS_3D_BASE_URL, BOSS_3D_MANIFEST_URL, boss3DManifest, getBoss3DEntry, hasBoss3DModel } from '../src/boss-3d-manifest.js';
import { SHOWCASE_3D_BASE_URL, showcase3DManifest, getShowcase3DEntry } from '../src/showcase-3d-manifest.js';
import { defaultLightingForExpansion, LIGHTING_PRESETS, resolveBoss3DModel, resolveShowcase3DModel } from '../src/boss-viewer-3d.js';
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
