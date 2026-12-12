#!/usr/bin/env node
// Zero-dependency YouTube Data API v3 OAuth 2.0 + Resumable Video Uploader for @wowcosmosatlas.
//
// Commands / flags:
//   --auth                     One-time Google OAuth 2.0 sign-in (saves refresh token to data/youtube-auth/tokens.json)
//   --status                   Show queue progress & connected YouTube channel
//   --dry-run                  Preview titles, descriptions, URLs & publish schedule without uploading
//   --limit=5                  Max videos to upload in this run (default: 5; YouTube default free quota ≈ 6/day)
//   --privacy=public           public | unlisted | private (default: public; auto-uses private+publishAt when scheduled)
//   --schedule-hours=4         Stagger publishAt every N hours (0 = publish immediately; default: 0)
//   --start-in-hours=1         Hours from now for first scheduled publishAt (default: 1)
//   --id=<videoId>             Upload one specific queue item ID
//   --format=<fmt>             Filter by format (trailer, short-single, short-gauntlet, video-daily, video-ranked)
//   --playlists                Auto-add uploaded videos to WoWCosmos Shorts / Full Challenges playlists
//   --allow-any-channel        Bypass safety check verifying channel ID matches @wowcosmosatlas

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFile } from 'node:child_process';
import {
  AUTH_DIR,
  CHANNEL_HANDLE,
  CHANNEL_URL,
  CLIENT_SECRET_PATH,
  EXPECTED_CHANNEL_ID,
  EXPORT_ROOT,
  TOKENS_PATH,
  loadQueue,
  saveQueue,
} from './lib/paths.mjs';

const SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/youtube',
];

const args = process.argv.slice(2);
const flagVal = (name, fallback = null) => {
  const prefix = `--${name}=`;
  const found = args.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
};
const hasFlag = (name) => args.includes(`--${name}`);

const doAuth = hasFlag('auth');
const doStatus = hasFlag('status');
const dryRun = hasFlag('dry-run');
const addPlaylists = hasFlag('playlists');
const allowAnyChannel = hasFlag('allow-any-channel');
const limit = Number(flagVal('limit', '5'));
const privacy = flagVal('privacy', 'public');
const scheduleHours = Number(flagVal('schedule-hours', '0'));
const startInHours = Number(flagVal('start-in-hours', '1'));
const targetId = flagVal('id', null);
const filterFormat = flagVal('format', null);
const exactPublishAt = flagVal('publish-at', null);
if (exactPublishAt && (!targetId || !(Date.parse(exactPublishAt) > Date.now()))) {
  throw new Error('--publish-at needs a single --id and a future publish time.');
}

function loadClientSecret() {
  if (!fs.existsSync(CLIENT_SECRET_PATH)) {
    console.error(`\nMissing Google OAuth client secret file:\n  ${CLIENT_SECRET_PATH}\n`);
    console.error('Quick 3-minute setup (see docs/YOUTUBE-FACTORY.md for step-by-step screenshots/notes):');
    console.error('  1. Open https://console.cloud.google.com/ -> create/select a project');
    console.error('  2. Enable "YouTube Data API v3" (APIs & Services -> Library)');
    console.error('  3. OAuth consent screen -> External -> Add your Google account as a Test User');
    console.error('  4. Credentials -> Create Credentials -> OAuth client ID -> Application type: Desktop app');
    console.error(`  5. Download the JSON and save it to:\n     ${CLIENT_SECRET_PATH}`);
    console.error('  6. Run: npm run youtube:auth\n');
    process.exit(1);
  }
  const raw = JSON.parse(fs.readFileSync(CLIENT_SECRET_PATH, 'utf8'));
  const cfg = raw.installed || raw.web;
  if (!cfg?.client_id || !cfg?.client_secret) {
    throw new Error(`Invalid client_secret.json format at ${CLIENT_SECRET_PATH}`);
  }
  return cfg;
}

function loadTokens() {
  if (!fs.existsSync(TOKENS_PATH)) return null;
  return JSON.parse(fs.readFileSync(TOKENS_PATH, 'utf8'));
}

function saveTokens(tokens) {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  fs.writeFileSync(TOKENS_PATH, `${JSON.stringify(tokens, null, 2)}\n`, { mode: 0o600 });
}

function openBrowser(url) {
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const cmdArgs = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  execFile(cmd, cmdArgs, () => {});
}

async function runOAuthFlow() {
  const cfg = loadClientSecret();
  const server = http.createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const redirectUri = `http://127.0.0.1:${port}/oauth2callback`;

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', cfg.client_id);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', SCOPES.join(' '));
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('prompt', 'consent');

  console.log('\nOpening Google sign-in in your browser...');
  console.log(`IMPORTANT: When prompted to pick a YouTube channel/Brand Account, select **WoWCosmos (${CHANNEL_HANDLE})**!`);
  console.log(`\nIf the browser did not open automatically, visit:\n  ${authUrl.toString()}\n`);
  openBrowser(authUrl.toString());

  const code = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      server.close();
      reject(new Error('Timed out waiting for OAuth callback (5 minutes).'));
    }, 300000);

    server.on('request', (req, res) => {
      const u = new URL(req.url, redirectUri);
      if (u.pathname !== '/oauth2callback') {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const err = u.searchParams.get('error');
      const authCode = u.searchParams.get('code');
      if (err) {
        res.writeHead(400, { 'Content-Type': 'text/html' });
        res.end(`<h1>OAuth Error</h1><p>${err}</p>`);
        clearTimeout(timer);
        server.close();
        reject(new Error(`OAuth error: ${err}`));
        return;
      }
      if (!authCode) {
        res.writeHead(400);
        res.end('Missing code');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end('<h1>WoWCosmos YouTube Connected!</h1><p>You can close this tab and return to your terminal.</p>');
      clearTimeout(timer);
      server.close();
      resolve(authCode);
    });
  });

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: cfg.client_id,
      client_secret: cfg.client_secret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });
  const tokenJson = await tokenRes.json();
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(`Token exchange failed: ${JSON.stringify(tokenJson)}`);
  }

  const tokens = {
    access_token: tokenJson.access_token,
    refresh_token: tokenJson.refresh_token,
    scope: tokenJson.scope,
    token_type: tokenJson.token_type,
    expiry_date: Date.now() + (Number(tokenJson.expires_in || 3600) - 60) * 1000,
  };
  saveTokens(tokens);

  const ch = await fetchMyChannel(tokens.access_token);
  console.log('\n✓ Authenticated YouTube Channel:');
  console.log(`  Title:  ${ch.title}`);
  console.log(`  Handle: ${ch.customUrl || '(none)'}`);
  console.log(`  ID:     ${ch.id}`);
  if (ch.id !== EXPECTED_CHANNEL_ID) {
    console.warn(`\n⚠️  WARNING: Connected channel (${ch.id}) does not match expected ${CHANNEL_HANDLE} (${EXPECTED_CHANNEL_ID})!`);
    console.warn('   Re-run `npm run youtube:auth` and pick the WoWCosmos Brand Account, or pass --allow-any-channel.');
  } else {
    console.log(`\n✓ Verified exact match for ${CHANNEL_HANDLE} (${CHANNEL_URL})!`);
  }
}

async function getValidAccessToken() {
  const cfg = loadClientSecret();
  const tokens = loadTokens();
  if (!tokens?.refresh_token) {
    console.error('\nNo YouTube OAuth tokens found. Run `npm run youtube:auth` first.\n');
    process.exit(1);
  }
  if (tokens.access_token && tokens.expiry_date && Date.now() < tokens.expiry_date) {
    return tokens.access_token;
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: cfg.client_id,
      client_secret: cfg.client_secret,
      refresh_token: tokens.refresh_token,
      grant_type: 'refresh_token',
    }),
  });
  const json = await res.json();
  if (!res.ok || !json.access_token) {
    throw new Error(`Token refresh failed: ${JSON.stringify(json)}`);
  }
  tokens.access_token = json.access_token;
  tokens.expiry_date = Date.now() + (Number(json.expires_in || 3600) - 60) * 1000;
  saveTokens(tokens);
  return tokens.access_token;
}

async function fetchMyChannel(accessToken) {
  const res = await fetch(
    'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true',
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  const json = await res.json();
  if (!res.ok || !json.items?.length) {
    throw new Error(`Could not fetch authenticated channel: ${JSON.stringify(json)}`);
  }
  const ch = json.items[0];
  return {
    id: ch.id,
    title: ch.snippet?.title,
    customUrl: ch.snippet?.customUrl,
    videoCount: ch.statistics?.videoCount,
    subscriberCount: ch.statistics?.subscriberCount,
  };
}

async function uploadVideoResumable(accessToken, { filePath, meta, privacyStatus, publishAt }) {
  if (exactPublishAt && !publishAt) throw new Error('The required calendar slot was rejected.');
  const stat = fs.statSync(filePath);
  const statusObj = {
    privacyStatus: publishAt ? 'private' : privacyStatus,
    selfDeclaredMadeForKids: false,
  };
  if (publishAt) {
    statusObj.publishAt = publishAt;
  }

  const body = {
    snippet: {
      title: meta.title,
      description: meta.description,
      tags: meta.tags || [],
      categoryId: meta.categoryId || '20',
      defaultLanguage: 'en',
      defaultAudioLanguage: 'en',
    },
    status: statusObj,
  };

  // Step 1: Initiate resumable upload session
  const initRes = await fetch(
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(stat.size),
        'X-Upload-Content-Type': 'video/mp4',
      },
      body: JSON.stringify(body),
    },
  );
  if (!initRes.ok) {
    const errText = await initRes.text();
    const err = new Error(`Upload init failed (${initRes.status}): ${errText}`);
    err.status = initRes.status;
    err.isQuota = errText.includes('quotaExceeded') || errText.includes('uploadLimitExceeded');
    throw err;
  }
  const uploadUrl = initRes.headers.get('location');
  if (!uploadUrl) throw new Error('Missing resumable upload Location header.');

  // Step 2: Stream MP4 bytes to uploadUrl
  const mp4Buffer = fs.readFileSync(filePath);
  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Length': String(mp4Buffer.length),
      'Content-Type': 'video/mp4',
    },
    body: mp4Buffer,
  });
  const putJson = await putRes.json();
  if (!putRes.ok || !putJson.id) {
    const err = new Error(`Upload transfer failed (${putRes.status}): ${JSON.stringify(putJson)}`);
    err.isQuota = /quotaExceeded|uploadLimitExceeded/.test(JSON.stringify(putJson));
    throw err;
  }
  return putJson;
}

async function uploadThumbnail(accessToken, videoId, thumbPath) {
  if (!thumbPath || !fs.existsSync(thumbPath)) return;
  const img = fs.readFileSync(thumbPath);
  const res = await fetch(
    `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'image/png',
        'Content-Length': String(img.length),
      },
      body: img,
    },
  );
  if (!res.ok) {
    console.warn(`  [warn] Thumbnail upload skipped (${res.status}): ${(await res.text()).slice(0, 180)}`);
  } else {
    console.log(`  [thumb] Custom 16:9 thumbnail set on ${videoId}`);
  }
}

async function ensurePlaylist(accessToken, title, description, cache) {
  if (cache.has(title)) return cache.get(title);
  const listRes = await fetch(
    'https://www.googleapis.com/youtube/v3/playlists?part=snippet&mine=true&maxResults=50',
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (listRes.ok) {
    const listJson = await listRes.json();
    for (const pl of listJson.items || []) {
      cache.set(pl.snippet?.title, pl.id);
    }
    if (cache.has(title)) return cache.get(title);
  }
  const createRes = await fetch(
    'https://www.googleapis.com/youtube/v3/playlists?part=snippet,status',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        snippet: { title, description },
        status: { privacyStatus: 'public' },
      }),
    },
  );
  const created = await createRes.json();
  if (createRes.ok && created.id) {
    cache.set(title, created.id);
    return created.id;
  }
  return null;
}

async function addVideoToPlaylist(accessToken, playlistId, videoId) {
  if (!playlistId) throw new Error('Playlist could not be found or created.');
  const response = await fetch('https://www.googleapis.com/youtube/v3/playlistItems?part=snippet', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      snippet: {
        playlistId,
        resourceId: { kind: 'youtube#video', videoId },
      },
    }),
  });
  if (!response.ok) throw new Error('Playlist add failed (' + response.status + ').');
}

function printStatus(queue) {
  const byStatus = {};
  const byFormat = {};
  for (const item of queue.items) {
    byStatus[item.status] = (byStatus[item.status] || 0) + 1;
    byFormat[item.format] = byFormat[item.format] || { total: 0, rendered: 0, uploaded: 0 };
    byFormat[item.format].total++;
    if (item.status === 'rendered') byFormat[item.format].rendered++;
    if (item.status === 'uploaded') byFormat[item.format].uploaded++;
  }
  console.log(`\nWoWCosmos YouTube Factory Status (${CHANNEL_HANDLE} · ${CHANNEL_URL})`);
  console.log('Overall:', JSON.stringify(byStatus));
  console.log('By Format:', JSON.stringify(byFormat, null, 2));
  const ready = queue.items.filter((i) => i.status === 'rendered');
  console.log(`\nReady to upload (${ready.length}):`);
  for (const item of ready.slice(0, 10)) {
    console.log(`  - ${item.id} (${item.aspect}) -> ${item.meta.title}`);
  }
}

// ── Main ────────────────────────────────────────────────────────────────────
if (doAuth) {
  await runOAuthFlow();
  process.exit(0);
}

const queue = loadQueue();
if (!queue) {
  console.error('No queue found. Run `npm run youtube:plan` first.');
  process.exit(1);
}

if (doStatus) {
  printStatus(queue);
  if (fs.existsSync(TOKENS_PATH)) {
    try {
      const token = await getValidAccessToken();
      const ch = await fetchMyChannel(token);
      console.log(`\nConnected YouTube Channel: ${ch.title} (${ch.customUrl || ch.id}) · ${ch.videoCount} videos`);
    } catch (e) {
      console.log(`\nYouTube Auth: stored token could not refresh (${e.message})`);
    }
  } else {
    console.log('\nYouTube Auth: NOT YET CONNECTED (run `npm run youtube:auth`)');
  }
  process.exit(0);
}

const uploadCandidates = queue.items.filter((item) => {
  if (targetId && item.id !== targetId) return false;
  if (targetId && !exactPublishAt) return true;
  if (item.status !== 'rendered') return false;
  if (filterFormat && item.format !== filterFormat) return false;
  const mp4 = path.resolve(EXPORT_ROOT, item.outputPath);
  return fs.existsSync(mp4);
});

const batch = targetId ? uploadCandidates : uploadCandidates.slice(0, limit);
if (!batch.length) {
  console.log('No rendered videos ready to upload. Render some first with `npm run youtube:render`.');
  process.exit(0);
}

const nowMs = Date.now();
const computePublishAt = (idx) => {
  if (exactPublishAt) return exactPublishAt;
  if (scheduleHours <= 0) return null;
  const ms = nowMs + (startInHours + idx * scheduleHours) * 3600 * 1000;
  return new Date(ms).toISOString();
};

if (dryRun) {
  console.log(`\nDRY RUN — Would upload ${batch.length} video(s) to ${CHANNEL_HANDLE}:`);
  batch.forEach((item, i) => {
    const pub = computePublishAt(i);
    console.log(`\n━━━ [${i + 1}/${batch.length}] ${item.id} (${item.aspect}) ━━━`);
    console.log(`Title:       ${item.meta.title}`);
    console.log(`File:        ${path.resolve(EXPORT_ROOT, item.outputPath)}`);
    console.log(`Privacy:     ${pub ? `scheduled -> ${pub}` : privacy}`);
    console.log(`Play URL:    ${item.meta.playUrl}`);
    console.log(`Seed URL:    ${item.meta.challengeUrl}`);
    console.log(`Tags (${item.meta.tags.length}):   ${item.meta.tags.slice(0, 8).join(', ')}...`);
  });
  process.exit(0);
}

const accessToken = await getValidAccessToken();
const channel = await fetchMyChannel(accessToken);
console.log(`Authenticated as: ${channel.title} (${channel.customUrl || channel.id})`);
if (!allowAnyChannel && channel.id !== EXPECTED_CHANNEL_ID) {
  console.error(`\nSafety stop: authenticated channel (${channel.id}) does not match ${CHANNEL_HANDLE} (${EXPECTED_CHANNEL_ID}).`);
  console.error('Re-run `npm run youtube:auth` to pick WoWCosmos, or pass --allow-any-channel.\n');
  process.exit(1);
}

const playlistCache = new Map();
let uploadedCount = 0;

for (let i = 0; i < batch.length; i++) {
  const item = batch[i];
  const filePath = path.resolve(EXPORT_ROOT, item.outputPath);
  const publishAt = computePublishAt(i);

  console.log(`\n[${i + 1}/${batch.length}] Uploading ${item.id}: "${item.meta.title}"...`);
  try {
    const res = await uploadVideoResumable(accessToken, {
      filePath,
      meta: item.meta,
      privacyStatus: privacy,
      publishAt,
    });
    const vid = res.id;
    const url = item.meta.isShort
      ? `https://www.youtube.com/shorts/${vid}`
      : `https://www.youtube.com/watch?v=${vid}`;
    console.log(`  ✓ LIVE/QUEUED: ${url}${publishAt ? ` (scheduled ${publishAt})` : ` (${res.status?.privacyStatus})`}`);

    item.status = 'uploaded';
    item.youtubeVideoId = vid;
    item.youtubeUrl = url;
    item.uploadedAt = new Date().toISOString();
    const acceptedSchedule = res.status?.publishAt;
    item.scheduledPublishAt = acceptedSchedule ? new Date(acceptedSchedule).toISOString() : (exactPublishAt ? null : publishAt);
    saveQueue(queue);
    uploadedCount++;
    if (exactPublishAt && (res.status?.privacyStatus !== 'private' || Date.parse(acceptedSchedule) !== Date.parse(exactPublishAt))) {
      throw new Error('YouTube accepted the upload without confirming its required private schedule.');
    }

    if (!item.meta.isShort && item.thumbnailPath) {
      await uploadThumbnail(accessToken, vid, path.resolve(EXPORT_ROOT, item.thumbnailPath));
    }

    if (addPlaylists) {
      const plTitle = item.meta.playlist ?? (item.meta.isShort
        ? "Who's That Raid Boss?! — YouTube Shorts"
        : "Who's That Raid Boss?! — Full Silhouette Challenges");
      const plDesc = item.meta.playlist ? 'Explore the atlas at https://wowcosmos.com/'
        : "Play Who's That Raid Boss?! free in your browser at https://wowcosmos.com/boss-quiz/";
      try {
        const plId = await ensurePlaylist(accessToken, plTitle, plDesc, playlistCache);
        await addVideoToPlaylist(accessToken, plId, vid);
      } catch (playlistError) {
        console.warn('  [warn] ' + playlistError.message + ' Video ' + vid + ' remains uploaded.');
      }
    }
  } catch (err) {
    console.error(`  ✗ Upload error for ${item.id}:`, err.message);
    if (err.isQuota) {
      if (exactPublishAt) process.exitCode = 75;
      console.warn('\nYouTube reported an upload limit or API quota error.');
      console.warn('Progress has been saved. Run again tomorrow (or schedule via autopilot) to continue automatically!');
      break;
    }
    if (exactPublishAt) {
      process.exitCode = 1;
      break;
    }
  }
}

console.log(`\nUpload session complete: ${uploadedCount}/${batch.length} uploaded.`);
