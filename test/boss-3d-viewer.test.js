import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { BOSS_3D_BASE_URL, BOSS_3D_MANIFEST_URL, boss3DManifest, getBoss3DEntry, hasBoss3DModel } from '../src/boss-3d-manifest.js';
import { defaultLightingForExpansion, LIGHTING_PRESETS } from '../src/boss-viewer-3d.js';
import { instanceCatalog } from '../src/instances-data.js';

test('3D boss manifest maps verified flagship bosses to live R2 models with valid metadata', () => {
  assert.equal(BOSS_3D_BASE_URL, 'https://models.wowcosmos.com');
  assert.equal(BOSS_3D_MANIFEST_URL, 'https://models.wowcosmos.com/manifest.json');

  const allBossIds = new Set();
  for (const inst of instanceCatalog) {
    for (const boss of inst.bosses || []) allBossIds.add(String(boss.id));
  }

  const keys = Object.keys(boss3DManifest);
  assert.ok(keys.length >= 20, `Expected >=20 flagship 3D boss models, got ${keys.length}`);
  for (const id of keys) {
    assert.ok(allBossIds.has(id), `3D manifest boss ID ${id} does not exist in instances-data.js`);
    const entry = getBoss3DEntry(id);
    assert.ok(entry && hasBoss3DModel(id), `getBoss3DEntry failed for ${id}`);
    assert.match(entry.file, /^bosses\/\d+\.glb$/);
    assert.ok(entry.sizeBytes > 10_000, `Suspiciously small GLB for ${id}: ${entry.sizeBytes}`);
    assert.ok(Array.isArray(entry.animations) && entry.animations.length >= 1, `Missing animations for ${id}`);
    assert.ok(typeof entry.splashClip === 'string' && entry.splashClip.length > 0, `Missing splashClip for ${id}`);
    assert.ok(typeof entry.splashTime === 'number' && entry.splashTime >= 0, `Invalid splashTime for ${id}`);
  }
});

test('3D boss viewer keeps initial page load 0 KB and wires vendor engine, overlay dialog, and R2 static rules', () => {
  assert.ok(existsSync(new URL('../src/vendor/boss-3d-engine.min.js', import.meta.url)), 'Missing bundled Three.js ESM engine');

  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const appJs = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const wrangler = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');

  assert.match(html, /href="\/src\/boss-viewer-3d\.css"/);
  assert.match(html, /id="boss-3d-overlay" class="boss-3d-overlay" closedby="any"/);
  assert.doesNotMatch(html, /boss-3d-engine\.min\.js/, 'Three.js engine must stay lazy-loaded, not in index.html');
  assert.doesNotMatch(appJs, /boss-3d-engine\.min\.js/, 'Three.js engine must stay lazy-loaded, not in app.js');
  assert.match(wrangler, /"!\/src\/vendor\/\*"/);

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
