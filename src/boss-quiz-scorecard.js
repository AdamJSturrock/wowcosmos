// Client-Side Comic Visual Scorecard Generator (1200×630 PNG via HTML5 Canvas)
// Renders a high-impact Pokémon × Borderlands results graphic for Discord, X, Reddit, Bluesky & Native Share.

import { BOSS_QUIZ_DIFFICULTIES, QUIZ_VARIANTS } from './boss-quiz-logic.js';

export const SCORECARD_WIDTH = 1200;
export const SCORECARD_HEIGHT = 630;

const logoImageCache = new Map();

function loadImage(src) {
  if (!src || typeof Image === 'undefined') return Promise.resolve(null);
  if (logoImageCache.has(src)) return logoImageCache.get(src);
  const promise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  logoImageCache.set(src, promise);
  return promise;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawSunburst(ctx, cx, cy, maxR, wedgeCount, color, alpha) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  const step = (Math.PI * 2) / wedgeCount;
  for (let i = 0; i < wedgeCount; i += 2) {
    const a0 = i * step;
    const a1 = a0 + step * 0.56;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * maxR, cy + Math.sin(a0) * maxR);
    ctx.lineTo(cx + Math.cos(a1) * maxR, cy + Math.sin(a1) * maxR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawHalftoneOverlay(ctx, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 8, 18, 0.16)';
  const step = 18;
  for (let y = 9; y < h; y += step) {
    for (let x = 9; x < w; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawStrokedText(ctx, text, x, y, {
  fill = '#ffd836',
  stroke = '#090910',
  strokeWidth = 7,
  shadowX = 4,
  shadowY = 4,
  shadowColor = '#090910',
  maxWidth,
} = {}) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  if (shadowX || shadowY) {
    ctx.fillStyle = shadowColor;
    if (maxWidth) ctx.fillText(text, x + shadowX, y + shadowY, maxWidth);
    else ctx.fillText(text, x + shadowX, y + shadowY);
  }
  if (strokeWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    if (maxWidth) ctx.strokeText(text, x, y, maxWidth);
    else ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  if (maxWidth) ctx.fillText(text, x, y, maxWidth);
  else ctx.fillText(text, x, y);
  ctx.restore();
}

function drawLightningDivider(ctx, points) {
  ctx.save();
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i += 1) {
      ctx.lineTo(points[i][0], points[i][1]);
    }
  };

  trace();
  ctx.strokeStyle = '#090910';
  ctx.lineWidth = 22;
  ctx.stroke();

  trace();
  ctx.strokeStyle = '#ffd836';
  ctx.lineWidth = 8;
  ctx.stroke();

  trace();
  ctx.strokeStyle = '#fff9d6';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders the 1200×630 comic visual results scorecard onto the provided HTMLCanvasElement.
 */
export async function renderBossScorecardCanvas(canvas, summary = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') return false;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const W = SCORECARD_WIDTH;
  const H = SCORECARD_HEIGHT;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const vMeta = QUIZ_VARIANTS[summary.variant] || QUIZ_VARIANTS['raid-boss'];
  const diff = BOSS_QUIZ_DIFFICULTIES[summary.difficulty] || BOSS_QUIZ_DIFFICULTIES.medium;
  const mode = summary.mode || 'ranked';
  const rounds = Array.isArray(summary.rounds) ? summary.rounds : [];
  const totalRounds = rounds.length;
  const correctCount = rounds.filter((r) => r.correct).length;
  const score = Math.round(Number(summary.score) || 0);
  const maxScore = Math.round(Number(summary.maxScore) || 0);
  const accuracy = Number.isFinite(Number(summary.accuracy))
    ? Math.round(Number(summary.accuracy))
    : (totalRounds ? Math.round((correctCount / totalRounds) * 100) : 0);
  const bestStreak = Math.max(0, Math.round(Number(summary.bestStreak) || 0));
  const avgSpeed = Number.isFinite(Number(summary.avgSpeed)) ? Number(summary.avgSpeed) : 0;
  const callsign = String(summary.callsign || 'Champion').trim().slice(0, 24) || 'Champion';
  const rankTitle = String(summary.rankTitle || 'Champion').toUpperCase();
  const rankBadge = summary.rankBadge || '🏆';
  const rankColor = summary.rankColor || '#ffd836';

  const modePill = mode === 'daily' && Number.isFinite(summary.dailyNum)
    ? `DAILY #${summary.dailyNum}`
    : mode === 'endless'
      ? `ENDLESS · ${correctCount} CORRECT`
      : 'RANKED 10-ROUND';

  const logoImg = await loadImage(vMeta.logoSrc);

  // Lightning split seam coordinates (x around ~480->390)
  const seam = [
    [522, -16],
    [456, 178],
    [496, 208],
    [418, 412],
    [460, 444],
    [392, 646],
  ];

  // 1. Left Cyan Sunburst Panel
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (const [x, y] of seam) ctx.lineTo(x, y);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.clip();

  const cyanGrad = ctx.createRadialGradient(230, 270, 20, 230, 270, 520);
  cyanGrad.addColorStop(0, '#4be9ff');
  cyanGrad.addColorStop(0.45, '#0b8ae0');
  cyanGrad.addColorStop(1, '#062658');
  ctx.fillStyle = cyanGrad;
  ctx.fillRect(0, 0, W, H);
  drawSunburst(ctx, 224, 268, 720, 18, '#a4f8ff', 0.24);
  drawSunburst(ctx, 224, 268, 720, 9, '#041a40', 0.16);
  ctx.restore();

  // 2. Right Crimson Speedlines Panel
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(W, 0);
  ctx.lineTo(seam[0][0], seam[0][1]);
  for (let i = 1; i < seam.length; i += 1) ctx.lineTo(seam[i][0], seam[i][1]);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.clip();

  const redGrad = ctx.createLinearGradient(460, 0, W, H);
  redGrad.addColorStop(0, '#f42c44');
  redGrad.addColorStop(0.55, '#a30f26');
  redGrad.addColorStop(1, '#3b0714');
  ctx.fillStyle = redGrad;
  ctx.fillRect(0, 0, W, H);
  drawSunburst(ctx, 1140, 140, 920, 24, '#ff98a4', 0.14);
  drawSunburst(ctx, 1140, 140, 920, 12, '#24030c', 0.26);
  ctx.restore();

  // 3. Comic Halftone + Vignette + Lightning Bolt Seam
  drawHalftoneOverlay(ctx, W, H);
  const vig = ctx.createRadialGradient(W / 2, H / 2, 240, W / 2, H / 2, 740);
  vig.addColorStop(0, 'rgba(6, 7, 15, 0)');
  vig.addColorStop(1, 'rgba(6, 7, 15, 0.44)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  drawLightningDivider(ctx, seam);

  // 4. Left Column: Top WoWCosmos Pill + Mashup Variant Logo + Player Callsign Banner
  drawRoundedRect(ctx, 34, 30, 220, 38, 19);
  ctx.fillStyle = 'rgba(11, 13, 24, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffd836';
  ctx.stroke();
  ctx.font = '800 17px "Barlow Condensed", "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd836';
  ctx.fillText('WOWCOSMOS · 3D QUIZ', 144, 50);

  // Soft glow behind variant logo
  const glow = ctx.createRadialGradient(226, 254, 16, 226, 254, 210);
  glow.addColorStop(0, 'rgba(255, 246, 194, 0.36)');
  glow.addColorStop(0.55, 'rgba(56, 217, 255, 0.14)');
  glow.addColorStop(1, 'rgba(56, 217, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(226, 254, 210, 0, Math.PI * 2);
  ctx.fill();

  if (logoImg && logoImg.naturalWidth > 0) {
    const maxW = 376;
    const maxH = 266;
    const scale = Math.min(maxW / logoImg.naturalWidth, maxH / logoImg.naturalHeight);
    const drawW = logoImg.naturalWidth * scale;
    const drawH = logoImg.naturalHeight * scale;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(logoImg, 224 - drawW / 2, 244 - drawH / 2, drawW, drawH);
    ctx.restore();
  } else {
    ctx.font = '400 54px "Bangers", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawStrokedText(ctx, vMeta.title.toUpperCase(), 224, 244, {
      fill: '#ffd836',
      strokeWidth: 8,
      maxWidth: 360,
    });
  }

  // Player Callsign Plate on Left Bottom
  drawRoundedRect(ctx, 38, 412, 344, 96, 14);
  ctx.fillStyle = '#090910';
  ctx.fill();
  drawRoundedRect(ctx, 32, 406, 344, 96, 14);
  ctx.fillStyle = 'rgba(17, 13, 32, 0.96)';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = vMeta.accent || '#ffd836';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '800 15px "Barlow Condensed", "DM Sans", sans-serif';
  ctx.fillStyle = '#b9aed6';
  ctx.fillText('CHAMPION', 52, 422);

  ctx.font = '400 38px "Bangers", "Barlow Condensed", sans-serif';
  drawStrokedText(ctx, callsign.toUpperCase(), 52, 443, {
    fill: '#ffffff',
    strokeWidth: 5,
    shadowX: 3,
    shadowY: 3,
    maxWidth: 304,
  });

  // 5. Right Column: Dark Comic Results HUD Panel
  const panelX = 486;
  const panelY = 30;
  const panelW = 682;
  const panelH = 478;

  // Hard comic drop shadow
  drawRoundedRect(ctx, panelX + 8, panelY + 8, panelW, panelH, 18);
  ctx.fillStyle = '#090910';
  ctx.fill();

  drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 18);
  const hudGrad = ctx.createLinearGradient(panelX, panelY, panelX, panelY + panelH);
  hudGrad.addColorStop(0, 'rgba(22, 17, 40, 0.96)');
  hudGrad.addColorStop(1, 'rgba(12, 10, 24, 0.98)');
  ctx.fillStyle = hudGrad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#090910';
  ctx.stroke();

  drawRoundedRect(ctx, panelX + 5, panelY + 5, panelW - 10, panelH - 10, 14);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 216, 54, 0.35)';
  ctx.stroke();

  const cx = panelX + panelW / 2;

  // Top mode + difficulty chips inside HUD
  const metaText = `${vMeta.shortLabel.toUpperCase()}  ·  ${modePill}  ·  ${diff.label.toUpperCase()}`;
  ctx.font = '900 18px "Barlow Condensed", "DM Sans", sans-serif';
  const metaW = Math.min(panelW - 48, ctx.measureText(metaText).width + 44);
  drawRoundedRect(ctx, cx - metaW / 2, panelY + 22, metaW, 34, 17);
  ctx.fillStyle = '#090910';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = diff.accent || '#ffd836';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = diff.accent || '#ffd836';
  ctx.fillText(metaText, cx, panelY + 40, metaW - 20);

  // Rank Title Row
  ctx.font = '400 56px "Bangers", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const rankLabel = `${rankBadge} ${rankTitle}`;
  drawStrokedText(ctx, rankLabel, cx, panelY + 106, {
    fill: rankColor,
    strokeWidth: 7,
    shadowX: 4,
    shadowY: 4,
    maxWidth: panelW - 44,
  });

  // Big Score Row
  const scoreStr = score.toLocaleString('en-US');
  const maxStr = mode === 'endless' ? 'PTS' : `/ ${maxScore.toLocaleString('en-US')} PTS`;
  ctx.font = '400 76px "Bangers", Impact, sans-serif';
  const scoreW = ctx.measureText(scoreStr).width;
  ctx.font = '900 28px "Barlow Condensed", "DM Sans", sans-serif';
  const maxW = ctx.measureText(maxStr).width;
  const totalScoreW = scoreW + 14 + maxW;
  const startX = cx - totalScoreW / 2;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '400 76px "Bangers", Impact, sans-serif';
  drawStrokedText(ctx, scoreStr, startX, panelY + 206, {
    fill: '#ffffff',
    strokeWidth: 6,
    shadowX: 4,
    shadowY: 4,
  });
  ctx.font = '900 28px "Barlow Condensed", "DM Sans", sans-serif';
  ctx.fillStyle = '#c4b5e8';
  ctx.fillText(maxStr, startX + scoreW + 14, panelY + 200);

  // 3 KPI Boxes
  const kpis = [
    { label: 'ACCURACY', value: `${accuracy}% (${correctCount}/${totalRounds})`, accent: '#2ee58a' },
    { label: 'BEST STREAK', value: `🔥 ${bestStreak}x`, accent: '#ffd836' },
    { label: 'AVG SPEED', value: `${avgSpeed.toFixed(1)}s`, accent: '#38d9ff' },
  ];
  const kpiGap = 16;
  const kpiW = (panelW - 64 - kpiGap * 2) / 3;
  const kpiY = panelY + 232;
  const kpiH = 76;
  kpis.forEach((kpi, idx) => {
    const kx = panelX + 32 + idx * (kpiW + kpiGap);
    drawRoundedRect(ctx, kx + 4, kpiY + 4, kpiW, kpiH, 12);
    ctx.fillStyle = '#090910';
    ctx.fill();

    drawRoundedRect(ctx, kx, kpiY, kpiW, kpiH, 12);
    ctx.fillStyle = '#1f1838';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '800 13px "Barlow Condensed", "DM Sans", sans-serif';
    ctx.fillStyle = '#b9aed6';
    ctx.fillText(kpi.label, kx + kpiW / 2, kpiY + 12);

    ctx.font = '900 26px "Barlow Condensed", "DM Sans", sans-serif';
    ctx.fillStyle = kpi.accent;
    ctx.fillText(kpi.value, kx + kpiW / 2, kpiY + 34, kpiW - 14);
  });

  // Round-by-Round Visual Comic Tile Strip
  const stripY = panelY + 332;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '800 14px "Barlow Condensed", "DM Sans", sans-serif';
  ctx.fillStyle = '#b9aed6';
  ctx.fillText('ROUND RESULTS   ·   ⚡ SPEED HIT   ·   ✓ CORRECT   ·   ✕ MISS', cx, stripY);

  const visibleRounds = rounds.slice(0, 10);
  const overflowCount = Math.max(0, rounds.length - visibleRounds.length);
  const tileCount = visibleRounds.length + (overflowCount > 0 ? 1 : 0);

  if (tileCount > 0) {
    const tileGap = tileCount <= 6 ? 14 : 9;
    const tileSize = tileCount <= 6 ? 68 : 54;
    const totalStripW = tileCount * tileSize + (tileCount - 1) * tileGap;
    const stripStartX = cx - totalStripW / 2;
    const tilesY = stripY + 26;

    visibleRounds.forEach((r, idx) => {
      const tx = stripStartX + idx * (tileSize + tileGap);
      const isFast = Boolean(r.correct && r.timeTakenSec != null && r.timeTakenSec <= diff.timerSec * 0.35);
      const bg = !r.correct ? '#d61e3c' : isFast ? '#f5b81d' : '#1fc471';
      const fg = !r.correct ? '#ffffff' : '#090910';
      const symbol = !r.correct ? '✕' : isFast ? '⚡' : '✓';

      drawRoundedRect(ctx, tx + 3, tilesY + 3, tileSize, tileSize, 12);
      ctx.fillStyle = '#090910';
      ctx.fill();

      drawRoundedRect(ctx, tx, tilesY, tileSize, tileSize, 12);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#090910';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 ${tileCount <= 6 ? 30 : 24}px "DM Sans", sans-serif`;
      ctx.fillStyle = fg;
      ctx.fillText(symbol, tx + tileSize / 2, tilesY + tileSize / 2 - 4);

      ctx.font = `800 ${tileCount <= 6 ? 12 : 11}px "Barlow Condensed", sans-serif`;
      ctx.globalAlpha = 0.85;
      ctx.fillText(`R${idx + 1}`, tx + tileSize / 2, tilesY + tileSize - 11);
      ctx.globalAlpha = 1;
    });

    if (overflowCount > 0) {
      const tx = stripStartX + visibleRounds.length * (tileSize + tileGap);
      drawRoundedRect(ctx, tx, tilesY, tileSize, tileSize, 12);
      ctx.fillStyle = '#2d244c';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffd836';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 18px "Barlow Condensed", sans-serif';
      ctx.fillStyle = '#ffd836';
      ctx.fillText(`+${overflowCount}`, tx + tileSize / 2, tilesY + tileSize / 2);
    }
  }

  // 6. Bottom Broadcast Ribbon
  drawRoundedRect(ctx, 38, 536, W - 68, 66, 12);
  ctx.fillStyle = '#06070d';
  ctx.fill();

  drawRoundedRect(ctx, 32, 530, W - 68, 66, 12);
  ctx.fillStyle = 'rgba(11, 13, 24, 0.96)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd836';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '900 24px "Barlow Condensed", "DM Sans", sans-serif';
  ctx.fillStyle = '#fff9e6';
  ctx.fillText('CAN YOU BEAT MY SILHOUETTES?  ·  LIVE 3D WARCRAFT TRIVIA', 58, 564);

  ctx.beginPath();
  ctx.moveTo(852, 544);
  ctx.lineTo(852, 582);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 216, 54, 0.45)';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '900 24px "Barlow Condensed", "DM Sans", sans-serif';
  ctx.fillStyle = '#ffd836';
  ctx.fillText('WOWCOSMOS.COM/BOSS-QUIZ', 1012, 564);

  // 7. Outer Comic Ink Border + Gold Inner Frame
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#090910';
  ctx.strokeRect(5, 5, W - 10, H - 10);

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 216, 54, 0.5)';
  ctx.strokeRect(15, 15, W - 30, H - 30);

  return true;
}

/**
 * Converts a rendered canvas to a PNG Blob cleanly.
 */
export function canvasToPngBlob(canvas) {
  if (!canvas) return Promise.resolve(null);
  if (typeof canvas.toBlob === 'function') {
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob || null), 'image/png');
    });
  }
  try {
    const dataUrl = canvas.toDataURL('image/png');
    const binary = atob(dataUrl.split(',')[1] || '');
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return Promise.resolve(new Blob([bytes], { type: 'image/png' }));
  } catch {
    return Promise.resolve(null);
  }
}
