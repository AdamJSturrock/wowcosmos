#!/usr/bin/env node
// Build or refresh the deterministic 400+ YouTube Shorts & 16:9 Video queue
// while preserving any existing rendered/uploaded statuses.

import { generateVideoQueue } from './lib/catalog.mjs';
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
  const completed = existing.items.filter((item) => item.status === 'rendered' || item.status === 'uploaded');
  const byId = new Map(completed.map((item) => [item.id, item]));
  const plannedIds = new Set(fresh.items.map((item) => item.id));
  const retainedOutsidePlan = existing.items.filter((item) => !plannedIds.has(item.id)
    && (existing.season || byId.has(item.id)));
  fresh.createdAt = existing.createdAt ?? fresh.createdAt;
  if (existing.season) fresh.season = existing.season;
  fresh.items = [
    ...retainedOutsidePlan,
    ...fresh.items.map((item) => byId.get(item.id) ?? item),
  ];
  const summaryKeyByFormat = {
    trailer: 'trailer',
    'short-single': 'shortSingle',
    'short-gauntlet': 'shortGauntlet',
    'video-daily': 'videoDaily',
    'video-ranked': 'videoRanked',
    'lore-short': 'loreShort',
    'lore-tour': 'loreTour',
    'lore-event': 'loreEvent',
  };
  fresh.summary.total = fresh.items.length;
  for (const key of Object.values(summaryKeyByFormat)) fresh.summary[key] = 0;
  for (const item of fresh.items) {
    const key = summaryKeyByFormat[item.format];
    if (key) fresh.summary[key]++;
  }
  console.log(`Preserved ${completed.length} existing rendered/uploaded entries.`);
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
