const clientMap = id => `https://wow.zamimg.com/images/wow/maps/enus/original/${id}.jpg`;

export const wanderingIsle = {
  id: 'the-wandering-isle',
  name: 'The Wandering Isle',
  subtitle: 'Shen-zin Su · South Seas',
  description: 'Shen-zin Su carries the Wandering Isle across Azeroth’s oceans. The atlas shows the turtle on a passage between Pandaria and the Eastern Kingdoms.',
  anchor: [.705, .859],
  cartographicAnchor: [.665, .839],
  chartSize: [1009, 673],
  image: new URL('./wandering-isle.webp', import.meta.url).href,
  art: clientMap(5736),
  source: 'https://worldofwarcraft.blizzard.com/en-gb/news/24216885/journey-through-the-wandering-isle-and-take-on-the-way-of-the-monk',
  shore: [[.035,.555],[.078,.50],[.124,.49],[.163,.228],[.224,.178],[.196,.089],[.217,.063],[.28,.139],
    [.362,.078],[.518,.075],[.658,.09],[.742,.155],[.793,.101],[.852,.111],[.822,.184],[.872,.269],
    [.871,.498],[.834,.704],[.873,.898],[.831,.954],[.761,.851],[.658,.934],[.464,.955],[.348,.931],
    [.267,.86],[.204,.94],[.162,.924],[.213,.802],[.143,.749],[.099,.599],[.055,.589]],
};

export const darkmoonIsland = {
  id: 'darkmoon-island',
  name: 'Darkmoon Island',
  subtitle: 'Darkmoon Faire · Estimated location',
  description: 'Estimated location west of the Maelstrom. The Darkmoon Faire’s portals open in Elwynn Forest and Mulgore.',
  anchor: [.325, .475],
  approximate: true,
  chartSize: [1000, 667],
  image: new URL('./darkmoon-island.webp', import.meta.url).href,
  art: clientMap(5861),
  source: 'https://worldofwarcraft.blizzard.com/en-gb/news/10030420',
  shore: [[.339,.227],[.349,.189],[.415,.185],[.428,.112],[.474,.096],[.535,.103],[.574,.156],[.603,.243],
    [.656,.391],[.702,.426],[.750,.531],[.785,.648],[.782,.749],[.756,.838],[.718,.884],[.683,.840],
    [.661,.801],[.615,.813],[.598,.885],[.550,.907],[.410,.900],[.355,.833],[.304,.800],[.289,.662],
    [.277,.475],[.254,.338],[.277,.283]],
};

export const telAbim = {
  id: 'tel-abim',
  name: 'Tel’Abim',
  subtitle: 'South Seas · Estimated location',
  description: 'The South Seas island is known as the source of Tel’Abim bananas. Its atlas position is approximate.',
  anchor: [.133, .832],
  cartographicAnchor: [.139, .787],
  source: 'https://warcraft.wiki.gg/wiki/Tel%27Abim',
};

export const azerothSeaNames = [
  { name: 'THE FROZEN SEA', anchor: [.204,.145], cartographicAnchor: [.244,.088], width: 110 },
  { name: 'THE NORTH SEA', anchor: [.901,.099], cartographicAnchor: [1.09,.103], width: 108 },
  { name: 'THE SOUTH SEAS', anchor: [.564,1.355], width: 124 },
];

export function registerAzerothIsland(spot) {
  const { anchor } = spot;
  const [u, v] = anchor || [.5, .5];
  return { ...spot, world: 'azeroth', seaIsland: true, projection: 'plane', standaloneChart: true,
    bounds: [u - .024, v - .025, u + .024, v + .025] };
}
