import { catalogForExpansion, editions } from '../src/editions.js';
import { regionChart } from '../src/map-projection.js';
import { projectSphere } from '../src/sphere.js';
import { calibrateCascRegionRect } from '../src/terrain-3d.js';

const kmPerYard = 0.0009144;

// East–west and north–south spans of the terrain frames used by the Retail atlas.
const mapSpans = [
  ['eastern-kingdoms', 'Eastern Kingdoms', 'Retail', '/midnight/eastern-kingdoms/', 22400, 29333.33],
  ['kalimdor', 'Kalimdor', 'Retail', '/midnight/kalimdor/', 16533.33, 25066.67],
  ['outland', 'Outland', 'The Burning Crusade', '/burning-crusade/outland/', 14400, 11733.34],
  ['northrend', 'Northrend', 'Wrath of the Lich King', '/wrath-of-the-lich-king/northrend/', 20800, 15466.67],
  ['pandaria', 'Pandaria', 'Mists of Pandaria', '/mists-of-pandaria/pandaria/', 16000, 12800],
  ['draenor', 'Draenor', 'Warlords of Draenor', '/warlords-of-draenor/draenor/', 19733.33, 17600],
  ['broken-isles', 'Broken Isles', 'Legion', '/legion/broken-isles/', 14400, 14400],
  ['kul-tiras', 'Kul Tiras', 'Battle for Azeroth', '/battle-for-azeroth/kul-tiras/', 12800, 13333.33],
  ['zandalar', 'Zandalar', 'Battle for Azeroth', '/battle-for-azeroth/zandalar/', 25600, 24000],
  ['bastion', 'Bastion', 'Shadowlands', '/shadowlands/shadowlands/bastion/', 6933.33, 5333.34],
  ['dragon-isles', 'Dragon Isles', 'Dragonflight', '/dragonflight/dragon-isles/', 22933.33, 20266.67],
  ['khaz-algar', 'Khaz Algar', 'The War Within', '/the-war-within/khaz-algar/', 9600, 8533.33],
  ['quelthalas', 'Quel’Thalas', 'Midnight', '/midnight/quelthalas/', 6933.33, 9066.67],
];

const flatView = { yaw: 0, pitch: 0 };
const calibrationRegions = new Set(['eastern-kingdoms', 'kalimdor', 'northrend', 'pandaria', 'broken-isles', 'dragon-isles']);

function globeAngle(a, b) {
  const first = projectSphere(...a, flatView);
  const second = projectSphere(...b, flatView);
  return Math.acos(Math.max(-1, Math.min(1, first.reduce((dot, value, i) => dot + value * second[i], 0))));
}

const retail = catalogForExpansion(editions.retail, 'midnight');
const fittedDiameters = mapSpans.filter(([id]) => calibrationRegions.has(id)).flatMap(([id, , , , width, height]) => {
  const region = retail.regions.find(entry => entry.id === id);
  const [x, y, w, h] = calibrateCascRegionRect(id, regionChart(region));
  const eastWest = globeAngle([x, y + h / 2], [x + w, y + h / 2]);
  const northSouth = globeAngle([x + w / 2, y], [x + w / 2, y + h]);
  return [2 * width * kmPerYard / eastWest, 2 * height * kmPerYard / northSouth];
});
const globeDiameter = `${Math.floor(Math.min(...fittedDiameters))}–${Math.ceil(Math.max(...fittedDiameters))} km`;

const km = yards => Math.round(yards * kmPerYard * 2) / 2;
const worldSizeRows = mapSpans.map(([, name, edition, href, width, height]) => ({
  label: name,
  href,
  cells: [edition, `${km(width)} × ${km(height)} km`],
}));

export const worldSizeAnswer = `In the playable Retail maps, the Eastern Kingdoms cover a terrain frame about 20.5 × 27 km, Kalimdor about 15 × 23 km, and Outland about 13 × 10.5 km. Fitting those game units to the atlas’s Azeroth globe gives a modelled diameter of ${globeDiameter}, depending on which Azeroth continent you measure. Azeroth has no established lore diameter.`;

export const worldSizeDetails = {
  heading: 'Compare continent and expansion map sizes',
  intro: 'These are straight east–west and north–south spans of the Retail terrain frames, rounded to the nearest half kilometre. Frames can include water, inaccessible terrain and widely spaced tiles. A listed zone such as Bastion or Quel’Thalas represents that zone.',
  table: {
    caption: 'Terrain frames measured in the game’s distance units',
    columns: ['Map', 'Expansion', 'Width × height'],
    rows: worldSizeRows,
  },
  notes: [
    `For the globe estimate, each axis of six Azeroth map frames was projected onto the atlas sphere. Dividing its in-game distance by the central angle gives a fitted radius. The resulting diameters range from ${globeDiameter} because the regions sit at different scales on the globe. Outland and Draenor have their own maps. For comparison, Earth is about 12,742 km across.`,
    'The published lore maps establish where places are and how the world changed. They do not provide an established planetary diameter or continent scale for this comparison.',
  ],
};
