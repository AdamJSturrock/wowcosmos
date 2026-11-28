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

export function dragonIslesOverview(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d');
  // At world scale keep the painted colors and original shoreline without
  // the fine linework and lettering of the labeled province chart.
  context.filter = 'blur(24px) saturate(.73)';
  context.drawImage(image, 0, 0);
  const paint = context.getImageData(0, 0, canvas.width, canvas.height);
  const coast = image.getContext('2d').getImageData(0, 0, image.width, image.height);
  for (let i = 3; i < paint.data.length; i += 4) paint.data[i] = coast.data[i];
  context.putImageData(paint, 0, 0);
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
  image: 'https://wow.zamimg.com/images/wow/maps/enus/original/14022.jpg',
  art: 'https://www.wowhead.com/zone=14022/zaralek-cavern',
  anchor: [.5172, .4995],
};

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
