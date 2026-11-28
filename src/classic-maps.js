// Classic Era client 1.15.9.70576. The UI assignments are artwork extents,
// not gameplay borders. Images are publicly displayed in Guild Order's Era atlas.
// https://wago.tools/db2/UiMapAssignment/csv?build=1.15.9.70576
const imageBase = 'https://cdn.guildorder.com/static/game-data/wow_classic_era/maps/';
const viewerBase = 'https://guildorder.com/games/wow_classic/maps/era';

export const classicWorldImage = imageBase + '947.webp';
export const classicWorldSource = viewerBase + '/azeroth-947';

export const classicRegions = [
  { id: 'kalimdor', name: 'Kalimdor', subtitle: 'Western Azeroth', art: viewerBase + '/kalimdor-1414',
    image: imageBase + '1414.webp', anchor: [.225, .50], bounds: [.0399, .0855, .4083, .9234] },
  { id: 'eastern-kingdoms', name: 'Eastern Kingdoms', subtitle: 'Eastern Azeroth', art: viewerBase + '/eastern-kingdoms-1415',
    image: imageBase + '1415.webp', anchor: [.724, .484], bounds: [.5505, .0994, .8966, .8691] },
];

const kalimdor = 'kalimdor';
const kingdoms = 'eastern-kingdoms';

function place(mapID, id, name, region, image, bounds, kind, viewerSlug = id) {
  const [left, top, right, bottom] = bounds;
  return {
    id, name, region, bounds, kind,
    anchor: [(left + right) / 2, (top + bottom) / 2],
    art: `${viewerBase}/${viewerSlug}-${mapID}`,
    image: imageBase + image,
  };
}
export const classicZones = [
  place(1411, "durotar", "Durotar", kalimdor, "1411-explored.webp", [0.5171, 0.44803, 0.66078, 0.59171]),
  place(1412, "mulgore", "Mulgore", kalimdor, "1412-explored.webp", [0.40812, 0.53286, 0.54773, 0.67247]),
  place(1413, "the-barrens", "The Barrens", kalimdor, "1413-explored.webp", [0.39249, 0.45601, 0.66786, 0.7314]),
  place(1416, "alterac-mountains", "Alterac Mountains", kingdoms, "1416-explored.webp", [0.43229, 0.25426, 0.51184, 0.3338]),
  place(1417, "arathi-highlands", "Arathi Highlands", kingdoms, "1417-explored.webp", [0.47917, 0.32386, 0.58144, 0.42613]),
  place(1418, "badlands", "Badlands", kingdoms, "1418-explored.webp", [0.51361, 0.56916, 0.58428, 0.63982]),
  place(1419, "blasted-lands", "Blasted Lands", kingdoms, "1419-explored.webp", [0.48982, 0.76847, 0.58499, 0.86364]),
  place(1420, "tirisfal-glades", "Tirisfal Glades", kingdoms, "1420-explored.webp", [0.36837, 0.15465, 0.49675, 0.28302]),
  place(1421, "silverpine-forest", "Silverpine Forest", kingdoms, "1421-explored.webp", [0.35654, 0.24716, 0.47585, 0.36648]),
  place(1422, "western-plaguelands", "Western Plaguelands", kingdoms, "1422-explored.webp", [0.44271, 0.17471, 0.56487, 0.29687]),
  place(1423, "eastern-plaguelands", "Eastern Plaguelands", kingdoms, "1423-explored.webp", [0.51663, 0.15625, 0.6266, 0.26624]),
  place(1424, "hillsbrad-foothills", "Hillsbrad Foothills", kingdoms, "1424-explored.webp", [0.42424, 0.30113, 0.51515, 0.39204]),
  place(1425, "the-hinterlands", "The Hinterlands", kingdoms, "1425-explored.webp", [0.49929, 0.25568, 0.60867, 0.36506]),
  place(1426, "dun-morogh", "Dun Morogh", kingdoms, "1426-explored.webp", [0.40335, 0.4834, 0.54327, 0.62331]),
  place(1427, "searing-gorge", "Searing Gorge", kingdoms, "1427-explored.webp", [0.46372, 0.57812, 0.52711, 0.64151]),
  place(1428, "burning-steppes", "Burning Steppes", kingdoms, "1428-explored.webp", [0.46212, 0.61781, 0.54534, 0.70099]),
  place(1429, "elwynn-forest", "Elwynn Forest", kingdoms, "1429-explored.webp", [0.41093, 0.65652, 0.50953, 0.75515]),
  place(1430, "deadwind-pass", "Deadwind Pass", kingdoms, "1430-explored.webp", [0.47822, 0.73864, 0.54924, 0.80966]),
  place(1431, "duskwood", "Duskwood", kingdoms, "1431-explored.webp", [0.43087, 0.73224, 0.50758, 0.80895]),
  place(1432, "loch-modan", "Loch Modan", kingdoms, "1432-explored.webp", [0.51119, 0.50941, 0.58955, 0.5878]),
  place(1433, "redridge-mountains", "Redridge Mountains", kingdoms, "1433-explored.webp", [0.49917, 0.68359, 0.56084, 0.74529]),
  place(1434, "stranglethorn-vale", "Stranglethorn Vale", kingdoms, "1434-explored.webp", [0.39145, 0.79412, 0.57274, 0.97541]),
  place(1435, "swamp-of-sorrows", "Swamp of Sorrows", kingdoms, "1435-explored.webp", [0.5177, 0.72816, 0.58286, 0.79332]),
  place(1436, "westfall", "Westfall", kingdoms, "1436-explored.webp", [0.36885, 0.71875, 0.46828, 0.81818]),
  place(1437, "wetlands", "Wetlands", kingdoms, "1437-explored.webp", [0.46561, 0.40971, 0.5831, 0.52716]),
  place(1438, "teldrassil", "Teldrassil", kalimdor, "1438-explored.webp", [0.36011, 0.03948, 0.49847, 0.17782]),
  place(1439, "darkshore", "Darkshore", kalimdor, "1439-explored.webp", [0.38383, 0.18206, 0.56182, 0.36005]),
  place(1440, "ashenvale", "Ashenvale", kalimdor, "1440-explored.webp", [0.41757, 0.33126, 0.57428, 0.48794]),
  place(1441, "thousand-needles", "Thousand Needles", kalimdor, "1441-explored.webp", [0.47554, 0.68342, 0.59511, 0.80299]),
  place(1442, "stonetalon-mountains", "Stonetalon Mountains", kalimdor, "1442-explored.webp", [0.37557, 0.40285, 0.50827, 0.53558]),
  place(1443, "desolace", "Desolace", kalimdor, "1443-explored.webp", [0.34873, 0.50331, 0.4709, 0.62551]),
  place(1444, "feralas", "Feralas", kalimdor, "1444-explored.webp", [0.3159, 0.61821, 0.50476, 0.80707]),
  place(1445, "dustwallow-marsh", "Dustwallow Marsh", kalimdor, "1445-explored.webp", [0.49026, 0.60462, 0.63293, 0.74728]),
  place(1446, "tanaris", "Tanaris", kalimdor, "1446-explored.webp", [0.46971, 0.76121, 0.65721, 0.94871]),
  place(1447, "azshara", "Azshara", kalimdor, "1447-explored.webp", [0.55282, 0.30401, 0.69062, 0.44183]),
  place(1448, "felwood", "Felwood", kalimdor, "1448-explored.webp", [0.41916, 0.23098, 0.57541, 0.38723]),
  place(1449, "ungoro-crater", "Un'Goro Crater", kalimdor, "1449-explored.webp", [0.44928, 0.76495, 0.54982, 0.86549], undefined, "un-goro-crater"),
  place(1450, "moonglade", "Moonglade", kalimdor, "1450-explored.webp", [0.5013, 0.17561, 0.56403, 0.23836]),
  place(1451, "silithus", "Silithus", kalimdor, "1451-explored.webp", [0.39481, 0.76461, 0.48947, 0.85929]),
  place(1452, "winterspring", "Winterspring", kalimdor, "1452-explored.webp", [0.47237, 0.17391, 0.66531, 0.36685]),
  place(1453, "stormwind-city", "Stormwind City", kingdoms, "1453.webp", [0.41531, 0.67097, 0.4535, 0.70917], "capital"),
  place(1454, "orgrimmar", "Orgrimmar", kalimdor, "1454.webp", [0.56379, 0.42905, 0.6019, 0.46718], "capital"),
  place(1455, "ironforge", "Ironforge", kingdoms, "1455.webp", [0.47482, 0.51289, 0.49728, 0.53538], "capital"),
  place(1456, "thunder-bluff", "Thunder Bluff", kalimdor, "1456.webp", [0.44973, 0.55638, 0.47809, 0.58475], "capital"),
  place(1457, "darnassus", "Darnassus", kalimdor, "1457.webp", [0.38392, 0.10441, 0.41268, 0.13318], "capital"),
  place(1458, "undercity", "Undercity", kingdoms, "1458.webp", [0.42974, 0.23815, 0.457, 0.26543], "capital"),
];
