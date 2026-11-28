// Coast and city plans registered to the published Retail paintings.
// Normalize after the zone mosaic's inner paper crop.
const normalize = ([width, height], [x, y], inset = 0) =>
  [(x - inset) / (width - 2 * inset), (y - inset) / (height - 2 * inset)];
const continentPoint = point => normalize([1024, 683], point);
const gilneasPoint = point => normalize([1009, 673], point, 673 * .017);

const peninsula = [
  [393, 303], [396, 307], [399, 312], [406, 315], [409, 310], [406, 305],
  [404, 301], [408, 301], [416, 303], [424, 306], [432, 306], [438, 309],
  [435, 313], [434, 321], [439, 325], [435, 329], [432, 335], [427, 337],
  [426, 341], [418, 343], [407, 343], [398, 341], [399, 337], [398, 331],
  [395, 327], [388, 327], [385, 323], [387, 319], [389, 313],
];

export const gilneasZoneLayout = {
  bounds: [...continentPoint([373.5, 298.9]), ...continentPoint([448.2, 345])],
  anchor: continentPoint([409, 331]),
  outline: [peninsula.map(continentPoint)],
};

const cityWalls = [
  [541, 352], [544, 326], [547, 310], [555, 293], [572, 281], [593, 268],
  [614, 257], [636, 253], [655, 253], [671, 256], [681, 274], [693, 297],
  [700, 319], [694, 341], [706, 349], [711, 363], [711, 379], [702, 397],
  [686, 413], [667, 422], [645, 425], [625, 426], [604, 423], [585, 420],
  [567, 412], [554, 397], [546, 381],
];

export const gilneasCityLayout = {
  zone: 'ruins-of-gilneas',
  continentAnchor: continentPoint([420, 322]),
  continentOutline: [[
    [407, 319], [411, 316], [417, 314], [423, 315], [428, 319], [429, 324],
    [425, 329], [419, 330], [414, 328], [409, 326],
  ].map(continentPoint)],
  zoneAnchor: gilneasPoint([626, 343]),
  zoneOutline: [cityWalls.map(gilneasPoint)],
  // Fit the Merchant Square, Greymane Court and Military District around the
  // same main canal, then keep the overlay inside the city's painted moat.
  zoneBounds: [...gilneasPoint([479.49, 249.77]), ...gilneasPoint([773.2, 435.4])],
  preserveRegistration: true,
};
