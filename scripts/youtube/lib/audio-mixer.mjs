import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  catchphraseQuizAudioKeyForVariant,
  sharedQuizAudioKeyForVariant,
} from '../../../src/boss-quiz-audio.js';
import { QUIZ_AUDIO_DIR, THEMES_DIR } from './paths.mjs';

const SR = 48000;
const CH = 2;
const VO_EQ =
  'highpass=f=85,equalizer=f=240:t=q:w=1.2:g=1.2,equalizer=f=3400:t=q:w=1.1:g=2.0,acompressor=threshold=-16dB:ratio=2.5:attack=6:release=85:makeup=2dB';

const voCache = new Map();

function loadPCM(filePath, startSec = 0, durSec = null, af = null) {
  const args = ['-v', 'error'];
  if (startSec > 0) args.push('-ss', String(startSec));
  args.push('-i', filePath);
  if (durSec !== null) args.push('-t', String(durSec));
  if (af) args.push('-af', af);
  args.push('-ar', String(SR), '-ac', String(CH), '-f', 'f32le', '-');
  const buf = execFileSync('ffmpeg', args, { maxBuffer: 256 * 1024 * 1024 });
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
}

function loadLoopedMusicPCM(filePath, durSec, startOffsetSec = 3.0) {
  const args = [
    '-v', 'error',
    '-stream_loop', '-1',
    '-i', filePath,
    '-ss', String(startOffsetSec),
    '-t', String(durSec),
    '-af', 'volume=-2.4dB',
    '-ar', String(SR), '-ac', String(CH), '-f', 'f32le', '-',
  ];
  const buf = execFileSync('ffmpeg', args, { maxBuffer: 256 * 1024 * 1024 });
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
}

function trimStereoPCM(pcm, threshold = 0.014, padStartSec = 0.006, padEndSec = 0.018) {
  const frames = Math.floor(pcm.length / CH);
  let first = frames;
  let last = 0;
  for (let i = 0; i < frames; i++) {
    const amp = Math.max(Math.abs(pcm[i * 2]), Math.abs(pcm[i * 2 + 1]));
    if (amp >= threshold) {
      if (i < first) first = i;
      last = i;
    }
  }
  if (first >= last) return pcm;
  const s = Math.max(0, first - Math.round(padStartSec * SR));
  const e = Math.min(frames, last + Math.round(padEndSec * SR));
  return pcm.slice(s * CH, e * CH);
}

function concatPCM(chunks, gapSec = 0.035) {
  const gapSamples = Math.round(gapSec * SR) * CH;
  let totalLen = 0;
  for (let i = 0; i < chunks.length; i++) {
    totalLen += chunks[i].length + (i < chunks.length - 1 ? gapSamples : 0);
  }
  const out = new Float32Array(totalLen);
  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    out.set(chunks[i], offset);
    offset += chunks[i].length + (i < chunks.length - 1 ? gapSamples : 0);
  }
  return out;
}

function loadVoCached(filePath, tempo = 1.0) {
  const key = `${filePath}@${tempo}`;
  if (voCache.has(key)) return voCache.get(key);
  const af = tempo !== 1.0 ? `atempo=${tempo},${VO_EQ}` : VO_EQ;
  const pcm = trimStereoPCM(loadPCM(filePath, 0, null, af));
  voCache.set(key, pcm);
  return pcm;
}

function sharedPath(key) {
  return path.join(QUIZ_AUDIO_DIR, 'shared', `${key}.mp3`);
}

function namedPath(slug) {
  return path.join(QUIZ_AUDIO_DIR, 'names', `${slug}.mp3`);
}

function writeWav(filePath, stereo) {
  const numSamples = stereo.length;
  const dataBytes = numSamples * 2;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataBytes, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(CH, 22);
  header.writeUInt32LE(SR, 24);
  header.writeUInt32LE(SR * CH * 2, 28);
  header.writeUInt16LE(CH * 2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataBytes, 40);
  const pcm = Buffer.allocUnsafe(dataBytes);
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, stereo[i]));
    pcm.writeInt16LE(Math.round(s * 32767), i * 2);
  }
  fs.writeFileSync(filePath, Buffer.concat([header, pcm]));
}

function addTone(mix, totalFrames, startSec, freqStart, freqEnd, durSec, gain = 0.12, wave = 'triangle') {
  const startIdx = Math.round(startSec * SR);
  const n = Math.round(durSec * SR);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const idx = startIdx + i;
    if (idx < 0 || idx >= totalFrames) continue;
    const t = i / n;
    const f = freqEnd != null ? freqStart * Math.pow(freqEnd / freqStart, t) : freqStart;
    phase += (2 * Math.PI * f) / SR;
    let sample = 0;
    if (wave === 'sine') sample = Math.sin(phase);
    else if (wave === 'triangle') sample = (2 / Math.PI) * Math.asin(Math.sin(phase));
    else if (wave === 'sawtooth') sample = 2 * ((phase / (2 * Math.PI)) % 1) - 1;
    const env = Math.min(1, (i / SR) / 0.012) * Math.pow(Math.max(0.0001, 1 - t), 1.6);
    const val = sample * env * gain;
    mix[idx * 2] += val;
    mix[idx * 2 + 1] += val;
  }
}

function addQuestionSting(mix, totalFrames, t, scale = 1.0) {
  addTone(mix, totalFrames, t + 0.00, 330, null, 0.12, 0.055 * scale, 'sawtooth');
  addTone(mix, totalFrames, t + 0.09, 392, null, 0.12, 0.055 * scale, 'sawtooth');
  addTone(mix, totalFrames, t + 0.18, 494, null, 0.18, 0.065 * scale, 'sawtooth');
  addTone(mix, totalFrames, t + 0.28, 587.33, null, 0.26, 0.08 * scale, 'triangle');
}

function addCountdownTick(mix, totalFrames, t, urgent = false) {
  addTone(mix, totalFrames, t, urgent ? 980 : 760, urgent ? 680 : 520, 0.055, urgent ? 0.075 : 0.055, 'triangle');
}

function addRevealHit(mix, totalFrames, t, streak = 1) {
  const boost = 1 + Math.min(streak - 1, 8) * 0.035;
  addTone(mix, totalFrames, t, 145, 40, 0.24, 0.22, 'sine');
  addTone(mix, totalFrames, t + 0.00, 523.25 * boost, null, 0.14, 0.11, 'triangle');
  addTone(mix, totalFrames, t + 0.07, 659.25 * boost, null, 0.15, 0.11, 'triangle');
  addTone(mix, totalFrames, t + 0.14, 783.99 * boost, null, 0.22, 0.08, 'sawtooth');
  addTone(mix, totalFrames, t + 0.22, 1046.5 * boost, null, 0.36, 0.13, 'triangle');
}

function addVictoryFanfare(mix, totalFrames, t) {
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
  const times = [0, 0.10, 0.20, 0.31, 0.45, 0.56];
  notes.forEach((n, idx) => {
    addTone(
      mix,
      totalFrames,
      t + times[idx],
      n,
      null,
      idx === notes.length - 1 ? 0.55 : 0.16,
      idx === notes.length - 1 ? 0.14 : 0.09,
      idx % 2 === 0 ? 'triangle' : 'sawtooth',
    );
  });
}

/**
 * Mix exact frame-locked broadcast master WAV (-14 LUFS) for any quiz video timeline.
 *
 * timeline = {
 *   durationSec: number,
 *   variant: 'raid-boss' | 'world-boss' | 'hero' | 'battle-pet',
 *   themeFile: 'raid-black-temple.mp3',
 *   rounds: [
 *     { index, startSec, revealSec, endSec, audioSlug, announceQuestion: boolean }
 *   ],
 *   summaryStartSec: number | null,
 *   endCardStartSec: number,
 * }
 */
export function mixQuizAudio(timeline, outWavPath, workDir) {
  const dur = timeline.durationSec;
  const totalFrames = Math.round(SR * dur);
  const voSchedule = [];

  const qKey = sharedQuizAudioKeyForVariant(timeline.variant);
  const cKey = catchphraseQuizAudioKeyForVariant(timeline.variant);
  const itsPcm = loadVoCached(sharedPath('its'));

  const pushVo = (id, desiredStart, pcm, gain = 1.22) => {
    const prev = voSchedule[voSchedule.length - 1];
    const start = prev ? Math.max(desiredStart, prev.end + 0.04) : desiredStart;
    const clipDur = pcm.length / (SR * CH);
    if (start >= dur - 0.12) return;
    voSchedule.push({
      id,
      start,
      end: Math.min(dur - 0.05, start + clipDur),
      pcm,
      gain,
    });
  };

  for (const r of timeline.rounds) {
    if (r.announceQuestion) {
      pushVo(`q_${r.index}`, r.startSec + 0.14, loadVoCached(sharedPath(qKey)), 1.20);
    }
    const nameFile = namedPath(r.audioSlug);
    if (fs.existsSync(nameFile)) {
      const revealPcm = concatPCM([itsPcm, loadVoCached(nameFile)], 0.035);
      pushVo(`r_${r.index}`, r.revealSec + 0.04, revealPcm, 1.25);
    }
  }

  if (timeline.summaryStartSec != null) {
    pushVo('v_flawless', timeline.summaryStartSec + 0.12, loadVoCached(sharedPath('flawless-victory')), 1.22);
  }

  if (timeline.endCardStartSec != null) {
    pushVo('v_catchphrase', timeline.endCardStartSec + 0.20, loadVoCached(sharedPath(cKey)), 1.22);
  }

  // Background music with smooth cosine ducking around every voice line
  const musicPath = path.join(THEMES_DIR, timeline.themeFile || 'raid-firelands.mp3');
  const music = loadLoopedMusicPCM(musicPath, dur, 3.0);

  const musicGain = new Float32Array(totalFrames);
  musicGain.fill(1.0);
  const DUCK_LINEAR = Math.pow(10, -7.8 / 20);
  const RAMP_SEC = 0.20;

  for (const v of voSchedule) {
    const s0 = Math.max(0, Math.floor((v.start - RAMP_SEC) * SR));
    const s1 = Math.min(totalFrames, Math.floor(v.start * SR));
    const e0 = Math.min(totalFrames, Math.floor(v.end * SR));
    const e1 = Math.min(totalFrames, Math.floor((v.end + RAMP_SEC) * SR));
    for (let i = s0; i < s1; i++) {
      const t = (i - s0) / Math.max(1, s1 - s0);
      const smooth = 0.5 - 0.5 * Math.cos(Math.PI * t);
      const g = 1.0 - smooth * (1.0 - DUCK_LINEAR);
      if (g < musicGain[i]) musicGain[i] = g;
    }
    for (let i = s1; i < e0; i++) {
      if (DUCK_LINEAR < musicGain[i]) musicGain[i] = DUCK_LINEAR;
    }
    for (let i = e0; i < e1; i++) {
      const t = (i - e0) / Math.max(1, e1 - e0);
      const smooth = 0.5 - 0.5 * Math.cos(Math.PI * t);
      const g = DUCK_LINEAR + smooth * (1.0 - DUCK_LINEAR);
      if (g < musicGain[i]) musicGain[i] = g;
    }
  }

  const fadeInN = Math.round(0.14 * SR);
  for (let i = 0; i < fadeInN && i < totalFrames; i++) {
    musicGain[i] *= 0.5 - 0.5 * Math.cos(Math.PI * (i / fadeInN));
  }
  const fadeOutStart = Math.max(0, Math.round((dur - 0.75) * SR));
  for (let i = fadeOutStart; i < totalFrames; i++) {
    const t = (i - fadeOutStart) / Math.max(1, totalFrames - fadeOutStart);
    musicGain[i] *= 0.5 + 0.5 * Math.cos(Math.PI * t);
  }

  const mix = new Float32Array(totalFrames * CH);
  const mFrames = Math.min(totalFrames, Math.floor(music.length / CH));
  for (let i = 0; i < mFrames; i++) {
    const g = musicGain[i] * 0.82;
    mix[i * 2] = music[i * 2] * g;
    mix[i * 2 + 1] = music[i * 2 + 1] * g;
  }

  // Synthesized game-show SFX locked to round transitions
  for (const r of timeline.rounds) {
    addQuestionSting(mix, totalFrames, r.startSec + 0.03, r.index === 0 ? 1.0 : 0.74);
    // Suspenseful countdown ticks in the 2.4s leading into reveal
    const guessLen = r.revealSec - r.startSec;
    if (guessLen >= 3.2) {
      addCountdownTick(mix, totalFrames, r.revealSec - 2.2, false);
      addCountdownTick(mix, totalFrames, r.revealSec - 1.5, false);
      addCountdownTick(mix, totalFrames, r.revealSec - 0.85, true);
      addCountdownTick(mix, totalFrames, r.revealSec - 0.35, true);
    }
    addRevealHit(mix, totalFrames, Math.max(0, r.revealSec - 0.03), r.index + 1);
  }

  if (timeline.summaryStartSec != null) {
    addVictoryFanfare(mix, totalFrames, Math.max(0, timeline.summaryStartSec - 0.02));
  }

  for (const v of voSchedule) {
    const offset = Math.round(v.start * SR);
    const frames = Math.floor(v.pcm.length / CH);
    for (let i = 0; i < frames; i++) {
      const idx = offset + i;
      if (idx >= totalFrames) break;
      mix[idx * 2] += v.pcm[i * 2] * v.gain;
      mix[idx * 2 + 1] += v.pcm[i * 2 + 1] * v.gain;
    }
  }

  const rawWav = path.join(workDir, 'audio_raw.wav');
  writeWav(rawWav, mix);

  const p1 = spawnSync(
    'ffmpeg',
    ['-i', rawWav, '-af', 'loudnorm=I=-14:TP=-1.2:LRA=8:print_format=json', '-f', 'null', '-'],
    { encoding: 'utf8' },
  );
  const m = p1.stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
  if (!m) {
    fs.copyFileSync(rawWav, outWavPath);
    return;
  }
  const stats = JSON.parse(m[0]);
  const ln = `loudnorm=I=-14:TP=-1.2:LRA=8:measured_I=${stats.input_i}:measured_LRA=${stats.input_lra}:measured_TP=${stats.input_tp}:measured_thresh=${stats.input_thresh}:offset=${stats.target_offset}:linear=true`;
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-i', rawWav,
    '-af', ln,
    '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le',
    outWavPath,
  ]);
}
