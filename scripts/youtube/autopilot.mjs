#!/usr/bin/env node
// One-command daily autopilot for WoWCosmos @wowcosmosatlas:
//   1. Ensures the 400+ video queue exists (creates it if missing)
//   2. Renders the next N pending videos (Shorts + 16:9 challenges)
//   3. Uploads up to N rendered videos staggered evenly across the next 24h!
//
// Usage:
//   npm run youtube:autopilot
//   node scripts/youtube/autopilot.mjs --daily-limit=5 --schedule-hours=4 --privacy=public
//   node scripts/youtube/autopilot.mjs --daily-limit=4 --render-only

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadQueue } from './lib/paths.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flagVal = (name, fallback) => {
  const prefix = `--${name}=`;
  const found = args.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
};
const hasFlag = (name) => args.includes(`--${name}`);

const dailyLimit = Number(flagVal('daily-limit', '5'));
const scheduleHours = Number(flagVal('schedule-hours', '4'));
const privacy = flagVal('privacy', 'public');
const renderOnly = hasFlag('render-only');
const dryRun = hasFlag('dry-run');
const origin = flagVal('origin', null);

function runNode(scriptName, scriptArgs) {
  const res = spawnSync(process.execPath, [path.join(__dirname, scriptName), ...scriptArgs], {
    stdio: 'inherit',
  });
  if (res.status !== 0) {
    process.exit(res.status || 1);
  }
}

if (!loadQueue()) {
  console.log('[autopilot] Step 1/3: Generating 400+ video queue...');
  runNode('plan-queue.mjs', []);
}

const queue = loadQueue();
const alreadyReady = queue.items.filter((i) => i.status === 'rendered').length;
const needToRender = Math.max(0, dailyLimit - alreadyReady);

if (needToRender > 0) {
  console.log(`[autopilot] Step 2/3: Rendering ${needToRender} video(s) (${alreadyReady} already ready)...`);
  const renderArgs = [`--count=${needToRender}`];
  if (origin) renderArgs.push(`--origin=${origin}`);
  runNode('render-videos.mjs', renderArgs);
} else {
  console.log(`[autopilot] Step 2/3: ${alreadyReady} rendered videos already waiting — skipping render.`);
}

if (renderOnly) {
  console.log('[autopilot] --render-only set. Stopping before upload.');
  process.exit(0);
}

console.log(`[autopilot] Step 3/3: Uploading up to ${dailyLimit} video(s) (staggered every ${scheduleHours}h)...`);
const uploadArgs = [
  `--limit=${dailyLimit}`,
  `--privacy=${privacy}`,
  `--schedule-hours=${scheduleHours}`,
  '--playlists',
];
if (dryRun) uploadArgs.push('--dry-run');
runNode('upload-youtube.mjs', uploadArgs);
