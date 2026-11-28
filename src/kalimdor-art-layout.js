// Normalized frames of the zone paintings on the 1002 × 668 Kalimdor plate.
// Keep these separate from gameplay bounds: the ink boundaries and the
// detailed illustration don't cover identical areas.
export const kalimdorArtLayouts = {
  ashenvale: {
    artBounds: [.417, .330, .575, .488],
    bleed: .008,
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
