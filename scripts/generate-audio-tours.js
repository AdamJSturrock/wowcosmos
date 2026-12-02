#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { audioTours, audioTourVoices, voiceForTour } from '../src/audio-tours-data.js';
import { applyPronunciationLexicon, pronunciationTestSample } from './pronunciation-lexicon.js';

const projectRoot = new URL('../', import.meta.url);
const outputDir = new URL('src/audio-tours/', projectRoot);
const manifestPath = new URL('cache-manifest.json', outputDir);
const timingsModulePath = new URL('src/audio-tours-timings.js', projectRoot);
const OUTPUT_FORMAT = 'mp3_44100_64';

const fallbackEnvFiles = [
  resolve('.env.local'),
  resolve('.env'),
  join(homedir(), 'Documents/GitHub/songs-of-stone/.env.local'),
  '/Users/admin/Documents/GitHub/songs-of-stone/.env.local',
];

function loadApiKey() {
  if (process.env.ELEVEN_LABS_API_KEY) return process.env.ELEVEN_LABS_API_KEY.trim();
  const candidates = process.env.ELEVEN_LABS_ENV_FILE
    ? [process.env.ELEVEN_LABS_ENV_FILE, ...fallbackEnvFiles]
    : fallbackEnvFiles;
  for (const envFile of candidates) {
    if (!existsSync(envFile)) continue;
    const content = readFileSync(envFile, 'utf8');
    const match = content.match(/^ELEVEN_LABS_API_KEY\s*=\s*["']?([^\s"']+)["']?/m);
    if (match) return match[1].trim();
  }
  throw new Error('ELEVEN_LABS_API_KEY is not set and no fallback .env.local file was found.');
}

function contentHash(voiceId, modelId, format, spokenText) {
  return createHash('sha256').update(`${voiceId}\n${modelId}\n${format}\n${spokenText}`).digest('hex');
}

async function readManifest() {
  try {
    return JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch {
    return {};
  }
}

function splitSentences(text) {
  return text.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean) || [text];
}

function computeSentenceTimings(displayText, spokenText, alignment) {
  const displaySentences = splitSentences(displayText);
  const spokenSentences = splitSentences(spokenText);
  const starts = alignment?.character_start_times_seconds;
  const ends = alignment?.character_end_times_seconds;
  if (!Array.isArray(starts) || !Array.isArray(ends) || !ends.length) return null;

  const totalDuration = ends.at(-1);
  if (!Number.isFinite(totalDuration) || totalDuration <= 0) return null;

  if (displaySentences.length !== spokenSentences.length) return null;

  const ranges = [];
  let cursor = 0;
  for (let i = 0; i < spokenSentences.length; i++) {
    const sentence = spokenSentences[i];
    const idx = spokenText.indexOf(sentence, cursor);
    if (idx < 0) return null;
    const endIdx = Math.min(ends.length - 1, idx + sentence.length - 1);
    const startIdx = Math.min(starts.length - 1, idx);
    const startSec = starts[startIdx] ?? 0;
    const endSec = ends[endIdx] ?? totalDuration;
    cursor = idx + sentence.length;
    ranges.push([
      i === 0 ? 0 : Number((startSec / totalDuration).toFixed(4)),
      i === spokenSentences.length - 1 ? 1 : Number((endSec / totalDuration).toFixed(4)),
    ]);
  }
  return { duration: Number(totalDuration.toFixed(2)), ranges };
}

async function synthesizeWithTimestamps({ apiKey, voiceId, modelId, text }) {
  const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps?output_format=${OUTPUT_FORMAT}`;
  for (let attempt = 1; attempt <= 4; attempt++) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        text,
        model_id: modelId,
        voice_settings: {
          stability: 0.52,
          similarity_boost: 0.78,
          style: 0.28,
          use_speaker_boost: true,
        },
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      if ((response.status === 429 || response.status >= 500) && attempt < 4) {
        await new Promise(resolve => setTimeout(resolve, attempt * 2000));
        continue;
      }
      throw new Error(`ElevenLabs TTS failed (HTTP ${response.status}): ${detail.slice(0, 260)}`);
    }
    const payload = await response.json();
    if (!payload.audio_base64) {
      throw new Error('ElevenLabs response did not include audio_base64.');
    }
    return {
      buffer: Buffer.from(payload.audio_base64, 'base64'),
      alignment: payload.alignment || payload.normalized_alignment || null,
    };
  }
}

async function writeTimingsModule(manifest) {
  const timings = {};
  for (const tour of audioTours) {
    for (const stop of tour.stops) {
      const fileName = stop.audio.split('/').at(-1);
      const entry = manifest[fileName];
      if (entry?.timings?.ranges?.length) {
        timings[`${tour.id}/${stop.id}`] = entry.timings;
      }
    }
  }
  const source = [
    '// Auto-generated by scripts/generate-audio-tours.js from ElevenLabs /with-timestamps alignment.',
    `export const audioTourTimings = ${JSON.stringify(timings, null, 2)};`,
    '',
  ].join('\n');
  await writeFile(timingsModulePath, source);
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const force = args.has('--force');
  const dryRun = args.has('--dry-run');
  const firstOnly = args.has('--first-only');
  const pronunciationTest = args.has('--pronunciation-test');
  const modelArg = [...args].find(arg => arg.startsWith('--model='));
  const tourArg = [...args].find(arg => arg.startsWith('--tour='));
  const concurrencyArg = [...args].find(arg => arg.startsWith('--concurrency='));
  const onlyTourIds = tourArg
    ? new Set(tourArg.slice('--tour='.length).split(',').map(s => s.trim()).filter(Boolean))
    : null;
  const concurrency = Math.max(1, Math.min(6, Number(concurrencyArg?.slice('--concurrency='.length)) || 1));

  await mkdir(outputDir, { recursive: true });
  const manifest = await readManifest();
  let apiKey;

  if (pronunciationTest) {
    const sample = pronunciationTestSample();
    const spoken = applyPronunciationLexicon(sample);
    console.log('Original:\n', sample);
    console.log('\nSpoken (with Warcraft Pronunciation Lexicon):\n', spoken);
    console.log(`\nCharacters: ${spoken.length}`);
    if (dryRun) return;
    apiKey = loadApiKey();
    for (const key of ['george', 'arkadius']) {
      const voice = audioTourVoices[key];
      const modelId = modelArg ? modelArg.slice('--model='.length) : voice.modelId;
      const { buffer } = await synthesizeWithTimestamps({
        apiKey,
        voiceId: voice.id,
        modelId,
        text: spoken,
      });
      const outPath = new URL(`pronunciation-test-${key}.mp3`, outputDir);
      await writeFile(outPath, buffer);
      console.log(`[test-reel] wrote ${resolve(outPath.pathname)} (${buffer.length} bytes, ${spoken.length} chars)`);
    }
    return;
  }

  let generatedCount = 0;
  let cachedCount = 0;
  let generatedChars = 0;
  let totalChars = 0;

  const selectedTours = onlyTourIds
    ? audioTours.filter(t => onlyTourIds.has(t.id))
    : audioTours;

  if (onlyTourIds && !selectedTours.length) {
    throw new Error(`No tour found matching "${[...onlyTourIds].join(', ')}".`);
  }

  const jobs = [];
  for (const tour of selectedTours) {
    const voice = voiceForTour(tour);
    const modelId = modelArg ? modelArg.slice('--model='.length) : voice.modelId;
    const stops = firstOnly ? tour.stops.slice(0, 1) : tour.stops;

    for (const stop of stops) {
      const fileName = stop.audio.split('/').at(-1);
      const targetUrl = new URL(fileName, outputDir);
      const spokenText = applyPronunciationLexicon(stop.narration);
      const hash = contentHash(voice.id, modelId, OUTPUT_FORMAT, spokenText);
      const chars = spokenText.length;
      totalChars += chars;

      let existingSize = 0;
      try {
        existingSize = (await stat(targetUrl)).size;
      } catch {
        existingSize = 0;
      }

      if (!force && existingSize > 0 && manifest[fileName]?.hash === hash && manifest[fileName]?.timings) {
        cachedCount++;
        console.log(`[cached] ${fileName} (${existingSize} bytes)`);
        continue;
      }

      if (dryRun) {
        console.log(`[dry-run] ${fileName} (${chars} chars · ${voice.shortName} · ${modelId})`);
        generatedCount++;
        generatedChars += chars;
        continue;
      }

      jobs.push({ tour, stop, voice, modelId, fileName, targetUrl, spokenText, hash, chars });
    }
  }

  if (!dryRun && jobs.length) {
    apiKey ||= loadApiKey();
    let cursor = 0;
    let manifestWriteChain = Promise.resolve();
    const worker = async () => {
      while (cursor < jobs.length) {
        const job = jobs[cursor++];
        const { buffer, alignment } = await synthesizeWithTimestamps({
          apiKey,
          voiceId: job.voice.id,
          modelId: job.modelId,
          text: job.spokenText,
        });
        const timings = computeSentenceTimings(job.stop.narration, job.spokenText, alignment);
        await writeFile(job.targetUrl, buffer);
        manifest[job.fileName] = {
          hash: job.hash,
          voiceId: job.voice.id,
          voiceName: job.voice.name,
          modelId: job.modelId,
          format: OUTPUT_FORMAT,
          chars: job.chars,
          bytes: buffer.length,
          timings,
        };
        manifestWriteChain = manifestWriteChain.then(() => writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n'));
        await manifestWriteChain;
        generatedCount++;
        generatedChars += job.chars;
        console.log(`[generated] ${job.fileName} (${job.chars} chars, ${buffer.length} bytes, ${timings?.duration ?? '?'}s · ${job.voice.shortName})`);
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, () => worker()));
  }

  if (!dryRun) {
    await writeTimingsModule(manifest);
  }

  console.log(`\nAudio tours complete: ${generatedCount} generated (${generatedChars} chars), ${cachedCount} cached, ${totalChars} total spoken chars across ${selectedTours.length} tours.`);
  console.log(`Output directory: ${resolve(outputDir.pathname)}`);
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
