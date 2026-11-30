// The small gold island on the published Azeroth overview is Dorn. The
// diagram reached from it also covers the separate underground zones.
export const isleOfDornSurface = {
  name: 'Isle of Dorn',
  anchor: [.219, 1.087],
  bounds: [.154, 1.04, .284, 1.134],
};

export const dornSurfaceZoom = 3.25;
export const isDornSurface = (region, place) => region?.id === 'khaz-algar' && place?.id === 'isle-of-dorn';

// Outline of the underground cross-section on the published Khaz Algar
// plate, in 740 × 493 registration. The separate surface island and portal
// vignettes are outside this path.
const khazCutaway = 'M103 214L142 194 174 177 205 161 237 143 267 130 305 118 334 121 361 126 339 136 325 153 340 167 363 182 390 192 416 187 441 194 465 212 477 244 494 261 487 276 502 288 486 297 476 310 482 329 493 335 513 329 528 339 520 354 542 366 530 378 504 385 479 374 456 369 437 382 420 396 431 421 420 431 398 431 390 445 381 450 365 445 351 453 331 459 310 466 290 453 264 453 254 439 264 426 263 403 276 389 253 382 247 365 229 353 228 335 217 322 193 333 204 317 185 310 168 318 153 311 130 312 136 300 120 290 117 276 129 268 120 252 119 229Z';

export const dornCutawayReveal = [1.85, 2.65];

// The native cutaway has one registration in both overview and zone views.
export function khazSurfaceBounds(surface) {
  const [left, top, right, bottom] = surface.bounds;
  const width = (right - left) * 1.78;
  const height = (bottom - top) * 2.30;
  const x = (left + right) / 2 - .435 * width;
  const y = bottom + (bottom - top) * .085 - .238 * height;
  return [x, y, x + width, y + height];
}

export function clipKhazDepth(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  context.scale(canvas.width / 740, canvas.height / 493);
  context.clip(new Path2D(khazCutaway));
  context.drawImage(image, 0, 0, 740, 493);
  return canvas;
}

const crop = [378, 788, 118, 96];
// Traced in the magnified overview crop, before the world placement.
const coast = [
  'M50 342L54 333 65 327 70 315 87 304 104 296 116 304 120 317 129 327 134 309 143 308 150 316 151 332 156 345 156 354 172 361 183 361 198 366 214 357 222 348 232 335 228 328 244 320 233 311 220 311 214 303 211 286 211 271 216 255 214 234 209 226 209 202 201 190 195 177 201 168 200 148 211 138 225 132 242 128 250 122 265 121 280 122 287 132 288 149 296 159 294 172 301 180 297 190 309 194 313 184 311 175 305 165 308 153 321 148 333 154 341 169 345 182 351 194 365 209 378 215 393 221 408 223 429 212 443 211 457 217 470 223 491 229 499 240 495 251 494 261 487 270 492 283 484 293 467 298 459 292 447 293 435 294 427 287 429 272 438 262 425 261 412 268 394 269 382 275 366 279 349 274 336 275 331 282 340 295 342 309 337 319 339 335 333 345 340 353 328 357 321 367 316 380 315 389 308 402 306 416 299 424 290 421 279 416 268 419 260 428 255 439 239 445 229 453 217 457 207 462 193 458 181 450 168 450 161 444 156 434 147 429 141 421 140 405 132 397 120 393 109 394 98 387 85 382 79 365 70 363 61 355 55 351Z',
  'M292 112L308 108 332 113 351 118 364 136 372 153 386 167 405 174 419 186 431 198 414 209 396 211 379 208 367 201 356 190 345 173 337 157 324 146 312 144 297 142 293 132Z',
  'M175 233L186 225 199 231 207 243 210 258 205 270 194 278 179 276 173 264 171 250Z',
  'M344 285L355 282 373 285 388 293 398 306 402 320 397 335 388 347 376 352 361 346 345 334 341 316 345 305Z',
  'M332 364L344 351 359 352 376 364 381 375 371 385 367 396 353 402 343 397 332 406 322 402 319 393 325 377Z',
  'M395 280L408 272 424 278 431 291 422 302 410 302 401 293Z M431 319L440 310 452 317 459 330 454 342 445 346 434 337Z',
  'M437 153L449 145 464 151 467 163 462 176 452 190 439 190 430 181 432 168Z M405 145L417 140 429 146 425 156 420 166 410 161Z',
  'M465 193L476 187 485 190 492 195 486 204 475 206 466 199Z M105 262L115 260 124 268 121 275 113 278 102 274Z',
  'M193 283L201 282 207 288 205 296 199 303 192 300 190 291Z M81 369L88 369 94 378 88 386 80 383 77 375Z',
  'M397 390L406 385 415 388 417 394 410 400 399 399Z M224 336L230 333 237 337 235 343 229 345 222 341Z',
];

export function clipIsleOfDorn(paint) {
  const [left, top, width, height] = crop;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  // Crop from the registered overview. Its title repair only fills the
  // original Z crossing the south tip. The coast and islets are traced.
  const source = document.createElement('canvas');
  source.width = width;
  source.height = height;
  source.getContext('2d').putImageData(paint, -left, -top);
  context.save();
  context.translate(367 - left, 763 - top);
  context.scale(.25, .25);
  context.clip(new Path2D(coast.join(' ')));
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.drawImage(source, 0, 0);
  context.restore();
  return canvas;
}

// The detailed 14717 plate. The sea tint, hatching and frame outside the
// shoreline are transparent. Lake and stream pigments stay part of the land.
const detailCrop = [178, 57, 679, 520];
// UiMapAssignment 2339 relative to Isle of Dorn (2248), transformed into the visible mainland crop.
export const dornogalInset = [.373964, .323218, .619698, .568922].map((value, index) => index % 2
  ? (value * 683 - detailCrop[1]) / detailCrop[3]
  : (value * 1024 - detailCrop[0]) / detailCrop[2]);
const detailedCoast = [
  'M184 402 194 394 197 382 205 367 221 363 229 352 241 357 253 349 265 338 277 346 282 357 289 351 296 360 304 356 312 348 323 355 330 365 336 377 339 394 334 405 338 420 349 430 364 433 376 442 392 448 413 444 430 439 439 429 445 416 447 404 457 395 460 382 463 369 451 363 445 352 433 346 423 336 420 319 422 303 419 289 422 276 416 263 408 251 401 240 385 235 373 233 362 227 365 214 380 210 394 205 399 195 390 182 397 171 393 158 400 147 401 136 411 125 421 119 423 111 433 104 446 105 456 101 461 91 474 88 485 96 496 91 506 89 515 93 523 103 529 116 537 130 539 144 547 153 547 166 555 178 552 196 560 205 565 199 568 183 560 173 559 156 550 146 550 129 543 117 545 103 538 91 535 79 543 67 559 75 570 68 587 73 600 80 612 89 624 91 637 100 646 108 661 114 671 123 676 135 687 145 689 161 702 173 702 186 712 189 722 188 737 198 741 211 748 224 759 218 773 219 785 227 792 235 806 239 820 247 831 259 829 269 837 278 837 293 844 304 840 319 840 333 829 344 812 345 803 354 791 351 782 355 773 347 761 351 751 343 736 340 727 344 723 355 711 359 713 375 705 389 710 403 701 417 694 429 681 432 670 441 657 448 665 460 675 467 670 483 675 492 667 500 658 497 647 501 639 517 630 509 625 502 613 501 604 505 593 509 581 504 574 522 562 523 553 534 538 539 529 535 516 539 507 534 503 526 493 527 489 539 479 548 464 548 454 554 441 554 430 562 412 563 400 556 389 553 382 545 368 549 355 544 343 535 334 525 326 517 326 505 320 493 310 482 298 481 286 481 275 472 272 460 261 449 257 441 245 442 230 440 220 433 206 429 194 420Z',
  'M350 259 364 252 373 244 386 246 395 250 401 264 412 275 418 293 417 308 407 318 396 322 382 319 371 315 365 308 361 296 367 284 366 277 356 271Z',
  'M253 317 260 307 271 299 280 295 289 298 296 304 299 314 284 319 274 323 266 327 256 323Z',
  'M391 335 399 331 408 335 408 343 405 350 412 355 405 364 399 353 395 346Z',
  'M705 131 715 125 728 121 737 125 743 131 740 141 732 149 725 151 719 159 709 153Z',
  'M750 143 758 132 771 129 780 123 793 126 800 134 801 150 795 162 783 171 783 182 769 190 756 187 742 180 738 166Z',
  'M794 194 804 187 813 188 825 193 832 200 829 208 820 212 804 209 795 203Z',
  'M735 377 747 370 759 366 767 372 777 379 784 390 779 403 766 413 751 412 743 405 739 395Z',
  'M683 467 690 464 696 468 692 474 686 474Z M698 484 708 478 718 483 726 492 719 504 710 506 703 498Z',
  'M221 450 229 446 236 451 238 459 233 470 226 468 221 461Z M400 416 407 410 419 410 422 417 416 423 405 423Z',
  'M508 569 518 560 530 561 538 570 529 576 517 575Z M503 548 510 543 516 546 515 556 507 559Z M543 550 550 547 556 552 550 560 543 558Z',
];

export function clipIsleOfDornDetail(image) {
  const [left, top, width, height] = detailCrop;
  const scaleX = image.naturalWidth / 1024;
  const scaleY = image.naturalHeight / 683;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scaleX);
  canvas.height = Math.round(height * scaleY);
  const context = canvas.getContext('2d');
  context.scale(scaleX, scaleY);
  context.translate(-left, -top);
  context.clip(new Path2D(detailedCoast.join(' ')));
  context.drawImage(image, 0, 0, 1024, 683);
  return canvas;
}

export function isleOfDornOverview(overview, detail) {
  if (!detail) return overview;
  const canvas = document.createElement('canvas');
  canvas.width = overview.width;
  canvas.height = overview.height;
  const context = canvas.getContext('2d');
  context.drawImage(detail, 0, 0, canvas.width, canvas.height);
  return canvas;
}
