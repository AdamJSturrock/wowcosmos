#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { generateVideoQueue } from './lib/catalog.mjs';
import { buildLoreVideos } from './lib/lore-catalog.mjs';
import { importSeasonRenders } from './lib/import-renders.mjs';
import { LEAD_MS, SLOT_MS, YEAR_MS, planReleaseSlots } from './lib/release-calendar.mjs';
import { EXPECTED_CHANNEL_ID, EXPORT_ROOT, TOKENS_PATH, loadQueue, saveQueue } from './lib/paths.mjs';

const args = process.argv.slice(2);
const flag = key => args.find(arg => arg.startsWith(`--${key}=`))?.slice(key.length + 3);
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', dateStyle: 'short' });
const now = Date.now();
let queue = loadQueue();
const allow = Number(flag('daily-limit') ?? 10);
if (!Number.isInteger(allow) || allow < 1 || allow > 100) throw new Error('Daily limit must be an integer from 1 to 100.');

function youtubeReader() {
  const { access_token } = JSON.parse(fs.readFileSync(TOKENS_PATH, 'utf8'));
  return async (resource, params) => {
    const url = new URL('https://www.googleapis.com/youtube/v3/' + resource);
    url.search = new URLSearchParams(params);
    const response = await fetch(url, { headers: { Authorization: 'Bearer ' + access_token }, signal: AbortSignal.timeout(10000) });
    const data = await response.json();
    if (!response.ok) throw new Error(resource + ' HTTP ' + response.status + ': ' + data.error?.message);
    return data;
  };
}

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
    season: { ...queue?.season, start: new Date(start).toISOString(), end: new Date(end).toISOString() },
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
if (flag('verify')) {
  const report = JSON.parse(fs.readFileSync(flag('verify'), 'utf8'));
  if (report.length > 100) throw new Error('Verify at most one daily batch at a time.');
  const uploads = report.map(slot => ({ slot, item: queue.items.find(job => job.id === slot.id) }));
  const youtube = youtubeReader();
  const known = uploads.map(({ item }) => item?.youtubeVideoId).filter(Boolean);
  const videos = [];
  for (let i = 0; i < known.length; i += 50) {
    const page = await youtube('videos', { part: 'snippet,status', id: known.slice(i, i + 50).join(',') });
    videos.push(...page.items);
  }
  const playlists = await youtube('playlists', { part: 'snippet', mine: 'true', maxResults: '50' });
  const results = [];
  for (const { slot, item } of uploads) {
    const video = videos.find(result => result.id === item?.youtubeVideoId);
    if (!video) {
      results.push({ id: slot.id, status: 'not verified' });
      continue;
    }
    if (video.snippet.channelId !== EXPECTED_CHANNEL_ID) throw new Error('Unexpected video channel.');
    const name = item.meta.playlist ?? (item.meta.isShort
      ? "Who's That Raid Boss?! — YouTube Shorts" : "Who's That Raid Boss?! — Full Silhouette Challenges");
    const playlist = playlists.items.find(entry => entry.snippet.title === name);
    const membership = playlist && await youtube('playlistItems', { part: 'contentDetails', playlistId: playlist.id, videoId: video.id });
    const correctTime = Date.parse(video.status.publishAt) === Date.parse(slot.publishAt)
      || (video.status.privacyStatus === 'public' && Math.abs(Date.parse(video.snippet.publishedAt) - Date.parse(slot.publishAt)) < 600000);
    results.push({
      id: video.id, url: item.youtubeUrl, title: video.snippet.title, privacy: video.status.privacyStatus,
      publishAt: video.status.publishAt ?? video.snippet.publishedAt, correctTime,
      playlist: membership?.items.some(entry => entry.contentDetails.videoId === video.id) ?? false,
      chapters: item.chapters?.length ?? 0,
      chaptersPresent: (item.chapters ?? []).every(chapter => video.snippet.description.includes(chapter)),
    });
  }
  console.log(JSON.stringify({ videos: results, remaining: queue.items.filter(item => item.status !== 'uploaded').length }, null, 2));
  if (results.some(video => !video.correctTime || !video.playlist || !video.chaptersPresent)) process.exitCode = 1;
  process.exit();
}
if (queue.season.inFlight) {
  const slot = queue.season.inFlight;
  if (!args.includes('--reconcile')) throw new Error(`Unconfirmed upload for ${slot.id}. Run --reconcile before starting another transfer.`);
  const item = queue.items.find(job => job.id === slot.id);
  const youtube = youtubeReader();
  const { items: channels } = await youtube('channels', { part: 'contentDetails', mine: 'true' });
  if (channels[0]?.id !== EXPECTED_CHANNEL_ID) throw new Error('Unexpected YouTube channel.');
  const recent = await youtube('playlistItems', {
    part: 'contentDetails', playlistId: channels[0].contentDetails.relatedPlaylists.uploads, maxResults: '50',
  });
  const ids = item.youtubeVideoId ? [item.youtubeVideoId] : recent.items.map(entry => entry.contentDetails.videoId);
  const videos = ids.length ? await youtube('videos', { part: 'snippet,status', id: ids.join(',') }) : { items: [] };
  const logged = new Set(queue.items.filter(job => job.id !== item.id).map(job => job.youtubeVideoId));
  const matches = videos.items.filter(video => !logged.has(video.id) && video.snippet.channelId === EXPECTED_CHANNEL_ID
    && video.snippet.title === item.meta.title && video.snippet.description === item.meta.description);
  const [confirmed] = matches;
  if (matches.length === 1 && (Date.parse(confirmed.status.publishAt) === Date.parse(slot.publishAt)
    || (confirmed.status.privacyStatus === 'public' && Math.abs(Date.parse(confirmed.snippet.publishedAt) - Date.parse(slot.publishAt)) < 600000))) {
    Object.assign(item, {
      status: 'uploaded', youtubeVideoId: confirmed.id,
      youtubeUrl: 'https://www.youtube.com/' + (item.meta.isShort ? 'shorts/' : 'watch?v=') + confirmed.id,
      uploadedAt: item.uploadedAt ?? slot.startedAt, scheduledPublishAt: slot.publishAt,
    });
    console.log(`Recovered the scheduled YouTube upload ${confirmed.id} for ${item.id}.`);
  } else if (matches.length === 0 && !item.youtubeVideoId && !recent.nextPageToken
    && now - Date.parse(slot.startedAt) >= 30 * 60000) {
    console.log(`The channel uploads playlist contains no match for ${item.id}; released the unconfirmed slot.`);
  } else {
    throw new Error(`Could not safely reconcile ${item.id}. Verify its upload and publish time in YouTube Studio.`);
  }
  delete queue.season.inFlight;
  saveQueue(queue);
  process.exit(0);
}
if (flag('import')) {
  if (!flag('snapshot') || !flag('plan')) throw new Error('Import requires --snapshot and --plan.');
  console.log(JSON.stringify(importSeasonRenders({ staging: flag('import'), snapshot: flag('snapshot'), plan: flag('plan') })));
  process.exit(0);
}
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
if (plan.length && next.length === 0) throw new Error('No videos in the release plan are ready.');
if (next.length < plan.length) console.warn(`Publishing ${next.length} of ${plan.length} planned videos with finished renders.`);

const upload = path.join(path.dirname(fileURLToPath(import.meta.url)), 'upload-youtube.mjs');
for (const slot of next) {
  const snapshot = loadQueue();
  const before = snapshot.items.find(item => item.id === slot.id);
  if (before?.status !== 'rendered') throw new Error(`Queue status changed for ${slot.id}.`);
  if (snapshot.season.inFlight) throw new Error('Another transfer is in progress.');
  snapshot.season.inFlight = { ...slot, startedAt: new Date().toISOString() };
  saveQueue(snapshot);
  const result = spawnSync(process.execPath, [
    upload, `--id=${slot.id}`, `--publish-at=${slot.publishAt}`, '--privacy=public', '--playlists',
  ], { stdio: 'inherit' });
  const updated = loadQueue();
  const after = updated.items.find(item => item.id === slot.id);
  if (result.status === 75 || (result.status === 0 && after?.status === 'uploaded' && after.scheduledPublishAt === slot.publishAt)) {
    delete updated.season.inFlight;
    saveQueue(updated);
  }
  if (result.status !== 0 || after?.status !== 'uploaded' || after.scheduledPublishAt !== slot.publishAt) {
    throw new Error(`Stopped at ${slot.id}. Check YouTube and the queue before retrying.`);
  }
}
