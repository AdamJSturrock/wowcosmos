export const zoneSources = {
  launch: "https://news.blizzard.com/en-us/article/24315820/world-of-warcraft-forever-now-live",
  foreverRegions: "https://news.blizzard.com/en-us/article/24304071/world-of-warcraft-forever-found-photos-panel-recap",
  levels: "https://forevermastery.com/en/tools/world-map",
  sourceMaps: "https://forever.azerpug.com/zones",
  foreverTerritory: "https://forever-codex.com/map/",
  classicTerritory: "https://warcraft.wiki.gg/wiki/Classic_zones",
  classicHubs: "https://news.blizzard.com/en-us/article/23156366/wow-classic-getting-around-azeroth",
  foreverHubs: "https://forevermastery.com/en/guides/wow-forever-zones",
  skyborneHubs: "https://forevermastery.com/en/guides/wow-forever-zephras-isle",
  dungeons: "https://news.blizzard.com/en-gb/article/24301455/explore-the-new-dungeons-of-world-of-warcraft-forever",
  travel: "https://www.method.gg/wow-forever/all-travel-routes-in-wow-forever-boats-zeppelins",
};

const alliance = "alliance";
const horde = "horde";
const contested = "contested";
const neutral = "neutral";
const kalimdor = "kalimdor";
const easternKingdoms = "eastern-kingdoms";
const zephrasIsle = "zephras-isle";

function mapLink(mapId, slug) {
  return `${zoneSources.sourceMaps}/${mapId}/${slug}`;
}

function hub(name, faction, x, y, options = {}) {
  const { kind = "quest", source = zoneSources.classicHubs, art } = options;
  return { name, faction, kind, x, y, source, ...(art ? { art } : {}) };
}

function capital(name, faction, x, y, mapId, slug) {
  return hub(name, faction, x, y, {
    kind: "capital",
    source: zoneSources.levels,
    art: mapLink(mapId, slug),
  });
}

function zone(region, mapId, id, name, levels, faction, terrain, x, y, hubs) {
  return { id, name, region, levels, faction, terrain, x, y, hubs, art: mapLink(mapId, id) };
}

const classicTerritory = { source: zoneSources.classicTerritory };
const foreverHub = { source: zoneSources.foreverHubs };
const skyborneHub = { source: zoneSources.skyborneHubs };
const dungeonEntrance = { kind: "landmark", source: zoneSources.dungeons };
const landmark = { kind: "landmark", source: zoneSources.classicTerritory };
const port = { kind: "port", source: zoneSources.travel };
const foreverPort = { kind: "port", source: zoneSources.foreverRegions };

// Levels follow the Forever client group-finder ranges, or Blizzard's published
// range for Zephras Isle. An empty range means the catalog has no range to show.
// Territory is a broad atlas label using Forever Codex and Classic territory
// where the Forever game retains it. It does not describe server PvP rules or the guards at a given hub.
// Both the continent centers and local marker positions are schematic.
export const zones = [
  zone(kalimdor, 1438, "teldrassil", "Teldrassil", "1–14", alliance, "forest", 310, 105, [
    capital("Darnassus", alliance, 0.31, 0.57, 1457, "darnassus"),
    hub("Dolanaar", alliance, 0.56, 0.59, classicTerritory),
    hub("Rut’theran Village", alliance, 0.48, 0.80, port),
  ]),
  zone(kalimdor, 1439, "darkshore", "Darkshore", "8–24", alliance, "coast", 425, 200, [
    hub("Auberdine", alliance, 0.33, 0.42, port),
    hub("Grove of the Ancients", neutral, 0.53, 0.69, landmark),
  ]),
  zone(kalimdor, 1450, "moonglade", "Moonglade", "", contested, "forest", 528, 125, [
    hub("Nighthaven", neutral, 0.55, 0.36),
  ]),
  zone(kalimdor, 1452, "winterspring", "Winterspring", "53–60", contested, "snow", 631, 190, [
    hub("Everlook", neutral, 0.58, 0.37),
    hub("Darkwhisper Gorge", neutral, 0.60, 0.76, foreverHub),
  ]),
  zone(kalimdor, 1448, "felwood", "Felwood", "46–60", contested, "blight", 458, 256, [
    hub("Talonbranch Glade", alliance, 0.61, 0.31, classicTerritory),
    hub("Bloodvenom Post", horde, 0.36, 0.59),
    hub("Emerald Sanctuary", neutral, 0.58, 0.74, classicTerritory),
  ]),
  zone(kalimdor, 2482, "mount-hyjal", "Mount Hyjal", "55–60", contested, "volcanic", 554, 247, [
    hub("Tainted Foothills", neutral, 0.63, 0.31, foreverHub),
    hub("Summit of Eternity", neutral, 0.52, 0.54, foreverHub),
    hub("Shrine of Aviana", neutral, 0.41, 0.70, foreverHub),
  ]),
  zone(kalimdor, 1440, "ashenvale", "Ashenvale", "18–34", contested, "forest", 496, 334, [
    hub("Astranaar", alliance, 0.36, 0.49),
    hub("Splintertree Post", horde, 0.68, 0.57),
    hub("Zoram’gar Outpost", horde, 0.20, 0.35, classicTerritory),
  ]),
  zone(kalimdor, 1447, "azshara", "Azshara", "43–60", contested, "coast", 671, 329, [
    hub("Talrendis Point", alliance, 0.26, 0.67),
    hub("Valormok", horde, 0.40, 0.43),
    hub("Blackmaw Hold", neutral, 0.47, 0.27, dungeonEntrance),
  ]),
  zone(kalimdor, 1442, "stonetalon-mountains", "Stonetalon Mountains", "13–32", contested, "grass", 393, 424, [
    hub("Stonetalon Peak", alliance, 0.36, 0.27),
    hub("Sun Rock Retreat", horde, 0.45, 0.56),
  ]),
  zone(kalimdor, 1411, "durotar", "Durotar", "1–14", horde, "desert", 642, 423, [
    capital("Orgrimmar", horde, 0.49, 0.27, 1454, "orgrimmar"),
    hub("Razor Hill", horde, 0.54, 0.52, classicTerritory),
    hub("Sen’jin Village", horde, 0.55, 0.72, classicTerritory),
  ]),
  zone(kalimdor, 1413, "the-barrens", "The Barrens", "8–30", horde, "grass", 543, 479, [
    hub("The Crossroads", horde, 0.51, 0.37),
    hub("Ratchet", neutral, 0.71, 0.48, port),
    hub("Camp Taurajo", horde, 0.46, 0.67, classicTerritory),
  ]),
  zone(kalimdor, 1443, "desolace", "Desolace", "28–44", contested, "desert", 358, 518, [
    hub("Nijel’s Point", alliance, 0.65, 0.27),
    hub("Shadowprey Village", horde, 0.31, 0.69, classicTerritory),
  ]),
  zone(kalimdor, 1412, "mulgore", "Mulgore", "1–14", horde, "grass", 485, 551, [
    capital("Thunder Bluff", horde, 0.49, 0.31, 1456, "thunder-bluff"),
    hub("Bloodhoof Village", horde, 0.52, 0.61, classicTerritory),
    hub("Skywatcher Plateau", horde, 0.32, 0.41, port),
  ]),
  zone(kalimdor, 2652, "shendralas", "Shen’dralas", "", contested, "arcane", 389, 597, [
    hub("Valley of Bones", neutral, 0.46, 0.29, { kind: "landmark", source: zoneSources.foreverRegions }),
    hub("Magram Front", neutral, 0.38, 0.53, foreverHub),
    hub("Evenshade’s Overlook", neutral, 0.66, 0.62, foreverHub),
  ]),
  zone(kalimdor, 1445, "dustwallow-marsh", "Dustwallow Marsh", "33–50", contested, "swamp", 636, 587, [
    hub("Theramore Isle", alliance, 0.73, 0.53, port),
    hub("Brackenwall Village", horde, 0.36, 0.40, classicTerritory),
    hub("Alcaz Island", neutral, 0.72, 0.25, dungeonEntrance),
  ]),
  zone(kalimdor, 1444, "feralas", "Feralas", "38–54", contested, "jungle", 335, 659, [
    hub("Feathermoon Stronghold", alliance, 0.27, 0.49, port),
    hub("Forgotten Coast", alliance, 0.43, 0.53, port),
    hub("Camp Mojache", horde, 0.70, 0.53),
  ]),
  zone(kalimdor, 1441, "thousand-needles", "Thousand Needles", "23–40", contested, "desert", 513, 665, [
    hub("Freewind Post", horde, 0.47, 0.44),
    hub("Mirage Raceway", neutral, 0.73, 0.66, classicTerritory),
  ]),
  zone(kalimdor, 1451, "silithus", "Silithus", "53–60", contested, "desert", 352, 774, [
    hub("Cenarion Hold", neutral, 0.54, 0.46),
  ]),
  zone(kalimdor, 1449, "ungoro-crater", "Un’Goro Crater", "45–60", contested, "jungle", 480, 758, [
    hub("Marshal’s Refuge", neutral, 0.51, 0.30),
    hub("Fire Plume Ridge", neutral, 0.54, 0.59, landmark),
    hub("Shaper’s Terrace", neutral, 0.47, 0.23, dungeonEntrance),
  ]),
  zone(kalimdor, 1446, "tanaris", "Tanaris", "38–54", contested, "desert", 599, 804, [
    hub("Gadgetzan", neutral, 0.49, 0.31),
    hub("Steamwheedle Port", neutral, 0.73, 0.37, foreverPort),
  ]),
  zone(easternKingdoms, 1420, "tirisfal-glades", "Tirisfal Glades", "1–14", horde, "blight", 410, 140, [
    capital("Undercity", horde, 0.61, 0.62, 1458, "undercity"),
    hub("Brill", horde, 0.54, 0.38, classicTerritory),
    hub("Bandarion Keep", horde, 0.33, 0.36, foreverHub),
  ]),
  zone(easternKingdoms, 1422, "western-plaguelands", "Western Plaguelands", "48–60", contested, "blight", 536, 158, [
    hub("Chillwind Camp", alliance, 0.44, 0.71),
    hub("The Bulwark", horde, 0.26, 0.52, classicTerritory),
  ]),
  zone(easternKingdoms, 1423, "eastern-plaguelands", "Eastern Plaguelands", "53–60", contested, "blight", 663, 158, [
    hub("Light’s Hope Chapel", neutral, 0.72, 0.55),
    hub("Tyr’s Hand", neutral, 0.69, 0.74, landmark),
  ]),
  zone(easternKingdoms, 1421, "silverpine-forest", "Silverpine Forest", "8–24", horde, "forest", 389, 235, [
    hub("The Sepulcher", horde, 0.45, 0.46),
    hub("Shadowfang Keep", neutral, 0.46, 0.69, landmark),
  ]),
  zone(easternKingdoms, 1416, "alterac-mountains", "Alterac Mountains", "28–44", contested, "snow", 484, 247, [
    hub("Dalaran", alliance, 0.26, 0.52, port),
    hub("Ruins of Alterac", neutral, 0.55, 0.41, landmark),
  ]),
  zone(easternKingdoms, 1425, "the-hinterlands", "The Hinterlands", "38–54", contested, "forest", 622, 263, [
    hub("Aerie Peak", alliance, 0.31, 0.46),
    hub("Revantusk Village", horde, 0.75, 0.68),
  ]),
  zone(easternKingdoms, 1424, "hillsbrad-foothills", "Hillsbrad Foothills", "18–34", contested, "grass", 454, 333, [
    hub("Southshore", alliance, 0.48, 0.70, foreverPort),
    hub("Tarren Mill", horde, 0.59, 0.33),
  ]),
  zone(easternKingdoms, 1417, "arathi-highlands", "Arathi Highlands", "28–44", contested, "grass", 590, 345, [
    hub("Refuge Pointe", alliance, 0.46, 0.51),
    hub("Hammerfall", horde, 0.71, 0.41),
  ]),
  zone(easternKingdoms, 1437, "wetlands", "Wetlands", "18–34", contested, "swamp", 500, 402, [
    hub("Menethil Harbor", alliance, 0.24, 0.56, port),
    hub("Whelgar’s Excavation", neutral, 0.49, 0.57, dungeonEntrance),
  ]),
  zone(easternKingdoms, 1426, "dun-morogh", "Dun Morogh", "1–14", alliance, "snow", 495, 470, [
    capital("Ironforge", alliance, 0.60, 0.34, 1455, "ironforge"),
    hub("Kharanos", alliance, 0.47, 0.56, classicTerritory),
    hub("Coldridge Valley", alliance, 0.32, 0.68, classicTerritory),
  ]),
  zone(easternKingdoms, 1432, "loch-modan", "Loch Modan", "8–24", alliance, "forest", 619, 446, [
    hub("Thelsamar", alliance, 0.37, 0.51),
    hub("Farstrider Lodge", alliance, 0.68, 0.69, classicTerritory),
  ]),
  zone(easternKingdoms, 1427, "searing-gorge", "Searing Gorge", "43–60", contested, "volcanic", 515, 519, [
    hub("Thorium Point", neutral, 0.40, 0.34),
    hub("Blackrock Mountain", neutral, 0.40, 0.73, landmark),
  ]),
  zone(easternKingdoms, 1418, "badlands", "Badlands", "33–50", contested, "desert", 644, 518, [
    hub("Kargath", horde, 0.25, 0.55),
    hub("Uldaman", neutral, 0.47, 0.26, landmark),
  ]),
  zone(easternKingdoms, 1428, "burning-steppes", "Burning Steppes", "48–60", contested, "volcanic", 529, 569, [
    hub("Morgan’s Vigil", alliance, 0.71, 0.65),
    hub("Flame Crest", horde, 0.62, 0.36),
    hub("Blackrock Mountain", neutral, 0.30, 0.40, landmark),
  ]),
  zone(easternKingdoms, 1429, "elwynn-forest", "Elwynn Forest", "1–14", alliance, "forest", 415, 610, [
    capital("Stormwind City", alliance, 0.32, 0.38, 1453, "stormwind-city"),
    hub("Stormwind Harbor", alliance, 0.22, 0.30, foreverPort),
    hub("Goldshire", alliance, 0.48, 0.60, classicTerritory),
    hub("Northshire Abbey", alliance, 0.54, 0.38, classicTerritory),
  ]),
  zone(easternKingdoms, 1433, "redridge-mountains", "Redridge Mountains", "13–30", contested, "grass", 539, 626, [
    hub("Lakeshire", alliance, 0.32, 0.50),
    hub("Stonewatch Keep", neutral, 0.68, 0.59, landmark),
  ]),
  zone(easternKingdoms, 2548, "riverglades", "Riverglades", "33–54", contested, "grass", 665, 610, [
    hub("Rog’mar", horde, 0.59, 0.45, foreverHub),
    hub("Farholde Keep", alliance, 0.61, 0.75, foreverHub),
    hub("Powderfuse Port", neutral, 0.79, 0.53, foreverPort),
    hub("Krol’dok Stronghold", neutral, 0.39, 0.36, dungeonEntrance),
  ]),
  zone(easternKingdoms, 1436, "westfall", "Westfall", "8–24", alliance, "grass", 326, 688, [
    hub("Sentinel Hill", alliance, 0.50, 0.53),
    hub("Moonbrook", neutral, 0.43, 0.71, classicTerritory),
  ]),
  zone(easternKingdoms, 1431, "duskwood", "Duskwood", "18–34", contested, "forest", 439, 695, [
    hub("Darkshire", alliance, 0.71, 0.46),
    hub("Raven Hill", neutral, 0.27, 0.52, classicTerritory),
  ]),
  zone(easternKingdoms, 1430, "deadwind-pass", "Deadwind Pass", "", contested, "blight", 534, 705, [
    hub("Karazhan", neutral, 0.55, 0.65, landmark),
  ]),
  zone(easternKingdoms, 1435, "swamp-of-sorrows", "Swamp of Sorrows", "33–50", contested, "swamp", 637, 699, [
    hub("Stonard", horde, 0.48, 0.55),
    hub("Temple of Atal’Hakkar", neutral, 0.66, 0.52, landmark),
  ]),
  zone(easternKingdoms, 1419, "blasted-lands", "Blasted Lands", "43–60", contested, "desert", 614, 787, [
    hub("Nethergarde Keep", alliance, 0.640, 0.154),
    hub("The Dark Portal", neutral, 0.588, 0.591, landmark),
  ]),
  zone(easternKingdoms, 1434, "stranglethorn-vale", "Stranglethorn Vale", "28–50", contested, "jungle", 450, 795, [
    hub("Rebel Camp", alliance, 0.47, 0.24, classicTerritory),
    hub("Grom’gol Base Camp", horde, 0.34, 0.40, port),
    hub("Booty Bay", neutral, 0.36, 0.71, port),
  ]),
  zone(zephrasIsle, 2521, "zephras-isle", "Zephras Isle", "1–12", neutral, "arcane", 500, 450, [
    hub("Thendal Village", neutral, 0.424, 0.234, skyborneHub),
    hub("Shen’dar Village", neutral, 0.453, 0.455, skyborneHub),
    hub("Valanaar Skydocks", neutral, 0.618, 0.804, { kind: "port", source: zoneSources.skyborneHubs }),
  ]),
];
