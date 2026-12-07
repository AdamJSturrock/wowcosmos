import { chartRect, regionChart } from './map-projection.js';
import { mapFragments } from './worlds-fragments.js';

export function flatMapExtent(region) {
  const source = region.artExtent || mapFragments[region.id];
  if (!source) return regionChart(region);
  const { width, height, crop: [x, y, w, h] } = source;
  return chartRect(regionChart(region), [x / width, y / height, (x + w) / width, (y + h) / height]);
}

export function flatMapDensity(width, height, region) {
  const [, , mapWidth, mapHeight] = flatMapExtent(region);
  return .84 * Math.min(width / mapWidth, height / mapHeight);
}

export function projectFlat(x, y, focus, center, density) {
  return [center[0] + (x - focus[0]) * density, center[1] + (y - focus[1]) * density, 1];
}

export function unprojectFlat(x, y, focus, center, density) {
  return [focus[0] + (x - center[0]) / density, focus[1] + (y - center[1]) / density];
}

export function constrainFlatFocus(region, [x, y]) {
  const [left, top, width, height] = flatMapExtent(region);
  return [Math.max(left, Math.min(left + width, x)), Math.max(top, Math.min(top + height, y))];
}

function buildRimBackdrop(source) {
  if (!source || typeof document === 'undefined') return source;
  const w = source.width || source.naturalWidth || 0;
  const h = source.height || source.naturalHeight || 0;
  if (!w || !h) return source;
  const offscreen = document.createElement('canvas');
  offscreen.width = w;
  offscreen.height = h;
  const paint = offscreen.getContext?.('2d');
  if (!paint) return source;
  paint.drawImage(source, 0, 0, w, h);
  paint.globalCompositeOperation = 'multiply';
  paint.fillStyle = 'rgb(118, 124, 152)';
  paint.fillRect(0, 0, w, h);
  paint.globalCompositeOperation = 'destination-in';
  paint.drawImage(source, 0, 0, w, h);
  paint.globalCompositeOperation = 'source-over';
  return offscreen;
}

export function createFlatMap(canvas) {
  const context = canvas.getContext('2d');
  let layers = [];
  let effect;
  let cachedOutlineStr = null;
  let cachedOutlinePath = null;
  let cachedRimSource = null;
  let cachedRimImage = null;

  return {
    texture(details, backdrop) {
      layers = details;
      effect = backdrop;
    },
    get animated() { return Boolean(effect); },
    draw(width, height, center, focus, density, scale, time, minimapOverlay = null) {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const bitmapWidth = Math.max(1, Math.round(width * ratio));
      const bitmapHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== bitmapWidth || canvas.height !== bitmapHeight) {
        canvas.width = bitmapWidth;
        canvas.height = bitmapHeight;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      if (effect) {
        const [x, y, w, h] = layers[0].rect;
        const [left, top] = projectFlat(x, y, focus, center, density);
        effect(context, left, top, w * density, h * density, time);
      }
      if (minimapOverlay?.image && Array.isArray(minimapOverlay.rect)) {
        if (minimapOverlay.keepBase && layers.length) {
          const { image, rect: [x, y, w, h] } = layers[0];
          const [left, top] = projectFlat(x, y, focus, center, density);
          context.globalAlpha = 1;
          context.drawImage(image, left, top, w * density, h * density);
        }
        const [bx, by, bw, bh] = minimapOverlay.clipRect || layers[0]?.rect || minimapOverlay.rect;
        const [bLeft, bTop] = projectFlat(bx, by, focus, center, density);
        const [mx, my, mw, mh] = minimapOverlay.rect;
        const [mLeft, mTop] = projectFlat(mx, my, focus, center, density);
        let outlinePath = null;
        if (minimapOverlay.outline && typeof Path2D !== 'undefined') {
          if (cachedOutlineStr !== minimapOverlay.outline) {
            cachedOutlineStr = minimapOverlay.outline;
            cachedOutlinePath = new Path2D(minimapOverlay.outline);
          }
          outlinePath = cachedOutlinePath;
        }
        context.save();
        if (outlinePath) {
          context.translate(bLeft, bTop);
          context.scale((bw * density) / 1000, (bh * density) / 666);
          context.clip(outlinePath);
          context.setTransform(ratio, 0, 0, ratio, 0, 0);
        } else {
          context.beginPath();
          context.rect(bLeft, bTop, bw * density, bh * density);
          context.clip();
        }
        context.globalAlpha = 1;
        if (minimapOverlay.rimBackdrop && layers.length) {
          const baseLayer = layers[0];
          if (cachedRimSource !== baseLayer.image) {
            cachedRimSource = baseLayer.image;
            cachedRimImage = buildRimBackdrop(baseLayer.image);
          }
          const [rx, ry, rw, rh] = baseLayer.rect;
          const [rLeft, rTop] = projectFlat(rx, ry, focus, center, density);
          context.drawImage(cachedRimImage, rLeft, rTop, rw * density, rh * density);
        }
        context.drawImage(minimapOverlay.image, mLeft, mTop, mw * density, mh * density);
        if (outlinePath && minimapOverlay.rimBackdrop) {
          context.translate(bLeft, bTop);
          context.scale((bw * density) / 1000, (bh * density) / 666);
          context.lineJoin = 'round';
          context.strokeStyle = 'rgba(14, 18, 34, 0.52)';
          context.lineWidth = 8;
          context.stroke(outlinePath);
          context.strokeStyle = 'rgba(178, 198, 232, 0.24)';
          context.lineWidth = 2.2;
          context.stroke(outlinePath);
        }
        context.restore();
        context.globalAlpha = 1;
        return;
      }
      if (Array.isArray(minimapOverlay?.zones) && minimapOverlay.zones.length) {
        if (layers.length) {
          const { image, rect: [x, y, w, h] } = layers[0];
          const [left, top] = projectFlat(x, y, focus, center, density);
          context.globalAlpha = 0.72;
          context.drawImage(image, left, top, w * density, h * density);
        }
        context.globalAlpha = 1;
        for (const z of minimapOverlay.zones) {
          if (!z?.image || !Array.isArray(z.rect) || !Array.isArray(z.clipRect)) continue;
          const [bx, by, bw, bh] = z.clipRect;
          const [bLeft, bTop] = projectFlat(bx, by, focus, center, density);
          const [mx, my, mw, mh] = z.rect;
          const [mLeft, mTop] = projectFlat(mx, my, focus, center, density);
          context.save();
          context.beginPath();
          if (z.ellipseClip) {
            context.ellipse(
              bLeft + bw * density * 0.5,
              bTop + bh * density * 0.5,
              bw * density * 0.49,
              bh * density * 0.49,
              0, 0, Math.PI * 2,
            );
          } else {
            context.rect(bLeft, bTop, bw * density, bh * density);
          }
          context.clip();
          context.drawImage(z.image, mLeft, mTop, mw * density, mh * density);
          context.restore();
        }
        return;
      }
      for (const { image, rect: [x, y, w, h], reveal } of layers) {
        const [left, top] = projectFlat(x, y, focus, center, density);
        context.globalAlpha = reveal ? Math.max(0, Math.min(1, (scale - reveal[0]) / (reveal[1] - reveal[0]))) : 1;
        context.drawImage(image, left, top, w * density, h * density);
      }
      context.globalAlpha = 1;
    },
    contains(x, y) {
      if (!layers.length) return false;
      const { image, rect: [left, top, width, height] } = layers[0];
      const u = Math.floor((x - left) / width * image.width);
      const v = Math.floor((y - top) / height * image.height);
      if (u < 0 || u >= image.width || v < 0 || v >= image.height) return false;
      const pixels = image.getContext?.('2d');
      return !pixels || pixels.getImageData(u, v, 1, 1).data[3] >= 127;
    },
  };
}
