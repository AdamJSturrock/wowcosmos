#!/usr/bin/env node
/**
 * ElevenLabs Pokémon-Style Announcer Generator & Cloudflare R2 Uploader
 * for "Who's That Raid Boss?!" & Variants (https://wowcosmos.com/boss-quiz/).
 *
 * Uses Kai - Energetic Anime Hero (S0ypc51SmsvcKXTWvjqJ) on Eleven v4 with
 * WoWCosmos's Warcraft Pronunciation Lexicon so every boss, world boss, hero,
 * and iconic pet sounds crisp, hype, and accurately pronounced.
 *
 * Usage:
 *   node scripts/generate-boss-quiz-audio.mjs --dry-run
 *   node scripts/generate-boss-quiz-audio.mjs --scope=core --concurrency=4 --upload
 *   node scripts/generate-boss-quiz-audio.mjs --scope=core+pets-t1 --concurrency=4 --upload
 *   node scripts/generate-boss-quiz-audio.mjs --scope=all --concurrency=4 --upload
 */

import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import {
  ALL_HEROES,
  ALL_RAID_BOSSES,
  buildBattlePetPool,
  buildWorldBossPool,
} from '../src/boss-quiz-logic.js';
import {
  QUIZ_SHARED_AUDIO_LINES,
  cleanQuizSpokenName,
  quizAudioSlugForName,
} from '../src/boss-quiz-audio.js';
import { applyPronunciationLexicon } from './pronunciation-lexicon.js';

const execFileAsync = promisify(execFile);

const PROJECT_ROOT = new URL('../', import.meta.url);
const CACHE_DIR = new URL('data/quiz-audio/', PROJECT_ROOT);
const SHARED_DIR = new URL('shared/', CACHE_DIR);
const NAMES_DIR = new URL('names/', CACHE_DIR);
const CACHE_MANIFEST_PATH = new URL('cache-manifest.json', CACHE_DIR);
const RUNTIME_MANIFEST_PATH = new URL('src/boss-quiz-audio-manifest.js', PROJECT_ROOT);

const VOICE_ID = 'S0ypc51SmsvcKXTWvjqJ';
const VOICE_NAME = 'Kai - Energetic Anime Hero';
const DEFAULT_MODEL_ID = 'eleven_v4';
const OUTPUT_FORMAT = 'mp3_44100_96';
const R2_BUCKET = 'wowcosmos-models';
const R2_BASE_URL = 'https://models.wowcosmos.com/quiz-audio';
const R2_KEY_PREFIX = 'quiz-audio';

const VOICE_SETTINGS = Object.freeze({
  stability: 0.35,
  similarity_boost: 0.8,
  style: 0.65,
  use_speaker_boost: true,
});

const FALLBACK_ENV_FILES = [
  resolve('.env.local'),
  resolve('.env'),
  join(homedir(), 'Documents/GitHub/songs-of-stone/.env.local'),
  '/Users/admin/Documents/GitHub/songs-of-stone/.env.local',
];

function loadApiKey() {
  if (process.env.ELEVEN_LABS_API_KEY) return process.env.ELEVEN_LABS_API_KEY.trim();
  const candidates = process.env.ELEVEN_LABS_ENV_FILE
    ? [process.env.ELEVEN_LABS_ENV_FILE, ...FALLBACK_ENV_FILES]
    : FALLBACK_ENV_FILES;
  for (const envFile of candidates) {
    if (!existsSync(envFile)) continue;
    const content = readFileSync(envFile, 'utf8');
    const match = content.match(/^ELEVEN_LABS_API_KEY\s*=\s*["']?([^\s"']+)["']?/m);
    if (match) return match[1].trim();
  }
  throw new Error('ELEVEN_LABS_API_KEY is not set and no fallback .env.local file was found.');
}

async function fetchRemainingCredits(apiKey) {
  const res = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
    headers: { 'xi-api-key': apiKey },
  });
  if (!res.ok) return null;
  const sub = await res.json();
  const limit = Number(sub.character_limit) || 0;
  const used = Number(sub.character_count) || 0;
  return {
    tier: sub.tier,
    used,
    limit,
    remaining: Math.max(0, limit - used),
    canExtend: Boolean(sub.can_extend_character_limit),
  };
}

function contentHash(voiceId, modelId, format, spokenText) {
  return createHash('sha256')
    .update(`${voiceId}\n${modelId}\n${format}\n${JSON.stringify(VOICE_SETTINGS)}\n${spokenText}`)
    .digest('hex');
}

async function readCacheManifest() {
  try {
    return JSON.parse(await readFile(CACHE_MANIFEST_PATH, 'utf8'));
  } catch {
    return {};
  }
}

async function synthesizeMp3({ apiKey, voiceId, modelId, text }) {
  const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=${OUTPUT_FORMAT}`;
  for (let attempt = 1; attempt <= 5; attempt++) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: modelId,
        voice_settings: VOICE_SETTINGS,
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      if ((response.status === 429 || response.status >= 500) && attempt < 5) {
        const waitMs = Math.min(15_000, attempt * 2200);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      throw new Error(`ElevenLabs TTS failed (HTTP ${response.status}): ${detail.slice(0, 260)}`);
    }
    return Buffer.from(await response.arrayBuffer());
  }
  throw new Error('ElevenLabs TTS failed after retries.');
}

// ── Cloudflare R2 Direct REST Uploader (matches extract-catalog-shards.mjs) ──

const r2Auth = { token: null, accountId: null, expiresAt: 0, ready: false };

function readWranglerOAuthToken() {
  const candidates = [
    join(homedir(), 'Library/Preferences/.wrangler/config/default.toml'),
    join(homedir(), '.config/.wrangler/config/default.toml'),
  ];
  for (const p of candidates) {
    if (!existsSync(p)) continue;
    const txt = readFileSync(p, 'utf8');
    const tok = txt.match(/oauth_token\s*=\s*"([^"]+)"/)?.[1];
    const exp = txt.match(/expiration_time\s*=\s*"([^"]+)"/)?.[1];
    if (tok) return { token: tok, expiresAt: exp ? Date.parse(exp) : Date.now() + 1_800_000 };
  }
  return null;
}

async function ensureR2Auth(forceRefresh = false) {
  if (!forceRefresh && r2Auth.ready && r2Auth.token && Date.now() < r2Auth.expiresAt - 120_000) {
    return true;
  }
  let creds = readWranglerOAuthToken();
  if (!creds || Date.now() >= creds.expiresAt - 120_000 || forceRefresh) {
    try {
      await execFileAsync('npx', ['-y', 'wrangler', 'whoami'], { maxBuffer: 8 * 1024 * 1024 });
      creds = readWranglerOAuthToken();
    } catch {
      /* keep existing */
    }
  }
  if (!creds?.token) return false;
  r2Auth.token = creds.token;
  r2Auth.expiresAt = creds.expiresAt;
  if (!r2Auth.accountId) {
    const res = await fetch('https://api.cloudflare.com/client/v4/accounts', {
      headers: { Authorization: `Bearer ${r2Auth.token}` },
    });
    if (!res.ok) return false;
    const json = await res.json();
    r2Auth.accountId = json.result?.[0]?.id || null;
  }
  r2Auth.ready = Boolean(r2Auth.token && r2Auth.accountId);
  return r2Auth.ready;
}

async function uploadBufferToR2(objectKey, buffer, retries = 6) {
  const canRest = await ensureR2Auth();
  if (!canRest) throw new Error('Cloudflare R2 auth unavailable — run `npx wrangler login` first.');
  const encodedKey = objectKey.split('/').map(encodeURIComponent).join('/');
  const url = `https://api.cloudflare.com/client/v4/accounts/${r2Auth.accountId}/r2/buckets/${encodeURIComponent(R2_BUCKET)}/objects/${encodedKey}`;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${r2Auth.token}`,
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
        body: buffer,
      });
      if (res.status === 401 && attempt <= 2) {
        await ensureR2Auth(true);
        continue;
      }
      if (res.ok) return;
      const txt = await res.text().catch(() => '');
      if ((res.status === 429 || res.status >= 500) && attempt < retries) {
        await new Promise((r) => setTimeout(r, Math.min(18_000, 1000 * attempt * attempt)));
        continue;
      }
      if (attempt === retries) throw new Error(`R2 PUT ${objectKey} HTTP ${res.status}: ${txt.slice(0, 140)}`);
    } catch (err) {
      if (attempt === retries) throw err;
    }
    await new Promise((r) => setTimeout(r, 600 * attempt));
  }
}

function loadShardEntries(fileName) {
  const filePath = resolve('data/catalog-shards', fileName);
  if (!existsSync(filePath)) return null;
  const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
  return parsed.entries || parsed;
}

function buildClipCatalog(scope) {
  const jobs = [];

  // 1. Shared Pokémon TV-show announcer stings (always highest priority)
  for (const [key, displayText] of Object.entries(QUIZ_SHARED_AUDIO_LINES)) {
    const relPath = `shared/${key}.mp3`;
    const spokenText = displayText;
    jobs.push({
      kind: 'shared',
      key,
      relPath,
      r2Key: `${R2_KEY_PREFIX}/${relPath}`,
      targetUrl: new URL(`${key}.mp3`, SHARED_DIR),
      displayText,
      spokenText,
      chars: spokenText.length,
    });
  }

  // 2. Deduplicated names in priority order: Raid Bosses -> World Bosses -> Heroes -> Battle Pets
  const seenSlugs = new Set();
  const addPool = (items, sourceLabel) => {
    for (const item of items) {
      const cleanName = cleanQuizSpokenName(item.name);
      const slug = quizAudioSlugForName(cleanName);
      if (!slug || seenSlugs.has(slug)) continue;
      seenSlugs.add(slug);
      const spokenText = `${applyPronunciationLexicon(cleanName)}!`;
      const relPath = `names/${slug}.mp3`;
      jobs.push({
        kind: 'name',
        slug,
        sourceLabel,
        relPath,
        r2Key: `${R2_KEY_PREFIX}/${relPath}`,
        targetUrl: new URL(`${slug}.mp3`, NAMES_DIR),
        displayText: cleanName,
        spokenText,
        chars: spokenText.length,
      });
    }
  };

  addPool(ALL_RAID_BOSSES, 'raid-boss');

  const wbEntries = loadShardEntries('world-bosses.json');
  const wbPool = buildWorldBossPool(wbEntries || {});
  addPool(wbPool, 'world-boss');

  addPool(ALL_HEROES, 'hero');

  if (scope === 'core+pets-t1' || scope === 'core+pets-t2' || scope === 'all') {
    const petEntries = loadShardEntries('pets.json');
    if (petEntries) {
      const petPool = buildBattlePetPool(petEntries);
      const maxTier = scope === 'core+pets-t1' ? 1 : scope === 'core+pets-t2' ? 2 : 4;
      // Sort by tier ascending so iconic Tier 1 pets are always voiced first
      const filteredPets = petPool
        .filter((p) => p.tier <= maxTier)
        .sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
      addPool(filteredPets, 'battle-pet');
    }
  }

  return jobs;
}

async function writeRuntimeManifest(manifest, modelId) {
  const sharedFiles = {};
  const nameSlugs = [];

  for (const [relPath, entry] of Object.entries(manifest)) {
    if (!entry || !entry.bytes) continue;
    if (relPath.startsWith('shared/') && entry.key) {
      sharedFiles[entry.key] = relPath;
    } else if (relPath.startsWith('names/') && entry.slug) {
      nameSlugs.push(entry.slug);
    }
  }

  nameSlugs.sort();
  const sortedShared = Object.fromEntries(
    Object.entries(sharedFiles).sort(([a], [b]) => a.localeCompare(b)),
  );

  const source = [
    '// Auto-generated by scripts/generate-boss-quiz-audio.mjs',
    '// Manifest of ElevenLabs announcer clips hosted on Cloudflare R2 for "Who\'s That Raid Boss?!" & Variants.',
    '',
    `export const QUIZ_AUDIO_BASE_URL = ${JSON.stringify(R2_BASE_URL)};`,
    '',
    'export const QUIZ_AUDIO_VOICE = Object.freeze({',
    `  id: ${JSON.stringify(VOICE_ID)},`,
    `  name: ${JSON.stringify(VOICE_NAME)},`,
    `  modelId: ${JSON.stringify(modelId)},`,
    '});',
    '',
    `export const QUIZ_AUDIO_SHARED_FILES = Object.freeze(${JSON.stringify(sortedShared, null, 2)});`,
    '',
    `export const QUIZ_AUDIO_NAME_SLUGS = Object.freeze(${JSON.stringify(nameSlugs, null, 2)});`,
    '',
  ].join('\n');

  await writeFile(RUNTIME_MANIFEST_PATH, source);
  return { sharedCount: Object.keys(sortedShared).length, nameCount: nameSlugs.length };
}

async function main() {
  const args = process.argv.slice(2);
  const flagSet = new Set(args);
  const dryRun = flagSet.has('--dry-run');
  const force = flagSet.has('--force');
  const upload = flagSet.has('--upload');
  const uploadOnly = flagSet.has('--upload-only');
  const scopeArg = args.find((a) => a.startsWith('--scope='));
  const modelArg = args.find((a) => a.startsWith('--model='));
  const concArg = args.find((a) => a.startsWith('--concurrency='));
  const maxCharsArg = args.find((a) => a.startsWith('--max-chars='));
  const reserveArg = args.find((a) => a.startsWith('--reserve-chars='));

  const scope = scopeArg ? scopeArg.slice('--scope='.length) : 'core+pets-t1';
  const modelId = modelArg ? modelArg.slice('--model='.length) : DEFAULT_MODEL_ID;
  const concurrency = Math.max(1, Math.min(8, Number(concArg?.slice('--concurrency='.length)) || 4));
  const reserveChars = Number.isFinite(Number(reserveArg?.slice('--reserve-chars='.length)))
    ? Number(reserveArg.slice('--reserve-chars='.length))
    : 120;
  const explicitMaxChars = maxCharsArg ? Number(maxCharsArg.slice('--max-chars='.length)) : null;

  await mkdir(SHARED_DIR, { recursive: true });
  await mkdir(NAMES_DIR, { recursive: true });

  const manifest = await readCacheManifest();
  const allJobs = buildClipCatalog(scope);

  let apiKey = null;
  let creditInfo = null;
  if (!uploadOnly) {
    apiKey = loadApiKey();
    creditInfo = await fetchRemainingCredits(apiKey).catch(() => null);
  }

  let charBudget = explicitMaxChars;
  if (charBudget == null && creditInfo && !creditInfo.canExtend) {
    charBudget = Math.max(0, creditInfo.remaining - reserveChars);
  }

  const synthQueue = [];
  const uploadQueue = [];
  let cachedCount = 0;
  let skippedBudgetCount = 0;
  let plannedSynthChars = 0;

  for (const job of allJobs) {
    const hash = contentHash(VOICE_ID, modelId, OUTPUT_FORMAT, job.spokenText);
    let existingSize = 0;
    try {
      existingSize = (await stat(job.targetUrl)).size;
    } catch {
      existingSize = 0;
    }

    const entry = manifest[job.relPath];
    const isCached = !force && existingSize > 0 && entry?.hash === hash;

    if (isCached) {
      cachedCount++;
      if (upload && entry.uploadedBytes !== existingSize) {
        uploadQueue.push({ ...job, hash });
      }
      continue;
    }

    if (uploadOnly) continue;

    if (charBudget != null && plannedSynthChars + job.chars > charBudget) {
      skippedBudgetCount++;
      continue;
    }

    plannedSynthChars += job.chars;
    synthQueue.push({ ...job, hash });
  }

  console.log(`Scope: ${scope} | Model: ${modelId} | Voice: ${VOICE_NAME} (${VOICE_ID})`);
  if (creditInfo) {
    console.log(`ElevenLabs credits remaining: ${creditInfo.remaining} (limit ${creditInfo.limit}, canExtend: ${creditInfo.canExtend})`);
  }
  console.log(`Catalog clips: ${allJobs.length} | Cached: ${cachedCount} | To synthesize: ${synthQueue.length} (${plannedSynthChars} chars) | Budget-deferred: ${skippedBudgetCount} | Pending R2 uploads: ${uploadQueue.length}`);

  if (dryRun) {
    for (const j of synthQueue.slice(0, 15)) {
      console.log(`  [dry-run] ${j.relPath} <- "${j.spokenText}" (${j.chars} chars)`);
    }
    if (synthQueue.length > 15) {
      console.log(`  ... and ${synthQueue.length - 15} more clips.`);
    }
    return;
  }

  let manifestWriteChain = Promise.resolve();
  const persistManifest = () => {
    manifestWriteChain = manifestWriteChain.then(() =>
      writeFile(CACHE_MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n'),
    );
    return manifestWriteChain;
  };

  if (synthQueue.length) {
    let cursor = 0;
    let done = 0;
    let errors = 0;
    const worker = async () => {
      while (cursor < synthQueue.length) {
        const job = synthQueue[cursor++];
        try {
          const buffer = await synthesizeMp3({
            apiKey,
            voiceId: VOICE_ID,
            modelId,
            text: job.spokenText,
          });
          await writeFile(job.targetUrl, buffer);
          let uploadedBytes = 0;
          if (upload) {
            await uploadBufferToR2(job.r2Key, buffer);
            uploadedBytes = buffer.length;
          }
          manifest[job.relPath] = {
            kind: job.kind,
            ...(job.key ? { key: job.key } : { slug: job.slug }),
            sourceLabel: job.sourceLabel || 'shared',
            displayText: job.displayText,
            spokenText: job.spokenText,
            hash: job.hash,
            voiceId: VOICE_ID,
            modelId,
            format: OUTPUT_FORMAT,
            chars: job.chars,
            bytes: buffer.length,
            uploadedBytes,
          };
          done++;
          if (done % 25 === 0 || done === synthQueue.length) {
            await persistManifest();
            console.log(`[synth] ${done}/${synthQueue.length} (${job.relPath}, ${buffer.length} bytes${upload ? ', uploaded' : ''})`);
          }
        } catch (err) {
          errors++;
          console.error(`[error] ${job.relPath}: ${err.message}`);
          if (err.message.includes('quota_exceeded') || err.message.includes('HTTP 401')) {
            cursor = synthQueue.length;
            break;
          }
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, synthQueue.length) }, () => worker()));
    await persistManifest();
    console.log(`Synthesis finished: ${done} generated, ${errors} errors.`);
  }

  if (upload && uploadQueue.length) {
    let cursor = 0;
    let uploaded = 0;
    const uploadWorker = async () => {
      while (cursor < uploadQueue.length) {
        const job = uploadQueue[cursor++];
        const buffer = await readFile(job.targetUrl);
        await uploadBufferToR2(job.r2Key, buffer);
        if (manifest[job.relPath]) {
          manifest[job.relPath].uploadedBytes = buffer.length;
        }
        uploaded++;
        if (uploaded % 50 === 0 || uploaded === uploadQueue.length) {
          await persistManifest();
          console.log(`[upload] ${uploaded}/${uploadQueue.length} (${job.relPath})`);
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(8, uploadQueue.length) }, () => uploadWorker()));
    await persistManifest();
  }

  const summary = await writeRuntimeManifest(manifest, modelId);
  console.log(`Updated ${RUNTIME_MANIFEST_PATH.pathname}: ${summary.sharedCount} shared clips + ${summary.nameCount} name clips.`);

  if (apiKey) {
    const after = await fetchRemainingCredits(apiKey).catch(() => null);
    if (after) {
      console.log(`ElevenLabs credits remaining after run: ${after.remaining} / ${after.limit}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
