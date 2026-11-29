const clientMap = id => `https://wow.zamimg.com/images/wow/maps/enus/original/${id}.jpg`;

// A clockwise circuit through the South Seas. Each chart has its own lanes
// around Timeless Isle, Pandaria’s skerries, and the Isle of Dorn.
const wanderingRoutes = {
  lore: [
    [.619, 1.084], [.648, 1.151], [.638, 1.243], [.551, 1.299], [.420, 1.305],
    [.305, 1.258], [.222, 1.171], [.225, 1.064], [.244, .963], [.270, .934],
    [.304, .936], [.345, .948], [.409, .926], [.477, .932], [.550, .942], [.603, 1.010],
  ],
  cartographic: [
    [.813, 1.138], [.845, 1.220], [.808, 1.311], [.665, 1.397], [.458, 1.426],
    [.261, 1.366], [.160, 1.274], [.139, 1.120], [.141, .995], [.148, .903],
    [.198, .800], [.290, .794], [.430, .789], [.538, .816], [.591, .884],
    [.674, .933], [.752, .989],
  ],
};

const wanderingCircuitMs = 240_000;

function chartCircuit(waypoints) {
  const count = waypoints.length;
  const points = waypoints.flatMap((from, index) => {
    const previous = waypoints.at(index - 1);
    const to = waypoints[(index + 1) % count];
    const next = waypoints[(index + 2) % count];
    return Array.from({ length: 20 }, (_, sample) => {
      const t = sample / 20;
      const square = t * t;
      const cube = square * t;
      return from.map((value, axis) => (2 * cube - 3 * square + 1) * value +
        (cube - 2 * square + t) * (to[axis] - previous[axis]) / 2 +
        (-2 * cube + 3 * square) * to[axis] + (cube - square) * (next[axis] - value) / 2);
    });
  });
  points.push(points[0]);
  let distance = 0;
  const distances = points.map(([x, y], index) => {
    if (index) {
      const [previousX, previousY] = points[index - 1];
      distance += Math.hypot(x - previousX, y - previousY);
    }
    return distance;
  });
  return { points, distances, length: distance };
}

const wanderingCircuits = Object.fromEntries(Object.entries(wanderingRoutes)
  .map(([layout, waypoints]) => [layout, chartCircuit(waypoints)]));

export function wanderingIsleAnchor(layout, elapsedMs = 0) {
  const { points, distances, length } = wanderingCircuits[layout] || wanderingCircuits.lore;
  const progress = Math.max(0, elapsedMs) % wanderingCircuitMs / wanderingCircuitMs * length;
  const upper = distances.findIndex(distance => distance > progress);
  if (upper < 1) return points[0];
  const lower = upper - 1;
  const portion = (progress - distances[lower]) / (distances[upper] - distances[lower]);
  return points[lower].map((value, axis) => value + (points[upper][axis] - value) * portion);
}

export const wanderingIsle = {
  id: 'the-wandering-isle',
  name: 'The Wandering Isle',
  subtitle: 'Shen-zin Su · South Seas',
  description: 'Shen-zin Su carries the Wandering Isle across Azeroth’s oceans. Follow the turtle on a circuit around Pandaria and its outlying islands.',
  anchor: wanderingRoutes.lore[0],
  cartographicAnchor: wanderingRoutes.cartographic[0],
  loreSurfaceScale: .7,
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
  description: 'Estimated location northwest of the Lost Isles. The Darkmoon Faire’s portals open in Elwynn Forest and Mulgore.',
  anchor: [.244, .482],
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
