// Talk-track-synchronized concept art & character portrait stage for Audio Tours.
// Renders in front of the map canvas and strictly behind all atlas UI controls.
import { escape } from './cartography.js';
import { getLocale, localizePath, tr } from './i18n.js';
import { audibleListing, bookPath } from './library-paths.js';
import { raidBossArtByTour } from './audio-tours-boss-cues.js';
import { audioTourTimings } from './audio-tours-timings.js';
import { instanceCatalog, resolveInstanceForPlace } from './instances.js';

export const tourPresentation = {
  // ── Character Sagas (AI-generated dynamic-pose transparent hero cutouts + bespoke accents & epilogues) ──
  'arthas-menethil': {
    cutout: '/src/audio-tours/cutouts/arthas-menethil.webp',
    cutoutAlt: 'Arthas Menethil, the Lich King, wielding Frostmourne',
    cutoutLayout: 'tall',
    accent: '#7ad7ff',
    glow: 'rgba(102, 204, 255, 0.55)',
    epilogue: 'No king rules forever, yet the frost-carved road from Tirisfal to Icecrown forever reshaped the fate of Azeroth.',
  },
  'bronzebeard-legacy': {
    cutout: '/src/audio-tours/cutouts/bronzebeard-legacy.webp',
    cutoutAlt: 'Magni, Muradin, and Brann Bronzebeard',
    cutoutLayout: 'wide',
    accent: '#f5b855',
    glow: 'rgba(245, 176, 65, 0.52)',
    epilogue: 'From the Great Forge of Ironforge to the living stone of Khaz Algar, the hammer of House Bronzebeard still rings true.',
  },
  'sylvanas-windrunner': {
    cutout: '/src/audio-tours/cutouts/sylvanas-windrunner.webp',
    cutoutAlt: 'Sylvanas Windrunner drawing her dark ranger bow',
    cutoutLayout: 'tall',
    accent: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.52)',
    epilogue: 'From Ranger-General of Eversong to lone pilgrim of the Maw, her reckoning walks one rescued soul at a time.',
  },
  'thrall-son-of-frostwolf': {
    cutout: '/src/audio-tours/cutouts/thrall-son-of-frostwolf.webp',
    cutoutAlt: 'Thrall wielding the lightning-charged Doomhammer',
    cutoutLayout: 'tall',
    accent: '#66c7ff',
    glow: 'rgba(102, 199, 255, 0.52)',
    epilogue: 'Born in Frostfire snows and tempered in chains, Go’el proved that true strength is measured by who you choose to protect.',
  },
  'anduin-wrynn': {
    cutout: '/src/audio-tours/cutouts/anduin-wrynn.webp',
    cutoutAlt: 'Anduin Wrynn holding the radiant greatsword Shalamayne',
    cutoutLayout: 'tall',
    accent: '#ffd873',
    glow: 'rgba(255, 216, 115, 0.55)',
    epilogue: 'Even after Domination shattered his faith, the golden Light answered once more beneath the shifting star of Hallowfall.',
  },
  'illidan-stormrage': {
    cutout: '/src/audio-tours/cutouts/illidan-stormrage.webp',
    cutoutAlt: 'Illidan Stormrage unfurling his demon wings with the Twin Blades of Azzinoth',
    cutoutLayout: 'wide',
    accent: '#4ade80',
    glow: 'rgba(74, 222, 128, 0.54)',
    epilogue: 'Ten thousand years of exile, sacrifice, and fel fire led to one final watch: eternal jailer of the Dark Titan.',
  },

  // ── World Chronicles ──
  'fall-of-lordaeron': {
    accent: '#7cc6a6',
    glow: 'rgba(124, 198, 166, 0.45)',
    epilogue: 'Where bells once rang across humanity’s proudest northern realm, the Plaguelands stand as an enduring monument to the Third War.',
  },
  'ancient-kalimdor': {
    accent: '#68b8ff',
    glow: 'rgba(104, 184, 255, 0.45)',
    epilogue: 'Though the Great Sundering split one supercontinent across an endless ocean, the echoes of Ancient Kalimdor still pulse beneath the Maelstrom.',
  },
  'stormwind-first-war': {
    accent: '#f0c36d',
    glow: 'rgba(240, 195, 109, 0.45)',
    epilogue: 'Rebuilt from ash and memory, Stormwind’s white keeps still stand sentinel over the realm where the First War began.',
  },
  'shattered-outland': {
    accent: '#5ee87a',
    glow: 'rgba(94, 232, 122, 0.45)',
    epilogue: 'Adrift in the Twisting Nether, the broken shards of Draenor endure as a haunting testament to hubris and survival.',
  },
  'northrend-frozen-roof': {
    accent: '#7ad7ff',
    glow: 'rgba(122, 215, 255, 0.45)',
    epilogue: 'Across dragon graveyards, titan citadels, and windswept glaciers, the frozen roof of Azeroth remembers every empire that claimed its snows.',
  },
  'pandaria-mists': {
    accent: '#5eead4',
    glow: 'rgba(94, 234, 212, 0.45)',
    epilogue: 'When the mists parted, Pandaria taught a war-scarred world to ask not just how to fight, but what is worth fighting for.',
  },
  'broken-isles-legion': {
    accent: '#65f06e',
    glow: 'rgba(101, 240, 110, 0.45)',
    epilogue: 'From Suramar’s starlit domes to the fel-scarred Broken Shore, the ancient isles became the anvil where the Burning Legion broke.',
  },
  'great-sea-empires': {
    accent: '#f5b855',
    glow: 'rgba(245, 184, 85, 0.45)',
    epilogue: 'Tidesages of Kul Tiras and golden fleets of Zandalar proved that the true spine of Azeroth runs across its storm-tossed seas.',
  },
  'dragon-isles-awakening': {
    accent: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.45)',
    epilogue: 'Beneath the renewed boughs of Amirdrassil, the Dragonflights reclaimed their ancestral home and ushered in a new age of mortals and dragons.',
  },
  'khaz-algar-worldsoul': {
    accent: '#f5c469',
    glow: 'rgba(245, 196, 105, 0.45)',
    epilogue: 'Deep beneath the Isle of Dorn, the Radiant Song still calls, drawing Azeroth’s champions toward the heart of the Worldsoul Saga.',
  },
  'realms-of-death-and-elements': {
    accent: '#a5b4fc',
    glow: 'rgba(165, 180, 252, 0.45)',
    epilogue: 'From the elemental fury of the Firelands to the veiled skies of Oribos, Azeroth is only one shore in a vast cosmic design.',
  },
  'great-dark-beyond': {
    accent: '#93c5fd',
    glow: 'rgba(147, 197, 253, 0.45)',
    epilogue: 'Beyond every portal and starship horizon, countless worlds still drift across the Great Dark Beyond waiting to be charted.',
  },

  // ── Expansion Stories ──
  'expansion-classic': {
    accent: '#efc98e',
    glow: 'rgba(239, 201, 142, 0.48)',
    epilogue: 'From Elwynn’s sunlit roads to the Scarab Gong and Naxxramas, Classic forged the living world where millions first called Azeroth home.',
  },
  'expansion-burning-crusade': {
    accent: '#5ee87a',
    glow: 'rgba(94, 232, 122, 0.48)',
    epilogue: 'Stepping beyond the Dark Portal, Azeroth’s heroes carried the war to the stars and rekindled the Sunwell’s light.',
  },
  'expansion-wrath': {
    accent: '#7ad7ff',
    glow: 'rgba(122, 215, 255, 0.48)',
    epilogue: 'At the pinnacle of Icecrown Citadel, Frostmourne shattered at last, leaving a lone sentinel upon the Frozen Throne.',
  },
  'expansion-cataclysm': {
    accent: '#ff7b47',
    glow: 'rgba(255, 123, 71, 0.48)',
    epilogue: 'From Deathwing’s fiery wake rose a remade Azeroth, heralding the Age of Mortals as the Aspects laid down their ancient charge.',
  },
  'expansion-mists': {
    accent: '#5eead4',
    glow: 'rgba(94, 234, 212, 0.48)',
    epilogue: 'Beyond the parted mists, Pandaria held a mirror to Alliance and Horde alike, culminating beneath the walls of Orgrimmar.',
  },
  'expansion-warlords': {
    accent: '#ef6461',
    glow: 'rgba(239, 100, 97, 0.48)',
    epilogue: 'Across an untamed Draenor of iron and blood, heroes broke the Iron Horde only to watch Gul’dan escape toward Azeroth.',
  },
  'expansion-legion': {
    accent: '#65f06e',
    glow: 'rgba(101, 240, 110, 0.48)',
    epilogue: 'United in their Order Halls, Azeroth’s champions ended the Burning Crusade on Argus, yet Sargeras’s fallen blade left a wound no one could ignore.',
  },
  'expansion-battle-for-azeroth': {
    accent: '#f5b855',
    glow: 'rgba(245, 184, 85, 0.48)',
    epilogue: 'Through ash, storm-swept fleets, and the waking nightmare of Ny’alotha, the Fourth War ended the last Old God’s grip on Azeroth.',
  },
  'expansion-shadowlands': {
    accent: '#a5b4fc',
    glow: 'rgba(165, 180, 252, 0.48)',
    epilogue: 'Beyond the shattered sky above Icecrown, mortals faced the Jailer in Zereth Mortis and restored balance to the afterlife.',
  },
  'expansion-dragonflight': {
    accent: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.48)',
    epilogue: 'With the Primal Incarnates answered and Amirdrassil blooming in the mortal realm, the Dragonflights soared home renewed.',
  },
  'expansion-the-war-within': {
    accent: '#f5c469',
    glow: 'rgba(245, 196, 105, 0.48)',
    epilogue: 'From the shattered cliffs of Dornogal to the void-scarred echoes of K’aresh, the opening act of the Worldsoul Saga set the board for Midnight.',
  },
  'expansion-midnight': {
    accent: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.48)',
    epilogue: 'As elven banners reunite beneath the Sunwell against the encroaching Void, the dawn before The Last Titan begins.',
  },

  // ── Expanded Sagas & Cosmic Chronicles ──
  "jaina-proudmoore": {
    cutout: "/src/audio-tours/cutouts/jaina-proudmoore.webp",
    cutoutAlt: "Lord Admiral Jaina Proudmoore channeling arcane frost with her staff",
    cutoutLayout: "tall",
    accent: "#5ec8f8",
    glow: "rgba(94, 200, 248, 0.54)",
    epilogue: "Tempered by the ashes of Theramore and reconciled with the sea, Jaina Proudmoore sails on as Kul Tiras’s steadfast Lord Admiral.",
  },
  "medivh-last-guardian": {
    cutout: "/src/audio-tours/cutouts/medivh-last-guardian.webp",
    cutoutAlt: "Medivh, the Last Guardian, cloaked in raven feathers and holding Atiesh",
    cutoutLayout: "tall",
    accent: "#a78bfa",
    glow: "rgba(167, 139, 250, 0.54)",
    epilogue: "From the shadowed spires of Karazhan to the slopes of Mount Hyjal, the Last Guardian passed into legend so mortals could claim their own destiny.",
  },
  "queen-azshara": {
    cutout: "/src/audio-tours/cutouts/queen-azshara.webp",
    cutoutAlt: "Queen Azshara wielding tidal arcane lightning above the abyssal depths",
    cutoutLayout: "wide",
    accent: "#38e8d8",
    glow: "rgba(56, 232, 216, 0.54)",
    epilogue: "Neither the Sundering nor the Old God’s chains could humble the Light of Lights, whose ambition still drifts beyond the veil.",
  },
  "deathwing-earth-warder": {
    cutout: "/src/audio-tours/cutouts/deathwing-earth-warder.webp",
    cutoutAlt: "Deathwing the Destroyer roaring in molten elementium armor",
    cutoutLayout: "wide",
    accent: "#ff6b35",
    glow: "rgba(255, 107, 53, 0.56)",
    epilogue: "From noble Earth-Warder to fiery Worldbreaker, Neltharion’s fall shattered continents and closed the ancient Age of the Aspects.",
  },
  "kaelthas-sunstrider": {
    cutout: "/src/audio-tours/cutouts/kaelthas-sunstrider.webp",
    cutoutAlt: "Prince Kael’thas Sunstrider surrounded by verdant arcane spheres and phoenix flames",
    cutoutLayout: "tall",
    accent: "#f59e0b",
    glow: "rgba(245, 158, 11, 0.54)",
    epilogue: "In the twilight spires of Revendreth, the last prince of Silvermoon finally laid down his crown of pride to face the truth of his sins.",
  },
  "xalatath-harbinger": {
    cutout: "/src/audio-tours/cutouts/xalatath-harbinger.webp",
    cutoutAlt: "Xal’atath, Harbinger of the Void, cradling the shadowed Dark Heart",
    cutoutLayout: "tall",
    accent: "#c084fc",
    glow: "rgba(192, 132, 252, 0.56)",
    epilogue: "Unbound from obsidian steel and unbroken by the Siege of the Sunwell, the Harbinger of the Void still watches from the gathering dark.",
  },
  "sargeras-burning-crusade": {
    accent: "#4ade80",
    glow: "rgba(74, 222, 128, 0.52)",
    epilogue: "A single crimson star still burns at the edge of Azeroth’s sky, marking the eternal watch over the Dark Titan whose fear nearly reduced creation to ash.",
  },
  "titan-pantheon-facilities": {
    accent: "#f6d57a",
    glow: "rgba(246, 213, 122, 0.52)",
    epilogue: "From Ulduar’s frozen spires to the living stone of the Coreway, the Pantheon’s ancient engines still hum beneath a world awakening to its own destiny.",
  },
  "elemental-lords-planes": {
    accent: "#fb923c",
    glow: "rgba(251, 146, 60, 0.52)",
    epilogue: "Though Titan prisons and mortal blades tempered their oldest wars, fire, earth, air, and water still pulse as the untamed heartbeat of Azeroth.",
  },
  "cosmic-void": {
    accent: "#a855f7",
    glow: "rgba(168, 85, 247, 0.56)",
    epilogue: "Across shattered K’aresh, shifting Beledar, and the gathering tempest of Voidstorm, the Shadow’s thousand whispers now converge upon the Light of Azeroth.",
  },
  "old-gods-black-empire": {
    accent: "#e879f9",
    glow: "rgba(232, 121, 249, 0.54)",
    epilogue: "Their obsidian spires fell and their prisons broke, yet the scars of the Black Empire remain etched forever into Azeroth’s stone, flesh, and memory.",
  },
  "war-of-the-three-hammers": {
    accent: "#f59e0b",
    glow: "rgba(245, 158, 11, 0.52)",
    epilogue: "Forged through ash, exile, and centuries of stubborn pride, the three dwarven clans stand united once more beneath the glowing anvil of Ironforge.",
  },

  // ── Raid Lore Tours ──
  'raid-molten-core': {
    accent: '#ff6b2c',
    glow: 'rgba(255, 107, 44, 0.52)',
    epilogue: "Though Ragnaros was hurled back into the Elemental Plane, the molten heart of Blackrock Mountain still smolders beneath the dwarven halls.",
  },
  'raid-blackwing-lair': {
    accent: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.50)',
    epilogue: "With Nefarian’s head raised high over Stormwind and Orgrimmar, the black flight’s cruel laboratory fell silent at the spire’s crown.",
  },
  'raid-temple-of-ahnqiraj': {
    accent: '#d4a259',
    glow: 'rgba(212, 162, 89, 0.50)',
    epilogue: "Beneath the silent sandstone obelisks of Silithus, the shattered eye of C’Thun proved that older terrors still dream beneath Azeroth’s crust.",
  },
  'raid-karazhan': {
    accent: '#a78bfa',
    glow: 'rgba(167, 139, 250, 0.52)',
    epilogue: "From ghostly ballrooms to the fractured stars of Netherspace, Medivh’s ivory tower still hums atop Deadwind Pass’s tangled ley lines.",
  },
  'raid-black-temple': {
    accent: '#4ade80',
    glow: 'rgba(74, 222, 128, 0.52)',
    epilogue: "With Illidan fallen atop Karabor’s summit, Outland breathed free at last, though the Betrayer’s warning about the Legion would prove prophetic.",
  },
  'raid-sunwell-plateau': {
    accent: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.54)',
    epilogue: "Reborn through Anveena’s sacrifice and M’uru’s radiant heart, the Sunwell shone once more as a beacon of Light and arcane grace for Quel’Thalas.",
  },
  'raid-naxxramas': {
    accent: '#34d399',
    glow: 'rgba(52, 211, 153, 0.50)',
    epilogue: "Silencing Kel’Thuzad’s floating necropolis above Dragonblight broke the Scourge’s northern vanguard and cleared the road to Icecrown.",
  },
  'raid-ulduar': {
    accent: '#60a5fa',
    glow: 'rgba(96, 165, 250, 0.52)',
    epilogue: "By freeing the Keepers, silencing Yogg-Saron, and moving Algalon to mercy, mortals proved Azeroth worthy of its own unscripted fate.",
  },
  'raid-icecrown-citadel': {
    accent: '#7ad7ff',
    glow: 'rgba(122, 215, 255, 0.54)',
    epilogue: "When Frostmourne shattered atop the Frozen Throne, Arthas passed into quiet shadow while Bolvar bore the crown so the dead would stay bound.",
  },
  'raid-firelands': {
    accent: '#ff7b3a',
    glow: 'rgba(255, 123, 58, 0.54)',
    epilogue: "Slain at last inside Sulfuron Keep upon his own native plane, the ancient Firelord’s reign ended while Mount Hyjal’s boughs healed green again.",
  },
  'raid-dragon-soul': {
    accent: '#f97316',
    glow: 'rgba(249, 115, 22, 0.54)',
    epilogue: "As Deathwing dissolved into golden motes above the Maelstrom, the Dragon Aspects laid down their ancient charge to dawn the Age of Mortals.",
  },
  'raid-throne-of-thunder': {
    accent: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.52)',
    epilogue: "With the Thunder King cast down and Highkeeper Ra-den freed from despair, the storm clouds parted above Pandaria’s ancient sea.",
  },
  'raid-siege-of-orgrimmar': {
    accent: '#dc2626',
    glow: 'rgba(220, 38, 38, 0.52)',
    epilogue: "Inside the shattered Underhold, Garrosh’s True Horde crumbled as Alliance and Horde chose an uneasy peace over endless ruin.",
  },
  'raid-blackrock-foundry': {
    accent: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.52)',
    epilogue: "When Warlord Blackhand fell inside his roaring Crucible, the smoking iron engine of the Iron Horde broke apart across Gorgrond.",
  },
  'raid-hellfire-citadel': {
    accent: '#4ade80',
    glow: 'rgba(74, 222, 128, 0.54)',
    epilogue: "Archimonde fell before the Black Gate of Tanaan, yet his final act hurled Gul’dan across worlds straight toward Azeroth’s shores.",
  },
  'raid-the-nighthold': {
    accent: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.54)',
    epilogue: "With Elisande humbled and Gul’dan reduced to ash by a reborn Illidan, Suramar stepped out from ten thousand years of twilight into dawn.",
  },
  'raid-tomb-of-sargeras': {
    accent: '#22c55e',
    glow: 'rgba(34, 197, 94, 0.52)',
    epilogue: "Kil’jaeden perished above the clouds of Argus, yet Illidan tore the sky wide open to bring the final war straight to the Legion’s homeworld.",
  },
  'raid-antorus': {
    accent: '#86efac',
    glow: 'rgba(134, 239, 172, 0.52)',
    epilogue: "At the Seat of the Pantheon, the Burning Crusade ended forever, leaving Illidan as Sargeras’s eternal jailer and a giant blade buried in Silithus.",
  },
  'raid-the-eternal-palace': {
    accent: '#2dd4bf',
    glow: 'rgba(45, 212, 191, 0.54)',
    epilogue: "Queen Azshara fell atop Nazjatar’s sunken seal, yet her triumphant gambit snapped the final chains binding N’Zoth beneath the waves.",
  },
  'raid-nyalotha': {
    accent: '#e879f9',
    glow: 'rgba(232, 121, 249, 0.54)',
    epilogue: "Pierced by the radiant beam of the Forge of Origination, N’Zoth and his Waking City dissolved into light, ending the Black Empire’s dream.",
  },
  'raid-castle-nathria': {
    accent: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.54)',
    epilogue: "Sealed within his own sentient runeblade Remornia, Sire Denathrius yielded Revendreth’s gothic spires while his dreadlords plotted in the dark.",
  },
  'raid-sepulcher': {
    accent: '#fde047',
    glow: 'rgba(253, 224, 71, 0.50)',
    epilogue: "Freed from Kingsmourne’s chains, Anduin stood beside Azeroth’s heroes as Zovaal crumbled with a chilling warning about a divided cosmos.",
  },
  'raid-amirdrassil': {
    accent: '#34d399',
    glow: 'rgba(52, 211, 153, 0.54)',
    epilogue: "With Fyrakk defeated and Azeroth’s blessing bestowed upon the Aspects, Amirdrassil bloomed into the waking world as a sanctuary of renewal.",
  },
  'raid-nerub-ar-palace': {
    accent: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.54)',
    epilogue: "Abandoned by Xal’atath at the Crown of Shadows, Queen Ansurek fell as the Severed Threads reclaimed Azj-Kahet’s woven future.",
  },
  'raid-the-voidspire': {
    accent: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.56)',
    epilogue: "High atop the Crown of the Cosmos, heroes shattered the Voidspire’s dark focus, only to race home as Xal’atath’s shadow swept toward Quel’Danas.",
  },
  'raid-march-on-queldanas': {
    accent: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.56)',
    epilogue: "With L’ura’s eclipse broken and the reunited elven nations standing guard over a radiant Sunwell, Azeroth turned north toward the Last Titan.",
  },
  'raid-blackrock-depths': {
    accent: '#f97316',
    glow: 'rgba(249, 115, 22, 0.54)',
    epilogue: "From the smoking anvils of Shadowforge City to Moira’s grief beside the Imperial Seat, Blackrock Depths forged the path toward dwarven unity.",
  },
  'raid-zulgurub': {
    accent: '#22c55e',
    glow: 'rgba(34, 197, 94, 0.52)',
    epilogue: "With Hakkar’s corrupted heart claimed atop the mossy ziggurat, Stranglethorn’s ancient jungle fell quiet above the ruined Gurubashi capital.",
  },
  'raid-serpentshrine-cavern': {
    accent: '#14b8a6',
    glow: 'rgba(20, 184, 166, 0.52)',
    epilogue: "When Lady Vashj fell beside Coilfang’s broken pumps, Zangarmarsh’s stolen waters returned to Outland and another Vial of Eternity was won.",
  },
  'raid-the-eye': {
    accent: '#e879f9',
    glow: 'rgba(232, 121, 249, 0.54)',
    epilogue: "Above Netherstorm’s violet storms, the shattered crystal halls of Tempest Keep echoed with the tragedy of a prince who traded grace for power.",
  },
  'raid-battle-for-mount-hyjal': {
    accent: '#34d399',
    glow: 'rgba(52, 211, 153, 0.54)',
    epilogue: "In the blinding emerald burst of ancestral wisps beneath Nordrassil, mortals proved that even the Burning Legion could be broken on Azeroth.",
  },
  'raid-zulaman': {
    accent: '#eab308',
    glow: 'rgba(234, 179, 8, 0.52)',
    epilogue: "Though Warlord Zul’jin fell beneath the autumn pines of Zul’Aman, the fierce drums of the Amani never truly faded from the Ghostlands.",
  },
  'raid-trial-of-the-crusader': {
    accent: '#60a5fa',
    glow: 'rgba(96, 165, 250, 0.52)',
    epilogue: "Rising victorious from Anub’arak’s frozen pit beneath the Argent Coliseum, Tirion’s chosen vanguard stood forged for the march on Icecrown Citadel.",
  },
  'raid-blackwing-descent': {
    accent: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.52)',
    epilogue: "With Nefarian and reanimated Onyxia silenced at last beneath Blackrock’s crown, the black flight’s darkest laboratory crumbled into cooling ash.",
  },
  'raid-the-bastion-of-twilight': {
    accent: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.54)',
    epilogue: "Toppling Cho’gall and Sinestra inside the Bastion of Twilight broke the cult’s prophecy and carried the battle straight toward Deathwing himself.",
  },
  'raid-mogushan-vaults': {
    accent: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.54)',
    epilogue: "Silencing the celestial Engine of Nalak’sha atop Kun-Lai Summit ended the mogu’s terracotta dream and revealed the Titan secrets shaping Pandaria.",
  },
  'raid-highmaul': {
    accent: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.52)',
    epilogue: "With Imperator Mar’gok fallen atop Highmaul’s gleaming spire, the ancient Gorian Empire crumbled across Nagrand’s windswept cliffs.",
  },
  'raid-the-emerald-nightmare': {
    accent: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.54)',
    epilogue: "As Xavius vanished within the Rift of Aln, emerald light returned to the Dream, though a lone hidden shadow lingered quietly beneath the petals.",
  },
  'raid-battle-of-dazaralor': {
    accent: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.54)',
    epilogue: "Between King Rastakhan’s fall and Lady Jaina’s frozen retreat across the harbor, Dazar’alor’s siege scarred both factions forever.",
  },
  'raid-sanctum-of-domination': {
    accent: '#2dd4bf',
    glow: 'rgba(45, 212, 191, 0.52)',
    epilogue: "High atop Torghast’s iron summit, Zovaal slipped through the veil to Zereth Mortis while Sylvanas awoke to the full weight of her restored soul.",
  },
  'raid-vault-of-the-incarnates': {
    accent: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.54)',
    epilogue: "Though Raszageth fell amid Thaldraszus’s shattered lightning peaks, her final storm broke the Titan seals and freed the remaining Incarnates.",
  },
  'raid-manaforge-omega': {
    accent: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.56)',
    epilogue: "Atop the drifting shards of K’aresh, mortal champions shattered Dimensius before he could fully wake, buying Azeroth precious time against the Void.",
  },
  'raid-ruins-of-ahnqiraj': {
    accent: '#eab308',
    glow: 'rgba(234, 179, 8, 0.52)',
    epilogue: "With Ossirian fallen across the sun-bleached stones of Silithus, the outer Qiraji armies broke before the Might of Kalimdor.",
  },
  'raid-gruuls-lair': {
    accent: '#f97316',
    glow: 'rgba(249, 115, 22, 0.52)',
    epilogue: "When the Dragonkiller crashed into the stone of Blade’s Edge, the savage ogre clans lost the titan who had held the mountains in fear.",
  },
  'raid-magtheridons-lair': {
    accent: '#4ade80',
    glow: 'rgba(74, 222, 128, 0.52)',
    epilogue: "Silencing Magtheridon beneath Hellfire Citadel severed Illidan’s dark harvest of fel blood across the shattered plains of Outland.",
  },
  'raid-vault-of-archavon': {
    accent: '#60a5fa',
    glow: 'rgba(96, 165, 250, 0.52)',
    epilogue: "Beneath Wintergrasp’s contested battlements, the four elemental Titan watchers yielded their ancient reliquary to Northrend’s victors.",
  },
  'raid-the-obsidian-sanctum': {
    accent: '#f97316',
    glow: 'rgba(249, 115, 22, 0.54)',
    epilogue: "Though Sartharion and his twilight drakes fell beneath Wyrmrest Temple, their shadowy clutch foretold Deathwing’s approaching fire.",
  },
  'raid-the-eye-of-eternity': {
    accent: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.56)',
    epilogue: "Suspended amid the stars of the Nexus, Malygos’s tragic fall ended the Nexus War and left the blue dragonflight searching for a new dawn.",
  },
  'raid-onyxias-lair': {
    accent: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.54)',
    epilogue: "With the Broodmother slain inside Wyrmbog’s smoky caves, Stormwind’s long shadow of royal intrigue lifted at last.",
  },
  'raid-the-ruby-sanctum': {
    accent: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.54)',
    epilogue: "Defeating Halion saved the red flight’s future clutches, even as the Twilight Destroyer’s dying boast ushered in the Cataclysm.",
  },
  'raid-baradin-hold': {
    accent: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.52)',
    epilogue: "Deep inside Tol Barad’s storm-lashed dungeons, Argaloth, Occu’thar, and Alizabal were driven back into the dark behind iron wards.",
  },
  'raid-throne-of-the-four-winds': {
    accent: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.54)',
    epilogue: "High above Uldum’s desert horizon, Al’Akir’s fall broke the Windlord’s pact with Deathwing and calmed the skies of Skywall.",
  },
  'raid-heart-of-fear': {
    accent: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.54)',
    epilogue: "With Grand Empress Shek’zeer freed from madness inside her amber palace, the mantid swarm fell quiet across the Dread Wastes.",
  },
  'raid-terrace-of-endless-spring': {
    accent: '#2dd4bf',
    glow: 'rgba(45, 212, 191, 0.54)',
    epilogue: "Banishing the Sha of Fear restored clear sunlight to the Endless Spring, renewing the sacred waters that nourish Pandaria’s heart.",
  },
  'raid-trial-of-valor': {
    accent: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.54)',
    epilogue: "From Odyn’s blazing banquet hall to Helya’s misty shoreline, mortal valor broke Helheim’s curse and freed Stormheim’s Prime Designate.",
  },
  'raid-uldir': {
    accent: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.54)',
    epilogue: "Scorched away by MOTHER’s Titan Reorigination Drive, the artificial Blood God G’huun perished inside Nazmir’s quarantined pyramid.",
  },
  'raid-crucible-of-storms': {
    accent: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.56)',
    epilogue: "Beneath Stormsong’s crashing waves, Uu’nat’s fall silenced the shrine for a moment while N’Zoth’s deeper awakening stirred below.",
  },
  'raid-aberrus-the-shadowed-crucible': {
    accent: '#f97316',
    glow: 'rgba(249, 115, 22, 0.54)',
    epilogue: "Leaving Neltharion’s shadowflame vaults behind in Zaralek Cavern, the dracthyr claimed a future free from their creator’s dark legacy.",
  },
  'raid-liberation-of-undermine': {
    accent: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.56)',
    epilogue: "With Chrome King Gallywix pinned beneath his smoking mech atop the Gallagio, Undermine’s cartels cheered even as the Dark Heart slipped away.",
  },
  'raid-the-dreamrift': {
    accent: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.54)',
    epilogue: "Unmaking Chimaerus inside the fractured Rift of Aln brought quiet back to Aln’hara’s scarred Cradle beneath Harandar.",
  },
  'raid-sporefall': {
    accent: '#4ade80',
    glow: 'rgba(74, 222, 128, 0.52)',
    epilogue: "Toppling Rotmire beneath the glowing mushroom canopy denied the Grudge Pit its overgrown titan and cleared Harandar’s valleys.",
  },
  'raid-the-tidebound-grotto': {
    accent: '#14b8a6',
    glow: 'rgba(20, 184, 166, 0.54)',
    epilogue: "As Nymrissa Wavecaller sank beneath the calming surf, the shifting coastal tides of Eversong fell peaceful once more.",
  },
  'raid-the-venomous-abyss': {
    accent: '#22c55e',
    glow: 'rgba(34, 197, 94, 0.54)',
    epilogue: "Silencing Ula’tek inside the Vaults of Atal’Utek spared Quel’Thalas from the Amani’s ancient weapon, even as deeper chains cracked below.",
  },
  'raid-the-unbinding-of-kithix': {
    accent: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.56)',
    epilogue: "Sixteen millennia after the troll wars against the Black Empire, Kith’ix’s final defeat beneath Zul’Aman laid the ancient terror permanently to rest.",
  },
};

export function presentationForTour(tourId) {
  return tourPresentation[tourId] || {
    accent: '#efc98e',
    glow: 'rgba(239, 201, 142, 0.45)',
    epilogue: 'Every road on the atlas holds another chapter waiting to be heard.',
  };
}

export function bookLibraryUrlForArt(src, locale = getLocale()) {
  if (typeof src !== 'string') return null;
  const match = src.match(/\/covers\/([a-z0-9-]+)-\d+\.webp(?:\?.*)?$/i);
  if (!match) return null;
  return localizePath(bookPath(match[1]), locale);
}

export const tourFallbackArt = {
  'arthas-menethil': { src: '/src/home-tour-arthas.webp', title: 'Arthas Menethil', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'bronzebeard-legacy': { src: '/src/audio-tours/titles/title-bronzebeard-ironforge.webp', title: 'Khaz Modan & the Bronzebeards', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'sylvanas-windrunner': { src: '/src/home-tour-sylvanas.webp', title: 'Sylvanas Windrunner', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'thrall-son-of-frostwolf': { src: '/src/audio-tours/titles/expansion-warlords.webp', title: 'Thrall, Son of Frostwolf', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'anduin-wrynn': { src: '/src/audio-tours/titles/title-anduin-stormwind.webp', title: 'Anduin Wrynn', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'illidan-stormrage': { src: '/src/home-tour-illidan.webp', title: 'Illidan Stormrage', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'fall-of-lordaeron': { src: '/src/audio-tours/titles/chronicle-fall-of-lordaeron.webp', title: 'The Fall of Lordaeron', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'ancient-kalimdor': { src: '/src/audio-tours/titles/chronicle-ancient-kalimdor.webp', title: 'Ancient Kalimdor', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'stormwind-first-war': { src: '/src/audio-tours/titles/chronicle-stormwind-first-war.webp', title: 'Stormwind & the First War', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'shattered-outland': { src: '/src/audio-tours/titles/chronicle-shattered-outland.webp', title: 'Shattered Outland', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'northrend-frozen-roof': { src: '/src/audio-tours/titles/chronicle-northrend-frozen-roof.webp', title: 'Northrend', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'pandaria-mists': { src: '/src/audio-tours/titles/chronicle-pandaria-mists.webp', title: 'Mists of Pandaria', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'broken-isles-legion': { src: '/src/audio-tours/titles/chronicle-broken-isles-legion.webp', title: 'The Broken Isles', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'great-sea-empires': { src: '/src/audio-tours/titles/chronicle-great-sea-empires.webp', title: 'Empires of the Great Sea', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'dragon-isles-awakening': { src: '/src/audio-tours/titles/chronicle-dragon-isles-awakening.webp', title: 'The Dragon Isles', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'khaz-algar-worldsoul': { src: '/src/audio-tours/titles/chronicle-khaz-algar-worldsoul.webp', title: 'Khaz Algar & the Worldsoul', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'realms-of-death-and-elements': { src: '/src/audio-tours/titles/chronicle-realms-of-death-and-elements.webp', title: 'Shadowlands & the Planes', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'great-dark-beyond': { src: '/src/audio-tours/titles/chronicle-great-dark-beyond.webp', title: 'The Great Dark Beyond', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-classic': { src: '/src/audio-tours/titles/expansion-classic.webp', title: 'World of Warcraft: Classic', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-burning-crusade': { src: '/src/audio-tours/titles/expansion-burning-crusade.webp', title: 'The Burning Crusade', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-wrath': { src: '/src/audio-tours/titles/expansion-wrath.webp', title: 'Wrath of the Lich King', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-cataclysm': { src: '/src/audio-tours/titles/expansion-cataclysm.webp', title: 'Cataclysm', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-mists': { src: '/src/audio-tours/titles/expansion-mists.webp', title: 'Mists of Pandaria', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-warlords': { src: '/src/audio-tours/titles/expansion-warlords.webp', title: 'Warlords of Draenor', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-legion': { src: '/src/audio-tours/titles/expansion-legion.webp', title: 'Legion', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-battle-for-azeroth': { src: '/src/audio-tours/titles/expansion-battle-for-azeroth.webp', title: 'Battle for Azeroth', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-shadowlands': { src: '/src/audio-tours/titles/expansion-shadowlands.webp', title: 'Shadowlands', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-dragonflight': { src: '/src/audio-tours/titles/expansion-dragonflight.webp', title: 'Dragonflight', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-the-war-within': { src: '/src/audio-tours/titles/expansion-the-war-within.webp', title: 'The War Within', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-midnight': { src: '/src/audio-tours/titles/expansion-midnight.webp', title: 'Midnight · Quel’Thalas', credit: 'WoWCosmos Original Art', kind: 'concept' },
  "jaina-proudmoore": { src: "/src/audio-tours/titles/title-jaina-proudmoore.webp", title: "Jaina Proudmoore", credit: "WoWCosmos Original Art", kind: "concept" },
  "medivh-last-guardian": { src: "/src/audio-tours/titles/title-medivh-karazhan.webp", title: "Medivh & Karazhan", credit: "WoWCosmos Original Art", kind: "concept" },
  "queen-azshara": { src: "/src/audio-tours/titles/title-queen-azshara.webp", title: "Queen Azshara & Nazjatar", credit: "WoWCosmos Original Art", kind: "concept" },
  "deathwing-earth-warder": { src: "/src/audio-tours/titles/title-deathwing-cataclysm.webp", title: "Deathwing the Destroyer", credit: "WoWCosmos Original Art", kind: "concept" },
  "kaelthas-sunstrider": { src: "/src/audio-tours/titles/title-kaelthas-sunwell.webp", title: "Kael’thas & the Sunwell", credit: "WoWCosmos Original Art", kind: "concept" },
  "xalatath-harbinger": { src: "/src/audio-tours/titles/title-xalatath-harbinger.webp", title: "Xal’atath, Harbinger of the Void", credit: "WoWCosmos Original Art", kind: "concept" },
  "sargeras-burning-crusade": { src: "/src/audio-tours/titles/chronicle-sargeras-burning-crusade.webp", title: "Sargeras & the Burning Crusade", credit: "WoWCosmos Original Art", kind: "concept" },
  "titan-pantheon-facilities": { src: "/src/audio-tours/titles/chronicle-titan-pantheon-facilities.webp", title: "The Titan Pantheon & Ulduar", credit: "WoWCosmos Original Art", kind: "concept" },
  "elemental-lords-planes": { src: "/src/audio-tours/titles/chronicle-elemental-lords-planes.webp", title: "The Elemental Planes", credit: "WoWCosmos Original Art", kind: "concept" },
  "cosmic-void": { src: "/src/audio-tours/titles/chronicle-cosmic-void.webp", title: "The Cosmic Void", credit: "WoWCosmos Original Art", kind: "concept" },
  "old-gods-black-empire": { src: "/src/audio-tours/titles/chronicle-old-gods-black-empire.webp", title: "The Black Empire of the Old Gods", credit: "WoWCosmos Original Art", kind: "concept" },
  "war-of-the-three-hammers": { src: "/src/audio-tours/titles/chronicle-war-of-the-three-hammers.webp", title: "The War of the Three Hammers", credit: "WoWCosmos Original Art", kind: "concept" },
  'raid-molten-core': { src: '/src/audio-tours/titles/raid-molten-core.webp', title: "Molten Core", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-blackwing-lair': { src: '/src/audio-tours/titles/raid-blackwing-lair.webp', title: "Blackwing Lair", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-temple-of-ahnqiraj': { src: '/src/audio-tours/titles/raid-temple-of-ahnqiraj.webp', title: "Temple of Ahn’Qiraj", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-karazhan': { src: '/src/audio-tours/titles/raid-karazhan.webp', title: "Karazhan", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-black-temple': { src: '/src/audio-tours/titles/raid-black-temple.webp', title: "Black Temple", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-sunwell-plateau': { src: '/src/audio-tours/titles/raid-sunwell-plateau.webp', title: "Sunwell Plateau", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-naxxramas': { src: '/src/audio-tours/titles/raid-naxxramas.webp', title: "Naxxramas", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-ulduar': { src: '/src/audio-tours/titles/raid-ulduar.webp', title: "Ulduar", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-icecrown-citadel': { src: '/src/audio-tours/titles/raid-icecrown-citadel.webp', title: "Icecrown Citadel", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-firelands': { src: '/src/audio-tours/titles/raid-firelands.webp', title: "Firelands", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-dragon-soul': { src: '/src/audio-tours/titles/raid-dragon-soul.webp', title: "Dragon Soul", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-throne-of-thunder': { src: '/src/audio-tours/titles/raid-throne-of-thunder.webp', title: "Throne of Thunder", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-siege-of-orgrimmar': { src: '/src/audio-tours/titles/raid-siege-of-orgrimmar.webp', title: "Siege of Orgrimmar", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-blackrock-foundry': { src: '/src/audio-tours/titles/raid-blackrock-foundry.webp', title: "Blackrock Foundry", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-hellfire-citadel': { src: '/src/audio-tours/titles/raid-hellfire-citadel.webp', title: "Hellfire Citadel", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-the-nighthold': { src: '/src/audio-tours/titles/raid-the-nighthold.webp', title: "The Nighthold", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-tomb-of-sargeras': { src: '/src/audio-tours/titles/raid-tomb-of-sargeras.webp', title: "Tomb of Sargeras", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-antorus': { src: '/src/audio-tours/titles/raid-antorus.webp', title: "Antorus, the Burning Throne", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-the-eternal-palace': { src: '/src/audio-tours/titles/raid-the-eternal-palace.webp', title: "The Eternal Palace", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-nyalotha': { src: '/src/audio-tours/titles/raid-nyalotha.webp', title: "Ny’alotha, the Waking City", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-castle-nathria': { src: '/src/audio-tours/titles/raid-castle-nathria.webp', title: "Castle Nathria", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-sepulcher': { src: '/src/audio-tours/titles/raid-sepulcher.webp', title: "Sepulcher of the First Ones", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-amirdrassil': { src: '/src/audio-tours/titles/raid-amirdrassil.webp', title: "Amirdrassil, the Dream’s Hope", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-nerub-ar-palace': { src: '/src/audio-tours/titles/raid-nerub-ar-palace.webp', title: "Nerub-ar Palace", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-the-voidspire': { src: '/src/audio-tours/titles/raid-the-voidspire.webp', title: "The Voidspire", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-march-on-queldanas': { src: '/src/audio-tours/titles/raid-march-on-queldanas.webp', title: "March on Quel’Danas", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-blackrock-depths': { src: '/src/audio-tours/titles/raid-blackrock-depths.webp', title: "Blackrock Depths", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-zulgurub': { src: '/src/audio-tours/titles/raid-zulgurub.webp', title: "Zul’Gurub", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-serpentshrine-cavern': { src: '/src/audio-tours/titles/raid-serpentshrine-cavern.webp', title: "Serpentshrine Cavern", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-the-eye': { src: '/src/audio-tours/titles/raid-the-eye.webp', title: "The Eye of Tempest Keep", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-battle-for-mount-hyjal': { src: '/src/audio-tours/titles/raid-battle-for-mount-hyjal.webp', title: "The Battle for Mount Hyjal", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-zulaman': { src: '/src/audio-tours/titles/raid-zulaman.webp', title: "Zul’Aman", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-trial-of-the-crusader': { src: '/src/audio-tours/titles/raid-trial-of-the-crusader.webp', title: "Trial of the Crusader", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-blackwing-descent': { src: '/src/audio-tours/titles/raid-blackwing-descent.webp', title: "Blackwing Descent", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-the-bastion-of-twilight': { src: '/src/audio-tours/titles/raid-the-bastion-of-twilight.webp', title: "The Bastion of Twilight", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-mogushan-vaults': { src: '/src/audio-tours/titles/raid-mogushan-vaults.webp', title: "Mogu’shan Vaults", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-highmaul': { src: '/src/audio-tours/titles/raid-highmaul.webp', title: "Highmaul", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-the-emerald-nightmare': { src: '/src/audio-tours/titles/raid-the-emerald-nightmare.webp', title: "The Emerald Nightmare", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-battle-of-dazaralor': { src: '/src/audio-tours/titles/raid-battle-of-dazaralor.webp', title: "Battle of Dazar’alor", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-sanctum-of-domination': { src: '/src/audio-tours/titles/raid-sanctum-of-domination.webp', title: "Sanctum of Domination", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-vault-of-the-incarnates': { src: '/src/audio-tours/titles/raid-vault-of-the-incarnates.webp', title: "Vault of the Incarnates", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-manaforge-omega': { src: '/src/audio-tours/titles/raid-manaforge-omega.webp', title: "Manaforge Omega", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-ruins-of-ahnqiraj': { src: '/src/audio-tours/titles/raid-ruins-of-ahnqiraj.webp', title: "Ruins of Ahn’Qiraj", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-gruuls-lair': { src: '/src/audio-tours/titles/raid-gruuls-lair.webp', title: "Gruul’s Lair", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-magtheridons-lair': { src: '/src/audio-tours/titles/raid-magtheridons-lair.webp', title: "Magtheridon’s Lair", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-vault-of-archavon': { src: '/src/audio-tours/titles/raid-vault-of-archavon.webp', title: "Vault of Archavon", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-the-obsidian-sanctum': { src: '/src/audio-tours/titles/raid-the-obsidian-sanctum.webp', title: "The Obsidian Sanctum", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-the-eye-of-eternity': { src: '/src/audio-tours/titles/raid-the-eye-of-eternity.webp', title: "The Eye of Eternity", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-onyxias-lair': { src: '/src/audio-tours/titles/raid-onyxias-lair.webp', title: "Onyxia’s Lair", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-the-ruby-sanctum': { src: '/src/audio-tours/titles/raid-the-ruby-sanctum.webp', title: "The Ruby Sanctum", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-baradin-hold': { src: '/src/audio-tours/titles/raid-baradin-hold.webp', title: "Baradin Hold", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-throne-of-the-four-winds': { src: '/src/audio-tours/titles/raid-throne-of-the-four-winds.webp', title: "Throne of the Four Winds", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-heart-of-fear': { src: '/src/audio-tours/titles/raid-heart-of-fear.webp', title: "Heart of Fear", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-terrace-of-endless-spring': { src: '/src/audio-tours/titles/raid-terrace-of-endless-spring.webp', title: "Terrace of Endless Spring", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-trial-of-valor': { src: '/src/audio-tours/titles/raid-trial-of-valor.webp', title: "Trial of Valor", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-uldir': { src: '/src/audio-tours/titles/raid-uldir.webp', title: "Uldir", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-crucible-of-storms': { src: '/src/audio-tours/titles/raid-crucible-of-storms.webp', title: "Crucible of Storms", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-aberrus-the-shadowed-crucible': { src: '/src/audio-tours/titles/raid-aberrus-the-shadowed-crucible.webp', title: "Aberrus, the Shadowed Crucible", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-liberation-of-undermine': { src: '/src/audio-tours/titles/raid-liberation-of-undermine.webp', title: "Liberation of Undermine", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-the-dreamrift': { src: '/src/audio-tours/titles/raid-the-dreamrift.webp', title: "The Dreamrift", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-sporefall': { src: '/src/audio-tours/titles/raid-sporefall.webp', title: "Sporefall", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-the-tidebound-grotto': { src: '/src/audio-tours/titles/raid-the-tidebound-grotto.webp', title: "The Tidebound Grotto", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-the-venomous-abyss': { src: '/src/audio-tours/titles/raid-the-venomous-abyss.webp', title: "The Venomous Abyss", credit: 'WoWCosmos Original Art', kind: 'concept' },
  'raid-the-unbinding-of-kithix': { src: '/src/audio-tours/titles/raid-the-unbinding-of-kithix.webp', title: "The Unbinding of Kith’ix", credit: 'WoWCosmos Original Art', kind: 'concept' },
};

const ARTHAS_PRE_FALL_STOPS = new Set([
  'tirisfal-golden-heir',
  'andorhal-cursed-grain',
  'stratholme-culling',
  'howling-fjord-landfall',
  'dragonblight-frostmourne',
  'tirisfal-crownlands',
  'andorhal-plague',
  'stratholme-marches',
  'dalaran-apprentice',
  'stratholme-parting',
]);

const ARTHAS_DEATH_KNIGHT_STOPS = new Set([
  'undercity-patricide',
  'quelthalas-dead-scar',
  'dalaran-sandcastle',
  'eversong-ranger-general',
  'eversong-blood-elves',
  'undercity-forsaken-birth',
]);

function isPreFallArthas({ tour, stop, stopIndex }) {
  if (stop?.id && ARTHAS_PRE_FALL_STOPS.has(stop.id)) return true;
  if (tour?.id === 'arthas-menethil' && Number.isInteger(stopIndex)) return stopIndex <= 4;
  if (tour?.id === 'fall-of-lordaeron' && Number.isInteger(stopIndex)) return stopIndex <= 2;
  return false;
}

function isDeathKnightArthas({ tour, stop, stopIndex }) {
  if (stop?.id && ARTHAS_DEATH_KNIGHT_STOPS.has(stop.id)) return true;
  if (tour?.id === 'arthas-menethil' && Number.isInteger(stopIndex)) return stopIndex >= 5 && stopIndex <= 7;
  return false;
}

function isShadowlandsEra({ tour, stop }) {
  if (stop?.expansion === 'shadowlands') return true;
  if (stop?.route && /\/shadowlands\//i.test(stop.route)) return true;
  if (tour?.expansion === 'shadowlands') return true;
  if (tour?.id === 'expansion-shadowlands' || tour?.id === 'realms-of-death-and-elements' || tour?.id === 'raid-castle-nathria' || tour?.id === 'raid-sepulcher') {
    return true;
  }
  return false;
}

const PRE_PLAGUE_TIRISFAL_STOPS = new Set([
  'tirisfal-golden-heir',
  'tirisfal-raven-prophet',
  'undercity-patricide',
  'tirisfal-crownlands',
]);

const HUMAN_KELTHUZAD_STOPS = new Set(['andorhal-cursed-grain', 'andorhal-plague']);

const ILLIDAN_ANCIENT_STOPS = new Set([
  'maelstrom-amber-eyes',
  'hyjal-second-well',
  'hyjal-nordrassil',
  'well-of-eternity-empress',
  'suramar-highborne-pact',
]);

function isAncientKaldoreiIllidan({ stop, sentence }) {
  if (stop?.id && ILLIDAN_ANCIENT_STOPS.has(stop.id)) return true;
  if (stop?.id === 'felwood-skull-of-guldan') {
    return !/\b(skull|horns|wings|fel power|demon|betrayer)\b/i.test(sentence || '');
  }
  return false;
}

function isLivingSylvanas({ stop, sentence }) {
  if (/\bRanger-General\b/i.test(sentence || '')) return true;
  if (stop?.id === 'eversong-ranger-general') {
    return !/\b(banshee|shrieking|tore her soul)\b/i.test(sentence || '');
  }
  return false;
}

const JAINA_YOUNG_MAGE_STOPS = new Set([
  'tiragarde-seafarer',
  'dalaran-apprentice',
  'stratholme-parting',
  'hyjal-exodus',
  'tirisfal-golden-heir',
  'andorhal-cursed-grain',
  'stratholme-culling',
  'andorhal-plague',
  'stratholme-marches',
  'orgrimmar-new-horde',
  'hyjal-mortal-alliance',
  'hillsbrad-garithos-betrayal',
  'tirisfal-raven-prophet',
  'hyjal-mortal-legacy',
  'silvermoon-golden-prince',
]);

function isYoungBlondeJaina({ stop, sentence }) {
  if (stop?.id && JAINA_YOUNG_MAGE_STOPS.has(stop.id)) return true;
  if (stop?.id === 'theramore-mana-bomb') {
    return !/\b(bleached|stark white|white hair|mana bomb|portal at the final)\b/i.test(sentence || '');
  }
  return false;
}

function isLordAdmiralJaina({ stop, sentence }) {
  if (isYoungBlondeJaina({ stop, sentence })) return false;
  if (/\b(Lord Admiral|Kul Tiran fleet|flagship|fleet of Kul Tiras|Daughter of the Sea|frost-bound fleet|navy of Kul Tiras)\b/i.test(sentence || '')) return true;
  if (stop?.id === 'boralus-lord-admiral') {
    return !/\b(Ashvane|chains|Thros|banishing|grieving mother|prison)\b/i.test(sentence || '');
  }
  if (stop?.id === 'kul-tiras-fleet') return true;
  return false;
}

const AZSHARA_HIGHBORNE_STOPS = new Set([
  'well-of-eternity-empress',
  'suramar-highborne-pact',
  'maelstrom-amber-eyes',
  'hyjal-second-well',
  'maelstrom-scar',
  'kalimdor-surviving',
]);

function isHighborneAzshara({ stop, sentence }) {
  if (stop?.id && AZSHARA_HIGHBORNE_STOPS.has(stop.id)) return true;
  if (stop?.id === 'azsuna-tidestone-wrath' && /\bTen millennia earlier\b/i.test(sentence || '')) return true;
  if (stop?.id === 'maelstrom-sundering-bargain') {
    return !/\b(naga|serpent|transformed|empire beneath the waves)\b/i.test(sentence || '');
  }
  return false;
}

const NELTHARION_UNFALLEN_STOPS = new Set([
  'waking-shores-earth-warder',
  'highmountain-deep-whispers',
]);

function isUnfallenNeltharion({ stop, sentence }) {
  if (stop?.id && NELTHARION_UNFALLEN_STOPS.has(stop.id)) return true;
  if (/\bDeathwing\b/i.test(sentence || '')) return false;
  if (stop?.id === 'dragonblight-demon-soul') {
    return !/\b(volcanic fury|tore his own flesh|claimed a new name|Destroyer)\b/i.test(sentence || '');
  }
  return false;
}

function isDiamondMagni({ stop, sentence }) {
  if (/\b(warm flesh|restored to warm flesh)\b/i.test(sentence || '')) return false;
  if (stop?.id === 'silithus-speaker-of-azeroth') return true;
  if (stop?.id === 'ironforge-diamond-king') {
    return /\b(diamond|statue|crystalline)\b/i.test(sentence || '');
  }
  if (stop?.id === 'ringing-deeps-awakening') {
    return /\b(diamond|surrendering his diamond)\b/i.test(sentence || '');
  }
  return /\bDiamond King\b/i.test(sentence || '');
}

const ANDUIN_YOUTH_STOPS = new Set(['stormwind-boy-king', 'pandaria-divine-bell']);
const ANDUIN_DOMINATION_STOPS = new Set(['maw-domination']);
const ANDUIN_HIGH_KING_STORMWIND_STOPS = new Set(['kul-tiras-fleet', 'lordaeron-siege']);
const ANDUIN_YOUNG_KING_STOPS = new Set([
  'broken-shore-shalamayne',
  'teldrassil-burning',
  'teldrassil-and-lordaeron',
]);
const SYLVANAS_WARCHIEF_STOPS = new Set(['broken-shore-warchief', 'teldrassil-burning', 'teldrassil-and-lordaeron', 'lordaeron-siege', 'prologue-war-of-the-thorns']);
const SYLVANAS_MAWSWORN_STOPS = new Set(['icecrown-shattered-sky', 'oribos-soul-restored', 'maw-penance']);
const KAELTHAS_FEL_STOPS = new Set(['queldanas-sunwell-fall']);
const MEDIVH_RAVEN_STOPS = new Set(['tirisfal-raven-prophet', 'hyjal-mortal-legacy']);

const THRALL_EARLY_STOPS = new Set(['frostfire-frostwolf-blood', 'hillsbrad-durnholde']);
const THRALL_WARCHIEF_STOPS = new Set([
  'orgrimmar-new-horde',
  'hyjal-mortal-alliance',
  'hyjal-exodus',
  'hyjal-mortal-legacy',
  'tirisfal-raven-prophet',
]);
const THRALL_SHAMAN_STOPS = new Set([
  'maelstrom-world-shaman',
  'maelstrom-dragon-soul-end',
]);

function isYoungApprenticeKhadgar({ tour, stop }) {
  return tour?.id === 'medivh-last-guardian' && (stop?.id === 'karazhan-ivory-tower' || stop?.id === 'stormwind-guardian-fall');
}

function isXalatathBladeEra({ stop, sentence }) {
  if (stop?.id === 'silithus-ancient-blade') return true;
  if (stop?.id === 'stormsong-crucible-bargain') {
    return !/\b(high elf|Inanis|violet eyes|unbound|body of a fallen)\b/i.test(sentence || '');
  }
  return false;
}

const PRE_WRATH_GROUND_DALARAN_STOPS = new Set([
  'dalaran-sandcastle',
  'dalaran-apprentice',
  'hillsbrad-garithos-betrayal',
  'hillsbrad-durnholde',
  'silvermoon-golden-prince',
]);

const PRE_SUNDERING_WELL_STOPS = new Set([
  'maelstrom-amber-eyes',
  'well-of-eternity-empress',
  'maelstrom-sundering-bargain',
]);

const PRE_SHADOWLANDS_BFA_STOPS = new Set(['teldrassil-burning', 'teldrassil-and-lordaeron', 'prologue-war-of-the-thorns']);
const PRE_NORTHREND_STOPS = new Set([
  'stratholme-culling',
  'undercity-forsaken-birth',
  'elwynn-aegwynn-heir',
  'broken-shore-temple-of-elune',
]);

export const topicArtworkCues = [
  // ── Tier 0: Iconic Character Saga Keyframes (CGI Cinematics & Master Paintings) ─
  { pattern: /\b(burn his own fleet|burn(?:ed|ing) (?:his|the) (?:own )?(?:fleet|ships)|Forgotten Shore|Daggercap Bay)\b/i, src: '/src/audio-tours/art/arthas-burning-ships.webp', title: 'Arthas Burning the Fleet · Northrend', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(frozen cavern|rune-carved sword|suspended in jagged ice|Frostmourne Cavern)\b/i, src: '/src/audio-tours/art/arthas-frostmourne-cavern.webp', title: 'Frostmourne Cavern · Dragonblight', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(strode into the throne room|rose petals|ended the Menethil dynasty|blood-stained crown|frost-bleached hair|Kneeling before King Terenas)\b/i, src: '/src/audio-tours/art/arthas-lordaeron-patricide.webp', title: 'Fall of Lordaeron · Throne Room Patricide', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(mana bomb|Focusing Iris|white citadel|bleached her hair|Rhonin thrust Jaina|destruction of Theramore|fall of Theramore)\b/i, src: '/src/audio-tours/art/theramore-mana-bomb.webp', title: 'Jaina Proudmoore & the Mana Bomb of Theramore', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(oceans crashed down|shimmering barrier of pure willpower|suffocating abyss|cold bargain as an equal sovereign|empire beneath the waves|Well of Eternity implod)\b/i, src: '/src/audio-tours/art/azshara-sundering-bargain.webp', title: 'Queen Azshara · Bargain of the Sundering', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(desperate duel|drained Khadgar[’']s youth|fel-tainted sorcery|drove a blade through his master|struck the final blow|Karazhan[’']s dark caverns|Karazhan[’']s shadows)\b/i, src: '/src/audio-tours/art/medivh-karazhan-duel.webp', title: 'The Fall of Medivh · Duel in Karazhan', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(gripped the great marble towers|melting stone beneath his blazing talons|Park District|crimson sky over Stormwind|Worldbreaker.*Stormwind)\b/i, src: '/src/audio-tours/art/deathwing-cataclysm-stormwind.webp', title: 'Deathwing’s Cataclysm Over Stormwind', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(Skull of Gul[’']dan|shattered the skull|drank its fel power|sprouting horns and leathery wings|corrupted woods of Felwood)\b/i, src: '/src/audio-tours/art/illidan-skull-of-guldan.webp', title: 'Illidan & the Skull of Gul’dan · Felwood', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(Old Ironforge|Earthen ritual|tablets of Ulduar)\b/i, src: '/src/audio-tours/art/magni-diamond-ritual.webp', title: 'King Magni’s Diamond Ritual · Old Ironforge', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(Stones of Prophecy|bitter Mak[’']gora|bolt of lightning to end the duel|Mak[’']gora.*Garrosh|Garrosh.*Mak[’']gora)\b/i, src: '/src/audio-tours/art/thrall-garrosh-makgora.webp', title: 'Thrall vs Garrosh · Mak’gora in Nagrand', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(outmaneuvered the undead|river and gate|marched north toward Silvermoon|proudest defender of the high elves)\b/i, src: '/src/audio-tours/art/sylvanas-silvermoon-stand.webp', title: 'Ranger-General Sylvanas · Defense of Silvermoon', credit: 'WoWCosmos Concept Art', kind: 'concept' },

  // ── Tier 1: Specific Raid Bosses, Villains, Artifacts & Iconic Moments ─
  { pattern: /\b(Majordomo Executus|Lucifron|Magmadar|Baron Geddon|Golemagg|Sulfuron Harbinger)\b/i, src: '/src/audio-tours/art/ragnaros.webp', title: 'Ragnaros & the Molten Core', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vaelastrasz|Razorgore|Chromaggus|Lord Victor Nefarius)\b/i, src: '/src/audio-tours/art/nefarian.webp', title: 'Blackwing Lair', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Twin Emperors|Vek’lor|Vek’nilash|Prophet Skeram|Princess Huhuran|Ouro)\b/i, src: '/src/audio-tours/art/cthun.webp', title: 'Temple of Ahn’Qiraj', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Attumen|Moroes|Opera Hall|Shade of Aran|Netherspite|Gamesman’s Hall)\b/i, src: '/src/audio-tours/art/karazhan.webp', title: 'Karazhan', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Naj’entus|Supremus|Shade of Akama|Teron Gorefiend|Reliquary of Souls|Mother Shahraz|Illidari Council)\b/i, src: '/src/audio-tours/art/raid-black-temple-illidan.webp', title: 'The Black Temple', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Brutallus|Felmyst|Eredar Twins|Sacrolash|Alythess|M’uru|Entropius|Anveena)\b/i, src: '/src/audio-tours/art/kiljaeden.webp', title: 'Sunwell Plateau', credit: 'Blizzard Entertainment', kind: 'concept', allow: ({ sentence }) => !/\b(Tempest Keep|Velen|rekindle|purified spark|captur)/i.test(sentence || '') },
  { pattern: /\b(Anub’Rekhan|Faerlina|Maexxna|Heigan|Loatheb|Patchwerk|Thaddius|Sapphiron)\b/i, src: '/src/audio-tours/art/kelthuzad.webp', title: 'Naxxramas', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Flame Leviathan|XT-002|Kologarn|Hodir|Thorim|Freya|Mimiron|General Vezax)\b/i, src: '/src/audio-tours/art/ulduar.webp', title: 'Keepers of Ulduar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Lord Marrowgar|Lady Deathwhisper|Deathbringer Saurfang|Professor Putricide|Festergut|Rotface|Blood-Queen Lana’thel|Lana’thel|Valithria)\b/i, src: '/src/audio-tours/art/icecrown-citadel.webp', title: 'Icecrown Citadel', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Beth’tilac|Lord Rhyolith|Alysrazor|Shannox|Baleroc|Majordomo Staghelm|Fandral Staghelm|Sulfuron Keep)\b/i, src: '/src/audio-tours/art/ragnaros.webp', title: 'The Firelands', credit: 'Blizzard Entertainment', kind: 'concept', allow: ({ tour }) => tour?.id !== 'raid-temple-of-ahnqiraj' },
  { pattern: /\b(Morchok|Warlord Zon’ozz|Yor’sahj|Hagara|Warmaster Blackhorn|Spine of Deathwing|Madness of Deathwing)\b/i, src: '/src/audio-tours/art/deathwing.webp', title: 'Dragon Soul', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Jin’rokh|Horridon|Tortos|Megaera|Ji-Kun|Durumu|Primordius|Dark Animus|Iron Qon|Twin Empyreans|Ra-den)\b/i, src: '/src/audio-tours/art/lei-shen.webp', title: 'Throne of Thunder', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Immerseus|Norushen|Sha of Pride|Galakras|General Nazgrim|Malkorok|Siegecrafter|Paragons of the Klaxxi)\b/i, src: '/src/audio-tours/art/garrosh-hellscream.webp', title: 'Siege of Orgrimmar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Oregorger|Hans’gar|Franzok|Beastlord Darmac|Operator Thogar|Iron Maidens|Blast Furnace|Kromog)\b/i, src: '/src/audio-tours/art/blackhand.webp', title: 'Blackrock Foundry', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kormrok|Shadow-Lord Iskar|Socrethar|Fel Lord Zakuun|Xhul’horac|Tyrant Velhari|Hellfire Citadel)\b/i, src: '/src/audio-tours/art/archimonde.webp', title: 'Hellfire Citadel', credit: 'Blizzard Entertainment', kind: 'concept', allow: ({ tour, stop, sentence }) => stop?.expansion === 'warlords' || tour?.expansion === 'warlords' || tour?.id === 'raid-hellfire-citadel' || /\b(Kormrok|Iskar|Socrethar|Zakuun|Xhul|Velhari)\b/i.test(sentence || '') },
  { pattern: /\b(Skorpyron|Chronomatic Anomaly|Trilliax|Spellblade Aluriel|Krosus|High Botanist Tel’arn|Star Augur Etraeus)\b/i, src: '/src/audio-tours/art/elisande.webp', title: 'The Nighthold', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /(?<![’'])\b(Goroth|Demonic Inquisition|Harjatan|Mistress Sassz’ine|Sisters of the Moon|Desolate Host|Maiden of Vigilance|Fallen Avatar)\b/i, src: '/src/audio-tours/art/tomb-of-sargeras.webp', title: 'Tomb of Sargeras', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Garothi Worldbreaker|Felhounds of Sargeras|Portal Keeper Hasabel|Imonar|Kin’garoth|Coven of Shivarra|Varimathras|Aggramar)\b/i, src: '/src/audio-tours/art/argus-the-unmaker.webp', title: 'Antorus, the Burning Throne', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Commander Sivara|Blackwater Behemoth|Radiance of Azshara|Lady Ashvane|Priscilla Ashvane|Orgozoa|Queen’s Court|Za’qul)\b/i, src: '/src/audio-tours/art/queen-azshara.webp', title: 'The Eternal Palace', credit: 'Blizzard Entertainment', kind: 'concept', allow: ({ tour, stop, sentence }) => tour?.id === 'raid-the-eternal-palace' || stop?.placeId === 'nazjatar' || /\b(Sivara|Behemoth|Radiance|Orgozoa|Queen’s Court|Za’qul)\b/i.test(sentence || '') },
  { pattern: /\b(Maut|Prophet Skitra|Dark Inquisitor Xanesh|Shad’har|Drest’agath|Il’gynoth|Vexiona|Carapace of N’Zoth)\b/i, src: '/src/audio-tours/art/nzoth.webp', title: 'Ny’alotha, the Waking City', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Shriekwing|Huntsman Altimor|Hungering Destroyer|Artificer Xy’mox|Lady Inerva|Council of Blood|Sludgefist|Stone Legion Generals|Remornia)\b/i, src: '/src/audio-tours/art/sire-denathrius.webp', title: 'Castle Nathria', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vigilant Guardian|Skolex|Dausegne|Prototype Pantheon|Lihuvim|Halondrus|Lords of Dread|Rygelon|Sepulcher)\b/i, src: '/src/audio-tours/art/zovaal.webp', title: 'Sepulcher of the First Ones', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gnarlroot|Igira|Volcoross|Council of Dreams|Larodar|Nymue|Smolderon|Tindral Sageswift|Fyr’alath)\b/i, src: '/src/audio-tours/art/fyrakk.webp', title: 'Amirdrassil, the Dream’s Hope', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ulgrax|Bloodbound Horror|Sikran|Rasha’nan|Broodtwister Ovi’nax|Ky’veza|Silken Court|Anub’arash|Takazj)\b/i, src: '/src/audio-tours/art/queen-ansurek.webp', title: 'Nerub-ar Palace', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Imperator Averzian|Vorasius|Salhadaar|Vaelgor|Ezzorak|Lightblinded Vanguard|Crown of the Cosmos|Voidspire)\b/i, src: '/src/audio-tours/art/xalatath-harbinger-portrait.webp', title: 'The Voidspire', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Belo’ren|Midnight Falls|L’ura|March on Quel’Danas)\b/i, src: '/src/audio-tours/art/alleria-windrunner.webp', title: 'March on Quel’Danas', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Edwin VanCleef|VanCleef|Defias)\b/i, src: '/src/audio-tours/art/edwin-vancleef.webp', title: 'Edwin VanCleef', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Onyxia|Katrana Prestor)\b/i, src: '/src/audio-tours/art/onyxia.webp', title: 'Onyxia the Broodmother', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ragnaros|Firelord|Molten Core)\b/i, src: '/src/audio-tours/art/ragnaros.webp', title: 'Ragnaros the Firelord', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nefarian|Blackwing Lair)\b/i, src: '/src/audio-tours/art/nefarian.webp', title: 'Nefarian', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Hakkar|Soulflayer|Zul’Gurub|Zul'Gurub)\b/i, src: '/src/audio-tours/art/hakkar.webp', title: 'Hakkar the Soulflayer', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(C’Thun|C'Thun|Qiraji)\b/i, src: '/src/audio-tours/art/cthun.webp', title: 'C’Thun, Old God of Madness', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Scarab Gong|Gates of Ahn’Qiraj|Gates of Ahn'Qiraj|War Effort)\b/i, src: '/src/audio-tours/art/gates-of-ahnqiraj.webp', title: 'The Gates of Ahn’Qiraj', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ahn’Qiraj|Ahn'Qiraj|Scarab Wall)\b/i, src: '/src/audio-tours/art/ahnqiraj.webp', title: 'Ahn’Qiraj', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Lord Kazzak|Kazzak)\b/i, src: '/src/audio-tours/art/lord-kazzak.webp', title: 'Doom Lord Kazzak', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Stair of Destiny)\b/i, src: '/src/audio-tours/art/stair-of-destiny.webp', title: 'The Stair of Destiny', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Prince Malchezaar|Malchezaar)\b/i, src: '/src/audio-tours/art/prince-malchezaar.webp', title: 'Prince Malchezaar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kargath Bladefist|Kargath)\b/i, src: '/src/audio-tours/art/kargath-bladefist.webp', title: 'Kargath Bladefist', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Four Horsemen)\b/i, src: '/src/audio-tours/art/four-horsemen.webp', title: 'The Four Horsemen', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Light’s Hope Chapel|Light's Hope Chapel|Light’s Hope)\b/i, src: '/src/audio-tours/art/lights-hope-chapel.webp', title: 'Light’s Hope Chapel', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kel’Thuzad|Kel'Thuzad)\b/i, src: '/src/audio-tours/art/kelthuzad-necromancer.webp', title: 'Kel’Thuzad, Cult of the Damned', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => HUMAN_KELTHUZAD_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Kel’Thuzad|Kel'Thuzad)\b/i, src: '/src/audio-tours/art/kelthuzad.webp', title: 'Kel’Thuzad', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => !HUMAN_KELTHUZAD_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Naxxramas)\b/i, src: '/src/audio-tours/art/kelthuzad.webp', title: 'Naxxramas, the Dread Citadel', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Putress|Apothecary)\b/i, src: '/src/audio-tours/art/putress.webp', title: 'Grand Apothecary Putress', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Wrathgate|Angrathar)\b/i, src: '/src/audio-tours/art/wrathgate.webp', title: 'Angrathar the Wrathgate', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Anub’arak|Anub'arak)\b/i, src: '/src/audio-tours/art/anubarak.webp', title: 'Anub’arak', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Trial of the Crusader|Argent Tournament)\b/i, src: '/src/audio-tours/art/tirion-fordring.webp', title: 'Trial of the Crusader', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Sindragosa)\b/i, src: '/src/audio-tours/art/sindragosa.webp', title: 'Sindragosa', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Bolvar|Fordragon)\b/i, src: '/src/audio-tours/art/bolvar-fordragon.webp', title: 'Bolvar Fordragon', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Tirion|Fordring|Ashbringer)\b/i, src: '/src/audio-tours/art/tirion-fordring.webp', title: 'Highlord Tirion Fordring', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Yogg-Saron|Fiend of a Thousand Faces)\b/i, src: '/src/audio-tours/art/yogg-saron.webp', title: 'Yogg-Saron', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Algalon)\b/i, src: '/src/audio-tours/art/algalon.webp', title: 'Algalon the Observer', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ulduar)\b/i, src: '/src/audio-tours/art/ulduar.webp', title: 'Ulduar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dragon Soul)\b/i, src: '/src/audio-tours/art/wyrmrest-temple.webp', title: 'The Dragon Soul', credit: 'Blizzard Entertainment', kind: 'concept', allow: ({ sentence }) => !/\bDark Heart\b/i.test(sentence || '') },
  { pattern: /\b(Ultraxion)\b/i, src: '/src/audio-tours/art/ultraxion.webp', title: 'Ultraxion', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Neptulon)\b/i, src: '/src/audio-tours/art/neptulon.webp', title: 'Neptulon the Tidehunter', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Deathwing|Neltharion|Earth-Warder|Destroyer)\b/i, src: '/src/audio-tours/art/neltharion-earth-warder.webp', title: 'Neltharion the Earth-Warder', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => isUnfallenNeltharion(ctx) },
  { pattern: /\b(Deathwing|Neltharion|Destroyer)\b/i, src: '/src/audio-tours/art/deathwing.webp', title: 'Deathwing the Destroyer', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => !isUnfallenNeltharion(ctx) },
  { pattern: /\b(Lei Shen|Thunder King)\b/i, src: '/src/audio-tours/art/lei-shen.webp', title: 'Lei Shen, the Thunder King', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Y’Shaarj|Y'Shaarj)\b/i, src: '/src/audio-tours/art/yshaarj.webp', title: 'Y’Shaarj', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sha of Doubt|Sha of Fear|awakening Sha)\b/i, src: '/src/audio-tours/art/sha-of-doubt.webp', title: 'The Sha of Pandaria', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kilrogg|Deadeye)\b/i, src: '/src/audio-tours/art/kilrogg-deadeye.webp', title: 'Kilrogg Deadeye', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Mannoroth)\b/i, src: '/src/audio-tours/art/mannoroth.webp', title: 'Mannoroth the Destructor', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Magtheridon)\b/i, src: '/src/audio-tours/art/magtheridon.webp', title: 'Magtheridon', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Lady Vashj|Vashj(?![’']ir\b)|Coilfang)\b/i, src: '/src/audio-tours/art/lady-vashj.webp', title: 'Baroness Vashj', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => isShadowlandsEra(ctx) },
  { pattern: /\b(Lady Vashj|Vashj(?![’']ir\b)|Coilfang)\b/i, src: '/src/audio-tours/art/vashj-naga.webp', title: 'Lady Vashj', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !isShadowlandsEra(ctx) },
  { pattern: /\b(Kael’thas|Kael'thas)\b/i, src: '/src/audio-tours/art/kaelthas.webp', title: 'Kael’thas in Revendreth', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => isShadowlandsEra(ctx) },
  { pattern: /\b(Kael’thas|Kael'thas|Magisters’ Terrace|Magisters' Terrace|fel crystal|setback)\b/i, src: '/src/audio-tours/art/kaelthas-fel.webp', title: 'Fel-Corrupted Kael’thas Sunstrider', credit: 'WoWCosmos Concept Art', kind: 'concept', allow: ctx => !isShadowlandsEra(ctx) && (KAELTHAS_FEL_STOPS.has(ctx.stop?.id) || /\b(fel crystal|Magisters’ Terrace|Magisters' Terrace|setback)\b/i.test(ctx.sentence || '')) },
  { pattern: /\b(Kael’thas|Kael'thas)\b/i, src: '/src/audio-tours/art/kaelthas-prince.webp', title: 'Prince Kael’thas Sunstrider', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !isShadowlandsEra(ctx) && !KAELTHAS_FEL_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Tomb of Sargeras|Broken Shore)\b/i, src: '/src/audio-tours/art/tomb-of-sargeras.webp', title: 'Tomb of Sargeras', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gul’dan|Gul'dan)\b/i, src: '/src/audio-tours/art/guldan.webp', title: 'Gul’dan', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kil’jaeden|Kil'jaeden|Deceiver)\b/i, src: '/src/audio-tours/art/kiljaeden.webp', title: 'Kil’jaeden the Deceiver', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Archimonde|Defiler)\b/i, src: '/src/audio-tours/art/archimonde.webp', title: 'Archimonde the Defiler', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tichondrius)\b/i, src: '/src/audio-tours/art/tichondrius.webp', title: 'Tichondrius the Darkener', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Xe’ra|Xe'ra)\b/i, src: '/src/audio-tours/art/xera.webp', title: 'Xe’ra, Prime Naaru', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sword of Sargeras|Gorribal|Azerite|colossal blade|giant blade|Sargeras[’']?s fallen sword)\b/i, src: '/src/audio-tours/art/sword-of-sargeras.webp', title: 'The Sword of Sargeras · Silithus', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(Sargeras|Dark Titan)\b/i, src: '/src/audio-tours/art/sargeras.webp', title: 'Sargeras, the Dark Titan', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Argus the Unmaker)\b/i, src: '/src/audio-tours/art/argus-the-unmaker.webp', title: 'Argus the Unmaker', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Xavius|Emerald Nightmare)\b/i, src: '/src/audio-tours/art/xavius.webp', title: 'Xavius, Nightmare Lord', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Elisande)\b/i, src: '/src/audio-tours/art/elisande.webp', title: 'Grand Magistrix Elisande', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Odyn)\b/i, src: '/src/audio-tours/art/odyn.webp', title: 'Odyn, Prime Designate', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Helya|Helheim)\b/i, src: '/src/audio-tours/art/helya.webp', title: 'Helya', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(G’huun|G'huun|Uldir)\b/i, src: '/src/audio-tours/art/ghuun.webp', title: 'G’huun', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Battle of Dazar’alor|Battle of Dazar'alor)\b/i, src: '/src/audio-tours/art/battle-of-dazaralor.webp', title: 'Battle of Dazar’alor', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Battle for Lordaeron|siege of Lordaeron|gates of Lordaeron|siege towers.*Lordaeron)\b/i, src: '/src/audio-tours/art/battle-for-lordaeron.webp', title: 'The Battle for Lordaeron', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(Queen Azshara|Azshara)\b/i, src: '/src/audio-tours/art/azshara-highborne.webp', title: 'Empress Azshara of Zin-Azshari', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => isHighborneAzshara(ctx) },
  { pattern: /\b(Queen Azshara|Azshara|Eternal Palace)\b/i, src: '/src/audio-tours/art/queen-azshara.webp', title: 'Queen Azshara', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => !isHighborneAzshara(ctx) },
  { pattern: /\b(N’Zoth|N'Zoth|Black Empire)\b/i, src: '/src/audio-tours/art/nzoth.webp', title: 'N’Zoth the Corruptor', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Denathrius|Remornia)\b/i, src: '/src/audio-tours/art/sire-denathrius.webp', title: 'Sire Denathrius', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Castle Nathria)\b/i, src: '/src/audio-tours/art/sire-denathrius.webp', title: 'Castle Nathria', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Pelagos)\b/i, src: '/src/audio-tours/art/pelagos.webp', title: 'Pelagos, the New Arbiter', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(The Primus|Primus)\b/i, src: '/src/audio-tours/art/the-primus.webp', title: 'The Primus', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Zovaal|Banished Jailer|(?<!eternal )Jailer(?! of the Damned)|Sanctum of Domination|Sepulcher)\b/, src: '/src/audio-tours/art/zovaal.webp', title: 'Zovaal, the Jailer', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Raszageth|Storm-Eater)\b/i, src: '/src/audio-tours/art/raszageth.webp', title: 'Raszageth the Storm-Eater', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vault of the Incarnates)\b/i, src: '/src/audio-tours/art/raszageth.webp', title: 'Vault of the Incarnates', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sarkareth|Aberrus)\b/i, src: '/src/audio-tours/art/sarkareth.webp', title: 'Scalecommander Sarkareth', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Merithra)\b/i, src: '/src/audio-tours/art/merithra.webp', title: 'Merithra of the Dream', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\bFyrakk\b/i, src: '/src/audio-tours/art/fyrakk.webp', title: 'Fyrakk the Blazing', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Iridikron)\b/i, src: '/src/audio-tours/art/iridikron.webp', title: 'Iridikron the Stonescaled', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vyranoth)\b/i, src: '/src/audio-tours/art/vyranoth.webp', title: 'Vyranoth the Frozenheart', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Primal Incarnates|Primalists?|Primal Storms?|Incarnates)\b/i, src: '/src/audio-tours/art/primal-incarnates.webp', title: 'The Primal Incarnates', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gallywix|Gallagio)\b/i, src: '/src/audio-tours/art/gallywix.webp', title: 'Chrome King Gallywix', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gazlowe)\b/i, src: '/src/audio-tours/art/gazlowe.webp', title: 'Monte Gazlowe', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Undermine)\b/i, src: '/src/audio-tours/art/undermine.webp', title: 'Undermine', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ansurek|Nerub-ar)\b/i, src: '/src/audio-tours/art/queen-ansurek.webp', title: 'Queen Ansurek', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dimensius|All-Devouring)\b/i, src: '/src/audio-tours/art/dimensius.webp', title: 'Dimensius the All-Devouring', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Xal’atath|Xal'atath|obsidian dagger|black dagger|ancient blade|the blade)\b/i, src: '/src/audio-tours/art/xalatath-blade.webp', title: 'Xal’atath, Blade of the Black Empire', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => isXalatathBladeEra(ctx) },
  { pattern: /\b(Xal’atath|Xal'atath|Dark Heart|shattered Dalaran|fall of Dalaran)\b/i, src: '/src/audio-tours/art/xalatath-dalaran.webp', title: 'Xal’atath & the Shattering of Dalaran', credit: 'WoWCosmos Concept Art', kind: 'concept', allow: ctx => !isXalatathBladeEra(ctx) && !/\bY[’']Shaarj\b/i.test(ctx.sentence || '') && (ctx.stop?.id === 'isle-of-dorn-dark-heart' || /\b(Dark Heart|shatter(?:ed|ing)? Dalaran|fall of Dalaran)\b/.test(ctx.sentence || '')) },
  { pattern: /\b(Xal’atath|Xal'atath|Harbinger|Dark Heart)\b/i, src: '/src/audio-tours/art/xalatath-harbinger-portrait.webp', title: 'Xal’atath, Harbinger of the Void', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !isXalatathBladeEra(ctx) && !/\bY[’']Shaarj\b/i.test(ctx.sentence || '') },

  // ── Tier 2: Core Iconic Heroes, Monarchs, Aspects & Character Sagas ──
  { pattern: /\b(Saurfang)\b/i, src: '/src/audio-tours/art/varok-saurfang.webp', title: 'Varok Saurfang', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Sylvanas|Ranger-General|Banshee|Dark Lady)\b/i, src: '/src/audio-tours/art/sylvanas-ranger-general.webp', title: 'Ranger-General Sylvanas Windrunner', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => isLivingSylvanas(ctx) },
  { pattern: /\b(Sylvanas|Banshee|Dark Lady|shattered sky|crown torn|Helm of Domination|Lich Queen|snapped the helm)\b/i, src: '/src/audio-tours/art/sylvanas-mawsworn.webp', title: 'Mawsworn Sylvanas Windrunner', credit: 'WoWCosmos Concept Art', kind: 'concept', allow: ctx => !isLivingSylvanas(ctx) && SYLVANAS_MAWSWORN_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Sylvanas|Banshee|Dark Lady|Warchief|towering boughs|burning boughs)\b/i, src: '/src/audio-tours/art/sylvanas-warchief.webp', title: 'Warchief Sylvanas · Burning of Teldrassil', credit: 'WoWCosmos Concept Art', kind: 'concept', allow: ctx => !isLivingSylvanas(ctx) && SYLVANAS_WARCHIEF_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Sylvanas|Banshee|Dark Lady)\b/i, src: '/src/audio-tours/art/sylvanas-banshee-queen.webp', title: 'Sylvanas Windrunner, the Banshee Queen', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !isLivingSylvanas(ctx) && !SYLVANAS_MAWSWORN_STOPS.has(ctx.stop?.id) && !SYLVANAS_WARCHIEF_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Frostmourne)\b/i, src: '/src/audio-tours/art/frostmourne-blade.webp', title: 'Frostmourne', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Lich King|Frozen Throne|Helm of Domination)\b/i, src: '/src/audio-tours/art/raid-icecrown-frozen-throne.webp', title: 'The Frozen Throne', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => ctx.stop?.id !== 'tirisfal-golden-heir' && ctx.stop?.id !== 'andorhal-cursed-grain' && ctx.stop?.id !== 'stratholme-culling' && ctx.stop?.id !== 'howling-fjord-landfall' },
  { pattern: /\b(Invincible)\b/i, src: '/src/audio-tours/art/invincible-living.webp', title: 'Invincible, Steed of Lordaeron', credit: 'WoWCosmos Original Art', kind: 'concept', allow: ctx => isPreFallArthas(ctx) },
  { pattern: /\b(Invincible)\b/i, src: '/src/audio-tours/art/invincible.webp', title: 'Invincible', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => !isPreFallArthas(ctx) },
  { pattern: /\b(Anasterian)\b/i, src: '/src/audio-tours/art/anasterian-sunstrider.webp', title: 'King Anasterian Sunstrider', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Antonidas)\b/i, src: '/src/audio-tours/art/antonidas.webp', title: 'Archmage Antonidas', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Uther|Lightbringer)\b/i, src: '/src/audio-tours/art/uther.webp', title: 'Uther in Bastion', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => isShadowlandsEra(ctx) },
  { pattern: /\b(Uther|Lightbringer)\b/i, src: '/src/audio-tours/art/uther-paladin.webp', title: 'Uther the Lightbringer', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !isShadowlandsEra(ctx) },
  { pattern: /\b(Terenas)\b/i, src: '/src/audio-tours/art/terenas.webp', title: 'King Terenas Menethil II', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Mal’Ganis|Mal'Ganis)\b/i, src: '/src/audio-tours/art/malganis.webp', title: 'Mal’Ganis the Dreadlord', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Jaina|Proudmoore|Theramore)\b/i, src: '/src/audio-tours/art/jaina-young-mage.webp', title: 'Young Archmage Jaina Proudmoore', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => isYoungBlondeJaina(ctx) },
  { pattern: /\b(Jaina|Proudmoore|Lord Admiral)\b/i, src: '/src/audio-tours/art/jaina-lord-admiral.webp', title: 'Lord Admiral Jaina Proudmoore', credit: 'WoWCosmos Concept Art', kind: 'concept', allow: ctx => isLordAdmiralJaina(ctx) },
  { pattern: /\b(Jaina|Proudmoore|Theramore)\b/i, src: '/src/audio-tours/art/jaina-proudmoore.webp', title: 'Jaina Proudmoore', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !isYoungBlondeJaina(ctx) && !isLordAdmiralJaina(ctx) },
  { pattern: /\b(Stratholme)\b/i, src: '/src/audio-tours/art/stratholme.webp', title: 'Stratholme', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Arthas|Menethil)\b/i, src: '/src/audio-tours/art/arthas-prince.webp', title: 'Prince Arthas Menethil', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => isPreFallArthas(ctx) },
  { pattern: /\b(Arthas|Menethil|frost-bleached hair)\b/i, src: '/src/audio-tours/art/arthas-death-knight.webp', title: 'Death Knight Arthas Menethil', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !isPreFallArthas(ctx) && isDeathKnightArthas(ctx) },
  { pattern: /\b(Arthas|Menethil)\b/i, src: '/src/audio-tours/art/arthas-lich-king.webp', title: 'Arthas, the Lich King', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !isPreFallArthas(ctx) && !isDeathKnightArthas(ctx) },
  { pattern: /\b(Maiev|Shadowsong)\b/i, src: '/src/audio-tours/art/maiev.webp', title: 'Maiev Shadowsong', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Fel Hammer|Sargerite Keystone|shattered prison world of Mardum)\b/i, src: '/src/audio-tours/art/the-fel-hammer.webp', title: 'The Fel Hammer · Over Mardum', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(Illidan)\b/i, src: '/src/audio-tours/art/illidan-ancient-kaldorei.webp', title: 'Illidan Stormrage of Ancient Kalimdor', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => isAncientKaldoreiIllidan(ctx) },
  { pattern: /\b(Illidan|Betrayer|Demon Hunters?|Illidari)\b/i, src: '/src/audio-tours/art/illidan-stormrage.webp', title: 'Illidan & the Black Temple', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => !isAncientKaldoreiIllidan(ctx) },
  { pattern: /\b(Faerin(?:\s+Lothar)?|Arathi Expedition)\b/i, src: '/src/audio-tours/art/faerin-lothar.webp', title: 'Faerin Lothar', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Anduin Lothar|(?<!Faerin\s)Lothar)\b/i, src: '/src/audio-tours/art/anduin-lothar.webp', title: 'Anduin Lothar', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(King Llane|Llane Wrynn|Llane)\b/i, src: '/src/audio-tours/art/llane-wrynn.webp', title: 'King Llane Wrynn', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Varian Wrynn|King Varian)\b/i, src: '/src/audio-tours/art/varian-wrynn.webp', title: 'King Varian Wrynn', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Prophet Velen|Velen)\b/i, src: '/src/audio-tours/art/velen.webp', title: 'Prophet Velen', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Anduin(?!\s+Lothar\b)|Prince Anduin)\b/i, src: '/src/audio-tours/art/anduin-boy-king.webp', title: 'Young Prince Anduin Wrynn of the Light', credit: 'WoWCosmos Concept Art', kind: 'concept', allow: ctx => ANDUIN_YOUTH_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Anduin(?!\s+Lothar\b)|Kingsmourne|Shalamayne)\b/i, src: '/src/audio-tours/art/anduin-domination.webp', title: 'Mawsworn Anduin Wrynn & Kingsmourne', credit: 'WoWCosmos Concept Art', kind: 'concept', allow: ctx => ANDUIN_DOMINATION_STOPS.has(ctx.stop?.id) || /\bKingsmourne\b/i.test(ctx.sentence || '') },
  { pattern: /\b(Anduin(?!\s+Lothar\b)|Shalamayne|young king|dropped his helm|dome of radiant Light)\b/i, src: '/src/audio-tours/art/anduin-high-king-stormwind.webp', title: 'High King Anduin Wrynn of Stormwind', credit: 'WoWCosmos Concept Art', kind: 'concept', allow: ctx => ANDUIN_HIGH_KING_STORMWIND_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Anduin(?!\s+Lothar\b)|Shalamayne)\b/i, src: '/src/audio-tours/art/anduin-young-king.webp', title: 'King Anduin Wrynn', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => ANDUIN_YOUNG_KING_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Anduin(?!\s+Lothar\b)|Shalamayne)\b/i, src: '/src/audio-tours/art/anduin-wrynn.webp', title: 'Anduin Wrynn', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !ANDUIN_YOUTH_STOPS.has(ctx.stop?.id) && !ANDUIN_YOUNG_KING_STOPS.has(ctx.stop?.id) && !ANDUIN_DOMINATION_STOPS.has(ctx.stop?.id) && !ANDUIN_HIGH_KING_STORMWIND_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Liam Greymane|Liam)\b/i, src: '/src/audio-tours/art/liam-greymane.webp', title: 'Prince Liam Greymane', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Greymane)\b/i, src: '/src/audio-tours/art/genn-greymane.webp', title: 'King Genn Greymane', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Val’kyr|Val'kyr)\b/i, src: '/src/audio-tours/art/valkyr.webp', title: 'The Val’kyr', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sorcerer-Thane Thaurissan|Sorcerer-Thane)\b/i, src: '/src/audio-tours/art/sorcerer-thane-thaurissan.webp', title: 'Sorcerer-Thane Thaurissan', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Modimus Anvilmar|Anvilmar)\b/i, src: '/src/audio-tours/art/modimus-anvilmar.webp', title: 'High King Modimus Anvilmar', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Dagran)\b/i, src: '/src/audio-tours/art/dagran-thaurissan-ii.webp', title: 'Dagran Thaurissan II', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\bMoira(?:\s+Thaurissan)?\b/i, src: '/src/audio-tours/art/moira-thaurissan.webp', title: 'Moira Thaurissan', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Magni|Diamond King|Speaker for Azeroth)\b/i, src: '/src/audio-tours/art/magni-diamond-king.webp', title: 'Magni Bronzebeard, the Diamond King', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => isDiamondMagni(ctx) },
  { pattern: /\b(Magni|Diamond King)\b/i, src: '/src/audio-tours/art/magni-bronzebeard.webp', title: 'Magni Bronzebeard', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !isDiamondMagni(ctx) },
  { pattern: /\b(Brann)\b/i, src: '/src/audio-tours/art/brann-bronzebeard.webp', title: 'Brann Bronzebeard', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Muradin)\b/i, src: '/src/audio-tours/art/muradin-bronzebeard.webp', title: 'Muradin Bronzebeard', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Durotan)\b/i, src: '/src/audio-tours/art/durotan.webp', title: 'Durotan of the Frostwolves', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Draka)\b/i, src: '/src/audio-tours/art/draka.webp', title: 'Baroness Draka', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => isShadowlandsEra(ctx) },
  { pattern: /\b(Blackmoore)\b/i, src: '/src/audio-tours/art/aedelas-blackmoore.webp', title: 'Aedelas Blackmoore', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Taretha)\b/i, src: '/src/audio-tours/art/taretha-foxton.webp', title: 'Taretha Foxton', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Durnholde)\b/i, src: '/src/audio-tours/art/durnholde-keep.webp', title: 'Durnholde Keep', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Cairne)\b/i, src: '/src/audio-tours/art/cairne-bloodhoof.webp', title: 'Cairne Bloodhoof', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\bBaine(?:\s+Bloodhoof)?\b/i, src: '/src/audio-tours/art/baine-bloodhoof.webp', title: 'Baine Bloodhoof', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Aggra)\b/i, src: '/src/audio-tours/art/aggra.webp', title: 'Aggra', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Orgrim)\b/i, src: '/src/audio-tours/art/orgrim-doomhammer.webp', title: 'Orgrim Doomhammer', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Blackhand)\b/i, src: '/src/audio-tours/art/blackhand.webp', title: 'Warlord Blackhand', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Garrosh|Hellscream)\b/i, src: '/src/audio-tours/art/garrosh-hellscream.webp', title: 'Garrosh Hellscream', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Grommash)\b/i, src: '/src/audio-tours/art/grommash-hellscream.webp', title: 'Grommash Hellscream', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vol’jin|Vol'jin|Darkspear)\b/i, src: '/src/audio-tours/art/voljin.webp', title: 'Vol’jin', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Wyrmrest Temple|Wyrmrest)\b/i, src: '/src/audio-tours/art/wyrmrest-temple.webp', title: 'Wyrmrest Temple', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Alexstrasza|Life-Binder)\b/i, src: '/src/audio-tours/art/alexstrasza.webp', title: 'Alexstrasza the Life-Binder', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Thrall|Frostwolf|World-Shaman|Doomhammer)\b/i, src: '/src/audio-tours/art/thrall-warchief.webp', title: 'Warchief Thrall of the New Horde', credit: 'WoWCosmos Concept Art', kind: 'concept', allow: ctx => THRALL_WARCHIEF_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Thrall|Frostwolf|World-Shaman|Doomhammer)\b/i, src: '/src/audio-tours/art/thrall-shaman.webp', title: 'Thrall, the World-Shaman', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !THRALL_EARLY_STOPS.has(ctx.stop?.id) && !THRALL_WARCHIEF_STOPS.has(ctx.stop?.id) && (THRALL_SHAMAN_STOPS.has(ctx.stop?.id) || ctx.stop?.expansion === 'cataclysm') },
  { pattern: /\b(Thrall|Frostwolf|World-Shaman|Doomhammer)\b/i, src: '/src/audio-tours/art/thrall.webp', title: 'Thrall, Son of Frostwolf', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !THRALL_EARLY_STOPS.has(ctx.stop?.id) && !THRALL_WARCHIEF_STOPS.has(ctx.stop?.id) && !THRALL_SHAMAN_STOPS.has(ctx.stop?.id) && ctx.stop?.expansion !== 'cataclysm' },
  { pattern: /\b(Khadgar)\b/i, src: '/src/audio-tours/art/khadgar-young-apprentice.webp', title: 'Apprentice Khadgar', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => isYoungApprenticeKhadgar(ctx) },
  { pattern: /\b(Khadgar)\b/i, src: '/src/audio-tours/art/khadgar.webp', title: 'Archmage Khadgar', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !isYoungApprenticeKhadgar(ctx) },
  { pattern: /\b((?<!Spellbook of )Medivh|raven prophet|the Prophet|raven wings)\b/i, src: '/src/audio-tours/art/medivh-raven-prophet.webp', title: 'Medivh, the Raven Prophet', credit: 'WoWCosmos Concept Art', kind: 'concept', allow: ctx => MEDIVH_RAVEN_STOPS.has(ctx.stop?.id) || /\b(raven prophet|raven wings)\b/i.test(ctx.sentence || '') },
  { pattern: /\b((?<!Spellbook of )Medivh|raven prophet)\b/i, src: '/src/audio-tours/art/medivh-guardian.webp', title: 'Medivh, the Last Guardian', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !MEDIVH_RAVEN_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(the Prophet|Last Guardian)\b/i, src: '/src/audio-tours/art/medivh-guardian.webp', title: 'Medivh, the Last Guardian', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => ctx.tour?.id === 'medivh-last-guardian' && !MEDIVH_RAVEN_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Alleria)\b/i, src: '/src/audio-tours/art/alleria-windrunner.webp', title: 'Alleria Windrunner', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Turalyon)\b/i, src: '/src/audio-tours/art/turalyon.webp', title: 'High Exarch Turalyon', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Malfurion)\b/i, src: '/src/audio-tours/art/malfurion-stormrage.webp', title: 'Malfurion Stormrage', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Tyrande|Whisperwind)\b/i, src: '/src/audio-tours/art/tyrande-whisperwind.webp', title: 'Tyrande Whisperwind', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Cenarius)\b/i, src: '/src/audio-tours/art/cenarius.webp', title: 'Cenarius, Lord of the Forest', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Malygos|Nexus)\b/i, src: '/src/audio-tours/art/malygos.webp', title: 'Malygos the Spell-Weaver', credit: 'Blizzard Entertainment', kind: 'concept', allow: ({ tour }) => tour?.id !== 'raid-karazhan' && tour?.id !== 'medivh-last-guardian' },
  { pattern: /\b(Ysera)\b/i, src: '/src/audio-tours/art/ysera.webp', title: 'Ysera the Dreamer', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nozdormu)\b/i, src: '/src/audio-tours/art/nozdormu.webp', title: 'Nozdormu the Timeless One', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kalecgos)\b/i, src: '/src/audio-tours/art/kalecgos.webp', title: 'Kalecgos', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Wrathion)\b/i, src: '/src/audio-tours/art/wrathion.webp', title: 'Wrathion, the Black Prince', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Lor’themar|Lor'themar)\b/i, src: '/src/audio-tours/art/lorthemar-theron.webp', title: 'Lor’themar Theron', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Liadrin)\b/i, src: '/src/audio-tours/art/lady-liadrin.webp', title: 'Lady Liadrin', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Yrel)\b/i, src: '/src/audio-tours/art/yrel.webp', title: 'Exarch Yrel', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Thalyssra|Nightfallen|Nighthold)\b/i, src: '/src/audio-tours/art/thalyssra.webp', title: 'First Arcanist Thalyssra', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Bwonsamdi)\b/i, src: '/src/audio-tours/art/bwonsamdi.webp', title: 'Bwonsamdi, Loa of Death', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Rastakhan)\b/i, src: '/src/audio-tours/art/rastakhan.webp', title: 'King Rastakhan', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Talanji)\b/i, src: '/src/audio-tours/art/talanji.webp', title: 'Queen Talanji', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Therazane|Stonemother)\b/i, src: '/src/audio-tours/art/therazane.webp', title: 'Therazane the Stonemother', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Taran Zhu|Shado-Pan)\b/i, src: '/src/audio-tours/art/taran-zhu.webp', title: 'Taran Zhu of the Shado-Pan', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Shaohao)\b/i, src: '/src/audio-tours/art/emperor-shaohao.webp', title: 'Emperor Shaohao', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Locus-Walker)\b/i, src: '/src/audio-tours/art/locus-walker.webp', title: 'Locus-Walker', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(A’dal|A'dal|Sha’tar|Sha'tar)\b/i, src: '/src/audio-tours/art/adal.webp', title: 'A’dal of the Sha’tar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ohn’ahra|Ohn'ahra)\b/i, src: '/src/audio-tours/art/ohnahra.webp', title: 'Ohn’ahra, Wind-Spirit', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Maruuk|Centaur)\b/i, src: '/src/audio-tours/art/maruuk-centaur.webp', title: 'Maruuk Centaur', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Zul’jin|Zul'jin)\b/i, src: '/src/audio-tours/art/zuljin.webp', title: 'Zul’jin of the Amani', credit: 'Blizzard Entertainment', kind: 'character' },

  // ── Tier 3: Iconic Landmarks, Raids, Cities, Zones & Planes ─────────
  { pattern: /\b(Teldrassil|War of the Thorns)\b/i, src: '/src/audio-tours/art/teldrassil.webp', title: 'Teldrassil', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dark Portal)\b/i, src: '/src/audio-tours/art/dark-portal.webp', title: 'The Dark Portal', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Black Morass)\b/i, src: '/src/audio-tours/art/black-morass.webp', title: 'The Black Morass', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Well of Eternity)\b/i, src: '/src/audio-tours/art/well-of-eternity.webp', title: 'The Well of Eternity', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nordrassil|Mount Hyjal)\b/i, src: '/src/audio-tours/art/nordrassil.webp', title: 'Nordrassil & Mount Hyjal', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Amirdrassil|Bel’ameth|Bel'ameth)\b/i, src: '/src/audio-tours/art/amirdrassil.webp', title: 'Amirdrassil', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Beledar)\b/i, src: '/src/audio-tours/art/beledar.webp', title: 'Beledar, the Shifting Star', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Mereldar|Arathi)\b/i, src: '/src/audio-tours/art/mereldar.webp', title: 'Mereldar & the Arathi', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ringing Deeps|Machine Speakers)\b/i, src: '/src/audio-tours/art/ringing-deeps.webp', title: 'The Ringing Deeps', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Azj-Kahet|Nerub-ar|Ansurek)\b/i, src: '/src/audio-tours/art/azj-kahet.webp', title: 'Azj-Kahet', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dornogal|Coreway)\b/i, src: '/src/audio-tours/art/dornogal.webp', title: 'Dornogal', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tyrhold)\b/i, src: '/src/audio-tours/art/tyrhold.webp', title: 'Tyrhold', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Valdrakken)\b/i, src: '/src/audio-tours/art/valdrakken.webp', title: 'Valdrakken', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Azure Span|Blue Dragonflight|tuskarr)\b/i, src: '/src/audio-tours/art/azure-span.webp', title: 'The Azure Span', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Blackrock Mountain|Blackrock Foundry)\b/i, src: '/src/audio-tours/art/blackrock-mountain.webp', title: 'Blackrock Mountain', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Karazhan)\b/i, src: '/src/audio-tours/art/karazhan.webp', title: 'Karazhan', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Black Temple|Karabor)\b/i, src: '/src/audio-tours/art/raid-black-temple-illidan.webp', title: 'The Black Temple', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sunwell Plateau)\b/i, src: '/src/audio-tours/art/raid-march-queldanas-sunwell.webp', title: 'Sunwell Plateau', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Zul’Aman|Zul'Aman|Amani)\b/i, src: '/src/lore-zulaman.webp', title: 'Zul’Aman', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sunwell|Silvermoon)\b/i, src: '/src/lore-silvermoon.webp', title: 'Silvermoon & the Sunwell', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Icecrown Citadel|Icecrown)\b/i, src: '/src/audio-tours/art/icecrown-citadel.webp', title: 'Icecrown Citadel', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Antorus|Burning Throne|Pantheon)\b/i, src: '/src/audio-tours/art/argus-the-unmaker.webp', title: 'Antorus, the Burning Throne', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dazar’alor|Dazar'alor|Zuldazar)\b/i, src: '/src/audio-tours/art/dazaralor.webp', title: 'Dazar’alor', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Boralus|Tiragarde|Kul Tiras)\b/i, src: '/src/audio-tours/art/boralus.webp', title: 'Boralus, Kul Tiras', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Drustvar|Heartsbane|Drust)\b/i, src: '/src/audio-tours/art/drustvar.webp', title: 'Drustvar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Stormsong|Tidesages?)\b/i, src: '/src/audio-tours/art/stormsong-valley.webp', title: 'Stormsong Valley', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nazmir)\b/i, src: '/src/audio-tours/art/nazmir.webp', title: 'Nazmir', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vol’dun|Vol'dun|Vulpera|Sethrak)\b/i, src: '/src/audio-tours/art/voldun.webp', title: 'Vol’dun', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nazjatar)\b/i, src: '/src/audio-tours/art/queen-azshara.webp', title: 'Nazjatar & the Eternal Palace', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ny’alotha|Ny'alotha|Waking City)\b/i, src: '/src/audio-tours/art/nyalotha.webp', title: 'Ny’alotha, the Waking City', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dalaran)\b/i, src: '/src/audio-tours/art/dalaran.webp', title: 'Dalaran', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => ctx.stop?.id !== 'dalaran-sandcastle' },
  { pattern: /\b(Suramar|Nightwell)\b/i, src: '/src/audio-tours/art/suramar.webp', title: 'Suramar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Azsuna|Farondis)\b/i, src: '/src/audio-tours/art/azsuna.webp', title: 'Azsuna', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Zangarmarsh)\b/i, src: '/src/audio-tours/art/zangarmarsh.webp', title: 'Zangarmarsh', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Shattrath|Aldor|Scryers)\b/i, src: '/src/audio-tours/art/shattrath-city.webp', title: 'Shattrath City', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Auchindoun|Terokkar)\b/i, src: '/src/audio-tours/art/oshugun.webp', title: 'Auchindoun & Terokkar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Oshu’gun|Oshu'gun)\b/i, src: '/src/audio-tours/art/oshugun.webp', title: 'Oshu’gun', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nagrand)\b/i, src: '/src/audio-tours/art/nagrand.webp', title: 'Nagrand', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vrykul)\b/i, src: '/src/audio-tours/art/vrykul.webp', title: 'The Vrykul', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Coldarra|Borean Tundra)\b/i, src: '/src/audio-tours/art/coldarra.webp', title: 'Coldarra & Borean Tundra', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Grizzly Hills|Vordrassil)\b/i, src: '/src/audio-tours/art/grizzly-hills.webp', title: 'Grizzly Hills', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Valley of the Four Winds|Four Winds|Stormstout)\b/i, src: '/src/audio-tours/art/valley-of-the-four-winds.webp', title: 'Valley of the Four Winds', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Townlong|Serpent’s Spine|Serpent's Spine)\b/i, src: '/src/audio-tours/art/townlong-steppes.webp', title: 'Townlong Steppes', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ashenvale|Moonwell|Sentinels)\b/i, src: '/src/audio-tours/art/ashenvale.webp', title: 'Ashenvale', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Elwynn|Northshire|Goldshire)\b/i, src: '/src/audio-tours/art/elwynn-forest.webp', title: 'Elwynn Forest', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tirisfal)\b/i, src: '/src/audio-tours/art/tirisfal-golden-lordaeron.webp', title: 'Tirisfal Glades · Kingdom of Lordaeron', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => PRE_PLAGUE_TIRISFAL_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Tirisfal)\b/i, src: '/src/audio-tours/art/tirisfal-glades.webp', title: 'Tirisfal Glades', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => !PRE_PLAGUE_TIRISFAL_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Eredath|Mac’Aree|Mac'Aree)\b/i, src: '/src/argus-skybox.webp', title: 'Eredath, Argus', credit: 'WoWCosmos Atlas', kind: 'concept' },
  { pattern: /\b(Telogrus)\b/i, src: '/src/audio-tours/art/telogrus-rift.webp', title: 'Telogrus Rift', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Firelands|Sulfuron Keep)\b/i, src: '/src/elemental-firelands.webp', title: 'The Firelands', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vashj’ir|Vashj'ir|Throne of the Tides)\b/i, src: '/src/elemental-throne-of-the-tides.webp', title: 'Throne of the Tides', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Skywall|Al’Akir|Al'Akir|Vortex Pinnacle)\b/i, src: '/src/elemental-throne-of-the-four-winds.webp', title: 'Skywall & Throne of the Four Winds', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Deepholm|World Pillar)\b/i, src: '/src/deepholm-chart.webp', title: 'Deepholm', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Elemental Planes?|elemental rifts?|elemental princes?)\b/i, src: '/src/audio-tours/art/elemental-plane.webp', title: 'The Elemental Planes', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Oribos|Arbiter)\b/i, src: '/src/shadowlands-oribos.webp', title: 'Oribos, the Eternal City', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Bastion|Kyrian)\b/i, src: '/src/shadowlands-bastion.webp', title: 'Bastion', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Maldraxxus|Necrolords?)\b/i, src: '/src/shadowlands-maldraxxus.webp', title: 'Maldraxxus', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ardenweald|Winter Queen)\b/i, src: '/src/shadowlands-ardenweald.webp', title: 'Ardenweald', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Revendreth|Renathal)\b/i, src: '/src/shadowlands-revendreth.webp', title: 'Revendreth', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Zereth Mortis|First Ones)\b/i, src: '/src/shadowlands-zereth.webp', title: 'Zereth Mortis', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Korthia)\b/i, src: '/src/shadowlands-korthia.webp', title: 'Korthia, City of Secrets', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(The Maw|Torghast|Mawsworn)\b/i, src: '/src/shadowlands-maw.webp', title: 'The Maw & Torghast', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Searing Gorge|Redridge Mountains|Burning Steppes|sundered mountains)\b/i, src: '/src/audio-tours/art/searing-gorge.webp', title: 'Shattering of the Redridge · Searing Gorge', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(Grim Batol|Modgud|Twilight Highlands)\b/i, src: '/src/audio-tours/art/grim-batol.webp', title: 'Grim Batol · Curse of Modgud', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(Tempest Keep|Netherstorm|Eye of Tempest Keep)\b/i, src: '/src/audio-tours/art/tempest-keep.webp', title: 'Tempest Keep · Netherstorm', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(Vindicaar|starship|Exodar|Army of the Light)\b/i, src: '/src/audio-tours/art/the-vindicaar.webp', title: 'The Vindicaar · Dimensional Starship of the Light', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(Voidstorm|Predacea)\b/i, src: '/src/lore-voidstorm.webp', title: 'The Voidstorm', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gilneas|Worgen)\b/i, src: '/src/audio-tours/art/gilneas.webp', title: 'Gilneas', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Quel’Thalas|Quel'Thalas|Eversong|Dead Scar)\b/i, src: '/src/lore-eversong.webp', title: 'Eversong Woods', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ironforge|Dun Morogh|Khaz Modan)\b/i, src: '/src/audio-tours/art/ironforge.webp', title: 'Ironforge, Mountain Fortress', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Wildhammer|Hinterlands|Aerie Peak|gryphons?)\b/i, src: '/src/lore-hinterlands.webp', title: 'The Hinterlands', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Harandar|Haranir)\b/i, src: '/src/lore-harandar.webp', title: 'Harandar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(K’aresh|K'aresh|Ethereal)\b/i, src: '/src/lore-karesh.webp', title: 'K’aresh', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tazavesh)\b/i, src: '/src/lore-tazavesh.webp', title: 'Tazavesh', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nihilam|Doom World)\b/i, src: '/src/world-surface-nihilam.webp', title: 'Nihilam, the Doom World', credit: 'WoWCosmos Atlas', kind: 'concept' },
  { pattern: /\b(Xoroth)\b/i, src: '/src/world-surface-xoroth.webp', title: 'Xoroth', credit: 'WoWCosmos Atlas', kind: 'concept' },
  { pattern: /\b(Xerrath)\b/i, src: '/src/world-surface-xerrath.webp', title: 'Xerrath', credit: 'WoWCosmos Atlas', kind: 'concept' },
  { pattern: /\b(Elunaria)\b/i, src: '/src/world-surface-elunaria.webp', title: 'Elunaria, Eonar’s Sanctuary', credit: 'WoWCosmos Atlas', kind: 'concept' },
  { pattern: /\b(Netherlight Temple)\b/i, src: '/src/world-surface-netherlight-temple.webp', title: 'Netherlight Temple', credit: 'WoWCosmos Atlas', kind: 'concept' },
  { pattern: /\b(Aldrachi|Toranaar)\b/i, src: '/src/world-surface-unnamed-aldrachi-world.webp', title: 'The Aldrachi Homeworld', credit: 'WoWCosmos Atlas', kind: 'concept' },
  { pattern: /\b(Murmur)\b/i, src: '/src/world-surface-unnamed-murmur-world.webp', title: 'World Shattered by Murmur', credit: 'WoWCosmos Atlas', kind: 'concept' },
  { pattern: /\b(Seat of the Pantheon)\b/i, src: '/src/seat-of-the-pantheon-map.webp', title: 'Seat of the Pantheon', credit: 'WoWCosmos Atlas', kind: 'concept' },

  // ── Tier 4: Major Capitals & Continent / Expansion Fallbacks ────────
  { pattern: /\b(Deadwind Pass|ghostly ballrooms|mad opera)\b/i, src: '/src/audio-tours/art/karazhan.webp', title: 'Karazhan', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Yojamba|Zandalari)\b/i, src: '/src/audio-tours/art/dazaralor.webp', title: 'Zandalar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Blasted Lands)\b/i, src: '/src/audio-tours/art/dark-portal.webp', title: 'The Dark Portal', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tanaan|Hellfire Peninsula)\b/i, src: '/src/audio-tours/art/stair-of-destiny.webp', title: 'Hellfire Peninsula', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dread Wastes|kypari|mantid)\b/i, src: '/src/audio-tours/art/dread-wastes.webp', title: 'Dread Wastes, Pandaria', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Divine Bell|Sha of Hatred)\b/i, src: '/src/audio-tours/art/sha-of-doubt.webp', title: 'The Sha of Pandaria', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Waking Shores|Obsidian Citadel)\b/i, src: '/src/audio-tours/art/waking-shores.webp', title: 'The Waking Shores', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Forgotten Shore|First Legion)\b/i, src: '/src/audio-tours/art/arthas-burning-ships.webp', title: 'Arthas Burning the Fleet · Northrend', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(gilded plains|Four Covenants|afterlife)\b/i, src: '/src/shadowlands-oribos.webp', title: 'The Shadowlands', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Fel Hammer|Sargerite|command ship)\b/i, src: '/src/audio-tours/art/the-fel-hammer.webp', title: 'The Fel Hammer · Over Mardum', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(Mardum)\b/i, src: '/src/audio-tours/art/mardum.webp', title: 'Mardum & the Illidari', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Worldsoul Saga|encroaching Void|Voidspire)\b/i, src: '/src/audio-tours/art/raid-voidspire-cosmos.webp', title: 'The Worldsoul Saga', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(sunlit marble causeway|Sunwell’s waters|Sunwell's waters|circular cathedral of the Sunwell|eclipse above Quel’Thalas)\b/i, src: '/src/audio-tours/art/raid-march-queldanas-sunwell.webp', title: 'The Sunwell · Isle of Quel’Danas', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Stormwind)\b/i, src: '/src/audio-tours/art/stormwind-city.webp', title: 'Stormwind City', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Orgrimmar)\b/i, src: '/src/audio-tours/art/orgrimmar.webp', title: 'Orgrimmar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Undercity|Forsaken(?!\s+blight\b))\b/i, src: '/src/audio-tours/art/undercity.webp', title: 'The Undercity', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Plaguelands|Andorhal)\b/i, src: '/src/lore-eastern-plaguelands.webp', title: 'Plaguelands of Lordaeron', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dragon Isles|Aspects)\b/i, src: '/src/audio-tours/art/dragon-isles.webp', title: 'The Dragon Isles', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Outland|Draenor|Hellfire)\b/i, src: '/src/lore-hellfire-peninsula.webp', title: 'Beyond the Dark Portal', credit: 'Blizzard Entertainment', kind: 'concept', allow: ({ tour, stop }) => tour?.id !== 'raid-blackrock-foundry' && tour?.id !== 'raid-hellfire-citadel' && stop?.expansion !== 'warlords' },
  { pattern: /\b(Sundering|Maelstrom)\b/i, src: '/src/audio-tours/art/maelstrom.webp', title: 'The Maelstrom', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Shadowlands)\b/i, src: '/src/shadowlands-oribos.webp', title: 'The Shadowlands', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => !PRE_SHADOWLANDS_BFA_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Jade Forest|Serpent’s Heart|Serpent's Heart|Parted Mists)\b/i, src: '/src/audio-tours/art/jade-forest.webp', title: 'The Jade Forest · Pandaria', credit: 'WoWCosmos Concept Art', kind: 'concept' },
  { pattern: /\b(Pandaria|Vale of Eternal Blossoms)\b/i, src: '/src/audio-tours/art/pandaria-vale.webp', title: 'Pandaria · Vale of Eternal Blossoms', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Khaz Algar|Hallowfall|Radiant Song|Earthen(?!\s+Ring\b))\b/i, src: '/src/audio-tours/art/dornogal.webp', title: 'Khaz Algar', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => ctx.stop?.id !== 'ironforge-diamond-king' },
  { pattern: /\b(Northrend|Storm Peaks|Dragonblight|Howling Fjord)\b/i, src: '/src/audio-tours/art/wyrmrest-temple.webp', title: 'Northrend', credit: 'Blizzard Entertainment', kind: 'concept', allow: ctx => !PRE_NORTHREND_STOPS.has(ctx.stop?.id) },
];

// Curated companion Warcraft books for every audio tour (shown in bottom-right 3D Companion Book & End-of-Tour recommendations).
export const tourRecommendedBooks = {
  'arthas-menethil': [
    { id: 'arthas-rise-of-the-lich-king', title: 'Arthas: Rise of the Lich King' },
    { id: 'chronicle-volume-3', title: 'World of Warcraft: Chronicle Volume 3' },
  ],
  'bronzebeard-legacy': [
    { id: 'exploring-azeroth-northrend', title: 'Exploring Azeroth: Northrend' },
    { id: 'the-shattering', title: 'The Shattering: Prelude to Cataclysm' },
  ],
  'sylvanas-windrunner': [
    { id: 'sylvanas', title: 'Sylvanas' },
    { id: 'before-the-storm', title: 'Before the Storm' },
  ],
  'thrall-son-of-frostwolf': [
    { id: 'lord-of-the-clans', title: 'Lord of the Clans' },
    { id: 'thrall-twilight-of-the-aspects', title: 'Thrall: Twilight of the Aspects' },
  ],
  'anduin-wrynn': [
    { id: 'before-the-storm', title: 'Before the Storm' },
    { id: 'the-voices-within', title: 'The Voices Within' },
  ],
  'illidan-stormrage': [
    { id: 'illidan', title: 'Illidan' },
    { id: 'the-well-of-eternity', title: 'The Well of Eternity' },
  ],
  'fall-of-lordaeron': [
    { id: 'arthas-rise-of-the-lich-king', title: 'Arthas: Rise of the Lich King' },
    { id: 'ashbringer', title: 'Ashbringer' },
  ],
  'ancient-kalimdor': [
    { id: 'the-well-of-eternity', title: 'The Well of Eternity' },
    { id: 'the-sundering', title: 'The Sundering' },
  ],
  'stormwind-first-war': [
    { id: 'the-last-guardian', title: 'The Last Guardian' },
    { id: 'chronicle-volume-2', title: 'World of Warcraft: Chronicle Volume 2' },
  ],
  'shattered-outland': [
    { id: 'beyond-the-dark-portal', title: 'Beyond the Dark Portal' },
    { id: 'rise-of-the-horde', title: 'Rise of the Horde' },
  ],
  'northrend-frozen-roof': [
    { id: 'exploring-azeroth-northrend', title: 'Exploring Azeroth: Northrend' },
    { id: 'chronicle-volume-3', title: 'World of Warcraft: Chronicle Volume 3' },
  ],
  'pandaria-mists': [
    { id: 'exploring-azeroth-pandaria', title: 'Exploring Azeroth: Pandaria' },
    { id: 'war-crimes', title: 'War Crimes' },
  ],
  'broken-isles-legion': [
    { id: 'exploring-azeroth-islands-and-isles', title: 'Exploring Azeroth: Islands and Isles' },
    { id: 'chronicle-volume-4', title: 'World of Warcraft: Chronicle Volume 4' },
  ],
  'great-sea-empires': [
    { id: 'exploring-azeroth-islands-and-isles', title: 'Exploring Azeroth: Islands and Isles' },
    { id: 'shadows-rising', title: 'Shadows Rising' },
  ],
  'dragon-isles-awakening': [
    { id: 'the-dragonflight-codex', title: 'The Dragonflight Codex' },
    { id: 'war-of-the-scaleborn', title: 'War of the Scaleborn' },
  ],
  'khaz-algar-worldsoul': [
    { id: 'crossroads-the-war-within-anthology', title: 'Crossroads: The War Within' },
    { id: 'the-voices-within', title: 'The Voices Within' },
  ],
  'realms-of-death-and-elements': [
    { id: 'grimoire-of-the-shadowlands-and-beyond', title: 'Grimoire of the Shadowlands' },
    { id: 'sylvanas', title: 'Sylvanas' },
  ],
  'great-dark-beyond': [
    { id: 'chronicle-volume-1', title: 'World of Warcraft: Chronicle Volume 1' },
    { id: 'chronicle-volume-4', title: 'World of Warcraft: Chronicle Volume 4' },
  ],
  'expansion-classic': [
    { id: 'chronicle-volume-3', title: 'World of Warcraft: Chronicle Volume 3' },
    { id: 'cycle-of-hatred', title: 'Cycle of Hatred' },
  ],
  'expansion-burning-crusade': [
    { id: 'beyond-the-dark-portal', title: 'Beyond the Dark Portal' },
    { id: 'illidan', title: 'Illidan' },
  ],
  'expansion-wrath': [
    { id: 'arthas-rise-of-the-lich-king', title: 'Arthas: Rise of the Lich King' },
    { id: 'exploring-azeroth-northrend', title: 'Exploring Azeroth: Northrend' },
  ],
  'expansion-cataclysm': [
    { id: 'the-shattering', title: 'The Shattering: Prelude to Cataclysm' },
    { id: 'thrall-twilight-of-the-aspects', title: 'Thrall: Twilight of the Aspects' },
  ],
  'expansion-mists': [
    { id: 'jaina-proudmoore-tides-of-war', title: 'Jaina Proudmoore: Tides of War' },
    { id: 'war-crimes', title: 'War Crimes' },
  ],
  'expansion-warlords': [
    { id: 'rise-of-the-horde', title: 'Rise of the Horde' },
    { id: 'chronicle-volume-2', title: 'World of Warcraft: Chronicle Volume 2' },
  ],
  'expansion-legion': [
    { id: 'illidan', title: 'Illidan' },
    { id: 'chronicle-volume-4', title: 'World of Warcraft: Chronicle Volume 4' },
  ],
  'expansion-battle-for-azeroth': [
    { id: 'before-the-storm', title: 'Before the Storm' },
    { id: 'exploring-azeroth-islands-and-isles', title: 'Exploring Azeroth: Islands and Isles' },
  ],
  'expansion-shadowlands': [
    { id: 'shadows-rising', title: 'Shadows Rising' },
    { id: 'grimoire-of-the-shadowlands-and-beyond', title: 'Grimoire of the Shadowlands' },
  ],
  'expansion-dragonflight': [
    { id: 'the-dragonflight-codex', title: 'The Dragonflight Codex' },
    { id: 'war-of-the-scaleborn', title: 'War of the Scaleborn' },
  ],
  'expansion-the-war-within': [
    { id: 'crossroads-the-war-within-anthology', title: 'Crossroads: The War Within' },
    { id: 'the-voices-within', title: 'The Voices Within' },
  ],
  'expansion-midnight': [
    { id: 'blood-ties', title: 'Blood Ties' },
    { id: 'the-voices-within', title: 'The Voices Within' },
  ],
  "jaina-proudmoore": [
    { id: "jaina-proudmoore-tides-of-war", title: "Jaina Proudmoore: Tides of War" },
    { id: "arthas-rise-of-the-lich-king", title: "Arthas: Rise of the Lich King" },
  ],
  "medivh-last-guardian": [
    { id: "the-last-guardian", title: "The Last Guardian" },
    { id: "chronicle-volume-2", title: "World of Warcraft: Chronicle Volume 2" },
  ],
  "queen-azshara": [
    { id: "the-well-of-eternity", title: "The Well of Eternity" },
    { id: "the-sundering", title: "The Sundering" },
  ],
  "deathwing-earth-warder": [
    { id: "day-of-the-dragon", title: "Day of the Dragon" },
    { id: "thrall-twilight-of-the-aspects", title: "Thrall: Twilight of the Aspects" },
  ],
  "kaelthas-sunstrider": [
    { id: "chronicle-volume-3", title: "World of Warcraft: Chronicle Volume 3" },
    { id: "illidan", title: "Illidan" },
  ],
  "xalatath-harbinger": [
    { id: "the-voices-within", title: "The Voices Within" },
    { id: "crossroads-the-war-within-anthology", title: "Crossroads: The War Within Anthology" },
  ],
  "sargeras-burning-crusade": [
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
    { id: "illidan", title: "Illidan" },
  ],
  "titan-pantheon-facilities": [
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
    { id: "dawn-of-the-aspects", title: "Dawn of the Aspects" },
  ],
  "elemental-lords-planes": [
    { id: "the-shattering", title: "The Shattering: Prelude to Cataclysm" },
    { id: "war-of-the-scaleborn", title: "War of the Scaleborn" },
  ],
  "cosmic-void": [
    { id: "blood-ties", title: "Blood Ties" },
    { id: "the-voices-within", title: "The Voices Within" },
  ],
  "old-gods-black-empire": [
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
    { id: "chronicle-volume-4", title: "World of Warcraft: Chronicle Volume 4" },
  ],
  "war-of-the-three-hammers": [
    { id: "exploring-azeroth-eastern-kingdoms", title: "Exploring Azeroth: The Eastern Kingdoms" },
    { id: "the-shattering", title: "The Shattering: Prelude to Cataclysm" },
  ],
  'raid-molten-core': [
    { id: "chronicle-volume-3", title: "World of Warcraft: Chronicle Volume 3" },
    { id: "exploring-azeroth-eastern-kingdoms", title: "Exploring Azeroth: The Eastern Kingdoms" },
  ],
  'raid-blackwing-lair': [
    { id: "day-of-the-dragon", title: "Day of the Dragon" },
    { id: "chronicle-volume-3", title: "World of Warcraft: Chronicle Volume 3" },
  ],
  'raid-temple-of-ahnqiraj': [
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
    { id: "chronicle-volume-3", title: "World of Warcraft: Chronicle Volume 3" },
  ],
  'raid-karazhan': [
    { id: "the-last-guardian", title: "The Last Guardian" },
    { id: "chronicle-volume-2", title: "World of Warcraft: Chronicle Volume 2" },
  ],
  'raid-black-temple': [
    { id: "illidan", title: "Illidan" },
    { id: "beyond-the-dark-portal", title: "Beyond the Dark Portal" },
  ],
  'raid-sunwell-plateau': [
    { id: "chronicle-volume-3", title: "World of Warcraft: Chronicle Volume 3" },
    { id: "illidan", title: "Illidan" },
  ],
  'raid-naxxramas': [
    { id: "arthas-rise-of-the-lich-king", title: "Arthas: Rise of the Lich King" },
    { id: "ashbringer", title: "Ashbringer" },
  ],
  'raid-ulduar': [
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
    { id: "exploring-azeroth-northrend", title: "Exploring Azeroth: Northrend" },
  ],
  'raid-icecrown-citadel': [
    { id: "arthas-rise-of-the-lich-king", title: "Arthas: Rise of the Lich King" },
    { id: "exploring-azeroth-northrend", title: "Exploring Azeroth: Northrend" },
  ],
  'raid-firelands': [
    { id: "the-shattering", title: "The Shattering: Prelude to Cataclysm" },
    { id: "stormrage", title: "Stormrage" },
  ],
  'raid-dragon-soul': [
    { id: "thrall-twilight-of-the-aspects", title: "Thrall: Twilight of the Aspects" },
    { id: "dawn-of-the-aspects", title: "Dawn of the Aspects" },
  ],
  'raid-throne-of-thunder': [
    { id: "exploring-azeroth-pandaria", title: "Exploring Azeroth: Pandaria" },
    { id: "chronicle-volume-4", title: "World of Warcraft: Chronicle Volume 4" },
  ],
  'raid-siege-of-orgrimmar': [
    { id: "war-crimes", title: "War Crimes" },
    { id: "jaina-proudmoore-tides-of-war", title: "Jaina Proudmoore: Tides of War" },
  ],
  'raid-blackrock-foundry': [
    { id: "rise-of-the-horde", title: "Rise of the Horde" },
    { id: "chronicle-volume-4", title: "World of Warcraft: Chronicle Volume 4" },
  ],
  'raid-hellfire-citadel': [
    { id: "rise-of-the-horde", title: "Rise of the Horde" },
    { id: "illidan", title: "Illidan" },
  ],
  'raid-the-nighthold': [
    { id: "the-well-of-eternity", title: "The Well of Eternity" },
    { id: "chronicle-volume-4", title: "World of Warcraft: Chronicle Volume 4" },
  ],
  'raid-tomb-of-sargeras': [
    { id: "the-last-guardian", title: "The Last Guardian" },
    { id: "illidan", title: "Illidan" },
  ],
  'raid-antorus': [
    { id: "illidan", title: "Illidan" },
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
  ],
  'raid-the-eternal-palace': [
    { id: "the-well-of-eternity", title: "The Well of Eternity" },
    { id: "the-sundering", title: "The Sundering" },
  ],
  'raid-nyalotha': [
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
    { id: "shadows-rising", title: "Shadows Rising" },
  ],
  'raid-castle-nathria': [
    { id: "grimoire-of-the-shadowlands-and-beyond", title: "Grimoire of the Shadowlands" },
    { id: "sylvanas", title: "Sylvanas" },
  ],
  'raid-sepulcher': [
    { id: "sylvanas", title: "Sylvanas" },
    { id: "grimoire-of-the-shadowlands-and-beyond", title: "Grimoire of the Shadowlands" },
  ],
  'raid-amirdrassil': [
    { id: "war-of-the-scaleborn", title: "War of the Scaleborn" },
    { id: "the-dragonflight-codex", title: "The Dragonflight Codex" },
  ],
  'raid-nerub-ar-palace': [
    { id: "crossroads-the-war-within-anthology", title: "Crossroads: The War Within" },
    { id: "the-voices-within", title: "The Voices Within" },
  ],
  'raid-the-voidspire': [
    { id: "blood-ties", title: "Blood Ties" },
    { id: "the-voices-within", title: "The Voices Within" },
  ],
  'raid-march-on-queldanas': [
    { id: "blood-ties", title: "Blood Ties" },
    { id: "chronicle-volume-3", title: "World of Warcraft: Chronicle Volume 3" },
  ],
  'raid-blackrock-depths': [
    { id: "exploring-azeroth-eastern-kingdoms", title: "Exploring Azeroth: The Eastern Kingdoms" },
    { id: "the-shattering", title: "The Shattering: Prelude to Cataclysm" },
  ],
  'raid-zulgurub': [
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
    { id: "exploring-azeroth-eastern-kingdoms", title: "Exploring Azeroth: The Eastern Kingdoms" },
  ],
  'raid-serpentshrine-cavern': [
    { id: "illidan", title: "Illidan" },
    { id: "chronicle-volume-3", title: "World of Warcraft: Chronicle Volume 3" },
  ],
  'raid-the-eye': [
    { id: "illidan", title: "Illidan" },
    { id: "sunwell-ultimate-edition", title: "Warcraft: The Sunwell Trilogy" },
  ],
  'raid-battle-for-mount-hyjal': [
    { id: "chronicle-volume-3", title: "World of Warcraft: Chronicle Volume 3" },
    { id: "the-sundering", title: "The Sundering" },
  ],
  'raid-zulaman': [
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
    { id: "exploring-azeroth-eastern-kingdoms", title: "Exploring Azeroth: The Eastern Kingdoms" },
  ],
  'raid-trial-of-the-crusader': [
    { id: "arthas-rise-of-the-lich-king", title: "Arthas: Rise of the Lich King" },
    { id: "exploring-azeroth-northrend", title: "Exploring Azeroth: Northrend" },
  ],
  'raid-blackwing-descent': [
    { id: "the-shattering", title: "The Shattering: Prelude to Cataclysm" },
    { id: "thrall-twilight-of-the-aspects", title: "Thrall: Twilight of the Aspects" },
  ],
  'raid-the-bastion-of-twilight': [
    { id: "night-of-the-dragon", title: "Night of the Dragon" },
    { id: "thrall-twilight-of-the-aspects", title: "Thrall: Twilight of the Aspects" },
  ],
  'raid-mogushan-vaults': [
    { id: "exploring-azeroth-pandaria", title: "Exploring Azeroth: Pandaria" },
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
  ],
  'raid-highmaul': [
    { id: "chronicle-volume-2", title: "World of Warcraft: Chronicle Volume 2" },
    { id: "rise-of-the-horde", title: "Rise of the Horde" },
  ],
  'raid-the-emerald-nightmare': [
    { id: "stormrage", title: "Stormrage" },
    { id: "chronicle-volume-4", title: "World of Warcraft: Chronicle Volume 4" },
  ],
  'raid-battle-of-dazaralor': [
    { id: "before-the-storm", title: "Before the Storm" },
    { id: "shadows-rising", title: "Shadows Rising" },
  ],
  'raid-sanctum-of-domination': [
    { id: "sylvanas", title: "Sylvanas" },
    { id: "grimoire-of-the-shadowlands-and-beyond", title: "Grimoire of the Shadowlands and Beyond" },
  ],
  'raid-vault-of-the-incarnates': [
    { id: "war-of-the-scaleborn", title: "War of the Scaleborn" },
    { id: "the-dragonflight-codex", title: "The Dragonflight Codex" },
  ],
  'raid-manaforge-omega': [
    { id: "the-voices-within", title: "The Voices Within" },
    { id: "crossroads-the-war-within-anthology", title: "Crossroads: The War Within" },
  ],
  'raid-ruins-of-ahnqiraj': [
    { id: "chronicle-volume-3", title: "World of Warcraft: Chronicle Volume 3" },
    { id: "exploring-azeroth-kalimdor", title: "Exploring Azeroth: Kalimdor" },
  ],
  'raid-gruuls-lair': [
    { id: "beyond-the-dark-portal", title: "Beyond the Dark Portal" },
    { id: "chronicle-volume-2", title: "World of Warcraft: Chronicle Volume 2" },
  ],
  'raid-magtheridons-lair': [
    { id: "illidan", title: "Illidan" },
    { id: "chronicle-volume-3", title: "World of Warcraft: Chronicle Volume 3" },
  ],
  'raid-vault-of-archavon': [
    { id: "exploring-azeroth-northrend", title: "Exploring Azeroth: Northrend" },
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
  ],
  'raid-the-obsidian-sanctum': [
    { id: "night-of-the-dragon", title: "Night of the Dragon" },
    { id: "exploring-azeroth-northrend", title: "Exploring Azeroth: Northrend" },
  ],
  'raid-the-eye-of-eternity': [
    { id: "dawn-of-the-aspects", title: "Dawn of the Aspects" },
    { id: "exploring-azeroth-northrend", title: "Exploring Azeroth: Northrend" },
  ],
  'raid-onyxias-lair': [
    { id: "wow-comic-collection-1", title: "World of Warcraft: The Comic" },
    { id: "exploring-azeroth-kalimdor", title: "Exploring Azeroth: Kalimdor" },
  ],
  'raid-the-ruby-sanctum': [
    { id: "the-shattering", title: "The Shattering: Prelude to Cataclysm" },
    { id: "thrall-twilight-of-the-aspects", title: "Thrall: Twilight of the Aspects" },
  ],
  'raid-baradin-hold': [
    { id: "the-shattering", title: "The Shattering: Prelude to Cataclysm" },
    { id: "exploring-azeroth-eastern-kingdoms", title: "Exploring Azeroth: The Eastern Kingdoms" },
  ],
  'raid-throne-of-the-four-winds': [
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
    { id: "exploring-azeroth-kalimdor", title: "Exploring Azeroth: Kalimdor" },
  ],
  'raid-heart-of-fear': [
    { id: "exploring-azeroth-pandaria", title: "Exploring Azeroth: Pandaria" },
    { id: "voljin-shadows-of-the-horde", title: "Vol’jin: Shadows of the Horde" },
  ],
  'raid-terrace-of-endless-spring': [
    { id: "exploring-azeroth-pandaria", title: "Exploring Azeroth: Pandaria" },
    { id: "pearl-of-pandaria", title: "Pearl of Pandaria" },
  ],
  'raid-trial-of-valor': [
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
    { id: "exploring-azeroth-islands-and-isles", title: "Exploring Azeroth: Islands and Isles" },
  ],
  'raid-uldir': [
    { id: "before-the-storm", title: "Before the Storm" },
    { id: "shadows-rising", title: "Shadows Rising" },
  ],
  'raid-crucible-of-storms': [
    { id: "before-the-storm", title: "Before the Storm" },
    { id: "chronicle-volume-4", title: "World of Warcraft: Chronicle Volume 4" },
  ],
  'raid-aberrus-the-shadowed-crucible': [
    { id: "war-of-the-scaleborn", title: "War of the Scaleborn" },
    { id: "the-dragonflight-codex", title: "The Dragonflight Codex" },
  ],
  'raid-liberation-of-undermine': [
    { id: "crossroads-the-war-within-anthology", title: "Crossroads: The War Within" },
    { id: "the-voices-within", title: "The Voices Within" },
  ],
  'raid-the-dreamrift': [
    { id: "blood-ties", title: "Blood Ties" },
    { id: "stormrage", title: "Stormrage" },
  ],
  'raid-sporefall': [
    { id: "blood-ties", title: "Blood Ties" },
    { id: "the-voices-within", title: "The Voices Within" },
  ],
  'raid-the-tidebound-grotto': [
    { id: "blood-ties", title: "Blood Ties" },
    { id: "chronicle-volume-3", title: "World of Warcraft: Chronicle Volume 3" },
  ],
  'raid-the-venomous-abyss': [
    { id: "blood-ties", title: "Blood Ties" },
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
  ],
  'raid-the-unbinding-of-kithix': [
    { id: "chronicle-volume-1", title: "World of Warcraft: Chronicle Volume 1" },
    { id: "blood-ties", title: "Blood Ties" },
  ],
};

export function recommendedBooksForTour(tourId, locale = getLocale()) {
  const list = tourRecommendedBooks[tourId] || [];
  return list.map(book => ({
    ...book,
    cover: `/covers/${book.id}-256.webp`,
    coverLarge: `/covers/${book.id}-512.webp`,
    href: localizePath(bookPath(book.id), locale),
  }));
}

function withBookLink(cue) {
  if (!cue) return null;
  const href = bookLibraryUrlForArt(cue.src);
  return href ? { ...cue, href } : cue;
}


const BOSS_STOP_WORDS = new Set([
  "the", "of", "and", "in", "to", "for", "with", "from", "lord", "lady", "king", "queen",
  "prince", "princess", "high", "grand", "great", "elder", "general", "commander", "captain",
  "master", "warden", "guardian", "keeper", "prophet", "baron", "sir", "sire", "emperor",
  "emperors", "brother", "sister", "sisters", "mother", "father", "council", "twin", "twins",
  "court", "iron", "blood", "shadow", "dark", "flame", "fire", "frost", "void", "light",
  "stone", "world", "soul", "souls", "fallen", "first", "last", "ancient", "eternal", "royal",
  "storm", "thunder", "sun", "moon", "star", "sea", "sky", "earth", "wind", "ice", "war",
  "death", "life", "dream", "night", "dawn", "dusk", "black", "white", "red", "blue", "green",
  "gold", "golden", "silver", "bronze", "crimson", "emerald", "arcane", "fel", "holy", "sacred",
  "opera", "hall", "event", "battle", "gunship", "defense", "system", "assault", "siege",
  "vanguard", "conclave", "assembly", "host", "legion", "order", "hand", "eye", "heart",
  "head", "crown", "throne", "spire", "gate", "bridge", "forge", "vault", "sanctum", "temple",
  "palace", "citadel", "keep", "tower", "depths", "halls", "chamber", "core", "lair", "tomb",
  "avatar", "shade", "spirit", "ghost", "echo", "vision", "memory", "voice", "whisper",
  "priest", "priestess", "mage", "magistrix", "warlord", "chieftain", "overlord", "archmage",
  "professor", "doctor", "operator", "architect", "artificer", "observer", "reclaimer",
  "harbinger", "herald", "champion", "destroyer", "devourer", "corruptor", "unmaker",
  "deceiver", "betrayer", "defiler", "blazing", "unbound", "despoiled", "captive", "monarch",
  "child", "son", "daughter", "broodlord", "majordomo", "overseer", "inquisitor", "inquisition",
  "spellblade", "botanist", "augur", "maiden", "vigilance", "virtue", "curator", "horror",
  "predator", "breach", "madness", "spine", "carapace", "reliquary", "chess", "icecrown", "karazhan", "ulduar", "naxxramas", "blackrock", "hellfire", "sunwell", "orgrimmar", "nighthold", "sargeras", "antorus", "nathria", "amirdrassil", "queldanas", "voidstorm", "sepulcher", "nyalotha", "firelands", "azeroth", "northrend", "pandaria", "outland", "draenor", "argus", "dragon", "dragonflight", "scourge", "horde", "alliance", "titan", "titans", "keeper", "keepers", "shaman", "rogue", "mage", "priest", "knight", "paladin", "warrior", "druid", "hunter", "warlock", "monk",
]);

function normBossKey(s) {
  return (s || "").toLowerCase().replace(/[’'`]s\b/g, "").replace(/[’'`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitNarrationSegments(text, timingKey) {
  const sentences = (text || '').match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean) || (text ? [text] : []);
  const exact = timingKey ? audioTourTimings[timingKey]?.ranges : null;
  if (Array.isArray(exact) && exact.length === sentences.length) {
    return sentences.map((sentence, idx) => ({ text: sentence, start: exact[idx][0], end: exact[idx][1] }));
  }
  const total = sentences.reduce((sum, s) => sum + s.length, 0) || 1;
  let cursor = 0;
  return sentences.map(sentence => {
    const start = cursor / total;
    cursor += sentence.length;
    return { text: sentence, start, end: cursor / total };
  });
}

function resolveInlineBossCue(tour, stop, ratio) {
  if (!Array.isArray(stop?.bossCues) || !stop.bossCues.length) return undefined;
  const segs = splitNarrationSegments(stop.narration, tour?.id && stop?.id ? `${tour.id}/${stop.id}` : null);
  let matched = stop.bossCues[0];
  for (const cue of stop.bossCues) {
    const seg = segs[cue.sentence];
    if (!seg) continue;
    let trigger = seg.start;
    if (typeof cue.offset === 'number' && Number.isFinite(cue.offset)) {
      trigger = seg.start + (seg.end - seg.start) * Math.max(0, Math.min(1, cue.offset));
    } else if (typeof cue.match === 'string' && cue.match) {
      const pos = seg.text.toLowerCase().indexOf(cue.match.toLowerCase());
      if (pos > 0 && seg.text.length > 0) {
        trigger = seg.start + (seg.end - seg.start) * (pos / seg.text.length);
      }
    }
    if (ratio >= trigger) matched = cue;
  }
  return matched;
}

const compiledRaidBossCues = new Map();
function bossCuesForRaidTour(tourId) {
  if (compiledRaidBossCues.has(tourId)) return compiledRaidBossCues.get(tourId);
  const raw = raidBossArtByTour[tourId] || [];
  const list = raw.map(entry => {
    const full = normBossKey(entry.name);
    const aliases = new Set([full]);
    // Add primary comma/colon prefix (e.g. "Sikran, Captain of the Sureki" -> "sikran")
    const prefix = normBossKey(entry.name.split(/[,:]/)[0]);
    if (prefix.length >= 4) aliases.add(prefix);
    // Add distinctive single-word boss names (>= 5 chars, not in stop words)
    for (const token of full.split(" ")) {
      if (token.length >= 5 && !BOSS_STOP_WORDS.has(token)) aliases.add(token);
    }
    const alts = [...aliases].filter(Boolean).sort((a, b) => b.length - a.length);
    const pattern = alts.length ? new RegExp("\\b(?:" + alts.map(escapeRegExp).join("|") + ")\\b", "i") : null;
    return { ...entry, full, pattern };
  });
  compiledRaidBossCues.set(tourId, list);
  return list;
}

const KARAZHAN_CHESS_CUE = {
  src: "/src/audio-tours/art/raid-karazhan-chess.webp",
  title: "The Chess Event in Gamesman’s Hall · Karazhan",
  credit: "Blizzard Entertainment",
  kind: "landscape",
};

function cueForExactBossName(tourId, bossName, artHint = null) {
  if (!bossName) return null;
  if (artHint === "karazhan-chess" || (tourId === "raid-karazhan" && normBossKey(bossName) === "chess event")) {
    return KARAZHAN_CHESS_CUE;
  }
  const cues = bossCuesForRaidTour(tourId);
  const target = normBossKey(bossName);
  const exact = cues.find(c => c.full === target)
    || cues.find(c => c.full.includes(target) || target.includes(c.full));
  return exact ? { src: exact.src, title: exact.title, credit: exact.credit, kind: exact.kind, bossName: exact.name || bossName } : null;
}

function resolveRaidBossCue(tour, stop, sentence, ratio, bossCue = undefined) {
  if (tour?.category !== "raid-chronicle") return null;
  const effectiveBossCue = bossCue !== undefined ? bossCue : resolveInlineBossCue(tour, stop, ratio);
  // 0. Authoritative sentence-synced bossCue (shared 1:1 with map floor & boss pin spotlight).
  if (effectiveBossCue !== undefined) {
    if (!effectiveBossCue || !effectiveBossCue.boss) return null;
    return cueForExactBossName(tour.id, effectiveBossCue.boss, effectiveBossCue.art);
  }
  const cues = bossCuesForRaidTour(tour.id);
  if (!cues.length) return null;
  const normSent = normBossKey(sentence);
  // 1. Special Karazhan Chess Event painterly cue
  if (tour.id === "raid-karazhan" && /\bchess\b/i.test(normSent)) {
    return KARAZHAN_CHESS_CUE;
  }
  // On outdoor Chapter 1 intro stops (no floor / bossFocus), only allow painterly landscape hero art,
  // never stray 2D boss cutouts from coincidental title/zone words (e.g. "Furnace", "Antoran", "Silken").
  const isOutdoorIntro = !stop.floor && !stop.bossFocus?.length;
  const eligible = isOutdoorIntro ? cues.filter(c => c.kind !== "boss-cutout") : cues;
  // 2. Direct sentence match against this raid's bosses (preferring bosses in this chapter's bossFocus first!)
  const focusKeys = (stop.bossFocus || []).map(normBossKey);
  const isFocused = cue => focusKeys.some(fk => fk && (cue.full === fk || cue.full.includes(fk) || fk.includes(cue.full)));
  const prioritized = [...eligible.filter(isFocused), ...eligible.filter(c => !isFocused(c))];
  if (normSent) {
    for (const cue of prioritized) {
      if (cue.pattern && cue.pattern.test(normSent)) {
        return { src: cue.src, title: cue.title, credit: cue.credit, kind: cue.kind, bossName: cue.name };
      }
    }
  }
  // 3. On interior raid stops (stop.floor set), step smoothly through this chapter's bossFocus portraits so visuals always match the narrated bosses!
  if (stop.floor && focusKeys.length && ratio >= 0.12) {
    const focusCues = focusKeys
      .map(fk => cues.find(c => c.full === fk || c.full.includes(fk) || fk.includes(c.full)))
      .filter(Boolean);
    if (focusCues.length) {
      const idx = Math.min(focusCues.length - 1, Math.floor(Math.max(0, ratio) * focusCues.length));
      const cue = focusCues[idx];
      return { src: cue.src, title: cue.title, credit: cue.credit, kind: cue.kind, bossName: cue.name };
    }
  }
  return null;
}

function stageLightingForExpansion(expansion) {
  if (expansion === 'wrath' || expansion === 'shadowlands') return 'frost';
  if (expansion === 'burning-crusade' || expansion === 'legion') return 'fel';
  if (expansion === 'cataclysm' || expansion === 'dragonflight') return 'ember';
  if (expansion === 'the-war-within' || expansion === 'midnight' || expansion === 'battle-for-azeroth') return 'void';
  return 'gold';
}

const CHARACTER_SAGA_3D = {
  'arthas-menethil': { characterKey: 'arthas', lighting: 'frost', heroPattern: /\b(arthas|lich king)\b/i },
  'illidan-stormrage': { characterKey: 'illidan', lighting: 'fel', heroPattern: /\billidan\b/i },
  'sylvanas-windrunner': { characterKey: 'sylvanas', lighting: 'void', heroPattern: /\bsylvanas\b/i },
  'thrall-son-of-frostwolf': { characterKey: 'thrall', lighting: 'gold', heroPattern: /\bthrall\b/i },
  'jaina-proudmoore': { characterKey: 'jaina', lighting: 'frost', heroPattern: /\bjaina\b/i },
  'anduin-wrynn': { characterKey: 'anduin', lighting: 'gold', heroPattern: /\banduin\b/i },
  'xalatath-harbinger': { characterKey: 'xalatath', lighting: 'void', heroPattern: /\bxal[’']?atath\b/i },
  'queen-azshara': { characterKey: 'azshara', lighting: 'void', heroPattern: /\bazshara\b/i },
  'medivh-last-guardian': { characterKey: 'medivh', lighting: 'void', heroPattern: /\bmedivh\b/i },
  'kaelthas-sunstrider': { characterKey: 'kaelthas', lighting: 'ember', heroPattern: /\bkael[’']?thas\b/i },
  'deathwing-earth-warder': { characterKey: 'deathwing', lighting: 'ember', heroPattern: /\b(deathwing|neltharion)\b/i },
  'bronzebeard-legacy': { characterKey: 'bronzebeard', lighting: 'gold', heroPattern: /\b(magni|muradin|brann|bronzebeard)\b/i },
};

const SHOWCASE_TITLE_3D = [
  { pattern: /\b(lich king|arthas)\b/i, characterKey: 'arthas', lighting: 'frost' },
  { pattern: /\billidan\b/i, characterKey: 'illidan', lighting: 'fel' },
  { pattern: /\bsylvanas\b/i, characterKey: 'sylvanas', lighting: 'void' },
  { pattern: /\bthrall\b/i, characterKey: 'thrall', lighting: 'gold' },
  { pattern: /\bjaina\b/i, characterKey: 'jaina', lighting: 'frost' },
  { pattern: /\banduin wrynn\b/i, characterKey: 'anduin', lighting: 'gold' },
  { pattern: /\bmedivh\b/i, characterKey: 'medivh', lighting: 'void' },
  { pattern: /\bkael[’']?thas\b/i, characterKey: 'kaelthas', lighting: 'ember' },
  { pattern: /\b(deathwing|neltharion)\b/i, characterKey: 'deathwing', lighting: 'ember' },
  { pattern: /\bmagni\b/i, characterKey: 'magni', lighting: 'gold' },
  { pattern: /\bmuradin\b/i, characterKey: 'muradin', lighting: 'frost' },
  { pattern: /\bbrann\b/i, characterKey: 'brann', lighting: 'gold' },
  { pattern: /\bkhadgar\b/i, characterKey: 'khadgar', lighting: 'frost' },
  { pattern: /\bgul[’']?dan\b/i, characterKey: 'guldan', lighting: 'fel' },
  { pattern: /\balexstrasza\b/i, characterKey: 'alexstrasza', lighting: 'ember' },
  { pattern: /\bxal[’']?atath\b/i, characterKey: 'xalatath', lighting: 'void' },
  { pattern: /\bazshara\b/i, characterKey: 'azshara', lighting: 'void' },
  { pattern: /\bvarian\b/i, characterKey: 'varian', lighting: 'gold' },
  { pattern: /\btyrande\b/i, characterKey: 'tyrande', lighting: 'frost' },
  { pattern: /\bmalfurion\b/i, characterKey: 'malfurion', lighting: 'fel' },
  { pattern: /(?<!of )\bsargeras\b/i, characterKey: 'sargeras', lighting: 'fel' },
  { pattern: /\bvindicaar\b/i, characterKey: 'vindicaar', lighting: 'gold' },
  { pattern: /\bexodar\b/i, characterKey: 'exodar', lighting: 'gold' },
  { pattern: /\bgenedar\b/i, characterKey: 'genedar', lighting: 'void' },
  { pattern: /\bxenedar\b/i, characterKey: 'xenedar', lighting: 'gold' },
  { pattern: /\btempest keep\b/i, characterKey: 'tempest-keep', lighting: 'void' },
  { pattern: /\bfel hammer\b/i, characterKey: 'fel-hammer', lighting: 'fel' },
  { pattern: /\bdalaran\b/i, characterKey: 'dalaran', lighting: 'frost' },
];

const BOSS_TITLE_3D = [
  { pattern: /\bragnaros\b/i, bossId: 1528, lighting: 'ember' },
  { pattern: /\bnefarian\b/i, bossId: 1536, lighting: 'ember' },
  { pattern: /\bchromaggus\b/i, bossId: 1535, lighting: 'ember' },
  { pattern: /\bc[’']?thun\b/i, bossId: 1551, lighting: 'void' },
  { pattern: /\bonyxia\b/i, bossId: 1651, lighting: 'ember' },
  { pattern: /\bkil[’']?jaeden\b/i, bossId: 1596, lighting: 'fel' },
  { pattern: /\byogg-saron\b/i, bossId: 1649, lighting: 'void' },
  { pattern: /\balgalon\b/i, bossId: 1650, lighting: 'frost' },
  { pattern: /\bsindragosa\b/i, bossId: 1635, lighting: 'frost' },
  { pattern: /\bargus the unmaker\b/i, bossId: 2031, lighting: 'void' },
  { pattern: /\bfyrakk\b/i, bossId: 2519, lighting: 'ember' },
  { pattern: /\bqueen ansurek\b/i, bossId: 2602, lighting: 'void' },
];

let bossLookupById = null;
function lookupBossRecord(bossId) {
  if (!bossLookupById) {
    bossLookupById = new Map();
    for (const inst of instanceCatalog) {
      for (const boss of inst.bosses || []) {
        if (!bossLookupById.has(String(boss.id))) {
          bossLookupById.set(String(boss.id), { boss, instance: inst });
        }
      }
    }
  }
  return bossLookupById.get(String(bossId)) || null;
}

function resolveRaidInstanceForTour(tour, stop) {
  if (!tour) return null;
  if (typeof tour.id === 'string' && tour.id.startsWith('raid-')) {
    const direct = resolveInstanceForPlace(tour.id.slice('raid-'.length));
    if (direct) return direct;
  }
  if (stop?.placeId) {
    const fromStop = resolveInstanceForPlace(stop.placeId);
    if (fromStop) return fromStop;
  }
  if (Array.isArray(tour.stops)) {
    for (const s of tour.stops) {
      const inst = s?.placeId ? resolveInstanceForPlace(s.placeId) : null;
      if (inst) return inst;
    }
  }
  return null;
}

function matchBossInInstance(instance, bossName) {
  if (!instance?.bosses?.length || !bossName) return null;
  const target = normBossKey(bossName);
  if (!target) return null;
  const exact = instance.bosses.find(b => normBossKey(b.name) === target);
  if (exact) return exact;
  return instance.bosses.find(b => {
    const key = normBossKey(b.name);
    return key && (key.startsWith(target) || target.startsWith(key) || key.includes(target) || target.includes(key));
  }) || null;
}

function inferExpansion(ctx) {
  const stopExp = ctx?.stop?.expansion;
  if (stopExp) return stopExp;
  const route = ctx?.stop?.route || '';
  if (/^#classic\b/i.test(route)) return 'classic';
  const eraMatch = route.match(/\/era\/([a-z-]+)\//i);
  if (eraMatch) return eraMatch[1];
  const tourId = ctx?.tour?.id || '';
  if (tourId.startsWith('expansion-')) return tourId.slice('expansion-'.length);
  return ctx?.tour?.expansion || '';
}

export function resolveCharacterEra3D(characterKey, ctx = {}, cueTitle = '') {
  const stopId = ctx?.stop?.id || '';
  const sentence = ctx?.sentence || '';
  const text = `${cueTitle} ${sentence}`;
  const exp = inferExpansion(ctx);

  switch (characterKey) {
    case 'arthas': {
      if (stopId === 'dragonblight-frostmourne' && /\b(drew Frostmourne|claimed Frostmourne|shattered the ice|frost-bleached|runeblade)\b/i.test(sentence)) {
        return { showcaseSlug: 'arthas-death-knight', lighting: 'frost' };
      }
      if (isPreFallArthas(ctx)) {
        return { showcaseSlug: 'arthas-paladin', lighting: 'gold' };
      }
      if (isDeathKnightArthas(ctx)) {
        return { showcaseSlug: 'arthas-death-knight', lighting: 'frost' };
      }
      return { showcaseSlug: 'arthas-lich-king', lighting: 'frost' };
    }

    case 'anduin': {
      if (ANDUIN_YOUTH_STOPS.has(stopId) || ['classic', 'burning-crusade', 'wrath', 'cataclysm', 'mists'].includes(exp)) {
        return { showcaseSlug: 'anduin-boy-king', lighting: 'gold' };
      }
      if (stopId === 'maw-domination' || (isShadowlandsEra(ctx) && /\b(domination|maw|kingsmourne|mourneblade|jailer|puppet|sepulcher|dominat)\b/i.test(text))) {
        return { showcaseSlug: 'anduin-domination', lighting: 'frost' };
      }
      if (stopId === 'hallowfall-light-rekindled' || ['the-war-within', 'midnight'].includes(exp) || /\b(hallowfall|beledar|radiant song|khaz algar)\b/i.test(text)) {
        return { showcaseSlug: 'anduin-tww', lighting: 'gold' };
      }
      return { showcaseSlug: 'anduin-high-king', lighting: 'gold' };
    }

    case 'jaina': {
      if (isYoungBlondeJaina(ctx) || (!stopId && ['classic', 'burning-crusade', 'wrath'].includes(exp))) {
        return { showcaseSlug: 'jaina-young', lighting: 'frost' };
      }
      if (stopId === 'theramore-mana-bomb' || ['cataclysm', 'mists', 'warlords', 'legion'].includes(exp)) {
        return { showcaseSlug: 'jaina-archmage', lighting: 'frost' };
      }
      return { showcaseSlug: 'jaina-lord-admiral', lighting: 'frost' };
    }

    case 'sylvanas': {
      if (isLivingSylvanas(ctx)) {
        return { showcaseSlug: 'sylvanas-ranger-general', lighting: 'gold' };
      }
      if (stopId === 'oribos-soul-restored' || stopId === 'maw-penance' || /\b(soul restored|missing half|penance|every soul from the dark)\b/i.test(text)) {
        return { showcaseSlug: 'sylvanas-restored', lighting: 'frost' };
      }
      if (stopId === 'icecrown-shattered-sky' || isShadowlandsEra(ctx) || /\b(sanctum of domination|shattered sky|jailer|mawsworn|crown torn)\b/i.test(text)) {
        return { showcaseSlug: 'sylvanas-mawsworn', lighting: 'void' };
      }
      if (['broken-shore-warchief', 'teldrassil-burning', 'lordaeron-siege', 'teldrassil-and-lordaeron'].includes(stopId)
        || ['legion', 'battle-for-azeroth'].includes(exp)) {
        return { showcaseSlug: 'sylvanas-warchief', lighting: 'void' };
      }
      return { showcaseSlug: 'sylvanas-banshee-queen', lighting: 'void' };
    }

    case 'thrall': {
      if (THRALL_EARLY_STOPS.has(stopId)) return null;
      if (THRALL_WARCHIEF_STOPS.has(stopId) || ['classic', 'burning-crusade', 'wrath'].includes(exp)) {
        return { showcaseSlug: 'thrall-warchief', lighting: 'gold' };
      }
      if (THRALL_SHAMAN_STOPS.has(stopId) || stopId === 'nagrand-garrosh-reckoning' || ['cataclysm', 'mists', 'warlords', 'legion'].includes(exp)) {
        return { showcaseSlug: 'thrall-world-shaman', lighting: 'gold' };
      }
      return { showcaseSlug: 'thrall-modern', lighting: 'gold' };
    }

    case 'illidan': {
      if (isAncientKaldoreiIllidan(ctx)) {
        return { showcaseSlug: 'illidan-kaldorei', lighting: 'void' };
      }
      if (stopId === 'shadowmoon-lord-of-outland' || stopId === 'felwood-skull-of-guldan'
        || ctx?.tour?.id === 'shattered-outland'
        || ['classic', 'burning-crusade'].includes(exp)) {
        return { showcaseSlug: 'illidan-tbc', lighting: 'fel' };
      }
      return { showcaseSlug: 'illidan-legion', lighting: 'fel' };
    }

    case 'medivh': {
      if (stopId === 'tirisfal-raven-prophet' || /\b(raven|crow|stormcrow|prophet)\b/i.test(text)) {
        return { showcaseSlug: 'medivh-raven', lighting: 'void' };
      }
      if (['elwynn-aegwynn-heir', 'karazhan-ivory-tower', 'black-morass-dark-portal', 'stormwind-guardian-fall', 'hyjal-mortal-legacy'].includes(stopId)
        || ctx?.tour?.id === 'stormwind-first-war'
        || ['classic', 'burning-crusade'].includes(exp)) {
        return { showcaseSlug: 'medivh-classic', lighting: 'void' };
      }
      return { showcaseSlug: 'medivh-legion', lighting: 'void' };
    }

    case 'kaelthas': {
      if (stopId === 'silvermoon-golden-prince') return null;
      if (stopId === 'queldanas-sunwell-fall') {
        return { showcaseSlug: 'kaelthas-fel', lighting: 'fel' };
      }
      if (stopId === 'revendreth-pride-penance' || isShadowlandsEra(ctx)) {
        return { showcaseSlug: 'kaelthas-revendreth', lighting: 'ember' };
      }
      return { showcaseSlug: 'kaelthas-tempest-keep', lighting: 'ember' };
    }

    case 'azshara': {
      if (isHighborneAzshara(ctx)) {
        return { showcaseSlug: 'azshara-highborne', lighting: 'gold' };
      }
      return { showcaseSlug: 'azshara-naga', lighting: 'void' };
    }

    case 'deathwing': {
      if (isUnfallenNeltharion(ctx)) {
        return { showcaseSlug: 'deathwing-neltharion', lighting: 'gold' };
      }
      if (stopId === 'maelstrom-dragon-soul-end' || /\bmadness of deathwing\b/i.test(text)) {
        return { showcaseSlug: 'deathwing-madness', lighting: 'ember' };
      }
      return { showcaseSlug: 'deathwing-cataclysm', lighting: 'ember' };
    }

    case 'bronzebeard': {
      if (stopId === 'storm-peaks-muradin' || /\bmuradin\b/i.test(cueTitle)) {
        return { showcaseSlug: 'muradin', lighting: 'frost' };
      }
      if (stopId === 'isle-of-dorn-expedition' || /\bbrann\b/i.test(cueTitle)) {
        return { showcaseSlug: 'brann', lighting: 'gold' };
      }
      if (isDiamondMagni(ctx)) {
        return { showcaseSlug: 'magni-diamond', lighting: 'frost' };
      }
      return { showcaseSlug: 'magni-king', lighting: 'gold' };
    }

    case 'magni': {
      if (isDiamondMagni(ctx)) {
        return { showcaseSlug: 'magni-diamond', lighting: 'frost' };
      }
      return { showcaseSlug: 'magni-king', lighting: 'gold' };
    }

    case 'muradin':
      return { showcaseSlug: 'muradin', lighting: 'frost' };

    case 'brann':
      return { showcaseSlug: 'brann', lighting: 'gold' };

    case 'xalatath': {
      if (isXalatathBladeEra(ctx)) {
        return { showcaseSlug: 'xalatath-blade', lighting: 'void' };
      }
      return { showcaseSlug: 'xalatath-harbinger', lighting: 'void' };
    }

    case 'khadgar': {
      if (isYoungApprenticeKhadgar(ctx)) return null;
      return { showcaseSlug: 'khadgar-archmage', lighting: 'frost' };
    }

    case 'dalaran': {
      if (PRE_WRATH_GROUND_DALARAN_STOPS.has(stopId)) return null;
      return { showcaseSlug: 'dalaran', lighting: 'frost' };
    }

    default:
      return { showcaseSlug: characterKey, lighting: null };
  }
}

export function resolveStage3DDescriptor({ tour, stop, stopIndex = undefined, sentence = '', ratio = 0, cue, bossCue = undefined } = {}) {
  if (!cue) return null;

  // 1. Direct bossId on cue
  if (cue.bossId != null) {
    const rec = lookupBossRecord(cue.bossId);
    const inst = rec?.instance || null;
    const boss = rec?.boss || { id: Number(cue.bossId), name: cue.title || 'Boss' };
    const expansion = inst?.expansion || tour?.expansion;
    return {
      type: 'boss',
      bossId: Number(boss.id),
      boss,
      instance: inst,
      title: boss.name,
      subtitle: inst?.name || tour?.title || '',
      kicker: inst ? `${inst.kind === 'dungeon' ? 'Dungeon' : 'Raid'} · ${inst.name}` : (tour?.title || 'Audio Tour'),
      expansion,
      lighting: stageLightingForExpansion(expansion),
    };
  }

  // 2. Raid Audio Tour boss cues (transparent boss cutouts or named raid boss beats)
  if (tour?.category === 'raid-chronicle' && (cue.kind === 'boss-cutout' || bossCue?.boss || cue.bossName)) {
    const instance = resolveRaidInstanceForTour(tour, stop);
    const candidateName = bossCue?.boss || cue.bossName || (cue.title || '').split('·')[0].trim();
    const boss = matchBossInInstance(instance, candidateName);
    if (boss) {
      const expansion = instance?.expansion || tour.expansion;
      return {
        type: 'boss',
        bossId: Number(boss.id),
        boss,
        instance,
        title: boss.name,
        subtitle: instance.name,
        kicker: `${instance.kind === 'dungeon' ? 'Dungeon' : 'Raid'} · ${instance.name}`,
        expansion,
        lighting: stageLightingForExpansion(expansion),
      };
    }
  }

  const ctx = { tour, stop, stopIndex, sentence, ratio };
  const titleText = cue.title || '';

  // 3. Character Saga hero 3D showcase (era-variant aware!)
  const sagaSpec = tour?.id ? CHARACTER_SAGA_3D[tour.id] : null;
  if (sagaSpec) {
    const isHeroCue = sagaSpec.heroPattern.test(titleText)
      || (tourFallbackArt[tour.id]?.src && cue.src === tourFallbackArt[tour.id].src);
    if (isHeroCue) {
      const eraResolved = resolveCharacterEra3D(sagaSpec.characterKey, ctx, titleText);
      if (eraResolved?.showcaseSlug) {
        return {
          type: 'showcase',
          showcaseSlug: eraResolved.showcaseSlug,
          title: titleText || tour.title || '',
          subtitle: tour.title || '',
          kicker: 'Character Saga · 3D',
          lighting: eraResolved.lighting || sagaSpec.lighting,
        };
      }
      return null;
    }
  }

  // 4. Named showcase characters / starships in any tour cue (era-variant aware!)
  if (titleText && (cue.kind === 'character' || cue.kind === 'boss-cutout' || cue.kind === 'concept')) {
    for (const item of SHOWCASE_TITLE_3D) {
      if (!item.pattern.test(titleText)) continue;
      const eraResolved = resolveCharacterEra3D(item.characterKey, ctx, titleText);
      if (!eraResolved?.showcaseSlug) continue;
      return {
        type: 'showcase',
        showcaseSlug: eraResolved.showcaseSlug,
        title: titleText,
        subtitle: tour?.title || '',
        kicker: tour?.category === 'character-saga' ? 'Character Saga · 3D' : 'Audio Tour · 3D',
        lighting: eraResolved.lighting || item.lighting,
      };
    }
    for (const item of BOSS_TITLE_3D) {
      if (!item.pattern.test(titleText)) continue;
      const resolvedBossId = item.bossId === 1528
        && (inferExpansion(ctx) === 'cataclysm' || /\bfirelands\b/i.test(`${titleText} ${sentence}`))
        ? 198
        : item.bossId;
      const rec = lookupBossRecord(resolvedBossId);
      const inst = rec?.instance || null;
      const boss = rec?.boss || { id: resolvedBossId, name: titleText };
      return {
        type: 'boss',
        bossId: resolvedBossId,
        boss,
        instance: inst,
        title: boss.name,
        subtitle: inst?.name || tour?.title || '',
        kicker: inst ? `${inst.kind === 'dungeon' ? 'Dungeon' : 'Raid'} · ${inst.name}` : (tour?.title || 'Audio Tour'),
        expansion: inst?.expansion || tour?.expansion,
        lighting: item.lighting,
      };
    }
  }

  return null;
}

const EXCLUDED_SPLASH_RE = new RegExp(`(?:${['load', 'screen'].join('[-_ ]?')}|${['loading', 'screen'].join('[-_ ]?')})`, 'i');

export const STAGE_REVEALS = [
  'brush-sweep',
  'ink-splatch',
  'diagonal-wash',
  'watercolor-bloom',
  'parchment-unroll',
  'painterly-iris',
];

export const CUTOUT_REVEALS = [
  'ink-rise',
  'brush-mist',
  'shadow-bloom',
];

// Alternating right/left desktop slots framing the center map without vertical overlap.
export const STAGE_CORNERS = [
  'right',
  'left',
];

export function resolveStageCue({
  tour,
  stop,
  stopIndex = undefined,
  sentence = '',
  ratio = 0,
  placeMediaFrame = null,
  bossCue = undefined,
  seenSrcs = null,
  currentCue = null,
}) {
  if (!tour || !stop) return null;
  const resolvedStopIndex = Number.isInteger(stopIndex)
    ? stopIndex
    : (tour.stops ? tour.stops.findIndex(item => item === stop || item.id === stop.id) : -1);
  const ctx = { tour, stop, stopIndex: resolvedStopIndex, sentence, ratio };
  let zoneCue = placeMediaFrame?.image && !EXCLUDED_SPLASH_RE.test(placeMediaFrame.image)
    ? {
      src: placeMediaFrame.image,
      title: placeMediaFrame.name || stop.placeName,
      credit: placeMediaFrame.credit || '',
      kind: 'concept',
    }
    : null;

  if (PRE_PLAGUE_TIRISFAL_STOPS.has(stop.id)) {
    zoneCue = {
      src: '/src/audio-tours/art/tirisfal-golden-lordaeron.webp',
      title: 'Tirisfal Glades · Kingdom of Lordaeron',
      credit: 'Blizzard Entertainment',
      kind: 'concept',
    };
  } else if (PRE_SUNDERING_WELL_STOPS.has(stop.id) && (!zoneCue || /maelstrom/i.test(zoneCue.src))) {
    zoneCue = {
      src: '/src/audio-tours/art/well-of-eternity.webp',
      title: 'The Well of Eternity · Ancient Kalimdor',
      credit: 'Blizzard Entertainment',
      kind: 'concept',
    };
  } else if (stop.id === 'kalimdor-surviving' && !zoneCue) {
    zoneCue = {
      src: '/src/audio-tours/art/ashenvale.webp',
      title: 'Kalimdor After the Breaking',
      credit: 'Blizzard Entertainment',
      kind: 'concept',
    };
  } else if (stop.id === 'golden-causeway-shadow-siege' && !zoneCue) {
    zoneCue = {
      src: '/src/audio-tours/art/raid-march-queldanas-sunwell.webp',
      title: 'The Sunwell Causeway · March on Quel’Danas',
      credit: 'Blizzard Entertainment',
      kind: 'concept',
    };
  }

  let fallback = tourFallbackArt[tour.id] || {
    src: '/src/home-hero-cosmos.webp',
    title: tour.title,
    credit: 'WoWCosmos Atlas',
    kind: 'concept',
  };
  if (tour.id === 'arthas-menethil' && isPreFallArthas(ctx)) {
    fallback = { src: '/src/audio-tours/art/arthas-prince.webp', title: 'Prince Arthas Menethil', credit: 'Blizzard Entertainment', kind: 'character' };
  } else if (tour.id === 'arthas-menethil' && isDeathKnightArthas(ctx)) {
    fallback = { src: '/src/audio-tours/art/arthas-death-knight.webp', title: 'Death Knight Arthas Menethil', credit: 'Blizzard Entertainment', kind: 'character' };
  } else if (tour.id === 'xalatath-harbinger' && isXalatathBladeEra(ctx)) {
    fallback = { src: '/src/audio-tours/art/xalatath-blade.webp', title: 'Xal’atath, Blade of the Black Empire', credit: 'Blizzard Entertainment', kind: 'concept' };
  } else if (tour.id === 'xalatath-harbinger' && stop.id === 'isle-of-dorn-dark-heart') {
    fallback = { src: '/src/audio-tours/art/xalatath-dalaran.webp', title: 'Xal’atath & the Shattering of Dalaran', credit: 'WoWCosmos Concept Art', kind: 'concept' };
  } else if (tour.id === 'deathwing-earth-warder' && isUnfallenNeltharion(ctx)) {
    fallback = { src: '/src/audio-tours/art/neltharion-earth-warder.webp', title: 'Neltharion the Earth-Warder', credit: 'Blizzard Entertainment', kind: 'concept' };
  } else if (tour.id === 'illidan-stormrage' && isAncientKaldoreiIllidan(ctx)) {
    fallback = { src: '/src/audio-tours/art/illidan-ancient-kaldorei.webp', title: 'Illidan Stormrage of Ancient Kalimdor', credit: 'Blizzard Entertainment', kind: 'character' };
  } else if (tour.id === 'illidan-stormrage' && stop.id === 'azsuna-vault-awakening') {
    fallback = { src: '/src/audio-tours/art/illidan-stormrage.webp', title: 'Illidan Stormrage Awakened', credit: 'Blizzard Entertainment', kind: 'concept' };
  } else if (tour.id === 'jaina-proudmoore' && isYoungBlondeJaina(ctx)) {
    fallback = { src: '/src/audio-tours/art/jaina-young-mage.webp', title: 'Young Archmage Jaina Proudmoore', credit: 'Blizzard Entertainment', kind: 'character' };
  } else if (tour.id === 'jaina-proudmoore' && isLordAdmiralJaina(ctx)) {
    fallback = { src: '/src/audio-tours/art/jaina-lord-admiral.webp', title: 'Lord Admiral Jaina Proudmoore', credit: 'WoWCosmos Concept Art', kind: 'concept' };
  } else if (tour.id === 'queen-azshara' && isHighborneAzshara(ctx)) {
    fallback = { src: '/src/audio-tours/art/azshara-highborne.webp', title: 'Empress Azshara of Zin-Azshari', credit: 'Blizzard Entertainment', kind: 'character' };
  } else if (tour.id === 'anduin-wrynn' && ANDUIN_YOUTH_STOPS.has(stop.id)) {
    fallback = { src: '/src/audio-tours/art/anduin-boy-king.webp', title: 'Young Prince Anduin Wrynn of the Light', credit: 'WoWCosmos Concept Art', kind: 'concept' };
  } else if (tour.id === 'anduin-wrynn' && ANDUIN_HIGH_KING_STORMWIND_STOPS.has(stop.id)) {
    fallback = { src: '/src/audio-tours/art/anduin-high-king-stormwind.webp', title: 'High King Anduin Wrynn of Stormwind', credit: 'WoWCosmos Concept Art', kind: 'concept' };
  } else if (tour.id === 'anduin-wrynn' && ANDUIN_DOMINATION_STOPS.has(stop.id)) {
    fallback = { src: '/src/audio-tours/art/anduin-domination.webp', title: 'Mawsworn Anduin Wrynn & Kingsmourne', credit: 'WoWCosmos Concept Art', kind: 'concept' };
  } else if (tour.id === 'sylvanas-windrunner' && SYLVANAS_WARCHIEF_STOPS.has(stop.id)) {
    fallback = { src: '/src/audio-tours/art/sylvanas-warchief.webp', title: 'Warchief Sylvanas · Burning of Teldrassil', credit: 'WoWCosmos Concept Art', kind: 'concept' };
  } else if (tour.id === 'sylvanas-windrunner' && SYLVANAS_MAWSWORN_STOPS.has(stop.id)) {
    fallback = { src: '/src/audio-tours/art/sylvanas-mawsworn.webp', title: 'Mawsworn Sylvanas Windrunner', credit: 'WoWCosmos Concept Art', kind: 'concept' };
  } else if (tour.id === 'thrall-son-of-frostwolf' && THRALL_WARCHIEF_STOPS.has(stop.id)) {
    fallback = { src: '/src/audio-tours/art/thrall-warchief.webp', title: 'Warchief Thrall of the New Horde', credit: 'WoWCosmos Concept Art', kind: 'concept' };
  } else if (tour.id === 'kaelthas-sunstrider' && KAELTHAS_FEL_STOPS.has(stop.id)) {
    fallback = { src: '/src/audio-tours/art/kaelthas-fel.webp', title: 'Fel-Corrupted Kael’thas Sunstrider', credit: 'WoWCosmos Concept Art', kind: 'concept' };
  } else if (tour.id === 'medivh-last-guardian' && MEDIVH_RAVEN_STOPS.has(stop.id)) {
    fallback = { src: '/src/audio-tours/art/medivh-raven-prophet.webp', title: 'Medivh, the Raven Prophet', credit: 'WoWCosmos Concept Art', kind: 'concept' };
  }

  const effectiveBossCue = bossCue !== undefined ? bossCue : resolveInlineBossCue(tour, stop, ratio);
  const attach3D = (base, tier = 'topic') => {
    const linked = withBookLink(base);
    if (!linked) return null;
    const model3d = resolveStage3DDescriptor({
      tour,
      stop,
      stopIndex: resolvedStopIndex,
      sentence,
      ratio,
      cue: linked,
      bossCue: effectiveBossCue,
    });
    return model3d ? { ...linked, tier, model3d } : { ...linked, tier };
  };

  // For Raid Lore Tours, match this raid's exact bosses first (authoritative bossCue or sentence-synced boss portraits).
  const raidBossCue = resolveRaidBossCue(tour, stop, sentence, ratio, effectiveBossCue);
  if (raidBossCue) return attach3D(raidBossCue, 'boss');

  // Match the currently spoken sentence to an era-appropriate character portrait, boss, god, or landmark cue.
  // When an interior raid beat explicitly sets bossCue.boss === null (wing/room intro), prefer the raid scene art
  // over unrelated raid-boss topic cues from other chapters.
  const suppressTopicCues = tour.category === 'raid-chronicle' && effectiveBossCue && effectiveBossCue.boss === null;
  const topicMatches = sentence && !suppressTopicCues
    ? topicArtworkCues.filter(cue => cue.pattern.test(sentence) && (!cue.allow || cue.allow(ctx)))
    : [];

  // Anti-repeat selection: when multiple cues match a sentence during live playback, prefer one not yet shown in this tour.
  const freshTopicMatch = seenSrcs
    ? topicMatches.find(cue => !seenSrcs.has(cue.src))
    : null;
  const matched = freshTopicMatch
    || (seenSrcs && currentCue?.src ? topicMatches.find(cue => cue.src !== currentCue.src) : null)
    || topicMatches[0]
    || null;

  // Beat 1 (0%–22%): Establish the location with zone concept art when available,
  // unless that exact zone art already appeared earlier in the tour and we have a fresh unseen topic match.
  if (ratio < 0.22 && zoneCue) {
    if (seenSrcs?.has(zoneCue.src) && freshTopicMatch) {
      return attach3D({ src: freshTopicMatch.src, title: freshTopicMatch.title, credit: freshTopicMatch.credit, kind: freshTopicMatch.kind }, 'topic');
    }
    return attach3D(zoneCue, 'zone');
  }

  if (matched) {
    // Avoid jumping backward to an already-seen broad artwork if the current chapter artwork is already a specific topic/boss match.
    if (seenSrcs?.has(matched.src) && currentCue?.src && matched.src !== currentCue.src
      && (currentCue.tier === 'topic' || currentCue.tier === 'boss') && !freshTopicMatch) {
      return currentCue;
    }
    return attach3D({ src: matched.src, title: matched.title, credit: matched.credit, kind: matched.kind }, 'topic');
  }

  // Sticky chapter continuity: if this sentence had no new topic match, keep the chapter's current artwork on screen
  // instead of abruptly reverting back to earlier zone/fallback art mid-chapter.
  if (!suppressTopicCues && currentCue?.src) {
    return currentCue;
  }

  // Prefer the current chapter's actual zone concept art over generic tour hero art to avoid out-of-era spoilers.
  if (zoneCue) return attach3D(zoneCue, 'zone');
  return attach3D(fallback, 'fallback');
}

export function resolveCompanionBook({ tour, stopIndex = 0, sentence = '', locale = getLocale() } = {}) {
  if (!tour) return null;
  const books = recommendedBooksForTour(tour.id, locale);
  if (!books.length) return null;
  if (sentence && books.length > 1) {
    const lower = sentence.toLowerCase();
    const matchedBook = books.find(book =>
      book.title.toLowerCase().split(/[:\s—–-]+/).some(word => word.length > 4 && lower.includes(word)),
    );
    if (matchedBook) return matchedBook;
  }
  if (books.length > 1 && tour.stops?.length) {
    const midpoint = Math.ceil(tour.stops.length / 2);
    return stopIndex >= midpoint ? books[1] : books[0];
  }
  return books[0];
}

const BOSS_CUTOUT_RE = /\/boss-[a-z0-9-]+\.webp(?:\?.*)?$/i;

function isBossCutoutCue(cue) {
  return Boolean(cue && (cue.kind === 'boss-cutout' || (typeof cue.src === 'string' && BOSS_CUTOUT_RE.test(cue.src))));
}

function cueIdentity(cue) {
  if (!cue?.src) return '';
  const m = cue.model3d;
  const tag = m ? (m.type === 'boss' ? `boss:${m.bossId}:${m.modelIndex || 0}` : `showcase:${m.showcaseSlug}`) : '';
  return `${cue.src}|${tag}|${m?.lighting || ''}`;
}

export function createAudioTourStage(container, { onInspect3D, load3DUI: customLoad3DUI } = {}) {
  if (!container) {
    return {
      show() {}, hide() {}, clear() {}, setPaused() {}, setPanelExpanded() {}, setBook() {},
      showTitleCard() {}, hideTitleCard() {}, showOutroCard() {}, hideOutroCard() {},
    };
  }

  const slotA = container.querySelector('[data-stage-slot="a"]');
  const slotB = container.querySelector('[data-stage-slot="b"]');
  const rawEchoNodes = typeof container.querySelectorAll === 'function'
    ? Array.from(container.querySelectorAll('.audio-stage-echo'))
    : [container.querySelector('.audio-stage-echo')].filter(Boolean);
  const echoSlots = rawEchoNodes.map(el => ({
    el,
    img: el?.querySelector?.('.audio-stage-echo-img') || null,
    caption: el?.querySelector?.('.audio-stage-echo-caption') || null,
    fadeTimer: 0,
    clearTimer: 0,
    src: '',
    corner: '',
    launchedAt: 0,
  })).filter(slot => slot.el && slot.img);
  const host3D = container.querySelector('.audio-stage-3d-host');
  const captionTitle = container.querySelector('.audio-stage-title');
  const captionCredit = container.querySelector('.audio-stage-credit');
  const captionCreditLink = container.querySelector('.audio-stage-credit-link');
  const captionCta = container.querySelector('.audio-stage-cta');
  const linkEl = container.querySelector('.audio-stage-link');
  const bookDock = container.querySelector('#audio-tour-book');
  const bookImg = bookDock?.querySelector('.audio-book-cover-img');
  const bookTitle = bookDock?.querySelector('.audio-book-title');
  const bookCta = bookDock?.querySelector('.audio-book-cta');
  const titleCard = container.querySelector('#audio-tour-title-card');
  const titleCardImg = titleCard?.querySelector('.audio-title-card-img');
  const titleCardCutoutWrap = titleCard?.querySelector('.audio-title-card-hero');
  const titleCardCutout = titleCard?.querySelector('.audio-title-card-cutout');
  const titleCardKicker = titleCard?.querySelector('.audio-title-card-kicker');
  const titleCardHeading = titleCard?.querySelector('.audio-title-card-heading');
  const titleCardMeta = titleCard?.querySelector('.audio-title-card-meta');
  const titleCardBadge = titleCard?.querySelector('.audio-title-card-badge');
  const titleCardBar = titleCard?.querySelector('.audio-title-card-bar-fill');
  const titleCardSkip = titleCard?.querySelector('[data-title-skip]');
  const outroCard = container.querySelector('#audio-tour-outro-card');
  const outroBgImg = outroCard?.querySelector('.audio-outro-card-img');
  const outroCutoutWrap = outroCard?.querySelector('.audio-outro-card-hero');
  const outroCutout = outroCard?.querySelector('.audio-outro-card-cutout');
  const outroBody = outroCard?.querySelector('.audio-outro-card-body');

  let activeSlot = 0; // 0 = A, 1 = B
  let currentSrc = '';
  let currentTitle = '';
  let currentCueKey = '';
  let currentKind = '';
  let currentOrientation = '';
  let currentLive3D = false;
  let currentCorner = STAGE_CORNERS[0];
  let cornerIndex = -1;
  let revealIndex = -1;
  let cutoutRevealIndex = -1;
  let panelExpanded = false;
  let currentBookId = '';
  let lastSwitchAt = 0;
  let pendingToken = 0;
  let pendingCueKey = '';
  let queuedCue = null;
  let queueTimer = 0;
  let swapTimer = 0;
  let bookSwapTimer = 0;
  let bookToken = 0;
  let titleCardHideTimer = 0;
  let outroCardHideTimer = 0;
  let titleSkipHandler = null;
  let outroHandlers = null;

  // Lazy Live 3D controller state (0 KB until a 3D-capable boss/hero cue plays)
  let pausedState = false;
  let live3DToken = 0;
  let current3DModel = null;
  let ui3DModulePromise = null;
  let ambient3D = null;
  let ambient3DInitPromise = null;

  function load3DUI() {
    if (!ui3DModulePromise) {
      ui3DModulePromise = typeof customLoad3DUI === 'function'
        ? Promise.resolve().then(() => customLoad3DUI()).catch(() => null)
        : import('./boss-viewer-3d-ui.js').catch(() => null);
    }
    return ui3DModulePromise;
  }

  function deactivateLive3D() {
    currentLive3D = false;
    delete container.dataset.live3d;
    if (host3D) host3D.hidden = true;
    ambient3D?.hide?.();
    current3DModel = null;
  }

  async function ensureAmbient3D() {
    if (!host3D) return null;
    if (ambient3D) return ambient3D;
    if (!ambient3DInitPromise) {
      ambient3DInitPromise = load3DUI().then(ui => {
        if (!ui?.createAmbient3DController) return null;
        ambient3D = ui.createAmbient3DController(host3D, {
          onInspect3D: () => {
            if (current3DModel) onInspect3D?.(current3DModel);
          },
          styleMode: 'classic',
          turntable: false,
        });
        if (pausedState) ambient3D?.setPaused?.(true);
        return ambient3D;
      }).catch(() => null);
    }
    return ambient3DInitPromise;
  }

  async function resolveCue3DEntry(descriptor) {
    if (!descriptor || !host3D) return null;
    const ui = await load3DUI();
    if (!ui) return null;
    let entry = null;
    try {
      if (descriptor.type === 'boss') {
        entry = await ui.getBoss3DEntry?.(descriptor.bossId, descriptor.modelIndex || 0);
      } else if (descriptor.type === 'showcase') {
        entry = await ui.getShowcase3DEntry?.(descriptor.showcaseSlug);
      }
    } catch {
      entry = null;
    }
    return entry ? { ...descriptor, entry } : null;
  }

  async function mountLive3D(modelInfo, token) {
    if (!host3D || !modelInfo) return false;
    const ctrl = await ensureAmbient3D();
    if (token !== live3DToken || !ctrl) return false;
    host3D.hidden = false;
    const descriptor = modelInfo.type === 'boss'
      ? { bossId: modelInfo.bossId, modelIndex: modelInfo.modelIndex || 0 }
      : { showcaseSlug: modelInfo.showcaseSlug };
    try {
      const mounted = await ctrl.show(descriptor, {
        lighting: modelInfo.lighting,
        entranceClip: 'Ready',
        idleClip: 'Ready',
        styleMode: 'classic',
        turntable: false,
        splash: false,
      });
      if (token !== live3DToken) return false;
      if (mounted) {
        if (pausedState) ctrl.setPaused?.(true);
        return true;
      }
      if (!currentLive3D) {
        host3D.hidden = true;
        ctrl.hide?.();
      }
      return false;
    } catch {
      if (token !== live3DToken) return false;
      if (!currentLive3D && host3D) {
        host3D.hidden = true;
        ctrl.hide?.();
      }
      return false;
    }
  }

  titleCardSkip?.addEventListener('click', () => {
    titleSkipHandler?.();
  });

  outroCard?.addEventListener('click', event => {
    const startBtn = event.target.closest('[data-outro-start-tour]');
    if (startBtn) {
      outroHandlers?.onStartTour?.(startBtn.dataset.outroStartTour);
      return;
    }
    const actionBtn = event.target.closest('[data-outro-action]');
    const action = actionBtn?.dataset.outroAction;
    if (!action) return;
    if (action === 'replay') outroHandlers?.onReplay?.();
    else if (action === 'explore') outroHandlers?.onExploreAtlas?.();
    else if (action === 'cancel-auto') {
      outroHandlers?.onCancelAutoNext?.();
      const countdown = outroCard.querySelector('.audio-outro-countdown');
      if (countdown) countdown.hidden = true;
    } else if (action === 'share') {
      outroHandlers?.onShare?.(actionBtn);
    }
  });

  function clearQueue() {
    queuedCue = null;
    if (queueTimer) {
      clearTimeout(queueTimer);
      queueTimer = 0;
    }
  }

  function clearSwapTimer() {
    if (swapTimer) {
      clearTimeout(swapTimer);
      swapTimer = 0;
    }
    delete container.dataset.swapping;
  }

  function clearEchoSlot(slot) {
    if (!slot) return;
    if (slot.fadeTimer) {
      clearTimeout(slot.fadeTimer);
      slot.fadeTimer = 0;
    }
    if (slot.clearTimer) {
      clearTimeout(slot.clearTimer);
      slot.clearTimer = 0;
    }
    slot.src = '';
    slot.corner = '';
    slot.launchedAt = 0;
    slot.el.classList.remove('is-lingering', 'is-aged', 'is-fading');
    slot.el.hidden = true;
    delete slot.el.dataset.corner;
    delete slot.el.dataset.orientation;
    delete slot.el.dataset.cutout;
    if (slot.caption) {
      slot.caption.textContent = '';
      slot.caption.hidden = true;
    }
  }

  function clearEcho({ corner = '', src = '' } = {}) {
    for (const slot of echoSlots) {
      if (corner && slot.corner !== corner) continue;
      if (src && slot.src !== src) continue;
      clearEchoSlot(slot);
    }
  }

  function isDesktopStage() {
    if (typeof globalThis.matchMedia !== 'function') return true;
    return !globalThis.matchMedia('(max-width: 960px)').matches;
  }

  function nextRevealEffect(isCutout) {
    if (isCutout) {
      cutoutRevealIndex = (cutoutRevealIndex + 1) % CUTOUT_REVEALS.length;
      return CUTOUT_REVEALS[cutoutRevealIndex];
    }
    revealIndex = (revealIndex + 1) % STAGE_REVEALS.length;
    return STAGE_REVEALS[revealIndex];
  }

  function pickNextCorner() {
    for (let step = 0; step < STAGE_CORNERS.length; step++) {
      cornerIndex = (cornerIndex + 1) % STAGE_CORNERS.length;
      const candidate = STAGE_CORNERS[cornerIndex];
      if (panelExpanded && candidate === 'left') continue;
      return candidate;
    }
    return STAGE_CORNERS[0];
  }

  function launchEcho(src, title, corner, orientation, wasCutout, incomingCorner, incomingSrc) {
    if (!echoSlots.length || !src || !isDesktopStage()) return;
    const reducedMotion = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    if (reducedMotion) return;

    // Never leave an echo colliding with the new active side or duplicating the incoming artwork.
    if (incomingCorner) clearEcho({ corner: incomingCorner });
    if (incomingSrc) clearEcho({ src: incomingSrc });
    if (panelExpanded) clearEcho({ corner: 'left' });

    // With strictly left & right slots, keep at most one lingering echo on the opposite side.
    for (const existing of echoSlots) {
      if (!existing.el.hidden && existing.corner !== corner) {
        clearEchoSlot(existing);
      }
    }

    // Reuse an echo already sitting in the same corner, otherwise pick a free slot or the oldest slot.
    let target = echoSlots.find(s => !s.el.hidden && s.corner === corner)
      || echoSlots.find(s => s.el.hidden)
      || echoSlots.reduce((oldest, s) => (s.launchedAt < oldest.launchedAt ? s : oldest), echoSlots[0]);

    clearEchoSlot(target);
    target.src = src;
    target.corner = corner || STAGE_CORNERS[0];
    target.launchedAt = performance.now();
    target.el.dataset.corner = target.corner;
    target.el.dataset.orientation = orientation || 'landscape';
    if (wasCutout) target.el.dataset.cutout = 'true';
    else delete target.el.dataset.cutout;
    target.img.src = src;
    if (target.caption) {
      const label = String(title || '').trim();
      target.caption.textContent = label;
      target.caption.hidden = !label;
    }
    target.el.hidden = false;
    target.el.classList.remove('is-lingering', 'is-aged', 'is-fading');
    void target.el.offsetWidth;
    target.el.classList.add('is-lingering');
    target.fadeTimer = setTimeout(() => {
      target.fadeTimer = 0;
      target.el.classList.add('is-fading');
    }, 6800);
    target.clearTimer = setTimeout(() => {
      target.clearTimer = 0;
      clearEchoSlot(target);
    }, 9200);
  }

  function frameModeFor(isCutout, orientation, isLive3D = false) {
    if (isLive3D) return 'live3d';
    return isCutout ? 'cutout' : (orientation === 'portrait' ? 'portrait' : 'landscape');
  }

  function finishCommit(cue, nextKind, nextOrientation, isCutout, hardSwap, nextCorner, revealEffect, { live3D = false, model3dInfo = null } = {}) {
    const token = pendingToken;
    const nextSlot = activeSlot === 0 ? slotB : slotA;
    const prevSlot = activeSlot === 0 ? slotA : slotB;
    if (!nextSlot || !prevSlot) {
      pendingCueKey = '';
      return;
    }

    delete container.dataset.swapping;

    if (live3D && host3D && model3dInfo) {
      // Commit directly in 3D mode without ever flashing the 2D concept art first.
      prevSlot.classList.remove('is-visible');
      nextSlot.classList.remove('is-visible');
      container.dataset.kind = nextKind;
      container.dataset.orientation = nextOrientation;
      container.dataset.corner = nextCorner;
      container.dataset.reveal = revealEffect;
      if (isCutout) container.dataset.cutout = 'true';
      else delete container.dataset.cutout;
      container.dataset.live3d = 'true';
      host3D.hidden = false;
      current3DModel = model3dInfo;
      currentLive3D = true;
    } else {
      // Commit strictly in 2D artwork mode — never hijack it with a delayed 3D swap.
      deactivateLive3D();

      if (hardSwap) {
        if (prevSlot.style) prevSlot.style.transition = 'none';
        prevSlot.classList.remove('is-visible');
        void prevSlot.offsetWidth;
        if (prevSlot.style) prevSlot.style.transition = '';
      }

      nextSlot.dataset.kind = nextKind;
      nextSlot.dataset.orientation = nextOrientation;
      nextSlot.dataset.reveal = revealEffect;
      if (isCutout) nextSlot.dataset.cutout = 'true';
      else delete nextSlot.dataset.cutout;
      nextSlot.src = cue.src;
      nextSlot.alt = cue.title || '';

      container.dataset.kind = nextKind;
      container.dataset.orientation = nextOrientation;
      container.dataset.corner = nextCorner;
      container.dataset.reveal = revealEffect;
      if (isCutout) container.dataset.cutout = 'true';
      else delete container.dataset.cutout;

      // Restart smooth painterly reveal & Ken Burns drift on the incoming slot cleanly while fading out the previous slot.
      nextSlot.classList.remove('is-visible');
      void nextSlot.offsetWidth;
      nextSlot.classList.add('is-visible');
      if (!hardSwap) {
        prevSlot.classList.remove('is-visible');
      }
      activeSlot = activeSlot === 0 ? 1 : 0;
    }

    currentSrc = cue.src;
    currentTitle = cue.title || '';
    currentCueKey = cueIdentity(cue);
    currentKind = nextKind;
    currentOrientation = nextOrientation;
    currentCorner = nextCorner;
    lastSwitchAt = performance.now();

    if (captionTitle) captionTitle.textContent = cue.title || '';
    const rawCredit = String(cue.credit || '').trim();
    const isOfficialBlizzard = /^Blizzard Entertainment\b/i.test(rawCredit);
    const isWoWCosmosConcept = /^WoWCosmos (?:Concept|Original) Art\b/i.test(rawCredit);
    const isWoWCosmosAtlas = /^WoWCosmos Atlas\b/i.test(rawCredit);
    if (isOfficialBlizzard) {
      container.dataset.artSource = 'official';
      const sourceHref = cue.sourceUrl || 'https://worldofwarcraft.blizzard.com/';
      const label = `Official Art · ${rawCredit}`;
      if (captionCreditLink) {
        captionCreditLink.href = sourceHref;
        captionCreditLink.textContent = `${label} ↗`;
        captionCreditLink.setAttribute('aria-label', `${label} (opens official source in new tab)`);
        captionCreditLink.hidden = false;
        if (captionCredit) {
          captionCredit.textContent = '';
          captionCredit.hidden = true;
        }
      } else if (captionCredit) {
        captionCredit.textContent = label;
        captionCredit.hidden = false;
      }
    } else if (isWoWCosmosConcept) {
      container.dataset.artSource = 'wowcosmos';
      if (captionCreditLink) {
        captionCreditLink.removeAttribute('href');
        captionCreditLink.hidden = true;
      }
      if (captionCredit) {
        captionCredit.textContent = 'WoWCosmos Concept Art';
        captionCredit.hidden = false;
      }
    } else if (isWoWCosmosAtlas) {
      container.dataset.artSource = 'atlas';
      if (captionCreditLink) {
        captionCreditLink.removeAttribute('href');
        captionCreditLink.hidden = true;
      }
      if (captionCredit) {
        captionCredit.textContent = rawCredit;
        captionCredit.hidden = false;
      }
    } else {
      delete container.dataset.artSource;
      if (captionCreditLink) {
        captionCreditLink.removeAttribute('href');
        captionCreditLink.hidden = true;
      }
      if (captionCredit) {
        captionCredit.textContent = rawCredit;
        captionCredit.hidden = !rawCredit;
      }
    }
    const hasLink = Boolean(cue.href);
    if (hasLink) {
      container.dataset.clickable = 'true';
      if (linkEl) {
        linkEl.href = cue.href;
        linkEl.setAttribute('aria-label', `${cue.title || 'Book'}: ${tr('View in Library', getLocale())}`);
        linkEl.hidden = false;
      }
      if (captionCta) {
        captionCta.textContent = `${tr('View in Library', getLocale())} ↗`;
        captionCta.hidden = false;
      }
    } else {
      delete container.dataset.clickable;
      if (linkEl) {
        linkEl.removeAttribute('href');
        linkEl.hidden = true;
      }
      if (captionCta) captionCta.hidden = true;
    }
    container.hidden = false;
    void container.offsetWidth;
    if (live3D) ambient3D?.resize?.();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (token !== pendingToken) return;
      pendingCueKey = '';
      container.classList.add('is-active');
      if (live3D) ambient3D?.resize?.();
    }));
  }

  function commitCue(cue, orientation, token, { live3D = false, model3dInfo = null } = {}) {
    clearSwapTimer();
    const isCutout = isBossCutoutCue(cue);
    const nextKind = isCutout ? 'boss-cutout' : (cue.kind || 'concept');
    const nextOrientation = live3D || isCutout
      ? 'portrait'
      : (orientation || (nextKind === 'character' ? 'portrait' : 'landscape'));
    const wasHidden = container.hidden || !container.classList.contains('is-active');
    const wasLive3D = currentLive3D;
    const prevMode = currentSrc ? frameModeFor(currentKind === 'boss-cutout', currentOrientation, wasLive3D) : '';
    const nextMode = frameModeFor(isCutout, nextOrientation, live3D);
    const reducedMotion = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    const nextCorner = pickNextCorner();
    const revealEffect = nextRevealEffect(isCutout);
    const cornerChanged = Boolean(!wasHidden && currentSrc && echoSlots.length && isDesktopStage() && nextCorner !== currentCorner);

    // On desktop when moving between alternating corners, hand off the previous 2D artwork to an
    // overlapping echo corner (never spawn a 2D echo for an outgoing live 3D model whose 2D art wasn't shown).
    if (cornerChanged && prevMode === nextMode && !reducedMotion) {
      if (!wasLive3D) {
        launchEcho(currentSrc, currentTitle, currentCorner, currentOrientation, currentKind === 'boss-cutout', nextCorner, cue.src);
      } else {
        clearEcho({ corner: nextCorner });
        clearEcho({ src: cue.src });
      }
      finishCommit(cue, nextKind, nextOrientation, isCutout, true, nextCorner, revealEffect, { live3D, model3dInfo });
      return;
    }

    // Whenever the frame geometry/aspect-ratio/mask changes (e.g. landscape <-> portrait <-> boss-cutout <-> live3d),
    // fade out the outgoing stage cleanly first, swap geometry while invisible, then reveal in.
    if (!wasHidden && prevMode && prevMode !== nextMode && !reducedMotion) {
      if (cornerChanged && !wasLive3D) {
        launchEcho(currentSrc, currentTitle, currentCorner, currentOrientation, currentKind === 'boss-cutout', nextCorner, cue.src);
      } else {
        clearEcho({ corner: nextCorner });
        clearEcho({ src: cue.src });
      }
      container.dataset.swapping = 'true';
      container.classList.remove('is-active');
      swapTimer = setTimeout(() => {
        swapTimer = 0;
        if (token !== pendingToken) return;
        finishCommit(cue, nextKind, nextOrientation, isCutout, true, nextCorner, revealEffect, { live3D, model3dInfo });
      }, 380);
      return;
    }

    clearEcho({ corner: nextCorner });
    clearEcho({ src: cue.src });
    finishCommit(cue, nextKind, nextOrientation, isCutout, wasHidden, nextCorner, revealEffect, { live3D, model3dInfo });
  }

  function preload2DAndCommit(cue, token, { model3dInfo = null } = {}) {
    const preloader = new Image();
    preloader.decoding = 'async';
    preloader.onload = () => {
      if (token !== pendingToken) return;
      const w = preloader.naturalWidth || 0;
      const h = preloader.naturalHeight || 0;
      const orientation = w && h
        ? (w / h < 1.15 ? 'portrait' : 'landscape')
        : (cue.kind === 'character' ? 'portrait' : 'landscape');
      const finish = () => {
        if (token !== pendingToken) return;
        commitCue(cue, orientation, token, { live3D: false, model3dInfo });
      };
      if (typeof preloader.decode === 'function') {
        preloader.decode().then(finish, finish);
      } else {
        finish();
      }
    };
    preloader.onerror = () => {
      if (token === pendingToken) pendingCueKey = '';
    };
    preloader.src = cue.src;
  }

  function preloadAndApply(cue) {
    const token = ++pendingToken;
    const myLive3DToken = ++live3DToken;
    pendingCueKey = cueIdentity(cue);

    // Pick ONE presentation up front: if a 3D model is available for this cue,
    // finish resolving and mounting the 3D model BEFORE committing — never flash
    // 2D concept art and swap to 3D a second later.
    if (cue.model3d && host3D) {
      resolveCue3DEntry(cue.model3d).then(async modelInfo => {
        if (token !== pendingToken) return;
        if (modelInfo) {
          const mounted = await mountLive3D(modelInfo, myLive3DToken);
          if (token !== pendingToken) return;
          if (mounted) {
            commitCue(cue, 'portrait', token, { live3D: true, model3dInfo: modelInfo });
            return;
          }
        }
        // Fallback: 3D unavailable or failed to mount -> commit 2D concept art only.
        preload2DAndCommit(cue, token, { model3dInfo: null });
      }).catch(() => {
        if (token !== pendingToken) return;
        preload2DAndCommit(cue, token, { model3dInfo: null });
      });
      return;
    }

    // 2D artwork path (no 3D model for this cue).
    preload2DAndCommit(cue, token, { model3dInfo: null });
  }

  function show(cue, { force = false } = {}) {
    if (!cue?.src) {
      hide();
      return;
    }
    const nextKey = cueIdentity(cue);
    if (nextKey === pendingCueKey ||
      (nextKey === currentCueKey && !pendingCueKey && !container.hidden && container.classList.contains('is-active'))) {
      clearQueue();
      return;
    }
    const elapsed = performance.now() - lastSwitchAt;
    const minHoldMs = isBossCutoutCue(cue) ? 2400 : 4200;
    if (!force && nextKey !== currentCueKey && currentSrc && elapsed < minHoldMs) {
      // Queue the latest cue instead of dropping it so fast dramatic beats still land cleanly.
      queuedCue = cue;
      if (!queueTimer) {
        queueTimer = setTimeout(() => {
          queueTimer = 0;
          const next = queuedCue;
          queuedCue = null;
          if (next && cueIdentity(next) !== currentCueKey) preloadAndApply(next);
        }, Math.max(80, minHoldMs - elapsed));
      }
      return;
    }
    clearQueue();
    preloadAndApply(cue);
  }

  function setPaused(paused) {
    pausedState = Boolean(paused);
    if (pausedState) container.dataset.paused = 'true';
    else delete container.dataset.paused;
    ambient3D?.setPaused?.(pausedState);
  }

  function setPanelExpanded(expanded) {
    panelExpanded = Boolean(expanded);
    if (panelExpanded) {
      container.dataset.panelExpanded = 'true';
      if (currentCorner === 'left') {
        clearEcho({ corner: 'right' });
        currentCorner = 'right';
        container.dataset.corner = 'right';
      }
      clearEcho({ corner: 'left' });
    } else {
      delete container.dataset.panelExpanded;
    }
  }

  function commitBook(book) {
    currentBookId = book.id;
    bookDock.href = book.href;
    bookDock.setAttribute('aria-label', `${book.title}: ${tr('Read in Library', getLocale())}`);
    if (bookImg) {
      bookImg.src = book.cover;
      bookImg.alt = book.title;
    }
    if (bookTitle) bookTitle.textContent = book.title;
    if (bookCta) bookCta.textContent = `${tr('Read in Library', getLocale())} ↗`;
    container.hidden = false;
    bookDock.hidden = false;
    requestAnimationFrame(() => bookDock.classList.add('is-visible'));
  }

  function setBook(book) {
    if (!bookDock) return;
    if (bookSwapTimer) {
      clearTimeout(bookSwapTimer);
      bookSwapTimer = 0;
    }
    if (!book?.href || !book?.cover) {
      bookToken++;
      currentBookId = '';
      bookDock.classList.remove('is-visible');
      bookSwapTimer = setTimeout(() => {
        bookSwapTimer = 0;
        if (!currentBookId) bookDock.hidden = true;
      }, 450);
      return;
    }
    if (book.id === currentBookId && !bookDock.hidden) {
      bookDock.classList.add('is-visible');
      return;
    }
    const token = ++bookToken;
    const wasVisible = Boolean(currentBookId && !bookDock.hidden && bookDock.classList.contains('is-visible'));
    const preloader = new Image();
    preloader.decoding = 'async';
    const revealNext = () => {
      if (token !== bookToken) return;
      if (wasVisible) {
        bookDock.classList.remove('is-visible');
        bookSwapTimer = setTimeout(() => {
          bookSwapTimer = 0;
          if (token !== bookToken) return;
          commitBook(book);
        }, 420);
      } else {
        commitBook(book);
      }
    };
    preloader.onload = revealNext;
    preloader.onerror = revealNext;
    preloader.src = book.cover;
  }

  function showTitleCard(tour, voice, { durationMs = 4800, onSkip = null } = {}) {
    if (!titleCard || !tour) return;
    hideOutroCard();
    if (titleCardHideTimer) {
      clearTimeout(titleCardHideTimer);
      titleCardHideTimer = 0;
    }
    titleSkipHandler = typeof onSkip === 'function' ? onSkip : null;
    const locale = getLocale();
    const fallback = tourFallbackArt[tour.id] || { src: '/src/home-hero-cosmos.webp' };
    const pres = presentationForTour(tour.id);
    const categoryText = tour.category === 'expansion-story'
      ? tr('Expansion Story', locale)
      : tour.category === 'character-saga'
        ? tr('Character Saga', locale)
        : tour.category === 'raid-chronicle'
          ? tr('Raid Lore Tour', locale)
          : tr('World Chronicle', locale);

    titleCard.style.setProperty('--tour-accent', pres.accent || '#efc98e');
    titleCard.style.setProperty('--tour-glow', pres.glow || 'rgba(239, 201, 142, 0.45)');
    titleCard.style.setProperty('--overture-duration', `${Math.max(1200, durationMs)}ms`);
    titleCard.dataset.category = tour.category || 'world-chronicle';

    if (pres.cutout && titleCardCutout && titleCardCutoutWrap) {
      titleCard.dataset.hasCutout = 'true';
      titleCard.dataset.cutoutLayout = pres.cutoutLayout || 'tall';
      titleCardCutout.src = pres.cutout;
      titleCardCutout.alt = pres.cutoutAlt || tr(tour.title, locale);
      titleCardCutoutWrap.hidden = false;
    } else {
      delete titleCard.dataset.hasCutout;
      delete titleCard.dataset.cutoutLayout;
      if (titleCardCutout) titleCardCutout.removeAttribute('src');
      if (titleCardCutoutWrap) titleCardCutoutWrap.hidden = true;
    }

    if (titleCardImg) {
      titleCardImg.src = fallback.src;
      titleCardImg.alt = tr(tour.title, locale);
    }
    if (titleCardKicker) titleCardKicker.textContent = `WoWCosmos · ${categoryText}`;
    if (titleCardHeading) titleCardHeading.textContent = tr(tour.title, locale);
    if (titleCardMeta) {
      const parts = [voice?.shortName ? `Narrated by ${voice.shortName}` : '', tour.regionLabel || ''].filter(Boolean);
      titleCardMeta.textContent = parts.join(' · ');
    }
    if (titleCardBadge) {
      titleCardBadge.textContent = tr(tour.durationLabel || '', locale);
      titleCardBadge.hidden = !tour.durationLabel;
    }
    if (titleCardSkip) {
      titleCardSkip.hidden = !titleSkipHandler;
      titleCardSkip.textContent = `${tr('Skip intro', locale)} ›`;
    }
    if (titleCardBar) {
      titleCardBar.classList.remove('is-running');
      void titleCardBar.offsetWidth;
      titleCardBar.classList.add('is-running');
    }
    container.hidden = false;
    titleCard.hidden = false;
    titleCard.removeAttribute('aria-hidden');
    titleCard.classList.remove('is-visible');
    void titleCard.offsetWidth;
    requestAnimationFrame(() => titleCard.classList.add('is-visible'));
  }

  function hideTitleCard() {
    titleSkipHandler = null;
    if (!titleCard || titleCard.hidden) return;
    titleCard.classList.remove('is-visible');
    titleCard.setAttribute('aria-hidden', 'true');
    if (titleCardHideTimer) clearTimeout(titleCardHideTimer);
    titleCardHideTimer = setTimeout(() => {
      titleCardHideTimer = 0;
      if (!titleCard.classList.contains('is-visible')) titleCard.hidden = true;
    }, 1150);
  }

  function showOutroCard(tour, voice, options = {}) {
    if (!outroCard || !tour) return;
    hideTitleCard();
    if (outroCardHideTimer) {
      clearTimeout(outroCardHideTimer);
      outroCardHideTimer = 0;
    }
    outroHandlers = options;
    const locale = getLocale();
    const fallback = tourFallbackArt[tour.id] || { src: '/src/home-hero-cosmos.webp' };
    const pres = presentationForTour(tour.id);
    const categoryText = tour.category === 'expansion-story'
      ? tr('Expansion Story', locale)
      : tour.category === 'character-saga'
        ? tr('Character Saga', locale)
        : tour.category === 'raid-chronicle'
          ? tr('Raid Lore Tour', locale)
          : tr('World Chronicle', locale);
    const nextPicks = Array.isArray(options.nextPicks) ? options.nextPicks : [];
    const books = Array.isArray(options.books) ? options.books : [];
    const autoNextMs = Number(options.autoNextMs) || 0;
    const primaryNext = nextPicks[0] || null;
    const secondaryNext = nextPicks[1] || null;
    const allToursHref = options.allToursHref || localizePath('/tours/', locale);

    outroCard.style.setProperty('--tour-accent', pres.accent || '#efc98e');
    outroCard.style.setProperty('--tour-glow', pres.glow || 'rgba(239, 201, 142, 0.45)');
    outroCard.style.setProperty('--outro-countdown', `${Math.max(1000, autoNextMs)}ms`);
    outroCard.dataset.category = tour.category || 'world-chronicle';

    if (outroBgImg) {
      outroBgImg.src = fallback.src;
      outroBgImg.alt = '';
    }
    if (pres.cutout && outroCutout && outroCutoutWrap) {
      outroCard.dataset.hasCutout = 'true';
      outroCard.dataset.cutoutLayout = pres.cutoutLayout || 'tall';
      outroCutout.src = pres.cutout;
      outroCutout.alt = pres.cutoutAlt || tr(tour.title, locale);
      outroCutoutWrap.hidden = false;
    } else {
      delete outroCard.dataset.hasCutout;
      delete outroCard.dataset.cutoutLayout;
      if (outroCutout) outroCutout.removeAttribute('src');
      if (outroCutoutWrap) outroCutoutWrap.hidden = true;
    }

    const nextCardHtml = primaryNext ? `
      <div class="audio-outro-next">
        <div class="audio-outro-next-head">
          <span>${escape(tr(primaryNext.kind === 'continue' ? 'Continue Listening' : 'Up Next', locale))}</span>
          ${autoNextMs > 0 ? `
            <span class="audio-outro-countdown">
              <span>${escape(tr('Auto-playing next…', locale))}</span>
              <button type="button" class="audio-outro-cancel" data-outro-action="cancel-auto">${escape(tr('Cancel', locale))}</button>
            </span>
          ` : ''}
        </div>
        <button type="button" class="audio-outro-next-btn" data-outro-start-tour="${escape(primaryNext.tour.id)}">
          <span class="audio-outro-next-play" aria-hidden="true">
            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M4.5 2.75 13 8l-8.5 5.25Z"/></svg>
          </span>
          <span class="audio-outro-next-text">
            <strong>${escape(tr(primaryNext.tour.title, locale))}</strong>
            <span>${escape(tr(primaryNext.tour.durationLabel, locale))} · ${escape(tr(primaryNext.tour.regionLabel, locale))}</span>
          </span>
          ${autoNextMs > 0 ? '<span class="audio-outro-next-progress" aria-hidden="true"><i></i></span>' : ''}
        </button>
        ${secondaryNext ? `
          <button type="button" class="audio-outro-alt-btn" data-outro-start-tour="${escape(secondaryNext.tour.id)}">
            <span>${escape(tr('Or listen to', locale))}: <strong>${escape(tr(secondaryNext.tour.title, locale))}</strong></span>
            <span aria-hidden="true">›</span>
          </button>
        ` : ''}
      </div>
    ` : '';

    const booksHtml = books.length ? `
      <div class="audio-outro-books">
        <p class="audio-outro-books-label">${escape(tr('Continue the Lore · Companion Books', locale))}</p>
        <div class="audio-outro-books-row">
          ${books.map(book => {
            const audible = audibleListing(book, locale);
            return `
              <div class="audio-outro-book">
                <img src="${escape(book.cover)}" alt="${escape(book.title)}" loading="lazy" width="42" height="60">
                <div class="audio-outro-book-meta">
                  <strong>${escape(book.title)}</strong>
                  <div class="audio-outro-book-links">
                    <a href="${escape(book.href)}" target="_blank" rel="noopener">${escape(tr('Library', locale))} ↗</a>
                    ${audible ? `<a class="is-audible" href="${escape(audible.url)}" target="_blank" rel="sponsored noopener noreferrer">Audible ↗</a>` : ''}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    if (outroBody) {
      const voicePart = voice?.shortName ? `Narrated by ${voice.shortName}` : '';
      const metaParts = [tr(tour.durationLabel, locale), voicePart].filter(Boolean).join(' · ');
      outroBody.innerHTML = `
        <p class="audio-outro-kicker">
          <span class="audio-outro-check" aria-hidden="true">✓</span>
          ${escape(tr('Tour Complete', locale))} · ${escape(categoryText)}
        </p>
        <h2 class="audio-outro-heading">${escape(tr(tour.title, locale))}</h2>
        <p class="audio-outro-epilogue">${escape(pres.epilogue)}</p>
        <p class="audio-outro-meta">${escape(metaParts)}</p>
        ${nextCardHtml}
        ${booksHtml}
        <div class="audio-outro-actions">
          <button type="button" class="audio-outro-btn audio-outro-btn--primary" data-outro-action="replay">
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 6.5A5 5 0 1 1 4.5 11.4"/><path d="M3 3.2v3.6h3.6"/></svg>
            ${escape(tr('Replay Tour', locale))}
          </button>
          <button type="button" class="audio-outro-btn" data-outro-action="share">
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="3.5" r="1.75"/><circle cx="4" cy="8" r="1.75"/><circle cx="12" cy="12.5" r="1.75"/><path d="m5.6 7.1 4.8-2.7M5.6 8.9l4.8 2.7"/></svg>
            <span>${escape(tr('Share Tour', locale))}</span>
          </button>
          <a class="audio-outro-btn" href="${escape(allToursHref)}">${escape(tr('All Audio Tours', locale))}</a>
          <button type="button" class="audio-outro-btn" data-outro-action="explore">${escape(tr('Explore Atlas', locale))}</button>
        </div>
      `;
    }

    container.hidden = false;
    outroCard.hidden = false;
    outroCard.removeAttribute('aria-hidden');
    outroCard.classList.remove('is-visible');
    void outroCard.offsetWidth;
    requestAnimationFrame(() => outroCard.classList.add('is-visible'));
  }

  function hideOutroCard() {
    outroHandlers = null;
    if (!outroCard || outroCard.hidden) return;
    outroCard.classList.remove('is-visible');
    outroCard.setAttribute('aria-hidden', 'true');
    if (outroCardHideTimer) clearTimeout(outroCardHideTimer);
    outroCardHideTimer = setTimeout(() => {
      outroCardHideTimer = 0;
      if (!outroCard.classList.contains('is-visible')) outroCard.hidden = true;
    }, 650);
  }

  function hide() {
    clearQueue();
    clearSwapTimer();
    clearEcho();
    pendingToken++;
    pendingCueKey = '';
    live3DToken++;
    deactivateLive3D();
    container.classList.remove('is-active');
  }

  function clear() {
    clearQueue();
    clearSwapTimer();
    clearEcho();
    titleSkipHandler = null;
    outroHandlers = null;
    if (titleCardHideTimer) {
      clearTimeout(titleCardHideTimer);
      titleCardHideTimer = 0;
    }
    if (outroCardHideTimer) {
      clearTimeout(outroCardHideTimer);
      outroCardHideTimer = 0;
    }
    if (bookSwapTimer) {
      clearTimeout(bookSwapTimer);
      bookSwapTimer = 0;
    }
    pendingToken++;
    pendingCueKey = '';
    live3DToken++;
    bookToken += 1;
    currentSrc = '';
    currentTitle = '';
    currentCueKey = '';
    currentKind = '';
    currentOrientation = '';
    currentCorner = STAGE_CORNERS[0];
    cornerIndex = -1;
    revealIndex = -1;
    cutoutRevealIndex = -1;
    currentBookId = '';
    pausedState = false;
    deactivateLive3D();
    if (ambient3D) {
      ambient3D.dispose?.();
      ambient3D = null;
      ambient3DInitPromise = null;
    }
    delete container.dataset.kind;
    delete container.dataset.orientation;
    delete container.dataset.corner;
    delete container.dataset.reveal;
    delete container.dataset.cutout;
    delete container.dataset.paused;
    container.classList.remove('is-active');
    slotA?.classList.remove('is-visible');
    slotB?.classList.remove('is-visible');
    delete slotA?.dataset.orientation;
    delete slotB?.dataset.orientation;
    delete slotA?.dataset.reveal;
    delete slotB?.dataset.reveal;
    delete slotA?.dataset.cutout;
    delete slotB?.dataset.cutout;
    if (titleCard) {
      titleCard.classList.remove('is-visible');
      titleCard.hidden = true;
    }
    if (outroCard) {
      outroCard.classList.remove('is-visible');
      outroCard.hidden = true;
    }
    if (bookDock) {
      bookDock.classList.remove('is-visible');
      bookDock.hidden = true;
    }
    container.hidden = true;
  }

  return { show, hide, clear, setPaused, setPanelExpanded, setBook, showTitleCard, hideTitleCard, showOutroCard, hideOutroCard };
}
