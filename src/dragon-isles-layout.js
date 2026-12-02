// Coastline traces of the published 1024 × 683 Dragon Isles overview. The
// southern cavern inset is a map link and lies outside these surface rings.
const surfacePixels = [
  '389,214 403,210 414,202 428,206 442,208 459,204 469,197 471,184 482,176 495,169 516,167 535,165 553,164 569,159 586,156 597,162 606,176 615,187 609,196 621,202 613,211 600,213 591,218 581,215 567,219 560,228 553,239 557,247 568,252 577,248 584,237 595,233 604,240 600,249 592,260 587,268 587,279 594,274 605,272 615,263 624,253 637,245 647,239 661,242 674,247 689,249 698,256 704,270 712,274 723,278 734,280 739,289 748,288 754,301 756,315 766,323 769,335 763,347 765,360 760,374 762,388 767,401 772,412 762,423 751,429 743,439 739,451 730,457 723,470 711,478 699,488 688,502 675,511 668,524 658,533 656,547 645,551 639,563 626,573 613,577 600,579 585,581 571,588 559,579 551,572 540,575 532,570 518,572 506,582 496,589 482,592 465,594 452,590 448,581 449,569 454,559 460,548 465,538 465,529 449,526 439,533 429,530 420,526 413,533 407,527 399,528 387,521 378,525 372,521 363,524 354,516 350,506 341,506 344,498 349,489 342,484 338,474 342,465 348,453 340,452 335,459 326,461 322,456 316,457 312,448 324,441 325,429 332,421 343,410 345,402 337,393 330,397 313,395 308,386 312,374 322,367 335,368 351,364 362,359 372,349 386,350 398,345 407,335 410,325 412,319 408,311 418,303 428,303 430,296 419,287 412,282 403,272 397,258 391,250 392,240 386,231',
  '622,38 628,29 640,27 649,31 658,24 669,29 680,23 691,27 699,31 700,42 708,48 714,59 719,62 716,70 705,73 694,66 686,70 680,65 667,67 658,75 646,69 636,71 629,64 628,51',
  '702,67 712,73 722,69 728,75 727,82 721,96 711,100 706,91 697,87 694,78',
  '647,87 659,78 673,78 687,81 694,88 692,99 685,110 675,107 668,118 658,118 650,108 640,111 639,99',
  '614,76 619,70 629,68 635,73 637,82 632,89 622,92 615,88',
  '609,114 616,113 619,120 612,125 604,121',
  '653,195 661,182 676,185 684,179 692,182 700,193 705,205 704,217 700,226 699,237 686,241 677,232 667,228 665,219 653,220 650,214',
  '138,319 145,314 148,305 159,307 166,303 176,310 186,308 190,299 200,294 216,294 224,299 234,300 240,307 250,316 260,328 256,337 245,338 240,333 231,334 222,327 213,333 203,338 194,345 184,355 174,360 164,371 151,376 147,367 141,362 144,352 142,341 140,333',
  '163,421 174,413 182,410 189,420 190,430 200,439 207,447 212,454 202,459 192,459 186,464 178,460 170,462 165,453 156,452 156,441',
  '265,493 274,488 286,488 299,481 308,486 306,494 296,498 285,500 280,507 269,509 265,502',
  '419,547 426,543 432,543 437,551 432,555 421,555',
  '347,518 354,526 352,533 345,530 341,523',
  '365,535 371,537 373,543 367,546 360,541',
  '644,104 647,105 647,109 642,111',
];

export const dragonIslesSurface = surfacePixels.map(ring => ring.split(' ').map(pair => {
  const [x, y] = pair.split(',').map(Number);
  return [x / 1024, y / 683];
}));

export function clipDragonIslesSurface(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth || image.width;
  canvas.height = image.naturalHeight || image.height;
  const context = canvas.getContext('2d');
  context.beginPath();
  for (const ring of dragonIslesSurface) {
    ring.forEach(([x, y], index) => {
      const pixel = [x * canvas.width, y * canvas.height];
      if (index === 0) context.moveTo(...pixel);
      else context.lineTo(...pixel);
    });
    context.closePath();
  }
  context.clip();
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// UiMapLink 143 (1978 → 2133) is the decorative inset. The cavern itself is
// world map 2454, separate from the Dragon Isles surface world map 2444.
export const zaralekInsetBounds = [.7913, .6946, 1, 1];
export const zaralekInsetEnvelope = [.720, .568, 1, 1];
export const zaralekCavern = {
  id: 'zaralek-cavern',
  name: 'Zaralek Cavern',
  region: 'dragon-isles',
  kind: 'cavern',
  image: new URL('./zaralek-cavern.webp', import.meta.url).href,
  art: 'https://www.wowhead.com/zone=14022/zaralek-cavern',
  anchor: [.5172, .4995],
};

export const isZaralekSurface = (region, place) =>
  region?.id === 'dragon-isles' && place?.id === zaralekCavern.id;

// Zoom-in reveal band matching Khaz Algar's underground cutaway so the Azeroth
// globe overview stays clean while zooming toward the Dragon Isles reveals the cavern.
export const zaralekCutawayReveal = [1.85, 2.65];

// Tight bounding crop [left, top, width, height] and exact volcanic-cliff
// silhouette of Zaralek Cavern in the 1024 × 682 plate (excluding parchment,
// decorative silver corners, and the bottom-right Dragon Isles inset).
const zaralekCrop = [221, 6, 552, 630];
const zaralekOutline =
  '523,6 450,7 449,16 437,22 435,28 438,36 428,47 430,72 423,79 424,90 408,96 401,92 396,96 400,106 394,110 387,131 401,152 410,157 402,170 402,188 425,194 413,206 417,222 406,225 393,244 377,242 366,255 347,247 332,249 317,242 312,244 308,261 304,264 293,256 285,258 278,254 267,254 256,276 257,283 252,286 252,293 242,295 240,303 229,308 221,317 223,322 229,324 239,315 249,328 264,333 256,349 260,364 270,373 262,383 265,390 262,406 264,411 306,404 315,411 340,404 349,397 360,396 368,389 374,396 376,414 368,422 366,433 377,444 354,469 344,473 347,483 354,490 352,510 338,521 328,522 322,517 317,521 319,527 332,532 335,555 347,565 334,585 341,598 350,601 349,620 355,631 368,635 385,625 382,609 386,594 380,586 389,574 397,570 408,571 416,567 438,578 445,584 447,592 470,593 484,584 479,576 477,557 486,557 500,551 514,535 534,535 519,551 516,567 531,567 541,576 555,578 562,566 570,561 571,549 560,529 549,526 552,522 570,526 581,519 593,527 610,515 624,521 631,516 642,521 653,513 664,525 685,526 685,517 656,503 657,491 669,468 663,463 645,462 645,442 651,432 632,420 626,409 631,405 661,402 667,395 674,396 680,385 694,371 703,367 715,370 732,360 744,369 753,363 759,372 763,373 768,369 763,354 772,338 767,322 754,315 756,302 760,298 758,293 751,291 744,295 729,295 716,301 707,296 696,299 684,308 676,305 663,312 652,300 641,294 647,282 648,271 655,265 653,260 631,252 629,241 623,237 609,242 597,236 589,240 578,230 580,219 569,209 577,195 570,163 572,151 569,146 552,144 549,140 573,112 584,113 600,108 604,101 598,97 586,102 578,100 562,108 550,105 557,88 553,81 556,64 553,60 538,55 540,36 544,29';
const zaralekPoints = zaralekOutline.split(' ').map(pair => pair.split(',').map(Number));
const zaralekPath = `M${zaralekPoints[0][0]} ${zaralekPoints[0][1]}L${zaralekPoints.slice(1).map(([x, y]) => `${x} ${y}`).join(' ')}Z`;

// Placement in Dragon Isles regionChart UV space: sits in the open ocean pocket
// southeast of the Dragon Isles and west of Eversong Woods, clear of nearby coasts
// in both Lore and Cartographic layouts. Since Dragon Isles' frame already compensates
// for spherical foreshortening at 1.5:1, du = dv * (552/630) / 1.5 preserves the
// cavern's true 552 × 630 proportions on the globe.
export const zaralekSurfaceBounds = [.67, .72, .67 + .44 * (zaralekCrop[2] / zaralekCrop[3]) / 1.5, .72 + .44];

export const zaralekNativeCoasts = {
  [zaralekCavern.id]: {
    size: zaralekCrop.slice(2),
    rings: [zaralekPoints.map(([x, y]) => `${x - zaralekCrop[0]},${y - zaralekCrop[1]}`).join(' ')],
    exactAtAllZooms: true,
  },
};

export function clipZaralekCavern(image) {
  const [left, top, width, height] = zaralekCrop;
  const scaleX = (image.naturalWidth || image.width) / 1024;
  const scaleY = (image.naturalHeight || image.height) / 682;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scaleX);
  canvas.height = Math.round(height * scaleY);
  const context = canvas.getContext('2d');
  context.scale(scaleX, scaleY);
  context.translate(-left, -top);
  context.clip(new Path2D(zaralekPath));
  context.drawImage(image, 0, 0, 1024, 682);
  return canvas;
}

// Main entrance from Ohn'ahran Plains, 87.89%, 29.12%, registered through
// the official surface zone bounds. The symbol path is centered at (0, 0).
export const zaralekEntrance = {
  id: 'zaralek-cavern',
  name: 'Zaralek Cavern entrance',
  label: 'Cascades Canyon',
  zone: 'ohn-ahran-plains',
  anchor: zaralekCavern.anchor,
  iconPath: 'M-9 6L-7 1L-5-5L0-8L5-5L7 1L9 6H4V1L2-2H-2L-4 1V6Z',
  source: 'https://worldofwarcraft.blizzard.com/en-gb/news/23934660',
};
