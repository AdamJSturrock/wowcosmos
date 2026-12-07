import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import {
  atomicPublishDist,
  cleanupStaleStagingDirs,
  expectedDistPaths,
  verifyDist,
} from '../scripts/verify-dist.js';

async function materializeFakeDist(rootDir, { omit = new Set(), empty = new Set() } = {}) {
  const groups = expectedDistPaths();
  const all = [...new Set([
    ...groups.core,
    ...groups.socialAtlasAndSections,
    ...groups.socialLibrary,
    ...groups.socialTours,
    ...groups.tourPages,
    ...groups.tourArt,
  ])];
  await Promise.all(all.map(async rel => {
    if (omit.has(rel)) return;
    const full = join(rootDir, rel.slice(1));
    await mkdir(dirname(full), { recursive: true });
    await writeFile(full, empty.has(rel) ? '' : 'ok');
  }));
  return groups;
}

test('verifyDist succeeds when all expected dist files including tour social cards exist and are non-empty', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'wowcosmos-verify-dist-ok-'));
  try {
    const groups = await materializeFakeDist(temp);
    const summary = await verifyDist(temp);
    assert.equal(summary.socialToursCount, groups.socialTours.length);
    assert.equal(summary.socialLibraryCount, groups.socialLibrary.length);
    assert.equal(summary.socialAtlasAndSectionsCount, groups.socialAtlasAndSections.length);
    assert.ok(summary.socialToursCount >= 100, 'expects all tour social cards to be verified');
    assert.ok(summary.socialCount >= 900, 'expects all social cards to be verified');
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test('verifyDist fails with grouped breakdown when tour social cards are missing or empty', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'wowcosmos-verify-dist-bad-'));
  try {
    const omit = new Set(['/social/tours/index.png', '/social/tours/arthas-menethil.png']);
    const empty = new Set(['/social/tours/sylvanas-windrunner.png']);
    await materializeFakeDist(temp, { omit, empty });

    await assert.rejects(
      () => verifyDist(temp),
      err => {
        assert.match(err.message, /Incomplete dist build/);
        assert.equal(err.missing.length, 2);
        assert.equal(err.empty.length, 1);
        assert.equal(err.byGroup['/social/tours/*'], 3);
        return true;
      },
    );
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test('atomicPublishDist replaces existing dist atomically and removes backup directory', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'wowcosmos-atomic-publish-'));
  try {
    const target = join(temp, 'dist');
    const staging = join(temp, `.dist-staging-${process.pid}-1`);
    await mkdir(target, { recursive: true });
    await mkdir(staging, { recursive: true });
    await writeFile(join(target, 'marker.txt'), 'old');
    await writeFile(join(staging, 'marker.txt'), 'new');

    await atomicPublishDist(staging, target);

    assert.equal(await readFile(join(target, 'marker.txt'), 'utf8'), 'new');
    await assert.rejects(() => stat(staging));
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test('cleanupStaleStagingDirs removes dead-PID staging dirs while preserving active PID dirs', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'wowcosmos-stale-cleanup-'));
  try {
    const deadDir = join(temp, '.dist-staging-999999-123');
    const liveDir = join(temp, `.dist-staging-${process.pid}-456`);
    const distDir = join(temp, 'dist');
    await Promise.all([
      mkdir(deadDir, { recursive: true }),
      mkdir(liveDir, { recursive: true }),
      mkdir(distDir, { recursive: true }),
    ]);

    const removed = await cleanupStaleStagingDirs(temp);
    assert.deepEqual(removed, ['.dist-staging-999999-123']);
    await assert.rejects(() => stat(deadDir));
    assert.ok((await stat(liveDir)).isDirectory());
    assert.ok((await stat(distDir)).isDirectory());
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test('build-static.js stages builds atomically and verifies dist before publishing', async () => {
  const source = await readFile(new URL('../scripts/build-static.js', import.meta.url), 'utf8');
  assert.match(source, /\.dist-staging-\$\{process\.pid\}/);
  assert.match(source, /await verifyDist\(output\)/);
  assert.match(source, /await atomicPublishDist\(output, finalOutput\)/);
});
