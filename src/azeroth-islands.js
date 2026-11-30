const clientMap = id => `https://wow.zamimg.com/images/wow/maps/enus/original/${id}.jpg`;

// A clockwise circuit through the South Seas. Each chart has its own lanes
// around Timeless Isle, Pandaria’s skerries, and the Isle of Dorn.
const wanderingRoutes = {
  lore: [
    [.619, 1.084], [.648, 1.151], [.638, 1.243], [.551, 1.299], [.420, 1.305],
    [.305, 1.258], [.222, 1.171], [.225, 1.064], [.244, .963], [.270, .934],
    [.304, .936], [.345, .941], [.409, .926], [.477, .932], [.550, .942], [.603, 1.010],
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

export function wanderingIsleRoute(layout) {
  return (wanderingCircuits[layout] || wanderingCircuits.lore).points;
}

export function wanderingIslePose(layout, elapsedMs) {
  const before = wanderingIsleAnchor(layout, elapsedMs + wanderingCircuitMs - 135);
  const after = wanderingIsleAnchor(layout, elapsedMs + 135);
  return { anchor: wanderingIsleAnchor(layout, elapsedMs), heading: [after[0] - before[0], after[1] - before[1]] };
}

const turtleRing = points => points.map(([x, y]) => [x / 1009, y / 673]);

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
  shore: turtleRing([[122,337],[128,292],[132,256],[141,230],[151,208],[169,194],[183,174],[212,152],[230,141],
    [258,125],[278,115],[294,98],[318,91],[345,75],[375,68],[399,68],[417,67],[435,54],[456,62],[476,60],
    [503,75],[521,66],[549,69],[570,65],[600,61],[615,61],[633,66],[658,77],[675,89],[693,95],[715,104],
    [741,113],[759,130],[787,139],[807,157],[815,179],[828,200],[841,216],[845,242],[857,266],[862,291],
    [873,311],[876,331],[877,351],[869,371],[874,390],[858,418],[861,437],[849,464],[839,481],[826,498],
    [819,520],[800,542],[779,553],[754,565],[727,583],[707,593],[681,605],[657,624],[636,634],[612,636],
    [581,629],[554,625],[526,637],[504,635],[479,628],[454,626],[426,639],[401,629],[378,617],[355,622],
    [340,614],[317,597],[294,590],[273,577],[249,566],[228,552],[204,534],[194,518],[184,498],[175,479],
    [164,465],[149,445],[139,427],[132,406],[124,393],[119,368]]),
  islets: [
    turtleRing([[42,356],[54,344],[75,335],[96,330],[114,334],[119,348],[117,368],[110,389],[95,400],[73,396],[54,386],[44,373]]),
    turtleRing([[199,115],[192,94],[197,75],[210,59],[225,43],[235,45],[246,61],[257,75],[267,98],[270,109],[252,119],[229,125],[213,133],[205,132]]),
    turtleRing([[739,103],[747,80],[762,70],[780,64],[796,58],[810,52],[828,51],[840,57],[844,70],[835,83],[830,99],[817,111],[805,122],[782,131],[764,127],[750,118]]),
    turtleRing([[188,558],[197,547],[214,542],[226,550],[231,568],[245,579],[252,591],[241,606],[224,603],[212,612],[193,621],[181,617],[175,604],[165,594],[171,575]]),
    turtleRing([[754,568],[770,560],[789,558],[806,559],[819,568],[824,582],[832,593],[841,605],[836,619],[823,630],[809,637],[790,634],[776,623],[756,615],[745,597],[743,582]]),
  ],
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
  { name: 'The Frozen Sea', anchors: [[.225,.035], [.315,-.115], [.250,-.045]],
    cartographic: [[.225,.060], [.328,-.040], [.235,-.040]], historical: [[.270,.055], [.350,-.065], [.266,-.042]] },
  { name: 'The North Sea', anchors: [[.895,.028]], cartographic: [[1.090,.038]], historical: [[.807,-.028]] },
  { name: 'The South Seas', anchors: [[.409,.954]], cartographic: [[.293,.929]], historical: [[.503,.953]] },
];

export function registerAzerothIsland(spot) {
  const { anchor } = spot;
  const [u, v] = anchor || [.5, .5];
  return { ...spot, world: 'azeroth', seaIsland: true, projection: 'plane', standaloneChart: true,
    bounds: [u - .024, v - .025, u + .024, v + .025] };
}
