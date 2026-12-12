import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { EXPORT_ROOT, loadQueue, saveQueue } from './paths.mjs';

export function importSeasonRenders({ staging, snapshot, plan }) {
  const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
  const original = read(snapshot);
  const planned = new Set(read(plan).map(slot => slot.id));
  const rendered = read(path.join(staging, 'queue.json'));
  const workerById = new Map(rendered.items.map(job => [job.id, job]));
  const authoritative = loadQueue();
  const indexById = new Map(authoritative.items.map((job, index) => [job.id, index]));
  const jobs = [];
  for (const old of original.items) {
    const job = workerById.get(old.id);
    if (!planned.has(old.id) || !['pending', 'rendered'].includes(old.status)) {
      assert.deepEqual(job, old, `Unexpected worker edit to ${old.id}`);
      continue;
    }
    if (job.status !== 'rendered' || isDeepStrictEqual(job, old)) continue;
    assert.deepEqual(authoritative.items[indexById.get(old.id)], old, `Authoritative job changed during rendering: ${old.id}`);
    assert.equal(job.outputPath, old.outputPath);
    assert.equal(job.thumbnailPath, old.thumbnailPath);
    assert.equal(job.meta.title, old.meta.title);
    assert.equal(job.meta.playUrl, old.meta.playUrl);
    const sidecar = job.outputPath.replace(/\.mp4$/, '.meta.json');
    const meta = read(path.join(staging, sidecar));
    assert.equal(meta.id, job.id);
    assert.equal(meta.description, job.meta.description);
    assert.deepEqual(meta.chapters, job.chapters);
    const { streams } = JSON.parse(execFileSync('ffprobe', [
      '-v', 'error', '-show_entries', 'stream=codec_type,width,height,duration',
      '-of', 'json', path.join(staging, job.outputPath),
    ], { encoding: 'utf8' }));
    const video = streams.find(stream => stream.codec_type === 'video');
    const audio = streams.find(stream => stream.codec_type === 'audio');
    assert.equal(video?.width, old.width);
    assert.equal(video?.height, old.height);
    assert.ok(Math.abs(Number(video?.duration) - job.durationSec) < 0.5);
    assert.ok(Math.abs(Number(audio?.duration) - job.durationSec) < 0.5);
    const files = [job.outputPath, sidecar, job.thumbnailPath].filter(Boolean);
    for (const file of files) assert.ok(fs.statSync(path.join(staging, file)).size > 0);
    jobs.push({ job, files });
  }
  assert.deepEqual(loadQueue(), authoritative, 'Authoritative queue changed during the import.');
  for (const { job, files } of jobs) {
    for (const file of files) {
      const destination = path.join(EXPORT_ROOT, file);
      const temporary = destination + '.import-' + process.pid;
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.copyFileSync(path.join(staging, file), temporary);
      fs.renameSync(temporary, destination);
    }
    authoritative.items[indexById.get(job.id)] = job;
  }
  if (jobs.length) saveQueue(authoritative);
  return jobs.map(({ job }) => job.id);
}
