import { moveTolBarad } from './retail-tol-barad-coasts.js';
import { retailEasternKingdomsImage } from './midnight-surface.js';
import { postCataclysmZoneArt } from './era-maps.js';

import { isleOfDornSurface } from './retail-dorn-surface.js';
import { nativeCoastRings } from './retail-native-coasts.js';
import { brokenIslesZoneLayout } from './retail-broken-isles-zones.js';

// Retail world coordinates are registered to the supplied The War Within chart.
export const retailWorldImage = new URL('./retail-world.webp', import.meta.url).href;
export const retailWorldSource = 'https://media.mmo-champion.com/images/news/2026/june/947_azeroth_old.jpg';

const mapHub = 'https://gearhunter.net';
const mapHubSource = mapHub + '/api/maphub-explorer.php';
const zoneArt = mapHub + '/assets/maps/zones/';
const wowheadMap = id => `https://wow.zamimg.com/images/wow/maps/enus/original/${id}.jpg`;
const adventureMap = file => new URL(`./${file}`, import.meta.url).href;
const wikiAdventureArt = file => `https://warcraft.wiki.gg/wiki/File:${file}`;

const adventureMapSources = {
  kalimdor: wikiAdventureArt('AdventureMap-KalimdorDetail.jpg'),
  'eastern-kingdoms': wikiAdventureArt('AdventureMap-EasternKingdomsDetail.jpg'),
  northrend: wikiAdventureArt('AdventureMap-NorthrendDetail.jpg'),
  pandaria: wikiAdventureArt('AdventureMap-PandariaDetail.jpg'),
  'broken-isles': wikiAdventureArt('AdventureMap-BrokenIslesDetail.jpg'),
  'kul-tiras': wikiAdventureArt('AdventureMap-KulTirasDetail.jpg'),
  zandalar: wikiAdventureArt('AdventureMap-ZandalarDetail.jpg'),
  outland: wikiAdventureArt('AdventureMap-OutlandDetail.jpg'),
  draenor: wikiAdventureArt('AdventureMap-DraenorDetail.jpg'),
  argus: wikiAdventureArt('AdventureMap-ArgusDetail.jpg'),
};

const regions = [
  ["kalimdor", "Kalimdor", "Western Azeroth", [.181, .56], [.050, .302, .292, .813], adventureMap('adventure-kalimdor.webp')],
  ["eastern-kingdoms", "Eastern Kingdoms", "Eastern Azeroth", [.881, .57], [.797, .302, .960, .788], retailEasternKingdomsImage],
  ["northrend", "Northrend", "The frozen north", [.499, .15], [.374, .030, .616, .285], adventureMap('adventure-northrend.webp')],
  ["pandaria", "Pandaria", "The southern continent", [.481, .819], [.381, .676, .585, .944], adventureMap('adventure-pandaria.webp')],
  ["broken-isles", "Broken Isles", "East of the Maelstrom", [.587, .415], [.518, .297, .654, .527], adventureMap('adventure-broken-isles.webp')],
  ["kul-tiras", "Kul Tiras", "The Great Sea", [.715, .484], [.646, .387, .773, .576], adventureMap('adventure-kul-tiras.webp')],
  ["zandalar", "Zandalar", "The South Seas", [.543, .628], [.488, .539, .594, .717], adventureMap('adventure-zandalar.webp')],
  ["dragon-isles", "Dragon Isles", "Northeastern Azeroth", [.765, .226], [.670, .080, .837, .328], -13],
  ["khaz-algar", "Khaz Algar", "Southwest of Pandaria", [.301, .847], [.181, .760, .374, .930], -14],
  ["quelthalas", "Quel'Thalas", "Northern Eastern Kingdoms · Midnight", [.909, .343], [.862, .303, .943, .467], -15],
  ["outland", "Outland", "The shattered remains of Draenor", [.50, .50], [.08, .10, .92, .90], adventureMap('adventure-outland.webp')],
  ["draenor", "Draenor", "An alternate timeline", [.50, .50], [.08, .10, .92, .90], adventureMap('adventure-draenor.webp')],
  ["argus", "Argus", "Homeworld of the eredar", [.50, .50], [.08, .10, .92, .90], adventureMap('adventure-argus.webp')],
  ["mardum", "Mardum", "The Shattered Abyss · Twisting Nether", [.50, .50], [.08, .08, .94, .96], 7705],
  ["niskara", "Niskara", "Legion prison world · Twisting Nether", [.50, .50], [.08, .08, .86, .98],
    new URL('./niskara-map.webp', import.meta.url).href],
];

const offworld = new Set(['outland', 'draenor', 'argus', 'mardum', 'niskara']);

export const retailRegions = regions.map(([id, name, subtitle, anchor, bounds, asset]) => {
  const image = typeof asset === 'number' ? wowheadMap(asset) : asset;
  const art = adventureMapSources[id] || (id === 'niskara' ? 'https://www.wowhead.com/quest=43394/crossing-legion-lines' : image);
  return { id, name, subtitle, anchor, bounds, image, art, world: offworld.has(id) ? id : 'azeroth',
    surface: id === 'khaz-algar' ? isleOfDornSurface : undefined,
    ...(id === 'eastern-kingdoms' ? { midnightNorth: true } : {}),
    ...(['outland', 'mardum', 'niskara'].includes(id) ? { projection: 'plane' } : {}),
    ...(id === 'niskara' ? { description: 'The Burning Legion held prisoners on this world in the Twisting Nether.' } : {}) };
});

// Zone art uses AreaTable IDs. Positioned regions are registered with
// UiMapAssignment and UiMapLink from the Retail 12.1.5.70448 client.
// https://wago.tools/db2/UiMapAssignment?build=12.1.5.70448
// https://wago.tools/db2/UiMapLink?build=12.1.5.70448
const zoneGroups = {
  "kalimdor": [
    ["Durotar", 14, [.5171, .428, .6608, .5717]],
    ["Mulgore", 215, [.4039, .5086, .552, .6567]],
    ["Northern Barrens", 17, [.4583, .4279, .6144, .5841]],
    ["Southern Barrens", 4709, [.4269, .4934, .6283, .6948]],
    ["Ashenvale", 331, [.4176, .3113, .5743, .4679]],
    ["Azshara", 16, [.5554, .2824, .7053, .4323]],
    ["Darkshore", 148, [.3818, .1666, .5575, .3423]],
    ["Desolace", 405, [.3487, .4833, .4709, .6055]],
    ["Dustwallow Marsh", 15, [.4903, .5846, .6329, .7273]],
    ["Felwood", 361, [.4149, .2067, .5797, .3715]],
    ["Feralas", 357, [.3159, .5982, .5048, .7871]],
    ["Moonglade", 493, [.5013, .1556, .564, .2184]],
    ["Mount Hyjal", 616, [.489, .2492, .6044, .3646]],
    ["Stonetalon Mountains", 406, [.3577, .363, .5181, .5233]],
    ["Silithus", 1377, [.3827, .7411, .493, .8514]],
    ["Tanaris", 440, [.4655, .737, .6615, .933]],
    ["Teldrassil", 141, [.3487, .0188, .5083, .1785]],
    ["Thousand Needles", 400, [.4755, .6634, .5951, .783]],
    ["Un'Goro Crater", 490, [.4493, .7449, .5498, .8455]],
    ["Uldum", 5034, [.3974, .829, .5657, .9973]],
    ["Winterspring", 618, [.4907, .1433, .6578, .3104]],
    ["Azuremyst Isle", 3524, [.2708, .2114, .3815, .322]],
    ["Bloodmyst Isle", 3525, [.2593, .1284, .3479, .2171]],
    ["Orgrimmar", 1637, [.5591, .4004, .6063, .4476], "capital"],
    ["Thunder Bluff", 1638, [.4497, .5364, .4781, .5647], "capital"],
    ["Darnassus", 1657, [.3772, .0752, .419, .1171], "capital"],
    ["The Exodar", 3557, [.2862, .2446, .3149, .2734], "capital"],
  ],
  "eastern-kingdoms": [
    ["Arathi Highlands", 45, [.4824, .4511, .5659, .5347]],
    ["Badlands", 3, [.501, .657, .5748, .7308]],
    ["Blasted Lands", 4, [.484, .8275, .572, .9155]],
    ["Burning Steppes", 46, [.4665, .6978, .5422, .7735]],
    ["Deadwind Pass", 41, [.4753, .8017, .5354, .8617]],
    ["Dun Morogh", 1, [.4039, .5881, .5216, .7058]],
    ["Duskwood", 10, [.4353, .7963, .5001, .8611]],
    ["Eastern Plaguelands", 139, [.5103, .3125, .6071, .4094]],
    ["Elwynn Forest", 12, [.4184, .7322, .5018, .8156]],
    ["Hillsbrad Foothills", 267, [.4108, .3926, .5277, .5095]],
    ["The Hinterlands", 47, [.4931, .3931, .5857, .4857]],
    ["Loch Modan", 38, [.5032, .6078, .5695, .6741]],
    ["Northern Stranglethorn", 33, [.4134, .8431, .5119, .9416]],
    ["The Cape of Stranglethorn", 5287, [.4046, .8972, .4994, .992]],
    ["Redridge Mountains", 44, [.4908, .7529, .5526, .8147]],
    ["Ruins of Gilneas", 4706, [.3726, .4652, .4482, .5409]],
    ["Gilneas City", 10489, undefined, "capital", undefined, [.38, .45]],
    ["Searing Gorge", 51, [.4631, .6659, .5167, .7195]],
    ["Silverpine Forest", 130, [.3724, .3859, .4733, .4869]],
    ["Swamp of Sorrows", 8, [.5053, .7897, .5656, .85]],
    ["Tirisfal Glades", 85, [.3824, .3077, .491, .4163]],
    ["Twilight Highlands", 4922, [.5139, .5237, .6405, .6504]],
    ["Westfall", 40, [.3828, .7848, .4669, .869]],
    ["Wetlands", 11, [.4647, .5234, .564, .6228]],
    ["Western Plaguelands", 28, [.4453, .3246, .5486, .428]],
    ["Tol Barad", 5095, moveTolBarad([.3483, .532, .3893, .559])],
    ["Tol Barad Peninsula", 5389, moveTolBarad([.3402, .5131, .3775, .5377])],
    ["Stormwind City", 1519, [.4139, .7342, .4556, .776], "capital"],
    ["Ironforge", 1537, [.4724, .6107, .4914, .6297], "capital"],
    ["Undercity", 1497, [.4343, .3783, .4574, .4014], "capital"],
    ["Darkmoon Island", 5861, undefined],
    ["Founder's Point", 16105, undefined],
  ],
  "northrend": [
    ["Borean Tundra", 3537, [.0633, .4943, .3692, .8003]],
    ["Dragonblight", 65, [.3257, .4404, .6234, .7381]],
    ["Grizzly Hills", 394, [.5771, .445, .8558, .7237]],
    ["Howling Fjord", 495, [.5924, .6361, .9133, .957]],
    ["Icecrown", 210, [.2292, .1337, .5621, .4666]],
    ["Sholazar Basin", 3711, [.1504, .304, .3816, .5352]],
    ["The Storm Peaks", 67, [.4204, .0723, .798, .4498]],
    ["Zul'Drak", 66, [.55, .2737, .8151, .5387]],
    ["Wintergrasp", 4197, [.2884, .4291, .4463, .587]],
    ["Crystalsong Forest", 2817, [.4416, .3666, .5861, .511]],
    ["Hrothgar's Landing", 4742, [.3697, .0259, .5649, .2211], undefined, undefined, [472 / 1024, 25 / 683]],
    ["Dalaran (Northrend)", "4395-1", [.4623, .4012, .5064, .4453], "capital", "dalaran-northrend"],
  ],
  "pandaria": [
    ["The Jade Forest", 5785, [.4706, .2927, .9206, .7426]],
    ["Valley of the Four Winds", 5805, [.3915, .5398, .6444, .7928]],
    ["Kun-Lai Summit", 5841, [.2522, .1025, .6556, .506]],
    ["Townlong Steppes", 5842, [.1079, .205, .4781, .5752]],
    ["Vale of Eternal Blossoms", 5840, [.4042, .4574, .5675, .6206]],
    ["Krasarang Wilds", 6134, [.3741, .6564, .6763, .9585]],
    ["Dread Wastes", 6138, [.1684, .5088, .5134, .8538]],
    ["The Veiled Stair", 6006, [.5118, .4824, .6274, .598]],
    ["Isle of Thunder", 6507, [.1359, .0401, .302, .2061]],
    ["Isle of Giants", 6661, [.435, -0.0018, .5502, .1134]],
    ["Timeless Isle", 6757, [.8273, .6232, .982, .7779]],
    // Hall of the Crescent Moon (UiMap 391) registered through the Vale (390).
    ["Shrine of Two Moons", "6141-1", [.4969, .4746, .511, .4887], "capital"],
  ],
  "broken-isles": [
    ["Azsuna", 7334, [.1735, .4344, .5233, .7843]],
    ["Stormheim", 7541, [.4282, .166, .7362, .4741]],
    ["Val'sharah", 7558, [.1855, .1829, .478, .4754]],
    ["Broken Shore", 7543, [.4344, .5786, .6388, .783]],
    ["Highmountain", 7503, [.2872, .0239, .6626, .3991]],
    ["Suramar", 7637, [.342, .3039, .6367, .5987]],
    ["Eye of Azshara", 7578, [.3818, .7768, .5324, .9274]],
    ["Dalaran (Broken Isles)", 7502, [.4367, .6247, .4804, .6684], "capital", "dalaran-broken-isles"],
    ["Thunder Totem", 7731, undefined, "hub", undefined, [.51, .29]],
  ],
  "kul-tiras": [
    ["Tiragarde Sound", 8567, [.1935, .3622, .7592, .9278]],
    ["Drustvar", 8721, [.1691, .4819, .6069, .9196]],
    ["Stormsong Valley", 9042, [.3187, .0358, .7519, .4688]],
    ["Boralus", 8568, [.5179, .474, .6547, .6109], "capital"],
    ["Mechagon Island", 10290, [.0687, .2053, .247, .3836]],
  ],
  "zandalar": [
    ["Zuldazar", 8499, [.2209, .3459, .8401, .965]],
    ["Nazmir", 8500, [.3865, .1102, .7708, .4945]],
    ["Vol'dun", 8501, [.1492, .0213, .6476, .5197]],
    ["Dazar'alor", 8670, [.4769, .5261, .6828, .7321], "capital"],
  ],
  "dragon-isles": [
    ["The Waking Shores", 13644, [.3409, .1803, .6542, .4936]],
    ["Ohn'ahran Plains", 13645, [.2558, .4129, .5532, .7104]],
    ["The Azure Span", 13646, [.308, .5513, .7354, .9787]],
    ["Thaldraszus", 13647, [.4012, .249, .7987, .6465]],
    ["The Forbidden Reach", 14433, [.5603, .0136, .739, .1923]],
    ["Valdrakken", 13862, [.5312, .4583, .5886, .5157], "capital"],
    ["Amirdrassil", 15105, [.164, .5065, .3274, .67]],
    ["Zaralek Cavern", 14022, [.4872, .455, .5472, .544], "portal", undefined, [.5172, .4995]],
  ],
  "khaz-algar": [
    // Positions register to the painted 11.2 Khaz Algar diagram.
    ["Isle of Dorn", 14717, [.555, .056, .934, .425], undefined, undefined, [.745, .226]],
    ["Dornogal", 14771, [.647, .130, .702, .240], "capital", undefined, [.674, .187]],
    ["The Ringing Deeps", 14795, [.425, .346, .676, .817], undefined, undefined, [.571, .575]],
    ["Hallowfall", 14838, [.153, .315, .623, .730], undefined, undefined, [.332, .537]],
    ["Azj-Kahet", 14752, [.305, .567, .590, .924], undefined, undefined, [.445, .750]],
    ["City of Threads", 14753, [.384, .791, .527, .933], "hub", "hub", [.445, .870]],
    ["Undermine", 15347, [.735, .587, .931, .902], undefined, undefined, [.826, .741]],
    ["Siren Isle", 10416, undefined],
  ],
  "quelthalas": [
    ["Eversong Woods", 15968, [-.03793, .22495, .57208, .83499]],
    ["Silvermoon City", 15969, [.1875, .263, .3693, .4448], "capital"],
    ["Zul'Aman", 15947, [.20734, .40616, .78726, .98603]],
    ["Isle of Quel'Danas", 16215, [.16145, .04981, .36879, .25714]],
    ["The Coiled Isle", 16365, [.44438, .377, .9757, .90828]],
  ],
  "outland": [
    ["Hellfire Peninsula", 3483, [.4269, .3728, .7227, .6686]],
    ["Zangarmarsh", 3521, [.2016, .3338, .4894, .6217]],
    ["Terokkar Forest", 3519, [.3385, .5859, .6477, .8951]],
    ["Nagrand", 3518, [.1546, .4964, .471, .8128]],
    ["Blade's Edge Mountains", 3522, [.2376, .1213, .5483, .432]],
    ["Netherstorm", 3523, [.4302, .0313, .7494, .3506]],
    ["Shadowmoon Valley", 3520, [.5022, .6673, .8171, .9823]],
    ["Shattrath City", 3703, [.3928, .6266, .4676, .7014], "capital"],
  ],
  "draenor": [
    ["Frostfire Ridge", 6720, [.2084, .1926, .4773, .4615]],
    ["Gorgrond", 6721, [.3156, .1058, .6753, .4654]],
    ["Talador", 6662, [.2819, .4463, .5442, .7085]],
    ["Spires of Arak", 6722, [.3326, .6472, .5991, .9137]],
    ["Shadowmoon Valley (Draenor)", 6719, [.4387, .5629, .7334, .8576], undefined, "shadowmoon-valley-draenor"],
    ["Nagrand (Draenor)", 6755, [.1291, .4137, .3787, .6633], undefined, "nagrand-draenor"],
    ["Tanaan Jungle", 6723, [.4633, .347, .6942, .5779]],
    ["Ashran", 6941, [.656, .3705, .7934, .5078]],
    ["Stormshield", 7332, undefined, "capital", undefined, [.81, .54]],
    ["Warspear", 7333, undefined, "capital", undefined, [.80, .45]],
  ],
  "argus": [
    ["Krokuun", 8574, [.5309, .5284, .7745, .8084]],
    ["Eredath (Mac'Aree)", 8701, [.514, .1123, .7295, .4281]],
    ["Antoran Wastes", 8899, [.2046, .3458, .4441, .6916]],
    ["The Vindicaar", "Zone_8714_The_Vindicaar_ArgusExodar.webp", undefined],
  ],
};

const zoneId = name => name.toLowerCase().replaceAll("'", '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const cities = {
  orgrimmar: ['horde', 'durotar'],
  'thunder-bluff': ['horde', 'mulgore'],
  darnassus: ['alliance', 'teldrassil'],
  'the-exodar': ['alliance', 'azuremyst-isle'],
  'gilneas-city': ['alliance', 'ruins-of-gilneas'],
  'stormwind-city': ['alliance', 'elwynn-forest'],
  ironforge: ['alliance', 'dun-morogh'],
  undercity: ['horde', 'tirisfal-glades'],
  'dalaran-northrend': ['neutral', 'crystalsong-forest'],
  'shrine-of-two-moons': ['horde', 'vale-of-eternal-blossoms'],
  'dalaran-broken-isles': ['neutral'],
  boralus: ['alliance', 'tiragarde-sound'],
  dazaralor: ['horde', 'zuldazar'],
  valdrakken: ['neutral', 'thaldraszus'],
  dornogal: ['neutral', 'isle-of-dorn'],
  'silvermoon-city': ['horde', 'eversong-woods'],
  'shattrath-city': ['neutral', 'terokkar-forest'],
  stormshield: ['alliance', 'ashran'],
  warspear: ['horde', 'ashran'],
};

const highmountainBounds = zoneGroups['broken-isles'].find(([, asset]) => asset === 7503)[2];

export const retailZones = Object.entries(zoneGroups).flatMap(([region, rows]) =>
  rows.map(([name, asset, bounds, kind, id = zoneId(name), explicitAnchor]) => {
    const anchor = explicitAnchor || (bounds && [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2]);
    const mapHubAsset = typeof asset === 'string' && asset.startsWith('Zone_');
    const map = mapHubAsset ? zoneArt + asset : wowheadMap(asset);
    const detachedCityChart = id === 'dalaran-broken-isles' || id === 'shrine-of-two-moons';
    const image = id === 'dalaran-broken-isles' ? new URL('./dalaran-broken-isles.webp', import.meta.url).href : map;
    const [faction, zone] = cities[id] || [];
    const layout = region === 'broken-isles' ? brokenIslesZoneLayout(id, bounds, highmountainBounds) : {};
    const [left, top, right, bottom] = bounds || [];
    const detailOutline = region === 'khaz-algar' && bounds
      ? nativeCoastRings(id, [left, top, right - left, bottom - top]) : undefined;
    const midnightArt = postCataclysmZoneArt(id, 2026);
    return { id, name, region, anchor, bounds, kind, faction, zone, art: midnightArt?.art || (mapHubAsset ? mapHubSource : map), image: midnightArt?.image || image,
      ...(detachedCityChart ? { detachedCityChart: true } : {}), ...(detailOutline && { detailOutline }), ...layout };
  })
).concat({
  id: 'antorus',
  name: 'Antorus, the Burning Throne',
  region: 'argus',
  parentZone: 'antoran-wastes',
  standaloneChart: true,
  art: 'https://worldofwarcraft.blizzard.com/en-gb/news/21245598/raid-preview-antorus-the-burning-throne',
  image: new URL('./antorus-map.webp', import.meta.url).href,
});
