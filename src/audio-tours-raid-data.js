// Boss-by-boss Raid Lore Audio Tours (64 raids — 100% coverage across Classic through Midnight).
export const raidAudioTours = [
  {
    "id": "raid-molten-core",
    "category": "raid-chronicle",
    "raidId": "molten-core",
    "expansion": "classic",
    "title": "Molten Core: Heart of the Firelord",
    "voiceKey": "arkadius",
    "theme": "/src/audio-tours/themes/raid-molten-core.mp3",
    "regionLabel": "Eastern Kingdoms · Blackrock Mountain",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Descend beneath Blackrock Mountain through the volcanic caverns of Molten Core, uncovering the fiery generals of Ragnaros from Lucifron and Magmadar to Majordomo Executus and the Firelord himself.",
    "stops": [
      {
        "id": "blackrock-summoning-scar",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "Thaurissan’s Folly & the Burning Mountain",
        "placeName": "Burning Steppes",
        "placeId": "burning-steppes",
        "route": "#classic/eastern-kingdoms/burning-steppes",
        "audio": "/src/audio-tours/raid-molten-core-blackrock-summoning-scar.mp3",
        "narration": "Molten Core: Heart of the Firelord, an audio tour by WoWCosmos. Two centuries before heroes ever crossed the chains of Blackrock Mountain, desperate Sorcerer-Thane Thaurissan sought an elemental weapon to save his Dark Iron clan from defeat in the War of the Three Hammers. Instead of salvation, his reckless spell tore open the crust beneath the Burning Steppes and dragged Ragnaros the Firelord half-formed out of the Elemental Plane. In a single cataclysmic roar, the Firelord incinerated Thaurissan, raised volcanic Blackrock Spire from shattered stone, and enslaved the surviving Dark Iron dwarves. Deep below Shadowforge City, rivers of magma still boil around the fiery throne where the ancient lord awaits full awakening."
      },
      {
        "id": "flamewaker-vanguard-hounds",
        "eraLabel": "Chapter 2 · The Outer Caverns",
        "title": "Lucifron, Magmadar & the Flamewaker Hunt",
        "placeName": "Molten Core",
        "placeId": "molten-core",
        "route": "#retail/molten-core",
        "floor": 1,
        "bossFocus": [
          "Lucifron",
          "Magmadar",
          "Gehennas"
        ],
        "audio": "/src/audio-tours/raid-molten-core-flamewaker-vanguard-hounds.mp3",
        "narration": "Stepping across the molten threshold into the core’s smoking tunnels, mortal champions enter a domain patrolled by Ragnaros’s serpentine flamewakers. First among their outer lieutenants stands Lucifron, a sly sorcerer who binds intruders with crippling curses while his protectors close in through the ash. Deeper inside the kennel caverns prowls Magmadar, the colossal core hound and prized alpha beast of the Firelord’s pack, whose fiery breath scorches the obsidian floor and drives wavering warriors into blind terror. Nearby lurks Gehennas, a ruthless warlock who rains blistering flame across the stone bridges, ensuring that only raiders forged in fire and discipline reach the heart of the lava sea.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Lucifron",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Magmadar",
            "floor": 1
          },
          {
            "sentence": 3,
            "boss": "Gehennas",
            "floor": 1
          }
        ]
      },
      {
        "id": "elemental-lieutenants-garr-geddon",
        "eraLabel": "Chapter 3 · The Elemental Conclave",
        "title": "Garr, Baron Geddon & Shazzrah’s Betrayal",
        "placeName": "Molten Core",
        "placeId": "molten-core",
        "route": "#retail/molten-core",
        "floor": 1,
        "bossFocus": [
          "Garr",
          "Baron Geddon",
          "Shazzrah"
        ],
        "audio": "/src/audio-tours/raid-molten-core-elemental-lieutenants-garr-geddon.mp3",
        "narration": "Beyond the flamewaker patrols roam Ragnaros’s oldest elemental vassals, creatures bound by blood-oaths older than mortal history. Garr, a hulking obsidian giant ringed by eight faithful firesworn, helped betray Thunderaan, Prince of Air, millennia ago and guards half of the captive windlord’s bindings. Beside him drifts Baron Geddon, a swirling inferno of sheer malice who was once Ragnaros’s chief lieutenant until ambition cost him his master’s favor. Geddon’s living bombs turn careless allies into walking detonations. Between their territories stalks Shazzrah, an arcane-infused flamewaker who teleports across the lava channels to shatter spellcasters before they can murmur a ward.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Garr",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Baron Geddon",
            "floor": 1
          },
          {
            "sentence": 4,
            "boss": "Shazzrah",
            "floor": 1
          }
        ]
      },
      {
        "id": "sulfuron-keep-golemagg-vault",
        "eraLabel": "Chapter 4 · The Inner Sanctums",
        "title": "Sulfuron Harbinger & Golemagg the Incinerator",
        "placeName": "Molten Core",
        "placeId": "molten-core",
        "route": "#retail/molten-core",
        "floor": 1,
        "bossFocus": [
          "Sulfuron Harbinger",
          "Golemagg the Incinerator"
        ],
        "audio": "/src/audio-tours/raid-molten-core-sulfuron-keep-golemagg-vault.mp3",
        "narration": "As the cavern walls glow white-hot, the path leads past the ritual alcoves of Sulfuron Harbinger, a proud flamewaker priest attended by four fanatical guardians who chant healing prayers through the sulfur haze. Above the deepest magma river stands the brooding colossus known as Golemagg the Incinerator. Forged from living volcanic stone and eternally flanked by two snarling core ragers, Golemagg exists only to guard the final rune of the Firelord’s sanctum. Legends whisper that he despises every flamewaker who commands him, yet his ancient pact with Ragnaros leaves him no choice but to crush intruders into ash while magma surges around his molten ankles.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Sulfuron Harbinger",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Golemagg the Incinerator",
            "floor": 1
          }
        ]
      },
      {
        "id": "majordomo-executus-trials",
        "eraLabel": "Chapter 5 · The Runes Extinguished",
        "title": "Majordomo Executus & the Eight Seals",
        "placeName": "Molten Core",
        "placeId": "molten-core",
        "route": "#retail/molten-core",
        "floor": 1,
        "bossFocus": [
          "Majordomo Executus"
        ],
        "audio": "/src/audio-tours/raid-molten-core-majordomo-executus-trials.mp3",
        "narration": "Only when the Hydraxian Waterlords’ aqual quintessence douses the seven fiery runes across the core does the Firelord’s steward finally reveal himself. Majordomo Executus is the highest-ranking flamewaker in Azeroth, an arrogant herald who replaced Baron Geddon at Ragnaros’s right hand. Surrounded by four elite flamewaker healers and four fierce protectors, Executus tests mortal invaders with shimmering shields that reflect their own steel and spells back upon them. Yet when his retinue falls, pride collapses into frantic terror. Rather than die for his master, Executus yields and flees down the spiral bridge, vowing to rouse Ragnaros from his slumber.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Majordomo Executus",
            "floor": 1
          }
        ]
      },
      {
        "id": "ragnaros-too-soon",
        "eraLabel": "Chapter 6 · The Fiery Throne",
        "title": "Too Soon: The Awakening of Ragnaros",
        "placeName": "Molten Core",
        "placeId": "molten-core",
        "route": "#retail/molten-core",
        "floor": 1,
        "bossFocus": [
          "Ragnaros"
        ],
        "audio": "/src/audio-tours/raid-molten-core-ragnaros-too-soon.mp3",
        "narration": "At the edge of the churning lava vortex, Executus chants the summoning words and trembles as a towering pillar of flame erupts from the depths. Ragnaros rises wielding Sulfuras, his colossal runed hammer, roaring the immortal rebuke that echoes across Warcraft history: too soon have you awakened me, Executus! With a casual sweep of Sulfuras, the Firelord obliterates his own steward and turns his molten gaze upon the mortals daring to trespass in his cradle. Sons of Flame surge from the magma while the cavern trembles under volcanic wrath. When champions finally drive Ragnaros back into the Firelands, Azeroth breathes freely, though the mountain’s embers never truly cool.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Majordomo Executus",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Ragnaros",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-blackwing-lair",
    "category": "raid-chronicle",
    "raidId": "blackwing-lair",
    "expansion": "classic",
    "title": "Blackwing Lair: Laboratory of the Black Flight",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/raid-blackwing-lair.mp3",
    "regionLabel": "Eastern Kingdoms · Blackrock Spire",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Ascend to the crown of Blackrock Spire to witness Nefarian’s cruel draconic experiments, from Razorgore’s shattered hatchery and Vaelastrasz’s tragedy to Chromaggus and the throne of Lord Victor Nefarius.",
    "stops": [
      {
        "id": "blackrock-spire-shadow",
        "eraLabel": "Chapter 1 · Crown of the Volcano",
        "title": "Lord Victor Nefarius & the Mountain War",
        "placeName": "Searing Gorge",
        "placeId": "searing-gorge",
        "route": "#classic/eastern-kingdoms/searing-gorge",
        "audio": "/src/audio-tours/raid-blackwing-lair-blackrock-spire-shadow.mp3",
        "narration": "Blackwing Lair: Laboratory of the Black Flight, an audio tour by WoWCosmos. High above the ash-choked craters of Searing Gorge rises Blackrock Spire, where a brutal shadow war raged beneath the mountain’s peak. While Ragnaros’s Dark Iron dwarves held the fiery depths below, Deathwing’s eldest son Nefarian claimed the upper fortress through cunning and cruelty. Disguised among mortals as the aristocratic Lord Victor Nefarius, he rallied Rend Blackhand’s Dark Horde and bent enslaved goblins and dragonkin to an unthinkable obsession: forging a flawless chromatic dragonflight woven from the stolen blood of all five ancient flights. Behind a glowing orb in the upper spire waits his house of horrors."
      },
      {
        "id": "razorgore-shattered-hatchery",
        "eraLabel": "Chapter 2 · Dragonmaw Garrison",
        "title": "Razorgore the Untamed & the Stolen Clutch",
        "placeName": "Blackwing Lair",
        "placeId": "blackwing-lair",
        "route": "#retail/blackwing-lair",
        "floor": 1,
        "bossFocus": [
          "Razorgore the Untamed"
        ],
        "audio": "/src/audio-tours/raid-blackwing-lair-razorgore-shattered-hatchery.mp3",
        "narration": "Inside the Dragonmaw Garrison lies a vast stone hall lined with rows of pulsing black dragon eggs, the first fruit of Nefarian’s twisted breeding program. Guarding the clutch is Razorgore the Untamed, a monstrous dragonspawn driven half-mad by the mind-control orb built by Grethok the Controller. Seizing the orb themselves, champions turn Nefarian’s own cruelty against his brood, guiding Razorgore to smash every volatile egg while Blackwing legionnaires and orc mages pour through the alcoves. When the final shell cracks, the mind-shackle snaps and Razorgore lunges in blind fury, fighting to the death for a master who treated him as nothing more than a living tool.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Razorgore the Untamed",
            "floor": 1
          }
        ]
      },
      {
        "id": "vaelastrasz-corrupt-tragedy",
        "eraLabel": "Chapter 3 · Halls of Strife",
        "title": "Vaelastrasz the Corrupt: The Red Flight’s Sorrow",
        "placeName": "Blackwing Lair",
        "placeId": "blackwing-lair",
        "route": "#retail/blackwing-lair",
        "floor": 1,
        "bossFocus": [
          "Vaelastrasz the Corrupt"
        ],
        "audio": "/src/audio-tours/raid-blackwing-lair-vaelastrasz-corrupt-tragedy.mp3",
        "narration": "No chamber in Blackwing Lair carries deeper heartbreak than the broad hall where Vaelastrasz awaits. Once a noble red dragon who walked among mortals in disguise and fought bravely to thwart Nefarian’s schemes, Vaelastrasz was ambushed, dragged in chains to the spire, and poisoned with a vial of dark essence. When heroes approach, Nefarian gloats from the balcony as corruption floods the dragon’s veins. Even as madness claims his body, Vaelastrasz’s fractured spirit begs the raiders to strike him down before he slays them all, gifting them the Burning Adrenaline of his own life-fire so they might end his torment in mercy.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Vaelastrasz the Corrupt",
            "floor": 1
          }
        ]
      },
      {
        "id": "broodlord-drakes-gauntlet",
        "eraLabel": "Chapter 4 · The Suppression Halls",
        "title": "Broodlord Lashlayer & the Three Black Drakes",
        "placeName": "Blackwing Lair",
        "placeId": "blackwing-lair",
        "route": "#retail/blackwing-lair",
        "floor": 3,
        "bossFocus": [
          "Broodlord Lashlayer",
          "Firemaw",
          "Ebonroc",
          "Flamegor"
        ],
        "audio": "/src/audio-tours/raid-blackwing-lair-broodlord-drakes-gauntlet.mp3",
        "narration": "Beyond Vaelastrasz’s fallen form stretches the infamous Suppression Room, choked with whelplings and arcane snares designed to bleed intruders dry before they reach Broodlord Lashlayer. The ruthless captain of the black flight guards the stairwell to the Crimson Laboratories, where three colossal drakes stand watch over Nefarian’s alchemical vats. Firemaw scorches the stone pillars with searing buffet waves that punish anyone lingering in open sight. Ebonroc drinks the lifeblood of his shadowed victims to knit his own scales, while Flamegor erupts into howling frenzy unless nimble hunters soothe his rage. Together, the triad shields the dark genius brooding above.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Broodlord Lashlayer",
            "floor": 3
          },
          {
            "sentence": 2,
            "boss": "Firemaw",
            "floor": 3
          },
          {
            "sentence": 3,
            "boss": "Ebonroc",
            "floor": 3
          },
          {
            "sentence": 3,
            "match": "Flamegor",
            "boss": "Flamegor",
            "floor": 4
          }
        ]
      },
      {
        "id": "chromaggus-chromatic-monstrosity",
        "eraLabel": "Chapter 5 · Crimson Laboratories",
        "title": "Chromaggus, Nightmare of Five Flights",
        "placeName": "Blackwing Lair",
        "placeId": "blackwing-lair",
        "route": "#retail/blackwing-lair",
        "floor": 4,
        "bossFocus": [
          "Chromaggus"
        ],
        "audio": "/src/audio-tours/raid-blackwing-lair-chromaggus-chromatic-monstrosity.mp3",
        "narration": "At the summit of the Crimson Laboratories groans Chromaggus, the living proof of Nefarian’s darkest triumph and gravest sin. Stitched and transmuted from a core hound’s ferocity and the stolen essence of red, blue, green, bronze, and black dragons, the two-headed abomination shifts elemental resistances with every heartbeat. Its breaths freeze time in bronze stasis, corrode armor in caustic acid, sear flesh in frost and fire, and afflict mortals with five-colored broods that can twist a hero into a mindless drakonid. Slaying Chromaggus breaks the heart of Nefarian’s laboratory and clears the threshold to the black prince’s balcony.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Chromaggus",
            "floor": 4
          }
        ]
      },
      {
        "id": "nefarian-throne-reckoning",
        "eraLabel": "Chapter 6 · Nefarian’s Lair",
        "title": "The Fall of Blackwing",
        "placeName": "Blackwing Lair",
        "placeId": "blackwing-lair",
        "route": "#retail/blackwing-lair",
        "floor": 4,
        "bossFocus": [
          "Nefarian"
        ],
        "audio": "/src/audio-tours/raid-blackwing-lair-nefarian-throne-reckoning.mp3",
        "narration": "On the open parapet overlooking the burning peaks of Azeroth sits Lord Victor Nefarius upon a throne of iron and bone. With theatrical amusement, he unleashes waves of chromatic drakonids before shedding his human mask and swooping down in full obsidian terror as Nefarian, Lord of Blackrock. Cunning to the end, he twists each hero’s own class magic against their comrades: turning priests’ heals into deadly shadows, breaking hunters’ bows, and animating the bleached bones of his fallen minions into a skeletal tide. When Nefarian’s severed head is carried in triumph to Stormwind and Orgrimmar, Deathwing’s grand laboratory falls silent, though his father’s shadow still waits beneath the earth.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Nefarian",
            "floor": 4
          }
        ]
      }
    ]
  },
  {
    "id": "raid-temple-of-ahnqiraj",
    "category": "raid-chronicle",
    "raidId": "temple-of-ahnqiraj",
    "expansion": "classic",
    "title": "Temple of Ahn’Qiraj: The Sleeping God of Madness",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-temple-of-ahnqiraj.mp3",
    "regionLabel": "Kalimdor · Silithus",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Cross the Scarab Wall into the ancient Qiraji empire beneath Silithus, confronting Prophet Skeram, the silithid hives, the Twin Emperors, and the waking eye of the Old God C’Thun.",
    "stops": [
      {
        "id": "silithus-scarab-gong",
        "eraLabel": "Chapter 1 · The Gates of Sand",
        "title": "The War of the Shifting Sands & the Scarab Gong",
        "placeName": "Silithus",
        "placeId": "silithus",
        "route": "#classic/kalimdor/silithus",
        "audio": "/src/audio-tours/raid-temple-of-ahnqiraj-silithus-scarab-gong.mp3",
        "narration": "Temple of Ahn’Qiraj: The Sleeping God of Madness, an audio tour by WoWCosmos. A thousand years ago, the night elves and the bronze dragonflight fought a bitter war across the blistering dunes of Silithus to contain the insectoid Qiraji swarming from their cyclopean fortress. At terrible cost, including the death of Fandral Staghelm’s son Valstann, the defenders sealed the Scarab Wall and shattered the Scepter of the Shifting Sands. Yet deep beneath the desert, an ancient Old God whispered through the stone. When Alliance and Horde forged the Might of Kalimdor and struck the Scarab Gong, the gates ground open to reveal a nightmare older than the Titans’ prisons."
      },
      {
        "id": "skeram-outer-courtyard",
        "eraLabel": "Chapter 2 · The Temple Gates",
        "title": "The Prophet Skeram & the Silithid Royalty",
        "placeName": "Temple of Ahn’Qiraj",
        "placeId": "temple-of-ahnqiraj",
        "route": "#retail/temple-of-ahnqiraj",
        "floor": 2,
        "bossFocus": [
          "The Prophet Skeram",
          "Silithid Royalty"
        ],
        "audio": "/src/audio-tours/raid-temple-of-ahnqiraj-skeram-outer-courtyard.mp3",
        "narration": "Beneath towering obelisks carved with unblinking eyes awaits the Prophet Skeram, high priest of the Qiraji faith and author of the forbidden scrolls that preached C’Thun’s return. Shifting seamlessly into mirror illusions while twisting mortal minds against their own friends, Skeram guards the terraced sanctuary with fanatical devotion. Below his steps wind the sandstone tunnels of the Hive Undergrounds, where the Silithid Royalty holds court. Lord Kri, Princess Yauj, and Vem fight as a venomous trio whose dying essence empowers whichever royal survives longest, forcing intruders to choose which nightmare they dare face at full strength.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "The Prophet Skeram",
            "floor": 2
          },
          {
            "sentence": 2,
            "boss": "Silithid Royalty",
            "floor": 1
          }
        ]
      },
      {
        "id": "sartura-fankriss-hive-depths",
        "eraLabel": "Chapter 3 · The Hive Undergrounds",
        "title": "Battleguard Sartura, Fankriss & Viscidus",
        "placeName": "Temple of Ahn’Qiraj",
        "placeId": "temple-of-ahnqiraj",
        "route": "#retail/temple-of-ahnqiraj",
        "floor": 1,
        "bossFocus": [
          "Battleguard Sartura",
          "Fankriss the Unyielding",
          "Viscidus"
        ],
        "audio": "/src/audio-tours/raid-temple-of-ahnqiraj-sartura-fankriss-hive-depths.mp3",
        "narration": "Deeper inside the living honeycomb, obsidian masonry gives way to chitin walls pulsing with alien warmth. Here storms Battleguard Sartura, commander of the Qiraji royal guard, spinning through mortal ranks in blinding whirlwinds of steel that shred careless formations. Beyond her bloodied corridor crawls Fankriss the Unyielding, a colossal sand reaver whose brood tunnels vomit ravenous hatchlings whenever challengers falter. Hidden in a side alcove glistens Viscidus, a primordial globule of living poison that mocks conventional steel until freezing magic crystallizes its translucent hide, allowing swift blows to shatter the ooze into helpless shards.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Battleguard Sartura",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Fankriss the Unyielding",
            "floor": 1
          },
          {
            "sentence": 3,
            "boss": "Viscidus",
            "floor": 1
          }
        ]
      },
      {
        "id": "huhuran-ouro-buried-terrors",
        "eraLabel": "Chapter 4 · The Queen’s Brood",
        "title": "Princess Huhuran & Ouro the Sandworm",
        "placeName": "Temple of Ahn’Qiraj",
        "placeId": "temple-of-ahnqiraj",
        "route": "#retail/temple-of-ahnqiraj",
        "floor": 1,
        "bossFocus": [
          "Princess Huhuran",
          "Ouro"
        ],
        "audio": "/src/audio-tours/raid-temple-of-ahnqiraj-huhuran-ouro-buried-terrors.mp3",
        "narration": "High above a cavernous brood pit hovers Princess Huhuran, a gilded silithid wasp revered as the mother of Ahn’Qiraj’s swarm. Her stingers drip with choking nature venom so lethal that expeditions once gathered ancient druidic wards just to endure her final frantic storm of poison bolts. In an adjacent amphitheater of shifting dunes slumbers Ouro, a titanic sandworm shaped in the Old God’s own twisted image. Bursting from beneath the desert floor in howling sand blasts before submerging into the dark, Ouro tests every ounce of patience and footing before champions breach the royal sanctum.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Princess Huhuran",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Ouro",
            "floor": 1
          }
        ]
      },
      {
        "id": "twin-emperors-veklor-veknilash",
        "eraLabel": "Chapter 5 · Throne of the Qiraji",
        "title": "Emperors Vek’lor & Vek’nilash",
        "placeName": "Temple of Ahn’Qiraj",
        "placeId": "temple-of-ahnqiraj",
        "route": "#retail/temple-of-ahnqiraj",
        "floor": 1,
        "bossFocus": [
          "The Twin Emperors"
        ],
        "audio": "/src/audio-tours/raid-temple-of-ahnqiraj-twin-emperors-veklor-veknilash.mp3",
        "narration": "At the heart of the temple’s grand vaulted hall stand the immortal rulers of the Qiraji civilization: Emperors Vek’lor and Vek’nilash. Shaped by C’Thun millennia ago from the ancient aqir race, the twin monarchs share a single soul and a single lifeblood, yet command opposite halves of cosmic power. Vek’nilash shrugs off all sorcery while cleaving foes with brutal blades; Vek’lor laughs at mortal steel while loosing arcane storms and shadow bolts. Whenever they draw near, their shared essence mends every wound, forcing heroes to split the emperors across the marble chamber as they blink between thrones in synchronized precision.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "The Twin Emperors",
            "floor": 1
          }
        ]
      },
      {
        "id": "cthun-vault-of-madness",
        "eraLabel": "Chapter 6 · Vault of C’Thun",
        "title": "The Eye of C’Thun & the Whispering Heart",
        "placeName": "Temple of Ahn’Qiraj",
        "placeId": "temple-of-ahnqiraj",
        "route": "#retail/temple-of-ahnqiraj",
        "floor": 3,
        "bossFocus": [
          "C’Thun"
        ],
        "audio": "/src/audio-tours/raid-temple-of-ahnqiraj-cthun-vault-of-madness.mp3",
        "narration": "Down a spiral passage lined with grotesque flesh-crafted watchers lies the Vault of C’Thun. There waits an entity believed slain by the Titans at the dawn of Azeroth, yet never truly dead. A colossal golden eye swivels in the gloom, sweeping a searing crimson beam across the chamber while whispering into mortal skulls that their friends will betray them and their hearts will explode. When the eye bursts open, C’Thun’s true horrific carapace erupts from the floor, swallowing champions whole into its acidic stomach to strike at the pulsing tentacles within. Silencing C’Thun saves Kalimdor, yet proves an unsettling truth: the Old Gods still dream beneath the world.",
        "expansion": "midnight",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "C'Thun",
            "floor": 3
          }
        ]
      }
    ]
  },
  {
    "id": "raid-blackrock-depths",
    "category": "raid-chronicle",
    "raidId": "blackrock-depths-raid",
    "expansion": "classic",
    "title": "Blackrock Depths: Forge of the Dark Iron",
    "voiceKey": "arkadius",
    "theme": "/src/audio-tours/themes/bronzebeard-legacy.mp3",
    "regionLabel": "Eastern Kingdoms · Blackrock Mountain",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "March through the volcanic streets of Shadowforge City beneath Blackrock Mountain, confronting Dark Iron elementalists, spectral architects, and Emperor Dagran Thaurissan in his molten throne room.",
    "stops": [
      {
        "id": "searing-gorge-shadowforge-gates",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "Chains of the Dark Iron Kingdom",
        "placeName": "Searing Gorge",
        "placeId": "searing-gorge",
        "route": "#classic/eastern-kingdoms/searing-gorge",
        "audio": "/src/audio-tours/raid-blackrock-depths-searing-gorge-shadowforge-gates.mp3",
        "narration": "Blackrock Depths: Forge of the Dark Iron, an audio tour by WoWCosmos. Beneath the scorched craters of Searing Gorge lies Shadowforge City, the vast subterranean capital carved by the Dark Iron dwarves after their bitter exile in the War of the Three Hammers. When Sorcerer-Thane Thaurissan accidentally summoned Ragnaros the Firelord, the eruption shattered the Redridge peaks and bound the Dark Iron clan into volcanic servitude. Centuries later, Emperor Dagran Thaurissan ruled these smoking halls beside abducted Princess Moira Bronzebeard, forging war golems and elemental weapons to reclaim Khaz Modan. Descending past the Detention Block means stepping straight into the beating furnace of a proud, desperate empire."
      },
      {
        "id": "detention-block-roccor-baelgar",
        "eraLabel": "Chapter 2 · The Outer Halls",
        "title": "Lord Roccor & Bael’Gar of the Highway",
        "placeName": "Blackrock Depths",
        "placeId": "blackrock-depths-raid",
        "route": "#retail/blackrock-depths-raid",
        "expansion": "midnight",
        "floor": 1,
        "bossFocus": [
          "Lord Roccor",
          "Bael'Gar"
        ],
        "audio": "/src/audio-tours/raid-blackrock-depths-detention-block-roccor-baelgar.mp3",
        "narration": "Beyond the iron portcullises of the Detention Block, the Dark Iron guard relies on living mountain stone to break intruders before they ever glimpse Shadowforge proper. Stalking the outer ring road is Lord Roccor, a hulking obsidian elemental bound in enchanted shackles whose rumbling footfalls shake the prison vaults and shatter shields with seismic tremors. Further down the Dark Iron Highway looms Bael’Gar, a towering molten mountain giant woken from the volcanic depths to incinerate any siege force that breaches the western bridge. Together these living monoliths prove that Blackrock Depths is defended not merely by dwarven steel, but by the wrath of the volcano itself.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Lord Roccor",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Bael'Gar",
            "floor": 1
          }
        ]
      },
      {
        "id": "black-anvil-incendius-argelmach",
        "eraLabel": "Chapter 3 · The Crucibles",
        "title": "Lord Incendius & Golem Lord Argelmach",
        "placeName": "Blackrock Depths",
        "placeId": "blackrock-depths-raid",
        "route": "#retail/blackrock-depths-raid",
        "expansion": "midnight",
        "floor": 1,
        "bossFocus": [
          "Lord Incendius",
          "Golem Lord Argelmach"
        ],
        "audio": "/src/audio-tours/raid-blackrock-depths-black-anvil-incendius-argelmach.mp3",
        "narration": "Pressing deeper into the city’s industrial core brings heroes to the fiery heart of Dark Iron craftsmanship. Suspended above a glowing pit of magma stands the Black Anvil, guarded by Lord Incendius, a furious fire elemental bound by ancient runes to keep the empire’s hottest forge eternally stoked. Beyond the anvil lies the Mold Foundry, workshop of Golem Lord Argelmach, a brilliant yet ruthless artificer who fused dwarven metallurgy with arcane matrices. Surrounded by tireless iron constructs and crackling defense automatons, Argelmach churned out an endless mechanical army meant to march across Ironforge’s snowy gates without spilling a single drop of Dark Iron blood.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Lord Incendius",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Golem Lord Argelmach",
            "floor": 2
          }
        ]
      },
      {
        "id": "summoners-tomb-the-seven",
        "eraLabel": "Chapter 4 · The Spectral Vault",
        "title": "Ghosts of the Seven Thanes",
        "placeName": "Blackrock Depths",
        "placeId": "blackrock-depths-raid",
        "route": "#retail/blackrock-depths-raid",
        "expansion": "midnight",
        "floor": 1,
        "bossFocus": [
          "The Seven"
        ],
        "audio": "/src/audio-tours/raid-blackrock-depths-summoners-tomb-the-seven.mp3",
        "narration": "Past the smoke-stained taverns of the Grim Guzzler waits a far quieter chamber where the city’s oldest sin still lingers. Inside the Summoner’s Tomb stand The Seven, the restless spirits of the Dark Iron thanes who helped Sorcerer-Thane Thaurissan perform the forbidden summoning of Ragnaros. Condemned to guard their dark legacy in undeath, Doom’rel, Anger’rel, Gloom’rel, and their spectral kin challenge intruders one by one with blades, shadow bolts, and bitter remorse. Defeating their ghostly gauntlet breaks the seal guarding the upper Lyceum, granting passage into the royal quarter where the living heirs of Thaurissan hold court.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "The Seven",
            "floor": 2
          }
        ]
      },
      {
        "id": "lyceum-angerforge-flamelash",
        "eraLabel": "Chapter 5 · The Imperial Approaches",
        "title": "General Angerforge & Ambassador Flamelash",
        "placeName": "Blackrock Depths",
        "placeId": "blackrock-depths-raid",
        "route": "#retail/blackrock-depths-raid",
        "expansion": "midnight",
        "floor": 1,
        "bossFocus": [
          "General Angerforge",
          "Ambassador Flamelash"
        ],
        "audio": "/src/audio-tours/raid-blackrock-depths-lyceum-angerforge-flamelash.mp3",
        "narration": "Every corridor leading toward the Imperial Seat bristles with disciplined soldiers and elemental envoys. Commanding the garrison from the West Garrison and Lyceum approaches is General Angerforge, the iron-willed strategist who drilled the Anvilrage legions into a relentless fighting machine, calling waves of artillery and armored dragoons to hold the chokepoints. Just beyond the flame-lit braziers waits Ambassador Flamelash, Ragnaros’s serpentine flamewaker liaison to the Dark Iron court. Flamelash’s mere presence reminds every dwarf in Shadowforge who truly holds the leash, turning the emperor’s gilded anteroom into a blazing altar of elemental obedience.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "General Angerforge",
            "floor": 2
          },
          {
            "sentence": 2,
            "boss": "Ambassador Flamelash",
            "floor": 2
          }
        ]
      },
      {
        "id": "imperial-seat-thaurissan",
        "eraLabel": "Chapter 6 · The Imperial Seat",
        "title": "Emperor Dagran Thaurissan & Moira’s Choice",
        "placeName": "Blackrock Depths",
        "placeId": "blackrock-depths-raid",
        "route": "#retail/blackrock-depths-raid",
        "expansion": "midnight",
        "floor": 1,
        "bossFocus": [
          "Emperor Dagran Thaurissan"
        ],
        "audio": "/src/audio-tours/raid-blackrock-depths-imperial-seat-thaurissan.mp3",
        "narration": "At the summit of Shadowforge’s great staircase rises the Imperial Seat, bathed in the amber glow of colossal braziers. Here sits Emperor Dagran Thaurissan, sovereign of the Dark Iron clan, wielding the mighty Hammer of the Black Forge alongside elemental avatars called straight from the Firelord’s realm. Beside him fights Moira Bronzebeard, once thought a captive of Ironforge, yet now Dagran’s willing queen and bearer of the heir who would one day unite all three dwarven clans. When Thaurissan falls in battle, Moira’s grief echoes through the stone hall, planting the seeds of the Council of Three Hammers and transforming dwarven history forever.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Emperor Dagran Thaurissan",
            "floor": 2
          }
        ]
      }
    ]
  },
  {
    "id": "raid-zulgurub",
    "category": "raid-chronicle",
    "raidId": "zulgurub-classic",
    "expansion": "classic",
    "title": "Zul’Gurub: Altar of the Soulflayer",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/great-sea-empires.mp3",
    "regionLabel": "Eastern Kingdoms · Stranglethorn Vale",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Hack through the overgrown ziggurats of Stranglethorn Vale into the ancient Gurubashi capital, breaking the five loa-bound high priests before confronting Hakkar the Soulflayer atop his bloodstained altar.",
    "stops": [
      {
        "id": "stranglethorn-gurubashi-ruins",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Fallen Empire of the Gurubashi",
        "placeName": "Stranglethorn Vale",
        "placeId": "stranglethorn-vale",
        "route": "#classic/eastern-kingdoms/stranglethorn-vale",
        "audio": "/src/audio-tours/raid-zulgurub-stranglethorn-gurubashi-ruins.mp3",
        "narration": "Zul’Gurub: Altar of the Soulflayer, an audio tour by WoWCosmos. Hidden beneath the emerald canopy of Stranglethorn Vale stand the moss-choked stone pyramids of Zul’Gurub, once the proud capital of the mighty Gurubashi troll empire. Centuries ago, civil war and famine drove desperate tribes to summon Hakkar the Soulflayer, a ravenous winged blood god who demanded endless mortal sacrifice. Though the Zandalari helped shatter Hakkar’s first avatar, his fanatical Atal’ai priests crept back into the jungle to call him forth anew. Alarmed by the darkening skies, the Zandalari sent champions from Yojamba Isle to topple the corrupted priesthood before the Soulflayer could bleed Azeroth dry."
      },
      {
        "id": "southern-shrines-jeklik-venoxis",
        "eraLabel": "Chapter 2 · The Southern Shrines",
        "title": "High Priestess Jeklik & High Priest Venoxis",
        "placeName": "Zul’Gurub",
        "placeId": "zulgurub-classic",
        "route": "#retail/era/burning-crusade/zulgurub-classic",
        "floor": 1,
        "bossFocus": [
          "High Priestess Jeklik",
          "High Priest Venoxis"
        ],
        "audio": "/src/audio-tours/raid-zulgurub-southern-shrines-jeklik-venoxis.mp3",
        "narration": "Crossing Zul’Gurub’s crumbling aqueducts, raiders learn that five great loa champions sent to halt Hakkar were instead enslaved to channel their spirits into his altar. Swooping over the southern terraced shrine screeches High Priestess Jeklik, avatar of Hir’eek the Bat, whose sonic shrieks and fire-bombing broods scatter careless bands across the jungle flagstones. Deeper along the central stone causeway coils High Priest Venoxis, servant of Hethiss the Snake, who sheds his mortal shape into a towering viper dripping corrosive venom. Silencing both shrines snaps the first links of Hakkar’s siphon, weakening the crimson power pulsing from the city’s heart.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "High Priestess Jeklik",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "High Priest Venoxis",
            "floor": 1
          }
        ],
        "expansion": "burning-crusade"
      },
      {
        "id": "temple-terraces-marli-mandokir",
        "eraLabel": "Chapter 3 · The Jungle Terraces",
        "title": "High Priestess Mar’li & Bloodlord Mandokir",
        "placeName": "Zul’Gurub",
        "placeId": "zulgurub-classic",
        "route": "#retail/era/burning-crusade/zulgurub-classic",
        "floor": 1,
        "bossFocus": [
          "High Priestess Mar’li",
          "Bloodlord Mandokir"
        ],
        "audio": "/src/audio-tours/raid-zulgurub-temple-terraces-marli-mandokir.mp3",
        "narration": "Climbing the vine-draped eastern stairways leads into territories where ancient Gurubashi brutality reigns unchecked. Perched atop her web-shrouded terrace waits High Priestess Mar’li, vessel of Shadra the Spider, who drains intruders’ lifeblood while hatching venomous broods from the shadows. Across the blood-stained courtyard prowls Bloodlord Mandokir, a savage Gurubashi warlord riding his prized swift raptor Ohgan. Mandokir delights in singling out brave champions with his infamous watching gaze, growing stronger with every fallen challenger until his blades cleave armor like parchment. Breaking his fierce pride clears the eastern flank of the temple city.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "High Priestess Mar’li",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Bloodlord Mandokir",
            "floor": 1
          }
        ],
        "expansion": "burning-crusade"
      },
      {
        "id": "northern-groves-thekal-arlokk",
        "eraLabel": "Chapter 4 · The Primal Shrines",
        "title": "High Priest Thekal & High Priestess Arlokk",
        "placeName": "Zul’Gurub",
        "placeId": "zulgurub-classic",
        "route": "#retail/era/burning-crusade/zulgurub-classic",
        "floor": 1,
        "bossFocus": [
          "High Priest Thekal",
          "High Priestess Arlokk"
        ],
        "audio": "/src/audio-tours/raid-zulgurub-northern-groves-thekal-arlokk.mp3",
        "narration": "Toward the misty northern ruins stand the final two shrines of the captive Gurubashi priesthood. In a sun-dappled courtyard guarded by ferocious zealots waits High Priest Thekal, champion of Shirvallah the Tiger, who rises even from seeming death to transform into a towering feline avatar of blinding speed and fury. Northward still, beneath a hanging bronze gong inside a shadowed temple, stalks High Priestess Arlokk, devotee of Bethekk the Panther. Slipping effortlessly into stealth while unleashing prowling packs from hidden cages, Arlokk tests every healer’s vigilance. With her defeat, all five loa aspects are freed from the Soulflayer’s grasp.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "High Priest Thekal",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "High Priestess Arlokk",
            "floor": 1
          }
        ],
        "expansion": "burning-crusade"
      },
      {
        "id": "shadow-pit-jindo-hexxer",
        "eraLabel": "Chapter 5 · The Hexxer’s Pit",
        "title": "Jin’do the Hexxer & the Shadow Totems",
        "placeName": "Zul’Gurub",
        "placeId": "zulgurub-classic",
        "route": "#retail/era/burning-crusade/zulgurub-classic",
        "floor": 1,
        "bossFocus": [
          "Jin’do the Hexxer"
        ],
        "audio": "/src/audio-tours/raid-zulgurub-shadow-pit-jindo-hexxer.mp3",
        "narration": "West of the grand central pyramid lies a sunken sacrificial basin crackling with dark voodoo magic. Here presides Jin’do the Hexxer, the cunning Atal’ai mastermind who orchestrated the ritual binding of the five high priests and prepared the vessel for Hakkar’s return. Surrounded by cursed brainwash totems and swarming skeletons from the spirit realm, Jin’do bends the minds of heroes while mocking their mortal defiance. Only champions cursed with his own delusion can even perceive the haunting shades stalking their allies. Overthrowing the master witch doctor severs the dark rituals sustaining the city and exposes the towering steps of the central altar.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Jin’do the Hexxer",
            "floor": 1
          }
        ],
        "expansion": "burning-crusade"
      },
      {
        "id": "blood-altar-hakkar-soulflayer",
        "eraLabel": "Chapter 6 · Altar of the Blood God",
        "title": "Hakkar the Soulflayer’s Corrupted Blood",
        "placeName": "Zul’Gurub",
        "placeId": "zulgurub-classic",
        "route": "#retail/era/burning-crusade/zulgurub-classic",
        "floor": 1,
        "bossFocus": [
          "Hakkar the Soulflayer"
        ],
        "audio": "/src/audio-tours/raid-zulgurub-blood-altar-hakkar-soulflayer.mp3",
        "narration": "Atop the steepest ziggurat in Zul’Gurub hovers the crimson-winged terror that shattered an empire. Hakkar the Soulflayer coils above the Altar of the Blood God, his serpentine frame humming with stolen vitality and his infamous Corrupted Blood plague that once famously spilled beyond the jungle into Azeroth’s great capitals. To survive his ravenous Blood Siphon, heroes must turn the poison of his own Sons of Hakkar against him, forcing the god to drink tainted venom until his strength fails. When Hakkar crashes lifeless onto the moss-covered stones, his heart is claimed by the Zandalari, ending the Soulflayer’s dark reign over Stranglethorn Vale.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Hakkar the Soulflayer",
            "floor": 1
          }
        ],
        "expansion": "burning-crusade"
      }
    ]
  },
  {
    "id": "raid-ruins-of-ahnqiraj",
    "category": "raid-chronicle",
    "raidId": "ruins-of-ahnqiraj",
    "expansion": "classic",
    "title": "Ruins of Ahn’Qiraj: The Shifting Sands",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/raid-temple-of-ahnqiraj.mp3",
    "regionLabel": "Kalimdor · Silithus",
    "durationLabel": "~5 min · 6 chapters",
    "summary": "March beyond the reopened Scarab Wall in Silithus alongside General Andorov’s expedition, battling the Qiraji vanguard from Kurinnaxx and General Rajaxx to Ossirian the Unscarred.",
    "stops": [
      {
        "id": "silithus-scarab-wall-breach",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "Beyond the Scarab Gong",
        "placeName": "Silithus",
        "placeId": "silithus",
        "route": "#classic/kalimdor/silithus",
        "audio": "/src/audio-tours/raid-ruins-of-ahnqiraj-silithus-scarab-wall-breach.mp3",
        "narration": "Ruins of Ahn’Qiraj: The Shifting Sands, an audio tour by WoWCosmos. A thousand years after the War of the Shifting Sands sealed the insectoid qiraji behind the Scarab Wall, the great gong rang once more across the scorching dunes of Silithus. As the combined Might of Kalimdor surged through the shattered gate, the outer city revealed itself as a sun-bleached labyrinth of broken sandstone obelisks and buzzing hives. While the deepest legions prepared to assault C’Thun’s inner temple, an elite vanguard struck straight into the Ruins of Ahn’Qiraj to smash General Rajaxx’s armies before they could pour across southern Kalimdor."
      },
      {
        "id": "outer-sands-kurinnaxx",
        "eraLabel": "Chapter 2 · The Outer Dunes",
        "title": "Kurinnaxx & the Sand Traps",
        "placeName": "Ruins of Ahn’Qiraj",
        "placeId": "ruins-of-ahnqiraj",
        "route": "#retail/ruins-of-ahnqiraj",
        "expansion": "midnight",
        "floor": 1,
        "bossFocus": [
          "Kurinnaxx"
        ],
        "audio": "/src/audio-tours/raid-ruins-of-ahnqiraj-outer-sands-kurinnaxx.mp3",
        "narration": "Scarcely past the broken entrance arches, the desert floor itself erupts beneath the boots of invading champions. Towering above the outer plaza stands Kurinnaxx, a massive silithid sand reaver guarding the road toward the command courtyard. With every crushing claw swipe, Kurinnaxx inflicts grievous mortal wounds while raising swirling pockets of quicksand that erupt in blinding dust storms across the ruins. Bringing the giant insect crashing into the dunes clears the path to Lieutenant General Andorov and his Kaldorei scouts, who rally at the gates to prepare the counterattack against the Qiraji garrison.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Kurinnaxx",
            "floor": 1
          }
        ]
      },
      {
        "id": "command-plaza-general-rajaxx",
        "eraLabel": "Chapter 3 · The Garrison Plaza",
        "title": "General Rajaxx & the Seven Waves",
        "placeName": "Ruins of Ahn’Qiraj",
        "placeId": "ruins-of-ahnqiraj",
        "route": "#retail/ruins-of-ahnqiraj",
        "expansion": "midnight",
        "floor": 1,
        "bossFocus": [
          "General Rajaxx"
        ],
        "audio": "/src/audio-tours/raid-ruins-of-ahnqiraj-command-plaza-general-rajaxx.mp3",
        "narration": "At the heart of the sunken courtyard waits the ruthless commander who slew Fandral Staghelm’s son during the War of the Shifting Sands. General Rajaxx does not rush recklessly into melee; instead he dispatches seven relentless regiments of qiraji captains, swarmguards, and warriors against Andorov’s brave defenders while mocking mortal resolve from the rear. Only when his lieutenants lie broken across the sandstone does Rajaxx stride forward himself, unleashing deafening thundercrashes that halve every fighter’s health in a single blow. Toppling the hated warlord avenges a millennium of Kaldorei grief and breaks the city’s military spine.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "General Rajaxx",
            "floor": 1
          }
        ]
      },
      {
        "id": "obsidian-vault-moam",
        "eraLabel": "Chapter 4 · The Vault of Obsidian",
        "title": "Moam, the Mana-Hungry Destroyer",
        "placeName": "Ruins of Ahn’Qiraj",
        "placeId": "ruins-of-ahnqiraj",
        "route": "#retail/ruins-of-ahnqiraj",
        "expansion": "midnight",
        "floor": 1,
        "bossFocus": [
          "Moam"
        ],
        "audio": "/src/audio-tours/raid-ruins-of-ahnqiraj-obsidian-vault-moam.mp3",
        "narration": "West of the central avenue rises a silent, sun-baked chamber lined with carved black monoliths pulsing with stolen arcane power. Hovering at its center waits Moam, a winged obsidian destroyer fashioned by the qiraji to hunt down rival spellcasters and feast upon their magical reserves. As battle unfolds, Moam siphons mana relentlessly from priests and mages, turning temporarily into impervious stone while summoning three volatile mana fiends to replenish his strength. Should his energy ever reach its peak, his arcane eruption obliterates the room. Shattering Moam before he can detonate silences the ruins’ deadliest construct.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Moam",
            "floor": 1
          }
        ]
      },
      {
        "id": "hatchery-hive-buru-ayamiss",
        "eraLabel": "Chapter 5 · The Southern Hives",
        "title": "Buru the Gorger & Ayamiss the Hunter",
        "placeName": "Ruins of Ahn’Qiraj",
        "placeId": "ruins-of-ahnqiraj",
        "route": "#retail/ruins-of-ahnqiraj",
        "expansion": "midnight",
        "floor": 1,
        "bossFocus": [
          "Buru the Gorger",
          "Ayamiss the Hunter"
        ],
        "audio": "/src/audio-tours/raid-ruins-of-ahnqiraj-hatchery-hive-buru-ayamiss.mp3",
        "narration": "Deeper within the cracked southern quarters, the silithid brood multiplies beneath rotting stone domes. Slithering around clusters of pulsing eggs hunts Buru the Gorger, a colossal armored grub whose thick carapace shrugs off ordinary blades until clever raiders kite him straight over detonating hatchery eggs to crack his shell wide open. Beyond the brood pits hovers Ayamiss the Hunter, a towering venomous wasp patrolling a stepped sacrificial altar where bound champions are dragged skyward for grub larvae to devour. Slaying both winged and burrowing horrors clears the broad boulevard leading toward the city’s immortal guardian.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Buru the Gorger",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Ayamiss the Hunter",
            "floor": 1
          }
        ]
      },
      {
        "id": "terrace-of-ossirian",
        "eraLabel": "Chapter 6 · The Shattered Terrace",
        "title": "Ossirian the Unscarred & the Crystal Wards",
        "placeName": "Ruins of Ahn’Qiraj",
        "placeId": "ruins-of-ahnqiraj",
        "route": "#retail/ruins-of-ahnqiraj",
        "expansion": "midnight",
        "floor": 1,
        "bossFocus": [
          "Ossirian the Unscarred"
        ],
        "audio": "/src/audio-tours/raid-ruins-of-ahnqiraj-terrace-of-ossirian.mp3",
        "narration": "At the western edge of the fallen city stands a vast sandy plaza swept by howling desert cyclones. Striding amid the ruins looms Ossirian the Unscarred, the mighty Anubisath hero who struck down the bronze dragon Grakkarond a thousand years ago and was bound directly to ancient crystalline artifacts to make him nearly invincible. Surging with supreme strength that obliterates any tank caught unprepared, Ossirian can only be weakened by luring him across shimmering Ossirian Crystals that briefly strip his armor and expose him to elemental fury. When the towering sentinel finally collapses, the Ruins of Ahn’Qiraj belong to Azeroth once more.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Ossirian the Unscarred",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-karazhan",
    "category": "raid-chronicle",
    "raidId": "karazhan",
    "expansion": "burning-crusade",
    "title": "Karazhan: The Haunted Ivory Tower",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/raid-karazhan.mp3",
    "regionLabel": "Eastern Kingdoms · Deadwind Pass",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Step inside Medivh’s ley-line spire in Deadwind Pass, tracing the tragic ghosts of the Banquet Hall, the Opera stage, Shade of Aran, Netherspace, and Prince Malchezaar’s twisted reality.",
    "stops": [
      {
        "id": "deadwind-pass-leyline-spire",
        "eraLabel": "Chapter 1 · The Withered Valley",
        "title": "Deadwind Pass & the Shadow of Medivh",
        "placeName": "Deadwind Pass",
        "placeId": "deadwind-pass",
        "route": "#retail/eastern-kingdoms/deadwind-pass",
        "audio": "/src/audio-tours/raid-karazhan-deadwind-pass-leyline-spire.mp3",
        "narration": "Karazhan: The Haunted Ivory Tower, an audio tour by WoWCosmos. Where jagged cliffs choke the sky of Deadwind Pass stands Karazhan, the slender obsidian-and-ivory citadel built atop a nexus of Azeroth’s mightiest ley lines. Once it was the eccentric refuge of Medivh, the Last Guardian of Tirisfal, where diplomats danced beside floating quills and star-charts whispered secrets of the cosmos. Yet Sargeras’s dark spirit dwelled within Medivh from birth, twisting the tower into the conduit that opened the Dark Portal. When Khadgar and Anduin Lothar slew the corrupted Guardian, a dying curse shattered the valley outside and froze Karazhan’s halls in a haunting dream of echoes."
      },
      {
        "id": "attumen-moroes-banquet-ghosts",
        "eraLabel": "Chapter 2 · Stables & Banquet Hall",
        "title": "Attumen the Huntsman, Moroes & Maiden of Virtue",
        "placeName": "Karazhan",
        "placeId": "karazhan",
        "route": "#retail/karazhan",
        "floor": 1,
        "bossFocus": [
          "Attumen the Huntsman",
          "Moroes",
          "Maiden of Virtue"
        ],
        "audio": "/src/audio-tours/raid-karazhan-attumen-moroes-banquet-ghosts.mp3",
        "narration": "Through the creaking gates lie the Livery Stables, where the ghostly steed Midnight stamps impatiently until her spectral rider Attumen the Huntsman emerges from the gloom to defend his master’s stables in eternal duty. Up the sweeping staircase stretches the candlelit Banquet Hall, frozen mid-feast. Here presides Moroes, Medivh’s loyal steward, doomed to host an endless ghostly dinner alongside undead nobles whose muffled laughter drifts over rotting silver. Beyond the velvet-draped guest chambers stands the Maiden of Virtue, a solemn Titan-forged sentinel so appalled by the decadence of Medivh’s old revels that she judges every living intruder with blinding holy wrath.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Attumen the Huntsman",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Moroes",
            "floor": 3
          },
          {
            "sentence": 3,
            "boss": "Maiden of Virtue",
            "floor": 4
          }
        ]
      },
      {
        "id": "opera-hall-curators-menagerie",
        "eraLabel": "Chapter 3 · Stage & Menagerie",
        "title": "The Opera Hall & the Lonely Curator",
        "placeName": "Karazhan",
        "placeId": "karazhan",
        "route": "#retail/karazhan",
        "floor": 4,
        "bossFocus": [
          "Opera Hall",
          "The Curator"
        ],
        "audio": "/src/audio-tours/raid-karazhan-opera-hall-curators-menagerie.mp3",
        "narration": "High above the banquet floors opens Karazhan’s gilded Opera Hall, where the phantom stagehand Barnes invites travelers to step onto the velvet boards as unwitting actors. On any given night, the curtains part upon a wicked parody of Azeroth’s beloved fables: a snarling Big Bad Wolf, a tragic duel between Romulo and Julianne, or a storm-swept troupe following a golden road toward the Crone. Beyond the theater climbs the broken spiral into the Menagerie, guarded by the Curator. Built to protect Medivh’s priceless artifacts from thieves, the arcane golem still dutifully polices the empty gallery, unleashing crackling astral flares while mourning a master who will never return.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Opera Hall",
            "floor": 4
          },
          {
            "sentence": 2,
            "boss": "The Curator",
            "floor": 9
          }
        ]
      },
      {
        "id": "shade-of-aran-illhoof-library",
        "eraLabel": "Chapter 4 · The Guardian’s Library",
        "title": "Shade of Aran & Terestian Illhoof",
        "placeName": "Karazhan",
        "placeId": "karazhan",
        "route": "#retail/karazhan",
        "floor": 10,
        "bossFocus": [
          "Shade of Aran",
          "Terestian Illhoof"
        ],
        "audio": "/src/audio-tours/raid-karazhan-shade-of-aran-illhoof-library.mp3",
        "narration": "Inside the towering vaults of the Guardian’s Library lingers one of Warcraft’s saddest ghosts: the Shade of Aran, spectral echo of Nielas Aran, Medivh’s estranged father. Trapped in bitter confusion over the terrible destiny his son bore, Aran lashes out in rings of lethal flame and howling blizzards, insisting he is no simple jester while weeping for the boy he lost. In a hidden alcove nearby, the satyr Terestian Illhoof conducts bloody demonic rituals with his imp Kil’rek, tearing holes into the Twisting Nether to feed the Burning Legion’s hunger for Karazhan’s boundless arcane power.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Shade of Aran",
            "floor": 10
          },
          {
            "sentence": 2,
            "boss": "Terestian Illhoof",
            "floor": 11
          }
        ]
      },
      {
        "id": "netherspite-gamesmans-hall",
        "eraLabel": "Chapter 5 · Celestial Watch & Chess",
        "title": "Netherspite & the Gamesman’s Hall",
        "placeName": "Karazhan",
        "placeId": "karazhan",
        "route": "#retail/karazhan",
        "floor": 13,
        "bossFocus": [
          "Netherspite",
          "Chess Event"
        ],
        "audio": "/src/audio-tours/raid-karazhan-netherspite-gamesmans-hall.mp3",
        "narration": "Above the dusty bookshelves opens the Celestial Watch, where the arcane roof dissolves into a swirling nebula. Here prowls Netherspite, a twisted nether dragon drawn from the void between worlds by the tower’s ruptured ley lines, drinking crimson, emerald, and azure beams of raw portal energy unless brave heroes step into the rays to intercept them. Across the next landing lies the Gamesman’s Hall, where Medivh’s lingering echo challenges visitors to a living game of chess recreating the First War. Moving enchanted Stormwind and Horde pieces across the checkered floor, champions outwit the Guardian’s mischievous rules to earn passage to the pinnacle.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 13
          },
          {
            "sentence": 1,
            "boss": "Netherspite",
            "floor": 13
          },
          {
            "sentence": 2,
            "boss": "Chess Event",
            "floor": 14,
            "art": "karazhan-chess"
          }
        ]
      },
      {
        "id": "malchezaar-netherspace-pinnacle",
        "eraLabel": "Chapter 6 · Netherspace",
        "title": "Prince Malchezaar & All Realities Open",
        "placeName": "Karazhan",
        "placeId": "karazhan",
        "route": "#retail/karazhan",
        "floor": 17,
        "bossFocus": [
          "Prince Malchezaar"
        ],
        "audio": "/src/audio-tours/raid-karazhan-malchezaar-netherspace-pinnacle.mp3",
        "narration": "At the very crown of Karazhan, reality itself tears apart into Netherspace, a floating terrace suspended amid violet stars and shattered masonry. Waiting upon the parapet is Prince Malchezaar, an ambitious eredar lord of the Burning Legion who has seized the tower’s ley nexus to peer across alternate dimensions. Boasting that all realities and all dimensions lie open to him, Malchezaar summons flaming infernals from the void and wields legendary blades plucked from forgotten timelines, including Gorehowl itself. When heroes cast the eredar prince from the spire, Karazhan settles back into eerie quiet, its secrets never wholly tamed.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 17
          },
          {
            "sentence": 1,
            "boss": "Prince Malchezaar",
            "floor": 17
          }
        ]
      }
    ]
  },
  {
    "id": "raid-black-temple",
    "category": "raid-chronicle",
    "raidId": "black-temple",
    "expansion": "burning-crusade",
    "title": "Black Temple: Citadel of the Betrayer",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/raid-black-temple.mp3",
    "regionLabel": "Outland · Shadowmoon Valley",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Infiltrate the fallen Draenei temple of Karabor alongside Akama’s Ashtongue, confronting Naj’entus, Teron Gorefiend, the Reliquary of Souls, Mother Shahraz, and Illidan Stormrage atop his spire.",
    "stops": [
      {
        "id": "shadowmoon-fallen-karabor",
        "eraLabel": "Chapter 1 · Before the Sewers",
        "title": "From Sacred Karabor to the Black Temple",
        "placeName": "Shadowmoon Valley",
        "placeId": "shadowmoon-valley",
        "route": "#retail/outland/shadowmoon-valley",
        "audio": "/src/audio-tours/raid-black-temple-shadowmoon-fallen-karabor.mp3",
        "narration": "Black Temple: Citadel of the Betrayer, an audio tour by WoWCosmos. Long before fel volcanoes blackened the skies of Shadowmoon Valley, this towering citadel gleamed as the Temple of Karabor, the holiest sanctuary of the Draenei people. During the rise of the Old Horde, warlocks drenched its alabaster steps in innocent blood and renamed it the Black Temple. Later, the pit lord Magtheridon ruled shattered Outland from its halls until Illidan Stormrage, Lady Vashj, Kael’thas, and the Broken sage Akama stormed the fortress and claimed it for themselves. Now, haunted by Kil’jaeden’s wrath and trapped in his own ruthless crusade, Illidan broods at the summit while former allies conspire at his gates."
      },
      {
        "id": "najentus-supremus-outer-breach",
        "eraLabel": "Chapter 2 · Sewers & Courtyard",
        "title": "High Warlord Naj’entus & Supremus",
        "placeName": "Black Temple",
        "placeId": "black-temple",
        "route": "#retail/black-temple",
        "floor": 1,
        "bossFocus": [
          "High Warlord Naj’entus",
          "Supremus"
        ],
        "audio": "/src/audio-tours/raid-black-temple-najentus-supremus-outer-breach.mp3",
        "narration": "Guided by Akama through a cracked drainage grating beneath the temple walls, raiders wade into the flooded Karabor Sewers. Blocking the breach stands High Warlord Naj’entus, a ferocious naga myrmidon gifted by Lady Vashj to guard Illidan’s flank. Impaling invaders with jagged tidal spines and wrapping himself in shimmering shields of water, Naj’entus forces heroes to rip his own spines free and hurl them back to break his ward. Emerging into the ash-swept courtyard beyond, the assault collides with Supremus, a titanic abyssal infernal blazing with turquoise fel-fire whose volcanic eruptions shake the ancient flagstones beneath the citadel’s grand archway.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "High Warlord Naj'entus",
            "floor": 1
          },
          {
            "sentence": 3,
            "boss": "Supremus",
            "floor": 2
          }
        ]
      },
      {
        "id": "akama-teron-gorefiend-vigil",
        "eraLabel": "Chapter 3 · Sanctuary & Vigil",
        "title": "The Shade of Akama & Teron Gorefiend",
        "placeName": "Black Temple",
        "placeId": "black-temple",
        "route": "#retail/black-temple",
        "floor": 3,
        "bossFocus": [
          "Shade of Akama",
          "Teron Gorefiend"
        ],
        "audio": "/src/audio-tours/raid-black-temple-akama-teron-gorefiend-vigil.mp3",
        "narration": "Inside the shadowed nave of the Sanctuary of Shadows waits the painful secret of Akama’s obedience. Years earlier, Illidan tore the darkest shard of Akama’s soul from his body to guarantee his loyalty; now champions must shatter the Ashtongue channelers binding the Shade of Akama so the Broken sage can reclaim his will and unlock the upper fortress. Further down the haunted galleries broods Teron Gorefiend, the very first death knight ever forged by Gul’dan during the Second War. Reborn inside a stolen mortal body, Gorefiend curses intruders with swift spectral doom, turning slain heroes into vengeful ghosts who must fight his constructs from beyond the veil.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Shade of Akama",
            "floor": 3
          },
          {
            "sentence": 2,
            "boss": "Teron Gorefiend",
            "floor": 5
          }
        ]
      },
      {
        "id": "bloodboil-reliquary-of-souls",
        "eraLabel": "Chapter 4 · Halls of Anguish",
        "title": "Gurtogg Bloodboil & the Reliquary of Souls",
        "placeName": "Black Temple",
        "placeId": "black-temple",
        "route": "#retail/black-temple",
        "floor": 4,
        "bossFocus": [
          "Gurtogg Bloodboil",
          "Reliquary of Souls"
        ],
        "audio": "/src/audio-tours/raid-black-temple-bloodboil-reliquary-of-souls.mp3",
        "narration": "Descending into the Halls of Anguish exposes the darkest horrors of Illidan’s war machine. In the blood-stained pits rages Gurtogg Bloodboil, a hulking fel orc mutated by Magtheridon’s tainted blood until his very veins seethe with scalding venom. Past his butcher’s arena lies a shrine of pure tragedy: the Reliquary of Souls. Forged from the trapped spirits of countless Draenei slaughtered when Karabor fell, the three-faced reliquary speaks in turn as Suffering, Desire, and Anger. Each essence reflects the grief and madness left behind by decades of conquest, forcing raiders to endure their own reflected pain before the spirits can finally find peace.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "Gurtogg Bloodboil",
            "floor": 4
          },
          {
            "sentence": 2,
            "boss": "Reliquary of Souls",
            "floor": 4
          }
        ]
      },
      {
        "id": "mother-shahraz-illidari-council",
        "eraLabel": "Chapter 5 · Den of Delights & Command",
        "title": "Mother Shahraz & the Illidari Council",
        "placeName": "Black Temple",
        "placeId": "black-temple",
        "route": "#retail/black-temple",
        "floor": 6,
        "bossFocus": [
          "Mother Shahraz",
          "The Illidari Council"
        ],
        "audio": "/src/audio-tours/raid-black-temple-mother-shahraz-illidari-council.mp3",
        "narration": "Ascending into the silken, incense-choked Den of Mortal Delights, intruders confront Mother Shahraz, a six-armed shivarra matron who abandoned the Burning Legion to serve Illidan’s dark court. Armed with whirling sabers and fatal beams that bind unsuspecting comrades together in explosive shadow, Shahraz guards the grand promenade leading toward the Chamber of Command. There waits the Illidari Council: four elite blood elf champions who followed Kael’thas into Outland and pledged their blades to Illidan. Gathios the Shatterer, High Nethermancer Zerevor, Lady Malande, and Veras Darkshadow fight as one seamless unit, the final living wall before the roof of Karabor.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Mother Shahraz",
            "floor": 6
          },
          {
            "sentence": 2,
            "boss": "The Illidari Council",
            "floor": 7
          }
        ]
      },
      {
        "id": "illidan-summit-reckoning",
        "eraLabel": "Chapter 6 · The Temple Summit",
        "title": "You Are Not Prepared: Illidan’s Final Stand",
        "placeName": "Black Temple",
        "placeId": "black-temple",
        "route": "#retail/black-temple",
        "floor": 8,
        "bossFocus": [
          "Illidan Stormrage"
        ],
        "audio": "/src/audio-tours/raid-black-temple-illidan-summit-reckoning.mp3",
        "narration": "Out beneath Outland’s bruised emerald sky, Akama leads champions up to the wind-scoured summit where Illidan Stormrage kneels beside the Skull of Gul’dan. Rising on tattered demon wings with the twin Warglaives of Azzinoth blazing green, the Betrayer mocks Akama’s duplicity and unleashes storms of fel flame and shadow demons. At the turning point of battle, a blinding flash heralds Maiev Shadowsong, the relentless Warden who hunted Illidan across worlds. Together they bring the Lord of Outland to his knees. With his dying whisper, Illidan warns Maiev that the hunter is nothing without the hunt, leaving behind a bittersweet victory whose true meaning Azeroth would not understand for years.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Illidan Stormrage",
            "floor": 8
          }
        ]
      }
    ]
  },
  {
    "id": "raid-sunwell-plateau",
    "category": "raid-chronicle",
    "raidId": "sunwell-plateau",
    "expansion": "burning-crusade",
    "title": "Sunwell Plateau: Dawn of the Deceiver",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-sunwell-plateau.mp3",
    "regionLabel": "Eastern Kingdoms · Isle of Quel’Danas",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Fight across the golden isle of Quel’Danas to halt Kil’jaeden’s summoning through the Sunwell, facing corrupted Kalecgos, Brutallus, Felmyst, the Eredar Twins, fallen M’uru, and the Deceiver himself.",
    "stops": [
      {
        "id": "queldanas-shattered-sun",
        "eraLabel": "Chapter 1 · The Golden Isle",
        "title": "Kael’thas’s Betrayal & the Shattered Sun",
        "placeName": "Isle of Quel’Danas",
        "placeId": "isle-of-queldanas",
        "route": "#retail/era/burning-crusade/eastern-kingdoms/isle-of-queldanas",
        "audio": "/src/audio-tours/raid-sunwell-plateau-queldanas-shattered-sun.mp3",
        "narration": "Sunwell Plateau: Dawn of the Deceiver, an audio tour by WoWCosmos. After his defeat at Tempest Keep, a broken and fel-scarred Prince Kael’thas Sunstrider returned to Silvermoon not as savior, but as pawn of the Burning Legion. Seizing the captive naaru M’uru from beneath the city, he sailed north to the sacred Isle of Quel’Danas to reignite the ruined Sunwell as a cosmic portal for Kil’jaeden the Deceiver. Alarmed by the looming catastrophe, the Aldor and Scryers of Shattrath buried their bitter rivalry to form the Shattered Sun Offensive. Across blood-red beaches and ruined marble plazas, Azeroth’s finest heroes fought their way to the gilded gates of the Sunwell Plateau."
      },
      {
        "id": "kalecgos-sathrovarr-corruption",
        "eraLabel": "Chapter 2 · The Sunwell Courtyard",
        "title": "Kalecgos & the Dreadlord Within",
        "placeName": "Sunwell Plateau",
        "placeId": "sunwell-plateau",
        "route": "#retail/sunwell-plateau",
        "floor": 1,
        "bossFocus": [
          "Kalecgos"
        ],
        "audio": "/src/audio-tours/raid-sunwell-plateau-kalecgos-sathrovarr-corruption.mp3",
        "narration": "Scarcely past the gilded archways, a mighty blue dragon crashes down in agonized fury. This is Kalecgos, sent by Malygos to investigate the Sunwell’s sudden pulse of arcane energy, only to be ensnared by the cunning dreadlord Sathrovarr the Corruptor. Fighting across two realms at once, champions endure the dragon’s frost and arcane fury in the sunlit courtyard while brave squads dive through shimmering shadow rifts into the spectral realm to strike Sathrovarr directly. Only by slaying the dreadlord without killing his draconic host can raiders free Kalecgos, earning a steadfast ally who knows the true secret of the Sunwell’s living avatar.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Kalecgos",
            "floor": 1
          }
        ]
      },
      {
        "id": "brutallus-madrigosa-felmyst",
        "eraLabel": "Chapter 3 · The Dead Scar Terrace",
        "title": "Brutallus & the Tragedy of Felmyst",
        "placeName": "Sunwell Plateau",
        "placeId": "sunwell-plateau",
        "route": "#retail/sunwell-plateau",
        "floor": 1,
        "bossFocus": [
          "Brutallus",
          "Felmyst"
        ],
        "audio": "/src/audio-tours/raid-sunwell-plateau-brutallus-madrigosa-felmyst.mp3",
        "narration": "In the scorched amphitheater beyond waits Brutallus, a wingless pit lord of terrifying ferocity who revels in close-quarters slaughter. Moments before heroes engage him, the noble blue dragon Madrigosa dives from the clouds to aid them, only for Brutallus to shatter her wings and snap her life away before their eyes. Even after champions endure Brutallus’s relentless meteor slashes and cut the brute down, his black fel blood seeps across Madrigosa’s corpse. From that profane mingling rises Felmyst, a skeletal frost-and-fel wyrm who sweeps overhead in toxic emerald mists, corrupting every soul that breathes her noxious vapor until mercy lays her to rest.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Brutallus",
            "floor": 1
          },
          {
            "sentence": 3,
            "boss": "Felmyst",
            "floor": 1
          }
        ]
      },
      {
        "id": "eredar-twins-sacrolash-alythess",
        "eraLabel": "Chapter 4 · The Shrine of the Eclipse",
        "title": "Lady Sacrolash & Grand Warlock Alythess",
        "placeName": "Sunwell Plateau",
        "placeId": "sunwell-plateau",
        "route": "#retail/sunwell-plateau",
        "floor": 1,
        "bossFocus": [
          "The Eredar Twins"
        ],
        "audio": "/src/audio-tours/raid-sunwell-plateau-eredar-twins-sacrolash-alythess.mp3",
        "narration": "Past the sunlit colonnades rises the Shrine of the Eclipse, where Kil’jaeden stationed two of his deadliest lieutenants: the Eredar Twins, Lady Sacrolash and Grand Warlock Alythess. Bound in cruel sisterhood, they weave shadow and conflagration into a lethal dance across the narrow stone balcony. Sacrolash batters defenders with dark nova blasts and blinding strikes from the floor below, while Alythess rains searing pyrogenics from the dais above. Should one sister fall, the survivor absorbs her twin’s fallen element and fights with doubly furious grace, demanding flawless discipline from any raid hoping to enter the inner sanctum.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "The Eredar Twins",
            "floor": 1
          }
        ]
      },
      {
        "id": "muru-entropius-darkened-naaru",
        "eraLabel": "Chapter 5 · The Apex Chamber",
        "title": "M’uru’s Fall & the Void of Entropius",
        "placeName": "Sunwell Plateau",
        "placeId": "sunwell-plateau",
        "route": "#retail/sunwell-plateau",
        "floor": 2,
        "bossFocus": [
          "M’uru"
        ],
        "audio": "/src/audio-tours/raid-sunwell-plateau-muru-entropius-darkened-naaru.mp3",
        "narration": "Inside the hushed golden chamber beyond floats a heartbreaking sight: M’uru, the serene naaru who once illuminated Silvermoon’s Blood Knights, now drained until its crystalline chimes twist into the dissonant howl of the Void. Knowing its own sacrifice was foreseen by the Light, M’uru summons dark sentinels and shadow fiends to test mortal resolve while its luminous core fractures. When its shell finally shatters, pure cosmic darkness coalesces into Entropius, a swirling maelstrom of void singularities that threatens to devour the sanctum whole. Only by extinguishing Entropius can heroes claim M’uru’s untainted spark and race toward the Sunwell itself.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "M'uru",
            "floor": 2
          }
        ]
      },
      {
        "id": "kiljaeden-sunwell-rebirth",
        "eraLabel": "Chapter 6 · The Sunwell Font",
        "title": "Kil’jaeden the Deceiver & Anveena’s Light",
        "placeName": "Sunwell Plateau",
        "placeId": "sunwell-plateau",
        "route": "#retail/sunwell-plateau",
        "floor": 2,
        "bossFocus": [
          "Kil’jaeden"
        ],
        "audio": "/src/audio-tours/raid-sunwell-plateau-kiljaeden-sunwell-rebirth.mp3",
        "narration": "At the radiant heart of the plateau, the Sunwell churns with crimson fire as Kil’jaeden the Deceiver claws his towering crimson torso halfway into Azeroth. Above him hangs Anveena Teague, the mortal avatar of the Sunwell’s own power, bound in torment to fuel his crossing. Aided by Kalecgos’s arcane shields, heroes weather rains of darkness and sinister reflections of themselves until Kalecgos’s desperate plea breaks through Anveena’s trance. Choosing sacrifice over captivity, Anveena pours her living essence into Kil’jaeden, searing the demon lord and hurling him back into the Twisting Nether. Moments later, Prophet Velen steps forward with M’uru’s luminous heart, restoring the Sunwell as a fount of Light and arcane grace.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Kil'jaeden",
            "floor": 2
          }
        ]
      }
    ]
  },
  {
    "id": "raid-serpentshrine-cavern",
    "category": "raid-chronicle",
    "raidId": "serpentshrine-cavern",
    "expansion": "burning-crusade",
    "title": "Serpentshrine Cavern: Coilfang’s Abyss",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-the-eternal-palace.mp3",
    "regionLabel": "Outland · Zangarmarsh",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Dive beneath the towering mushrooms of Zangarmarsh into Lady Vashj’s subterranean naga stronghold, halting Coilfang Reservoir’s water-draining engines and confronting Illidan’s most cunning lieutenant.",
    "stops": [
      {
        "id": "zangarmarsh-coilfang-pumps",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Draining of Zangarmarsh",
        "placeName": "Zangarmarsh",
        "placeId": "zangarmarsh",
        "route": "#retail/outland/zangarmarsh",
        "audio": "/src/audio-tours/raid-serpentshrine-cavern-zangarmarsh-coilfang-pumps.mp3",
        "narration": "Serpentshrine Cavern: Coilfang’s Abyss, an audio tour by WoWCosmos. Beneath the luminous mushroom canopy of Zangarmarsh, colossal iron steam pumps churn day and night, siphoning Outland’s last great freshwater basin into a hidden subterranean sea. This audacious engineering project belongs to Lady Vashj, former handmaiden to Queen Azshara and loyal naga general of Illidan Stormrage. By hoarding water in the depths of Coilfang Reservoir, Vashj seeks both to control every thirsty settlement on Outland and to create a new aquatic kingdom for her people. Diving down the central drainage pipe plunges heroes straight into the echoing emerald gloom of Serpentshrine Cavern."
      },
      {
        "id": "waterworks-hydross-lurker",
        "eraLabel": "Chapter 2 · The Flooded Gateways",
        "title": "Hydross the Unstable & The Lurker Below",
        "placeName": "Serpentshrine Cavern",
        "placeId": "serpentshrine-cavern",
        "route": "#retail/serpentshrine-cavern",
        "floor": 1,
        "bossFocus": [
          "Hydross the Unstable",
          "The Lurker Below"
        ],
        "audio": "/src/audio-tours/raid-serpentshrine-cavern-waterworks-hydross-lurker.mp3",
        "narration": "Stepping off the cavern lift reveals vast walkways suspended over boiling, bioluminescent waters teeming with sea monsters. Near the intake sluices drifts Hydross the Unstable, a tortured water elemental caught between pure frost currents and toxic coilfang pollutants, shifting violently whenever raiders drag him across the containment beams. At the heart of the central lake sleeps The Lurker Below, a gargantuan kraken-like horror roused only when bold anglers cast lines into the strange pool. Emerging in a towering spout of boiling spray, the beast sweeps platforms clean with its deadly water beam before sinking back beneath the depths.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Hydross the Unstable",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "The Lurker Below",
            "floor": 1
          }
        ]
      },
      {
        "id": "blind-sanctum-leotheras",
        "eraLabel": "Chapter 3 · The Demon Hunter’s Cell",
        "title": "Leotheras the Blind’s Inner Demon",
        "placeName": "Serpentshrine Cavern",
        "placeId": "serpentshrine-cavern",
        "route": "#retail/serpentshrine-cavern",
        "floor": 1,
        "bossFocus": [
          "Leotheras the Blind"
        ],
        "audio": "/src/audio-tours/raid-serpentshrine-cavern-blind-sanctum-leotheras.mp3",
        "narration": "Down a mist-veiled southern causeway lies a quiet circular island where naga greyheart spellbinders maintain a fragile containment ritual. Bound at its center kneels Leotheras the Blind, one of the elite blood elves dispatched by Kael’thas to learn Illidan’s forbidden demon-hunting arts. Where others died during the grueling trials, Leotheras survived, yet his mind fractured under the wrath of the demon bound inside his soul. Breaking free of his chains, he spins through battle in a blinding whirlwind of twin glaives before unleashing his roaring demonic form, forcing every raider to slay a manifested shadow of their own darkest fears.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Leotheras the Blind",
            "floor": 1
          }
        ]
      },
      {
        "id": "trench-conclave-karathress",
        "eraLabel": "Chapter 4 · The Naga High Guard",
        "title": "Fathom-Lord Karathress & His Royal Guard",
        "placeName": "Serpentshrine Cavern",
        "placeId": "serpentshrine-cavern",
        "route": "#retail/serpentshrine-cavern",
        "floor": 1,
        "bossFocus": [
          "Fathom-Lord Karathress"
        ],
        "audio": "/src/audio-tours/raid-serpentshrine-cavern-trench-conclave-karathress.mp3",
        "narration": "Deep in the northern alcove of the reservoir, the cavern’s stolen waters feed an armada of elite naga commanders. Presiding over these war-planning basins stands Fathom-Lord Karathress, a towering four-armed warlord flanked by three specialized fathom-guards: the beastmaster Sharkkis, the tempest-calling Tidalvess, and the tidal healer Caribdis. True to naga ruthlessness, every time one of Karathress’s lieutenants falls, he absorbs their essence and unleashes their deadliest magics himself. Toppling the Fathom-Lord frees the captive seer Olum, who reveals the bitter truth behind Vashj’s alliance with Illidan and the vial of eternity she guards.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Fathom-Lord Karathress",
            "floor": 1
          }
        ]
      },
      {
        "id": "deep-basin-morogrim-tidewalker",
        "eraLabel": "Chapter 5 · The Abyssal Basin",
        "title": "Morogrim Tidewalker’s Murloc Tide",
        "placeName": "Serpentshrine Cavern",
        "placeId": "serpentshrine-cavern",
        "route": "#retail/serpentshrine-cavern",
        "floor": 1,
        "bossFocus": [
          "Morogrim Tidewalker"
        ],
        "audio": "/src/audio-tours/raid-serpentshrine-cavern-deep-basin-morogrim-tidewalker.mp3",
        "narration": "To reach the bridge leading to Lady Vashj’s inner throne, heroes must cross the sunken southeastern shelf ruled by one of the largest creatures ever dragged from Azeroth’s ocean floor. Morogrim Tidewalker is an ancient sea giant enslaved to Coilfang’s cause, wielding a massive anchor-club that shakes the cavern bedrock with every earthquake stomp. At his bellowed command, shrieking swarms of tidewalker murlocs pour down the waterfalls while suffocating watery graves teleport unsuspecting fighters across the room. Bringing the colossus crashing into the surf opens the mechanical drawbridge spanning the abyssal waters to the Coilfang Matron.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Morogrim Tidewalker",
            "floor": 1
          }
        ]
      },
      {
        "id": "throne-of-the-coilfang-lady-vashj",
        "eraLabel": "Chapter 6 · The Coilfang Throne",
        "title": "Lady Vashj & the Vial of Eternity",
        "placeName": "Serpentshrine Cavern",
        "placeId": "serpentshrine-cavern",
        "route": "#retail/serpentshrine-cavern",
        "floor": 1,
        "bossFocus": [
          "Lady Vashj"
        ],
        "audio": "/src/audio-tours/raid-serpentshrine-cavern-throne-of-the-coilfang-lady-vashj.mp3",
        "narration": "High atop a carved stone dais ringed by four humming shield generators waits the sovereign of Serpentshrine Cavern. Lady Vashj, once a Highborne noblewoman transformed beneath the Sundering’s waves, looses crackling storm arrows and forks of lightning across the tiered arena. When she raises her impenetrable barrier, raiders must pass glowing tainted cores from hand to hand through waves of striders and sporebats to overload each generator in turn. As her shield shatters and poison fills the air, Vashj fights to her last breath for Illidan’s dream, leaving behind the priceless Vial of Eternity and freeing Zangarmarsh’s waters at last.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Lady Vashj",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-the-eye",
    "category": "raid-chronicle",
    "raidId": "the-eye",
    "expansion": "burning-crusade",
    "title": "The Eye: Crown of Tempest Keep",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-sunwell-plateau.mp3",
    "regionLabel": "Outland · Netherstorm",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Board the shimmering dimensional fortress of Tempest Keep above Netherstorm, battling the immortal phoenix Al’ar, the Void Reaver, and Prince Kael’thas Sunstrider amid the floating spires of the Twisting Nether.",
    "stops": [
      {
        "id": "netherstorm-tempest-keep-sky",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Stolen Naaru Citadel",
        "placeName": "Netherstorm",
        "placeId": "netherstorm",
        "route": "#retail/outland/netherstorm",
        "audio": "/src/audio-tours/raid-the-eye-netherstorm-tempest-keep-sky.mp3",
        "narration": "The Eye: Crown of Tempest Keep, an audio tour by WoWCosmos. Floating amid the violet lightning storms of Netherstorm hangs Tempest Keep, a radiant crystalline vessel forged by the benevolent naaru to traverse the Twisting Nether. When the naaru departed for Shattrath City, Prince Kael’thas Sunstrider and his desperate blood elves stormed the undefended citadel, seizing its arcane engines to quench their people’s crippling addiction to magic. From the central flagship known as The Eye, Kael’thas drained Netherstorm’s mana-forges and began an even darker bargain with the Burning Legion. Ascending into its glittering halls reveals a proud prince sliding steadily toward madness."
      },
      {
        "id": "hall-of-the-phoenix-alar",
        "eraLabel": "Chapter 2 · The Phoenix Spire",
        "title": "Al’ar, the Immortal Phoenix God",
        "placeName": "The Eye",
        "placeId": "the-eye",
        "route": "#retail/the-eye",
        "floor": 1,
        "bossFocus": [
          "Al'ar"
        ],
        "audio": "/src/audio-tours/raid-the-eye-hall-of-the-phoenix-alar.mp3",
        "narration": "Inside the soaring vaulted chamber of the eastern wing glows a hearth of living starlight. Circling high between elevated crystal perches glides Al’ar, the magnificent golden phoenix revered by the blood elves as the living symbol of Quel’Thalas’s rebirth from ash. Bound fiercely to Kael’thas’s will, Al’ar rains blazing quills across the upper catwalks and plunges in blinding flame-dive meteors that shake the entire hall. Even when brought down in a shower of sparks, the phoenix refuses to stay extinguished, erupting anew from its own embers until heroes break its fiery cycle and dim the brightest flame of the Sunfury.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Al'ar",
            "floor": 1
          }
        ]
      },
      {
        "id": "western-engine-void-reaver",
        "eraLabel": "Chapter 3 · The Mechanical Wing",
        "title": "Void Reaver, Sentinel of the Engines",
        "placeName": "The Eye",
        "placeId": "the-eye",
        "route": "#retail/the-eye",
        "floor": 1,
        "bossFocus": [
          "Void Reaver"
        ],
        "audio": "/src/audio-tours/raid-the-eye-western-engine-void-reaver.mp3",
        "narration": "In the opposing western chamber, the pristine elegance of naaru crystal gives way to brutal fel-forged machinery. Guarding the power conduits looms Void Reaver, a colossal fel reaver salvaged and re-engineered by Kael’thas’s blood elf technicians to serve as the keep’s ultimate mechanical bulwark. Powered by siphoned nether energy, the towering automaton pounds the floor with relentless shockwaves while hurling crackling arcane orbs that silence and shatter clustered spellcasters. Toppling this metallic juggernaut proves that neither stolen naaru technology nor Legion war machines can shield the prince’s inner sanctum from justice.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Void Reaver",
            "floor": 1
          }
        ]
      },
      {
        "id": "astromancer-observatory-solarian",
        "eraLabel": "Chapter 4 · The Astromancer’s Dais",
        "title": "High Astromancer Solarian & the Void",
        "placeName": "The Eye",
        "placeId": "the-eye",
        "route": "#retail/the-eye",
        "floor": 1,
        "bossFocus": [
          "High Astromancer Solarian"
        ],
        "audio": "/src/audio-tours/raid-the-eye-astromancer-observatory-solarian.mp3",
        "narration": "At the northern apex of Tempest Keep’s outer halls stretches a gleaming observatory open to the swirling energies of the cosmos. Here studies High Astromancer Solarian, chief scholar of Kael’thas’s Sunfury mages, whose obsession with harnessing the Twisting Nether pushed her far past the boundaries of safe arcane craft. Calling down searing pillars of starlight and summoning loyal astromancers through dimensional portals, Solarian fights with dazzling precision. Yet when cornered, she surrenders completely to her darkest experiments, transforming into a towering voidwalker of pure cosmic malice, a chilling omen of the shadows awaiting Quel’Thalas.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "High Astromancer Solarian",
            "floor": 1
          }
        ]
      },
      {
        "id": "sunfury-court-kaelthas-advisors",
        "eraLabel": "Chapter 5 · The Court of the Sun King",
        "title": "The Four Advisors & Legendary Weapons",
        "placeName": "The Eye",
        "placeId": "the-eye",
        "route": "#retail/the-eye",
        "floor": 1,
        "bossFocus": [
          "Kael'thas Sunstrider"
        ],
        "audio": "/src/audio-tours/raid-the-eye-sunfury-court-kaelthas-advisors.mp3",
        "narration": "Beyond the final crystal arch stretches the grand throne hall of Kael’thas Sunstrider, bathed in crimson velvet and drifting emerald flames. Before lifting a hand himself, the proud prince tests intruders against his four most devoted advisors: the relentless swordsman Thaladred, the fearsome Lord Sanguinar, the fiery Grand Astromancer Capernian, and the cunning Master Engineer Telonicus. When they fall, Kael’thas animates seven legendary cosmic weapons straight from his vault, forcing heroes to shatter the blades and wield their enchanted power themselves. Even then, the prince raises all four fallen advisors at once, unleashing the full fury of the Sunfury court.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Kael'thas Sunstrider",
            "floor": 1
          }
        ]
      },
      {
        "id": "nether-crown-kaelthas-fall",
        "eraLabel": "Chapter 6 · The Shattered Spire",
        "title": "Kael’thas Sunstrider & the Gravity Lapse",
        "placeName": "The Eye",
        "placeId": "the-eye",
        "route": "#retail/the-eye",
        "floor": 1,
        "bossFocus": [
          "Kael'thas Sunstrider"
        ],
        "audio": "/src/audio-tours/raid-the-eye-nether-crown-kaelthas-fall.mp3",
        "narration": "Only when his advisors lie defeated does Kael’thas Sunstrider stride forward himself, verdant arcane spheres orbiting his golden shoulders as he calls down blinding pyroblasts and fiery phoenixes. Driven to desperation as his throne crumbles, the prince tears open the very walls of Tempest Keep, hovering aloft in a radiant vortex of nether energy that strips gravity from the entire chamber. Swimming weightlessly through crackling violet beams, heroes weather his final storm and bring the fallen heir of Quel’Thalas crashing to the marble floor. Though he would survive to make one last desperate stand at the Sunwell, Tempest Keep’s dream of salvation ends in ashes.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Kael'thas Sunstrider",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-battle-for-mount-hyjal",
    "category": "raid-chronicle",
    "raidId": "battle-for-mount-hyjal",
    "expansion": "burning-crusade",
    "title": "Battle for Mount Hyjal: Last Stand of the Third War",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/ancient-kalimdor.mp3",
    "regionLabel": "Kalimdor · Caverns of Time",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Step through the bronze timeways of Tanaris to relive the decisive battle of the Third War, standing beside Jaina, Thrall, and Tyrande as the Burning Legion marches toward Nordrassil under Archimonde’s shadow.",
    "stops": [
      {
        "id": "tanaris-caverns-hyjal-timeway",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Hour of Azeroth’s Survival",
        "placeName": "Tanaris",
        "placeId": "tanaris",
        "route": "#retail/kalimdor/tanaris",
        "audio": "/src/audio-tours/raid-battle-for-mount-hyjal-tanaris-caverns-hyjal-timeway.mp3",
        "narration": "Battle for Mount Hyjal: Last Stand of the Third War, an audio tour by WoWCosmos. Deep beneath the sun-bleached dunes of Tanaris, the bronze dragons of the Caverns of Time guard Azeroth’s most sacred turning point. Years earlier, at the climax of the Third War, human survivors under Jaina Proudmoore, Thrall’s newborn Horde, and the ancient night elves of Tyrande Whisperwind set aside bitter rivalries to defend Mount Hyjal. Climbing the mountain slopes behind endless columns of Scourge undead marched Archimonde the Defiler, hungry to devour the World Tree Nordrassil. Passing through the shimmering timeway places heroes directly inside the defense lines of history’s finest hour."
      },
      {
        "id": "alliance-base-rage-winterchill",
        "eraLabel": "Chapter 2 · The Alliance Redoubt",
        "title": "Jaina’s Stand & Rage Winterchill",
        "placeName": "The Battle for Mount Hyjal",
        "placeId": "battle-for-mount-hyjal",
        "route": "#retail/battle-for-mount-hyjal",
        "floor": 1,
        "bossFocus": [
          "Rage Winterchill"
        ],
        "audio": "/src/audio-tours/raid-battle-for-mount-hyjal-alliance-base-rage-winterchill.mp3",
        "narration": "The first line of defense stands at the base of the mountain pass, where Lady Jaina Proudmoore rallies Theramore’s footmen, riflemen, and sorceresses behind wooden barricades. Wave after wave of ghouls, crypt fiends, and lumbering abominations crash against the gates before the air freezes solid with necromantic frost. Leading the vanguard floats Rage Winterchill, a ruthless Scourge lich who encases defenders in jagged icebolts and blankets the courtyard in decaying death magic. Fighting shoulder to shoulder with Jaina’s wizards, heroes shatter the lich’s phylactery coldness, buying precious minutes while the Legion’s true commanders prepare their next assault.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Rage Winterchill",
            "floor": 1
          }
        ]
      },
      {
        "id": "alliance-fall-anetheron",
        "eraLabel": "Chapter 3 · The Dreadlord’s Assault",
        "title": "Anetheron & the Rain of Infernals",
        "placeName": "The Battle for Mount Hyjal",
        "placeId": "battle-for-mount-hyjal",
        "route": "#retail/battle-for-mount-hyjal",
        "floor": 1,
        "bossFocus": [
          "Anetheron"
        ],
        "audio": "/src/audio-tours/raid-battle-for-mount-hyjal-alliance-fall-anetheron.mp3",
        "narration": "No sooner has Winterchill’s frost melted than dark wings blot out the night sky above the Alliance camp. Descending in emerald fire strides Anetheron, second-in-command of the dreadlord Nathrezim, eager to claim the glory of breaking humanity’s frontline. With waves of carrion swarms, numbing sleep curses, and blazing infernals crashing like meteors onto the palisade, Anetheron drives Jaina’s exhausted soldiers to the brink of collapse. Only when the dreadlord is cut down amid the burning timbers does Jaina teleport her surviving garrison up the slope, yielding the lower pass so the Horde’s fortress can hold the Legion’s advance.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Anetheron",
            "floor": 1
          }
        ]
      },
      {
        "id": "horde-encampment-kazrogal",
        "eraLabel": "Chapter 4 · The Horde Encampment",
        "title": "Thrall’s Bastion & Kaz’rogal",
        "placeName": "The Battle for Mount Hyjal",
        "placeId": "battle-for-mount-hyjal",
        "route": "#retail/battle-for-mount-hyjal",
        "floor": 1,
        "bossFocus": [
          "Kaz'rogal"
        ],
        "audio": "/src/audio-tours/raid-battle-for-mount-hyjal-horde-encampment-kazrogal.mp3",
        "narration": "Higher along the winding pine trail rises Warchief Thrall’s spiked encampment, guarded by orc grunts, tauren braves, and troll headhunters under a starless sky. As frost wyrms wheel overhead and banshees shriek through the watchtowers, a towering doom guard marches through the shattered archway. Kaz’rogal, an elite pit-commander of the Burning Legion, cleaves through the front ranks while cursing spellcasters with a deadly mark that detonates the moment their mana runs dry. Backed by Thrall’s chain lightning and the fierce roar of the Horde, raiders endure the relentless siege and strike down Kaz’rogal before the ramparts can crumble.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Kaz'rogal",
            "floor": 1
          }
        ]
      },
      {
        "id": "horde-break-azgalor",
        "eraLabel": "Chapter 5 · The Pit Lord’s Fury",
        "title": "Azgalor & the Road to Nordrassil",
        "placeName": "The Battle for Mount Hyjal",
        "placeId": "battle-for-mount-hyjal",
        "route": "#retail/battle-for-mount-hyjal",
        "floor": 1,
        "bossFocus": [
          "Azgalor"
        ],
        "audio": "/src/audio-tours/raid-battle-for-mount-hyjal-horde-break-azgalor.mp3",
        "narration": "With Kaz’rogal fallen, the ground trembles under the heavy hooves of Mannoroth’s cruel successor. Into Thrall’s battered stronghold charges Azgalor, a hulking pit lord blazing with rain of fire and wielding a cursed glaive steeped in pure fel hatred. Azgalor’s dreadful howl silences healers across the camp while his doom curse rips lesser doom guards directly from fallen defenders, testing every ounce of Horde resolve. Though heroes slay the monstrous general beside Thrall’s banner, the encampment is spent; the defenders withdraw toward the sacred night elf grove, leaving only the World Tree’s ancient canopy between Archimonde and victory.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Azgalor",
            "floor": 1
          }
        ]
      },
      {
        "id": "world-tree-summit-archimonde",
        "eraLabel": "Chapter 6 · Beneath Nordrassil",
        "title": "Archimonde & the Wisdom of the Wisps",
        "placeName": "The Battle for Mount Hyjal",
        "placeId": "battle-for-mount-hyjal",
        "route": "#retail/battle-for-mount-hyjal",
        "floor": 1,
        "bossFocus": [
          "Archimonde"
        ],
        "audio": "/src/audio-tours/raid-battle-for-mount-hyjal-world-tree-summit-archimonde.mp3",
        "narration": "At the misty summit of Mount Hyjal, Nordrassil’s colossal roots drink from the shimmering waters of the second Well of Eternity while Tyrande Whisperwind prepares Malfurion’s desperate trap. Striding effortlessly past the shattered gates towers Archimonde the Defiler, an eredar lord of staggering height who scorches the forest with trails of doomfire and hurls champions skyward into lethal falls, saved only by the goddess’s Tears of the Goddess. Every mortal death empowers the Defiler’s soul-charge, demanding flawless courage until Tyrande’s horn sounds across the peaks. Thousands of ancestral wisps surge into Archimonde’s chest, detonating in blinding emerald fire and saving Azeroth at the cost of night elf immortality.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Archimonde",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-zulaman",
    "category": "raid-chronicle",
    "raidId": "zulaman-tbc",
    "expansion": "burning-crusade",
    "title": "Zul’Aman: Vengeance of the Amani",
    "voiceKey": "adam",
    "theme": "/src/audio-tours/themes/raid-throne-of-thunder.mp3",
    "regionLabel": "Eastern Kingdoms · Ghostlands",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Storm the ancient forest-troll fortress of Zul’Aman in the Ghostlands, shattering the bound animal loa avatars of the Amani before facing Hex Lord Malacrass and the legendary Warlord Zul’jin.",
    "stops": [
      {
        "id": "ghostlands-amani-gates",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Drums of the Forest Trolls",
        "placeName": "Ghostlands",
        "placeId": "ghostlands",
        "route": "#retail/era/burning-crusade/eastern-kingdoms/ghostlands",
        "audio": "/src/audio-tours/raid-zulaman-ghostlands-amani-gates.mp3",
        "narration": "Zul’Aman: Vengeance of the Amani, an audio tour by WoWCosmos. Deep in the mist-shrouded autumn pines of the eastern Ghostlands rises Zul’Aman, the ancient stone stronghold of the proud Amani forest trolls. For millennia, the Amani fought bitterly against the high elves who built Silvermoon upon their sacred ancestral lands, and against the human kingdoms that later shattered their empire in the Troll Wars. When the blood elves joined the Horde, their old enemy Zul’jin saw only unforgivable betrayal. Driven by burning fury, the one-armed warlord summoned dark witch doctors to bind the tribe’s four wild loa spirits into mortal champions, preparing a merciless storm behind Zul’Aman’s bronze gong."
      },
      {
        "id": "eastern-groves-nalorakk-akilzon",
        "eraLabel": "Chapter 2 · Bear & Eagle Shrines",
        "title": "Nalorakk & Akil’zon of the Skies",
        "placeName": "Zul’Aman",
        "placeId": "zulaman-tbc",
        "route": "#retail/era/burning-crusade/zulaman-tbc",
        "floor": 1,
        "bossFocus": [
          "Nalorakk",
          "Akil’zon"
        ],
        "audio": "/src/audio-tours/raid-zulaman-eastern-groves-nalorakk-akilzon.mp3",
        "narration": "Striking the entrance gong starts a frantic race through torchlit timber forts to rescue captive scouts before the Amani ritual claims them. Charging down the terraced eastern hill stands Nalorakk, avatar of the Bear loa, who alternates between armored troll champion and a snarling juggernaut of rending claws and deafening roars. High atop a jagged cliffside aerie across the gorge waits Akil’zon, vessel of the Eagle loa, summoning swooping flocks and crackling electrical storms that force raiders to huddle beneath a single lifted ally to survive the lightning. Breaking both shrines silences the outer hills and shakes the Amani war drums.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Nalorakk",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Akil’zon",
            "floor": 1
          }
        ],
        "expansion": "burning-crusade"
      },
      {
        "id": "hatchery-janalai-dragonhawk",
        "eraLabel": "Chapter 3 · The Fiery Hatchery",
        "title": "Jan’alai, Avatar of the Dragonhawk",
        "placeName": "Zul’Aman",
        "placeId": "zulaman-tbc",
        "route": "#retail/era/burning-crusade/zulaman-tbc",
        "floor": 1,
        "bossFocus": [
          "Jan’alai"
        ],
        "audio": "/src/audio-tours/raid-zulaman-hatchery-janalai-dragonhawk.mp3",
        "narration": "Beneath a blazing canopy of golden banners stretches the central hatchery pavilion, lined with rows of glowing dragonhawk eggs. Commanding this scorching arena stands Jan’alai, avatar of the Dragonhawk loa, who sweeps the stone platform with cones of searing flame breath and carpets of explosive fire bombs that leave scarcely a safe step. Throughout the clash, Jan’alai dispatches frantic hatchers toward the egg nests on either flank; if left unchecked, dozens of screeching hatchlings flood the courtyard in blinding fire. Managing the brood while enduring his blistering inferno breaks the third pillar of Amani power.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Jan’alai",
            "floor": 1
          }
        ],
        "expansion": "burning-crusade"
      },
      {
        "id": "northern-temple-halazzi-lynx",
        "eraLabel": "Chapter 4 · The Lynx Temple",
        "title": "Halazzi, Avatar of the Lynx",
        "placeName": "Zul’Aman",
        "placeId": "zulaman-tbc",
        "route": "#retail/era/burning-crusade/zulaman-tbc",
        "floor": 1,
        "bossFocus": [
          "Halazzi"
        ],
        "audio": "/src/audio-tours/raid-zulaman-northern-temple-halazzi-lynx.mp3",
        "narration": "Across a shallow river crossed by stone bridges sits the moss-stained shrine of the forest’s deadliest stalker. Pacing between shadowed pillars awaits Halazzi, avatar of the Lynx loa, a ferocious warrior whose blinding saber slashes test even the sturdiest shields. Yet Halazzi’s true danger reveals itself mid-battle, when the bound loa rips free of his body as a glowing spectral lynx, fighting beside its troll host while crackling lightning totems surge across the temple floor. Only by forcing the wild spirit back into its vessel and defeating both halves together can heroes open the great sealed gate to Zul’Aman’s inner temple.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Halazzi",
            "floor": 1
          }
        ],
        "expansion": "burning-crusade"
      },
      {
        "id": "temple-courtyard-malacrass",
        "eraLabel": "Chapter 5 · The Witch Doctor’s Plaza",
        "title": "Hex Lord Malacrass & the Stolen Souls",
        "placeName": "Zul’Aman",
        "placeId": "zulaman-tbc",
        "route": "#retail/era/burning-crusade/zulaman-tbc",
        "floor": 1,
        "bossFocus": [
          "Hex Lord Malacrass"
        ],
        "audio": "/src/audio-tours/raid-zulaman-temple-courtyard-malacrass.mp3",
        "narration": "Beyond the massive carved archway waits the dark architect behind the Amani’s desperate metamorphosis. Surrounded by four bound minions stands Hex Lord Malacrass, the brilliant and merciless witch doctor who devised the ritual to force wild forest gods into mortal troll flesh. In battle, Malacrass unleashes waves of draining spirit bolts before reaching directly into the souls of invading champions, stealing their own class abilities, casting paladin consecration, mage frostbolts, or warrior whirlwinds right back into their faces. Overthrowing the Hex Lord shatters his dark sorcery and leaves only the grand sanctuary staircase ahead.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Hex Lord Malacrass",
            "floor": 1
          }
        ],
        "expansion": "burning-crusade"
      },
      {
        "id": "sanctum-of-the-warlord-zuljin",
        "eraLabel": "Chapter 6 · Sanctum of the Warlord",
        "title": "Zul’jin, Undying Voice of the Amani",
        "placeName": "Zul’Aman",
        "placeId": "zulaman-tbc",
        "route": "#retail/era/burning-crusade/zulaman-tbc",
        "floor": 1,
        "bossFocus": [
          "Zul’jin"
        ],
        "audio": "/src/audio-tours/raid-zulaman-sanctum-of-the-warlord-zuljin.mp3",
        "narration": "At the heart of the great ziggurat, framed by burning braziers and carved troll masks, waits a living legend of the Second War. Zul’jin, missing the eye and arm he sacrificed to escape elven captivity, refuses to bow to Alliance or Horde alike, declaring that the Amani never give up and never forget. As his battle rages, Zul’jin channels all four bound loa in terrifying succession: shifting from axe-hurling warlord into the unstoppable Bear, the cyclone-summoning Eagle, the claw-raking Lynx, and finally the fire-pillar Dragonhawk. When the fierce chieftain falls at last, his defiance echoes across the Ghostlands as a haunting reminder of a people’s unbroken pride.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Zul’jin",
            "floor": 1
          }
        ],
        "expansion": "burning-crusade"
      }
    ]
  },
  {
    "id": "raid-gruuls-lair",
    "category": "raid-chronicle",
    "raidId": "gruuls-lair",
    "expansion": "burning-crusade",
    "title": "Gruul’s Lair: The Dragonkiller’s Cavern",
    "voiceKey": "arkadius",
    "theme": "/src/audio-tours/themes/shattered-outland.mp3",
    "regionLabel": "Outland · Blade’s Edge Mountains",
    "durationLabel": "~2.5 min · 3 chapters",
    "summary": "Enter the jagged mountain cavern of Blade’s Edge Mountains to challenge High King Maulgar’s ogre council and the colossal gronn overlord Gruul the Dragonkiller.",
    "stops": [
      {
        "id": "blades-edge-dragon-spines",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "Spines of the Black Dragonflight",
        "placeName": "Blade’s Edge Mountains",
        "placeId": "blades-edge-mountains",
        "route": "#retail/outland/blades-edge-mountains",
        "audio": "/src/audio-tours/raid-gruuls-lair-blades-edge-dragon-spines.mp3",
        "narration": "Gruul’s Lair: The Dragonkiller’s Cavern, an audio tour by WoWCosmos. Across the razor-sharp crags of Blade’s Edge Mountains, the skeletal husks of black dragons still hang impaled upon towering rock spires. They are the grim trophies of Gruul the Dragonkiller, ancient patriarch of the one-eyed gronn who once battled Deathwing himself to protect his mountain domain. Worshiped as a living god by the brutal Bladespire and Bloodmaul ogres, Gruul now sits deep inside his stone cavern, crushing every outsider who dares challenge his savage supremacy over Outland’s northern peaks."
      },
      {
        "id": "ogre-council-high-king-maulgar",
        "eraLabel": "Chapter 2 · The Outer Hall",
        "title": "High King Maulgar & His Ogre Council",
        "placeName": "Gruul’s Lair",
        "placeId": "gruuls-lair",
        "route": "#retail/gruuls-lair",
        "floor": 1,
        "bossFocus": [
          "High King Maulgar"
        ],
        "audio": "/src/audio-tours/raid-gruuls-lair-ogre-council-high-king-maulgar.mp3",
        "narration": "Before anyone can disturb the Dragonkiller’s slumber, they must break his most fanatical ogre retainers. Towering inside the wide entrance grotto stands High King Maulgar, flanked by four eccentric ogre specialists: the fire-hurling Krosh Firehand, the felhunter-summoning Olm, the healing priest Blindeye the Seer, and the polymorphing shaman Kiggler the Crazed. Overcoming Maulgar’s chaotic brawl requires mages to steal ogre shields and warlocks to enslave demons on the fly before cutting down the giant warlord’s spinning steel. Only then does the heavy portcullis grind open into Gruul’s inner chamber.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "High King Maulgar",
            "floor": 1
          }
        ]
      },
      {
        "id": "inner-cavern-gruul-dragonkiller",
        "eraLabel": "Chapter 3 · The Dragonkiller’s Pit",
        "title": "Gruul the Dragonkiller’s Shattering Stomp",
        "placeName": "Gruul’s Lair",
        "placeId": "gruuls-lair",
        "route": "#retail/gruuls-lair",
        "floor": 1,
        "bossFocus": [
          "Gruul the Dragonkiller"
        ],
        "audio": "/src/audio-tours/raid-gruuls-lair-inner-cavern-gruul-dragonkiller.mp3",
        "narration": "Inside the cavernous amphitheater rises a titan of living rock and muscle whose massive silhouette fills the cavern ceiling. Gruul the Dragonkiller grows larger and deadlier with every passing minute, shaking loose crushing cave-ins while launching every hero across the floor with his seismic Ground Slam. Moments later, his deafening Shatter turns anyone standing too close to an ally into flying fragments of petrified stone. Enduring his escalating fury until the colossal gronn finally topples breaks the ogre tyranny over Blade’s Edge and claims one of Outland’s fiercest legends.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Gruul the Dragonkiller",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-magtheridons-lair",
    "category": "raid-chronicle",
    "raidId": "magtheridons-lair",
    "expansion": "burning-crusade",
    "title": "Magtheridon’s Lair: Chains Beneath Hellfire",
    "voiceKey": "arkadius",
    "theme": "/src/audio-tours/themes/raid-hellfire-citadel.mp3",
    "regionLabel": "Outland · Hellfire Peninsula",
    "durationLabel": "~2.5 min · 3 chapters",
    "summary": "Descend into the subterranean dungeon beneath Hellfire Citadel where Illidan imprisoned Outland’s former pit-lord ruler Magtheridon to harvest fel blood for his armies.",
    "stops": [
      {
        "id": "hellfire-citadel-blood-furnace-depths",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Fallen Lord of Outland",
        "placeName": "Hellfire Peninsula",
        "placeId": "hellfire-peninsula",
        "route": "#retail/outland/hellfire-peninsula",
        "audio": "/src/audio-tours/raid-magtheridons-lair-hellfire-citadel-blood-furnace-depths.mp3",
        "narration": "Magtheridon’s Lair: Chains Beneath Hellfire, an audio tour by WoWCosmos. Before Illidan Stormrage ever claimed the Black Temple, Outland belonged to Magtheridon, a brutal pit lord who rallied surviving Legion remnants inside the scarred crimson walls of Hellfire Citadel. When Illidan, Kael’thas, and Lady Vashj overthrew him, they did not kill the demon. Instead, they dragged Magtheridon down into a hidden iron dungeon beneath the citadel, binding him in arcane shackles to endlessly drain his corrupted blood and forge a savage army of red-skinned Fel Orcs."
      },
      {
        "id": "prison-chamber-hellfire-channelers",
        "eraLabel": "Chapter 2 · The Binding Ritual",
        "title": "The Hellfire Channelers & the Five Cubes",
        "placeName": "Magtheridon’s Lair",
        "placeId": "magtheridons-lair",
        "route": "#retail/magtheridons-lair",
        "floor": 1,
        "bossFocus": [
          "Magtheridon"
        ],
        "audio": "/src/audio-tours/raid-magtheridons-lair-prison-chamber-hellfire-channelers.mp3",
        "narration": "Stepping inside the smoky iron vault reveals the colossal pit lord suspended in glowing emerald chains at the center of five humming Manticron Cubes. Surrounding Magtheridon stand five fanatical Hellfire Channelers pouring dark energy into his bonds while summoning blazing abyssals and shadowy bolts across the circular floor. Heroes must strike down the channelers quickly before their fallen magic awakens the captive titan early, all while organizing five coordinated pairs ready to channel the glowing cubes the instant the pit lord snaps his shackles free.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Magtheridon",
            "floor": 1
          }
        ]
      },
      {
        "id": "shattered-vault-magtheridon",
        "eraLabel": "Chapter 3 · The Pit Lord Unbound",
        "title": "Magtheridon’s Blast Nova & Collapsing Ceiling",
        "placeName": "Magtheridon’s Lair",
        "placeId": "magtheridons-lair",
        "route": "#retail/magtheridons-lair",
        "floor": 1,
        "bossFocus": [
          "Magtheridon"
        ],
        "audio": "/src/audio-tours/raid-magtheridons-lair-shattered-vault-magtheridon.mp3",
        "narration": "With a roar that shakes Hellfire Peninsula to its roots, Magtheridon tears loose from his chains and sweeps his massive glaive through the chamber. Whenever the pit lord gathers scorching fel fire for his devastating Blast Nova, five brave clickers must channel every Manticron Cube in unison to briefly re-bind the demon and extinguish the flame. Near death, Magtheridon brings the very ceiling of his prison crashing down in flaming rubble, demanding nerves of steel until the fallen lord of Outland finally collapses and Hellfire’s fel-blood harvest ends forever.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Magtheridon",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-naxxramas",
    "category": "raid-chronicle",
    "raidId": "naxxramas",
    "expansion": "wrath",
    "title": "Naxxramas: The Floating Necropolis",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/raid-naxxramas.mp3",
    "regionLabel": "Northrend · Dragonblight",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Ascend into Kel’Thuzad’s dread citadel hovering above Dragonblight, exploring the Arachnid, Plague, Military, and Construct Quarters before confronting Sapphiron and the Archlich himself.",
    "stops": [
      {
        "id": "dragonblight-dread-citadel",
        "eraLabel": "Chapter 1 · Shadow Over Wintergarde",
        "title": "The Return of the Dread Necropolis",
        "placeName": "Dragonblight",
        "placeId": "dragonblight",
        "route": "#retail/northrend/dragonblight",
        "audio": "/src/audio-tours/raid-naxxramas-dragonblight-dread-citadel.mp3",
        "narration": "Naxxramas: The Floating Necropolis, an audio tour by WoWCosmos. Once this titanic ziggurat drifted over the blighted pines of the Eastern Plaguelands, raining terror upon Lordaeron’s survivors until bold champions shattered its garrison and carried away Kel’Thuzad’s phylactery. Yet treachery within the Argent Dawn handed that cursed relic back to the Lich King. Rebuilt and summoned north to Dragonblight, Naxxramas now hangs like a dark thunderhead over Wintergarde Keep, laying siege to the Alliance outpost below. From its four sinister wings spill spiders, plague, death knights, and stitched abominations, all orchestrated by the Lich King’s most devoted lieutenant."
      },
      {
        "id": "arachnid-quarter-anubrekhan-maexxna",
        "eraLabel": "Chapter 2 · The Arachnid Quarter",
        "title": "Anub’Rekhan, Faerlina & Maexxna’s Web",
        "placeName": "Naxxramas",
        "placeId": "naxxramas",
        "route": "#retail/naxxramas",
        "floor": 2,
        "bossFocus": [
          "Anub’Rekhan",
          "Grand Widow Faerlina",
          "Maexxna"
        ],
        "audio": "/src/audio-tours/raid-naxxramas-arachnid-quarter-anubrekhan-maexxna.mp3",
        "narration": "Drifting webs choke the vaulted ceiling of the Arachnid Quarter, home to the Scourge’s enslaved nerubians and venomous broods. First to bar the way is Anub’Rekhan, once one of Azjol-Nerub’s mightiest crypt lords, raised against his will to guard the threshold with locust swarms that drain life from the unwary. Beyond his hall kneels Grand Widow Faerlina, high botanist of the Cult of the Damned, who brews paralytic poisons from spider venom and whips acolytes into suicidal frenzy. At the quarter’s silken core lurks Maexxna, a colossal broodmother plucked from Northrend’s deepest caverns, wrapping helpless heroes in sticky cocoons to feed her skittering young.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Anub'Rekhan",
            "floor": 2
          },
          {
            "sentence": 2,
            "boss": "Grand Widow Faerlina",
            "floor": 2
          },
          {
            "sentence": 3,
            "boss": "Maexxna",
            "floor": 2
          }
        ]
      },
      {
        "id": "plague-quarter-noth-heigan-loatheb",
        "eraLabel": "Chapter 3 · The Plague Quarter",
        "title": "Noth, Heigan’s Safety Dance & Loatheb",
        "placeName": "Naxxramas",
        "placeId": "naxxramas",
        "route": "#retail/naxxramas",
        "floor": 4,
        "bossFocus": [
          "Noth the Plaguebringer",
          "Heigan the Unclean",
          "Loatheb"
        ],
        "audio": "/src/audio-tours/raid-naxxramas-plague-quarter-noth-heigan-loatheb.mp3",
        "narration": "Sickly green fumes billow through the Plague Quarter, where the Scourge’s grandest alchemists refined the blight that broke Lordaeron. Noth the Plaguebringer, a former mage of Dalaran who heard the Lich King’s call and abandoned conscience for forbidden power, commands legions of risen skeletons from his balcony. Deeper inside waits Heigan the Unclean, architect of the plague cauldrons, whose eruption chambers force intruders into a frantic, rhythmic footwork dance across geysers of lethal bile. At the wing’s rotting heart towers Loatheb, a grotesque fungal bog beast warped by dark necromancy whose choking aura seals away healing prayers for agonizing seconds at a time.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "Noth the Plaguebringer",
            "floor": 4
          },
          {
            "sentence": 2,
            "boss": "Heigan the Unclean",
            "floor": 4
          },
          {
            "sentence": 3,
            "boss": "Loatheb",
            "floor": 4
          }
        ]
      },
      {
        "id": "military-quarter-four-horsemen",
        "eraLabel": "Chapter 4 · The Military Quarter",
        "title": "Razuvious, Gothik & the Four Horsemen",
        "placeName": "Naxxramas",
        "placeId": "naxxramas",
        "route": "#retail/naxxramas",
        "floor": 3,
        "bossFocus": [
          "Instructor Razuvious",
          "Gothik the Harvester",
          "The Four Horsemen"
        ],
        "audio": "/src/audio-tours/raid-naxxramas-military-quarter-four-horsemen.mp3",
        "narration": "Steel rings against bone in the Military Quarter, the brutal training ground of the Lich King’s elite death knights. Instructor Razuvious swings a runeblade so devastating that mortal shields splinter at a touch, forcing priests to seize control of his own understudies to weather his blows. Beyond the arena lurks Gothik the Harvester, a cold necromancer who splits raiders across a gated chamber of living and dead until his spectral armies overwhelm the weak. At the sanctum’s altar ride the Four Horsemen: Lady Blaumeux, Thane Korth’azz, Baron Rivendare, and Sir Zeliek, a tragic paladin whose mind remains pure in the Light even as the Lich King forces his body to strike.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Instructor Razuvious",
            "floor": 3
          },
          {
            "sentence": 2,
            "boss": "Gothik the Harvester",
            "floor": 3
          },
          {
            "sentence": 3,
            "boss": "The Four Horsemen",
            "floor": 3
          }
        ]
      },
      {
        "id": "construct-quarter-patchwerk-thaddius",
        "eraLabel": "Chapter 5 · The Construct Quarter",
        "title": "Patchwerk, Grobbulus, Gluth & Thaddius",
        "placeName": "Naxxramas",
        "placeId": "naxxramas",
        "route": "#retail/naxxramas",
        "floor": 1,
        "bossFocus": [
          "Patchwerk",
          "Grobbulus",
          "Gluth",
          "Thaddius"
        ],
        "audio": "/src/audio-tours/raid-naxxramas-construct-quarter-patchwerk-thaddius.mp3",
        "narration": "No wing of Naxxramas is more grisly than the Construct Quarter, where slime-filled vats churn beneath crackling Tesla coils. Lumbering along the green canal comes Patchwerk, Kel’Thuzad’s childlike avatar of war, eager to play as his colossal cleavers deliver hateful strikes that test the sturdiest armor. Past him stalks Grobbulus, a flesh giant injecting mutagenic slime into the living, and Gluth, a ravenous plague hound kept hungry on endless zombies. In the highest laboratory stands Thaddius, stitched from the screaming souls of innocent women and children; when his crackling polarity charges finally fail, their quiet whispered thanks lingers long after the storm fades.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Patchwerk",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Grobbulus",
            "floor": 1
          },
          {
            "sentence": 2,
            "match": "Gluth",
            "boss": "Gluth",
            "floor": 1
          },
          {
            "sentence": 3,
            "boss": "Thaddius",
            "floor": 1
          }
        ]
      },
      {
        "id": "sapphiron-kelthuzad-frostwyrm-lair",
        "eraLabel": "Chapter 6 · The Upper Necropolis",
        "title": "Sapphiron & the Throne of Kel’Thuzad",
        "placeName": "Naxxramas",
        "placeId": "naxxramas",
        "route": "#retail/naxxramas",
        "floor": 6,
        "bossFocus": [
          "Sapphiron",
          "Kel’Thuzad"
        ],
        "audio": "/src/audio-tours/raid-naxxramas-sapphiron-kelthuzad-frostwyrm-lair.mp3",
        "narration": "With all four wings silenced, the central teleportation sigil lifts champions into the Upper Necropolis. In the frozen hall of the Frostwyrm Lair awakens Sapphiron, once a loyal servant of Malygos slain by Arthas during his march to Icecrown and raised as a terrifying skeletal wyrm whose frost bombs force heroes to huddle behind frozen comrades for shelter. Beyond the icy archway waits Kel’Thuzad himself, the brilliant Kirin Tor archmage who traded humanity for immortality and summoned Archimonde to Azeroth. Commanding skeletal minions, frost blasts, and shadowed fissures with icy poise, the Archlich falls at last, clearing the road toward Icecrown Citadel.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 6
          },
          {
            "sentence": 1,
            "boss": "Sapphiron",
            "floor": 6
          },
          {
            "sentence": 2,
            "boss": "Kel'Thuzad",
            "floor": 6
          }
        ]
      }
    ]
  },
  {
    "id": "raid-ulduar",
    "category": "raid-chronicle",
    "raidId": "ulduar",
    "expansion": "wrath",
    "title": "Ulduar: Prison of the Fiend of a Thousand Faces",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-ulduar.mp3",
    "regionLabel": "Northrend · The Storm Peaks",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Breach the Titan fortress of Ulduar in the Storm Peaks, liberating the fallen Keepers Hodir, Thorim, Freya, and Mimiron before descending to face Yogg-Saron and Algalon the Observer.",
    "stops": [
      {
        "id": "storm-peaks-titan-citadel",
        "eraLabel": "Chapter 1 · Roof of the World",
        "title": "Brann’s Discovery in the Storm Peaks",
        "placeName": "The Storm Peaks",
        "placeId": "the-storm-peaks",
        "route": "#retail/northrend/the-storm-peaks",
        "audio": "/src/audio-tours/raid-ulduar-storm-peaks-titan-citadel.mp3",
        "narration": "Ulduar: Prison of the Fiend of a Thousand Faces, an audio tour by WoWCosmos. Carved directly into the glacial spires of the Storm Peaks, Ulduar was built by the Titans not as a palace, but as an impregnable vault. Deep beneath its gilded halls they chained Yogg-Saron, the Old God of Death, leaving mighty Keepers to watch over the prison for eternity. Yet millennia of whispers corroded the prime designate Loken, who betrayed his brethren and plunged the citadel into madness. When explorer Brann Bronzebeard returned from its gates pale with dread, Kirin Tor mages and Argent champions realized that if Ulduar’s locks broke, Azeroth itself would be re-originated into ash."
      },
      {
        "id": "siege-courtyard-leviathan-deconstructor",
        "eraLabel": "Chapter 2 · The Siege of Ulduar",
        "title": "Flame Leviathan, Ignis, Razorscale & XT-002",
        "placeName": "Ulduar",
        "placeId": "ulduar",
        "route": "#retail/ulduar",
        "floor": 1,
        "bossFocus": [
          "Flame Leviathan",
          "Ignis the Furnace Master",
          "Razorscale",
          "XT-002 Deconstructor"
        ],
        "audio": "/src/audio-tours/raid-ulduar-siege-courtyard-leviathan-deconstructor.mp3",
        "narration": "The assault opens in roaring iron and thunder as champions pilot armored siege engines down the snow-swept avenue to topple Flame Leviathan, Mimiron’s automated war tank. Inside the outer foundry, Ignis the Furnace Master stokes molten vats to forge iron armies for Loken, while overhead screeches Razorscale, once the proud blue proto-drake Veranus, tortured and plated in steel by iron dwarves. Blocking the great bronze doors stands XT-002 Deconstructor, a colossal mechanical giant built by Mimiron with the chillingly cheerful voice of a spoiled child, smashing scrapbots and unleashing tantrums of seismic shockwaves until his exposed heart shatters.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Flame Leviathan",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Ignis the Furnace Master",
            "floor": 1
          },
          {
            "sentence": 1,
            "match": "Razorscale",
            "boss": "Razorscale",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "XT-002 Deconstructor",
            "floor": 1
          }
        ]
      },
      {
        "id": "antechamber-iron-council-kologarn",
        "eraLabel": "Chapter 3 · The Antechamber",
        "title": "The Assembly of Iron, Kologarn & Auriaya",
        "placeName": "Ulduar",
        "placeId": "ulduar",
        "route": "#retail/ulduar",
        "floor": 2,
        "bossFocus": [
          "The Assembly of Iron",
          "Kologarn",
          "Auriaya"
        ],
        "audio": "/src/audio-tours/raid-ulduar-antechamber-iron-council-kologarn.mp3",
        "narration": "Beyond the shattered bronze doors opens the majestic Antechamber of Ulduar, vaulted with starlit stone. Here waits the Assembly of Iron: Steelbreaker the vrykul, Runemaster Molgeim, and Stormcaller Brundir, champions of Loken’s metallic host who grow fiercer each time a comrade falls. Bridging the abyss beyond towers Kologarn, a gargantuan stone guardian spanning the shattered walkway like a living colossus whose severed arms rain rubble across the bridge. Past his fallen bulk stalks Auriaya, the archivist’s sentinel driven feral by whispers, prowling the sunlit promenade beside her spectral panthers to guard the approach to the Four Keepers.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "The Assembly of Iron",
            "floor": 2
          },
          {
            "sentence": 2,
            "boss": "Kologarn",
            "floor": 2
          },
          {
            "sentence": 3,
            "boss": "Auriaya",
            "floor": 3
          }
        ]
      },
      {
        "id": "four-keepers-hodir-thorim-freya-mimiron",
        "eraLabel": "Chapter 4 · The Inner Sanctum",
        "title": "Liberating Hodir, Thorim, Freya & Mimiron",
        "placeName": "Ulduar",
        "placeId": "ulduar",
        "route": "#retail/ulduar",
        "floor": 3,
        "bossFocus": [
          "Hodir",
          "Thorim",
          "Freya",
          "Mimiron"
        ],
        "audio": "/src/audio-tours/raid-ulduar-four-keepers-hodir-thorim-freya-mimiron.mp3",
        "narration": "To break Yogg-Saron’s grip, champions must fight their way through four mythic wings and snap the madness binding Ulduar’s Keepers. In the Halls of Winter, Hodir freezes allies solid until bonfires thaw his icy grip. In the arena of the Storm, Thorim broods over the murder of his wife Sif until heroes shatter Loken’s illusion and restore his thunderous honor. Beneath the sunlit dome of the Conservatory of Life, Freya nurtures ancient elders until her sorrow clears. And deep in the Spark of Imagination, the eccentric gnome-sized genius Mimiron pilots his three-part V-07-TR-0N war machine until defeat wakes him from the Old God’s spell.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Hodir",
            "floor": 3
          },
          {
            "sentence": 2,
            "boss": "Thorim",
            "floor": 3
          },
          {
            "sentence": 3,
            "boss": "Freya",
            "floor": 3
          },
          {
            "sentence": 4,
            "boss": "Mimiron",
            "floor": 5
          }
        ]
      },
      {
        "id": "vezax-yogg-saron-prison",
        "eraLabel": "Chapter 5 · The Prison of Yogg-Saron",
        "title": "General Vezax & Yogg-Saron’s Thousand Maws",
        "placeName": "Ulduar",
        "placeId": "ulduar",
        "route": "#retail/ulduar",
        "floor": 4,
        "bossFocus": [
          "General Vezax",
          "Yogg-Saron"
        ],
        "audio": "/src/audio-tours/raid-ulduar-vezax-yogg-saron-prison.mp3",
        "narration": "Down the dark descent lined with black saronite lies the choked sanctuary of General Vezax, a faceless monstrosity so steeped in void magic that mana itself refuses to flow in his presence. Beyond his corpse waits the Prison of Yogg-Saron. First cloaked as the fair vrykul guide Sara, the Old God drops its mask and erupts in a writhing mountain of fanged maws. Portals drag mortal minds into Yogg-Saron’s brain, showing terrifying visions of the Dragon Soul’s forging, King Llane’s assassination, and Bolvar’s torment in Icecrown. Aided by the freed Keepers, heroes pierce the Old God’s mind and silence its chorus of despair.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "General Vezax",
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "Yogg-Saron",
            "floor": 4
          }
        ]
      },
      {
        "id": "algalon-observer-celestial-planetarium",
        "eraLabel": "Chapter 6 · The Celestial Planetarium",
        "title": "Algalon the Observer & Reply-Code Alpha",
        "placeName": "Ulduar",
        "placeId": "ulduar",
        "route": "#retail/ulduar",
        "floor": 2,
        "bossFocus": [
          "Algalon the Observer"
        ],
        "audio": "/src/audio-tours/raid-ulduar-algalon-observer-celestial-planetarium.mp3",
        "narration": "Yet Loken’s death triggered a failsafe far colder than any Old God. Inside the Celestial Planetarium, an ethereal constellar woven from living starlight descends to inspect Azeroth: Algalon the Observer. Finding the world’s Titan defenses compromised, Algalon prepares to transmit Reply-Code Omega, summoning cosmic fire to wipe all life clean and begin anew. Amid collapsing stars, black holes, and constellations, mortals battle for a single desperate hour not with hatred, but with sheer defiance. Humbled at last, Algalon marvels at imperfect beings who refuse to surrender to cold mathematics, entrusting heroes with Reply-Code Alpha to spare Azeroth from the stars’ judgment.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Algalon the Observer",
            "floor": 2
          }
        ]
      }
    ]
  },
  {
    "id": "raid-icecrown-citadel",
    "category": "raid-chronicle",
    "raidId": "icecrown-citadel",
    "expansion": "wrath",
    "title": "Icecrown Citadel: Siege of the Frozen Throne",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/raid-icecrown-citadel.mp3",
    "regionLabel": "Northrend · Icecrown",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Storm the saronite spire of Icecrown Citadel from Lord Marrowgar and Deathbringer Saurfang through Putricide’s Plagueworks, Blood-Queen Lana’thel, and Sindragosa to the Lich King atop the Frozen Throne.",
    "stops": [
      {
        "id": "icecrown-ashen-verdict",
        "eraLabel": "Chapter 1 · Before the Saronite Gates",
        "title": "The Ashen Verdict & the Spire of Sorrow",
        "placeName": "Icecrown",
        "placeId": "icecrown",
        "route": "#retail/northrend/icecrown",
        "audio": "/src/audio-tours/raid-icecrown-citadel-icecrown-ashen-verdict.mp3",
        "narration": "Icecrown Citadel: Siege of the Frozen Throne, an audio tour by WoWCosmos. Rising like a jagged crown of black saronite above the frozen glacier of Icecrown stands the fortress forged from the blood of an Old God and the ambition of a fallen prince. After the betrayal at the Wrathgate and the bloody trials of the Argent Tournament, Highlord Tirion Fordring united his Argent Crusade with Darion Mograine’s Knights of the Ebon Blade to form the Ashen Verdict. While battering rams thundered against the lower gates, everyone knew the grim secret waiting at the summit: Arthas Menethil, the Lich King, had been drawing Azeroth’s greatest champions straight into his trap."
      },
      {
        "id": "lower-spire-marrowgar-saurfang",
        "eraLabel": "Chapter 2 · The Lower Spire & Ramparts",
        "title": "Marrowgar, Lady Deathwhisper & Deathbringer Saurfang",
        "placeName": "Icecrown Citadel",
        "placeId": "icecrown-citadel",
        "route": "#retail/icecrown-citadel",
        "floor": 1,
        "bossFocus": [
          "Lord Marrowgar",
          "Lady Deathwhisper",
          "Icecrown Gunship Battle",
          "Deathbringer Saurfang"
        ],
        "audio": "/src/audio-tours/raid-icecrown-citadel-lower-spire-marrowgar-saurfang.mp3",
        "narration": "Inside the Light’s Hammer courtyard shrieks Lord Marrowgar, a towering horror fused from a thousand tortured bones spinning in a cyclone of blades. Beyond him preaches Lady Deathwhisper, overseer of the Cult of the Damned, defending her faith in undeath with fanatical fervor. High on the snowy ramparts, Alliance and Horde airships collide in a furious gunship duel before the bitterest reunion of the war awaits at the Rise: Deathbringer Saurfang. Once Dranosh, the proud son of Varok Saurfang slain at the Wrathgate, he now serves as the Lich King’s mightiest death knight. When he falls, his grieving father steps forward to claim his boy’s broken body.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Lord Marrowgar",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Lady Deathwhisper",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Icecrown Gunship Battle",
            "floor": 2
          },
          {
            "sentence": 2,
            "match": "Deathbringer Saurfang",
            "boss": "Deathbringer Saurfang",
            "floor": 3
          }
        ]
      },
      {
        "id": "plagueworks-festergut-rotface-putricide",
        "eraLabel": "Chapter 3 · The Plagueworks",
        "title": "Festergut, Rotface & Professor Putricide",
        "placeName": "Icecrown Citadel",
        "placeId": "icecrown-citadel",
        "route": "#retail/icecrown-citadel",
        "floor": 5,
        "bossFocus": [
          "Festergut",
          "Rotface",
          "Professor Putricide"
        ],
        "audio": "/src/audio-tours/raid-icecrown-citadel-plagueworks-festergut-rotface-putricide.mp3",
        "narration": "Climbing into the Upper Reaches, champions enter the reeking laboratories of the Plagueworks. Here the gleefully deranged alchemist Professor Putricide dotes over his prized stitched monstrosities like beloved pets. In one wing coughs Festergut, bloated with lethal spore gas that chokes the air; across the hall giggles Rotface, oozing volatile slime that merges into towering horrors. When both creations perish, Putricide shouts his famous cry of good news and storms into battle himself, hurling choking gas flasks and mutating into a hulking abomination to protect the blight that nearly ended Azeroth.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 5
          },
          {
            "sentence": 1,
            "boss": "Professor Putricide",
            "floor": 5
          },
          {
            "sentence": 2,
            "boss": "Festergut",
            "floor": 5
          },
          {
            "sentence": 2,
            "match": "Rotface",
            "boss": "Rotface",
            "floor": 5
          },
          {
            "sentence": 3,
            "boss": "Professor Putricide",
            "floor": 5
          }
        ]
      },
      {
        "id": "crimson-hall-blood-princes-lanathel",
        "eraLabel": "Chapter 4 · The Crimson Hall",
        "title": "The Blood Princes & Blood-Queen Lana’thel",
        "placeName": "Icecrown Citadel",
        "placeId": "icecrown-citadel",
        "route": "#retail/icecrown-citadel",
        "floor": 5,
        "bossFocus": [
          "Blood Prince Council",
          "Blood-Queen Lana’thel"
        ],
        "audio": "/src/audio-tours/raid-icecrown-citadel-crimson-hall-blood-princes-lanathel.mp3",
        "narration": "Velvet drapes and ruby chandeliers glow with sinister elegance inside the Crimson Hall, seat of the vampiric San’layn. Raised from the high-born blood elves who fell beside Kael’thas during the ill-fated assault on Icecrown years earlier, Princes Valanar, Keleseth, and Taldaram share a single pulsing orb of dark invocation across the marble floor. Ascending to the upper balcony reveals their sovereign, Blood-Queen Lana’thel, once a noble wielder of the legendary blade Quel’Delar. Driven mad by endless blood-thirst after the Lich King shattered her sword and raised her, she spreads her crimson bite through the raid until heroes must choose between feeding their curse or succumbing to her will.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 5
          },
          {
            "sentence": 1,
            "boss": "Blood Prince Council",
            "floor": 5
          },
          {
            "sentence": 2,
            "boss": "Blood-Queen Lana'thel",
            "floor": 6
          }
        ]
      },
      {
        "id": "frostwing-halls-valithria-sindragosa",
        "eraLabel": "Chapter 5 · Frostwing Halls",
        "title": "Valithria Dreamwalker & Sindragosa’s Fury",
        "placeName": "Icecrown Citadel",
        "placeId": "icecrown-citadel",
        "route": "#retail/icecrown-citadel",
        "floor": 5,
        "bossFocus": [
          "Valithria Dreamwalker",
          "Sindragosa"
        ],
        "audio": "/src/audio-tours/raid-icecrown-citadel-frostwing-halls-valithria-sindragosa.mp3",
        "narration": "In the jagged Frostwing Halls, the Scourge’s cruelty toward dragonkind stands fully laid bare. Chained in the center of a torture chamber lies Valithria Dreamwalker, a captive green dragon whom healers must mend back to full vigor through portals to the Emerald Dream while warriors hold back waves of undead tormentors. Stepping out onto the open glacial balcony awakens Sindragosa, Malygos’s beloved prime consort who perished in the Dragonblight ten millennia ago and was raised by Arthas with a single thrust of Frostmourne. Roaring that pathetic mortal magic betrays them, the colossal frost wyrm entombs heroes in crystal ice before crashing down from the howling gale.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 5
          },
          {
            "sentence": 1,
            "boss": "Valithria Dreamwalker",
            "floor": 5
          },
          {
            "sentence": 2,
            "boss": "Sindragosa",
            "floor": 4
          }
        ]
      },
      {
        "id": "frozen-throne-lich-king-fall",
        "eraLabel": "Chapter 6 · The Frozen Throne",
        "title": "No King Rules Forever: The Fall of Arthas",
        "placeName": "Icecrown Citadel",
        "placeId": "icecrown-citadel",
        "route": "#retail/icecrown-citadel",
        "floor": 7,
        "bossFocus": [
          "The Lich King"
        ],
        "audio": "/src/audio-tours/raid-icecrown-citadel-frozen-throne-lich-king-fall.mp3",
        "narration": "At the pinnacle of Icecrown Spire, beneath an endless cobalt storm, Arthas Menethil rises from the Frozen Throne. Encasing Tirion Fordring in a pillar of solid ice, the Lich King duels Azeroth’s finest across the crumbling platform, summoning Val’kyr, raging spirits, and necrotic plagues. At the climax, he unleashes Fury of Frostmourne, slaying every hero at once and revealing his chilling triumph: he meant to raise Azeroth’s greatest champions as his unstoppable Scourge commanders. In that darkest heartbeat, Tirion calls upon the Light for one final blessing, shattering Frostmourne in midair. As King Terenas’s spirit cradles his dying son and whispers that no king rules forever, Bolvar Fordragon takes up the Helm of Domination so the restless dead will never consume the world.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "The Lich King",
            "floor": 7
          }
        ]
      }
    ]
  },
  {
    "id": "raid-trial-of-the-crusader",
    "category": "raid-chronicle",
    "raidId": "trial-of-the-crusader",
    "expansion": "wrath",
    "title": "Trial of the Crusader: The Argent Coliseum",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/northrend-frozen-roof.mp3",
    "regionLabel": "Northrend · Icecrown",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Step onto the snow-dusted sands of Tirion Fordring’s Argent Coliseum in Icecrown, surviving Northrend’s deadliest beasts, a rogue eredar lord, rival faction champions, and the Lich King’s trap beneath the arena floor.",
    "stops": [
      {
        "id": "icecrown-argent-tournament",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "Tirion’s Crucible in the Shadow of Icecrown",
        "placeName": "Icecrown",
        "placeId": "icecrown",
        "route": "#retail/northrend/icecrown",
        "audio": "/src/audio-tours/raid-trial-of-the-crusader-icecrown-argent-tournament.mp3",
        "narration": "Trial of the Crusader: The Argent Coliseum, an audio tour by WoWCosmos. On the frozen northern rim of Icecrown, within sight of the Lich King’s obsidian spires, Highlord Tirion Fordring raised a grand circular pavilion of silver banners and warm braziers. Rather than throw tens of thousands of unblooded soldiers into the Scourge’s meat grinder, where every fallen hero merely swelled Arthas’s undead ranks, Tirion decreed a tournament to forge a small, unstoppable strike force. Yet beneath the roaring cheers of King Varian Wrynn and Warchief Thrall, bitter faction tensions simmered, and the Lich King himself watched patiently from the shadows for the perfect moment to strike."
      },
      {
        "id": "coliseum-sands-northrend-beasts",
        "eraLabel": "Chapter 2 · The First Trial",
        "title": "The Northrend Beasts of the Tundra",
        "placeName": "Trial of the Crusader",
        "placeId": "trial-of-the-crusader",
        "route": "#retail/trial-of-the-crusader",
        "floor": 1,
        "bossFocus": [
          "The Northrend Beasts"
        ],
        "audio": "/src/audio-tours/raid-trial-of-the-crusader-coliseum-sands-northrend-beasts.mp3",
        "narration": "As the iron portcullis groans open beneath the cheering stands, Tirion’s first test unleashes the fiercest apex predators ever captured in Northrend’s wilderness. The Northrend Beasts arrive in three relentless waves: first Gormok the Impaler, a towering magnataur lobbing fire-bombing snobolds into the crowd; next the twin jormungar worms Acidmaw and Dreadscale, burrowing through stone to spray burning bile and paralyzing poison; and finally Icehowl, a monstrous yeti who slams champions against the arena walls before charging blindly across the sand. Surviving this brutal gauntlet proves a warband’s discipline before the true chaos begins.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "The Northrend Beasts",
            "floor": 1
          }
        ]
      },
      {
        "id": "coliseum-summoning-lord-jaraxxus",
        "eraLabel": "Chapter 3 · The Summoning Gone Wrong",
        "title": "Trifling Gnome! Lord Jaraxxus Enters",
        "placeName": "Trial of the Crusader",
        "placeId": "trial-of-the-crusader",
        "route": "#retail/trial-of-the-crusader",
        "floor": 1,
        "bossFocus": [
          "Lord Jaraxxus"
        ],
        "audio": "/src/audio-tours/raid-trial-of-the-crusader-coliseum-summoning-lord-jaraxxus.mp3",
        "narration": "For the second trial, the boastful gnome warlock Wilfred Fizzlebang steps proudly into the ring to conjure a simple doomguard for the crowd’s amusement. Instead, his reckless portal tears open far too wide and drags forth Lord Jaraxxus, a towering eredar lord of the Burning Legion who instantly incinerates his arrogant summoner with a mocking roar. Filling the arena with fel lightning, volcanic eruptions, and nether portals pouring out mistresses of pain, Jaraxxus turns Tirion’s carefully staged tournament into a sudden fight for survival. Slaying the unexpected demonic interloper leaves the entire coliseum stunned, and draws furious accusations from the royal box.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Lord Jaraxxus",
            "floor": 1
          }
        ]
      },
      {
        "id": "coliseum-rivalry-faction-champions",
        "eraLabel": "Chapter 4 · Blood & Banners",
        "title": "Champions of the Alliance & the Horde",
        "placeName": "Trial of the Crusader",
        "placeId": "trial-of-the-crusader",
        "route": "#retail/trial-of-the-crusader",
        "floor": 1,
        "bossFocus": [
          "Champions of the Alliance",
          "Champions of the Horde"
        ],
        "audio": "/src/audio-tours/raid-trial-of-the-crusader-coliseum-rivalry-faction-champions.mp3",
        "narration": "Shaken by the demonic breach and haunted by the recent betrayal at the Wrathgate, Garrosh Hellscream and Varian Wrynn erupt in bitter hostility before the entire tournament. To settle their pride, each leader sends their finest warriors onto the bloodstained sand. Horde raiders clash against Champions of the Alliance, a chaotic skirmish of knights, shadow priests, rogues, and healers fighting without predictable threat or mercy. Alliance squads face Champions of the Horde, matching steel and spell against relentless shamans, warlocks, and berserkers. Though Tirion’s voice rings out in sorrow over wasted blood, the brutal melee sharpens the survivors for the Scourge’s true champions.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Champions of the Alliance",
            "floor": 1
          },
          {
            "sentence": 3,
            "boss": "Champions of the Horde",
            "floor": 1
          }
        ]
      },
      {
        "id": "coliseum-twilight-twin-valkyr",
        "eraLabel": "Chapter 5 · Sisters of Light & Shadow",
        "title": "Fjola Lightbane & Eydis Darkbane",
        "placeName": "Trial of the Crusader",
        "placeId": "trial-of-the-crusader",
        "route": "#retail/trial-of-the-crusader",
        "floor": 1,
        "bossFocus": [
          "Twin Val'kyr"
        ],
        "audio": "/src/audio-tours/raid-trial-of-the-crusader-coliseum-twilight-twin-valkyr.mp3",
        "narration": "With faction blood cooled, Tirion unveils the tournament’s crowning scheduled challenge: two winged val’kyr maidens captured directly from the Lich King’s citadel. Descending in radiant contrast hover the Twin Val’kyr: Fjola Lightbane blazing with golden energy and Eydis Darkbane wreathed in choking shadow. Sharing a single life pool while flooding the coliseum with swirling orbs of light and dark, the sisters compel heroes to attune themselves to matching essences, absorbing opposing blasts before shattering their devastating twin pacts. Yet scarcely have the twins fallen when a chilling laugh freezes the stadium: the Lich King himself strides onto the sand and shatters the arena floor.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Twin Val'kyr",
            "floor": 1
          }
        ]
      },
      {
        "id": "icy-depths-anubarak",
        "eraLabel": "Chapter 6 · The Icy Depths",
        "title": "Anub’arak Beneath the Frozen Floor",
        "placeName": "Trial of the Crusader",
        "placeId": "trial-of-the-crusader",
        "route": "#retail/trial-of-the-crusader",
        "floor": 2,
        "bossFocus": [
          "Anub'arak"
        ],
        "audio": "/src/audio-tours/raid-trial-of-the-crusader-icy-depths-anubarak.mp3",
        "narration": "Plunging through the collapsed floor into a cavernous subterranean ruin of ancient Azjol-Nerub, heroes land ankle-deep in frigid water beneath jagged permafrost spheres. Rising from the cavern shadows clicks Anub’arak, the betrayed Traitor King of the nerubians, raised once more by the Lich King to turn Tirion’s tournament into a mass grave. Burrowing beneath the ice to impale fleeing champions unless lured across frozen patches, Anub’arak unleashes his terrifying Leeching Swarm in the final stretch, forcing healers to balance their allies on the razor’s edge of death. Slaying the undying crypt lord wins Tirion’s grand trial and clears the final road to Icecrown Citadel.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Anub'arak",
            "floor": 2
          }
        ]
      }
    ]
  },
  {
    "id": "raid-vault-of-archavon",
    "category": "raid-chronicle",
    "raidId": "vault-of-archavon",
    "expansion": "wrath",
    "title": "Vault of Archavon: Keepers of Wintergrasp",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/northrend-frozen-roof.mp3",
    "regionLabel": "Northrend · Wintergrasp",
    "durationLabel": "~4 min · 5 chapters",
    "summary": "Enter the contested Titan vault beneath Wintergrasp Fortress, overcoming the four colossal elemental stone watchers Archavon, Emalon, Koralon, and Toravon.",
    "stops": [
      {
        "id": "wintergrasp-fortress-gates",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Prize Beneath Wintergrasp",
        "placeName": "Wintergrasp",
        "placeId": "wintergrasp",
        "route": "#retail/northrend/wintergrasp",
        "audio": "/src/audio-tours/raid-vault-of-archavon-wintergrasp-fortress-gates.mp3",
        "narration": "Vault of Archavon: Keepers of Wintergrasp, an audio tour by WoWCosmos. Between the jagged cliffs of Dragonblight and the lush basin of Sholazar stretches Wintergrasp, a frozen plateau where Alliance and Horde siege engines clash endlessly for control of an ancient Titan fortress. Beneath its battered battlements lies the Vault of Archavon, a vast subterranean reliquary built by the Keepers of Ulduar to safeguard primordial artifacts. Only the faction holding Wintergrasp’s walls may pass through its storm-blue doors to test their steel against four awakened elemental colossi."
      },
      {
        "id": "stone-hall-archavon",
        "eraLabel": "Chapter 2 · The Stone Hall",
        "title": "Archavon the Stone Watcher",
        "placeName": "Vault of Archavon",
        "placeId": "vault-of-archavon",
        "route": "#retail/vault-of-archavon",
        "floor": 1,
        "bossFocus": [
          "Archavon the Stone Watcher"
        ],
        "audio": "/src/audio-tours/raid-vault-of-archavon-stone-hall-archavon.mp3",
        "narration": "Straight down the grand central hall looms the namesake guardian of the ancient vault. Archavon the Stone Watcher is a towering granite giant etched with glowing Titan runes who leaps unpredictably across the stone floor, leaving choking clouds of pulverized rock in his wake. In his fiercest moments, Archavon hoists his primary opponent high into the air in a crushing grip before hurling them down and unleashing a spray of razor-sharp stone shards across the room. Toppling the heavy monolith proves a warband worthy of delving into the vault’s side chambers.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Archavon the Stone Watcher",
            "floor": 1
          }
        ]
      },
      {
        "id": "storm-wing-emalon",
        "eraLabel": "Chapter 3 · The Storm Wing",
        "title": "Emalon the Storm Watcher",
        "placeName": "Vault of Archavon",
        "placeId": "vault-of-archavon",
        "route": "#retail/vault-of-archavon",
        "floor": 1,
        "bossFocus": [
          "Emalon the Storm Watcher"
        ],
        "audio": "/src/audio-tours/raid-vault-of-archavon-storm-wing-emalon.mp3",
        "narration": "In the western chamber crackles the furious ozone of an indoor tempest. Guarded by four restless tempest minions stands Emalon the Storm Watcher, a giant forged of storm-forged iron who chains blinding lightning between clustered defenders and erupts with crackling Lightning Novas that scatter melee fighters outward. Throughout the battle, Emalon supercharges one of his smaller elemental attendants with unstable power; unless raiders destroy the overcharged minion within seconds, it detonates in a room-wiping thunderclap. Silencing Emalon tames the storm wing of Wintergrasp’s vault.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Emalon the Storm Watcher",
            "floor": 1
          }
        ]
      },
      {
        "id": "flame-wing-koralon",
        "eraLabel": "Chapter 4 · The Flame Wing",
        "title": "Koralon the Flame Watcher",
        "placeName": "Vault of Archavon",
        "placeId": "vault-of-archavon",
        "route": "#retail/vault-of-archavon",
        "floor": 1,
        "bossFocus": [
          "Koralon the Flame Watcher"
        ],
        "audio": "/src/audio-tours/raid-vault-of-archavon-flame-wing-koralon.mp3",
        "narration": "Across the main nave glows the eastern hall, where frozen Northrend stone gives way to blistering volcanic heat. Burning with molten fury stands Koralon the Flame Watcher, an incandescent colossus who coats his gauntlets in Meteor Fists that must be shared closely between two tanks to survive the scorching impact. As Koralon spins through a blazing Burning Breath and leaves pools of bubbling magma cinders underfoot, his growing fury pushes healers to the limit until his inner fire finally burns out into cooling slag.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Koralon the Flame Watcher",
            "floor": 1
          }
        ]
      },
      {
        "id": "frost-wing-toravon",
        "eraLabel": "Chapter 5 · The Frost Wing",
        "title": "Toravon the Ice Watcher",
        "placeName": "Vault of Archavon",
        "placeId": "vault-of-archavon",
        "route": "#retail/vault-of-archavon",
        "floor": 1,
        "bossFocus": [
          "Toravon the Ice Watcher"
        ],
        "audio": "/src/audio-tours/raid-vault-of-archavon-frost-wing-toravon.mp3",
        "narration": "In the final northern chamber hangs a biting glacial chill that freezes breath in mid-air. Awakening atop a rime-crusted pedestal towers Toravon the Ice Watcher, the last and deadliest sentinel of the vault. Calling down drifting Frozen Orbs that lash everyone nearby with bitter frost while blanketing the chamber in relentless Whiteout blizzards, Toravon steadily stacks chilling Frostbite across the entire warband, turning the battle into a razor-tight race against hypothermia. Shattering Toravon completes the conquest of Wintergrasp’s Titan reliquary.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Toravon the Ice Watcher",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-the-obsidian-sanctum",
    "category": "raid-chronicle",
    "raidId": "the-obsidian-sanctum",
    "expansion": "wrath",
    "title": "The Obsidian Sanctum: Clutch of Twilight",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/raid-blackwing-lair.mp3",
    "regionLabel": "Northrend · Dragonblight",
    "durationLabel": "~2.5 min · 3 chapters",
    "summary": "Descend beneath Wyrmrest Temple into the black dragonflight’s volcanic sanctum, uncovering Sartharion’s twilight clutch and his three twilight drake lieutenants.",
    "stops": [
      {
        "id": "dragonblight-wyrmrest-chamber",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "Beneath Wyrmrest Temple",
        "placeName": "Dragonblight",
        "placeId": "dragonblight",
        "route": "#retail/northrend/dragonblight",
        "audio": "/src/audio-tours/raid-the-obsidian-sanctum-dragonblight-wyrmrest-chamber.mp3",
        "narration": "The Obsidian Sanctum: Clutch of Twilight, an audio tour by WoWCosmos. Deep beneath the frozen spires of Wyrmrest Temple in Dragonblight lies the Chamber of the Aspects, where five portals open onto hidden sanctuaries for each great dragonflight. While the other Aspects rallied to defend Northrend from the Lich King and Malygos, troubling whispers drifted from the black flight’s obsidian doorway. Inside, Deathwing’s hidden servants were quietly incubating a sinister new breed of shadowy twilight eggs meant to herald a coming age of devastation."
      },
      {
        "id": "lava-isles-twilight-drakes",
        "eraLabel": "Chapter 2 · The Twilight Lieutenants",
        "title": "Tenebron, Shadron & Vesperon",
        "placeName": "The Obsidian Sanctum",
        "placeId": "the-obsidian-sanctum",
        "route": "#retail/the-obsidian-sanctum",
        "floor": 1,
        "bossFocus": [
          "Sartharion"
        ],
        "audio": "/src/audio-tours/raid-the-obsidian-sanctum-lava-isles-twilight-drakes.mp3",
        "narration": "Stepping onto the jagged volcanic islands suspended over glowing lava reveals three formidable twilight drakes circling the central brood chamber: Tenebron brooding over shadow whelps, Shadron cloaking his master in dark immunity, and Vesperon cursing mortal resolve from the Twilight Realm. Heroes may clear each drake individually before approaching the central island, or leave one, two, or all three drakes alive to join Sartharion in battle, an iconic challenge of escalating peril that tests a warband’s courage to its absolute limit.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Sartharion",
            "floor": 1
          }
        ]
      },
      {
        "id": "central-island-sartharion",
        "eraLabel": "Chapter 3 · The Onyx Guardian",
        "title": "Sartharion & the Waves of Flame",
        "placeName": "The Obsidian Sanctum",
        "placeId": "the-obsidian-sanctum",
        "route": "#retail/the-obsidian-sanctum",
        "floor": 1,
        "bossFocus": [
          "Sartharion"
        ],
        "audio": "/src/audio-tours/raid-the-obsidian-sanctum-central-island-sartharion.mp3",
        "narration": "Standing fiercely over the precious twilight eggs at the sanctum’s center roars Sartharion, the Onyx Guardian sworn to protect Deathwing’s next generation at any cost. As battle erupts, towering walls of molten fire surge across the obsidian island from east and west, forcing raiders to sprint through narrow gaps in the lava waves while dodging void fissures and furious fire elementals. Bringing down Sartharion and his drakes delays the rise of the twilight dragonflight, yet the shadowy eggs left behind whisper an unmistakable warning of the Cataclysm to come.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Sartharion",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-the-eye-of-eternity",
    "category": "raid-chronicle",
    "raidId": "the-eye-of-eternity",
    "expansion": "wrath",
    "title": "The Eye of Eternity: Madness of the Spell-Weaver",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-ulduar.mp3",
    "regionLabel": "Northrend · Coldarra",
    "durationLabel": "~2.5 min · 3 chapters",
    "summary": "Ascend to the pinnacle of the Nexus in Borean Tundra to confront Malygos, Aspect of Magic, across floating arcane discs and atop red drakes amid the swirling Twisting Nether.",
    "stops": [
      {
        "id": "borean-tundra-nexus-war",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The War Against Mortal Magic",
        "placeName": "Borean Tundra",
        "placeId": "borean-tundra",
        "route": "#retail/northrend/borean-tundra",
        "audio": "/src/audio-tours/raid-the-eye-of-eternity-borean-tundra-nexus-war.mp3",
        "narration": "The Eye of Eternity: Madness of the Spell-Weaver, an audio tour by WoWCosmos. Above the icy ring of Coldarra off Borean Tundra’s western shore, radiant blue ley lines stream skyward into the Nexus, ancient bastion of the blue dragonflight. After ten thousand years of grief over Deathwing’s betrayal, Aspect of Magic Malygos regained his lucidity only to decide that reckless mortal spellcasters were tearing Azeroth apart. Channeling the world’s ley energy straight into the Twisting Nether, Malygos forced Alexstrasza and the Kirin Tor to launch a desperate assault on the Eye of Eternity."
      },
      {
        "id": "arcane-platform-malygos-vortex",
        "eraLabel": "Chapter 2 · The Focusing Iris",
        "title": "Malygos & the Arcane Vortex",
        "placeName": "The Eye of Eternity",
        "placeId": "the-eye-of-eternity",
        "route": "#retail/the-eye-of-eternity",
        "floor": 1,
        "bossFocus": [
          "Malygos"
        ],
        "audio": "/src/audio-tours/raid-the-eye-of-eternity-arcane-platform-malygos-vortex.mp3",
        "narration": "Activating the shimmering Focusing Iris upon the suspended stone platform calls down Malygos the Spell-Weaver in a blaze of sapphire frost. Swooping across the circular floor, Malygos lifts the entire raid into a spinning arcane vortex while drifting power sparks surge toward him, empowering heroes who shatter them before the Aspect can claim their strength. Driven skyward in fury, Malygos summons blue scions riding hover-discs across the clouds, forcing champions to seize the fallen riders’ floating discs and strike down every arcane defender before the Aspect’s wrath shatters the floor.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Malygos",
            "floor": 1
          }
        ]
      },
      {
        "id": "twisting-nether-malygos-fall",
        "eraLabel": "Chapter 3 · Wings of the Red Flight",
        "title": "Battle in the Stars & Alexstrasza’s Grief",
        "placeName": "The Eye of Eternity",
        "placeId": "the-eye-of-eternity",
        "route": "#retail/the-eye-of-eternity",
        "floor": 1,
        "bossFocus": [
          "Malygos"
        ],
        "audio": "/src/audio-tours/raid-the-eye-of-eternity-twisting-nether-malygos-fall.mp3",
        "narration": "When Malygos blasts the stone platform into floating dust, heroes plummet into the starry void until Alexstrasza’s red drakes swoop in to catch every single champion on their fiery backs. Soaring through cosmic space, dragon-mounted raiders weave flame spikes, protective amber shields, and rejuvenating emerald embers against Malygos’s crackling static fields and blinding surges of power. When the ancient Spell-Weaver finally tumbles lifeless into the abyss, Alexstrasza arrives in mournful grace, lamenting the fallen brother whose devotion to order had cost him his life.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Malygos",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-onyxias-lair",
    "category": "raid-chronicle",
    "raidId": "onyxias-lair",
    "expansion": "wrath",
    "title": "Onyxia’s Lair: The Broodmother of Wyrmbog",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/raid-blackwing-lair.mp3",
    "regionLabel": "Kalimdor · Dustwallow Marsh",
    "durationLabel": "~2.5 min · 3 chapters",
    "summary": "Follow the trail of Lady Katrana Prestor’s unmasking from Stormwind Keep to the smoky caves of Dustwallow Marsh, confronting the scheming black dragon Broodmother Onyxia.",
    "stops": [
      {
        "id": "dustwallow-wyrmbog-conspiracy",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Mask of Katrana Prestor",
        "placeName": "Dustwallow Marsh",
        "placeId": "dustwallow-marsh",
        "route": "#classic/kalimdor/dustwallow-marsh",
        "audio": "/src/audio-tours/raid-onyxias-lair-dustwallow-wyrmbog-conspiracy.mp3",
        "narration": "Onyxia’s Lair: The Broodmother of Wyrmbog, an audio tour by WoWCosmos. For years, the noblewoman Lady Katrana Prestor poisoned the politics of Stormwind Keep from within, orchestrating King Varian Wrynn’s abduction and sabotaging the kingdom’s defenses while her brother Nefarian schemed atop Blackrock Spire. When Marshal Reginald Windsor bravely unmasked her true draconic form before the royal court, Onyxia fled back across the Great Sea to her ancient volcanic cavern in Dustwallow Marsh’s Wyrmbog. Marching into her smoke-choked grotto meant cutting out one of the black flight’s sharpest fangs."
      },
      {
        "id": "brood-cavern-onyxia-ground",
        "eraLabel": "Chapter 2 · The Broodmother’s Cavern",
        "title": "Onyxia Awakens in the Whelp Caves",
        "placeName": "Onyxia’s Lair",
        "placeId": "onyxias-lair",
        "route": "#retail/onyxias-lair",
        "expansion": "midnight",
        "floor": 1,
        "bossFocus": [
          "Onyxia"
        ],
        "audio": "/src/audio-tours/raid-onyxias-lair-brood-cavern-onyxia-ground.mp3",
        "narration": "Past patrolling black dragonspawn guards yawns a vast charred cavern ringed by clutch alcoves brimming with dark eggs. Rising from the glowing embers towers Onyxia, cunning daughter of Deathwing, unleashing scorching flame breaths forward and sweeping reckless fighters straight into the whelp pits with vicious tail lashes. Disciplined tanks pin her carefully along the northern ridge while warriors and mages guard their footing, knowing a single stray knockback into the side caves can unleash a swarming flood of newly hatched black whelps across the entire raid.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Onyxia",
            "floor": 1
          }
        ]
      },
      {
        "id": "deep-breath-onyxia-fall",
        "eraLabel": "Chapter 3 · Deep Breath & Triumph",
        "title": "Skyfire, Bellowing Roar & the Broodmother’s Fall",
        "placeName": "Onyxia’s Lair",
        "placeId": "onyxias-lair",
        "route": "#retail/onyxias-lair",
        "expansion": "midnight",
        "floor": 1,
        "bossFocus": [
          "Onyxia"
        ],
        "audio": "/src/audio-tours/raid-onyxias-lair-deep-breath-onyxia-fall.mp3",
        "narration": "Wounded and furious, Onyxia beats her immense ebony wings and ascends above the lava cracks, raining fireballs while whelps pour out of both side chambers. Every raider’s pulse freezes the instant she inhales a dreaded Deep Breath, sweeping an unstoppable ribbon of incinerating flame across the cavern floor. Forced back down to the charred stone, Onyxia erupts with terrifying Bellowing Roars that send heroes fleeing over erupting lava fissures until Varian’s wrath and mortal steel finally bring her down, hoisting the Broodmother’s head high above Stormwind and Orgrimmar.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Onyxia",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-the-ruby-sanctum",
    "category": "raid-chronicle",
    "raidId": "the-ruby-sanctum",
    "expansion": "wrath",
    "title": "The Ruby Sanctum: Twilight Before the Storm",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/raid-dragon-soul.mp3",
    "regionLabel": "Northrend · Dragonblight",
    "durationLabel": "~2.5 min · 3 chapters",
    "summary": "Defend Alexstrasza’s sacred red dragonflight sanctuary beneath Wyrmrest Temple from an ambush by Halion the Twilight Destroyer, harbinger of Deathwing’s return.",
    "stops": [
      {
        "id": "dragonblight-ruby-ambush",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "Smoke Beneath the Red Portal",
        "placeName": "Dragonblight",
        "placeId": "dragonblight",
        "route": "#retail/northrend/dragonblight",
        "audio": "/src/audio-tours/raid-the-ruby-sanctum-dragonblight-ruby-ambush.mp3",
        "narration": "The Ruby Sanctum: Twilight Before the Storm, an audio tour by WoWCosmos. Scarcely had the Lich King fallen atop Icecrown Citadel when an alarming silence settled over the Ruby Sanctum beneath Wyrmrest Temple. Within this serene autumn grove, the red dragonflight sheltered its most precious clutches of life-giving eggs. Breaking through the golden wards marched a ruthless strike force of black dragonspawn and twilight zealots led by Halion, sent directly by a waking Deathwing to shatter Wyrmrest Accord’s strength before the Cataclysm broke the world apart."
      },
      {
        "id": "crimson-grove-generals-halion",
        "eraLabel": "Chapter 2 · The Burning Grove",
        "title": "Breaking the Assault & Halion’s Arrival",
        "placeName": "The Ruby Sanctum",
        "placeId": "the-ruby-sanctum",
        "route": "#retail/the-ruby-sanctum",
        "floor": 1,
        "bossFocus": [
          "Halion"
        ],
        "audio": "/src/audio-tours/raid-the-ruby-sanctum-crimson-grove-generals-halion.mp3",
        "narration": "Inside the once-peaceful glade, scorched red leaves drift over fallen wardens as heroes cut through three fierce black-flight commanders: Baltharus the Warborn, Saviana Ragefire, and General Zarithrian. The moment the last lieutenant falls, a blazing ring of crimson flame erupts around the central clearing and Halion the Twilight Destroyer descends from the smoke. Wreathed in scorching meteors and burning combustion curses, the massive twilight dragon mocks mortal victory over the Scourge, proclaiming a far deadlier fire rising from beneath Azeroth’s crust.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Halion",
            "floor": 1
          }
        ]
      },
      {
        "id": "twilight-realm-halion-balance",
        "eraLabel": "Chapter 3 · Between Two Realms",
        "title": "Halion’s Twilight Cutter & Corporeality",
        "placeName": "The Ruby Sanctum",
        "placeId": "the-ruby-sanctum",
        "route": "#retail/the-ruby-sanctum",
        "floor": 1,
        "bossFocus": [
          "Halion"
        ],
        "audio": "/src/audio-tours/raid-the-ruby-sanctum-twilight-realm-halion-balance.mp3",
        "narration": "Midway through the clash, Halion tears open a dark portal into the shadowy Twilight Realm, forcing heroes to divide into two synchronized strike teams fighting simultaneously across physical fire and ethereal shadow. Inside the darkened mirror grove, revolving orbs fire lethal Twilight Cutters that slice the arena in half while both groups carefully balance Halion’s Corporeality so neither realm overwhelms the other. Slaying the Twilight Destroyer preserves the red flight’s future clutches, yet his dying boast leaves Azeroth bracing for Deathwing’s impending flight.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Halion",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-firelands",
    "category": "raid-chronicle",
    "raidId": "firelands",
    "expansion": "cataclysm",
    "title": "Firelands: Domain of the Sulfuron Keep",
    "voiceKey": "arkadius",
    "theme": "/src/audio-tours/themes/raid-firelands.mp3",
    "regionLabel": "Elemental Plane · Firelands",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Cross from Mount Hyjal into Ragnaros’s blazing elemental realm, confronting Beth’tilac, Lord Rhyolith, Alysrazor, Shannox, Baleroc, Fandral Staghelm, and the Firelord reborn in Sulfuron Keep.",
    "stops": [
      {
        "id": "mount-hyjal-elemental-breach",
        "eraLabel": "Chapter 1 · The World Tree Ablaze",
        "title": "The Siege of Mount Hyjal & the Burning Rift",
        "placeName": "Mount Hyjal",
        "placeId": "mount-hyjal",
        "route": "#retail/kalimdor/mount-hyjal",
        "audio": "/src/audio-tours/raid-firelands-mount-hyjal-elemental-breach.mp3",
        "narration": "Firelands: Domain of the Sulfuron Keep, an audio tour by WoWCosmos. When Deathwing’s Cataclysm ruptured the World Pillar, the barrier separating Azeroth from the Elemental Plane cracked wide open. Seeing his moment of vengeance, Ragnaros allied with the Twilight’s Hammer and poured rivers of flame straight up the sacred slopes of Mount Hyjal to burn the World Tree Nordrassil to ash. Yet the Guardians of Hyjal, led by Malfurion Stormrage, Cenarius, and Hamuul Runetotem, drove the elementals back through the scorching portal of Sulfuron Spire. Determined to end the Firelord permanently on his own plane, Azeroth’s heroes marched across the magma sea."
      },
      {
        "id": "shannox-bethtilac-molten-fields",
        "eraLabel": "Chapter 2 · The Molten Fields",
        "title": "Shannox’s Hunt & Beth’tilac’s Cinderweb",
        "placeName": "Firelands",
        "placeId": "firelands-raid",
        "route": "#retail/firelands/firelands-raid",
        "floor": 1,
        "bossFocus": [
          "Shannox",
          "Beth’tilac"
        ],
        "audio": "/src/audio-tours/raid-firelands-shannox-bethtilac-molten-fields.mp3",
        "narration": "No gentle foothold welcomes invaders to the Firelands: across the cracked basalt flats stalks Shannox, the Firelord’s chief flamewaker hunter, flanked by his ferocious lava hounds Riplimb and Rageface. Hurling crystal traps and fiery spears across the obsidian plains, Shannox turns the entire outer basin into a deadly hunting ground. To the northwest hangs a towering canopy of glowing silk spun over a smoking chasm. There nests Beth’tilac, matriarch of the Cinderweb Brood, feasting on the magma inside elemental corpses. Raiders must scale her flaming strands high into the rafters to drive the spider queen down before her venomous smoldering fury consumes the floor below.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Shannox",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Beth'tilac",
            "floor": 1
          }
        ]
      },
      {
        "id": "rhyolith-alysrazor-ancient-furies",
        "eraLabel": "Chapter 3 · Shatterstone & Hatchery",
        "title": "Lord Rhyolith & Alysrazor’s Betrayal",
        "placeName": "Firelands",
        "placeId": "firelands-raid",
        "route": "#retail/firelands/firelands-raid",
        "floor": 1,
        "bossFocus": [
          "Lord Rhyolith",
          "Alysrazor"
        ],
        "audio": "/src/audio-tours/raid-firelands-rhyolith-alysrazor-ancient-furies.mp3",
        "narration": "Across a steaming plateau lumbers Lord Rhyolith, a primordial magma giant born from the very fires that forged Azeroth. So thick is his obsidian shell that champions cannot simply slay him; instead they strike his left and right legs to steer the colossal titan straight into erupting volcanoes until his armor cracks apart. Nearby spirals a blazing sky-pit ruled by Alysrazor. Once the green dragon Alysra who helped free Fandral Staghelm from prison in Hyjal, she was reborn by Ragnaros as a screaming firehawk. Soaring through blazing rings of feathers above raging lava tornadoes, airborne heroes duel her in midair until her fiery wings burn out.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Lord Rhyolith",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Alysrazor",
            "floor": 1
          }
        ]
      },
      {
        "id": "baleroc-gatekeeper-bridge",
        "eraLabel": "Chapter 4 · The Bridge of Flame",
        "title": "Baleroc, the Merciless Gatekeeper",
        "placeName": "Firelands",
        "placeId": "firelands-raid",
        "route": "#retail/firelands/firelands-raid",
        "floor": 1,
        "bossFocus": [
          "Baleroc, the Gatekeeper"
        ],
        "audio": "/src/audio-tours/raid-firelands-baleroc-gatekeeper-bridge.mp3",
        "narration": "With the outer guardians defeated, the mystical bridge spanning the magma abyss ignites, leading straight toward the towering silhouette of Sulfuron Keep. Blocking the grand causeway stands Baleroc, a hulking obsidian giant feared even by fellow elementals since the ancient wars of primordial Azeroth. Confined to the Firelands by the Titans’ bindings, Baleroc grew bitterly silent, channeling all his cruelty into two horrific weapons: the Decimation Blade that carves nearly all life from a warrior in one blow, and the Inferno Blade that sears flesh to cinders. Enduring his shards of torment tests every healer’s nerve before the gates of the keep swing wide.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Baleroc, the Gatekeeper",
            "floor": 1
          }
        ]
      },
      {
        "id": "majordomo-staghelm-druids-of-flame",
        "eraLabel": "Chapter 5 · Anvil of Conflagration",
        "title": "Majordomo Staghelm & the Druids of the Flame",
        "placeName": "Sulfuron Keep",
        "placeId": "sulfuron-keep",
        "route": "#retail/firelands/sulfuron-keep",
        "floor": 1,
        "bossFocus": [
          "Majordomo Staghelm"
        ],
        "audio": "/src/audio-tours/raid-firelands-majordomo-staghelm-druids-of-flame.mp3",
        "narration": "Inside the gilded nave of Sulfuron Keep awaits one of night elf history’s darkest tragedies: Archdruid Fandral Staghelm. Shattered centuries ago by the murder of his son Valstann in Silithus and consumed by bitterness against Malfurion, Fandral embraced Ragnaros’s promise of a world purged clean in ash, leading the fanatical Druids of the Flame as the Firelord’s new Majordomo. Shifting seamlessly between blazing scorpion and fiery panther forms in rhythm with the raid’s formation, Fandral unleashes scorching scythes and burning seeds until his broken spirit finally collapses at the steps of his master’s throne.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Majordomo Staghelm",
            "floor": 1
          }
        ]
      },
      {
        "id": "ragnaros-sulfuron-keep-true-death",
        "eraLabel": "Chapter 6 · Sulfuron Keep",
        "title": "The True Fall of Ragnaros",
        "placeName": "Sulfuron Keep",
        "placeId": "sulfuron-keep",
        "route": "#retail/firelands/sulfuron-keep",
        "floor": 1,
        "bossFocus": [
          "Ragnaros"
        ],
        "audio": "/src/audio-tours/raid-firelands-ragnaros-sulfuron-keep-true-death.mp3",
        "narration": "At the blazing heart of Sulfuron Keep erupts Ragnaros once more, no longer half-summoned as in Molten Core, but towering at full elemental majesty. Hammering Sulfuras into the flagstones, he rains molten seeds, living meteors, and waves of magma across the sanctuary. At the desperate climax, Malfurion Stormrage, Cenarius, and Hamuul Runetotem stride through the breach, binding the Firelord’s feet so he cannot flee beneath the lava. Forced to rise on legs of living flame for the first time, Ragnaros fights with apocalyptic fury until his crown shatters forever in his own native plane, ending the ancient Firelord’s reign over Azeroth.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Ragnaros",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-dragon-soul",
    "category": "raid-chronicle",
    "raidId": "dragon-soul",
    "expansion": "cataclysm",
    "title": "Dragon Soul: The Hour of Twilight",
    "voiceKey": "adam",
    "theme": "/src/audio-tours/themes/raid-dragon-soul.mp3",
    "regionLabel": "Kalimdor · Wyrmrest & The Maelstrom",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Stand beside Thrall and the Dragon Aspects as Deathwing’s Twilight host besieges Wyrmrest Temple, battling Morchok, Zon’ozz, Ultraxion, and Warmaster Blackhorn before shattering the Destroyer at the Maelstrom.",
    "stops": [
      {
        "id": "caverns-of-time-hour-of-twilight",
        "eraLabel": "Chapter 1 · Before the Final Siege",
        "title": "The Stolen Relic & the Caverns of Time",
        "placeName": "Tanaris",
        "placeId": "tanaris",
        "route": "#retail/kalimdor/tanaris",
        "audio": "/src/audio-tours/raid-dragon-soul-caverns-of-time-hour-of-twilight.mp3",
        "narration": "Dragon Soul: The Hour of Twilight, an audio tour by WoWCosmos. Beneath the desert sands of Tanaris lie the Caverns of Time, where Nozdormu’s bronze dragons guarded a desperate gamble to save Azeroth from extinction. Nothing in the present era could pierce the adamantium armor of Deathwing the Destroyer. So heroes traveled ten thousand years into the War of the Ancients to retrieve the uncorrupted Dragon Soul itself, delivering the gleaming golden disc to Thrall and the four remaining Dragon Aspects at Wyrmrest Temple. Yet the Old Gods smelled the threat at once, hurling their entire Twilight armada against the snows of Dragonblight to trigger the Hour of Twilight."
      },
      {
        "id": "morchok-zonozz-yorsahj-siege",
        "eraLabel": "Chapter 2 · The Siege of Wyrmrest",
        "title": "Morchok, Warlord Zon’ozz & Yor’sahj",
        "placeName": "Dragon Soul",
        "placeId": "dragon-soul",
        "route": "#retail/dragon-soul",
        "floor": 1,
        "bossFocus": [
          "Morchok",
          "Warlord Zon’ozz",
          "Yor’sahj the Unsleeping"
        ],
        "audio": "/src/audio-tours/raid-dragon-soul-morchok-zonozz-yorsahj-siege.mp3",
        "narration": "At the foot of Wyrmrest Temple, the frozen earth splits beneath the colossal fists of Morchok, once a peaceful earthen guardian twisted by Deathwing into a wrecking engine splitting himself in twin stone fury to topple the sanctuary’s pillars. Below the snowfields yawn the twin maws of Iso’rath and Shu’ma, where N’Zoth’s oldest generals emerge. Inside one cavern looms Warlord Zon’ozz, a faceless warlord who fought C’Thun and Yogg-Saron millennia ago, batting spheres of void chaos back and forth across the flesh-lined floor. In the second awaits Yor’sahj the Unsleeping, summoning multicolored oozes whose combined essences reshape the battle at every turn.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Morchok",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Warlord Zon'ozz",
            "floor": 2
          },
          {
            "sentence": 3,
            "boss": "Yor'sahj the Unsleeping",
            "floor": 3
          }
        ]
      },
      {
        "id": "hagara-eye-of-eternity-iris",
        "eraLabel": "Chapter 3 · The Eye of Eternity",
        "title": "Hagara the Stormbinder & the Focusing Iris",
        "placeName": "Dragon Soul",
        "placeId": "dragon-soul",
        "route": "#retail/dragon-soul",
        "floor": 4,
        "bossFocus": [
          "Hagara the Stormbinder"
        ],
        "audio": "/src/audio-tours/raid-dragon-soul-hagara-eye-of-eternity-iris.mp3",
        "narration": "Before the Dragon Aspects can pour their full cosmic might into the Dragon Soul, they need the Focusing Iris resting inside the Eye of Eternity. Portaling straight to Coldarra’s floating ring, champions collide with Hagara the Stormbinder, a gifted Forsaken orc mage captured and twisted by the Twilight’s Hammer into a cruel mistress of frost and lightning. Trapping raiders inside whirling walls of lethal ice and chaining electric conduits around the crystalline platform, Hagara fights with elemental savagery to keep the Iris out of Thrall’s grasp. Her defeat unlocks the arcane focus needed to empower the Dragon Soul atop Wyrmrest.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "Hagara the Stormbinder",
            "floor": 4
          }
        ]
      },
      {
        "id": "ultraxion-twilight-aspect-skies",
        "eraLabel": "Chapter 4 · Summit of Wyrmrest Temple",
        "title": "Ultraxion & the Hour of Twilight",
        "placeName": "Dragon Soul",
        "placeId": "dragon-soul",
        "route": "#retail/dragon-soul",
        "floor": 1,
        "bossFocus": [
          "Ultraxion"
        ],
        "audio": "/src/audio-tours/raid-dragon-soul-ultraxion-twilight-aspect-skies.mp3",
        "narration": "Returning to the pinnacle of Wyrmrest Temple, the sky turns violet as Deathwing’s most unstable creation descends: Ultraxion. Less a true dragon than a crackling furnace of devoured nether energy, Ultraxion barely holds his own form together, radiating waves of unstable twilight that tear reality apart every few seconds. Standing shoulder to shoulder with Alexstrasza, Ysera, Kalecgos, and Nozdormu, champions leap briefly into the Heroic Will of the Shadow Realm to survive Ultraxion’s apocalyptic Hour of Twilight blasts. As the twilight horror explodes into nothingness, the Aspects finish charging the Dragon Soul and Thrall looses its blinding beam across the clouds, wounding Deathwing in midflight.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Ultraxion",
            "floor": 1
          }
        ]
      },
      {
        "id": "blackhorn-skyfire-spine-of-deathwing",
        "eraLabel": "Chapter 5 · Aboard the Skyfire",
        "title": "Warmaster Blackhorn & the Spine of Deathwing",
        "placeName": "Dragon Soul",
        "placeId": "dragon-soul",
        "route": "#retail/dragon-soul",
        "floor": 5,
        "bossFocus": [
          "Warmaster Blackhorn",
          "Spine of Deathwing"
        ],
        "audio": "/src/audio-tours/raid-dragon-soul-blackhorn-skyfire-spine-of-deathwing.mp3",
        "narration": "Wounded yet unbroken, Deathwing flees across the ocean toward the Maelstrom, pursued aboard the Alliance gunship Skyfire. Blocking the chase swoops Warmaster Blackhorn atop his twilight drake Goriona, raining sappers and twilight harpoons onto the burning wooden deck until heroes drive the drake away and cut the tauren mercenary down. Then comes the boldest leap in Azeroth’s history: parachuting directly onto Deathwing’s molten back in midair. Shifting left and right to keep the Aspect from rolling them into the sea, champions superheat corrupted blood to pry open three colossal elementium armor plates, exposing the volcanic core so Thrall can fire a second devastating blast.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 5
          },
          {
            "sentence": 1,
            "boss": "Warmaster Blackhorn",
            "floor": 5
          },
          {
            "sentence": 2,
            "boss": "Spine of Deathwing",
            "floor": 6
          }
        ]
      },
      {
        "id": "madness-of-deathwing-maelstrom",
        "eraLabel": "Chapter 6 · The Maelstrom",
        "title": "Madness of Deathwing & the Age of Mortals",
        "placeName": "Dragon Soul",
        "placeId": "dragon-soul",
        "route": "#retail/dragon-soul",
        "floor": 7,
        "bossFocus": [
          "Madness of Deathwing"
        ],
        "audio": "/src/audio-tours/raid-dragon-soul-madness-of-deathwing-maelstrom.mp3",
        "narration": "Driven crashing into the churning vortex of the Maelstrom, Deathwing rises one final time not as a dragon, but as a grotesque, melting horror of magma and Old God tentacles clawing at the four rock spires surrounding the whirlpool. Nothing of noble Neltharion remains, only pure cataclysmic hatred threatening to tear the planet open. Leaping from island to island under the Aspects’ fading blessings, champions sever each burning limb and shatter the Destroyer’s molten jaw. Pouring the very last of their immortal Titan power into the Dragon Soul, the four Aspects obliterate Deathwing into golden motes of light, sacrificing their ancient mantle to dawn the Age of Mortals.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Madness of Deathwing",
            "floor": 7
          }
        ]
      }
    ]
  },
  {
    "id": "raid-blackwing-descent",
    "category": "raid-chronicle",
    "raidId": "blackwing-descent",
    "expansion": "cataclysm",
    "title": "Blackwing Descent: Nefarian’s Dark Laboratory",
    "voiceKey": "arkadius",
    "theme": "/src/audio-tours/themes/raid-blackwing-lair.mp3",
    "regionLabel": "Eastern Kingdoms · Blackrock Mountain",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Re-enter the volcanic crown of Blackrock Mountain after the Cataclysm, dismantling Nefarian’s resurrected Dark Iron constructs, blind draconic experiments, and the shadowflame-stitched throne of Nefarian’s End.",
    "stops": [
      {
        "id": "burning-steppes-blackwing-return",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "Deathwing’s Son Rises Again",
        "placeName": "Burning Steppes",
        "placeId": "burning-steppes",
        "route": "#retail/eastern-kingdoms/burning-steppes",
        "audio": "/src/audio-tours/raid-blackwing-descent-burning-steppes-blackwing-return.mp3",
        "narration": "Blackwing Descent: Nefarian’s Dark Laboratory, an audio tour by WoWCosmos. Years after mortal heroes carried Nefarian’s severed head from Blackwing Lair, Deathwing’s cataclysmic return breathed foul new life into his eldest son. Resurrected through twisted shadowflame alchemy, Nefarian did not rebuild his old throne room; instead he hollowed a deeper, crueler laboratory straight into the volcanic spires overlooking the Burning Steppes. Inside these smoky vaults, the reborn black dragon resumed his maddened quest to splice every dragonflight into living weapons. Crossing the broken obsidian bridge means stepping back into the black flight’s darkest gallery of horrors."
      },
      {
        "id": "broken-hall-omnotron-magmaw",
        "eraLabel": "Chapter 2 · The Broken Hall",
        "title": "Omnotron Defense System & Magmaw",
        "placeName": "Blackwing Descent",
        "placeId": "blackwing-descent",
        "route": "#retail/blackwing-descent",
        "floor": 1,
        "bossFocus": [
          "Omnotron Defense System",
          "Magmaw"
        ],
        "audio": "/src/audio-tours/raid-blackwing-descent-broken-hall-omnotron-magmaw.mp3",
        "narration": "The grand entry chamber known as the Broken Hall splits into twin testing wings engineered to grind intruders to dust. On the eastern side whirs the Omnotron Defense System, a quartet of salvaged Dark Iron golems, Arcanotron, Electron, Magmatron, and Toxitron, that cycle online with volatile shields, forcing raiders to halt their blows the instant a new barrier flares. Opposite them yawns a smoking lava pit coiled around Magmaw, a colossal blind magma worm dredged from the Firelands by Ragnaros’s old servitors and chained here as Nefarian’s favored pet. Impaling the writhing beast onto steel spikes clears the lift down to the lower vaults.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Omnotron Defense System",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Magmaw",
            "floor": 1
          }
        ]
      },
      {
        "id": "vault-shadowflame-atramedes",
        "eraLabel": "Chapter 3 · The Echoing Gallery",
        "title": "Atramedes, the Blind Experiment",
        "placeName": "Blackwing Descent",
        "placeId": "blackwing-descent",
        "route": "#retail/blackwing-descent",
        "floor": 2,
        "bossFocus": [
          "Atramedes"
        ],
        "audio": "/src/audio-tours/raid-blackwing-descent-vault-shadowflame-atramedes.mp3",
        "narration": "Descending into the Vault of the Shadowflame reveals the tragic casualties of Nefarian’s obsessive cruelty. In the grand northern hall prowls Atramedes, a black whelp blinded during a botched experiment with toxic salve, whose agonizing loss of sight sharpened his hearing into a lethal weapon. Tracking heroes purely by the sound of their footsteps, spells, and heartbeat, Atramedes hunts across the flagstones with sweeping sonic rings and searing aerial beams. Ringing the ancient dwarven shields lining the chamber walls briefly stuns the dragon’s sensitive ears, turning his own heightened senses into the key to ending his torment.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Atramedes",
            "floor": 2
          }
        ]
      },
      {
        "id": "vault-shadowflame-chimaeron",
        "eraLabel": "Chapter 4 · The Flesh Cage",
        "title": "Chimaeron & the Botched Hydra",
        "placeName": "Blackwing Descent",
        "placeId": "blackwing-descent",
        "route": "#retail/blackwing-descent",
        "floor": 2,
        "bossFocus": [
          "Chimaeron"
        ],
        "audio": "/src/audio-tours/raid-blackwing-descent-vault-shadowflame-chimaeron.mp3",
        "narration": "In a bloodstained alcove across the central hall sleeps a grotesque two-headed chimera stitched together from disparate beasts and pure spite. Chimaeron, imprisoned beside the captured gnome engineer Finkle Einhorn, erupts in a blind rampage when woken, unleashing catastrophic massacres that drop every fighter’s health to a single trembling thread. Only Finkle’s frantic Bile-O-Tron robot keeps champions miraculously clinging to life between strikes, until Chimaeron’s feuding heads turn savage and shut off healing altogether in a desperate race to the finish. Slaying the twisted abomination silences one of Blackrock’s cruelest cages.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Chimaeron",
            "floor": 2
          }
        ]
      },
      {
        "id": "vault-shadowflame-maloriak",
        "eraLabel": "Chapter 5 · The Alchemist’s Cauldron",
        "title": "Maloriak, the Unwilling Alchemist",
        "placeName": "Blackwing Descent",
        "placeId": "blackwing-descent",
        "route": "#retail/blackwing-descent",
        "floor": 2,
        "bossFocus": [
          "Maloriak"
        ],
        "audio": "/src/audio-tours/raid-blackwing-descent-vault-shadowflame-maloriak.mp3",
        "narration": "Before the central magma throne bubbles a colossal iron cauldron tended by a hunched, terrified drakonid. Once a brilliant mortal human alchemist, Maloriak was captured by Nefarian and forcibly fused with dragonspawn flesh, leaving his mind dim yet fiercely desperate to earn his cruel master’s praise. Throughout battle, Nefarian taunts him from above while tossing unstable vials into the cauldron, shifting Maloriak wildly between scorching red fire, flash-freezing blue frost, and acid-slick green phases that unleash hordes of failed aberrations from stasis pods. Putting the tormented servant to rest leaves Nefarian alone atop his molten dais.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Maloriak",
            "floor": 2
          }
        ]
      },
      {
        "id": "vault-shadowflame-nefarians-end",
        "eraLabel": "Chapter 6 · Vault of the Shadowflame",
        "title": "Nefarian’s End & Reanimated Onyxia",
        "placeName": "Blackwing Descent",
        "placeId": "blackwing-descent",
        "route": "#retail/blackwing-descent",
        "floor": 2,
        "bossFocus": [
          "Nefarian's End"
        ],
        "audio": "/src/audio-tours/raid-blackwing-descent-vault-shadowflame-nefarians-end.mp3",
        "narration": "At the center of the subterranean crater rises an elevator surrounded by churning lava, where Nefarian unveils his most macabre masterpiece of all. The final confrontation of Nefarian’s End begins with the crackling silhouette of his slain sister Onyxia, crudely stitched back together with lightning conduits to fight beside her brother’s undead shadow. As lava floods the chamber, raiders scramble atop three stone pillars to weather chromatic blasts before dropping back onto the scorched floor for Nefarian’s shadowflame finale. When the lord of Blackrock crashes motionless into the ash, both heirs of Deathwing are silenced for good.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Nefarian's End",
            "floor": 2
          }
        ]
      }
    ]
  },
  {
    "id": "raid-the-bastion-of-twilight",
    "category": "raid-chronicle",
    "raidId": "the-bastion-of-twilight",
    "expansion": "cataclysm",
    "title": "The Bastion of Twilight: Citadel of Cho’gall",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/raid-nyalotha.mp3",
    "regionLabel": "Eastern Kingdoms · Twilight Highlands",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Ascend the obsidian spire looming over the Twilight Highlands, breaking Cho’gall’s Twilight’s Hammer cult, elemental ascendants, and Deathwing’s hidden consort Sinestra in the vaults beneath.",
    "stops": [
      {
        "id": "twilight-highlands-citadel-spire",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Citadel Beneath the Vortex",
        "placeName": "Twilight Highlands",
        "placeId": "twilight-highlands",
        "route": "#retail/eastern-kingdoms/twilight-highlands",
        "audio": "/src/audio-tours/raid-the-bastion-of-twilight-twilight-highlands-citadel-spire.mp3",
        "narration": "The Bastion of Twilight: Citadel of Cho’gall, an audio tour by WoWCosmos. Perched atop a jagged volcanic crag in the Twilight Highlands, the Bastion of Twilight rises like a black fang piercing a bruised violet sky. Here gathers the inner circle of the Twilight’s Hammer, the apocalyptic doomsday cult serving Deathwing and the whispering Old Gods. Commanded by the two-headed ogre mage Cho’gall, the bastion houses twisted twilight dragons, elemental rituals, and dark eggs meant to usher in the Hour of Twilight. Flying through its obsidian gateway plunges champions straight into the ideological heart of the Cataclysm."
      },
      {
        "id": "twilight-enclave-halfus-wyrmbreaker",
        "eraLabel": "Chapter 2 · The Wyrmbreaker’s Hall",
        "title": "Halfus Wyrmbreaker & the Captive Drakes",
        "placeName": "The Bastion of Twilight",
        "placeId": "the-bastion-of-twilight",
        "route": "#retail/the-bastion-of-twilight",
        "floor": 1,
        "bossFocus": [
          "Halfus Wyrmbreaker"
        ],
        "audio": "/src/audio-tours/raid-the-bastion-of-twilight-twilight-enclave-halfus-wyrmbreaker.mp3",
        "narration": "Inside the towering entrance nave stands a monstrous ettin armored in spiked twilight iron and bound to a captive proto-behemoth. Halfus Wyrmbreaker earned his dreadful title by breaking dragons of every flight to serve Cho’gall’s war machine, chaining emerald, storm, nether, and slate drakes along the stone walls. As battle erupts, Halfus siphons elemental fury straight from his dragon prisoners unless raiders shatter their shackles and turn the rescued drakes’ blessings back upon their captor. Felling the brutal giant frees the enslaved dragons and breaks the cult’s outer defenses.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Halfus Wyrmbreaker",
            "floor": 1
          }
        ]
      },
      {
        "id": "twilight-enclave-theralion-valiona",
        "eraLabel": "Chapter 3 · The Twilight Vault",
        "title": "Theralion and Valiona, Siblings of Shadow",
        "placeName": "The Bastion of Twilight",
        "placeId": "the-bastion-of-twilight",
        "route": "#retail/the-bastion-of-twilight",
        "floor": 1,
        "bossFocus": [
          "Theralion and Valiona"
        ],
        "audio": "/src/audio-tours/raid-the-bastion-of-twilight-twilight-enclave-theralion-valiona.mp3",
        "narration": "Beyond the vaulted gallery opens an immense domed hall patrolled by two bickering yet terrifying siblings of the twilight dragonflight. Theralion and Valiona take turns soaring high above the marble floor while the other battles below, carpeting the room in blinding dazzling destruction, blackout curses, and sweeping beams of violet twilight breath. Beneath the visible chamber flickers the shadowy Twilight Realm itself, where brave scouts slip through dark portals to slay hidden sentries before the void consumes the arena. Silencing both drakes clears the descent toward the cult’s elemental sanctum.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Theralion and Valiona",
            "floor": 1
          }
        ]
      },
      {
        "id": "throne-apocalypse-ascendant-council",
        "eraLabel": "Chapter 4 · The Elemental Sanctum",
        "title": "The Ascendant Council & the Monstrosity",
        "placeName": "The Bastion of Twilight",
        "placeId": "the-bastion-of-twilight",
        "route": "#retail/the-bastion-of-twilight",
        "floor": 2,
        "bossFocus": [
          "Ascendant Council"
        ],
        "audio": "/src/audio-tours/raid-the-bastion-of-twilight-throne-apocalypse-ascendant-council.mp3",
        "narration": "Descending toward the Throne of the Apocalypse brings heroes before the cult’s highest mortal fanatics, zealots who abandoned flesh altogether to become living vessels of primordial chaos. The Ascendant Council strikes first as Ignacious of Fire and Feludius of Water, followed by Arion of Air and Terrastra of Earth, forcing raiders to balance opposite elements to survive earthquakes, lightning rods, and flash freezes. At the climax, all four ascendants fuse violently into a single colossal Elementium Monstrosity surging with crackling devastation. Shattering this unstable fusion opens the shadowed dais of the cult’s prophet.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Ascendant Council",
            "floor": 2
          }
        ]
      },
      {
        "id": "throne-apocalypse-chogall",
        "eraLabel": "Chapter 5 · Throne of the Apocalypse",
        "title": "Cho’gall, Prophet of the Old Gods",
        "placeName": "The Bastion of Twilight",
        "placeId": "the-bastion-of-twilight",
        "route": "#retail/the-bastion-of-twilight",
        "floor": 2,
        "bossFocus": [
          "Cho'gall"
        ],
        "audio": "/src/audio-tours/raid-the-bastion-of-twilight-throne-apocalypse-chogall.mp3",
        "narration": "Upon a cracked stone dais glowing with purple runes waits the former apprentice of Gul’dan, now warped beyond recognition by the whispers of C’Thun and N’Zoth. Cho’gall’s two heads chant mad prophecies in eerie harmony as he converts mortal minds, drains enslaved fire and shadow elementals, and floods the floor with creeping corruption that twists heroes’ sanity into mutating dark power. In his final frenzy, writhing tentacled eyes burst straight from the flagstones to sing the madness of the Old Gods. Bringing the prophet crashing down shatters the central floor, revealing a secret abyss glowing far below.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Cho'gall",
            "floor": 2
          }
        ]
      },
      {
        "id": "twilight-caverns-sinestra",
        "eraLabel": "Chapter 6 · The Twilight Caverns",
        "title": "Sinestra & the Clutch of Twilight",
        "placeName": "The Bastion of Twilight",
        "placeId": "the-bastion-of-twilight",
        "route": "#retail/the-bastion-of-twilight",
        "floor": 3,
        "bossFocus": [
          "Sinestra"
        ],
        "audio": "/src/audio-tours/raid-the-bastion-of-twilight-twilight-caverns-sinestra.mp3",
        "narration": "Beneath Cho’gall’s shattered throne lies a hidden magma cavern that even most cultists never knew existed. Rising half-formed from a glowing pool of shadowflame waits Sinestra, once Sintharia, prime consort of Deathwing and mother of Nefarian and Onyxia, horribly scarred by her mate’s molten madness yet kept alive by Old God sorcery to brood a new generation of twilight eggs. As her burning twilight cutters slice the cavern, the red dragon Calen arrives to shield mortal champions with his own life essence until Sinestra’s eggs shatter and the tragic matriarch sinks beneath the magma.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Sinestra",
            "floor": 3
          }
        ]
      }
    ]
  },
  {
    "id": "raid-baradin-hold",
    "category": "raid-chronicle",
    "raidId": "baradin-hold",
    "expansion": "cataclysm",
    "title": "Baradin Hold: The Prison of Tol Barad",
    "voiceKey": "arkadius",
    "theme": "/src/audio-tours/themes/raid-tomb-of-sargeras.mp3",
    "regionLabel": "Eastern Kingdoms · Tol Barad",
    "durationLabel": "~3.5 min · 4 chapters",
    "summary": "Descend into Kul Tiras’s ancient island prison beneath Tol Barad to contain three escaped horrors locked inside its warded cells: Argaloth, Occu’thar, and Alizabal.",
    "stops": [
      {
        "id": "tol-barad-island-prison",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Fortress of Forbidden Prisoners",
        "placeName": "Tol Barad",
        "placeId": "tol-barad",
        "route": "#retail/eastern-kingdoms/tol-barad",
        "audio": "/src/audio-tours/raid-baradin-hold-tol-barad-island-prison.mp3",
        "narration": "Baradin Hold: The Prison of Tol Barad, an audio tour by WoWCosmos. Anchored off the western coast of the Eastern Kingdoms sits Tol Barad, a storm-swept island fortified since the Second War to house the most dangerous criminals, demons, and magical abominations in Azeroth. After the Cataclysm strained the prison’s ancient Kirin Tor wards, Alliance Baradin’s Wardens and Horde Hellscream’s Reach battled relentlessly over the island’s spires, sending victorious raid parties down into the iron dungeons of Baradin Hold to quell the nightmares rattling their chains."
      },
      {
        "id": "west-wing-argaloth",
        "eraLabel": "Chapter 2 · The Western Cell",
        "title": "Argaloth, Pit Lord of the Hold",
        "placeName": "Baradin Hold",
        "placeId": "baradin-hold",
        "route": "#retail/baradin-hold",
        "floor": 1,
        "bossFocus": [
          "Argaloth"
        ],
        "audio": "/src/audio-tours/raid-baradin-hold-west-wing-argaloth.mp3",
        "narration": "Down the damp iron corridor of the western cellblock strains a hulking demon captured from the Burning Legion’s earlier invasions. Argaloth swings his blazing polearm in crushing Meteor Slashes that split raw fel devastation across stacked defenders, forcing two groups to trade blows cleanly while healers purge consuming shadow curses. Twice during battle, Argaloth unleashes a blinding Fel Firestorm that rains emerald fire across every stone flagstone until the raging pit lord finally crashes motionless against his prison bars.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Argaloth",
            "floor": 1
          }
        ]
      },
      {
        "id": "south-wing-occuthar",
        "eraLabel": "Chapter 3 · The Southern Cell",
        "title": "Occu’thar, the All-Seeing Terror",
        "placeName": "Baradin Hold",
        "placeId": "baradin-hold",
        "route": "#retail/baradin-hold",
        "floor": 1,
        "bossFocus": [
          "Occu'thar"
        ],
        "audio": "/src/audio-tours/raid-baradin-hold-south-wing-occuthar.mp3",
        "narration": "Sealed behind reinforced violet wards in the southern wing hovers a grotesque demonic beholder so ravenous it devoured an entire wing of fellow inmates before wardens contained it. Occu’thar sweeps the dungeon with searing purple Searing Shadows and Focused Fire beams while sprouting parasitic Eyes of Occu’thar directly onto every single hero in the room. Unless raiders swiftly destroy the gazing orbs before their ten-second countdown expires, the entire cell erupts in blinding shadow detonation. Extinguishing the giant eye restores silence to the lower gallery.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Occu'thar",
            "floor": 1
          }
        ]
      },
      {
        "id": "east-wing-alizabal",
        "eraLabel": "Chapter 4 · The Eastern Cell",
        "title": "Alizabal, Mistress of Hate",
        "placeName": "Baradin Hold",
        "placeId": "baradin-hold",
        "route": "#retail/baradin-hold",
        "floor": 1,
        "bossFocus": [
          "Alizabal, Mistress of Hate"
        ],
        "audio": "/src/audio-tours/raid-baradin-hold-east-wing-alizabal.mp3",
        "narration": "In the deepest eastern cell waits the deadliest prisoner ever entrusted to Tol Barad’s wardens. Alizabal, Mistress of Hate, is a six-armed shivarra demon whose cruel elegance conceals blinding martial fury. Skewering tanks on razor steel while blasting clustered allies with shared Seething Hate strikes, Alizabal periodically spins across the stone chamber in a lethal Blade Dance that shreds anyone caught in her whirling path. Ending her bloody performance secures the iron vaults of Baradin Hold until the next battle for Tol Barad begins.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Alizabal, Mistress of Hate",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-throne-of-the-four-winds",
    "category": "raid-chronicle",
    "raidId": "throne-of-the-four-winds",
    "expansion": "cataclysm",
    "title": "Throne of the Four Winds: Crown of Skywall",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/realms-of-death-and-elements.mp3",
    "regionLabel": "Elemental Plane · Skywall",
    "durationLabel": "~2.5 min · 3 chapters",
    "summary": "Soar into the cloud-borne spires of Skywall above Uldum to break the Conclave of Wind and overthrow Al’Akir the Windlord atop his tempestuous elemental throne.",
    "stops": [
      {
        "id": "uldum-skywall-rift",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "Rift to the Realm of Air",
        "placeName": "Uldum",
        "placeId": "uldum",
        "route": "#retail/kalimdor/uldum",
        "audio": "/src/audio-tours/raid-throne-of-the-four-winds-uldum-skywall-rift.mp3",
        "narration": "Throne of the Four Winds: Crown of Skywall, an audio tour by WoWCosmos. High above the golden pyramids and palm-fringed rivers of Uldum, the Cataclysm tore open a radiant portal into Skywall, the endless azure domain of the Elemental Plane of Air. Allied with Deathwing and the Old Gods, Al’Akir the Windlord dispatched his storm-forged djinn to seize Uldum’s ancient Titan weapon, the Forge of Origination. Rising on streams of living wind through sunlit clouds brings mortal champions directly onto the gleaming floating palaces of the Throne of the Four Winds."
      },
      {
        "id": "outer-palaces-conclave-of-wind",
        "eraLabel": "Chapter 2 · The Three Wind Platforms",
        "title": "The Conclave of Wind: Anshal, Nezir & Rohash",
        "placeName": "Throne of the Four Winds",
        "placeId": "throne-of-the-four-winds",
        "route": "#retail/throne-of-the-four-winds",
        "floor": 1,
        "bossFocus": [
          "The Conclave of Wind"
        ],
        "audio": "/src/audio-tours/raid-throne-of-the-four-winds-outer-palaces-conclave-of-wind.mp3",
        "narration": "Before reaching Al’Akir’s central sanctuary, raiders must split across three separate cloud-wrapped marble islands linked by roaring slipstreams of air. Defending them stands The Conclave of Wind: Anshal of the West Wind nourishing toxic healing blooms, Nezir of the North Wind freezing invaders in biting sleet storms, and Rohash of the East Wind slicing the sky with howling wind blasts and tornadoes. Because any fallen djinn rapidly revives unless all three fall together, champions leap daringly across the clouds on slipstreams until the entire Conclave collapses in unison.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "The Conclave of Wind",
            "floor": 1
          }
        ]
      },
      {
        "id": "central-spire-alakir",
        "eraLabel": "Chapter 3 · Heart of the Hurricane",
        "title": "Al’Akir the Windlord & the Eye of the Storm",
        "placeName": "Throne of the Four Winds",
        "placeId": "throne-of-the-four-winds",
        "route": "#retail/throne-of-the-four-winds",
        "floor": 1,
        "bossFocus": [
          "Al'Akir"
        ],
        "audio": "/src/audio-tours/raid-throne-of-the-four-winds-central-spire-alakir.mp3",
        "narration": "At the center of Skywall’s crown rises Al’Akir the Windlord, ancient elemental sovereign of storms and trickery, surrounding himself with circling squall lines of towering tornadoes, freezing ice patches, and crackling lightning arcs. As the battle intensifies, acid rain drenches the marble platform until Al’Akir shatters the floor entirely, hurling every fighter weightlessly into the roaring Eye of the Storm. Soaring freely around the colossal djinn while dodging layered vertical lightning clouds, heroes shatter Al’Akir’s storm-bound form and break the Elemental Lord’s alliance with Deathwing forever.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Al'Akir",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-throne-of-thunder",
    "category": "raid-chronicle",
    "raidId": "throne-of-thunder",
    "expansion": "mists",
    "title": "Throne of Thunder: Reign of the Thunder King",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-throne-of-thunder.mp3",
    "regionLabel": "Pandaria · Isle of Thunder",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Storm Lei Shen’s storm-lashed island fortress off Pandaria, confronting Zandalari war-beasts, mogu flesh-shaping horrors, Iron Qon, the resurrected Thunder King, and the captive Titan Keeper Ra-den.",
    "stops": [
      {
        "id": "isle-of-thunder-resurrection",
        "eraLabel": "Chapter 1 · The Storm-Lashed Shore",
        "title": "Zandalari Ambition & the Awakening of Lei Shen",
        "placeName": "Isle of Thunder",
        "placeId": "isle-of-thunder",
        "route": "#retail/pandaria/isle-of-thunder",
        "audio": "/src/audio-tours/raid-throne-of-thunder-isle-of-thunder-resurrection.mp3",
        "narration": "Throne of Thunder: Reign of the Thunder King, an audio tour by WoWCosmos. Twelve thousand years ago, a ruthless mogu warlord named Lei Shen forged Pandaria’s first empire by stealing the lightning of a fallen Titan Keeper and enslaving every mortal race beneath his iron throne. Even death could not quiet his legend. When the Zandalari trolls forged a dark pact with the surviving mogu and poured stolen lightning into Lei Shen’s ancient remains, the Thunder King rose anew on his storm-shrouded fortress island. United behind Taran Zhu’s Shado-Pan Assault, heroes fought across rain-slicked bastions to breach the bronze gates before the tyrant could reconquer the continent."
      },
      {
        "id": "zandalari-vanguard-jinrokh-horridon-council",
        "eraLabel": "Chapter 2 · Last Stand of the Zandalari",
        "title": "Jin’rokh, Horridon & the Council of Elders",
        "placeName": "Throne of Thunder",
        "placeId": "throne-of-thunder",
        "route": "#retail/throne-of-thunder",
        "floor": 1,
        "bossFocus": [
          "Jin’rokh the Breaker",
          "Horridon",
          "Council of Elders"
        ],
        "audio": "/src/audio-tours/raid-throne-of-thunder-zandalari-vanguard-jinrokh-horridon-council.mp3",
        "narration": "Beyond the storm-lashed courtyard awaits the Zandalari vanguard that brought the Thunder King back to life. First charges Jin’rokh the Breaker, a towering troll berserker infused with so much raw storm energy that pools of conductive water crackle beneath his thunderous throws. Across the colossal arena stamps Horridon, War-God Jalak’s armored direhorn siege beast, smashing through four tribal gates teeming with Farraki, Gurubashi, Drakkari, and Amani warriors. Inside the grand chamber beyond sits the Council of Elders, four legendary troll champions bound together by the dark loa Gara’jal, proving how far the Zandalari will go to rebuild their lost empire.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Jin'rokh the Breaker",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Horridon",
            "floor": 2
          },
          {
            "sentence": 3,
            "boss": "Council of Elders",
            "floor": 2
          }
        ]
      },
      {
        "id": "forgotten-depths-tortos-megaera-jikun",
        "eraLabel": "Chapter 3 · The Forgotten Depths",
        "title": "Tortos, Megaera & Ji-Kun’s Abyssal Nest",
        "placeName": "Throne of Thunder",
        "placeId": "throne-of-thunder",
        "route": "#retail/throne-of-thunder",
        "floor": 3,
        "bossFocus": [
          "Tortos",
          "Megaera",
          "Ji-Kun"
        ],
        "audio": "/src/audio-tours/raid-throne-of-thunder-forgotten-depths-tortos-megaera-jikun.mp3",
        "narration": "Shattering the bridge plunges raiders deep beneath the citadel into the Forgotten Depths, where centuries of leaked mogu flesh-shaping magic warped cavern wildlife into mythic nightmares. In the crystal grotto snaps Tortos, a dragon turtle fused with living stone whose spinning shells must be kicked right back to interrupt his earth-shaking stomp. Submerged in an underground lake writhes Megaera, a multi-headed cloud serpent mutated into a hydra of fire, frost, and venom whose severed heads always grow back two at a time. Down in the refuse shaft where mogu dumped their failed experiments roosts Ji-Kun, a giant carrion bird fiercely defending her cliffside nests.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Tortos",
            "floor": 3
          },
          {
            "sentence": 2,
            "boss": "Megaera",
            "floor": 3
          },
          {
            "sentence": 3,
            "boss": "Ji-Kun",
            "floor": 4
          }
        ]
      },
      {
        "id": "halls-of-flesh-shaping-durumu-animus",
        "eraLabel": "Chapter 4 · Halls of Flesh-Shaping",
        "title": "Durumu, Primordius & the Dark Animus",
        "placeName": "Throne of Thunder",
        "placeId": "throne-of-thunder",
        "route": "#retail/throne-of-thunder",
        "floor": 5,
        "bossFocus": [
          "Durumu the Forgotten",
          "Primordius",
          "Dark Animus"
        ],
        "audio": "/src/audio-tours/raid-throne-of-thunder-halls-of-flesh-shaping-durumu-animus.mp3",
        "narration": "Climbing back into the citadel’s sinister laboratories reveals the cruel artistry of mogu flesh-shaping. Floating down a shadowed corridor drifts Durumu the Forgotten, a grotesque multi-eyed aberration molded to peer into mortal hearts for treason, sweeping lethal prismatic beams and shifting labyrinths of disintegration across the stone ring. In the blood-slicked breeding pits slithers Primordius, a mutated saurok bathed in primordial Titan fluids that twist both monster and raider alike. Guarding the vault exit stands the Dark Animus, a towering iron golem powered by living crimson anima distilled from countless slain slaves, awakening in terrible precision as its smaller vessels drain.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 5
          },
          {
            "sentence": 1,
            "boss": "Durumu the Forgotten",
            "floor": 5
          },
          {
            "sentence": 2,
            "boss": "Primordius",
            "floor": 5
          },
          {
            "sentence": 3,
            "boss": "Dark Animus",
            "floor": 5
          }
        ]
      },
      {
        "id": "pinnacle-of-storms-iron-qon-twin-empyreans",
        "eraLabel": "Chapter 5 · Pinnacle of Storms",
        "title": "Iron Qon & the Twin Empyreans",
        "placeName": "Throne of Thunder",
        "placeId": "throne-of-thunder",
        "route": "#retail/throne-of-thunder",
        "floor": 6,
        "bossFocus": [
          "Iron Qon",
          "Twin Empyreans"
        ],
        "audio": "/src/audio-tours/raid-throne-of-thunder-pinnacle-of-storms-iron-qon-twin-empyreans.mp3",
        "narration": "High in the gale-swept terraces of the Pinnacle of Storms stands Lei Shen’s inner royal guard. Across the open courtyard rides Iron Qon, a merciless mogu general who switches between three elemental quilen mounts: Ro’shak of scorching flame, Quet’zal of howling lightning, and Dam’ren of biting frost, before dismounting in fierce defiance. Inside the moonlit celestial gallery beyond wait the Twin Empyreans, Lu’lin and Suen, the only two female mogu known to history, sculpted in twin reflections of night and blazing day. Weaving constellations across the marble floor under the Celestial Guardians’ gaze, they fight as the final veil before the Thunder King.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 6
          },
          {
            "sentence": 1,
            "boss": "Iron Qon",
            "floor": 6
          },
          {
            "sentence": 2,
            "boss": "Twin Empyreans",
            "floor": 6
          }
        ]
      },
      {
        "id": "lei-shen-raden-stolen-thunder",
        "eraLabel": "Chapter 6 · Throne & Hidden Vault",
        "title": "Lei Shen the Thunder King & Keeper Ra-den",
        "placeName": "Throne of Thunder",
        "placeId": "throne-of-thunder",
        "route": "#retail/throne-of-thunder",
        "floor": 7,
        "bossFocus": [
          "Lei Shen",
          "Ra-den"
        ],
        "audio": "/src/audio-tours/raid-throne-of-thunder-lei-shen-raden-stolen-thunder.mp3",
        "narration": "At the spire’s lightning-wreathed apex rises Lei Shen, the Thunder King, wielding the crackling conduits of his own citadel like an orchestra of storms. Charging quadrants of the floor with bouncing lightning, static shocks, and howling winds, the emperor fights with awe-inspiring majesty until his stolen Titan heart finally stops. Yet beneath his shattered throne lies a secret hidden for twelve millennia: the vaulted prison of Ra-den, Highkeeper of the Titans. Stripped of his power by Lei Shen long ago and broken by learning that the Titan Pantheon had perished in the cosmos, Ra-den duels heroes in despair before rediscovering a fragile spark of hope in mortal courage.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Lei Shen",
            "floor": 7
          },
          {
            "sentence": 2,
            "boss": "Ra-den",
            "floor": 8
          }
        ]
      }
    ]
  },
  {
    "id": "raid-siege-of-orgrimmar",
    "category": "raid-chronicle",
    "raidId": "siege-of-orgrimmar",
    "expansion": "mists",
    "title": "Siege of Orgrimmar: Reckoning of the Warchief",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/raid-siege-of-orgrimmar.mp3",
    "regionLabel": "Pandaria & Kalimdor · Orgrimmar",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Follow the war against Warchief Garrosh Hellscream from the blighted Vale of Eternal Blossoms and Durotar’s beaches through Orgrimmar’s streets, General Nazgrim’s final duty, and the Underhold.",
    "stops": [
      {
        "id": "vale-scarred-heart-of-yshaarj",
        "eraLabel": "Chapter 1 · The Shattered Vale",
        "title": "The Heart of Y’Shaarj & the Darkspear Rebellion",
        "placeName": "Vale of Eternal Blossoms",
        "placeId": "vale-of-eternal-blossoms",
        "route": "#retail/pandaria/vale-of-eternal-blossoms",
        "audio": "/src/audio-tours/raid-siege-of-orgrimmar-vale-scarred-heart-of-yshaarj.mp3",
        "narration": "Siege of Orgrimmar: Reckoning of the Warchief, an audio tour by WoWCosmos. Consumed by visions of a pure, unstoppable True Horde, Warchief Garrosh Hellscream tore the dried Heart of the Old God Y’Shaarj from its Titan vault and plunged it straight into the sacred Pools of Power beneath the Vale of Eternal Blossoms. In one horrifying pulse of violet shadow, golden meadows withered into black ash and the seventh Sha awoke at last. Horrified by Garrosh’s tyranny, Vol’jin’s Darkspear rebels forged an uneasy truce with King Varian Wrynn’s Alliance fleets. Before storming Orgrimmar itself, champions first descended into the ruined Vale to cleanse the corruption left in his wake."
      },
      {
        "id": "vale-sorrows-immerseus-sha-of-pride",
        "eraLabel": "Chapter 2 · Vale of Eternal Sorrows",
        "title": "Immerseus, Fallen Protectors, Norushen & Sha of Pride",
        "placeName": "Siege of Orgrimmar",
        "placeId": "siege-of-orgrimmar",
        "route": "#retail/siege-of-orgrimmar",
        "floor": 2,
        "bossFocus": [
          "Immerseus",
          "The Fallen Protectors",
          "Norushen",
          "Sha of Pride"
        ],
        "audio": "/src/audio-tours/raid-siege-of-orgrimmar-vale-sorrows-immerseus-sha-of-pride.mp3",
        "narration": "Inside the poisoned aqueducts beneath the Vale swells Immerseus, the gentle water elemental of the sacred pools twisted into a weeping torrent of black sorrow that heroes must repeatedly cleanse rather than destroy. Above in the blighted courtyard linger Rook Stonetoe, He Softfoot, and Sun Tenderheart, Golden Lotus guardians whose grief froze their spirits in desperate battle. Deeper inside the Titan vault, the construct Norushen purges mortal hearts of lingering arrogance before unlocking the prison of the Sha of Pride. Last and deadliest of Emperor Shaohao’s burdens, the towering shadow mocks Alliance and Horde alike before collapsing, freeing the road to Durotar.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Immerseus",
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "The Fallen Protectors",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Norushen",
            "floor": 3
          },
          {
            "sentence": 3,
            "boss": "Sha of Pride",
            "floor": 3
          }
        ]
      },
      {
        "id": "gates-of-retribution-galakras-nazgrim",
        "eraLabel": "Chapter 3 · Gates of Retribution",
        "title": "Galakras, Iron Juggernaut, Dark Shaman & Nazgrim",
        "placeName": "Siege of Orgrimmar",
        "placeId": "siege-of-orgrimmar",
        "route": "#retail/siege-of-orgrimmar",
        "floor": 4,
        "bossFocus": [
          "Galakras",
          "Iron Juggernaut",
          "Kor’kron Dark Shaman",
          "General Nazgrim"
        ],
        "audio": "/src/audio-tours/raid-siege-of-orgrimmar-gates-of-retribution-galakras-nazgrim.mp3",
        "narration": "Landing under cannon fire at Bladefist Bay, fleets clash with Warlord Zaela’s Dragonmaw sky-riders and their monstrous proto-drake Galakras before smashing through the Iron Juggernaut, a mechanical scorpion guarding Orgrimmar’s main gate. Inside the besieged capital, Kor’kron Dark Shaman Haromm and Kardris twist enslaved elements into foul ash and toxic ooze through the Valley of Strength. Blocking the descent into the Cleft of Shadow stands the raid’s most heartbreaking adversary: General Nazgrim. A lifelong Horde soldier who rose from humble grunt beside Azeroth’s heroes, Nazgrim knows Garrosh is wrong yet refuses to break his sacred oath, dying with warrior’s honor on his own blade.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Galakras",
            "floor": 4
          },
          {
            "sentence": 0,
            "match": "Iron Juggernaut",
            "boss": "Iron Juggernaut",
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "Kor'kron Dark Shaman",
            "floor": 5
          },
          {
            "sentence": 2,
            "boss": "General Nazgrim",
            "floor": 7
          }
        ]
      },
      {
        "id": "underhold-malkorok-spoils-thok",
        "eraLabel": "Chapter 4 · The Underhold",
        "title": "Malkorok, Spoils of Pandaria & Thok",
        "placeName": "Siege of Orgrimmar",
        "placeId": "siege-of-orgrimmar",
        "route": "#retail/siege-of-orgrimmar",
        "floor": 8,
        "bossFocus": [
          "Malkorok",
          "Spoils of Pandaria",
          "Thok the Bloodthirsty"
        ],
        "audio": "/src/audio-tours/raid-siege-of-orgrimmar-underhold-malkorok-spoils-thok.mp3",
        "narration": "Beneath Orgrimmar’s dusty canyon stretches the Underhold, a sprawling subterranean war fortress carved in secret by Garrosh’s engineers. Guarding the main vault stands Malkorok, the Warchief’s most ruthless Blackrock enforcer, who eagerly drank the dark essence of Y’Shaarj to become a towering juggernaut of purple rage. Deeper inside lie massive storehouses packed with stolen mogu relics and mantid weapons: the Spoils of Pandaria, whose automated defense systems must be disarmed before they detonate. In the beast cages nearby roars Thok the Bloodthirsty, a colossal armored devilsaur captured from the Isle of Giants, snapping its chains and rampaging through the blood-slicked gallery.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 8
          },
          {
            "sentence": 1,
            "boss": "Malkorok",
            "floor": 8
          },
          {
            "sentence": 2,
            "boss": "Spoils of Pandaria",
            "floor": 9
          },
          {
            "sentence": 3,
            "boss": "Thok the Bloodthirsty",
            "floor": 9
          }
        ]
      },
      {
        "id": "blackfuse-paragons-of-the-klaxxi",
        "eraLabel": "Chapter 5 · Downfall Assembly",
        "title": "Siegecrafter Blackfuse & the Paragons of the Klaxxi",
        "placeName": "Siege of Orgrimmar",
        "placeId": "siege-of-orgrimmar",
        "route": "#retail/siege-of-orgrimmar",
        "floor": 10,
        "bossFocus": [
          "Siegecrafter Blackfuse",
          "Paragons of the Klaxxi"
        ],
        "audio": "/src/audio-tours/raid-siege-of-orgrimmar-blackfuse-paragons-of-the-klaxxi.mp3",
        "narration": "At the industrial heart of the Underhold spins the gleaming assembly line of Siegecrafter Helix Blackfuse, the brilliant goblin mercenary who built the Iron Star engines and shredder walkers powering Garrosh’s war machine. Racing along moving conveyor belts to sabotage sawblades and electromagnets, raiders dismantle his mechanical genius piece by piece. Beyond the forge waits a chilling betrayal: the nine Paragons of the Klaxxi. Once staunch allies who fought beside heroes in the Dread Wastes, the ancient mantid champions swore loyalty to their Old God creator long ago; hearing Y’Shaarj’s Heart beat again in Garrosh’s throne room, they honor their oldest oath and fight to the last.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Siegecrafter Blackfuse",
            "floor": 10
          },
          {
            "sentence": 2,
            "boss": "Paragons of the Klaxxi",
            "floor": 11
          }
        ]
      },
      {
        "id": "garrosh-hellscream-inner-sanctum",
        "eraLabel": "Chapter 6 · The Inner Sanctum",
        "title": "Garrosh Hellscream & the Broken True Horde",
        "placeName": "Siege of Orgrimmar",
        "placeId": "siege-of-orgrimmar",
        "route": "#retail/siege-of-orgrimmar",
        "floor": 12,
        "bossFocus": [
          "Garrosh Hellscream"
        ],
        "audio": "/src/audio-tours/raid-siege-of-orgrimmar-garrosh-hellscream-inner-sanctum.mp3",
        "narration": "Inside the cavernous Inner Sanctum hangs the pulsing Heart of Y’Shaarj above Garrosh Hellscream’s obsidian throne. After striking down Thrall’s elemental call, the defiant Warchief unleashes rolling Iron Stars before drawing the Old God’s shadow directly into his own flesh, dragging champions through nightmarish visions of a burning Stormwind Harbor and a ruined Pandaria. Even as Y’Shaarj’s twisted power swells him into a horned colossus, Garrosh insists he is no slave, only a conqueror bending chaos to his will. When he finally collapses, Taran Zhu stays Thrall’s hammer so Garrosh can face trial in Pandaria, while Vol’jin rises as the new Warchief.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Garrosh Hellscream",
            "floor": 12
          }
        ]
      }
    ]
  },
  {
    "id": "raid-mogushan-vaults",
    "category": "raid-chronicle",
    "raidId": "mogushan-vaults",
    "expansion": "mists",
    "title": "Mogu’shan Vaults: Secrets of the Thunder King",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/pandaria-mists.mp3",
    "regionLabel": "Pandaria · Kun-Lai Summit",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Unlock the ancient Titan-mogu treasure house high atop Kun-Lai Summit, battling living jade quilen, restless mogu emperors, the celestial dragon Elegon, and the automated army of the Will of the Emperor.",
    "stops": [
      {
        "id": "kun-lai-summit-mogu-vaults",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Forbidden Vault of Kun-Lai",
        "placeName": "Kun-Lai Summit",
        "placeId": "kun-lai-summit",
        "route": "#retail/pandaria/kun-lai-summit",
        "audio": "/src/audio-tours/raid-mogushan-vaults-kun-lai-summit-mogu-vaults.mp3",
        "narration": "Mogu’shan Vaults: Secrets of the Thunder King, an audio tour by WoWCosmos. High upon the wind-swept peaks of Kun-Lai Summit stand the towering bronze doors of Mogu’shan Vaults, sealed for millennia behind swirling mountain mist. Long before the pandaren won their freedom, the stone-fleshed mogu built this imperial repository around a far older secret: the Engine of Nalak’sha, a Titan creation machine capable of forging living armies from stone. When Zandalari trolls began probing the outer halls to resurrect the ancient mogu dynasty, Lorewalker Cho called brave explorers to unlock the vaults before their forgotten power fell into ruthless hands."
      },
      {
        "id": "dais-conquerors-stone-guard-feng",
        "eraLabel": "Chapter 2 · Dais of Conquerors",
        "title": "The Stone Guard & Feng the Accursed",
        "placeName": "Mogu’shan Vaults",
        "placeId": "mogushan-vaults",
        "route": "#retail/mogushan-vaults",
        "floor": 1,
        "bossFocus": [
          "The Stone Guard",
          "Feng the Accursed"
        ],
        "audio": "/src/audio-tours/raid-mogushan-vaults-dais-conquerors-stone-guard-feng.mp3",
        "narration": "Stepping inside the grand terraced atrium wakes centuries-old stone sentinels sworn to protect imperial treasures. Prowling the entry hall are The Stone Guard, animated quilen hounds carved from amethyst, cobalt, jade, and jasper that petrify intruders in solid crystal unless tanks skillfully separate and overload their elemental resonance. Beyond the first staircase stands Feng the Accursed, a disgraced ancient warlord condemned to guard the vaults in ghostly torment, drawing stolen lightning, fire, and arcane fury from monumental statues of forgotten emperors. Laying Feng’s bitter spirit to rest opens the inner Repository.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "The Stone Guard",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Feng the Accursed",
            "floor": 1
          }
        ]
      },
      {
        "id": "repository-garajal-spiritbinder",
        "eraLabel": "Chapter 3 · The Spirit Realm",
        "title": "Gara’jal the Spiritbinder’s Crossing",
        "placeName": "Mogu’shan Vaults",
        "placeId": "mogushan-vaults",
        "route": "#retail/mogushan-vaults",
        "floor": 2,
        "bossFocus": [
          "Gara'jal the Spiritbinder"
        ],
        "audio": "/src/audio-tours/raid-mogushan-vaults-repository-garajal-spiritbinder.mp3",
        "narration": "In the shadowy halls of the Repository, Lorewalker Cho discovers that the Zandalari expedition has already breached the royal tombs. Leading their raid is Gara’jal the Spiritbinder, a grinning troll shadow-mystic eager to plunder the mogu’s forbidden soul-binding craft for the Thunder King’s resurrection. Linking champions with cursed voodoo dolls while tearing others straight out of their bodies into the ghostly Spirit Realm, Gara’jal forces heroes to fight simultaneously in two worlds, banishing shadowy minions beyond the veil before their echoes shatter the living raid. Defeating the Spiritbinder reveals the waking tombs of ancient warlords.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Gara'jal the Spiritbinder",
            "floor": 2
          }
        ]
      },
      {
        "id": "repository-spirit-kings",
        "eraLabel": "Chapter 4 · Tombs of the Emperors",
        "title": "The Spirit Kings of Old Pandaria",
        "placeName": "Mogu’shan Vaults",
        "placeId": "mogushan-vaults",
        "route": "#retail/mogushan-vaults",
        "floor": 2,
        "bossFocus": [
          "The Spirit Kings"
        ],
        "audio": "/src/audio-tours/raid-mogushan-vaults-repository-spirit-kings.mp3",
        "narration": "Even in death, Gara’jal’s parting curse awakens the four most feared tyrants ever to wear the mogu crown. Inside a monumental burial chamber rise The Spirit Kings in relentless succession: Qiang the Merciless with his brutal flanking phalanxes, Subetai the Swift pinning enemies with merciless volleys, Zian of the Endless Shadow flooding the floor with dark orbs, and Meng the Demented swinging wildly between maddened rage and cowardice. Even after each ruler falls, their restless ghost lingers to haunt the chamber until all four dynasties are silenced, unsealing the hidden Titan vault beneath the mountain.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "The Spirit Kings",
            "floor": 2
          }
        ]
      },
      {
        "id": "forge-endless-elegon",
        "eraLabel": "Chapter 5 · The Celestial Starlight",
        "title": "Elegon, Guardian of the Titan Engine",
        "placeName": "Mogu’shan Vaults",
        "placeId": "mogushan-vaults",
        "route": "#retail/mogushan-vaults",
        "floor": 3,
        "bossFocus": [
          "Elegon"
        ],
        "audio": "/src/audio-tours/raid-mogushan-vaults-forge-endless-elegon.mp3",
        "narration": "Crossing through a concealed archway reveals an astonishing sight that leaves Lorewalker Cho breathless: pure Titan architecture shimmering with celestial starlight. Hovering above a radiant energy floor glides Elegon, an astral cloud serpent forged from living constellations to protect the Engine of Nalak’sha. As energy sparks race toward six towering pillars, heroes dance across the glowing platform, stepping back to solid stone moments before the starlight floor vanishes into a bottomless chasm. Bringing down this majestic cosmic guardian exposes the final chamber where the ancient mogu emperors forged their immortal clay legions.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Elegon",
            "floor": 3
          }
        ]
      },
      {
        "id": "forge-endless-will-of-the-emperor",
        "eraLabel": "Chapter 6 · Forge of the Endless",
        "title": "Will of the Emperor & the Terracotta Host",
        "placeName": "Mogu’shan Vaults",
        "placeId": "mogushan-vaults",
        "route": "#retail/mogushan-vaults",
        "floor": 3,
        "bossFocus": [
          "Will of the Emperor"
        ],
        "audio": "/src/audio-tours/raid-mogushan-vaults-forge-endless-will-of-the-emperor.mp3",
        "narration": "At the deepest point of Mogu’shan Vaults stands a vast gallery lined with hundreds of silent terracotta warriors awaiting the spark of life. Triggering the Titan engine unleashes the Will of the Emperor, awakening waves of relentless stone courages, rages, and strengths alongside two colossal armored titans, Jan-xi and Qin-xi. To survive their sweeping golden arcs and crushing stomps, warriors must duck and weave in rhythmic precision, earning brief openings for devastating opportunistic strikes. Shutting down the colossal warlords silences the Engine of Nalak’sha forever, preserving Pandaria’s peace and uncovering the mogu’s true Titan origins.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Will of the Emperor",
            "floor": 3
          }
        ]
      }
    ]
  },
  {
    "id": "raid-heart-of-fear",
    "category": "raid-chronicle",
    "raidId": "heart-of-fear",
    "expansion": "mists",
    "title": "Heart of Fear: Madness of the Mantid",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/pandaria-mists.mp3",
    "regionLabel": "Pandaria · Dread Wastes",
    "durationLabel": "~5 min · 6 chapters",
    "summary": "Breach the amber-drenched palace of the mantid empire in the Dread Wastes, confronting Imperial Vizier Zor’lok, Garalon, Amber-Shaper Un’sok, and Sha-possessed Grand Empress Shek’zeer.",
    "stops": [
      {
        "id": "dread-wastes-mantid-swarm",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Swarm Driven by Dread",
        "placeName": "Dread Wastes",
        "placeId": "dread-wastes",
        "route": "#retail/pandaria/dread-wastes",
        "audio": "/src/audio-tours/raid-heart-of-fear-dread-wastes-mantid-swarm.mp3",
        "narration": "Heart of Fear: Madness of the Mantid, an audio tour by WoWCosmos. Beyond the Serpent’s Spine wall stretch the shadowed roots of the Dread Wastes, homeland of the proud insectoid mantid empire. Every century, the mantid send a disciplined swarm against the wall to cull their weak and preserve their finest warriors. Yet this cycle came early and in blind panic: the Sha of Fear had whispered its way into the heart of Grand Empress Shek’zeer, driving her to throw her entire civilization into suicidal war. Aided by the ancient Klaxxi Paragons, heroes marched straight into her amber palace to sever the corruption."
      },
      {
        "id": "oratorium-zorlok-tayak",
        "eraLabel": "Chapter 2 · Oratorium of the Voice",
        "title": "Imperial Vizier Zor’lok & Blade Lord Ta’yak",
        "placeName": "Heart of Fear",
        "placeId": "heart-of-fear",
        "route": "#retail/heart-of-fear",
        "floor": 1,
        "bossFocus": [
          "Imperial Vizier Zor'lok",
          "Blade Lord Ta'yak"
        ],
        "audio": "/src/audio-tours/raid-heart-of-fear-oratorium-zorlok-tayak.mp3",
        "narration": "Inside the soaring amber halls of the Oratorium of the Voice, the empress’s fanatical court rallies to silence every dissenter. Flitting between elevated podiums echoes Imperial Vizier Zor’lok, the manic mouthpiece of Shek’zeer, unleashing hypnotic voice waves and whirling sonic rings that heroes evade beneath protective noise-canceling domes. Beyond the corridor of roaring windstorms awaits Blade Lord Ta’yak, legendary weaponmaster of the mantid army, who strikes from invisibility and sweeps the entire raid down a howling tempest corridor until his peerless blades are finally stilled.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Imperial Vizier Zor'lok",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Blade Lord Ta'yak",
            "floor": 1
          }
        ]
      },
      {
        "id": "amber-bridge-garalon",
        "eraLabel": "Chapter 3 · The Crushed Pavilion",
        "title": "Garalon, the Living Siege Engine",
        "placeName": "Heart of Fear",
        "placeId": "heart-of-fear",
        "route": "#retail/heart-of-fear",
        "floor": 2,
        "bossFocus": [
          "Garalon"
        ],
        "audio": "/src/audio-tours/raid-heart-of-fear-amber-bridge-garalon.mp3",
        "narration": "Stepping out onto the massive central nave brings raiders face to face with the largest kunchong siege beast ever bred by the mantid. Garalon lumbers relentlessly after whichever scout carries his pungent pheromones, trailing burning golden pools around the perimeter while unleashing bone-jarring crushes whenever anyone strays beneath his belly. By dashing underneath his massive flank to shatter each of his four armored legs in turn, agile champions slow the colossal behemoth down and bring the living fortress crashing through the amber floor.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Garalon",
            "floor": 2
          }
        ]
      },
      {
        "id": "sky-balcony-meljarak",
        "eraLabel": "Chapter 4 · The Warlord’s Terrace",
        "title": "Wind Lord Mel’jarak & the Mantid Swarm",
        "placeName": "Heart of Fear",
        "placeId": "heart-of-fear",
        "route": "#retail/heart-of-fear",
        "floor": 2,
        "bossFocus": [
          "Wind Lord Mel'jarak"
        ],
        "audio": "/src/audio-tours/raid-heart-of-fear-sky-balcony-meljarak.mp3",
        "narration": "High upon a windswept terrace overlooking the Dread Wastes stands the supreme field commander of the mantid armies. Wind Lord Mel’jarak fights surrounded by nine elite bodyguards, battle-menders, amber-trappers, and blademasters, that share health by squad and can be impaled into stasis using salvaged mantid spears. Every fallen platoon drives Mel’jarak into deeper recklessness, flinging spinning whirling blades and explosive amber wind bombs across the terrace until the proud general falls beside his shattered banner.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Wind Lord Mel'jarak",
            "floor": 2
          }
        ]
      },
      {
        "id": "amber-vault-unsok",
        "eraLabel": "Chapter 5 · The Amber Laboratory",
        "title": "Amber-Shaper Un’sok & the Living Constructs",
        "placeName": "Heart of Fear",
        "placeId": "heart-of-fear",
        "route": "#retail/heart-of-fear",
        "floor": 2,
        "bossFocus": [
          "Amber-Shaper Un'sok"
        ],
        "audio": "/src/audio-tours/raid-heart-of-fear-amber-vault-unsok.mp3",
        "narration": "Deep inside a glowing golden workshop, the mantid’s most brilliant scientist has turned kypari resin into a weapon of nightmare. Amber-Shaper Un’sok twists living raiders straight into hulking mutated amber constructs, forcing transformed heroes to fight for control of their own willpower and interrupt deadly amber explosions before devouring golden pools to stay alive. Even when Un’sok unleashes his towering Amber Monstrosity, heroes turn his own mutated creations against him, shattering his laboratory and clearing the descent to the empress’s throne.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Amber-Shaper Un'sok",
            "floor": 2
          }
        ]
      },
      {
        "id": "throne-of-fear-shekzeer",
        "eraLabel": "Chapter 6 · Heart of Fear",
        "title": "Grand Empress Shek’zeer’s Final Cry",
        "placeName": "Heart of Fear",
        "placeId": "heart-of-fear",
        "route": "#retail/heart-of-fear",
        "floor": 2,
        "bossFocus": [
          "Grand Empress Shek'zeer"
        ],
        "audio": "/src/audio-tours/raid-heart-of-fear-throne-of-fear-shekzeer.mp3",
        "narration": "Within the darkened core of the palace pulses an ancient heart of Sha shadow cradling a monarch consumed by terror. Grand Empress Shek’zeer batters invaders with dissonant sonic fields that drain health until balanced precisely, before retreating inside a protective cocoon while waves of loyal windblades and amber trappers swarm the chamber. In her desperate final phase, raw black-and-white terror erupts around her throne until mortal champions strike the possessed empress down, driving the Sha of Fear fleeing east toward the tranquil Terrace of Endless Spring.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Grand Empress Shek'zeer",
            "floor": 2
          }
        ]
      }
    ]
  },
  {
    "id": "raid-terrace-of-endless-spring",
    "category": "raid-chronicle",
    "raidId": "terrace-of-endless-spring",
    "expansion": "mists",
    "title": "Terrace of Endless Spring: Shadow Over the Waters",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/pandaria-mists.mp3",
    "regionLabel": "Pandaria · The Veiled Stair",
    "durationLabel": "~4 min · 5 chapters",
    "summary": "Ascend the misty stairs of Pandaria to cleanse the sacred Terrace of Endless Spring, freeing the corrupted Protectors, Tsulong, and Lei Shi before banishing the Sha of Fear.",
    "stops": [
      {
        "id": "veiled-stair-sacred-terrace",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Purest Sanctuary of Pandaria",
        "placeName": "The Veiled Stair",
        "placeId": "the-veiled-stair",
        "route": "#retail/pandaria/the-veiled-stair",
        "audio": "/src/audio-tours/raid-terrace-of-endless-spring-veiled-stair-sacred-terrace.mp3",
        "narration": "Terrace of Endless Spring: Shadow Over the Waters, an audio tour by WoWCosmos. Tucked high above the misty cliffs of the Veiled Stair rests the Terrace of Endless Spring, a tranquil jade pavilion whose enchanted waters nourished the Vale of Eternal Blossoms for ages. When mortal heroes drove the Sha of Fear out of the mantid palace in the Dread Wastes, the towering spirit of terror fled straight to this sacred refuge. Drinking greedily from its pure springs, the Sha turned the terrace’s ancient guardians into frenzied servants of darkness."
      },
      {
        "id": "outer-pool-protectors-endless",
        "eraLabel": "Chapter 2 · The Outer Pool",
        "title": "Protectors of the Endless: Kaolan, Regail & Asani",
        "placeName": "Terrace of Endless Spring",
        "placeId": "terrace-of-endless-spring",
        "route": "#retail/terrace-of-endless-spring",
        "floor": 1,
        "bossFocus": [
          "Protectors of the Endless"
        ],
        "audio": "/src/audio-tours/raid-terrace-of-endless-spring-outer-pool-protectors-endless.mp3",
        "narration": "Standing knee-deep in the darkening lotus pools wait three venerable jinyu waterspeakers sworn to defend the spring. Twisted by creeping dread, the Protectors of the Endless, Protector Kaolan, Elder Regail, and Elder Asani, turn sacred waters and crackling lightning against intruders. Each time one guardian falls, the surviving elders absorb his corrupted essence and unlock deadlier storm and shadow spells, letting bold warbands choose which protector to defeat last to claim the terrace’s elite blessing. Cleansing all three restores calm to the lower waters.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Protectors of the Endless",
            "floor": 1
          }
        ]
      },
      {
        "id": "sunlit-court-tsulong",
        "eraLabel": "Chapter 3 · Night & Day",
        "title": "Tsulong, the Golden Cloud Serpent",
        "placeName": "Terrace of Endless Spring",
        "placeId": "terrace-of-endless-spring",
        "route": "#retail/terrace-of-endless-spring",
        "floor": 1,
        "bossFocus": [
          "Tsulong"
        ],
        "audio": "/src/audio-tours/raid-terrace-of-endless-spring-sunlit-court-tsulong.mp3",
        "narration": "On the upper courtyard coils a noble golden cloud serpent torn painfully between light and shadow. During the dark Night phase, Tsulong falls prey to Sha corruption, sweeping the court with shadow breaths and nightmares while heroes gather inside narrow sunbeams to purge their creeping dread. When dawn breaks in the Day phase, Tsulong sheds his darkness and begs healers to pour life-giving light directly into his wounded scales while warriors cut down embodied terrors racing toward him. Fully restoring the serpent’s radiant vitality breaks the Sha’s hold forever.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Tsulong",
            "floor": 1
          }
        ]
      },
      {
        "id": "mirror-basin-lei-shi",
        "eraLabel": "Chapter 4 · The Shimmering Basin",
        "title": "Lei Shi, Spirit of the Waters",
        "placeName": "Terrace of Endless Spring",
        "placeId": "terrace-of-endless-spring",
        "route": "#retail/terrace-of-endless-spring",
        "floor": 1,
        "bossFocus": [
          "Lei Shi"
        ],
        "audio": "/src/audio-tours/raid-terrace-of-endless-spring-mirror-basin-lei-shi.mp3",
        "narration": "Beyond Tsulong’s court trembles the once-playful water spirit who watched over the terrace’s glistening waterfalls. Overwhelmed by panic as black mist swallowed her home, Lei Shi lashes out blindly with freezing sprays and rushing currents that shove heroes backward across the water while vanishing into mist to play frantic hide-and-seek around the basin. Gently overcoming her fear without destroying her essence snaps the spirit free from the Sha’s terror, parting the dark veil above the final lotus altar.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Lei Shi",
            "floor": 1
          }
        ]
      },
      {
        "id": "dread-altar-sha-of-fear",
        "eraLabel": "Chapter 5 · The Eclipse Altar",
        "title": "The Sha of Fear & the Wall of Light",
        "placeName": "Terrace of Endless Spring",
        "placeId": "terrace-of-endless-spring",
        "route": "#retail/terrace-of-endless-spring",
        "floor": 1,
        "bossFocus": [
          "Sha of Fear"
        ],
        "audio": "/src/audio-tours/raid-terrace-of-endless-spring-dread-altar-sha-of-fear.mp3",
        "narration": "Towering at the summit of the terrace looms the physical manifestation of Emperor Shaohao’s deepest dread. The Sha of Fear hurls strike teams across the mist onto outer shrines to duel ghostly pandaren archers while those on the central dais shelter within a glowing golden triangle of Pure Light to survive its terrifying Breath of Fear. On its fiercest stand, the Sha drags the entire raid into an endless black sea lit only by a single shared champion’s light until mortal courage shatters the phantom forever and sunlight breaks once more over the Endless Spring.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Sha of Fear",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-blackrock-foundry",
    "category": "raid-chronicle",
    "raidId": "blackrock-foundry",
    "expansion": "warlords",
    "title": "Blackrock Foundry: Furnace of the Iron Horde",
    "voiceKey": "arkadius",
    "theme": "/src/audio-tours/themes/raid-blackrock-foundry.mp3",
    "regionLabel": "Draenor · Gorgrond",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Infiltrate Warlord Blackhand’s colossal ironworks in Gorgrond, battling Gruul, the Blast Furnace, Hans’gar and Franzok, Operator Thogar, the Iron Maidens, and Blackhand atop the Crucible.",
    "stops": [
      {
        "id": "gorgrond-iron-war-machine",
        "eraLabel": "Chapter 1 · The Smoking Rift",
        "title": "Gorgrond & the Forges of the Iron Horde",
        "placeName": "Gorgrond",
        "placeId": "gorgrond",
        "route": "#retail/draenor/gorgrond",
        "audio": "/src/audio-tours/raid-blackrock-foundry-gorgrond-iron-war-machine.mp3",
        "narration": "Blackrock Foundry: Furnace of the Iron Horde, an audio tour by WoWCosmos. Across the jagged canyons of alternate Draenor’s Gorgrond rises a monument of black steel, roaring blast chimneys, and molten slag: Blackrock Foundry. Armed with future blueprints smuggled through time by Garrosh Hellscream, Warlord Blackhand transformed his ancestral clan’s smithies into a monstrous industrial complex churning out siege trains, dreadnaughts, and blackrock steel plate. Every blade forged inside these belching halls was meant to conquer Azeroth. After shattering Kargath’s ogre allies at Highmaul, Azeroth’s expedition struck straight at the beating iron heart of the Iron Horde."
      },
      {
        "id": "slagworks-gruul-oregorger-blast-furnace",
        "eraLabel": "Chapter 2 · The Slagworks",
        "title": "Gruul, Oregorger & the Captive Heart of the Mountain",
        "placeName": "Blackrock Foundry",
        "placeId": "blackrock-foundry",
        "route": "#retail/blackrock-foundry",
        "floor": 2,
        "bossFocus": [
          "Gruul",
          "Oregorger",
          "The Blast Furnace"
        ],
        "audio": "/src/audio-tours/raid-blackrock-foundry-slagworks-gruul-oregorger-blast-furnace.mp3",
        "narration": "Deep inside the scorching Slagworks, the Iron Horde’s cruelty toward Draenor’s native giants stands on brutal display. Chained beside the ore pits roars Gruul, the legendary Dragonkiller reduced to a mutilated quarry beast with a massive iron hook bolted where one hand was severed. Through the maze-like storehouses rolls Oregorger, a colossal goren bloated on unprocessed blackrock ore that curls into an unstoppable boulder whenever its hunger flares. At the furnace core burns the foundry’s darkest secret: the Heart of the Mountain, an ancient primal fire fury bound inside iron regulators until heroes shatter its cages and put the tormented elemental to rest.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Gruul",
            "floor": 2
          },
          {
            "sentence": 2,
            "boss": "Oregorger",
            "floor": 2
          },
          {
            "sentence": 3,
            "boss": "The Blast Furnace",
            "floor": 2
          }
        ]
      },
      {
        "id": "black-forge-stamping-presses-kagraz-kromog",
        "eraLabel": "Chapter 3 · The Black Forge",
        "title": "Hans’gar & Franzok, Ka’graz & Kromog",
        "placeName": "Blackrock Foundry",
        "placeId": "blackrock-foundry",
        "route": "#retail/blackrock-foundry",
        "floor": 1,
        "bossFocus": [
          "Hans’gar and Franzok",
          "Flamebender Ka’graz",
          "Kromog"
        ],
        "audio": "/src/audio-tours/raid-blackrock-foundry-black-forge-stamping-presses-kagraz-kromog.mp3",
        "narration": "Sparks shower across the Black Forge, where twin Blackrock brawlers Hans’gar and Franzok leap across roaring conveyor belts beneath towering mechanical stamping presses, grinning as they hurl combatants toward glowing sheets of searing iron. Above the smelting troughs stands Flamebender Ka’graz, mistress of the Burning Blade’s fiery rites, forging white-hot weapons beside her molten cinder wolves. In the quarry cavern beyond towers Kromog, a colossal magnaron giant bound by earth-shattering runes who slams fists of living stone into the floor, forcing champions to anchor themselves inside his own grasping earthen hands to survive his thunderous roars.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Hans'gar and Franzok",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Flamebender Ka'graz",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Kromog",
            "floor": 1
          }
        ]
      },
      {
        "id": "iron-assembly-darmac-operator-thogar",
        "eraLabel": "Chapter 4 · The Iron Assembly",
        "title": "Beastlord Darmac & Operator Thogar’s Grimrail",
        "placeName": "Blackrock Foundry",
        "placeId": "blackrock-foundry",
        "route": "#retail/blackrock-foundry",
        "floor": 4,
        "bossFocus": [
          "Beastlord Darmac",
          "Operator Thogar"
        ],
        "audio": "/src/audio-tours/raid-blackrock-foundry-iron-assembly-darmac-operator-thogar.mp3",
        "narration": "In the beast-pens of the Iron Assembly awaits Beastlord Darmac, a proud Thunderlord hunter who broke Draenor’s fiercest monsters to saddle: the iron-horned clefthoof Cruelfang, the blazing rylak Dreadwing, and the savage wolf Ironcrusher, inheriting each beast’s feral strength as it falls beneath him. Next door stretches the smoking rail yard of Operator Thogar, mastermind of the Grimrail supply line. Fighting directly across four live iron tracks, raiders must listen for blaring whistles and leap out of the path of hurtling armored troop trains, cannon cars, and blazing fire-wagons rolling straight through the battle at breakneck speed.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Beastlord Darmac",
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "Operator Thogar",
            "floor": 4
          }
        ]
      },
      {
        "id": "dread-grotto-iron-maidens",
        "eraLabel": "Chapter 5 · The Dread Grotto",
        "title": "The Iron Maidens & the Dreadnaught Fleet",
        "placeName": "Blackrock Foundry",
        "placeId": "blackrock-foundry",
        "route": "#retail/blackrock-foundry",
        "floor": 1,
        "bossFocus": [
          "The Iron Maidens"
        ],
        "audio": "/src/audio-tours/raid-blackrock-foundry-dread-grotto-iron-maidens.mp3",
        "narration": "Opening onto the foaming black waters of Gorgrond’s hidden sea cave lies the Dread Grotto, drydock for the Iron Horde’s colossal ironclad warships. Guarding the flagship pier are three formidable warrior women known as the Iron Maidens: Admiral Gar’an, a dead-eye rifle commander; Enforcer Sorka, a shadowed blade-dancer; and Marak the Bloodied, a brutal Frostwolf exile steeped in blood magic. Boarding the dreadnaught deck mid-battle to sabotage its massive bombardment cannons before the vessel reduces the pier to splinters, champions sink the Iron Horde’s naval dream and unlock the soaring lift to Blackhand’s Crucible.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "The Iron Maidens",
            "floor": 1
          }
        ]
      },
      {
        "id": "crucible-warlord-blackhand-fall",
        "eraLabel": "Chapter 6 · The Crucible",
        "title": "Warlord Blackhand & the Shattered Foundry",
        "placeName": "Blackrock Foundry",
        "placeId": "blackrock-foundry",
        "route": "#retail/blackrock-foundry",
        "floor": 5,
        "bossFocus": [
          "Blackhand"
        ],
        "audio": "/src/audio-tours/raid-blackrock-foundry-crucible-warlord-blackhand-fall.mp3",
        "narration": "At the roaring apex of the foundry stands Warlord Blackhand, skin charred black and glowing with elemental fire from the day he plunged his arm into the molten heart of the mountain to save his clan. Wielding his titanic hammer Blackhand with terrifying glee, he rains demolition slag until the entire steel floor collapses beneath the raid. Dropping into the mid-level storeroom amid armored siege engines, Blackhand shatters the floor a second time, plunging everyone onto the precarious slag-ringed platform of the Iron Crucible. Amid blinding heat and shattering smash blows, the greatest smith of Draenor falls, breaking the Iron Horde’s spine forever.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Blackhand",
            "floor": 5
          }
        ]
      }
    ]
  },
  {
    "id": "raid-hellfire-citadel",
    "category": "raid-chronicle",
    "raidId": "hellfire-citadel",
    "expansion": "warlords",
    "title": "Hellfire Citadel: The Fel Shadow of Draenor",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/raid-hellfire-citadel.mp3",
    "regionLabel": "Draenor · Tanaan Jungle",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Storm Gul’dan’s corrupted Iron Horde bastion in Tanaan Jungle, confronting Kilrogg Deadeye, Gorefiend, Socrethar, Tyrant Velhari, Mannoroth’s resurrected fury, and Archimonde the Defiler at the Black Gate.",
    "stops": [
      {
        "id": "tanaan-fel-citadel-usurpation",
        "eraLabel": "Chapter 1 · The Poisoned Jungle",
        "title": "Gul’dan’s Coup in Tanaan Jungle",
        "placeName": "Tanaan Jungle",
        "placeId": "tanaan-jungle",
        "route": "#retail/draenor/tanaan-jungle",
        "audio": "/src/audio-tours/raid-hellfire-citadel-tanaan-fel-citadel-usurpation.mp3",
        "narration": "Hellfire Citadel: The Fel Shadow of Draenor, an audio tour by WoWCosmos. When Garrosh’s Iron Horde faltered at Blackrock Foundry, the shadow warlock Gul’dan stepped out of the ruins to claim the destiny Grommash Hellscream had once spurned. Chaining the defeated Warchief in torment, Gul’dan offered the remaining orc clans the burning blood of Mannoroth, turning Tanaan’s lush emerald jungle into a toxic waste of glowing green craters. Towering above the blighted canopy rose Hellfire Citadel, rebuilt around the Black Gate itself as a cosmic beacon for the Burning Legion. Alongside Khadgar, Yrel, and Grommash’s own defectors, champions assaulted the fortress before its ultimate master stepped through."
      },
      {
        "id": "iron-bulwark-assault-reaver-kormrok",
        "eraLabel": "Chapter 2 · The Hellfire Breach",
        "title": "Hellfire Assault, Iron Reaver & Kormrok",
        "placeName": "Hellfire Citadel",
        "placeId": "hellfire-citadel",
        "route": "#retail/hellfire-citadel",
        "floor": 1,
        "bossFocus": [
          "Hellfire Assault",
          "Iron Reaver",
          "Kormrok"
        ],
        "audio": "/src/audio-tours/raid-hellfire-citadel-iron-bulwark-assault-reaver-kormrok.mp3",
        "narration": "Battle erupts at the citadel’s outer battlements under the relentless barrage of Siegemaster Mar’tak’s Hellfire Assault, where raiders load salvaged cannons with fel munitions to blast open the iron doors. Beyond the shattered gates strides the Iron Reaver, a towering fel-powered mech forged from Siegecrafter Blackfuse’s stolen schematics, soaring aloft to blanket the courtyard in explosive artillery fire. Inside the Pits of Mannoroth looms Kormrok, an ancient magnaron giant who fled the Iron Horde only to be seized by Gul’dan and forced to leap into glowing pools of shadow, fire, and foul fel sludge that mutate his crushing stone fists.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Hellfire Assault",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Iron Reaver",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Kormrok",
            "floor": 4
          }
        ]
      },
      {
        "id": "court-of-blood-council-kilrogg-gorefiend",
        "eraLabel": "Chapter 3 · Court of Blood",
        "title": "High Council, Kilrogg Deadeye & Gorefiend",
        "placeName": "Hellfire Citadel",
        "placeId": "hellfire-citadel",
        "route": "#retail/hellfire-citadel",
        "floor": 5,
        "bossFocus": [
          "Hellfire High Council",
          "Kilrogg Deadeye",
          "Gorefiend"
        ],
        "audio": "/src/audio-tours/raid-hellfire-citadel-court-of-blood-council-kilrogg-gorefiend.mp3",
        "narration": "Inside the crimson Court of Blood awaits the Hellfire High Council: Dia Darkwhisper, Gurtogg Bloodboil, and Blademaster Jubei’thos, three orc champions whose devotion to the fel turned honor into depravity. Past their hall stands Kilrogg Deadeye, chieftain of the Bleeding Hollow, who long ago plucked out his own eye to foresee his death and drank Mannoroth’s blood willingly to meet his fate. During his final stand, Kilrogg casts warriors into harrowing visions of Stormwind and Undercity falling to the Legion. Deeper within swells Gorefiend, once the Shadowmoon orc Teron’gor, mutated into a ravenous mountain of devoured Draenei souls inside the citadel’s darkened gut.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Hellfire High Council",
            "floor": 5
          },
          {
            "sentence": 1,
            "boss": "Kilrogg Deadeye",
            "floor": 5
          },
          {
            "sentence": 3,
            "boss": "Gorefiend",
            "floor": 2
          }
        ]
      },
      {
        "id": "sargerei-halls-iskar-socrethar-velhari",
        "eraLabel": "Chapter 4 · Halls of the Sargerei",
        "title": "Shadow-Lord Iskar, Socrethar & Tyrant Velhari",
        "placeName": "Hellfire Citadel",
        "placeId": "hellfire-citadel",
        "route": "#retail/hellfire-citadel",
        "floor": 6,
        "bossFocus": [
          "Shadow-Lord Iskar",
          "Socrethar the Eternal",
          "Tyrant Velhari"
        ],
        "audio": "/src/audio-tours/raid-hellfire-citadel-sargerei-halls-iskar-socrethar-velhari.mp3",
        "narration": "High inside the gilded Halls of the Sargerei, Draenor’s betrayed peoples stand twisted into Legion zealots. Shadow-Lord Iskar, an outcast arakkoa promised restored wings by Gul’dan, weaves lethal illusions that can only be pierced by tossing the glowing Eye of Anzu between allies. Beside him strides Socrethar the Eternal, once the noble Exarch Othaar, whose corrupted spirit now pilots a towering Draenic vigilante construct. Rounding out the dark wing is Tyrant Velhari, a ruthless eredar paladin who mocks the Light as a mockery of Order, draining her foes’ health and vitality in cold authoritarian fury.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 6
          },
          {
            "sentence": 1,
            "boss": "Shadow-Lord Iskar",
            "floor": 6
          },
          {
            "sentence": 2,
            "boss": "Socrethar the Eternal",
            "floor": 8
          },
          {
            "sentence": 3,
            "boss": "Tyrant Velhari",
            "floor": 8
          }
        ]
      },
      {
        "id": "felborne-breach-zakuun-xhulhorac-mannoroth",
        "eraLabel": "Chapter 5 · Spire & Destructor’s Rise",
        "title": "Fel Lord Zakuun, Xhul’horac & Mannoroth Reborn",
        "placeName": "Hellfire Citadel",
        "placeId": "hellfire-citadel",
        "route": "#retail/hellfire-citadel",
        "floor": 6,
        "bossFocus": [
          "Fel Lord Zakuun",
          "Xhul’horac",
          "Mannoroth"
        ],
        "audio": "/src/audio-tours/raid-hellfire-citadel-felborne-breach-zakuun-xhulhorac-mannoroth.mp3",
        "narration": "In the torture chambers holding Grommash Hellscream stands Fel Lord Zakuun, a brutal demon tasked with breaking the iron-willed warlord through cruelty alone. Across the shattered Felborne Breach writhes Xhul’horac, a void revenant force-fed raw fel energy until purple shadow and emerald fire violently detonate whenever they touch. Ascending to Destructor’s Rise reveals Gul’dan’s grandest necromancy: pouring dark power into the bleached skeleton of Mannoroth, slain earlier by Grommash. Flesh knits over ancient bone piece by piece as the pit lord rises roaring in full demonic fury until heroes shatter his spires and cast him down a second time.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Fel Lord Zakuun",
            "floor": 6
          },
          {
            "sentence": 1,
            "boss": "Xhul'horac",
            "floor": 7
          },
          {
            "sentence": 2,
            "boss": "Mannoroth",
            "floor": 9
          }
        ]
      },
      {
        "id": "black-gate-archimonde-defiler",
        "eraLabel": "Chapter 6 · The Black Gate",
        "title": "Archimonde the Defiler & Gul’dan’s Exile",
        "placeName": "Hellfire Citadel",
        "placeId": "hellfire-citadel",
        "route": "#retail/hellfire-citadel",
        "floor": 10,
        "bossFocus": [
          "Archimonde"
        ],
        "audio": "/src/audio-tours/raid-hellfire-citadel-black-gate-archimonde-defiler.mp3",
        "narration": "Beneath the swirling green maelstrom of the Black Gate steps the true lord of the Legion’s assault: Archimonde the Defiler, destroyer of Dalaran, crossing space and time to crush Draenor personally. Fighting alongside Khadgar, Yrel, and a newly liberated Grommash Hellscream, champions endure falling doomfire, chained torment, and even a desperate crossing into the Twisting Nether itself. As Archimonde collapses at the foot of the ruined gate, the dying eredar makes one final, fateful gesture: seizing Gul’dan by the throat and hurling the warlock straight through the collapsing portal toward Azeroth, setting the entire Third Invasion of the Burning Legion into motion.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Archimonde",
            "floor": 10
          }
        ]
      }
    ]
  },
  {
    "id": "raid-highmaul",
    "category": "raid-chronicle",
    "raidId": "highmaul",
    "expansion": "warlords",
    "title": "Highmaul: Throne of the Gorian Empire",
    "voiceKey": "adam",
    "theme": "/src/audio-tours/themes/thrall-son-of-frostwolf.mp3",
    "regionLabel": "Draenor · Nagrand",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Fight your way out of Kargath Bladefist’s bloodstained arena and ascend the coastal capital of the Gorian ogre empire in Nagrand, toppling ancient stone breakers, magic-immune champions, and Imperator Mar’gok.",
    "stops": [
      {
        "id": "nagrand-gorian-capital",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Last Seat of the Ogre Emperors",
        "placeName": "Nagrand",
        "placeId": "nagrand-draenor",
        "route": "#retail/draenor/nagrand-draenor",
        "audio": "/src/audio-tours/raid-highmaul-nagrand-gorian-capital.mp3",
        "narration": "Highmaul: Throne of the Gorian Empire, an audio tour by WoWCosmos. Overlooking the sunlit cliffs of western Nagrand rises Highmaul, the grand marbled seat of the ancient Gorian Empire that ruled Draenor long before the rise of the orc clans. Built upon stolen Titan arcane relics and brutal gladiatorial spectacle, the city still commands fear even as the Iron Horde marches across the plains. Seeking to preserve ogre supremacy, Imperator Mar’gok forged an uneasy pact with Grommash Hellscream, welcoming ruthless Shattered Hand warlords into his arena while his own sorcerers studied forbidden breaker magic atop the gleaming central spire."
      },
      {
        "id": "coliseum-kargath-bladefist",
        "eraLabel": "Chapter 2 · The Coliseum",
        "title": "Kargath Bladefist in the Blood Arena",
        "placeName": "Highmaul",
        "placeId": "highmaul",
        "route": "#retail/highmaul",
        "floor": 3,
        "bossFocus": [
          "Kargath Bladefist"
        ],
        "audio": "/src/audio-tours/raid-highmaul-coliseum-kargath-bladefist.mp3",
        "narration": "The assault on Highmaul begins not at the city gates, but as captive gladiators thrust straight onto the roaring sands of the Coliseum before a bloodthirsty ogre crowd. Waiting in the pit is Kargath Bladefist, warchief of the Shattered Hand who once severed his own hand to escape ogre chains, and now returns as the arena’s deadliest champion. Dodging roaring flame pillars, tiger pits, and iron bombers hurling explosives from the stands, heroes win the crowd’s favor and strike Kargath down, breaking out of the arena into the sprawling imperial city below.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Kargath Bladefist",
            "floor": 3
          }
        ]
      },
      {
        "id": "underbelly-butcher-tectus",
        "eraLabel": "Chapter 3 · The Outer Ruins",
        "title": "The Butcher & Tectus the Living Mountain",
        "placeName": "Highmaul",
        "placeId": "highmaul",
        "route": "#retail/highmaul",
        "floor": 1,
        "bossFocus": [
          "The Butcher",
          "Tectus"
        ],
        "audio": "/src/audio-tours/raid-highmaul-underbelly-butcher-tectus.mp3",
        "narration": "Spilling out into Highmaul’s coastal slums and shattered aqueducts reveals both the empire’s cruelty and its crumbling foundations. Hacking blindly through a blood-slick basement stands The Butcher, a hulking ogre cleaver-beast whose relentless frenzy demands tightly coordinated soaking groups lest his bleeding strikes tear the vanguard apart. Nearby, amidst toppled marble columns, rumbles Tectus, an ancient earth-spirit of Draenor driven mad by Pale orcs’ void whispers; every time raiders shatter his colossal frame, he splits into smaller, furious shards of living stone until the last crystalline mote finally crumbles.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "The Butcher",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Tectus",
            "floor": 1
          }
        ]
      },
      {
        "id": "shoreline-brackenspore",
        "eraLabel": "Chapter 4 · The Overgrown Shore",
        "title": "Brackenspore & the Creeping Moss",
        "placeName": "Highmaul",
        "placeId": "highmaul",
        "route": "#retail/highmaul",
        "floor": 1,
        "bossFocus": [
          "Brackenspore"
        ],
        "audio": "/src/audio-tours/raid-highmaul-shoreline-brackenspore.mp3",
        "narration": "Along Highmaul’s misty shoreline, where the Iron Horde’s gunships lie beached and silent, Draenor’s primal wilderness stages a creeping invasion of its own. Lumbering out of the sea spray rises Brackenspore, a towering fungal giant birthed by the primordial Botani flora, blanketing the entire beach in suffocating creeping moss that heals his wounds and rots mortal flesh. Seizing salvaged Iron Horde flamethrowers, bold scouts burn back the encroaching carpet while healers nurture living mushroom spores to weather Brackenspore’s blistering waves, reclaiming the harbor and opening the grand ascent toward the palace.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Brackenspore",
            "floor": 1
          }
        ]
      },
      {
        "id": "gorthenon-twin-ogron-koragh",
        "eraLabel": "Chapter 5 · Chamber of Nullification",
        "title": "Twin Ogron & Ko’ragh the Breaker",
        "placeName": "Highmaul",
        "placeId": "highmaul",
        "route": "#retail/highmaul",
        "floor": 4,
        "bossFocus": [
          "Twin Ogron",
          "Ko'ragh"
        ],
        "audio": "/src/audio-tours/raid-highmaul-gorthenon-twin-ogron-koragh.mp3",
        "narration": "Climbing the sun-baked palace terraces brings champions face to face with Imperator Mar’gok’s personal inner guard. Blocking the Gorthenon courtyard stand the Twin Ogron: Pol wielding his massive shield of seismic quakes and Phemos sweeping twin flaming blades across the cobblestones in coordinated brutality. Inside the glowing Chamber of Nullification waits Ko’ragh, the lone ogre ever to survive direct exposure to a mysterious Titan relic unearthed in Nagrand. Rendered virtually immune to magic by an impenetrable arcane barrier, Ko’ragh forces physical and spellcasting heroes alike to shatter his shield before his suppression fields overwhelm the hall.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "Twin Ogron",
            "floor": 4
          },
          {
            "sentence": 2,
            "boss": "Ko'ragh",
            "floor": 4
          }
        ]
      },
      {
        "id": "imperators-rise-margok",
        "eraLabel": "Chapter 6 · Imperator’s Rise",
        "title": "Imperator Mar’gok & the Sorcerer’s Crown",
        "placeName": "Highmaul",
        "placeId": "highmaul",
        "route": "#retail/highmaul",
        "floor": 5,
        "bossFocus": [
          "Imperator Mar'gok"
        ],
        "audio": "/src/audio-tours/raid-highmaul-imperators-rise-margok.mp3",
        "narration": "At the dizzying crown of Imperator’s Rise, framed by floating runestones and Nagrand’s endless sky, stands the last supreme ruler of the ogres. Imperator Mar’gok channels the ancient Runestones of Displacement, Fortification, and Replication, each phase mutating his destructive mines, chasing orbs, and expanding arcane novas into ever deadlier tests of precision. Even as his empire collapses around him, Mar’gok refuses to yield his birthright, summoning hulking Gorian warmages and reavers until Cho’gall’s lurking betrayal and mortal steel bring the sorcerer-king crashing to the flagstones. With Mar’gok’s fall, the ancient Gorian Empire passes into history.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 5
          },
          {
            "sentence": 1,
            "boss": "Imperator Mar'gok",
            "floor": 6
          }
        ]
      }
    ]
  },
  {
    "id": "raid-the-nighthold",
    "category": "raid-chronicle",
    "raidId": "the-nighthold",
    "expansion": "legion",
    "title": "The Nighthold: Palace of Starlight & Time",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-the-nighthold.mp3",
    "regionLabel": "Broken Isles · Suramar",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "March with the Nightfallen rebellion into Suramar’s gleaming palace of the Nightwell, confronting Skorpyron, Spellblade Aluriel, Star Augur Etraeus, Grand Magistrix Elisande, and Gul’dan atop the Nightspire.",
    "stops": [
      {
        "id": "suramar-ten-thousand-years",
        "eraLabel": "Chapter 1 · The Veiled City",
        "title": "Suramar’s Shield & the Nightfallen Rebellion",
        "placeName": "Suramar",
        "placeId": "suramar",
        "route": "#retail/broken-isles/suramar",
        "audio": "/src/audio-tours/raid-the-nighthold-suramar-ten-thousand-years.mp3",
        "narration": "The Nighthold: Palace of Starlight & Time, an audio tour by WoWCosmos. For ten thousand years, the nightborne elves of Suramar lived sealed beneath a shimmering arcane dome, believing the rest of Azeroth had drowned during the Great Sundering. Sustaining them was the Nightwell, a radiant font forged from the Pillar of Creation known as the Eye of Aman’Thul. Yet when Gul’dan arrived with the Burning Legion’s ultimatum, Grand Magistrix Elisande peered into the threads of time, saw only ruin in defiance, and surrendered her city to the demons. Now, united with First Arcanist Thalyssra’s cured Nightfallen and armies of blood and night elves, heroes storm the grand palace to free Suramar."
      },
      {
        "id": "arcing-depths-skorpyron-anomaly-trilliax",
        "eraLabel": "Chapter 2 · Beneath the Nightwell",
        "title": "Skorpyron, Chronomatic Anomaly & Trilliax",
        "placeName": "The Nighthold",
        "placeId": "the-nighthold",
        "route": "#retail/the-nighthold",
        "floor": 1,
        "bossFocus": [
          "Skorpyron",
          "Chronomatic Anomaly",
          "Trilliax"
        ],
        "audio": "/src/audio-tours/raid-the-nighthold-arcing-depths-skorpyron-anomaly-trilliax.mp3",
        "narration": "Infiltrating beneath the palace walls through the Arcing Depths, champions stumble upon Skorpyron, a colossal crystalline scorpid mutated by ten millennia of spilled Nightwell runoff into an armored juggernaut whose own shed chitin shields raiders from its sonic shockwaves. Deeper beneath the glowing font swirls the Chronomatic Anomaly, raw time-magic ripped loose by Elisande’s meddling with the Eye of Aman’Thul, speeding and slowing combat in dizzying temporal tides. Guarding the palace pantry above glides Trilliax, an ancient aristocratic butler construct whose decaying circuits bounce wildly between polite banquet host, obsessive cleaner, and maniacal incinerator.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Skorpyron",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Chronomatic Anomaly",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Trilliax",
            "floor": 1
          }
        ]
      },
      {
        "id": "palace-gardens-aluriel-krosus-telarn",
        "eraLabel": "Chapter 3 · Terrace & Botanical Gardens",
        "title": "Spellblade Aluriel, Krosus & High Botanist Tel’arn",
        "placeName": "The Nighthold",
        "placeId": "the-nighthold",
        "route": "#retail/the-nighthold",
        "floor": 3,
        "bossFocus": [
          "Spellblade Aluriel",
          "Krosus",
          "High Botanist Tel’arn"
        ],
        "audio": "/src/audio-tours/raid-the-nighthold-palace-gardens-aluriel-krosus-telarn.mp3",
        "narration": "Emerging onto the moonlit marble promenades, intruders duel Spellblade Aluriel, master of the Nighthold’s elite guard, who glides gracefully between frost, fire, and arcane swordsmanship as she animates living echoes of each element. Out on the broken bay pier rises Krosus, one of the largest doom lords in the Legion’s ranks, who helped slay Tirion Fordring at the Broken Shore and now smashes entire spans of stone bridge into the sea beneath his fel fists. Inside the luminous Shal’Dorei arboretum waits High Botanist Tel’arn, an elf so obsessed with the Nightwell’s flora that he split himself into three living aspects of sun, arcane, and nature.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Spellblade Aluriel",
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Krosus",
            "floor": 3
          },
          {
            "sentence": 2,
            "boss": "High Botanist Tel'arn",
            "floor": 4
          }
        ]
      },
      {
        "id": "tichondrius-star-augur-etraeus",
        "eraLabel": "Chapter 4 · Astromancer’s Rise",
        "title": "Tichondrius & Star Augur Etraeus’s Cosmic Dread",
        "placeName": "The Nighthold",
        "placeId": "the-nighthold",
        "route": "#retail/the-nighthold",
        "floor": 5,
        "bossFocus": [
          "Tichondrius",
          "Star Augur Etraeus"
        ],
        "audio": "/src/audio-tours/raid-the-nighthold-tichondrius-star-augur-etraeus.mp3",
        "narration": "Inside the shadowed Captain’s Quarters broods Tichondrius the Darkener, supreme lord of the dreadlords slain long ago by Illidan in Felwood and reborn in the Twisting Nether to oversee Gul’dan’s loyalty. Cloaked in vampiric carrion swarms and illusions of eternal night, he tests mortal resolve before falling once more. High above in the domed observatory of Astromancer’s Rise stands Star Augur Etraeus. Gazing through arcane lenses beyond Azeroth’s sky, Etraeus peels back the ceiling to reveal frozen dead worlds, burning fel planets, and finally a star devoured by writhing Old God void, warning mortals that the Legion is not the darkest horror lurking in the cosmos.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Tichondrius",
            "floor": 5
          },
          {
            "sentence": 2,
            "boss": "Star Augur Etraeus",
            "floor": 6
          }
        ]
      },
      {
        "id": "elisande-threads-of-time",
        "eraLabel": "Chapter 5 · The Nightspire",
        "title": "Grand Magistrix Elisande & the Broken Timelines",
        "placeName": "The Nighthold",
        "placeId": "the-nighthold",
        "route": "#retail/the-nighthold",
        "floor": 7,
        "bossFocus": [
          "Grand Magistrix Elisande"
        ],
        "audio": "/src/audio-tours/raid-the-nighthold-elisande-threads-of-time.mp3",
        "narration": "Beneath the crystalline spire of the Nightwell awaits Grand Magistrix Elisande, serene, regal, and tragically convinced that resistance is suicide. Wielding the Eye of Aman’Thul directly, she bends time itself into fast and slow bubbles across the circular dais. Twice, just as heroes push her to the brink of defeat, Elisande rewinds the entire battle to its opening seconds, leaving glowing temporal echoes of her own past spells to overlap with the present. Yet mortal courage shatters every future she foresaw. Humbled as her final timeline collapses, Elisande’s spirit aids heroes against Gul’dan, conceding that perhaps hope was the one variable she never calculated.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Grand Magistrix Elisande",
            "floor": 7
          }
        ]
      },
      {
        "id": "guldan-font-of-night-illidan-rebirth",
        "eraLabel": "Chapter 6 · The Font of Night",
        "title": "Gul’dan’s Ritual & the Awakening of Illidan",
        "placeName": "The Nighthold",
        "placeId": "the-nighthold",
        "route": "#retail/the-nighthold",
        "floor": 9,
        "bossFocus": [
          "Gul’dan"
        ],
        "audio": "/src/audio-tours/raid-the-nighthold-guldan-font-of-night-illidan-rebirth.mp3",
        "narration": "At the very pinnacle of the Nightspire hangs a crystalline prison holding the lifeless body of Illidan Stormrage. Beneath it chants Gul’dan, pouring the entire might of the Nightwell into the shell to summon the dark soul of Sargeras himself onto Azeroth. Aided by Khadgar and the Eye of Aman’Thul’s blessings, champions shatter Gul’dan’s demonic lieutenants and strike the warlock down just as Illidan’s soul slams back into his body. Rising on blazing wings, the Betrayer seizes his alternate-world tormentor by the throat and reduces Gul’dan to smoking ash, leaving only his grinning skull behind before pointing his warglaive straight toward the Tomb of Sargeras.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Gul'dan",
            "floor": 9
          }
        ]
      }
    ]
  },
  {
    "id": "raid-tomb-of-sargeras",
    "category": "raid-chronicle",
    "raidId": "tomb-of-sargeras",
    "expansion": "legion",
    "title": "Tomb of Sargeras: Vault of the Fallen Avatar",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/raid-tomb-of-sargeras.mp3",
    "regionLabel": "Broken Isles · Broken Shore",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Carry the Pillars of Creation into the ancient Temple of Elune on the Broken Shore, battling Goroth, Mistress Sassz’ine, the Sisters of the Moon, the Fallen Avatar of Sargeras, and Kil’jaeden over Argus.",
    "stops": [
      {
        "id": "broken-shore-temple-of-elune",
        "eraLabel": "Chapter 1 · Before the Fel Gate",
        "title": "From Temple of Elune to Tomb of the Titan",
        "placeName": "Broken Shore",
        "placeId": "broken-shore",
        "route": "#retail/broken-isles/broken-shore",
        "audio": "/src/audio-tours/raid-tomb-of-sargeras-broken-shore-temple-of-elune.mp3",
        "narration": "Tomb of Sargeras: Vault of the Fallen Avatar, an audio tour by WoWCosmos. Long before fel lightning scarred the Broken Shore, this towering marble cathedral shone as the Temple of Elune, greatest jewel of the ancient night elf empire. When Guardian Aegwynn defeated the Avatar of Sargeras in Northrend’s snows, she sank the demon titan’s husk inside these submerged vaults, believing the sea and Elune’s wards would seal it forever. Centuries later, Gul’dan raised the island from the waves and tore open a roaring fel portal straight into the Twisting Nether. Bearing all five Pillars of Creation, Azeroth’s unified armies marched up the bloodied steps to seal the breach at its source."
      },
      {
        "id": "outer-nave-goroth-inquisition-harjatan",
        "eraLabel": "Chapter 2 · Chamber of the Moon",
        "title": "Goroth, Demonic Inquisition & Harjatan",
        "placeName": "Tomb of Sargeras",
        "placeId": "tomb-of-sargeras",
        "route": "#retail/tomb-of-sargeras",
        "floor": 1,
        "bossFocus": [
          "Goroth",
          "Demonic Inquisition",
          "Harjatan"
        ],
        "audio": "/src/audio-tours/raid-tomb-of-sargeras-outer-nave-goroth-inquisition-harjatan.mp3",
        "narration": "No sooner do champions cross the scorched atrium than Goroth erupts from the subterranean magma, a hulking pit lord whose flesh was flayed and bolted with searing iron spikes as punishment for past failures, blasting pillars of brimstone across the nave. In the torture cells nearby wait Atrigan and Belac, the Demonic Inquisition, tormenting mortal minds until heroes enter their shadowy cage to confess and shed rising agony. Below in the flooded grotto roars Harjatan, a brutish naga-trained murloc warlord who rallies ravenous tide-clans beneath the shattered foundations of Elune’s ancient shrine.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Goroth",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Demonic Inquisition",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Harjatan",
            "floor": 2
          }
        ]
      },
      {
        "id": "abyssal-throne-sasszine-sisters-of-the-moon",
        "eraLabel": "Chapter 3 · Moonlit Depths & Terrace",
        "title": "Mistress Sassz’ine & the Sisters of the Moon",
        "placeName": "Tomb of Sargeras",
        "placeId": "tomb-of-sargeras",
        "route": "#retail/tomb-of-sargeras",
        "floor": 2,
        "bossFocus": [
          "Mistress Sassz’ine",
          "Sisters of the Moon"
        ],
        "audio": "/src/audio-tours/raid-tomb-of-sargeras-abyssal-throne-sasszine-sisters-of-the-moon.mp3",
        "narration": "In the submerged Abyssal Throne coils Mistress Sassz’ine, an ambitious sea witch dispatched by Queen Azshara to bind ocean monsters and claim the Tidestone of Golganneth for her queen, summoning venomous hydra rays, ink-spewing krakens, and devouring whale sharks through the tide. Climbing to the silver-lit Terrace of the Moon reveals a haunting grief: Huntress Kasparian, Captain Yathae Moonstrike, and Priestess Lunaspyre. These three Sisters of the Moon guarded the temple when the Avatar was interred, and even in death their spectral forms shift across waxing and waning phases of shadow and moonlight, mistaking living rescuers for Legion desecrators.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Mistress Sassz'ine",
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Sisters of the Moon",
            "floor": 3
          }
        ]
      },
      {
        "id": "desolate-host-maiden-of-vigilance",
        "eraLabel": "Chapter 4 · The Guardian’s Sanctum",
        "title": "The Desolate Host & the Maiden of Vigilance",
        "placeName": "Tomb of Sargeras",
        "placeId": "tomb-of-sargeras",
        "route": "#retail/tomb-of-sargeras",
        "floor": 3,
        "bossFocus": [
          "The Desolate Host",
          "Maiden of Vigilance"
        ],
        "audio": "/src/audio-tours/raid-tomb-of-sargeras-desolate-host-maiden-of-vigilance.mp3",
        "narration": "Deeper inside the ancient crypts lies a graveyard of betrayed night elf souls known as the Desolate Host. Divided across the corporeal realm and the misty spirit world, champions fight simultaneously against bone-plated engines of bone and weeping banshee queens until the anguished spirits finally find release. Guarding the golden shaft into the deepest vault stands the Maiden of Vigilance, a magnificent Titan-forged sentinel placed by Aegwynn herself. Half-corrupted by centuries of seeping fel radiation, the Maiden radiates unstable orbs of pure golden Light and seething green Fel, shattering the floor beneath anyone who mixes opposing energies.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "The Desolate Host",
            "floor": 3
          },
          {
            "sentence": 2,
            "boss": "Maiden of Vigilance",
            "floor": 4
          }
        ]
      },
      {
        "id": "chamber-of-the-avatar-sargeras-husk",
        "eraLabel": "Chapter 5 · Chamber of the Avatar",
        "title": "The Fallen Avatar of Sargeras",
        "placeName": "Tomb of Sargeras",
        "placeId": "tomb-of-sargeras",
        "route": "#retail/tomb-of-sargeras",
        "floor": 5,
        "bossFocus": [
          "Fallen Avatar"
        ],
        "audio": "/src/audio-tours/raid-tomb-of-sargeras-chamber-of-the-avatar-sargeras-husk.mp3",
        "narration": "Plunging down the illuminated shaft lands raiders directly inside the Chamber of the Avatar, where the colossal iron-horned vessel Aegwynn defeated eight hundred years ago stirs back to terrible life. Though devoid of Sargeras’s full soul, the Fallen Avatar still radiates enough demonic fury to melt marble and boil rock. Champions intercept beams meant for its captive Maiden construct until the Avatar’s rage shatters the entire stone floor, dropping the battle onto fragile magma-ringed platforms far below. Even as the Avatar crumbles into slag, Kil’jaeden mocks them from above and flees aboard his flagship into the Twisting Nether.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Fallen Avatar",
            "floor": 5
          }
        ]
      },
      {
        "id": "twisting-nether-kiljaeden-argus-horizon",
        "eraLabel": "Chapter 6 · The Twisting Nether",
        "title": "Kil’jaeden’s Fall & the Sky Split Open",
        "placeName": "Tomb of Sargeras",
        "placeId": "tomb-of-sargeras",
        "route": "#retail/tomb-of-sargeras",
        "floor": 7,
        "bossFocus": [
          "Kil’jaeden"
        ],
        "audio": "/src/audio-tours/raid-tomb-of-sargeras-twisting-nether-kiljaeden-argus-horizon.mp3",
        "narration": "Pursuing the Deceiver aboard his colossal Legion command ship racing straight toward shattered Argus, champions fight beside Prophet Velen, Khadgar, and Illidan on the blazing hull itself. Plunging the deck into suffocating darkness where Illidan’s spectral sight guides them to safety, Kil’jaeden unleashes apocalyptic armageddon meteors and singularities until his demonic heart finally breaks. In his dying breath, the broken eredar confesses to Velen that he always envied his old brother’s unshakable faith. Yet before the ship explodes, Illidan uses the Sargerite Keystone to rip an enormous emerald rift in Azeroth’s sky, pulling the entire planet Argus into full view so the war can be finished forever.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Kil'jaeden",
            "floor": 7
          }
        ]
      }
    ]
  },
  {
    "id": "raid-antorus",
    "category": "raid-chronicle",
    "raidId": "antorus",
    "expansion": "legion",
    "title": "Antorus, the Burning Throne: End of the Crusade",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/raid-antorus.mp3",
    "regionLabel": "Argus · Antoran Wastes",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Storm the Burning Legion’s core fortress on Argus, rescuing Eonar and the tortured Titan Pantheon before facing Varimathras, fallen Aggramar, and Argus the Unmaker at the Seat of the Pantheon.",
    "stops": [
      {
        "id": "antoran-wastes-legion-heart",
        "eraLabel": "Chapter 1 · The Shattered World",
        "title": "The Antoran Wastes & the Endless Legion",
        "placeName": "Antoran Wastes",
        "placeId": "antoran-wastes",
        "route": "#retail/argus/antoran-wastes",
        "audio": "/src/audio-tours/raid-antorus-antoran-wastes-legion-heart.mp3",
        "narration": "Antorus, the Burning Throne: End of the Crusade, an audio tour by WoWCosmos. Across the cracked obsidian plains of the Antoran Wastes burns the dark forge that kept the Burning Legion invincible for twenty-five thousand years: Antorus, the Burning Throne. Deep inside this mountain of fel-crusted steel lies a terrible secret. Rather than letting slain demons drift slowly through the Twisting Nether, Sargeras chained the tortured worldsoul of Argus itself to accelerate their endless rebirth. Aboard the Draenei vessel Vindicaar, Prophet Velen, Turalyon, Alleria, and Illidan aimed their Lightforged cannon straight at the citadel’s gates to end the Burning Crusade once and for all."
      },
      {
        "id": "breach-worldbreaker-felhounds-high-command",
        "eraLabel": "Chapter 2 · Light’s Breach",
        "title": "Garothi Worldbreaker, Felhounds & High Command",
        "placeName": "Antorus, the Burning Throne",
        "placeId": "antorus",
        "route": "#retail/argus/antorus",
        "floor": 1,
        "bossFocus": [
          "Garothi Worldbreaker",
          "Felhounds of Sargeras",
          "Antoran High Command"
        ],
        "audio": "/src/audio-tours/raid-antorus-breach-worldbreaker-felhounds-high-command.mp3",
        "narration": "Smashing through the outer ramparts, Lightforged troops collide with the Garothi Worldbreaker, a monstrous fel artillery walker built deep within Argus’s core solely to erase entire cities in one plasma volley. Beyond its smoking wreckage prowl F’harg and Shatug, the Felhounds of Sargeras, beloved twin pets of the Dark Titan infused with volcanic flame and consuming shadow that grow unstoppable if allowed to hunt side by side. Inside the war-room bunker above sits the Antoran High Command: Admiral Svirax, Chief Engineer Ishkar, and General Erodus, rotating across three armored command pods as heroes hijack their own shields and cannons to dismantle the Legion’s generals.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Garothi Worldbreaker",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Felhounds of Sargeras",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Antoran High Command",
            "floor": 2
          }
        ]
      },
      {
        "id": "hasabel-elunaria-eonar-lifebinder",
        "eraLabel": "Chapter 3 · Portals & Elunaria",
        "title": "Portal Keeper Hasabel & Rescuing Eonar",
        "placeName": "Antorus, the Burning Throne",
        "placeId": "antorus",
        "route": "#retail/argus/antorus",
        "floor": 3,
        "bossFocus": [
          "Portal Keeper Hasabel",
          "Eonar the Life-Binder"
        ],
        "audio": "/src/audio-tours/raid-antorus-hasabel-elunaria-eonar-lifebinder.mp3",
        "narration": "In the Halls of the Boundless Reach stands Portal Keeper Hasabel, weaver of the Legion’s interstellar nexus, forcing squads to leap directly through fiery, frozen, and shadowed gateways to collapse her reinforcements across three alien worlds. Then comes an urgent distress call from Elunaria, a hidden emerald sanctuary where the surviving spirit of Eonar the Life-Binder hid from Sargeras for eons. Now Legion cruisers hover overhead, raining waves of fel bats and inquisitors toward her fragile essence. Racing across crystal ledges to empower Eonar’s Life Force while boarding the Legion warship Paraxis to shatter its core, heroes save the Titan of Life from extinction.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Portal Keeper Hasabel",
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Eonar the Life-Binder",
            "floor": 5
          }
        ]
      },
      {
        "id": "exhaust-imonar-kingaroth-forge",
        "eraLabel": "Chapter 4 · The Exhaust",
        "title": "Imonar the Soulhunter & Kin’garoth’s Forge",
        "placeName": "Antorus, the Burning Throne",
        "placeId": "antorus",
        "route": "#retail/argus/antorus",
        "floor": 6,
        "bossFocus": [
          "Imonar the Soulhunter",
          "Kin’garoth"
        ],
        "audio": "/src/audio-tours/raid-antorus-exhaust-imonar-kingaroth-forge.mp3",
        "narration": "Descending toward the glowing Exhaust, champions must cross a treacherous bridge mined inch by inch by Imonar the Soulhunter, the Legion’s deadliest bounty killer, who retreats down the span across sleep canisters, shock lances, and searing laser tripwires. At the cavernous heart of the forge towers Kin’garoth, the master eredar architect who fused his own body directly into the Legion’s colossal assembly engine. Channeling raw energy from Argus’s worldsoul to print fresh waves of fel reavers in seconds, Kin’garoth laughs at mortal defiance until raiders dismantle his forge-works and shatter the engine of the Crusade.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Imonar the Soulhunter",
            "floor": 6
          },
          {
            "sentence": 1,
            "boss": "Kin'garoth",
            "floor": 6
          }
        ]
      },
      {
        "id": "burning-throne-varimathras-shivarra-aggramar",
        "eraLabel": "Chapter 5 · The Burning Throne",
        "title": "Varimathras, the Coven of Shivarra & Aggramar",
        "placeName": "Antorus, the Burning Throne",
        "placeId": "antorus",
        "route": "#retail/argus/antorus",
        "floor": 8,
        "bossFocus": [
          "Varimathras",
          "The Coven of Shivarra",
          "Aggramar"
        ],
        "audio": "/src/audio-tours/raid-antorus-burning-throne-varimathras-shivarra-aggramar.mp3",
        "narration": "Inside the Chamber of Anguish hangs Varimathras, the disgraced dreadlord flayed alive by his brethren after failing to hold Undercity, now stripped of flesh and radiating pure torment. Past his prison lies the inner sanctum where four merciless priestesses of the Coven of Shivarra torture the captured spirits of Aman’Thul, Golganneth, Khaz’goroth, and Norgannon to bend them into a Dark Pantheon. Freeing the Titans opens the bridge to Sargeras’s greatest tragedy: Aggramar, once Sargeras’s own noble lieutenant, reborn in charred bronze and wielding the blazing greatsword Taeshalach to defend his fallen mentor’s throne.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Varimathras",
            "floor": 8
          },
          {
            "sentence": 1,
            "boss": "The Coven of Shivarra",
            "floor": 7
          },
          {
            "sentence": 2,
            "boss": "Aggramar",
            "floor": 9
          }
        ]
      },
      {
        "id": "seat-of-the-pantheon-argus-unmaker",
        "eraLabel": "Chapter 6 · Seat of the Pantheon",
        "title": "Argus the Unmaker & the Jailer of Sargeras",
        "placeName": "Antorus, the Burning Throne",
        "placeId": "antorus",
        "route": "#retail/argus/antorus",
        "floor": 10,
        "bossFocus": [
          "Argus the Unmaker"
        ],
        "audio": "/src/audio-tours/raid-antorus-seat-of-the-pantheon-argus-unmaker.mp3",
        "narration": "Teleported across the stars to the cosmic Seat of the Pantheon, the freed Titans prepare to imprison Sargeras forever, only for the Dark Titan to awaken his final weapon: Argus the Unmaker, an infant worldsoul driven mad by eons of agony and steeped in Death magic. Sweeping a colossal scythe of soulblight across the starlit dais, Argus slays every mortal hero in a single blow until Eonar’s tree of life resurrects them to stand again. When Argus’s tormented spirit finally finds release, the Pantheon drags Sargeras back to his prison throne. In one last vengeful thrust before vanishing, Sargeras plunges his colossal blade deep into Silithus, while Illidan stays behind among the stars to become the Dark Titan’s eternal jailer.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Argus the Unmaker",
            "floor": 10
          }
        ]
      }
    ]
  },
  {
    "id": "raid-the-emerald-nightmare",
    "category": "raid-chronicle",
    "raidId": "the-emerald-nightmare",
    "expansion": "legion",
    "title": "The Emerald Nightmare: Heart of the Rift of Aln",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-amirdrassil.mp3",
    "regionLabel": "Broken Isles · Val’sharah",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Cross through the tainted roots of Shaladrassil in Val’sharah into the corrupted Emerald Dream, freeing fallen guardians from Ursoc and Cenarius to the Nightmare Lord Xavius inside the Rift of Aln.",
    "stops": [
      {
        "id": "valsharah-shaladrassil-blight",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "When the Dream Bled Crimson",
        "placeName": "Val’sharah",
        "placeId": "valsharah",
        "route": "#retail/broken-isles/valsharah",
        "audio": "/src/audio-tours/raid-the-emerald-nightmare-valsharah-shaladrassil-blight.mp3",
        "narration": "The Emerald Nightmare: Heart of the Rift of Aln, an audio tour by WoWCosmos. Beneath the weeping branches of the World Tree Shaladrassil in Val’sharah, the tranquil green blueprint of Azeroth, the Emerald Dream, has festered into a choking red terror. Empowered by the Burning Legion’s return and the ancient whispers of N’Zoth, the satyr Nightmare Lord Xavius broke loose from his ancient prison, striking down Ysera the Dreamer and dragging Archdruid Malfurion Stormrage into shadow. Stepping through Shaladrassil’s scarred gateway plunges heroes into a twisted mirror of Azeroth where every cherished sanctuary bleeds scarlet mist."
      },
      {
        "id": "dreamway-nythendra-elerethe",
        "eraLabel": "Chapter 2 · The Tainted Glades",
        "title": "Nythendra & Elerethe Renferal",
        "placeName": "The Emerald Nightmare",
        "placeId": "the-emerald-nightmare",
        "route": "#retail/the-emerald-nightmare",
        "floor": 1,
        "bossFocus": [
          "Nythendra",
          "Elerethe Renferal"
        ],
        "audio": "/src/audio-tours/raid-the-emerald-nightmare-dreamway-nythendra-elerethe.mp3",
        "narration": "At the threshold of the corrupted Dream, once-noble protectors stand hollowed out by rot and spite. Curled within the Clutch of Corruption slumbers Nythendra, formerly a loyal green dragon guarding Shaladrassil’s roots, now reduced to a pestilent husk exhaling clouds of rot and swarms of burrowing insects. Passing through a twisted portal to a nightmare vision of Mulgore leads to Elerethe Renferal, a mighty druidess driven to venomous madness, shifting rapidly between giant nightmare spider and razor-winged roc across suspended web bridges. Ending their suffering unlocks the deepest portals of the poisoned Dream.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Nythendra",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Elerethe Renferal",
            "floor": 3
          }
        ]
      },
      {
        "id": "nightmare-portals-ilgynoth-ursoc",
        "eraLabel": "Chapter 3 · Corruption & Sacrifice",
        "title": "Il’gynoth & the Fall of Great Ursoc",
        "placeName": "The Emerald Nightmare",
        "placeId": "the-emerald-nightmare",
        "route": "#retail/the-emerald-nightmare",
        "floor": 4,
        "bossFocus": [
          "Il'gynoth, Heart of Corruption",
          "Ursoc"
        ],
        "audio": "/src/audio-tours/raid-the-emerald-nightmare-nightmare-portals-ilgynoth-ursoc.mp3",
        "narration": "Every portal branching from the Core of the Nightmare reveals a fresh wound carved into Azeroth’s memory. Inside a ruined vision of Un’Goro Crater pulses Il’gynoth, Heart of Corruption, a monstrous, whispering Old God mass of eyes and tentacles rooted inside a hollow World Tree, murmuring chilling prophecies as raiders detonate corrupt ichors to breach its beating interior. Through the Grizzly Hills dreamway charges Ursoc, the beloved bear Wild God twisted by nightmare agony, crashing endlessly into defenders with deafening roars until heroes grant the noble spirit peace. His mournful release echoes across every druid grove.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "Il'gynoth, Heart of Corruption",
            "floor": 4
          },
          {
            "sentence": 2,
            "boss": "Ursoc",
            "floor": 10
          }
        ]
      },
      {
        "id": "emerald-bough-dragons-of-nightmare",
        "eraLabel": "Chapter 4 · The Great Trees",
        "title": "The Four Dragons of Nightmare",
        "placeName": "The Emerald Nightmare",
        "placeId": "the-emerald-nightmare",
        "route": "#retail/the-emerald-nightmare",
        "floor": 5,
        "bossFocus": [
          "Dragons of Nightmare"
        ],
        "audio": "/src/audio-tours/raid-the-emerald-nightmare-emerald-bough-dragons-of-nightmare.mp3",
        "narration": "Beyond the emerald portals waits a haunting reunion with the four green drakes who first revealed the Nightmare’s existence years ago. Circling beneath a scarlet canopy descend the Dragons of Nightmare, with Ysondre fighting alone to resist the blight, yet forced to summon the twisted echoes of Emeriss, Lethon, and Taerar from the dream-portals of Ashenvale, Duskwood, Feralas, and the Hinterlands. As tanks split the dragons to avoid stacking corrupting marks while dodging sleeping mists and shadowy shades, heroes break the Nightmare’s ancient hold on Ysera’s greatest lieutenants and clear the bridge toward Moonglade.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 5
          },
          {
            "sentence": 1,
            "boss": "Dragons of Nightmare",
            "floor": 5
          }
        ]
      },
      {
        "id": "corrupted-moonglade-cenarius",
        "eraLabel": "Chapter 5 · Shadowed Moonglade",
        "title": "Cenarius, Lord of the Forest Corrupted",
        "placeName": "The Emerald Nightmare",
        "placeId": "the-emerald-nightmare",
        "route": "#retail/the-emerald-nightmare",
        "floor": 11,
        "bossFocus": [
          "Cenarius"
        ],
        "audio": "/src/audio-tours/raid-the-emerald-nightmare-corrupted-moonglade-cenarius.mp3",
        "narration": "In a dark reflection of tranquil Moonglade, the Nightmare strikes its cruelest emotional blow of all. Pacing beside a scarlet lake stands Cenarius, demigod father of druidism and mentor to Malfurion himself, his antlers dripping black ichor as Xavius’s corruption consumes his mind. Fighting beside Malfurion’s cleansing golden beams, heroes choose which nightmare allies to purify, turning corrupted wisps, drakes, or ancient treants back into stalwart defenders against Cenarius’s crushing thorny spears. Breaking Xavius’s hold frees the demigod from madness and opens the terrifying chasm of the Rift of Aln.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 11
          },
          {
            "sentence": 1,
            "boss": "Cenarius",
            "floor": 11
          }
        ]
      },
      {
        "id": "rift-of-aln-xavius",
        "eraLabel": "Chapter 6 · The Rift of Aln",
        "title": "Xavius & the Dream Reborn",
        "placeName": "The Emerald Nightmare",
        "placeId": "the-emerald-nightmare",
        "route": "#retail/the-emerald-nightmare",
        "floor": 12,
        "bossFocus": [
          "Xavius"
        ],
        "audio": "/src/audio-tours/raid-the-emerald-nightmare-rift-of-aln-xavius.mp3",
        "narration": "At the bottomless birthplace of both Dream and Nightmare, crimson tendrils swirl around a lone broken plateau. Towering in grotesque satyr majesty waits Xavius, first counselor to Queen Azshara and architect of ten thousand years of torment, reveling in the corruption he floods into every mortal soul. Blessed by Ysera’s fading spirit with brief sanctuary inside the Dream state, heroes absorb Xavius’s darkest nightmares before waking refreshed to shatter his final monstrous form. As Xavius dissolves in emerald sunlight, the Rift of Aln blossoms green once more, leaving only a single hidden void flower whispering quietly of battles yet to come.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 12
          },
          {
            "sentence": 1,
            "boss": "Xavius",
            "floor": 12
          }
        ]
      }
    ]
  },
  {
    "id": "raid-trial-of-valor",
    "category": "raid-chronicle",
    "raidId": "trial-of-valor",
    "expansion": "legion",
    "title": "Trial of Valor: Halls of Odyn & Helheim",
    "voiceKey": "adam",
    "theme": "/src/audio-tours/themes/broken-isles-legion.mp3",
    "regionLabel": "Broken Isles · Stormheim",
    "durationLabel": "~3.5 min · 4 chapters",
    "summary": "Answer Prime Designate Odyn’s challenge atop the golden Halls of Valor before descending into the misty shores of Helheim to slay Guarm and break Helya’s curse over the Stormheim seas.",
    "stops": [
      {
        "id": "stormheim-valkyr-feud",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Bitter Curse of Stormheim",
        "placeName": "Stormheim",
        "placeId": "stormheim",
        "route": "#retail/broken-isles/stormheim",
        "audio": "/src/audio-tours/raid-trial-of-valor-stormheim-valkyr-feud.mp3",
        "narration": "Trial of Valor: Halls of Odyn & Helheim, an audio tour by WoWCosmos. Above the thunderous fjords of Stormheim float the golden Halls of Valor, home to Prime Designate Odyn and his immortal Valarjar warriors. Yet for millennia, Odyn remained trapped inside his own sky-bound fortress by the vengeful sea-witch Helya, his former adopted daughter whom he had cruelly forced to become the first val’kyr. With the Burning Legion invading the Broken Isles and Helya’s ghostly Kvaldir raiding Stormheim’s coasts, Odyn summoned Azeroth’s finest heroes to prove their mettle and strike straight into Helheim."
      },
      {
        "id": "golden-halls-odyn",
        "eraLabel": "Chapter 2 · The Golden Hall",
        "title": "Odyn, Prime Designate of the Valarjar",
        "placeName": "Trial of Valor",
        "placeId": "trial-of-valor",
        "route": "#retail/trial-of-valor",
        "floor": 2,
        "bossFocus": [
          "Odyn"
        ],
        "audio": "/src/audio-tours/raid-trial-of-valor-golden-halls-odyn.mp3",
        "narration": "Before loosing mortals against Helya’s abyss, Odyn insists on testing their valor personally inside his blazing banquet hall. First his greatest champions, Hymdall and Hyrja, clash beside glowing Runes of Power that must be matched carefully to banish Valarjar runebearers before Odyn himself strides down from his golden throne. Wielding storm-forged spears that shatter into blinding golden orbs and scorching entire thirds of the chamber in Radiant Smite, Odyn battles with booming joy until he declares the raid worthy and opens the shadowed descent to Helheim.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Odyn",
            "floor": 2
          }
        ]
      },
      {
        "id": "helheim-gates-guarm",
        "eraLabel": "Chapter 3 · Gates of Helheim",
        "title": "Guarm, Three-Headed Hound of the Mists",
        "placeName": "Trial of Valor",
        "placeId": "trial-of-valor",
        "route": "#retail/trial-of-valor",
        "floor": 2,
        "bossFocus": [
          "Guarm"
        ],
        "audio": "/src/audio-tours/raid-trial-of-valor-helheim-gates-guarm.mp3",
        "narration": "Descending from golden splendor into the bone-chilling fog of Helheim reveals a colossal guardian pacing before the wrecked shoreline. Guarm, Helya’s ferocious three-headed hellhound, breathes three distinct elemental cones at once: fiery flame, flash-freezing frost, and choking shadow, forcing heroes to match their chosen color swiftly or perish. Between breaths, Guarm charges recklessly from one end of the misty causeway to the other like a runaway battering ram. Bringing down the ravenous hound opens the cursed beach where the mistress of Helheim awaits.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Guarm",
            "floor": 3
          }
        ]
      },
      {
        "id": "cursed-shore-helya",
        "eraLabel": "Chapter 4 · The Cursed Shore",
        "title": "Helya, Queen of the Kvaldir",
        "placeName": "Trial of Valor",
        "placeId": "trial-of-valor",
        "route": "#retail/trial-of-valor",
        "floor": 3,
        "bossFocus": [
          "Helya"
        ],
        "audio": "/src/audio-tours/raid-trial-of-valor-cursed-shore-helya.mp3",
        "narration": "Rising waist-deep from the swirling emerald surf towers Helya, colossal queen of the damned Kvaldir, gripping rotting shipwrecks as her monstrous tentacles lash the rocky beach. Calling down toxic bilewater slimes and searing violet Orbs of Corruption, Helya plunges beneath the crashing Fury of the Maw to unleash waves of grimelords and ghostly mariners across the shore. Only when heroes hack away every gripping tentacle and shatter her tainted tides does Helya sink into the abyss, breaking Odyn’s ancient prison so the Prime Designate can walk Azeroth once more.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Helya",
            "floor": 3
          }
        ]
      }
    ]
  },
  {
    "id": "raid-the-eternal-palace",
    "category": "raid-chronicle",
    "raidId": "the-eternal-palace",
    "expansion": "battle-for-azeroth",
    "title": "The Eternal Palace: Throne of Queen Azshara",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-the-eternal-palace.mp3",
    "regionLabel": "The Great Sea · Nazjatar",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "March through the parted waters of Nazjatar into Queen Azshara’s sunken capital, confronting Commander Sivara, the Blackwater Behemoth, Lady Ashvane, Za’qul, and Azshara atop N’Zoth’s Titan prison.",
    "stops": [
      {
        "id": "nazjatar-parted-seas",
        "eraLabel": "Chapter 1 · The Abyssal City",
        "title": "Nazjatar & the Trap of Queen Azshara",
        "placeName": "Nazjatar",
        "placeId": "nazjatar",
        "route": "#retail/nazjatar",
        "audio": "/src/audio-tours/raid-the-eternal-palace-nazjatar-parted-seas.mp3",
        "narration": "The Eternal Palace: Throne of Queen Azshara, an audio tour by WoWCosmos. Ten thousand years ago, when the Well of Eternity imploded and swallowed Zin-Azshari beneath the Great Sea, Queen Azshara struck a desperate bargain with the whispering voice in the deep to save her people, transforming her highborne court into the serpentine naga. Now, using the stolen Tidestone of Golganneth, Azshara parted the ocean walls themselves, dragging Alliance and Horde warships crashing down into Nazjatar’s coral canyons. What seemed like an ambush was in truth a carefully staged invitation, luring the bearers of the Heart of Azeroth straight toward her glittering Eternal Palace."
      },
      {
        "id": "dais-of-eternity-sivara-behemoth",
        "eraLabel": "Chapter 2 · Gate & Abyssal Trench",
        "title": "Abyssal Commander Sivara & Blackwater Behemoth",
        "placeName": "The Eternal Palace",
        "placeId": "the-eternal-palace",
        "route": "#retail/the-eternal-palace",
        "floor": 1,
        "bossFocus": [
          "Abyssal Commander Sivara",
          "Blackwater Behemoth"
        ],
        "audio": "/src/audio-tours/raid-the-eternal-palace-dais-of-eternity-sivara-behemoth.mp3",
        "narration": "At the sweeping marble steps of the Dais of Eternity waits Abyssal Commander Sivara, the most celebrated military strategist of Nazjatar’s naga legions. Wielding twin enchanted spears of freezing frost and bubbling poison, Sivara marks half the raid with ice and half with venom, punishing any warrior who strays into the opposing element’s blast. Beyond her courtyard, the palace opens directly into an abyssal ocean trench of crushing darkness. Swimming between glowing bioluminescent pufferfish just to keep oxygen and healing intact, champions duel the Blackwater Behemoth, a colossal angler-leviathan lurking in the crushing deep.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Abyssal Commander Sivara",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Blackwater Behemoth",
            "floor": 3
          }
        ]
      },
      {
        "id": "halls-of-the-chosen-radiance-ashvane",
        "eraLabel": "Chapter 3 · Halls of the Chosen",
        "title": "Radiance of Azshara & Lady Priscilla Ashvane",
        "placeName": "The Eternal Palace",
        "placeId": "the-eternal-palace",
        "route": "#retail/the-eternal-palace",
        "floor": 2,
        "bossFocus": [
          "Radiance of Azshara",
          "Lady Ashvane"
        ],
        "audio": "/src/audio-tours/raid-the-eternal-palace-halls-of-the-chosen-radiance-ashvane.mp3",
        "narration": "Within the vaulted Halls of the Chosen floats the Radiance of Azshara, a blinding arcane tempest conjured from enslaved storm elementals to mirror the queen’s boundless vanity, whipping howling squalls and crackling lightning rings across the gilded chamber. Further down the grand promenade waits a familiar face from Kul Tiras: Lady Priscilla Ashvane. Freed from Tol Dagor by Sylvanas’s agents and gifted a dark blessing by Azshara herself, the scheming noblewoman has been warped into a massive, barnacle-crusted sea monster encased in living coral armor, smashing heroes with rippling Azerite waves until her armored carapace cracks.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Radiance of Azshara",
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Lady Ashvane",
            "floor": 2
          }
        ]
      },
      {
        "id": "hatchery-orgozoa-queens-court",
        "eraLabel": "Chapter 4 · Hatchery & Royal Court",
        "title": "Orgozoa & the Queen’s Court",
        "placeName": "The Eternal Palace",
        "placeId": "the-eternal-palace",
        "route": "#retail/the-eternal-palace",
        "floor": 5,
        "bossFocus": [
          "Orgozoa",
          "The Queen’s Court"
        ],
        "audio": "/src/audio-tours/raid-the-eternal-palace-hatchery-orgozoa-queens-court.mp3",
        "narration": "Descending a winding ramp into the steaming Hatchery exposes the dark future Azshara is cultivating. Tending hundreds of pulsing naga eggs and void-touched zoatroids stands Orgozoa, a towering faceless caretaker guarding the nursery’s deepest incubation chamber. Climbing next to the gilded balcony of the Queen’s Court, champions perform under Azshara’s amused applause against her twin favorites: Silivaz the Zealous and Pashmar the Fanatical. Issuing capricious royal decrees from her throne, Azshara forces raiders to stand in solemn formation, keep moving without pause, or suffer her merciless wrath while her twin guards clash.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 5
          },
          {
            "sentence": 1,
            "boss": "Orgozoa",
            "floor": 5
          },
          {
            "sentence": 2,
            "boss": "The Queen's Court",
            "floor": 6
          }
        ]
      },
      {
        "id": "precipice-zaqul-harbinger-of-nyalotha",
        "eraLabel": "Chapter 5 · Precipice of Dreams",
        "title": "Za’qul, Harbinger of Ny’alotha",
        "placeName": "The Eternal Palace",
        "placeId": "the-eternal-palace",
        "route": "#retail/the-eternal-palace",
        "floor": 7,
        "bossFocus": [
          "Za’qul, Harbinger of Ny’alotha"
        ],
        "audio": "/src/audio-tours/raid-the-eternal-palace-precipice-zaqul-harbinger-of-nyalotha.mp3",
        "narration": "Past the royal court, marble elegance gives way to cold Titan metal humming with ancient chains. Here floats Za’qul, Harbinger of Ny’alotha, a terrifying void herald dispatched directly by N’Zoth to weaken the final locks of his prison. Splitting reality into three overlapping planes of Fear, Delirium, and waking sight, Za’qul whispers madness into mortal minds while tearing open black void rifts around the Titan vault’s rim. Defeating him unveils the shocking truth hidden beneath Azshara’s entire empire: the Eternal Palace was never merely a throne room; it was built directly atop the Titan prison of the last Old God.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 7
          },
          {
            "sentence": 1,
            "boss": "Za'qul, Harbinger of Ny'alotha",
            "floor": 7
          }
        ]
      },
      {
        "id": "queen-azshara-nzoth-chains-broken",
        "eraLabel": "Chapter 6 · The Last Prison",
        "title": "Queen Azshara & the Unbinding of N’Zoth",
        "placeName": "The Eternal Palace",
        "placeId": "the-eternal-palace",
        "route": "#retail/the-eternal-palace",
        "floor": 8,
        "bossFocus": [
          "Queen Azshara"
        ],
        "audio": "/src/audio-tours/raid-the-eternal-palace-queen-azshara-nzoth-chains-broken.mp3",
        "narration": "Upon the massive circular seal of the Last Prison glides Queen Azshara herself, radiant in arcane splendor and venomous pride. Balancing ancient Titan wards across the chamber while enduring her piercing arcane lances and cruel decrees, champions finally strike the Empress of Nazjatar down alongside Jaina Proudmoore and Lor’themar Theron. Yet as Azshara collapses, her triumphant laugh chills every heart. Every pulse of the Heart of Azeroth unleashed during the duel was siphoned straight into the Titan console beneath their feet. With a deafening crack, the last golden chains shatter, and from the abyss below opens the burning orange eye of N’Zoth, freed at last.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Queen Azshara",
            "floor": 8
          }
        ]
      }
    ]
  },
  {
    "id": "raid-nyalotha",
    "category": "raid-chronicle",
    "raidId": "nyalotha-the-waking-city",
    "expansion": "battle-for-azeroth",
    "title": "Ny’alotha, the Waking City: Vision of the Black Empire",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/raid-nyalotha.mp3",
    "regionLabel": "The Shadow Realm · Ny’alotha",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Enter the nightmare metropolis of the Black Empire as N’Zoth bleeds into Uldum and Pandaria, facing Wrathion’s shadow, Prophet Skitra, Dark Inquisitor Xanesh, Il’gynoth, fallen Ra-den, and N’Zoth the Corruptor.",
    "stops": [
      {
        "id": "uldum-black-empire-invasion",
        "eraLabel": "Chapter 1 · The Waking Nightmare",
        "title": "The Black Empire Returns to Uldum",
        "placeName": "Uldum",
        "placeId": "uldum",
        "route": "#retail/kalimdor/uldum",
        "audio": "/src/audio-tours/raid-nyalotha-uldum-black-empire-invasion.mp3",
        "narration": "Ny’alotha, the Waking City: Vision of the Black Empire, an audio tour by WoWCosmos. Freed from his watery chains beneath Nazjatar, N’Zoth wasted no time unleashing the darkest vision whispered across ten thousand years of prophecy: Ny’alotha, the Waking City. Black obelisks burst through the desert sands of Uldum and the healed fields of Pandaria as the Old God reached for the Titan Forge of Origination, intending to rewrite all of Azeroth into a living realm of flesh and shadow. Armed with dragon-scale cloaks woven by Wrathion to shield their sanity from the whispers, Azeroth’s champions stepped through the rift straight into the dreaming metropolis of the Black Empire."
      },
      {
        "id": "vision-of-destiny-wrathion-maut-skitra",
        "eraLabel": "Chapter 2 · Vision of Destiny",
        "title": "Wrathion’s Mirage, Maut & Prophet Skitra",
        "placeName": "Ny’alotha, the Waking City",
        "placeId": "nyalotha-the-waking-city",
        "route": "#retail/nyalotha-the-waking-city",
        "floor": 2,
        "bossFocus": [
          "Wrathion, the Black Emperor",
          "Maut",
          "The Prophet Skitra"
        ],
        "audio": "/src/audio-tours/raid-nyalotha-vision-of-destiny-wrathion-maut-skitra.mp3",
        "narration": "Inside the towering obsidian avenues of Ny’alotha, N’Zoth immediately turns mortal dread against the invaders. Blocking the grand plaza stands a terrifying mirage of Wrathion, the Black Emperor, corrupted into Deathwing’s spitting image until champions shatter the illusion and watch the smoke resolve into a mocking faceless one. Across the sunlit desert mirage stalks Maut, a towering obsidian statue animated by aqiri cultists to drink raw arcane magic dry until its own mana-cracked skin explodes. Inside the Annex of Prophecy waits Prophet Skitra, a master of hallucination who splits raiders’ sight so only half the group can spot his true form amid deceptive clones.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Wrathion, the Black Emperor",
            "floor": 2
          },
          {
            "sentence": 2,
            "boss": "Maut",
            "floor": 2
          },
          {
            "sentence": 3,
            "boss": "The Prophet Skitra",
            "floor": 2
          }
        ]
      },
      {
        "id": "halls-of-devotion-xanesh-hivemind-vexiona",
        "eraLabel": "Chapter 3 · Halls of Devotion",
        "title": "Dark Inquisitor Xanesh, the Hivemind & Vexiona",
        "placeName": "Ny’alotha, the Waking City",
        "placeId": "nyalotha-the-waking-city",
        "route": "#retail/nyalotha-the-waking-city",
        "floor": 6,
        "bossFocus": [
          "Dark Inquisitor Xanesh",
          "The Hivemind",
          "Vexiona"
        ],
        "audio": "/src/audio-tours/raid-nyalotha-halls-of-devotion-xanesh-hivemind-vexiona.mp3",
        "narration": "Inside the Ritual Chamber stands Dark Inquisitor Xanesh, the cruel torturer who broke Queen Azshara after her defeat in Nazjatar, forcing heroes to kick volatile orbs of void energy past deadly obelisks before liberating the proud naga queen, who slips them the empty dagger Xal’atath in parting. Across the Hive clash Ka’zir and Tek’ris, rival aqir generals commanding a shifting swarm through the Hivemind. And high upon Twilight Landing descends Vexiona, a ruthless broodmother of the resurrected twilight dragonflight who drank deeply of N’Zoth’s whispers, scouring the platform in burning twilight beams until her dark wings break.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Dark Inquisitor Xanesh",
            "floor": 6
          },
          {
            "sentence": 1,
            "boss": "The Hivemind",
            "floor": 4
          },
          {
            "sentence": 2,
            "boss": "Vexiona",
            "floor": 7
          }
        ]
      },
      {
        "id": "flesh-spire-shadhar-drestagath-ilgynoth",
        "eraLabel": "Chapter 4 · Gift of Flesh",
        "title": "Shad’har, Drest’agath & Il’gynoth Reborn",
        "placeName": "Ny’alotha, the Waking City",
        "placeId": "nyalotha-the-waking-city",
        "route": "#retail/nyalotha-the-waking-city",
        "floor": 8,
        "bossFocus": [
          "Shad’har the Insatiable",
          "Drest’agath",
          "Il’gynoth, Corruption Reborn"
        ],
        "audio": "/src/audio-tours/raid-nyalotha-flesh-spire-shadhar-drestagath-ilgynoth.mp3",
        "narration": "Venturing into the Warren of Decay brings heroes face to face with N’Zoth’s foulest flesh-sculpted horrors. In the Maw of Gor’ma snarls Shad’har the Insatiable, an enormous void hound that mutates its hide depending on which tainted carcasses it devours mid-fight. Rising out of a bubbling pit swells Drest’agath, a mountainous mass of eyes, maws, and grasping tentacles whose slaying drips caustic ichor needed to pierce her thick carapace. Deepest of all pulses Il’gynoth, Corruption Reborn, once a creeping blight in the Emerald Nightmare and now fused directly into Ny’alotha’s living walls, whispering chilling prophecies while firing searing beams across the pulsing flesh.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 8
          },
          {
            "sentence": 1,
            "boss": "Shad'har the Insatiable",
            "floor": 8
          },
          {
            "sentence": 2,
            "boss": "Drest'agath",
            "floor": 9
          },
          {
            "sentence": 3,
            "boss": "Il'gynoth, Corruption Reborn",
            "floor": 10
          }
        ]
      },
      {
        "id": "raden-despoiled-carapace-of-nzoth",
        "eraLabel": "Chapter 5 · Terrace & Carapace",
        "title": "Ra-den the Despoiled & the Carapace of N’Zoth",
        "placeName": "Ny’alotha, the Waking City",
        "placeId": "nyalotha-the-waking-city",
        "route": "#retail/nyalotha-the-waking-city",
        "floor": 5,
        "bossFocus": [
          "Ra-den the Despoiled",
          "Carapace of N’Zoth"
        ],
        "audio": "/src/audio-tours/raid-nyalotha-raden-despoiled-carapace-of-nzoth.mp3",
        "narration": "Upon the Terrace of Desolation waits a tragic fallen ally: Highkeeper Ra-den, dragged into the Waking City while defending Pandaria’s Engine of Nalak’sha and twisted by void corruption into a herald of ruin. Balancing spheres of Vita, Void, and Nightmare to quiet his storm, champions grant the weary Titan Keeper peace at last. Ahead towers the colossal living wall of the Carapace of N’Zoth itself. Guided by Wrathion’s blade and armored against creeping madness, raiders hack through writhing growths along the Old God’s mountainous flank, cleaving open a bleeding breach straight into the mind of the Corruptor.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Ra-den the Despoiled",
            "floor": 5
          },
          {
            "sentence": 2,
            "boss": "Carapace of N'Zoth",
            "floor": 11
          }
        ]
      },
      {
        "id": "nzoth-corruptor-reorigination-beam",
        "eraLabel": "Chapter 6 · The Waking Dream",
        "title": "N’Zoth the Corruptor & the Forge’s Fire",
        "placeName": "Ny’alotha, the Waking City",
        "placeId": "nyalotha-the-waking-city",
        "route": "#retail/nyalotha-the-waking-city",
        "floor": 11,
        "bossFocus": [
          "N’Zoth the Corruptor"
        ],
        "audio": "/src/audio-tours/raid-nyalotha-nzoth-corruptor-reorigination-beam.mp3",
        "narration": "At the spire’s dizzying summit looms N’Zoth the Corruptor, last and subtlest of Azeroth’s Old Gods, watching with dozens of glowing orange eyes as his tentacles embrace the sky. Diving directly through mind-gates into N’Zoth’s fractured psyche to shatter Psychus while keeping their own sanity tethered to reality, champions force the Old God to drop his psychic armor. In the final breathless moment, Magni Bronzebeard aligns the Chamber of Heart with the Forge of Origination in Uldum. Channeling Azeroth’s pure radiant lifeblood straight through the champion’s own neckpiece, a blinding golden beam pierces N’Zoth’s eye and vaporizes Ny’alotha from existence, ending the Black Empire’s shadow.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "N'Zoth the Corruptor",
            "floor": 11
          }
        ]
      }
    ]
  },
  {
    "id": "raid-battle-of-dazaralor",
    "category": "raid-chronicle",
    "raidId": "battle-of-dazaralor",
    "expansion": "battle-for-azeroth",
    "title": "Battle of Dazar’alor: Siege of the Golden Pyramid",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/great-sea-empires.mp3",
    "regionLabel": "Zandalar · Zuldazar",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Relive the Fourth War’s boldest amphibious raid from both Alliance and Horde perspectives, fighting up the golden steps of Zuldazar to King Rastakhan’s throne and across the frozen harbor against Lady Jaina Proudmoore.",
    "stops": [
      {
        "id": "zuldazar-alliance-armada",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Golden Fleet in Flames",
        "placeName": "Zuldazar",
        "placeId": "zuldazar",
        "route": "#retail/zandalar/zuldazar",
        "audio": "/src/audio-tours/raid-battle-of-dazaralor-zuldazar-alliance-armada.mp3",
        "narration": "Battle of Dazar’alor: Siege of the Golden Pyramid, an audio tour by WoWCosmos. At the height of the Fourth War, Alliance intelligence pulled off its boldest gambit yet: luring the Horde’s main armies north into Nazmir while a joint Kul Tiran and Alliance armada sailed straight into the undefended Port of Zandalar. With bombs already detonating across the prized Golden Fleet, Alliance strike teams stormed the docks to force King Rastakhan’s surrender, while frantic Horde defenders raced back toward the shining pyramid. Every step of Dazar’alor’s siege unfolds as a dramatic two-sided chronicle of valor, grief, and irreversible tragedy."
      },
      {
        "id": "port-zocalo-champion-grong-jadefire",
        "eraLabel": "Chapter 2 · The Streets of Gold",
        "title": "Champions, Grong & the Jadefire Masters",
        "placeName": "Battle of Dazar’alor",
        "placeId": "battle-of-dazaralor",
        "route": "#retail/battle-of-dazaralor",
        "floor": 2,
        "bossFocus": [
          "Champion of the Light",
          "Grong, the Jungle Lord",
          "Grong, the Revenant",
          "Jadefire Masters"
        ],
        "audio": "/src/audio-tours/raid-battle-of-dazaralor-port-zocalo-champion-grong-jadefire.mp3",
        "narration": "Smoke curls over gilded boulevards as both armies collide across the Port and the Zocalo. At the vanguard stands the Champion of the Light, whether Zandalari paladin Ra’wani Kanae or Dark Iron crusader Frida Ironbellows, rallying devout cohorts behind blinding shields of holy zeal. Moments later charges Grong, the Jungle Lord, a noble giant ape augmented for war, whose tragic fall sees Horde necromancers raise him again as Grong, the Revenant to smash back through the docks. Blocking the upper stairways leap the Jadefire Masters, pairing a nimble monk and blazing mage in dazzling martial harmony before the royal treasury opens.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Champion of the Light",
            "floor": 2
          },
          {
            "sentence": 2,
            "boss": "Grong, the Jungle Lord",
            "floor": 2
          },
          {
            "sentence": 2,
            "match": "Grong, the Revenant",
            "boss": "Grong, the Revenant",
            "floor": 1
          },
          {
            "sentence": 3,
            "boss": "Jadefire Masters",
            "floor": 1
          }
        ]
      },
      {
        "id": "vaults-sanctum-opulence-conclave",
        "eraLabel": "Chapter 3 · The Imperial Treasury",
        "title": "Opulence & the Conclave of the Chosen",
        "placeName": "Battle of Dazar’alor",
        "placeId": "battle-of-dazaralor",
        "route": "#retail/battle-of-dazaralor",
        "floor": 3,
        "bossFocus": [
          "Opulence",
          "Conclave of the Chosen"
        ],
        "audio": "/src/audio-tours/raid-battle-of-dazaralor-vaults-sanctum-opulence-conclave.mp3",
        "narration": "Climbing inside the Great Seal’s gleaming interior reveals treasures accumulated across ten thousand years of Zandalari rule. Guarding the Halls of Opulence towers Opulence itself, a colossal living golden crown-construct awakened to crush thieves beneath showers of molten coins and cursed crown jewels after raiders survive twin trapped corridors. One tier higher inside the Loa’s Sanctum stands the Conclave of the Chosen, Zandalar’s elite high priests channeling the mighty aspects of Pa’ku the wind-lord, Gonk the raptor, Kimbul the tiger, and Akunda the storm. Breaking their sacred circle leaves the royal throne room completely exposed.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Opulence",
            "floor": 3
          },
          {
            "sentence": 2,
            "boss": "Conclave of the Chosen",
            "floor": 4
          }
        ]
      },
      {
        "id": "heart-of-empire-king-rastakhan",
        "eraLabel": "Chapter 4 · Heart of the Empire",
        "title": "King Rastakhan & Bwonsamdi’s Bargain",
        "placeName": "Battle of Dazar’alor",
        "placeId": "battle-of-dazaralor",
        "route": "#retail/battle-of-dazaralor",
        "floor": 6,
        "bossFocus": [
          "King Rastakhan"
        ],
        "audio": "/src/audio-tours/raid-battle-of-dazaralor-heart-of-empire-king-rastakhan.mp3",
        "narration": "At the pinnacle of the golden pyramid sits King Rastakhan, proud ruler of the Zandalari for two centuries, refusing to kneel before Alliance demands even as flames lick his capital. Bound by a desperate blood-pact to the loa of death, Rastakhan summons Bwonsamdi himself onto the throne dais, splitting the battle between living golden light and the ghostly realm of the dead. Yet when mortal champions push the aging monarch to his knees, fickle Bwonsamdi withdraws his aid with a chilling smirk. Dying in Princess Talanji’s arms, Rastakhan seals the Zandalari’s unbreakable vow to join the Horde.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 6
          },
          {
            "sentence": 1,
            "boss": "King Rastakhan",
            "floor": 6
          }
        ]
      },
      {
        "id": "harbor-retreat-mekkatorque-blockade",
        "eraLabel": "Chapter 5 · The Burning Harbor",
        "title": "High Tinker Mekkatorque & Stormwall Blockade",
        "placeName": "Battle of Dazar’alor",
        "placeId": "battle-of-dazaralor",
        "route": "#retail/battle-of-dazaralor",
        "floor": 1,
        "bossFocus": [
          "High Tinker Mekkatorque",
          "Stormwall Blockade"
        ],
        "audio": "/src/audio-tours/raid-battle-of-dazaralor-harbor-retreat-mekkatorque-blockade.mp3",
        "narration": "With Rastakhan slain and furious Horde reinforcements pouring down the pyramid steps, the Alliance executes a fighting withdrawal toward its ships. Holding the harbor square in his gleaming gilded mech-suit stands High Tinker Mekkatorque, blasting cannon barrages and deploying explosive spark bots until Gallywix’s ambush forces the gnome king into emergency stasis to survive. Out on the burning piers awaits the Stormwall Blockade, where Kul Tiran tidesages Sister Katherine and Brother Joseph summon Laminaria, a colossal storm-water elemental towering between twin battleships. Shattering the tempest opens the pursuit into open water.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "High Tinker Mekkatorque",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Stormwall Blockade",
            "floor": 1
          }
        ]
      },
      {
        "id": "frozen-sea-lady-jaina-proudmoore",
        "eraLabel": "Chapter 6 · The Great Sea",
        "title": "Lady Jaina Proudmoore’s Frozen Stand",
        "placeName": "Battle of Dazar’alor",
        "placeId": "battle-of-dazaralor",
        "route": "#retail/battle-of-dazaralor",
        "floor": 7,
        "bossFocus": [
          "Lady Jaina Proudmoore"
        ],
        "audio": "/src/audio-tours/raid-battle-of-dazaralor-frozen-sea-lady-jaina-proudmoore.mp3",
        "narration": "Far out amid the rolling waves of the Great Sea, Lord Admiral Lady Jaina Proudmoore turns her flagship around to buy the retreating Alliance fleet precious time. With a sweeping gesture of her staff, the most powerful frost mage on Azeroth freezes the entire ocean solid into a vast glacial battlefield, pelting Horde boarders with Kul Tiran broadsides, howling blizzards, and blinding glacial rays while conjuring a colossal water elemental from the brine. Bleeding and exhausted after weathering the Horde’s fiercest assault, Jaina teleports clear at the final instant, leaving Dazar’alor smoking behind her and the Fourth War hurtling toward its reckoning.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 7
          },
          {
            "sentence": 1,
            "boss": "Lady Jaina Proudmoore",
            "floor": 7
          }
        ]
      }
    ]
  },
  {
    "id": "raid-uldir",
    "category": "raid-chronicle",
    "raidId": "uldir",
    "expansion": "battle-for-azeroth",
    "title": "Uldir: The Blood God’s Quarantine",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/raid-nyalotha.mp3",
    "regionLabel": "Zandalar · Nazmir",
    "durationLabel": "~5 min · 6 chapters",
    "summary": "Descend into the ancient Titan testing pyramid beneath Nazmir, navigating MOTHER’s sterilization chambers, Zul’s dark prophecy, Mythrax the Unraveler, and the artificial Old God G’huun.",
    "stops": [
      {
        "id": "nazmir-titan-pyramid",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Experiment That Should Never Have Woken",
        "placeName": "Nazmir",
        "placeId": "nazmir",
        "route": "#retail/zandalar/nazmir",
        "audio": "/src/audio-tours/raid-uldir-nazmir-titan-pyramid.mp3",
        "narration": "Uldir: The Blood God’s Quarantine, an audio tour by WoWCosmos. Half-sunk beneath the blood-soaked swamps of Nazmir rises Uldir, a colossal golden Titan pyramid built millennia ago not as a vault of creation, but as a dark research laboratory. Studying captured samples of Old God corruption in search of a cure, the Titans accidentally birthed a horrifying fifth Old God: G’huun, a ravenous parasite of blood and rot. Sealed behind three massive golden discs for ages, Uldir’s locks were shattered by the traitor prophet Zul, forcing heroes to descend before G’huun could bleed across Zandalar."
      },
      {
        "id": "descent-sanitation-taloc-mother",
        "eraLabel": "Chapter 2 · The Containment Threshold",
        "title": "Taloc & MOTHER’s Sterilization Protocol",
        "placeName": "Uldir",
        "placeId": "uldir",
        "route": "#retail/uldir",
        "floor": 1,
        "bossFocus": [
          "Taloc",
          "MOTHER"
        ],
        "audio": "/src/audio-tours/raid-uldir-descent-sanitation-taloc-mother.mp3",
        "narration": "Breaching Ruin’s Descent plunges heroes directly onto a massive Titan elevator sinking into the heart of the pyramid. Guarding the lift stands Taloc, a once-proud metallic sentinel now saturated with glowing crimson corruption, swinging a colossal cudgel across the descending shaft while blood droplets rain from above. Inside the pristine white Hall of Sanitation waits MOTHER, Uldir’s dutiful Titan matron, who insists on purging every foreign organism through three consecutive cleansing chambers filled with sweeping fire beams and wind tunnels until heroes survive her protocol and earn her vital alliance.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Taloc",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "MOTHER",
            "floor": 2
          }
        ]
      },
      {
        "id": "containment-labs-fetid-zekvoz",
        "eraLabel": "Chapter 3 · The Outer Laboratories",
        "title": "Fetid Devourer & Zek’voz, Herald of N’Zoth",
        "placeName": "Uldir",
        "placeId": "uldir",
        "route": "#retail/uldir",
        "floor": 6,
        "bossFocus": [
          "Fetid Devourer",
          "Zek'voz, Herald of N'Zoth"
        ],
        "audio": "/src/audio-tours/raid-uldir-containment-labs-fetid-zekvoz.mp3",
        "narration": "Beyond MOTHER’s quarantine doors lie the abandoned test chambers where Uldir’s darkest mistakes still prowl. Stalking the Gallery of Failures lumbers Fetid Devourer, a stitched hound-like horror fed on waste biomass that rushes toward glowing trash chutes to feast on corrupt corpuscles unless raiders intercept them first. Within the Archives of Eternity awakens Zek’voz, Herald of N’Zoth, a towering C’Thraxxi general captured ages ago who taps directly into broken Titan projection discs to unleash echoes of both C’Thun and Yogg-Saron across the archive floor.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 6
          },
          {
            "sentence": 1,
            "boss": "Fetid Devourer",
            "floor": 6
          },
          {
            "sentence": 2,
            "boss": "Zek'voz, Herald of N'Zoth",
            "floor": 4
          }
        ]
      },
      {
        "id": "plague-vault-vectis",
        "eraLabel": "Chapter 4 · The Plague Vault",
        "title": "Vectis & the Omega Vector",
        "placeName": "Uldir",
        "placeId": "uldir",
        "route": "#retail/uldir",
        "floor": 5,
        "bossFocus": [
          "Vectis"
        ],
        "audio": "/src/audio-tours/raid-uldir-plague-vault-vectis.mp3",
        "narration": "Inside the sealed Plague Vault ripples a living river of crimson blood that coalesces into a sleek, terrifying avatar of contagion. Vectis embodies the virulent blood plague that destroyed Nazmir’s ancient blood trolls, leaping invisibly between defenders through the relentless Omega Vector that leaves lingering vulnerability on every host it touches. Periodically dissolving into a swirling crimson pool that fires bolts of contagion across the room, Vectis tests healers’ discipline until the living plague evaporates and the final bridge to the Oblivion Door opens.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 5
          },
          {
            "sentence": 1,
            "boss": "Vectis",
            "floor": 5
          }
        ]
      },
      {
        "id": "oblivion-door-zul-mythrax",
        "eraLabel": "Chapter 5 · The Oblivion Door",
        "title": "Zul, Reborn & Mythrax the Unraveler",
        "placeName": "Uldir",
        "placeId": "uldir",
        "route": "#retail/uldir",
        "floor": 7,
        "bossFocus": [
          "Zul, Reborn",
          "Mythrax the Unraveler"
        ],
        "audio": "/src/audio-tours/raid-uldir-oblivion-door-zul-mythrax.mp3",
        "narration": "Atop the grand sacrificial balcony overlooking the final seal stands the dark prophet who orchestrated Zandalar’s ruin. Empowered by G’huun’s crimson blood, Zul, Reborn summons swarms of bloodthirsty crawgs and Nazmani hexers before embracing pure void shadow in a desperate final stand. When Zul tumbles into the pit below, Mythrax the Unraveler rises in answer, a colossal faceless destroyer who shattered the Zandalari seal and shears fragments of mortal existence away with Oblivion Spheres and blinding beam sweeps until the last lock falls away.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 7
          },
          {
            "sentence": 1,
            "boss": "Zul, Reborn",
            "floor": 7
          },
          {
            "sentence": 2,
            "boss": "Mythrax the Unraveler",
            "floor": 8
          }
        ]
      },
      {
        "id": "heart-of-uldir-ghuun",
        "eraLabel": "Chapter 6 · The Heart of Uldir",
        "title": "G’huun & the Reorigination Drive",
        "placeName": "Uldir",
        "placeId": "uldir",
        "route": "#retail/uldir",
        "floor": 7,
        "bossFocus": [
          "G'huun"
        ],
        "audio": "/src/audio-tours/raid-uldir-heart-of-uldir-ghuun.mp3",
        "narration": "At the deepest point of Uldir writhes a colossal grub-like mountain of pale flesh, glowing pustules, and endless crimson hunger. G’huun cannot be felled by mortal steel alone; while defenders hold off swarming tendrils on the lower floor, brave runners race along twin elevated catwalks passing glowing Power Matrices from hand to hand to charge MOTHER’s Titan Reorigination Drive. When blinding golden fire finally scorches G’huun’s chamber and exposes the artificial Old God’s core, heroes shatter the Blood God forever and seal Uldir’s nightmare in ash.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 7
          },
          {
            "sentence": 1,
            "boss": "G'huun",
            "floor": 8
          }
        ]
      }
    ]
  },
  {
    "id": "raid-crucible-of-storms",
    "category": "raid-chronicle",
    "raidId": "crucible-of-storms",
    "expansion": "battle-for-azeroth",
    "title": "Crucible of Storms: Whispers Beneath Stormsong",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-nyalotha.mp3",
    "regionLabel": "Kul Tiras · Stormsong Valley",
    "durationLabel": "~2.5 min · 3 chapters",
    "summary": "Descend beneath the Shrine of the Storm in Stormsong Valley to confront the Restless Cabal and Uu’nat, Harbinger of the Void, wielding three ancient relics of N’Zoth.",
    "stops": [
      {
        "id": "stormsong-shrine-whispers",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "What Sleeps Beneath the Shrine of the Storm",
        "placeName": "Stormsong Valley",
        "placeId": "stormsong-valley",
        "route": "#retail/kul-tiras/stormsong-valley",
        "audio": "/src/audio-tours/raid-crucible-of-storms-stormsong-shrine-whispers.mp3",
        "narration": "Crucible of Storms: Whispers Beneath Stormsong, an audio tour by WoWCosmos. Beneath the crashing cliffs of Stormsong Valley’s Shrine of the Storm, Kul Tiras’s revered tidesages had long listened to the soothing song of the sea. Yet deep under the monastery’s sea-caves lay a far older, darker choir: a sunken obsidian shrine pulsing with the living whispers of N’Zoth. Following the trail of Xal’atath’s empty blade into the flooded cavern reveals three ominous gifts of the Void already humming with ancient power."
      },
      {
        "id": "shrine-shadows-restless-cabal",
        "eraLabel": "Chapter 2 · The Relics of N’Zoth",
        "title": "The Restless Cabal: Zaxasj & Fa’thuul",
        "placeName": "Crucible of Storms",
        "placeId": "crucible-of-storms",
        "route": "#retail/crucible-of-storms",
        "floor": 1,
        "bossFocus": [
          "The Restless Cabal"
        ],
        "audio": "/src/audio-tours/raid-crucible-of-storms-shrine-shadows-restless-cabal.mp3",
        "narration": "Around the central water-slick altar loom two towering servants of the deep guarding three cursed relics: the Void Stone, the Tempest Caller, and the Trident of Deep Ocean. The Restless Cabal pairs Zaxasj the Speaker, warping mortal minds with crushing psychic blasts, alongside Fa’thuul the Feared, cleaving stone with abyssal strikes. Every time either servant weakens, they channel one of the relics to summon storms, shields, or oceanic waves until heroes shatter both eldritch champions and claim the three volatile artifacts themselves.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "The Restless Cabal",
            "floor": 1
          }
        ]
      },
      {
        "id": "abyssal-altar-uunat",
        "eraLabel": "Chapter 3 · The Gift of N’Zoth",
        "title": "Uu’nat, Harbinger of the Void",
        "placeName": "Crucible of Storms",
        "placeId": "crucible-of-storms",
        "route": "#retail/crucible-of-storms",
        "floor": 2,
        "bossFocus": [
          "Uu'nat, Harbinger of the Void"
        ],
        "audio": "/src/audio-tours/raid-crucible-of-storms-abyssal-altar-uunat.mp3",
        "narration": "Rising straight out of the foaming abyssal well towers Uu’nat, Harbinger of the Void, an immense n’raqi herald gazing through N’Zoth’s own burning amber eyes. To survive Uu’nat’s piercing gazes, engulfing storm currents, and relentless armies of undying guardians, three designated heroes must actively wield the captured Trident, Tempest Caller, and Void Stone at the exact heartbeat of danger. When Uu’nat finally collapses into the dark tide, N’Zoth’s triumphant whisper lingers in the cavern, announcing that his true awakening beneath Nazjatar has only just begun.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Uu'nat, Harbinger of the Void",
            "floor": 2
          }
        ]
      }
    ]
  },
  {
    "id": "raid-castle-nathria",
    "category": "raid-chronicle",
    "raidId": "castle-nathria",
    "expansion": "shadowlands",
    "title": "Castle Nathria: The Court of Sire Denathrius",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/raid-castle-nathria.mp3",
    "regionLabel": "Shadowlands · Revendreth",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Storm Sire Denathrius’s gothic keep in Revendreth alongside Prince Renathal, confronting Shriekwing, Kael’thas’s torment, Artificer Xy’mox, the Council of Blood, and the Master of the Nathrezim.",
    "stops": [
      {
        "id": "revendreth-anima-drought-treason",
        "eraLabel": "Chapter 1 · The Gothic Spires",
        "title": "Revendreth & the Treason of Sire Denathrius",
        "placeName": "Revendreth",
        "placeId": "revendreth",
        "route": "#retail/shadowlands/revendreth",
        "audio": "/src/audio-tours/raid-castle-nathria-revendreth-anima-drought-treason.mp3",
        "narration": "Castle Nathria: The Court of Sire Denathrius, an audio tour by WoWCosmos. High above the crimson spires and weeping gargoyles of Revendreth looms Castle Nathria, ancestral seat of Sire Denathrius, Eternal One of Sin and secret creator of the dreadlords. While the entire Shadowlands withered under an agonizing anima drought, Denathrius privately hoarded oceans of stolen soul-energy inside his cathedral vaults, funneling it directly into the Maw to empower the Jailer’s chains. Rallying beside the rebellious Prince Renathal, General Draven, and the Accuser, mortals assaulted the gilded fortress to confront its suave, merciless host before he poured Revendreth’s last drop of anima into the abyss."
      },
      {
        "id": "grand-walk-shriekwing-altimor-destroyer",
        "eraLabel": "Chapter 2 · The Grand Walk",
        "title": "Shriekwing, Huntsman Altimor & the Hungering Destroyer",
        "placeName": "Castle Nathria",
        "placeId": "castle-nathria",
        "route": "#retail/castle-nathria",
        "floor": 1,
        "bossFocus": [
          "Shriekwing",
          "Huntsman Altimor",
          "Hungering Destroyer"
        ],
        "audio": "/src/audio-tours/raid-castle-nathria-grand-walk-shriekwing-altimor-destroyer.mp3",
        "narration": "Inside the shadowed nave of the Grand Walk hangs Shriekwing, a monstrous blind dredger-bat mutated by blood magic that hunts by piercing echolocation, forcing intruders to crouch behind marble pillars whenever her sonar shrieks sweep the hall. Beyond the crimson tapestries awaits Huntsman Altimor, master of Denathrius’s kennels, siccing his beloved gargon hounds Margore, Bargast, and Hecutis upon trespassers. Deep beneath the banquet cellars groans the Hungering Destroyer, a starved devourer pulled straight from the In-Between and bloated on anima, draining the warmth from living veins until champions quench its cosmic gluttony.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Shriekwing",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Huntsman Altimor",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Hungering Destroyer",
            "floor": 1
          }
        ]
      },
      {
        "id": "prides-prison-kaelthas-xymox-inerva",
        "eraLabel": "Chapter 3 · Vaults & Pride’s Prison",
        "title": "Sun King’s Salvation, Artificer Xy’mox & Lady Inerva",
        "placeName": "Castle Nathria",
        "placeId": "castle-nathria",
        "route": "#retail/castle-nathria",
        "floor": 4,
        "bossFocus": [
          "Sun King’s Salvation",
          "Artificer Xy’mox",
          "Lady Inerva Darkvein"
        ],
        "audio": "/src/audio-tours/raid-castle-nathria-prides-prison-kaelthas-xymox-inerva.mp3",
        "narration": "In Pride’s Prison hangs a legendary soul on the brink of ruin: Kael’thas Sunstrider, chained beneath anima siphons as Denathrius’s jailers twist his arrogance into a living weapon. Fighting back waves of assassins while healers pour restorative light straight into the fallen prince, heroes purge the Shade of Kael’thas and begin his long road toward redemption. Nearby in the reliquary grins Artificer Xy’mox, a crafty broker dealer who unleashes stolen relics from across the Shadowlands via dimensional wormholes. Down in the Purloined Stores, Lady Inerva Darkvein channels overflowing anima vats into volatile beams, testing how well raiders drain her forbidden reservoirs.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Sun King's Salvation",
            "floor": 4
          },
          {
            "sentence": 2,
            "boss": "Artificer Xy'mox",
            "floor": 3
          },
          {
            "sentence": 3,
            "boss": "Lady Inerva Darkvein",
            "floor": 2
          }
        ]
      },
      {
        "id": "feast-of-arrogance-council-of-blood",
        "eraLabel": "Chapter 4 · Feast of Arrogance",
        "title": "The Council of Blood & the Danse Macabre",
        "placeName": "Castle Nathria",
        "placeId": "castle-nathria",
        "route": "#retail/castle-nathria",
        "floor": 5,
        "bossFocus": [
          "The Council of Blood"
        ],
        "audio": "/src/audio-tours/raid-castle-nathria-feast-of-arrogance-council-of-blood.mp3",
        "narration": "Candlelight shimmers over polished crimson marble in the Feast of Arrogance, Castle Nathria’s grand ballroom. Here presides the Council of Blood: Castellan Niklaus, Baroness Frieda, and Lord Stavros, three aristocratic venthyr who treat mortal combat as a glittering courtly entertainment. Each time one noble falls, the surviving hosts grow deadlier and summon fresh retainers across the floor. Twice during the battle, the music swells and the entire ballroom pauses for the Danse Macabre, compelling every hero to prance left, sashay right, and boogie down in exact rhythm under the Dread Master’s spotlight or suffer deadly humiliation.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 5
          },
          {
            "sentence": 1,
            "boss": "The Council of Blood",
            "floor": 5
          }
        ]
      },
      {
        "id": "sludgefist-stone-legion-generals",
        "eraLabel": "Chapter 5 · Spire & Ramparts",
        "title": "Sludgefist & the Stone Legion Generals",
        "placeName": "Castle Nathria",
        "placeId": "castle-nathria",
        "route": "#retail/castle-nathria",
        "floor": 1,
        "bossFocus": [
          "Sludgefist",
          "Stone Legion Generals"
        ],
        "audio": "/src/audio-tours/raid-castle-nathria-sludgefist-stone-legion-generals.mp3",
        "narration": "Shaking the foundations beneath the keep charges Sludgefist, a colossal mud-born brute shackled by Sire Denathrius’s own chains who binds two warriors together in crashing agony until raiders trick him into slamming headfirst into the hall’s massive stone pillars, bringing the ceiling down around him. High on the storm-swept battlements stand General Kaal and General Grashaal, the Stone Legion Generals, ancient winged stoneborn sculpted by Denathrius himself to serve as Revendreth’s invincible vanguard. Aided by Prince Renathal’s crystal light, champions crack their granite hides and clear the grand balcony of Nightcloak Sanctum.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Sludgefist",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Stone Legion Generals",
            "floor": 6
          }
        ]
      },
      {
        "id": "nightcloak-sanctum-sire-denathrius",
        "eraLabel": "Chapter 6 · Nightcloak Sanctum",
        "title": "Sire Denathrius & the Blade Remornia",
        "placeName": "Castle Nathria",
        "placeId": "castle-nathria",
        "route": "#retail/castle-nathria",
        "floor": 6,
        "bossFocus": [
          "Sire Denathrius"
        ],
        "audio": "/src/audio-tours/raid-castle-nathria-nightcloak-sanctum-sire-denathrius.mp3",
        "narration": "In the crimson splendor of Nightcloak Sanctum awaits Sire Denathrius himself, wineglass abandoned, with his bloodthirsty sentient runeblade Remornia whispering hungrily at his side. Scoffing at mortal rebellion, the Master of Revendreth burdens intruders with suffocating sins before shattering the floor and sweeping the duel onto mirrored balconies across a scarlet chasm. At the climax, Denathrius takes Remornia directly in hand, carving crimson arcs through shadows and summoning his own mirror reflections. When he finally falls, Prince Renathal traps Denathrius’s immortal essence inside Remornia’s hilt, though the dreadlords lurking in the dark are already plotting their master’s escape.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Sire Denathrius",
            "floor": 6
          }
        ]
      }
    ]
  },
  {
    "id": "raid-sepulcher",
    "category": "raid-chronicle",
    "raidId": "sepulcher-of-the-first-ones",
    "expansion": "shadowlands",
    "title": "Sepulcher of the First Ones: Forge of Afterlives",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-sepulcher.mp3",
    "regionLabel": "Shadowlands · Zereth Mortis",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Cross into the Progenitors’ sacred workshop in Zereth Mortis to stop Zovaal from rewriting reality, facing the Prototype Pantheon, Halondrus, dominated Anduin Wrynn, Rygelon, and the Jailer.",
    "stops": [
      {
        "id": "zereth-mortis-workshop-of-creation",
        "eraLabel": "Chapter 1 · Beyond the Veil",
        "title": "Zereth Mortis & the Jailer’s Gambit",
        "placeName": "Zereth Mortis",
        "placeId": "zereth-mortis",
        "route": "#retail/shadowlands/zereth-mortis",
        "audio": "/src/audio-tours/raid-sepulcher-zereth-mortis-workshop-of-creation.mp3",
        "narration": "Sepulcher of the First Ones: Forge of Afterlives, an audio tour by WoWCosmos. Floating on the shimmering rim of Zereth Mortis stands the most sacred edifice in all the Shadowlands: the Sepulcher of the First Ones, the cosmic workshop where the Progenitors designed death and countless afterlives. Having stolen the five sigils of the Eternal Ones and bound young King Anduin Wrynn with Domination magic, Zovaal the Jailer crossed the impossible threshold to seize the Machine of Origination at its heart. Should he succeed, every soul in creation will bow beneath one grim will. Wearing crowns woven by the Primus to resist Domination, Azeroth’s heroes followed him inside."
      },
      {
        "id": "immortal-hearth-guardian-skolex-dausegne",
        "eraLabel": "Chapter 2 · The Outer Threshold",
        "title": "Vigilant Guardian, Skolex, Xy’mox & Dausegne",
        "placeName": "Sepulcher of the First Ones",
        "placeId": "sepulcher-of-the-first-ones",
        "route": "#retail/sepulcher-of-the-first-ones",
        "floor": 1,
        "bossFocus": [
          "Vigilant Guardian",
          "Skolex, the Insatiable Ravener",
          "Artificer Xy’mox",
          "Dausegne, the Fallen Oracle"
        ],
        "audio": "/src/audio-tours/raid-sepulcher-immortal-hearth-guardian-skolex-dausegne.mp3",
        "narration": "Inside the geometric golden halls of the Immortal Hearth awakens the Vigilant Guardian, an ancient Progenitor sentinel twisted by Mawsworn corruption into a towering engine of raw defense. In the Ephemeral Plains burrows Skolex, an insatiable devourer worm that chewed straight through the Sepulcher’s walls to gorge on cosmic ephemera, while the ever-opportunistic Artificer Xy’mox returns in a bid to plunder First One relics amid the chaos. Blocking the radiant bridge toward the inner sanctum stands Dausegne, the Fallen Oracle, a corrupted automa priestess who weaponizes haloed rings of disintegration across gleaming pools of liquid gold.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Vigilant Guardian",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Skolex, the Insatiable Ravener",
            "floor": 4
          },
          {
            "sentence": 1,
            "match": "Artificer Xy’mox",
            "boss": "Artificer Xy'mox",
            "floor": 4
          },
          {
            "sentence": 2,
            "boss": "Dausegne, the Fallen Oracle",
            "floor": 2
          }
        ]
      },
      {
        "id": "genesis-cradle-prototype-pantheon-lihuvim",
        "eraLabel": "Chapter 3 · Genesis Cradle",
        "title": "The Prototype Pantheon & Lihuvim, Principal Architect",
        "placeName": "Sepulcher of the First Ones",
        "placeId": "sepulcher-of-the-first-ones",
        "route": "#retail/sepulcher-of-the-first-ones",
        "floor": 3,
        "bossFocus": [
          "Prototype Pantheon",
          "Lihuvim, Principal Architect"
        ],
        "audio": "/src/audio-tours/raid-sepulcher-genesis-cradle-prototype-pantheon-lihuvim.mp3",
        "narration": "Entering the sunlit Genesis Cradle reveals one of the Shadowlands’ most awe-inspiring secrets: the Prototype Pantheon. Before the First Ones crafted Kyrestia, Denathrius, the Winter Queen, and the Primus, they forged four imperfect test vessels without eternal souls, now roused by Mawsworn wards to defend the cradle as a unified chorus of duty, war, renewal, and absolution. Beyond their dais works Lihuvim, the Principal Architect, a serene geometric automa weaving fresh cosmic protoforms straight out of radiant light and harmonic geometry, forcing champions to dismantle her living blueprints before her creations overwhelm the vault.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Prototype Pantheon",
            "floor": 3
          },
          {
            "sentence": 2,
            "boss": "Lihuvim, Principal Architect",
            "floor": 3
          }
        ]
      },
      {
        "id": "endless-foundry-halondrus-reclaimer",
        "eraLabel": "Chapter 4 · The Endless Foundry",
        "title": "Halondrus the Reclaimer’s Relentless March",
        "placeName": "Sepulcher of the First Ones",
        "placeId": "sepulcher-of-the-first-ones",
        "route": "#retail/sepulcher-of-the-first-ones",
        "floor": 4,
        "bossFocus": [
          "Halondrus the Reclaimer"
        ],
        "audio": "/src/audio-tours/raid-sepulcher-endless-foundry-halondrus-reclaimer.mp3",
        "narration": "Far below the golden arches lies the Endless Foundry, where Halondrus the Reclaimer has dutifully salvaged cosmic ephemera for eternity. Resembling a colossal four-legged geometric crab of polished alabaster and gold, Halondrus knows nothing of good or evil, only that mortal trespassers threaten the sanctity of the Sepulcher. Marching steadily across three sweeping chambers while dislodging volatile ephemera bombs that raiders must catch and carry with trembling precision, Halondrus fires searing planetcracker beams down narrow corridors until its ancient frame finally powers down, opening the way to the Jailer’s most tragic hostage.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Halondrus the Reclaimer",
            "floor": 4
          }
        ]
      },
      {
        "id": "dominations-grasp-anduin-lords-rygelon",
        "eraLabel": "Chapter 5 · Domination’s Grasp",
        "title": "Anduin Wrynn, the Lords of Dread & Rygelon",
        "placeName": "Sepulcher of the First Ones",
        "placeId": "sepulcher-of-the-first-ones",
        "route": "#retail/sepulcher-of-the-first-ones",
        "floor": 5,
        "bossFocus": [
          "Anduin Wrynn",
          "Lords of Dread",
          "Rygelon"
        ],
        "audio": "/src/audio-tours/raid-sepulcher-dominations-grasp-anduin-lords-rygelon.mp3",
        "narration": "Waiting inside Domination’s Grasp stands young King Anduin Wrynn, pale eyes glowing cold steel-blue as the mourneblade Kingsmourne bends his noble heart into Zovaal’s puppet. Descending into the haunted blade’s reflection, heroes fight the Remnant of a Fallen King until the echoing spirits of Varian Wrynn and Varok Saurfang steady Anduin’s hand, allowing him to shatter Kingsmourne himself and break free of the Jailer’s chains. Past his liberation lurk Mal’Ganis and Kin’tessa, the scheming Lords of Dread sowing paranoia in darkness, alongside Rygelon, a captive constellar of pure starlight driven to collapse stars before the final chamber.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Anduin Wrynn",
            "floor": 5
          },
          {
            "sentence": 2,
            "boss": "Lords of Dread",
            "floor": 6
          },
          {
            "sentence": 2,
            "match": "Rygelon",
            "boss": "Rygelon",
            "floor": 6
          }
        ]
      },
      {
        "id": "grand-design-zovaal-the-jailer",
        "eraLabel": "Chapter 6 · The Grand Design",
        "title": "Zovaal the Jailer & the Warning of a Divided Cosmos",
        "placeName": "Sepulcher of the First Ones",
        "placeId": "sepulcher-of-the-first-ones",
        "route": "#retail/sepulcher-of-the-first-ones",
        "floor": 7,
        "bossFocus": [
          "The Jailer"
        ],
        "audio": "/src/audio-tours/raid-sepulcher-grand-design-zovaal-the-jailer.mp3",
        "narration": "At the dizzying apex of the Grand Design stands Zovaal the Jailer, clad in gleaming Progenitor armor as he channels siphoned energy straight from Azeroth’s own distant worldsoul into the Machine of Origination. Hurling runes of Domination, shattering pillars across cosmic pits, and attempting to rewrite mortality itself, Zovaal battles with terrifying calm until Azeroth’s own radiant warmth shields her champions against unmaking. As Zovaal’s silver frame cracks and reverts to an empty Progenitor husk, his dying whisper lingers like a cold shadow: a cosmos divided cannot survive what is to come.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "The Jailer",
            "floor": 7
          }
        ]
      }
    ]
  },
  {
    "id": "raid-sanctum-of-domination",
    "category": "raid-chronicle",
    "raidId": "sanctum-of-domination",
    "expansion": "shadowlands",
    "title": "Sanctum of Domination: Ascent of Torghast",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/sylvanas-windrunner.mp3",
    "regionLabel": "Shadowlands · The Maw",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Scale the iron spires of Torghast into the Jailer’s dark citadel, confronting the Tarragrue, the Remnant of Ner’zhul, Kel’Thuzad’s final scheme, and Sylvanas Windrunner atop the Pinnacle of Domination.",
    "stops": [
      {
        "id": "the-maw-torghast-breach",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "March Into the Tower of the Damned",
        "placeName": "The Maw",
        "placeId": "the-maw",
        "route": "#retail/shadowlands/the-maw",
        "audio": "/src/audio-tours/raid-sanctum-of-domination-the-maw-torghast-breach.mp3",
        "narration": "Sanctum of Domination: Ascent of Torghast, an audio tour by WoWCosmos. Rising out of the choking ash plains of the Maw looms Torghast, the endless iron tower where Zovaal the Jailer forged Chains of Domination to shatter reality itself. After stealing the sigils of the Kyrian, Night Fae, and Necrolords through a dominated Anduin Wrynn, Zovaal needed only the Arbiter’s final sigil in Oribos to reach Zereth Mortis. Uniting all four Covenants alongside Thrall, Jaina, and Bolvar Fordragon, mortal Maw Walkers breached the Sanctum of Domination to halt Sylvanas Windrunner before the Jailer’s grand design could lock into place."
      },
      {
        "id": "lower-foundry-tarragrue-eye-nine",
        "eraLabel": "Chapter 2 · The Outer Defenses",
        "title": "The Tarragrue, Eye of the Jailer & The Nine",
        "placeName": "Sanctum of Domination",
        "placeId": "sanctum-of-domination",
        "route": "#retail/sanctum-of-domination",
        "floor": 1,
        "bossFocus": [
          "The Tarragrue",
          "The Eye of the Jailer",
          "The Nine"
        ],
        "audio": "/src/audio-tours/raid-sanctum-of-domination-lower-foundry-tarragrue-eye-nine.mp3",
        "narration": "Every gateway inside Torghast’s iron throat is watched by nightmares born of sheer torment. Lumbering through the Tower of the Damned stalks The Tarragrue, a towering shadow-beast powered by mist-shrouded anima powers that heroes turn back against it in brutal melee. Ascending into Shadowsteel Foundry reveals The Eye of the Jailer, the corrupted, watchful gaze of the Titan-forged Odyn ripped free millennia ago, firing searing death beams across chained platforms. Guarding the foundry exit soar The Nine, the last original winged val’kyr bound to Sylvanas’s will, diving in sweeping formations until their song falls silent.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "The Tarragrue",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "The Eye of the Jailer",
            "floor": 2
          },
          {
            "sentence": 3,
            "boss": "The Nine",
            "floor": 2
          }
        ]
      },
      {
        "id": "torment-chambers-nerzhul-dormazain-raznal",
        "eraLabel": "Chapter 3 · The Torment Chambers",
        "title": "Remnant of Ner’zhul, Dormazain & Painsmith Raznal",
        "placeName": "Sanctum of Domination",
        "placeId": "sanctum-of-domination",
        "route": "#retail/sanctum-of-domination",
        "floor": 3,
        "bossFocus": [
          "Remnant of Ner'zhul",
          "Soulrender Dormazain",
          "Painsmith Raznal"
        ],
        "audio": "/src/audio-tours/raid-sanctum-of-domination-torment-chambers-nerzhul-dormazain-raznal.mp3",
        "narration": "Within the screeching iron halls of the Torment Chambers, the Jailer breaks history’s proudest souls into weapons. Chained above an abyss shrieks the Remnant of Ner’zhul, the tortured shred of the original Lich King reduced to flinging orbs of malice across a shrinking platform. Deeper inside waits Soulrender Dormazain, who draws endless torment from captive Garrosh Hellscream, until the defiant former warchief shatters his own chains and obliterates Dormazain in one final fiery roar. At the fiery anvil pounds Painsmith Raznal, sending rolling walls of spiked iron balls and blazing forge-hammers across a deadly gridded floor.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Remnant of Ner'zhul",
            "floor": 3
          },
          {
            "sentence": 2,
            "boss": "Soulrender Dormazain",
            "floor": 3
          },
          {
            "sentence": 3,
            "boss": "Painsmith Raznal",
            "floor": 3
          }
        ]
      },
      {
        "id": "crown-gorgoa-guardian-fatescribe",
        "eraLabel": "Chapter 4 · Crown of Gorgoa",
        "title": "Guardian of the First Ones & Fatescribe Roh-Kalo",
        "placeName": "Sanctum of Domination",
        "placeId": "sanctum-of-domination",
        "route": "#retail/sanctum-of-domination",
        "floor": 4,
        "bossFocus": [
          "Guardian of the First Ones",
          "Fatescribe Roh-Kalo"
        ],
        "audio": "/src/audio-tours/raid-sanctum-of-domination-crown-gorgoa-guardian-fatescribe.mp3",
        "narration": "High above the tortured dungeons rises the Crown of Gorgoa, where stolen relics of the cosmos itself are wired into the Jailer’s machinery. Defending a glowing core chamber stands the Guardian of the First Ones, an ancient geometric sentinel dragged from Zereth Mortis whose melting radiation pulses force fighters to cycle rapidly between three stabilizing power cores. Beside the spinning looms of destiny floats Fatescribe Roh-Kalo, an enslaved Attendant who rewrites mortal fate upon colossal rotating runic rings that raiders must physically align in harmony before cosmic annihilation erases the platform.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "Guardian of the First Ones",
            "floor": 4
          },
          {
            "sentence": 2,
            "boss": "Fatescribe Roh-Kalo",
            "floor": 4
          }
        ]
      },
      {
        "id": "crown-gorgoa-kelthuzad",
        "eraLabel": "Chapter 5 · The Archlich’s Phylactery",
        "title": "Kel’Thuzad’s Final Scheme",
        "placeName": "Sanctum of Domination",
        "placeId": "sanctum-of-domination",
        "route": "#retail/sanctum-of-domination",
        "floor": 4,
        "bossFocus": [
          "Kel'Thuzad"
        ],
        "audio": "/src/audio-tours/raid-sanctum-of-domination-crown-gorgoa-kelthuzad.mp3",
        "narration": "Before the lift to the tower’s summit waits an old nemesis who had secretly served the Jailer since the earliest days of the Scourge. Rising in cold necromantic triumph hovers Kel’Thuzad, archlich of Naxxramas, commanding endless frost blasts, glacial spikes, and bone-chilling minions from Maldraxxus’s fallen houses. To end the schemer permanently at last, bold strike teams plunge straight inside his shattered phylactery realm to slay the Remnant of Kel’Thuzad while allies hold the outer hall against rising armies of the dead. When the phylactery shatters in the Shadowlands itself, Azeroth’s oldest necromancer finally meets true oblivion.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "Kel'Thuzad",
            "floor": 4
          }
        ]
      },
      {
        "id": "pinnacle-domination-sylvanas-windrunner",
        "eraLabel": "Chapter 6 · Pinnacle of Domination",
        "title": "Sylvanas Windrunner & the Shattered Soul",
        "placeName": "Sanctum of Domination",
        "placeId": "sanctum-of-domination",
        "route": "#retail/sanctum-of-domination",
        "floor": 5,
        "bossFocus": [
          "Sylvanas Windrunner"
        ],
        "audio": "/src/audio-tours/raid-sanctum-of-domination-pinnacle-domination-sylvanas-windrunner.mp3",
        "narration": "At the windswept Pinnacle of Domination, where the Arbiter’s floating spire of Oribos hovers chained directly overhead, stands the former Warchief herself. Sylvanas Windrunner rains black domination arrows across the summit before leaping across drifting stone bridges spun through the abyss, dueling Bolvar, Thrall, and Jaina while Zovaal claims the Arbiter’s sigil above. Yet the instant Zovaal boasts that all will serve him, Sylvanas recoils in horrified defiance and looses a lone arrow at his heart. Restoring the long-severed Ranger-General half of her soul as a cruel parting gift, the Jailer vanishes through a cosmic rift, leaving Sylvanas broken at her captors’ feet.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 5
          },
          {
            "sentence": 1,
            "boss": "Sylvanas Windrunner",
            "floor": 5
          }
        ]
      }
    ]
  },
  {
    "id": "raid-amirdrassil",
    "category": "raid-chronicle",
    "raidId": "amirdrassil-the-dreams-hope",
    "expansion": "dragonflight",
    "title": "Amirdrassil, the Dream’s Hope: Defense of the World Tree",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-amirdrassil.mp3",
    "regionLabel": "Emerald Dream · Amirdrassil",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Defend the newborn World Tree Amirdrassil inside the Emerald Dream from Fyrakk’s shadowflame siege, confronting Igira, Larodar, Nymue, Firelord Smolderon, Tindral Sageswift, and Fyrakk the Blazing.",
    "stops": [
      {
        "id": "emerald-dream-newborn-world-tree",
        "eraLabel": "Chapter 1 · The Verdant Sanctuary",
        "title": "Amirdrassil Blooms in the Emerald Dream",
        "placeName": "Emerald Dream",
        "placeId": "emerald-dream",
        "route": "#retail/emerald-dream",
        "audio": "/src/audio-tours/raid-amirdrassil-emerald-dream-newborn-world-tree.mp3",
        "narration": "Amirdrassil, the Dream’s Hope: Defense of the World Tree, an audio tour by WoWCosmos. Nurtured from a single luminous seed blessed by Elune and the Winter Queen and cradling the rescued souls of Teldrassil, the newborn World Tree Amirdrassil took root inside the Emerald Dream, preparing to cross over into the Dragon Isles as a new home for the night elves. Yet Fyrakk the Blazing, Primal Incarnate of Fire driven mad by shadowflame, forged a dark alliance with the Druids of the Flame and tore straight into the Dream. Determined to infuse the tree’s living heart with shadowflame and burn Azeroth to cinders, Fyrakk marched upon the Wellspring Atrium while dragonflights and mortals rallied beneath its boughs."
      },
      {
        "id": "wellspring-atrium-gnarlroot-igira-volcoross",
        "eraLabel": "Chapter 2 · The Scorched Roots",
        "title": "Gnarlroot, Igira the Cruel & Volcoross",
        "placeName": "Amirdrassil, the Dream’s Hope",
        "placeId": "amirdrassil-the-dreams-hope",
        "route": "#retail/amirdrassil-the-dreams-hope",
        "floor": 1,
        "bossFocus": [
          "Gnarlroot",
          "Igira the Cruel",
          "Volcoross"
        ],
        "audio": "/src/audio-tours/raid-amirdrassil-wellspring-atrium-gnarlroot-igira-volcoross.mp3",
        "narration": "Across the burning threshold of the Wellspring Atrium lurches Gnarlroot, once a gentle ancient protector of the Dream now charred from bark to sap by Fyrakk’s shadowflame, weeping embers as heroes purge his twisted roots. Deeper inside the Scorched Hall laughs Igira the Cruel, a sadistic Djaradin elder who forges torment-blades straight out of her victims’ screams, hurling jagged spears and swirling axe-rings across the hall. Coiled around a volcanic chasm waits Volcoross, a mythic lava serpent of legends so vast it threatens to swallow the Emerald Dream’s foundations whole before its molten scales shatter.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Gnarlroot",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Igira the Cruel",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Volcoross",
            "floor": 2
          }
        ]
      },
      {
        "id": "verdant-terrace-council-larodar-nymue",
        "eraLabel": "Chapter 3 · Terrace & Loom of Order",
        "title": "Council of Dreams, Larodar & Nymue",
        "placeName": "Amirdrassil, the Dream’s Hope",
        "placeId": "amirdrassil-the-dreams-hope",
        "route": "#retail/amirdrassil-the-dreams-hope",
        "floor": 3,
        "bossFocus": [
          "Council of Dreams",
          "Larodar, Keeper of the Flame",
          "Nymue, Weaver of the Cycle"
        ],
        "audio": "/src/audio-tours/raid-amirdrassil-verdant-terrace-council-larodar-nymue.mp3",
        "narration": "Not every battle inside Amirdrassil stems from malice. On the sunlit Verdant Terrace, the wild protectors Urctos, Aerwynn, and Pip challenge intruders as the Council of Dreams, testing mortal strength before granting safe passage. Yet nearby burns pure tragedy: Larodar, once a faithful Keeper of the Grove who succumbed to despair and embraced flame, now torches the sacred glade until heroes quench his briars with living Dream water. Guarding the ancient bridge stands Nymue, Weaver of the Cycle, a serene Titan-forged matrix weaver left by Freya to enforce Order across the wild Dream, testing mortals amid glowing emerald looms.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Council of Dreams",
            "floor": 3
          },
          {
            "sentence": 2,
            "boss": "Larodar, Keeper of the Flame",
            "floor": 2
          },
          {
            "sentence": 3,
            "boss": "Nymue, Weaver of the Cycle",
            "floor": 3
          }
        ]
      },
      {
        "id": "throne-of-the-firelord-smolderon",
        "eraLabel": "Chapter 4 · Throne of the Firelord",
        "title": "Smolderon, the Fallen Firelord",
        "placeName": "Amirdrassil, the Dream’s Hope",
        "placeId": "amirdrassil-the-dreams-hope",
        "route": "#retail/amirdrassil-the-dreams-hope",
        "floor": 4,
        "bossFocus": [
          "Smolderon"
        ],
        "audio": "/src/audio-tours/raid-amirdrassil-throne-of-the-firelord-smolderon.mp3",
        "narration": "Through a blazing rift torn directly into the Elemental Plane rises Smolderon, the Firelord who inherited Ragnaros’s vacant throne during the Legion invasion, only to ally himself with Fyrakk’s Druids of the Flame in hopes of setting the entire mortal world alight. Wielding his massive volcanic warhammer Emberscar, Smolderon brands warriors with searing heat and erupts into raging infernos across the scorched bridge. Yet even as champions strike the Firelord down, a horrifying twist unfolds: Fyrakk swoops down from above, siphons Smolderon’s dying elemental soul straight into his monstrous axe Fyr’alath, and ascends toward the tree’s crown.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Smolderon",
            "floor": 4
          }
        ]
      },
      {
        "id": "skyward-boughs-tindral-sageswift",
        "eraLabel": "Chapter 5 · Skyward Boughs",
        "title": "Tindral Sageswift, Seer of the Flame",
        "placeName": "Amirdrassil, the Dream’s Hope",
        "placeId": "amirdrassil-the-dreams-hope",
        "route": "#retail/amirdrassil-the-dreams-hope",
        "floor": 5,
        "bossFocus": [
          "Tindral Sageswift, Seer of the Flame"
        ],
        "audio": "/src/audio-tours/raid-amirdrassil-skyward-boughs-tindral-sageswift.mp3",
        "narration": "High among the blossoming canopies of Amirdrassil waits Tindral Sageswift, the broken night elf archdruid who lost his family in the burning of Teldrassil and chose vengeance through fire over endless grief. Leading the revived Druids of the Flame, Tindral shifts effortlessly between fiery moonkin, flaming treant, and soaring firehawk forms. Between phases, he leaps straight off the tree limbs into the open sky, forcing champions to mount their dragonriding drakes mid-combat and soar through blazing emerald clouds from bough to bough to cut off his burning seeds before they ignite the tree.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Tindral Sageswift, Seer of the Flame",
            "floor": 5
          }
        ]
      },
      {
        "id": "amirdrassil-heart-fyrakk-blazing-renewal",
        "eraLabel": "Chapter 6 · Heart of Amirdrassil",
        "title": "Fyrakk the Blazing & the Blessing of Azeroth",
        "placeName": "Amirdrassil, the Dream’s Hope",
        "placeId": "amirdrassil-the-dreams-hope",
        "route": "#retail/amirdrassil-the-dreams-hope",
        "floor": 9,
        "bossFocus": [
          "Fyrakk the Blazing"
        ],
        "audio": "/src/audio-tours/raid-amirdrassil-amirdrassil-heart-fyrakk-blazing-renewal.mp3",
        "narration": "At the radiant Heart of Amirdrassil descends Fyrakk the Blazing, wielding the shadowflame axe Fyr’alath and roaring with apocalyptic glee as he tries to corrupt the World Tree’s glowing core. Fighting beside the spirits of Teldrassil while carrying glowing seeds of Amirdrassil to shelter allies from shadowflame apocalypses, champions shatter the Primal Incarnate’s fiery scales as Vyranoth and the Aspects witness his end. In the hushed glory that follows, Amirdrassil blossoms fully into the waking Dragon Isles, and Azeroth’s own worldsoul bestows her radiant blessing directly upon Alexstrasza, Nozdormu, Kalecgos, Merithra, Ebyssian, and Vyranoth, restoring the Aspects in a new age of hope.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Fyrakk the Blazing",
            "floor": 9
          }
        ]
      }
    ]
  },
  {
    "id": "raid-vault-of-the-incarnates",
    "category": "raid-chronicle",
    "raidId": "vault-of-the-incarnates",
    "expansion": "dragonflight",
    "title": "Vault of the Incarnates: Prison of the Primalists",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/dragon-isles-awakening.mp3",
    "regionLabel": "Dragon Isles · Thaldraszus",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Race into the cracked Titan mountain vault in Thaldraszus to stop Raszageth the Storm-Eater and her Primalist cult from freeing the remaining Primal Incarnates of fire, earth, and frost.",
    "stops": [
      {
        "id": "thaldraszus-titan-prison-gates",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Ancient War of Dragonkind",
        "placeName": "Thaldraszus",
        "placeId": "thaldraszus",
        "route": "#retail/dragon-isles/thaldraszus",
        "audio": "/src/audio-tours/raid-vault-of-the-incarnates-thaldraszus-titan-prison-gates.mp3",
        "narration": "Vault of the Incarnates: Prison of the Primalists, an audio tour by WoWCosmos. Carved deep into the misty alpine peaks of eastern Thaldraszus lies an ancient Titan stronghold sealed for twenty thousand years. Long ago, when the Dragon Aspects accepted the Titans’ order-infused blessings, four elemental proto-dragons known as the Primal Incarnates waged a furious war against them, and were locked inside this vault in eternal stasis. Now Raszageth the Storm-Eater has escaped her own cage in the Forbidden Reach, rallying fanatical Primalists to crack open the vault and unleash her three imprisoned siblings upon the Dragon Isles."
      },
      {
        "id": "primal-bulwark-eranog-terros",
        "eraLabel": "Chapter 2 · The Breached Gates",
        "title": "Eranog & Terros of Living Earth",
        "placeName": "Vault of the Incarnates",
        "placeId": "vault-of-the-incarnates",
        "route": "#retail/vault-of-the-incarnates",
        "floor": 1,
        "bossFocus": [
          "Eranog",
          "Terros"
        ],
        "audio": "/src/audio-tours/raid-vault-of-the-incarnates-primal-bulwark-eranog-terros.mp3",
        "narration": "Crossing the shattered golden doors reveals Titan corridors already split open by boiling lava and jagged stone. Commanding the Primal Bulwark stands Eranog, a devoted flame-forged tarasek captain who rings the arena in expanding circles of burning fire elementals that heroes must punch through before the flames close in. Along the cracked Vault Approach looms Terros, a half-formed colossus of living earth whose colossal crystalline fists slam shattering pillars into the cavern floor, erasing entire wedges of the platform in a relentless race against collapse. Breaking both guardians opens the three elemental wings of the vault.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Eranog",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Terros",
            "floor": 4
          }
        ]
      },
      {
        "id": "elemental-wings-primal-council-sennarth",
        "eraLabel": "Chapter 3 · Fire, Frost & Web",
        "title": "The Primal Council & Sennarth’s Ascent",
        "placeName": "Vault of the Incarnates",
        "placeId": "vault-of-the-incarnates",
        "route": "#retail/vault-of-the-incarnates",
        "floor": 2,
        "bossFocus": [
          "The Primal Council",
          "Sennarth, the Cold Breath"
        ],
        "audio": "/src/audio-tours/raid-vault-of-the-incarnates-elemental-wings-primal-council-sennarth.mp3",
        "narration": "Deeper inside the mountain, Primalist champions harness raw chaos to dismantle every Titan ward. Inside the Elemental Conclave clash The Primal Council, Kadros of ice, Dathea of storm, Opalfang of earth, and Embar of fire, forcing heroes to clear searing meteor marks using frozen ice pillars while keeping earthbound totems shattered. Ascending a treacherous spiraling ice cavern awaits Sennarth, the Cold Breath, a gigantic frost-weaving arachnid who coats the steep ramps in slippery ice and suffocating spider webs, pulling careless climbers straight over the frozen precipice before reaching her summit lair.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "The Primal Council",
            "floor": 2
          },
          {
            "sentence": 2,
            "boss": "Sennarth, the Cold Breath",
            "floor": 4
          }
        ]
      },
      {
        "id": "galewind-crag-dathea-ascended",
        "eraLabel": "Chapter 4 · Galewind Crag",
        "title": "Dathea, Ascended Above the Clouds",
        "placeName": "Vault of the Incarnates",
        "placeId": "vault-of-the-incarnates",
        "route": "#retail/vault-of-the-incarnates",
        "floor": 3,
        "bossFocus": [
          "Dathea, Ascended"
        ],
        "audio": "/src/audio-tours/raid-vault-of-the-incarnates-galewind-crag-dathea-ascended.mp3",
        "narration": "High above the mountain’s cloudline stretches Galewind Crag, a chain of broken floating platforms suspended over a howling alpine abyss. Infused with Raszageth’s own tempestuous blessing floats Dathea, Ascended, transformed from a mortal Primalist shaman into a dazzling being of crackling wind and lightning. Throughout the aerial battle, volatile storm elementals must be detonated precisely at the platform’s edge to launch strike teams across open air onto outer islands, silencing wind infusers before their gathering cyclones hurl the entire raid into the sky. Grounding Dathea opens the inner sanctum of the Incarnates.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 3
          },
          {
            "sentence": 1,
            "boss": "Dathea, Ascended",
            "floor": 3
          }
        ]
      },
      {
        "id": "inner-vault-kurog-diurna",
        "eraLabel": "Chapter 5 · The Inner Sanctum",
        "title": "Kurog Grimtotem & Broodkeeper Diurna",
        "placeName": "Vault of the Incarnates",
        "placeId": "vault-of-the-incarnates",
        "route": "#retail/vault-of-the-incarnates",
        "floor": 7,
        "bossFocus": [
          "Kurog Grimtotem",
          "Broodkeeper Diurna"
        ],
        "audio": "/src/audio-tours/raid-vault-of-the-incarnates-inner-vault-kurog-diurna.mp3",
        "narration": "At the heart of the Primal Convergence stand the two chief lieutenants directing the vault’s breach. Commanding four glowing elemental altars stalks Kurog Grimtotem, a ruthless tauren storm-caller who shifts his devastating spells depending on which quadrant of the arena he occupies, summoning raging avatars of fire, frost, earth, and storm. Nearby inside the Clutchwarren guards Broodkeeper Diurna, fiercely protecting clutches of Primalist-infused proto-dragon eggs that raiders must shatter using her own blazing staff beams before a new elemental brood hatches. With both generals defeated, only the Storm-Eater herself stands before the Titan seal.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 7
          },
          {
            "sentence": 1,
            "boss": "Kurog Grimtotem",
            "floor": 7
          },
          {
            "sentence": 2,
            "boss": "Broodkeeper Diurna",
            "floor": 6
          }
        ]
      },
      {
        "id": "primal-convergence-raszageth",
        "eraLabel": "Chapter 6 · The Primal Convergence",
        "title": "Raszageth the Storm-Eater & the Broken Seal",
        "placeName": "Vault of the Incarnates",
        "placeId": "vault-of-the-incarnates",
        "route": "#retail/vault-of-the-incarnates",
        "floor": 7,
        "bossFocus": [
          "Raszageth the Storm-Eater"
        ],
        "audio": "/src/audio-tours/raid-vault-of-the-incarnates-primal-convergence-raszageth.mp3",
        "narration": "Perched atop the crumbling rim of the Primal Convergence roars a tempest given wings and spite. Raszageth the Storm-Eater blasts heroes across the precipice with hurricane wingbeats, splits the battlefield with positive and negative storm charges, and sweeps entire platforms in blinding lightning breath before Khadgar and Kalecgos ferry champions across the howling gale to shatter her storm-bound shields. Though heroes strike Raszageth down in a shower of crackling ozone, her dying surge achieves her final goal: the Titan locks shatter wide open, freeing Fyrakk, Vyranoth, and the calculating Iridikron into a startled Azeroth.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 7
          },
          {
            "sentence": 1,
            "boss": "Raszageth the Storm-Eater",
            "floor": 8
          }
        ]
      }
    ]
  },
  {
    "id": "raid-aberrus-the-shadowed-crucible",
    "category": "raid-chronicle",
    "raidId": "aberrus-the-shadowed-crucible",
    "expansion": "dragonflight",
    "title": "Aberrus: Neltharion’s Shadowed Crucible",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/raid-blackwing-lair.mp3",
    "regionLabel": "Dragon Isles · Zaralek Cavern",
    "durationLabel": "~5 min · 6 chapters",
    "summary": "Delve into Neltharion’s secret subterranean laboratory beneath Zaralek Cavern, confronting shadowflame experiments, Zaqali djaradin, the Echo of Neltharion, and Scalecommander Sarkareth.",
    "stops": [
      {
        "id": "zaralek-cavern-hidden-lab",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Secret Laboratory of the Earth-Warder",
        "placeName": "Zaralek Cavern",
        "placeId": "zaralek-cavern",
        "route": "#retail/dragon-isles/zaralek-cavern",
        "audio": "/src/audio-tours/raid-aberrus-the-shadowed-crucible-zaralek-cavern-hidden-lab.mp3",
        "narration": "Aberrus: Neltharion’s Shadowed Crucible, an audio tour by WoWCosmos. Deep beneath the Dragon Isles in the glowing volcanic tunnels of Zaralek Cavern stands Aberrus, the forbidden laboratory where Neltharion first created the dracthyr, and where he first surrendered to the whispering Old Gods. After Fyrakk cracked the cavern open, rogue Scalecommander Sarkareth led the Sundered Flame into the crucible to claim his creator’s legacy. Joined by Wrathion, Sabellian, and Ebyssian, Azeroth’s heroes marched through the obsidian doors to confront the black flight’s darkest secrets."
      },
      {
        "id": "molten-crucible-kazzara-amalgamation",
        "eraLabel": "Chapter 2 · The Crucible Threshold",
        "title": "Kazzara the Hellforged & the Amalgamation Chamber",
        "placeName": "Aberrus, the Shadowed Crucible",
        "placeId": "aberrus-the-shadowed-crucible",
        "route": "#retail/aberrus-the-shadowed-crucible",
        "floor": 1,
        "bossFocus": [
          "Kazzara, the Hellforged",
          "The Amalgamation Chamber"
        ],
        "audio": "/src/audio-tours/raid-aberrus-the-shadowed-crucible-molten-crucible-kazzara-amalgamation.mp3",
        "narration": "Guarding the entrance to the Molten Crucible screeches Kazzara, the Hellforged, a tragic dragon bolted into jagged elementium plates by Neltharion’s cruel experiments, sweeping the stone bridge with blinding rays of molten agony. Beyond the main hall inside the Onyx Laboratory lurks The Amalgamation Chamber, where twin essences of Shadow and Eternal Blaze must be kept apart until they violently fuse into a roaring Shadowflame Amalgamation. Surviving this volatile birth reveals the terrifying elemental fire Neltharion forged in the dark.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Kazzara, the Hellforged",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "The Amalgamation Chamber",
            "floor": 2
          }
        ]
      },
      {
        "id": "crucible-wings-experiments-zaqali",
        "eraLabel": "Chapter 3 · Experiments & Siege",
        "title": "The Forgotten Experiments & Assault of the Zaqali",
        "placeName": "Aberrus, the Shadowed Crucible",
        "placeId": "aberrus-the-shadowed-crucible",
        "route": "#retail/aberrus-the-shadowed-crucible",
        "floor": 1,
        "bossFocus": [
          "The Forgotten Experiments",
          "Assault of the Zaqali"
        ],
        "audio": "/src/audio-tours/raid-aberrus-the-shadowed-crucible-crucible-wings-experiments-zaqali.mp3",
        "narration": "Inside the stasis galleries wait Neltharion’s discarded prototypes for the dracthyr. Breaking free in frantic succession come The Forgotten Experiments: Neldris charging with rending claws, Thadrion scattering unstable arcane essences, and Rionthus sweeping the hall with temporal breaths. Meanwhile, atop the Defiant Ramparts erupts the Assault of the Zaqali, as Warlord Kagni leads fierce dragon-hunting djaradin scaling both north and south battlements with massive magma boulders until heroes break their siege and reclaim the fortress bridge.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "The Forgotten Experiments",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Assault of the Zaqali",
            "floor": 3
          }
        ]
      },
      {
        "id": "crucible-heart-rashok-zskarn-magmorax",
        "eraLabel": "Chapter 4 · Guardians of the Vault",
        "title": "Rashok, Steward Zskarn & Magmorax",
        "placeName": "Aberrus, the Shadowed Crucible",
        "placeId": "aberrus-the-shadowed-crucible",
        "route": "#retail/aberrus-the-shadowed-crucible",
        "floor": 1,
        "bossFocus": [
          "Rashok, the Elder",
          "The Vigilant Steward, Zskarn",
          "Magmorax"
        ],
        "audio": "/src/audio-tours/raid-aberrus-the-shadowed-crucible-crucible-heart-rashok-zskarn-magmorax.mp3",
        "narration": "Three lethal wardens guard the road to Neltharion’s inner sanctum. Chained to a lava siphon roars Rashok, the Elder, an ancient Zaqali titan whose molten polearm slams shockwaves through the chamber until his energy overloads in searing blasts. In the workshop beyond stands The Vigilant Steward, Zskarn, activating blazing dragonhead flamethrowers and shrapnel traps across a gridded arena. Finally, barring the lava threshold snarls Magmorax, a gigantic two-headed lava hydra whose soaking magma puddles leave scarcely a safe patch of obsidian before the sanctum doors open.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Rashok, the Elder",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "The Vigilant Steward, Zskarn",
            "floor": 1
          },
          {
            "sentence": 3,
            "boss": "Magmorax",
            "floor": 1
          }
        ]
      },
      {
        "id": "neltharions-sanctum-echo",
        "eraLabel": "Chapter 5 · Neltharion’s Sanctum",
        "title": "Echo of Neltharion & the Twisted Earth",
        "placeName": "Aberrus, the Shadowed Crucible",
        "placeId": "aberrus-the-shadowed-crucible",
        "route": "#retail/aberrus-the-shadowed-crucible",
        "floor": 4,
        "bossFocus": [
          "Echo of Neltharion"
        ],
        "audio": "/src/audio-tours/raid-aberrus-the-shadowed-crucible-neltharions-sanctum-echo.mp3",
        "narration": "Within the colossal vaulted heart of Neltharion’s Sanctum lingers a terrifying phantom born from the Earth-Warder’s darkest memories. The Echo of Neltharion raises towering walls of cracked volcanic earth across the chamber, forcing heroes to smash through stone barriers using his own crushing blasts before Voices from Beyond whisper corruption into their minds. As shattering reality portals swallow the floor in violet void storms, overcoming the Echo lays Deathwing’s haunting shadow to rest and leaves only Sarkareth standing at the edge of the abyss.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "Echo of Neltharion",
            "floor": 4
          }
        ]
      },
      {
        "id": "void-edge-sarkareth",
        "eraLabel": "Chapter 6 · Edge of the Oblivion",
        "title": "Scalecommander Sarkareth & the Void’s Emptiness",
        "placeName": "Aberrus, the Shadowed Crucible",
        "placeId": "aberrus-the-shadowed-crucible",
        "route": "#retail/aberrus-the-shadowed-crucible",
        "floor": 5,
        "bossFocus": [
          "Scalecommander Sarkareth"
        ],
        "audio": "/src/audio-tours/raid-aberrus-the-shadowed-crucible-void-edge-sarkareth.mp3",
        "narration": "Atop a shattered ledge overlooking swirling cosmic void stands Scalecommander Sarkareth, desperate to seize the forbidden power he believes will secure the dracthyr’s future. Drinking deeply from the Void’s glittering emptiness, Sarkareth unleashes scorching disintegrate beams, plunging heroes into an ethereal shadow realm where they race to gather glittering cosmic fragments before black holes tear the platform apart. Dying in quiet clarity as the corruption fades, Sarkareth sees at last that his people’s destiny belongs not to Neltharion’s shadow, but to the free skies of the Dragon Isles.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Scalecommander Sarkareth",
            "floor": 5
          }
        ]
      }
    ]
  },
  {
    "id": "raid-nerub-ar-palace",
    "category": "raid-chronicle",
    "raidId": "nerub-ar-palace",
    "expansion": "the-war-within",
    "title": "Nerub-ar Palace: Court of the Ascended Queen",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/raid-nerub-ar-palace.mp3",
    "regionLabel": "Khaz Algar · Azj-Kahet",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Infiltrate Queen Ansurek’s obsidian palace in Azj-Kahet alongside the Severed Threads, confronting Ulgrax, Sikran, Rasha’nan, Broodtwister Ovi’nax, Nexus-Princess Ky’veza, the Silken Court, and the Ascended Queen.",
    "stops": [
      {
        "id": "azj-kahet-usurped-throne",
        "eraLabel": "Chapter 1 · The City of Threads",
        "title": "Queen Neferess’s Murder & Xal’atath’s Pact",
        "placeName": "Azj-Kahet",
        "placeId": "azj-kahet",
        "route": "#retail/khaz-algar/azj-kahet",
        "audio": "/src/audio-tours/raid-nerub-ar-palace-azj-kahet-usurped-throne.mp3",
        "narration": "Nerub-ar Palace: Court of the Ascended Queen, an audio tour by WoWCosmos. Deep beneath the subterranean caverns of Khaz Algar gleams the silken metropolis of Azj-Kahet, last surviving empire of the ancient nerubian race. When their visionary monarch Queen Neferess refused Xal’atath’s treacherous offer of dark evolution, her own ambitious daughter Ansurek struck a secret bargain with the Harbinger of the Void. Slaying her mother and feeding her followers the glowing Black Blood of the Old Gods, Queen Ansurek raised a fanatical Ascended host and struck straight at Dalaran. Now, guided by the underground rebels of the Severed Threads, champions climb the obsidian ramps of Nerub-ar Palace."
      },
      {
        "id": "grand-rampart-ulgrax-bloodbound-horror",
        "eraLabel": "Chapter 2 · Rampart & Pulsing Pit",
        "title": "Ulgrax the Devourer & the Bloodbound Horror",
        "placeName": "Nerub-ar Palace",
        "placeId": "nerub-ar-palace",
        "route": "#retail/nerub-ar-palace",
        "floor": 1,
        "bossFocus": [
          "Ulgrax the Devourer",
          "The Bloodbound Horror"
        ],
        "audio": "/src/audio-tours/raid-nerub-ar-palace-grand-rampart-ulgrax-bloodbound-horror.mp3",
        "narration": "Across the sweeping Grand Rampart barrels Ulgrax the Devourer, once a proud nerubian loyalist driven to insatiable madness by experimental infusions of Black Blood. Chained at the gates as a living siege beast, Ulgrax curls into a roaring juggernaut and feeds on lesser broodlings until heroes sever his webs and put him out of his misery. Deep below in the Pulsing Pit bubbles a nightmare born from discarded failed ascensions: the Bloodbound Horror. Lurking in lakes of coalesced Black Blood, the towering ooze drags half the raid into a ghostly void realm of unseeing eyes whenever its crushing slams shake the chamber.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Ulgrax the Devourer",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "The Bloodbound Horror",
            "floor": 2
          }
        ]
      },
      {
        "id": "terrace-of-majesty-sikran-rashanan",
        "eraLabel": "Chapter 3 · Terrace & Spire",
        "title": "Sikran, Captain of the Sureki & Rasha’nan",
        "placeName": "Nerub-ar Palace",
        "placeId": "nerub-ar-palace",
        "route": "#retail/nerub-ar-palace",
        "floor": 3,
        "bossFocus": [
          "Sikran, Captain of the Sureki",
          "Rasha’nan"
        ],
        "audio": "/src/audio-tours/raid-nerub-ar-palace-terrace-of-majesty-sikran-rashanan.mp3",
        "narration": "High upon the gilded Terrace of Majesty duels Sikran, Captain of the Sureki, a peerless nerubian blademaster who eagerly accepted Ascension to serve Queen Ansurek’s new order. Darting across the marble floor in dazzling cosmic dashes that leave glowing phantom decoys behind, Sikran demands surgical footing before he yields the terrace. Swooping down from the jagged palace ledges attacks Rasha’nan, a colossal winged horror already scarred from her assault on the Dawnbreaker airship above Hallowfall. Trailing waves of sizzling acid and pounding hurricane wings from platform to platform, the mutated flyer tests mortal grit high above the chasm.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Sikran, Captain of the Sureki",
            "floor": 3
          },
          {
            "sentence": 2,
            "boss": "Rasha'nan",
            "floor": 1
          }
        ]
      },
      {
        "id": "narthex-ovinax-nexus-princess-kyveza",
        "eraLabel": "Chapter 4 · The Narthex",
        "title": "Broodtwister Ovi’nax & Nexus-Princess Ky’veza",
        "placeName": "Nerub-ar Palace",
        "placeId": "nerub-ar-palace",
        "route": "#retail/nerub-ar-palace",
        "floor": 4,
        "bossFocus": [
          "Broodtwister Ovi’nax",
          "Nexus-Princess Ky’veza"
        ],
        "audio": "/src/audio-tours/raid-nerub-ar-palace-narthex-ovinax-nexus-princess-kyveza.mp3",
        "narration": "Inside the grotesque laboratories of the Narthex crawls Broodtwister Ovi’nax, a bloated experimenter steeped in Black Blood who cracks rows of void-infused brood eggs around vats of mutagenic ichor, forcing heroes to break tainted clutches deliberately before the whole chamber floods in venom. Stepping silently out of a shimmering starlit rift arrives an enigmatic visitor from beyond Azeroth: Nexus-Princess Ky’veza. An ethereal assassin dispatched from the shadows of the cosmos to collect secrets on Queen Ansurek’s court, Ky’veza slices through reality with void daggers, swirling gravity rifts, and razor-sharp geometric lines of death before vanishing with an amused bow.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Broodtwister Ovi'nax",
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "Nexus-Princess Ky'veza",
            "floor": 4
          }
        ]
      },
      {
        "id": "silken-court-anubarash-takazj",
        "eraLabel": "Chapter 5 · Inner Court",
        "title": "The Silken Court: Anub’arash & Skeinspinner Takazj",
        "placeName": "Nerub-ar Palace",
        "placeId": "nerub-ar-palace",
        "route": "#retail/nerub-ar-palace",
        "floor": 4,
        "bossFocus": [
          "The Silken Court"
        ],
        "audio": "/src/audio-tours/raid-nerub-ar-palace-silken-court-anubarash-takazj.mp3",
        "narration": "Guarding the royal steps stand two proud rivals who despise each other almost as fiercely as they despise surface-dwellers: Anub’arash, colossal scarab lord of the Sureki military, and Skeinspinner Takazj, master weaver of void-spun arcane arts. Forming the Silken Court, their constant bickering masks lethal synchronization. Binding raiders in gleaming silk strands that must be pulled taut to trip Anub’arash’s devastating charges while dodging Takazj’s void explosions and webbing storms, the pair embodies the fractured ambition of Ansurek’s empire right up to their final breath.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "The Silken Court",
            "floor": 4
          }
        ]
      },
      {
        "id": "crown-of-shadows-queen-ansurek",
        "eraLabel": "Chapter 6 · The Crown of Shadows",
        "title": "Queen Ansurek & the Price of Ascension",
        "placeName": "Nerub-ar Palace",
        "placeId": "nerub-ar-palace",
        "route": "#retail/nerub-ar-palace",
        "floor": 5,
        "bossFocus": [
          "Queen Ansurek"
        ],
        "audio": "/src/audio-tours/raid-nerub-ar-palace-crown-of-shadows-queen-ansurek.mp3",
        "narration": "At the dizzying summit of the Crown of Shadows awaits Queen Ansurek, desperate, paranoid, and abandoned by Xal’atath just as her throne trembles. Unraveling silky webs and hurling venomous liquefied novas across the suspended dais, Ansurek retreats across void-torn bridges while swallowing ever darker draughts of Black Blood. Mutating into a monstrous towering horror of shadow and chitin on the pinnacle’s edge, she begs for the Harbinger who never answers. When Queen Ansurek finally falls, the Severed Threads claim Azj-Kahet’s future, while far away Xal’atath smiles, already preparing her next grand strike against Quel’Thalas.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Queen Ansurek",
            "floor": 5
          }
        ]
      }
    ]
  },
  {
    "id": "raid-manaforge-omega",
    "category": "raid-chronicle",
    "raidId": "manaforge-omega",
    "expansion": "the-war-within",
    "title": "Manaforge Omega: Awakening of the All-Devouring",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-the-voidspire.mp3",
    "regionLabel": "Great Dark Beyond · K’aresh",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Infiltrate the colossal cosmic engine built atop shattered K’aresh, racing past ethereal sentinels, Nexus-King Salhadaar, and rogue void hunters to confront Dimensius, the All-Devouring Void Lord.",
    "stops": [
      {
        "id": "karesh-shattered-wastes",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Engine Built to Resurrect a Void Lord",
        "placeName": "K’aresh",
        "placeId": "karesh",
        "route": "#retail/karesh",
        "audio": "/src/audio-tours/raid-manaforge-omega-karesh-shattered-wastes.mp3",
        "narration": "Manaforge Omega: Awakening of the All-Devouring, an audio tour by WoWCosmos. Amid the drifting golden ruins of K’aresh, the shattered ethereal homeworld torn apart eons ago by the Void Lord Dimensius, towers a monument of terrifying ambition. Built to harvest raw cosmic arcana from the broken planet’s surviving ley lines, Manaforge Omega has been hijacked by the fanatical Shadowguard ethereals to channel impossible energy into a single unthinkable goal: reassembling Dimensius himself into physical reality. Armed with ancient reshii wraps, Azeroth’s champions breach the glittering conduits before the All-Devouring wakes to swallow the cosmos."
      },
      {
        "id": "forge-core-plexus-loomithar",
        "eraLabel": "Chapter 2 · The Outer Conduits",
        "title": "Plexus Sentinel & Loom’ithar of the Silk",
        "placeName": "Manaforge Omega",
        "placeId": "manaforge-omega",
        "route": "#retail/manaforge-omega",
        "floor": 1,
        "bossFocus": [
          "Plexus Sentinel",
          "Loom'ithar"
        ],
        "audio": "/src/audio-tours/raid-manaforge-omega-forge-core-plexus-loomithar.mp3",
        "narration": "Inside the humming Forge Core, blinding violet arcane grids guard every conduit feeding the facility’s central heart. Towering at the intake gate stands Plexus Sentinel, a massive ethereal-forged security titan sweeping corridors with slicing laser arrays and displacing energy walls that heroes phase through using their reshii wraps. Within the bio-engineered Cultivation Chambers glides Loom’ithar, an astral silk-weaving moth bred to spin radiant arcane filament for the forge’s repairs, tangling intruders in glowing hyper-threads before unleashing desperate bursts of unbound energy. Silencing both guardians opens the inner laboratories.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Plexus Sentinel",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Loom'ithar",
            "floor": 3
          }
        ]
      },
      {
        "id": "operations-naazindhri-araz",
        "eraLabel": "Chapter 3 · Central Operations",
        "title": "Soulbinder Naazindhri & Forgeweaver Araz",
        "placeName": "Manaforge Omega",
        "placeId": "manaforge-omega",
        "route": "#retail/manaforge-omega",
        "floor": 2,
        "bossFocus": [
          "Soulbinder Naazindhri",
          "Forgeweaver Araz"
        ],
        "audio": "/src/audio-tours/raid-manaforge-omega-operations-naazindhri-araz.mp3",
        "narration": "Deeper inside the facility, Shadowguard masters twist ethereal souls and pure starlight to feed their dark god’s cradle. Within the Unbound Vault presides Soulbinder Naazindhri, harvesting captive ethereal essences in glowing soul-vessels and animating relentless shadowguard assassins to purge trespassers. In Central Operations commands Forgeweaver Araz, chief architect of Manaforge Omega’s arcane collectors, manipulating swirling pylons and fractured dark-energy echoes while attempting to lock down the main reactor floor. Overthrowing Araz disrupts the primary energy relays, forcing the assault out across the blasted surface of K’aresh.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": "Soulbinder Naazindhri",
            "floor": 2
          },
          {
            "sentence": 2,
            "boss": "Forgeweaver Araz",
            "floor": 5
          }
        ]
      },
      {
        "id": "wastes-karesh-soul-hunters-fractillus",
        "eraLabel": "Chapter 4 · Wastes of K’aresh",
        "title": "The Soul Hunters & Fractillus",
        "placeName": "Manaforge Omega",
        "placeId": "manaforge-omega",
        "route": "#retail/manaforge-omega",
        "floor": 6,
        "bossFocus": [
          "The Soul Hunters",
          "Fractillus"
        ],
        "audio": "/src/audio-tours/raid-manaforge-omega-wastes-karesh-soul-hunters-fractillus.mp3",
        "narration": "Emerging into the Wastes of K’aresh exposes heroes to the raw void-swept deserts where the planet’s crust fractured into floating dust. Stalking the dunes are The Soul Hunters, Adarus Duskblaze, Velaryn Bloodwrath, and Ilyssa Darksorrow, a trio of ruthless void-infused demon hunters chasing forbidden power far beyond Illidari restraint, dashing across the sands with blinding shadow-glaives. Blocking the shattered canyon road looms Fractillus, an immense crystalline void elemental born from K’aresh’s broken glass deserts, raising jagged prism walls that raiders must shatter cleanly before crystal shockwaves consume the ridge.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 6
          },
          {
            "sentence": 1,
            "boss": "The Soul Hunters",
            "floor": 6
          },
          {
            "sentence": 2,
            "boss": "Fractillus",
            "floor": 6
          }
        ]
      },
      {
        "id": "shadow-docks-nexus-king-salhadaar",
        "eraLabel": "Chapter 5 · The Shadow Docks",
        "title": "Nexus-King Salhadaar & the Royal Voidwing",
        "placeName": "Manaforge Omega",
        "placeId": "manaforge-omega",
        "route": "#retail/manaforge-omega",
        "floor": 7,
        "bossFocus": [
          "Nexus-King Salhadaar"
        ],
        "audio": "/src/audio-tours/raid-manaforge-omega-shadow-docks-nexus-king-salhadaar.mp3",
        "narration": "On the floating Shadow Docks overlooking the gaping ultraviolet chasm stands the Shadowguard’s imperious sovereign, ready to crown himself herald of oblivion. Nexus-King Salhadaar, long thought destroyed in Outland’s Netherstorm, commands void-forged oathblades and rides his ferocious Royal Voidwing dragon through swirling cosmic star-showers, demanding absolute fealty from every mortal who dares meet his gaze. Breaking his royal oaths and toppling the resurrected king across the starlit dock leaves nothing standing between Azeroth’s heroes and the titanic horizon of the Seat of the Devourer.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 7
          },
          {
            "sentence": 1,
            "boss": "Nexus-King Salhadaar",
            "floor": 7
          }
        ]
      },
      {
        "id": "seat-devourer-dimensius",
        "eraLabel": "Chapter 6 · Seat of the Devourer",
        "title": "Dimensius, the All-Devouring Void Lord",
        "placeName": "Manaforge Omega",
        "placeId": "manaforge-omega",
        "route": "#retail/manaforge-omega",
        "floor": 8,
        "bossFocus": [
          "Dimensius, the All-Devouring"
        ],
        "audio": "/src/audio-tours/raid-manaforge-omega-seat-devourer-dimensius.mp3",
        "narration": "Hanging colossal above the fractured fragments of K’aresh looms a terror larger than worlds: the Void Lord who devoured an entire civilization. Dimensius, the All-Devouring crushes floating stone beneath gravitational anomalies and black-hole singularities before heroes take flight across the broken sky to tear through his conquering remnants and plunge straight toward the Devourer’s Heart. With the Dark Heart hanging in the balance and Xal’atath watching from the shadows, mortal champions shatter Dimensius’s nascent form before he can achieve full awakening, saving Azeroth for a breath, even as the Void’s true war gathers on the horizon.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 8
          },
          {
            "sentence": 1,
            "boss": "Dimensius, the All-Devouring",
            "floor": 8
          }
        ]
      }
    ]
  },
  {
    "id": "raid-liberation-of-undermine",
    "category": "raid-chronicle",
    "raidId": "liberation-of-undermine",
    "expansion": "the-war-within",
    "title": "Liberation of Undermine: Fall of the Chrome King",
    "voiceKey": "adam",
    "theme": "/src/audio-tours/themes/khaz-algar-worldsoul.mp3",
    "regionLabel": "Khaz Algar · Undermine",
    "durationLabel": "~5 min · 6 chapters",
    "summary": "Lead a raucous goblin uprising through the neon streets of Undermine and straight into the gilded Gallagio casino to overthrow Chrome King Gallywix and secure the Dark Heart.",
    "stops": [
      {
        "id": "undermine-goblin-uprising",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "Rebellion in the Neon Metropolis",
        "placeName": "Undermine",
        "placeId": "undermine",
        "route": "#retail/khaz-algar/undermine",
        "audio": "/src/audio-tours/raid-liberation-of-undermine-undermine-goblin-uprising.mp3",
        "narration": "Liberation of Undermine: Fall of the Chrome King, an audio tour by WoWCosmos. Deep beneath the crust of Azeroth sparkles Undermine, the chaotic subterranean capital of the goblin trade cartels. Striking a secret bargain with Xal’atath to repair the fractured Dark Heart, former Trade Prince Jastor Gallywix seized total control of the city behind his Darkfuse enforcers and fortified himself inside the towering Gallagio casino. Uniting Gazlowe, Monte Gazlowe’s Bilgewater rebels, and the cartel underdogs, heroes sparked an explosive street rebellion to topple the Chrome King."
      },
      {
        "id": "streets-vexie-cauldron",
        "eraLabel": "Chapter 2 · The Raucous Streets",
        "title": "Vexie’s Geargrinders & the Cauldron of Carnage",
        "placeName": "Liberation of Undermine",
        "placeId": "liberation-of-undermine",
        "route": "#retail/liberation-of-undermine",
        "floor": 1,
        "bossFocus": [
          "Vexie and the Geargrinders",
          "Cauldron of Carnage"
        ],
        "audio": "/src/audio-tours/raid-liberation-of-undermine-streets-vexie-cauldron.mp3",
        "narration": "The march on the Gallagio begins right in the roaring asphalt lanes of Undermine. Blocking the main avenue revs Vexie and the Geargrinders, a manic biker queen piloting a heavily armored turbo-tank whose protective plating only cracks when heroes hijack burning goblin choppers and ram them straight into her chassis. Nearby inside the demolition arena erupts the Cauldron of Carnage, where twin mechanical titans, Flarendo the Furious and Torq the Tempest, trade blazing rockets and crackling voltaic shocks across a roaring stadium crowd before collapsing in sparks.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Vexie and the Geargrinders",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Cauldron of Carnage",
            "floor": 1
          }
        ]
      },
      {
        "id": "plaza-rik-reverb-stix",
        "eraLabel": "Chapter 3 · Sound & Scrap",
        "title": "Rik Reverb & Stix Bunkjunker",
        "placeName": "Liberation of Undermine",
        "placeId": "liberation-of-undermine",
        "route": "#retail/liberation-of-undermine",
        "floor": 1,
        "bossFocus": [
          "Rik Reverb",
          "Stix Bunkjunker"
        ],
        "audio": "/src/audio-tours/raid-liberation-of-undermine-plaza-rik-reverb-stix.mp3",
        "narration": "Every block closer to Gallywix’s palace grows louder and more chaotic. Spinning deafening propaganda beats atop a hovering party platform blasts Rik Reverb, dropping echoing amplifier speakers across the street that heroes must drain steadily before his booming soundwaves rattle the neighborhood apart. Down in the steaming trash heaps rules Stix Bunkjunker, a giant mech-mounted garbage tycoon who hurls flaming trash piles across the junkyard, forcing designated raiders to roll giant snowballing spheres of scrap straight into his explosive bombshells to clear the way.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Rik Reverb",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Stix Bunkjunker",
            "floor": 1
          }
        ]
      },
      {
        "id": "gallagio-lockenstock-bandit",
        "eraLabel": "Chapter 4 · Inside the Gallagio",
        "title": "Sprocketmonger Lockenstock & The One-Armed Bandit",
        "placeName": "Liberation of Undermine",
        "placeId": "liberation-of-undermine",
        "route": "#retail/liberation-of-undermine",
        "floor": 1,
        "bossFocus": [
          "Sprocketmonger Lockenstock",
          "The One-Armed Bandit"
        ],
        "audio": "/src/audio-tours/raid-liberation-of-undermine-gallagio-lockenstock-bandit.mp3",
        "narration": "Breaching the velvet doors of Gallywix’s lavish casino reveals deadly gadgets disguised as glittering entertainment. Inside the research wing cackles Sprocketmonger Lockenstock, sending sweeping conveyor belts of drills, laser turrets, and giant foot-blasters across an electrified workshop floor. Up on the glittering gaming floor of the Lucky Heart towers The One-Armed Bandit, a gargantuan living slot machine whose spinning reels trigger fiery coins, electric shocks, and golden jackpots depending on which glowing tokens heroes feed into its slot before pulling the final lever.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Sprocketmonger Lockenstock",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "The One-Armed Bandit",
            "floor": 4
          }
        ]
      },
      {
        "id": "tower-spades-mugzee",
        "eraLabel": "Chapter 5 · Tower of Spades",
        "title": "Mug’Zee, Heads of Security",
        "placeName": "Liberation of Undermine",
        "placeId": "liberation-of-undermine",
        "route": "#retail/liberation-of-undermine",
        "floor": 5,
        "bossFocus": [
          "Mug'Zee, Heads of Security"
        ],
        "audio": "/src/audio-tours/raid-liberation-of-undermine-tower-spades-mugzee.mp3",
        "narration": "Guarding the penthouse doors atop the Tower of Spades looms Gallywix’s most feared bouncer: a hulking two-headed ogre clad in pinstripe chrome. Mug’Zee, Heads of Security switches personalities depending on which side of the room he occupies, with Mug locking raiders inside rocky earth prisons and hurling frost boots while Zee rains crawling mines, rocket salvos, and blazing goblin goons across the carpet. Outsmarting both feuding heads clears the golden elevator straight into Gallywix’s private vault.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 5
          },
          {
            "sentence": 1,
            "boss": "Mug'Zee, Heads of Security",
            "floor": 5
          }
        ]
      },
      {
        "id": "penthouse-chrome-king-gallywix",
        "eraLabel": "Chapter 6 · The Chrome King’s Vault",
        "title": "Chrome King Gallywix & the Black Blood Engine",
        "placeName": "Liberation of Undermine",
        "placeId": "liberation-of-undermine",
        "route": "#retail/liberation-of-undermine",
        "floor": 6,
        "bossFocus": [
          "Chrome King Gallywix"
        ],
        "audio": "/src/audio-tours/raid-liberation-of-undermine-penthouse-chrome-king-gallywix.mp3",
        "narration": "In a shimmering penthouse powered by bubbling Black Blood tanks struts Chrome King Gallywix inside his towering, gold-plated super-mech. Blasting gatling cannons, rolling explosive canisters across the floor, and sweeping the circular arena in sizzling laser cones fueled by Old God energy, Gallywix boasts that money conquers even cosmic fate. Yet when heroes overload his Giga Coils and smash his prized walker into smoking wreckage, the crushing suit pins the greedy tyrant flat, freeing Undermine’s cartels while the Ethereals slip away with the repaired Dark Heart toward K’aresh.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Chrome King Gallywix",
            "floor": 6
          }
        ]
      }
    ]
  },
  {
    "id": "raid-the-voidspire",
    "category": "raid-chronicle",
    "raidId": "the-voidspire",
    "expansion": "midnight",
    "title": "The Voidspire: Citadel of the Voidstorm",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-the-voidspire.mp3",
    "regionLabel": "Voidstorm · The Voidspire",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Ascend Xal’atath’s towering fortress inside the Voidstorm, confronting Imperator Averzian, Vorasius, Fallen-King Salhadaar, twisted clutchmates Vaelgor and Ezzorak, the Lightblinded Vanguard, and the Crown of the Cosmos.",
    "stops": [
      {
        "id": "voidstorm-citadel-of-shadow",
        "eraLabel": "Chapter 1 · Beyond the Rift",
        "title": "The Voidstorm & Xal’atath’s Spire",
        "placeName": "Voidstorm",
        "placeId": "predacea",
        "route": "#retail/predacea",
        "audio": "/src/audio-tours/raid-the-voidspire-voidstorm-citadel-of-shadow.mp3",
        "narration": "The Voidspire: Citadel of the Voidstorm, an audio tour by WoWCosmos. When Xal’atath’s midnight host descended upon Quel’Thalas, her boundless shadow armies did not emerge from thin air; they poured out of the Voidstorm, a tempestuous cosmic realm of shattered violet lightning and devouring hunger. At its furious center rises the Voidspire, a towering obsidian-and-starlight needle designed to focus raw cosmic darkness directly onto Azeroth’s Sunwell. Refusing to wait passively behind Silvermoon’s walls, Alleria Windrunner, Turalyon, and their son Arator led a bold strike force straight across the rift to climb the Voidspire and break Xal’atath’s war machine at its crown."
      },
      {
        "id": "imperator-averzian-breach-commander",
        "eraLabel": "Chapter 2 · The Outer Gate",
        "title": "Imperator Averzian, Herald of Annihilation",
        "placeName": "The Voidspire",
        "placeId": "the-voidspire",
        "route": "#retail/the-voidspire",
        "floor": 1,
        "bossFocus": [
          "Imperator Averzian"
        ],
        "audio": "/src/audio-tours/raid-the-voidspire-imperator-averzian-breach-commander.mp3",
        "narration": "Holding the stormy approach to the Voidspire stands Imperator Averzian, supreme field commander of the Void’s relentless vanguard. Unlike mortal warlords who fight for territory or gold, Averzian seeks pure annihilation: tearing wide the fragile veil between planes so an infinite flood of shadow can drown Azeroth forever. Marshaling phalanxes of void-forged zealots across jagged obsidian parapets while rending spatial fissures beneath heroes’ boots, Averzian forces Azeroth’s vanguard to prove that mortal resolve can hold back the abyss itself.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Imperator Averzian",
            "floor": 1
          }
        ]
      },
      {
        "id": "vorasius-predator-of-the-voidstorm",
        "eraLabel": "Chapter 3 · The Shattered Base",
        "title": "Vorasius, the Endless Hunger",
        "placeName": "The Voidspire",
        "placeId": "the-voidspire",
        "route": "#retail/the-voidspire",
        "floor": 1,
        "bossFocus": [
          "Vorasius"
        ],
        "audio": "/src/audio-tours/raid-the-voidspire-vorasius-predator-of-the-voidstorm.mp3",
        "narration": "At the trembling base of the spire erupts a primal terror that obeys neither Light nor Shadow: Vorasius. Born in the hungriest wastes of the Voidstorm and swelled to mountainous size by devouring every creature in its path, the colossal predator was lured straight into the battle by Voidlight Everdawn to scatter the invaders. Instead, Vorasius feasts indiscriminately on both Azeroth’s champions and Xal’atath’s own legions, tearing chunks out of the spire’s base with crushing jaws and void-charged shockwaves until heroes finally topple the titan beast.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Vorasius",
            "floor": 1
          }
        ]
      },
      {
        "id": "fallen-king-salhadaar-captive-monarch",
        "eraLabel": "Chapter 4 · The Shadowguard Cells",
        "title": "Fallen-King Salhadaar’s Bitter Captivity",
        "placeName": "The Voidspire",
        "placeId": "the-voidspire",
        "route": "#retail/the-voidspire",
        "floor": 1,
        "bossFocus": [
          "Fallen-King Salhadaar"
        ],
        "audio": "/src/audio-tours/raid-the-voidspire-fallen-king-salhadaar-captive-monarch.mp3",
        "narration": "Deep inside the Shadowguard’s vaulted dungeons lingers a ghostly tragedy of broken ambition: Fallen-King Salhadaar. Once proud ethereal sovereign of K’aresh’s Shadowguard, Salhadaar dared turn against Xal’atath when he realized her bargain meant eternal servitude for his people. For his defiance, his own former guards bound him in chains and drenched his fractured energy form in raw tormenting Void. Delirious and crackling with unstable starlight, Salhadaar lashes out at intruders in desperate fury, torn between welcoming merciful death and seizing one last wild hope of breaking Xal’atath’s collar.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Fallen-King Salhadaar",
            "floor": 1
          }
        ]
      },
      {
        "id": "vaelgor-ezzorak-lightblinded-vanguard",
        "eraLabel": "Chapter 5 · The Twisted Ascent",
        "title": "Vaelgor & Ezzorak & the Lightblinded Vanguard",
        "placeName": "The Voidspire",
        "placeId": "the-voidspire",
        "route": "#retail/the-voidspire",
        "floor": 1,
        "bossFocus": [
          "Vaelgor & Ezzorak",
          "Lightblinded Vanguard"
        ],
        "audio": "/src/audio-tours/raid-the-voidspire-vaelgor-ezzorak-lightblinded-vanguard.mp3",
        "narration": "Climbing the spiral terraces unveils two chilling mirrors of corruption. First swoop Vaelgor and Ezzorak, once noble clutchmates of the red dragonflight sworn to shelter all living things; twisted by Xal’atath’s dark will into shadowy terrors, the only fragment of mercy left inside them is their unbreakable devotion to one another. Higher still waits an even starker warning: the Lightblinded Vanguard. Senn, Bellamy, and Lightblood were once radiant paragons of the Light, yet blinding zealotry hardened their faith into ruthless fanaticism, proving that unchecked Light can burn just as cruelly as Void.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Vaelgor & Ezzorak",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Lightblinded Vanguard",
            "floor": 1
          }
        ]
      },
      {
        "id": "crown-of-the-cosmos-xalatath-reckoning",
        "eraLabel": "Chapter 6 · Crown of the Cosmos",
        "title": "Crown of the Cosmos & Xal’atath’s Gambit",
        "placeName": "The Voidspire",
        "placeId": "the-voidspire",
        "route": "#retail/the-voidspire",
        "floor": 2,
        "bossFocus": [
          "Crown of the Cosmos"
        ],
        "audio": "/src/audio-tours/raid-the-voidspire-crown-of-the-cosmos-xalatath-reckoning.mp3",
        "narration": "At the breathtaking pinnacle called the Crown of the Cosmos, swirling purple galaxies bend around Xal’atath as she marshals the full might of the Voidstorm. Standing shoulder to shoulder with Alleria Windrunner, Turalyon, and their son Arator, Azeroth’s champions weather cosmic storms and fractured constellations to disrupt the Voidspire’s focusing matrix before it can fire upon Silvermoon. Though heroes shatter the spire’s terrible weapon and drive the Harbinger back, Xal’atath’s parting smile reveals her true target was never this tower alone: the shadow has already crossed the sea toward the Isle of Quel’Danas.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Crown of the Cosmos",
            "floor": 2
          }
        ]
      }
    ]
  },
  {
    "id": "raid-march-on-queldanas",
    "category": "raid-chronicle",
    "raidId": "march-on-queldanas",
    "expansion": "midnight",
    "title": "March on Quel’Danas: Midnight at the Sunwell",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-march-on-queldanas.mp3",
    "regionLabel": "Quel’Thalas · Isle of Quel’Danas",
    "durationLabel": "~5.5 min · 6 chapters",
    "summary": "Stand with the reunited elven nations on the Isle of Quel’Danas as midnight falls upon the Sunwell, confronting void-stricken phoenix Belo’ren and the unbound darkness of the fallen naaru L’ura.",
    "stops": [
      {
        "id": "queldanas-midnight-horizon",
        "eraLabel": "Chapter 1 · The Darkened Sea",
        "title": "Midnight Descends on the Isle of Quel’Danas",
        "placeName": "Isle of Quel’Danas",
        "placeId": "isle-of-queldanas",
        "route": "#retail/quelthalas/isle-of-queldanas",
        "audio": "/src/audio-tours/raid-march-on-queldanas-queldanas-midnight-horizon.mp3",
        "narration": "March on Quel’Danas: Midnight at the Sunwell, an audio tour by WoWCosmos. For millennia, the golden spires of the Isle of Quel’Danas stood as the radiant beating heart of elven civilization, reborn through sacrifice after Kil’jaeden’s defeat. Now, in the wake of the battle at the Voidspire, the sky above Quel’Thalas bruises into an unnatural eclipse as Xal’atath’s shadow tide surges straight toward the Sunwell’s shore. Answering the call of survival, blood elves, high elves, void elves, nightborne, and night elves bury ten thousand years of division to march side by side across the burning beaches before the Light’s greatest font is extinguished forever."
      },
      {
        "id": "golden-causeway-shadow-siege",
        "eraLabel": "Chapter 2 · The Golden Causeway",
        "title": "Breaching the Eclipse & the Reunited Elves",
        "placeName": "March on Quel’Danas",
        "placeId": "march-on-queldanas",
        "route": "#retail/march-on-queldanas",
        "floor": 1,
        "bossFocus": [
          "Belo’ren, Child of Al’ar"
        ],
        "audio": "/src/audio-tours/raid-march-on-queldanas-golden-causeway-shadow-siege.mp3",
        "narration": "Advancing along the sunlit marble causeway now cracked with violet rifts, champions fight beside Lady Liadrin’s Blood Knights, Lor’themar Theron’s rangers, and Alleria Windrunner’s ren’dorei scouts. Every courtyard that once echoed with the Shattered Sun’s victory now trembles beneath falling void meteors and twisting shadows. Yet rather than fleeing, the reunited children of Quel’Thalas turn ancient arcane wards and blazing Light shields into a living bulwark, carving a path straight toward the terraced plateau where the Sunwell’s golden pillars still defy the encroaching night.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          }
        ]
      },
      {
        "id": "beloren-child-of-alar-phoenix",
        "eraLabel": "Chapter 3 · The Outer Terrace",
        "title": "Belo’ren, Child of Al’ar",
        "placeName": "March on Quel’Danas",
        "placeId": "march-on-queldanas",
        "route": "#retail/march-on-queldanas",
        "floor": 1,
        "bossFocus": [
          "Belo’ren, Child of Al’ar"
        ],
        "audio": "/src/audio-tours/raid-march-on-queldanas-beloren-child-of-alar-phoenix.mp3",
        "narration": "Blocking the gilded steps before the Sunwell shrieks a heartbreaking guardian: Belo’ren, Child of Al’ar. Hatched from one of the very last precious clutches of the legendary phoenix god Al’ar, Belo’ren was lovingly raised to watch over the sacred Isle of Quel’Danas. Yet in the chaotic aftermath of the Voidspire, lethal waves of shadow radiation washed over the newborn phoenix, warping its golden feathers into crackling violet flame. Confused, terrified, and newly hatched, Belo’ren can remember only one sacred instinct: keep every intruder away from the Sunwell, forcing sorrowful heroes to calm its burning fury without losing heart.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Belo'ren, Child of Al'ar",
            "floor": 1
          }
        ]
      },
      {
        "id": "sunwell-threshold-allerias-burden",
        "eraLabel": "Chapter 4 · Threshold of the Font",
        "title": "Alleria’s Burden & the Echo of Argus",
        "placeName": "March on Quel’Danas",
        "placeId": "march-on-queldanas",
        "route": "#retail/march-on-queldanas",
        "floor": 1,
        "bossFocus": [
          "Midnight Falls"
        ],
        "audio": "/src/audio-tours/raid-march-on-queldanas-sunwell-threshold-allerias-burden.mp3",
        "narration": "Stepping inside the familiar circular cathedral of the Sunwell, the golden water shivers violently as a voice older than Azeroth’s kingdoms chimes in discordant sorrow. Years ago, in the Seat of the Triumvirate on shattered Argus, Alleria Windrunner absorbed the darkened heart of the fallen naaru L’ura to master the Void without losing her soul. Ever since, that cosmic shadow slumbered like a coiled serpent beneath her discipline. Now, manipulated by Xal’atath’s grand design right beside the Light’s purest wellspring, the ancient bindings snap wide open, unleashing the very cataclysm the Sunwell always feared.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 3,
            "boss": "Midnight Falls",
            "floor": 2
          }
        ]
      },
      {
        "id": "midnight-falls-lura-unbound",
        "eraLabel": "Chapter 5 · Midnight Falls",
        "title": "Midnight Falls: The Darkened Naaru L’ura",
        "placeName": "March on Quel’Danas",
        "placeId": "march-on-queldanas",
        "route": "#retail/march-on-queldanas",
        "floor": 2,
        "bossFocus": [
          "Midnight Falls"
        ],
        "audio": "/src/audio-tours/raid-march-on-queldanas-midnight-falls-lura-unbound.mp3",
        "narration": "Above the churning Sunwell unfurls L’ura in terrible majesty: once a luminous naaru who sacrificed herself to hold back the Legion on Argus, now a howling prism of pure cosmic Midnight threatening to invert the Sunwell into a Void beacon that could shatter Azeroth. Chimes of shattered crystal tear gravity apart as waves of shadow and blinding Light collide around the font. Fighting beside Alleria, Arator, Turalyon, and Lady Liadrin, champions endure the darkest hour of the Worldsoul Saga, balancing Light and Void with unwavering courage to shatter L’ura’s corrupted shell before the font goes dark.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Midnight Falls",
            "floor": 2
          }
        ]
      },
      {
        "id": "queldanas-dawn-before-last-titan",
        "eraLabel": "Chapter 6 · Dawn Over the Sunwell",
        "title": "The Sunwell Preserved & the Road to Northrend",
        "placeName": "March on Quel’Danas",
        "placeId": "march-on-queldanas",
        "route": "#retail/march-on-queldanas",
        "floor": 2,
        "bossFocus": [
          "Midnight Falls"
        ],
        "audio": "/src/audio-tours/raid-march-on-queldanas-queldanas-dawn-before-last-titan.mp3",
        "narration": "As L’ura’s discordant symphony finally breaks into quiet starlight, golden radiance surges back across the Sunwell’s waters, burning away the eclipse above Quel’Thalas. Exhausted elves of every kin stand together along the marble balustrade as dawn gilds the towers of Silvermoon across the strait. Midnight has been held back, and the Sunwell endures once more as a beacon of hope rather than ruin. Yet every warrior watching the northern horizon knows the final chapter of Azeroth’s destiny is drawing near, calling heroes back toward the icy peaks of Ulduar and the secret of the Last Titan.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Midnight Falls",
            "floor": 2
          },
          {
            "sentence": 1,
            "boss": null,
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-the-dreamrift",
    "category": "raid-chronicle",
    "raidId": "the-dreamrift",
    "expansion": "midnight",
    "title": "The Dreamrift: The Undreamt God",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-amirdrassil.mp3",
    "regionLabel": "Harandar · Rift of Aln",
    "durationLabel": "~2.5 min · 3 chapters",
    "summary": "Step into the forgotten depths beneath Harandar where Aln’hara’s dreams once took shape, confronting the ravenous nightmare entity Chimaerus the Undreamt God.",
    "stops": [
      {
        "id": "harandar-cradle-absence",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "Where Aln’hara’s Dreams Fractured",
        "placeName": "Harandar",
        "placeId": "harandar",
        "route": "#retail/harandar",
        "audio": "/src/audio-tours/raid-the-dreamrift-harandar-cradle-absence.mp3",
        "narration": "The Dreamrift: The Undreamt God, an audio tour by WoWCosmos. Deep beneath the luminous fungal roots of Harandar opens the Dreamrift, a primordial seam inside the Rift of Aln where the goddess Aln’hara’s earliest dreams once took living form. When Aln’hara was torn from her Cradle, only grief and raw chaos remained to fill the hollow void. Over countless ages, half-formed manifestations devoured one another in the dark until even the bravest haranir scouts barred the passage against what had grown in the abyss."
      },
      {
        "id": "dreamrift-threshold-chimaerus",
        "eraLabel": "Chapter 2 · The Ravenous Chasm",
        "title": "Chimaerus Awakens in the Rift",
        "placeName": "The Dreamrift",
        "placeId": "the-dreamrift",
        "route": "#retail/the-dreamrift",
        "floor": 1,
        "bossFocus": [
          "Chimaerus the Undreamt God"
        ],
        "audio": "/src/audio-tours/raid-the-dreamrift-dreamrift-threshold-chimaerus.mp3",
        "narration": "Crossing onto the floating stone remnants reveals a shimmering horizon where serene dreamlight bleeds violently into jagged nightmare. Rising from the fractured mists looms Chimaerus the Undreamt God, a shifting monstrosity forged from every discarded agony and unformed terror that ever drifted through the Rift. Surrounded by swarming shades and haunting essences that feed its endless hunger, Chimaerus batters champions with echoing waves of despair that test both mind and steel.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Chimaerus the Undreamt God",
            "floor": 2
          }
        ]
      },
      {
        "id": "dreamrift-heart-undreamt-fall",
        "eraLabel": "Chapter 3 · Quiet in the Cradle",
        "title": "Unmaking the Undreamt God",
        "placeName": "The Dreamrift",
        "placeId": "the-dreamrift",
        "route": "#retail/the-dreamrift",
        "floor": 2,
        "bossFocus": [
          "Chimaerus the Undreamt God"
        ],
        "audio": "/src/audio-tours/raid-the-dreamrift-dreamrift-heart-undreamt-fall.mp3",
        "narration": "As Chimaerus swells with colossal horrors torn straight from the rift’s edges, mortal champions anchor themselves against its storm of rage and sever the feeding shades one by one. With a final discordant wail that ripples across the subterranean roots of Harandar, the Undreamt God dissolves back into quiet mist. Though Aln’hara’s Cradle remains scarred by her long absence, the Dreamrift breathes peacefully once more beneath the watchful eyes of the haranir.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Chimaerus the Undreamt God",
            "floor": 2
          }
        ]
      }
    ]
  },
  {
    "id": "raid-sporefall",
    "category": "raid-chronicle",
    "raidId": "sporefall",
    "expansion": "midnight",
    "title": "Sporefall: Giant of the Fungal Canopy",
    "voiceKey": "arkadius",
    "theme": "/src/audio-tours/themes/khaz-algar-worldsoul.mp3",
    "regionLabel": "Harandar · Fungal Valleys",
    "durationLabel": "~2.5 min · 3 chapters",
    "summary": "Venture beneath the towering bioluminescent mushrooms of Harandar’s Sporefall valley to halt the fungarian sporecallers and topple their overgrown champion Rotmire.",
    "stops": [
      {
        "id": "harandar-fungal-valleys",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Sporecallers of the Grudge Pit",
        "placeName": "Harandar",
        "placeId": "harandar",
        "route": "#retail/harandar",
        "audio": "/src/audio-tours/raid-sporefall-harandar-fungal-valleys.mp3",
        "narration": "Sporefall: Giant of the Fungal Canopy, an audio tour by WoWCosmos. Hidden deep within the misty fungal valleys of Harandar lies Sporefall, a sunken glade shaded by colossal glowing mushroom caps dripping with golden spores. Here, ambitious fungarian sporecallers have been secretly cultivating a living siege weapon for the Grudge Pit, pumping dark subterranean nutrients into a single fungal colossus until it towered far beyond nature’s limits. Descending into the spore-choked valley means pruning this threat before its toxic blooms overrun the cavern."
      },
      {
        "id": "spore-glade-rotmire-awakening",
        "eraLabel": "Chapter 2 · The Overgrown Basin",
        "title": "Rotmire & the Living Spores",
        "placeName": "Sporefall",
        "placeId": "sporefall",
        "route": "#retail/sporefall",
        "floor": 1,
        "bossFocus": [
          "Rotmire"
        ],
        "audio": "/src/audio-tours/raid-sporefall-spore-glade-rotmire-awakening.mp3",
        "narration": "Through swirling clouds of luminescent pollen lurches the sporecallers’ prized creation. Rotmire is a hulking mountain of knotted roots, glowing caps, and sheer brute strength whose heavy footfalls rupture the mossy floor in shockwaves of decay. Every spore cloud Rotmire shakes loose catalyzes nearby fungi into frantic growth, sprouting snapping shroomlings and volatile sporecaps across the clearing to swarm anyone caught out of position.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Rotmire",
            "floor": 1
          }
        ]
      },
      {
        "id": "canopy-collapse-rotmire-fall",
        "eraLabel": "Chapter 3 · Clearing the Canopy",
        "title": "Toppling the Fungal Colossus",
        "placeName": "Sporefall",
        "placeId": "sporefall",
        "route": "#retail/sporefall",
        "floor": 1,
        "bossFocus": [
          "Rotmire"
        ],
        "audio": "/src/audio-tours/raid-sporefall-canopy-collapse-rotmire-fall.mp3",
        "narration": "Cutting rapidly through the sprouting funglings while steering clear of erupting spore rings, Azeroth’s warbands turn the valley’s own rhythm against the colossus. Stripped of its nourishing blooms, Rotmire’s monstrous frame cracks apart and crashes thunderously into the glowing moss, scattering harmless golden dust across the cavern stream. With the sporecallers’ champion felled, the Grudge Pit is denied its fiercest titan and Harandar’s valleys breathe clean once again.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Rotmire",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-the-tidebound-grotto",
    "category": "raid-chronicle",
    "raidId": "the-tidebound-grotto",
    "expansion": "midnight",
    "title": "The Tidebound Grotto: Lair of the Wavecaller",
    "voiceKey": "elariel",
    "theme": "/src/audio-tours/themes/raid-the-eternal-palace.mp3",
    "regionLabel": "Quel’Thalas · Eversong Coast",
    "durationLabel": "~2.5 min · 3 chapters",
    "summary": "Uncover the submerged coastal cavern hidden beneath Atal’Utek’s shifting waves, braving murloc raiders and rising tides to defeat the naga sorceress Nymrissa Wavecaller.",
    "stops": [
      {
        "id": "eversong-coastal-tides",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "Hidden Beneath Shifting Waves",
        "placeName": "Eversong Woods",
        "placeId": "eversong-woods",
        "route": "#retail/quelthalas/eversong-woods",
        "audio": "/src/audio-tours/raid-the-tidebound-grotto-eversong-coastal-tides.mp3",
        "narration": "The Tidebound Grotto: Lair of the Wavecaller, an audio tour by WoWCosmos. Along the mist-veiled northern shore of Quel’Thalas, beneath the crashing surf near Atal’Utek, lies a hidden sea cave revealed only when the shifting tides retreat. Within these coral-encrusted chambers rules Nymrissa Wavecaller, a cunning naga sea-witch who bends ocean currents to cloak her domain from elven scouts while plotting to drown anyone bold enough to slip beneath the waves. Timing the ebbing tide opens the dripping threshold into her luminous aquatic sanctuary."
      },
      {
        "id": "submerged-cavern-nymrissa",
        "eraLabel": "Chapter 2 · The Rising Surf",
        "title": "Nymrissa Wavecaller & the Bubblefin Host",
        "placeName": "The Tidebound Grotto",
        "placeId": "the-tidebound-grotto",
        "route": "#retail/the-tidebound-grotto",
        "floor": 1,
        "bossFocus": [
          "Nymrissa Wavecaller"
        ],
        "audio": "/src/audio-tours/raid-the-tidebound-grotto-submerged-cavern-nymrissa.mp3",
        "narration": "Sunlight filters through turquoise swells overhead as Nymrissa Wavecaller rises gracefully above the central tidepool, weaving walls of surging brine and crackling sea-frost across the slick stone floor. Answering their mistress’s echoing call, packs of Bubblefin shorerunners, frostscales, and berserkers scramble out of flooded side tunnels to overwhelm invading defenders. Holding firm against both crashing currents and swarming murlocs forces the proud sorceress to unleash the full fury of the sea.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Nymrissa Wavecaller",
            "floor": 1
          }
        ]
      },
      {
        "id": "ebbing-waters-nymrissa-fall",
        "eraLabel": "Chapter 3 · Calming the Grotto",
        "title": "Breaking the Wavecaller’s Tide",
        "placeName": "The Tidebound Grotto",
        "placeId": "the-tidebound-grotto",
        "route": "#retail/the-tidebound-grotto",
        "floor": 1,
        "bossFocus": [
          "Nymrissa Wavecaller"
        ],
        "audio": "/src/audio-tours/raid-the-tidebound-grotto-ebbing-waters-nymrissa-fall.mp3",
        "narration": "As Nymrissa’s swirling vortex climbs toward the cavern roof in a desperate bid to flood the entire grotto, heroes shatter her tidal totems and strike through her watery wards. With a final echoing hiss, the Wavecaller sinks beneath the calming surf, her control over the coastal currents broken at last. As the waters recede along Eversong’s rocky strand, Quel’Thalas’s shores stand free of another lurking shadow from the deep.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Nymrissa Wavecaller",
            "floor": 1
          }
        ]
      }
    ]
  },
  {
    "id": "raid-the-venomous-abyss",
    "category": "raid-chronicle",
    "raidId": "the-venomous-abyss",
    "expansion": "midnight",
    "title": "The Venomous Abyss: Vaults of Atal’Utek",
    "voiceKey": "george",
    "theme": "/src/audio-tours/themes/raid-throne-of-thunder.mp3",
    "regionLabel": "Quel’Thalas · Zul’Aman",
    "durationLabel": "~5 min · 6 chapters",
    "summary": "Answer Zul’jarra’s urgent plea beneath Zul’Aman to descend into the ancient Vaults of Atal’Utek, confronting Nek’zali, Vashnik, Zul’jan’s Coiled Altar, and the awakened serpent horror Ula’tek.",
    "stops": [
      {
        "id": "zulaman-atalutek-plea",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The Great Shame of the Amani",
        "placeName": "Zul’Aman",
        "placeId": "zulaman",
        "route": "#retail/quelthalas/zulaman",
        "audio": "/src/audio-tours/raid-the-venomous-abyss-zulaman-atalutek-plea.mp3",
        "narration": "The Venomous Abyss: Vaults of Atal’Utek, an audio tour by WoWCosmos. Deep beneath the ancient forest-troll lands of Zul’Aman lies Atal’Utek, a vast sealed prison built to hide the Amani empire’s darkest secret: Ula’tek, a living serpent weapon so venomous it proved as lethal to its creators as to their foes. Guided by the lingering whispers of Hex Lord Malacrass, the ambitious warrior Zul’jan broke the vault’s seals to awaken its forgotten broods. Racing to stop her brother before the monster escapes, Zul’jarra calls Azeroth’s champions down into the Venomous Abyss."
      },
      {
        "id": "soulcoil-well-nekzali-sentinels",
        "eraLabel": "Chapter 2 · The Soulcoil Well",
        "title": "Nek’zali the Soulcoiler & the Entombed Sentinels",
        "placeName": "The Venomous Abyss",
        "placeId": "the-venomous-abyss",
        "route": "#retail/the-venomous-abyss",
        "floor": 1,
        "bossFocus": [
          "Nek'zali the Soulcoiler",
          "Entombed Sentinels"
        ],
        "audio": "/src/audio-tours/raid-the-venomous-abyss-soulcoil-well-nekzali-sentinels.mp3",
        "narration": "Descending into the dripping emerald stonework of the Soulcoil Well awakens ancient zealots buried alive for their heresy. Leading them rises Nek’zali the Soulcoiler, the banished shadow hunter who originally summoned Ula’tek, now restored by the serpent’s rising venom to rally restless Amani cultists from their mossy sarcophagi. Further inside the Vile Crypt stand the Entombed Sentinels, twin ancient golems dubbed the Blood and Breath of Ula’tek, whose stone frames weep glowing poison meant to dissolve anyone approaching the deeper sanctums.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Nek'zali the Soulcoiler",
            "floor": 1
          },
          {
            "sentence": 2,
            "boss": "Entombed Sentinels",
            "floor": 3
          }
        ]
      },
      {
        "id": "vile-crypt-explorers-vashnik",
        "eraLabel": "Chapter 3 · Chamber of Virulence",
        "title": "The Lost Explorers & Vashnik the Malignant",
        "placeName": "The Venomous Abyss",
        "placeId": "the-venomous-abyss",
        "route": "#retail/the-venomous-abyss",
        "floor": 4,
        "bossFocus": [
          "The Lost Explorers",
          "Vashnik the Malignant"
        ],
        "audio": "/src/audio-tours/raid-the-venomous-abyss-vile-crypt-explorers-vashnik.mp3",
        "narration": "Even within the suffocating Crypt of the Soulcoilers, unexpected travelers find themselves caught in ancient curses. Near a towering sarcophagus battle The Lost Explorers, a hapless band of tortollan scholars, Mor’zahi, Scrollsage Epu, First Mate Nema, and Trader Gebbo, desperately hunting relics to fend off vengeful possessing spirits. Deeper in the noxious Chamber of Virulence slithers Vashnik the Malignant, distilling Ula’tek’s toxins into clotting, burning, and shrouded venoms that coat the chamber floor until raiders shatter its poisonous cauldrons.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "The Lost Explorers",
            "floor": 4
          },
          {
            "sentence": 2,
            "boss": "Vashnik the Malignant",
            "floor": 3
          }
        ]
      },
      {
        "id": "pit-of-fangs-sszorak-twin-fangs",
        "eraLabel": "Chapter 4 · Pit of Fangs",
        "title": "Sszorak & The Twin Fangs",
        "placeName": "The Venomous Abyss",
        "placeId": "the-venomous-abyss",
        "route": "#retail/the-venomous-abyss",
        "floor": 4,
        "bossFocus": [
          "Sszorak",
          "The Twin Fangs"
        ],
        "audio": "/src/audio-tours/raid-the-venomous-abyss-pit-of-fangs-sszorak-twin-fangs.mp3",
        "narration": "Howling subterranean drafts tear through the deeper stone tunnels where Ula’tek’s deadliest brood hunts. Sweeping out of the gloom strikes Sszorak, a monstrous creature warped beyond recognition by virulent venom, riding the howling vault winds to shred every living intruder. Down in the roiling acid sea of the Pit of Fangs coil The Twin Fangs, Vexhul and Ithraz, firstborn of Ula’tek’s cursed bloodline, snapping with synchronized venomous jaws and barbed bulwarks until champions strike down both guardians guarding the final altar.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 4
          },
          {
            "sentence": 1,
            "boss": "Sszorak",
            "floor": 4
          },
          {
            "sentence": 2,
            "boss": "The Twin Fangs",
            "floor": 2
          }
        ]
      },
      {
        "id": "coiled-altar-zuljan-malacrass",
        "eraLabel": "Chapter 5 · The Coiled Altar",
        "title": "Zul’jan & the Whisper of Malacrass",
        "placeName": "The Venomous Abyss",
        "placeId": "the-venomous-abyss",
        "route": "#retail/the-venomous-abyss",
        "floor": 5,
        "bossFocus": [
          "The Coiled Altar"
        ],
        "audio": "/src/audio-tours/raid-the-venomous-abyss-coiled-altar-zuljan-malacrass.mp3",
        "narration": "Before the innermost seal rises the smoke-wreathed dais of The Coiled Altar, where the tragedy of the Amani siblings reaches its breaking point. Still gripped by the vengeful spirit of Hex Lord Malacrass, Zul’jan channels manifestations of dread and spiteful soulcoilers to complete the dark ritual of vengeance against his own people. Even as heroes break Malacrass’s ghostly hold and bring Zul’jan’s desperate stand to an end, the final stone lock cracks wide open, waking the ancient serpent weapon coiled directly beneath the altar.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "The Coiled Altar",
            "floor": 5
          }
        ]
      },
      {
        "id": "vault-heart-ulatek",
        "eraLabel": "Chapter 6 · Crypt of the Soulcoilers",
        "title": "Ula’tek, the Awakened Serpent",
        "placeName": "The Venomous Abyss",
        "placeId": "the-venomous-abyss",
        "route": "#retail/the-venomous-abyss",
        "floor": 5,
        "bossFocus": [
          "Ula'tek"
        ],
        "audio": "/src/audio-tours/raid-the-venomous-abyss-vault-heart-ulatek.mp3",
        "narration": "Unfurling from millennia of venomous slumber towers Ula’tek, a colossal blightscale serpent whose toxic gaze and rattling gore-strikes threaten to poison all of Quel’Thalas and beyond. Calling waves of blightscale vipers and doomscale wardens across the crumbling crypt, the living weapon lashes furiously to break free toward the surface sky. Only through Zul’jarra’s courage and mortal resolve is Ula’tek finally brought crashing down, yet in silencing the serpent jailer, an even older prison far below begins to crack open.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Ula'tek",
            "floor": 5
          }
        ]
      }
    ]
  },
  {
    "id": "raid-the-unbinding-of-kithix",
    "category": "raid-chronicle",
    "raidId": "the-unbinding-of-kithix",
    "expansion": "midnight",
    "title": "The Unbinding of Kith’ix: Terror Beneath Atal’Utek",
    "voiceKey": "beatrice",
    "theme": "/src/audio-tours/themes/raid-the-voidspire.mp3",
    "regionLabel": "Quel’Thalas · Tomb of Ula’tek",
    "durationLabel": "~2.5 min · 3 chapters",
    "summary": "Plunge beneath the Vaults of Atal’Utek after Ula’tek’s defeat to confront Kith’ix, the ancient C’Thraxxi general finally breaking free from his subterranean Amani prison.",
    "stops": [
      {
        "id": "zulaman-kithix-legend",
        "eraLabel": "Chapter 1 · Before the Descent",
        "title": "The C’Thraxxi Slain in Myth",
        "placeName": "Zul’Aman",
        "placeId": "zulaman",
        "route": "#retail/quelthalas/zulaman",
        "audio": "/src/audio-tours/raid-the-unbinding-of-kithix-zulaman-kithix-legend.mp3",
        "narration": "The Unbinding of Kith’ix: Terror Beneath Atal’Utek, an audio tour by WoWCosmos. Sixteen thousand years before the Dark Portal, the ancient troll tribes fought a legendary war against the C’Thraxxi general Kith’ix, driving the monstrous servant of the Old Gods into the forested hills that became Zul’Aman. For ages, historians believed Kith’ix perished beneath the spears of ancient heroes. Yet deep under the Tomb of Ula’tek lay the truth: Kith’ix had only been restrained by Ula’tek’s venom, and with the serpent’s fall, his ancient chains have snapped."
      },
      {
        "id": "tomb-ulatek-kithix-unleashed",
        "eraLabel": "Chapter 2 · The Broken Restraints",
        "title": "Kith’ix Breaks Free From the Abyss",
        "placeName": "The Unbinding of Kith’ix",
        "placeId": "the-unbinding-of-kithix",
        "route": "#retail/the-unbinding-of-kithix",
        "floor": 1,
        "bossFocus": [
          "Kith'ix"
        ],
        "audio": "/src/audio-tours/raid-the-unbinding-of-kithix-tomb-ulatek-kithix-unleashed.mp3",
        "narration": "Stepping into the fractured obsidian basin beneath Atal’Utek reveals shattered stone seals dripping with violet shadow and lingering green venom. Pulling his towering, tentacled form upright looms Kith’ix, burning with sixteen millennia of hatred toward the Amani and every mortal civilization on Azeroth. Summoning hulking venomous horrors and voidweavers out of the cracked earth, the awakened C’Thraxxi unleashes dark psychic storms that shake the roots of Zul’Aman overhead.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": null,
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": "Kith'ix",
            "floor": 2
          }
        ]
      },
      {
        "id": "tomb-ulatek-kithix-end",
        "eraLabel": "Chapter 3 · End of the Ancient Nemesis",
        "title": "Silencing the C’Thraxxi General",
        "placeName": "The Unbinding of Kith’ix",
        "placeId": "the-unbinding-of-kithix",
        "route": "#retail/the-unbinding-of-kithix",
        "floor": 2,
        "bossFocus": [
          "Kith'ix"
        ],
        "audio": "/src/audio-tours/raid-the-unbinding-of-kithix-tomb-ulatek-kithix-end.mp3",
        "narration": "Refusing to let the Black Empire’s oldest warlord climb back into the sunlit woods of Quel’Thalas, Azeroth’s heroes stand unbroken amid collapsing void rifts and crushing claws. Cutting through Kith’ix’s voidweaver wards and shattering his ancient armor, champions finally finish the battle the troll tribes began sixteen thousand years ago. As Kith’ix crumbles permanently into silent ash, the deepest secret beneath Zul’Aman is laid to rest at last.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Kith'ix",
            "floor": 2
          }
        ]
      }
    ]
  }
];
