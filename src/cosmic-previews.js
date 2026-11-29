import { cosmicRealmCharts } from './cosmic-realms.js';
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
// Reduced copies of the same Voidstorm and Zephras charts used in the atlas.
artwork.set('predacea', new URL('./predacea-preview.webp', import.meta.url).href);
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
  const slot = loadPlate(id);
  const [edge, dark] = colors[id];
  const size = canvas.width;
  const phase = time / 2900;
  const planet = id === 'predacea';
  ctx.clearRect(0, 0, size, size);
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
  } else {
    ctx.save();
    ctx.rotate(planet ? -.19 : -.30);
    ctx.scale(planet ? 1 : .74, 1);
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
    shade.addColorStop(.67, dark + (planet ? '99' : '55'));
    shade.addColorStop(1, planet ? '#140c29fa' : dark + 'e8');
    ctx.fillStyle = shade;
    ctx.fillRect(-84, -84, 168, 168);
    ctx.restore();
  }
  if (!planet) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 64 + 4 * i, 89 + 4 * i, -.30, phase * .42 + i * 2, phase * .42 + i * 2 + 2.7);
      ctx.strokeStyle = edge + (i === 1 ? 'cc' : '75');
      ctx.lineWidth = 2.6 - i * .6;
      ctx.stroke();
    }
  }
  ctx.restore();
  if (!slot.image) slot.repaint = () => drawCosmicPreview(canvas, id, time);
}
