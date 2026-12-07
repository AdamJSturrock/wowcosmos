import { instanceHubById, resolveInstanceForPlace } from './instances.js';
import { deepPlaceLore } from './lore/index.js';
import { mardumSkyImage } from './worlds-sky-catalog.js';

const blizzard = id => `https://worldofwarcraft.blizzard.com/en-us/news/${id}`;
const guide = (name, id, entries) => entries.map(([key, lead, note, nearby]) =>
  [key, { lead, note, nearby: nearby || [], source: { name, url: blizzard(id) } }]);

const entries = new Map([
  ...guide('The lore of the Titans', 23973116, [
    ['worlds', 'Azeroth is one world in a much larger cosmos, where mortal worlds and other realms meet.',
      'The chart brings physical worlds and magical realms together so you can follow their connections. Positions show relationships and themes.'],
    ['azeroth', 'A world-soul slumbers beneath Azeroth’s seas and continents.',
      'The Titans shaped the young world and left keepers and vast facilities behind. Traces of their works run from Ulduar to the machinery beneath Khaz Algar.', ['the-storm-peaks', 'uldum', 'isle-of-dorn']],
  ]),
  ...guide('Getting around Azeroth', 23156366, [
    ['eastern-kingdoms', 'The Eastern Kingdoms stretch from the forests of Quel’Thalas to the jungles of Stranglethorn.',
      'Stormwind and Ironforge are joined by the Deeprun Tram. Farther south, Booty Bay’s harbor connects the continent to Kalimdor.', ['elwynn-forest', 'ironforge', 'stranglethorn-vale']],
    ['kalimdor', 'Kalimdor is home to the night elves’ ancient forests, the tauren mesas of Mulgore and the Horde’s stronghold in Durotar.',
      'The paths south through the Barrens reach the deserts of Tanaris and the gates of Ahn’Qiraj.', ['ashenvale', 'durotar', 'mulgore', 'tanaris']],
    ['elwynn-forest', 'The roads of Elwynn lead past Goldshire and the abbey at Northshire to the gates of Stormwind.',
      'This forest is the starting point of the human journey in Classic. Westfall’s open fields lie across the river to the west.', ['stormwind-city', 'stormwind', 'westfall', 'duskwood']],
    ['durotar', 'Durotar’s dry ravines and coastline surround the orc capital of Orgrimmar.',
      'Orc and troll adventurers begin their journey in this region before taking the roads into the Barrens.', ['orgrimmar', 'the-barrens', 'northern-barrens']],
    ['dun-morogh', 'Snowy Dun Morogh surrounds Ironforge, the dwarven city carved into the mountain.',
      'Cold-ridge trails connect the dwarven and gnomish starting areas to the routes through Loch Modan.', ['ironforge', 'loch-modan']],
    ['mulgore', 'Mulgore’s open grasslands give way to the mesas of Thunder Bluff, the tauren capital.',
      'The road east toward the Barrens connects the tauren heartland to the rest of Kalimdor.', ['thunder-bluff', 'the-barrens', 'southern-barrens']],
    ['tanaris', 'Gadgetzan is the crossroads of Tanaris, where sea routes and desert roads meet.',
      'Beyond the town, the Caverns of Time open onto places and events from Azeroth’s past and possible future.', ['caverns-of-time', 'ungoro-crater', 'thousand-needles']],
  ]),
  ...guide('Getting around Azeroth', 23156366, [
    ['ashenvale', 'Ashenvale is an ancient kaldorei forest on the road between Darkshore and the Barrens.',
      'Astranaar and the Horde’s outposts mark routes through contested country. The road west reaches the coast at the Zoram Strand.', ['darkshore', 'northern-barrens', 'the-barrens']],
    ['the-barrens', 'The Barrens bring travelers through the Crossroads and east to the port of Ratchet.',
      'Classic and Forever show an undivided region. The Cataclysm’s Great Divide runs between the two Barrens charts in Retail.', ['durotar', 'mulgore', 'northern-barrens', 'southern-barrens']],
    ['westfall', 'Westfall’s open fields lie west of the Elwynn Forest.',
      'The roads pass Sentinel Hill and reach Moonbrook, where the Deadmines cut into the hills.', ['elwynn-forest', 'duskwood']],
  ]),
  ...guide('Meet the Skyborne', 24302071, [
    ['zephras-isle', 'Zephras Isle is the Skyborne’s homeland in Skywall, the Elemental Plane of Air.',
      'In Forever, the island is where the Skyborne begin their journey before making their way to Azeroth.', ['kalimdor', 'eastern-kingdoms']],
  ]),
  ...guide('Burning Crusade Classic', 23608157, [
    ['blasted-lands', 'The Dark Portal stands in the scarred land once known as the Black Morass.',
      'Through the Caverns of Time, you can see the swamp as it was when Medivh first opened the gateway.', ['outland', 'draenor', 'black-morass']],
    ['outland', 'The Dark Portal opens onto the surviving fragments of Draenor.',
      'Beyond the infernal front at Hellfire Peninsula lie the marshes of Zangarmarsh and the grasslands of Nagrand. Shattrath shelters refugees from the shattered world.', ['hellfire-peninsula', 'zangarmarsh', 'nagrand', 'shattrath-city']],
    ['hellfire-peninsula', 'At the far end of the Dark Portal, Hellfire Peninsula is the first line of defense in Outland.',
      'Hellfire Citadel commands the center of the region. The Alliance and Horde make their own footholds at Honor Hold and Thrallmar.', ['blasted-lands', 'outland', 'zangarmarsh']],
    ['zangarmarsh', 'Giants among the fungi rise over the wetlands west of Hellfire Peninsula.',
      'The reservoirs and marshes change the routes through Outland. Coilfang Reservoir lies beneath Serpent Lake.', ['hellfire-peninsula', 'nagrand', 'terokkar-forest']],
    ['nagrand', 'Nagrand’s sweeping plains and islands of floating rock preserve a glimpse of unshattered Draenor.',
      'Look for the contrast with the alternate-timeline Nagrand, where the Warsong still range across the same landscape.', ['nagrand-draenor', 'shattrath-city']],
  ]),
  ...guide('Wrath Classic zone guide', 23816544, [
    ['northrend', 'Northrend is the northern continent where the campaign against the Lich King unfolds.',
      'Adventurers land on opposite coasts in Borean Tundra and Howling Fjord, then work toward the Scourge’s stronghold in Icecrown.', ['borean-tundra', 'howling-fjord', 'dragonblight', 'icecrown']],
    ['howling-fjord', 'The cliffs of Howling Fjord close around sea approaches to the land of the vrykul.',
      'Utgarde Keep towers above the fjord. The eastern coastal routes lead toward the woods of Grizzly Hills.', ['grizzly-hills', 'dragonblight']],
    ['icecrown', 'Icecrown is the seat of the Scourge, where the Frozen Throne stands above the surrounding glaciers.',
      'The Argent Crusade and its allies establish a front against the Lich King before the assault on Icecrown Citadel.', ['dragonblight', 'northrend']],
    ['borean-tundra', 'The broad western landing grounds of Northrend sit near Coldarra and the Nexus.',
      'The campaign here crosses Scourge territory and brings travelers into the conflict with the blue dragonflight.', ['dragonblight', 'howling-fjord']],
  ]),
  ...guide('Dragonblight and Grizzly Hills', 23840668, [
    ['dragonblight', 'The dragons come to Dragonblight to die, leaving great bones in the snow near Wyrmrest Temple.',
      'The road through the region also reaches the Wrathgate, while alternate timeways branch from Wyrmrest Temple into the Hour of Twilight, Dragon Soul, End Time, The Deaths of Chromie, Azmourne, and Azmerloth.', ['grizzly-hills', 'icecrown', 'hour-of-twilight', 'dragon-soul', 'end-time', 'deaths-of-chromie', 'azmourne', 'azmerloth']],
    ['grizzly-hills', 'Grizzly Hills is bear country, with forest paths, furbolg settlements and the ruined world tree Vordrassil.',
      'Its slopes form the passage between Howling Fjord, Dragonblight and the troll country to the north.', ['howling-fjord', 'dragonblight', 'zuldrak']],
  ]),
  ...guide('Cataclysm Classic zones', 24095666, [
    ['the-maelstrom', 'The Maelstrom churns where the original Well of Eternity collapsed in the Sundering.',
      'Deathwing’s return tore through the rift below. The surrounding chart traces the approaches from Kezan and the Lost Isles as well as the route to Deepholm.', ['the-maelstrom-rift', 'the-lost-isles', 'deepholm']],
    ['the-maelstrom-rift', 'The whirlpool’s center opens a route down to Deepholm, the domain of elemental earth.',
      'Adventurers cross here in Cataclysm to investigate the damage Deathwing caused by forcing his way out of the Elemental Plane.', ['deepholm']],
    ['deepholm', 'The stone realm of Therazane lies beneath the Maelstrom Rift.',
      'The Temple of Earth is the center of the struggle to restore the World Pillar. The rift above takes you back to Azeroth.', ['the-maelstrom-rift', 'firelands']],
    ['vashjir', 'Vashj’ir is a drowned kingdom off the Eastern Kingdoms, in waters contested by the naga.',
      'Follow the underwater route from the Kelp’thar Forest into the Abyssal Depths to find the breach leading to the Throne of the Tides.', ['kelpthar-forest', 'abyssal-depths', 'throne-of-the-tides']],
    ['mount-hyjal', 'Mount Hyjal rises around Nordrassil, the world tree defended at the end of the Third War.',
      'The mountain returns to the center of the story in Cataclysm when Ragnaros’s forces threaten it. The Caverns of Time let you revisit the earlier battle.', ['firelands', 'molten-front', 'battle-for-mount-hyjal']],
    ['firelands', 'The Firelands are the Elemental Plane of Fire, where Ragnaros and his flame legions dwell beyond the gates of Mount Hyjal.',
      'Explore all four charted areas of the plane: the Molten Front foothold, the Firelands raid stronghold, the Anvil of Conflagration, and Sulfuron Keep.', ['molten-front', 'firelands-raid', 'anvil-of-conflagration', 'sulfuron-keep', 'mount-hyjal']],
    ['firelands-raid', 'Beyond Flamebreach lies the outer battleground of Ragnaros’s Firelands stronghold.',
      'Raiders cross the Path of Corruption to face Shannox, Beth’tilac, Lord Rhyolith, Alysrazor, and Baleroc before crossing Sulfuron Span to Sulfuron Keep.', ['firelands', 'sulfuron-keep', 'anvil-of-conflagration', 'molten-front', 'mount-hyjal']],
  ]),
  ...guide('Mists of Pandaria zone previews', 7305448, [
    ['pandaria', 'Pandaria remained behind a veil of mist until the Alliance and Horde reached its shores.',
      'The Jade Forest is the first landing. Roads inland lead through the farms of the Valley of the Four Winds and north toward Kun-Lai.', ['the-jade-forest', 'valley-of-the-four-winds', 'kun-lai-summit', 'the-wandering-isle']],
    ['the-jade-forest', 'Pandaria’s eastern forests are where the Alliance and Horde first come ashore.',
      'The campaign leads toward the Temple of the Jade Serpent as the newcomers become entangled in the lives of the region’s peoples.', ['pandaria', 'valley-of-the-four-winds', 'timeless-isle']],
    ['valley-of-the-four-winds', 'The farmlands of the Valley of the Four Winds help feed Pandaria.',
      'Halfhill brings growers and traders together. The valley’s gentler pace offers a different view of the continent after the fighting in the Jade Forest.', ['the-jade-forest', 'krasarang-wilds']],
    ['kun-lai-summit', 'Kun-Lai climbs to Neverest, the highest mountain in Azeroth.',
      'The trails toward the summit pass through territory watched by the Shado-Pan, near the wall that separates Pandaria from the steppes.', ['townlong-steppes', 'valley-of-the-four-winds']],
  ]),
  ...guide('Journey through the Wandering Isle', 24216885, [
    ['the-wandering-isle', 'The Wandering Isle rides on the back of Shen-zin Su, the turtle that carried Liu Lang away from Pandaria.',
      'Generations of pandaren made a home on his shell. The atlas shows his travels as a circuit around Pandaria.', ['pandaria', 'the-jade-forest']],
  ]),
  ...guide('Warlords of Draenor feature overview', 16679120, [
    ['draenor', 'This is the alternate Draenor reached in Warlords, where the Iron Horde rose before the world was shattered.',
      'Familiar places appear as thriving regions and settlements. Compare the two Nagrands or look for Shattrath in both eras.', ['shadowmoon-valley-draenor', 'talador', 'nagrand-draenor', 'outland']],
    ['shadowmoon-valley-draenor', 'The draenei of alternate Draenor make their home among the forests and starry skies of Shadowmoon Valley.',
      'The valley is the Alliance’s foothold and the site of the Temple of Karabor. The land looks very different in Outland.', ['shadowmoon-valley', 'talador']],
    ['talador', 'Draenei history runs through Talador, from the city of Shattrath to the cemetery of Auchindoun.',
      'The region is close to routes through several neighboring provinces, making it central to the campaign against the Iron Horde.', ['shadowmoon-valley-draenor', 'shattrath-city', 'nagrand-draenor']],
    ['nagrand-draenor', 'On alternate Draenor, Nagrand is the home of the Warsong clan.',
      'The grasslands link the clan’s home with the ogre city of Highmaul. Compare the landscape to the Nagrand that survived Draenor’s shattering.', ['nagrand', 'talador']],
  ]),
  ...guide('The Broken Isles campaign', 20228351, [
    ['broken-isles', 'The Legion campaign sends adventurers across the Broken Isles in search of the Pillars of Creation.',
      'Dalaran serves as a waystation above the islands. The journeys below lead to Highmountain’s peaks, the forests of Val’sharah and the ruins of Azsuna.', ['dalaran-broken-isles', 'highmountain', 'valsharah', 'azsuna']],
    ['highmountain', 'The peoples of Highmountain gather beneath the peaks where Huln Highmountain fought in the War of the Ancients.',
      'Thunder Totem sits at the heart of the struggle over the Hammer of Khaz’goroth.', ['thunder-totem', 'stormheim', 'suramar']],
    ['suramar', 'Ancient Suramar survived the Sundering under a protective barrier and drew its power from the Nightwell.',
      'In Legion, the Nightfallen resistance fights for the city after its leaders take the Legion’s aid.', ['valsharah', 'azsuna', 'broken-shore']],
    ['valsharah', 'Val’sharah is an ancient home of druidism, where the waking forest touches the Emerald Dream.',
      'In Legion, the Nightmare’s corruption spreads through the forest around the world tree Shaladrassil.', ['emerald-dream', 'suramar']],
  ]),
  ...guide('The campaign for Argus', 20979713, [
    ['argus', 'Argus was home to the eredar before it became a stronghold of the Burning Legion.',
      'The Vindicaar carries the campaign between the three mapped regions. For the Legion’s other destinations, follow the Invasion Points.', ['krokuun', 'eredath-macaree', 'antoran-wastes', 'the-vindicaar']],
    ['krokuun', 'Krokuun is the first landing on Argus, where the Army of the Light’s vessel, the Xenedar, crashes.',
      'The Krokul and the Army of the Light help establish a foothold among the Legion’s strongholds.', ['the-vindicaar', 'antoran-wastes', 'eredath-macaree']],
    ['eredath-macaree', 'Eredath preserves the halls and ruins of eredar civilization, with traces of Argus before the Legion.',
      'The region, called Mac’Aree in the original patch guide, is a window into Velen’s past.', ['krokuun', 'the-vindicaar', 'antoran-wastes']],
    ['antoran-wastes', 'The Antoran Wastes are the Legion’s heavily fortified center on Argus.',
      'The approach to Antorus leads through the Legion’s defenses.', ['antorus', 'krokuun', 'the-vindicaar']],
    ['the-vindicaar', 'The Vindicaar takes the campaign from Azeroth to Argus and serves as its command ship.',
      'The vessel connects landing points on Krokuun, Eredath and the Antoran Wastes as the campaign spreads.', ['krokuun', 'eredath-macaree', 'antoran-wastes']],
  ]),
  ...guide('Antorus, the Burning Throne', 21245598, [
    ['antorus', 'The Burning Legion’s fortress lies at the core of Argus.',
      'From Light’s Breach, the raid presses into the Legion’s stronghold where Sargeras has imprisoned the worldsoul of Argus.', ['antoran-wastes', 'the-vindicaar']],
  ]),
  ['mardum', {
    lead: 'Sargeras created Mardum to imprison demons and later shattered it across the Twisting Nether.',
    note: 'The Illidari recovered the Sargerite Keystone here. It can open portals to Legion worlds. Beyond the debris, an unidentified green planet is visible in the sky.',
    nearby: ['argus', 'niskara'],
    references: [{ name: mardumSkyImage[0], url: mardumSkyImage[1] }],
    source: { name: 'Blizzard’s Illidari walkthrough', url: 'https://worldofwarcraft.blizzard.com/en-us/news/20245589/being-illidari-the-way-out-is-the-way-through' },
  }],
  ['dreadscar-rift', {
    lead: 'Dreadscar Rift is a floating Legion stronghold in the Twisting Nether. The Council of the Black Harvest took it from Jagganoth.',
    note: 'The dotted line to Xerrath marks a development link. Terrain planned for the cut Green Fire quests was adapted into Dreadscar Rift for Legion.',
    nearby: ['dalaran-broken-isles', 'mardum'],
    source: { name: 'Xerrath’s development history', url: 'https://warcraft.wiki.gg/wiki/Xerrath#Trivia' },
  }],
  ['niskara', {
    lead: 'Niskara is a Legion prison world in the Twisting Nether.',
    note: 'Adventurers reached the stronghold through a demon portal to rescue captured priests and paladins.',
    nearby: ['argus', 'mardum'],
    source: { name: 'Crossing Legion Lines', url: 'https://www.wowhead.com/quest=43394/crossing-legion-lines' },
  }],
  ...guide('Battle for Azeroth zone stories', 23035750, [
    ['kul-tiras', 'The sea kingdom of Kul Tiras is built on ships, shipwrights and the tidesages who guide its fleets.',
      'The campaign follows the Proudmoores to the heart of their island as the great houses confront troubles in Tiragarde, Drustvar and Stormsong.', ['boralus', 'tiragarde-sound', 'drustvar', 'stormsong-valley']],
    ['tiragarde-sound', 'Tiragarde Sound surrounds Boralus, the capital and principal harbor of Kul Tiras.',
      'Ports around the Sound lead to the story of the Ashvane Trading Company, while pirates operate beyond the authorities’ reach in Freehold.', ['boralus', 'drustvar', 'stormsong-valley']],
    ['drustvar', 'In the wooded highlands of Drustvar, the return of old Drust magic threatens House Waycrest.',
      'The Order of Embers is re-formed in the campaign to meet that threat.', ['tiragarde-sound', 'stormsong-valley']],
    ['stormsong-valley', 'Tidesages train in Stormsong Valley, where they bless the ships of Kul Tiras.',
      'The valley’s sea temples become a front in the struggle with forces rising from the deep.', ['tiragarde-sound', 'vashjir']],
    ['zandalar', 'The Zandalari empire rules from a golden city high on its island.',
      'The campaign ranges from dealings with the loa in Zuldazar to blood-troll territory in Nazmir and the deserts of Vol’dun.', ['zuldazar', 'nazmir', 'voldun', 'dazaralor']],
    ['zuldazar', 'The great pyramid of Dazar’alor rises above Zuldazar, at the heart of the Zandalari empire.',
      'The kingdom’s relationship with the loa runs through the stories of Zuldazar, from the winds of Pa’ku to the hunting grounds of Gonk.', ['dazaralor', 'nazmir', 'voldun']],
    ['nazmir', 'The swamps of Nazmir are the territory of the blood trolls, who threaten the Zandalari homeland.',
      'The campaign here takes adventurers into Bwonsamdi’s affairs and toward the titan ruins of Uldir.', ['zuldazar', 'voldun']],
  ]),
  ...guide('The Shadowlands covenants', 23537373, [
    ['shadowlands', 'The Shadowlands are the realms of the dead, reached through the broken veil above Icecrown.',
      'The Covenants each serve a different purpose in the afterlife. Oribos is the crossroads from which you can visit their realms.', ['oribos', 'bastion', 'maldraxxus', 'ardenweald', 'revendreth']],
    ['oribos', 'Oribos is the crossroads of the Shadowlands and the seat of the Arbiter.',
      'From this city, newly arrived souls were sent to the afterlives that awaited them. The roads outward reach the four Covenant realms and the Maw.', ['bastion', 'maldraxxus', 'ardenweald', 'revendreth', 'the-maw']],
    ['bastion', 'The kyrian of Bastion guide mortal souls across the veil.',
      'Aspirants train among temples and fields of pale gold. Their trials prepare them to leave mortal attachments behind and serve as ferrymen.', ['oribos', 'maldraxxus']],
    ['maldraxxus', 'Maldraxxus supplies the armies that defend the Shadowlands.',
      'Its military houses compete for strength and influence. The Necrolords build warriors from bone, flesh and necromantic power.', ['oribos', 'bastion']],
    ['ardenweald', 'Ardenweald shelters nature spirits in groves tended by the Night Fae.',
      'Wildseeds hold spirits that may return to the living world. An anima drought puts the cycle of renewal under strain.', ['emerald-dream', 'oribos', 'revendreth']],
    ['revendreth', 'The venthyr of Revendreth tend to souls sent to confront the sins of their mortal lives.',
      'Castle Nathria overlooks the realm. Behind its walls, the anima drought and Denathrius’s rule drive the events of the campaign.', ['ardenweald', 'oribos', 'the-maw']],
  ]),
  ...guide('The Dragon Isles', 23882864, [
    ['dragon-isles', 'The Dragon Isles are the ancestral homeland of the dragonflights.',
      'The four great regions reveal different parts of their history, from the renewed oathstones to the bronze flight’s work with time.', ['the-waking-shores', 'ohnahran-plains', 'the-azure-span', 'thaldraszus']],
    ['the-waking-shores', 'Elemental fire and water cut through the Waking Shores, home to the ruby shrines of the red dragonflight.',
      'The old black-dragon strongholds here are contested as the flight tries to rebuild.', ['ohnahran-plains', 'thaldraszus', 'zaralek-cavern']],
    ['ohnahran-plains', 'The Maruuk centaur share the open plains with the green dragonflight.',
      'Travel to the Ancient Bough to follow the link between the green flight’s home and the Emerald Dream.', ['ancient-bough', 'emerald-dream', 'the-azure-span']],
    ['the-azure-span', 'The snowy forests of the Azure Span hold tuskarr settlements and old sites of the blue dragonflight.',
      'There are very different journeys here, from the tuskarr fishing grounds to the source of the gnolls’ Decay at Brackenhide Hollow.', ['ohnahran-plains', 'brackenhide-hollow', 'thaldraszus']],
    ['thaldraszus', 'Thaldraszus is the seat of Valdrakken and the home of the bronze dragonflight on the isles.',
      'The spires rise around the Temporal Conflux and Tyrhold Reservoir, where Time Rifts open onto alternate timelines such as Azmerloth and Azmourne.', ['valdrakken', 'caverns-of-time', 'azmerloth', 'azmourne', 'the-azure-span']],
    ['valdrakken', 'Valdrakken brings the dragonflights together in the mountains of Thaldraszus.',
      'It is the main gathering place for visitors to the isles and a route into the campaigns of the dragon Aspects.', ['thaldraszus', 'the-waking-shores']],
  ]),
  ['deaths-of-chromie', {
    lead: 'A repeating Legion time loop across Dragonblight where heroes defend Chromie from assassination plots at Wyrmrest Temple and the Dragonshrines.',
    note: 'Compare this suspended time loop with prime Dragonblight and the Cataclysm and Dragonflight timeways anchored around Wyrmrest Temple.',
    nearby: ['caverns-of-time', 'dragonblight', 'hour-of-twilight', 'dragon-soul', 'end-time', 'azmourne', 'azmerloth'],
    source: { name: 'Warcraft Wiki · The Deaths of Chromie', url: 'https://warcraft.wiki.gg/wiki/The_Deaths_of_Chromie' },
  }],
  ['azmourne', {
    lead: 'An alternate timeline where the Lich King triumphed, turning Dragonblight and Wyrmrest Temple into a Scourge-conquered wasteland.',
    note: 'Reached through the Time Rifts at Tyrhold Reservoir in Thaldraszus, Azmourne shows a Northrend where Icecrown’s undead legions broke Azeroth’s defenders.',
    nearby: ['caverns-of-time', 'dragonblight', 'thaldraszus', 'end-time', 'deaths-of-chromie', 'azmerloth', 'icecrown'],
    source: { name: 'Warcraft Wiki · Azmourne', url: 'https://warcraft.wiki.gg/wiki/Azmourne' },
  }],
  ['azmerloth', {
    lead: 'Mrrglblight is the Dragonblight of Azmerloth, an alternate Azeroth where every hero, dragon, villain, and elemental is a murloc.',
    note: 'First visited during the Temporal Conflux campaign in Thaldraszus and revisited in Dragonflight’s Time Rifts, where Varian Wryngrrlgulgll, Thrallgrulgulgul, and Alulgultasza de Urgl-Blalul defend Ergbrgls Flrgmrbbl.',
    nearby: ['caverns-of-time', 'dragonblight', 'thaldraszus', 'dragon-soul', 'azmourne', 'end-time'],
    source: { name: 'Warcraft Wiki · Azmerloth', url: 'https://warcraft.wiki.gg/wiki/Azmerloth' },
  }],
  ...guide('Guardians of the Dream', 24020034, [
    ['emerald-dream', 'The Emerald Dream shelters Amirdrassil as it grows toward crossing into Azeroth.',
      'The Dream Wardens defend the young world tree when Fyrakk and the Druids of the Flame try to use it to spread their fire.', ['amirdrassil-in-the-dream', 'ancient-bough', 'amirdrassil']],
    ['ancient-bough', 'The Ancient Bough is the passage between the Ohn’ahran Plains and the Emerald Dream.',
      'Cross it to follow the route of the Dragonflight campaign to Amirdrassil.', ['ohnahran-plains', 'emerald-dream']],
    ['amirdrassil', 'Amirdrassil grew from a seed planted by Tyrande in the Emerald Dream.',
      'Its crossing into Azeroth gives the night elves a new home after the loss of Teldrassil.', ['amirdrassil-in-the-dream', 'emerald-dream', 'teldrassil']],
  ]),
  ...guide('Explore the zones of The War Within', 24125258, [
    ['khaz-algar', 'Khaz Algar stretches from the Isle of Dorn down through cavern systems toward Azeroth’s core.',
      'The Coreway joins the Earthen’s surface homeland to the Ringing Deeps. Beyond lie the crystal-lit lands of the Arathi and a deep nerubian kingdom.', ['isle-of-dorn', 'the-ringing-deeps', 'hallowfall', 'azj-kahet']],
    ['isle-of-dorn', 'The Isle of Dorn is the surface homeland of the titan-forged Earthen of Khaz Algar.',
      'Their capital, Dornogal, surrounds the route into the caverns. The campaign seeks to reunite the Earthen and restore that route.', ['dornogal', 'the-ringing-deeps', 'hallowfall']],
    ['dornogal', 'Dornogal is the Earthen’s mountain fortress and the gateway to the Coreway.',
      'For the K’aresh campaign, a portal connects Dornogal with the Veiled Market on the other side of the cosmos.', ['isle-of-dorn', 'the-ringing-deeps', 'tazavesh-the-veiled-market']],
    ['the-ringing-deeps', 'The Machine Speakers maintain ancient titan machinery deep below the Isle of Dorn.',
      'The work of their forges and the struggle over the Stonevault shape the journey through the caverns.', ['isle-of-dorn', 'hallowfall', 'azj-kahet']],
    ['hallowfall', 'An enormous crystal lights the cavern where the Hallowfall Arathi have built their settlements.',
      'Its light lets crops grow deep underground. The Arathi fight to protect their home from the nerubians below.', ['the-ringing-deeps', 'azj-kahet']],
    ['azj-kahet', 'Azj-Kahet is the deep nerubian kingdom ruled by Queen Ansurek.',
      'The City of Threads rises over earlier ruins. Its height divides the privileged districts from those living closer to the old city floor.', ['hallowfall', 'the-ringing-deeps']],
  ]),
  ...guide('Ghosts of K’aresh', 24226698, [
    ['karesh', 'Broken remnants surround the former homeworld of the ethereals and brokers.',
      'Tazavesh provides a foothold among the fragments. The eco-domes shelter life in the ruins while the campaign confronts Dimensius.', ['tazavesh-the-veiled-market', 'predacea']],
    ['tazavesh-the-veiled-market', 'This broker market is a gathering place and a foothold on ruined K’aresh.',
      'The War Within campaign links the market directly to Dornogal. From its gates, you can explore the broken world around it.', ['karesh', 'dornogal']],
  ]),
  ...guide('The lands of Midnight', 24244646, [
    ['quelthalas', 'Quel’Thalas is the blood elf kingdom built around the Sunwell, from Silvermoon to the shores of Quel’Danas.',
      'In Midnight, the Void’s attack brings both factions to the city and into the woods around it.', ['eversong-woods', 'silvermoon-city', 'isle-of-queldanas', 'zulaman']],
    ['eversong-woods', 'The blood elves’ forests surround Silvermoon and bear the marks of earlier attacks on the kingdom.',
      'Midnight begins here as the Voidstorm threatens the Sunwell. The roads lead toward Silvermoon and the old Amani territory of Zul’Aman.', ['silvermoon-city', 'isle-of-queldanas', 'zulaman']],
    ['ghostlands', 'The Ghostlands form the southern reaches of Quel’Thalas, withered by the Scourge’s march through the Dead Scar.',
      'From Tranquillien to Deatholme and the gates of Zul’Aman, the blighted forest held the frontline between Eversong Woods and the Eastern Plaguelands until Midnight’s restoration.', ['eversong-woods', 'eastern-plaguelands', 'silvermoon-city']],
    ['silvermoon-city', 'The blood elves rebuilt Silvermoon after the Scourge’s march on the Sunwell.',
      'The city becomes a gathering place for both factions during the Void’s assault in Midnight, with a section reserved for the Horde.', ['eversong-woods', 'isle-of-queldanas']],
    ['zulaman', 'Old forests and mountains shelter the Amani kingdom of Zul’Aman.',
      'The Midnight campaign follows the Amani into a land still shaped by their long conflict with the blood elves.', ['eversong-woods', 'quelthalas']],
    ['harandar', 'Harandar is the haranir homeland, a fungal jungle threaded by the roots of the world trees.',
      'Follow the rootways toward the Rift of Aln, where the boundary between dreams and reality grows thin.', ['emerald-dream', 'quelthalas', 'predacea']],
    ['predacea', 'The Voidstorm’s hostile landscape is ruled by Xal’atath and the Devouring Host.',
      'Its portals lead to a broader network of threatened worlds. The atlas links the Midnight versions of Val and Naigtal to their earlier Legion encounters.', ['val', 'naigtal', 'karesh']],
  ]),
]);

const instanceSiblingGroups = [
  ['dire-maul-capital-gardens', 'dire-maul-gordok-commons', 'dire-maul-warpwood-quarter'],
  ['stratholme-main-gate', 'stratholme-service-entrance'],
  ['scarlet-halls', 'scarlet-monastery', 'scarlet-halls-dungeon', 'scarlet-monastery-dungeon'],
  ['scholomance', 'scholomance-dungeon'],
  ['deadmines', 'deadmines-dungeon'],
  ['shadowfang-keep', 'shadowfang-keep-dungeon'],
  ['naxxramas-classic', 'naxxramas'],
  ['zulgurub-classic', 'zulgurub'],
  ['zulaman-tbc', 'zulaman-dungeon'],
  ['onyxias-lair-classic', 'onyxias-lair'],
  ['magisters-terrace', 'magisters-terrace-dungeon'],
  ['the-violet-hold', 'assault-on-violet-hold'],
  ['old-hillsbrad-foothills', 'black-morass', 'battle-for-mount-hyjal', 'culling-of-stratholme', 'end-time', 'well-of-eternity', 'hour-of-twilight', 'dragon-soul'],
];

const instanceSiblingsById = new Map();
for (const group of instanceSiblingGroups) {
  for (const member of group) {
    const existing = instanceSiblingsById.get(member) || [];
    for (const peer of group) {
      if (peer !== member && !existing.includes(peer)) existing.push(peer);
    }
    instanceSiblingsById.set(member, existing);
  }
}

function firstSentence(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const match = clean.match(/^.+?[.!?](?=\s|$)/);
  return match ? match[0] : clean;
}

const instanceLoreCache = new Map();

function buildInstancePlaceLore(inst, place) {
  if (!place && instanceLoreCache.has(inst.id)) return instanceLoreCache.get(inst.id);
  const dossier = deepPlaceLore(inst.id);
  const openingPara = dossier?.sections?.[0]?.paragraphs?.[0] || '';
  const campaignPara = dossier?.sections?.[1]?.paragraphs?.[0] || dossier?.sections?.[0]?.paragraphs?.[1] || '';
  const lead = (place?.description || place?.summary || inst.summary || openingPara || '').trim();
  const note = firstSentence(
    inst.summary && openingPara && !openingPara.startsWith(inst.summary.slice(0, 24))
      ? campaignPara || openingPara
      : campaignPara,
  ) || firstSentence(dossier?.sections?.at(-1)?.paragraphs?.[0]);

  const hub = inst.hubId ? instanceHubById.get(inst.hubId) : undefined;
  const rawNearby = [
    ...(place?.nearby || []),
    hub?.parentZone,
    inst.parentZone,
    ...(hub?.altZones || []),
    ...(hub?.members || []),
    ...(instanceSiblingsById.get(inst.id) || []),
    inst.parentRegion,
  ];
  const nearby = [...new Set(rawNearby.filter(candidate => candidate && candidate !== inst.id && candidate !== 'hub'))];
  const wikiSlug = encodeURIComponent(inst.name.replace(/ /g, '_'));
  const source = place?.source
    ? { name: 'Place reference', url: place.source }
    : { name: `Warcraft Wiki · ${inst.name}`, url: `https://warcraft.wiki.gg/wiki/${wikiSlug}` };
  const result = { lead, note, nearby, source };
  if (!place) instanceLoreCache.set(inst.id, result);
  return result;
}

export function placeLore(id, place) {
  const story = entries.get(id);
  if (story) return story;
  const inst = id ? resolveInstanceForPlace(id) : undefined;
  if (inst) return buildInstancePlaceLore(inst, place);
  if (!place) return { nearby: [] };
  return { lead: place.description || place.summary, nearby: place.nearby || [],
    source: place.source && { name: 'Place reference', url: place.source } };
}
