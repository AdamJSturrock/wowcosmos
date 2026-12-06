import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { getBossLore, getModelLore, getShowcaseLore } from '../src/model-lore.js';
import {
  bossIdToSlug,
  canonicalModelEntries,
  canonicalSlugForModelParam,
  resolveModelPathSlug,
  slugToBossId,
} from '../src/model-slugs.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('every showcase and boss 3D model has rich lore and zero em-dashes', () => {
  for (const slug of Object.keys(showcase3DManifest)) {
    const info = getShowcaseLore(slug);
    assert.ok(info && info.lore && info.lore.length >= 100, `showcase ${slug} has lore`);
    assert.ok(info.title, `showcase ${slug} has title`);
    assert.ok(info.faction, `showcase ${slug} has faction`);
    assert.ok(info.origin, `showcase ${slug} has origin`);
    assert.ok(info.era, `showcase ${slug} has era`);
    assert.ok(info.wiki, `showcase ${slug} has wiki`);
    assert.doesNotMatch(info.lore, /—/, `showcase ${slug} lore has no em-dash`);
  }

  for (const bossId of Object.keys(boss3DManifest)) {
    const info = getBossLore(bossId);
    assert.ok(info && info.lore && info.lore.length >= 40, `boss ${bossId} has lore`);
    assert.ok(info.era, `boss ${bossId} has era`);
    assert.ok(info.wiki, `boss ${bossId} has wiki`);
    assert.doesNotMatch(info.lore, /—/, `boss ${bossId} lore has no em-dash`);
  }

  assert.ok(getModelLore('frostmourne')?.lore.length >= 100);
  assert.ok(getModelLore('boss-1636')?.lore.length >= 100);
});

test('model-slugs generates unique collision-free canonical slugs for all 1,268 models and resolves aliases', () => {
  const slugs = canonicalModelEntries.map(e => e.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'all canonical slugs are unique');
  assert.equal(bossIdToSlug.size, Object.keys(boss3DManifest).length);
  assert.equal(slugToBossId.size, Object.keys(boss3DManifest).length);

  assert.equal(canonicalSlugForModelParam('boss-1636'), 'the-lich-king');
  assert.equal(canonicalSlugForModelParam('1636'), 'the-lich-king');
  assert.equal(canonicalSlugForModelParam('arthas-menethil'), 'arthas-lich-king');
  assert.equal(canonicalSlugForModelParam('lich-king'), 'arthas-lich-king');
  assert.equal(canonicalSlugForModelParam('vindicaar'), 'the-vindicaar');

  const resolvedBoss = resolveModelPathSlug('the-lich-king');
  assert.equal(resolvedBoss?.kind, 'boss');
  assert.equal(resolvedBoss?.bossId, '1636');
  assert.equal(resolvedBoss?.isCanonical, true);

  const resolvedNonCanon = resolveModelPathSlug('boss-1636');
  assert.equal(resolvedNonCanon?.slug, 'the-lich-king');
  assert.equal(resolvedNonCanon?.isCanonical, false);

  assert.equal(resolveModelPathSlug('embed'), null);
  assert.equal(resolveModelPathSlug('embed-docs'), null);
});

test('src/models-dossier.json covers every canonical model with lore, metadata, and valid related slugs', () => {
  const dossierPath = path.join(ROOT, 'src', 'models-dossier.json');
  const dossiers = JSON.parse(fs.readFileSync(dossierPath, 'utf8'));
  const canonSet = new Set(canonicalModelEntries.map(e => e.slug));
  assert.equal(Object.keys(dossiers).length, canonicalModelEntries.length);

  for (const item of canonicalModelEntries) {
    const d = dossiers[item.slug];
    assert.ok(d, `dossier exists for ${item.slug}`);
    assert.ok(d.lore && d.lore.length >= 40, `dossier lore exists for ${item.slug}`);
    assert.ok(d.file, `dossier GLB file exists for ${item.slug}`);
    assert.ok(Array.isArray(d.related), `related array exists for ${item.slug}`);
    for (const rel of d.related) {
      assert.ok(canonSet.has(rel.s), `${item.slug} related slug ${rel.s} is canonical`);
    }
  }
});
