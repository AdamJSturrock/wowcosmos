import { escape } from './cartography.js';
import { chartPoint, localZoneChart, regionChart, retailVortex, worldChart } from './map-projection.js';
import { subdividePath, visiblePath } from './sphere.js';

// Lore-accurate landmark pins inside each zone (canonical WoW map u,v in [0..1]).
// Keyed by `${tourId}/${stopId}` so each stop lands on the exact historical site
// (e.g. Arthas's burned fleet at The Forgotten Shore in southeastern Dragonblight).
export const characterStopLandmarks = {
  // Arthas Menethil
  'arthas-menethil/tirisfal-golden-heir': { zoneId: 'tirisfal-glades', uv: [0.61, 0.68], landmark: 'Capital City of Lordaeron' },
  'arthas-menethil/andorhal-cursed-grain': { zoneId: 'western-plaguelands', uv: [0.42, 0.67], landmark: 'Andorhal' },
  'arthas-menethil/stratholme-culling': { zoneId: 'eastern-plaguelands', uv: [0.28, 0.14], landmark: 'Stratholme' },
  'arthas-menethil/howling-fjord-landfall': { zoneId: 'dragonblight', uv: [0.82, 0.73], landmark: 'The Forgotten Shore' },
  'arthas-menethil/dragonblight-frostmourne': { zoneId: 'dragonblight', uv: [0.73, 0.24], landmark: 'Frostmourne Cavern' },
  'arthas-menethil/undercity-patricide': { zoneId: 'tirisfal-glades', uv: [0.61, 0.69], landmark: 'Throne Room of Lordaeron' },
  'arthas-menethil/quelthalas-dead-scar': { zoneId: 'isle-of-queldanas', uv: [0.48, 0.44], landmark: 'The Sunwell' },
  'arthas-menethil/dalaran-sandcastle': { zoneId: 'hillsbrad-foothills', uv: [0.29, 0.35], landmark: 'Dalaran Crater' },
  'arthas-menethil/icecrown-ascension': { zoneId: 'icecrown', uv: [0.53, 0.85], landmark: 'The Frozen Throne' },
  'arthas-menethil/maw-final-echo': { zoneId: 'the-maw', uv: [0.46, 0.5], landmark: 'The Maw' },

  // The Bronzebeards
  'bronzebeard-legacy/ironforge-mountain-hearth': { zoneId: 'dun-morogh', uv: [0.59, 0.36], landmark: 'Ironforge' },
  'bronzebeard-legacy/war-of-three-hammers': { zoneId: 'burning-steppes', uv: [0.25, 0.36], landmark: 'Blackrock Mountain' },
  'bronzebeard-legacy/wildhammer-skies': { zoneId: 'the-hinterlands', uv: [0.14, 0.45], landmark: 'Aerie Peak' },
  'bronzebeard-legacy/storm-peaks-muradin': { zoneId: 'the-storm-peaks', uv: [0.42, 0.28], landmark: 'Ulduar' },
  'bronzebeard-legacy/ironforge-diamond-king': { zoneId: 'dun-morogh', uv: [0.59, 0.38], landmark: 'Old Ironforge' },
  'bronzebeard-legacy/silithus-speaker-of-azeroth': { zoneId: 'silithus', uv: [0.43, 0.45], landmark: 'Chamber of Heart' },
  'bronzebeard-legacy/isle-of-dorn-expedition': { zoneId: 'isle-of-dorn', uv: [0.48, 0.44], landmark: 'Dornogal' },
  'bronzebeard-legacy/ringing-deeps-awakening': { zoneId: 'the-ringing-deeps', uv: [0.48, 0.35], landmark: 'The Coreway' },

  // Sylvanas Windrunner
  'sylvanas-windrunner/eversong-ranger-general': { zoneId: 'eversong-woods', uv: [0.48, 0.55], landmark: 'Windrunner Spire' },
  'sylvanas-windrunner/undercity-forsaken-birth': { zoneId: 'tirisfal-glades', uv: [0.61, 0.69], landmark: 'Undercity' },
  'sylvanas-windrunner/gilneas-dark-lady': { zoneId: 'ruins-of-gilneas', uv: [0.57, 0.42], landmark: 'Gilneas City' },
  'sylvanas-windrunner/broken-shore-warchief': { zoneId: 'broken-shore', uv: [0.55, 0.5], landmark: 'Broken Shore' },
  'sylvanas-windrunner/teldrassil-burning': { zoneId: 'teldrassil', uv: [0.56, 0.6], landmark: 'Teldrassil' },
  'sylvanas-windrunner/icecrown-shattered-sky': { zoneId: 'icecrown', uv: [0.53, 0.85], landmark: 'Icecrown Citadel' },
  'sylvanas-windrunner/oribos-soul-restored': { zoneId: 'oribos', uv: [0.5, 0.5], landmark: 'Oribos' },
  'sylvanas-windrunner/maw-penance': { zoneId: 'the-maw', uv: [0.46, 0.5], landmark: 'The Maw' },

  // Thrall: Son of Frostwolf
  'thrall-son-of-frostwolf/frostfire-frostwolf-blood': { zoneId: 'frostfire-ridge', uv: [0.25, 0.58], landmark: 'Wor’gol' },
  'thrall-son-of-frostwolf/hillsbrad-durnholde': { zoneId: 'hillsbrad-foothills', uv: [0.73, 0.56], landmark: 'Durnholde Keep' },
  'thrall-son-of-frostwolf/orgrimmar-new-horde': { zoneId: 'orgrimmar', uv: [0.5, 0.5], landmark: 'Orgrimmar' },
  'thrall-son-of-frostwolf/hyjal-mortal-alliance': { zoneId: 'mount-hyjal', uv: [0.62, 0.24], landmark: 'Nordrassil' },
  'thrall-son-of-frostwolf/maelstrom-world-shaman': { zoneId: 'the-maelstrom', landmark: 'The Maelstrom' },
  'thrall-son-of-frostwolf/nagrand-garrosh-reckoning': { zoneId: 'nagrand-draenor', uv: [0.73, 0.27], landmark: 'Stones of Prophecy' },
  'thrall-son-of-frostwolf/oribos-exile-returns': { zoneId: 'oribos', uv: [0.5, 0.5], landmark: 'Oribos' },
  'thrall-son-of-frostwolf/khaz-algar-radiant-song': { zoneId: 'isle-of-dorn', uv: [0.48, 0.44], landmark: 'Isle of Dorn' },

  // Anduin Wrynn
  'anduin-wrynn/stormwind-boy-king': { zoneId: 'stormwind-city', uv: [0.5, 0.5], landmark: 'Stormwind Keep' },
  'anduin-wrynn/pandaria-divine-bell': { zoneId: 'vale-of-eternal-blossoms', uv: [0.65, 0.45], landmark: 'Vale of Eternal Blossoms' },
  'anduin-wrynn/broken-shore-shalamayne': { zoneId: 'broken-shore', uv: [0.56, 0.5], landmark: 'Broken Shore' },
  'anduin-wrynn/lordaeron-siege': { zoneId: 'tirisfal-glades', uv: [0.61, 0.68], landmark: 'Ruins of Lordaeron' },
  'anduin-wrynn/kul-tiras-fleet': { zoneId: 'tiragarde-sound', uv: [0.71, 0.23], landmark: 'Boralus Harbor' },
  'anduin-wrynn/maw-domination': { zoneId: 'the-maw', uv: [0.46, 0.5], landmark: 'The Maw' },
  'anduin-wrynn/hallowfall-light-rekindled': { zoneId: 'hallowfall', uv: [0.43, 0.54], landmark: 'Mereldar' },

  // Illidan Stormrage
  'illidan-stormrage/maelstrom-amber-eyes': { zoneId: 'the-maelstrom', landmark: 'Well of Eternity' },
  'illidan-stormrage/hyjal-second-well': { zoneId: 'mount-hyjal', uv: [0.62, 0.24], landmark: 'Mount Hyjal' },
  'illidan-stormrage/felwood-skull-of-guldan': { zoneId: 'felwood', uv: [0.5, 0.58], landmark: 'Felwood' },
  'illidan-stormrage/shadowmoon-lord-of-outland': { zoneId: 'shadowmoon-valley', uv: [0.71, 0.46], landmark: 'Black Temple' },
  'illidan-stormrage/azsuna-vault-awakening': { zoneId: 'azsuna', uv: [0.48, 0.74], landmark: 'Vault of the Wardens' },
  'illidan-stormrage/mardum-sargerite-keystone': { zoneId: 'mardum', uv: [0.5, 0.5], landmark: 'Mardum' },
  'illidan-stormrage/argus-eternal-jailer': { zoneId: 'antoran-wastes', uv: [0.55, 0.62], landmark: 'Antorus' },

  // Expanded Character Sagas
  "jaina-proudmoore/tiragarde-seafarer": { zoneId: "tiragarde-sound", uv: [0.71, 0.23], landmark: "Boralus Harbor" },
  "jaina-proudmoore/dalaran-apprentice": { zoneId: "hillsbrad-foothills", uv: [0.29, 0.35], landmark: "Dalaran" },
  "jaina-proudmoore/stratholme-parting": { zoneId: "eastern-plaguelands", uv: [0.28, 0.14], landmark: "Stratholme" },
  "jaina-proudmoore/hyjal-exodus": { zoneId: "mount-hyjal", uv: [0.62, 0.24], landmark: "Nordrassil" },
  "jaina-proudmoore/theramore-mana-bomb": { zoneId: "dustwallow-marsh", uv: [0.67, 0.51], landmark: "Theramore Isle" },
  "jaina-proudmoore/boralus-lord-admiral": { zoneId: "boralus", uv: [0.5, 0.5], landmark: "Proudmoore Keep" },
  "jaina-proudmoore/maw-reconciliation": { zoneId: "the-maw", uv: [0.46, 0.5], landmark: "The Maw" },
  "medivh-last-guardian/elwynn-aegwynn-heir": { zoneId: "elwynn-forest", uv: [0.49, 0.42], landmark: "Northshire Valley" },
  "medivh-last-guardian/karazhan-ivory-tower": { zoneId: "deadwind-pass", uv: [0.47, 0.75], landmark: "Karazhan" },
  "medivh-last-guardian/black-morass-dark-portal": { zoneId: "blasted-lands", uv: [0.55, 0.54], landmark: "The Dark Portal" },
  "medivh-last-guardian/stormwind-guardian-fall": { zoneId: "stormwind-city", uv: [0.5, 0.5], landmark: "Stormwind Keep" },
  "medivh-last-guardian/tirisfal-raven-prophet": { zoneId: "tirisfal-glades", uv: [0.61, 0.68], landmark: "Capital City of Lordaeron" },
  "medivh-last-guardian/hyjal-mortal-legacy": { zoneId: "mount-hyjal", uv: [0.62, 0.24], landmark: "Nordrassil" },
  "queen-azshara/well-of-eternity-empress": { zoneId: "the-maelstrom", landmark: "Zin-Azshari & the Well of Eternity" },
  "queen-azshara/suramar-highborne-pact": { zoneId: "suramar", uv: [0.49, 0.69], landmark: "Suramar City" },
  "queen-azshara/maelstrom-sundering-bargain": { zoneId: "the-maelstrom", landmark: "The Maelstrom" },
  "queen-azshara/vashjir-naga-rise": { zoneId: "abyssal-depths", uv: [0.7, 0.29], landmark: "Abyssal Maw" },
  "queen-azshara/azsuna-tidestone-wrath": { zoneId: "azsuna", uv: [0.56, 0.41], landmark: "Nar’thalas Academy" },
  "queen-azshara/stormsong-eternal-palace": { zoneId: "stormsong-valley", uv: [0.78, 0.27], landmark: "Shrine of the Storm" },
  "deathwing-earth-warder/waking-shores-earth-warder": { zoneId: "the-waking-shores", uv: [0.25, 0.56], landmark: "Obsidian Citadel" },
  "deathwing-earth-warder/highmountain-deep-whispers": { zoneId: "highmountain", uv: [0.49, 0.68], landmark: "Neltharion’s Lair" },
  "deathwing-earth-warder/dragonblight-demon-soul": { zoneId: "dragonblight", uv: [0.59, 0.54], landmark: "Wyrmrest Temple" },
  "deathwing-earth-warder/twilight-highlands-grim-batol": { zoneId: "twilight-highlands", uv: [0.19, 0.54], landmark: "Grim Batol" },
  "deathwing-earth-warder/deepholm-world-pillar": { zoneId: "deepholm", uv: [0.5, 0.52], landmark: "Temple of Earth" },
  "deathwing-earth-warder/stormwind-cataclysm-fire": { zoneId: "stormwind-city", uv: [0.5, 0.5], landmark: "Gates of Stormwind" },
  "deathwing-earth-warder/maelstrom-dragon-soul-end": { zoneId: "the-maelstrom", landmark: "The Maelstrom" },
  "kaelthas-sunstrider/silvermoon-golden-prince": { zoneId: "silvermoon-city", uv: [0.5, 0.5], landmark: "Sunfury Spire" },
  "kaelthas-sunstrider/eversong-blood-elves": { zoneId: "eversong-woods", uv: [0.48, 0.55], landmark: "The Dead Scar" },
  "kaelthas-sunstrider/hillsbrad-garithos-betrayal": { zoneId: "hillsbrad-foothills", uv: [0.29, 0.35], landmark: "Dungeons of Dalaran" },
  "kaelthas-sunstrider/hellfire-illidan-pact": { zoneId: "hellfire-peninsula", uv: [0.47, 0.52], landmark: "Hellfire Citadel" },
  "kaelthas-sunstrider/netherstorm-tempest-keep": { zoneId: "netherstorm", uv: [0.73, 0.63], landmark: "Tempest Keep" },
  "kaelthas-sunstrider/queldanas-sunwell-fall": { zoneId: "isle-of-queldanas", uv: [0.48, 0.44], landmark: "Sunwell Plateau" },
  "kaelthas-sunstrider/revendreth-pride-penance": { zoneId: "revendreth", uv: [0.46, 0.52], landmark: "Castle Nathria" },
  "xalatath-harbinger/silithus-ancient-blade": { zoneId: "silithus-before-the-wound", uv: [0.29, 0.92], landmark: "Ahn’Qiraj" },
  "xalatath-harbinger/stormsong-crucible-bargain": { zoneId: "stormsong-valley", uv: [0.83, 0.47], landmark: "Crucible of Storms" },
  "xalatath-harbinger/isle-of-dorn-dark-heart": { zoneId: "isle-of-dorn", uv: [0.3, 0.59], landmark: "Tranquil Strand" },
  "xalatath-harbinger/azj-kahet-nerubian-pact": { zoneId: "azj-kahet", uv: [0.35, 0.71], landmark: "Nerub-ar Palace" },
  "xalatath-harbinger/karesh-dimensius-echo": { zoneId: "karesh", uv: [0.5, 0.5], landmark: "Shattered K’aresh" },
  "xalatath-harbinger/queldanas-midnight-sunwell": { zoneId: "isle-of-queldanas", uv: [0.48, 0.44], landmark: "The Sunwell" },
};

export function resolveStopWorldPoint(catalog, tourId, stop) {
  const override = characterStopLandmarks[`${tourId}/${stop.id}`];
  const targetId = override?.zoneId || stop.placeId;
  const zone = catalog.zoneById.get(targetId);
  const region = zone ? catalog.regionById.get(zone.region) : catalog.regionById.get(targetId);
  if (!region) return null;
  const world = region.world || 'azeroth';
  const landmark = override?.landmark || stop.placeName;

  if (targetId === 'the-maelstrom') {
    return { world, regionId: region.id, point: retailVortex, landmark };
  }

  if (zone) {
    if (override?.uv && zone.bounds && zone.kind !== 'capital') {
      const frame = localZoneChart(region, zone);
      return { world, regionId: region.id, point: chartPoint(frame, ...override.uv), landmark };
    }
    if (zone.anchor) {
      const frame = regionChart(region);
      return { world, regionId: region.id, point: chartPoint(frame, ...zone.anchor), landmark };
    }
    const frame = localZoneChart(region, zone);
    return { world, regionId: region.id, point: chartPoint(frame, ...(override?.uv || [0.5, 0.5])), landmark };
  }

  if (region.anchor) {
    return { world, regionId: region.id, point: chartPoint(worldChart, ...region.anchor), landmark };
  }
  const frame = regionChart(region);
  return { world, regionId: region.id, point: chartPoint(frame, ...(override?.uv || [0.5, 0.5])), landmark };
}

// Authored canonical road passes, coastal harbors, and open-water sea corridors
// for each Character Saga leg on Azeroth so tracks follow real geography rather
// than cutting through mountains or overland across continents.
// Entries are either `{ zoneId, uv }` (zone-anchored road/harbor) or `[x, y]` (open sea).
export const characterLegWaypoints = {
  // ── Arthas Menethil ──
  'arthas-menethil/tirisfal-golden-heir->andorhal-cursed-grain': [
    { zoneId: 'tirisfal-glades', uv: [0.73, 0.67] }, // King's Road east
    { zoneId: 'tirisfal-glades', uv: [0.85, 0.69] }, // The Bulwark
    { zoneId: 'western-plaguelands', uv: [0.33, 0.59] }, // Road south of Felstone Field
  ],
  'arthas-menethil/andorhal-cursed-grain->stratholme-culling': [
    { zoneId: 'western-plaguelands', uv: [0.52, 0.59] }, // East road out of Andorhal
    { zoneId: 'western-plaguelands', uv: [0.64, 0.58] }, // North of Gahrron's Withering
    { zoneId: 'western-plaguelands', uv: [0.71, 0.57] }, // Thondroril River bridge
    { zoneId: 'eastern-plaguelands', uv: [0.20, 0.65] }, // South of The Marris Stead
    { zoneId: 'eastern-plaguelands', uv: [0.36, 0.67] }, // Crown Guard Tower road
    { zoneId: 'eastern-plaguelands', uv: [0.50, 0.60] }, // Bridge west of Corin's Crossing
    { zoneId: 'eastern-plaguelands', uv: [0.53, 0.45] }, // East of Light's Shield Tower
    { zoneId: 'eastern-plaguelands', uv: [0.51, 0.30] }, // Road past Northpass Tower
    { zoneId: 'eastern-plaguelands', uv: [0.40, 0.22] }, // Eastwall Gate road into Stratholme
  ],
  'arthas-menethil/stratholme-culling->howling-fjord-landfall': [
    { zoneId: 'tirisfal-glades', uv: [0.58, 0.25] }, // Lordaeron North Coast harbor
    [900, 325],
    [825, 310],
    [750, 265],
    [685, 225], // Open sea well south of Howling Fjord
    [625, 200], // Clearing Howling Fjord's southern islands
    [588, 145], // Turning north into The Forgotten Shore bay
  ],
  'arthas-menethil/howling-fjord-landfall->dragonblight-frostmourne': [
    { zoneId: 'dragonblight', uv: [0.80, 0.65] }, // North from Forgotten Shore to the road
    { zoneId: 'dragonblight', uv: [0.84, 0.57] }, // Painted road east of Venomspite
    { zoneId: 'dragonblight', uv: [0.83, 0.50] }, // Road past Wintergarde Keep
    { zoneId: 'dragonblight', uv: [0.78, 0.40] }, // North of Wintergarde Keep
    { zoneId: 'dragonblight', uv: [0.75, 0.31] }, // Path into Frostmourne Cavern
  ],
  'arthas-menethil/dragonblight-frostmourne->undercity-patricide': [
    { zoneId: 'dragonblight', uv: [0.64, 0.74] }, // Dragonblight south coast
    [560, 145],
    [605, 208], // Clearing Howling Fjord's southern coast
    [690, 245],
    [785, 298],
    [895, 330],
    { zoneId: 'tirisfal-glades', uv: [0.55, 0.26] }, // Tirisfal North Coast
  ],
  'arthas-menethil/undercity-patricide->quelthalas-dead-scar': [
    { zoneId: 'tirisfal-glades', uv: [0.85, 0.69] }, // The Bulwark
    { zoneId: 'western-plaguelands', uv: [0.42, 0.67] }, // Andorhal
    { zoneId: 'western-plaguelands', uv: [0.71, 0.57] }, // Thondroril River bridge
    { zoneId: 'eastern-plaguelands', uv: [0.36, 0.67] }, // Crown Guard Tower
    { zoneId: 'eastern-plaguelands', uv: [0.53, 0.45] }, // Light's Shield road
    { zoneId: 'eastern-plaguelands', uv: [0.51, 0.28] }, // Northpass Tower
    { zoneId: 'eastern-plaguelands', uv: [0.46, 0.14] }, // Thalassian Pass
    { zoneId: 'eversong-woods', uv: [0.48, 0.55] }, // Dead Scar through Eversong
    { zoneId: 'eversong-woods', uv: [0.52, 0.24] }, // Silvermoon north shore
  ],
  'arthas-menethil/quelthalas-dead-scar->dalaran-sandcastle': [
    { zoneId: 'eversong-woods', uv: [0.48, 0.58] },
    { zoneId: 'eastern-plaguelands', uv: [0.46, 0.16] }, // Thalassian Pass south
    { zoneId: 'eastern-plaguelands', uv: [0.53, 0.45] }, // Light's Shield road
    { zoneId: 'eastern-plaguelands', uv: [0.36, 0.67] }, // Crown Guard Tower
    { zoneId: 'western-plaguelands', uv: [0.71, 0.57] }, // Thondroril River bridge
    { zoneId: 'western-plaguelands', uv: [0.42, 0.67] }, // Andorhal
    { zoneId: 'western-plaguelands', uv: [0.43, 0.82] }, // Chillwind road south
    { zoneId: 'hillsbrad-foothills', uv: [0.40, 0.24] }, // Alterac pass
  ],
  'arthas-menethil/dalaran-sandcastle->icecrown-ascension': [
    { zoneId: 'silverpine-forest', uv: [0.50, 0.46] },
    { zoneId: 'tirisfal-glades', uv: [0.48, 0.30] }, // Tirisfal coast
    [840, 305],
    [745, 255],
    [645, 218], // Open sea well south of Howling Fjord
    [555, 170],
    [530, 115], // Dragonblight bay approach
    { zoneId: 'dragonblight', uv: [0.44, 0.52] }, // Azjol-Nerub approach
    { zoneId: 'icecrown', uv: [0.66, 0.88] }, // Icecrown south gate
  ],

  // ── The Bronzebeards ──
  'bronzebeard-legacy/ironforge-mountain-hearth->war-of-three-hammers': [
    { zoneId: 'dun-morogh', uv: [0.76, 0.48] }, // South Gate Pass road
    { zoneId: 'loch-modan', uv: [0.26, 0.56] }, // Loch Modan road
    { zoneId: 'loch-modan', uv: [0.35, 0.72] }, // Badlands / Searing Gorge pass
    { zoneId: 'searing-gorge', uv: [0.45, 0.68] }, // Blackrock Pass
  ],
  'bronzebeard-legacy/war-of-three-hammers->wildhammer-skies': [
    { zoneId: 'loch-modan', uv: [0.36, 0.44] },
    { zoneId: 'wetlands', uv: [0.50, 0.62] }, // Dun Algaz pass
    { zoneId: 'wetlands', uv: [0.51, 0.14] }, // Thandol Span bridge
    { zoneId: 'arathi-highlands', uv: [0.45, 0.66] }, // Arathi road north
    { zoneId: 'arathi-highlands', uv: [0.44, 0.42] },
    { zoneId: 'hillsbrad-foothills', uv: [0.78, 0.44] }, // Hinterlands pass
  ],
  'bronzebeard-legacy/wildhammer-skies->storm-peaks-muradin': [
    { zoneId: 'hillsbrad-foothills', uv: [0.50, 0.58] }, // Southshore harbor
    [900, 380],
    [845, 315],
    [765, 260],
    [685, 215], // Open sea south of Daggercap Bay
    { zoneId: 'howling-fjord', uv: [0.58, 0.78] }, // Valgarde Harbor
    { zoneId: 'howling-fjord', uv: [0.48, 0.35] }, // North road
    { zoneId: 'the-storm-peaks', uv: [0.48, 0.66] }, // Storm Peaks pass
  ],
  'bronzebeard-legacy/storm-peaks-muradin->ironforge-diamond-king': [
    { zoneId: 'howling-fjord', uv: [0.55, 0.78] }, // Valgarde Harbor
    [690, 222], // Sailing out south of Daggercap Bay
    [795, 295],
    [875, 385],
    [915, 480], // Baradin Bay
    { zoneId: 'wetlands', uv: [0.10, 0.58] }, // Menethil Harbor
    { zoneId: 'wetlands', uv: [0.42, 0.72] }, // Dun Algaz pass
  ],
  'bronzebeard-legacy/ironforge-diamond-king->silithus-speaker-of-azeroth': [
    { zoneId: 'stormwind-city', uv: [0.22, 0.30] }, // Deeprun Tram to Stormwind Harbor
    [885, 610],
    [790, 645],
    [635, 650],
    [475, 635],
    [345, 635], // Great Sea south lane
    { zoneId: 'tanaris', uv: [0.66, 0.24] }, // Steamwheedle Port
    { zoneId: 'tanaris', uv: [0.32, 0.42] }, // Un'Goro pass west
  ],
  'bronzebeard-legacy/silithus-speaker-of-azeroth->isle-of-dorn-expedition': [
    [210, 695],
    [255, 748],
    [300, 775], // Veiled Sea south to Isle of Dorn
  ],
  'bronzebeard-legacy/isle-of-dorn-expedition->ringing-deeps-awakening': [
    [358, 835], // The Coreway shaft
  ],

  // ── Sylvanas Windrunner ──
  'sylvanas-windrunner/eversong-ranger-general->undercity-forsaken-birth': [
    { zoneId: 'eastern-plaguelands', uv: [0.46, 0.16] }, // Thalassian Pass
    { zoneId: 'eastern-plaguelands', uv: [0.53, 0.45] }, // Light's Shield road
    { zoneId: 'eastern-plaguelands', uv: [0.36, 0.67] }, // Crown Guard Tower
    { zoneId: 'western-plaguelands', uv: [0.71, 0.57] }, // Thondroril River bridge
    { zoneId: 'western-plaguelands', uv: [0.42, 0.67] }, // Andorhal
    { zoneId: 'tirisfal-glades', uv: [0.85, 0.69] }, // The Bulwark
  ],
  'sylvanas-windrunner/undercity-forsaken-birth->gilneas-dark-lady': [
    { zoneId: 'tirisfal-glades', uv: [0.54, 0.78] }, // South gate road
    { zoneId: 'silverpine-forest', uv: [0.54, 0.26] }, // North Silverpine road
    { zoneId: 'silverpine-forest', uv: [0.52, 0.46] }, // Sepulcher road
    { zoneId: 'silverpine-forest', uv: [0.46, 0.66] }, // South Silverpine road
    { zoneId: 'silverpine-forest', uv: [0.45, 0.84] }, // Greymane Wall
  ],
  'sylvanas-windrunner/gilneas-dark-lady->broken-shore-warchief': [
    { zoneId: 'ruins-of-gilneas', uv: [0.30, 0.65] }, // Gilneas coast
    [875, 455],
    [775, 455],
    [725, 435],
  ],
  'sylvanas-windrunner/broken-shore-warchief->teldrassil-burning': [
    [610, 380],
    [520, 325],
    [420, 295],
    [335, 290],
    { zoneId: 'ashenvale', uv: [0.55, 0.38] }, // War of the Thorns march
    { zoneId: 'darkshore', uv: [0.40, 0.34] }, // Darkshore coast
  ],
  'sylvanas-windrunner/teldrassil-burning->icecrown-shattered-sky': [
    [220, 175],
    [315, 130],
    [415, 115],
    { zoneId: 'borean-tundra', uv: [0.58, 0.75] }, // Borean landing
    { zoneId: 'icecrown', uv: [0.35, 0.75] },
  ],

  // ── Thrall: Son of Frostwolf ──
  'thrall-son-of-frostwolf/hillsbrad-durnholde->orgrimmar-new-horde': [
    { zoneId: 'hillsbrad-foothills', uv: [0.50, 0.58] }, // Southshore harbor (stolen ships)
    [900, 465],
    [865, 580],
    [750, 630],
    [600, 615],
    [455, 560],
    [355, 475], // Great Sea voyage to Kalimdor
    { zoneId: 'durotar', uv: [0.58, 0.28] }, // Durotar coast
  ],
  'thrall-son-of-frostwolf/orgrimmar-new-horde->hyjal-mortal-alliance': [
    { zoneId: 'ashenvale', uv: [0.65, 0.45] }, // Ashenvale road north
  ],
  'thrall-son-of-frostwolf/hyjal-mortal-alliance->maelstrom-world-shaman': [
    { zoneId: 'durotar', uv: [0.58, 0.28] }, // Orgrimmar harbor
    [385, 415],
    [445, 410],
  ],
  'thrall-son-of-frostwolf/maelstrom-world-shaman->khaz-algar-radiant-song': [
    [465, 560],
    [415, 695],
  ],

  // ── Anduin Wrynn ──
  'anduin-wrynn/stormwind-boy-king->pandaria-divine-bell': [
    [890, 630],
    [868, 705],
    [838, 775], // Great Sea south to Pandaria
    { zoneId: 'the-jade-forest', uv: [0.52, 0.55] }, // Jade Forest approach
  ],
  'anduin-wrynn/pandaria-divine-bell->broken-shore-shalamayne': [
    { zoneId: 'the-jade-forest', uv: [0.55, 0.38] }, // Jade Forest north coast
    [810, 710],
    [818, 605],
    [795, 505],
    [742, 448],
  ],
  'anduin-wrynn/broken-shore-shalamayne->lordaeron-siege': [
    [755, 385],
    [865, 360],
    [915, 350],
    { zoneId: 'tirisfal-glades', uv: [0.58, 0.25] }, // Tirisfal North Coast
  ],
  'anduin-wrynn/lordaeron-siege->kul-tiras-fleet': [
    { zoneId: 'tirisfal-glades', uv: [0.52, 0.30] },
    [900, 355],
    [875, 378],
  ],
  'anduin-wrynn/kul-tiras-fleet->hallowfall-light-rekindled': [
    [830, 520],
    [640, 680],
    [450, 790],
  ],

  // ── Illidan Stormrage ──
  'illidan-stormrage/maelstrom-amber-eyes->hyjal-second-well': [
    [435, 370],
    [365, 340],
    [315, 315],
  ],
  'illidan-stormrage/hyjal-second-well->felwood-skull-of-guldan': [
    [255, 305],
  ],
  'illidan-stormrage/felwood-skull-of-guldan->azsuna-vault-awakening': [
    [345, 345],
    [480, 365],
    [565, 395],
  ],
};

function resolveWaypoint(catalog, wp) {
  if (Array.isArray(wp)) return wp;
  const zone = catalog.zoneById.get(wp.zoneId);
  const region = zone ? catalog.regionById.get(zone.region) : catalog.regionById.get(wp.zoneId);
  if (!region) return null;
  if (zone?.bounds && zone.kind !== 'capital') {
    return chartPoint(localZoneChart(region, zone), ...(wp.uv || [0.5, 0.5]));
  }
  if (zone?.anchor) {
    return chartPoint(regionChart(region), ...zone.anchor);
  }
  return chartPoint(regionChart(region), ...(wp.uv || [0.5, 0.5]));
}

function lerpPt(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export function sampleSmoothRoute(controlPoints) {
  if (!Array.isArray(controlPoints) || controlPoints.length < 2) return controlPoints || [];
  // Deduplicate near-identical consecutive control points so Catmull-Rom never creates a backward hook.
  const pts = [controlPoints[0]];
  for (let i = 1; i < controlPoints.length; i++) {
    const prev = pts.at(-1);
    const cur = controlPoints[i];
    if (i === controlPoints.length - 1 || Math.hypot(cur[0] - prev[0], cur[1] - prev[1]) >= 2.5) {
      pts.push(cur);
    }
  }
  if (pts.length < 2) return controlPoints;
  if (pts.length === 2) return buildJourneyCurve(pts[0], pts[1]);

  // True centripetal Catmull-Rom spline (alpha = 0.5, Barry-Goldman): passes directly
  // through every road pass & harbor with mathematically guaranteed zero cusps or backward loops.
  const out = [];
  const knotDelta = (a, b) => Math.max(1e-3, Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5);
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    // Reflect virtual outer endpoints smoothly so boundary tangents point cleanly along the segment.
    const p0 = i > 0 ? pts[i - 1] : [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]];
    const p3 = i + 2 < pts.length ? pts[i + 2] : [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
    const t0 = 0;
    const t1 = t0 + knotDelta(p0, p1);
    const t2 = t1 + knotDelta(p1, p2);
    const t3 = t2 + knotDelta(p2, p3);
    const segDist = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const steps = Math.max(6, Math.min(24, Math.round(segDist / 10)));
    for (let s = 0; s < steps; s++) {
      const t = t1 + ((t2 - t1) * s) / steps;
      const a1 = lerpPt(p0, p1, (t - t0) / (t1 - t0));
      const a2 = lerpPt(p1, p2, (t - t1) / (t2 - t1));
      const a3 = lerpPt(p2, p3, (t - t2) / (t3 - t2));
      const b1 = lerpPt(a1, a2, (t - t0) / (t2 - t0));
      const b2 = lerpPt(a2, a3, (t - t1) / (t3 - t1));
      out.push(lerpPt(b1, b2, (t - t1) / (t2 - t1)));
    }
  }
  out.push(pts.at(-1));
  return out;
}

export function buildLegPath(catalog, tourId, fromStop, toStop, fromPoint, toPoint) {
  const key = `${tourId}/${fromStop.id}->${toStop.id}`;
  const reverseKey = `${tourId}/${toStop.id}->${fromStop.id}`;
  const raw = characterLegWaypoints[key] || (characterLegWaypoints[reverseKey] ? [...characterLegWaypoints[reverseKey]].reverse() : null);
  if (!raw?.length) return buildJourneyCurve(fromPoint, toPoint);
  const mids = raw.map(wp => resolveWaypoint(catalog, wp)).filter(Boolean);
  if (!mids.length) return buildJourneyCurve(fromPoint, toPoint);
  return sampleSmoothRoute([fromPoint, ...mids, toPoint]);
}

export function buildJourneyCurve(fromPoint, toPoint) {
  const [x1, y1] = fromPoint;
  const [x2, y2] = toPoint;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return [fromPoint, toPoint];

  // Sweeping Warcraft campaign arc: bows southward on east->west sea voyages
  // and bows on the opposite side for return legs so out-and-back routes stay legible.
  const bulge = Math.min(dist * 0.24, 92);
  const cx = (x1 + x2) / 2 + (dy / dist) * bulge;
  const cy = (y1 + y2) / 2 - (dx / dist) * bulge;
  const steps = Math.max(12, Math.min(44, Math.round(dist / 12)));

  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    points.push([
      inv * inv * x1 + 2 * inv * t * cx + t * t * x2,
      inv * inv * y1 + 2 * inv * t * cy + t * t * y2,
    ]);
  }
  return points;
}

export function sliceJourneyCurve(points, progress) {
  if (!Array.isArray(points) || points.length < 2) return { points: points || [], tip: points?.[0] || null };
  const clamped = Math.max(0, Math.min(1, progress));
  if (clamped >= 1) return { points, tip: points.at(-1) };
  if (clamped <= 0) return { points: [points[0]], tip: points[0] };

  const distances = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    distances.push(total);
  }
  if (total <= 0) return { points: [points[0]], tip: points[0] };

  const target = total * clamped;
  const sliced = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (distances[i] >= target) {
      const segLen = distances[i] - distances[i - 1];
      const frac = segLen > 0 ? (target - distances[i - 1]) / segLen : 1;
      const tip = [
        points[i - 1][0] + (points[i][0] - points[i - 1][0]) * frac,
        points[i - 1][1] + (points[i][1] - points[i - 1][1]) * frac,
      ];
      sliced.push(tip);
      return { points: sliced, tip };
    }
    sliced.push(points[i]);
  }
  return { points, tip: points.at(-1) };
}

export function characterJourneyData(catalog, tour, stopIndex = 0, currentWorld = 'azeroth') {
  if (!tour || tour.category !== 'character-saga') return null;
  const resolved = [];
  tour.stops.forEach((stop, index) => {
    const loc = resolveStopWorldPoint(catalog, tour.id, stop);
    if (!loc || loc.world !== currentWorld) return;
    resolved.push({
      index,
      stop,
      point: loc.point,
      landmark: loc.landmark,
      regionId: loc.regionId,
      kind: index === stopIndex
        ? 'current'
        : index === 0
          ? 'origin'
          : index < stopIndex
            ? 'visited'
            : 'upcoming',
    });
  });

  const legs = [];
  for (let i = 0; i < resolved.length - 1; i++) {
    const from = resolved[i];
    const to = resolved[i + 1];
    const state = to.index === stopIndex
      ? 'active'
      : to.index < stopIndex
        ? 'traveled'
        : 'upcoming';
    legs.push({
      from,
      to,
      state,
      offworldJump: to.index > from.index + 1,
      points: buildLegPath(catalog, tour.id, from.stop, to.stop, from.point, to.point),
    });
  }

  return { tour, stopIndex, nodes: resolved, legs };
}

function showPoint(project, point, width, height) {
  const [x, y, depth] = project(...point);
  return depth > 0.08 && x >= -40 && x <= width + 40 && y >= -40 && y <= height + 40
    ? [x.toFixed(1), y.toFixed(1)]
    : null;
}

function ringSymbol(kind) {
  if (kind === 'origin') {
    return '<circle class="journey-ring-rim" r="12.5"/>' +
      '<circle class="journey-ring-outer" r="10"/>' +
      '<circle class="journey-ring-recess" r="6.2"/>' +
      '<circle class="journey-ring-core" r="3.4"/>';
  }
  if (kind === 'visited') {
    return '<circle class="journey-ring-rim" r="9.8"/>' +
      '<circle class="journey-ring-outer" r="7.6"/>' +
      '<circle class="journey-ring-recess" r="4.4"/>' +
      '<circle class="journey-ring-core" r="2.3"/>';
  }
  return '<circle class="journey-ring-rim" r="7.8"/>' +
    '<circle class="journey-ring-outer" r="5.8"/>' +
    '<circle class="journey-ring-core" r="2.1"/>';
}

function crossSymbol() {
  return '<circle class="journey-x-pulse" r="19"/>' +
    '<path class="journey-x-rim" d="M-11 -11L11 11M11 -11L-11 11"/>' +
    '<path class="journey-x-body" d="M-11 -11L11 11M11 -11L-11 11"/>' +
    '<path class="journey-x-gleam" d="M-10 -10L10 10M10 -10L-10 10"/>';
}

export function characterJourneyStandaloneOverlay(state, width, height) {
  const active = state.audioTour;
  if (!active?.tour || active.tour.category !== 'character-saga') return '';
  const stop = active.tour.stops?.[active.stopIndex];
  if (!stop) return '';
  const override = characterStopLandmarks[`${active.tour.id}/${stop.id}`];
  const [u, v] = override?.uv || [0.5, 0.5];
  // Fit the standard 3:2 standalone zone artwork plate inside the viewport.
  const plateRatio = 1.5;
  const viewRatio = width / Math.max(1, height);
  const plateW = viewRatio > plateRatio ? height * plateRatio : width;
  const plateH = viewRatio > plateRatio ? height : width / plateRatio;
  const left = (width - plateW) / 2;
  const top = (height - plateH) / 2;
  const x = (left + plateW * u).toFixed(1);
  const y = (top + plateH * v).toFixed(1);
  const chapter = active.stopIndex + 1;
  const landmark = override?.landmark || stop.placeName;
  const labelText = `Chapter ${chapter}: ${stop.title} (${landmark})`;
  const badge = `<g class="journey-chapter-badge" transform="translate(0,23)">` +
    `<rect x="-9.5" y="-7.5" width="19" height="15" rx="7.5"/>` +
    `<text y="3.5" text-anchor="middle">${chapter}</text>` +
    '</g>';
  return `<g class="character-journey-layer" data-tour="${escape(active.tour.id)}">` +
    `<g class="map-target journey-stop is-current" data-action="tour-stop" data-id="${active.stopIndex}" ` +
    `transform="translate(${x},${y})" role="button" tabindex="0" aria-label="${escape(labelText)}">` +
    `<title>${escape(labelText)}</title>${crossSymbol()}${badge}</g></g>`;
}

export function characterJourneyOverlay(state, project, width, height) {
  const active = state.audioTour;
  if (!active?.tour || active.tour.category !== 'character-saga') return '';
  const currentWorld = state.catalog.regionById.get(state.region)?.world || 'azeroth';
  const journey = characterJourneyData(state.catalog, active.tour, active.stopIndex, currentWorld);
  if (!journey || !journey.nodes.length) return '';

  const progress = typeof active.journeyProgress === 'number'
    ? Math.max(0, Math.min(1, active.journeyProgress))
    : 1;
  const traveling = progress < 0.98;
  const fromStopIndex = Number.isInteger(active.fromStopIndex) ? active.fromStopIndex : null;
  const movingBackward = traveling && fromStopIndex !== null && fromStopIndex > active.stopIndex;
  let travelerHead = '';

  const legPaths = journey.legs.map(leg => {
    if (movingBackward) {
      // Moving backward (e.g. Previous chapter): keep legs up to target solid, and smoothly retract
      // the leg leaving the previous stop back toward stopIndex so dots never draw in the wrong direction.
      if (leg.from.index >= fromStopIndex) return '';
      if (leg.from.index >= active.stopIndex && leg.to.index <= fromStopIndex) {
        const isRetractingLeg = leg.from.index === active.stopIndex || (leg.from.index < fromStopIndex && leg.to.index >= fromStopIndex);
        if (isRetractingLeg) {
          const { points: drawn, tip } = sliceJourneyCurve(leg.points, 1 - progress);
          const drawnD = drawn.length >= 2 ? visiblePath(subdividePath(drawn), project) : '';
          const tipPt = tip ? showPoint(project, tip, width, height) : null;
          if (tipPt) {
            travelerHead = `<g class="journey-traveler-head" transform="translate(${tipPt.join(',')})" aria-hidden="true">` +
              '<circle class="journey-head-halo" r="14"/>' +
              '<circle class="journey-head-rim" r="7.5"/>' +
              '<circle class="journey-head-core" r="4.6"/>' +
              '</g>';
          }
          return drawnD.includes('L')
            ? `<g class="journey-leg is-active is-drawing${leg.offworldJump ? ' is-offworld-jump' : ''}">` +
              `<path class="journey-path-rim" d="${drawnD}"/>` +
              `<path class="journey-path-dots" d="${drawnD}"/>` +
              `<path class="journey-path-gleam" d="${drawnD}"/>` +
              '</g>'
            : '';
        }
        return '';
      }
      // Legs strictly before the target stay solidly traveled.
      const d = visiblePath(subdividePath(leg.points), project);
      if (!d.includes('L')) return '';
      return `<g class="journey-leg is-traveled${leg.offworldJump ? ' is-offworld-jump' : ''}">` +
        `<path class="journey-path-rim" d="${d}"/>` +
        `<path class="journey-path-dots" d="${d}"/>` +
        `<path class="journey-path-gleam" d="${d}"/>` +
        '</g>';
    }

    // Never reveal future legs ahead of the current chapter.
    if (leg.state === 'upcoming') return '';

    if (leg.state === 'active' && traveling) {
      const { points: drawn, tip } = sliceJourneyCurve(leg.points, progress);
      const drawnD = drawn.length >= 2 ? visiblePath(subdividePath(drawn), project) : '';
      const tipPt = tip ? showPoint(project, tip, width, height) : null;
      if (tipPt) {
        travelerHead = `<g class="journey-traveler-head" transform="translate(${tipPt.join(',')})" aria-hidden="true">` +
          '<circle class="journey-head-halo" r="14"/>' +
          '<circle class="journey-head-rim" r="7.5"/>' +
          '<circle class="journey-head-core" r="4.6"/>' +
          '</g>';
      }
      return drawnD.includes('L')
        ? `<g class="journey-leg is-active is-drawing${leg.offworldJump ? ' is-offworld-jump' : ''}">` +
          `<path class="journey-path-rim" d="${drawnD}"/>` +
          `<path class="journey-path-dots" d="${drawnD}"/>` +
          `<path class="journey-path-gleam" d="${drawnD}"/>` +
          '</g>'
        : '';
    }

    const d = visiblePath(subdividePath(leg.points), project);
    if (!d.includes('L')) return '';
    const classes = [
      'journey-leg',
      `is-${leg.state}`,
      leg.offworldJump ? 'is-offworld-jump' : '',
    ].filter(Boolean).join(' ');
    return `<g class="${classes}">` +
      `<path class="journey-path-rim" d="${d}"/>` +
      `<path class="journey-path-dots" d="${d}"/>` +
      `<path class="journey-path-gleam" d="${d}"/>` +
      '</g>';
  }).join('');

  // Only show past stops (faded) and the current stop (solid X); hide future stops completely.
  const visibleNodes = journey.nodes.filter(n => n.kind !== 'upcoming');
  const ordered = [
    ...visibleNodes.filter(n => n.kind !== 'current'),
    ...visibleNodes.filter(n => n.kind === 'current'),
  ];

  const markers = ordered.map(node => {
    // Wait until the animated crimson trail arrives before stamping the X.
    if (node.kind === 'current' && progress < 0.94) return '';
    const pt = showPoint(project, node.point, width, height);
    if (!pt) return '';
    const chapter = node.index + 1;
    const labelText = `Chapter ${chapter}: ${node.stop.title} (${node.landmark})`;
    const symbol = node.kind === 'current' ? crossSymbol() : ringSymbol(node.kind);
    const badgeY = node.kind === 'current' ? 23 : node.kind === 'origin' ? 21 : 18;
    const badge = `<g class="journey-chapter-badge" transform="translate(0,${badgeY})">` +
      `<rect x="-9.5" y="-7.5" width="19" height="15" rx="7.5"/>` +
      `<text y="3.5" text-anchor="middle">${chapter}</text>` +
      '</g>';
    return `<g class="map-target journey-stop is-${node.kind}" data-action="tour-stop" data-id="${node.index}" ` +
      `transform="translate(${pt.join(',')})" role="button" tabindex="0" aria-label="${escape(labelText)}">` +
      `<title>${escape(labelText)}</title>${symbol}${badge}</g>`;
  }).join('');

  return `<g class="character-journey-layer" data-tour="${escape(active.tour.id)}">${legPaths}${markers}${travelerHead}</g>`;
}
