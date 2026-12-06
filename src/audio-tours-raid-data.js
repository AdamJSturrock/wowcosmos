// Boss-by-boss Raid Lore Audio Tours (26 iconic raids across Classic through Midnight).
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
        "floor": 7,
        "bossFocus": [
          "Illidan Stormrage"
        ],
        "audio": "/src/audio-tours/raid-black-temple-illidan-summit-reckoning.mp3",
        "narration": "Out beneath Outland’s bruised emerald sky, Akama leads champions up to the wind-scoured summit where Illidan Stormrage kneels beside the Skull of Gul’dan. Rising on tattered demon wings with the twin Warglaives of Azzinoth blazing green, the Betrayer mocks Akama’s duplicity and unleashes storms of fel flame and shadow demons. At the turning point of battle, a blinding flash heralds Maiev Shadowsong, the relentless Warden who hunted Illidan across worlds. Together they bring the Lord of Outland to his knees. With his dying whisper, Illidan warns Maiev that the hunter is nothing without the hunt, leaving behind a bittersweet victory whose true meaning Azeroth would not understand for years.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Illidan Stormrage",
            "floor": 7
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
        "floor": 1,
        "bossFocus": [
          "M’uru"
        ],
        "audio": "/src/audio-tours/raid-sunwell-plateau-muru-entropius-darkened-naaru.mp3",
        "narration": "Inside the hushed golden chamber beyond floats a heartbreaking sight: M’uru, the serene naaru who once illuminated Silvermoon’s Blood Knights, now drained until its crystalline chimes twist into the dissonant howl of the Void. Knowing its own sacrifice was foreseen by the Light, M’uru summons dark sentinels and shadow fiends to test mortal resolve while its luminous core fractures. When its shell finally shatters, pure cosmic darkness coalesces into Entropius, a swirling maelstrom of void singularities that threatens to devour the sanctum whole. Only by extinguishing Entropius can heroes claim M’uru’s untainted spark and race toward the Sunwell itself.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "M'uru",
            "floor": 1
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
        "floor": 1,
        "bossFocus": [
          "Kil’jaeden"
        ],
        "audio": "/src/audio-tours/raid-sunwell-plateau-kiljaeden-sunwell-rebirth.mp3",
        "narration": "At the radiant heart of the plateau, the Sunwell churns with crimson fire as Kil’jaeden the Deceiver claws his towering crimson torso halfway into Azeroth. Above him hangs Anveena Teague, the mortal avatar of the Sunwell’s own power, bound in torment to fuel his crossing. Aided by Kalecgos’s arcane shields, heroes weather rains of darkness and sinister reflections of themselves until Kalecgos’s desperate plea breaks through Anveena’s trance. Choosing sacrifice over captivity, Anveena pours her living essence into Kil’jaeden, searing the demon lord and hurling him back into the Twisting Nether. Moments later, Prophet Velen steps forward with M’uru’s luminous heart, restoring the Sunwell as a fount of Light and arcane grace.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Kil'jaeden",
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
        "floor": 6,
        "bossFocus": [
          "Madness of Deathwing"
        ],
        "audio": "/src/audio-tours/raid-dragon-soul-madness-of-deathwing-maelstrom.mp3",
        "narration": "Driven crashing into the churning vortex of the Maelstrom, Deathwing rises one final time not as a dragon, but as a grotesque, melting horror of magma and Old God tentacles clawing at the four rock spires surrounding the whirlpool. Nothing of noble Neltharion remains, only pure cataclysmic hatred threatening to tear the planet open. Leaping from island to island under the Aspects’ fading blessings, champions sever each burning limb and shatter the Destroyer’s molten jaw. Pouring the very last of their immortal Titan power into the Dragon Soul, the four Aspects obliterate Deathwing into golden motes of light, sacrificing their ancient mantle to dawn the Age of Mortals.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Madness of Deathwing",
            "floor": 6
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
        "floor": 9,
        "bossFocus": [
          "Archimonde"
        ],
        "audio": "/src/audio-tours/raid-hellfire-citadel-black-gate-archimonde-defiler.mp3",
        "narration": "Beneath the swirling green maelstrom of the Black Gate steps the true lord of the Legion’s assault: Archimonde the Defiler, destroyer of Dalaran, crossing space and time to crush Draenor personally. Fighting alongside Khadgar, Yrel, and a newly liberated Grommash Hellscream, champions endure falling doomfire, chained torment, and even a desperate crossing into the Twisting Nether itself. As Archimonde collapses at the foot of the ruined gate, the dying eredar makes one final, fateful gesture: seizing Gul’dan by the throat and hurling the warlock straight through the collapsing portal toward Azeroth, setting the entire Third Invasion of the Burning Legion into motion.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Archimonde",
            "floor": 9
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
        "floor": 7,
        "bossFocus": [
          "Queen Azshara"
        ],
        "audio": "/src/audio-tours/raid-the-eternal-palace-queen-azshara-nzoth-chains-broken.mp3",
        "narration": "Upon the massive circular seal of the Last Prison glides Queen Azshara herself, radiant in arcane splendor and venomous pride. Balancing ancient Titan wards across the chamber while enduring her piercing arcane lances and cruel decrees, champions finally strike the Empress of Nazjatar down alongside Jaina Proudmoore and Lor’themar Theron. Yet as Azshara collapses, her triumphant laugh chills every heart. Every pulse of the Heart of Azeroth unleashed during the duel was siphoned straight into the Titan console beneath their feet. With a deafening crack, the last golden chains shatter, and from the abyss below opens the burning orange eye of N’Zoth, freed at last.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Queen Azshara",
            "floor": 7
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
            "floor": 10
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
        "floor": 10,
        "bossFocus": [
          "N’Zoth the Corruptor"
        ],
        "audio": "/src/audio-tours/raid-nyalotha-nzoth-corruptor-reorigination-beam.mp3",
        "narration": "At the spire’s dizzying summit looms N’Zoth the Corruptor, last and subtlest of Azeroth’s Old Gods, watching with dozens of glowing orange eyes as his tentacles embrace the sky. Diving directly through mind-gates into N’Zoth’s fractured psyche to shatter Psychus while keeping their own sanity tethered to reality, champions force the Old God to drop his psychic armor. In the final breathless moment, Magni Bronzebeard aligns the Chamber of Heart with the Forge of Origination in Uldum. Channeling Azeroth’s pure radiant lifeblood straight through the champion’s own neckpiece, a blinding golden beam pierces N’Zoth’s eye and vaporizes Ny’alotha from existence, ending the Black Empire’s shadow.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "N'Zoth the Corruptor",
            "floor": 10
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
        "floor": 6,
        "bossFocus": [
          "The Jailer"
        ],
        "audio": "/src/audio-tours/raid-sepulcher-grand-design-zovaal-the-jailer.mp3",
        "narration": "At the dizzying apex of the Grand Design stands Zovaal the Jailer, clad in gleaming Progenitor armor as he channels siphoned energy straight from Azeroth’s own distant worldsoul into the Machine of Origination. Hurling runes of Domination, shattering pillars across cosmic pits, and attempting to rewrite mortality itself, Zovaal battles with terrifying calm until Azeroth’s own radiant warmth shields her champions against unmaking. As Zovaal’s silver frame cracks and reverts to an empty Progenitor husk, his dying whisper lingers like a cold shadow: a cosmos divided cannot survive what is to come.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "The Jailer",
            "floor": 6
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
        "floor": 8,
        "bossFocus": [
          "Fyrakk the Blazing"
        ],
        "audio": "/src/audio-tours/raid-amirdrassil-amirdrassil-heart-fyrakk-blazing-renewal.mp3",
        "narration": "At the radiant Heart of Amirdrassil descends Fyrakk the Blazing, wielding the shadowflame axe Fyr’alath and roaring with apocalyptic glee as he tries to corrupt the World Tree’s glowing core. Fighting beside the spirits of Teldrassil while carrying glowing seeds of Amirdrassil to shelter allies from shadowflame apocalypses, champions shatter the Primal Incarnate’s fiery scales as Vyranoth and the Aspects witness his end. In the hushed glory that follows, Amirdrassil blossoms fully into the waking Dragon Isles, and Azeroth’s own worldsoul bestows her radiant blessing directly upon Alexstrasza, Nozdormu, Kalecgos, Merithra, Ebyssian, and Vyranoth, restoring the Aspects in a new age of hope.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Fyrakk the Blazing",
            "floor": 8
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
        "floor": 1,
        "bossFocus": [
          "Crown of the Cosmos"
        ],
        "audio": "/src/audio-tours/raid-the-voidspire-crown-of-the-cosmos-xalatath-reckoning.mp3",
        "narration": "At the breathtaking pinnacle called the Crown of the Cosmos, swirling purple galaxies bend around Xal’atath as she marshals the full might of the Voidstorm. Standing shoulder to shoulder with Alleria Windrunner, Turalyon, and their son Arator, Azeroth’s champions weather cosmic storms and fractured constellations to disrupt the Voidspire’s focusing matrix before it can fire upon Silvermoon. Though heroes shatter the spire’s terrible weapon and drive the Harbinger back, Xal’atath’s parting smile reveals her true target was never this tower alone: the shadow has already crossed the sea toward the Isle of Quel’Danas.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Crown of the Cosmos",
            "floor": 1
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
            "floor": 1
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
        "floor": 1,
        "bossFocus": [
          "Midnight Falls"
        ],
        "audio": "/src/audio-tours/raid-march-on-queldanas-midnight-falls-lura-unbound.mp3",
        "narration": "Above the churning Sunwell unfurls L’ura in terrible majesty: once a luminous naaru who sacrificed herself to hold back the Legion on Argus, now a howling prism of pure cosmic Midnight threatening to invert the Sunwell into a Void beacon that could shatter Azeroth. Chimes of shattered crystal tear gravity apart as waves of shadow and blinding Light collide around the font. Fighting beside Alleria, Arator, Turalyon, and Lady Liadrin, champions endure the darkest hour of the Worldsoul Saga, balancing Light and Void with unwavering courage to shatter L’ura’s corrupted shell before the font goes dark.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Midnight Falls",
            "floor": 1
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
        "floor": 1,
        "bossFocus": [
          "Midnight Falls"
        ],
        "audio": "/src/audio-tours/raid-march-on-queldanas-queldanas-dawn-before-last-titan.mp3",
        "narration": "As L’ura’s discordant symphony finally breaks into quiet starlight, golden radiance surges back across the Sunwell’s waters, burning away the eclipse above Quel’Thalas. Exhausted elves of every kin stand together along the marble balustrade as dawn gilds the towers of Silvermoon across the strait. Midnight has been held back, and the Sunwell endures once more as a beacon of hope rather than ruin. Yet every warrior watching the northern horizon knows the final chapter of Azeroth’s destiny is drawing near, calling heroes back toward the icy peaks of Ulduar and the secret of the Last Titan.",
        "bossCues": [
          {
            "sentence": 0,
            "boss": "Midnight Falls",
            "floor": 1
          },
          {
            "sentence": 1,
            "boss": null,
            "floor": 1
          }
        ]
      }
    ]
  }
];
