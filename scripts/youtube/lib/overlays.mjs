import fs from 'node:fs';
import path from 'node:path';
import { BOSS_QUIZ_DIFFICULTIES, QUIZ_VARIANTS } from '../../../src/boss-quiz-logic.js';
import { REPO_ROOT } from './paths.mjs';

const logoDataUriCache = new Map();

function logoDataUri(variantId) {
  if (logoDataUriCache.has(variantId)) return logoDataUriCache.get(variantId);
  const rel = QUIZ_VARIANTS[variantId]?.logoSrc || '/src/quiz-logo-raid-boss.webp';
  const abs = path.join(REPO_ROOT, rel.replace(/^\/+/, ''));
  const uri = `data:image/webp;base64,${fs.readFileSync(abs).toString('base64')}`;
  logoDataUriCache.set(variantId, uri);
  return uri;
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function baseCss(w, h) {
  return `
    @import url('https://fonts.googleapis.com/css2?family=Bangers&family=Barlow+Condensed:wght@700;800;900&family=DM+Sans:wght@500;700;800&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${w}px;
      height: ${h}px;
      background: transparent;
      overflow: hidden;
      font-family: 'DM Sans', sans-serif;
      color: #fff;
      -webkit-font-smoothing: antialiased;
    }
  `;
}

// ── 9:16 SHORTS OVERLAYS (1080×1920, respecting YouTube Shorts HUD safe zones!) ──

function shortHudOverlayHtml({ variant, difficulty, format, roundCount }) {
  const vMeta = QUIZ_VARIANTS[variant];
  const dMeta = BOSS_QUIZ_DIFFICULTIES[difficulty];
  const hookLine =
    format === 'short-gauntlet'
      ? `CAN YOU GO ${roundCount}/${roundCount}?!`
      : difficulty === 'insane'
        ? 'INSANE · ROTATED 3D SILHOUETTE!'
        : `GUESS BEFORE THE REVEAL!`;

  return `
    <!-- Top safe header (centered cleanly above HUD, below top notch) -->
    <div style="position:fixed;top:74px;left:36px;right:36px;display:flex;align-items:center;justify-content:center;">
      <div style="display:flex;align-items:center;gap:14px;padding:10px 28px;border-radius:14px;background:rgba(10,8,22,0.95);border:3px solid ${dMeta.accent};box-shadow:5px 5px 0 #07050f;transform:skewX(-6deg);">
        <span style="transform:skewX(6deg);padding:4px 14px;border-radius:7px;background:${dMeta.accent};color:#09070f;font-family:'Barlow Condensed',sans-serif;font-size:26px;font-weight:900;letter-spacing:0.10em;text-transform:uppercase;">${esc(dMeta.label)}</span>
        <span style="transform:skewX(6deg);font-family:'Barlow Condensed',sans-serif;font-size:28px;font-weight:900;letter-spacing:0.06em;color:#fff8e8;text-transform:uppercase;">${esc(hookLine)}</span>
      </div>
    </div>

    <!-- Bottom CTA strip positioned cleanly BELOW choice buttons (y=1585..1665) & ABOVE YouTube Shorts bottom caption HUD -->
    <div style="position:fixed;left:36px;right:148px;bottom:255px;display:flex;align-items:center;justify-content:flex-start;">
      <div style="display:inline-flex;align-items:center;gap:14px;padding:11px 24px;border-radius:14px;background:rgba(12,9,24,0.96);border:3px solid ${vMeta.accent};box-shadow:5px 5px 0 #07050f;transform:skewX(-5deg);">
        <span style="transform:skewX(5deg);padding:4px 12px;border-radius:6px;background:${vMeta.accent};color:#09070f;font-family:'Barlow Condensed',sans-serif;font-size:22px;font-weight:900;letter-spacing:0.10em;">PLAY FREE</span>
        <span style="transform:skewX(5deg);font-family:'Bangers',cursive;font-size:32px;letter-spacing:0.08em;color:#fff8e8;">WOWCOSMOS.COM/BOSS-QUIZ</span>
      </div>
    </div>
  `;
}

function shortEndCardHtml({ variant, difficulty, format, roundCount }) {
  const vMeta = QUIZ_VARIANTS[variant];
  const dMeta = BOSS_QUIZ_DIFFICULTIES[difficulty];
  const logo = logoDataUri(variant);
  const promptText =
    format === 'short-gauntlet'
      ? `COMMENT YOUR SCORE: 0/${roundCount} · 1/${roundCount} · 2/${roundCount} · ${roundCount}/${roundCount}!`
      : 'DID YOU GET IT?! COMMENT BELOW!';

  return `
    <div style="position:fixed;inset:0;background:radial-gradient(ellipse at 50% 42%, rgba(9,7,20,0.88) 0%, rgba(9,7,20,0.72) 55%, rgba(9,7,20,0.52) 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:140px 64px 360px;text-align:center;">
      <div style="padding:10px 28px;border-radius:999px;background:rgba(14,10,28,0.96);border:3px solid ${dMeta.accent};box-shadow:5px 5px 0 #07050f;font-family:'Barlow Condensed',sans-serif;font-size:26px;font-weight:900;letter-spacing:0.14em;color:${dMeta.accent};text-transform:uppercase;margin-bottom:26px;">
        ${esc(promptText)}
      </div>

      <img src="${logo}" style="width:740px;max-width:92%;height:auto;filter:drop-shadow(0 18px 36px rgba(0,0,0,0.95)) drop-shadow(0 0 36px rgba(255,216,54,0.34));margin-bottom:28px;" />

      <div style="font-family:'Barlow Condensed',sans-serif;font-size:30px;font-weight:900;letter-spacing:0.10em;color:#fff8e8;text-transform:uppercase;margin-bottom:26px;text-shadow:0 3px 12px rgba(0,0,0,0.95);">
        FREE IN BROWSER · 3,600+ LIVE 3D MODELS · NO SIGN-UP
      </div>

      <div style="padding:20px 44px;border-radius:18px;background:linear-gradient(135deg, #ffd836, #ff9f1c);border:4px solid #09070f;box-shadow:8px 8px 0 #09070f, 0 0 54px rgba(255,216,54,0.62);font-family:'Bangers',cursive;font-size:50px;letter-spacing:0.08em;color:#09070f;transform:skewX(-4deg);margin-bottom:24px;">
        <span style="display:inline-block;transform:skewX(4deg);">WOWCOSMOS.COM/BOSS-QUIZ</span>
      </div>

      <div style="font-family:'Barlow Condensed',sans-serif;font-size:24px;font-weight:800;letter-spacing:0.08em;color:rgba(255,248,232,0.88);text-transform:uppercase;">
        PLAY THIS EXACT SEED — LINK IN DESCRIPTION!
      </div>

      <div style="position:fixed;left:40px;right:140px;bottom:290px;text-align:center;font-size:17px;font-weight:600;color:rgba(248,244,255,0.78);text-shadow:0 2px 8px rgba(0,0,0,0.95);">
        Fan-made project · Not affiliated with Blizzard Entertainment
      </div>
    </div>
  `;
}

// ── 16:9 WIDESCREEN OVERLAYS (1920×1080, matching the official trailer!) ────

function wideBottomBarHtml({ variant, difficulty, roundCount, mode }) {
  const vMeta = QUIZ_VARIANTS[variant];
  const dMeta = BOSS_QUIZ_DIFFICULTIES[difficulty];
  const modeText = mode === 'ranked' ? `RANKED ${roundCount}-ROUND` : `DAILY ${roundCount}-ROUND`;
  return `
    <div style="position:fixed;left:0;right:0;bottom:0;height:112px;background:linear-gradient(to top, rgba(7,5,15,0.92) 0%, rgba(7,5,15,0.45) 62%, rgba(7,5,15,0) 100%);display:flex;align-items:flex-end;justify-content:center;padding:0 48px 16px;">
      <div style="display:flex;align-items:center;gap:16px;padding:9px 28px;border-radius:12px;background:rgba(12,9,24,0.95);border:3px solid ${dMeta.accent};box-shadow:5px 5px 0 #07050f;transform:skewX(-6deg);">
        <span style="transform:skewX(6deg);padding:4px 12px;border-radius:7px;background:${dMeta.accent};color:#09070f;font-family:'Barlow Condensed',sans-serif;font-size:20px;font-weight:900;letter-spacing:0.12em;text-transform:uppercase;">${esc(dMeta.label)} · ${esc(modeText)}</span>
        <span style="transform:skewX(6deg);font-family:'Barlow Condensed',sans-serif;font-size:25px;font-weight:900;letter-spacing:0.06em;color:#fff8e8;text-transform:uppercase;">PLAY THIS EXACT SEED FREE AT <span style="color:${vMeta.accent};">WOWCOSMOS.COM/BOSS-QUIZ</span></span>
      </div>
    </div>
  `;
}

function wideEndCardHtml({ variant, difficulty, roundCount }) {
  const dMeta = BOSS_QUIZ_DIFFICULTIES[difficulty];
  const logo = logoDataUri(variant);
  return `
    <div style="position:fixed;inset:0;background:radial-gradient(ellipse at 50% 45%, rgba(8,6,18,0.88) 0%, rgba(8,6,18,0.66) 54%, rgba(8,6,18,0.44) 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 72px 44px;">
      <div style="padding:10px 30px;border-radius:999px;background:rgba(14,10,28,0.95);border:2.5px solid ${dMeta.accent};box-shadow:5px 5px 0 #07050f;font-family:'Barlow Condensed',sans-serif;font-size:24px;font-weight:900;letter-spacing:0.16em;color:${dMeta.accent};text-transform:uppercase;margin-bottom:20px;">
        COMMENT YOUR SCORE OUT OF ${roundCount} &nbsp;&middot;&nbsp; PLAY THIS EXACT SEED BELOW!
      </div>

      <img src="${logo}" style="width:620px;height:auto;filter:drop-shadow(0 16px 36px rgba(0,0,0,0.95)) drop-shadow(0 0 32px rgba(255,216,54,0.32));margin-bottom:24px;" />

      <div style="display:flex;align-items:center;gap:16px;margin-bottom:30px;">
        <span style="padding:7px 18px;border-radius:10px;background:rgba(10,8,20,0.92);border:2px solid #ffd836;font-family:'Barlow Condensed',sans-serif;font-size:21px;font-weight:900;color:#ffd836;">439 RAID BOSSES</span>
        <span style="padding:7px 18px;border-radius:10px;background:rgba(10,8,20,0.92);border:2px solid #2ee58a;font-family:'Barlow Condensed',sans-serif;font-size:21px;font-weight:900;color:#2ee58a;">80+ WORLD BOSSES</span>
        <span style="padding:7px 18px;border-radius:10px;background:rgba(10,8,20,0.92);border:2px solid #38d9ff;font-family:'Barlow Condensed',sans-serif;font-size:21px;font-weight:900;color:#38d9ff;">103 HEROES</span>
        <span style="padding:7px 18px;border-radius:10px;background:rgba(10,8,20,0.92);border:2px solid #ff9426;font-family:'Barlow Condensed',sans-serif;font-size:21px;font-weight:900;color:#ff9426;">2,982 BATTLE PETS</span>
      </div>

      <div style="padding:18px 54px;border-radius:16px;background:linear-gradient(135deg, #ffd836, #ff9f1c);border:4px solid #09070f;box-shadow:8px 8px 0 #09070f, 0 0 54px rgba(255,216,54,0.62);font-family:'Bangers',cursive;font-size:48px;letter-spacing:0.10em;color:#09070f;transform:skewX(-4deg);">
        <span style="display:inline-block;transform:skewX(4deg);">WOWCOSMOS.COM/BOSS-QUIZ</span>
      </div>

      <div style="position:fixed;bottom:0;left:0;right:0;padding:22px 40px 24px;background:linear-gradient(to top, rgba(6,5,14,0.96) 0%, rgba(6,5,14,0.65) 70%, rgba(6,5,14,0) 100%);text-align:center;font-size:19px;font-weight:600;color:rgba(248,244,255,0.9);text-shadow:0 2px 10px rgba(0,0,0,0.98);">
        Free to Play &middot; No Sign-Up &middot; Fan-made project &middot; Not affiliated with Blizzard Entertainment
      </div>
    </div>
  `;
}

function wideThumbnailOverlayHtml({ variant, difficulty, roundCount }) {
  const dMeta = BOSS_QUIZ_DIFFICULTIES[difficulty];
  const logo = logoDataUri(variant);
  return `
    <div style="position:fixed;top:30px;left:36px;display:flex;align-items:center;gap:16px;">
      <img src="${logo}" style="width:320px;height:auto;filter:drop-shadow(0 10px 24px rgba(0,0,0,0.95));" />
    </div>
    <div style="position:fixed;top:36px;right:36px;display:flex;flex-direction:column;align-items:flex-end;gap:12px;">
      <div style="padding:12px 30px;border-radius:14px;background:${dMeta.accent};border:4px solid #09070f;box-shadow:6px 6px 0 #09070f;transform:skewX(-6deg);">
        <span style="display:inline-block;transform:skewX(6deg);font-family:'Bangers',cursive;font-size:44px;letter-spacing:0.08em;color:#09070f;">${esc(dMeta.label.toUpperCase())} · ${roundCount} ROUNDS</span>
      </div>
      <div style="padding:8px 24px;border-radius:10px;background:rgba(10,8,22,0.95);border:3px solid #ffd836;box-shadow:5px 5px 0 #09070f;transform:skewX(-6deg);">
        <span style="display:inline-block;transform:skewX(6deg);font-family:'Barlow Condensed',sans-serif;font-size:28px;font-weight:900;letter-spacing:0.08em;color:#ffd836;">CAN YOU GO ${roundCount}/${roundCount}?!</span>
      </div>
    </div>
  `;
}

async function renderPng(page, width, height, html, outPath) {
  await page.setViewportSize({ width, height });
  await page.setContent(
    `<!doctype html><html><head><style>${baseCss(width, height)}</style></head><body>${html}</body></html>`,
    { waitUntil: 'networkidle' },
  );
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(80);
  await page.screenshot({ path: outPath, omitBackground: true });
}

export async function renderOverlaysForJob(overlayPage, job, workDir) {
  const isShort = job.aspect === '9:16';
  const w = job.width;
  const h = job.height;
  const roundCount = job.rounds.length;
  const opts = {
    variant: job.variant,
    difficulty: job.difficulty,
    format: job.format,
    mode: job.mode,
    roundCount,
  };

  const hudPng = path.join(workDir, 'ov_hud.png');
  const endPng = path.join(workDir, 'ov_end.png');
  let thumbOvPng = null;

  if (isShort) {
    await renderPng(overlayPage, w, h, shortHudOverlayHtml(opts), hudPng);
    await renderPng(overlayPage, w, h, shortEndCardHtml(opts), endPng);
  } else {
    await renderPng(overlayPage, w, h, wideBottomBarHtml(opts), hudPng);
    await renderPng(overlayPage, w, h, wideEndCardHtml(opts), endPng);
    thumbOvPng = path.join(workDir, 'ov_thumb.png');
    await renderPng(overlayPage, w, h, wideThumbnailOverlayHtml(opts), thumbOvPng);
  }

  return { hudPng, endPng, thumbOvPng };
}
