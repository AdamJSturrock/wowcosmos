// Coastlines in the 1000 × 667 Lost Isles chart, including the small northwest
// islet, the Alliance coast and the reefs south of the volcanic island.
const lostIslesCrop = [197, 46, 691, 604];
const lostIslesCoasts = [
  'M309 229 331 214 346 196 340 176 330 160 329 145 341 142 348 152 366 157 378 164 392 158 404 148 410 134 409 117 416 105 425 92 443 80 460 77 476 87 492 91 511 100 533 101 546 94 551 82 559 76 562 86 556 102 569 109 585 112 606 121 622 117 633 112 645 102 651 115 658 134 658 145 673 153 686 142 699 148 708 136 712 112 712 88 724 66 735 56 748 54 758 58 770 59 778 67 786 68 789 78 801 84 806 96 820 109 839 114 851 127 865 148 871 167 869 181 872 202 870 217 875 241 875 265 870 286 877 314 871 336 875 357 872 379 881 393 871 408 870 427 856 438 847 454 831 465 818 473 805 485 787 492 770 497 754 495 739 489 718 480 707 466 709 450 707 436 698 431 689 435 688 451 682 475 674 489 650 501 632 509 607 521 585 531 571 542 558 533 544 529 520 534 503 544 486 552 478 541 479 519 473 501 462 485 452 469 447 453 449 436 456 418 461 397 453 378 444 365 428 347 427 328 420 306 427 290 438 280 443 266 453 257 466 257 480 249 499 245 517 247 532 239 551 242 560 229 559 218 544 215 529 220 514 221 499 226 481 225 462 215 445 224 436 235 431 251 423 259 416 275 409 289 411 309 420 327 426 344 434 357 447 368 447 381 438 399 426 412 415 403 401 389 383 380 371 366 353 353 337 339 330 324 314 312 315 291 310 279 318 267 311 252Z',
  'M312 114 318 106 325 104 330 111 336 123 334 135 326 139 318 130 314 124Z',
  'M215 471 226 459 228 443 237 431 242 416 247 399 244 390 252 377 265 382 275 371 285 360 298 358 304 368 317 369 327 366 338 376 341 391 352 398 365 414 379 430 384 451 384 464 392 477 397 491 402 506 393 519 382 524 373 537 368 554 357 567 344 568 334 559 327 550 316 549 306 542 293 538 287 527 290 516 279 507 263 511 251 512 247 494 231 491 219 485Z',
  'M484 595 501 588 514 592 529 581 540 581 553 589 562 599 576 594 590 585 604 579 609 588 607 605 602 620 589 630 576 638 556 641 542 638 524 635 508 624 494 613Z',
  'M305 581 313 574 322 574 327 582 320 594 311 598 304 591Z',
];

export function lostIslesOutline() {
  const [left, top, width, height] = lostIslesCrop;
  return lostIslesCoasts.map(path => {
    const points = path.slice(1, -1).split(' ').map(Number);
    return Array.from({ length: points.length / 2 }, (_, index) => [
      (points[index * 2] - left) / width, (points[index * 2 + 1] - top) / height,
    ]);
  });
}

export const lostIslesAspect = lostIslesCrop[2] / lostIslesCrop[3];

const hallCliffs = 'M284 85L301 95 309 103 316 93 326 92 338 100 342 117 365 148 376 155 365 177 373 193 368 202 371 215 361 234 351 252 353 270 361 285 356 300 341 312 342 329 352 349 348 362 355 383 348 398 350 413 337 424 345 438 344 462 367 467 377 460 392 464 397 481 389 504 394 516 380 536 363 550 370 570 359 584 350 588 341 606 328 615 310 606 291 604 278 595 272 579 255 569 249 551 252 516 231 534 215 540 191 564 166 575 146 594 120 584 145 565 158 546 171 528 188 516 198 500 211 496 194 485 170 475 154 462 153 449 167 429 177 413 187 391 201 380 187 378 175 383 162 378 144 383 122 377 143 368 167 368 180 360 181 347 193 324 211 316 222 306 231 274 225 252 219 230 226 216 222 202 231 191 250 185 266 185 275 169 274 144 282 128 290 116 291 105Z';

export function heartOfAzerothSurface(source, crop) {
  const [left, top, width, height] = crop ? [117, 80, 285, 540] : [0, 0, 1000, 667];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const paint = canvas.getContext('2d');
  paint.translate(-left, -top);
  paint.clip(new Path2D(hallCliffs));
  paint.drawImage(source, 0, 0, 1000, 667);
  return canvas;
}

function cropArt(source, [left, top, width, height]) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(source, -left, -top, 1000, 667);
  return canvas;
}

export function lostIslesSurface(source) {
  const [left, top, width, height] = lostIslesCrop;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const paint = canvas.getContext('2d');
  paint.translate(-left, -top);
  paint.clip(new Path2D(lostIslesCoasts.join(' ')));
  paint.drawImage(source, 0, 0, 1000, 667);
  return canvas;
}

function feather(canvas, center, radius, inner) {
  const context = canvas.getContext('2d');
  context.save();
  context.translate(...center);
  context.scale(...radius);
  const blend = context.createRadialGradient(0, 0, inner, 0, 0, 1);
  blend.addColorStop(0, '#000');
  blend.addColorStop(.89, '#0009');
  blend.addColorStop(1, '#0000');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = blend;
  context.fillRect(-2, -2, 4, 4);
  context.restore();
  return canvas;
}

export function riftSurface(source) {
  // Match the whirlpool's precise center and exclude the source plate's corners.
  const canvas = cropArt(source, [45, 19, 904, 592]);
  return feather(canvas, [452, 296], [452, 296], .75);
}

export function kezanSurface(outline, port) {
  const canvas = document.createElement('canvas');
  canvas.width = outline.width * 4;
  canvas.height = outline.height * 4;
  const context = canvas.getContext('2d');
  const portArt = cropArt(port, [38, 108, 870, 520]);
  // Bilgewater is a partial district chart. Join it into the island interior
  // and keep the outer shore and mountain from the full Kezan chart.
  feather(portArt, [portArt.width * .49, portArt.height * .44],
    [portArt.width * .49, portArt.height * .44], .49);
  context.drawImage(outline, 0, 0, canvas.width, canvas.height);
  context.drawImage(portArt, canvas.width * .12, canvas.height * .085, canvas.width * .74, canvas.height * .55);
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(outline, 0, 0, canvas.width, canvas.height);
  return canvas;
}
