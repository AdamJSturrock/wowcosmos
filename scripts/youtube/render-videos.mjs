#!/usr/bin/env node
// Batch Live-3D WebGL Video Renderer for WoWCosmos "Who's That Raid Boss?!" YouTube Shorts & Videos.
// Films real live 3D silhouettes & Borderlands comic reveals from https://wowcosmos.com/boss-quiz/
// using headless Google Chrome (Metal GPU WebGL), mixes -14 LUFS Kai announcer audio & Warcraft themes,
// composites Pokémon × Borderlands comic overlays, and outputs Rec. 709 MP4s (+ 16:9 thumbnails).

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { encodeBossChallengeUrl } from '../../src/boss-quiz-logic.js';
import { mixQuizAudio } from './lib/audio-mixer.mjs';
import { renderOverlaysForJob } from './lib/overlays.mjs';
import {
  EXPORT_ROOT,
  PRODUCTION_ORIGIN,
  WORK_DIR,
  ensureFactoryDirs,
  findChromeExecutable,
  loadPlaywright,
  loadQueue,
  saveQueue,
} from './lib/paths.mjs';

const FPS = 30;

const args = process.argv.slice(2);
const flagVal = (name, fallback = null) => {
  const prefix = `--${name}=`;
  const found = args.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
};
const hasFlag = (name) => args.includes(`--${name}`);

const countLimit = Number(flagVal('count', '2'));
const targetId = flagVal('id', null);
const filterFormat = flagVal('format', null);
const filterVariant = flagVal('variant', null);
const filterDifficulty = flagVal('difficulty', null);
const filmOrigin = flagVal('origin', PRODUCTION_ORIGIN);
const forceRerender = hasFlag('force');
const exportQaSheet = hasFlag('qa');

const CLEAN_BASE_CSS = `
  *, *::before, *::after { cursor: none !important; user-select: none !important; -webkit-user-select: none !important; }
  header, .site-header, .top-nav, nav.site-nav, .site-topbar, .page-nav, .bq-skip-link, footer, .site-footer { display: none !important; }
  ::-webkit-scrollbar { display: none !important; }
  .bq-choice-btn.is-trailer-hover {
    transform: translate(-3px, -3px) scale(1.02) !important;
    border-color: #ffd836 !important;
    box-shadow: 0 0 0 3px rgba(255, 216, 54, 0.82), 6px 6px 0 #09070f !important;
    background: linear-gradient(135deg, #2d224f, #3b2668) !important;
  }
`;

// 16:9 widescreen framing (1440×810 @ 1.333x = 1920×1080) — matches the official 30s trailer!
const WIDE_FIT_CSS = `
  ${CLEAN_BASE_CSS}
  body, html { overflow: hidden !important; }
  .bq-arena {
    max-width: 1380px !important;
    padding: 8px 24px 72px !important;
    gap: 6px !important;
  }
  .bq-stage {
    max-height: 482px !important;
    min-height: 460px !important;
  }
  .bq-choices {
    gap: 6px !important;
  }
  .bq-choice-btn {
    padding: 8px 14px !important;
  }
  .bq-reveal-dock {
    position: fixed !important;
    left: -9999px !important;
    opacity: 0 !important;
    pointer-events: none !important;
  }
`;

// 9:16 vertical Shorts framing (540×960 @ 2x = 1080×1920) — strictly respects YouTube Shorts safe zones!
const SHORTS_FIT_CSS = `
  ${CLEAN_BASE_CSS}
  body, html { overflow: hidden !important; height: 960px !important; }
  .bq-shell, main, [data-bq-screen="play"] {
    padding: 0 !important;
    margin: 0 !important;
    max-width: 540px !important;
  }
  .bq-arena {
    display: flex !important;
    flex-direction: column !important;
    box-sizing: border-box !important;
    width: 540px !important;
    height: 960px !important;
    max-height: 960px !important;
    min-height: 960px !important;
    padding: 86px 18px 244px !important;
    gap: 8px !important;
  }
  .bq-arena:has(.bq-stage[data-phase="mystery"]),
  .bq-arena:has(.bq-stage[data-phase="reveal"]) {
    height: 960px !important;
    max-height: 960px !important;
  }
  .bq-hud-quit, .bq-stage-tools { display: none !important; }
  .bq-hud-pill--variant { display: inline-flex !important; }
  .bq-stage {
    flex: 1 1 0 !important;
    min-height: 360px !important;
    max-height: 446px !important;
  }
  .bq-stage[data-phase="mystery"] .bq-model-lane,
  .bq-stage[data-phase="mystery"] .bq-model-host {
    min-height: 230px !important;
  }
  /* Reveal Phase: fit BOTH the live 3D boss AND the complete Borderlands comic name/raid/quote card cleanly! */
  .bq-stage[data-phase="reveal"] {
    flex: 1 1 0 !important;
    max-height: 452px !important;
    grid-template-rows: 242px minmax(0, 1fr) !important;
  }
  .bq-stage[data-phase="reveal"] .bq-model-lane,
  .bq-stage[data-phase="reveal"] .bq-model-host {
    min-height: 242px !important;
    height: 242px !important;
  }
  .bq-stage[data-phase="reveal"] .bq-callout-lane {
    padding: 4px 12px 10px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
  }
  .bq-reveal-lockup {
    gap: 4px !important;
  }
  .bq-result-stamp {
    font-size: 14px !important;
    padding: 2px 9px !important;
  }
  .bq-its-kicker {
    font-size: 15px !important;
    margin: 0 0 -4px !important;
  }
  .bq-reveal-name {
    font-size: 31px !important;
    line-height: 1.0 !important;
  }
  .bq-reveal-raid-bar {
    font-size: 11.5px !important;
    padding: 3px 9px !important;
  }
  .bq-reveal-tagline {
    font-size: 12px !important;
    padding: 4px 9px !important;
  }
  .bq-reveal-stats { display: none !important; }
  .bq-choices {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 7px !important;
    margin: 0 !important;
  }
  .bq-choice-btn {
    padding: 7px 9px !important;
    min-height: 54px !important;
  }
  .bq-choice-name {
    font-size: 13px !important;
    line-height: 1.15 !important;
  }
  .bq-choice-sub {
    font-size: 9.5px !important;
  }
  .bq-reveal-dock {
    position: fixed !important;
    left: -9999px !important;
    opacity: 0 !important;
    pointer-events: none !important;
  }
`;

function timingSpecForFormat(format) {
  switch (format) {
    case 'short-single':
      return { guessF: 135, revealF: 165, summaryF: 0, endF: 90 };   // 4.5s + 5.5s + 3.0s = 13.0s
    case 'short-gauntlet':
      return { guessF: 120, revealF: 126, summaryF: 0, endF: 96 };   // 3 × 8.2s + 3.2s = 27.8s
    case 'video-daily':
      return { guessF: 132, revealF: 132, summaryF: 165, endF: 135 }; // 5 × 8.8s + 5.5s + 4.5s = 54.0s
    case 'video-ranked':
      return { guessF: 126, revealF: 120, summaryF: 165, endF: 135 }; // 10 × 8.2s + 5.5s + 4.5s = 92.0s
    default:
      return { guessF: 135, revealF: 165, summaryF: 0, endF: 90 };
  }
}

async function injectCSS(page, id, css) {
  await page.evaluate(({ id, css }) => {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('style');
      el.id = id;
      document.head.appendChild(el);
    }
    el.textContent = css;
  }, { id, css });
}

async function waitRAF(page, count = 2) {
  await page.evaluate(
    (n) => new Promise((resolve) => {
      let left = n;
      const step = () => {
        if (--left <= 0) resolve();
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }),
    count,
  );
}

async function eagerLoadImages(page) {
  await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('img')];
    imgs.forEach((img) => { img.loading = 'eager'; img.decoding = 'sync'; });
    await Promise.all(imgs.map((img) => (img.complete ? Promise.resolve() : new Promise((res) => {
      img.addEventListener('load', res, { once: true });
      img.addEventListener('error', res, { once: true });
      setTimeout(res, 4000);
    }))));
  });
}

async function waitForRoundReady(page) {
  await page.waitForFunction(() => {
    const loader = document.querySelector('[data-model-loader]');
    const btns = [...document.querySelectorAll('.bq-choice-btn')];
    const stage = document.querySelector('.bq-stage');
    return (
      stage &&
      stage.getAttribute('data-phase') === 'mystery' &&
      loader &&
      loader.hidden &&
      btns.length === 4 &&
      btns.every((b) => !b.disabled)
    );
  }, { timeout: 60000 });
  await page.waitForTimeout(320);
  await waitRAF(page, 6);
}

async function highlightCorrectChoice(page, roundInfo) {
  return page.evaluate(({ id, name }) => {
    const btns = [...document.querySelectorAll('.bq-choice-btn')];
    const match =
      btns.find((b) => b.dataset.choiceId === String(id)) ||
      btns.find((b) => b.querySelector('.bq-choice-name')?.textContent?.trim() === name);
    if (match) {
      match.classList.add('is-trailer-hover');
      return true;
    }
    return false;
  }, roundInfo);
}

async function clickCorrectChoice(page, roundInfo) {
  const clicked = await page.evaluate(({ id, name }) => {
    const btns = [...document.querySelectorAll('.bq-choice-btn')];
    const match =
      btns.find((b) => b.dataset.choiceId === String(id)) ||
      btns.find((b) => b.querySelector('.bq-choice-name')?.textContent?.trim() === name);
    if (match) {
      match.classList.remove('is-trailer-hover');
      match.click();
      return { ok: true, matchedName: match.querySelector('.bq-choice-name')?.textContent?.trim() || name };
    }
    return {
      ok: false,
      available: btns.map((b) => `${b.dataset.choiceId}:${b.querySelector('.bq-choice-name')?.textContent?.trim()}`),
    };
  }, roundInfo);
  if (!clicked.ok) {
    throw new Error(`Choice mismatch for ${roundInfo.id} (${roundInfo.name}). Available: ${clicked.available.join(', ')}`);
  }
}

async function recordFramesToMp4(page, cdp, outMp4, width, height, totalFrames, onFrame) {
  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'warning',
    '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(FPS), '-i', '-',
    '-vf', `scale=${width}:${height}:flags=lanczos`,
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '13', '-pix_fmt', 'yuv420p',
    outMp4,
  ]);
  let stderr = '';
  ff.stderr.on('data', (d) => { stderr += d.toString(); });

  for (let i = 0; i < totalFrames; i++) {
    if (onFrame) await onFrame(i, totalFrames);
    await waitRAF(page, 2);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94 });
    const buf = Buffer.from(data, 'base64');
    if (!ff.stdin.write(buf)) await new Promise((res) => ff.stdin.once('drain', res));
  }
  ff.stdin.end();
  await new Promise((res, rej) => {
    ff.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg ${code}: ${stderr}`))));
  });
}

async function renderJob(browser, overlayPage, job) {
  const isShort = job.aspect === '9:16';
  const W = job.width;
  const H = job.height;
  const viewW = isShort ? 540 : 1440;
  const viewH = isShort ? 960 : 810;
  const dpr = W / viewW;
  const spec = timingSpecForFormat(job.format);

  const jobWorkDir = path.join(WORK_DIR, job.id);
  fs.rmSync(jobWorkDir, { recursive: true, force: true });
  fs.mkdirSync(jobWorkDir, { recursive: true });

  console.log(`\n━━━ Rendering [${job.id}] (${job.aspect}, ${job.variant}, ${job.difficulty}, ${job.rounds.length} round(s)) ━━━`);

  const ctx = await browser.newContext({
    viewport: { width: viewW, height: viewH },
    deviceScaleFactor: dpr,
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);

  // Seed Raider Tag & active audio icon state (Chrome itself is muted via --mute-audio)
  await page.addInitScript(() => {
    try {
      window.localStorage.setItem('wowcosmos-boss-quiz-v1', JSON.stringify({
        callsign: 'WoWCosmos',
        sfx: true,
        dailyStreak: 12,
        lastDailyDate: '',
        dailyCompleted: {},
        bestByDifficulty: {},
        bestEndless: { 'raid-boss:medium': 24 },
        leaderboard: [],
      }));
    } catch { /* ignore */ }
  });

  try {
    // Open exact seeded challenge URL so live game matches our catalog deterministically!
    const challengeUrl = encodeBossChallengeUrl(filmOrigin, {
      seed: job.seed,
      difficulty: job.difficulty,
      mode: job.mode === 'ranked' ? 'ranked' : 'daily',
      variant: job.variant,
      rivalName: 'Khadgar',
      rivalScore: Math.round(job.rounds.length * 900),
    });

    await page.goto(challengeUrl, { waitUntil: 'networkidle', timeout: 60000 });
    await injectCSS(page, 'yt-factory-fit', isShort ? SHORTS_FIT_CSS : WIDE_FIT_CSS);
    await page.waitForSelector('[data-challenge-accept]:not([hidden])', { timeout: 20000 });
    await page.click('[data-challenge-accept]');

    const clipSpecs = [];
    const audioRounds = [];
    let cursorF = 0;

    // ── Film each round (Silhouette -> Hover -> Click RIGHT answer -> Borderlands Reveal!) ──
    for (let r = 0; r < job.rounds.length; r++) {
      const roundInfo = job.rounds[r];
      await waitForRoundReady(page);
      await page.evaluate(() => window.scrollTo(0, 0));

      const roundFrames = spec.guessF + spec.revealF;
      const hoverF = Math.max(4, spec.guessF - 8);
      const clipPath = path.join(jobWorkDir, `round_${r}.mp4`);

      console.log(`  [round ${r + 1}/${job.rounds.length}] ${roundInfo.name} (${roundFrames}f, reveal@${spec.guessF}f)...`);
      let hovered = false;
      let clicked = false;
      await recordFramesToMp4(page, cdp, clipPath, W, H, roundFrames, async (i) => {
        if (!hovered && i === hoverF) {
          hovered = true;
          await highlightCorrectChoice(page, roundInfo);
        }
        if (!clicked && i === spec.guessF) {
          clicked = true;
          await clickCorrectChoice(page, roundInfo);
          await waitRAF(page, 2);
        }
      });

      clipSpecs.push({ file: clipPath, frames: roundFrames, xFrames: r === 0 ? 0 : 4 });
      const effectiveStartF = r === 0 ? 0 : cursorF - 4;
      audioRounds.push({
        index: r,
        startSec: effectiveStartF / FPS,
        revealSec: (effectiveStartF + spec.guessF) / FPS,
        endSec: (effectiveStartF + roundFrames) / FPS,
        audioSlug: roundInfo.audioSlug,
        announceQuestion: r === 0 || job.rounds.length <= 3 || r % 3 === 0,
      });
      cursorF = effectiveStartF + roundFrames;

      // Advance to next round (or summary screen after the final round of a full 5/10-round match)
      const needsNext = r < job.rounds.length - 1 || spec.summaryF > 0;
      if (needsNext) {
        await page.waitForSelector('[data-next-round]:not([hidden])', { timeout: 15000 });
        await page.evaluate(() => document.querySelector('[data-next-round]')?.click());
      }
    }

    // ── Optional Live Victory Summary + 1200×630 Comic Scorecard (for 16:9 5/10-round videos!) ──
    let summaryStartF = null;
    if (spec.summaryF > 0) {
      await injectCSS(page, 'yt-factory-fit', CLEAN_BASE_CSS);
      await page.waitForFunction(() => {
        const s = document.querySelector('[data-bq-screen="summary"]');
        return s && !s.hidden;
      }, { timeout: 25000 });
      await page.waitForTimeout(1000);
      await eagerLoadImages(page);

      const scoreScrollMax = await page.evaluate(() => {
        const share = document.querySelector('[data-share-panel]');
        if (!share) return 420;
        const rect = share.getBoundingClientRect();
        return Math.max(220, Math.min(rect.top + window.scrollY - 56, 620));
      });

      const summaryClip = path.join(jobWorkDir, 'summary.mp4');
      console.log(`  [summary] Victory Summary & Comic Scorecard (${spec.summaryF}f)...`);
      await recordFramesToMp4(page, cdp, summaryClip, W, H, spec.summaryF, async (i, total) => {
        const t = i / (total - 1);
        const p = t < 0.24 ? 0 : t > 0.86 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * ((t - 0.24) / 0.62));
        const y = p * scoreScrollMax;
        await page.evaluate((dy) => {
          const el = document.querySelector('[data-bq-screen="summary"]');
          if (el) el.style.transform = `translate3d(0, ${(-dy).toFixed(2)}px, 0)`;
        }, y);
      });
      await page.evaluate(() => {
        const el = document.querySelector('[data-bq-screen="summary"]');
        if (el) el.style.transform = '';
      });

      summaryStartF = cursorF - 4;
      clipSpecs.push({ file: summaryClip, frames: spec.summaryF, xFrames: 4 });
      cursorF = summaryStartF + spec.summaryF;
    }

    // ── Living Pokémon × Borderlands Sunburst End Card Backdrop ──
    const endClip = path.join(jobWorkDir, 'endcard.mp4');
    console.log(`  [endcard] Living Comic Sunburst CTA (${spec.endF}f)...`);
    await page.evaluate(() => {
      document.querySelector('[data-back-lobby]')?.click();
      document.querySelector('.bq-hud-quit')?.click();
    });
    await page.waitForFunction(() => {
      const l = document.querySelector('[data-bq-screen="lobby"]');
      return l && !l.hidden;
    }, { timeout: 15000 }).catch(async () => {
      await page.goto(`${filmOrigin}/boss-quiz/`, { waitUntil: 'networkidle', timeout: 45000 });
    });

    await injectCSS(page, 'yt-factory-endcard', `
      ${CLEAN_BASE_CSS}
      html, body { overflow: hidden !important; height: 100vh !important; }
      .bq-lobby-banner { height: 100vh !important; min-height: 100vh !important; max-height: 100vh !important; overflow: hidden !important; border: 0 !important; border-radius: 0 !important; margin: 0 !important; }
      .bq-hero-inner, #bq-lobby-setup, .bq-lobby-content { display: none !important; }
    `);
    await waitRAF(page, 4);
    await recordFramesToMp4(page, cdp, endClip, W, H, spec.endF, async (i, total) => {
      const t = i / (total - 1);
      const sc = 1.0 + t * 0.08;
      await page.evaluate((s) => {
        const bg = document.querySelector('.bq-split-bg--hero');
        if (bg) bg.style.transform = `scale(${s.toFixed(5)})`;
      }, sc);
    });

    const endCardStartF = cursorF - 6;
    clipSpecs.push({ file: endClip, frames: spec.endF, xFrames: 6 });
    const totalFrames = endCardStartF + spec.endF;
    const totalDurSec = totalFrames / FPS;

    // ── Mix Broadcast -14 LUFS Audio Master ──
    console.log(`  [audio] Mixing ${totalDurSec.toFixed(2)}s (-14 LUFS) with ${job.theme} + Kai announcer...`);
    const audioWav = path.join(jobWorkDir, 'master.wav');
    mixQuizAudio(
      {
        durationSec: totalDurSec,
        variant: job.variant,
        themeFile: job.theme,
        rounds: audioRounds,
        summaryStartSec: summaryStartF != null ? summaryStartF / FPS : null,
        endCardStartSec: endCardStartF / FPS,
      },
      audioWav,
      jobWorkDir,
    );

    // ── Render Crisp Comic PNG Overlays ──
    const { hudPng, endPng, thumbOvPng } = await renderOverlaysForJob(overlayPage, job, jobWorkDir);

    // ── Final FFmpeg Assembly (Rec. 709 TV-range, libx264, 48kHz AAC, +faststart) ──
    const finalMp4 = path.resolve(EXPORT_ROOT, job.outputPath);
    fs.mkdirSync(path.dirname(finalMp4), { recursive: true });

    const ffArgs = ['-y', '-loglevel', 'warning'];
    const filters = [];

    for (let i = 0; i < clipSpecs.length; i++) {
      const c = clipSpecs[i];
      ffArgs.push('-i', c.file);
      filters.push(
        `[${i}:v]scale=${W}:${H}:flags=lanczos,setsar=1,fps=${FPS},settb=1/${FPS},trim=start_frame=0:end_frame=${c.frames},setpts=PTS-STARTPTS,format=yuv420p[v${i}]`,
      );
    }

    const hudIdx = clipSpecs.length;
    const endOvIdx = clipSpecs.length + 1;
    const audIdx = clipSpecs.length + 2;
    ffArgs.push('-loop', '1', '-r', String(FPS), '-t', totalDurSec.toFixed(3), '-i', hudPng);
    ffArgs.push('-loop', '1', '-r', String(FPS), '-t', totalDurSec.toFixed(3), '-i', endPng);
    ffArgs.push('-i', audioWav);

    let accF = clipSpecs[0].frames;
    let prevLbl = 'v0';
    for (let i = 1; i < clipSpecs.length; i++) {
      const c = clipSpecs[i];
      const nextLbl = i === clipSpecs.length - 1 ? 'vxf' : `xf${i}`;
      if (c.xFrames === 0) {
        filters.push(`[${prevLbl}][v${i}]concat=n=2:v=1:a=0,settb=1/${FPS}[${nextLbl}]`);
        accF += c.frames;
      } else {
        const offF = accF - c.xFrames;
        const offSec = (offF / FPS).toFixed(6);
        const durSec = (c.xFrames / FPS).toFixed(6);
        filters.push(`[${prevLbl}][v${i}]xfade=transition=fade:duration=${durSec}:offset=${offSec},settb=1/${FPS}[${nextLbl}]`);
        accF = offF + c.frames;
      }
      prevLbl = nextLbl;
    }

    const hudEndF = Math.max(0, (summaryStartF != null ? summaryStartF : endCardStartF) - 2);
    filters.push('[vxf]eq=contrast=1.03:saturation=1.07,format=rgba[base0]');
    filters.push(`[${hudIdx}:v]fps=${FPS},settb=1/${FPS},format=rgba,fade=t=in:s=0:n=4:alpha=1,fade=t=out:s=${Math.max(0, hudEndF - 4)}:n=4:alpha=1[ovhud]`);
    filters.push(`[base0][ovhud]overlay=0:0:enable='between(n,0,${hudEndF})'[base1]`);
    filters.push(`[${endOvIdx}:v]fps=${FPS},settb=1/${FPS},format=rgba,fade=t=in:s=${endCardStartF + 2}:n=8:alpha=1[ovend]`);
    filters.push(`[base1][ovend]overlay=0:0:enable='between(n,${endCardStartF + 2},${totalFrames - 1})'[vcomp]`);
    filters.push(
      `[vcomp]scale=out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=t=in:s=0:n=4,fade=t=out:s=${totalFrames - 10}:n=10,trim=start_frame=0:end_frame=${totalFrames},setpts=PTS-STARTPTS[vout]`,
    );

    ffArgs.push(
      '-filter_complex', filters.join(';'),
      '-map', '[vout]',
      '-map', `${audIdx}:a`,
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p',
      '-r', String(FPS), '-t', totalDurSec.toFixed(3),
      '-c:a', 'aac', '-b:a', '256k', '-ar', '48000',
      '-movflags', '+faststart',
      finalMp4,
    );

    console.log(`  [encode] Assembling final Rec. 709 MP4 -> ${path.basename(finalMp4)}...`);
    execFileSync('ffmpeg', ffArgs, { stdio: 'inherit' });

    // Generate high-CTR 16:9 YouTube Thumbnail PNG for widescreen videos
    if (!isShort && job.thumbnailPath && thumbOvPng) {
      const thumbOut = path.resolve(EXPORT_ROOT, job.thumbnailPath);
      fs.mkdirSync(path.dirname(thumbOut), { recursive: true });
      const rawThumb = path.join(jobWorkDir, 'thumb_raw.png');
      const revealSampleSec = (audioRounds[0].revealSec + 1.1).toFixed(2);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', revealSampleSec, '-i', finalMp4, '-frames:v', '1', rawThumb]);
      execFileSync('ffmpeg', [
        '-y', '-loglevel', 'error',
        '-i', rawThumb,
        '-i', thumbOvPng,
        '-filter_complex', '[0:v][1:v]overlay=0:0',
        thumbOut,
      ]);
      console.log(`  [thumb] Saved ${path.basename(thumbOut)}`);
    }

    // Write metadata sidecar next to MP4 for manual inspection / external tools
    const sidecarPath = finalMp4.replace(/\.mp4$/i, '.meta.json');
    fs.writeFileSync(
      sidecarPath,
      `${JSON.stringify({ id: job.id, format: job.format, aspect: job.aspect, durationSec: totalDurSec, ...job.meta }, null, 2)}\n`,
    );

    if (exportQaSheet) {
      const qaPath = finalMp4.replace(/\.mp4$/i, '.qa.jpg');
      const thumbW = isShort ? 270 : 480;
      const thumbH = isShort ? 480 : 270;
      const cols = isShort ? 5 : 5;
      const rows = Math.max(1, Math.ceil(totalDurSec / (cols * (totalDurSec > 45 ? 3 : 1))));
      const sampleFps = totalDurSec > 45 ? '1/3' : '1';
      execFileSync('ffmpeg', [
        '-y', '-loglevel', 'error',
        '-i', finalMp4,
        '-vf', `fps=${sampleFps},scale=${thumbW}:${thumbH},tile=${cols}x${rows}`,
        '-frames:v', '1',
        qaPath,
      ]);
      console.log(`  [qa] Saved contact sheet ${path.basename(qaPath)}`);
    }

    const sizeMb = (fs.statSync(finalMp4).size / (1024 * 1024)).toFixed(2);
    console.log(`  ✓ DONE: ${finalMp4} (${totalDurSec.toFixed(1)}s, ${sizeMb} MB)`);

    // Clean temp working clips to save disk space
    fs.rmSync(jobWorkDir, { recursive: true, force: true });
    return { durationSec: totalDurSec, sizeMb: Number(sizeMb) };
  } finally {
    await ctx.close();
  }
}

// ── Main CLI Runner ─────────────────────────────────────────────────────────
ensureFactoryDirs();
const queue = loadQueue();
if (!queue || !Array.isArray(queue.items)) {
  console.error('No queue found. Run `npm run youtube:plan` first.');
  process.exit(1);
}

const candidates = queue.items.filter((item) => {
  if (item.format === 'trailer') return false;
  if (targetId) return item.id === targetId;
  if (!forceRerender && (item.status === 'rendered' || item.status === 'uploaded')) return false;
  if (filterFormat && item.format !== filterFormat) return false;
  if (filterVariant && item.variant !== filterVariant) return false;
  if (filterDifficulty && item.difficulty !== filterDifficulty) return false;
  return true;
});

const batch = targetId ? candidates : candidates.slice(0, countLimit);
if (!batch.length) {
  console.log('No matching pending videos to render.');
  process.exit(0);
}

console.log(`Launching headless Chrome (Metal GPU WebGL) to render ${batch.length} video(s) from ${filmOrigin}...`);
const { chromium } = await loadPlaywright();
const executablePath = findChromeExecutable();
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: [
    '--use-gl=angle',
    '--use-angle=metal',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--disable-dev-shm-usage',
    '--no-sandbox',
    '--mute-audio',
  ],
});

const overlayCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const overlayPage = await overlayCtx.newPage();

let renderedOk = 0;
let renderedErr = 0;

try {
  for (const job of batch) {
    try {
      const stats = await renderJob(browser, overlayPage, job);
      job.status = 'rendered';
      job.renderedAt = new Date().toISOString();
      job.durationSec = stats.durationSec;
      job.sizeMb = stats.sizeMb;
      saveQueue(queue);
      renderedOk++;
    } catch (err) {
      console.error(`  ✗ FAILED [${job.id}]:`, err?.message || err);
      job.lastError = String(err?.message || err);
      saveQueue(queue);
      renderedErr++;
    }
  }
} finally {
  await overlayCtx.close();
  await browser.close();
}

console.log(`\nRender batch complete: ${renderedOk} succeeded, ${renderedErr} failed.`);
if (renderedErr > 0) process.exitCode = 1;
