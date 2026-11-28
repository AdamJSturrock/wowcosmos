const artwork = id => `https://wow.zamimg.com/images/wow/maps/enus/original/${id}.jpg`;

export const maelstromRegion = {
  id: 'the-maelstrom',
  name: 'The Maelstrom',
  world: 'azeroth',
  subtitle: 'Rift to Deepholm',
  bounds: [.302, .337, .498, .611],
  anchor: [.4, .474],
  art: 'https://www.wowhead.com/zone=5416/the-maelstrom',
  image: artwork(5416),
};

export const deepholm = {
  id: 'deepholm',
  name: 'Deepholm',
  region: maelstromRegion.id,
  anchor: [.5, .52],
  bounds: [.0, .0, 1, 1],
  art: 'https://www.wowhead.com/zone=5042/deepholm',
  image: artwork(5042),
};

// The client links these Goblin starting charts from the Maelstrom's insets.
// Their rectangles index navigation, as the islands are phased starting areas.
// https://wago.tools/db2/UiMapLink?build=12.1.5.70448
export const goblinStartingZones = [
  ['kezan', 'Kezan', 4737, [.1855, .5689, .5448, .9281]],
  ['the-lost-isles', 'The Lost Isles', 4720, [.0249, .3982, .2744, .6477]],
].map(([id, name, asset, bounds]) => ({
  id, name, bounds, kind: 'portal', region: maelstromRegion.id, standaloneChart: true,
  anchor: [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2],
  art: artwork(asset), image: artwork(asset),
}));
