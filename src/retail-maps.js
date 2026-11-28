// Retail world coordinates are registered to the supplied The War Within chart.
export const retailWorldImage = new URL('./retail-world.webp', import.meta.url).href;
export const retailWorldSource = 'https://warcraft.wiki.gg/wiki/Azeroth_map';

const mapHub = 'https://gearhunter.net';
const mapHubSource = mapHub + '/api/maphub-explorer.php';
const zoneArt = mapHub + '/assets/maps/zones/';
const wiki = 'https://warcraft.wiki.gg/wiki/';
const artwork = (name) => wiki + encodeURIComponent(name.replaceAll(' ', '_') + '_map');

const regions = [
  ["kalimdor", "Kalimdor", "Western Azeroth", [.181, .56], [.050, .302, .292, .813]],
  ["eastern-kingdoms", "Eastern Kingdoms", "Eastern Azeroth", [.881, .57], [.797, .302, .960, .788]],
  ["northrend", "Northrend", "The frozen north", [.499, .15], [.374, .030, .616, .285]],
  ["pandaria", "Pandaria", "The southern continent", [.481, .819], [.381, .676, .585, .944]],
  ["broken-isles", "Broken Isles", "East of the Maelstrom", [.587, .415], [.518, .297, .654, .527]],
  ["kul-tiras", "Kul Tiras", "The Great Sea", [.715, .484], [.646, .387, .773, .576]],
  ["zandalar", "Zandalar", "The South Seas", [.543, .628], [.488, .539, .594, .717]],
  ["dragon-isles", "Dragon Isles", "Northeastern Azeroth", [.765, .226], [.670, .080, .837, .328]],
  ["khaz-algar", "Khaz Algar", "Southwest of Pandaria", [.301, .847], [.181, .760, .374, .930]],
  ["quelthalas", "Quel'Thalas", "Northern Eastern Kingdoms · Midnight", [.909, .343], [.862, .303, .943, .467]],
  ["outland", "Outland", "The shattered remains of Draenor", [.50, .50], [.08, .10, .92, .90]],
  ["draenor", "Draenor", "An alternate timeline", [.50, .50], [.08, .10, .92, .90]],
  ["argus", "Argus", "Homeworld of the eredar", [.50, .50], [.08, .10, .92, .90]],
];

const offworld = new Set(['outland', 'draenor', 'argus']);

export const retailRegions = regions.map(([id, name, subtitle, anchor, bounds]) => ({
  id, name, subtitle, anchor, bounds,
  art: artwork(name),
  ...(!offworld.has(id) ? { image: retailWorldImage, imageBounds: bounds } : { world: id })
}));

// MapHub publishes the in-game chart for each AreaTable record. Its IDs differ
// from Blizzard's UiMapIDs. Anchors are approximate and refer to the local chart.
const zoneGroups = {
  "kalimdor": [
    ["Durotar", "Zone_14_Durotar_Durotar.webp", [.53, .45]],
    ["Mulgore", "Zone_215_Mulgore_Mulgore.webp", [.38, .58]],
    ["Northern Barrens", "Zone_17_Northern_Barrens_TheBarrens.webp", [.46, .44]],
    ["Southern Barrens", "Zone_4709_Southern_Barrens_SouthernBarrens.webp", [.45, .59]],
    ["Ashenvale", "Zone_331_Ashenvale_Ashenvale.webp", [.42, .36]],
    ["Azshara", "Zone_16_Azshara_Azshara.webp", [.55, .34]],
    ["Darkshore", "Zone_148_Darkshore_Darkshore.webp", [.37, .23]],
    ["Desolace", "Zone_405_Desolace_Desolace.webp", [.33, .51]],
    ["Dustwallow Marsh", "Zone_15_Dustwallow_Marsh_Dustwallow.webp", [.51, .59]],
    ["Felwood", "Zone_361_Felwood_Felwood.webp", [.41, .27]],
    ["Feralas", "Zone_357_Feralas_Feralas.webp", [.32, .65]],
    ["Moonglade", "Zone_493_Moonglade_Moonglade.webp", [.49, .24]],
    ["Mount Hyjal", "Zone_616_Mount_Hyjal_Hyjal.webp", [.47, .31]],
    ["Stonetalon Mountains", "Zone_406_Stonetalon_Mountains_StonetalonMountains.webp", [.37, .43]],
    ["Silithus", "Zone_1377_Silithus_Silithus.webp", [.35, .76]],
    ["Tanaris", "Zone_440_Tanaris_Tanaris.webp", [.50, .77]],
    ["Teldrassil", "Zone_141_Teldrassil_Teldrassil.webp", [.33, .10]],
    ["Thousand Needles", "Zone_400_Thousand_Needles_ThousandNeedles.webp", [.47, .69]],
    ["Un'Goro Crater", "Zone_490_UnGoro_Crater_UnGoroCrater.webp", [.43, .75]],
    ["Uldum", "Zone_5034_Uldum_Uldum.webp", [.40, .85]],
    ["Winterspring", "Zone_618_Winterspring_Winterspring.webp", [.52, .25]],
    ["Azuremyst Isle", "Zone_3524_Azuremyst_Isle_AzuremystIsle.webp", [.12, .25]],
    ["Bloodmyst Isle", "Zone_3525_Bloodmyst_Isle_BloodmystIsle.webp", [.12, .18]],
    ["Orgrimmar", "Zone_1637_Orgrimmar_Orgrimmar.webp", [.55, .39], "capital"],
    ["Thunder Bluff", "Zone_1638_Thunder_Bluff_ThunderBluff.webp", [.37, .54], "capital"],
    ["Darnassus", "Zone_1657_Darnassus_Darnassus.webp", [.29, .10], "capital"],
    ["The Exodar", "Zone_3557_The_Exodar_TheExodar.webp", [.10, .27], "capital"],
  ],
  "eastern-kingdoms": [
    ["Arathi Highlands", "Zone_45_Arathi_Highlands_ArathiHighlands.webp", [.59, .39]],
    ["Badlands", "Zone_3_Badlands_Badlands.webp", [.70, .62]],
    ["Blasted Lands", "Zone_4_Blasted_Lands_BlastedLands.webp", [.75, .82]],
    ["Burning Steppes", "Zone_46_Burning_Steppes_BurningSteppes.webp", [.59, .68]],
    ["Deadwind Pass", "Zone_41_Deadwind_Pass_DeadwindPass.webp", [.62, .78]],
    ["Dun Morogh", "Zone_1_Dun_Morogh_DunMorogh.webp", [.56, .58]],
    ["Duskwood", "Zone_10_Duskwood_Duskwood.webp", [.52, .78]],
    ["Eastern Plaguelands", "Zone_139_Eastern_Plaguelands_EasternPlaguelands.webp", [.72, .26]],
    ["Elwynn Forest", "Zone_12_Elwynn_Forest_ElwynnForest.webp", [.54, .73]],
    ["Hillsbrad Foothills", "Zone_267_Hillsbrad_Foothills_HillsbradFoothills.webp", [.45, .36]],
    ["The Hinterlands", "Zone_47_The_Hinterlands_TheHinterlands.webp", [.62, .32]],
    ["Loch Modan", "Zone_38_Loch_Modan_LochModan.webp", [.67, .57]],
    ["Northern Stranglethorn", "Zone_33_Northern_Stranglethorn_StranglethornJungle.webp", [.49, .86]],
    ["The Cape of Stranglethorn", "Zone_5287_The_Cape_of_Stranglethorn_TheCapeOfStranglethorn.webp", [.48, .94]],
    ["Redridge Mountains", "Zone_44_Redridge_Mountains_RedridgeMountains.webp", [.66, .74]],
    ["Ruins of Gilneas", "Zone_4706_Ruins_of_Gilneas_RuinsofGilneas.webp", [.37, .42]],
    ["Gilneas City", "Zone_10489_Gilneas_City_GilneasCity.webp", [.38, .45], "capital"],
    ["Searing Gorge", "Zone_51_Searing_Gorge_SearingGorge.webp", [.58, .63]],
    ["Silverpine Forest", "Zone_130_Silverpine_Forest_SilverpineForest.webp", [.39, .33]],
    ["Swamp of Sorrows", "Zone_8_Swamp_of_Sorrows_SwampofSorrows.webp", [.73, .77]],
    ["Tirisfal Glades", "Zone_85_Tirisfal_Glades_TirisfalGlades.webp", [.43, .25]],
    ["Twilight Highlands", "Zone_4922_Twilight_Highlands_TwilightHighlands.webp", [.76, .51]],
    ["Westfall", "Zone_40_Westfall_Westfall.webp", [.42, .76]],
    ["Wetlands", "Zone_11_Wetlands_Wetlands.webp", [.60, .49]],
    ["Western Plaguelands", "Zone_28_Western_Plaguelands_WesternPlaguelands.webp", [.56, .26]],
    ["Tol Barad", "Zone_5095_Tol_Barad_TolBarad.webp", [.19, .52]],
    ["Tol Barad Peninsula", "Zone_5389_Tol_Barad_Peninsula_TolBaradDailyArea.webp", [.19, .47]],
    ["Stormwind City", "Zone_1519_Stormwind_City_StormwindCity.webp", [.44, .72], "capital"],
    ["Ironforge", "Zone_1537_Ironforge_Ironforge.webp", [.58, .56], "capital"],
    ["Undercity", "Zone_1497_Undercity_Undercity.webp", [.47, .27], "capital"],
    ["Darkmoon Island", "Zone_5861_Darkmoon_Island_DarkmoonFaireIsland.webp"],
    ["Founder's Point", "Zone_16105_Founders_Point_ElwynnNeighborhood.webp"],
  ],
  "northrend": [
    ["Borean Tundra", "Zone_3537_Borean_Tundra_BoreanTundra.webp", [.20, .66]],
    ["Dragonblight", "Zone_65_Dragonblight_Dragonblight.webp", [.47, .66]],
    ["Grizzly Hills", "Zone_394_Grizzly_Hills_GrizzlyHills.webp", [.72, .66]],
    ["Howling Fjord", "Zone_495_Howling_Fjord_HowlingFjord.webp", [.79, .81]],
    ["Icecrown", "Zone_210_Icecrown_Icecrown.webp", [.39, .28]],
    ["Sholazar Basin", "Zone_3711_Sholazar_Basin_SholazarBasin.webp", [.23, .42]],
    ["The Storm Peaks", "Zone_67_The_Storm_Peaks_TheStormPeaks.webp", [.63, .29]],
    ["Zul'Drak", "Zone_66_ZulDrak_ZulDrak.webp", [.73, .48]],
    ["Wintergrasp", "Zone_4197_Wintergrasp_Wintergrasp.webp", [.33, .56]],
    ["Crystalsong Forest", "Zone_2817_Crystalsong_Forest_CrystalsongForest.webp", [.52, .49]],
    ["Hrothgar's Landing", "Zone_4742_Hrothgars_Landing_HrothgarsLanding.webp", [.47, .12]],
  ],
  "pandaria": [
    ["The Jade Forest", "Zone_5785_The_Jade_Forest_TheJadeForest.webp", [.75, .42]],
    ["Valley of the Four Winds", "Zone_5805_Valley_of_the_Four_Winds_ValleyoftheFourWinds.webp", [.49, .54]],
    ["Kun-Lai Summit", "Zone_5841_Kun-Lai_Summit_KunLaiSummit.webp", [.45, .29]],
    ["Townlong Steppes", "Zone_5842_Townlong_Steppes_TownlongWastes.webp", [.26, .37]],
    ["Vale of Eternal Blossoms", "Zone_5840_Vale_of_Eternal_Blossoms_ValeofEternalBlossoms.webp", [.47, .43]],
    ["Krasarang Wilds", "Zone_6134_Krasarang_Wilds_Krasarang.webp", [.52, .70]],
    ["Dread Wastes", "Zone_6138_Dread_Wastes_DreadWastes.webp", [.31, .54]],
    ["The Veiled Stair", "Zone_6006_The_Veiled_Stair_TheVeiledStair.webp", [.59, .42]],
    ["Isle of Thunder", "Zone_6507_Isle_of_Thunder_IsleoftheThunderKing.webp", [.17, .25]],
    ["Isle of Giants", "Zone_6661_Isle_of_Giants_IsleOfGiants.webp", [.51, .14]],
    ["Timeless Isle", "Zone_6757_Timeless_Isle_TimelessIsle.webp", [.85, .58]],
    ["Shrine of Two Moons", "Zone_6141_Shrine_of_Two_Moons_ShrineofTwoMoons.webp", [.50, .39], "capital"],
  ],
  "broken-isles": [
    ["Azsuna", "Zone_7334_Azsuna_Azsuna.webp", [.25, .61]],
    ["Stormheim", "Zone_7541_Stormheim_Stormheim.webp", [.75, .33]],
    ["Val'sharah", "Zone_7558_Valsharah_Valsharah.webp", [.33, .34]],
    ["Broken Shore", "Zone_7543_Broken_Shore_BrokenShore.webp", [.66, .69]],
    ["Highmountain", "Zone_7503_Highmountain_Highmountain.webp", [.51, .25]],
    ["Suramar", "Zone_7637_Suramar_Suramar.webp", [.56, .46]],
    ["Eye of Azshara", "Zone_7578_Eye_of_Azshara_AszunaDungeonExterior.webp", [.50, .83]],
    ["Dalaran (Broken Isles)", "Zone_7502_Dalaran_Dalaran70.webp", [.45, .65], "capital", "dalaran-broken-isles"],
    ["Thunder Totem", "Zone_7731_Thunder_Totem_ThunderTotem.webp", [.51, .29], "hub"],
  ],
  "kul-tiras": [
    ["Tiragarde Sound", "Zone_8567_Tiragarde_Sound_Tiragarde.webp", [.57, .53]],
    ["Drustvar", "Zone_8721_Drustvar_Drustvar.webp", [.34, .69]],
    ["Stormsong Valley", "Zone_9042_Stormsong_Valley_StormsongValley.webp", [.56, .29]],
    ["Boralus", "Zone_8568_Boralus_KulTirasCapital.webp", [.65, .40], "capital"],
    ["Mechagon Island", "Zone_10290_Mechagon_MechagonIsland.webp", [.24, .19]],
  ],
  "zandalar": [
    ["Zuldazar", "Zone_8499_Zuldazar_Zuldazar.webp", [.60, .69]],
    ["Nazmir", "Zone_8500_Nazmir_Nazmir.webp", [.59, .29]],
    ["Vol'dun", "Zone_8501_Voldun_Voldun.webp", [.30, .36]],
    ["Dazar'alor", "Zone_8670_Dazaralor_Dazaralor.webp", [.60, .63], "capital"],
  ],
  "dragon-isles": [
    ["The Waking Shores", "Zone_13644_The_Waking_Shores_TheWakingShores.webp", [.46, .31]],
    ["Ohn'ahran Plains", "Zone_13645_Ohnahran_Plains_OhnahranPlains.webp", [.42, .51]],
    ["The Azure Span", "Zone_13646_The_Azure_Span_DragonIslesZone3.webp", [.48, .73]],
    ["Thaldraszus", "Zone_13647_Thaldraszus_Thaldraszus.webp", [.68, .54]],
    ["The Forbidden Reach", "Zone_14433_The_Forbidden_Reach_TheForbiddenReachDragonIsles.webp", [.65, .17]],
    ["Valdrakken", "Zone_13862_Valdrakken_Valdrakken.webp", [.61, .50], "capital"],
    ["Amirdrassil", "Zone_15105_Amirdrassil_AmirdrassilDragonIsles.webp", [.24, .42]],
    ["The Emerald Dream", "Zone_14969_Amirdrassil_Amirdrassil.webp"],
    ["Zaralek Cavern", "Zone_14022_Zaralek_Cavern_Underground.webp"],
  ],
  "khaz-algar": [
    ["Isle of Dorn", "Zone_14717_Isle_of_Dorn_11Zone1.webp", [.49, .51]],
    ["Dornogal", "Zone_14771_Dornogal_Dornogal.webp", [.50, .48], "capital"],
    ["The Ringing Deeps", "Zone_14795_The_Ringing_Deeps_11Zone2.webp"],
    ["Hallowfall", "Zone_14838_Hallowfall_11Zone3.webp"],
    ["Azj-Kahet", "Zone_14752_Azj-Kahet_AzjKahet.webp"],
    ["City of Threads", "Zone_14753_City_of_Threads_CityofThreads.webp", undefined, undefined, "hub"],
    ["Siren Isle", "Zone_10416_Siren_Isle_AbandonedMines.webp"],
    ["Undermine", "Zone_15347_Undermine_Undermine.webp"],
    ["K'aresh", "Zone_15336_Karesh_Karesh.webp"],
    ["Tazavesh, the Veiled Market", "Zone_15781_Tazavesh_the_Veiled_Market_KareshTazavesh.webp"],
  ],
  "quelthalas": [
    ["Eversong Woods", "Zone_15968_Eversong_Woods_12EversongWoodsEasternKingdoms.webp", [.51, .42]],
    ["Silvermoon City", "Zone_15969_Silvermoon_City_12SilvermoonEasternKingdoms.webp", [.54, .32], "capital"],
    ["Zul'Aman", "Zone_15947_ZulAman_ZulAman.webp", [.70, .61]],
    ["Isle of Quel'Danas", "Zone_16215_Isle_of_QuelDanas_12IsleOfQuelDanas.webp", [.54, .16]],
    ["Harandar", "Zone_15355_Harandar_Harandar.webp"],
    ["Voidstorm", "Zone_15458_Voidstorm_VoidstormSouth.webp"],
    ["The Coiled Isle", "Zone_16365_The_Coiled_Isle_TheCoiledIsle.webp"],
  ],
  "outland": [
    ["Hellfire Peninsula", "Zone_3483_Hellfire_Peninsula_Hellfire.webp", [.68, .48]],
    ["Zangarmarsh", "Zone_3521_Zangarmarsh_Zangarmarsh.webp", [.37, .45]],
    ["Terokkar Forest", "Zone_3519_Terokkar_Forest_TerokkarForest.webp", [.51, .67]],
    ["Nagrand", "Zone_3518_Nagrand_Nagrand.webp", [.24, .65]],
    ["Blade's Edge Mountains", "Zone_3522_Blades_Edge_Mountains_BladesEdgeMountains.webp", [.34, .30]],
    ["Netherstorm", "Zone_3523_Netherstorm_Netherstorm.webp", [.62, .23]],
    ["Shadowmoon Valley", "Zone_3520_Shadowmoon_Valley_ShadowmoonValley.webp", [.71, .76]],
    ["Shattrath City", "Zone_3703_Shattrath_City_ShattrathCity.webp", [.44, .62], "capital"],
  ],
  "draenor": [
    ["Frostfire Ridge", "Zone_6720_Frostfire_Ridge_FrostfireRidge.webp", [.33, .30]],
    ["Gorgrond", "Zone_6721_Gorgrond_Gorgrond.webp", [.54, .28]],
    ["Talador", "Zone_6662_Talador_Talador.webp", [.49, .49]],
    ["Spires of Arak", "Zone_6722_Spires_of_Arak_SpiresOfArak.webp", [.50, .72]],
    ["Shadowmoon Valley (Draenor)", "Zone_6719_Shadowmoon_Valley_ShadowmoonValleyDR.webp", [.67, .62], undefined, "shadowmoon-valley-draenor"],
    ["Nagrand (Draenor)", "Zone_6755_Nagrand_NagrandDraenor.webp", [.30, .51], undefined, "nagrand-draenor"],
    ["Tanaan Jungle", "Zone_6723_Tanaan_Jungle_TanaanJungle.webp", [.65, .46]],
    ["Ashran", "Zone_6941_Ashran_Ashran.webp", [.82, .50]],
    ["Stormshield", "Zone_7332_Stormshield_AshranAllianceFactionHub.webp", [.81, .54], "capital"],
    ["Warspear", "Zone_7333_Warspear_AshranHordeFactionHub.webp", [.80, .45], "capital"],
  ],
  "argus": [
    ["Krokuun", "Zone_8574_Krokuun_ArgusSurface.webp", [.43, .31]],
    ["Eredath (Mac'Aree)", "Zone_8701_Eredath_ArgusEredath.webp", [.60, .52]],
    ["Antoran Wastes", "Zone_8899_Antoran_Wastes_ArgusCore.webp", [.53, .74]],
    ["The Vindicaar", "Zone_8714_The_Vindicaar_ArgusExodar.webp"],
  ],
};

const zoneId = name => name.toLowerCase().replaceAll("'", '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const retailZones = Object.entries(zoneGroups).flatMap(([region, rows]) =>
  rows.map(([name, file, anchor, type, id = zoneId(name)]) => ({
    id, name, region, anchor, type, art: mapHubSource, image: zoneArt + file
  }))
);
