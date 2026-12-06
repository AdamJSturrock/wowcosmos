import { getLocale, tr } from './i18n.js';
import { drawMoon } from './moon-surface.js';
import { isMurlocMode, murlocize, subscribeMurlocMode } from './murloc-mode.js';

const aurinorFragment = new URL('./aurinor-fragment.webp', import.meta.url).href;
const portraitAtlasUrl = new URL('./cosmic-portraits.webp', import.meta.url).href;
const invasionOrbCells = {
  'invasion-bonich': { col: 1, row: 0, rim: [142, 169, 99] },
  'invasion-cengar': { col: 2, row: 0, rim: [215, 120, 83] },
  'invasion-naigtal': { col: 3, row: 0, rim: [142, 169, 99] },
  'invasion-sangua': { col: 0, row: 1, rim: [204, 105, 116] },
  'invasion-val': { col: 1, row: 1, rim: [160, 203, 229] },
};
let portraitSheet;
const invasionTextures = new Map();

function loadPortraitSheet() {
  if (!portraitSheet) {
    portraitSheet = new Promise(resolve => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(image, 0, 0);
        resolve(ctx.getImageData(0, 0, canvas.width, canvas.height));
      };
      image.onerror = () => resolve(null);
      image.src = portraitAtlasUrl;
    });
  }
  return portraitSheet;
}

function loadInvasionOrbTexture(id) {
  const cell = invasionOrbCells[id];
  if (!cell) return Promise.resolve(null);
  if (!invasionTextures.has(id)) {
    invasionTextures.set(id, loadPortraitSheet().then(sheet => {
      if (!sheet) return null;
      const cellW = sheet.width / 4;
      const cellH = sheet.height / 4;
      const cx = (cell.col + .5) * cellW;
      const cy = (cell.row + .5) * cellH;
      // Measure the opaque disc radius inside this cell so the wrap stays crisp.
      const leftBound = Math.floor(cell.col * cellW);
      const topBound = Math.floor(cell.row * cellH);
      let maxR = 0;
      for (let py = 0; py < cellH; py += 2) {
        for (let px = 0; px < cellW; px += 2) {
          const a = sheet.data[4 * ((topBound + py) * sheet.width + (leftBound + px)) + 3];
          if (a > 180) {
            const r = Math.hypot(leftBound + px - cx, topBound + py - cy);
            if (r > maxR) maxR = r;
          }
        }
      }
      const radius = Math.max(8, (maxR || cellW * .42) * .96);
      const mapWidth = 256;
      const mapHeight = 128;
      const pixels = new Uint8ClampedArray(mapWidth * mapHeight * 3);
      const tau = Math.PI * 2;
      for (let row = 0; row < mapHeight; row++) {
        const lat = (.5 - (row + .5) / mapHeight) * Math.PI;
        const y = Math.sin(lat);
        const span = Math.cos(lat);
        for (let col = 0; col < mapWidth; col++) {
          const lon = ((col + .5) / mapWidth - .5) * tau;
          const x = span * Math.sin(lon);
          const z = span * Math.cos(lon);
          const sx = Math.max(0, Math.min(sheet.width - 2, cx + x * radius));
          const sy = Math.max(0, Math.min(sheet.height - 2, cy - y * radius));
          const ix = Math.floor(sx);
          const iy = Math.floor(sy);
          const fx = sx - ix;
          const fy = sy - iy;
          const i00 = 4 * (iy * sheet.width + ix);
          const i10 = i00 + 4;
          const i01 = i00 + sheet.width * 4;
          const i11 = i01 + 4;
          const shadeFix = .82 + .18 * Math.abs(z);
          const dst = 3 * (row * mapWidth + col);
          for (let c = 0; c < 3; c++) {
            const top = sheet.data[i00 + c] + (sheet.data[i10 + c] - sheet.data[i00 + c]) * fx;
            const bot = sheet.data[i01 + c] + (sheet.data[i11 + c] - sheet.data[i01 + c]) * fx;
            pixels[dst + c] = Math.min(255, (top + (bot - top) * fy) / shadeFix);
          }
        }
      }
      return { pixels, mapWidth, mapHeight, rim: cell.rim, ambient: .52 };
    }).catch(() => null));
  }
  return invasionTextures.get(id);
}

const invasionCharts = [
  ['aurinor', 'Aurinor', 9100, 'Floating islands', 'Pit Lord Vilemus'],
  ['bonich', 'Bonich', 9180, 'Misty forest', 'Mistress Alluradel'],
  ['cengar', "Cen'gar", 9126, 'Volcanic terrain', 'Matron Folnuna'],
  ['naigtal', 'Naigtal', 9102, 'Fungal marsh', 'Inquisitor Meto'],
  ['sangua', 'Sangua', 9128, 'Blood pools and bone fields', 'Sotanathor'],
  ['val', 'Val', 9127, 'Icy ridges', 'Occularus'],
];

export const legionInvasionCharts = invasionCharts.map(([key, name, area, terrain, encounter]) => ({
  id: `invasion-${key}`,
  name, terrain,
  subtitle: `Legion Invasion Point · ${terrain}`,
  description: key === 'aurinor'
    ? 'The floating shell of Aurinor rises above sheer cliffs. Pit Lord Vilemus appears here during a Greater Invasion.'
    : `${terrain}. Legion forces reached this world through portals on Argus. ${encounter} appears in the Greater Invasion Point encounter here. Globe preview: Illustrative surface · Based on zone art and lore.`,
  world: `invasion-${key}`,
  projection: 'plane',
  standaloneChart: true,
  invasionPoint: true,
  source: 'https://news.blizzard.com/en-gb/article/20979710/patch-7-3-preview-invasion-points',
  chartSize: [1009, 673],
  art: `https://wow.zamimg.com/images/wow/maps/enus/original/${area}.jpg`,
  image: key === 'aurinor' ? aurinorFragment : new URL(`./invasion-${key}.webp`, import.meta.url).href,
}));

export function attachInvasionSurface(button, id) {
  button.classList.add('has-invasion-surface');
  if (id === 'invasion-aurinor') {
    const surface = document.createElement('i');
    surface.className = 'invasion-orb';
    surface.dataset.surface = id;
    surface.setAttribute('aria-hidden', 'true');
    // Frame the native cliff silhouette and its opening inside the existing hit target.
    surface.style.background = `url("${aurinorFragment}") 50% 0% / 123% auto no-repeat`;
    surface.style.transform = 'scale(1.27)';
    button.dataset.planarRift = '';
    button.prepend(surface);
    return { paint() {}, ready: Promise.resolve() };
  }
  const orb = document.createElement('canvas');
  orb.className = 'invasion-orb';
  orb.dataset.surface = id;
  orb.width = orb.height = 84;
  orb.setAttribute('aria-hidden', 'true');
  button.prepend(orb);
  let surface;
  let lastPaint = -Infinity;
  let lastYaw = NaN;
  let lastPitch = NaN;
  const paint = (time, yaw = 0, pitch = 0, light, force = false) => {
    if (!surface || button.hidden) return;
    const cameraChanged = Math.abs(yaw - lastYaw) > .012 || Math.abs(pitch - lastPitch) > .012;
    if (!force && !cameraChanged && time - lastPaint < 140) return;
    drawMoon(orb, surface, { yaw: yaw * .7 + time * .00008, pitch: Math.max(-1.1, Math.min(1.1, -pitch * .45)), zoom: .95 }, light);
    lastPaint = time;
    lastYaw = yaw;
    lastPitch = pitch;
  };
  const ready = loadInvasionOrbTexture(id).then(texture => {
    if (!texture) return;
    surface = texture;
    drawMoon(orb, surface, { zoom: .95 });
    orb.classList.add('has-orb-texture');
  }).catch(() => {});
  return { paint, ready };
}

export function createLegionInvasionPicker(element) {
  const localize = text => {
    const out = tr(text, getLocale());
    return isMurlocMode() ? murlocize(out) : out;
  };
  const picker = document.createElement('details');
  picker.className = 'legion-invasions';
  picker.hidden = true;
  const summary = document.createElement('summary');
  summary.textContent = localize('Invasion Points');
  const list = document.createElement('ul');
  const buttons = [];
  for (const chart of legionInvasionCharts) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.id = chart.id;
    button.dataset.action = 'region';
    button.textContent = localize(chart.name);
    item.append(button);
    list.append(item);
    buttons.push([button, chart.name]);
  }
  const refreshLabels = () => {
    summary.textContent = localize('Invasion Points');
    for (const [button, name] of buttons) button.textContent = localize(name);
  };
  subscribeMurlocMode(refreshLabels);
  picker.append(summary, list);
  picker.addEventListener('pointerdown', event => event.stopPropagation());
  picker.addEventListener('keydown', event => event.stopPropagation());
  picker.addEventListener('click', event => {
    if (!event.target.closest('button')) return;
    picker.open = false;
    summary.focus({ preventScroll: true });
  });
  element.append(picker);
  let previous;
  return (active, selected) => {
    const current = active ? selected : undefined;
    if (current === previous) return;
    previous = current;
    picker.hidden = !active;
    picker.open = false;
    for (const button of list.querySelectorAll('button')) {
      if (button.dataset.id === selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
  };
}
