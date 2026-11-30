#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { audioTours, audioTourVoice } from '../src/audio-tours-data.js';

const projectRoot = new URL('../', import.meta.url);
const outputDir = new URL('src/audio-tours/', projectRoot);
const manifestPath = new URL('cache-manifest.json', outputDir);
const defaultEnvFile = '/Users/admin/Documents/GitHub/songs-of-stone/.env.local';

function loadApiKey() {
  if (process.env.ELEVEN_LABS_API_KEY) return process.env.ELEVEN_LABS_API_KEY.trim();
  const envFile = process.env.ELEVEN_LABS_ENV_FILE || defaultEnvFile;
  if (!existsSync(envFile)) {
    throw new Error('ELEVEN_LABS_API_KEY is not set and fallback env file was not found.');
  }
  const content = readFileSync(envFile, 'utf8');
  const match = content.match(/^ELEVEN_LABS_API_KEY\s*=\s*["']?([^\s"']+)["']?/m);
  if (!match) {
    throw new Error('ELEVEN_LABS_API_KEY was not found in env file.');
  }
  return match[1].trim();
}

function contentHash(voiceId, modelId, narration) {
  return createHash('sha256').update(`${voiceId}\n${modelId}\n${narration}`).digest('hex');
}

async function readManifest() {
  try {
    return JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch {
    return {};
  }
}

async function synthesizeStop({ apiKey, voiceId, modelId, text }) {
  const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`;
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
      voice_settings: {
        stability: 0.55,
        similarity_boost: 0.78,
        style: 0.25,
        use_speaker_boost: true,
      },
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`ElevenLabs TTS failed (HTTP ${response.status}): ${detail.slice(0, 200)}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const force = args.has('--force');
  const dryRun = args.has('--dry-run');
  const modelArg = [...args].find(arg => arg.startsWith('--model='));
  const modelId = modelArg ? modelArg.slice('--model='.length) : audioTourVoice.modelId;
  const voiceId = audioTourVoice.id;

  await mkdir(outputDir, { recursive: true });
  const manifest = await readManifest();
  let apiKey;

  let generatedCount = 0;
  let cachedCount = 0;
  let generatedChars = 0;
  let totalChars = 0;

  for (const tour of audioTours) {
    for (const stop of tour.stops) {
      const fileName = stop.audio.split('/').at(-1);
      const targetUrl = new URL(fileName, outputDir);
      const hash = contentHash(voiceId, modelId, stop.narration);
      const chars = stop.narration.length;
      totalChars += chars;

      let existingSize = 0;
      try {
        existingSize = (await stat(targetUrl)).size;
      } catch {
        existingSize = 0;
      }

      if (!force && existingSize > 0 && manifest[fileName]?.hash === hash) {
        cachedCount++;
        console.log(`[cached] ${fileName} (${existingSize} bytes)`);
        continue;
      }

      if (dryRun) {
        console.log(`[dry-run] would generate ${fileName} (${chars} chars)`);
        generatedCount++;
        generatedChars += chars;
        continue;
      }

      apiKey ||= loadApiKey();
      const buffer = await synthesizeStop({ apiKey, voiceId, modelId, text: stop.narration });
      await writeFile(targetUrl, buffer);
      manifest[fileName] = {
        hash,
        voiceId,
        voiceName: audioTourVoice.name,
        modelId,
        chars,
        bytes: buffer.length,
      };
      await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
      generatedCount++;
      generatedChars += chars;
      console.log(`[generated] ${fileName} (${chars} chars, ${buffer.length} bytes)`);
    }
  }

  console.log(`\nAudio tours complete: ${generatedCount} generated (${generatedChars} chars), ${cachedCount} cached, ${totalChars} total script chars across ${audioTours.length} tours.`);
  console.log(`Output directory: ${resolve(outputDir.pathname)}`);
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
