// Era-specific lore, summaries, storylines, and keyword overrides for multi-edition
// and multi-expansion destinations on WoWCosmos.

function cleanText(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

export function trimMetaDescription(text, maxLen = 155) {
  const clean = cleanText(text);
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen - 1);
  const lastPeriod = slice.lastIndexOf('. ');
  if (lastPeriod >= 110) return slice.slice(0, lastPeriod + 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = (lastSpace > 80 ? slice.slice(0, lastSpace) : slice).replace(/[,;:\-–\u2014]+$/, '');
  return `${cut}…`;
}

// ---------------------------------------------------------------------------
// 1. All 13 Azeroth expansion root pages (placeId: 'azeroth')
// ---------------------------------------------------------------------------
const azerothByExpansion = {
  classic: {
    metaDescription: 'Explore Classic Azeroth across Kalimdor and the Eastern Kingdoms, from Stormwind and Orgrimmar to Blackrock Mountain, Molten Core, and Ahn’Qiraj.',
    lead: 'In World of Warcraft Classic, Azeroth stands four years after the Third War: Kalimdor and the Eastern Kingdoms remain undivided while the Alliance and Horde rebuild amidst Ragnaros, Nefarian, C’Thun, and Kel’Thuzad.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Classic Azeroth charts the original pre-Cataclysm coastlines of Kalimdor and the Eastern Kingdoms before the Shattering fractured the Barrens, drained Loch Modan, or flooded Thousand Needles. Adventurers ride between unbroken regions like Stranglethorn Vale, Alterac Mountains, and the undivided Barrens.',
        'Major storylines unfold across the two continents: unmasking Onyxia’s court intrigue in Stormwind, breaching Blackrock Mountain’s Molten Core and Blackwing Lair, ringing the Scarab Gong to open Ahn’Qiraj in Silithus, and challenging Naxxramas above the Eastern Plaguelands.',
      ],
    }],
    keywords: ['Classic Azeroth', 'Vanilla WoW map', 'Kalimdor', 'Eastern Kingdoms', 'Molten Core', 'Ahn’Qiraj', 'Naxxramas'],
  },
  'burning-crusade': {
    metaDescription: 'Explore Azeroth in The Burning Crusade as the Dark Portal reopens in Blasted Lands, Quel’Thalas rejoins the map, and the Exodar lands on Azuremyst.',
    lead: 'During The Burning Crusade, the Dark Portal blazes green once more in the Blasted Lands while Azuremyst Isle and Quel’Thalas enter the war as Azeroth’s heroes prepare to cross into shattered Outland.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'On Azeroth itself, two new coastal footholds reshape faction politics: Prophet Velen’s draenei crash-land the dimensional ship Exodar on Azuremyst Isle, while the blood elves of Silvermoon City and Eversong Woods align with the Horde to survive the Scourge remnant in the Ghostlands.',
        'At the southern tip of the Eastern Kingdoms, the Dark Portal draws expeditions from both factions toward Hellfire Peninsula, while the Caverns of Time in Tanaris open portals to the Opening of the Dark Portal, Escape from Durnholde, and the Battle for Mount Hyjal.',
      ],
    }],
    keywords: ['The Burning Crusade Azeroth', 'Dark Portal', 'Azuremyst Isle', 'Quel’Thalas', 'Caverns of Time', 'Outland'],
  },
  wrath: {
    metaDescription: 'Explore Azeroth in Wrath of the Lich King as Alliance and Horde fleets sail to Northrend to face Arthas Menethil, the Scourge, Ulduar, and Icecrown.',
    lead: 'In Wrath of the Lich King, the Scourge’s assault awakens the frozen northern continent of Northrend, drawing fleets from Stormwind Harbor and Orgrimmar toward Howling Fjord, Borean Tundra, and Icecrown Citadel.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Stormwind expands its western cliffs into a grand harbor while Dalaran teleports its violet spires from Alterac to hover above Crystalsong Forest, serving as a neutral staging ground for the war against the Lich King.',
        'Across Northrend, armies uncover titan secrets in Ulduar, witness betrayal at the Wrathgate in Dragonblight, and storm Icecrown Citadel while the old continents of Kalimdor and the Eastern Kingdoms still rest in their pre-Cataclysm form.',
      ],
    }],
    keywords: ['Wrath of the Lich King Azeroth', 'Northrend map', 'Icecrown Citadel', 'Ulduar', 'Dalaran', 'Lich King'],
  },
  cataclysm: {
    metaDescription: 'Explore Azeroth in Cataclysm after Deathwing’s Shattering splits the Barrens, floods Thousand Needles, and opens Mount Hyjal, Uldum, and Vashj’ir.',
    lead: 'Deathwing the Destroyer erupts from Deepholm through the Maelstrom, permanently reshaping Kalimdor and the Eastern Kingdoms while unlocking Mount Hyjal, Uldum, Vashj’ir, the Twilight Highlands, and the Elemental Planes.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'No expansion altered Azeroth’s physical map more dramatically than Cataclysm. The Great Divide splits the Barrens in two, Stonewrought Dam collapses to drain Loch Modan, Southshore falls to Forsaken blight, and tidal waves submerge Thousand Needles and parts of Darkshore.',
        'High-level campaigns open previously sealed frontiers across Azeroth: defending Nordrassil on Mount Hyjal, crossing underwater Vashj’ir, uncovering titan engines in Uldum, and storming Deepholm and the Firelands to halt the Hour of Twilight.',
      ],
    }],
    keywords: ['Cataclysm Azeroth', 'The Shattering', 'Deathwing', 'The Maelstrom', 'Mount Hyjal', 'Vashj’ir', 'Uldum'],
  },
  mists: {
    metaDescription: 'Explore Azeroth in Mists of Pandaria as ancient mists part in the southern seas, revealing Pandaria, the Wandering Isle, and the Siege of Orgrimmar.',
    lead: 'In Mists of Pandaria, a naval clash parts the millennia-old mists cloaking the southern continent of Pandaria, bringing the Alliance–Horde war to the Jade Forest, Kun-Lai Summit, and the Vale of Eternal Blossoms.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Long hidden by Emperor Shaohao’s sacrifice before the Sundering, Pandaria introduces pandaren culture, the August Celestials, the Shado-Pan along the Serpent’s Spine, and the ancient dangers of the Sha, mogu, and mantid.',
        'Back on Kalimdor, Warchief Garrosh Hellscream destroys Theramore Isle in Dustwallow Marsh and later excavates the Heart of Y’Shaarj, sparking the Darkspear Rebellion that culminates in the Siege of Orgrimmar.',
      ],
    }],
    keywords: ['Mists of Pandaria Azeroth', 'Pandaria map', 'Jade Forest', 'Vale of Eternal Blossoms', 'Wandering Isle', 'Siege of Orgrimmar'],
  },
  warlords: {
    metaDescription: 'Explore Azeroth in Warlords of Draenor as the Dark Portal turns crimson in the Blasted Lands and the Iron Horde invades from an alternate Draenor.',
    lead: 'During Warlords of Draenor, Garrosh Hellscream escapes trial and forges the Iron Horde on an alternate past Draenor, turning the Blasted Lands’ Dark Portal blood-red and launching an invasion onto Azeroth’s shores.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'In the Eastern Kingdoms, Ironmarch forces pour through the crimson Dark Portal to seize Nethergarde Keep and Okril’lon Hold in the Blasted Lands, forcing Azeroth’s vanguard under Archmage Khadgar, Thrall, and Maraad to counterattack into Tanaan Jungle.',
        'While the main war rages across alternate Draenor’s unshattered provinces, Azeroth’s capitals supply garrisons and naval yards from across the rift until Archimonde’s fall sets Gul’dan loose toward the Broken Isles.',
      ],
    }],
    keywords: ['Warlords of Draenor Azeroth', 'Iron Horde', 'Red Dark Portal', 'Blasted Lands', 'Alternate Draenor'],
  },
  legion: {
    metaDescription: 'Explore Azeroth in Legion as the Burning Legion invades the Broken Isles, Dalaran moves above the Tomb of Sargeras, and Sargeras wounds Silithus.',
    lead: 'In Legion, Gul’dan opens the Tomb of Sargeras on the Broken Isles, unleashing the Burning Legion’s largest invasion of Azeroth as class orders unite across Highmountain, Val’sharah, Azsuna, Stormheim, and Suramar.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Dalaran relocates above the Broken Isles as champions recover the five Pillars of Creation, liberate nightborne Suramar, and storm the Broken Shore before taking the Vindicaar straight to the Legion’s homeworld of Argus.',
        'At the expansion’s climax, the defeated Dark Titan Sargeras plunges his colossal blade into southern Kalimdor’s Silithus desert, leaving a glowing wound that bleeds Azerite across the planet.',
      ],
    }],
    keywords: ['Legion Azeroth', 'Broken Isles map', 'Tomb of Sargeras', 'Suramar', 'Dalaran', 'Sword of Sargeras'],
  },
  'battle-for-azeroth': {
    metaDescription: 'Explore Azeroth in Battle for Azeroth across Kul Tiras, Zandalar, expedition islands, and warfronts after Teldrassil burns and Azerite erupts.',
    lead: 'In Battle for Azeroth, the Fourth War ignites over bleeding Azerite: Teldrassil burns, Undercity is blighted, and the Alliance and Horde rally the maritime empires of Kul Tiras and Zandalar across the Great Sea.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Two storied naval nations open their charts (Kul Tiras’s Tiragarde Sound, Drustvar, and Stormsong Valley for the Alliance, and Zandalar’s Zuldazar, Nazmir, and Vol’dun for the Horde), alongside eleven contested Island Expeditions and the sunken kingdom of Nazjatar.',
        'On the old continents, Warfronts rage across rebuilt Stromgarde in Arathi Highlands and shattered Darkshore, while Magni Bronzebeard’s Heart Chamber beneath Silithus becomes the last defense against N’Zoth’s waking Black Empire.',
      ],
    }],
    keywords: ['Battle for Azeroth map', 'Kul Tiras', 'Zandalar', 'Fourth War', 'Nazjatar', 'Island Expeditions'],
  },
  shadowlands: {
    metaDescription: 'Explore Azeroth in Shadowlands after Sylvanas shatters the Helm of Domination above Icecrown, tearing open the veil to the realms of Death.',
    lead: 'In Shadowlands, Sylvanas Windrunner shatters the Helm of Domination atop Icecrown Citadel, ripping the sky above Northrend open to the Maw and calling Azeroth’s champions across the veil into the afterlife.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'While the Scourge briefly runs rampant across Icecrown and the northern Eastern Kingdoms without a Lich King’s leash, Azeroth’s leaders are abducted to Torghast and the mortal realms stabilize under regents and councils.',
        'Through the shattered sky above Icecrown, travelers reach Oribos and the four covenants of Bastion, Maldraxxus, Ardenweald, and Revendreth to stop the Jailer from draining Azeroth’s world-soul from Zereth Mortis.',
      ],
    }],
    keywords: ['Shadowlands Azeroth', 'Helm of Domination', 'Icecrown sky', 'Oribos', 'The Maw', 'Zereth Mortis'],
  },
  dragonflight: {
    metaDescription: 'Explore Azeroth in Dragonflight as ancient beacons awaken the Dragon Isles, the dragonflights reclaim Valdrakken, and Amirdrassil blooms anew.',
    lead: 'In Dragonflight, ten-thousand-year-old titan beacons reignite across the Dragon Isles, calling Alexstrasza and the dragonflights home to the Waking Shores, Ohn’ahran Plains, Azure Span, Thaldraszus, and Zaralek Cavern.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Returning from the Shadowlands to years of fragile peace, the Dragonscale Expedition sails northeast of the Eastern Kingdoms to uncover ancient dracthyr creches on the Forbidden Reach and thwart the Primal Incarnates.',
        'When Fyrakk threatens the Emerald Dream, Azeroth’s champions defend the budding World Tree Amirdrassil, which crosses into the waking world off the Ohn’ahran coast as Bel’ameth, a new home for the kaldorei.',
      ],
    }],
    keywords: ['Dragonflight Azeroth', 'Dragon Isles map', 'Valdrakken', 'Amirdrassil', 'Zaralek Cavern', 'Emerald Dream'],
  },
  'the-war-within': {
    metaDescription: 'Explore Azeroth in The War Within as the Radiant Song calls heroes beneath Khaz Algar’s Isle of Dorn, Ringing Deeps, Hallowfall, and Azj-Kahet.',
    lead: 'In The War Within, haunting visions of the Radiant Song pull Azeroth’s heroes to the southwestern island of Khaz Algar and its deep subterranean realms, from Dornogal and Hallowfall to nerubian Azj-Kahet and goblin Undermine.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'The opening chapter of the Worldsoul Saga begins with Dalaran’s shocking destruction above the Isle of Dorn as Xal’atath manipulates Queen Ansurek’s nerubians and unleashes the Void’s designs on the Coreway.',
        'Beneath Khaz Algar’s cliffs, earthen keepers, Arathi lamplighters beside the shifting crystal Beleadar, and rebellious Undermine cartels join the struggle before the hunt for Xal’atath extends offworld to shattered K’aresh.',
      ],
    }],
    keywords: ['The War Within Azeroth', 'Khaz Algar map', 'Dornogal', 'Hallowfall', 'Azj-Kahet', 'Undermine', 'Worldsoul Saga'],
  },
  midnight: {
    metaDescription: 'Explore Retail Azeroth in Midnight as Void armies storm rebuilt Quel’Thalas, Silvermoon City unites Elvenkind, and Harandar rises beneath the roots.',
    lead: 'In Midnight, the second chapter of the Worldsoul Saga brings Xal’atath’s Voidstorm directly onto Azeroth: rebuilt Quel’Thalas, Silvermoon City, Zul’Aman, and the subterranean root-wilds of Harandar stand at the center of the world.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Retail Azeroth’s living map now spans every major continent from post-Cataclysm Kalimdor and the Eastern Kingdoms to Khaz Algar and the fully rebuilt northern realm of Quel’Thalas, seamlessly integrated into the Eastern Kingdoms.',
        'As Void fissures darken the Sunwell’s skies, blood elves, void elves, high elves, and the Amani trolls of Zul’Aman confront ancient rivalries while expeditions descend into Harandar and strike across the cosmos into Predacea.',
      ],
    }],
    keywords: ['Midnight Azeroth', 'Retail WoW map', 'Quel’Thalas', 'Silvermoon City', 'Harandar', 'Zul’Aman', 'Worldsoul Saga'],
  },
  forever: {
    metaDescription: 'Explore Forever Azeroth, the Classic+ atlas uniting undivided Kalimdor and Eastern Kingdoms with Shen’dralas, Riverglades, Mount Hyjal, and Zephras Isle.',
    lead: 'In World of Warcraft Forever, the classic continents of Kalimdor and the Eastern Kingdoms endure intact while newly charted frontiers (Shen’dralas, Riverglades, Mount Hyjal, and Skywall’s Zephras Isle) expand the timeless world.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Forever preserves the pre-Cataclysm geography of Azeroth, keeping the undivided Barrens, Alterac Mountains, Stranglethorn Vale, intact Stonewrought Dam, and bustling Southshore while weaving new Classic+ destinations into the world map.',
        'Adventurers chart newly opened territories including the kaldorei city of Shen’dralas in Kalimdor, the river country of Riverglades in the Eastern Kingdoms, the slopes of Mount Hyjal, and the Skyborne’s airy homeland on Zephras Isle.',
      ],
    }],
    keywords: ['WoW Forever Azeroth', 'Classic+ map', 'Zephras Isle', 'Shen’dralas', 'Riverglades', 'Kalimdor', 'Eastern Kingdoms'],
  },
};

// ---------------------------------------------------------------------------
// 2. All 12 Worlds / Great Dark Beyond expansion pages (placeId: 'worlds')
// ---------------------------------------------------------------------------
const worldsByExpansion = {
  classic: {
    metaDescription: 'Chart the Great Dark Beyond in WoW Classic: Azeroth, its twin moons White Lady and Blue Child, and the Sun before offworld portals reopen.',
    lead: 'In the Classic era, the Great Dark Beyond centers on Azeroth and its celestial companions (the White Lady, the Blue Child, and the Sun), while Outland and distant cosmic planes remain sealed beyond closed portals.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Before the Dark Portal reignites in the Blasted Lands, mortals know of Draenor and the Twisting Nether mainly through war memories and demonology. Classic’s cosmic chart keeps focus squarely on Azeroth and the heavenly bodies governing its tides and druidic lore.',
      ],
    }],
    keywords: ['Classic Great Dark Beyond', 'WoW Classic cosmos', 'White Lady', 'Blue Child', 'Azeroth moons'],
  },
  'burning-crusade': {
    metaDescription: 'Chart the Great Dark Beyond in The Burning Crusade as the Dark Portal links Azeroth to shattered Outland drifting inside the Twisting Nether.',
    lead: 'The Burning Crusade breaks Azeroth’s cosmic isolation: stepping through the Dark Portal reveals Outland, the broken remnants of orcish Draenor suspended along the edges of the Twisting Nether.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'From the crimson wastes of Hellfire Peninsula to the mana-forged floating islands of Netherstorm, Outland introduces dimensional ships like Tempest Keep and exposes Azeroth’s champions directly to the Burning Legion’s interstellar crusade.',
      ],
    }],
    keywords: ['Burning Crusade cosmos', 'Outland', 'Twisting Nether', 'Tempest Keep', 'Great Dark Beyond'],
  },
  wrath: {
    metaDescription: 'Chart the Great Dark Beyond in Wrath of the Lich King as Algalon’s titan constellations in Ulduar reveal Azeroth’s place in the wider cosmos.',
    lead: 'In Wrath of the Lich King, Azeroth and Outland anchor the known cosmos while Algalon the Observer’s celestial planetarium inside Ulduar hints at countless worlds judged and re-originated by the Titans.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Though the Lich King’s war centers on frozen Northrend, Titan Watchers and the Old God Yogg-Saron expose deeper cosmic stakes, revealing that Azeroth is watched from across the Great Dark Beyond by the Pantheon’s constellars.',
      ],
    }],
    keywords: ['Wrath of the Lich King cosmos', 'Ulduar', 'Algalon', 'Titans', 'Azeroth', 'Outland'],
  },
  cataclysm: {
    metaDescription: 'Chart the Great Dark Beyond in Cataclysm as Deathwing breaches the Elemental Planes, opening Deepholm, Firelands, Skywall, and the Abyssal Maw.',
    lead: 'Cataclysm tears open the barriers binding Azeroth’s Elemental Planes, linking the mortal world directly to Deepholm, the Firelands, Skywall, and the Throne of the Tides alongside Outland.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Forged by the Titan Keepers to imprison the Elemental Lords, the four elemental realms enter the cosmic atlas during Deathwing’s Shattering, turning the Maelstrom, Mount Hyjal, Uldum, and Vashj’ir into gateways to primordial planes.',
      ],
    }],
    keywords: ['Cataclysm cosmos', 'Elemental Planes', 'Deepholm', 'Firelands', 'Skywall', 'Abyssal Maw'],
  },
  mists: {
    metaDescription: 'Chart the Great Dark Beyond in Mists of Pandaria across Azeroth, Outland, and the Elemental Planes as bronze timeways stir toward Draenor.',
    lead: 'During Mists of Pandaria, Azeroth’s known cosmic map spans the mortal planet, Outland, and the four Elemental Planes, while Kairoz’s Vision of Time on the Timeless Isle begins bending alternate timelines.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Even as Pandaria’s rediscovery keeps adventurers grounded on Azeroth, echoes of the fallen Old God Y’Shaarj and bronze dragonflight experiments on the Timeless Isle set the stage for crossing into an alternate past world.',
      ],
    }],
    keywords: ['Mists of Pandaria cosmos', 'Timeless Isle', 'Elemental Planes', 'Great Dark Beyond'],
  },
  warlords: {
    metaDescription: 'Chart the Great Dark Beyond in Warlords of Draenor as an alternate unshattered Draenor and the ruined world Xandros join Azeroth and Outland.',
    lead: 'Warlords of Draenor expands the cosmic atlas into alternate timeways, pairing intact alternate Draenor and the Legion-destroyed fragment of Xandros alongside prime-timeline Outland and Azeroth.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Seeing unshattered Draenor beside Outland lets travelers compare living Shadowmoon Valley and Nagrand against their broken prime-timeline echoes, while Shadow Council portals briefly open onto the shattered Nether world of Xandros.',
      ],
    }],
    keywords: ['Warlords of Draenor cosmos', 'Alternate Draenor', 'Outland', 'Xandros', 'Great Dark Beyond'],
  },
  legion: {
    metaDescription: 'Chart the Great Dark Beyond in Legion across Argus, Mardum, Legion Invasion Points, Class Order Halls, Elunaria, and the Seat of the Pantheon.',
    lead: 'Legion opens the widest interstellar expanse in Warcraft history: the Vindicaar sails to shattered Argus while portals reach Mardum, six Invasion Point worlds, Dreadscar Rift, Niskara, Elunaria, and the Seat of the Pantheon.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'For the first time, Azeroth’s champions fight across multiple star systems: raiding demon worlds like Aurinor, Bonich, Cen’gar, Naigtal, Sangua, and Val, liberating Eonar on Elunaria, and witnessing the Titans imprison Sargeras.',
      ],
    }],
    keywords: ['Legion cosmos', 'Argus', 'Mardum', 'Invasion Points', 'Elunaria', 'Seat of the Pantheon', 'Twisting Nether'],
  },
  'battle-for-azeroth': {
    metaDescription: 'Chart the Great Dark Beyond in Battle for Azeroth as Telogrus Rift opens in the Void and N’Zoth’s waking dreams echo across known worlds.',
    lead: 'In Battle for Azeroth, the Void-touched Telogrus Rift joins the cosmic atlas beside Argus, Outland, and Draenor, while cosmic visions of N’Zoth and Ny’alotha threaten Azeroth’s bleeding world-soul.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'With the Burning Legion broken on Argus, the Void steps forward as the looming cosmic power: ren’dorei void elves claim Telogrus Rift as a bastion in the Twisting Nether while Horrific Visions show what awaits if Azeroth falls.',
      ],
    }],
    keywords: ['Battle for Azeroth cosmos', 'Telogrus Rift', 'Void', 'Great Dark Beyond', 'Argus'],
  },
  shadowlands: {
    metaDescription: 'Chart the Great Dark Beyond in Shadowlands as the shattered veil above Icecrown reveals Oribos, the Maw, Bastion, Ardenweald, and Zereth Mortis.',
    lead: 'Shadowlands breaks beyond the physical Great Dark Beyond into the cosmic plane of Death, adding Oribos, Bastion, Maldraxxus, Ardenweald, Revendreth, the Maw, Korthia, and the First Ones’ workshop of Zereth Mortis.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Mapped alongside Azeroth, Outland, Draenor, and Argus, the Shadowlands reveal the architecture of the afterlife and the First Ones’ cosmic design, culminating in the Sepulcher of the First Ones at Zereth Mortis.',
      ],
    }],
    keywords: ['Shadowlands cosmos', 'Realm of Death', 'Oribos', 'Zereth Mortis', 'The Maw', 'Great Dark Beyond'],
  },
  dragonflight: {
    metaDescription: 'Chart the Great Dark Beyond in Dragonflight as the Emerald Dream opens beside Azeroth, Argus, Outland, Draenor, and the Shadowlands.',
    lead: 'In Dragonflight, the Emerald Dream, Azeroth’s verdant blueprint, joins the cosmic chart alongside the physical worlds and the Shadowlands as champions defend the nascent World Tree Amirdrassil.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Stepping through the portal in Ohn’ahran Plains brings travelers directly into the lush realm of Life watched over by Ysera and Merithra, while the wider Great Dark Beyond preserves every world unlocked across previous expansions.',
      ],
    }],
    keywords: ['Dragonflight cosmos', 'Emerald Dream', 'Realm of Life', 'Amirdrassil', 'Great Dark Beyond'],
  },
  'the-war-within': {
    metaDescription: 'Chart the Great Dark Beyond in The War Within as shattered K’aresh and the Broker metropolis of Tazavesh enter the Void-haunted cosmic atlas.',
    lead: 'In The War Within, the hunt for Xal’atath and Dimensius carries Azeroth’s heroes across the Great Dark Beyond to K’aresh, the Void-shattered ethereal homeworld, and the bustling Broker city of Tazavesh.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Suspended in the astral dark near Telogrus Rift, K’aresh shows the terrible fate of a world devoured by a Void Lord, giving urgent stakes to the Worldsoul Saga as Azeroth’s champions fight to prevent the same doom.',
      ],
    }],
    keywords: ['The War Within cosmos', 'K’aresh', 'Tazavesh', 'Ethereals', 'Void Lords', 'Great Dark Beyond'],
  },
  forever: {
    metaDescription: 'Chart the Great Dark Beyond in WoW Forever: Azeroth, its twin moons, the Sun, and Skywall’s floating realm of Zephras Isle.',
    lead: 'In World of Warcraft Forever, the cosmic chart pairs classic Azeroth and its moons with Skywall, the Elemental Plane of Air where the Skyborne dwell upon the floating homeland of Zephras Isle.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Expanding the classic cosmos without leaping forward into Outland or the Shattering, Forever opens the sunlit cloud-realms of Skywall above Azeroth, linking Zephras Isle directly to the ancient continents below.',
      ],
    }],
    keywords: ['WoW Forever cosmos', 'Skywall', 'Zephras Isle', 'Skyborne', 'Great Dark Beyond'],
  },
};

// ---------------------------------------------------------------------------
// 3. Battle for Azeroth Expedition Islands (11 islands + Uncharted Island)
// ---------------------------------------------------------------------------
const expeditionIslands = {
  crestfall: {
    metaDescription: 'Explore Crestfall in Battle for Azeroth: a haunted Kul Tiran isle scarred by Second War dragonfire, undead sailors, and contested Azerite veins.',
    lead: 'Crestfall is a storm-lashed Kul Tiran island south of Baradin Bay, forever scarred by the Second War naval battle where red dragons burned Admiral Derek Proudmoore’s fleet.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'During the Fourth War, fresh Azerite eruptions draw Alliance and Horde expeditions back to Crestfall’s drowned shipwrecks and ruined lighthouses, where restless Kul Tiran specters, dragonflight remnants, and sea giants contest the shore.',
      ],
    }],
    keywords: ['Crestfall', 'Battle for Azeroth', 'Island Expedition', 'Kul Tiras', 'Derek Proudmoore', 'Azerite'],
  },
  'dread-chain': {
    metaDescription: 'Explore the Dread Chain in Battle for Azeroth: jagged northern isles gripped by vrykul raiders, frostbound cliffs, and volatile Azerite geysers.',
    lead: 'The Dread Chain is a cold, rocky archipelago in the northern Great Sea where sea-forged vrykul clans, frost giants, and storm drakes clash over newly erupted Azerite deposits.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Navigating the Dread Chain’s narrow sea-stacks and mist-shrouded coves during Battle for Azeroth pits expeditions against savage vrykul warbands, necromancers, and rival faction crews racing to strip the archipelago’s veins.',
      ],
    }],
    keywords: ['Dread Chain', 'Battle for Azeroth', 'Island Expedition', 'Vrykul', 'Azerite'],
  },
  havenswood: {
    metaDescription: 'Explore Havenswood in Battle for Azeroth: a mist-bound Gilnean colony abandoned to worgen, Drust dark magic, and Azerite-hungry invaders.',
    lead: 'Havenswood is a fog-shrouded former Gilnean settlement nestled in the northern sea, its timbered town square and autumnal woods haunted by feral worgen and encroaching wilderness.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Cut off after Gilneas raised the Greymane Wall, Havenswood’s abandoned chapels and farmsteads became a battleground in Battle for Azeroth as Horde and Alliance ships arrive to harvest Azerite amid spirits, witches, and scavengers.',
      ],
    }],
    keywords: ['Havenswood', 'Battle for Azeroth', 'Island Expedition', 'Gilneas', 'Worgen', 'Azerite'],
  },
  jorundall: {
    metaDescription: 'Explore Jorundall in Battle for Azeroth: an ancient vrykul fortress isle crowned by storm-beaten halls, burial cairns, and rich Azerite fissures.',
    lead: 'Jorundall is a storied vrykul island citadel of towering stone halls and pine-clad ridges where rival Jarls once tested their warriors long before the Fourth War reached its beaches.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'In Battle for Azeroth, Azerite fissures cracking through Jorundall’s ancestral barrows attract Stormheim vrykul, twilight cultists, and faction expedition teams fighting across its terraced hillforts.',
      ],
    }],
    keywords: ['Jorundall', 'Battle for Azeroth', 'Island Expedition', 'Vrykul', 'Azerite'],
  },
  'molten-cay': {
    metaDescription: 'Explore Molten Cay in Battle for Azeroth: a volcanic South Seas isle of overgrown Zandalari ruins, magma vents, and fierce Azerite skirmishes.',
    lead: 'Molten Cay is a smoldering volcanic island in the South Seas where ancient Zandalari stonework crumbles beside active lava channels and steaming jungle craters.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'During Battle for Azeroth’s Azerite rush, fire elementals, pygmies, and Venture Company miners swarm Molten Cay’s basalt ridges while Alliance and Horde landing parties race to claim its superheated crystal seams.',
      ],
    }],
    keywords: ['Molten Cay', 'Battle for Azeroth', 'Island Expedition', 'South Seas', 'Zandalari', 'Azerite'],
  },
  'rotting-mire': {
    metaDescription: 'Explore the Rotting Mire in Battle for Azeroth: a fetid mangrove bog crawling with bog beasts, witch covens, sunken ruins, and Azerite pools.',
    lead: 'The Rotting Mire is a sunken, stagnant swampland of twisted roots and murky bayous where decayed ruins and venomous wildlife guard glowing pockets of raw Azerite.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Expeditions wading into the Rotting Mire during Battle for Azeroth contend with saurok stalkers, mogu warbands, and spore-choked marshes as the faction war spills into every dark tidal inlet.',
      ],
    }],
    keywords: ['Rotting Mire', 'Battle for Azeroth', 'Island Expedition', 'Swamp', 'Azerite'],
  },
  'skittering-hollow': {
    metaDescription: 'Explore Skittering Hollow in Battle for Azeroth: a cavern-riddled isle overrun by silithid and nerubian broods drawn to pulsing Azerite seams.',
    lead: 'Skittering Hollow is a honeycombed coastal island whose dry gorges and subterranean burrows teem with chitinous aqir descendants drawn by the planet’s bleeding lifeblood.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'In Battle for Azeroth, the resonance of fresh Azerite awakens hives of spider-kin, kobolds, and nerubian scavengers across Skittering Hollow’s canyons, forcing expedition crews to fight underground and along the cliffs.',
      ],
    }],
    keywords: ['Skittering Hollow', 'Battle for Azeroth', 'Island Expedition', 'Nerubians', 'Azerite'],
  },
  'snowblossom-village': {
    metaDescription: 'Explore Snowblossom Village in Battle for Azeroth: a serene pandaren valley of bamboo and shrines disrupted by mantid, hozen, and Azerite raids.',
    lead: 'Snowblossom Village is a tranquil pandaren island outpost of terraced farms, misty waterfalls, and white-blossomed groves lying off Pandaria’s southern sea lanes.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'The Fourth War shatters Snowblossom Village’s quiet isolation as Azerite erupts beneath its tea terraces, drawing mogu raiders, yaungol, and rival Alliance and Horde expeditions into the village’s stone courtyards.',
      ],
    }],
    keywords: ['Snowblossom Village', 'Battle for Azeroth', 'Island Expedition', 'Pandaren', 'Azerite'],
  },
  'ungol-ruins': {
    metaDescription: 'Explore Un’gol Ruins in Battle for Azeroth: ancient jungle-choked troll and hozen ruins in the South Seas rich with relics and raw Azerite.',
    lead: 'Un’gol Ruins is a dense tropical island in the South Seas where mossy stone pyramids and fractured aqueducts hide beneath canopy vines and roaring coastal surf.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'During Battle for Azeroth, quilboar raiders, jungle trolls, and hozen clans battle over Un’gol’s overgrown ziggurats as Alliance and Horde scouts mine Azerite erupting through the ancient flagstones.',
      ],
    }],
    keywords: ['Un’gol Ruins', 'Battle for Azeroth', 'Island Expedition', 'South Seas', 'Azerite'],
  },
  'verdant-wilds': {
    metaDescription: 'Explore the Verdant Wilds in Battle for Azeroth: an untamed emerald island of towering canopies, druid groves, wildkin, and glowing Azerite.',
    lead: 'The Verdant Wilds is a lush, primeval island teeming with ancient oaks, sun-dappled glades, and fierce wilderness guardians untouched by mainland empires until the Fourth War.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Drawn by potent Azerite blooms pulsing beneath the forest floor, Alliance and Horde crews clash among the Verdant Wilds’ druidic stone circles alongside dryads, furbolgs, and encroaching elemental invaders.',
      ],
    }],
    keywords: ['Verdant Wilds', 'Battle for Azeroth', 'Island Expedition', 'Druids', 'Azerite'],
  },
  'whispering-reef': {
    metaDescription: 'Explore Whispering Reef in Battle for Azeroth: a coral-ringed naga and makrura stronghold in the Great Sea steeped in Queen Azshara’s dark tides.',
    lead: 'Whispering Reef is a jagged coral atoll and sunken elven ruin in the Great Sea where Queen Azshara’s naga, tide-elementals, and murloc shoals gather around crystalline reefs.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Throughout Battle for Azeroth, Whispering Reef serves as a treacherous maritime flashpoint where expeditions harvest Azerite from tidal pools while fending off naga sea witches and looming whispers from the abyss.',
      ],
    }],
    keywords: ['Whispering Reef', 'Battle for Azeroth', 'Island Expedition', 'Naga', 'Azshara', 'Azerite'],
  },
  'uncharted-island': {
    metaDescription: 'Explore the Uncharted Island in Battle for Azeroth: the introductory Azerite expedition isle where Flynn Fairwind and Captain Rez’okun train crews.',
    lead: 'The Uncharted Island is a newly discovered Azerite-rich islet in the Great Sea where Alliance and Horde scouts first learn the art of Island Expeditions during the Fourth War.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Guided by Flynn Fairwind for Kul Tiras or Captain Rez’okun for Zandalar, champions land on this unnamed volcanic cove to outmaneuver rival faction teams, defeat local guardians, and haul Azerite back to fuel the war effort.',
      ],
    }],
    keywords: ['Uncharted Island', 'Battle for Azeroth', 'Island Expedition', 'Flynn Fairwind', 'Azerite'],
  },
};

// ---------------------------------------------------------------------------
// 4. Multi-edition & era-divergent zones, continents, cities, and celestials
//    Keys: placeId -> { classic?, forever?, retail?, midnight?, 'burning-crusade'?, ... }
// ---------------------------------------------------------------------------
const zoneEraVariants = {
  // === CELESTIALS ===
  'white-lady': {
    classic: {
      metaDescription: 'Explore the White Lady in WoW Classic: Azeroth’s pale primary moon, revered as Mu’sha by Mulgore’s tauren and Elune’s celestial sign in Kalimdor.',
      lead: 'In World of Warcraft Classic, the White Lady glows pale above pre-Cataclysm Azeroth, revered by night elves as the vessel of Elune and by tauren tribes as Mu’sha, left eye of the Earth Mother.',
      sections: [{ heading: 'In This Era', paragraphs: ['Across Classic’s untouched night skies over Darnassus, Moonglade, and Thunder Bluff, druids and priestesses watch the White Lady’s phases as a quiet constant after the Third War’s upheaval.'] }],
    },
    forever: {
      metaDescription: 'Explore the White Lady in WoW Forever: Azeroth’s bright pale moon shining over Kalimdor, Shen’dralas, and the airy peaks of Skywall’s Zephras Isle.',
      lead: 'In World of Warcraft Forever, the White Lady casts silver light over classic Kalimdor, the newly opened kaldorei city of Shen’dralas, and the cloud-swept horizons of Zephras Isle.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever’s expanded Classic+ cosmos keeps Azeroth’s larger moon at the center of kaldorei and tauren astronomy while Skyborne navigators read her tides from the high winds of Skywall.'] }],
    },
    retail: {
      metaDescription: 'Explore the White Lady in Retail WoW: Azeroth’s pale moon linked to Elune, the Night Warrior ritual at Darkshore, and Ardenweald’s cosmic cycle.',
      lead: 'In Retail World of Warcraft, the White Lady stands at the heart of deep cosmic lore, turning pitch-black during Tyrande’s Night Warrior ritual in Darkshore and tying Elune to the Winter Queen of Ardenweald.',
      sections: [{ heading: 'In This Era', paragraphs: ['From the Blue Child’s mysterious disappearance and Cataclysm return to the War of the Thorns and Midnight’s cosmic tensions, modern lore reveals the White Lady as a bridge between Azeroth and the greater cosmology.'] }],
    },
  },
  'blue-child': {
    classic: {
      metaDescription: 'Explore the Blue Child in WoW Classic: Azeroth’s smaller azure moon sailing beside the White Lady in vanilla Azeroth’s original starry skies.',
      lead: 'In World of Warcraft Classic, the Blue Child, known as Lo’sho to the tauren, orbits quietly beside the White Lady, visible in vanilla Azeroth’s original skies before its long unexplained vanishing.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic adventurers gazing up from Elwynn Forest, Mulgore, or Winterspring see both moons hanging together, capturing Azeroth’s twin-moon heavens as players first knew them in 2004.'] }],
    },
    forever: {
      metaDescription: 'Explore the Blue Child in WoW Forever: Azeroth’s smaller sapphire moon gleaming alongside the White Lady above the Classic+ world and Zephras Isle.',
      lead: 'In World of Warcraft Forever, the Blue Child remains a steady sapphire companion to the White Lady, guiding seafarers and Skyborne wayfarers across Forever’s expanded classic skies.',
      sections: [{ heading: 'In This Era', paragraphs: ['Preserved in Forever’s timeless skies, the Blue Child anchors tauren legends of Lo’sho and marks the celestial convergence honored across both classic continents and newly charted realms.'] }],
    },
    retail: {
      metaDescription: 'Explore the Blue Child in Retail WoW: Azeroth’s smaller blue moon that vanished for years before returning in Mists of Pandaria to foretell great change.',
      lead: 'In Retail World of Warcraft, the Blue Child famously vanished from Azeroth’s heavens for years before returning on the eve of Mists of Pandaria, signaling the Dragonflights’ Embrace and a new age.',
      sections: [{ heading: 'In This Era', paragraphs: ['Dragonflight and modern Warcraft chronicles recall the Embrace, the rare alignment of the White Lady and Blue Child that marks major turning points from the Aspects’ blessing to the Worldsoul Saga.'] }],
    },
  },
  sun: {
    classic: {
      metaDescription: 'Explore Azeroth’s Sun in WoW Classic: revered as An’she by Mulgore’s tauren and the golden beacon illuminating classic Kalimdor and Eastern Kingdoms.',
      lead: 'In World of Warcraft Classic, Azeroth’s Sun rises over unbroken classic horizons, revered by tauren storytellers in Mulgore as An’she, the Earth Mother’s right eye, and by high elves in ancestral song.',
      sections: [{ heading: 'In This Era', paragraphs: ['In the Classic era, tauren reverence for An’she lives primarily in oral myth and shamanic balance, years before Tahu Sagewind and Aponi Brightmane formally establish the Sunwalker paladin order.'] }],
    },
    forever: {
      metaDescription: 'Explore Azeroth’s Sun in WoW Forever: An’she’s warm light shining over classic Kalimdor, Riverglades, and the sunlit cloud-spires of Zephras Isle.',
      lead: 'In World of Warcraft Forever, the Sun, known as An’she to the tauren, bathes classic Azeroth and the high aerial spires of Zephras Isle in unbroken golden light.',
      sections: [{ heading: 'In This Era', paragraphs: ['From Mulgore’s mesa campfires to the wind-carved terraces of Skywall, Forever’s travelers look to the Sun as both seasonal keeper and mythic counterweight to the twin moons.'] }],
    },
    retail: {
      metaDescription: 'Explore Azeroth’s Sun in Retail WoW: An’she of the Sunwalkers, Belore of Quel’Thalas, and the solar star anchoring Azeroth in the Worldsoul Saga.',
      lead: 'In Retail World of Warcraft, the Sun inspires the tauren Sunwalkers’ Light magic, illuminates rebuilt Quel’Thalas as Belore, and anchors Azeroth’s planetary system amid Midnight’s encroaching Voidstorm.',
      sections: [{ heading: 'In This Era', paragraphs: ['Modern Warcraft lore links reverence for the Sun across cultures, from Mulgore’s Sunwalkers and Silvermoon’s blood elves to the radiant faith of Hallowfall’s Arathi, as a shared symbol against cosmic shadow.'] }],
    },
  },

  // === CONTINENTS ===
  kalimdor: {
    classic: {
      metaDescription: 'Explore Classic Kalimdor: the undivided Barrens, dry Thousand Needles, intact Auberdine, Thrall’s Orgrimmar, Darnassus, and Ahn’Qiraj’s Scarab Wall.',
      lead: 'Classic Kalimdor preserves the western continent four years after the Third War: the undivided Barrens stretch from Ashenvale to dry Thousand Needles, Thrall rules Orgrimmar, and Ahn’Qiraj stirs behind Silithus’s Scarab Wall.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'In World of Warcraft Classic, Kalimdor is a frontier of fragile truces. Night elves guard Teldrassil, Darkshore’s harbor at Auberdine, and Ashenvale’s ancient woods while the Horde carves a home in Durotar, Mulgore, and the vast single zone of the Barrens.',
          'Southern Kalimdor climaxes with the War Effort and the Opening of the Gates of Ahn’Qiraj in Silithus, alongside Maraudon, Dire Maul, Onyxia’s Lair in Dustwallow Marsh, and Zul’Farrak in Tanaris.',
        ],
      }],
      keywords: ['Classic Kalimdor', 'Vanilla Kalimdor map', 'Undivided Barrens', 'Ahn’Qiraj', 'Auberdine', 'Thrall Orgrimmar'],
    },
    forever: {
      metaDescription: 'Explore Forever Kalimdor: classic western Azeroth with the undivided Barrens, Mount Hyjal, and the newly charted kaldorei city of Shen’dralas.',
      lead: 'Forever Kalimdor builds upon the intact pre-Cataclysm continent, retaining the undivided Barrens, lush Teldrassil, and dry Thousand Needles while opening Mount Hyjal and the kaldorei city of Shen’dralas.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'In World of Warcraft Forever, Kalimdor avoids the Shattering’s fissures and instead expands outward along classic lines, adding Shen’dralas and Mount Hyjal to the western chart alongside timeless landmarks like Crossroads, Ratchet, and Thunder Bluff.',
        ],
      }],
      keywords: ['Forever Kalimdor', 'Classic+ Kalimdor', 'Shen’dralas', 'Mount Hyjal', 'The Barrens'],
    },
    retail: {
      metaDescription: 'Explore Retail Kalimdor in Midnight: Northern and Southern Barrens split by the Great Divide, flooded Thousand Needles, Uldum, and Sargeras’s Sword.',
      lead: 'Retail Kalimdor bears the scars of every modern era: the Cataclysm’s Great Divide splits the Barrens, seas fill Thousand Needles, Uldum and Mount Hyjal stand open, and Sargeras’s colossal sword towers over Silithus.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Across Cataclysm, Battle for Azeroth, and Midnight, Kalimdor transformed dramatically: Bilgewater goblins reshaped Azshara into a Horde symbol, Garrosh reinforced Orgrimmar in dark iron, Theramore and Teldrassil fell in faction wars, and Sargeras’s blade pierced Silithus.',
          'Today’s Retail continent chart spans Azuremyst Isle, Mount Hyjal, Uldum, Northern and Southern Barrens, and Ahn’Qiraj: The Fallen Kingdom, with Zidormi offering glimpses of earlier timelines in Darkshore, Dustwallow Marsh, and Silithus.',
        ],
      }],
      keywords: ['Retail Kalimdor', 'Post-Cataclysm Kalimdor', 'Great Divide', 'Uldum', 'Silithus Wound', 'Midnight Kalimdor'],
    },
  },
  'eastern-kingdoms': {
    classic: {
      metaDescription: 'Explore Classic Eastern Kingdoms: intact Loch Modan, thriving Southshore, Alterac Mountains, undivided Stranglethorn Vale, and Blackrock Mountain.',
      lead: 'Classic Eastern Kingdoms charts the pre-Cataclysm east: Stormwind and Ironforge anchor Khaz Modan and Elwynn, Southshore holds Lordaeron’s coast, Alterac stands distinct, and Stranglethorn Vale stretches unbroken to Booty Bay.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'In World of Warcraft Classic, adventurers fight the Defias Brotherhood in Westfall, clash between Southshore and Tarren Mill in Hillsbrad, brave Scarlet Crusade and Scourge strongholds in the Plaguelands, and conquer Blackrock Mountain’s Molten Core and Blackwing Lair.',
          'The northern passages to Quel’Thalas and the gates of Gilneas remain sealed, keeping Classic’s eastern map focused on the surviving Seven Kingdoms, Khaz Modan, and the Gurubashi jungles of Stranglethorn.',
        ],
      }],
      keywords: ['Classic Eastern Kingdoms', 'Vanilla Eastern Kingdoms map', 'Blackrock Mountain', 'Southshore', 'Stranglethorn Vale'],
    },
    forever: {
      metaDescription: 'Explore Forever Eastern Kingdoms: pre-Cataclysm Stormwind, Ironforge, Alterac, and Stranglethorn expanded with the new Riverglades frontier.',
      lead: 'Forever Eastern Kingdoms preserves the unbroken classic kingdoms, from intact Loch Modan and Alterac Mountains to Stranglethorn Vale, while opening the fresh eastern river country of Riverglades.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'In World of Warcraft Forever, Stonewrought Dam still holds Loch Modan’s waters and Southshore still welcomes Alliance ships, while travelers can venture into the newly charted Riverglades alongside classic dungeons and raids.',
        ],
      }],
      keywords: ['Forever Eastern Kingdoms', 'Classic+ Eastern Kingdoms', 'Riverglades', 'Stormwind', 'Stranglethorn Vale'],
    },
    retail: {
      metaDescription: 'Explore Retail Eastern Kingdoms in Midnight: shattered Loch Modan, Gilneas, Twilight Highlands, split Stranglethorn, and seamlessly linked Quel’Thalas.',
      lead: 'Retail Eastern Kingdoms reflects two decades of upheaval: Cataclysm opened Gilneas, Tol Barad, Vashj’ir, and Twilight Highlands, split Stranglethorn in two, and in Midnight unified rebuilt Quel’Thalas into the northern coast.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Across modern expansions, Deathwing drained Loch Modan and scarred the Badlands, the Forsaken blighted Southshore and absorbed Alterac into Hillsbrad, and the Fourth War saw Stromgarde rebuilt and Gilneas eventually reclaimed.',
          'In Midnight, the northern borderlands connect directly to the revamped Eversong Woods, Silvermoon City, and Zul’Aman as the Eastern Kingdoms brace against Xal’atath’s Voidstorm.',
        ],
      }],
      keywords: ['Retail Eastern Kingdoms', 'Post-Cataclysm Eastern Kingdoms', 'Twilight Highlands', 'Gilneas', 'Quel’Thalas', 'Midnight'],
    },
  },

  // === KALIMDOR ZONES ===
  durotar: {
    classic: {
      metaDescription: 'Explore Classic Durotar: the Valley of Trials, Sen’jin Village, Zalazane’s Echo Isles, Razor Hill, and the road north to Thrall’s Orgrimmar.',
      lead: 'In World of Warcraft Classic, Durotar is the newly settled orcish homeland where fresh recruits march from the Valley of Trials past Sen’jin Village and Razor Hill while battling Kul Tiran marines and Zalazane’s hexed Echo Isles.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before the Cataclysm flooded Tiragarde Keep and swelled the Southfury River, Classic Durotar’s dry canyons test young orcs and Darkspear trolls against Burning Blade cultists in Skull Rock and Razormane quilboar.'] }],
      keywords: ['Classic Durotar', 'Valley of Trials', 'Razor Hill', 'Sen’jin Village', 'Echo Isles', 'Zalazane'],
    },
    forever: {
      metaDescription: 'Explore Forever Durotar: Thrall’s unbroken red-rock homeland linking the Valley of Trials, Echo Isles, and Razor Hill to Orgrimmar in Classic+.',
      lead: 'In World of Warcraft Forever, Durotar retains its sun-baked Classic canyons and unflooded coastline, guiding orc and troll adventurers from the Valley of Trials toward Orgrimmar and Forever’s wider world.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever’s Durotar keeps the dry coastal cliffs and original settlements intact while serving as the Horde’s gateway to zeppelin routes, the undivided Barrens, and Skywall connections.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Durotar in Midnight: the flooded ruins of Tiragarde Keep, reclaimed Darkspear Echo Isles, Dranosh’ar Blockade, and iron Orgrimmar.',
      lead: 'In Retail World of Warcraft, post-Cataclysm Durotar bears the Southfury’s floodwaters over Tiragarde Keep, the reclaimed Darkspear capital on the Echo Isles, and Garrosh’s fortified Dranosh’ar Blockade outside Orgrimmar.',
      sections: [{ heading: 'In This Era', paragraphs: ['Reshaped by the Shattering, the Darkspear Rebellion, and the Siege of Orgrimmar, and later home to the revived orcish Kosh’harg festival outside Razor Hill, modern Durotar reflects decades of Horde evolution.'] }],
      keywords: ['Retail Durotar', 'Cataclysm Durotar', 'Dranosh’ar Blockade', 'Echo Isles', 'Kosh’harg'],
    },
  },
  mulgore: {
    classic: {
      metaDescription: 'Explore Classic Mulgore: Cairne Bloodhoof’s peaceful tauren grasslands from Camp Narache and Bloodhoof Village to the high mesas of Thunder Bluff.',
      lead: 'In World of Warcraft Classic, Mulgore is a tranquil tauren sanctuary under High Chieftain Cairne Bloodhoof, stretching from Red Cloud Mesa and Bloodhoof Village to Thunder Bluff without a border wall.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic tauren initiates earn their rites of the Earth Mother across open plains threatened by Venture Company miners, Palemane gnolls, and Bristleback quilboar before taking the open road east into the undivided Barrens.'] }],
      keywords: ['Classic Mulgore', 'Camp Narache', 'Bloodhoof Village', 'Cairne Bloodhoof', 'Thunder Bluff'],
    },
    forever: {
      metaDescription: 'Explore Forever Mulgore: the timeless tauren heartland of Stonebull Lake, Bloodhoof Village, and Thunder Bluff in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Mulgore preserves its open pre-Cataclysm pass into the Barrens, sheltering Bloodhoof Village, Red Rocks, and Thunder Bluff beneath wide Kalimdor skies.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever keeps Mulgore’s gentle Classic pacing intact, linking tauren shamans and druids from Camp Narache directly to the eastern savanna and Forever’s newly opened Kalimdor routes.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Mulgore: Baine Bloodhoof’s fortified Great Gate guarding the tauren homeland after the Shattering, plus the Darkmoon Faire portal.',
      lead: 'In Retail World of Warcraft, Baine Bloodhoof guards Mulgore behind the towering stone Great Gate erected after the Cataclysm and Camp Taurajo’s fall, while the Darkmoon Faire portal beckons outside Thunder Bluff.',
      sections: [{ heading: 'In This Era', paragraphs: ['Following Cairne’s death and Magatha Grimtotem’s failed coup, Retail Mulgore tells the story of a resilient tauren people securing Red Cloud Mesa against Bristleback invaders while welcoming Highmountain kin.'] }],
      keywords: ['Retail Mulgore', 'Great Gate', 'Baine Bloodhoof', 'Darkmoon Faire', 'Cataclysm Mulgore'],
    },
  },
  'the-barrens': {
    classic: {
      metaDescription: 'Explore Classic Barrens: the iconic undivided savanna spanning Crossroads, Ratchet, Camp Taurajo, Wailing Caverns, and Razorfen dungeons.',
      lead: 'In World of Warcraft Classic, the Barrens is Azeroth’s vast, undivided central savanna, stretching uninterrupted from the Crossroads and Ratchet south past Camp Taurajo to Razorfen Kraul and Razorfen Downs.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Before Deathwing tore open the Great Divide, the Barrens served as the quintessential Horde leveling rite of passage: hunting with Mankrik, delving into Wailing Caverns beneath the Lushwater Oasis, and taking Ratchet’s boat across the Great Sea to Booty Bay.',
          'Centaur raiding parties, Kolkar clans, Venture Co. shredders, and Bael Modan dwarves contest the dusty plains across one sprawling continuous map.',
        ],
      }],
      keywords: ['Classic Barrens', 'The Barrens map', 'Crossroads', 'Wailing Caverns', 'Ratchet', 'Camp Taurajo', 'Mankrik'],
    },
    forever: {
      metaDescription: 'Explore Forever Barrens: the classic undivided savanna uniting Crossroads, Ratchet, Wailing Caverns, and Camp Taurajo in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, the Barrens remains whole and unscarred by lava fissures, preserving the iconic northern-to-southern road from the Crossroads and Ratchet to Camp Taurajo and Razorfen.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Forever keeps the Classic Barrens’ sweeping openness intact as Kalimdor’s central hub, connecting Durotar, Mulgore, Ashenvale, Stonetalon, and Thousand Needles while feeding travelers into Forever’s expanded classic frontier.',
        ],
      }],
      keywords: ['Forever Barrens', 'Classic+ Barrens', 'Crossroads', 'Ratchet', 'Camp Taurajo'],
    },
  },
  'northern-barrens': {
    retail: {
      metaDescription: 'Explore Northern Barrens in Retail WoW: post-Cataclysm Crossroads, Ratchet, Wailing Caverns, and the molten edge of Deathwing’s Great Divide.',
      lead: 'Carved out when Deathwing split the classic Barrens across the molten Great Divide, Northern Barrens spans the Crossroads, Ratchet, Wailing Caverns, and newly greening oases along the northern chasm.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'In Cataclysm and later Retail eras, the Crossroads remains a bustling Horde hub, now facing Alliance patrols from Northwatch Hold and razed outposts while Naralex’s recovered druids tend the Forgotten Pools above Wailing Caverns.',
          'Unlike Classic’s single unbroken savanna, travelers must now skirt the smoldering lava gorge of the Great Divide to cross south into the war-torn Southern Barrens.',
        ],
      }],
      keywords: ['Northern Barrens', 'Cataclysm Barrens', 'Great Divide', 'Crossroads', 'Ratchet', 'Wailing Caverns'],
    },
  },
  'southern-barrens': {
    retail: {
      metaDescription: 'Explore Southern Barrens in Retail WoW: the ruins of Camp Taurajo, Honor’s Stand, overgrown Overgrowth jungle, and Razorfen frontlines.',
      lead: 'Split off by the Cataclysm’s Great Divide, Southern Barrens is a scarred warzone marked by the smoking ruins of Camp Taurajo, Alliance Honor’s Stand, the runaway Overgrowth jungle, and Razorfen Downs.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Where Classic travelers once rode peacefully down the Gold Road to Thousand Needles, Retail’s Southern Barrens erupts into bitter Alliance–Horde conflict following the razing of Camp Taurajo and the rise of Fort Triumph and Desolation Hold.',
          'A runaway druidic experiment bursts into the tangled Overgrowth across the central plains while the shattered Great Lift now plunges toward flooded Thousand Needles.',
        ],
      }],
      keywords: ['Southern Barrens', 'Cataclysm Barrens', 'Camp Taurajo', 'Great Divide', 'Overgrowth', 'Razorfen'],
    },
  },
  teldrassil: {
    classic: {
      metaDescription: 'Explore Classic Teldrassil: the newly grown World Tree of Shadowglen, Dolanaar, and Darnassus four years after the Third War in WoW Classic.',
      lead: 'In World of Warcraft Classic, Teldrassil stands freshly grown off northern Kalimdor as a towering twilight canopy sheltering Shadowglen, Dolanaar, Ban’ethil Barrow Den, and the walled capital of Darnassus.',
      sections: [{ heading: 'In This Era', paragraphs: ['Planted by Archdruid Fandral Staghelm without the Bronze and Red Aspects’ full blessing, Classic Teldrassil struggles with early corruption among timberlings and Gnarlpine furbolgs as young kaldorei begin their path.'] }],
      keywords: ['Classic Teldrassil', 'Shadowglen', 'Dolanaar', 'Darnassus', 'World Tree'],
    },
    forever: {
      metaDescription: 'Explore Forever Teldrassil: the unburned night elf World Tree of Shadowglen, Dolanaar, and Darnassus standing tall in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Teldrassil endures lush and unburned above the Veiled Sea, preserving Shadowglen, Starbreeze Village, and Darnassus as the thriving crown of Classic+ Kalimdor.',
      sections: [{ heading: 'In This Era', paragraphs: ['Untouched by the War of the Thorns, Forever’s Teldrassil anchors northern Kalimdor’s kaldorei routes alongside Darkshore and Forever’s newly opened night elf city of Shen’dralas.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Teldrassil: the tragic ashes of the War of the Thorns, its Cataclysm-blessed history, and Zidormi’s timeline view of the World Tree.',
      lead: 'In Retail World of Warcraft, Teldrassil’s boughs carry both the blessing Alexstrasza and Ysera granted in Cataclysm and the searing tragedy of its burning during the War of the Thorns.',
      sections: [{ heading: 'In This Era', paragraphs: ['Sylvanas Windrunner’s Horde burned Teldrassil at the outbreak of the Fourth War, driving night elf survivors toward Stormwind and later Amirdrassil. Even so, Zidormi in Darkshore lets travelers revisit the tree as it stood before the flames.'] }],
      keywords: ['Retail Teldrassil', 'Burning of Teldrassil', 'War of the Thorns', 'Zidormi', 'Darnassus'],
    },
  },
  darkshore: {
    classic: {
      metaDescription: 'Explore Classic Darkshore: intact Auberdine harbor, misty kaldorei beaches, Master’s Glaive, and ancient Highborne ruins in WoW Classic.',
      lead: 'In World of Warcraft Classic, Darkshore centers on the bustling wooden harbor of Auberdine, linking Teldrassil’s boats to misty beaches, Bashal’Aran’s ruins, and the mysterious Old God glaive in the south.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Deathwing’s tidal waves smashed Auberdine into the sea, Classic Darkshore offers tranquil rain-soaked shores where Alliance adventurers aid Sentinels, investigate Blackwood furbolgs, and ride south into Ashenvale.'] }],
      keywords: ['Classic Darkshore', 'Auberdine', 'Master’s Glaive', 'Night Elves', 'Kalimdor'],
    },
    forever: {
      metaDescription: 'Explore Forever Darkshore: unbroken Auberdine port, misty northern coasts, and classic kaldorei sea routes connecting Teldrassil and Stormwind.',
      lead: 'In World of Warcraft Forever, Darkshore’s coast remains whole with Auberdine’s piers ferrying travelers between Teldrassil, Stormwind Harbor, and the wild woods of northern Kalimdor.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever preserves Auberdine as a living coastal crossroads untouched by Cataclysm tsunamis or Fourth War sieges, keeping Classic’s moody starlit shore intact.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Darkshore: shattered Cataclysm coastlines, Lor’danel, the Battle for Darkshore Warfront, and Tyrande’s Night Warrior awakening.',
      lead: 'In Retail World of Warcraft, Darkshore bears twin scars: Deathwing’s tidal waves ruined Auberdine and forced survivors north to Lor’danel, and the Fourth War turned the blackened coast into the Battle for Darkshore Warfront.',
      sections: [{ heading: 'In This Era', paragraphs: ['Here Malfurion fought Sylvanas during the War of the Thorns, and Tyrande Whisperwind performed the ancient Night Warrior ritual beneath a darkened White Lady to reclaim the shore from the Forsaken.'] }],
      keywords: ['Retail Darkshore', 'Battle for Darkshore', 'Lor’danel', 'Night Warrior', 'Cataclysm Darkshore'],
    },
  },
  ashenvale: {
    classic: {
      metaDescription: 'Explore Classic Ashenvale: Astranaar, Splintertree Post, Warsong logging skirmishes, and Blackfathom Deeps in vanilla Kalimdor’s ancient woods.',
      lead: 'In World of Warcraft Classic, Ashenvale is a lush kaldorei frontier where Warsong Gulch skirmishes rage between Astranaar’s Sentinels and Grommash’s lumber camps around Splintertree Post and Demon Fall Canyon.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Ashenvale balances serene moonwells and Blackfathom Deeps along the Zoram Strand with fierce PvP border clashes at Silverwing Refuge and the Warsong Lumber Camp.'] }],
      keywords: ['Classic Ashenvale', 'Astranaar', 'Splintertree Post', 'Warsong Gulch', 'Blackfathom Deeps'],
    },
    forever: {
      metaDescription: 'Explore Forever Ashenvale: ancient moonlit forest trails linking Astranaar, Zoram Strand, and Splintertree Post in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Ashenvale preserves its pre-Cataclysm canopy unscarred by lava eruptions, bridging Darkshore, Felwood, and the undivided Barrens across classic contested woods.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever retains Ashenvale’s intact central forests and timeless Sentinel-versus-Warsong border tension without the volcanic fissures of the Shattering.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Ashenvale: the erupting Fire Scar Shrine volcano, Garrosh’s Warsong offensive, and War of the Thorns battlegrounds.',
      lead: 'In Retail World of Warcraft, the Cataclysm split Ashenvale’s heart with a belching volcano at Fire Scar Shrine while Garrosh’s Horde pushed deep toward Astranaar, an advance later echoed during the War of the Thorns.',
      sections: [{ heading: 'In This Era', paragraphs: ['From lava rivers cutting through central glades to fortified Mor’shan Ramparts and Silverwind Refuge, Retail Ashenvale tells the story of a sacred forest repeatedly tested by total war.'] }],
      keywords: ['Retail Ashenvale', 'Cataclysm Ashenvale', 'Fire Scar Shrine', 'Astranaar', 'War of the Thorns'],
    },
  },
  'thousand-needles': {
    classic: {
      metaDescription: 'Explore Classic Thousand Needles: dry sandstone spires, Freewind Post, the Great Lift, and goblin-gnome races across the Shimmering Flats.',
      lead: 'In World of Warcraft Classic, Thousand Needles is a bone-dry desert canyon of towering mesas, home to tauren Freewind Post, Grimtotem cliffs, and the legendary goblin-versus-gnome Mirage Raceway on the Shimmering Flats.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Cataclysm’s floodwaters drowned the entire canyon, Classic adventurers rode down the Great Lift to cross dusty mesa bridges and race rocket cars across the salt flats of eastern Thousand Needles.'] }],
      keywords: ['Classic Thousand Needles', 'Shimmering Flats', 'Mirage Raceway', 'Freewind Post', 'Great Lift'],
    },
    forever: {
      metaDescription: 'Explore Forever Thousand Needles: the dry desert canyon, towering mesas, Freewind Post, and Shimmering Flats raceway in WoW Forever.',
      lead: 'In World of Warcraft Forever, Thousand Needles stays dry and unflooded, preserving Freewind Post’s sky-bridges and the bustling Mirage Raceway across the gleaming salt beds of the Shimmering Flats.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever lets players traverse the original canyon floor between the Barrens, Feralas, and Tanaris without boats, keeping Classic’s most beloved desert raceway alive.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Thousand Needles: the flooded inland sea created by Cataclysm, Speedbarge floating town, and Grimtotem raids atop canyon peaks.',
      lead: 'In Retail World of Warcraft, the Cataclysm breached the sea wall and flooded Thousand Needles into a vast inland ocean, turning its spires into islands and replacing the Mirage Raceway with Fizzle & Pozzik’s Speedbarge.',
      sections: [{ heading: 'In This Era', paragraphs: ['Retail travelers pilot riverboats between drowned canyons, battle Twilight’s Hammer cultists and Southsea pirates, and help tauren defenders reclaim Freewind Post from Magatha Grimtotem’s takeover.'] }],
      keywords: ['Retail Thousand Needles', 'Flooded Thousand Needles', 'Speedbarge', 'Cataclysm Thousand Needles'],
    },
  },
  'stonetalon-mountains': {
    classic: {
      metaDescription: 'Explore Classic Stonetalon Mountains: Venture Co. logging at Windshear Crag, Sun Rock Retreat, Stonetalon Peak, and the Charred Vale in Classic.',
      lead: 'In World of Warcraft Classic, Stonetalon Mountains winds from Webwinder Path past Venture Company shredders at Windshear Crag to Sun Rock Retreat, the harpy-haunted Charred Vale, and peaceful Stonetalon Peak.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Stonetalon highlights the struggle to curb goblin clear-cutting and elemental unrest along the narrow mountain pass linking the Barrens, Desolace, and Ashenvale.'] }],
      keywords: ['Classic Stonetalon Mountains', 'Sun Rock Retreat', 'Windshear Crag', 'Stonetalon Peak'],
    },
    forever: {
      metaDescription: 'Explore Forever Stonetalon Mountains: intact Thal’darah Grove, Sun Rock Retreat, and classic mountain trails linking the Barrens to Desolace.',
      lead: 'In World of Warcraft Forever, Stonetalon Mountains retains its pre-Cataclysm passes and quiet druidic groves, connecting Sun Rock Retreat and Stonetalon Peak before faction superweapons scarred the valley.',
      sections: [{ heading: 'In This Era', paragraphs: ['Untouched by Overlord Krom’gar’s bomb, Forever’s Stonetalon preserves the original mining canyons, tranquil peak groves, and rugged frontier quests of vanilla Kalimdor.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Stonetalon Mountains: the Cataclysm mana-bomb crater at Thal’darah Grove, Krom’gar Fortress, and Garrosh’s famous verdict.',
      lead: 'In Retail World of Warcraft, Stonetalon Mountains escalates into brutal faction warfare when Overlord Krom’gar’s bomb annihilates Alliance Thal’darah Grove, provoking Warchief Garrosh Hellscream’s infamous execution of his own general.',
      sections: [{ heading: 'In This Era', paragraphs: ['Post-Cataclysm Stonetalon also opens direct mountain passes from Ashenvale and Desolace, replacing the quiet Charred Vale with fiery elemental rifts and heavily fortified faction bases.'] }],
      keywords: ['Retail Stonetalon Mountains', 'Cataclysm Stonetalon', 'Thal’darah Grove', 'Krom’gar'],
    },
  },
  desolace: {
    classic: {
      metaDescription: 'Explore Classic Desolace: barren grey plains, the Kodo Graveyard, warring centaur clans, Shadowprey Village, and subterranean Maraudon.',
      lead: 'In World of Warcraft Classic, Desolace is a bleak, ash-grey wasteland where four rival centaur clans wage endless war around the Kodo Graveyard, Nijel’s Point, Shadowprey Village, and the sacred caverns of Maraudon.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic adventurers choose sides between the Gelkis and Magram centaur tribes, battle Burning Blade demons at Mannoroc Coven, and descend into Maraudon to confront Princess Theradras.'] }],
      keywords: ['Classic Desolace', 'Kodo Graveyard', 'Maraudon', 'Gelkis', 'Magram', 'Shadowprey Village'],
    },
    forever: {
      metaDescription: 'Explore Forever Desolace: classic grey steppes, the Kodo Graveyard, Maraudon’s caverns, and neighboring routes toward Shen’dralas in WoW Forever.',
      lead: 'In World of Warcraft Forever, Desolace keeps its starkly atmospheric Classic wastes, warring centaur clans, and Maraudon depths intact along western Kalimdor’s coast.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before the Cataclysm brought lush Cenarion Wildlands to its center, Forever’s Desolace preserves the lonely nomadic mood of vanilla Kalimdor’s central wastes.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Desolace: the emerald Cenarion Wildlands blooming after Cataclysm, Karnum’s Glade, and united centaur tribes beside Maraudon.',
      lead: 'In Retail World of Warcraft, the Cataclysm cracked Desolace’s crust and released subterranean springs, causing the vibrant green Cenarion Wildlands to bloom right in the heart of the once-barren desert.',
      sections: [{ heading: 'In This Era', paragraphs: ['Druids at Karnum’s Glade work to nurture the unexpected oasis while fighting off naga from Slitherblade Shore and demonic remnants around Sargeron and Maraudon.'] }],
      keywords: ['Retail Desolace', 'Cenarion Wildlands', 'Cataclysm Desolace', 'Karnum’s Glade'],
    },
  },
  feralas: {
    classic: {
      metaDescription: 'Explore Classic Feralas: Feathermoon Stronghold on Sardor Isle, Camp Mojache, Twin Colossals, and the Highborne ruins of Dire Maul.',
      lead: 'In World of Warcraft Classic, Feralas unfolds as an ancient emerald rainforest guarding Sardor Isle’s Feathermoon Stronghold, Horde Camp Mojache, the Twin Colossals, and the three-wing Highborne citadel of Dire Maul.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic explorers ride ferries out to island-bound Feathermoon Stronghold, hunt yeti and Gordunni ogres beneath towering trees, and brave Dire Maul’s Eldre’Thalas ruins for Shen’dralar relics.'] }],
      keywords: ['Classic Feralas', 'Dire Maul', 'Feathermoon Stronghold', 'Camp Mojache', 'Eldre’Thalas'],
    },
    forever: {
      metaDescription: 'Explore Forever Feralas: classic towering rainforests, Feathermoon Stronghold, Dire Maul, and ancient kaldorei highways in WoW Forever.',
      lead: 'In World of Warcraft Forever, Feralas keeps Sardor Isle unflooded and preserves Feathermoon Stronghold, Camp Mojache, and Dire Maul in their classic pre-Cataclysm splendor.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever’s lush rainforest connects western Kalimdor’s Highborne history, from Dire Maul’s forgotten libraries to the untouched island fortress offshore.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Feralas: New Feathermoon on the mainland after Cataclysm flooded Sardor Isle, Cho’gall’s cultists, and emerald dragons at Dream Bough.',
      lead: 'In Retail World of Warcraft, Cataclysm waves drowned Sardor Isle and forced the Sentinels to rebuild Feathermoon Stronghold on the mainland, while Twilight’s Hammer and naga encroach upon the ancient jungle.',
      sections: [{ heading: 'In This Era', paragraphs: ['Alongside mainland New Feathermoon and Horde Stonemaul Hold, Retail Feralas intertwines Dire Maul’s restored Highborne with the green dragonflight’s vigil at the Dream Bough.'] }],
      keywords: ['Retail Feralas', 'Cataclysm Feralas', 'New Feathermoon', 'Dire Maul'],
    },
  },
  'dustwallow-marsh': {
    classic: {
      metaDescription: 'Explore Classic Dustwallow Marsh: Jaina Proudmoore’s intact Theramore Isle, Brackenwall Village, Alcaz Island, and Onyxia’s Lair.',
      lead: 'In World of Warcraft Classic, Dustwallow Marsh surrounds Lady Jaina Proudmoore’s thriving port of Theramore Isle, the Horde outpost of Brackenwall Village, grim bog dragons, and the feared raid of Onyxia’s Lair.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Dustwallow Marsh centers on fragile post-Third War diplomacy at Theramore, Stonemaul ogre politics, and the epic attunement culminating inside Onyxia’s cavern in the southern wyrmbog.'] }],
      keywords: ['Classic Dustwallow Marsh', 'Theramore Isle', 'Onyxia’s Lair', 'Jaina Proudmoore', 'Brackenwall Village'],
    },
    forever: {
      metaDescription: 'Explore Forever Dustwallow Marsh: thriving Theramore Isle, Brackenwall Village, Mudsprocket, and Onyxia’s Lair in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Theramore Isle stands proud and unharmed on Dustwallow Marsh’s coast, linking eastern Kalimdor’s ferries to Brackenwall Village and Onyxia’s brooding cavern.',
      sections: [{ heading: 'In This Era', paragraphs: ['Untouched by Garrosh’s mana bomb, Forever preserves Dustwallow’s misty marsh roads, goblin waystations, and classic black dragonflight intrigue.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Dustwallow Marsh: the arcane crater of Theramore’s Fall, Zidormi’s timeline shift, Mudsprocket, and Onyxia’s Lair.',
      lead: 'In Retail World of Warcraft, Dustwallow Marsh is defined by the arcane crater where Garrosh Hellscream’s Focusing Iris mana bomb obliterated Theramore Isle before Mists of Pandaria.',
      sections: [{ heading: 'In This Era', paragraphs: ['While Zidormi allows travelers to step back to intact Theramore, the modern marsh remembers the tragedy that hardened Jaina Proudmoore and ignited all-out war across Kalimdor and Pandaria.'] }],
      keywords: ['Retail Dustwallow Marsh', 'Theramore Crater', 'Fall of Theramore', 'Zidormi', 'Onyxia’s Lair'],
    },
  },
  tanaris: {
    classic: {
      metaDescription: 'Explore Classic Tanaris: neutral goblin Gadgetzan, Zul’Farrak troll ruins, Steamwheedle Port, and the sealed bronze gates of Caverns of Time.',
      lead: 'In World of Warcraft Classic, Tanaris is a sun-scorched desert anchored by the neutral goblin trade hub of Gadgetzan, Southsea pirate coves, the sand-troll city of Zul’Farrak, and the mysteriously sealed Caverns of Time.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Tanaris sits well inland from the southern sea: Steamwheedle Port bustles along the east coast, silithid hives burrow beneath the dunes, and bronze dragons guard the unopened Caverns of Time.'] }],
      keywords: ['Classic Tanaris', 'Gadgetzan', 'Zul’Farrak', 'Steamwheedle Port', 'Tanaris desert'],
    },
    forever: {
      metaDescription: 'Explore Forever Tanaris: bustling Gadgetzan, Steamwheedle Port, Zul’Farrak, and classic desert trade routes in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Tanaris retains its classic unflooded coastline, keeping Steamwheedle Port dry while Gadgetzan links southern Kalimdor’s roads to Un’Goro Crater and Zul’Farrak.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever preserves Tanaris’s golden desert trade crossroads, letting adventurers roam from the Shimmering Flats border to Lost Rigger Cove and Uldum’s ancient sealed gates.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Tanaris: waterfront Gadgetzan after Cataclysm floods, the open Caverns of Time timeways, and the breached gateway to Uldum.',
      lead: 'In Retail World of Warcraft, Cataclysm floodwaters turned Gadgetzan into a seaside port, shattered Steamwheedle Port, opened the monumental gates to Uldum, and made the Caverns of Time a bustling hub across eras.',
      sections: [{ heading: 'In This Era', paragraphs: ['Modern Tanaris serves as the temporal gateway of Azeroth, where bronze portals reach from the Black Morass and Culling of Stratholme to Dragon Soul and the annual Anniversary celebration outside the caverns.'] }],
      keywords: ['Retail Tanaris', 'Cataclysm Tanaris', 'Caverns of Time', 'Gadgetzan port', 'Uldum gate'],
    },
  },
  azshara: {
    classic: {
      metaDescription: 'Explore Classic Azshara: quiet autumn Highborne ruins, Azuregos the blue dragon, timbermaw ridges, and the Bay of Storms in WoW Classic.',
      lead: 'In World of Warcraft Classic, Azshara is a haunting, sparsely settled autumn coastline of shattered kaldorei temples, golden cliffs overlooking the Bay of Storms, and the roaming blue dragon world boss Azuregos.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before the Bilgewater Cartel reshaped the entire bay, Classic Azshara offered serene exploration among naga ruins, Duke Hydraxis’s water elementals for Molten Core attunement, and forgotten Highborne monuments.'] }],
      keywords: ['Classic Azshara', 'Azuregos', 'Bay of Storms', 'Duke Hydraxis', 'Highborne ruins'],
    },
    forever: {
      metaDescription: 'Explore Forever Azshara: tranquil autumn forests, shattered Highborne monuments, and the unspoiled Bay of Storms in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Azshara remains an unspoiled autumn wilderness of crumbling Highborne arches, tranquil cliffs, and tidal islands unmarred by goblin terraforming.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever preserves Azshara’s contemplative Classic mood, where hydraxian elementals, night elf ghosts, and ancient blue dragonflight watchers hold court above the Bay of Storms.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Azshara: the Bilgewater Harbor goblin metropolis, the colossal Horde-shaped bay, and the winding Azshara Rocketway.',
      lead: 'In Retail World of Warcraft, the Bilgewater Cartel transformed Azshara in Cataclysm, carving the Bay of Storms into a giant Horde insignia, raising Bilgewater Harbor, and stringing a fiery Rocketway across its cliffs.',
      sections: [{ heading: 'In This Era', paragraphs: ['With Orgrimmar’s Rear Gate opening directly into Azshara, Retail’s goblin-engineered playground contrasts high-explosive quests and Gallywix’s Pleasure Palace against lingering Highborne and naga ruins.'] }],
      keywords: ['Retail Azshara', 'Bilgewater Harbor', 'Azshara Rocketway', 'Cataclysm Azshara', 'Gallywix'],
    },
  },
  felwood: {
    classic: {
      metaDescription: 'Explore Classic Felwood: demon-blighted forests, Jaedenar’s Shadow Council, Timbermaw Hold reputation, and corrupted moonwells in WoW Classic.',
      lead: 'In World of Warcraft Classic, Felwood is a poisoned twilight woodland still reeling from Tichondrius and Illidan’s Third War clash, where Emerald Circle druids cleanse corrupted songflowers beside Shadow Council strongholds.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic adventurers earn safe passage through Timbermaw Hold, harvest fel-tainted whipper roots and songflowers, and strike into Jaedenar and Bloodvenom Falls to curb Burning Legion remnants.'] }],
      keywords: ['Classic Felwood', 'Timbermaw Hold', 'Jaedenar', 'Songflower', 'Emerald Circle'],
    },
    forever: {
      metaDescription: 'Explore Forever Felwood: shadowed Third War woodlands linking Ashenvale, Moonglade, and Winterspring through Timbermaw Hold in WoW Forever.',
      lead: 'In World of Warcraft Forever, Felwood preserves its classic fel-scarred canopy and Timbermaw tunnels, challenging travelers to push back Shadow Council warlocks and satyrs across northern Kalimdor.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever retains Felwood’s gritty post-Third War atmosphere as the vital northern highway between Ashenvale’s forest, Moonglade’s sanctuary, and snowy Winterspring.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Felwood: Whisperwind Grove’s druidic healing, Wildheart Point, and the long recovery of northern Kalimdor’s cursed woods.',
      lead: 'In Retail World of Warcraft, druids at Whisperwind Grove and Wildheart Point steadily push back Felwood’s demonic taint after the Cataclysm, even as Illidan’s historic footprints and Shadow Council remnants linger.',
      sections: [{ heading: 'In This Era', paragraphs: ['Modern Felwood blends signs of verdant renewal around Talonbranch Glade with darker quests alongside Feronas Sindweller, recounting Illidan’s consumption of the Skull of Gul’dan.'] }],
      keywords: ['Retail Felwood', 'Whisperwind Grove', 'Cataclysm Felwood', 'Skull of Gul’dan'],
    },
  },
  'ungoro-crater': {
    classic: {
      metaDescription: 'Explore Classic Un’Goro Crater: Marshal’s Refuge, roaming Devilsaurs, steaming tar pits, and ancient titan pylons in vanilla WoW.',
      lead: 'In World of Warcraft Classic, Un’Goro Crater is a primordial jungle basin ringed by sheer cliffs, home to Marshal’s Refuge, roving elite Devilsaurs hunted for prized leather, power-crystal pylons, and Fire Plume Ridge.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Un’Goro mixes whimsical exploration with sudden peril as adventurers gather colored power crystals for Linken and Larion, dodge towering Devilsaurs, and probe silithid tunnels in the south.'] }],
      keywords: ['Classic Un’Goro Crater', 'Marshal’s Refuge', 'Devilsaur', 'Fire Plume Ridge', 'Titan Pylons'],
    },
    forever: {
      metaDescription: 'Explore Forever Un’Goro Crater: primeval dinosaur jungles, Marshal’s Refuge, and titan crystal pylons thriving in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Un’Goro Crater preserves its untamed Classic jungle floor, Marshal’s Refuge camp, and volcanic Fire Plume Ridge between Tanaris and Silithus.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever maintains Un’Goro’s classic expedition feel as an isolated titan experiment teeming with raptors, lashers, and glowing crystal veins deep in southern Kalimdor.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Un’Goro Crater: the titan Waygate to Sholazar Basin, Maximillian of Northshire’s quests, and Keeper Freya’s living crucible.',
      lead: 'In Retail World of Warcraft, Un’Goro Crater stands revealed as one of Keeper Freya’s great titan crucibles, linked by the Shaper’s Terrace Waygate directly to Northrend’s Sholazar Basin and packed with modern questlines.',
      sections: [{ heading: 'In This Era', paragraphs: ['From escorting the eccentric knight Maximillian of Northshire to activating titan consoles at the Shaper’s Terrace, Retail Un’Goro ties its dinosaur jungle directly into Azeroth’s deeper titan ordering lore.'] }],
      keywords: ['Retail Un’Goro Crater', 'Shaper’s Terrace', 'Maximillian of Northshire', 'Freya', 'Waygate'],
    },
  },
  moonglade: {
    classic: {
      metaDescription: 'Explore Classic Moonglade: Nighthaven, Lake Elune’ara, Keeper Remulos, and the Cenarion Circle’s neutral druidic valley in WoW Classic.',
      lead: 'In World of Warcraft Classic, Moonglade is the tranquil, strictly neutral druidic valley of Nighthaven and Lake Elune’ara, where Alliance and Horde druids train beside Keeper Remulos and summon Eranikus during the Ahn’Qiraj saga.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Moonglade hosts the Lunar Festival’s Omen encounter, classic druid form quests, and the dramatic Scepter of the Shifting Sands battle defending Nighthaven against the corrupted green dragon Eranikus.'] }],
      keywords: ['Classic Moonglade', 'Nighthaven', 'Lake Elune’ara', 'Cenarion Circle', 'Keeper Remulos'],
    },
    forever: {
      metaDescription: 'Explore Forever Moonglade: the peaceful Cenarion Circle haven beside Lake Elune’ara linking Timbermaw tunnels and Mount Hyjal in WoW Forever.',
      lead: 'In World of Warcraft Forever, Moonglade shelters Nighthaven’s timeless moonlit glades between Felwood, Winterspring, and Forever’s newly opened slopes of Mount Hyjal.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever keeps Moonglade’s quiet Cenarion neutrality central to druidic lore, serving as a spiritual anchor in northern Kalimdor’s classic wilderness.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Moonglade: the timeless Cenarion sanctuary linked to the Emerald Dreamway, Mount Hyjal’s defense, and annual Lunar Festivals.',
      lead: 'In Retail World of Warcraft, Moonglade remains the ancestral seat of the Cenarion Circle, connected through the Emerald Dreamway to Val’sharah’s Dreamgrove and serving as the launch point for Mount Hyjal’s defense.',
      sections: [{ heading: 'In This Era', paragraphs: ['Across Cataclysm, Legion, and Dragonflight, Moonglade endures as a living monument to Malfurion Stormrage’s order, hosting the Lunar Festival and welcoming druids from every corner of Azeroth.'] }],
      keywords: ['Retail Moonglade', 'Emerald Dreamway', 'Nighthaven', 'Cenarion Circle', 'Lunar Festival'],
    },
  },
  silithus: {
    classic: {
      metaDescription: 'Explore Classic Silithus: Cenarion Hold, Twilight’s Hammer camps, the War Effort, and the Scarab Wall sealing Ahn’Qiraj and Old God C’Thun.',
      lead: 'In World of Warcraft Classic, Silithus is the windswept desert frontier of Cenarion Hold, silithid hives, and the massive Scarab Wall, where Alliance and Horde unite in the War Effort to breach Ahn’Qiraj and face C’Thun.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Classic Silithus stands whole and unpierced by any titan weapon. Its defining drama is the Scepter of the Shifting Sands and the Ten Hour War, when ringing the Scarab Gong unseals the Ruins and Temple of Ahn’Qiraj.',
          'Between Hive’Ashi, Hive’Regal, and Hive’Zora, adventurers clash with Twilight’s Hammer cultists and summon elemental dukes from abyssal wind stones.',
        ],
      }],
      keywords: ['Classic Silithus', 'Ahn’Qiraj', 'Scarab Wall', 'Cenarion Hold', 'C’Thun', 'War Effort'],
    },
    forever: {
      metaDescription: 'Explore Forever Silithus: unscarred desert hives, Cenarion Hold, and the timeless Scarab Wall guarding Ahn’Qiraj in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Silithus remains an unbroken desert expanse around Cenarion Hold and the Scarab Wall, keeping the ancient silithid war and Ahn’Qiraj’s mysteries front and center.',
      sections: [{ heading: 'In This Era', paragraphs: ['Free from Sargeras’s blade, Forever’s Silithus preserves the classic brooding silence of southwestern Kalimdor where the Cenarion Circle stands watch over the Qiraji empire.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Silithus: The Wound where Sargeras plunged his colossal sword into Azeroth, bleeding Azerite above Magni’s Heart Chamber.',
      lead: 'In Retail World of Warcraft, Silithus is forever transformed into The Wound, dominated by the mile-high Sword of Sargeras driven into the desert at Legion’s climax while Azerite fissures pulse around Magni’s camp.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Sargeras’s titanic blade obliterated central Silithus and triggered the global Azerite crisis of Battle for Azeroth, leading heroes into the subterranean Chamber of Heart beneath the desert sands.',
          'Even into The War Within and Midnight, the silent crimson sword towering over Kalimdor’s southern horizon remains a stark reminder of Azeroth’s imperiled world-soul, while Zidormi preserves the pre-Wound sands.',
        ],
      }],
      keywords: ['Retail Silithus', 'Silithus The Wound', 'Sword of Sargeras', 'Chamber of Heart', 'Azerite', 'Zidormi'],
    },
  },
  winterspring: {
    classic: {
      metaDescription: 'Explore Classic Winterspring: snowbound Everlook, Frostsaber Rock, Mazthoril’s blue dragons, and Darkwhisper Gorge in WoW Classic.',
      lead: 'In World of Warcraft Classic, Winterspring is Kalimdor’s alpine crown beyond Timbermaw Hold, home to goblin Everlook, Frostsaber trainers, blue dragonflight hollows at Mazthoril, and demon-guarded Darkwhisper Gorge.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Winterspring tests high-level explorers against Winterfall furbolgs, frost giants in Frostwhisper Gorge, and elite Burning Legion watchers guarding the ancient closed approach to Mount Hyjal.'] }],
      keywords: ['Classic Winterspring', 'Everlook', 'Frostsaber Rock', 'Mazthoril', 'Darkwhisper Gorge'],
    },
    forever: {
      metaDescription: 'Explore Forever Winterspring: snowy Everlook, Timbermaw mountain passes, and icy trails bordering Mount Hyjal in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Winterspring’s crisp pine valleys link Timbermaw Hold and Everlook to blue dragonflight caverns and the nearby slopes of Mount Hyjal.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever retains Winterspring’s quiet high-altitude Classic wilderness, keeping Everlook’s hearth warm beneath northern Kalimdor’s starlight.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Winterspring: rebuilt Everlook, blue dragonflight lore at Mazthoril, and Darkwhisper Gorge’s shift into Mount Hyjal.',
      lead: 'In Retail World of Warcraft, Cataclysm redrew Winterspring’s southern border as Darkwhisper Gorge folded into Mount Hyjal, while Everlook expanded and Haleh’s blue dragons faced Twilight’s Hammer intrigue.',
      sections: [{ heading: 'In This Era', paragraphs: ['Modern Winterspring lets heroes aid Haleh atop Mazthoril, raise a Winterspring Frostsaber cub, and uncover Highborne ghosts haunting the frozen surface of Lake Kel’Theril.'] }],
      keywords: ['Retail Winterspring', 'Cataclysm Winterspring', 'Everlook', 'Lake Kel’Theril'],
    },
  },
  'mount-hyjal': {
    forever: {
      metaDescription: 'Explore Forever Mount Hyjal: the sacred slopes around World Tree Nordrassil opened as a playable Classic+ frontier in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Mount Hyjal opens as a playable Classic+ highland crowned by Nordrassil, letting adventurers walk the sacred Third War battleground years before Ragnaros’s Cataclysm assault.',
      sections: [{ heading: 'In This Era', paragraphs: ['Unlike original Classic where Hyjal lay sealed behind Darkwhisper Gorge, Forever charts the mountain’s ancient groves, Barrow Dens, and Nordrassil’s waters as part of its expanded classic Kalimdor.'] }],
      keywords: ['Forever Mount Hyjal', 'Classic+ Mount Hyjal', 'Nordrassil', 'World Tree'],
    },
    retail: {
      metaDescription: 'Explore Retail Mount Hyjal: the Cataclysm battle for Nordrassil against Ragnaros, the Guardians of Hyjal, and the portal to the Firelands.',
      lead: 'In Retail World of Warcraft, Mount Hyjal erupted into Cataclysm’s frontline as Ragnaros and Twilight’s Hammer marched to burn Nordrassil, rallying Malfurion, Cenarius, and the Guardians of Hyjal to open the Molten Front.',
      sections: [{ heading: 'In This Era', paragraphs: ['Modern Hyjal displays both the scorched scars of Sethria’s Roost and the restored Sanctuary of Malorne, while the Firelands raid portal blazes in the southern Sulfuron Spire.'] }],
      keywords: ['Retail Mount Hyjal', 'Cataclysm Mount Hyjal', 'Nordrassil', 'Firelands', 'Guardians of Hyjal'],
    },
  },

  // === EASTERN KINGDOMS ZONES ===
  'alterac-mountains': {
    classic: {
      metaDescription: 'Explore Classic Alterac Mountains: the ruined kingdom of Perenolde, Syndicate assassins, Crushridge ogres, Dalaran’s dome, and Alterac Valley.',
      lead: 'In World of Warcraft Classic, Alterac Mountains stands as its own snowy contested zone, home to the Ruins of Alterac, Syndicate bandits, Ravenholdt Manor, Dalaran’s opaque violet dome, and the Alterac Valley battleground.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Cataclysm folded Alterac into Hillsbrad Foothills, Classic players braved Crushridge ogres in the ruined capital, crossed Frostwolf and Stormpike battle lines, and peered at the Kirin Tor’s sealed Dalaran shield.'] }],
      keywords: ['Classic Alterac Mountains', 'Ruins of Alterac', 'Syndicate', 'Alterac Valley', 'Dalaran dome', 'Ravenholdt'],
    },
    forever: {
      metaDescription: 'Explore Forever Alterac Mountains: an independent alpine zone preserving the Ruins of Alterac, Ravenholdt Manor, and Dalaran’s crater in Classic+.',
      lead: 'In World of Warcraft Forever, Alterac Mountains remains a distinct northern kingdom on the map, preserving Strahnbrad, the Ruins of Alterac, Ravenholdt Manor, and snowy mountain passes into Alterac Valley.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever retains Alterac’s separate Classic identity and rugged mountain intrigue rather than merging its ridges into Forsaken-controlled Hillsbrad.'] }],
    },
  },
  'arathi-highlands': {
    classic: {
      metaDescription: 'Explore Classic Arathi Highlands: contested ruins of Stromgarde Keep, Refuge Pointe, Hammerfall, Thandol Span, and Arathi Basin in WoW Classic.',
      lead: 'In World of Warcraft Classic, Arathi Highlands is the windswept cradle of humanity where Stromgarde Keep lies divided among Syndicate, ogres, and League of Arathor defenders while Hammerfall anchors the Horde’s east.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic adventurers battle across Arathi Basin’s five resource nodes, hunt Witherbark trolls, cross the unbroken Thandol Span, and aid Stromgarde’s besieged Prince Galen Trollbane.'] }],
      keywords: ['Classic Arathi Highlands', 'Stromgarde Keep', 'Hammerfall', 'Refuge Pointe', 'Arathi Basin'],
    },
    forever: {
      metaDescription: 'Explore Forever Arathi Highlands: ancestral Arathor plateaus uniting Stromgarde ruins, Hammerfall, and Thandol Span in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Arathi Highlands preserves its classic contested frontier between Thoradin’s Wall and Thandol Span, where Stromgarde’s ruins and Hammerfall guard central Lordaeron.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever keeps the highlands’ vanilla political balance intact across an emerald grassland of Syndicate plots, ancient stone circles, and fierce border skirmishes.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Arathi Highlands: rebuilt Stromgarde Keep, Horde bastion Ar’gorok, the Battle for Stromgarde Warfront, and the Red Dawn plot.',
      lead: 'In Retail World of Warcraft, Arathi Highlands saw Danath Trollbane rebuild Stromgarde Keep for the Battle for Azeroth Warfront against Horde Ar’gorok, and it later hosted Faerin Lothar’s Legacy of Arathor campaign.',
      sections: [{ heading: 'In This Era', paragraphs: ['From Galen Trollbane’s Forsaken uprising in Cataclysm to the gleaming walls of modern Stromgarde and the exposure of Marran Trollbane’s Red Dawn conspiracy in The War Within, Retail Arathi stays central to human history.'] }],
      keywords: ['Retail Arathi Highlands', 'Battle for Stromgarde', 'Ar’gorok', 'Danath Trollbane', 'Faerin Lothar'],
    },
  },
  badlands: {
    classic: {
      metaDescription: 'Explore Classic Badlands: arid dustbowls, Kargath outpost, Dark Iron camps, and the ancient titan vault of Uldaman in WoW Classic.',
      lead: 'In World of Warcraft Classic, the Badlands is a dry, unbroken canyonland of red mesas housing Horde outpost Kargath, wandering black drakes, Dark Iron diggers, and the deep titan-forged vault of Uldaman.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Deathwing tore a lava scar straight across the mesas, Classic adventurers trekked past Loch Modan’s southern pass to delve into Uldaman’s Discs of Norgannon and raid Lethlor Ravine.'] }],
      keywords: ['Classic Badlands', 'Uldaman', 'Kargath', 'Lethlor Ravine', 'Titan vault'],
    },
    forever: {
      metaDescription: 'Explore Forever Badlands: unbroken red-rock canyons, Kargath, and the ancient titan halls of Uldaman in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, the Badlands stays unscarred by Deathwing’s flight, keeping Kargath’s original fortress and Uldaman’s archaeological dig sites intact in southern Khaz Modan.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever preserves the dusty classic canyonlands where dwarven explorers and Horde outriders contest ancient earthen ruins.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Badlands: Deathwing’s molten Scar of the Worldbreaker, Wrathion’s black dragon egg questline, New Kargath, and Uldaman’s Legacy.',
      lead: 'In Retail World of Warcraft, Deathwing’s Cataclysm flight carved the glowing Scar of the Worldbreaker straight through the Badlands, obliterating old Kargath and launching Rhea’s quest that birthed Wrathion.',
      sections: [{ heading: 'In This Era', paragraphs: ['Modern Badlands pairs New Kargath and Dragon’s Mouth with Dragonflight’s Uldaman: Legacy of Tyr dungeon, turning this scorched canyon into a cornerstone of black dragonflight and titan lore.'] }],
      keywords: ['Retail Badlands', 'Scar of the Worldbreaker', 'Wrathion', 'Cataclysm Badlands', 'Uldaman Legacy of Tyr'],
    },
  },
  'blasted-lands': {
    classic: {
      metaDescription: 'Explore Classic Blasted Lands: the dormant Dark Portal, Nethergarde Keep, Lord Kazzak’s Tainted Scar, and Draenei exiles in WoW Classic.',
      lead: 'In World of Warcraft Classic, the Blasted Lands is a desolate crimson waste surrounding the sealed Dark Portal, where Nethergarde Keep watches Dreadmaul ogres and the fearsome doom lord Kazzak stalks the Tainted Scar.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Blasted Lands captures the tense quiet before Outland reopens: adventurers gather beast parts for bloodmages, aid Kum’isha the Collector, and raid world boss Lord Kazzak before he departs for Hellfire Peninsula.'] }],
      keywords: ['Classic Blasted Lands', 'Dark Portal', 'Nethergarde Keep', 'Lord Kazzak', 'Tainted Scar'],
    },
    forever: {
      metaDescription: 'Explore Forever Blasted Lands: the brooding Dark Portal, Nethergarde Keep, and crimson wastelands of southern Azeroth in WoW Forever.',
      lead: 'In World of Warcraft Forever, the Blasted Lands holds vigil over the silent Dark Portal from Nethergarde Keep, keeping the scarred remnants of the Black Morass intact in Classic+.',
      sections: [{ heading: 'In This Era', paragraphs: ['Uninvaded by the Iron Horde and unflooded along its coast, Forever’s Blasted Lands preserves the dark, ominous frontier at the Eastern Kingdoms’ southeastern edge.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Blasted Lands: the crimson Iron Horde Dark Portal, ruined Nethergarde Keep, Surwich’s Tainted Forest, and Zidormi’s timeline toggle.',
      lead: 'In Retail World of Warcraft, the Blasted Lands endured both Cataclysm’s blooming Tainted Forest and Warlords of Draenor’s Ironmarch invasion, which smashed Nethergarde Keep and turned the Dark Portal blood-red.',
      sections: [{ heading: 'In This Era', paragraphs: ['Today’s Retail zone lets travelers walk through the Iron Horde’s shattered beachhead or speak with Zidormi to revisit the Cataclysm-era Gilnean town of Surwich and the green gateway to Outland.'] }],
      keywords: ['Retail Blasted Lands', 'Red Dark Portal', 'Iron Horde', 'Tainted Forest', 'Surwich', 'Zidormi'],
    },
  },
  'tirisfal-glades': {
    classic: {
      metaDescription: 'Explore Classic Tirisfal Glades: Deathknell, Brill, the Scarlet Monastery, and Sylvanas’s newly claimed Forsaken lands in WoW Classic.',
      lead: 'In World of Warcraft Classic, Tirisfal Glades is the gloomy birthplace of the Forsaken: newly risen undead wake in Deathknell’s crypts and march past Brill and Lordaeron’s ruins against the Scourge and Scarlet Monastery.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Tirisfal immerses players in the immediate aftermath of the Third War: timber-framed Brill still stands in old Lordaeron architecture, and Scarlet Crusaders fiercely contest the northern abbey.'] }],
      keywords: ['Classic Tirisfal Glades', 'Deathknell', 'Brill', 'Scarlet Monastery', 'Forsaken'],
    },
    forever: {
      metaDescription: 'Explore Forever Tirisfal Glades: misty Deathknell, old Brill, Scarlet Monastery, and the Undercity gates in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Tirisfal Glades preserves its haunting pre-Cataclysm autumn fog, traditional Lordaeron town of Brill, and timeless clashes with the Scarlet Crusade.',
      sections: [{ heading: 'In This Era', paragraphs: ['Free from the Battle for Lordaeron’s plague clouds, Forever keeps Tirisfal’s gothic Classic atmosphere and Undercity zeppelin towers standing proud.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Tirisfal Glades: iron-spired Brill, the Battle for Lordaeron’s blight, and the Desolate Council’s cleansing of the ruins.',
      lead: 'In Retail World of Warcraft, Tirisfal Glades evolved from iron-forged Cataclysm Brill through the devastating Battle for Lordaeron blight to the Desolate Council’s reclamation of Capital City under Calia Menethil and Lilian Voss.',
      sections: [{ heading: 'In This Era', paragraphs: ['With the Forsaken steadily healing Tirisfal’s blighted grounds and Zidormi preserving the pre-Battle for Azeroth countryside, modern Tirisfal marks a new chapter for Lordaeron’s undead.'] }],
      keywords: ['Retail Tirisfal Glades', 'Battle for Lordaeron', 'Desolate Council', 'Calia Menethil', 'Brill'],
    },
  },
  'silverpine-forest': {
    classic: {
      metaDescription: 'Explore Classic Silverpine Forest: the Sepulcher, Pyrewood Village, Arugal’s Shadowfang Keep, and the sealed Greymane Wall in WoW Classic.',
      lead: 'In World of Warcraft Classic, Silverpine Forest stretches dark and quiet from the Sepulcher to the impenetrable Greymane Wall, haunted by Archmage Arugal’s worgen inside Shadowfang Keep and cursed Pyrewood Village.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Silverpine focuses on the Forsaken securing their southern flank against Sons of Arugal, Dalaran mages on Ambermill’s hills, and Fenris Isle’s Rot Hide gnolls while Gilneas stays completely shut off.'] }],
      keywords: ['Classic Silverpine Forest', 'Shadowfang Keep', 'Arugal', 'The Sepulcher', 'Greymane Wall'],
    },
    forever: {
      metaDescription: 'Explore Forever Silverpine Forest: shadowed pines, the Sepulcher, Shadowfang Keep, and the closed Greymane Wall in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Silverpine Forest retains its eerie pre-Cataclysm quiet, where Pyrewood’s nocturnal curse, Arugal’s Shadowfang Keep, and the towering Greymane Wall guard western Lordaeron.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever preserves Silverpine’s brooding vanilla storylines untouched by Cataclysm’s Gilnean invasion and Forsaken war machines.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Silverpine Forest: Sylvanas’s Cataclysm campaign against Gilneas, Lord Godfrey’s Shadowfang Keep, and the breached Greymane Wall.',
      lead: 'In Retail World of Warcraft, Cataclysm turned Silverpine Forest into an explosive front as Sylvanas Windrunner deployed Val’kyr to raise new Forsaken, shattered the Greymane Wall, and battled Darius Crowley’s Gilnean Liberation Front.',
      sections: [{ heading: 'In This Era', paragraphs: ['Retail Silverpine features Lord Godfrey’s treacherous takeover of Shadowfang Keep, battles across Fenris Isle and Ambermill, and an open southern passage straight into the Ruins of Gilneas.'] }],
      keywords: ['Retail Silverpine Forest', 'Cataclysm Silverpine', 'Sylvanas', 'Gilneas', 'Shadowfang Keep'],
    },
  },
  'western-plaguelands': {
    classic: {
      metaDescription: 'Explore Classic Western Plaguelands: Scourge-blighted Andorhal, Uther’s Tomb, Hearthglen, and Scholomance on Caer Darrow in WoW Classic.',
      lead: 'In World of Warcraft Classic, Western Plaguelands is a sickly yellow blightland choked by Scourge cauldrons, where Chillwind Camp and the Bulwark contest ruined Andorhal, Hearthglen, and necromantic Scholomance.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic players purify Scourge grain cauldrons across Felstone, Dalson’s Tears, and Gahrron’s Withering, pay respects at Uther’s Tomb, and earn the Skeleton Key to raid Scholomance on Caer Darrow.'] }],
      keywords: ['Classic Western Plaguelands', 'Andorhal', 'Scholomance', 'Uther’s Tomb', 'Hearthglen'],
    },
    forever: {
      metaDescription: 'Explore Forever Western Plaguelands: Scourge cauldrons, ruined Andorhal, Uther’s Tomb, and Scholomance’s island keep in WoW Forever.',
      lead: 'In World of Warcraft Forever, Western Plaguelands preserves the grim post-Third War struggle against Kel’Thuzad’s necromancers across Andorhal, Sorrow Hill, and Caer Darrow’s dark school of Scholomance.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever retains the eerie fungal gloom of vanilla Lordaeron before the Cenarion Circle’s healing turned the fields green again.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Western Plaguelands: Cenarion-healed green fields, Tirion’s Argent Hearthglen, and the Battle for Andorhal after Cataclysm.',
      lead: 'In Retail World of Warcraft, the Cenarion Circle and Argent Crusade healed much of Western Plaguelands’ soil into lush green meadows, while Hearthglen became Tirion Fordring’s bastion and Alliance and Horde fought over Andorhal.',
      sections: [{ heading: 'In This Era', paragraphs: ['Post-Cataclysm Western Plaguelands showcases Lordaeron’s remarkable ecological rebirth, from blooming Menders’ Stead and restored Uther’s Tomb to Koltira and Thassarian’s tense standoff in Andorhal.'] }],
      keywords: ['Retail Western Plaguelands', 'Cataclysm Plaguelands', 'Battle for Andorhal', 'Hearthglen', 'Argent Crusade'],
    },
  },
  'eastern-plaguelands': {
    classic: {
      metaDescription: 'Explore Classic Eastern Plaguelands: Light’s Hope Chapel, burning Stratholme, Tirion Fordring’s exile, and floating Naxxramas in WoW Classic.',
      lead: 'In World of Warcraft Classic, Eastern Plaguelands is the dread heart of the Lordaeron Scourge, dominated by Light’s Hope Chapel, burning Stratholme, Tyr’s Hand, and Kel’Thuzad’s floating necropolis of Naxxramas.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic adventurers ride out from Light’s Hope Chapel for the Argent Dawn, follow Tirion Fordring’s poignant Redemption questline by the Thondroril River, and storm Stratholme and original 40-player Naxxramas.'] }],
      keywords: ['Classic Eastern Plaguelands', 'Stratholme', 'Light’s Hope Chapel', 'Naxxramas', 'Argent Dawn'],
    },
    forever: {
      metaDescription: 'Explore Forever Eastern Plaguelands: Light’s Hope Chapel, Stratholme, Tyr’s Hand, and classic Scourge battlegrounds in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Eastern Plaguelands maintains its classic blight-choked battleground where the Argent Dawn holds Light’s Hope Chapel against Stratholme’s undead and Scarlet zealots.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever keeps the raw danger of original Plaguelands exploration intact, from Corin’s Crossing and Darrowshire’s ghosts to the shadowed gates of Stratholme.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Eastern Plaguelands: Fiona’s Caravan, Argent Crusade watchtowers, Acherus above Plaguelands, and the Paladin Order Hall.',
      lead: 'In Retail World of Warcraft, the Argent Crusade pushed back the Scourge across Eastern Plaguelands after the Lich King’s fall, turning Light’s Hope Chapel into the paladins’ Sanctum of Light while Fiona’s Caravan tours its towers.',
      sections: [{ heading: 'In This Era', paragraphs: ['With Naxxramas relocated to Northrend and the Scarlet Enclave broken by the Knights of the Ebon Blade, Retail Eastern Plaguelands charts a land slowly reclaiming hope from decades of undeath.'] }],
      keywords: ['Retail Eastern Plaguelands', 'Fiona’s Caravan', 'Sanctum of Light', 'Argent Crusade', 'Stratholme'],
    },
  },
  'hillsbrad-foothills': {
    classic: {
      metaDescription: 'Explore Classic Hillsbrad Foothills: intact Alliance port Southshore, Horde Tarren Mill, Durnholde Keep, and iconic world PvP in WoW Classic.',
      lead: 'In World of Warcraft Classic, Hillsbrad Foothills is home to thriving Alliance harbor Southshore and Horde village Tarren Mill, setting the stage for Warcraft’s most legendary world PvP clashes beside Durnholde Keep.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Hillsbrad’s green rolling pastures remain untouched by Forsaken plague bombs: travelers fish off Southshore’s docks, raid Hillsbrad Fields, and explore Thrall’s former prison at Durnholde Keep.'] }],
      keywords: ['Classic Hillsbrad Foothills', 'Southshore', 'Tarren Mill', 'Durnholde Keep', 'World PvP'],
    },
    forever: {
      metaDescription: 'Explore Forever Hillsbrad Foothills: living Southshore harbor, Tarren Mill, and lush southern Lordaeron farmlands in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Hillsbrad Foothills keeps Southshore’s seaside inns and Tarren Mill’s crossroads alive and separate from snowy Alterac Mountains to the north.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever preserves the nostalgic Classic rivalry between Southshore and Tarren Mill across green, unblighted meadows along Lordaeron’s southern coast.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Hillsbrad Foothills: the Forsaken-blighted Ruins of Southshore, fortified Tarren Mill, absorbed Alterac ridges, and Sludge Fields.',
      lead: 'In Retail World of Warcraft, Cataclysm brought total Forsaken conquest to Hillsbrad Foothills: Southshore lies drowned in green blight, Alterac Mountains merged into the zone, and Sludge Fields looms over the hills.',
      sections: [{ heading: 'In This Era', paragraphs: ['Retail Hillsbrad combines grim Forsaken dominance, exemplified by Warden Stillwater’s dark experiments, with iconic comedic quests like Welcome to the Machine at the Eastpoint Tower.'] }],
      keywords: ['Retail Hillsbrad Foothills', 'Ruins of Southshore', 'Cataclysm Hillsbrad', 'Tarren Mill', 'Sludge Fields'],
    },
  },
  'the-hinterlands': {
    classic: {
      metaDescription: 'Explore Classic Hinterlands: Wildhammer dwarves at Aerie Peak, Revantusk Village, Jintha’Alor’s elite troll ziggurat, and Seradane in WoW Classic.',
      lead: 'In World of Warcraft Classic, the Hinterlands is a rugged forest highland shared by Wildhammer gryphon riders at Aerie Peak, Horde Revantusk trolls, Emerald Dream guardians at Seradane, and the elite Vilebranch citadel of Jintha’Alor.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic adventurers climb Jintha’Alor’s treacherous stone tiers to forge the Mallet of Zul’Farrak, aid the Wildhammer clan, and face the green dragon world boss Emeriss near Seradane.'] }],
      keywords: ['Classic Hinterlands', 'Aerie Peak', 'Jintha’Alor', 'Revantusk Village', 'Wildhammer', 'Seradane'],
    },
    forever: {
      metaDescription: 'Explore Forever Hinterlands: towering pines, Wildhammer Aerie Peak, Jintha’Alor’s troll terraces, and Revantusk coast in WoW Forever.',
      lead: 'In World of Warcraft Forever, the Hinterlands preserves its untamed Classic highland trails, linking Aerie Peak’s gryphon roosts, Revantusk Village’s sandy shore, and the ancient Vilebranch steps of Jintha’Alor.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever maintains the Hinterlands’ timeless wilderness character between Hillsbrad, Arathi, and the shadowed Plaguelands borders.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Hinterlands: Stormfeather Outpost, Jintha’Alor’s Shadra cult, Wildhammer Aerie Peak, and the Emerald Dreamway portal at Seradane.',
      lead: 'In Retail World of Warcraft, the Hinterlands saw Stormfeather Outpost and Hiri’watha Research Station reinforce the border while adventurers thwart Vilebranch rituals to summon the spider loa Shadra atop Jintha’Alor.',
      sections: [{ heading: 'In This Era', paragraphs: ['Modern Hinterlands also links Seradane’s Great Tree directly into the druids’ Emerald Dreamway, tying Wildhammer country to Azeroth’s wider networks of nature magic.'] }],
      keywords: ['Retail Hinterlands', 'Aerie Peak', 'Shadra', 'Jintha’Alor', 'Seradane'],
    },
  },
  'dun-morogh': {
    classic: {
      metaDescription: 'Explore Classic Dun Morogh: snowy Coldridge Valley, Kharanos tavern, Gnomeregan’s irradiated gates, and Ironforge’s snowy peaks in WoW Classic.',
      lead: 'In World of Warcraft Classic, Dun Morogh is the snow-blanketed cradle of dwarves and gnomish exiles, stretching from Coldridge Valley and Kharanos’s Thunderbrew Distillery to the frost-troll caves and Gnomeregan.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic dwarven and gnomish heroes begin together in Coldridge Valley, battle Frostmane trolls across Shimmer Ridge, and descend into irradiated Gnomeregan to challenge Mekgineer Thermaplugg.'] }],
      keywords: ['Classic Dun Morogh', 'Coldridge Valley', 'Kharanos', 'Gnomeregan', 'Ironforge'],
    },
    forever: {
      metaDescription: 'Explore Forever Dun Morogh: snowy valleys of Coldridge, Kharanos, and Ironforge’s mighty mountain ramparts in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Dun Morogh preserves its cozy snowy Classic starting valleys, uniting dwarves and gnomes along frost-lined roads from Anvilmar and Kharanos up to Ironforge’s Great Gates.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever keeps Dun Morogh’s classic winter paths intact, linking Ironforge’s mountain hearth eastward to Loch Modan and southward through the Deeprun Tram.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Dun Morogh: reclaimed New Tinkertown, earthquakes from the Shattering, Ironforge Airfield, and Frostmane assaults in modern WoW.',
      lead: 'In Retail World of Warcraft, gnomes reclaimed the snowy surface of New Tinkertown beside Gnomeregan while Cataclysm tremors collapsed Coldridge Pass and opened Ironforge Airfield to defenders.',
      sections: [{ heading: 'In This Era', paragraphs: ['Modern Dun Morogh divides dwarf and gnome starting stories, pairing Anvilmar’s fight against Ice Troll elementals with Gelbin Mekkatorque’s surface reclamation above Gnomeregan.'] }],
      keywords: ['Retail Dun Morogh', 'New Tinkertown', 'Cataclysm Dun Morogh', 'Ironforge Airfield', 'Gnomeregan'],
    },
  },
  'searing-gorge': {
    classic: {
      metaDescription: 'Explore Classic Searing Gorge: the Cauldron’s Dark Iron mines, Thorium Point, and the northern gate into Blackrock Mountain in WoW Classic.',
      lead: 'In World of Warcraft Classic, Searing Gorge is an ash-choked volcanic scar north of Blackrock Mountain where Thorium Brotherhood blacksmiths at Thorium Point defy Dark Iron taskmasters enslaving the Cauldron.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic raiders cross Searing Gorge daily en route to Blackrock Depths, Molten Core, and Blackwing Lair, forging fire-resistance gear through Thorium Brotherhood quests inside the smoldering pit.'] }],
      keywords: ['Classic Searing Gorge', 'Thorium Point', 'The Cauldron', 'Blackrock Mountain', 'Dark Iron'],
    },
    forever: {
      metaDescription: 'Explore Forever Searing Gorge: volcanic ridges, Thorium Point, and the shadowed northern approach to Blackrock Mountain in WoW Forever.',
      lead: 'In World of Warcraft Forever, Searing Gorge preserves its classic cinder-strewn slag pits, Thorium Point forge camp, and perilous northern tunnel into Blackrock Mountain’s raids.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever keeps Searing Gorge’s gritty Dark Iron frontier intact between Loch Modan, the Badlands, and the roaring furnaces of Blackrock Spire.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Searing Gorge: Iron Summit’s post-Cataclysm truce with the Thorium Brotherhood and the simmering twilight threat around Blackrock.',
      lead: 'In Retail World of Warcraft, Searing Gorge sees the Thorium Brotherhood expand to Iron Summit alongside Lunk the pacifist ogre as Twilight’s Hammer and rogue Dark Iron loyalists stir around Blackrock Mountain.',
      sections: [{ heading: 'In This Era', paragraphs: ['Even after Moira Thaurissan brought the Dark Iron clan into the Council of Three Hammers and the Alliance, Retail Searing Gorge chronicles the lingering cultists clinging to Ragnaros’s old embers.'] }],
      keywords: ['Retail Searing Gorge', 'Iron Summit', 'Thorium Brotherhood', 'Cataclysm Searing Gorge'],
    },
  },
  'burning-steppes': {
    classic: {
      metaDescription: 'Explore Classic Burning Steppes: Flame Crest, Morgan’s Vigil, Rend Blackhand’s Dark Horde, and Blackrock Mountain’s southern gates in Classic.',
      lead: 'In World of Warcraft Classic, the Burning Steppes is a scorched wasteland south of Blackrock Mountain where Flame Crest and Morgan’s Vigil face Rend Blackhand’s Dark Horde orcs, black drakes, and ogres.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic raiders stage outside Blackrock Mountain’s southern archway while questing through Dreadmaul Rock, Altar of Storms, and the Ruins of Thaurissan, ground zero of Ragnaros’s catastrophic summoning.'] }],
      keywords: ['Classic Burning Steppes', 'Morgan’s Vigil', 'Flame Crest', 'Blackrock Mountain', 'Dark Horde'],
    },
    forever: {
      metaDescription: 'Explore Forever Burning Steppes: charred canyons, Morgan’s Vigil, Flame Crest, and the fiery southern approach to Blackrock Spire in WoW Forever.',
      lead: 'In World of Warcraft Forever, the Burning Steppes retains its classic ash-swept plains, black dragonflight patrols, and tense southern warfront outside Blackrock Mountain.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever preserves the classic siege atmosphere between Redridge’s peaceful northern cliffs and the volcanic fortress of the Dark Horde.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Burning Steppes: John J. Keeshan and Ariok’s undercover offensive against Blackrock invaders at Chiselgrip after Cataclysm.',
      lead: 'In Retail World of Warcraft, the Burning Steppes erupts into an all-out Cataclysm counteroffensive led by Colonel Troteman, John J. Keeshan, and Ariok to crush the Blackrock clan’s resurgent war machine.',
      sections: [{ heading: 'In This Era', paragraphs: ['Anchored by the neutral goblin outpost of Chiselgrip and reinforced Flame Crest, Retail’s Burning Steppes delivers an explosive campaign right up to the gates of Blackrock Spire.'] }],
      keywords: ['Retail Burning Steppes', 'Chiselgrip', 'Cataclysm Burning Steppes', 'Blackrock Clan'],
    },
  },
  'elwynn-forest': {
    classic: {
      metaDescription: 'Explore Classic Elwynn Forest: Northshire Abbey, Goldshire’s Lion’s Pride Inn, Hogger’s gnolls, and the sunlit road to Stormwind in WoW Classic.',
      lead: 'In World of Warcraft Classic, Elwynn Forest welcomes young human adventurers at Northshire Abbey, winding past Goldshire’s Lion’s Pride Inn, Fargodeep Mine, and Hogger’s gnolls to the towering gates of Stormwind.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Elwynn Forest captures Stormwind’s early post-Third War recovery: Defias bandits lurk in Northshire’s vineyards, kobolds claim the mines, and Marshal Dughan relies on local militia while Stormwind’s armies stand stretched thin.'] }],
      keywords: ['Classic Elwynn Forest', 'Northshire Abbey', 'Goldshire', 'Hogger', 'Stormwind', 'Defias Brotherhood'],
    },
    forever: {
      metaDescription: 'Explore Forever Elwynn Forest: golden woodlands of Northshire, Goldshire, and Stormwind’s gates opening onto Classic+ adventures in WoW Forever.',
      lead: 'In World of Warcraft Forever, Elwynn Forest preserves its idyllic golden canopy, Goldshire’s hearth, and serene forest roads linking Stormwind to Westfall, Redridge, and Forever’s new Eastern Kingdoms routes.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever maintains Elwynn’s timeless Classic starting journey, where sunlit glades, Crystal Lake, and Eastvale Logging Camp evoke Warcraft’s original heartland.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Elwynn Forest: Blackrock orc raids on Northshire, Goldshire’s Darkmoon Faire portal, and Stormwind’s modern emerald borderlands.',
      lead: 'In Retail World of Warcraft, Elwynn Forest sees Blackrock orc raiders torching Northshire’s vineyards after Cataclysm, Hogger captured for the Stockade, and the Darkmoon Faire portal opening outside Goldshire.',
      sections: [{ heading: 'In This Era', paragraphs: ['While Goldshire and Crystal Lake retain their welcoming charm, Retail Elwynn reflects a world shaped by Deathwing’s upheaval, seasonal festivals, and Alliance armies rallying outside Stormwind’s walls.'] }],
      keywords: ['Retail Elwynn Forest', 'Northshire', 'Goldshire', 'Darkmoon Faire', 'Cataclysm Elwynn'],
    },
  },
  'deadwind-pass': {
    classic: {
      metaDescription: 'Explore Classic Deadwind Pass: the dark, silent canyon shrouding Medivh’s sealed tower of Karazhan between Duskwood and Swamp of Sorrows.',
      lead: 'In World of Warcraft Classic, Deadwind Pass is an eerie, nearly empty gorge of dead trees and howling winds, dominated by the locked, foreboding silhouette of Guardian Medivh’s tower of Karazhan.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Karazhan opened its doors in The Burning Crusade, Classic Deadwind Pass held only roaming Deadwind ogres, shadowed crypts, and whispered rumors of the Last Guardian’s madness.'] }],
      keywords: ['Classic Deadwind Pass', 'Karazhan', 'Medivh', 'Deadwind Canyon'],
    },
    forever: {
      metaDescription: 'Explore Forever Deadwind Pass: the haunted canyon of Medivh’s Karazhan tower linking Duskwood to Swamp of Sorrows in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Deadwind Pass retains its brooding gothic stillness around Karazhan’s dark spire, marking the shadowed crossroads between Duskwood and the eastern marshes.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever preserves the mysterious quiet of Deadwind Pass, where twisted oaks and restless spirits keep watch over Azeroth’s most enigmatic arcane tower.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Deadwind Pass: Medivh’s Karazhan raid and Return to Karazhan mega-dungeon, Dalaran’s Legion vigil, and ley-line anomalies.',
      lead: 'In Retail World of Warcraft, Deadwind Pass pulses with ley-line energy around Karazhan, the beloved Burning Crusade raid later stormed by the Burning Legion in Return to Karazhan and watched by Khadgar’s Violet Eye.',
      sections: [{ heading: 'In This Era', paragraphs: ['From Prince Malchezaar’s twisted spire to Legion’s hovering Dalaran prelude and modern secret-finding hunts beneath the Forgotten Crypts, Retail Deadwind Pass remains a nexus of arcane destiny.'] }],
      keywords: ['Retail Deadwind Pass', 'Karazhan', 'Return to Karazhan', 'Violet Eye', 'Khadgar'],
    },
  },
  duskwood: {
    classic: {
      metaDescription: 'Explore Classic Duskwood: Darkshire’s Night Watch, Stitches marching down the road, Mor’Ladim, Stalvan Mistmantle, and Twilight Grove in Classic.',
      lead: 'In World of Warcraft Classic, Duskwood is a lantern-lit realm of gothic horror where Darkshire’s Night Watch fends off the abomination Stitches, Mor’Ladim’s ghost, and the corrupted Emerald Dragon portal at Twilight Grove.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Duskwood weaves unforgettable mysteries: the Legend of Stalvan, Sven Yorgen’s vengeance, Morbent Fel’s necromancy at Raven Hill, and the dread world dragons emerging from Twilight Grove.'] }],
      keywords: ['Classic Duskwood', 'Darkshire', 'Stitches', 'Mor’Ladim', 'Twilight Grove', 'Night Watch'],
    },
    forever: {
      metaDescription: 'Explore Forever Duskwood: haunted Darkshire, Raven Hill’s foggy graves, and Twilight Grove’s ancient portal in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Duskwood preserves its shadowy Classic roads, Darkshire’s embattled Night Watch, and the eerie curses of Raven Hill and Brightwood Grove.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever maintains Duskwood’s classic gothic tension, keeping Stitches’s grim road march and the mysteries of the Scythe of Elune alive beneath perpetual night.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Duskwood: Gilnean worgen allies at Raven Hill, the Emerald Dreamway portal in Twilight Grove, and Legion’s Veiled Hand crisis.',
      lead: 'In Retail World of Warcraft, Cataclysm brought Gilnean worgen refugees to aid Raven Hill and revealed the Scythe of Elune’s history, while Legion later saw Twilight Grove link to the Emerald Dreamway and Darkshire face Veiled Hand treason.',
      sections: [{ heading: 'In This Era', paragraphs: ['Modern Duskwood deepens its worgen and druidic roots, connecting Raven Hill’s curse directly to Gilneas while Twilight Grove serves as a major Dreamway threshold for Azeroth’s druids.'] }],
      keywords: ['Retail Duskwood', 'Cataclysm Duskwood', 'Scythe of Elune', 'Twilight Grove', 'Raven Hill'],
    },
  },
  'loch-modan': {
    classic: {
      metaDescription: 'Explore Classic Loch Modan: the full shimmering loch, intact Stonewrought Dam, Thelsamar’s dwarven inns, and trogg-besieged excavation sites.',
      lead: 'In World of Warcraft Classic, Loch Modan gleams with a vast, deep blue mountain lake held back by the monumental intact Stonewrought Dam, overlooking Thelsamar, Farstrider Lodge, and Stonesplinter Valley.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Classic Loch Modan showcases dwarven engineering at its height: the colossal Stonewrought Dam stands unbroken with carved dwarven kings gazing across full waters teeming with threshers and island shrines.',
          'Adventurers defend Thelsamar from Stonesplinter troggs, hunt in the pine hills for Hemet Nesingwary’s kin, and patrol the King’s Road toward the Wetlands and Badlands.',
        ],
      }],
      keywords: ['Classic Loch Modan', 'Stonewrought Dam', 'Thelsamar', 'Khaz Modan', 'Farstrider Lodge'],
    },
    forever: {
      metaDescription: 'Explore Forever Loch Modan: intact Stonewrought Dam, full sunlit waters, and dwarven mountain lodges preserved in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Stonewrought Dam still stands tall and unbroken, cradling Loch Modan’s full sparkling waters beside Thelsamar and the forested passes of classic Khaz Modan.',
      sections: [{ heading: 'In This Era', paragraphs: ['Untouched by Deathwing’s devastation, Forever preserves Loch Modan’s serene lakeside vistas, island islets, and original dwarven frontier quests.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Loch Modan: the shattered Stonewrought Dam, drained mudflat loch bed, and Twilight’s Hammer sabotage after Cataclysm.',
      lead: 'In Retail World of Warcraft, Deathwing’s Shattering and Twilight’s Hammer saboteurs obliterated the Stonewrought Dam, draining Loch Modan into a cracked, sunken basin of muddy pools and exposed wrecks.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Standing atop the jagged rubble of the broken dam offers one of Cataclysm’s starkest contrasts with Classic Azeroth: the once-deep lake is reduced to shallow puddles while dwarves at Thelsamar and Farstrider Lodge rally against Twilight cultists.',
        ],
      }],
      keywords: ['Retail Loch Modan', 'Broken Stonewrought Dam', 'Cataclysm Loch Modan', 'Drained Loch', 'Twilight’s Hammer'],
    },
  },
  'redridge-mountains': {
    classic: {
      metaDescription: 'Explore Classic Redridge Mountains: Lakeshire’s bridge builders, Blackrock orc raids at Stonewatch Keep, and gnoll camps in WoW Classic.',
      lead: 'In World of Warcraft Classic, Redridge Mountains centers on sun-warmed Lakeshire beside Lake Everstill, where townfolk rebuild their stone bridge while Blackrock orcs occupy Stonewatch Keep and Shadowhide gnolls stalk the canyons.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Redridge captures a struggling Stormwind frontier crying out for reinforcements from Elwynn and Darkshire as Magistrate Solomon faces Gath’Ilzogg’s warband across the bridge.'] }],
      keywords: ['Classic Redridge Mountains', 'Lakeshire', 'Stonewatch Keep', 'Lake Everstill', 'Blackrock orcs'],
    },
    forever: {
      metaDescription: 'Explore Forever Redridge Mountains: peaceful Lake Everstill, Lakeshire’s bridge, and mountain passes into classic Khaz Modan in WoW Forever.',
      lead: 'In World of Warcraft Forever, Redridge Mountains keeps its crisp autumn ridges, Lake Everstill’s sunlit shores, and Lakeshire’s classic defense against Blackrock raiders intact.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever preserves Redridge’s classic frontier charm between Elwynn Forest’s golden woods and the smoldering pass to the Burning Steppes.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Redridge Mountains: Lakeshire’s completed bridge, John J. Keeshan’s Bravo Company campaign, and Blackrock battles after Cataclysm.',
      lead: 'In Retail World of Warcraft, Lakeshire’s stone bridge finally stands finished, only for John J. Keeshan and Bravo Company to wage an explosive Cataclysm guerrilla war against the Dark Horde occupying Stonewatch and Lake Everstill.',
      sections: [{ heading: 'In This Era', paragraphs: ['Retail Redridge transforms the mountain valley into one of Cataclysm’s most action-packed storylines, culminating in a daring raid against Darkblaze and the Blackrock warlords above Shalewind Canyon.'] }],
      keywords: ['Retail Redridge Mountains', 'John J. Keeshan', 'Bravo Company', 'Cataclysm Redridge', 'Lakeshire'],
    },
  },
  'stranglethorn-vale': {
    classic: {
      metaDescription: 'Explore Classic Stranglethorn Vale: the undivided jungle spanning Nesingwary’s Expedition, Grom’gol, Booty Bay, and Zul’Gurub in WoW Classic.',
      lead: 'In World of Warcraft Classic, Stranglethorn Vale is one vast, untamed tropical jungle running unbroken from Rebel Camp and Nesingwary’s Expedition past Grom’gol Base Camp and Gurubashi Arena to Booty Bay and Zul’Gurub.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Before Cataclysm split the jungle across a swirling whirlpool canyon, Classic Stranglethorn Vale was famed for Hemet Nesingwary’s big-game hunts, fierce open-world PvP, the Stranglethorn Fishing Extravaganza, and the 20-player Zul’Gurub raid against Hakkar the Soulflayer.',
          'Booty Bay’s neutral goblin harbor at the southern tip links Eastern Kingdoms travelers directly by ship across the Great Sea to Ratchet in the Barrens.',
        ],
      }],
      keywords: ['Classic Stranglethorn Vale', 'STV', 'Booty Bay', 'Zul’Gurub', 'Nesingwary’s Expedition', 'Grom’gol'],
    },
    forever: {
      metaDescription: 'Explore Forever Stranglethorn Vale: the undivided tropical jungle uniting Booty Bay, Grom’gol, Nesingwary’s camp, and Zul’Gurub in WoW Forever.',
      lead: 'In World of Warcraft Forever, Stranglethorn Vale remains whole and unsplit by the Sundering whirlpool, preserving the sweeping classic jungle trek from Rebel Camp to Booty Bay and Zul’Gurub.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever retains the undivided geography of southern Eastern Kingdoms’ iconic jungle, keeping Booty Bay’s shipping lanes and Gurubashi ruins united on a single chart.'] }],
    },
  },
  'northern-stranglethorn': {
    retail: {
      metaDescription: 'Explore Northern Stranglethorn in Retail WoW: post-Cataclysm Rebel Camp, Fort Livingston, Bambala, Nesingwary’s safari, and the Sundering vortex.',
      lead: 'Split off by the Cataclysm’s Sundering whirlpool, Northern Stranglethorn spans Rebel Camp, Fort Livingston, Horde Bambala, Nesingwary’s Expedition, and the resurgent Gurubashi city of Zul’Gurub.',
      sections: [{ heading: 'In This Era', paragraphs: ['In Cataclysm and later Retail eras, a roaring oceanic vortex divides northern Stranglethorn from the Cape to the south while Jin’do the Godbreaker and Zandalari emissaries rally the Gurubashi inside revamped Zul’Gurub.'] }],
      keywords: ['Northern Stranglethorn', 'Cataclysm Stranglethorn', 'The Sundering', 'Fort Livingston', 'Zul’Gurub'],
    },
  },
  'the-cape-of-stranglethorn': {
    retail: {
      metaDescription: 'Explore the Cape of Stranglethorn in Retail WoW: tidal-wave-battered Booty Bay, Bloodsail Buccaneers, Hardwrench Hideaway, and the Sundering.',
      lead: 'Carved south of the Sundering whirlpool in Cataclysm, the Cape of Stranglethorn centers on rebuilt Booty Bay, Baron Revilgaz’s war against the Bloodsail Buccaneers, and goblin Hardwrench Hideaway.',
      sections: [{ heading: 'In This Era', paragraphs: ['Though Cataclysm’s tidal waves toppled Booty Bay’s towering goblin statue into the harbor, Retail’s Cape of Stranglethorn thrives with pirate intrigues, Gurubashi Arena skirmishes, and Zandalari coastal ruins.'] }],
      keywords: ['Cape of Stranglethorn', 'Booty Bay', 'Bloodsail Buccaneers', 'Cataclysm Stranglethorn'],
    },
  },
  'swamp-of-sorrows': {
    classic: {
      metaDescription: 'Explore Classic Swamp of Sorrows: Horde Stonard, the Atal’ai Sunken Temple of Hakkar, green dragons, and misty bogs in WoW Classic.',
      lead: 'In World of Warcraft Classic, Swamp of Sorrows is a mist-veiled marsh anchoring Horde fortress Stonard, Lost Ones draenei camps, green dragonflight patrols, and the submerged Atal’ai ziggurat of Sunken Temple.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Swamp of Sorrows stands quietly remote on the eastern coast, drawing heroes deep into the Temple of Atal’Hakkar to halt the blood god’s summoning while Stonard guards the road to Blasted Lands.'] }],
      keywords: ['Classic Swamp of Sorrows', 'Stonard', 'Sunken Temple', 'Atal’Hakkar', 'Lost Ones'],
    },
    forever: {
      metaDescription: 'Explore Forever Swamp of Sorrows: Stonard’s marsh fortress, Misty Reed Strand, and the Sunken Temple preserved in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Swamp of Sorrows keeps its classic uncontested marshland character, linking Stonard, Misty Reed Strand, and the submerged Temple of Atal’Hakkar along southern Azeroth’s coast.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever maintains the eerie misty stillness of vanilla Swamp of Sorrows before Cataclysm’s goblin harbor and Alliance siege transformed the marsh.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Swamp of Sorrows: goblin Bogpaddle, Marshtide Watch’s siege of Stonard, and Atal’ai unrest around Sunken Temple after Cataclysm.',
      lead: 'In Retail World of Warcraft, Cataclysm brought neutral goblin town Bogpaddle and the Alliance bastion Marshtide Watch straight into the Swamp of Sorrows, igniting fierce battles around Stonard and the Pool of Tears.',
      sections: [{ heading: 'In This Era', paragraphs: ['Modern Swamp of Sorrows pairs goblin salvage schemes and Broken draenei at the Harborage with the ongoing vigil of the green dragonflight above Sunken Temple.'] }],
      keywords: ['Retail Swamp of Sorrows', 'Bogpaddle', 'Marshtide Watch', 'Cataclysm Swamp of Sorrows', 'Stonard'],
    },
  },
  westfall: {
    classic: {
      metaDescription: 'Explore Classic Westfall: golden fields, Sentinel Hill’s People’s Militia, Harvest Golems, and Edwin VanCleef’s Deadmines in WoW Classic.',
      lead: 'In World of Warcraft Classic, Westfall’s windswept golden farmlands rally around Sentinel Hill’s People’s Militia, fighting Harvest Golems and uncovering Edwin VanCleef’s red-masked Defias Brotherhood hidden beneath Moonbrook’s Deadmines.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Westfall tells one of Warcraft’s most iconic early arcs: bitter stonemasons, cheated by Stormwind’s nobles, plotting revenge from a colossal juggernaught hidden deep inside the Deadmines.'] }],
      keywords: ['Classic Westfall', 'Deadmines', 'Edwin VanCleef', 'Defias Brotherhood', 'Sentinel Hill', 'Moonbrook'],
    },
    forever: {
      metaDescription: 'Explore Forever Westfall: golden wheatfields, Sentinel Hill, Moonbrook, and the classic Defias Brotherhood inside Deadmines in WoW Forever.',
      lead: 'In World of Warcraft Forever, Westfall retains its classic autumn plains free of Cataclysm’s tornado rift, preserving Sentinel Hill’s militia and the original Deadmines struggle beneath Moonbrook.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever keeps Westfall’s sunlit western coast and classic bandit intrigue intact right across the river from Elwynn Forest.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Westfall: the howling Cataclysm Raging Chasm tornado, homeless refugees, and Vanessa VanCleef’s reborn Defias in Deadmines.',
      lead: 'In Retail World of Warcraft, Westfall bears a roaring elemental vortex in the Raging Chasm after Cataclysm, while homeless Stormwind refugees crowd Sentinel Hill and Vanessa VanCleef revives the Defias Brotherhood.',
      sections: [{ heading: 'In This Era', paragraphs: ['Working alongside Lieutenant Horatio Laine, Retail adventurers unravel a murder mystery across Furlbrow’s Pumpkin Farm before storming Vanessa VanCleef’s revamped Deadmines beneath Moonbrook.'] }],
      keywords: ['Retail Westfall', 'Vanessa VanCleef', 'Raging Chasm', 'Horatio Laine', 'Cataclysm Westfall'],
    },
  },
  wetlands: {
    classic: {
      metaDescription: 'Explore Classic Wetlands: dry-docked Menethil Harbor, unbroken Thandol Span, Dun Modr, and Dragonmaw orc raids in WoW Classic.',
      lead: 'In World of Warcraft Classic, the Wetlands is a rain-swept marsh anchored by Menethil Harbor, Stormwind and Ironforge’s vital port to Theramore and Auberdine, and guarded by the stone arches of Thandol Span and Dun Algaz.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic travelers trek across the Wetlands’ treacherous marsh road past raptors, Black Iron scouts at Dun Modr, and Dragonmaw orcs at Grim Batol’s sealed gates to catch boats from Menethil’s dry cobblestone docks.'] }],
      keywords: ['Classic Wetlands', 'Menethil Harbor', 'Thandol Span', 'Dun Modr', 'Grim Batol'],
    },
    forever: {
      metaDescription: 'Explore Forever Wetlands: intact Menethil Harbor piers, Dun Algaz tunnels, and classic Khaz Modan marsh trails in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Menethil Harbor stands dry and bustling on the Wetlands coast, connecting classic Khaz Modan’s ferries to Kalimdor while Dragonmaw forces linger near Grim Batol.',
      sections: [{ heading: 'In This Era', paragraphs: ['Unflooded by Stonewrought Dam’s collapse, Forever preserves the classic harbor town, Dun Modr’s border bridges, and the mist-veiled fens of Khaz Modan.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Wetlands: flooded Menethil Harbor streets after Stonewrought Dam broke, Greenwarden’s Grove, and the pass to Twilight Highlands.',
      lead: 'In Retail World of Warcraft, water pouring from Loch Modan’s shattered Stonewrought Dam flooded Menethil Harbor’s streets, while Swiftgear Station and Greenwarden’s Grove opened beside the road toward Twilight Highlands.',
      sections: [{ heading: 'In This Era', paragraphs: ['Modern Wetlands pairs knee-deep harbor docks and displaced dwarven refugees with new elemental and twilight threats spilling west from Grim Batol and the Twilight Highlands.'] }],
      keywords: ['Retail Wetlands', 'Flooded Menethil Harbor', 'Cataclysm Wetlands', 'Greenwarden’s Grove'],
    },
  },

  // === CAPITALS ===
  'stormwind-city': {
    classic: {
      metaDescription: 'Explore Classic Stormwind City: the intact Park district, Valley of Heroes, Trade District canals, Stockade, and Lady Katrana Prestor’s court.',
      lead: 'In World of Warcraft Classic, Stormwind City gleams with its intact tree-lined Park district, bustling Trade canals, Dwarven District’s Deeprun Tram, and political intrigue as Bolvar Fordragon and Onyxia rule for young Anduin.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Before Deathwing’s claws scorched the gates and obliterated the Park, Classic Stormwind has no western harbor yet. Its northern cliffs end in high stone walls while heroes march through the Valley of Heroes to unmask Lady Katrana Prestor inside Stormwind Keep.',
        ],
      }],
      keywords: ['Classic Stormwind City', 'Stormwind Park', 'Valley of Heroes', 'Onyxia', 'Bolvar Fordragon', 'Deeprun Tram'],
    },
    retail: {
      metaDescription: 'Explore Retail Stormwind City: Stormwind Harbor, Lion’s Rest memorial, Mage Quarter portal room, and the Alliance’s modern capital in Midnight.',
      lead: 'In Retail World of Warcraft, Stormwind City spans grand Stormwind Harbor, the serene Lion’s Rest memorial built atop the Cataclysm-ruined Park, the Portal Tower, and the Alliance Embassy welcoming Allied Races.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Expanded in Wrath of the Lich King with Stormwind Harbor and rebuilt after Deathwing’s attack in Cataclysm, modern Stormwind honors fallen King Varian Wrynn at Lion’s Rest while serving as the Alliance’s global command hub into Midnight.',
        ],
      }],
      keywords: ['Retail Stormwind City', 'Stormwind Harbor', 'Lion’s Rest', 'Alliance Embassy', 'Varian Wrynn'],
    },
  },
  stormwind: {
    forever: {
      metaDescription: 'Explore Forever Stormwind City: Stormwind’s classic canals, districts, and coastal harbor linking Eastern Kingdoms to Darkshore in WoW Forever.',
      lead: 'In World of Warcraft Forever, Stormwind City blends its beloved classic districts and sunlit canals with a busy western harbor sailing straight across the Great Sea to Darkshore and Kalimdor.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever’s Stormwind preserves the timeless majesty of the Kingdom of Stormwind, unscarred by Cataclysm’s dragonfire, while serving as the Alliance’s maritime and Deeprun Tram hub.'] }],
      keywords: ['Forever Stormwind', 'Stormwind City', 'Classic+ Stormwind', 'Elwynn Forest', 'Stormwind Harbor'],
    },
  },
  orgrimmar: {
    classic: {
      metaDescription: 'Explore Classic Orgrimmar: Warchief Thrall’s wood-and-stone canyon capital, Valley of Strength, Grommash Hold, and Ragefire Chasm in WoW Classic.',
      lead: 'In World of Warcraft Classic, Orgrimmar rises from Durotar’s sun-baked canyon in rugged timber, hide, and red stone, led by Warchief Thrall from Valley of Wisdom’s Grommash Hold above the fiery pits of Ragefire Chasm.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Classic Orgrimmar reflects the New Horde’s humble beginnings: wooden watchtowers overlook the Drag and Valley of Strength, the auction house faces open red dust, and zeppelin towers stand just outside the front gates.',
        ],
      }],
      keywords: ['Classic Orgrimmar', 'Thrall', 'Grommash Hold', 'Valley of Strength', 'Ragefire Chasm'],
    },
    forever: {
      metaDescription: 'Explore Forever Orgrimmar: Thrall’s classic red-stone canyon capital, Valley of Wisdom, and Ragefire Chasm preserved in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Orgrimmar preserves Thrall’s iconic timber-and-stone canyon capital, never rebuilt in Garrosh’s dark iron, and connects Durotar’s zeppelins to Forever’s expanded classic Horde world.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever keeps the warm ochre architecture and original district layout of vanilla Orgrimmar while serving as the Horde’s proud seat in Kalimdor.'] }],
      keywords: ['Forever Orgrimmar', 'Classic+ Orgrimmar', 'Thrall', 'Grommash Hold', 'Durotar'],
    },
    retail: {
      metaDescription: 'Explore Retail Orgrimmar: Garrosh’s spiked dark-iron fortress, Goblin Slums, Rear Gate into Azshara, Portal Room, and the Horde Council seat.',
      lead: 'In Retail World of Warcraft, Orgrimmar towers as a spiked dark-iron fortress rebuilt by Garrosh Hellscream after the Cataclysm, featuring the Goblin Slums, central Grommash Hold, Azshara Rear Gate, and Horde Embassy.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Scarred by the Siege of Orgrimmar in Mists of Pandaria and later freed from Sylvanas’s loyalists in Battle for Azeroth, modern Orgrimmar is governed by the Horde Council and links via its Pathfinder’s Den portal room to every era including Midnight.',
        ],
      }],
      keywords: ['Retail Orgrimmar', 'Cataclysm Orgrimmar', 'Iron Orgrimmar', 'Horde Council', 'Goblin Slums'],
    },
  },
  ironforge: {
    classic: {
      metaDescription: 'Explore Classic Ironforge: King Magni Bronzebeard’s mountain capital, the Great Forge, Hall of Explorers, and Alliance’s bustling Classic hub.',
      lead: 'In World of Warcraft Classic, Ironforge is the beating heart of the Alliance, carved around the roaring Great Forge under King Magni Bronzebeard and connecting Dun Morogh’s snows to Stormwind’s Deeprun Tram.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Ironforge serves as the premier Alliance gathering hub thanks to its central auction house, proximity to Blackrock Mountain and Menethil Harbor, and the sealed subterranean chambers of Old Ironforge.'] }],
      keywords: ['Classic Ironforge', 'Magni Bronzebeard', 'Great Forge', 'Hall of Explorers', 'Deeprun Tram'],
    },
    forever: {
      metaDescription: 'Explore Forever Ironforge: King Magni’s fiery subterranean halls, Tinker Town, and the Deeprun Tram thriving in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Ironforge glows with molten hearthlight under Mount Ironforge, uniting Bronzebeard dwarves and gnomish tinkers at the crossroads of Forever’s Eastern Kingdoms.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever keeps Ironforge’s iconic circular halls, Mystic Ward, and Great Forge bustling as the steadfast mountain bastion of Khaz Modan.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Ironforge: the Council of Three Hammers uniting Bronzebeard, Wildhammer, and Dark Iron clans, plus open Old Ironforge vaults.',
      lead: 'In Retail World of Warcraft, Ironforge is ruled by the Council of Three Hammers (Muradin, Falstad, and Moira Thaurissan) after Magni Bronzebeard’s diamond transformation beneath the now-accessible halls of Old Ironforge.',
      sections: [{ heading: 'In This Era', paragraphs: ['Uniting Bronzebeard, Wildhammer, and Dark Iron dwarves under one vaulted roof, modern Ironforge connects Khaz Modan’s heritage directly to the earthen kindred discovered in Khaz Algar.'] }],
      keywords: ['Retail Ironforge', 'Council of Three Hammers', 'Old Ironforge', 'Moira Thaurissan', 'Magni'],
    },
  },
  'thunder-bluff': {
    classic: {
      metaDescription: 'Explore Classic Thunder Bluff: High Chieftain Cairne Bloodhoof’s wind-swept mesas, Spirit Rise, Elder Rise, and classic tauren craft halls.',
      lead: 'In World of Warcraft Classic, Thunder Bluff crowns Mulgore’s towering mesas under High Chieftain Cairne Bloodhoof, linking Hunter Rise, Spirit Rise, and Elder Rise across rope bridges high above the grasslands.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Thunder Bluff radiates quiet tauren reverence, standing as a serene capital of totems, campfires, and wind-rider perches before Magatha Grimtotem’s betrayal or Cataclysm’s fortifications.'] }],
      keywords: ['Classic Thunder Bluff', 'Cairne Bloodhoof', 'Mulgore', 'Spirit Rise', 'Elder Rise'],
    },
    forever: {
      metaDescription: 'Explore Forever Thunder Bluff: the soaring tauren mesa city of Mulgore, linked by rope bridges and wind riders in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Thunder Bluff stands tranquil atop Mulgore’s sheer cliffs, guiding tauren shamans, druids, and hunters across Forever’s classic western continent.',
      sections: [{ heading: 'In This Era', paragraphs: ['Forever preserves Thunder Bluff’s serene pre-Cataclysm sky-bridges and unfortified eastern horizon overlooking the sunlit plains of Mulgore.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Thunder Bluff: Baine Bloodhoof’s seat, the zeppelin tower to Orgrimmar, Sunwalker shrines, and Mulgore’s resilient tauren capital.',
      lead: 'In Retail World of Warcraft, High Chieftain Baine Bloodhoof leads the tauren from Thunder Bluff after reclaiming the mesas from Magatha Grimtotem, with a zeppelin tower linking the bluffs directly to Orgrimmar.',
      sections: [{ heading: 'In This Era', paragraphs: ['Modern Thunder Bluff honors Cairne’s legacy alongside Highmountain tauren allies, Sunwalker paladins, and the nearby Darkmoon Faire gateway below the lifts.'] }],
      keywords: ['Retail Thunder Bluff', 'Baine Bloodhoof', 'Tauren', 'Sunwalkers', 'Mulgore'],
    },
  },
  darnassus: {
    classic: {
      metaDescription: 'Explore Classic Darnassus: Tyrande Whisperwind’s marble Temple of the Moon, Cenarion Enclave, and Rut’theran Village atop intact Teldrassil.',
      lead: 'In World of Warcraft Classic, Darnassus blooms atop Teldrassil’s crown as a serene marble-and-silver capital housing Tyrande Whisperwind’s Temple of the Moon, Fandral Staghelm’s Cenarion Enclave, and Rut’theran Village.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Darnassus stands proud and newly built after the Third War, welcoming night elves beneath purple twilight while hippogryphs and boats link Rut’theran Village to Auberdine.'] }],
      keywords: ['Classic Darnassus', 'Temple of the Moon', 'Tyrande Whisperwind', 'Fandral Staghelm', 'Rut’theran Village'],
    },
    forever: {
      metaDescription: 'Explore Forever Darnassus: the living night elf capital of Teldrassil, Temple of the Moon, and Cenarion Enclave in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, Darnassus flourishes untouched atop Teldrassil, preserving the Temple of the Moon, Tradesmen’s Terrace, and tranquil lake gardens of Classic+ Kalimdor.',
      sections: [{ heading: 'In This Era', paragraphs: ['Unburned and vibrant, Forever’s Darnassus links kaldorei adventurers across northern Kalimdor alongside Forever’s newly opened ancient city of Shen’dralas.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Darnassus: the Howling Oak Gilnean district, the tragic Burning of Teldrassil, and Zidormi’s preserved timeline of the city.',
      lead: 'In Retail World of Warcraft, Darnassus welcomed Gilnean worgen around the Howling Oak in Cataclysm before tragedy struck in the War of the Thorns, leaving the city accessible today through Zidormi’s timeway.',
      sections: [{ heading: 'In This Era', paragraphs: ['Though the night elves later established Bel’ameth beneath Amirdrassil on the Dragon Isles, visiting Darnassus via Zidormi preserves the memory of the Howling Oak and the Temple of the Moon.'] }],
      keywords: ['Retail Darnassus', 'Howling Oak', 'Burning of Teldrassil', 'Zidormi', 'Bel’ameth'],
    },
  },
  undercity: {
    classic: {
      metaDescription: 'Explore Classic Undercity: Sylvanas Windrunner’s subterranean Forsaken capital beneath Lordaeron’s ruins, Royal Quarter, and Apothecarium.',
      lead: 'In World of Warcraft Classic, the Undercity sprawls through the vaulted green-slime canals beneath ruined Capital City, where Lady Sylvanas Windrunner and Varimathras lead the newly freed Forsaken.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic Undercity is the Forsaken’s gritty refuge right after the Third War: Royal Apothecary alchemists brew new plagues in secret while Dreadlord Varimathras still stands beside Sylvanas’s throne.'] }],
      keywords: ['Classic Undercity', 'Sylvanas Windrunner', 'Varimathras', 'Apothecarium', 'Lordaeron ruins'],
    },
    forever: {
      metaDescription: 'Explore Forever Undercity: the glowing subterranean canals and quarters of the Forsaken beneath Lordaeron’s ruins in World of Warcraft Forever.',
      lead: 'In World of Warcraft Forever, the Undercity thrives beneath Capital City’s shattered throne room, keeping the War Quarter, Magic Quarter, and Apothecarium active across Forever’s Eastern Kingdoms.',
      sections: [{ heading: 'In This Era', paragraphs: ['Free from the Wrathgate coup and the Battle for Lordaeron’s blight, Forever preserves the classic subterranean atmosphere of the Forsaken capital.'] }],
    },
    retail: {
      metaDescription: 'Explore Retail Undercity: the Battle for Lordaeron blight, Zidormi’s timeline visit, and the Desolate Council reclaiming Capital City above.',
      lead: 'In Retail World of Warcraft, the Undercity endured Varimathras’s Wrathgate coup and was drowned in blight during the Battle for Lordaeron. Today, the Desolate Council cleanses the ruins above while Zidormi preserves the city below.',
      sections: [{ heading: 'In This Era', paragraphs: ['From Kor’kron occupation after the Wrathgate to the Forsaken’s modern rebirth under Calia Menethil and Lilian Voss, Retail Undercity captures the full tragic arc of Lordaeron’s undead.'] }],
      keywords: ['Retail Undercity', 'Battle for Lordaeron', 'Desolate Council', 'Zidormi', 'Wrathgate'],
    },
  },

  // === QUEL'THALAS & AMIRDRASSIL ===
  'eversong-woods': {
    'burning-crusade': {
      metaDescription: 'Explore Eversong Woods in The Burning Crusade: golden elven glades, the Dead Scar, Fairbreeze Village, and Sunstrider Isle’s mana crisis.',
      lead: 'In The Burning Crusade, Eversong Woods surrounds Silvermoon City in eternal autumn gold, bisected by Arthas’s Dead Scar as blood elves wrestle with mana addiction and the Wretched.',
      sections: [{ heading: 'In This Era', paragraphs: ['TBC-era Eversong introduces the sin’dorei struggle for survival just years after the Third War, with arcane sanctuaries flickering along the road from Sunstrider Isle to Tranquillien’s border.'] }],
      keywords: ['Burning Crusade Eversong Woods', 'Dead Scar', 'Sunstrider Isle', 'Fairbreeze Village', 'Blood Elves'],
    },
    midnight: {
      metaDescription: 'Explore Eversong Woods in Midnight: rebuilt golden forests seamlessly joined to the Eastern Kingdoms as Quel’Thalas rallies against the Voidstorm.',
      lead: 'In Midnight, Eversong Woods returns fully rebuilt and seamlessly connected to the Eastern Kingdoms, its golden canopies healed of the Dead Scar’s worst blight just as Xal’atath’s Voidstorm gathers above the Sunwell.',
      sections: [{ heading: 'In This Era', paragraphs: ['Expanded and modernized for the Worldsoul Saga’s second chapter, Midnight’s Eversong Woods unites restored elven sanctuaries, Fairbreeze estates, and borderlands leading straight into Zul’Aman and Harandar’s roots.'] }],
      keywords: ['Midnight Eversong Woods', 'Rebuilt Quel’Thalas', 'Voidstorm', 'Sunwell', 'Worldsoul Saga'],
    },
  },
  'silvermoon-city': {
    'burning-crusade': {
      metaDescription: 'Explore Silvermoon City in The Burning Crusade: the half-ruined blood elf capital, Murder Row, Sunfury Spire, and Regent Lor’themar’s vigil.',
      lead: 'In The Burning Crusade, Silvermoon City gleams in crimson and gold on its eastern half while its western ruins still smolder across the Dead Scar after Arthas’s Third War march on the Sunwell.',
      sections: [{ heading: 'In This Era', paragraphs: ['TBC Silvermoon captures a proud people on the brink: fel crystals power the spires, Blood Knights draw on M’uru’s Light, and Regent Lord Lor’themar Theron steers the kingdom into the Horde.'] }],
      keywords: ['Burning Crusade Silvermoon City', 'Dead Scar', 'Sunfury Spire', 'Blood Knights', 'Lor’themar Theron'],
    },
    midnight: {
      metaDescription: 'Explore Silvermoon City in Midnight: the fully rebuilt elven metropolis, healed western quarters, and united bastion defending the Sunwell.',
      lead: 'In Midnight, Silvermoon City rises fully restored across both halves of its ancient footprint, standing as the grand hub of rebuilt Quel’Thalas as elvenkind unites to defend the Sunwell from the Voidstorm.',
      sections: [{ heading: 'In This Era', paragraphs: ['No longer split by the Dead Scar’s ruins, Midnight’s Silvermoon welcomes champions across glittering plazas, arcane spires, and diplomatic halls standing directly on the frontline of the Worldsoul Saga.'] }],
      keywords: ['Midnight Silvermoon City', 'Rebuilt Silvermoon', 'Quel’Thalas hub', 'Sunwell', 'Voidstorm'],
    },
  },
  amirdrassil: {
    retail: {
      metaDescription: 'Explore Amirdrassil on the Dragon Isles: the newly bloomed World Tree and night elf refuge of Bel’ameth rising off the Ohn’ahran coast.',
      lead: 'Amirdrassil stands off the western shore of the Dragon Isles as the World Tree nurtured in the Emerald Dream and brought into Azeroth to shelter Bel’ameth, the new home of the kaldorei.',
      sections: [{ heading: 'In This Era', paragraphs: ['After crossing from the Emerald Dream into the waking world at the climax of Dragonflight, Amirdrassil’s glowing violet-gold canopy anchors Bel’ameth, welcoming night elves, Gilneans, and druids across its island boughs.'] }],
      keywords: ['Amirdrassil', 'Bel’ameth', 'Dragon Isles', 'Dragonflight', 'World Tree', 'Night Elves'],
    },
  },
  'amirdrassil-in-the-dream': {
    retail: {
      metaDescription: 'Explore Amirdrassil in the Dream: the nascent World Tree inside the Emerald Dream raid where champions halted Fyrakk’s Shadowflame assault.',
      lead: 'Amirdrassil in the Dream charts the burgeoning World Tree while it still grew inside the Emerald Dream, serving as the site of the Dragonflight raid where Azeroth’s champions and the Aspects defeated Fyrakk the Blazing.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before crossing the veil onto the Dragon Isles, Amirdrassil took root in the heart of the Emerald Dream, protected by Merithra, Tyrande, and the Guardians of the Dream against the Druids of the Flame and Primal Incarnates.'] }],
      keywords: ['Amirdrassil in the Dream', 'Emerald Dream', 'Amirdrassil raid', 'Fyrakk', 'Dragonflight'],
    },
  },

  // === FOREVER-EXCLUSIVE DESTINATIONS ===
  'zephras-isle': {
    forever: {
      metaDescription: 'Explore Zephras Isle in WoW Forever: the floating Skywall homeland of the Skyborne high within the Elemental Plane of Air.',
      lead: 'Zephras Isle is the cloud-ringed Skywall homeland of the Skyborne in World of Warcraft Forever, a soaring citadel of wind-carved spires where new Skyborne adventurers begin their journey before descending to Azeroth.',
      sections: [{ heading: 'In This Era', paragraphs: ['Suspended inside the Elemental Plane of Air, Zephras Isle introduces Forever’s signature playable Skyborne lineage, bridging Skywall’s sunlit currents directly to classic Kalimdor and the Eastern Kingdoms.'] }],
      keywords: ['Zephras Isle', 'WoW Forever', 'Skyborne', 'Skywall', 'Elemental Plane of Air'],
    },
  },
  shendralas: {
    forever: {
      metaDescription: 'Explore Shen’dralas in WoW Forever: a newly charted kaldorei city carved into Classic+ Kalimdor’s ancient western reaches.',
      lead: 'Shen’dralas is a newly opened kaldorei city in World of Warcraft Forever, expanding Kalimdor’s ancient Highborne and night elf heritage along the Classic+ frontier.',
      sections: [{ heading: 'In This Era', paragraphs: ['Exclusive to Forever’s expanded classic atlas, Shen’dralas weaves new night elf lore, moonlit architecture, and western Kalimdor travel routes into the unbroken pre-Cataclysm continent.'] }],
      keywords: ['Shen’dralas', 'WoW Forever', 'Classic+ Kalimdor', 'Night Elves', 'Kaldorei'],
    },
  },
  riverglades: {
    forever: {
      metaDescription: 'Explore Riverglades in WoW Forever: a newly charted riverland frontier expanding the classic Eastern Kingdoms in World of Warcraft Forever.',
      lead: 'Riverglades opens a lush stretch of winding waterways, timber crossings, and untouched valleys in World of Warcraft Forever’s expanded Eastern Kingdoms.',
      sections: [{ heading: 'In This Era', paragraphs: ['Exclusive to Forever’s Classic+ world map, Riverglades broadens the classic eastern continent with new wilderness routes, river settlements, and adventures beside the original kingdoms.'] }],
      keywords: ['Riverglades', 'WoW Forever', 'Classic+ Eastern Kingdoms', 'Classic+ zone'],
    },
  },

  // === DUAL-CONTEXT COSMIC / PLAYABLE WORLD PAIRS (distant-world vs region) ===
  elunaria: {
    'distant-world': {
      metaDescription: 'Explore Elunaria in the Midnight cosmic atlas: the lush world in the Great Dark Beyond where Titan Eonar’s essence hid from the Burning Legion.',
      lead: 'On the Great Dark Beyond cosmic chart, Elunaria shines as the verdant refuge where Life-Binder Eonar concealed her spirit for millennia before the Burning Legion discovered her sanctuary.',
      sections: [{ heading: 'In This Era', paragraphs: ['Viewed from the wider cosmos in Midnight, Elunaria marks the hidden beacon of Life beyond Argus, linked directly to the playable Legion cliffside chart of the Elarian Sanctuary.'] }],
    },
    region: {
      metaDescription: 'Explore the Elunaria Legion map: the cliffside approach reached from Antorus to defend Eonar’s essence at the Elarian Sanctuary.',
      lead: 'In Legion’s Antorus campaign, a titan portal opens directly onto Elunaria’s lush cliffside, guiding champions toward the Elarian Sanctuary to protect Eonar’s weakened spirit from the Burning Legion.',
      sections: [{ heading: 'In This Era', paragraphs: ['This playable Legion terrain chart depicts the cascading waterfalls, ancient titan arches, and verdant paths leading into the Elarian Sanctuary raid encounter.'] }],
    },
  },
  'elarian-sanctuary': {
    'distant-world': {
      metaDescription: 'Explore the Elarian Sanctuary in the Midnight cosmic atlas: Eonar’s hidden garden temple on distant Elunaria defended during the Legion war.',
      lead: 'On the Great Dark Beyond overview, the Elarian Sanctuary marks Eonar’s concealed temple of Life on distant Elunaria, where Azeroth’s heroes broke the Legion’s siege during the fall of Argus.',
      sections: [{ heading: 'In This Era', paragraphs: ['Cataloged among cosmic landmarks in Midnight, the sanctuary stands as a monument to the Pantheon’s survival and the resilience of Life against Sargeras’s crusade.'] }],
    },
    region: {
      metaDescription: 'Explore the Elarian Sanctuary Legion encounter map: three overgrown approaches where heroes shield Eonar from Paraxis bombardment.',
      lead: 'In Legion’s Antorus raid, the Elarian Sanctuary map charts the three terraced jungle paths where waves of Burning Legion troops converge on Eonar’s essence beneath the orbital dreadship Paraxis.',
      sections: [{ heading: 'In This Era', paragraphs: ['This Legion encounter chart traces the elevated walkways, titan crystal platforms, and Life-force surge points used to repel the Legion’s assault on the Life-Binder.'] }],
    },
  },
  xandros: {
    'distant-world': {
      metaDescription: 'Explore Xandros in the Midnight cosmic atlas: a shattered Twisting Nether world destroyed by pit lord Mongrethod for the Burning Legion.',
      lead: 'On the Great Dark Beyond cosmic chart, Xandros drifts as the broken remnant of a world annihilated by Mongrethod and briefly reached by Teron’gor during the Warlords of Draenor campaign.',
      sections: [{ heading: 'In This Era', paragraphs: ['Cataloged in Midnight’s cosmic survey of Legion-ruined worlds, Xandros illustrates the Burning Legion’s scorched-earth trail across the Twisting Nether.'] }],
    },
    region: {
      metaDescription: 'Explore the Xandros Warlords of Draenor map: the shattered Nether rock fragment reached via Auchindoun during Destination: Unknown.',
      lead: 'In Warlords of Draenor, a Shadow Council rift from Auchindoun pulls heroes onto this drifting rock shard of Xandros, the playable battleground of the Destination: Unknown encounter.',
      sections: [{ heading: 'In This Era', paragraphs: ['This Warlords of Draenor encounter chart maps the broken stone plateau floating above the Twisting Nether where Gul’dan’s agents attempted to escape defeat on alternate Draenor.'] }],
    },
  },
  niskara: {
    'distant-world': {
      metaDescription: 'Explore Niskara in the Midnight cosmic atlas: the Burning Legion’s volcanic prison world where Alleria Windrunner and Locus-Walker met.',
      lead: 'On the Great Dark Beyond cosmic chart, Niskara burns as an infamous Legion prison world in the Twisting Nether where Alleria Windrunner encountered Locus-Walker and class orders mounted daring rescues.',
      sections: [{ heading: 'In This Era', paragraphs: ['Viewed in Midnight’s cosmic lore, Niskara holds pivotal Void history as the very forge where Alleria first began mastering the shadow that later shaped Quel’Thalas’s fate.'] }],
    },
    region: {
      metaDescription: 'Explore the Niskara Legion map: the fiery Twisting Nether fortress world raided by class orders for captives and artifact weapons.',
      lead: 'In Legion, Niskara opens as a fel-lit playable fortress world in the Twisting Nether, infiltrated by rogues, hunters, paladins, and warlocks to shatter Legion cages and claim legendary artifacts.',
      sections: [{ heading: 'In This Era', paragraphs: ['This playable Legion zone chart maps Niskara’s lava-rimmed ridges, demon stockades, and portal spires assaulted during the Broken Isles class order campaigns.'] }],
    },
  },
  'dreadscar-rift': {
    'distant-world': {
      metaDescription: 'Explore Dreadscar Rift in the Midnight cosmic atlas: the fel-scarred Twisting Nether world claimed by the Council of the Black Harvest.',
      lead: 'On the Great Dark Beyond cosmic chart, Dreadscar Rift marks the conquered Legion portal world seized from pit lord Jagganoth by the warlocks of the Council of the Black Harvest.',
      sections: [{ heading: 'In This Era', paragraphs: ['Included in Midnight’s cosmic survey of surviving Nether realms, Dreadscar Rift remains an enduring warlock citadel long after the Burning Legion’s fall.'] }],
    },
    region: {
      metaDescription: 'Explore the Dreadscar Rift Legion map: the warlock Class Order Hall floating above the Twisting Nether, taken from pit lord Jagganoth.',
      lead: 'In Legion, Dreadscar Rift serves as the warlock Class Order Hall, a floating volcanic stronghold in the Twisting Nether captured from Jagganoth to turn the Legion’s own portals against them.',
      sections: [{ heading: 'In This Era', paragraphs: ['This playable Legion map outlines the Demoniac’s summoning circles, ritual altars, and captured imp mother barracks that powered the Black Harvest’s Broken Isles campaign.'] }],
    },
  },
  'netherlight-temple': {
    'distant-world': {
      metaDescription: 'Explore Netherlight Temple in the Midnight cosmic atlas: the ancient draenei sanctuary floating in the Twisting Nether around naaru Saa’ra.',
      lead: 'On the Great Dark Beyond cosmic chart, Netherlight Temple floats within the Twisting Nether as an ancient draenei vessel-sanctuary built around the fallen naaru Saa’ra and later claimed by the Conclave.',
      sections: [{ heading: 'In This Era', paragraphs: ['In Midnight’s era of Light-versus-Void reckoning, Netherlight Temple stands out in the cosmos as a rare bastion deliberately balancing both Light and Shadow wings.'] }],
    },
    region: {
      metaDescription: 'Explore the Netherlight Temple Legion map: the priest Class Order Hall balancing Light and Void wings around the central Hall of Balance.',
      lead: 'In Legion, Netherlight Temple serves as the priest Class Order Hall, accessible from Dalaran as the Conclave unites clerics of Light and Shadow around the central Hall of Balance.',
      sections: [{ heading: 'In This Era', paragraphs: ['This playable Legion floorplan maps the dual wings of Discipline, Holy, and Shadow beside the altar where Saa’ra was restored during the war against the Burning Legion.'] }],
    },
  },
  'seat-of-the-pantheon': {
    'distant-world': {
      metaDescription: 'Explore the Seat of the Pantheon in the Midnight cosmic atlas: the celestial throne room where the Titans and Illidan hold Sargeras imprisoned.',
      lead: 'On the Great Dark Beyond cosmic chart, the Seat of the Pantheon stands far beyond Azeroth as the Titans’ celestial amphitheater, where the Pantheon and Illidan Stormrage keep eternal watch over Sargeras.',
      sections: [{ heading: 'In This Era', paragraphs: ['As Midnight and the Worldsoul Saga build toward the Titans’ promised return, the Seat of the Pantheon looms over the cosmos as the sealed prison of Warcraft’s greatest fallen Titan.'] }],
    },
    region: {
      metaDescription: 'Explore the Seat of the Pantheon Legion encounter map: the final Antorus arena where heroes confronted Argus the Unmaker.',
      lead: 'In Legion’s climactic Antorus raid, the Pantheon draws Azeroth’s champions to this starry amphitheater to defeat Argus the Unmaker and sever Sargeras’s dark hold over the cosmos.',
      sections: [{ heading: 'In This Era', paragraphs: ['This playable Legion raid chart frames the circular celestial dais surrounded by the thrones of Aman’Thul, Eonar, Norgannon, Golganneth, Khaz’goroth, and Aggramar.'] }],
    },
  },
};

const phaseEraOverrides = {
  kalimdor: {
    wrath: {
      metaDescription: 'Explore pre-Cataclysm Kalimdor across TBC and Wrath of the Lich King, uniting the undivided Barrens and dry Thousand Needles with Azuremyst and Bloodmyst.',
      lead: 'Across The Burning Crusade and Wrath of the Lich King, Kalimdor retains its original pre-Cataclysm terrain while welcoming the draenei crash-landing sites of Azuremyst and Bloodmyst Isles.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Before Deathwing’s Shattering, the Barrens remains a single vast savanna, Thousand Needles is a dry canyon floor, Auberdine still stands on Darkshore, and Mount Hyjal and Uldum remain sealed behind mountain ridges.',
          'Off the northwestern coast, the Exodar’s crash on Azuremyst Isle and the corrupted forests of Bloodmyst Isle join Kalimdor’s chart while Caverns of Time in Tanaris opens timeways across Warcraft history.',
        ],
      }],
    },
  },
  'eastern-kingdoms': {
    wrath: {
      metaDescription: 'Explore pre-Cataclysm Eastern Kingdoms in TBC and Wrath: intact Alterac Mountains, Stranglethorn Vale, Loch Modan, plus Eversong, Ghostlands, and Quel’Danas.',
      lead: 'During The Burning Crusade and Wrath of the Lich King, the Eastern Kingdoms keep their pre-Cataclysm coastlines while expanding north to Eversong Woods, the Ghostlands, Silvermoon City, and the Isle of Quel’Danas.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Before the Shattering, Alterac Mountains remains a separate zone, Stranglethorn Vale is undivided, Stonewrought Dam holds back Loch Modan, and Gilneas and the Twilight Highlands lie sealed beyond their walls.',
          'At the northern tip of the continent, Quel’Thalas rejoins the map with Eversong Woods, the Scourge-blighted Ghostlands, Silvermoon City, and the Isle of Quel’Danas surrounding the Sunwell.',
        ],
      }],
    },
    'the-war-within': {
      metaDescription: 'Explore Cataclysm through The War Within Eastern Kingdoms: Gilneas, Tol Barad, Twilight Highlands, and pre-Midnight Eversong, Ghostlands, and Quel’Danas.',
      lead: 'From Cataclysm through The War Within, the Eastern Kingdoms bear the scars of Deathwing’s Shattering while northern Quel’Thalas retains its Burning Crusade layout of Eversong Woods, Ghostlands, and Quel’Danas.',
      sections: [{
        heading: 'In This Era',
        paragraphs: [
          'Following the Cataclysm, the Ruins of Gilneas, Tol Barad, Twilight Highlands, and Vashj’ir open along the continent’s coasts while Stranglethorn splits in two and Loch Modan drains.',
          'North of the Eastern Plaguelands, Quel’Thalas still stands divided into Eversong Woods, the blighted Ghostlands, half-ruined Silvermoon City, and the original Isle of Quel’Danas until Midnight’s great renewal.',
        ],
      }],
    },
  },
  'eastern-plaguelands': {
    'burning-crusade': {
      metaDescription: 'Explore Burning Crusade Eastern Plaguelands before Acherus arrived: Stratholme, Tyr’s Hand, Light’s Hope Chapel, and the road north into the Ghostlands.',
      lead: 'In The Burning Crusade, the Eastern Plaguelands remain a Scourge-held wasteland before Acherus rises over the eastern cliffs, linking Lordaeron to the newly opened Ghostlands.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before the Lich King deploys Acherus: The Ebon Hold in Wrath of the Lich King, the Argent Dawn holds Light’s Hope Chapel against Stratholme while Thalassian Pass opens the northern road into Quel’Thalas.'] }],
    },
    wrath: {
      metaDescription: 'Explore Wrath of the Lich King Eastern Plaguelands as Acherus: The Ebon Hold hovers above the eastern coast beside Light’s Hope Chapel and Stratholme.',
      lead: 'In Wrath of the Lich King, the necropolis Acherus: The Ebon Hold looms above the eastern coast of the pre-Cataclysm Plaguelands as the Knights of the Ebon Blade break free from the Lich King.',
      sections: [{ heading: 'In This Era', paragraphs: ['Patch 3.0 adds Acherus and the Scarlet Enclave to the eastern bluffs of the Eastern Plaguelands, setting the stage for the Battle for Light’s Hope Chapel while the rest of the zone retains its pre-Cataclysm terrain.'] }],
    },
  },
  'stormwind-city': {
    'burning-crusade': {
      metaDescription: 'Explore Burning Crusade Stormwind City before the harbor was built, with the Park intact, Cathedral Square, Mage Quarter, and Trade District.',
      lead: 'During The Burning Crusade, Stormwind City still preserves its original pre-harbor skyline with the Park intact beside the Mage Quarter and Cathedral Square.',
      sections: [{ heading: 'In This Era', paragraphs: ['Stormwind retains its classic six-district walled layout before Stormwind Harbor is carved into the northern cliffs for the Northrend campaign.'] }],
    },
    wrath: {
      metaDescription: 'Explore Wrath of the Lich King Stormwind City featuring the newly built Stormwind Harbor for Northrend fleets alongside the still-intact Park district.',
      lead: 'In Wrath of the Lich King, Stormwind City expands westward with Stormwind Harbor to launch Alliance fleets toward Northrend while the Park still stands unharmed.',
      sections: [{ heading: 'In This Era', paragraphs: ['Built in patch 3.0.2, Stormwind Harbor transforms the city’s northwestern cliffs into a grand naval port, marking the only era in which both Stormwind Harbor and the original Park coexist on the map.'] }],
    },
    warlords: {
      metaDescription: 'Explore Cataclysm through Warlords Stormwind City scarred by Deathwing’s attack, with a smoking crater where the Park once stood before Lion’s Rest.',
      lead: 'From Cataclysm through Warlords of Draenor, Stormwind City bears Deathwing’s fiery scar across the shattered ruins of the Park beside Stormwind Harbor.',
      sections: [{ heading: 'In This Era', paragraphs: ['Deathwing’s assault tore the Park district into the sea, leaving a smoldering cliffside crater until Varian Wrynn’s memorial at Lion’s Rest is erected in Legion.'] }],
    },
    legion: {
      metaDescription: 'Explore Legion Stormwind City as Lion’s Rest rises over the former Park crater to honor King Varian Wrynn beside Stormwind Harbor and Cathedral Square.',
      lead: 'In Legion, Stormwind City rebuilds the shattered cliffside of the former Park into Lion’s Rest, a solemn marble monument honoring fallen High King Varian Wrynn.',
      sections: [{ heading: 'In This Era', paragraphs: ['Patch 7.0 replaces Cataclysm’s ruined crater with Lion’s Rest, while the northern farmstead beyond the Dwarven District has not yet been converted into the Stormwind Embassy.'] }],
    },
  },
  orgrimmar: {
    legion: {
      metaDescription: 'Explore Cataclysm through Legion Orgrimmar rebuilt in dark iron by Garrosh Hellscream, from the Valley of Strength and Drag to Grommash Hold.',
      lead: 'From Cataclysm through Legion, Orgrimmar stands fortified in black saronite-riveted iron by Garrosh Hellscream, before the Goblin Slums make way for the Orgrimmar Embassy.',
      sections: [{ heading: 'In This Era', paragraphs: ['Rebuilt after the Shattering with two fortified gates and iron spires, Orgrimmar serves as the fortress of Garrosh, Vol’jin, and Sylvanas prior to the Allied Races embassy expansion in Battle for Azeroth.'] }],
    },
  },
  silithus: {
    warlords: {
      metaDescription: 'Explore Cataclysm through Warlords Silithus before Sargeras’s sword struck: intact Cenarion Hold, silithid hives, and the gates of Ahn’Qiraj.',
      lead: 'From Cataclysm through Warlords of Draenor, Silithus remains an unbroken desert of Twilight’s Hammer camps and silithid hives before the Sword of Sargeras pierces the sands.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before patch 7.3.2 at the end of Legion, Silithus shows its unscarred dunes, Cenarion Hold, and the three silithid hives stretching south toward Ahn’Qiraj: The Fallen Kingdom.'] }],
    },
  },
  'dustwallow-marsh': {
    cataclysm: {
      metaDescription: 'Explore Cataclysm Dustwallow Marsh while Theramore Isle still stands as Jaina Proudmoore’s Alliance fortress across the bay from Mudsprocket and Alcaz.',
      lead: 'In Cataclysm, Dustwallow Marsh still features an intact Theramore Isle standing off the eastern shore before Garrosh Hellscream’s mana bomb obliterates the city.',
      sections: [{ heading: 'In This Era', paragraphs: ['Prior to patch 5.0.4 and the Mists of Pandaria prelude, Theramore’s white stone towers and bridges remain whole across Dustwallow’s eastern bay.'] }],
    },
  },
  'blasted-lands': {
    mists: {
      metaDescription: 'Explore Cataclysm and Mists Blasted Lands: the flooded Tainted Forest, Surwich, intact Nethergarde Keep, and the green Dark Portal to Outland.',
      lead: 'During Cataclysm and Mists of Pandaria, the Blasted Lands pair the green Dark Portal and intact Nethergarde Keep with the newly lush Tainted Forest and Surwich.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before the Iron Horde storms through a crimson Dark Portal in Warlords of Draenor, Nethergarde Keep still guards the northern ridge and the Tainted Forest blooms along the southwest shore.'] }],
    },
  },
  'arathi-highlands': {
    legion: {
      metaDescription: 'Explore Cataclysm through Legion Arathi Highlands: ruined Stromgarde Keep, Refuge Pointe, Hammerfall, and Thoradin’s Wall before the BfA Warfront.',
      lead: 'From Cataclysm through Legion, the Arathi Highlands retain their ruined Stromgarde Keep and classic outposts prior to the Battle for Azeroth Warfront overhaul.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before the Fourth War rebuilds Stromgarde and raises the Horde fortress of Ar’gorok, Syndicate brigands, ogres, and trolls hold the shattered districts of Stromgarde Keep.'] }],
    },
  },
  teldrassil: {
    legion: {
      metaDescription: 'Explore Cataclysm through Legion Teldrassil: Alexstrasza and Ysera’s blessed boughs, Shadowglen, Dolanaar, and Darnassus before the War of the Thorns.',
      lead: 'From Cataclysm through Legion, Teldrassil flourishes beneath Alexstrasza and Ysera’s blessing, sheltering Shadowglen, Dolanaar, Starbreeze Village, and Darnassus before the Fourth War.',
      sections: [{ heading: 'In This Era', paragraphs: ['With the Emerald Nightmare purged from its roots and Gilnean exiles welcomed beneath the Howling Oak, Teldrassil stands in verdant peace prior to the Burning of Teldrassil in Battle for Azeroth.'] }],
    },
  },
  darkshore: {
    legion: {
      metaDescription: 'Explore Cataclysm through Legion Darkshore: shattered Ruins of Auberdine, Lor’danel, and the Eye of the Vortex before the Battle for Darkshore Warfront.',
      lead: 'From Cataclysm through Legion, Darkshore shows the tidal devastation of the Shattering around the Ruins of Auberdine and Lor’danel while Teldrassil still towers offshore.',
      sections: [{ heading: 'In This Era', paragraphs: ['Deathwing’s emergence tore Darkshore’s coast apart and spawned a raging whirlpool off Auberdine, years before the Burning of Teldrassil and Battle for Darkshore blighted the shore anew.'] }],
    },
  },
  'tirisfal-glades': {
    legion: {
      metaDescription: 'Explore Cataclysm through Legion Tirisfal Glades: rebuilt Forsaken Brill, Deathknell, Scarlet Monastery, and intact Lordaeron Keep before the Battle for Lordaeron.',
      lead: 'From Cataclysm through Legion, Tirisfal Glades shows rebuilt Forsaken architecture across Brill and Deathknell beneath an intact Capital City of Lordaeron.',
      sections: [{ heading: 'In This Era', paragraphs: ['Prior to the Fourth War’s Battle for Lordaeron in Battle for Azeroth, Brill stands fortified and Lordaeron Keep remains free of the plague cloud that later consumes the valley.'] }],
    },
  },
  'vale-of-eternal-blossoms': {
    mists: {
      metaDescription: 'Explore the pristine golden Vale of Eternal Blossoms from Mists of Pandaria launch, with intact Whitepetal Lake, Golden Pagoda, and both faction shrines.',
      lead: 'At the opening of Mists of Pandaria, the Vale of Eternal Blossoms shines in unspoiled golden splendor before Garrosh Hellscream awakens the Heart of Y’Shaarj.',
      sections: [{ heading: 'In This Era', paragraphs: ['Patch 5.0 reveals the intact golden pools, untouched Whitepetal Lake, Mistfall Village, and the Golden Pagoda prior to the catastrophic Sha corruption of patch 5.4.'] }],
    },
    legion: {
      metaDescription: 'Explore the Sha-scarred Vale of Eternal Blossoms across Warlords and Legion, bearing the dark crater left by Garrosh Hellscream’s Heart of Y’Shaarj.',
      lead: 'Following patch 5.4’s Siege of Orgrimmar through Warlords of Draenor and Legion, the Vale of Eternal Blossoms bears the blackened Sha scar carved across its eastern heart.',
      sections: [{ heading: 'In This Era', paragraphs: ['Garrosh Hellscream’s desecration of the Vale’s sacred pools drained the golden waters and fractured the eastern valley until the land slowly healed by Battle for Azeroth patch 8.3.'] }],
    },
    retail: {
      metaDescription: 'Explore the restored Vale of Eternal Blossoms from Battle for Azeroth through Midnight, with healed golden pools, Mogu’shan Palace, and both faction shrines.',
      lead: 'From Battle for Azeroth patch 8.3 through Midnight, the Vale of Eternal Blossoms blooms once more, its Sha-blighted crater cleansed and golden waters restored.',
      sections: [{ heading: 'In This Era', paragraphs: ['Decades of pandaren stewardship and the cleansing of Y’Shaarj’s lingering corruption returned golden blossoms and clear lakes to the eastern Vale, even as N’Zoth’s assaults briefly tested its defenses.'] }],
    },
  },
  'isle-of-queldanas': {
    'burning-crusade': {
      metaDescription: 'Explore the Burning Crusade through War Within Isle of Quel’Danas: the Dead Scar, Sun’s Reach, Magisters’ Terrace, and Sunwell Plateau.',
      lead: 'From patch 2.4 of The Burning Crusade through The War Within, the Isle of Quel’Danas preserves the Shattered Sun Offensive’s campaign along the Dead Scar to Sunwell Plateau.',
      sections: [{ heading: 'In This Era', paragraphs: ['First charted in Fury of the Sunwell, the island’s original map depicts Kael’thas’s last stand at Magisters’ Terrace, Kil’jaeden’s summoning at Sunwell Plateau, and the Dead Scar splitting the southern shore before Midnight’s renewal.'] }],
    },
    midnight: {
      metaDescription: 'Explore the revitalized Isle of Quel’Danas in WoW: Midnight, restored around the radiant Sunwell as the frontline against Xal’atath’s Voidstorm.',
      lead: 'In World of Warcraft: Midnight, the Isle of Quel’Danas emerges fully revitalized and connected to rebuilt Quel’Thalas as the Voidstorm converges upon the Sunwell.',
      sections: [{ heading: 'In This Era', paragraphs: ['Midnight’s revamped chart expands and restores the sacred island north of Eversong Woods, clearing the old Dead Scar and staging the climactic defense of the Sunwell.'] }],
    },
  },
  ghostlands: {
    'burning-crusade': {
      metaDescription: 'Explore the Ghostlands from TBC through The War Within: Tranquillien, Windrunner Spire, the Dead Scar, Deatholme, and the gates of Zul’Aman.',
      lead: 'Across The Burning Crusade through The War Within, the Ghostlands remain the Scourge-withered southern reach of Quel’Thalas between Eversong Woods and the Eastern Plaguelands.',
      sections: [{ heading: 'In This Era', paragraphs: ['Introduced in The Burning Crusade, the Ghostlands chart Tranquillien’s struggle against Dar’Khan Drathir at Deatholme and the Amani trolls of Zul’Aman before Midnight heals and reunites the forest with Eversong Woods.'] }],
    },
  },
};

function phaseEraFor(placeId, expansion, edition) {
  const table = phaseEraOverrides[placeId];
  if (!table) return null;
  if (table[expansion]) return table[expansion];
  if (placeId === 'stormwind-city' && ['cataclysm', 'mists', 'warlords'].includes(expansion)) return table.warlords;
  if (placeId === 'orgrimmar' && ['cataclysm', 'mists', 'warlords', 'legion'].includes(expansion)) return table.legion;
  if (placeId === 'silithus' && ['cataclysm', 'mists', 'warlords'].includes(expansion)) return table.warlords;
  if (placeId === 'blasted-lands' && ['cataclysm', 'mists'].includes(expansion)) return table.mists;
  if (['arathi-highlands', 'darkshore', 'tirisfal-glades'].includes(placeId) && ['cataclysm', 'mists', 'warlords', 'legion'].includes(expansion)) return table.legion;
  if (placeId === 'vale-of-eternal-blossoms' && ['warlords', 'legion'].includes(expansion)) return table.legion;
  if (placeId === 'eastern-kingdoms' && ['cataclysm', 'mists', 'warlords', 'legion', 'battle-for-azeroth', 'shadowlands', 'dragonflight', 'the-war-within'].includes(expansion)) return table['the-war-within'];
  if (placeId === 'eastern-kingdoms' && expansion === 'burning-crusade') return table.wrath;
  if (placeId === 'kalimdor' && expansion === 'burning-crusade') return table.wrath;
  if (placeId === 'isle-of-queldanas' && expansion !== 'midnight' && edition === 'retail') return table['burning-crusade'];
  if (placeId === 'ghostlands' && edition === 'retail') return table['burning-crusade'];
  return table[edition] || null;
}

function preCataclysmRetailVariant(classicVariant, expansion) {
  if (!classicVariant) return null;
  const eraLabel = expansion === 'burning-crusade' ? 'The Burning Crusade' : 'Wrath of the Lich King';
  const adapt = text => {
    if (!text) return text;
    if (/^Explore Classic\b/.test(text)) return text.replace(/^Explore Classic\b/, `Explore pre-Cataclysm ${eraLabel}`);
    if (/\bClassic\b/.test(text)) return text.replace(/\bClassic\b/, eraLabel);
    return `${text.replace(/\.$/, '')} in ${eraLabel}.`;
  };
  return {
    ...classicVariant,
    metaDescription: adapt(classicVariant.metaDescription),
    lead: adapt(classicVariant.lead),
  };
}

// ---------------------------------------------------------------------------
// 5. Relocated & revamped dungeon/raid era variants
// ---------------------------------------------------------------------------
const PRE_CATA = new Set(['classic', 'burning-crusade', 'wrath']);
const PRE_MISTS = new Set(['classic', 'burning-crusade', 'wrath', 'cataclysm']);
const PRE_WOD = new Set(['classic', 'burning-crusade', 'wrath', 'cataclysm', 'mists']);

const instanceEraVariants = {
  'naxxramas-classic': {
    metaDescription: 'Explore Classic Naxxramas hovering over the Eastern Plaguelands: the original 40-player Scourge necropolis of Kel’Thuzad, Sapphiron, and the Four Horsemen.',
    lead: 'In World of Warcraft Classic, Naxxramas hovers darkly above Plaguewood in the Eastern Plaguelands as Kel’Thuzad’s original 40-player floating necropolis.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Before the Lich King recalled the ziggurat north to Dragonblight in Wrath of the Lich King, Naxxramas served as Classic’s ultimate 40-champion raid. Attuned through the Argent Dawn at Light’s Hope Chapel, it was renowned for the original Four Horsemen led by Highlord Alexandros Mograine, the Corrupted Ashbringer, and Atiesh, Greatstaff of the Guardian.',
      ],
    }],
    keywords: ['Classic Naxxramas', 'Eastern Plaguelands', 'Kel’Thuzad', '40-man raid', 'Corrupted Ashbringer'],
  },
  naxxramas: {
    metaDescription: 'Explore Naxxramas above Dragonblight in Wrath of the Lich King: Kel’Thuzad’s relocated 10/25-player necropolis with Baron Rivendare leading the Four Horsemen.',
    lead: 'Relocated from the Eastern Plaguelands to hover above Wintergarde Keep in Dragonblight, Wrath-era Naxxramas opens the Northrend raid campaign against the reborn Kel’Thuzad.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Rebuilt for 10- and 25-player raid teams without the original Argent Dawn attunement, Wrath’s Naxxramas reflects the passage of time: Baron Rivendare replaces the redeemed Alexandros Mograine among the Four Horsemen, while the necropolis anchors the Lich King’s offensive over Dragonblight.',
      ],
    }],
    keywords: ['Wrath Naxxramas', 'Dragonblight', 'Kel’Thuzad', 'Baron Rivendare', 'Northrend raid'],
  },
  'zulgurub-classic': {
    metaDescription: 'Explore Classic Zul’Gurub in Stranglethorn Vale: the original 20-player Gurubashi raid against five corrupted loa high priests and Hakkar the Soulflayer.',
    lead: 'In World of Warcraft Classic, Zul’Gurub stands as a 20-player jungle raid where Atal’ai zealots summon Hakkar the Soulflayer atop the ruined Gurubashi capital.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Backed by Zandalari observers on Yojamba Isle, Classic raiders faced High Priestess Jeklik, Venoxis, Mar’li, Thekal, and Arlokk alongside Bloodlord Mandokir and Jin’do the Hexxer before confronting Hakkar himself, years before Cataclysm converted the temple into a 5-player Heroic dungeon.',
      ],
    }],
    keywords: ['Classic Zul’Gurub', 'Hakkar the Soulflayer', '20-man raid', 'Stranglethorn Vale', 'Yojamba Isle'],
  },
  zulgurub: {
    metaDescription: 'Explore revamped Cataclysm Zul’Gurub: the 5-player Heroic dungeon where Jin’do the Godbreaker chains Hakkar’s spirit during the Rise of the Zandalari.',
    lead: 'Revamped in Cataclysm’s Rise of the Zandalari, Zul’Gurub reopens as a 5-player Heroic dungeon where Jin’do the Godbreaker attempts to steal Hakkar’s power in the Spirit Realm.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Replacing Classic’s retired 20-player raid, the Cataclysm incarnation introduces High Priestess Kilnara, Zanzil, the Cache of Madness, a reborn High Priest Venoxis and Bloodlord Mandokir, and a climactic Spirit Realm showdown atop the Altar of Blood.',
      ],
    }],
    keywords: ['Cataclysm Zul’Gurub', 'Jin’do the Godbreaker', 'Rise of the Zandalari', 'Heroic dungeon'],
  },
  'zulaman-tbc': {
    metaDescription: 'Explore Burning Crusade Zul’Aman in the Ghostlands: the original 10-player Amani raid featuring Zul’jin, Hex Lord Malacrass, and the timed Amani War Bear run.',
    lead: 'In The Burning Crusade, Zul’Aman opens as a 10-player Amani fortress raid driven by Warlord Zul’jin’s vengeance against Silvermoon and the Horde.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Challenging ten champions to rescue four captives before execution to earn the prized Amani War Bear, the Burning Crusade raid culminates against Hex Lord Malacrass and Warlord Zul’jin shifting through all four stolen Amani loa forms.',
      ],
    }],
    keywords: ['TBC Zul’Aman', 'Zul’jin', 'Amani War Bear', '10-man raid', 'Ghostlands'],
  },
  'zulaman-dungeon': {
    metaDescription: 'Explore Cataclysm Zul’Aman: the revamped 5-player Heroic dungeon where Warlord Daakara rallies the Amani under Zandalari banners for the Amani Battle Bear.',
    lead: 'Reopened in Cataclysm as a 5-player Heroic dungeon, Zul’Aman sees Warlord Daakara and Hex Lord Malacrass rally the Amani beneath Prophet Zul’s Zandalari coalition.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Guided by Vol’jin and Halduron Brightwing years after Zul’jin’s fall, five-player parties again race a timed execution gauntlet across Akil’zon, Nalorakk, Jan’alai, and Halazzi (rewarding the Amani Battle Bear) before facing Malacrass and Warlord Daakara.',
      ],
    }],
    keywords: ['Cataclysm Zul’Aman', 'Daakara', 'Amani Battle Bear', 'Rise of the Zandalari'],
  },
  'onyxias-lair-classic': {
    metaDescription: 'Explore Classic Onyxia’s Lair in Dustwallow Marsh: the original 40-player black dragon raid unlocked via the Drakefire Amulet and Lady Prestor’s unmasking.',
    lead: 'In World of Warcraft Classic, Onyxia’s Lair in Dustwallow Marsh’s Wyrmbog serves as a 40-player dragon-slaying pinnacle reached only with the Drakefire Amulet.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Culminating Marshal Windsor’s exposure of Lady Katrana Prestor in Stormwind Keep and Rexxar’s Horde questline, Classic’s Onyxia yielded the coveted Onyxia Scale Cloak needed to survive Nefarian’s shadow-flame inside Blackwing Lair.',
      ],
    }],
    keywords: ['Classic Onyxia', 'Drakefire Amulet', '40-man raid', 'Dustwallow Marsh', 'Lady Katrana Prestor'],
  },
  'onyxias-lair': {
    metaDescription: 'Explore Onyxia’s Lair in Wrath of the Lich King: the 5th Anniversary 10/25-player revival of the Broodmother’s Wyrmbog cavern with the Onyxian Drake.',
    lead: 'Retuned during Wrath of the Lich King for Warcraft’s fifth anniversary, Onyxia’s Lair welcomes 10- and 25-player raid teams back into the Wyrmbog without attunement.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Preserving Onyxia’s iconic three-phase battle, including Deep Breath aerial lanes and whelp rookeries, the Wrath-era revival scaled her fury to level 80 and introduced the celebrated Onyxian Drake mount before Nefarian reanimated her corpse in Blackwing Descent.',
      ],
    }],
    keywords: ['Wrath Onyxia', 'Onyxian Drake', '10/25-man raid', 'Wyrmbog'],
  },
  karazhan: {
    metaDescription: 'Explore Burning Crusade Karazhan in Deadwind Pass: Medivh’s original 10-player haunted spire from Attumen and the Opera Hall to Prince Malchezaar.',
    lead: 'In The Burning Crusade, Karazhan opens as a 10-player Gothic raid ascending Medivh’s ley-warped tower from the haunted stables to Prince Malchezaar’s Netherspace.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Unlocked with the Violet Eye’s Master’s Key, the original raid guided ten heroes through Moroes’s banquet, the Opera Hall, Shade of Aran, Netherspite, the First War Chess Event, Nightbane, and Malchezaar, a decade before Legion’s Return to Karazhan mega-dungeon.',
      ],
    }],
    keywords: ['TBC Karazhan', 'Medivh', 'Prince Malchezaar', 'Master’s Key', 'Deadwind Pass'],
  },
  'return-to-karazhan': {
    metaDescription: 'Explore Return to Karazhan in WoW: Legion: the 14-floor mega-dungeon through Medivh’s inverted ley-line tower to stop Viz’aduum the Watcher.',
    lead: 'Reimagined in Legion as a 14-floor five-player mega-dungeon, Return to Karazhan pairs fresh Lower halls with an inverted Upper spire soaring into the Twisting Nether.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'As the Burning Legion raids Medivh’s ley nexus, Archmage Khadgar sends champions through three brand-new Opera productions, a gravity-warped library, the Shade of Medivh, the Mana Devourer, and airborne Legion warships commanded by Viz’aduum the Watcher.',
      ],
    }],
    keywords: ['Return to Karazhan', 'Legion mega-dungeon', 'Shade of Medivh', 'Viz’aduum'],
  },
  uldaman: {
    metaDescription: 'Explore Classic Uldaman beneath the Badlands: the ancient titan-forged vault of Archaedas, Ironaya, and the Discs of Norgannon revealing dwarven origins.',
    lead: 'In Classic Azeroth, Uldaman is the Badlands’ buried titan vault where Archaedas guards the Discs of Norgannon and the true origin of dwarves and troggs.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Contested by Dark Iron diggers, troggs, and Explorers’ League archaeologists, Classic Uldaman unveiled the Curse of Flesh long before Dragonflight unsealed Keeper Tyr’s hidden wing in Uldaman: Legacy of Tyr.',
      ],
    }],
    keywords: ['Classic Uldaman', 'Archaedas', 'Discs of Norgannon', 'Badlands'],
  },
  'uldaman-legacy-of-tyr': {
    metaDescription: 'Explore Uldaman: Legacy of Tyr in Dragonflight: the newly unsealed Badlands titan annex guarded by Sentinel Talondras, Emberon, and Chrono-Lord Deios.',
    lead: 'Unsealed in Dragonflight beneath the Badlands, Uldaman: Legacy of Tyr opens Keeper Tyr’s secret memory-disc vault against the encroaching Infinite Dragonflight.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Reuniting players with Classic’s Lost Dwarves while racing Chrono-Lord Deios for Tyr’s memory disc, this Dragonflight dungeon directly connects Classic Khaz Modan lore to the restoration of the Dragon Aspects.',
      ],
    }],
    keywords: ['Uldaman: Legacy of Tyr', 'Keeper Tyr', 'Chrono-Lord Deios', 'Dragonflight dungeon'],
  },
  'deadmines-dungeon': {
    metaDescription: 'Explore Cataclysm Deadmines in Westfall: the revamped Heroic dungeon led by Vanessa VanCleef, Glubtok, Foe Reaper 5000, and Admiral Ripsnarl.',
    lead: 'Revamped in Cataclysm, the Deadmines beneath Westfall harbor Vanessa VanCleef’s reborn Defias Brotherhood aboard an upgraded Ironclad Cove juggernaut.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Five years after Edwin VanCleef’s fall in Classic, his daughter Vanessa replaces the original crew with Glubtok, Helix Gearbreaker, Foe Reaper 5000, Admiral Ripsnarl, “Captain” Cookie, and her own Heroic nightmare gauntlet.',
      ],
    }],
    keywords: ['Cataclysm Deadmines', 'Vanessa VanCleef', 'Defias Brotherhood', 'Westfall'],
  },
  'shadowfang-keep-dungeon': {
    metaDescription: 'Explore Cataclysm Shadowfang Keep in Silverpine Forest: Lord Vincent Godfrey’s undead Gilnean coup replacing Archmage Arugal’s Classic worgen fortress.',
    lead: 'Revamped in Cataclysm, Shadowfang Keep becomes the cliffside stronghold of traitor Lord Vincent Godfrey and his renegade undead Gilnean nobles.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Following Godfrey’s betrayal and assassination of Sylvanas Windrunner in Silverpine Forest, this Heroic overhaul replaces Archmage Arugal’s Classic worgen pack with Baron Ashbury, Lord Walden, and Godfrey alongside spectral holdovers Silverlaine and Springvale.',
      ],
    }],
    keywords: ['Cataclysm Shadowfang Keep', 'Lord Godfrey', 'Silverpine Forest', 'Gilneas'],
  },
  'scarlet-halls-dungeon': {
    metaDescription: 'Explore Scarlet Halls in Mists of Pandaria: the revamped Tirisfal dungeon merging Classic’s Library and Armory under Armsmaster Harlan and Flameweaver Koegler.',
    lead: 'Revamped in Mists of Pandaria, Scarlet Halls merges the Classic Monastery’s Library and Armory wings into a frantic scorched-earth defense.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Replacing Houndmaster Loksey, Herod, and Arcanist Doan from Classic, Mists-era champions face Houndmaster Braun, Armsmaster Harlan, and Flameweaver Koegler torching the Crusade’s archives as the order collapses.',
      ],
    }],
    keywords: ['Scarlet Halls', 'Mists of Pandaria revamp', 'Scarlet Crusade', 'Tirisfal Glades'],
  },
  'scarlet-monastery-dungeon': {
    metaDescription: 'Explore Scarlet Monastery in Mists of Pandaria: the revamped Tirisfal cathedral combining Graveyard and Cathedral against Thalnos, Korloff, and Whitemane.',
    lead: 'Revamped in Mists of Pandaria, Scarlet Monastery unites Classic’s Graveyard and Cathedral wings for High Inquisitor Whitemane’s final stand.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Guided by Lilian Voss to wield the Blades of the Anointed, heroes confront Thalnos the Soulrender, Brother Korloff, Commander Durand, and Sally Whitemane in a tighter, lore-driven finale to Tirisfal’s Scarlet Crusade.',
      ],
    }],
    keywords: ['Scarlet Monastery', 'High Inquisitor Whitemane', 'Lilian Voss', 'Tirisfal Glades'],
  },
  'scholomance-dungeon': {
    metaDescription: 'Explore revamped Scholomance in Mists of Pandaria: Darkmaster Gandling’s streamlined Caer Darrow necromancy academy featuring Jandice Barov and Lilian Voss.',
    lead: 'Streamlined in Mists of Pandaria beneath Caer Darrow, Scholomance charts Darkmaster Gandling’s rebuilt academy of necromancy and Lilian Voss’s ordeal.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Condensing Classic’s sprawling Barov crypts into five sharp encounters (Instructor Chillheart, Jandice Barov, Rattlegore, a mind-controlled Lilian Voss, and Darkmaster Gandling), the revamp brings Scholomance into the post-Lich King era.',
      ],
    }],
    keywords: ['Mists Scholomance', 'Darkmaster Gandling', 'Lilian Voss', 'Caer Darrow'],
  },
  'the-violet-hold': {
    metaDescription: 'Explore Wrath of the Lich King’s Violet Hold in Dalaran: defending the Kirin Tor’s arcane prison from Malygos’s blue dragonflight and Cyanigosa.',
    lead: 'In Wrath of the Lich King, Dalaran’s Violet Hold comes under siege by Malygos’s blue dragonflight seeking to unleash its prisoners during the Nexus War.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Years before the Burning Legion’s second prison break in Legion’s Assault on Violet Hold, champions defended Warden Alturas across eighteen portal waves culminating in the blue dragon commander Cyanigosa.',
      ],
    }],
    keywords: ['Wrath Violet Hold', 'Cyanigosa', 'Dalaran', 'Nexus War'],
  },
  'assault-on-violet-hold': {
    metaDescription: 'Explore Assault on Violet Hold in WoW: Legion: defending relocated Dalaran’s prison from Fel Lord Betrug, Sael’orn, and a brand-new roster of inmates.',
    lead: 'Above the Broken Isles in Legion, the Burning Legion triggers a second catastrophic jailbreak inside Dalaran’s Violet Hold.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Reimagining Wrath’s prison defense for the Legion era, Lieutenant Sinclari rallies heroes against fresh inmates including Blood-Princess Thal’ena, Millificent Manastorm, and final commanders Fel Lord Betrug or Sael’orn.',
      ],
    }],
    keywords: ['Assault on Violet Hold', 'Legion Dalaran', 'Fel Lord Betrug', 'Sael’orn'],
  },
  'magisters-terrace': {
    metaDescription: 'Explore Burning Crusade Magisters’ Terrace on the Isle of Quel’Danas: Kael’thas Sunstrider’s fel-scarred return ahead of Sunwell Plateau.',
    lead: 'In The Burning Crusade, Magisters’ Terrace on Quel’Danas serves as Prince Kael’thas Sunstrider’s final desperate staging fortress before Sunwell Plateau.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Long before Midnight expanded the Terrace to six floors around the Cynosure of Twilight, the Shattered Sun Offensive stormed these two-tier halls to defeat Selin Fireheart, Vexallus, Priestess Delrissa, and Kael’thas himself.',
      ],
    }],
    keywords: ['TBC Magisters’ Terrace', 'Kael’thas Sunstrider', 'Isle of Quel’Danas', 'Shattered Sun'],
  },
  'magisters-terrace-dungeon': {
    metaDescription: 'Explore revamped Magisters’ Terrace in WoW: Midnight: six gleaming floors on Quel’Danas guarding the Cynosure of Twilight against Degentrius and the Void.',
    lead: 'Expanded across six floors in World of Warcraft: Midnight, Magisters’ Terrace guards the Cynosure of Twilight, the key into Xal’atath’s Voidstorm.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Reimagined generations after Kael’thas’s fall in The Burning Crusade, the Terrace pits champions against Arcanotron Custos, Seranel Sunlash, Gemellus, and the Void entity Degentrius following Magister Umbric’s return.',
      ],
    }],
    keywords: ['Midnight Magisters’ Terrace', 'Cynosure of Twilight', 'Degentrius', 'Isle of Quel’Danas'],
  },
  'blackrock-depths-raid': {
    metaDescription: 'Explore the Blackrock Depths Anniversary Raid beneath Blackrock Mountain: eight iconic Shadowforge City bosses scaled for full raid warbands.',
    lead: 'Reimagined as a full raid wing for Warcraft’s 20th Anniversary, Blackrock Depths scales Shadowforge City’s eight grandest encounters for raiding warbands.',
    sections: [{
      heading: 'In This Era',
      paragraphs: [
        'Honoring Classic’s sprawling 5-player Dark Iron metropolis, the anniversary raid distills the march from Lord Roccor, Bael’Gar, and Lord Incendius through The Seven and General Angerforge to Emperor Dagran Thaurissan.',
      ],
    }],
    keywords: ['Blackrock Depths Raid', 'Shadowforge City', 'Dagran Thaurissan', '20th Anniversary'],
  },
};

const dualEraInstances = {
  deadmines: {
    cutoff: PRE_CATA,
    classic: {
      metaDescription: 'Explore Classic Deadmines beneath Westfall’s Moonbrook: Edwin VanCleef’s original Defias Brotherhood stronghold and Ironclad Cove juggernaut.',
      lead: 'In Classic Azeroth, the Deadmines shelter Edwin VanCleef and his original Defias Brotherhood constructing a juggernaut to bombard Stormwind Harbor.',
      sections: [{ heading: 'In This Era', paragraphs: ['Classic parties fought past Rhahk’Zor, Sneed, Gilnid, Mr. Smite, Captain Greenskin, and Cookie to confront Edwin VanCleef, five years before Cataclysm handed the caverns to his daughter Vanessa.'] }],
      keywords: ['Classic Deadmines', 'Edwin VanCleef', 'Mr. Smite', 'Westfall'],
    },
    revamped: instanceEraVariants['deadmines-dungeon'],
  },
  'shadowfang-keep': {
    cutoff: PRE_CATA,
    classic: {
      metaDescription: 'Explore Classic Shadowfang Keep in Silverpine Forest: Archmage Arugal’s worgen-cursed cliffside castle before Cataclysm’s Lord Godfrey overhaul.',
      lead: 'In Classic Azeroth, Shadowfang Keep looms over Pyrewood Village as the howling fortress of the mad Archmage Arugal and his summoned worgen.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Cataclysm’s Gilnean coup brought Lord Godfrey to the keep, Classic heroes fought Rethilgore, Razorclaw the Butcher, Baron Silverlaine, Commander Springvale, Wolf Master Nandos, and Arugal himself.'] }],
      keywords: ['Classic Shadowfang Keep', 'Archmage Arugal', 'Worgen', 'Silverpine Forest'],
    },
    revamped: instanceEraVariants['shadowfang-keep-dungeon'],
  },
  'scarlet-halls': {
    cutoff: PRE_MISTS,
    classic: {
      metaDescription: 'Explore Classic Scarlet Monastery Library & Armory in Tirisfal Glades: Houndmaster Loksey, Arcanist Doan, and Herod before Mists’ Scarlet Halls revamp.',
      lead: 'In Classic Azeroth, these cloisters form the separate Library and Armory wings of the Scarlet Monastery, guarded by Houndmaster Loksey, Arcanist Doan, and Herod.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Mists of Pandaria merged both wings into Scarlet Halls under Armsmaster Harlan and Flameweaver Koegler, Classic adventurers prized Herod’s Ravager and Doan’s key to the Cathedral.'] }],
      keywords: ['Classic Scarlet Monastery', 'Herod', 'Arcanist Doan', 'Tirisfal Glades'],
    },
    revamped: instanceEraVariants['scarlet-halls-dungeon'],
  },
  'scarlet-monastery': {
    cutoff: PRE_MISTS,
    classic: {
      metaDescription: 'Explore Classic Scarlet Monastery Graveyard & Cathedral in Tirisfal Glades: Bloodmage Thalnos, Scarlet Commander Mograine, and High Inquisitor Whitemane.',
      lead: 'In Classic Azeroth, the Graveyard and Cathedral wings stand separately inside the Scarlet Monastery, culminating in Renault Mograine and High Inquisitor Whitemane.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Mists of Pandaria combined both wings with Lilian Voss’s storyline, Classic heroes unlocked the Cathedral with the Scarlet Key to witness Whitemane’s iconic resurrection of Commander Mograine.'] }],
      keywords: ['Classic Scarlet Cathedral', 'Renault Mograine', 'Whitemane', 'Tirisfal Glades'],
    },
    revamped: instanceEraVariants['scarlet-monastery-dungeon'],
  },
  scholomance: {
    cutoff: PRE_MISTS,
    classic: {
      metaDescription: 'Explore Classic Scholomance beneath Caer Darrow: the sprawling Cult of the Damned necromancy labyrinth of Ras Frostwhisper and Darkmaster Gandling.',
      lead: 'In Classic Azeroth, Scholomance unfolds as a vast multi-wing Cult of the Damned necromancy stronghold locked behind the Skeleton Key beneath Caer Darrow.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Mists of Pandaria streamlined the academy around Lilian Voss, Classic parties braved Kirtonos the Herald, Jandice Barov, Rattlegore, Ras Frostwhisper, and six wing masters to reach Darkmaster Gandling.'] }],
      keywords: ['Classic Scholomance', 'Ras Frostwhisper', 'Darkmaster Gandling', 'Caer Darrow'],
    },
    revamped: instanceEraVariants['scholomance-dungeon'],
  },
  'blackfathom-deeps': {
    cutoff: PRE_WOD,
    classic: {
      metaDescription: 'Explore Classic Blackfathom Deeps on Ashenvale’s Zoram Strand: the drowned Elune temple of Lady Sarevess, Twilight Lord Kelris, and Aku’mai.',
      lead: 'In Classic Azeroth, Blackfathom Deeps shelters naga under Lady Sarevess and Twilight’s Hammer zealots under Twilight Lord Kelris tending the hydra Aku’mai.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Warlords of Draenor overhauled its bosses with Domina and Twilight Lord Bathiel, Classic parties lit four braziers beside Kelris to unseal Aku’mai’s flooded sanctum.'] }],
      keywords: ['Classic Blackfathom Deeps', 'Twilight Lord Kelris', 'Aku’mai', 'Ashenvale'],
    },
    revamped: {
      metaDescription: 'Explore revamped Blackfathom Deeps in Ashenvale: the Warlords-era overhaul featuring Domina, Subjugator Kor’ul, Twilight Lord Bathiel, and Aku’mai.',
      lead: 'Overhauled in Warlords of Draenor, Blackfathom Deeps pits champions against fresh naga and Twilight’s Hammer wardens guarding Aku’mai beneath Ashenvale’s coast.',
      sections: [{ heading: 'In This Era', paragraphs: ['Replacing Classic bosses such as Lady Sarevess and Kelris, the modern layout introduces Domina, Subjugator Kor’ul, Thruk, Executioner Gore, and Twilight Lord Bathiel ahead of Aku’mai.'] }],
      keywords: ['Revamped Blackfathom Deeps', 'Twilight Lord Bathiel', 'Aku’mai', 'Ashenvale'],
    },
  },
  'the-temple-of-atalhakkar': {
    cutoff: PRE_CATA,
    classic: {
      metaDescription: 'Explore Classic Sunken Temple in Swamp of Sorrows: the sprawling multi-level Atal’ai labyrinth of six troll prophets, Avatar of Hakkar, and Shade of Eranikus.',
      lead: 'In Classic Azeroth, the Sunken Temple stretches across multiple flooded tiers guarded by six Atal’ai mini-bosses, Jammal’an the Prophet, and the Shade of Eranikus.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Cataclysm sealed off the upper balconies and lower statue puzzle to condense the dungeon onto one central chamber, Classic adventurers navigated all three drowned levels to break the barrier shielding Eranikus.'] }],
      keywords: ['Classic Sunken Temple', 'Atal’Hakkar', 'Shade of Eranikus', 'Swamp of Sorrows'],
    },
    revamped: {
      metaDescription: 'Explore streamlined Sunken Temple in Cataclysm and Retail: a single-tier Swamp of Sorrows assault against Avatar of Hakkar, Jammal’an, and Shade of Eranikus.',
      lead: 'Streamlined in Cataclysm, the Temple of Atal’Hakkar focuses directly on its central drowned sanctuary, pitting heroes against Hakkar’s Avatar, Jammal’an, and Eranikus.',
      sections: [{ heading: 'In This Era', paragraphs: ['Closing off Classic’s maze-like upper and lower rings, the Cataclysm revision keeps the spotlight squarely on the Atal’ai blood rituals and Nightmare-twisted green dragons.'] }],
      keywords: ['Cataclysm Sunken Temple', 'Jammal’an the Prophet', 'Avatar of Hakkar'],
    },
  },
  'upper-blackrock-spire': {
    cutoff: PRE_WOD,
    classic: {
      metaDescription: 'Explore Classic Upper Blackrock Spire: the original 10-player Dark Horde fortress of Rend Blackhand, The Beast, and General Drakkisath inside Blackrock Mountain.',
      lead: 'In Classic Azeroth, Upper Blackrock Spire is Rend Blackhand’s 10-player Dark Horde citadel guarding the Seal of Ascension and Blackwing Lair’s Orb of Command.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Warlords of Draenor brought Warlord Zaela’s Ironmarch into the spire, Classic groups battled Pyroguard Emberseer, the infamous Rookery whelps, Gyth, The Beast, and General Drakkisath.'] }],
      keywords: ['Classic UBRS', 'Rend Blackhand', 'General Drakkisath', 'Blackrock Mountain'],
    },
    revamped: {
      metaDescription: 'Explore revamped Upper Blackrock Spire in Warlords of Draenor: Warlord Zaela’s Ironmarch vanguard plotting to detonate Blackrock Mountain with an Iron Star.',
      lead: 'Revamped in Warlords of Draenor, Upper Blackrock Spire becomes the Ironmarch’s explosive beachhead inside Blackrock Mountain under Dragonmaw Warlord Zaela.',
      sections: [{ heading: 'In This Era', paragraphs: ['Replacing Classic’s Dark Horde garrison, the five-player overhaul pits heroes against Orebender Gor’ashan, Kyrak, Commander Tharbek, Ragewing the Untamed, and Warlord Zaela.'] }],
      keywords: ['WoD UBRS', 'Warlord Zaela', 'Ironmarch', 'Blackrock Mountain'],
    },
  },
  'ragefire-chasm': {
    cutoff: PRE_MISTS,
    classic: {
      metaDescription: 'Explore Classic Ragefire Chasm beneath Orgrimmar: purging the Shadow Council’s Searing Blade cult, Taragaman the Hungerer, and Bazzalan.',
      lead: 'In Classic Azeroth, Ragefire Chasm shelters the Shadow Council’s Searing Blade cult plotting beneath Orgrimmar’s Cleft of Shadow.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Garrosh Hellscream’s Dark Shaman seized the caverns in Mists of Pandaria, young Horde heroes cleared Oggleflint, Taragaman the Hungerer, Jergosh the Invoker, and Bazzalan.'] }],
      keywords: ['Classic Ragefire Chasm', 'Searing Blade', 'Taragaman', 'Orgrimmar'],
    },
    revamped: {
      metaDescription: 'Explore revamped Ragefire Chasm in Mists of Pandaria: Dark Shaman Koranthal binding Adarogg, Slagmaw, and Lava Guard Gordoth beneath Orgrimmar.',
      lead: 'Overhauled in Mists of Pandaria, Ragefire Chasm reveals Kor’kron Dark Shaman torturing fire elementals directly beneath Garrosh’s Orgrimmar.',
      sections: [{ heading: 'In This Era', paragraphs: ['Replacing Classic’s Shadow Council cultists, the revamp introduces Adarogg, Dark Shaman Koranthal, Slagmaw, and Lava Guard Gordoth, foreshadowing the Siege of Orgrimmar.'] }],
      keywords: ['Mists Ragefire Chasm', 'Dark Shaman Koranthal', 'Orgrimmar'],
    },
  },
  'the-stockade': {
    cutoff: PRE_CATA,
    classic: {
      metaDescription: 'Explore Classic Stormwind Stockade: quelling the original Defias Brotherhood prison riot led by Bazil Thredd, Dextren Ward, and Targorr the Dread.',
      lead: 'In Classic Azeroth, the Stormwind Stockade erupts in a bloody Defias Brotherhood prison riot led by Bazil Thredd and Dextren Ward.',
      sections: [{ heading: 'In This Era', paragraphs: ['Before Cataclysm cracked the prison masonry to loose elementals and Hogger, Classic adventurers aided Warden Thelwater against Defias inmates across all three cellblocks.'] }],
      keywords: ['Classic Stockade', 'Bazil Thredd', 'Defias Brotherhood', 'Stormwind'],
    },
    revamped: {
      metaDescription: 'Explore revamped Stormwind Stockade in Cataclysm: Hogger’s infamous jailbreak alongside Lord Overheat’s elementals and Randolph Moloch.',
      lead: 'Revamped after Deathwing’s Cataclysm cracked the prison walls, the Stockade hosts Hogger’s wild jailbreak alongside Lord Overheat and Randolph Moloch.',
      sections: [{ heading: 'In This Era', paragraphs: ['Replacing Classic’s Defias rioters, the modern Stockade divides its three wings between Elwynn’s legendary gnoll warlord Hogger, fiery elementals, and Randolph Moloch’s inmates.'] }],
      keywords: ['Cataclysm Stockade', 'Hogger', 'Randolph Moloch', 'Stormwind'],
    },
  },
};

function instanceEraFor(placeId, expansion, edition) {
  if (Object.hasOwn(dualEraInstances, placeId)) {
    const entry = dualEraInstances[placeId];
    const isClassicEra = edition === 'classic' || (expansion && entry.cutoff.has(expansion));
    return isClassicEra ? entry.classic : entry.revamped;
  }
  if (Object.hasOwn(instanceEraVariants, placeId)) {
    return instanceEraVariants[placeId];
  }
  return null;
}

export function eraLoreVariant(entry) {
  if (!entry) return null;
  const { placeId, edition, expansion, placeKind } = entry;
  if (!placeId) return null;

  if (placeId === 'azeroth') {
    return azerothByExpansion[expansion] || azerothByExpansion[edition] || null;
  }
  if (placeId === 'worlds') {
    return worldsByExpansion[expansion] || worldsByExpansion[edition] || null;
  }
  if (Object.hasOwn(expeditionIslands, placeId)) {
    return expeditionIslands[placeId];
  }
  const phased = phaseEraFor(placeId, expansion, edition);
  if (phased) return phased;
  const instEra = instanceEraFor(placeId, expansion, edition);
  if (instEra) return instEra;
  if (Object.hasOwn(zoneEraVariants, placeId)) {
    const table = zoneEraVariants[placeId];
    if (edition === 'retail' && (expansion === 'burning-crusade' || expansion === 'wrath') && table.classic) {
      return table[expansion] || preCataclysmRetailVariant(table.classic, expansion);
    }
    return table[placeKind] || table[expansion] || table[edition] || null;
  }
  return null;
}

function firstSentence(text) {
  const clean = cleanText(text);
  if (!clean) return '';
  const match = clean.match(/^.+?[.!?](?=\s|$)/);
  return match ? match[0] : clean;
}

/**
 * Guarantees a unique, substantive 110–155 char meta description for any atlas entry.
 */
export function buildMetaDescription(entry, { lead = '', note = '', history = '', dossier, context = '' } = {}) {
  const variant = eraLoreVariant(entry);
  if (variant?.metaDescription) {
    return trimMetaDescription(variant.metaDescription, 155);
  }
  if (!entry?.placeId && !entry?.launchEventId) {
    return trimMetaDescription(
      'Explore Azeroth, the Great Dark Beyond, and every era of World of Warcraft, from Classic to Midnight, in the interactive WoWCosmos lore atlas.',
      155,
    );
  }

  const baseLead = cleanText(lead || entry.loreSummary || entry.description);
  const title = cleanText(entry.title);
  const era = cleanText(entry.expansionName);
  const ctx = cleanText(context);

  const candidates = [
    firstSentence(note),
    firstSentence(history),
    firstSentence(dossier?.sections?.[0]?.paragraphs?.[0]),
    firstSentence(dossier?.sections?.[1]?.paragraphs?.[0]),
  ].filter(Boolean);

  let combined = baseLead;
  if (combined && !/[.!?…]$/.test(combined)) combined += '.';

  if (combined.length < 110) {
    for (const extra of candidates) {
      if (!extra) continue;
      const lowerCombined = combined.toLowerCase();
      if (lowerCombined.includes(extra.toLowerCase().slice(0, 32))) continue;
      const joined = combined ? `${combined} ${extra}` : extra;
      if (joined.length >= 110 && joined.length <= 155) {
        return joined;
      }
      if (joined.length > 155 && combined.length < 105) {
        const trimmed = trimMetaDescription(joined, 155);
        if (trimmed.length >= 110) return trimmed;
      }
      if (joined.length < 110) combined = joined;
    }
  }

  if (combined.length < 110) {
    const placeContext = ctx && ctx !== title ? `${ctx} in ${era}` : era;
    const suffix = combined
      ? `Explore ${title} (${placeContext}) with interactive maps and Warcraft lore.`
      : `Explore ${title} in ${placeContext} with interactive maps, landmarks, and World of Warcraft lore on WoWCosmos.`;
    const joined = combined ? `${combined} ${suffix}` : suffix;
    if (joined.length <= 155) return joined;
    const shortSuffix = `Explore ${title} in ${era} on WoWCosmos.`;
    const joinedShort = combined ? `${combined} ${shortSuffix}` : shortSuffix;
    if (joinedShort.length >= 110 && joinedShort.length <= 155) return joinedShort;
    return trimMetaDescription(joined, 155);
  }

  return trimMetaDescription(combined, 155);
}

/**
 * Generates tailored, era-aware SEO keywords for any atlas entry.
 */
export function buildLocationKeywords(entry, { context = '', landmarks = [] } = {}) {
  if (!entry?.placeId && !entry?.launchEventId) {
    return [
      'WoWCosmos',
      'World of Warcraft atlas',
      'Azeroth map',
      'Great Dark Beyond',
      'WoW Classic map',
      'WoW Midnight map',
      'Warcraft lore',
    ];
  }
  const variant = eraLoreVariant(entry);
  const eraName = entry.expansionName || 'World of Warcraft';
  const editionTag = entry.edition === 'classic'
    ? 'World of Warcraft Classic'
    : entry.edition === 'forever'
      ? 'World of Warcraft Forever'
      : `World of Warcraft ${eraName}`;

  const raw = [
    entry.title,
    entry.patch ? `Patch ${entry.patch}` : null,
    entry.patch ? `WoW Patch ${entry.patch}` : null,
    entry.patch ? `${eraName} Patch ${entry.patch}` : null,
    editionTag,
    context && context !== entry.title ? context : null,
    ...(variant?.keywords || []),
    ...landmarks.slice(0, 3).map(item => item?.name),
    entry.launchEventId ? `${entry.title} event` : `${entry.title} map`,
    `${entry.title} lore`,
    'WoW map',
    'WoW lore',
    'WoWCosmos',
  ];

  const seen = new Set();
  const result = [];
  for (const item of raw) {
    const clean = cleanText(item);
    if (!clean) continue;
    const norm = clean.toLowerCase();
    if (seen.has(norm)) continue;
    seen.add(norm);
    result.push(clean);
    if (result.length >= 12) break;
  }
  return result;
}
