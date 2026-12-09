#!/usr/bin/env node
// Build or refresh the deterministic 400+ YouTube Shorts & 16:9 Video queue
// while preserving any existing rendered/uploaded statuses.

import { generateVideoQueue } from './lib/catalog.mjs';
import { withRoundChapters } from './lib/chapters.mjs';
import { QUEUE_PATH, loadQueue, saveQueue } from './lib/paths.mjs';

const args = process.argv.slice(2);
const numFlag = (name, fallback) => {
  const prefix = `--${name}=`;
  const found = args.find((a) => a.startsWith(prefix));
  if (!found) return fallback;
  const n = Number(found.slice(prefix.length));
  return Number.isFinite(n) ? n : fallback;
};
const hasFlag = (name) => args.includes(`--${name}`);

const singleShortsCount = numFlag('shorts', 260);
const gauntletShortsCount = numFlag('gauntlets', 64);
const dailyVideosCount = numFlag('daily', 48);
const rankedVideosCount = numFlag('ranked', 32);
const includeTrailer = !hasFlag('no-trailer');
const reset = hasFlag('reset');

console.log('Generating WoWCosmos Boss Quiz YouTube Factory queue...');
const fresh = generateVideoQueue({
  singleShortsCount,
  gauntletShortsCount,
  dailyVideosCount,
  rankedVideosCount,
  includeTrailer,
});

const existing = reset ? null : loadQueue();
if (existing && Array.isArray(existing.items)) {
  const byId = new Map(existing.items.map((item) => [item.id, item]));
  let preserved = 0;
  for (const item of fresh.items) {
    const prev = byId.get(item.id);
    if (!prev) continue;
    if (prev.status === 'rendered' || prev.status === 'uploaded') {
      item.status = prev.status;
      item.renderedAt = prev.renderedAt || item.renderedAt;
      item.uploadedAt = prev.uploadedAt || item.uploadedAt;
      item.youtubeVideoId = prev.youtubeVideoId || item.youtubeVideoId;
      item.youtubeUrl = prev.youtubeUrl || item.youtubeUrl;
      item.scheduledPublishAt = prev.scheduledPublishAt || item.scheduledPublishAt;
      if (prev.replacedUploads?.length) item.replacedUploads = prev.replacedUploads;
      if (prev.chapters?.length) {
        item.chapters = prev.chapters;
        item.meta.description = withRoundChapters(item.meta.description, item.chapters);
      }
      preserved++;
    }
  }
  console.log(`Preserved rendered/uploaded state for ${preserved} existing queue entries.`);
}

saveQueue(fresh);

const countsByVariant = {};
const countsByDiff = {};
for (const item of fresh.items) {
  countsByVariant[item.variant] = (countsByVariant[item.variant] || 0) + 1;
  countsByDiff[item.difficulty] = (countsByDiff[item.difficulty] || 0) + 1;
}

console.log(`\nQueue written to: ${QUEUE_PATH}`);
console.log('Summary:', JSON.stringify(fresh.summary, null, 2));
console.log('By Variant:', JSON.stringify(countsByVariant));
console.log('By Difficulty:', JSON.stringify(countsByDiff));
console.log('\nFirst 8 queued videos:');
for (const item of fresh.items.slice(0, 8)) {
  console.log(`  [${item.status.padEnd(8)}] ${item.id} (${item.aspect}) -> ${item.meta.title}`);
}
