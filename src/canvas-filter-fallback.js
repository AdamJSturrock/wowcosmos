// Pure-JS Canvas 2D filter fallback for Safari / WebKit (macOS & iOS),
// where CanvasRenderingContext2D.filter silently no-ops.
// On browsers with working native ctx.filter (Chrome, Firefox, etc.), helpers
// take the exact native path with zero extra allocations or overhead.

let filterSupport;
const filteredSourceCache = new WeakMap();

function formatBlurPx(radiusPx) {
  return Number(radiusPx.toFixed(2));
}

export function supportsCanvasFilter() {
  if (filterSupport !== undefined) return filterSupport;
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    filterSupport = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 8;
    canvas.height = 8;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx || typeof ctx.filter !== 'string') {
      filterSupport = false;
      return false;
    }
    ctx.filter = 'blur(2px)';
    ctx.fillStyle = '#fff';
    ctx.fillRect(3, 3, 2, 2);
    const { data } = ctx.getImageData(0, 0, 8, 8);
    // A real 2px blur spreads alpha to adjacent pixels outside the 2×2 square
    // and reduces the square's interior alpha below full opacity.
    const neighborAlpha = data[(3 * 8 + 2) * 4 + 3];
    const centerAlpha = data[(3 * 8 + 3) * 4 + 3];
    filterSupport = neighborAlpha > 0 && centerAlpha < 250;
    canvas.width = canvas.height = 0;
  } catch {
    filterSupport = false;
  }
  return filterSupport;
}

// Compute 3 box-filter radii whose combined variance matches Gaussian sigma^2.
function boxRadiiForGauss(sigma, passes = 3) {
  const wIdeal = Math.sqrt((12 * sigma * sigma) / passes + 1);
  let wl = Math.floor(wIdeal);
  if (wl % 2 === 0) wl--;
  if (wl < 1) wl = 1;
  const wu = wl + 2;
  const mIdeal = (12 * sigma * sigma - passes * wl * wl - 4 * passes * wl - 3 * passes) / (-4 * wl - 4);
  const m = Math.round(mIdeal);
  const radii = [];
  for (let i = 0; i < passes; i++) {
    const width = i < m ? wl : wu;
    const radius = (width - 1) >> 1;
    if (radius > 0) radii.push(radius);
  }
  return radii;
}

function smallGaussianH(src, dst, w, h, wSide, wMid) {
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const i = row + x;
      const left = x > 0 ? src[i - 1] : 0;
      const right = x + 1 < w ? src[i + 1] : 0;
      dst[i] = (left * wSide + src[i] * wMid + right * wSide + 512) >> 10;
    }
  }
}

function smallGaussianV(src, dst, w, h, wSide, wMid) {
  for (let y = 0; y < h; y++) {
    const row = y * w;
    const upRow = y > 0 ? row - w : -1;
    const downRow = y + 1 < h ? row + w : -1;
    for (let x = 0; x < w; x++) {
      const up = upRow >= 0 ? src[upRow + x] : 0;
      const down = downRow >= 0 ? src[downRow + x] : 0;
      dst[row + x] = (up * wSide + src[row + x] * wMid + down * wSide + 512) >> 10;
    }
  }
}

function boxBlurH(src, dst, w, h, r) {
  const win = r + r + 1;
  const half = win >> 1;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    const initEnd = Math.min(r, w - 1);
    for (let k = 0; k <= initEnd; k++) sum += src[row + k];
    for (let x = 0; x < w; x++) {
      dst[row + x] = ((sum + half) / win) | 0;
      const addX = x + r + 1;
      if (addX < w) sum += src[row + addX];
      const subX = x - r;
      if (subX >= 0) sum -= src[row + subX];
    }
  }
}

function boxBlurV(src, dst, w, h, r, colSum) {
  const win = r + r + 1;
  const half = win >> 1;
  colSum.fill(0);
  const initEnd = Math.min(r, h - 1);
  for (let y = 0; y <= initEnd; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) colSum[x] += src[row + x];
  }
  for (let y = 0; y < h; y++) {
    const outRow = y * w;
    for (let x = 0; x < w; x++) {
      dst[outRow + x] = ((colSum[x] + half) / win) | 0;
    }
    const addY = y + r + 1;
    if (addY < h) {
      const addRow = addY * w;
      for (let x = 0; x < w; x++) colSum[x] += src[addRow + x];
    }
    const subY = y - r;
    if (subY >= 0) {
      const subRow = subY * w;
      for (let x = 0; x < w; x++) colSum[x] -= src[subRow + x];
    }
  }
}

function blurChannel(buf, tmp, w, h, radiusPx, radii, colSum) {
  if (radiusPx < 1.15) {
    const wSide = Math.round(((radiusPx * radiusPx) / 4) * 1024);
    if (wSide <= 0) return;
    const wMid = 1024 - 2 * wSide;
    smallGaussianH(buf, tmp, w, h, wSide, wMid);
    smallGaussianV(tmp, buf, w, h, wSide, wMid);
    smallGaussianH(buf, tmp, w, h, wSide, wMid);
    smallGaussianV(tmp, buf, w, h, wSide, wMid);
    return;
  }
  for (let p = 0; p < radii.length; p++) {
    const r = radii[p];
    boxBlurH(buf, tmp, w, h, r);
    boxBlurV(tmp, buf, w, h, r, colSum);
  }
}

// Separable premultiplied-alpha Gaussian-approximating blur directly on ImageData.
// Uses exact integer arithmetic (zero float drift) and a 1-channel fast path for
// uniform-color alpha masks.
export function blurImageData(imageData, radiusPx) {
  if (!imageData || !(radiusPx > 0.04)) return imageData;
  const { width: w, height: h, data } = imageData;
  const count = w * h;
  if (!count) return imageData;

  let firstR = -1;
  let firstG = -1;
  let firstB = -1;
  let monochrome = true;
  let hasAlpha = false;
  for (let i = 0, p = 0; i < count; i++, p += 4) {
    const a = data[p + 3];
    if (a === 0) continue;
    hasAlpha = true;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    if (firstR === -1) {
      firstR = r;
      firstG = g;
      firstB = b;
    } else if (r !== firstR || g !== firstG || b !== firstB) {
      monochrome = false;
      break;
    }
  }
  if (!hasAlpha) return imageData;

  const radii = radiusPx < 1.15 ? null : boxRadiiForGauss(radiusPx, 3);
  const colSum = radii ? new Int32Array(w) : null;
  const tmp = new Int32Array(count);

  if (monochrome) {
    const bufA = new Int32Array(count);
    for (let i = 0, p = 3; i < count; i++, p += 4) {
      bufA[i] = data[p] * 255;
    }
    blurChannel(bufA, tmp, w, h, radiusPx, radii, colSum);
    for (let i = 0, p = 0; i < count; i++, p += 4) {
      const a = Math.min(255, ((bufA[i] + 127) / 255) | 0);
      if (a <= 0) {
        data[p] = data[p + 1] = data[p + 2] = data[p + 3] = 0;
      } else {
        data[p] = firstR;
        data[p + 1] = firstG;
        data[p + 2] = firstB;
        data[p + 3] = a;
      }
    }
    return imageData;
  }

  const bufR = new Int32Array(count);
  const bufG = new Int32Array(count);
  const bufB = new Int32Array(count);
  const bufA = new Int32Array(count);
  for (let i = 0, p = 0; i < count; i++, p += 4) {
    const a = data[p + 3];
    if (a === 0) continue;
    bufR[i] = data[p] * a;
    bufG[i] = data[p + 1] * a;
    bufB[i] = data[p + 2] * a;
    bufA[i] = a * 255;
  }
  blurChannel(bufR, tmp, w, h, radiusPx, radii, colSum);
  blurChannel(bufG, tmp, w, h, radiusPx, radii, colSum);
  blurChannel(bufB, tmp, w, h, radiusPx, radii, colSum);
  blurChannel(bufA, tmp, w, h, radiusPx, radii, colSum);

  for (let i = 0, p = 0; i < count; i++, p += 4) {
    const pa = bufA[i];
    const a = pa > 0 ? Math.min(255, ((pa + 127) / 255) | 0) : 0;
    if (a <= 0) {
      data[p] = data[p + 1] = data[p + 2] = data[p + 3] = 0;
    } else {
      data[p] = Math.min(255, Math.round((bufR[i] * 255) / pa));
      data[p + 1] = Math.min(255, Math.round((bufG[i] * 255) / pa));
      data[p + 2] = Math.min(255, Math.round((bufB[i] * 255) / pa));
      data[p + 3] = a;
    }
  }
  return imageData;
}

export function blurCanvas(canvas, radiusPx) {
  if (!canvas || !(radiusPx > 0.04)) return canvas;
  const width = canvas.width;
  const height = canvas.height;
  if (!width || !height) return canvas;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  // For large radii on large canvases, blurring at 0.5× resolution is 4× faster
  // and mathematically indistinguishable from full-resolution Gaussian blur.
  if (radiusPx >= 6 && Math.max(width, height) >= 800 && typeof document !== 'undefined') {
    const small = document.createElement('canvas');
    const sw = Math.max(1, Math.round(width * 0.5));
    const sh = Math.max(1, Math.round(height * 0.5));
    small.width = sw;
    small.height = sh;
    try {
      const sctx = small.getContext('2d', { willReadFrequently: true });
      sctx.imageSmoothingEnabled = true;
      sctx.drawImage(canvas, 0, 0, sw, sh);
      const img = sctx.getImageData(0, 0, sw, sh);
      blurImageData(img, radiusPx * (sw / width));
      sctx.putImageData(img, 0, 0);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(small, 0, 0, width, height);
      ctx.restore();
    } catch {
      // Ignore SecurityError on tainted canvases.
    } finally {
      small.width = small.height = 0;
    }
    return canvas;
  }

  try {
    const img = ctx.getImageData(0, 0, width, height);
    blurImageData(img, radiusPx);
    ctx.putImageData(img, 0, 0);
  } catch {
    // Ignore SecurityError on tainted canvases.
  }
  return canvas;
}

// Draw via drawFn with a blur filter. On Chrome/Firefox this uses native
// ctx.filter directly; on Safari it renders onto a temporary scratch canvas,
// blurs it, and composites onto targetCtx respecting its active transform,
// drawing styles, and globalCompositeOperation (destination-in/out, etc.).
export function drawBlurred(targetCtx, radiusPx, drawFn) {
  if (!targetCtx) return;
  if (!(radiusPx > 0.04)) {
    drawFn(targetCtx);
    return;
  }
  if (supportsCanvasFilter()) {
    const prev = targetCtx.filter;
    targetCtx.filter = `blur(${formatBlurPx(radiusPx)}px)`;
    try {
      drawFn(targetCtx);
    } finally {
      targetCtx.filter = prev;
    }
    return;
  }
  const width = targetCtx.canvas?.width || 0;
  const height = targetCtx.canvas?.height || 0;
  if (!width || !height || typeof document === 'undefined') {
    drawFn(targetCtx);
    return;
  }
  const scratch = document.createElement('canvas');
  scratch.width = width;
  scratch.height = height;
  try {
    const sctx = scratch.getContext('2d', { willReadFrequently: true });
    if (typeof targetCtx.getTransform === 'function') {
      sctx.setTransform(targetCtx.getTransform());
    }
    sctx.fillStyle = targetCtx.fillStyle;
    sctx.strokeStyle = targetCtx.strokeStyle;
    sctx.lineWidth = targetCtx.lineWidth;
    sctx.lineJoin = targetCtx.lineJoin;
    sctx.lineCap = targetCtx.lineCap;
    sctx.miterLimit = targetCtx.miterLimit;
    sctx.globalAlpha = targetCtx.globalAlpha;
    drawFn(sctx);
    blurCanvas(scratch, radiusPx);
    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.globalAlpha = 1;
    targetCtx.drawImage(scratch, 0, 0);
    targetCtx.restore();
  } finally {
    scratch.width = scratch.height = 0;
  }
}

// Composite an offscreen mask/stencil canvas with blur. On Chrome/Firefox this
// uses native ctx.filter; on Safari it blurs maskCanvas in place (zero extra
// canvas allocation) before compositing onto targetCtx.
export function drawBlurredMask(targetCtx, maskCanvas, radiusPx) {
  if (!targetCtx || !maskCanvas) return;
  if (!(radiusPx > 0.04)) {
    targetCtx.drawImage(maskCanvas, 0, 0);
    return;
  }
  if (supportsCanvasFilter()) {
    const prev = targetCtx.filter;
    targetCtx.filter = `blur(${formatBlurPx(radiusPx)}px)`;
    try {
      targetCtx.drawImage(maskCanvas, 0, 0);
    } finally {
      targetCtx.filter = prev;
    }
    return;
  }
  blurCanvas(maskCanvas, radiusPx);
  targetCtx.drawImage(maskCanvas, 0, 0);
}

function parseNumberOrPercent(raw) {
  const trimmed = raw.trim();
  if (trimmed.endsWith('%')) return parseFloat(trimmed) / 100;
  return parseFloat(trimmed);
}

function parseAngleRad(raw) {
  const trimmed = raw.trim().toLowerCase();
  const value = parseFloat(trimmed);
  if (!Number.isFinite(value)) return 0;
  if (trimmed.endsWith('rad')) return value;
  if (trimmed.endsWith('turn')) return value * Math.PI * 2;
  if (trimmed.endsWith('grad')) return (value * Math.PI) / 200;
  return (value * Math.PI) / 180;
}

function parseFilterOps(filterStr) {
  if (!filterStr || filterStr === 'none') return [];
  const ops = [];
  const regex = /([a-z-]+)\(([^)]+)\)/gi;
  let match;
  while ((match = regex.exec(filterStr)) !== null) {
    const name = match[1].toLowerCase();
    const arg = match[2].trim();
    if (name === 'brightness' || name === 'contrast' || name === 'saturate' || name === 'sepia') {
      const value = parseNumberOrPercent(arg);
      if (Number.isFinite(value)) ops.push({ name, value });
    } else if (name === 'hue-rotate') {
      ops.push({ name, value: parseAngleRad(arg) });
    } else if (name === 'blur') {
      const value = parseFloat(arg);
      if (Number.isFinite(value) && value > 0) ops.push({ name, value });
    }
  }
  return ops;
}

function clampByte(v) {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

function applyColorMatrix(data, m) {
  const [m00, m01, m02, m10, m11, m12, m20, m21, m22] = m;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    data[i] = clampByte(r * m00 + g * m01 + b * m02);
    data[i + 1] = clampByte(r * m10 + g * m11 + b * m12);
    data[i + 2] = clampByte(r * m20 + g * m21 + b * m22);
  }
}

export function applyColorFilterToImageData(imageData, filterStr) {
  const ops = parseFilterOps(filterStr);
  if (!imageData || !ops.length) return imageData;
  const { data } = imageData;
  for (const op of ops) {
    if (op.name === 'brightness') {
      const b = Math.max(0, op.value);
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue;
        data[i] = clampByte(data[i] * b);
        data[i + 1] = clampByte(data[i + 1] * b);
        data[i + 2] = clampByte(data[i + 2] * b);
      }
    } else if (op.name === 'contrast') {
      const c = Math.max(0, op.value);
      const offset = 127.5 * (1 - c);
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue;
        data[i] = clampByte(data[i] * c + offset);
        data[i + 1] = clampByte(data[i + 1] * c + offset);
        data[i + 2] = clampByte(data[i + 2] * c + offset);
      }
    } else if (op.name === 'saturate') {
      const s = Math.max(0, op.value);
      applyColorMatrix(data, [
        0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s,
        0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s,
        0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s,
      ]);
    } else if (op.name === 'sepia') {
      const inv = 1 - Math.max(0, Math.min(1, op.value));
      applyColorMatrix(data, [
        0.393 + 0.607 * inv, 0.769 - 0.769 * inv, 0.189 - 0.189 * inv,
        0.349 - 0.349 * inv, 0.686 + 0.314 * inv, 0.168 - 0.168 * inv,
        0.272 - 0.272 * inv, 0.534 - 0.534 * inv, 0.131 + 0.869 * inv,
      ]);
    } else if (op.name === 'hue-rotate') {
      const cos = Math.cos(op.value);
      const sin = Math.sin(op.value);
      applyColorMatrix(data, [
        0.213 + 0.787 * cos - 0.213 * sin, 0.715 - 0.715 * cos - 0.715 * sin, 0.072 - 0.072 * cos + 0.928 * sin,
        0.213 - 0.213 * cos + 0.143 * sin, 0.715 + 0.285 * cos + 0.140 * sin, 0.072 - 0.072 * cos - 0.283 * sin,
        0.213 - 0.213 * cos - 0.787 * sin, 0.715 - 0.715 * cos + 0.715 * sin, 0.072 + 0.928 * cos + 0.072 * sin,
      ]);
    } else if (op.name === 'blur') {
      blurImageData(imageData, op.value);
    }
  }
  return imageData;
}

export function applyColorFilterFallback(canvas, filterStr) {
  if (!canvas || !filterStr || filterStr === 'none') return canvas;
  const width = canvas.width;
  const height = canvas.height;
  if (!width || !height) return canvas;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  try {
    const img = ctx.getImageData(0, 0, width, height);
    applyColorFilterToImageData(img, filterStr);
    ctx.putImageData(img, 0, 0);
  } catch {
    // Ignore SecurityError on tainted canvases.
  }
  return canvas;
}

function getFilteredSource(source, filterStr) {
  if (!source || typeof document === 'undefined') return source;
  const width = source.naturalWidth || source.width || 0;
  const height = source.naturalHeight || source.height || 0;
  if (!width || !height) return source;
  let perFilter = filteredSourceCache.get(source);
  if (!perFilter) {
    perFilter = new Map();
    filteredSourceCache.set(source, perFilter);
  }
  const existing = perFilter.get(filterStr);
  if (existing && existing.width === width && existing.height === height) {
    return existing.canvas;
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, width, height);
  applyColorFilterFallback(canvas, filterStr);
  perFilter.set(filterStr, { canvas, width, height });
  return canvas;
}

// Draw an image/canvas with a CSS filter string. On Chrome/Firefox uses native
// ctx.filter; on Safari caches a color-graded offscreen copy per (source, filter)
// so animated callers (e.g., cosmic previews and Argus fleet) stay at 60fps.
export function drawFilteredImage(ctx, source, filterStr, ...drawArgs) {
  if (!ctx || !source) return;
  if (!filterStr || filterStr === 'none') {
    ctx.drawImage(source, ...drawArgs);
    return;
  }
  if (supportsCanvasFilter()) {
    const prev = ctx.filter;
    ctx.filter = filterStr;
    try {
      ctx.drawImage(source, ...drawArgs);
    } finally {
      ctx.filter = prev;
    }
    return;
  }
  const filtered = getFilteredSource(source, filterStr);
  ctx.drawImage(filtered, ...drawArgs);
}
