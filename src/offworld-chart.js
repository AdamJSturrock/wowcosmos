// Outland and Argus charts use illustrated perspective. Use a single reveal
// of the source chart around those fragments instead of its rectangular page.
import { blurCanvas, supportsCanvasFilter } from './canvas-filter-fallback.js';
export function softenOffworldChart(image, world) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  const center = world === 'draenor' ? [.53, .46] : [.51, .5];
  context.save();
  context.scale(canvas.width, canvas.height);
  context.translate(...center);
  context.scale(world === 'argus' ? .68 : .69, world === 'draenor' ? .64 : .67);
  const fade = context.createRadialGradient(0, 0, .61, 0, 0, 1);
  fade.addColorStop(0, '#fff');
  fade.addColorStop(.48, '#fffe');
  fade.addColorStop(1, '#fff0');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = fade;
  context.fillRect(-2, -2, 4, 4);
  context.restore();
  return canvas;
}

export const earlierBrokenIsles = 'https://maps.wowdb.com/beta/619_broken_isles.jpg';

export function removeArgusFromPlate(image, earlier) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  const path = new Path2D('M704 0H1024V419H947L890 408H821L770 367V259L754 220L752 168L750 95L734 48Z');
  const mask = document.createElement('canvas');
  mask.width = canvas.width;
  mask.height = canvas.height;
  const paint = mask.getContext('2d');
  paint.setTransform(canvas.width / 1024, 0, 0, canvas.height / 683, 0, 0);
  if (supportsCanvasFilter()) {
    paint.filter = 'blur(5px)';
    paint.fill(path);
    paint.filter = 'none';
  } else {
    paint.fill(path);
    blurCanvas(mask, 5);
  }
  paint.fill(path);
  paint.resetTransform();
  if (!earlier) {
    context.globalCompositeOperation = 'destination-out';
    context.drawImage(mask, 0, 0);
  } else {
    paint.globalCompositeOperation = 'source-in';
    paint.drawImage(earlier, 0, 0, mask.width, mask.height);
    context.drawImage(mask, 0, 0);
  }
  return canvas;
}
