import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { showcase3DManifest, getShowcase3DEntry } from '../src/showcase-3d-manifest.js';
import {
  CATALOG_SHARDS_BASE_URL,
  CATALOG_SHARD_TOTAL_ENTRIES,
  catalogShardsManifest,
  shardIdForModelSlug,
  shardIdsForCategory,
} from '../src/catalog-shards-manifest.js';
import { renderModelsPage } from '../scripts/models-page.js';
import { loadCatalogShard } from '../src/boss-viewer-3d.js';
import { showcaseRowKey, visibleShardCount } from '../src/model-catalog-counts.js';

test('Phase 5 showcase expansion includes missing era variants, Elemental Lords, Legendary Weapons, Relics & Airships', () => {
  const required = [
    'murozond', 'uther-forsworn', 'ysera-ardenweald', 'ysera-nightmare', 'kalecgos-dragon',
    'neptulon', 'therazane', 'the-arbiter', 'pelagos-arbiter',
    'ebyssian', 'sabellian', 'vyranoth',
    'lady-liadrin', 'arator', 'orweyna', 'moira-thaurissan', 'gazlowe',
    'grommash-hellscream', 'varok-saurfang', 'durotan', 'bwonsamdi', 'queen-talanji',
    'chen-stormstout', 'emperor-shaohao', 'baroness-draka',
    'shadowmourne', 'valanyr', 'dragonwrath', 'thoridal', 'fangs-of-the-father',
    'raeshalare', 'naszuro', 'taeshalach', 'scythe-of-the-unmaker', 'remornia',
    'gavel-of-the-first-arbiter', 'helm-of-domination', 'dark-heart',
    'oribos', 'icecrown-citadel', 'the-sunwell',
    'the-skybreaker', 'orgrims-hammer', 'horde-zeppelin', 'fel-reaver', 'dark-iron-steam-tank',
  ];
  for (const slug of required) {
    assert.ok(showcase3DManifest[slug], `Expected ${slug} in showcase3DManifest`);
    const entry = getShowcase3DEntry(slug);
    assert.ok(entry?.url?.startsWith('https://models.wowcosmos.com/'), `Missing R2 URL for ${slug}`);
  }
  for (const removed of ['torghast', 'torghast-tower', 'karazhan-tower', 'karazhan']) {
    assert.equal(getShowcase3DEntry(removed), null, `Removed model ${removed} must not resolve`);
  }
});

test('sharded catalog index resolves shard IDs by slug prefix and category cleanly', () => {
  assert.equal(CATALOG_SHARDS_BASE_URL, 'https://models.wowcosmos.com');
  assert.ok(Object.keys(catalogShardsManifest).length >= 2, 'Expected populated R2 catalog shards');
  assert.ok(CATALOG_SHARD_TOTAL_ENTRIES > 100, `Expected >100 sharded catalog entries, got ${CATALOG_SHARD_TOTAL_ENTRIES}`);

  if (catalogShardsManifest['world-bosses']) {
    assert.equal(shardIdForModelSlug('wb-2329'), 'world-bosses');
    assert.ok(shardIdsForCategory('world-boss').includes('world-bosses'));
  }
  if (catalogShardsManifest.artifacts) {
    assert.equal(shardIdForModelSlug('artifact-2'), 'artifacts');
    assert.ok(shardIdsForCategory('artifact').includes('artifacts'));
    assert.ok(catalogShardsManifest.artifacts.count >= 36, 'Expected all 36 Legion Artifact Weapons');
    assert.ok(catalogShardsManifest.artifacts.variantCount >= 200, 'Expected ~216 Artifact Appearance Sets');
  }
  if (catalogShardsManifest.mounts) {
    assert.equal(shardIdForModelSlug('mount-304'), 'mounts');
    assert.ok(shardIdsForCategory('mount').includes('mounts'));
  }
  if (catalogShardsManifest.pets) {
    assert.equal(shardIdForModelSlug('pet-42'), 'pets');
    assert.ok(shardIdsForCategory('pet').includes('pets'));
  }
  if (catalogShardsManifest.rares) {
    assert.equal(shardIdForModelSlug('rare-1234'), 'rares');
    assert.ok(shardIdsForCategory('rare').includes('rares'));
  }

  // Validate local shard JSONs when present
  for (const [id, meta] of Object.entries(catalogShardsManifest)) {
    const localFp = new URL(`../data/catalog-shards/${id}.json`, import.meta.url);
    if (!existsSync(localFp)) continue;
    const json = JSON.parse(readFileSync(localFp, 'utf8'));
    assert.equal(json.count, meta.count, `Shard ${id} count mismatch`);
    const showcased = new Set(Object.values(showcase3DManifest).map(showcaseRowKey));
    const newRows = Object.values(json.entries).filter(entry => !showcased.has(showcaseRowKey(entry)));
    assert.equal(visibleShardCount(meta), newRows.length, `Shard ${id} changed the visible model count`);
    for (const [slug, entry] of Object.entries(json.entries)) {
      assert.ok(slug.startsWith(meta.prefix), `Shard ${id} slug ${slug} missing prefix ${meta.prefix}`);
      assert.match(entry.file, /^catalog\/(cdi|artifacts)\/[^/]+\.glb$/);
      assert.ok(entry.sizeBytes > 1_000, `Suspiciously small GLB in ${id}/${slug}: ${entry.sizeBytes}`);
    }
  }
});

test('/models/ static HTML page exposes sharded category tabs and updated model counts', () => {
  const html = renderModelsPage('https://wowcosmos.com');
  assert.match(html, /data-cat-filter="world-boss"/);
  assert.match(html, /data-cat-filter="mount"/);
  if (catalogShardsManifest.artifacts?.count > 0) {
    assert.match(html, /data-cat-filter="artifact"/);
  }
  if (catalogShardsManifest.pets?.count > 0) {
    assert.match(html, /data-cat-filter="pet"/);
  }
  if (catalogShardsManifest.rares?.count > 0) {
    assert.match(html, /data-cat-filter="rare"/);
  }
});

test('a malformed catalog response is retried while valid rows in a partial shard remain available', async (t) => {
  const valid = { name: 'Critter', category: 'pet', file: 'catalog/cdi/critter.glb' };
  const recovered = { name: 'Kitten', category: 'pet', file: 'catalog/cdi/kitten.glb' };
  const responses = [
    { entries: [{ name: 'Unexpected array' }] },
    { entries: { 'pet-1': valid, 'pet-2': null, 'pet-3': { name: 'Missing file', file: 1 } } },
    { entries: { 'pet-1': valid, 'pet-2': recovered } },
  ];
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json(responses.shift()));
  assert.deepEqual((await loadCatalogShard('pets')).entries, {});
  const partial = await loadCatalogShard('pets');
  assert.deepEqual(partial.entries, { 'pet-1': valid });
  assert.equal(partial.incomplete, true);
  const complete = await loadCatalogShard('pets');
  assert.deepEqual(complete.entries, { 'pet-1': valid, 'pet-2': recovered });
  assert.equal(complete.incomplete, false);
  assert.equal((await loadCatalogShard('pets')).entries, complete.entries);
  assert.equal(mock.mock.callCount(), 3);
});

test('a hung catalog response is released so a retry can fetch the recovered shard', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let started;
  let firstSignal;
  const bodyStarted = new Promise(resolve => { started = resolve; });
  const valid = { 'rare-1': { name: 'Rare creature', category: 'rare' } };
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({ entries: valid }));
  fetchMock.mock.mockImplementationOnce(async (_url, opts) => {
    firstSignal = opts.signal;
    return {
      ok: true,
      json() {
        started();
        return new Promise(() => {});
      },
    };
  });
  const pending = loadCatalogShard('rares');
  await bodyStarted;
  t.mock.timers.tick(8000);
  assert.deepEqual((await pending).entries, {});
  assert.equal(firstSignal.aborted, true);
  assert.deepEqual((await loadCatalogShard('rares')).entries, valid);
  assert.equal(fetchMock.mock.callCount(), 2);
});
