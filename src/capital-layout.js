// Placements measured on the original 1002 × 668 paintings. Continent and zone
// coordinates are normalized separately because those paintings use different scales.
function point([x, y]) {
  return [x / 1002, y / 668];
}

function outline(path) {
  return [path.split(' ').map(pair => point(pair.split(',').map(Number)))];
}

function bounds([left, top, right, bottom]) {
  return [...point([left, top]), ...point([right, bottom])];
}

function city(zone, continentAnchor, continentPath, zoneAnchor, zonePath, zoneBounds) {
  return {
    zone,
    continentAnchor: point(continentAnchor),
    continentOutline: outline(continentPath),
    zoneAnchor: point(zoneAnchor),
    zoneOutline: outline(zonePath),
    zoneBounds: bounds(zoneBounds),
  };
}

const stormwind = city('elwynn-forest',
  [437, 458], '429,448 436,448 442,450 447,455 445,462 441,467 434,467 428,462 428,455',
  [239, 232], '105,179 111,160 118,152 121,127 139,122 311,119 342,125 350,140 350,164 337,174 338,187 330,202 322,211 323,232 319,250 312,261 311,274 321,291 322,307 335,318 329,331 317,345 303,347 295,339 290,322 278,315 265,300 251,312 232,319 211,315 192,313 171,314 155,309 145,298 143,281 133,268 126,247 128,225 137,204 123,196 115,188',
  [95, 112, 356, 353],
);

export const capitalLayouts = {
  stormwind,
  'stormwind-city': stormwind,
  ironforge: city('dun-morogh',
    [487, 352], '479,344 486,342 494,344 500,349 498,357 492,363 485,363 479,357 476,350',
    [545, 222], '465,182 491,176 531,178 567,176 604,177 621,185 622,203 610,211 582,207 570,219 561,234 553,247 539,257 526,252 527,239 526,225 514,216 487,211 467,207',
    [450, 167, 638, 262],
  ),
  darnassus: city('teldrassil',
    [401, 80], '393,69 404,67 411,73 414,81 410,89 399,91 389,86 388,77',
    [245, 385], '174,360 193,367 213,357 225,348 243,343 257,347 272,341 282,349 294,354 293,367 283,376 282,390 290,402 288,420 305,429 335,432 344,441 345,458 336,470 190,471 170,466 166,451 169,439 185,432 212,430 224,420 219,409 220,394 224,375 208,371 191,372',
    [159, 330, 354, 475],
  ),
  orgrimmar: city('durotar',
    [589, 294], '580,287 589,283 599,283 607,290 605,298 597,303 585,302 579,297',
    [466, 51], '351,14 373,9 554,10 576,15 585,23 584,45 576,57 555,59 549,69 531,77 513,72 490,74 477,81 444,81 432,76 418,72 405,64 371,62 353,54',
    [344, 5, 588, 93],
  ),
  undercity: city('tirisfal-glades',
    [443, 171], '435,163 443,162 452,166 457,172 453,179 446,183 437,177 432,170',
    [619, 473], '560,442 574,432 593,426 613,421 635,419 650,425 660,437 659,451 651,463 656,478 674,485 675,507 668,517 641,517 613,518 582,518 559,516 547,507 546,488 551,477 553,456',
    [538, 405, 687, 523],
  ),
  'thunder-bluff': city('mulgore',
    [465, 382], '455,375 465,372 473,375 478,383 472,392 466,396 456,392 452,385',
    [404, 235], '337,205 345,190 356,187 372,192 382,201 378,215 391,217 404,211 416,216 426,214 436,203 449,200 463,208 465,221 456,230 459,242 453,252 441,257 433,266 435,280 423,290 412,288 406,277 412,265 403,253 382,258 360,256 344,252 338,239 341,228 351,221',
    [329, 180, 476, 294],
  ),
};

const thunderBluffEra = capitalLayouts['thunder-bluff'];
export const classicCapitalLayouts = {
  ...capitalLayouts,
  'thunder-bluff': {
    ...thunderBluffEra,
    zoneAnchor: point([411, 169]),
    zoneOutline: outline('334,134 347,120 361,118 375,123 383,137 397,141 408,134 419,140 435,139 446,131 462,136 472,147 468,160 484,166 482,181 465,187 449,190 436,193 429,203 417,220 403,221 395,211 399,199 390,186 362,186 341,182 332,170 330,151'),
    zoneBounds: bounds([320, 109, 491, 226]),
  },
};

const separateCities = new Set(['undercity', 'ironforge', 'the-exodar', 'dalaran-northrend', 'dalaran-broken-isles']);

export const surfaceCapital = city => city.kind === 'capital' && city.zone && city.bounds &&
  !city.detachedCityChart && !separateCities.has(city.id);
