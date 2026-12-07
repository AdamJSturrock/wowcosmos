import { clipRealmArtwork } from './realm-artwork.js';
import { cavernsOfTimeHub } from './caverns-of-time.js';
import { elementalPlaneCharts } from './elemental-planes.js';
import { drawElementalPreviewEffect, hasElementalPreviewEffect } from './elemental-preview-effects.js';
import { cosmicRealmCharts } from './cosmic-realms.js';
import { drawVoidstormField } from './voidstorm-field.js';
import { clipMapFragments, mapFragments } from './worlds-fragments.js';
import { deepholm } from './retail-maelstrom.js';
import { drawSkywallMist } from './worlds-sky.js';
import { legionHallCharts } from './legion-order-halls.js';
import { playableDistantWorlds } from './playable-distant-worlds.js';
import { telogrusRiftChart } from './telogrus-rift.js';
import { drawFilteredImage } from './canvas-filter-fallback.js';

const colors = {
  shadowlands: ['#92cfff', '#2e4590'],
  'skywall-retail': ['#d2ecfa', '#345774'],
  skywall: ['#bbdff4', '#264766'],
  predacea: ['#ddb3ff', '#6615a4'],
  'telogrus-rift': ['#cfa9ff', '#402269'],
  deepholm: ['#efcea4', '#67553c'],
  karesh: ['#d095ff', '#493490'],
  'caverns-of-time': ['#cf9dea', '#55375c'],
  skyhold: ['#ffe4b7', '#73572c'],
  'netherlight-temple': ['#e1d0ff', '#544077'],
  'dreadscar-rift': ['#bdcb85', '#455136'],
  helheim: ['#87bdbb', '#283b4c'],
  firelands: ['#ffc384', '#9a3331'],
  'throne-of-the-tides': ['#a5e8ff', '#195c78'],
};
export const hasCosmicPreview = id => Object.hasOwn(colors, id);
const plates = new Map();
const artwork = new Map([...cosmicRealmCharts, ...elementalPlaneCharts, ...legionHallCharts, ...playableDistantWorlds].map(region => [region.id, region.image]));
// Crop to the painted halls and islands in the orbital views. The floor plans
// remain full-sized for navigation after entering either realm.
const floatingCuts = {
  skyhold: {
    crop: [342, 62, 540, 555],
    path: 'M585 65Q614 67 637 94Q671 126 650 178L632 201 649 216 673 218 680 162 729 152 751 125 773 125 796 151 834 153 872 172 868 207 879 230 874 285 850 312 843 343 807 339 781 369 756 361 729 338 695 343 676 310 678 281 644 279 613 287 612 439 623 449 660 437 705 403 730 363 747 353 736 391 727 410 822 391 871 367 860 397 810 419 758 432 723 446 690 465 646 480 696 495 716 525 738 557 703 596 654 596 625 615 570 616 554 594 499 603 462 584 436 549 452 520 471 491 527 476 518 459 478 452 437 437 390 423 365 405 344 377 382 402 417 405 402 373 392 347 412 366 443 402 483 416 530 440 550 446 557 291 535 278 500 271 483 289 482 307 454 321 427 312 421 285 381 280 371 253 385 226 409 215 425 204 428 179 452 159 484 185 486 217 521 224 551 205 539 186 524 146 537 110 553 86Z',
  },
  helheim: {
    crop: [143, 64, 817, 595],
    path: 'M159 281 204 262 226 226 252 211 278 179 302 146 323 151 343 131 370 112 402 112 408 85 438 81 466 103 492 91 516 106 533 90 557 110 583 105 612 132 644 113 665 89 692 85 724 98 752 117 775 115 801 133 826 158 829 185 853 195 876 219 884 242 902 261 914 293 915 325 938 349 952 372 947 404 923 421 887 420 851 426 816 451 791 482 763 493 737 522 709 528 678 526 643 546 624 569 602 585 578 606 550 600 536 626 498 647 459 637 425 610 390 604 361 615 333 593 305 579 282 568 252 551 230 525 209 501 193 477 188 448 173 427 176 399 190 373 183 346 168 321Z',
  },
  'netherlight-temple': {
    crop: [78, 55, 502, 320],
    chartSize: [660, 440],
    tilt: -.065,
    filter: 'contrast(1.18) brightness(1.22) saturate(1.06)',
    path: 'M299 69L300 62 312 58 318 59 329 55 342 59 348 59 359 65 360 74 367 83 371 95 383 98 Q391 83 405 77 Q418 69 428 75 Q436 81 429 99 L414 123 410 135 420 148 433 139 447 137 455 128 461 141 476 146 Q494 137 515 143 L531 153 531 129 537 122 544 126 545 146 Q571 145 578 179 Q576 205 550 219 L545 221 544 232 535 234 530 227 530 214 Q509 226 482 217 L464 207 457 224 451 221 447 216 432 213 419 205 409 219 417 237 Q439 268 430 278 Q422 292 393 273 L376 259 372 271 357 272 350 266 352 341 Q352 357 339 372 L319 372 Q303 361 304 342 L304 266 291 273 280 265 273 258 Q244 287 230 284 Q216 278 229 250 L241 222 234 202 220 209 209 209 203 219 193 215 189 205 Q166 226 140 218 L125 211 126 224 119 235 112 229 111 213 Q84 211 80 183 Q79 151 111 137 L113 127 120 123 126 132 125 151 Q151 132 173 145 L189 150 195 133 204 133 206 143 223 142 237 150 246 134 244 121 Q220 85 225 76 Q235 64 255 78 L274 95 283 94 289 81Z',
  },
  'dreadscar-rift': {
    crop: mapFragments['dreadscar-rift'].crop,
    chartSize: [1002, 668],
    tilt: .08,
    filter: 'contrast(1.12) brightness(1.12) saturate(1.13)',
  },
};
// Reduced copy of the Zephras chart used in the atlas.
artwork.set('skywall-retail', artwork.get('vortex-pinnacle'));
artwork.set('skywall', new URL('./zephras-preview.webp', import.meta.url).href);
artwork.set('deepholm', deepholm.image);
artwork.set('telogrus-rift', telogrusRiftChart.image);
artwork.set('caverns-of-time', cavernsOfTimeHub.image);
artwork.set('karesh', new URL('./karesh-preview.webp', import.meta.url).href);

function loadPlate(id) {
  if (plates.has(id)) return plates.get(id);
  const slot = { repaints: new Map() };
  plates.set(id, slot);
  const image = new Image();
  image.src = artwork.get(id);
  slot.ready = image.decode().then(() => {
    slot.image = id === 'skywall' ? clipMapFragments(image, 'zephras-isle') :
      id === 'dreadscar-rift' ? clipMapFragments(image, id) : id === 'karesh' ? image : clipRealmArtwork(image, id);
    for (const [canvas, time] of slot.repaints) drawCosmicPreview(canvas, id, time);
  }).catch(() => {}).finally(() => { slot.repaints = undefined; });
  return slot;
}

export function drawCosmicPreview(canvas, id, time, fallback) {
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
  if (hasElementalPreviewEffect(id)) {
    drawElementalPreviewEffect(ctx, id, time);
  } else {
    const halo = ctx.createRadialGradient(0, 0, 30, 0, 0, 116);
    halo.addColorStop(0, edge);
    halo.addColorStop(.63, dark + 'aa');
    halo.addColorStop(1, dark + '00');
    ctx.fillStyle = halo;
    ctx.fillRect(-120, -120, 240, 240);
  }
  if (id.startsWith('skywall')) {
    drawSkywallMist(ctx, -146, -99, 284, 214, phase);
    if (slot.image && id === 'skywall') ctx.drawImage(slot.image, 292, 70, 467, 552, -63, -72 + 4 * Math.sin(phase), 126, 149);
    if (slot.image && id === 'skywall-retail') {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, 70, 66, -.24, 0, 2 * Math.PI);
      ctx.clip();
      ctx.drawImage(slot.image, -105, -70 + Math.sin(phase) * 3, 210, 140);
      ctx.restore();
    }
    ctx.globalAlpha = .80;
    drawSkywallMist(ctx, -163, -40, 326, 170, phase + 2.8);
    ctx.globalAlpha = 1;
  } else if (id === 'karesh' && slot.image) {
    const glow = ctx.createRadialGradient(0, 4, 5, 0, 4, 68);
    glow.addColorStop(0, '#c24ceabc');
    glow.addColorStop(.28, '#6b2aaf50');
    glow.addColorStop(1, '#6b2aaf00');
    ctx.drawImage(slot.image, -109, -99, 218, 198);
    ctx.fillStyle = glow;
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = .46 + .14 * Math.sin(phase * 2);
    ctx.fillRect(-70, -62, 140, 132);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-in';
    const feather = ctx.createRadialGradient(0, 0, 72, 0, 0, 101);
    feather.addColorStop(0, '#000');
    feather.addColorStop(.5, '#000d');
    feather.addColorStop(1, '#0000');
    ctx.fillStyle = feather;
    ctx.fillRect(-124, -124, 248, 248);
  } else if (floatingCuts[id]) {
    const { crop: [x, y, w, h], path, chartSize = [1000, 667],
      tilt = id === 'skyhold' ? -.12 : .10, filter = 'none' } = floatingCuts[id];
    const scale = Math.min(191 / w, 181 / h);
    ctx.save();
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    ctx.translate(-x - w / 2, -y - h / 2);
    if (path) ctx.clip(new Path2D(path));
    if (slot.image) drawFilteredImage(ctx, slot.image, filter, 0, 0, ...chartSize);
    ctx.restore();
  } else if (id === 'telogrus-rift' || id === 'caverns-of-time') {
    ctx.save();
    ctx.rotate(-.16);
    const filter = id === 'telogrus-rift' ? 'sepia(.22) hue-rotate(223deg) saturate(1.45)' : 'saturate(.78)';
    if (slot.image) drawFilteredImage(ctx, slot.image, filter, -131, -86, 248, 166);
    ctx.restore();
  } else if (id === 'firelands' || id === 'throne-of-the-tides') {
    if (slot.image) {
      if (id === 'firelands') {
        drawFilteredImage(ctx, slot.image, 'contrast(1.15) saturate(1.13)', -104, -78, 220, 156);
      } else {
        drawFilteredImage(ctx, slot.image, 'brightness(1.15) contrast(1.10)', -119, -85, 238, 170);
      }
    }
  } else if (id === 'deepholm') {
    ctx.save();
    ctx.translate(-110, -91);
    ctx.scale(.30, .38);
    ctx.clip(new Path2D('M118 175L154 129 199 104 227 58 279 38 313 26 372 35 410 19 452 52 467 79 527 82 544 114 569 129 583 168 603 213 587 246 610 275 567 311 561 349 518 366 497 418 445 443 412 429 376 454 345 439 298 464 259 447 221 439 205 406 166 398 143 351 115 339 125 302 109 267 120 224Z'));
    if (slot.image) ctx.drawImage(slot.image, 0, 0, 720, 480);
    ctx.restore();
  } else {
    ctx.save();
    if (id === 'shadowlands') {
      ctx.rotate(-.30);
      ctx.scale(.74, 1);
    }
    ctx.beginPath();
    ctx.arc(0, 0, 84, 0, 2 * Math.PI);
    ctx.clip();
    ctx.fillStyle = dark;
    ctx.fillRect(-84, -84, 168, 168);
    if (slot.image) {
      const drift = (id === 'shadowlands' ? 8 : 3) * Math.sin(phase / 3);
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
  for (let i = 0; id === 'shadowlands' && i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 64 + 4 * i, 89 + 4 * i, -.30, phase * .42 + i * 2, phase * .42 + i * 2 + 2.7);
    ctx.strokeStyle = edge + (i === 1 ? 'cc' : '75');
    ctx.lineWidth = 2.6 - i * .6;
    ctx.stroke();
  }
  ctx.restore();
  if (!slot.image) slot.repaints?.set(canvas, time);
  return fallback ? slot.ready.then(() => { if (!slot.image) return fallback(); }) : slot.ready;
}
