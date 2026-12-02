// Layout from the Retail 12.1.5.70448 client. Quel'Thalas (2537) and the
// Eastern Kingdoms (13) share instance 0 and use the same physical coordinates.
// https://wago.tools/db2/UiMapAssignment?build=12.1.5.70448
const chartSize = [1024, 683];
const mainlandFrame = [.4659, -.00383, .83679, .36708];

export const retailEasternKingdomsImage = new URL('./adventure-eastern-kingdoms-midnight.webp', import.meta.url).href;

const artwork = id => `https://wow.zamimg.com/images/wow/maps/enus/original/${id}.jpg`;

const normalizePoint = ([x, y]) => [x / chartSize[0], y / chartSize[1]];
const rings = (...paths) => paths.map(path => path.split(' ').map(pair => normalizePoint(pair.split(',').map(Number))));
const pathData = shapes => shapes.map(shape => `M${shape.replaceAll(' ', 'L')}Z`).join(' ');

function within([left, top, right, bottom], [u, v]) {
  return [left + (right - left) * u, top + (bottom - top) * v];
}

export function registerQuelThalas(region, easternKingdoms) {
  const frame = easternKingdoms.detailBounds;
  const detailBounds = [...within(frame, mainlandFrame.slice(0, 2)), ...within(frame, mainlandFrame.slice(2))];
  return { ...region, detailBounds, layoutAnchor: within(detailBounds, [.33, .52]) };
}

// Trace the shores on the Midnight plates in normalized 1024 × 683 source pixels.
const queldanas = '220,61 235,55 249,41 258,42 266,53 277,64 284,60 295,47 313,43 322,47 326,60 324,73 314,85 305,94 302,108 297,119 299,129 291,147 286,162 275,168 266,158 262,149 257,138 252,125 242,118 236,110 224,107 219,100 221,88 217,80';
const sunstrider = '181,200 187,192 193,190 204,182 215,182 224,188 232,194 238,203 243,205 244,213 235,222 232,230 222,231 211,224 203,224 197,217 185,216 177,213';
const northernSkerry = '180,231 187,225 198,225 205,230 210,239 205,249 196,253 186,249 179,243';

const eversong = '217,280 219,267 217,254 225,242 241,226 256,228 271,221 289,224 308,221 328,217 347,217 362,223 371,231 371,246 377,260 375,281 384,291 391,307 398,319 391,338 387,359 377,373 373,392 371,414 373,431 368,448 349,454 337,470 338,484 351,501 351,522 347,541 336,550 326,565 309,580 294,581 276,572 257,564 239,554 219,543 202,533 185,525 172,532 162,521 164,509 174,499 172,485 176,473 172,458 177,446 171,436 168,428 162,416 163,404 158,394 162,381 157,372 163,362 170,356 174,342 175,327 187,319 197,322 207,314 199,306 192,302 195,293 206,288';
const silvermoonPainting = '193,281 207,257 208,233 213,218 236,204 247,215 251,223 266,218 280,212 300,208 315,199 320,182 320,158 334,148 345,162 345,176 339,197 353,202 368,208 375,226 374,245 381,255 382,276 374,289 391,302 388,314 366,320 347,318 326,317 302,320 281,321 256,319 233,318 211,321 195,325 187,317 189,304';
const zulMainland = '368,304 384,310 395,326 409,333 424,343 438,344 452,341 462,346 465,356 463,371 470,384 478,390 489,396 494,406 497,418 499,430 491,445 497,461 508,472 510,487 518,496 533,507 531,519 534,532 546,541 552,555 565,566 567,579 571,592 566,605 560,614 549,622 535,633 519,636 502,644 489,642 474,638 462,644 445,640 430,634 414,638 398,632 387,619 374,615 360,609 346,596 339,584 327,573 325,559 337,548 346,537 343,520 338,503 336,488 341,475 348,460 366,446 373,431 369,413 375,398 375,380 383,362 390,344 391,329 382,321';
const zulIslets = [
  '478,371 491,364 501,365 505,373 501,384 494,390 492,398 482,395 481,388 475,382',
  '512,353 519,339 525,332 540,334 550,342 563,351 568,360 568,371 552,371 538,378 528,376 520,384 508,375',
  '516,396 522,386 532,388 540,396 540,403 547,411 544,423 535,419 530,414 519,416 510,411',
  '472,402 477,398 482,401 484,408 479,413 472,412 468,407',
  '477,515 487,505 501,500 513,500 521,506 528,513 526,524 516,530 506,529 497,523 485,525',
  '552,444 557,442 558,448 553,450',
  '538,408 543,405 547,411 543,415 539,414',
  '522,478 528,473 534,479 528,484',
  '550,498 554,494 558,498 555,503',
  '558,552 565,548 571,552 572,560 566,566 561,562',
  '618,345 622,339 628,339 628,347 620,354',
  '626,374 634,368 641,369 639,376 632,382',
];

const coiledIslands = [
  '575,466 584,453 594,444 603,430 609,422 621,416 634,414 640,405 652,398 664,396 674,394 687,404 701,407 713,415 723,429 729,440 727,454 732,470 734,490 727,507 713,518 705,531 702,544 689,555 673,561 653,561 637,555 623,554 610,548 602,538 596,524 585,517 580,503 575,490 572,477',
  '663,350 673,340 685,339 696,326 708,329 717,332 723,321 728,309 744,301 753,299 766,309 775,325 782,342 791,359 787,376 779,390 790,399 800,397 807,410 802,425 795,436 781,444 772,455 759,448 745,446 738,434 729,427 727,414 716,407 714,392 699,386 681,382 674,371',
  '797,385 808,379 812,368 824,373 829,366 836,375 842,370 846,379 850,386 846,398 861,402 862,412 851,419 841,426 834,436 820,435 814,442 804,438 797,429 798,421 788,411 791,399',
  '800,447 815,438 831,443 840,453 844,465 855,474 868,479 871,491 861,497 850,494 846,505 851,516 842,525 845,541 836,547 822,537 816,524 807,517 803,503 796,492 794,479 786,466',
  '747,523 758,529 769,524 781,531 796,536 807,546 814,559 812,568 799,567 785,571 773,566 764,567 755,559 754,544 746,539 740,530',
  '642,369 650,366 649,377 642,385 640,393 629,394 621,391 624,382 631,377',
  '801,297 806,285 817,278 831,272 847,276 858,286 865,301 859,314 849,326 833,327 817,320 809,309',
  '782,292 789,285 800,288 800,298 793,305 784,301',
  '675,578 684,582 695,576 705,584 699,593 684,594 671,589 668,583',
  '715,552 722,547 731,552 730,560 724,566 715,562',
  '845,534 852,529 858,535 855,544 848,546',
  '855,451 861,446 868,451 865,457 859,459',
  '865,408 869,403 873,408 871,415 864,416',
];

const quelThalasCoast = [queldanas, sunstrider, northernSkerry, eversong, silvermoonPainting, zulMainland, ...zulIslets, ...coiledIslands];
const artworkShapes = Object.fromEntries([
  ['eversong-woods', rings(eversong, sunstrider, northernSkerry)],
  ['zulaman', rings(zulMainland, ...zulIslets)],
  ['isle-of-queldanas', rings(queldanas)],
  ['the-coiled-isle', rings(...coiledIslands)],
]);

export const midnightSurfaceLayouts = Object.fromEntries(Object.entries(artworkShapes).map(([id, outline]) => [
  id, { outline, coverage: outline },
]));

export const silvermoonLayout = {
  zone: 'eversong-woods',
  continentAnchor: normalizePoint([286, 253]),
  continentOutline: rings(silvermoonPainting),
  zoneAnchor: normalizePoint([528, 153]),
  zoneOutline: rings('397,125 421,105 439,96 478,89 498,80 522,78 556,83 584,86 612,89 641,101 649,114 662,134 667,151 675,170 667,185 654,195 656,213 643,228 620,230 602,240 575,234 556,232 544,237 515,241 490,240 462,229 441,220 419,219 404,201 402,183 391,168'),
  zoneBounds: [.36955, .0624, .66763, .36044],
  preserveRegistration: true,
};

export function clipQuelThalas(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth || image.width;
  canvas.height = image.naturalHeight || image.height;
  const context = canvas.getContext('2d');
  context.scale(canvas.width / chartSize[0], canvas.height / chartSize[1]);
  context.clip(new Path2D(pathData(quelThalasCoast)));
  context.drawImage(image, 0, 0, ...chartSize);
  return canvas;
}

// The north of the new Eastern Kingdoms plate moved outside the old pigment
// windows. Keep the actual revised land, its islands and its joined southern edge.
const easternNorth = [
  '575,12 578,15 585,13 594,15 595,22 591,30 588,41 584,48 583,55 578,60 573,56 570,46 567,37 561,31 558,25 561,18 566,15',
  '549,69 555,65 563,67 570,72 575,80 570,86 561,86 551,82 543,78',
  '545,83 551,83 557,88 558,94 549,95 544,91',
  '569,91 579,87 589,83 596,80 603,74 611,76 620,82 628,88 622,97 626,103 625,111 629,119 635,125 644,126 651,130 650,137 657,146 665,151 673,161 672,172 669,181 673,190 685,195 692,203 697,212 704,219 702,228 693,233 683,233 675,238 663,230 651,231 640,233 632,237 624,242 614,242 606,238 598,237 587,239 573,241 558,239 541,235 528,231 519,227 514,228 502,230 489,228 474,233 460,235 450,238 437,242 426,241 418,246 404,246 396,249 398,239 412,233 421,232 433,229 446,226 457,224 470,219 478,212 489,214 500,208 512,205 519,197 524,194 530,188 534,180 533,173 537,167 538,161 545,160 551,157 562,156 568,148 576,143 582,143 587,145 594,140 599,141 602,149 608,152 612,150 613,140 608,133 614,126 610,120 601,120 594,115 584,112 570,112 563,108 556,101 556,95',
  '550,111 558,107 569,110 581,116 578,126 570,133 555,134 544,130 539,123 544,120',
  '548,137 558,135 565,137 562,142 556,143 550,146 543,145 540,141',
  '569,143 578,140 585,141 583,147 577,153 570,153 564,156 556,156 559,151',
  '659,131 665,126 670,129 670,135 666,139 658,139 655,135',
  '677,126 681,120 687,119 692,124 698,126 704,130 701,136 694,137 690,141 678,138 675,132',
  '673,143 681,141 687,146 688,152 683,153 675,152 672,149',
  '703,154 710,148 715,150 713,157 707,161 702,159',
  '705,126 711,122 715,126 713,131 706,132',
];

export function restoreMidnightNorthernCoast(canvas, image) {
  const context = canvas.getContext('2d');
  context.save();
  context.scale(canvas.width / chartSize[0], canvas.height / chartSize[1]);
  // The original colour mask handles all of Lordaeron south of the new northern artwork.
  context.clearRect(0, 0, chartSize[0], 206);
  context.clip(new Path2D(pathData(easternNorth)));
  context.drawImage(image, 0, 0, ...chartSize);
  context.restore();
}

const coiledFrame = [.44438, .377, .9757, .90828];
const vaultsFrame = [.21316, .43636, .56225, .78544];

export const coiledVaults = {
  id: 'vaults-of-atalutek',
  name: 'Vaults of Atal’Utek',
  region: 'quelthalas',
  parentZone: 'the-coiled-isle',
  kind: 'portal',
  standaloneChart: true,
  image: artwork(16535),
  art: artwork(16535),
  bounds: [...within(coiledFrame, vaultsFrame.slice(0, 2)), ...within(coiledFrame, vaultsFrame.slice(2))],
};

// Gates are on the Coiled Isle surface plate. The Vaults' client inset links
// are in UiMapLink 184/185, separate from these on-island entrance coordinates.
export const coiledVaultEntrances = [[.434, .442], [.318, .649], [.454, .649]];
