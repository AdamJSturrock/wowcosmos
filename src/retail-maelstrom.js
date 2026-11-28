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
