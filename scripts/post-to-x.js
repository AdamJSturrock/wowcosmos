#!/usr/bin/env node
import { runScheduledXPost, selectScheduledPost } from '../server/x-poster.js';

const args = process.argv.slice(2);
const flagValue = name => {
  const prefix = `--${name}=`;
  const found = args.find(arg => arg.startsWith(prefix));
  return found ? found.slice(prefix.length) : null;
};
const hasFlag = name => args.includes(`--${name}`);

const previewDays = Number(flagValue('preview') || 0);
const kind = flagValue('kind');
const id = flagValue('id');
const dateArg = flagValue('date');
const origin = flagValue('origin') || process.env.SITE_ORIGIN || 'https://wowcosmos.com';
const live = hasFlag('live');

function printPost(label, post) {
  console.log(`\n━━━ ${label} (${post.weightedLength}/280 chars) ━━━`);
  console.log(post.text);
}

if (previewDays > 0) {
  const start = dateArg ? new Date(dateArg) : new Date();
  for (let offset = 0; offset < previewDays; offset++) {
    const day = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + offset));
    const iso = day.toISOString().slice(0, 10);
    printPost(`${iso} 09:00 UTC · Region`, selectScheduledPost({ kind: 'region', date: day, origin }));
    printPost(`${iso} 18:00 UTC · Audio Tour`, selectScheduledPost({ kind: 'tour', date: day, origin }));
  }
  process.exit(0);
}

const targetDate = dateArg ? new Date(dateArg) : new Date();
if (!kind && !live) {
  const iso = targetDate.toISOString().slice(0, 10);
  printPost(`${iso} 09:00 UTC · Region (dry-run)`, selectScheduledPost({ kind: 'region', date: targetDate, origin, id }));
  printPost(`${iso} 18:00 UTC · Audio Tour (dry-run)`, selectScheduledPost({ kind: 'tour', date: targetDate, origin, id }));
  process.exit(0);
}

const result = await runScheduledXPost({
  date: targetDate,
  env: process.env,
  origin,
  kind: kind || undefined,
  id: id || null,
  dryRun: !live,
});

printPost(`${result.post.kind.toUpperCase()} · ${result.status}`, result.post);
if (result.status === 'skipped-missing-credentials') {
  console.error('\nMissing X API credentials. Set X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, and X_ACCESS_TOKEN_SECRET.');
  process.exit(1);
}
if (result.response) {
  console.log('\nX API response:', JSON.stringify(result.response, null, 2));
}
