import { textureBounds, worldXNear, wrappedLayerLefts } from './sphere.js';
import { paintedOcean } from './ocean-texture.js';
import { draenorOceanTint } from './draenor-layout.js';
import { coastAtEveryZoom, coastProfileFor, nativeCoastOptions, nativeCoastRings } from './retail-native-coasts.js';
import { capitalMaskFor, capitalMaskRings } from './capital-masks.js';
import { chartPoint, localZoneChart, regionChart } from './map-projection.js';
import { blurCanvas, drawBlurred, drawBlurredMask, supportsCanvasFilter } from './canvas-filter-fallback.js';

const intersects = (a, b, margin) =>
  a[0] < b[0] + b[2] + margin && b[0] < a[0] + a[2] + margin &&
  a[1] < b[1] + b[3] + margin && b[1] < a[1] + a[3] + margin;

export function nearbyZones(region, place, targets, catalog, wide = false) {
  const focus = localZoneChart(region, place);
  const tiles = targets.filter(target => target.zone.id !== place.id && target.zone.bounds &&
    (wide || intersects(focus, localZoneChart(region, target.zone), Math.max(focus[2], focus[3]) * .64)))
    .map(target => target.zone);
  if (place.zone) {
    const parent = catalog.zoneById.get(place.zone);
    if (parent && !tiles.includes(parent)) tiles.unshift(parent);
  }
  return [...tiles, place];
}

function trace(context, rings, rect, width, height) {
  context.beginPath();
  const [x, y, w, h] = rect;
  for (const ring of rings) {
    ring.forEach(([wx, wy], index) => {
      const coordinate = [(wx - x) / w * width, (wy - y) / h * height];
      if (index === 0) context.moveTo(...coordinate);
      else context.lineTo(...coordinate);
    });
    context.closePath();
  }
}

function reflectedMargin(context, image, source, width, height, padding) {
  for (const y of [-1, 0, 1]) for (const x of [-1, 0, 1]) {
    context.save();
    context.translate(padding + (x + Math.abs(x)) * width, padding + (y + Math.abs(y)) * height);
    context.scale(x ? -1 : 1, y ? -1 : 1);
    context.drawImage(image, ...source, 0, 0, width, height);
    context.restore();
  }
}

// Inverse sampling keeps small corrections to road and river endpoints local.
function warpZoneArt(context, width, height, padding, controls) {
  if (!controls?.length) return;
  const source = context.getImageData(padding, padding, width, height);
  const output = context.createImageData(width, height);
  output.data.set(source.data);
  const left = Math.max(0, Math.floor(Math.min(...controls.map(({ to, radius }) => to[0] - radius)) * width));
  const right = Math.min(width, Math.ceil(Math.max(...controls.map(({ to, radius }) => to[0] + radius)) * width));
  const top = Math.max(0, Math.floor(Math.min(...controls.map(({ to, radius }) => to[1] - radius)) * height));
  const bottom = Math.min(height, Math.ceil(Math.max(...controls.map(({ to, radius }) => to[1] + radius)) * height));
  for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
    let dx = 0;
    let dy = 0;
    let weight = 0;
    for (const { from, to, radius } of controls) {
      const distance = ((x / width - to[0]) ** 2 + (y / height - to[1]) ** 2) / radius ** 2;
      if (distance >= 1) continue;
      const influence = (1 - distance) ** 2;
      dx += (from[0] - to[0]) * width * influence;
      dy += (from[1] - to[1]) * height * influence;
      weight += influence;
    }
    if (!weight) continue;
    const sx = Math.max(0, Math.min(width - 1, x + dx / Math.max(1, weight)));
    const sy = Math.max(0, Math.min(height - 1, y + dy / Math.max(1, weight)));
    const x0 = Math.floor(sx), x1 = Math.min(width - 1, x0 + 1);
    const y0 = Math.floor(sy), y1 = Math.min(height - 1, y0 + 1);
    const fx = sx - x0, fy = sy - y0;
    for (let channel = 0; channel < 4; channel++) {
      const upper = source.data[(y0 * width + x0) * 4 + channel] * (1 - fx) +
        source.data[(y0 * width + x1) * 4 + channel] * fx;
      const lower = source.data[(y1 * width + x0) * 4 + channel] * (1 - fx) +
        source.data[(y1 * width + x1) * 4 + channel] * fx;
      output.data[(y * width + x) * 4 + channel] = upper * (1 - fy) + lower * fy;
    }
  }
  context.putImageData(output, padding, padding);
}

function offshoreRings(place, rect) {
  return (place.offshore || []).map(([x, y, rx, ry]) => Array.from({ length: 30 }, (_, i) => {
    const angle = Math.PI * 2 * i / 30;
    return chartPoint(rect, x + Math.cos(angle) * rx, y + Math.sin(angle) * ry);
  }));
}

const MAX_SHALLOW_CACHE = 96;
const MAX_TILE_CACHE_PIXELS = 48_000_000;
const shallowWaterCache = new Map();
const tileCache = new Map();
let tileCachePixels = 0;
let shallowSrcCanvas;
let shallowMaskCanvas;

function yieldToMain() {
  if (typeof scheduler !== 'undefined' && typeof scheduler.yield === 'function') {
    return scheduler.yield();
  }
  return new Promise(resolve => setTimeout(resolve, 0));
}

function imageCacheKey(image) {
  return image?.currentSrc || image?.src || '';
}

function getShallowCached(key, image) {
  const entry = shallowWaterCache.get(key);
  if (!entry) return undefined;
  if (!imageCacheKey(image) && entry.image !== image) return undefined;
  shallowWaterCache.delete(key);
  shallowWaterCache.set(key, entry);
  return entry.canvas;
}

function setShallowCached(key, canvas, image) {
  const existing = shallowWaterCache.get(key);
  if (existing) {
    existing.canvas.width = existing.canvas.height = 0;
    shallowWaterCache.delete(key);
  }
  while (shallowWaterCache.size >= MAX_SHALLOW_CACHE) {
    const oldestKey = shallowWaterCache.keys().next().value;
    const oldest = shallowWaterCache.get(oldestKey);
    oldest.canvas.width = oldest.canvas.height = 0;
    shallowWaterCache.delete(oldestKey);
  }
  shallowWaterCache.set(key, { canvas, image });
}

function getTileCached(key, image, regionShore) {
  const entry = tileCache.get(key);
  if (!entry) return undefined;
  if ((!imageCacheKey(image) && entry.image !== image) || (entry.usesShore && entry.regionShore !== regionShore)) {
    return undefined;
  }
  tileCache.delete(key);
  tileCache.set(key, entry);
  return entry;
}

function setTileCached(key, entry) {
  const existing = tileCache.get(key);
  if (existing) {
    tileCachePixels -= existing.pixels;
    existing.canvas.width = existing.canvas.height = 0;
    tileCache.delete(key);
  }
  while (tileCache.size > 0 && tileCachePixels + entry.pixels > MAX_TILE_CACHE_PIXELS) {
    const oldestKey = tileCache.keys().next().value;
    const oldest = tileCache.get(oldestKey);
    tileCachePixels -= oldest.pixels;
    oldest.canvas.width = oldest.canvas.height = 0;
    tileCache.delete(oldestKey);
  }
  tileCache.set(key, entry);
  tileCachePixels += entry.pixels;
}

function paintTile(paint, map, stencil, data, region, target, rect, density, tracedShore, nativeFrame, edition = 'retail') {
  const { image, place, regionShore, focusedCity } = data;
  const registration = localZoneChart(region, place);
  const [left, top, w, h] = nativeFrame || registration;
  const profile = coastProfileFor(place, region, edition);
  const coastId = place.coastId || place.id;
  const cityMask = place.kind === 'capital' ? capitalMaskFor(place, region, edition) : null;
  const hasCoast = profile !== 'none';
  const fullSource = Boolean(cityMask) || (hasCoast && (Boolean(nativeFrame) || coastAtEveryZoom(coastId, profile)));
  const [sourceX, sourceY, sourceWidth, sourceHeight] = place.sourceCrop || [0, 0, image.naturalWidth, image.naturalHeight];
  const size = Math.min(1, nativeFrame ? 4096 / Math.max(sourceWidth, sourceHeight) : 1000 / sourceWidth);
  const width = Math.max(1, Math.round(sourceWidth * size));
  const height = Math.max(1, Math.round(sourceHeight * size));
  const padding = fullSource ? 0 : Math.ceil(Math.min(width, height) * (place.kind === 'capital' ? .0 : .10));
  const externalX = w * padding / width;
  const externalY = h * padding / height;
  const frame = [left - externalX, top - externalY, w + 2 * externalX, h + 2 * externalY];
  const regionFrame = regionChart(region);
  const detailedIslands = target?.detailPaths?.slice(1) || [];
  const overflow = place.detailArtworkOverflow?.map(ring =>
    ring.map(point => chartPoint(regionFrame, ...point))) || [];
  const offshore = tracedShore ? detailedIslands : offshoreRings(place, regionFrame);
  const hasNativeMask = Boolean(cityMask) || (fullSource && Boolean(nativeCoastOptions(coastId, profile)?.rings?.length));
  const imgKey = imageCacheKey(image);
  const canCache = Boolean(imgKey) && !data.cityOverlay;
  const cacheKey = canCache ? (hasNativeMask
    ? `${edition}|${region.id}|${place.id}|${coastId}|${profile}|${nativeFrame ? 1 : 0}|${cityMask ? 1 : 0}|${focusedCity ? 1 : 0}|${width}x${height}|${imgKey}`
    : `${edition}|${region.id}|${place.id}|${profile}|${nativeFrame ? 1 : 0}|${focusedCity ? 1 : 0}|${tracedShore ? 1 : 0}|${target?.registered ? 1 : 0}|${target?.paths?.length || 0}|${target?.detailPaths?.length || 0}|${Math.round(w * 10)}x${Math.round(h * 10)}|${imgKey}`) : '';
  const cached = cacheKey ? getTileCached(cacheKey, image, regionShore) : undefined;
  const [x, y] = rect;
  if (cached) {
    paint.drawImage(cached.canvas, (frame[0] - x) * density, (frame[1] - y) * density, frame[2] * density, frame[3] * density);
    return { offshore, overflow, hit: true };
  }
  const targetCanvas = canCache ? document.createElement('canvas') : map;
  targetCanvas.width = stencil.width = width + padding * 2;
  targetCanvas.height = stencil.height = height + padding * 2;
  const tile = targetCanvas.getContext('2d');
  const mask = stencil.getContext('2d');
  const paper = fullSource ? 0 : (place.kind === 'capital' ? .022 : .017) * Math.min(sourceWidth, sourceHeight);
  const source = [sourceX + paper, sourceY + paper, sourceWidth - 2 * paper, sourceHeight - 2 * paper];
  if (padding && place.reflectArtwork !== false) reflectedMargin(tile, image, source, width, height, padding);
  else tile.drawImage(image, ...source, padding, padding, width, height);
  warpZoneArt(tile, width, height, padding, place.artWarp);
  const cityLayout = data.cityOverlay && place.layout;
  const coverage = focusedCity ? undefined : cityLayout?.zoneOutline || place.coverage;
  const coverageFrame = cityLayout ? data.parentFrame : regionFrame;
  const known = coverage?.map(ring => ring.map(point => chartPoint(coverageFrame, ...point))) || target?.paths;
  const nativeRings = cityMask
    ? capitalMaskRings(place, region, frame, edition)
    : fullSource && nativeCoastRings(coastId, frame, 'rings', profile);
  const nativeOptions = cityMask
    ? { feather: cityMask.feather * width / cityMask.size[0], edgeFade: .015 }
    : nativeRings ? nativeCoastOptions(coastId, profile) : undefined;
  const nativeSharpCoast = !cityMask && nativeRings && nativeCoastRings(coastId, frame, 'coast', profile);
  const shift = left - registration[0];
  const shape = nativeRings || [...(nativeFrame && target?.detailPaths && !coverage ? target.detailPaths : known || []),
    ...offshore, ...overflow].map(ring => ring.map(([rx, ry]) => [rx + shift, ry]));
  if (focusedCity && !cityMask) {
    mask.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
  } else if (shape.length) {
    trace(mask, shape, frame, targetCanvas.width, targetCanvas.height);
    mask.fill();
    if (!nativeRings) {
      mask.lineWidth = place.bleed ? place.bleed * regionFrame[2] / frame[2] * targetCanvas.width
        : target?.registered ? 35 : 26;
      mask.lineJoin = 'round';
      mask.stroke();
    }
  } else {
    const inset = Math.min(targetCanvas.width, targetCanvas.height) * .016;
    mask.fillRect(inset, inset, targetCanvas.width - inset * 2, targetCanvas.height - inset * 2);
  }
  tile.globalCompositeOperation = 'destination-in';
  const feather = nativeRings ? (nativeOptions?.feather ?? 1.8) : target?.registered || coverage ? 9 : 12;
  if (focusedCity && !cityMask) tile.drawImage(stencil, 0, 0);
  else drawBlurredMask(tile, stencil, feather);
  if (nativeSharpCoast?.length) {
    mask.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    trace(mask, nativeSharpCoast, frame, targetCanvas.width, targetCanvas.height);
    mask.fill();
    drawBlurredMask(tile, stencil, nativeOptions?.coastFeather ?? 1.2);
  }
  const usesShore = Boolean(regionShore && !nativeRings);
  if (usesShore) {
    const [shoreX, shoreY, shoreWidth, shoreHeight] = regionFrame;
    const offset = worldXNear(shoreX, frame[0]) - frame[0];
    const shoreIslands = (tracedShore ? [...offshore, ...overflow] : offshore)
      .map(ring => ring.map(([rx, ry]) => [rx + shift, ry]));
    if (shoreIslands.length) {
      mask.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      mask.drawImage(regionShore, offset / frame[2] * targetCanvas.width, (shoreY - frame[1]) / frame[3] * targetCanvas.height,
        shoreWidth / frame[2] * targetCanvas.width, shoreHeight / frame[3] * targetCanvas.height);
      drawBlurred(mask, tracedShore ? 0.55 : 2, c => {
        trace(c, shoreIslands, frame, targetCanvas.width, targetCanvas.height);
        c.fill();
      });
      tile.drawImage(stencil, 0, 0);
    } else {
      tile.drawImage(regionShore, offset / frame[2] * targetCanvas.width, (shoreY - frame[1]) / frame[3] * targetCanvas.height,
        shoreWidth / frame[2] * targetCanvas.width, shoreHeight / frame[3] * targetCanvas.height);
    }
  }
  if (!nativeOptions?.noEdgeFade) {
    for (const [end, horizontal] of [[targetCanvas.width, true], [targetCanvas.height, false]]) {
      const fade = tile.createLinearGradient(0, 0, horizontal ? end : 0, horizontal ? 0 : end);
      const margin = nativeOptions?.edgeFade ?? (fullSource ? .045 : place.kind === 'capital' ? .065 : .035);
      fade.addColorStop(0, '#fff0');
      fade.addColorStop(margin, '#fff');
      fade.addColorStop(1 - margin, '#fff');
      fade.addColorStop(1, '#fff0');
      tile.fillStyle = fade;
      tile.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
    }
  }
  if (canCache) {
    setTileCached(cacheKey, {
      canvas: targetCanvas,
      pixels: targetCanvas.width * targetCanvas.height,
      image,
      regionShore: usesShore ? regionShore : null,
      usesShore,
    });
  }
  paint.drawImage(targetCanvas, (frame[0] - x) * density, (frame[1] - y) * density, frame[2] * density, frame[3] * density);
  return { offshore, overflow, hit: false };
}

export function paintCityOverlay(region, place, image, edition = 'retail') {
  const frame = localZoneChart(region, place);
  const [sourceX, sourceY, sourceWidth, sourceHeight] = place.sourceCrop || [0, 0, image.naturalWidth, image.naturalHeight];
  const scale = Math.min(1, 1024 / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height);
  warpZoneArt(ctx, width, height, 0, place.artWarp);
  ctx.globalCompositeOperation = 'destination-in';
  const cityMask = capitalMaskFor(place, region, edition);
  if (cityMask) {
    const stencil = document.createElement('canvas');
    stencil.width = width;
    stencil.height = height;
    const mask = stencil.getContext('2d');
    const [sw, sh] = cityMask.size;
    mask.beginPath();
    for (const ring of cityMask.rings) {
      ring.split(' ').forEach((pair, index) => {
        const [x, y] = pair.split(',').map(Number);
        const px = x / sw * width;
        const py = y / sh * height;
        if (index === 0) mask.moveTo(px, py);
        else mask.lineTo(px, py);
      });
      mask.closePath();
    }
    mask.fill();
    const feather = cityMask.feather * width / sw;
    drawBlurredMask(ctx, stencil, feather);
  }
  const margin = cityMask ? 0.015 : 0.055;
  for (const [end, horizontal] of [[width, true], [height, false]]) {
    const fade = ctx.createLinearGradient(0, 0, horizontal ? end : 0, horizontal ? 0 : end);
    fade.addColorStop(0, '#fff0');
    fade.addColorStop(margin, '#fff');
    fade.addColorStop(1 - margin, '#fff');
    fade.addColorStop(1, '#fff0');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, width, height);
  }
  return { id: place.id, image: canvas, rect: frame };
}

const clamp01 = value => Math.max(0, Math.min(1, value));

function chamferOutside(land, width, height) {
  const n = width * height;
  const dist = new Int32Array(n);
  const inf = (width + height) * 4;
  for (let i = 0; i < n; i++) dist[i] = land[i] ? 0 : inf;
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let best = dist[row + x];
      if (!best) continue;
      if (x > 0) best = Math.min(best, dist[row + x - 1] + 3);
      if (y > 0) {
        const up = row - width + x;
        best = Math.min(best, dist[up] + 3);
        if (x > 0) best = Math.min(best, dist[up - 1] + 4);
        if (x + 1 < width) best = Math.min(best, dist[up + 1] + 4);
      }
      dist[row + x] = best;
    }
  }
  for (let y = height - 1; y >= 0; y--) {
    const row = y * width;
    for (let x = width - 1; x >= 0; x--) {
      let best = dist[row + x];
      if (!best) continue;
      if (x + 1 < width) best = Math.min(best, dist[row + x + 1] + 3);
      if (y + 1 < height) {
        const down = row + width + x;
        best = Math.min(best, dist[down] + 3);
        if (x > 0) best = Math.min(best, dist[down - 1] + 4);
        if (x + 1 < width) best = Math.min(best, dist[down + 1] + 4);
      }
      dist[row + x] = best;
    }
  }
  return dist;
}

// Preserve each coastal plate's natural painted shallow-water shelf around
// ocean shorelines so islands and coastlines sit organically on the sea texture
// without leaking parchment borders, wave hatching, corner frames, or inland seams.
function paintShallowWater(paint, data, region, rect, density, nativeFrame, edition = 'retail') {
  if (edition === 'forever' || region.id === 'outland' || region.projection === 'plane') return false;
  const { image, place, focusedCity } = data;
  if (focusedCity || place.kind === 'capital' || place.chartInset) return false;
  const profile = coastProfileFor(place, region, edition);
  if (profile === 'none') return false;
  const coastId = place.coastId || place.id;
  if (!nativeFrame && !coastAtEveryZoom(coastId, profile)) return false;
  const frame = nativeFrame || localZoneChart(region, place);
  const [rx, ry] = rect;
  const imgKey = imageCacheKey(image);
  const cacheKey = `${edition}|${region.id}|${place.id}|${coastId}|${profile}|${imgKey}`;
  const cached = getShallowCached(cacheKey, image);
  if (cached) {
    paint.drawImage(cached, (frame[0] - rx) * density, (frame[1] - ry) * density, frame[2] * density, frame[3] * density);
    return false;
  }
  const nativeRings = nativeCoastRings(coastId, frame, 'rings', profile);
  const nativeWater = nativeCoastRings(coastId, frame, 'water', profile);
  if (!nativeRings?.length || !nativeWater?.length) return false;
  const nativeSharpCoast = nativeCoastRings(coastId, frame, 'coast', profile);
  const [sourceX, sourceY, sourceWidth, sourceHeight] = place.sourceCrop || [0, 0, image.naturalWidth, image.naturalHeight];
  const maskW = Math.max(1, Math.min(512, sourceWidth));
  const maskH = Math.max(1, Math.round(sourceHeight * maskW / sourceWidth));
  shallowSrcCanvas ??= document.createElement('canvas');
  shallowMaskCanvas ??= document.createElement('canvas');
  shallowSrcCanvas.width = shallowMaskCanvas.width = maskW;
  shallowSrcCanvas.height = shallowMaskCanvas.height = maskH;
  const srcCtx = shallowSrcCanvas.getContext('2d', { willReadFrequently: true });
  const mCtx = shallowMaskCanvas.getContext('2d', { willReadFrequently: true });
  srcCtx.clearRect(0, 0, maskW, maskH);
  srcCtx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, maskW, maskH);
  warpZoneArt(srcCtx, maskW, maskH, 0, place.artWarp);
  const srcData = srcCtx.getImageData(0, 0, maskW, maskH).data;

  // Build strict land mask (intersection of rings and coast when present).
  mCtx.clearRect(0, 0, maskW, maskH);
  mCtx.globalCompositeOperation = 'source-over';
  mCtx.fillStyle = '#fff';
  trace(mCtx, nativeRings, frame, maskW, maskH);
  mCtx.fill();
  if (nativeSharpCoast?.length) {
    mCtx.globalCompositeOperation = 'destination-in';
    trace(mCtx, nativeSharpCoast, frame, maskW, maskH);
    mCtx.fill();
    mCtx.globalCompositeOperation = 'source-over';
  }
  const landAlpha = mCtx.getImageData(0, 0, maskW, maskH).data;
  const n = maskW * maskH;
  const land = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (landAlpha[i * 4 + 3] > 127) land[i] = 1;

  // Build dilated water gate so shallow water only appears along ocean coasts.
  mCtx.clearRect(0, 0, maskW, maskH);
  const waterBlur = Math.max(2, 5 * maskW / 512);
  mCtx.fillStyle = '#fff';
  if (supportsCanvasFilter()) {
    mCtx.filter = `blur(${waterBlur}px)`;
    trace(mCtx, nativeWater, frame, maskW, maskH);
    mCtx.fill();
    mCtx.filter = 'none';
  } else {
    trace(mCtx, nativeWater, frame, maskW, maskH);
    mCtx.fill();
    blurCanvas(shallowMaskCanvas, waterBlur);
  }
  const waterData = mCtx.getImageData(0, 0, maskW, maskH).data;

  const outDist = chamferOutside(land, maskW, maskH);
  const scale = maskW / 1024;
  const radius = 28 * scale;
  const farStart = 5 * scale;
  const farSpan = 8 * scale;
  const margin = Math.max(4, Math.round(20 * scale));
  const maskOut = mCtx.createImageData(maskW, maskH);
  const out = maskOut.data;
  for (let y = 0; y < maskH; y++) {
    const row = y * maskW;
    const my = Math.min(1, y / margin, (maskH - 1 - y) / margin);
    for (let x = 0; x < maskW; x++) {
      const i = row + x;
      const d = outDist[i] / 3;
      if (d >= radius) continue;
      const p = i * 4;
      const wGate = Math.min(1, waterData[p + 3] / 110);
      if (wGate <= 0) continue;
      const mx = Math.min(my, x / margin, (maskW - 1 - x) / margin);
      if (mx <= 0) continue;
      const r = srcData[p];
      const g = srcData[p + 1];
      const b = srcData[p + 2];
      const warmth = r - b;
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const farT = clamp01((d - farStart) / farSpan);
      const nearGate = clamp01((luma - 55) / 35) * clamp01((64 - warmth) / 24);
      const farGate = clamp01((b - 65) / 30) * clamp01((58 - warmth) / 26) * clamp01((luma - 72) / 36);
      const gate = (1 - farT) * nearGate + farT * farGate;
      if (gate <= 0) continue;
      const u = 1 - d / radius;
      const alpha = Math.pow(u, 1.45) * 0.90 * gate * wGate * mx;
      out[p] = out[p + 1] = out[p + 2] = 255;
      out[p + 3] = Math.round(255 * alpha);
    }
  }
  mCtx.putImageData(maskOut, 0, 0);
  srcCtx.globalCompositeOperation = 'destination-in';
  drawBlurredMask(srcCtx, shallowMaskCanvas, Math.max(1, 1.2 * maskW / 512));
  srcCtx.globalCompositeOperation = 'source-over';
  const stored = document.createElement('canvas');
  stored.width = maskW;
  stored.height = maskH;
  stored.getContext('2d').drawImage(shallowSrcCanvas, 0, 0);
  setShallowCached(cacheKey, stored, image);
  paint.drawImage(stored, (frame[0] - rx) * density, (frame[1] - ry) * density, frame[2] * density, frame[3] * density);
  return true;
}

function prepareZoneMosaic(region, targets, tiles, wide, edition) {
  const landFrame = regionChart(region);
  const focus = localZoneChart(region, tiles.at(-1).place);
  const padding = Math.max(focus[2], focus[3]) * 1.55;
  const rect = wide ? landFrame : [focus[0] - padding, focus[1] - padding, focus[2] + padding * 2, focus[3] + padding * 2];
  const [, , width, height] = rect;
  const density = (!wide || edition === 'forever' || region.id === 'outland' ? 4096 : 2700) / Math.max(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const paint = canvas.getContext('2d');
  const map = document.createElement('canvas');
  const stencil = document.createElement('canvas');
  const targetById = new Map(targets.map(target => [target.zone.id, target]));
  let layers = [...tiles].sort((a, b) => Number(a.place.kind === 'capital') - Number(b.place.kind === 'capital'));
  if (edition === 'forever') {
    const indexById = new Map(targets.map((target, index) => [target.zone.id, index]));
    const priority = place => indexById.get(place.id) ?? -1;
    layers = [...tiles].sort((a, b) => Number(a.place.kind === 'capital') - Number(b.place.kind === 'capital')
      || (a.place.paintPriority ?? 0) - (b.place.paintPriority ?? 0) || priority(a.place) - priority(b.place));
  }
  const tracedShore = edition === 'forever' && ['kalimdor', 'eastern-kingdoms'].includes(region.id);
  const isInset = ({ place }) => place.kind === 'capital' || place.chartInset;
  const sourceCoasts = edition === 'forever'
    ? []
    : layers.filter(data => !isInset(data) && coastAtEveryZoom(data.place.coastId || data.place.id, coastProfileFor(data.place, region, edition)))
      .sort((a, b) => (nativeCoastOptions(a.place.coastId || a.place.id, coastProfileFor(a.place, region, edition))?.paintPriority ?? 0)
        - (nativeCoastOptions(b.place.coastId || b.place.id, coastProfileFor(b.place, region, edition))?.paintPriority ?? 0));
  const postLandInsets = sourceCoasts.length ? layers.filter(isInset) : [];
  const baseTiles = layers.filter(data => !sourceCoasts.includes(data) && !postLandInsets.includes(data));
  return { landFrame, rect, density, canvas, paint, map, stencil, targetById, tracedShore, sourceCoasts, postLandInsets, baseTiles };
}

function finishZoneMosaicLand(state, paintedTiles, land, region, edition, separateWater) {
  const { landFrame, rect, density, canvas, paint, tracedShore, sourceCoasts } = state;
  const [x, y] = rect;
  // Feathered registration ovals from older maps can bring the sea hatching back.
  const islandShapes = paintedTiles.flatMap(({ offshore, overflow }) =>
    tracedShore ? [...offshore, ...overflow] : offshore);
  if (land) {
    const [left, top, w, h] = landFrame;
    let shore = land;
    if (islandShapes.length) {
      shore = document.createElement('canvas');
      shore.width = land.width;
      shore.height = land.height;
      const context = shore.getContext('2d');
      context.drawImage(land, 0, 0);
      drawBlurred(context, tracedShore ? 0.55 : 2, c => {
        trace(c, islandShapes, landFrame, shore.width, shore.height);
        c.fill();
      });
    }
    paint.globalCompositeOperation = 'destination-in';
    paint.drawImage(shore, (left - x) * density, (top - y) * density, w * density, h * density);
    paint.globalCompositeOperation = 'source-over';
  }
  const water = sourceCoasts.flatMap(({ place }) =>
    nativeCoastRings(place.coastId || place.id, localZoneChart(region, place), 'water', coastProfileFor(place, region, edition)) || []);
  const waterOcean = region.world === 'draenor' ? paintedOcean({ tint: draenorOceanTint }) : paintedOcean();
  let waterImage;
  if (water.length) {
    waterImage = renderWater(canvas.width, canvas.height, water, rect, waterOcean);
    if (!separateWater) paint.drawImage(waterImage, 0, 0, canvas.width, canvas.height);
  }
  return waterImage;
}

export function zoneMosaic(region, targets, tiles, land, wide = false, edition, separateWater = false) {
  const state = prepareZoneMosaic(region, targets, tiles, wide, edition);
  const { rect, density, canvas, paint, map, stencil, targetById, tracedShore, sourceCoasts, postLandInsets, baseTiles } = state;
  const paintedTiles = baseTiles.map(data => paintTile(paint, map, stencil, data, region,
    targetById.get(data.place.chartParent || data.place.id), rect, density, tracedShore, undefined, edition));
  const waterImage = finishZoneMosaicLand(state, paintedTiles, land, region, edition, separateWater);
  for (const data of sourceCoasts) {
    paintShallowWater(paint, data, region, rect, density, undefined, edition);
  }
  for (const data of sourceCoasts) {
    paintTile(paint, map, stencil, data, region, targetById.get(data.place.chartParent || data.place.id), rect, density, false, undefined, edition);
  }
  for (const data of postLandInsets) {
    paintTile(paint, map, stencil, data, region, targetById.get(data.place.chartParent || data.place.id), rect, density, tracedShore, undefined, edition);
  }
  return { image: canvas, ...(separateWater && waterImage ? { waterImage } : {}), rect, masked: true, reveal: [1.95, 2.85] };
}

export async function zoneMosaicAsync(region, targets, tiles, land, wide = false, edition, separateWater = false, isStale) {
  const state = prepareZoneMosaic(region, targets, tiles, wide, edition);
  const { rect, density, canvas, paint, map, stencil, targetById, tracedShore, sourceCoasts, postLandInsets, baseTiles } = state;
  let sliceStart = performance.now();
  const maybeYield = async () => {
    if (performance.now() - sliceStart >= 12) {
      await yieldToMain();
      if (isStale?.()) {
        canvas.width = canvas.height = 0;
        return false;
      }
      sliceStart = performance.now();
    }
    return true;
  };
  const paintedTiles = [];
  for (const data of baseTiles) {
    paintedTiles.push(paintTile(paint, map, stencil, data, region,
      targetById.get(data.place.chartParent || data.place.id), rect, density, tracedShore, undefined, edition));
    if (!await maybeYield()) return null;
  }
  const waterImage = finishZoneMosaicLand(state, paintedTiles, land, region, edition, separateWater);
  if (!await maybeYield()) return null;
  for (const data of sourceCoasts) {
    paintShallowWater(paint, data, region, rect, density, undefined, edition);
    if (!await maybeYield()) return null;
  }
  for (const data of sourceCoasts) {
    paintTile(paint, map, stencil, data, region, targetById.get(data.place.chartParent || data.place.id), rect, density, false, undefined, edition);
    if (!await maybeYield()) return null;
  }
  for (const data of postLandInsets) {
    paintTile(paint, map, stencil, data, region, targetById.get(data.place.chartParent || data.place.id), rect, density, tracedShore, undefined, edition);
    if (!await maybeYield()) return null;
  }
  return { image: canvas, ...(separateWater && waterImage ? { waterImage } : {}), rect, masked: true, reveal: [1.95, 2.85] };
}

// Pack the loaded region mosaics into one overlay with a fixed world-space frame.
// Paint replacement ocean layers before land layers so adjacent regions' water
// masks can never overwrite neighboring continents' land tiles.
export function composeZoneMosaics(layers, rect, wrap = false) {
  if (!layers.length) return null;
  const [x, y, width, height] = rect;
  const density = 4096 / Math.max(width, height);
  const image = document.createElement('canvas');
  image.width = Math.ceil(width * density);
  image.height = Math.ceil(height * density);
  const paint = image.getContext('2d');
  const drawLayer = (source, layerRect) => {
    const [left, top, w, h] = layerRect;
    for (const drawX of wrap ? wrappedLayerLefts(left, w, x, width) : [left]) {
      paint.drawImage(source, (drawX - x) / width * image.width, (top - y) / height * image.height,
        w / width * image.width, h / height * image.height);
    }
  };
  for (const layer of layers) {
    if (layer.waterImage) drawLayer(layer.waterImage, layer.rect);
  }
  for (const layer of layers) {
    drawLayer(layer.image, layer.rect);
  }
  return { image, rect, masked: true, reveal: [1.95, 2.85] };
}


function renderWater(targetWidth, targetHeight, rings, rect, ocean) {
  const [left, top, width, height] = rect;
  const [worldX, worldY, worldWidth, worldHeight] = textureBounds;
  const nearestWorld = Math.round((left + width / 2 - worldX - worldWidth / 2) / worldWidth);
  const water = document.createElement('canvas');
  water.width = Math.ceil(targetWidth / 2);
  water.height = Math.ceil(targetHeight / 2);
  const tone = water.getContext('2d');
  const xScale = water.width / width;
  const yScale = water.height / height;
  for (const shift of [nearestWorld - 1, nearestWorld, nearestWorld + 1]) {
    const x = (worldX + shift * worldWidth - left) * xScale;
    if (x >= water.width || x + worldWidth * xScale <= 0) continue;
    tone.drawImage(ocean, x, (worldY - top) * yScale, worldWidth * xScale, worldHeight * yScale);
  }
  // Keep the edge of the replacement sea from drawing a visible ring.
  tone.globalCompositeOperation = 'destination-in';
  drawBlurred(tone, 5, c => {
    trace(c, rings, rect, water.width, water.height);
    c.fill();
  });
  // Fade near the mosaic frame edges so water never hard-clips against transparent borders.
  const margin = 10;
  for (const [extent, horizontal] of [[water.width, true], [water.height, false]]) {
    if (extent <= margin * 2) continue;
    const fade = tone.createLinearGradient(0, 0, horizontal ? extent : 0, horizontal ? 0 : extent);
    const stop = margin / extent;
    fade.addColorStop(0, '#fff0');
    fade.addColorStop(stop, '#fff');
    fade.addColorStop(1 - stop, '#fff');
    fade.addColorStop(1, '#fff0');
    tone.fillStyle = fade;
    tone.fillRect(0, 0, water.width, water.height);
  }
  return water;
}

function paintWater(paint, rings, rect, ocean) {
  const water = renderWater(paint.canvas.width, paint.canvas.height, rings, rect, ocean);
  paint.drawImage(water, 0, 0, paint.canvas.width, paint.canvas.height);
}

function finishRetailNativeMosaic(paint, canvas, rect, density, surfaces, insetTiles, drawTile) {
  const [left, top, width] = rect;
  const worldWidth = textureBounds[2];
  for (const { image, rect: [x, y, w, h] } of surfaces) {
    const unwrapped = x + worldWidth * Math.round((left + width / 2 - x - w / 2) / worldWidth);
    paint.drawImage(image, (unwrapped - left) * density, (y - top) * density, w * density, h * density);
  }
  insetTiles.forEach(drawTile);
  paint.globalCompositeOperation = 'destination-in';
  for (const [extent, horizontal] of [[canvas.width, true], [canvas.height, false]]) {
    const gradient = paint.createLinearGradient(0, 0, horizontal ? extent : 0, horizontal ? 0 : extent);
    gradient.addColorStop(0, '#0000');
    gradient.addColorStop(.085, '#000');
    gradient.addColorStop(.915, '#000');
    gradient.addColorStop(1, '#0000');
    paint.fillStyle = gradient;
    paint.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

// This frame covers the camera and a margin for panning. Tile masks belong to
// their individual charts. A continent's coarse cutout never clips this layer.
export function paintRetailNativeMosaic(rect, tiles, surfaces, ocean, requestedDensity, edition = 'retail') {
  const [, , width, height] = rect;
  const textureLimit = 4096;
  const density = Math.min(requestedDensity, textureLimit / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(textureLimit, Math.ceil(width * density));
  canvas.height = Math.min(textureLimit, Math.ceil(height * density));
  const paint = canvas.getContext('2d');
  const water = edition === 'forever'
    ? []
    : tiles.flatMap(({ place, frame, region }) => nativeCoastRings(place.coastId || place.id, frame, 'water', coastProfileFor(place, region, edition)) || []);
  if (water.length) paintWater(paint, water, rect, ocean);
  const map = document.createElement('canvas');
  const stencil = document.createElement('canvas');
  const isInset = ({ place }) => place.kind === 'capital' || place.chartInset;
  const landTiles = tiles.filter(tile => !isInset(tile));
  for (const tile of landTiles) {
    paintShallowWater(paint, tile, tile.region, rect, density, tile.frame, edition);
  }
  const drawTile = tile => paintTile(paint, map, stencil, tile, tile.region, tile.target, rect, density, Boolean(tile.tracedShore), tile.frame, edition);
  landTiles.forEach(drawTile);
  return finishRetailNativeMosaic(paint, canvas, rect, density, surfaces, tiles.filter(isInset), drawTile);
}

export async function paintRetailNativeMosaicAsync(rect, tiles, surfaces, ocean, requestedDensity, edition = 'retail', isStale) {
  const [, , width, height] = rect;
  const textureLimit = 4096;
  const density = Math.min(requestedDensity, textureLimit / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(textureLimit, Math.ceil(width * density));
  canvas.height = Math.min(textureLimit, Math.ceil(height * density));
  const paint = canvas.getContext('2d');
  let sliceStart = performance.now();
  const maybeYield = async () => {
    if (performance.now() - sliceStart >= 12) {
      await yieldToMain();
      if (isStale?.()) {
        canvas.width = canvas.height = 0;
        return false;
      }
      sliceStart = performance.now();
    }
    return true;
  };
  const water = edition === 'forever'
    ? []
    : tiles.flatMap(({ place, frame, region }) => nativeCoastRings(place.coastId || place.id, frame, 'water', coastProfileFor(place, region, edition)) || []);
  if (water.length) {
    paintWater(paint, water, rect, ocean);
    if (!await maybeYield()) return null;
  }
  const map = document.createElement('canvas');
  const stencil = document.createElement('canvas');
  const isInset = ({ place }) => place.kind === 'capital' || place.chartInset;
  const landTiles = tiles.filter(tile => !isInset(tile));
  for (const tile of landTiles) {
    paintShallowWater(paint, tile, tile.region, rect, density, tile.frame, edition);
    if (!await maybeYield()) return null;
  }
  const drawTile = tile => paintTile(paint, map, stencil, tile, tile.region, tile.target, rect, density, Boolean(tile.tracedShore), tile.frame, edition);
  for (const tile of landTiles) {
    drawTile(tile);
    if (!await maybeYield()) return null;
  }
  return finishRetailNativeMosaic(paint, canvas, rect, density, surfaces, tiles.filter(isInset), drawTile);
}
