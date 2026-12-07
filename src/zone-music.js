import { instanceAliasFor, resolveInstanceForPlace } from './instances.js';

// Verified World of Warcraft in-game zone music YouTube embeds.
// Re-verify anytime with: node scripts/verify-zone-music.js
export const zoneMusic = {
  // Kalimdor
  "teldrassil": {"videoId":"lXMguMnsyak","title":"Teldrassil - Original Wow Music","channel":"Wowmusicable"},
  "darkshore": {"videoId":"tLG-rC8blFU","title":"Darkshore - Original Wow Music","channel":"Wowmusicable"},
  "moonglade": {"videoId":"MwJ65pIfamE","title":"Moonglade - Original Wow Music","channel":"Wowmusicable"},
  "winterspring": {"videoId":"S-hYpfNnlv0","title":"Winterspring - Original Wow Music","channel":"Wowmusicable"},
  "felwood": {"videoId":"Jtl_rCMQx1M","title":"Felwood - Original Wow Music","channel":"Wowmusicable"},
  "mount-hyjal": {"videoId":"d5nKTa6NbHI","title":"Mount Hyjal - Cataclysm Music","channel":"Wowmusicable"},
  "ashenvale": {"videoId":"78xB_GqLwPY","title":"Ashenvale - Original Wow Music","channel":"Wowmusicable"},
  "azshara": {"videoId":"iyc_dr9tVvA","title":"Azshara - Original Wow Music","channel":"Wowmusicable"},
  "stonetalon-mountains": {"videoId":"Jd1rlP36gv8","title":"Vanilla Stonetalon Mountains - Music & Ambience (30 minutes, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "durotar": {"videoId":"alWTyJr1Gro","title":"Durotar - Original Wow Music","channel":"Wowmusicable"},
  "the-barrens": {"videoId":"Do5s0MQvF9s","title":"The Barrens - Original Wow Music","channel":"Wowmusicable"},
  "northern-barrens": {"videoId":"u3w_pK3HM6E","title":"Mount Hyjal & Northern Barrens Tune - Cataclysm Music","channel":"Wowmusicable"},
  "southern-barrens": {"videoId":"cy32v_rf0Fc","title":"The Southern Barrens - World of Warcraft: Cataclysm (OST)","channel":"ViviVGM"},
  "desolace": {"videoId":"agf2NHPHn0I","title":"Vanilla Desolace - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "mulgore": {"videoId":"q8PqlJBeuT0","title":"Mulgore - Music & Ambience - World of Warcraft","channel":"Everness"},
  "dustwallow-marsh": {"videoId":"_hW5xQMD0gY","title":"Dustwallow Marsh - Music & Ambience | World of Warcraft","channel":"Meisio"},
  "feralas": {"videoId":"SXImOlFUGYo","title":"Feralas - Original Wow Music","channel":"Wowmusicable"},
  "thousand-needles": {"videoId":"k43reRbLrrM","title":"Thousand Needles - Original Wow Music & Pictures","channel":"Wowmusicable"},
  "silithus": {"videoId":"rzL9ZpnmSYU","title":"Silithus - Music & Ambience - World of Warcraft","channel":"Everness"},
  "ungoro-crater": {"videoId":"nlXOcybLHxc","title":"Un Goro Crater - Original Wow Music","channel":"Wowmusicable"},
  "tanaris": {"videoId":"S1qEZ7uw0iw","title":"Tanaris - Original Wow Music","channel":"Wowmusicable"},
  "uldum": {"videoId":"_SPfgK2k5NI","title":"Uldum - Cataclysm Music","channel":"Wowmusicable"},
  "azuremyst-isle": {"videoId":"fwrflawejvE","title":"Azuremyst Isle - Music & Ambience - World of Warcraft","channel":"Everness"},
  "bloodmyst-isle": {"videoId":"u6rjRnvaVUk","title":"Bloodmyst Isle - Burning Crusade Music","channel":"Wowmusicable"},
  "orgrimmar": {"videoId":"DZmGIpL-DIo","title":"Orgrimmar - Original Wow Music","channel":"Wowmusicable"},
  "thunder-bluff": {"videoId":"63hIAoiU7gY","title":"Thunder Bluff","channel":"Glenn Stafford - Topic"},
  "darnassus": {"videoId":"LYhknuaKiTo","title":"Darnassus - Original Wow Music","channel":"Wowmusicable"},
  "the-exodar": {"videoId":"u7ftCJB-90k","title":"Exodar - Burning Crusade Music","channel":"Wowmusicable"},

  // Eastern Kingdoms & Cataclysm
  "tirisfal-glades": {"videoId":"NoIIlbUpYtE","title":"Vanilla Tirisfal Glades - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "western-plaguelands": {"videoId":"E-fMhVtaYVY","title":"Vanilla Western Plaguelands - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "eastern-plaguelands": {"videoId":"FH92YwnxY3g","title":"Vanilla Eastern Plaguelands - Music & Ambience (3 hours, World of Warcraft Classic)","channel":"Meisio"},
  "silverpine-forest": {"videoId":"0AXqvt_vjcU","title":"Vanilla Silverpine Forest - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "alterac-mountains": {"videoId":"Y9Dl-IPackY","title":"Vanilla Alterac Mountains - Music & Ambience | World of Warcraft Vanilla","channel":"Meisio"},
  "the-hinterlands": {"videoId":"2Or4ULews7o","title":"The Hinterlands - Music & Ambience (1 hour, 4K, World of Warcraft Vanilla)","channel":"Meisio"},
  "hillsbrad-foothills": {"videoId":"bSz_18RVXbI","title":"Hillsbrad Foothills - Music & Ambience | World of Warcraft Vanilla","channel":"Meisio"},
  "arathi-highlands": {"videoId":"t-UOdLKYQwU","title":"Arathi Highlands - Music & Ambience | World of Warcraft","channel":"Meisio"},
  "wetlands": {"videoId":"Z_j8l1a1oQU","title":"Vanilla Wetlands Music & Ambience (3 hours, World of Warcraft Classic)","channel":"Meisio"},
  "dun-morogh": {"videoId":"7ll_i-QKM2E","title":"Vanilla Dun Morogh - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "loch-modan": {"videoId":"McmcgXM53c4","title":"Loch Modan - Music & Ambience | World of Warcraft Classic","channel":"Meisio"},
  "searing-gorge": {"videoId":"evQq8iLfCaU","title":"Searing Gorge & Blackrock Mountain - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "badlands": {"videoId":"bWr3nnslZGw","title":"Vanilla Badlands - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "burning-steppes": {"videoId":"umTGT5fMYdY","title":"Vanilla Burning Steppes - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "elwynn-forest": {"videoId":"aKKpqIw-D0A","title":"Vanilla Elwynn Forest Music & Ambience (3 hours, World of Warcraft Classic)","channel":"Meisio"},
  "redridge-mountains": {"videoId":"maL_qMkT0p0","title":"Vanilla Redridge Mountains - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "westfall": {"videoId":"_l9PxKWgFvE","title":"Westfall - Music & Ambience | World of Warcraft Classic","channel":"Meisio"},
  "duskwood": {"videoId":"ib2ft89f04Q","title":"Vanilla Duskwood - Music & Ambience (3 hours, World of Warcraft Classic)","channel":"Meisio"},
  "deadwind-pass": {"videoId":"SWwhY9AovWI","title":"Deadwind Pass - Music & Ambience (1 hour, 4K, World of Warcraft The Burning Crusade)","channel":"Meisio"},
  "swamp-of-sorrows": {"videoId":"2MdgWiy2G2E","title":"Vanilla Swamp of Sorrows - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "blasted-lands": {"videoId":"Eciydcfo2M4","title":"Vanilla Blasted Lands - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "stranglethorn-vale": {"videoId":"9fWeZxI2SDQ","title":"Vanilla Stranglethorn Vale - Music & Ambience (3 hours, World of Warcraft Classic)","channel":"Meisio"},
  "northern-stranglethorn": {"videoId":"6J8L009K_8U","title":"World of Warcraft - Northern Stranglethorn Music & Ambience - 1 Hour (OLD)","channel":"alexcordel"},
  "the-cape-of-stranglethorn": {"videoId":"ndpbN40mIMc","title":"World of Warcraft - Cape of Stranglethorn Music & Ambience - 1 Hour (OLD)","channel":"alexcordel"},
  "ruins-of-gilneas": {"videoId":"4xPAs9UWGRU","title":"Gilneas - Music & Ambience (1 hour, 4K, World of Warcraft Cataclysm)","channel":"Meisio"},
  "gilneas-city": {"videoId":"4gHg0hinKO0","title":"World of Warcraft Cataclysm - Gilneas City Music","channel":"PsycrowX9"},
  "twilight-highlands": {"videoId":"mMbz3kVjNe4","title":"Twilight Highlands - Music & Ambience | World of Warcraft Cataclysm","channel":"Meisio"},
  "tol-barad": {"videoId":"IMHBjMElgdk","title":"Tol Barad - Music & Ambience | World of Warcraft Cataclysm","channel":"Meisio"},
  "tol-barad-peninsula": {"videoId":"ATeuIJ-xNeo","title":"Cataclysm Zone Music: Tol Barad","channel":"World of Warcraft Archive"},
  "stormwind-city": {"videoId":"W78axzdHRj4","title":"Stormwind - Music & Ambience | World of Warcraft Classic","channel":"Meisio"},
  "stormwind": {"videoId":"W78axzdHRj4","title":"Stormwind - Music & Ambience | World of Warcraft Classic","channel":"Meisio"},
  "ironforge": {"videoId":"QHV_FTIm6zY","title":"Vanilla Ironforge - Music & Ambience (2 hours, World of Warcraft Classic)","channel":"Meisio"},
  "undercity": {"videoId":"HbZbmKUCtOQ","title":"Vanilla Undercity - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "darkmoon-island": {"videoId":"ROeJrLGa_NM","title":"(Old Video) Darkmoon Island - Music of WoW: Hour of Twilight","channel":"Yodragon"},
  "deepholm": {"videoId":"oDxHf1faJHs","title":"Deepholm - Music & Ambience (1 hour, 4K, World of Warcraft Cataclysm)","channel":"Meisio"},
  "vashjir": {"videoId":"OBE6ZHcLbNQ","title":"Vashj'ir Kelp Forest - Music & Ambience (1 hour, 4K, World of Warcraft Cataclysm)","channel":"Meisio"},
  "firelands": {"videoId":"C-gog7-F6-8","title":"Firelands - Music & Ambience | World of Warcraft","channel":"Meisio"},

  // Northrend & Pandaria
  "borean-tundra": {"videoId":"Lu1yIzqpUR4","title":"Borean Tundra - Music & Ambience - World of Warcraft","channel":"Everness"},
  "dragonblight": {"videoId":"DTwwIKU82xE","title":"Dragonblight - Music & Ambience - World of Warcraft","channel":"Everness"},
  "grizzly-hills": {"videoId":"pWTSK5waNs8","title":"Grizzly Hills - Music & Ambience - World of Warcraft","channel":"Everness"},
  "howling-fjord": {"videoId":"nSy5HGTWNoo","title":"Howling Fjord - Music & Ambience | World of Warcraft Wrath of the Lich King Classic","channel":"Meisio"},
  "icecrown": {"videoId":"SIkNWR6Y-CY","title":"Icecrown - Music & Ambience - World of Warcraft","channel":"Everness"},
  "sholazar-basin": {"videoId":"-3cSt5tW7YQ","title":"Sholazar Basin - Music & Ambience - World of Warcraft","channel":"Everness"},
  "the-storm-peaks": {"videoId":"C9IXUwqxIao","title":"Storm Peaks - Music & Ambience - World of Warcraft","channel":"Everness"},
  "zuldrak": {"videoId":"Sc5Oj1WgwwI","title":"Zul'Drak - Music & Ambience - World of Warcraft","channel":"Everness"},
  "wintergrasp": {"videoId":"x1d8O0E3i08","title":"Wintergrasp - Music & Ambience - World of Warcraft","channel":"Everness"},
  "crystalsong-forest": {"videoId":"wG_0NevdvzI","title":"Crystalsong Forest - Music & Ambience - World of Warcraft","channel":"Everness"},
  "hrothgars-landing": {"videoId":"9KBjjdFKKlw","title":"World of Warcraft - Hrothgar's Landing Soundtrack - Music & Ambience","channel":"alexcordel"},
  "dalaran-northrend": {"videoId":"BV7mKCgKhZY","title":"Dalaran (Northrend) - Music & Ambience - World of Warcraft","channel":"Everness"},
  "the-jade-forest": {"videoId":"nWcbYcU1eaQ","title":"Jade Forest - Music & Ambience - World of Warcraft","channel":"Everness"},
  "valley-of-the-four-winds": {"videoId":"50EOOzhovjg","title":"Valley of the Four Winds - Music & Ambience - World of Warcraft","channel":"Everness"},
  "kun-lai-summit": {"videoId":"FIeql1dS2GM","title":"Kun-Lai Summit - Music & Ambience - World of Warcraft","channel":"Everness"},
  "townlong-steppes": {"videoId":"pFy9i3niIig","title":"Townlong Steppes - Music & Ambience - World of Warcraft","channel":"Everness"},
  "vale-of-eternal-blossoms": {"videoId":"7g3R6WRN0UM","title":"Vale of Eternal Blossoms - Music & Ambience | World of Warcraft Mists of Pandaria / MoP","channel":"Meisio"},
  "krasarang-wilds": {"videoId":"73B9a2EKlcM","title":"Krasarang Wilds - Music & Ambience - World of Warcraft","channel":"Everness"},
  "dread-wastes": {"videoId":"1a2Sd_ig5EE","title":"Dread Wastes - Music & Ambience | World of Warcraft Mists of Pandaria / MoP","channel":"Meisio"},
  "the-veiled-stair": {"videoId":"MqEtcWf3ZaM","title":"The Veiled Stair Music - Mists Of Pandaria","channel":"Wowmusicable"},
  "isle-of-thunder": {"videoId":"ku4Z8GrHjIo","title":"Isle of Thunder - Music & Ambience (1 hour, 4K, World of Warcraft Mists of Pandaria)","channel":"Meisio"},
  "isle-of-giants": {"videoId":"fl01YP-EiMs","title":"World of Warcraft - Isle of Giants Soundtrack - Music & Ambience","channel":"alexcordel"},
  "timeless-isle": {"videoId":"W7F67RoC5Gg","title":"Timeless Isle - Music & Ambience | World of Warcraft Mists of Pandaria / MoP","channel":"Meisio"},
  "shrine-of-two-moons": {"videoId":"IW0T2Uh-vqE","title":"World of Warcraft - Shrine of Two Moons Soundtrack - Music & Ambience","channel":"alexcordel"},
  "the-wandering-isle": {"videoId":"bAG2wmv3kwo","title":"Wandering Isle - Music & Ambience - World of Warcraft","channel":"Everness"},

  // Outland, Draenor, Broken Isles & Argus
  "hellfire-peninsula": {"videoId":"g7XA-JvK6kg","title":"Hellfire Peninsula - Burning Crusade Music","channel":"Wowmusicable"},
  "zangarmarsh": {"videoId":"_H-vBEZdbzY","title":"Zangarmarsh - Burning Crusade Music","channel":"Wowmusicable"},
  "terokkar-forest": {"videoId":"NhcD2y-oWNk","title":"Terokkar Forest - Burning Crusade Music","channel":"Wowmusicable"},
  "nagrand": {"videoId":"JyJ9ntYLcvc","title":"Nagrand - Burning Crusade Music","channel":"Wowmusicable"},
  "blades-edge-mountains": {"videoId":"XHGMZYkbIl0","title":"Blade's Edge Mountains - Burning Crusade Music","channel":"Wowmusicable"},
  "netherstorm": {"videoId":"P6SwU3C9cyc","title":"Netherstorm - Burning Crusade Music","channel":"Wowmusicable"},
  "shadowmoon-valley": {"videoId":"jNh3mMeXA98","title":"Shadowmoon Valley - Burning Crusade Music","channel":"Wowmusicable"},
  "shattrath-city": {"videoId":"Ax0F_45-n74","title":"Shattrath - Burning Crusade Music","channel":"Wowmusicable"},
  "frostfire-ridge": {"videoId":"EpHlONJwLa8","title":"Frostfire Ridge - Music & Ambience - World of Warcraft","channel":"Everness"},
  "gorgrond": {"videoId":"HObQ7SH9zxU","title":"Gorgrond Music - Warlords Of Draenor","channel":"Wowmusicable"},
  "talador": {"videoId":"lUn0SJvnM34","title":"Talador - Music & Ambience | World of Warcraft Warlords of Draenor","channel":"Meisio"},
  "spires-of-arak": {"videoId":"RttCWIwq46o","title":"Spires of Arak - Music & Ambience - World of Warcraft","channel":"Everness"},
  "shadowmoon-valley-draenor": {"videoId":"LYy9Xk4Y_A8","title":"Shadowmoon Valley (Draenor) - Music & Ambience - World of Warcraft","channel":"Everness"},
  "nagrand-draenor": {"videoId":"0msy-ALryyw","title":"Nagrand (Draenor) - Music & Ambience - World of Warcraft","channel":"Everness"},
  "tanaan-jungle": {"videoId":"SKa2QerWtfs","title":"Tanaan Jungle Music - Patch 6.2 Warlords Of Draenor","channel":"Wowmusicable"},
  "ashran": {"videoId":"sEF9hq1IFhM","title":"Warlords of Draenor Zone Music: Ashran","channel":"World of Warcraft Archive"},
  "stormshield": {"videoId":"U-wySejlOo0","title":"Stormshield Music - Warlords Of Draenor","channel":"Wowmusicable"},
  "warspear": {"videoId":"MFSaqJFQIrU","title":"Warspear Music - Warlords Of Draenor","channel":"Wowmusicable"},
  "azsuna": {"videoId":"pByTxyom-rQ","title":"Azsuna Zone Music - World of Warcraft Legion","channel":"Wowmusicable"},
  "stormheim": {"videoId":"yKTOZ47PK08","title":"Stormheim - Music & Ambience - World of Warcraft","channel":"Everness"},
  "valsharah": {"videoId":"eAjOm-q82HU","title":"Val'shara Zone Music - World of Warcraft Legion","channel":"Wowmusicable"},
  "broken-shore": {"videoId":"8sF9uNQatPM","title":"Broken Shore Zone Music - World of Warcraft Legion","channel":"Wowmusicable"},
  "highmountain": {"videoId":"hsexLcg8ov4","title":"Highmountain Zone Music - World of Warcraft Legion","channel":"Wowmusicable"},
  "suramar": {"videoId":"ACgoXvkhlPE","title":"Suramar - Music & Ambience - World of Warcraft","channel":"Everness"},
  "eye-of-azshara": {"videoId":"XrpWwINBMmI","title":"Eye of Azshara Music - World of Warcraft Legion","channel":"Wowmusicable"},
  "dalaran-broken-isles": {"videoId":"-OuiS8lZkx4","title":"05. New Dalaran - World of Warcraft: Legion Original Soundtrack","channel":"Linean"},
  "thunder-totem": {"videoId":"MvJ_uKiZxRk","title":"Highmountain - Music & Ambience - World of Warcraft","channel":"Everness"},
  "krokuun": {"videoId":"SPkKyr6Qa10","title":"Krokuun Zone Music - World of Warcraft Legion","channel":"Wowmusicable"},
  "eredath-macaree": {"videoId":"THbHJ3b4cPg","title":"Legion Zone Music: Eredath","channel":"World of Warcraft Archive"},
  "antoran-wastes": {"videoId":"4lsDW2ihJPs","title":"Antoran Wastes Zone Music - World of Warcraft Legion","channel":"Wowmusicable"},
  "the-vindicaar": {"videoId":"FQSbJbcdbNQ","title":"Vindicaar Music - Legion Patch 7.3","channel":"Wowmusicable"},
  "antorus": {"videoId":"LdvT8ywSQh0","title":"Antorus - Music of WoW: Legion","channel":"Yodragon"},

  // Kul Tiras, Zandalar, Shadowlands, Dragon Isles, Khaz Algar & Quel’Thalas
  "tiragarde-sound": {"videoId":"M-9DXlyCFkw","title":"Tiragarde Sound - Music & Ambience - World of Warcraft","channel":"Everness"},
  "drustvar": {"videoId":"4KFZe4iUgdg","title":"Drustvar - Music & Ambience - World of Warcraft","channel":"Everness"},
  "stormsong-valley": {"videoId":"PUjppj_mTzI","title":"Stormsong Valley","channel":"Derek Duke - Topic"},
  "boralus": {"videoId":"K3hjVijzrtM","title":"Boralus - Music & Ambience - World of Warcraft","channel":"Everness"},
  "mechagon-island": {"videoId":"yMkbKZWDkqg","title":"Mechagon Island - Music & Ambience - World of Warcraft","channel":"Everness"},
  "zuldazar": {"videoId":"YfWBF-WhRMM","title":"Zuldazar - Music & Ambience (1 hour, 4K, World of Warcraft Battle for Azeroth aka BfA)","channel":"Meisio"},
  "nazmir": {"videoId":"SaQTHqYcrs0","title":"Nazmir - Music & Ambience (1 hour, 4K, World of Warcraft Battle for Azeroth aka BfA)","channel":"Meisio"},
  "voldun": {"videoId":"NGuccBwxqAk","title":"Vol'dun - Music & Ambience - World of Warcraft","channel":"Everness"},
  "dazaralor": {"videoId":"7JMm6b-Zi_s","title":"Dazar'alor - Music & Ambience - World of Warcraft","channel":"Everness"},
  "oribos": {"videoId":"DMAm2Ozz0z8","title":"Oribos - Music & Ambience - World of Warcraft","channel":"Everness"},
  "bastion": {"videoId":"skLxajC4nyk","title":"Bastion - Music & Ambience | World of Warcraft Shadowlands","channel":"Meisio"},
  "maldraxxus": {"videoId":"YYT83lM47yk","title":"Maldraxxus - Music & Ambience | World of Warcraft Shadowlands","channel":"Meisio"},
  "ardenweald": {"videoId":"OwmMI3TjXj0","title":"Ardenweald - Music & Ambience | World of Warcraft Shadowlands","channel":"Meisio"},
  "revendreth": {"videoId":"zkH-vxrB58w","title":"Revendreth - Music & Ambience | World of Warcraft Shadowlands","channel":"Meisio"},
  "the-maw": {"videoId":"gvcFcZDhg-I","title":"The Maw - Music & Ambience | World of Warcraft Shadowlands","channel":"Meisio"},
  "korthia": {"videoId":"t_Z75KVAl4Y","title":"Korthia - Music & Ambience | World of Warcraft Shadowlands","channel":"Meisio"},
  "zereth-mortis": {"videoId":"obvyuEj7oSU","title":"Zereth Mortis Music (Complete) - World of Warcraft Shadowlands","channel":"Wowmusicable"},
  "the-waking-shores": {"videoId":"NYSBbg7zMy0","title":"The Waking Shores - Music & Ambience | World of Warcraft Dragonflight","channel":"Meisio"},
  "ohnahran-plains": {"videoId":"88K3Qx7CKlI","title":"Ohn'ahran Plains - Music & Ambience | World of Warcraft Dragonflight","channel":"Meisio"},
  "the-azure-span": {"videoId":"RcG4d-tCxNw","title":"Azure Span - Music & Ambience | World of Warcraft Dragonflight","channel":"Meisio"},
  "thaldraszus": {"videoId":"7UGqyi_QpZk","title":"Thaldraszus - Music & Ambience | World of Warcraft Dragonflight","channel":"Meisio"},
  "the-forbidden-reach": {"videoId":"n21druQJ6Rk","title":"The Forbidden Reach - Music & Ambience | World of Warcraft Dragonflight","channel":"Meisio"},
  "valdrakken": {"videoId":"lpUjqmAxT9I","title":"Valdrakken - Music & Ambience | World of Warcraft Dragonflight","channel":"Meisio"},
  "amirdrassil": {"videoId":"wPisw2D6KiY","title":"Emerald Dream - Music & Ambience | World of Warcraft","channel":"Meisio"},
  "zaralek-cavern": {"videoId":"Fb2K1KCXzUs","title":"Zaralek Cavern - Music & Ambience | World of Warcraft 10.1 Embers of Neltharion","channel":"Meisio"},
  "isle-of-dorn": {"videoId":"o3EK5IUvVCY","title":"Isle of Dorn - Music & Ambience | World of Warcraft The War Within","channel":"Meisio"},
  "dornogal": {"videoId":"Deqj0pD0Fv8","title":"Dornogal - Music & Ambience | World of Warcraft The War Within","channel":"Meisio"},
  "the-ringing-deeps": {"videoId":"SbIUzsnVtpI","title":"The Ringing Deeps - Music & Ambience | World of Warcraft The War Within","channel":"Meisio"},
  "hallowfall": {"videoId":"rlpKEcU8Sno","title":"Hallowfall - Music & Ambience | World of Warcraft The War Within","channel":"Meisio"},
  "azj-kahet": {"videoId":"SMQXIGc3PJs","title":"Azj-Kahet - Music & Ambience | World of Warcraft The War Within","channel":"Meisio"},
  "hub": {"videoId":"s5_RY4UffL4","title":"City of Threads Music - WoW The War Within","channel":"Muiscal"},
  "undermine": {"videoId":"AFZbLBV4nyw","title":"Undermine - Music & Ambience | World of Warcraft The War Within","channel":"Meisio"},
  "siren-isle": {"videoId":"VTaqbq2S140","title":"Siren Isle - Music & Ambience | World of Warcraft The War Within","channel":"Meisio"},
  "eversong-woods": {"videoId":"uTLVWooy2kc","title":"Eversong Woods - Music & Ambience | World of Warcraft The Burning Crusade","channel":"Meisio"},
  "ghostlands": {"videoId":"2PB9qqXUbZA","title":"Ghostlands - Music & Ambience | World of Warcraft The Burning Crusade","channel":"Meisio"},
  "silvermoon-city": {"videoId":"sKqmWCYaCdg","title":"Silvermoon City - Music & Ambience (1 hour, 4K, World of Warcraft The Burning Crusade)","channel":"Meisio"},
  "zulaman": {"videoId":"3VmF7pIuzMU","title":"Zul'Aman - Music & Ambience - World of Warcraft","channel":"Everness"},
  "isle-of-queldanas": {"videoId":"8nA2nmgAATc","title":"Isle of Quel'Danas & Sunwell - Music & Ambience | World of Warcraft The Burning Crusade / TBC","channel":"Meisio"},

  // ── Dungeons, Raids & Realm Soundtracks ──────────────────────────────
  "caverns-of-time": {"videoId":"OMRI8tY_uuk","title":"Caverns of Time - Music & Ambience - World of Warcraft","channel":"Everness"},
  "nazjatar": {"videoId":"DfshvcEA3_k","title":"Nazjatar and Zin-Azshari - Music & Ambience (1 hour, 4K, World of Warcraft Battle for Azeroth)","channel":"Meisio"},
  "karesh": {"videoId":"eH9qQh4CWDk","title":"K'aresh - Music & Ambience | World of Warcraft The War Within / TWW","channel":"Meisio"},
  "harandar": {"videoId":"T8cY6gxSyGE","title":"Harandar - Music of WoW: Midnight","channel":"Yodragon"},
  "predacea": {"videoId":"py11QtWMJnw","title":"Voidstorm - Music of WoW: Midnight","channel":"Yodragon"},
  "quelthalas": {"videoId":"XbrDyKrNj6k","title":"Eversong Woods / Quel'Thalas - Music of WoW: Midnight","channel":"Yodragon"},
  "emerald-dream": {"videoId":"wPisw2D6KiY","title":"Emerald Dream - Music & Ambience | World of Warcraft","channel":"Meisio"},
  "molten-core": {"videoId":"zBZ5g4n9BrU","title":"Molten Core - Music & Ambience | World of Warcraft Classic","channel":"Meisio"},
  "blackwing-lair": {"videoId":"ZxO2JbMzVhM","title":"Vanilla Blackwing Lair - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "ruins-of-ahnqiraj": {"videoId":"kaZMF6pov04","title":"Ahn'Qiraj - Music & Ambience | World of Warcraft Classic","channel":"Meisio"},
  "temple-of-ahnqiraj": {"videoId":"kaZMF6pov04","title":"Ahn'Qiraj - Music & Ambience | World of Warcraft Classic","channel":"Meisio"},
  "blackrock-depths-raid": {"videoId":"zegIxRvV7Ew","title":"Blackrock Depths - Music & Ambience | World of Warcraft Classic","channel":"Meisio"},
  "naxxramas-classic": {"videoId":"EM6A9VMh0S0","title":"WoW Classic Naxxramas - Music & Ambience (1 hour, 4K, World of Warcraft Vanilla)","channel":"Meisio"},
  "zulgurub-classic": {"videoId":"QOeUVjmfwFw","title":"Vanilla Zul'Gurub - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "onyxias-lair-classic": {"videoId":"n6Jis3QZGj4","title":"Onyxia's Lair Music - WoW Classic","channel":"Muiscal"},
  "karazhan": {"videoId":"DCPCNvcicOY","title":"Karazhan - Music & Ambience | World of Warcraft The Burning Crusade","channel":"Meisio"},
  "gruuls-lair": {"videoId":"Tda_rdAezJg","title":"Gruul's Lair - World of Warcraft: The Burning Crusade (OST)","channel":"ViviVGM"},
  "magtheridons-lair": {"videoId":"EKsE18AgSas","title":"Hellfire Citadel - Music & Ambience | World of Warcraft The Burning Crusade / TBC","channel":"Meisio"},
  "serpentshrine-cavern": {"videoId":"s6Lav4UgBcc","title":"Coilfang Reservoir - Music & Ambience | World of Warcraft The Burning Crusade / TBC","channel":"Meisio"},
  "the-eye": {"videoId":"FTJvs9IafKI","title":"Tempest Keep - Music & Ambience | World of Warcraft The Burning Crusade / TBC","channel":"Meisio"},
  "battle-for-mount-hyjal": {"videoId":"rJIE8a_ranI","title":"Hyjal Summit - Burning Crusade Music","channel":"Wowmusicable"},
  "black-temple": {"videoId":"KfozYc01v7E","title":"The Black Temple - Music & Ambience | World of Warcraft The Burning Crusade","channel":"Meisio"},
  "sunwell-plateau": {"videoId":"2KFmEYDX9oc","title":"Sunwell Plateau - Burning Crusade Music","channel":"Wowmusicable"},
  "zulaman-tbc": {"videoId":"xT8N7aQ1vUM","title":"Zul'Aman - Burning Crusade Music","channel":"Wowmusicable"},
  "vault-of-archavon": {"videoId":"AtKJF93dd-w","title":"Wintergrasp - Music & Ambience | World of Warcraft Wrath of the Lich King","channel":"Meisio"},
  "naxxramas": {"videoId":"w2WE1Raeg4Y","title":"Naxxramas - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "the-obsidian-sanctum": {"videoId":"1CbookASXkU","title":"Obsidian Sanctum - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "the-eye-of-eternity": {"videoId":"tBUPA-g65jY","title":"Nexus - Music & Ambience - World of Warcraft","channel":"Everness"},
  "ulduar": {"videoId":"CvIDffM07JY","title":"Ulduar - Music & Ambience | World of Warcraft Wrath of the Lich King","channel":"Meisio"},
  "trial-of-the-crusader": {"videoId":"gSka4sTooO4","title":"Trial Of The Crusader & Champion - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "onyxias-lair": {"videoId":"n6Jis3QZGj4","title":"Onyxia's Lair Music - WoW Classic","channel":"Muiscal"},
  "icecrown-citadel": {"videoId":"UXR_GL0rhfo","title":"Icecrown Citadel - Music & Ambience | World of Warcraft Wrath of the Lich King Classic","channel":"Meisio"},
  "the-ruby-sanctum": {"videoId":"xn8D7OGu2CQ","title":"Ruby Sanctum - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "baradin-hold": {"videoId":"IMHBjMElgdk","title":"Tol Barad - Music & Ambience | World of Warcraft Cataclysm","channel":"Meisio"},
  "blackwing-descent": {"videoId":"NFTfAiKPT-s","title":"Blackwing Descent Music - WoW Cataclysm","channel":"Muiscal"},
  "the-bastion-of-twilight": {"videoId":"oVvcqjSPAHw","title":"The Bastion of Twilight Music - WoW Cataclysm","channel":"Muiscal"},
  "throne-of-the-four-winds": {"videoId":"Ph45OfLPQME","title":"Skywall - Music & Ambience - World of Warcraft","channel":"Everness"},
  "dragon-soul": {"videoId":"VtbdKtyulYc","title":"Dragon Soul - Music & Ambience | World of Warcraft Cataclysm","channel":"Meisio"},
  "mogushan-vaults": {"videoId":"9SxpzsF-GDc","title":"Mogu'shan Vaults & Palace Music - Mists Of Pandaria","channel":"Wowmusicable"},
  "heart-of-fear": {"videoId":"O8ArF7Rb_ls","title":"Heart Of Fear Music - Mists Of Pandaria","channel":"Wowmusicable"},
  "terrace-of-endless-spring": {"videoId":"bkid-WFFNL4","title":"Terrace Of Endless Spring Music - Mists Of Pandaria","channel":"Wowmusicable"},
  "throne-of-thunder": {"videoId":"9V2aZj8TVwg","title":"Throne of Thunder - Music & Ambience | World of Warcraft Mists of Pandaria / MoP","channel":"Meisio"},
  "siege-of-orgrimmar": {"videoId":"vPJUIX3Ad1M","title":"Siege Of Orgrimmar Music (Part 1/4) - World Of Warcraft Raid","channel":"Wowmusicable"},
  "highmaul": {"videoId":"w87IyGMQMHE","title":"Ogre & Highmaul Music - Warlords Of Draenor","channel":"Wowmusicable"},
  "blackrock-foundry": {"videoId":"RrDxnkD7WvQ","title":"Blackrock Foundry Music - Warlords Of Draenor","channel":"Wowmusicable"},
  "hellfire-citadel": {"videoId":"Cht0Lvi2klQ","title":"Hellfire Citadel Music - Warlords Of Draenor","channel":"Wowmusicable"},
  "the-emerald-nightmare": {"videoId":"ztz09A6IKuI","title":"Emerald Nightmare Raid Music - World of Warcraft Legion","channel":"Wowmusicable"},
  "trial-of-valor": {"videoId":"YXURw9L9n2A","title":"Halls of Valor Music - World of Warcraft Legion","channel":"Wowmusicable"},
  "the-nighthold": {"videoId":"FlpviHmqHxk","title":"Warcraft Music - Legion (Azsuna) - Nighthold Raid Music near Astromancer's Rise","channel":"Marsh Meileo"},
  "tomb-of-sargeras": {"videoId":"pCEbc9oS6Mw","title":"Tomb of Sargeras Music - Legion Patch 7.2","channel":"Wowmusicable"},
  "uldir": {"videoId":"X-tu-ucAQGo","title":"Uldir Music - Warcraft Battle for Azeroth Music","channel":"Warcraft Music | Congelatore"},
  "battle-of-dazaralor": {"videoId":"3lODbTDlv2M","title":"Jaina Raid Music (Intro) | Battle of Dazar'alor | Tides of Vengeance Music Patch 8.1","channel":"Warcraft Music | Congelatore"},
  "crucible-of-storms": {"videoId":"WoXDgRdjsV8","title":"Crucible of Storms Raid Music - Battle for Azeroth","channel":"Wowmusicable"},
  "the-eternal-palace": {"videoId":"vohYs_thO1Q","title":"Azshara's Eternal Palace Raid Music - Battle for Azeroth","channel":"Wowmusicable"},
  "nyalotha-the-waking-city": {"videoId":"WxX88vwswJg","title":"Ny'alotha the Waking City Raid Music - Battle for Azeroth","channel":"Wowmusicable"},
  "castle-nathria": {"videoId":"Fa4tbuLrnxA","title":"Castle Nathria Music- World of Warcraft Shadowlands","channel":"Wowmusicable"},
  "sanctum-of-domination": {"videoId":"4DfV9E2_kGc","title":"Sanctum of Domination Music [Complete] - World of Warcraft Shadowlands","channel":"Wowmusicable"},
  "sepulcher-of-the-first-ones": {"videoId":"uROVgampL-o","title":"Sepulcher of the First Ones Music - World of Warcraft Shadowlands","channel":"Wowmusicable"},
  "vault-of-the-incarnates": {"videoId":"fvERyY3NVtA","title":"Primalists - Music of WoW: Dragonflight","channel":"Yodragon"},
  "aberrus-the-shadowed-crucible": {"videoId":"PNEbJTwUT2E","title":"Aberrus, the Shadowed Crucible - Music of WoW Dragonflight: Embers of Neltharion","channel":"Yodragon"},
  "amirdrassil-the-dreams-hope": {"videoId":"WQCsCKxvjpE","title":"Amirdrassil Music - World of Warcraft Dragonflight","channel":"Wowmusicable"},
  "nerub-ar-palace": {"videoId":"2NnstZdj9AM","title":"Nerub-ar Palace - Music of WoW: The War Within","channel":"Yodragon"},
  "liberation-of-undermine": {"videoId":"e6YYI29EqvQ","title":"Liberation of Undermine - Music of WoW The War Within: Undermine(d)","channel":"Yodragon"},
  "manaforge-omega": {"videoId":"Q7o44304zFk","title":"Manaforge Omega - Music of WoW The War Within 11.2: Ghosts of K'aresh","channel":"Yodragon"},
  "the-dreamrift": {"videoId":"WWF5Wh046gU","title":"World of Warcraft Midnight Dreamrift Raid Combat Music","channel":"Legend Music"},
  "the-voidspire": {"videoId":"81CgUHwavcQ","title":"The Voidspire - Music of WoW: Midnight","channel":"Yodragon"},
  "march-on-queldanas": {"videoId":"NZYlewlN984","title":"March on Quel'Danas - Music of WoW: Midnight","channel":"Yodragon"},
  "sporefall": {"videoId":"3MNPcyZoLn4","title":"World Soul Cradle - Harandar | Music of WoW Midnight","channel":"Athelarius"},
  "deadmines": {"videoId":"c1Kn2XLlEOE","title":"Vanilla Deadmines - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "deadmines-dungeon": {"videoId":"c1Kn2XLlEOE","title":"Vanilla Deadmines - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "scarlet-monastery": {"videoId":"5_HO3i_RXCI","title":"Vanilla Scarlet Monastery Part 1 - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "scarlet-monastery-dungeon": {"videoId":"5_HO3i_RXCI","title":"Vanilla Scarlet Monastery Part 1 - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "scarlet-halls": {"videoId":"5_HO3i_RXCI","title":"Vanilla Scarlet Monastery Part 1 - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "scarlet-halls-dungeon": {"videoId":"5_HO3i_RXCI","title":"Vanilla Scarlet Monastery Part 1 - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "stratholme-main-gate": {"videoId":"ASn2bfv68eo","title":"Vanilla Stratholme - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "stratholme-service-entrance": {"videoId":"ASn2bfv68eo","title":"Vanilla Stratholme - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "scholomance": {"videoId":"W7r45TzG948","title":"Vanilla Scholomance - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "scholomance-dungeon": {"videoId":"W7r45TzG948","title":"Vanilla Scholomance - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "shadowfang-keep": {"videoId":"6lnwYWppkbo","title":"World Of Warcraft music  (ShadowFang)","channel":"MasterGame343"},
  "shadowfang-keep-dungeon": {"videoId":"6lnwYWppkbo","title":"World Of Warcraft music  (ShadowFang)","channel":"MasterGame343"},
  "blackrock-depths": {"videoId":"zegIxRvV7Ew","title":"Blackrock Depths - Music & Ambience | World of Warcraft Classic","channel":"Meisio"},
  "blackfathom-deeps": {"videoId":"RhYuUV4wSC8","title":"Vanilla Blackfathom Deeps - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "dire-maul-capital-gardens": {"videoId":"WIDLJomqIM4","title":"Dire Maul Music - World of Warcraft","channel":"Muiscal"},
  "dire-maul-gordok-commons": {"videoId":"WIDLJomqIM4","title":"Dire Maul Music - World of Warcraft","channel":"Muiscal"},
  "dire-maul-warpwood-quarter": {"videoId":"WIDLJomqIM4","title":"Dire Maul Music - World of Warcraft","channel":"Muiscal"},
  "gnomeregan": {"videoId":"z6AAolBpPNE","title":"Vanilla Gnomeregan - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "maraudon": {"videoId":"-Z1WH5lYGFc","title":"Vanilla Maraudon Part 1 - Music & Ambience (1 hour, 4K, World of Warcraft Classic)","channel":"Meisio"},
  "uldaman": {"videoId":"NGcK_lv9B18","title":"Uldaman 1 (Redux) - Dungeon Music","channel":"WowSoundtrackProject"},
  "wailing-caverns": {"videoId":"z7otij0rVes","title":"Wailing Caverns | 4K Music & Ambience | World of Warcraft","channel":"Gateway Realms"},
  "zulfarrak": {"videoId":"ydrfcDTLS0Y","title":"Tanaris and Zul'Farrak - Music & Ambience - World of Warcraft","channel":"Everness"},
  "the-temple-of-atalhakkar": {"videoId":"D8nth1h6z88","title":"Sunken Temple Music - WoW Classic","channel":"Muiscal"},
  "magisters-terrace": {"videoId":"BBaNoOsKaEM","title":"Sunwell Plateau and Magister's Terrace - Music & Ambience - World of Warcraft","channel":"Everness"},
  "magisters-terrace-dungeon": {"videoId":"BBaNoOsKaEM","title":"Sunwell Plateau and Magister's Terrace - Music & Ambience - World of Warcraft","channel":"Everness"},
  "auchenai-crypts": {"videoId":"dDHsrwGogto","title":"Auchindoun - Music & Ambience | World of Warcraft The Burning Crusade / TBC","channel":"Meisio"},
  "mana-tombs": {"videoId":"dDHsrwGogto","title":"Auchindoun - Music & Ambience | World of Warcraft The Burning Crusade / TBC","channel":"Meisio"},
  "sethekk-halls": {"videoId":"dDHsrwGogto","title":"Auchindoun - Music & Ambience | World of Warcraft The Burning Crusade / TBC","channel":"Meisio"},
  "shadow-labyrinth": {"videoId":"dDHsrwGogto","title":"Auchindoun - Music & Ambience | World of Warcraft The Burning Crusade / TBC","channel":"Meisio"},
  "old-hillsbrad-foothills": {"videoId":"KkfK7eBVolA","title":"Old Hillsbrad Foothills - Burning Crusade Music","channel":"Wowmusicable"},
  "black-morass": {"videoId":"kCYLsARB6QI","title":"The Black Morass - Burning Crusade Music","channel":"Wowmusicable"},
  "utgarde-keep": {"videoId":"mqvKFEFm0Aw","title":"Utgarde Keep & Pinnacle - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "utgarde-pinnacle": {"videoId":"mqvKFEFm0Aw","title":"Utgarde Keep & Pinnacle - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "culling-of-stratholme": {"videoId":"9LTwOCp37uU","title":"Culling of Stratholme - Music & Ambience | World of Warcraft Wrath of the Lich King","channel":"Meisio"},
  "the-nexus": {"videoId":"tBUPA-g65jY","title":"Nexus - Music & Ambience - World of Warcraft","channel":"Everness"},
  "the-oculus": {"videoId":"tBUPA-g65jY","title":"Nexus - Music & Ambience - World of Warcraft","channel":"Everness"},
  "halls-of-reflection": {"videoId":"qLq1ISUOcZM","title":"Halls Of Reflection - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "the-forge-of-souls": {"videoId":"vJOr_oEooWg","title":"Forge Of Souls - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "pit-of-saron": {"videoId":"tvGia_S3xaQ","title":"Pit of Saron - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "azjol-nerub": {"videoId":"DjAiJL20B7g","title":"Azjol-Nerub & The Old Kingdom - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "ahnkahet-the-old-kingdom": {"videoId":"DjAiJL20B7g","title":"Azjol-Nerub & The Old Kingdom - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "halls-of-lightning": {"videoId":"bPxuOhnj3uE","title":"Halls Of Lightning - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "halls-of-stone": {"videoId":"bPxuOhnj3uE","title":"Halls Of Lightning - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "trial-of-the-champion": {"videoId":"gSka4sTooO4","title":"Trial Of The Crusader & Champion - Wrath Of The Lich King Music","channel":"Wowmusicable"},
  "zulgurub": {"videoId":"bE89s90uzbk","title":"Zul'Gurub - Cataclysm Music","channel":"Wowmusicable"},
  "zulaman-dungeon": {"videoId":"3VmF7pIuzMU","title":"Zul'Aman - Music & Ambience - World of Warcraft","channel":"Everness"},
  "vortex-pinnacle": {"videoId":"X37cdarr0ig","title":"Vortex Pinnacle part 1 - Cataclysm Music","channel":"Wowmusicable"},
  "throne-of-the-tides": {"videoId":"GiZv_SDvIfw","title":"(Old Video) Throne of the Tides - Music of WoW: Cataclysm","channel":"Yodragon"},
  "the-stonecore": {"videoId":"kwLQH7NDCfw","title":"Deepholm and the Stonecore - Music & Ambience - World of Warcraft","channel":"Everness"},
  "end-time": {"videoId":"wTwCEQdnXfg","title":"End Time - Cataclysm Music","channel":"Wowmusicable"},
  "well-of-eternity": {"videoId":"SX7z3JMahZE","title":"Well Of Eternity - Cataclysm Music","channel":"Wowmusicable"},
  "grim-batol": {"videoId":"Eo0MxZ3PYE8","title":"Grim Batol - Cataclysm Music","channel":"Wowmusicable"},
  "halls-of-origination": {"videoId":"JWGq9cDjIhg","title":"Halls Of Origination & Lost City Of Tol'vir - Cataclysm Music","channel":"Wowmusicable"},
  "lost-city-of-the-tolvir": {"videoId":"JWGq9cDjIhg","title":"Halls Of Origination & Lost City Of Tol'vir - Cataclysm Music","channel":"Wowmusicable"},
  "temple-of-the-jade-serpent": {"videoId":"NcojSdu_NKs","title":"Temple Of The Jade Serpent Music - Mists Of Pandaria","channel":"Wowmusicable"},
  "stormstout-brewery": {"videoId":"ATiuXOIqf8I","title":"Stormstout Brewery Music - Mists Of Pandaria","channel":"Wowmusicable"},
  "shado-pan-monastery": {"videoId":"lhe8b2hK9Hc","title":"Shado-Pan Monastery Music - Mists Of Pandaria","channel":"Wowmusicable"},
  "mogushan-palace": {"videoId":"9SxpzsF-GDc","title":"Mogu'shan Vaults & Palace Music - Mists Of Pandaria","channel":"Wowmusicable"},
  "auchindoun": {"videoId":"ds0N4TZRSNE","title":"Auchindoun Music - Warlords Of Draenor","channel":"Wowmusicable"},
  "grimrail-depot": {"videoId":"gBeijVSguXk","title":"Grimrail Depot Music - World of Warcraft WARLORDS","channel":"Muiscal"},
  "skyreach": {"videoId":"G7megCMoLms","title":"Interactive World of Warcraft: Warlords of Draenor Music: Spires of Arak/Arakkoa/Skyreach","channel":"Yodragon"},
  "shadowmoon-burial-grounds": {"videoId":"_uW4f4e9L6M","title":"World of Warcraft: Shadowmoon Burial Grounds Music | Warlords of Draenor Soundtrack","channel":"Muiscal"},
  "halls-of-valor": {"videoId":"YXURw9L9n2A","title":"Halls of Valor Music - World of Warcraft Legion","channel":"Wowmusicable"},
  "maw-of-souls": {"videoId":"0yLIP_vBqsU","title":"Maw of Souls Music (Last Stand) - Warcraft Legion Music","channel":"Warcraft Music | Congelatore"},
  "court-of-stars": {"videoId":"nvt7boJzY3c","title":"Suramar City - Night Ambience (1 hour, 4K, World of Warcraft Legion)","channel":"Meisio"},
  "return-to-karazhan": {"videoId":"2Gx6xwJqZNk","title":"Karazhan Music Patch 7.1 - World of Warcraft Legion","channel":"Wowmusicable"},
  "black-rook-hold": {"videoId":"gifmFwwlSMY","title":"Laila Demon (Black Rook Hold) - World of Warcraft Legion Music","channel":"Wowmusicable"},
  "seat-of-the-triumvirate": {"videoId":"VA1f1UrXeTo","title":"The Seat of the Triumvirate Music - Legion Patch 7.3","channel":"Wowmusicable"},
  "freehold": {"videoId":"nOf_rDG9QxI","title":"Battle for Azeroth Freehold - Music & Ambience (1 hour, 4K, World of Warcraft BfA)","channel":"Meisio"},
  "waycrest-manor": {"videoId":"EC5Ibq-GCsQ","title":"Waycrest Manor Music - Battle for Azeroth Music","channel":"Wowmusicable"},
  "ataldazar": {"videoId":"eMfmmkdGPsI","title":"Atal'Dazar - World of Warcraft: Battle for Azeroth (OST)","channel":"ViviVGM"},
  "shrine-of-the-storm": {"videoId":"DpMJk5NUgTU","title":"Shrine of the Storm Music - Battle for Azeroth Music","channel":"Wowmusicable"},
  "operation-mechagon": {"videoId":"8jtrhIHM4sc","title":"Operation: Mechagon Music - Battle for Azeroth","channel":"Wowmusicable"},
  "tazavesh-the-veiled-market": {"videoId":"IQw7zLtO9K0","title":"Tazavesh Music - World of Warcraft Shadowlands","channel":"Wowmusicable"},
  "de-other-side": {"videoId":"6PFPpe8mIz8","title":"De Other Side - Music of WoW: Shadowlands","channel":"Yodragon"},
  "dawn-of-the-infinite": {"videoId":"70QKlDJtft4","title":"Dawn of the Infinite / Time Rifts - Music of WoW Dragonflight: Fractures in Time","channel":"Yodragon"},
  "priory-of-the-sacred-flame": {"videoId":"JL1dSvVsO3k","title":"Priory of the Sacred Flame - Music of WoW: The War Within","channel":"Yodragon"},
  "cinderbrew-meadery": {"videoId":"KUOuHwruQPc","title":"Cinderbrew Meadery - Music of WoW: The War Within","channel":"Yodragon"},
  "city-of-threads": {"videoId":"s5_RY4UffL4","title":"City of Threads Music - WoW The War Within","channel":"Muiscal"},
  "the-dawnbreaker": {"videoId":"t6Y-w75aJuc","title":"Arathi Memorial Music | Hallowfall Music | World of Warcraft War Within Music","channel":"Warcraft Music | Congelatore"},
  "operation-floodgate": {"videoId":"R3WqxLBKeV0","title":"The Smooth Goblin Jazz of Undermine(d) | World of Warcraft","channel":"World of Warcraft"},
  "eco-dome-aldani": {"videoId":"IwGFRg3zhlg","title":"Dimensius' Theme (Favorite Parts) - Music of WoW The War Within 11.2: Ghosts of K'aresh","channel":"Yodragon"},
  "windrunner-spire": {"videoId":"GwA35ToB0hA","title":"Windrunner Spire - Music of WoW: Midnight","channel":"Yodragon"},
  "murder-row": {"videoId":"jyOwz1tH2qI","title":"Murder Row - Music of WoW: Midnight","channel":"Yodragon"},
  "den-of-nalorakk": {"videoId":"jTupF_5LUvY","title":"Den of Nalorakk - Music of WoW: Midnight","channel":"Yodragon"},
  "maisara-caverns": {"videoId":"ttw7ottevn8","title":"Troll Combat - World of Warcraft Midnight OST","channel":"Wowhead"},
  "the-blinding-vale": {"videoId":"Oljjb_TmONk","title":"The Blinding Vale - Music of WoW: Midnight","channel":"Yodragon"},
  "nexus-point-xenas": {"videoId":"1E67y3-o7sI","title":"Nexus Point Xenas Music – WoW Midnight","channel":"Muiscal"},
  "voidscar-arena": {"videoId":"py11QtWMJnw","title":"Voidstorm - Music of WoW: Midnight","channel":"Yodragon"},

};

// Era-specific verified OST overrides for iconic zones whose music changed between
// Classic/TBC and Cataclysm, Battle for Azeroth, Legion, or Midnight.
export const eraZoneMusic = {
  "orgrimmar": {
    "retail": {"videoId":"-gjTJn4oAs8","title":"Orgrimmar - Cataclysm Music","channel":"Wowmusicable"},
  },
  "stormwind-city": {
    "retail": {"videoId":"kZeQQa2TxeI","title":"Cataclysm SoundTrack - Stormwind","channel":"Alex Filiuță"},
  },
  "darkshore": {
    "cataclysm": {"videoId":"HcZl5Q6bBsM","title":"Darkshore - Music & Ambience | World of Warcraft Cataclysm","channel":"Meisio"},
    "retail": {"videoId":"mC85RfCyja4","title":"Darkshore - Music & Ambience | World of Warcraft Battle for Azeroth / BfA","channel":"Meisio"},
  },
  "azshara": {
    "retail": {"videoId":"oMoKfFBMnRw","title":"Azshara - Music of WoW: Cataclysm","channel":"Yodragon"},
  },
  "thousand-needles": {
    "retail": {"videoId":"xYBi1RocXGY","title":"Thousand Needles - Music & Ambience | World of Warcraft Cataclysm","channel":"Meisio"},
  },
  "silithus": {
    "retail": {"videoId":"lyivyXbpts8","title":"Silithus Wound Music - Legion Patch 7.3.5","channel":"Wowmusicable"},
  },
  "westfall": {
    "retail": {"videoId":"Z2XzwEDMKw8","title":"Music of Cataclysm - Westfall","channel":"DominikaSents"},
  },
  "tanaris": {
    "retail": {"videoId":"K0qIttZLLq4","title":"Music of Cataclysm - Tanaris","channel":"DominikaSents"},
  },
  "duskwood": {
    "retail": {"videoId":"0u9VP8BACAo","title":"Cataclysm Zone Music: Duskwood","channel":"World of Warcraft Archive"},
  },
  "hillsbrad-foothills": {
    "retail": {"videoId":"lDGrR6hXFEM","title":"Hillsbrad Foothills - Music & Ambience | World of Warcraft Cataclysm","channel":"Meisio"},
  },
  "arathi-highlands": {
    "retail": {"videoId":"JPyi6_pKdpg","title":"Stromgarde Warfront Music | Arathi Highlands Warfronts Music (Complete) - Battle for Azeroth Music","channel":"Warcraft Music | Congelatore"},
  },
  "desolace": {
    "retail": {"videoId":"w5yPmlD4Mjw","title":"Desolace - Music & Ambience | World of Warcraft Cataclysm","channel":"Meisio"},
  },
  "durotar": {
    "retail": {"videoId":"h70JyTj0PCI","title":"Cataclysm Music - Durotar","channel":"henslock8"},
  },
  "mulgore": {
    "retail": {"videoId":"MJJ6Ey3oOHU","title":"Cataclysm SoundTrack - Mulgore","channel":"Alex Filiuță"},
  },
  "blasted-lands": {
    "retail": {"videoId":"8s8aOzsFDA8","title":"The Tainted Forest - Blasted Lands - World of Warcraft: Cataclysm Music","channel":"Scorpob"},
  },
  "badlands": {
    "retail": {"videoId":"sJza5Q1gdxY","title":"Cataclysm Zone Music: Badlands","channel":"World of Warcraft Archive"},
  },
  "wetlands": {
    "retail": {"videoId":"36AhRhpQiXs","title":"Wetlands - Music & Ambience | World of Warcraft Cataclysm","channel":"Meisio"},
  },
  "winterspring": {
    "retail": {"videoId":"eO4E4PoaG8E","title":"Music of Cataclysm - Winterspring","channel":"DominikaSents"},
  },
  "eversong-woods": {
    "midnight": {"videoId":"XbrDyKrNj6k","title":"Eversong Woods / Quel'Thalas - Music of WoW: Midnight","channel":"Yodragon"},
  },
  "silvermoon-city": {
    "midnight": {"videoId":"lT5tv5D2VDI","title":"Silvermoon City - Music of WoW: Midnight","channel":"Yodragon"},
  },
};

const preCataclysmExpansions = new Set(['classic', 'forever', 'burning-crusade', 'wrath']);

function directMusicForPlace(placeId, edition, expansionId) {
  if (!placeId) return null;
  if ((edition || expansionId) && Object.hasOwn(eraZoneMusic, placeId)) {
    const variants = eraZoneMusic[placeId];
    if (expansionId && Object.hasOwn(variants, expansionId)) {
      return variants[expansionId];
    }
    const isPreCataclysm = expansionId && preCataclysmExpansions.has(expansionId);
    if (edition === 'retail' && !isPreCataclysm) {
      if (Object.hasOwn(variants, 'retail')) return variants.retail;
    }
    if (edition && edition !== 'retail' && Object.hasOwn(variants, edition)) {
      return variants[edition];
    }
  }
  return Object.hasOwn(zoneMusic, placeId) ? zoneMusic[placeId] : null;
}

const musicFallbackParent = {
  'molten-front': 'firelands',
  'kelpthar-forest': 'vashjir',
  'shimmering-expanse': 'vashjir',
  'abyssal-depths': 'vashjir',
  'deaths-of-chromie': 'caverns-of-time',
  azmourne: 'caverns-of-time',
  azmerloth: 'caverns-of-time',
  'temple-of-five-dawns': 'the-wandering-isle',
  'emerald-dream-early': 'emerald-dream',
  'scorching-chasm': 'emerald-dream',
  'wellspring-of-life': 'emerald-dream',
  'eye-of-ysera': 'emerald-dream',
  'smoldering-copse': 'emerald-dream',
  'lushdream-crags': 'emerald-dream',
  'amirdrassil-in-the-dream': 'emerald-dream',
  'ancient-bough': 'emerald-dream',
  'shoreline-roots': 'emerald-dream',
  'whorlwing-basin': 'emerald-dream',
  'the-coiled-isle': 'quelthalas',
  'vaults-of-atalutek': 'quelthalas',
  val: 'predacea',
  naigtal: 'predacea',
};

export function musicForPlace(placeId, edition, expansionId) {
  if (!placeId) return null;
  const direct = directMusicForPlace(placeId, edition, expansionId);
  if (direct) return direct;
  const alias = instanceAliasFor(placeId);
  if (alias) {
    const aliasTrack = directMusicForPlace(alias.instanceId, edition, expansionId);
    if (aliasTrack) return aliasTrack;
  }
  const inst = resolveInstanceForPlace(placeId);
  if (inst) {
    const fallbackEdition = edition || (inst.expansion === 'classic' ? 'classic' : 'retail');
    const fallbackExpansion = expansionId || inst.expansion;
    if (inst.parentZone) {
      const zoneTrack = directMusicForPlace(inst.parentZone, fallbackEdition, fallbackExpansion);
      if (zoneTrack) return zoneTrack;
    }
    if (inst.parentRegion) {
      const regionTrack = directMusicForPlace(inst.parentRegion, fallbackEdition, fallbackExpansion);
      if (regionTrack) return regionTrack;
    }
  }
  const parentId = Object.hasOwn(musicFallbackParent, placeId) ? musicFallbackParent[placeId] : null;
  if (parentId) {
    const parentTrack = directMusicForPlace(parentId, edition, expansionId);
    if (parentTrack) return parentTrack;
  }
  return null;
}
