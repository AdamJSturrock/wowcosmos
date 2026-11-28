// Normalized frames of the zone paintings on the 1002 × 668 Kalimdor plate.
// Keep these separate from gameplay bounds: the ink boundaries and the
// detailed illustration don't cover identical areas.
const normalizeBounds = bounds => bounds.map((value, index) => value / (index % 2 ? 668 : 1002));
const normalizeRing = points => points.map(([x, y]) => [x / 1002, y / 668]);

export const kalimdorArtLayouts = {
  // Align Lake Elune’ara with the continent lake and keep the full ring of peaks.
  moonglade: {
    artBounds: normalizeBounds([501, 110, 567, 169]),
    coverage: [normalizeRing([
      [533, 113], [541, 111], [549, 110], [553, 115], [556, 122],
      [557, 132], [558, 143], [555, 153], [549, 160], [542, 166],
      [533, 167], [525, 164], [518, 156], [514, 147], [512, 137],
      [514, 129], [519, 123], [527, 117],
    ])],
    bleed: .002,
    paintPriority: 2,
  },
  // Use the full zone painting through the Scarab Wall trail.
  silithus: {
    artBounds: normalizeBounds([356, 493, 523, 614]),
    coverage: [normalizeRing([
      [405, 500], [420, 501], [438, 500], [454, 498], [473, 500],
      [482, 505], [491, 514], [488, 525], [481, 534], [477, 546],
      [477, 557], [474, 568], [468, 580], [469, 592], [460, 601],
      [447, 602], [431, 603], [418, 610], [402, 610], [393, 604],
      [387, 595], [387, 583], [387, 569], [384, 554], [387, 541],
      [392, 530], [394, 518], [400, 511],
    ])],
    bleed: .007,
    paintPriority: 1,
  },
  'ungoro-crater': {
    artBounds: normalizeBounds([445, 490, 554, 603]),
    coverage: [normalizeRing([
      [477, 506], [491, 499], [504, 499], [519, 506], [527, 512],
      [532, 524], [533, 534], [529, 545], [524, 560], [522, 573],
      [515, 585], [503, 592], [492, 595], [479, 592], [469, 586],
      [462, 576], [459, 562], [459, 546], [462, 531], [468, 517],
    ])],
    bleed: .005,
    paintPriority: 2,
  },
  'mount-hyjal': {
    artBounds: normalizeBounds([485, 175, 583, 264]),
    coverage: [normalizeRing([
      [517, 185], [530, 181], [545, 182], [554, 184], [564, 187],
      [571, 193], [576, 202], [578, 209], [573, 222], [569, 235],
      [565, 244], [558, 252], [547, 259], [536, 262], [526, 261],
      [518, 258], [511, 248], [506, 234], [500, 228], [497, 219],
      [494, 207], [498, 198], [507, 190],
    ])],
    bleed: .006,
  },
  // Give the Darkshore road and the Azshara river crossing to the original paintings.
  ashenvale: {
    artBounds: normalizeBounds([417.834, 220.44, 576.15, 325.984]),
    coverage: [normalizeRing([
      [435, 242], [450, 237], [461, 234], [468, 229], [477, 235],
      [483, 243], [495, 244], [510, 253], [514, 248], [521, 258],
      [534, 261], [546, 259], [558, 251], [566, 241], [570, 241],
      [566, 257], [568, 265], [570, 272], [568, 281], [565, 289],
      [558, 292], [544, 302], [534, 301], [521, 309], [511, 306],
      [496, 301], [486, 298], [475, 302], [465, 298], [452, 290],
      [446, 278], [443, 268], [437, 262], [434, 252],
    ])],
    bleed: .007,
  },
  // Match the Southfury crossing and keep one Orgrimmar banner.
  durotar: {
    artBounds: normalizeBounds([518.134, 296.94, 662.102, 392.925]),
    reflectArtwork: false,
  },
  // Use the dedicated valley illustration where Feralas would cover it.
  shendralas: {
    artBounds: normalizeBounds([409.557, 402, 465.379, 442]),
    coverage: [normalizeRing([
      [420, 414], [424, 411], [429, 410], [437, 412], [442, 415],
      [450, 415], [455, 420], [458, 426], [456, 433], [449, 439],
      [440, 441], [432, 439], [424, 438], [418, 433], [418, 424],
    ])],
    bleed: .002,
    paintPriority: 2,
  },
  desolace: {
    artBounds: [.346, .500, .472, .630],
    bleed: .008,
  },
  feralas: {
    artBounds: [.315, .610, .505, .807],
    bleed: .008,
  },
  'thousand-needles': {
    artBounds: [.471, .662, .608, .800],
    bleed: .007,
  },
  'dustwallow-marsh': {
    artBounds: [.49026, .60462, .63293, .74728],
    bleed: .008,
    // Each envelope is [center x, center y, horizontal radius, vertical
    // radius] in normalized continent artwork coordinates.
    offshore: [
      [.589, .684, .021, .025], // Theramore and its harbor
      [.599, .630, .013, .021], // Alcaz Island
    ],
  },
};

export const theramoreMap = {
  zone: 'dustwallow-marsh',
  settlement: [.675, .512],
  dock: [.717, .567],
  artwork: 'https://forever.azerpug.com/zones/1445/dustwallow-marsh',
  settlementSource: 'https://azerothtools.com/forever/maps/dustwallow-marsh',
  dockSource: 'https://wowbocho.com/forever/travel/',
};
