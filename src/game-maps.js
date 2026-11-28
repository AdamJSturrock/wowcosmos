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
    image.src = url;
  });
}

const chartSize = [1002, 668];
const chartBounds = [144, 92, 922, 650];
const contours = {
  kalimdor: [
    '122,555 124,513 101,483 103,431 121,416 114,377 116,341 120,315 132,294 120,273 124,254 167,238 177,202 176,163 221,138 268,117 300,123 327,139 340,169 339,194 370,208 383,231 345,249 368,266 358,292 325,301 328,344 318,370 302,381 313,403 309,435 310,479 327,507 320,549 305,572 269,575 234,551 196,555 161,583 135,579',
    '122,107 129,83 158,69 184,66 207,83 212,107 202,126 182,141 149,140 132,130',
    '101,301 135,300 254,304 342,304 345,335 240,338 109,336',
  ],
  'eastern-kingdoms': [
    '656,263 665,240 665,216 653,187 669,162 698,163 727,141 765,127 801,122 829,97 840,73 844,49 874,41 902,48 917,66 915,87 906,110 902,134 882,151 877,185 846,203 844,220 845,247 834,271 844,298 864,329 855,346 869,362 886,393 874,418 850,427 821,457 813,486 777,514 765,533 746,550 744,566 717,569 706,551 708,518 722,491 699,477 680,457 676,434 684,396 690,367 687,351 677,331 687,314 718,309 747,293 743,278 733,262 712,278 691,291 668,285',
    '633,354 713,354 765,356 842,354 848,420 747,418 635,419',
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

export function illustratedRegionAnchor(region) {
  const source = region === 'kalimdor' ? [257, 156] : [802, 135];
  const [x, y, width, height] = chartBounds;
  return [x + source[0] / chartSize[0] * width, y + source[1] / chartSize[1] * height];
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

// Use the published image in the browser and extract only the painted areas
// into the transient texture. The equirectangular ocean closes across its seam.
export function paintedGlobeTexture(image) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1280;
  const context = canvas.getContext('2d');
  const [worldX, worldY, worldWidth, worldHeight] = textureBounds;
  const [chartX, chartY, chartWidth, chartHeight] = chartBounds;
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
      const swell = Math.sin(u * 3 + v * 8) * 4 + Math.cos(u * 8 - v * 19) * 2;
      const grain = (random() - .5) * 19;
      const polar = Math.cos(v * tau) * .5 + .5;
      const index = (y * sea.width + x) * 4;
      pixels.data[index] = 103 + swell + grain + polar * 8;
      pixels.data[index + 1] = 112 + swell + grain + polar * 8;
      pixels.data[index + 2] = 93 + swell + grain + polar * 10;
      pixels.data[index + 3] = 255;
    }
  }
  ocean.putImageData(pixels, 0, 0);
  context.drawImage(sea, 0, 0, canvas.width, canvas.height);

  const cutouts = document.createElement('canvas');
  cutouts.width = canvas.width;
  cutouts.height = canvas.height;
  const paint = cutouts.getContext('2d');
  const dx = (chartX - worldX) * canvas.width / worldWidth;
  const dy = (chartY - worldY) * canvas.height / worldHeight;
  const dw = chartWidth * canvas.width / worldWidth;
  const dh = chartHeight * canvas.height / worldHeight;
  paint.drawImage(image, dx, dy, dw, dh);
  paint.globalCompositeOperation = 'destination-in';
  paint.filter = 'blur(5px)';
  const mask = new Path2D(Object.values(contours).flat().concat(islands).map(outline).join('') + whirlpool);
  paint.setTransform(dw / chartSize[0], 0, 0, dh / chartSize[1], dx, dy);
  paint.fill(mask);
  context.drawImage(cutouts, 0, 0);
  return canvas;
}
