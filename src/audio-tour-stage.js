// Talk-track-synchronized concept art & character portrait stage for Audio Tours.
// Renders in front of the map canvas and strictly behind all atlas UI controls.
import { escape } from './cartography.js';
import { getLocale, localizePath, tr } from './i18n.js';
import { audibleListing, bookPath } from './library-paths.js';
import { raidBossArtByTour } from './audio-tours-boss-cues.js';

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
]);

function isPreFallArthas({ tour, stop, stopIndex }) {
  if (stop?.id && ARTHAS_PRE_FALL_STOPS.has(stop.id)) return true;
  if (tour?.id === 'arthas-menethil' && Number.isInteger(stopIndex)) return stopIndex <= 4;
  if (tour?.id === 'fall-of-lordaeron' && Number.isInteger(stopIndex)) return stopIndex <= 2;
  return false;
}

const ILLIDAN_PRE_OUTLAND_STOPS = new Set([
  'maelstrom-amber-eyes',
  'hyjal-second-well',
  'felwood-skull-of-guldan',
]);

const ANDUIN_YOUTH_STOPS = new Set(['stormwind-boy-king', 'pandaria-divine-bell']);
const THRALL_EARLY_STOPS = new Set(['frostfire-frostwolf-blood', 'hillsbrad-durnholde']);
const PRE_SHADOWLANDS_BFA_STOPS = new Set(['teldrassil-burning', 'teldrassil-and-lordaeron']);

const topicArtworkCues = [
  // ── Tier 1: Specific Raid Bosses, Villains, Artifacts & Iconic Moments ─
  { pattern: /\b(Majordomo Executus|Lucifron|Magmadar|Baron Geddon|Golemagg|Sulfuron Harbinger)\b/i, src: '/src/audio-tours/art/ragnaros.webp', title: 'Ragnaros & the Molten Core', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vaelastrasz|Razorgore|Chromaggus|Lord Victor Nefarius)\b/i, src: '/src/audio-tours/art/nefarian.webp', title: 'Blackwing Lair', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Twin Emperors|Vek’lor|Vek’nilash|Prophet Skeram|Princess Huhuran|Ouro)\b/i, src: '/src/audio-tours/art/cthun.webp', title: 'Temple of Ahn’Qiraj', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Attumen|Moroes|Opera Hall|Shade of Aran|Netherspite|Gamesman’s Hall)\b/i, src: '/src/audio-tours/art/karazhan.webp', title: 'Karazhan', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Naj’entus|Supremus|Shade of Akama|Teron Gorefiend|Reliquary of Souls|Mother Shahraz|Illidari Council)\b/i, src: '/src/home-tour-illidan.webp', title: 'The Black Temple', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Brutallus|Felmyst|Eredar Twins|Sacrolash|Alythess|M’uru|Entropius|Anveena)\b/i, src: '/src/audio-tours/art/kiljaeden.webp', title: 'Sunwell Plateau', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Anub’Rekhan|Faerlina|Maexxna|Heigan|Loatheb|Patchwerk|Thaddius|Sapphiron)\b/i, src: '/src/audio-tours/art/kelthuzad.webp', title: 'Naxxramas', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Flame Leviathan|XT-002|Kologarn|Hodir|Thorim|Freya|Mimiron|General Vezax)\b/i, src: '/src/audio-tours/art/ulduar.webp', title: 'Keepers of Ulduar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Lord Marrowgar|Lady Deathwhisper|Deathbringer Saurfang|Professor Putricide|Festergut|Rotface|Blood-Queen Lana’thel|Lana’thel|Valithria)\b/i, src: '/src/audio-tours/art/icecrown-citadel.webp', title: 'Icecrown Citadel', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Beth’tilac|Lord Rhyolith|Alysrazor|Shannox|Baleroc|Majordomo Staghelm|Fandral Staghelm|Sulfuron Keep)\b/i, src: '/src/audio-tours/art/ragnaros.webp', title: 'The Firelands', credit: 'Blizzard Entertainment', kind: 'concept', allow: ({ tour }) => tour?.id !== 'raid-temple-of-ahnqiraj' },
  { pattern: /\b(Morchok|Warlord Zon’ozz|Yor’sahj|Hagara|Warmaster Blackhorn|Spine of Deathwing|Madness of Deathwing)\b/i, src: '/src/audio-tours/art/deathwing.webp', title: 'Dragon Soul', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Jin’rokh|Horridon|Tortos|Megaera|Ji-Kun|Durumu|Primordius|Dark Animus|Iron Qon|Twin Empyreans|Ra-den)\b/i, src: '/src/audio-tours/art/lei-shen.webp', title: 'Throne of Thunder', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Immerseus|Norushen|Sha of Pride|Galakras|General Nazgrim|Malkorok|Siegecrafter|Paragons of the Klaxxi)\b/i, src: '/src/audio-tours/art/garrosh-hellscream.webp', title: 'Siege of Orgrimmar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Oregorger|Hans’gar|Franzok|Beastlord Darmac|Operator Thogar|Iron Maidens|Blast Furnace|Kromog)\b/i, src: '/src/audio-tours/art/blackhand.webp', title: 'Blackrock Foundry', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kormrok|Shadow-Lord Iskar|Socrethar|Fel Lord Zakuun|Xhul’horac|Tyrant Velhari|Hellfire Citadel)\b/i, src: '/src/audio-tours/art/archimonde.webp', title: 'Hellfire Citadel', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Skorpyron|Chronomatic Anomaly|Trilliax|Spellblade Aluriel|Krosus|High Botanist Tel’arn|Star Augur Etraeus)\b/i, src: '/src/audio-tours/art/elisande.webp', title: 'The Nighthold', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Goroth|Demonic Inquisition|Harjatan|Mistress Sassz’ine|Sisters of the Moon|Desolate Host|Maiden of Vigilance|Fallen Avatar)\b/i, src: '/src/audio-tours/art/tomb-of-sargeras.webp', title: 'Tomb of Sargeras', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Garothi Worldbreaker|Felhounds of Sargeras|Portal Keeper Hasabel|Imonar|Kin’garoth|Coven of Shivarra|Varimathras|Aggramar)\b/i, src: '/src/audio-tours/art/argus-the-unmaker.webp', title: 'Antorus, the Burning Throne', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Commander Sivara|Blackwater Behemoth|Radiance of Azshara|Lady Ashvane|Priscilla Ashvane|Orgozoa|Queen’s Court|Za’qul)\b/i, src: '/src/audio-tours/art/queen-azshara.webp', title: 'The Eternal Palace', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Maut|Prophet Skitra|Dark Inquisitor Xanesh|Shad’har|Drest’agath|Il’gynoth|Vexiona|Carapace of N’Zoth)\b/i, src: '/src/audio-tours/art/nzoth.webp', title: 'Ny’alotha, the Waking City', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Shriekwing|Huntsman Altimor|Hungering Destroyer|Artificer Xy’mox|Lady Inerva|Council of Blood|Sludgefist|Stone Legion Generals|Remornia)\b/i, src: '/src/audio-tours/art/sire-denathrius.webp', title: 'Castle Nathria', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vigilant Guardian|Skolex|Dausegne|Prototype Pantheon|Lihuvim|Halondrus|Lords of Dread|Rygelon|Sepulcher)\b/i, src: '/src/audio-tours/art/zovaal.webp', title: 'Sepulcher of the First Ones', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gnarlroot|Igira|Volcoross|Council of Dreams|Larodar|Nymue|Smolderon|Tindral Sageswift|Fyr’alath)\b/i, src: '/src/audio-tours/art/fyrakk.webp', title: 'Amirdrassil, the Dream’s Hope', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ulgrax|Bloodbound Horror|Sikran|Rasha’nan|Broodtwister Ovi’nax|Ky’veza|Silken Court|Anub’arash|Takazj)\b/i, src: '/src/audio-tours/art/queen-ansurek.webp', title: 'Nerub-ar Palace', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Imperator Averzian|Vorasius|Salhadaar|Vaelgor|Ezzorak|Lightblinded Vanguard|Crown of the Cosmos|Voidspire)\b/i, src: '/src/audio-tours/art/xalatath.webp', title: 'The Voidspire', credit: 'Blizzard Entertainment', kind: 'concept' },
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
  { pattern: /\b(Kel’Thuzad|Kel'Thuzad)\b/i, src: '/src/audio-tours/art/kelthuzad.webp', title: 'Kel’Thuzad', credit: 'Blizzard Entertainment', kind: 'concept' },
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
  { pattern: /\b(Dragon Soul)\b/i, src: '/src/audio-tours/art/wyrmrest-temple.webp', title: 'The Dragon Soul', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ultraxion)\b/i, src: '/src/audio-tours/art/ultraxion.webp', title: 'Ultraxion', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Neptulon)\b/i, src: '/src/audio-tours/art/neptulon.webp', title: 'Neptulon the Tidehunter', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Deathwing|Neltharion|Destroyer)\b/i, src: '/src/audio-tours/art/deathwing.webp', title: 'Deathwing the Destroyer', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Lei Shen|Thunder King)\b/i, src: '/src/audio-tours/art/lei-shen.webp', title: 'Lei Shen, the Thunder King', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Y’Shaarj|Y'Shaarj)\b/i, src: '/src/audio-tours/art/yshaarj.webp', title: 'Y’Shaarj', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sha of Doubt|Sha of Fear|awakening Sha)\b/i, src: '/src/audio-tours/art/sha-of-doubt.webp', title: 'The Sha of Pandaria', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kilrogg|Deadeye)\b/i, src: '/src/audio-tours/art/kilrogg-deadeye.webp', title: 'Kilrogg Deadeye', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Mannoroth)\b/i, src: '/src/audio-tours/art/mannoroth.webp', title: 'Mannoroth the Destructor', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Magtheridon)\b/i, src: '/src/audio-tours/art/magtheridon.webp', title: 'Magtheridon', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Lady Vashj|Vashj(?![’']ir\b)|Coilfang)\b/i, src: '/src/audio-tours/art/lady-vashj.webp', title: 'Lady Vashj', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kael’thas|Kael'thas|Tempest Keep)\b/i, src: '/src/audio-tours/art/kaelthas.webp', title: 'Prince Kael’thas Sunstrider', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tomb of Sargeras|Broken Shore)\b/i, src: '/src/audio-tours/art/tomb-of-sargeras.webp', title: 'Tomb of Sargeras', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gul’dan|Gul'dan)\b/i, src: '/src/audio-tours/art/guldan.webp', title: 'Gul’dan', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kil’jaeden|Kil'jaeden|Deceiver)\b/i, src: '/src/audio-tours/art/kiljaeden.webp', title: 'Kil’jaeden the Deceiver', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Archimonde|Defiler)\b/i, src: '/src/audio-tours/art/archimonde.webp', title: 'Archimonde the Defiler', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tichondrius)\b/i, src: '/src/audio-tours/art/tichondrius.webp', title: 'Tichondrius the Darkener', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Xe’ra|Xe'ra)\b/i, src: '/src/audio-tours/art/xera.webp', title: 'Xe’ra, Prime Naaru', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sword of Sargeras|Gorribal|Azerite)\b/i, src: '/src/audio-tours/art/sword-of-sargeras.webp', title: 'The Sword of Sargeras', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sargeras|Dark Titan)\b/i, src: '/src/audio-tours/art/sargeras.webp', title: 'Sargeras, the Dark Titan', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Argus the Unmaker)\b/i, src: '/src/audio-tours/art/argus-the-unmaker.webp', title: 'Argus the Unmaker', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Xavius|Emerald Nightmare)\b/i, src: '/src/audio-tours/art/xavius.webp', title: 'Xavius, Nightmare Lord', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Elisande)\b/i, src: '/src/audio-tours/art/elisande.webp', title: 'Grand Magistrix Elisande', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Odyn)\b/i, src: '/src/audio-tours/art/odyn.webp', title: 'Odyn, Prime Designate', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Helya|Helheim)\b/i, src: '/src/audio-tours/art/helya.webp', title: 'Helya', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(G’huun|G'huun|Uldir)\b/i, src: '/src/audio-tours/art/ghuun.webp', title: 'G’huun', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Battle of Dazar’alor|Battle of Dazar'alor)\b/i, src: '/src/audio-tours/art/battle-of-dazaralor.webp', title: 'Battle of Dazar’alor', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Battle for Lordaeron)\b/i, src: '/src/audio-tours/art/battle-for-lordaeron.webp', title: 'Battle for Lordaeron', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Queen Azshara|Azshara|Eternal Palace)\b/i, src: '/src/audio-tours/art/queen-azshara.webp', title: 'Queen Azshara', credit: 'Blizzard Entertainment', kind: 'concept' },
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
  { pattern: /\b(Primal Incarnates|Incarnates)\b/i, src: '/src/audio-tours/art/primal-incarnates.webp', title: 'The Primal Incarnates', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gallywix|Gallagio)\b/i, src: '/src/audio-tours/art/gallywix.webp', title: 'Chrome King Gallywix', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gazlowe)\b/i, src: '/src/audio-tours/art/gazlowe.webp', title: 'Monte Gazlowe', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Undermine)\b/i, src: '/src/audio-tours/art/undermine.webp', title: 'Undermine', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ansurek|Nerub-ar)\b/i, src: '/src/audio-tours/art/queen-ansurek.webp', title: 'Queen Ansurek', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dimensius|All-Devouring)\b/i, src: '/src/audio-tours/art/dimensius.webp', title: 'Dimensius the All-Devouring', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Xal’atath|Xal'atath|Harbinger|Dark Heart)\b/i, src: '/src/audio-tours/art/xalatath.webp', title: 'Xal’atath, Harbinger of the Void', credit: 'Blizzard Entertainment', kind: 'concept' },

  // ── Tier 2: Core Iconic Heroes, Monarchs, Aspects & Character Sagas ──
  { pattern: /\b(Saurfang)\b/i, src: '/src/audio-tours/art/varok-saurfang.webp', title: 'Varok Saurfang', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Sylvanas|Ranger-General|Banshee|Dark Lady)\b/i, src: '/src/home-tour-sylvanas.webp', title: 'Sylvanas Windrunner', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Lich King|Frozen Throne|Helm of Domination)\b/i, src: '/src/home-tour-arthas.webp', title: 'The Frozen Throne', credit: 'Icecrown Citadel', kind: 'concept', allow: ctx => ctx.stop?.id !== 'tirisfal-golden-heir' && ctx.stop?.id !== 'andorhal-cursed-grain' && ctx.stop?.id !== 'stratholme-culling' && ctx.stop?.id !== 'howling-fjord-landfall' },
  { pattern: /\b(Frostmourne)\b/i, src: '/src/audio-tours/art/frostmourne.webp', title: 'Frostmourne', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Invincible)\b/i, src: '/src/audio-tours/art/invincible.webp', title: 'Invincible', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Anasterian)\b/i, src: '/src/audio-tours/art/anasterian-sunstrider.webp', title: 'King Anasterian Sunstrider', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Antonidas)\b/i, src: '/src/audio-tours/art/antonidas.webp', title: 'Archmage Antonidas', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Uther|Lightbringer)\b/i, src: '/src/audio-tours/art/uther.webp', title: 'Uther the Lightbringer', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Terenas)\b/i, src: '/src/audio-tours/art/terenas.webp', title: 'King Terenas Menethil II', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Mal’Ganis|Mal'Ganis)\b/i, src: '/src/audio-tours/art/malganis.webp', title: 'Mal’Ganis the Dreadlord', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Jaina|Proudmoore|Theramore)\b/i, src: '/src/audio-tours/art/jaina-proudmoore.webp', title: 'Jaina Proudmoore', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Stratholme)\b/i, src: '/src/audio-tours/art/stratholme.webp', title: 'Stratholme', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Arthas|Menethil)\b/i, src: '/src/audio-tours/art/arthas-prince.webp', title: 'Prince Arthas Menethil', credit: 'WoWCosmos Original Art', kind: 'character', allow: ctx => isPreFallArthas(ctx) },
  { pattern: /\b(Arthas|Menethil)\b/i, src: '/src/audio-tours/art/arthas-lich-king.webp', title: 'Arthas, the Lich King', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !isPreFallArthas(ctx) },
  { pattern: /\b(Maiev|Shadowsong)\b/i, src: '/src/audio-tours/art/maiev.webp', title: 'Maiev Shadowsong', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Illidan|Betrayer|Demon Hunters?|Illidari)\b/i, src: '/src/home-tour-illidan.webp', title: 'Illidan & the Black Temple', credit: 'WoWCosmos Original Art', kind: 'concept', allow: ctx => !ILLIDAN_PRE_OUTLAND_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Faerin(?:\s+Lothar)?|Arathi Expedition)\b/i, src: '/src/audio-tours/art/faerin-lothar.webp', title: 'Faerin Lothar', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Anduin Lothar|(?<!Faerin\s)Lothar)\b/i, src: '/src/audio-tours/art/anduin-lothar.webp', title: 'Anduin Lothar', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(King Llane|Llane Wrynn|Llane)\b/i, src: '/src/audio-tours/art/llane-wrynn.webp', title: 'King Llane Wrynn', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Varian Wrynn|King Varian)\b/i, src: '/src/audio-tours/art/varian-wrynn.webp', title: 'King Varian Wrynn', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Prophet Velen|Velen)\b/i, src: '/src/audio-tours/art/velen.webp', title: 'Prophet Velen', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Anduin|Shalamayne)\b/i, src: '/src/audio-tours/art/anduin-wrynn.webp', title: 'Anduin Wrynn', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !ANDUIN_YOUTH_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Liam Greymane|Liam)\b/i, src: '/src/audio-tours/art/liam-greymane.webp', title: 'Prince Liam Greymane', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Greymane)\b/i, src: '/src/audio-tours/art/genn-greymane.webp', title: 'King Genn Greymane', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Val’kyr|Val'kyr)\b/i, src: '/src/audio-tours/art/valkyr.webp', title: 'The Val’kyr', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sorcerer-Thane Thaurissan|Sorcerer-Thane)\b/i, src: '/src/audio-tours/art/sorcerer-thane-thaurissan.webp', title: 'Sorcerer-Thane Thaurissan', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Modimus Anvilmar|Anvilmar)\b/i, src: '/src/audio-tours/art/modimus-anvilmar.webp', title: 'High King Modimus Anvilmar', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Dagran)\b/i, src: '/src/audio-tours/art/dagran-thaurissan-ii.webp', title: 'Dagran Thaurissan II', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\bMoira(?:\s+Thaurissan)?\b/i, src: '/src/audio-tours/art/moira-thaurissan.webp', title: 'Moira Thaurissan', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Magni|Diamond King)\b/i, src: '/src/audio-tours/art/magni-bronzebeard.webp', title: 'Magni Bronzebeard', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Brann)\b/i, src: '/src/audio-tours/art/brann-bronzebeard.webp', title: 'Brann Bronzebeard', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Muradin)\b/i, src: '/src/audio-tours/art/muradin-bronzebeard.webp', title: 'Muradin Bronzebeard', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Draka)\b/i, src: '/src/audio-tours/art/draka.webp', title: 'Draka of the Frostwolves', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Durotan)\b/i, src: '/src/audio-tours/art/durotan.webp', title: 'Durotan of the Frostwolves', credit: 'Blizzard Entertainment', kind: 'concept' },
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
  { pattern: /\b(Thrall|Frostwolf|World-Shaman|Doomhammer)\b/i, src: '/src/audio-tours/art/thrall.webp', title: 'Thrall, Son of Frostwolf', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !THRALL_EARLY_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Khadgar)\b/i, src: '/src/audio-tours/art/khadgar.webp', title: 'Archmage Khadgar', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Alleria)\b/i, src: '/src/audio-tours/art/alleria-windrunner.webp', title: 'Alleria Windrunner', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Turalyon)\b/i, src: '/src/audio-tours/art/turalyon.webp', title: 'High Exarch Turalyon', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Malfurion)\b/i, src: '/src/audio-tours/art/malfurion-stormrage.webp', title: 'Malfurion Stormrage', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Tyrande|Whisperwind)\b/i, src: '/src/audio-tours/art/tyrande-whisperwind.webp', title: 'Tyrande Whisperwind', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Cenarius)\b/i, src: '/src/audio-tours/art/cenarius.webp', title: 'Cenarius, Lord of the Forest', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Malygos|Nexus)\b/i, src: '/src/audio-tours/art/malygos.webp', title: 'Malygos the Spell-Weaver', credit: 'Blizzard Entertainment', kind: 'concept', allow: ({ tour }) => tour?.id !== 'raid-karazhan' },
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
  { pattern: /\b(Karazhan|(?<!Spellbook of )Medivh)\b/i, src: '/src/audio-tours/art/karazhan.webp', title: 'Karazhan', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Black Temple|Karabor)\b/i, src: '/src/home-tour-illidan.webp', title: 'The Black Temple', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Sunwell Plateau)\b/i, src: '/src/audio-tours/titles/title-kaelthas-sunwell.webp', title: 'Sunwell Plateau', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Zul’Aman|Zul'Aman|Amani)\b/i, src: '/src/lore-zulaman.webp', title: 'Zul’Aman', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sunwell|Silvermoon)\b/i, src: '/src/lore-silvermoon.webp', title: 'Silvermoon & the Sunwell', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Icecrown Citadel|Icecrown)\b/i, src: '/src/audio-tours/art/icecrown-citadel.webp', title: 'Icecrown Citadel', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Antorus|Burning Throne|Pantheon)\b/i, src: '/src/audio-tours/titles/chronicle-sargeras-burning-crusade.webp', title: 'Antorus, the Burning Throne', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Dazar’alor|Dazar'alor|Zuldazar)\b/i, src: '/src/audio-tours/art/dazaralor.webp', title: 'Dazar’alor', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Boralus|Tiragarde|Kul Tiras)\b/i, src: '/src/audio-tours/art/boralus.webp', title: 'Boralus, Kul Tiras', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Drustvar|Heartsbane|Drust)\b/i, src: '/src/audio-tours/art/drustvar.webp', title: 'Drustvar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Stormsong|Tidesages?)\b/i, src: '/src/audio-tours/art/stormsong-valley.webp', title: 'Stormsong Valley', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nazmir)\b/i, src: '/src/audio-tours/art/nazmir.webp', title: 'Nazmir', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vol’dun|Vol'dun|Vulpera|Sethrak)\b/i, src: '/src/audio-tours/art/voldun.webp', title: 'Vol’dun', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nazjatar)\b/i, src: '/src/audio-tours/titles/title-queen-azshara.webp', title: 'Nazjatar', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Ny’alotha|Ny'alotha|Waking City)\b/i, src: '/src/audio-tours/art/nyalotha.webp', title: 'Ny’alotha, the Waking City', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dalaran)\b/i, src: '/src/audio-tours/art/dalaran.webp', title: 'Dalaran', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Suramar|Nightwell)\b/i, src: '/src/audio-tours/art/suramar.webp', title: 'Suramar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Azsuna|Farondis)\b/i, src: '/src/audio-tours/art/azsuna.webp', title: 'Azsuna', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Zangarmarsh)\b/i, src: '/src/audio-tours/art/zangarmarsh.webp', title: 'Zangarmarsh', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Shattrath|Aldor|Scryers)\b/i, src: '/src/audio-tours/art/shattrath-city.webp', title: 'Shattrath City', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Auchindoun|Terokkar)\b/i, src: '/src/audio-tours/titles/chronicle-shattered-outland.webp', title: 'Auchindoun & Terokkar', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Oshu’gun|Oshu'gun)\b/i, src: '/src/audio-tours/art/oshugun.webp', title: 'Oshu’gun', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nagrand)\b/i, src: '/src/audio-tours/art/nagrand.webp', title: 'Nagrand', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vrykul)\b/i, src: '/src/audio-tours/art/vrykul.webp', title: 'The Vrykul', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Coldarra|Borean Tundra)\b/i, src: '/src/audio-tours/art/coldarra.webp', title: 'Coldarra & Borean Tundra', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Grizzly Hills|Vordrassil)\b/i, src: '/src/audio-tours/art/grizzly-hills.webp', title: 'Grizzly Hills', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Valley of the Four Winds|Four Winds|Stormstout)\b/i, src: '/src/audio-tours/art/valley-of-the-four-winds.webp', title: 'Valley of the Four Winds', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Townlong|Serpent’s Spine|Serpent's Spine)\b/i, src: '/src/audio-tours/art/townlong-steppes.webp', title: 'Townlong Steppes', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ashenvale|Moonwell|Sentinels)\b/i, src: '/src/audio-tours/art/ashenvale.webp', title: 'Ashenvale', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Elwynn|Northshire|Goldshire)\b/i, src: '/src/audio-tours/art/elwynn-forest.webp', title: 'Elwynn Forest', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tirisfal)\b/i, src: '/src/audio-tours/art/tirisfal-glades.webp', title: 'Tirisfal Glades', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Eredath|Mac’Aree|Mac'Aree)\b/i, src: '/src/argus-skybox.webp', title: 'Eredath, Argus', credit: 'WoWCosmos Atlas', kind: 'concept' },
  { pattern: /\b(Telogrus)\b/i, src: '/src/audio-tours/art/telogrus-rift.webp', title: 'Telogrus Rift', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Firelands|Sulfuron Keep)\b/i, src: '/src/elemental-firelands.webp', title: 'The Firelands', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vashj’ir|Vashj'ir|Throne of the Tides)\b/i, src: '/src/elemental-throne-of-the-tides.webp', title: 'Throne of the Tides', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Skywall|Al’Akir|Al'Akir|Vortex Pinnacle)\b/i, src: '/src/elemental-throne-of-the-four-winds.webp', title: 'Skywall & Throne of the Four Winds', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Deepholm|World Pillar)\b/i, src: '/src/deepholm-chart.webp', title: 'Deepholm', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Elemental Planes?)\b/i, src: '/src/audio-tours/art/elemental-plane.webp', title: 'The Elemental Planes', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Oribos|Arbiter)\b/i, src: '/src/shadowlands-oribos.webp', title: 'Oribos, the Eternal City', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Bastion|Kyrian)\b/i, src: '/src/shadowlands-bastion.webp', title: 'Bastion', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Maldraxxus|Necrolords?)\b/i, src: '/src/shadowlands-maldraxxus.webp', title: 'Maldraxxus', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ardenweald|Winter Queen)\b/i, src: '/src/shadowlands-ardenweald.webp', title: 'Ardenweald', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Revendreth|Renathal)\b/i, src: '/src/shadowlands-revendreth.webp', title: 'Revendreth', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Zereth Mortis|First Ones)\b/i, src: '/src/shadowlands-zereth.webp', title: 'Zereth Mortis', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Korthia)\b/i, src: '/src/shadowlands-korthia.webp', title: 'Korthia, City of Secrets', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(The Maw|Torghast|Mawsworn)\b/i, src: '/src/shadowlands-maw.webp', title: 'The Maw & Torghast', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vindicaar|starship|Exodar|Army of the Light)\b/i, src: '/src/home-feature-starships.webp', title: 'Dimensional Starships of the Light', credit: 'WoWCosmos Atlas', kind: 'concept' },
  { pattern: /\b(Voidstorm|Predacea)\b/i, src: '/src/lore-voidstorm.webp', title: 'The Voidstorm', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gilneas|Worgen)\b/i, src: '/src/audio-tours/art/gilneas.webp', title: 'Gilneas', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Quel’Thalas|Quel'Thalas|Eversong|Dead Scar)\b/i, src: '/src/lore-eversong.webp', title: 'Eversong Woods', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ironforge|Dun Morogh|Khaz Modan)\b/i, src: '/src/audio-tours/titles/title-bronzebeard-ironforge.webp', title: 'Ironforge, Mountain Fortress', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Wildhammer|Hinterlands|Aerie Peak|gryphons?)\b/i, src: '/src/lore-hinterlands.webp', title: 'The Hinterlands', credit: 'Warcraft Concept Art', kind: 'concept' },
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
  { pattern: /\b(Dread Wastes|kypari|mantid)\b/i, src: '/src/audio-tours/titles/expansion-mists.webp', title: 'Dread Wastes, Pandaria', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Divine Bell|Sha of Hatred)\b/i, src: '/src/audio-tours/art/sha-of-doubt.webp', title: 'The Sha of Pandaria', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Waking Shores|Obsidian Citadel)\b/i, src: '/src/audio-tours/titles/expansion-dragonflight.webp', title: 'The Waking Shores', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Forgotten Shore|First Legion)\b/i, src: '/src/audio-tours/art/coldarra.webp', title: 'Expedition to Northrend', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(gilded plains|Four Covenants|afterlife)\b/i, src: '/src/shadowlands-oribos.webp', title: 'The Shadowlands', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Mardum|Sargerite|Fel Hammer)\b/i, src: '/src/home-tour-illidan.webp', title: 'Mardum & the Illidari', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Worldsoul Saga|encroaching Void)\b/i, src: '/src/lore-voidstorm.webp', title: 'The Worldsoul Saga', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Stormwind)\b/i, src: '/src/audio-tours/titles/title-anduin-stormwind.webp', title: 'Stormwind City', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Orgrimmar)\b/i, src: '/src/audio-tours/art/orgrimmar.webp', title: 'Orgrimmar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Undercity|Forsaken(?!\s+blight\b))\b/i, src: '/src/audio-tours/art/undercity.webp', title: 'The Undercity', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Plaguelands|Andorhal)\b/i, src: '/src/lore-eastern-plaguelands.webp', title: 'Plaguelands of Lordaeron', credit: 'Warcraft Concept Art', kind: 'concept' },
  { pattern: /\b(Dragon Isles|Aspects)\b/i, src: '/src/audio-tours/titles/expansion-dragonflight.webp', title: 'The Dragon Isles', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Outland|Draenor|Hellfire)\b/i, src: '/src/audio-tours/titles/expansion-burning-crusade.webp', title: 'Beyond the Dark Portal', credit: 'WoWCosmos Original Art', kind: 'concept', allow: ({ tour }) => tour?.id !== 'raid-blackrock-foundry' && tour?.id !== 'raid-hellfire-citadel' },
  { pattern: /\b(Sundering|Maelstrom)\b/i, src: '/src/audio-tours/titles/expansion-cataclysm.webp', title: 'The Maelstrom', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Shadowlands)\b/i, src: '/src/audio-tours/titles/expansion-shadowlands.webp', title: 'The Shadowlands', credit: 'WoWCosmos Original Art', kind: 'concept', allow: ctx => !PRE_SHADOWLANDS_BFA_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Pandaria|Vale of Eternal Blossoms|Jade Forest)\b/i, src: '/src/audio-tours/titles/expansion-mists.webp', title: 'Pandaria', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Khaz Algar|Hallowfall|Radiant Song|Earthen(?!\s+Ring\b))\b/i, src: '/src/audio-tours/titles/expansion-the-war-within.webp', title: 'Khaz Algar', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Northrend|Storm Peaks|Dragonblight|Howling Fjord)\b/i, src: '/src/audio-tours/titles/expansion-wrath.webp', title: 'Northrend', credit: 'WoWCosmos Original Art', kind: 'concept' },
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
  return (s || "").toLowerCase().replace(/[’'`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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

function resolveRaidBossCue(tour, stop, sentence, ratio) {
  if (tour?.category !== "raid-chronicle") return null;
  const cues = bossCuesForRaidTour(tour.id);
  if (!cues.length) return null;
  const normSent = normBossKey(sentence);
  // 1. Special Karazhan Chess Event painterly cue
  if (tour.id === "raid-karazhan" && /\bchess\b/i.test(normSent)) {
    return {
      src: "/src/audio-tours/art/raid-karazhan-chess.webp",
      title: "The Chess Event in Gamesman’s Hall · Karazhan",
      credit: "World of Warcraft / WoWCosmos",
      kind: "landscape",
    };
  }
  // 2. Direct sentence match against this raid's bosses (preferring bosses in this chapter's bossFocus first!)
  const focusKeys = (stop.bossFocus || []).map(normBossKey);
  const isFocused = cue => focusKeys.some(fk => fk && (cue.full === fk || cue.full.includes(fk) || fk.includes(cue.full)));
  const prioritized = [...cues.filter(isFocused), ...cues.filter(c => !isFocused(c))];
  if (normSent) {
    for (const cue of prioritized) {
      if (cue.pattern && cue.pattern.test(normSent)) {
        return { src: cue.src, title: cue.title, credit: cue.credit, kind: cue.kind };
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
      return { src: cue.src, title: cue.title, credit: cue.credit, kind: cue.kind };
    }
  }
  return null;
}

const EXCLUDED_SPLASH_RE = new RegExp(`(?:${['load', 'screen'].join('[-_ ]?')}|${['loading', 'screen'].join('[-_ ]?')})`, 'i');

export function resolveStageCue({ tour, stop, stopIndex = undefined, sentence = '', ratio = 0, placeMediaFrame = null }) {
  if (!tour || !stop) return null;
  const resolvedStopIndex = Number.isInteger(stopIndex)
    ? stopIndex
    : (tour.stops ? tour.stops.findIndex(item => item === stop || item.id === stop.id) : -1);
  const ctx = { tour, stop, stopIndex: resolvedStopIndex };
  const zoneCue = placeMediaFrame?.image && !EXCLUDED_SPLASH_RE.test(placeMediaFrame.image)
    ? {
      src: placeMediaFrame.image,
      title: placeMediaFrame.name || stop.placeName,
      credit: placeMediaFrame.credit || '',
      kind: 'concept',
    }
    : null;

  const fallback = tourFallbackArt[tour.id] || {
    src: '/src/home-hero-cosmos.webp',
    title: tour.title,
    credit: 'WoWCosmos Atlas',
    kind: 'concept',
  };

  // For Raid Lore Tours, match this raid's exact bosses first (sentence-synced boss portraits + chapter bossFocus progression).
  const raidBossCue = resolveRaidBossCue(tour, stop, sentence, ratio);
  if (raidBossCue) return withBookLink(raidBossCue);

  // Beat 1 (0%–22%): Establish the location with zone concept art when available.
  if (ratio < 0.22 && zoneCue) return withBookLink(zoneCue);

  // Match the currently spoken sentence to an era-appropriate character portrait, boss, god, or landmark cue.
  const matched = sentence
    ? topicArtworkCues.find(cue => cue.pattern.test(sentence) && (!cue.allow || cue.allow(ctx)))
    : null;

  if (matched) {
    return withBookLink({ src: matched.src, title: matched.title, credit: matched.credit, kind: matched.kind });
  }

  // Prefer the current chapter's actual zone concept art over generic tour hero art to avoid out-of-era spoilers.
  if (zoneCue) return withBookLink(zoneCue);
  return withBookLink(fallback);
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

export function createAudioTourStage(container) {
  if (!container) {
    return {
      show() {}, hide() {}, clear() {}, setPaused() {}, setBook() {},
      showTitleCard() {}, hideTitleCard() {}, showOutroCard() {}, hideOutroCard() {},
    };
  }

  const viewport = container.querySelector('.audio-stage-veil');
  const slotA = container.querySelector('[data-stage-slot="a"]');
  const slotB = container.querySelector('[data-stage-slot="b"]');
  const createBackdrop = key => {
    const existing = viewport?.querySelector(`[data-stage-backdrop="${key}"]`);
    if (existing) return existing;
    const doc = container.ownerDocument;
    if (!viewport || !doc?.createElement || !viewport.insertBefore || !slotA) return null;
    const img = doc.createElement('img');
    img.className = 'audio-stage-backdrop';
    img.dataset.stageBackdrop = key;
    img.alt = '';
    img.decoding = 'async';
    img.setAttribute('aria-hidden', 'true');
    viewport.insertBefore(img, slotA);
    return img;
  };
  const backdropA = createBackdrop('a');
  const backdropB = createBackdrop('b');
  const captionTitle = container.querySelector('.audio-stage-title');
  const captionCredit = container.querySelector('.audio-stage-credit');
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
  let currentKind = '';
  let currentOrientation = '';
  let currentBookId = '';
  let lastSwitchAt = 0;
  let pendingToken = 0;
  let queuedCue = null;
  let queueTimer = 0;
  let bookSwapTimer = 0;
  let bookToken = 0;
  let titleCardHideTimer = 0;
  let outroCardHideTimer = 0;
  let titleSkipHandler = null;
  let outroHandlers = null;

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

  function commitCue(cue, orientation) {
    const nextSlot = activeSlot === 0 ? slotB : slotA;
    const prevSlot = activeSlot === 0 ? slotA : slotB;
    const nextBackdrop = activeSlot === 0 ? backdropB : backdropA;
    const prevBackdrop = activeSlot === 0 ? backdropA : backdropB;
    if (!nextSlot || !prevSlot) return;

    const isCutout = isBossCutoutCue(cue);
    const nextKind = isCutout ? 'boss-cutout' : (cue.kind || 'concept');
    const nextOrientation = isCutout ? 'portrait' : (orientation || (nextKind === 'character' ? 'portrait' : 'landscape'));
    const wasHidden = container.hidden || !container.classList.contains('is-active');

    // Per-slot orientation keeps the viewport locked at a stable aspect ratio so outgoing and
    // incoming images never resize, jump, or alter each other's framing during crossfades.
    if (wasHidden) {
      prevSlot.classList.remove('is-visible');
      prevBackdrop?.classList.remove('is-visible');
    }

    nextSlot.dataset.kind = nextKind;
    nextSlot.dataset.orientation = nextOrientation;
    if (isCutout) nextSlot.dataset.cutout = 'true';
    else delete nextSlot.dataset.cutout;
    nextSlot.src = cue.src;
    nextSlot.alt = cue.title || '';

    if (nextBackdrop) {
      nextBackdrop.classList.remove('is-visible');
      if (nextOrientation === 'portrait' && !isCutout) {
        nextBackdrop.src = cue.src;
        void nextBackdrop.offsetWidth;
        nextBackdrop.classList.add('is-visible');
      } else {
        nextBackdrop.removeAttribute('src');
      }
    }

    container.dataset.kind = nextKind;
    container.dataset.orientation = nextOrientation;
    if (isCutout) container.dataset.cutout = 'true';
    else delete container.dataset.cutout;

    // Restart smooth Ken Burns drift on the incoming slot cleanly while fading out the previous slot.
    nextSlot.classList.remove('is-visible');
    void nextSlot.offsetWidth;
    nextSlot.classList.add('is-visible');
    if (!wasHidden) {
      prevSlot.classList.remove('is-visible');
      prevBackdrop?.classList.remove('is-visible');
    }

    activeSlot = activeSlot === 0 ? 1 : 0;
    currentSrc = cue.src;
    currentKind = nextKind;
    currentOrientation = nextOrientation;
    lastSwitchAt = performance.now();

    if (captionTitle) captionTitle.textContent = cue.title || '';
    if (captionCredit) captionCredit.textContent = cue.credit || '';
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
    requestAnimationFrame(() => requestAnimationFrame(() => container.classList.add('is-active')));
  }

  function preloadAndApply(cue) {
    const token = ++pendingToken;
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
        commitCue(cue, orientation);
      };
      if (typeof preloader.decode === 'function') {
        preloader.decode().then(finish, finish);
      } else {
        finish();
      }
    };
    preloader.onerror = () => {
      /* Keep previous artwork if an image fails to load. */
    };
    preloader.src = cue.src;
  }

  function show(cue, { force = false } = {}) {
    if (!cue?.src) {
      hide();
      return;
    }
    if (cue.src === currentSrc && !container.hidden && container.classList.contains('is-active')) {
      clearQueue();
      return;
    }
    const elapsed = performance.now() - lastSwitchAt;
    const minHoldMs = 2800;
    if (!force && currentSrc && elapsed < minHoldMs) {
      // Queue the latest cue instead of dropping it so fast dramatic beats still land cleanly.
      queuedCue = cue;
      if (!queueTimer) {
        queueTimer = setTimeout(() => {
          queueTimer = 0;
          const next = queuedCue;
          queuedCue = null;
          if (next && next.src !== currentSrc) preloadAndApply(next);
        }, Math.max(80, minHoldMs - elapsed));
      }
      return;
    }
    clearQueue();
    preloadAndApply(cue);
  }

  function setPaused(paused) {
    if (paused) container.dataset.paused = 'true';
    else delete container.dataset.paused;
  }

  function commitBook(book) {
    currentBookId = book.id;
    bookDock.href = book.href;
    bookDock.setAttribute('aria-label', `${book.title} — ${tr('Read in Library', getLocale())}`);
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
    pendingToken++;
    container.classList.remove('is-active');
  }

  function clear() {
    clearQueue();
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
    bookToken += 1;
    currentSrc = '';
    currentKind = '';
    currentOrientation = '';
    currentBookId = '';
    delete container.dataset.kind;
    delete container.dataset.orientation;
    delete container.dataset.cutout;
    delete container.dataset.paused;
    container.classList.remove('is-active');
    slotA?.classList.remove('is-visible');
    slotB?.classList.remove('is-visible');
    backdropA?.classList.remove('is-visible');
    backdropB?.classList.remove('is-visible');
    delete slotA?.dataset.orientation;
    delete slotB?.dataset.orientation;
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

  return { show, hide, clear, setPaused, setBook, showTitleCard, hideTitleCard, showOutroCard, hideOutroCard };
}
