// UI map 203 is linked to Eastern Kingdoms (13); its three children are
// 201, 204, and 205. Bounds are from Retail 12.1.5.70448 UiMapAssignment.
// https://wago.tools/db2/UiMapAssignment?build=12.1.5.70448
import { blurCanvas, supportsCanvasFilter } from './canvas-filter-fallback.js';
const artwork = id => `https://wow.zamimg.com/images/wow/maps/enus/original/${id}.jpg`;

// The underwater silhouette is visible on the original 1024 × 683 continent chart.
const silhouette = [
  [256,458], [258,452], [263,447], [261,443], [263,440], [269,436],
  [275,433], [277,429], [277,423], [281,413], [287,408], [294,407],
  [302,410], [310,412], [316,407], [321,402], [325,402], [330,406],
  [335,410], [339,410], [344,407], [347,400], [348,395], [351,388],
  [356,382], [364,381], [369,382], [372,389], [374,394], [378,398],
  [384,405], [385,410], [384,415], [379,421], [378,431], [379,437],
  [381,444], [379,449], [374,454], [372,460], [374,468], [371,475],
  [365,478], [359,482], [354,481], [350,477], [343,474], [339,473],
  [336,474], [332,477], [325,477], [321,472], [317,469], [317,462],
  [314,460], [311,463], [305,465], [296,466], [289,470], [281,469],
  [273,468], [265,469], [260,466],
];

const sourceWidth = 1009;
const sourceHeight = 673;

const vashjirRegion = {
  id: 'vashjir',
  name: 'Vashj’ir',
  subtitle: 'Beneath the Great Sea',
  world: 'azeroth',
  surfaceParent: 'eastern-kingdoms',
  surfaceAnchor: [328 / 1024, 445 / 683],
  surfaceOutline: [silhouette.map(([x, y]) => [x / 1024, y / 683])],
  image: artwork(5146),
  art: artwork(5146),
};

// The continent shows the seabed around the same shelf, with the named entrance
// above the Shimmering Expanse. The outlying cliffs extend past the printed area.
export const vashjirReveal = [1.10, 1.30];
const shelf = [239 / 1024, 365 / 683, 413 / 1024, 497 / 683];

export function registerVashjir(easternKingdoms) {
  const [left, top, right, bottom] = easternKingdoms.detailBounds;
  const point = ([x, y]) => [left + (right - left) * x, top + (bottom - top) * y];
  return {
    ...vashjirRegion,
    detailBounds: [...point(shelf.slice(0, 2)), ...point(shelf.slice(2))],
    layoutAnchor: point(vashjirRegion.surfaceAnchor),
    reveal: vashjirReveal,
  };
}

// The painted ridge and shelf contours on the 5146 overview. A narrow fade
// follows the actual cliffs into the water, including the lower gradients.
const seabed = `M116 497 L120 474 133 463 154 453 168 435 170 410 166 384 174 357
  187 341 202 334 222 338 243 350 254 343 262 328 260 303 255 273 256 248 253 234
  269 225 293 214 317 207 342 206 367 210 389 228 388 202 387 185 396 164 403 139
  414 119 431 113 452 114 468 128 493 128 513 137 536 138 556 150 569 173 578 193
  589 209 611 203 617 180 621 154 631 136 630 114 629 91 641 69 659 56 681 49
  704 48 727 57 753 56 780 61 794 72 802 94 802 122 811 147 823 163 827 186
  825 211 821 240 811 261 802 285 802 308 798 336 784 359 787 396 790 421 786 453
  780 481 785 508 782 534 778 558 780 582 770 614 754 634 731 643 707 644 676 642
  650 630 624 622 604 612 575 630 554 636 532 640 514 642 493 650 477 644 467 624
  460 601 445 589 421 596 401 604 372 610 345 620 316 627 288 629 262 621 236 619
  212 610 193 594 171 577 155 563 145 540 126 528Z`;
export function clipVashjirArtwork(image) {
  const canvas = document.createElement('canvas');
  canvas.width = sourceWidth;
  canvas.height = sourceHeight;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0, sourceWidth, sourceHeight);
  const mask = document.createElement('canvas');
  mask.width = sourceWidth;
  mask.height = sourceHeight;
  const paint = mask.getContext('2d');
  if (supportsCanvasFilter()) {
    paint.filter = 'blur(10px)';
    paint.fill(new Path2D(seabed));
  } else {
    paint.fill(new Path2D(seabed));
    blurCanvas(mask, 10);
  }
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(mask, 0, 0);
  return canvas;
}

function underwaterZone(id, name, asset, bounds, [x, y], outline) {
  return {
    id, name, region: vashjirRegion.id, bounds, anchor: [x / 1009, y / 673],
    image: artwork(asset), art: artwork(asset),
    outline: [outline.map(([x, y]) => [x / 1009, y / 673])],
  };
}

export const vashjirZones = [
  underwaterZone('kelpthar-forest', 'Kelp’thar Forest', 4815,
    [.5303, .0643, .9337, .4678], [753, 155], [
      [623, 198], [629, 155], [631, 108], [639, 81], [653, 63], [674, 54],
      [709, 55], [741, 60], [771, 60], [792, 69], [803, 93], [804, 128],
      [821, 161], [826, 192], [822, 227], [810, 250], [810, 270],
      [794, 282], [775, 290], [757, 298], [744, 292], [739, 267],
      [734, 243], [725, 218], [709, 192], [692, 178], [669, 171],
      [645, 177],
    ]),
  underwaterZone('shimmering-expanse', 'Shimmering Expanse', 5144,
    [.2984, .2236, .9967, .9217], [656, 413], [
      [563, 223], [584, 208], [607, 198], [623, 198], [645, 177],
      [669, 171], [692, 178], [709, 192], [725, 218], [734, 243],
      [739, 267], [744, 292], [757, 298], [775, 290], [784, 320],
      [787, 350], [783, 376], [795, 405], [791, 447], [788, 478],
      [791, 513], [780, 542], [780, 563], [770, 594], [749, 605],
      [723, 596], [690, 602], [664, 586], [637, 585], [610, 568],
      [597, 587], [573, 584], [544, 575], [524, 570], [503, 554],
      [480, 549], [465, 524], [455, 499], [455, 474], [450, 438],
      [456, 397], [479, 383], [495, 386], [518, 363], [548, 345],
      [558, 342], [573, 329], [584, 302], [589, 272], [576, 253],
    ]),
  underwaterZone('abyssal-depths', 'Abyssal Depths', 5145,
    [.0750, .2560, .6617, .8426], [378, 327], [
      [113, 479], [131, 457], [166, 446], [172, 423], [167, 385],
      [176, 360], [190, 340], [211, 336], [243, 350], [258, 335],
      [263, 306], [255, 276], [265, 245], [261, 229], [297, 217],
      [320, 207], [351, 212], [379, 228], [394, 233], [400, 187],
      [410, 154], [422, 120], [445, 116], [464, 128], [486, 127],
      [513, 139], [538, 138], [553, 151], [570, 173], [578, 196],
      [584, 208], [563, 223], [576, 253], [589, 272], [584, 302],
      [573, 329], [558, 342], [548, 345], [518, 363], [495, 386],
      [479, 383], [456, 397], [450, 438], [455, 474], [430, 506],
      [391, 519], [348, 507], [300, 516], [268, 509], [219, 516],
      [183, 522], [159, 529], [130, 518], [115, 507],
    ]),
];
