import { randomFrom } from './geometry.js';
import { textureBounds } from './sphere.js';

export const worldGameArt = 'https://wowforeveratlas.com/media/forever-maps/azeroth.webp';
const mapsByRegion = { kalimdor: 1414, 'eastern-kingdoms': 1415 };
const sourceBase = 'https://forever.azerpug.com/maps/';

// AzerPug publishes the raw image in the map viewer's social preview metadata.
export function gameMapImage(region, placeLink) {
  if (!region) return worldGameArt;
  const mapId = placeLink
    ? /^https:\/\/forever\.azerpug\.com\/zones\/(\d+)\//.exec(placeLink)?.[1]
    : mapsByRegion[region];
  return mapId ? `${sourceBase}${mapId}.webp` : null;
}

export function loadGameMap(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.referrerPolicy = 'no-referrer';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Game map unavailable'));
    image.src = url.startsWith('https://gearhunter.net/assets/maps/')
      ? `/published-map?source=${encodeURIComponent(url)}` : url;
  });
}

const chartSize = [1002, 668];
const letteringSourceSize = [1536, 1024];
const lettering = [
  { url: new URL('./kalimdor-lettering.webp', import.meta.url).href, left: 154, top: 460 },
  { url: new URL('./kingdoms-lettering.webp', import.meta.url).href, left: 960, top: 548 },
];
const chartBounds = [144, 92, 922, 650];
const contours = {
  kalimdor: [
    '122,555 124,513 101,483 103,431 121,416 114,377 116,341 120,315 132,294 120,273 124,254 167,238 177,202 176,163 221,138 268,117 300,123 327,139 340,169 339,194 370,208 383,231 345,249 368,266 358,292 325,301 328,344 318,370 302,381 313,403 309,435 310,479 327,507 320,549 305,572 269,575 234,551 196,555 161,583 135,579',
    '122,107 129,83 158,69 184,66 207,83 212,107 202,126 182,141 149,140 132,130',
    ],
  'eastern-kingdoms': [
    '656,263 665,240 665,216 653,187 669,162 698,163 727,141 765,127 801,122 829,97 840,73 844,49 874,41 902,48 917,66 915,87 906,110 902,134 882,151 877,185 846,203 844,220 845,247 834,271 844,298 864,329 855,346 869,362 886,393 874,418 850,427 821,457 813,486 777,514 765,533 746,550 744,566 717,569 706,551 708,518 722,491 699,477 680,457 676,434 684,396 690,367 687,351 677,331 687,314 718,309 747,293 743,278 733,262 712,278 691,291 668,285',
    ],
};
const islands = [
  '536,108 542,87 570,78 575,62 598,56 617,64 618,85 635,96 637,113 611,120 603,133 579,141 565,128 547,126',
  '351,444 355,422 372,406 396,406 411,428 414,452 397,470 370,465',
  '503,454 524,412 540,406 560,422 571,451 566,474 550,500 526,507 507,491',
];
const whirlpool = 'M592 326C592 382 555 437 500 437C445 437 403 390 403 333C403 279 445 232 500 232C555 232 592 270 592 326Z';

const landShapes = Object.fromEntries(Object.entries(contours).map(([id, paths]) => [id, paths.map(path => path.split(' ').map(point => point.split(',').map(Number)))]));

const outline = points => `M${points.replaceAll(' ', 'L')}Z`;

function chartPoint(x, y) {
  const [left, top, width, height] = chartBounds;
  return [left + x / chartSize[0] * width, top + y / chartSize[1] * height];
}

export const whirlpoolWorld = chartPoint(500, 333);
const [whirlpoolX, whirlpoolY] = whirlpoolWorld;
const [whirlpoolRight, whirlpoolBottom] = chartPoint(585, 421);
export const whirlpoolTexture = [
  (whirlpoolX - textureBounds[0]) / textureBounds[2],
  (whirlpoolY - textureBounds[1]) / textureBounds[3],
  (whirlpoolRight - whirlpoolX) / textureBounds[2],
  (whirlpoolBottom - whirlpoolY) / textureBounds[3],
];

export function illustratedRegionAnchor(region) {
  return region === 'kalimdor' ? chartPoint(257, 156) : chartPoint(802, 135);
}

// Approximate focus positions on the painted world image. Detailed zone maps
// continue to use their own artwork and scale.
export function illustratedFocus(region, zone) {
  if (!zone) return region === 'kalimdor' ? chartPoint(224, 342) : chartPoint(778, 328);
  if (zone.id === 'teldrassil') return chartPoint(168, 104);
  if (region === 'kalimdor') return chartPoint(105 + (zone.x - 218) * .49, 124 + (zone.y - 130) * .61);
  return chartPoint(679 + (zone.x - 315) * .51, 100 + (zone.y - 100) * .61);
}

export function illustratedRegionAt(x, y) {
  const [left, top, width, height] = chartBounds;
  const px = (x - left) * chartSize[0] / width;
  const py = (y - top) * chartSize[1] / height;
  return Object.keys(landShapes).find(region => landShapes[region].some(points =>
    points.reduce((inside, [ax, ay], index) => {
      const [bx, by] = points.at(index - 1);
      return (ay > py) !== (by > py) && px < ax + (py - ay) * (bx - ax) / (by - ay) ? !inside : inside;
    }, false))) ?? null;
}

function removePrintedTitles(source, patches) {
  const chart = document.createElement('canvas');
  [chart.width, chart.height] = chartSize;
  const context = chart.getContext('2d');
  context.drawImage(source, 0, 0, chart.width, chart.height);
  const sx = chart.width / letteringSourceSize[0];
  const sy = chart.height / letteringSourceSize[1];
  for (const [index, patch] of patches.entries()) {
    if (!patch) continue;
    const tile = document.createElement('canvas');
    tile.height = patch.naturalHeight;
    tile.width = patch.naturalWidth;
    const alpha = tile.getContext('2d');
    alpha.drawImage(patch, 0, 0);
    alpha.globalCompositeOperation = 'destination-in';
    for (const [width, height, horizontal] of [[tile.width, tile.height, true], [tile.width, tile.height, false]]) {
      const gradient = alpha.createLinearGradient(0, 0, horizontal ? width : 0, horizontal ? 0 : height);
      const edge = Math.min(.19, 8 / (horizontal ? width : height));
      gradient.addColorStop(0, '#0000');
      gradient.addColorStop(edge, '#000');
      gradient.addColorStop(1 - edge, '#000');
      gradient.addColorStop(1, '#0000');
      alpha.fillStyle = gradient;
      alpha.fillRect(0, 0, width, height);
    }
    context.drawImage(tile, lettering[index].left * sx, lettering[index].top * sy, tile.width * sx, tile.height * sy);
  }
  return chart;
}

export async function loadPaintedGlobe(sourceUrl = worldGameArt) {
  const [source, ...patches] = await Promise.all([
    loadGameMap(sourceUrl),
    ...lettering.map(({ url }) => loadGameMap(url).catch(() => null)),
  ]);
  return paintedGlobeTexture(removePrintedTitles(source, patches));
}

export function paintedOcean(tint = [111, 117, 97]) {
  const sea = document.createElement('canvas');
  sea.width = 512;
  sea.height = 320;
  const ocean = sea.getContext('2d');
  const pixels = ocean.createImageData(sea.width, sea.height);
  const random = randomFrom('azeroth-sea');
  const tau = Math.PI * 2;
  for (let y = 0; y < sea.height; y++) {
    const v = y / sea.height;
    for (let x = 0; x < sea.width; x++) {
      const u = x / sea.width * tau;
      const broad = Math.sin(u * 4 + v * 19 + Math.sin(u * 2 - v * 11)) * Math.sin(u * 3 - v * 14);
      const wash = Math.sin(u * 11 - v * 38 + Math.cos(u * 5 + v * 14) * 2) * 3.4;
      const waves = Math.cos(u * 21 - v * 62 + Math.sin(u * 9 + v * 31)) * 1.8;
      const grain = (random() - .5) * 12;
      const level = wash + waves + grain;
      const index = (y * sea.width + x) * 4;
      pixels.data[index] = tint[0] + broad * 19 + level;
      pixels.data[index + 1] = tint[1] + broad * 8 + level;
      pixels.data[index + 2] = tint[2] - broad * 7 + level;
      pixels.data[index + 3] = 255;
    }
  }
  ocean.putImageData(pixels, 0, 0);
  return sea;
}

// Use the published image in the browser and extract only the painted areas
// into the transient texture. The equirectangular ocean closes across its seam.
function paintedGlobeTexture(image) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1280;
  const context = canvas.getContext('2d');
  const [worldX, worldY, worldWidth, worldHeight] = textureBounds;
  const [chartX, chartY, chartWidth, chartHeight] = chartBounds;
  const sea = paintedOcean();
  context.drawImage(sea, 0, 0, canvas.width, canvas.height);

  const cutouts = document.createElement('canvas');
  cutouts.width = canvas.width;
  cutouts.height = canvas.height;
  const paint = cutouts.getContext('2d');
  const softMask = document.createElement('canvas');
  softMask.width = canvas.width;
  softMask.height = canvas.height;
  const matte = softMask.getContext('2d');
  const dx = (chartX - worldX) * canvas.width / worldWidth;
  const dy = (chartY - worldY) * canvas.height / worldHeight;
  const dw = chartWidth * canvas.width / worldWidth;
  const dh = chartHeight * canvas.height / worldHeight;
  function drawCutout(path, offsetX = 0, offsetY = 0, feather = 5, omit = '') {
    const shiftX = offsetX * dw / chartSize[0];
    const shiftY = offsetY * dh / chartSize[1];
    paint.resetTransform();
    paint.clearRect(0, 0, cutouts.width, cutouts.height);
    paint.globalCompositeOperation = 'source-over';
    paint.filter = 'none';
    paint.drawImage(image, dx + shiftX, dy + shiftY, dw, dh);
    paint.globalCompositeOperation = 'destination-in';
    paint.filter = `blur(${feather}px)`;
    paint.setTransform(dw / chartSize[0], 0, 0, dh / chartSize[1], dx + shiftX, dy + shiftY);
    const mask = new Path2D(path);
    // Build one dilated, feathered mask so every coastline pixel has room.
    matte.resetTransform();
    matte.clearRect(0, 0, softMask.width, softMask.height);
    matte.setTransform(paint.getTransform());
    matte.globalCompositeOperation = 'source-over';
    matte.lineWidth = 13;
    matte.lineJoin = 'round';
    matte.fill(mask);
    matte.stroke(mask);
    if (omit) {
      const exclusion = new Path2D(omit);
      matte.globalCompositeOperation = 'destination-out';
      matte.lineWidth = 36;
      matte.fill(exclusion);
      matte.stroke(exclusion);
    }
    paint.resetTransform();
    paint.drawImage(softMask, 0, 0);
    context.drawImage(cutouts, 0, 0);
  }
  drawCutout(Object.values(contours).flat().map(outline).join(''), 0, 0, 6);
  drawCutout(outline(islands[0]));
  drawCutout(outline(islands[1]), -17, 26);
  drawCutout(outline(islands[2]), 25, 34);
  drawCutout(whirlpool, 0, 0, 12, islands.slice(1).map(outline).join(''));
  return canvas;
}
