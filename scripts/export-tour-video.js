#!/usr/bin/env node
// Exports any WoWCosmos Audio Tour into a 1080p widescreen (or 9:16 vertical Short) MP4
// combining ElevenLabs narration, ducked Suno orchestral theme, multi-beat concept art cues,
// Ken Burns camera motion, transparent hero cutout title card, and synced styled captions.
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { audioTours, voiceForTour } from '../src/audio-tours-data.js';
import { audioTourTimings } from '../src/audio-tours-timings.js';
import { presentationForTour, resolveStageCue, tourFallbackArt } from '../src/audio-tour-stage.js';

const execFileAsync = promisify(execFile);
const projectRoot = resolve(new URL('../', import.meta.url).pathname);
const defaultOutDir = join(projectRoot, 'data/video-exports');

function splitSentences(text) {
  return text.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean) || [text];
}

function escapeXml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function wrapText(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (cur && (cur.length + 1 + w.length) > maxChars) {
      lines.push(cur);
      cur = w;
    } else {
      cur = cur ? `${cur} ${w}` : w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

async function probeDuration(filePath) {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    filePath,
  ]);
  return parseFloat(stdout.trim()) || 30;
}

async function composeTitleFrame(tour, pres, outPng, width, height) {
  const bgRel = tourFallbackArt[tour.id]?.src;
  const bgPath = bgRel ? join(projectRoot, bgRel.slice(1)) : null;

  const base = bgPath
    ? sharp(bgPath).resize(width, height, { fit: 'cover', position: 'centre' })
    : sharp({ create: { width, height, channels: 4, background: { r: 12, g: 9, b: 20, alpha: 1 } } });

  const composites = [];
  const voice = voiceForTour(tour);
  const wide = width > height;
  const titleLines = wrapText(tour.title, wide ? 24 : 18);
  const titleBaseY = wide ? height * 0.43 : height * 0.21;
  const titleLineStep = wide ? 68 : 62;
  const titleSvgLines = titleLines.map((line, i) =>
    `<text x="${wide ? 96 : width / 2}" y="${titleBaseY + i * titleLineStep}" font-family="Georgia, serif" font-size="${wide ? 58 : 50}" font-weight="700" fill="#fff6e9" ${wide ? '' : 'text-anchor="middle"'}>${escapeXml(line)}</text>`,
  ).join('');

  const scrimSvg = Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="scrim" x1="0" y1="0" x2="${wide ? '1' : '0'}" y2="${wide ? '0' : '1'}">
        <stop offset="0%" stop-color="#0b0812" stop-opacity="0.92"/>
        <stop offset="55%" stop-color="#0b0812" stop-opacity="0.62"/>
        <stop offset="100%" stop-color="#0b0812" stop-opacity="0.28"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#scrim)"/>
    <text x="${wide ? 96 : width / 2}" y="${wide ? height * 0.34 : height * 0.14}" font-family="system-ui, sans-serif" font-size="24" font-weight="700" letter-spacing="4" fill="${escapeXml(pres.accent || '#efc98e')}" ${wide ? '' : 'text-anchor="middle"'}>WOWCOSMOS VISUAL LORE TOUR</text>
    ${titleSvgLines}
    <text x="${wide ? 96 : width / 2}" y="${titleBaseY + titleLines.length * titleLineStep + 26}" font-family="system-ui, sans-serif" font-size="26" fill="#dfd4ef" ${wide ? '' : 'text-anchor="middle"'}>Narrated by ${escapeXml(voice.shortName)} · ${escapeXml(tour.durationLabel)}</text>
  </svg>`);

  composites.push({ input: scrimSvg, top: 0, left: 0 });

  if (pres.cutout) {
    const cutPath = join(projectRoot, pres.cutout.slice(1));
    const maxH = Math.round(height * (wide ? 0.86 : 0.48));
    const maxW = Math.round(width * (wide ? 0.44 : 0.82));
    const cutBuf = await sharp(cutPath).resize({ width: maxW, height: maxH, fit: 'inside' }).png().toBuffer();
    const cutMeta = await sharp(cutBuf).metadata();
    const left = wide ? Math.round(width * 0.74 - cutMeta.width / 2) : Math.round((width - cutMeta.width) / 2);
    const top = wide ? Math.round(height - cutMeta.height) : Math.round(height * 0.92 - cutMeta.height);
    composites.push({ input: cutBuf, left: Math.max(0, left), top: Math.max(0, top) });
  }

  await base.composite(composites).png().toFile(outPng);
}

async function composeSentenceFrame(srcRel, label, chapterTitle, captionText, accent, outPng, width, height) {
  const abs = join(projectRoot, srcRel.slice(1));
  const wide = width > height;
  const lines = wrapText(captionText, wide ? 68 : 34).slice(0, 4);
  const lineH = wide ? 40 : 44;
  const boxH = lines.length * lineH + 40;
  const boxW = wide ? width - 192 : width - 96;
  const boxX = Math.round((width - boxW) / 2);
  const boxY = height - boxH - (wide ? 44 : 130);

  const captionLinesSvg = lines.map((line, idx) =>
    `<text x="${width / 2}" y="${boxY + 46 + idx * lineH}" text-anchor="middle" font-family="Georgia, serif" font-size="${wide ? 30 : 33}" fill="#fff7ea">${escapeXml(line)}</text>`,
  ).join('');

  const overlaySvg = Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="vignette" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0b0812" stop-opacity="0.68"/>
        <stop offset="22%" stop-color="#0b0812" stop-opacity="0"/>
        <stop offset="68%" stop-color="#0b0812" stop-opacity="0"/>
        <stop offset="100%" stop-color="#0b0812" stop-opacity="0.88"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#vignette)"/>
    <text x="64" y="64" font-family="system-ui, sans-serif" font-size="20" font-weight="700" letter-spacing="3" fill="${escapeXml(accent || '#efc98e')}">${escapeXml(label.toUpperCase())}</text>
    <text x="64" y="102" font-family="Georgia, serif" font-size="34" font-weight="700" fill="#fff6e9">${escapeXml(chapterTitle)}</text>
    <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="16" fill="#0d0917" fill-opacity="0.76" stroke="${escapeXml(accent || '#efc98e')}" stroke-opacity="0.34" stroke-width="1.5"/>
    ${captionLinesSvg}
  </svg>`);

  await sharp(abs)
    .resize(width, height, { fit: 'cover', position: 'centre' })
    .composite([{ input: overlaySvg, top: 0, left: 0 }])
    .png()
    .toFile(outPng);
}

async function exportTourVideo(tour, { vertical = false, outDir = defaultOutDir, onlyStopId = null } = {}) {
  const width = vertical ? 1080 : 1920;
  const height = vertical ? 1920 : 1080;
  const fps = 30;
  const pres = presentationForTour(tour.id);
  const stops = onlyStopId ? tour.stops.filter(s => s.id === onlyStopId) : tour.stops;
  if (!stops.length) throw new Error(`No matching stops for tour "${tour.id}"`);

  const workDir = await mkdtemp(join(tmpdir(), `wowcosmos-vid-${tour.id}-`));
  try {
    await mkdir(outDir, { recursive: true });
    const segmentVideos = [];
    let totalDuration = 0;

    // 1. Intro title card (3.5s)
    const introDur = 3.5;
    const introPng = join(workDir, 'intro.png');
    await composeTitleFrame(tour, pres, introPng, width, height);
    const introMp4 = join(workDir, 'seg-00-intro.mp4');
    await execFileAsync('ffmpeg', [
      '-y',
      '-loop', '1', '-i', introPng,
      '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
      '-t', String(introDur),
      '-vf', `fade=t=in:st=0:d=0.6,fade=t=out:st=${(introDur - 0.5).toFixed(2)}:d=0.5`,
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', String(fps),
      '-c:a', 'aac', '-b:a', '128k', '-shortest',
      introMp4,
    ]);
    segmentVideos.push(introMp4);
    totalDuration += introDur;

    // 2. Multi-beat chapters (sentence-synced concept art & crisp captions)
    for (let i = 0; i < stops.length; i++) {
      const stop = stops[i];
      const audioAbs = join(projectRoot, stop.audio.slice(1));
      const dur = await probeDuration(audioAbs);
      const sentences = splitSentences(stop.narration);
      const timingKey = `${tour.id}/${stop.id}`;
      const ranges = audioTourTimings[timingKey]?.ranges;
      const chapterLabel = `${stop.eraLabel || `Chapter ${i + 1}`} · ${stop.placeName}`;

      const beatEntries = [];
      for (let sIdx = 0; sIdx < sentences.length; sIdx++) {
        const startSec = (ranges?.[sIdx]?.[0] ?? (sIdx / sentences.length)) * dur;
        const endSec = (ranges?.[sIdx]?.[1] ?? ((sIdx + 1) / sentences.length)) * dur;
        const beatDur = Math.max(0.5, endSec - startSec + (sIdx === sentences.length - 1 ? 0.55 : 0));
        const cue = resolveStageCue({ tour, stop, stopIndex: i, sentence: sentences[sIdx] });
        const artSrc = cue?.src || tourFallbackArt[tour.id]?.src;
        const beatPng = join(workDir, `stop-${i}-beat-${sIdx}.png`);
        await composeSentenceFrame(artSrc, chapterLabel, stop.title, sentences[sIdx], pres.accent, beatPng, width, height);
        beatEntries.push({ png: beatPng, duration: beatDur });
      }

      const beatListPath = join(workDir, `stop-${i}-beats.txt`);
      const beatListText = beatEntries.map(b => `file '${b.png}'\nduration ${b.duration.toFixed(3)}`).join('\n')
        + `\nfile '${beatEntries.at(-1).png}'\n`;
      await writeFile(beatListPath, beatListText);

      const stopMp4 = join(workDir, `seg-${String(i + 1).padStart(2, '0')}.mp4`);
      const stopDur = dur + 0.55;
      await execFileAsync('ffmpeg', [
        '-y',
        '-f', 'concat', '-safe', '0', '-i', beatListPath,
        '-i', audioAbs,
        '-t', stopDur.toFixed(2),
        '-vf', `fps=${fps},fade=t=in:st=0:d=0.4,fade=t=out:st=${Math.max(0.1, stopDur - 0.45).toFixed(2)}:d=0.45`,
        '-af', 'apad=pad_dur=0.55',
        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', String(fps),
        '-c:a', 'aac', '-b:a', '128k', '-shortest',
        stopMp4,
      ]);
      segmentVideos.push(stopMp4);
      totalDuration += stopDur;
    }

    // 3. Concat segments and mix ducked Suno orchestral theme
    const concatList = join(workDir, 'concat.txt');
    await writeFile(concatList, segmentVideos.map(p => `file '${p}'`).join('\n') + '\n');
    const mergedMp4 = join(workDir, 'merged.mp4');
    await execFileAsync('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', concatList, '-c', 'copy', mergedMp4]);

    const suffix = `${vertical ? '-short' : ''}${onlyStopId ? `-${onlyStopId}` : ''}`;
    const finalOut = join(outDir, `${tour.id}${suffix}.mp4`);
    const themeAbs = tour.theme ? join(projectRoot, tour.theme.slice(1)) : null;

    if (themeAbs) {
      await execFileAsync('ffmpeg', [
        '-y',
        '-i', mergedMp4,
        '-stream_loop', '-1', '-i', themeAbs,
        '-filter_complex', '[1:a]volume=0.14[bg];[0:a][bg]amix=inputs=2:duration=first:dropout_transition=2[a]',
        '-map', '0:v', '-map', '[a]',
        '-c:v', 'copy',
        '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart',
        finalOut,
      ], { maxBuffer: 20 * 1024 * 1024 });
    } else {
      await execFileAsync('ffmpeg', ['-y', '-i', mergedMp4, '-c', 'copy', '-movflags', '+faststart', finalOut]);
    }

    const st = await stat(finalOut);
    console.log(`[exported] ${finalOut} (${(st.size / (1024 * 1024)).toFixed(1)} MB · ~${Math.round(totalDuration)}s)`);
    return finalOut;
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function main() {
  const args = process.argv.slice(2);
  const tourArg = args.find(a => a.startsWith('--tour='));
  const stopArg = args.find(a => a.startsWith('--stop='));
  const vertical = args.includes('--vertical');
  if (!tourArg) {
    console.log('Usage: node scripts/export-tour-video.js --tour=<tour-id> [--stop=<stop-id>] [--vertical]');
    process.exit(0);
  }
  const tourId = tourArg.slice('--tour='.length);
  const onlyStopId = stopArg ? stopArg.slice('--stop='.length) : null;
  const tour = audioTours.find(t => t.id === tourId);
  if (!tour) throw new Error(`Unknown tour id "${tourId}"`);
  await exportTourVideo(tour, { vertical, onlyStopId });
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
