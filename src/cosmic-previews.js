import { cosmicRealmCharts } from './cosmic-realms.js';
import { drawVoidstormField } from './voidstorm-field.js';
import { clipMapFragments } from './worlds-fragments.js';

const colors = {
  shadowlands: ['#92cfff', '#2e4590'],
  'emerald-dream': ['#b3ffba', '#16634e'],
  skywall: ['#f4ebaa', '#5aa7d1'],
  predacea: ['#ddb3ff', '#6615a4'],
};
export const hasCosmicPreview = id => Object.hasOwn(colors, id);
const plates = new Map();
const artwork = new Map(cosmicRealmCharts.map(region => [region.id, region.image]));
// Reduced copy of the Zephras chart used in the atlas.
artwork.set('skywall', new URL('./zephras-preview.webp', import.meta.url).href);

function loadPlate(id) {
  if (plates.has(id)) return plates.get(id);
  const slot = {};
  plates.set(id, slot);
  const image = new Image();
  image.onload = () => {
    slot.image = id === 'skywall' ? clipMapFragments(image, 'zephras-isle') : image;
    slot.repaint?.();
    slot.repaint = null;
  };
  image.src = artwork.get(id);
  return slot;
}

export function drawCosmicPreview(canvas, id, time) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const size = canvas.width;
  ctx.clearRect(0, 0, size, size);
  if (id === 'predacea') return drawVoidstormField(ctx, size, size, 'preview', time);
  const slot = loadPlate(id);
  const [edge, dark] = colors[id];
  const phase = time / 2900;
  ctx.save();
  ctx.scale(size / 248, size / 248);
  ctx.translate(124, 124);
  const halo = ctx.createRadialGradient(0, 0, 30, 0, 0, 116);
  halo.addColorStop(0, edge);
  halo.addColorStop(.63, dark + 'aa');
  halo.addColorStop(1, dark + '00');
  ctx.fillStyle = halo;
  ctx.fillRect(-120, -120, 240, 240);
  if (id === 'skywall' && slot.image) {
    ctx.drawImage(slot.image, 292, 70, 467, 552, -76, -87 + 4 * Math.sin(phase), 152, 179);
  } else if (id === 'emerald-dream') {
    ctx.save();
    ctx.rotate(-.25);
    const opening = ctx.createRadialGradient(-8, -4, 28, 2, 0, 103);
    opening.addColorStop(0, '#d1ffc6');
    opening.addColorStop(.70, '#6edb8cb6');
    opening.addColorStop(1, '#12634d00');
    ctx.scale(.91, 1.09);
    if (slot.image) {
      ctx.globalAlpha = .84;
      ctx.drawImage(slot.image, -103, -69 + 3 * Math.sin(phase), 206, 138);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = opening;
      ctx.fillRect(-119, -108, 238, 216);
      ctx.globalCompositeOperation = 'source-over';
    }
    for (let i = 0; i < 4; i++) {
      const bend = Math.sin(phase * .42 + i) * 15;
      ctx.beginPath();
      ctx.moveTo(-90 + i * 14, 68);
      ctx.bezierCurveTo(-132 + i * 29, 30, -7 + bend, -32, 77 - i * 10, -88);
      ctx.strokeStyle = i % 2 ? '#b7ffbd75' : '#4ce29e94';
      ctx.lineWidth = i % 2 ? 1.3 : 2.3;
      ctx.stroke();
    }
    ctx.restore();
  } else {
    ctx.save();
    ctx.rotate(-.30);
    ctx.scale(.74, 1);
    ctx.beginPath();
    ctx.arc(0, 0, 84, 0, 2 * Math.PI);
    ctx.clip();
    ctx.fillStyle = dark;
    ctx.fillRect(-84, -84, 168, 168);
    if (slot.image) {
      const drift = 8 * Math.sin(phase / 3);
      ctx.drawImage(slot.image, -125 + drift, -88, 250, 176);
    }
    const shade = ctx.createRadialGradient(-37, -29, 6, 5, 2, 90);
    shade.addColorStop(0, edge + '28');
    shade.addColorStop(.67, dark + '55');
    shade.addColorStop(1, dark + 'e8');
    ctx.fillStyle = shade;
    ctx.fillRect(-84, -84, 168, 168);
    ctx.restore();
  }
  for (let i = 0; i < (id === 'emerald-dream' ? 0 : 3); i++) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 64 + 4 * i, 89 + 4 * i, -.30, phase * .42 + i * 2, phase * .42 + i * 2 + 2.7);
    ctx.strokeStyle = edge + (i === 1 ? 'cc' : '75');
    ctx.lineWidth = 2.6 - i * .6;
    ctx.stroke();
  }
  ctx.restore();
  if (!slot.image) slot.repaint = () => drawCosmicPreview(canvas, id, time);
}
