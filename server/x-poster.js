import twitterText from 'twitter-text';
import { audioTours, voiceForTour } from '../src/audio-tours-data.js';
import { tourPath } from '../src/library-paths.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';

export const DEFAULT_X_ORIGIN = 'https://wowcosmos.com';
export const X_TWEET_ENDPOINT = 'https://api.x.com/2/tweets';
export const X_MAX_CHARS = 280;

const EPOCH_MS = Date.UTC(2026, 0, 1);
const DAY_MS = 86_400_000;

function seededShuffle(items, seed) {
  const list = [...items];
  let state = seed >>> 0;
  for (let i = list.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function xWeightedLength(text) {
  return twitterText.parseTweet(text).weightedLength;
}

function trimToLength(text, maxLength) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (xWeightedLength(clean) <= maxLength) return clean;
  const budget = maxLength - xWeightedLength('…');
  if (budget < 1) return '';
  const characters = Array.from(clean.normalize('NFC')).slice(0, budget);
  while (xWeightedLength(characters.join('')) > budget) characters.pop();
  const slice = characters.join('');
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > slice.length * 0.55 ? slice.slice(0, lastSpace) : slice;
  return cut.replace(/[,;:\-–—\s]+$/, '') + '…';
}

export function dayIndexForDate(date = new Date()) {
  const utcDay = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.max(0, Math.floor((utcDay - EPOCH_MS) / DAY_MS));
}

export function slotKindForCron(cron = '', date = new Date()) {
  if (typeof cron === 'string' && cron.trim()) {
    const parts = cron.trim().split(/\s+/);
    const hour = Number(parts[1]);
    if (Number.isFinite(hour)) return hour < 14 ? 'region' : 'tour';
  }
  return date.getUTCHours() < 14 ? 'region' : 'tour';
}

let cachedRegionPool;
export function regionPool() {
  if (!cachedRegionPool) {
    const eligible = canonicalSocialEntries().filter(entry => entry.hash && entry.title && entry.description);
    cachedRegionPool = seededShuffle(eligible, 0x574f5743);
  }
  return cachedRegionPool;
}

let cachedTourPool;
export function tourPool() {
  if (!cachedTourPool) {
    cachedTourPool = seededShuffle(audioTours, 0x544f5552);
  }
  return cachedTourPool;
}

const CONTEXT_HASHTAG_RULES = [
  [/arthas|lich king|icecrown|frostmourne/i, '#LichKing'],
  [/illidan|black temple|demon hunter/i, '#Illidan'],
  [/sylvanas|forsaken|undercity/i, '#Sylvanas'],
  [/thrall|frostwolf|orgrimmar/i, '#Thrall'],
  [/anduin|stormwind/i, '#Stormwind'],
  [/bronzebeard|ironforge|khaz algar|dorn/i, '#TheWarWithin'],
  [/northrend|wrath|dragonblight|howling fjord|storm peaks/i, '#Northrend'],
  [/outland|hellfire|nagrand|shattrath|burning crusade/i, '#Outland'],
  [/pandaria|jade forest|kun-lai|vale of eternal/i, '#Pandaria'],
  [/broken isles|suramar|argus|legion/i, '#Legion'],
  [/cataclysm|vashj|neptulon|deepholm|maelstrom|firelands|skywall/i, '#Cataclysm'],
  [/kul tiras|zandalar|battle for azeroth/i, '#BattleForAzeroth'],
  [/shadowlands|oribos|ardenweald|revendreth|bastion|maldraxxus|the maw\b/i, '#Shadowlands'],
  [/dragon isles|dragonflight|valdrakken|thaldraszus/i, '#Dragonflight'],
  [/quel'?thalas|silvermoon|eversong|midnight|voidstorm|harandar/i, '#Midnight'],
  [/draenor|warlords/i, '#Draenor'],
  [/classic/i, '#ClassicWoW'],
  [/forever/i, '#WoWForever'],
  [/kalimdor|ashenvale|hyjal|silithus|teldrassil/i, '#Kalimdor'],
  [/eastern kingdoms|lordaeron|tirisfal|stratholme|elwynn|karazhan/i, '#EasternKingdoms'],
  [/k'aresh|k’aresh|great dark beyond|cosmos|nether|white lady|blue child/i, '#GreatDarkBeyond'],
];

function pickContextTags(text, maxTags = 2) {
  const tags = [];
  for (const [pattern, tag] of CONTEXT_HASHTAG_RULES) {
    if (pattern.test(text) && !tags.includes(tag)) {
      tags.push(tag);
      if (tags.length >= maxTags) break;
    }
  }
  return tags;
}

export function hashtagsForRegion(entry) {
  const context = `${entry.title} ${entry.kicker || ''} ${entry.expansionName || ''} ${entry.hash || ''}`;
  const specific = pickContextTags(context, 2);
  const tags = ['#WorldOfWarcraft', ...specific];
  if (tags.length < 3) tags.push('#Azeroth');
  if (tags.length < 4 && !tags.includes('#Warcraft')) tags.push('#Warcraft');
  return tags.slice(0, 4);
}

export function hashtagsForTour(tour) {
  const context = `${tour.title} ${tour.character || ''} ${tour.regionLabel || ''} ${tour.summary || ''}`;
  const specific = pickContextTags(context, 1);
  const tags = ['#WorldOfWarcraft', '#WoWLore', '#AudioTour', ...specific];
  return [...new Set(tags)].slice(0, 4);
}

function fitPost({ header, body, url, hashtags }) {
  const tagLine = hashtags.join(' ');
  const footer = `\n\n${url}\n${tagLine}`;
  const headerPart = `${header}\n\n`;
  const fixedLength = xWeightedLength(headerPart + footer);
  const availableBody = X_MAX_CHARS - fixedLength;

  if (availableBody >= 40) {
    const trimmedBody = trimToLength(body, availableBody);
    return `${headerPart}${trimmedBody}${footer}`;
  }

  // Fallback: drop one hashtag if header is unusually long
  const compactTags = hashtags.slice(0, 2).join(' ');
  const compactFooter = `\n\n${url}\n${compactTags}`;
  const compactAvailable = X_MAX_CHARS - xWeightedLength(headerPart + compactFooter);
  const trimmedBody = trimToLength(body, compactAvailable);
  return `${headerPart}${trimmedBody}${compactFooter}`;
}

export function composeRegionPost(entry, origin = DEFAULT_X_ORIGIN, variantIndex = 0) {
  const url = new URL(socialPath(entry), origin).href;
  const era = entry.expansionName ? ` (${entry.expansionName})` : '';
  const headers = [
    `🗺️ Atlas Spotlight: ${entry.title}${era}`,
    `✨ Explore ${entry.title} on WoWCosmos`,
    `🧭 Destination of the Day: ${entry.title}`,
    `🌌 Charting ${entry.title}${era}`,
  ];
  const header = headers[Math.abs(variantIndex) % headers.length];
  const hashtags = hashtagsForRegion(entry);
  const text = fitPost({ header, body: entry.description, url, hashtags });
  return {
    kind: 'region',
    id: entry.key || entry.cardKey,
    title: entry.title,
    url,
    hashtags,
    text,
    weightedLength: xWeightedLength(text),
  };
}

export function composeTourPost(tour, origin = DEFAULT_X_ORIGIN, variantIndex = 0) {
  const url = new URL(tourPath(tour.id), origin).href;
  const voice = voiceForTour(tour);
  const headers = [
    `🎧 Audio Tour: ${tour.title}`,
    `🎙️ Listen & Explore: ${tour.title}`,
    `🗺️ Guided Audio Tour · ${tour.title}`,
    `✨ Tonight’s Audio Tour: ${tour.title}`,
  ];
  const header = headers[Math.abs(variantIndex) % headers.length];
  const body = `${tour.summary} Narrated by ${voice.shortName} (${tour.durationLabel}).`;
  const hashtags = hashtagsForTour(tour);
  const text = fitPost({ header, body, url, hashtags });
  return {
    kind: 'tour',
    id: tour.id,
    title: tour.title,
    url,
    hashtags,
    text,
    weightedLength: xWeightedLength(text),
  };
}

export function selectScheduledPost({ kind, date = new Date(), origin = DEFAULT_X_ORIGIN, id = null } = {}) {
  const resolvedKind = kind || slotKindForCron('', date);
  const dayIndex = dayIndexForDate(date);

  if (resolvedKind === 'tour') {
    const pool = tourPool();
    const tour = id
      ? audioTours.find(item => item.id === id)
      : pool[dayIndex % pool.length];
    if (!tour) throw new Error(`Unknown audio tour id: ${id}`);
    return composeTourPost(tour, origin, dayIndex);
  }

  const pool = regionPool();
  const entry = id
    ? pool.find(item => item.key === id || item.cardKey === id || socialPath(item) === id)
    : pool[dayIndex % pool.length];
  if (!entry) throw new Error(`Unknown region id: ${id}`);
  return composeRegionPost(entry, origin, dayIndex);
}

function rfc3986Encode(value) {
  return encodeURIComponent(String(value))
    .replace(/[!'()*]/g, ch => '%' + ch.charCodeAt(0).toString(16).toUpperCase());
}

function bytesToBase64(bytes) {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function randomNonce() {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function buildOAuth1Header({
  method = 'POST',
  url = X_TWEET_ENDPOINT,
  apiKey,
  apiSecret,
  accessToken,
  accessTokenSecret,
  timestamp = String(Math.floor(Date.now() / 1000)),
  nonce = randomNonce(),
}) {
  const parsedUrl = new URL(url);
  const baseUrl = `${parsedUrl.origin}${parsedUrl.pathname}`;
  const oauthParams = {
    oauth_consumer_key: apiKey,
    oauth_nonce: nonce,
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: timestamp,
    oauth_token: accessToken,
    oauth_version: '1.0',
  };

  const allParams = [
    ...Object.entries(oauthParams),
    ...[...parsedUrl.searchParams.entries()],
  ]
    .map(([k, v]) => [rfc3986Encode(k), rfc3986Encode(v)])
    .sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) : (a[0] < b[0] ? -1 : 1)));

  const paramString = allParams.map(([k, v]) => `${k}=${v}`).join('&');
  const signatureBase = [
    method.toUpperCase(),
    rfc3986Encode(baseUrl),
    rfc3986Encode(paramString),
  ].join('&');

  const signingKey = `${rfc3986Encode(apiSecret)}&${rfc3986Encode(accessTokenSecret)}`;
  const encoder = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(signingKey),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  );
  const sigBuffer = await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(signatureBase));
  const signature = bytesToBase64(new Uint8Array(sigBuffer));

  const headerParams = { ...oauthParams, oauth_signature: signature };
  return 'OAuth ' + Object.keys(headerParams)
    .sort()
    .map(k => `${rfc3986Encode(k)}="${rfc3986Encode(headerParams[k])}"`)
    .join(', ');
}

export async function postTweet({ text, credentials, fetchImpl = fetch, endpoint = X_TWEET_ENDPOINT }) {
  const authHeader = await buildOAuth1Header({
    method: 'POST',
    url: endpoint,
    ...credentials,
  });
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text }),
  });
  const bodyText = await response.text();
  let data = null;
  try {
    data = JSON.parse(bodyText);
  } catch {
    data = { raw: bodyText };
  }
  if (!response.ok) {
    throw new Error(`X API error ${response.status}: ${bodyText}`);
  }
  return data;
}

export async function runScheduledXPost({
  cron = '',
  date = new Date(),
  env = {},
  origin = env.SITE_ORIGIN || DEFAULT_X_ORIGIN,
  kind = null,
  id = null,
  dryRun = false,
  fetchImpl = fetch,
} = {}) {
  const resolvedKind = kind || slotKindForCron(cron, date);
  const post = selectScheduledPost({ kind: resolvedKind, date, origin, id });

  if (dryRun || env.X_POSTING_ENABLED === 'false') {
    return { status: 'dry-run', post };
  }

  const credentials = {
    apiKey: env.X_API_KEY,
    apiSecret: env.X_API_SECRET,
    accessToken: env.X_ACCESS_TOKEN,
    accessTokenSecret: env.X_ACCESS_TOKEN_SECRET,
  };

  if (!credentials.apiKey || !credentials.apiSecret || !credentials.accessToken || !credentials.accessTokenSecret) {
    return { status: 'skipped-missing-credentials', post };
  }

  const response = await postTweet({ text: post.text, credentials, fetchImpl });
  return { status: 'posted', post, response };
}
