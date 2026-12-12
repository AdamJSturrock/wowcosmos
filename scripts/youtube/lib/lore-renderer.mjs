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

function concatenate(work, manifestName, clips, output) {
  const manifest = path.join(work, manifestName);
  fs.writeFileSync(manifest, clips.map(file => `file '${path.basename(file)}'`).join('\n') + '\n');
  run(['-f', 'concat', '-safe', '1', '-i', manifest, '-c', 'copy', '-movflags', '+faststart', output]);
}

async function brandBumper(page, job, work, kind, duration) {
  const logo = fs.readFileSync(local('/src/brand-masthead.webp')).toString('base64');
  const backdrop = fs.readFileSync(local('/src/home-hero-cosmos.webp')).toString('base64');
  const card = path.join(work, `${kind}.png`);
  const clip = path.join(work, `${kind}.mp4`);
  const isIntro = kind === 'intro';
  await page.setViewportSize({ width: job.width, height: job.height });
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box}
    body{margin:0;height:100vh;display:grid;place-items:center;text-align:center;
      background:linear-gradient(#0a0d1a72,#090b17e8),center / cover no-repeat url(data:image/webp;base64,${backdrop});
      color:#f7dea8;font-family:Arial,sans-serif}
    main{width:78vw;display:grid;justify-items:center;gap:28px}
    img{display:block;width:min(68vw,880px);height:auto}
    p{margin:0;font-size:${job.meta.isShort ? 31 : 30}px;font-weight:bold;letter-spacing:.13em}
  </style><main><img alt="WoWCosmos" src="data:image/webp;base64,${logo}">
  <p>${isIntro ? (job.format === 'lore-event' ? 'ATLAS EVENT REPLAY' : 'WARCRAFT LORE') : 'WOWCOSMOS.COM'}</p></main>`);
  await page.screenshot({ path: card });
  const fade = isIntro ? 'fade=t=in:st=0:d=0.2' : `fade=t=out:st=${duration - 0.35}:d=0.35`;
  run(['-loop', '1', '-framerate', String(FPS), '-i', card, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo',
    '-map', '0:v', '-map', '1:a', '-t', String(duration), '-vf', fade, ...VIDEO, ...AUDIO, clip]);
  return clip;
}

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
    clips.push(clip);
  }
  concatenate(work, 'segments.txt', clips, output);
  return { durationSec: cursor, marks };
}

async function renderEvent(browser, job, work, output, thumbnail, origin, recordFrames) {
  const captureFps = 15;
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
    await page.addStyleTag({ content: `
      html,body,.workspace,.map-panel,.map-shell{width:100vw!important;height:100vh!important;
        margin:0!important;min-height:0!important;overflow:hidden!important}
      .workspace,.map-panel{display:block!important}
      .launch-event-bar,.map-navigation,.map-title,.map-tools,.map-actions,.map-controls,.atlas-header-button,
      .era-timeline,.place-lore-dock,#index{display:none!important}
      #video-event-caption{position:fixed!important;top:63vh!important;left:13vw!important;width:74vw!important;
        box-sizing:border-box;margin:0!important;z-index:99999!important;padding:16px 23px;border-radius:10px;
        border:1px solid #ac8a57;background:#0c111bf2;color:#fff6e5;font:18px/1.4 Arial,sans-serif}
      #video-event-caption strong{display:block;color:#f6d8a0;font:bold 24px/1.1 Georgia,serif}
      #video-event-caption span{display:block;color:#dbc7a6;font:bold 16px/1.4 Arial,sans-serif;margin:6px 0}
      #video-event-caption p{margin:5px 0 0!important}
      *{cursor:none!important}
    ` });
    await page.evaluate(title => {
      const panel = document.createElement('section');
      panel.id = 'video-event-caption';
      const heading = document.createElement('strong');
      heading.textContent = title;
      panel.append(heading, document.createElement('span'), document.createElement('p'));
      document.body.append(panel);
      window.dispatchEvent(new Event('resize'));
    }, `${event.title} · Patch ${event.patch}`);
    const seek = (progress) => page.locator('.le-scrubber').evaluate((el, position) => {
      el.value = String(Math.round(position * 1000));
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, progress);
    const cdp = await context.newCDPSession(page);
    await seek(0);
    let currentPhase;
    await recordFrames(page, cdp, clip, job.width, job.height, durationSec * captureFps, async frame => {
      const time = frame / captureFps;
      const phase = phases.find(entry => time < entry.start + entry.duration);
      const position = (time - phase.start) / phase.duration;
      await seek(phase.tStart + (phase.tEnd - phase.tStart) * position);
      if (phase !== currentPhase) {
        currentPhase = phase;
        await page.locator('#video-event-caption').evaluate((panel, { title, caption }) => {
          panel.querySelector('span').textContent = title;
          panel.querySelector('p').textContent = caption;
          const box = panel.getBoundingClientRect();
          if (box.top < 0 || box.bottom > window.innerHeight) throw new Error('Atlas captions exceed the capture viewport.');
        }, phase);
      }
    }, captureFps);
  } finally {
    await context.close();
  }
  const sound = voice ? ['-i', voice] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'];
  run(['-i', clip, ...sound, '-map', '0:v', '-map', '1:a', '-af', normalizeAudio,
    '-t', String(durationSec), '-vf', `fps=${FPS}`, ...VIDEO, ...AUDIO, '-movflags', '+faststart', output]);
  if (thumbnail) run(['-ss', String(Math.floor(durationSec / 3)), '-i', output, '-frames:v', '1', thumbnail]);
  return { durationSec, marks: phases };
}

export async function renderLoreVideo({ browser, page, job, origin, recordFrames }) {
  const work = path.join(WORK_DIR, job.id);
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(work, { recursive: true });
  const output = path.join(EXPORT_ROOT, job.outputPath);
  const thumbnail = job.thumbnailPath && path.join(EXPORT_ROOT, job.thumbnailPath);
  const content = path.join(work, 'content.mp4');
  const temporary = path.join(work, 'finished.mp4');
  const temporaryThumbnail = thumbnail && path.join(work, 'thumbnail.png');
  try {
    const source = job.format === 'lore-event'
      ? await renderEvent(browser, job, work, content, temporaryThumbnail, origin, recordFrames)
      : await renderTour(page, job, work, content, temporaryThumbnail);
    const introSec = job.meta.isShort ? 1 : 2;
    const outroSec = job.meta.isShort ? 2 : 3;
    const durationSec = source.durationSec + introSec + outroSec;
    if (job.meta.isShort && durationSec >= 180) throw new Error(`Branded lore Short exceeds three minutes: ${job.id}.`);
    const intro = await brandBumper(page, job, work, 'intro', introSec);
    const outro = await brandBumper(page, job, work, 'outro', outroSec);
    concatenate(work, 'branded.txt', [intro, content, outro], temporary);
    const chapters = formatVideoChapters(
      source.marks.map((mark, index) => ({ ...mark, start: index === 0 ? 0 : mark.start + introSec })),
      durationSec,
    );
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
