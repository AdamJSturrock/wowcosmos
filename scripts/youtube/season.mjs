#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { generateVideoQueue } from './lib/catalog.mjs';
import { buildLoreVideos } from './lib/lore-catalog.mjs';
import { LEAD_MS, SLOT_MS, YEAR_MS, planReleaseSlots } from './lib/release-calendar.mjs';
import { EXPORT_ROOT, loadQueue, saveQueue } from './lib/paths.mjs';

const args = process.argv.slice(2);
const flag = key => args.find(arg => arg.startsWith(`--${key}=`))?.slice(key.length + 3);
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', dateStyle: 'short' });
const now = Date.now();
let queue = loadQueue();
const allow = Number(flag('daily-limit') ?? 10);
if (!Number.isInteger(allow) || allow < 1 || allow > 100) throw new Error('Daily limit must be an integer from 1 to 100.');

function aggregate(items) {
  const keys = {
    trailer: 'trailer', 'short-single': 'shortSingle', 'short-gauntlet': 'shortGauntlet',
    'video-daily': 'videoDaily', 'video-ranked': 'videoRanked',
    'lore-short': 'loreShort', 'lore-tour': 'loreTour', 'lore-event': 'loreEvent',
  };
  const counts = { total: items.length };
  for (const item of items) {
    const key = keys[item.format] ?? item.format;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

if (args.includes('--prepare') || args.includes('--preview-season')) {
  const generated = generateVideoQueue({
    singleShortsCount: 1000, gauntletShortsCount: 120,
    dailyVideosCount: 900, rankedVideosCount: 520,
  });
  const previous = queue?.items ?? [];
  const quizSignatures = new Set();
  function quizSignature(item) {
    return [item.format, item.variant, ...item.rounds.map(round => round.id).sort()].join('|');
  }
  for (const item of previous) if (!item.source) quizSignatures.add(quizSignature(item));
  const byId = new Map(previous.map(item => [item.id, item]));
  for (const item of [...generated.items, ...buildLoreVideos()]) {
    if (byId.has(item.id)) continue;
    if (!item.source) {
      const signature = quizSignature(item);
      if (quizSignatures.has(signature)) continue;
      quizSignatures.add(signature);
    }
    byId.set(item.id, item);
  }
  const items = [...byId.values()];
  const start = flag('start') ? Date.parse(flag('start')) : queue?.season?.start
    ? Date.parse(queue.season.start) : Math.ceil((now + LEAD_MS) / SLOT_MS) * SLOT_MS;
  if (!Number.isFinite(start) || start % SLOT_MS !== 0) throw new Error('Season start must align with a three-hour UTC slot.');
  const end = start + YEAR_MS;
  const slots = planReleaseSlots(items, { start, end, now: start - LEAD_MS });
  const available = items.filter(item => item.status === 'pending' || item.status === 'rendered');
  if (!queue?.season && slots.length !== 2920) throw new Error(`Only ${slots.length} of 2920 launch slots can be filled.`);
  queue = {
    ...generated, ...queue, items, summary: aggregate(items),
    season: { start: new Date(start).toISOString(), end: new Date(end).toISOString() },
  };
  if (args.includes('--prepare')) saveQueue(queue);
  console.log(JSON.stringify({
    season: queue.season, summary: queue.summary, slots: slots.length,
    available: { shorts: available.filter(i => i.meta.isShort).length, regular: available.filter(i => !i.meta.isShort).length },
    first: slots.slice(0, 10), last: slots.at(-1),
  }, null, 2));
  process.exit(0);
}

if (!queue?.season) throw new Error('Prepare the season before planning uploads.');
const uploadedToday = queue.items.flatMap(item => [item, ...(item.replacedUploads ?? [])])
  .filter(item => item.uploadedAt && today.format(new Date(item.uploadedAt)) === today.format(now)).length;
const bufferDays = Number(flag('buffer-days') ?? 30);
if (!Number.isFinite(bufferDays) || bufferDays <= 0) throw new Error('Buffer days must be positive.');
const plan = planReleaseSlots(queue.items, {
  now, start: Date.parse(queue.season.start),
  end: Math.min(Date.parse(queue.season.end), now + bufferDays * 86400000),
  limit: Math.max(0, allow - uploadedToday),
});

if (!args.includes('--publish')) {
  console.log(JSON.stringify(plan, null, 2));
  process.exit(0);
}

const approvedPlanPath = flag('plan');
if (!approvedPlanPath) throw new Error('Pass --plan with the saved output from the render planning step.');
const approvedPlan = JSON.parse(fs.readFileSync(approvedPlanPath, 'utf8'));
const comparable = entries => entries.map(({ id, publishAt }) => ({ id, publishAt }));
if (JSON.stringify(comparable(plan)) !== JSON.stringify(comparable(approvedPlan))) {
  throw new Error('The release plan changed during rendering. Make a new plan before publishing.');
}
const next = plan.filter(job => {
  const item = queue.items.find(i => i.id === job.id);
  return item.status === 'rendered' && fs.existsSync(path.resolve(EXPORT_ROOT, item.outputPath));
});
if (next.length !== plan.length) throw new Error('The release plan contains unfinished renders.');

const upload = path.join(path.dirname(fileURLToPath(import.meta.url)), 'upload-youtube.mjs');
for (const slot of next) {
  const before = loadQueue().items.find(item => item.id === slot.id);
  if (before?.status !== 'rendered') throw new Error(`Queue status changed for ${slot.id}.`);
  const result = spawnSync(process.execPath, [
    upload, `--id=${slot.id}`, `--publish-at=${slot.publishAt}`, '--privacy=public', '--playlists',
  ], { stdio: 'inherit' });
  const after = loadQueue().items.find(item => item.id === slot.id);
  if (result.status !== 0 || after?.status !== 'uploaded' || after.scheduledPublishAt !== slot.publishAt) {
    throw new Error(`Stopped at ${slot.id}. Check YouTube and the queue before retrying.`);
  }
}
