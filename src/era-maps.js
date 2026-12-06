import { zoneTargets } from './map-projection.js';
import { regionChart } from './map-projection.js';
import { moveTolBarad } from './retail-tol-barad-coasts.js';
import { gilneasCityLayout, gilneasZoneLayout } from './retail-gilneas-layout.js';

const wowhead = (era, id) => era
  ? `https://wow.zamimg.com/images/wow/${era}/maps/enus/original/${id}.jpg`
  : `https://wow.zamimg.com/images/wow/maps/enus/original/${id}.jpg`;

const wikiSource = file => `https://warcraft.wiki.gg/wiki/File:${file}`;

// Verified Warcraft Wiki phased zone plates stored locally as WebP.
export const phasedZoneArt = {
  stormwindLegion: {
    image: new URL('./stormwind-legion.webp', import.meta.url).href,
    art: wikiSource('WorldMap-StormwindCity-old5.jpg'),
  },
  dustwallowCrater: {
    image: new URL('./dustwallow-theramore-crater.webp', import.meta.url).href,
    art: wikiSource('WorldMap-Dustwallow_terrain1.jpg'),
  },
  valePristine: {
    image: new URL('./vale-pristine.webp', import.meta.url).href,
    art: wikiSource('WorldMap-ValeofEternalBlossoms-old.jpg'),
  },
  valeRestored: {
    image: new URL('./vale-restored.webp', import.meta.url).href,
    art: wikiSource('WorldMap-ThreatValeofEternalBlossoms.jpg'),
  },
  blastedLandsIronHorde: {
    image: new URL('./blasted-lands-iron-horde.webp', import.meta.url).href,
    art: wikiSource('WorldMap-Blastedlands_Terrain1.jpg'),
  },
  arathiWarfront: {
    image: new URL('./arathi-warfront.webp', import.meta.url).href,
    art: wikiSource('WorldMap-Arathi_Terrain1.jpg'),
  },
  darkshoreWarfront: {
    image: new URL('./darkshore-warfront.webp', import.meta.url).href,
    art: wikiSource('WorldMap-DarkshoreOutdoor.jpg'),
  },
  tirisfalBlighted: {
    image: new URL('./tirisfal-blighted.webp', import.meta.url).href,
    art: wikiSource('WorldMap-Tirisfal_Terrain1.jpg'),
  },
};

export const preMidnightEasternKingdomsImage = new URL('./adventure-eastern-kingdoms.webp', import.meta.url).href;
const preMidnightEasternKingdomsArt = wikiSource('AdventureMap-EasternKingdomsDetail.jpg');
export const tbcKalimdorImage = wowhead('tbc', -6);
export const tbcEasternKingdomsImage = wowhead('tbc', -3);

const zoneId = name => name.toLowerCase().replaceAll("'", '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const center = bounds => bounds && [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2];

// Pre-Cataclysm TBC (2.5.4.44833) & Wrath (3.4.3.54261) Kalimdor and Eastern Kingdoms
// UiMapAssignment coordinates from Blizzard client DB2 tables.
// https://wago.tools/db2/UiMapAssignment/csv?build=2.5.4.44833
// https://wago.tools/db2/UiMapAssignment/csv?build=3.4.3.54261
const tbcKalimdorRows = [
  ['Durotar', 14, [0.5171, 0.44803, 0.66078, 0.59171]],
  ['Mulgore', 215, [0.40812, 0.53286, 0.54773, 0.67247]],
  ['The Barrens', 17, [0.39249, 0.45601, 0.66786, 0.7314]],
  ['Teldrassil', 141, [0.36011, 0.03948, 0.49847, 0.17782]],
  ['Darkshore', 148, [0.38383, 0.18206, 0.56182, 0.36005]],
  ['Ashenvale', 331, [0.41757, 0.33126, 0.57428, 0.48794]],
  ['Thousand Needles', 400, [0.47554, 0.68342, 0.59511, 0.80299]],
  ['Stonetalon Mountains', 406, [0.37557, 0.40285, 0.50827, 0.53558]],
  ['Desolace', 405, [0.34873, 0.50331, 0.4709, 0.62551]],
  ['Feralas', 357, [0.3159, 0.61821, 0.50476, 0.80707]],
  ['Dustwallow Marsh', 15, [0.49026, 0.60462, 0.63293, 0.74728]],
  ['Tanaris', 440, [0.46971, 0.76121, 0.65721, 0.94871]],
  ['Azshara', 16, [0.55282, 0.30401, 0.69062, 0.44183]],
  ['Felwood', 361, [0.41916, 0.23098, 0.57541, 0.38723]],
  ["Un'Goro Crater", 490, [0.44928, 0.76495, 0.54982, 0.86549]],
  ['Moonglade', 493, [0.5013, 0.17561, 0.56403, 0.23836]],
  ['Silithus', 1377, [0.39481, 0.76461, 0.48947, 0.85929]],
  ['Winterspring', 618, [0.47237, 0.17391, 0.66531, 0.36685]],
  // Azuremyst, Bloodmyst, and The Exodar kept identical artwork from TBC through Midnight.
  ['Azuremyst Isle', 3524, [0.27083, 0.21813, 0.38145, 0.33084], undefined, ''],
  ['Bloodmyst Isle', 3525, [0.25928, 0.13363, 0.34794, 0.22393], undefined, ''],
  ['Orgrimmar', 1637, [0.56379, 0.42905, 0.6019, 0.46718], 'capital'],
  ['Thunder Bluff', 1638, [0.44973, 0.55638, 0.47809, 0.58475], 'capital'],
  ['Darnassus', 1657, [0.38392, 0.10441, 0.41268, 0.13318], 'capital'],
  ['The Exodar', 3557, [0.28622, 0.25201, 0.31494, 0.28127], 'capital', ''],
];

const tbcEasternRows = [
  ['Alterac Mountains', 36, [0.42681, 0.35641, 0.49553, 0.42516]],
  ['Arathi Highlands', 45, [0.46731, 0.41657, 0.55567, 0.50497]],
  ['Badlands', 3, [0.49707, 0.62859, 0.55812, 0.68967]],
  ['Blasted Lands', 4, [0.47651, 0.80086, 0.55874, 0.88312]],
  ['Tirisfal Glades', 85, [0.37158, 0.27031, 0.48249, 0.38127]],
  ['Silverpine Forest', 130, [0.36135, 0.35027, 0.46444, 0.4534]],
  ['Western Plaguelands', 28, [0.43581, 0.28765, 0.54135, 0.39324]],
  ['Eastern Plaguelands', 139, [0.49968, 0.27169, 0.59469, 0.36677]],
  ['Hillsbrad Foothills', 267, [0.41985, 0.39692, 0.4984, 0.4755]],
  ['The Hinterlands', 47, [0.48469, 0.35763, 0.57919, 0.45217]],
  ['Dun Morogh', 1, [0.4018, 0.55446, 0.52269, 0.67539]],
  ['Searing Gorge', 51, [0.45396, 0.63634, 0.50873, 0.69113]],
  ['Burning Steppes', 46, [0.45258, 0.67064, 0.52448, 0.74254]],
  ['Elwynn Forest', 12, [0.40835, 0.70409, 0.49354, 0.78935]],
  ['Deadwind Pass', 41, [0.46649, 0.77507, 0.52785, 0.83646]],
  ['Duskwood', 10, [0.42558, 0.76955, 0.49185, 0.83585]],
  ['Loch Modan', 38, [0.49497, 0.57694, 0.56268, 0.6447]],
  ['Redridge Mountains', 44, [0.48459, 0.7275, 0.53787, 0.78083]],
  ['Stranglethorn Vale', 33, [0.39152, 0.82303, 0.54815, 0.97973]],
  ['Swamp of Sorrows', 8, [0.5006, 0.76602, 0.5569, 0.82234]],
  ['Westfall', 40, [0.37199, 0.75789, 0.4579, 0.84383]],
  ['Wetlands', 11, [0.4556, 0.49077, 0.5571, 0.59229]],
  ['Eversong Woods', 3430, [0.49792, 0.09336, 0.62055, 0.21429]],
  ['Ghostlands', 3433, [0.51774, 0.19557, 0.59991, 0.2766]],
  ["Isle of Quel'Danas", 4080, [0.5182, 0.00028, 0.60105, 0.082]],
  ['Stormwind City', 1519, [0.41214, 0.71659, 0.44513, 0.74961], 'capital'],
  ['Ironforge', 1537, [0.46355, 0.57995, 0.48296, 0.59939], 'capital'],
  ['Undercity', 1497, [0.4246, 0.34249, 0.44815, 0.36606], 'capital'],
  ['Silvermoon City', 3487, [0.54556, 0.12607, 0.57572, 0.15578], 'capital'],
];

const preCataclysmCities = {
  orgrimmar: ['horde', 'durotar'],
  'thunder-bluff': ['horde', 'mulgore'],
  darnassus: ['alliance', 'teldrassil'],
  'the-exodar': ['alliance', 'azuremyst-isle'],
  'stormwind-city': ['alliance', 'elwynn-forest'],
  ironforge: ['alliance', 'dun-morogh'],
  undercity: ['horde', 'tirisfal-glades'],
  'silvermoon-city': ['horde', 'eversong-woods'],
};

function buildPreCataclysmZones(region, rows, isWrath) {
  return rows.map(([name, areaId, bounds, kind, explicitPrefix]) => {
    const id = zoneId(name);
    let prefix = explicitPrefix !== undefined ? explicitPrefix : 'tbc';
    let zoneBounds = bounds;
    let coastId;
    if (isWrath && id === 'stormwind-city') {
      prefix = 'wrath';
      zoneBounds = [0.40375, 0.70617, 0.44639, 0.74883];
    } else if (isWrath && id === 'eastern-plaguelands') {
      prefix = 'wrath';
      zoneBounds = [0.50218, 0.27522, 0.60113, 0.37421];
      coastId = 'eastern-plaguelands-wrath';
    }
    const image = wowhead(prefix, areaId);
    const [faction, zone] = preCataclysmCities[id] || [];
    return {
      id, name, region, bounds: zoneBounds, anchor: center(zoneBounds),
      kind, faction, zone, art: image, image, ...(coastId ? { coastId } : {}),
    };
  });
}

// Pre-Midnight (Cataclysm 4.x through The War Within 11.2.7.65299) Eastern Kingdoms
// UiMapAssignment bounds registered to the pre-Midnight continent plate (-3.jpg).
// https://wago.tools/db2/UiMapAssignment/csv?build=11.2.7.65299
const preMidnightEasternBounds = {
  'arathi-highlands': [0.4737, 0.41687, 0.55904, 0.50228],
  badlands: [0.49272, 0.62728, 0.5681, 0.70264],
  'blasted-lands': [0.47534, 0.80147, 0.56523, 0.8914],
  'burning-steppes': [0.45744, 0.66895, 0.53481, 0.7463],
  'deadwind-pass': [0.46649, 0.77507, 0.52785, 0.83646],
  'dun-morogh': [0.39357, 0.55684, 0.51379, 0.67708],
  duskwood: [0.42558, 0.76955, 0.49185, 0.83585],
  'eastern-plaguelands': [0.50218, 0.27522, 0.60113, 0.37421],
  'elwynn-forest': [0.40835, 0.70409, 0.49354, 0.78935],
  'hillsbrad-foothills': [0.40063, 0.3571, 0.51998, 0.4765],
  'the-hinterlands': [0.48469, 0.35763, 0.57919, 0.45217],
  'loch-modan': [0.49497, 0.57694, 0.56268, 0.6447],
  'northern-stranglethorn': [0.40323, 0.81743, 0.50387, 0.91811],
  'the-cape-of-stranglethorn': [0.39429, 0.87268, 0.49114, 0.9696],
  'redridge-mountains': [0.48234, 0.72527, 0.54539, 0.78835],
  'ruins-of-gilneas': [0.36161, 0.4313, 0.43882, 0.50857],
  'searing-gorge': [0.45396, 0.63634, 0.50873, 0.69113],
  'silverpine-forest': [0.36135, 0.35027, 0.46444, 0.4534],
  'swamp-of-sorrows': [0.49712, 0.76287, 0.55869, 0.82449],
  'tirisfal-glades': [0.37158, 0.27031, 0.48249, 0.38127],
  'twilight-highlands': [0.50586, 0.49108, 0.63524, 0.62053],
  westfall: [0.37199, 0.75789, 0.4579, 0.84383],
  wetlands: [0.4556, 0.49077, 0.5571, 0.59229],
  'western-plaguelands': [0.43581, 0.28765, 0.54135, 0.39324],
  'tol-barad': moveTolBarad([0.32711, 0.49417, 0.38088, 0.54794]),
  'tol-barad-peninsula': moveTolBarad([0.31638, 0.45665, 0.36542, 0.50567]),
  'stormwind-city': [0.40375, 0.70617, 0.44639, 0.74883],
  ironforge: [0.46355, 0.57995, 0.48296, 0.59939],
  undercity: [0.4246, 0.34249, 0.44815, 0.36606],
};

// Re-project Gilneas's traced coastline and city layout from Midnight's EK plate
// to the pre-Midnight (-3.jpg) EK plate bounds.
function remapBox(from, to, [u, v]) {
  return [
    to[0] + (u - from[0]) / (from[2] - from[0]) * (to[2] - to[0]),
    to[1] + (v - from[1]) / (from[3] - from[1]) * (to[3] - to[1]),
  ];
}

const preMidnightGilneasBounds = preMidnightEasternBounds['ruins-of-gilneas'];
const preMidnightGilneasOutline = gilneasZoneLayout.outline.map(ring =>
  ring.map(point => remapBox(gilneasZoneLayout.bounds, preMidnightGilneasBounds, point)));
const preMidnightGilneasAnchor = remapBox(gilneasZoneLayout.bounds, preMidnightGilneasBounds, gilneasZoneLayout.anchor);
const preMidnightGilneasCityLayout = {
  ...gilneasCityLayout,
  continentAnchor: remapBox(gilneasZoneLayout.bounds, preMidnightGilneasBounds, gilneasCityLayout.continentAnchor),
  continentOutline: gilneasCityLayout.continentOutline.map(ring =>
    ring.map(point => remapBox(gilneasZoneLayout.bounds, preMidnightGilneasBounds, point))),
};

// TBC-era Quel'Thalas zones situated on Eastern Kingdoms from Cataclysm through The War Within.
const preMidnightQuelThalasZones = [
  ['Eversong Woods', 3430, [0.49727, 0.09336, 0.61816, 0.21429]],
  ['Ghostlands', 3433, [0.51681, 0.19557, 0.59781, 0.2766]],
  ["Isle of Quel'Danas", 4080, [0.51727, 0.00028, 0.59893, 0.082]],
  ['Silvermoon City', 3487, [0.54423, 0.12607, 0.57397, 0.15578], 'capital'],
].map(([name, areaId, bounds, kind]) => {
  const id = zoneId(name);
  const image = wowhead('tbc', areaId);
  const [faction, zone] = preCataclysmCities[id] || [];
  return {
    id, name, region: 'eastern-kingdoms', bounds, anchor: center(bounds),
    kind, faction, zone, art: image, image, coastProfile: 'classic',
  };
});

// Post-Cataclysm phased artwork overrides by expansion year.
// Years: cataclysm=2010, mists=2012, warlords=2014, legion=2016,
//        battle-for-azeroth=2018, shadowlands=2020, dragonflight=2022,
//        the-war-within=2024, midnight=2026.
export function postCataclysmZoneArt(id, year) {
  if (id === 'silithus' && year < 2016) {
    const url = wowhead('', 1377);
    return { image: url, art: url, chartLabel: undefined, chartLinks: undefined };
  }
  if (id === 'teldrassil' && year < 2018) {
    const url = wowhead('', 141);
    return { image: url, art: url, chartLabel: undefined, chartLinks: undefined };
  }
  if (id === 'stormwind-city') {
    if (year < 2016) {
      const url = wowhead('cata', 1519);
      return { image: url, art: url };
    }
    if (year < 2018) return phasedZoneArt.stormwindLegion;
  }
  if (id === 'orgrimmar' && year < 2018) {
    const url = wowhead('cata', 1637);
    return { image: url, art: url };
  }
  if (id === 'dustwallow-marsh') {
    if (year < 2012) {
      const url = wowhead('', 15);
      return { image: url, art: url };
    }
    return phasedZoneArt.dustwallowCrater;
  }
  if (id === 'vale-of-eternal-blossoms') {
    if (year === 2012) return phasedZoneArt.valePristine;
    if (year >= 2018) return phasedZoneArt.valeRestored;
    const url = wowhead('', 5840);
    return { image: url, art: url };
  }
  if (id === 'blasted-lands') {
    if (year < 2014) {
      const url = wowhead('', 4);
      return { image: url, art: url };
    }
    return phasedZoneArt.blastedLandsIronHorde;
  }
  if (id === 'arathi-highlands') {
    if (year < 2018) {
      const url = wowhead('', 45);
      return { image: url, art: url };
    }
    return phasedZoneArt.arathiWarfront;
  }
  if (id === 'darkshore') {
    if (year < 2018) {
      const url = wowhead('', 148);
      return { image: url, art: url };
    }
    return phasedZoneArt.darkshoreWarfront;
  }
  if (id === 'tirisfal-glades') {
    if (year < 2018) {
      const url = wowhead('', 85);
      return { image: url, art: url };
    }
    return phasedZoneArt.tirisfalBlighted;
  }
  return null;
}

const cache = new WeakMap();

export function catalogForExpansion(baseCatalog, expansion) {
  if (!baseCatalog || baseCatalog.id !== 'retail' || !expansion) return baseCatalog;
  let byEra = cache.get(baseCatalog);
  if (!byEra) {
    byEra = new Map();
    cache.set(baseCatalog, byEra);
  }
  if (byEra.has(expansion.id)) return byEra.get(expansion.id);

  if (expansion.id === 'midnight') {
    const midnightCatalog = { ...baseCatalog, era: 'midnight', expansion };
    byEra.set(expansion.id, midnightCatalog);
    return midnightCatalog;
  }

  const preCataclysm = expansion.id === 'classic' || expansion.id === 'burning-crusade' || expansion.id === 'wrath';
  const isWrath = expansion.id === 'wrath';
  const year = expansion.year;

  const regions = baseCatalog.regions.map(region => {
    if (region.id === 'kalimdor' && preCataclysm) {
      return {
        ...region,
        originalRegion: undefined,
        image: tbcKalimdorImage,
        art: tbcKalimdorImage,
        maskProfile: 'tbc',
        titleRepairProfile: 'tbc',
      };
    }
    if (region.id === 'eastern-kingdoms') {
      if (preCataclysm) {
        return {
          ...region,
          originalRegion: undefined,
          image: tbcEasternKingdomsImage,
          art: tbcEasternKingdomsImage,
          maskProfile: 'tbc',
          titleRepairProfile: 'tbc',
          midnightNorth: false,
        };
      }
      return {
        ...region,
        originalRegion: undefined,
        image: preMidnightEasternKingdomsImage,
        art: preMidnightEasternKingdomsArt,
        maskProfile: 'pre-midnight',
        titleRepairProfile: 'retail',
        midnightNorth: false,
      };
    }
    let next = region;
    if (next.mapParent === 'quelthalas') {
      next = {
        ...next,
        mapParent: 'eastern-kingdoms',
        mapParentZone: next.mapParentZone === 'zulaman' ? 'ghostlands' : next.mapParentZone,
      };
    }
    if (preCataclysm && next.classicImage) {
      next = {
        ...next,
        image: next.classicImage,
        art: next.classicImage,
        instanceFloors: next.instanceFloors?.map((floor, index) =>
          index === 0 ? { ...floor, image: next.classicImage } : floor,
        ),
      };
    }
    return next;
  });

  let zones;
  if (preCataclysm) {
    const preserved = baseCatalog.zones.filter(zone =>
      zone.region !== 'kalimdor' && zone.region !== 'eastern-kingdoms' && zone.region !== 'quelthalas');
    zones = [
      ...buildPreCataclysmZones('kalimdor', tbcKalimdorRows, isWrath),
      ...buildPreCataclysmZones('eastern-kingdoms', tbcEasternRows, isWrath),
      ...preserved,
    ];
  } else {
    const mapped = baseCatalog.zones.flatMap(zone => {
      if (zone.region === 'quelthalas') return [];
      if (zone.id === 'founders-point') return [];
      if (zone.id === 'silithus-before-the-wound' && year < 2016) return [];
      if (zone.id === 'teldrassil-before-the-burning' && year < 2018) return [];

      let next = zone;
      if (zone.region === 'eastern-kingdoms') {
        const preBounds = preMidnightEasternBounds[zone.id];
        if (zone.id === 'ruins-of-gilneas') {
          next = {
            ...next,
            bounds: preMidnightGilneasBounds,
            anchor: preMidnightGilneasAnchor,
            outline: preMidnightGilneasOutline,
          };
        } else if (zone.id === 'gilneas-city') {
          const [left, top, right, bottom] = preMidnightGilneasBounds;
          const [x1, y1, x2, y2] = preMidnightGilneasCityLayout.zoneBounds;
          const placement = [
            left + x1 * (right - left), top + y1 * (bottom - top),
            left + x2 * (right - left), top + y2 * (bottom - top),
          ];
          const coverage = preMidnightGilneasCityLayout.zoneOutline.map(ring => ring.map(([u, v]) =>
            [left + u * (right - left), top + v * (bottom - top)]));
          next = {
            ...next,
            layout: preMidnightGilneasCityLayout,
            bounds: placement,
            anchor: preMidnightGilneasCityLayout.continentAnchor,
            coverage,
          };
        } else if (preBounds) {
          next = { ...next, bounds: preBounds, anchor: center(preBounds) };
        }
      }

      const override = postCataclysmZoneArt(next.id, year);
      if (override) next = { ...next, ...override };
      return [next];
    });
    zones = [...mapped, ...preMidnightQuelThalasZones];
  }

  const regionById = new Map(regions.map(region => [region.id, region]));
  const zoneById = new Map(zones.map(zone => [zone.id, zone]));
  const targets = new Map(baseCatalog.targets);
  for (const id of ['kalimdor', 'eastern-kingdoms', 'pandaria']) {
    const region = regionById.get(id);
    if (!region) continue;
    targets.set(id, zoneTargets(
      zones.filter(zone => zone.region === id && zone.kind !== 'capital' && zone.id !== id && !zone.parentZone && !zone.chartParent),
      regionChart(region),
      {},
    ));
  }

  const eraCatalog = {
    ...baseCatalog,
    era: expansion.id,
    expansion,
    regions,
    zones,
    regionById,
    zoneById,
    targets,
  };
  byEra.set(expansion.id, eraCatalog);
  return eraCatalog;
}
