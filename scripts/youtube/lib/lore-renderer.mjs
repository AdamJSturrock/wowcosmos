import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { tourFallbackArt, resolveStageCue } from '../../../src/audio-tour-stage.js';
import { audioTours } from '../../../src/audio-tours-data.js';
import { escape } from '../../../src/cartography.js';
import { formatVideoChapters, withRoundChapters } from './chapters.mjs';
import { loreEventsById, loreToursById } from './lore-catalog.mjs';
import { EXPORT_ROOT, REPO_ROOT, WORK_DIR } from './paths.mjs';

const FPS = 30;
const AUDIO = ['-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2'];
const VIDEO = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p'];
const normalizeAudio = 'loudnorm=I=-16:TP=-1.5:LRA=11,apad';
const run = args => execFileSync('ffmpeg', ['-nostdin', '-y', '-v', 'error', ...args], { stdio: 'inherit' });
const local = (url) => path.join(REPO_ROOT, url.replace(/^\//, ''));

function audioDuration(file) {
  const output = execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file,
  ], { encoding: 'utf8' });
  const seconds = Number(output.trim());
  if (!(seconds > 0)) throw new Error(`Could not measure narration ${file}.`);
  return seconds;
}

function ownedArt(tour, stop) {
  const cue = resolveStageCue({ tour, stop, sentence: stop.title });
  const candidates = [cue, tourFallbackArt[tour.id]];
  for (const art of candidates) {
    if (!art?.src?.startsWith('/src/') || !/^WoWCosmos/.test(art.credit ?? '')) continue;
    const file = local(art.src);
    if (fs.existsSync(file)) return file;
  }
  return local('/src/home-hero-cosmos.webp');
}

async function chapterCard(page, job, tour, stop, index, out) {
  const background = fs.readFileSync(ownedArt(tour, stop)).toString('base64');
  const short = job.meta.isShort;
  await page.setViewportSize({ width: job.width, height: job.height });
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box} body{margin:0;color:#fff5e2;background:#090911;font-family:Arial,sans-serif}
    .frame{position:absolute;inset:0;background:center / cover no-repeat url(data:image/webp;base64,${background})}
    .shade{position:absolute;inset:0;background:${short
      ? 'linear-gradient(0deg,#080813 10%,#0e0b1ace 31%,transparent 71%),linear-gradient(180deg,#0d0a19b8,transparent 25%)'
      : 'linear-gradient(90deg,#080a16 0%,#10111bdc 34%,transparent 85%),linear-gradient(0deg,#080911ab,transparent 27%)'}}
    .brand{position:absolute;left:${short ? '8%' : '6%'};top:${short ? '10%' : '9%'};font:bold 30px Arial;letter-spacing:.16em;color:#f5d89b}
    .copy{position:absolute;left:${short ? '8%' : '6%'};bottom:${short ? '24%' : '16%'};width:${short ? '75%' : '49%'}}
    .chapter{margin:0 0 20px;color:#f5d89b;font:bold ${short ? '30px' : '24px'} Arial;letter-spacing:.11em;text-transform:uppercase}
    h1{font:bold ${short ? '76px' : '84px'}/1.09 Georgia,serif;margin:0 0 23px;text-wrap:balance}
    .subtitle{font:${short ? '35px' : '30px'}/1.35 Arial;margin:0;color:#f3e8ce}
    .place{font:bold 24px Arial;letter-spacing:.12em;margin-top:28px;color:#c9b898;text-transform:uppercase}
  </style>
  <div class="frame"></div><div class="shade"></div><div class="brand">WOWCOSMOS</div>
  <main class="copy">
    <p class="chapter">${short ? 'Warcraft Lore' : `Chapter ${index + 1} of ${tour.stops.length}`}</p>
    <h1>${escape(short ? stop.title : tour.title)}</h1>
    <p class="subtitle">${escape(short ? tour.title : stop.title)}</p>
    <p class="place">${escape(stop.placeName ?? '')}</p>
  </main>`);
  await page.screenshot({ path: out });
}

async function renderTour(page, job, work, output, thumbnail) {
  const tour = loreToursById.get(job.source.tourId);
  if (!tour) throw new Error(`Unknown lore tour ${job.source.tourId}.`);
  const chapters = Number.isInteger(job.source.chapter) ? [job.source.chapter] : tour.stops.map((_, i) => i);
  let cursor = 0;
  const clips = [];
  const marks = [];
  for (const [position, index] of chapters.entries()) {
    const stop = tour.stops[index];
    const voice = local(stop.audio);
    const duration = Math.max(10, Math.ceil(audioDuration(voice)));
    if (job.meta.isShort && duration >= 180) throw new Error(`Chapter is too long for a Short: ${stop.id}.`);
    const image = path.join(work, `card-${position}.png`);
    const clip = path.join(work, `chapter-${position}.mp4`);
    await chapterCard(page, job, tour, stop, index, image);
    if (position === 0 && thumbnail) fs.copyFileSync(image, thumbnail);
    run(['-loop', '1', '-framerate', String(FPS), '-i', image, '-i', voice,
      '-map', '0:v', '-map', '1:a', '-af', normalizeAudio, '-t', String(duration),
      ...VIDEO, ...AUDIO, clip]);
    marks.push({ start: cursor, title: stop.title });
    cursor += duration;
    clips.push(`file '${path.basename(clip)}'`);
  }
  const manifest = path.join(work, 'segments.txt');
  fs.writeFileSync(manifest, clips.join('\n') + '\n');
  run(['-f', 'concat', '-safe', '1', '-i', manifest, '-c', 'copy', '-movflags', '+faststart', output]);
  return { durationSec: cursor, chapters: formatVideoChapters(marks, cursor) };
}

async function renderEvent(browser, job, work, output, thumbnail, origin, recordFrames) {
  const event = loreEventsById.get(job.source.eventId);
  if (!event) throw new Error(`Unknown Atlas event ${job.source.eventId}.`);
  const narrated = audioTours.flatMap(tour => tour.stops).find(stop => stop.launchEventId === event.id);
  const voice = narrated ? local(narrated.audio) : null;
  const total = Math.max(Math.ceil(event.durationSec), voice ? Math.ceil(audioDuration(voice)) : 0);
  let cursor = 0;
  const phases = event.phases.map(phase => {
    const duration = Math.max(10, Math.round(total * (phase.tEnd - phase.tStart)));
    const segment = { ...phase, start: cursor, duration };
    cursor += duration;
    return segment;
  });
  const durationSec = cursor;
  const clip = path.join(work, 'atlas.mp4');
  const context = await browser.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 4 / 3 });
  try {
    const page = await context.newPage();
    const url = new URL(job.meta.playUrl);
    await page.goto(new URL(url.pathname + url.hash, origin).href, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const replay = page.locator('.launch-event-bar:not([hidden])');
    await replay.waitFor({ timeout: 40000 });
    const play = replay.locator('.le-play-btn');
    if ((await play.getAttribute('aria-label')) === 'Pause') await play.evaluate(el => el.click());
    await replay.evaluate(el => document.body.append(el));
    await page.addStyleTag({ content: `
      html,body,.workspace,.map-panel,.map-shell{width:100vw!important;height:100vh!important;
        margin:0!important;min-height:0!important;overflow:hidden!important}
      .workspace,.map-panel{display:block!important}
      .launch-event-bar .le-head-controls,.le-transport,.le-phases,.le-quick-actions,
      .map-navigation,.map-title,.map-tools,.map-actions,.map-controls,.atlas-header-button,
      .era-timeline,.place-lore-dock,#index{display:none!important}
      body>.launch-event-bar{position:fixed!important;inset:auto auto 32px 50%!important;z-index:100!important;
        transform:translateX(-50%)!important;width:min(960px,86vw)!important}
      .launch-event-bar .le-caption{font-size:17px!important}
      *{cursor:none!important}
    ` });
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    const visible = await replay.evaluate(el => {
      const box = el.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= window.innerHeight;
    });
    if (!visible) throw new Error('The Atlas event caption panel does not fit inside the capture viewport.');
    const seek = (progress) => page.locator('.le-scrubber').evaluate((el, position) => {
      el.value = String(Math.round(position * 1000));
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, progress);
    const cdp = await context.newCDPSession(page);
    await seek(0);
    await recordFrames(page, cdp, clip, job.width, job.height, durationSec * FPS, async frame => {
      const time = frame / FPS;
      const phase = phases.find(entry => time < entry.start + entry.duration);
      const position = (time - phase.start) / phase.duration;
      await seek(phase.tStart + (phase.tEnd - phase.tStart) * position);
    });
  } finally {
    await context.close();
  }
  const sound = voice ? ['-i', voice] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'];
  run(['-i', clip, ...sound, '-map', '0:v', '-map', '1:a', '-af', normalizeAudio,
    '-t', String(durationSec), '-c:v', 'copy', ...AUDIO, '-movflags', '+faststart', output]);
  if (thumbnail) run(['-ss', String(Math.floor(durationSec / 3)), '-i', output, '-frames:v', '1', thumbnail]);
  return { durationSec, chapters: formatVideoChapters(phases, durationSec) };
}

export async function renderLoreVideo({ browser, page, job, origin, recordFrames }) {
  const work = path.join(WORK_DIR, job.id);
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(work, { recursive: true });
  const output = path.join(EXPORT_ROOT, job.outputPath);
  const thumbnail = job.thumbnailPath && path.join(EXPORT_ROOT, job.thumbnailPath);
  const temporary = path.join(work, 'finished.mp4');
  const temporaryThumbnail = thumbnail && path.join(work, 'thumbnail.png');
  try {
    const { durationSec, chapters } = job.format === 'lore-event'
      ? await renderEvent(browser, job, work, temporary, temporaryThumbnail, origin, recordFrames)
      : await renderTour(page, job, work, temporary, temporaryThumbnail);
    const description = withRoundChapters(job.meta.description, chapters);
    const sizeMb = Number((fs.statSync(temporary).size / 1048576).toFixed(2));
    fs.renameSync(temporary, output);
    if (thumbnail) fs.renameSync(temporaryThumbnail, thumbnail);
    fs.writeFileSync(output.replace(/\.mp4$/, '.meta.json'),
      JSON.stringify({ id: job.id, format: job.format, aspect: job.aspect, durationSec, ...job.meta, description, chapters }, null, 2) + '\n');
    console.log(`  ✓ DONE: ${output} (${durationSec}s, ${sizeMb} MB)`);
    return { durationSec, sizeMb, description, chapters };
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}
